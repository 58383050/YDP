$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-l3-recheck-20261227'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'

New-Item -ItemType Directory -Force -Path $logs, $target, $temp | Out-Null

$env:PATH = "D:\tmp\r275-astra24-bin;$s\bin;$s\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;$env:PATH"
$env:CARGO_HOME = Join-Path $s 'cache'
$env:CARGO_TARGET_DIR = $target
$env:CARGO_NET_OFFLINE = 'true'
$env:CC = Join-Path $s 'zigcc.cmd'
$env:AR = Join-Path $s 'zigar.cmd'
$env:ZIG_CC_PATH = Join-Path $s 'cc\ziglang\zig.exe'
$env:CARGO_ENCODED_RUSTFLAGS = "-Cdlltool=$s\llvm-dlltool.cmd" + [char]31 + "-Clinker=rust-lld" + [char]31 + "-Clinker-flavor=ld.lld"
$env:CARGO_BUILD_JOBS = '4'
$env:TEMP = $temp
$env:TMP = $temp

$cargo = Join-Path $s 'bin\cargo.exe'
$stdout = Join-Path $logs 'rust-test-serial.stdout.log'
$stderr = Join-Path $logs 'rust-test-serial.stderr.log'
$arguments = @(
  'test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml',
  '--test', 'combined', '--', '--test-threads=1', '--nocapture'
)
$argLine = ($arguments | ForEach-Object {
  if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
}) -join ' '
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$process = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner `
  -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
$sw.Stop()

$record = [ordered]@{
  id = 'rust-test-serial-combined'
  command = @($cargo) + $arguments
  cwd = $runner
  exitCode = $process.ExitCode
  durationMs = [int]$sw.ElapsedMilliseconds
  stdout = $stdout
  stderr = $stderr
}
[System.IO.File]::WriteAllText(
  (Join-Path $ev 'rust-test-serial.json'),
  ($record | ConvertTo-Json -Depth 6),
  (New-Object System.Text.UTF8Encoding($false))
)
Write-Host "$(if ($process.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }) rust-test-serial-combined ($([int]$sw.ElapsedMilliseconds) ms)"
exit $process.ExitCode
