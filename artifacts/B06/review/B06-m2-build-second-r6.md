SECOND_REVIEW_FULL: PASS/0

# B06 M2 施工终审 r6

## 0 派单越界检查

派单越界检查：无

本轮范围锁定 R7，以及 T5 改动和直接消费者。r5 结论用于交接，指定探针的 PASS 数是待检验的验收条件。派单只规定核验对象、用例和交付格式。独立执行 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m2/dispatch-codex-r6.md`，得 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0`，三项 PASS。

## 1 R7 闭环复核

以下命令均从仓库根目录运行，`TEMP/TMP/TMPDIR` 指向 `D:/tmp/b06-m2`。原 r4、r5 探针原样执行。

| 独立实跑 | 结果 |
|---|---|
| `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r5-intent.test.mjs` | **1 PASS / 0 FAIL，退出 0**。`AUTO_RETRY_OVERTAKES_CLICK click=4/180 http=200 reason=undefined waiting=null tasks=1 file=画师甲/4/yande.re 224.jpg angle=180 disk_rot=180`。新点击真实建单，旧等待未抢占，边车与请求一致。 |
| 同命令运行 `D:/tmp/b06-m2/domain-r4.test.mjs` | **1 PASS / 3 FAIL，退出 1**，三处仍断言 r4 的旧缺陷。实测 `WAITING_ROW_REUSE old_revision=1 new_revision=2 … row_after={"workId":223,"pageKey":"p0","tier":4,"angle":180} tasks=0`、`OLDER_CLICK newer_click=4/180 final_file=画师甲/4/yande.re 224.jpg angle=180`。旧残留读取因没有 `.part` 元素失败；`CLEANUP_POSITIVE status=failed retry_timers=1 unhandled=0` 通过。这份旧探针两处手工装配仍给调度传 `requestCard`。 |
| 同命令运行 `D:/tmp/b06-m2/domain-r6-r4-positive.test.mjs` | **4 PASS / 0 FAIL**。临时副本改走 T5 调度入口并断言目标行为。新版等待保留，迟到点击只落新档位，`ORIGINAL_PARTIAL_WRITE final=false parts=0`。 |
| 同命令运行 `D:/tmp/b06-m2/domain-r6-positive.test.mjs` | **2 PASS / 0 FAIL**。模拟新点击抛暂时错误，旧等待原世代继续：`R7_REARM failed_new_click=503 old_revision_preserved=1 timer_rearmed=1 recovered=2/90 pending=0`。已有重试在新点击前开始，旧源成功结果晚到时不提交：`R7_LATE_RETRY revision=1->2 stale_created=0 timers_before_recovery=1 recovered=4/180 pending=0`。 |

代码回读：`service.js:239–253` 的显式入口同步增加各卡片意图序号，在途计数在 `finally` 归还。`retryDeferred` 在 `:258–263` 只读序号和在途状态；两入口共享 `:207–233` 的准入，提交、等待入库和 400 清理按当前资格约束。`domain.js:75–79` 只给等待调度装配重试入口。`deferred-request.js:14–29` 用原 `revision` 判断让位重挂，新点击已经建单释放或更新记录时不会再按旧记录重挂。原反证、正向回归与入参边界一致，**R7 闭合**。

## 2 T5 与直接消费方联动

独立运行 `node --test --test-concurrency=4 --test-reporter=spec`，传入 CSV 证据字段拆分去重的 27 文件和下列 17 个直接消费端文件，合计 **44 文件、93 PASS、0 FAIL、0 skip**。

- `tests/integration/library/routes.test.js`、`tests/integration/server/db.test.js`。
- `tests/integration/download/{1066-temporary-source-wait,1066-empty-response-not-delisted,1066-response-bound-version-race,1066-pixiv-unknown-size,719-stream-abort-no-commit,719-removal-terminates,726-card-content-key,736-download-state,736-per-card-status,736-deleted-preview-premise}.test.js`。
- `tests/unit/download/{1066-streaming-transfer,1066-stream-truncated-admission,712-no-batch-download,712-single-batch-gate,708-download-boundaries}.test.js`。

接口由实现和直接调用方核实。生产全局搜索中，`retryDeferred` 的唯一外部读取是 `domain.js:78` 把它注入调度。返回给主入口的下载域在 `:100–113` 保留 `requestCard` 与图库重下接口；`download/routes.js:8–13` 只调 `requestCard`，`library/routes.js:63–80` 只调 `download.redownload`，图库单卡解析仍通过 `redownload.js:4–8` 走显式入口。`retry_superseded` 只由调度消费。批量拒绝、本地去重、库重下落盘、旧等待边界与后续面板状态均有本轮实跑断言。

T5 的测试装配同步涉及两份 `_fixture.js` 和 `588-redownload-triggers`、`708-card-payload`、`726-card-content-key` 三份集成用例。这些文件是派单所列改动的直接消费者，均在本次调用核对或实跑内。个别延用 `requestCard` 的旧手工用例按其旧入口语义读取，生产回调以直接消费者和 §1 新接线探针核验。

模块回读：移走下载准入，`service.js` 的两个入口与共享的选源提交一起失效。移走待源调度，`deferred-request.js` 的保留、释放、定时恢复一起失效。移走生产装配，`domain.js` 对主入口的下载服务和执行器接线一起失效。未发现新增深引用、继承、无主公开面或模块级可变状态，两个 Map 和调度 Set 都在工厂实例内。现行快照 5 个持有者与 r5 同内容。

## 3 账目、快照、指纹与门禁

- 用 `Import-Csv` 读 `rows-b06-m2.csv`，按派单核对 seq 顺序，与 `fill.json.rows[seq]` 对照 `id/loc/ev/status/depends`，逐处打开锚点并校验证据文件存在。实测 `ROWS=17 FIELD_DIFF=0 LOC=48 LOC_BAD=0 EVIDENCE_MISSING=0`。61 与 708 都更新到 `service.js:239` 的 `requestCard` 入口，后续实际校验和准入位于 `:240–248`、`:207–233`。
- 独立执行 `node D:/tmp/b05-fp.cjs`，初尾同值 `FILE=874 BYTES=61266 SHA=52523dce44ac98cca369368688dd96b7e4d54251ee686a00e03b97e7b72165cb`，与 T5 申报一致。以 M1 848 项逐路径比 SHA-256，与 T5 所指 T4 清单相比，含账目和快照实测新增 31、修改 55、删除 1，各集合差异 0。
- 按钩子代码后缀和 20000 B 阈值扫描 `src/tests` 得 `CODE_COUNT=0`，`WaterfallPage.vue=19631 B`、`service.js=11438 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m2/contract-r6.json --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739` 得 `modules=316 seq=83/17 missing=0 state=5`。交付快照与重生成快照的 SHA-256 均为 `b1547914e722e415837ad573f0c73e2f346a903f6a6a706166b2165e27f8bb1f`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1363`。

## 4 结论与根因归并

**0 根因。R7 闭合，4 项必审均通过。** 显式点击掌握该卡片的意图顺序；后台等待沿持久记录恢复，受在途点击和已更新意图约束。原 r5 反证现在仅落一条正确任务，临时失败后的让位重挂及在途重试晚到也有独立正向证据。

报告首行计阻断根因，末行分别计通过的必审项和阻断根因。构建、全量产品测试、e2e 与 Playwright 按派单未运行，终审证据采用本轮定向实跑。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R6: PASS 4 / FAIL 0
