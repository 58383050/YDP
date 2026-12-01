M2_R15_FIRST: PASS

# B12 M2 832 矩阵整改 r15 一审增量（mkdir 侧 noop）

## 0. 范围与独立取证

- 判据：派单开头「项目最高要求（五项原文照抄）」；红线按 `REVIEW.md` §1—§4（仅五类可 FAIL、证据三铁律、r2 起只核上轮 FAIL 根因与本轮 Diff 及直接消费方）。
- 候选：`HEAD 797ed3b` 加工作区未提交 diff；Node `v24.21.0`。
- 交付对象：`artifacts/B12/m2-832-matrix-r15.md`（末行 `seq=1/1 gate=PASS`）；上轮 `artifacts/B12/review/m2-matrix-r14-first.md`（末行 `M2_R14_FIRST_END: closed=2/3 fail=1 warn=3`）。
- 本轮独立复跑：`D:/tmp/b12-r14-merge-pkg-preexist-probe.mjs`、`D:/tmp/b12-r14-rmdir-codes-probe.mjs`。
- 本轮自建反向探针：`%TEMP%\b12-r15-mkdir-reverse-probe.mjs`（真实 fs，单位级 + 端到端双向，含 `fsOps` 调用 spy）。
- 运行日志：`%TEMP%\b12-r15-832.tap`、`-b12.tap`、`-full.tap`、`-build.log`、`-contract.json`。
- 只写本文件；未改源码、测试、账目或其他 artifacts；未提交。

## 1. 结论

| 项 | 判定 | 一句话证据 |
|---|---|---|
| F-01（mkdir 侧） | 已闭合 | 预存目录记 `noop` 且回滚不 `rmdir`；本次新建目录记 `mkdir` 且回滚删除；真实 fs 双向探针 14/14 OK |
| rmdir 侧 | 不回退 | `ENOTEMPTY/EEXIST/EACCES/EPERM` 正向原样抛、回滚 `UndoFailure`；`ENOENT/ENOTDIR` 仍唯一 noop |
| 832／B12／全量 | 全绿 | 20/20、73/73、2316 pass / 0 fail / 1 skip |

## 2. F-01 · mkdir 侧根因闭合

### 2.1 代码单点判定

- `src/server/library/rename-undo.js:46`—`:48`：操作前已是目录 → 记 `{kind:'noop'}`，不写创建日志。
- `src/server/library/rename-undo.js:57`：只有 `mkdirSync` 真正返回成功才记 `{kind:'mkdir'}`。
- `src/server/library/rename-undo.js:92`：回滚对 `noop` 直接 `continue`，不执行 `rmdirSync`。
- 调用方不再各自 `existsSync` 兜底：`src/server/library/renamer.js:91`、`:300`—`:303` 全量交给 `applyOperation` 判定。

### 2.2 独立复跑（r14 探针，预存目录必须存活）

```text
$ node D:/tmp/b12-r14-merge-pkg-preexist-probe.mjs
RESULT={"ok":false,"moved":0,"error":"injected_transaction_failure"}
PREEXISTING_PKG_TARGET_EXISTS=true
PACKAGE_TREE=["旧名","标准名"]
LIBRARY_TREE=["旧名","旧名_副本"]
DB_REL=旧名
EXIT=0
```

预存 `packages/标准名` 在回滚后仍存在（r14 时该值为 `false`，目录被误删）。

### 2.3 自建反向探针（真实 fs，双向）

```text
$ node %TEMP%\b12-r15-mkdir-reverse-probe.mjs
OK   unit/new-dir logged as mkdir :: [{"from":"...\\created","to":"","kind":"mkdir"}]
OK   unit/new-dir exists after apply
OK   unit/new-dir removed by rollback
OK   unit/preexisting-dir logged as noop :: [{"from":"","to":"...\\pre","kind":"noop"}]
OK   unit/preexisting-dir survives rollback
OK   e2e-preexisting/rollback result ok:false :: {"ok":false,"moved":0,"error":"injected_transaction_failure"}
OK   e2e-preexisting/target dir survives rollback
OK   e2e-preexisting/rollback never rmdir target
OK   e2e-preexisting/library restored
OK   e2e-created/rollback result ok:false :: {"ok":false,"moved":0,"error":"injected_transaction_failure"}
OK   e2e-created/target dir created by this call
OK   e2e-created/target dir removed by rollback
OK   e2e-created/rollback did rmdir target
OK   e2e-created/library restored
PROBE_FAIL=0
EXIT=0
```

- 探针向 `createLibraryServices` 注入 spy `fsOps`：预存目录场景，回滚期间 `rmdirSync` 从未命中目标路径；新建目录场景，回滚确实 `rmdir` 该路径。
- 两种场景库侧文件均回到原名，`ok:false` 均携带注入的真实失败原因（未被目录误删覆盖）。

### 2.4 用例覆盖

- 真实 fs 端到端：`tests/unit/b12/832-preexisting-package-target-root.test.mjs:83`（预存空包根目标目录回滚后仍在）；`tests/unit/b12/832-nested-package-target-cleanup.test.mjs:27`（自建多层包目录整批回滚逐层清除）。
- 单点：`tests/unit/b12/832-rmdir-outcome.test.mjs:31`（`EEXIST` 目录→`noop`）、`:49`（新建→`mkdir` 且回滚删除）。

## 3. rmdir 侧不回退

```text
$ node D:/tmp/b12-r14-rmdir-codes-probe.mjs
ENOTEMPTY FORWARD=ENOTEMPTY ROLLBACK=UndoFailure:ENOTEMPTY
EEXIST FORWARD=EEXIST ROLLBACK=UndoFailure:EEXIST
EACCES FORWARD=EACCES ROLLBACK=UndoFailure:EACCES
EPERM FORWARD=EPERM ROLLBACK=UndoFailure:EPERM
ENOENT_FORWARD_OPS=[{"from":"","to":"/old","kind":"noop"}]
ENOENT_ROLLBACK=no-throw
EXIT=0
```

- `src/server/library/rename-undo.js:28` 的 `rmdirOutcome` 仍只折叠 `ENOENT/ENOTDIR`；本轮未改该行。

## 4. 联动回归

| 出口 | 命令 | 实际输出 |
|---|---|---|
| 832 全部 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-*.test.mjs` | `1..20 / # pass 20 / # fail 0`，exit 0 |
| B12 全范围 | `node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `1..73 / # pass 73 / # fail 0`，exit 0 |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `1..2317 / # pass 2316 / # fail 0 / # skipped 1`，`FULL_EXIT=0`，`duration_ms=369777` |
| 构建 | `cmd.exe /c 'node_modules\.bin\vite.cmd build'` | `✓ built in 17.51s` / `BUILD_EXIT=0` |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 过滤 12 后缀且 `Length -gt 20000` | `SCANNED=1252 CODE_COUNT=0`（全部文件 `TOTAL_FILES=1290`） |
| 四校验器 | `verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B12` / `verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12`（148/3/11）/ `PASS ZERO-READER keys=1761` |
| 归属快照 | `node tools/export-contract.mjs --seqs 832` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## 5. WARNING

- **W-01** · `src/server/library/rename-undo.js:29`—`:33` 的 `mkdirOutcome` 中「`EEXIST` + 目标是目录 → `noop`」在真实 fs 不可达：实测 `mkdirSync(已存在目录,{recursive:true})` 静默成功（`NO_THROW existing-dir`），对已存在文件抛 `EEXIST` 且 `stat.isDirectory()` 为假（`FILE_THREW EEXIST`）。故该分支等价于 `throw cause`，`tests/unit/b12/832-rmdir-outcome.test.mjs:31` 只经 mock（`existsSync:()=>false` 且抛 `EEXIST`）才走通，不是生产路径。**不判 FAIL 的理由**：该 `EEXIST+目录` 吞错在 r14 已存在（r14 报告 §2.2 原文描述 `:32—:38` 同一行为）且已放行；r15 只把它重命名/整理，未改变可达性、无运行时影响，按 `REVIEW.md` §4.2「r2 起禁止新增边缘挑刺」列为清理候选——下次触碰本文件时把 `try/catch` 收敛为 `throw` 或删掉 `mkdirOutcome`，并把 `:31` 用例换成真实 fs 断言。
- **W-02** · `src/server/library/renamer.js:271` 为死语句：`groupsToCreate` 在 `:269` 已初始化为 `new Set([''])`，`if (!fsOps.existsSync(targetDir)) groupsToCreate.add('')` 重复加入同一元素，无任何效果（r15 删除调用方 `existsSync` 时的残留）。无行为影响，建议删除。
- **W-03** · r15 报告 §5「12 后缀体积」写 `SCANNED=1290`，实为 `src,tests` 全部文件数（`TOTAL_FILES=1290`）；按 12 后缀过滤独立复跑为 `SCANNED=1252 CODE_COUNT=0`。`CODE_COUNT=0` 两种口径均成立，仅证据标注口径不一致。

## 6. 最高要求对照

1. **功能完整**：F-01 mkdir 侧有真实 fs 双向探针（预存保留／新建删除）＋真实 fs 端到端用例（`832-preexisting-package-target-root.test.mjs:83`、`832-nested-package-target-cleanup.test.mjs:27`）；832 20/20、B12 73/73、全量 2316/0。
2. **模块化**：`rename-undo.js` 只吃注入 `fsOps`，无反向 import；无新增 `extends`（仅既有 `UndoFailure extends Error`）、无 `@state-holder` 可变状态（`state=20`）、无深引用；`CODE_COUNT=0`；`renamer.js` 当前 16609 B（<20000，且低于 HEAD 基线 16733 B）。
3. **禁止补丁套补丁**：mkdir/rmdir 结果判定都收敛在 `applyOperation` 单点，调用方不再各写 `existsSync` 兼容层；同一规则单权威实现。
4. **禁止给不存在的东西加判定**：预存目录记 `noop`、真创建才记 `mkdir`；未给不存在的创建生成撤销项（W-01 的不可达 `noop` 分支属存量，见上）。
5. **必须留下良好的修改空间**：「预存目录不得删」只由操作日志单点表达；`renamer.js:271` 死语句建议清掉（W-02），清理后同一事实表示唯一。

M2_R15_FIRST_END: closed=1/1 fail=0 warn=3
