$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b15-20261227'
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

function Invoke-Step([string]$id, [string[]]$arguments, [string]$cwd) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $stdout = Join-Path $logs "$id.stdout.log"
    $stderr = Join-Path $logs "$id.stderr.log"
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $cwd -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $sw.Stop()
    Write-Host ("{0} {1} exit={2} durationMs={3}" -f $(if ($p.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }), $id, $p.ExitCode, [int]$sw.ElapsedMilliseconds)
    return [ordered]@{
        command    = @($cargo) + $arguments
        cwd        = $cwd
        exitCode   = $p.ExitCode
        durationMs = [int]$sw.ElapsedMilliseconds
        stdoutLog  = $stdout
        stderrLog  = $stderr
    }
}

$results = @()
$results += Invoke-Step 'recheck-single' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::startup_switch::failed_sidecar_move_restores_already_moved_files', '--', '--nocapture') $runner
$results += Invoke-Step 'recheck-module' @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity', 'contracts::startup_switch::', '--', '--nocapture') $runner

[System.IO.File]::WriteAllText(
    (Join-Path $ev 'recheck.json'),
    ($results | ConvertTo-Json -Depth 8),
    (New-Object System.Text.UTF8Encoding($false))
)
