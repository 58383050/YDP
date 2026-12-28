$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b41.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b41-20261228'
$logs = Join-Path $ev 'logs'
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
    return Get-Content -Encoding utf8 -LiteralPath $path -Raw | ConvertFrom-Json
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

$parsed = Parse-Scope $scopePath
$pre = Read-Json 'prestate.json'
$cacheBefore = Read-Json 'cache-before.json'
$cacheAfter = Read-Json 'cache-after.json'
$sync = Read-Json 'sync.json'
$syncVerify = Read-Json 'sync-verification.json'
$nativeSize = Read-Json 'native-size.json'
$l0Initial = Read-Json 'native-l0-initial.json'
$l0Final = Read-Json 'native-l0-final.json'
$build = Read-Json 'rust-build.json'
$test = Read-Json 'rust-test.json'
$binaries = Read-Json 'binaries.json'
$candidateBefore = Read-Json 'candidate-hashes-before.json'
$runnerAfter = Read-Json 'runner-after.json'
$runnerAfterGate = Read-Json 'runner-after-gate.json'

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

$runnerMap = @{}
foreach ($f in $runnerAfterGate) { $runnerMap[$f.path] = $f }
$scopeSet = @{}
foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$extras = @($runnerAfterGate | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
$snapshotMap = @{}
foreach ($r in $candidateBefore) { $snapshotMap[$r.path] = $r.sha256 }
foreach ($r in $parsed) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    if ($runnerMap[$r.path].sha256 -ne $snapshotMap[$r.path]) {
        $hashMismatches += [ordered]@{ path = $r.path; snapshot = $snapshotMap[$r.path]; runner = $runnerMap[$r.path].sha256 }
    }
}
$runnerGateChanged = @()
$phase1Map = @{}
foreach ($f in $runnerAfter) { $phase1Map[$f.path] = $f }
foreach ($f in $runnerAfterGate) {
    $p = $phase1Map[$f.path]
    if ($null -eq $p -or $p.length -ne $f.length -or $p.sha256 -ne $f.sha256) {
        $runnerGateChanged += $f.path
    }
}
$verifyAfter = [ordered]@{
    capturedAtUtc                    = (Get-Date).ToUniversalTime().ToString('o')
    snapshotReference                = 'candidate-hashes-before.json'
    scopeCount                       = $parsed.Count
    runnerFileCount                  = $runnerAfterGate.Count
    missingCount                     = $missing.Count
    missing                          = $missing
    extraCount                       = $extras.Count
    extras                           = $extras
    hashMismatchCount                = $hashMismatches.Count
    hashMismatches                   = $hashMismatches
    changedDuringGateCount           = $runnerGateChanged.Count
    changedDuringGate                = $runnerGateChanged
    concurrentMainWorkspaceChangeCount = $changedCandidates.Count
    concurrentMainWorkspaceChanges   = $changedCandidates
}
Write-Json 'sync-verification-after.json' $verifyAfter

$targetSameFiles = ($cacheBefore.target.exists -eq $cacheAfter.target.exists -and $cacheBefore.target.files -eq $cacheAfter.target.files)
$targetSameBytes = ($cacheBefore.target.bytes -eq $cacheAfter.target.bytes)
$targetSameLatest = ([string]$cacheBefore.target.latestWriteTimeUtc -eq [string]$cacheAfter.target.latestWriteTimeUtc)
$targetUnchanged = ($targetSameFiles -and $targetSameBytes -and $targetSameLatest)
$cacheComparison = [ordered]@{
    targetFilesBefore            = $cacheBefore.target.files
    targetFilesAfter             = $cacheAfter.target.files
    targetBytesBefore            = $cacheBefore.target.bytes
    targetBytesAfter             = $cacheAfter.target.bytes
    targetLatestWriteBefore      = $cacheBefore.target.latestWriteTimeUtc
    targetLatestWriteAfter       = $cacheAfter.target.latestWriteTimeUtc
    targetFilesUnchanged         = $targetSameFiles
    targetBytesUnchanged         = $targetSameBytes
    targetLatestWriteUnchanged   = $targetSameLatest
    targetUnchanged              = $targetUnchanged
    parityTargetFilesBefore      = $cacheBefore.parityTarget.files
    parityTargetFilesAfter       = $cacheAfter.parityTarget.files
    parityTargetFilesDelta       = [int64]$cacheAfter.parityTarget.files - [int64]$cacheBefore.parityTarget.files
    parityTargetBytesBefore      = $cacheBefore.parityTarget.bytes
    parityTargetBytesAfter       = $cacheAfter.parityTarget.bytes
    parityTargetBytesDelta       = [int64]$cacheAfter.parityTarget.bytes - [int64]$cacheBefore.parityTarget.bytes
    parityTargetLatestWriteAfter = $cacheAfter.parityTarget.latestWriteTimeUtc
}
Write-Json 'cache-comparison.json' $cacheComparison

$testStdout = @(Get-Content -LiteralPath (Join-Path $logs 'rust-test.stdout.log') -Encoding utf8)
$testStderr = @(Get-Content -LiteralPath (Join-Path $logs 'rust-test.stderr.log') -Encoding utf8)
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

$testEntries = @()
foreach ($line in $testStdout) {
    if ($line -match '^test (.+?) \.\.\. (ok|FAILED|ignored)$') {
        $testEntries += [pscustomobject]@{ name = $Matches[1]; status = $Matches[2] }
    }
}
$contracts = @(Import-Csv -LiteralPath (Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b41\contracts.csv'))
$contractPassed = @()
$contractMissing = @()
$contractFailed = @()
foreach ($c in $contracts) {
    $needle = $c.Test
    $matches = @($testEntries | Where-Object { $_.name -eq $needle -or $_.name.EndsWith('::' + $needle) })
    if ($matches.Count -eq 0) {
        $contractMissing += $needle
        continue
    }
    $bad = @($matches | Where-Object { $_.status -ne 'ok' })
    if ($bad.Count -gt 0) { $contractFailed += $needle } else { $contractPassed += $needle }
}
$b41Contracts = [ordered]@{
    contractRowCount    = $contracts.Count
    uniqueTestNameCount = @($contracts | Select-Object -ExpandProperty Test -Unique).Count
    passed              = $contractPassed.Count
    missing             = $contractMissing
    failed              = $contractFailed
}

$rustResults = [ordered]@{
    exitCode           = $test.exitCode
    durationMs         = $test.durationMs
    summaryCount       = $summaryRows.Count
    suiteLineCount     = $suites.Count
    passed             = [int]$passed
    failed             = [int]$failed
    ignored            = [int]$ignored
    measured           = [int]$measured
    filtered           = [int]$filtered
    total              = $total
    namedPassLines     = $namedPassLines
    namedFailLines     = $namedFailLines
    namedIgnoredLines  = $namedIgnoredLines
    failedNames        = $failedNames
    ignoredNames       = $ignoredNames
    b41Contracts       = $b41Contracts
    suites             = $suites
}
Write-Json 'rust-results.json' $rustResults

$buildDiagnostics = Get-Diagnostics $build.stdoutLog $build.stderrLog
$testDiagnostics = Get-Diagnostics $test.stdoutLog $test.stderrLog
Write-Json 'rust-diagnostics.json' ([ordered]@{
    build = $buildDiagnostics
    test  = $testDiagnostics
})

$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{ exists = $true; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o') }
} else { [ordered]@{ exists = $false } }
$dbUnchanged = ($pre.productionDb.exists -eq $dbInfo.exists -and $pre.productionDb.length -eq $dbInfo.length -and [string]$pre.productionDb.lastWriteTimeUtc -eq [string]$dbInfo.lastWriteTimeUtc)
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$portBefore = @($pre.port3001Listeners).Count
$portAfter = $listeners.Count
$gitStatus = @(& git -C $repo status --short --branch)
$gitDiff = @(Compare-Object -ReferenceObject @($pre.gitStatusShort) -DifferenceObject $gitStatus)
$head = (& git -C $repo rev-parse HEAD) -join ''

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
    candidateSourceChangedDuringGateCount = $changedCandidates.Count
    runnerGateChangedCount      = $runnerGateChanged.Count
    gitStatusDiffCount          = $gitDiff.Count
}
Write-Json 'boundary-verification.json' $boundary

$expectedTestCount = 3262
$failures = @()
if ($sync.missingSourceCount -ne 0) { $failures += 'missing sources during sync' }
if ($syncVerify.missingCount -ne 0 -or $syncVerify.extraCount -ne 0 -or $syncVerify.hashMismatchCount -ne 0) { $failures += 'post-sync verification failed' }
if ($nativeSize.overLimitCount -ne 0) { $failures += 'file size gate over limit' }
if ($nativeSize.declaredMismatchCount -ne 0) { $failures += 'scope declared size mismatch' }
if ($l0Initial.exitCode -ne 0 -or $l0Initial.okLineCount -ne 289 -or $l0Initial.nonOkLineCount -ne 0) { $failures += 'native-l0 initial check failed' }
if ($build.exitCode -ne 0) { $failures += 'rust release build failed' }
if ($l0Final.exitCode -ne 0 -or $l0Final.okLineCount -ne 289 -or $l0Final.nonOkLineCount -ne 0) { $failures += 'native-l0 final check failed' }
if ($test.exitCode -ne 0) { $failures += 'cargo test failed' }
if ($passed -ne $expectedTestCount -or $failed -ne 0 -or $ignored -ne 0 -or $total -ne $expectedTestCount) { $failures += 'rust test count/result mismatch' }
if ($b41Contracts.passed -ne $b41Contracts.contractRowCount -or $b41Contracts.missing.Count -ne 0 -or $b41Contracts.failed.Count -ne 0) { $failures += 'B41 contract tests not all passed' }
if ($runnerGateChanged.Count -ne 0) { $failures += 'runner scope files changed during gate' }
if ($verifyAfter.missingCount -ne 0 -or $verifyAfter.extraCount -ne 0 -or $verifyAfter.hashMismatchCount -ne 0) { $failures += 'post-gate sync verification failed' }
if (-not $targetUnchanged) { $failures += 'runner target/ changed' }

$overallPass = ($failures.Count -eq 0)
$warnings = @()
if ($changedCandidates.Count -ne 0) {
    $warnings += ('main workspace changed {0} files during gate; runner remained on the B41 synced snapshot' -f $changedCandidates.Count)
}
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
    test                 = [ordered]@{ exitCode = $test.exitCode; durationMs = $test.durationMs; passed = [int]$passed; failed = [int]$failed; ignored = [int]$ignored; total = $total; expected = $expectedTestCount; b41Contracts = $b41Contracts }
    binaries             = $binaries
    boundaryVerification = $boundary
    overallPass          = $overallPass
    failures             = $failures
    warnings             = $warnings
}
Write-Json 'poststate.json' $poststate
Write-Json 'verification.json' ([ordered]@{
    overallPass = $overallPass
    failures    = $failures
    warnings    = $warnings
    checks      = [ordered]@{
        syncCopied          = $sync.copiedCount
        syncUnchanged       = $sync.unchangedCount
        sizeChecked         = $nativeSize.checkedCount
        sizeNonExempt       = $nativeSize.nonExemptCount
        sizeExempt          = $nativeSize.exemptCount
        sizeOverLimit       = $nativeSize.overLimitCount
        l0InitialOk         = $l0Initial.okLineCount
        l0FinalOk           = $l0Final.okLineCount
        buildExit           = $build.exitCode
        testExit            = $test.exitCode
        testsPassed         = [int]$passed
        testsFailed         = [int]$failed
        testsIgnored        = [int]$ignored
        testsTotal          = $total
        testsExpected       = $expectedTestCount
        contractsPassed     = $b41Contracts.passed
        contractsTotal      = $b41Contracts.contractRowCount
        targetUnchanged     = $targetUnchanged
        mainWorkspaceChangedDuringGate = $changedCandidates.Count
        runnerGateChanged   = $runnerGateChanged.Count
        runnerSnapshotHashMismatches = $verifyAfter.hashMismatchCount
    }
})

Write-Output ('overallPass={0} failures={1}' -f $overallPass, $failures.Count)
Write-Output ('results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} expected={6} namedPass={7} namedFail={8}' -f $rustResults.summaryCount,$rustResults.suiteLineCount,$rustResults.passed,$rustResults.failed,$rustResults.ignored,$rustResults.total,$expectedTestCount,$rustResults.namedPassLines,$rustResults.namedFailLines)
Write-Output ('b41-contracts rows={0} unique={1} passed={2} missing={3} failed={4}' -f $b41Contracts.contractRowCount, $b41Contracts.uniqueTestNameCount, $b41Contracts.passed, @($b41Contracts.missing).Count, @($b41Contracts.failed).Count)
Write-Output ('diagnostics: testWarnings={0} testErrors={1} testPanics={2}; buildWarnings={3} buildErrors={4}' -f $testDiagnostics.warningCount,$testDiagnostics.errorCount,$testDiagnostics.panicCount,$buildDiagnostics.warningCount,$buildDiagnostics.errorCount)
Write-Output ('candidateChanged={0}; runner={1} missing={2} extras={3} mismatches={4}; targetUnchanged={5}/{6}/{7}; parityTargetDeltaFiles={8} deltaBytes={9}' -f $changedCandidates.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount,$cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.targetLatestWriteUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Output ('gitStatusDiff={0} before={1} after={2}; dbUnchanged={3}; portBefore={4} portAfter={5}' -f $gitDiff.Count,@($pre.gitStatusShort).Count,@($gitStatus).Count,$dbUnchanged,$portBefore,$portAfter)
Write-Output ('warnings={0}' -f $warnings.Count)
if (-not $overallPass) { exit 1 }
