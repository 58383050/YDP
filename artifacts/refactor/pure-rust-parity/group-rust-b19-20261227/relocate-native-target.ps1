$ErrorActionPreference = 'Stop'

$repo = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b19-20261227'
$logs = Join-Path $ev 'logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

function Get-Sha256([string]$p) {
    (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToUpperInvariant()
}

function Write-Json([string]$name, $obj) {
    $path = Join-Path $ev $name
    [System.IO.File]::WriteAllText($path, ($obj | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output "wrote $path"
}

$src = Join-Path $runner 'native\target'
$dst = Join-Path $runner 'target'

# Verify all sync-verification extras live under native/target
$verify = Get-Content -LiteralPath (Join-Path $ev 'sync-verification.json') -Raw -Encoding utf8 | ConvertFrom-Json
$outside = @($verify.extras | Where-Object { $_ -notlike 'native/target/*' })
if ($outside.Count -gt 0) {
    throw "extras outside native/target: $($outside -join ', ')"
}
if (-not (Test-Path -LiteralPath $src)) { throw 'native/target missing' }
if (Test-Path -LiteralPath $dst) { throw 'runner/target already exists' }

# Pre-relocation native-l0 probe (expected: 206 rows OK, then unlisted failure)
$l0 = Join-Path $runner 'tmp\pure-rust-parity-target\release\native-l0.exe'
$scope = Join-Path $repo 'artifacts\refactor\pure-rust-parity\scope-b19.txt'
$probeOut = Join-Path $logs 'native-l0-before-relocation.stdout.log'
$probeErr = Join-Path $logs 'native-l0-before-relocation.stderr.log'
$p = Start-Process -FilePath $l0 -ArgumentList ('"' + $scope + '"') -WorkingDirectory $runner -NoNewWindow -PassThru -Wait -RedirectStandardOutput $probeOut -RedirectStandardError $probeErr
$probe = [ordered]@{
    exitCode     = $p.ExitCode
    okLineCount  = @(Get-Content -LiteralPath $probeOut -Encoding utf8 | Where-Object { $_ -match ' OK$' }).Count
    errorLine    = @(Get-Content -LiteralPath $probeErr -Encoding utf8 | Select-Object -First 1) -join ''
    stdoutLog    = $probeOut
    stderrLog    = $probeErr
}
Write-Json 'native-l0-before-relocation.json' $probe

# Pre-relocation hashes of every file under native/target
$beforeFiles = @(Get-ChildItem -LiteralPath $src -Recurse -File | ForEach-Object {
    [pscustomobject]@{
        path   = $_.FullName.Substring($src.Length + 1).Replace('\', '/')
        length = $_.Length
        sha256 = Get-Sha256 $_.FullName
    }
} | Sort-Object path)
$beforeTotal = ($beforeFiles | Measure-Object length -Sum).Sum
Write-Json 'native-target-before-relocation.json' ([ordered]@{
    sourceDir = $src
    fileCount = $beforeFiles.Count
    totalBytes = $beforeTotal
    files = $beforeFiles
})

# Relocate (preserve all bytes; same volume rename)
Move-Item -LiteralPath $src -Destination $dst
Write-Output "moved $src -> $dst"

# Post-relocation hashes and equality check
$afterFiles = @(Get-ChildItem -LiteralPath $dst -Recurse -File | ForEach-Object {
    [pscustomobject]@{
        path   = $_.FullName.Substring($dst.Length + 1).Replace('\', '/')
        length = $_.Length
        sha256 = Get-Sha256 $_.FullName
    }
} | Sort-Object path)
$beforeMap = @{}
foreach ($f in $beforeFiles) { $beforeMap[$f.path] = $f.sha256 }
$afterMap = @{}
foreach ($f in $afterFiles) { $afterMap[$f.path] = $f.sha256 }
$mismatch = @()
foreach ($k in $beforeMap.Keys) {
    if (-not $afterMap.ContainsKey($k) -or $afterMap[$k] -ne $beforeMap[$k]) { $mismatch += $k }
}
$extra = @($afterMap.Keys | Where-Object { -not $beforeMap.ContainsKey($_) })
$afterTotal = ($afterFiles | Measure-Object length -Sum).Sum
Write-Json 'native-target-after-relocation.json' ([ordered]@{
    destinationDir = $dst
    sourceRemoved  = (-not (Test-Path -LiteralPath $src))
    fileCount      = $afterFiles.Count
    totalBytes     = $afterTotal
    missingOrChanged = $mismatch
    unexpectedExtra  = $extra
    files          = $afterFiles
})

# Post-relocation sync verification (runner native tree)
$parsed = @(Get-Content -Encoding utf8 -LiteralPath $scope | Where-Object { $_.Trim() -ne '' } | ForEach-Object {
    $clean = $_.TrimStart([char]0xFEFF)
    $idx = $clean.LastIndexOf(' ')
    [pscustomobject]@{ path = $clean.Substring(0, $idx).Trim(); declared = [int64]$clean.Substring($idx + 1).Trim() }
})
$scopeSet = @{}; foreach ($r in $parsed) { $scopeSet[$r.path] = $true }
$runnerNative = @(Get-ChildItem -LiteralPath (Join-Path $runner 'native') -Recurse -File | ForEach-Object {
    [pscustomobject]@{
        path   = $_.FullName.Substring($runner.Length + 1).Replace('\', '/')
        length = $_.Length
        sha256 = Get-Sha256 $_.FullName
    }
} | Sort-Object path)
$extras = @($runnerNative | Where-Object { -not $scopeSet.ContainsKey($_.path) } | ForEach-Object { $_.path })
$missing = @($parsed | Where-Object { -not (Test-Path -LiteralPath (Join-Path $runner ($_.path.Replace('/', '\')))) } | ForEach-Object { $_.path })
$hashMismatches = @()
$files = @()
foreach ($r in $parsed) {
    $s = Join-Path $repo ($r.path.Replace('/', '\'))
    $d = Join-Path $runner ($r.path.Replace('/', '\'))
    $sh = Get-Sha256 $s; $dh = Get-Sha256 $d
    $files += [pscustomobject]@{ path = $r.path; sha256 = $sh; match = ($sh -eq $dh) }
    if ($sh -ne $dh) { $hashMismatches += $r.path }
}
Write-Json 'sync-verification-post-relocation.json' ([ordered]@{
    scopeCount        = $parsed.Count
    runnerFileCount   = $runnerNative.Count
    missingCount      = $missing.Count
    extraCount        = $extras.Count
    hashMismatchCount = $hashMismatches.Count
    missing           = $missing
    extras            = $extras
    hashMismatches    = $hashMismatches
    files             = $files
})

Write-Output ("relocated: files={0} bytes={1} missingOrChanged={2} extra={3}" -f $afterFiles.Count, $afterTotal, $mismatch.Count, $extra.Count)
Write-Output ("native tree: count={0} missing={1} extras={2} mismatches={3}" -f $runnerNative.Count, $missing.Count, $extras.Count, $hashMismatches.Count)
Write-Output ("l0 probe before relocation: exit={0} okLines={1}" -f $probe.exitCode, $probe.okLineCount)
