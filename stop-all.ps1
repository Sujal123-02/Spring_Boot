# Stops all Weekend services listening on ports 9001-9010 and 3000.

@(9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009, 9010, 3000) | ForEach-Object {
    $port = $_
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        $conns | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
            Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
            Write-Host "[STOPPED] Port $port (PID $_)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "[IDLE]    Port $port" -ForegroundColor DarkGray
    }
}
Write-Host "Done." -ForegroundColor Green
