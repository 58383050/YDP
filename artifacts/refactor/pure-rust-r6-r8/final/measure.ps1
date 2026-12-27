function Measure-Frames($log) { $raw=Get-Content $log -Encoding utf8; foreach($prefix in @('pixel ','frame_us=')){ $times=@($raw | Where-Object {$_.StartsWith($prefix)} | ForEach-Object {[double]($_.Substring($prefix.Length).Split(' ')[0])}); if ($times.Count -le 1){continue}; $d=@(for($i=1;$i -lt $times.Length;$i++){($times[$i]-$times[$i-1])/1000}) | Sort-Object; [pscustomobject]@{source=$prefix;gt16_67=@($d|Where-Object {$_ -gt 16.67}).Count; n=$d.Count; fps=[math]::Round(1e6*$d.Count/($times[-1]-$times[0]),3); p50=$d[[math]::Ceiling(.5*$d.Count)-1]; p95=$d[[math]::Ceiling(.95*$d.Count)-1]; p99=$d[[math]::Ceiling(.99*$d.Count)-1]; max=$d[-1]; ge8=@($d | Where-Object {$_ -ge 8}).Count } } }
function Measure-Display($log){
$t=Get-Content $log -Encoding utf8; $hz=[double](($t | Where-Object {$_ -match '^display_hz='}) -replace 'display_hz=','')
$prior=0;$dupe=0;$unequal=0;$frames=0;$skips=0;$holes=0;$first=0;$unmapped=0
$d=@(foreach ($s in $t) {if(!$s.StartsWith("display ")){continue};$r=$s.Split(' '); $time=[long]$r[1]; $frame=[int]$r[2]; $tick=[int]$r[3]; if(!$frame){$unmapped++; continue}; if($r[3] -ne $r[4]){$unequal++}; if($frame -eq $frames){$dupe++;continue}; if($prior){$holes+=($frame-$frames-1);$skips+=($tick-$prtick-1);($time-$prior)*1000/$hz} else {$first=$time};$prior=$time;$frames=$frame;$prtick=$tick}) | Sort-Object
[pscustomobject]@{frames=$frames;gt16_67=@($d|Where-Object {$_ -gt 16.67}).Count;n=$d.Count;fps=$hz*$d.Count/($prior-$first); p50=$d[[math]::Ceiling(.5*$d.Count)-1];p95=$d[[math]::Ceiling(.95*$d.Count)-1];p99=$d[[math]::Ceiling(.99*$d.Count)-1];max=$d[-1];ge8=@($d|Where-Object {$_ -ge 8}).Count;dupes=$dupe;unmapped=$unmapped;unequal=$unequal;holes=$holes;skips=$skips}
}; 
function Read-Quantiles($values){
    $ordered=@($values|Sort-Object)
    if (!$ordered.Count){throw "empty series"}
    $n=$ordered.Count
    [ordered]@{n=$n;min=$ordered[0];p50=$ordered[[math]::Ceiling(.50*$n)-1];p95=$ordered[[math]::Ceiling(.95*$n)-1];p99=$ordered[[math]::Ceiling(.99*$n)-1];max=$ordered[-1]}
}
function Read-Start($file){
    $lines=Get-Content -Encoding UTF8 $file
    $samples=@($lines | Where-Object {$_ -match '^client_us='} | ForEach-Object {[double]($_ -replace '^client_us=','')/1000})
    $dib=@($lines | Where-Object {$_ -match '^dib_us='} | ForEach-Object {[double](($_ -split ' ')[0] -replace 'dib_us=','')/1000})
    $entries=@(foreach($s in $lines){
      if($s -match 'before_unix_us=(\d+)'){$t0=[long]$Matches[1]}
      if($s -match 'entry_unix_us=(\d+)'){([long]$Matches[1]-$t0)/1000}
    })
    [ordered]@{screen=Read-Quantiles $samples;ge200=@($samples|Where-Object {$_ -ge 200}).Count;entry=Read-Quantiles $entries;dib=Read-Quantiles $dib;ok=@($lines|Where-Object {$_ -match 'exit=exit code: 0 sampled=true visible=true'}).Count}
}
function Read-Memory($path,$first,$last){
    $mem=@(Get-Content $path -Encoding UTF8 | Where-Object {$_.StartsWith("mem ")} | ForEach-Object {$line=$_ -split " "; if([long]$line[1] -ge $first*1000 -and [long]$line[1] -lt ($last+1)*1000){[pscustomobject]@{ws=[long]$line[2]/1MB;private=[long]$line[3]/1MB;peak=[long]$line[4]/1MB}}})
    [ordered]@{ws=Read-Quantiles $mem.ws;private=Read-Quantiles $mem.private;peak=($mem.peak|Measure-Object -Maximum).Maximum}
}

function Read-Screen($file){
    $trace=@(Get-Content $file -Encoding UTF8|Where-Object {$_.StartsWith('pixel ')})
    $prior=-1; $miss=0; $errors=0
    foreach($line in $trace){
        $code=[int]($line.Split(' ')[2])
        $red=$code % 256
        $green=[math]::Floor($code/256)
        $lo=[math]::Round(($red-16)/14)
        $hi=[math]::Round(($green-16)/14)
        if([math]::Abs($red-16-14*$lo) -gt 1 -or [math]::Abs($green-16-14*$hi) -gt 1){$errors++}
        $seq=$lo+16*$hi
        if($prior -ge 0){$miss+=($seq-$prior+255)%256}
        $prior=$seq
    }
    [ordered]@{points=$trace.Count;skippedModulo256=$miss;invalid=$errors}
}
$log="$PSScriptRoot/bench.txt"
$raw=Get-Content -Encoding UTF8 $log
$frames=@($raw|Where-Object { $_ -match '^frame_us=' })
$done=@($raw|Where-Object { $_ -match '^uploads=' })
if ($done.Count -ne 1 -or $done[0] -notmatch 'scroll_frames=(\d+)' -or [int]$Matches[1] -ne $frames.Count -or
    $raw -notcontains 'returned_visible=true marker_after=None' -or $raw -notcontains 'exit=exit code: 0 sampled=true visible=true' -or
    !(Select-String -Path "$PSScriptRoot/bench-status.txt" -Pattern '^exit=0 ')){
    throw 'incomplete or duplicate session'
}
if ((Read-Start "$PSScriptRoot/flashes.txt").ok -ne 10) {throw 'invalid flash runs'}
[ordered]@{
    newBinary=Read-Start "$PSScriptRoot/../integrated-first.txt"
    first=Read-Start "$PSScriptRoot/first.txt"
    launches=Read-Start "$PSScriptRoot/flashes.txt"
    pre=Read-Memory $log 62 75
    post=Read-Memory $log 197 210
    all=Read-Memory $log 1 210
    intervals=Measure-Frames $log
    hardware=Measure-Display $log
    marker=Read-Screen $log
}|ConvertTo-Json -Depth 6
