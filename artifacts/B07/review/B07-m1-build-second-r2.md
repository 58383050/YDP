SECOND_REVIEW_FULL: FAIL/4

# B07 M1 施工全量复审 r2

## 0 派单越界检查

派单越界检查：无。严格机检通过五项原文 11 行、B07 的 22 个 seq 与范围块，改法词 0 命中。复验范围采用本轮派单的 r2+ 锁定问题池与整改联动。

## 1 锁定问题池 F01—F13

| 根因 | 结论与证据 |
|---|---|
| F01（46、50、773） | **闭环。** `backup/check.js:24` 从实际迁移生成预期 schema，`:34` 至 `:45` 对每个必需表和列核验。`backup/diff.js:8` 至 `:10` 用 `check.js:50` 的同一升级副本入口投影旧版。独立实跑 46/50，缺 `artist.source_names`、缺 `source_adapter` 被拒，v21 比较通过且原文件 hash 未变。 |
| F02（50） | **闭环。** `backup/diff.js:20` 至 `:28` 以 P 站 PID、对应 Y 站 YID 建索引，`:110` 从真实 `work_source` 键取归属。`50-readonly-diff` 经归属仓储实际更新，改动精确命中对应 P/Y 作品，同号 D 作品未计入。 |
| F03（29、762） | **闭环。** `backup/list.js:64` 产出导出资格，`backup/routes.js:51` 至 `:58` 和 `BackupPanel.vue:53` 消费同字段。`762-manual-export-excludes` 实跑普通下载，凭据表 0 行，原始迁移/恢复快照拒绝导出。界面消费以模板回读核实。 |
| F04（53） | **闭环。** 偏好写入经 `crawl/task-routes.js` 的回调到 `http/routes.js:130`，再调用 `daily.js:110` 的清理。`53-daily-retention-config` 实跑调低上限立即清理、缺种子表的最新文件阻止清理、原有保护集合有效。 |
| F05（768、772） | **仍阻断。** `daily.js:155` 在发布前登记目录，`:157` 发布后记录成功。现有两条切目录与重启用例均通过。独立探针覆盖同一写入故障后旧目录离线，确认同日再次发布，见 §5。 |
| F06（773） | **仍阻断。** `db-bootstrap.js:56` 至 `:63` 接住恢复异常。`restore.js:117` 至 `:125` 在替换前完成校验和升级并清理失败标记，773 失效目标、种子写入失败、旧版本升级用例均通过。替换自身失败时仍丢失原库已提交的 WAL 记录，见 §5。 |
| F07（774） | **闭环。** `db-bootstrap.js:35` 至 `:45` 从快照回写并移除备份元数据。`774-pre-migration-snapshot` 执行部分迁移后主动抛错，比较回滚前后的完整 SQLite schema 及版本，确认快照仍保留迁移元数据。 |
| F08（公开面、不可达分支） | **仍有同类阻断。** r1 点名的第二张表清单、公开 marker 路径、`checkSpace`、`dailyStatus`、`packageRoot` 及测试专用快照钩子已移除。日备三个返回函数均有生产调用。新接入的负载参数仍留下无调用者的兜底，见 §5。 |
| F09（启动模块职责） | **闭环。** `db-bootstrap.js:49`、`recovery/server.js:6`、`platform/cache-maintenance.js:2` 分别只由 `main.js:52`、`:54`、`:379` 装配。撤掉任一职责只会移除对应引导输出。日备由 `main.js:378` 独立启用。773 用例通过真实恢复监听验证普通备份路由缺席、恢复入口可用。 |
| F10（766、771） | **闭环。** `fill.json:81`、`:112` 的状态均为 `待依赖`，`depends` 指向 B07 M2。`rows-b07-m1.csv` 对应两行使用同状态和依赖文本，`rule-table.md:34`、`:39` 可回查归属。766 现有独立保留份数用例、771 已接线的日备失败用例均通过。尚未交付的导入入口与导入前强制备份阻断有归属。 |
| F11（782） | **闭环。** `main.js:295` 接下载面板中的实际 `running` 状态，`download/panel.js:11`、`:31` 保留运行态，`wiring/backup-domain.js:17` 传给 `daily.js:128`。782 真实下载执行器用例中，活跃时零日备、常规轮询不重排退避、下载正常完成后生成日备。负载口径的边界见 §5 观察。 |
| F12（恢复保护） | **闭环。** `retention.js:7`、`:27` 通过 `restore.js:16` 取保护目标。恢复文件名与 JSON 字段均由同一模块持有。53 用正式恢复请求创建保护状态，超额清理保留目标的用例通过。 |
| F13（771、772） | **闭环。** `daily.js:163` 先排重试，`:118` 隔离日志异常。771 用例在启动和首次退避注入日志写失败，仍测得 60 秒、300 秒后续退避并正常完成。772 当天失败两次后单次成功的用例通过。 |

## 2 定向测试与跨层联动

- `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'` 实跑 30 pass、0 fail。`node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js` 实跑 25 pass、0 fail。两组的临时目录均重定向至 `D:/tmp/b07-m1`。
- 现有偏好 GET/PUT 响应仍为 `{key,value}`，`task-routes.js:63`、`:67` 保存后通知组合层。`http/routes.js:130` 只为日备份数调用清理，瀑布流偏好重启组通过。`BackupPanel.vue:53` 以列表 DTO 决定导出，服务器对同一字段复核。图库目录设置/重置仍通过原路径投影，目录历史跨重启的剩余反例归 F05。
- `http/routes.js:147` 把日备停止接入退出，`lifecycle/routes.js:37` 在在途排空之前调用。HTTP 健康检查仍可响应时日备已停的联动回归由 §5 的 R2-N01 取证。
- 施工报告 §三记录另行全量运行有 B06 5 项失败。本席实跑范围为本轮指定定向用例及临时探针。全量记录与定向结果单独记载。

## 3 候选、体积、快照及校验器

- `node D:/tmp/b07-m1/review-candidate-r2.mjs` 对全部基线路径逐文件重算 SHA-256，输出 `BASE=932 CUR=978 ADDED=46 MODIFIED=19 REMOVED=0`。完整差集存于 `D:/tmp/b07-m1/review-candidate-diff-r2.json`。`node D:/tmp/b05-fp.cjs` 输出 `FILE=977 BYTES=68816 SHA=6a772381d797d76029bd1e4e6f6913f3d2724b606e502b1c27a622dc653520fc`，与整改申报一致。
- `CODE_COUNT=0`，`src/server/main.js=19268 B`，低于本轮的 19500 B 限值。以相同的 22 个 seq 独立重导出到 `D:/tmp/b07-m1/review-contract-r2.json`，得到 `SNAPSHOT modules=358 seq=136/22 missing=0 state=8`，与交付快照逐字节同 SHA-256 `64f52578a2d0a7506527c938b848a855d79c1343dc02d4a08115ad07080de9c5`。
- 四校验器均 exit 0。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 对本候选重新核账，输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=82 LOC_BAD=[] SOURCE_DIFF=[]`。`fill.json`、`rule-table.md`、`rows-b07-m1.csv`、`report-b07-m1-build.md` 的 SHA-256 分别以 `61964577`、`5c80871d`、`8b2629fe`、`4a621cf7` 开头。

## 4 模块化和公开面

| 改动位置 | 共灭与消费端复核 |
|---|---|
| `db-bootstrap.js`、`recovery/server.js`、`platform/cache-maintenance.js` | 库引导输出只供启动选路，恢复监听只服务损坏模式的 HTTP，缓存扫除/压缩只服务缓存维护。`main.js` 分别装配。删除其中一项不会带走其余两项。 |
| `backup/check.js`、`diff.js`、`format.js`、`list.js`、`create.js` | 分别提供可读性检查与旧版只读视图、比较摘要、文件格式与数据投影、文件发现与资格、受管备份生成。`withUpgradedBackupCopy` 由检查和比较消费，导出资格由路由和 UI 同时消费。删除相应责任时其输出一起失效。 |
| `backup/daily.js`、`retention.js` | 调度由正常启动、生命周期、偏好写入消费，超额清理经调度接入。日备调度依赖实际下载运行信号。启动与停止接口具备生产调用，失败退出时的生命周期错位见 R2-N01。 |
| `backup/restore.js`、`pre-migration.js`、`recovery/routes.js` | 预约、读保护目标和发布恢复均属恢复生命周期，迁移安全快照属库结构迁移保护，恢复路由属损坏模式请求边界。撤去各问题时对应输出共灭。 |
| `backup/routes.js`、`wiring/backup-domain.js`、`http/routes.js`、`crawl/{dashboard-services,task-routes}.js`、`lifecycle/routes.js` | 各自部件仍负责域 HTTP、备份装配、总路由配线、仪表盘及偏好接口、退出生命周期。偏好回调通向组合层，抓取模块没有反向依赖备份域。退出接线的时机缺陷归 R2-N01。 |
| `library/*`、`ui-pref-catalog.js`、备份及恢复面板 | 图库目录派生和写入、偏好注册、UI 对应列表/检查/比较/恢复均在各自既有职责上。受管文件的导出限制由同一 DTO 传递，未新增第二套下载资格逻辑。 |

- **接口与继承。** 改动面使用导出函数、DTO 和组合根配线。备份域没有逆向导入导入、迁移、下载或前端实现，新增继承 0。状态持有者的 marker 路径与字段由 `restore.js` 内部消费，`retention.js` 通过读取接口取得路径。无主或冗余接口判定见 F08。
- **状态。** 重导出快照中日备登记 `daily.js:27`，定时器、退避与持久状态的读写都留在工厂。恢复预约登记 `restore.js:11`，请求路由通过 `requestRestore` 写，`db-bootstrap.js:56` 通过 `applyPendingRestore` 消费，`retention.js:27` 通过 `readPendingRestoreFile` 只读。`main.js:62` 的组合根槽登记仍在，前端日备列表和选择状态位于组件实例，全局弹窗状态仍经豁免的 `store.js` 接口。新增代码的状态生命周期回归见 R2-N01。
- **单一表示。** 生产备份表复制仍归 `format.js` 的 `MANAGED_TABLES`，schema 校验从运行迁移导出，marker 的外部路径解析已归一。未见改动引入另一个受管备份生成器。

## 5 根因归并与结论

运行证据来自 `node D:/tmp/b07-m1/full-review-probe-r2.mjs`。探针以临时 SQLite 与本机回环服务复现，故障注入位置和实际输出如下。

1. **F05 · 发布后的对账仍把旧路径不可见当成未发布（红线 1，seq 768、772）。** `backup/daily.js:155` 先登记目录，`:156` 发布后，注入 `:157` 的状态文件写入失败。第一份日备已落盘。旧目录离线后，`:65` 至 `:71` 查询旧目录，`backup/list.js:43` 将 ENOENT 投影为空列表。`daily.js:135` 至 `:156` 随即在新目录再发布。探针以同一天、同一数据目录重建调度器，将旧目录改名以模拟其离线，实际得到 `F05_DIRECTORY_OFFLINE {"finalWriteFailed":true,"oldPathPresent":false,"firstCount":1,"secondCount":1}`。两个目录各保留同日成功文件。
2. **F06 · 替换出错前已删除活库 WAL（红线 2、5，seq 773、781）。** `backup/restore.js:131` 至 `:135` 保存安全副本后先删当前 WAL/SHM，再改名发布 staging。`restore.js:137` 至 `:139` 在改名失败时只清 staging，既未恢复旧库状态，也未清除待恢复标记。探针用真实 SQLite 在 WAL 中提交一条画师记录，模拟上一次进程结束时未 checkpoint，再在替换操作注入 `EPERM`。实际输出 `F06_RENAME_WAL {"walBefore":4152,"before":1,"error":["restore_copy_failed","EPERM"],"walBytesAfterReplaceFailure":0,"after":0,"marker":true}`。主库查不到原已提交记录，`db-bootstrap.js:56` 至 `:78` 捕获错误也补不回被删除的 WAL。
3. **F08 · 新负载接线为已保证的输入保留不可达分支（红线 4）。** `rg -n 'createBackupWiring|isBackendBusy' src tests -g '*.js'` 的唯一装配调用在 `main.js:289`，`:295` 总是传函数。`wiring/backup-domain.js:10` 仍为缺参设空闲默认分支，其他生产调用和定向用例均未调用这个入口缺参。相同链路中，`main.js:295` 又为缺失 `running` 提供空数组。确切运行路径是 `wiring/download-domain.js:52` → `download/domain.js:124` → `download/read-model.js:7` → `download/panel.js:30` 至 `:43`，总是构造并返回 `running` 数组，且唯一调用不做覆写。这两处均是为上层已保证条件重复兜底。
4. **R2-N01 · 新退出接线在排空失败时永久停掉本次进程日备（红线 2、5，关联 seq 768、772、782）。** `http/routes.js:147` 注入 `daily.stop`，`lifecycle/routes.js:37` 在排空前执行，`:45` 至 `:48` 返回 `503 requests_not_drained` 并继续服务。`daily.js:177` 至 `:182` 清除两个定时器，唯一生产 `start` 位于 `main.js:378` 的服务启动路径，503 路径没有恢复。通过真实 HTTP 在 `/api/slow` 保持一条在途请求，再调用 `/api/exit`，观察健康请求可响应以及超过两个探针轮询间隔的计时器状态。实际输出 `R2_EXIT_DRAIN_FAIL {"status":503,"error":"requests_not_drained","health":200,"ticksAt503":4,"ticksAfter":4,"backupTimerActive":false}`。

**WARNING。** F11 的空闲信号只来自活跃下载。本轮已有该负载的真实等待和恢复证据，尚无足以独立判定其他后台负载阈值的反例。恢复监听句柄在候选中由集成用例接收以确认实际端口并清理测试监听，该返回属于 r1 已有行为随模块迁移。

R2-3 候选门禁验证通过，R2-5 根因归并完成。R2-1、R2-2、R2-4 有阻断。末行 PASS 计通过的必审项，FAIL 计 4 项独立根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R2: PASS 2 / FAIL 4
