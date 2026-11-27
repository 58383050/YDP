# B06 M1 整改 N 报告（依据：二审全量 r8）

## §0 改动面

| 项 | 结论｜证据｜一句话 |
|---|---|
| 696 定位身份 | DONE｜`src/server/waterfall/repository.js:88`、`:164`｜在盘行优先选本卡路径；定位改取 `selection.localPath`，与预览同一裁决。 |
| 准入页共灭 | DONE｜`src/server/waterfall/page-identity.js:8`、`:12`、`:23`；`src/server/waterfall/admitted-pages.js:8`、`:14`、`:49`；`repository.js:186`｜页身份、准入页并集、卡片本地选档各成一模块；卡片模块导出面只剩四个本地文件输出。 |
| 装配 | DONE｜`src/server/waterfall/domain.js:31`、`:32`、`:48`、`:52`、`:60`；`src/server/wiring/similarity.js:42`；`src/server/main.js:241`；`tests/integration/waterfall/_waterfall-fixture.js:101`｜组合根把两个模块合成同一读面，`view`／`orderProjection`／相似准入取同一实例；`main.js` 未改。 |
| 账目 | DONE｜`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`｜`LEDGER_OK rows=36 anchors=108`，726／736／738／729／739 锚点逐行回读。 |

## §1 失败项逐条（r8 为唯一依据）

| 项 | 结论｜证据｜一句话 |
|---|---|
| 696 定位联动（r8 §1「K4 当前路径／696 实测」＋§5 根因 1） | FIXED｜`tests/integration/download/696-own-original-reveal.test.js:49`、`:60`、`:64`、`:73`、`:82`；`repository.js:88`、`:164`｜同键两行（先已删、后在盘）下卡片／预览／定位同指 LIVE，spawn 目标 `existsSync=true`；只剩已删行时定位返回 null。 |
| 准入页与本地选档共灭（r8 §2「共灭：卡片与准入」＋§5 根因 2） | FIXED｜`tests/unit/waterfall/683-admitted-pages-co-death.test.js:9`、`:18`、`:23`、`:26`、`:38`、`:41`；`repository.js:186`｜卡片模块键恰为 `cardsOf／pagesOf／previewFacts／revealTarget`；`listFiles` 失效时四输出全红，`env.admittedPagesOf` 结果原样。 |
| 页身份失效同向反证 | FIXED｜`683-admitted-pages-co-death.test.js:44`、`:65`、`:66`、`:67`、`:68`、`:69`；`repository.js:16`、`:96`、`:104`、`:139`、`:161`｜`versionRowsOf` 失效时卡片四输出一起失效，准入页并集仍由自身模块出料。 |
| 仓外探针转仓内 | DONE｜`696-own-original-reveal.test.js:49`、`:76`；`683-admitted-pages-co-death.test.js:9`、`:26`、`:44`；`D:/tmp/b06-fix-n/commutation-n.txt`｜r8 的 `duplicate-reveal.mjs`、`boundaries.mjs` 两组反证各自落成 seq 前缀用例；探针复跑仍 `PASS`。 |
| 既有行为保持（r8 §1 其余 34 项） | DONE｜`D:/tmp/b06-fix-n/full-unit-integration.txt` 末行｜全量 unit＋integration `1548 tests / 1547 pass / 0 fail / 1 skip`；115 的刷新失败注入经同一合成读面仍生效。 |

## §2 账目

| 核对 | 结论与原始输出 |
|---|---|
| 单一索引 | `node D:/tmp/b06-fix-n/gen-ledger-n.cjs` → `LEDGER_OK rows=36 anchors=108`；CSV 由 fill 同源写出。 |
| 字段一致 | `node D:/tmp/b06-fix-m/verify-ledger.cjs` → `ONLY_CSV []`／`ONLY_FILL []`／`FIELD_MISMATCHES 0 KEYS 36 36`。 |
| 锚点回读 | 726 → `repository.js:89`（statusFile）／`:118`（relPath）；736 → `:64`（选择点）／`:121`（downloadState）；738 → `:88`（本卡当前版行）；729／739 → `main.js:357`（`download.start()`）。 |
| 696 账目边界 | 696 属 B05 的 GM-114 行，本单写面不含 `artifacts/B05`，故未改其历史账目；以新用例与全量复跑给出行为证据。 |

## §3 复跑与机检

| 命令 | 原始末行 |
|---|---|
| 红态（`node --test` 两文件五用例） | `# tests 5 / # pass 1 / # fail 4`（`D:/tmp/b06-fix-n/red-n.txt`）。红态由临时换回 r8 期 `repository.js` 产生，恢复后哈希 `f40e6071a769549b` 与备份一致。 |
| 绿态（同命令） | `# tests 5 / # pass 5 / # fail 0`（`green-n.txt`）。 |
| 全量 unit＋integration | `# tests 1548 / # pass 1547 / # fail 0 / # skipped 1`，exit 0（`full-unit-integration.txt`）。 |
| 共灭 | `COMMUTATION_N: PASS`（`commutation-n.txt`，原文见 §4）。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1334`。 |
| `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-fix-n/contract.json` | `SNAPSHOT modules=302 seq=74/36 missing=0 state=4`。 |
| `node D:/tmp/b06-second-r8/scan-domains.cjs` | `FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`／`FILE_CYCLES=0 PATHS=[]`。 |
| 单文件体积（钩子 12 种后缀） | `CODE_FILES=787 COUNT=0 MAX=19992`。 |

## §4 自证（第 2—5 项）

- 第 2 项：依赖单向——`page-identity` 只读 `work_version`；`admitted-pages` 只经页身份导出与抓取域导出取事实；`repository` 只取 `versionRowsOf／pageKeysOf`；`wiring/similarity.js:42` 从同一合成读面取 `admittedPagesOf`，不深引用模块内部。单一职责——移除本地选档，`cardsOf／pagesOf／previewFacts／revealTarget` 四个输出共灭（`CASE select-gone`）；移除页身份，卡片四输出同样共灭（`CASE identity-gone`）；准入页并集两向均存活。无 `extends`；状态持有者仍 4（快照 `state=4`），体积 count=0。
- 第 3 项：同一权威——「在盘可用原图」只有 `selectCardFile.localPath` 一处（`:164` 与 `:150` 同读）；「本卡路径」只有 `relPath` 一处（`:90`／`:118`）；「页身份」只有 `createPageIdentity` 一处；「准入页并集」只有 `createAdmittedPages` 一处。无覆写、旁路、兼容层；未改任何既有断言，只把三处测试桩的同一事实并入 `repository` 并删除两处死注入键。
- 第 4 项：`ZERO=0`——新增导出均有读者；`revealTarget` 的 null 分支由「只剩已删行」用例实走；未加无调用公开面、未重复校验上层不变量。
- 第 5 项：同一事实一处表示——页身份只在 `page-identity.js`，准入页并集只在 `admitted-pages.js`，可用文件只在 `localPath`，展示/重下路径只在 `relPath`，账目只在 fill 改一次并由 CSV 同源生成；改一处 `selectCardFile` 即同时命中卡片、预览与定位。
- 删除自检／共灭原文：`CASE select-gone card={"cards":true,"pages":true,"preview":true,"reveal":true} admittedAlive=true noAdmittedExport=true`；`CASE identity-gone cardSide={"cards":true,"pages":true,"preview":true,"reveal":true}`。

B06_M1_FIX_N: DONE 4 / PARTIAL 0
