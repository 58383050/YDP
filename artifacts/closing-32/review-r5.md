# CLOSING-32 独立审核 r5

## 候选与范围

`BATCH=B03`，`SEQ=25`。以上一轮同席位 `review-r4.md` 为增量基线，审核 `rem-r4.md` 的 F-01、F-05、F-06、F-12、F-13，本轮改动的直接消费方、B03 账目和全仓门禁。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`src/`、`tests/` 和三份账目共 1785 个已跟踪或未忽略路径。逐文件 SHA-256 清单指纹为 `9b15aa3951b35283f7eea812e7eee5ba17ab627d3d5ebcf5638ebe8ff5034706`。`rem-r4.md` 的 SHA-256 为 `b4fa323adcfa08d55604cc650148ee91a7f79a2aec550c91fe817cd210669ac6`。

## 增量复核

义务对照来自需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-128（783 行）、G-CAND-155、162–165（983、1025–1043 行）、G-CAND-203–204（1265、1271 行）和 G-CAND-512–513（4446、4457 行）。D017 对普通区通知的安排见 G-CAND-203。

### F-01 · 合并后的旧入口已关闭，已定位的未知类型报错仍被左侧拒绝（REVIEW §1.1、§1.2）

多任务同类型合并时，旧重扫行现在只给失效提示。按 `1006-error-entry-real-chain.test.mjs` 直接复跑了 r4 的冲突场景。`failure-target.js:19–22` 还把无开放失败和开放失败的未知类型都表示为 `null`。未知类型是合法业务值，`src/server/crawl/engine.js:248–256` 显式以 `null` 写未经阶段分类的失败。`failure-target.js:25–39` 与 `src/server/notifications/cards.js:37–47` 为该值保留真实任务目标，`src/server/crawl/artist-panel-read.js:85–88` 却用 `type !== null` 否决同一目标。这使 G-CAND-128 的已知报错对象失去行内入口。

用 `tests/integration/crawl/_task-fixture.js` 建立真实重扫队列和任务，由 `createScheduler().failRetryable(task, reason, null)` 经唯一失败写点落事件。读取真实 `/api/notifications` handler、`createArtistCrawlRead` 并调用候选 `RowStatus.open()`，实得事件 `{type:null,chainId:'task-1-chain-1'}`、左侧 `row={id:1,queueId:1,state:'failed',errorEntry:false}`、右侧 `{key:'B04:1:null',target:{kind:'crawl-failure',taskId:1},hash:'#/dashboard/task/1'}`。左侧点击保持原地址并提示暂不可处理。当前目标真实存在，且没有另一项合并失败。新增解析仍要求三处分别写出 `${artistId}:${type}` 键格式，见 `failure-target.js:29`、`notifications/cards.js:39–41`、`artist-panel-read.js:87–88`。

### F-05 · 面板刷新后可以复核，旧响应仍能把活跃批次标为已解决（REVIEW §1.1、§1.2）

原先“开放待办先返回、画师面板后更新”的用例通过，`src/web/shell/NotificationSidebar.vue:174–178` 的 `panel()` watcher 补上复核。`src/web/artist-panel/panel-feed.js:4–25` 成为 `createExceptionFeed` 的真实生产消费者，状态机本身不再读取整个组件实例。右侧新增的面板触发和已有通知修订触发（`NotificationSidebar.vue:166–178`）都能并发执行 `checkExceptionBatch()`。该方法 `:279–290` 只比较同一批次对象，未判断响应是否早于已应用的读面。后发读确认待办仍开放时保持同一批次对象，先发空结果到得更晚仍可把它清空。`exceptionNew` watcher（`:179–184`）把卡改为 `solved`，出现可误清理的普通区卡。

用本仓 `loadSfc` 装真实 `NotificationSidebar` watcher、批次判定及通知卡模型，保持左侧关闭。同一批次内启动两个读请求，先让后发请求返回仍开放的 `s2`，再让先发请求的空响应到达。实得 `{"calls":2,"newer":{"batch":{"ids":[2],"seq":1},"solved":false},"afterOld":{"batch":null,"solved":true}}`。单人正常操作中，审核结论的保存和撤销可以使待办在两个响应间关闭后重新开放。现有 191 的新用例顺序等待两次读取完成，未覆盖同一批次的响应倒序。

另用真实临时数据库与审核 HTTP 路由，把一个事项确认关闭，保留此时的 `/api/review/items?status=open` 响应。撤销该结论并让边栏先消费新的 GET，最后释放早先响应。实得 `{"close":200,"undo":200,"older":0,"current":["acct:2:homepage_404"],"afterNew":false,"batch":null,"afterOld":true}`。服务端再次读仍有开放事项，右侧已标为解决。

### F-12 · 同页重试链接或错误标题仍可触发解停（REVIEW §1.1、§1.5）

纯文本回显原请求和 `9123` 含 `123` 的 r4 反例已归为不确定。`src/server/account-health/page-identity.js:210–238` 仍把链接的任意完整路径段或查询值、标题的任意完整 UID 当成正常主页证据。维护页给出原页重试链接是正常可达的错误页面形态。这些线索最多标识请求目标，未证实返回的页面是同账号主页。

给真实停用动作和 `runDueProbes()` 注入同一已保存 D 主页 URL 的 `200 text/html`。页面标题 `Service unavailable`，正文含 `Temporarily unavailable` 和 `<a href="/users/123">Try again</a>`。实得 `{"before":"disabled","trace":[{"accountId":1,"catchup":false,"verdict":"success","voided":false}],"after":"active","nextDueAt":0,"published":"success"}`。另直接调用实际分类器，标题为 `Account 123 temporarily unavailable` 且没有任何链接的维护页也返回 `success / same_account_homepage`。输入由本地注入，未访问生产平台。两条独立分支都能使 G-CAND-155、G-CAND-162–165 要求的正常主页确认落空。

### F-06 · 关闭

`src/server/attribution/undo.js:25–35` 区分无可核的写入事实和有版本但已被后写覆盖。旧库结论及升级前 `A→B→A` 分别保留当前备注和 `applied`，返回 `409 note_unverifiable`。有真实写入版本的新结论仍可正常撤销，后写保护仍返回 `note_changed`。`492-legacy-note-undo.test.mjs` 与 `492-note-edit-undo.test.mjs` 通过。`src/web/review/ReviewItem.vue:207–219` 在前一种情形说明未撤销及重新核对结论的入口。对于缺少历史写入版本的在册结论，候选选择给出无法核实的反馈，适用 G-CAND-513 的不可撤销反馈要求。原 039 的版本推断已撤除。

### F-13 · 关闭

`src/server/attribution/undo.js` 只写结论状态，`repository.js:39–43,310–317` 从同一个 `review_decision.status` 派生任务资格，点查、最新任务及导出用同一投影。`rg` 未找到 `setProposalWithdrawn` 或新增 040 列迁移。以真实 HTTP 与临时库独立验证，待处理任务撤销前 `withdrawn=false`，撤销后再提交得到 `409 task_withdrawn`。建议已存在时，撤销后再批准同样返回 `409 task_withdrawn`；决策为 `undone`，点查、最新行和列表均回读 `withdrawn=true`，建议证据保留。`PRAGMA table_info(ai_proposal)` 中物理 `withdrawn` 列不存在。`491-ai-note-proposal-gate.test.mjs` 亦通过并验证无归属副作用。

## 账目与模块边界

以 Python `csv` 和 JSON 比对本轮 14 个 seq，`fill.json`、`rule-table.md` 与验收矩阵的实现位置、验收计划、证据和状态均一致（两组均 14/14）。工作矩阵共 555 行，原件 536 行的前六列一致。锚点能定位到候选用例，其覆盖边界见逐项结论。

`contract-snapshot-rem-r4.json` 共 520 个模块、31 个状态登记。`failure-target.js` 为纯函数，报错目标解析由抓取行读面和通知聚合消费，任务状态常量还由真实装配消费。`panel-feed.js` 只装配组件与状态机之间的字段映射，移除映射时其输出一并失效。`review-revision` 持有的模块状态仍只有本模块读写。两个新增模块没有全局可变状态，本轮未新增 `extends`。

## 门禁

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 条，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子的代码后缀筛选大于 20000 B | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| 定向串行 | B03 单元和集成，以及抓取事实、故障卡、探活分类、备份与导入的直接消费者用例，共 `tests 247 / pass 247 / fail 0 / skipped 0`，退出 0，29693.7715 ms。 |

全仓 `node --test --test-concurrency=1` 使用 Node v24.21.0、`rg` 15.2.0。仅在测试进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`，沿用本地 HTTP 夹具口径。`80-desktop-entry-jxl.test.mjs:114–120` 在自动清理处暂停。同一工具会话对自行创建的短期子进程实测 `taskkill /T /F` 退出 1，`ERROR: Access denied`。确认本轮全仓命令的测试 worker、`npm start --silent` 子进程链、回环监听及 `GET /api/health` 返回 `db_corrupt` 后，仅对相应测试子服务执行 `Stop-Process`。原命令随后输出 `✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (350951.4319ms)`，继续后续用例。

全仓原命令终态为 `tests 3229 / pass 3228 / fail 0 / cancelled 0 / skipped 1`，1092089.1035 ms，退出 0。全量未加跳过参数。

## 判定

五项中 F-06、F-13 关闭。F-01、F-05、F-12 的上轮具体现象已有修复，改动后的直接消费方仍有上述可复现的业务缺口。三项继续受 r3、r4 登记的 `REVIEW.md` §4.1 熔断约束。

1. 功能完整未通过。真实未知类型报错入口、打开待办的通知状态和保存主页恢复判断仍有反例。
2. 模块化核对通过的部分包括新模块职责、实际调用、实例状态边界、无新增继承和体积门禁。F-05 的右侧生命周期仍缺少请求顺序约束，归在本轮功能阻断。
3. 唯一权威判断未通过。F-01 已共用目标解析，行内另用类型是否为 `null` 否决已定位的真实目标。F-13 的撤销状态已经回到决策行单一来源。
4. 公开面通过生产消费者核对。F-01 将未知类型与无失败一并提前排除，拒绝了聚合层已确认的入口。
5. F-13 的重复存储已删除。F-01 的报错分组键仍在三个调用位置分别拼装，同一键的格式变化需要同步更改三处。

候选五项未同时满足。本轮写入限于审核报告。

CLOSING32_AUDIT_R5: FAIL
