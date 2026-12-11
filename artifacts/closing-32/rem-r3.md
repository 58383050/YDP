# CLOSING-32 整改 r3（F-01、F-05、F-06、F-07、F-12、F-13）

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

对象：`artifacts/closing-32/review-r3.md` 的 6 项阻断（F-01、F-05、F-06、F-07、F-12、F-13）。F-04、F-09、F-11、F-14 已关闭，本轮未改其实现（仅 188/190/193/194 等用例随 F-05 改走生产读面）。BATCH=B03，基线 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

顺序：先补/更新红态用例 → 修改实现转绿 → 同步账目（`fill.json`、`G_需求到新实现_验收矩阵.csv`、`rule-table.md`、归属快照）。

## 1. 逐项整改

### F-01 — 真实重扫失败缺行内错误入口；移除画师后历史失败仍出卡

**根因**：
1. `crawl/artist-panel-read.js` 把 `failed_retryable` 投影成 `retrying`（进度文字）。生产真实失败只经 `engine.js:250-256,320-332 → scheduler.js:112-126` 落为 `failed_retryable`，因此左侧永远没有错误入口，右侧 B04 卡却已出——左右不同源。
2. `wiring/notification-domain.js:32-38` 扩大采集到 `failed_terminal` 后，移除画师（`crawl/abort-artist.js:7-16` 把未完成任务置 `failed_terminal`）仍让已不存在画师的历史失败出可点击卡。

**改法**：
- `src/server/crawl/artist-panel-read.js:1-10`：`failed_retryable: 'failed'`——真实失败与终态失败同为行内错误态；行内入口仍走 `RowStatus.vue:54-71` 的 `crawl-failure` 入口，target 取该任务自身 id。
- `src/web/artist-panel/RowStatus.vue:29-38`：删除已不可达的 `retrying` 文案（投影不再产出该值）。
- `src/server/wiring/notification-domain.js:30-43`：`crawlFailures` 按 `repo.getArtist(task.artist_id)` 过滤——已不存在的画师没有可处理的失败（与同文件 `dpyFailures` 同一判定）。

**证据**：
- `tests/unit/b03/1006-error-button-f13.test.mjs`（6 例；非错误态只含 `queued/scanning`）。
- `tests/integration/b03/1006-error-entry-real-chain.test.mjs`（3 例；新增「真实重扫持续失败」：真实 `engine.enqueueRescan()`＋注入持续失败取数 → `attempts=2` → 左侧行 `state='failed'`、右侧 B04 `target` 同一 `taskId`、`entryActionOf` 同一 hash；再经 `library/removal.js` 真实移除 → 行空、无 B04 卡）。
- 审核 r3 复现路径的实测对照（本仓同路径重跑）：左侧 `[{state:'failed'}]`（原 `retrying`）、右侧 `{target:{kind:'crawl-failure',taskId:2}}`、移除后 `cards=[]`。

**同类排查**：`put` 其余调用方（A02/A03/A04/A06/C04/A15）target 在同一 key 内恒定，不受影响；`retrying` 无第二消费方（全仓检索仅投影与文案两处，已一并删除）。通知提供方的既有夹具 `tests/integration/notifications/1048-crawl-failure-provider.test.js` 原先为不存在的画师 9 造任务，按新规则补播种该画师（生产语义不变：不存在画师的失败不出卡）。

### F-05 — 后台重取丢旧集合；测试专用 `feed.apply` 回退；跨挂载迟到响应改写会话批次；左侧关闭时批次无法收口

**根因**（四条同源：前后集合与完成判定都依赖可销毁的左侧实例）：
1. 「读取前集合」在读取发生时从画师行重算；生产 `main.js` 先提交新 `panel`，`ArtistPanel` 的 `panel` watcher 才读，旧行已丢。
2. `exception-feed.js` 的 `apply` 作为第二个公开入口只为用例直接调用而存在（生产只经 `read()`）。
3. 请求序号只在实例内比较，左侧销毁后旧实例的迟到响应仍按当前会话批次判定解决。
4. 右侧常驻、左侧持续关闭时，批次完成只由左侧组件判定，右侧 `load()` 排除 G199。

**改法**：
- `src/web/artist-panel/exception-feed.js`：前后集合的前值改由 `state.ids`（上一次观测到的真实异常集合）提供；`read()`（`:52-74`）只在成功且未销毁时应用；`observe()`（`:76-79`）在用户进入异常筛选时记录基线；`apply()`（`:81-110`）只做替换/新增/批次/清零判定，**不再导出**；`dispose()`（`:113-115`）后所有迟到响应丢弃。导出面＝`{read, observe, dispose}`。
- `exception-feed.js:29-39`：`createPanelFeed(vm, {setNewBatch, batchIds})`＝组件接线唯一构造点（store 依赖由组件传入，模块仍不 import store/Vue）。
- `src/web/artist-panel/ArtistPanel.vue:152`（`openIds`）、`:378-384`（`enterException` 先 `observe()`）、`:316-327`（`beforeDestroy` 先 `dispose()`）、`:296-300`（`createPanelFeed` 装配）。
- `src/web/artist-panel/open-items-api.js:1-11`：开放待办的唯一读面（左侧读面与右侧批次判定共用同一请求与形状校验）。
- `src/web/artist-panel/panel-model.js:77-79`：`batchResolved`＝「批次全部解决」的唯一判定。
- `src/web/shell/NotificationSidebar.vue:274-286`：`checkExceptionBatch` 用同一读面＋同一判定收口批次（`:166-170` review-changed 触发）；读失败不清批次、期间换批次则交给新批次自己的判定。批次只可能在侧栏挂载之后产生（会话态重启即空），故不设挂载时检查。

**证据**：
- `tests/unit/b03/196-background-clear-exit-notice.test.mjs`（6 例；「面板先替换行、后触发后台重取」即审核复现场景：基线来自 `observe()`，行替换后仍识别旧集合 → 退出＋一次说明）。
- `tests/unit/b03/195-click-locate-new.test.mjs`（含「批次跨左侧挂载保留」与「左侧销毁后旧实例的迟到响应不清除新画师通知」）。
- `tests/unit/b03/191-sidebar-batch-resolve.test.mjs`（6 例：未解决不清／全部解决置空／读失败不清／换批次不误清／无批次不读／review-changed 走同一判定）。
- `188/190/193/194/192` 改为经生产 `read()`＋`stubOpenItems()` 供给响应（不再有 `feed.apply` 直接入口）。

**同类排查**：`panel-changed` 的后台重取仍走 `source:'background'`；人工清零仍静默；迟到响应（序号落后）与销毁后响应都不进入退出/解决分支。

### F-06 — 升级后的存量 `other_note` 结论误报「备注已变更」

**根因**：升级前写入的结论 payload 只有 `{taskId, operator}`；038 给 `review_item` 加 `note_version` 时既有行取默认 0。撤销的版本保护把「元数据缺失」当成「已被后续写入覆盖」，返回 409 `note_changed`——正常升级路径上的在册结论失去撤销入口。

**改法**：`src/server/db/migrations/039_review_decision_note_meta.sql`：只按既有事实补齐——`payload.taskText` 取该结论建立的 `ai_proposal.task_text`（`review.js` 建立任务时 `taskText＝note`），`payload.noteVersion` 按 038 默认值 0 落定。`undo.js:25-33` 的判定不变（仍是唯一实现，无缺字段回退分支）。

**证据**：`tests/integration/b03/492-legacy-note-undo.test.mjs`（2 例：①升级前形态结论 → 撤销 409 `note_changed`（红态）；执行 039 → `payload.taskText/noteVersion` 补齐 → 撤销 200、备注恢复、decision `undone`、任务行保留；②补齐后真实 PATCH → 仍 409，备注不被覆盖）。原 `492-note-edit-undo.test.mjs` 6 例仍绿。

**同类排查**：`editNote`/`undoNoteEdit` 的 `note_edit` 审计链不受影响（其版本字段本就随写入落库）；`payload.taskId` 缺失的结论仍按原文比对拒绝，不猜。两个「构造 031 旧库」的备份/导入用例（`tests/integration/backup/773-corrupt-recovery-mode.test.js`、`tests/integration/import/789-readonly-prepare.test.js`）把 039/040 纳入回滚清单（039 只改数据、无结构；040 回滚 `withdrawn` 列），否则重迁移会重复加列。

### F-07 — 编排层重复判定请求版本失效

**根因**：`probe-runner.js` 在请求返回后先比 `version`，再交 `deliverResult`；后者把同一请求版本与当前库版本交 `applyProbeResult`（`human-actions.js:56-57`）判定作废——前置比较对结果没有独立贡献。

**改法**：`src/server/account-health/probe-runner.js:113-125`：只保留 `ctx.isVoided?.(accountId)`（账号归档这一调用方新增的人工处置事实），版本落后由 `deliverResult → applyProbeResult` 唯一判定。

**证据**：`tests/integration/b03/168-late-result-voided.test.mjs`（人工 `normal` 在途 → 结果作废：计划不动、无故障、只留一条 `voided_audit`——现在只由状态域判定）；`tests/integration/b03/146-probe-cadence.test.mjs` 的 F-07 在途归档用例（`isVoided` 路径）仍绿。

**同类排查**：`checkArchivedAccounts`（`:156-238`）的版本复核保留——该路径对非 success 结果不调用 `deliverResult`，删掉会丢失作废审计（168 第 2 例覆盖），不属「重复判定」。

### F-12 — 保存主页的 200 错误页仍被判恢复

**根因**：`identity.saved` 分支只排除登录表单；错误/维护页与空 HTML 同样返回 200，被当成恢复。

**改法**：
- `src/server/account-health/page-identity.js:185-199`：`isNormalHomepage(obs, accountUid)`——完整文档（`<body>`）＋非空 `<title>`＋正文/链接出现该账号稳定标识＋非登录表单。身份标识取已保存账号的 `accountUid`（G-CAND-163「账号ID/稳定身份标识」）；[选择] 不比对 canonical 链接（未输出 canonical 的平台会被误判为不确定）。
- `src/server/account-health/probe-verdict.js:94-99`：saved 分支改用该结构证据，不满足即 `uncertain('not_normal_homepage')`。

**证据**：`tests/unit/account-health/probe-verdict.test.js` 新增 2 例（审核复现的 200 错误页与空 HTML → `uncertain/not_normal_homepage`；完整文档但不含账号标识 → 同）；原「正常页面」夹具补成真实主页形态仍 `success`；`tests/unit/b03/158-platform-homepage-url.test.mjs` 的假平台响应补正文（Y 已保存主页仍 `success`）。

**同类排查**：404/410 的可信判定、挑战页、`contentType` 门槛、`/ajax/user` 二次核验均未改动；登录表单判定仍在同一结构函数内（无第二实现）。

### F-13 — 撤销后的任务仍能批准并写入归属

**根因**：撤销只恢复备注；任务行保持 `proposed` 并被读面投影为当前建议，闸门接受批准并执行原方案——历史证据与当前资格由同一个活跃状态表示。

**改法**：
- `src/server/db/migrations/040_ai_proposal_withdrawn.sql`：`ai_proposal.withdrawn`（0/1）——撤销是独立事实，不压进闸门 `status`（保留「撤销前走到哪一步」）。
- `src/server/attribution/undo.js:67-75`：撤销 `other_note` 时置 `withdrawn`（任务行、原文、建议、证据全部保留）。
- `src/server/attribution/ai-proposals.js:30-36,43-50`：`withdrawn` 任务不接受新建议、不再批准——如实 409 `task_withdrawn`，不静默成功。
- `src/server/attribution/repository.js:27-36`（投影 `withdrawn`）、`:327-330`（`setProposalWithdrawn`）。
- `src/web/review/EvidencePanel.vue:73`（`withdrawn` 不出批准/驳回动作）、`:105-114`（文案「结论已撤销，建议仅作历史（不可再批准）」）。

**证据**：`tests/integration/b03/491-ai-note-proposal-gate.test.mjs`（F-13 例：撤销后任务行/证据保留、`status` 仍 `proposed` 但 `withdrawn=true`；`POST /api/ai-proposals/<id>/approve` → 409 `task_withdrawn`；归属未写、无 `ai_gate` 证据）。其余两例仍绿。

**同类排查**：`submit` 对 `withdrawn` 任务同样拒绝（同一状态位）；`latestProposal` 仍返回历史行（审计可回读），界面按 `withdrawn` 降级为历史。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`（真实 `httpGet` 用例需要）。

### 2.1 定向用例（红 → 绿）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/unit/b03/1006-error-button-f13.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs tests/unit/b03/196-background-clear-exit-notice.test.mjs tests/unit/b03/191-sidebar-batch-resolve.test.mjs tests/unit/b03/195-click-locate-new.test.mjs tests/integration/b03/492-legacy-note-undo.test.mjs tests/integration/b03/492-note-edit-undo.test.mjs tests/integration/b03/491-ai-note-proposal-gate.test.mjs tests/integration/b03/146-probe-cadence.test.mjs tests/integration/b03/168-late-result-voided.test.mjs tests/unit/account-health/probe-verdict.test.js` | `tests 79 / pass 79 / fail 0` |
| `node --test --test-concurrency=1 "tests/unit/b03/*.test.mjs" "tests/unit/web/*.test.js" "tests/integration/b03/*.test.mjs" "tests/integration/artist-panel/*.test.mjs"` | `tests 474 / pass 474 / fail 0` |
| `node --test --test-concurrency=1 "tests/integration/b03/*.test.mjs" "tests/integration/crawl/*.test.mjs" "tests/integration/crawl/*.test.js" "tests/integration/attribution/*.test.mjs" "tests/integration/account-health/*.test.mjs" "tests/unit/attribution/*.test.js" "tests/unit/notifications/*.test.js" "tests/unit/crawl/*.test.js"` | `tests 371 / pass 371 / fail 0` |

### 2.2 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r3-full-test.log`）：

```
ℹ tests 3224
ℹ pass 3222
ℹ fail 1
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 728364.5776
```

唯一失败：`artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 的 `spawnSync rg ENOENT`——本机未安装 ripgrep（`Get-Command rg` 无输出）。该用例只做源码检索，与本轮改动无调用关系，与 r1/r2 同一环境项。1 skipped 为既有条件跳过项。

首轮全仓（同一命令）曾另报 5 项，均为本轮新规则波及的既有夹具，已按新契约修正并单跑通过：`1048`（为不存在的画师 9 造任务 → 补播种该画师）、`1046`（假 vm 未绑定新增的批次收口方法 → 该用例显式桩掉，批次收口由 191 用例覆盖）、`773`/`789`（模拟 031 旧库未回滚 040 的 `withdrawn` 列 → 补入回滚清单）。

### 2.3 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`。`ArtistPanel.vue` 在加入 F-05 接线后曾达 20115 B，按功能边界把「异常筛选读面装配」拆到 `exception-feed.js#createPanelFeed`（并撤掉已无外部消费者的 `exceptionState` 导出），现为 19627 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.4 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2142
```

### 2.5 归属快照与账目

```
node tools/export-contract.mjs
→ SNAPSHOT modules=518 seq=373/30 missing=2 state=31 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125

node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r3.json --seqs <B03 196 seq>
→ SNAPSHOT modules=518 seq=373/196 missing=132 state=31
```

模块 +1＝新增 `web/artist-panel/open-items-api.js`（626 B，exports `readOpenItems`，零 import，零状态持有者）；状态持有者仍 31（`review-revision` 在册，未新增）。

账目：`fill.json` 与 `G_需求到新实现_验收矩阵.csv` 由同一更新源写入 16 行（1006/196/191/188/192/193/194/190/186/492/491/148/152/156/158/168），独立解析比对 `fill_vs_matrix=16/16`；原件 536 行前六列与工作本逐字一致（`first-six-column mismatches 0`）；`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | F-01 只消费 `crawlRepo.listTasksByStatus/listTaskEvents` 与 `repo.getArtist`；F-05 的 `createPanelFeed` 由组件传入 store 函数，模块不 import store；F-06/F-13 只调 `attributionRepo` 导出函数；F-07 只经 `scheduler/runner` 注入；F-12 只经 `page-identity` 导出 | 新增/改动的跨模块调用全部是导出函数签名与既有事件（`review-changed` 载荷、`onBatchResolved`、`panel` prop）；无深引用内部路径、无读写对方内部字段 |
| **2 · 单一职责** | `exception-feed.js` 只承载「异常名单读取与进出判定」（移走它：`read/observe/dispose/apply` 与批次/清零判定一起失效）；`open-items-api.js` 只承载「开放待办读面」；`batchResolved` 只承载「批次是否全部解决」；`page-identity` 的 `isNormalHomepage` 只承载「保存主页的结构证据」 | 各模块导出面与全部调用方已逐一核对；无「顺手还做」的输出 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；复用一律函数注入（`createPanelFeed`、`setNewBatch`、`batchIds`、`isVoided`、`fetchItems`）与组合根装配 |
| **2 · 状态纪律** | 新增 `openIds`（组件 data，异常集合的观测基线）；`exception-feed` 实例内 `readSeq/disposed` 为局部状态；`ai_proposal.withdrawn` 为持久列 | 无新增模块级可变状态；`contract-snapshot` 状态持有者仍 31，与代码一致；`withdrawn` 是持久事实不是进程状态 |
| **2 · 单文件 ≤20 KB** | `ArtistPanel.vue` 20115 → 19627 B；`exception-feed.js` 5696 B | 按功能边界拆分（异常筛选读面装配独立成函数），未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-01/F-05/F-06/F-07/F-12/F-13 | F-01 行内状态只由任务真实状态投影，左右共用同一 `taskId`；F-05 只有一个读面（`open-items-api`）与一个完成判定（`batchResolved`），`apply` 不再是对外第二入口；F-06 用 039 补齐数据、判定仍只一处；F-07 删掉重复判定而非加旁路；F-12 复用同一结构函数；F-13 用独立持久位而非覆盖 `status` |
| **4 · 不给不存在的东西加判定** | F-01/F-05/F-12/F-13 | 删除不可达的 `retrying` 文案与投影；撤掉 `feed.apply` 与测试专用回退；撤掉无外部消费者的 `exceptionState`/`isLoginFormPage` 导出；`isNormalHomepage` 只服务 G-CAND-155/163 的恢复判定；`withdrawn` 只被撤销、提交、闸门、读面四处真实消费 |
| **5 · 修改空间** | 全部改动 | 同一事实只在一处：「行内状态」＝`TASK_STATES`；「异常集合基线」＝`state.ids`；「批次完成」＝`batchResolved`；「开放待办读面」＝`open-items-api`；「备注可撤销边界」＝`noteVersion`（039 补齐）；「探活作废」＝`applyProbeResult`；「主页结构证据」＝`isNormalHomepage`；「建议当前资格」＝`withdrawn` |

## 4. 未执行事项

未执行 git 提交（按派单要求）。
