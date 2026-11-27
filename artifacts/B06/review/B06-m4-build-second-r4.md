SECOND_REVIEW_FULL: FAIL/1

# B06 M4 施工终审 r4

## 派单越界检查

派单越界检查：无。派单列出 F-02、T3 改动及直连消费的核验对象，范围块与报告写入授权一致。

## 1. F-02 与原样探针

原样运行 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r3-probe.mjs` 和 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r2-probe.mjs`，分别为 `0 pass / 2 fail` 与 `1 pass / 3 fail`。这些探针保留旧反例断言，下面以实际打印行为和正向仓内用例判断。

| 探针 | T3 实测 |
|---|---|
| `REUSED_ACTIVE` | 9702 回执 `task_exists`、`taskId=1`，任务仍 `running`；`exposed=[]`、`published=0`。旧脚本的 `rows` 末列以 `x.batch_id !== null` 计算，T3 列不存在时 `undefined !== null` 也为真。此列不用于判断任务表结构。 |
| `DEFERRED_MEMBER` | `waiting=[9802]`、回执 `source_deferred`、`scheduled=1`、`exposed=[]`。原探针遇旧断言即停止，恢复入队与 400 释放另由正向用例实跑。 |
| `RETRY_BACKOFF` | 9302 为 `failed`，重试排程 1；`exposed=[]`、`published=0`。 |
| `REOPEN_READY` | 9402 仍 `running`；原持有者与新连接重建装配的可见清单均为空。 |
| `CONFIRM_COLLISION`、`DIRECT_CHILD` | 实际 `-1.png` 路径仍与历史、面板一致，跨筛选直接提交旧正向断言通过。 |

`restore/service.js:26–47` 对已受理且确有后续工作的选择，经 `restore/pending.js:99–111` 登记 `restore_batch_member`。`pending.js:54–70,114–126` 共用同一门槛，`download/repository.js:201–219` 查正式任务在办三态与 `download_deferred.active=1`。`download/domain.js:73–75,103,119` 将实际等待行释放、执行结束和画师任务终止送到 `pending.onTaskSettled`。`deferred-request.js:33` 回传 `dropDeferred` 的结果，仓储只对真正释放的行返回成功。`030` 迁移及 `download_task` 的写入和读取均已移除 `batch_id`，由 §4 的独立 PRAGMA 一并验证。

T3 在单次提交、同卡复用及来源等待的已知反例上成立。既有的跨作品等键复用及重叠提交联动见 §4。

## 2. T3 改动与直接消费方回归

按 CSV `test` 拆分去重，`node --test --test-concurrency=2 --test-reporter=spec` 运行 16 件文件，`27 pass / 0 fail / 0 skipped`。`799-pending-nonblocking.test.js:13,41,66,101,130` 五例独立过，覆盖新任务、退避、同临时库新连接重新装配、同卡任务复用和来源等待；`:178–190,221–226` 正向验来源等待恢复入队期仍拦截、完成或 400 永久释放后展示及发布。800 重建验证待确认字节、旋转与正式完成。这里的重建是持久库与新领域装配测试。

用 `node --test --test-concurrency=4 --test-reporter=spec` 运行下载单元和集成的 `708/713/716/717/718/719/720/726/732/733/735/736/738/739/1066/1070` 前缀，加 `tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/integration/waterfall/view.test.js`、`tests/unit/web/store.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。71 件文件，`159 pass / 0 fail / 0 skipped`。含 `tests/integration/download/726-card-content-key.test.js:117` 的正式跨作品等键去重语义和 `1066-temporary-source-wait.test.js` 的等待恢复。单独运行的既有测试没有把跨作品回执接入补回批次。

新增临时审核探针 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r4-probe.mjs`，`2 pass / 0 fail`。探针断言当前的实际行为，复现两条提前展示路径，见 §4。使用正常补回 HTTP 端点、真实下载受理与执行、临时 SQLite 和可控取件。下载任务的实时状态、HTTP 列表和持久成员表均在同一实跑内读取。

## 3. 账目、快照、指纹与门禁

**PASS（机械核验）。** 核对 16 行的 `id/loc/ev(test)/status/depends`，逐锚点回读，得到 `FILL_KEYS=74 ROWS=16 FIELD_DIFF=0 LOCS=60 LOC_BAD=0`。795 管理记录导入段仍归 `@B07`。799 的锚点覆盖 `restore_batch_member` DDL、补回受理、在途查询、结算与清单读取。

相对 `D:/tmp/b06-m4/baseline.json` 逐路径重算 SHA-256，`BASE=898 CUR=928 added=30 modified=21 removed=0`。增删改路径集合与 r3 一致。`node D:/tmp/b05-fp.cjs` 实得 `FILE=927 BYTES=65254 SHA=d80c4e7f8942d3d41531293b3434da0ecc62d805c6acc1b7783c266f4704f004`。

| 文件 | 独立 SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `b8567400e650b08f79f655e1065bb8f1c5a0ebd7624c8c6f0db6a1640691ea46` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `5a72a6997abf3d7ee7de14e595d5d997a0746bd115fb0ce436bf4dd7758ceba0` |
| `artifacts/B06/m4/contract-snapshot.json` | `e6b25ec220c9c01ebf1148acb99d4331a9b205d8a442079f7f6ccaa0d93f109d` |

`node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r4-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 得 `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`，新文件与候选快照哈希相同。规定代码后缀扫描 `CODE_COUNT=0`。`main.js=19977 B`、`store.js=16469 B`、`pending.js=8959 B`、`repository.js=11070 B`、`runner.js=3849 B`、下载 `service.js=11481 B`。

| 独立命令 | exit 与末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0` · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `0` · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `0` · `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `0` · `PASS ZERO-READER keys=1455` |

## 4. 模块职责与根因结论

以 r3、r4 快照差异定位 T3 改动，再回到导出及生产消费方核对职责。

| T3 模块 | 消费方及共灭职责 |
|---|---|
| `src/server/download/repository.js` | 下载服务、执行器和读模型通过仓储方法读取及结算任务。撤掉下载任务及来源等待的存取，状态、回执关联、在办查询与历史一起失效。`isCardInFlight` 已有生产注入消费者，其查询身份与真实受理身份的偏差见 F-02。 |
| `src/server/download/service.js`、`runner.js` | 下载服务为显式入口和来源等待器提供受理，撤掉受理则解析、去重和发单共灭。执行器由 worker 装配，撤掉执行则取件结算、失败排程和待确认交接通知共灭。T3 两者都移除了批次 id。 |
| `src/server/download/domain.js` | 组合层装配下载服务、仓储、执行器和等待器。失去生产下载装配时，受理、执行、等待与终止的默认依赖接线一并失效。等待通知为一次真实释放后的窄回调。 |
| `src/server/restore/service.js` | `restore/routes.js:18` 调 `download`。撤掉选中项补回受理，身份校验、档位与旋转恢复、发单与已受理成员登记一并失效。 |
| `src/server/restore/pending.js` | 补回服务登记批次，下载域交接候选和发结算通知，HTTP 读候选并处置。撤掉待确认生命周期，同批展示、内容读取、三类处置与移除清理共灭。它经公开查询取下载状态，经公开写盘接口保存文件。 |
| `src/server/wiring/download-domain.js`、`restore-domain.js` | 主程序和相邻组合层消费。撤掉任一组合职责，该层内下载与补回的生产回调装配或补回三个部件的注入会同时失效。批次成员表仍由补回域单独写入。 |
| `030_download_task_request_identity.sql`、`031_restore_pending.sql` | `db.js` 迁移入口消费。撤去相应存储契约，任务请求与错误持久化、待确认结果及批次成员持久化各随所属表失效。 |

T3 无新增 `extends`。六处 `@state-holder` 与 r3 快照完全一致，仍在 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`。`registeringBatches` 在 `createPendingRestore` 工厂内建立，`beginBatch/endBatch` 改写、`isBatchHeld/batchIdFor` 读取，用于请求仍在逐项受理的窗口。受理后的成员状态来自数据库。新增接口 `addBatchMember`、`isCardInFlight` 以及 `deferred.release` 的布尔结果都有生产消费者。`PRAGMA table_info(download_task)` 实测 `taskBatchColumn:false`。

### 阻断根因（1 项）

**F-02 · 需求义务缺失与跨层契约断裂（seq 799 / GM-267）。批次存下所选卡片，丢失下载实际受理的依赖关系。** `GM_F12.json:1` 与 `GENERAL_LOCKED.json:76` 要求一批操作结束后集中审核。T3 的新建、同卡在办、来源等待和重建均修复了上一轮具体反例，但下面两条实际消费路径仍会在有已受理成员未结束时放行。

- **跨作品等键去重漏等实际任务。** `src/server/download/service.js:176–177` 通过版本/内容去重复用原任务，`src/server/download/repository.js:97–114` 与 `src/server/download/version-identity.js:12–17` 明确允许另一作品的同内容键命中。`src/server/restore/service.js:37–40` 收到 `task_exists` 与真实任务 id，持久成员只写所选 `workId/pageKey`。`src/server/download/repository.js:201–219` 仅按所选作品查任务与等源等待，`src/server/restore/pending.js:54–70` 因而会提前释放。探针一次提交 9711、9712，9712 真正复用 9713 的在办任务，实得 `CROSS_WORK_REUSE {"receipt":{"workId":9712,"pageKey":"p0","created":false,"reason":"task_exists","taskId":1},"rows":[[9713,"running"],[9711,"aborted"]],"waitingBySelectedCard":false,"waitingByActualTaskCard":true,"exposed":[9711],"members":[],"taskBatchColumn":false}`。9713 随后在同一探针中完成。
- **重叠手动提交只等最新批次。** `src/web/restore/RestoreMissingList.vue:20,97–108` 提交响应后解除 `busy`，补回候选按 `src/server/restore/missing.js:5–9` 的图库状态显示，用户可再次选中尚在取件的图片。`src/server/restore/pending.js:73–84,156–167` 将候选只关联一个批次，已登记后取最后一条成员关系。`pending.js:123–126` 只用该批次过滤，即使另一批还依赖同一次取件。探针从同一个客户端先提交 `[9721,9722]`，再提交 `[9721,9723]`，9721 返回同一个真实任务 id，两批的成员表都登记 9721。将 9723 完成、9721 转待确认而保持 9722 继续取件，实得 `OVERLAP_BATCHES {"sameTask":true,"assignedTo":"second","remainingInFirst":[9721,9722],"tasks":[[9721,"aborted"],[9722,"running"],[9723,"completed"]],"exposed":[9721]}`。第一批仍未结束，其待审核结果已出现。

两条复现归并为一个 F-02，批次判据未贯通实际受理任务与其全部提交的关系。本轮锁定一项，`PASS 0 / FAIL 1`。门禁、账目和前轮已关闭根因维持实测结果。验证范围为定向 Node 用例、四条校验器和本机探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R4: PASS 0 / FAIL 1
