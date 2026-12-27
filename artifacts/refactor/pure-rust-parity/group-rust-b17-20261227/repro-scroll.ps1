$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repo = 'D:\program files\tools\codeg-YDP'
$ev = Join-Path $repo 'artifacts\refactor\pure-rust-parity\group-rust-b17-20261227'
$lab = 'D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\r275-lab.exe'
$mig = Join-Path $repo 'src\server\db\migrations'
$sqlite = 'D:\SDK\platform-tools\sqlite3.exe'
$repro = 'D:\tmp\r275-b17-repro-3'
if (Test-Path -LiteralPath $repro) { throw "repro directory already exists: $repro" }
New-Item -ItemType Directory -Force -Path $repro | Out-Null

function Invoke-Lab([string[]]$arguments) {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $out = & $lab @arguments 2>&1 | ForEach-Object { $_.ToString() }
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previous
    }
    return [pscustomobject]@{ exitCode = $code; lines = @($out) }
}

Push-Location $repro
& $lab seed $mig | Out-Null
$seedExit = $LASTEXITCODE
$sql = @"
INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed'),(4,'confirmed');
INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Artist 10','current'),(3,'Artist 2','current'),(4,'Artist 5','current'),(3,'MyAlias','alias'),(4,'Disproved','alias');
UPDATE artist_name SET is_falsified=1 WHERE name='Disproved';
INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'P','7301'),(3,'P','73012');
UPDATE crawl_work SET artist_id=2 WHERE work_id IN (42,161);
UPDATE crawl_work SET artist_id=3 WHERE work_id=41;
UPDATE crawl_work SET artist_id=4 WHERE work_id=43;
WITH RECURSIVE n(i) AS (SELECT 5 UNION ALL SELECT i+1 FROM n WHERE i<84) INSERT INTO artist(id,status) SELECT i,'confirmed' FROM n;
INSERT INTO artist_name(artist_id,name,kind) SELECT id,printf('Batch %03d',id),'current' FROM artist WHERE id>=5;
INSERT INTO artist_selection VALUES(84);
"@
$sql | & $sqlite 'sample.db'
$injectExit = $LASTEXITCODE

$prefix = @('headless', 'artists', 'label=画师名 / 别名 / UID', 'paste=Batch', 'label=用户名', 'hover=200,450')

$exact = Invoke-Lab ($prefix + @('scroll=-850', 'absent=Batch 005', 'scroll=1200', 'visible=Batch 005'))

$names = 5..84 | ForEach-Object { 'Batch {0:000}' -f $_ }
function Sweep-Visible([string[]]$extra) {
    $vis = @()
    foreach ($n in $names) {
        $r = Invoke-Lab ($prefix + $extra + @("visible=$n"))
        if ($r.exitCode -eq 0) { $vis += $n }
    }
    return $vis
}

$baseline = Sweep-Visible @()
$afterDown = Sweep-Visible @('scroll=-850')
$afterBack = Sweep-Visible @('scroll=-850', 'scroll=1200')
$afterBackTwice = Sweep-Visible @('scroll=-850', 'scroll=1200', 'scroll=1200')

Pop-Location

$result = [ordered]@{
    capturedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    isolatedDir   = $repro
    seedExit      = $seedExit
    injectExit    = $injectExit
    exactSequence = [ordered]@{
        actions  = $prefix[1..($prefix.Count - 1)] + @('scroll=-850', 'absent=Batch 005', 'scroll=1200', 'visible=Batch 005')
        exitCode = $exact.exitCode
        output   = $exact.lines
    }
    visibleSweep  = [ordered]@{
        baseline                 = $baseline
        after_scroll_minus_850   = $afterDown
        after_plus_1200          = $afterBack
        after_second_plus_1200   = $afterBackTwice
    }
}
$json = $result | ConvertTo-Json -Depth 12
[System.IO.File]::WriteAllText((Join-Path $ev 'repro-scroll.json'), $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("exact exit={0} baseline={1}..{2} afterDown={3}..{4} afterBack={5}..{6} afterBackTwice={7}..{8}" -f $exact.exitCode, $baseline[0], $baseline[-1], $afterDown[0], $afterDown[-1], $afterBack[0], $afterBack[-1], $afterBackTwice[0], $afterBackTwice[-1])
