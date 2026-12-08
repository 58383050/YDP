# CLOSING-30 整改 r1（BATCH=B04 / SEQ=239）

基线：`b3664b9`。整改对象：`artifacts/closing-30/review.md` 的 F-01 至 F-08 与全量门禁 2 条失败。
交付方式：用例（红）→ 实现（绿）→ 全量回归。**未提交 git。**

## 结论

- F-01 至 F-08 全部关闭；新增 6 个整改回归测试文件（13 条用例，覆盖 135/136/137/139/140/141/142/203/211），另加 1 个全量门禁回归文件（832，1 条用例）。
- 红态取证：11 个变异点全部 `RED_OK`（见下表），恢复后定向 27/27、restore 24/24、attribution 7/7 通过。
- 全量串行：`node --test --test-concurrency=1 --test-reporter=tap` → **2947 tests / 2946 pass / 0 fail / 1 skipped**，`FULL_EXIT=0`，`duration_ms 976160.3535`（日志 `artifacts/closing-30/rem-r1-full-tap.log`）。
- 门禁：`CODE_COUNT=0`（1523 个代码文件，最大 19926 B）；四支校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`。

## 逐项整改

### F-01 · 同轮 Y 续跑改写冻结边界（seq 135）

根因：每次成功取数都用新响应首条重建边界；续跑时新到的 9004 会覆盖首轮冻结的 9003。

- 事实构造改为沿用既有边界/游标/已处理位置：`src/server/crawl/source-progress.js:24`（`previous?.boundary ?? ...`）、`src/server/crawl/fetch-facts.js:21`（`fetched` 传入 `previous`）。
- Y 行只从同一组真实事实取游标与边界：`src/server/crawl/source-progress.js:169-170`（`sharedOf`，任一 UID 缺事实即未知，不挑一条冒充全部）。
- “遍历结束”必须有真实目录依据：`src/server/platform/works/record-fetcher.js:101` 对 D/Y 设 `fullCatalog`；`src/server/platform/adapters/yandere.js:68/81/105` 按 `pid` 逐页取到短页为止，整页重复判 `read_failed`，不再把一页 20 条当全部目录。
- 用例：`tests/integration/crawl/135-y-resume-boundary.test.mjs:39`「135 同轮 Y 续跑保留冻结边界：新响应首条 9004 不改写本轮边界 9003」；`:79`「135 Y 整账号目录分页取全：21 条记录打两页（第二页短页）后才有遍历结束依据」。

### F-02 · 部分 Pixiv UID 被解释为整来源结论；未发请求标列表证据（seq 137/139/140/142）

根因一：聚合只看“已有事实”的子集，42 的 404 被当成整来源 `all_404`，43 从未请求却消失于结论。
根因二：无授权在出网前失败时，失败事实仍固定写 `profile_all`。
根因三：候选 ID 已到达、逐作品详情在途时，事实要等全部详情返回才写，页面整段显示未知。

- UID 全集＝真实账号行 ∪ 事实键，缺观测的 UID 保留 `null` 位：`src/server/crawl/source-progress.js:50-67`。
- 聚合只在全部 UID 都有观测时给整来源结论；部分观测＝`pending`，且不带原因/证据；证据只在整组都真实到达 `profile/all` 时给出：`src/server/crawl/source-progress.js:103-121`。
- 逐 UID 三态只认真实观测；未请求＝`pending`，列表 404＝`dead`（不写注销）：`src/server/crawl/source-progress.js:125-137`。
- 未发请求的失败保留具体原因（`no_credential`），证据为 `null`：`src/server/crawl/engine.js:49`、`src/server/crawl/fetch-facts.js:28-32`。
- 候选 ID 列表一到即写事实（候选总数/已处理 0），不等逐作品详情：`src/server/crawl/engine.js:192-195`、`src/server/crawl/fetch-facts.js:14-20`。
- 多 UID 的候选/已处理只在全部 UID 都有整数事实时求和，否则整体未知：`src/server/crawl/source-progress.js:87-99`、`:178-179`。
- 用例：`tests/integration/crawl/137-pixiv-partial-observation.test.mjs:57`（42 已观测 + 43 未观测 → `pending`，候选/已处理 `null`）；`:84`（无授权 → `no_credential` + 证据 `null`）；`:107`（候选先到 → 2/0、`unfinished`）；`:138`（一个 UID 走完、另一个仍在取数 → 整体不得完成/满进度）。

### F-03 · 逐页统计把返回条数充作已知页总数（seq 203）

根因：`pages.length` 直接充作分母，基本详情已给的 `pageCount=5` 被忽略，4 条响应写成 4/4。

- 分母只认基本详情的真实页数，缺失才退回响应条数：`src/server/platform/works/record-fetcher.js:31-36`（`declaredPages` → `pagesTotal = declaredPages ?? pages.length`）。
- 有效详情判据不变，仍要求页数/必要信息全等：`src/server/platform/works/record-fetcher.js:37-39`。
- 用例：`tests/integration/crawl/203-page-info-fetcher.test.mjs:16`「203 基本详情 5 页、逐页只回 4 条：pageInfo 为 4/5，基本详情 1、有效详情 0」——走真 Pixiv 适配器、真记录获取器、真引擎、真任务视图。

### F-04 · Y 已检查的既有作品消失于检查数（seq 136）

根因：`revisited` 在候选登记之前提前返回，第二轮复查同一作品时 `checked` 变成 `null`。

- 候选登记移到 `revisited` 判定之前，复查作品仍留在“实际检查”里；跳过配对仍只看成功回执：`src/server/crawl/engine.js:83`（`submitCandidate`）、`:89-94`（`revisited` 提前返回）。
- 用例：`tests/integration/crawl/136-y-recheck-count.test.mjs:11`「136 Y 第二轮复查同一作品：实际检查 1、筛选后保留 0，两项均已知」。

### F-05 · P 成果卡初次挂载在真实浏览器抛异常（seq 211）

根因：`pixiv` 默认 `null` 时 `v-if` 只留注释节点，`mounted` 把 `$el` 交给 `ResizeObserver.observe`，浏览器抛 `parameter 1 is not of type 'Element'`；同时窄屏判断取错元素，1264 px 仍判为窄屏。

- 根元素加 `ref="root"`；挂载/卸载/数据变化统一走 `attach`/`detach`：`src/web/dashboard/PixivKpiCards.vue:8`、`:59-75`。
- `attach` 在无真实根节点、已观察、已监听时直接返回；测量与观察只认 `$refs.root`：`src/web/dashboard/PixivKpiCards.vue:77-106`。
- 窄屏只在宽度 > 0 且 < 560 时成立，1264 px 不再误判：`src/web/dashboard/PixivKpiCards.vue:32`、`:103-106`。
- 用例：`tests/unit/web/211-pixiv-kpi-mount.test.js:28`（`pixiv:null` + `nodeType:8` 不抛、不 observe）；`:54`（数据到达后观察真实根元素，1264 px 不窄、400 px 窄，卸载断开）；`:96`（`data-narrow` 与 KpiCard 同步）。

### F-06 · 新文件混置独立任务与成果职责（最高要求 2）

按调用面拆开共灭边界：

- P 详情事件事实独立：`src/server/crawl/pixiv-detail-fact.js:5`；engine 只在 `p_valid_detail` 事件处消费（`src/server/crawl/engine.js:203-211`）。移走来源进度投影，该事件与最近一轮有效详情统计仍成立。
- 取数阶段事实写入独立：`src/server/crawl/fetch-facts.js:7-33`；engine 只编排写入时机（`src/server/crawl/engine.js:192-202`）。
- 来源进度投影独立为纯函数：`src/server/crawl/source-progress.js:1-6`（不读库、不联网、不写状态）。
- 画师终止移出 engine：`src/server/crawl/abort-artist.js:9-21`，engine 只保留装配入口（`src/server/crawl/engine.js:346`）。
- 成果 KPI 词汇独立：`src/web/dashboard/pixiv-kpi-labels.js:3`；任务进度/状态/详情用词留在 `src/web/dashboard/source-labels.js:37-103`。消费方分别为 `PixivKpiCards.vue:30` 与 `TaskSourceProgress.vue:62`、`TaskLastRound.vue:65`。
- 拆分同时消除单文件超限风险：`engine.js` 19418 B，全仓最大 19926 B。

### F-07 · 新增无外部产品调用方的导出（最高要求 4）

- `candidatePercent` 改为文件内私有：`src/server/crawl/source-progress.js:140`（仅 `:180` 调用，无导出）。
- `SOURCE_TRAVERSAL`/`SOURCE_AGGREGATE`/`UID_STATE`/`SOURCE_REASON`/`SOURCE_EVIDENCE`/`PIXIV_IMPACT` 改为文件内常量：`src/web/dashboard/source-labels.js:37/43/51/57/70/72`，只经 `sourceFieldText`/`uidStateText`/`pixivImpactText` 对外。
- `SOURCE_UID_STATES` 保留导出，因为组件真实消费（`TaskSourceProgress.vue:35/62/86/110`）；`PIXIV_KPI_LABELS` 移到有真实产品读点的独立模块（`PixivKpiCards.vue:30/100`）。
- 复核：`rg -n "PIXIV_KPI_LABELS|SOURCE_TRAVERSAL|...|candidatePercent" src tests/unit` 中，前六项已无导出声明；`verify-readers.mjs` → `PASS ZERO-READER keys=2078`。

### F-08 · 生产任务路由缺失画师账号（seq 139/140/141）

根因：生产装配只注入画师名，`createTaskView` 用默认 `accountsOf=() => []`，逐 UID 读面恒空、有 UID 的画师被误判 `no_uid`。

- 生产装配注入真实账号行：`src/server/crawl/dashboard-services.js:17`（`accountsOf: (artistId) => identity.listAccounts(artistId)`）。
- 装配链：`src/server/http/routes.js:201-208` → `src/server/crawl/task-routes.js:91-96` → `src/server/crawl/task-view.js:29/132`。
- 诊断侧同源注入，避免第二套读面：`src/server/wiring/log-domain.js:21`。
- 用例：`tests/integration/crawl/139-task-account-wiring.test.mjs:43`（经 `createDashboardServices` 产出的 GET handler：43 未取数时仍出现且聚合 `pending`，完成后两 UID 均 `active`、候选/已处理 2/2）；`:86`（无 UID 画师 → `no_uid`、UID 行空）。

## 全量门禁 2 条失败

### 1) `reception.test.js:75` / `sup-06-coop-review-unique.test.js:9`

根因：画师面板排序走 Windows 宿主助手（`powershell` + Shell 自然序）；全量串行时进程创建失败，`createNameOrder` 的 Promise 直接拒绝，`GET /api/artist-panel` 变 500，两个用例在读取 `societies`/`counts.total` 时遇到未定义。这是运行环境下的真实可达路径，不是用例断言错误。

- 修复：宿主助手不可用时退回本文件进程内自然序，读取面保持可用：`src/server/artist-panel/name-order.js:78-79`。
- 回归：`tests/unit/b12/832-name-order-host-fallback.test.mjs:6`（`PATH=''` 使 `powershell` 解析失败，排名仍完整且唯一）。
- 复跑：两文件定向 **7 tests / 7 pass / 0 fail**；全量串行 0 fail。

### 2) `tests/integration/restore/809-restore-composite-download.test.js`

根因：夹具卸载只等任务行变为终态，但执行器的 `finally` 在状态落库之后才调用 `onTaskSettled`（会查库）；同时 `until` 的 800 次 `setImmediate` 会在 sharp 线程池完成前耗尽轮次，导致 `db.close()` 后仍有异步查库，报 `database is not open`（unhandledRejection）。

- 夹具等执行器真正空闲：`tests/integration/restore/_fixture.js:52`、`:105-107`、`:112-117`（`observeActivity` + `activeCount() === 0`）。
- `until` 每 10 轮让出一次真实时间，给线程池 I/O 完成机会：`tests/integration/restore/_fixture.js:24-30`。
- 复跑：809 单独 10/10 通过；`tests/integration/restore` 全目录 **24/24 pass**；全量串行 0 fail。

## 红 → 绿证据

`node artifacts/closing-30/_red-check.mjs` 逐条把修复点退回旧行为、跑对应回归用例、再恢复源文件，实际输出：

| 变异点 | 结果 |
|---|---|
| F-01 冻结边界 | `RED_OK ... exit=1 not_ok=1` |
| F-01 Y 整目录 | `RED_OK ... exit=1 not_ok=1` |
| F-02 部分 UID 聚合 | `RED_OK ... exit=1 not_ok=2` |
| F-02 无授权证据/原因 | `RED_OK ... exit=1 not_ok=1` |
| F-02 无授权证据 | `RED_OK ... exit=1 not_ok=1` |
| F-02 候选先到 | `RED_OK ... exit=1 not_ok=1` |
| F-03 已知页总数 | `RED_OK ... exit=1 not_ok=1` |
| F-04 复查计入检查数 | `RED_OK ... exit=1 not_ok=1` |
| F-05 挂载不 observe 注释节点 | `RED_OK ... exit=1 not_ok=2` |
| F-08 生产账号接线 | `RED_OK ... exit=1 not_ok=1` |
| F-08 排序助手回退 | `RED_OK ... exit=1 not_ok=1` |

恢复后定向复跑：

- CLOSING-30 相关 12 个测试文件：`# tests 27 / # pass 27 / # fail 0`。
- restore 目录：`# tests 24 / # pass 24 / # fail 0`。
- attribution 两文件：`# tests 7 / # pass 7 / # fail 0`。

## 门禁结果（实际命令与实际输出）

| 门禁 | 命令 | 结果 |
|---|---|---|
| 全量串行 | `node --test --test-concurrency=1 --test-reporter=tap` | `tests 2947 / pass 2946 / fail 0 / skipped 1`，`FULL_EXIT=0`，`duration_ms 976160.3535` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File`（按代码扩展名过滤） | `CODE_COUNT=0`；`MAX=19926`；`FILES=1523` |
| 分批计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| 批次表 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`；已实现 290 / 未实现 1 / 待依赖 24 |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2078`，exit 0 |
| 需求包 | `python -B .../核查R275.py --zip ...` | `PASS_PACKAGE_CHECKS_ONLY`，files 102，G 536，nonG 572 |

## seq 对照

| seq | 对应问题 | 实现位置 | 可运行证据 |
|---:|---|---|---|
| 135 | F-01 | `source-progress.js:24`、`fetch-facts.js:21`、`record-fetcher.js:101`、`yandere.js:68/81/105` | `135-y-resume-boundary.test.mjs:39/79` |
| 136 | F-04 | `engine.js:83/89-94` | `136-y-recheck-count.test.mjs:11` |
| 137 | F-02 | `source-progress.js:50-67/91-98/103-121`、`fetch-facts.js:14-32`、`engine.js:192-199` | `137-pixiv-partial-observation.test.mjs:57/84/107/138` |
| 139/140/141 | F-02、F-08 | `dashboard-services.js:17`、`task-routes.js:91-96`、`task-view.js:29/132` | `139-task-account-wiring.test.mjs:43/86`；`137-...test.mjs:57` |
| 142 | F-02 | `source-progress.js:87-99/178-179` | `137-...test.mjs:138` |
| 203 | F-03 | `record-fetcher.js:31-36` | `203-page-info-fetcher.test.mjs:16` |
| 211 | F-05、F-06 | `PixivKpiCards.vue:8/59-106`、`pixiv-kpi-labels.js:3` | `211-pixiv-kpi-mount.test.js:28/54/96` |

账目状态不变：上述 seq 在 `artifacts/B04/fill.json` 与验收矩阵中已为「已实现」；本轮新增用例是同一义务段的补充证据，不新增/不改变任何 seq 终态。`fill.json`、`rule-table.md`、验收矩阵的现有修改来自本 CLOSING-30 施工批的既有回填，本轮整改未再改动这三份账目。

## 五项判据表态

1. **功能完整**：F-01 至 F-08 每条都有落地位置与可运行证据；11 个变异点全部红态可复现，恢复后定向 27/27；全量 2947 tests、0 fail。未交付项：无（本轮范围为整改，不新增 seq）。
2. **模块化**：按调用面拆出 `source-progress.js`（纯投影）、`fetch-facts.js`（取数事实）、`pixiv-detail-fact.js`（P 详情事件）、`abort-artist.js`（画师终止）、`pixiv-kpi-labels.js`（成果词汇）；依赖单向、经导出函数装配，无新增 `extends`、无新增 `@state-holder`；`CODE_COUNT=0`（最大 19926 B）。
3. **禁止补丁套补丁**：每个业务事实只有一个权威实现——边界/游标在 `source-progress.js` 的事实构造，失败证据在 `fetch-facts.js`，页分母在 `record-fetcher.js`，账号装配在 `dashboard-services.js`；未加覆写层、兼容层或第二套读写路径。
4. **禁止给不存在的东西加判定**：删除了无产品读点的导出（F-07）；未新增无调用方的公开面；未对上层已保证的不变量重复校验；未写不可达分支（Y 分页、排序回退、观察器守卫均为真实可达路径）。
5. **必须留下良好的修改空间**：同一事实不在多处表示（状态键/数值由服务端产出，用词只在 `source-labels.js`/`pixiv-kpi-labels.js`）；F-06 拆分后，修改任务进度、成果 KPI、P 详情事件、画师终止互不牵动；单文件均在 20 KB 以内。

## 逐项对第 2—5 项自证

- F-01：纯函数事实沿用旧值，无新依赖/状态/导出；权威只在 `source-progress.js`；未加旁路；分页结束只在真实短页后成立。
- F-02：聚合/求和/证据集中在 `source-progress.js` 与 `fetch-facts.js`，无第二套判定；未请求不产生证据；未知保持 `null`。
- F-03：分母只在 `record-fetcher.js` 一处决定；无重复校验；缺失页总数时如实退回响应条数，不是回退分支。
- F-04：候选登记只有一个入口，复查与新增共用；未新增写路径；不改变发布去重口径。
- F-05：组件只保留一套挂载/卸载逻辑；无新全局状态；观察器守卫对应真实注释节点路径；1264 px 反例已覆盖。
- F-06：拆分按共灭边界执行，移走任一问题只失效其输出；无 `extends`；无新增模块级可变状态。
- F-07：只删无产品读点的导出，保留 `SOURCE_UID_STATES` 等真实消费面；未新增“以后可能”用到的 API。
- F-08：账号只经组合根注入，任务视图不 import 身份域；生产与诊断共用同一身份源；无 UID 时如实 `no_uid`。
- 全量门禁：排序回退与夹具空闲等待都是真实可达路径的最小修复；未改产品业务规则；未放宽任何门禁阈值。

## 变更文件（本 CLOSING-30 候选，含前置施工）

- 服务端：`src/server/crawl/source-progress.js`、`fetch-facts.js`、`pixiv-detail-fact.js`、`abort-artist.js`、`engine.js`、`dashboard-services.js`、`task-routes.js`、`task-view.js`、`counters.js`、`task-event-repository.js`、`scheduler.js`、`results.js`、`src/server/platform/works/record-fetcher.js`、`src/server/platform/adapters/yandere.js`、`src/server/artist-panel/name-order.js`、`src/server/wiring/log-domain.js`。
- 前端：`src/web/dashboard/PixivKpiCards.vue`、`pixiv-kpi-labels.js`、`source-labels.js`、`KpiCard.vue`、`ResultsPage.vue`、`TaskLastRound.vue`、`TaskSourceProgress.vue`、`labels.js`。
- 测试：`tests/integration/crawl/135-y-resume-boundary.test.mjs`、`137-pixiv-partial-observation.test.mjs`、`203-page-info-fetcher.test.mjs`、`136-y-recheck-count.test.mjs`、`139-task-account-wiring.test.mjs`、`tests/unit/web/211-pixiv-kpi-mount.test.js`、`tests/unit/b12/832-name-order-host-fallback.test.mjs`、`tests/integration/restore/_fixture.js`。
- 取证脚本：`artifacts/closing-30/_red-check.mjs`、全量日志 `artifacts/closing-30/rem-r1-full-tap.log`。

## 最终表态

- 判据 1 功能完整：**成立**。F-01 至 F-08 均有 `文件:行`、用例名与命令输出；全量 2947 tests / 0 fail。
- 判据 2 模块化：**成立**。按共灭边界拆分，依赖单向，无新增 `extends`、无未登记状态，`CODE_COUNT=0`。
- 判据 3 禁止补丁套补丁：**成立**。每个事实只有一处权威实现，无覆写/旁路/兼容层。
- 判据 4 禁止给不存在的东西加判定：**成立**。删除无产品读点导出，未新增无调用方公开面或不可达分支。
- 判据 5 必须留下良好的修改空间：**成立**。同一事实单一表示，拆分后各问题可独立修改，文件均在 20 KB 内。

`CLOSING30_REM_R1: READY_FOR_REVIEW`

**未执行 `git commit` / `git push`。**
