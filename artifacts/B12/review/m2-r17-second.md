M2_R17_SECOND: FAIL

# B12 M2 r17 独立二审 · 全量终局闸

候选以 `797ed3bc5ea5181bf97aa646772b1262f803bd04` 为 HEAD，按当前工作区复制源码、用例和门禁输入。隔离目录 `D:/tmp/b12-r17-second-uiy75xu4/`，1,465 个文件的 SHA-256 清单摘要 `22d24dda03652a2487026ff417ecf4885d30d71f0f630619a56dd548bfc1706a`。

## 四条判定表

| seq | 权威规则 | 判定 | 独立证据 |
|---|---|---|---|
| 832 | PF-004、GM-006/007/008/289–293、D019-2/3 | **FAIL** | 27 格对应功能通过。F-01、F-02、F-03、F-06 闭合。当前操作执行器仍有仅由测试调用的正向 `rmdir-target` 分支，见 F-05。 |
| 884 | PF-056 | **PASS** | `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:121` 对可读元数据但像素解码失败的封面实测重建一次。`884-import-hit.test.mjs:109–115` 在导入等待时返回可解码的 HTTP 200，供源调用数仍为 1。两次单点回退各 1 fail。 |
| 907 | PF-079 | **PASS** | `907-ui-redownload-entry.test.mjs:24,40,57,85` 核实卡片和详情入口、HTTP 请求带人工 `force`。跨进程实测 PID 46828 排队持久化 `force=1`，PID 16804 恢复后有两项任务，新图 `画师甲/910 p0 画师甲-1.jpg` 落盘且原字节完整。固定写 0 时后进程只得到一项。`onStop` 扫描零命中。 |
| 945 | PF-117、GM-236–241 | **FAIL** | 手工停用可复查，`pending_archive + disabled` 两入口并存，已确认对象不进入复查。同一账号的响应在确认归档之后返回时，单项与批量入口均保全身份和健康状态。两账号批量请求仍可把首个账号留在 `archived + active`，见 F-04。 |

## 六条复核表

| r15 项 | r17 判定 | 当前复现或调用链 |
|---|---|---|
| F-01 | 闭合 | P12 在 `statSync` 同时失败时注入 `ENOTEMPTY/EEXIST/EACCES/EPERM/ENOTDIR`，五种均 `sameError=true`。P16 真实普通文件作父路径，错误仍为 `ENOTDIR`、`syscall=mkdir`。P19 测操作前无目录、显式 EEXIST，原错误上抛。P20 测预存真实目录，正常递归 mkdir 和注入 EEXIST 均只记 noop，回退后目录仍在。锚点 `src/server/library/rename-undo.js:25–46`。 |
| F-02 | 闭合 | P15 用真实 SQLite trigger 拒绝写库、回退移除目标时注入 EACCES，`UndoFailure.cause` 与注入对象相同。`renamer.js:305–309` 直接传播回退异常。`tests/integration/library/renamer-rollback-unique.test.js:123,187` 通过双故障上抛断言，:40、:62 仍覆盖普通回退后失败返回。 |
| F-03 | 闭合 | P14/P18 成功改名，真实 SQLite 的文件路径和目录记录切到新目录，未登记的多层内容、孤立 `.rot` 原处字节完整。P22 在本次创建的目标写入文件后执行回退，实抛 `UndoFailure/ENOTEMPTY`，文件原字节保留。`832-rmdir-source-target.test.mjs:8,33` 通过。 |
| F-04 | **未闭合** | 单项目及单账号批量在途探针合计 2 pass。两账号批量探针 1 fail，HTTP 200 `checked=2, restored=1`，被明确归档的首账号仍是 `identity=archived, health=active`，见下文。 |
| F-05 | **未闭合** | r15 点名的 `isTargetSource`、`conflicts: []`、无读者 `newName`、`reviewPublish`、事后父目录 Set 重复追加均已清除。当前新增正向 `rmdir-target` 只有测试构造。945 用于复原健康状态的分支被唯一两处调用提前过滤，见下文。 |
| F-06 | 闭合 | `tests/unit/b12/832-name-order-duplicate-target.test.mjs:20,95` 和 `832-name-order-atomic.test.mjs:95` 确认同批两个画师争用操作前不存在的目标。独立 P01、P21 均通过，后者捕获包文件的正向及反向真实 rename，`packageMoved=true`、`packageRestored=true`、`renameCalls=6`。两根、库和待办一起复原。移除目标占用守卫后，新增仓内用例实测失败。 |

## 832 矩阵 27 格

以 `m2-832-matrix.md` §1 的次序核对。仓内列使用实际触发该场景的用例。`Pxx` 对应独立 `832-r17-audit.test.mjs`。六条复核中的结构阻断单列。

| 格 | 场景 | 仓内定向用例 | 独立复跑与实际终态 |
|---:|---|---|---|
| 1 | 目标不存在 | 832-name-order-renames-folder、832-auto-rename | P02/P03/P09 绿。成功切新路径，后项失败时按旧路径恢复。 |
| 2 | 目标已占用 | 832-name-order-atomic、832-scenario-matrix:7 | P01/P17 绿。占位文件逐字保留。 |
| 3 | 目标批内重名 | 832-name-order-duplicate-target、832-name-order-atomic:95 | P01/P21 绿。开始时目标不存在，抢占后拒绝下一项，库、图库、包根和队列复原。 |
| 4 | 目标预存且不属本次 | 832-preexisting-package-target-root、832-merge-preexisting-package-target | P06/P20 绿。预存目标与空子目录保留。 |
| 5 | 源目录正常 | 832-auto-rename、832-name-order-renames-folder | P02/P09 绿。库路径及文件字节随正向变更，失败后复原。 |
| 6 | 源目录缺失 | 832-missing-source、832-review-file-path、832-production-retry-consistency | P02/P08 绿。缺源拒绝，首项库盘回到快照。 |
| 7 | 源目录为空 | 832-empty-first-directory-rollback | P03 两个子例绿。空根正常改名，后项拒绝能回退目录。 |
| 8 | 源仅有空子目录 | renamer-subdir:29、renamer-rollback-unique:62 | P03 第二子例绿。后项失败后，原空子目录与空目录树复原。 |
| 9 | 源含多层结构 | 832-rmdir-source-target:8、832-nested-package-target-cleanup | P14/P04 绿。图库一层迁移，未登记深层留原处，包根多层恢复。 |
| 10 | 普通文件 | 832-name-order-renames-folder、832-review-file-path | P02/P09 绿。记录及文件名更新，失败按原路径复原。 |
| 11 | 非法字符映射后同本地名 | 832-middle-same-local-name-rollback | P05 绿。中间项不进入回退清单，前项恢复。 |
| 12 | 文件同名去重 | renamer-core:190、renamer-subdir:55,112 | P09 绿。同名图片分开保全，失败恢复原文件名和字节。 |
| 13 | `.rot` 边车 | renamer-core:9,110、832-rmdir-source-target:33 | P09/P18 绿。配对边车同移同退，孤立边车保持原样。 |
| 14 | 包根未配置 | 832-empty-package-root-ignores-cwd | P07 绿。当前目录同名目录与守卫文件不受影响。 |
| 15 | 包根不可访问 | 519-package-rename-link:49,51（包根离线） | P10 绿。批量请求收到 `package_root_unavailable`，无图库写入和登记。 |
| 16 | 包根平层 | 832-package-root-rollback、519-package-rename-link:30 | P06/P21 绿。自建目录撤销、预存目录保留。 |
| 17 | 包根多层 | 832-nested-package-target-cleanup | P04 绿。多层与空叶均恢复，目标树无残留。 |
| 18 | 包根预存同名 | 832-preexisting-package-target-root、832-scenario-matrix:25 | P06、519 占用项绿。独占改名拒绝，合并失败保留既有目录。 |
| 19 | 包根 `.mpkg` 与 `.bin` | 832-nested-package-target-cleanup、519-package-rename-link:30 | P04/P21 绿。两种类型原路径和字节复原。 |
| 20 | 生产默认调度 | 832-production-retry-consistency | P08 绿。恢复缺源，等待 160 ms 后库盘一致，pending 为空。 |
| 21 | 注入 no-op 调度 | 832-missing-source | P01/P02 捕获调度调用数为 0，库盘复原。 |
| 22 | 失败后重试窗口 | 832-production-retry-consistency、renamer-core:150,175 | P08 绿。批路径无重试，单画师 591 仍有界重试。 |
| 23 | 预检中断 | 832-scenario-matrix:7、832-name-order-atomic | P17 绿。首项目标占用时 `rename/mkdir/rmdir=0/0/0`。 |
| 24 | 首个搬完再拒绝 | 832-name-order-atomic、832-missing-source | P01/P02/P21 绿。此前完成项按日志退回。 |
| 25 | 第二个搬盘前 | 832-missing-source、832-middle-same-local-name-rollback | P02/P05 绿。缺源项无半成品，前面已完成项回退。 |
| 26 | 删旧目录中断 | renamer-rollback-unique:90 | P11 绿。正向清理抛错后旧目录、文件和记录复原。P22 保证回退目标非空仍抛。 |
| 27 | 写库中断 | renamer-rollback-unique:40,62,123 | P11 触发真实 SQLite UPDATE 拒绝，磁盘和库恢复。P15 双故障如实上抛。 |

独立矩阵探针 `node --test --test-concurrency=1 --test-reporter=tap ../832-r17-audit.test.mjs` 共 50 pass / 0 fail。仓内四条 seq 及直接消费方 83 pass / 0 fail。证据见 `832-probes.tap` 和 `focused.tap`。

## 门禁

| 门禁 | 命令 | 实际输出 |
|---|---|---|
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | 复跑 exit 0，2,235 项，2,234 pass / 0 fail / 1 skip（386.71 s）。首跑为 2,230 pass / 4 fail / 1 skip，四项均因隔离快照漏带三件 B05/B10 数据文件。补齐后，四份受影响的用例文件单跑 8 pass / 0 fail。复跑覆盖现行工程。B06 历史交付中的独立占用守卫另跑 1 pass / 0 fail，B03 的 m01 历史快照用例未计入现行门禁。见 `full-retry.log`、`recovered-fixtures.tap`、`b06-occupancy.tap`。 |
| 构建 | `node node_modules/vite/bin/vite.js build` | exit 0，743 modules transformed，`built in 17.40s`。 |
| 代码体积 | `Get-ChildItem src,tests -Recurse -File` 按派单 12 后缀及 `Length -gt 20000` 筛选 | `SCANNED=1255 CODE_COUNT=0 MAX=19912`。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B12 规则表 | `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，148 已实现 / 3 待依赖 / 11 未实现。 |
| 读者 | `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1761`。语义分支另见 F-05。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,884,907,945 --out ../contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572 zip_compared=true`。 |

## 重犯注入证据

在隔离 `variant` 中逐次只替换一个行为锚点，复跑定向用例，随即恢复候选字节。运行 `python -B ../mutations.py` 的记录见 `mutations.log` 与各 TAP。全部注入均命中业务断言，`PATCH_SOURCE_RESTORED=8/8`。

| 规则 / 单点回退 | 实际红态 |
|---|---|
| 832 · mkdir 预存。始终把目录按本次新建计。 | P06 与仓内合并预存目标用例各 1 fail。回退移除了预存包目录。 |
| 832 · rmdir 源非空。把 `not-empty` 恢复为正向失败。 | P14/P18 及对应仓内用例各 2 fail。未登记深层或孤立 `.rot` 重新阻断改名。 |
| 832 · 回退目标非空。令逆向 rmdir 吞掉 `ENOTEMPTY`。 | `832-rmdir-outcome` 1 fail，`Missing expected exception`。 |
| 832 · 同本地名。移除 `renamed:false` 跳过。 | P05 与仓内同本地名用例各 1 fail，回退读取缺失日志。 |
| 832 · 多层。只记录最后一级包目标目录。 | P04 与仓内多层包目录用例各 1 fail，遗留递归创建的祖先目录。 |
| 832 · 空目录。跳过无 move 的回退日志。 | P03 的空子目录回退子例与仓内空根用例失败，目录未复原。 |
| 832 · 生产调度。批路径改用会登记后台重试的入口。 | P08 与仓内生产调度用例各 1 fail，缺源恢复后旧批次重新搬盘。 |
| 832 · 批内重名。取消共享目标占用保护。 | P01 失败，仓内新增 `832-name-order-duplicate-target.test.mjs:20` 的断言失败，明确要求第二次改名拒绝。 |
| 884 · IDAT 和导入等待。分别降为仅读元数据、禁止等待期缓存命中。 | 两次各 1 fail。损坏封面未重建，导入等待时缓存 200 丢失。 |
| 907 · 跨进程 force。持久化时固定写 0。 | 后进程读 `force=0`，`tasks=1`，exit 1。正常分支两进程均 exit 0。 |
| 945 · 两入口并存。恢复模板互斥。 | `945-review-pending-disabled` 1 fail。待归档且已停用对象漏一个入口。 |
| 945 · 缺健康事实。允许 `health=undefined` 进入复查。 | 独立渲染探针 1 fail，额外出现复查入口。 |
| 945 · 已确认守卫。分别移除单账号、批量入口的确认归档过滤。 | 两次各 1 fail。既有确认对象被复查。 |
| 945 · 在途窗口。去掉探测结果交付前的 `isVoided`。 | 仓内单账号和单对象批量两条都红，2 fail。多账号的基线失败另见 F-04。 |

## 结构与越界

**F-04 · 945 · 跨层契约断裂，批量复查中途确认归档后遗留健康状态。** `src/server/account-health/probe-runner.js:105–127` 逐账号取响应并立刻写健康结果。`src/server/identity/binding.js:243–245` 确认归档会写身份和事件。两个已人工停用的真实 SQLite 账号进入批量复查，首个平台响应成功，第二个 localhost 平台响应被暂停。此时确认首账号归档，然后放行第二个响应。批量回调 `src/server/account-health/routes.js:96–99` 过滤刚确认归档的 decision，首账号在批处理完成后仍为 `archived + active`。面板投影 `src/server/artist-panel/query.js:47–49` 同时读确认事件和健康记录。复现命令从隔离候选执行 `node --test --test-concurrency=1 --test-reporter=tap ../945-inflight-multiple-r17.test.mjs`，重复执行同样失败。输出如下。

```text
{"phase":"second-awaiting-platform","first":"active","second":"disabled"}
{"surface":"bulk","observed":{"status":200,"result":{"checked":2,"restored":1}},"state":"archived","health":"active","confirmed":1,"restored":0}
expected: 'disabled'
actual: 'active'
# fail 1
```

单账号和只含一个账号的批量探针用 `node --test --test-concurrency=1 ../945-inflight-r17.test.mjs` 复跑均为 `checked=1, restored=0`、身份 `archived`、健康 `disabled`、零 `archive_restored`。这个顺序已修好。前后端确认事实仍来自同一 `archive_confirmed` 事件，经 `main.js:89–90`、`artist-panel/query.js:15,47` 和 `SourceManagerModal.vue:135–136` 消费。

**F-05 · 832/945 · 仅测试调用的操作与不可达的健康纠偏。**

- 832 的 `src/server/library/rename-undo.js:49–60,98` 提供正向 `rmdir-target` 和对应逆操作。执行 `rg -n -w 'rmdir-target|applyOperation' src tests` 可追到正向仅由 `tests/unit/b12/832-rmdir-outcome.test.mjs:24,103` 构造。生产的 `renamer.js:67–77,276–295` 只提交 `mkdir/move/rmdir-source`，自建非空目标由 `rename-undo.js:92–97` 的 `mkdir` 逆操作拒绝。P22 的真实目录验证该生产逆动作抛 `UndoFailure/ENOTEMPTY`。
- 945 的 `src/server/account-health/routes.js:41–64` 中，`confirmedDuringReview` 只能由 `archiveConfirmedSince` 为真填入。唯一两个调用点 :78–81 和 :96–99 在同一同步调用链先排除了同一账号与同一事件快照的这类 decision。查询 SQLite 的确认回调 `src/server/main.js:89–90` 没有写副作用，过滤与入参消费之间没有等待。该 Set 无法填入，:59–62 的健康纠偏没有运行路径。F-04 探针中首账号的 decision 恰好被 :96–98 排除。

调用链复跑使用 `node --test --test-concurrency=1 --experimental-test-coverage`，覆盖 832、945 与改名直接调用方，省去手造 `rmdir-target` 的执行器单测。59 pass / 0 fail。`callpath-coverage.tap` 中正向 `rename-undo.js:50–61` 和健康纠偏 `account-health/routes.js:60–62` 均未进入，与静态调用链一致。

**kind 核对。** 旧 `inverseOf/undoKindOf` 与 `entry.kind === 'rmdir'` 零命中。`applyOperation` 产出 `mkdir/rmdir-source/rmdir-target/move/noop`，合并另插入矩阵定义的 `barrier`。逆向依次为删除目标、重建源、重建目标、逆搬、跳过、跳过，当前生产会产出的 kind 均有逆处理。正向 `rmdir-target` 的真实调用缺口见 F-05。

**依赖、职责与状态。** 名称优先级设置由 HTTP 组合到改名领域，改名规划分别进入 `rename-plan.js` 和 `package-link.js`，两条规划只产操作描述，`rename-undo.js` 只执行接收的操作并用同一日志逆放。884 的封面读取与修复由 `cover/generator.js` 负责，人工重下经图库路由交给下载域，待办意图落同一 SQLite 行。复查只经组合根读取身份归档事件，具体验证、健康响应与身份写入由各自入口承担。范围内未见新增继承或深引用对方私有字段。既存 `UndoFailure extends Error` 在 HEAD 可核。唯一新复查节流状态 `archivedCheckState` 登记为 `@state-holder archived-review`，读写都在 `account-health/routes.js:88,91`，快照共 20 处。

**范围核对。** r15 至当前候选共 13 个源码或用例文件有差异，集中在 832 与 945 的实现、装配和用例。2026-11-28 固定的 11 个基线文件 SHA-256 全部相同，见 `unchanged-baseline.log`。切换、构建与注入均在临时目录运行，工作区只写本报告。1,465 个初始清单项与当前工作区一致，补入的 7 个验证输入也逐件匹配。B12 的 `fill.json`、`rule-table.md`、`debt.md` 和 `rulings.md` 哈希前后相同，见 `provenance.log`。

## WARNING

- W-01 矩阵 §3 有部分跳转指向相邻夹具。第 8、12、13、15、26、27 格依实际仓内场景与独立探针核实。另有 `832-auto-rename-keeps-original-directory.test.mjs:20` 的标题与实际新路径断言不同。
- W-02 `git diff --check` 报 `rename-undo.js:107` 末尾多空行。矩阵旧行号和旧 kind 名按本报告定位。
- W-03 Vite 提醒既有 chunk 体积。构建 exit 0。

- W-04 串行复跑有一项 B1 监听故障夹具自跳过，TAP 标注候选端口已被外部占用。

M2_R17_SECOND_END: closed=2/4 fail=2 warn=4
