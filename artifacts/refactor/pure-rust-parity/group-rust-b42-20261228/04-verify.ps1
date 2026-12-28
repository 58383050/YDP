$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-20261228'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
}

$prestate = Get-Content -LiteralPath (Join-Path $ev 'prestate.json') -Raw -Encoding utf8 | ConvertFrom-Json
$cacheBefore = Get-Content -LiteralPath (Join-Path $ev 'cache-before-gate.json') -Raw -Encoding utf8 | ConvertFrom-Json
$poststate = Get-Content -LiteralPath (Join-Path $ev 'poststate.json') -Raw -Encoding utf8 | ConvertFrom-Json
$runnerAfter = Get-Content -LiteralPath (Join-Path $ev 'runner-after.json') -Raw -Encoding utf8 | ConvertFrom-Json
if ($runnerAfter -isnot [System.Array]) { $runnerAfter = @($runnerAfter) }
$size = Get-Content -LiteralPath (Join-Path $ev 'native-size.json') -Raw -Encoding utf8 | ConvertFrom-Json
$syncVerify = Get-Content -LiteralPath (Join-Path $ev 'sync-verification.json') -Raw -Encoding utf8 | ConvertFrom-Json

$postMap = @{}
foreach ($f in $poststate.runnerNative) { $postMap[$f.path] = $f }
$beforeMap = @{}
foreach ($f in $runnerAfter) { $beforeMap[$f.path] = $f }

$runnerMissing = New-Object System.Collections.Generic.List[string]
$runnerExtras = New-Object System.Collections.Generic.List[string]
$runnerMismatches = New-Object System.Collections.Generic.List[object]
foreach ($f in $runnerAfter) {
    if (-not $postMap.ContainsKey($f.path)) {
        $runnerMissing.Add($f.path)
        continue
    }
    if ($postMap[$f.path].sha256 -ne $f.sha256 -or $postMap[$f.path].length -ne $f.length) {
        $runnerMismatches.Add([ordered]@{ path = $f.path; before = $f.sha256; after = $postMap[$f.path].sha256 })
    }
}
foreach ($f in $poststate.runnerNative) {
    if (-not $beforeMap.ContainsKey($f.path)) { $runnerExtras.Add($f.path) }
}

$targetRawEqual = ($cacheBefore.target.files -eq $poststate.target.files) -and
    ($cacheBefore.target.bytes -eq $poststate.target.bytes) -and
    ($cacheBefore.target.latestWriteTimeUtc -eq $poststate.target.latestWriteTimeUtc)

$dbBefore = $prestate.productionDb
$dbAfter = $poststate.productionDb
$dbRawEqual = ($dbBefore.exists -eq $dbAfter.exists) -and ($dbBefore.length -eq $dbAfter.length) -and ($dbBefore.lastWriteTimeUtc -eq $dbAfter.lastWriteTimeUtc)

$listenersBefore = @($prestate.port3001Listeners).Count
$listenersAfter = @($poststate.port3001Listeners).Count
$listenersEqual = ($listenersBefore -eq $listenersAfter)
$listenerProcesses = @()
foreach ($listener in @($poststate.port3001Listeners)) {
    if ($null -eq $listener) { continue }
    $proc = Get-CimInstance Win32_Process -Filter ('ProcessId = {0}' -f $listener.owningProcess) -ErrorAction SilentlyContinue
    if ($null -ne $proc) {
        $listenerProcesses += [ordered]@{
            processId    = $proc.ProcessId
            name         = $proc.Name
            commandLine  = $proc.CommandLine
            creationDate = $proc.CreationDate
        }
    }
}
$portWarning = $null
if (-not $listenersEqual) {
    $portWarning = 'Port 3001 listener changed concurrently during gate (not started/stopped by Group); recorded as WARNING only.'
}

$currentStatus = @(& git -C $repo status --short --branch)
$preNative = @($prestate.gitStatusShort | Where-Object { $_ -match ' native/' })
$curNative = @($currentStatus | Where-Object { $_ -match ' native/' })
$nativeStatusEqual = (($preNative -join "`n") -eq ($curNative -join "`n"))

$rustFiles = @($poststate.runnerNative | Where-Object { $_.path.EndsWith('.rs') })
$rustOver = @($rustFiles | Where-Object { $_.length -gt 20000 })
$maxRust = $rustFiles | Sort-Object length -Descending | Select-Object -First 1

$verification = [ordered]@{
    capturedAtUtc              = (Get-Date).ToUniversalTime().ToString('o')
    runnerAfterSyncCount       = $runnerAfter.Count
    runnerAfterGateCount       = @($poststate.runnerNative).Count
    runnerMissingCount         = $runnerMissing.Count
    runnerMissing              = @($runnerMissing.ToArray())
    runnerExtraCount           = $runnerExtras.Count
    runnerExtras               = @($runnerExtras.ToArray())
    runnerHashMismatchCount    = $runnerMismatches.Count
    runnerHashMismatches       = @($runnerMismatches.ToArray())
    targetRawEqual             = $targetRawEqual
    targetBefore               = $cacheBefore.target
    targetAfter                = $poststate.target
    parityTargetBefore         = $cacheBefore.parityTarget
    parityTargetAfter          = $poststate.parityTarget
    productionDbRawEqual       = $dbRawEqual
    productionDbBefore         = $dbBefore
    productionDbAfter          = $dbAfter
    port3001ListenersBefore    = $listenersBefore
    port3001ListenersAfter     = $listenersAfter
    port3001ListenersEqual     = $listenersEqual
    port3001Warning            = $portWarning
    port3001ListenerProcesses  = @($listenerProcesses)
    nativeGitStatusEqual       = $nativeStatusEqual
    nativeGitStatusCount       = $curNative.Count
    rustFileCount              = $rustFiles.Count
    rustOverLimitCount         = $rustOver.Count
    maxRust                    = $maxRust
    sizeGateRustFileCount      = $size.rustFileCount
    sizeGateRustOverLimitCount = $size.rustOverLimitCount
    sizeGateNonExemptCount     = $size.nonExemptFileCount
    sizeGateNonExemptOverLimit = $size.nonExemptOverLimitCount
    sizeGateDeclaredMismatches = $size.declaredMismatchCount
    syncMissingCount           = $syncVerify.missingCount
    syncExtraCount             = $syncVerify.extraCount
    syncHashMismatchCount      = $syncVerify.hashMismatchCount
    syncDeclaredMismatchCount  = $syncVerify.declaredMismatchCount
}
Write-Json 'verification.json' $verification

Write-Output ('runnerSync={0} gate={1} missing={2} extras={3} mismatches={4}' -f $verification.runnerAfterSyncCount, $verification.runnerAfterGateCount, $verification.runnerMissingCount, $verification.runnerExtraCount, $verification.runnerHashMismatchCount)
Write-Output ('targetRawEqual={0} parityFiles={1}->{2} dbRawEqual={3} listeners={4}->{5} nativeStatusEqual={6}' -f $targetRawEqual, $cacheBefore.parityTarget.files, $poststate.parityTarget.files, $dbRawEqual, $listenersBefore, $listenersAfter, $nativeStatusEqual)
Write-Output ('rustFiles={0} rustOverLimit={1} maxRust={2} ({3} B)' -f $rustFiles.Count, $rustOver.Count, $maxRust.path, $maxRust.length)

if ($runnerMissing.Count -ne 0 -or $runnerExtras.Count -ne 0 -or $runnerMismatches.Count -ne 0 -or -not $targetRawEqual -or -not $dbRawEqual -or -not $nativeStatusEqual -or $rustOver.Count -ne 0 -or $size.declaredMismatchCount -ne 0 -or $syncVerify.missingCount -ne 0 -or $syncVerify.extraCount -ne 0 -or $syncVerify.hashMismatchCount -ne 0 -or $syncVerify.declaredMismatchCount -ne 0) {
    exit 1
}
