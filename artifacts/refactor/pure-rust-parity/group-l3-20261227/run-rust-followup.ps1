$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-l3-20261227'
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
$results = @()

function Invoke-Check($id, $file, $arguments, $cwd) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $stdout = Join-Path $logs "$id.stdout.log"
  $stderr = Join-Path $logs "$id.stderr.log"
  $argLine = ($arguments | ForEach-Object {
    if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
  }) -join ' '
  $p = Start-Process -FilePath $file -ArgumentList $argLine -WorkingDirectory $cwd -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $sw.Stop()
  $out = if (Test-Path $stdout) { [System.IO.File]::ReadAllText($stdout, [System.Text.Encoding]::UTF8) } else { '' }
  $err = if (Test-Path $stderr) { [System.IO.File]::ReadAllText($stderr, [System.Text.Encoding]::UTF8) } else { '' }
  $combined = ($out + "`n" + $err).Trim()
  $tail = @($combined -split "`r?`n" | Select-Object -Last 14)
  $script:results += [ordered]@{
    id = $id
    command = @($file) + $arguments
    cwd = $cwd
    status = $p.ExitCode
    durationMs = [int]$sw.ElapsedMilliseconds
    stdoutBytes = [System.Text.Encoding]::UTF8.GetByteCount($out)
    stderrBytes = [System.Text.Encoding]::UTF8.GetByteCount($err)
    tail = $tail
    log = $stdout
    errLog = $stderr
  }
  Write-Host "$(if ($p.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }) $id ($([int]$sw.ElapsedMilliseconds) ms)"
  return $p.ExitCode
}

$code = 0
$code += (Invoke-Check 'rust-test' $cargo @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--no-fail-fast', '--', '--nocapture') $runner)
$nativeBuildCode = (Invoke-Check 'rust-native-l0-build' $cargo @('build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--bin', 'native-l0') $runner)
$code += $nativeBuildCode
if ($nativeBuildCode -eq 0) {
  $nativeL0 = Join-Path $target 'release\native-l0.exe'
  $scope = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\scope.txt'
  $nativeCode = (Invoke-Check 'rust-native-l0' $nativeL0 @($scope) $runner)
  $code += $nativeCode
  $nativeLog = Join-Path $logs 'rust-native-l0.stdout.log'
  $nativeLines = if (Test-Path -LiteralPath $nativeLog) {
    @([System.IO.File]::ReadAllLines($nativeLog, [System.Text.Encoding]::UTF8) | Where-Object { $_.Trim() }).Count
  } else { 0 }
  $nativeRecord = [ordered]@{
    command = "$nativeL0 $scope"
    cwd = $runner
    exitCode = $nativeCode
    lines = $nativeLines
    scope = $scope
    log = $nativeLog
  }
  [System.IO.File]::WriteAllText(
    (Join-Path $ev 'native-l0-run.json'),
    ($nativeRecord | ConvertTo-Json -Depth 4),
    (New-Object System.Text.UTF8Encoding($false))
  )
}

[System.IO.File]::WriteAllText(
  (Join-Path $ev 'rust-followup-results.json'),
  ([ordered]@{ results = $results } | ConvertTo-Json -Depth 8),
  (New-Object System.Text.UTF8Encoding($false))
)
exit $code
