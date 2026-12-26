# 第5阶段｜备份恢复与运行可靠性基准测试存档报告

- 日期：2026-12-19
- 席位：Magpie `group/group`（high），本单只写报告与补丁两份产物，其余共享路径只读
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase5-reliability-baseline-archive.md`
- 前置调研：`artifacts/B03/circle-y123-20261218/report-group-phase5-reliability-inventory.md`
- 裁决依据：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md` 第 11–15 项
- 结论先行：本阶段基准测试已在**隔离副本**中编写、执行并验证通过，归档为 `phase5-reliability-baseline-tests.patch`（8 文件、+273/−68）。可执行现状：**绿组 21/21 全绿**（旧测试纠偏 + 新增 previousHash 用例）；**两处按用户新裁决编写的用例呈"预期红"**（手动大库分步 `781`、未分类错误按原因合并 `1054`），红态对应真实未实现的产品缺口，非测试缺陷。共享工作树未改动、补丁未应用、未提交。

---

## 0. 判据（项目最高要求五项，原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

本单为**测试存档**，不交付产品功能，故第 1 项"可运行证据"落在测试红/绿执行输出；第 2—5 项落在测试夹具结构与断言设计（见 §7）。产品整改不在本单范围。

---

## 1. 原代码基线与现有未提交差异

### 1.1 共享工作树基线

- 共享 HEAD：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`（`fix: complete B05 six-item remediation and clear gate regressions`）。
- 共享工作树存在**大量并行任务未提交改动**（`src/server/**`、`tests/**`、`AGENTS.md`、`启动R275.bat` 等），按 AGENTS.md「本仓常有其他任务并行；保留已有改动」处理，本单**不触碰**。
- 本阶段基准测试所依赖、但尚未被 git 跟踪的两份既有基线（与本单补丁同源，属其它在途工作）：

| 未跟踪基线文件 | 说明 |
|---|---|
| `tests/integration/backup/781-cross-day-startup.test.mjs` | 跨日 OOM 受限堆 + 启动可访问，既有绿态 2/2；本单未改动，仅作回归验证 |
| `tests/integration/backup/781-stream-snapshot.test.mjs` | 分步/流式快照既有用例；本单在其上**新增** previousHash 用例 |

### 1.2 补丁各文件的基线 blob 校验（与共享 HEAD 一致）

| 文件 | 补丁 index 旧 blob | 共享 HEAD blob | 结论 |
|---|---|---|---|
| `tests/integration/b03/1006-error-entry-real-chain.test.mjs` | `4610072` | `461007249621…` | 一致 |
| `tests/integration/backup/773-corrupt-recovery-mode.test.js` | `f5290a9` | `f5290a979d44…` | 一致 |
| `tests/integration/import/789-readonly-prepare.test.js` | `ac58614` | `ac586147b98d…` | 一致 |
| `tests/integration/platform/1098-unified-ports.test.mjs` | `ad97a29` | `ad97a29acef3…` | 一致 |
| `tests/integration/backup/781-stream-snapshot.test.mjs` | `9dd8b64`（未跟踪工作树内容） | 非 git 跟踪 | 由共享工作树同源内容提供 |

> `781-stream-snapshot.test.mjs` 为未跟踪文件，补丁基线取其**共享工作树当前内容**（SHA `9dd8b64be99a…`，`git hash-object` 实测）。应用补丁前须保证该文件存在且内容与基线一致；若其它任务先改动它，需按 §9 重核。

---

## 2. 补丁范围

- 归档路径：`artifacts/B03/circle-y123-20261218/phase5-reliability-baseline-tests.patch`
- 大小：24,865 字节；换行 LF；SHA-256 `3898D35E18202446C61631AD979AE477E6F9F5764D4D797B7A68391004072F7E`
- 统计：8 文件，+273 / −68
- 内容边界：**仅测试与测试夹具**，不含 `src/**`、配置、`dist/**`、运行库。相对仓库根路径，可直接 `git apply`。

文件清单：

| # | 文件 | 类型 | 归属 seq / 裁决 |
|---|---|---|---|
| 1 | `tests/integration/_legacy-schema.js` | 新增（共享夹具） | 773 / 789 / 1098 共用；裁决 #11 |
| 2 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs` | 修改（纠偏） | 1006；通知合并口径 |
| 3 | `tests/integration/backup/773-corrupt-recovery-mode.test.js` | 修改（夹具真实化） | 773；裁决 #11 |
| 4 | `tests/integration/backup/781-manual-stepwise.test.mjs` | 新增（预期红） | 781；裁决 #15 |
| 5 | `tests/integration/backup/781-stream-snapshot.test.mjs` | 修改（新增用例） | 781；增量摘要 previousHash |
| 6 | `tests/integration/import/789-readonly-prepare.test.js` | 修改（夹具真实化） | 789；裁决 #11 |
| 7 | `tests/integration/notifications/1054-unclassified-causes.test.mjs` | 新增（预期红） | 1054；裁决 #13 |
| 8 | `tests/integration/platform/1098-unified-ports.test.mjs` | 修改（夹具真实化） | 1098；裁决 #11 |

---

## 3. 新增/变更测试列表与逐项设计

### 3.1 共享夹具 `tests/integration/_legacy-schema.js`（新增）

- 目的：按**真实历史迁移文件**生成旧版库，取代三处"现库删列伪造旧库"的手工 DROP（裁决 #11「优先采用真实历史结构测试样本，不复制生产历史数据」）。
- 实现：`createLegacyDatabase(file, version)` 读取 `src/server/db/migrations/` 下编号 ≤ version 的真实 `.sql` 顺序执行，置 `PRAGMA user_version`，再 `ensurePlatformSeeds`；`createLegacyBackup(file, version, seed)` 在其上写合成行 + `_backup_meta`；`writeLegacyBackupMeta` 写 format/kind/created/schema/dataHash。
- 结构价值：消除"新版结构删列"伪旧库的三处重复表示（第 5 项）；旧库结构由迁移文件单一权威定义（第 3 项）；不复制生产数据（边界合规）。
- 红线：调用方只插入合成行，绝不读生产备份/真实图片。

### 3.2 `773` 真实 v31 恢复（修改，绿）

- 变更：旧用例用 `dropCrawlReadIndexes` + 手工 DROP 伪造 v31；改为 `createLegacyBackup(backupFile, 31, seed)` 建真实 v31 库，seed 写入旧画师/账号/图库路径/作品/本地文件。
- 断言（保留原有效语义 + 新增）：
  - 旧库 `user_version==31`、无 `site_port` 表、`local_file` 无 `scan_stamp`（050 列）、`work_source` 无 `parent_id/has_children/image_count`（051 列）——确认是**真旧结构**。
  - 恢复后 `user_version==latestSchemaVersion()`、`site_port` 计数 0、`_backup_meta` 已删除、`source_adapter` 有种子。
  - **保留语义**：`account` 的 `account_uid/first_full_done` 原样保留；`library_config` 的 `library_root/backup_dir` 保留、`032` 新列取真实默认（`backup_dir_source='default'`、`package_root=''`）；`port_account` 为空表；050 `scan_stamp` 可取（NULL）；051 三列可取（NULL）；`artist_name` 内容保留。
  - **保留负例/不变式**：原备份文件 SHA-256 恢复前后一致（只读旧备份，字节不变）。
- 对应用例名：`773 F06 真实 v31 恢复在替换主库前完成迁移，保留原备份/账号/端口记录并补齐 050/051 结构`

### 3.3 `789` 真实 v31 只读预览（修改，绿）

- 变更：删除 `_pre-045.js` 依赖与手工降级；用 `createLegacyBackup(file, 31, seed)` 建真实 v31 备份。
- 断言：预览 `counts.artist=={added:1,merged:0}`；预览前后备份字节一致；当前库 `artist` 计数不变、`isTransaction===false`；新增确认旧库 `user_version==31`、无 `site_port`、无 050/051 列。
- 对应用例名：`preparation previews a real v31 backup without modifying either database`

### 3.4 `1098` 真实 v41 升级（修改，绿）

- 变更：删除 `dropCrawlReadIndexes` 与手工 `ALTER ... DROP COLUMN`；用 `createLegacyDatabase(':memory:', 41)` 建真实 v41 库，先断真 v41 结构（`site_port` 仅 3 列、无 050/051 列），再写 G/R34 凭据与自定义端口，`migrate` 升级。
- 断言：`platform_credential` 升级前后逐字节一致；`site_port` 升级后新增 `gallery_account_id=null`、`gallery_note=''`，原 `G 18000` 保留；升级后补出 `scan_stamp` 与 051 三列；G/R34 凭据可分别解封。
- 对应用例名：`1098 real v41 upgrade preserves sealed credentials and existing custom ports, then adds 042/049/050/051`

### 3.5 `1006/F-01` 同画师同类型更新（修改，绿）

- 问题（调研已定位，非产品 bug）：`engine.enqueueRescan()` 首次失败后自动重试一次，每次 `ensureTask(scope:'full_history')` 新建任务；原测试取第一次任务 id 后不再重取，误断言"首行仍是旧 id"。
- 变更：
  1. 显式断言"一次重试确实新建第二个全量任务"（`crawl_task` full_history 计数 == 2），把调度真相写实。
  2. 用注入 `isImportPending:()=>true` 的 `incrementalEngine` 执行增量失败，避免增量收尾自动重扫再造全量任务、污染目标，并断言"增量失败不新增全量任务"。
- 保留断言：`oldRow.id==rescanRow.id`、左右同一目标、旧行 `errorEntry=false`、点击提示"该报错已更新"、未知类型（`detail.type=null`）行内入口可打开。
- 对应用例名：`1006/F-01 同画师同类型更新的失败任务：左右同一目标，旧行不再可点`

### 3.6 `781` previousHash 直达（新增，绿）

- 目的：补"增量摘要相同即跳过"的直达证据（裁决 #12 支撑；调研指出原 `781-stream-snapshot` 未直接断言早退）。
- 断言：同库连续两次 `createBackup`，第二次传 `previousHash=first.meta.dataHash` 返回 `null`；备份目录文件列表不变；无 `.part-` 残留。
- 对应用例名：`781 previousHash 与当前摘要相同：直接跳过，不新增文件、不残留 .part 临时件`

### 3.7 `781` 手动大库分步（新增，预期红；裁决 #15）

- 目的：表达"手动大库备份须与自动日备一样分步、完成前页面可响应"的真实预期。
- 做法：注入 `fsOps.mkdirSync` 探针，在备份开始（首次 `mkdirSync`）与完成之间用 `setImmediate` 插一次事件循环让位，断言顺序为 `['backup-started','event-loop-turn','backup-complete']`；另断言结果一致（`local_file` 行数、`dataHash` 与 `_backup_meta` 一致）。
- 红态根因（产品缺口，非测试缺陷）：`src/server/backup/routes.js:24` 手动路由调用 `createBackup` → `src/server/backup/create.js:82-84` `createBackup` 直接 `finishSteps(backupSteps(options))` → `src/server/backup/steps.js:3-7` `finishSteps` **同步跑完生成器、从不让出事件循环**。故实际顺序为 `['backup-started','backup-complete','event-loop-turn']`。
- 对应用例名：`781 手动大库备份分步让出事件循环，完成前页面仍可响应且结果一致`

### 3.8 `1054` 未分类错误按原因合并（新增，预期红；裁决 #13）

- 目的：表达"同一画师多种未分类失败（`detail.type=null`）仅相同原因合并、不同原因分卡、各自取最新目标"的真实预期。
- 做法：同一画师写入三条 `failed_retryable`：`socket reset`（100）、`socket reset`（200）、`disk busy`（300）；读 `/api/notifications` 的 B04 卡。
- 断言：B04 卡数 == 2；计数集合 `[1,2]`；合并卡 target 指向第二条 reset 任务；单卡 target 指向 disk busy 任务。
- 红态根因（产品缺口）：`src/server/crawl/failure-target.js:27-29` `failureKey(artistId,type)` 直接拼 `null`，所有未分类失败挤成一张卡，故实得 1 张卡。
- 对应用例名：`1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新`

---

## 4. 执行命令（隔离副本）

隔离副本：`D:\tmp\r275-phase5-baseline-20261219-081746`（源码/测试/依赖从共享工作树复制，`node_modules` 为链接；使用独立数据目录与空闲端口，未复制生产数据/真实备份/凭据/图片，未启动生产服务、未用共享 `dist`）。

```powershell
# 1) 绿组（5 个改动文件，21 例）
node --test --test-concurrency=1 tests/integration/b03/1006-error-entry-real-chain.test.mjs tests/integration/backup/773-corrupt-recovery-mode.test.js tests/integration/backup/781-stream-snapshot.test.mjs tests/integration/import/789-readonly-prepare.test.js tests/integration/platform/1098-unified-ports.test.mjs

# 2) 备份域全量（44 例）
node --test --test-concurrency=1 "tests/integration/backup/*.test.*" "tests/unit/backup/*.test.*"

# 3) 通知域全量（51 例）
node --test --test-concurrency=1 "tests/integration/notifications/*.test.*"

# 4) 历史时间线组（30 例）
node --test --test-concurrency=1 tests/integration/crawl/task-routes.test.js tests/unit/web/task-state.test.js

# 5) 跨日 OOM 单跑（构建就绪后，2 例）
npm run build
node --test --test-concurrency=1 tests/integration/backup/781-cross-day-startup.test.mjs
```

日志目录（隔离副本内）：`logs/phase5-green-group.log`、`logs/phase5-backup-suite.log`、`logs/phase5-notifications-suite.log`、`logs/phase5-history-green.log`、`logs/phase5-cross-day-alone.log`、`logs/phase5-build.log`。

---

## 5. 实际红绿输出（摘要）

### 5.1 绿组：21/21 全绿

```
ℹ tests 21   ℹ pass 21   ℹ fail 0   ℹ duration_ms 6069.4897
```
含纠偏后 773/789/1098/1006 四组与新增 previousHash 用例，全部通过。关键行：
- `✔ 773 F06 真实 v31 恢复在替换主库前完成迁移，保留原备份/账号/端口记录并补齐 050/051 结构`
- `✔ preparation previews a real v31 backup without modifying either database`
- `✔ 1098 real v41 upgrade preserves sealed credentials and existing custom ports, then adds 042/049/050/051`
- `✔ 781 previousHash 与当前摘要相同：直接跳过，不新增文件、不残留 .part 临时件`

### 5.2 备份域全量：44 例，43 绿 / 1 预期红

```
ℹ tests 44   ℹ pass 43   ℹ fail 1   ℹ duration_ms 27521.3335
✖ 781 手动大库备份分步让出事件循环，完成前页面仍可响应且结果一致
  AssertionError: 备份已开始后、完成前必须至少让出一次事件循环
  actual  : [ 'backup-started', 'backup-complete', 'event-loop-turn' ]
  expected: [ 'backup-started', 'event-loop-turn', 'backup-complete' ]
  at tests/integration/backup/781-manual-stepwise.test.mjs:56
```

### 5.3 通知域全量：51 例，50 绿 / 1 预期红

```
ℹ tests 51   ℹ pass 50   ℹ fail 1
✖ 1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新
  AssertionError: 不同未分类原因必须分卡，相同原因仍合并
  actual: 1   expected: 2
  at tests/integration/notifications/1054-unclassified-causes.test.mjs:26
```

### 5.4 历史时间线组：30/30 全绿

```
ℹ tests 30   ℹ pass 30   ℹ fail 0
```

### 5.5 跨日 OOM 单跑：2/2 全绿（构建就绪后）

```
✔ 781 手动备份受限堆保留全部相似关系   (rows=120000)
✔ 781 受限堆跨日启动在备份发布前可访问，日备完整
ℹ tests 2   ℹ pass 2   ℹ fail 0
```
> 首次单跑出现 404 仅为隔离副本缺 `dist`，与 URL 无关；`npm run build` 后复跑通过。测试内请求使用 `${url}api/health`（`main.js` 发的 URL 带尾斜杠）。

### 5.6 构建

```
✓ 790 modules transformed.
✓ built in 18.31s
```
无 `error`/`failed` 关键字（扫描计数 0）。`chunk > 500kB` 为既有打包体积提示，非本单引入。

---

## 6. 缺测与依赖

### 6.1 依赖（本单未做，留给阶段启用时）

- **两处预期红的产品缺口需先整改**，测试才会转绿：
  - 手动大库分步：`backup/routes.js:24` → `create.js:82-84` → `steps.js:3-7` 改为可让出事件循环的分片执行。
  - 未分类错误按原因合并：`crawl/failure-target.js:27-29` `failureKey` 纳入真实原因。
- **真实历史备份样本**：裁决 #11 已定"优先真实历史结构样本，实际历史备份另行授权取样"。当前旧库由真实迁移文件生成（结构真实），**非生产历史文件**；如需"实际历史备份"再单独授权。
- **24 小时自然跨日实机**（裁决 #12）：本单只覆盖隔离副本的 OOM/跨日启动模拟，**自然跨日 + 连续 24h 内存稳定**留后续实机。
- **11:25 旧实例退出原因**：仍无退出码/事件日志，属真正未决，需下次实机取证。
- **旧失败行折叠历史详情 + 合计次数**（裁决 #14）：本单未新增该折叠 UI 用例，留阶段启用时按实际 UI 结构补。

### 6.2 已知测试构造边界

- `781-stream-snapshot.test.mjs` 为未跟踪基线文件，补丁以工作树当前内容为基线；若其它任务先改动它，应用前须重核（§9）。
- 两个预期红用例以"真实行为预期"编写，**不制造无效红态**：红在真实产品缺口，断言与用户裁决逐条对应；产品补齐后应自然转绿。

---

## 7. 五项最高要求自查（本单测试交付面）

| 项 | 本单落实 |
|---|---|
| 1 功能完整 | 每条断言有可运行证据（用例名 + 实际输出，§3/§5）；旧库用例覆盖 050/051 两处真实新增列，纠正只修一处 |
| 2 模块化 | 新增 `_legacy-schema.js` 单一夹具职责，773/789/1098 共用；依赖真实迁移文件单一权威；测试文件均 < 20KB；无新增全局可变状态 |
| 3 禁止补丁套补丁 | 以"真实迁移建旧库"取代三处手工删列伪旧库，消除同事实多处重复 |
| 4 禁止给不存在的东西加判定 | 仅新增调用面真实存在的断言；未实现接口（分步/按原因合并）以真实预期表达并记录缺口，不写不可达分支 |
| 5 良好修改空间 | 夹具集中一处，旧测试改动聚焦断言/构造，未牵动产品结构 |

---

## 8. 补丁应用与一致性验证（已实测）

1. 从共享 HEAD `7562eb7` 新建干净 worktree（`git worktree add --detach`）。
2. 复制未跟踪基线 `781-stream-snapshot.test.mjs`（SHA `9dd8b64…`）。
3. `git apply --check` 8 文件全部 `Checking patch ...`，**退出码 0**。
4. `git apply` 应用后，8 个文件与隔离副本中实际执行过的测试文件 **SHA-256 逐一相同**（8/8 SAME）。
5. 共享工作树除两份产物外无新增改动；补丁**从未**应用到共享工作树。

---

## 9. 后续启用/重验方式

阶段到达（第五阶段进入施工/验收）时：

```powershell
# 1) 在目标工作树确认基线未漂移（如已漂移，先按当前内容 rebase 补丁）
git apply --check artifacts/B03/circle-y123-20261218/phase5-reliability-baseline-tests.patch

# 2) 应用（仅测试与夹具）
git apply artifacts/B03/circle-y123-20261218/phase5-reliability-baseline-tests.patch

# 3) 按 §4 命令复跑；产品整改前 781/1054 应维持预期红，整改后转绿
```

- 真实接口若在本阶段施工中变更，先重跑 §4 命令核对，必要时调整测试后重新归档（按轮新增，不覆盖本报告）。
- 本补丁**仅归档**：禁止应用到共享工作树、禁止产品整改、禁止提交/发布/全仓门禁；以上由主控在获授权后按阶段流程执行。

---

## 10. 产物清单

| 产物 | 路径 | 说明 |
|---|---|---|
| 基准测试补丁 | `artifacts/B03/circle-y123-20261218/phase5-reliability-baseline-tests.patch` | 8 文件 +273/−68，SHA-256 `3898D35E…72F7E` |
| 本报告 | `artifacts/B03/circle-y123-20261218/report-group-phase5-reliability-baseline-archive.md` | 归档说明与红绿证据 |