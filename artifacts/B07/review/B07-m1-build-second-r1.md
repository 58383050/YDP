SECOND_REVIEW_FULL: FAIL/13

# B07 M1 施工全量审核 r1

## 0 派单越界检查

派单越界检查：无。核验项要求独立取证，未指定改法或预判结果。`node tools/check-dispatch.mjs --strict D:/tmp/b07-m1/dispatch-codex-r1.md` 通过 `five-lines=11`、`scope BATCH=B07` 及 `method-words=0`。`BATCH`、22 个 `SEQ` 与 `MUTATE` 均对应 B07。本轮写入权限以派单列明的报告路径和临时探针目录为准。

## 1 功能完整和 22 条 seq 对照

### 1.1 账目、原文和定向用例

- 独立运行 `node --test --test-reporter=spec 'tests/unit/backup/*.test.js' 'tests/integration/backup/*.test.js'`，输出 `tests 23 / pass 23 / fail 0`。临时文件置于 `D:/tmp/b07-m1`。以下逐条核验同时检查真实消费路径和用例覆盖之外的状态。
- `node D:/tmp/b07-m1/review-ledger-r1.mjs` 逐条回读 02 原件、`rules.jsonl`、义务表、CSV、JSON 和 Markdown 表。输出 `ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=71 LOC_BAD=[] SOURCE_DIFF=[]`。71 个 `loc` 均有非空源行，其中 `format.js:49` 的排除表是测试用索引，实际的排除权威为 `create.js:117` 与 `format.js:9`，见 F08。三账均记 `已实现` 且 `depends` 为空。下表按实际义务段判定。

### 1.2 逐条核验

| seq / 规则 | 核验 |
|---|---|
| 27 G-CAND-32 | **PASS**。`backup/routes.js:27`、`recovery/routes.js:7` 列出的均为本地动作，`DataManagementPage.vue:10` 只接备份、检查、比较。`27-no-cross-pc-sync` 通过。导入与迁移相邻义务分别见 771、774。 |
| 29 G-CAND-34 | **FAIL F03（凭据防护保留义务）**。`create.js:120` 固定元数据键，`BackupPanel.vue:14`、`:25` 的表单仅为目录和保留份数，`29-no-backup-password-encryption` 通过。常规导出排除凭据。共用下载入口可下载含凭据的迁移原始快照。 |
| 35 G-CAND-40 | **PASS**。`create.js:102`、`:117` 只复制受管 SQLite 行。`35-no-second-original-copy` 在临时库旁增减原图后得到相同管理数据 hash。 |
| 46 G-CAND-51 | **FAIL F01**。`CheckPanel.vue:63` 经 `backup/routes.js:66` 主动检查，`check.js:47` 只读打开，`:15` 在临时副本上试跑迁移。`46-readonly-check` 验证了主库 hash 不变、破损和版本错误。当前版本备份缺少产品实际读取的列时仍返回 `ok:true`。 |
| 50 G-CAND-55 | **FAIL F01、F02**。`DiffPanel.vue` → `backup/routes.js:74` → `diff.js:151`，两份都只读并返回 JSON，`50-readonly-diff` 通过。兼容旧版快照被校验放行后比较抛错，当前版本的归属变化也可能给出零差异。 |
| 53 G-CAND-58 | **FAIL F04**。`ui-pref-catalog.js:16` 登记默认 7 和 1–365 值域，`BackupPanel.vue:164` 提交设置。`retention.js:39` 从列表排除半成品、读取恢复保护目标，`:44` 清理超额 daily 前校验最新，`:56` 独立计算 import，删除时保留 EBUSY/EPERM 等打不开的文件。`53-daily-retention-config` 两项通过。调低上限后，现有日备在无数据变化时不清理。 |
| 62 G-CAND-67 | **PASS**。`backup/routes.js:38` 的手动备份调用未读画师参数，`create.js:117` 遍历管理表；`62-no-per-artist-export` 通过。 |
| 64 G-CAND-70 | **PASS**。`list.js:15` 只取 `_backup_meta`，`daily.js:64` 用列表和管理数据 hash 判定是否生成，`retention.js:45` 仅在实际清理超额 daily 前调用校验。`64-no-background-health-recheck` 通过。 |
| 68 G-CAND-74 | **PASS（本行负向义务）**。`backup/routes.js:72` 返回摘要对象，`DiffPanel.vue:38` 展示摘要，`68-no-diff-file-export` 通过。比较本身的缺陷见 F01、F02。 |
| 70 G-CAND-76 | **PASS**。`create.js:120`、`pre-migration.js:22` 的元数据写入没有备注键，`list.js:18` 与 `BackupPanel.vue:43` 展示固定元字段，`70-no-backup-note` 通过。 |
| 762 GM-150 | **FAIL F03**。常规手动生成及下载 `762-manual-export-excludes` 通过，保留管理记录并排除原图、缓存及凭据行。统一导出按钮同时接受迁移原始快照，能够下载仍含凭据的文件。 |
| 766 GM-154 | **FAIL F10（生产证据及账目）**。`retention.js:56` 独立计算最近 5 份，`766-import-snapshot-retention` 的临时库用例通过。现有调用方只有日备成功后的 `daily.js:79`。没有导入前快照生成或完成时接线，后续义务已可定位到 M2。 |
| 767 GM-156 | **PASS，见 W01**。`create.js:117` 仅插入受管表，`format.js:114` 过滤抓取事实。`767-exclude-temp-tasks` 覆盖未发布候选轮、抓取/重扫/下载/补回临时数据排除，已发布结算记录与闭轮事实保留。 |
| 768 GM-157 | **FAIL F05，关联 F04**。`768-daily-at-most-once` 覆盖固定目录的同日重复、无变更和近 7 份，切换备份目录后同日却会再生成一份。 |
| 769 GM-158 | **PASS**。`backup-dir.js:5` 单一派生同级目录，`path-config.js:73`、`:91`、`:122` 分别承载设置、重置和图库迁移中保留自定义目录。`library/routes.js:57`、`BackupPanel.vue:124` 接通真实入口。`769-backup-dir-config` 通过，目录变动触发日备的联动缺陷见 F05。 |
| 771 GM-160 | **FAIL F10、F13**。`daily.js:85` 和 `wiring/backup-domain.js:18` 接生产日志，`771-daily-failure-silent-log` 覆盖日志写成功的情形。日志本身写失败会逃出回调。原文的导入前失败阻断段归 M2，三个账目已判整条完成。 |
| 772 GM-161 | **FAIL F05、F13**。`daily.js:42` 与 `:89` 连接定时重试，`772-daily-failure-retry` 两次失败后恢复，固定目录同日只有一份。目录切换可二次成功，日志写失败会在安排下一次重试前逃出。 |
| 773 GM-169 | **FAIL F01、F06**。`bootstrap.js:55`、`:88`，`recovery/routes.js:11`、`:24`，`RecoveryGate.vue:71`、`:85` 接通损坏检测、健康列表、人工选择和重启恢复。正常选中有效备份的 `773-corrupt-recovery-mode` 通过；移走已选文件时启动退出，并可向用户提供损坏候选。 |
| 774 GM-176 | **FAIL F07**。`pre-migration.js:13` 序列化迁移前数据库，`bootstrap.js:74` 在迁移之前调用，`:79` 回写快照。`774-pre-migration-snapshot` 验证版本和新增迁移表已回退，漏检回写后主库多出的 `_backup_meta`。 |
| 780 GM-247 | **PASS（正常手动快照链）**。`db.js:12` 启用 WAL，`create.js:91` 固定读视图，`:138` 再改名发布。`780-manual-snapshot-consistency` 在读事务开始后通过第二连接实际提交，导出仅见原视图。`.part-` 原子写盘的失败清理见下方探针。 |
| 781 GM-248 | **PASS（常规备份覆盖及成功路径）**。`backup/routes.js:41` 和 `daily.js:78` 调同一个 `createBackup`，`format.js:9` 同一行级表清单。`781-daily-manual-same-coverage` 复核同 hash、同受管表行数并走恢复；另有 `773` 的手动备份重启实证。共享的恢复失败路径见 773。 |
| 782 GM-249 | **FAIL F11**。`782-daily-no-download-pause` 证实运行任务行没有被暂停或取消。`main.js:368` 紧接下载启动同步开始日备，`daily.js:99` 定时路径也无后端繁忙输入。用真实下载 runner 填满 4 个传输槽仍同步创建了备份。 |

`node D:/tmp/b07-m1/full-review-probe-r1.mjs` 的 `ATOMIC_FORMAT` 项在发布改名时注入 EACCES，实际得到 `issue=backup_write_failed, left=[], finalFiles=1`。当前 schema 的 57 张业务表中，受管 36、仅保留结构 21、遗漏 0。常规文件 `_backup_meta` 只有 `created_at,data_hash,format_version,kind,schema_version`。活库 `staged/staging`，备份 `""/idle`，用于证实 `library_config` 仅在备份归位。

## 2 基线变动、候选指纹和门禁

- `node D:/tmp/b07-m1/review-candidate-r1.mjs` 对基线的完整路径及 SHA-256 重算，得到 `BASE=932 CUR=976 ADDED=44 MODIFIED=16 REMOVED=0`，完整集合输出到 `D:/tmp/b07-m1/review-candidate-diff-r1.json`。新增为服务端 15、前端 6、定向测试及夹具 23。修改为 `db.js`、`http/routes.js`、`library/{path-config,repository,routes}.js`、服务端 `main.js`、`platform/ui-pref-catalog.js`、前端 `App.vue`、前端 `main.js`、`shell/{SettingsDialog.vue,store.js}`、四个指定回归用例及 `artifacts/B07/fill.json`。基线覆盖 `src/**`、`tests/**` 和 `fill.json`，其余三个审核载体另取哈希。
- `node D:/tmp/b05-fp.cjs` 得 `FILE=975 BYTES=68688 SHA=38fd0c44d7b73047d36614c71b8c728f18134285df23ebe34e7b6a8d9dfb88ee`。`CODE_COUNT=0`，`src/server/main.js=19050 B`，`src/web/shell/store.js=16775 B`。
- `node tools/export-contract.mjs --out D:/tmp/b07-m1/review-contract-r1.json --seqs 27,29,35,46,50,53,62,64,68,70,762,766,767,768,769,771,772,773,774,780,781,782` 输出 `SNAPSHOT modules=356 seq=136/22 missing=0 state=8`，与交付快照逐字节同 SHA-256 `dc4b7a19598959ab1e44ad0fe50f1b9f2fe2e070592c6e1331e11fc38a0fe506`。其余载体 SHA-256 为 `fill.json` `42dcafc7e6262a8735915ba7b567e894fe20a33b4db79863683fe2545554f26a`，`rule-table.md` `b3b1bd50a3e42b90b3e2206be9df23cf1ea50fa9d471d53ae72ebecea0c27b6e`，`rows-b07-m1.csv` `541dbff36fa033a55d04c957c8ab8a5b82f85a8c5ed13ade3d88168e271398dd`。
- 四条校验命令均独立运行。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B07` → `PASS BATCH-TABLE B07`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1570`。

## 3 跨层消费端联动

- `node --test --test-reporter=spec tests/integration/identity/schema-negative.test.js tests/integration/library/routes.test.js tests/integration/waterfall/prefs-restart.test.js tests/unit/platform/m7-negatives.test.js` 输出 `tests 25 / pass 25 / fail 0`。作者披露的非定向全量结果含 4 项失败，审核授权限于定向用例和下列临时探针。
- 服务端正常入口 `main.js:49` → `bootstrap.js:43` → `main.js:54`，装配 `backupDomain` 后 `http/routes.js:150` 合入备份路由，普通 `/api/health` `http/routes.js:98` 仍返回 `status:'ok'`。损坏入口单独托管 `recovery/routes.js:7`。`restore.js:66` 在替换后的 SQLite 去掉 `_backup_meta`，优先级/适配器种子空表时进 `db.js:46` 读取 009 的种子 SQL。`RESTORE_SEEDS {backup:[0,0],restored:[9,4],mode:"normal"}` 独立证实补种成功。旧备份校验、重启错误处理和迁移反证见 F01、F06、F07。
- 图库 `library/repository.js:26` 的新投影经 `path-config.js:56` 到 `library/routes.js:42` 的 `{status}`，与 `BackupPanel.vue:93` 一致。`library/routes.js:57`、`:62` 的响应同形。`ui-pref-catalog.js:16` 的偏好值在 `BackupPanel.vue:90`、`:168` 读取和保存，`backup-domain.js:16` 消费同键。修改目录及调低保留份数后，调度联动分别被 F05 和 F04 反证。
- `SettingsDialog.vue:155` 关闭设置后写 `store.js:140`，`App.vue:113` 读取并向 `DataManagementPage.vue:2` 传入关闭监听。页面 `:10` 至 `:12` 共用列表 DTO，按各面板的消费方式接通备份、校验及比较。`web/main.js:47` 在普通根挂载前识别损坏状态并挂 `RecoveryGate`；`RecoveryGate.vue:71` 初值为空，手选文件和手填路径都能提交。两处新界面读取既有主题色和 8 px 间距、6 px 圆角，上述消费端判定来自源码、路由实跑和指定负向用例。

## 4 模块化和单一权威

| 模块 | 输出、消费端与共灭核验 |
|---|---|
| `backup/format.js`、`create.js`、`list.js` | 格式、管理行投影及 hash 被生成器、检查、每日调度与恢复消费。一次管理备份生成由手动路由、日备和可读安全副本共用，列表只服务文件发现和摘要。移除管理备份相应输出一起失效。独立排除表只有测试读者，见 F08。 |
| `backup/check.js`、`diff.js` | 校验由检查路由、比较、恢复和清理保护消费，比较 DTO 由比较路由和面板消费。各自移除校验或比较时，其输出随该职责消失。兼容与投影缺口见 F01、F02。 |
| `backup/daily.js`、`retention.js` | 定时/重试和策略消费经组合根及备份列表接入。停用日备则每日任务及状态失效。清理模块的输出均属超额清理，读取恢复状态越过状态持有者接口，见 F12。 |
| `backup/pre-migration.js`、`restore.js` | 迁移前安全快照由 DB 引导消费。恢复预约由备份/恢复路由消费，启动应用由 DB 引导消费，均属恢复请求生命周期。`pendingMarkerPath` 无模块外消费，见 F08。 |
| `backup/routes.js`、`recovery/routes.js`、`wiring/backup-domain.js` | 分别承载正常备份 HTTP、损坏恢复 HTTP、备份域配线，消费者为 HTTP 路由集合、恢复监听和组合根。移除各相应入口时对应输出一并失效。 |
| `bootstrap.js`、`db.js`、`main.js`、`http/routes.js` | `db.js` 的连接、迁移、种子读取用于本地库初始化/恢复，`main.js` 与 `http/routes.js` 仍为组合根及路由组装。`bootstrap.js` 同时实现 DB 安全引导、恢复 HTTP 监听、日备定时与 Pixiv 缓存扫压，后两者可独立存活，见 F09。 |
| `library/backup-dir.js`、`path-config.js`、`repository.js`、`routes.js`、`032_library_backup_columns.sql` | 分别承载派生、图库配置与路径状态、图库 SQL 持久化、图库 HTTP 入口、配置 schema。配置投影由库路径层和备份接线消费，`getConfig().packageRoot` 暂无生产读取，见 F08。 |
| `platform/ui-pref-catalog.js` | 偏好键、验证、默认值及读取是偏好目录的统一问题，由现有 UI 偏好端点与日备装配读取。 |
| `DataManagementPage.vue`、`BackupPanel.vue`、`CheckPanel.vue`、`DiffPanel.vue`、`backup-model.js` | 分别承担面板容器与列表分发、备份管理、单份校验、双份比较、备份界面显示格式。每个面板仅由页容器装配，格式函数由各备份面板/恢复门消费。移除对应功能即失去该输出。 |
| `RecoveryGate.vue`、`web/main.js`、`App.vue`、`SettingsDialog.vue`、`store.js` | 恢复门承担人工选择和提交。前端启动、根宿主、设置入口和全局 UI 状态由各自原有边界承载，新增读写者为对应的面板和挂载函数。 |

- **依赖方向。** 扫描新增/修改导入及上述消费点。`backup/*` 走 Node 内置、同域导出及 `db.js`、`errors.js` 的公开面。反向依赖 `import/*`、`migration/*`、`download/*`、`web/*` 为 0。恢复 HTTP 和启动引导均通过导出函数调用备份域，唯一证实的内部持久化结构直读见 F12。
- **继承。** 候选新增、修改模块未新增类继承。备份/恢复的工厂和组合根以函数和参数连接。
- **状态。** `daily.js:27` 登记的闭包由内部 `start`、`runIfDue`、重试回调写，路由经 `status()` 读。`restore.js:11` 登记的 marker 由本文件写、删，启动经 `applyPendingRestore` 读取，清理模块另行直接读取其内部表示。组合根已有登记见 `main.js:60`。`store.js:134` 由项目登记豁免，实际读者 `App.vue:114`，写者 `App.vue:131` 与 `SettingsDialog.vue:157`。新增界面 data 都是组件实例状态，常量表没有运行时写路径。
- **单一权威。** 生产路径的逻辑备份生成器只有一个。迁移原始快照与损坏库原字节安全副本各有保护语义，混入普通下载入口是 F03。`MANAGED_TABLES` 是复制权威，另一张独立列名表及重复 marker 表示见 F08、F12。默认备份目录的派生只有 `backup-dir.js:5`。

## 5 公开面、校验和排除项

- 对新增命名导出、工厂返回值与新增投影查了源文件调用方。`createBackup`、`checkBackup`、`diffBackups`、`listBackups`、`pruneBackups`、`deriveBackupDir`、迁移和恢复函数、路由工厂、偏好转换以及备份显示格式均有运行时消费。例外为 F08。`getConfig()` 的 `backupDirSource` 由 `path-config.js` 消费，`packageRoot` 仅在 SQL 投影中出现。
- 文件格式、类型和值域检查处于 HTTP/文件处理的输入边界。用户选择的备份可以不存在、破损或版本不支持。`create.js:35` 的 `checkSpace` 覆写却没有任何调用方，详见 F08。`check.js:118` 的当前版本结构检查存在 F01。
- 本地路由集合、运行接线、元数据写入与面板菜单均没有跨电脑自动同步、备份密码加密、原图第二副本、单画师导入导出、差异文件导出、备份备注或独立定期健康检查。普通管理资料的文件下载是 seq 762 的入口，其混入原始快照的缺陷见 F03。

## 6 根因归并与结论

探针复跑命令为 `node D:/tmp/b07-m1/full-review-probe-r1.mjs`。`TEMP` 和 `TMP` 均指向 `D:/tmp/b07-m1`。探针只使用临时 SQLite、合成记录和本地调用，无生产实例或凭据。

1. **F01 · 备份兼容性校验和真实读者脱节（红线 1、2，seq 46、50、773）。** `check.js:105` 只核子集列，`:118` 对当前版本只校验其余表名，`:126` 的 `COUNT(*)` 也不读取业务列。缺少 `artist.source_names` 时校验返回 `STRUCTURE {ok:true,problems:[],reader:"no such column: source_names"}`，而产品 `identity/repository.js:95`、`:101` 会读取该列。另一条同类路径为 `check.js:135` 迁移旧版临时副本成功后，`diff.js:163` 打开旧文件原件并在 `:112` 读新版列。真实 v21 迁移前快照得到 `OLD_DIFF {schema:21,ok:true,diff:"no such column: content_key",inputUnchanged:true}`，通过比较 HTTP 入口时由 `http.js:121` 回 500。缺 `source_adapter` 的当前版备份也获恢复预约批准，见 F06。
2. **F02 · 比较投影使用了错误的作品归属键（红线 1、2，seq 50）。** `db/migrations/002_attribution.sql:3` 和 `attribution/repository.js:47`、`:51` 将归属按站点 PID 读写。`diff.js:76` 建 `pid` 映射，`:89` 却用本库 `work.id` 取值。用真实归属仓储将 PID 12345 的主画师从 10 改为 11，作品 `work.id=1`。两次真实备份得到 `DIFF_ATTRIBUTION {hashChanged:true,works:{added:0,removed:0,changed:0}}`，界面呈现零变化。
3. **F03 · 普通管理资料导出没有与原始安全快照区分（红线 1、2，seq 762，关联 29 的凭据防护保留义务）。** `pre-migration.js:13`、`:20` 按原始 SQLite 字节保存，`list.js:54` 将迁移快照交给 `DataManagementPage.vue:10`，`BackupPanel.vue:42`、`:52` 为每一项展示相同导出按钮。`backup/routes.js:48` 至 `:61` 验路径和文件名后直接送整个文件。通过这个实际路由处理器下载程序生成的迁移快照，`RAW_EXPORT {kind:"migration",status:200,credentialRows:1}`。该行完全由临时库夹具生成。常规手动生成器的白名单覆盖不到这个导出分支。
4. **F04 · 保留设置缺少作用于现有历史的运行触发（红线 1、2，seq 53）。** `BackupPanel.vue:164` 可将上限保存为 1，周期触发进入 `daily.js:67` 或 `:73` 后提前返回，只有 `:79` 在成功新建日备后使用当前上限。先有两份日备，再调低上限且管理数据不变，得到 `RETENTION_LOWERED {first:"created",second:"created",limit:1,sameDay:"already_done",followingDay:"unchanged",left:2}`。校验并清理的现有实现根本未被调用。
5. **F05 · 每日成功判据依附于当前备份目录（红线 1、2，seq 768、772）。** `library/routes.js:57` 可以正常切换目录，`wiring/backup-domain.js:15` 每次重新取该目录，`daily.js:63` 至 `:69` 只扫新目录判断当日是否成功。同日先在默认目录成功，再切到空目录，得到 `DAILY_DIRECTORY_CHANGE {first:"created",second:"created",distinct:true}`。固定目录内的用例不能约束这条路径。
6. **F06 · 恢复失败越过启动入口，替换后的整理失败还会保留待恢复标记（红线 2、5，seq 773）。** `bootstrap.js:47` 在进入损坏分流前应用 marker，`main.js:50` 未接收失败状态。用恢复路由成功预约后把所选文件移出，`restore.js:88` 至 `:91` 抛出，输出 `RESTORE_MISSING {mode:"recovery",health:"db_corrupt",pending:true,restart:"restore_invalid",next:"recovery"}`，首次重启进不了恢复门。另一路径在 `restore.js:102` 已替换主库，`:103` 整理时失败，`:106` 只清 staging，未还原主库或消解待执行状态。探针实际得到 `RESTORE_STAGE {accepted:true,issue:{code:"restore_copy_failed",cause:"no such table: source_adapter"},hasSourceAdapters:0,markerLeft:true}`。此时 live 文件已经变成不可正常初始化的版本。
7. **F07 · 迁移回滚源已经写入了备份元数据（红线 1、5，seq 774）。** `pre-migration.js:20` 写原字节后在 `:22` 注入 `_backup_meta`。`bootstrap.js:37` 至 `:40` 直接把这个已改变的文件复制回主库。用按真实迁移生成的 v31 库在模拟失败点进入原有回滚，得到 `ROLLBACK {beforeMeta:0,afterMeta:1,version:31}`，业务库结构未整体回到迁移前。
8. **F08 · 无生产消费者的公开面与重复清单（红线 1、4，影响 seq 29、762、767 的落点）。** `rg -n 'EXCLUDED_TABLES|pendingMarkerPath|checkSpace|dailyStatus|packageRoot|runIfDue' src tests` 和工厂返回值回读表明，`format.js:49` 的 `EXCLUDED_TABLES` 仅见定义与 `29-no-backup-password-encryption.test.js:32`，生产只用 `create.js:117` 的 `MANAGED_TABLES`。CSV 三行把测试索引当实现锚点之一。`restore.js:12` 的 marker 路径仅供本文件。`daily.js:111` 的 `runIfDue` 公共属性只由测试读，`stop` 无生产调用，`backup/routes.js:35` 输出的 `dailyStatus` 无界面读取者。`library/repository.js:29` 的 `packageRoot` 是未消费投影，备份 SQL 独立读 `package_root`。`create.js:35` 至 `:40` 的 `checkSpace` 覆写分支无任何调用方传入该参数。
9. **F09 · 库启动模块承载了三个可独立变化的问题（红线 3）。** `bootstrap.js:43` 管 DB 检查、迁移和回滚，`:88` 绑定恢复 HTTP，`:98` 直接开启日备并执行 Pixiv 缓存账号查询、扫除和压缩。调用者分别是 `main.js:50`、`:52` 和 `:369`。删掉日备时 `:100` 至 `:107` 的缓存查询和扫压仍需执行，移除损坏恢复入口时日备和缓存仍需启动，已跨共灭边界。
10. **F10 · 导入义务尚待接线，账目却记整行已实现（红线 1，seq 766、771）。** `fill.json:81`、`:109` 和 `rule-table.md:34`、`:39` 均无未交付段。`766-import-snapshot-retention` 直接造导入快照再调用 `pruneBackups`，生产唯一调用点 `daily.js:79` 在成功日备之后，导入入口尚未接入。`771` 的日备失败测试也没有覆盖 GM-160 明文的导入前强制备份失败即停止导入。`plan.md:43`、`:251` 已定位未交付段的 B07 M2 去向。此处判账目及生产证据，审核范围仍为派单所列 22 条。
11. **F11 · 日备时机没有消费后端负载（红线 1、2，seq 782）。** `main.js:368` 后立即进 `bootstrap.js:99`，`daily.js:96` 至 `:100` 立即同步执行，周期路径和 `wiring/backup-domain.js:12` 无空闲或负载输入。以真实 `download/runner.js:23` 填满四个传输槽，再走实际 `startMaintenanceTasks` 和备份接线，得到 `BUSY_START {concurrency:4,transfersPending:4,running:4,backup:"created"}`。下载任务仍处于运行态，空闲时机义务未实现。
12. **F12 · 清理绕过 marker 状态持有者（红线 3、4）。** `restore.js:11` 登记持有者，`:13` 定义文件名，`:38` 写内部 JSON 字段。`retention.js:8` 至 `:14` 与其无接口调用，重复文件名和 `data.file` 解析。确切路径为 `daily.js:79` → `pruneBackups` → `readProtectedRestoreFile`。修改持有者的存储路径或字段会使该消费者失去恢复保护，两个位点表示同一持久化契约。
13. **F13 · 日备失败的日志异常截断退避（红线 1、5，seq 771、772）。** `wiring/backup-domain.js:18` 的实际调用为同步 `logJournal.append`，`logs/journal.js:62` 直接写 SQLite。`daily.js:87` 在保存失败状态和安排重试前调用它，`daily.js:98`、`:99` 的定时入口无外层处理。用不可用备份目录触发真实备份失败，并在日志写入边界注入 `SQLITE_FULL`，得到 `LOG_FAILURE {thrown:"SQLITE_FULL",status:{lastAttempt:null}}`。真实调用中日志写入失败可以逃出启动/定时回调，并且不会安排下一次尝试。

**观察。** W01：`format.js:117` 以 released/settled 选子行，`:122` 再以 closed 选父轮，`crawl/rounds.js:48` 到 `:50` 确有三个分开的写入点。本轮未在真实关闭路径复现留存的半关闭轮，相关边界保留为观察。W02：恢复健康列表扫 meta，`RECOVERY_SELECTION {items:2,corruptListed:true,usable:true,submitCorrupt:"restore_invalid"}` 显示不可读文件仍可选，提交会拒绝。有效候选仍可使用，故此处单列观察。

六项必审中，M1-2 基线与门禁通过，M1-6 根因归并完成，M1-1、M1-3、M1-4、M1-5 有阻断。末行 PASS 计通过的必审项，FAIL 计去重后的 13 项根因。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M1_BUILD_REVIEW_SECOND_R1: PASS 2 / FAIL 13
