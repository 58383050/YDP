$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopeB41Path = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b41.txt'
$scopeB42Path = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b42.txt'
$packagePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b42\package.txt'
$b41SnapshotPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b41-20261228\runner-after.json'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-20261228'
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

function Parse-Scope([string]$path) {
    $parsed = @()
    foreach ($row in Get-Content -Encoding utf8 -LiteralPath $path) {
        if ([string]::IsNullOrWhiteSpace($row)) { continue }
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.LastIndexOf(' ')
        if ($idx -lt 1) { throw ('bad scope row: ' + $row) }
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
    $parts = $relativePath -split '[\\/]'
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

function Get-CandidateHashes($scope) {
    $rows = @()
    foreach ($r in $scope) {
        $src = Join-Path $repo $r.path
        if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
            $rows += [ordered]@{ path = $r.path; exists = $false; declared = $r.declared }
            continue
        }
        $fi = Get-Item -LiteralPath $src
        $rows += [ordered]@{
            path     = $r.path
            exists   = $true
            declared = $r.declared
            length   = $fi.Length
            sha256   = Get-Sha256 $src
        }
    }
    return $rows
}

function Sync-ScopeFiles($scope, [string]$label) {
    $copied = @()
    $unchanged = @()
    $missingSources = @()
    foreach ($r in $scope) {
        Assert-SafeRelativePath $r.path
        $src = Join-Path $repo $r.path
        $dst = Join-Path $runner $r.path
        if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
            $missingSources += $r.path
            continue
        }
        $srcLength = (Get-Item -LiteralPath $src).Length
        if ($srcLength -ne $r.declared) {
            throw ('scope size mismatch in ' + $label + ': ' + $r.path + ' actual=' + $srcLength + ' declared=' + $r.declared)
        }
        $srcHash = Get-Sha256 $src
        $parent = Split-Path -Parent $dst
        if (-not (Test-Path -LiteralPath $parent -PathType Container)) {
            New-Item -ItemType Directory -Force -Path $parent | Out-Null
        }
        if (-not (Test-Path -LiteralPath $dst -PathType Leaf)) {
            Copy-Item -LiteralPath $src -Destination $dst -Force
            $copied += [ordered]@{
                path         = $r.path
                reason       = 'missing'
                afterLength  = $srcLength
                after        = $srcHash
            }
            continue
        }
        $dstHash = Get-Sha256 $dst
        if ($dstHash -ne $srcHash) {
            $beforeLength = (Get-Item -LiteralPath $dst).Length
            Copy-Item -LiteralPath $src -Destination $dst -Force
            $copied += [ordered]@{
                path         = $r.path
                reason       = 'hash'
                beforeLength = $beforeLength
                afterLength  = $srcLength
                before       = $dstHash
                after        = $srcHash
            }
        } else {
            $unchanged += $r.path
        }
    }
    return [ordered]@{
        label              = $label
        scopeCount         = $scope.Count
        copiedCount        = $copied.Count
        copied             = @($copied)
        unchangedCount     = $unchanged.Count
        unchanged          = @($unchanged)
        missingSourceCount = $missingSources.Count
        missingSources     = @($missingSources)
    }
}

if (-not (Test-Path -LiteralPath $runner -PathType Container)) {
    throw ('fixed runner missing: ' + $runner)
}
if (-not (Test-Path -LiteralPath (Join-Path $runner 'target') -PathType Container)) {
    throw ('runner target cache missing: ' + (Join-Path $runner 'target'))
}

$scopeB41 = Parse-Scope $scopeB41Path
$scopeB42 = Parse-Scope $scopeB42Path
$package = Parse-Scope $packagePath
foreach ($r in $scopeB42) { Assert-SafeRelativePath $r.path }
foreach ($r in $package) { Assert-SafeRelativePath $r.path }

$b41Snapshot = Get-Content -Encoding utf8 -LiteralPath $b41SnapshotPath -Raw | ConvertFrom-Json
if ($b41Snapshot -isnot [System.Array]) { $b41Snapshot = @($b41Snapshot) }
$b41Diff = @()
$b41Missing = @()
foreach ($f in $b41Snapshot) {
    $dst = Join-Path $runner $f.path
    if (-not (Test-Path -LiteralPath $dst -PathType Leaf)) {
        $b41Missing += $f.path
        continue
    }
    $actualHash = Get-Sha256 $dst
    if ($actualHash -ne $f.sha256) {
        $b41Diff += [ordered]@{ path = $f.path; expected = $f.sha256; actual = $actualHash }
    }
}
$b41BaselineSynced = ($b41Diff.Count -eq 0 -and $b41Missing.Count -eq 0)

$packageSourceMismatches = @()
$packageMissingSources = @()
foreach ($r in $package) {
    $src = Join-Path $repo $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
        $packageMissingSources += $r.path
        continue
    }
    $length = (Get-Item -LiteralPath $src).Length
    if ($length -ne $r.declared) {
        $packageSourceMismatches += [ordered]@{ path = $r.path; actual = $length; declared = $r.declared }
    }
}

$head = (& git -C $repo rev-parse HEAD) -join ''
$gitStatus = @(& git -C $repo status --short --branch)
$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{
        exists           = $true
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
    }
} else {
    [ordered]@{ exists = $false }
}
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })

$prestate = [ordered]@{
    capturedAtUtc             = (Get-Date).ToUniversalTime().ToString('o')
    repo                      = $repo
    head                      = $head
    gitStatusLineCount        = $gitStatus.Count
    gitStatusShort            = $gitStatus
    scopeB41Sha256            = Get-Sha256 $scopeB41Path
    scopeB41Count             = $scopeB41.Count
    scopeB42Sha256            = Get-Sha256 $scopeB42Path
    scopeB42Count             = $scopeB42.Count
    packageSha256             = Get-Sha256 $packagePath
    packageCount              = $package.Count
    productionDb              = $dbInfo
    port3001Listeners         = $listeners
    target                    = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget              = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
    b41SnapshotCount          = $b41Snapshot.Count
    b41BaselineSynced         = $b41BaselineSynced
    b41BaselineDiffCount      = $b41Diff.Count
    b41BaselineDiff           = @($b41Diff)
    b41BaselineMissingCount   = $b41Missing.Count
    b41BaselineMissing        = @($b41Missing)
    packageSourceMismatchCount = $packageSourceMismatches.Count
    packageSourceMismatches   = @($packageSourceMismatches)
    packageMissingSourceCount = $packageMissingSources.Count
    packageMissingSources     = @($packageMissingSources)
}
Write-Json 'prestate.json' $prestate

$candidateBefore = Get-CandidateHashes $scopeB42
Write-Json 'candidate-hashes-before.json' $candidateBefore
$runnerBefore = Get-RunnerNativeTree
Write-Json 'runner-before.json' $runnerBefore

$b41Sync = $null
if (-not $b41BaselineSynced) {
    $b41Sync = Sync-ScopeFiles $scopeB41 'b41'
    Write-Json 'b41-conditional-sync.json' $b41Sync
}
$b42Sync = Sync-ScopeFiles $scopeB42 'b42'
Write-Json 'sync.json' $b42Sync

$runnerAfter = Get-RunnerNativeTree
Write-Json 'runner-after.json' $runnerAfter

$runnerMap = @{}
foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$packageMap = @{}
foreach ($r in $package) { $packageMap[$r.path] = $r }

$missing = @($package | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$extras = @($runnerAfter | Where-Object { -not $packageMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
$declaredMismatches = @()
foreach ($r in $package) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    $src = Join-Path $repo $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { continue }
    $srcHash = Get-Sha256 $src
    if ($runnerMap[$r.path].sha256 -ne $srcHash) {
        $hashMismatches += [ordered]@{ path = $r.path; source = $srcHash; runner = $runnerMap[$r.path].sha256 }
    }
    if ($runnerMap[$r.path].length -ne $r.declared) {
        $declaredMismatches += [ordered]@{ path = $r.path; actual = $runnerMap[$r.path].length; declared = $r.declared }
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
    declaredMismatchCount = $declaredMismatches.Count
    declaredMismatches = @($declaredMismatches)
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

$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-before-gate.json' $cacheAfter

Write-Output ('b41BaselineSynced={0} diff={1} missing={2}' -f $b41BaselineSynced, $b41Diff.Count, $b41Missing.Count)
Write-Output ('sync b42 copied={0} unchanged={1} missingSources={2}' -f $b42Sync.copiedCount, $b42Sync.unchangedCount, $b42Sync.missingSourceCount)
Write-Output ('verify runnerFiles={0} missing={1} extras={2} hashMismatches={3} declaredMismatches={4}' -f $verify.runnerFileCount, $verify.missingCount, $verify.extraCount, $verify.hashMismatchCount, $verify.declaredMismatchCount)
Write-Output ('size rustFiles={0} rustOverLimit={1} maxRust={2} ({3} B) nonExempt={4} nonExemptOverLimit={5}' -f $sizeCheck.rustFileCount, $sizeCheck.rustOverLimitCount, $sizeCheck.maxRust.path, $sizeCheck.maxRust.length, $sizeCheck.nonExemptFileCount, $sizeCheck.nonExemptOverLimitCount)

if ($packageMissingSources.Count -ne 0 -or $packageSourceMismatches.Count -ne 0 -or $b42Sync.missingSourceCount -ne 0 -or $verify.missingCount -ne 0 -or $verify.extraCount -ne 0 -or $verify.hashMismatchCount -ne 0 -or $verify.declaredMismatchCount -ne 0 -or $sizeCheck.rustOverLimitCount -ne 0 -or $sizeCheck.nonExemptOverLimitCount -ne 0 -or $sizeCheck.declaredMismatchCount -ne 0) {
    exit 1
}
