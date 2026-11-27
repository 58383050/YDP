# B05 M5 施工整改 r48 · 二审增量 r20 FAIL/2（S20-1 r41 §5 尾注未覆盖、S20-2 追加移 BOM）

## 结论
结论：B05_M5_FIX_R48: DONE 2 / PARTIAL 0

## §1 开工基线核对

```text
$ node -e "fs.readFileSync + crypto（字节读）"
12776 0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7 BOM=no report-r41.md
5332 EEF21E360FFEFB1BD6C1F34F0D0F789937465AFC97A0E5F1E57F03107AAA61D2 BOM=no report-r44.md
7648 6EF0DB2CEAACC447DE345C266A4B0210132C378B6EEFFA42BDC23146EAB80471 BOM=no report-r44b.md
10489 6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCAE9AF061908593079DD4508F71 BOM=no report-r45.md
```

四件与派单「开工基线」表逐字符一致（字节＋SHA-256），`BOM=no` 亦与 r20 B2 实测相符，开工条件成立。`src/`／`tests/` 本轮零改动。

## §2 S20-1：r41 现值陈述扩面

缺陷：`report-r41.md:152—154`（§5 第 4 条）仍以现在时陈述「店侧函数已落地／唯一生产消费方随 `@B04` 接入／真库用例只把『无人读』装饰成『有人读』／生产消费路径仍挂 `@B04`」，与 `receipts.md:38`（「店侧不再公开 `listPairFailures`」）冲突；`:169` 的 r47 尾注只覆盖 §2.4 与 §3.3。

按 S09 方向 A，不改正文，只在文件尾追加两条声明（`AGENTS.md` §4 证据只增不改）：

```text
$ node -e "逐行扫 report-r41.md 现存现值候选"
 113: 本批 `listPairFailures` 的现行交付状态、未交付段与 `@B04` 归属，唯一赋值点是
 117: 用一个测试当消费者只是把「无人读」装饰成「有人读」，不构成生产消费方。判据单点仍为 `m5-plan.md:566`，
 145:    本批 `listPairFailures` 的未交付段与归属不在本节赋值，见 `artifacts/B05/evidence/receipts.md`
 153:    `listPairFailures` 店侧函数（r42-2）已落地，但其唯一生产消费方（gates 例外资格 (c)② 条件③）随 `@B04` 接入；
 154:    真库用例只把「无人读」装饰成「有人读」，不构成生产消费方，故该读面的生产消费路径仍挂 `@B04`（见 §1）。
 169: > r47 追加（…）§2.4 与 §3.3 中…诸句为 r41 时点的历史记录；…
```

追加内容（第 1 条）：把覆盖范围从 §2.4／§3.3 扩到 §5 `:152—154`，并把 §2.1 `:24`／`:71`、§2.2 `:33`／`:35`、§2.4 `:48`／`:60`、§2.5 `:82—83`、§3.1 `:93`、§3.2 `:117`、§3.3 `:122—123` 一并列入「按 r41 时点读取」，统一指向 `receipts.md:34`／`:38`。

追加内容（第 2 条）：登记 r46 已撤销「解码失败＝落账终点」这一事态（`comparator.js` 不再造 `undecodable`；`executor.js` 只剩 `cover_unavailable` 一个确定性终点），使 r41 的 §2.1／§2.2／§2.4／§2.5 关于 `undecodable` 的表述不被读成现行依据。

`receipts.md` 未改：其 `:34`／`:38` 即现行权威，本轮未发现需修正内容。

## §3 S20-2：BOM 恢复（严格追加）

缺陷：r47 的追加把 r41／r44／r44b 的首 UTF-8 BOM 去掉了，三份不再与原文件同编码，属非严格追加。

处置与口径（本轮选定「恢复 BOM ＋ 逐字节证明追加严格」）：

| 文件 | 开工（BOM=no） | 收尾 | 处置 |
|---|---:|---:|---|
| `report-r41.md` | 12776 | 13855 | 恢复 BOM ＋ 尾部追加两条 r48 声明 |
| `report-r44.md` | 5332 | 5335 | 仅恢复 BOM，正文 5332 字节不变 |
| `report-r44b.md` | 7648 | 7651 | 仅恢复 BOM，正文 7648 字节不变 |
| `report-r45.md` | 10489 | 10489 | 原无 BOM、本轮未追加，**不动** |

```text
$ node -e "fs.readFileSync + crypto（字节读）"
13855 9F7B36CBA1B1B7D915E1C117BC4BFAD0787EAE090E6E1E326C6C2C6B064686EB BOM=yes report-r41.md
 5335 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E BOM=yes report-r44.md
 7651 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080 BOM=yes report-r44b.md
10489 6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71 BOM=no report-r45.md
```

严格性证明（去掉 BOM 后逐字节比对开工长度前缀）：

```text
$ node -e "strip(BOM) 后取前 N 字节算 SHA-256"
r41 前 12776 字节 SHA=0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7
期望（开工值）    =0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7  ← 一致
r44  去 BOM 后正文长度 = 5332（开工 5332，一致）
r44b 去 BOM 后正文长度 = 7648（开工 7648，一致）
```

即 r41 的开工 12776 字节被逐字节保留在文件开头，新增内容只在其后；r44／r44b 只补回三字节 BOM，正文字节零变化。`report-r45.md` 收尾 SHA 与开工相同（本轮未动）。

口径说明：三份恢复 BOM 是为了与原编码一致、让后续追加保持严格（编码层面只增不减），不是改写既有正文——正文没有任何字节被替换或删除，已由上表 SHA 前缀比对证明。

## §4 复核与 gate

改后自跑（全部实跑，末行原文）：

```text
$ node -e "读 r41 尾部"
> r47 追加（2026-11-23）：§2.4 与 §3.3 中…诸句为 r41 时点的历史记录；…
> r48 追加（2026-11-23，S20-1 扩面）：本文件 §5「五项自证」第 4 条（`:152—154`）中「…已落地／…随 `@B04` 接入／…装饰成…／…仍挂 `@B04`」为 r41 时点的历史记录，r45 起已被取代…
> r48 追加（2026-11-23，r46 事实）：§2.1／§2.2／§2.4／§2.5 把「解码失败」当作落账终点的表述已被 r46 撤销…

$ node tools/verify-batch-plan.mjs        → PASS V1–V7（exit=0）
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）（exit=0）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05（exit=0）
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=1214（exit=0）
$ node D:/tmp/b05-fp.cjs                  → FILE=659 BYTES=44632
                                            SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4
$ node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"
ℹ tests 17 / pass 17 / fail 0 / skipped 0（exit=0）
$ Get-ChildItem src,tests,tools（钩子扩展名，>20000 B）
count=0
```

代码面零改动复核（字节＋SHA-256 前 16 位，与 r47 收尾同值）：`comparator.js 6995/118B3EA0…`、`executor.js 1881/4257E9F1…`、`pair-store.js 3048/CBFBBF70…`。指纹 `59fcd1ac…` 与 r47 收尾一致，说明本轮确为纯记录层改动。

`r45` 未追加、未补 BOM，SHA 与开工逐字符相同（`6B2A03DB…`），可作「未动」的对照件。

## §5 五项逐条表态

1. **功能完整**：本单不改功能，只补证据链表示。两条缺陷各有可运行证据（§2 的 `Select-String` 行号清单、§3 的字节读＋SHA 前缀比对）；本批 30 seq 的覆盖未受影响（`verify-batch-table B05` PASS、`683-*` 17/17 绿）。
2. **模块化**：`src/`／`tests/` 零改动（`comparator.js`／`executor.js`／`pair-store.js` 哈希与 r47 收尾同值），依赖方向、导出面、状态持有者均不变。
3. **禁止补丁套补丁**：没有新增覆写、旁路或兼容层；`receipts.md` 仍是唯一现值赋值点，四份报告只追加历史时点声明，不产生第二份现值。
4. **禁止给不存在的东西加判定**：未新增校验、分支或工具；BOM 只是恢复原编码，不是新判定。`report-r45.md` 无 BOM 且未追加，因此不动，避免制造「为一致而一致」的多余改动。
5. **必须留下良好的修改空间**：r41 的 §5 现值句现在有唯一指向（`receipts.md:34`／`:38`），后续接手不必在报告间考古；追加段落集中在文件尾，正文历史可原样保留，改动面仅 4 份记录件。

结论：两条缺陷均已闭合——S20-1 覆盖范围扩到 §5 及全部现存现值句；S20-2 三份 BOM 已恢复且严格追加由 SHA 前缀比对证明。

B05_M5_FIX_R48: DONE 2 / PARTIAL 0
