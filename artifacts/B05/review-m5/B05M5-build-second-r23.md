# B05 M5 施工二审增量 r23

## §1 结论

**FAIL，共 2 项记录层阻断。** r22 三条原阻断的指定修复均已通过：r41 :172 对应源码，第 12497 字节恢复 CRLF 并还原 r47 收尾哈希，r49 :83 的勘误匹配现件。两改动件均按申报操作逆证到 r22 的完整 SHA。r41 仍两次陈述现行失败写点（S23-1），r50 新增报告两次赋同一机读结论（S23-2）。659 文件产品指纹始末一致，定向 17／17、四校验器和体积门禁通过。审核写入仅此报告。

## B1 三条阻断与回归

**三条原阻断均 CLOSED。** 两项记录层单点问题另见 B9。

| 原阻断 | 自跑取证 |
|---|---|
| S22-1 | `rg -n 'r49 追加' artifacts/B05/m5/build/report-r41.md` 命中 :172。该行确认 `executor.js:33` 仍在，内容为 `return fact;`。源码第 23／33 行直接对应，查询 exit 0。B3 将同一短语逆换并去掉申报的 2 字节后，整件哈希完全等于 r22，证明无其他新声明句。 |
| S22-2 | B3 字节命令 exit 0。0 基 12497–12498＝`0D 0A`，r48 标记起点 12776，此前原始整体 SHA-256＝`0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7`，等于 `r47-after.txt` 的 r41 行。 |
| S22-3 | `rg -n '9D859A6F|91310A37' artifacts/B05/m5/build/report-r49.md` 命中 :83，exit 0。旧值在箭头左侧保留，右侧 14594 B／`91310A37…1DED2` 与现件完整 SHA 一致。B3 将同行逆换后得 r22 原 SHA，确认其余字节未动。 |

r18 回归自跑：

- `rg -n 'ifnull\((work_id|page_key|peer_work_id|peer_page_key)|clusterKey\(.*\}\|' src` exit 0，文本拼接只有 `pairing.js:17`。`pair-store.js:30` 和迁移 017 第 43 行维护列级唯一约束。
- `rg -n 'listPairFailures' src` 无输出，exit 1。`rg -n 'listPairFacts\(' src` exit 0，仅 `pair-store.js:43` 定义与 `runner.js:37` 真调用。
- `rg -n '^## M5|depends=@B04|现行|不再公开' artifacts/B05/evidence/receipts.md` exit 0，命中 :32、:34、:36、:38。r41 :8 是账目指针，:170 所述撤除附 r45 时点。交付状态与归属仍由 receipts 单点持有。

## B2 Y1 实文对照

**Y1 CLOSED（事实修正通过）。** `rg -n "reason: '" src/server/similarity` exit 0，唯一命中 `executor.js:23` 的 `reason: 'cover_unavailable'`。`rg -n 'recordPairFailure|reason:' src/server/similarity/executor.js src/server/similarity/pair-store.js` exit 0，另有 `pair-store.js:66` 方法定义。

```powershell
$l=Get-Content -Encoding utf8 src/server/similarity/executor.js
20..34 | ForEach-Object {"${_}:$($l[$_-1])"}
"EXIT=0"
```

实际 :21–23 从 `coverState === 'unavailable'` 进入唯一失败写入，:33 为 `return fact;`，exit 0。对照 `report-r41.md:172` 的「现行 :23」「:33 仍在、内容为 return fact」「§5 旧指引按 r41 时点读取」，逐句成立。用于定位的额外现行错误已经消除。B3 的完整逆证确认变更只在原声明的一段短语，旧声明总数不变。一审 Y1 的实文表成立，一审 Y8 对现行写点只陈述一次的判断另见 B9。

## B3 Y2 历史边界

**Y2 CLOSED。** 取 `r47-baseline.txt` 的四件长度／哈希和 `r47-after.txt` 的 r41 收尾行，直接对候选原始字节截取完整前缀。另按 r50 申报的精确字节操作重建 r22 开工件。无文件写入。

```powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$code=@'
const fs=require('node:fs'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex').toUpperCase();
const d='artifacts/B05/m5/build/';
const bom=b=>b.subarray(0,3).toString('hex')==='efbbbf';
const table=n=>new Map(fs.readFileSync(d+n,'utf8').trim().split(/\r?\n/).map(l=>{
 const [n,h,p]=l.trim().split(/\s+/);return [p,{len:+n,sha:h}];
}));
const before=table('r47-baseline.txt'),after=table('r47-after.txt');
const r=new Map();
const check=(value,label)=>{console.log(label+'='+value);if(!value)process.exitCode=1};
const inspect=(path,buf)=>console.log(path+' '+buf.length+' '+sha(buf)+' BOM='+bom(buf));
for(const n of ['41','44','44b','45']){
 const p=d+'report-r'+n+'.md',b=fs.readFileSync(p),a=before.get(p);
 r.set(n,b); inspect(p,b);
 check(sha(b.subarray(0,a.len))===a.sha,'ANCHOR_R'+n);
}
const b=r.get('41'), claim=r.get('49')??fs.readFileSync(d+'report-r49.md');
inspect('r49',claim);
const edge=b.subarray(12497,12499);
const mark48=b.indexOf(Buffer.from('> r48 追加'));
const a=after.get(d+'report-r41.md');
console.log('EDGE='+edge.toString('hex')+' MARK48='+mark48+' PREFIX='+sha(b.subarray(0,mark48)));
check(edge.equals(Buffer.from('0d0a','hex'))&&mark48===a.len&&sha(b.subarray(0,mark48))===a.sha,'R47_DELIVERY');
function undo(buf,current,old){
 const s=Buffer.from(current), i=buf.indexOf(s);
 if(i<0||buf.indexOf(s,i+1)>=0)throw Error('replacement not unique');
 return Buffer.concat([buf.subarray(0,i),Buffer.from(old),buf.subarray(i+s.length)]);
}
const old41=undo(Buffer.concat([b.subarray(0,12497),b.subarray(12499)]),
 '仍在（内容为 '+String.fromCharCode(96)+'return fact;'+String.fromCharCode(96)+'，与 '+String.fromCharCode(96)+'reason'+String.fromCharCode(96)+' 无关）','不再存在');
const fix=' → 14594 '+sha(b)+'（成因：先填表后落盘；r50 勘误）';
const old49=undo(claim,fix,' BOM=no');
inspect('R22_R41',old41);
inspect('R22_R49',old49);
check(old41.length===14546&&sha(old41)==='F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2','R22_R41_MATCH');
check(old49.length===10534&&sha(old49)==='72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26','R22_R49_MATCH');
console.log('RED_EDGE='+old41.subarray(12497,12499).toString('hex')+' RED_PREFIX_12776='+sha(old41.subarray(0,12776)));
'@
node -e $code
"EXIT=$LASTEXITCODE"
```

```text
artifacts/B05/m5/build/report-r41.md 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2 BOM=false
ANCHOR_R41=true
artifacts/B05/m5/build/report-r44.md 5335 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E BOM=true
ANCHOR_R44=true
artifacts/B05/m5/build/report-r44b.md 7651 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080 BOM=true
ANCHOR_R44b=true
artifacts/B05/m5/build/report-r45.md 10492 0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734 BOM=true
ANCHOR_R45=true
r49 10648 687668B2D50E91477C89EBC0B4FB2713A1A4F4083DA0B0D44AEC78C16AEE49C9 BOM=true
EDGE=0d0a MARK48=12776 PREFIX=0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7
R47_DELIVERY=true
R22_R41 14546 F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2 BOM=false
R22_R49 10534 72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26 BOM=true
R22_R41_MATCH=true
R22_R49_MATCH=true
RED_EDGE=3e20 RED_PREFIX_12776=A8A51710D8A2842275040BB4244E7EAA8E300261FABD1DB246203357133330B0
EXIT=0
```

从 r41 现件开工前缀 12497 B 到收尾前缀 12776 B 均匹配原始完整锚。r44／r44b／r45 同样用含 BOM 的原始前缀匹配，4／4。r41 原标记恢复到第 169 行，现第 172 行为其后一轮的维护说明。r22 红态 12497–12498 实为 `3E 20`（`> `），候选为 `0D 0A`。r50 将该缺失有时写成「缺 `0D`」，上面的成对字节实测确认修复的单位为两字节。

## B4 Y3 收尾勘误

**Y3 CLOSED。** `rg -n '9D859A6F|91310A37|BOM=no|^## §3' artifacts/B05/m5/build/report-r49.md` exit 0。:83 实文为 `14546 9D859A6F…393CC → 14594 91310A37…1DED2（成因：先填表后落盘；r50 勘误）`。B3 候选原文件实测 r41 14594 B、完整哈希等于箭头右值，r49 10648 B／`687668B2D50E91477C89EBC0B4FB2713A1A4F4083DA0B0D44AEC78C16AEE49C9`、有 BOM，均与派单冻结一致。

B3 `R22_R49_MATCH=true`、exit 0。只将箭头、更正值及成因的确切字节换回 ` BOM=no`，即恢复 10534 B 和原 SHA-256 `72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26`。一审所述其余字节未动有完整逆证。r49 §3 BOM 表仍载开工／收尾编码，r50 实测也载现值。r49 :91、:107 的 14546 B 是 r49 当轮叙述与命令留档，r50 的更正值只在 :83 箭头右侧生效。

## B5 I1 差异完备性

**PASS（冻结候选与申报字节差异）。** 取 r47 收尾 26 行，以 r22 四件完整冻结指纹替换对应行，再遍历现件。r49 单独由 B3 复原其 r22 完整字节和 SHA。

```powershell
$base='artifacts/B05/m5/build/r47-after.txt'
$old=@{
 'artifacts/B05/m5/build/report-r41.md'=@(14546,'F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2')
 'artifacts/B05/m5/build/report-r44.md'=@(5335,'2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E')
 'artifacts/B05/m5/build/report-r44b.md'=@(7651,'1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080')
 'artifacts/B05/m5/build/report-r45.md'=@(10492,'0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734')
}
$total=0; $changed=0
Get-Content -Encoding utf8 -LiteralPath $base | ForEach-Object {
 if($_ -match '^\s*(\d+)\s+([A-F0-9]{64})\s+(.+)$'){
  $n=[long]$Matches[1]; $h=$Matches[2]; $p=$Matches[3]; $total++
  if($old.ContainsKey($p)){$n=$old[$p][0]; $h=$old[$p][1]}
  $item=Get-Item -LiteralPath $p; $actual=(Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash
  if($item.Length -ne $n -or $actual -cne $h){$changed++; "CHANGE $p $n->$($item.Length) $actual"}
 }
}
"ROWS=$total CHANGED=$changed SAME=$($total-$changed)"
if($total -ne 26 -or $changed -ne 1){exit 1}
exit 0
```

```text
CHANGE artifacts/B05/m5/build/report-r41.md 14546->14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2
ROWS=26 CHANGED=1 SAME=25
EXIT=0
```

r41 除 2 字节插入及同一短语替换外零差异；r49 除第 83 行勘误外零差异，两件均经 B3 整件哈希逆证。新增 r50 施工报告实测 8697 B／`DE695D699D53F91F6D9F0AA1699F092FB1839EFCF95EEADA9FC7268A60B019BA`。同一次 `Get-FileHash` 实测一审 r43 9655 B／`A0B730435C4B90AFB31EB6F29545028D123639CB231AB437EB1FCEE24C24A972`、二审 r22 22198 B／`BEAC2CDACEBA5F0F1D211B369776D0677129E2AEECDC6E33905F1C4CED51DE25`，exit 0，均吻合派单。

`node D:/tmp/b05-fp.cjs` 实跑 659／44632／`59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0。comparator／executor／pair-store 分别为 6995／1881／3048 B，实测完整 SHA 与冻结表相同（`Get-FileHash` exit 0）。receipts 实测 3806 B／`7400447A574E65C5ECE2E69E0F0714C9E21CFF81A1166B55149A730D89CB12A0`，与 r22 相同。

候选漏报文件 0、夹带文件 0、未申报字节变化 0。另 `Get-ChildItem artifacts/B05/m5/build -File -Filter 'r50*.txt'` 实见 5 份取证文本，exit 0。r50 :9、:93 登记两份续跑日志，另三份为开工哈希／旧行摘录／首轮探针记录，未逐件列入施工报告。本轮审查按派单的两件改动、冻结辅助件和一件新增报告，对取证文本只登记存在；未取得整目录开工清单，未将它们当作产品或现行记录增量。

## B6 I2 红→绿

**PASS。** B3 逆证的两个红态完整哈希均与 r22 相等。以下重新对照原始红态文本和现件（包括输入解码、哈希核对、检索）：

```powershell
$utf=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Console]::OutputEncoding=$utf
$d='artifacts/B05/m5/build/'
$b=[IO.File]::ReadAllBytes((Join-Path (Get-Location) ($d+'report-r41.md')))
$t=$utf.GetString($b)
$red41=($utf.GetString($b,0,12497)+$utf.GetString($b,12499,$b.Length-12499)).Replace('仍在（内容为 `return fact;`，与 `reason` 无关）','不再存在')
$b49=[IO.File]::ReadAllBytes((Join-Path (Get-Location) ($d+'report-r49.md')))
$t49=$utf.GetString($b49)
$red49=$t49.Replace(' → 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2（成因：先填表后落盘；r50 勘误）',' BOM=no')
$sha=[Security.Cryptography.SHA256]::Create()
function Digest([string]$x){[BitConverter]::ToString($sha.ComputeHash($utf.GetBytes($x))).Replace('-','')}
if((Digest $red41) -cne 'F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2'){throw 'red41 hash'}
if((Digest $red49) -cne '72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26'){throw 'red49 hash'}
"RED41_SHA=$(Digest $red41)"
$red41 | rg -n 'executor\.js:33.*不再存在' -
"RED41_EXIT=$LASTEXITCODE"
$red49 | rg -n '9D859A6F' -
"RED49_EXIT=$LASTEXITCODE"
rg -n 'executor\.js:33.*仍在' ($d+'report-r41.md')
"NOW41_EXIT=$LASTEXITCODE"
rg -n '9D859A6F' ($d+'report-r49.md')
"NOW49_EXIT=$LASTEXITCODE"
```

实际红 r41 为 :171「`executor.js:33` 不再存在」，现 :172「仍在（内容为 `return fact;`）」，`RED41_EXIT=0`、`NOW41_EXIT=0`，与源码 :33（B2）相符。第二条实跑 `RED_EDGE=3e20`、`RED_PREFIX_12776=A8A51710D8A2842275040BB4244E7EAA8E300261FABD1DB246203357133330B0`，候选 `EDGE=0d0a R47_DELIVERY=true`，exit 0（B3）。第三条 red :83 只给 14546 B／`9D859A6F…`，实际当时应为 `F2B4C332…`；现 :83 已有 14594 B／`91310A37…` 勘误且与现件相同。 `RED49_EXIT=0`、`NOW49_EXIT=0`。

`node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"` 自跑 17 tests／17 pass／0 fail／0 skip，exit 0。

## B7 I3 消费端

**既有机器键及工具输入 PASS。新增 r50 结论值有复本（S23-2）。** 复用 B6 的红态重建直到两个哈希检查通过，再执行：

```powershell
function Report-Key([string]$text){
  ($text.TrimStart([char]0xFEFF) -split '\r?\n' | Where-Object {$_ -match '^B05_M5_FIX_G:|^结论[:：].*B05_M5_FIX_|^B05_M5_FIX_R49:'}) -join ' || '
}
foreach($row in @(@('r41',$red41,$t),@('r49',$red49,$t49))){
  $left=Report-Key $row[1]; $right=Report-Key $row[2]
  "$($row[0]) KEYS_EQUAL=$($left -ceq $right) $right"
  if($left -cne $right){exit 1}
}
rg -n '^B05_M5_FIX_R50:' ($d+'report-r50.md')
"RG_EXIT=$LASTEXITCODE"
exit 0
```

实测 `r41 KEYS_EQUAL=True`（`B05_M5_FIX_G:` 账目指针）及 `r49 KEYS_EQUAL=True`（原题头与 `B05_M5_FIX_R49: DONE 2 / PARTIAL 0`），退出 0。r50 在第 5、182 行各命中相同裸结论 `B05_M5_FIX_R50: DONE 3 / PARTIAL 0`，`RG_EXIT=0`，唯一性见 B9。

`rg -n 'B05_M5_FIX_|report-r41|report-r49|report-r50|PARTIAL' src tests tools -g '*.mjs' -g '*.cjs' -g '*.js'` 输出为空，exit 1。没有证据表明现有程序消费 r50 的两项命中。`rg -n 'readFileSync|walkFiles\(' tools/verify-batch-plan.mjs tools/verify-schedule.mjs tools/verify-batch-table.mjs tools/verify-readers.mjs` exit 0。实际读取计划／规则账及验收表（batch-plan :20–25）、排期／验收表（schedule :7–8、:108）、B05 rule-table／fill（batch-table :13–30、:97）及源码／测试（readers :254、:291–292）。`rg -n 'walk\(join\(ROOT|writeFileSync\(OUT' tools/export-contract.mjs` exit 0，输入 `src`、`tests` 分别在 :38、:75，:112 为文件输出。本席以源文件调用边和等指纹核对，没有运行会写文件的导出命令。

后续审核对 r41 的 :172 定位及 r49 :83 右栏勘误，均由 B2–B4 独立通过。r50 的三条实验证据可复算；其报告自身在两个位置赋同一结论，另按最高要求 5 判定。

## B8 I4 增量资格

**PASS（记录层适配）。** `ledger/README.md:127–131` 对非代码对象核新增判据、条目结构、状态取值。r50 属本轮新增取证报告，未进入产品文件面，也未改变判据。既有两报告的键保持不变（B7），两件原始差异经 B3 逆证。复核 `node D:/tmp/b05-fp.cjs` 得 `FILE=659 BYTES=44632 SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0。产品文件、公开接口、导出和数据结构无变更。

## B9 五项与门禁

1. **功能完整 PASS（本轮代码基线与整改取证）。** 683 定向 17／17，exit 0。1041 与其余范围 seq 所随产品树指纹相同；批次校验 PASS。三个原记录缺陷皆有实跑证据。
2. **模块化 PASS（本轮记录层）。** 审核报告向下游提供历史证据，产品与工具边界见 B7。659 文件指纹相同，接口依赖、代码职责、组合形态与全局状态无增量。体积自扫见下。
3. **禁止补丁套补丁 PASS（代码及交付权威）。** :172 是原句就地修正，r49 :83 为原行勘误，无新覆盖链。交付现值仍只由 receipts 赋值（B1），r41 的现行位置重复另按要求 5。
4. **禁止给不存在的东西加判定 PASS（本轮增量）。** 未新增运行时判定或公开面，旧 `listPairFailures` 定义和调用无复发（B1）。
5. **修改空间 FAIL。** 以下两项均有实际重复断言，依据 `AGENTS.md:14`「同一事实不得在多处重复表示」。

**S23-1（r22 S22-1 的单点部分仍开放）**，`report-r41.md:171–172`。执行 `rg -n 'executor\.js:23.*(比对抛错|reason:)' artifacts/B05/m5/build/report-r41.md`，exit 0，实测 :171 写「只保留 `cover_unavailable` 一个确定性终点，写点 `executor.js:23`」，:172 再写「收敛为唯一一处——现行 `executor.js:23` 的 `reason: 'cover_unavailable'`」。r22 B2 已将相邻尾注对同一现行位置和取值的重复并入 S22-1。该事实在两个独立句中分别给出同一值，下次改动需同时维护两处。r50 修正了第 33 行陈述，未消除此复本。一审 Y8 称「单点陈述」与上述两行实文不符。

**S23-2（施工结论复本）**，`report-r50.md:5,182`。执行 `rg -n '^B05_M5_FIX_R50:' artifacts/B05/m5/build/report-r50.md`，exit 0，实测：

```text
5:B05_M5_FIX_R50: DONE 3 / PARTIAL 0
182:B05_M5_FIX_R50: DONE 3 / PARTIAL 0
```

两处同时赋施工结论，各自可改写。现有校验器没有该输入（B7），故没有据此声称运行时破坏。问题是新增施工记录的现值在两个可机读位置表示，没有单点。

体积实扫：

```powershell
rg -n 'LIMIT=20000|\.mjs|\.html' .git/hooks/pre-commit
$overs=@(Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000)
"CODE_COUNT=$(@($overs|Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count)"
$overs | Select-Object Name,Length
```

钩子第 5、18 行，exit 0。实测 `CODE_COUNT=0`，另有 `pinyin-table.json 266981 B`、`tag-cn.json 388749 B`，均为清单外数据后缀。

```text
node tools/verify-batch-plan.mjs        PASS V1–V7                             EXIT=0
node tools/verify-schedule.mjs          PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05   PASS BATCH-TABLE B05                   EXIT=0
node tools/verify-readers.mjs           PASS ZERO-READER keys=1214            EXIT=0
```

全量测试计数为主控取证，本席实跑范围是 683 定向及只读校验。

## B10 观察项

| 一审 r43 观察 | 本席处置 |
|---|---|
| O-1 · r49 :83 的 BOM 字段 | **非阻断，登记。** B4 逆证可恢复完整旧行，exit 0。现时 BOM 由 B3 原字节实测；r49 §3 的 BOM 记录未改。未丢失该事实。 |
| O-2 · r50 §1 骨架乱码 | **非阻断，登记。** `[Text.UTF8Encoding]::new($false,$true).GetString([IO.File]::ReadAllBytes($p))` 实测有效 UTF-8，替换字符数 0；`rg -n '^## §1 |骨架|乱码|ASCII' $p` exit 0，命中第 7 行标题及第 31 行自述。当前字节和派单哈希一致（B5），旧坏稿未作为基线。 |
| O-3 · r41 :172 时点限定 | **限定和代码事实成立，单点仍影响 PASS。** B2 实读 :23 失败写入、:33 返回，exit 0。:172 的旧指引历史限定有效。B9 的 :171–172 重复为 S23-1，既有原事实修复不回退。 |

SECOND_REVIEW_INCREMENTAL: FAIL/2
