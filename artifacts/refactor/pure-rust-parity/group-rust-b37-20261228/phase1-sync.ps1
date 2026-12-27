$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b37.txt'
$prevScopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b36.txt'
$readonlyPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b37\readonly-inputs.txt'
$outDir = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b37-20261228'
$logDir = Join-Path $outDir 'logs'
New-Item -ItemType Directory -Force -Path $outDir, $logDir | Out-Null

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $outDir $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), (New-Object System.Text.UTF8Encoding($false)))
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
    $parts = $relativePath -split '[\\/]'
    if ($parts -contains '..' -or $parts -contains '.') {
        throw ('unsafe scope path: ' + $relativePath)
    }
}

function Get-TreeSnapshot([string]$root) {
    if (-not (Test-Path -LiteralPath $root)) {
        return [ordered]@{ path = $root; exists = $false; files = 0; bytes = 0 }
    }
    $items = @(Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue)
    $bytes = ($items | Measure-Object -Property Length -Sum).Sum
    if ($null -eq $bytes) { $bytes = 0 }
    [ordered]@{ path = $root; exists = $true; files = $items.Count; bytes = [int64]$bytes }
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

function Get-ReadonlyInputs([string]$manifestPath) {
    $rows = @()
    foreach ($row in Get-Content -Encoding utf8 -LiteralPath $manifestPath) {
        if ([string]::IsNullOrWhiteSpace($row)) { continue }
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.IndexOf('  ')
        if ($idx -lt 1) { throw ('bad readonly row: ' + $row) }
        $expected = $clean.Substring(0, $idx).Trim().ToUpperInvariant()
        $rel = $clean.Substring($idx + 2).Trim()
        Assert-SafeRelativePath $rel
        $runnerPath = Join-Path $runner $rel
        $repoPath = Join-Path $repo $rel
        $runnerExists = Test-Path -LiteralPath $runnerPath -PathType Leaf
        $repoExists = Test-Path -LiteralPath $repoPath -PathType Leaf
        $runnerHash = if ($runnerExists) { Get-Sha256 $runnerPath } else { $null }
        $repoHash = if ($repoExists) { Get-Sha256 $repoPath } else { $null }
        $rows += [ordered]@{
            path                  = $rel
            expected              = $expected
            runnerExists          = $runnerExists
            runnerHash            = $runnerHash
            runnerMatchesExpected = ($runnerHash -eq $expected)
            repoExists            = $repoExists
            repoHash              = $repoHash
            repoMatchesExpected   = ($repoHash -eq $expected)
            runnerMatchesRepo     = ($runnerExists -and $repoExists -and ($runnerHash -eq $repoHash))
        }
    }
    return $rows
}

if (-not (Test-Path -LiteralPath $runner -PathType Container)) {
    throw ('fixed runner missing: ' + $runner)
}

$parsed = Parse-Scope $scopePath
foreach ($r in $parsed) { Assert-SafeRelativePath $r.path }
$prevParsed = Parse-Scope $prevScopePath
$scopeSha256 = Get-Sha256 $scopePath

$readonlyBefore = Get-ReadonlyInputs $readonlyPath
$readonlyBeforeSummary = [ordered]@{
    capturedAtUtc       = (Get-Date).ToUniversalTime().ToString('o')
    manifest            = $readonlyPath
    count               = $readonlyBefore.Count
    runnerMissing       = @($readonlyBefore | Where-Object { -not $_.runnerExists }).Count
    runnerMismatch      = @($readonlyBefore | Where-Object { -not $_.runnerMatchesExpected }).Count
    repoMissing         = @($readonlyBefore | Where-Object { -not $_.repoExists }).Count
    repoMismatch        = @($readonlyBefore | Where-Object { -not $_.repoMatchesExpected }).Count
    runnerRepoDiff      = @($readonlyBefore | Where-Object { -not $_.runnerMatchesRepo }).Count
    files               = $readonlyBefore
}
Write-Json 'readonly-inputs-before.json' $readonlyBeforeSummary

$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{
        exists           = $true
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
        sha256           = Get-Sha256 $dbPath
    }
} else {
    [ordered]@{ exists = $false }
}
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$gitStatus = @(& git -C $repo status --short --branch)
$cacheBefore = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-before.json' $cacheBefore

$runnerBefore = Get-RunnerNativeTree
Write-Json 'runner-before.json' $runnerBefore
$candidateBefore = Get-CandidateHashes $parsed
Write-Json 'candidate-hashes-before.json' $candidateBefore

$prestate = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    cwd               = $repo
    runner            = $runner
    scope             = $scopePath
    scopeCount        = $parsed.Count
    scopeSha256       = $scopeSha256
    gitStatusShort    = $gitStatus
    productionDb      = $dbInfo
    port3001Listeners = $listeners
    caches            = $cacheBefore
}
Write-Json 'prestate.json' $prestate

$groups = $parsed | Group-Object path
$dups = @($groups | Where-Object { $_.Count -gt 1 } | ForEach-Object { $_.Name })
$prevMap = @{}; foreach ($r in $prevParsed) { $prevMap[$r.path] = $r.declared }
$currMap = @{}; foreach ($r in $parsed) { $currMap[$r.path] = $r.declared }
$addedPaths = @($parsed | Where-Object { -not $prevMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$removedPaths = @($prevParsed | Where-Object { -not $currMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$declaredChanged = @($parsed | Where-Object { $prevMap.ContainsKey($_.path) -and $prevMap[$_.path] -ne $_.declared } | ForEach-Object {
    [ordered]@{ path = $_.path; before = $prevMap[$_.path]; after = $_.declared }
})
$scopeSummary = [ordered]@{
    scopePath      = $scopePath
    scopeSha256    = $scopeSha256
    scopeCount     = $parsed.Count
    uniqueCount    = $groups.Count
    duplicateCount = $dups.Count
    duplicates     = $dups
    previousScope  = $prevScopePath
    previousCount  = $prevParsed.Count
    addedCount     = $addedPaths.Count
    addedPaths     = $addedPaths
    removedCount   = $removedPaths.Count
    removedPaths   = $removedPaths
    changedCount   = $declaredChanged.Count
    changedEntries = $declaredChanged
}
Write-Json 'scope-summary.json' $scopeSummary

$copied = @()
$unchanged = @()
$missingSources = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo $r.path
    $dst = Join-Path $runner $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
        $missingSources += $r.path
        continue
    }
    $srcHash = Get-Sha256 $src
    if (-not (Test-Path -LiteralPath $dst -PathType Leaf)) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
        Copy-Item -LiteralPath $src -Destination $dst
        $copied += [ordered]@{ path = $r.path; reason = 'missing'; sha256 = $srcHash }
        continue
    }
    $dstHash = Get-Sha256 $dst
    if ($dstHash -ne $srcHash) {
        Copy-Item -LiteralPath $src -Destination $dst -Force
        $copied += [ordered]@{ path = $r.path; reason = 'hash'; before = $dstHash; after = $srcHash }
    } else {
        $unchanged += $r.path
    }
}
$sync = [ordered]@{
    fixedRunner        = $runner
    scopePath          = $scopePath
    scopeSha256        = $scopeSha256
    scopeCount         = $parsed.Count
    copiedCount        = $copied.Count
    copied             = $copied
    unchangedCount     = $unchanged.Count
    missingSources     = $missingSources
    missingSourceCount = $missingSources.Count
}
Write-Json 'sync.json' $sync

$runnerAfter = Get-RunnerNativeTree
Write-Json 'runner-after.json' $runnerAfter

$runnerMap = @{}; foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
foreach ($r in $parsed) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    $src = Join-Path $repo $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { continue }
    $srcHash = Get-Sha256 $src
    if ($runnerMap[$r.path].sha256 -ne $srcHash) {
        $hashMismatches += [ordered]@{ path = $r.path; source = $srcHash; runner = $runnerMap[$r.path].sha256 }
    }
}
$verify = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfter.Count
    missingCount      = $missing.Count
    missing           = $missing
    extraCount        = $extras.Count
    extras            = $extras
    hashMismatchCount = $hashMismatches.Count
    hashMismatches    = $hashMismatches
}
Write-Json 'sync-verification.json' $verify

$sizeRows = @()
$overLimit = @()
$declaredMismatches = @()
foreach ($r in $parsed) {
    $dst = Join-Path $runner $r.path
    $length = if (Test-Path -LiteralPath $dst -PathType Leaf) { (Get-Item -LiteralPath $dst).Length } else { -1 }
    $exempt = ($r.path -eq 'native/Cargo.lock')
    $ok = $exempt -or ($length -ge 0 -and $length -le 20000)
    $declaredMatches = ($length -eq $r.declared)
    $row = [ordered]@{
        path            = $r.path
        length          = $length
        declared        = $r.declared
        exempt          = $exempt
        ok              = $ok
        declaredMatches = $declaredMatches
    }
    $sizeRows += $row
    if (-not $ok) { $overLimit += $row }
    if (-not $declaredMatches) { $declaredMismatches += $row }
}
$nonExempt = @($sizeRows | Where-Object { -not $_.exempt })
$maxNonExempt = $nonExempt | Sort-Object { [int64]$_.length } -Descending | Select-Object -First 1
$nativeSize = [ordered]@{
    limitBytes            = 20000
    checkedCount          = $sizeRows.Count
    nonExemptCount        = $nonExempt.Count
    exemptCount           = $sizeRows.Count - $nonExempt.Count
    overLimitCount        = $overLimit.Count
    overLimit             = $overLimit
    declaredMismatchCount = $declaredMismatches.Count
    declaredMismatches    = $declaredMismatches
    maxNonExempt          = $maxNonExempt
    files                 = $sizeRows
}
Write-Json 'native-size.json' $nativeSize

Write-Output ('scope={0} added={1} changed={2} removed={3}' -f $parsed.Count, $addedPaths.Count, $declaredChanged.Count, $removedPaths.Count)
Write-Output ('sync copied={0} unchanged={1} missingSources={2}' -f $copied.Count, $unchanged.Count, $missingSources.Count)
Write-Output ('verify runner={0} missing={1} extras={2} mismatches={3}' -f $runnerAfter.Count, $missing.Count, $extras.Count, $hashMismatches.Count)
Write-Output ('size checked={0} nonExempt={1} over={2} declaredMismatch={3} max={4} {5}' -f $sizeRows.Count, $nonExempt.Count, $overLimit.Count, $declaredMismatches.Count, $maxNonExempt.length, $maxNonExempt.path)
Write-Output ('readonly count={0} runnerMissing={1} runnerMismatch={2} repoMissing={3} repoMismatch={4} runnerRepoDiff={5}' -f $readonlyBeforeSummary.count, $readonlyBeforeSummary.runnerMissing, $readonlyBeforeSummary.runnerMismatch, $readonlyBeforeSummary.repoMissing, $readonlyBeforeSummary.repoMismatch, $readonlyBeforeSummary.runnerRepoDiff)
