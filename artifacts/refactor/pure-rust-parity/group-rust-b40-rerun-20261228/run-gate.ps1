$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b40-rerun-20261228'
$logs = Join-Path $ev 'logs'
$s = Join-Path $workspace 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'
$scope = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\scope-b40.txt'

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
$env:CARGO_TERM_COLOR = 'never'
$env:TEMP = $temp
$env:TMP = $temp

$cargo = Join-Path $s 'bin\cargo.exe'
$rustc = Join-Path $s 'bin\rustc.exe'
$q = [char]34

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output ('wrote ' + $path)
}

function Get-BinaryInfo([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) { return $null }
    $fi = Get-Item -LiteralPath $path
    [ordered]@{
        path             = $path
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
        sha256           = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
    }
}

function Invoke-Step([string]$id, [string]$file, [string[]]$arguments, [string]$cwd) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $stdout = Join-Path $logs ($id + '.stdout.log')
    $stderr = Join-Path $logs ($id + '.stderr.log')
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { $q + $_ + $q } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $file -ArgumentList $argLine -WorkingDirectory $cwd -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $sw.Stop()
    Write-Host ('{0} {1} exit={2} durationMs={3}' -f $(if ($p.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }), $id, $p.ExitCode, [int]$sw.ElapsedMilliseconds)
    return [ordered]@{
        command    = @($file) + $arguments
        cwd        = $cwd
        exitCode   = $p.ExitCode
        durationMs = [int]$sw.ElapsedMilliseconds
        stdoutLog  = $stdout
        stderrLog  = $stderr
    }
}

$toolchain = [ordered]@{
    cargoVersion     = (& $cargo --version) -join ' '
    rustcVersion     = (& $rustc --version) -join ' '
    cargoHome        = $env:CARGO_HOME
    targetDir        = $target
    tempDir          = $temp
    cc               = $env:CC
    ar               = $env:AR
    encodedRustFlags = $env:CARGO_ENCODED_RUSTFLAGS
    jobs             = $env:CARGO_BUILD_JOBS
    offline          = $env:CARGO_NET_OFFLINE
}
Write-Json 'toolchain.json' $toolchain

$l0Binary = Join-Path $target 'release\native-l0.exe'
if (-not (Test-Path -LiteralPath $l0Binary)) {
    throw ('native-l0 binary missing before initial check: ' + $l0Binary)
}

$l0Initial = Invoke-Step 'native-l0-initial' $l0Binary @($scope) $runner
$l0Initial['okLineCount'] = @(Get-Content -LiteralPath $l0Initial.stdoutLog -Encoding utf8 | Where-Object { $_ -match ' OK$' }).Count
$l0Initial['nonOkLineCount'] = @(Get-Content -LiteralPath $l0Initial.stdoutLog -Encoding utf8 | Where-Object { $_.Trim() -ne '' -and $_ -notmatch ' OK$' }).Count
$l0Initial['binary'] = Get-BinaryInfo $l0Binary
Write-Json 'native-l0-initial.json' $l0Initial

$build = Invoke-Step 'rust-build' $cargo @('build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--bins', '--example', 'observe') $runner
$build['cargoVersion'] = $toolchain.cargoVersion
$build['rustcVersion'] = $toolchain.rustcVersion
$build['toolchain'] = $toolchain
Write-Json 'rust-build.json' $build

$binaries = @(
    (Get-BinaryInfo (Join-Path $target 'release\r275-lab.exe')),
    (Get-BinaryInfo $l0Binary)
)
Write-Json 'binaries.json' $binaries

$l0Final = Invoke-Step 'native-l0-final' $l0Binary @($scope) $runner
$l0Final['okLineCount'] = @(Get-Content -LiteralPath $l0Final.stdoutLog -Encoding utf8 | Where-Object { $_ -match ' OK$' }).Count
$l0Final['nonOkLineCount'] = @(Get-Content -LiteralPath $l0Final.stdoutLog -Encoding utf8 | Where-Object { $_.Trim() -ne '' -and $_ -notmatch ' OK$' }).Count
$l0Final['binary'] = Get-BinaryInfo $l0Binary
Write-Json 'native-l0-final.json' $l0Final

$test = Invoke-Step 'rust-test' $cargo @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--no-fail-fast', '--', '--nocapture') $runner
Write-Json 'rust-test.json' $test

$overall = if ($l0Initial.exitCode -eq 0 -and $build.exitCode -eq 0 -and $l0Final.exitCode -eq 0 -and $test.exitCode -eq 0) { 0 } else { 1 }
Write-Output ('overallExit={0}' -f $overall)
exit $overall
