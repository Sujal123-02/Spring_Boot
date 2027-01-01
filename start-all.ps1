param(
    [switch]$CoreOnly
)

# Starts Weekend microservices + Frontend in separate titled PowerShell windows.
# Loads Spring_Boot\.env automatically and skips any port already running.
# Usage:
#   .\start-all.ps1            # starts all 10 backend services + Frontend (3000)
#   .\start-all.ps1 -CoreOnly  # starts only identity, Booking, Experience, Payment, Notification + Frontend

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $root ".env"

if (-not (Test-Path $envFile)) {
    Write-Host "ERROR: .env file not found at $envFile" -ForegroundColor Red
    exit 1
}

function Test-PortListening([int]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Start-ServiceWindow([string]$Title, [string]$WorkDir, [int]$Port, [string]$Command, [int]$MaxPool = 0, [int]$MinIdle = 0) {
    if (Test-PortListening $Port) {
        Write-Host "[SKIP] $Title (port $Port already running)" -ForegroundColor DarkGray
        return
    }
    Write-Host "[START] $Title (port $Port)..." -ForegroundColor Cyan
    $poolSetup = ""
    if ($MaxPool -gt 0) {
        # Pass JDBC URL via Spring Boot env var + -EncodedCommand so '&' never trips PowerShell parsing
        $poolSetup = "`$env:SPRING_DATASOURCE_URL = ('jdbc:mysql://{0}:{1}/{2}?sslMode=REQUIRED&allowPublicKeyRetrieval=true&connectTimeout=20000&socketTimeout=30000' -f `$env:DB_HOST, `$env:DB_PORT, `$env:DB_NAME); `$env:SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE = '$MaxPool'; `$env:SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE = '$MinIdle'; "
    }
    $loadEnv = "Get-Content '$envFile' | ForEach-Object { if (`$_ -match '^\s*([^#=]+?)\s*=\s*(.*)\s*`$') { [Environment]::SetEnvironmentVariable(`$matches[1], `$matches[2], 'Process') } }; "
    $fullCmd = "`$Host.UI.RawUI.WindowTitle = '$Title ($Port)'; $loadEnv $poolSetup Set-Location '$WorkDir'; $Command"
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($fullCmd))
    Start-Process powershell -ArgumentList "-NoExit", "-EncodedCommand", $encoded | Out-Null
}

$backend = Join-Path $root "Backend"
$frontend = Join-Path $root "Frontend"

# Always start Frontend first
Start-ServiceWindow "Frontend" $frontend 3000 "npm run dev"

# Batch 1: Core auth, payment, notification
Start-ServiceWindow "identity"            (Join-Path $backend "identity")            9001 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1
Start-ServiceWindow "PaymentService"      (Join-Path $backend "PaymentService")      9006 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1
Start-ServiceWindow "NotificationService" (Join-Path $backend "NotificationService") 9007 ".\mvnw.cmd spring-boot:run" -MaxPool 2 -MinIdle 1

Write-Host "Waiting 10s before starting Booking & Experience (prevents Railway connection drop)..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Batch 2: Booking & Experience (staggered)
Start-ServiceWindow "Booking"    (Join-Path $backend "Booking")    9004 ".\mvnw.cmd spring-boot:run" -MaxPool 6 -MinIdle 1
Start-Sleep -Seconds 8
Start-ServiceWindow "Experience" (Join-Path $backend "Experience") 9005 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1

if (-not $CoreOnly) {
    Write-Host "Waiting 10s before starting Organizer, Venue & Community..." -ForegroundColor Yellow
    Start-Sleep -Seconds 10

    # Batch 3: Organizer, Venue, Community
    Start-ServiceWindow "organizer"        (Join-Path $backend "organizer")        9002 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1
    Start-ServiceWindow "venue"            (Join-Path $backend "venue")            9003 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1
    Start-ServiceWindow "CommunityService" (Join-Path $backend "CommunityService") 9010 ".\mvnw.cmd spring-boot:run" -MaxPool 3 -MinIdle 1

    Write-Host "Waiting 10s before starting Search & Analytics..." -ForegroundColor Yellow
    Start-Sleep -Seconds 10

    # Batch 4: Search & Analytics
    Start-ServiceWindow "SearchService"    (Join-Path $backend "SearchService")    9008 ".\mvnw.cmd spring-boot:run" -MaxPool 2 -MinIdle 1
    Start-ServiceWindow "AnalyticsService" (Join-Path $backend "AnalyticsService") 9009 ".\mvnw.cmd spring-boot:run" -MaxPool 2 -MinIdle 1
}

Write-Host ""
if ($CoreOnly) {
    Write-Host "Core services launched (9001, 9004, 9005, 9006, 9007, 3000)." -ForegroundColor Green
} else {
    Write-Host "All 10 backend services + Frontend launched (9001-9010, 3000)." -ForegroundColor Green
}
Write-Host "Give Spring Boot ~30-60s to finish binding all ports. Run .\stop-all.ps1 to stop everything." -ForegroundColor DarkGray
