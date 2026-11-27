# B06 M3 整改 T5 交付报告

针对 Codex B06 M3 终审 r5（`artifacts/B06/review/B06-m3-build-second-r5.md`，结论 `PASS 0 / FAIL 2`）剩余最后 2 处补漏（F01 `page-race`/`init-race`、F02 `pool-rescroll`）完成闭环整改与全量门禁复验。

## 1. 剩余 2 处补漏闭环与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r5-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 750：`page-race` 旧分页混入新画师视图 + `init-race` 过期首屏 503 覆盖已就绪画面） | 1. **`page-race` 分页归属守卫**：`src/web/waterfall/page-navigation.js:8,28–40,49–53` 为 `createPageNavigator` 新增 `viewTokenOf = () => 0`，`runPage()` 发起请求前快照 `ownerViewId = view().viewId`、`ownerVersion = view().version` 与 `ownerToken = viewTokenOf()`；响应或异常返回时若 `view().viewId !== ownerViewId \|\| viewTokenOf() !== ownerToken \|\| view().version !== ownerVersion`，直接丢弃旧页响应（跳页意图则按原规范清槽并提示取消），绝不将旧画师第 2 页追加进新画师视图或把 `viewId` 退回旧文档。`src/web/waterfall/WaterfallPage.vue:178` 注入 `viewTokenOf: () => this.viewEpoch`。<br>2. **`init-race` 启动归属守卫**：`src/web/waterfall/WaterfallPage.vue:222–243` 在 `init()` 记录 `let expectEpoch = this.viewEpoch`，偏好取回后若 `this._isDestroyed \|\| this.viewEpoch !== expectEpoch` 立即早退不写会话态；调用 `loadView({ anchor })` 前递增 `expectEpoch += 1`；捕获异常时若 `this._isDestroyed \|\| this.viewEpoch !== expectEpoch` 直接返回，过期启动 503 绝不把已切换就绪的新画师画面盖成 `state = 'error'`。<br>3. **守住 20 KB 体积红线**：将 `WaterfallPage.vue` 既有 `<style scoped>` 块外提至 `src/web/waterfall/waterfall-page.css`（460 B），经 `<style scoped src="./waterfall-page.css"></style>` 引用，`WaterfallPage.vue` 体积保持 **19,849 B**（≤ 20,000 B）。 | `review-r5-probes.mjs` 全部 7 模式实跑 exit 0：<br>- `page-race`：`final={"scope":2,"viewId":"wf-2-...","version":1,"artists":[2]}`, `page:1`, `persisted:["1","880"]`（旧页响应与旧 `viewId` 彻底丢弃）；<br>- `init-race`：`final={"scope":2,"viewId":"wf-1-...","version":1,"artists":[2],"state":"ready","error":""}`, `persisted:["22"]`（503 未覆盖就绪态）；<br>- `artist-race` / `refresh-race` / `refresh-pending` 均保持新视图与新锚点；<br>- 仓内 `tests/integration/cover/750-reopen-artist-recovery.test.js` 新增 `page-race` 与 `init-race` 场景断言并实跑通过。 |
| **F02**（seq 746/750：`pool-rescroll` 再次滚动后在途等待项随最新视口双向更新档位） | 1. **双向池等待句柄**：`src/server/platform/port-pool.js:252–258` 将 `acquire()` 返回句柄的 `promote(tier)` 替换为双向 `setTier(tier)`：仅当 `TIERS.has(tier)`、`waiters.includes(waiter)` 且 `waiter.task.tier !== tier` 时更新 `waiter.task = { ...waiter.task, tier }` 并调用 `arbitrate()`。<br>2. **视口变更双向同步所有在途任务档位**：`src/server/cover/fetcher.js:46` 改为透传 `(tier) => handle.setTier?.(tier)`；`src/server/cover/generator.js:111–145,202–212` 将 `promoteEntry` 改名 `setEntryTier(entry, nextTier)`，入池注册回调时若 `entry.poolTier !== poolTier` 立即按最新档位同步；`schedule({ visible, imminent, rest })` 每次更新视口时对所有 `inflight` 项刷新档位——仍在最新 `visible`/`imminent` 集合内的设为 `'preview'`，已离开 `visible`/`imminent` 的降回 `'background'`（`getCover` 命中仍保底升档 `'preview'`）。 | `review-r5-probes.mjs` 实跑 exit 0：<br>- `pool-rescroll`：`finalAccepted=[1,2]`, `finalRetries=0`（离开缓冲区的 `2` 降回 `background`，当前可见 `1` 释放槽位后严格先获准）；<br>- `pool-promote`：`finalAccepted=[1,2]`, `finalRetries=0`；<br>- 仓内 `tests/integration/cover/746-pool-promote-tier.test.js` 同步覆盖 `setTier` 双向切换与 `pool-rescroll` 交错滚动用例（2/2 PASS）。 |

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
| 745 | GM-229 | `src/server/cover/generator.js:229; src/server/cover/generator.js:179` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/fetcher.js:30; src/server/cover/generator.js:149; src/server/cover/generator.js:187; src/server/platform/port-pool.js:235; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js; tests/integration/cover/746-pool-promote-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:149` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:124` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:55; src/server/cover/generator.js:187; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:222; src/web/waterfall/WaterfallPage.vue:245; src/web/waterfall/WaterfallPage.vue:382; src/web/waterfall/page-navigation.js:24; src/web/waterfall/refresh-channel.js:26` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`BASELINE_DIFF=52`，即 `added=22, modified=30, removed=0`）

### 新增（22）
- 源码（8）：`src/server/cover/cache.js`、`src/server/cover/fetcher.js`（6,291 B）、`src/server/cover/generator.js`（9,172 B）、`src/server/cover/routes.js`、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`、`src/web/waterfall/waterfall-page.css`（460 B）。
- 测试（14）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-pool-promote-tier.test.js`（6,991 B）、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`（17,005 B）、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（30）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（12）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/port-pool.js`（17,998 B）、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（12）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,849 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/page-navigation.js`（3,523 B）、`src/web/waterfall/refresh-channel.js`（2,747 B）、`src/web/waterfall/request-query.js`、`src/web/waterfall/view-anchor.js`。
- 守卫测试（5）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t5.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=896 BYTES=62903 SHA=896632baf3a946dc4199038008c3a41ef95dad474706654dbc28a8bafa709c3f`

## 4. 全量门禁实跑输出（最后一次修改后）

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,849 B、`src/server/platform/port-pool.js` 17,998 B、`src/server/cover/generator.js` 9,172 B、`src/server/cover/fetcher.js` 6,291 B、`src/web/waterfall/page-navigation.js` 3,523 B、`src/web/waterfall/refresh-channel.js` 2,747 B、`src/web/waterfall/waterfall-page.css` 460 B）
- **结构纪律核查**：无新增 `extends`（全仓代码仅存量 `src/server/library/rename-undo.js:6` 与 `tests/unit/web/exit-flow.test.js:51` 2 处）、无未登记全局可变状态（`state=6`）、无无调用方公开导出。
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-CoetYmez.js 447.72 kB`，`✓ built in 17.26s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1663`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T5: DONE 2 / PARTIAL 0
