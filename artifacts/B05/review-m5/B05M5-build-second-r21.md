# B05 M5 施工二审增量 r21

## §1 结论

**FAIL，共 2 项阻断。** 原 §5 第 152–154 行已覆盖。新增历史声明有四组章号错配，§5 仍留旧写点的维护指引（S21-1）。BOM 修复取错对象，r41 的原始前缀被新增 BOM 改动，r45 尚未恢复其原 BOM（S21-2）。r44／r44b 已满足严格追加。基线用经哈希验证的原始字节重建复核。659 文件指纹始末一致，定向 17／17、四校验器和体积门禁通过。本席仅写本报告。

## B1 两条阻断与回归

**原 §5 矛盾句已被注明为历史。S20-1 的全章复核仍 FAIL（S21-1）。** `report-r41.md:171` 明确覆盖本轮追查的 §5 第 152–154 行。附带扩面的章节编号和原文类型有误，且对旧解码路径的后续维护指示仍留在 §5 第 156 行。逐行证据见 B2。

```powershell
rg -n -i '已落地|仍挂|现行|不再公开|唯一赋值|店侧函数|真库用例|生产消费路径|装饰' artifacts/B05/m5/build/report-r41.md
"EXIT=$LASTEXITCODE"
```

实际命中 9 行：`8,113,114,117,153,154,169,171,172`，exit 0。第 153–154 行仍是原文字面，第 171 行已点名并写明 r45 的撤除时点。第一审报告 Y1 的「8 行」计数与实跑不符。

**S20-2 未闭合（S21-2）。** B3 实跑以 r20 冻结字节加 BOM 检查，r41／r44／r44b 均通过。这只证明本轮操作形状。对照 r20 第 30–64、173–176 行所采用的 r47 开工基线，真正丢 BOM 的三件是 r44、r44b、r45。r44／r44b 已复原，r45 仍缺 BOM，r41 原本无 BOM却被加上。实跑原始严格前缀仅 2／4 匹配，exit 1。派单摘要和 r48 采用的三件名单与 r20 的原始取数不符。

三条历史回归抽查：

| 项 | 命令与实跑 |
|---|---|
| 页对键 | `rg -n 'ifnull\((work_id|page_key|peer_work_id|peer_page_key)|clusterKey\(.*\}\|' src`，exit 0。文本拼接只在 `pairing.js:17`，`pair-store.js:30` 和迁移 017 第 43 行是按列唯一索引及冲突目标。 |
| 失败读面 | `rg -n 'listPairFailures' src` 无输出，exit 1；`rg -n 'listPairFacts\(' src`，exit 0，命中 `pair-store.js:43` 定义和 `runner.js:37` 消费。 |
| 交付状态 | `rg -n '^## M5|depends=@B04|现行|不再公开' artifacts/B05/evidence/receipts.md`，exit 0，命中第 32／34／36／38 行。撤除的读面与仍待依赖的生产接线只由该节赋值。r41 第 8、113–114、145–146 行是指针，第 171 行已把旧交付陈述追认成历史。旧解码实施指示仍有 B2 的记录缺陷。 |

## B2 Y1 历史覆盖

**FAIL（S21-1，`AGENTS.md:5,14`）。** `report-r41.md:171` 对 §5 第 152–154 行的定位准确，原交付状态冲突已转成历史。Y1 进一步认定全部扩面定位准确，实际有四组章号错配。

```powershell
rg -n '^#{1,5} |本单负责|四个分支|后续改失败分类|undecodable|r48 追加' artifacts/B05/m5/build/report-r41.md
"EXIT=$LASTEXITCODE"
rg -n 'recordPairFailure|undecodable|return fact' src/server/similarity/executor.js src/server/similarity/comparator.js
"EXIT=$LASTEXITCODE"
```

两条命令均 exit 0。按标题和正文核对清单：

| 第 171 行所指 | 实际位置及原文性质 |
|---|---|
| §5 第 152–154 行 | **准确。** 历史店侧公开面、当时计划的调用方及其归属。 |
| §2.1 第 24／71 行 | 第 24 行是 §2.1 红态。第 71 行在 §2.5（标题第 65 行），是旧绿态的解码错误用例。 |
| §2.2 第 33／35 行 | 两行都在 §2.1（§2.2 从第 37 行开始），是旧红态输出说明。 |
| §2.4 第 48／60 行 | 第 48 行在 §2.3（标题第 44 行），是旧计划引文。第 60 行是 §2.4 旧写点。 |
| §2.5 第 82–83 行 | 章号正确，是历史断言与旧 reason。 |
| §3.1 第 93 行 | 章号正确，是旧计划引文。 |
| §3.2 第 117 行 | 实在 §3.3（标题第 111 行），第 116 行已明确「r41 时点」。 |
| §3.3 第 122–123 行 | 章号正确，分别记录当时读面与未来消费要求。 |

实际第 24、33、35、48、60、71、82–83 行谈的是失败写入路径或旧测试，并非第 171 行统称的「以现在时描述该键」。第 172 行确实把旧解码落账归回 r46 前的历史。但它所列四节没有 §5。§5 第 143–144 行是 r41 当轮测试记录。第 156 行仍给出未来维护指示「后续改失败分类只动 `executor.js:22/33` 的 `reason` 与计划 `:98` 登记」，未被第 171、172 行限定。第二条命令实际仅见现行 `executor.js:23` 的 `cover_unavailable` 写入与第 33 行 `return fact;`，比较器无该码。期望历史范围能准确定位且不保留误导性现行指引，实际读者按第 156 行找不到所指的第二个写点。

第 171 行「r45 起已被取代」和第 172 行「已被 r46 撤销」本身各有明确事件时点。交付现值仍由 receipts 持有，两句没有新增另一处独立交付赋值。本项 FAIL 按定位和仍活跃的旧维护指示计一项。

## B3 Y2 BOM 与严格追加

**FAIL（S21-2，`AGENTS.md:72` 与本轮严格追加要求）。** r20 将去 BOM 认定为既有证据前缀的改写。用 `r47-after.txt` 提取并复算 r20 所审字节，再定位其 r47 尾注及新增 CRLF 分隔。把候选原始前缀与按 `r47-baseline.txt:22–25` 校验重建的开工原始字节比较。两次比对都在内存完成。

```powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$code=@'
const fs=require('node:fs'), crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex').toUpperCase();
const d='artifacts/B05/m5/build/', mark=Buffer.from('> r48 追加'), bom=Buffer.from('efbbbf','hex');
const load=n=>new Map(fs.readFileSync(d+n,'utf8').trim().split(/\r?\n/).map(l=>{
 const [size,hash,path]=l.trim().split(/\s+/);return [path,{size:+size,hash}];
}));
const pre=load('r47-baseline.txt'), red=load('r47-after.txt');
const expects={41:'9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB',44:'2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E','44b':'1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080',45:'6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71'};
const hasBOM=b=>b.subarray(0,3).equals(bom);
let bad=0;
for(const n of ['41','44','44b','45']){
 const p=d+'report-r'+n+'.md', curr=fs.readFileSync(p);
 const r=red.get(p), old=pre.get(p);
 const r20=curr.subarray(hasBOM(curr)?3:0,(hasBOM(curr)?3:0)+r.size);
 const r20Match=sha(r20)===r.hash;
 const withBOM=Buffer.concat([bom,r20]);
 const prefixOK=curr.subarray(0,withBOM.length).equals(withBOM);
 const i=r20.lastIndexOf(Buffer.from('> r47 追加'));
 if(i<2)throw Error(p+' marker missing');
 const content=r20.subarray(0,i-2);
 const original=content.length===old.size?content:Buffer.concat([bom,content]);
 const originalMatch=original.length===old.size && sha(original)===old.hash;
 const strict=curr.subarray(0,original.length).equals(original);
 const extra=curr.subarray((hasBOM(curr)?3:0)+r.size);
 const tailCount=extra.toString().split(mark.toString()).length-1;
 const full=sha(curr);
 console.log('r'+n+' OLD='+original.length+':'+(hasBOM(original)?'BOM':'noBOM')+':'+sha(original)+' R20='+r20.length+':'+(hasBOM(r20)?'BOM':'noBOM')+':'+sha(r20)+' NOW='+curr.length+':'+(hasBOM(curr)?'BOM':'noBOM')+':'+full);
 console.log('r'+n+' R20_MATCH='+r20Match+' R20_PLUS_BOM_PREFIX='+prefixOK+' PRE_R47_MATCH='+originalMatch+' STRICT_ORIGINAL_PREFIX='+strict+' EXTRA_AFTER_R20='+extra.length+' R48_NOTES='+tailCount+' FROZEN='+ (full===expects[n]));
 if(!r20Match||!originalMatch||full!==expects[n])throw Error(p+' reference mismatch');
 if(!strict)bad++;
}
console.log('STRICT_FAILURES='+bad);process.exitCode=bad?1:0;
'@
node -e $code
"EXIT=$LASTEXITCODE"
```

实际输出：

```text
r41 OLD=12497:noBOM:FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058 R20=12776:noBOM:0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7 NOW=13855:BOM:9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB
r41 R20_MATCH=true R20_PLUS_BOM_PREFIX=true PRE_R47_MATCH=true STRICT_ORIGINAL_PREFIX=false EXTRA_AFTER_R20=1076 R48_NOTES=2 FROZEN=true
r44 OLD=5038:BOM:1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F R20=5332:noBOM:EEF21E360FFEFB1BD6C1F34F0D0F789937465AFC97A0E5F1E57F03107AAA61D2 NOW=5335:BOM:2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E
r44 R20_MATCH=true R20_PLUS_BOM_PREFIX=true PRE_R47_MATCH=true STRICT_ORIGINAL_PREFIX=true EXTRA_AFTER_R20=0 R48_NOTES=0 FROZEN=true
r44b OLD=7383:BOM:DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0 R20=7648:noBOM:6EF0DB2CEAACC447DE345C266A4B0210132C378B6EEFFA42BDC23146EAB80471 NOW=7651:BOM:1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080
r44b R20_MATCH=true R20_PLUS_BOM_PREFIX=true PRE_R47_MATCH=true STRICT_ORIGINAL_PREFIX=true EXTRA_AFTER_R20=0 R48_NOTES=0 FROZEN=true
r45 OLD=10238:BOM:FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B R20=10489:noBOM:6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71 NOW=10489:noBOM:6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71
r45 R20_MATCH=true R20_PLUS_BOM_PREFIX=false PRE_R47_MATCH=true STRICT_ORIGINAL_PREFIX=false EXTRA_AFTER_R20=0 R48_NOTES=0 FROZEN=true
STRICT_FAILURES=2
EXIT=1
```

| 件 | 本轮相对 r20 | 相对 r47 开工原文件 |
|---|---|---|
| r41 | 原 r20 的 12776 字节完整，首部额外 3 字节，末尾再增 1076 字节／两条 r48 尾注。 | 开工 12497 字节原无 BOM，r20 前缀曾匹配。候选新增 BOM 使原始严格前缀失败。 |
| r44 | 仅补回 3 字节，无尾部正文变化。 | 原 5038 字节带 BOM，严格前缀已恢复。 |
| r44b | 仅补回 3 字节，无尾部正文变化。 | 原 7383 字节带 BOM，严格前缀已恢复。 |
| r45 | r20 后无字节变化。 | 原 10238 字节带 BOM，仍以无 BOM 的 r47 版本留存，严格前缀仍失败。 |

`report-r48.md:42,46–51` 和一审 Y2 第 61–62 行把「本轮开工无 BOM」误作「r47 前也无 BOM」。两者提出的 r45 未动事实成立，未动理由与开工原件不符。Y2 用「r20 字节＋BOM 的前缀哈希≠候选全量哈希」证明 r41 严格追加也不充分，本席以实际前缀相等补足这一取证步骤。即使人可读正文不变，恢复对象错了两件。

## B4 Y3 开工及候选哈希

**PASS（哈希对账）。** B3 自跑的四个 `FROZEN=true` 比对了当前完整 SHA-256；四个 `R20_MATCH=true` 比对了从现字节复原的上一轮原件。两组均逐字符匹配。该命令的 exit 1 来自严格追加断言，原因在 B3。r48 §1 第 10–13 行确为 r20 收尾值，四行在 r48 开工均无 BOM。Y3 的这组数值可以采信。它只核对 r48 开工，不能据此判断 r47 开工有无 BOM。

另核对报告本身，实跑 `Get-Item` 与 `Get-FileHash -Algorithm SHA256`，exit 0：

| 路径 | B | 实测 SHA-256 |
|---|---:|---|
| `artifacts/B05/m5/build/report-r48.md` | 7956 | `3C05BEF9400B82D108A5E7DE3F63649B2B40F053AC12916AD3F17B3A8519361A` |
| `artifacts/B05/review-m5/B05M5-build-first-r41.md` | 10054 | `1EC63EEF5BF55F74D10FBD2154B271D53BD457242FA558B88BD44255DF1685A8` |
| `artifacts/B05/review-m5/B05M5-build-second-r20.md` | 28571 | `A897F56A6151EBD8D20BC12533849A468472368DA50A72D195B7D063EC42DC27` |

r20 的原始报告与派单所给指纹匹配。以该报告 B2／B4 原始取数为准，r20 §1 较简写的「三份报告」需与其中逐件名单一并阅读。一审 Y9 对原检索过窄及 r40 开工栏错填两点的更正成立。Y9 第三点仍称 r40 对原 S19-1 的 CLOSED 有 r47 支撑，与 r20 已证实的 §5 漏覆盖不符（B6 的复原红态）。

## B5 I1 差异完备性

**申报路径 PASS，整改描述 FAIL（同 S21-2）。** 将 `r47-after.txt` 的各行与现件取数比对：

```powershell
$total=0
$changed=0
Get-Content -Encoding utf8 artifacts/B05/m5/build/r47-after.txt | ForEach-Object {
  if($_ -match '^\s*(\d+)\s+([A-F0-9]{64})\s+(.+)$'){
    $n=[long]$Matches[1]; $h=$Matches[2]; $file=$Matches[3]; $total++
    $item=Get-Item -LiteralPath $file
    $actual=(Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash
    if($item.Length -ne $n -or $actual -cne $h){$changed++; "CHANGE $file $n->$($item.Length) $actual"}
  }
}
"BASELINE_ROWS=$total CHANGE=$changed SAME=$($total-$changed)"
if($total -ne 26){exit 1}
exit 0
```

```text
CHANGE artifacts/B05/m5/build/report-r41.md 12776->13855 9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB
CHANGE artifacts/B05/m5/build/report-r44.md 5332->5335 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E
CHANGE artifacts/B05/m5/build/report-r44b.md 7648->7651 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080
BASELINE_ROWS=26 CHANGE=3 SAME=23
EXIT=0
```

`node D:/tmp/b05-fp.cjs` 实跑 `FILE=659 BYTES=44632 SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0，与 r20 相同。comparator 6995 B、executor 1881 B、pair-store 3048 B 的完整 SHA 各与开工快照相同。receipts 独立为 3806 B／`7400447A574E65C5ECE2E69E0F0714C9E21CFF81A1166B55149A730D89CB12A0`，exit 0。

漏报文件 0、夹带文件 0、相对 r20 另有未申报字节段 0（检查范围为 659 源／测试文件和 26 行开工档）。新增 r48 是本单施工证据，见 B4。Y4 的记录路径数成立，但它将新 r48 的 BOM 记为 no；实际首三字节 `EF BB BF`，文件哈希一致。该记载错误不改变改动路径计数。r48 §3 的实际字节操作已申报，称 r41 的新 BOM 是恢复、称 r45 从未有 BOM 的整改范围说明不成立（B3）。

## B6 I2 红→绿复现

**部分复现，整改整体 FAIL（S21-1／S21-2）。** 对按 SHA 还原的 r41 红态原件和当前原件运行同一检索式。脚本只读原始字节：

```powershell
$utf=[Text.UTF8Encoding]::new($false)
$OutputEncoding=[Console]::OutputEncoding=$utf
$p='artifacts/B05/m5/build/report-r41.md'
$now=[IO.File]::ReadAllBytes((Join-Path (Get-Location) $p))
[byte[]]$red=$now[3..12778]
$hash=[Security.Cryptography.SHA256]::Create()
$redHash=[BitConverter]::ToString($hash.ComputeHash($red)).Replace('-','')
if($redHash -cne '0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7'){throw 'baseline hash mismatch'}
"RED_SHA=$redHash"
$utf.GetString($red) | rg -n '^## §5|店侧函数.*已落地|仍挂|^> r4[78] 追加|后续改失败分类' -
"RED_EXIT=$LASTEXITCODE"
rg -n '^## §5|店侧函数.*已落地|仍挂|^> r4[78] 追加|后续改失败分类' $p
"NOW_EXIT=$LASTEXITCODE"
```

实际红态命中 `141,153,154,156,169`，exit 0，且红态 SHA 与 r20 完整哈希一致。候选命中同五行另加 `171,172`，exit 0。新增第 171 行关闭旧 §5 第 152–154 行的时点冲突。第 156 行要求修改旧 `executor.js:22/33`，实际仍在且未进新增覆盖范围。

B3 的同脚本同时复现 r20 四件均无 BOM 的红态字节。对比原先带 BOM 的三件，候选只恢复 r44／r44b，r45 问题仍在，还给原无 BOM 的 r41 新增了 BOM。原始严格前缀实际 exit 1。r21 定向回归 `node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"` 得 17 tests／17 pass／0 fail／0 skip，exit 0。

## B7 I3 消费端反证

**机读与工具输入 PASS，文档读者 FAIL（S21-1／S21-2）。** 四件声明只在后续审核中被引用。以 B3 经完整哈希复原的 r20 字节作为对照，用以下命令验证四件的结论口径：

```powershell
$pat='^B05_M5_FIX_G:|^结论[:：].*B05_M5_FIX_|^B05_M5_FIX_R45:|^## 结论$'
foreach($row in @(@('41',12776,3),@('44',5332,3),@('44b',7648,3),@('45',10489,0))){
  $p="artifacts/B05/m5/build/report-r$($row[0]).md"
  $b=[IO.File]::ReadAllBytes((Join-Path (Get-Location) $p))
  $before=[Text.Encoding]::UTF8.GetString($b,[int]$row[2],[int]$row[1])
  $after=[Text.Encoding]::UTF8.GetString($b)
  $readKeys={param($s) @($s -split '\r?\n' | Where-Object {$_ -match $pat}) -join ' || '}
  $red=& $readKeys $before
  $green=& $readKeys $after
  "r$($row[0]) KEYS_EQUAL=$($red -ceq $green) $green"
  if($red -cne $green){exit 1}
}
exit 0
```

实际 exit 0，四件 `KEYS_EQUAL=True`。r41 仍输出 `B05_M5_FIX_G:` 的账目指针，r44 为 `B05_M5_FIX_J: DONE 1 / PARTIAL 0`，r44b 为 `B05_M5_FIX_J2: DONE 1 / PARTIAL 0`，r45 为 `B05_M5_FIX_R45: DONE 3 / PARTIAL 0`。

`rg -n -e 'report-r41' -e 'report-r44b?' -e 'report-r45' tools src tests` 无输出，exit 1。再用 `rg -n 'artifacts|ledger|_intake|readFileSync|readdirSync|walkFiles' tools/verify-batch-plan.mjs tools/verify-schedule.mjs tools/verify-batch-table.mjs tools/verify-readers.mjs tools/export-contract.mjs` 查读取范围，exit 0：

- `verify-batch-plan.mjs:20–25,78` 读取 ledger、原矩阵及 B01 对照。 `verify-schedule.mjs:7–8,99,108` 读取排期与验收表。
- `verify-batch-table.mjs:13–30,95–97` 读取规则表和填表数据。 `verify-readers.mjs:254,291–292` 扫源码与测试。
- `export-contract.mjs:38,75` 扫 `src`、`tests`，第 112 行写导出文件。本席只查输入边界，没有运行会写文件的导出命令。659 文件总指纹同 r20。

后续审核消费者按 `rg -n -F -e 'report-r41.md' -e 'report-r44.md' -e 'report-r44b.md' -e 'report-r45.md' artifacts/B05/m5/build/report-r48.md artifacts/B05/review-m5/B05M5-build-first-r41.md` 取证，exit 0：

| 证据输入 | 下游读取反证 |
|---|---|
| r41 | r48 第 20、48 行及一审 Y1／Y2。旧 §5 交付语句的时点确实已覆盖；章节及后续维护指引仍按 B2 FAIL。 |
| r44 | r48 第 49、56 行及一审 Y2／Y4。解码正文逐字节相同，原始严格前缀恢复。 |
| r44b | r48 第 50、57 行及一审 Y2／Y4。正文未变，第 101 行旧历史声明仍保留，原始严格前缀恢复。 |
| r45 | r48 第 51、71、106 行及一审 Y2／Y4。对 r20 SHA 不变及机器结论不变已证实；下游把无 BOM 视为原编码的理由已被 B3 反证。 |

## B8 I4 增量资格

**PASS，按记录层项目判定。** `ledger/README.md:127–131` 将非代码对象按判据、条目结构及状态字典核对。实际只有 r48 施工取证报告新增，未进入产品文件或接口。B5 复算得到 `BASELINE_ROWS=26 CHANGE=3 SAME=23`，exit 0，四件记录相对当前候选的字节变更明确。复跑 `node D:/tmp/b05-fp.cjs` 得 `FILE=659 BYTES=44632 SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`，exit 0。路径和字节指纹同 r20，公开接口、导出和数据结构无变更。四件的结论键逐一相等（B7），账目和裁判条件未变化。

## B9 五项与门禁

1. **功能完整 PASS（本次代码基线和增量证据）。** 相似度执行段 seq 683 定向 17／17 通过。记录变更不涉及新 seq，范围内其余 seq 包括 1041 无产品改动，B5 整树指纹和批次校验均一致。S21-1／S21-2 是该证据链的局部缺陷。
2. **模块化 PASS。** 本轮三个变动记录文件提供历史记录，消费只在审核链，实际搜索无 `src/tests/tools` 的调用（B7）。没有新增代码职责、依赖接口、继承或模块状态。继承、单一职责及状态的判断限于此记录增量，依据是 B5/B7 的代码指纹和调用边界。体积自跑见下。
3. **禁止补丁套补丁 PASS。** `receipts.md:32–38` 仍是交付现值的唯一赋值处。`report-r41.md:171` 把原 §5 的店侧交付旧句锚定历史，B1 可查。历史定位缺陷按要求 5 记录。
4. **禁止给不存在的东西加判定 PASS。** 659 文件指纹一致，`listPairFailures` 公开面无复发（B1），无新增运行时校验、分支或调用。
5. **修改空间 FAIL。** `report-r41.md:171–172,156` 的定位和实际口径错位（S21-1）。记录完整性另有严格追加前缀不符（S21-2，B3）。

体积实际命令：

```powershell
rg -n 'LIMIT=20000|\.mjs|\.html' .git/hooks/pre-commit
$overs=@(Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000)
"CODE_COUNT=$(@($overs|Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count)"
$overs | Select-Object Name,Length
```

钩子命中第 5、18 行，exit 0。实际 `CODE_COUNT=0`。仅数据超限 `pinyin-table.json 266981 B`、`tag-cn.json 388749 B`，后缀不在清单。

```text
node tools/verify-batch-plan.mjs       PASS V1–V7                              EXIT=0
node tools/verify-schedule.mjs         PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05  PASS BATCH-TABLE B05                    EXIT=0
node tools/verify-readers.mjs          PASS ZERO-READER keys=1214              EXIT=0
```

按本席范围实跑的是定向、只读校验和内存取数，主控全量计数另有来源。

## B10 观察项

| r41 一审观察 | 本席处置 |
|---|---|
| O-1 · 第 172 行超最小范围 | **内容非阻断。** B2 `rg` exit 0，现行 comparator 无 `undecodable`，executor 仅第 23 行落 `cover_unavailable`。该尾注记录的是 r46 的历史撤销。漏掉 §5 的指引已归 S21-1。 |
| O-2 · r44／r44b 仅 BOM | **非阻断，登记。** B3 `EXTRA_AFTER_R20=0`、`R20_MATCH=true`、`STRICT_ORIGINAL_PREFIX=true` 均为两件实跑结果，正文无变。 |
| O-3 · r45 保持无 BOM | **影响 PASS，归 S21-2。** 当前与 r20 相等属实。B3 对 r47 开工原件实际为 `10238:BOM:FCD3A8797D32D25F…`，候选仍无，原始严格前缀失败。 |
| O-4 · 指针行不赋现值 | **非阻断，登记。** B1 `rg` exit 0，第 8／113／114 行指向账目。B7 的键比较 exit 0，指针值始末相等。 |

SECOND_REVIEW_INCREMENTAL: FAIL/2
