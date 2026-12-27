$ErrorActionPreference = 'Stop'
$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b22-20261227'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'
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

function Invoke-Test([string]$id, [string]$filter) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $out = Join-Path $logs "$id.stdout.log"
    $err = Join-Path $logs "$id.stderr.log"
    $args = @('test','--release','--locked','--manifest-path','native/Cargo.toml','--test','parity','--','--nocapture',$filter)
    $argLine = ($args | ForEach-Object { if ($_ -match '\s') { '"' + ($_ -replace '"','\"') + '"' } else { $_ } }) -join ' '
    $p = Start-Process -FilePath $cargo -ArgumentList $argLine -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $out -RedirectStandardError $err
    $sw.Stop()
    [ordered]@{ id=$id; filter=$filter; exitCode=$p.ExitCode; durationMs=[int]$sw.ElapsedMilliseconds; stdoutLog=$out; stderrLog=$err }
}
$r1 = Invoke-Test 'rerun-album_sizes' 'contracts::inventory::reading::album_sizes'
$r2 = Invoke-Test 'rerun-sequential_return' 'contracts::inventory::sequential_return'
$result = @($r1,$r2)
[System.IO.File]::WriteAllText((Join-Path $ev 'failed-rerun.json'), ($result | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
$result | ForEach-Object { Write-Output ("{0} exit={1} durationMs={2}" -f $_.id,$_.exitCode,$_.durationMs) }