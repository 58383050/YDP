$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b40.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b40-rerun-20261228'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
}

function Read-Json([string]$name) {
    $path = Join-Path $ev $name
    return Get-Content -Encoding utf8 -LiteralPath $path -Raw | ConvertFrom-Json -DateKind String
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

function Get-Diagnostics($lines) {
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

$parsed = Parse-Scope $scopePath
$pre = Read-Json 'prestate.json'
$cacheBefore = Read-Json 'cache-before.json'
$candidateBefore = @(Read-Json 'candidate-hashes-before.json')
$runnerBefore = @(Read-Json 'runner-before.json')
$runnerPhase1 = @(Read-Json 'runner-after.json')
$nativeSize = Read-Json 'native-size.json'
$sync = Read-Json 'sync.json'
$l0Initial = Read-Json 'native-l0-initial.json'
$l0Final = Read-Json 'native-l0-final.json'
$build = Read-Json 'rust-build.json'
$test = Read-Json 'rust-test.json'
$binaries = @(Read-Json 'binaries.json')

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
$gitStatus = @(& git -C $repo status --short --branch)
$head = (& git -C $repo rev-parse HEAD) -join ''

$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-after.json' $cacheAfter

$targetSameFiles = ($cacheBefore.target.exists -eq $cacheAfter.target.exists -and $cacheBefore.target.files -eq $cacheAfter.target.files)
$targetSameBytes = ($cacheBefore.target.bytes -eq $cacheAfter.target.bytes)
$targetSameLatest = ([string]$cacheBefore.target.latestWriteTimeUtc -eq [string]$cacheAfter.target.latestWriteTimeUtc)
$targetUnchanged = ($targetSameFiles -and $targetSameBytes -and $targetSameLatest)
$cacheComparison = [ordered]@{
    targetFilesBefore           = $cacheBefore.target.files
    targetFilesAfter            = $cacheAfter.target.files
    targetBytesBefore           = $cacheBefore.target.bytes
    targetBytesAfter            = $cacheAfter.target.bytes
    targetLatestWriteBefore     = $cacheBefore.target.latestWriteTimeUtc
    targetLatestWriteAfter      = $cacheAfter.target.latestWriteTimeUtc
    targetFilesUnchanged        = $targetSameFiles
    targetBytesUnchanged        = $targetSameBytes
    targetLatestWriteUnchanged  = $targetSameLatest
    targetUnchanged             = $targetUnchanged
    parityTargetFilesBefore     = $cacheBefore.parityTarget.files
    parityTargetFilesAfter      = $cacheAfter.parityTarget.files
    parityTargetFilesDelta      = [int64]$cacheAfter.parityTarget.files - [int64]$cacheBefore.parityTarget.files
    parityTargetBytesBefore     = $cacheBefore.parityTarget.bytes
    parityTargetBytesAfter      = $cacheAfter.parityTarget.bytes
    parityTargetBytesDelta      = [int64]$cacheAfter.parityTarget.bytes - [int64]$cacheBefore.parityTarget.bytes
    parityTargetLatestWriteAfter = $cacheAfter.parityTarget.latestWriteTimeUtc
}
Write-Json 'cache-comparison.json' $cacheComparison

$candidateAfter = Get-CandidateHashes $parsed
Write-Json 'candidate-hashes-after.json' $candidateAfter
$beforeMap = @{}
foreach ($r in $candidateBefore) { $beforeMap[$r.path] = $r }
$changedCandidates = @()
foreach ($r in $candidateAfter) {
    $b = $beforeMap[$r.path]
    if ($null -eq $b -or $b.exists -ne $r.exists -or $b.length -ne $r.length -or $b.sha256 -ne $r.sha256) {
        $changedCandidates += [ordered]@{ path = $r.path; before = $b; after = $r }
    }
}
Write-Json 'candidate-hashes-comparison.json' ([ordered]@{
    checkedCount = $candidateAfter.Count
    changedCount = $changedCandidates.Count
    changed      = $changedCandidates
})

$runnerAfter = Get-RunnerNativeTree
Write-Json 'runner-after-gate.json' $runnerAfter
$runnerMap = @{}
foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$scopeSet = @{}
foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
$afterCandidateMap = @{}
foreach ($r in $candidateAfter) { $afterCandidateMap[$r.path] = $r.sha256 }
foreach ($r in $parsed) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    if ($runnerMap[$r.path].sha256 -ne $afterCandidateMap[$r.path]) {
        $hashMismatches += [ordered]@{ path = $r.path; source = $afterCandidateMap[$r.path]; runner = $runnerMap[$r.path].sha256 }
    }
}
$runnerGateChanged = @()
$phase1Map = @{}
foreach ($f in $runnerPhase1) { $phase1Map[$f.path] = $f }
foreach ($f in $runnerAfter) {
    $p = $phase1Map[$f.path]
    if ($null -eq $p -or $p.length -ne $f.length -or $p.sha256 -ne $f.sha256) {
        $runnerGateChanged += $f.path
    }
}
$verifyAfter = [ordered]@{
    capturedAtUtc       = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount          = $parsed.Count
    runnerFileCount     = $runnerAfter.Count
    missingCount        = $missing.Count
    missing             = $missing
    extraCount          = $extras.Count
    extras              = $extras
    hashMismatchCount   = $hashMismatches.Count
    hashMismatches      = $hashMismatches
    changedDuringGateCount = $runnerGateChanged.Count
    changedDuringGate   = $runnerGateChanged
}
Write-Json 'sync-verification-after.json' $verifyAfter

$testStdoutPath = Join-Path $ev 'logs\rust-test.stdout.log'
$testStderrPath = Join-Path $ev 'logs\rust-test.stderr.log'
$testStdout = @(Get-Content -LiteralPath $testStdoutPath -Encoding utf8)
$testStderr = @(Get-Content -LiteralPath $testStderrPath -Encoding utf8)
$allTestLines = $testStdout + $testStderr

$summaryRows = @()
foreach ($line in $testStdout) {
    if ($line -match '^test result: (ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out; finished in ([\d.]+)s') {
        $summaryRows += [pscustomobject]@{
            status   = $Matches[1]
            passed   = [int]$Matches[2]
            failed   = [int]$Matches[3]
            ignored  = [int]$Matches[4]
            measured = [int]$Matches[5]
            filtered = [int]$Matches[6]
            seconds  = [double]$Matches[7]
        }
    }
}
$suiteNames = @()
foreach ($line in $testStderr) {
    if ($line -match '^\s+Running unittests (.+?) \(') { $suiteNames += $Matches[1] }
    elseif ($line -match '^\s+Running (.+?) \(') { $suiteNames += $Matches[1] }
    elseif ($line -match '^\s+Doc-tests (.+?)\s*$') { $suiteNames += ('doctests:' + $Matches[1]) }
}
$suites = @()
for ($i = 0; $i -lt $summaryRows.Count; $i++) {
    $name = if ($i -lt $suiteNames.Count) { $suiteNames[$i] } else { 'suite-' + $i }
    $s = $summaryRows[$i]
    $suites += [ordered]@{
        suite    = $name
        status   = $s.status
        passed   = $s.passed
        failed   = $s.failed
        ignored  = $s.ignored
        measured = $s.measured
        filtered = $s.filtered
        seconds  = $s.seconds
    }
}
$passed = ($summaryRows | Measure-Object -Property passed -Sum).Sum
$failed = ($summaryRows | Measure-Object -Property failed -Sum).Sum
$ignored = ($summaryRows | Measure-Object -Property ignored -Sum).Sum
$measured = ($summaryRows | Measure-Object -Property measured -Sum).Sum
$filtered = ($summaryRows | Measure-Object -Property filtered -Sum).Sum
$total = [int]$passed + [int]$failed + [int]$ignored
$namedPassLines = @($testStdout | Where-Object { $_ -match '^test .+ \.\.\. ok$' }).Count
$namedFailLines = @($testStdout | Where-Object { $_ -match '^test .+ \.\.\. FAILED$' }).Count
$namedIgnoredLines = @($testStdout | Where-Object { $_ -match '^test .+ \.\.\. ignored$' }).Count
$failedNames = @($testStdout | Where-Object { $_ -match '^test (.+?) \.\.\. FAILED$' } | ForEach-Object { $Matches[1] })
$ignoredNames = @($testStdout | Where-Object { $_ -match '^test (.+?) \.\.\. ignored$' } | ForEach-Object { $Matches[1] })
$paritySuite = $suites | Where-Object { $_.suite -eq 'tests\parity.rs' } | Select-Object -First 1
$ledgerSuite = $suites | Where-Object { $_.suite -eq 'tests\ledger.rs' } | Select-Object -First 1
$otherPassed = [int]$passed - [int]$paritySuite.passed - [int]$ledgerSuite.passed

$contracts = @(Import-Csv -LiteralPath (Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b40\contracts.csv'))
$testEntries = @()
foreach ($line in $testStdout) {
    if ($line -match '^test (.+?) \.\.\. (ok|FAILED|ignored)$') {
        $testEntries += [pscustomobject]@{ name = $Matches[1]; status = $Matches[2] }
    }
}
$b40Matched = @()
$b40Missing = @()
$b40Failed = @()
foreach ($c in $contracts) {
    $needle = $c.Test
    $matches = @($testEntries | Where-Object { $_.name -eq $needle -or $_.name.EndsWith('::' + $needle) })
    if ($matches.Count -eq 0) {
        $b40Missing += $needle
        continue
    }
    $m = $matches[0]
    if ($m.status -eq 'ok') { $b40Matched += $m.name } else { $b40Failed += $m.name }
}
$b40Test = [ordered]@{
    contractRowCount     = $contracts.Count
    uniqueTestNameCount  = @($contracts | Select-Object -ExpandProperty Test -Unique).Count
    newTestCount         = $contracts.Count
    newTestsPassed       = $b40Matched.Count
    newTestsMissing      = $b40Missing
    failed               = @($b40Failed + $b40Missing)
    matchedNames         = $b40Matched
}

$rustResults = [ordered]@{
    exitCode         = $test.exitCode
    durationMs       = $test.durationMs
    summaryCount     = $summaryRows.Count
    suiteLineCount   = $suites.Count
    passed           = [int]$passed
    failed           = [int]$failed
    ignored          = [int]$ignored
    measured         = [int]$measured
    filtered         = [int]$filtered
    total            = $total
    namedPassLines   = $namedPassLines
    namedFailLines   = $namedFailLines
    namedIgnoredLines = $namedIgnoredLines
    paritySuite      = $paritySuite
    ledgerSuite      = $ledgerSuite
    otherPassed      = $otherPassed
    failedNames      = $failedNames
    ignoredNames     = $ignoredNames
    b40Test          = $b40Test
    suites           = $suites
}
Write-Json 'rust-results.json' $rustResults

$buildStdout = @(Get-Content -LiteralPath (Join-Path $ev 'logs\rust-build.stdout.log') -Encoding utf8)
$buildStderr = @(Get-Content -LiteralPath (Join-Path $ev 'logs\rust-build.stderr.log') -Encoding utf8)
$testDiagnostics = Get-Diagnostics $allTestLines
$buildDiagnostics = Get-Diagnostics ($buildStdout + $buildStderr)
Write-Json 'rust-diagnostics.json' $testDiagnostics
Write-Json 'rust-build-diagnostics.json' $buildDiagnostics

$dbUnchanged = ($pre.productionDb.exists -eq $dbInfo.exists -and $pre.productionDb.length -eq $dbInfo.length -and [string]$pre.productionDb.lastWriteTimeUtc -eq [string]$dbInfo.lastWriteTimeUtc)
$portBefore = @($pre.port3001Listeners).Count
$portAfter = $listeners.Count
$gitDiff = @(Compare-Object @($pre.gitStatusShort) @($gitStatus))
$gitComparison = [ordered]@{
    beforeLineCount = @($pre.gitStatusShort).Count
    afterLineCount  = @($gitStatus).Count
    diffCount       = $gitDiff.Count
    differences     = @($gitDiff | ForEach-Object { [ordered]@{ side = $_.SideIndicator; line = $_.InputObject } })
}
Write-Json 'git-status-comparison.json' $gitComparison

$boundary = [ordered]@{
    capturedAtUtc               = (Get-Date).ToUniversalTime().ToString('o')
    productionDbBefore          = $pre.productionDb
    productionDbAfter           = $dbInfo
    productionDbRawEqual        = $dbUnchanged
    targetBefore                = $cacheBefore.target
    targetAfter                 = $cacheAfter.target
    targetRawEqual              = $targetUnchanged
    port3001CountBefore         = $portBefore
    port3001CountAfter          = $portAfter
    port3001Unchanged           = ($portBefore -eq $portAfter -and $portAfter -eq 0)
    candidateSourceChangedCount = $changedCandidates.Count
    runnerGateChangedCount      = $runnerGateChanged.Count
    gitStatusDiffCount          = $gitDiff.Count
}
Write-Json 'boundary-verification.json' $boundary

$poststate = [ordered]@{
    capturedAtUtc        = (Get-Date).ToUniversalTime().ToString('o')
    runner               = $runner
    head                 = $head
    scopePath            = $scopePath
    scopeSha256          = $sync.scopeSha256
    gitStatusShort       = $gitStatus
    productionDb         = $dbInfo
    productionDbUnchanged = $dbUnchanged
    port3001Listeners    = $listeners
    port3001CountBefore  = $portBefore
    port3001CountAfter   = $portAfter
    caches               = $cacheAfter
    cacheComparison      = $cacheComparison
    runnerVerification   = $verifyAfter
    candidateComparison  = [ordered]@{ checkedCount = $candidateAfter.Count; changedCount = $changedCandidates.Count; changed = $changedCandidates }
    nativeSize           = [ordered]@{ limitBytes = $nativeSize.limitBytes; checkedCount = $nativeSize.checkedCount; nonExemptCount = $nativeSize.nonExemptCount; exemptCount = $nativeSize.exemptCount; overLimitCount = $nativeSize.overLimitCount; declaredMismatchCount = $nativeSize.declaredMismatchCount; maxNonExempt = $nativeSize.maxNonExempt }
    nativeL0             = [ordered]@{
        initial = [ordered]@{ exitCode = $l0Initial.exitCode; okLineCount = $l0Initial.okLineCount; nonOkLineCount = $l0Initial.nonOkLineCount; durationMs = $l0Initial.durationMs }
        final   = [ordered]@{ exitCode = $l0Final.exitCode; okLineCount = $l0Final.okLineCount; nonOkLineCount = $l0Final.nonOkLineCount; durationMs = $l0Final.durationMs }
    }
    build                = [ordered]@{ exitCode = $build.exitCode; durationMs = $build.durationMs; cargoVersion = $build.cargoVersion; rustcVersion = $build.rustcVersion; warningCount = $buildDiagnostics.warningCount; errorCount = $buildDiagnostics.errorCount }
    test                 = [ordered]@{ exitCode = $test.exitCode; durationMs = $test.durationMs; passed = [int]$passed; failed = [int]$failed; ignored = [int]$ignored; total = $total; parity = $paritySuite; ledger = $ledgerSuite; otherPassed = $otherPassed; b40Test = $b40Test }
    binaries             = $binaries
    boundaryVerification = $boundary
}
Write-Json 'poststate.json' $poststate

Write-Output ('results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} namedPass={6} namedFail={7} parityPass={8} parityFail={9} ledgerPass={10} ledgerFail={11} other={12}' -f $rustResults.summaryCount,$rustResults.suiteLineCount,$rustResults.passed,$rustResults.failed,$rustResults.ignored,$rustResults.total,$rustResults.namedPassLines,$rustResults.namedFailLines,$paritySuite.passed,$paritySuite.failed,$ledgerSuite.passed,$ledgerSuite.failed,$rustResults.otherPassed)
Write-Output ('b40-contracts rows={0} unique={1} passed={2} missing={3} failed={4}' -f $b40Test.contractRowCount, $b40Test.uniqueTestNameCount, $b40Test.newTestsPassed, @($b40Test.newTestsMissing).Count, @($b40Test.failed).Count)
Write-Output ('diagnostics: testWarnings={0} testErrors={1} testPanics={2}; buildWarnings={3} buildErrors={4}' -f $testDiagnostics.warningCount,$testDiagnostics.errorCount,$testDiagnostics.panicCount,$buildDiagnostics.warningCount,$buildDiagnostics.errorCount)
Write-Output ('candidateChanged={0}; runner={1} missing={2} extras={3} mismatches={4}; targetUnchanged={5}/{6}/{7}; parityTargetDeltaFiles={8} deltaBytes={9}' -f $changedCandidates.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount,$cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.targetLatestWriteUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Output ('gitStatusDiff={0} before={1} after={2}; dbUnchanged={3}; portBefore={4} portAfter={5}' -f $gitDiff.Count,@($pre.gitStatusShort).Count,@($gitStatus).Count,$dbUnchanged,$portBefore,$portAfter)
