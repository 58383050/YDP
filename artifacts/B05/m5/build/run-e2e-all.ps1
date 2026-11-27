# B05 M5 remediation r1: full e2e regression entry. Playwright teardown is very slow in this
# sandbox, so stop as soon as the summary line appears.
param(
  [string]$SpecPath = "tests/e2e",
  [int]$Workers = 4
)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Set-Location "D:\program files\tools\codeg-YDP"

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
$log = "artifacts\B05\m5\build\e2e-all.log"
if (Test-Path $log) { Remove-Item $log -Force }

$argList = @("test", $SpecPath, "--reporter=list", ("--workers=" + $Workers))
"ARGS: " + ($argList -join " | ")
$proc = Start-Process -FilePath "node_modules\.bin\playwright.cmd" `
  -ArgumentList $argList `
  -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru -WindowStyle Hidden

$done = $false
for ($i = 0; $i -lt 300; $i++) {
  Start-Sleep -Seconds 4
  if (-not (Test-Path $log)) { continue }
  $txt = [string](Get-Content $log -Raw -Encoding UTF8)
  if ([string]::IsNullOrEmpty($txt)) { continue }
  if ($txt -match "(?m)^\s+\d+ (passed|failed)") { $done = $true; "SUMMARY after $($i * 4)s"; break }
}
if (-not $done) { "NO SUMMARY (timeout)" }

Get-Content $log -Encoding UTF8 | Select-String -Pattern "^\s+\d+ (passed|failed|flaky)|^  not ok " | Select-Object -Last 20
Stop-Process -Id $proc.Id -ErrorAction SilentlyContinue
Clear-Port 15199
