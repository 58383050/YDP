# B06 M1 整改 M 报告（依据：二审全量 r7）

## §0 改动面

| 项 | 结论｜证据｜一句话 |
|---|---|
| 可用文件裁决 | DONE｜`src/server/waterfall/repository.js:83–84`｜present=1 的文件里 owned=1 优先；同一 `usable` 行同时给预览路径与下载态行。 |
| 无键分支前提 | DONE｜`src/server/waterfall/repository.js:75`｜零内容键旧库分支同样要求 present=1 才给 localPath。 |
| 准入页身份 | DONE｜`src/server/waterfall/repository.js:229–236`｜已发布页身份只由版本行与发布行推出，不再经 `cardsOf`／`selectCardFile`。 |
| 重复求值 | DONE｜`src/server/waterfall/repository.js:153–155`｜`previewFacts` 只算一次选择，删去 `cardOf` 后再算一遍的路径。 |
| 探针转仓内 | DONE｜`726-shared-owned-unowned.test.js:11`、`736-deleted-preview-premise.test.js:44`、`683-admitted-pages-no-local-files.test.js:7`｜r7 三个仓外探针各自落成 seq 前缀用例。 |

## §1 r7 失败项逐条

| 项 | 结论｜证据｜一句话 |
|---|---|
| 726 等键共享（r7 §1＋§5 根因 1，唯一失败 seq） | FIXED｜`tests/integration/download/726-shared-owned-unowned.test.js:11`；`repository.js:83–86`、`:131`｜本卡 present=1/owned=0 时 statusFile 取等键 owned=1 文件，本卡路径不变，两筛选同源排除；`node --test` 4/4。 |
| K4 删档可用性（r7 §1＋§5 根因 2，702／736／738 联动） | FIXED｜`tests/integration/download/736-deleted-preview-premise.test.js:44`（无键／有键两例）｜`outcome:"read_failed"`、`localReads:1` 消失：`previewFacts.relPath=null`、读盘 0、远端 1；有键/无键同一前提。 |
| 准入页与本地选择共灭不成立（r7 §2＋§5 根因 3） | FIXED｜`tests/unit/waterfall/683-admitted-pages-no-local-files.test.js:7`；`D:/tmp/b06-fix-m/commutation-m.txt`｜`listFiles` 抛错或移走 `selectCardFile` 后 683 页身份照常出料，卡片/预览/重下用例同时红。 |
| 观察·重复求值 | FIXED｜`repository.js:153–155`｜同一选择器只算一次。 |

## §2 账目

| 核对 | 证据 |
|---|---|
| 单一索引 | `node D:/tmp/b06-fix-m/gen-ledger-m.cjs` → `LEDGER_OK rows=36 anchors=108`；fill 与 CSV 同源写出。 |
| 字段一致 | `node D:/tmp/b06-fix-m/verify-ledger.cjs` → `ONLY_CSV []`／`ONLY_FILL []`／`FIELD_MISMATCHES 0 KEYS 36 36`。 |
| 锚点回读 | 726 → `repository.js:86`／`:131`；736 → `:134`；738 → `:85`；`FIELD_MISMATCHES 0` 且 `ANCHORS 108`。 |
| 证据只增 | 726 ev 追加新用例、736 ev 追加新用例；其余 33 行 loc/ev/status 未动（待依赖 8 行仍 `@B06-M2`，含 738）。 |

## §3 复跑与机检

| 命令 | 原始末行 |
|---|---|
| 新用例红态 | `# tests 4 / # pass 1 / # fail 3`（`D:/tmp/b06-fix-m/red-new.txt`）。 |
| 新用例绿态 | `# tests 4 / # pass 4 / # fail 0`（`green-new.txt`）。 |
| r7 原探针复跑（shared-owned-unowned＋deleted-preview 两文件） | `# tests 3 / # pass 3 / # fail 0`（`green-r7-probes.txt`；DELETED_PREVIEW 两键例均 `previewPath:null,localReads:0,upstreamCalls:1`）。 |
| 定向受影响面（185 文件） | `# tests 441 / # pass 441 / # fail 0`（`green-targeted.txt`）。 |
| fill.ev 展开（51 文件） | `# tests 83 / # pass 83 / # fail 0`（`green-ev.txt`）。 |
| 预览／服务端消费面（9 文件） | `# tests 56 / # pass 56 / # fail 0`（`green-preview-server.txt`）。 |
| 共灭 | `CASE card-selection red=[726:0/1, 726-consumers:0/5, 736-versioned:0/3, 736-deleted-preview:0/2, 738:1/1] green=[683-of:1/0, 683-identity:5/0] RESTORED=true`／`COMMUTATION_M: PASS bad=0`。 |
| 四校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1331`。 |
| 归属快照 | `SNAPSHOT modules=300 seq=73/36 missing=0 state=4`。 |
| 单文件体积 | `CODE_FILES=783 COUNT=0 MAX=19992`。 |

## §4 自证（第 2—5 项）

- 第 2 项：改动只在既有唯一选择点与 `admittedPagesOf` 内部；无新导出、无 `extends`、无新状态持有者（快照 `state=4`），单文件体积 count=0。683 页身份现随发布行与版本行存亡，卡面输出随 `selectCardFile` 存亡（共灭证据同上）。
- 第 3 项：可用文件裁决仍只有 `selectCardFile` 一处（`:83–87`），`downloadStateOf` 仍是三态唯一映射；`previewFacts` 只读其 `localPath`，无覆写、旁路、兼容层，旧「零键即视为可用」前提已删。
- 第 4 项：未新增公开面（`ZERO-READER` 通过）；`present=1` 检查在无键分支是实分支（新用例无键例覆盖），不是给上层不变量加重复校验。
- 第 5 项：同一事实一处表示——「哪份在盘文件可用」只在 `selectCardFile`（`:70–77` 无键、`:83–84` 有键，同为 present=1）；「页身份」只在 `pageKeysOf(versionRowsOf(...))`；`previewFacts` 不再二次调用选择器。
- 删除自检／共灭：向 `selectCardFile` 入口注入抛错 → 726／736／738 用例 0/1、0/3、1/1 红，683 两文件 1/0、5/0 绿；恢复后 `RESTORED=true`（`commutation-m.txt`）。

B06_M1_FIX_M: DONE 4 / PARTIAL 0
