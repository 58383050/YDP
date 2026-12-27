$ErrorActionPreference = 'Stop'
$runner = 'D:\tmp\r275-l2-runner'
$s = 'D:\program files\tools\codeg-YDP\tmp\step22-astra'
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
Set-Location $runner
& (Join-Path $s 'bin\cargo.exe') test --release --locked --manifest-path native/Cargo.toml --test parity contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor -- --nocapture
exit $LASTEXITCODE