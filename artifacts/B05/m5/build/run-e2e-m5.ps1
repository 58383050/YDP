# B05 M5 整改 r1：三条 M5 e2e 的运行入口（本沙箱 teardown 极慢，出齐 3 条结果即退出）。
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = "D:\program files\tools\codeg-YDP"
Set-Location $root

function Clear-Port([int]$port) {
  $conns = netstat -ano | Select-String ":$port"
  $procIds = $conns | ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique
  foreach ($procId in $procIds) {
    if ($procId -match '^\d+$') { Stop-Process -Id ([int]$procId) -ErrorAction SilentlyContinue }
  }
}

Clear-Port 15199
Start-Sleep -Seconds 2
$env:R275_PORT = "15199"
$log = "artifacts\B05\m5\build\e2e-m5.log"
if (Test-Path $log) { Remove-Item $log -Force }

$proc = Start-Process -FilePath "node_modules\.bin\playwright.cmd" `
  -ArgumentList "test", "tests/e2e/waterfall/cluster.spec.js", "tests/e2e/waterfall/dpy.spec.js", "tests/e2e/waterfall/admission.spec.js", "--reporter=list", "--workers=2" `
  -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru -WindowStyle Hidden

$found = $false
for ($i = 0; $i -lt 90; $i++) {
  Start-Sleep -Seconds 4
  if (-not (Test-Path $log)) { continue }
  $txt = [string](Get-Content $log -Raw -Encoding UTF8)
  if ([string]::IsNullOrEmpty($txt)) { continue }
  $oks = ([regex]::Matches($txt, "  ok \d+ ")).Count
  $nots = ([regex]::Matches($txt, "  not ok \d+ ")).Count
  if (($oks + $nots) -ge 3) { $found = $true; "RESULTS after $($i * 4)s (ok=$oks notok=$nots)"; break }
}
if (-not $found) { "TIMEOUT without 3 results" }

Get-Content $log -Encoding UTF8 | Select-String -Pattern "  ok |  not ok |Error:|expect\(" | Select-Object -Last 12
Stop-Process -Id $proc.Id -ErrorAction SilentlyContinue
Clear-Port 15199
