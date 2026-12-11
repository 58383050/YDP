# CLOSING-32 独立审核 r3

## 候选与范围

`BATCH=B03`，`SEQ=25`。以上一轮同席位 `artifacts/closing-32/review-r2.md` 为增量基线，复核 `rem-r2.md` 对应工作树的十项阻断、整改改动与直接消费方。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。候选指纹覆盖 `src/`、`tests/` 已跟踪及未忽略文件和三个账目，共 1780 个文件。按路径排序的逐文件 SHA-256 清单再取 SHA-256，结果为 `6b32f3b7df8846a57493b8ffbe55eb197af2053aaa50c5f3f1ae3e0151c9f1cd`。`rem-r2.md` 的 SHA-256 为 `09cf527ac172a3852830ac1827d10e94d5459dc61b4bab3c46f18c3074efb5c3`。

## 阻断复核

### F-01 · 实际重扫失败仍缺行内错误入口，终态采集新增移除后残留（REVIEW §1.1、§1.2）

单条播种为 `failed_terminal` 的任务现在能从真实通知提供方得到同一 `taskId`，聚合目标也确实跟随最近失败。生产 `src/server/crawl/engine.js:250–256,320–332` 经 `scheduler.js:112–126` 将实际取数失败和重试再失败落为 `failed_retryable`。`src/server/crawl/artist-panel-read.js:1–6,44–47` 一律把该状态投影为 `retrying`，`src/web/artist-panel/RowStatus.vue:29–39,55–63` 随即走普通进度入口。两个新增生产链用例都直接写入 `failed_terminal`，覆盖不到实际重扫的失败路径。另一个直接回归来自 `src/server/wiring/notification-domain.js:32–38` 扩大采集。生产的 `failed_terminal` 写者 `src/server/crawl/abort-artist.js:7–16` 在移除画师时同时结束重扫队列，扩大采集后，已删除对象的历史失败继续出可点击 B04 卡。

用 `node --input-type=module` 加 `tests/unit/crawl/_crawl-fixture.js`，向真实重扫 `engine.enqueueRescan()` 注入持续失败取数，在同一库读取左侧与 `createNotificationWiring` 的 `/api/notifications` handler。自动重试后实得左侧 `[{"id":2,"queueId":1,"state":"retrying"}]`，右侧 `[{"count":2,"state":"failed_retryable","target":2}]`。接着走 `src/server/library/removal.js:20–34` 的真实确认移除，得到 `{"removed":true,"artist":null,"row":[],"cards":[{"count":2,"state":"failed_terminal","target":2}]}`。另以真实仓储播种同画师较旧重扫失败和较新增量失败，验证聚合后的右侧目标为 `#/dashboard/task/2`，左侧错误仍可点进 `#/dashboard/task/1`，没有按 G-CAND-128 对失去可信同源入口的合并项执行安全失效。

### F-05 · 后台重取仍丢失旧集合（REVIEW §1.1）

批次跨左侧重挂载与 review SSE 来源传递已有定向绿测。后台真实清零仍未闭合。生产 `src/web/main.js:131–142` 先提交新 `panel`，`src/web/artist-panel/ArtistPanel.vue:245–248` 的 `panel` watcher 才触发背景读取。此时 `ArtistPanel.vue:163–165,295–298` 提供的是新 `artists`，`exception-feed.js:42–47` 的快照已经丢失旧行。G-CAND-204 要求实际归零后退出并在左侧说明一次。

用 `node --input-type=module` 加本仓 `tests/unit/b03/_artist-panel-harness.mjs`，挂真实 `ArtistPanel` watcher，先成功读空开放事项（唯一异常由画师行 `pendingArchive:true` 构成），再替换整个 `vm.panel` 为对应 `pendingArchive:false` 的新面板，等待 Vue tick 和第二次读面成功。实得 `{"before":[1],"after":[],"reads":2,"mode":"exception","notice":[]}`。候选新增用例 `196-background-clear-exit-notice.test.mjs:70–85` 先调用 `fetchOpenItems()` 再更改旧行，顺序与生产 watcher 相反。该根因在 r2 已明确登记。

右侧批次在左侧重开后可解决。左侧持续关闭时，`src/web/App.vue:25–39` 销毁唯一判定批次解决的组件，`ArtistPanel.vue:308–324` 也完成退订。随后 `review-changed` 虽触发右侧重取，`src/web/shell/NotificationSidebar.vue:287–301` 排除 `G199`，批次未被置空，清理也仍只接受 `solved`（`:348–349`）。D017 要求沿普通区完成与清理规则，右侧常驻期间这个出口仍取决于用户重新打开左侧。新快照的测试专用回退同样落在本问题内，`exception-feed.js:65–68,96` 仅为 `tests/unit/b03/18*`、`19*` 对 `feed.apply()` 的直接调用计算第二次快照，生产调用均经 `read()`（`:42–57`）。

跨挂载的新回归也可独立复现。`ArtistPanel.vue:322–330` 销毁时没有使旧读请求失效，`exception-feed.js:36,55–57` 的序号只在实例内比较，旧实例的完成处理却会读取当前会话批次（`:85–87`）。以真实 `createExceptionFeed` 创建新旧两个实例，使用同一个会话回调，挂起旧实例读取，重建后新增画师 2，最后放行旧读取。实得 `{"newBatch":[2],"afterOldUnmountedResponse":null,"clearCount":1}`，尚未解决的新画师通知被旧响应清除。

### F-06 · 双向版本保护通过，升级后的存量审核结论误报已变更（REVIEW §1.1、§1.2）

新录入的双向保护通过 `492-note-edit-undo.test.mjs:63–104`，后写入内容不会被旧撤销覆盖。当前工程 HEAD 的 `src/server/attribution/review.js` 原先写 `payload:{taskId,operator}`。迁移 `src/server/db/migrations/038_review_note_version.sql:3` 把现有 `note_version` 设为 0，`src/server/attribution/undo.js:27–30` 对仍持有原备注的在册结论也会用缺失的 `taskText` 与 `noteVersion` 拒绝撤销。这是当前工程持久库的正常升级路径。

用 `node --input-type=module` 加 `tests/integration/attribution/_fixture.js`，在已迁移临时库播种 HEAD 格式的 `other_note`、任务原文和未改动的备注（版本沿用 038 的默认 0），经真实 `/api/review/decisions/<id>/undo` 请求得到 `{"currentVersion":0,"code":409,"response":{"error":"note_changed"},"noteAfter":"existing note"}`。该结论原有撤销入口可恢复先前状态。当前返回同一个“已变更”错误，元数据缺失与实际后写入无法区分，影响 G-CAND-513 的持久撤销和如实反馈。

另以两个内存库复跑 038 前的迁移，再直接调用 Git HEAD 的当前工程审核服务写入合法结论。对第一个库在 HEAD 撤销，对第二个库运行候选 `migrate(db)` 后走新撤销入口，实得 `{"headRestored":true,"headNote":"","migratedTo":38,"candidateError":"note_changed","candidateNote":"existing note","candidateDecision":"applied"}`。

### F-07 · 在途归档行为闭合，新增重复版本裁定（REVIEW §1.4）

`146-probe-cadence.test.mjs:160` 的真实在途归档验证通过。排程前排除、请求后确认归档、已作废审计、档位与下次到期不变、零开放故障均有实测。新 `src/server/account-health/probe-runner.js:116–128` 也提前重复比较账号版本。两个分支同步调用同一个 `deliverResult`（`:24–36,132–142`），后者将同一请求版本和当前库版本交给 `src/server/account-health/human-actions.js:56–57` 比较。其中的版本校验对 `deliverResult` 的其余调用仍必要。此处新前置版本比较对结果没有独立贡献，命中只重复指示下层作废。账号归档是调用方新增提供的人工处置事实，可单独核实。仅版本不一致的重复裁定违反最高要求第 3、4 项。

### F-12 · 保存 URL 的 200 错误页仍被判恢复（REVIEW §1.1）

错 UID 的 Pixiv `member.php` 404 已归为 `uncertain / identity_mismatch`，含密码框的同 URL 登录页已归为 `uncertain / not_normal_homepage`。`src/server/account-health/probe-verdict.js:94–104` 的 `identity.saved` 仍凭保存 URL 命中及未检出密码框接受 200，缺少 G-CAND-155、G-CAND-162 至 165 要求的正常主页结构确认。

用 `node --input-type=module` 直接调用 `classifyObservation`。输入真实支持的保存主页形态 `https://danbooru.donmai.us/users/123`，`expected.platform='D'`、`accountUid='123'`、`isHomepage=true`，最终响应为该 URL 的 `200 text/html`，正文为 `<html><title>Service unavailable</title><h1>Temporarily unavailable</h1></html>`，实得 `{"verdict":"success","reason":"same_account_homepage"}`。空 HTML 同样返回 `success`。分类调用使用本地合成观测，无外部请求。

### F-13 · 证据已保留，撤销后的任务仍能批准并写入归属（REVIEW §1.2、§1.5）

`src/server/attribution/undo.js:67–76` 现保留任务行和证据。作为本轮移除物理删除的直接回归，同一行还保持 `proposed`。`src/server/attribution/review.js:238–240` 继续将其投影为当前建议，`src/web/review/EvidencePanel.vue:72–79` 按该状态显示批准动作，`src/server/attribution/ai-proposals.js:41–56` 接受批准并执行原方案。撤销后的证据留存与可执行状态需要分得清，G-CAND-512 和 G-CAND-513 分别要求可审计链与真实恢复原结论作用范围。

用 `node --input-type=module` 加 `tests/integration/attribution/_fixture.js` 的真实临时数据库与 HTTP 路由，依次提交 `other_note`、按 `taskId` 回写建议、`POST /api/review/decisions/<id>/undo`、`POST /api/ai-proposals/<taskId>/approve`。实得 `{"created":200,"submitted":200,"undo":200,"originStatus":"undone","taskAfterUndo":"proposed","approval":200,"mainArtist":1}`。候选回归用例 `491-ai-note-proposal-gate.test.mjs:73–81` 验证了保留证据，同时明确断言任务仍是 `proposed`，尚未验证撤销后的用户操作边界。

## 已关闭项与状态纪律

| 编号 | 复核依据 |
| --- | --- |
| F-04 | `src/server/waterfall/domain.js:29–34,60–61` 分别装配参与画师与社团两个 ID 空间，`repository.js:176,207–220` 独立消费。`479-society-archive.test.mjs:166,203` 的不同 ID 反例及真实 GET 路由均通过。 |
| F-09 | `src/server/attribution/ownership.js:204–209` 的 `societyPidsOf` 已被上述生产调用链消费，`rg -n 'deleteProposal' src` 零命中。旧公开面阻断关闭。新快照只为用例提供的回退见 F-05。 |
| F-11 | `src/server/artist-panel/query.js:85–90` 从投影去掉全停用组。`src/web/artist-panel/ArtistRow.vue:171–173` 入口和 `ArtistPanel.vue:255–263` 浮层均消费该组，仍使用共享 `SourceButtons` 显示其余账号。`466-other-sources-read.test.mjs:55,75` 与 `465-other-sources-entry.test.mjs`、`500-popover-live-refresh.test.mjs` 通过。 |
| F-14 | `artifacts/B03/fill.json:1312` seq 1006、`rule-table.md:192` 和矩阵 G-CAND-128 现为同一组位置、计划、证据、状态。用 Python `csv` 和 JSON 解析独立比对 r2 更新清单，`fill_vs_matrix=14/14`，`fill_vs_rule_table=14/14`，原件 536 行的前六列与工作本一致，工作本共 555 行。旧计划反向陈述已清除。其声称的业务义务仍受 F-01 阻断。 |

`@state-holder review-revision` 核对通过。`contract-snapshot-rem-r2.json` 的 31 个登记项包含 `src/web/shell/review-revision.js:4`。`revision` 与 `listeners` 只由本模块 `bumpReviewRevision`、`onReviewChanged` 及后者返回的退订函数直接访问，`store.js:258` 只再导出，不持有第二份可变状态。生产写入沿 `web/main.js:112`、`stream-wiring.js:23`，订阅者是 `ReviewWorkbench.vue:128` 和 `ArtistPanel.vue:312`，各走自己的销毁退订。移除审核变更订阅后，这些输出一同失效。新增模块未引入继承，代码为 984 B。

以真实审核服务依序受理事项、提交人工备注结论、回写 AI 建议、手工编辑备注，将真实事件体交给 `createStreamHandlers` 和 `review-revision` 订阅入口。观测到 `[[1,"background"],[2,"manual"],[3,"background"],[4,"manual"]]`，退订后未再收到派发。

F-11 补验将真实账号健康库和 `listArtistPanel` 投影接到 Vue 真实行渲染与已打开浮层的 watcher。停用唯一 K 账号后，实得 `{"beforeGroups":1,"entryBefore":1,"afterGroups":0,"entryAfter":0,"popover":null,"storedAccounts":1}`。

## 门禁记录

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 行，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2148` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。 |
| 定向串行测试 | `tests 228 / pass 228 / fail 0 / skipped 0`，24183.741 ms，退出 0。范围为 `tests/{unit,integration}/b03/*.test.mjs`、`probe-verdict.test.js`、`1041-stream-wiring.test.js`、`panel-stream.test.js`、`1057-notification-recurrence-realtime.test.js`。 |

Node v24.21.0，`rg` 15.2.0。测试进程内清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`，沿用本仓针对本地 HTTP 夹具的运行口径。已独立隔离 `tests/integration/image/80-desktop-entry-jxl.test.mjs:92`，该用例与 HEAD 相同。`--test-timeout=10000 --test-name-pattern='80 npm start'` 实测 `✖ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (11276.5122ms)`，清理前无终态汇总。其清理钩子 `:114–120` 调用 `taskkill /pid … /T /F` 后等待子进程退出。以同工具会话自行创建的临时子进程验证 `taskkill`，实得 `{"taskkillStatus":1,"stderr":"ERROR: Access denied","stdout":""}`。另启动仅跳过该用例的补充全仓串行测试。

按进程父子链确认两个命令的 `npm start --silent` 恢复模式子服务，校验各自是该测试的本地监听者且 `/api/health` 返回 `db_corrupt`。使用 `Stop-Process` 仅清理这两个测试子服务后，隔离限时测试完成汇总，退出 1，输出 `tests 1 / pass 0 / fail 1` 和 `test timed out after 10000ms`。原命令由此获得继续执行的机会。

补充运行 `node --test --test-concurrency=1 --test-reporter=tap --test-skip-pattern='80 npm start'` 退出 0，实得 `tests 3211 / pass 3210 / fail 0 / cancelled 0 / skipped 1`，728218.1471 ms。另单跑上轮执行环境报 `spawnSync rg ENOENT` 的 `artifacts/B06/m1/occupancy-zero-reader.test.mjs`，实得 `tests 1 / pass 1 / fail 0`。

原命令 `node --test --test-concurrency=1` 在上述环境清理后跑完全仓，退出 0，实得 `tests 3212 / pass 3211 / fail 0 / cancelled 0 / skipped 1`，1198871.4838 ms。本次全量未使用跳过参数。

## 五项判据与轮次结论

1. 功能完整未通过。真实抓取失败入口、异常筛选后台归零、保存主页核验分别受 F-01、F-05、F-12 阻断。F-06、F-13 另有对在册审核数据和撤销生命周期的回归。
2. 模块化核过 `review-revision` 的职责、导出消费者和状态持有者。社团双 ID 空间通过公开接口进入不同读面。本轮检查未发现新增 `extends`，代码后缀的上限机检通过。
3. 单一权威判定未通过。F-07 同一次探活结算在编排层与状态域分别判断请求版本失效。F-01 的错误入口仍各自决定可用目标。
4. 公开面与冗余校验未通过。F-09 的特定公开面已关闭，新快照为无生产调用的 `feed.apply` 直接入口增加回退，见 F-05。F-07 的新版本校验与结算既有保证重复。
5. 修改空间未通过。F-05 会话级通知的完成仍依赖可销毁左侧组件的实例读序。F-13 的历史证据持久化与当前建议资格仍由同一个活跃状态表示，撤销结果与后续读取发生分歧。

原问题池中 F-04、F-09、F-11、F-14 四项闭合；F-01、F-05、F-06、F-07、F-12、F-13 仍阻断，其中 F-07 功能反例已关闭，阻断来自本轮重复判定。按 `REVIEW.md` §4.1，F-01 的左右报错对象未贯通、F-05 的普通区批次完成链缺段、F-12 的可信主页确认链缺段已连续三轮未闭合，触发熔断。F-06、F-07、F-13 的本轮回归按各自证据登记。审核只写入本报告。

CLOSING32_AUDIT_R3: FAIL
