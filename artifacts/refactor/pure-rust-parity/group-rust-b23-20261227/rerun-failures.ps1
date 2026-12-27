$ErrorActionPreference = 'Stop'
$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b23-20261227'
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

function Invoke-Rerun([string]$id, [string[]]$arguments) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $stdout = Join-Path $logs "$id.stdout.log"
    $stderr = Join-Path $logs "$id.stderr.log"
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $sw.Stop()
    Write-Host ("{0} {1} exit={2} durationMs={3}" -f $(if ($p.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }), $id, $p.ExitCode, [int]$sw.ElapsedMilliseconds)
    return [ordered]@{ id = $id; command = @($cargo) + $arguments; cwd = $runner; exitCode = $p.ExitCode; durationMs = [int]$sw.ElapsedMilliseconds; stdoutLog = $stdout; stderrLog = $stderr }
}

$results = @()
$results += Invoke-Rerun 'rerun-download-recovery' @('test','--release','--locked','--manifest-path','native/Cargo.toml','--test','download','interrupted::recovery::short_response_is_retried_without_a_range_or_a_second_user_action','--','--nocapture')
$results += Invoke-Rerun 'rerun-archives-snapshot' @('test','--release','--locked','--manifest-path','native/Cargo.toml','--test','parity','contracts::inventory::archives::snapshot_restores_links_tags_and_cluster_without_the_donor','--','--nocapture')
$results += Invoke-Rerun 'rerun-combined-inbox' @('test','--release','--locked','--manifest-path','native/Cargo.toml','--test','parity','contracts::inventory::controls::combined_inbox','--','--nocapture')
$summary = [ordered]@{ capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o'); results = $results; allPassed = (@($results | Where-Object { $_.exitCode -ne 0 }).Count -eq 0) }
[System.IO.File]::WriteAllText((Join-Path $ev 'rerun-failures.json'), ($summary | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("allPassed={0}" -f $summary.allPassed)
