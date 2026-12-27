$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b17-20261227'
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

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
}

function Invoke-Recheck([string]$id, [string[]]$arguments) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $stdout = Join-Path $logs "$id.stdout.log"
    $stderr = Join-Path $logs "$id.stderr.log"
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $sw.Stop()
    Write-Host ("{0} {1} exit={2} durationMs={3}" -f $(if ($p.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }), $id, $p.ExitCode, [int]$sw.ElapsedMilliseconds)
    return [ordered]@{
        command    = @($cargo) + $arguments
        cwd        = $runner
        exitCode   = $p.ExitCode
        durationMs = [int]$sw.ElapsedMilliseconds
        stdoutLog  = $stdout
        stderrLog  = $stderr
    }
}

$base = @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--test', 'parity')
$rechecks = @()

$rechecks += Invoke-Recheck 'recheck-range-selection-module' ($base + @('contracts::range_selection::'))
$rechecks += Invoke-Recheck 'recheck-failed-1' ($base + @('contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner'))
$rechecks += Invoke-Recheck 'recheck-failed-2' ($base + @('contracts::range_selection::returning_to_the_top_restores_counts_including_a_distant_owner'))
$rechecks += Invoke-Recheck 'recheck-filtered-counts-module' ($base + @('contracts::filtered_counts::'))
$rechecks += Invoke-Recheck 'recheck-live-search-module' ($base + @('contracts::live_search::'))
$rechecks += Invoke-Recheck 'recheck-scope-changes-module' ($base + @('contracts::scope_changes::'))
$rechecks += Invoke-Recheck 'recheck-post-owners-module' ($base + @('contracts::post_owners::'))

$result = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    steps         = $rechecks
}
Write-Json 'recheck.json' $result
