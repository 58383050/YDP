$ErrorActionPreference="Stop"
$sc=Import-Csv -Encoding utf8 artifacts/acceptance/source-coverage.csv
$ea=Import-Csv -Encoding utf8 artifacts/acceptance/effective-acceptance.csv
$rules=@{}
foreach($s in Get-Content -Encoding utf8 ledger/rules.jsonl){
  $r=$s|ConvertFrom-Json
  $rules.Add([string]$r.seq,$r.id)
}
$refs=@{}
foreach($c in $ea){$refs.Add($c.验收条款ID,@())}
$sourceMap=foreach($item in $sc){
  $id=$item.来源ID
  if($item.来源类别 -eq '原始1120' -and !$rules.ContainsKey($id)){throw "missing seq $id"}
  $targets=@(@($item.有效条款ID,$item.替代条款ID) -split '；'|Where-Object {$_}|Sort-Object -Unique)
  if(!$targets.Count -and $item.处置 -ne '非验收元数据'){throw "unmapped source $id"}
  foreach($target in $targets){
    if(!$refs.ContainsKey($target)){throw "missing EA $target"}
    $refs[$target]+=$id
  }
  [pscustomobject]@{source=$id;rule=$rules[$id];category=$item.来源类别;decision=$item.处置;effective=$item.有效条款ID;substitute=$item.替代条款ID}
}
$sourceMap|Export-Csv -NoTypeInformation -Encoding utf8 "$out/source-links.csv"
$evidence=@{
  '1'='review.rs;gallery.rs'
  '4'='projection.rs'
  'LAT-M04-01'='projection.rs'
  '38'='gallery.rs'
  '46'='storage_package.rs'
  '50'='storage_package.rs'
  '53'='storage_package.rs'
  '80'='download.rs'
  '532'='gallery.rs'
  '637'='gallery.rs'
  '654'='gallery.rs'
  '695'='download.rs'
  '697'='gallery.rs'
  '762'='storage_package.rs'
  '763'='storage_package.rs'
  '764'='storage_package.rs'
  '765'='storage_package.rs'
  '767'='storage_package.rs'
  '768'='storage_package.rs'
  '774'='storage.rs'
  '778'='storage_package.rs'
  '779'='storage_package.rs'
  '780'='storage.rs;storage_package.rs'
  '781'='storage_package.rs'
  '782'='storage_package.rs'
  '783'='storage.rs'
  '784'='storage.rs'
  '1098'='authorization.rs;login.rs'
}
$map=foreach($c in $ea){
  $eaId=$c.验收条款ID
  $sources=$refs[$eaId]
  if(!$sources.Count){throw "EA without source $eaId"}
  $related=@(foreach($source in $sources){if($evidence.ContainsKey($source)){$evidence[$source]}})
  [pscustomobject]@{ea=$eaId;seq=$c.原始规则序号;rule=$c.规则ID;batch=$c.需求模块;sources=$sources -join ';';conditions="effective-acceptance.csv#$eaId";related_suite=$related -join ';';status=if($related.Count){'相关测试，待逐项核对'}else{'尚无逐项替代证据'}}
}
$map|Export-Csv -Encoding utf8 -NoTypeInformation "$out/ea-links.csv"
$srcs=Get-ChildItem tests/e2e -Filter *.spec.* -File -Recurse | Sort-Object FullName
$cwd=(Get-Location).Path
$specs=foreach($spec in $srcs){
   $p=$spec.FullName.Substring($cwd.Length+1).Replace('\','/')
   $lines=@(Select-String -Path $spec.FullName -Encoding UTF8 -Pattern '^\s*test\(')
   $related=switch -Regex ($spec.BaseName -replace '\.spec$',''){
    '^(38-page-input|theme|topbar|654-r13-topbar|532-display-prefs|532-layout-remediation|697-column-preference|622-cover-failure-placeholder|selection|waterfall|preview|preview-keys|24-paging|restart-strict|654-selection-rebuild-top)$' {'gallery.rs;projection.rs';break}
    '^(resolution-filter|blacklist)$' {'projection.rs';break}
    '^review-workbench' {'review.rs';break}
    '^502-data-management' {'gallery.rs;storage_package.rs';break}
    '^(cluster|similarity-subscription)$' {'pairs_round.rs;matrix.rs';break}
    '^(rotate-download|admission)$' {'download.rs';break}
    '^(1098-account-port-binding|1098-port-account-note|1098-pixiv-port-login-forbidden|platform-accounts)$' {'authorization.rs;login.rs';break}
    '^(fast-scroll|dashboard-switch-cover-keepalive)$' {'latency.rs;desktop.rs';break}
    default {''}
   }
   [pscustomobject]@{spec=$p;declarations=$lines.Count;lines=$lines.LineNumber -join ';';related_suite=$related;status=if($related){'行为部分关联，保留原场景'}else{'未证明等价，保留原场景'}}
}
$specs|Export-Csv -Encoding utf8 -NoTypeInformation "$out/e2e-links.csv"
[ordered]@{rules=$rules.Count;sources=$sc.Count;effective=$ea.Count;distinctEA=$refs.Count;unreferenced=@($refs.Keys|Where-Object {!$refs[$_].Count}).Count;related=@($map|Where-Object {$_.related_suite}).Count;specs=$specs.Count;declarations=($specs|Measure-Object -Property declarations -Sum).Sum;related_specs=@($specs|Where-Object {$_.related_suite}).Count;status="trace only";byModule=($ea|Group-Object 需求模块|Select-Object Name,Count)}|ConvertTo-Json -Depth 5 |Set-Content -Encoding utf8 "$out/trace.json"
Get-Content -Encoding utf8 "$out/trace.json" -First 12
