# BankCore360 - stop every running service launched by start-all.ps1
# Kills any java/mvn process listening on the known service ports.

$ports = @(8761, 8888, 9080, 8087, 8082, 8083, 8084, 8085, 8086)

foreach ($p in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        try {
            $proc = Get-Process -Id $c.OwningProcess -ErrorAction Stop
            Write-Host "Killing $($proc.ProcessName) (PID $($proc.Id)) on port $p" -ForegroundColor Yellow
            Stop-Process -Id $proc.Id -Force
        } catch {}
    }
}

# also clean up any lingering BC360 launcher windows
Get-Process powershell -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowTitle -like "BC360 ::*" } |
    ForEach-Object {
        Write-Host "Closing launcher window: $($_.MainWindowTitle)" -ForegroundColor Yellow
        Stop-Process -Id $_.Id -Force
    }

Write-Host "Done." -ForegroundColor Green
