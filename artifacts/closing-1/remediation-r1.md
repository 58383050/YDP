CLOSING1_REMEDIATION_R1: FIXES VERIFIED / REPO GATES OPEN

## F-01 至 F-08

| 审核项 | 实现位置 | 运行证据 |
|---|---|---|
| F-01 · 604/609/610/611 | `src/server/platform/works/record-fetcher.js:83` 将账号查询条件交给对应适配器。标签来源选择仍由 `src/server/platform/works/metadata.js` 处理。 | `tests/integration/crawl/611-normal-visit-tags.test.mjs` 用真实 Y/D 客户端和回环 HTTP 服务器核对两画师的四个请求路径与查询参数，并验证保存优先级后下一次复访改用正确标签。 |
| F-02 · 1033/637 | `src/server/main.js:351` 把生成完成事件交给 `src/server/crawl/engine.js:116`。初次配对和封面恢复共用串行执行器与回执写点。回执记下本次等待的封面所属作品，含配对另一端，恢复时只读该封面相关的最新待续跑回执，再经既有发布门槛和关轮。 | `tests/integration/crawl/1033-connected-pairs.test.mjs` 让第二张封面先返回 500，看到 `gate_pending` 后恢复本地图片服务器。后台重试写入一条配对事实，原轮关闭，待发布作品进入 `released`，已部分发布的作品保留原发布状态。 |
| F-03 · 199/138 | `src/server/crawl/task-event-repository.js:50` 按范围内 PID 去重，并消费本轮 P 取数与页事实。 `src/server/crawl/counters.js:33` 将数值投影到轮次、画师快照、批次。S04 当前进度和最近一轮详情共用 `src/web/dashboard/labels.js:295` 字段文案。 | `tests/integration/crawl/199-valid-detail.test.mjs` 的缓存轮不新增作品行，当前指标与归档切片均为 0。 `tests/unit/crawl/199-valid-detail-facts.test.mjs` 验证在线详情资格。`tests/e2e/dashboard/199-valid-detail.spec.js` 验证两处分别显示零值和未知。 |
| F-04 · 629/120/121/123 | `src/server/crawl/engine.js:267` 登记重扫项的实际执行轮。 `src/server/crawl/artist-panel-read.js:10` 只投影未完成队列项及其最近关联的真实任务。 `src/web/shell/routes.js` 无任务目标时返回空值，`RowStatus.vue` 沿用进度和错误各自的不可用提示。 | `tests/integration/crawl/629-panel-crawl-facts.test.mjs` 验证真实队列和引擎在首次失败、下一轮执行、成功完成各阶段的目标及状态，运行中数字 ID 可由 S04 路由解析。 |
| F-05 · 74 | `src/server/crawl/artist-panel-read.js:21` 用成功取数事实、任务完成状态、同轮任务状态及未解决的页失败判定日期。没有可信抓取事实的历史任务显示未知。 | `tests/integration/crawl/74-last-success.test.mjs` 使用真实 P 适配器。页接口 HTTP 500 时有待定事件且日期为空，同毫秒成功返回空目录时日期为 200。 |
| F-06 · 1053/1054 | `src/server/notifications/cards.js:52` 仅在数据库损坏恢复模式产出 A09。正常通知聚合无需读恢复申请。重要区排序仍由现有注册表和客户端聚合消费。 | `tests/integration/notifications/1053-recovery-feed.test.mjs` 真实创建备份，正常申请恢复前后 `quick_check=ok` 且无 A09，损坏恢复路由返回 A09。排序与重建复用 `tests/unit/notifications/1053-live-recovery-order.test.mjs`、`tests/unit/web/1053-similarity-important-order.test.js`、`tests/integration/notifications/1054-rebuild-after-restart.test.js`。 |
| F-07 · SUP-02 | `src/server/similarity/runner.js:161` 以现有抓取结算读面决定新抓取轮是否可跨轮复用。 `src/server/similarity/round-store.js:66` 对照已完成轮和当前可比页面身份集合。 | `tests/integration/similarity/sup-02-reselection-completed.test.mjs` 经真实仓储、相似 runner 和 drive，验证新抓取轮结算后同页集合 `events: []`、`coverCalls: 0`，新增页触发新轮及预热。 |
| F-08 | `src/server/platform/works/backfill.js:9` 负责已获记录准入写库和统计。`src/server/platform/works/record-fetcher.js:6` 负责在线取数和字段资格。生产及测试 import 已迁到各自模块。 | F-01、F-03 的在线取数及全仓准入、补捞、刷新回归。 |

## 验证

- 全仓 `node --test --test-concurrency=1` 退出 0，2612 项，2611 通过、0 失败、1 跳过。日志 `D:/tmp/r275-closing1-rem-r1-full-final.log`。定向复跑 18 通过、0 失败，日志 `D:/tmp/r275-closing1-rem-r1-focused-final.log`。
- Chrome 复跑 `199-valid-detail.spec.js`、`task-page.spec.js`、`task-last-round.spec.js`，15 通过，退出 0。日志 `D:/tmp/r275-closing1-rem-r1-e2e-verified.log`，逐状态指标截图位于 `D:/tmp/r275-closing1-rem-r1-e2e-proof/`。

- 红态证据 `D:/tmp/r275-closing1-rem-r1-red.log`，12 项中 7 项按预期失败。S04 红态另见 `D:/tmp/r275-closing1-rem-r1-e2e-red.log`。
- `npm.cmd run build -- --outDir D:/tmp/r275-closing1-rem-r1-build` 退出 0，日志 `D:/tmp/r275-closing1-rem-r1-build.log`。构建仍有 Sass 弃用和分包大小提示。
- `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054 --out D:/tmp/r275-closing1-rem-r1-contract.json` 输出 `modules=454 seq=261/7 missing=0 state=21`。关联义务使用上表逐项交叉索引。默认 seq 集合另要求本单范围外的 124、125，原命令输出 `missing=2`。
- `verify-batch-plan.mjs` → `PASS V1–V7`；`verify-schedule.mjs` → `PASS SCHEDULE`；`verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`；`verify-readers.mjs` → `PASS ZERO-READER keys=1856`。需求包离线核查返回 `PASS_PACKAGE_CHECKS_ONLY`。
- `src/server/main.js` 为 19,967 B，`src/`、`tests/` 内指定代码扩展名超限为 0。仓库全量按已跟踪和非忽略未跟踪文件扫描，既有只读范围超限 7 个，包括 `_intake/` 的四个文件、冻结原版和 B05 两个取证脚本。全仓 0 条门槛未满足。

## 最高要求第 2 至 5 项自证

- **2 模块化**。在线取数与写库职责分离，取数、封面和相似度提供方均经装配层注入，域在 SQLite 和本地适配器测试中可脱离 UI 运行。配对执行尾部 Promise 属 engine 实例，无新增模块级可变状态或继承。文件体积的只读范围缺口见上。
- **3 单一实现**。封面恢复走同一个配对调用和回执写点，发布沿用 gates。A09 只读损坏恢复模式。重扫用既有执行关系表，未做后置数据迁移。
- **4 支持实际路径**。新增读取面由引擎、统计和侧栏直接消费。纯排队无可定位 S04 任务时提示不可用。没有合法 F13 报错对象时复用明确反馈。
- **5 修改空间**。P 详情去重集中在事件仓储，S04 两处使用同一新增字段文案。重扫目标源于唯一的执行关联，跨轮页面集合复用集中在相似存储。
