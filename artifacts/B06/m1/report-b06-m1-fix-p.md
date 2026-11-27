# B06 M1 整改 P 报告（依据：二审全量 r9 §5 根因表、§1／§2／§3）

- 日期：2026-11-24
- 范围：r9 的二条代码根因与一条账目根因；不重述需求。
- 结论：**DONE 3 / PARTIAL 0**。

## §0 根因逐条

| 根因 | 结论｜证据｜一句话 |
|---|---|
| 无键原图缺跨层版本归属 | **DONE**｜`src/server/platform/works/versions.js:10`（当前版本行唯一判定）、`src/server/download/service.js:99`（完成跳过按版本行）、`:158`（落盘登记 `versionId`）、`src/server/download/repository.js:63`（队列去重按版本行）、`src/server/waterfall/repository.js:58`（读面选档按版本行）；`tests/integration/download/721-keyless-version-local-complete.test.js:34`、`728-keyless-version-queue.test.js:19`、`736-keyless-version-current-file.test.js:10`；定向命令 3/3 pass｜同一版本事实贯通写入、队列、完成与预览，旧版文件不再按位置冒充当前版。 |
| 生产域返回面携带仅测试消费的能力 | **DONE**｜`src/server/download/domain.js:68`（返回六项，不含 `stop`）、`src/server/waterfall/domain.js:68`（返回不含 `recovery`；`:58` 的 `recoveryOf` 只注入 `order`）；`tests/integration/download/1066-pixiv-unknown-size.test.js:112`（键恰为六项）、`tests/unit/waterfall/756-recovery-fact-boundary.test.js:20`（`domain.recovery === undefined`）；`red-face-p.utf8.txt` fail 2，恢复后 3/3 pass｜生产读者仍在，仅测试出口删除。 |
| 账目双份、锚点未随码更新 | **DONE**｜`node D:/tmp/b06-fix-p/update-ledger-p.cjs` → `LEDGER_P_OK rows=36 csv=36`；`node D:/tmp/b06-fix-p/verify-ledger-p.cjs` → `ONLY_CSV []`／`ONLY_FILL []`／`FIELD_MISMATCHES 0`／`ANCHORS_BAD 0`；`D:/tmp/b06-fix-p/anchors-p.txt` 末行 `ANCHORS=113`｜`rows-b06-all.csv` 与 `fill.json` 的 36 行 `loc` 同源，113 锚逐行回读为实际出料行。 |

## §1 r9 失败项

| 项 | 结论｜证据｜一句话 |
|---|---|
| 721／728／736 无键换版（r9 §1） | **FIXED**｜`721-keyless-version-local-complete.test.js:34`（首版归首版行 `:72`、换版必建 `:81`、新版归新版行 `:89`）、`728-keyless-version-queue.test.js:19`（旧任务在跑时新版 `created:true` `:82`、两文件字节 `:99`—`:112`）、`736-keyless-version-current-file.test.js:10`（旧版不供预览 `:26`、定位 `:27`；当前版才供 `:31`—`:34`）；改前 `red-p.utf8.txt` `# tests 3 / # pass 0 / # fail 3`，改后 `# tests 3 / # pass 3 / # fail 0`｜旧任务与旧文件不再被当作当前版。 |
| 726／735 同根因联动（r9 §5） | **FIXED**｜`tests/integration/download/726-keyless-share-status.test.js:23`—`:25`（P 行带当前版本 id 后等键共享仍成立）、`tests/integration/download/726-cross-site-shared-status.test.js:61`；`tests/unit/download/735-*` 与 735 集成用例全绿（download 定向 70/70、unit 76/76）｜同画师跨站共享只借内容证据，不同版本各管各的。 |
| 755／756／1066 域返回面（r9 §2） | **FIXED**｜`1066-pixiv-unknown-size.test.js:112`（`domain` 键恰为六项）、`756-recovery-fact-boundary.test.js:20`（无 `domain.recovery`，`:21` `env.recovery.recoveryOf` 仍成立）；`red-face-p.utf8.txt` `# pass 1 / # fail 2`，改后 3/3｜零生产读者的 `stop`／`recovery` 从域返回面删除，测试改由同一工厂另建只读面。 |
| 账目单一索引（r9 §3） | **FIXED**｜`artifacts/B06/m1/rows-b06-all.csv` 行 2—37；`artifacts/B06/fill.json` 36 行；`anchors-p.txt` 113 锚；`verify-ledger-p.cjs` 四行输出如上｜36 行 `loc` 与 `fill` 完全一致，锚点指实际出料行。 |
| r9 仓外探针转仓内 | **DONE**｜`keyless-version-write.mjs` → `previewIsCurrent:true,taskCount:2`；`keyless-version-admitted.mjs` → `result:"versioned",versionIds:[2]`、第二任务 `created`；`keyless-version-inflight.mjs` → `KEYLESS_INFLIGHT={"first":1,"second":2,"created":true}`（r9 的 `task_exists` 失败点已消失；其末段未等第二任务完成即读预览，仓内 `728` 已等两任务完成并核对两文件）｜仓外三探针全部转为 `721`／`728`／`736` 三个仓内用例。 |

## §2 复跑与机检

| 命令／对象 | 实际输出 |
|---|---|
| `node --test "tests/integration/download/*.test.js"` | `tests 70 / pass 70 / fail 0`，exit 0（`t1-download-integration.txt`） |
| `node --test "tests/unit/download/*.test.js"` | `tests 76 / pass 76 / fail 0`，exit 0（`t2-download-unit.txt`） |
| `node --test "tests/integration/waterfall/*.test.js"` | `tests 67 / pass 67 / fail 0`，exit 0（`t3-waterfall-integration.txt`） |
| `node --test "tests/unit/waterfall/*.test.js"` | `tests 135 / pass 135 / fail 0`，exit 0（`t4-waterfall-unit.txt`） |
| 721／728／736 三新用例 | `tests 3 / pass 3 / fail 0`，exit 0（`t5-keyless-three.txt`） |
| 756 边界＋1066 生产链 | `tests 3 / pass 3 / fail 0`，exit 0（`t6-boundary.txt`） |
| `node --test tests/unit/waterfall/683-admitted-pages-co-death.test.js tests/unit/waterfall/683-admitted-pages-no-local-files.test.js` | `tests 4 / pass 4 / fail 0`，exit 0（`co-death.txt`） |
| `node tools/verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B06` / `verify-readers.mjs` | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1334`（`v1.txt`—`v4.txt`） |
| 单文件体积（12 后缀） | `CODE_FILES=795 COUNT=0 MAX=19992`（`size.txt`） |
| `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-fix-p/contract-p.json` | `SNAPSHOT modules=302 seq=74/36 missing=0 state=4`（`v5-contract.txt`） |
| `node D:/tmp/b06-second-r9/scan-domains.cjs` | `FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；`FILE_CYCLES=0 PATHS=[]`（`scan-domains-p.txt`） |
| 全量 `node --test` | 未跑：按派单由主控执行。 |

## §3 删除自检与共灭

| 项 | 证据 |
|---|---|
| 删除自检（版本归属） | 临时删除 `src/server/download/service.js:99`—`:103` 的「无键认同一版本行」分支 → `node --test 721-keyless-version-local-complete.test.js 728-keyless-version-queue.test.js`：`# tests 2 / # pass 1 / # fail 1`，721 报 `换版不得被旧版在盘文件短路`（`del-selfcheck.txt`）；恢复后 `sha256sum -c pre-del-hash.txt` 全 OK，复跑 `# tests 2 / # pass 2 / # fail 0`（`del-restore-green.txt`）。 |
| 共灭证据（本卡当前文件选择） | `tests/unit/waterfall/683-admitted-pages-co-death.test.js:27`—`:43`：移走本地选档数据源后 `cardsOf`／`previewFacts`／`revealTarget` 三输出同时失效，`admittedPagesOf` 原样成立；`:45`—`:71` 反向移走页身份时卡片四输出同时失效、准入页仍成立。实跑 4/4 pass（`co-death.txt`）。 |
| 原红态三用例 | 改前 `red-p.utf8.txt`：721／728／736 同红（`# tests 3 / # pass 0 / # fail 3`），证明三条用例先于实现失败；改后 `t5-keyless-three.txt` 3/3 pass。 |

## §4 自证（第 2—5 项）

- **第 2 项 模块化**：依赖单向——`waterfall/repository.js:14` 只 import `platform/works/versions.js:10` 的导出函数；`download/service.js` 通过 `:180` 的注入取 `versionIdOf`，不深引用版本仓储或瀑布内部字段；`page-identity.js:12` 只调 `versions.js` 导出的 `versionRows`。单一职责——移走「本卡当前文件选择」后 `cardsOf/pagesOf/previewFacts/revealTarget` 一起失效而准入页存活（`683-admitted-pages-co-death.test.js:27`—`:43`）；版本事实的「当前」判定只归 `versions.js`。组合优先——本次改动新增 `extends` 0；`rg '\bextends\b' src` 只命中存量 `src/server/library/rename-undo.js:6`（测试另有存量 `CountingSource`，不在本次改动）。状态纪律——`export-contract` 快照 `state=4`（`main.js:52`、`artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8`），本次未新增模块级可变状态（`latestVersionRows` 的 Map 是函数局部）。体积——`CODE_FILES=795 COUNT=0 MAX=19992`。
- **第 3 项 禁止补丁套补丁**：同一业务规则只有一处权威——「当前版本行」只在 `versions.js:10`，删除原 `repository.js` 的 `currentVersionRowsOf`；「两任务是否同一版本」只在 `version-identity.js:16`—`:17`；完成跳过、队列去重、读面选档都消费这两处，没有第二条比较或旁路；`waterfall/repository.js:58` 不再按本卡文件摘要自行推定当前版。账目也不是第二份事实：CSV 由 `fill.json` 同源写出（`update-ledger-p.cjs`），不是两份手工维护。
- **第 4 项 禁止无主判定**：本次删除 `download/domain.js` 的 `stop` 与 `waterfall/domain.js` 的 `recovery` 两个零生产读者返回项；`recoveryOf` 仍由 `waterfall/domain.js:58` 注入 `order`（生产读者），`versionIdOf` 仍由 `download/domain.js:64` 注入服务（生产读者）。新增导出均有调用方：`latestVersionRows`→`waterfall/repository.js:58`，`versionRows`→`page-identity.js:12`，`latestForPage`→`download/domain.js:65`；`version_id` 列由任务写入与本地完成/读面共同消费。未加不可达分支，未为「以后可能」写回退。
- **第 5 项 修改空间**：同一事实一处表示——版本行 id 只在 `work_version.id` 产生，任务行与本地文件行只存外键；「当前」只由 `latestVersionRows` 求一次；卡片、预览、定位都取 `selectCardFile` 的同一结果（`waterfall/repository.js:57`—`:91`）。本次改动集中在下载与瀑布读面 10 个源文件＋1 个迁移；新增用例 3 个文件，既有夹具与用例只补版本归属播种、不改断言；没有跨层铺开，也没有为兼容旧数据加分支。

B06_M1_FIX_P: DONE 3 / PARTIAL 0
