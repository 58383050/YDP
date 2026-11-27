# B06 M1 施工整改 r1-B（E1／E7／E8）

- 依据：`artifacts/B06/review/B06-m1-build-first-r1.md`（PASS 24 / FAIL 12）；本单只治 E1／E7／E8，E2—E6 沿用 r1-A。
- 红→绿口径：先以探针/用例对旧实现取证，再实现，再复跑定向与全量。

## E1 生产入口契约（服务端侧）

- 红（旧契约拒绝卡片载荷）：`node $env:TEMP/b06-e1-red.mjs` → `request() -> 400 invalid_request`。
- 绿（同一载荷经卡片入口）：同命令第二行 `requestCard() -> created:true A/900 A.jpg`。
- 实现链：`src/server/download/routes.js:10` → `service.js:186 requestCard` → `service.js:123 resolveCardUnit`（命名与准入同源 `naming.js:25`、扩展名 `naming.js:48`）→ `domain.js:23 releasedCardOf` → `card-resolver.js:10`（只经瀑布流读面与平台适配器既有导出解析 URL）。
- 用例：`tests/integration/download/708-card-payload.test.js` 3 条（Y 站命名取 sourcePid 而非 workId／P 站按 pageKey 定页且扩展名一致／解析不到如实 400 且不落任务）。
- 前端 `api.js` 下载函数、`WaterfallPage.vue:361` 空实现、`TopBar.vue:148` 提示属 @B06-M2，本单未改；9 行改记 `待依赖 @B06-M2`（708/717/718/724/732/733/736/738/739）。
- 待裁定：`/api/library/redownload`（`library/routes.js:54-61`）仍回执 `triggered:true`。真实执行需向 `createLibraryServices` 注入下载执行器，但只读用例 `tests/integration/library/routes.test.js:75-77` 的夹具不注入任何 download 却断言 `triggered:true`；改如实回执即转红，故本单不动该端点，待裁定（允许改该用例，或接受执行器缺位时的既有回执）。

## E7 账目证据层

- `seq-obligations.md`：1339 B / 0 行 → **12557 B / 123 行**（36 seq / 70 句 / 39 义务候选）；`.json` 135 B → **16678 B**。
- 生成：`node tools/export-seq-obligations.mjs B06 --seq 708-739,1030-1031,1066,1070 --out … --json …` → `SEQ=0`（`artifacts/B04/fill.json` 仅 B04 315 行，无 B06 行）；按 §3-E7 以同一切句库 `tools/lib/obligations.mjs` 逐字取 `ledger/rules.jsonl` 补齐，表头已写明来源。
- `rows-b06-all.csv`：11010 B → **9869 B**（37 行不变）；36 行 `loc` 按 E8 后源码逐条校准；9 行 UI 义务改 `待依赖 @B06-M2`；719 保持 `已实现`。

## E8 service.js 单一职责

- 前：`service.js` 6202 B，同文件兼「生产默认装配」「面板/历史读模型」「请求→执行→中止」。
- 后：`service.js` 7328 B（请求/执行/中止与准入编排）；`domain.js` 2057 B（生产装配＋卡片解析注入）；`read-model.js` 456 B（panel/history）。
- 共灭：移走 `read-model.js` → 只剩 `panel()/history()` 失效；移走 `domain.js` → 只剩生产默认装配失效；请求/执行/中止不受影响。

## gate

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/download/*.test.js" "tests/integration/download/*.test.js"` | tests 70 / pass 70 / fail 0 |
| 全量 | `node --test --test-timeout=60000` | tests 1565 / pass 1564 / fail 0 / skip 1 |
| 体积 | 代码后缀 >20000 B | CODE_COUNT=0（main.js 19932 B） |
| 校验器 | verify-batch-plan／verify-schedule／verify-readers | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS ZERO-READER keys=1304` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract-fix-b.json` | `SNAPSHOT modules=282 seq=70/30 missing=2` |

## 五项自证

1. 功能完整：E1 卡片契约有 708 三条用例与红绿探针；E7 账目重生；E8 拆分完成；E2—E6 沿用 r1-A。redownload 待裁定，故本单计 PARTIAL。
2. 模块化：新文件按功能边界（读模型／生产装配／卡片解析）；无 `extends`；无新增模块级可变状态；download→waterfall/platform 为既有单向依赖。
3. 禁止补丁套补丁：卡片入口复用同一 `request` 准入，无第二套命名/校验；未改既有实现分支。
4. 禁止加不存在的判定：`requestCard` 由 HTTP 路由真实调用；`extensionOfUrl` 由卡片解析消费。
5. 修改空间：卡片解析只落在 `card-resolver.js` 一处，扩展名只落在 `naming.js` 一处。

B06_M1_FIX_B: DONE 2 / PARTIAL 1
