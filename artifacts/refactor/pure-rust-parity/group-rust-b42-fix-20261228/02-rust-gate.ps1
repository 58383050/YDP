$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-fix-20261228'
$logs = Join-Path $ev 'logs'
$packagePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\b42-fix\package.txt'
$fullManifest = Join-Path $ev 'scope-b42-fix-full.txt'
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
$nativeCwd = Join-Path $runner 'native'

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
        warnings     = @($warnings)
        errors       = @($errors)
        panics       = @($panics)
    }
}

function Add-L0Counts($step) {
    $stdout = @(Get-Content -LiteralPath $step.stdoutLog -Encoding utf8)
    $step['okLineCount'] = @($stdout | Where-Object { $_ -match ' OK$' }).Count
    $step['nonOkLineCount'] = @($stdout | Where-Object { $_.Trim() -ne '' -and $_ -notmatch ' OK$' }).Count
    $step['stdoutLineCount'] = $stdout.Count
    return $step
}

if (-not (Test-Path -LiteralPath $nativeCwd -PathType Container)) {
    throw ('runner native missing: ' + $nativeCwd)
}
if (-not (Test-Path -LiteralPath $packagePath -PathType Leaf)) {
    throw ('package manifest missing: ' + $packagePath)
}
Copy-Item -LiteralPath $packagePath -Destination $fullManifest -Force
if ((Get-Sha256 $packagePath) -ne (Get-Sha256 $fullManifest)) {
    throw 'full manifest copy hash mismatch'
}

$toolchain = [ordered]@{
    cargoVersion       = (& $cargo --version) -join ' '
    rustcVersion       = (& $rustc --version) -join ' '
    cargoHome          = $env:CARGO_HOME
    targetDir          = $env:CARGO_TARGET_DIR
    tempDir            = $env:TEMP
    cc                 = $env:CC
    ar                 = $env:AR
    encodedRustFlags   = $env:CARGO_ENCODED_RUSTFLAGS
    jobs               = $env:CARGO_BUILD_JOBS
    offline            = $env:CARGO_NET_OFFLINE
    nativeCwd          = $nativeCwd
    l0Cwd              = $runner
    fullManifest       = $fullManifest
    fullManifestSha256 = Get-Sha256 $fullManifest
}
Write-Json 'toolchain.json' $toolchain

$l0Binary = Join-Path $target 'release\native-l0.exe'
if (-not (Test-Path -LiteralPath $l0Binary -PathType Leaf)) {
    throw ('native-l0 binary missing before build: ' + $l0Binary)
}
$l0Initial = Invoke-Step 'native-l0-initial' $l0Binary @($fullManifest) $runner
$l0Initial = Add-L0Counts $l0Initial
$l0Initial['binary'] = Get-BinaryInfo $l0Binary
Write-Json 'native-l0-initial.json' $l0Initial

$build = Invoke-Step 'rust-build' $cargo @('build', '--release') $nativeCwd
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

$l0Final = Invoke-Step 'native-l0-final' $l0Binary @($fullManifest) $runner
$l0Final = Add-L0Counts $l0Final
$l0Final['binary'] = Get-BinaryInfo $l0Binary
Write-Json 'native-l0-final.json' $l0Final

$test = Invoke-Step 'rust-test' $cargo @('test', '--release') $nativeCwd
Write-Json 'rust-test.json' $test

if ($test.exitCode -ne 0) {
    $testNff = Invoke-Step 'rust-test-no-fail-fast' $cargo @('test', '--release', '--no-fail-fast') $nativeCwd
    Write-Json 'rust-test-no-fail-fast.json' $testNff
}

$gitStatus = @()
Push-Location $repo
try {
    $gitStatus = @(& git status --porcelain -- native | ForEach-Object { $_.ToString() })
} finally {
    Pop-Location
}
$poststate = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    nativeGitStatus   = $gitStatus
    target            = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget      = Get-TreeSnapshot $target
    runnerNative      = Get-RunnerNativeTree
    productionDb      = if (Test-Path -LiteralPath (Join-Path $repo '.data\r275.db')) {
        $fi = Get-Item -LiteralPath (Join-Path $repo '.data\r275.db')
        [ordered]@{ exists = $true; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o') }
    } else { [ordered]@{ exists = $false } }
    port3001Listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
        ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
}
Write-Json 'poststate.json' $poststate

$testExit = $test.exitCode
if ($testExit -ne 0 -and (Test-Path -LiteralPath (Join-Path $ev 'rust-test-no-fail-fast.json'))) {
    $nff = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $ev 'rust-test-no-fail-fast.json') | ConvertFrom-Json
    $testExit = $nff.exitCode
}
$overall = if ($l0Initial.exitCode -eq 0 -and $build.exitCode -eq 0 -and $l0Final.exitCode -eq 0 -and $test.exitCode -eq 0) { 0 } else { 1 }
Write-Output ('gateExit={0} l0Initial={1} build={2} l0Final={3} test={4}' -f $overall, $l0Initial.exitCode, $build.exitCode, $l0Final.exitCode, $test.exitCode)
exit $overall
