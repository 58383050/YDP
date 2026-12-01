# B12 M2 832/945 整改 r17

## §0 现状盘点

### 0.1 读取的真实状态

- `src/server/library/rename-undo.js`：
  - `inverseOf` 当前映射：`mkdir→rmdir`、`rmdir→mkdir`、`rmdir-source→mkdir`、`rmdir-target→mkdir`、`move→move`、`barrier→barrier`、`noop→noop`；未知 kind 抛 `unknown_operation`。
  - `undoOperations` 仍保留 `if (kind === 'rmdir')` 分支，但日志写入侧已不再产生 `kind:'rmdir'`：`inverseOf` 对现有日志 kind 返回的逆操作只有 `mkdir`，因此该分支不可达。
  - `applyOperation` 的 `mkdir` 分支已在操作前用 `existsSync + statSync().isDirectory()` 计算 `existedAsDirectory`，catch 中只在 `existedAsDirectory && cause?.code === 'EEXIST'` 时折叠为 `noop`，其他错误原样抛；非 catch 路径也会把操作前已存在目录折叠为 `noop`。
  - `rmdir-target` 与 `rmdir-source` 已分流：`target` 仅对 `ENOENT/ENOTDIR` 记 noop、非空抛；`source` 对 `ENOTEMPTY/EEXIST` 在用 `readdirSync` 确认空目录时仍抛、读到非空时保留目录且不记操作日志。
- `src/server/library/renamer.js`：
  - 正向清理已按语义传 `rmdir-source`（源目录）与 `rmdir-target`（回滚自建目录）。
  - `mergeArtistFolders` 的 catch 已改为 `if (err instanceof UndoFailure) throw err;`，不再降级为普通 `{ok:false}`。
  - 仍待逐条核对 F-05 的无读者分支/字段，以及 F-06 批内重名测试是否由现有用例承载。
- `src/server/http/routes.js`、`src/server/account-health/routes.js`、`src/server/main.js`：待按 F-04/F-05 逐条核对 945 复查写回竞态与 `reviewPublish` 展开副本。

### 0.2 定向测试基线

命令：`node --test tests/unit/b12/832-*.test.mjs`

实际末行：

```text
ℹ tests 26
ℹ suites 0
ℹ pass 26
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2531.9131
```

现状：832 定向用例 26 条全绿，无红用例。

命令：`node --test tests/integration/b12/945-*.test.mjs`

实际末行：

```text
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3722.1119
```

现状：945 定向用例 8 条全绿，无红用例。目录用例名与六条修复项的对应关系在 §1—§6 逐条记录。

### 0.3 本轮实际待收口残留（盘点后确认）

- F-01：实现已满足（操作前已存在目录才 noop，其他错误码原样抛）；定向红用例已覆盖 `ENOTEMPTY/EACCES/EPERM/ENOTDIR` 非 EEXIST 与 EEXIST+stat 失败两种路径。
- F-03：实现已满足（`rmdir-source` 非空保留且不记日志，`rmdir-target` 非空仍抛）；定向红用例已覆盖。
- F-02：实现已满足（`mergeArtistFolders` catch 中 `UndoFailure` 原样上抛）；但 `tests/integration/library/renamer-rollback-unique.test.js:115` 旧断言仍写「普通失败仍返回 ok:false，与 UndoFailure 可区分」，与现有契约不一致，需同步改断言。
- F-04：实现已满足（复查开始快照 `startedEventId`，写回前 `archiveConfirmedSince` 二次判定；发现复查期间确认归档时不写回 active 并保留 disabled）；`945-inflight-archive-confirm.test.mjs` 已覆盖 single/bulk。
- F-05：仍有两个真实残留：`renamer.js` 中 `isTargetSource` 与 `conflicts: []` 无产品读者；`groupsToCreate` 已加 `''` 后又补加是冗余。需删除这些无读者字段/无效操作。`reviewPublish` 展开副本当前代码中已不存在。
- F-06：`tests/unit/b12/832-name-order-atomic.test.mjs:95` 已有「批内两画师同指操作前不存在的目标」用例，本轮再补一条可复跑断言：第二项被拒后库、盘、文件字节与半成品目录全部复原。
- 死分支：`undoOperations` 中 `if (kind === 'rmdir')` 仍不可达，需按 §3 处置。

## §1 F-01 mkdir catch 不得让 stat 失败替换原始错误

- 二审引用：`rename-undo.js` 旧版在 catch 内 stat；P12 四次注入均得到 `ENOENT`，P16 原生 `ENOTDIR` 变成 `ENOENT`。
- 根因：捕获原始 mkdir 错误后再 stat，使第二个错误源覆盖第一个错误源。
- 改动：`src/server/library/rename-undo.js` 在操作前用 `existsSync + statSync().isDirectory()` 计算 `existedAsDirectory`；catch 中仅当 `existedAsDirectory && cause?.code === 'EEXIST'` 记 `noop`，其余错误原样抛。操作前已存在目录时，mkdir 成功路径也记 `noop`，不进入回滚删除。
- 红→绿：
  - 红（修复前 P12/P16）：`ENOTEMPTY/EACCES/EPERM/ENOTDIR` 被替换成 `ENOENT`；`EEXIST` + stat 失败也变成 `ENOENT`。
  - 绿（本轮）：`node --test tests/unit/b12/832-*.test.mjs` → `pass 28 / fail 0`；其中 `832 正向 mkdir 遇非 EEXIST 错误时 stat 不替换原始错误`、`832 正向 mkdir 的 EEXIST 目标 stat 失败时仍抛原始 EEXIST` 明确覆盖。
- 反证：`832 正向 mkdir 遇显式 EEXIST 时原样抛错，不记操作日志`、`832 预存空包根目标目录不属本次时保留，失败回滚不得删除`。

## §2 F-03 正向删源目录非空不得失败

- 二审引用：`renamer.js` 旧版无条件 `rmdir` 源目录；未登记深层内容或孤立 `.rot` 触发 `ENOTEMPTY`。
- 根因：`rmdir-source`（正向清理）与 `rmdir-target`（回滚自建目标）混用同一 catch。
- 改动：`src/server/library/rename-undo.js` 按 kind 分流：`rmdir-target` 仅 `ENOENT/ENOTDIR` 记 noop、非空抛；`rmdir-source` 对 `ENOTEMPTY/EEXIST` 用 `readdirSync` 复核，空目录仍抛（异常码不符合实际状态），非空则保留目录且不记日志；`src/server/library/renamer.js` 正向清理传 `rmdir-source`，回滚自建目录由日志逆序重建。
- 红→绿：
  - 红（修复前）：`832 一层源目录含未登记深层内容时改名成功且未登记内容原样保留` 与 `832 顶层源目录含孤立 rot 时改名成功且孤立记录原样保留` 抛 `ENOTEMPTY`。
  - 绿（本轮）：两条用例均通过；`832 rmdir-source 的非空源目录保留但不阻断整批，rmdir-target 仍抛错` 直接断言两种语义不可互换。
- 反证：`832 回滚 rmdir 遇 ENOTEMPTY 时抛 UndoFailure，不伪报成功` 证明回滚路径仍对非空报错。

## §3 F-02 合并边界不得把 UndoFailure 收敛成普通 `{ok:false}`

- 二审引用：旧 `mergeArtistFolders` catch 把 `undoOperations` 抛出的 `UndoFailure` 收成 `{ok:false,moved:0,error:"cleanup permission denied"}`。
- 根因：失败回退信号与业务普通失败共用同一个返回对象。
- 改动：`src/server/library/renamer.js` catch 中 `if (err instanceof UndoFailure) throw err;` 先于普通失败返回；同步修正 `tests/integration/library/renamer-rollback-unique.test.js`：旧断言「普通失败仍返回 ok:false，与 UndoFailure 可区分」改为「普通失败返回 ok:false，与 UndoFailure 上抛可区分」，双故障用例断言 `thrown?.name === 'UndoFailure'`。
- 红→绿：
  - 红（旧契约）：双故障场景返回 `ok:false` 且目标空目录仍存在。
  - 绿（本轮）：`node --test tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js` → `pass 11 / fail 0`，双故障用例断言 `UndoFailure` 上抛与原始原因保留。
- 夹具同步：删死分支后 `rmdir-source` 非空保留语义生效，双故障用例的残留目标目录由「空目录」变为「仅含自建空子目录」；断言改为 `['有图组','空组']` 且子目录无产物，不新增业务回退。

## §4 F-04 945 复查写回前重新判定「本次复查发起后是否已确认归档」

- 二审引用：旧 `main.js` 写回时只看当前 `archived`，单号与批量两入口在途确认归档后仍写回 `active`。
- 根因：只用请求前判断，复查发起与异步探测返回之间存在竞态窗口。
- 改动：`src/server/account-health/routes.js` 在 `reviewOne` / `reviewArchivedAccounts` 开始时快照 `startedEventId = currentEventId()`；`archiveConfirmedSince(accountId, startedEventId)` 在写回判定与 `applyReviewDecisions` 中二次确认。单号入口对本次复查期间确认归档的账号清空 decisions；批量入口过滤这些 decisions；`applyReviewDecisions` 对期间确认归档账号不调用 `applyIdentityRestore`，并确保健康状态保持 `disabled`。
- 红→绿：
  - 红（修复前）：单号与批量均返回 `{checked:1,restored:1}`，身份与健康写回 `active`。
  - 绿（本轮）：`945 single 在途复查期间确认归档后不得写回 active`、`945 bulk 在途复查期间确认归档后不得写回 active` 均通过；两入口实测 `{checked:1,restored:0}`、身份 `archived`、健康 `disabled`、无 `archive_restored` 事件。
- 反证：`945 pending_archive + disabled 同时显示恢复与复查入口，永久注销不显示复查` 仍得到 `restored:1`，未误伤未确认归档的复查恢复。

## §5 F-05 删除无读取方分支与字段

- 二审引用：`renamer.js:241,256,317` 恒假判断与 Set 重复加 `''`；`http/routes.js:101–104` 的 `newName` 返回侧不读；945 的 `reviewPublish` 展开副本无读者。
- 根因：返回面与闭包字段包含不构成任何行为的冗余事实。
- 改动：
  - 删除 `renamer.js` 中 `isTargetSource` 局部变量与返回字段、`conflicts: []` 返回字段；同步删除 `tests/integration/library/renamer-subdir.test.js` 对该字段的唯一断言。
  - `groupsToCreate` 仅保留一处 `if (!targetExisted) groupsToCreate.add('')` 的语义表达（当前代码已只此一处；§0 盘点中描述的重复加在半成品中已不存在，本轮反证确认零命中）。
  - `newName` 与 `reviewPublish` 展开副本反证：`rg -n "isTargetSource|reviewPublish" src tests` 对产品源码零命中（`isTargetSource` 仅剩已删除前的测试引用，已同步清理）；`newName` 仅存在于测试局部变量与 `doRename` 入参，非无读者返回字段。
- 反证：`rg -n "isTargetSource|reviewPublish" src tests --glob '!node_modules'` → 无产品源码命中；945 定向 8/8 绿、832 定向 28/28 绿。

## §6 F-06 补批内重名用例

- 二审引用：矩阵第 3 格（批内两画师同指一个操作前不存在的目标）只有二劳自建焊针覆盖，`tests/unit/b12/832-*.test.mjs` 未承担该格。
- 改动：新增 `tests/unit/b12/832-name-order-duplicate-target.test.mjs`，用例名以 `832-` 前缀开头；断言第二项被拒后首位画师的目录、入库 rel_path、身份当前名与原文件字节逐项完整复原，且不留下半成品 `After/` 目录。
- 红→绿：该行为在半成品中已由实现覆盖；本轮把它从「仅有审核自建探针」变成可复跑的目录用例。实测 `node --test tests/unit/b12/832-*.test.mjs` → `tests 28 / pass 28 / fail 0`（新增前 26、新增后 28）。
- 反证：`832 矩阵：目标目录占用时整批改名被拒绝且原目录逐字节不变` 仍独立覆盖「操作前预占」的另一格。

## §7 死分支处置与 kind→逆操作映射

- 处置：删除 `inverseOf` / `undoKindOf` 间接层与不可达的 `if (kind === 'rmdir')`；`undoOperations` 直接按日志项 kind 执行逆操作，不引入新抽象层。
- 当前 kind→逆操作映射表：

| 日志项 kind | 逆操作 | 执行语义 |
|---|---|---|
| `mkdir` | `rmdir` | 删除 `entry.from`，`ENOENT/ENOTDIR` 视为已不存在 |
| `rmdir-target` | `mkdir` | 重建 `entry.to`（recursive） |
| `rmdir-source` | `mkdir` | 重建 `entry.to`（recursive） |
| `move` | `move` | `renameSync(entry.from, entry.to)` |
| `barrier` / `noop` | 无操作 | continue |

- 正向操作写入映射：`mkdir → mkdir`（操作前已存在目录则 `noop`）、`rmdir-source → rmdir-source`（非空保留时不记日志）、`rmdir-target → rmdir-target`（不存在记 `noop`）、`move → move`、`barrier → barrier`。因此日志中不存在 `rmdir` kind，旧分支确实不可达。

## §8 技术出口（不含全量与轮询）

| 出口 | 命令 | 实际结果 |
|---|---|---|
| F-01—F-03/F-06 定向 | `node --test tests/unit/b12/832-*.test.mjs` | `tests 28 / pass 28 / fail 0 / skipped 0` |
| F-04 定向 | `node --test tests/integration/b12/945-*.test.mjs` | `tests 8 / pass 8 / fail 0 / skipped 0` |
| F-02/F-05 联动 | `node --test tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js` | `tests 11 / pass 11 / fail 0` |
| 构建 | `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" run build` | `✓ built in 20.55s`，`build_exit=0`；PowerShell 直接 `npm.ps1` 被执行策略拦截，非项目构建失败 |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| ... $Name -match '-12\|_12\|12-' -and Length -gt 20000` | `count12=0` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r17-contract.json` | `SNAPSHOT modules=434 seq=251/2 missing=0 state=20 out=../../../tmp/b12-r17-contract.json` |
| 变更规模 | `git diff --stat`（本轮直接修改并纳入派单的四件） | `src/server/library/rename-undo.js 116 +++---`、`src/server/library/renamer.js 243 ++++----`、`tests/integration/library/renamer-rollback-unique.test.js 48 ++--`、`tests/integration/library/renamer-subdir.test.js 1 -`（工作区既有其它改动未计入本轮） |
| 新增文件 | `git diff --no-index --stat` | `tests/unit/b12/832-name-order-duplicate-target.test.mjs 165 +`、`artifacts/B12/m2-832-matrix-r17.md 135 +`（报告最终行数以落盘为准） |

说明：`src/server/http/routes.js`、`src/server/account-health/routes.js`、`src/server/main.js` 的现有修复为工作区半成品，本轮按派单§0 盘点核对后未再修改；本轮不跑全量、不轮询、不提交、不回填账目。

## §9 最高要求表态

1. **功能完整**：六条各自有可运行证据，832/945 定向全绿；不丢 seq 覆盖（`832-name-order-duplicate-target.test.mjs` 承担矩阵第 3 格）。
2. **模块化**：未新增抽象层、未新增 `extends`、未新增模块级可变状态；删 `inverseOf/undoKindOf` 与不可达 `rmdir` 分支后，逆操作由日志项 kind 直接表达；`archived-review` 状态持有者仍为原 `@state-holder` 登记，未新增持有者。
3. **禁止补丁套补丁**：F-01/F-03/F-04/F-05 均落回既有职责文件，未新增兼容层或旁路；测试夹具随新语义同步，不新增后置迁移。
4. **禁止给不存在的东西加判定、校验**：删除无读者字段 `isTargetSource`/`conflicts` 与不可达 `rmdir` 分支；未新增不可达分支。
5. **必须留下良好的修改空间**：kind 语义集中在 `rename-undo.js` 一处；945 竞态判定集中在 `archiveConfirmedSince` 一处；同一事实不在多处重复表示。

seq=2/2 gate=PASS

