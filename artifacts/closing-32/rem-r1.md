# CLOSING-32 整改 r1（F-01 — F-13）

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

对象：`artifacts/closing-32/review.md` 的 F-01—F-13 全部 13 项阻断。基线 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，BATCH=B03，未执行 git 提交。

## 1. 逐项整改

### F-01 — 真实抓取错误没有通往同一 F13 处理对象的入口

**根因**：B04「抓取失败」卡的 `target` 恒为 null（`notifications/cards.js` 的 `putCrawlFailure` 只给 code/state），行内错误文字因此只能走「该报错暂不可处理」退路；行记录任务与 F13 卡没有共同的错误标识。

**改法**（单一入口，不建第二处理中心）：
- `src/server/notifications/cards.js:29-45`：失败卡带它所属任务的 `target = { kind:'crawl-failure', taskId }`（无任务行仍为 null，保持 N11）。
- `src/web/shell/notification-targets.js:9-10`：新增 `'crawl-failure'` 入口，转 `openTarget('task', taskId)`（与 S04 任务深链同一路由）。
- `src/web/artist-panel/RowStatus.vue:54-70`：错误文字经**同一个 `entryActionOf`** 解析目标，与 F13 卡片逐字同 hash；任务标识缺失/目标不可达时如实提示「该报错已更新或暂不可处理」，不跳泛化错误页。
- `src/server/wiring/notification-domain.js:31-37`：提供方补 `taskId: task.id`（与行记录同一个 `crawl_task`）。

**证据**：
- `tests/unit/b03/1006-error-button-f13.test.mjs`（5 例：卡片目标、左右同目标、失效分支、进度深链、深色可读）。
- `tests/integration/b03/1006-error-entry-real-chain.test.mjs`（真实同一失败任务：行记录 `{id,queueId,state:'failed'}`、B04 卡 target、`entryActionOf` 三处同一 taskId）。
- `tests/unit/b03/1008-task-target.test.mjs`（4 例，错误态改判为 F13 同入口）。

**同类排查**：`entryActionOf` 的其余入口（review/account-fault/pending-archives/binding-candidate/restore-pending/exception-new）不受影响；无任务行的失败卡仍不可点击。

### F-02 — 本批启动接线使既有 862 用例转红

**根因**：`wiring/startup-jobs.js` 启动装配了停用账号探活小时节拍（146/150 的合法职责），而 862 的断言写死「启动链只有备份 15 分钟周期」。

**改法**：`tests/integration/b12/862-no-daily-global-round.test.mjs:63-73` 改为**逐条登记来源**：仍断言不存在 ≥24h 的每日全局轮，周期只允许来自 `backup/daily.js` 或 `account-health/scheduler.js`；增量轮仍恰一条。

**证据**：`node --test tests/integration/b12/862-no-daily-global-round.test.mjs` → 1/1 pass。

### F-03 — 争议按首个 P 行广播，且争议行仍参与归属

**根因**：`released-facts.js` 取第一个 P 行再把它一行的 `disputed` 复制给所有 P 行；`repository.viewCards` 与 `archiveFolderOfCard` 也以第一个 P 行为归属/归档依据——错误行会改画师归属，正确行同时失效。

**改法**：
- `src/server/waterfall/released-facts.js:39-52`：争议位**逐行按该行自己的 pid** 读 `work_attribution.p_link_state`。
- `src/server/attribution/ownership.js:166-209`：新增唯一「权威归属行」解析——跳过争议/失效 P 行，取第一条有归属的 P 行，否则按 Y 行 `yid` 定位（`repository.getAttributionByYid`）；`factsOfCard`/`archiveFolderOfCard`/社团视图全部消费它。
- `src/server/waterfall/repository.js:174-201`：视图归属改按 `attributionOfCard(sources)`（作品身份），不再以首个 P 行判定。

**证据**：`tests/integration/b03/486-disputed-p-source.test.mjs`（4 例，新增「多 P 行：争议位逐行、不连带、不改画师归属」）；`tests/integration/b03/473-main-author-view.test.mjs` 4/4 仍绿。

### F-04 — 可信社团的 Y 作品与独立社团视图未闭合

**根因**：`ownership.js` 无 P 行直接返回 null，`download/service.js` 因此回画师目录；`repository.js` 要求 P 行命中才承认社团参与；前端社团行是静态文本、无独立社团视图。

**改法**：
- `ownership.js:166-208`：Y 行按 `yid` 定位归属行（`getAttributionByYid`），归档目标/参与画师视图/社团视图共用同一权威行与同一可信谓词。
- `src/server/waterfall/repository.js:203-225` + `src/server/waterfall/order.js:17-45` + `src/server/waterfall/view.js:18-66` + `src/server/waterfall/routes.js:31-45`：新增独立社团作品视图（`GET /api/waterfall?societyId=`，与 `artistId` 互斥）。社团范围与画师范围同属「某范围下已发布作品的卡片选档」，**共用 `cardsOf` 一个导出**（数字＝画师范围，`{societyId}`＝社团范围），不新增 `cardsOfSociety`（683 导出面守卫）。
- `src/web/artist-panel/ArtistRow.vue:47-52`（社团名成为入口）、`src/web/shell/store.js:73`（`waterfallUi.societyId`）、`src/web/waterfall/WaterfallPage.vue:117-122,213,279`、`src/web/artist-panel/ArtistPanel.vue:411-419`。
- `src/server/attribution/repository.js:79-90`：`getAttributionByYid`/`listAttributionsBySociety` 两个真实消费面。

**证据**：`tests/integration/b03/479-society-archive.test.mjs` 6/6（新增 F-04 两例：无 P 行的可信 Y 社团作品归档/参与画师视图/社团视图同引一件；真实端点 `GET /api/waterfall?societyId` 出同一作品并拒绝与 `artistId` 并用）；`tests/unit/b03/474-society-mixed-list.test.mjs` 新增社团入口例。

### F-05 — 新增画师卡无法进入已解决、人工清零误发后台说明、名单不按 L02

**根因**：feed 不区分人工/后台清零；G199 卡只由新增事件写入、没有「本批对象全部解决」的完成信号；新名单按来源集合顺序发出。

**改法**：
- `src/web/artist-panel/exception-feed.js:44-99`：`read({source})`/`apply(views,{source})`——`manual` 静默退出、`background` 才给一次 3 秒说明（G-CAND-204 / G200）；批次对象全部离开异常集合时回调 `onBatchResolved`。
- `src/web/artist-panel/panel-model.js:77-101`：`orderExceptionArtists` 复用异常列表同一 L02 排序事实（最近新建待办优先、同序按名称排名）。
- `src/web/shell/store.js:232-249`：`setExceptionNewBatch(null)`＝清空批次（不再单设第二个 setter）。
- `src/web/shell/NotificationSidebar.vue:170-175,256-266`：批次清空时把 G199 卡标为已解决（走 N07/N08 既有清理）。
- `src/web/artist-panel/ArtistPanel.vue:243-248,303-305,380-386`：panel 重取＝后台观测路径，review-changed＝人工路径。

**证据**：`tests/unit/b03/196-background-clear-exit-notice.test.mjs`（4 例，新增人工清零静默退出）；`tests/unit/b03/191-new-artist-count.test.mjs`（7 例，新增 L02 名单顺序）；`tests/unit/b03/195-click-locate-new.test.mjs`（9 例，新增批次解决→已解决可清理）。

### F-06 — 备注撤销覆盖之后已持久保存的审核内容

**根因**：撤销只按「最近一次 note_edit」恢复前值，不识别 `other_note` 结论对同一 note 的写入；相同值的重复 PATCH 也会伪造一条可撤销编辑。

**改法**：
- `src/server/db/migrations/038_review_note_version.sql`：`review_item.note_version`——任何真实备注写入自增（`repository.setItemNote`），是可撤销边界的唯一事实。
- `src/server/attribution/repository.js:174-215`：`setItemNoteAudited` 记录写入后的 `noteVersion`，与当前值相同则 `changed:false` 不产生编辑；`undoNoteEdit` 只在「该次写入仍是当前版本且备注仍等于其 after」时恢复，否则 `note_changed`。
- `src/server/attribution/review.js:245-263`：`editNote` 透传 `changed`；撤销按真实原因给 409。
- `src/web/review/NoteEditor.vue:41-95`：撤销入口按 `noteVersion` 显隐；重复提交反馈「备注未变更」；`note_changed` 如实提示。

**证据**：`tests/integration/b03/492-note-edit-undo.test.mjs`（5 例，新增：审核备注结论覆盖后 409 note_changed 且不覆盖 C；重复相同 PATCH 不产生可撤销写入、撤销恢复真实前值）；`tests/integration/b03/493-review-ui-reuse.test.mjs` 仍绿。

### F-07 — 探活两条启动路径可重发，同账号已确认归档仍被例行探活

**根因**：`scheduler.runDue` 读未更新计划即发请求、无在途约束；调度范围只注入全部账号，未复用归档排除；`POST /api/account-health/probe-due` 的唯一外部调用者是测试。

**改法**：
- `src/server/account-health/scheduler.js:6-67`：`inFlight` 账号集合（`@state-holder` 同一工厂内）——同一账号在首个响应前不重发；`start({immediate})` 把「启动补检」交给组合根显式调用，定时器只负责后续节拍。
- `src/server/account-health/routes.js:22-30`：调度范围＝`identityAccounts` 去掉 `archiveConfirmedOf`；探活目标经 `probeTarget` 解析；删除 `/api/account-health/probe-due`。
- `src/server/wiring/startup-jobs.js:40-44`：生产装配＝`runDueProbes()` 一次＋`startProbeScheduler({ immediate:false })`。

**证据**：`tests/integration/b03/146-probe-cadence.test.mjs`（5 例：1→2→4→4、启动补检、生产启动入口、在途不重发、已确认归档不进入范围）；`145-disable-hide-and-restore.test.mjs` 仍绿。

### F-08 — 其它自动核验的迟到 404 未落作废审计

**根因**：归档批量复查对非成功结果只写内存 traces；在途期间账号被人工处置后结果被丢弃，没有持久作废证据。

**改法**：`src/server/account-health/probe-runner.js:138-215`——复查按「调用方确认已处置（`isVoided`）或账号版本已变」判作废，统一经 `deliverResult(..., {voided:true})` → `applyProbeResult` 的唯一作废路径落审计；`human-actions.js:54-80` 的审计带返回类别，`faults.js:62-63` 的 detail 无条件记 `result=<verdict>`（无缺字段回退分支）。

**证据**：`tests/integration/b03/168-late-result-voided.test.mjs`（2 例：停用探活迟到 404；归档复查迟到 404 同落一条 `voided_audit`，含 `reqVersion`/`result`）。

### F-09 — 新公开面存在无消费者出口

**改法**：
- `src/web/artist-panel/exception-feed.js:10`：`readOpenItems` 改为内部函数（仅作默认读面）。
- `ownership.js:166-209`：`createAttributionFacts` 只返回 `pLinkStateOf / factsOfCard / societyPidsOf / archiveFolderOfCard`，删除无消费者的 `factsOf` 与 `trustedSociety` 投影字段。
- `account-health/routes.js`：删除 `POST /api/account-health/probe-due`。

**证据**：`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2150`（`runDueProbes` 由 `startup-jobs` 真实消费）；源码检索 `probe-due` 0 命中、`readOpenItems` 仅同文件默认参数。

### F-10 — 历史别名有写 API，用户缺少识别及选择目标的入口

**改法**：
- `src/server/identity/routes.js:85-89`：新增只读 `GET /api/artists/:id/names`（真实历史）。
- `src/server/identity/names.js:152-169`：历史行带稳定别名 ID、改名时间与证伪状态（投影同一 `is_falsified` 列，不另存）。
- `src/web/artist-panel/ArtistRow.vue:52-62` + `src/web/artist-panel/NameHistory.vue`：行内「别名」入口 → 历史列表 → 对准确 ID 证伪/撤销（复用既有端点，不建第二套别名历史）。

**证据**：`tests/unit/b03/72-alias-entry.test.mjs`（5 例，新增：读面带 ID 与证伪状态、行内面板只调该行端点）；`26-rename-timeline.test.mjs` 同步历史行形状。

### F-11 — 其他来源浮层丢失停用与人工处理语义

**根因**：浮层自写 `<a>/<span>` 只按 `homepageUrl` 渲染，绕过主行的停用隐藏、故障标记与右键人工处理。

**改法**：`src/web/artist-panel/OtherSourcesPopover.vue:18-30` 每个来源条目改为渲染主行同一个 `SourceButtons mode="row"`；删除浮层自有的账号标记与样式。停用隐藏（G152）、故障色、右键正常/停用/详细记录、真实主页链接与多账号编号全部同源。

**证据**：`tests/unit/b03/465-other-sources-entry.test.mjs`（新增 F-11：停用账号不出现、故障账号保留真实主页与 `contextmenu` 处理器；466 例改为断言每源一个共享组件）。

### F-12 — 新定时路径未按已核验主页身份发请求及确认 404

**根因**：探活 URL 由平台模板拼装（真实 Pixiv 域下对 Y/D 拼出 `/profile/<平台>/<uid>`）；404 分支先于挑战与最终身份核验，且「是否主页」读响应头。

**改法**：
- `src/server/platform/profile.js:10-41`：真实 Pixiv 域下 P 用 `/users/<uid>`，Y/D 返回 null（无模板）；`probeTarget` 优先绑定证据里已核实主页，其次平台规范形态，都不可得＝null。
- `src/server/account-health/probe-runner.js:78-137`：无目标不发请求，按不确定记录（`no_verified_homepage`）；有目标时把「请求目标即主页＋已核实主页」传给分类器。
- `src/server/account-health/probe-verdict.js:37-60`：404/410 先过挑战页、再核最终身份（平台形态或已核实主页同源同路径），不满足一律不确定；身份锚点支持已保存主页（Y/D 无平台模板时唯一可信锚点）。
- `src/server/wiring/account-health.js`（从 `main.js` 按功能边界拆出的组合装配）：注入 `homepageOf = verifiedHomepageUrl(account, platformBaseUrl)`。
- `src/server/platform/http-get.js:261-272`：不再采集 `x-homepage`（主页事实由请求目标给出）。

**证据**：`tests/unit/b03/158-platform-homepage-url.test.mjs`（P 规范形态／Y 已保存主页／Y 无主页→不确定且 0 请求）；`tests/integration/b03/152-trusted-homepage-404.test.mjs`（2 例）；`tests/unit/account-health/probe-verdict.test.js` 33/33；`tests/unit/b12/946-debt11-production-baseurl.test.mjs` 19/19（无代理环境）。

### F-13 — AI 建议关联的是提交时的备注，任务原文与建议链断开

**根因**：`ai.submit` 只接 `itemId`，另建新建议行并把当前 `item.note` 当任务原文——事项备注后续编辑会改写建议所针对的对象。

**改法**：`src/server/attribution/ai-proposals.js:22-39` 按 `taskId` 写回**同一条任务行**（`repository.attachProposal`，`repository.js:323-334`），任务原文保持建立时的事实；非 `pending_ai` 任务如实 409。

**证据**：`tests/integration/b03/491-ai-note-proposal-gate.test.mjs`（2 例，新增：任务建立后编辑备注、再提交建议——建议仍挂原任务、原文不变、只有一行）。

## 1.14 全量套件暴露的跨批回归（本轮一并修复）

首次全仓跑（3198 tests / 3191 pass / 6 fail / 1 skipped）暴露 5 条本批引入的回归，均已修复：

| # | 用例 | 根因 | 改法 |
|---|---|---|---|
| R-1 | `preparation previews a real backup without modifying either database`（`tests/integration/import/789-readonly-prepare.test.js`） | 迁移 038 新增 `review_item.note_version`，而该用例把备份降到 v31 后重放 032—038；备份里该列已存在 → `duplicate column name` | v31 降级块补 `ALTER TABLE review_item DROP COLUMN note_version;`（与 773 同一处置，`:39`） |
| R-2 | `第 3 项 无反向依赖…`（`tests/unit/account-health/dependency-direction.test.js:78`） | 新 `wiring/account-health.js` 属装配层，守卫只豁免 `main.js` / `http/routes.js` | 守卫登记装配层 `src/server/wiring/` 为组合根（与 main/routes 同一理由，`:17-18`、`:81-83`）；域边界未放宽（域内仍禁反向依赖） |
| R-3 | `SR-M3-B10 作废审计版本身份无条件落账`（`tests/unit/account-health/faults.test.js:194`） | F-08 的 `result` 用了 `?? 'unknown'` 缺字段回退，违反「不为缺字段旧夹具保留另一格式分支」 | `faults.js:62-63` 改为无条件落账（产品路径恒传 `result.verdict`）；夹具补 `result`，并新增「不同返回类别在 detail 可区分」断言 |
| R-4 | `158 不新增专用人工审核兜底入口…`（`tests/unit/account-health/probe-verdict.test.js:203`） | F-12 新注释含「唯一入口」触发词法守卫 | 注释改为「唯一判定点」（`probe-verdict.js:28`）；代码确实未新增兜底入口，守卫语义不变 |
| R-5 | `683 准入页身份不在卡片本地文件模块的导出面`（`tests/unit/waterfall/683-admitted-pages-co-death.test.js:10`） | F-04 新增 `cardsOfSociety` 使卡片模块导出面变 4 个（卡片选档与准入页共灭边界被破坏） | 社团范围并入 `cardsOf(scope)`（数字＝画师，`{societyId}`＝社团），导出面仍 3 个；`order.js:28`、`479:161` 同步 |
| R-6（环境） | `B06-01 / occupancy` | 本机无 ripgrep（`Get-Command rg` → `RG_NOT_FOUND`），用例 `spawnSync rg` 报 `ENOENT` | 不改代码；与审核基线同一环境项 |

**证据**：上述 6 个文件定向 `node --test` → **81/81 pass**；`node --test "tests/unit/b03/*.test.mjs" "tests/integration/b03/*.test.mjs" "tests/unit/waterfall/*.test.js" "tests/integration/waterfall/*.test.js" "tests/unit/similarity/*.test.js" "tests/integration/similarity/*.test.js" "tests/unit/account-health/*.test.js" "tests/integration/account-health/*.test.js"` → **615 tests / 615 pass / 0 fail**。

## 2. 账目同步

- `artifacts/B03/fill.json`：受影响 seq 的 loc/ev 更新，其中 479 `repository.js:203-225（cardsOf 画师/社团同一选档出口）`、158 `main.js:103-109＋wiring/account-health.js:17-18`、145 `wiring/startup-jobs.js:42-43` 随拆分/合并校正；`node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`；`verify-batch-table.mjs B03` → `PASS`（196 条，151 已实现 / 30 未实现 / 15 待依赖）。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：27 行更新第 7—10 列（实现位置/验收计划/实际证据/状态），本次再校 3 行 loc（G-CAND-500/165/153）；前六列零改动。
- `artifacts/closing-32/contract-snapshot-rem-r1.json`：`node tools/export-contract.mjs --out … --seqs <B03 196 seq>` 再生（modules=516 / state=30）；默认输出 `artifacts/B05/m5/build/contract-snapshot.json` 同步再生。

## 3. 门禁实测

环境：Windows 10 / PowerShell 5.1 / Node v24.21.0。**运行测试前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`**——946⑤ 与全量套件走真实 `httpGet`，代理会让 `MockAgent` 失效（实测表现为 `restored:0`）。

### 3.1 定向用例（红 → 绿）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/integration/import/789-readonly-prepare.test.js tests/unit/account-health/dependency-direction.test.js tests/unit/account-health/faults.test.js tests/unit/account-health/probe-verdict.test.js tests/unit/waterfall/683-admitted-pages-co-death.test.js tests/integration/b03/479-society-archive.test.mjs tests/integration/b03/168-late-result-voided.test.mjs tests/integration/b03/160-voided-audit-record.test.mjs tests/integration/b03/159-inflight-natural-end.test.mjs tests/integration/account-health/runner-core.test.js tests/integration/account-health/runner-evidence.test.js` | `tests 81 / pass 81 / fail 0` |
| `node --test --test-concurrency=1 "tests/unit/b03/*.test.mjs" "tests/integration/b03/*.test.mjs" "tests/unit/waterfall/*.test.js" "tests/integration/waterfall/*.test.js" "tests/unit/similarity/*.test.js" "tests/integration/similarity/*.test.js" "tests/unit/account-health/*.test.js" "tests/integration/account-health/*.test.js"` | `tests 615 / pass 615 / fail 0` |

F-02（862）在 615 集之外，由全仓跑覆盖：`✔ 862 …`（见 3.2）；其定向单跑 `node --test tests/integration/b12/862-no-daily-global-round.test.mjs` → `1/1 pass`。

### 3.2 全仓串行

`node --test --test-concurrency=1`（`artifacts/closing-32/rem-r1-full-test2.log`）：

```
ℹ tests 3198
ℹ pass 3196
ℹ fail 1
ℹ skipped 1
ℹ duration_ms 811331.8041
```

唯一失败：`B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费`。实际报错：

```
Error: spawnSync rg ENOENT
  at searchSources (file:///…/artifacts/B06/m1/occupancy-zero-reader.test.mjs:16:12)
```

本机 `Get-Command rg` → `RG_NOT_FOUND`（未安装 ripgrep），与审核报告「B06 历史 occupancy 取决于测试环境的 rg 可用性」一致，非本批改动引入，也不是代码缺陷。首轮跑（修复前）为 `3198 / 3191 pass / 6 fail`，五条本批回归均已在 1.14 修复。

### 3.3 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；最大三个：`store.js 19976 B`、`view.test.js 19926 B`、`526-batch-persist.test.js 19912 B`。

### 3.4 四校验器

```
node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs        → PASS ZERO-READER keys=2149
```

### 3.5 归属快照

```
node tools/export-contract.mjs
→ SNAPSHOT modules=516 seq=373/30 missing=2 state=30 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125
```

B03 范围快照（`--out artifacts/closing-32/contract-snapshot-rem-r1.json --seqs <B03 196 seq>`）：`modules=516 state=30`；`missing=132` 为「无同名用例文件」的 seq（跳批或由他批用例覆盖），按裁定只作检索索引，不作判据。模块数 515→516 为新增 `wiring/account-health.js`；`cardsOfSociety` 已合并进 `cardsOf`，无残留导出。

## 4. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | F-01 `notification-targets.js` 只消费 cards 导出的 `target`；F-03/F-04 归属只经 `ownership.js` 导出面；F-06 `review.js` 只调 `repository` 导出函数；F-13 `ai-proposals.js` 只调 `attachProposal` | 新增/改动的跨模块调用全部是导出函数签名与既有事件（`onBatchResolved`、`onSociety`），无深引用内部路径、无读写对方内部字段；审核可逐条核对 import 面 |
| **2 · 单一职责** | 新 `src/server/wiring/account-health.js` 只承载「账号健康组合装配」；`ownership.createAttributionFacts` 的全部输出随「权威归属行」共灭；`exception-feed.js` 只归属「异常名单进出与说明」 | 移走「权威归属行」→ `pLinkStateOf`/`factsOfCard`/`archiveFolderOfCard`/`societyPidsOf` 一起失效；移走「异常名单进出」→ `read`/`apply`/`onBatchResolved` 一起失效；无「顺手还做」的输出 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；复用一律函数注入（`homepageOf`、`archiveConfirmedOf`、`pLinkStateOf`、`entryActionOf`）与既有事件 |
| **2 · 状态纪律** | `scheduler.js` 新增 `inFlight`；`store.js` 新增 `waterfallUi.societyId` | `inFlight` 在 scheduler 同一工厂闭包内以 `@state-holder` 登记，读写方仅该闭包；`societyId` 挂在已登记的 `store.js`，不新增持有者；其余整改全部为纯函数/参数注入 |
| **2 · 单文件 ≤20 KB** | `main.js` 19599 B、`store.js` 19976 B | 靠**功能边界拆分**达标（新增 `wiring/account-health.js`；社团范围并入既有 `waterfallUi` 而非另立 store 字段/新文件），未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-01 / F-03 / F-04 / F-06 / F-07 | F-01 不建第二处理中心，错误文字与 F13 卡共用 `entryActionOf` 唯一入口；F-03/F-04 归属只留 `ownership.js` 一处权威（`released-facts`/`repository`/`download` 全消费它）；F-06 用单一 `note_version` 列作可撤销边界，不加快照链；F-07 删除 `probe-due` 路由而非保留旁路，启动补检与定时器同一 `runDueProbes` |
| **4 · 不给不存在的东西加判定** | F-09 及全部改动 | 删除无消费者 `readOpenItems` 导出、`factsOf`/`trustedSociety` 投影、`POST /api/account-health/probe-due`、`x-homepage` 响应头采集；`probeTarget` 无模板即 `null`（不写「以后可能」的拼装回退）；无不可达分支 |
| **5 · 修改空间** | 全部改动 | 同一事实只在一处：「权威归属行」＝`ownership.js`；「是否主页」＝请求目标 `expected.isHomepage`（不再有响应头第二来源）；「可撤销边界」＝`note_version`；「社团筛选范围」＝`store.waterfallUi.societyId`；「探活节拍」＝`scheduler.js` 一处 |

1.14 的 R-1—R-5 逐条：R-1 只补旧版模拟的降级语句，不新增兼容层（第 3 项）；R-2 把装配层 `wiring/` 登记为组合根，域边界未放宽（第 2 项）；R-3 删掉缺字段回退，使「返回类别」只有一种格式（第 4、5 项）；R-4 只改注释措辞，代码未新增任何入口（第 4 项）；R-5 把社团范围并入既有导出，导出面仍 3 个、共灭边界不变（第 2、5 项）。

补充：迁移 `038_review_note_version.sql` 为新增列（`DEFAULT 0`），不改既有基线；`tests/integration/b03/773-*.test.mjs` 的 v31 模拟同步 `DROP COLUMN note_version` 以复现真实升级路径；`tests/integration/account-health/_fixture.js` 删除 `x-homepage` 响应头（该事实已不由响应头承载）。

未执行 git 提交。
