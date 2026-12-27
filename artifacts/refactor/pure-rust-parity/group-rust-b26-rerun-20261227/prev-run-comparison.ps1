$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b26-rerun-20261227'
$prevEv = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b26-20261227'
$b25Ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b25-20261227'

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output ('wrote ' + $path)
}

function Get-TestNames([string]$logPath, [string]$status) {
    $pattern = '^test (.+) \.\.\. ' + $status + '$'
    return @(Get-Content -LiteralPath $logPath -Encoding utf8 | ForEach-Object {
        if ($_ -match $pattern) { $Matches[1] }
    })
}

$currentLog = Join-Path $ev 'logs\rust-test.stdout.log'
$prevLog = Join-Path $prevEv 'logs\rust-test.stdout.log'
$b25Log = Join-Path $b25Ev 'logs\rust-test.stdout.log'

$curPass = Get-TestNames $currentLog 'ok'
$curFail = Get-TestNames $currentLog 'FAILED'
$prevPass = Get-TestNames $prevLog 'ok'
$prevFail = Get-TestNames $prevLog 'FAILED'
$b25Pass = Get-TestNames $b25Log 'ok'
$b25Fail = Get-TestNames $b25Log 'FAILED'

$curPassSet = @{}; foreach ($n in $curPass) { $curPassSet[$n] = $true }
$curFailSet = @{}; foreach ($n in $curFail) { $curFailSet[$n] = $true }

$prevFailedNowPass = @($prevFail | Where-Object { $curPassSet.ContainsKey($_) })
$prevFailedStillFail = @($prevFail | Where-Object { -not $curPassSet.ContainsKey($_) })
$prevPassedNowFail = @($prevPass | Where-Object { -not $curPassSet.ContainsKey($_) })
$b25Missing = @($b25Pass | Where-Object { -not $curPassSet.ContainsKey($_) })
$newTests = @($curPass | Where-Object { $prevPass -notcontains $_ -and $prevFail -notcontains $_ })
$newFails = @($curFail | Where-Object { $prevPass -notcontains $_ -and $prevFail -notcontains $_ })

$cmp = [ordered]@{
    capturedAtUtc          = (Get-Date).ToUniversalTime().ToString('o')
    currentLog             = $currentLog
    previousB26Log         = $prevLog
    b25Log                 = $b25Log
    currentPassed          = $curPass.Count
    currentFailed          = $curFail.Count
    previousB26Passed      = $prevPass.Count
    previousB26Failed      = $prevFail.Count
    prevFailedNowPass      = $prevFailedNowPass
    prevFailedNowPassCount = $prevFailedNowPass.Count
    prevFailedStillFail    = $prevFailedStillFail
    prevFailedStillFailCount = $prevFailedStillFail.Count
    prevPassedNowFail      = $prevPassedNowFail
    prevPassedNowFailCount = $prevPassedNowFail.Count
    b25Passed              = $b25Pass.Count
    b25Failed              = $b25Fail.Count
    b25Missing             = $b25Missing
    b25MissingCount        = $b25Missing.Count
    newPassCount           = $newTests.Count
    newFailCount           = $newFails.Count
    newFails               = $newFails
}
Write-Json 'prev-run-comparison.json' $cmp
Write-Output ('vsPrevB26: prevPassed={0} prevFailed={1} nowPass={2} stillFail={3} regressed={4}' -f $prevPass.Count, $prevFail.Count, $prevFailedNowPass.Count, $prevFailedStillFail.Count, $prevPassedNowFail.Count)
Write-Output ('vsB25: b25Passed={0} missing={1}' -f $b25Pass.Count, $b25Missing.Count)
