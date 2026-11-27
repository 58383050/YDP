# B07 M1 施工报告（审核 r5 整改）

## r5 根因与回归

R4-N01（seq 768、782）的跨目录漏备根因是已发布日备的较新摘要只参加当前目录的比较，切回旧目录后会重新读取旧状态。`src/server/backup/daily.js:74` 发现本地自然日更新的已发布日备时，先原子补登实际发布日期和数据摘要，再以补登后的成功记录判定是否需要生成日备。当天已有成功记录或发布预留时，仍走原有的排重分支。

- `768-daily-at-most-once.test.js` 的 `R5_SWITCH_BACK_AFTER_VISIBLE_SUCCESS` 包含无故障、发布后写状态失败、发布后及补登连续两次写状态失败三个分支。修复前两个故障分支失败。修复后，补登失败保留旧状态与发布预留，安排现有退避重试，目录 B 无重复文件。重试成功后重建调度器切回 A，三组均在第四天发布一份内容与第一天相同的新日备。
- `node D:/tmp/b07-m1/full-review-probe-r5.mjs` exit 0。故障组、对照组均得 `day2Files=1, day3Files=1, day4Files=2, stateOnDay3StillMatchesDay1=false`。同目录摘要失效反例仍为 `counts=[1,2,2]`。F05 离线、拒绝访问、首次建目录重试及发布失败释放预留回归均通过。

## r5 基线与门禁

- 与 `D:/tmp/b07-m1/baseline.json` 逐文件 SHA-256 核对，`BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。新增及修改路径清单均与 r5 审核候选一致。
- 接手指纹 `FILE=978 BYTES=68891 SHA=1f0552640f1c0f959af73c6e99d9c49fd6996247ca01d2d086db9a2d79079220`。交付指纹 `FILE=978 BYTES=68891 SHA=3a4d2452c339339f748cbe2ccd9795b381faf50faa521bd55706396093b6e0e1`。
- 备份专项 43 pass / 0 fail，四组跨层和生命周期 28 pass / 0 fail。`npm.cmd run build` exit 0，697 modules transformed。
- 四项校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1570`。`CODE_COUNT=0`，`MAIN_BYTES=19260`。
- 归属快照 `modules=358 seq=136/22 missing=0 state=8`。三账核对 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=89 LOC_BAD=[] SOURCE_DIFF=[]`。
- 并发数 2 的全量测试 exit 1，1,635 tests / 1,586 pass / 48 fail / 1 skip，包含成批 Windows `spawn UNKNOWN` 和无子用例输出的文件级失败。备份退出用例单独复跑 1 pass / 0 fail。见 [首次全量输出](r5fix-full-tests.log)。
- 串行复跑 `node --test --test-concurrency=1 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` exit 1，1,751 tests / 1,747 pass / 3 fail / 1 skip。三项均为本轮范围外 B06 seq 720 的 `720-obtained-size-admission.test.js`。见 [串行全量输出](r5fix-full-retry.log)。

## r4 交付档案

## r4 根因与回归

R4-N01（seq 768 / GM-157）的根因是日备变更判断优先使用状态文件里的成功摘要，发布后的状态写入失败会让旧摘要盖过当前目录中较新的日备。现在从可读的已发布日备和状态文件的最近成功记录中，按本地自然日选择较新的摘要。同一日优先使用成功记录。切回只存有旧日备的目录时，最近成功记录仍有效。同日发布预留仍只由状态文件裁定。实现见 `src/server/backup/daily.js:132,138,151`。

- `768-daily-at-most-once.test.js` 使用真实 SQLite 和备份文件，在第二天发布成功后注入 `ENOSPC`。原实现两条新回归实跑均失败。修复后第三天数据保持第二天内容时仍为 2 份，第三天数据恢复成第一天内容时会正确增加到 3 份。切回仅含较早日备目录的回归也通过。
- `node D:/tmp/b07-m1/full-review-probe-r4.mjs` exit 0，`R4_STALE_HASH_EXTRA_DAILY counts=[1,2,2]`，`latestBeforeMatchedLive=true`，`lastRecordedMatchedLatest=false`。原审核的旧目录离线、拒绝访问、首次建目录重试和发布失败释放预留探针均通过。

## r4 基线与门禁

- 与 `D:/tmp/b07-m1/baseline.json` 逐文件 SHA-256 对账，`BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。新增和修改路径清单与 r4 审核候选机器清单逐项一致。
- 接手指纹 `FILE=978 BYTES=68891 SHA=adbcefa86eba2baf5745f7c4380e503900d8ab7c97330950553356cb326ddd9c`。交付指纹 `FILE=978 BYTES=68891 SHA=1f0552640f1c0f959af73c6e99d9c49fd6996247ca01d2d086db9a2d79079220`。
- 备份专项 40 pass / 0 fail，四组跨层和生命周期 28 pass / 0 fail。`npm.cmd run build` exit 0，697 modules transformed。
- 四项校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1570`。`CODE_COUNT=0`，`MAIN_BYTES=19260`。
- 归属快照 `modules=358 seq=136/22 missing=0 state=8`。三账核对 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=88 LOC_BAD=[] SOURCE_DIFF=[]`。
- `node --test --test-concurrency=2 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` exit 1，1,748 tests / 1,744 pass / 3 fail / 1 skip。三项均在本轮范围外的 B06 seq 720 文件 `720-obtained-size-admission.test.js`。见 [全量测试输出](r4fix-full-tests.log)。

## r3 交付档案

## r3 两项根因与实跑证据

| 阻断 | 根因修复 | 回归 |
|---|---|---|
| F05（768、772） | 三轮熔断后重做发布协议。`backup/create.js:129` 在临时 SQLite 文件写完、关闭并可完整读取后才进入发布回调。`backup/daily.js:62` 在数据目录原子写入当日发布预留，然后原子改名交付文件。改名明确失败时释放预留并退避；成功后写入成功日期及数据 hash。调度只用状态文件判定当天能否再次发布，历史目录扫描退出该判定。 | `768-daily-at-most-once.test.js` 覆盖正常切目录重启、成功记录写失败后旧目录在线／ENOENT／EACCES 三种分支、次日可写新目录，以及首次创建和最终改名各注入一次 EACCES 后当日补做。 |
| R3-N01 与 F06（773、781） | `backup/restore.js:55,70,112` 在只读快检后决定恢复发布前如何处理原库。健康库由 SQLite 合并 WAL；已确认损坏的库保留原始数据库与 WAL 字节，然后移开旧 WAL 并发布已校验的 staging。若目标改名失败，损坏库的 WAL 从安全副本恢复，健康库记录已合并到原主库。 | `773-corrupt-recovery-mode.test.js` 通过子进程真实提交 WAL 后退出，损坏主库文件头并走正式启动，验证启动恢复到 normal、无 WAL 数据串入、原 WAL 字节安全留存。健康库分支注入 EPERM，重开原库仍读取已提交记录 123，marker 与 staging 均清理。 |

红态实跑复现旧目录 EACCES 阻断次日、新建目录首次 EACCES 阻断当日重试、损坏库残留 WAL 阻断正常启动三个反例，当前候选全部转绿。

[选择] 发布预留与目的地 SQLite 文件属于独立文件，进程若恰在两次原子操作之间中断，重启会把当天视为发布结果未确认，保留当天预留直到跨日。直接重发可能在目的地离线时产生重复日备，因此采用当日最多一份的取舍。已知改名失败且状态可写时立即释放预留；准备阶段的失败不会占用预留。

## r3 基线与门禁

- 精确 SHA-256 对账 `BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。新增、修改两份路径清单与 r3 审核候选的机器清单逐项一致。
- 接手指纹 `FILE=978 BYTES=68891 SHA=1f865466e840a8ee0ec1fe04cbb0c218230937ebc19bd1c4c6962edbae755692`。交付指纹 `FILE=978 BYTES=68891 SHA=adbcefa86eba2baf5745f7c4380e503900d8ab7c97330950553356cb326ddd9c`。
- 备份专项 **38 pass / 0 fail**，四组跨层与生命周期 **28 pass / 0 fail**。`npm.cmd run build` exit 0，697 modules transformed。
- `CODE_COUNT=0`，`MAIN_BYTES=19260`。四条校验器依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1570`。
- 归属快照 `modules=358 seq=136/22 missing=0 state=8`，三账核对 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=87 LOC_BAD=[] SOURCE_DIFF=[]`。需求包完整性校验通过。
- `node --test --test-concurrency=2 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` exit 1，1,746 tests / 1,742 pass / 3 fail / 1 skip。三项均为 B06 seq 720 的 `720-obtained-size-admission.test.js`，输出见 [r3fix-full-tests.log](r3fix-full-tests.log)。

## r2 交付档案

## 本轮交付

| 阻断 | 根因修复 | 实跑回归 |
|---|---|---|
| F05（768、772） | `backup/daily.js:62,136` 对未结算的当日日备要求能读取登记目录，`backup/list.js:43` 将该路径的 ENOENT 交给日备退避。当日继续核实，次日允许从新目录执行。 | `768-daily-at-most-once.test.js` 以真实文件发布第一份日备并注入状态写入故障，改名使旧路径离线，实测同日新目录 0 份、次日 1 份。在线旧目录对账也通过。 |
| F06（773、781） | `backup/restore.js:99,118` 由 SQLite 合并已提交的 WAL，再以原子改名发布已验证的 staging。启动一次性消费恢复请求，替换失败清理 staging。 | `773-corrupt-recovery-mode.test.js` 子进程提交数据后直接退出，留下非空 WAL。目标改名注入 EPERM 后，重开活库仍可读取记录 123，marker 与 staging 均清除。 |
| F08 | `wiring/backup-domain.js:10` 将生产负载函数设为必传，`main.js:295` 直接消费面板保证的 `running` 数组。 | `782-daily-no-download-pause.test.js` 覆盖装配契约和真实运行中下载让位。 |
| R2-N01（768、772、782） | `lifecycle/routes.js:50` 仅在请求排空成功后执行退出资源清理回调，503 路径保留日备生命周期。 | `782-exit-drain.test.js` 使用真实 HTTP 和 SQLite，长请求触发退出 503、健康检查仍为 200，释放负载后如期生成一份日备。原 `lifecycle.test.js` 三条回归通过。 |

旧目录离线、EPERM 后读取已提交数据、503 后继续日备三条回归，在修复前实跑 3 fail，修复后通过。[选择] 日备对当前自然日无法确认发布结果时暂缓发布，隔天放开。恢复请求在启动消费，失败后重新选择。按任务点名修改了范围块外的 `src/server/wiring/backup-domain.js`、`src/server/main.js` 和 `src/server/lifecycle/routes.js` 三处生产接线。

## 本轮基线、候选和门禁

- 逐文件与 `D:/tmp/b07-m1/baseline.json` 对账，`BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`。新增清单为下方 r1 的 46 项加 `tests/integration/backup/782-exit-drain.test.js`；修改名单仍为下方 19 项。
- 接手指纹 `FILE=977 BYTES=68816 SHA=6a772381d797d76029bd1e4e6f6913f3d2724b606e502b1c27a622dc653520fc`。本轮 `node D:/tmp/b05-fp.cjs` 实测 `FILE=978 BYTES=68891 SHA=1f865466e840a8ee0ec1fe04cbb0c218230937ebc19bd1c4c6962edbae755692`。
- 指定备份专项 34 pass / 0 fail。四组跨层用例和 `tests/integration/server/lifecycle.test.js` 合计 28 pass / 0 fail。
- `npm.cmd run build` exit 0，697 modules transformed。 `CODE_COUNT=0`，`MAIN_BYTES=19260`。
- 四条校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1570`。
- 归属快照 `modules=358 seq=136/22 missing=0 state=8`。三账交叉检查 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=85 LOC_BAD=[] SOURCE_DIFF=[]`。两条 M2 待依赖状态保留。
- `npm.cmd test` exit 1，1,742 tests / 1,735 pass / 6 fail / 1 skip。失败为 B06 的 seq 720 三项、728、736、798。四个测试文件与施工基线 SHA-256 一致。分文件复跑 728、736 各 1 pass，798 为 4 pass，720 三项仍失败。见 [本轮全量输出](r2fix-full-tests.log)。

## r1 交付档案

执行席交付覆盖 22 条 seq，其中 20 条已实现，766、771 的已交付段进入回归，导入入口接线与导入前强制备份失败阻断归 B07 M2。逐 seq 的实现位置、可运行用例和状态见 [22 行交付表](rows-b07-m1.csv)。对应需求原文见 [obligations-m1.md](obligations-m1.md)。

## 一、F01—F13 整改与回归

| 项 | 根因修复 | 回归证据 |
|---|---|---|
| F01 | `backup/check.js:10,34,50` 从当前迁移生成的 SQLite schema 读取完整必需表和列。当前版缺业务列或空种子表结构即拒绝。校验和比较共用旧版临时副本升级函数。 | `46-readonly-check.test.js` 验证缺 `artist.source_names`、缺 `source_adapter`、版本过新和 v21 通过。 `50-readonly-diff.test.js` 经 HTTP 比较 v21 并核对原备份 SHA-256。 |
| F02 | `backup/diff.js:20,95` 按 P 站 PID 和明确关联的 YID 投影主画师归属。不同来源的同号 ID 彼此独立。 | `50-readonly-diff.test.js` 通过真实归属仓储改主画师，变更项精确为 `P:12345`、`Y:23456`。 |
| F03 | `backup/list.js:64` 计算导出资格，`backup/routes.js:54` 和 `BackupPanel.vue:53` 消费同一字段。迁移原始快照、恢复安全副本和无备份元数据的文件从普通下载入口拒绝。 | `762-manual-export-excludes.test.js` 验证受管 SQLite 字节可下载、凭据表零行、原始迁移及恢复文件返回 403。Chrome 通过设置页实际下载受管备份，并核验迁移快照行的导出按钮数量为 0。 |
| F04 | `http/routes.js:130` 保存份数后触发现有历史清理。 `backup/retention.js:28` 先校验最新日备，再删超额。 | `53-daily-retention-config.test.js` 通过份数保存触发清理，并以缺 `source_adapter` 的最新日备检验安全保护。Chrome 通过正式 PUT 将日备历史减至一份，迁移快照仍在。 |
| F05 | `backup/daily.js:62,155` 由独立于备份目录的状态记录本地成功日和实际快照 hash。发布前登记目标目录，重启可对账已落盘但未登记成功的备份。 | `768-daily-at-most-once.test.js` 覆盖正常切目录并重启，以及成功记录写入失败后切目录并重启，两条路径同日均未生成第二份。 |
| F06 | `db-bootstrap.js:49` 接管失效恢复请求的启动分流。`backup/restore.js:78,99` 校验 staging 中将被替换的字节，在其中升级旧 schema、清元数据、补种子并检查库。失效目标或 staging 整理失败会清理请求。 | `773-corrupt-recovery-mode.test.js` 验证缺失目标进入恢复门；SQLite 触发器令实际种子写入失败，主库和备份字节保持、marker 和 staging 清除；旧版恢复在交付主库时已升级和补种。 |
| F07 | `db-bootstrap.js:35` 恢复迁移前 SQLite 结构及版本，清除回写业务库的备份元数据。 | `774-pre-migration-snapshot.test.js` 注入带持久化部分改动的迁移失败，比较回滚前后的完整 SQLite schema，确认快照仍保存迁移元数据。 |
| F08 | 确认表清单单源，marker 路径私有，移除 `checkSpace`、`dailyStatus`、`packageRoot`、仅供测试的快照钩子和校验覆写参数，以及无消费者的清理结果和列表健康占位字段。 `daily.start` 由组合根启动，`daily.stop` 接入正式退出，`pruneExisting` 接入偏好写入。 | `29-no-backup-password-encryption.test.js` 核验生产导出面；`762-manual-export-excludes.test.js` 核验清理后的 HTTP 列表；`64-no-background-health-recheck.test.js` 和 `780-manual-snapshot-consistency.test.js` 以真实 SQLite 继续覆盖原用例。 |
| F09 | 复核接手时已拆分的入口。 `db-bootstrap.js:49` 负责数据库引导和回滚，`recovery/server.js:6` 负责恢复 HTTP，`platform/cache-maintenance.js:2` 负责缓存维护。日备由 `main.js` 装配后按其生命周期启动。 | `773-corrupt-recovery-mode.test.js` 启动真实恢复监听，验证健康和人工恢复端点、普通备份端点未挂载。Chrome 通过真实主入口运行普通模式；`main.js` 19,268 B。 |
| F10 | 766、771 在三份账目统一登记 `待依赖`，使用同一依赖 `B07 M2（导入入口接线与导入前强制备份阻断）`。 | `verify-batch-table.mjs B07` PASS；22 行逐字段对账及 82 个位置锚点全通过。 |
| F11 | `main.js` 的 `isBackendBusy` 经 `wiring/backup-domain.js:17` 装配到日备。在 `backup/daily.js:128` 检查负载，忙时先安排退避，待空闲再进行 I/O 和备份。 | `782-daily-no-download-pause.test.js` 使用真实下载执行器保留活跃传输，验证忙时零日备、常规定时检查不重排退避，正常下载完成后补做日备。 |
| F12 | `backup/retention.js:27` 通过 `backup/restore.js:16` 的接口取得恢复保护目标。 | `53-daily-retention-config.test.js` 经正式恢复请求写入目标，再验证超额清理时仍保留该目标。 |
| F13 | `backup/daily.js:85,118,163` 先推进退避状态和安排重试，随后独立捕获日志写入异常。 | `771-daily-failure-silent-log.test.js` 在启动和第一次定时重试分别触发写备失败及 `SQLITE_FULL` 日志异常，核验 60 秒、300 秒退避和随后成功。 |

红态实跑复现四类问题。跨站同号 D 作品误计且 YID 漏计，HTTP 列表缺统一导出资格，恢复替换后仍为 v31，常规定时检查重复安排退避。第五条反例在成功记录写入失败后切目录并重启，旧候选生成第二份日备。上述反例在当前候选全绿。

[选择] 日备采用目标目录预登记和发布后记录成功两步，沿用既有数据目录中的原子状态文件。只保存最终成功日期无法在发布成功但状态写入失败时定位旧目录。

## 二、精确基线对账

按 `D:/tmp/b07-m1/baseline.json` 对 `src/`、`tests/` 和 `artifacts/B07/fill.json` 逐文件比较 SHA-256，实测 `BASE=932 CUR=978 ADDED=46 MODIFIED=19 REMOVED=0`。

- 服务端新增 17 项。 `src/server/backup/{check,create,daily,diff,format,list,pre-migration,restore,retention,routes}.js`、`src/server/db-bootstrap.js`、`src/server/db/migrations/032_library_backup_columns.sql`、`src/server/library/backup-dir.js`、`src/server/platform/cache-maintenance.js`、`src/server/recovery/{routes,server}.js`、`src/server/wiring/backup-domain.js`。
- 前端新增 6 项。 `src/web/recovery/RecoveryGate.vue`、`src/web/settings/{BackupPanel,CheckPanel,DataManagementPage,DiffPanel}.vue`、`src/web/settings/backup-model.js`。
- 测试新增 23 项。 `tests/integration/backup/_backup-fixture.js`，同目录 seq 46、50、53、762、766、767、768、769、771、772、773、774、780、781、782 的 15 个测试文件，以及 `tests/unit/backup/` seq 27、29、35、62、64、68、70 的 7 个测试文件。
- 修改 19 项。 `artifacts/B07/fill.json`、`src/server/crawl/{dashboard-services,task-routes}.js`、`src/server/db.js`、`src/server/http/routes.js`、`src/server/library/{path-config,repository,routes}.js`、`src/server/lifecycle/routes.js`、`src/server/main.js`、`src/server/platform/ui-pref-catalog.js`、`src/web/{App.vue,main.js}`、`src/web/shell/{SettingsDialog.vue,store.js}`、`tests/integration/identity/schema-negative.test.js`、`tests/integration/library/routes.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/m7-negatives.test.js`。

基线差集包含接手前已落盘的组合根、生命周期、图库接线和跨层测试。本席写入在派单的备份、设置、备份测试和 B07 交付账目范围内。接手时 `node D:/tmp/b05-fp.cjs` 为 `FILE=977 BYTES=68816 SHA=a82f812dfa89eb81d43074ef4bbb810d2f51a71da45e3c9d3b10651262c4d115`。交付候选实测 **`FILE=977 BYTES=68816 SHA=6a772381d797d76029bd1e4e6f6913f3d2724b606e502b1c27a622dc653520fc`**。

## 三、门禁与实跑证据

| 门禁 | 实际输出 |
|---|---|
| `node --test --test-reporter=spec "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js"` | 30 pass / 0 fail |
| 跨层 4 组 `schema-negative`、图库 `routes`、`prefs-restart`、`m7-negatives` | 25 pass / 0 fail |
| `npm.cmd run build` | exit 0，697 modules transformed，17.43 秒。Sass 输出既有废弃警告。 |
| 源码与测试体积 | `CODE_COUNT=0`，`MAIN_BYTES=19268` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，已实现 20、待依赖 2、后续范围待填 30 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1570` |
| `node tools/export-contract.mjs --out artifacts/B07/m1/contract-snapshot.json --seqs 27,29,35,46,50,53,62,64,68,70,762,766,767,768,769,771,772,773,774,780,781,782` | `SNAPSHOT modules=358 seq=136/22 missing=0 state=8` |
| 三份账目与原件回查 | `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=82 LOC_BAD=[] SOURCE_DIFF=[]` |
| 需求包离线核查 | `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，ZIP 对比通过 |
| Chrome 真实 UI | F03 受管备份可下载，迁移快照无下载动作，`pageErrors=0`。F04 实际设置保存后仅余一份日备。见 [导出资格截图](r1fix-export-eligibility.png)。 |
| `node --test --test-concurrency=2 --test-reporter=spec "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | exit 1，1,738 tests / 1,732 pass / 5 fail / 1 skip。失败为 B06 seq 720 四项及 721 一项，见 [完整输出](r1fix-full-tests.log)。 |

seq 720 的 `720-file-read-error-retry.test.js` 和 `720-obtained-size-admission.test.js` 单独复跑均复现，断言读取状态时任务仍为 `running`。seq 721 的 `721-keyless-version-local-complete.test.js` 单独复跑为 1 pass / 0 fail。三个测试文件及 `src/server/download/{runner,size-admission}.js` 的 SHA-256 均与施工基线一致。全量门禁仍红，须由 B06 下载范围处理。

## 四、最高要求第 2—5 项逐条自证

- **第 2 项，模块化。** 恢复、迁移回滚、HTTP 监听、缓存维护与日备调度分别有自己的职责边界。下载负载经组合根注入，保留策略经恢复模块导出接口读保护目标。备份可用临时 SQLite 脱离 UI 验证。新增代码使用函数和组合，无新增 `extends`。持久化恢复状态和日备状态由对应的 `@state-holder` 持有。体积检测通过。
- **第 3 项，单一权威实现。** 每日和手动备份共用生成器，旧版只读临时副本升级共用入口，导出许可由列表投影计算并由 HTTP 与前端共同消费。恢复在 staging 验证和整理完毕后发布。
- **第 4 项，公开面有生产调用方。** 删除 F08 所列的无读者参数、投影和导出，并将负向断言放在既有回归。校验实际用户可选备份的结构以及清理前的最新日备。
- **第 5 项，修改空间。** 受管表清单只在备份格式维护，迁移定义提供实际 schema，恢复请求格式由其持有者维护。修改备份目录无需迁移日备成功记录。

## 五、r2 最高要求第 2—5 项逐条自证

- **第 2 项。** 状态与对账仍由日备调度持有，文件可达性由列表接口提供，SQLite WAL 归恢复发布边界处理。生命周期路由只决定何时调用组合层回调。无新增继承和模块级可变状态，体积通过。
- **第 3 项。** 日备通过既有目录扫描，SQLite 负责合并自己的 WAL，请求排空仍由原生命周期判据负责。每条业务判断只有一条运行路径。
- **第 4 项。** 清除了负载接线的两个兜底。严格目录读取只服务已登记发布、尚待核对的当日日备；替换前的 WAL 处理服务实际存在的活库 WAL。
- **第 5 项。** 日备成功日期、恢复请求和退出清理时点仍各由原持有者确定，变更集中在各自职责内部。

## 六、r3 最高要求第 2—5 项逐条自证

- **第 2 项。** 生成器通过发布回调交接准备完毕的文件；日备持有预留与成功状态；恢复判断原库健康后处理日志及替换。列表保持目录扫描职责。新增无继承和模块级可变状态，体积通过。
- **第 3 项。** 受管备份继续共用生成器。日备当天的发布资格由状态文件决定。健康库 WAL 合并走 SQLite 自身事务边界。
- **第 4 项。** 删除严格目录扫描选项及历史目录对账路径。发布回调由日备实际消费，损坏分支读取 SQLite 明确的损坏信号，其他 SQLite 错误保留正常失败行为。
- **第 5 项。** 发布日期和成功数据 hash 留在既有日备持有者中。旧 WAL 的保存和回写集中在恢复边界，组合根无需修改。

## 七、r4 最高要求第 2—5 项逐条自证

- **第 2 项。** 日备模块在既有调度内选择变更比较摘要，消费列表接口的日期和摘要字段。本轮未增加状态持有者、模块依赖或继承，体积门禁通过。
- **第 3 项。** 原基线选择在同一位置修正，活库摘要只与较新的成功证据比较一次。
- **第 4 项。** 沿用列表已经读取的元数据和状态文件字段。没有新增导出、目录扫描或完整性校验。
- **第 5 项。** 摘要比较仍集中于日备的变更判断，日期比较复用 `dayKeyOf`，状态文件格式保持原样。

## 八、r5 最高要求第 2—5 项逐条自证

- **第 2 项。** 补登由日备模块的既有状态持有者负责，通过列表接口消费已发布备份元数据。没有新增依赖、继承或模块级可变状态。
- **第 3 项。** 摘要比较统一消费最近成功记录。补登和正常发布后的登记共用既有原子写状态函数。
- **第 4 项。** 新函数为模块内私有函数，仅处理现有目录扫描中可用且日期更晚的日备。补登失败沿用既有日志和退避重试。
- **第 5 项。** 日期与摘要以同一记录原子写入，跨目录直接复用。状态格式和生产调用接口保持原样。

B07_M1_BUILD_R5FIX: R4-N01 跨目录整改已交付，指定门禁通过，全量门禁因 B06 seq 720 三项失败未通过，待独立审核。
