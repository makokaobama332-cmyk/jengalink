# Exports the current JengaLink data into %TEMP%\jengalink-seed for migration to a VPS.
# Run from anywhere; it stops the local Docker stack briefly to get a clean snapshot.

$ErrorActionPreference = 'Stop'

$projectDir = Split-Path -Parent $PSScriptRoot
Set-Location $projectDir

$seed = Join-Path $env:TEMP 'jengalink-seed'
$composeFiles = @('-f', 'docker-compose.yml', '-f', 'docker-compose.tunnel.yml')

function Invoke-Docker {
    param([string[]]$Arguments)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & docker @Arguments 2>&1 | Out-Null
    $code = $LASTEXITCODE
    $ErrorActionPreference = $previous
    if ($code -ne 0) { throw "docker $($Arguments -join ' ') failed with exit code $code" }
}

Write-Host 'Stopping the local stack for a consistent export...'
Invoke-Docker -Arguments (@('compose') + $composeFiles + @('stop'))

Write-Host 'Checkpointing SQLite WAL into the main database...'
Invoke-Docker -Arguments @(
    'exec', 'buildlink-backend', 'node', '-e',
    "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/var/lib/buildlink/buildlink.sqlite');db.exec('PRAGMA wal_checkpoint(TRUNCATE)');db.close();"
)

Remove-Item -Recurse -Force $seed -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $seed | Out-Null
Invoke-Docker -Arguments @('cp', 'buildlink-backend:/var/lib/buildlink/.', $seed)

Write-Host ''
Write-Host "Export ready: $seed"
Write-Host 'Copy it to the VPS with:'
Write-Host "  scp -r `"$seed`" USER@VPS_IP:/tmp/jengalink-seed"
Write-Host ''
Write-Host 'The local stack is still stopped. Start it again with:'
Write-Host "  docker compose $($composeFiles -join ' ') up -d"
