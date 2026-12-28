$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scope = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b41.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b41-20261228'
$logs = Join-Path $ev 'logs'
New-Item -ItemType Directory -Force -Path $ev, $logs | Out-Null
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$q = [char]34

$s = Join-Path $repo 'tmp\step22-astra'
$target = Join-Path $runner 'tmp\pure-rust-parity-target'
$temp = Join-Path $runner 'tmp\pure-rust-parity-temp'
New-Item -ItemType Directory -Force -Path $target, $temp | Out-Null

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

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
}

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Get-BinaryInfo([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) { return $null }
    $fi = Get-Item -LiteralPath $path
    [ordered]@{
        path             = $path
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
        sha256           = Get-Sha256 $path
    }
}

function Get-TreeSnapshot([string]$root) {
    if (-not (Test-Path -LiteralPath $root)) {
        return [ordered]@{ path = $root; exists = $false; files = 0; bytes = 0; latestWriteTimeUtc = $null }
    }
    $items = @(Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue)
    $bytes = ($items | Measure-Object -Property Length -Sum).Sum
    if ($null -eq $bytes) { $bytes = 0 }
    $latest = $items | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
    [ordered]@{
        path               = $root
        exists             = $true
        files              = $items.Count
        bytes              = [int64]$bytes
        latestWriteTimeUtc = if ($null -ne $latest) { $latest.LastWriteTimeUtc.ToString('o') } else { $null }
    }
}

function Get-RunnerNativeTree {
    $root = Join-Path $runner 'native'
    $items = Get-ChildItem -LiteralPath $root -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($runner.Length + 1).Replace('\', '/')
        [pscustomobject]@{
            path   = $rel
            length = $_.Length
            sha256 = Get-Sha256 $_.FullName
        }
    }
    return @($items | Sort-Object path)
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

function Get-Diagnostics([string]$stdoutLog, [string]$stderrLog) {
    $lines = @(Get-Content -LiteralPath $stdoutLog -Encoding utf8) + @(Get-Content -LiteralPath $stderrLog -Encoding utf8)
    $warnings = @($lines | Where-Object { $_ -match '^warning:' })
    $errors = @($lines | Where-Object { $_ -match '^(error:|Error:)' })
    $panics = @($lines | Where-Object { $_ -match 'panicked at' })
    [ordered]@{
        warningCount = $warnings.Count
        errorCount   = $errors.Count
        panicCount   = $panics.Count
        warnings     = $warnings
        errors       = $errors
        panics       = $panics
    }
}

function Add-L0Counts($step) {
    $stdout = @(Get-Content -LiteralPath $step.stdoutLog -Encoding utf8)
    $step['okLineCount'] = @($stdout | Where-Object { $_ -match ' OK$' }).Count
    $step['nonOkLineCount'] = @($stdout | Where-Object { $_.Trim() -ne '' -and $_ -notmatch ' OK$' }).Count
    $step['stdoutLineCount'] = $stdout.Count
    return $step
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
if (Test-Path -LiteralPath $l0Binary -PathType Leaf) {
    $l0Initial = Invoke-Step 'native-l0-initial' $l0Binary @($scope) $runner
    $l0Initial = Add-L0Counts $l0Initial
    $l0Initial['binary'] = Get-BinaryInfo $l0Binary
} else {
    $l0Initial = [ordered]@{
        command        = @($l0Binary, $scope)
        cwd            = $runner
        exitCode       = $null
        durationMs     = 0
        stdoutLog      = $null
        stderrLog      = $null
        okLineCount    = $null
        nonOkLineCount = $null
        stdoutLineCount = 0
        binary         = $null
        skipped        = $true
        skipReason     = 'native-l0 binary missing before release build'
    }
    Write-Output 'SKIP native-l0-initial (binary missing before build)'
}
Write-Json 'native-l0-initial.json' $l0Initial

$build = Invoke-Step 'rust-build' $cargo @('build', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--bins', '--example', 'observe') $runner
$build['cargoVersion'] = $toolchain.cargoVersion
$build['rustcVersion'] = $toolchain.rustcVersion
$build['toolchain'] = $toolchain
Write-Json 'rust-build.json' $build
$buildDiagnostics = Get-Diagnostics $build.stdoutLog $build.stderrLog
Write-Json 'rust-build-diagnostics.json' $buildDiagnostics

$binaries = @(
    (Get-BinaryInfo (Join-Path $target 'release\r275-lab.exe')),
    (Get-BinaryInfo $l0Binary)
)
Write-Json 'binaries.json' $binaries

$l0Final = Invoke-Step 'native-l0-final' $l0Binary @($scope) $runner
$l0Final = Add-L0Counts $l0Final
$l0Final['binary'] = Get-BinaryInfo $l0Binary
Write-Json 'native-l0-final.json' $l0Final

$test = Invoke-Step 'rust-test' $cargo @('test', '--release', '--locked', '--manifest-path', 'native/Cargo.toml', '--no-fail-fast', '--', '--nocapture') $runner
Write-Json 'rust-test.json' $test

$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot $target
}
Write-Json 'cache-after.json' $cacheAfter

$runnerAfterGate = Get-RunnerNativeTree
Write-Json 'runner-after-gate.json' $runnerAfterGate

$overall = if ($build.exitCode -eq 0 -and $l0Final.exitCode -eq 0 -and $test.exitCode -eq 0) { 0 } else { 1 }
Write-Output ('gateExit={0} build={1} l0Initial={2} l0Final={3} test={4}' -f $overall, $build.exitCode, $l0Initial.exitCode, $l0Final.exitCode, $test.exitCode)
exit $overall
