SECOND_REVIEW_FULL: PASS/0

# B06 M4 施工终审 r6

## 派单越界检查

派单越界检查：无。F-02、T5 改动及其直接消费方均为核验对象，批次、seq 和报告目录与范围块及写入授权一致。

## 1. F-02 生产装配与运行证据

**PASS。** `GM_F12.json:1` 与 `GENERAL_LOCKED.json:76` 将集中审核安排在该批操作结束后。生产路径 `src/server/wiring/download-domain.js:35–45` 向 `createDownloadDomain` 注入 `restore.pending.bindMemberTask`，`src/server/download/domain.js:51,73–84` 将回调传给 `createDownloadUnitService`，并将 `retryDeferred` 交给来源等待调度。`src/server/download/service.js:226–232` 先从正式受理回执取实际 `task.id`，调用绑定，再释放等待行。`src/server/restore/pending.js:149–156` 更新所有同一卡片尚无任务 id 的成员。等待行实际释放后由 `download/domain.js:75–77` 通知 `onTaskSettled`，`pending.js:54–64,93–112,162–165` 经 `download/repository.js:201–228` 按实际任务状态判断何时放行。

独立运行 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r6-probe.mjs` 得 `1 pass / 0 fail`。探针调用生产 `createDownloadWiring(...).start()`、正常下载请求及补回提交服务，等待生产定时器自动恢复。源站响应和取件使用测试数据。与仓内 `799-cross-work-reuse.test.js:171–212` 的接线测试相比，这里由真实等待计时器触发自动恢复，并一直走到下载端完成和发布。临时 SQLite 触发器在等待行 `active` 从 1 变为 0 时记录实际成员 id，由此直接验证写入顺序。

```text
R6_PRODUCTION_WAIT_REUSE {"waitingLookups":2,"before":null,"atRelease":1,"after":1,"expectedTaskId":1,"actualStatus":"running","remainingWaits":0,"newTaskCreatedForAlias":false,"exposed":[],"published":0,"transferCount":2}
R6_PRODUCTION_SETTLED {"status":"completed","exposed":[9831],"published":1}
```

9832 从等待恢复时复用 9833 的在办任务。任务 1 在等待行释放时已绑定，清单和通知仍为空。9833 完成后，待确认作品 9831 集中出现且只发布一次通知。生产回调负责补回成员事实，下载服务仍不读写补回表。

原样复跑 `D:/tmp/b06-m4/review-r5-probe.mjs`，`3 pass / 0 fail`。该旧探针手工构造 `createDownloadUnitService` 时省略回调，继续复现旧断言 `membersAfterRecovery=0 / exposed=[9811] / published=1`。其结果只说明该独立夹具缺生产注入。闭环判定取上述生产自动重试实测。

## 2. T5 改动与直接消费方回归

**PASS。** 从 16 行 CSV 的 `test` 列拆出 17 个唯一用例文件，运行 `node --test --test-concurrency=2 --test-reporter=spec`，实得 `30 pass / 0 fail / 0 skipped`、`EV_EXIT=0`。拆出的 `799-cross-work-reuse.test.js` 三例覆盖直接跨作品复用、重叠批次、恢复后跨作品复用。`799-pending-nonblocking.test.js` 覆盖普通混合批次、失败退避、新连接重建、同卡复用和来源等待的恢复与 400 释放。799 两份文件均在该行账目中。

另用 `node --test --test-concurrency=4 --test-reporter=spec` 运行下载集成及单元中 `708/713/716/717/718/719/720/726/728/732/733/735/736/738/739/1066/1070` 前缀的文件，另加 `tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/integration/waterfall/view.test.js`、`tests/unit/web/store.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。共 `DIRECT_FILES=75`，`165 pass / 0 fail / 0 skipped`、`DIRECT_EXIT=0`。原有下载去重、等待释放、进度、确认入库和持久恢复的直连路径均有回归覆盖。实际自动恢复与发布的独立证据见 §1。

## 3. 账目、快照、指纹与门禁

**PASS。** 核对 16 行 `id/loc/ev(test)/status/depends`、实现锚点有效性与引用文件存在性，得 `FILL_KEYS=74 ROWS=16 FIELD_DIFF=0 LOCS=63 LOC_BAD=0 MISSING_EV=0`。795 的管理记录导入段仍为 `待依赖 @B07`，其余 15 行保留已实现。799 锚点已含 `pending.js:149` 绑定持久成员和 `download/service.js:228` 的正式回执分支。

以 `D:/tmp/b06-m4/baseline.json` 为路径与 SHA-256 基准，独立重算 `src/**`、`tests/**` 和 `artifacts/B06/fill.json`，得 `BASE=898 CUR=929 added=31 modified=21 removed=0`。增删改集合相较 r5 只多新增 `tests/integration/restore/799-cross-work-reuse.test.js`。`node D:/tmp/b05-fp.cjs` 实得 `FILE=928 BYTES=65336 SHA=79879d9c89dfb76873f9af1ad51c09910e783c3967860e015a7291bf82956ac3`。

| 文件 | SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `a550b5b7a3f39d4877c1d769707c457916ad33400952ee7841306e9b35c6b3f9` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `34db71fa18d2d2e49da209b86559fed31b03438ebf3b82186b3f6b5e6b142144` |
| `artifacts/B06/m4/contract-snapshot.json` | `bdce29172efa8641f0d9bb278f49a83b683af693b7e3d71e1efb511267f51249` |

`node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r6-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 得 `SNAPSHOT modules=335 seq=112/16 missing=0 state=6`，生成结果与提交快照同哈希。按规定代码后缀扫描得 `CODE_COUNT=0`。关键实测字节 `main.js=19977`、`pending.js=10108`、下载 `service.js=11667`、`799-cross-work-reuse.test.js=10027`、`799-pending-nonblocking.test.js=10410`、`repository.js=11299`、`store.js=16469`。

| 独立命令 | exit 与末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0` · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `0` · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `0` · `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `0` · `PASS ZERO-READER keys=1456` |

## 4. 模块职责与根因结论

对照 r5、r6 归属快照定位 T5 源码变化，再回读导出和消费方。

| T5 模块 | 实际消费与共灭职责 |
|---|---|
| `src/server/download/service.js` | `download/domain.js` 取 `requestCard` 和 `retryDeferred`。撤去下载受理，正式选源、去重、发单、等待释放与正式回执通知一并失效。回调交付驼峰字段，服务只处理本域受理回执。 |
| `src/server/download/domain.js` | 生产 `wiring/download-domain.js` 组装，`1066-response-bound-version-race.test.js` 可独立构造。撤去下载域装配，下载受理、执行、等待调度、历史及终止的默认依赖接线随之失效。T5 只转交正式受理回调。 |
| `src/server/wiring/download-domain.js` | `main.js` 使用生产装配。撤去联合装配，图库和下载域注入补回工厂、批次在途查询、完成回抄及待确认交接的接线同时失效。绑定方法留在补回接口，通过装配回调消费。 |
| `src/server/restore/pending.js` | 补回受理登记成员，下载装配消费 `bindMemberTask` 和结算，路由消费候选列表、预览及处置。撤去待确认生命周期，暂存、成员绑定、批次放行及人工处置一并失效。`restore_batch_member` 仍只有该模块写入。 |
| `tests/integration/restore/799-cross-work-reuse.test.js`、`799-pending-nonblocking.test.js`、`_fixture.js` | 799 两份文件分别验复用的任务身份和通用批次完成门槛，夹具只提供可控取件与生产接口装配。去掉夹具依赖会使该组集成测试失去可控的下载与结算时机，产品运行不依赖该夹具。 |

无新增 `extends`。六处 `@state-holder` 仍位于 `main.js`、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js`、`tag-cn.js`，快照登记与 r5 相同。T5 未新增模块级可变状态，提交中的 `registeringBatches` 仍由待确认工厂实例持有，`beginBatch/endBatch` 写、`isBatchHeld/batchIdsFor` 读。绑定结果落同一持久成员表，沿用既有在途查询和结算通知；`bindMemberTask` 与受理回调均有真实生产消费者。独立领域装配省略回调的行为见 §1，正式组合根始终注入。

**阻断根因 0 项。** F-02 的自动等待恢复、跨作品正式任务绑定、在途拦截及完成后集中发布均经生产装配实测。按本轮锁定的一项计 `PASS 1 / FAIL 0`。本轮执行范围为定向 Node 用例、四条校验器和临时本机探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R6: PASS 1 / FAIL 0
