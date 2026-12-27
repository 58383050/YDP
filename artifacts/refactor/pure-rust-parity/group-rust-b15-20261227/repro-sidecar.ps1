$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b15-20261227'
$bin = Join-Path $runner 'tmp\pure-rust-parity-target\release\r275-lab.exe'
$migrations = Join-Path $workspace 'src\server\db\migrations'
$root = Join-Path $runner ('tmp\b15-sidecar-repro-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Force -Path $root | Out-Null

function Invoke-Lab([string]$id, [string[]]$arguments) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $stdout = Join-Path $root "$id.stdout.txt"
    $stderr = Join-Path $root "$id.stderr.txt"
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $bin -ArgumentList $argLine -WorkingDirectory $root -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $sw.Stop()
    [ordered]@{
        id         = $id
        args       = $arguments
        exitCode   = $p.ExitCode
        durationMs = [int]$sw.ElapsedMilliseconds
        stdout     = (Get-Content -LiteralPath $stdout -Raw -Encoding utf8 -ErrorAction SilentlyContinue)
        stderr     = (Get-Content -LiteralPath $stderr -Raw -Encoding utf8 -ErrorAction SilentlyContinue)
    }
}

function Get-Tree([string]$dir) {
    @(Get-ChildItem -LiteralPath $dir -Recurse -File -Force -ErrorAction SilentlyContinue | ForEach-Object {
        [ordered]@{
            path   = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
            length = $_.Length
        }
    } | Sort-Object { $_.path })
}

$steps = @()
$steps += Invoke-Lab 'seed' @('seed', $migrations)
$steps += Invoke-Lab 'backup-chosen' @('storage', 'backup', 'chosen.db')
$steps += Invoke-Lab 'backup-latest' @('storage', 'backup', 'latest.db')
Set-Content -LiteralPath (Join-Path $root 'sample.db-journal') -Value 'journal' -NoNewline -Encoding ascii
$treeBeforeSwitch = Get-Tree $root

$locked = [System.IO.File]::Open((Join-Path $root 'sample.db'), [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::None)
try {
    $switchStep = Invoke-Lab 'switch' @('headless', '--restore', 'chosen.db', 'safety')
} finally {
    $locked.Dispose()
}
$steps += $switchStep
$treeAfterSwitch = Get-Tree $root

$headlessStep = Invoke-Lab 'headless-after' @('headless')
$steps += $headlessStep
$checkStep = Invoke-Lab 'check-after' @('storage', 'check')
$steps += $checkStep
$treeAfterHeadless = Get-Tree $root

$record = [ordered]@{
    root               = $root
    steps              = $steps
    treeBeforeSwitch   = $treeBeforeSwitch
    treeAfterSwitch    = $treeAfterSwitch
    treeAfterHeadless  = $treeAfterHeadless
}
[System.IO.File]::WriteAllText(
    (Join-Path $ev 'repro-sidecar.json'),
    ($record | ConvertTo-Json -Depth 10),
    (New-Object System.Text.UTF8Encoding($false))
)

Write-Output ("switchExit={0} headlessExit={1} checkExit={2}" -f $switchStep.exitCode, $headlessStep.exitCode, $checkStep.exitCode)
Write-Output ("afterSwitchFiles={0}" -f (($treeAfterSwitch | ForEach-Object { $_.path + ':' + $_.length }) -join ', '))
Remove-Item -LiteralPath $root -Recurse -Force
