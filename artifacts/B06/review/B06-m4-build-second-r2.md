SECOND_REVIEW_FULL: FAIL/3

# B06 M4 施工复审 r2

## 派单越界检查

派单越界检查：无。F-01 至 F-06 和 T1 直连回归属于复审核验范围，列出的代码与行为是待查候选。范围块批次、seq、报告目录与写入授权一致。

## 1. F-01 至 F-06 逐项闭环

**原探针照跑。** `node --test --test-reporter=spec D:/tmp/b06-m4/review-r1-probe.mjs` 实得 `1 pass / 5 fail`。r1 探针本来断言旧行为。三处失败对应 `last_error` 已写入、批内仍运行时清单为空、旧版历史转为 `recorded:true`。另两处沿用旧 snake_case 夹具和外壳的旧方法位置。下文用当前契约及正向探针复核，保留 r1 探针原件。

**F-01 PASS。** `030_download_task_request_identity.sql:5` → `download/runner.js:98–99` → `download/repository.js:124–135` → `download/panel.js:13` → `web/waterfall/DownloadPanel.vue:23`。r1 探针实际读出 `reasonColumns:["last_error"]`、`error:"download_http_503"`、`status:"failed"`、`attempts:1`、`scheduled:1`。`797-restore-queue-retry.test.js` 正向验原因落库、面板投影、自动重试、保留成功文件及清空旧错误。

**F-02 FAIL，内容与拆分部分闭环。** `restore/pending.js:129–144` 的预览读取复用 `preview/hd.js:18–25` 的字节嗅探。`restore/routes.js:22–32` 保持明确 MIME、`nosniff` 与 `no-store`，前端 `restore-api.js:31–46` 分图像 Blob 和纯文本，`RestorePendingReview.vue:16–18,75–84` 用 `<img>` 与文本插值消费。798 HTTP 定向例实跑 `text/plain` 和 `image/png` 及原字节断言。799 的正常在途路径实跑 `8302=running` 时清单为空、正常项 `completed` 后集中出现并发布。普通失败的退避间隔与重新装配仍提前展示，见 §5。

**F-03 PASS。** `restore/missing.js:17` 用已有 `relPath` 识别确定历史，`RestoreMissingList.vue` 据 `recorded` 渲染及过滤。原探针以真实瀑布流读面得到 `card={present:null,owned:null,state:"not_downloaded"}`、旧版记录 `present:1,owned:1`、`recorded:true`。`795-missing-list.test.js` 的真实投影回归也通过。

**F-04 FAIL，完成计数已接线。** `restore/pending.js:195–216` 调正式写盘和图库登记，`wiring/download-domain.js:33` → `download/domain.js:109` → `download/repository.js:181–196` 将原任务写为 `completed` 并使用当前运行批。798 同名未占用的定向用例实证 `.rot`、成功计数和历史增加。实际碰到同名改名时，历史和面板记录的路径仍是原路径，见 §5。

**F-05 PASS。** `download/runner.js:44–64` 先将任务行转成驼峰 DTO，再经 `download/domain.js:100` 注入 `restore/pending.js:149–177`。补回端只读 `item.taskId/artistId/workId/pageKey/tier/angle/contentKey/versionId/targetRelPath`，没有回读 `download_task` 或 snake_case 输入分支。801 分流与 802 真实移除装配通过。原探针用旧字段直接调用 `intake` 时在参数绑定处失败，仓内同场景用例已换为当前契约。

**F-06 FAIL，r1 点名公开面已清理。** `restore-model.js:5` 的 `FILTERS` 已收回模块内部，缺图和待确认 HTTP 投影去除了 r1 点名字段。`795-missing-list.test.js`、`798-pending-confirm.test.js` 对当前 JSON 键实际断言。T1 去掉投影后仍有仅写不读的交接字段，以及只在未装生产依赖的夹具中走到的确认分支，见 §5。
## 2. T1 改动与直接消费方回归

**定向执行全部通过，跨层反证见 §5。** 用 CSV 的 `test` 列拆分并去重后交给 `node --test --test-concurrency=2 --test-reporter=spec`，16 件文件、22 个子测试，`22 pass / 0 fail / 0 skipped`。

使用同一 Node 命令将并发设为 4，再跑下载集成及单元的 `708/713/716/717/718/719/720/726/732/733/735/736/738/739/1066` 前缀，补跑 `tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/integration/waterfall/view.test.js`、`tests/unit/web/store.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。70 件文件，`158 pass / 0 fail / 0 skipped`。另单跑直接读取 `recordFailure` 的 `tests/unit/download/1070-unfinished-resume.test.js`，`1 pass / 0 fail`。覆盖文件准入、大小版回退、路径占用、画师删除、预览事实、下载进度和历史、SSE 转发及存储消费方。

另用 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r2-probe.mjs` 实跑 4 项 `4 pass / 0 fail`。其中三个子测试断言候选实际输出并记录不符路径，不能作为规则通过。第四项直接执行 `RestoreMissingList.vue:97` 的实际组件方法，当前筛选隐藏项和可见项共两项一次 POST，调用确认弹窗即抛错的哨兵未触发，选择已清空、触发 `reload`。输出 `DIRECT_CHILD {"calls":[{"post":{"items":[{"workId":1,"pageKey":"p0"},{"workId":2,"pageKey":"p0"}]}},["error",""],["reload"]],"selected":[],"busy":false}`。

`800-pending-persist-restart.test.js:15–29` 使用原 DB 句柄重建持有者，实证持久表、临时字节、档位和 `.rot`；探针的 `REOPEN_READY` 另开同一库的新连接并调用生产装配，检查未结束批次在新实例的可见性。两种验证均用本机临时库及模拟取件。

## 3. 账目、快照、指纹与门禁

**PASS（机械核验）。** 对 16 行逐项校验 `id/loc/ev(test)/status/depends`，实得 `FILL_KEYS=74 ROWS=16 FIELD_DIFF=0 LOCS=58 LOC_BAD=0`，全部证据文件存在。W-01 已关闭，802 辅助锚点现为 `src/server/restore/pending.js:241` 的 `discardForArtist` 定义。795 的管理记录导入段仍是 `待依赖 @B07`。

以 `D:/tmp/b06-m4/baseline.json` 逐路径重算 `src/**`、`tests/**` 及 `artifacts/B06/fill.json` 的 SHA-256，得到 `BASE=898 CUR=928 added=30 modified=21 removed=0`。相对 r1 路径集合增加 `RestoreMissingList.vue`、`RestorePendingReview.vue`，基线修改清单另增加 `download/panel.js` 和 `DownloadPanel.vue`，其余增删改集合与申报相符。`node D:/tmp/b05-fp.cjs` 实得 `FILE=927 BYTES=65254 SHA=c3839ae36c540c8662ba76861a4cb606252ef4c6530cc52ee2e0505c0ed67171`。

| 文件 | 独立复算 SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `e53f2c574d637617be619910820b1a781757d2a7796748d3ba99add108559067` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `01f4b8f7aeeb1b76a5aa50d056b2b6248e1602ff5e627238976c9505d9f380f0` |
| `artifacts/B06/m4/contract-snapshot.json` | `c5a2ca0511ac5c3e883f85a1142b20ea4658026057e96b8431604b4f3fe98e7b` |

使用 `node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r2-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 得 `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`。生成文件的 SHA-256 与申报快照相同。全仓 `src/**`、`tests/**` 代码后缀扫描 `CODE_COUNT=0`。关键字节数 `main.js=19977`、`store.js=16469`、`RestorePanel.vue=4199`、`RestoreMissingList.vue=5087`、`RestorePendingReview.vue=5089`、`DownloadPanel.vue=7172`、`pending.js=8777`、`runner.js=3900`、`repository.js=10198`。

| 独立命令 | exit 与末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0` · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `0` · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `0` · `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `0` · `PASS ZERO-READER keys=1455` |

## 4. 模块化、状态与公开面

**F-05 的边界已闭环，公开接口仍有 F-06。** 对照 r1、r2 归属快照核定位点，再读导出及直连生产消费方。T1 的两个新子组件各沿一条业务链，外壳只装配。模块共灭结论如下，路径均相对 `src/`。

| T1 模块 | 消费方与撤去职责后一起失效的输出 |
|---|---|
| `web/restore/RestoreMissingList.vue` | `RestorePanel.vue:12,24` 组装。撤去缺图选择及补回提交，历史/来源列表、筛选、选择按钮及直接提交一起消失，审核列表仍可独立运行。 |
| `web/restore/RestorePendingReview.vue` | `RestorePanel.vue:13,25` 组装。撤去异常结果审核，候选读取、预览及三种处置一起消失，缺图选择链仍可独立运行。 |
| `web/restore/RestorePanel.vue` | `App.vue:40` 挂载。撤去补回模态宿主，模态开合、两块数据刷新及错误和重取事件的接线一起消失。选择查询和变换调用 `store.js` 及 `restore-model.js` 公开面。 |
| `web/restore/restore-api.js`、`restore-model.js` | API 由三个 Restore 组件按用途消费，撤去 HTTP 客户端后读取和操作封装一起失效。模型由缺图列表及宿主消费，撤去选择模型则可见集、勾选、计数、剪枝与请求体派生失效。 |
| `web/waterfall/DownloadPanel.vue`、`server/download/panel.js` | 面板由 `App.vue` 挂载，状态和错误来自 `download-panel-api.js`。后端投影由 `download/read-model.js` 调用。撤去各自的展示或投影职责，进度、错误、完成计数及历史随之失效。 |
| `server/restore/missing.js`、`service.js` | 前者供缺图 GET 和补回受理读候选，撤去候选投影两端共灭。后者由补回 POST 调用，撤去显式补回受理后身份校验、恢复档位/角度、发单和批次登记共灭。批次登记总由正式装配注入。 |
| `server/restore/pending.js` | `restore/routes.js` 调清单、内容及三种处置；`download/domain.js` 调接管、移除清理和状态通知；`restore/service.js` 调批次跟踪。撤去待确认生命周期，内容交接、成批发布及用户处置共灭。候选 MIME 走 `preview/hd.js` 导出，正式落盘走 `writer.js` 导出。本模块内存批次判据见 F-02。 |
| `server/restore/routes.js` | 从 `server/http/routes.js` 注册。撤去补回 HTTP 适配，清单、提交、候选字节与三个处置入口一起失效，领域工厂仍可直接测。raw 内容的非法 id、未知/已关闭项分别有 400/404 输入路径，798 定向例证实未知条目。 |
| `server/download/runner.js`、`worker.js`、`repository.js` | `worker.js` 调执行循环，`domain.js` 调 worker 装配和仓储；移走任一职责依次失去执行调度、执行 I/O 装配、任务事实读写。普通失败及人工完成走仓储方法，F-04 涉及任务正式路径回传，F-06 涉及未消费的字段与分支。 |
| `server/download/domain.js`、`server/wiring/download-domain.js`、`server/wiring/restore-domain.js` | 由应用组合根及相邻组合工厂依赖。撤去下载域工厂失去默认下载服务，撤去联合装配失去正式跨域端口，撤去补回装配失去补回清单、提交和审核模块的生产接线。`freeNameFor/isTaskInFlight/completeTask` 调用方是 wiring 中的闭包；外层 `createDownloadWiring` 返回面不含这三项。 |
| 迁移 `030` / `031` | 由 `db.js` 迁移入口执行。撤去前者失去任务原请求跨阶段字段及错误留存列，撤去后者失去待确认登记持久表与索引。另见 F-06 的未消费列。 |

本轮源码无新增 `extends`。重导确认六项既有 `@state-holder` 未增减，分别为 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`。新增批次跟踪 Map 在 `createPendingRestore` 内，由 `beginBatch/attachBatchTask/endBatch/intake/settle/releaseSettledBatches` 写、`batchInFlight/batchIdFor/list` 读。子组件筛选、预览及 busy 均为 Vue 实例状态，已选集合仍由豁免持有者 `store.js` 经访问器读写。不存在新增未登记模块级可变状态。

## 5. 根因归并与结论

**F-02 · 需求义务缺失 / 跨层契约断裂（seq 799）。待确认批次门槛把自动重试等待视为完成，进程重建又丢失批次关联。** `src/server/download/repository.js:198–200` 的在途判定只含 `pending/running`，下载领域统一在办集合 `src/server/download/task-status.js:3` 同时含 `failed`。普通失败经 `src/server/download/runner.js:99–112` 登记后立即安排重试，并在退避期间通知 `onTaskSettled`，触发 `src/server/restore/pending.js:54–71,117–125` 放行同批异常项。探针用一次 POST 提交两张图，第二张首次收到 `503`，退避后实际成功。退避期间实得 `RETRY_BACKOFF {"rows":[[9301,"aborted",null],[9302,"failed","download_http_503"]],"deferredRetry":1,"exposed":[9301],"published":1}`。原件 `GM_F12.json:1` 的 GM-267 与 `GENERAL_LOCKED.json:76` 要求一批操作结束后集中审核。这里还有待执行的自动重试。

同一门槛的恢复缺口位于 `src/server/restore/pending.js:50–52,95–102,121–125,184–187`，以及 `src/server/db/migrations/031_restore_pending.sql:5–21`。用于阻止提前展示的关联只在工厂内存，`task_id` 只标记异常项自身。探针在另一项仍 `running` 时用新数据库连接和生产 `createDownloadWiring` 重建待确认实例，实得 `REOPEN_READY {"tasks":[[9401,"aborted"],[9402,"running"]],"oldVisible":[],"newVisible":[9401]}`。生产 `src/server/main.js:361` 启动下载域时经 `runner.js:119–122` 恢复未完成任务，也没有重建该关联。两处归同一批次完成门槛根因。

**F-04 · 跨层契约断裂（seq 798）。确认落盘后的成功记录继续引用实际属于另一下载结果的旧路径。** `src/server/restore/pending.js:197–212` 通过 `freeNameFor` 选择正式路径，按实际路径登记图库，但传给完成端口的元数据只有 `fileSize` 和时间。`src/server/download/repository.js:181–196` 更新 `completed` 和大小，保留 `target_rel_path`，`repository.js:276–281` 与 `panel.js:6–16` 都将它作为成功路径，`src/web/waterfall/DownloadPanel.vue:41` 直接显示。探针先保存同卡的新一次正常下载，再确认先前的异常候选。实得 `CONFIRM_COLLISION {"original":"画师甲/9501 p0 画师甲.png","saved":"画师甲/9501 p0 画师甲-1.png","historyPath":"画师甲/9501 p0 画师甲.png","panelPath":"画师甲/9501 p0 画师甲.png","historySize":20,"originalByteCount":6117,"savedByteCount":20,"completed":2}`。两个文件均保留。异常候选的历史字节数属于 `-1` 文件，历史和面板却都显示成另一文件。

**F-06 · 死接口及测试夹具分支。T1 缩减列表投影后，遗留交接数据和绕过正式成功统计的无主分支。** `src/server/download/runner.js:44–55` 将 `contentKey` 送入 `src/server/restore/pending.js:160–176`，落 `restore_pending.content_key`。删除列表投影后，`pending.js:13–18,129–144,195–236` 均不消费该列：确认使用正式字节算出的 `placed.contentKey`，重试只取 `work_id/page_key/tier/angle`。执行 `rg -n 'content_key|created_at' src/server/restore src/server/db/migrations/031_restore_pending.sql`，两列只有 DDL 及 INSERT，读取列表用 `ORDER BY id`。同时 `runner.js:112` 传出的 `task.id` 在正式 `download/domain.js:101` 的回调立即丢弃，`pending.js:117` 无参。

T1 新增的 `src/server/restore/pending.js:212` 允许缺 `completeTask` 时仍确认成功。正式装配由 `src/server/wiring/download-domain.js:33` → `src/server/wiring/restore-domain.js:31` 无条件提供完成端口，下载执行器的 `runner.js:46` 无条件携带原任务 id。当前省略完成端口的确认调用在 `tests/integration/restore/800-pending-persist-restart.test.js:15–26`，夹具用它绕开正式成功统计。`restore/service.js:26,38,46` 的无跟踪分支也缺生产入口，正式装配 `wiring/restore-domain.js:38–43` 始终注入 `pending` 且 `beginBatch` 总返回 id。以上为同一接口收口问题。`verify-readers` 的末行通过，调用链仍暴露这些只写数据和无生产分支。

六个根因按 r1 锁定池计数，F-01、F-03、F-05 关闭，F-02、F-04、F-06 保留。W-01 已校准。候选代码、测试和账目均未修改。视觉与交互依据组件源码和定向方法实跑，未执行构建、全量产品测试、e2e 或 Playwright。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 3
