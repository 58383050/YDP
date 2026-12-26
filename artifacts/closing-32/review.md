# CLOSING-32 独立审核 r1

## 候选与范围

基线为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。候选为审核时的工作树，含未跟踪的本批源码与用例。范围为执行报告列出的 68 条 B03 Grill 项、对应账目与源码、直接消费方、CodeRabbit 意见及全仓门禁。tracked 与未跟踪未忽略的 `src/`、`tests/` 加三个账目共 1775 个文件，逐文件 SHA-256 加路径的清单指纹为 `9ff435526a699bc2d6d1853042af8ca591a9399ae7c9bad395c650ef995f900c`。

## 阻断项

### F-01 — 真实抓取错误没有通往同一 F13 处理对象的入口（需求义务缺失，seq 1006，影响 172、1008）

G-CAND-128 要求错误文字复用右侧同报错的标识、对象、路由与动作，失效分支只适用于具体目标无法使用时。G-CAND-130 也明确重申全量重扫失败及重试失败走同一 F13 处理区。现行链路从 `src/server/crawl/artist-panel-read.js:44` 产出任务 ID，`src/web/artist-panel/RowStatus.vue:54` 点击任意 `failed` 或 `retry_failed` 都将目标设为 null，`src/server/notifications/cards.js:29` 聚合的 B04 报错同样没有目标。实际入口始终停在“该报错暂不可处理”。

`node --test tests/unit/b03/1006-error-button-f13.test.mjs` 的前两例直接断言真实 B04 卡 `target === null` 及两种错误态停留原 hash（用例 :39、:46）。这组绿测可复现入口缺段。执行分报告 `exec-ui-rows.md:56` 也已记录同一缺段，汇总报告与矩阵改判没有新增正向链路。闭合需要以真实同一报错对象跑通左右入口，并保留失效场景单独断言。

### F-02 — 本批启动接线使既有 862 用例转红（门禁回归）

`node --test tests/integration/b12/862-no-daily-global-round.test.mjs` 在候选为 0 pass / 1 fail，在干净 HEAD 的串行定向集内通过。执行席自己的 `head-b12-repro.log:27` 也记录 862 为通过。候选从 `main.js:428` 经 `wiring/startup-jobs.js:41` 调用 `account-health/scheduler.js:39–42` 安装一小时周期，测试 :64 的“启动链仅保留备份的 15 分钟周期”因此由 true 变为 false。测试 :63 的每日全局轮保护仍通过。保留合法探活职责与单次启动增量轮的行为证据，并使门禁对不同周期作出符合原件的判定。

### F-03 — 争议按首个 P 行广播，且争议行仍参与归属（跨层契约断裂，seq 473、479、486）

`src/server/waterfall/released-facts.js:39–50` 读取第一个 P PID，再将其状态复制给所有 P 行。仓库明确允许一个作品有多个同平台行（`display-source.js:17`），`repository.js:183–192` 和下载用的 `attribution/ownership.js:178–182` 也继续以第一个 P 行判断归属。

独立用 `createWaterfallEnv` 建立真实发布 Y-1 与两行 P 9001、9002。经 `applyOwnerDecision` 单独标 9002 争议，`cardsOf` 得 `[["Y-1",false],["9001",false],["9002",false]]`。改为 9001 争议、9002 已确认并保留 9001 的候选主作者后，得到 `[["Y-1",false],["9001",true],["9002",true]]`，原画师与候选画师视图卡数为 0、1。错误行仍改变画师归属，正确的独立 P 行同时失效。按 PID 行身份贯通展示、归属、文件目标及其他消费方，覆盖正确/争议混合的实测。

### F-04 — 可信社团的 Y 作品与独立社团视图未闭合（需求义务缺失，seq 479）

G-CAND-500 明定以可信 Y 标签为例，可信社团作品在参与画师和独立社团视图引用同一作品，原图只进社团目录。实际 `ownership.js:178–182` 无 P 行直接返回 null，`download/service.js:33–38` 转入画师目录。瀑布流 `repository.js:174–195` 同样要求 P 行命中才承认社团参与。独立用 `createWaterfallEnv` 建真实 YID 9123、归属行的 `setYid: 9123`、合法社团及参与画师。权威 `resolveArchiveTarget(2004)` 返回 `OnlySociety`，卡片 `archiveFolderOfCard` 返回 null，参与画师卡数为 0。现有 479 正例额外种下 P 行，绕开了这段。在 `ArtistRow.vue:29–44` 社团名是静态文本，`waterfall/routes.js:31–37` 只有画师选择键，现行路径也没有独立社团作品视图。

### F-05 — 新增画师卡无法进入已解决，人工清零误发后台说明（需求义务缺失，seq 188、191、195、196）

G-CAND-196/203 与 D017 要求普通区卡沿用完成/清理规则，G-CAND-204 限定另一个三秒说明由后台真实清零触发。生产路径中 `exception-feed.js:68–74` 只上报非空新增，`NotificationSidebar.vue:240–247` 只写活跃卡，:281–284 的服务器通知快照又排除 G199。用真实 `createExceptionFeed`、`exceptionNewCard`、`applyCards` 依序送入 [3]、[3,4]、[3]、[] 的开放项。在最后一项已经解决时，卡仍是 `solved=false`，`clearSolved(model,'all')` 后仍有 1 张卡。191 的清理用例手工设置 solved，生产没有对应状态转换。

人工审核 `attribution/review.js:152–155` 成功后发 review-changed，`stream-wiring.js:22` 及 `ArtistPanel.vue:299` 只触发同一开放项重读。返回 [] 时 feed 一律调用 `leave(true)`，`ArtistPanel.vue:378–382` 显示“待确认事项已全部解决”。当前事件链无法按 G-CAND-204 区分人工成功清零与后台清零。196 用例只有裸空响应和失败/迟到，没有经人工处置入口的区别断言。

G-CAND-203 也要求本批名单遵从当前 L02 顺序。`exception-feed.js:65–70` 按原画师集合迭代出 ID，`NotificationSidebar.vue:136–140,343–345` 原序呈现。依次传入两个新增画师，原列表为 [3,4]、待办新建序为 {3:10,4:11}，feed 实测发出 [3,4]。左侧按 L02 应先列 4。真实名单应从同一排序事实导出。

### F-06 — 备注撤销覆盖之后已持久保存的审核内容（真实数据回退，seq 485、492、493）

`src/server/attribution/repository.js:167–195` 仅按最近 `note_edit` 和撤销标记恢复前值，未识别 `review.js:120–142` 的“其他，见备注”已写入同一 note。使用真实临时库和 HTTP 夹具，PATCH 保存 A、再保存 B，提交 `other_note` 带 C，随后 POST `note-undo`。两次操作都返回 200，事项备注被改为 A，而新 AI 任务原文仍为 C。另复送相同 PATCH D 两次，撤销返回 200 且备注仍为 D。两个例子分别落在 G-CAND-513 明示的过期/已变更反馈与重复提交边界。用同一权威版本界定可撤销写入，并使界面反馈对应真实状态。

### F-07 — 探活的两条启动路径可重发，同账号已确认归档仍被例行探活（重复调度与范围回归，seq 145、146、150、151、153）

`src/server/account-health/routes.js:93–97` 新增 POST `/api/account-health/probe-due`，全 `src/` 的唯一调用链是路由自身，生产自动入口已经由 `startup-jobs.js:41` 装配。`scheduler.js:13–25,39–42` 读取未更新的计划后立即发送，缺少同账号在途约束。独立注入未完成的 runner 后调用生产 `start()` 与同一 `runDue()`，同一停用账号在首个响应前记录 2 次请求。这与一次补检及合法并发保护冲突。

生产 `main.js:109–110` 注入全部账号和已确认归档查询，`routes.js:28–63` 既有复查用后者排除归档，但同文件 :20 的新调度只注入全部账号。用真实临时库停用一个账号再按身份域确认归档，旧 `reviewArchivedAccounts()` 返回 `{"checked":0,"restored":0}`，同钟点新 `runDueProbes()` 返回 1 条 trace 并送出 1 次主页请求。将测试触发与应用生产入口对齐，复用既有账号范围约束及单次请求义务。

### F-08 — 其它自动核验的迟到 404 未落作废审计（需求义务缺失，seq 168）

G-CAND-176 明确包含旧停用探活以外的其它自动账号可用性检查。`account-health/probe-runner.js:130–156` 的归档批量复查读版本，但不成功的观察只写本次内存 traces，生产 `routes.js:57–65` 也丢弃 traces。用真实临时库发起自动 `reviewArchivedAccounts()`、挂起主页响应，通过真实账号入口成功人工标正常，再放行 404，得到 `{"checked":1,"restored":0}`，持久故障事件类型为 `[]`。168 的绿测只调 `runDueProbes()`，验证的是旧停用探活。两条生产检查应覆盖旧请求身份、返回类别和持久作废的公共约束。

### F-09 — 新公开面存在无消费者出口（结构违规，最高要求第 4 项）

`rg -n 'readOpenItems|trustedSociety|createAttributionFacts|probe-due' src tests` 可回查。新增 `exception-feed.js:9` 的 `readOpenItems` 只有同文件 :32 的默认参数引用，导出零消费方。新增 `ownership.js:166–171` 的 `factsOf` 返回 `pid` 和 `trustedSociety`，真实消费方 `released-facts.js:41` 只读 `pLinkState`，`repository.js:185–192` 只读 `participants` 与 `mainArtistId`，社团真值由独立读法提供。新 URL 的唯一外部请求者是 `146-probe-cadence.test.mjs:112`，生产使用已装配的自动入口（见 F-07）。收窄公开面，以真实消费者验证。

### F-10 — 历史别名有写 API，用户缺少识别及选择目标的入口（需求义务缺失，seq 72）

`src/server/identity/routes.js:88–108` 的证伪与恢复需要调用者事先知道 `nameId`，名称历史也仅在写完后返回。正常左侧列表的 `artist-panel/query.js:52,81–82` 只下发显示名称，`ArtistRow.vue` 只用作悬停提示。全 `src/web` 没有这两条路由的调用或能呈现该别名状态的入口。`72-alias-entry.test.mjs:19–25` 从夹具取得真实行 ID 后直接调用接口，证明具体写操作和归属保护，用户尚无法先核对相应历史事实，再人工证伪或恢复。闭合需要用实际管理入口选择稳定别名身份并覆盖原文的撤销动作。

### F-11 — 其他来源浮层丢失停用与人工处理语义（跨层契约断裂，seq 465、466、500）

`artist-panel/query.js:61–71,85–88` 给已接入来源浮层下发账号状态与故障，`src/web/artist-panel/OtherSourcesPopover.vue:22–36` 只按 `homepageUrl` 渲染链接，忽略停用与故障处理面。用现有 `loadB03Sfc` 和 `renderB03Sfc` 注入同一已验收来源下的一个有真实主页的停用账号、一个有真实主页的故障账号，可见两条 `a` 都有可点击 URL，`target=null` 且 `contextmenu=false`。主行 `SourceButtons.vue:16–28,152–154` 已执行停用隐藏与既有右键处理。G-CAND-486/487/521 明确要求浮层同样服从该语义，并保持多账号各自独立。现有用例只在健康账号上验证分组与入口。

### F-12 — 新定时路径未按已核验主页身份发请求及确认 404（需求义务失真，seq 145、146、148、152、155、158）

`src/server/config.js:34` 默认平台地址为 Pixiv。候选 `main.js:107,109` 将它与所有来源账号一起注入，`probe-runner.js:83–85` 调 `platform/profile.js:10–16`，对 Y/D 拼出本用于夹具的 `/profile/<平台>/<uid>`。使用真实账号停用与调度链，并注入请求记录器，Y 账号到点实际收到目标 `https://www.pixiv.net/profile/Y/verified-y-id`。该目标不是已保存的 Y 主页。158 的用例只覆盖注入测试域名的通用模板。

`probe-verdict.js:19–22` 的 404/410 分支先于最终 UID 和挑战核验，`http-get.js:265` 的 `isHomepage` 直接来自响应头。以原账号 P/123、同域最终页 P/999、404 及 `isHomepage=true` 调真实分类器，返回 `{ verdict: 'still_not_recovered', reason: 'trusted_404_410' }`，即使同时有 challenge 仍如此。这会在 `probe-runner.js:61–63` 推进正式计划并记录可信故障。原件要求先核定同一真实账号目标与可信响应，身份或目标无法确认时保留在不确定链。

### F-13 — AI 建议关联的是提交时的备注，任务原文与建议链断开（跨层契约断裂，seq 491）

G-CAND-512 要求同一审计链保留具体任务原文、建议、引用证据及人工确认结果。`attribution/review.js:127–140` 建任务并留原文。`attribution/ai-proposals.js:20–39` 提交建议时只接 `itemId`，另建新建议行且把当前 `item.note` 当任务原文。独立真实 HTTP 实测，提交“其他，见备注”建立 Task A，再 PATCH 将备注改为 Updated note B，随后提交对 A 的建议。服务返回 200，原任务 1 保持 `pending_ai`，新建议 2 是 `proposed` 且原文为 B。现有 491 用例中期间未编辑备注，断言未捕获。审核链需要按具体任务标识保存建议及其原文，避免一个事项的后续编辑改写建议所针对的对象。

## 全仓门禁与 HEAD 对照

Node v24.21.0。串行定向运行 B03 两套用例、web、通知域、归属方向、平台负向守卫及历史占用用例，得到 477 tests / 477 pass / 0 fail / 0 skipped。代码后缀体积门禁 `CODE_COUNT=0`，最大 `src/server/main.js` 为 19929 B。四支校验器末行分别是 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`、`PASS ZERO-READER keys=2143`。B03 表统计为 151 已实现 / 30 未实现 / 15 待依赖。

将候选矩阵 68 行的 70 个实际证据路径作为参数运行 `node --test --test-concurrency=1 --test-reporter=tap`，独立得到 239 tests / 239 pass / 0 fail / 0 skipped。3、144、172、173、478、499 引用的跨批/跨域证据也随这次执行运行。另取通知提供者与既有账号故障断言，串行得到 82 tests / 82 pass / 0 fail。离线需求包校验返回 `PASS_PACKAGE_CHECKS_ONLY`（102 文件，G 536，zip 比对 true），派单检查返回 `OK ...dispatch-review.md (11 lines)`。

### 执行席所列 30 条失败

干净复现使用现成独立工作树 `D:/tmp/r275-head`，`git rev-parse HEAD` 为同一 SHA，`git status --porcelain` 无内容。将 `full-test-final.log` 中 30 条失败的 14 个不同测试文件（按实际 `test at` 路径去重）作为参数分批核对，串行基线定向命令 `node --test --test-reporter=tap --test-concurrency=1 <失败所在文件>` 得 71 tests / 43 pass / 28 fail。结果按用例名对照如下。

| 执行席失败组 | 已验证归因 |
|---|---|
| 831（11）、835（8）、835/946⑤（1）、946⑤（1） | 同名 21 条均在干净基线复现。 |
| 1066（6）及 R2 缓冲取件（1） | 同名七条均在干净基线复现。其中五条 1066 实际路径为 `tests/unit/download/1066-stream-no-content-length.test.js` 和 `1066-streaming-transfer.test.js`，各自收到 `download_http_404` 或断言报告实际 404。证据明确指向失败响应。 |
| B06 历史 occupancy（1） | 正常 PATH 的候选和基线定向均通过。独立将干净基线的子进程 PATH 限为 Node 目录时，复现执行席同一 `spawnSync rg ENOENT`。此条取决于测试环境的 rg 可用性。 |
| 862（1） | 干净基线通过，候选稳定失败，见 F-02。执行席自己的基线日志也为通过。 |

因此“30 条全是干净 HEAD 的既有失败”不成立。28 条在正常基线定向集内重现，1 条在与原错误一致的 PATH 条件下重现，1 条属于本批接线导致的新红。

### 独立全仓门禁实况

候选执行了请求的 `node --test --test-concurrency=1`，另以 TAP 输出在候选和干净基线分别复跑。两处不排除用例的串行执行均在 JXL 桌面入口的 npm 恢复模式用例后无终态汇总。将该文件单挑并加 `--test-timeout=8000 --test-name-pattern='80 npm start'` 可观察到 `80-desktop-entry-jxl.test.mjs:92` 的 `failureType: hookFailed` 和 `error: failed running after hook`。其 :114–123 清理等待子进程退出。排除这条时，同文件的两个正常桌面入口用例为 2/2 通过。基线独立工作树没有候选已存在的 `dist/web`，其浏览器和首页类结果不能当作差异回归。

另用 `node --test --test-concurrency=1 --test-reporter=tap --test-skip-pattern='80 npm start'` 执行仅排除该未退出测试的串行复跑。实际输出为 **3178 tests / 3148 pass / 29 fail / 0 cancelled / 1 skipped**，耗时 860777.5369 ms，Node 退出码 1。按用例名比较，29 条全部在执行席所列 30 条内，本轮唯一未重现的是默认 PATH 下的历史 occupancy 用例。862 在本轮继续转红。未排除用例的原命令缺终态汇总，补跑仍明确给出门禁失败。

## 归属、结构与 CodeRabbit 意见

按本轮实际 68 个 seq 运行 `node tools/export-contract.mjs --out artifacts/closing-32/review.md --seqs <68 个逗号分隔的 seq>`，实得 `SNAPSHOT modules=514 seq=373/68 missing=6 state=30`，快照 SHA-256 为 `3aba0b46e3232b71b6f512b5273d0a2f83230beef0c2cd523a6b7dd3c712f196`。提取后将同一授权路径写回本报告。缺同编号文件前缀的 seq 为 3、144、172、173、478、499，逐条核其交叉证据覆盖范围。

### 两条归属投影工厂边

快照与源码均指向 `src/server/waterfall/domain.js:20` 和 `src/server/download/domain.js:20` 导入同一 `createAttributionFacts`。前者只调用 `factsOf` 与 `societyPidsOf`，后者只调用 `archiveFolderOfCard`。工厂访问已注入的两套仓储导出方法，两个消费域均未调用归属写函数或读写内部字段，服务端无环用例通过。方向与只读调用事实成立，业务投影的错误另见 F-03、F-04。守卫 :73–84 登记的是两个文件路径，双向及具体调用核对来自本次源码复核。:57–69 的 CORE 循环被同文件的全域检查覆盖，重复的四域表示应随守卫整理。

### 五项要求复核

1. **功能完整**。68 行账目同步且均有可执行文件锚点。F-01、F-03 至 F-08、F-10 至 F-13 给出真实义务反例。F-02 为本批全仓回归。
2. **模块化**。新增 `ExceptionFeed` 的读序、失效与集合变化随读面一起失效，`exceptionNewCard` 仅随新增画师卡失效，`NoteEditor` 仅随审核备注写入与呈现失效，`createProbeScheduler` 仅随停用探活排程失效。未发现新增继承。调度器的计时器是工厂内的单一持有者并已标 `@state-holder`，会话计数放于已有豁免的 `store.js`，其写入来自两个侧栏调用。归属接口边经独立核对。业务所有权判定与 UI 消费状态仍有 F-03 和 F-11 所列缺口。
3. **禁止补丁套补丁**。通知模型现有未读合并和分区从权威模块消费。已确认账号排除与在途作废在两条探活路径表现分叉（F-07/F-08）。新增备注撤销也没有覆盖另一条合法备注写入的版本变化（F-06）。
4. **禁止给不存在的东西加判定、校验**。生产调用图的闲置导出、闲置投影字段与仅供测试的探活 URL 见 F-09。
5. **留下修改空间**。归属按作品身份解析的一处判断仍未贯通（F-03/F-04）。提醒的展示共用了模型，完成输入仍缺失（F-05）。备注和用户审查结论对同一存储值的变更没有统一可撤销边界（F-06）。

### CodeRabbit PR #1 复核

报告对象是已提交的 `3ce67c2`，此次候选包含未提交改动。以下核对均回到当前源码，按与本批范围的关系处理。

| 意见 | 当前证据与分诊 |
|---|---|
| 封面排程先登记 view、后检查 variant，两处评论同根因 | **成立，基线遗留。** 直调 `cover/routes.js:72–88`，无效 variant 返回 400，紧接同 view 的合法 thumb 请求进入 scheduler 时 `rest=[]`，此前已调用过一次展开器。候选改的是 `cover/fetcher.js` 的来源资格，路由在基线已如此。 |
| thumbSample 切换、同视图其它变体的重排程 | **有源码依据，基线遗留。** `WaterfallMasonry.vue:121–132` 未观察该属性，`cover-api.js:28–43` 的调度出口本身可以承载 variant。当前派单的变更面为争议取图来源，相关 UI 调度行为保持基线。 |
| JXL 测试依赖 PATH、现成前端产物和硬编码 Windows 目录 | **测试环境问题，基线遗留。** `80-desktop-entry-jxl.test.mjs:71–86,98–105` 的正常入口请求首页需要可构建静态页，恢复用例替换 PATH。 `80-static-jxl-chain.test.js:161–164` 的固定 cwd 存在。基线工作树与候选的静态产物可用性不同，单独在全仓对照中记录。 |
| JXL 单次打开统计及适配分支固定 | **覆盖限制，基线遗留。** `80-file-entry-single-pass.test.mjs:18–30,88–101` 只拦同步 open 和 read，JXL 断言依赖实际走整读适配分支。此意见说明夹具边界。 |
| JXL 测试共享服务器数组 | **状态纪律问题，基线遗留。** `80-static-jxl-chain.test.js:29–31,75,80,136` 共享数组由多用例 push，afterEach splice，当前没有登记。 |
| JXL 启动拒绝发生在恢复、迁移之后 | **运行顺序成立，基线遗留。** `main.js:57–66` 先调用数据库引导再查解码器，`db-bootstrap.js` 执行待应用恢复与迁移。此次在 main 的改动是装配健康探活及归属读面。 |
| JXL 整读与解码资源上界、恢复清单同步读取、缓存身份 | **观察。** 确认同步文件路径以及 `cover/cache.js:106–107` 的 size/mtime 组成。可达资源耗尽或单人场景中真实内容被同 size/mtime 误用缺当轮复现。 |
| 派单工具执行权限与 UTF-8 | **既有工具/交接项。** `HANDOFF.md` 的审核示例存在未指定 UTF-8 的读取。CodeRabbit 所列执行需开发者显式启动，本轮审核未调用该执行工具。 |
| B05 深色状态比较、B10 源片段扫描范围 | **测试强度观察，基线遗留。** `461-source-button-states.test.mjs:30` 单一背景色对比不足以替代整组件深色渲染，`533-extension-tabs.test.mjs:36` 为源码切片测试。144 另外核实实际账号操作、布局消费及真实健康字段。 |

## 68 条逐行核对

从缺口报告 §4.1、`BATCH_PLAN.csv`、原件和候选矩阵独立按规则 ID 与 seq 关联。原件 536 行，工作副本 555 行（含 19 后发行）。原件与工作副本前六列零差异。对比 HEAD，恰有 68 行变动，均从未实现改为已实现，变动限第 7–10 列。68 行在 `rows-update.json`、`fill.json`、矩阵及 B03 表的结构校验一致。68 行引用 70 个不同测试文件，路径均存在。账目字节 SHA-256 分别为 `fill 11f001ddf506b81ac6bdb5cbfbf45e6fbf8dc2732f941c89252a57d76f710f84`、`table 18db73b59c2c5ab6114e36f7f0ff44075258f68ba39d115ad5601df387c3bbfd`、`matrix c5cc111e321d84eaa6ae1d0b02e8e5db28676cdd25f56ae7157f842f22371620`。

比对 `artifacts/B03` 时还发现 90 张已跟踪截图发生字节变化，另有 112 张未跟踪截图。按 `PLAYBOOK.md` §13，e2e 自动截图与候选代码分开。表中取证以试验输出和已复核的生产路径为准，这些既有截图变动未用于改判。

红态实录确认账号健康 24/23 fail（缺调度入口或新模块）、旧侧栏 47/23 fail（含夹具注入错误）、归属 16/12 fail，最终新通知 7/3 fail（188 集合差上报未接、191/195 缺卡模块）。1007 的暗色值、507 聚焦/长按、1008 无合法任务 ID 反馈、72 缺 API 以及 26 的时间线缺段均有独立红态锚点。1006 本来即绿，169、470 的当前行为以既有实现的可执行证据核查。执行席的 473/479/486 属汇总前已落地代码，未交这三项单独的红态实录。前序日志的模块缺失、夹具红态、或已存在用例通过，仅支持其实际观察到的分支。


原件行号均来自 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。表中“通过所测”限定在已执行证据列所列义务。“取证不足”记录当前证据与原文之间仍需验证的义务。

| seq | 权威规则及行号 | 可执行证据 | 审核结论 | 核对结果 |
| ---: | --- | --- | --- | --- | --- |
| 3 | G-CAND-03:21 | `461-verified-home-link.test.mjs:14`、 `461-source-button-states.test.mjs:19` | 通过（交叉证据） | 已核实主页才从侧栏账号出 href。Y/D 缺证据、错账号及作品回链均有反例。实现见 `identity/account-homepage.js` 与 `SourceButtons.vue:23`。 |
| 10 | G-CAND-14:105 | `10-homepage-locate.test.mjs`、独立真实 POST | 通过（补实测） | 原测试验证主页辅助函数。经 `identity/identify.js:52–57` 实测多链接数组返回 400 single_input_only，随后核验单 UID 返回 200，临时库新增 1 条画师且只查询这 1 个 UID。歧义确认入口由 `SearchCandidates.vue:106` 走单条候选路由。 |
| 26 | G-CAND-31:201 | `26-rename-timeline.test.mjs` | 通过 | 同一 `identity/names.js:74–83,152–164` 改名审计留时刻、旧名，悬停由 `hoverNames` 仅展示别名。 |
| 72 | G-CAND-78:477 | `72-alias-entry.test.mjs` | 阻断 F-10 | 证伪、恢复及跨画师隔离 API 有实测。人工核对和选择入口缺失。 |
| 144 | G-CAND-151:954 | `461-source-button-states.test.mjs:19`、 `actions.test.js:9` | 通过（交叉证据） | 沿真实账号 `health.faults` 逐按钮着色，左键已核实主页，右键正常/停用，真实动作只改同账号。另有 184 的渲染和真实故障明细复核。 |
| 145 | G-CAND-152:960 | `145-disable-hide-and-restore.test.mjs:24` | 阻断 F-07/F-12 | 隐藏、阶段触发和恢复只关相应历史有可执行证据。新调度会纳入已确认归档账号，且默认配置对 Y/D 生成伪主页目标。 |
| 146 | G-CAND-153:966 | `146-probe-cadence.test.mjs:38` | 阻断 F-02/F-07/F-12 | 停用 1/2/4/4 月推进通过。不可信主页目标、同账号并发重复请求和 862 回归均可复现。 |
| 148 | G-CAND-155:983 | `148-same-saved-homepage.test.mjs:20` | 阻断 F-12 | 已有成功路径校验同平台同身份。新排程仍为 Y/D 拼装 Pixiv 测试目标，未按已保存主页发出请求。 |
| 149 | G-CAND-156:989 | `149-uncertain-keeps-stage.test.mjs:19` | 通过 | 403 保持停用与档位，观察入计划，后续 7 天复检，未创建故障。 |
| 150 | G-CAND-157:995 | `150-offline-single-catchup.test.mjs:20` | 阻断 F-07 | 停用 100 天的串行多节点用例通过。同一账号在首个结果前仍可重复补检。 |
| 151 | G-CAND-158:1001 | `151-retry-after-weekly.test.mjs:23` | 阻断 F-07 | 7 天与更长 Retry-After 的时间值通过，并发保护缺口仍可发出重复请求。 |
| 152 | G-CAND-159:1007 | `152-trusted-homepage-404.test.mjs:20` | 阻断 F-12 | 夹具正反例通过。同域错账号及挑战 404 仍可被判可信，导致正式档位推进及故障记录。 |
| 153 | G-CAND-160:1013 | `153-catchup-stage-by-total.test.mjs:20` | 阻断 F-07 | 240 天补检改为下一次 120 天的用例成立，一次补检的范围和并发缺口同 F-07。 |
| 155 | G-CAND-162:1025 | `155-same-domain-redirect.test.mjs:23` | 阻断 F-12 | 合法同域及跨域分类的正例通过，同域错主体的 404 误确认为真实故障。 |
| 156 | G-CAND-163:1031 | `156-final-url-identity.test.mjs:20` | 通过 | 最终 URL 的账号归属及正常主页结构双重约束可执行。 |
| 157 | G-CAND-164:1037 | `157-requires-login-no-session.test.mjs:19` | 通过 | 无合法会话的登录页 200 不触发恢复；沿已有会话门，无自动登录新路径。 |
| 158 | G-CAND-165:1043 | `158-platform-homepage-url.test.mjs:32` | 阻断 F-12 | 夹具展示分别构造 URL，生产默认配置对 Y/D 复用了 Pixiv 域下的测试模板。 |
| 159 | G-CAND-166:1049 | `159-inflight-natural-end.test.mjs:59` | 通过 | 旧队列停用计划不再到点发起，在途完整返回但旧版本作废。 |
| 160 | G-CAND-167:1055 | `160-voided-audit-record.test.mjs:41` | 通过 | 同一账号旧 404 在结果链只留下带账号、请求时间的作废审计。 |
| 163 | G-CAND-170:1073 | `163-reopen-after-resolve.test.mjs:24` | 通过 | 曾解决故障可随不同的新可信观察重新打开，历史保持。 |
| 164 | G-CAND-172:1079 | `164-new-disable-wins.test.mjs:41` | 通过 | 新的人工停用更新版本及计划，迟到成功不能恢复按钮。 |
| 165 | G-CAND-173:1085 | `165-success-restores-button.test.mjs:20` | 通过 | 恢复同一账号，仅关闭本次故障，保留其它归属/来源待核。用例观测真实故障库与回执。 |
| 166 | G-CAND-174:1091 | `166-merge-single-todo.test.mjs:20` | 通过 | 同故障按共享主待办 ID 去重，第二次可信观察单独入时间线。 |
| 167 | G-CAND-175:1097 | `167-cooldown-gate.test.mjs:21` | 通过 | 人工正常后同账号滚动 24 小时保护，等期满才恢复检查资格。 |
| 168 | G-CAND-176:1103 | `168-late-result-voided.test.mjs:41` | 阻断 F-08 | 停用探活迟到 404 已审计。归档自动核验的迟到非成功结果没有持久证据。 |
| 169 | G-CAND-177:1109 | `169-cooldown-system-time.test.mjs:22` | 通过 | 真实持久确认时刻按当前系统时钟计算 24 小时，边界和跳时可运行。 |
| 171 | G-CAND-179:1121 | `171-cooldown-all-checks.test.mjs:21` | 通过所测门控 | 归档复查与普通探活共读 `autoCheckPaused`，用例对同账号和另一账号分别断言。其它迟到结果的独立缺段见 168。 |
| 172 | G-CAND-180:1127 | `faults.test.js:151`、 `faults.test.js:156`、 `actions.test.js:90`、 `1103-account-fault-evidence.test.js` | 部分，阻断 F-01 | 账号故障卡和行内共享 issue 的现有交叉证据通过。真实抓取失败依赖同 F13 错误入口这一义务未通。 |
| 173 | G-CAND-181:1133 | `probe-verdict.test.js:216`、 `probe-verdict.test.js:225`、 `runner-core.test.js:150` | 通过（交叉证据） | 暂态、网络错误及未核验信号不作账号故障升阶。可信后才进故障仓与通知模型。 |
| 184 | G-CAND-192:1199 | `184-account-fault-tooltip.test.mjs` | 通过 | 真实账号故障摘要三行、右键同 issue、F13 真实读面和失效 404 已贯通。 |
| 186 | G-CAND-194:1211 | `186-exception-next-target.test.mjs` | 通过 | 侧栏 `exceptionOrder` watcher 消费当前查看画师退出真实集合，按原合法集合定位。 |
| 187 | G-CAND-195:1217 | `187-exception-count-error.test.mjs` | 通过 | 普通入口无计数，筛选后按不同画师计，读取失败区别于真实 0。 |
| 188 | G-CAND-196:1223 | `188-exception-insert-notice.test.mjs` | 阻断 F-05 | 成功响应实时入列、L02 排序和右侧普通区出卡有证据。通知完成和清理缺真实接线。 |
| 190 | G-CAND-198:1235 | `190-left-right-independent.test.mjs` | 通过 | 左侧用自身排序，不写右侧当前处理对象；右侧加载/定位仍由 F13 工作台操作。 |
| 191 | G-CAND-199:1241 | `191-new-artist-count.test.mjs` | 阻断 F-05 | 差集、去重和 404 历史不计通过。卡片完成及清理测试依赖人工改 solved。 |
| 192 | G-CAND-200:1247 | `192-auto-exit-on-empty.test.mjs` | 通过所测退出 | 读失败及迟到不冒充空集，真实归零恢复名称草稿并退出。退出说明由 196 单独判。 |
| 193 | G-CAND-201:1253 | `193-existing-artist-no-notice.test.mjs` | 通过 | 原集合内新待办只改排序与行状态，未发送新增画师提示。 |
| 194 | G-CAND-202:1259 | `194-locate-adjacent.test.mjs` | 通过 | 相邻后一位、末位前一位、空集无目标，使用真实筛选序。 |
| 195 | G-CAND-203:1265 | `195-click-locate-new.test.mjs` | 阻断 F-05 | 多位先选、选定才定位、失效/取消保持勾选的链路有证据。真实完成/清理仍有缺段。 |
| 196 | G-CAND-204:1271 | `196-background-clear-exit-notice.test.mjs` | 阻断 F-05 | 后台真清零、左侧一次说明有证据。人工真清零从同一刷新通路误发说明。 |
| 465 | G-CAND-486:4184 | `465-other-sources-entry.test.mjs:23`、 `466-other-sources-read.test.mjs:10` | 阻断 F-11 | 独立入口、无真实来源不出现、默认闭合有证据。浮层账号行为未保留停用/右键。 |
| 466 | G-CAND-487:4195 | `465-other-sources-entry.test.mjs:51`、 `466-other-sources-read.test.mjs:10` | 阻断 F-11 | 一源一条、同源多账号独立与换行结构可运行验证。账号右键和隐藏与现行规则不一致。 |
| 467 | G-CAND-488:4205 | `467-other-sources-height.test.mjs:23` | 通过所测几何 | 视口驱动限高且滚动留在浮层。证据是现有几何计算及渲染样式，未重跑浏览器。 |
| 468 | G-CAND-489:4215 | `467-other-sources-height.test.mjs:35` | 取证不足 | 窄空间向上翻转和 fixed 可执行，现有用例只断言垂直翻转，未证明侧栏右侧浮出与主行关键目标避让。 |
| 469 | G-CAND-490:4225 | `469-popover-toggle-outside.test.mjs` | 通过所测交互 | 同入口再点、外部关闭、内部及触发器点击保护已覆盖。`ArtistPanel.vue:420–427` 当外部真实控件收到点击时维持其原事件语义。 |
| 470 | G-CAND-491:4235 | `470-popover-single-open.test.mjs` | 通过 | 单一浮层存储键，切换时按真实画师重取，原画师离开结果不改投。 |
| 471 | G-CAND-492:4245 | `471-popover-anchor-scroll.test.mjs` | 通过所测锚定 | 真实列表视口与触发元素 rect 驱动重新定位，滚出关闭，浮层滚动单独保留。 |
| 473 | G-CAND-494:4266 | `473-main-author-view.test.mjs` | 阻断 F-03 | 主作者、参与关联及同作品去重正例通过；争议首 P 行仍可改变原 Y 作品所属画师。 |
| 474 | G-CAND-495:4276 | `474-society-mixed-list.test.mjs` | 通过 | 真实有证社团与画师同列表、独立行键、持续标识；不合并成员与账号。 |
| 476 | G-CAND-497:4296 | `476-society-exit-evidence.test.mjs` | 通过 | 退出时同一关系保留加入证据，追加退出证据；无证据拒绝。 |
| 477 | G-CAND-498:4306 | `477-relation-history-evidence.test.mjs` | 通过 | 已核实成员/合作两类别，退出属于成员历史，未知时间不造值。 |
| 478 | G-CAND-499:4317 | `1103-review-open-provider.test.js:7`、 `routes.test.js:7` | 通过（交叉证据） | 真实开放归属事项进入重要区；`review.js:72–79` 保留已确认社团例外。 |
| 479 | G-CAND-500:4326 | `479-society-archive.test.mjs` | 阻断 F-03/F-04 | 有匹配 P 行的社团例成立。可信 Y 作品、独立社团视图和争议版本的合法归档尚缺。 |
| 484 | G-CAND-505:4376 | `484-ownership-read-face.test.mjs` | 通过所测读面 | 证据面板读取生效归属，解除绑定不回写作品。账号级确认独立走 `confirm.js:200–213`，具可信凭据约束。 |
| 485 | G-CAND-506:4386 | `485-other-note-audit.test.mjs` | 阻断 F-06 | 不能为空、仍待核、无自动结案，原文和证据持久存在。后续备注撤销可以覆盖已提交的备注。 |
| 486 | G-CAND-507:4396 | `486-disputed-p-source.test.mjs` | 阻断 F-03 | 单 P 行反例通过，多 P 行争议状态会串到独立来源。 |
| 491 | G-CAND-512:4446 | `491-ai-note-proposal-gate.test.mjs` | 阻断 F-13 | 人工闸门有正向证据。事项备注后续编辑后，AI 建议与实际任务原文脱节。 |
| 492 | G-CAND-513:4457 | `492-note-edit-undo.test.mjs` | 阻断 F-06 | 连续受控编辑的前值和重复撤销 409 通过，跨合法审核写入的过期和重复 PATCH 边界存在实锤。 |
| 493 | G-CAND-514:4468 | `493-review-ui-reuse.test.mjs` | 阻断 F-06 | 复用审核卡及真实反馈组件成立，可发现的撤销入口在过期状态会回执成功并改错数据。 |
| 499 | G-CAND-520:4533 | `routes.test.js:7`、 `routes.test.js:16`、 `1103-review-open-provider.test.js:7` | 通过（交叉证据） | 重要区真实卡带事项 ID，`notification-targets.js:7` 指向现有工作台，`ReviewWorkbench.vue:175–187` 查原记录并在失败时提供真实反馈。 |
| 500 | G-CAND-521:4544 | `500-popover-live-refresh.test.mjs` | 阻断 F-11 | 同一画师原位刷新、最后真实来源消失关闭有证据；停用、故障状态未进浮层的账号行为。 |
| 501 | G-CAND-522:4555 | `501-popover-follow-filter.test.mjs` | 通过 | 筛选排除关闭，当前身份和可见触发器仍满足时按最新几何重定位。 |
| 507 | G-CAND-528:4625 | `507-long-name-reveal.test.mjs` | 通过所测名称段 | 单行省略保留完整名，title、聚焦与长按可读；引用的错误入口遵从 F-01 单判。 |
| 513 | G-CAND-534:4696 | `513-add-artist-keep-scroll.test.mjs` | 取证不足 | 已有组件证据证实无自动滚动、稳定 ID 与筛选不可见反馈。原件点名的 1000+ 画师、同名、批量和后台重排的运行证据尚未在本轮账目找到。 |
| 1005 | G-CAND-127:777 | `1005-row-state.test.mjs` | 通过所测状态和色差 | 真实状态同时渲染，异常优先，普通透底和明暗对比计算通过。未独立跑浏览器多控件溢出。 |
| 1006 | G-CAND-128:783 | `1006-error-button-f13.test.mjs` | 阻断 F-01 | 绿测证明“该报错暂不可处理”退路恒成立，未提供正常入口。 |
| 1007 | G-CAND-129:789 | `1007-fast-scroll-dark.test.mjs` | 通过所测暗色段 | 输入主题驱动原件三项暗色值，仍消费既有真实几何和滚动入口。 |
| 1008 | G-CAND-130:795 | `1008-task-target.test.mjs` | 部分，阻断 F-01 | 非错误进度按被点 taskId 解析 S04，缺 ID 提示如实。原文明确保留 F13 同报错入口义务。 |

## 判决

13 项阻断。862 是本轮引入的可复现门禁回归，多条标为“已实现”的 Grill 行仍缺真实业务调用链或出现错误状态。体积门禁及四支校验器通过，239 条账目引用用例通过，相关反例与非全绿的串行结果阻断本次候选。

CLOSING32_AUDIT_R1: FAIL
