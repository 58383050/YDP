# B06 M1 整改 O 报告（依据：一审全量 r13 §2.7 根因表 R1—R4／§1.3／§2.1—§2.6）

- 日期：2026-11-24
- 范围：仅 r13 的 4 条代码根因与 1 条流程根因；不重述需求，不做方案推演。
- 结论：**DONE 5 / PARTIAL 0**。

## §0 根因逐条

| 根因 | 结论｜证据｜一句话 |
|---|---|
| R1 本卡当前本地文件的单一选择 | DONE｜`src/server/waterfall/repository.js:65`（唯一选择点）、`:71`—`:74`（内容身份：版本键或本卡实际字节摘要）、`:84`—`:87`（本卡在盘行优先）、`:89`—`:92`（三输出同一次裁决）；`tests/integration/download/726-keyless-share-status.test.js:27`—`:30`、`tests/integration/download/736-keyless-current-file.test.js:33`—`:37`、`:91`—`:95`、`tests/integration/download/736-selection-parity.test.js:54`—`:55`｜删去有键／无键两条并列判定，无键形态不再整段跳过 `present` 与跨站等键共享。 |
| R2 页身份编码的唯一权威 | DONE｜`src/server/waterfall/admitted-pages.js:7`（import `clusterKey`）、`:24`（唯一编码调用）；`tests/unit/waterfall/683-page-identity-encoding.test.js:9`—`:15`｜删除自拼的 `workId|pageKey`，准入页并集改用既有唯一编码。 |
| R3 准入页并集的单一出口 | DONE｜`src/server/waterfall/domain.js:48`（`repository` 合成读面）、`:68`—`:73`（返回对象不再含同名顶层键）；`tests/unit/waterfall/683-admitted-pages-co-death.test.js:23`—`:24`；`tests/integration/waterfall/_waterfall-fixture.js:101` 别名删除，5 处用例改取 `env.repository.admittedPagesOf`｜零生产读者的第二出口与测试专用别名一并删除。 |
| R4 内容摘要的唯一算法 | DONE｜`src/server/library/content-key.js:5`—`:11`（摘要工厂与整包摘要）、`src/server/download/writer.js:6`、`:35`（流式复用同一工厂）；`tests/unit/download/728-content-key-algorithm.test.js:20`、`:27`、`:31`、`:39`—`:41`｜`writer.js` 不再另建 `createHash`；新增用例钉住 md5 值并证明流式与整包同键。 |
| R5 审核期候选不可界定 | DONE｜本报告末行为最后一次写盘；`src/`／`tests/`／`fill.json`／`rows-b06-all.csv` 的最大 mtime＝`2026-11-24 22:19:05`，早于本报告落盘｜报告末行后不再触碰代码、用例、账目；如需再改另开整改单。 |

## §1 r13 失败项逐条

| 项 | 结论｜证据｜一句话 |
|---|---|
| 726 无键形态共享（§2.1） | FIXED｜`tests/integration/download/726-keyless-share-status.test.js:27`—`:30`｜P 版本行无键、本卡文件已删但摘要与他站在盘文件全等 → `downloaded`，本卡 `relPath` 仍是本卡路径。 |
| 736 无键形态当前文件（§2.1） | FIXED｜`tests/integration/download/736-keyless-current-file.test.js:33`—`:37`、`:91`—`:95`｜两行并存取在盘行；外部删除后重下成功立即回到 `downloaded`，预览／定位同指新文件。 |
| I4 有键／无键同判定（§2.5） | FIXED｜`tests/integration/download/736-selection-parity.test.js:50`—`:55`｜同一组两行输入，两条路径的 `state/present/relPath/preview/reveal` 五项全等。 |
| I1 改动完备（§2.2） | FIXED（本单口径）｜本报告的全部写面＝`src/` 5 文件、`tests/` 11 文件、账目 2 文件、本报告 1 文件；新增与改写用例均在 §0／§1 列名｜申报集即实际写集；落末行后冻结。 |
| 页身份编码重复（§2.6.6 a／§2.8） | FIXED｜`admitted-pages.js:7`、`:24`｜第二处编码删除。 |
| domain 双出口／零生产读者（§2.8） | FIXED｜`domain.js:48`、`:68`—`:73`；`683-admitted-pages-co-death.test.js:24`｜公开面只剩 `repository.admittedPagesOf` 一处。 |
| 内容摘要双算法（§2.6.2／§2.8） | FIXED｜`content-key.js:5`—`:11`；`writer.js:6`、`:35`｜`writer.js:36` 的私有 md5 删除，算法只在 `content-key.js`。 |

## §2 账目

| 核对 | 结论与原始输出 |
|---|---|
| 单一索引 | `node D:/tmp/b06-fix-o/gen-ledger-o.cjs` → `LEDGER_OK rows=36 anchors=113`（`D:/tmp/b06-fix-o/ledger-o.txt`）；`fill.json` 与 CSV 同源写出。 |
| 字段一致 | `node D:/tmp/b06-fix-m/verify-ledger.cjs` → `ONLY_CSV []`／`ONLY_FILL []`／`FIELD_MISMATCHES 0 KEYS 36 36`（`verify-ledger-o.txt`）。 |
| 锚点回读 | 726/736 → `waterfall/repository.js:65`、`:84`、`:92`、`:124`；716/730 → `download/writer.js:17`；1066 → `download/writer.js:29`；728/716/726 → `library/content-key.js:5`；738 → `repository.js:84`。 |

## §3 复跑与机检

命令与原始末行均在 `D:/tmp/b06-fix-o/`。

| 命令／对象 | 原始结果 |
|---|---|
| 红态：新增＋改写的 6 个用例文件 | `# tests 9 / # pass 2 / # fail 7`，exit 1（`red-o.txt`） |
| 绿态：同 6 个文件 | `# tests 10 / # pass 10 / # fail 0`，exit 0（`green-o.txt`） |
| 定向六目录（waterfall／download／similarity） | `# tests 453 / # pass 453 / # fail 0`（`targeted-o.txt`） |
| 全 unit＋integration | `# tests 1555 / # pass 1554 / # fail 0 / # skipped 1`，exit 0（`unit-integration-o.txt`） |
| `verify-batch-plan` / `verify-schedule` / `verify-batch-table B06` / `verify-readers` | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1333`（`validators-o.txt`） |
| 单文件体积（12 后缀） | `CODE_FILES=792 COUNT=0 MAX=19992`（`size-o.txt`） |
| `export-contract` | `SNAPSHOT modules=302 seq=74/36 missing=0 state=4`（`contract-o.txt`） |
| 依赖扫描 | `FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；`FILE_CYCLES=0 PATHS=[]`（`scan-domains-o.txt`） |
| 删除自检 | 删 `repository.js:74` 的无键内容身份 → `726` 单红、736 两支仍绿：`# tests 4 / # pass 3 / # fail 1`；恢复后哈希 `72AFB34D…F3`＝改前（`delcheck-o.txt`） |

## §4 自证（第 2—5 项）

- 第 2 项：依赖单向——`admitted-pages.js` 只 import `similarity/cluster.js` 的纯函数（`order.js`／`view.js` 已同向消费）；`repository.js` 不反向依赖 download。单一职责——移走本地选档，`cardsOf/pagesOf/previewFacts/revealTarget` 四输出共灭而准入页并集存活，原文见绿态 `683-admitted-pages-co-death.test.js:39`—`:42`、`:66`—`:70`；新增 `extends` 0（`rg` 仅命中存量 `rename-undo.js:6`）；`state=4`；体积 `COUNT=0`。
- 第 3 项：同一权威——当前本地文件只有 `selectCardFile`（`repository.js:65`）一处；内容摘要只有 `createContentHash`（`content-key.js:5`）一处；页身份编码只有 `clusterKey`，准入页通过 `domain.js:48` 单一合成；旧的两分支判定、`writer.js` 私有 md5、`domain.js` 顶层重复键均已删除，不是并列新增。
- 第 4 项：无新增公开面；删除唯一的零生产读者 `domain.admittedPagesOf`；未加不可达分支、未为「以后可能」写回退；新用例全部消费既有导出。
- 第 5 项：同一事实一处表示——本卡文件只在 `selectCardFile`；摘要只在 `content-key.js`；页身份编码只在 `clusterKey`；准入页并集只经 `repository` 一个出口；账目只在 `fill.json` 改一次并由 CSV 同源生成。
- 共灭证据：`683-admitted-pages-co-death.test.js` 三用例全绿（`local selection gone` 时卡片四输出全红、准入页原样；`identity gone` 时卡片四输出全红、准入页原样）；卡片模块导出面断言仍为 `cardsOf/pagesOf/previewFacts/revealTarget` 四项。

B06_M1_FIX_O: DONE 5 / PARTIAL 0
