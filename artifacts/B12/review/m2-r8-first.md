M2_R8_FIRST: PASS

# B12 M2 r8 一审增量（832 包根回滚）

范围＝`artifacts/B12/m2-build-fix-r8.md` 对 r7 F-01「批回滚未复原包根 `link.moves`」的整改。工作区直接独立验证，Node `v24.21.0`。除本报告外未写工作区。

## 1. 判定

| # | 问题 | 结论 | 依据 |
|---|---|---|---|
| F-01 | 832 批回滚未复原包根 `link.moves` | **已闭合** | `doRename` 成功结果带出完整 `allMoves`/`sourceDirs`/`targetDirs`，批回滚只消费此集合，经 `undoMoves` 单路径搬回；包根探针与全部用例通过。见 §2—§4。 |

没有新增 FAIL。

## 2. 回滚链核对

- `src/server/library/renamer.js:115-118`：`allMoves = [...moves, ...link.moves]`；`sourceDirs` 同时纳入图库与包根；`targetDirs` 纳入两侧新目标。
- `src/server/library/renamer.js:135-143`：成功结果只带出一份完整移动集和两侧目录事实，`files` 仍只计图库文件数，不制造第二套事实。
- `src/server/library/renamer.js:217-220`：批内已完成项从 `result.allMoves` 存为 `prior.moves`。
- `src/server/library/renamer.js:226-239`：失败回滚仅调用一次 `undoMoves(fsOps, prior.moves, prior.moves.length, prior.sourceDirs)`，随后清理空目标，并把 SQLite `artist_folder.rel_path` 和文件 `rel_path` 按同一移动集复原。
- `src/server/library/renamer.js:151`：单画师失败路径同样经 `undoMoves` 处理完整 `allMoves`；`rg -n "undoMoves" src/server/library/renamer.js` 的调用点为 `:151`、`:226`、`:374`（合并路径）与导入声明 `:8`，无第二条搬回实现。
- `src/server/http/routes.js:102-106`：组合根只传改名前后快照，不增加领域回滚逻辑。

## 3. 独立验证与输出

### 3.1 整改新增用例与既有 832 反例

命令：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-package-root-rollback.test.mjs tests/unit/b12/832-name-order-atomic.test.mjs tests/unit/b12/832-missing-source.test.mjs tests/unit/b12/832-production-retry-consistency.test.mjs tests/unit/b12/832-review-file-path.test.mjs`

末 12 行（`%TEMP%\b12-r8-first-focused.tap`）：

```
  duration_ms: 132.1697
  type: 'test'
  ...
1..5
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3130.7981
```

exit 0。新增用例自身也逐字节断言图库原图 `first-original` 与包文件 `first-package` 未变（`tests/unit/b12/832-package-root-rollback.test.mjs:104-106`）。

### 3.2 自建包根探针（未只信报告）

依 r7 §1.4 原场景自建独立探针（`%TEMP%\b12-r8-first-package-probe.mjs`）：两画师同批改名、第二个旧目录缺失、`package_root` 已配置且含 `旧名/旧名.mpkg`。输出（`%TEMP%\b12-r8-first-package-probe.out`）：

```
{"error":"ENOENT: no such file or directory, scandir 'D:\\tmp\\r275-b12-r8-first-probe-XZRtz5\\library\\other-old'","folders":[{"artist_id":1,"rel_path":"旧名"},{"artist_id":2,"rel_path":"other-old"}],"libraryEntries":["旧名/","旧名\\144510338 p0.jpg"],"packageEntries":["旧名/","旧名\\旧名.mpkg"],"libraryOriginalBytes":"first-original","packageOriginalBytes":"first-package","newPackageRootExists":false,"newLibraryDirExists":false}
PROBE: PASS
```

exit 0。三处同时满足：SQLite `artist_folder.rel_path` 回到旧名；图库磁盘目录/文件在原路径且字节未变；包根回到 `旧名/旧名.mpkg`，没有 `新标准名/` 残留。

### 3.3 B12 全集

命令：`node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b12 + tests/integration/b12 共 38 文件>`，输出 `%TEMP%\b12-r8-first-b12.tap`。末 12 行：

```
  duration_ms: 13.5872
  type: 'test'
  ...
1..56
# tests 56
# suites 0
# pass 56
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 33830.3744
```

exit 0。

### 3.4 串行全量

命令：`node --test --test-concurrency=1 --test-reporter=tap`，输出 `%TEMP%\b12-r8-first-full.tap`。末 12 行：

```
  duration_ms: 0.373
  type: 'test'
  ...
1..2300
# tests 2300
# suites 0
# pass 2299
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 372092.2197
```

exit 0。

## 4. 技术出口

| # | 项 | 实测 |
|---:|---|---|
| 1 | `npm.cmd run build` | exit 0；`✓ built in 16.59s`；>500 kB 为既有非阻断提示 |
| 2 | 12 后缀 `>20000 B` | `SCANNED=1241 CODE_COUNT=0 MAX=19912` |
| 3 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| 4 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| 5 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`；148/3/11，exit 0 |
| 6 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1758`，exit 0 |
| 7 | `node tools/export-contract.mjs --seqs 832 --out %TEMP%\b12-r8-first-contract.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20`，exit 0 |

## 5. WARNING

- W-01（沿用 r7 W-01，非本轮新增）：`tests/integration/b12/945-review-pending-disabled.test.mjs:104-106` 的负例断言不是标题所称 `archived + 非 disabled`；r7 报告的独立探针已证明行为正确，本轮范围不重判。

## 6. 最高要求第 2—5 项表态

- **第 2 项**：本轮改动未见 `extends`；未见新增未登记 `@state-holder`；依赖方向仍为组合根 → renamer → 纯搬移助手；12 后缀 `CODE_COUNT=0`。
- **第 3 项**：图库与包根回滚共用 `undoMoves` 一条路径，没有覆写、旁路、兼容层或后置迁移修缮。
- **第 4 项**：`allMoves`/`sourceDirs`/`targetDirs` 均有真实调用方，未新增不可达判定或公开面。
- **第 5 项**：同一移动事实只在 `doRename` 生成一次，批回滚复用该结果；包根与图库目标清理共用同一助手，小改动不牵涉无关模块。

M2_R8_FIRST_END: closed=1/1 fail=0 warn=1
