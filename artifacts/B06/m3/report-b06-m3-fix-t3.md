# B06 M3 整改 T3 交付报告

针对 Codex B06 M3 复审 r3（`artifacts/B06/review/B06-m3-build-second-r3.md`，PASS 3 / FAIL 3；F03、F06、F08 已闭合）剩余最后 3 项根因（F01、F02、F09）完成三轮熔断重构与全量门禁复验。

## 1. 剩余 3 项根因闭环与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r3-probes.mjs` / `review-r2-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 745/746/750：滚动保留未清理后台队列 + 单独查看画师真实切视图） | 1. **`backlog`（滚动保留未清理后台队列）**：`src/server/cover/generator.js:191–204` 在 `schedule({ visible, imminent, rest })` 收到 `rest.length === 0` 的普通滚动排程时，将此前 `visibleQueue / imminentQueue / restQueue` 中尚未完成、未被 `purgeArtist` 清理、且未晋升到当前 `visible/imminent` 与退避表的待恢复项全部转入/保留在 `restQueue`；同时 `purgeArtist` 仍清除目标画师的全部队列项。<br>2. **`artist`（单独查看画师真实切换瀑布流视图，废弃 `artistIds` 旁路）**：打通 `ArtistPanel.vue`（写 `viewingArtistId`）→ `src/web/waterfall/request-query.js:6`（`viewQuery(strict, artistId)`）& `src/web/waterfall/refresh-channel.js:14,32`（透传 `artistId`）→ `src/web/waterfall/WaterfallPage.vue:152,226`（`loadView` 首次加载与 `watch.viewingArtistId` 切换重取 `GET /api/waterfall?artistId=...` 产生新 `viewId` 并触发首开三组排程）→ `src/server/waterfall/routes.js:29,65` → `src/server/waterfall/view.js:18,52`（按指定 `artistId` 过滤输出卡片）；同步彻底移除 `src/web/waterfall/cover-api.js` 的 `viewingArtistOf`/`onViewingArtist` 与 `src/server/cover/routes.js` 的 `artistCardsOf`/`artistIds` 旁路，只留 `createCoverRoutes({ generator, viewItemsOf })`。 | `backlog` 探针：`{"openScheduled":45,"scrollScheduled":3,"scrollRest":[],"visibleAfterScroll":[12],"localStarts":[12,13,10,1,...,19]}`，滚动后先前入队的 `imminent(10)` 与 `rest(1..9,14..45)` 均被保留顺次推进（`concurrency:1` 75ms 窗口推进至 19）；`750 F01` 用例实测 45 件在途滚动后 1..45 全部落盘，且 `GET /api/waterfall?artistId=9` 真实切至画师 9 新 `viewId` 并触发排程；`745 F01` 清理后同 `wf-1` 滚动不重建 45（PASS）；`mount` 探针 `{"visible":[11],"gets":[11],"firstStarts":[11,10,12]}`。 |
| **F02**（seq 746/747/750：区分「无合格端口」与「合格端口短时满槽」） | `src/server/platform/port-pool.js:220–248` 新增 `hasEligiblePort(task, onlyPort)` 并在 `acquire()` 返回句柄附带 `hasEligible` 只读事实；`src/server/cover/fetcher.js:30–49` 移除 25ms 硬超时，改为仅在 `handle.hasEligible === false`（无任何合格未冷却端口）时立即取消并快失败转退避释放并发槽；当存在合格端口但槽位短时被占满时，保留在端口池原生高优先级队列（`preview` 先于 `background`）等待槽释放。 | `pool-block` 探针（无合格端口）：`{"poolAttempts":["preview","preview"],"before":{"readStarts":[3],"events":[{"workId":3,"pageKey":null}],"timers":2},"independentLocalGet":true}`；`pool` 探针：`{"status":200,"acquire":["preview","background"],"release":2,...}`；`746 F02`（`pool-busy` 合格端口满槽）实测 `timers.length === 0` 不误降级，释放槽后 `accepted=[1,2]`（可见 `1` 严格先于后台 `2` 获准）。 |
| **F09**（清理无外部调用方的 `scheduleCovers` 导出） | `src/web/waterfall/cover-api.js:15` 移除 `scheduleCovers` 的 `export` 修饰，改为模块内部函数，仅导出被生产消费的 `fetchCoverBlob`、`createCoverScheduler`、`purgeArtistCover`。 | `verify-readers.mjs`：`PASS ZERO-READER keys=1390`；全局调用仅 `Page → createCoverScheduler.onViewport → 模块内 scheduleCovers`。 |

## 2. 13 seq 逐条对照表（校准自 `artifacts/B06/fill.json` 与 `artifacts/B06/m3/rows-b06-m3.csv`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 69 | G-CAND-75 | `src/server/platform/ui-pref-catalog.js:14; src/server/crawl/task-routes.js:49; src/server/preview/cache.js:23; src/web/shell/SettingsDialog.vue:197` | `tests/integration/preview/69-hd-cache-max-bytes.test.js; tests/integration/preview/preview-cache.test.js` | 已实现 |
| 79 | G-CAND-85 | `src/server/platform/ui-pref-catalog.js:17; src/server/cover/cache.js:33` | `tests/unit/preview/79-no-custom-cache-dir.test.js` | 已实现 |
| 740 | GM-120 | `src/server/cover/routes.js:27; src/web/waterfall/cover-api.js:4; src/web/waterfall/WaterfallCard.vue:21` | `tests/unit/cover/740-offline-placeholder-keeps-card.test.js` | 已实现 |
| 741 | GM-139 | `src/server/cover/cache.js:64; src/server/cover/cache.js:130; src/server/preview/cache.js:23` | `tests/integration/cover/741-cover-long-term-cache.test.js` | 已实现 |
| 742 | GM-147 | `src/server/cover/fetcher.js:54; src/server/cover/fetcher.js:149; src/server/platform/adapters/pixiv.js:19` | `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js` | 已实现 |
| 743 | GM-149 | `src/server/cover/routes.js:43; src/web/waterfall/CardContextMenu.vue:21; src/web/waterfall/cover-api.js:38` | `tests/integration/cover/743-purge-artist-only.test.js` | 已实现 |
| 744 | GM-211 | `src/web/waterfall/WaterfallCard.vue:11; src/web/waterfall/WaterfallCard.vue:168; src/web/waterfall/layout-model.js:33` | `tests/unit/cover/744-masonry-layout-stability.test.js` | 已实现 |
| 745 | GM-229 | `src/server/cover/generator.js:211; src/server/cover/generator.js:168` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/fetcher.js:30; src/server/cover/generator.js:138; src/server/cover/generator.js:176; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:138` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:124` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:55; src/server/cover/generator.js:176; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:373` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`added=20, modified=29, removed=0`）

### 新增（20）
- 源码（7）：`src/server/cover/cache.js`、`src/server/cover/fetcher.js`（6,191 B）、`src/server/cover/generator.js`（8,310 B）、`src/server/cover/routes.js`（2,807 B）、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`（1,658 B）。
- 测试（13）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（29）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（12）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/port-pool.js`（17,708 B）、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`（7,413 B）、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`（4,737 B）。
- 前端（11）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,638 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/refresh-channel.js`（2,664 B）、`src/web/waterfall/request-query.js`（1,043 B）、`src/web/waterfall/view-anchor.js`。
- 守卫测试（5）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t3.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=894 BYTES=62758 SHA=725aba84f7ee07dd8e60d0e092c5f301c46f311fc1eef65aa3812ab09eda0bf5`

## 4. 全量门禁实跑输出

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,638 B、`src/server/platform/port-pool.js` 17,708 B、`src/server/cover/generator.js` 8,310 B、`src/server/cover/fetcher.js` 6,191 B）
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-DP70fyMk.js 447.28 kB`，`✓ built in 23.91s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1660`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T3: DONE 3 / PARTIAL 0
