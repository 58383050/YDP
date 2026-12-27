$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopePath = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b40.txt'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b40-rerun-20261228'
$logs = Join-Path $ev 'logs'
New-Item -ItemType Directory -Force -Path $ev, $logs | Out-Null
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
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

function Assert-SafeRelativePath([string]$relativePath) {
    if ([string]::IsNullOrWhiteSpace($relativePath) -or [System.IO.Path]::IsPathRooted($relativePath)) {
        throw ('unsafe scope path: ' + $relativePath)
    }
    $parts = $relativePath -split '[\\/]'
    if ($parts -contains '..' -or $parts -contains '.') {
        throw ('unsafe scope path: ' + $relativePath)
    }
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

if (-not (Test-Path -LiteralPath $runner -PathType Container)) {
    throw ('fixed runner missing: ' + $runner)
}

$priorReport = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b40-report.md'
$priorCopy = Join-Path $ev 'prior-group-rust-b40-report.md'
if ((Test-Path -LiteralPath $priorReport -PathType Leaf) -and -not (Test-Path -LiteralPath $priorCopy)) {
    Copy-Item -LiteralPath $priorReport -Destination $priorCopy
}

$parsed = Parse-Scope $scopePath
foreach ($r in $parsed) { Assert-SafeRelativePath $r.path }
$duplicatePaths = @($parsed | Group-Object path | Where-Object { $_.Count -gt 1 } | ForEach-Object { $_.Name })
if ($duplicatePaths.Count -gt 0) { throw ('duplicate scope paths: ' + ($duplicatePaths -join ', ')) }
$scopeSha256 = Get-Sha256 $scopePath

$head = (& git -C $repo rev-parse HEAD) -join ''
$gitStatus = @(& git -C $repo status --short --branch)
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

$cacheBefore = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = Get-TreeSnapshot (Join-Path $runner 'target')
    parityTarget  = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
}
Write-Json 'cache-before.json' $cacheBefore

$candidateBefore = Get-CandidateHashes $parsed
Write-Json 'candidate-hashes-before.json' $candidateBefore

$runnerBefore = Get-RunnerNativeTree
Write-Json 'runner-before.json' $runnerBefore

$prestate = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    repo              = $repo
    runner            = $runner
    head              = $head
    scopePath         = $scopePath
    scopeCount        = $parsed.Count
    scopeSha256       = $scopeSha256
    gitStatusShort    = $gitStatus
    productionDb      = $dbInfo
    port3001Listeners = $listeners
    caches            = $cacheBefore
    runnerBeforeFiles = $runnerBefore.Count
}
Write-Json 'prestate.json' $prestate

$copied = @()
$unchanged = @()
$missingSources = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo $r.path
    $dst = Join-Path $runner $r.path
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {
        $missingSources += $r.path
        continue
    }
    $srcHash = Get-Sha256 $src
    if (-not (Test-Path -LiteralPath $dst -PathType Leaf)) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
        Copy-Item -LiteralPath $src -Destination $dst
        $copied += [ordered]@{ path = $r.path; reason = 'missing'; sha256 = $srcHash; sourceLength = (Get-Item -LiteralPath $src).Length }
        continue
    }
    $dstHash = Get-Sha256 $dst
    if ($dstHash -ne $srcHash) {
        $beforeLength = (Get-Item -LiteralPath $dst).Length
        Copy-Item -LiteralPath $src -Destination $dst -Force
        $copied += [ordered]@{
            path         = $r.path
            reason       = 'hash'
            beforeLength = $beforeLength
            afterLength  = (Get-Item -LiteralPath $dst).Length
            before       = $dstHash
            after        = $srcHash
        }
    } else {
        $unchanged += $r.path
    }
}

$sync = [ordered]@{
    fixedRunner        = $runner
    scopePath          = $scopePath
    scopeSha256        = $scopeSha256
    scopeCount         = $parsed.Count
    copiedCount        = $copied.Count
    copied             = $copied
    unchangedCount     = $unchanged.Count
    missingSources     = $missingSources
    missingSourceCount = $missingSources.Count
}
Write-Json 'sync.json' $sync

$runnerAfter = Get-RunnerNativeTree
Write-Json 'runner-after.json' $runnerAfter

$runnerMap = @{}
foreach ($f in $runnerAfter) { $runnerMap[$f.path] = $f }
$missing = @($parsed | Where-Object { -not $runnerMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$scopeSet = @{}
foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$extras = @($runnerAfter | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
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
$verify = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfter.Count
    missingCount      = $missing.Count
    missing           = $missing
    extraCount        = $extras.Count
    extras            = $extras
    hashMismatchCount = $hashMismatches.Count
    hashMismatches    = $hashMismatches
}
Write-Json 'sync-verification.json' $verify

$sizeRows = @()
$overLimit = @()
$declaredMismatches = @()
foreach ($r in $parsed) {
    $dst = Join-Path $runner $r.path
    $length = if (Test-Path -LiteralPath $dst -PathType Leaf) { (Get-Item -LiteralPath $dst).Length } else { -1 }
    $exempt = ($r.path -eq 'native/Cargo.lock')
    $ok = $exempt -or ($length -ge 0 -and $length -le 20000)
    $declaredMatches = ($length -eq $r.declared)
    $row = [ordered]@{
        path            = $r.path
        length          = $length
        declared        = $r.declared
        exempt          = $exempt
        ok              = $ok
        declaredMatches = $declaredMatches
    }
    $sizeRows += $row
    if (-not $ok) { $overLimit += $row }
    if (-not $declaredMatches) { $declaredMismatches += $row }
}
$nonExempt = @($sizeRows | Where-Object { -not $_.exempt })
$maxNonExempt = $nonExempt | Sort-Object { [int64]$_.length } -Descending | Select-Object -First 1
$nativeSize = [ordered]@{
    limitBytes            = 20000
    checkedCount          = $sizeRows.Count
    nonExemptCount        = $nonExempt.Count
    exemptCount           = $sizeRows.Count - $nonExempt.Count
    overLimitCount        = $overLimit.Count
    overLimit             = $overLimit
    declaredMismatchCount = $declaredMismatches.Count
    declaredMismatches    = $declaredMismatches
    maxNonExempt          = $maxNonExempt
    files                 = $sizeRows
}
Write-Json 'native-size.json' $nativeSize

Write-Output ('sync copied={0} unchanged={1} missingSources={2}' -f $sync.copiedCount, $sync.unchangedCount, $sync.missingSourceCount)
Write-Output ('verify runnerFiles={0} missing={1} extras={2} hashMismatches={3}' -f $verify.runnerFileCount, $verify.missingCount, $verify.extraCount, $verify.hashMismatchCount)
Write-Output ('size checked={0} nonExempt={1} exempt={2} overLimit={3} declaredMismatches={4} maxNonExempt={5} ({6} B)' -f $nativeSize.checkedCount, $nativeSize.nonExemptCount, $nativeSize.exemptCount, $nativeSize.overLimitCount, $nativeSize.declaredMismatchCount, $nativeSize.maxNonExempt.path, $nativeSize.maxNonExempt.length)
Write-Output ('cache target files={0} bytes={1} latest={2}' -f $cacheBefore.target.files, $cacheBefore.target.bytes, $cacheBefore.target.latestWriteTimeUtc)

if ($sync.missingSourceCount -ne 0 -or $verify.missingCount -ne 0 -or $verify.extraCount -ne 0 -or $verify.hashMismatchCount -ne 0 -or $nativeSize.overLimitCount -ne 0 -or $nativeSize.declaredMismatchCount -ne 0) {
    exit 1
}
