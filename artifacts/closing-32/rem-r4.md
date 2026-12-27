# CLOSING-32 整改 r4（F-01、F-05、F-06、F-12、F-13）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 0. 范围

对象：`artifacts/closing-32/review-r4.md` 的 5 项阻断（F-01、F-05、F-06、F-12、F-13）。F-07 已关闭，本轮未改其实现。BATCH=B03，SEQ=25，基线 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

顺序：先补/更新红态用例 → 修改实现转绿 → 同步账目（`fill.json`、`rule-table.md`、`G_需求到新实现_验收矩阵.csv`、归属快照）。红态实测见 §2.1：每项都用「临时退回旧实现 → 新用例失败 → 还原」取证，不凭声明。

## 1. 逐项整改

### F-01 — 合并后左右仍能打开不同报错对象

**根因**：`notifications/cards.js` 把同画师同类型失败合成一张卡并把 target 移到最近失败，而 `artist-panel-read.js` 只给行记录它自己的任务 id，`RowStatus.vue` 直接据此构造可点击目标——两侧各自决定「哪条任务算当前报错」，合并后右侧指向任务 3、左侧仍指向任务 2。G-CAND-128 要求入口复用同一报错的对象，失去可信对应后走既有失效路径。

**改法**：
- 新增 `src/server/crawl/failure-target.js:1-32`：报错目标唯一解析。`openFailures` 取最后一次 recovery 之后的失败；`currentFailureTargets` 对每个 `${artistId}:${type}` 取最近一次失败的任务（同毫秒取较大 taskId）；`latestFailureType` 给出任务当前报错类型。纯函数、无状态。
- `src/server/notifications/cards.js:37-47,88-92`：B04 卡 target 一律取上述解析结果；`put` 合并只更新次数/时间/真实状态，不再在卡内另算一次目标（`put` 对所有 code 都保持「同一 key 的 target 由 key 唯一决定」）。
- `src/server/crawl/artist-panel-read.js:18-87`：行记录新增 `errorEntry`——用**同一函数、同一状态集合、同一 openFailures 口径**判定「该行任务是否仍是当前报错目标」。
- `src/web/artist-panel/RowStatus.vue:55-74`：错误态只在 `errorEntry === true` 时经 `crawl-failure` 入口打开；否则提示「该报错已更新或暂不可处理」，不凭旧任务 id 打开与右侧不同的处理区。

**证据**：
- `tests/unit/b03/1006-error-button-f13.test.mjs`（6 例）：合并后旧任务行 `errorEntry=false` → 失效提示、hash 不动；非错误态仍进同一任务详情。
- `tests/integration/b03/1006-error-entry-real-chain.test.mjs`（4 例）：新增审核 r4 复现链——真实 `engine.enqueueRescan()`（持续失败）→ `scheduler.ensureTask()` 建同画师增量任务 → `engine.executeTask()` 真实失败；右侧 B04 卡 `count=3`、target=增量任务，左侧旧行 `errorEntry=false`，`RowStatus.open` 只给失效提示。
- 红态实测：把 `errorEntry` 临时恒置 true，新用例 1 fail（见 §2.1）。

**同类排查**：`put` 的「newest 覆盖 target」逻辑对所有 code 都不可再观察，已整体删除（不是只为 B04 留分支）；无任务 id 的失败事实（seq 1048「不臆造处理入口」）仍 target=null、不可点击；`wiring/notification-domain.js` 的提供方形状不变。

### F-05 — 右侧批次判定与画师读面刷新脱节；组件内部状态交给业务读面模块

**根因**：
1. 右侧 `checkExceptionBatch` 用当时的 `panel.artists` 判定；通知修订号先到、待办 GET 先返回时用的是旧 `pendingArchive`，面板 GET 后成功也没有复核触发器。
2. `exception-feed.js` 的生产入口 `createPanelFeed(vm, …)` 收整个组件实例读写 UI 内部字段，业务状态机与组件适配混在同一模块；`createExceptionFeed` 只剩用例调用。

**改法**：
- `src/web/artist-panel/exception-feed.js:12-14`：只保留业务状态机 `createExceptionFeed({state, artists, mode, leave, onNewArtists, onBatchResolved, batchIds, fetchItems})`；状态以读写接口注入，本模块不认组件字段、不碰 `vm`。
- 新增 `src/web/artist-panel/panel-feed.js:6-24`：唯一的组件接线适配层，只把 ArtistPanel 的 data 字段映射成上述接口，不含任何判定；生产入口由此接上 `createExceptionFeed`（不再是仅用例消费的公开面）。
- `src/web/artist-panel/ArtistPanel.vue:119,296-300`：改从 `panel-feed.js` 装配。
- `src/web/shell/NotificationSidebar.vue:171-178`：新增 `panel()` watcher——画师读面每次真实更新都调用同一个 `checkExceptionBatch`（同一读面、同一 `batchResolved`），不再用旧快照定论。

**证据**：
- `tests/unit/b03/191-sidebar-batch-resolve.test.mjs`（7 例）：新增「待办先返回空、画师面板后从 pendingArchive:true 刷成 false」——第一次判定不清、面板更新触发复核后置空，`reads=2`。
- `tests/unit/b03/195-click-locate-new.test.mjs` 仍经 `createExceptionFeed` 直接测业务状态机（跨挂载批次、迟到响应）；生产接线改由 `panel-feed.js` 承载。
- 红态实测：临时删除 `panel()` watcher，新用例 1 fail（见 §2.1）。

**同类排查**：`ui.revision`（review-changed）仍走同一方法；读失败不清批次、换批次不误清的判定未动；G199 卡仍不参与服务端快照的 `ownsEntry`（`NotificationSidebar.vue:325`）——服务端不产出该卡，若纳入会在每次快照被误标已解决；它的置空 → 已解决 → 可清理仍由 `exceptionNew` watcher 走普通区规则。

### F-06 — 旧库未修改的撤销已恢复，默认版本仍会把旧的后续人工写入当成同一次写入

**根因**：`039_review_decision_note_meta.sql` 给旧结论回填 `taskText` 并把 `noteVersion` 统一写成 038 的列默认值 0。该默认值不能证明「备注从任务创建后一直未被编辑」：旧库的 A→B→A 与「从未编辑」在库里完全相同，撤销据此恢复空串，覆盖后次合法保存。

**改法**：
- 删除 `039_review_decision_note_meta.sql`：它用默认值制造了一个从未记录过的版本事实。
- `src/server/attribution/undo.js:25-35`：`other_note` 结论必须同时具备写入时记录的 `taskText` 与 `noteVersion` 才做精确判定；缺失（旧库）→ 409 `note_unverifiable`，不清备注、不标 undone、不覆盖后次保存。
- `src/web/review/ReviewItem.vue:207-222`：`note_unverifiable` 给出可读反馈与安全纠错路径（核对当前备注后重新作出结论），不只显示错误码。

**证据**：
- `tests/integration/b03/492-legacy-note-undo.test.mjs`（3 例）：①旧库结论无版本事实 → 409、备注保持、decision 仍 applied；②旧库 A→B→A（两次写入都不改版本）→ 同样 409，最后一次人工保存不被改回空；③新格式结论按写入时版本精确判定、可正常撤销。
- `tests/integration/b03/492-note-edit-undo.test.mjs`（6 例）仍绿：新格式的 note_changed / not_undoable 反馈不变。
- 红态实测：临时删除 `note_unverifiable` 守卫，旧库两例 2 fail（见 §2.1）。

**取舍说明**：旧库结论的两种观测不可区分，任何「未变」判定都会在另一侧说谎。按 G-CAND-513「已变更/不可撤销必须给出真实反馈」选择如实拒绝，并保留重新作出结论的合法路径；不伪造 restored。

### F-12 — 错误页仅靠正文命中 UID 仍会解除停用

**根因**：`page-identity.js` 的 `isNormalHomepage` 只要求任意 `<body>`、非空 `<title>` 和整个 HTML 里出现 UID 子串。错误页回显原请求 URL、或页面属于账号 9123（含 "123" 子串）都能通过。

**改法**（`src/server/account-health/page-identity.js:183-239`）：
- 结构证据只取两处结构位置：`<title>` 里的**完整标识**（前后都不是字母/数字，`9123` 不含 `123`），或 `<a href>` 目标里与该 UID 相等的**完整路径段/查询值**（`/users/123` ≠ `/users/9123`）。
- 正文任意子串不再算证据；`<body>`、非空 title、非登录表单三道门槛保留。
- 页面既无标题完整标识也无指向该账号的链接目标时保持不确定（G-CAND-163：不能可靠判明正常主页结构即不放行），不以 200 推定恢复。
- `probe-verdict.js:98` 改传 `accountUid` 与 `homepageUrl` 两个已核实事实（不把分类器的 `expected` 对象交给本模块，维持 B12 946⑤「不重复解析上层已保证的 URL/平台/UID」的约束）。

**证据**：
- `tests/unit/account-health/probe-verdict.test.js` 新增 2 例：错误页标题 `Service unavailable`、正文 `Failed to load /users/123` → `uncertain/not_normal_homepage`；账号 9123 的页面（title 与链接均为 9123）→ 同。原有正常主页（title `db-3 - Danbooru`、链接 `/users/123`）仍 success。
- 红态实测：临时退回 `html.includes(uid)`，新增 2 例 fail（见 §2.1）。

**回归拦截**：首轮全仓曾因把 `expected` 对象传入 `isNormalHomepage` 而使 B12 `946⑤ 主页身份核验不重复解析上层已保证的 URL/平台/UID` 失败；改为传两个已核实标量后该用例恢复（19/19），`page-identity.js` 不再出现 `expected.*` 访问。

**同类排查**：P 模板路径（`confirmHomepageIdentity`/`hasProfileStructure`）未动；404/410、challenge、contentType、requiresLogin 门槛未动；登录表单判定仍同一函数。

### F-13 — 撤销事实新增两处持久表示

**根因**：`040_ai_proposal_withdrawn.sql` 给 `ai_proposal` 加 `withdrawn` 列，而 `review_decision.status` 已记录同一事实；`undo.js` 同事务写两处，任务读面再从新列取值给审批与撤销入口读。

**改法**：
- 删除 `040_ai_proposal_withdrawn.sql` 与 `repository.setProposalWithdrawn`：撤销事实只落 `review_decision.status`。
- `src/server/attribution/repository.js:26-45,310-317`：任务读面的 `withdrawn` 改为派生列——`EXISTS(review_decision: verdict='other_note' AND status='undone' AND payload.taskId = ai_proposal.id)`；不新增第二存储。
- `src/server/attribution/undo.js:71-76`：撤销只恢复备注并 `markDecisionUndone`；资格由读面派生，不再写任务状态位。
- `tests/integration/backup/773-corrupt-recovery-mode.test.js`、`tests/integration/import/789-readonly-prepare.test.js`：031 旧库回滚清单同步去掉 `withdrawn` 列。

**证据**：
- `tests/integration/b03/491-ai-note-proposal-gate.test.mjs`：撤销后 `withdrawn=true`（派生）、approve 409 `task_withdrawn`、归属未写、任务行/证据保留；新增 `PRAGMA table_info(ai_proposal)` 断言无 `withdrawn` 列（重复持久化的回归守卫）。
- 773/789 旧库回滚用例仍绿（§2.3 全仓）。

**同类排查**：`ai-proposals.js` 的 submit/decide 仍读 `withdrawn`（同一派生值）；`EvidencePanel.vue` 的状态文案不变；`transfer.js` 导出 proposals 仍为只读参考（导入忽略），派生列不改变文件契约。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`；全仓命令的 PATH 前置了本机 ripgrep（`C:\Users\24964\AppData\Local\OpenAI\Codex\bin\01c8f4c53ff523b3`），否则 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 会因 `spawnSync rg ENOENT` 失败（环境项，与本轮改动无调用关系）。

### 2.1 红态 → 绿态（逐项）

| 项 | 临时退回的旧实现 | 红态实际输出 | 还原后 |
|---|---|---|---|
| F-01 | `artist-panel-read.js` 的 `errorEntry` 恒 true | `1006-error-entry-real-chain`：`tests 4 / pass 3 / fail 1`（「同画师同类型更新的失败任务」） | 4/4 pass |
| F-05 | 删除 `NotificationSidebar.vue` 的 `panel()` watcher | `191-sidebar-batch-resolve`：`tests 7 / pass 6 / fail 1`（「待办先返回、画师面板后刷新」） | 7/7 pass |
| F-06 | 删除 `undo.js` 的 `note_unverifiable` 守卫 | `492-legacy-note-undo`：`tests 3 / pass 1 / fail 2`（无版本事实 / A→B→A） | 3/3 pass |
| F-12 | `isNormalHomepage` 退回 `html.includes(uid)` | `probe-verdict.test.js`：`tests 30 / pass 28 / fail 2`（URL 回显 / 9123 子串） | 30/30 pass |
| F-13 | 结构性阻断（重复持久化） | 回归守卫＝491 的 `PRAGMA table_info(ai_proposal)` 无 `withdrawn` 断言；列若回来即失败 | 3/3 pass |

### 2.2 定向用例

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/unit/b03/1006-error-button-f13.test.mjs tests/unit/b03/1008-task-target.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs tests/unit/b03/191-sidebar-batch-resolve.test.mjs tests/integration/b03/492-legacy-note-undo.test.mjs tests/integration/b03/492-note-edit-undo.test.mjs tests/unit/account-health/probe-verdict.test.js tests/integration/b03/491-ai-note-proposal-gate.test.mjs tests/integration/crawl/629-panel-crawl-facts.test.mjs tests/integration/crawl/74-last-success.test.mjs` | `tests 69 / pass 69 / fail 0` |
| 同批扩面（首跑） | `tests 690 / pass 689 / fail 1`；唯一失败 `tests/unit/web/1048-crawl-failure-card.test.js`——无 taskId 的失败卡在统一解析后 target 变成 `{kind,taskId:undefined}`。已在 `cards.js` 保留「无可定位任务行 → target=null」的既有规则（seq 1048），复跑 `1048 + 1006` 共 11/11 通过 |
| 同批扩面（修正后） | 见 §2.3 全仓（该扩面集全部通过） |

### 2.3 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r4-full-test.log`）：

```
ℹ tests 3229
ℹ suites 0
ℹ pass 3228
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 728975.3663
```

退出码 0。用例数较 r3 的 3224 +5＝本轮新增/扩展的定向用例（1006 真实链 +1、191 批次复核 +1、492 旧库 +1、probe-verdict F-12 +2）。1 skipped 为既有条件跳过项。

环境项（与本轮改动无调用关系）：`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 依赖 PATH 上的 `rg`，已前置本机 ripgrep；`tests/unit/b12/918` 与 `tests/integration/b12/861` 复用固定路径 `/tmp/r275-b12-918.db`、`/tmp/r275-b12-861.db`，其清理语句在 ESM 下用 `require` 不生效，旧库停在 040 时代（version 40）会触发 fail-fast。本轮删除这两个残留库后，两用例均通过；新库按现行 038 重建。

### 2.4 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`。新增/改动文件均按功能边界拆分：`failure-target.js`（报错目标解析）、`panel-feed.js`（组件接线）各自单一职责；未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.5 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 由 2142 → 2141：`createExceptionFeed` 从「仅用例消费」变为生产入口（经 `panel-feed.js`），不再计入 test-only 键。

### 2.6 归属快照与账目

```
node tools/export-contract.mjs
→ SNAPSHOT modules=520 seq=373/30 missing=2 state=31 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125

node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r4.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块 +2＝`crawl/failure-target.js`（纯函数，零 import，零状态）、`web/artist-panel/panel-feed.js`（组件接线，唯一 import `exception-feed`）；状态持有者仍 31（未新增）。

账目：`fill.json` 与验收矩阵由同一更新源写入 14 行（1006/191/188/192/193/195/196/491/492/148/155/156/157/158）；独立解析比对 `fill_vs_matrix=14/14`（loc/plan/ev 三列逐字一致）；`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`，`verify-batch-table` PASS。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | F-01 的 `cards.js` 只 import `crawl/failure-target.js` 的导出函数；F-05 的 `exception-feed` 只认注入的读写接口，`panel-feed` 是唯一组件接线层；F-06/F-13 只调 `attributionRepo` 导出函数；F-12 只经 `page-identity` 导出 | 跨模块调用全部是导出签名与既有事件；无深引用内部路径、无读写对方内部字段（`vm` 只出现在组件适配层 `panel-feed.js`，业务模块不再接收组件实例） |
| **2 · 单一职责** | `failure-target.js` 只承载「报错目标解析」（移走它：卡 target 与行内资格一起失效）；`exception-feed.js` 只承载异常读面状态机（移走它：读取/替换/批次/清零判定一起失效）；`panel-feed.js` 只承载组件字段映射（移走它：侧栏与读面的接线失效）；`page-identity.isNormalHomepage` 只承载「保存主页的结构证据」 | 已逐模块核对导出面与全部调用方；无「顺手还做」的输出 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；复用一律函数注入（`state`/`artists`/`mode`/`leave`/`fetchItems`）与组合根装配 |
| **2 · 状态纪律** | `exception-feed` 的 `readSeq/disposed` 为实例局部状态；`failure-target` 为纯函数；删除 `ai_proposal.withdrawn` 持久位 | 无新增模块级可变状态；快照 state=31 与代码一致；撤销事实只存 `review_decision.status` |
| **2 · 单文件 ≤20 KB** | `ArtistPanel.vue` 19623 B；新增两文件 32/24 行 | `CODE_COUNT=0`；按功能边界拆分，未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-01/F-05/F-06/F-12/F-13 | F-01 目标只由 `currentFailureTargets` 一处解析，卡与行都读它；F-05 只有一个读面、一个完成判定、一个接线层；F-06 删除制造默认版本的 039，不保留兼容回退；F-12 仍是同一结构函数；F-13 删除重复列而不是加同步写 |
| **4 · 不给不存在的东西加判定** | F-01/F-05/F-06/F-12/F-13 | 删除 `put` 的 newest-target 分支（target 已由 key 唯一决定）；删除仅用例消费的 `createPanelFeed(vm)` 公开面（生产改走 `createExceptionFeed`）；删除 039/040 两个只服务旧形态的迁移；`errorEntry` 只对错误态给出；无任务行的卡保持既有不可点击 |
| **5 · 修改空间** | 全部改动 | 同一事实只在一处：「报错目标」＝`currentFailureTargets`；「批次完成」＝`batchResolved`；「开放待办读面」＝`open-items-api`；「备注可撤销边界」＝写入时 `noteVersion`（旧库无事实即不猜）；「主页结构证据」＝`isNormalHomepage`；「建议当前资格」＝`review_decision.status` 派生 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。
