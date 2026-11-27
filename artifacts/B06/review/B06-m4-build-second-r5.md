SECOND_REVIEW_FULL: FAIL/1

# B06 M4 施工终审 r5

## 派单越界检查

派单越界检查：无。派单核验 F-02、T4 改动及其直接消费方。范围块的批次、seq 和报告目录与授权一致。

## 1. F-02 闭环与独立探针

保留并原样运行 `D:/tmp/b06-m4/review-r4-probe.mjs`、`review-r3-probe.mjs` 与 `review-r2-probe.mjs`。r4 两处分别因旧 `isCardInFlight` 接口和旧 `restore_pending.batch_id` SQL 终止，退出 1。r3 输出 `REUSED_ACTIVE exposed=[], published=0` 及 `DEFERRED_MEMBER waiting=[9802], exposed=[]`，旧反例断言使其退出 1。r2 输出 `RETRY_BACKOFF exposed=[], published=0`、`REOPEN_READY oldVisible=[], newVisible=[]`，确认冲突的 `saved/historyPath/panelPath` 同为 `-1.png`，`DIRECT_CHILD` 正向断言通过。r2 的三处旧反例断言使其退出 1。

正式受理 `restore/service.js:32–41` 将真实回执 id 写入 `restore_batch_member`（`pending.js:133–141`）；在途检查 `download/repository.js:201–228` 沿 `task_id` 命中跨作品复用任务，并能读所选卡片的等待行。`pending.js:67–111,153–156,211–214` 以实际任务或卡片关联所有批次。候选的可见性查询和结算通知都使用这一关系表，不再从 `restore_pending` 读单一批次列。最新接口下的独立结果及两段联动见下文。

在 `D:/tmp/b06-m4/review-r5-probe.mjs` 以当前接口重复旧两个场景，正常提交与查看使用本机 HTTP，下载受理、去重、执行、批次持久化均用候选代码。探针控制取件时点并查实际任务行、成员行和清单。

- `CROSS_WORK_REUSE_R5` 中所选 9712 复用 9713 的 `taskId=1`，回执与持久成员 `task_id=1` 相同。卡片身份查询为 `false`，带实际任务 id 为 `true`。9713 仍 `running` 时 `exposed=[]`、`published=0`。完成后 `CROSS_WORK_SETTLED {"released":[9711],"published":1}`。
- `OVERLAP_BATCHES_R5` 中同一个实际任务在两个批次各有成员行，9723 已完成而 9722 仍 `running` 时 `exposed=[]`、`published=0`。最后一批结束时 `OVERLAP_BATCHES_SETTLED {"released":[9721],"published":1}`。临时库 `PRAGMA table_info` 证实 `download_task` 与 `restore_pending` 都没有 `batch_id`。

这两条 r4 反例已修复。来源等待转为跨作品复用时，真实任务 id 仍没写入批次，F-02 见 §4。

## 2. T4 改动与直接消费方回归

按 CSV `test` 字段拆分去重后运行 `node --test --test-concurrency=2 --test-reporter=spec`，16 件文件 `29 pass / 0 fail / 0 skipped`。含 `799-pending-nonblocking.test.js:229,281` 新增的两个正向用例，以及同卡复用、等待恢复成同卡新任务、永久来源失败、退避和新连接重建。重建验证使用同一临时 SQLite 库与新装配。

使用 `node --test --test-concurrency=4 --test-reporter=spec` 另跑 `tests/unit/download`、`tests/integration/download` 内 `708/713/716/717/718/719/720/726/728/732/733/735/736/738/739/1066/1070` 前缀的 `.test.js/.test.mjs`，加 `tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/integration/waterfall/view.test.js`、`tests/unit/web/store.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。实得 `DIRECT_FILES=75`、`165 pass / 0 fail / 0 skipped`。

独立运行 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r5-probe.mjs` 得 `3 pass / 0 fail`。两个正向场景见 §1。来源恢复后跨作品复用的子测试断言候选当前输出，用来复现 §4 的阻断。该子测试用候选的 `createDeferredRequests`、`retryDeferred`、补回服务、仓储和执行器，来源暂不可用与恢复由夹具控制，等待行释放回调与 `download/domain.js:73–75` 同样负责发送结算信号。

## 3. 账目、快照、指纹与门禁

**PASS（机械核验）。** 逐行核对两个账目的 `id/loc/ev(test)/status/depends`、锚点有效性和证据文件。结果 `FILL_KEYS=74 ROWS=16 FIELD_DIFF=0 LOCS=61 LOC_BAD=0 MISSING_EV=0`。795 的管理记录导入段仍归 `@B07`。799 包含实际成员登记、在途查询、可见性判断、模型交接、路由及 DDL 的锚点。

按 `D:/tmp/b06-m4/baseline.json` 的路径集重算 `src/**`、`tests/**` 和 `artifacts/B06/fill.json` SHA-256，结果 `BASE=898 CUR=928 added=30 modified=21 removed=0`，路径集合与 r4 相同。`node D:/tmp/b05-fp.cjs` 实得 `FILE=927 BYTES=65254 SHA=38803f34085d63914eca6244862630905daba31aaca9575e3938db77f477d8ed`。

| 文件 | 独立 SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `1741814ac9f3817c2dffa38ccc1ed4823d01eec69a10bc79fcd93cfb45443829` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `96b9438d2a1fcbf51ea754e40e67c1c5ec5deef76e387e154437542fff5dc2de` |
| `artifacts/B06/m4/contract-snapshot.json` | `a18738123e0dce0c258629c1ee6f80746ad56de7589e54ffb82c224c9e623d98` |

`node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r5-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 得 `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`，与提交的快照字节一致。后缀扫描 `CODE_COUNT=0`。`main.js=19977 B`、`store.js=16469 B`、`pending.js=9865 B`、`repository.js=11299 B`、补回 `service.js=2608 B`。

| 独立命令 | exit 与末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0` · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `0` · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `0` · `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `0` · `PASS ZERO-READER keys=1455` |

## 4. 模块职责与根因结论

以 r4 与 r5 快照定位 T4 文件，再核导出与生产调用方。补回夹具及 800 恢复测试的窄查询注入也改用 `isMemberInFlight`，随定向用例实跑。

| T4 模块 | 实际消费与共灭职责 |
|---|---|
| `src/server/download/repository.js` | 下载服务、执行器、读模型与生产装配消费。撤去任务及等待事实仓储，回执身份、状态、在途查询和历史失去权威读写。新增查询由补回域注入消费，具体联动缺口见 F-02。 |
| `src/server/download/domain.js` | 下载组合层消费。在下载受理、队列、来源等待、终止与回执查询失去生产接线时，相关默认依赖一起失效。原结算信号仍由执行结束、实际等待行释放及终止路径使用。 |
| `src/server/restore/service.js` | `restore/routes.js:18` 消费手动补回受理。撤去受理，清单身份校验、档位角度还原、提交与原始回执登记一起失效。 |
| `src/server/restore/pending.js` | 补回服务登记成员，下载域交接结果与结算，路由读取候选并处置。撤去待确认生命周期，成批展示、预览、保存、删除、重试和画师清理共灭。待确认端从已导出签名和注入回调取下载事实。 |
| `src/server/wiring/download-domain.js` 与 `restore-domain.js` | 主程序和相邻组合层消费。撤去任一组合职责，其所属默认工厂和跨域回调接线一起失效。`isMemberInFlight` 保持内部装配接口。 |
| `src/server/db/migrations/031_restore_pending.sql` | 迁移入口消费，现提供待确认字节记录及批次成员持久化。撤去迁移，成员关系及候选状态无法落库。`restore_pending.batch_id` 旧单列已删。 |

T4 无新增 `extends`。重导快照的六处 `@state-holder` 与 r4 相同，位于 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`。`registeringBatches` 位于工厂实例，`beginBatch/endBatch` 写、`isBatchHeld/batchIdsFor` 读，用于提交未完成的登记窗口。受理后的关联读写在 `restore_batch_member`。本轮没有新增未登记模块级可变状态。

### 阻断根因（1 项）

**F-02 · 需求义务缺失与跨层契约断裂（seq 799 / GM-267）。来源等待转正式受理时，补回批次没接到新的实际任务 id。** 需求原件 `GM_F12.json:1` 和 `GENERAL_LOCKED.json:76` 要求一批操作结束后集中审核。首次提交时，`src/server/restore/service.js:37–41` 将 `source_deferred` 成员写为 `task_id=NULL`。恢复后 `src/server/download/deferred-request.js:14–23` 调 `retryDeferred`，`src/server/download/service.js:176–177,218–228` 以正式去重入口返回 `task_exists` 和复用的另一作品任务，随后释放等待行。`src/server/download/domain.js:73–75` 只发结算通知，既有等待回调仅消费 `retry_superseded`，这条恢复路径不会更新批次成员的任务 id。`src/server/download/repository.js:201–228` 因此错过复用的任务，`src/server/restore/pending.js:93–111,153–156` 清理成员并提前发布候选。

同一补回请求中，9811 先成为待确认候选，9812 等来源，9813 的等键下载仍在运行。等待期间清单为空。来源转为可用后，执行真实等待回调，9812 正式复用 9813 的任务，再读 HTTP 清单与 SQLite，实得 `DEFERRED_CROSS_WORK_REUSE {"initial":"source_deferred","memberTaskIdBeforeRecovery":null,"retry":"task_exists","reusedTaskId":1,"reusedTaskStatus":"running","deferred":[],"membersAfterRecovery":0,"exposed":[9811],"published":1}`。随后该任务正常完成。运行命令及临时夹具范围详见 §2。该场景是 T4 的实际任务关联与既有等待恢复的直接组合，归入唯一的 F-02。

本轮锁定一项，`PASS 0 / FAIL 1`。此前已关闭的 F-01、F-03、F-04、F-05、F-06 无实锤联动回归。验证范围为定向 Node 用例、四条校验器与本机探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R5: PASS 0 / FAIL 1
