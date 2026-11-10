# B03 M5 账目回填 · 一审 r3（复核整改 r2，独立只读审核）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：**1 功能完整**（本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的原始 grill 勾选表行全部勾满；项目工作副本逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据）；**2 模块化**（依赖单向，职责分层，领域可脱离 UI 测试）；**3 禁止补丁套补丁**（同一业务规则只有一个权威实现，不用覆写、旁路、兼容层，不用后置迁移修缮基线）；**4 禁止给不存在的东西加判定、校验**；**5 必须留下良好的修改空间**（一个小改动不能牵涉太多更改；同一事实不得在多处重复表示）。功能完整与第 2—5 项并列；审核 PASS 需五项同时成立。

**本轮性质**：本任务（M5 账目回填）的锁定一审，续 r1→r2 同一会话。r1 `FAIL/1`（F1-E01 裸行号锚）、r2 `PASS/0`（F1-E01 闭合）；二审 r1 `FAIL/4`（SR2-E01…E04，报告 `artifacts/B03/m05-fillback-second-review-r1.md`）。作者交整改 r2 报告 `artifacts/B03/m05-fillback-fix-report-r2.md`、改前快照 `snapshots/fill-pre-fbfix-r2.json` / `snapshots/csv-pre-fbfix-r2.csv`、改账脚本 `artifacts/B03/_fbfix-r2_apply.py`。本轮按派单复核五项：四项阻断闭合、44 行独立计数、结构守恒与机检、二审报告落盘确认；r1/r2 已通过的段（哈希链／51 行判定／B02 行／字面锚）以 diff 守恒复验未被波及，不重开全文逐条判定。

**只读声明**：本会话未改动 `src/**`、`tests/**`、`ledger/**`、`sources/**`、`tools/**` 及任何现件；唯一写入本文件。全部探针在 `D:/tmp/` 与隔离目录 `D:/tmp/r3_sim2/`、`D:/tmp/r3_exp/` 运行，只做字节比对与只读复算；四个 `verify-*.mjs` 源码写调用（`writeFileSync|appendFileSync|mkdirSync|rmSync|unlinkSync|createWriteStream`）Grep 命中 **0**，机检只读。**不采信整改报告自述，不以 r1/r2 PASS 段替代本轮实测。**

**结论速览**：SR2-E01…E04 四项逐条实测闭合——4 行 `已实现→未实现`、`loc` 两段式（已交付段／缺段／整行未实现）、`ev` 只增不改（各追加 99 字 r2 注），CSV 四行 c7 全等 `fill.loc`、c10 `已实现/已验收→未实现`；二审实测源码事实本轮独立复测一致。44 行独立计数 **30 已合规 / 14 裸定位**，裸集恰等于脚本 `STEP` 14 行，14 行补句 `@Bxx` 与 `depends` 数组 14/14 全等、`ev` 零触碰、无新造事实；作者「30/14」成立（清单枚举漏 568/581/586，见 O1）。结构守恒 26 字段＝status×4＋loc×18＋ev×4、分布 82/44/70、CSV 逐格 diff 恰 4 行、B02 22 行零触碰；沙箱复跑 `_fbfix-r2_apply.py` 与派生表隔离重生成均逐字节相等于现件；四支机检末行全 PASS。五项同时成立，**无新增阻断**；三项观察 O1—O3 不阻断，交主控排期。

---

## §0 送审件与快照哈希链（实测，非采信报告）

`D:/tmp/r3_final_verify.py` §A/§B、`D:/tmp/r3_final_hash.py` 逐文件 SHA-256（列前 16 位）＋字节数；写报告前末次复核仍为同值：

| 件 | 字节 | SHA-256(前16) | 说明 |
|---|---:|---|---|
| `artifacts/B03/fill.json`（改后） | 334920 | `39a92902b2757b98` | 与整改报告 §0 改后值一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（改后） | 278659 | `7cedcd990c0c0b0d` | 同上 |
| `artifacts/B03/rule-table.md`（派生，改后） | 503570 | `e3c8d5317e40d9d0` | 同上 |
| `snapshots/fill-pre-fbfix-r2.json` | 330641 | `f630b6223cbf8052` | 本轮改前态；与整改报告 §0「改前」同哈希，未被改写 |
| `snapshots/csv-pre-fbfix-r2.csv` | 277458 | `3019ae5af6dc48e5` | 本轮改前态；同上 |
| `snapshots/fill-pre-fbfix-r1.json` | 330327 | `e71b05a10c279c58` | r1→r2 基线，未改写 |
| `snapshots/fill-pre-m5-fillback.json` | 290070 | `b6755c494a9fffaa` | pre-M5 基线，未改写 |
| `snapshots/csv-pre-m5-fillback.csv` | 250703 | `516c0e89d6ebb319` | pre-M5 CSV 基线，未改写 |
| `artifacts/B03/m05-fillback-second-review-r1.md` | 4922 | `c2d9ecac23f47ae9` | **范围第 5 项：已落盘** |
| `artifacts/B03/m05-second-review-r1.md` | 16160 | `c072a5d160f7bb3e` | 同名不同件：M5 代码二审（N-1…N-5，FAIL/5） |
| `artifacts/B03/m05-fillback-fix-report-r2.md` | 6860 | `851441a8ff5f4356` | 整改报告 |
| `artifacts/B03/_fbfix-r2_apply.py` | 10103 | `f1dacf507b991b9d` | 改账脚本 |

三代链（本轮改前基线即 r2 候选、二审 r1 所审候选，二审报告第 65 行自述同值）：

- fill：`b6755c49`（pre-M5）→ `e71b05a1`（r1 候选）→ `f630b622`（r2 候选／二审 r1 所审）→ `39a92902`（现件）
- CSV：`516c0e89`（pre-M5）→ `3019ae5a`（r2 候选／二审 r1 所审）→ `7cedcd99`（现件）
- 派生表：`fc6786a6`（r2 候选，499279 B）→ `e3c8d531`（现件，503570 B，工具重生成）

**二审报告落盘确认（范围第 5 项 PASS）**：`m05-fillback-second-review-r1.md` 全文 69 行、4922 B、`c2d9ecac…` 已在工作区，内容为 `FINAL: FAIL/4` 与 SR2-E01…E04 四项；整改报告 §0「登记」所述「盘上同名 `m05-second-review-r1.md` 是 M5 代码二审」经实测成立（16160 B、`c072a5d1…`、FAIL/5），两件不同、不混淆。本轮以落盘全文（非派单转述）为对表依据。

---

## §1 SR2-E01/E02/E03：4 行改判与二审实测事实逐条对表

### 1.1 改判对照（`fill.json` 现件 vs `fill-pre-fbfix-r2.json` 快照）

| seq | G-CAND | 二审项 | 改前 status | 改后 status | loc 两段式 | ev 只增不改 | depends |
|---|---|---|---|---|---|---|---|
| 513 | 534 | SR2-E01 | 已实现 | **未实现** | ✓ 手动源已交付／搜索候选确认缺 `added`；明写「整行未实现」 | 530→629（+99） | null→null |
| 186 | 194 | SR2-E02 | 已实现 | **未实现** | ✓ 手动源已交付／两反例未解决；明写「整行未实现」 | 405→504（+99） | null→null |
| 194 | 202 | SR2-E02 | 已实现 | **未实现** | ✓ forward/backward 已交付／两反例未解决；明写「整行未实现」 | 288→387（+99） | null→null |
| 507 | 528 | SR2-E03 | 已实现 | **未实现** | ✓ 截断省略＋title/aria 已交付／缺可视化全读路径；明写「整行未实现」 | 474→573（+99） | null→null |

四行 `loc` 均以「未实现」起首、含「已交付」段、含「缺／未解决／不成立」段、明写「整行」；`ev` 四行均 `startswith(pre)` 且长度＋99，追加注为 `回填整改 r2(2026-11-09) SR2-E0x：本行由已实现改判未实现——改判是「消除误判」不是「削减功能」…`，**原文未删改**（`D:/tmp/r3_final_verify.py` §D、`D:/tmp/r3_loc4.py` 全文）。`depends` 四行改前改后均 null（§3.1 逐字段 diff 中不在变更集内）。此符合 BATCH_PLAN §6.1 里程碑回填第 1 条「部分段已交付、部分未交付 → 整行未实现并写明段」的口径，也满足二审 SR2-E01 第 9 行「按分支 D 撤销已实现/已验收」的要求。

F1-E01 回归：四行 `loc` 与对应 CSV c7 均无 `(?:main\.js|App\.vue):\d+` 裸行号（实测 0/4），跨批共享文件仍用唯一字面锚（`onAdded(payload) {`、`onConfirmed() {` 等）。

### 1.2 二审实测源码事实独立复测（本轮 Grep，不采信作者自述）

| 二审断言 | 本轮实测定位 | 结果 |
|---|---|---|
| `onConfirmed` 只清候选并 refresh、无 `added` | `ArtistPanel.vue:460` `onConfirmed() {` → `this.identify = null; return this.refresh();` | ✓ 无 `added` |
| 搜索候选确认只发 `confirmed` | `SearchCandidates.vue:82` `confirm(candidateId)`、`:89` `$emit('confirmed', payload)` | ✓ 无 `added` |
| 现有回执来自「给已有画师加账号」 | `SourceManagerModal.vue:215` `$emit('added', { artistId: this.artistId, name: this.artistName })` | ✓ 用既有 `artistId` |
| `viewingArtistId` 覆盖刚退出者 | `ArtistPanel.vue:613-614` `before.includes(this.ui.viewingArtistId) ? this.ui.viewingArtistId : …` | ✓ |
| `entries.length` watcher 长度相等即早退 | `ArtistPanel.vue:307` `if (before.length === 0 \|\| next.length === before.length) return;` | ✓ |
| 单行省略＋title/aria，无可见全读路径 | `ArtistRow.vue:31-33` `:title="nameTitle"` / `:aria-label="entry.name"`、`:171-185` `.artist-row__name` ellipsis/nowrap | ✓ |

源码事实与二审 r1 第 5／13—21／27 行一致；四行改判不是照抄报告，而是与可复现生产调用链对表成立。

### 1.3 CSV 四行同源（`D:/tmp/r3_final_verify.py` §G、`D:/tmp/r3_c9diff.py`）

| G-CAND | 行(1-based/0-based) | c7 = `fill.loc` | c10 改前→改后 | c9 r2 注 | 变更列 |
|---|---|---|---|---|---|
| 534 | 514 / 513 | **True** | `已实现/已验收`→`未实现` | 无（见 O3） | [6,8,9] |
| 194 | 187 / 186 | **True** | 同上 | 有 | [6,8,9] |
| 202 | 195 / 194 | **True** | 同上 | 有 | [6,8,9] |
| 528 | 508 / 507 | **True** | 同上 | 有 | [6,8,9] |

`c7`（新工程实现位置）四行逐字等于 `fill.loc`；`c10`（状态）为纯 `未实现`，落在 `verify-batch-table.mjs` T5 允许集内（机检 PASS 佐证）；`c9`（实际证据）三行追加「回填整改 r2：…改判未实现」并保留原用例名，均由 `fill.ev` 同源压缩。派生表 `rule-table.md` 四行均含 `未实现`（G-CAND-528 命中 2 处，含表内他处引用；状态列 1 行）。

---

## §2 SR2-E04：44 行独立计数（不采信「30/14」自述）

`D:/tmp/r3_final_verify.py` §E、`D:/tmp/r3_30check.py`、`D:/tmp/r3_detail.py` §Z：以改前快照 44 行 `status == '待依赖'` 为全集，按 `loc` 是否含「已交付」分类：

- **44 行**；改前含「已交付」**30**、裸定位**14**。
- 30 行逐行实测：「已交付」均出现在 `loc` 位置 0（30/30），且写明交付构件与 `待依赖 @Bxx`（如 seq 3「已交付：画师行内 P/Y/D 来源按钮渲染…」、seq 188/190「已交付（左侧）：…」、seq 478「已交付受理边界：…」、seq 499「已交付定位器与工作台：…」、seq 568/581/586 亦为完整交付句）。**二审「44 行全裸」与实测不符；作者按「以实测为准、只修点名处」只补 14 行成立。**
- 14 行裸集 = `544,545,551,553,576,579,580,582,583,587,1005,1006,1007,1008`，与 `_fbfix-r2_apply.py` 的 `STEP` 14 键**集合全等**（脚本逐行断言 `status == '待依赖'` 且 `'已交付' not in loc`）。
- 14 行补句为**追加式**（`loc.startswith(pre)`、长度增长、含「——」），`ev` **14/14 零触碰**，状态／depends／id／plan 均未动；补句 `@Bxx` 集合与各行 `depends` 数组（归一化为 `@Bxx` 后）**14/14 全等**（`D:/tmp/r3_c9diff.py`；`depends` 为 `['B04']` 式数组，非 `@B04` 串，故须归一化后比对）。
- 逐行摘录核对「无新造事实」：544／545「账号维度 first_full_done 标记／新画师首次收录登记全量任务」← ev「局部已实现 账号级 first_full_done 标记建立与互不覆盖／新画师首次收录登记全量任务」；553「新增同平台账号…补扫登记」＋`@B04/@B05` ← ev 跨批引用登记 seq 752/755；576／580／582／583／587 的登记清理、闸门状态机、缺席型无删除路由核验 ← ev 各「局部已实现」段；1005—1008「同锚行 120—123 渲染侧构件」← ev「引用记录，跟随 seq 120…123」。补句文字均为既有 `ev` 与 `depends` 的压缩，**未见新事实**。
- 改后 **44/44** 行 `loc` 含「已交付」；30 行原合规者零触碰（不在 loc 变更集内）。

**作者报告 §1 的 30 行清单枚举 27 个 seq，漏 568/581/586**（三者实测均已合规且未改）；**计数 30/14 本身精确**。见 O1。

---

## §3 结构守恒、CSV 逐格、沙箱复跑与派生表

### 3.1 fill 守恒（两路独立复算）

`D:/tmp/r3_final_verify.py` §C：现件 vs `fill-pre-fbfix-r2.json` 快照，**196 键、键集相等**；字段全集 `{depends, ev, id, loc, plan, status}`；变更字段恰 **26 = status×4 + loc×18 + ev×4**，其他字段变更 `[]`；status 行 `186/194/507/513`，loc 行＝该 4 行＋14 STEP 行（18），ev 行＝该 4 行。

状态分布：改前 `已实现 86 / 待依赖 44 / 未实现 66` → 改后 **`已实现 82 / 待依赖 44 / 未实现 70`**（与 `verify-batch-table.mjs` 统计行逐字一致）。派单「3 个 status」与所列 4 seq 的偏差，作者按实测 4 处改判处理并如实登记，分布吻合。

### 3.2 沙箱复跑改账脚本（范围第 3 项）

`D:/tmp/r3_sim2.py`：在 `D:/tmp/r3_sim2/` 复制快照为「现件」＋快照、复制 `_fbfix-r2_apply.py`，以该目录为 cwd 运行（returncode 0，脚本自断言输出 `CHANGED status / CHANGED loc / DIST / OK`）：

```text
SIM fill.json  39a92902b2757b98 / 334920  == ACT  39a92902b2757b98 / 334920  True
SIM CSV        7cedcd990c0c0b0d / 278659  == ACT  7cedcd990c0c0b0d / 278659  True
SIM 196 键，26 字段 = status×4 + loc×18 + ev×4，DIST 待依赖 44 / 已实现 82 / 未实现 70
```

现件**完全由留存脚本确定性产出**，无隐藏写入、无第二套文本。

### 3.3 CSV 结构与逐格 diff

`D:/tmp/r3_final_verify.py` §F/§G：UTF-8 BOM ✓、CRLF 556、裸 LF 0、556 行 × 10 列、表头 `规则ID,…,新工程实现位置,验收计划,实际证据,状态`；解析后单元格含字面 `""` **0** 处（原始字节 `""` 为合法 RFC4180 转义）。

- **逐格 diff（解析后）= 恰 4 行**：0-based `186/194/507/513`（1-based `187/195/508/514`，G-CAND-194/202/528/534），变更列 `[6,8,9]`（第 7/9/10 列），其余 552 行逐格相同。与整改报告 §1「恰 4 行」一致；19 行后发裁决、M6 13 行及他批行由「其余 552 行逐格相同」直接蕴含零触碰。
- **B02 22 行**（`G-CAND-09/17/54/65/71/82/94/96–110`）与改前快照逐格相同（22/22 found、`cur==snap True`），零触碰。
- **原始字节 diff = 5 行**：多出 `G-CAND-136`（0-based 129），该行解析单元格与快照**完全相同**，差异仅来自 r2 CSV 重写时对含逗号／引号字段补 RFC4180 引号转义（SNAP 4 个 `""` 对 → CUR 6 个），属序列化差异、非事实变更。见 O2。

### 3.4 派生表与机检只读性

`D:/tmp/r3_exp.py`：隔离目录复制 `ledger/BATCH_PLAN.json`、`ledger/rules.jsonl`、`artifacts/B03/fill.json`、`tools/export-batch-table.mjs`，运行 `node tools/export-batch-table.mjs B03` → `B03：196 条，已判定 196，未判定 0`；产物 `e3c8d5317e40d9d0 / 503570` 与现件逐字节相等（`Buffer.equals = true`）。派生链 `fill → rule-table` 单向、由既有工具生成、未手写。四个 `verify-*.mjs` 源码写调用 Grep 命中 **0**，机检只读。

---

## §4 机检四支末行（本轮实跑，`D:/tmp/r3_final_machine.mjs`）

```text
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03   → PASS T1–T7；统计：待依赖 44 / 已实现 82 / 未实现 70；PASS BATCH-TABLE B03
node tools/verify-readers.mjs           → ZERO_READER 0 / TEST_ONLY 87 / 通过 455；PASS ZERO-READER keys=542
node tools/export-batch-table.mjs B03（隔离）→ B03：196 条，已判定 196，未判定 0
```

末行与整改报告 §2 逐字一致；新分布 `82/44/70` 已进入 BATCH-TABLE 统计；`ZERO_READER 0` 表明未新增无调用方公开面。

---

## §5 五项表态（整改段逐项自证复核）

1. **功能完整 —— 不违反、未削弱。** 4 行改判是与二审实测生产调用链对齐的「消除误判」，196 行仍全判定、不丢 seq 覆盖；勾选表四行 c7（实现位置）／c9（实际证据）／c10（状态）三项齐全且可回查；44 行待依赖交付步 44/44 齐；B02 22 行与 19 行后发裁决零触碰；导出「已判定 196 / 未判定 0」。勾选表勾满以「逐行状态与证据可回查」为准，不以「全部已实现」为准。
2. **模块化 —— 不违反。** 本轮零 `src/**`、`tests/**`、`ledger/**` 改动；账目层 `fill.json` → 派生层 `rule-table.md`（工具重生成）／CSV（同源镜像）单向关系保持，隔离复现逐字节相等。
3. **禁止补丁套补丁 —— 不违反。** 未新建整改补丁文件、未加覆写／旁路／兼容层；4 行改判与 14 行补句均落在既有 `fill` 行字段内，同一义务仍只有 `fill` 一处权威判定＋两处同源镜像；现件可由留存脚本从快照确定性重放（沙箱逐字节相等）。
4. **禁止给不存在的东西加判定、校验 —— 不违反。** 14 行补句全部提炼自既有 `ev` 与 `depends`（14/14 数组全等），未新造事实；未加校验器、未加字面唯一性机读断言、未写「以后可能」回退；`ZERO_READER 0`。
5. **必须留下良好的修改空间 —— 不违反。** 改动面恰 4 行改判 + 14 行补句（26 字段），其余 178 行 fill 与 552 行 CSV 逐格未动；一处事实一种表示（c7≡fill.loc，c10≡status，c9 为 fill.ev 的压缩摘要，未新增第三套文本）；后续 M6 只需覆盖新判未实现行，无需回撤本轮表述。

五项同时成立。

---

## §6 阻断清单

**空。** 二审 SR2-E01…E04 四项逐条实测闭合，范围第 5 项（二审报告落盘）确认；本轮未发现新的违反五项或派单判据之处。若需编号，自 F3-E01 起，本轮 **0 项**。

---

## §7 观察项（不阻断，交主控排期／裁示）

- **O1（清单枚举不完整）**：整改报告 §1 SR2-E04 列举的「30 行已合规」清单只有 27 个 seq，漏 `568/581/586`；三者实测 `loc` 位置 0 即「已交付：…」、本轮零触碰。**30/14 计数精确**，清单仅枚举笔误，不影响结论；建议后续报告补齐三个 seq，不必返工。另 30 行中 4 行（188/190/478/499）前缀为 `已交付（左侧）：`／`已交付受理边界：`／`已交付定位器与工作台：`，非字面 `已交付：`，但均以「已交付」起首并写明构件，属同一口径。
- **O2（原始字节 diff 5 行 vs 逐格 diff 4 行）**：CSV 与快照原始字节差异 5 行，多出的 `G-CAND-136`（0-based 129）解析单元格完全相同，仅因重写时 RFC4180 引号转义数量变化（4→6 个 `""` 对）。整改报告「逐格 diff 恰 4 行」在**解析单元格层面**成立；建议表述为「解析后逐格 diff 恰 4 行」以免与原始字节口径混淆。全表解析单元格 `""` 残次 0。
- **O3（G-CAND-534 的 c9 与其余三行不对称）**：`_fbfix-r2_apply.py` 的 `CSV_NEW` 对 G-CAND-194/202/528 的 c9 追加「回填整改 r2：…改判未实现」，对 G-CAND-534 的 c9 未追加该注，且把原「用例 source-manager 126(5)/513」改为「用例 source-manager 126(5)」——而 `tests/e2e/artist-panel/source-manager.spec.js:69` 的真实用例名是 `126(5)/513 添加来源…`，`126(5)` 另指 :108 的改名／标无效用例。`fill.ev` 的权威证据仍完整保留「用例 source-manager 126(5)/513」并只增不改（§1.1），c7 与 c10 也完整承载「未实现」判定与两段式缺口；按 r1 §7 O2 已确立的「c9 为压缩摘要、允许省略用例名」口径，此不对称**不构成事实矛盾、不丢可回查性、不产生第二套判定**，故不阻断。建议后续 tidy 把该行 c9 补回「/513」及 r2 注，使四行口径一致；本轮不以此返工。
- **O4（复核范围）**：本轮按派单只复核二审四项阻断、44 行独立计数、结构守恒／机检、二审报告落盘；r1/r2 已通过的 51 行逐条判定、原件抽验、字面锚唯一性以「diff 恰 26 字段 / 变更行恰 4 / B02 22 行一致 / 机检末行一致」复验其未被波及，未重开全文逐条核对。收口建议：本轮 PASS 且候选字节一致后，按 §5 续同一二审会话（`--resume`）送二审 r2。

---

FINAL: PASS/0
