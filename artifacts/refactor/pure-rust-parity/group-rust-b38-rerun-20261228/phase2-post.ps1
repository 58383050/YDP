$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b38.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b38-rerun-20261228'

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), (New-Object System.Text.UTF8Encoding($false)))
    Write-Host ('wrote ' + $path)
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

$parsed = Parse-Scope $scopePath
$scopeSha256 = Get-Sha256 $scopePath
$pre = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'prestate.json') -Raw | ConvertFrom-Json
$cacheBefore = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'cache-before.json') -Raw | ConvertFrom-Json
$candidateBeforeRaw = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'candidate-hashes-before.json') -Raw | ConvertFrom-Json
$candidateBefore = @($candidateBeforeRaw)
$l0Initial = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'native-l0-initial.json') -Raw | ConvertFrom-Json
$l0Final = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'native-l0-final.json') -Raw | ConvertFrom-Json
$build = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'rust-build.json') -Raw | ConvertFrom-Json
$test = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'rust-test.json') -Raw | ConvertFrom-Json
$binaries = Get-Content -Encoding utf8 -LiteralPath (Join-Path $ev 'binaries.json') -Raw | ConvertFrom-Json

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

$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-after.json' $cacheAfter
$cacheComparison = [ordered]@{
    targetFilesUnchanged = ($cacheBefore.target.files -eq $cacheAfter.target.files)
    targetBytesUnchanged = ($cacheBefore.target.bytes -eq $cacheAfter.target.bytes)
    targetLatestWriteUnchanged = ($cacheBefore.target.latestWriteTimeUtc -eq $cacheAfter.target.latestWriteTimeUtc)
    targetFilesBefore = $cacheBefore.target.files
    targetFilesAfter = $cacheAfter.target.files
    targetBytesBefore = $cacheBefore.target.bytes
    targetBytesAfter = $cacheAfter.target.bytes
    parityTargetFilesDelta = ($cacheAfter.parityTarget.files - $cacheBefore.parityTarget.files)
    parityTargetBytesDelta = ($cacheAfter.parityTarget.bytes - $cacheBefore.parityTarget.bytes)
    parityTargetFilesBefore = $cacheBefore.parityTarget.files
    parityTargetFilesAfter = $cacheAfter.parityTarget.files
    parityTargetBytesBefore = $cacheBefore.parityTarget.bytes
    parityTargetBytesAfter = $cacheAfter.parityTarget.bytes
}
Write-Json 'cache-comparison.json' $cacheComparison

$candidateAfter = Get-CandidateHashes $parsed
Write-Json 'candidate-hashes-after.json' $candidateAfter
$beforeMap = @{}; foreach ($row in $candidateBefore) { $beforeMap[$row.path] = $row }
$changedCandidates = @()
foreach ($row in $candidateAfter) {
    if (-not $beforeMap.ContainsKey($row.path)) {
        $changedCandidates += [ordered]@{ path = $row.path; reason = 'new' }
        continue
    }
    $old = $beforeMap[$row.path]
    if ($old.exists -ne $row.exists -or $old.length -ne $row.length -or $old.sha256 -ne $row.sha256) {
        $changedCandidates += [ordered]@{ path = $row.path; reason = 'changed'; before = $old; after = $row }
    }
}
$candidateComparison = [ordered]@{
    beforeCount = $candidateBefore.Count
    afterCount = $candidateAfter.Count
    changedCount = $changedCandidates.Count
    changed = $changedCandidates
}
Write-Json 'candidate-hashes-comparison.json' $candidateComparison

$runnerAfterGate = Get-RunnerNativeTree
$runnerMap = @{}; foreach ($f in $runnerAfterGate) { $runnerMap[$f.path] = $f }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$extras = @($runnerAfterGate | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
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
$verifyAfter = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfterGate.Count
    missingCount      = $missing.Count
    missing           = $missing
    extraCount        = $extras.Count
    extras            = $extras
    hashMismatchCount = $hashMismatches.Count
    hashMismatches    = $hashMismatches
}
Write-Json 'sync-verification-after.json' $verifyAfter

$testStdout = @(Get-Content -Encoding utf8 -LiteralPath $test.stdoutLog)
$testStderr = @(Get-Content -Encoding utf8 -LiteralPath $test.stderrLog)
$buildStdout = @(Get-Content -Encoding utf8 -LiteralPath $build.stdoutLog)
$buildStderr = @(Get-Content -Encoding utf8 -LiteralPath $build.stderrLog)

$suiteLabels = @()
foreach ($line in $testStderr) {
    if ($line -match '^\s*Running unittests (.+?) \(') { $suiteLabels += $Matches[1].Trim() }
    elseif ($line -match '^\s*Running (.+?) \(') { $suiteLabels += $Matches[1].Trim() }
    elseif ($line -match '^\s*Doc-tests (.+)$') { $suiteLabels += ('doctests:' + $Matches[1].Trim()) }
}
$summaryRows = @()
foreach ($line in $testStdout) {
    if ($line -match '^test result: (ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out; finished in ([0-9.]+)s') {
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
$suites = @()
for ($i = 0; $i -lt $summaryRows.Count; $i++) {
    $label = if ($i -lt $suiteLabels.Count) { $suiteLabels[$i] } else { 'unknown-' + $i }
    $s = $summaryRows[$i]
    $suites += [ordered]@{
        suite    = $label
        status   = $s.status
        passed   = $s.passed
        failed   = $s.failed
        ignored  = $s.ignored
        measured = $s.measured
        filtered = $s.filtered
        seconds  = $s.seconds
    }
}

$namedPass = @()
$namedFail = @()
$namedIgnored = @()
foreach ($line in $testStdout) {
    if ($line -match '^test (.+?) \.\.\. (ok|FAILED|ignored)') {
        $name = $Matches[1].Trim()
        switch ($Matches[2]) {
            'ok' { $namedPass += $name }
            'FAILED' { $namedFail += $name }
            'ignored' { $namedIgnored += $name }
        }
    }
}
$passed = [int](($summaryRows | Measure-Object -Property passed -Sum).Sum)
$failed = [int](($summaryRows | Measure-Object -Property failed -Sum).Sum)
$ignored = [int](($summaryRows | Measure-Object -Property ignored -Sum).Sum)
$measured = [int](($summaryRows | Measure-Object -Property measured -Sum).Sum)
$filtered = [int](($summaryRows | Measure-Object -Property filtered -Sum).Sum)
$total = $passed + $failed + $ignored
$paritySuite = $suites | Where-Object { $_.suite -match 'tests[\\/]parity\.rs$' } | Select-Object -First 1
$ledgerSuite = $suites | Where-Object { $_.suite -match 'tests[\\/]ledger\.rs$' } | Select-Object -First 1
$otherPassed = if ($null -ne $paritySuite -and $null -ne $ledgerSuite) { $passed - $paritySuite.passed - $ledgerSuite.passed } else { $null }
$b38Name = 'contracts::mixed_arrivals::badge_and_banner_open_the_same_mixed_source_set_without_acknowledging'
$b38NewNames = @(
    'contracts::dimensions::nested::a_saved_nested_exclusion_survives_global_disable_and_reactivation',
    'contracts::dimensions::nested::removing_the_nested_branch_preserves_its_sibling_then_clears_the_root',
    'contracts::import_selection::a_split_uses_the_preference_at_commit_time_and_never_accumulates_selections',
    'contracts::import_selection::rejecting_or_linking_a_candidate_never_triggers_exclusive_creation',
    'contracts::mixed_arrivals::badge_and_banner_open_the_same_mixed_source_set_without_acknowledging',
    'contracts::mixed_arrivals::both_acknowledgement_routes_use_the_latest_release_across_sites',
    'contracts::mixed_arrivals::an_unreleased_site_cannot_leak_into_the_source_list_or_advance_the_receipt',
    'decoding::same_length_and_midpoint_do_not_identify_a_replaced_image',
    'decoding::concurrent_lossless_formats_preserve_each_distinct_fingerprint',
    'decoding::rejected_content_never_poisons_a_replacement_at_the_same_path',
    'history::historical_matches_wait_for_both_covers_and_verify_only_cross_site_once',
    'history::reversed_history_leaves_only_word_boundary_holes_and_retries_the_missing_page',
    'recovery::missing_pixiv_pages_hold_only_pixiv_until_the_page_list_arrives',
    'recovery::a_missing_cover_holds_siblings_only_for_the_first_site_batch',
    'recovery::another_sites_unfinished_account_does_not_hold_the_healthy_first_batch'
)
$b38NewPassed = @($b38NewNames | Where-Object { $namedPass -contains $_ })
$b38NewMissing = @($b38NewNames | Where-Object { $namedPass -notcontains $_ })
$b38Test = [ordered]@{
    name = $b38Name
    passed = (@($namedPass | Where-Object { $_ -eq $b38Name })).Count -gt 0
    failed = (@($namedFail | Where-Object { $_ -eq $b38Name })).Count -gt 0
    newTestCount = $b38NewNames.Count
    newTestsPassed = $b38NewPassed.Count
    newTestsMissing = $b38NewMissing
}
$rustResults = [ordered]@{
    exitCode        = $test.exitCode
    durationMs      = $test.durationMs
    summaryCount    = $summaryRows.Count
    suiteLineCount  = $suiteLabels.Count
    passed          = $passed
    failed          = $failed
    ignored         = $ignored
    measured        = $measured
    filtered        = $filtered
    total           = $total
    namedPassLines  = $namedPass.Count
    namedFailLines  = $namedFail.Count
    namedIgnoredLines = $namedIgnored.Count
    paritySuite     = $paritySuite
    ledgerSuite     = $ledgerSuite
    otherPassed     = $otherPassed
    failedNames     = $namedFail
    ignoredNames    = $namedIgnored
    b38Test         = $b38Test
    suites          = $suites
}
Write-Json 'rust-results.json' $rustResults

function Get-Diagnostics([string[]]$lines) {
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
$testDiagnostics = Get-Diagnostics ($testStdout + $testStderr)
$buildDiagnostics = Get-Diagnostics ($buildStdout + $buildStderr)
Write-Json 'rust-diagnostics.json' $testDiagnostics
Write-Json 'rust-build-diagnostics.json' $buildDiagnostics

$poststate = [ordered]@{
    capturedAtUtc            = (Get-Date).ToUniversalTime().ToString('o')
    runner                   = $runner
    scopePath                = $scopePath
    scopeSha256              = $scopeSha256
    gitStatusShort           = $gitStatus
    productionDb             = $dbInfo
    productionDbUnchanged    = ($pre.productionDb.exists -eq $dbInfo.exists -and $pre.productionDb.length -eq $dbInfo.length -and $pre.productionDb.lastWriteTimeUtc -eq $dbInfo.lastWriteTimeUtc)
    port3001Listeners        = $listeners
    port3001CountBefore      = @($pre.port3001Listeners).Count
    port3001CountAfter       = $listeners.Count
    caches                   = $cacheAfter
    cacheComparison          = $cacheComparison
    runnerVerification       = $verifyAfter
    candidateComparison      = $candidateComparison
    nativeL0                 = [ordered]@{
        initial = [ordered]@{ exitCode = $l0Initial.exitCode; okLineCount = $l0Initial.okLineCount; nonOkLineCount = $l0Initial.nonOkLineCount; durationMs = $l0Initial.durationMs }
        final   = [ordered]@{ exitCode = $l0Final.exitCode; okLineCount = $l0Final.okLineCount; nonOkLineCount = $l0Final.nonOkLineCount; durationMs = $l0Final.durationMs }
    }
    build                    = [ordered]@{ exitCode = $build.exitCode; durationMs = $build.durationMs; cargoVersion = $build.cargoVersion; rustcVersion = $build.rustcVersion; warningCount = $buildDiagnostics.warningCount; errorCount = $buildDiagnostics.errorCount }
    test                     = [ordered]@{ exitCode = $test.exitCode; durationMs = $test.durationMs; passed = $passed; failed = $failed; ignored = $ignored; total = $total; parity = $paritySuite; ledger = $ledgerSuite; otherPassed = $otherPassed; b38Test = $b38Test }
    binaries                 = $binaries
}
Write-Json 'poststate.json' $poststate

$gitDiff = @(Compare-Object @($pre.gitStatusShort) @($gitStatus))
Write-Json 'git-status-comparison.json' ([ordered]@{
    beforeLineCount = @($pre.gitStatusShort).Count
    afterLineCount  = @($gitStatus).Count
    diffCount       = $gitDiff.Count
    differences     = @($gitDiff | ForEach-Object { [ordered]@{ side = $_.SideIndicator; line = $_.InputObject } })
})

Write-Host ('results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} namedPass={6} namedFail={7} parityPass={8} parityFail={9} ledgerPass={10} ledgerFail={11} other={12}' -f $rustResults.summaryCount,$rustResults.suiteLineCount,$rustResults.passed,$rustResults.failed,$rustResults.ignored,$rustResults.total,$rustResults.namedPassLines,$rustResults.namedFailLines,$paritySuite.passed,$paritySuite.failed,$ledgerSuite.passed,$ledgerSuite.failed,$rustResults.otherPassed)
Write-Host ('b38-01 passed={0} failed={1}' -f $b38Test.passed, $b38Test.failed)
Write-Host ('diagnostics: testWarnings={0} testErrors={1} testPanics={2}; buildWarnings={3} buildErrors={4}' -f $testDiagnostics.warningCount,$testDiagnostics.errorCount,$testDiagnostics.panicCount,$buildDiagnostics.warningCount,$buildDiagnostics.errorCount)
Write-Host ('candidateChanged={0}; runner={1} missing={2} extras={3} mismatches={4}; targetUnchanged={5}/{6}/{7}; parityTargetDeltaFiles={8} deltaBytes={9}' -f $changedCandidates.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount,$cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.targetLatestWriteUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Host ('gitStatusDiff={0} before={1} after={2}; dbUnchanged={3}; portBefore={4} portAfter={5}' -f $gitDiff.Count,@($pre.gitStatusShort).Count,@($gitStatus).Count,$poststate.productionDbUnchanged,$poststate.port3001CountBefore,$poststate.port3001CountAfter)
