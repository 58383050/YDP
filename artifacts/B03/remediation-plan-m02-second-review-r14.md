# B03 / M2 整改方案 r1—r14 链二审报告

## §0 绑定实测表

审核日期：2026-11-06。对象为当前 r14 及其有效继承链。所有读取通过 PowerShell；字节数取 ReadAllBytes().Length，SHA256 取 Get-FileHash -Algorithm SHA256。以下全部是本席独立实算，不采作者或一审自报。开始审核及报告创建前各复算一次，全等，未触发 STOP。

| 文件 | 期望字节 | 实算 | 期望 SHA256 | 实算 | MATCH |
|---|---:|---:|---|---|---|
| artifacts/B03/remediation-plan-m02-r14.md | 7265 | 7265 | 7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7 | 7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7 | MATCH |
| artifacts/B03/remediation-plan-m02-first-review-r14.md | 25576 | 25576 | 182F28727181F41BC699D02F3A8E373D958E45B84524A4CA63358C75E0F75375 | 182F28727181F41BC699D02F3A8E373D958E45B84524A4CA63358C75E0F75375 | MATCH |
| artifacts/B03/remediation-plan-m02-r13.md | 7541 | 7541 | B77DEE388466E7E2FEF72C1CD9653DD80571E1B43060211AE3DCC4260C78FDCF | B77DEE388466E7E2FEF72C1CD9653DD80571E1B43060211AE3DCC4260C78FDCF | MATCH |
| artifacts/B03/remediation-plan-m02-r12.md | 7128 | 7128 | FC214DC315B9F8908BD06C0E12779BCBE9B8C803AFF1160D84EA111B377B0FB0 | FC214DC315B9F8908BD06C0E12779BCBE9B8C803AFF1160D84EA111B377B0FB0 | MATCH |
| artifacts/B03/remediation-plan-m02-r11.md | 7321 | 7321 | AFD4D6317F7F80D655F05B0398F4B56CE46ADC38E1964F93EA12F488F12C18EE | AFD4D6317F7F80D655F05B0398F4B56CE46ADC38E1964F93EA12F488F12C18EE | MATCH |
| artifacts/B03/remediation-plan-m02-r10.md | 7582 | 7582 | 9A05644F599128F11B0B5E79A0EB4B72794F24967D113CF5913AE1CF56833833 | 9A05644F599128F11B0B5E79A0EB4B72794F24967D113CF5913AE1CF56833833 | MATCH |
| artifacts/B03/remediation-plan-m02-r9.md | 22214 | 22214 | 2298651F76A51E29B08D6899DB945D15A8E055E9A5EE3061E6EDC1BA74E16D57 | 2298651F76A51E29B08D6899DB945D15A8E055E9A5EE3061E6EDC1BA74E16D57 | MATCH |
| artifacts/B03/remediation-plan-m02-r8.md | 18367 | 18367 | 31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6 | 31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6 | MATCH |
| artifacts/B03/remediation-plan-m02-r7.md | 26870 | 26870 | D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D | D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D | MATCH |
| artifacts/B03/remediation-plan-m02-r6.md | 61191 | 61191 | 0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE | 0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE | MATCH |
| artifacts/B03/remediation-plan-m02-r5.md | 53671 | 53671 | AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6 | AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6 | MATCH |
| artifacts/B03/remediation-plan-m02-r4.md | 65433 | 65433 | 85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687 | 85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687 | MATCH |
| artifacts/B03/remediation-plan-m02-r3.md | 47453 | 47453 | 13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A | 13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A | MATCH |
| artifacts/B03/remediation-plan-m02-r2.md | 84066 | 84066 | 4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5 | 4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5 | MATCH |
| artifacts/B03/remediation-plan-m02-r1.md | 68568 | 68568 | BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA | BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA | MATCH |
| artifacts/B03/fill.json | 194675 | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | MATCH |
| artifacts/B03/rule-table.md | 363663 | 363663 | FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253 | FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253 | MATCH |
| artifacts/B03/candidates/m02-tree.txt | 6159 | 6159 | E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB | E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB | MATCH |
| artifacts/requirements/R275-GRILL-D019.md | 8171 | 8171 | 132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697 | 132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697 | MATCH |
| artifacts/B03/construction-plan.md | 59964 | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | MATCH |

r14 实测 97 行、CR=0、UTF-8 无 BOM；指定一审报告 250 行。r14 内部绑定另含 r10 一审报告，本席补算：artifacts/B03/remediation-plan-m02-first-review-r10.md，期望与实算均为 23019 B / 6FD5B3C3304B2513499BD7B363C0D38F4F2A9EAF2CE17D80DE307257E2C16DA5，MATCH。

简称 rN = artifacts/B03/remediation-plan-m02-rN.md；FRrN = artifacts/B03/remediation-plan-m02-first-review-rN.md；D019 = artifacts/requirements/R275-GRILL-D019.md。行号均为在档文件物理行；内存合并后的坐标单独注明。

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

## §1 结论
SECOND_REVIEW_FAIL
FR-01—FR-04R2 的记录问题已经闭合；全链仍保留恒真存在性守卫，并在成功合并时丢失仅一侧存在的空子目录，分别违反最高第 4 项及 D019-3，当前候选不能开工。

DECISION: FAIL

ISSUES: SR14-B01（r6:107）；SR14-B02（r4:346—356，经 r5:51 保留）。

REQUIRED_CHANGES: 仅在既有改名、分组合并职责内闭合 §3 两项，形成明确的新内容候选后重走完整一审和二审。

EVIDENCE: §0 指纹；§2 独立内存合并、可达性复现、29 条原件对照、三项项目校验及三项领域边界测试。

NOTES: 本次是方案终审；局部记录 PASS 不等于整体方案 PASS，也不等于代码验收。

## §2 六问逐条裁决

### 问一：合并稿落笔集合是否完整且唯一

裁决：本问题 PASS。以任务指定的 r6 全文为本次内存合并底本，r14 §1 的落笔完整、唯一。r6 本身是 delta，不能把这次内存文本冒称包含 r1—r5 全部施工内容的独立全文方案。

依据与逐字引文：

- r14:37：“合并稿 = r6 全文，落笔集合如下表。”
- r14:54：“合计：替换 8 行 + 新增 1 行 = 9 处。这一句是全文唯一允许出现的合计句，不得在别处重算或分拆成第二套计数。”
- r14:56：“本表之外，合并稿与 r6 逐字相同。”
- r7:198：“N-13（L57/L383/L384/L424）、N-14（L169/L334）、N-15（§0.3 覆盖表新增 1 行）、N-16（L362）”。
- r7:161：“覆盖表表首新增 1 行（插在表头分隔行之后、§0.1 行之前），L70 **逐字不动**”。

本席逐处核对 r7:39—48、r7:198、r8 §1 和 r9:161；随后从源文件精确取行构造，未手工重写改后文本。

| 原 r6 落点 | 改后源文件:行 | 归属及覆盖依据 | 合并后物理行 |
|---|---|---|---:|
| L57 | r7:84 | N-13 / r7:39 | 58 |
| L169 | r7:129 | N-14 / r7:43 | 170 |
| L334 | r7:133 | N-14 / r7:44 | 335 |
| L362 | r7:187 | N-16 / r7:46 | 363 |
| L382 | r9:161；严格等于 r6:382 + r14:50 的加注 | 原 r7:47 的保留被限定为数字不改、行内加注 | 383 |
| L383 | r8:60 | N-13 / r7:40；r8 删失实括注 | 384 |
| L384 | r7:92 | N-13 / r7:41 | 385 |
| L424 | r8:76 | N-13 / r7:42；r8 删失实括注 | 425 |
| 原 L48 前新增 | r7:165 | N-15 / r7:45；L70 按 r7:48 不动 | 48 |

插入位于原 r6 L47 表头分隔行之后，因此原 L48 以后坐标加一；表内替换始终使用原 r6 坐标。

核对的不只是行号：

- r7:129：“**L80 删除短语 / L84 字面收窄**”。本席实读 r5:80/84 及 r6:96/100，分别为引导行删短语、代码注释字面收窄，归属正确。
- r7:165：“另 r5 L3 标题行随版本头替换、不进入合并稿”。该新增行登记版本头替换，不修改 L70 的五处收窄计数。
- r7:187：“r6 全文无由「R4-04」与「逐字不动、不改选」构成、未经限定的整句声明与相反落点并存”。拆串保留“未经限定”及“相反落点并存”的语义，没有放宽断言。
- r9:161 的行尾：“（该句系上一轮建议原文，其「6」为错误值；本稿按 r2 §6 / r4 §5 复算采用 8）”。

独立运行结果：

~~~text
R14_TABLE_SET=57,169,334,362,383,384,424,382
R14_UNIQUE_REPLACEMENTS=8
R14_SET_EQUALS_EXPECTED=True
L382_EXACT_APPEND=True
REPLACED_ORIGINAL_LINES=57,169,334,362,382,383,384,424
INSERT_BEFORE_ORIGINAL_LINE=48
MERGED_LINES=452
MERGED_BYTES=61781
MERGED_SHA256=DD8B730CE4B17C62E0DF5D26C30B370EAC997D0D18271D148AF1D1D983B0F7A6
OUTSIDE_REPLACEMENTS_ORDINAL_EQUAL=True
INVERSE_RECOVERS_R6_BYTES=True
N16_SELF_HIT=False
R6_L70_UNCHANGED=True
~~~

逆向验证：删除新增行、八处换回原 r6 行，按原 LF 拼接后，与 ReadAllText(r6) 作区分大小写的内容比较为 True。集合完整性另由 r7/r8/r9 的独立枚举验证，未仅凭“按表构造自然相同”的循环论证。

| 合并稿检索串 | 次数 | 合并后行 |
|---|---:|---|
| 另 8 个 | 4 | 58、384、385、425 |
| 另 6 个 | 1 | 383，带加注的历史引文 |
| 逐字取自 | 0 | — |
| 不自行推数 | 0 | — |
| R4-04 逐字不动、不改选 | 1 | 56，对应原 r6:55 的历史引文 |
| 完整 L382 加注串 | 1 | 383 |

N-16 改后断言行不含整串，False；唯一剩余整串位于历史引用，未成为未经限定的新声明。

复现合并的 PowerShell 核心；全部只在内存：

~~~powershell
$u = [System.Text.Encoding]::UTF8
$root = (Get-Location).Path
function L($p) { [System.IO.File]::ReadAllLines((Join-Path $root $p), $u) }
$r6 = L 'artifacts/B03/remediation-plan-m02-r6.md'
$r7 = L 'artifacts/B03/remediation-plan-m02-r7.md'
$r8 = L 'artifacts/B03/remediation-plan-m02-r8.md'
$r9 = L 'artifacts/B03/remediation-plan-m02-r9.md'
$replacement = @{
  57=$r7[83];169=$r7[128];334=$r7[132];362=$r7[186]
  382=$r9[160];383=$r8[59];384=$r7[91];424=$r8[75]
}
$merged = [System.Collections.Generic.List[string]]::new()
for ($n=1; $n -le $r6.Length; $n++) {
  if ($n -eq 48) { $merged.Add($r7[164]) }
  $v = $r6[$n-1]
  if ($replacement.ContainsKey($n)) { $v = $replacement[$n] }
  $merged.Add($v)
}
$text = ($merged -join [char]10) + [char]10
# UTF-8 无 BOM 编码后 61781 B；SHA256 在内存计算。
~~~

### 问二：四项历史阻断是否全部闭合

裁决：这四组记录阻断均已闭合。该局部 PASS 不包含 §3 两项有效保留的实质缺陷。

| 项目 | 一审报告 file:line 与逐字引文 | 本席独立验证 | 裁决 |
|---|---|---|---|
| FR-01 | FRr9:53：“FR-01 是否闭合 —— **PASS**”；FRr14:179：“加注唯一落点 = 合并稿 L382 行内” | r14:50 指定行内注；r9:156：“L382 行内加注为该标注的唯一落点”；实测注串一次，旧 6 仅在带注历史引文 | 闭合 |
| FR-02 | FRr9:90：“FR-02 是否闭合 —— **PASS**”；FRr14:180：“r7:106 括注去留的唯一取代声明” | r9:141 唯一取代声明覆盖旧保留指令；r8:60/76 入稿；“逐字取自”“不自行推数”均 0 | 闭合 |
| FR-03 | FRr10:46：“**FR-03 的「5 行 = 合并稿全部」缺陷已闭合**”；FRr14:182：“N-13—N-16 覆盖” | 内存合并包含 N-14 两行、N-15 新增、N-16 拆串，不再以 r9 五行作全量 | 闭合 |
| FR-04 / FR-04R1 / FR-04R2 | FRr11:48：“替换 8 行 + 新增 1 行 = 9 处”；FRr12:56：“FR-04R1 是否闭合 —— **PASS**”；FRr14:98：“FR-04R2 的两个构成要件（基线混用、数值被自附手段否证）均已消除，且消除方式可复算。” | 本席独立构造证实总量；唯一合计在 r14:54；§2 不复述旧数字；L95 三串同基线且可复算 | 闭合 |

FR-02 的取代不是仅靠一审宣告。r7:106 曾要求“逐字保留”，r8:131 仍写“r7:106 不动”，但 r9:141 当前有效原文为：

> r7:106 的『逐字保留』已被本版 §1.1 / §1.2 取代（该括注已删，不再保留）；该行其余内容（8 由本节复算独立推出、不取自该建议）不变。

r9:144 明确说两条旧说法“同由本组唯一一份取代声明替换”。r14 没有恢复旧指令，故旧文件留档不等于相反指令并行生效。

FR-04 自检独立采用 regex Escape 后按字面计次数：

| token | 全文 | L95 自含 | 排除 L95 | 排除后的行号 | 与候选声明 |
|---|---:|---:|---:|---|---|
| 9 处 | 2 | 1 | 1 | 54 | 相等 |
| 8 行 | 3 | 1 | 2 | 39、54 | 相等 |
| 1 行 | 3 | 1 | 2 | 52、54 | 相等 |

三串自检的可复现 PowerShell 核心如下（lines 为 ReadAllLines(r14)）：

~~~powershell
$whole = ($lines -join [char]10) + [char]10
$without95 = (@($lines[0..93]) + @($lines[95..96])) -join [char]10
foreach ($token in @('9 处','8 行','1 行')) {
  $raw = [regex]::Matches($whole,[regex]::Escape($token)).Count
  $own = [regex]::Matches($lines[94],[regex]::Escape($token)).Count
  $rest = [regex]::Matches($without95,[regex]::Escape($token)).Count
  # 逐项 raw/own/rest 为 2/1/1、3/1/2、3/1/2。
}
~~~

r14:95 明写“本节只报**扣除本行后**的命中数 —— 本行内的 token 引用不计”，句末为“三串用同一基线，不混用”。本席另测“合计：替换”仅 1 次。L95 统计字符串证据，不提出第二份施工总量，不能把证据中的 token 引用误作另一权威。

本席逐行比较 r13/r14：变化只有 L1、L95；L95 字节差 -276，7541-276=7265；其余行不变，包括 L54。最终字节差异成立，但不由此推断历史编辑动作。

6/8 也自行回源复算：

- r2:595：“**合计涉及 15 个既有文件**”。
- r4:464—470 实枚举 renamer.js、naming.js、scanner.js、repair.js 及三本测试，共 4+3。
- r4:471 实列 presence.js、routes.js、main.js、identity/routes.js、routes.test.js、presence.test.js、identity routes 测试、removal.test.js 的 :96 一行，恰八项。

因此 15-7=8。r4:463 的旧标题文字不盖过实际枚举及后续有效替换；本席未从一审建议取数。

### 问三：十四轮 delta 是否已经构成补丁套补丁

裁决：不因有十四份方案版本本身判第 3 项失败。r14 的记录收敛成立；整体 FAIL 来自有效施工内容的缺陷，不来自版本数量。

依据：

- AGENTS.md:57：“**禁止补丁文件套补丁文件**：整改不得靠新建文件装修补，修法必须落回既有职责。”
- r6:78：“catch 回退复用它、不另写第二套移动”；同段将改法限制在既有 renamer.js 职责，不新增执行器。
- r14:33：“此前所有互相矛盾的计数说法一律作废，以 §1 表与合计句为准。”
- r14:60：“以下只列位置，不复述数字。”
- r14:64—72 的处置列逐行相同：“该处计数表述作废，以 §1 表与合计句为准。”

本席扫完 r14 全文、读 r10—r13 相关旧声明，确认 §2 只登记被取代位置，L37 不复述总量，L95 是自检。旧版 5 行/8 行等口径已失效；L382 的 6 仅为有加注的历史引文，不作为施工计数。

新建证据版本和运行时新建补丁层是不同事实。当前链未要求把十四份文档作为产品叠加装载，未要求新建产品补丁文件、迁移修缮或平行执行器；不能据文件版本数宣告第 3 项违规。有效继承关系必须读全，不能只读最后 97 行作编码依据。

r6:3 明写“最小 delta”，r6:4 仍将施工依据描述为 r1+r2+r3+r4+r5+r6。故本次精确的 r6 加九处内存合并，只解决本轮合并范围；它不能冒充独立施工总稿。

在档收敛要求已经是 r14:97：“合并稿落盘后重走完整一审 + 二审。”本报告不额外要求删除留档、另造第四份权威或新建校验器。§3 两项修订必须进入明确的新内容候选，不能只再加一份“旧 PASS 沿用”的声明。

### 问四：五项判据整体是否成立

裁决：没有同时成立。覆盖与受保护判定未漂移；功能完整及最高第 4 项失败，不能被模块结构或记录收敛抵消。

一、覆盖 PASS，功能完整 FAIL。

本席独立从 ledger/rules.jsonl 选 seq565—593，按 index-1 回 _intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F02.json:1 的数组对象，逐字段严格比较 id、choice、rule；再比较 rule-table.md 原文列与 ledger.text（LF 转 <br>）；并核 construction-plan 主落点唯一。未以 loc/plan 概述替代规则正文。

| seq | 原件 ID | 原件 index / 下标 | rule-table 行 | construction-plan 行 | 原件/表文/主落点 |
|---:|---|---|---:|---:|---|
| 565 | GM-006 | 1 / 0 | 161 | 524 | MATCH / MATCH / 1 |
| 566 | GM-007 | 2 / 1 | 162 | 525 | MATCH / MATCH / 1 |
| 567 | GM-008 | 3 / 2 | 163 | 526 | MATCH / MATCH / 1 |
| 568 | GM-014 | 4 / 3 | 164 | 527 | MATCH / MATCH / 1 |
| 569 | GM-025 | 5 / 4 | 165 | 528 | MATCH / MATCH / 1 |
| 570 | GM-061 | 6 / 5 | 166 | 529 | MATCH / MATCH / 1 |
| 571 | GM-062 | 7 / 6 | 167 | 530 | MATCH / MATCH / 1 |
| 572 | GM-063 | 8 / 7 | 168 | 531 | MATCH / MATCH / 1 |
| 573 | GM-064 | 9 / 8 | 169 | 532 | MATCH / MATCH / 1 |
| 574 | GM-079 | 10 / 9 | 170 | 533 | MATCH / MATCH / 1 |
| 575 | GM-080 | 11 / 10 | 171 | 534 | MATCH / MATCH / 1 |
| 576 | GM-142 | 12 / 11 | 172 | 535 | MATCH / MATCH / 1 |
| 577 | GM-143 | 13 / 12 | 173 | 536 | MATCH / MATCH / 1 |
| 578 | GM-171 | 14 / 13 | 174 | 537 | MATCH / MATCH / 1 |
| 579 | GM-172 | 15 / 14 | 175 | 538 | MATCH / MATCH / 1 |
| 580 | GM-173 | 16 / 15 | 176 | 539 | MATCH / MATCH / 1 |
| 581 | GM-175 | 17 / 16 | 177 | 540 | MATCH / MATCH / 1 |
| 582 | GM-226 | 18 / 17 | 178 | 541 | MATCH / MATCH / 1 |
| 583 | GM-227 | 19 / 18 | 179 | 542 | MATCH / MATCH / 1 |
| 584 | GM-228 | 20 / 19 | 180 | 543 | MATCH / MATCH / 1 |
| 585 | GM-251 | 21 / 20 | 181 | 544 | MATCH / MATCH / 1 |
| 586 | GM-252 | 22 / 21 | 182 | 545 | MATCH / MATCH / 1 |
| 587 | GM-272 | 23 / 22 | 183 | 546 | MATCH / MATCH / 1 |
| 588 | GM-288 | 24 / 23 | 184 | 547 | MATCH / MATCH / 1 |
| 589 | GM-289 | 25 / 24 | 185 | 548 | MATCH / MATCH / 1 |
| 590 | GM-290 | 26 / 25 | 186 | 549 | MATCH / MATCH / 1 |
| 591 | GM-291 | 27 / 26 | 187 | 550 | MATCH / MATCH / 1 |
| 592 | GM-292 | 28 / 27 | 188 | 551 | MATCH / MATCH / 1 |
| 593 | GM-293 | 29 / 28 | 189 | 552 | MATCH / MATCH / 1 |

原件逐字引文示例：GM_F02.json:1 list[0] / GM-006：“同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。”同文件 list[1] / GM-007：“文件名出现旧画师名或已知旧别名时更新为标准画师名；无画师名则追加新名；同步配套旋转记录，其他文件不动。”

fill.json.rows 实测 196 项，上述 29 项的 id 全相等、status 均“未实现”；本轮没有把既有判定改成已实现。fill.json / rule-table.md 指纹见 §0，逐字保护。196 行及全局覆盖另实跑：

~~~text
node tools/verify-batch-plan.mjs
exit 0; PASS V1–V7

node tools/verify-schedule.mjs
exit 0; PASS SCHEDULE（55 项 / 1120 条）

node tools/verify-batch-table.mjs B03
exit 0
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 196
PASS BATCH-TABLE B03
~~~

以上只证明原文、索引、判定与覆盖保护。D019:58 另将“一层子目录入库、合并、改名”归属 M2 收口前；29 条编号齐全不能替代对 D019:42 的执行。其正常路径反例见 SR14-B02。

二、模块化在方案层及已核边界内成立。

- r1:478：“组合根 → identity（装配注入）”；:479：“identity 用例 → 抽象钩子”；:480：“组合根 → library”。
- r2:462：“不设默认 no-op（避免兼容层）”；同一行要求不加重复运行时断言。
- r2:464 的被调方是“renamer.syncArtistFolderName”；r2:465 登记其向 renameArtistFolder / mergeArtistFolders 的同域分派。
- r2:467 的逐字要求为“无默认真实定时器、不注入即不注册”，并将唯一真实定时器及 stop 留在 main.js。
- r5:324：“scanner.js 的 scanFolderFiles 是「入库枚举」唯一权威”。
- r5:328：“renamer.js 的 groupNames 是「合并 / 改名的分配空间枚举」唯一权威”。
- r5:336：“routes.js、presence.js 零枚举（D019 铁律第五条验收方式）。”

本席检查现盘 identity import/export/dynamic import，指向 library 命中 0。identity/repository.js:235/246 的 library 字样是被调用方注释，不能误作反向依赖。现盘 library 的 watch/watchFile 调用命中 0。被审规划片段可注入 fsOps/path，本席实际不启 UI、DB、网络直接执行了片段，证明这种领域形态可脱离 UI。

另实跑现有只读边界测试：

~~~text
node --test tests/unit/library/domain-boundary.test.js
tests 3
pass 3
fail 0
~~~

三项为库域无网络逻辑、575 不注册文件系统持续监听、585 浏览/渲染不发起存在性检查。对应 tests/unit/library/domain-boundary.test.js:28：“575 不注册文件系统持续监听（监听注册枚举为空）”；:35：“585 浏览/渲染路径不发起存在性检查（调用链断言）”。这是现盘静态边界证据，不冒称未来整改后的集成验收。

三、第 3 项的方案组织成立，理由见问三；未把留档版本变成产品叠加层。

四、第 4 项整体不成立。

已核接缝有具体调用方：syncArtistFolderName 由组合根回调调用，syncFolders 由装配周期调用，knownArtistNames 由命名/改名解析消费；r4:303 指定 groupNames 为文件内私有，不扩大公开面。但 r6:107 仍有重复检查构造保证的分支，r7:204 明令保留，不能以“旧轮已过”豁免最高第 4 项，详 SR14-B01。最小修法只删除重复守卫，不增加假想回退。

五、第 5 项在当前记录收敛及所核职责上成立。

naming.js 供 scanner/renamer 消费命名事实；r5:324/328 两类枚举输入、输出和用途不同；r6:143 的 landed 与规划共用同一 moves，回退复用 moveAll；r14 单一表及合计句已实测。不能把这些结构结果等同于功能完整，也不把解释性引文当第二实现。

### 问五：当前候选能否开工，是否需要口头补充

裁决：不能放行当前候选的产品编码。

九处记录合并已经能从在档文件机械重建，无须口头解释“6 还是 8”“N-16 是否带入”。不能开工是两处有效施工内容与最高判据/原文冲突：

1. r6:107 保留恒真存在性守卫，而 r7:204 的逐字限制为“不得因它改动”，对象是 doRename 形态。照抄违反最高第 4 项，自行删改则超出 r14:56 的精确内容约束。
2. r4:346 明写“无文件的组不建空目录”，r5:51 又要求合并形态“**保留（逐字不动）**”。照写违反 D019:42，自行补空组则改变有效候选。

缺的不是另一句“已闭合”，而是上述两处施工文本的正确替换及其明确有效范围，要求见 §3。新内容不能沿用本轮一审 PASS 的同一候选资格。r14:97 还明确：“合并稿落盘后重走完整一审 + 二审”，本报告不授权跳过。

### 问六：不可核边界及其影响

| 边界 | file:line 与逐字依据 | 本席独立确认与未确认 | 对本结论 |
|---|---|---|---|
| 主控补两个行首字符的编辑动作序列 | FRr14:144：“不能核**编辑动作序列**” | 可确认最终 L1 首字符 #、L95 首字符“第”，r13→r14 最终差异只在 L1/L95；无法证明中间态、操作者或动作次数 | 不作为任何 PASS 依据，不影响最终字节判断 |
| r14 一审继承早期结论 | FRr14:243：“未重核 N-14 / N-15 / N-16 的闭合实质” | 本席另核归属、版本头新增行、拆串、合并，并逐条回原件核29条；未沿用“旧 PASS 所以 PASS” | 相应缺口已独立补核 |
| 一审 C1—C6、D1—D3 的历史运行 | FRr6:269：“从 r6 原文抽取代码段” | 未读取或重跑其临时 harness，未据自报宣布全部 C 场景通过；本席另跑本文两个准确提取片段的内存模型 | 不妨碍确定性 FAIL；本文不能当全功能验收 |
| 未来整改代码 | r6:4：“只给出合并稿”中“应落笔的改法与断言形态” | 当前没有新代码候选；现盘边界测试不能证明未来字节 | 方案审不替代编码后验证 |
| 真实文件系统、UI、下载、性能、生产 | AGENTS.md:100：“文档一致性不得替代运行证据。” | 本轮未跑 UI/下载/性能，未接生产；反例用内存 fsOps，非真盘集成试验 | 无任何运行验收 PASS 主张；不影响准确代码片段的反例 |
| 作者/一审身份及外部操作历史 | FRr14:9 为身份自述 | 指纹真实；未读历史会话验证账号、模型、作者动作，也未将身份自述作技术证据 | 不影响技术裁决 |

FRr14:242 还承认没有回原件核 seq 及 loc/plan。本席没有以该一审的范围内 PASS 替代全文终审：原件对照、合并、计数、两项反例均独立执行。不存在仅靠作者或一审自报签发的局部 PASS；总体仍为 FAIL。

## §3 阻断项

### SR14-B01：保留的 dstGroup 守卫违反最高第 4 项

事实与逐字依据：

- r6:101：“fsOps.mkdirSync(newDir);”
- r6:104：“for (const group of groupNames(fsOps, oldDir)) {”
- r6:107：“if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);”
- r6:118：“moveAll(fsOps, moves);”
- r4:313：“if (e.isDirectory()) groups.push(e.name);”
- r4:370：“newDir 刚建、逐组为空”。
- FRr6:227 已将该处认作“局部不变量的重复校验”，却以“属 r4 在档文本、r6 本轮 delta 未触碰”降为非阻断。
- r7:204 的禁止改形态要求及 r14:79 的代码形态零改动，使此分支在当前候选继续有效。

独立构造证明：newDir 在不存在的前提下新建；groupNames 来自一次直接目录枚举，组名唯一；每个非空组在该循环第一次且仅一次被处理；真正 moveAll 在整个规划循环之后。故检查 dstGroup 时它尚未创建，existsSync 恒 false，其否定恒 true。group==='' 的顶层分流有真实用途，应保留；冗余的是第二个合取条件。

本席精确提取 r4 L310—316 的 groupNames、r6 L101—102 与 L104—117 的规划段，管道送 Node 标准输入执行；内存 fsOps 输入 Old/2、Old/old，filePlan 对空组返回 []。结果：

~~~json
{"probe":"N17_GUARD","groups":["","2","old"],"guardCalls":[["exists","New/2",false],["exists","New/old",false]],"trueExistsCount":0,"falseExistsCount":2}
~~~

路径在上面展示为归一形式；实跑用 Windows path.resolve，目录都是内存 Set 成员。有限样例只作静态构造证明的交叉验证，不以两次 false 单独证明全域不可达。

判据原因：最高第 4 项禁止“不对上层已保证的不变量重复校验”“不写不可达分支”。这是明确保留的具体分支，不是可选优化。“旧轮没改这行”不是最高要求的例外；故本次将早期 N-17 重定性为阻断，并非没有新依据地重开计数议题。

最小闭合要求：

1. 在既有 doRename 规划点定稿为：if (group !== '') fsOps.mkdirSync(dstGroup);
2. 仅取代与此行相反的“不改形态”限制，保留真实顶层分流与失败路径；不加新文件、执行器或竞态回退。
3. 形成新内容候选并明确影响范围、重走完整一审及二审；不得偷偷把它塞进本轮冻结的九处仍沿用旧指纹。
4. 不需要为删除这一重复判定另造产品校验器或一套镜像测试。

### SR14-B02：成功合并丢失仅一侧存在的空子目录，违背 D019-3

权威原文：

- D019:42：“仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层。”
- D019:58：一层子目录入库、合并、改名归属“M2（B03）收口前”。
- D019:36：“子目录本身不产生图库记录，也不是展示单位；只有其内文件入库。”

有效施工文本：

- r4:346：“无文件的组不建空目录”。
- r4:347：“for (const m of allMoves) { const d = path.dirname(m.to); if (!fsOps.existsSync(d)) fsOps.mkdirSync(d, { recursive: true }); }”。
- r4:354：“if (e.isDirectory() && fsOps.readdirSync(path.join(srcDir, e.name)).length === 0) fsOps.rmdirSync(path.join(srcDir, e.name));”。
- r5:51 对 r4 L308—358 合并形态明示“**保留（逐字不动）**”。
- r14:56：“本表之外，合并稿与 r6 逐字相同。”当前九处未取代这份合并形态。

支持输入：A/empty/ 是空的一层子目录，B 没有 empty，目标 New 刚建立。groupNames 可列出 empty；空组没有 filePlan 项，allMoves 没有任何 New/empty 文件目标；只按 moves 建组不会创建它。源清理删除 A/empty，随后可删除 A、B。整个正常成功路径结束后没有 New/empty。

本席从 r4 精确抽取 L310—316 及 L320—357，执行原文分组、建组、moveAll 调用和源清理。filePlan 对空目录为 []、moveAll([]) 无操作，均是本输入下的既有契约；内存 fsOps 按直接子项语义实现 exists/readdir/mkdir/rmdir。独立输出：

~~~json
{"probe":"D019_EMPTY_SUBDIR","sourceEmptyInitially":true,"targetEmptyAfter":false,"remaining":["New"],"allMoves":0}
~~~

操作轨迹：exists New → exists New/empty=false → rmdir A/empty → rmdir A → rmdir B。没有文件、异常、二阶故障或不支持的深层目录。这是正常范围内成功合并的反例，不是恢复边界猜测。

判据原因：D019:42 没有“仅保留非空子目录”的限制；:36 排除数据库记录和展示单位，不撤销 :42 的目录保留义务。r4:346 自加无文件不建组例外。r6:390 所称“无文件/记录损失”不能替该成功路径免责。故功能完整失败，不能靠 seq 表、指纹或方案散文自洽判 PASS。

最小闭合要求：

1. 在 renamer.js 已有分组合并职责内，依据已枚举到的源组确保一层组形态落实到目标，含仅一侧存在的空组；同名组继续在同一权威处理。
2. 取代 r4:346 的“无文件不建组”例外及与修订相反的保留声明；明确只有目标组已落实才能清理源空组。
3. 在既有 renamer.test.js 验证可观察结果：A/empty 空、B 无同名组，合并后 New/empty 存在；不要求为空目录建图库记录、UI 或状态表。
4. 不另建迁移、恢复器或调用方补偿，不修改 D019 原文以收窄义务；新内容候选重走完整一审及二审。具体算法由既有职责内收敛，不另设第二套通过条件。

### 两项探针的复现边界

探针未运行现盘旧实现来代替未来方案，而是直接从绑定文档准确提取有效代码。内存 fsOps 只模拟目录操作；它们证明上述具体控制流，不能作为真实文件系统、全部命名算法或 DB 事务的全量验证。

两个片段的主要提取坐标为：

~~~javascript
const groupSource = r4.slice(309,316).join('\n'); // 原物理 L310—316
const mergeSource = r4.slice(319,357).join('\n'); // 原物理 L320—357
const planningSource =
  r6.slice(100,102).join('\n') + '\n' +
  r6.slice(103,117).join('\n');                  // L101—102、104—117
~~~

r4/r6 均从本次绑定文件按 UTF-8、LF 读入数组。groupSource 通过 new Function 原文执行；mergeSource 的注入参数有 fsOps、path、root、sourceFolders、targetName、targetDir、filePlan、moveAll、allMoves、relUpdates、groupNames、rel、standardName、oldNames。内存目录初始为 A、A/empty、B、New；规划探针初始为 Old、Old/2、Old/old，New 尚不存在。

## §4 非阻断项（只登记不整改）

| 编号 | 事实及位置 | 本轮定性 |
|---|---|---|
| N-25 | FRr14:203 登记 r14:95 没有同时列原始次数 | 原始次数可由排除基线及本行自含一次还原；本席已实算，不要求改字 |
| N-26 | FRr14:204 登记 r14:95 的“本节”措辞 | 同行明确“扣除本行”，三串同基线且为真；可读性问题，不再开计数轮 |
| N-27 | FRr14:205 登记旧一审“L1 不得改动”与版本号递增冲突 | 当前最终指纹明确；版本号变化不据历史措辞再设门槛 |
| N-28 | FRr14:206 登记删去“唯一计数处”旁注 | 权威仍在 r14:54，不构成唯一性回退 |
| 既有登记 | r14:78 登记 r9 的 N-01—N-07、r10 的 N-08 / N-09 | 未据这些可读性项目要求本轮整改，不把建议变成无限开工门槛 |

早期 N-17 已由 §3 的构造证明及最高第 4 项重定性为 SR14-B01，不能同时在本节保持“整体可 PASS”。SR14-B02 是 D019:42 的正常成功路径反例，不是无事实地升级既有建议。

## §5 五项判据整体裁决表

| 最高判据 | 独立证据与边界 | 整体裁决 |
|---|---|---|
| 1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | 29/29 原件相等；196 行覆盖校验、保护指纹通过；D019-3 正常合并空组反例成立 | FAIL：覆盖没丢，功能义务有缺口，SR14-B02 |
| 2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。 | 接缝表及组合根注入；无 identity→library import；三项边界测试通过；片段注入 fsOps 可执行 | 方案层成立，不宣称未来代码已验收 |
| 3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | 单一 moveAll/filePlan/分组职责；r14 唯一落笔表；旧计数失效；留档没有成为运行时补丁层 | 本项成立，不豁免功能缺口或重复判定 |
| 4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | 所核接缝有调用方、没有新增假想恢复器；但 r6:107 重复检查构造保证，当前明确保留 | FAIL，SR14-B01 |
| 5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | 单一落笔表及总量句、三串复算；两类枚举职责区分；moves 共享回退计划 | 已核方案结构和 r14 记录收敛成立，修改继续落回既有职责 |

五项没有同时成立，不能整体 PASS。历史记录阻断闭合与本次全链 FAIL 同时成立；不能再补一轮计数说明来替代 §3 的实质闭合。

## §6 只读声明

- 本轮唯一创建文件为 artifacts/B03/remediation-plan-m02-second-review-r14.md；写前确认不存在，使用 CreateNew 防止覆盖。
- 未修改 src/、tests/、ledger/、_intake/、tools/、sources/ 或任何既有 artifacts 文件；未创建合并稿、临时脚本、真实测试目录、会话档案或附属报告。
- 合并、比较及 Node 标准输入探针均在内存。探针目录是 Set，Windows 路径只是字符串，没有磁盘写入调用。初次探针因漏传 standardName 未完成，修正内存调用参数后重跑；本报告只采成功重跑的结果。
- 三项项目校验先检查脚本没有写入调用后执行；领域边界测试只读现盘源文件。未运行会用真实临时目录的全量 npm test。
- 未读取禁止 tag、旧工程、旧补丁链或 .codebuddy-accounts 历史会话；本次 r1—r14 是任务明确指定的新工程方案链。
- 使用过一项只读辅助核对，未让其写文件或参与整改。本报告采用的反例、指纹、原件比较、内存合并及计数，均由签署席另外独立重跑；最终裁决与唯一报告由本席负责，不将辅助意见作为终审证据替代。
- 创建前重核全部任务绑定及 r10 一审内部绑定；创建后再核任务绑定，确认这些输入无变化。没有对全仓作逐文件快照，不将“本席未写”夸大成证明外部并行操作无变化。
- 本次按 Stop That Shit review 工作，只读来自任务边界；未声称存在 Hook 强制拦截。

## §7 报告字节与 SHA256

完整文件字节数：37742 B。编码 UTF-8 无 BOM，LF，CR=0。
指纹口径沿用前审的“排除末尾指纹行及其前 LF”：下行给出该精确前缀的字节数与 SHA256 全值。含哈希字段的最终整文件 SHA256 不能再作为同一字段原值嵌入自身；最终完整文件 SHA256 在落盘后由 Get-FileHash 实算，并随交付消息给出，不把前缀指纹冒称整文件指纹。
报告指纹（不含本行及其前的 LF）：37609 B / SHA256 = 54968174753713A5E9B9B341DCDFC3DC33E9C68306864AF196268E51F7D893A6
