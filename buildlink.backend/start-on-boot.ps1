# Starts the JengaLink Docker stack (site + Cloudflare Tunnel) after Windows sign-in.
# Installed as the "JengaLink" scheduled task; safe to run repeatedly.

$ErrorActionPreference = 'Stop'

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$dockerExe = 'C:\Users\USER\AppData\Local\Programs\DockerDesktop\frontend\Docker Desktop.exe'
$logDir = Join-Path $env:LOCALAPPDATA 'JengaLink'
$logFile = Join-Path $logDir 'startup.log'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Write-Log {
    param([string]$Message)
    "$(Get-Date -Format o) $Message" | Out-File -FilePath $logFile -Append -Encoding utf8
}

function Test-DockerDaemon {
    # Use cmd.exe so native stderr never becomes a terminating PowerShell error.
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & cmd.exe /c 'docker info >nul 2>&1' | Out-Null
    $code = $LASTEXITCODE
    $ErrorActionPreference = $previous
    return $code -eq 0
}

Set-Location $projectDir

try {
    Write-Log 'JengaLink startup started.'

    if (-not (Test-DockerDaemon)) {
        if (-not (Test-Path $dockerExe)) {
            throw "Docker Desktop not found at $dockerExe"
        }
        Write-Log 'Starting Docker Desktop.'
        Start-Process -FilePath $dockerExe -WindowStyle Hidden

        $deadline = (Get-Date).AddMinutes(4)
        do {
            Start-Sleep -Seconds 10
        } until ((Test-DockerDaemon) -or (Get-Date) -ge $deadline)

        if (-not (Test-DockerDaemon)) {
            throw 'Docker daemon did not become ready within 4 minutes.'
        }
    }

    Write-Log 'Starting Docker Compose stack.'
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    docker compose -f docker-compose.yml -f docker-compose.tunnel.yml up -d | Out-Null
    $composeExitCode = $LASTEXITCODE
    $ErrorActionPreference = $previous
    if ($composeExitCode -ne 0) {
        throw "docker compose up failed with exit code $composeExitCode"
    }

    Write-Log 'JengaLink startup finished.'
} catch {
    Write-Log "ERROR: $($_.Exception.Message)"
    exit 1
}
