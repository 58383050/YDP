$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b42-fix.txt'
$packagePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\b42-fix\package.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-fix-20261228'
$logs = Join-Path $ev 'logs'
New-Item -ItemType Directory -Force -Path $ev, $logs | Out-Null
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
}

function Parse-Manifest([string]$path) {
    $parsed = @()
    foreach ($row in Get-Content -Encoding utf8 -LiteralPath $path) {
        if ([string]::IsNullOrWhiteSpace($row)) { continue }
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.LastIndexOf(' ')
        if ($idx -lt 1) { throw ('bad manifest row: ' + $row) }
        $parsed += [pscustomobject]@{
            path     = $clean.Substring(0, $idx).Trim()
            declared = [int64]$clean.Substring($idx + 1).Trim()
        }
    }
    return $parsed
}

function Assert-SafeRelativePath([string]$relativePath) {
    if ([string]::IsNullOrWhiteSpace($relativePath) -or [System.IO.Path]::IsPathRooted($relativePath)) {
        throw ('unsafe scope path: ' + $relativePath)
    }
    if (-not $relativePath.StartsWith('native/')) {
        throw ('scope path outside native/: ' + $relativePath)
    }
    $parts = $relativePath -split '[\/]'
    if ($parts -contains '..' -or $parts -contains '.') {
        throw ('unsafe scope path: ' + $relativePath)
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

function Get-ProductionDb {
    $db = Join-Path $repo '.data\r275.db'
    if (Test-Path -LiteralPath $db) {
        $fi = Get-Item -LiteralPath $db
        return [ordered]@{ exists = $true; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o') }
    }
    return [ordered]@{ exists = $false }
}

function Get-Port3001 {
    return @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
        ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
}

function Get-NativeGitStatus {
    Push-Location $repo
    try {
        $out = @(& git status --porcelain -- native)
        return @($out | ForEach-Object { $_.ToString() })
    } finally {
        Pop-Location
    }
}

if (-not (Test-Path -LiteralPath $scopePath -PathType Leaf)) { throw ('scope missing: ' + $scopePath) }
if (-not (Test-Path -LiteralPath $packagePath -PathType Leaf)) { throw ('package missing: ' + $packagePath) }
if (-not (Test-Path -LiteralPath (Join-Path $runner 'native') -PathType Container)) { throw 'runner native missing' }

$scope = Parse-Manifest $scopePath
$package = Parse-Manifest $packagePath

$prestate = [ordered]@{
    capturedAtUtc      = (Get-Date).ToUniversalTime().ToString('o')
    repo               = $repo
    runner             = $runner
    scopePath          = $scopePath
    scopeSha256        = Get-Sha256 $scopePath
    scopeCount         = $scope.Count
    packagePath        = $packagePath
    packageSha256      = Get-Sha256 $packagePath
    packageCount       = $package.Count
    nativeGitStatus    = Get-NativeGitStatus
    productionDb       = Get-ProductionDb
    target             = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget       = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
    port3001Listeners  = Get-Port3001
    runnerNative       = Get-RunnerNativeTree
}
Write-Json 'prestate.json' $prestate

$copied = @()
$unchanged = @()
$missingSources = @()
$declaredMismatch = @()
foreach ($r in $scope) {
    Assert-SafeRelativePath $r.path
    $src = Join-Path $repo $r.path
    $dst = Join-Path $runner $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
        $missingSources += $r.path
        continue
    }
    $srcItem = Get-Item -LiteralPath $src
    if ($srcItem.Length -ne $r.declared) {
        $declaredMismatch += [ordered]@{ path = $r.path; actual = $srcItem.Length; declared = $r.declared }
        continue
    }
    $srcHash = Get-Sha256 $src
    $before = $null
    if (Test-Path -LiteralPath $dst -PathType Leaf) {
        $beforeItem = Get-Item -LiteralPath $dst
        $before = [ordered]@{ length = $beforeItem.Length; sha256 = (Get-Sha256 $dst) }
        if ($before.sha256 -eq $srcHash) {
            $unchanged += [ordered]@{ path = $r.path; length = $srcItem.Length; sha256 = $srcHash }
            continue
        }
    }
    $parent = Split-Path -Parent $dst
    if (-not (Test-Path -LiteralPath $parent -PathType Container)) {
        New-Item -ItemType Directory -Force -Path $parent | Out-Null
    }
    Copy-Item -LiteralPath $src -Destination $dst -Force
    $afterHash = Get-Sha256 $dst
    if ($afterHash -ne $srcHash) { throw ('copy hash mismatch: ' + $r.path) }
    $copied += [ordered]@{
        path       = $r.path
        kind       = if ($null -eq $before) { 'missing' } else { 'hash' }
        before     = $before
        after      = [ordered]@{ length = (Get-Item -LiteralPath $dst).Length; sha256 = $afterHash }
        declared   = $r.declared
    }
}

$sync = [ordered]@{
    capturedAtUtc        = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount           = $scope.Count
    copiedCount          = $copied.Count
    unchangedCount       = $unchanged.Count
    missingSourceCount   = $missingSources.Count
    missingSources       = @($missingSources)
    declaredMismatchCount = $declaredMismatch.Count
    declaredMismatches   = @($declaredMismatch)
    copied               = @($copied)
    unchanged            = @($unchanged)
}
Write-Json 'sync.json' $sync

$runnerAfter = Get-RunnerNativeTree
Write-Json 'runner-after.json' $runnerAfter

$runnerMap = @{}
foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$packageMap = @{}
foreach ($r in $package) { $packageMap[$r.path] = $r }

$missing = @($package | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$extras = @($runnerAfter | Where-Object { -not $packageMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
$packageDeclaredMismatches = @()
foreach ($r in $package) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    $src = Join-Path $repo $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { continue }
    $srcHash = Get-Sha256 $src
    if ($runnerMap[$r.path].sha256 -ne $srcHash) {
        $hashMismatches += [ordered]@{ path = $r.path; source = $srcHash; runner = $runnerMap[$r.path].sha256 }
    }
    if ($runnerMap[$r.path].length -ne $r.declared) {
        $packageDeclaredMismatches += [ordered]@{ path = $r.path; actual = $runnerMap[$r.path].length; declared = $r.declared }
    }
}
$verify = [ordered]@{
    capturedAtUtc      = (Get-Date).ToUniversalTime().ToString('o')
    packageCount       = $package.Count
    runnerFileCount    = $runnerAfter.Count
    missingCount       = $missing.Count
    missing            = @($missing)
    extraCount         = $extras.Count
    extras             = @($extras)
    hashMismatchCount  = $hashMismatches.Count
    hashMismatches     = @($hashMismatches)
    declaredMismatchCount = $packageDeclaredMismatches.Count
    declaredMismatches = @($packageDeclaredMismatches)
}
Write-Json 'sync-verification.json' $verify

$sizeRows = @()
$rustRows = @()
$overLimitRust = @()
$overLimitNonExempt = @()
foreach ($f in $runnerAfter) {
    $isRust = $f.path.EndsWith('.rs')
    $exempt = ($f.path -eq 'native/Cargo.lock')
    $ok = $exempt -or ($f.length -le 20000)
    $declared = if ($packageMap.ContainsKey($f.path)) { $packageMap[$f.path].declared } else { $null }
    $row = [ordered]@{
        path            = $f.path
        length          = $f.length
        declared        = $declared
        isRust          = $isRust
        exempt          = $exempt
        ok              = $ok
        declaredMatches = ($null -ne $declared -and $f.length -eq $declared)
    }
    $sizeRows += $row
    if ($isRust) {
        $rustRows += $row
        if ($f.length -gt 20000) { $overLimitRust += $row }
    }
    if (-not $exempt -and $f.length -gt 20000) { $overLimitNonExempt += $row }
}
$maxRust = $rustRows | Sort-Object { [int64]$_.length } -Descending | Select-Object -First 1
$nonExemptRows = @($sizeRows | Where-Object { -not $_.exempt })
$maxNonExempt = $nonExemptRows | Sort-Object { [int64]$_.length } -Descending | Select-Object -First 1
$sizeCheck = [ordered]@{
    capturedAtUtc          = (Get-Date).ToUniversalTime().ToString('o')
    limitBytes             = 20000
    rustFileCount          = $rustRows.Count
    rustOverLimitCount     = $overLimitRust.Count
    rustOverLimit          = @($overLimitRust)
    maxRust                = $maxRust
    nonExemptFileCount     = $nonExemptRows.Count
    nonExemptOverLimitCount = $overLimitNonExempt.Count
    nonExemptOverLimit     = @($overLimitNonExempt)
    maxNonExempt           = $maxNonExempt
    declaredMismatchCount  = @($sizeRows | Where-Object { -not $_.declaredMatches }).Count
    declaredMismatches     = @($sizeRows | Where-Object { -not $_.declaredMatches })
    files                  = @($sizeRows)
}
Write-Json 'native-size.json' $sizeCheck

$cacheBefore = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-before-gate.json' $cacheBefore

Write-Output ('scope={0} copied={1} unchanged={2} missingSources={3} declaredMismatch={4}' -f $scope.Count, $sync.copiedCount, $sync.unchangedCount, $sync.missingSourceCount, $sync.declaredMismatchCount)
Write-Output ('runnerFiles={0} package={1} missing={2} extras={3} hashMismatches={4} declaredMismatches={5}' -f $verify.runnerFileCount, $verify.packageCount, $verify.missingCount, $verify.extraCount, $verify.hashMismatchCount, $verify.declaredMismatchCount)
Write-Output ('size rustFiles={0} rustOverLimit={1} maxRust={2} ({3} B) nonExempt={4} nonExemptOverLimit={5} declaredMismatch={6}' -f $sizeCheck.rustFileCount, $sizeCheck.rustOverLimitCount, $sizeCheck.maxRust.path, $sizeCheck.maxRust.length, $sizeCheck.nonExemptFileCount, $sizeCheck.nonExemptOverLimitCount, $sizeCheck.declaredMismatchCount)

if ($sync.missingSourceCount -ne 0 -or $sync.declaredMismatchCount -ne 0 -or $verify.missingCount -ne 0 -or $verify.extraCount -ne 0 -or $verify.hashMismatchCount -ne 0 -or $verify.declaredMismatchCount -ne 0 -or $sizeCheck.rustOverLimitCount -ne 0 -or $sizeCheck.nonExemptOverLimitCount -ne 0 -or $sizeCheck.declaredMismatchCount -ne 0) {
    exit 1
}
