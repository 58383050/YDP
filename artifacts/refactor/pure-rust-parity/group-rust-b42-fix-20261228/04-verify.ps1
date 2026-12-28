$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b42-fix-20261228'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 14), $utf8NoBom)
    Write-Output ('wrote ' + $path)
}
function Get-Sha256([string]$path) {
    (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToUpperInvariant()
}
function Read-Json([string]$name) {
    Get-Content -LiteralPath (Join-Path $ev $name) -Encoding utf8 -Raw | ConvertFrom-Json
}
function Normalize-Listeners($value) {
    $list = @()
    if ($null -eq $value) { return @() }
    foreach ($item in @($value)) {
        if ($null -ne $item -and (@($item.PSObject.Properties.Name) -contains 'localPort')) {
            $list += $item
        }
    }
    return @($list)
}

$pre = Read-Json 'prestate.json'
$post = Read-Json 'poststate.json'
$runnerAfterSync = Read-Json 'runner-after.json'
$verifySync = Read-Json 'sync-verification.json'

$postMap = @{}
foreach ($f in $post.runnerNative) { $postMap[$f.path] = $f }
$missing = @()
$hashDiff = @()
$syncPaths = @{}
foreach ($f in $runnerAfterSync) {
    $syncPaths[$f.path] = $true
    if (-not $postMap.ContainsKey($f.path)) { $missing += $f.path; continue }
    if ($postMap[$f.path].sha256 -ne $f.sha256 -or $postMap[$f.path].length -ne $f.length) {
        $hashDiff += [ordered]@{ path = $f.path; sync = $f.sha256; post = $postMap[$f.path].sha256 }
    }
}
$extras = @($post.runnerNative | Where-Object { -not $syncPaths.ContainsKey($_.path) } | ForEach-Object { $_.path })

$targetEqual = ($pre.target.files -eq $post.target.files) -and ($pre.target.bytes -eq $post.target.bytes) -and ($pre.target.latestWriteTimeUtc -eq $post.target.latestWriteTimeUtc)
$dbEqual = ($pre.productionDb.exists -eq $post.productionDb.exists) -and ($pre.productionDb.length -eq $post.productionDb.length) -and ($pre.productionDb.lastWriteTimeUtc -eq $post.productionDb.lastWriteTimeUtc)

$preGit = @($pre.nativeGitStatus | ForEach-Object { $_.ToString() })
$postGit = @($post.nativeGitStatus | ForEach-Object { $_.ToString() })
$gitEqual = (($preGit -join "`n") -eq ($postGit -join "`n"))
$gitOnlyPre = @($preGit | Where-Object { $postGit -notcontains $_ })
$gitOnlyPost = @($postGit | Where-Object { $preGit -notcontains $_ })

$preListeners = Normalize-Listeners $pre.port3001Listeners
$postListeners = Normalize-Listeners $post.port3001Listeners
$prePort = (@($preListeners | ForEach-Object { "$($_.localAddress)|$($_.localPort)|$($_.owningProcess)" }) | Sort-Object) -join ';'
$postPort = (@($postListeners | ForEach-Object { "$($_.localAddress)|$($_.localPort)|$($_.owningProcess)" }) | Sort-Object) -join ';'
$portEqual = ($prePort -eq $postPort)

$scopeRows = @()
foreach ($row in Get-Content -Encoding utf8 -LiteralPath (Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b42-fix.txt')) {
    if ([string]::IsNullOrWhiteSpace($row)) { continue }
    $clean = $row.TrimStart([char]0xFEFF)
    $idx = $clean.LastIndexOf(' ')
    $rel = $clean.Substring(0, $idx).Trim()
    $declared = [int64]$clean.Substring($idx + 1).Trim()
    $src = Join-Path $repo $rel
    $dst = Join-Path $runner $rel
    $srcLen = (Get-Item -LiteralPath $src).Length
    $dstLen = (Get-Item -LiteralPath $dst).Length
    $srcHash = Get-Sha256 $src
    $dstHash = Get-Sha256 $dst
    $scopeRows += [ordered]@{
        path = $rel
        declared = $declared
        sourceLength = $srcLen
        runnerLength = $dstLen
        hashEqual = ($srcHash -eq $dstHash)
        declaredEqual = ($srcLen -eq $declared -and $dstLen -eq $declared)
    }
}
$scopeBad = @($scopeRows | Where-Object { -not $_.hashEqual -or -not $_.declaredEqual })

$concurrentFiles = @()
foreach ($line in $gitOnlyPost) {
    $rel = $line.Substring(3).Trim()
    $full = Join-Path $repo $rel
    if (Test-Path -LiteralPath $full -PathType Leaf) {
        $fi = Get-Item -LiteralPath $full
        $concurrentFiles += [ordered]@{ path = $rel; length = $fi.Length; lastWriteTimeUtc = $fi.LastWriteTimeUtc.ToString('o') }
    }
}

$verification = [ordered]@{
    capturedAtUtc            = (Get-Date).ToUniversalTime().ToString('o')
    runnerNativeCount        = @($post.runnerNative).Count
    runnerNativeMissing      = @($missing)
    runnerNativeExtras       = @($extras)
    runnerNativeHashDiffs    = @($hashDiff)
    runnerNativeEqual        = ($missing.Count -eq 0 -and $hashDiff.Count -eq 0 -and $extras.Count -eq 0)
    targetBefore             = $pre.target
    targetAfter              = $post.target
    targetRawEqual           = $targetEqual
    parityTargetBefore       = $pre.parityTarget
    parityTargetAfter        = $post.parityTarget
    productionDbBefore       = $pre.productionDb
    productionDbAfter        = $post.productionDb
    productionDbRawEqual     = $dbEqual
    nativeGitStatusEqual     = $gitEqual
    nativeGitStatusOnlyBefore = @($gitOnlyPre)
    nativeGitStatusOnlyAfter  = @($gitOnlyPost)
    concurrentWorkspaceFiles = @($concurrentFiles)
    port3001Before           = @($preListeners)
    port3001After            = @($postListeners)
    port3001Equal            = $portEqual
    scopeRecheckCount        = $scopeRows.Count
    scopeRecheckBadCount     = $scopeBad.Count
    scopeRecheckBad          = @($scopeBad)
    syncVerification         = $verifySync
}
Write-Json 'verification.json' $verification

Write-Output ('runnerNative={0} equal={1} missing={2} extras={3} hashDiffs={4}' -f $verification.runnerNativeCount, $verification.runnerNativeEqual, $missing.Count, $extras.Count, $hashDiff.Count)
Write-Output ('targetRawEqual={0} productionDbRawEqual={1} nativeGitStatusEqual={2} port3001Equal={3} scopeBad={4}' -f $targetEqual, $dbEqual, $gitEqual, $portEqual, $scopeBad.Count)
Write-Output ('target files {0}->{1} bytes {2}->{3}' -f $pre.target.files, $post.target.files, $pre.target.bytes, $post.target.bytes)
Write-Output ('parityTarget files {0}->{1} bytes {2}->{3}' -f $pre.parityTarget.files, $post.parityTarget.files, $pre.parityTarget.bytes, $post.parityTarget.bytes)
Write-Output ('db length {0}->{1} mtime {2}->{3}' -f $pre.productionDb.length, $post.productionDb.length, $pre.productionDb.lastWriteTimeUtc, $post.productionDb.lastWriteTimeUtc)
Write-Output ('port3001 before=[{0}] after=[{1}]' -f $prePort, $postPort)
Write-Output ('gitOnlyPost count={0}' -f $gitOnlyPost.Count)
foreach ($c in $concurrentFiles) { Write-Output ('CONCURRENT {0} len={1} mtime={2}' -f $c.path, $c.length, $c.lastWriteTimeUtc) }

if (-not $verification.runnerNativeEqual -or -not $targetEqual -or -not $dbEqual -or -not $portEqual -or $scopeBad.Count -ne 0) {
    exit 1
}
