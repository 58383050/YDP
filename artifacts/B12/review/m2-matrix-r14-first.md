M2_R14_FIRST: FAIL

# B12 M2 832 矩阵整改 r14 一审增量（noop 语义 / rmdir / 死面）

## 0. 范围与独立取证

- 判据：派单开头「项目最高要求（五项原文照抄）」；审核红线按 `REVIEW.md` §1—§4（仅五类可 FAIL、证据三铁律、r2 起只核上轮 FAIL 根因与本轮 Diff 及直接消费方）。
- 候选：`HEAD 797ed3b` 加工作区未提交 diff；Node `v24.21.0`。
- 交付对象：`artifacts/B12/m2-832-matrix-r14.md`（末行 `seq=1/1 gate=PASS`）；上轮 `artifacts/B12/review/m2-matrix-first.md`（末行 `closed=1/2 fail=3 warn=4`）。
- 本席独立复跑：`D:/tmp/undo-leftover-probe.mjs`、`D:/tmp/undo-rmdir-nonempty-probe.mjs`、`D:/tmp/apply-rmdir-probe.mjs`。
- 本席新增取证：`D:/tmp/b12-r14-rmdir-codes-probe.mjs`、`D:/tmp/b12-r14-f02-e2e-probe.mjs`、`D:/tmp/b12-r14-f01-e2e-probe.mjs`、`D:/tmp/b12-r14-merge-pkg-preexist-probe.mjs`、`D:/tmp/b12-r14-merge-pkg-preexist-file-probe.mjs`。
- 运行日志：`%TEMP%\b12-r14-first-b12.tap`、`-full.tap`、`-build.log`、`-contract.json`。
- 只写本文件；未改源码、测试、账目或其他 artifacts；未提交。

## 1. 结论

| 项 | 判定 | 一句话证据 |
|---|---|---|
| F-01 | 未闭合 | rmdir 侧已按单一判定闭合；mkdir 侧仍把「发起时已存在」的目录记为本次创建，回滚删除预存包目标目录（同一 noop 规则未覆盖 mkdir） |
| F-02 | 已闭合 | 正向 rmdir 遇非空原样抛出；改名链返回 `ok:false` 且库记录不变 |
| F-03 | 已闭合 | 五个死面零命中；`prepare/finish/discard` 已删且无调用方；832 用例全绿 |

## 2. F-01 · rmdir 侧已闭合，mkdir 侧同根未闭合

### 2.1 已达成（rmdir）

- 单一判定：`src/server/library/rename-undo.js:28` 的 `rmdirOutcome` 只把 `ENOENT`/`ENOTDIR` 折叠为 `noop`；正向 `src/server/library/rename-undo.js:45`、回滚 `src/server/library/rename-undo.js:70` 共用，无第二份错误码表（`rg -n "ENOENT|ENOTDIR" src/server/library/rename-undo.js` 仅命中 `:28`）。
- 独立复跑：
  - `node D:/tmp/undo-leftover-probe.mjs` →
    ```text
    UNDO_OUTCOME=UndoFailure:undo_failed: ENOTEMPTY: directory not empty, rmdir '...\target'
    TARGET_EXISTS=true FOREIGN_EXISTS=true
    ```
  - `node D:/tmp/undo-rmdir-nonempty-probe.mjs` → `UNDO_RESULT=UndoFailure:undo_failed: injected_ENOTEMPTY`。
  - `node D:/tmp/b12-r14-rmdir-codes-probe.mjs` →
    ```text
    ENOTEMPTY FORWARD=ENOTEMPTY ROLLBACK=UndoFailure:ENOTEMPTY
    EEXIST FORWARD=EEXIST ROLLBACK=UndoFailure:EEXIST
    EACCES FORWARD=EACCES ROLLBACK=UndoFailure:EACCES
    EPERM FORWARD=EPERM ROLLBACK=UndoFailure:EPERM
    ENOENT_FORWARD_OPS=[{"from":"","to":"/old","kind":"noop"}]
    ENOENT_ROLLBACK=no-throw
    ```
- 端到端：`node D:/tmp/b12-r14-f01-e2e-probe.mjs`（事务失败 + 回滚删新目录遇残留）→
  ```text
  RESULT={"threw":"UndoFailure","message":"undo_failed: ENOTEMPTY: ...","causeCode":"ENOTEMPTY"}
  DB_REL=旧名 BEFORE=旧名
  ```
  回滚失败未被伪报成功。

### 2.2 未达成（mkdir 侧同一 noop 规则）

- 权威位置：`src/server/library/rename-undo.js:32`—`:38`。mkdir 遇 `EEXIST` 且目标是目录时吞掉错误，随后**无条件** `operations.push({ kind: 'mkdir' })`；回滚 `src/server/library/rename-undo.js:56`—`:59` 对 `kind='mkdir'` 的日志取逆 `rmdir` 并执行 `fsOps.rmdirSync(entry.from)`。
- 消费路径：`src/server/library/renamer.js:306`—`:307` 对 `link.targetDirs` 不判断目录是否已存在就调用 `applyOperation(..., { kind: 'mkdir' })`；合并允许并入既有包目标（`planPackageLink` 的 `exclusive:false`，`src/server/library/renamer.js:300`）。
- 复现 1（预存空目录被回滚删除）：`node D:/tmp/b12-r14-merge-pkg-preexist-probe.mjs`
  ```text
  RESULT={"ok":false,"moved":0,"error":"injected_transaction_failure"}
  PREEXISTING_PKG_TARGET_EXISTS=false
  PACKAGE_TREE=["旧名"]
  ```
  `packages/标准名` 由夹具预建、本次合并未创建；回滚后该目录消失。
- 复现 2（预存非空目录掩盖真实错误）：`node D:/tmp/b12-r14-merge-pkg-preexist-file-probe.mjs`
  ```text
  RESULT={"ok":false,"moved":0,"error":"ENOTEMPTY: directory not empty, rmdir '...\\packages\\标准名'"}
  PREEXISTING_FILE=true
  ```
  真实触发失败是 `injected_transaction_failure`，返回却变成对预存目录的 `ENOTEMPTY`。
- 与本轮改动的关联：旧实现 `link.prepare()` 只在 `!existsSync(dir)` 时 mkdir 并记入 `created`，`discard()` 只删 `created`（`git diff HEAD -- src/server/library/package-link.js` 中 `-const created` / `-dropIfEmpty(created)` 段）。r14 改为统一操作日志后丢掉 created 跟踪，属本次重写引入的回归。
- 违反：最高要求 1（832 矩阵「目标目录·预存但不属本次」义务；既有断言 `tests/unit/b12/832-preexisting-package-target-root.test.mjs:83`「预存空包根目标目录不是本次调用创建的，回滚不得删除」）；第 5 项（同类保护在 `src/server/library/renamer.js:304` 的 `groupsToCreate` 有 `existsSync`，`src/server/library/renamer.js:306` 的 `link.targetDirs` 没有）；`REVIEW.md` §1.5 真实可复现运行时缺陷（删除用户预存目录、掩盖真实失败）。
- 根因修法（供整改，不在本报告实现）：mkdir 也应有与 `rmdirOutcome` 对称的结果判定——发起时已存在的目录记 `noop`（不产生撤销），只有本次真正创建的才记 `mkdir`；调用方不再各自 `existsSync` 兜底。

## 3. F-02 · 已闭合

- 单点判定：`src/server/library/rename-undo.js:41`—`:47` 正向 rmdir 只有 `ENOENT`/`ENOTDIR` 记 `noop`，其余原样抛出。
- 独立复跑 `node D:/tmp/apply-rmdir-probe.mjs`：
  ```text
  APPLY_RESULT=Error:ENOTEMPTY: directory not empty, rmdir '...\old'
  OPS=[]
  TARGET_EXISTS=true
  ```
  `OPS=[]` 说明失败操作不入日志，`doRename` 不会继续写库。
- 端到端 `node D:/tmp/b12-r14-f02-e2e-probe.mjs`（真实改名链，搬移后向旧目录注入外来文件使删源目录遇非空）：
  ```text
  RESULT={"ok":false,"continueOnOldDir":true,"error":"ENOTEMPTY: ... rmdir '...\\library\\旧名'"}
  DB_REL=旧名 BEFORE=旧名
  OLD_EXISTS=true NEW_EXISTS=false
  OLD_FILES=["144510338 p0 旧名.jpg","foreign.tmp"]
  ```
  返回 `ok:false`、`repo.getFolder(artistId).rel_path` 未变、新目录已清掉、旧文件回位；`repo.transaction` 位于全部 rmdir 之后，未被执行。

## 4. F-03 · 已闭合

- 死面反证：`rg -n -w "isMissingDirectory|removeIfEmpty|trackedMoves|moveAll|galleryRoots" src tests` 零命中（exit 1）。
- `prepare/finish/discard`：`planPackageLink` 只返回 `moves/targetDirs/sourceDirs`；`rg -n "link\\.prepare|link\\.finish|link\\.discard" src tests` 零命中；其余 `.prepare(`/`.discard(` 命中均在 download/测试假库，与本链无关。
- 公开面：`rename-undo.js` 只导出 `UndoFailure`、`applyOperation`、`undoOperations`，三者均有真实消费方（`renamer.js:8`、`:90` 起、`:120`、`:185`、`:337`；`tests/unit/b12/832-rmdir-outcome.test.mjs:3`）。
- 用例：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` → `1..17 / # pass 17 / # fail 0`，exit 0。

## 5. 联动回归（均本席独立重跑）

| 出口 | 命令 | 实际输出 |
|---|---|---|
| 832 全部 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` | `1..17 / # pass 17 / # fail 0`，exit 0 |
| 832 定向＋领域回归 | `node --test ... tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-core.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-rollback-terminal.test.js tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js tests/integration/library/renamer-removal.test.js tests/integration/migration/519-package-rename-link.test.js` | `1..51 / # pass 51 / # fail 0`，exit 0 |
| B12 全范围 | `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `1..70 / # pass 70 / # fail 0`，exit 0（`%TEMP%\b12-r14-first-b12.tap`） |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `1..2314 / # tests 2314 / # pass 2313 / # fail 0 / # skipped 1`，`FULL_EXIT=0`，`duration_ms=350835`（`%TEMP%\b12-r14-first-full.tap`） |
| 构建 | `cmd.exe /c 'node_modules\.bin\vite.cmd build'` | `✓ 743 modules transformed` / `✓ built in 16.20s` / `BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 后缀后 `Length -gt 20000` | `SCANNED=1251 CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12`（148/3/11） / `PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832 --out %TEMP%\b12-r14-first-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

矩阵 27 值的用例名锚点逐项核对：`832-*.test.mjs` 的 `test(` 声明行与 `artifacts/B12/m2-832-matrix.md` §3 所列行号全部命中（17 条声明含新增 2 条反例），r14 未改动既有 832 测试文件。

## 6. WARNING

- W-01 · `artifacts/B12/m2-832-matrix.md` §3「实现位置」行号已随 r14 重写漂移（例：行 2 写 `renamer.js:66`，实际 `target_folder_exists` 在 `:76`；行 1 写 `:60`，现为注释）。用例名锚点未变；r14 报告自身锚点（`rename-undo.js:28/45/70`）实测正确。后续按实现行号自动扫缺口会误判，建议再生矩阵表时同步。
- W-02 · r14 §3 的「全量复核」用 `--test-skip-pattern` 排除历史快照文件才得 0 fail；本席未排除重跑为 `2313 pass / 0 fail / 1 skip`，说明排除非必需。后续 gate 建议直接用未排除命令，避免把真实测试文件长期排除在门禁外。
- W-03 · r14 §1「回滚阶段任何非 noop 错误……上抛」未覆盖 merge 双故障分支：`src/server/library/renamer.js:341`—`:342` 在来源全恢复且目标为空时把 `UndoFailure` 收敛为 `ok:false`（既有用例 `tests/integration/library/renamer-rollback-unique.test.js:123` 断言该语义，且 `error` 可见）。行为本身有测试且失败可见，不判 FAIL；报告表述宜限定为「除双故障已恢复分支外」。

## 7. 最高要求对照

1. **功能完整**：F-02/F-03 有可运行证据；F-01 的 rmdir 侧有证据，但 mkdir 侧回滚删除预存目录，832「预存但不属本次」义务未完整落地，故本项不成立。
2. **模块化**：本链无新增 `extends`（仅既有 `UndoFailure extends Error`）、无 `@state-holder` 可变状态（`state=20`）、无深引用；`CODE_COUNT=0`。但 mkdir 侧同类保护一处有、一处无（`renamer.js:304` vs `:306`），第 5 项受影响。
3. **禁止补丁套补丁**：rmdir 判定已单点（`rmdirOutcome`）；mkdir 侧仍缺对称判定，属统一模型未收口而非双实现。
4. **禁止给不存在的东西加判定**：死面已清；但「未发生的创建」被记入撤销日志，等于给不存在的创建加撤销。
5. **必须留下良好的修改空间**：同一「预存目录不得删」事实在 `groupsToCreate` 与 `link.targetDirs` 两处分别处理，其中一处漏判，需回到 `applyOperation` 单点修正。

M2_R14_FIRST_END: closed=2/3 fail=1 warn=3
