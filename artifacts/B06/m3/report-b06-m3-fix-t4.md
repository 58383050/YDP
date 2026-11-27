# B06 M3 整改 T4 交付报告

针对 Codex B06 M3 复审 r4（`artifacts/B06/review/B06-m3-build-second-r4.md`，结论 `PASS 1 / FAIL 2`；F09 已闭合）剩余 2 项根因（F01、F02）完成闭环整改与全量门禁复验。

## 1. 剩余 2 项根因闭环与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r4-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 750：`artist-race` 与 `refresh-race` 切画师并发竞态丢弃迟到响应） | 1. **`loadView` 单调代次守卫**：`src/web/waterfall/WaterfallPage.vue:114,153–157,240–248` 新增 `viewEpoch: 0`；每次 `loadView()` 递增 `const epoch = ++this.viewEpoch`，并在请求返回后校验 `epoch !== this.viewEpoch \|\| !this.applyView(payload)` 早退（不提交 `items`、不写 `setWaterfallView`、不调用 `persistAnchor`、不改 `state`/滚动）；`watch.viewingArtistId()` 捕获异常时同样仅在当前 `epoch` 未过时才写入 `refreshError`。<br>2. **`refresh-channel` 视图所有权守卫**：`src/web/waterfall/WaterfallPage.vue:197` 向 `createRefreshChannel` 注入 `viewTokenOf: () => this.viewEpoch`；`src/web/waterfall/refresh-channel.js:14,29–42,52` 在发起请求前快照 `ownerViewId = view().viewId`、`ownerVersion = view().version` 与 `ownerToken = viewTokenOf()`，响应返回或异常回落时只要 `view().viewId !== ownerViewId \|\| viewTokenOf() !== ownerToken \|\| payload.version < view().version` 即返回 `'superseded'`，绝不用旧视图响应或报错覆盖新画师视图与锚点。 | `review-r4-probes.mjs refresh-race`：`{"queries":["artistId=1",{"strict":null,"viewId":"wf-1-...","artistId":1},"artistId=2"],"newer":{"scope":2,"viewId":"wf-2-...","version":1,"artists":[2]},"refreshResult":"superseded","final":{"scope":2,"viewId":"wf-2-...","version":1,"artists":[2]},"persisted":["11","22"]}`（旧画师 `wf-1` 更高 `version=2` 响应被判定 `superseded` 丢弃）；`artist-race` 探针因旧响应被丢弃不再写入第 2 条锚点（`until(persisted.length===2)` 超时退出），且新增仓内集成用例 `tests/integration/cover/750-reopen-artist-recovery.test.js`（`750 F01 快速切画师并发竞态下丢弃旧画师迟到响应，不覆盖新画师视图与锚点`）直接并发校验 `loadView` 竞态、`refresh` 高版本返回 `superseded` 与失败不污染提示（PASS）。 |
| **F02**（seq 746/750：`port-pool` 合用资格判定 + `handle.promote('preview')` 驱动在途 `background` 封面升档） | 1. **合并重复端口资格判定**：`src/server/platform/port-pool.js:122–134,226–233` 抽取单一共享函数 `portAvailableForTask(s, task, at = now())`，由 `eligible()` 与 `hasEligiblePort()` 共用同一处合格/冷却/账号匹配规则。<br>2. **原池排队句柄升档**：`src/server/platform/port-pool.js:235–261` 在 `acquire()` 返回句柄新增 `promote(tier)`：仅当 `TIERS.has(tier)`、等待者仍在 `waiters` 且新优先级严格优于当前（复用 `rankOf` 比较，禁止降级或无效参数）时更新 `waiter.task = { ...waiter.task, tier }` 并调用 `arbitrate()`。<br>3. **在途 `background` 封面升档贯通**：`src/server/cover/fetcher.js:30–48,97,138,150–159` 在 `withPool`/`fetchFromRemote`/`fetchCover` 透传 `onWaiter` 回调，入池后注册 `(tier) => handle.promote?.(tier)`；`src/server/cover/generator.js:111–147,199–206` 为 `inflight` 记录保存 `poolTier` 与 `promote` 引用，在 `runSingle` 命中已存在 `inflight`（`getCover`）与 `schedule` 收到 `visible`/`imminent` 列表时，经 `promoteEntry(entry, 'preview')` 立即升档为 `'preview'`（覆盖入池前升档与入池等待中升档两种时序）。 | `review-r4-probes.mjs pool-promote`：`{"beforeRelease":{"qualified":true,"tier":["background","background"],"accepted":[],"timers":0},"finalTier":["background","background"],"finalAccepted":[1,2],"finalRetries":0}`（先入池的 `background` 任务 1 被可见排程/`getCover` 升档为 `preview`，释放槽位后严格先于排队在前的 `2` 获准）；新增仓内用例 `tests/integration/cover/746-pool-promote-tier.test.js`（PASS）；同时复跑 `backlog`/`purge-scroll`/`artist`/`pool-busy`/`ready-inflight`/`anchor` 探针全部 exit 0 通过。 |

## 2. 13 seq 逐条对照表（校准自 `artifacts/B06/fill.json` 与 `artifacts/B06/m3/rows-b06-m3.csv`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 69 | G-CAND-75 | `src/server/platform/ui-pref-catalog.js:14; src/server/crawl/task-routes.js:49; src/server/preview/cache.js:23; src/web/shell/SettingsDialog.vue:197` | `tests/integration/preview/69-hd-cache-max-bytes.test.js; tests/integration/preview/preview-cache.test.js` | 已实现 |
| 79 | G-CAND-85 | `src/server/platform/ui-pref-catalog.js:17; src/server/cover/cache.js:33` | `tests/unit/preview/79-no-custom-cache-dir.test.js` | 已实现 |
| 740 | GM-120 | `src/server/cover/routes.js:27; src/web/waterfall/cover-api.js:4; src/web/waterfall/WaterfallCard.vue:21` | `tests/unit/cover/740-offline-placeholder-keeps-card.test.js` | 已实现 |
| 741 | GM-139 | `src/server/cover/cache.js:64; src/server/cover/cache.js:130; src/server/preview/cache.js:23` | `tests/integration/cover/741-cover-long-term-cache.test.js` | 已实现 |
| 742 | GM-147 | `src/server/cover/fetcher.js:55; src/server/cover/fetcher.js:150; src/server/platform/adapters/pixiv.js:19` | `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js` | 已实现 |
| 743 | GM-149 | `src/server/cover/routes.js:43; src/web/waterfall/CardContextMenu.vue:21; src/web/waterfall/cover-api.js:38` | `tests/integration/cover/743-purge-artist-only.test.js` | 已实现 |
| 744 | GM-211 | `src/web/waterfall/WaterfallCard.vue:11; src/web/waterfall/WaterfallCard.vue:168; src/web/waterfall/layout-model.js:33` | `tests/unit/cover/744-masonry-layout-stability.test.js` | 已实现 |
| 745 | GM-229 | `src/server/cover/generator.js:226; src/server/cover/generator.js:179` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/fetcher.js:30; src/server/cover/generator.js:149; src/server/cover/generator.js:187; src/server/platform/port-pool.js:235; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js; tests/integration/cover/746-pool-promote-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:149` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:124` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:55; src/server/cover/generator.js:187; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:240; src/web/waterfall/WaterfallPage.vue:377; src/web/waterfall/refresh-channel.js:26` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json`：`src` + `tests` 较基线新增 21、修改 28、删除 0；另有 `artifacts/B06/fill.json` 同步修改，未删文件）

### 新增（21）
- 源码（7）：`src/server/cover/cache.js`、`src/server/cover/fetcher.js`（6,291 B）、`src/server/cover/generator.js`（8,888 B）、`src/server/cover/routes.js`、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`。
- 测试（14）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-pool-promote-tier.test.js`（4,231 B）、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`（14,490 B）、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（29）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（12）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/port-pool.js`（18,097 B）、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（11）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,897 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/refresh-channel.js`（2,747 B）、`src/web/waterfall/request-query.js`、`src/web/waterfall/view-anchor.js`。
- 守卫测试（5）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t4.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=895 BYTES=62839 SHA=2dc5267dac63960d4fd6aec073f9ebd75887326c6d1ad737a0a445bedabc44cd`

## 4. 全量门禁实跑输出（最后一次修改后）

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,897 B、`src/server/platform/port-pool.js` 18,097 B、`src/server/cover/generator.js` 8,888 B、`src/server/cover/fetcher.js` 6,291 B、`src/web/waterfall/refresh-channel.js` 2,747 B）
- **结构纪律核查**：无新增 `extends`（全仓代码仅存量 `src/server/library/rename-undo.js:6` 与 `tests/unit/web/exit-flow.test.js:51` 2 处）、无未登记全局可变状态（`state=6`）、无无调用方公开导出。
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-DQVwUw26.js 447.49 kB`，`✓ built in 17.87s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1662`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T4: DONE 2 / PARTIAL 0
