# B03 M5 账目回填 · 整改 r1 报告（处置 F1-E01）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**整改对象**：`artifacts/B03/m05-fillback-first-review-r1.md` §1.7 / §6 的 **F1-E01**（FAIL / 1）。只修点名处，不涉状态列、不涉 seq 覆盖。

**改动文件（3 个，均为账目/派生层）**：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`（由 `export-batch-table.mjs B03` 重生成，未手写）。
**未触碰**：`src/**`、`tests/**`、`ledger/**`、`sources/**`、`tools/**`、一审报告、既有各报告、`artifacts/B03/snapshots/fill-pre-fbfix-r1.json`、`csv-pre-m5-fillback.csv`、B02 行、其余 188 行 fill / 509 行 CSV。

---

## §0 快照与哈希

**快照说明**：`artifacts/B03/snapshots/fill-pre-fbfix-r1.json` 系本次整改**中断前一次建成**，本轮未重建、未改写；本轮开工前实测其与当时的 `fill.json` 字节一致（同哈希、同字节数 330327），故它就是本轮的改前基线。

| 文件 | 改前字节 | 改前 SHA-256 | 改后字节 | 改后 SHA-256 |
|---|---:|---|---:|---|
| `artifacts/B03/fill.json` | 330327 | `e71b05a10c279c5878675157d63216b11e2b86bee74051ccb129590358ee80fd` | 330641 | `f630b6223cbf80528123ace4523cc5fa7ab4079a5f2f86557b1dfff25577a305` |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 277108 | `4d77deac4e61646a848cd8e0d367905c6d0fc9d765d0c133991347dc1eb14cab` | 277458 | `3019ae5af6dc48e52b7259c63a1fa26f090d064ab1e271bfdddf0536fe50017f` |
| `artifacts/B03/rule-table.md`（派生） | 498967 | `ef58dddc484932ec5b8f3768127866e7e281613cc1ba4a4b1dda3683ef09ec35` | 499279 | `fc6786a69ed5ab45105a912f699fcb5cb38bafafee6ca4993338097670304bcb` |

- 改前 `fill.json` 哈希 `e71b05a1…` **等于**快照 `fill-pre-fbfix-r1.json` 哈希（`sha256sum` 实测同值）→ 快照即改前态，本轮从此继续，未重建。
- 快照件改后复查仍为 `e71b05a1…` / 330327 B（未被改写）；`csv-pre-m5-fillback.csv` 仍为 `516c0e89d6ebb319e7d6033ef9ce6e0d0a463a32f1ca99cd4da67e9759523b24`（未被改写）。
- 派生表两次导出均为 `fc6786a6…` / 499279 B（`export-batch-table.mjs B03` 确定性复现）。

---

## §1 逐处改前／改后对照

### 1.1 唯一字面实证（每处替换后 `grep -c` 恰 1 命中）

```
$ grep -cF -- '<div data-testid="panel-host">' src/web/App.vue          → 1
$ grep -cF -- 'v-if="managerArtist"' src/web/App.vue                     → 1
$ grep -cF -- '<SourceManagerModal' src/web/App.vue                      → 1
$ grep -cF -- 'onAdded(payload) {' src/web/App.vue                       → 1
$ grep -cF -- "new EventSource('/api/artist-panel/stream')" src/web/main.js → 1
$ grep -cF -- "addEventListener('review-changed'" src/web/main.js         → 1
```

行号供人工定位参考（**账目内一律不写**）：`App.vue:17` / `:31`（`<SourceManagerModal`）/ `:32`（`v-if`）/ `:94`（`onAdded`）；`main.js:27` / `:29`。

### 1.2 `fill.json` 8 处（seq 126/129/129/513/188/188/191/193）

写法统一为「`文件` 的 `<唯一字面>` 装配/挂载/处理行」，`loc` 与 `ev` 同口径（`BATCH_PLAN.md` §6.1「一处事实只留一种表示」）。

| # | seq | 字段 | 改前（片段） | 改后（片段） | 裸行号残留 |
|---:|---:|---|---|---|---|
| 1 | 126 | loc | `宿主 src/web/App.vue:31-38（`v-if="managerArtist"`，侧栏不卸载）` | `宿主 `src/web/App.vue` 的 `<SourceManagerModal` 挂载行（`v-if="managerArtist"`，侧栏不卸载）` | 0 |
| 2 | 129 | loc | `宿主 src/web/App.vue:17-28（`data-testid="panel-host"`）。` | `宿主 `src/web/App.vue` 的 `<div data-testid="panel-host">` 容器。` | 0 |
| 3 | 129 | ev | `＝aside 唯一（App.vue:17-28）` | `＝aside 唯一（`src/web/App.vue` 的 `<div data-testid="panel-host">` 容器）` | 0 |
| 4 | 188 | loc | `+ src/web/main.js:27-29（SSE `review-changed` → `bumpReviewRevision`）` | `` + `src/web/main.js` 的 `new EventSource('/api/artist-panel/stream')` 装配行（SSE `review-changed` → `bumpReviewRevision`） `` | 0 |
| 5 | 188 | ev | `(b) 生产链 src/web/main.js:29 → store.js:91-94` | `` (b) 生产链 `src/web/main.js` 的 `addEventListener('review-changed'` 监听行 → store.js:91-94 `` | 0 |
| 6 | 191 | ev | `状态刷新链在（src/web/main.js:29 → ArtistPanel.vue:325 → :469-478）` | `` 状态刷新链在（`src/web/main.js` 的 `addEventListener('review-changed'` 监听行 → ArtistPanel.vue:325 → :469-478） `` | 0 |
| 7 | 193 | loc | `由 src/web/main.js:29 → ArtistPanel.vue:325 → :469-478` | `` 由 `src/web/main.js` 的 `addEventListener('review-changed'` 监听行 → ArtistPanel.vue:325 → :469-478 `` | 0 |
| 8 | 513 | loc | `+ src/web/App.vue:94-97 `onAdded`（写成功回执 + 重取读取面）` | `` + `src/web/App.vue` 的 `onAdded(payload) {` 处理行（写成功回执 + 重取读取面） `` | 0 |

逐行核对（脚本断言，非目测）：8 处所在单元格均 `match` 到对应字面，且 `(?:src/web/)?(?:App\.vue|main\.js):\d+` 匹配结果为空。

### 1.3 验收 CSV 9 处（G-CAND-133/136/196/201/534 的 c7/c9）

| # | G 行 | 列 | 改前（片段） | 改后（片段） | 裸行号残留 |
|---:|---|---|---|---|---|
| 1 | G-CAND-133 | c7 | `宿主 src/web/App.vue:31-38（`v-if="managerArtist"`，侧栏不卸载）` | 与 fill seq126 loc 同一句 | 0 |
| 2 | G-CAND-133 | c9 | `（SourceManagerModal.vue:1-65/122-142，App.vue:31-38）` | `` （SourceManagerModal.vue:1-65/122-142，`src/web/App.vue` 的 `<SourceManagerModal` 挂载行） `` | 0 |
| 3 | G-CAND-136 | c7 | `宿主 src/web/App.vue:17-28（`data-testid="panel-host"`）。` | 与 fill seq129 loc 同一句 | 0 |
| 4 | G-CAND-136 | c9 | `（App.vue:17-28）` | `` （`src/web/App.vue` 的 `<div data-testid="panel-host">` 容器） `` | 0 |
| 5 | G-CAND-196 | c7 | `+ src/web/main.js:27-29（SSE …）` | 与 fill seq188 loc 同一句 | 0 |
| 6 | G-CAND-196 | c9 | `（main.js:29→store.js:91-94→ArtistPanel.vue:325/469-478）` | `` （`src/web/main.js` 的 `addEventListener('review-changed'` 监听行→store.js:91-94→ArtistPanel.vue:325/469-478） `` | 0 |
| 7 | G-CAND-201 | c7 | `由 src/web/main.js:29 → ArtistPanel.vue:325 → :469-478` | 与 fill seq193 loc 同一句 | 0 |
| 8 | G-CAND-534 | c7 | `+ src/web/App.vue:94-97 `onAdded`（写成功回执 + 重取读取面）` | 与 fill seq513 loc 同一句 | 0 |
| 9 | G-CAND-534 | c9 | `（ArtistPanel.vue:45-50/587-609；App.vue:94-97）` | `` （ArtistPanel.vue:45-50/587-609；`src/web/App.vue` 的 `onAdded(payload) {` 处理行） `` | 0 |

`G-CAND-201` c9 原文本即无 `main.js`/`App.vue` 行号，本轮未改（9 处 = 5 行 × c7/c9 − 该 1 处）。

**改后全表残留**：`fill.json` 0 处、`rule-table.md` 0 处、CSV **1 处**且仅为 M4 遗留 `G-CAND-514` c7 的 `src/web/main.js:23`（一审 §7 O3 明确不属本轮新增、不追改他批已收口行）→ 与一审给出的「回到改前基线：fill=0、CSV=1」一致。

### 1.4 派生表 `rule-table.md`

未手写；改完 `fill.json` 后 `node tools/export-batch-table.mjs B03` 重生成（`B03：196 条，已判定 196，未判定 0`），全表裸行号 0；6 个 seq（126/129/188/191/193/513）行文已带上新字面锚（`grep -n` 实测命中）。

### 1.5 结构守恒（脚本实测）

- `fill.json`：与快照逐键比对，变更字段**恰 8 个** = `126.loc / 129.loc / 129.ev / 188.loc / 188.ev / 191.ev / 193.loc / 513.loc`；无新增/删除键，`status`/`depends`/`plan`/`id`/`batch` 零触碰；状态分布 `{已实现 86, 待依赖 44, 未实现 66}` 不变。
- CSV：556 行（表头 1 + 数据 555）、10 列、UTF-8 BOM、CRLF 556、裸 LF 0、末行 CRLF；与 `csv-pre-m5-fillback.csv` 对位比对变更行仍为 **46** 行，变更列集合 `{6,8,9}`（第 7/9/10 列），第 0—5 列与第 8 列零触碰；全表无 `""` 残留。
- B02 行：未改。

**过程记录（如实披露）**：首次写 CSV 时，`G-CAND-136` c9 为未加引号字段，脚本按「引号字段」分支把 `"` 转义成 `""`，产生 `data-testid=""panel-host""` 字面。当场以 `csv.reader` 复读发现并定点改回 `data-testid="panel-host"`（该串全表唯一，`count==1`），复读确认 10 列解析正常、无 `""` 残留。改后哈希 `3019ae5a…` 为修正后终态。

---

## §2 机检末行（原文）

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B03
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 44 / 已实现 86 / 未实现 66
PASS BATCH-TABLE B03

$ node tools/verify-readers.mjs
判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455
PASS ZERO-READER keys=542

$ node tools/export-batch-table.mjs B03
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
```

统计 `待依赖 44 / 已实现 86 / 未实现 66` 与派单要求一致（86/44/66）。

---

## §3 五项自证（每项改法逐条表态）

1. **功能完整 —— 不违反，且未被削弱。** 本轮只改定位/说明文本，不改任何 `status`、不改 `depends`、不改 seq 集合：`fill` 196 键不变、变更字段恰 8 个且全为 `loc`/`ev`；CSV 变更行仍 46 行、仍限 7/9/10 列；51 条 M5 seq 判定与依赖关系逐字保留。F1-E01 修好的是「证据可回查性」，反而增强第 1 项的证据效力：6 个字面各自在目标文件 `grep -c=1`，任何后续会话都能复现锚点。勾选表本批 46 行未增未减（整批 536 行勾满属 M6 及后续，不在本轮）。
2. **模块化 —— 不违反。** 未改 `src/**`/`tests/**`，依赖方向不受影响；账目层（`fill.json`）→ 派生展示层（`rule-table.md`、CSV）单向派生，仍由 `export-batch-table.mjs` 一处生成。
3. **禁止补丁套补丁 —— 不违反。** 未新建整改文件、未加覆写层、未加兼容分支：修法是把 `loc`/`ev` 就地从行号改成字面（同一字段原位置改写），派生表由既有工具重生成而非手工补写第二套文本。同一事实在 fill 一处＋CSV 同源展示，未出现「fill 写字面、ev 留行号」的双表示（§6.1 L224 满足）。
4. **禁止给不存在的东西加判定、校验 —— 不违反。** 未新增校验器、未新增字面唯一性的机读断言（一审 O6 建议纳入机检，属主控裁示范围，本轮不自加）；未写任何针对「以后可能漂移」的回退分支；字面本身是源码现存内容，不是为锚定而新建的标记。
5. **必须留下良好的修改空间 —— 本项即 F1-E01 的修复目标，已满足。** 8 处裸行号（含 1 处 `ev` 纯裸行号）全部消除，改后 `App.vue`/`main.js` 行号漂移不再使账目失效；一处事实一种表示；改动面最小：3 个账目/派生文件、`fill` 仅 8 个字段、CSV 仅 9 个单元格，其余 188 行 fill 与 509 行 CSV 逐字节未动。

---

## §4 未尽事项

- `G-CAND-514` c7 的 `src/web/main.js:23/:26` 为 M4 遗留（改前即在，M4 二审 r3 PASS），本轮按要求不追改；是否另案统一到字面锚，待主控裁示（对应一审 §7 O3）。
- 符号锚唯一性目前仍靠人工 `grep -c`，未纳入 `tools/verify-*.mjs`（一审 §7 O6）；本轮不擅自扩机检，留待裁示。
- 本报告只对 F1-E01 这一段负责；一审 §1—§5 其余段落未受本轮改动波及（哈希链、51 行判定、边界、CSV/B02 行均已复跑通过），仍需按协作细则回锁定一审会话 `--resume` 复核后再送二审。
