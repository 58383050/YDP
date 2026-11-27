# B05 M5 施工整改 r47 · 二审增量 r19 FAIL/2（S19-1 交付现值复本、S19-2 比较器重复判定）

## 结论
结论：B05_M5_FIX_R47: DONE 2 / PARTIAL 0
## §1 开工基线（指纹＋范围树快照，含哈希勘误）

```text
$ node D:/tmp/b05-fp.cjs
FILE=659 BYTES=44632
SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe
```

范围树逐件快照（26 件）落档 `artifacts/B05/m5/build/r47-baseline.txt`。取数命令＝本轮逐件 `Get-Item`（字节）＋`Get-FileHash -Algorithm SHA256`；五个报告件另经 `node -e "fs.readFileSync+crypto"` 字节读复核，两法一致：

| 文件 | 字节 | SHA-256（字节读） |
|---|---:|---|
| `artifacts/B05/m5/build/report-r41.md` | 12497 | `FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058` |
| `artifacts/B05/m5/build/report-r44.md` | 5038 | `1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F` |
| `artifacts/B05/m5/build/report-r44b.md` | 7383 | `DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0` |
| `artifacts/B05/m5/build/report-r45.md` | 10238 | `FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B` |
| `artifacts/B05/m5/build/report-r46.md` | 15906 | `742E56243267CBB7265B2755D513B347E166F224FC753213C1B686EF8093D1E5` |
| `src/server/similarity/comparator.js` | 7140 | `3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA` |
| `src/server/similarity/executor.js` | 1881 | `4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E` |

勘误：本轮首写 §1 时把 r41／r44／r44b 误写成 r44c 轮之前的旧值（`939D1DB6…`／`8FDC74CF…`／`4B234325…`），r45／r46 两个值是从上轮报告抄来的记忆值。原因＝当时未重新实测，沿用了前几轮报告里的行内哈希，而不是取数命令输出。`r47-baseline.txt`（开工实测落档）里的五件值一直正确；首轮未先读该文件再写报告，属登记错误。修正后基线以实测字节为准，`comparator.js`／`executor.js` 两行原值恰与实测一致，是因为这两个值来自 r46 的收尾实测，当时复制无误——其余四件是跨轮陈旧值，故只有这两件对上。

r46 收尾实测补记（供 r47 范围自证比对）：`r46` 交付时 `comparator.js=7140/3C758E7E…`、`executor.js=1881/4257E9F1…`、`683-pair-failure.test.js=4711/32F66E8A…`、`683-list-pair-failures.test.js=3205/28A69C69…`，与本轮开工值一致；r41—r46 五份报告本轮开工值如上表。

## §2 S19-1 交付现值消缺（改前登记）

自跑 `rg -n "listPairFailures" <五份报告＋receipts>`，实际输出落档 `artifacts/B05/m5/build/r47-s191-before.txt`（26 行命中＋`src` 0 命中 exit=1）。逐个陈述现值的位置与处置：

| 文件:行 | 现值主张 | 关系与处置 |
|---|---|---|
| `report-r41.md:153,154` | 「店侧函数已落地，但唯一生产消费方随 `@B04` 接入…真库用例只把『无人读』装饰成『有人读』」 | r19 判的矛盾复本；r41 冻结，不改写正文，§2 末尾追加统一历史时点声明 |
| `report-r44b.md:22,32,34` | §2 标题自称「`report-r41.md` **现行**相关句」，引的是 r45 改前文本；`:34` 以「逐项相符」背书旧口径 | 追加历史时点声明＋指向 `receipts.md`（见本节尾部实况） |
| `report-r44.md:29,30,35` | §1 表列 `154—155`／`156` 的「基准口径，不改」在 r45 后已旧；`§2` 标题自称「现行原文」 | §1 已有「r45 前历史快照」头；本单给 §1 表追加统一尾注；§2 标题补「r47 起为历史时点」 |
| `report-r45.md`（:8,11,13,38—41,52,60,66,72,74,79） | 部分句以现在时描述撤除与读面承担；`§2` 红态段「撤掉…后跑全量…」表述陈旧 | r45 时点施工记录；尾部追加统一历史时点声明 |
| `receipts.md:34,38` | 既有权威（`depends=@B04`、店侧不公开、唯一读面承担） | **不改**：表述即现行权威，未发现需修正内容 |
| `report-r41.md:8,11,87,98,113,122,145` | 已是「不在此赋值／引用账目／r41 时点」句式 | 不构成现值主张，不动 |

`rg -n 'listPairFailures' src` → 0 命中，exit=1；`src/server/crawl/gates.js` 属 B04，不在本单可写面。

方向约束（A）：代码侧零改动；记录侧只追加，不改写既有行。

## §3 S19-2 比较器重复判定（改前登记）

改前命中（`rg -n 'metricsOfPair\(|cover_unavailable|recordPairFailure' src/server/similarity`，原始输出 `r47-s192-before.txt`，9 行）：

- 唯一权威判定＝`executor.js:20—26`（`factsOf.coverState==='unavailable'` ⇒ 落账＋抛错）。
- 重复判定＝`comparator.js:163—167`（由 null 另造同名 `cover_unavailable` 分类）。
- `pair-store.js:66`／`repository.js:24`＝持久化写点／端口装配，不做判定。

现行契约（整改后应成立的形状）：`metricsOfPair(coverA, coverB)` 只按 m5-plan §7 接收「两侧 `coverState='ready'`」的封面字节；null／缺字节属契约违例，由上游供货面负责，比较器不重复分类、不解码、原样上抛底层错误。

## §4 红态（整改前，两判据实跑）

S19-2 探针（真实 `metricsOfPair` + `coverState='ready'` + null 字节）：

```text
$ node --input-type=module -（探针落档 r47-red-probe.txt）
error.name=Error
error.code=cover_unavailable
error.message=cover_unavailable
rows=0
reason=undefined
calls=1
OTHER
exit=0
```

`OTHER`＝实测值；`error.code=cover_unavailable` 且 `calls=1` 证明重复判定在比较前生效（非权威分支）。

S19-1 复本自跑：矛盾复本仍以现在时陈述旧口径（原始输出 `r47-s191-before.txt`；逐行处置见 §2 表）。S19-2 命中自跑 9 行（原始输出 `r47-s192-before.txt`；归属见 §3）。

### §2 尾部实况（记录侧追加，字节级）

```text
report-r41.md   12497 → 12776  0F9C47A75FC2FB1F…  尾部追加 r47 历史时点声明
report-r44.md    5038 →  5332  EEF21E360FFEFB1B…  §1 表尾追加 r47 统一历史口径尾注
report-r44b.md   7383 →  7648  6EF0DB2CEAACC447…  尾部追加 §2 历史时点声明
report-r45.md   10238 → 10489  6B2A03DBEF9DAC31…  尾部追加统一历史时点声明
receipts.md      不改（现行权威；未发现需修正内容）
```

既有正文一律未改行、未删行；上述四件追加内容见各件文件尾部。

## §5 绿态（整改后）

S19-2 同探针（真实 `metricsOfPair`，null 输入属契约违例）：

```text
$ node --input-type=module -（同 §4 探针）
error.name=Error
error.code=undefined
error.message=Invalid input
rows=0
reason=undefined
calls=1
exit=0
```

原始输出：`artifacts/B05/m5/build/r47-green-probe.txt`。`cover_unavailable` 分类在 `comparator` 已消失，违例输入由 sharp 底层错误原样上抛、不落账。

改后命中归属（`rg -n 'metricsOfPair\(|cover_unavailable|recordPairFailure' src/server/similarity`，原始输出 `r47-s192-after.txt`，7 行）：

- `executor.js:23—25`＝唯一权威判定与落账写点；`:28`＝消费点。
- `comparator.js:162`＝比较器导出（无分类，直接 `fingerprint` 解码）。
- `pair-store.js:66`／`repository.js:24`＝持久化写点／端口装配。

S19-1 同命令 `rg`（26 行命中）整改后：四份报告尾部已追加历史时点声明（§2 尾部实况），矛盾复本可辨为历史时点；`receipts.md` 现值未动、仍为唯一赋值点。

```text
$ node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"
ℹ tests 17 / pass 17 / fail 0 / skipped 0
exit=0
```

原始输出：`artifacts/B05/m5/build/r47-green-683.txt`。

## §6 回归与 gate

```text
$ node --test --test-timeout=60000
ℹ tests 1440
ℹ pass 1439
ℹ fail 0
ℹ skipped 1
exit=0
```

原始输出：`artifacts/B05/m5/build/r47-full.txt`。

```text
$ node tools/verify-batch-plan.mjs        → PASS V1–V7（exit=0）
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）（exit=0）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05（exit=0）
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=1214（exit=0）
$ node D:/tmp/b05-fp.cjs                  → FILE=659 BYTES=44632
                                            SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4
$ node tools/export-contract.mjs --out D:/tmp/b05fix47/contract.json --seqs 675-689
SNAPSHOT modules=265 seq=34/15 missing=0 state=0 out=../../../tmp/b05fix47/contract.json（exit=0）
$ Get-ChildItem src,tests,tools（钩子扩展名，>20000 B）
count=0
```

基线指纹 `19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe` → 新指纹 `59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4`（`BYTES` 不变属巧合：本轮正负改动恰好相抵）。

## §7 范围自证（逐文件字节＋SHA-256）

逐件对比落档：开工 `r47-baseline.txt`（26 件）→ 收尾 `r47-after.txt`（26 件，同序同取数命令）。改动 5 件：

| 文件 | 开工字节 | 收尾字节 | 收尾 SHA-256 | 改动内容 |
|---|---:|---:|---|---|
| `src/server/similarity/comparator.js` | 7140 | 6995 | `118B3EA0C60B70BCFDC0CCA6548C8A3F679EB5635BDBD3E7BB7D2C36707AD967` | 删除 null 重复判定（`:163—167`），其余不动 |
| `artifacts/B05/m5/build/report-r41.md` | 12497 | 12776 | `0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7` | 尾部追加 r47 历史时点声明 |
| `artifacts/B05/m5/build/report-r44.md` | 5038 | 5332 | `EEF21E360FFEFB1BD6C1F34F0D0F789937465AFC97A0E5F1E57F03107AAA61D2` | §1 表尾追加 r47 统一历史口径尾注 |
| `artifacts/B05/m5/build/report-r44b.md` | 7383 | 7648 | `6EF0DB2CEAACC447DE345C266A4B0210132C378B6EEFFA42BDC23146EAB80471` | 尾部追加 §2 历史时点声明 |
| `artifacts/B05/m5/build/report-r45.md` | 10238 | 10489 | `6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71` | 尾部追加统一历史时点声明 |

其余 21 件字节与 SHA-256 与开工逐字符相同（`r47-after.txt` 与 `r47-baseline.txt` 同行比对，改动计数＝5）。复核方式＝两份落档逐行差集；`receipts.md` 不在本单可写面，未动。

## §8 五项逐条表态

1. **功能完整**：S19-1 现值复本逐个处置（§2／§5），S19-2 重复判定删除（§5）；可运行证据＝`r47-s191-before/after`、`r47-s192-before/after`、红/绿探针、`683-*` 17/17、全量 1440/1439/1 skip、四校验器 PASS、`export-contract` snapshot。
2. **模块化**：依赖单向未变——`comparator` 仍只经 `wiring/similarity.js:11` 注入 `executor`（`wiring/similarity.js:32—37`），`executor.js:20—28` 是唯一封面不可得判定/落账点；单一职责＝比较器只做指纹与判值，不再做状态分类；无新增 `extends`；无新增全局可变状态（本轮唯一模块级状态仍是既有 `executor.js` 内部 `listeners`）。
3. **禁止补丁套补丁**：删除重复实现而非加兼容层；记录侧以追加历史时点声明的既有权威表示，不新建第二份现值。
4. **禁止给不存在的东西加判定**：`comparator.js:162—168` 现为 `metricsOfPair` → `fingerprint` 直通，契约违例由底层错误原样上抛（绿态探针 `code=undefined／Invalid input`）；唯一判定源 `executor.js:20—26`。
5. **必须留下良好的修改空间**：`reason` 唯一写点 `executor.js:23`；交付状态唯一赋值点 `receipts.md`「M5 缺口」节；本轮只删 5 行＋追加 4 段声明，未引入新的表示。
B05_M5_FIX_R47: DONE 2 / PARTIAL 0
