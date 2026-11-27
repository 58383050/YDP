SECOND_REVIEW_FULL: FAIL/1

# B07 M1 施工全量复审 r4

## 0 派单越界检查

派单越界检查：无。严格机检通过五项原文、B07 的 22 个 seq 及范围块，改法词 0 命中。

## 1 锁定问题池复验

独立探针为 `node D:/tmp/b07-m1/full-review-probe-r4.mjs`，以临时目录运行候选模块和 SQLite。下表的故障均在夹具内注入。

| 项目 | 源码和独立结果 |
|---|---|
| F05 · 首次创建目录失败 | **闭环。** `backup/create.js:74` 准备目录，`:129` 至 `:130` 在临时文件写完、关闭、可读后才交给发布回调。首次 `mkdir` 注入 `EACCES` 后解除，`R4_DAILY_FIRST_DIRECTORY_RETRY` 输出 `reservationAfterPrepareFailed=false, mkdirBeforeRetry=1, mkdirAfterRetry=2, sameDay=1`。 |
| F05 · 目录离线和拒绝访问 | **锁定反例闭环。** `backup/daily.js:62` 至 `:70` 在发布边界预留，`:130` 至 `:135` 用独立状态控制同日发布。日备已发布但成功状态写失败，旧目录离线后 `F05_DIRECTORY_OFFLINE` 输出 `firstCount=1, secondCount=0, nextDayCount=1`。旧目录拒绝访问的同日用例单独通过，次日探针 `R4_DAILY_OLD_DENIED_NEXT_DAY` 输出 `oldCount=1, newCount=1`。可读目录中最新备份摘要的次日回归见 §4。 |
| F05 · 最终发布失败 | **闭环。** `backup/daily.js:67` 的改名收到 `EACCES` 后，`:69` 释放本日预留。重试探针 `R4_DAILY_PUBLISH_RELEASE` 输出 `countBefore=0, reservedAfterFailed=false, countAfter=1`。 |
| R3-N01 · 损坏活库和残留 WAL | **闭环。** `backup/restore.js:55` 至 `:64` 只读分类，`:82` 至 `:88` 留存损坏主文件和 WAL，`:150` 至 `:156` 隔离旧 WAL 后发布已校验的替换库。真实 WAL 探针经 `db-bootstrap.js:56` 得 `walBytes=4152, after=normal, oldRow=0, walSafe=true, marker=false`。旧 WAL 字节完整保存在安全副本，原 WAL 中的夹具记录未串入恢复库。 |
| F06 · 健康活库替换失败 | **闭环。** `backup/restore.js:72` 至 `:79` 只在健康分支合并 WAL，具体写入边界为 `:112` 至 `:120`。真实 WAL 夹具注入替换 `EPERM` 得 `before=1, after=1, marker=false, stagingLeft=0`，原库已提交记录仍可读。 |

## 2 定向测试与消费端联动

- `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'` 实测 38 pass、0 fail。
- `node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js` 实测 28 pass、0 fail。两组均在 `D:/tmp/b07-m1` 建立临时测试目录。
- `backup/create.js` 的输出共同服务备份文件生成。新增 `publish` 参数由 `backup/daily.js:146` 实际注入，手动路由和健康库的安全备份走既有默认改名。`backup/list.js` 的公开面仍是列表读取，严格读目录参数已移除，普通备份路由、恢复列表和保留策略继续消费该列表。各公开入口均有生产消费点。日备的摘要选择存在下述联动回归。
- `backup/daily.js:27` 持有调度、退避和发布状态，读写留在工厂内部。`backup/restore.js:11` 持有恢复预约，启动通过 `applyPendingRestore` 消费，保留策略通过 `readPendingRestoreFile` 取得保护目标，本轮恢复分流和安全备份辅助函数均为模块内部。备份生成、列表投影、日备调度和恢复发布分别去除时，各自输出随职责消失。改动面使用函数注入和公开接口，零新增 `extends` 或模块级可变状态。
- 本轮独立运行指定用例及临时探针。施工日志另记全量测试有 3 项 B06 seq 720 失败。

## 3 基线、体积、快照和校验器

- `node D:/tmp/b07-m1/review-candidate-r4.mjs` 重算基线路径及 SHA-256，输出 `BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。完整路径集见 `D:/tmp/b07-m1/review-candidate-diff-r4.json`，与 r3 的新增及修改路径集合分别比较，差异均为 0。`node D:/tmp/b05-fp.cjs` 输出 `FILE=978 BYTES=68891 SHA=adbcefa86eba2baf5745f7c4380e503900d8ab7c97330950553356cb326ddd9c`。
- `CODE_COUNT=0`，`src/server/main.js=19260 B`。以同一 22 个 seq 重新导出归属快照，得到 `modules=358 seq=136/22 missing=0 state=8`，与交付件逐字节同 SHA-256 `45c499f6ac0b1b8feaf59612ec2edb788e51015802251a6ca5dd6b1dd8914896`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`，均 exit 0。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=87 LOC_BAD=[] SOURCE_DIFF=[]`。766、771 的 M2 待依赖状态在三份账目中一致。

## 4 根因归并与结论

1. **R4-N01 · 发布成功后的旧状态覆盖了已知的最新备份摘要（红线 1，seq 768 / GM-157）。** `backup/daily.js:144` 至 `:148` 先交付备份，再写成功日期和摘要。若第二步失败，已交付的文件仍在，状态文件保留本日预留及更早一天的成功摘要（`:63` 至 `:67`）。次日 `:131` 已取得可读的备份列表，`:138` 却优先选取持久化的旧成功摘要。即使最新已交付备份与活库摘要一致，`:144` 仍会生成另一份。按 `node D:/tmp/b07-m1/full-review-probe-r4.mjs` 复跑，第一天成功登记，第二天只改动一次画师记录并成功发布，在写成功状态时一次性注入 `ENOSPC`，第三天保持原目录及数据不变。实际输出 `R4_STALE_HASH_EXTRA_DAILY {"counts":[1,2,3],"latestBeforeMatchedLive":true,"lastRecordedMatchedLatest":false,"newAndPreviouslyPublishedHashesEqual":true,"errors":["ENOSPC"]}`。计一项跨日变更判定回归。同日预留的排重仍成立。

R4-1 的锁定反例全部通过，R4-2 有一项改动联动回归，R4-3 门禁通过，R4-4 根因归并完成。末行 PASS 计通过的必审项，FAIL 计一项独立根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R4: PASS 3 / FAIL 1
