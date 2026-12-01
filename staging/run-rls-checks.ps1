<#
  Guarded runner for staging/rls-checks.sql.
  Usage:
    ./staging/run-rls-checks.ps1 -DatabaseUrl "postgresql://postgres.<ref>:<pass>@aws-0-eu-central-1.pooler.supabase.com:6543/postgres" -UserA <uuid> -UserB <uuid>
    ./staging/run-rls-checks.ps1 -DatabaseUrl "postgresql://postgres:postgres@127.0.0.1:55432/melora_staging" -UserA ... -UserB ... -PsqlPath "C:\...\psql.exe"

  Refuses production and unknown targets before connecting.
  The password is passed via PGPASSWORD and never printed.
#>
param(
  [Parameter(Mandatory = $true)][string]$DatabaseUrl,
  [Parameter(Mandatory = $true)][string]$UserA,
  [Parameter(Mandatory = $true)][string]$UserB,
  [string]$RepoRoot = "",
  [string]$PsqlPath = "psql"
)

if (-not $RepoRoot) {
  $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  if (-not $scriptDir) { throw "REFUSED: cannot resolve script directory" }
  $RepoRoot = Split-Path -Parent $scriptDir
}

$ErrorActionPreference = "Stop"

function Get-ProductionRef {
  $config = Join-Path $RepoRoot "supabase-config.js"
  if (-not (Test-Path $config)) { throw "REFUSED: supabase-config.js not found" }
  $node = Get-Command node -ErrorAction SilentlyContinue
  if ($node) {
    $ref = & node -e "const c=require('fs').readFileSync(process.argv[1],'utf8');const i=c.indexOf('https://');const rest=c.slice(i+8);const ref=rest.slice(0,rest.indexOf('.supabase.co'));if(!ref){process.exit(1)}process.stdout.write(ref)" $config
    if ($LASTEXITCODE -eq 0 -and $ref) { return ([string]$ref).Trim() }
  }
  $text = Get-Content $config -Raw
  $match = [regex]::Match($text, "https://([a-z0-9]+).supabase.co")
  if (-not $match.Success) { throw "REFUSED: cannot read production project ref from supabase-config.js" }
  return $match.Groups[1].Value.Trim()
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
  $direct = [regex]::Match($hostName, "^db\.([a-z0-9]{20})\.supabase\.co$")
  if ($direct.Success) { return @{ Ref = $direct.Groups[1].Value; Host = $hostName; Local = $false } }
  $plain = [regex]::Match($hostName, "^([a-z0-9]{20})\.supabase\.co$")
  if ($plain.Success) { return @{ Ref = $plain.Groups[1].Value; Host = $hostName; Local = $false } }
  $pooler = [regex]::Match($hostName, "^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$")
  if ($pooler.Success) {
    $userRef = [regex]::Match($userName, "^postgres\.([a-z0-9]{20})$")
    if ($userRef.Success) { return @{ Ref = $userRef.Groups[1].Value; Host = $hostName; Local = $false } }
    throw "REFUSED: pooler username must be postgres.<project-ref>"
  }
  throw "REFUSED: unknown database target '$hostName'"
}

$productionRef = Get-ProductionRef
$target = Resolve-Target $DatabaseUrl
$productionRefLower = $productionRef.Trim().ToLowerInvariant()
$targetHostLower = $target.Host.Trim().ToLowerInvariant()
if ($target.Ref.Trim().ToLowerInvariant() -eq $productionRefLower -or $targetHostLower.Contains($productionRefLower)) {
  Write-Host "REFUSED: target is the production project ($productionRef). Nothing was executed."
  exit 2
}
if (-not $target.Local -and $target.Ref -notmatch "^[a-z0-9]{20}$") {
  Write-Host "REFUSED: cannot confirm staging project ref."
  exit 3
}

if (-not (Get-Command $PsqlPath -ErrorAction SilentlyContinue) -and -not (Test-Path $PsqlPath)) {
  Write-Error "psql not found at '$PsqlPath'."
  exit 4
}

$scriptPath = Join-Path $PSScriptRoot "rls-checks.sql"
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
  Write-Host "Target: host=$($target.Host) staging_ref=$($target.Ref) production_ref=$productionRef"
  & $PsqlPath -X -q -v ON_ERROR_STOP=1 `
    -h $target.Host -p $dbPort -U $dbUser -d $dbName `
    -v "staging_ref=$($target.Ref)" `
    -v "production_ref=$productionRef" `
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
