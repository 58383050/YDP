$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-fix-20261228'
$logs = Join-Path $ev 'logs'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Host ('wrote ' + $path)
}

function Limit-Text([string]$text, [int]$max) {
    if ($null -eq $text) { return '' }
    $t = $text.TrimEnd()
    if ($t.Contains("[truncated, total=")) { return $t }
    if ($t.Length -le $max) { return $t }
    return $t.Substring(0, $max) + ' ...[truncated, total=' + $t.Length + ' chars]'
}

function Get-KeyError([string[]]$blockLines) {
    $nonEmpty = New-Object System.Collections.Generic.List[string]
    foreach ($line in $blockLines) {
        if ($line.Trim() -ne '') { $nonEmpty.Add($line.TrimEnd()) }
    }
    $errorLine = ''
    foreach ($line in $nonEmpty) {
        if ($line -match '^Error:') { $errorLine = $line }
    }
    if ($errorLine -ne '') { return (Limit-Text $errorLine 500) }
    $assertionIndex = -1
    for ($i = 0; $i -lt $nonEmpty.Count; $i++) {
        if ($nonEmpty[$i] -match '^assertion') { $assertionIndex = $i }
    }
    if ($assertionIndex -ge 0) {
        $parts = New-Object System.Collections.Generic.List[string]
        $parts.Add((Limit-Text $nonEmpty[$assertionIndex] 500))
        if ($assertionIndex + 1 -lt $nonEmpty.Count -and $nonEmpty[$assertionIndex + 1] -match '^\s*left:') {
            $parts.Add((Limit-Text $nonEmpty[$assertionIndex + 1] 500))
        }
        if ($assertionIndex + 2 -lt $nonEmpty.Count -and $nonEmpty[$assertionIndex + 2] -match '^\s*right:') {
            $parts.Add((Limit-Text $nonEmpty[$assertionIndex + 2] 500))
        }
        return ($parts -join ' | ')
    }
    foreach ($line in $nonEmpty) {
        if ($line -match 'expected ') { return (Limit-Text $line 500) }
    }
    if ($nonEmpty.Count -gt 0) { return (Limit-Text $nonEmpty[$nonEmpty.Count - 1] 500) }
    return ''
}

function Parse-Run([string]$id, [string]$resultFile) {
    $stdoutPath = Join-Path $logs ($id + '.stdout.log')
    $stderrPath = Join-Path $logs ($id + '.stderr.log')
    $stdout = @(Get-Content -LiteralPath $stdoutPath -Encoding utf8)
    $stderr = @(Get-Content -LiteralPath $stderrPath -Encoding utf8)
    $meta = Get-Content -LiteralPath (Join-Path $ev $resultFile) -Encoding utf8 -Raw | ConvertFrom-Json

    $suiteNames = New-Object System.Collections.Generic.List[string]
    foreach ($line in $stderr) {
        if ($line -match '^\s*Running (.+?) \(') {
            $suiteNames.Add($Matches[1])
        } elseif ($line -match '^\s*Doc-tests (.+)$') {
            $suiteNames.Add('Doc-tests ' + $Matches[1])
        }
    }

    $suites = New-Object System.Collections.Generic.List[object]
    $suiteIndex = 0
    $totalPassed = 0
    $totalFailed = 0
    $totalIgnored = 0
    $totalMeasured = 0
    $totalFiltered = 0
    foreach ($line in $stdout) {
        if ($line.Length -gt 300) { continue }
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

    $namedPassed = New-Object System.Collections.Generic.List[string]
    $namedFailed = New-Object System.Collections.Generic.List[string]
    $namedIgnored = New-Object System.Collections.Generic.List[string]
    foreach ($line in $stdout) {
        if ($line.Length -gt 400) { continue }
        if ($line -match '^test (.+) \.\.\. (ok|FAILED|ignored)$') {
            switch ($Matches[2]) {
                'ok' { $namedPassed.Add($Matches[1]) }
                'FAILED' { $namedFailed.Add($Matches[1]) }
                'ignored' { $namedIgnored.Add($Matches[1]) }
            }
        }
    }

    $blocks = New-Object System.Collections.Generic.List[object]
    $currentName = $null
    $currentLocation = $null
    $currentLines = $null
    foreach ($line in $stdout) {
        if ($line.Length -lt 500 -and $line -match "^thread '(.+?)'(?: \(\d+\))? panicked at (.+):$") {
            if ($null -ne $currentName) {
                $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
            }
            $currentName = $Matches[1]
            $currentLocation = $Matches[2]
            $currentLines = New-Object System.Collections.Generic.List[string]
            continue
        }
        if ($null -ne $currentName) {
            if ($line -match '^note: run with `RUST_BACKTRACE=1`' -or $line -match '^failures:$' -or $line -match '^---- ') {
                $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
                $currentName = $null
                $currentLocation = $null
                $currentLines = $null
                continue
            }
            $currentLines.Add((Limit-Text $line 400))
        }
    }
    if ($null -ne $currentName) {
        $blocks.Add([ordered]@{ name = $currentName; location = $currentLocation; lines = @($currentLines.ToArray()) })
    }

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
                if ($line -match '^Error:|^assertion|^\s*left:|^\s*right:|^\[".*expected|expected ') {
                    $keyLines.Add((Limit-Text $line 400))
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
        if ($line -match '^error:') { $errorLines.Add((Limit-Text $line 300)) }
        if ($line -match '^warning:') { $warningLines.Add((Limit-Text $line 300)) }
        if ($line -match 'panicked at') { $panicLines.Add((Limit-Text $line 300)) }
    }
    foreach ($line in $stdout) {
        if ($line.Length -lt 500 -and $line -match '^warning:') { $warningLines.Add((Limit-Text $line 300)) }
    }
    $unmatchedBlocks = New-Object System.Collections.Generic.List[string]
    foreach ($block in $blocks) {
        if (-not $namedFailed.Contains($block.name)) { $unmatchedBlocks.Add($block.name) }
    }

    return [ordered]@{
        exitCode             = [int]$meta.exitCode
        durationMs           = [int]$meta.durationMs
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
        diagnostics          = [ordered]@{
            warningCount = $warningLines.Count
            errorCount   = $errorLines.Count
            panicCount   = $panicLines.Count
            warnings     = @($warningLines.ToArray())
            errors       = @($errorLines.ToArray())
            panics       = @($panicLines.ToArray())
        }
    }
}

Write-Host 'stage: parse primary run (cargo test --release)'
$primary = Parse-Run 'rust-test' 'rust-test.json'
Write-Json 'rust-results.json' $primary

Write-Host 'stage: parse full run (cargo test --release --no-fail-fast)'
$full = Parse-Run 'rust-test-no-fail-fast' 'rust-test-no-fail-fast.json'
Write-Json 'rust-results-no-fail-fast.json' $full

Write-Output ('PRIMARY exit={0} suites={1} passed={2} failed={3} ignored={4} total={5}' -f $primary.exitCode, $primary.suiteCount, $primary.passed, $primary.failed, $primary.ignored, $primary.total)
Write-Output ('FULL    exit={0} suites={1} passed={2} failed={3} ignored={4} measured={5} filtered={6} total={7}' -f $full.exitCode, $full.suiteCount, $full.passed, $full.failed, $full.ignored, $full.measured, $full.filtered, $full.total)
Write-Output ('FULL namedPass={0} namedFail={1} panicBlocks={2} unmatched={3}' -f $full.namedPassLines, $full.namedFailLines, $full.failureDetails.Count, $full.unmatchedPanicBlocks.Count)
foreach ($s in $full.suites) {
    if ($s.failed -ne 0 -or $s.status -ne 'ok') {
        Write-Output ('SUITE-FAIL {0} passed={1} failed={2} status={3}' -f $s.suite, $s.passed, $s.failed, $s.status)
    }
}
foreach ($d in $full.failureDetails) {
    Write-Output ('FAIL {0} | {1} | {2}' -f $d.name, $d.location, $d.error)
}
