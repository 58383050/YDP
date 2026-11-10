# B02 账目回填 · 一审 r3（复核整改 r8）

判据 = 项目最高要求五项原文（2026-11-04 定）：**功能完整；模块化；禁止补丁套补丁；禁止给不存在的东西加判定、校验；必须留下良好的修改空间**。五项并列，PASS 须同时成立。

本审为 B02 账目回填任务的**锁定一审**（续本人 r1→r2→r3 会话），只读。二审 r1 判 `FAIL/3`（SR3-E01…E03，报告 `artifacts/B02/fillback-second-review-r1.md`，作者 r8 时点未落盘、现已补）。本轮只对三条阻断 + 守恒复核，其余段落 r1/r2 已过、抽验不复审。

---

## §0 判据边界 / 送审件哈希链 / 只读约束

**送审件与独立复算哈希**（开局 → 收笔全程未变）：

| 文件 | 尺寸 | SHA-256（前 16） | 角色 |
|---|---|---|---|
| `snapshots/fill-pre-fbfix-r8.json` | 159002 B | `239760ba7994a978` | r8 改前基线 = **r2 审定 fill.json** 逐字节相等 |
| `snapshots/csv-pre-fbfix-r8.csv` | 279513 B | `e237c998cc8788a9` | r8 改前 CSV 基线 |
| `artifacts/B02/fill.json`（现件） | 163903 B | `c7d8d41be9ff5100` | r8 改后 = §8 声明值 |
| `artifacts/acceptance/…验收矩阵.csv`（现件） | 280299 B | `a589ce6abdd00e3c` | r8 改后 = §8 声明值 |
| `artifacts/B02/rule-table.md` | 201023 B | `db319e90b995e150` | 派生表 |
| `artifacts/B02/fbfix-r8-changes.json` | 6351 B | `bfd07e31d6ef89e1` | change log（21 处） |
| `artifacts/B02/fillback-fix-report-r8.md` | 15887 B | `b578b508c59f8e5b` | 整改报告 |
| `artifacts/B02/fbfix-r8-apply.mjs` / `-conserve.mjs` | 17887 / 13071 B | `32cafba2…` / `a8b65b47…` | 脚本 |

- 哈希链：`f70bac01`（r1 审定）→`239760ba`（r7 整改、r2 审定）→`239760ba`（r8 改前快照）→`c7d8d41b`（r8 改后）。**改前快照逐字节 = r2 审定候选**，候选一致，无旁路重写。
- change log：`beforeFillSha=239760ba` / `afterFillSha=c7d8d41b` / `beforeCsvSha=e237c998` / `afterCsvSha=a589ce6a`，四项与实件逐一吻合；`changeCount=21`（实 21）、`srcTestsTouched=false`、`writtenFiles` 恰 3 个账目层文件、`secondReviewReportExists=false`。
- **只读约束**：本会话唯一写入的仓内文件为本报告；全部探针落在 `D:/tmp/`。详见 §7。

**五项自证在整改报告 §7**（作者侧），本审逐项独立表态见 §5。

---

## §1 SR3-E01（seq 594 / GM-012）—— 闭合

二审阻断：GM-012「补入新绑定平台账号的历史作品」，D/Y 分支 `fetchPosts({})` 未传目标账号、无历史分页，整行判「已实现」证据不足。

### 1.1 逐处实读源码（不据报告行转述）

- `src/server/platform/works/backfill.js:78` `fetchAccountRecords(platform, targetUid, authUid)`：
  - **P 分支**（`:79-87`）`:84` `clients('P').fetchProfileAll(targetUid, { cookies, egress })` 取 `profile/all` 全量 `illustIds`、`:87` `fetchIllustRecords('P', targetUid, r.result.illustIds, authUid)` → 目标账号 + 全量目录链**成立**；
  - **D/Y 分支**（`:89-99`）`:91` `const res = await client.fetchPosts({})` → **未传 `targetUid`、未做 `pid` 分页循环**，`:93` 仅把 `res.works` 直转为记录。
- `src/server/platform/adapters/danbooru.js:24` `fetchPosts({ tags, limit = 20 } = {})`、`:28` 单次 `GET /posts.json?tags=&limit=` → 单页、无画师条件。
- `src/server/platform/adapters/yandere.js:31` `fetchPosts({ tags, pid, limit = 20 } = {})`、`:36` 单次 `GET /post.json?…` → 单页（有 `pid` 形参但调用方未传）。
- `src/server/platform/adapters/pixiv.js:37` `fetchProfileAll(uid, …)` → P 侧定向，与 D/Y 无关。
- 全仓（88 个 src 文件）`fetchPosts` 命中 3 处：`danbooru.js:24`/`yandere.js:31`（定义）、`backfill.js:91`（**唯一生产调用**）；无第二处调用、无分页循环。

**GM-012 原件**（`02_现行规则原件_已修正/GM_F03.json`）逐字：`补入新绑定平台账号的历史作品按既有准入和去重规则进入候选；即使严格筛选也允许历史补扫发现的合格作品纳入。` —— 属**乙类正向行为义务**，原文未按平台限定 P/D/Y；D/Y 侧取到的不是新绑定账号的历史作品 → 该义务无承载符号（分支 D 乙面不成立，段级从严）。二审「D/Y 分支 `fetchPosts({})` 未传 targetUid、无历史分页」**属实**。

### 1.2 改判与字段核对

| 项 | 独立核对结果 |
|---|---|
| status | `已实现 → 未实现`（与 5 行 status 变化之一，方向正确） |
| loc | 改前含 `main.js:45-46`（裸行号）→ 改后**消除**；改后含「已交付段（绑定补捞骨架，实测）」+「缺段（GM-012 核心义务…未成立，r8 实测 backfill.js:78-91）」+ 注释字面锚「登录 onBound 不再触发补捞（授权身份≠画师目标）」+ `fetchPosts({})` 缺段 → **已交付段/缺段分段写明** |
| ev | 改后 `startsWith(改前 ev) = true`（改前 1087 → 改后 1866，追加 **779 字**），改前三段证据（组合根注入 `onAccountAdded` / `backfill.js:14-16` runBackfill 同一准入）前缀逐字保留 → **证据只增不改** |
| ev 追加内容 | 逐条实测 `backfill.js:78-91 / 84 / 87 / 91`、`danbooru.js:24`、`yandere.js:31`、`pixiv.js:37`，并写「不据『应该有』判定」「补链属施工，另案」 |
| depends | `undefined`（**未硬造跨批 depends**） |

**结论**：整行改判「未实现」符合 r8 派单「账目层、不改 src/」范围与 §6.1 分支 D 乙面口径；不据「应该有」补写调用链、不虚构功能，与最高要求 1「状态如实」、4「不给不存在的东西加判定」一致。**SR3-E01 闭合**。

（观察项 O1，非阻断：ev 追加用 `P 分支 :84` / `:87` / `D/Y 分支 :91` 的行内简写承接句首 `backfill.js:78-91` 上下文，而非字面 `backfill.js:84/87`；整改报告 §2 自述「backfill.js:84/87/91…逐条实测行」略松。行号本身经本审实读**正确且可回查**，loc/ev 同口径，不构成「同一事实两处冲突」。）

---

## §2 SR3-E02（93 / 94 / 818 / 1084）—— 闭合

二审阻断：4 行「待依赖」缺本条义务的生产调用链，`BATCH_PLAN.md:217` 规定 (b) 不成立时只能写「未实现」。

### 2.1 (b) 条件不成立（独立扫描，非报告自述）

- `ledger/BATCH_PLAN.md:217` 逐字核对：`…其中 (b)「本批已有可运行交付（有生产调用链）」不成立时**不得**写「待依赖」，只能「未实现」并按本节三列做跨批引用登记。` 与整改报告 §3 引文一致。
- 全仓 src 独立扫描 `pool.run` / task 对象字面：
  - 生产 `kind:'ajax' + tier:'background'` task 字面 **3 处**（`backfill.js:65` `/ :83`、`refresh.js:66`）；
  - `pool.run` 调用点 `refresh.js:66`、`backfill.js:64`、`:82`，全部后台 Ajax；
  - 构造 `kind:'image'` 或 `tier:'preview'/'download'` 的**非注释 task 对象字面 = 0**。`port-pool.js:38/40` 的 `IMAGE_CATEGORIES`/`TIERS` 是池内校验常量、`:213` 是注释、`:180-182` 是仲裁打分，均非生产任务发起方。
  - 前台高清预览/正式下载（图片传输任务）发起方确在 B05/B06、本批未建 → **(b) 不成立属实**。

### 2.2 四行改动与守恒

| seq | id | status | depends（保留） | ev | plan |
|---|---|---|---|---|---|
| 93 | `G-CAND-99` | 待依赖→未实现 | `["B05","B06"]` 未改 | 改后 `startsWith(改前)=true`，追加 267 字 | 守恒 |
| 94 | `G-CAND-100` | 待依赖→未实现 | `["B05","B06"]` 未改 | 同上 | 守恒 |
| 818 | `GM-188` | 待依赖→未实现 | `["B05","B06"]` 未改 | 同上 | 守恒 |
| 1084 | `R09-IMAGE-SHARED-03` | 待依赖→未实现 | `["B05","B06"]` 未改 | 同上 | 守恒 |

- 4 行 ev 追加串**完全相同**（共用同一段 267 字改判依据，含「(b) 不成立」「depends 保留」「不改写为『不涉及』」）→ 同一事实单一表示（要求 5），未四处重复堆砌。
- 未改写成「不涉及」制造无效豁免（要求 4）；`depends` 保留作三列跨批引用登记（§217 合规）。

### 2.3 CSV 同步边界

- CSV 字节变化行索引 **[93, 94]**（line 94/95）= `G-CAND-99`（seq93）、`G-CAND-100`（seq94）**仅此 2 行**；变化列恰 `c7/c9/c10`，`c0–c5/c8` 守恒；`c10` 由 `待依赖 @B05/@B06…` → `未实现（…）`；`c7`/`c9` 追加缺口/改判依据且非占位。
- `seq818`（`GM-188`）、`seq1084`（`R09-IMAGE-SHARED-03`）在 CSV **无同 ID 行**（CSV 规则 ID 仅 `G-CAND-536 / SUP-15 / REQ-4`），故只在 fill.json + 派生表改判、**不硬造 CSV 行** ✓。
- B02 22 行 c10 与 fill.json 按 id 独立映射 **mismatch = 0**；`G-CAND-99/100` fill status 均为「未实现」。
- 他批 554 行逐字节相等（见 §4）。

**结论**：(b) 条件、depends、CSV 三列同步、无 CSV 行不硬造四项均逐条成立。**SR3-E02 闭合**。

---

## §3 SR3-E03（9 处裸行号 → 唯一字面锚）—— 闭合

二审阻断：共享文件 `main.js`/`App.vue` 不得以裸行号作唯一锚（`BATCH_PLAN.md:221-224`），且已有 `main.js:222-223` 错位实证。

### 3.1 判据逐字核对

`BATCH_PLAN.md:221`「账目**不得以裸行号作为唯一锚点**」、`:222`「`文件` ＋ **唯一可 grep 的符号或断言字面**…**不写行号**…全仓 grep 该字面在该文件内唯一命中」、`:223`「本批自有、他批不改的文件仍按 `文件:行` 写」、`:224`「一处事实只留一种表示：不得 `loc` 写符号而 `ev` 仍留旧行号」。整改报告 §4 引文一致。

### 3.2 9 处裸行号分布与消除

改前 `fill.json` 全文 `main\.js:\d+|App\.vue:\d+` 命中 **9**：`["main.js:45","main.js:69","main.js:69","main.js:27","main.js:27","main.js:102","main.js:222","main.js:223","App.vue:10"]`。

- **1 处**（`594.loc` 的 `main.js:45-46`）已在 §1 SR3-E01 loc 重写时消化。
- **其余 8 处**逐处替换，独立断言全部成立（`from` 在改前字段恰出现 1 次；`改后 === 改前.replace(from,to)` 精确；改后含字面、无裸行号）：

| seq.字段 | 改前裸行号 | 唯一字面锚（`COUNT=1`） |
|---|---|---|
| 606.loc / 606.ev | `main.js:69` / `src/server/main.js:69` | `const ai = createAiGate({…publish: publishReview });` |
| 815.loc / 815.ev | `src/web/main.js:27` | `this.es = new EventSource('/api/artist-panel/stream');` |
| 819.ev | `src/server/main.js:102-104` | `for (const port of LIMITS.PORT_CANDIDATES) {` |
| 823.ev | `src/server/main.js:222-223` | `const server = http.createServer(createHandler({…}));` |
| 824.ev | `src/server/main.js:223` | `console.log(\`R275 访问地址: http://${config.host}:${config.port}/\`);` |
| 1099.ev | `src/web/App.vue:10` | `<AccountPanel v-else-if="route.page === 'platform'" />` |

### 3.3 字面唯一性（等价 `grep -cF`，实读当前源码字节）

7 个**互异**字面在各自文件 `indexOf` 循环 `COUNT=1`：

```
aigate      src/server/main.js      COUNT=1   (main.js:69)
ports       src/server/main.js      COUNT=1   (main.js:102)
server      src/server/main.js      COUNT=1   (main.js:221)
console     src/server/main.js      COUNT=1   (main.js:223)
es          src/web/main.js         COUNT=1   (main.js:27)
acct        src/web/App.vue         COUNT=1   (App.vue:10)
comment594  src/server/main.js      COUNT=1   (main.js:46 注释)
```

- 8 个替换点使用 6 个互异字面（`606.loc/ev` 共用 `aigate`、`815.loc/ev` 共用 `es`）+ `594.loc` 的 `comment594` = **7 个互异字面，全部 COUNT=1**；派单「8 个新字面」按替换点计，字面去重后为 7 个，每个替换点所落字面都唯一命中，两种口径均满足。共用字面恰是「同一事实一种表示」（要求 5）的体现（观察项 O2）。
- **漂移实证复核**：当前 `src/server/main.js:221` = `const server = http.createServer(...)`、`:222` = `server.listen(...)`、`:223` = `console.log(...)`。二审所述「创建服务器及监听两句原引 `main.js:222-223`，实际已在 221 起、223 已是 console.log」**属实**；改用字面锚后不受行号漂移影响。
- **全文 0 残留**：改后 `fill.json` 全文 `main\.js:\d+|App\.vue:\d+` = **0**；派生表 `rule-table.md` 同正则 = **0**，7 个字面均在派生表出现。
- **loc/ev 同口径**：606 / 815 的 loc 与 ev 两侧均改为「`文件` 的「字面」」、均无行号 ✓（`:224` 合规）。
- **本批自有文件仍用 `文件:行`**：`backfill.js:78-91 / 84 / 87 / 91`、`danbooru.js:24`、`yandere.js:31`、`pixiv.js:37` 等未误改（`:223` 合规）。

**结论**：8 处替换逐处精确、7 字面全部唯一命中、全文 0 残留、loc/ev 同口径、本批自有文件保留 `文件:行`、派生表同步。**SR3-E03 闭合**。

---

## §4 守恒（conserve 自跑 + 机检四支 + 分布 + CSV 554 行）

### 4.1 守恒脚本（实时跑，不改任何文件）

```
node artifacts/B02/fbfix-r8-conserve.mjs
→ CONSERVE PASS | 34 pass / 0 fail
```

34 项全 PASS（顶层/75 行 seq/id/depends/plan/notes 守恒、status 恰 5 行、分布、字段越权 0、变化行恰 11、E01/E02 ev 追加可逆、E03 8 处双向、loc/ev 同口径、0 残留、7 字面 COUNT=1、CSV 仅 2 行变化、他批零触碰、c7/c9/c10、B02 22 行、818/1084 无行、哈希链、写入清单、派生表分布、二审报告披露）。本轮**实时态即 PASS**（CSV 未发生审核期漂移，见 §6），无需像 r2 那样在内存沙箱重放。

### 4.2 机检四支（独立跑）

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`（指纹 `eb7d997d…`） |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（T1–T7，统计 `41/21/9/4`） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=542`（`ZERO_READER 0 / TEST_ONLY 87 / 通过 455`） |

四支全部 PASS。

### 4.3 分布 21/9/41/4

改后实测 `{"已实现":21,"待依赖":9,"未实现":41,"不涉及":4}` = **21/9/41/4** ✓（改前 `22/13/36/4`；-1 已实现、-4 待依赖、+5 未实现，恰对应 594 + 4 行）。派生表 `rule-table.md` 状态分布同值。

### 4.4 CSV 他批 554 行逐字节相等

对照 `snapshots/csv-pre-fbfix-r8.csv`：
- 结构：BOM ✓ / CRLF（无孤立 LF）✓ / 557 拆行（556 行 + 末尾空）✓ / 列数集合 `[10]` ✓；
- 字节变化行 = **[93, 94]** 仅 2 行；`linesB.every(i≠93,94 → l===linesA[i])` = **true** → **其余 554 行逐字节相等** ✓；
- CSV 规则 ID 集合 `G-CAND- 536 / SUP- 15 / REQ- 4` 未增删；B02 22 行 c10 与 fill 一致（§2.3）。

### 4.5 派生表确定性（反证，沙箱内跑、未触仓内文件）

以当前 `fill.json` + `ledger/` 在 `D:/tmp/r3-sandbox` 重跑 `export-batch-table.mjs B02`：输出 `201023 B / db319e90b995e150`，与现 `rule-table.md` **逐字节一致**；以 r8 改前快照重跑得 `196124 B / d55c2b28…`，与 r2 §4 锚定值一致 → 派生层为 `fill.json` 确定性投影、未手改（要求 2/3）。

### 4.6 结构守恒独立复算（不依赖 apply/conserve 结论）

- 75 行 seq 集合、顶层键、`id`/`depends`/`plan`/`notes`（23 条）逐项守恒；
- status 变化恰 5 行 `[1084,594,818,93,94]`，方向正确；
- 字段 diff：19 个字段变化**全部落在点名 11 行的 status/loc/ev**，越权 **0**；
- change log 21 处分类 = E01 3 + E02 10（4 status + 4 ev + 2 CSV）+ E03 8，变更对象恰 13（11 rows + 2 CSV）。

---

## §5 五项表态（逐项）

1. **功能完整**：本轮是账目判定整改，`src/`/`tests/` 零改动（`srcTestsTouched=false`）、功能集合不受影响；seq594 与 4 行由不成立的「已实现/待依赖」如实降为「未实现」，**不虚报功能**；75 行 seq 集合守恒、不丢覆盖；原始 grill 勾选表结构（536 G-CAND + 15 SUP + 4 REQ）与 B02 22 行状态与 fill 逐行一致、他批 554 行零触碰。三条阻断的证据均可回查（源码实读 + 原件逐字 + 哈希链）。**满足**。
2. **模块化**：账目层（`fill.json → export → rule-table.md → 勾选表`）与产品代码单向分离；本轮零产品代码改动；派生表确定性导出（§4.5）双向反证成立。**满足**。
3. **禁止补丁套补丁**：修法全部落回既有账目字段（`status`/`loc`/`ev`）与既有 CSV 列；无新建补丁文件装修补（apply/conserve 为校验工具、非产品补丁）；同一业务规则在账目层仍只有 `fill.json` 一处权威判定，派生表/勾选表为确定性投影；复用 r7 脚本结构，未引入覆写/旁路/兼容层/后置迁移。**满足**。
4. **禁止给不存在的东西加判定、校验**：三条 SR3 的依据全部来自实测源码与 `BATCH_PLAN.md:217/221-224` 原文；不据「应该有」补写 D/Y 调用链、不把前台图片生产链当作本批已存在、不为 818/1084 硬造 CSV 行、不改写为「不涉及」制造无效豁免、seq594 未硬造 `depends`；无新增无调用方的判定面/公开面/不可达分支。**满足**（本轮改判恰是移除 5 处不成立的「已实现/待依赖」声明，向本项收敛）。
5. **必须留下良好的修改空间**：用唯一 grep 字面锚替代因 B03 在建而漂移的裸行号，一处事实一种表示、loc/ev 同口径；seq594 改判说明集中于 ev 追加、E02 四行共用同一段改判依据（不四处重复）；`depends` 保留；改动局限 11 个 rows 行 + 2 个 CSV 行，小改动不牵连他处。`notes[0]` 带日期（2026-11-09）与改前基线哈希（`BDD50BF7…`）的「终态 22/13/36/4」属**历史时点记录**、未改写、非当前态重复表示（观察项 O3）。**满足**。

五项全部满足；三条阻断逐条闭合，守恒/机检/分布/CSV 全部通过。**FINAL: PASS/0**。

---

## §6 观察项（非阻断）与 CSV 并发写如实记录

- **O1**（§1）：ev 追加用 `:84/:87/:91` 简写承接 `backfill.js:78-91` 上下文，整改报告 §2 自述略松；行号经实读正确、可回查，loc/ev 同口径，不计阻断。
- **O2**（§3.3）：派单「8 个新字面」按替换点计；互异字面为 7 个（606/815 的 loc/ev 各共用 1 个），全部 `COUNT=1`。共用字面正是「同一事实一种表示」，不计阻断。
- **O3**（§5）：`notes[0]` 历史计数为带日期与基线哈希的时点记录，与当前态 21/9/41/4 分属不同时点，不构成「同一事实多处重复表示」；notes 23 条与改前逐字相等。
- **O4**（二审报告存在性披露）：`change log secondReviewReportExists=false`，整改报告 §0 如实记「指定二审报告 `artifacts/B02/fillback-second-review-r1.md` 在 r8 时点未落盘、以派单内联 SR3 全文为权威口径、B03 同名报告不作判据」。现该报告已补落盘（`7e7dcceb…`，末行 `FINAL: FAIL/3`），内容与派单内联三条一致；作者未冒充已读、未借他批报告，披露如实。
- **CSV 并发写（按派单知情、如实记录、不判 B02 阻断）**：
  - **本审窗口内无漂移**：开局盘点 CSV = `a589ce6a…` / 280299 B / mtime `2026-11-09T19:20:19.233Z`，收笔复测**同值同 mtime**，全程稳定；`CONSERVE` 实时态即 34/0。
  - **历史漂移链（快照/mtime 观测，非本审所写）**：r7 改前 `3019ae5a…` / 277458 B（16:27:38）→ r8 改前 `e237c998…` / 279513 B（18:22:46）→ r8 改后 `a589ce6a…` / 280299 B（19:20:19）。整改报告 §1 已如实披露 r7→r8 之间下游写入（B03 共享 CSV 为活文件）、不伪造改前字节可复证性。
  - mtime census：72 个 tracked-modified 文件**全部 ≤ 本审开局**（最新 `rule-table.md` @ 19:20:38；`B03/fill.json` @ 17:59:32、`B03/rule-table.md` @ 18:00:26 均早于 r8 落笔 19:20:19），本审期间 0 个产品文件被写。B02 22 行三列对 r8 快照与 r6 留存均 0 差异 → 本轮 r8 改整对 B02 侧零越界写。

---

## §7 只读约束核查

- 本会话写入的仓内文件**仅** `artifacts/B02/fillback-first-review-r3.md`（`git status`  targeted 确认）；所有探针脚本与输出位于 `D:/tmp/`（`r3-inventory.cjs` / `r3-src.cjs` / `r3-fill.cjs` / `r3-csv.cjs` / `r3-export.cjs` / `r3-final.cjs` 及 `-out.txt`，沙箱 `r3-sandbox*`）。
- 8 件送审件（fill.json、两份快照、现 CSV、rule-table.md、changes.json、整改报告、apply/conserve 脚本）开局 → 收笔哈希全程未变（§0 / §4.6 / §6 复测）。
- `src/**`、`tests/**`、`ledger/**`、`sources/**`、`artifacts/acceptance/**` 未被本会话写入（mtime census 72/72 均早于本审开局）。

---

FINAL: PASS/0
