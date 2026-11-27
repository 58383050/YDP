SECOND_REVIEW_FULL: FAIL/1

# B06 M4 施工终审 r3

## 派单越界检查

派单越界检查：无。工作内容为 F-02、F-04、F-06 与 T2 直连回归的核验。实现细节为被审对象，批次、seq 和写入范围一致。

## 1. F-02、F-04、F-06 逐项闭环

原件 `02_现行规则原件_已修正/GM_F12.json:1` 与 `GENERAL_LOCKED.json:76` 仍是 seq 798、799 的判据。本轮只复核 r2 保留的根因及 T2 直连行为。

原样运行 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r2-probe.mjs`，`exit 1`，`1 pass / 3 fail`。三处断言写的是 r2 的旧缺陷，故应由新候选改写实际输出。原探针原件保留，正向再跑仓内对应回归。

| 原探针 | r3 实际输出与判断 |
|---|---|
| `RETRY_BACKOFF` | `rows=[[9301,"aborted",null],[9302,"failed","download_http_503"]]`，`deferredRetry=1`、`exposed=[]`、`published=0`。旧断言期望提前出现 `[9301]`，现已反转。 |
| `REOPEN_READY` | `tasks=[[9401,"aborted"],[9402,"running"]]`、`oldVisible=[]`、`newVisible=[]`。新 SQLite 连接与新生产装配均持久地拦截该批。 |
| `CONFIRM_COLLISION` | `saved=historyPath=panelPath="画师甲/9501 p0 画师甲-1.png"`，`historySize=savedByteCount=20`，`originalByteCount=6117`、`completed=2`。旧断言期望历史保留原名，现已反转。 |
| `DIRECT_CHILD` | 一次 POST 含跨筛选选中的 `workId=1,2`，无确认弹窗，提交后选择清空、重新加载。原正向断言通过。 |

**F-02，r2 两个具体反例已消除。** `restore/service.js:26–45` 给同一提交里的新任务传 UUID，`download/service.js:152,179` → `download/repository.js:41–70` 持久化；`download/runner.js:44–54` → `restore/pending.js:126–147` 记录异常候选所属批次。`restore/pending.js:53–64,89–96` 调持久在办查询，`download/repository.js:202–209` 复用同模块的 `ACTIVE`，由 `download/task-status.js:3` 的 `pending/running/failed` 提供。799 仓内三例通过，涵盖运行中不提前、退避后真完成才放行、重新装配时保持拦截。T2 与既有受理分支的联动反证见 §4。

**F-04 PASS。** `restore/pending.js:164–184` 从写盘结果取实际 `placed.fileRelPath` 及 `fileSize`，经 `wiring/download-domain.js:33`、`download/domain.js:109` 到 `download/repository.js:183–200`，一次回写完成状态、实际路径和字节数。读端 `download/repository.js:285–290` 与 `download/panel.js:6–16,34–37` 指向同一任务行。仓内 `798-pending-confirm.test.js:78` 的同名碰撞例和 800 重建后确认例通过。

**F-06 PASS（r2 锁定问题）。** `031_restore_pending.sql:5–21`、`restore/pending.js:132–146` 与 `download/runner.js:44–55` 已去除旧的 `content_key/created_at` 及只写 DTO 值；`pending.js:176` 的 `placed.contentKey` 是图库登记实际读取的摘要。`runner.js:112` 无参通知，装配到 `pending.onTaskSettled()`。`pending.js:179–183` 无条件走完成端口，`restore/service.js:26,45` 无条件登记和结束批次。仓内 800 用例以真实 `completeConfirmed` 回调验证完成，未保留 r2 的夹具绕过路径。

## 2. T2 改动与直接消费方回归

按 CSV `test` 列拆分去重，运行 `node --test --test-concurrency=2 --test-reporter=spec`，16 件文件、`25 pass / 0 fail / 0 skipped`。包括 T2 新增的 798 同名碰撞、799 自动重试退避和重新装配三项。799 的重建用例在同一临时库上新开连接和生产工厂，检查重新装配时的读取门槛。800 另查重建待确认持有者后从持久字节确认保存、保存 `.rot` 并计完成。本轮没有重启整套应用。

以 `node --test --test-concurrency=4 --test-reporter=spec` 运行下载单元与集成的 `708/713/716/717/718/719/720/726/732/733/735/736/738/739/1066/1070`，另加 `tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/integration/waterfall/view.test.js`、`tests/unit/web/store.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。71 件文件实得 `159 pass / 0 fail / 0 skipped`，覆盖既有下载去重、暂不可用选源、重启恢复、原图占位、运行面板、图库联动与 SSE 分发。

独立临时探针 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r3-probe.mjs` 实得 `2 pass / 0 fail`。探针断言候选的实际行为，用来复现 §4 的两条失败路径。只使用临时 SQLite、生成图和本地 HTTP，取件与来源响应均由夹具控制。

## 3. 账目、快照、指纹与门禁

**PASS（机械核验）。** 对 16 行逐项核对 `id/loc/ev(test)/status/depends` 及锚点，`FILL_KEYS=74 ROWS=16 FIELD_DIFF=0 LOCS=59 LOC_BAD=0`，证据文件均存在。795 管理记录导入段仍是 `待依赖 @B07`。

逐件重算 `src/**`、`tests/**`、`artifacts/B06/fill.json` SHA-256 与 `D:/tmp/b06-m4/baseline.json` 比较，`BASE=898 CUR=928 added=30 modified=21 removed=0`。路径集合与已记录的 r2 一致。`node D:/tmp/b05-fp.cjs` 得 `FILE=927 BYTES=65254 SHA=90892917bad386c590e6cffb23fca9ee47b0f7d1d2333e9ea0a8e38590bc64ba`，与申报一致。

| 文件 | 独立 SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `c299047c22d23bc3225771733003787c0f6d40346e8902bff8af0542058c2c4e` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `4f884f265251d67f326b90de442ee21c0ebf8c44bbc7cbdcde94a3f28add9fad` |
| `artifacts/B06/m4/contract-snapshot.json` | `2a060bb7403a33de99981367b3a74aa67e80cd78e7a0ac958828e7f9326518dc` |

`node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r3-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 得 `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`，新输出与候选快照哈希相同。代码后缀扫描 `CODE_COUNT=0`，关键实际字节 `main.js=19977`、`store.js=16469`、`pending.js=7828`、`repository.js=10531`、`runner.js=3887`、下载 `service.js=11518`。

| 独立命令 | exit 与末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0` · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `0` · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `0` · `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `0` · `PASS ZERO-READER keys=1454` |

## 4. 模块职责与根因结论

以 r2 与 r3 快照对照定位源码差异，逐一读取下列模块及生产调用方。快照只用于定位。`download/domain.js` 与 `wiring/download-domain.js` 的连接随生产路径核对。

| T2 模块 | 实际消费与共灭职责 |
|---|---|
| `src/server/download/repository.js` | `download/service.js`、`runner.js`、`read-model.js` 和域工厂消费仓储。移走下载任务事实存取，任务结算、在办查询、实际路径及历史查询一起失效。`isBatchActive` 是下载域的公开布尔查询，补回端不读取下载表。 |
| `src/server/download/runner.js` | `worker.js` 调工厂。移走正式执行循环，领取、普通失败退避、异常字节交接 DTO 和结算通知一起失效。`onTaskSettled` 已收成无参信号。 |
| `src/server/download/service.js` | `domain.js` 注入 `requestCard/retryDeferred` 给显式入口及来源等待器。移走下载受理，解析身份、去重、入队及来源暂不可用后重新受理一起失效。T2 新增批次路由仅接到其中的新建路径。 |
| `src/server/restore/pending.js` | 补回路由消费清单、预览及处置，补回提交消费登记同步点，下载域消费接管和结算通知。移走待确认结果生命周期，各操作及成批展示一并失效。两 Set 仅在实例中记录请求登记中和待发变更，未作为重启后的状态来源。 |
| `src/server/restore/service.js` | `restore/routes.js:18` 消费 `download`。移走手动补回受理，清单内身份筛验、已知档位/角度恢复、批次登记和受理回执一并失效。 |
| `src/server/wiring/restore-domain.js` | `wiring/download-domain.js` 消费装配。移走这一组合，清单、人工补回提交和待确认接口都失去默认生产依赖。`isBatchActive/completeTask` 经闭包注入，没有新增外层公开入口。 |
| `030_download_task_request_identity.sql`、`031_restore_pending.sql` | 迁移入口应用两个存储契约，分别持久化下载请求/执行事实和待确认事实。两侧均读取 `batch_id` 进行对应批次查询，确认路径字段最终由同一正式任务仓储写入。 |

T2 无新增 `extends`。六处 `@state-holder` 与 r2 快照完全相同，分别位于 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`。新增 `registeringBatches` 与 `pendingPublishBatches` 位于 `createPendingRestore` 闭包，读者 `isBatchHeld/flushSettledBatches`，写者 `beginBatch/endBatch/intake/flushSettledBatches`。`store.js` 仍是既有豁免持有者，T2 未增模块级可变状态。

### 阻断根因（1 项）

**F-02 · 需求义务缺失及跨层契约断裂（seq 799 / GM-267）。批次完成门槛漏掉已受理的有效成员。** `src/server/restore/service.js:29–38` 将勾选项逐条交给下载受理。T2 只在新建 `download_task` 时写 `batch_id`。`src/server/download/service.js:176–179` 复用既有在办任务时直接返回任务，批次失去这条选择与该任务的关联。`src/server/download/repository.js:202–209` 只查当前 UUID 下的正式任务，`src/server/restore/pending.js:84–96` 因此释放已转待确认的另一张图。补回入口在 `restore/missing.js:5–9` 按图库状态出候选，正常下载尚未落盘时仍可被用户选中。清单由 `src/web/restore/RestorePanel.vue:57,72–76` 随事件重取并显示。

- **复用在办任务。** 从正常下载入口先受理 9702，控制取件继续运行，再通过一次正常补回 POST 选中 9701、9702。两个都被下载域受理，其中 9702 回执指回已有任务。探针实得 `REUSED_ACTIVE {"rows":[[9702,"running",false],[9701,"aborted",true]],"receipt":{"workId":9702,"pageKey":"p0","created":false,"reason":"task_exists","taskId":1},"exposed":[9701],"published":1}`。9702 随后正常完成，说明提前放行发生在任务还活跃时。r2 使用 `restore/service.js:37–38` 的任务回执 id 登记同批成员，本轮替换后失去这条可达联动。
- **来源暂不可用的已受理项。** `src/server/download/service.js:218–225` 调 `deferred.hold` 时未透传批次，`src/server/db/migrations/029_download_deferred.sql:3–10` 的持久等待行也无该事实。`src/server/download/deferred-request.js:14–20,34–37` 会从持久行自动重新受理。探针以两条真实受理分支提交，模拟 9802 来源暂不可用，实得 `DEFERRED_MEMBER {"waiting":[9802],"receipt":{"workId":9802,"pageKey":"p0","created":false,"reason":"source_deferred","taskId":null},"exposed":[9801],"scheduled":1}`。执行真实等待回调恢复来源后，`DEFERRED_ADMISSION {"workId":9802,"status":"pending","batchId":null}`。这一成员既在等待时漏计，恢复后仍无法被同批查询关联。

两条路径都是同一批次成员事实缺失，合计一个根因。F-02 已连续三轮保留，记录 `REVIEW.md:43` §4.1 的熔断触发。本轮 F-04、F-06 关闭，按锁定三项计 `PASS 2 / FAIL 1`。本轮执行范围为定向 Node 用例与本机探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R3: PASS 2 / FAIL 1
