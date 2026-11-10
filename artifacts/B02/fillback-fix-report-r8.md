# B02 账目回填 · 整改 r8（处置二审 SR3-E01…E03）

判据 = 项目最高要求五项原文：**功能完整；模块化；禁止补丁套补丁；禁止给不存在的东西加判定、校验；必须留下良好的修改空间**。五项并列，缺一不可。本单为账目层整改，五项自证见 §7。

## §0 判据边界与证据边界

- **范围（派单硬约束）**：只动账目层 —— `artifacts/B02/fill.json` + 验收 CSV 的 B02 两行（`G-CAND-99`/`G-CAND-100` 的 c7/c9/c10）+ 派生表 `artifacts/B02/rule-table.md` 重生成。**不改 `src/`、`tests/`**，不改冻结原件，不改他批账目，不改 `notes`。
- **指定二审报告不存在（如实披露）**：派单点名 `artifacts/B02/fillback-second-review-r1.md`，实测 `artifacts/B02/` 下无此文件（`Glob`/`Grep` 全批扫描确认）；存在的是 `artifacts/B03/fillback-second-review-r1.md`，属 B03 他批报告，不作本单判据。本单以**派单内联的 SR3-E01 / SR3-E02 / SR3-E03 全文为权威口径**逐条处置，change log 记 `secondReviewReportExists: false`。
- **不自签 PASS**：本单是内容层变更（status / loc / ev / 勾选表状态列均变），按协作细则须**回一审 → 一审 PASS 且候选一致 → 二审**。本单只交付整改产物与自检实数，不宣称两审通过、不宣称 B02 收口。
- **历史 notes 未改写**：`notes[0]` 含 2026-11-09 回填轮「终态：已实现 22 / 待依赖 13 / 未实现 36 / 不涉及 4」，系带日期、带改前基线哈希的**历史记录**，按 §4.6「证据只增不改」不在原记录上改写；本单改后的当前分布以 `fill.json` / `rule-table.md` 实测 **21/9/41/4** 为准，二者分属不同时点，不构成冲突。

## §1 写前门槛（快照 / 并发写 / 字面锚）

| 项 | 实数 |
|---|---|
| `fill.json` 改前快照 | `snapshots/fill-pre-fbfix-r8.json` = `239760ba…e0bbf841` / 159002 B，与现件哈希一致 |
| 验收 CSV 改前快照 | `snapshots/csv-pre-fbfix-r8.csv` = `e237c998…583dd0e` / 279513 B，与现件**逐字节**一致 |
| 写前 CSV mtime | `2026-11-10 01:59:32.338748800 +0800`（= `2026-11-09T17:59:32.339Z`），与 r8 快照时刻一致、**未变动** |
| 并发写者 | `artifacts/acceptance/` 仅 CSV + README，无 lock/tmp/swp；写前二次哈希复核 `must(csvBuf.equals(snapCsvBuf))` 通过 → 本单是唯一写者 |
| 共享文件状态 | `src/server/main.js`、`src/web/main.js`、`src/web/App.vue` 被 B03 在建改动（`git status` 为 M），故字面锚一律以**当前字节**重新实测 |
| 字面锚唯一性 | 7 个候选字面在各自文件 `COUNT=1`（`indexOf` 循环实测，非 `grep` 估算），见 §4 |

**并发写历史链（如实披露，不伪造可复证性）**：r7 快照 CSV 为 `3019ae5a…` / 277458 B；r8 快照时已变为 `e237c998…` / 279513 B，证明 r7→r8 之间下游有写入（B03 共享 CSV 为活文件）。本单**不伪造「改前 CSV 字节可复证性」**：改前态以 r8 快照 `snapshots/csv-pre-fbfix-r8.csv` 为本单唯一基线，r7 之前的历史态不在本单复证范围。写前 mtime/哈希复核确认自 r8 快照后无新写入，方动笔。

## §2 SR3-E01 逐处对照 —— seq594（GM-012）整行改判未实现

**实测源码结论（不据「应该有」判定）**：`src/server/platform/works/backfill.js:78-91 fetchAccountRecords(platform, targetUid, authUid)`——
- P 分支 `:84` 经 `clients('P').fetchProfileAll(targetUid, { cookies, egress })` 取 `profile/all` 全量 `illustIds`、`:87` `fetchIllustRecords('P', targetUid, …)`，目标账号＋全量目录链成立；
- D/Y 分支 `:91` `const res = await client.fetchPosts({})` **未传目标账号、未做历史分页**；`src/server/platform/adapters/danbooru.js:24` 与 `yandere.js:31` 的 `fetchPosts({ tags, pid, limit = 20 } = {})` 只按标签/页码/取数上限取单页，`src/server/platform/adapters/pixiv.js:37` 的 `fetchProfileAll(uid, …)` 为 P 侧定向；全仓 `fetchPosts` 生产调用仅 `backfill.js:91` 一处、未转交 `targetUid` 且无 `pid` 分页循环。

GM-012「补入新绑定平台账号的历史作品」未按平台限定 P/D/Y，D/Y 侧取到的不是新绑定账号的历史作品 → 该正向行为义务无承载符号（BATCH_PLAN §6.1 分支 D 乙面不成立）。派单给出「补齐调用链或整行改判未实现」二择，本单不改 `src/`（账目层），故取**整行改判未实现**。

| 处 | 字段 | 改前 | 改后 |
|---|---|---|---|
| 1 | `rows.594.status` | 已实现 | 未实现 |
| 2 | `rows.594.loc` | 「乙类生产链」全文，含裸行号 `main.js:45-46` | 重写为「已交付段（绑定补捞骨架，实测）」＋「缺段（GM-012 核心义务未成立，r8 实测 backfill.js:78-91）」；裸行号消除，改用 `src/server/main.js` 的「登录 onBound 不再触发补捞（授权身份≠画师目标）」字面锚；如实写明 D/Y 分支 `client.fetchPosts({})` 缺段 |
| 3 | `rows.594.ev` | 三段证据（组合根注入 / onArtistAccountBound / runBackfill 同一准入） | **只增不改**：原三段逐字保留，追加 779 字实测＋改判说明（backfill.js:84/87/91、danbooru.js:24、yandere.js:31、pixiv.js:37 逐条实测行，及「不据『应该有』判定 / 补链属施工另案」结论） |

## §3 SR3-E02 逐处对照 —— 四行 待依赖 → 未实现

**判据**：`ledger/BATCH_PLAN.md:217` ——「无生产调用方但另一批明确承接运行期 → 只有在同时满足 (a)(b)(c) 三条件时才可写「待依赖」；其中 (b)『本批已有可运行交付（有生产调用链）』不成立时不得写「待依赖」，只能「未实现」并按本节三列做跨批引用登记」。四行实测：本批可运行交付仅端口池槽位/仲裁机制与后台 Ajax（refresh/backfill 的 `background` 任务）经池；前台高清预览/正式下载（图片传输任务）的生产调用链发起方在 B05/B06、本批未建 → (b) 不成立。

| 处 | 行 | 改法 |
|---|---|---|
| 4–7 | `rows.93 / 94 / 818 / 1084 .status` | 待依赖 → 未实现 |
| 8–11 | `rows.93 / 94 / 818 / 1084 .ev` | 各追加**同一段** 267 字改判依据（BATCH_PLAN §6.1 L217 引文、实测 (b) 不成立、depends 保留、不改写为「不涉及」）；证据只增不改，原证据逐字保留 |
| — | `depends`（4 行） | **保留** `["B05","B06"]` 作三列跨批引用登记，未删未改 |

**CSV 同步（B02 22 行内仅 2 行有对应 ID）**：

| 处 | 行 | c7 新工程实现位置 | c9 实际证据 | c10 状态 |
|---|---|---|---|---|
| 12 | `G-CAND-99`（= seq93，line 94） | 追加「消费方缺口：图片传输任务发起方（B05 封面/预览、B06 正式原图）未建，本批仅后台 Ajax 经池」 | 追加改判依据（§6.1 (b) 不成立、待依赖→未实现、depends 保留） | `待依赖 @B05/@B06（…）` → `未实现（…）` |
| 13 | `G-CAND-100`（= seq94，line 95） | 追加「消费方缺口：前台高清预览/正式下载任务发起方（B05/B06）未建」 | 同上 | 同上 |

- `seq818`（GM-188）、`seq1084`（R09-IMAGE-SHARED-03）经实测**在验收 CSV 无同 ID 行**（CSV 规则 ID 仅 `G-CAND-*` + `SUP-*` + `REQ-*`），故只在 `fill.json` 与派生表改判，不硬造 CSV 行；`seq1084` 本就是 seq93 的双重登记（loc 互认），沿用单一表示、`depends` 保留。
- `G-CAND-514` 的 M4 遗留裸行号在 CSV line 494、非本单 B02 22 行、且 B02 `fill.json` 无该 ID，按派单「不追」，本单零触碰。

## §4 SR3-E03 逐处对照 —— 共享文件裸行号 → 唯一 grep 字面锚

判据 `BATCH_PLAN.md:221-224`：被他批在建改动的共享文件（`src/server/main.js`、`src/web/App.vue`，及其被引用的 `src/web/main.js`）不得以裸行号作唯一锚点，须写「文件 ＋ 唯一可 grep 的符号/断言字面」，**不写行号**；「一处事实只留一种表示：不得 loc 写符号而 ev 仍留旧行号」（loc 与 ev 同口径）；本批自有、他批不改的文件仍按 `文件:行`。

9 处裸行号分布：`rows.594.loc` 1 处（已在 §2 重写 loc 时消化）、其余 8 处如下，统一替换为 `` `文件` 的「<字面>」``。B02 原生「」括号口径，避免 `console.log` 字面自带反引号造成嵌套；每个字面在当前源码 `COUNT=1`：

| 处 | 位置 | 裸行号（改前） | 唯一字面锚（改后，`COUNT=1`） |
|---|---|---|---|
| 14 | `606.loc` | `main.js:69` | `src/server/main.js` 的「`const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });`」 |
| 15 | `606.ev` | `src/server/main.js:69` | 同 14 |
| 16 | `815.loc` | `src/web/main.js:27` | `src/web/main.js` 的「`this.es = new EventSource('/api/artist-panel/stream');`」 |
| 17 | `815.ev` | `src/web/main.js:27` | 同 16 |
| 18 | `819.ev` | `src/server/main.js:102-104` | `src/server/main.js` 的「`for (const port of LIMITS.PORT_CANDIDATES) {`」 |
| 19 | `823.ev` | `src/server/main.js:222-223` | `src/server/main.js` 的「`const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));`」 |
| 20 | `824.ev` | `src/server/main.js:223` | `src/server/main.js` 的「``console.log(`R275 访问地址: http://${config.host}:${config.port}/`);``」 |
| 21 | `1099.ev` | `src/web/App.vue:10` | `src/web/App.vue` 的「`<AccountPanel v-else-if="route.page === 'platform'" />`」 |

- **loc/ev 同口径**：606、815 两行的 loc 与 ev 同指一处事实，两侧均改字面锚、均不留行号（守恒脚本独立断言）。
- **漂移实证**：seq823 原写 `main.js:222-223`，而当前 `src/server/main.js` 的 `const server = http.createServer…` 实位已因在建改动漂移，正是裸行号不可作唯一锚的实证；字面锚不受行号漂移影响。
- **本批自有文件仍用 `文件:行`**：`backfill.js:2/3/78-91/84/87/91`、`danbooru.js:24`、`yandere.js:31`、`pixiv.js:37`、`limits.js:11-32` 等保持 `文件:行`，未误改。
- 改后 `fill.json` 全文正则 `main\.js:\d+|App\.vue:\d+` **0 残留**（apply 与 conserve 双重断言）。

## §5 派生表重生成 + 四支机检

| 命令 | 末行 / 关键实数 |
|---|---|
| `node tools/export-batch-table.mjs B02` | `B02：75 条，已判定 75，未判定 0 → artifacts/B02/rule-table.md`；状态分布 `未实现 41 / 已实现 21 / 待依赖 9 / 不涉及 4` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`（指纹 `eb7d997d…`） |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（T1–T7 全 PASS，统计 41/21/9/4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=542`（`ZERO_READER 0 / TEST_ONLY 87 / 通过 455`） |

说明：`verify-batch-table.mjs` 从 `rule-table.md` 读状态（非 CSV），故改 `fill.json` 后**先导出重生成**再机检；`verify-schedule.mjs` 跳过全部 `G-CAND-` 行、只读 c0/c1，`verify-batch-plan.mjs` 只读 id/mod —— 改 c7/c9/c10 不影响两者，四支均一次通过。

## §6 结构守恒（独立复核 `fbfix-r8-conserve.mjs`，不依赖 apply 结论）

`CONSERVE PASS | 34 pass / 0 fail`。要点：

- 75 行 seq 集合 / 顶层键集合 / `id` / `depends` / `plan` / `notes`（23 条）逐项守恒；
- `status` 变化恰 5 行（594、93、94、818、1084），方向正确；分布改后如实统计 `21/9/41/4`；
- 字段越权变化 0（仅点名 11 行的 status/loc/ev），plan/id/depends/notes 零变化；
- seq594 ev 与 4 行 ev 满足「改后 === 改前 + 追加串」（证据只增不改），8 处 E03 满足「改后 === 改前.replace(from,to)」；
- CSV：556 行 / 10 列 / BOM / CRLF 守恒；**仅 2 行字节变化**（索引 `[93,94]`）；变化行仅 c7/c9/c10 变、c0–c5/c8 守恒；**他批 554 行逐字节相等**；B02 22 行 c10 与改判一致；
- 派生表状态分布 = fill 分布；改前/改后哈希链与 change log 一致；写入文件恰 3 个账目层文件、`srcTestsTouched=false`。

（初跑 1 项 FAIL 系 conserve 断言内 `ca`/`cb` 改前改后方向写反，自查后修正断言重跑得 34/0，非数据越权——与 r7 同类的断言写法问题，未改任何产物。）

## §7 五项自证（逐条表态）

1. **功能完整**：本单是账目判定整改、不新增/不删减功能，`src/`/`tests/` 零改动，故功能集合不受影响；本批 G 行的状态与勾选表同步（G-CAND-99/100 待依赖→未实现），seq594 由「已实现」如实降为「未实现」——**不虚报功能**，与「功能完整」要求「状态如实」而非「状态好看」一致；21 处改动逐处有改前/改后证据可回查。
2. **模块化**：账目层（`fill.json` → `export-batch-table.mjs` → `rule-table.md` → 勾选表）与产品代码（`src/`）单向分离；本单零产品代码改动；派生表由 `fill.json` 确定性导出、未手改。
3. **禁止补丁套补丁**：无新建补丁文件装修补；修法全部落回既有账目字段（`status`/`loc`/`ev`）与既有 CSV 列；复用 r7 成熟脚本结构（改前回读断言 + 2-space 往返 + 守恒 + change log），未引入覆写/旁路/兼容层；同一业务规则在账目层仍只有 `fill.json` 一处权威判定，派生表与勾选表为确定性投影。
4. **禁止给不存在的东西加判定、校验**：三条 SR3 的改判依据全部来自实测源码（`backfill.js:78-91`、adapters 24/31、pixiv 37）与 `BATCH_PLAN.md:217` 原文，**不据「应该有」补写 D/Y 调用链**、不把前台图片生产链当作本批已存在；不为 seq818/1084 硬造 CSV 行；不把四行改写成「不涉及」制造无效豁免；不新增无调用方的判定面。
5. **必须留下良好的修改空间**：用唯一 grep 字面锚取代因 B03 在建而漂移的裸行号，一处事实一种表示、loc/ev 同口径；seq594 的改判说明集中在 ev 追加、E02 四行共用同一段改判依据（不四处重复）；`depends` 保留作跨批引用；改动局限 11 个 `rows` 行 + 2 个 CSV 行，小改动不牵连他处。

## §8 哈希链 / 写入清单 / 变更实数

| 文件 | 改前 | 改后 |
|---|---|---|
| `artifacts/B02/fill.json` | `239760ba7994a978bab4b8423f55159b1dca4f6c0a4a5a0fa4e42754e0bbf841` / 159002 B | `c7d8d41be9ff5100fc585d2788009e4e023a5f50dad2750ced11c8891ecbd053` / 163903 B |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `e237c998cc8788a974e4f5c90539d69a242d96eaecf1fdf030e80a563583dd0e` / 279513 B | `a589ce6abdd00e3c3024766cab1fcd5e7e95e639216c175920a3bd527052e1c4` / 280299 B |
| `artifacts/B02/rule-table.md` | （r7 末态） | 由 `fill.json` 确定性重生成，分布 41/21/9/4 |

- 写入文件恰 3 个：`artifacts/B02/fill.json`、验收 CSV、`artifacts/B02/fbfix-r8-changes.json`（change log）。派生表由导出器写入，**`src/`、`tests/` 零写入**。
- 字段改动 **21 处**：SR3-E01 3 处、SR3-E02 10 处（4 行 ×2 + 2 CSV 行）、SR3-E03 8 处；变更对象 11 个 `rows` 行 + 2 个 CSV 行。
- 快照：`snapshots/fill-pre-fbfix-r8.json`、`snapshots/csv-pre-fbfix-r8.csv`（本单唯一基线）。
- 脚本：`artifacts/B02/fbfix-r8-apply.mjs`（308 条断言通过）、`artifacts/B02/fbfix-r8-conserve.mjs`（34/0）。

## §9 交回

本单已按派单完成 SR3-E01…E03 全部处置、派生表重生成、四支机检、结构守恒与逐处对照；**内容层变更须回一审**（一审 PASS 且候选一致后方可二审），本单不自签 PASS、不宣称 B02 收口。指定二审报告缺失、CSV 并发写历史、notes 历史计数三项证据边界已在 §0/§1 如实披露，供审核席核。

FINAL: DONE
