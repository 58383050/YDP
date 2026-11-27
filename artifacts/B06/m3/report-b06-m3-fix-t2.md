# B06 M3 整改 T2 交付报告

针对 Codex B06 M3 复审 r2（`artifacts/B06/review/B06-m3-build-second-r2.md`，PASS 3 / FAIL 6；F04、F05、F07 已闭合）剩余 6 项根因（F01、F02、F03、F06、F08、F09）完成彻底闭环与全量门禁复验。

## 1. 剩余 6 项根因闭环与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r2-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 745/746/750：缓冲卡不抢跑 GET + 滚动不重扩全量 + 画师重开接线） | 1. `src/web/waterfall/WaterfallMasonry.vue:21,88` 计算每张卡 `inViewport`（真正相交 `[viewTop, viewTop+viewHeight]`）并传入 `:eager="entry.inViewport"`；`src/web/waterfall/WaterfallCard.vue:46,66` 仅在 `eager !== false` 时挂载即 GET，缓冲卡经 `imminent` 排程＋`COVER_READY`（或滚动进入视口 `watch.eager`）呈现。<br>2. `src/server/cover/routes.js:22,59` 在工厂闭包内维护 `expandedViews`：同一 `viewId` 仅首次打开/重开时展开全视图未加载页；`src/web/waterfall/cover-api.js:24` 提供 `createCoverScheduler`，普通滚动仅送 `{ visible, imminent, rest: [] }`。<br>3. `src/web/waterfall/WaterfallPage.vue:119,150,194,366` 订阅 `viewingArtistId`（来自 `ArtistPanel#onSolo` / `openArtist`）并触发 `onViewingArtist` → `POST /api/cover/schedule` 带 `artistIds`，后端 `cover/routes.js:65` 消费 `artistCardsOf`（`waterfallDomain.repository.cardsOf`）。<br>4. 因新增 `WaterfallPage.vue` 接线保持单文件 ≤20 KB，将 `persistAnchor` 按功能边界移入 `src/web/waterfall/view-anchor.js:14`，`WaterfallPage.vue` 实测 `19,509 B`。 | `purge-scroll` 探针：`{"document":"wf-1-...","reopened":false,"noNewDemand":true,"visible":[12],"scheduled":40,"notLoadedWork45Rebuilt":false}`；`viewport` 探针：`visible=[11], imminent=[10,12], scheduled=45, firstStarts=[11,10,12,1]`；`745 F01`（同一 `wf-1` 滚动不重建 45）、`746 F01`（`gets=[11]`、`starts[0]=11`）、`750 F01`（45 件视图＋切换画师 9 `onViewingArtist`）全绿。 |
| **F02**（seq 746/747/750：无合格端口时 P 站不占死调度槽阻塞本地） | `src/server/cover/fetcher.js:11,31` 在 `withPool` 对 `pool.acquire` 等待设 `POOL_WAIT_MS = 25` 有界超时；超时调用 `handle.cancel?.()`（吞掉取消拒绝并立即释放未完成等待，迟到 grant 自动 `release()`），返回 `{ ok: false, outcome: 'timeout' }` 转入 `scheduleRetry` 并立即释放 `generator` 并发槽。 | `pool-block` 探针：`{"poolAttempts":["preview","preview"],"before":{"readStarts":[3],"events":[{"workId":3,"pageKey":null}],"timers":2},"independentLocalGet":true,"afterReadStarts":[3]}`；`746 F02` 实测未合格池时本地作品 `3` 在 80ms 内落盘、P 站 `1,2` 转入 `timers.length === 2`。 |
| **F03**（seq 747/748：自动 GET / 重连 / 重挂不取消已有退避定时器） | `src/server/cover/generator.js:172` 在 `getCover` 命中 `retryEntries.has(key)` 时直接返回 `{ ok: false, reason: 'cover_unavailable' }`；`runSingle:117` 移除对已有退避项的 `clearRetry`。 | `retry-auto` 探针：`{"before":1,"after":1,"fetches":2,"timers":1,"originalTimerFired":false}`；`747 F03` 实测退避期间 `getCover` 与重复 `schedule` 均维持 `fetches === 1, timers.length === 1`。 |
| **F06**（seq 748/750：在途 GET 未结束时收到重连/就绪后补取） | `src/web/waterfall/WaterfallCard.vue:49,101` 新增 `coverRetryPending`：在 `coverLoading === true` 期间收到 `reconnect` 或匹配的 `ready` 时置位；当在途旧请求以 404 落占位且未被新身份/销毁取代时，在 `finally` 清零 `coverLoading` 后消费 `needRefetch` 自动执行一次 `loadCover()`。 | `ui-inflight` 探针：`{"loadingWhenReconnected":true,"fetches":2,"placeholder":false}`；`748 F06` 在途交错单测实测 `fetches === 2` 且恢复为 `blob:inflight-recovered`。 |
| **F08**（seq 69：移除前端对后端已保证值的不必要重复校验） | `src/web/shell/SettingsDialog.vue:187` 直接消费 `GET /api/ui-prefs/hd_preview_cache_max_bytes` 已由后端 `readPrefValue` 保证的正整数字符串，移除多余的 `Number.isInteger(n) && n > 0` 不可达 false 分支（保留 `res.ok`、网络异常捕获与用户输入校验）。 | `tests/integration/preview/69-hd-cache-max-bytes.test.js` 3/3 PASS。 |
| **F09**（seq 743/750：清理无消费方返回值与测试专用可选分支） | 1. `src/server/cover/cache.js:130`、`src/server/cover/generator.js:199`、`src/server/cover/routes.js:43`（返回 204 无响应体）、`src/web/waterfall/cover-api.js:49`（返回 `undefined`）全面清除无消费方 `purged` / `{ ok }` 返回值。<br>2. `src/server/cover/routes.js:21,59` 移除 `viewItemsOf` 测试缺省分支，改以 `viewItemsOf` 与 `artistCardsOf` 作为必供依赖，与 `src/server/http/routes.js:141` 唯一生产装配完全一致。 | `verify-readers.mjs`：`PASS ZERO-READER keys=1391`；`743` 改以 HTTP 204、磁盘/缓存状态及 `result === undefined` 断言，2/2 PASS。 |

## 2. 13 seq 逐条对照表（校准自 `artifacts/B06/fill.json` 与 `artifacts/B06/m3/rows-b06-m3.csv`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 69 | G-CAND-75 | `src/server/platform/ui-pref-catalog.js:14; src/server/crawl/task-routes.js:49; src/server/preview/cache.js:23; src/web/shell/SettingsDialog.vue:197` | `tests/integration/preview/69-hd-cache-max-bytes.test.js; tests/integration/preview/preview-cache.test.js` | 已实现 |
| 79 | G-CAND-85 | `src/server/platform/ui-pref-catalog.js:17; src/server/cover/cache.js:33` | `tests/unit/preview/79-no-custom-cache-dir.test.js` | 已实现 |
| 740 | GM-120 | `src/server/cover/routes.js:29; src/web/waterfall/cover-api.js:4; src/web/waterfall/WaterfallCard.vue:21` | `tests/unit/cover/740-offline-placeholder-keeps-card.test.js` | 已实现 |
| 741 | GM-139 | `src/server/cover/cache.js:64; src/server/cover/cache.js:130; src/server/preview/cache.js:23` | `tests/integration/cover/741-cover-long-term-cache.test.js` | 已实现 |
| 742 | GM-147 | `src/server/cover/fetcher.js:76; src/server/cover/fetcher.js:171; src/server/platform/adapters/pixiv.js:19` | `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js` | 已实现 |
| 743 | GM-149 | `src/server/cover/routes.js:44; src/web/waterfall/CardContextMenu.vue:21; src/web/waterfall/cover-api.js:49` | `tests/integration/cover/743-purge-artist-only.test.js` | 已实现 |
| 744 | GM-211 | `src/web/waterfall/WaterfallCard.vue:11; src/web/waterfall/WaterfallCard.vue:168; src/web/waterfall/layout-model.js:33` | `tests/unit/cover/744-masonry-layout-stability.test.js` | 已实现 |
| 745 | GM-229 | `src/server/cover/generator.js:199; src/server/cover/generator.js:168` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/fetcher.js:31; src/server/cover/generator.js:138; src/server/cover/generator.js:176; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:138` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:124` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:56; src/server/cover/generator.js:176; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:367` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`added=20, modified=25, removed=0`）

### 新增（20）
- 源码（7）：`src/server/cover/cache.js`（4,327 B）、`src/server/cover/fetcher.js`（6,476 B）、`src/server/cover/generator.js`（7,849 B）、`src/server/cover/routes.js`（3,212 B）、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`（1,982 B）。
- 测试（13）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（25）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（10）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（9）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`（11,083 B）、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`（7,094 B）、`src/web/waterfall/WaterfallMasonry.vue`（5,859 B）、`src/web/waterfall/WaterfallPage.vue`（19,509 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/view-anchor.js`（1,798 B）。
- 守卫测试（5）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t2.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=894 BYTES=62758 SHA=4bc8c249bdb984e842a699c42e220eab1319e049ec958b5b167e969a0e58989f`

## 4. 全量门禁实跑输出

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,509 B、`src/server/cover/generator.js` 7,849 B、`src/server/cover/fetcher.js` 6,476 B）
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-Wskm-ASk.js 447.15 kB`，`✓ built in 25.59s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1659`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1391`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T2: DONE 6 / PARTIAL 0
