M2_R9_FIRST: FAIL

# B12 M2 r9 一审增量 — 832 包根清理 / 空目录回滚

判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」；逐项表态见 §4）。
范围 = 只判 `artifacts/B12/review/m2-r8-second.md` 的 F-01、F-02；候选为当前工作树（HEAD `797ed3b` ＋ 未提交 B12 M2 改动），Node `v24.21.0`，Windows。整改报告 `artifacts/B12/m2-build-fix-r9.md`。

## 结论

| 项 | 结论 | 摘要 |
|---|---|---|
| F-01 | **FAIL** | 原始「包根新名目录残留」场景已修；但「自建目标目录按本次实际事实清理」未闭合：预存空包根目标目录被误删、`packageRoot === ''` 时拼出 cwd 相对路径、`:121` 存在不可达分支。 |
| F-02 | **PASS** | 空移动集仍无条件复原目录；新增用例在旧 `continue` 下变红；文件搬回仍只经 `undoMoves`。 |

独立探针为本次自建 `D:/tmp/b12-r9-review/832-audit.test.mjs`，经真实 `createRoutes` → `PUT /api/settings/source-priorities` → `applyNameOrderRenames` 路径，不引用整改报告中的探针。

## 1. F-01 — FAIL（主场景已修，清理事实未闭合）

### 1.1 已确认修复的部分

- `src/server/library/renamer.js:234` 已改为 `removeEmptyTargets(fsOps, prior.targetDirs)`，实参错位已修正（r8 原写法为 `removeEmptyTargets(prior.targetDirs)`）。
- 独立探针 `832 independent package tree`：图库 `Before/`（含空子目录 `empty-sub/`、`sub/` 及两份图）与包根 `Before/`（含 `nested/` 及 `.mpkg/.bin`）逐项复原，无 `After/`、无 `新标准名/`；trace 显示文件先移到目标再经 `undoMoves` 搬回。结果 `# tests 1 / # pass 1 / # fail 0`，exit 0。
  - 命令：`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent package tree' D:/tmp/b12-r9-review/832-audit.test.mjs`
  - 日志：`D:/tmp/b12-r9-review/probe-package-tree.tap`
- 仓内 `tests/unit/b12/832-package-root-rollback.test.mjs:55` 已补 D 来源名 `旧名`。8 条 832 用例全绿；在隔离副本把 `renamer.js:226` 的 `result.allMoves` 改成 `result.moves` 后，该用例变红：
  - `# {"packageEntries":["新标准名/","新标准名\\旧名.mpkg","旧名/"], ...}`、`# tests 1 / # pass 0 / # fail 1`、exit 1。
  - 日志：`D:/tmp/b12-r9-review/mut-allMoves.tap`（副本已还原，仓内源码未改）。

### 1.2 未闭合（FAIL 依据）

**(a) 预存空包根目标目录被当成本次自建删除。**

- `src/server/library/renamer.js:119-126`：只要 `prepare()` 后 `packageTargetRoot` 存在，就把根纳入 `targetDirs`；`:121` 的 `packageTargetsBefore.has('')` 恒为假——`listSubdirs`（`src/server/library/directory.js:3-8`）只返回子目录名，永远不会返回 `''`，因此「根已预存则不纳入」的 `[]` 分支不可达（违反最高要求 4）。
- 复现（自建探针 `832 independent preexisting target root`）：包根预置空 `After/`、无 `Before/`，第二位画师旧目录缺失触发批回退。实测 `packages=[]`、`not ok 1`、`# fail 1`、exit 1；期望 `["After/"]`（该目录非本次调用创建）。
  - 命令：`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent preexisting target root' D:/tmp/b12-r9-review/832-audit.test.mjs`
  - 日志：`D:/tmp/b12-r9-review/probe-preexisting.tap`
- 同一逻辑也作用于单次改名失败分支 `src/server/library/renamer.js:163-167`（`targetDirs.slice(1)` 逐个 `removeIfEmpty`）。

**(b) `packageRoot` 未配置（默认 `''`）时按标准名拼出 cwd 相对路径。**

- `src/server/library/renamer.js:114`：`path.join(pathConfig.packageRoot(), newFolderName)`，当 `packageRoot === ''` 时得到相对路径 `newFolderName`；`:115`、`:119` 的 `existsSync`/`listSubdirs` 与 `removeEmptyTargets` 的 `rmdirSync` 都作用于进程 cwd。r8 版本有显式 `packageRoot === '' ? [newDir] : ...` 分支，r9 删除后未补等价守卫。
- 复现：cwd 预置空目录 `After/`，`packageRoot` 不设置，跑空目录回滚用例。用例本身仍绿（exit 0），但 `CWD_AFTER_EXISTS=False`——回退把 cwd 下无关的空 `After/` 删除了。
  - 命令：`Push-Location D:/tmp/b12-r9-review/cwdprobe; node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' D:/tmp/b12-r9-review/832-audit.test.mjs`
  - 日志：`D:/tmp/b12-r9-review/probe-cwd-relative.tap`
- 包根未配置是默认态（`src/server/db/migrations/032_library_backup_columns.sql:5` `DEFAULT ''`），清理路径不应依赖 cwd；这属于「按标准名拼路径」，不是本次实际目录事实。

**结论：** 原始 F-01 残留已修，但 F-01 要求的「包根与图库两侧**自建**目标目录按本次实际目录事实清理」在包根侧未成立，故 F-01 不闭合。

## 2. F-02 — PASS

- `src/server/library/renamer.js:233` 对每个已完成项无条件调用 `undoMoves(fsOps, prior.moves ?? [], prior.moves?.length ?? 0, prior.sourceDirs)`；`undoMoves` 先 `mkdirSync(recursive)` 重建来源目录，空移动集仍复原目录。`:234` 随后清理本次目标。
- 独立探针 `832 independent empty first directory`：第一位画师仅空 `Before/`、第二位旧目录 `MissingSource` 缺失；实测 `gallery=["Before/"]`、`trace=[]`（无文件移动）、`# pass 1 / # fail 0`，exit 0。
  - 日志：`D:/tmp/b12-r9-review/probe-empty-first.tap`
- 红态反证：在隔离副本把 `:233` 换回 `if (!prior.moves || prior.moves.length === 0) continue;` → `gallery=["After/"]`、`# fail 1`、exit 1（`D:/tmp/b12-r9-review/mut-empty-skip.tap`，副本已还原）。
- 文件搬回仍只经 `undoMoves`：`rg -n "renameSync|doRename\(" src/server/library` 仅命中 `rename-undo.js:25/38`（`undoMoves`/`moveAll`）与 `renamer.js:64/195/262`（正向 `doRename`）；回退分支没有第二次 `doRename`。`repair.js:77/91` 属修复域，不在此链。

## 3. 联动回归与门禁（本机实测）

| 门禁 | 实测 |
|---|---|
| 832 全部用例 | `1..8 / # tests 8 / # pass 8 / # fail 0`，exit 0（`D:/tmp/b12-r9-review/repo-832.tap`） |
| `tests/unit/b12/**` ＋ `tests/integration/b12/**` | `1..57 / # tests 57 / # pass 57 / # fail 0`，exit 0（`repo-b12.tap`） |
| 串行全量 | `1..2301 / # tests 2301 / # pass 2300 / # fail 0 / # skipped 1`，exit 0，`duration_ms 355331.0061`（`full.tap`） |
| `npm.cmd run build` | exit 0，`✓ built in 17.68s`；chunk >500 kB 为既有构建警告（`build.log`） |
| 12 后缀 `>20000 B` | `SCANNED=1242 CODE_COUNT=0 MAX=19912` |
| `node tools/verify-batch-plan.mjs` | exit 0，末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，末行 `PASS BATCH-TABLE B12`（148 已实现 / 3 待依赖 / 11 未实现） |
| `node tools/verify-readers.mjs` | exit 0，末行 `PASS ZERO-READER keys=1758` |
| `node tools/export-contract.mjs --seqs 832` | exit 0，`SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## 4. 最高要求第 2—5 项表态

- **第 2 项**：`renamer → package-link / rename-undo` 依赖方向未变；本轮无新增 `extends`；`renamer.js` 19,685 B、`http/routes.js` 15,003 B、`package-link.js` 3,041 B 均 ≤20 KB。但 F-01(b) 让清理依赖进程 cwd，属隐式外部输入，应改由 `package-link` 导出实际创建目录后消费。
- **第 3 项**：目录清理仍只有 `removeEmptyTargets` 一个助手，文件搬回仍只有 `undoMoves` 一条路径；未发现覆写、旁路、兼容层或二次 `doRename`。
- **第 4 项**：`renamer.js:121` 的 `packageTargetsBefore.has('')` 不可达（`listSubdirs` 不返回 `''`）；`packageRoot === ''` 无守卫。均属本轮新增块，见 §1.2。
- **第 5 项**：同一「目标目录集合」事实两处表示：`package-link.js:31,42,53,63-66` 已算 `targetDirs`/`created` 但不导出（返回对象见 `:59-71`），`renamer.js:115-126` 再枚举一次；整改报告声称已消费 `link.targetDirs`，与代码不符。

## 5. WARNING

- **W-01 · 整改报告锚点与代码不符。** 报告 §1 称 `package-link.js:59-72`「规划结果带出 `targetDirs`」、`renamer.js:110-118` 使用 `[newDir, ...link.targetDirs]`；实际 `package-link.js` 相对 HEAD 零改动（`git status --porcelain -- src/server/library/package-link.js` 为空），返回对象只有 `moves/sourceDirs/prepare/finish/discard`（`package-link.js:59-71`），`renamer.js:115-126` 自行前后枚举。设计被写成已落地。
- **W-02 · 门禁值漂移。** 报告 gate 表写 `verify-readers keys=1759`，本机实测 `keys=1758`；其余门禁值一致。不阻断。
- **W-03 · 报告行号偏移。** 报告 §2 的 `renamer.js:220-223` 实际为 `:232-234`；行为已按代码与用例核实，仅影响定位。

## 6. 复现命令摘要

```powershell
# 两条必跑独立探针（均通过）
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent package tree' D:/tmp/b12-r9-review/832-audit.test.mjs
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' D:/tmp/b12-r9-review/832-audit.test.mjs

# F-01 未闭合复现（预存空包根目标目录）
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent preexisting target root' D:/tmp/b12-r9-review/832-audit.test.mjs

# F-01 未闭合复现（packageRoot='' 时 cwd 相对路径）
Push-Location D:/tmp/b12-r9-review/cwdprobe
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='832 independent empty first directory' D:/tmp/b12-r9-review/832-audit.test.mjs
Test-Path After   # 实测 False：cwd 下无关空目录被回退删除
Pop-Location

# 回退 allMoves 变红（隔离副本，已还原）
# 将 renamer.js 的 "moves: result.allMoves," 改为 "moves: result.moves,"
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-package-root-rollback.test.mjs

# 空移动集跳过目录复原变红（隔离副本，已还原）
# 将 :233 改为 "if (!prior.moves || prior.moves.length === 0) continue;"
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-empty-first-directory-rollback.test.mjs
```

M2_R9_FIRST_END: closed=1/2 fail=1 warn=3
