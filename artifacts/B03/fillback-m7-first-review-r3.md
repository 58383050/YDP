# B03 M7 一审 r3 报告（续办：复核 r2 两条 FAIL 闭合 + 主控自查新增第三本账同步）

判据 = 项目最高要求（五项原文照抄）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮为同一任务第三轮一审，逐条回源码/原件复核，不采信作者自述，不因前两轮已审过而降低核验强度。审核对象＝账目是否准确；§2.3-4 之改判成立性为内容层，已回源码核。

---

## §0 五候选哈希自核（门禁）

实跑 `sha256` 与字节数，与派单 §1 表逐行比对：

```
  G_需求到新实现_验收矩阵.csv        283241 B  7f9e54f0c59d9de3  MATCH
  fill.json                          338314 B  a316112d4470bff9  MATCH
  rule-table.md                      506528 B  f5f6e327d3b4bddf  MATCH
  fillback-m7-report.md              34494 B  97c2c7e82c66a7cb  MATCH
  fillback-m7-remediation-r2.md      13541 B  1af5b604df473ce5  MATCH
  ALL MATCH? True
```

全值：

| 候选 | 字节 | SHA-256 | 结论 |
|---|---:|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 283241 | `7f9e54f0c59d9de396b0934803423635caaaaf08b30986aeb5c43eddbb760d63` | 一致 |
| `artifacts/B03/fill.json` | 338314 | `a316112d4470bff91c2ab4c885f4f9d7205edfe19296a582948f092485c67905` | 一致 |
| `artifacts/B03/rule-table.md` | 506528 | `f5f6e327d3b4bddf30f0eb3775632485b6011fb0e39ffec6ad967c4f2f1b8288` | 一致 |
| `artifacts/B03/fillback-m7-report.md` | 34494 | `97c2c7e82c66a7cbea724b4d9b8c2badd5dd9ef3f6c4c8dc3d678610da62a969` | 一致 |
| `artifacts/B03/fillback-m7-remediation-r2.md` | 13541 | `1af5b604df473ce513925b9fb2a2e98ed63ea56ca6bfb4201e114abdfbe1d69a` | 一致 |

**门禁 PASS**，继续裁定。

---

## §1 必审清单逐项结论（PASS/FAIL + 文件:行 + 该行原文）

### §2.1 E01 闭合复核（撤回理由准确性）

**§2.1-1 PASS｜三候选禁用 blanket 断言 0 命中**

对 CSV／`fill.json`／报告三份文本逐一统计 8 个字面族＋1 个正则族（`§6.1\s*[（(]\s*b\s*[)）]\s*不成立`，可捕获空格／全角变体）：

```
无生产状态源                 csv=0 fill=0 report=0
第三要素无状态源               csv=0 fill=0 report=0
§6.1 (b) 不成立           csv=0 fill=0 report=0
§6.1(b) 不成立            csv=0 fill=0 report=0
§6.1 （b） 不成立           csv=0 fill=0 report=0
§6.1（b）不成立             csv=0 fill=0 report=0
§6.1 (b)不成立            csv=0 fill=0 report=0
§6.1  (b) 不成立          csv=0 fill=0 report=0
regex §6.1…(b)…不成立  csv=0 []  fill=0 []  report=0 []
```

替换后的精确字面未被误删，仍在：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 中 `G-CAND-99`／`G-CAND-100` 实际证据末句原文 `改判依据（r8/SR3-E02）：BATCH_PLAN §6.1 条件 (b) 不成立（本批无前台图片生产调用链），待依赖→未实现，depends 保留`；`fill.json` seq 191／195 `ev` 同句式各 1 处；三候选「§6.1 条件 (b) 不成立」计数 CSV 2／fill 2／report 0。字面避让未丢失判据。

**§2.1-2 PASS｜替换文本含四事实，且 CSV 192 与 fill seq 184 同步**

`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 中 `G-CAND-192` 实际证据列（col 8）原文：

> `tests/e2e/account-buttons-interaction.spec.js:171-185/:201-221 真实导航断言成立（hash 形态＋review-workbench 可见）；tests/e2e/account-buttons-visual.spec.js:222-236 只断言子串「人工处理」、不断言状态依赖、抓不住常量缺陷；结论：第三要素为 SourceButtons.vue:179 硬编码常量 manual:'已进入人工处理' 不读状态；review_item.status 查询链真实存在（GET /api/review/items?subject= 按 subject_key 精确查询）但止于 ReviewWorkbench.locateByIssue 详细记录定位、未接入悬停提示；账号故障 subject_key=acct:… 无 review_item 投影（@B08 未建）按 subject 查得 notFound → 第三义务段未交付，按 BATCH_PLAN.md:245 段级最严整行记未实现；@B08 建成后可改判`

`artifacts/B03/fill.json` seq 184 `ev` 为同一四事实口径（末句 `（一审 E01 撤回升级、整改 r2 精确口径）`）。四事实逐项脚本判定：a（`:179` 硬编码常量）CSV True／fill True；b（查询链止于 `locateByIssue` 详细记录定位、未接悬停提示）CSV True／fill True；c（`acct:` 无 `review_item` 投影 `@B08 未建`）CSV True／fill True；d（`BATCH_PLAN.md:245` 段级最严整行未实现）CSV True／fill True。

**§2.1-3 PASS｜四事实回源码独立核，不采信作者自述**

- (a) `src/web/artist-panel/SourceButtons.vue:179` 原文 `                manual: '已进入人工处理',`（所在 `tooltip` 对象 `:173-180`，`reason` 取 `faults`、不含 `status`）；`:49` 原文 `      <div data-testid="tooltip-manual">{{ hoverAccount.tooltip.manual }}</div>`——悬停提示只读本地 `tooltip.manual`，不读 `review_item.status`。
- (b) 查询链确实存在且是生产可达：`src/server/attribution/routes.js:16-25` 暴露 `GET /api/review/items` 并透传 `status`／`kind`／`subject`；`src/server/attribution/repository.js:122-143` `listItems` 中 `:134` `wheres.push('subject_key = ?')`、`:139-140` `SELECT … status, … FROM review_item`；`src/server/main.js:205` `...createAttributionRoutes({ review, ai, societies }),` 生产挂载；消费端 `src/web/review/ReviewWorkbench.vue:161` `async locateByIssue(issue) {` / `:162` `const data = await this.fetchUnfiltered(\`subject=${encodeURIComponent(issue)}\`);` / `:163` `if (data.items.length === 0) {` / `:164` `this.notFound = issue; // 未找到态＋列表退路（499(3)）` —— 链止于「详细记录定位」，未接回 `SourceButtons.vue:49`。
- (c) `src/server/account-health/faults.js:7` 原文 `  return \`acct:${accountId}:${kind}\`;`；全仓 `acct:` 仅此 1 处，`review_item` 唯一写入口 `src/server/attribution/repository.js:100-106` `createItem({ kind, subjectKey, evidence })` 的两处调用方（`review.js:108` `receiveItem`、`review.js:506` 导入）均无 `acct:` 构造 → 账号故障无 `review_item` 投影，`@B08 未建` 成立。
- (d) `ledger/BATCH_PLAN.md:245` 原文 `1. **按义务段判，不按 \`seq\` 整条判**：一条 \`seq\` 的多段原文逐段落甲／乙（判定分支 D），取段级最严；部分段已交付、部分段未交付 → 整行判「未实现」并在 \`loc\` 里写明哪几段已交付、哪几段缺。**不得**因「有一段落了代码」判整条已实现。`

按派单 §5 裁示：r2 判据是「blanket 断言回查即断」，查询链既真实存在，断言写精确即可；这与「状态仍判未实现」不矛盾。本项四事实与源码一致。

**§2.1-4 PASS｜撤回未被静默翻回**

`G-CAND-192` CSV 状态列（col 9）值 `未实现`；`fill.json` seq 184 `status` = `未实现`。两处均未被改回「已实现／待依赖」。

### §2.2 E02 闭合复核（008 迁移字面清零）

**§2.2-1 PASS｜三候选 `008 迁移` = 0**

```
csv = 0   fill = 0   report = 0
csv "008迁移" = 0   fill "008迁移" = 0   report "008迁移" = 0
```

**§2.2-2 PASS｜fill.json 五处指名 `008_attribution_columns.sql`，`:5/:6/:8` 列归属正确**

实测 `fill.json` 全文 `008_attribution_columns.sql` = 5 处，分布与原文：

| seq | 字段 | 原文片段 |
|---|---|---|
| 473 | `loc` | `…upsert（main_artist_id 列，008_attribution_columns.sql:6）＋work_participant 参与行…` |
| 482 | `loc` | `…原 Y 保留＝008_attribution_columns.sql:5 yid 列与 review_item.evidence…` |
| 486 | `loc` | `…→ 008_attribution_columns.sql:8 p_link_state CHECK（none/link…` |
| 491 | `ev` | `…（ai_proposal 表 008_attribution_columns.sql＋ai_gate evidence 条目）…` |
| 492 | `loc` | `…审核日志＝review_decision 表（008_attribution_columns.sql before/supersedes/status）…` |

回 `src/server/db/migrations/008_attribution_columns.sql` 核：`:5` `ALTER TABLE work_attribution ADD COLUMN yid TEXT;`、`:6` `ALTER TABLE work_attribution ADD COLUMN main_artist_id INTEGER;`、`:8-9` `ALTER TABLE work_attribution ADD COLUMN p_link_state TEXT NOT NULL DEFAULT 'none' / CHECK (p_link_state IN ('none','linked','disputed'));` —— `:5`=yid、`:6`=main_artist_id、`:8`=p_link_state 三处列归属全部正确。该文件 `UNIQUE` 计数 0（无错锚来源）。另 `seq 473 loc` 残留 `008 :13` 指 `review_item` evidence 列（`:13` `ALTER TABLE review_item ADD COLUMN evidence TEXT NOT NULL DEFAULT '[]';`）、`seq 486 ev` 残留 `008 CHECK 三值`，均为精确的列/约束行号引用，不是 `008 迁移` 错锚。

**§2.2-3 PASS｜报告自核行范围写「三候选」**

`artifacts/B03/fillback-m7-report.md:217` 原文（节选）：

> `…自核：B03 G 行四态 65 / 26 / 30 ＝ 121（脚本遍历 \`Object.values(fill.rows)\` 按唯一 id 统计）；三候选 008 错锚字样 0 处（CSV 0 / 报告 0 / fill.json 0——fill.json 五处由整改 r2 补齐）、「002_attribution.sql:14」≥1 处；…`

范围已由 r2 的「CSV 与报告内」扩为「三候选」并逐一列出三份 0 计数。字面用「008 错锚字样」而非精确 `008 迁移`，见 §3 N01（观察项，不阻断）。

**§2.2-4 PASS｜002 锚点未被 008 覆盖**

CSV 中 `002_attribution.sql:14` = 1 处、`UNIQUE (kind, subject_key)` = 1 处；`src/server/db/migrations/002_attribution.sql:14` 原文 `  UNIQUE (kind, subject_key)` 为本批唯一权威锚点。

### §2.3 主控自查新增项：第三本账 `rule-table.md` seq 474 同步

**§2.3-1 PASS｜474 行三列与 fill 逐字一致**

转义感知解析 `artifacts/B03/rule-table.md`（10 列，`\|` 不切列），seq 474 行（序号 85，id `G-CAND-495`）：

```
[9] 状态 = '已实现'                | ==fill.status? True
[6] 实现位置 == fill.loc?          True
[8] 证据 == fill.ev?               True
[7] 验收计划 == fill.plan?         True
列数 = 10
```

**§2.3-2 PASS｜独立复跑 T4，`[5]` 原文列逐字未动**

独立执行 `node tools/verify-batch-table.mjs B03`，全量输出：

```
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 44 / 已实现 95 / 未实现 57
PASS BATCH-TABLE B03
```

`PASS T4 原文逐字` 成立。报告 `fillback-m7-report.md:193` 亦声明 `[5] 原文列与 [7] 验收计划列一字未动`。

**§2.3-3 PASS｜三账 196 行状态集合一致、逐行 0 MISMATCH**

以 `ledger/BATCH_PLAN.json` 的 B03 assignments（196 条，唯一 seq 196）为集合基准：

```
fill.json : {'已实现': 95, '待依赖': 44, '未实现': 57}
rule-table: {'待依赖': 44, '已实现': 95, '未实现': 57}
equal? True
per-row MISMATCH count: 0 []
```

与派单期望 `{"待依赖":44,"已实现":95,"未实现":57}` 完全一致。

**§2.3-4 PASS｜改判本身成立（内容层，不因「三账一致」放过）**

- `src/web/artist-panel/ArtistRow.vue:27` 原文 `      <span v-if="isSociety" class="artist-row__society">社团</span>`——社团行常显「社团」标识；`:15` 原文 `    <label v-if="isArtist" class="artist-row__select">`——勾选框仅个人画师行。
- `tests/e2e/artist-panel/row-state.spec.js` 三类断言齐备：
  - :168 `  await expect(societyRow.locator('.artist-row__society')).toHaveText('社团');` 且 `:169-175` `  // (1) 先标签后名称（DOM 顺序）` + `compareDocumentPosition … DOCUMENT_POSITION_FOLLOWING` + `  expect(order).toBe(true);` → 标签在名称左侧；
  - `:177-179` `  await expect(societyRow.locator('input[type="checkbox"]')).toHaveCount(0);` / `  await expect(societyRow.locator('.account-button')).toHaveCount(0);` / `  await expect(societyRow.getByTestId(\`manage-s${seeds.society.id}\`)).toHaveCount(0);` → 社团行无勾选／账号／管理钮；
  - `:182` `  await expect(page.getByTestId(\`artist-row-${rowKey(seeds.scan.artistId)}\`).locator('.artist-row__society')).toHaveCount(0);` → 个人画师行不标社团。

三类断言与 `ArtistRow.vue:27/:15` 相互印证，G-CAND-495（seq 474）改判「已实现」的生产渲染＋实跑断言依据成立，非为凑数。

### §2.4 全量回归（8 项，不得抽样）

**§2.4-1 PASS**｜121 条 B03 G 行四态：`{'未实现': 30, '已实现': 65, '待依赖': 26}`，占位/OTHER 0。集合基准 `ledger/BATCH_PLAN.json` B03 assignments 之 G-CAND 唯一 id（126 条 assignment 行中 `G-CAND-126…130` 各重复 1 次 → 121 唯一 id）。状态串分布实测：`已实现/已验收` 65、`未实现` 28、`未实现（提示卡归 @B08…）` 2、`待依赖 @B02、@B04` 9、`待依赖 @B08` 6、`待依赖 @B04` 5、`待依赖 @B02、@B12` 2、`待依赖 @B04、@B08` 2、`待依赖 @B05` 1、`待依赖 @B02` 1。

**§2.4-2 PASS**｜原始占位组三列消占位：原始表 121 条 B03 G 行 `状态` 全为 `未设计/未实现/未验收`、`新工程实现位置` 全为 `待新E1设计`、`实际证据` 全为 `未执行`；工作副本 121 行三列（col 6/7/8）全部非空，且全表无 `待新E1设计`／`未设计/未实现/未验收`／`未执行` 残留（占位 0）。派单所指「32 行」为 M7 期初仍占位的子集，本轮以更强的「121 行全覆盖」核，三列非空且可回查锚点齐备。7 条待依赖 `depends` 与 CSV `@Bxx` 逐条一致：

```
G-CAND-151 seq=144 depends=B02,B12  CSV@=B02,B12  OK
G-CAND-152 seq=145 depends=B04      CSV@=B04      OK
G-CAND-174 seq=166 depends=B04,B08  CSV@=B04,B08  OK
G-CAND-180 seq=172 depends=B08      CSV@=B08      OK
G-CAND-181 seq=173 depends=B08      CSV@=B08      OK
G-CAND-499 seq=478 depends=B08      CSV@=B08      OK
G-CAND-520 seq=499 depends=B08      CSV@=B08      OK
ALL 7 OK? True
```

**§2.4-3 PASS**｜`SUP-06` = `已实现/已验收`、`SUP-11` = `未实现`、`SUP-13` = `未实现`；`fillback-m7-report.md:129-131` 声明「**B03 因此不能收口（如实上报）**……SUP-11、SUP-13 判未实现，两条后发裁决行未勾满；按最高要求 1 与收口判据（勾选表勾满才收口），B03 仍不能整批收口」，与 CSV 实态一致（另 14 条后发行仍占位，见 §3 N05）。

**§2.4-4 PASS（含计数口径观察，见 N02）**｜CSV 结构实测：`BOM: True`、`CRLF count: 556 / LF count: 556`、总字节 `283241`；`csv.reader` 解析 556 行（1 表头 + **555 数据行**）；按 `\r\n` 切分 557 段（末段为空）。原始表 537 行（1 + 536 数据行，LF 结尾），added 19（`SUP-01…15` + `REQ-D019-1…4`）、removed 0，`ORIGINAL header same: True`。表头正文（去 BOM／去 CR，143 B）sha256 两文件同为 `ca1ddbdab74aa2f3faaf6b884a70d6e9fdcfc35fae48ab150509669da8157973`，逐字未改。536+19=555 数据行守恒成立；派单「556 data rows / 557 lines」为把表头计入「data rows」、把末尾空段计入「lines」的计数口径（与整改 r2 §3「557 segments / 556 lines」同），非结构差异。

**§2.4-5 PASS**｜`fill.json` 196 键（rows 为以 seq 字符串为键的 dict），键集合 `==` `BATCH_PLAN.json` B03 assignments 的 196 个 seq：`equal? True`、`extra: []`、`missing: []`。

**§2.4-6 PASS**｜`git status --short -- src/ tests/` = `96` 行；`src/` 最新 mtime `2026-11-10 05:59:35.1420244000 src/web/main.js`，`src/`+`tests/` 全域最新即 `05:59:35`（与派单基线一致，M7 未触碰）。tests mtime 口径差异见 §3 N04。

**§2.4-7 PASS**｜四支校验器末行实跑：

```
=== v1 last line ===  PASS V1–V7
=== v2 last line ===  PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== v3 last line ===  PASS BATCH-TABLE B03
=== v4 last line ===  PASS ZERO-READER keys=542
```

四支退出码均 0。

**§2.4-8 PASS**｜`node --test` 实跑末段：

```
ℹ tests 641
ℹ suites 0
ℹ pass 640
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 8654.5596
```

`tests 641 / pass 640 / fail 0 / skipped 1`，与上一轮计数完全相同，无需解释变动用例。

---

## §2 FAIL 清单

### B03M7R3-E01｜报告「候选哈希」块两行仍为 r2 期旧值，与本报告 L201 自相矛盾、且不可对实际文件回查

- **位置（文件 + 唯一可 grep 字面）**：
  - `artifacts/B03/fillback-m7-report.md:222`：`  \`8eee890ab18ea65fa5e4d3edd3e7c1daaae02dd3c9da703fc5592d68529b8987\` ｜ 282820 B`
  - `artifacts/B03/fillback-m7-report.md:224`：`  \`c402b84231077b7b25cd836757d96179d91e65c384db8ec56724bf7dff56b9c9\` ｜ 337806 B`
- **事实**：这两个哈希／字节是 **r2 期候选值**，出处可回查 `artifacts/B03/fillback-m7-first-review-r2.md:21-22`（`| …验收矩阵.csv | 282820 | 282820 | \`8eee890ab18e…29b8987\` | … | 一致 |`、`| …/fill.json | 337806 | 337806 | \`c402b8423107…b9c9\` | … | 一致 |`）。本轮 §0 门禁实测当前候选为 CSV `7f9e54f0…` / **283241 B**、fill.json `a316112d…` / **338314 B**，与派单 §1 一致。更关键的是**同一份报告** `fillback-m7-report.md:201` 已写明正确当前值：`5. CSV 与 fill.json 零改动，与整改 r2 交付值逐字节一致：CSV \`7f9e54f0c59d9de396b0934803423635caaaaf08b30986aeb5c43eddbb760d63\` 283241 B；fill.json \`a316112d4470bff91c2ab4c885f4f9d7205edfe19296a582948f092485c67905\` 338314 B。` 而 `:226` 的报告自哈希 `c2265e8c…` / 34413 B 经独立复算（`b'\n'.join(lines[:-2])+b'\n'`）又是当前值。即：标题为「候选哈希」的块内三行分属两套时点（L222/L224 为 r2 期、L226 为当前），且 L222/L224 与 L201 对同一事实给出两个不同取值；按 L222/L224 回查实际文件必然失败。整改 r2b 改了本报告（新增 L184-213 节、更新 L217 与 L226），却未同步该块两行——正是派单 r2 所警示的「报告全文多处结论需同步」未闭合。
- **违反的最高要求**：
  - **功能完整**——「证据可回查」：报告作为候选证据，其「候选哈希」块声明的字节／哈希无法与实际候选文件对上，审核链不可回查。
  - **必须留下良好的修改空间**——「同一事实不得在多处重复表示」：CSV／fill.json 候选哈希在报告内 L201 与 L222/L224 两处表示且取值矛盾，同一事实两处不一致。
- **可执行的修法（非建议）**：
  1. 把 `fillback-m7-report.md:222` 整行改作与 L201 一致：`  \`7f9e54f0c59d9de396b0934803423635caaaaf08b30986aeb5c43eddbb760d63\` ｜ 283241 B`；把 `:224` 整行改作 `  \`a316112d4470bff91c2ab4c885f4f9d7205edfe19296a582948f092485c67905\` ｜ 338314 B`。（若本块确为历史快照，则替代修法：在块标题与两行加显式限定「r2 期候选（历史，非本轮候选）」，并删除 L201 与 L222/L224 的重复声明，使当前值只剩一处权威表示。）
  2. 改动后**必须重算** `:226` 报告自哈希（口径＝本文件去掉最后一行哈希值行、保留末尾换行；当前 34413 B / `c2265e8c…`），并把新哈希／字节数写回该行。
  3. 复跑 `node tools/verify-batch-plan.mjs`／`verify-schedule.mjs`／`verify-batch-table.mjs B03`／`verify-readers.mjs` 与 `node --test`，四支末行与 641/640/0/1 不变方可重新提交；本条属记录层改动，按 `ledger/README.md`「重审触发线」判定是否需回一审，不得自行宣告免审。
  4. 重提时派单 §1 的报告哈希须同步更新为新值（该行变化会使本报告候选字节改变）。

---

## §3 观察项（N 系列，不阻断）

- **N01**：`fillback-m7-report.md:217` 自核行写「三候选 008 **错锚字样** 0 处」，用描述性短语而非派单 §2.2-1 的精确字面 `008 迁移`。范围「三候选」已满足、三份实测 `008 迁移` 均 0、且逐一列出 CSV/报告/fill.json 的 0 计数，实质无误；但「错锚字样」无可 grep 的唯一字面，回查性弱于精确字面。建议（非阻断）改作「三候选 \`008 迁移\` 0 处」。
- **N02**：派单 §2.4-4 的「556 data rows（+1 header＝557 lines）」为计数口径表述：实测 555 数据行 + 1 表头 = 556 内容行、556 个 CRLF、按 CRLF 切分 557 段（末段空）。536 原始 + 19 新增 − 0 删除 = 555 数据行，守恒成立；表头逐字未改、BOM+CRLF 成立。非结构缺陷。
- **N03**：`fillback-m7-remediation-r2.md` §5 声明报告哈希 `f8f620cc…` / 30545 B，是 r2b 增写前（约 30545 B）的历史快照；当前报告全文 34494 B / `97c2c7e8…`、去末行 34413 B / `c2265e8c…`。该文档自身自哈希 `b17e10b8…`/13460 B 内部自洽，属历史记录而非当前声明，不构成矛盾，但读者不应据其回查当前报告。
- **N04**：§2.4-6 的 tests mtime 口径：`tests/` 全域最新文件为 `tests/e2e/fixtures/proof.js` `2026-11-10 05:41:44.6804594000`；整改 r2 §3 所记 `04:58:02.008746900` 是最新 `*.spec.js`／排除 fixtures 后的 `tests/e2e/platform-connection.spec.js`。全域最新（src+tests）仍为 `src/web/main.js` `05:59:35.1420244000`，与派单基线一致；两者均不晚于基线，M7 未触碰 `src/`/`tests/` 的守恒结论成立。
- **N05**：CSV 的 19 行后发裁决中，除 `SUP-06`＝已实现/已验收、`SUP-11`／`SUP-13`＝未实现、`REQ-D019-2`／`REQ-D019-3`＝已实现/已验收外，其余 14 行（`SUP-01…05`、`SUP-07…10`、`SUP-12`、`SUP-14/15`、`REQ-D019-1/4`）状态仍为占位 `未设计/未实现/未验收`。本单按派单 §C 范围为 SUP-06/11/13，14 行不在本轮记账范围；但按 AGENTS.md「19 行与 G 行同为收口判据」，收口案须确认其批次归属并逐行勾满——本项进一步佐证「B03 不能收口」，不改变本轮结论。

---

## §4 全量回归实测值（8 项，实跑输出）

```
§2.4-1  B03 G 行 121 四态：{'未实现': 30, '已实现': 65, '待依赖': 26}；占位/OTHER 0
§2.4-2  原始占位组：三列非空 121/121；占位残留 0；7 条 depends 与 CSV @Bxx ALL 7 OK? True
§2.4-3  SUP-06=已实现/已验收, SUP-11=未实现, SUP-13=未实现；报告 :129-131「B03 因此不能收口」一致
§2.4-4  BOM True; CRLF 556 / LF 556; bytes 283241; parsed 556 行(1 表头+555 数据); split 557 段;
         原始 537 行(1+536); added 19; removed 0; header same True; 表头正文 sha ca1ddbda…(143 B) 两文件同
§2.4-5  fill.json 196 键 == BATCH_PLAN.json B03 assignments 196 seq: equal? True; extra []; missing []
§2.4-6  git status --short -- src/ tests/ = 96 行; 全域最新 mtime 2026-11-10 05:59:35.142024400 (src/web/main.js)
§2.4-7  PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19） / PASS BATCH-TABLE B03 / PASS ZERO-READER keys=542
§2.4-8  node --test: tests 641 / pass 640 / fail 0 / skipped 1（与上轮同，无用例变动）
§2.3-2  verify-batch-table 独立复跑：PASS T4 原文逐字；统计 待依赖 44 / 已实现 95 / 未实现 57
§2.3-3  fill 分布 {'已实现':95,'待依赖':44,'未实现':57} == rule-table 分布；逐行 MISMATCH 0
```

---

## §5 结论

§0 五候选哈希门禁全数一致。r2 两条 FAIL 均已闭合：E01 三候选 blanket 断言清零、四事实回源码成立、`G-CAND-192` 维持 `未实现`（§2.1）；E02 `008 迁移` 三候选清零、五处指名 `008_attribution_columns.sql` 且 `:5/:6/:8` 列归属正确、`002_attribution.sql:14` 锚点存续、自核行范围已写「三候选」（§2.2）。主控自查新增的第三本账同步亦成立：seq 474 三列与 fill 逐字一致、T4 独立复跑 PASS、三账 196 行状态集合 44/95/57 且逐行 0 MISMATCH、改判依据 `ArtistRow.vue:27/:15` 与 `row-state.spec.js:168-182` 三类断言实存（§2.3）。§2.4 八项全量回归全部测到派单期望值，四支校验器与 `node --test` 全绿。

惟 `fillback-m7-report.md:222/224` 「候选哈希」块仍为 r2 期旧值，与同报告 `:201` 正确值自相矛盾、回查实际文件不成立，违反最高要求 1（证据可回查）与 5（同一事实不得多处重复表示），列 **B03M7R3-E01** 一条 FAIL，修法见 §2。该条为记录层，闭合后本报告方可进入二审；本轮不构成 B03 收口、不构成功能已实现之判定（prove-it PASS 与二审 PASS 均不得引作收口依据）。

FINAL: FAIL/1
