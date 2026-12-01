M2_R15_SECOND: FAIL

# B12 M2 r15 独立二审 · 终局闸

候选基准为 HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` 上的当前工作区。隔离时复制了跟踪与未忽略的新文件，源码、用例、工具及构建入口共 1,316 个文件，SHA-256 清单摘要为 `f532cd3f2b05d2aa759f294d16ad79508d24b0708bc4dcd8b93840fbef4d7033`。命令、探针和实际输出落在 `D:/tmp/b12-r15-second-i22xm8ur/`。

## 四条判定表

| seq | 权威规则 | 判定 | 独立证据 |
|---|---|---|---|
| 832 | PF-004，GM-006/007/008/289–293，D019-2/3 | **FAIL** | 核对矩阵 27 格，实际阻断为 F-01、F-02、F-03、F-05、F-06。六次单点回退均被仓内用例与独立探针拦下。 |
| 884 | PF-056 | **PASS** | `884-corrupt-cover-rebuilds.test.mjs:121` 刻意保留可解析元数据、破坏 IDAT，完整解码使请求只重建一次。`884-import-hit.test.mjs:109–115` 在导入等待时取得可解码 HTTP 200，供源调用数保持 1。两次对应回退均失败。 |
| 907 | PF-079 | **PASS** | `907-ui-redownload-entry.test.mjs` 的卡片、详情及路由用例绿。上一轮留下的跨进程探针在当前候选的两次独立 Node 进程中运行，首次 PID 43916 返回 HTTP 200 并持久化 `force=1`，第二次 PID 35348 消费待办并完成第二个任务，新路径实际落盘，原字节相同。SQL 固定为 0 后复起只有 1 个任务。`onStop` 零命中。 |
| 945 | PF-117，GM-236–241 | **FAIL** | 手工停用可复查，`pending_archive + disabled` 两入口同时显示。已确认后才请求复查的单账号、批量和 Chrome 常规用例通过。两条在途复查均可覆盖之后提交的确认归档，见 F-04，另有无读取方 F-05。 |

规则源核对使用 `PF_CURRENT.json` 中的 PF-004/056/079/117、对应 GM 规则及 D019 §2–3。按派单口径保留账目快照。

## 832 矩阵逐格

| 格 | 矩阵取值 | 仓内用例核实（用例名前缀） | 独立探针 | 实测判定 |
|---:|---|---|---|---|
| 1 | 目标不存在 | 832-name-order-renames-folder、832-auto-rename | P02、P03、P09 | 绿。成功登记到新路径，失败复原。 |
| 2 | 目标已占用 | 832-name-order-atomic、832-scenario-matrix | P01、P17 | 绿。保留占位字节。占位发生在首项时文件系统零操作。 |
| 3 | 目标批内重名 | 矩阵所列 atomic 用的是预占目标，production 用的是缺源 | P01 第二子例 | 独立绿。两项同指原先不存在的 After，拒绝第二项后复原第一项。候选内用例缺失见 F-06。 |
| 4 | 目标预存但非本次 | 832-preexisting-package-target-root、832-merge-preexisting-package-target | P06 | 绿。合并写库失败，预存目标和其空子目录仍在。 |
| 5 | 源目录正常 | 832-auto-rename、832-name-order-renames-folder | P02、P09 | 绿。成功和回退均验证路径和原始字节。 |
| 6 | 源目录缺失 | 832-missing-source、832-review-file-path、832-production-retry-consistency | P02、P08 | 绿。缺源使设置保存失败，前项路径和文件复原。 |
| 7 | 源目录为空 | 832-empty-first-directory-rollback | P03 | 绿。仓内验证空根回退，独立另测空根成功。 |
| 8 | 源目录只有空子目录 | 矩阵所列 empty-first 只建空根。renamer-subdir 覆盖了空子目录成功合并 | P03 第二子例 | 独立绿。只含空子目录的前项在后项失败后重建目录树。 |
| 9 | 源目录含多层结构 | 832-nested-package-target-cleanup、renamer-subdir | P04、P14 | 包根树回退绿。图库下未入库的更深目录阻塞一层内已登记图片改名，见 F-03。 |
| 10 | 普通文件 | 832-name-order-renames-folder、832-review-file-path | P02、P09 | 绿。已登记路径和字节按日志回退。 |
| 11 | 非法字符映射后同本地名 | 832-middle-same-local-name-rollback | P05 | 绿。中项跳过回退集合，其他项恢复。 |
| 12 | 文件同名去重 | 矩阵列出的 832 两例没有组内同名碰撞。renamer-core、renamer-subdir 有撞名 | P09 两个子例 | 绿。两张同名图片分别保留，失败回原名。 |
| 13 | `.rot` 边车 | 矩阵列出的 832 单目录成功用例未造边车。renamer-core 的 565、589 有边车 | P09 两个子例、P18 | 正常配对成功和回退绿。源有遗留孤立 `.rot` 时合法图片改名受阻，见 F-03。 |
| 14 | 包根未配置 | 832-empty-package-root-ignores-cwd | P07 | 绿。当前目录内源名、目标名及哨兵全部未改。 |
| 15 | 包根已配置但不可访问 | 矩阵所列 package-root-rollback 只造图库缺源。519-package-rename-link 有包根离线 | P10 | 绿。保存返回 package_root_unavailable，库、图库及队列原样。 |
| 16 | 包根平层 | 832-package-root-rollback、519-package-rename-link | P06 | 绿。自建目标清理，预存目标保留。 |
| 17 | 包根多层 | 832-nested-package-target-cleanup | P04 | 绿。父子目录树、双文件及空叶复原。 |
| 18 | 包根预存同名 | 832-preexisting-package-target-root、832-scenario-matrix | P06 | 绿。独占改名拒绝，合并后回退时保留。 |
| 19 | 包根 `.mpkg` 和 `.bin` | 832-nested-package-target-cleanup、519-package-rename-link | P04 | 绿。两种扩展名的实际内容逐字节复原。 |
| 20 | 生产默认调度 | 832-production-retry-consistency | P08 | 绿。补回缺源后等 160 ms，磁盘状态一致，pending 为空。 |
| 21 | 不执行的注入调度 | 832-missing-source | P01、P02 | 绿。累计调度计数为零。 |
| 22 | 失败后重试窗口 | 832-production-retry-consistency、renamer-core 的 591 | P08 | 绿。批次跳过重试，单画师失败后仍可后台重试。 |
| 23 | 预检阶段失败 | 832-name-order-atomic 观察最终状态 | P17 | 绿。首项占用时 rename/mkdir/rmdir 调用数为 0/0/0。 |
| 24 | 首个搬完后拒绝 | 832-name-order-atomic、832-missing-source | P01、P02 | 绿。已完成项原路退回。 |
| 25 | 第二个搬盘前 | 832-missing-source、832-middle-same-local-name-rollback | P02、P05 | 绿。缺源项无半成品，首项回退。 |
| 26 | 删旧目录阶段 | 矩阵所列 empty-first、review-file-path 都只造后项缺源。renamer-rollback-unique 注入正向清理失败 | P11、P15 | 正向清理失败后恢复为绿。合并回滚的权限异常被改写为普通返回，见 F-02。 |
| 27 | 写库时 | 矩阵所列 review-file-path、atomic 都未在写库处触发异常。renamer-rollback-unique 有 UNIQUE／事务失败 | P11、P15 | 真实 SQLite `BEFORE UPDATE` 拒写后复原为绿。若回滚同时失败，见 F-02。 |

`focused.tap` 的四个 seq 定向及改名、合并、519 消费端共 73 pass / 0 fail。`832-audit.tap` 补测至 43 项，32 pass / 11 fail。失败集中于 F-01 至 F-03，实际错误码与断言保留在 TAP 中。

## 阻断复现

**F-01 · 832 · 目录 `noop` 与原始错误。** `src/server/library/rename-undo.js:28–31,45–65,85–91`。正向 mkdir 的 catch 先计算调用参数 `statSync`，导致原始 mkdir 错误被 stat 错误替换。P12 对真实不存在的路径分别注入 `ENOTEMPTY/EEXIST/EACCES/EPERM`，四次均实抛 `ENOENT`，`sameError=false`。P16 用真实普通文件作为父路径，原生 mkdir 抛 `ENOTDIR`，经执行器后抛 `ENOENT`，`syscall=stat`。P13 对真实存在的普通文件调用 rmdir，本机原生返回 `ENOENT`，`existsSync=true`，执行器将其折叠成 noop，断言报 `Missing expected exception`。P19 在 mkdir 明确返回 `EEXIST`、事后 stat 能看到目录时，得到 `[{from:"",to:"/planned-directory",kind:"noop"}]` 并未抛错。现有 `832-rmdir-outcome.test.mjs:31` 主动断言相反行为。命令 `node --test --test-name-pattern="P12|P13|P16|P19" ../832-audit.test.mjs`。P06 证明操作前已存在的目录在回滚中保留。

**F-02 · 832 · 合并边界降级回滚错误。** `src/server/library/renamer.js:331–341`。P15 经真实 SQLite trigger 拒绝提交，文件搬回后在删除目标空目录时注入 `EACCES`。`undoOperations` 抛 `UndoFailure`，合并边界返回 `{ok:false,moved:0,error:"cleanup permission denied"}`，目标空目录仍在。断言报 `Missing expected exception`。命令 `node --test --test-name-pattern=P15 ../832-audit.test.mjs`。现有 `renamer-rollback-unique.test.js:123` 对该分支明确要求普通返回。分支的 `allSourcesRestored` 先用事后磁盘筛掉缺失源再查存在，无法验证缺失源是否重建。

**F-03 · 832 · 计划外的已存在内容使一层内合法图片无法改名。** `src/server/library/rename-plan.js:34–39` 只规划当前组的文件，`src/server/library/renamer.js:97–100` 无条件删组。P14 建 `Before/901 p0 Before.jpg`、`Before/one/902 p0 Before.jpg` 和未登记的 `Before/one/two/sentinel`，保存名称序返回 `ENOTEMPTY`，指向 `Before/one`。复现只用固定普通目录和文件。D019-2 要求一层处理且停止向下递归，D019-3 要求画师目录改名。P18 的目录只有顶层图片和遗留的 `902 p0 Before.jpg.rot`，同样返回 `ENOTEMPTY`，指向 `Before`。两者均为本轮把「清理空目录」改成「无条件尝试 rmdir」后实际触发的失败，见 `git diff -- src/server/library/renamer.js` 与 P14/P18。命令 `node --test --test-name-pattern="P14|P18" ../832-audit.test.mjs`。

**F-04 · 945 · 确认归档后，已发出的复查仍能写回 active。** `src/server/account-health/routes.js:27–50,55–62` 在发请求前判断归档。`src/server/account-health/probe-runner.js:110–123` 等待平台。`src/server/main.js:89–92` 写回时只判断当前状态为 archived。单账号或批量 POST 已进入平台后暂缓响应，同一操作者用 PATCH 确认归档。SQLite 先得到 `archived` 和一条 `archive_confirmed`，放行真实 localhost 响应后，两条入口均返回 HTTP 200、`checked=1/restored=1`，身份和健康记录均变为 `active`，身份账新增一条 `archive_restored`。命令 `node --test ../945-inflight.test.mjs`，0 pass / 2 fail。仓内用例验证的是先完成归档、再发起复查的执行顺序。

**F-05 · 832/945 · 新增无读取方及不可达判断。** 832 的 `renamer.js:241,256,317` 先从 `merged` 排除目标名，再在唯一遍历路径判断 `folder === targetName`，左侧恒假。`:269–271` 对已经含 `''` 的 Set 按目标存在性再加 `''`，无论如何无效果。`http/routes.js:101–104` 与 `renamer.js:173–179` 写入 `newName`，回退只读 `operations`、`artistId`、`oldName`。945 的 `http/routes.js:141–144,179` 把 `reviewPublish` 写到健康服务的展开副本，`account-health/routes.js:79–80` 未读取该字段。真实发布回调由 `:12–15,52,63` 工厂闭包捕获。`rg -n -w reviewPublish src tests` 确认生产工厂调用点 `main.js:83–93` 只传 `publish`。展开对象上的新增字段无读取方，工厂的新增可选参数无传入方。

**F-06 · 832 · 第 3 格缺少候选可复跑的批内重名用例。** 矩阵为同批两个画师请求同一个操作前尚无的目标安排了两份用例。`tests/unit/b12/832-name-order-atomic.test.mjs:28–29,45–48` 给第一项 `新标准名`，第二项给预存的 `occupied-target`。`832-production-retry-consistency.test.mjs:41–44,69` 给第一项 `新标准名`，第二项给 `free-target`，并删除第二项的源目录。候选测试集 `rg -n -w 'applyNameOrderRenames|target_folder_exists' tests` 的其余命中都是其他场景。独立 `node --test --test-name-pattern=P01 ../832-audit.test.mjs` 实测同目标夹具可运行且功能通过，但它是本次二审探针，候选现有用例没有承担该格。

## 门禁

| 门禁 | 命令 | 实际输出 |
|---|---|---|
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | 首跑 exit 1，2317 项，2315 pass / 1 fail / 1 skip。`tests/integration/account-health/actions.test.js:243` 报 `fetch failed`。同文件串行复测 13 pass / 0 fail。原命令全量复跑 exit 0，2317 项，2316 pass / 0 fail / 1 skip（361.03 s）。两次日志分别是 `full.log`、`full-retry.log`。 |
| 构建 | `node node_modules/vite/bin/vite.js build` | exit 0，743 modules transformed，`built in 17.46s`。 |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 筛 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 和 `Length -gt 20000` | `SCANNED=1252 CODE_COUNT=0 MAX=19912`。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B12 规则表 | `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，148 已实现 / 3 待依赖 / 11 未实现。 |
| 读者 | `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1761`。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,884,907,945 --out "D:/tmp/b12-r15-second-i22xm8ur/contract.json"` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`nonG=572`、`zip_compared=true`。 |
| 四条定向及直接消费端 | `node --test --test-concurrency=1 --test-reporter=tap` 加四类 seq 文件、`tests/integration/library/renamer-*.test.js` 与 `tests/integration/migration/519-package-rename-link.test.js` | 73 pass / 0 fail，含真实 Chrome 的 945 确认归档验证。 |


## 重犯注入证据

在隔离副本运行 `python -B ../mutations.py`。每次仅替换一个行为锚点，分别执行对应独立探针和仓内用例，然后恢复原字节。`mutations.log` 各行 `VALID=1`，7 个被改源文件全部与候选字节相同（`PATCH_SOURCE_RESTORED=7/7`）。还原后六项 832 独立探针（含子例）10 pass / 0 fail，945 缺健康字段探针 3 pass / 0 fail。

| seq / 触发格 | 单点回退 | 实际红态 |
|---|---|---|
| 832 · mkdir 预存 | 去掉正向预存目录短路 | P06、仓内 merge-preexisting 各 1 fail。预存包目录在回滚中被删。 |
| 832 · rmdir 非空 | 将 ENOTEMPTY 加进 noop 集合 | P11 的非空子例、仓内两条正向及回退断言失败。 |
| 832 · 同本地名 | 删除 `renamed:false` 跳过 | P05、仓内 same-local 各 1 fail，回滚从无日志项读取数据。 |
| 832 · 多层目录 | 只创建最后一个包根目标目录，使祖先靠递归 mkdir 隐式创建 | P04、仓内 nested 各 1 fail，回滚遗留新包根祖先。 |
| 832 · 空目录 | 无文件搬移动作时跳过整个日志回退 | P03 的空子目录回退子例、仓内 empty-first 失败。 |
| 832 · 生产调度 | 批量改名调用可登记后台重试的入口 | P08、仓内 production 各 1 fail。补回源目录后重新搬盘。 |
| 884 · IDAT、导入等待 | 只解元数据。另一次关闭导入等待期缓存命中 | 两次各 1 fail，分别捕获损坏封面漏检和缓存 HTTP 200 丢失。 |
| 907 · 持久 force | SQL 写入固定 0 | 排队成功但后进程只剩 1 个任务。`907-mut-force-after.tap` exit 1。 |
| 945 · 入口和归档守卫 | 允许未知健康状态，恢复互斥模板，分别移除单账号和批量的确认归档判据 | 四次各 1 fail，详见 `945-*-red.tap`。正向守卫对已确认对象有效。在途窗口仍有 F-04。 |


## 结构与越界

- **依赖与回退。** 改名路径为 `http/routes.js:101 → renamer.js:146 → rename-plan.js/package-link.js/rename-undo.js`。合并使用同一个操作日志执行器。`rg -n -w 'doRename|undoOperations' src/server/library` 显示 `doRename` 只由正向单次入口和后台重试调用，回退调用 `undoOperations`，逆序处理日志里的绝对路径。回退结果的合并层分叉见 F-02。死面扫描 `rg -n -w 'moveAll|removeIfEmpty|isMissingDirectory|trackedMoves|galleryRoots|onStop' src tests` 返回 1、零输出，新增不可达面见 F-05。
- **包根。** `library/path-config.js:144–150,200` 持有配置、拒绝与图库根重叠。两条链均从 `pathConfig.packageRoot()` 取同一配置，并交给 `package-link.js:28–49` 规划。P07 验证空包根时当前工作目录哨兵未受影响。
- **状态与组合。** 候选范围无新增 `extends`，`UndoFailure extends Error` 在 HEAD 已有。新日志、组、碰撞集合为调用内数据。`account-health/routes.js:20` 的 `@state-holder` 紧邻真实工厂持有者 `archivedCheckState`，读取在 57，写入在 60。快照共 20 处。UI 和服务从同一身份事件 `archive_confirmed` 与健康记录投影信息，读写时序缺陷见 F-04。`artist-panel/query.js:15,47` → `SourceManagerModal.vue:136` 可追到实际消费。
- **2026-11-28 基线。** 先前固定的设置、偏好包与来源优先级 11 个文件 SHA-256 全部匹配，见 `provenance.log`。r12 到本候选 21 个新增或改变的源/用例文件均落在 832 或 945 连线及用例。工作区源/用例/工具/构建入口 1,316 个文件无漂移，B12 `fill.json`、`rule-table.md`、`debt.md`、`rulings.md` 四件前后哈希相同。现场只落本报告。


## WARNING

- **W-01** 矩阵的部分仓内引用和标题与实际夹具不同，具体见格 8、12、13、15、26、27。格 3 的候选用例缺失另见 F-06。独立复跑佐证了各实际分支，两个失败面保留在 F-02 与 F-03。`832-auto-rename-keeps-original-directory.test.mjs:20` 的标题指向原目录，实际断言旧目录消失、文件落在新目录。
- **W-02** `http/routes.js:89` 的文字称「搬盘前先预检整批目标」。P01/P17 分别证明真实边界是逐项预检、靠整批回退恢复已完成项。初始占用单项零写入。
- **W-03** `git diff --check` 报 `rename-undo.js:99` 末尾多空行。

- **W-04** 全量首跑的 `fetch failed` 在单文件复测和第二次全量均未复现。两次串行全量各有一个监听失败场景被测试自行跳过，日志记录全部候选端口被外部占用。

M2_R15_SECOND_END: closed=2/4 fail=6 warn=4
