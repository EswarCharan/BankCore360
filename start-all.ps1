# BankCore360 - orchestrated startup
# Launches every microservice in dependency order:
#   1. eureka-server    (8761)
#   2. config-server    (8888)
#   3. all microservices in parallel
#
# Usage:   .\start-all.ps1
# Stop:    .\stop-all.ps1

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

$bootOrder = @(
    @{ Name = "eureka-server"; Folder = "eureka-server"; Port = 8761; Mvnw = $true },
    @{ Name = "config-server"; Folder = "config-server"; Port = 8888; Mvnw = $true }
)

$microservices = @(
    @{ Name = "api-gateway";          Folder = "api-gateway";          Port = 9080; Mvnw = $true  },
    @{ Name = "auth-service";         Folder = "auth-service";         Port = 8087; Mvnw = $true  },
    @{ Name = "customer-service";     Folder = "customer-service";     Port = 8082; Mvnw = $true  },
    @{ Name = "account-service";      Folder = "account-service";      Port = 8083; Mvnw = $true  },
    @{ Name = "transaction-service";  Folder = "transaction-service";  Port = 8084; Mvnw = $true  },
    @{ Name = "loan-service";         Folder = "loan-service";         Port = 8085; Mvnw = $true  },
    @{ Name = "notification-service"; Folder = "notification-service"; Port = 8086; Mvnw = $true  }
)

function Start-ServiceWindow {
    param($svc)

    $folder = Join-Path $root $svc.Folder
    if (-not (Test-Path $folder)) {
        Write-Host ("[skip] {0} - folder not found: {1}" -f $svc.Name, $folder) -ForegroundColor Yellow
        return
    }

    if ($svc.Mvnw -and (Test-Path (Join-Path $folder "mvnw.cmd"))) {
        $cmd = ".\mvnw.cmd spring-boot:run"
    } else {
        $cmd = "mvn spring-boot:run"
    }

    $title = "BC360 :: " + $svc.Name
    Write-Host ("[start] {0} on port {1}" -f $svc.Name, $svc.Port) -ForegroundColor Cyan

    $inner = "`$Host.UI.RawUI.WindowTitle = '$title'; Set-Location '$folder'; $cmd"
    Start-Process powershell.exe -WindowStyle Minimized -ArgumentList @("-NoExit", "-Command", $inner)
}

function Wait-ForPort {
    param([int]$Port, [string]$Name, [int]$TimeoutSec = 180)

    Write-Host ("[wait] {0} on port {1} (up to {2}s) " -f $Name, $Port, $TimeoutSec) -NoNewline
    $deadline = (Get-Date).AddSeconds($TimeoutSec)

    while ((Get-Date) -lt $deadline) {
        try {
            $tcp = New-Object Net.Sockets.TcpClient
            $tcp.Connect("localhost", $Port)
            $tcp.Close()
            Write-Host " UP" -ForegroundColor Green
            return $true
        } catch {
            Start-Sleep -Seconds 2
            Write-Host "." -NoNewline
        }
    }
    Write-Host " TIMEOUT" -ForegroundColor Red
    return $false
}

foreach ($svc in $bootOrder) {
    Start-ServiceWindow $svc
    if (-not (Wait-ForPort -Port $svc.Port -Name $svc.Name)) {
        Write-Host ("Aborting: {0} did not come up. Check its window." -f $svc.Name) -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "Config server is up - launching microservices in parallel..." -ForegroundColor Green
foreach ($svc in $microservices) {
    Start-ServiceWindow $svc
    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "All services launched." -ForegroundColor Green
Write-Host "  Eureka dashboard : http://localhost:8761"
Write-Host "  Config server    : http://localhost:8888"
Write-Host "  API gateway      : http://localhost:9080"
Write-Host ""
Write-Host "Each service runs in its own (minimised) PowerShell window."
Write-Host "To shut everything down, run: .\stop-all.ps1"
