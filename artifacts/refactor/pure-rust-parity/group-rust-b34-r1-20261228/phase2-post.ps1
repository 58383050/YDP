$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b34-r1-20261228'
$prevB33Ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b33-20261228'
$prevB32Ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b32-20261228'
$prevB34R0Ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b34-20261228'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b34.txt'
$readonlyPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b34\readonly-inputs.txt'
$contractsPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b34\contracts.csv'
$supplementalPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b34\supplemental.csv'
$prevB33ContractsPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b33\contracts.csv'

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output ('wrote ' + $path)
}

function Parse-Scope([string]$path) {
    $parsed = @()
    foreach ($row in Get-Content -Encoding utf8 -LiteralPath $path) {
        if ([string]::IsNullOrWhiteSpace($row)) { continue }
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.LastIndexOf(' ')
        $parsed += [pscustomobject]@{
            path     = $clean.Substring(0, $idx).Trim()
            declared = [int64]$clean.Substring($idx + 1).Trim()
        }
    }
    return $parsed
}

function Assert-SafeRelativePath([string]$relativePath) {
    if ([string]::IsNullOrWhiteSpace($relativePath) -or [System.IO.Path]::IsPathRooted($relativePath)) {
        throw ('unsafe path: ' + $relativePath)
    }
    $parts = $relativePath -split '[\\/]'
    if ($parts -contains '..' -or $parts -contains '.') { throw ('unsafe path: ' + $relativePath) }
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
        [pscustomobject]@{ path = $rel; length = $_.Length; sha256 = Get-Sha256 $_.FullName }
    }
    return @($items | Sort-Object path)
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

function Get-TestNames([string]$logPath, [string]$status) {
    $pattern = '^test (.+) \.\.\. ' + $status + '$'
    return @(Get-Content -LiteralPath $logPath -Encoding utf8 | ForEach-Object {
        if ($_ -match $pattern) { $Matches[1] }
    })
}

function Get-AllLines([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) { return @() }
    $raw = Get-Content -LiteralPath $path -Raw -Encoding utf8
    if ($null -eq $raw) { return @() }
    return @($raw -split '\r?\n')
}

$parsed = Parse-Scope $scopePath
$scopeSha256 = Get-Sha256 $scopePath
$testLog = Join-Path $ev 'logs\rust-test.stdout.log'
$testErr = Join-Path $ev 'logs\rust-test.stderr.log'
$lines = Get-Content -LiteralPath $testLog -Encoding utf8

$summaries = @()
$passedSum = 0; $failedSum = 0; $ignoredSum = 0
foreach ($line in $lines) {
    if ($line -match '^test result: (ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out; finished in ([\d.]+)s$') {
        $s = [ordered]@{
            status   = $Matches[1]
            passed   = [int]$Matches[2]
            failed   = [int]$Matches[3]
            ignored  = [int]$Matches[4]
            measured = [int]$Matches[5]
            filtered = [int]$Matches[6]
            seconds  = [double]$Matches[7]
        }
        $summaries += $s
        $passedSum += [int]$Matches[2]
        $failedSum += [int]$Matches[3]
        $ignoredSum += [int]$Matches[4]
    }
}

$errLines = Get-Content -LiteralPath $testErr -Encoding utf8
$suites = @()
foreach ($l in $errLines) {
    if ($l -match '^\s*Running unittests (.+?) \(') { $suites += ($Matches[1] -replace '\\','/') }
    elseif ($l -match '^\s*Running tests\\(.+?) \(') { $suites += ('tests/' + $Matches[1]) }
    elseif ($l -match '^\s*Doc-tests (.+)$') { $suites += ('doc-tests/' + $Matches[1].Trim()) }
}
$suiteSummaries = @()
for ($i = 0; $i -lt [Math]::Min($suites.Count, $summaries.Count); $i++) {
    $s = $summaries[$i]
    $suiteSummaries += [ordered]@{
        suite    = $suites[$i]
        status   = $s.status
        passed   = $s.passed
        failed   = $s.failed
        ignored  = $s.ignored
        filtered = $s.filtered
        seconds  = $s.seconds
    }
}

$passNames = Get-TestNames $testLog 'ok'
$failNames = Get-TestNames $testLog 'FAILED'
$parityPass = @($passNames | Where-Object { $_ -like 'contracts::*' })
$parityFail = @($failNames | Where-Object { $_ -like 'contracts::*' })
$paritySuite = $suiteSummaries | Where-Object { $_.suite -eq 'tests/parity.rs' } | Select-Object -First 1
$ledgerSuite = $suiteSummaries | Where-Object { $_.suite -eq 'tests/ledger.rs' } | Select-Object -First 1
$results = [ordered]@{
    summaryCount    = $summaries.Count
    suiteLineCount  = $suites.Count
    passed          = $passedSum
    failed          = $failedSum
    ignored         = $ignoredSum
    total           = $passedSum + $failedSum + $ignoredSum
    namedPassLines  = $passNames.Count
    namedFailLines  = $failNames.Count
    parityPassLines = $parityPass.Count
    parityFailLines = $parityFail.Count
    parityTotal     = $parityPass.Count + $parityFail.Count
    paritySuite     = $paritySuite
    ledgerSuite     = $ledgerSuite
    failedNames     = $failNames
    summaries       = $summaries
    suiteSummaries  = $suiteSummaries
}
Write-Json 'rust-results.json' $results

function Compare-TestRun([string]$previousDir, [string]$outputName) {
    $prevLog = Join-Path $previousDir 'logs\rust-test.stdout.log'
    $prevPassNames = Get-TestNames $prevLog 'ok'
    $prevFailNames = Get-TestNames $prevLog 'FAILED'
    $currentPassSet = @{}; foreach ($n in $passNames) { $currentPassSet[$n] = $true }
    $missing = @($prevPassNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
    $prevFailedNowPass = @($prevFailNames | Where-Object { $currentPassSet.ContainsKey($_) })
    $prevFailedStillFail = @($prevFailNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
    $newPassNames = @($passNames | Where-Object { $prevPassNames -notcontains $_ })
    $newFailNames = @($failNames | Where-Object { $prevPassNames -notcontains $_ -and $prevFailNames -notcontains $_ })
    $comparison = [ordered]@{
        previousLog           = $prevLog
        previousPassed        = $prevPassNames.Count
        previousFailed        = $prevFailNames.Count
        currentPassedContains = $prevPassNames.Count - $missing.Count
        missingCount          = $missing.Count
        missing               = $missing
        prevFailedNowPass     = $prevFailedNowPass
        prevFailedStillFail   = $prevFailedStillFail
        newPassCount          = $newPassNames.Count
        newFailCount          = $newFailNames.Count
        newFails              = $newFailNames
    }
    Write-Json $outputName $comparison
    return $comparison
}

$vsPrevB33 = Compare-TestRun $prevB33Ev 'previous-b33-tests-results.json'
$vsPrevB32 = Compare-TestRun $prevB32Ev 'previous-b32-tests-results.json'
$vsPrevB34R0 = Compare-TestRun $prevB34R0Ev 'previous-b34-r0-tests-results.json'

$rows = Import-Csv -LiteralPath $contractsPath -Encoding utf8
$suppRows = Import-Csv -LiteralPath $supplementalPath -Encoding utf8
$prevRows = Import-Csv -LiteralPath $prevB33ContractsPath -Encoding utf8
$passSet = @{}; foreach ($n in $passNames) { $passSet[$n] = $true }
$failSet = @{}; foreach ($n in $failNames) { $failSet[$n] = $true }

function Resolve-Status([string]$testId) {
    if ($passSet.ContainsKey($testId)) { return @{ passed = $true; failed = $false } }
    if ($failSet.ContainsKey($testId)) { return @{ passed = $false; failed = $true } }
    if ($testId.StartsWith('ledger::')) {
        $stripped = $testId.Substring(8)
        if ($passSet.ContainsKey($stripped)) { return @{ passed = $true; failed = $false } }
        if ($failSet.ContainsKey($stripped)) { return @{ passed = $false; failed = $true } }
    }
    return @{ passed = $false; failed = $false }
}

$prevIdSet = @{}; foreach ($r in $prevRows) { $prevIdSet[$r.TestId] = $true }
$uniqueGroups = @($rows | Group-Object TestId | Sort-Object Name)
$uniqueContracts = @()
foreach ($g in $uniqueGroups) {
    $r = $g.Group[0]
    $st = Resolve-Status $r.TestId
    $uniqueContracts += [ordered]@{
        suite           = $r.Suite
        testId          = $r.TestId
        path            = $r.Path
        ea              = $r.EA
        reference       = $r.Literal
        boundary        = $r.Boundary
        status          = $r.Status
        associationRows = $g.Count
        inB33Contracts  = $prevIdSet.ContainsKey($r.TestId)
        passed          = $st.passed
        failed          = $st.failed
    }
}
$eaRows = @()
foreach ($r in $rows) {
    $st = Resolve-Status $r.TestId
    $eaRows += [ordered]@{ testId = $r.TestId; ea = $r.EA; passed = $st.passed; failed = $st.failed }
}
$contractIdSet = @{}; foreach ($r in $rows) { $contractIdSet[$r.TestId] = $true }
$suppUnique = @($suppRows | Group-Object TestId | Sort-Object Name)
$suppContracts = @()
foreach ($g in $suppUnique) {
    $r = $g.Group[0]
    $st = Resolve-Status $r.TestId
    $suppContracts += [ordered]@{
        source          = $r.Source
        testId          = $r.TestId
        location        = $r.Location
        associationRows = $g.Count
        inContracts     = $contractIdSet.ContainsKey($r.TestId)
        inB33Contracts  = $prevIdSet.ContainsKey($r.TestId)
        passed          = $st.passed
        failed          = $st.failed
    }
}
$b34Passed = @($uniqueContracts | Where-Object { $_.passed })
$b34Failed = @($uniqueContracts | Where-Object { $_.failed })
$b34Missing = @($uniqueContracts | Where-Object { -not $_.passed -and -not $_.failed })
$suppPassed = @($suppContracts | Where-Object { $_.passed })
$suppFailed = @($suppContracts | Where-Object { $_.failed })
$suppMissing = @($suppContracts | Where-Object { -not $_.passed -and -not $_.failed })
$suppOnly = @($suppContracts | Where-Object { -not $_.inContracts })
$b34Summary = [ordered]@{
    associationRowCount         = $eaRows.Count
    associationRowsPassed       = @($eaRows | Where-Object { $_.passed }).Count
    associationRowsFailed       = @($eaRows | Where-Object { $_.failed }).Count
    uniqueTotal                 = $uniqueContracts.Count
    passed                      = $b34Passed.Count
    failed                      = $b34Failed.Count
    missing                     = $b34Missing.Count
    failedIds                   = @($b34Failed | ForEach-Object { $_.testId })
    missingIds                  = @($b34Missing | ForEach-Object { $_.testId })
    passedIds                   = @($b34Passed | ForEach-Object { $_.testId })
    failedDetails               = $b34Failed
    missingDetails              = $b34Missing
    b33ContractOverlapCount     = @($uniqueContracts | Where-Object { $_.inB33Contracts }).Count
    b33ContractOverlapIds       = @($uniqueContracts | Where-Object { $_.inB33Contracts } | ForEach-Object { $_.testId })
    supplementalRowCount        = $suppRows.Count
    supplementalTotal           = $suppContracts.Count
    supplementalPassed          = $suppPassed.Count
    supplementalFailed          = $suppFailed.Count
    supplementalMissing         = $suppMissing.Count
    supplementalFailedIds       = @($suppFailed | ForEach-Object { $_.testId })
    supplementalMissingIds      = @($suppMissing | ForEach-Object { $_.testId })
    supplementalOnlyCount       = $suppOnly.Count
    supplementalOnlyIds         = @($suppOnly | ForEach-Object { $_.testId })
    supplementalDetails         = $suppContracts
    newEntryTotal               = $uniqueContracts.Count + $suppOnly.Count
    uniqueRows                  = $uniqueContracts
    eaRows                      = $eaRows
}
Write-Json 'b34-contracts-results.json' $b34Summary

$allLines = @()
$allLines += Get-AllLines $testLog
$allLines += Get-AllLines $testErr
$warningLines = @($allLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$errorLines = @($allLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
$panicLines = @($allLines | Where-Object { $_ -match 'panicked at' })
Write-Json 'rust-diagnostics.json' ([ordered]@{
    warningCount = $warningLines.Count
    errorCount   = $errorLines.Count
    panicCount   = $panicLines.Count
    warnings     = $warningLines
    errors       = $errorLines
    panics       = $panicLines
})

$buildOut = Join-Path $ev 'logs\rust-build.stdout.log'
$buildErr = Join-Path $ev 'logs\rust-build.stderr.log'
$buildLines = @()
$buildLines += Get-AllLines $buildOut
$buildLines += Get-AllLines $buildErr
$buildWarnings = @($buildLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$buildErrors = @($buildLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
Write-Json 'rust-build-diagnostics.json' ([ordered]@{
    warningCount = $buildWarnings.Count
    errorCount   = $buildErrors.Count
    warnings     = $buildWarnings
    errors       = $buildErrors
})

$beforeHashRows = Get-Content -LiteralPath (Join-Path $ev 'candidate-hashes-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$beforeMap = @{}; foreach ($r in $beforeHashRows) { $beforeMap[$r.path] = $r.sha256 }
$afterRows = @()
$changed = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo $r.path
    $fi = Get-Item -LiteralPath $src
    $hash = Get-Sha256 $src
    $afterRows += [ordered]@{ path = $r.path; exists = $true; declared = $r.declared; length = $fi.Length; sha256 = $hash }
    if (-not $beforeMap.ContainsKey($r.path) -or $beforeMap[$r.path] -ne $hash) {
        $changed += [ordered]@{ path = $r.path; before = $beforeMap[$r.path]; after = $hash }
    }
}
Write-Json 'candidate-hashes-after-gate.json' ([ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount    = $parsed.Count
    changedCount  = $changed.Count
    changed       = $changed
    files         = $afterRows
})

$runnerAfter = Get-RunnerNativeTree
$runnerMap = @{}; foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$missingRunner = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
foreach ($r in $parsed) {
    if (-not $runnerMap.ContainsKey($r.path)) { continue }
    $src = Join-Path $repo $r.path
    $srcHash = Get-Sha256 $src
    if ($runnerMap[$r.path].sha256 -ne $srcHash) {
        $hashMismatches += [ordered]@{ path = $r.path; source = $srcHash; runner = $runnerMap[$r.path].sha256 }
    }
}
$verifyAfter = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfter.Count
    missingCount      = $missingRunner.Count
    missing           = $missingRunner
    extraCount        = $extras.Count
    extras            = $extras
    hashMismatchCount = $hashMismatches.Count
    hashMismatches    = $hashMismatches
}
Write-Json 'sync-verification-after.json' $verifyAfter

$readonlyAfter = Get-ReadonlyInputs $readonlyPath
$readonlyBeforeJson = Get-Content -LiteralPath (Join-Path $ev 'readonly-inputs-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$readonlyBeforeMap = @{}; foreach ($f in $readonlyBeforeJson.files) { $readonlyBeforeMap[$f.path] = $f }
$readonlyChanged = @()
foreach ($f in $readonlyAfter) {
    if (-not $readonlyBeforeMap.ContainsKey($f.path) -or $readonlyBeforeMap[$f.path].runnerHash -ne $f.runnerHash -or $readonlyBeforeMap[$f.path].repoHash -ne $f.repoHash) {
        $readonlyChanged += [ordered]@{ path = $f.path; before = $readonlyBeforeMap[$f.path]; after = $f }
    }
}
$readonlyAfterSummary = [ordered]@{
    capturedAtUtc  = (Get-Date).ToUniversalTime().ToString('o')
    manifest       = $readonlyPath
    count          = $readonlyAfter.Count
    runnerMissing  = @($readonlyAfter | Where-Object { -not $_.runnerExists }).Count
    runnerMismatch = @($readonlyAfter | Where-Object { -not $_.runnerMatchesExpected }).Count
    repoMissing    = @($readonlyAfter | Where-Object { -not $_.repoExists }).Count
    repoMismatch   = @($readonlyAfter | Where-Object { -not $_.repoMatchesExpected }).Count
    runnerRepoDiff = @($readonlyAfter | Where-Object { -not $_.runnerMatchesRepo }).Count
    changedCount   = $readonlyChanged.Count
    changed        = $readonlyChanged
    files          = $readonlyAfter
}
Write-Json 'readonly-inputs-after.json' $readonlyAfterSummary

$cacheBefore = Get-Content -LiteralPath (Join-Path $ev 'cache-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
$cacheComparison = [ordered]@{
    targetFilesBefore      = [int64]$cacheBefore.target.files
    targetFilesAfter       = [int64]$cacheAfter.target.files
    targetFilesUnchanged   = ([int64]$cacheBefore.target.files -eq [int64]$cacheAfter.target.files)
    targetBytesBefore      = [int64]$cacheBefore.target.bytes
    targetBytesAfter       = [int64]$cacheAfter.target.bytes
    targetBytesUnchanged   = ([int64]$cacheBefore.target.bytes -eq [int64]$cacheAfter.target.bytes)
    parityTargetBefore     = $cacheBefore.parityTarget
    parityTargetAfter      = $cacheAfter.parityTarget
    parityTargetFilesDelta = [int64]$cacheAfter.parityTarget.files - [int64]$cacheBefore.parityTarget.files
    parityTargetBytesDelta = [int64]$cacheAfter.parityTarget.bytes - [int64]$cacheBefore.parityTarget.bytes
}
Write-Json 'cache-after.json' $cacheAfter
Write-Json 'cache-comparison.json' $cacheComparison

$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{ exists = $true; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o'); sha256 = Get-Sha256 $dbPath }
} else { [ordered]@{ exists = $false } }
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$gitStatus = @(& git -C $repo status --short --branch)
$binaries = Get-Content -LiteralPath (Join-Path $ev 'binaries.json') -Raw -Encoding utf8 | ConvertFrom-Json
$poststate = [ordered]@{
    capturedAtUtc               = (Get-Date).ToUniversalTime().ToString('o')
    cwd                         = $repo
    runner                      = $runner
    scope                       = $scopePath
    scopeCount                  = $parsed.Count
    scopeSha256                 = $scopeSha256
    gitStatusShort              = $gitStatus
    productionDb                = $dbInfo
    port3001Listeners           = $listeners
    candidateChangedSinceBefore = $changed
    syncVerification            = [ordered]@{
        missing         = $verifyAfter.missingCount
        extras          = $verifyAfter.extraCount
        hashMismatches  = $verifyAfter.hashMismatchCount
        runnerFileCount = $verifyAfter.runnerFileCount
    }
    readonlyInputs              = [ordered]@{
        count          = $readonlyAfterSummary.count
        runnerMissing  = $readonlyAfterSummary.runnerMissing
        runnerMismatch = $readonlyAfterSummary.runnerMismatch
        repoMissing    = $readonlyAfterSummary.repoMissing
        repoMismatch   = $readonlyAfterSummary.repoMismatch
        runnerRepoDiff = $readonlyAfterSummary.runnerRepoDiff
        changedCount   = $readonlyAfterSummary.changedCount
    }
    caches                      = $cacheComparison
    binaries                    = $binaries
}
Write-Json 'poststate.json' $poststate

$pre = Get-Content -LiteralPath (Join-Path $ev 'prestate.json') -Raw -Encoding utf8 | ConvertFrom-Json
$diff = @(Compare-Object @($pre.gitStatusShort) @($poststate.gitStatusShort))
$gitComparison = [ordered]@{
    beforeLineCount = @($pre.gitStatusShort).Count
    afterLineCount  = @($poststate.gitStatusShort).Count
    diffCount       = $diff.Count
    differences     = @($diff | ForEach-Object { [ordered]@{ side = $_.SideIndicator; line = $_.InputObject } })
}
Write-Json 'git-status-comparison.json' $gitComparison

Write-Output ('results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} namedPass={6} namedFail={7} parityPass={8} parityFail={9} parityTotal={10}' -f $results.summaryCount,$results.suiteLineCount,$results.passed,$results.failed,$results.ignored,$results.total,$results.namedPassLines,$results.namedFailLines,$results.parityPassLines,$results.parityFailLines,$results.parityTotal)
Write-Output ('suites: parity={0}/{1} ledger={2}/{3}' -f $paritySuite.passed,($paritySuite.passed+$paritySuite.failed),$ledgerSuite.passed,($ledgerSuite.passed+$ledgerSuite.failed))
Write-Output ('vsPrevB33: prev={0} prevFailed={1} contains={2} missing={3} prevFailedNowPass={4} prevFailedStillFail={5} newPass={6} newFail={7}' -f $vsPrevB33.previousPassed,$vsPrevB33.previousFailed,$vsPrevB33.currentPassedContains,$vsPrevB33.missingCount,$vsPrevB33.prevFailedNowPass.Count,$vsPrevB33.prevFailedStillFail.Count,$vsPrevB33.newPassCount,$vsPrevB33.newFailCount)
Write-Output ('vsPrevB32: prev={0} prevFailed={1} contains={2} missing={3} newPass={4} newFail={5}' -f $vsPrevB32.previousPassed,$vsPrevB32.previousFailed,$vsPrevB32.currentPassedContains,$vsPrevB32.missingCount,$vsPrevB32.newPassCount,$vsPrevB32.newFailCount)
Write-Output ('vsPrevB34R0: prev={0} prevFailed={1} contains={2} missing={3} prevFailedNowPass={4} prevFailedStillFail={5} newPass={6} newFail={7}' -f $vsPrevB34R0.previousPassed,$vsPrevB34R0.previousFailed,$vsPrevB34R0.currentPassedContains,$vsPrevB34R0.missingCount,$vsPrevB34R0.prevFailedNowPass.Count,$vsPrevB34R0.prevFailedStillFail.Count,$vsPrevB34R0.newPassCount,$vsPrevB34R0.newFailCount)
Write-Output ('b34: unique={0} passed={1} failed={2} missing={3} eaRows={4} eaPassed={5} eaFailed={6} suppUnique={7}/{8} suppFailed={9} suppMissing={10} suppOnly={11} newTotal={12} b33Overlap={13}' -f $b34Summary.uniqueTotal,$b34Summary.passed,$b34Summary.failed,$b34Summary.missing,$b34Summary.associationRowCount,$b34Summary.associationRowsPassed,$b34Summary.associationRowsFailed,$b34Summary.supplementalPassed,$b34Summary.supplementalTotal,$b34Summary.supplementalFailed,$b34Summary.supplementalMissing,$b34Summary.supplementalOnlyCount,$b34Summary.newEntryTotal,$b34Summary.b33ContractOverlapCount)
Write-Output ('diagnostics: warnings={0} errors={1} panics={2}' -f $warningLines.Count,$errorLines.Count,$panicLines.Count)
Write-Output ('buildDiagnostics: warnings={0} errors={1}' -f $buildWarnings.Count,$buildErrors.Count)
Write-Output ('candidateChanged={0} runner={1} missing={2} extras={3} mismatches={4}' -f $changed.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount)
Write-Output ('readonly: count={0} runnerMissing={1} runnerMismatch={2} repoMissing={3} repoMismatch={4} runnerRepoDiff={5} changed={6}' -f $readonlyAfterSummary.count,$readonlyAfterSummary.runnerMissing,$readonlyAfterSummary.runnerMismatch,$readonlyAfterSummary.repoMissing,$readonlyAfterSummary.repoMismatch,$readonlyAfterSummary.runnerRepoDiff,$readonlyAfterSummary.changedCount)
Write-Output ('cache target unchanged={0}/{1}; parityTarget delta files={2} bytes={3}' -f $cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Output ('gitStatus diff={0} before={1} after={2}' -f $gitComparison.diffCount,$gitComparison.beforeLineCount,$gitComparison.afterLineCount)
Write-Output ('poststate db: exists={0} length={1} sha256={2}' -f $dbInfo.exists,$dbInfo.length,$dbInfo.sha256)
Write-Output ('poststate port3001 listeners: {0}' -f $listeners.Count)
