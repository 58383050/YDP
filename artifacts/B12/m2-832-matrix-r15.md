# B12 M2 832 矩阵整改 r15（mkdir 侧 noop 同规则）

## 1. 一审引用与根因

- 来源：`artifacts/B12/review/m2-matrix-r14-first.md` 末行 `M2_R14_FIRST_END: closed=2/3 fail=1`；F-02／F-03 已闭合，F-01 仅剩 mkdir 侧。
- 根因：`recursive mkdir` 对已存在目录可静默成功；旧实现即使在 `EEXIST` 分支吞错，也无条件写 `{kind:'mkdir'}` 日志。回滚 `undoOperations` 把该日志翻成 `rmdirSync`，删除预存空目录。合并路径 `exclusive:false` 允许并入既有包目标，且 `link.targetDirs` 未统一判定存在性。
- 改法：在 `applyOperation` 的 mkdir 入口判断操作前是否已为目录，命中则记 `{kind:'noop'}`；`EEXIST` 且目标为目录同样记 `noop`；只有真正创建成功才记 `{kind:'mkdir'}`。调用方不再各自 `existsSync` 兜底。

## 2. 改动：行

- `src/server/library/rename-undo.js:26`—`:58`：`mkdirOutcome`／`isDirectoryAt` 与 `applyOperation` mkdir 分支统一 noop 口径；`noop` 逆操作仍跳过。
- `src/server/library/renamer.js:90`—`:92`：改名路径的 `link.targetDirs` 全量交由 `applyOperation` 判定。
- `src/server/library/renamer.js:300`—`:303`：合并路径的 `groupsToCreate` 与 `link.targetDirs` 全量交由 `applyOperation` 判定，删除调用方重复存在性判断。
- `tests/unit/b12/832-rmdir-outcome.test.mjs:31`—`:61`：新增 mkdir `EEXIST`→noop 与新建目录仍记 mkdir 的单点反例。
- `tests/unit/b12/832-merge-preexisting-package-target.test.mjs:7`—`:35`：新增合并路径包根预存空目标目录的端到端反例。

`git diff --stat`（本轮有跟踪文件改动）：

```text
 src/server/library/rename-undo.js | 106 +++++++++++----
 src/server/library/renamer.js     | 267 ++++++++++++++++++++++----------------
 2 files changed, 236 insertions(+), 137 deletions(-)
```

新增未跟踪交付：`tests/unit/b12/832-rmdir-outcome.test.mjs`、`tests/unit/b12/832-merge-preexisting-package-target.test.mjs`。

## 3. 红／绿态

- 新反例 `832 合并路径：包根预存空目标目录在回滚后仍存在`：改码前 `# fail 1`；改码后 `# pass 1 / fail 0`。
- `832 正向 mkdir 遇 EEXIST 目录时记 noop，回滚不删除预存目录`：绿态日志为 `[{from:'',to:'/preexisting',kind:'noop'}]`，回滚不调用 `rmdirSync`。
- `832 正向 mkdir 新建目录时记 mkdir，回滚删除本次目录`：绿态日志为 `[{from:'/created',to:'',kind:'mkdir'}]`，回滚仅删 `/created`。
- 832 全部用例：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `1..20 / # pass 20 / # fail 0`。

## 4. rmdir 侧不回退的反证

- `832 正向 rmdir 遇 ENOTEMPTY 时抛出且不记 noop`：`applyOperation` 原样抛 `ENOTEMPTY`，`operations=[]`。
- `832 回滚 rmdir 遇 ENOTEMPTY 时抛 UndoFailure，不伪报成功`：`UndoFailure.cause.code === 'ENOTEMPTY'`。
- r14 实测四种错误码行为保持：`ENOTEMPTY/EEXIST/EACCES/EPERM` 正向原样抛，回滚包成 `UndoFailure`；`ENOENT/ENOTDIR` 仍是唯一 noop 折叠。`rmdirOutcome` 代码与两条反例均未改。

## 5. 技术出口表

| 出口 | 命令 | 实际输出 | 结果 |
|---|---|---|---|
| 832 全量 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` | `1..20 / # pass 20 / # fail 0`（`D:/tmp/b12-r15-832.tap`） | PASS |
| B12 范围 | `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `1..73 / # pass 73 / # fail 0`（`D:/tmp/b12-r15-b12.tap`） | PASS |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r15-full.tap` | 首跑 2317 项中 1 条 945 批量归档网络夹具抖动；单跑 `945-archive-confirmed-bulk.test.mjs` 与 3 条 945 定向均 3/3 PASS；复核 `D:/tmp/b12-r15-full-retry.tap` → `1..2317 / # pass 2316 / # fail 0 / # skipped 1` | PASS |
| 构建 | `npm.cmd run build` | `BUILD_EXIT=0` / `✓ built in 16.99s` | PASS |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 后缀且 `Length -gt 20000` | `SCANNED=1290 CODE_COUNT=0` | PASS |
| 四校验器 | `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1761` | PASS |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r15-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` | PASS |

## 6. 最高要求表态

1. **功能完整**：新反例红→绿，832 20/20、B12 73/73、全量 2316/0，逐条证据见上。
2. **模块化**：依赖仍单向，`rename-undo.js` 只吃注入 `fsOps`；无新增 `extends`、无新增全局可变状态，`state=20`；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：mkdir 与 rmdir 的结果判定均收敛在 `applyOperation` 一处，调用方不另写兼容层。
4. **禁止给不存在的东西加判定**：预存目录记 `noop`、真创建目录才记 `mkdir`，没有为不存在的创建生成撤销项。
5. **必须留下良好的修改空间**：同一“预存目录不得删”事实只由操作日志单点表达，后续改目录语义不需同步多份 `existsSync`。

seq=1/1 gate=PASS
