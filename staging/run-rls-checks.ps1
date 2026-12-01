<#
  Guarded runner for staging/rls-checks.sql.

  Local verification (never production):
    powershell -NoProfile -ExecutionPolicy Bypass -File staging/run-rls-checks.ps1 `
      -DatabaseUrl "postgresql://postgres@127.0.0.1:55432/melora_staging" `
      -UserA <uuid> -UserB <uuid> -AllowLocal -PsqlPath "C:\...\psql.exe"

  Staging (only after the owner approves a project):
    powershell -NoProfile -ExecutionPolicy Bypass -File staging/run-rls-checks.ps1 `
      -DatabaseUrl "postgresql://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:6543/postgres" `
      -UserA <uuid> -UserB <uuid>

  Requirements:
    staging/production-target.json  - trusted production target (committed, never staged config)
    staging/staging-target.json     - approved staging target, created after owner approval
  The password is passed only through PGPASSWORD and is never printed.
#>
param(
  [Parameter(Mandatory = $true)][string]$DatabaseUrl,
  [Parameter(Mandatory = $true)][string]$UserA,
  [Parameter(Mandatory = $true)][string]$UserB,
  [string]$RepoRoot = "",
  [string]$PsqlPath = "psql",
  [switch]$AllowLocal
)

$ErrorActionPreference = "Stop"

if (-not $RepoRoot) {
  $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  if (-not $scriptDir) { throw "REFUSED: cannot resolve script directory" }
  $RepoRoot = Split-Path -Parent $scriptDir
}

function Read-TargetFile([string]$name) {
  $path = Join-Path $RepoRoot (Join-Path "staging" $name)
  if (-not (Test-Path $path)) { return $null }
  $json = Get-Content $path -Raw | ConvertFrom-Json
  if (-not $json.ref -or $json.ref -notmatch "^[a-z0-9]{20,24}$") {
    throw "REFUSED: invalid target file $name"
  }
  if (-not $json.host -or $json.host -notmatch "^[a-z0-9.-]+$") {
    throw "REFUSED: invalid host in $name"
  }
  return $json
}

function Resolve-Target([string]$url) {
  $uri = $null
  if (-not [Uri]::TryCreate($url, [UriKind]::Absolute, [ref]$uri)) { throw "REFUSED: invalid database URL" }
  if ($uri.Scheme -notin @("postgres", "postgresql")) { throw "REFUSED: unsupported scheme" }
  $hostName = $uri.Host.ToLowerInvariant()
  $userName = ""
  if ($uri.UserInfo) { $userName = [Uri]::UnescapeDataString($uri.UserInfo.Split(":")[0]) }

  if ($hostName -in @("localhost", "127.0.0.1", "::1")) {
    return @{ Ref = "local-test"; Host = $hostName; Local = $true }
  }
  $direct = [regex]::Match($hostName, "^db\.([a-z0-9]{20,24})\.supabase\.co$")
  if ($direct.Success) { return @{ Ref = $direct.Groups[1].Value; Host = $hostName; Local = $false } }
  $plain = [regex]::Match($hostName, "^([a-z0-9]{20,24})\.supabase\.co$")
  if ($plain.Success) { return @{ Ref = $plain.Groups[1].Value; Host = $hostName; Local = $false } }
  $pooler = [regex]::Match($hostName, "^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$")
  if ($pooler.Success) {
    $userRef = [regex]::Match($userName, "^postgres\.([a-z0-9]{20,24})$")
    if ($userRef.Success) { return @{ Ref = $userRef.Groups[1].Value; Host = $hostName; Local = $false } }
    throw "REFUSED: pooler username must be postgres.<project-ref>"
  }
  throw "REFUSED: unknown database target '$hostName'"
}

$production = Read-TargetFile "production-target.json"
if ($null -eq $production) {
  Write-Host "REFUSED: staging/production-target.json is missing (trusted production target)"
  exit 2
}

$target = Resolve-Target $DatabaseUrl

# Production is checked before anything else and before connecting.
$targetHostLower = $target.Host.ToLowerInvariant()
$productionRefLower = $production.ref.ToLowerInvariant()
if ($target.Ref -eq $production.ref -or $targetHostLower.Contains($productionRefLower)) {
  Write-Host "REFUSED: target is the production project ($($production.ref)). Nothing was executed."
  exit 2
}

if ($target.Local) {
  if (-not $AllowLocal) {
    Write-Host "REFUSED: local target requires -AllowLocal. Nothing was executed."
    exit 7
  }
  $stagingRef = "local-test"
} else {
  $staging = Read-TargetFile "staging-target.json"
  if ($null -eq $staging) {
    Write-Host "REFUSED: no approved staging target. Create staging/staging-target.json only after owner approval."
    exit 5
  }
  if ($target.Ref -ne $staging.ref) {
    Write-Host "REFUSED: target $($target.Ref) is not the approved staging project $($staging.ref)."
    exit 6
  }
  $stagingRef = $staging.ref
}

if (-not (Get-Command $PsqlPath -ErrorAction SilentlyContinue) -and -not (Test-Path $PsqlPath)) {
  Write-Host "REFUSED: psql not found at '$PsqlPath'."
  exit 4
}

$scriptPath = Join-Path $RepoRoot "staging/rls-checks.sql"
$uri = [Uri]$DatabaseUrl
$dbUser = if ($uri.UserInfo) { [Uri]::UnescapeDataString($uri.UserInfo.Split(":")[0]) } else { "postgres" }
$dbName = $uri.AbsolutePath.Trim("/")
if (-not $dbName) { $dbName = "postgres" }
$dbPort = if ($uri.Port -gt 0) { $uri.Port } else { 5432 }

$password = ""
if ($uri.UserInfo -and $uri.UserInfo.Contains(":")) {
  $password = [Uri]::UnescapeDataString($uri.UserInfo.Substring($uri.UserInfo.IndexOf(":") + 1))
}
$previous = $env:PGPASSWORD
if ($password) { $env:PGPASSWORD = $password }

try {
  Write-Host "Target: host=$($target.Host) staging_ref=$stagingRef production_ref=$($production.ref)"
  & $PsqlPath -X -q -v ON_ERROR_STOP=1 `
    -h $target.Host -p $dbPort -U $dbUser -d $dbName `
    -v "staging_ref=$stagingRef" `
    -v "production_ref=$($production.ref)" `
    -v "user_a=$UserA" `
    -v "user_b=$UserB" `
    -f $scriptPath
  $code = $LASTEXITCODE
} finally {
  if ($null -eq $previous) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $previous }
}

if ($code -ne 0) {
  Write-Error "RLS checks failed with exit code $code"
  exit $code
}
Write-Host "RLS checks passed"
