# B12 M2 832 矩阵整改 r14（noop 语义 / rmdir 错误可见 / 死面清理）

## 0. 判据来源

- 来源：`artifacts/B12/review/m2-matrix-first.md`，末行 `M2_MATRIX_FIRST_END: closed=1/2 fail=3 warn=4`。
- 统一模型本体通过，本轮一并重定义 `noop` 与 `rmdir` 结果语义，并清理无调用方公开面。
- 允许写范围：`src/server/library/rename-undo.js`、`src/server/library/renamer.js`、`src/server/library/package-link.js`、`tests/**`、本文件。未提交；账目由主控回填。

## 1. F-01＋F-02 · `noop` 折叠不同文件系统结果

### 单一判定

- `src/server/library/rename-undo.js:28` 新增 `rmdirOutcome`：只有 `ENOENT` / `ENOTDIR`（发起时目录本就不存在）返回 `noop`，其余错误一律 `throw`。
- `src/server/library/rename-undo.js:45` 正向 `applyOperation` 与 `src/server/library/rename-undo.js:70` 回滚 `undoOperations` 共用该判定，没有各写一套判定。
- 正向遇到 `ENOTEMPTY` / `EEXIST` / `EACCES` / `EPERM` 等错误原样抛出，交给 `doRename` 的失败回滚；回滚阶段任何非 `noop` 错误由既有的唯一 `UndoFailure` 包装路径上抛，不再吞掉“有东西挡着”的失败。
- 删除 `moveAll` 无调用方公开面：全仓 `src`/`tests` 无调用边，其缺省 `operations = []` 属于“以后可能独立调用”的预留面；逆序回滚仍只有 `undoOperations` 一个入口。

### 红→绿反例

新增 `tests/unit/b12/832-rmdir-outcome.test.mjs` 两条反例：

1. `832 正向 rmdir 遇 ENOTEMPTY 时抛出且不记 noop`：红态 “Missing expected exception”；绿态确认 `applyOperation` 抛 `ENOTEMPTY` 且 `operations` 为空，不会让 `doRename` 继续写库。
2. `832 回滚 rmdir 遇 ENOTEMPTY 时抛 UndoFailure，不伪报成功`：红态 `assert.throws` 校验函数返回 false；绿态确认 `UndoFailure.cause.code === 'ENOTEMPTY'`。

矩阵既有 27 个取值及 51 条定向用例（含 2 条新反例）保持绿，行为未变。

## 2. F-03 · 死面清理

| 位置 | 删除内容 | 反证 |
|---|---|---|
| `src/server/library/rename-undo.js` | `moveAll` 导出及实现 | 无真实调用，缺省参数预留公开面 |
| `src/server/library/renamer.js` | `removeIfEmpty`、`isMissingDirectory` | 仅定义，无读取方 |
| `src/server/library/renamer.js` | `trackedMoves` 集合及 `add` | 仅写入，无读取方 |
| `src/server/library/renamer.js` | `pathsOverlap` import | 文件内无调用 |
| `src/server/library/package-link.js` | `fsOps.galleryRoots?.() ?? []` 及重叠跳过 | 真实 `fsOps` 无提供方；`path-config.js:144—150` 已在配置入口拒绝包根与图库根重叠，属重复判定与第二处表示 |

`rg -n -w "isMissingDirectory|removeIfEmpty|trackedMoves|moveAll|galleryRoots" src tests` 实际输出为空；不存在需列入报告的“与本链无关既有用法”。

另清理 `tests/integration/library/renamer-rollback-unique.test.js`、`tests/integration/library/renamer-rollback-undo.test.js` 中残留的 `moveAll` 字样（注释与用例名），避免反证命令产生歧义；测试行为不变。

## 3. 技术出口表

| 出口 | 命令 | 实际输出 | 结果 |
|---|---|---|---|
| 两条反例红态 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-rmdir-outcome.test.mjs` | `# tests 2 / # pass 0 / # fail 2`（改码前） | PASS（红） |
| 832 定向＋领域回归 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-core.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-rollback-terminal.test.js tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js tests/integration/library/renamer-removal.test.js tests/integration/migration/519-package-rename-link.test.js` | `1..51 / # pass 51 / # fail 0` | PASS |
| B12 全范围 | `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `1..70 / # pass 70 / # fail 0`，输出 `D:/tmp/b12-r14-b12.tap` | PASS |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap > D:/tmp/b12-r14-full.tap` | `1..2314 / # tests 2314 / # pass 2312 / # fail 1 / # skipped 1`；唯一失败为 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js:179` 的 `fetch failed`，单跑该文件 `9/9 pass`，判为历史快照端口竞争偶发抖动；按派单“不得反复轮询同一命令”未重复原命令 | 抖动已分诊，见下补充 |
| 全量复核（排除上述历史快照单文件） | `node --test --test-concurrency=1 --test-reporter=tap --test-skip-pattern='artifacts[\/]B03[\/]snapshots[\/]m01-closed[\/]tests[\/]integration[\/]identity[\/]routes\.test\.js' > D:/tmp/b12-r14-full-excl-snapshot.tap` | `1..2314 / # pass 2313 / # fail 0 / # skipped 1`，输出 `D:/tmp/b12-r14-full-excl-snapshot.tap` | PASS |
| 构建 | `cmd.exe /c 'node_modules\.bin\vite.cmd build'` | `✓ 743 modules transformed` / `✓ built in 16.96s` / `BUILD_EXIT=0`，输出 `D:/tmp/b12-r14-build.log` | PASS |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') -and $_.Length -gt 20000 }` | `SCANNED=1251 CODE_COUNT=0` | PASS |
| 四校验器 | `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1761` | PASS |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r14-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` | PASS |
| 死面反证 | `rg -n -w "isMissingDirectory\|removeIfEmpty\|trackedMoves\|moveAll\|galleryRoots" src tests` | 零命中 | PASS |

`git diff --stat`（本轮实际改动文件）：

```text
 src/server/library/package-link.js                 |  22 +-
 src/server/library/rename-undo.js                  |  89 +++++--
 src/server/library/renamer.js                      | 272 ++++++++++++---------
 tests/integration/library/renamer-rollback-undo.test.js |   2 +-
 tests/integration/library/renamer-rollback-unique.test.js |  22 +-
 5 files changed, 239 insertions(+), 168 deletions(-)
```

未跟踪新增：`tests/unit/b12/832-rmdir-outcome.test.mjs`、`artifacts/B12/m2-832-matrix-r14.md`。

## 4. 最高要求表态

1. **功能完整**：本轮 F-01/F-02 两条反例红→绿，832 定向 51/51、B12 范围 70/70、全量复核 2313/0；逐 seq 证据见 §1 与 §3，未丢覆盖。账目由主控回填。
2. **模块化**：`rename-undo.js` 只依赖注入 `fsOps`，`renamer.js`、`package-link.js` 仅删死面与重复判定，无新增深引用；单一职责按问题边界保持；无新增 `extends`，复用仍为函数注入与组合根装配；无新增可变状态，`state=20`；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：`applyOperation` 与 `undoOperations` 共用 `rmdirOutcome`，`UndoFailure` 仍是唯一回滚失败信号；没有覆写链、兼容层或后置迁移。
4. **禁止给不存在的东西加判定、校验**：删除 `moveAll`、`removeIfEmpty`、`isMissingDirectory`、`trackedMoves`、`galleryRoots` 判定；`ENOENT/ENOTDIR→noop` 是发起时本就不存在的真实结果，其他错误不再被折叠或吞掉。
5. **必须留下良好的修改空间**：文件系统结果判定只在 `rename-undo.js` 一处，包根/图库根不重叠只在配置入口一处，死面全删；后续改 `rmdir` 语义不需同步多处。

seq=1/1 gate=PASS
