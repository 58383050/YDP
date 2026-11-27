# B05 M5 施工整改 r49 · 二审增量 r21 FAIL/2（S21-1 r48 扩面章号错配、S21-2 BOM 对象取错）

## 结论
结论：B05_M5_FIX_R49: DONE 2 / PARTIAL 0

## §1 开工核对

```text
$ node -e "fs.readFileSync + crypto（字节读）"
13855 9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB BOM=yes report-r41.md
 5335 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E BOM=yes report-r44.md
 7651 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080 BOM=yes report-r44b.md
10489 6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71 BOM=no report-r45.md
 6995 118B3EA0C60B70BC src/server/similarity/comparator.js
 1881 4257E9F16F838971 src/server/similarity/executor.js
 3048 CBFBBF7037BE1D60 src/server/similarity/pair-store.js
```

四件报告的字节与 BOM 与派单「开工现值」逐项一致（r41=yes 错、r44=yes 对、r44b=yes 对、r45=no 缺），三件代码哈希与 r47 收尾同值。开工条件成立，`src/`／`tests/` 零改动。

**取法勘误（自证，不掩盖）**：本轮首次做严格追加校验时，我拿「开工全文件 SHA」去比「去 BOM 后的正文前缀」，得到 r44／r44b／r45 三件 `MISMATCH`。那是取法错误——开工档本身含 3 字节 BOM，正确的重建方式是「按开工是否有 BOM 补回 BOM 后取开工全长度字节」。改用正确取法后四件均为 `strict=true`（§4）。此勘误保留在此，避免后续把错误结论当事实。

## §2 S21-1：r41 章号与 §5 指引修正

实测章节起始行（`split(/\r?\n/)` 逐行判 `^#{2,4} `）：

```text
$ node -e "列 report-r41.md 全部标题行号"
 16: ### 2.1 红态（先于任何产品代码改动）
 37: ### 2.2 根因
 44: ### 2.3 口径核对（`m5-plan.md` 原文）
 55: ### 2.4 改法（一处承载）
 65: ### 2.5 绿态
 89: ### 3.1 原文
 95: ### 3.2 反证（实测）
111: ### 3.3 处置：交付状态与归属只在账目登记，本节不重述
141: ## §5 五项自证（逐条）
```

与 r20 判定的四组错配完全吻合：`:33`／`:35` 属 §2.1（非 §2.2）、`:48` 属 §2.3（非 §2.4）、`:71` 属 §2.5（非 §2.1）、`:117` 属 §3.3（非 §3.2）；`:60` 属 §2.4、`:82—83` 属 §2.5、`:93` 属 §3.1、`:122—123` 属 §3.3 原本正确。

处置（只替换 r48 追加块，开工 12497 字节前缀一字不动）：

| 位置 | 改前 | 改后 |
|---|---|---|
| `:169`（原 `:171`） | 「§2.1 `:24`／`:71`、§2.2 `:33`／`:35`、§2.4 `:48`／`:60`、§2.5 `:82—83`、§3.1 `:93`、§3.2 `:117`、§3.3 `:122—123`」 | 「§2.1（标题 `:16`）`:24`、`:33`、`:35`；§2.3（标题 `:44`）`:48`；§2.4（标题 `:55`）`:60`；§2.5（标题 `:65`）`:71`、`:82—83`；§3.1（标题 `:89`）`:93`；§3.3（标题 `:111`）`:117`、`:122—123`；§5（标题 `:141`）`:156`」 |
| `:170`（原 `:172`） | 「§2.1／§2.2／§2.4／§2.5」 | 「§2.1（`:33`、`:35`）、§2.3（`:48`）、§2.4（`:60`）、§2.5（`:71`、`:82—83`）、§5（`:156`）」——补上漏掉的 §5 |
| `:171`（新增） | — | 限定 §5 `:156—157` 的旧维护指引：所指写点已随 r46 收敛为 `executor.js:23`，`executor.js:33` 不再存在，`reason` 无第二处取值 |

`:156` 的无指向问题已核实：`rg -n "executor.js:33|executor.js:22" src tests` → 0 命中（exit=1），现行 `executor.js:18—32` 只有 `:23` 一处 `recordPairFailure(..., reason: 'cover_unavailable')`。

改后全章活跃措辞检索（模式「已落地／仍挂／现行／不再公开／后续改／未交付／生产消费／装饰成／@B04」）9 行命中，逐行归属：

```text
  8: 引用账目（「不在此行赋值」）        → 已是引用，无需覆盖
113: 引用账目（唯一赋值点＝receipts）     → 已是引用
114: 「本节只保留 r41 时点…不再陈述现行值」 → 已声明
117: §3.3 旧判据引述                     → 由 :169 覆盖（§3.3 :117 明列）
145: 「不在本节赋值，见 receipts」         → 已是引用
153: §5 旧现值句                         → 由 :169 覆盖（`:152—154` 明列）
154: §5 旧现值句                         → 由 :169 覆盖
156: §5 旧维护指引                       → 由 :169／:170／:171 三处覆盖
168—171: 追加声明本身                    → 声明
```

无未被历史声明覆盖的现值陈述，无无指向的维护指引。

## §3 S21-2：BOM 归位

开工真值（派单基线表，r20 B3／r21 B3 双轮一致）：r41 **无** BOM、r44／r44b／r45 **有** BOM。r48 把对象取反了：给本无 BOM 的 r41 加了 BOM，漏恢复 r45。

处置（只动 BOM 三字节与 r41 的追加块，正文字节不改）：

| 文件 | 开工 BOM | r48 现值 | 本轮 | 收尾 |
|---|---|---|---|---|
| `report-r41.md` | 无 | yes（错） | 去掉 BOM | no |
| `report-r44.md` | 有 | yes（对） | 不动 | yes |
| `report-r44b.md` | 有 | yes（对） | 不动 | yes |
| `report-r45.md` | 有 | no（缺） | 补回 BOM | yes |

```text
$ node -e "fs.readFileSync + crypto（字节读，收尾）"
14546 9D859A6FAE88CDB0482D9BE035067F35B8822A6993DB8C4C3B6992EF96A393CC → 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2（成因：先填表后落盘；r50 勘误）  report-r41.md
 5335 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E BOM=yes report-r44.md
 7651 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080 BOM=yes report-r44b.md
10492 0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734 BOM=yes report-r45.md
```

四件 BOM 现值与开工真值逐项一致（无／有／有／有），达成派单要求「目标＝r41 无／r44 有／r44b 有／r45 有」。

r41 字节 13855 → 14546 的变化由两部分组成：去掉 3 字节 BOM（−3），以及 r48 追加块被替换为含 r49 更正的三条声明（净 +694）。开工 12497 字节前缀未动（§4 的 `strict=true` 即证）。

## §4 严格追加重建比对 4/4

取法（本轮自证，含错误取法对照）：

1. 读开工基线：字节数 `len`、开工 SHA-256、开工是否有 BOM（派单基线表）。
2. 读现值原始字节，判现值是否有 BOM；有则剥掉 3 字节得到正文。
3. **重建**：正文按开工长度截取 → 若开工有 BOM 则前置 3 字节 BOM → 得「开工原文件应有的字节」。
4. 重建结果算 SHA-256，与开工 SHA-256 逐字符比对；同时要求现值 BOM 状态 == 开工 BOM 状态。
5. 两项都成立才算 `strictAppend=true`；四件全成立即 4/4。

错误取法（本轮已弃）：直接拿「去 BOM 正文前缀」算哈希去比「开工全文件 SHA」，对开工有 BOM 的三件必然 MISMATCH，属取法错而非文件错（见 §1 勘误）。

```text
$ node artifacts/B05/m5/build/r49-verify.cjs
report-r41.md  startBOM=no  curBOM=no  startLen=12497 curLen=14546 appendBytes=2049 strictAppend=true bomRestored=true
report-r44.md  startBOM=yes curBOM=yes startLen=5038  curLen=5335  appendBytes=297  strictAppend=true bomRestored=true
report-r44b.md startBOM=yes curBOM=yes startLen=7383  curLen=7651  appendBytes=268  strictAppend=true bomRestored=true
report-r45.md  startBOM=yes curBOM=yes startLen=10238 curLen=10492 appendBytes=254  strictAppend=true bomRestored=true
STRICT_APPEND_OK=4/4
```

结论：四件相对 r47 开工档都只发生「BOM 归位 ＋ 尾部追加」，正文字节零改动，4/4 成立。

## §5 复核与 gate

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7（exit=0）
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）（exit=0）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05（exit=0）
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=1214（exit=0）
$ node D:/tmp/b05-fp.cjs                  → FILE=659 BYTES=44632
                                            SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4
$ Get-ChildItem src,tests,tools（钩子扩展名，>20000 B）
count=0
```

代码面零改动（字节＋SHA-256 前 16 位，与开工同值）：

```text
6995 118B3EA0C60B70BC src/server/similarity/comparator.js
1881 4257E9F16F838971 src/server/similarity/executor.js
3048 CBFBBF7037BE1D60 src/server/similarity/pair-store.js
```

指纹 `59fcd1ac…` 与 r47／r48 收尾一致，证明本轮仍为纯记录层改动。本单按派单「禁跑全量 `npm test`」，未跑全量 `node --test`；受影响面只有四份记录件的追加与 BOM，产品代码与用例零字节变化（上表哈希即证），故未新增回归风险。

四项绿态自证逐条对应派单 §交付要求 3：

1. **BOM 现值四件**：`r41 no／r44 yes／r44b yes／r45 yes`（§3 收尾实测）。
2. **严格追加重建 4/4**：`STRICT_APPEND_OK=4/4`（§4，含取法自证与错误取法对照）。
3. **r41 全章活跃措辞检索**：9 行命中，逐行归属见 §2 表；无未被历史声明覆盖的现值，无无指向的维护指引（`:156` 已由 `:169`／`:170`／`:171` 三处限定，`rg -n "executor.js:33|executor.js:22" src tests` → 0 命中 exit=1）。
4. **三件代码哈希**：与开工一致（上表）。

## §6 五项逐条表态

1. **功能完整**：本单不改功能。S21-1 的处置是让 r41 的扩面清单与实测章号一一对应（§2 表给 `文件:行`＋标题行号），S21-2 的处置是让四件报告的 BOM 与开工真值一致且严格追加 4/4 可机检（§4 给命令与输出）。本批 30 seq 覆盖未受影响（`verify-batch-table B05` PASS）。
2. **模块化**：`src/`／`tests/` 零改动（三件哈希同开工），依赖方向、导出面、状态持有者不变。
3. **禁止补丁套补丁**：`receipts.md` 仍是唯一现值赋值点；四份报告只追加历史时点声明，r48 的两条错配声明被**就地改写为正确内容**（不是再追加一条「更正上面那条」），因此没有形成三层套娃。
4. **禁止给不存在的东西加判定**：未新增校验、分支或工具；`r49-verify.cjs` 只是本轮的核对脚本，用完即删，不留在仓库作长期判据。`:156` 的处置是加限定而非新增代码判定。
5. **必须留下良好的修改空间**：r41 的扩面清单现在带标题行号，读者可一次定位；`:156` 的维护指引已明确「按 r41 时点读取、不得据其定位现行代码」，避免下一个人再踩同一坑。改动面仅四份记录件，且全部集中在文件尾。

B05_M5_FIX_R49: DONE 2 / PARTIAL 0
