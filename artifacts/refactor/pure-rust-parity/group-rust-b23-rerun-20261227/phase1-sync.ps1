$ErrorActionPreference = 'Stop'

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$scopeRel = 'artifacts/refactor/pure-rust-parity/scope-b23.txt'
$scopePath = Join-Path $repo $scopeRel
$outDir = Join-Path $repo 'artifacts/refactor/pure-rust-parity/group-rust-b23-rerun-20261227'
$logDir = Join-Path $outDir 'logs'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Get-Sha256([string]$p) {
    (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $outDir $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output "wrote $path"
}

function Get-TreeSnapshot([string]$root) {
    if (-not (Test-Path -LiteralPath $root)) { return [ordered]@{ path = $root; exists = $false; files = 0; bytes = 0 } }
    $items = @(Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue)
    $bytes = ($items | Measure-Object -Property Length -Sum).Sum
    if ($null -eq $bytes) { $bytes = 0 }
    [ordered]@{ path = $root; exists = $true; files = $items.Count; bytes = [int64]$bytes }
}

function Get-NativeTree([string]$root) {
    if (-not (Test-Path -LiteralPath $root)) { return @() }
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

function Parse-Scope([string]$path) {
    $rows = @(Get-Content -Encoding utf8 -LiteralPath $path | Where-Object { $_.Trim() -ne '' })
    $parsed = @()
    foreach ($row in $rows) {
        $clean = $row.TrimStart([char]0xFEFF)
        $idx = $clean.LastIndexOf(' ')
        if ($idx -lt 1) { throw "bad scope row: $row" }
        $name = $clean.Substring(0, $idx).Trim()
        $bytes = [int64]$clean.Substring($idx + 1).Trim()
        $parsed += [pscustomobject]@{ path = $name; declared = $bytes }
    }
    return $parsed
}

$parsed = Parse-Scope $scopePath
$scopeSha256 = Get-Sha256 $scopePath

# --- prestate ---
$dbPath = Join-Path $repo '.data\r275.db'
$dbInfo = if (Test-Path -LiteralPath $dbPath) {
    $fi = Get-Item -LiteralPath $dbPath
    [ordered]@{
        exists           = $true
        length           = $fi.Length
        lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o')
        sha256           = Get-Sha256 $dbPath
    }
} else {
    [ordered]@{ exists = $false }
}
$listeners = @(Get-NetTCPConnection -State Listen -LocalPort 3001 -ErrorAction SilentlyContinue |
    ForEach-Object { [ordered]@{ localAddress = $_.LocalAddress; localPort = $_.LocalPort; owningProcess = $_.OwningProcess } })
$gitStatus = @(& git -C $repo status --short --branch)
$cacheTarget = Get-TreeSnapshot (Join-Path $runner 'target')
$cacheParity = Get-TreeSnapshot (Join-Path $runner 'tmp\pure-rust-parity-target')
$cacheBefore = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    target        = $cacheTarget
    parityTarget  = $cacheParity
}
Write-Json 'cache-before.json' $cacheBefore
$prestate = [ordered]@{
    capturedAtUtc     = (Get-Date).ToUniversalTime().ToString('o')
    cwd               = $repo
    runner            = $runner
    scope             = $scopePath
    scopeCount        = $parsed.Count
    scopeSha256       = $scopeSha256
    gitStatusShort    = $gitStatus
    productionDb      = $dbInfo
    port3001Listeners = $listeners
    caches            = $cacheBefore
}
Write-Json 'prestate.json' $prestate

# --- scope summary ---
$groups = $parsed | Group-Object path
$dups = @($groups | Where-Object { $_.Count -gt 1 } | ForEach-Object { $_.Name })
$prevScopePath = Join-Path $repo 'artifacts/refactor/pure-rust-parity/scope-b22.txt'
$prevScope = if (Test-Path -LiteralPath $prevScopePath) { @(Parse-Scope $prevScopePath) } else { @() }
$prevMap = @{}; foreach ($r in $prevScope) { $prevMap[$r.path] = $r.declared }
$currMap = @{}; foreach ($r in $parsed) { $currMap[$r.path] = $r.declared }
$addedPaths = @($parsed | Where-Object { -not $prevMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$removedPaths = @($prevScope | Where-Object { -not $currMap.ContainsKey($_.path) } | ForEach-Object { $_.path })
$declaredChanged = @($parsed | Where-Object { $prevMap.ContainsKey($_.path) -and $prevMap[$_.path] -ne $_.declared } | ForEach-Object { [ordered]@{ path = $_.path; before = $prevMap[$_.path]; after = $_.declared } })
$scopeSummary = [ordered]@{
    scopeCount      = $parsed.Count
    uniquePathCount = @($parsed | Select-Object -ExpandProperty path -Unique).Count
    duplicateCount  = $dups.Count
    duplicates      = $dups
    scopeSha256     = $scopeSha256
    comparedTo      = 'scope-b22.txt'
    addedCount      = $addedPaths.Count
    added           = $addedPaths
    removedCount    = $removedPaths.Count
    removed         = $removedPaths
    declaredChangedCount = $declaredChanged.Count
    declaredChanged = $declaredChanged
}
Write-Json 'scope-summary.json' $scopeSummary

# --- candidate hashes before ---
$candidateBefore = @()
foreach ($r in $parsed) {
    $p = Join-Path $repo ($r.path.Replace('/', '\'))
    if (Test-Path -LiteralPath $p) {
        $fi = Get-Item -LiteralPath $p
        $candidateBefore += [pscustomobject]@{ path = $r.path; length = $fi.Length; sha256 = Get-Sha256 $p }
    } else {
        $candidateBefore += [pscustomobject]@{ path = $r.path; length = $null; sha256 = $null }
    }
}
Write-Json 'candidate-hashes-before.json' ([ordered]@{ count = $candidateBefore.Count; files = $candidateBefore })

# --- runner before ---
$runnerBefore = Get-NativeTree (Join-Path $runner 'native')
Write-Json 'runner-before.json' ([ordered]@{ count = $runnerBefore.Count; files = $runnerBefore })

# --- incremental sync ---
$copied = @()
$unchanged = @()
$missingSource = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo ($r.path.Replace('/', '\'))
    $dst = Join-Path $runner ($r.path.Replace('/', '\'))
    if (-not (Test-Path -LiteralPath $src)) { $missingSource += $r.path; continue }
    $srcHash = Get-Sha256 $src
    if ((Test-Path -LiteralPath $dst) -and ((Get-Sha256 $dst) -eq $srcHash)) {
        $unchanged += $r.path
        continue
    }
    $dir = Split-Path -Parent $dst
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Copy-Item -LiteralPath $src -Destination $dst -Force
    $copied += $r.path
}
$sync = [ordered]@{
    fixedRunner    = $runner
    scopeCount     = $parsed.Count
    copiedCount    = $copied.Count
    unchangedCount = $unchanged.Count
    missingSource  = $missingSource
    copied         = $copied
    unchanged      = $unchanged
}
Write-Json 'sync.json' $sync

# --- sync verification ---
$runnerAfterSync = Get-NativeTree (Join-Path $runner 'native')
$scopeSet = @{}
foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$missing = @()
$hashMismatches = @()
$files = @()
foreach ($r in $parsed) {
    $src = Join-Path $repo ($r.path.Replace('/', '\'))
    $dst = Join-Path $runner ($r.path.Replace('/', '\'))
    if (-not (Test-Path -LiteralPath $dst)) { $missing += $r.path; continue }
    $sh = Get-Sha256 $src
    $dh = Get-Sha256 $dst
    $files += [pscustomobject]@{ path = $r.path; sha256 = $sh; match = ($sh -eq $dh) }
    if ($sh -ne $dh) { $hashMismatches += $r.path }
}
$extras = @($runnerAfterSync | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$verify = [ordered]@{
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerAfterSync.Count
    missingCount      = $missing.Count
    extraCount        = $extras.Count
    hashMismatchCount = $hashMismatches.Count
    missing           = $missing
    extras            = $extras
    hashMismatches    = $hashMismatches
    files             = $files
}
Write-Json 'sync-verification.json' $verify

# --- native size scan ---
$limit = 20000
$sizeFiles = @()
foreach ($r in $parsed) {
    $p = Join-Path $runner ($r.path.Replace('/', '\'))
    $len = (Get-Item -LiteralPath $p).Length
    $exempt = ($r.path -eq 'native/Cargo.lock')
    $sizeFiles += [pscustomobject]@{
        path            = $r.path
        length          = $len
        declared        = $r.declared
        exempt          = $exempt
        ok              = ($exempt -or ($len -le $limit))
        declaredMatches = ($len -eq $r.declared)
    }
}
$nonExempt = @($sizeFiles | Where-Object { -not $_.exempt })
$exemptFiles = @($sizeFiles | Where-Object { $_.exempt })
$overLimit = @($sizeFiles | Where-Object { -not $_.ok })
$declaredMismatch = @($sizeFiles | Where-Object { -not $_.declaredMatches })
$maxNonExempt = $nonExempt | Sort-Object length -Descending | Select-Object -First 1
$newFiles = @($sizeFiles | Where-Object { -not $prevMap.ContainsKey($_.path) })
$maxNew = $newFiles | Sort-Object length -Descending | Select-Object -First 1
$sizeReport = [ordered]@{
    limitBytes            = $limit
    checkedCount          = $sizeFiles.Count
    nonExemptCount        = $nonExempt.Count
    exemptCount           = $exemptFiles.Count
    overLimitCount        = $overLimit.Count
    declaredMismatchCount = $declaredMismatch.Count
    maxNonExempt          = $maxNonExempt
    newModuleCount        = $newFiles.Count
    maxNewModule          = $maxNew
    newModules            = @($newFiles | Select-Object path, length)
    files                 = $sizeFiles
}
Write-Json 'native-size.json' $sizeReport

Write-Output ("scope={0} unique={1} dup={2} sha256={3}" -f $scopeSummary.scopeCount, $scopeSummary.uniquePathCount, $scopeSummary.duplicateCount, $scopeSummary.scopeSha256)
Write-Output ("scope diff: added={0} removed={1} declaredChanged={2}" -f $addedPaths.Count, $removedPaths.Count, $declaredChanged.Count)
Write-Output ("sync: copied={0} unchanged={1} missingSource={2}" -f $copied.Count, $unchanged.Count, $missingSource.Count)
Write-Output ("verify: runner={0} missing={1} extras={2} mismatches={3}" -f $verify.runnerFileCount, $verify.missingCount, $verify.extraCount, $verify.hashMismatchCount)
Write-Output ("size: checked={0} nonExempt={1} over={2} declaredMismatch={3} maxNonExempt={4}:{5} maxNew={6}:{7}" -f $sizeReport.checkedCount, $sizeReport.nonExemptCount, $sizeReport.overLimitCount, $sizeReport.declaredMismatchCount, $maxNonExempt.path, $maxNonExempt.length, $maxNew.path, $maxNew.length)
Write-Output ("prestate db: exists={0} length={1} sha256={2}" -f $dbInfo.exists, $dbInfo.length, $dbInfo.sha256)
Write-Output ("prestate port3001 listeners: {0}" -f $listeners.Count)
