# Stops leftover dev servers (Vite + Express) so npm run dev can bind cleanly.
$ErrorActionPreference = 'SilentlyContinue'
$killPorts = @(3000, 3001, 3002, 5173, 5000, 5001, 8080, 4000, 3500, 4200, 9000)

foreach ($port in $killPorts) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    $procId = $c.OwningProcess
    if ($procId -and $procId -ne 0) {
      Write-Host "Stopping PID $procId (port $port)"
      Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    }
  }
}

Start-Sleep -Milliseconds 400

Write-Host ""
Write-Host "Dev ports cleared. If npm run dev still fails, close other terminals running dev."
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
  Where-Object { $_.LocalPort -in @(3000, 3001, 3002, 5000, 5173) } |
  Select-Object LocalAddress, LocalPort, OwningProcess |
  Sort-Object LocalPort |
  Format-Table
