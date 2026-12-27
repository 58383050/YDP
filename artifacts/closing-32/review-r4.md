# CLOSING-32 独立审核 r4

## 候选与范围

`BATCH=B03`，`SEQ=25`。以上一轮同席位 `review-r3.md` 为增量基线，复核 `rem-r3.md` 对应工作树的 F-01、F-05、F-06、F-07、F-12、F-13，以及本轮改动的直接消费方、B03 账目和全仓门禁。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`src/`、`tests/` 和三份账目共 1785 个已跟踪或未忽略路径，按路径排序的逐文件 SHA-256 清单指纹为 `b684dc315695c7c3c73207b1a35bf97f2be9da39759f3c6d9357588d58d9372e`。`rem-r3.md` 的 SHA-256 为 `1a80ecf0cbccb0e94ece1ab394469370318585584c6852a91ce7b0a2a1f68184`。

## 增量复核

义务对照为需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-128（783 行）、G-CAND-155、162–165（983、1025–1043 行）、G-CAND-203–204（1265、1271 行）、G-CAND-512–513（4446、4457 行）。D017 的右侧普通区安排已并入 G-CAND-203。

### F-01 · 合并后左右仍能打开不同报错对象（REVIEW §1.1、§1.2）

单次重扫链在实际失败后已有行内错误入口。持续失败后的最近重扫任务与 B04 同目标，移除画师后不再出卡，`1006-error-entry-real-chain.test.mjs:124–173` 通过。r3 已登记的跨任务合并缺口仍在。`src/server/notifications/cards.js:18–26,36–43` 把同画师同类型失败合成一张卡并将目标移到最近失败。`src/server/crawl/artist-panel-read.js:44–51` 提供该重扫行自己的任务编号，`src/web/artist-panel/RowStatus.vue:54–70` 直接构造可点击目标，即使合并后右侧已无该目标。G-CAND-128 要求入口复用同一报错的对象，失去可信对应后走既有失效或刷新路径。

以临时库先调用真实 `engine.enqueueRescan()` 产出重扫失败和重试，再用 `scheduler.ensureTask` 建立同画师增量任务，由 `engine.executeTask()` 持久化后一项真实取数失败。经真实通知路由、左侧读面和 `RowStatus.open` 点击，第一次左右均为任务 2。增量失败后实得 `row={id:2,queueId:1,state:'failed'}`、`card={target:{kind:'crawl-failure',taskId:3},count:3}`、`leftClick='#/dashboard/task/2'`、`rightClick='#/dashboard/task/3'`、`notice=''`。测试使用 `tests/unit/crawl/_crawl-fixture.js` 和注入的失败取数，业务调度、聚合、读取和导航代码均为候选实装。

再沿正常 `engine.runTasks()` 路径复跑。第一位画师的增量失败，第二位画师取数仍在途时抓取域已发出 `{"kind":"crawl-status","artistId":1}`（`src/server/crawl/engine.js:283–296`）。在这次可见刷新中，实得左侧仍为 `#/dashboard/task/2`，右侧 `#/dashboard/task/3`，无失效提示。

### F-05 · 右侧批次判定仍与画师读面刷新脱节（REVIEW §1.1、§1.2）

旧集合取前次观测、销毁时阻断迟到响应，以及撤除 `feed.apply` 入口均已落地。右侧在稳定画师行上可以独立结束批次。生产 `src/web/shell/stream-wiring.js:15–21,39–40` 先增加通知修订号，再发起面板刷新。`src/web/shell/NotificationSidebar.vue:166–169,274–285` 随即请求开放待办，随后用当时的 `panel.artists` 判定。若待办 GET 先返回，会继续使用旧的 `pendingArchive`；面板 GET 后续成功也没有批次复核触发器。右侧普通区加载仍在 `NotificationSidebar.vue:316–321` 排除 G199。

用 `tests/unit/web/_notification-sfc.js` 装候选实际 watcher 及 `checkExceptionBatch`，走 `createStreamHandlers` 的 `identity-changed`，令开放待办先返回空，画师面板后从 `pendingArchive:true` 刷成 `false`，左侧保持关闭。实得 `{"before":{"ids":[2],"seq":1},"pendingArchive":false,"after":{"ids":[2],"seq":1},"reads":1,"clears":0,"hasPanelWatch":false}`。D017 普通区完成与清理义务仍缺这条路径。新 191 覆盖批次变更和待办成功/失败，测试时画师快照固定，未覆盖两个真实读面的响应次序。

另核本轮的接口变动。`src/web/artist-panel/exception-feed.js:29–38,41` 把生产入口收成 `createPanelFeed`，`createExceptionFeed` 只由同文件调用，外部调用仅见 `tests/unit/b03/195-click-locate-new.test.mjs`。它仍作为单独公开面保留，见最高要求第 4 项。生产入口给该文件完整组件实例来读写 UI 内部字段（`:12–24,29–35`），所以组件适配与异常业务状态机仍须共同核对。

### F-06 · 旧库未修改的撤销已恢复，默认版本仍会把旧的后续人工写入当成同一次写入（REVIEW §1.1）

`src/server/db/migrations/039_review_decision_note_meta.sql:7–23` 对既有结论从任务原文恢复 `taskText`，并统一写 `noteVersion=0`。该值是 038 的列默认值，不能证明该备注从任务创建后一直未被编辑。`src/server/attribution/undo.js:24–31` 看到文本和版本均相同就通过，`:67–73` 随即恢复结论创建前的备注并撤回任务。G-CAND-513 要求对已变更的旧撤销如实反馈，不能覆盖后次合法保存。

用内存库执行 038 以前的迁移，并装载当前 Git HEAD 的真实 `applyDecision` / `editNote`。用候选 `migrate(db)` 升级到 40 后调用现行撤销。对照无后续编辑的旧结论，撤销恢复为空并标 `undone`。同一工程在升级前真实保存 `A → B → A` 后，同样返回 `restored:true`，把最后一次人工保存的 A 改回空并标 `undone`。若后续编辑发生在升级后则正确返回 `note_changed` 并保留最新备注。这个反例来自本轮赋予默认版本的回填路径，现有 492 用例仅在回填后追加 PATCH。历史写入缺乏版本事实，迁移无法据默认值区分这两个观测相同的旧库。

### F-07 · 关闭

`src/server/account-health/probe-runner.js:113–144` 只检查调用方给出的归档事实，随后由 `deliverResult` 把请求版本和当前版本交给 `src/server/account-health/human-actions.js:56–57`。定向串行的 `146-probe-cadence.test.mjs:160` 和 `168-late-result-voided.test.mjs` 分别通过在途归档和人工更新后的作废审计。`checkArchivedAccounts` 的非成功分支有只写审计的独立消费者，保留其版本复核符合该路径职责。

### F-12 · 错误页仅靠正文命中 UID 仍会解除停用（REVIEW §1.1、§1.5）

空 HTML 和不带 UID 的错误页现返回不确定。`src/server/account-health/page-identity.js:188–194` 把任意 `<body>`、非空 `<title>` 和整个 HTML 内的 UID 子串当成主页结构证据。正文回显失败的原请求 URL 或不同账号包含该 UID，都能走 `src/server/account-health/probe-verdict.js:94–105` 的成功路径。G-CAND-155、G-CAND-162–165 要求正常的账号主页结构及稳定身份，失败回显与子串不提供该证据。

以已保存的 D 主页形态 `https://danbooru.donmai.us/users/123`，注入同 URL 的 `200 text/html`，标题为 `Service unavailable`，正文写 `Failed to load /users/123`。运行真实停用动作并走 `runDueProbes()`，实得 `{"before":"disabled","trace":[{"accountId":1,"catchup":false,"verdict":"success","voided":false}],"after":"active","nextDueAt":0,"published":"success"}`。另调实际分类器，正文只有非目标账号 `9123` 的用户页仍返回 `success / same_account_homepage`。上述 `fetchGet` 为本地注入，未向该站发请求。

### F-13 · 审批与提交已拒绝，撤销事实新增两处持久表示（REVIEW §1.4）

以真实 HTTP 和临时库核对两条分支。待 AI 任务撤销后再提交建议，返回 `409 task_withdrawn`。已提出建议的任务撤销后再批准也返回 `409 task_withdrawn`，`status='proposed'`、任务建议及引用证据可读，决策为 `undone`。候选 491 用例另证归属未写，界面 `src/web/review/EvidencePanel.vue:65–78,111–113` 保留历史文字并隐藏操作。r3 的原运行时反例已关闭。

结构仍阻断。`src/server/db/migrations/040_ai_proposal_withdrawn.sql:1–6` 将 `withdrawn` 定义为该任务所属结论已撤销。现行 `review_decision.status` 已记录同一事实。候选唯一写者 `src/server/attribution/undo.js:67–87` 从同一结论的 `taskId` 写 `withdrawn=1`，再在同事务写决策 `undone`。无独立任务撤回路径，也没有相反语义的合法写者。`repository.js:303–329` 的任务读面从新列取值，`ai-proposals.js:31–48` 据此审批，旧事实仍被 `undo.js:17–23` 使用。同一撤销事实分开持久化和读取，违反最高要求第 5 项。闸门自身的 `pending_ai/proposed/approved/rejected` 状态有独立的审计含义。

## 账目与模块边界

以 Python `csv` 和 JSON 解析三份账目。`rem-r3` 更新的 16 个 seq 在 `fill.json`、`rule-table.md` 与验收矩阵的实现位置、验收计划、证据及状态均一致。工作矩阵共 555 行，原件 536 行的前六列一致。现有锚点能定位到本轮定向用例，其用例适用边界见各条结果。

`contract-snapshot-rem-r3.json` 含 518 模块及 31 个状态登记。`open-items-api.js:4–11` 只提供开放审核待办读面，生产调用方为异常筛选和通知边栏；移除这个读面时两个消费端都失去同一数据源。`review-revision` 的模块状态依旧只由本模块的订阅、增量和退订函数直接写入。`exception-feed` 新状态限实例与调用方组件，新增文件和本轮修改均未引入 `extends`。F-05 的生产组装与测试接口边界仍有上文所列缺口。

## 门禁

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 条，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2142` |
| `src/`、`tests/` 按 Git 钩子的代码后缀筛选大于 20000 B | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| 定向串行 | B03 单元、集成，以及直接消费的通知、审核事件、探活分类、备份与导入用例共 `tests 250 / pass 250 / fail 0 / skipped 0`，退出 0，31149.4189 ms。 |

全仓 `node --test --test-concurrency=1` 使用 Node v24.21.0、`rg` 15.2.0。仅在测试进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`，沿用本地 HTTP 夹具的运行口径。`80-desktop-entry-jxl.test.mjs:114–120` 清理阶段仍受沙箱限制。同一工具会话对其自行创建的短期测试进程实测 `taskkill /T /F` 退出 1、`ERROR: Access denied`。确认全仓命令的 JXL 测试 worker、`npm start --silent` 父子链及测试子服务的回环监听者，`GET /api/health` 返回 `db_corrupt` 后，对该测试子服务单独执行 `Stop-Process`，由余下的测试钩子完成清理。原命令输出 `✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (73710.4681ms)` 并继续后续用例。

`rem-r3` 记录的 `spawnSync rg ENOENT` 未复现。单跑 `node --test --test-concurrency=1 --test-reporter=tap artifacts/B06/m1/occupancy-zero-reader.test.mjs` 得 `tests 1 / pass 1 / fail 0`，退出 0。

全仓原命令跑完，退出 0。终态为 `tests 3224 / pass 3223 / fail 0 / cancelled 0 / skipped 1`，830366.6837 ms。全量命令未使用跳过参数。

## 判定

六项中 F-07 关闭。F-01、F-05、F-06、F-12 仍有可复现的业务缺口。F-13 的提交、审批与证据保留通过，撤销状态重复持久化仍阻断。

1. 功能完整未通过。左右错误入口、右侧批次完成、存量备注撤销及主页探活分别有上述反例。
2. 模块化未通过。状态登记、无新增继承和 20000 B 门禁通过。F-05 的组件装配映射把组件内部状态读写交给业务读面模块。
3. 单一权威实现未通过。F-01 同一报错的目标资格仍在左右两侧分别确定。F-07 的版本裁定已统一。
4. 公开面纪律未通过。`feed.apply` 已撤，`createExceptionFeed` 仍是本轮调用图上仅用例消费的模块公开入口。
5. 单一事实与修改空间未通过。F-13 把同一次撤销持久化为决策状态和任务状态位，并分开给审批与撤销入口读取。

F-01、F-05、F-12 仍处在 r3 已登记的 `REVIEW.md` §4.1 熔断范围。候选业务未达到五项同时通过。本轮写入限于审核报告。

CLOSING32_AUDIT_R4: FAIL
