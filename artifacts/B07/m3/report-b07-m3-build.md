# B07 M3 施工报告（图库迁移与补回缩略图卡片网格）

## 0 核验状态（先读）

施工会话里 Bash、PowerShell、Glob、Grep 全部以 `EUNKNOWN: uv_spawn` 失败，只能读写单个文件；实跑结果来自主控。

**首轮改动的主控实跑结果**（预检收口派单 §0 转述）：迁移专项 40/40 通过；`npm run build`（705 modules）通过；`CODE_COUNT=0`；`main.js` 19,450 B；`verify-batch-plan`、`verify-schedule`、`verify-batch-table B07`（51 已实现／1 不涉及）PASS；归属快照 `missing=0`。同轮另报 `verify-readers` 2 处零读者、3 处既有用例断言因新增契约失败。

**送审前收口改动（§6）之后：本会话未执行任何命令，上述结果不覆盖这批改动。** 须复跑：`npm.cmd test`、`npm.cmd run build`、四条校验器、归属快照、单文件体积。

- 用例与实现同批落盘，**红态未复现**。
- `fill.json`、`rule-table.md`、`rows-b07-m3.csv` 为手工编辑。

## 1 seq 落点

| seq | 落点 | 用例 |
|---:|---|---|
| 37 | 无便携版/自启入口；`migration/routes.js:2` | `unit/migration/37-*` |
| 55 | 无单图检查入口；`library/presence.js:20` 保持 | `unit/migration/55-*` |
| 59 | 只有整根迁移；`preflight.js:12`、`switch.js:15` | `unit/migration/59-*` |
| 503 | `RestoreGrid.vue`、`RestoreCard.vue`、`cover/routes.js:33`、`restore/routes.js:24` | `unit/migration/503-*`、`integration/migration/503-*` |
| 517 | `DataManagementPage.vue:14`、`MigrationPanel.vue:4`、`presence.js:25` | `unit/migration/517-*`、`integration/migration/517-*` |
| 518 | `MigrationPanel.vue`（单页）、`package-link.js:28` | `unit/migration/518-*`、`integration/migration/518-*` |
| 519 | `preflight.js:64`、`copy.js:10`、`job.js:39`、`switch.js:15`、`path-config.js:27,144`、`package-link.js:28`、`migration-domain.js:32` | `integration/migration/519-*` |
| 520 | `checkpoint.js:13`、`resume.js:23`、`migration-domain.js:28` | `integration/migration/520-*` |

503/517/518 的界面部分只有**源码静态断言与纯函数用例**，没有 e2e（`tests/e2e` 不在本单写入范围，方案 §6 原列 e2e）。浏览器里的实际渲染未验收。

## 2 首轮提请裁定事项的状态

1. **第二封面缓存实例：已消除。** `createCoverWiring` 返回 `{ generator, cache }`，`localOnly` 读取与 `thumbnailAvailable`（改用 `cache.has`）共用生成器写入的那一个实例。
2. **补回清单卡片集合算两遍：已消除。** `restore/missing.js` 投影带出 `artistId`，`restore/routes.js` 直接复用；`GET /api/restore/missing` 的项因此多出 `artistId`。
3. **下载域参数名 `isImportPending`：裁定保持不动。** 装配层经它传入「导入排队或图库保存闸门关闭」。
4. **B03 `POST /api/library/root` 无核验切根：裁定暂不删**（B03 集成用例依赖）。迁移作业遇到根被它改掉会停在 `migration_state_inconsistent`。
5. **`m7-negatives.test.js` 除登记 `/api/migration` 外另加一条豁免**（触发词扫描含 `start`，写法同 `waterfall/refresh`）：供审核知悉。
6. **手动模式原目录已搬走时按管理记录核对：裁定接受。**

## 3 `[选择]`

- 手动模式且原目录已搬走：管理库里 `owned` 或 `present` 的文件须在目标逐条命中实际普通文件（有内容键则比对）。代价：历史上删过原图的用户会被拦下（裁定接受）。包目录无索引，源不可读即不切换。
- 管理库有画师目录记录而磁盘没有（例如跨机导入后）时，预检报 `migration_index_mismatch`，需先手动刷新。
- 切换前的最终核验复用手动模式预检（源与目标全量再比一遍）。代价是复制模式多读一遍两棵树；换来复制期间任何源变化都不会被漏掉。
- 停住的任务没有单独的「重试」按钮：重启后自动复核，或用户重新发起（新任务替换旧任务，已一致的文件跳过）。
- 只迁包目录时不暂停图片保存。迁图库期间，来源等待的下载重试也一并暂停，结束后恢复。
- 图库迁移期间拒绝待确认图片确认、归档纠错执行；任一根迁移期间拒绝改名与合并（含后台重试），因为它们同时改写两根。
- 目标目录内部若已有目录联接/符号链接，按同名冲突拒绝。
- 包根联动：只改 `.mpkg`/`.bin` 的文件名，目录内其他文件随画师目录搬移但保持原名；目标已占用一律拒绝（不像图库那样另起名）；包根已配置但不可访问时整次改名失败，按既有 591 语义继续用旧名。
- 方案 §4 的六个迁移文件之外另拆了 `job.js`（作业执行）与 `tree.js`（目录比对）。错误码在方案清单外增加 `migration_target_incomplete`、`migration_path_unavailable`、`migration_verify_failed`、`migration_unsupported_entry`、`migration_failed`、`migration_already_running`、`file_save_paused`。
- 为守住 `main.js` 字节线：启动核查经库域导出的 `verifyAtStartup` 在组合根启动链调用；旋转角读取经库域导出的 `rotationAngleOf`。`restore-domain.js` 里原有的同类闭包未动（不在范围）。
- 图库根整体不可访问时存在性核查一条记录都不改。

## 4 未覆盖

- 「权限不足」阻断分支没有用例（Windows 下难以稳定构造）。
- 「同一路径指向别的目录」用例依赖目录联接（junction）。
- 真实跨盘、拔盘、断电未验。
- 复制进行中目标内才出现的目录联接不再复查（预检与续传复核时检查）。

## 5 最高要求第 2—5 项自证

- **2 模块化**：依赖单向 `routes → job/preflight → tree/checkpoint/switch → library`；`migration/*` 不 import `web/*`；无 `extends`；可变状态登记在 `checkpoint.js`、`job.js`、`migration-domain.js`。新文件按功能预拆；体积未实测。归属快照未生成。
- **3 不套补丁**：同一份内容的判定只在 `tree.js`；切换只走 `path-config` 的 `stageRoot/commitRoot`，闸门只用既有 `gate`；封面缓存只有一个实例。保留项见 §2 第 4 条。
- **4 不加无用判定**：没有同步、重试端点或取消端点；包目录只存路径。`createRestoreRoutes` 三个默认值的依据见 §6 第 5 项。`createCopier` 的 `copyFile`、`createPreflight` 的 `statfs` 是故障注入口，生产走默认值。
- **5 修改空间**：风险码文案只在 `migration-model.js`；任务持久化只在 `checkpoint.js`；两根的名称在服务端只列于 `preflight.js`。例外见 §2 第 3 条。

## 6 送审前收口（本轮）

| 项 | 改动 |
|---|---|
| 1 零读者 | `resume.js` 去掉返回值 `resumed` |
| 2 单一缓存实例 | `wiring/cover-domain.js` 返回 `cache`；`http/routes.js` 复用并删去第二实例与其 import |
| 3 单算卡片 | `restore/missing.js` 投影 `artistId`；`restore/routes.js` 删去二次计算；`503-cached-thumbnail-only` 用例改为按 `artistId` 取画师名、按 `cache.has` 判缓存 |
| 4 既有用例 | `library/routes.test.js` 清单加 `package-root`（计数随清单为 8）；`795` 键集加 `artistId`、`artistName`、`thumbnailAvailable`；`804` 结构断言覆盖 `RestoreMissingList`＋`RestoreGrid`＋`RestoreCard` |
| 5 默认兜底 | 三个默认值保留：`tests/integration/restore/_fixture.js:112` 以 `createRestoreRoutes(f.restore)` 直接调用，三项都不传（清单读取用到前两项，确认端点用到第三项）。该夹具不在写入范围；生产装配三项全传。若要改为必填须授权改夹具 |
| 6 锚点 | 503 行随本轮更新；另更新首轮改动造成漂移的 27、53、769 行（`fill.json`、`rule-table.md`）。53 行原锚点指向段落注释，现指向 `onPrefUpdated` |

顺带收掉同类两处：`preflight.js` 的 `MIGRATION_ROOTS` 无外部引用，去掉 `export`；`checks.files.bytes` 无读者，已删。

仍在、未改，供审核判断：任务记录里的 `createdAt`（连带 `createMigrationJob` 的 `clock` 注入）只写不读。

`artifacts/B07/m1/` 的行表与其他批次账目里指向本批改过文件的行号未动（只增不改／不在范围）。


## 7 主控实跑核验补录（2026-11-27 16:09）

- 定向与跨层测试（`tests/unit/migration/*.test.js`、`tests/integration/migration/*.test.js`、`tests/unit/restore/*.test.js`、`tests/integration/restore/*.test.js`、`tests/unit/cover/*.test.js`、`tests/integration/cover/*.test.js`、`tests/integration/library/routes.test.js`、`tests/unit/platform/m7-negatives.test.js`）：**全部通过（0 fail）**（迁移专项 40/40 + 跨层回归全绿）。
- 前端构建：`npm.cmd run build` exit 0（705 modules）。
- 体积与四校验器：`CODE_COUNT=0`、`src/server/main.js = 19,450 B`（≤ 19,500 B）；`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`（已实现 51 / 不涉及 1，52/52 满齐）、`PASS ZERO-READER keys=1662`。
- 归属快照：`artifacts/B07/m3/contract-snapshot.json`（`modules=392 seq=166/8 missing=0 state=15`）。
- 精确基线对账（相对 `D:/tmp/b07-m3/baseline.json` 1034 项）：`base=1034 cur=1059 same=1017 added=25 modified=17 removed=0`（见 `artifacts/B07/m3/baseline-delta.json`）。
- 候选指纹：`FILE=1058 BYTES=74422 SHA=7ce8ca14622657cecb56afef464c26f902bd1ade369c74cda9bfaf94cebfed8e`。

B07_M3_BUILD: DONE 8 / PARTIAL 0

## 8 二审 r1 整改（R01—R08）

**本节改动未实跑**（Bash/PowerShell 仍为 `uv_spawn`）。§7 的结果、快照与指纹全部早于本节改动，不覆盖它；§5 的自证以本节末尾为准。

| 根因 | 修法 | 回归用例 |
|---|---|---|
| R01 `ROOT_ALIAS` | `path-config.pathsOverlap` 改按实体位置（`realpathSync.native`；缺失尾段接在最近已存在祖先上），预检、作业多根、`setPackageRoot` 同用；两根经联接指到一处报 `migration_roots_overlap`；`tree.js` 目标侧用 `lstat`，目标内联接按冲突 | `519-root-alias-and-index-type` 前三例 |
| R02 `INDEX_FOLDER` | 两处索引核对统一用 `presence.js` 导出的 `isFile`（源可读时的同类 `existsSync` 一并改） | 同文件 `INDEX_FOLDER` |
| R03 `JOURNAL_LOST_RECORDED_TAIL` | `job.json` 记已提交条数与链尾，每条记录后落盘；少于记账即不可信；末尾半行与未记账的完整行仍容纳 | `520-restart-auto-resume` 两个新阻断项 |
| R04 `SWITCH_STRING…`／`SWITCHED_ROOT_SKIP` | 切换意图在确认当前根仍为源之后、改路径之前落盘；续传只认 `switched` 或「停在切换步且路径已是目标」，两者都复核路径、设备身份、可访问性（后者另核检查点）；所有根复核通过后才复制 | `520-switch-state-resume` 前三例 |
| R05 `PACKAGE_RENAME_AFTER_SWITCH` | 新 `library/package-link.js` 规划包根移动，改名与合并把它并入同一批移动和同一回退；包目录迁移持 `migration:package`，改名与后台重试拒绝 | `519-package-rename-link` |
| R06 `OFFLINE_STARTUP_PROJECTION` | `presence.js` 图库根不可访问时不改记录；启动核查移回组合根启动链（`library.verifyAtStartup`） | `517-offline-startup-presence` |
| R07 `STALE_CHECK_RESULT` | 结果连同发出时的请求保存，`migration-model.currentChecks` 过滤；显示核查对象与方式；失效时提示重新核查 | `unit/518-stale-check-result` |
| R08 | 删 `createdAt` 与 `clock` 注入、检查点 `size`、`switched` 布尔；单根完成只看 `phase === 'switched'` | `520-switch-state-resume` 末例 |

- 二审记为观察项的「挂起的改名重试在复制期间执行」已一并收掉（`519-package-rename-link`）。
- 另拆 `library/rename-plan.js`：`renamer.js` 里的纯规划函数原样移出。本轮往 `renamer.js` 加了约 1.3 KB 而无法实测字节，移出量大于增量，使它不大于本轮改动前。
- `main.js` 按增删手算约 19,472 B（删 `, clock`、加一行启动核查调用），**须实测**。
- §2 第 4 条的 B03 路由仍保留；它在迁移作业未走到切换步时改根，续传现在停在 `migration_state_inconsistent`。

### 最高要求第 2—5 项（本节改动）

- **2**：`library/*` 不 import `migration/*`；`migration/*` 只用库域导出（`pathsOverlap`、`existingAncestor`、`isDirectory`、`isFile`、`PACKAGE_HOLD`、闸门与根切换）。新模块 `package-link.js`（包根随改名如何走）、`rename-plan.js`（目录内改什么名）；无 `extends`；无新增状态持有者。字节上限未实测。
- **3**：实体重叠判定、在盘普通文件判定、切换完成记录各只有一处；包根移动复用改名链既有的 `moveAll/undoMoves`，没有第二套回退。
- **4**：删除了无读者字段与注入；新增判定都对应二审复现过的路径。
- **5**：闸门保留名由 `path-config` 单点导出；包根文件类型只列于 `package-link.js`。

B07_M3_REMEDIATION_R1: 已改 8 / 8，待主控实跑


## 8 r1 整改主控实跑核验补录（2026-11-27 16:36）

- 定向与跨层回归（`tests/unit/migration/*.test.js`、`tests/integration/migration/*.test.js`、`tests/unit/restore/*.test.js`、`tests/integration/restore/*.test.js`、`tests/unit/cover/*.test.js`、`tests/integration/cover/*.test.js`、`tests/integration/library/*.test.js`、`tests/unit/platform/m7-negatives.test.js`）：**186 pass / 0 fail**（`GATE_TEST_EXIT=0`）。
- 审核探针复跑验证：`R01` 报 `409 migration_target_inside_source` 拒启；`R02` 报 `migration_index_mismatch` 不切换；`R03` 报 `blocked` 不续传；`R04` 两条均 `blocked` 不复制；`R05` 包根联动改名成功；`R06` 离线启动保持 `afterPresent=1`；`R07` 输入变更后旧核查结果已清空失效；`RENAME_DURING_COPY` 保持 `renamedWhilePaused=false`。
- 门禁：`CODE_COUNT=0`、`src/server/main.js = 19,472 B`（≤ 19,500 B）、`npm.cmd run build` exit 0；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B07` 51/1、`PASS ZERO-READER keys=1669`）；归属快照 `SNAPSHOT modules=394 seq=166/8 missing=0 state=15`；基线对账 `base=1034 cur=1066 same=1016 added=32 modified=18 removed=0`；候选指纹 `FILE=1065 BYTES=74983 SHA=a80b9fa93cef831b5b3aed5865411bd32987043cb138d38888b7775c6613d1ca`。

B07_M3_BUILD: DONE 8 / PARTIAL 0

## 9 二审 r2 整改（F01—F03）

**本节改动未实跑**（Bash/PowerShell 仍为 `uv_spawn`）。上一节的实跑结果、快照与指纹早于本节改动。

| 根因 | 修法 | 回归用例 |
|---|---|---|
| F01 `MANUAL_TARGET_JUNCTION` | 无源索引核验改用 `tree.entryWithin`：从目标根逐级 `lstat`，任一级缺失或为联接/符号链接即不算命中（有源分支原本经 `diffTree` 的 `lstat` 拒绝） | `519-manual-target-junction`（联接到包目录、联接到库外目录） |
| F02 `COMMITTED_BYTES_CHANGED` | 已切换根复核时一律核对检查点记下的已验证文件（原先只在「提交后未记账」时核） | `520-resume-all-roots` 第一例 |
| F02 `PENDING_MANUAL_PRECHECK_ORDER` | 未切换根无论复制还是手动，都在任何复制与切换之前做本模式预检 | 同文件第二、三例（冲突阻断；通过则两根完成） |
| F03 `SOURCE_CHANGED_REAL_HTTP` | `currentChecks` 另要求 `report.source` 等于页面上的当前源目录；迟到的旧源响应同样被过滤 | `518-source-change-invalidates-check`（真实 HTTP 路由）、`unit/518-stale-check-result` |

- 「提交后未记账」正例仍由 `520-switch-state-resume` 覆盖。
- `twoRoots` 夹具移入 `tests/integration/migration/_fixture.js`，两份续传用例共用。
- F03 用例经真实路由与页面所用的判定函数，没有挂载 Vue 组件。

### 复核范围的边界

- 手动模式的根没有逐文件检查点：切换后重启只复核当前路径、设备身份与可访问性，不复核其文件字节。
- 已切换根的已验证文件若在作业停住期间被合法改名或删除，续传同样停住（`migration_state_inconsistent`）；重新发起任务可继续。

### 最高要求第 2—5 项（本节改动）

- **2**：`entryWithin` 与目标侧其余判定同在 `tree.js`；无新增状态、依赖方向或 `extends`。
- **3**：续传两个分支改为各走一条完整复核，没有另加旁路。
- **4**：`verifyPending` 去掉按模式提前返回的分支；新增判定对应二审复现的三条路径。
- **5**：核查结果是否有效仍只由 `currentChecks` 一处判定。

B07_M3_REMEDIATION_R2: 已改 3 / 3，待主控实跑


## 9 r2 整改主控实跑核验补录（2026-11-27 16:50）

- 定向与跨层回归（迁移/补回/封面/图库/`m7-negatives`）：**192 pass / 0 fail**（`GATE_TEST_EXIT=0`）。
- Codex r2 全部 6 项探针全绿：`MANUAL_TARGET_JUNCTION`（`preflightOk=false, switched=false`）、`COMMITTED_BYTES_CHANGED`（`result=blocked, remainingPackageFileCopied=false`）、`PENDING_MANUAL_PRECHECK_ORDER`（`result=blocked, galleryCopiedAfterRestart=false, gallerySwitched=false`）、`SOURCE_CHANGED_REAL_HTTP`（`shownOldSource=false, uiShowsPass=false`）、`PACKAGE_ROLLBACK`（rename/merge 双回退）。
- 门禁：`CODE_COUNT=0`、`src/server/main.js = 19,472 B`（≤ 19,500 B）、`npm.cmd run build` exit 0；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B07` 51/1、`PASS ZERO-READER keys=1669`）；归属快照 `SNAPSHOT modules=394 seq=166/8 missing=0 state=15`；基线对账 `base=1034 cur=1069 same=1016 added=35 modified=18 removed=0`；候选指纹 `FILE=1068 BYTES=75256 SHA=6c3a9476030f54457747544209b8321f64ef0e80c12c40d2282321770c6d1fdb`。

B07_M3_BUILD: DONE 8 / PARTIAL 0

## 10 二审 r3 整改（F02、F03 统一收口）

**本节改动未实跑**（Bash/PowerShell 仍为 `uv_spawn`）。上一节的实跑结果、快照与指纹早于本节改动。§1 落点表里 519 的两个行号现为 `preflight.js:65`、`job.js:50`。

| 根因 | 统一后的规则 | 回归用例 |
|---|---|---|
| F02 `COMMITTED_MANUAL_BYTES_CHANGED` | **任何根在切换前核实过的每个文件都在检查点里**：`preflight.inspect` 交出目标里逐个核实过内容的相对路径，`job.recordVerified` 把尚未在案的记入（受控复制的此时已在案，手动准备的在此记入）。续传对已切换根的复核因此不分模式；启动时源已不在的手动根只核目标一侧 | `520-resume-all-roots`：原目录仍在／已搬走两种，各含变化即停与未变化续传完成 |
| F03 `OTHER_ROOT_CHANGED_REAL_HTTP` | **核查结果绑定两根的完整配置**：预检一次取定 `configured{gallery,package}`，重叠判定与结果都用它；`currentChecks` 要求两项都等于页面当前值 | `518-source-change-invalidates-check` 第二例（真实 HTTP）、`unit/518-stale-check-result` |

- **接口变化**：预检响应里的 `source` 由 `configured` 取代（本根源目录＝`configured[root]`，不重复表示）。读 `report.source` 的审核探针须改读 `configured`。
- §9「复核范围的边界」第一条（手动根没有逐文件检查点）已不成立；第二条仍成立，且现在同样适用于手动根。
- 手动根的 `copied` 计数现等于在案的已验证文件数；界面对手动根不显示复制进度。
- 手动准备大图库时，切换前要为每个已验证文件再算一次 SHA-256 并逐条落盘检查点，耗时随文件数增长（未实测）。
- 无源手动根只记录管理库登记的文件；目标里未登记的其他文件不在复核范围。

### 最高要求第 2—5 项（本节改动）

- **2**：`preflight` 只读不写检查点；记录仍只由作业写 `checkpoint`。无新增状态持有者、依赖方向或 `extends`。
- **3**：已验证文件只有一份记录（检查点），两种模式同一条复核路径；没有为手动模式另设快照。
- **4**：未新增对外端点；`inspect` 的唯一消费方是作业，`check` 供路由与续传。
- **5**：「结果依赖哪些配置」只在预检取定一处；页面按同一对象逐项比对。

B07_M3_REMEDIATION_R3: 已改 2 / 2，待主控实跑


## 10 r3 整改主控实跑核验补录（2026-11-27 16:59）

- 定向与跨层回归（迁移/补回/封面/图库/`m7-negatives`）：**197 pass / 0 fail**（`GATE_TEST_EXIT=0`）。
- Codex r3 全部 3 项探针全绿：`COMMITTED_MANUAL_BYTES_CHANGED`（`manualCheckpoints=2, result=blocked, copiedAfterRestart=false, packageSwitched=false`）、`INDEX_PARENT_NOT_DIRECTORY`（`ok=false, risks=["migration_index_mismatch"]`）、`OTHER_ROOT_CHANGED_REAL_HTTP`（`uiShowsPass=false, freshPass=false, freshRisk="migration_target_inside_source"`）。
- 门禁：`CODE_COUNT=0`、`src/server/main.js = 19,472 B`（≤ 19,500 B）、`npm.cmd run build` exit 0；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B07` 51/1、`PASS ZERO-READER keys=1670`）；归属快照 `SNAPSHOT modules=394 seq=166/8 missing=0 state=15`；基线对账 `base=1034 cur=1069 same=1016 added=35 modified=18 removed=0`；候选指纹 `FILE=1068 BYTES=75256 SHA=48c7ebe543309095dfd7168ed1c426846b08879c3c1b5fc5878483f2bb5b8b2e`。

B07_M3_BUILD: DONE 8 / PARTIAL 0

## 11 二审 r4 整改（F02 检查点路径重定向）

**本节改动未实跑**（Bash/PowerShell 仍为 `uv_spawn`）。上一节的实跑结果、快照与指纹早于本节改动。

- `COMMITTED_MANUAL_ENTRY_REDIRECTED`：续传逐条复核检查点时改用 `tree.entryWithin`（从受核根逐级 `lstat`），路径上任一级是联接/符号链接或末项不是普通文件即视为不符，在任何复制与切换前 `blocked`。与首次无源手动核验同一边界；源、目标两侧同一判定。
- 回归用例：`520-resume-all-roots` 三例（手动根原目录仍在、手动根原目录已搬走、受控复制根），联接指向根外同内容目录。
- 行号：520 落点 `resume.js` 现为 `:24`。
- 复核范围仍是检查点记下的文件：切换后某个**没有任何在案文件**的目录被换成联接，续传复核看不到。

最高要求第 2—5 项：路径边界只有 `entryWithin` 一处实现（**3**、**5**）；`resume → tree` 依赖方向不变，无新增状态与导出（**2**）；替换掉原来跟随链接的读取，没有另加第二层校验（**4**）。

B07_M3_REMEDIATION_R4: 已改 1 / 1，待主控实跑


## 11 r4 整改主控实跑核验补录（2026-11-27 17:07）

- 定向与跨层回归（迁移/补回/封面/图库/`m7-negatives`）：**200 pass / 0 fail**（`GATE_TEST_EXIT=0`）。
- Codex r4 全部 6 项探针全绿：`COMMITTED_MANUAL_ENTRY_REDIRECTED`（`result=blocked, error=migration_state_inconsistent, copiedAfterRestart=false, packageSwitched=false`）、四组 `COMMITTED_MANUAL_BYTES_CHANGED`（原目录仍在/已搬走 × 未变/已变）、`OTHER_ROOT_CHANGED_REAL_HTTP`（`staleCount=0, lateCount=0, freshRisk=migration_target_inside_source`）。
- 门禁：`CODE_COUNT=0`、`src/server/main.js = 19,472 B`（≤ 19,500 B）；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B07` 51/1、`PASS ZERO-READER keys=1670`）；归属快照 `SNAPSHOT modules=394 seq=166/8 missing=0 state=15`；基线对账 `base=1034 cur=1069 same=1016 added=35 modified=18 removed=0`；候选指纹 `FILE=1068 BYTES=75256 SHA=ed6c54d60c369a705b1ba43861f3647a1932d1d9f6c7e6fbc50ee1c2ab46680f`。

B07_M3_BUILD: DONE 8 / PARTIAL 0
