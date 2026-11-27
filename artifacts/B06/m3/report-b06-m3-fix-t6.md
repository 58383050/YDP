# B06 M3 整改 T6 交付报告

针对 Codex B06 M3 终审 r6（`artifacts/B06/review/B06-m3-build-second-r6.md`，结论 `PASS 0 / FAIL 2`）剩余最后 2 处小尾巴（F01 `init-columns` + `page-navigation.js` 测试默认参数清理、F02 `pool-rescroll-cooldown` 批量改档统一微任务仲裁）完成闭环整改与全量门禁复验。

## 1. 剩余 2 处收口项与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r6-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 750：`init-columns` 实例列数偏好不随过期首屏丢弃 + 移除 `page-navigation.js` 测试专用默认参数） | 1. **实例级列数偏好独立加载**：`src/web/waterfall/WaterfallPage.vue:222–245,271–280` 将 `this.fetchColumns()` 移至 `init()` 入口即独立触发，不再挂在 `this.viewEpoch === expectEpoch` 之后；同时 `fetchColumns()` 内检查 `this._isDestroyed` 后再写入 `this.columns`。确保首屏在途期间切换画师并由 `viewEpoch` 丢弃旧首屏时，仍存活页面实例的列数偏好照常加载生效。<br>2. **移除测试专用默认值**：`src/web/waterfall/page-navigation.js:8` 移除 `viewTokenOf = () => 0` 默认参数，与唯一生产装配 `WaterfallPage.vue:178` 一致改为必供依赖；同步在 `tests/unit/waterfall/689-page-navigation.test.js:33` 显式传入 `viewTokenOf: () => 0`。 | `review-r6-probes.mjs` 实跑 exit 0：<br>- `init-columns`：`beforeReload={"scope":2,"viewId":"wf-2-...","version":1,"artists":[2],"state":"ready","columnGets":1,"columns":12,"layoutColumns":12}`（切画师后直接 `columnGets=1, columns=12, layoutColumns=12`）；<br>- `page-race`：`final={"scope":2,"viewId":"wf-2-...","version":1,"artists":[2]}`, `page:1`, `persisted:["1","880"]`；<br>- `init-race`：`final={"scope":2,"viewId":"wf-1-...","version":1,"artists":[2],"state":"ready","error":""}`, `persisted:["22"]`；<br>- 仓内 `tests/integration/cover/750-reopen-artist-recovery.test.js` 新增 `init-columns` 回归场景断言（PASS），`tests/unit/waterfall/689-page-navigation.test.js`（5/5 PASS）。 |
| **F02**（seq 746/750：`pool-rescroll-cooldown` 视口批量改档全部落定后统一微任务仲裁） | `src/server/platform/port-pool.js:195–204,262–269` 新增 `scheduleArbitrate()`（`queueMicrotask` 去重调度 `arbitrate()`），`handle.setTier(tier)` 同步更新 `waiter.task = { ...waiter.task, tier }` 后调用 `scheduleArbitrate()` 而非立即同步仲裁——从而 `generator.js` 同步遍历更新全部 `inflight` 项（将离开的 `2` 降回 `background`、将当前可见的 `1` 升至 `preview`）全部落定后，微任务再跑一次 `arbitrate()`，避免半程误把刚解冷的槽位授给旧项 `2`。 | `review-r6-probes.mjs` 实跑 exit 0：<br>- `pool-rescroll-cooldown`：`coolingOutcome="http_429"`, `beforeRelease={"qualified":true,"tier":["background","background"],"accepted":[1,2],"timers":0}`, `finalAccepted=[1,2]`, `promotions=[{"index":1,"tier":"preview","changed":true},{"index":1,"tier":"background","changed":true},{"index":2,"tier":"preview","changed":true}]`, `finalRetries=0`；<br>- `pool-rescroll`：`finalAccepted=[1,2], finalRetries=0`；<br>- `pool-promote`：`finalAccepted=[1,2], finalRetries=0`；<br>- 仓内 `tests/integration/cover/746-pool-promote-tier.test.js` 新增 `pool-rescroll-cooldown` 冷却到期批量改档回归用例（3/3 PASS）。 |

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
| 746 | GM-230 | `src/server/cover/fetcher.js:30; src/server/cover/generator.js:149; src/server/cover/generator.js:187; src/server/platform/port-pool.js:245; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js; tests/integration/cover/746-pool-promote-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:149` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:124` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:55; src/server/cover/generator.js:187; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:222; src/web/waterfall/WaterfallPage.vue:246; src/web/waterfall/WaterfallPage.vue:384; src/web/waterfall/page-navigation.js:24; src/web/waterfall/refresh-channel.js:26` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`BASELINE_DIFF=53`，即 `added=22, modified=31, removed=0`）

### 新增（22）
- 源码（8）：`src/server/cover/cache.js`、`src/server/cover/fetcher.js`（6,291 B）、`src/server/cover/generator.js`（9,172 B）、`src/server/cover/routes.js`、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`、`src/web/waterfall/waterfall-page.css`（460 B）。
- 测试（14）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-pool-promote-tier.test.js`（9,924 B）、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`（18,331 B）、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（31）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（12）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/port-pool.js`（18,362 B）、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（12）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,965 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/page-navigation.js`（3,513 B）、`src/web/waterfall/refresh-channel.js`（2,747 B）、`src/web/waterfall/request-query.js`、`src/web/waterfall/view-anchor.js`。
- 守卫测试（6）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/waterfall/689-page-navigation.test.js`（4,764 B）、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t6.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=896 BYTES=62903 SHA=00df4d885081aa4abcb0e58f1bee8b645f093f3321285e33e982e6f0c7b55956`

## 4. 全量门禁实跑输出（最后一次修改后）

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,965 B、`src/server/platform/port-pool.js` 18,362 B、`tests/integration/cover/750-reopen-artist-recovery.test.js` 18,331 B、`tests/integration/cover/746-pool-promote-tier.test.js` 9,924 B、`src/server/cover/generator.js` 9,172 B、`src/server/cover/fetcher.js` 6,291 B、`tests/unit/waterfall/689-page-navigation.test.js` 4,764 B、`src/web/waterfall/page-navigation.js` 3,513 B、`src/web/waterfall/refresh-channel.js` 2,747 B、`src/web/waterfall/waterfall-page.css` 460 B）
- **结构纪律核查**：无新增 `extends`（全仓代码仅存量 `src/server/library/rename-undo.js:6` 与 `tests/unit/web/exit-flow.test.js:51` 2 处）、无未登记全局可变状态（`state=6`）、无无调用方公开导出。
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-BE3tbND7.js 447.75 kB`，`✓ built in 16.32s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1664`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T6: DONE 2 / PARTIAL 0
