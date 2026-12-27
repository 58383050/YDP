$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$workspace = 'D:\program files\tools\codeg-YDP'
$runner = 'D:\tmp\r275-l2-runner'
$ev = Join-Path $workspace 'artifacts\refactor\pure-rust-parity\group-rust-b15-20261227'
$bin = Join-Path $runner 'tmp\pure-rust-parity-target\release\r275-lab.exe'
$migrations = Join-Path $workspace 'src\server\db\migrations'

function Invoke-Lab([string]$root, [string]$id, [string[]]$arguments) {
    $stdout = Join-Path $root "$id.stdout.txt"
    $stderr = Join-Path $root "$id.stderr.txt"
    $argLine = ($arguments | ForEach-Object {
        if ($_ -match '\s') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $p = Start-Process -FilePath $bin -ArgumentList $argLine -WorkingDirectory $root -NoNewWindow -PassThru -Wait -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    [ordered]@{
        id       = $id
        args     = $arguments
        exitCode = $p.ExitCode
        stdout   = (Get-Content -LiteralPath $stdout -Raw -Encoding utf8 -ErrorAction SilentlyContinue)
        stderr   = (Get-Content -LiteralPath $stderr -Raw -Encoding utf8 -ErrorAction SilentlyContinue)
    }
}

function New-Case([string]$name) {
    $root = Join-Path $runner ("tmp\b15-variant-$name-" + [guid]::NewGuid().ToString('N').Substring(0, 6))
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    Invoke-Lab $root 'seed' @('seed', $migrations) | Out-Null
    Invoke-Lab $root 'backup-chosen' @('storage', 'backup', 'chosen.db') | Out-Null
    Invoke-Lab $root 'backup-latest' @('storage', 'backup', 'latest.db') | Out-Null
    Set-Content -LiteralPath (Join-Path $root 'sample.db-journal') -Value 'journal' -NoNewline -Encoding ascii
    $locked = [System.IO.File]::Open((Join-Path $root 'sample.db'), [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::None)
    try {
        $switch = Invoke-Lab $root 'switch' @('headless', '--restore', 'chosen.db', 'safety')
    } finally {
        $locked.Dispose()
    }
    return [pscustomobject]@{ name = $name; root = $root; switch = $switch }
}

$cases = @()

foreach ($variant in @(
    @{ name = 'remove-shm-wal'; remove = @('sample.db-shm', 'sample.db-wal') },
    @{ name = 'remove-journal'; remove = @('sample.db-journal') },
    @{ name = 'remove-all-three'; remove = @('sample.db-journal', 'sample.db-shm', 'sample.db-wal') },
    @{ name = 'remove-none'; remove = @() }
)) {
    $c = New-Case $variant.name
    foreach ($f in $variant.remove) {
        $p = Join-Path $c.root $f
        if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force }
    }
    $headless = Invoke-Lab $c.root 'headless' @('headless')
    $cases += [ordered]@{
        name         = $variant.name
        removed      = $variant.remove
        switchExit   = $c.switch.exitCode
        headlessExit = $headless.exitCode
        headlessOut  = $headless.stdout
        headlessErr  = $headless.stderr
    }
    Remove-Item -LiteralPath $c.root -Recurse -Force
}

[System.IO.File]::WriteAllText(
    (Join-Path $ev 'repro-variants.json'),
    ($cases | ConvertTo-Json -Depth 8),
    (New-Object System.Text.UTF8Encoding($false))
)
foreach ($c in $cases) {
    Write-Output ("{0}: switch={1} headless={2} err={3}" -f $c.name, $c.switchExit, $c.headlessExit, ($c.headlessErr -replace "`r?`n", ' ').Trim())
}
