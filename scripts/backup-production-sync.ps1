<#
  Backup of production sync tables before applying user_dishes migration.
  Writes outside the repository, never prints the password.

  Usage:
    $env:DATABASE_URL = "postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup-production-sync.ps1 `
      -OutputDirectory "C:\Users\<user>\MELORA-backups\2026-12-01" `
      -PgDump "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe"
#>
param(
  [Parameter(Mandatory = $true)][string]$OutputDirectory,
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [string]$PgDump = "pg_dump"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

function Read-ProductionTarget {
  $file = Join-Path $repoRoot "staging/production-target.json"
  if (-not (Test-Path $file)) { throw "REFUSED: staging/production-target.json is missing" }
  $target = Get-Content $file -Raw | ConvertFrom-Json
  if (-not $target.ref) { throw "REFUSED: production target is invalid" }
  return $target
}

if (-not $DatabaseUrl) { throw "REFUSED: DATABASE_URL is not set" }
$uri = $null
if (-not [Uri]::TryCreate($DatabaseUrl, [UriKind]::Absolute, [ref]$uri)) { throw "REFUSED: invalid DATABASE_URL" }
if ($uri.Scheme -notin @("postgres", "postgresql")) { throw "REFUSED: unsupported scheme" }
$hostName = $uri.Host.ToLowerInvariant()
$userName = if ($uri.UserInfo) { [Uri]::UnescapeDataString($uri.UserInfo.Split(":")[0]) } else { "postgres" }

$ref = $null
$direct = [regex]::Match($hostName, "^db\.([a-z0-9]{20})\.supabase\.co$")
if ($direct.Success) { $ref = $direct.Groups[1].Value }
$plain = [regex]::Match($hostName, "^([a-z0-9]{20})\.supabase\.co$")
if (-not $ref -and $plain.Success) { $ref = $plain.Groups[1].Value }
$pooler = [regex]::Match($hostName, "^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$")
if (-not $ref -and $pooler.Success) {
  $userRef = [regex]::Match($userName, "^postgres\.([a-z0-9]{20})$")
  if ($userRef.Success) { $ref = $userRef.Groups[1].Value }
}
if (-not $ref) { throw "REFUSED: cannot determine project ref from DATABASE_URL" }

$production = Read-ProductionTarget
if ($ref -ne $production.ref) {
  throw "REFUSED: this backup script is for production $($production.ref) only"
}

$resolvedOut = [System.IO.Path]::GetFullPath($OutputDirectory)
$resolvedRepo = [System.IO.Path]::GetFullPath($repoRoot)
if ($resolvedOut.StartsWith($resolvedRepo, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "REFUSED: backup directory must be outside the repository"
}
New-Item -ItemType Directory -Force -Path $resolvedOut | Out-Null

if (-not (Get-Command $PgDump -ErrorAction SilentlyContinue) -and -not (Test-Path $PgDump)) {
  throw "REFUSED: pg_dump not found at '$PgDump'"
}

$dbName = $uri.AbsolutePath.Trim("/")
if (-not $dbName) { $dbName = "postgres" }
$dbPort = if ($uri.Port -gt 0) { $uri.Port } else { 5432 }
$password = ""
if ($uri.UserInfo -and $uri.UserInfo.Contains(":")) {
  $password = [Uri]::UnescapeDataString($uri.UserInfo.Substring($uri.UserInfo.IndexOf(":") + 1))
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $resolvedOut "melora-sync-$stamp.dump"
$previous = $env:PGPASSWORD
if ($password) { $env:PGPASSWORD = $password }

try {
  & $PgDump -h $hostName -p $dbPort -U $userName -d $dbName `
    --format=custom --no-owner --no-privileges `
    --table=public.diary_entries --table=public.favorites `
    --table=public.user_notes --table=public.user_settings `
    --file=$dumpFile
  $code = $LASTEXITCODE
} finally {
  if ($null -eq $previous) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue } else { $env:PGPASSWORD = $previous }
}

if ($code -ne 0) { throw "pg_dump failed with exit code $code" }
$hash = (Get-FileHash $dumpFile -Algorithm SHA256).Hash
Set-Content -Path ($dumpFile + ".sha256") -Value "$hash  $(Split-Path -Leaf $dumpFile)" -Encoding ASCII
Write-Host "Backup written: $dumpFile"
Write-Host "SHA256: $hash"
Write-Host "Tables: diary_entries, favorites, user_notes, user_settings"
