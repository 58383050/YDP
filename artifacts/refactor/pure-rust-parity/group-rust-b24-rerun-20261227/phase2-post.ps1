$ErrorActionPreference = 'Stop'

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b24-rerun-20261227'
$prevEv = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b23-rerun-20261227'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b24.txt'

function Get-Sha256([string]$p) {
    (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output "wrote $path"
}

function Parse-Scope([string]$path) {
    $rows = @(Get-Content -Encoding utf8 -LiteralPath $path | Where-Object { $_.Trim() -ne '' })
    $parsed = @()
    foreach ($row in $rows) {
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.LastIndexOf(' ')
        $parsed += [pscustomobject]@{ path = $clean.Substring(0, $idx).Trim(); declared = [int64]$clean.Substring($idx + 1).Trim() }
    }
    return $parsed
}

function Get-NativeTree([string]$root) {
    $items = Get-ChildItem -LiteralPath $root -Recurse -File | ForEach-Object {
        [pscustomobject]@{
            path   = $_.FullName.Substring($runner.Length + 1).Replace('\', '/')
            length = $_.Length
            sha256 = Get-Sha256 $_.FullName
        }
    }
    return @($items | Sort-Object path)
}

function Get-TreeSnapshot([string]$root) {
    if (-not (Test-Path -LiteralPath $root)) { return [ordered]@{ path = $root; exists = $false; files = 0; bytes = 0 } }
    $items = @(Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue)
    $bytes = ($items | Measure-Object -Property Length -Sum).Sum
    if ($null -eq $bytes) { $bytes = 0 }
    [ordered]@{ path = $root; exists = $true; files = $items.Count; bytes = [int64]$bytes }
}

function Get-TestNames([string]$logPath, [string]$status) {
    $pattern = '^test (.+) \.\.\. ' + $status + '$'
    @(Get-Content -LiteralPath $logPath -Encoding utf8 | ForEach-Object {
        if ($_ -match $pattern) { $Matches[1] }
    })
}

$parsed = Parse-Scope $scopePath
$scopeSha256 = Get-Sha256 $scopePath

# --- 1. rust results ---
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
    failedNames     = $failNames
    summaries       = $summaries
    suiteSummaries  = $suiteSummaries
}
Write-Json 'rust-results.json' $results

# --- 2. previous (B23) test results ---
$prevLog = Join-Path $prevEv 'logs\rust-test.stdout.log'
$prevPassNames = Get-TestNames $prevLog 'ok'
$prevFailNames = Get-TestNames $prevLog 'FAILED'
$currentPassSet = @{}; foreach ($n in $passNames) { $currentPassSet[$n] = $true }
$currentFailSet = @{}; foreach ($n in $failNames) { $currentFailSet[$n] = $true }
$missing = @($prevPassNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
$prevFailedNowPass = @($prevFailNames | Where-Object { $currentPassSet.ContainsKey($_) })
$prevFailedStillFail = @($prevFailNames | Where-Object { -not $currentPassSet.ContainsKey($_) })
$newPassNames = @($passNames | Where-Object { $prevPassNames -notcontains $_ })
$newFailNames = @($failNames | Where-Object { $prevPassNames -notcontains $_ -and $prevFailNames -notcontains $_ })
$previous = [ordered]@{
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
Write-Json 'previous-tests-results.json' $previous

# --- 3. B24 contracts ---
$contractsPath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\astra-b24\contracts.csv'
$rows = Import-Csv -LiteralPath $contractsPath -Encoding utf8
$passSet = @{}; foreach ($n in $passNames) { $passSet[$n] = $true }
$failSet = @{}; foreach ($n in $failNames) { $failSet[$n] = $true }
$uniqueGroups = @($rows | Group-Object TestId | Sort-Object Name)
$uniqueContracts = @()
foreach ($g in $uniqueGroups) {
    $r = $g.Group[0]
    $uniqueContracts += [ordered]@{
        suite     = $r.Suite
        testId    = $r.TestId
        path      = $r.Path
        ea        = $r.EA
        reference = $r.Reference
        boundary  = $r.Boundary
        status    = $r.Status
        associationRows = $g.Count
        passed    = $passSet.ContainsKey($r.TestId)
        failed    = $failSet.ContainsKey($r.TestId)
    }
}
$eaRows = @()
foreach ($r in $rows) {
    $eaRows += [ordered]@{
        testId = $r.TestId
        ea     = $r.EA
        passed = $passSet.ContainsKey($r.TestId)
        failed = $failSet.ContainsKey($r.TestId)
    }
}
$b23Passed = @($uniqueContracts | Where-Object { $_.passed })
$b23Failed = @($uniqueContracts | Where-Object { $_.failed })
$b23Missing = @($uniqueContracts | Where-Object { -not $_.passed -and -not $_.failed })
$b23Summary = [ordered]@{
    associationRowCount = $eaRows.Count
    associationRowsPassed = @($eaRows | Where-Object { $_.passed }).Count
    associationRowsFailed = @($eaRows | Where-Object { $_.failed }).Count
    uniqueTotal   = $uniqueContracts.Count
    passed        = $b23Passed.Count
    failed        = $b23Failed.Count
    missing       = $b23Missing.Count
    failedIds     = @($b23Failed | ForEach-Object { $_.testId })
    missingIds    = @($b23Missing | ForEach-Object { $_.testId })
    passedIds     = @($b23Passed | ForEach-Object { $_.testId })
    failedDetails = $b23Failed
    missingDetails = $b23Missing
    uniqueRows    = $uniqueContracts
    eaRows        = $eaRows
}
Write-Json 'b24-contracts-results.json' $b23Summary

# --- 4. diagnostics ---
$allLines = @()
$allLines += (Get-Content -LiteralPath $testLog -Raw -Encoding utf8) -split "`r?`n"
$allLines += (Get-Content -LiteralPath $testErr -Raw -Encoding utf8) -split "`r?`n"
$warningLines = @($allLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$errorLines = @($allLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
$panicLines = @($allLines | Where-Object { $_ -match 'panicked at' })
$diagnostics = [ordered]@{
    warningCount = $warningLines.Count
    errorCount   = $errorLines.Count
    panicCount   = $panicLines.Count
    warnings     = $warningLines
    errors       = $errorLines
    panics       = $panicLines
}
Write-Json 'rust-diagnostics.json' $diagnostics

# --- 4b. build diagnostics ---
$buildOut = Join-Path $ev 'logs\rust-build.stdout.log'
$buildErr = Join-Path $ev 'logs\rust-build.stderr.log'
$buildLines = @()
$buildLines += (Get-Content -LiteralPath $buildOut -Raw -Encoding utf8) -split "`r?`n"
$buildLines += (Get-Content -LiteralPath $buildErr -Raw -Encoding utf8) -split "`r?`n"
$buildWarnings = @($buildLines | Where-Object { $_ -match '^warning:' -or $_ -match ': warning:' })
$buildErrors = @($buildLines | Where-Object { $_ -match '^error:' -or $_ -match ': error:' })
Write-Json 'rust-build-diagnostics.json' ([ordered]@{
    warningCount = $buildWarnings.Count
    errorCount   = $buildErrors.Count
    warnings     = $buildWarnings
    errors       = $buildErrors
})

# --- 5. candidate hashes after gate ---
$before = (Get-Content -LiteralPath (Join-Path $ev 'candidate-hashes-before.json') -Raw -Encoding utf8 | ConvertFrom-Json).files
$beforeMap = @{}; foreach ($f in $before) { $beforeMap[$f.path] = $f.sha256 }
$candidateAfter = @()
$changed = @()
foreach ($r in $parsed) {
    $p = Join-Path $repo ($r.path.Replace('/', '\'))
    $fi = Get-Item -LiteralPath $p
    $h = Get-Sha256 $p
    $candidateAfter += [pscustomobject]@{ path = $r.path; length = $fi.Length; sha256 = $h }
    if ($beforeMap[$r.path] -ne $h) { $changed += $r.path }
}
Write-Json 'candidate-hashes-after-gate.json' ([ordered]@{ count = $candidateAfter.Count; files = $candidateAfter })

# --- 6. runner after ---
$runnerAfter = Get-NativeTree (Join-Path $runner 'native')
Write-Json 'runner-after.json' ([ordered]@{ count = $runnerAfter.Count; files = $runnerAfter })

# --- 7. sync verification after gate ---
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$missingRunner = @(); $hashMismatches = @(); $files = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo ($r.path.Replace('/', '\'))
    $dst = Join-Path $runner ($r.path.Replace('/', '\'))
    if (-not (Test-Path -LiteralPath $dst)) { $missingRunner += $r.path; continue }
    $sh = Get-Sha256 $src; $dh = Get-Sha256 $dst
    $files += [pscustomobject]@{ path = $r.path; sha256 = $sh; match = ($sh -eq $dh) }
    if ($sh -ne $dh) { $hashMismatches += $r.path }
}
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$verifyAfter = [ordered]@{
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfter.Count
    missingCount      = $missingRunner.Count
    extraCount        = $extras.Count
    hashMismatchCount = $hashMismatches.Count
    missing           = $missingRunner
    extras            = $extras
    hashMismatches    = $hashMismatches
    files             = $files
}
Write-Json 'sync-verification-after.json' $verifyAfter

# --- 7b. cache after ---
$cacheBefore = Get-Content -LiteralPath (Join-Path $ev 'cache-before.json') -Raw -Encoding utf8 | ConvertFrom-Json
$cacheAfter = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
$cacheComparison = [ordered]@{
    targetBefore = $cacheBefore.target
    targetAfter  = $cacheAfter.target
    targetFilesUnchanged = ($cacheBefore.target.files -eq $cacheAfter.target.files)
    targetBytesUnchanged = ($cacheBefore.target.bytes -eq $cacheAfter.target.bytes)
    parityTargetBefore = $cacheBefore.parityTarget
    parityTargetAfter  = $cacheAfter.parityTarget
    parityTargetFilesDelta = [int64]$cacheAfter.parityTarget.files - [int64]$cacheBefore.parityTarget.files
    parityTargetBytesDelta = [int64]$cacheAfter.parityTarget.bytes - [int64]$cacheBefore.parityTarget.bytes
}
Write-Json 'cache-after.json' $cacheAfter
Write-Json 'cache-comparison.json' $cacheComparison

# --- 8. poststate ---
$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{
        exists           = $true
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
        sha256           = Get-Sha256 $dbPath
    }
} else { [ordered]@{ exists = $false } }
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$gitStatus = @(& git -C $repo status --short --branch)
$binaries = @()
foreach ($name in @('r275-lab.exe', 'native-l0.exe')) {
    $bp = Join-Path $runner "tmp\pure-rust-parity-target\release\$name"
    if (Test-Path -LiteralPath $bp) {
        $fi = Get-Item -LiteralPath $bp
        $binaries += [ordered]@{ name = $name; path = $bp; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o'); sha256 = Get-Sha256 $bp }
    }
}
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
    caches                      = $cacheComparison
    binaries                    = $binaries
}
Write-Json 'poststate.json' $poststate

Write-Output ("results: summaries={0} suites={1} passed={2} failed={3} ignored={4} total={5} namedPass={6} namedFail={7} parityPass={8} parityFail={9} parityTotal={10}" -f $results.summaryCount,$results.suiteLineCount,$results.passed,$results.failed,$results.ignored,$results.total,$results.namedPassLines,$results.namedFailLines,$results.parityPassLines,$results.parityFailLines,$results.parityTotal)
Write-Output ("previous: prev={0} prevFailed={1} contains={2} missing={3} newPass={4} newFail={5}" -f $previous.previousPassed,$previous.previousFailed,$previous.currentPassedContains,$previous.missingCount,$previous.newPassCount,$previous.newFailCount)
Write-Output ("b23: unique={0} passed={1} failed={2} missing={3} eaRows={4} eaPassed={5} eaFailed={6}" -f $b23Summary.uniqueTotal,$b23Summary.passed,$b23Summary.failed,$b23Summary.missing,$b23Summary.associationRowCount,$b23Summary.associationRowsPassed,$b23Summary.associationRowsFailed)
Write-Output ("diagnostics: warnings={0} errors={1} panics={2}" -f $diagnostics.warningCount,$diagnostics.errorCount,$diagnostics.panicCount)
Write-Output ("buildDiagnostics: warnings={0} errors={1}" -f $buildWarnings.Count,$buildErrors.Count)
Write-Output ("candidateChanged={0} runner={1} missing={2} extras={3} mismatches={4}" -f $changed.Count,$verifyAfter.runnerFileCount,$verifyAfter.missingCount,$verifyAfter.extraCount,$verifyAfter.hashMismatchCount)
Write-Output ("cache target unchanged={0}/{1}; parityTarget delta files={2} bytes={3}" -f $cacheComparison.targetFilesUnchanged,$cacheComparison.targetBytesUnchanged,$cacheComparison.parityTargetFilesDelta,$cacheComparison.parityTargetBytesDelta)
Write-Output ("poststate db: exists={0} length={1} sha256={2}" -f $dbInfo.exists,$dbInfo.length,$dbInfo.sha256)
Write-Output ("poststate port3001 listeners: {0}" -f $listeners.Count)
