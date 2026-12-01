M2_MATRIX_FIRST: FAIL

# B12 M2 832 熔断重设计一审（全量）

## 0. 范围与独立取证

- 判据：派单开头的“项目最高要求（五项原文照抄）”；审核红线按 `REVIEW.md` §1—§4（仅五类可 FAIL、证据三铁律、3 轮熔断与同类问题归类）。
- 候选：`HEAD 797ed3bc5ea5181bf97aa646772b1262f803bd04` 加工作区当前 diff；Node `v24.21.0`。
- 交付对象：`artifacts/B12/m2-832-matrix.md`（末行 `seq=1/1 gate=PASS`）；上轮 `artifacts/B12/review/m2-r13-first.md`（末行 `closed=1/2 fail=1 warn=3`）。
- 本席独立取证日志：`D:/tmp/b12-matrix-first-directed.tap`、`D:/tmp/b12-matrix-first-b12.tap`、`D:/tmp/b12-matrix-first-full.tap`、`D:/tmp/b12-matrix-first-build.log`、`D:/tmp/b12-matrix-first-contract-2.json`、下列各探针脚本与输出。
- 只写派单唯一交付物；未改源码、账目、测试或其他 artifacts；未提交。

## 1. 结论

| 项 | 状态 | 判定 |
|---|---|---|
| 832 F-01（r13 已报闭合） | 退回未闭合 | 全量重审发现统一模型仍有可复现的功能/结构缺陷；熔断重设计目标未达成，见 F-01—F-03 |
| 945 F-03（r13 未闭合） | 已闭合 | `http/routes.js` 无 `@state-holder`；`export-contract --seqs 832,945` 为 `state=20`；945 定向及 B12 全范围用例绿 |

## 2. 新增 FAIL

### F-01 · 唯一回滚执行器吞掉真实 undo 失败并留下半成品（832，最高要求 1/2/3）

问题类别：**回退信号被降级、回滚结果伪报成功**（同一根因的新表现，非单点修补可闭合）。

- 权威位置：`src/server/library/rename-undo.js:37`—`:46`、`src/server/library/rename-undo.js:58`—`:74`。`applyOperation` 对 `rmdir` 的 `ENOENT/ENOTDIR/ENOTEMPTY/EEXIST` 一律记 `noop`；`undoOperations` 对 `ENOENT` 之外的 `rmdir` 失败又吞掉 `ENOTEMPTY/EEXIST`。因此“目录本来不存在”和“回删目标目录时仍有内容/不可删”被合并成同一个伪成功信号。
- 危害：逆序日志先搬回文件、后删目标目录；删目标目录失败被吞后，`doRename` 的 `catch` 与批事务都看不到异常，已改名的新目录/文件残留。它直接违背交付文档 §2.2 “任一步失败统一抛 `UndoFailure`”与“不伪报已回退”，并把“一份日志”变成“一份日志但部分失败不可见”。
- 独立探针（真实残留文件，不注入异常）：`D:/tmp/undo-leftover-probe.mjs`。命令 `node D:/tmp/undo-leftover-probe.mjs`，输出：
  ```text
  OPS=[{"from":"D:\\tmp\\undo-leftover-3vGWM4\\target","to":"","kind":"mkdir"}]
  UNDO_OUTCOME=ok
  TARGET_EXISTS=true FOREIGN_EXISTS=true
  ```
  同一缺陷在注入 `ENOTEMPTY` 时同样复现：`node D:/tmp/undo-rmdir-nonempty-probe.mjs` → `UNDO_RESULT=swallowed` / `TARGET_STILL_EXISTS=true`。
- 交付文档对应断言：`artifacts/B12/m2-832-matrix.md:88`—`:90`、`artifacts/B12/m2-832-matrix.md:96`—`:98` 声称 `rmdir` 非空不伪报成功且任何后续失败调用唯一执行器；实测相反。

### F-02 · `rmdir` 正向操作吞掉非空错误，`ok:true` 可留下旧目录（832，最高要求 1/4）

问题类别：**正向操作吞错、成功态与磁盘态不一致**。

- 权威位置：`src/server/library/rename-undo.js:37`—`:46`，调用链 `src/server/library/renamer.js:103`—`:111`、`:120`—`:126`。正向删源目录遇到 `ENOTEMPTY/EEXIST` 时不抛错，只记 `noop`；随后 `repo.transaction` 照常写新路径，`doRename` 返回 `renamed:true`。
- 独立探针：`D:/tmp/apply-rmdir-probe.mjs`。命令 `node D:/tmp/apply-rmdir-probe.mjs`，输出：
  ```text
  APPLY_RESULT=no-throw
  OPS=[{"from":"D:\\tmp\\apply-rmdir-cNdtAA\\old","to":"","kind":"noop"}]
  TARGET_EXISTS=true
  ```
- 真实改名链探针（旧目录被注入一次 `EACCES`，非 undo 阶段）：`D:/tmp/rename-rmdir-fail-probe.mjs`。该场景被 `renameArtistFolderOnce` 正确收成 `ok:false`，但说明正向 `rmdir` 能进入错误路径；F-01 又能把 undo 阶段的同类失败吞掉。两者叠加时，完成清单/磁盘状态不再由同一条可观察日志唯一决定。
- 归类理由：F-01 与 F-02 同属“把不同的文件系统结果折叠为 `noop`”；必须统一重定义 `noop` 与 `rmdir` 语义，不得分别给 `applyOperation`/`undoOperations` 再加补丁。

### F-03 · 公开面与调用链残留：无调用方导出、死局部与死 helper（832，最高要求 4/5）

问题类别：**无主公开面 + 单一表示被复制**（r11 S-01 同类，熔断后仍复发）。

- `src/server/library/rename-undo.js:77`—`:85` 导出 `moveAll(fsOps, moves, operations = [])`；全仓 `rg -n "moveAll\\(" src tests` 无真实调用，测试只出现于名称/注释。`operations = []` 缺省参数本身就是“以后可能独立调用”的预留面。
- `src/server/library/renamer.js:23`—`:25` 的 `removeIfEmpty`、`src/server/library/renamer.js:27`—`:29` 的 `isMissingDirectory`、`src/server/library/renamer.js:266` 与 `:304` 的 `trackedMoves` 均只有定义/赋值，无读取方。全仓反证：`rg -n -w "isMissingDirectory|removeIfEmpty|trackedMoves|moveAll" src tests` 命中的均非消费边。
- `src/server/library/renamer.js:12` 导入 `pathsOverlap`，但文件内无调用；`src/server/library/package-link.js:35`—`:40` 新增 `fsOps.galleryRoots?.() ?? []` 重叠跳过，而真实 `fsOps` 来自 `src/server/library/routes.js:18`—`:21` 的 `fs`，没有 `galleryRoots` 提供方，且 `setPackageRoot` 已在 `src/server/library/path-config.js:144`—`:150` 拒绝包根与图库根重叠。独立探针 `D:/tmp/pkg-overlap3-probe.mjs` 注入 `galleryRoots:()=>[galleryRoot]`，输出 `MOVES=1 TARGET_DIRS=1 SOURCE_DIRS=1`，未跳过；命令 `node D:/tmp/pkg-overlap3-probe.mjs`。这同时给上层已保证的不变量重复加判定，违反最高要求 4，且把“包根/图库不重叠”复制到第二处，违反最高要求 5。
- `rg -n -w "isMissingDirectory|removeIfEmpty|trackedMoves|moveAll|sourceDirsOf|targetDirsOf|undoReason|planDirectoryMoves" src tests` 可作为完整反证入口。

## 3. 通过项与全量门禁

### 3.1 矩阵来源与映射

- 来源核对：`artifacts/B12/m2-832-matrix.md:11`—`:22` 与 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json` PF-004、`ledger/RULE_LEDGER.csv:3176`—`:3233` 的 565—567/589—593、`artifacts/requirements/R275-GRILL-D019.md:32`、`:41`—`:43` 逐字一致。矩阵未自造规则来源。
- 覆盖核对：派单/执行单要求 4+5+4+6+3+5＝27 个取值；交付 §1 实列 27 行，`结论=缺` 为 0，故派文中“24 格”与实际 27 值的差额只是措辞不一致，不构成漏格。
- 用例引用核对：脚本扫描 §3 的全部 `用例名` 锚点，832 测试文件名与 `test(` 行号逐项命中；`519-package-rename-link.test.js:52` 是 `for` 循环体的共享夹具而非 `test(` 声明行，属可追溯的间接锚点，归 WARNING，不判 FAIL。

### 3.2 统一模型与“按名字重规划”反证

- `src/server/library/renamer.js:86`—`:126` 的正向路径与 `:177`—`:206` 的批回滚均消费 `operations`/`result.operations` 并调用 `undoOperations`；`rg -n "doRename\\(" src/server/library/renamer.js` 只为正向改名入口，**无回滚链调用**。未发现 r6/r12 式“按名字重新规划”。
- `renamed:false` 短路：`src/server/library/renamer.js:84` 返回 `renamed:false`，`:183` `continue`；独立探针 `D:/tmp/rename-shape-probe.mjs` 输出 `RESULT_KEYS=["ok","renamed","files","from","to","operations"]` / `OPERATIONS_IS_ARRAY=true`，真实成功返回必带数组，无需交付文档 §2.2 以外的兜底。
- `packageRoot=''`：独立探针 `D:/tmp/832-empty-package-root-ignores-cwd.test.mjs` 同族用例在未配置包根下通过；`src/server/library/package-link.js:33`—`:36` 对空包根无循环，未发现 cwd 同名目录被触碰。
- 目录创建/删除入日志：`src/server/library/rename-plan.js:20`—`:27`、`src/server/library/renamer.js:99`—`:111`、`:313`—`:336`；本条功能面通过，但新增的重叠跳过属于 F-03 结构问题。

### 3.3 945 附项

- `rg -n "@state-holder" src/server/http/routes.js` exit 1，过期标注已删。
- `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-matrix-first-contract-2.json` → `SNAPSHOT modules=434 seq=251/2 missing=0 state=20`；stateHolders 中 `archived-review` 仅剩 `src/server/account-health/routes.js:20`。
- `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` → `1..68 / # pass 68 / # fail 0`（日志 `D:/tmp/b12-matrix-first-b12.tap`）。

### 3.4 全量门禁（均本席独立重跑）

| 出口 | 命令 | 实际输出 |
|---|---|---|
| 832 定向＋领域回归 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs tests/integration/library/renamer-core.test.js tests/integration/library/renamer-rollback-undo.test.js tests/integration/library/renamer-rollback-terminal.test.js tests/integration/library/renamer-rollback-unique.test.js tests/integration/library/renamer-subdir.test.js tests/integration/library/renamer-removal.test.js tests/integration/migration/519-package-rename-link.test.js` | `1..49 / # pass 49 / # fail 0`，exit 0（`D:/tmp/b12-matrix-first-directed.tap`） |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `1..2312 / # tests 2312 / # pass 2311 / # fail 0 / # skipped 1`，`FULL_EXIT=0`，`duration_ms=359712.2737`（`D:/tmp/b12-matrix-first-full.tap`） |
| 构建 | `cmd.exe /c 'node_modules\.bin\vite.cmd build'` | `✓ 743 modules transformed` / `✓ built in 26.15s` / `BUILD_EXIT=0`（`D:/tmp/b12-matrix-first-build.log`） |
| 四校验器 | `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12`（148/3/11） / `PASS ZERO-READER keys=1761` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') -and $_.Length -gt 20000 }` | `SCANNED=1250 CODE_COUNT=0` |
| 结构子条 | `rg -n '\bextends\b'` on changed files；`@state-holder` 快照；import/call-site 核对 | 仅 `rename-undo.js:7` 既有 `UndoFailure extends Error`，无新增 `extends`；未登记模块级可变状态 0；无深引用；F-03 为单一职责/公开面问题 |

## 4. WARNING

- W-01 · `artifacts/B12/m2-832-matrix.md:134` 使用 `519-package-rename-link.test.js:52` 作为用例锚点，该行是参数化夹具内部行而非 `test(` 声明行；三个真实声明在 `:30/:67/:81/:95`。不影响执行，但后续按锚点自动扫缺口会误判。
- W-02 · 交付文档 §5 的 `git diff --stat` 与本席当前工作区 diff 行数不完全一致（`renamer.js` 当前 170/109 行 vs 报告 279 变更行统计），可能是报告落盘后又有增量；不影响 F-01—F-03 的源码定位。
- W-03 · 构建有既有 Sass 弃用与 chunk >500 kB 告警，exit 0；非本轮引入。
- W-04 · 串行全量 `skipped 1` 为既有跳过；832/945 定向均实跑通过。

## 5. 熔断判定与整改方向

832 在 r5—r13 已连续多轮按单点补丁推进；本轮全量重审仍有 3 个同根或相邻问题（回退结果不可观测、正向 `rmdir` 吞错、死公开面/重复判定）。按 `REVIEW.md` §4.1 与派单熔断目的，不能把 F-01—F-03 作为三个独立补丁下发。正确整改必须先统一 `applyOperation`/`undoOperations` 的日志项语义（`mkdir`/`rmdir`/`move`/`noop` 的产生条件与失败信号），随后一次性删除 F-03 的死面/死局部/重复判定，并重跑 24 格（实为 27 值）矩阵与 8 个历史探针。945 本轮可判闭合。

M2_MATRIX_FIRST_END: closed=1/2 fail=3 warn=4

