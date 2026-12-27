$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b35-20261228'
$prevB34Ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b34-r1-20261228'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b35.txt'
$readonlyPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b35\readonly-inputs.txt'
$contractsPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b35\contracts.csv'
$supplementalPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b35\supplemental.csv'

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

function Get-CandidateHashes($scope) {
    $rows = @()
    foreach ($r in $scope) {
        $src = Join-Path $repo $r.path
        if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
            $rows += [ordered]@{ path = $r.path; exists = $false; declared = $r.declared }
            continue
        }
        $fi = Get-Item -LiteralPath $src
        $rows += [ordered]@{ path = $r.path; exists = $true; declared = $r.declared; length = $fi.Length; sha256 = Get-Sha256 $src }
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

function Get-TestNames([string]$logPath, [string]$status) {
    $pattern = '^test (.+) \.\.\. ' + $status + '$'
    return @(Get-Content -LiteralPath $logPath -Encoding utf8 | ForEach-Object {
        if ($_ -match $pattern) { $Matches[1] }
    })
}

function Get-AllLines([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) { return @() }
    return @(Get-Content -LiteralPath $path -Encoding utf8)
}

$parsed = Parse-Scope $scopePath
$scopeSha256 = Get-Sha256 $scopePath
$pre = Get-Content -LiteralPath (Join-Path $ev 'prestate.json') -Raw -Encoding utf8 | ConvertFrom-Json

$runnerAfter = Get-RunnerNativeTree
$runnerMap = @{}; foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$hashMismatches = @()
$sizeOver = @()
$declaredMismatches = @()
$sizeRows = @()
foreach ($r in $parsed) {
    $dst = Join-Path $runner $r.path
    $length = if (Test-Path -LiteralPath $dst -PathType Leaf) { (Get-Item -LiteralPath $dst).Length } else { -1 }
    $exempt = ($r.path -eq 'native/Cargo.lock')
    $ok = $exempt -or ($length -ge 0 -and $length -le 20000)
    $sizeRow = [ordered]@{ path = $r.path; length = $length; declared = $r.declared; exempt = $exempt; ok = $ok; declaredMatches = ($length -eq $r.declared) }
    $sizeRows += $sizeRow
    if (-not $ok) { $sizeOver += $sizeRow }
    if ($length -ne $r.declared) { $declaredMismatches += $sizeRow }
    if ($runnerMap.ContainsKey($r.path)) {
        $src = Join-Path $repo $r.path
        if (Test-Path -LiteralPath $src -PathType Leaf) {
            $srcHash = Get-Sha256 $src
            if ($runnerMap[$r.path].sha256 -ne $srcHash) {
                $hashMismatches += [ordered]@{ path = $r.path; source = $srcHash; runner = $runnerMap[$r.path].sha256 }
            }
        }
    }
}
$verifyAfter = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfter.Count
    missingCount      = $missing.Count
    missing           = $missing
    extraCount        = $extras.Count
    extras            = $extras
    hashMismatchCount = $hashMismatches.Count
    hashMismatches    = $hashMismatches
    sizeLimitBytes    = 20000
    sizeNonExemptCount = @($sizeRows | Where-Object { -not $_.exempt }).Count
    sizeOverLimitCount = $sizeOver.Count
    sizeDeclaredMismatchCount = $declaredMismatches.Count
}
Write-Json 'sync-verification-after.json' $verifyAfter

$candidateAfter = Get-CandidateHashes $parsed
Write-Json 'candidate-hashes-after-gate.json' $candidateAfter
$candidateBefore = Get-Content -LiteralPath (Join-Path $ev 'candidate-hashes-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$beforeCandMap = @{}; foreach ($r in $candidateBefore) { $beforeCandMap[$r.path] = $r }
$changedCandidates = @()
foreach ($r in $candidateAfter) {
    if (-not $beforeCandMap.ContainsKey($r.path)) { $changedCandidates += $r.path; continue }
    $b = $beforeCandMap[$r.path]
    if ($b.exists -ne $r.exists -or $b.length -ne $r.length -or $b.sha256 -ne $r.sha256) { $changedCandidates += $r.path }
}
Write-Json 'candidate-hashes-comparison.json' ([ordered]@{
    beforeCount = @($candidateBefore).Count
    afterCount = @($candidateAfter).Count
    changedCount = $changedCandidates.Count
    changed = $changedCandidates
})

$readonlyAfter = Get-ReadonlyInputs $readonlyPath
$readonlyBefore = Get-Content -LiteralPath (Join-Path $ev 'readonly-inputs-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$beforeReadonlyMap = @{}; foreach ($f in $readonlyBefore.files) { $beforeReadonlyMap[$f.path] = $f }
$readonlyChanged = @()
foreach ($f in $readonlyAfter) {
    if (-not $beforeReadonlyMap.ContainsKey($f.path)) { $readonlyChanged += $f.path; continue }
    $b = $beforeReadonlyMap[$f.path]
    if ($b.runnerHash -ne $f.runnerHash -or $b.repoHash -ne $f.repoHash) { $readonlyChanged += $f.path }
}
$readonlyAfterSummary = [ordered]@{
    capturedAtUtc       = (Get-Date).ToUniversalTime().ToString('o')
    manifest            = $readonlyPath
    count               = $readonlyAfter.Count
    runnerMissing       = @($readonlyAfter | Where-Object { -not $_.runnerExists }).Count
    runnerMismatch      = @($readonlyAfter | Where-Object { -not $_.runnerMatchesExpected }).Count
    repoMissing         = @($readonlyAfter | Where-Object { -not $_.repoExists }).Count
    repoMismatch        = @($readonlyAfter | Where-Object { -not $_.repoMatchesExpected }).Count
    runnerRepoDiff      = @($readonlyAfter | Where-Object { -not $_.runnerMatchesRepo }).Count
    changedCount        = $readonlyChanged.Count
    changed             = $readonlyChanged
    files               = $readonlyAfter
}
Write-Json 'readonly-inputs-after.json' $readonlyAfterSummary

$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{ exists = $true; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o'); sha256 = Get-Sha256 $dbPath }
} else { [ordered]@{ exists = $false } }
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$gitStatus = @(& git -C $repo status --short --branch)
$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-after.json' $cacheAfter
$cacheBefore = Get-Content -LiteralPath (Join-Path $ev 'cache-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$cacheComparison = [ordered]@{
    targetFilesBefore = $cacheBefore.target.files
    targetFilesAfter = $cacheAfter.target.files
    targetBytesBefore = $cacheBefore.target.bytes
    targetBytesAfter = $cacheAfter.target.bytes
    targetFilesUnchanged = ($cacheBefore.target.files -eq $cacheAfter.target.files)
    targetBytesUnchanged = ($cacheBefore.target.bytes -eq $cacheAfter.target.bytes)
    parityTargetFilesBefore = $cacheBefore.parityTarget.files
    parityTargetFilesAfter = $cacheAfter.parityTarget.files
    parityTargetFilesDelta = $cacheAfter.parityTarget.files - $cacheBefore.parityTarget.files
    parityTargetBytesBefore = $cacheBefore.parityTarget.bytes
    parityTargetBytesAfter = $cacheAfter.parityTarget.bytes
    parityTargetBytesDelta = $cacheAfter.parityTarget.bytes - $cacheBefore.parityTarget.bytes
}
Write-Json 'cache-comparison.json' $cacheComparison

$testOut = Join-Path $ev 'logs\rust-test.stdout.log'
$testErr = Join-Path $ev 'logs\rust-test.stderr.log'
$summaries = @()
$passedSum = 0; $failedSum = 0; $ignoredSum = 0; $measuredSum = 0
foreach ($l in Get-Content -LiteralPath $testOut -Encoding utf8) {
    if ($l -match '^test result: (\w+)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out; finished in ([\d.]+)s') {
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
        $passedSum += $s.passed
        $failedSum += $s.failed
        $ignoredSum += $s.ignored
        $measuredSum += $s.measured
    }
}

$suites = @()
foreach ($l in Get-Content -LiteralPath $testErr -Encoding utf8) {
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

$passNames = Get-TestNames $testOut 'ok'
$failNames = Get-TestNames $testOut 'FAILED'
$ignoredNames = Get-TestNames $testOut 'ignored'
$parityPass = @($passNames | Where-Object { $_ -like 'contracts::*' })
$parityFail = @($failNames | Where-Object { $_ -like 'contracts::*' })
$paritySuite = $suiteSummaries | Where-Object { $_.suite -eq 'tests/parity.rs' } | Select-Object -First 1
$ledgerSuite = $suiteSummaries | Where-Object { $_.suite -eq 'tests/ledger.rs' } | Select-Object -First 1
$otherPassed = $passedSum - $(if ($null -ne $paritySuite) { $paritySuite.passed } else { 0 }) - $(if ($null -ne $ledgerSuite) { $ledgerSuite.passed } else { 0 })
$testMeta = Get-Content -LiteralPath (Join-Path $ev 'rust-test.json') -Raw -Encoding utf8 | ConvertFrom-Json
$results = [ordered]@{
    exitCode         = $testMeta.exitCode
    durationMs       = $testMeta.durationMs
    summaryCount     = $summaries.Count
    suiteLineCount   = $suites.Count
    passed           = $passedSum
    failed           = $failedSum
    ignored          = $ignoredSum
    measured         = $measuredSum
    total            = $passedSum + $failedSum + $ignoredSum
    namedPassLines   = $passNames.Count
    namedFailLines   = $failNames.Count
    namedIgnoredLines = $ignoredNames.Count
    parityPassLines  = $parityPass.Count
    parityFailLines  = $parityFail.Count
    parityTotal      = $parityPass.Count + $parityFail.Count
    paritySuite      = $paritySuite
    ledgerSuite      = $ledgerSuite
    otherPassed      = $otherPassed
    failedNames      = $failNames
    ignoredNames     = $ignoredNames
    summaries        = $summaries
    suiteSummaries   = $suiteSummaries
}
Write-Json 'rust-results.json' $results

$prevLog = Join-Path $prevB34Ev 'logs\rust-test.stdout.log'
$prevPassNames = Get-TestNames $prevLog 'ok'
$prevFailNames = Get-TestNames $prevLog 'FAILED'
$currentPassSet = @{}; foreach ($n in $passNames) { $currentPassSet[$n] = $true }
$prevPassSet = @{}; foreach ($n in $prevPassNames) { $prevPassSet[$n] = $true }
$missingPrev = @($prevPassNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
$prevFailedNowPass = @($prevFailNames | Where-Object { $currentPassSet.ContainsKey($_) })
$prevFailedStillFail = @($prevFailNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
$newPassNames = @($passNames | Where-Object { -not $prevPassSet.ContainsKey($_) })
$newFailNames = @($failNames | Where-Object { -not $prevPassSet.ContainsKey($_) -and $prevFailNames -notcontains $_ })
$vsPrevB34 = [ordered]@{
    previousLog           = $prevLog
    previousPassed        = $prevPassNames.Count
    previousFailed        = $prevFailNames.Count
    currentPassedContains = $prevPassNames.Count - $missingPrev.Count
    missingCount          = $missingPrev.Count
    missing               = $missingPrev
    prevFailedNowPass     = $prevFailedNowPass
    prevFailedStillFail   = $prevFailedStillFail
    newPassCount          = $newPassNames.Count
    newFailCount          = $newFailNames.Count
    newFails              = $newFailNames
}
Write-Json 'previous-b34-tests-results.json' $vsPrevB34

$rows = Import-Csv -LiteralPath $contractsPath -Encoding utf8
$suppRows = Import-Csv -LiteralPath $supplementalPath -Encoding utf8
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
$uniqueGroups = @($rows | Group-Object TestId | Sort-Object Name)
$uniqueContracts = @()
foreach ($g in $uniqueGroups) {
    $r = $g.Group[0]
    $st = Resolve-Status $r.TestId
    $uniqueContracts += [ordered]@{
        suite = $r.Suite; testId = $r.TestId; path = $r.Path; ea = $r.EA; reference = $r.Literal; boundary = $r.Boundary; status = $r.Status
        associationRows = $g.Count; passed = $st.passed; failed = $st.failed
    }
}
$eaRows = @()
foreach ($r in $rows) {
    $st = Resolve-Status $r.TestId
    $eaRows += [ordered]@{ testId = $r.TestId; ea = $r.EA; passed = $st.passed; failed = $st.failed }
}
$suppUnique = @($suppRows | Group-Object TestId | Sort-Object Name)
$suppContracts = @()
foreach ($g in $suppUnique) {
    $r = $g.Group[0]
    $st = Resolve-Status $r.TestId
    $suppContracts += [ordered]@{ source = $r.Source; testId = $r.TestId; location = $r.Location; associationRows = $g.Count; passed = $st.passed; failed = $st.failed }
}
$contractPassed = @($uniqueContracts | Where-Object { $_.passed })
$contractFailed = @($uniqueContracts | Where-Object { $_.failed })
$contractMissing = @($uniqueContracts | Where-Object { -not $_.passed -and -not $_.failed })
$suppPassed = @($suppContracts | Where-Object { $_.passed })
$suppFailed = @($suppContracts | Where-Object { $_.failed })
$suppMissing = @($suppContracts | Where-Object { -not $_.passed -and -not $_.failed })
$b35Summary = [ordered]@{
    associationRowCount     = $eaRows.Count
    associationRowsPassed   = @($eaRows | Where-Object { $_.passed }).Count
    associationRowsFailed   = @($eaRows | Where-Object { $_.failed }).Count
    uniqueTotal             = $uniqueContracts.Count
    passed                  = $contractPassed.Count
    failed                  = $contractFailed.Count
    missing                 = $contractMissing.Count
    failedIds               = @($contractFailed | ForEach-Object { $_.testId })
    missingIds              = @($contractMissing | ForEach-Object { $_.testId })
    supplementalRowCount    = $suppRows.Count
    supplementalTotal       = $suppContracts.Count
    supplementalPassed      = $suppPassed.Count
    supplementalFailed      = $suppFailed.Count
    supplementalMissing     = $suppMissing.Count
    supplementalFailedIds   = @($suppFailed | ForEach-Object { $_.testId })
    supplementalMissingIds  = @($suppMissing | ForEach-Object { $_.testId })
    newEntryTotal           = $uniqueContracts.Count + $suppContracts.Count
    uniqueRows              = $uniqueContracts
    supplementalDetails     = $suppContracts
    eaRows                  = $eaRows
}
Write-Json 'b35-contracts-results.json' $b35Summary

$allLines = @(); $allLines += Get-AllLines $testOut; $allLines += Get-AllLines $testErr
$warningLines = @($allLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$errorLines = @($allLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
$panicLines = @($allLines | Where-Object { $_ -match 'panicked at' })
Write-Json 'rust-diagnostics.json' ([ordered]@{ warningCount = $warningLines.Count; errorCount = $errorLines.Count; panicCount = $panicLines.Count; warnings = $warningLines; errors = $errorLines; panics = $panicLines })

$buildOut = Join-Path $ev 'logs\rust-build.stdout.log'
$buildErr = Join-Path $ev 'logs\rust-build.stderr.log'
$buildLines = @(); $buildLines += Get-AllLines $buildOut; $buildLines += Get-AllLines $buildErr
$buildWarnings = @($buildLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$buildErrors = @($buildLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
Write-Json 'rust-build-diagnostics.json' ([ordered]@{ warningCount = $buildWarnings.Count; errorCount = $buildErrors.Count; warnings = $buildWarnings; errors = $buildErrors })

$buildMeta = Get-Content -LiteralPath (Join-Path $ev 'rust-build.json') -Raw -Encoding utf8 | ConvertFrom-Json
$binaries = Get-Content -LiteralPath (Join-Path $ev 'binaries.json') -Raw -Encoding utf8 | ConvertFrom-Json
$l0InitialMeta = Get-Content -LiteralPath (Join-Path $ev 'native-l0-initial.json') -Raw -Encoding utf8 | ConvertFrom-Json
$l0FinalMeta = Get-Content -LiteralPath (Join-Path $ev 'native-l0-final.json') -Raw -Encoding utf8 | ConvertFrom-Json

$poststate = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    runner            = $runner
    scopePath         = $scopePath
    scopeSha256       = $scopeSha256
    gitStatusShort    = $gitStatus
    productionDb      = $dbInfo
    productionDbUnchanged = ($pre.productionDb.exists -eq $dbInfo.exists -and $pre.productionDb.length -eq $dbInfo.length -and $pre.productionDb.sha256 -eq $dbInfo.sha256)
    port3001Listeners = $listeners
    port3001CountBefore = @($pre.port3001Listeners).Count
    port3001CountAfter = $listeners.Count
    caches            = $cacheAfter
    cacheComparison   = $cacheComparison
    runnerVerification = $verifyAfter
    readonlyInputs    = $readonlyAfterSummary
    candidateComparison = [ordered]@{ beforeCount = @($candidateBefore).Count; afterCount = @($candidateAfter).Count; changedCount = $changedCandidates.Count; changed = $changedCandidates }
    nativeL0          = [ordered]@{
        initial = [ordered]@{ exitCode = $l0InitialMeta.exitCode; okLineCount = $l0InitialMeta.okLineCount; nonOkLineCount = $l0InitialMeta.nonOkLineCount; durationMs = $l0InitialMeta.durationMs }
        final = [ordered]@{ exitCode = $l0FinalMeta.exitCode; okLineCount = $l0FinalMeta.okLineCount; nonOkLineCount = $l0FinalMeta.nonOkLineCount; durationMs = $l0FinalMeta.durationMs }
    }
    build             = [ordered]@{ exitCode = $buildMeta.exitCode; durationMs = $buildMeta.durationMs; cargoVersion = $buildMeta.cargoVersion; rustcVersion = $buildMeta.rustcVersion; warningCount = $buildWarnings.Count; errorCount = $buildErrors.Count }
    test              = [ordered]@{ exitCode = $results.exitCode; durationMs = $results.durationMs; passed = $results.passed; failed = $results.failed; ignored = $results.ignored; total = $results.total; parity = $results.paritySuite; ledger = $results.ledgerSuite; otherPassed = $results.otherPassed }
    binaries          = $binaries
}
Write-Json 'poststate.json' $poststate

$diff = @(Compare-Object @($pre.gitStatusShort) @($gitStatus))
Write-Json 'git-status-comparison.json' ([ordered]@{
    beforeLineCount = @($pre.gitStatusShort).Count
    afterLineCount  = @($gitStatus).Count
    diffCount       = $diff.Count
    differences     = @($diff | ForEach-Object { [ordered]@{ side = $_.SideIndicator; line = $_.InputObject } })
})

Write-Output ('results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} namedPass={6} namedFail={7} parityPass={8} parityFail={9} parityTotal={10} other={11}' -f $results.summaryCount,$results.suiteLineCount,$results.passed,$results.failed,$results.ignored,$results.total,$results.namedPassLines,$results.namedFailLines,$results.parityPassLines,$results.parityFailLines,$results.parityTotal,$results.otherPassed)
Write-Output ('suites: parity={0}/{1} ledger={2}/{3}' -f $paritySuite.passed,($paritySuite.passed+$paritySuite.failed),$ledgerSuite.passed,($ledgerSuite.passed+$ledgerSuite.failed))
Write-Output ('vsPrevB34: prev={0} prevFailed={1} contains={2} missing={3} prevFailedNowPass={4} prevFailedStillFail={5} newPass={6} newFail={7}' -f $vsPrevB34.previousPassed,$vsPrevB34.previousFailed,$vsPrevB34.currentPassedContains,$vsPrevB34.missingCount,$vsPrevB34.prevFailedNowPass.Count,$vsPrevB34.prevFailedStillFail.Count,$vsPrevB34.newPassCount,$vsPrevB34.newFailCount)
Write-Output ('b35: unique={0} passed={1} failed={2} missing={3} eaRows={4} eaPassed={5} eaFailed={6} suppUnique={7}/{8} suppFailed={9} suppMissing={10} newTotal={11}' -f $b35Summary.uniqueTotal,$b35Summary.passed,$b35Summary.failed,$b35Summary.missing,$b35Summary.associationRowCount,$b35Summary.associationRowsPassed,$b35Summary.associationRowsFailed,$b35Summary.supplementalPassed,$b35Summary.supplementalTotal,$b35Summary.supplementalFailed,$b35Summary.supplementalMissing,$b35Summary.newEntryTotal)
Write-Output ('diagnostics: warnings={0} errors={1} panics={2}; buildWarnings={3} buildErrors={4}' -f $warningLines.Count,$errorLines.Count,$panicLines.Count,$buildWarnings.Count,$buildErrors.Count)
Write-Output ('candidateChanged={0} runner={1} missing={2} extras={3} mismatches={4} sizeOver={5} declaredMismatch={6}' -f $changedCandidates.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount,$verifyAfter.sizeOverLimitCount,$verifyAfter.sizeDeclaredMismatchCount)
Write-Output ('readonly: count={0} runnerMissing={1} runnerMismatch={2} repoMissing={3} repoMismatch={4} runnerRepoDiff={5} changed={6}' -f $readonlyAfterSummary.count,$readonlyAfterSummary.runnerMissing,$readonlyAfterSummary.runnerMismatch,$readonlyAfterSummary.repoMissing,$readonlyAfterSummary.repoMismatch,$readonlyAfterSummary.runnerRepoDiff,$readonlyAfterSummary.changedCount)
Write-Output ('cache: target unchanged files={0} bytes={1}; parityTarget delta files={2} bytes={3}' -f $cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Output ('gitStatus diff={0} before={1} after={2}; dbUnchanged={3}; portBefore={4} portAfter={5}' -f $diff.Count,@($pre.gitStatusShort).Count,@($gitStatus).Count,$poststate.productionDbUnchanged,$poststate.port3001CountBefore,$poststate.port3001CountAfter)
