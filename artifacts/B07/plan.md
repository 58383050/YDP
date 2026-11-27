# B07 施工方案（薄规格）· 首稿

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

义务表＝`D:/tmp/b07-obligations.md`（机检生成，`SEQ_TOTAL=52 SEGMENTS_TOTAL=148`；原文逐字禁改写）；规则对照表＝`artifacts/B07/rule-table.md`（导出器生成）；批次定义＝`ledger/BATCH_PLAN.md` §2（B07＝备份与迁移，52 条；构成 M07 18 + GM_F11 33 + DOMAIN 1；前置 B03、B04、B06）。前置 B03／B04 已收口；B06 方案在审（依赖指针＝`artifacts/B06/plan.md`；本方案只依赖其已写明的契约，未收口处标「依赖 @B06（在审）」）。B05 M5 的 DPY 表/相似度运行态与 B06 的下载队列/补回面板是本批硬前置，排期时必须先于对应 M。

## §1 范围与 seq 归属表
| seq | 规则ID | 归属 | 落点/依赖点 |
|---:|---|---|---|
| 27 | G-CAND-32 | 本批实现（负向） | 无同步端点/后台同步器；备份-导入-迁移三域零出网；断言面＝§6-27 |
| 29 | G-CAND-34 | 本批实现（负向） | 备份文件无口令/加密字段；表清单无 `platform_credential`；断言面＝§6-29 |
| 35 | G-CAND-40 | 本批实现（负向） | `backup/format.js` 表清单排除原图与缓存；迁移复制源文件保留、非常驻第二副本；断言面＝§6-35 |
| 37 | G-CAND-42 | 本批实现（负向） | 无 portable/开机自启入口；普通迁移照常＝`migration/*`；断言面＝§6-37 |
| 46 | G-CAND-51 | 本批实现 | `src/server/backup/check.js`（只读校验）；`src/server/backup/routes.js`；`src/web/settings/CheckPanel.vue`；断言面＝§6-46 |
| 50 | G-CAND-55 | 本批实现 | `src/server/backup/diff.js`（只读双份比较）；`src/web/settings/DiffPanel.vue`；断言面＝§6-50 |
| 53 | G-CAND-58 | 本批实现 | `src/server/backup/retention.js`＋`backup/daily.js`＋`waterfall/prefs.js` 新键 `managed_backup_keep_daily`（默认 7）；断言面＝§6-53 |
| 55 | G-CAND-60 | 本批实现（负向） | 无单图完整性/可读性检查端点；既有 `library/presence.js` 启动/刷新核验不动；断言面＝§6-55 |
| 59 | G-CAND-64 | 本批实现（负向） | 无单图改径/relink 端点；整库迁移走 `migration/*`；库外图片入口 0；断言面＝§6-59 |
| 62 | G-CAND-67 | 本批实现（负向） | 无 artist-scoped 导出/导入参数与路由；完整备份照常；断言面＝§6-62 |
| 64 | G-CAND-70 | 本批实现（负向） | `backup/daily.js` 只生成、不后台复核旧备份；`check` 仅用户触发；断言面＝§6-64 |
| 68 | G-CAND-74 | 本批实现（负向） | `diff` 只回 JSON；无 diff 文件导出端点；断言面＝§6-68 |
| 70 | G-CAND-76 | 本批实现（负向） | `_backup_meta` 无 note 键；UI 无备注输入；断言面＝§6-70 |
| 503 | G-CAND-524 | 本批实现（依赖 @B06（在审）plan §2.3/§4：`restore/routes.js`、`RestorePanel.vue`、`restore-model.js`；§2.2 封面端点增 `localOnly=1`） | `src/web/restore/RestoreGrid.vue`、`RestoreCard.vue`、`RestorePanel.vue`（改主视图）；`src/web/restore/restore-model.js`（只读，不改勾选语义）；断言面＝§6-503 |
| 517 | G-CAND-538 | 本批实现（页面壳同时落地 G-CAND-523 的「设置→数据管理」容器；G523 记账归 @B10，不重复实现） | `src/web/settings/DataManagementPage.vue`、`MigrationPanel.vue`；`src/web/shell/SettingsDialog.vue` 增「数据管理」入口；断言面＝§6-517 |
| 518 | G-CAND-539 | 本批实现 | `src/web/settings/MigrationPanel.vue`（单页分区、同屏可见、无「下一步」必经）；断言面＝§6-518 |
| 519 | G-CAND-540 | 本批实现（package 联动保全段不缺席：字节保全复制逐项承载，权威说明＝§7-14 ①—⑥；可选 `package_root` 独立根） | `migration/preflight.js`、`migration/copy.js`、`migration/switch.js`、`migration/routes.js`；`library/path-config.js`（`package_root`）；断言面＝§6-519 |
| 520 | G-CAND-541 | 本批实现 | `migration/checkpoint.js`、`migration/resume.js`、启动链；断言面＝§6-520 |
| 762 | GM-150 | 本批实现 | `src/server/backup/format.js` 表清单（排除原图/缓存/凭据）；`backup/create.js`；断言面＝§6-762 |
| 763 | GM-151 | 本批实现 | `src/server/import/artists.js`、`import/marks.js`（已确认身份优先、DPY 只前进）；断言面＝§6-763 |
| 764 | GM-152 | 本批实现 | `src/server/import/queue.js`＋`backup/snapshot.js`（导入前强制快照，失败停止）；断言面＝§6-764 |
| 765 | GM-153 | 本批实现 | `src/server/import/merge.js`（单事务 `withTransaction`，异常整体回滚）；断言面＝§6-765 |
| 766 | GM-154 | 本批实现 | `src/server/backup/retention.js`（import 快照独立保留 5）；断言面＝§6-766 |
| 767 | GM-156 | 本批实现 | `src/server/backup/format.js` 表清单只保留已发布 `crawl_work`、所属 closed `crawl_round` 及其 `crawl_participation`/`crawl_round_stat`；排除 task/event/queue 与 B06 下载任务表；断言面＝§6-767 |
| 768 | GM-157 | 本批实现 | `src/server/backup/daily.js`（每日成功至多一次，默认保留 7）；断言面＝§6-768 |
| 769 | GM-158 | 本批实现 | `src/server/library/path-config.js`（默认同级、自定义 setter、迁移后保留自定义）；`src/web/settings/BackupPanel.vue`；断言面＝§6-769 |
| 770 | GM-159 | 本批实现 | `src/web/settings/ImportPanel.vue` 一次确认流；`import/queue.js` 确认后直接执行；断言面＝§6-770 |
| 771 | GM-160 | 本批实现 | `backup/daily.js` 失败仅写日志；`import/queue.js` 快照失败阻止导入；断言面＝§6-771 |
| 772 | GM-161 | 本批实现 | `backup/daily.js` 当日失败后台重试至成功；成功计数按日唯一；断言面＝§6-772 |
| 773 | GM-169 | 本批实现 | `src/server/bootstrap.js`（quick_check＋recovery 模式）；`backup/restore.js`（待恢复 marker）；`src/web/recovery/RecoveryGate.vue`；断言面＝§6-773 |
| 774 | GM-176 | 本批实现 | `src/server/backup/pre-migration.js`（`db.serialize()` 原始快照，迁移失败可回）；断言面＝§6-774 |
| 775 | GM-181 | 本批实现 | `import/merge.js` 失败即抛、不吞；`backup/create.js` 写失败即失败；断言面＝§6-775 |
| 776 | GM-182 | 本批实现 | 事务边界＝`db.js#withTransaction`；启动不恢复未提交写；断言面＝§6-776 |
| 777 | GM-183 | 本批实现（负向；原件「取消」） | 无 unsaved-edit 导入队列/自动合并；既有保存重试与导入安全不变；断言面＝§6-777 |
| 778 | GM-193 | 本批实现 | `backup` 可含 `library_config`（供本机 restore）；`import/merge.js` 明确跳过 `library_config` 不覆盖；`import/files.js` 按当前根映射 rel_path；断言面＝§6-778 |
| 779 | GM-246 | 本批实现 | `backup/format.js` 表清单（artist/source/`similarity_*`/dpy/work/released `crawl_work`＋closed `crawl_round`/`local_file` owned 下载记录）；`import/works.js`、`import/marks.js`、`import/files.js`；断言面＝§6-779 |
| 780 | GM-247 | 本批实现 | `backup/create.js` 一致快照读（`BEGIN`＋`ATTACH`），不打断后台；断言面＝§6-780 |
| 781 | GM-248 | 本批实现 | `backup/create.js` 单一生成器（daily/manual 同表清单）；断言面＝§6-781 |
| 782 | GM-249 | 本批实现 | `backup/daily.js` 15 分钟轻量检查＋不暂停下载；断言面＝§6-782 |
| 783 | GM-253 | 本批实现 | `import/queue.js` 忙时排队；忙判据＝crawl running＋download busy＋cover 在途＋similarity running；`crawl/scheduler.js`、`download/queue.js`（依赖 @B06（在审）§2.1）读 `isImportPending`；断言面＝§6-783 |
| 784 | GM-254 | 本批实现 | `import/queue.js` 排队即置 pending；crawl/download/cover/similarity 新任务入口暂停；导入后 `resume`；断言面＝§6-784 |
| 785 | GM-255 | 本批实现 | `import/queue.js` 等待 running 清零；失败任务状态保留；导入后恢复重试；断言面＝§6-785 |
| 786 | GM-256 | 本批实现 | `import/queue.js#cancel`（仅 prepared/queued）；running 返回 409；断言面＝§6-786 |
| 787 | GM-257 | 本批实现 | `import/queue.js` 内存态＋`lifecycle/routes.js` 退出时 `cancelAll`；重启不恢复；断言面＝§6-787 |
| 788 | GM-258 | 不涉及（原件明示 Q258-A 原文缺失、不得推断） | 无 Q258 专属分支；行为按 257/308/328；断言面＝§6-788 |
| 789 | GM-259 | 本批实现 | `import/queue.js#prepare` 成功后旧请求 `superseded`；断言面＝§6-789 |
| 790 | GM-260 | 本批实现 | `import/queue.js#prepare` 失败不改旧请求；断言面＝§6-790 |
| 791 | GM-261 | 本批实现 | `import/plan.js` 生成 `previewHash`；`queue.js#confirm` 比对当前数据 hash，过期 409；断言面＝§6-791 |
| 792 | GM-262 | 本批实现 | `import/merge.js` 遇坏记录整体中止、回滚、返回 `badRecord`；断言面＝§6-792 |
| 793 | GM-308 | 本批实现 | `import/queue.js#cancelAll` 不触碰 crawl/download/cover/similarity 队列；断言面＝§6-793 |
| 794 | GM-328 | 本批实现 | 以 257-B/308-A 为唯一基线；无 Q258 补造；断言面＝§6-794 |
| 1071 | RUN-05 | 本批实现（与 787/793/794 同一实现） | 同一 `cancelAll`＋启动不恢复；断言面＝§6-1071 引 §6-787/793/794 |

**跨批说明（不计入 52 seq）**：G-CAND-523 属 @B10 记账；其「设置→数据管理」容器由本批 517 首次落地，B10 只登记入口、不再建第二套页面。B07 的 4 个迁移 seq 与 503 都消费 B06 的补回/封面/下载产物，故施工顺序固定为 B05 M5 → B06 → B07。

## §2 接口契约

### 2.1 备份域（新增）

- `createBackup({db, backupDir, kind, now, registry}) -> {file, bytes, sha256, meta}`。`kind ∈ {daily, manual, import, restore, migration}`；备份文件＝**完整表结构＋过滤后的数据**的 SQLite 数据库（含 `_backup_meta` 表），不是原图/缓存/凭据副本。完整结构保证恢复后 `migrate` 不缺表；被排除表只建空表、不复制行。失败抛 `backup_write_failed`（磁盘/权限）或 `backup_no_space`（容量预检），不写半成品（临时文件 `.part` 失败即删）。
- `listBackups({backupDir}) -> {dir, items:[{file, kind, createdAt, bytes, formatVersion, schemaVersion, dataHash, integrity:'unchecked'}]}`。只读目录与 meta，不打开全库校验（64）。
- `checkBackup({file}) -> {ok, formatVersion, schemaVersion, tables:{[name]:rows}, problems:[{code,detail}], readOnly:true}`。只读打开、`PRAGMA integrity_check`、必需表/列/版本检查；`schemaVersion ≤ 当前`且可经既有 `migrate` 升级视为兼容，`> 当前`不兼容；不写主库、不迁移、不恢复（46）。`ok` 不承诺未来任意环境可恢复。
- `diffBackups({left,right}) -> {compatible, summary:{artists:{added,removed,changed}, sourceLinks:{...}, dpy:{...}, works:{...}, files:{...}}, details:{...}}`。只读两文件；不比较原图字节；不写文件、不合并（50/68）。
- `runDailyIfDue({db, backupDir, now, keep, log}) -> {ran, reason, file?}`。数据 hash 与最近 daily 的 `dataHash` 相同→`reason:'unchanged'`；当日已有成功→`reason:'already_done'`；失败→`log` 记一条并登记重试，reason:'failed'（768/772；771 仅日志不打扰）。
- `pruneBackups({backupDir, dailyKeep, now}) -> {removed:[], kept:[]}`。只清 daily 超额；import 固定 5；`restore/migration` 快照独立；正在使用（删除遇 EBUSY/EPERM 即保留）/未完成（`.part` 不算备份）/恢复保护中（pending-restore 指向的文件）/导入前安全快照不删；删除前验证最新可用版本（53/766）。
- `requestRestore({file, dataDir, now}) -> {ok, pending:true}`；`applyPendingRestore({dataDir, dbFile}) -> {restored, from, safetyFile?}`。恢复不在运行中替换活库：先写 `dataDir/pending-restore.json`，下次启动由 bootstrap 校验、备份当前库（可开时用逻辑备份，损坏时原始文件复制为 safety）、替换文件、删除 marker；当前库损坏时同样可用（773）。
- 恢复失败分类：`restore_invalid`（校验/兼容性不过）、`restore_pending_exists`（已有待恢复 marker，不覆盖）、`restore_copy_failed`（替换失败，原库保留）。恢复列表只列文件与 meta，不预选；用户选择后 restore 前完整校验，校验不过不替换（773）。

### 2.2 导入域（新增）

- `prepareImport({file}) -> {requestId, preview:{counts, changes, conflicts, previewHash}, dataHash, expiresAt}`。只读备份与当前库，生成影响预览；不做任何写（789/791）。
- 旧 schema 备份先在临时副本上经既有 `migrate` 升到当前版本，再生成预览/合并；升级失败返回 `import_incompatible`，不改主库。
- 表级完整性不变量：备份表清单中每张包含数据表必须在 `import/merge.js` 有且只有一个合并处理器；唯一例外是 `library_config`（本机路径配置，导入明确跳过、不覆盖，供 restore 使用）；其余缺处理器时 `prepareImport` 返回 `import_table_unhandled`，不静默丢表、不做部分导入。
- `confirmImport({requestId}) -> {requestId, status:'queued'}`。`404 request_not_found`、`409 preview_stale`、`409 already_running`；确认后不再要求第二次差异弹窗（770）。
- `cancelImport({requestId}) -> {status:'cancelled'}`。仅 `prepared/queued` 可取消；`409 import_running` 表示已开始，只能等事务完成或失败回滚（786）。
- `importStatus() -> {state:'idle|prepared|queued|running|done|failed', requestId?, phase?, badRecord?, error?}`。
- 内部：`planImport`（只读预览）、`mergeImport`（单事务）、`safetySnapshot`（导入前快照）、`onImportDone`（恢复后台任务）。`isBusy()` 由组合根注入，聚合 crawl running、download busy、cover 在途、similarity running 四源；导入等待其归零（783）。失败语义唯一：`import_invalid`（备份校验不过）、`import_incompatible`（版本/迁移不兼容）、`import_table_unhandled`（包含表无合并处理器）、`import_snapshot_failed`（未写主库）、`import_conflict`（身份/文件冲突，整体不写）、`import_bad_record`（坏行，整体回滚并指出 table/key）、`import_write_failed`（写失败，未提交）。所有失败后主库保持导入前状态（765/775/792）。
- 暂时写失败（`SQLITE_BUSY`/锁等待）按有限重试：同一事务最多 3 次、退避 1s/5s/15s；重试仍失败才 `import_write_failed`。成功只提交一次；不把重试次数写进任务成功态（775/776）。

### 2.3 迁移域（新增）

- `checkMigration({root, mode, target}) -> {ok, checks:{path,permissions,space,files,index,conflicts}, risks:[{code,detail}]}`。`root ∈ {gallery, package}`；`mode ∈ {manual, copy}`；只读预检，不移动/覆盖/删除（518/519）。
- `startMigration({roots:[{root,target,mode}], now}) -> {jobId, state:'copying'}`。`roots` 只含用户本次明确勾选的根；gallery 与 package 独立；不因一个根启动而启动另一个（519/520）。
- `migrationStatus() -> {state:'idle|copying|verifying|switching|blocked|done|failed', jobId?, roots:[{root,source,target,phase,copied,total,verified,conflicts}], error?}`。
- `resumeMigration({now}) -> {resumed:boolean, blockedReason?}`。启动时只读 `dataDir/migration/job.json`＋checkpoint；逐项重核授权、两端路径/`dev`、可访问性、权限、容量、已验证文件与检查点；任一不符→`blocked`，不自动复制（520）。
- 错误码：`migration_source_unavailable`、`migration_target_unavailable`、`migration_target_inside_source`、`migration_permission_denied`、`migration_no_space`、`migration_conflict`、`migration_index_mismatch`、`migration_checkpoint_untrusted`、`migration_device_mismatch`、`migration_state_inconsistent`。失败不假报切换；源目录始终保留（519）。

### 2.4 既有面增量

- `PUT /api/ui-prefs/managed_backup_keep_daily`：正整数 1—365；默认 7；键表唯一登记处仍为 `waterfall/prefs.js`（53）。
- `POST /api/library/backup-dir` `{dir}`、`POST /api/library/backup-dir/reset`：自定义/恢复默认备份目录；目录必须存在且可写；写 `library_config.backup_dir`＋`backup_dir_source`（769）。
- `POST /api/library/package-root` `{dir}`：可选第二根；空串＝未配置；只存路径，不建包命名/注册域；联动保全语义唯一说明＝§7-14（519）。
- `GET /api/restore/missing` 的每个 item 增 `thumbnailAvailable`（只读缓存事实）；`GET /api/cover/:workId?localOnly=1`：只查既有缓存，未命中 404，不触发生成/远程抓取（503）。
- 无新增 SSE 事件；数据管理页在操作进行中轮询 `GET /api/import/status`、`GET /api/migration/status`（避免为低频进度新增事件类）。
- recovery 模式（仅 DB 损坏时）：`GET /api/health` → `{status:'db_corrupt', backupDir, backups:[...]}`（backupDir 由 config.libraryRoot 经 `backup-dir.js` 派生；自定义目录不可读时用户可直接输入备份文件绝对路径）；`POST /api/recovery/restore` `{file}` → 校验并写 `pending-restore.json`，响应要求重启；不自动选备份、不自动恢复（773）。

### 2.5 路由面（端点清单）

| 方法 | 路径 | 消费方 | 失败语义 |
|---|---|---|---|
| GET | `/api/backup/list` | `BackupPanel`/`CheckPanel`/`DiffPanel` | `backup_dir_unavailable` |
| POST | `/api/backup/run` | `BackupPanel`「立即备份」 | `backup_write_failed`/`backup_no_space` |
| GET | `/api/backup/file/:name` | `BackupPanel`「导出到…」（raw 字节） | `backup_not_found`/`bad_path` |
| POST | `/api/backup/check` | `CheckPanel` | `backup_not_found`/`backup_invalid` |
| POST | `/api/backup/diff` | `DiffPanel` | `backup_not_found`/`backup_incompatible` |
| POST | `/api/backup/restore` | `BackupPanel`「恢复此备份」/`RecoveryGate` | `restore_invalid`/`restore_pending_exists` |
| POST | `/api/import/prepare` | `ImportPanel` | `import_invalid`/`import_incompatible` |
| POST | `/api/import/confirm` | `ImportPanel` | `request_not_found`/`preview_stale`/`already_running` |
| POST | `/api/import/cancel` | `ImportPanel` | `request_not_found`/`import_running` |
| GET | `/api/import/status` | `ImportPanel` | — |
| POST | `/api/migration/check` | `MigrationPanel` | `migration_*` 预检码 |
| POST | `/api/migration/start` | `MigrationPanel` | `migration_*`/`migration_conflict` |
| GET | `/api/migration/status` | `MigrationPanel` | — |
| GET | `/api/health` | `web/main.js` 启动判定 | recovery 模式返回 `db_corrupt` |
| POST | `/api/recovery/restore` | `RecoveryGate` | `restore_invalid`/`restore_pending_exists` |

## §3 状态持有者登记表
| 持有者 | 状态内容 | 读写方 |
|---|---|---|
| `src/server/backup/daily.js`（工厂闭包，新增登记） | 下一次检查计时器、当日失败重试退避、本次进程内最近一次尝试结果 | 写：daily 自身；读：`backup/routes.js` 状态摘要 |
| `src/server/backup/restore.js`（`dataDir/pending-restore.json`，新增登记） | 待恢复请求的备份路径、请求时刻与请求来源 | 写：`restore/request`；读：`bootstrap.js` 的 `applyPendingRestore` |
| `src/server/import/queue.js`（工厂闭包，新增登记） | prepared 请求、queued 队列、running 状态、previewHash、cancelAll 标记 | 写：queue 自身（prepare/confirm/cancel/run）；读：`import/routes.js`、`import/merge.js` |
| `src/server/migration/checkpoint.js`（工厂闭包＋`dataDir/migration/job.json`＋`checkpoint-<jobId>.jsonl`，新增登记） | 当前 job 的根、阶段、已验证文件清单、checkpoint 校验和 | 写：checkpoint 自身（copy/switch/resume）；读：`migration/resume.js`、`migration/routes.js` |
| `src/web/shell/store.js`（既有豁免持有者） | 数据管理页开合与会话内选中备份/比较项 | 写/读：`App.vue`、`DataManagementPage.vue` 经 store 入口 |
| `src/server/library/path-config.js`（既有持有者） | `library_config` 路径、`backup_dir_source`、`package_root`、切换闸门 | 写：path-config 自身；读：`backup/*`、`migration/*`、`library/routes.js` |

除上表外不新增模块级可变状态。`backup/create.js`、`check.js`、`diff.js`、`import/plan.js`、`import/merge.js`、`migration/preflight.js`、`migration/copy.js` 均为调用期局部状态或纯函数；持久事实只在 sqlite 与上述登记文件。

## §4 每文件一句职责
新增（服务端）：
| 文件 | 职责（一句） |
|---|---|
| `src/server/backup/format.js` | 定义备份文件格式、版本、管理表清单与排除表清单、数据 hash 与文件命名。 |
| `src/server/backup/create.js` | 在一致读事务中把管理表复制成过滤后的 SQLite 备份文件。 |
| `src/server/backup/list.js` | 只读扫描备份目录并按 meta 列出可用备份。 |
| `src/server/backup/check.js` | 只读校验单份备份的完整性、结构与读取兼容性。 |
| `src/server/backup/diff.js` | 只读比较两份兼容备份的实体增删改摘要。 |
| `src/server/backup/daily.js` | 负责每日自动备份的到期判断、失败重试与低活跃窗口调度。 |
| `src/server/backup/retention.js` | 负责 daily/import/restore/migration 各类备份的独立保留与安全清理。 |
| `src/server/backup/snapshot.js` | 负责导入前强制安全快照的创建与失败阻断。 |
| `src/server/backup/pre-migration.js` | 负责数据库 schema 迁移前的原始快照与失败回退。 |
| `src/server/backup/restore.js` | 负责待恢复 marker 的校验、写盘与下次启动替换。 |
| `src/server/backup/routes.js` | 负责备份域 HTTP 边界：列表、生成、文件导出、检查、比较、恢复申请。 |
| `src/server/import/queue.js` | 负责导入请求生命周期：预览、排队、取消、串行执行、重启撤销与后台让位。 |
| `src/server/import/plan.js` | 负责在临时副本上升级旧 schema 并只读生成影响预览与预览过期 hash。 |
| `src/server/import/merge.js` | 负责单事务导入编排（先实体后引用）、失败整体回滚与坏记录定位。 |
| `src/server/import/id-map.js` | 负责按自然键建立旧库到新库的 artist/work/society ID 映射。 |
| `src/server/import/artists.js` | 负责画师、姓名、账号绑定、候选与勾选/抓取集合的谨慎合并。 |
| `src/server/import/societies.js` | 负责社团、社团关系与社团账号的去重合并。 |
| `src/server/import/identity-events.js` | 负责身份事件的按时间追加。 |
| `src/server/import/works.js` | 负责作品、来源、版本、元数据、发布集合、参与记录/轮次统计与归属关系按自然键去重合并。 |
| `src/server/import/marks.js` | 负责 DPY 标记与计算历史的合并（标记只前进）。 |
| `src/server/import/files.js` | 负责画师目录与本地文件/下载记录（owned）按当前图库根重映射 rel_path，写点经 `library/repository.js`。 |
| `src/server/import/review.js` | 负责审核项、审核决定与 AI 建议按 subject 重映射合并。 |
| `src/server/import/similarity.js` | 负责同画师相似轮次、页事实、逐对事实与簇的合并。 |
| `src/server/import/routes.js` | 负责导入域 HTTP 边界：准备、确认、取消、状态。 |
| `src/server/migration/preflight.js` | 负责迁移前路径、权限、容量、文件与索引关系的只读核验。 |
| `src/server/migration/copy.js` | 负责逐文件受控复制、hash 校验、冲突阻止与真实进度。 |
| `src/server/migration/checkpoint.js` | 负责迁移 job 与逐文件检查点的持久化、校验和恢复读取。 |
| `src/server/migration/resume.js` | 负责启动时发现未完成 job、重核条件并决定续传或停住。 |
| `src/server/migration/switch.js` | 负责复制完成后的路径切换、闸门暂停/恢复与失败不切换。 |
| `src/server/migration/routes.js` | 负责迁移域 HTTP 边界：预检、启动、状态。 |
| `src/server/bootstrap.js` | 负责数据库打开、WAL/超时、迁移前快照、完整性判定与 recovery 模式。 |
| `src/server/recovery/routes.js` | 负责数据库损坏时的只读备份列表与恢复申请端点。 |
| `src/server/library/backup-dir.js` | 纯函数：由图库根派生默认备份目录，供 path-config 与损坏恢复共用。 |
| `src/server/db/migrations/<next>_library_backup_columns.sql` | 为 `library_config` 增 `backup_dir_source` 与 `package_root` 两列；编号按施工时最大号+1 分配。 |

修改（服务端）：
| 文件 | 增量（一句） |
|---|---|
| `src/server/db.js` | 打开库时设 WAL/busy_timeout，并导出待迁移版本判定。 |
| `src/server/main.js` | 改用 bootstrap，接线 backup/import/migration 与启动恢复链。 |
| `src/server/http/routes.js` | 装配 backup/import/migration 三域路由与依赖注入。 |
| `src/server/library/path-config.js` | 改用 `backup-dir.js` 的派生规则；增自定义备份目录、`package_root`、迁移后保留自定义目录。 |
| `src/server/library/routes.js` | 增备份目录/包目录端点，透传 path-config。 |
| `src/server/lifecycle/routes.js` | 退出时调用 `importQueue.cancelAll('backend_exit')`，不阻塞其他任务。 |
| `src/server/waterfall/prefs.js` | 注册 `managed_backup_keep_daily` 与正整数校验。 |
| `src/server/crawl/scheduler.js` | 取任务入口读注入的 `isImportPending`，排队期间不认领新任务。 |
| `src/server/crawl/engine.js` | 注入导入完成后的 resume 回调，重试循环在 pending 时让位。 |
| `src/server/cover/routes.js`（@B06 在审） | 增 `localOnly=1` 只读缓存分支，不触发生成。 |
| `src/server/cover/generator.js`（@B06 在审） | 增 `busyCount()` 只读面与 `isImportPending` 新任务闸，供导入忙判据/让位。 |
| `src/server/restore/routes.js`（@B06 在审） | item 增 `thumbnailAvailable` 只读字段。 |
| `src/server/download/queue.js`（@B06 在审） | 增 `isImportPending` 检查与 `busyCount()` 只读面，供导入让位。 |
| `src/server/similarity/runner.js`（@B05 M5） | 增 `isRunning()` 只读面与 `isImportPending` 新任务闸，供导入忙判据/让位。 |

新增/修改（web）：
| 文件 | 职责/增量（一句） |
|---|---|
| `src/web/settings/DataManagementPage.vue` | 数据管理单页容器：备份、导入、检查、比较、图库位置与迁移五分区。 |
| `src/web/settings/BackupPanel.vue` | 备份管理：列表、立即备份、保留数、备份目录、恢复入口。 |
| `src/web/settings/ImportPanel.vue` | 导入与恢复：选文件、校验、影响预览、确认、排队/取消/状态。 |
| `src/web/settings/CheckPanel.vue` | 备份检查：选一份、只读结果与问题清单。 |
| `src/web/settings/DiffPanel.vue` | 备份比较：选两份、兼容性与增删改摘要。 |
| `src/web/settings/MigrationPanel.vue` | 图库位置与迁移单页：当前/目标、核验、风险、两种模式、进度与结果。 |
| `src/web/settings/backup-model.js` | 备份列表/选择/状态文案纯函数。 |
| `src/web/settings/import-model.js` | 导入请求状态与预览展示纯函数。 |
| `src/web/settings/migration-model.js` | 迁移预检/进度展示纯函数。 |
| `src/web/recovery/RecoveryGate.vue` | 数据库损坏时的阻断页：列出备份、用户选择、申请恢复、重启提示。 |
| `src/web/restore/RestoreCard.vue` | 单条补回卡片：缩略图或「无可用缩略图」、画师、ID/链接、缺图态、勾选框。 |
| `src/web/restore/RestoreGrid.vue` | 补回清单的缩略图卡片网格容器。 |
| `src/web/restore/RestorePanel.vue`（@B06 在审） | 主视图改为 `RestoreGrid`，勾选/全选/清空语义不变。 |
| `src/web/shell/SettingsDialog.vue` | 增「数据管理」入口，打开 `DataManagementPage`。 |
| `src/web/shell/store.js` | 增 `dataManagementOpen` 会话态与选中项。 |
| `src/web/App.vue` | 挂载数据管理页与 recovery gate。 |
| `src/web/main.js` | 启动先查 `/api/health`，`db_corrupt` 时挂 RecoveryGate。 |
| `src/web/api.js` | 增 backup/import/migration 请求封装。 |

**迁移号不预占**：B05 M5 已用 `017_similarity.sql`、`018_dpy.sql`；B06 方案里的 `017_download.sql`／`018_restore.sql` 号序待其二审改号。B07 的新迁移只在施工时按当时最大号+1 落地（逻辑名 `library_backup_columns`），不占用 017—019，不与在途批次抢号；方案不预写具体三位编号。

**视觉基线**：所有新增 UI 只复用 `src/web/shell/tokens.json` 与既有模态/卡片/按钮/间距构件（`gapPx=8`、`radiusPx=6`、150 ms Ease-out），不自造配色、间距刻度或第二套卡片语言；数据管理页沿用 `SettingsDialog`/`LogsModal` 的遮罩—对话框—按钮形态。

**体积红线**：`src/server/main.js` 现 15592 B；本批只允许净增接线行，若逼近 20 KB 即把启动编排继续下沉 `bootstrap.js`。`src/web/App.vue` 4217 B、`SettingsDialog.vue` 9438 B 有空间；`DataManagementPage.vue` 只做容器与分区，单面板各自 <20 KB。所有新文件按功能边界预拆，施工不得产出超限文件再事后拆。

## §5 依赖顺序表与施工 M 切分建议

### 5.1 本批消费的数据

| 本批消费 | 提供方 | 提供批次/状态 |
|---|---|---|
| `library_config`、`local_file`、`artist_folder`、rel_path 语义、切换闸门 | `library/path-config.js`、`library/repository.js` | B03 已收口 |
| crawl 取任务/重试入口、running 任务事实 | `crawl/scheduler.js`、`crawl/engine.js`、`crawl/repository.js` | B04 已收口 |
| DPY 表 `dpy_marker`/`dpy_computation`/`dpy_target`/`dpy_account_result` | `src/server/db/migrations/018_dpy.sql`（B05 M5） | **未收口；M1 必须等其交付** |
| 下载任务表/队列 busy 事实 | `download/queue.js`、B06 M1 下载任务迁移（具体号以 B06 施工为准） | @B06（在审） |
| 普通封面缓存只读面与在途集合 | `cover/cache.js`、`cover/generator.js`、`cover/routes.js`（B06 M3） | @B06（在审） |
| 相似度检索运行态 | `similarity/runner.js`（B05 M5） | 未收口；M2 的忙判据依赖其运行态查询 |
| 缺失原图清单与补回勾选纯函数 | `restore/routes.js`、`restore-model.js`、`RestorePanel.vue`（B06 M4） | @B06（在审） |
| 设置→数据管理容器（G523） | 本批 517 首次落地 | B10 只记账；不重复建 |

**排期硬约束**：M1 依赖 B05 M5 的 DPY/相似度表与 B06 全部迁移（备份文件需完整 schema）以及 779 的备份内容；M2 依赖 B06 M1 下载队列与 B05 M5 相似度运行态（783—785 忙判据）；M3 依赖 B06 M3/M4（封面 localOnly 与补回面板）。缺提供方的 M 不得排在前。

### 5.2 施工 M 切分建议（按功能边界，不按文件切；共 52 seq）

| M | 主题 | seq（计数） | 关键产出 |
|---|---|---|---|
| M1 | 备份、恢复与只读检查/比较 | 27,29,35,46,50,53,62,64,68,70,762,767,768,769,771,772,773,774,779,780,781,782（22） | `backup/format.js`、`create.js`、`list.js`、`check.js`、`diff.js`、`daily.js`、`retention.js`、`restore.js`、`pre-migration.js`、`routes.js`；`bootstrap.js`、`recovery/routes.js`、`RecoveryGate.vue`；`library/backup-dir.js`＋`path-config.js` 备份目录增量＋唯一迁移（迁移列含 `package_root`，setter 随 M3）；`BackupPanel`/`CheckPanel`/`DiffPanel`；`managed_backup_keep_daily` |
| M2 | 导入事务与重启撤销 | 763,764,765,766,770,775,776,777,778,783,784,785,786,787,788,789,790,791,792,793,794,1071（22） | `import/queue.js`、`plan.js`、`merge.js`、`id-map.js`、`artists.js`、`societies.js`、`identity-events.js`、`works.js`、`marks.js`、`files.js`、`review.js`、`similarity.js`、`routes.js`；`backup/snapshot.js`；`ImportPanel`；@B05/@B06 的 busy/让位增量 |
| M3 | 图库迁移与补回卡片网格 | 37,55,59,503,517,518,519,520（8） | `migration/preflight.js`、`copy.js`、`checkpoint.js`、`resume.js`、`switch.js`、`routes.js`；`DataManagementPage`、`MigrationPanel`；`RestoreGrid`/`RestoreCard`；`SettingsDialog` 入口 |

M3 的 seq 只有 8 条，但 517—520 每条义务段 8 段（入口/单页/两模式/续传/两库/安全/继承/不虚报），施工量不低于 M1 的 20 条；不按条数平均切。

## §6 验收断言
逐 seq 至少一条可运行断言；用例名形态 `B07-<seq> <语义>`。负向规则一律「缺席/零调用/零词面」断言；依赖段只覆盖本批交付面并标注依赖。

| seq | 断言 |
|---:|---|
| 27 | `B07-27 无跨电脑自动同步`：备份/导入/迁移三域路由与导出面枚举无 sync/remote/upload 入口；域内 `fetch`/`http` 调用 0 命中 |
| 29 | `B07-29 无备份口令加密`：备份 meta/UI/路由无 password/passphrase/encrypt 字段；备份表清单 `platform_credential` 行数 0；既有凭据防护测试仍绿 |
| 35 | `B07-35 无原图第二副本`：磁盘加 100 张原图（不写管理库）前后，备份文件字节不变；备份目录无图片文件；无 backup-originals 入口；迁移目标＝新活库、非备份功能（519 要求源保留） |
| 37 | `B07-37 无便携版/自启`：路由/配置/启动器无 portable/auto-start 入口；`POST /api/migration/start` 普通迁移可用 |
| 46 | `B07-46 单份只读检查`：损坏/缺表/版本过新三 fixture 分别返回 problems；检查前后主库文件 sha256 不变；UI 不写「保证可恢复」 |
| 50 | `B07-50 双份只读差异`：两份 fixture 的 added/removed/changed 计数与预期一致；主库 sha256 不变；无 image/original 比较字段；无独立图库统计字段 |
| 53 | `B07-53 可配置日常保留数`：PUT=3→5 份日常只留 3 份最新；import 快照 5 份不被清；EBUSY/未完成/pending-restore 指向文件保留；非法值 400 |
| 53 | `B07-53 校验通过才删超额`：最新 daily integrity_check 通过→才执行超额删除并产生 removed；反例（跳过 integrity_check 直接删超额）→必须红 |
| 53 | `B07-53 校验失败中止清理`：最新 daily integrity_check 失败→中止清理，removed 为空、全部现有 daily 保留；反例（校验失败仍删）→必须红 |
| 55 | `B07-55 无单图完整性检查入口`：路由/UI 词面与调用 0；`presence.verifyPresence`、GM-270/163 既有用例仍绿 |
| 59 | `B07-59 无单图改径修复`：无 set-path/relink 端点；整库迁移端点存在；库外图片入口 0；GM-025/026 历史保留用例仍绿 |
| 62 | `B07-62 无单画师导出`：backup 路由无 artistId/artist-scoped 参数；完整备份仍生成 |
| 64 | `B07-64 无备份后台健康复核`：daily 到期检查不调用 `checkBackup`；旧备份文件 mtime 不变；check 仅用户请求触发 |
| 68 | `B07-68 差异结果不落文件`：diff 响应为 JSON；无 diff 下载/导出端点；无合并/恢复调用；请求前后备份目录清单不变 |
| 70 | `B07-70 无备份备注`：`_backup_meta` 键集无 note；UI 无备注输入；辨认字段只有日期/大小/类型/hash |
| 503 | e2e `B07-503 缩略图卡片网格`：补回清单渲染卡片网格（checkbox/画师/ID/缺图态）；无缓存→「无可用缩略图」；封面请求只带 `localOnly=1`，无远程预取；缩略图有无不改变 `owned/present` 判定；B06-805—808 勾选用例仍绿；无独立叠图对比/顶栏新入口 |
| 517 | e2e `B07-517 数据管理内图库分区`：设置→数据管理→图库位置与迁移可达；同页可见备份/导入/检查/比较分区；顶栏无第八入口 |
| 518 | e2e `B07-518 单页无向导`：迁移页同屏显示当前目录、目标、核验结果、风险、执行与结果；无必经「下一步」按钮 |
| 519 | integration `B07-519 受控复制与手动核验`：两模式可用；同内容目标文件跳过；不同内容/同名→冲突且不覆盖；源文件保留；逐文件 hash 校验；gallery/package 独立；未达校验不切换 |
| 519 | integration `B07-519 包联动保全`：package 根迁移前后文件名字面集合不变（画师目录名与 .mpkg/.bin 原名保留）；迁移后管理库路径事实（画师目录＋rel_path，pid/yid 归属或登记路径索引的「或」分支）在新根逐条解析命中、行集不变；gallery 根迁移不启动 package 根复制、不改 package 根任何文件，反向同理 |
| 520 | integration `B07-520 重启自动续传`：中断 job→重启自动发现并续传；设备/路径/权限/容量/checkpoint 任一不符→blocked 不复制；只恢复已启动根；不删源、不改 package 二进制 |
| 520 | integration `B07-520 续传联动保全`：续传仅限用户曾明确启动的根，另一根不启动且文件字面集合不变；package 每个文件 sha256 续传前后相等（不改写二进制）；迁移完成后既有合法改名链在新根行为不变（改名后路径事实解析命中，复用既有改名入口） |
| 762 | `B07-762 导出不含原图缓存凭据`：备份不含原图字节/封面缓存；原图目录不读；`platform_credential` 0 行 |
| 763 | `B07-763 谨慎合并`：旧备份 DPY 边界早于当前→当前保留；已确认画师名称/绑定不被覆盖；新别名/账号可增 |
| 764 | `B07-764 导入前安全快照`：备份目录不可写→导入状态 failed 且主库 sha256 不变；快照成功→导入继续 |
| 765 | `B07-765 整体回滚`：注入第 N 行坏记录→事务回滚；导入前后各表计数与主库 sha256 一致；无半导入 |
| 766 | `B07-766 导入快照保留5`：连续 7 次导入只留 5 份 import 快照；与 daily 7 份互不混 |
| 767 | `B07-767 导出不含临时任务`：备份无 crawl_task/crawl_task_event/rescan_queue 与 B06 下载任务表；crawl_work 只有 released/partial_released，crawl_round 只有其所属 closed 轮，participation/stat 只随这些轮 |
| 768 | `B07-768 每日至多一次`：同日两次数据变化只 1 份 daily；无变化 0 份；保留数 7 |
| 769 | `B07-769 默认备份目录同级`：root=`.../1an`→backupDir=`.../1an_backup`；自定义保留；图库迁移后默认跟随、自定义不丢 |
| 770 | `B07-770 无额外最终预览`：confirm 后无第二次差异模态；e2e 断言只有一次影响预览；失败整体回滚 |
| 771 | `B07-771 失败仅日志/导入前阻断`：daily 失败只写日志、无 toast/通知；pre-import 快照失败→导入不启动 |
| 772 | `B07-772 当天失败重试`：失败 2 次后成功→当日成功 1 份；重试期间不产生第二份成功 |
| 773 | `B07-773 损坏时用户选备份`：quick_check 失败→RecoveryGate 列默认目录备份并允许输入路径；无预选/自动选择/自动恢复；选择→pending marker→重启恢复并留 safety 文件 |
| 774 | `B07-774 迁移前快照`：有待迁移版本→启动生成 pre-migration 快照；迁移抛错→库仍可开且 user_version 不变 |
| 775 | `B07-775 写入失败不假报`：注入一次 SQLITE_BUSY→有限重试后成功且只提交一次；持续 BUSY/磁盘错→failed、库未变、状态不为 done |
| 776 | `B07-776 重启真实状态`：事务中 kill→重启后为最后提交态；无伪造成功行；import 请求不自动恢复；既有 crawl/download 恢复用例仍绿 |
| 777 | `B07-777 取消未保存协调`：无 unsaved-edit 导入队列/自动合并代码；既有保存重试与导入安全用例仍绿 |
| 778 | `B07-778 跨机保留新图库路径`：备份可含旧 `library_config`；导入流程对 `library_config` 零写入，导入后 `library_root` 仍为新机当前值；rel_path 映射新根 |
| 779 | `B07-779 备份内容完整`：fixture 含 artist/source/similarity/dpy/work/released `crawl_work`/`local_file` owned→备份各表行数>0；恢复后逐项可读且瀑布流已发布集合可见 |
| 780 | `B07-780 手动导出不打断`：导出期间并发 crawl/download 写入成功；本次备份不含导出开始后的新变化；一致快照 |
| 781 | `B07-781 自动/手动同覆盖`：同数据下 daily 与 manual 表清单/行数/hash 一致；各自可独立恢复 |
| 782 | `B07-782 空闲时机不停止下载`：daily 触发时下载任务仍 running；备份完成不取消任务；无 pause 调用 |
| 783 | `B07-783 忙时排队不中断`：crawl/download/cover/similarity 任一 running→confirm 后 import=queued；running 任务不被取消；四源归零才开始 |
| 784 | `B07-784 排队后暂停新任务`：queued 期间 crawl/download/cover/similarity 均不启动新任务；import 完成后 resume |
| 785 | `B07-785 无限重试让位`：crawl/download/cover/similarity 的失败重试在 import queued 时不再启动；失败状态保留；导入后恢复重试 |
| 786 | `B07-786 未开始可取消/已开始不可`：queued cancel→cancelled 且 0 写；running cancel→409 import_running |
| 787 | `B07-787 关闭撤销未开始`：queued 时退出→cancelAll；重启 status=idle，旧请求不执行 |
| 788 | `B07-788 Q258 不推断`：代码/路由/状态无 Q258 专属分支；257/308/328 断言通过 |
| 789 | `B07-789 原请求失效重选`：cancel/exit 后 prepare 新文件→旧 requestId 失效；新预览有效 |
| 790 | `B07-790 新请求成功才淘汰旧`：prepare 成功→旧失效；prepare 失败（坏文件）→旧仍可 confirm |
| 791 | `B07-791 旧预览失效`：preview 后库变化→confirm 返回 409 preview_stale；重新 prepare 显示最新影响 |
| 792 | `B07-792 坏记录整体暂停`：坏记录→failed 且 badRecord 指出 table/key；库无部分导入；可重新 prepare |
| 793 | `B07-793 取消不阻塞恢复`：queued cancel→crawl/download/cover/similarity 中断任务仍按既有 recover 恢复；无跨任务取消 |
| 794 | `B07-794 基线 257/308`：重启后 import idle；重新选择/校验/预览/确认全链；其他任务恢复不受阻 |
| 1071 | `B07-1071 RUN-05 重启前待确认`：引用 §6-787/793/794 同一断言集，单一实现三行共用 |

## §7 `[选择]` 清单

1. **备份文件格式＝完整表结构＋过滤数据的 SQLite 数据库副本，不是 JSON，也不是整库原样复制**。生成时同一连接 `ATTACH` 备份文件、`BEGIN` 后先建全表结构、再逐表复制入选数据，保证一致快照且测试可用 `:memory:` 主库。理由：同一文件可同时服务只读检查、双份比较、事务导入与损坏恢复；完整结构保证恢复后不缺表，`PRAGMA integrity_check` 直接可用；整库数据复制会带出凭据与临时任务（762/767）。替代＝JSON 导出（恢复损坏库需先重建，链路更长）。
2. **管理表清单＝身份（含 identity_event）/归属（含审核项/决定/AI 建议）/作品/来源/`similarity_*` 同画师相似关系/DPY/画师目录与本地文件（含 owned 下载记录）/已发布 `crawl_work`（`release_state ∈ released/partial_released` 且 `settlement='settled'`）＋所属 closed `crawl_round` 及其 `crawl_participation`/`crawl_round_stat`/`library_config` 本机路径配置（仅供 restore；只复制 root/backup_dir/source/package_root/history 稳定列，`pending_root`/`migration_state` 归一为空/idle）；排除凭据、登录账号、`ui_pref` UI 偏好、`source_priority`/`source_adapter` 本机种子与来源配置、缓存、日志、端口观测、crawl_task/crawl_task_event/rescan_queue 与 B06 下载任务表（临时任务）**。理由：779 列出的管理事实必须在内，767/762 排除的必须在外；已发布集合是瀑布流可见性的前提，但候选/任务/事件/队列属临时；restore 需要恢复本机路径，import 则明确跳过 `library_config` 以保留新机现值（778）。替代＝按表名通配（会把未来临时表带进备份，违反 767）。下载记录＝`local_file.owned` 持久事实；下载任务表整表排除。
3. **备份目录自定义＝`library_config.backup_dir_source ∈ {default,custom}` 新列**。理由：GM-172 只要求默认目录随图库迁移更新，自定义必须保留；单一表示仍在 `library_config`。替代＝另建 ui_pref 键（同一路径两处表示，违反最高要求 5）。
4. **每日备份触发＝启动补偿＋每 15 分钟轻量数据 hash 检查＋失败退避重试，不测「是否空闲」；定时器 `unref()`，不阻止进程退出**。理由：782 要求当日变化且无成功当日备份时「在较空闲时机」完成一次；WAL 读快照不阻塞写入，检查可在任意时刻跑且不停止下载。替代＝固定 04:00 单窗口（当天 04:00 后的变化要等到次日，不满足「当日」）；或按 crawl/download 空闲事件触发（需要 B04/B06 各加完成事件）。
5. **数据变化判定＝对管理表做内容 hash，与最近一份 daily 的 `_backup_meta.data_hash` 比较；hash 在同一复制事务内按已复制行计算**。理由：不需要给所有写路径加版本号；备份文件自带基准，且 hash 与文件内容同快照。替代＝全局 dataVersion 计数器（要改 B03—B06 全部写点），或先算 hash 再复制（并发写会造成 hash 与文件不一致）。
6. **保留清理的「最新可用版本」验证＝打开最新一份 daily 做 integrity_check，通过才按超额删除**。理由：53 要求先验证保留最新可用版本；只验证将被保留的那份，不后台复核全部旧备份（64）。替代＝定期全量健康检查（违反 64）。
7. **导入合并的自然键**＝artist 先按 `(platform, account_uid)` 命中既有账号，再按当前标准名，最后新建；work 按 `(source, source_pid)` 命中，再新建；society 按 `(name, source_url)`；已发布轮按 `batch_id` 命中，冲突时生成新 `batch_id` 并重映射 `crawl_work.round_id`；勾选/抓取集合取并集，不删除新机现有集合；审核决定/AI 建议的 payload/before/evidence 中已知 `workId`/`artistId`/`pid` 键按 map 重写，未知键保留原文并在预览列为风险。理由：这是新库可稳定核对的键，不依赖旧库本地自增 id；并集符合「谨慎合并」且不倒退用户选择。替代＝直接复用备份 id（跨库冲突会串行）或整表替换（会丢新机选择）。
8. **DPY 只前进的判定**＝比较边界作品在 `work_source.posted_at` 的日期；新备份更晚才更新，无法比较则保留当前。理由：763 只禁止旧备份倒退，不禁止新备份前进；posted_at 是既有单一日期事实。替代＝只插不改（会丢掉新备份的前进）。
9. **导入请求不持久化**：prepared/queued 只在内存；退出即 `cancelAll`，重启 status=idle。理由：787/793/1071 明确要求重启不得自动执行旧请求；持久化反而要造撤销表。替代＝持久队列表（需要额外状态机，且必须保证启动不恢复）。
10. **迁移检查点＝`dataDir/migration/job.json`＋`checkpoint-<jobId>.jsonl`，不落 sqlite**。理由：检查点在目标盘/源盘可能离线时仍须可读，放 dataDir 不受图库盘影响；用校验和防篡改/截断。替代＝`library_config` 列（与 B03 的 staging 状态混为一张表，难表达逐文件清单）。
11. **迁移设备身份＝`fs.statSync(root).dev`＋`realpath`＋目标存在性**。理由：Windows 上 `dev` 为卷序列，能识别「同盘符不同卷」；520 要求不以盘符相同认定内容相同。替代＝卷标/`vol` 命令（平台相关、需子进程）。
12. **受控复制冲突判定＝目标同 rel_path 且 size+sha256 相同→跳过；不同→冲突停止；不覆盖**。理由：519「真正同一份内容」可字节验证；不承诺跨盘原子回滚。替代＝按 mtime 判断（不可靠）。
13. **迁移闸门＝复用 `path-config.gate` 的 `pause('migration')`/`resume('migration')`，不新建闸门；复制期暂停全部正式图片保存，抓取/预览/相似度等未受影响任务继续**。理由：整根搬迁期间每一次正式保存都落旧根，均属受影响；GM-173 的保存暂停已有唯一闸门。替代＝独立迁移锁（同一事实两处表示）。
14. **package 根＝`library_config.package_root` 可选第二根；迁移对该根只做字节保全复制与路径切换，不新建包命名/注册管理域；G540/G541 的联动保全义务段（`rule-table.md:28—:29`）由字节保全复制逐项承载**：①保留旧画师目录名——`migration/copy.js` 按 rel_path 原名逐字节复制、不重命名（断言 `B07-519 包联动保全`：文件名字面集合迁移前后不变）；②匹配的 `.mpkg/.bin` 文件名——同一复制路径原名保留、字节不动；③pid/yid 归属或登记路径索引——G540 原文为「pid/yid 或登记路径索引」二选一，新工程取路径索引分支，载体＝管理库既有路径事实（画师目录＋`local_file.rel_path`，`library/presence.js` 既有核验），相对布局不变使该索引在新根下仍指同一文件、包内归属事实不变（断言 `B07-519 包联动保全`：迁移后逐条解析命中、行集不变）；④数据库真实路径索引与合法画师改名联动——迁移只切根指针（`library_config` 路径列），画师/文件路径事实行集不变，真实根切换即重映射；合法改名仍走既有改名链，迁移不触发改名数据（断言 `B07-520 续传联动保全`：迁移后既有改名链在新根行为不变）；⑤路径迁移重映射真实根目录——`migration/switch.js` 经既有 `path-config` 根切换（stageRoot/commitRoot），路径事实按新根解析（断言 `B07-519 包联动保全`）；⑥不改写 package 二进制——逐文件字节复制＋sha256 核验，续传前后每文件 sha256 相等（断言 `B07-520 续传联动保全`；§6-520 既有「不改 package 二进制」不变）。替代＝把 mpkg 建成完整包管理域（无规则依据，违反第 4 项）。
15. **数据管理页组织＝一个模态页内五个分区（备份/导入/检查/比较/迁移），迁移分区内部单页同屏**。理由：G523 要求单一入口内分区；518 只禁止迁移分区强制多页，不禁数据管理总页分区。替代＝设置首页并列入口（517 明禁）。
16. **恢复损坏库＝写 `pending-restore.json`，下次启动替换 DB 文件，不在运行中换活库**。理由：Node sqlite 连接与各域仓储持有句柄，运行中替换不可控；重启替换可验证、可留 safety 文件。替代＝运行中 `ATTACH` 重建（凭据/临时表丢失路径更复杂）。
17. **迁移前快照＝`db.serialize()` 原始库字节，写入 backupDir 的 `kind=migration` 文件，并在落盘后补写 `_backup_meta`（format/kind/schemaVersion），使其可被同一 check/restore 链识别；保留 5 份**。理由：774 要求迁移前安全快照且失败整体回滚；原始字节可原样回退。该文件含密文凭据列，仅作本地安全快照、不作为手动导出，导出面仍按 762 排除凭据。替代＝逻辑备份（旧 schema 的表可能不被新 registry 识别）。
18. **进度展示＝轮询 `GET /api/import/status`、`GET /api/migration/status`，不新增 SSE 事件**。理由：备份/导入/迁移是低频操作，轮询不引入第二事件类。替代＝`MAINTENANCE_CHANGED` SSE（需新增事件与前端订阅，收益低）。
19. **数据库并发读快照＝`openDatabase` 设 `PRAGMA journal_mode=WAL`＋`busy_timeout=5000`**。理由：780 要求手动导出不打断后台任务；WAL 允许一个写者与读快照并存，备份复制不长时间阻塞下载/抓取写。替代＝默认 rollback journal（读事务期间写者被阻塞）。
20. **暂时写失败＝同一事务有限重试 3 次（1s/5s/15s）**。理由：775 要求写失败维持未完成、恢复后再安全写入且不假报；有限重试覆盖短暂锁竞争，持续失败仍如实失败。替代＝无限重试（可能永远不返回，且难判定终态）。
21. **不建「待写入」持久队列**：持久事实只以已提交事务为准；未提交写在进程中断时由 SQLite 回滚，重启按真实提交态呈现。理由：776 要求重启按真实状态恢复、不假造成功；另建待写队列会与事务/备份形成第二套状态机。替代＝WAL 帧之外的写队列（无规则依据，违反第 4 项）。
22. **783—785 的「数据库写任务」范围为 crawl/rescan/download/cover 生成/相似度检索五条后台链；导入期间 UI 单用户写操作由数据管理页自身阻塞，不建全局写锁**。理由：这五条链是持续自动重试、会长期抢占写入的来源；全局写锁会侵入所有域且无法证明不重不漏。替代＝所有写入口统一排队（改动面过大，且 UI 写在本机单用户下不构成无限重试）。
23. **导入合并的写点集中在 `import/merge.js`＋按实体拆的合并函数，按各表既有唯一约束（`work_source(source,source_pid)`、`account(artist_id,platform,account_uid)`、`local_file(artist_id,rel_path)` 等）合并；不复用 `admission` 的运行时回调**。理由：导入是历史数据合并，不是新抓取发布；调用 admission 会把备份行当新记录触发候选/发布副作用。唯一约束仍由 DB 单点保证，导入函数不复制判定公式；导入后由既有 `library/presence.js` 核查重建本地状态。替代＝复用 admission（副作用与事件不可控）或整库替换（丢新机数据）。

## §8 五项要求逐条表态与自检指纹

1. **功能完整**：§1 52 行逐 seq 归属＋落点；§6 逐 seq 断言；依赖段如实标注（503 依赖 @B06 补回/封面、783—785 依赖 @B05/B06 运行态、M1 依赖 B05 M5 DPY/相似度表与 B06 schema）；517 的 G523 容器标注归 @B10；788 按原件明示「不涉及」，不以缺失原文补造行为。没有把「计划」当证据，收口时按第一段核可运行证据。
2. **模块化**：依赖单向（routes→域→注入的既有单点；backup 不 import import，import 不 import migration；跨域只读经既有 repository/查询函数）；§4 每文件一句职责，无「还…还…」；新代码零 `extends`，全部工厂注入/组合根装配；§3 登记 daily/restore/queue/checkpoint 四个新增持有者与既有豁免；单文件按功能预拆，`main.js` 逼近 20 KB 即继续下沉 bootstrap。
3. **禁止补丁套补丁**：备份生成只有一个 `create.js`，daily/manual/import/restore 共用；导入合并只有一个 `merge.js`＋按实体拆的纯合并函数；迁移复制只有一个 `copy.js`，手动核验与受控复制共用 `preflight.js`；路径切换复用 `path-config.stageRoot/commitRoot`，不写第二套切换；闸门复用既有 `gate`，不新建锁。
4. **禁止给不存在的东西加判定**：不建同步、备份口令、单图检查、单图改径、单画师导出、diff 文件导出、备份备注、便携版、Q258 分支；package 根只在用户配置后出现，不预置包命名/注册域；`check` 通过不写「保证可恢复」；导入队列不持久化，不为「以后可能恢复」建表。
5. **必须留下良好的修改空间**：表清单/版本只在 `backup/format.js`；备份目录语义只在 `path-config.js`；导入请求状态只在 `import/queue.js`；迁移 job 只在 `migration/checkpoint.js`；UI 五个分区各自独立文件。单点改动不跨域牵连，后续加表/加实体只改 format/对应 merge 文件。

指纹口径：末行指纹对「除末行指纹行外的整文件」实测（与 B06 §8 同口径；指纹行自引用哈希不可自证，复核时去除末行后重算三值即应一致）。

PLAN_B07: DONE bytes=56818 lines=353 sha256=eca57f1dd26f15bec0c5da8ee2545bf8933af1502d0668800a3684734f31aff7
