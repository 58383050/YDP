$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b26-20261227'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'
New-Item -ItemType Directory -Force -Path $logs, $target, $temp | Out-Null

$env:PATH = 'D:\tmp\r275-astra24-bin;' + $s + '\bin;' + $s + '\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;' + $env:PATH
$env:CARGO_HOME = Join-Path $s 'cache'
$env:CARGO_TARGET_DIR = $target
$env:CARGO_NET_OFFLINE = 'true'
$env:CC = Join-Path $s 'zigcc.cmd'
$env:AR = Join-Path $s 'zigar.cmd'
$env:ZIG_CC_PATH = Join-Path $s 'cc\ziglang\zig.exe'
$env:CARGO_ENCODED_RUSTFLAGS = '-Cdlltool=' + $s + '\llvm-dlltool.cmd' + [char]31 + '-Clinker=rust-lld' + [char]31 + '-Clinker-flavor=ld.lld'
$env:CARGO_BUILD_JOBS = '4'
$env:TEMP = $temp
$env:TMP = $temp

$cargo = Join-Path $s 'bin\cargo.exe'
$arguments = @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::inventory::directory::', '--', '--nocapture')
$stdout = Join-Path $logs 'rust-test-directory-rerun.stdout.log'
$stderr = Join-Path $logs 'rust-test-directory-rerun.stderr.log'
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$p = Start-Process -FilePath $cargo -ArgumentList ($arguments -join ' ') -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
$sw.Stop()
$result = [ordered]@{
    command    = @($cargo) + $arguments
    cwd        = $runner
    filter     = 'contracts::inventory::directory::'
    exitCode   = $p.ExitCode
    durationMs = [int]$sw.ElapsedMilliseconds
    stdoutLog  = $stdout
    stderrLog  = $stderr
}
$path = Join-Path $ev 'rust-test-directory-rerun.json'
[System.IO.File]::WriteAllText($path, ($result | ConvertTo-Json -Depth 8), (New-Object System.Text.UTF8Encoding($false)))
Write-Output ('directory-rerun exit={0} durationMs={1}' -f $p.ExitCode, [int]$sw.ElapsedMilliseconds)
exit $p.ExitCode
