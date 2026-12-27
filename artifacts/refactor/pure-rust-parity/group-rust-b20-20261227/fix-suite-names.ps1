$ErrorActionPreference = 'Stop'
$ev = 'D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\group-rust-b20-20261227'
$errLines = Get-Content -LiteralPath (Join-Path $ev 'logs\rust-test.stderr.log') -Encoding utf8
$suites = @()
foreach ($l in $errLines) {
    if ($l -match '^\s*Running unittests (.+?) \(') { $suites += ($Matches[1] -replace '\\','/') }
    elseif ($l -match '^\s*Running tests\\(.+?) \(') { $suites += ('tests/' + $Matches[1]) }
    elseif ($l -match '^\s*Doc-tests (.+)$') { $suites += ('doc-tests/' + $Matches[1].Trim()) }
}
$resPath = Join-Path $ev 'rust-results.json'
$res = Get-Content -LiteralPath $resPath -Raw -Encoding utf8 | ConvertFrom-Json
if ($suites.Count -ne $res.summaries.Count) { throw "suite count mismatch: $($suites.Count) vs $($res.summaries.Count)" }
$mapped = @()
for ($i = 0; $i -lt $suites.Count; $i++) {
    $s = $res.summaries[$i]
    $mapped += [ordered]@{
        suite    = $suites[$i]
        status   = $s.status
        passed   = $s.passed
        failed   = $s.failed
        ignored  = $s.ignored
        filtered = $s.filtered
        seconds  = $s.seconds
    }
}
$res.suiteSummaries = $mapped
[System.IO.File]::WriteAllText($resPath, ($res | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
$mapped | ForEach-Object { "{0}: {1} passed / {2} failed / {3} ignored ({4}s)" -f $_.suite, $_.passed, $_.failed, $_.ignored, $_.seconds }
"total passed = " + (($mapped | Measure-Object passed -Sum).Sum)
