# B06 M1 整改 L 报告（依据：二审 r6 §1／§2／§3／§5）

## §0 改动面

| 项 | 结论｜证据｜一句话 |
|---|---|
| 服务端拆分 | DONE｜`src/server/waterfall/released-facts.js:8`、`posted-at.js:7`、`recovery.js:12`；`repository.js:15` 只留卡片本地文件问题｜把「已发布投影／来源日期／补回」移出卡片仓储，三件各随自己的问题存亡。 |
| 前端拆分 | DONE｜`src/web/waterfall/rotation-model.js:16`；`preview-model.js:1` 起只留导航｜卡面角度与预览导航各成一个模块，互不 import。 |

## §1 二审失败项逐条

| 项 | 结论｜证据｜一句话 |
|---|---|
| 726 等键冲突 | FIXED｜`tests/integration/download/726-shared-status-deleted-own.test.js`；`node --test D:/tmp/b06-second-r6/deleted-own-present-shared.mjs` → `pass 1 / fail 0`（`fix-l-probe-726.txt`）｜本卡 present=0、等键 present=1 时 `statusFile` 取可用文件，两卡同出 downloaded。 |
| 726 决策点 | FIXED｜`repository.js:83`（usable 先看全量文件）`:87`（statusFile）`:132`（relPath 仍归本卡）｜同一 `selectCardFile` 一次给出路径／可用文件／下载态，不再「先命中本卡缺失行」。 |
| 徽标与「排除已下载」分裂 | FIXED｜同用例末 4 断言：`statusBadge` 两卡均 downloaded、`excludeDownloaded/onlyUndownloaded` 两卡均排除｜徽标与两筛选读同一 `downloadState`。 |
| K4 旧版预览 | FIXED｜`tests/integration/download/736-current-version-preview-only.test.js`（`fix-l-green-736.txt`：`pass 1/fail 0`）；`repository.js:165`｜预览事实改取 `localPath`（当前版且 present=1），旧版-only 时 `relPath:null`、0 次读盘、走远端。 |
| §2 共灭·W/repository | FIXED｜`fix-l-commutation.txt` CASE card-selection：736 `0/3`、738 `1/1`、旧版预览 `0/1` 全红；756 补回 `1/0` 绿｜移走本地文件选择，卡片／预览／定位／重下一起失效；补回在独立模块照常。 |
| §2 共灭·V/preview-model | FIXED｜`fix-l-commutation.txt` CASE rotation／preview-navigation：互为正反绿（`0/2` 对 `6/0`、`5/1` 对 `2/0`）｜移走角度只灭角度用例，移走导航只灭导航用例。 |
| §3 17 行索引 | FIXED｜`artifacts/B06/m1/rows-b06-all.csv` 与 `artifacts/B06/fill.json`；自写核对 `FIELD_MISMATCHES 0 KEYS 36 36`、`ONLY_CSV [] ONLY_FILL []`｜两文件由同一脚本一次写出，loc/ev/status/depends 逐字段相等。 |
| 738／736／726 锚点漂移 | FIXED｜`repository.js:63/86/87/132/135`（抽查：`:87 const statusFile`、`:132 relPath: selection.relPath`）｜锚点改成整改后的实际出料行，非旧行号。 |
| 根因 2 事实边界 | FIXED｜`posted-at.js:9/16`、`recovery.js:13`；`domain.js:36–44` 注入 order｜日期/补回不再从 `repository` 取，卡片仓储也不再持有这两项出口。 |

## §2 复跑与机检（定向）

| 命令 | 原始末行｜说明 |
|---|---|
| `node --test …tests/{unit,integration}/{download,waterfall,preview,dpy,similarity}` | `# tests 498 / # pass 498 / # fail 0 / # skipped 0`（`fix-l-targeted.txt`）｜受影响面全绿。 |
| `node --test` 新 4 用例＋rotation-model | `# pass 6 / # fail 0`（`fix-l-green-new.txt`）｜红态见 `fix-l-red-726/736/756/701.txt`。 |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`（T6 36 键、T7 行对齐）｜账目仍合规。 |
| `node tools/export-contract.mjs --seqs 708,726,736,738,756` | `SNAPSHOT modules=300 seq=73/5 missing=0 state=4`｜新模块已入归属快照，状态持有者仍 4。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1331`｜无零读者公开面。 |
| `Get-ChildItem src,tests -Recurse -File`（12 类后缀 >20000 B） | `OVER_COUNT=0`｜单文件上限成立。 |
| `node --test tests/unit/waterfall/state-holder-registry.test.js` | `pass 3 / fail 0`｜角度登记随模块迁移，快照行号一致。 |

## §3 未改动/口径说明

| 项 | 结论｜证据｜一句话 |
|---|---|
| 二审旧版预览探针不可原样复跑 | 说明｜`D:/tmp/b06-second-r6/old-only-preview.mjs:41` 的 `createHdFetcher` 未给 `priority`，其 `clients` 也刻意抛错；旧字节命中时根本走不到远端｜整改后该场景正确地进远端，原探针缺注入，故以同场景用例（736-current-version-preview-only）为可运行证据。 |
| 八条待依赖 | 未改｜`rows-b06-all.csv` 708/717/718/724/732/733/738/739 均 `@B06-M2`｜归属不变。 |

## §4 自证（第 2—5 项）

- 第 2 项（模块化／接口／单一职责／组合／状态）：新增 4 个模块只经导出函数注入（`domain.js:26–44`）；无 `extends`；`repository` 输出全部随 `selectCardFile` 共灭（commutation card-selection），日期/补回/角度/导航各自共灭；角度持有者仍带 `@state-holder`（`rotation-model.js:15`）且快照 state=4。
- 第 3 项（禁补丁套补丁）：当前版可用文件只有 `selectCardFile` 一处裁决，下载态、预览、定位、重下同源；无覆写/旁路/兼容层，旧实现未保留。
- 第 4 项（禁无主判定）：未加无调用公开面（`verify-readers` 通过）；未给上层已保证的不变量加重复校验；旧版-only 时 `localPath:null` 是真实分支（用例覆盖），不是回退。
- 第 5 项（修改空间）：同一事实只有一处表示——「哪份本地文件可用」＝`selectCardFile`，「日期」＝`posted-at`，「补回」＝`recovery`，「角度」＝`rotation-model`；一个改动只触一处。
- 删除自检：向 `selectCardFile` 入口注入抛错 → 736/738/旧版预览三处输出全红，恢复后 `RESTORED=true`；向 `recoveryOf` 注入抛错 → 755/756 全红而 736 全绿；向 `rotate90` 注入抛错 → 角度用例全红而导航用例全绿（`fix-l-commutation.txt`，5 例 `COMMUTATION_L: PASS bad=0`）。

B06_M1_FIX_L: DONE 9 / PARTIAL 0
