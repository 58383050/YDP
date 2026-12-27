$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b37-20261228'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'

$env:PATH = 'D:\tmp\r275-astra24-bin;' + $s + '\bin;' + $s + '\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained;' + $env:PATH
$env:CARGO_HOME = Join-Path $s 'cache'
$env:CARGO_TARGET_DIR = $target
$env:CARGO_NET_OFFLINE = 'true'
$env:CC = Join-Path $s 'zigcc.cmd'
$env:AR = Join-Path $s 'zigar.cmd'
$env:ZIG_CC_PATH = Join-Path $s 'cc\ziglang\zig.exe'
$env:CARGO_ENCODED_RUSTFLAGS = '-Cdlltool=' + $s + '\llvm-dlltool.cmd' + [char]31 + '-Clinker=rust-lld' + [char]31 + '-Clinker-flavor=ld.lld'
$env:CARGO_BUILD_JOBS = '4'
$env:CARGO_TERM_COLOR = 'never'
$env:TEMP = $temp
$env:TMP = $temp

$cargo = Join-Path $s 'bin\cargo.exe'
$q = [char]34
$stdout = Join-Path $logs 'rust-test-failing-rerun.stdout.log'
$stderr = Join-Path $logs 'rust-test-failing-rerun.stderr.log'
$filter = 'contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths'
$arguments = @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', $filter, '--', '--nocapture')
$argLine = ($arguments | ForEach-Object { if ($_ -match '\s') { $q + $_ + $q } else { $_ } }) -join ' '
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$p = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
$sw.Stop()
$meta = [ordered]@{
    command    = @($cargo) + $arguments
    cwd        = $runner
    exitCode   = $p.ExitCode
    durationMs = [int]$sw.ElapsedMilliseconds
    stdoutLog  = $stdout
    stderrLog  = $stderr
}
$metaPath = Join-Path $ev 'rust-test-failing-rerun.json'
[System.IO.File]::WriteAllText($metaPath, ($meta | ConvertTo-Json -Depth 8), (New-Object System.Text.UTF8Encoding($false)))
Write-Output ('rerun exit={0} durationMs={1}' -f $p.ExitCode, [int]$sw.ElapsedMilliseconds)
exit $p.ExitCode
