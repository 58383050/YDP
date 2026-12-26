$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-r3-r5\group-l2-evidence'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-r3-r5-target'

$env:PATH = "D:\tmp\r275-astra24-bin;$s\bin;$s\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;$env:PATH"
$env:CARGO_HOME = Join-Path $s 'cache'
$env:CARGO_TARGET_DIR = $target
$env:CC = Join-Path $s 'zigcc.cmd'
$env:AR = Join-Path $s 'zigar.cmd'
$env:ZIG_CC_PATH = Join-Path $s 'cc\ziglang\zig.exe'
$env:CARGO_ENCODED_RUSTFLAGS = "-Cdlltool=$s\llvm-dlltool.cmd" + [char]31 + "-Clinker=rust-lld" + [char]31 + "-Clinker-flavor=ld.lld"
$env:CARGO_BUILD_JOBS = '4'

$cargo = Join-Path $s 'bin\cargo.exe'
$results = @()

function Invoke-Check($id, $file, $arguments, $cwd) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $stdout = Join-Path $logs "$id.stdout.log"
  $stderr = Join-Path $logs "$id.stderr.log"
  $p = Start-Process -FilePath $file -ArgumentList $arguments -WorkingDirectory $cwd -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $sw.Stop()
  $out = if (Test-Path $stdout) { [System.IO.File]::ReadAllText($stdout, [System.Text.Encoding]::UTF8) } else { '' }
  $err = if (Test-Path $stderr) { [System.IO.File]::ReadAllText($stderr, [System.Text.Encoding]::UTF8) } else { '' }
  $combined = ($out + "`n" + $err).Trim()
  $tail = @($combined -split "`r?`n" | Select-Object -Last 12)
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
$code += (Invoke-Check 'rust-fmt' $cargo @('fmt', '--manifest-path', 'native/Cargo.toml', '--', '--check') $runner)
if ($code -eq 0) {
  $code += (Invoke-Check 'rust-build' $cargo @('build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--bins', '--example', 'observe') $runner)
}
if ($code -eq 0) {
  $code += (Invoke-Check 'rust-test' $cargo @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--no-fail-fast', '--', '--nocapture') $runner)
}
if ($code -eq 0) {
  $nativeL0 = Join-Path $target 'release\native-l0.exe'
  $code += (Invoke-Check 'rust-native-l0' $nativeL0 @((Join-Path $workspace 'artifacts\refactor\pure-rust-r3-r5\scope.txt')) $runner)
}

$rustcVersion = (& (Join-Path $s 'bin\rustc.exe') --version) -join ' '
$cargoVersion = (& $cargo --version) -join ' '
$payload = [ordered]@{
  toolchain = [ordered]@{
    cargo = $cargo
    rustc = (Join-Path $s 'bin\rustc.exe')
    rustcVersion = $rustcVersion
    cargoVersion = $cargoVersion
    cargoHome = $env:CARGO_HOME
    targetDir = $target
    jobs = 4
    cc = $env:CC
    encodedRustflags = $env:CARGO_ENCODED_RUSTFLAGS
  }
  results = $results
}
[System.IO.File]::WriteAllText(
  (Join-Path $ev 'rust-results.json'),
  ($payload | ConvertTo-Json -Depth 8),
  (New-Object System.Text.UTF8Encoding($false))
)
exit $code
