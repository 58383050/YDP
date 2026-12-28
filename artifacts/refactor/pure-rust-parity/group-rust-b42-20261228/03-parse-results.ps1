$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-20261228'
$logs = Join-Path $ev 'logs'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Host ('wrote ' + $path)
}

function Get-KeyError([string[]]$blockLines) {
    $nonEmpty = New-Object System.Collections.Generic.List[string]
    foreach ($line in $blockLines) {
        $trimmed = $line.TrimEnd()
        if ($trimmed.Trim() -ne '') { $nonEmpty.Add($trimmed) }
    }
    $errorLine = ''
    foreach ($line in $nonEmpty) {
        if ($line -match '^Error:') { $errorLine = $line }
    }
    if ($errorLine -ne '') { return $errorLine }
    $assertionIndex = -1
    for ($i = 0; $i -lt $nonEmpty.Count; $i++) {
        if ($nonEmpty[$i] -match '^assertion') { $assertionIndex = $i }
    }
    if ($assertionIndex -ge 0) {
        $parts = New-Object System.Collections.Generic.List[string]
        $parts.Add($nonEmpty[$assertionIndex])
        if ($assertionIndex + 1 -lt $nonEmpty.Count -and $nonEmpty[$assertionIndex + 1] -match '^\s*left:') {
            $parts.Add($nonEmpty[$assertionIndex + 1])
        }
        if ($assertionIndex + 2 -lt $nonEmpty.Count -and $nonEmpty[$assertionIndex + 2] -match '^\s*right:') {
            $parts.Add($nonEmpty[$assertionIndex + 2])
        }
        return ($parts -join ' | ')
    }
    foreach ($line in $nonEmpty) {
        if ($line -match 'expected ') { return $line }
    }
    if ($nonEmpty.Count -gt 0) { return $nonEmpty[$nonEmpty.Count - 1] }
    return ''
}

Write-Host 'stage: read logs'
$stdoutPath = Join-Path $logs 'rust-test.stdout.log'
$stderrPath = Join-Path $logs 'rust-test.stderr.log'
$stdout = @(Get-Content -LiteralPath $stdoutPath -Encoding utf8)
$stderr = @(Get-Content -LiteralPath $stderrPath -Encoding utf8)
$rustTest = Get-Content -LiteralPath (Join-Path $ev 'rust-test.json') -Encoding utf8 -Raw | ConvertFrom-Json

Write-Host 'stage: suite names'
$suiteNames = New-Object System.Collections.Generic.List[string]
foreach ($line in $stderr) {
    if ($line -match '^\s*Running (.+?) \(') {
        $suiteNames.Add($Matches[1])
    } elseif ($line -match '^\s*Doc-tests (.+)$') {
        $suiteNames.Add('Doc-tests ' + $Matches[1])
    }
}

Write-Host 'stage: summaries'
$suites = New-Object System.Collections.Generic.List[object]
$suiteIndex = 0
$totalPassed = 0
$totalFailed = 0
$totalIgnored = 0
$totalMeasured = 0
$totalFiltered = 0
foreach ($line in $stdout) {
    if ($line -match '^test result: (ok|FAILED)\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured; (\d+) filtered out; finished in ([\d.]+)s$') {
        $passed = [int]$Matches[2]
        $failed = [int]$Matches[3]
        $ignored = [int]$Matches[4]
        $measured = [int]$Matches[5]
        $filtered = [int]$Matches[6]
        $suiteName = if ($suiteIndex -lt $suiteNames.Count) { $suiteNames[$suiteIndex] } else { 'suite-' + $suiteIndex }
        $suites.Add([ordered]@{
            suite    = $suiteName
            status   = $Matches[1]
            passed   = $passed
            failed   = $failed
            ignored  = $ignored
            measured = $measured
            filtered = $filtered
            seconds  = [double]$Matches[7]
        })
        $totalPassed += $passed
        $totalFailed += $failed
        $totalIgnored += $ignored
        $totalMeasured += $measured
        $totalFiltered += $filtered
        $suiteIndex++
    }
}

Write-Host 'stage: named tests'
$namedPassed = New-Object System.Collections.Generic.List[string]
$namedFailed = New-Object System.Collections.Generic.List[string]
$namedIgnored = New-Object System.Collections.Generic.List[string]
foreach ($line in $stdout) {
    if ($line -match '^test (.+) \.\.\. (ok|FAILED|ignored)$') {
        switch ($Matches[2]) {
            'ok' { $namedPassed.Add($Matches[1]) }
            'FAILED' { $namedFailed.Add($Matches[1]) }
            'ignored' { $namedIgnored.Add($Matches[1]) }
        }
    }
}

Write-Host 'stage: panic blocks'
$blocks = New-Object System.Collections.Generic.List[object]
$currentName = $null
$currentLocation = $null
$currentLines = $null
foreach ($line in $stderr) {
    if ($line -match "^thread '(.+?)'(?: \(\d+\))? panicked at (.+):$") {
        if ($null -ne $currentName) {
            $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
        }
        $currentName = $Matches[1]
        $currentLocation = $Matches[2]
        $currentLines = New-Object System.Collections.Generic.List[string]
        continue
    }
    if ($null -ne $currentName) {
        if ($line -match '^note: run with `RUST_BACKTRACE=1`' -or $line -match '^error: test failed') {
            $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
            $currentName = $null
            $currentLocation = $null
            $currentLines = $null
            continue
        }
        $currentLines.Add($line)
    }
}
if ($null -ne $currentName) {
    $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
}

Write-Host 'stage: failure details'
$blockMap = @{}
foreach ($block in $blocks) { $blockMap[$block.name] = $block }
$failureDetails = New-Object System.Collections.Generic.List[object]
foreach ($name in $namedFailed) {
    $block = if ($blockMap.ContainsKey($name)) { $blockMap[$name] } else { $null }
    $keyLines = New-Object System.Collections.Generic.List[string]
    $errorText = ''
    $location = ''
    if ($null -ne $block) {
        $location = $block.location
        foreach ($line in $block.lines) {
            if ($line -match '^Error:|^assertion|^\s*left:|^\s*right:|^\[".*expected') {
                $keyLines.Add($line.TrimEnd())
            }
        }
        $errorText = Get-KeyError $block.lines
    }
    $failureDetails.Add([ordered]@{
        name     = $name
        location = $location
        error    = $errorText
        keyLines = @($keyLines.ToArray())
    })
}

$errorLines = New-Object System.Collections.Generic.List[string]
$warningLines = New-Object System.Collections.Generic.List[string]
$panicLines = New-Object System.Collections.Generic.List[string]
foreach ($line in $stderr) {
    if ($line -match '^error:') { $errorLines.Add($line) }
    if ($line -match '^warning:') { $warningLines.Add($line) }
    if ($line -match 'panicked at') { $panicLines.Add($line) }
}
foreach ($line in $stdout) {
    if ($line -match '^warning:') { $warningLines.Add($line) }
}
$unmatchedBlocks = New-Object System.Collections.Generic.List[string]
foreach ($block in $blocks) {
    if (-not $namedFailed.Contains($block.name)) { $unmatchedBlocks.Add($block.name) }
}

Write-Host 'stage: write json'
$result = [ordered]@{
    exitCode             = [int]$rustTest.exitCode
    durationMs           = [int]$rustTest.durationMs
    suiteCount           = $suites.Count
    suiteNameCount       = $suiteNames.Count
    passed               = $totalPassed
    failed               = $totalFailed
    ignored              = $totalIgnored
    measured             = $totalMeasured
    filtered             = $totalFiltered
    total                = $totalPassed + $totalFailed + $totalIgnored + $totalMeasured
    namedPassLines       = $namedPassed.Count
    namedFailLines       = $namedFailed.Count
    namedIgnoredLines    = $namedIgnored.Count
    failedNames          = @($namedFailed.ToArray())
    failureDetails       = @($failureDetails.ToArray())
    unmatchedPanicBlocks = @($unmatchedBlocks.ToArray())
    suites               = @($suites.ToArray())
}
Write-Json 'rust-results.json' $result

$diagnostics = [ordered]@{
    test = [ordered]@{
        warningCount = $warningLines.Count
        errorCount   = $errorLines.Count
        panicCount   = $panicLines.Count
        warnings     = @($warningLines.ToArray())
        errors       = @($errorLines.ToArray())
        panics       = @($panicLines.ToArray())
    }
}
Write-Json 'rust-diagnostics.json' $diagnostics

Write-Output ('suites={0} passed={1} failed={2} ignored={3} total={4} namedPass={5} namedFail={6}' -f $result.suiteCount, $result.passed, $result.failed, $result.ignored, $result.total, $result.namedPassLines, $result.namedFailLines)
Write-Output ('panicBlocks={0} unmatchedBlocks={1}' -f $blocks.Count, $unmatchedBlocks.Count)
foreach ($detail in $failureDetails) {
    Write-Output ('FAIL {0} | {1} | {2}' -f $detail.name, $detail.location, $detail.error)
}
