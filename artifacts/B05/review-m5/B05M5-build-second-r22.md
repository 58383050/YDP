# B05 M5 施工二审增量 r22

## §1 结论

**FAIL，共 3 项阻断。** r21 的四组章节错配和旧维护指引已处理。四件 BOM 归位，r47 开工原始前缀 4／4。现候选仍有三处问题：r41 新尾注称实际存在的代码行不存在（S22-1），r47 追加边界少了 2 字节 CRLF（S22-2），r49 收尾表记录的 r41 哈希与现件不符（S22-3）。旧态用已验 SHA 的内存重建复跑。定向 17／17、四校验器及体积通过，659 文件指纹始末一致。本席仅写本报告。

## B1 两条阻断与回归

**S21-1 原问题 CLOSED，候选另有 S22-1。** `report-r41.md:169–171` 的章号修正与实际标题一致，原 §5 第 156–157 行的维护指引已明确限定为 r41 时点。第 171 行另写「`executor.js:33` 不再存在」，实际该行仍存在，见 B2。

```powershell
$f='artifacts/B05/m5/build/report-r41.md'
rg -n '^#{1,5} ' $f
"HEAD_EXIT=$LASTEXITCODE"
rg -n -i '已落地|仍挂|现行|不再公开|唯一赋值|店侧函数|真库用例|生产消费路径|装饰|后续改' $f
"ACTIVE_EXIT=$LASTEXITCODE"
```

实测 `HEAD_EXIT=0`、`ACTIVE_EXIT=0`。与清单有关的标题起始行为 `16:2.1, 44:2.3, 55:2.4, 65:2.5, 89:3.1, 111:3.3, 141:§5`。活跃措辞实际命中 `8,113,114,117,153,154,156,168,169,170,171` 共 11 行。第 8、113–114 行是账目引用，第 117 行已由第 116 行及尾注注明历史，第 153–154、156 行由第 169–171 行覆盖。末四行自身仍有第 171 行指向错误。

**S21-2 原 BOM 与开工锚 CLOSED，候选另有 S22-2。** B3 独立按候选原始字节截取，不剥 BOM，四件为无／有／有／有，r47 开工锚 `prefixOK=true` 4／4，exit 0。r41 的 r47 追加块边界仍有未申报的分隔符变化，须与开工锚结果分别判断。

| r18 回归项 | 自跑证据 |
|---|---|
| 页对键单点 | `rg -n 'ifnull\((work_id|page_key|peer_work_id|peer_page_key)|clusterKey\(.*\}\|' src` exit 0。文本拼装仅 `pairing.js:17`，`pair-store.js:30` 与迁移 017 第 43 行为 SQLite 的列级冲突目标及唯一索引。 |
| 失败读面及调用方 | `rg -n 'listPairFailures' src` 无输出，exit 1。`rg -n 'listPairFacts\(' src` exit 0，仅 `pair-store.js:43` 定义、`runner.js:37` 调用。 |
| 交付状态单点 | `rg -n '^## M5|depends=@B04|现行|不再公开' artifacts/B05/evidence/receipts.md` exit 0，命中 :32、:34、:36、:38。r41 第 169 行按 r45 时点记撤除，现值和归属仍指向此节。 |

## B2 Y1 历史定位

**Y1 原修复成立，扩面 FAIL（S22-1，`AGENTS.md:5,14`）。** 按 B1 标题命令对照现第 169 行，七组章号零错配：

| 实际标题行 | 第 169 行所指正文 |
|---|---|
| :16 §2.1 | :24、:33、:35 |
| :44 §2.3 | :48 |
| :55 §2.4 | :60 |
| :65 §2.5 | :71、:82–83 |
| :89 §3.1 | :93 |
| :111 §3.3 | :117、:122–123 |
| :141 §5 | :152–154、:156 |

第 170 行也已纳入 §5 :156，第 171 行明写 :156–157 为历史指引。第 169 行仍把旧测试输出、解码写点引述等统一称作「以现在时描述该键」，该分类超出了实际内容，但不使旧 §5 指引恢复效力。新问题在第 171 行的现行定位：

```powershell
rg -n 'executor.js:33|executor.js:22' src tests
"LITERAL_EXIT=$LASTEXITCODE"
rg -n 'recordPairFailure|cover_unavailable|return fact' src/server/similarity/executor.js
"EXIT=$LASTEXITCODE"
```

第一条无输出，`LITERAL_EXIT=1`。第二条实际输出第 23 行 `repository.recordPairFailure(…reason: 'cover_unavailable')`、第 24–25 行该错误、第 33 行 `return fact;`，exit 0。按行实读也确认 :33 存在。期望指出旧的第二个失败写入已移除，实际尾注宣布了文件行不存在。Y1/O-2 用查找文件名字符串的零命中证明行号事实，取证对象错误。另第 170／171 行两次写出现行原因和值，后续修改需同步；该重复与错误行号合并为 S22-1。交付现值仍归 receipts。

## B3 Y2 开工锚与就地改写

**BOM 与 r47 开工锚 CLOSED。就地改写风险 FAIL（S22-2）。** `report-r49.md:97–118` 保留了混用「去 BOM 正文」和「带 BOM 的全文件 SHA」的取法勘误。独立校验直接对当前原始字节截取开工长度，避免混用两个字节口径。若采用有 BOM 的重建方式，应在剥 BOM 的正文上取 `开工字节数−3` 后再补头。

```powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$code=@'
const fs=require('node:fs'), c=require('node:crypto');
const d='artifacts/B05/m5/build/', b=Buffer.from('efbbbf','hex');
const sha=x=>c.createHash('sha256').update(x).digest('hex').toUpperCase();
const table=n=>new Map(fs.readFileSync(d+n,'utf8').trim().split(/\r?\n/).map(l=>{
 const [n,h,p]=l.trim().split(/\s+/);return [p,{len:+n,sha:h}];
}));
const open=table('r47-baseline.txt'),r20=table('r47-after.txt');
for(const n of ['41','44','44b','45']){
 const p=d+'report-r'+n+'.md',cur=fs.readFileSync(p),s=open.get(p),m=cur.indexOf(Buffer.from('> r47 追加'));
 const pref=cur.subarray(0,s.len), prev=r20.get(p);
 const origOK=sha(pref)===s.sha, bom=cur.subarray(0,3).equals(b);
 const red=cur.subarray(bom?3:0,(bom?3:0)+prev.len);
 console.log(n,'cur',cur.length,sha(cur),'BOM='+bom,'OLD_SHA='+sha(pref),'prefixOK='+origOK,'APPEND='+String(cur.length-s.len),'R47_MARK='+m,'R20_SLICE_SHA='+sha(red),'R20_MATCH='+String(sha(red)===prev.sha));
 const pos=cur.indexOf(Buffer.from('> r48 追加'));
 if(n==='41'){console.log('before_r47',cur.subarray(m-22,m).toString('hex'),'after_r47',JSON.stringify(cur.subarray(pos-22,pos).toString()),'before_r48_sha',sha(cur.subarray(0,pos)),'R48_MARK='+pos);
 for(let j=pos-6;j<=pos+3;j++){for(const s of ['', '\r\n','\n','\r\n\r\n','\n\n','\r\n\n','\n\r\n']){
 const v=Buffer.concat([cur.subarray(0,j),Buffer.from(s)]);
 if(v.length===prev.len&&sha(v)===prev.sha)console.log('R20_RECOVERY',j,JSON.stringify(s));
 }}
 }
 if(!origOK)process.exitCode=1;
}
'@
node -e $code
"EXIT=$LASTEXITCODE"
```

以下为实跑的开工前缀输出，exit 0：

| 报告 | 现 BOM | 开工原始 SHA-256（实跑前缀相等） | 现文件比开工多 |
|---|---|---|---:|
| r41 | 无 | `FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058` | 2049 |
| r44 | 有 | `1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F` | 297 |
| r44b | 有 | `DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0` | 268 |
| r45 | 有 | `FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B` | 254 |

同一输出中 r41 为 `R47_MARK=12497 R48_MARK=12774 R20_MATCH=false`，其余三件移除已恢复的 BOM 后可匹配 r20。r41 原 12497 字节以内完整，r47 后追加的正文文字也可认证，但其前面的分隔 `0D 0A` 被删除。以下逆推可仅补这 2 字节恢复 r20 的整件哈希：

```powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$code=@'
const fs=require('node:fs'),c=require('node:crypto');
const f='artifacts/B05/m5/build/report-r41.md';
const sha=x=>c.createHash('sha256').update(x).digest('hex').toUpperCase();
const now=fs.readFileSync(f), oldN=12776;
const delim=Buffer.from('\r\n');
const r47=now.indexOf(Buffer.from('> r47 追加'));
const r48=now.indexOf(Buffer.from('> r48 追加'));
const oldSuffix=Buffer.concat([now.subarray(0,r47),delim,now.subarray(r47,r48)]);
console.log('r47Mark='+r47+' r48Mark='+r48+' rawBeforeR48='+sha(now.subarray(0,r48)));
console.log('recoveredR20Bytes='+oldSuffix.length+' recoveredR20SHA='+sha(oldSuffix)+' equalToR20='+String(sha(oldSuffix)==='0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7'));
console.log('expectedBytesAt12497='+oldSuffix.subarray(12497,12502).toString('hex')+' candidateBytesAt12497='+now.subarray(12497,12502).toString('hex'));
if(oldSuffix.length!==oldN||sha(oldSuffix)!=='0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7')process.exitCode=1;
'@
node -e $code
"EXIT=$LASTEXITCODE"
```

```text
r47Mark=12497 r48Mark=12774 rawBeforeR48=B9A299CE74468CDE7D12A4D6BDE7E2489DD981439D0A6D9AD34DEF22E9C4EDAB
recoveredR20Bytes=12776 recoveredR20SHA=0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7 equalToR20=true
expectedBytesAt12497=0d0a3e2072 candidateBytesAt12497=3e20723437
EXIT=0
```

**S22-2** 依据 `AGENTS.md:72`、`ledger/README.md:127` 及派单 B3 的「r47 及更早」边界。位置为 `report-r41.md:167–168` 之间、0 基第 12497 字节。期望就地更正仅改变 r48 尾部及指定 BOM。实际 r47 历史追加边界也变了，旧第 169 行移至第 168 行。r49 §2 与一审 Y2 用 r47 **开工**前缀证明 r47 **收尾**记录未动，漏了中间层。冻结锚 4／4 仍成立，未申报的边界删除单列为阻断。

## B4 Y3 现件哈希

**候选冻结匹配。r49 收尾自报 FAIL（S22-3）。** 四份报告的完整现值来自 B3 的直接读取。三件代码用 `Get-FileHash -Algorithm SHA256` 实跑，exit 0。核对结果：

| 文件 | 字节 | 现 SHA-256 |
|---|---:|---|
| report-r41.md | 14546 | `F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2` |
| report-r44.md | 5335 | `2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E` |
| report-r44b.md | 7651 | `1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080` |
| report-r45.md | 10492 | `0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734` |
| comparator.js | 6995 | `118B3EA0C60B70BCFDC0CCA6548C8A3F679EB5635BDBD3E7BB7D2C36707AD967` |
| executor.js | 1881 | `4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E` |
| pair-store.js | 3048 | `CBFBBF7037BE1D604E269395E7FE48F769B2A825FBCC5FC3E2817A31F2348AFC` |

另实测 r49 10534 B／`72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26`，一审 r42 10216 B／`597E4DC3FE5D585FEDBEF767E78701C52D3B4B06C413E6B9E5B5F2BBE556E1D1`，二审 r21 21812 B／`1AE2894FD8FA9334884463C95C731368389E9A62D4F73440C1AFFB88413A2355`，均与派单匹配。

**S22-3** 依据 `AGENTS.md:5` 的可复算证据及 B4 的 r49 自报核对。复现命令：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath artifacts/B05/m5/build/report-r41.md
rg -n '9D859A6F|F2B4C332' artifacts/B05/m5/build/report-r49.md artifacts/B05/review-m5/B05M5-build-first-r42.md
"EXIT=$LASTEXITCODE"
```

实际候选为表内 `F2B4C332…05D2`。检索 exit 0，r49 第 83 行收尾表仍为 `14546 9D859A6FAE88CDB0482D9BE035067F35B8822A6993DB8C4C3B6992EF96A393CC BOM=no`。一审第 93、105 行记录了正确现值，却未交代 r49 收尾表的不同哈希。Y3 对开工栏的核对可以采信，收尾对应关系失败。无法仅凭两个 SHA 推断 r49 所记录的另一个 14546 字节版本，仍可独立证明现候选不等于其标注的收尾值。

## B5 I1 差异完备性

**路径 PASS，字节范围 FAIL（S22-2）。** 取 r47 收尾 26 件清单，将四个报告的参考行替换成 r21 已审完整哈希和长度。r41 的红态整件可独立复原并验哈希（B6）。其余三件起始状态与 B3 的字节结果一致。

```powershell
$base='artifacts/B05/m5/build/r47-after.txt'
$old=@{
 'artifacts/B05/m5/build/report-r41.md'=@(13855,'9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB')
 'artifacts/B05/m5/build/report-r44.md'=@(5335,'2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E')
 'artifacts/B05/m5/build/report-r44b.md'=@(7651,'1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080')
 'artifacts/B05/m5/build/report-r45.md'=@(10489,'6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71')
}
$total=0; $changed=0
Get-Content -Encoding utf8 -LiteralPath $base | ForEach-Object {
  if($_ -match '^\s*(\d+)\s+([A-F0-9]{64})\s+(.+)$'){
    $n=[long]$Matches[1]; $h=$Matches[2]; $p=$Matches[3]; $total++
    if($old.ContainsKey($p)){ $n=$old[$p][0]; $h=$old[$p][1] }
    $item=Get-Item -LiteralPath $p; $actual=(Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash
    if($item.Length -ne $n -or $actual -cne $h){$changed++; "CHANGE $p $n->$($item.Length) $actual"}
  }
}
"ROWS=$total CHANGED=$changed SAME=$($total-$changed)"
if($total -ne 26){ exit 1 }
exit 0
```

```text
CHANGE artifacts/B05/m5/build/report-r41.md 13855->14546 F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2
CHANGE artifacts/B05/m5/build/report-r45.md 10489->10492 0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734
ROWS=26 CHANGED=2 SAME=24
EXIT=0
```

源／测试 `node D:/tmp/b05-fp.cjs` 实跑 `FILE=659 BYTES=44632 SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0。receipts 3806 B／`7400447A574E65C5ECE2E69E0F0714C9E21CFF81A1166B55149A730D89CB12A0`，exit 0，与 r21 同值。

在上述冻结面，漏报文件 0、夹带文件 0。变化路径为 r41／r45，另有已申报的 r49 施工证据报告。未经申报的行段变化是 r41 的原 r47 追加分隔 2 字节删除，复原命令和 SHA 见 B3。r49 §2 自报「只替换 r48 追加块」，一审 Y4 的「无未申报改动」因此失败。

## B6 I2 红→绿复现

**原阻断复现并修复。** 在内存按 B3 的 r20 哈希重建旧基础，再加入 r21 红态两条尾注和原 BOM，校验红态 13855 字节与完整 SHA 后，对红、绿运行同一标题和维护指引查询。PowerShell 取证如下：

```powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$p='artifacts/B05/m5/build/report-r41.md'
$note1=@'
> r48 追加（2026-11-23，S20-1 扩面）：本文件 §5「五项自证」第 4 条（`:152—154`）中「`listPairFailures` 店侧函数（r42-2）已落地／唯一生产消费方随 `@B04` 接入／真库用例只把『无人读』装饰成『有人读』／生产消费路径仍挂 `@B04`」为 r41 时点的历史记录，r45 起已被取代（店侧不再公开该键）；现行交付状态唯一赋值点＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节（`:34`、`:38`）。本文件其余仍以现在时描述该键的句子（§2.1 `:24`／`:71`、§2.2 `:33`／`:35`、§2.4 `:48`／`:60`、§2.5 `:82—83`、§3.1 `:93`、§3.2 `:117`、§3.3 `:122—123`）同按 r41 时点读取，一律以该节为准。
'@
$note2=@'
> r48 追加（2026-11-23，r46 事实）：§2.1／§2.2／§2.4／§2.5 把「解码失败」当作落账终点的表述已被 r46 撤销（`comparator.js` 不再造 `undecodable`；`executor.js` 只保留 `cover_unavailable` 一个确定性终点，比对抛错属在途、不落账）。原文保留作历史，不作现行依据。
'@
$b=[IO.File]::ReadAllBytes((Join-Path (Get-Location) $p))
$utf=[Text.UTF8Encoding]::new($false)
$now=$utf.GetString($b)
$r47=$now.IndexOf('> r47 追加')
$r48=$now.IndexOf('> r48 追加')
$nl=[string][char]13+[char]10
$red=[char]0xFEFF+$now.Substring(0,$r47)+$nl+$now.Substring($r47,$r48-$r47)+$nl+$note1+$nl+$note2+$nl
$bytes=$utf.GetBytes($red)
$hash=[Security.Cryptography.SHA256]::Create()
$sha=[BitConverter]::ToString($hash.ComputeHash($bytes)).Replace('-','')
if($bytes.Length -ne 13855 -or $sha -cne '9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB'){throw 'red hash mismatch'}
"RED=$($bytes.Length):$sha BOM=$([BitConverter]::ToString($bytes,0,3))"
$red | rg -n '^#{1,5} |后续改|^> r48 追加' -
"RED_EXIT=$LASTEXITCODE"
rg -n '^#{1,5} |后续改|^> r4[89] 追加' $p
"NOW_EXIT=$LASTEXITCODE"
```

实际 `RED=13855:9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB BOM=EF-BB-BF`。 `RED_EXIT=0`、`NOW_EXIT=0`。红态在第 171 行把 :71 归 §2.1、:33／:35 归 §2.2、:48 归 §2.4、:117 归 §3.2，与实测标题冲突。其第 172 行未列 §5。现第 169 行的四组归属已与 B2 标题表一致，第 170／171 行明确覆盖 §5 的旧指引。新指向错误单列 S22-1。

BOM 红态：r41 的红态 SHA 证明其当时确有 BOM；r45 现件剥首三字节实际得 10489 B／`6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71`，匹配 r21 无 BOM 的版本（B3 的同脚本 exit 0）。绿态四件 BOM 各与 r47 开工原件相同，原始前缀 4／4。更窄的 r47 收尾边界单列 S22-2。

回归命令 `node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"` 实跑 17 tests／17 pass／0 fail／0 skip，exit 0。

## B7 I3 消费端反证

**机读键、校验器输入及导出边界 PASS；文档下游核对 FAIL（S22-1／2／3）。** 使用 B6 的已验哈希红态，截到 `$sha` 检查通过处，接着执行：

```powershell
function Read-Keys([string]$text){
 ($text.TrimStart([char]0xFEFF) -split '\r?\n' | Where-Object {$_ -match '^B05_M5_FIX_G:|^## 结论$|^结论[:：].*B05_M5_FIX_|^B05_M5_FIX_R45:'}) -join ' || '
}
$raw45=[IO.File]::ReadAllBytes((Join-Path (Get-Location) 'artifacts/B05/m5/build/report-r45.md'))
$cases=@(@('r41',$red,$now),@('r45',$utf.GetString($raw45,3,$raw45.Length-3),$utf.GetString($raw45)))
foreach($a in $cases){
  $left=Read-Keys $a[1]; $right=Read-Keys $a[2]
  "$($a[0]) KEYS_EQUAL=$($left -ceq $right) $right"
  if($left -cne $right){exit 1}
}
rg -n '^B05_M5_FIX_R49:' artifacts/B05/m5/build/report-r49.md
"KEY_EXIT=$LASTEXITCODE"
exit 0
```

实际 exit 0，`r41 KEYS_EQUAL=True`（`B05_M5_FIX_G:` 账目指针）、`r45 KEYS_EQUAL=True`（`B05_M5_FIX_R45: DONE 3 / PARTIAL 0`）。新 r49 只有第 154 行命中其机器键，`KEY_EXIT=0`。

`rg -n -F -e 'report-r41.md' -e 'report-r45.md' -e 'report-r49.md' src tests tools` 无命中，exit 1。`rg -n 'readFileSync|walkFiles\(' tools/verify-batch-plan.mjs tools/verify-schedule.mjs tools/verify-batch-table.mjs tools/verify-readers.mjs` exit 0。实际工具分别读计划／规则账及原验收表（batch-plan 第 20–25 行）、排期及验收表（schedule 第 7–8、108 行）、B05 rule-table／fill（batch-table 第 13–30、97 行）和源码／测试（readers 第 254、291–292 行）。`rg -n 'src|tests|writeFileSync' tools/export-contract.mjs` exit 0，实际读取根只在第 38 行 `src`、第 75 行 `tests`，第 112 行写出，故本席用源码取证和等指纹，未执行导出写盘。

后续审核引用逐件核对：r41 所涉一审 O-1／O-2 仍把第 33 行写成不存在，Y2 漏核 r47 追加边界（B2、B3）。r45 的 Y2/Y4 所读 BOM 及前缀通过，且机器键不变。r49 的一审 Y3/Y4 报告读者所用收尾哈希与施工报告标签不一致（B4）。这三项错误不改变实际工具输入。

## B8 I4 增量资格

**PASS，按记录层适配。** `ledger/README.md:127–131` 对非代码对象核判据、条目结构、状态取值。r49 是新增施工取证报告，产品路径集无新增／删除，核对 B5 的 `ROWS=26 CHANGED=2 SAME=24`，exit 0；两页历史声明更新与编码归位未改两件机读键（B7 exit 0）。`node D:/tmp/b05-fp.cjs` 复核 659／44632／`59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0，等于 r21。无公开接口、导出、数据结构或判据变更。

## B9 五项与门禁

1. **功能完整：产品回归 PASS。** 本轮只改记录，683 定向实跑 17／17，exit 0。1041 与范围内其余 seq 的已审产品树未变（B5，659 文件指纹同值）。记录可运行证据的准确性仍有 S22-1／S22-3。
2. **模块化 PASS（记录增量）。** 记录向审核链提供历史证据，`src/tests/tools` 无文件名消费（B7 exit 1）。现有代码的接口、单一职责、组合／继承和状态登记不受此轮变更影响，依据同一产品指纹。体积实扫见下。
3. **禁止补丁套补丁 PASS（现值单点）。** 第 169–170 行就地替换原两条错配尾注，第 171 行直接限定 §5 原指引，没有再设交付状态覆盖规则。`receipts.md:32–38` 仍唯一赋交付现值（B1 exit 0）。同一当前写点在相邻两条说明中重复及错误定位，归 S22-1。
4. **禁止给不存在的东西加判定 PASS（产品增量）。** 本轮没有新运行判定。旧 `listPairFailures` 定义及调用没有回退（B1），比较器、执行器及 pair-store 均以哈希确认没有改写（B4、B5）。
5. **修改空间 FAIL。** 文档第 170／171 行重复当前写点，第 171 行直接否定仍存在的代码行（S22-1）。历史边界 2 字节变化以及候选自报的哈希不一致分别见 S22-2／S22-3。

```powershell
rg -n 'LIMIT=20000|\.mjs|\.html' .git/hooks/pre-commit
$overs=@(Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000)
"CODE_COUNT=$(@($overs|Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count)"
$overs | Select-Object Name,Length
```

实际钩子第 5、18 行，exit 0；`CODE_COUNT=0`。超限只有数据 `pinyin-table.json 266981 B`、`tag-cn.json 388749 B`，其后缀不在钩子清单。

```text
node tools/verify-batch-plan.mjs        PASS V1–V7                             EXIT=0
node tools/verify-schedule.mjs          PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05   PASS BATCH-TABLE B05                   EXIT=0
node tools/verify-readers.mjs           PASS ZERO-READER keys=1214            EXIT=0
```

本席按范围实跑定向、四条校验和只读取数。全量门禁计数仍属主控证据。

## B10 观察项

| 一审 r42 观察 | 本席处置 |
|---|---|
| O-1 · 历史化说明 | **原覆盖成立，现行陈述影响 PASS。** 派单称 :169，一审 O-1 实际指 :171。:169 章号已正确；:171 对原维护指引的历史限定成立，但对第 33 行的现行陈述不实，按 B2 S22-1。 |
| O-2 · `executor.js:33` 零命中 | **影响 PASS，归 S22-1。** B2 的字面检索 exit 1。独立源码读取 exit 0 并输出第 33 行 `return fact;`。只能证明旧写点消失。 |
| O-3 · 保留取法勘误 | **记录勘误非阻断，挂账。** B3 开工原始前缀 4／4，exit 0，说明取法可复核。实际历史边界漏核与 r49 收尾值不符在 B3／B4 已独立判。 |
| O-4 · r44／r44b 零字节变化 | **非阻断，挂账。** B3/B5 两件分别 5335／7651，完整 SHA 与 r21 相等，exit 0。 |

SECOND_REVIEW_INCREMENTAL: FAIL/3
