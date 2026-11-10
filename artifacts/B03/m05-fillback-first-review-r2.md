# B03 M5 账目回填 · 一审 r2（复核整改 r1，独立只读审核）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：**1 功能完整**（本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满；项目工作副本逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据）；**2 模块化**（依赖单向，职责分层，领域可脱离 UI 测试）；**3 禁止补丁套补丁**（同一业务规则只有一个权威实现，不用覆写、旁路、兼容层，不用后置迁移修缮基线）；**4 禁止给不存在的东西加判定、校验**；**5 必须留下良好的修改空间**（一个小改动不能牵涉太多更改；同一事实不得在多处重复表示）。功能完整与第 2—5 项并列；审核 PASS 需五项同时成立。

**本轮性质**：本任务（M5 账目回填）的锁定一审，续 r1 会话。r1 判 `FAIL / 1`，唯一阻断 **F1-E01**（对跨批共享文件 `src/web/App.vue`、`src/web/main.js` 使用裸行号锚）。作者交整改 r1 报告 `artifacts/B03/m05-fillback-fix-report-r1.md`。**本轮只复核 F1-E01 是否闭合**；范围与 r1 对等（全文可复核，新增审查聚焦整改段）。r1 已实测通过的五段（哈希链、51 行判定、边界、CSV/B02 行、机检）本轮复验其未被整改波及，不重开51 行逐条判定。

**只读声明**：本会话未改动 `src/**`、`tests/**`、`ledger/**`、`sources/**`、`tools/**`、`artifacts/B03/fill.json`、`artifacts/acceptance/**`、`artifacts/B03/rule-table.md` 及任何现件；唯一写入本文件。全部探针（`D:/tmp/r2_*.py` / `r2_machine.mjs`）与 `export-batch-table.mjs B03` 均在临时目录 `D:/tmp/m5exp2/` 隔离重跑，只做字节比对，**未覆盖**现件。四个 `verify-*.mjs` 源码实测 0 处写调用，为只读。**不采信整改报告自述，不以 r1 PASS 段替代本轮实测。**

**结论速览**：F1-E01 已闭合。25 处替换（fill 8＋CSV 9＋派生表 8）逐格实测 25/25 命中 r1 §1.7 点名字面且裸行号 0；6 个新字面锚 `grep -cF` 各唯一命中 1；`fill.json` / `rule-table.md` 裸行号归零，CSV 仅剩 1 处 M4 遗留（`G-CAND-514` c7，按 r1 §7 O3 不属本轮）；结构守恒、机检五支、派生表隔离复现、B02 22 行逐字节一致全部通过；快照 `fill-pre-fbfix-r1.json` 仍为 `e71b05a1…` / 330327（未被改写）。无新增阻断。

---

## §0 快照与哈希链（实测，非采信报告）

`D:/tmp/r2_core.py` 逐文件 SHA-256 ＋ 字节数：

| 文件 | 字节 | 实算 SHA-256 | 与整改报告 §0 对照 |
|---|---:|---|---|
| `artifacts/B03/fill.json`（改后） | 330641 | `f630b6223cbf80528123ace4523cc5fa7ab4079a5f2f86557b1dfff25577a305` | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（改后） | 277458 | `3019ae5af6dc48e52b7259c63a1fa26f090d064ab1e271bfdddf0536fe50017f` | ✓ |
| `artifacts/B03/rule-table.md`（派生，改后） | 499279 | `fc6786a69ed5ab45105a912f699fcb5cb38bafafee6ca4993338097670304bcb` | ✓ |
| `snapshots/fill-pre-fbfix-r1.json` | 330327 | `e71b05a10c279c5878675157d63216b11e2b86bee74051ccb129590358ee80fd` | ✓ 未改写 |
| `snapshots/csv-pre-m5-fillback.csv` | 250703 | `516c0e89d6ebb319e7d6033ef9ce6e0d0a463a32f1ca99cd4da67e9759523b24` | ✓ 未改写 |
| `snapshots/fill-pre-m5-fillback.json` | 290070 | `b6755c494a9fffaa242ff8f6e8b9d46f0f5781521b5787f884c4b0a8ee4bb429` | ✓ |
| `artifacts/B02/snapshots/csv-post-fillback-r6.csv` | 250703 | `516c0e89…` | ✓ 与 pre-M5 CSV 全文件 `Buffer.equals = true` |

**链完整性**：

- r1 §0 记录的送审件改前态：fill `e71b05a1…` / 330327、CSV `4d77deac…` / 277108、rule-table `ef58dddc…` / 498967。
- 快照 `fill-pre-fbfix-r1.json` 哈希 `e71b05a1…` / 330327，**与 r1 送审件 fill 同哈希同字节** → 它就是 r1→r2 的改前基线，本轮 8 字段 diff（§3）以它为对照成立，且本轮实测仍为该值 → **派单 r2 要求 3（快照未被改写）PASS**。
- 改后三件哈希全部与整改报告 §0 声明值逐字相符；报告 §0「快照即改前态、本轮未重建」的说法可回查。
- 整改报告 §0「`csv-pre-m5-fillback.csv` 仍为 `516c0e89…`」实测成立。

---

## §1 整改报告 §0–§4 与 25 处替换逐格核对

### 1.1 r1 §1.7 点名的 8 处裸行号与可用字面

r1 §1.7 实测并给出可直接替换的 8 个唯一字面（各命中 1）：`App.vue` 六个 `<div data-testid="panel-host">`、`v-if="managerArtist"`、`<SourceManagerModal`、`<ArtistPanel`、`onAdded(payload) {`、`closePanel() {`；`main.js` 两个 `new EventSource('/api/artist-panel/stream')`、`addEventListener('review-changed'`。整改采用其中 6 个（8 个字段映射到 6 个不同字面，部分复用），另 2 个（`<ArtistPanel`、`closePanel() {`）本轮实测仍各命中 1，属 r1 给出的备选菜单、非强制项，见 §7 O2。

### 1.2 25 处替换（fill 8 ＋ CSV 9 ＋ 派生表 8）逐格实测

`D:/tmp/r2_core.py` §F、`r2_addendum.py` §I：对每格断言「含 r1 点名字面 ≥1」且「`(?:src/web/|src/server/)?(?:main\.js|App\.vue):\d+` 命中 0」。

| 组 | 单元格 | 实测命中字面（示例） | 裸行号 | 结果 |
|---|---|---|---:|---|
| fill | `126.loc` / `129.loc` / `129.ev` / `188.loc` / `188.ev` / `191.ev` / `193.loc` / `513.loc` | `<SourceManagerModal`＋`v-if` / `panel-host`×2 / `EventSource` / `review-changed`×3 / `onAdded` | 0 | 8/8 PASS |
| CSV | `G-CAND-133` c7/c9、`-136` c7/c9、`-196` c7/c9、`-201` c7、`-534` c7/c9 | 同上，按 §1.3 对应关系 | 0 | 9/9 PASS |
| rule-table | 6 个 seq（126/129/188/191/193/513）的 8 个 loc/ev 单元格 | 同上 | 0 | 8/8 PASS |

**合计 25/25 PASS**。列布局由 `D:/tmp/r2_addendum2.py` §L 实测确认：`[7]=实现位置(loc)`、`[9]=证据(ev)`，`\|` 转义已按占位符保护切分，未因「原文」列内 `\|` 串列。

### 1.3 派生保真（对 `esc()` 口径的修正）

初版探针按「fill 字段原文字串逐字出现在派生行」判定，4 处报 False（`129.loc/ev`、`188.ev`、`191.ev`）。经 `r2_addendum2.py` §M 复核：`export-batch-table.mjs` 的 `esc()` 把 `|`→`\|`、换行→`<br>`，故含 `|`/换行的字段原文不等于派生行字面——**是审核探针口径错误，非送审件缺陷**（与 r1 §3 曾纠正的 `r1_csv_deep.py` 同类）。改按导出器同款 `esc(val) == cell.strip()` 精确断言：**8/8 全等**（长度逐一相等，如 `126.loc` 538/538、`129.ev` 560/560）。加上 §3 的隔离目录导出逐字节相等，派生链 `fill → rule-table` 单向、无第二套文本成立。

---

## §2 独立实测（不采信整改报告自述）

### 2.1 6 个新字面锚 `grep -cF` 唯一命中

`D:/tmp/r2_core.py` §E（以目标文件全文 `str.count` 等价实现 `grep -cF`）：

```
<div data-testid="panel-host">            src/web/App.vue   → 1
v-if="managerArtist"                      src/web/App.vue   → 1
<SourceManagerModal                       src/web/App.vue   → 1
onAdded(payload) {                        src/web/App.vue   → 1
new EventSource('/api/artist-panel/stream')  src/web/main.js  → 1
addEventListener('review-changed'         src/web/main.js   → 1
```

6/6 恰 1 命中，与整改报告 §1.1 所列逐字相符。派单 r2 要求 2 第一项 PASS。

### 2.2 裸行号零残留（F1-E01 的核心闭合证据）

`D:/tmp/r2_core.py` §B，正则 `(?:src/web/|src/server/)?(?:main\.js|App\.vue):\d+`（覆盖 §6.1 点名的 `src/server/main.js` 与派单并列的 `src/web/App.vue`、`src/web/main.js`）：

| 文件 | 改前(r1 CUR) | 改后(r2) | 残留内容 |
|---|---:|---:|---|
| `fill.json` | 8 | **0** | — |
| `rule-table.md` | 8 | **0** | — |
| 验收 CSV | 10 | **1** | `G-CAND-514` c7 `src/web/main.js:23`（M4 遗留） |

窄口径 `src/web/(?:main\.js|App\.vue):\d+` 同测：fill 0 / rule-table 0 / CSV 1。CSV 唯一残留为 r1 §7 O3 已登记的 M4 已收口行，整改报告 §1.3 / §4 按要求不追改，派单 r2 明确「按 r1 O3 不属本轮」→ **fill.json 0 残留 PASS**。

### 2.3 结构守恒

- `fill.json`：`D:/tmp/r2_core.py` §C 与快照逐路径（1070/1070）比对，**added=[]、removed=[]、changed=8**，集合恰等 `126.loc / 129.loc / 129.ev / 188.loc / 188.ev / 191.ev / 193.loc / 513.loc`；`status` / `depends` / `plan` / `id` / `batch` 零触碰。§D：196 键、分布 `{待依赖 44, 已实现 86, 未实现 66}` 不变、`depends` 44 个数组全在「待依赖」行 → 51 行判定与依赖关系未被削弱。
- CSV：556 行（表头 1＋数据 555）、全部 10 列、UTF-8 BOM、CRLF 556、裸 LF 0、末行 CRLF；与 `csv-pre-m5-fillback.csv` 对位比对变更行仍 **46**、变更列集合 **{6,8,9}**（第 7/9/10 列），`G-CAND-50` 仍仅 `{6,8}`；第 0—5 列与第 8 列零触碰。
- **B02 22 行**（`G-CAND-09/17/54/65/71/82/94/96-110`）与留存件 `csv-post-fillback-r6.csv` 逐字节一致，`bad=[]`；19 行后发裁决与 M6 13 行同属 509 行未变集合，逐字节保持（由「变更行恰 46」直接蕴含）。

派单 r2 要求 2 第三项 PASS。

### 2.4 `""` 语义辨析（对报告 §1.5 措辞的如实核对）

`D:/tmp/r2_addendum.py` §H：整改报告 §1.5 称「全表无 `""` 残留」，并如实披露首写 CSV 时 `G-CAND-136` c9 曾产生 `data-testid=""panel-host""`、当场定点改回。实测：

- 原始字节 `""` 计数：改后 **55**、pre-M5 **10**、差 **+45**（M5 为 46 行写入含引号的引号字段，按 RFC4180 把字段内 `"` 转义为 `""`，属**合法转义**，非残次；如 `G-CAND-03` c7 的 `<SourceButtons mode=""row"" …>`、`G-CAND-133` c7 的 `v-if=""managerArtist""`）。
- **按「解析后单元格含双引号字面」口径：`""` 残次单元格 = 0**。
- `G-CAND-136` c7（引号字段）解析值含单引号式 `data-testid="panel-host"`、`""` 残次 = False；c9（未加引号字段）解析值含单引号式 `data-testid="panel-host"`、`""` 残次 = False。整改披露的事故点确已修复，全表 556×10 解析正常。

故报告「全表无 `""` 残留」按「原始字节零 `""`」读**不成立**（合法转义 55 处），按「无新引入双转义残次」读**成立**。这是措辞精度问题，不构成阻断；详见 §7 O1。

---

## §3 机检复跑与派生表隔离复现

`D:/tmp/r2_machine.mjs`（cwd=工程根；export 在 `D:/tmp/m5exp2/` 隔离目录）：

```
$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B03   → PASS T1–T7；统计：待依赖 44 / 已实现 86 / 未实现 66；PASS BATCH-TABLE B03
$ node tools/verify-readers.mjs           → 判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455；PASS ZERO-READER keys=542
$ node tools/export-batch-table.mjs B03（隔离目录）→ B03：196 条，已判定 196，未判定 0
```

- 五支末行与整改报告 §2 逐字一致；`86/44/66` 与 §0 改后分布一致；`ZERO_READER 0` 表明未新增无调用方公开面。
- **派生表逐字节相等**：隔离目录由当前 `fill.json` 重生成产物 `sha=fc6786a6…` / 499279，现件 `sha=fc6786a6…` / 499279，`Buffer.equals = true`。即改后 `rule-table.md` 完全由既有 `export-batch-table.mjs` 确定性派生，未手写、未引入第二套文本。
- 四个 `verify-*.mjs` 源码 `writeFileSync|mkdirSync|rmSync|appendFileSync|unlinkSync` 命中 **0**，本轮机检为只读，未触碰现件。

---

## §4 五项表态（整改段逐项自证复核）

1. **功能完整 —— 不违反、未削弱。** 只改 `loc`/`ev` 定位与说明文本：`fill` 与快照 diff 恰 8 字段且全为 `loc`/`ev`，`status`/`depends`/`seq` 集合零触碰（196 键、86/44/66 不变）；CSV 变更行仍 46、仍限 7/9/10 列；25 处锚点 25/25 可回查。F1-E01 修好的是证据可复现性，反增强第 1 项证据效力。
2. **模块化 —— 不违反。** `src/**`、`tests/**`、`ledger/**` 未动；账目层 `fill.json` → 派生层 `rule-table.md` / CSV 单向派生不变，且由 `export-batch-table.mjs` 一处生成（隔离复现逐字节相等）。
3. **禁止补丁套补丁 —— 不违反。** 未新建整改文件、未加覆写/兼容层/旁路；修法为 `loc`/`ev` 就地由行号改字面（同一字段原位置），派生表由既有工具重生成；`loc` 与 `ev` 同口径字面、无「loc 写字面、ev 留旧行号」双表示（§6.1 L224 满足）。
4. **禁止给不存在的东西加判定、校验 —— 不违反。** 未新增校验器、未加字面唯一性机读断言（r1 §7 O6 属主控裁示，整改不自加）、未写针对「以后可能漂移」的回退分支；6 个字面均为源码现存内容。
5. **必须留下良好的修改空间 —— 本项即 F1-E01 修复目标，已满足。** 8 处裸行号（含 `129.ev` 纯裸行号）全部消除，fill/rule-table 归零；一处事实一种表示；改动面最小：3 个账目/派生文件、`fill` 仅 8 字段、CSV 仅 9 单元格，其余 188 行 fill 与 509 行 CSV 逐字节未动。

五项同时成立。

---

## §6 阻断清单

**空。** r1 的 F1-E01 已闭合；本轮未发现新的违反五项或派单判据之处。若需编号，自 F2-E01 起，本轮 **0 项**。

---

## §7 观察项（不阻断，交主控排期／裁示）

- **O1（措辞精度）**：整改报告 §1.5「全表无 `""` 残留」与「原始字节零 `""`」不等价——CSV 合法 RFC4180 转义 55 处。实质要求「无新引入双转义残次」已实测成立（解析单元格 0 处、`G-CAND-136` c7/c9 均为单引号式）。建议后续报告改述为「无 `""` 双转义残次」，不必返工。
- **O2（r1 菜单余量）**：r1 §1.7 给出 8 个唯一字面，整改采用 6 个；`<ArtistPanel`、`closePanel() {` 未用但实测仍各命中 1。二者是备选而非强制，8 个裸行号字段均已获恰当唯一锚，不构成缺口。
- **O3（M4 遗留）**：CSV `G-CAND-514` c7 `src/web/main.js:23` 为唯一残留，r1 §7 O3 已登记为 M4 已收口行、本轮不追改；整改 §4 留待主控裁示是否另案统一。与本轮 F1-E01 无关。
- **O4（机检覆盖）**：符号锚唯一性仍靠人工 `grep -c`，未纳入 `tools/verify-*.mjs`（r1 O6 / 整改 §4）。是否加自动断言属主控裁示，整改未擅自扩机检，符合第 4 项。
- **O5（审核口径自纠）**：本会话初版派生保真探针按「字段原文字串」比对报 4 处 False，经核为 `esc()` 的 `|`→`\|`／换行→`<br>` 变换所致，改按 `esc(val)==cell.strip()` 后 8/8 全等；与 r1 曾纠正的 `r1_csv_deep.py` 同类，均为审核探针口径错误，非送审件缺陷。
- **O6（复核范围）**：本轮按派单只复核 F1-E01；r1 已通过的 51 行逐条判定、边界、哈希链、CSV/B02 行、五支机检本轮以「diff 恰 8 字段 / 变更行仍 46 / B02 22 行一致 / 机检末行一致」复验其未被波及，未重开 51 行全文逐条核对。收口建议：本轮 PASS 且候选一致后送二审（单一 `gpt-6.1-sol / ultra` 只读会话）。

---

FINAL: PASS/0
