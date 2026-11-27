SECOND_REVIEW_FULL: FAIL/2

# B07 M1 施工全量复审 r3

## 0 派单越界检查

派单越界检查：无。严格机检通过五项原文、B07 的 22 个 seq 和范围块，改法词 0 命中。本轮按锁定问题池与整改联动复验。

## 1 四项阻断复验

| 项目 | 源码和独立证据 |
|---|---|
| F05（768、772） | **仍阻断。** `backup/daily.js:62` 至 `:75` 对不可见的当日登记目录要求读成功，`backup/list.js:43` 将缺失上抛。`768-daily-at-most-once.test.js` 的在线和离线用例均通过。独立探针 `F05_DIRECTORY_OFFLINE` 得 `firstCount=1, secondCount=0, nextDayCount=1`。本轮改动让目录尚未创建、旧目录仍拒绝访问两种情形跳过应有的备份重试，见 §4。 |
| F06（773、781） | **上轮反例闭环。** `backup/restore.js:99` 至 `:108` 会先由 SQLite 合并 WAL，发布仍在 `:138`，预约和 staging 清理分别在 `:118`、`:141`。独立探针以 4152 B 的实际 WAL 注入目标改名 `EPERM`，记录在失败前后均可读，`marker=false, stagingLeft=0`。正式恢复样本、旧版本升级和暂存校验失败用例均通过。新 checkpoint 门槛引入的损坏库启动回归见 R3-N01。 |
| F08（公开面） | 闭环。`wiring/backup-domain.js:10` 把负载函数设为必传，唯一生产装配 `main.js:289`、`:295` 总是显式传入，直接读取由 `download/panel.js:30` 至 `:43` 构建的 `running` 数组。两处兜底均已移除，`782 F08` 断言及真实下载让位用例通过。 |
| R2-N01（退出联动） | 闭环。`lifecycle/routes.js:44` 至 `:47` 在排空失败时返回，只有排空成功走 `:50` 的资源清理回调。`782-exit-drain.test.js` 实测释放在途负载后生成日备。独立 HTTP 探针得 `status=503, health=200, ticksAt503=101, ticksAfter=104, backupTimerActive=true`。原 `lifecycle.test.js` 三项均通过。 |

## 2 定向测试和消费端联动

- `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'` 实测 34 pass、0 fail。
- `node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js` 实测 28 pass、0 fail。两次运行均将临时目录指向 `D:/tmp/b07-m1`。
- **日备与文件列表。** `listBackups` 的严格读目录选项只有日备状态对账使用。普通备份列表、下载资格、清理与恢复列表仍使用原默认行为。时钟、登记状态及重试继续由 `daily.js:27` 的持有者装配，改动中遗留的两条同类调度失败见 F05。
- **恢复发布与启动。** `settleLiveJournal` 是恢复发布的内部函数。预约读写、暂存、发布仍由 `restore.js:11` 登记的模块统一处理。恢复请求和目录列表维持原接口。`db-bootstrap.js:56` 消费发布异常；它与 WAL 的联动回归见 R3-N01。
- **退出与负载接线。** `lifecycle/routes.js` 的输出仍归退出生命周期。`http/routes.js:147` 注入的 `daily.stop()` 只在排空成功时调用，失败响应保持原契约。`main.js:295` 通过公开下载面板消费运行状态，备份域无反向导入下载实现。改动面未新增继承或模块级可变状态，日备与恢复状态登记仍对应唯一持有者。
- 本轮独立验证范围为指定测试与临时探针。施工报告另记全量 `npm.cmd test` 有 B06 6 项失败。

## 3 基线、体积、快照和校验器

- `node D:/tmp/b07-m1/review-candidate-r3.mjs` 重算全部基线路径的 SHA-256，输出 `BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`，集合见 `D:/tmp/b07-m1/review-candidate-diff-r3.json`。与 r2 差集对照，新增集合多出 `tests/integration/backup/782-exit-drain.test.js`，修改路径集合一致。`node D:/tmp/b05-fp.cjs` 输出 `FILE=978 BYTES=68891 SHA=1f865466e840a8ee0ec1fe04cbb0c218230937ebc19bd1c4c6962edbae755692`。
- `CODE_COUNT=0`，`src/server/main.js=19260 B`，低于本轮 19500 B 限值。按 22 个 seq 重导出归属快照得到 `modules=358 seq=136/22 missing=0 state=8`，与交付件 SHA-256 `2041a798c4653e56490dffb4f26cad06ac99b4520fd30cc056f87c94eeda16e0` 一致。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`，各命令 exit 0。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 在当前候选输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=85 LOC_BAD=[] SOURCE_DIFF=[]`。766、771 的 M2 待依赖状态在三份账目一致。

## 4 根因归并和结论

复现命令为 `node D:/tmp/b07-m1/full-review-probe-r3.mjs`，`TEMP`、`TMP` 指向 `D:/tmp/b07-m1`。探针执行候选的真实调度、SQLite 恢复及本地 HTTP 路径，故障注入仅作用于临时文件。

1. **F05 · 把目录可读性当成重试资格，阻断当天补做及次日恢复（红线 1、5，seq 768、772）。** 同日分支在 `backup/daily.js:158` 先持久化尝试，再调用 `backup/create.js:74` 创建目录。默认备份目录初次尚未创建时，若创建操作短暂失败，下一次退避经 `daily.js:136`、`:137` 和 `list.js:43` 将 `ENOENT` 当成严格对账错误，始终到不了已恢复可用的创建操作。一次性注入 `EACCES` 后放开创建能力，实际输出 `R3_DAILY_FIRST_DIRECTORY_RETRY {"attemptRecorded":true,"mkdirBeforeRetry":1,"mkdirAfterRetry":1,"sameDay":0,"errors":[["backup_write_failed","EACCES"],["backup_dir_unavailable","ENOENT"]],"manualCreated":true}`。次日分支也仍在 `daily.js:67` 扫描上一日的登记目录，`list.js:43` 只放过 `ENOENT`。旧目录拒绝访问时，即便新目录可写，次日仍走错误退避，实测 `R3_DAILY_OLD_DENIED_NEXT_DAY {"oldCount":1,"newCount":0,"errors":[["ENOSPC",null],["backup_dir_unavailable","EACCES"]]}`。两个反例都由发布状态和目录错误的耦合导致，按一项计。F05 的状态边界已连续三轮接受阻断审查，按 `REVIEW.md` §4.1 记录熔断。
2. **R3-N01 · 可用备份发布依赖损坏活库执行 SQLite 写入指令（红线 2、5，seq 773）。** `backup/restore.js:130` 至 `:135` 已验证并整理替换候选，`:136` 在保存安全副本和发布前无条件进入 `settleLiveJournal`。当损坏活库还留有 WAL 文件时，`:101` 至 `:105` 尝试在损坏库上切换日记模式，异常经 `:140` 至 `:143` 结束恢复，而 `:118` 已消费预约。用可用备份预约恢复，构造非正常退出留下的真实 SQLite WAL，并模拟主文件头损坏，随后调用正式 `db-bootstrap.js:56` 启动。实测 `R3_CORRUPT_WAL_RESTORE {"walBytes":4152,"walBeforeBoot":true,"accepted":true,"errors":[["pending restore failed","restore_copy_failed","file is not a database"]],"after":"recovery","marker":false}`。一次明确选择的有效恢复没有发布，启动又回到恢复门。此项与 F06 的有效活库替换失败保数据是两个运行分支。

R3-1 的 F05 尚有阻断，R3-2 证实一项新联动回归。R3-3 门禁通过，R3-4 根因归并完成。末行 PASS 计通过的必审项，FAIL 计两项独立根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R3: PASS 2 / FAIL 2
