# 第5阶段｜备份与运行可靠性前置调研（group 只读盘点）

- 日期：2026-12-19
- 席位：Magpie `group/group`（high），只读
- 范围：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md` 第 72–79 行四项义务
- 边界：未读生产库、未启动/停止服务、未跑测试或构建、未改产品与测试、未提交；仅写本报告
- 结论先行：**四项义务的"功能主体"都已在工作树里，但两类缺口尚未闭环**——(1) 旧版夹具是"伪旧库"，三条红测试并非产品 bug，且修掉 050 后还会撞上 051 的第二处重复列；(2) 同画师同类失败合并的产品逻辑正确，`1006/F-01` 红在测试自己的期望值写错。跨日 OOM 与增量摘要已实现且有真实桌面证据，但"11:25 旧实例无监听"的退出原因仍无证据，属真正未决。

---

## 0. 判据（项目最高要求五项，原文）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许 `@state-holder` 登记在案，现存豁免 `store.js`、`panel-stream.js`）。**单文件上限 20 KB**，超限只能按功能边界拆分。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 1. 四项义务总览

| # | 义务（台账 76–79 行） | 当前实况 | 真缺口性质 | 待办 |
|---|---|---|---|---|
| A | 旧版备份恢复、预览、数据库升级用**真实旧版夹具**验证；保留原备份及账号/端口升级语义 | 恢复/预览/升级链路完整；三条红测试的夹具是"当前库删几列"的伪旧库，未删 050/051 新增列 | **测试构造缺陷**（非产品 bug）；修法应是"按迁移文件真实建旧库" | 重写三条夹具；补 051 第二处重复列；真实旧样本待授权取样 |
| B | 复用分步备份与增量摘要，证实跨日长期运行及内存；核对生产退出原因（11:25 无监听） | 分步生成、流式摘要、日备只读连接+`previousHash` 跳过均已实现（未提交）；跨日 OOM 有红→绿证据与真实桌面验收 | 功能已落地；**11:25 退出原因无证据**；手动大库仍同步占用调用线程 | 补 `previousHash` 直达用例；实机核对退出原因；手动备份分步化待评估 |
| C | 同画师同类型失败通知更新去重；核实真实显示与交互 | 产品合并逻辑完整（唯一 key、唯一目标解析、左右同一入口）；`1006/F-01` 红在测试期望写错 | **测试期望缺陷**；产品无 bug | 修正 F-01 断言；补 UI 真实交互实机核对 |
| D | 取得定向和独立门禁证据 | 本单不执行验证（派单禁止） | 流程项 | 见 §5 命令清单 |

---

## 2. A｜旧版备份恢复、预览、数据库升级

### 2.1 用户目标

用**实际旧版本结构**验证三件事：旧备份能恢复、旧备份能被只读预览/导入预览、旧库升级后账号与端口配置原样保留。用户 2026-12-19 裁定 26–28 均判 Bug，但同时明确：**不能把"新版结构削减不全的伪旧库"当产品 bug**。

### 2.2 当前实况

三条红测试都失败在同一处：`migrate` 执行到 050 时报 `duplicate column name: scan_stamp`。

- `tests/integration/backup/773-corrupt-recovery-mode.test.js:193`（F06 兼容旧版恢复）——降级 SQL 在 `:200-213`，删了 042/043/046/047 等表列，**没删 `local_file.scan_stamp`**。
- `tests/integration/import/789-readonly-prepare.test.js:32-53`——同样手工降级到 v31，`:33-48` 未删 `scan_stamp`。
- `tests/integration/platform/1098-unified-ports.test.mjs:88-108`——`:90-98` 未删 `scan_stamp`，`:102` `migrate(db)` 直接抛。

三处共用的降级辅助是 `tests/integration/_pre-045.js:1-12`，它只处理 045 之前的索引与 `download_task.source`（047），不涉及 050/051。

**关键新发现（此前报告未记）**：即使把 `scan_stamp` 补删，这三条夹具**还会紧接着撞上 051**。`src/server/db/migrations/051_post_family.sql:1-4` 给 `work_source` 增加 `parent_id`、`has_children`、`image_count` 三列并建索引；夹具保留了这三列，迁移 051 会再报一次 `duplicate column name: parent_id`。所以"逐列补 DROP"是典型的补丁套补丁，越补越长。

产品侧链路本身是完整且正确的：

- 恢复：`src/server/backup/restore.js:130-172` `applyPendingRestore`（复制到 staging → `checkBackup` → `finalizeRestoredStage` → 安全副本 → 原子替换）；`finalizeRestoredStage` 在 `:97-116` 做 `migrate` + 删 `_backup_meta` + 空种子补齐 + `quick_check`；`requestRestore` 在 `:34-59` 先校验再写 `pending-restore.json`。
- 预览：`src/server/import/plan.js:56-68` `planImport` 先 `checkBackup`，再在临时副本上试迁移（`src/server/backup/check.js:50-65` `withUpgradedBackupCopy`），失败映射为 `migration_incompatible`（`check.js:144-147`）。
- 启动接线：`src/server/db-bootstrap.js:74-129`（恢复失败不退出，转 recovery 模式；迁移前 `snapshotBeforeMigration`，见 `src/server/backup/pre-migration.js:7-32`）。
- HTTP 边界：`src/server/backup/routes.js:56-63`（检查）、`:75-81`（恢复申请）。
- UI：`src/web/settings/BackupPanel.vue:1-65`（列表/立即备份/目录/保留份数/导出）、`src/web/settings/BackupRestoreList.vue:1-50`（"恢复此备份"→ `POST /api/backup/restore`→ 提示重启）、`src/web/recovery/RecoveryGate.vue:1-110`（损坏时手动选备份，不预选、不自动恢复）。
- 账号/端口升级语义：`platform_credential`（009）不动；`site_port`（041）行保留；042 增 `gallery_account_id`、049 增 `gallery_note`，旧行为 null/空串。`1098-unified-ports.test.mjs:100-108` 断言凭据字节不变、端口行变为 `{source:'G',port:18000,enabled:1,gallery_account_id:null,gallery_note:''}`，并断言凭据仍可解封。

真实 v31 恢复已有独立脚本证据（不是这三条夹具）：`artifacts/B05/live-7562eb7-20261217-234019/cross-day-real-v31.log` 输出 `restored:true from:31 to:51 artist:1 originalUnchanged:true safety:true metaRemoved:true`；`report-astra-cross-day-startup.md` 也记录了同一结果，并明确"该用例由现库删列冒充 v31"。

### 2.3 原始规则 / seq

- seq 773（GM-169，`artifacts/B07/rule-table.md:41`）：检测到损坏时列出可用备份供用户选择，不自动选、不自动恢复；选择后写 pending，下次启动 staging 校验 + safety + 原子替换。
- seq 781（GM-248，`:49`）：自动日备与手动备份同覆盖、可各自完整恢复。
- 备份预览/导入兼容：seq 46/50（`tests/integration/backup/46-readonly-check.test.js`、`50-readonly-diff.test.js` 已用"按迁移文件建旧库"的正确做法）。
- 账号/端口：seq 1098（G/R34 统一端口与账号保留）。

### 2.4 现有测试目标与最新预期冲突

| 测试 | 原目标 | 与最新裁定的冲突 |
|---|---|---|
| 773 F06 | 旧版备份在替换前完成迁移、原备份字节不变 | 夹具"现库删列"不等于 v31；冲突在夹具，不在断言意图 |
| 789 第二段 | 旧版备份可只读预览、不改文件与主库 | 同上；`planImport` 抛 400 是正确防护 |
| 1098 v41 | 升级保留凭据与自定义端口 | 同上；断言语义正确 |

### 2.5 须保留的断言 / 负例

- 773：`restored user_version == schemaVersion`、`site_port count == 0`、`_backup_meta` 已删除、`source_adapter` 有种子、原备份 SHA 不变、失败时主库 `SENTINEL_BYTES` 不被覆盖、staging 不残留（`:186-190`、`:219-225`）。
- 789：预览前后备份字节一致、current 库 `artist` 计数不变、`isTransaction === false`。
- 1098：`platform_credential` 逐字节不变、`site_port` 行字段完整、G/R34 凭据可分别解封。
- 负例：目标备份不存在 → `file_not_found`；迁移不兼容 → `migration_incompatible`；不自动替用户选备份。

### 2.6 新增场景

1. **按迁移编号真实建 v31 库**（复用 `50-readonly-diff.test.js:16-37` / `46-readonly-check.test.js:14-30` 的写法），再走 `requestRestore`→`applyPendingRestore`；断言恢复到 51、原备份不变、`_backup_meta` 移除、safety 存在。
2. **v31 只读预览**：同一真实旧库走 `planImport`，断言可预览、文件与主库不变。
3. **v41 升级**：按 001–041 建库，插入 G 端口 18000 与两条凭据，再 `migrate` 到 51；断言账号/端口语义。
4. **051 连带覆盖**：任一真实旧库升级用例都必须跨过 050 和 051 两个迁移，防止只修一处。

### 2.7 后续可执行测试入口

```powershell
node --test --test-concurrency=1 tests/integration/backup/773-corrupt-recovery-mode.test.js
node --test --test-concurrency=1 tests/integration/import/789-readonly-prepare.test.js
node --test --test-concurrency=1 tests/integration/platform/1098-unified-ports.test.mjs
```

### 2.8 真正未决的业务问题 vs 技术选择

- **技术选择（不需用户裁决）**：夹具改为"按迁移文件建旧库"，并抽一个共享 helper，替代三处手工 DROP。这是消除重复表示、避免补丁链的正解。
- **真正未决（需用户授权取样）**：是否允许从生产备份目录取一份**真实旧版备份文件**做一次性只读夹具（复制到隔离目录、不读业务内容、不提交）。当前所有"真实 v31"证据都是脚本按迁移 001–031 现建的，不是生产历史文件。用户裁定要求"实际旧版本结构"，这一点目前只能算"结构等价"，不能算"真实历史样本"。
- 另需确认：升级是否要保留旧版**已删除功能**的残留行（例如历史 K 站数据）。现状是迁移只加不删，符合"保留"语义；若用户要求清理，属新规则。

---

## 3. B｜分步备份、增量摘要、跨日 OOM、11:25 退出

### 3.1 用户目标

大库备份不能把内存打爆、不能卡住主线程；跨日长期运行要稳；要弄清历史 11:25 旧实例为何无监听。

### 3.2 当前实况

已实现（**未提交**，属本轮工作树改动，其他并行任务不得夹带）：

- 分步生成：`src/server/backup/create.js:86-180` `backupSteps` 生成器；`copyRows` 每 1024 行 `yield`（`:46-61`）；`ROWS_PER_STEP=1024` 在 `src/server/backup/steps.js:1`；`finishSteps` 同步跑完（`:3-7`），手动路径行为不变。
- 流式摘要：`src/server/backup/format.js:138-166` `hashRows`/`dataHashSteps`，同一 `ROWS_PER_STEP` 让出；`hashManagedData`（`:134-136`）复用同一实现。
- 文件摘要分块：`create.js:63-80`，1 MiB 缓冲、每满块 `yield`。
- 无变化跳过：`create.js:117` `if (previousHash === dataHash) return null`。
- 日备调度：`src/server/backup/daily.js:131-191` `check()`；`:166-177` 用独立只读连接 `new DatabaseSync(location,{readOnly:true})` 跑 `backupSteps`，结束即关；`:171` 传入 `previousHash: lastSuccessDataHash`；`:137-140` 用 `setImmediate` 续跑，不占满事件循环；`:94-108` 退避 60s/300s/900s；`:64-74` 发布前先写 `publicationDay`，rename 失败回滚。
- 状态持有者：`daily.js:28` 有 `@state-holder` 登记（定时器、续调句柄、退避计数、`daily-backup-state.json`），符合状态纪律。
- 让位下载：`:146-149` `isBusy()` 时排退避，不暂停下载。

历史证据：

- OOM 红态：64 MiB 堆 + 120000 行，旧实现退出 134（`report-astra-cross-day-startup.md` 的对照段）。
- 规模绿态：6,765,968 行通过，摘要 `30f533…`（`cross-day-scale-2.log`，同报告）。
- 真实桌面：`report-group-cross-day-acceptance.md:7-40` 记录快捷方式启动、21s 起服务、85s 监听、96s 页面可读；`:93-112` 记录保留实例只读复核。
- 定向：`781-cross-day-startup` 2/2、`781-stream-snapshot` 3/3、`640-startup-library-scan` 14/14（同报告 §2/§3）。

11:25 退出：`report-download-stop-and-resolution-chain.md` §3.1 时间表记录——11:21:13 `/api/health` 正常；11:21:30 任务 attempts 81；11:25:03 三个接口全部连接被拒；11:25:14 `127.0.0.1:3001` 无监听、无 `src/server/main.js` 进程；11:25:25 只读库显示 attempts 85、`updated_at=11:21:55`。报告明确写"服务为何不可达未知，不能归因于任务或本调研操作"。**没有崩溃栈、没有退出码、没有 Windows 事件日志**。

### 3.3 原始规则 / seq

- seq 768（GM-157，`artifacts/B07/rule-table.md:36`）：数据变化时日备至多一次，保留 7 份。
- seq 771（GM-160，`:39`）：日备失败只记日志；导入前强制备份失败阻止导入。
- seq 772（GM-161，`:40`）：当天失败后台退避重试，仍每日至多成功一次。
- seq 781（GM-248，`:49`）：日备/手动同覆盖。
- seq 782（GM-249，`:50`）：空闲时机备份，不为备份停下载。
- seq 640：跨日启动可读（`tests/integration/library/640-startup-library-scan.test.mjs`）。

### 3.4 现有测试目标与缺口

| 测试 | 目标 | 现状/缺口 |
|---|---|---|
| `781-stream-snapshot.test.mjs`（3 例） | v1 哈希与流式一致、保留调用方事务、日备让出主线程后主库可写、停止释放快照 | 未直接断言 `previousHash === dataHash` 提前返回 |
| `781-cross-day-startup.test.mjs`（2 例） | 受限堆保留全部相似关系、跨日启动发布前可访问 | 覆盖 OOM 主诉求 |
| `781-daily-manual-same-coverage.test.js` | 日备/手动同表清单、同行数、同 dataHash、可各自恢复 | 覆盖覆盖度，不覆盖"无变化不写新文件" |
| `768-daily-at-most-once.test.js` | 日级至多一次、九天保留七份、目录切换、补登、同日去重 | 覆盖日级去重；`previousHash` 早退是更细一层，建议补 |
| `772-daily-failure-retry.test.js` | 连续失败后只发布一次、退避重试 | 已覆盖 |
| `782-daily-no-download-pause.test.js` | 忙时让位、不暂停下载 | 已覆盖 |

**须保留的断言/负例**：快照期间主库可写、停止后 `.part-` 不残留、失败不占发布日、退避不叠加发布、`dataHash` 与行数一致。

**新增场景**：
1. `previousHash` 直达用例：同库连续两次 `createBackup({previousHash})`，第二次返回 `null`、备份目录不新增文件、状态文件不推进 `publicationDay`。
2. 日备"运行中停止"：`stop()` 后无续调、无临时文件、次日可重新发布。
3. 大库手动备份仍同步：明确记录为已知限制（见 3.6），若用户要求也分步，再单独立项。

**测试入口**：

```powershell
node --test --test-concurrency=1 tests/integration/backup/781-stream-snapshot.test.mjs tests/integration/backup/781-cross-day-startup.test.mjs tests/integration/backup/781-daily-manual-same-coverage.test.js tests/integration/backup/768-daily-at-most-once.test.js tests/integration/backup/772-daily-failure-retry.test.js tests/integration/backup/782-daily-no-download-pause.test.js
```

### 3.5 须实机核对项

- 新版本真实桌面启动后，跨日（改系统日期或等待自然跨日）观察：日备是否只出 1 份、内存是否平稳、页面是否可读。
- 退出原因：下次实机若再出现"进程消失"，需在允许范围内抓 Windows 应用事件日志/退出码，不能再用"无监听"代替根因。
- 手动大库备份时页面是否卡顿（当前手动路径同步跑完，见 3.6）。

### 3.6 真正未决 vs 技术选择

- **技术限制（已知，非 bug）**：`create.js` 的 `finishSteps` 让手动备份仍在调用线程同步跑完；日备才用 `setImmediate` 分片。`report-astra-cross-day-startup.md` 的"文件边界"已注明"手动大库生成仍会同步占用调用线程"。是否要改属技术选择，需用户按"手动备份时页面可卡多久"给业务容忍度。
- **真正未决（业务/运维）**：11:25 旧实例退出原因。现有证据只能证明"服务消失、任务停更"，不能证明是 OOM、崩溃还是外部结束。要闭环必须下次实机抓退出码/事件日志；本轮禁止接触运行服务，无法补证。
- **真正未决（业务）**：跨日"长期"要多长算达标（7 天？30 天？）。现有证据是单次跨日 + 规模夹具，不是长期驻留。

---

## 4. C｜同画师同类型失败通知合并与显示

### 4.1 用户目标

同一画师、同一错误类型反复失败，右侧只保留一张卡并更新次数/时间/真实状态；左侧画师行的错误文字与右侧卡指向**同一条任务**；旧任务行不能再打开与右侧不同的处理区。

### 4.2 当前实况：产品链完整

- 唯一键：`src/server/crawl/failure-target.js:27-29` `failureKey(artistId,type)`；`:14-17` `openFailures` 只取最后一次 recovery 之后的 failure；`:31-46` `currentFailureTargets` 取最近一次失败任务（同毫秒取大 taskId）；`:9-11` 开放状态集合。
- 卡片合并：`src/server/notifications/cards.js:20-33` `put()` 以 `code:objectKey` 为 key，合并时只加 `count`、取较新 `lastAt`、覆盖 `state`；`:40-51` `putCrawlFailure` 用同一 `failureKey` 与统一 target。
- 行内投影：`src/server/crawl/artist-panel-read.js:18-98`；`:90-94` 仅错误态给 `errorEntry`，且必须 `targets.get(failureKey(...)) === id`。
- 提供方：`src/server/crawl/task-event-repository.js:107-121` `listFailureChains()`；接线 `src/server/wiring/notification-domain.js:50`。
- 路由入口：`src/web/shell/notification-targets.js:10` `'crawl-failure'` → `#/dashboard/task/<id>`；`:19` `entryActionOf`。
- 行内 UI：`src/web/artist-panel/RowStatus.vue:7-20`（按钮渲染）、`:29-38`（文案与 `ERROR_STATES` 唯一出处）、`:42-47`（props `tasks:[{id,state,errorEntry?}]`、`pendingArchive`）、`:55-77`（`open()`：非当前目标 → "该报错已更新或暂不可处理"）。
- 通知卡 UI：`src/web/shell/NotificationUnit.vue:1-46`（单对象/分组）、`:57-60`（props `artists`、`unit`）；模型 `src/web/shell/notification-model.js:13-24`（`mergeEntry`：B04 只有再次进失败态才重新未读）。
- 目标页：`src/web/dashboard/TaskDetail.vue:52` 挂 `TaskFailureTimeline.vue`（`:76`）。

### 4.3 红测试真相：`1006/F-01`

`tests/integration/b03/1006-error-entry-real-chain.test.mjs:159` 失败在 `:186`：`oldRow.id` 实际 5，期望 `rescanRow.id` 2。

原因不在产品，在测试自己的假设：

- `engine.enqueueRescan()`（`src/server/crawl/engine.js:255-264`）→ `runEntry`（`:266-277`）在首次失败后**自动重试一次**；
- 每次尝试 `executeRescanEntry`（`:279-305`）都经 `scheduler.ensureTask(... scope:'full_history')` 建**新的** `crawl_task`（`:288`）；
- 所以重扫持续失败后，画师行读取（`artist-panel-read.js:19-29` 按 `rescan_queue` 取该队列最新 `full_history` 任务）拿到的是**第二次尝试的任务 id 5**，不是第一次的 id 2。

测试在 `:175` 取了一次 `rescanRow`（那时只有 id 2），重试后没有重取，却在 `:186` 断言"首行仍是 id 2"。这个期望本身与"重试会新建任务"的真实调度冲突。

**正确的产品行为在其余断言里都成立**：最新 full_history 任务（id 5）的 `errorEntry` 应为 `false`（因为增量任务更晚失败、成为当前目标），B04 卡 `count` 为 3（两次重扫失败 + 一次增量失败），target 指向增量任务，点击旧行走失效提示。这些断言应保留。

### 4.4 原始规则 / seq

- G30 N01-A（seq 1054，`artifacts/B08/rule-table.md:28`）：同一对象同一错误类型合并更新次数/时间/真实状态。
- G-CAND-128（`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:122`）：所有真实状态主行直显；错误文字是可点击按钮，进入与 F13 右侧同报错完全一致的既有处理区。
- seq 1048（B04 抓取失败卡）、1050（不入栏）、1053（重要区顺序）、1056/1057（分组、未读、复发）。

### 4.5 现有测试目标与最新预期冲突

| 测试 | 原目标 | 冲突/处置 |
|---|---|---|
| `1006-error-entry-real-chain.test.mjs:159` | 同画师同类型出现更新失败后，旧行不可点 | 冲突在 `:186` 的身份断言；改为"取重试后的最新 full_history 任务" |
| `1006-error-button-f13.test.mjs`（6 例） | 合并、目标、失效分支、非错误态、深色 | 无冲突，**保留** |
| `1048-crawl-failure-provider.test.js`（4 例） | 真实引擎回队/恢复、不同错误类型分卡、按目录显示 | 无冲突，**保留** |
| `1054-rebuild-after-restart.test.js` | 重启按真实任务重建 | 无冲突，**保留** |
| `e2e/artist-panel/row-state.spec.js:100` | 行内状态可点、真实导航、不假跳转 | 无冲突，**保留** |

**须保留的断言/负例**：唯一失败任务时 `errorEntry=true`；同类型更新后旧行 `errorEntry=false` 且提示"该报错已更新或暂不可处理"、hash 不变；`count=3`；target 指向最新失败；未知类型 `detail.type=null` 仍可打开；移除画师后不再出卡。

**新增/修正场景**：
1. F-01 改为：`enqueueRescan` 后**重新读取**行记录，取最新 full_history 任务作为 `oldRow`，再断言 `errorEntry=false`、`count=3`、target=增量任务、点击提示。
2. 补一条"重试确实新建任务"的显式断言（`repository` 中 full_history 任务数 = 2），把测试假设写实，防止以后再被误读为产品 bug。
3. UI 实机：右侧 B04 卡显示次数、展开分组、点击进入任务详情；左侧错误文字点击进入同一详情；旧行点击只出提示。

**测试入口**：

```powershell
node --test --test-concurrency=1 tests/unit/b03/1006-error-button-f13.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs
node --test --test-concurrency=1 tests/integration/notifications/1048-crawl-failure-provider.test.js tests/integration/notifications/1054-rebuild-after-restart.test.js
```

### 4.6 UI 原件对齐信息（完整提取）

- 行内状态：根 `span.row-status[data-testid=row-status]`；每项 `span.row-status__item`；按钮基类 `yd-action row-status__action`，状态修饰 `row-status__action--<state>`（`queued/scanning/failed/retry_failed`），属性 `data-testid=row-status-<id>`、`data-state`；待确认 `span.row-status__item.row-status__text[data-testid=row-status-pending]`；提示 `span.row-status__notice[data-testid=row-status-notice][role=status]`。样式：`.row-status{display:inline-flex;flex-wrap:wrap;gap:var(--ap-gap);align-items:center;min-width:0}`；`.row-status__action{white-space:nowrap}`；`.row-status__text{padding:0 4px;font-size:var(--ap-control-size)}`；`.row-status__notice{font-size:var(--ap-control-size);opacity:.75}`。主题变量来自 `src/web/artist-panel` 外层（`--ap-gap`、`--ap-control-size`），按钮配色复用全站 `yd-action`，不局部覆盖。
- 通知卡：根 `article.nfu[data-testid=notification-unit][data-code=<key>]`；头部 `div.nfu__head`（展开时 `nfu__head--open`，`data-visibility-key`）；主体 `button/div.nfu__main`（可点 `nfu__main--entry`）；`span.nfu__label`、`span.nfu__detail[data-testid=notification-detail]`；分组列表 `ul.nfu__list`、`li.nfu__row[data-testid=notification-row]`、行主体 `data-testid=notification-row-main`；清理按钮 `button.nf-btn[data-testid=notification-clear|notification-row-clear]`；未读徽标 `span.nf-badge[data-testid=notification-unread]`。
- 外层侧栏：`div.nf[data-testid=notification-sidebar]`、`div.nf__panel[data-testid=notification-panel]`、`div.nf__scroll[data-testid=notification-scroll]`、`section.nf__zone[data-testid=notification-zone][data-zone=important|normal]`（`NotificationSidebar.vue:4,22,38,39`）。
- 主题/颜色（`src/web/shell/notification.css:8-47`，逐条注明出自冻结原件）：`.nf-btn` 高 36px、padding 6/10、圆角 10px、浅色 `#c2e7ff`/`#001d35`、hover `opacity:.8`、暗色 `#ba68c8b3`；`.nf-badge` padding 0/8、圆角 4px、`#ba68c833`/`#8e24aa`、600；暗色 `#ba68c8b3`/`#fff`；红 `#ffaaae`/`#232322`；绿 `#c4ffc7`/`#0c9312`。暗色一律走 `.theme--dark` 前缀，不新增非原件色。

### 4.7 真正未决 vs 技术选择

- **技术（不需裁决）**：F-01 断言修正；补"重试新建任务"显式断言。
- **真正未决（业务/交互）**：
  1. **"同一错误类型"的边界**：`detail.type=null`（未分类意外错误）被当成一个类型，所有未分类失败会合并成一张卡。这是否符合用户"同类型合并"的本意？还是应按错误码细分？现状是前者，代码 `failure-target.js:27-29` 直接拼 `null`。
  2. **旧行可点性**：同类型出现更新失败后，旧行的错误文字仍显示"全量重扫失败"，但点击只出"该报错已更新"提示。用户是否接受"看得见但点不进"，还是希望旧行直接显示为已失效/不显示错误文字？这是 UX 裁决，不是 bug。
  3. **左侧多任务与右侧单卡的对应**：左侧按 `rescan_queue` 每行一个任务，右侧按 `artist+type` 一张卡；重试会产生多个任务行，但只有最新那个可点。是否要把旧行折叠成一条？属展示策略。

---

## 5. D｜门禁与证据（本单未执行）

按派单边界，本单**不运行**测试/构建/扫描，只给后续可执行入口。建议顺序：

```powershell
# 1) 定向（夹具修正后）
node --test --test-concurrency=1 tests/integration/backup/773-corrupt-recovery-mode.test.js tests/integration/import/789-readonly-prepare.test.js tests/integration/platform/1098-unified-ports.test.mjs
node --test --test-concurrency=1 tests/unit/b03/1006-error-button-f13.test.mjs tests/integration/b03/1006-error-entry-real-chain.test.mjs
node --test --test-concurrency=1 tests/integration/notifications/1048-crawl-failure-provider.test.js tests/integration/notifications/1054-rebuild-after-restart.test.js

# 2) 备份域全量
node --test --test-concurrency=1 "tests/integration/backup/*.test.*" "tests/unit/backup/*.test.*"

# 3) 全仓串行回归
node --test --test-concurrency=1

# 4) 结构门禁（逐条看退出码与末行）
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs

# 5) 体积与空白
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }
git diff --check

# 6) 构建
npm run build
```

归属快照（新路径，勿覆盖旧 B05 产物）：

```powershell
node tools/export-contract.mjs --out artifacts/B03/circle-y123-20261218/phase5-reliability-contract.json
```

---

## 6. 未决业务问题汇总（需用户裁决）

| # | 问题 | 为什么必须用户定 | 不定的后果 |
|---|---|---|---|
| 1 | 是否授权取一份**真实生产旧版备份文件**做只读夹具 | 涉及生产数据取样边界；现有"真实 v31"是脚本现建 | 只能用结构等价样本，"实际旧版本"义务无法完全闭合 |
| 2 | 11:25 旧实例退出原因是否要继续追 | 需下次实机抓退出码/事件日志；本轮禁止接触运行服务 | 只能保留"原因未知"，无法证明新版本不再复现 |
| 3 | 跨日"长期"达标口径（7 天/30 天） | 业务验收标准 | 现有单次跨日证据不足以宣称长期稳定 |
| 4 | `detail.type=null` 是否应与具体错误类型分开合并 | 影响通知卡数量与用户判断 | 所有未分类失败挤成一张卡，可能掩盖不同故障 |
| 5 | 旧失败任务行"可见但不可点"是否可接受 | UX 取舍 | 用户可能误以为按钮坏了 |
| 6 | 手动大库备份是否也要分片（当前同步占线程） | 业务可接受卡顿时长 | 大库手动备份时页面可能卡顿 |

技术选择（不需用户裁决）：夹具改用"按迁移建旧库"并抽共享 helper；F-01 断言修正；补 `previousHash` 与"重试新建任务"用例。

---

## 7. 证据索引

- 台账与裁定：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md:72-79`；`artifacts/B03/circle-y123-20261218/dispatch-draft-user-adjudications-20261219.md`；`artifacts/B03/circle-y123-20261218/report-group-user-adjudications-20261219.md:42,45,60,123-128,370-393,415,482-484,534-536`
- 规则账：`artifacts/B07/rule-table.md:36,39,40,41,49,50`；`artifacts/B08/rule-table.md:28`；`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:122`
- 备份/恢复：`src/server/backup/restore.js:34-59,97-116,130-172`；`src/server/backup/check.js:50-65,144-147`；`src/server/backup/pre-migration.js:7-32`；`src/server/db-bootstrap.js:74-129`；`src/server/backup/routes.js:56-63,75-81`；`src/server/import/plan.js:56-68`
- 分步/增量：`src/server/backup/create.js:46-61,63-80,86-180`；`src/server/backup/format.js:134-166`；`src/server/backup/steps.js:1-7`；`src/server/backup/daily.js:28,64-74,94-108,131-191`
- 通知链：`src/server/crawl/failure-target.js:9-46`；`src/server/notifications/cards.js:20-51`；`src/server/crawl/artist-panel-read.js:18-98`；`src/server/crawl/task-event-repository.js:107-121`；`src/server/wiring/notification-domain.js:50`；`src/server/crawl/engine.js:255-305`
- UI：`src/web/artist-panel/RowStatus.vue:7-102`；`src/web/shell/notification-targets.js:10,19`；`src/web/shell/NotificationUnit.vue:1-90`；`src/web/shell/notification-model.js:13-24`；`src/web/shell/notification.css:8-47`；`src/web/shell/NotificationSidebar.vue:4,22,38,39`；`src/web/settings/BackupPanel.vue:1-65`；`src/web/settings/BackupRestoreList.vue:1-50`；`src/web/recovery/RecoveryGate.vue:1-110`
- 迁移：`src/server/db/migrations/050_local_file_stamp.sql:1`；`051_post_family.sql:1-4`
- 历史证据：`artifacts/B05/live-7562eb7-20261217-234019/report-astra-cross-day-startup.md`；`report-group-cross-day-acceptance.md:7-40,93-112`；`report-download-stop-and-resolution-chain.md` §3.1；`cross-day-real-v31.log`；`cross-day-scale-2.log`
- 既有正确做法：`tests/integration/backup/50-readonly-diff.test.js:16-37`；`46-readonly-check.test.js:14-30`
