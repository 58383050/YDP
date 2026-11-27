# B06 M3 整改 T7 交付报告

针对 Codex B06 M3 终审 r7（`artifacts/B06/review/B06-m3-build-second-r7.md`，结论 `PASS 0 / FAIL 2`）剩余最后 2 处收口项（F01 `init-columns-save` + `WaterfallPage.vue` 体积余量、F02 `pool-new-rest` 取消 `acquire` 绕过 `waiters` 直授旁路）完成闭环整改与全量门禁复验。

## 1. 剩余 2 处彻底封死项与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r7-probes.mjs` / `review-r6-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 750：`init-columns-save` 列数读取单调防乱序 + `WaterfallPage.vue` 留出安全体积余量） | 1. **列数读取单调序号 `columnsSeq`**：`src/web/waterfall/WaterfallPage.vue:115,273–281` 新增 `columnsSeq: 0`；每次 `fetchColumns()` 递增 `const seq = ++this.columnsSeq`，响应或异常落盘前核对 `this._isDestroyed \|\| seq !== this.columnsSeq` 早退丢弃，绝不用迟到的启动旧列数（12）覆盖刚保存并重取的新列数（20）。<br>2. **按职责外提 `revealWork` 释放体积余量**：将作品定位调用外提至 `src/web/waterfall/reveal-api.js:3–14`（612 B，单一职责 `revealWork(card)`），`WaterfallPage.vue:96,358–360` 精简转调，`WaterfallPage.vue` 体积自 `19,965 B` 回落至 **19,623 B**（≤ 19,800 B 安全线，距 20 KB 限额留出 377 B 余量）。 | `review-r7-probes.mjs init-columns-save`：`{"saved":20,"settingsMessage":"列数已保存","columnGets":3,"afterSave":{"state":"ready","columns":20,"layoutColumns":20},"final":{"state":"ready","columns":20,"layoutColumns":20}}`；`review-r6-probes.mjs init-columns` 保持 `columns=12, layoutColumns=12`（`page-race` / `init-race` 全 PASS）；仓内 `tests/integration/cover/750-reopen-artist-recovery.test.js` 新增 `init-columns-save` 并发用例（PASS）。 |
| **F02**（seq 746/750：`pool-new-rest` 收口 `port-pool.js` 唯一授槽权威 `arbitrate()`） | `src/server/platform/port-pool.js:280–284` 移除 `acquire()` 中 `pickPort()` 直授旁路，所有 `acquire()` 申请一律先入 `waiters.push(waiter)` 再调用 `arbitrate()` 统一按 `rankOf` 仲裁授槽，彻底杜绝冷却到期时新后台申请绕过队列中已升档的前台 `preview` 等待者抢先夺槽。 | `review-r7-probes.mjs pool-new-rest`：`{"coolingOutcome":"http_429","initial":{"scheduled":1},"latest":{"scheduled":2},"duringCooldown":[],"events":[{"action":"acquire","index":1,"tier":"background"},{"action":"setTier","index":1,"tier":"preview","changed":true},{"action":"acquire","index":2,"tier":"background"},{"action":"grant","index":1},{"action":"grant","index":2}],"accepted":[1,2],"timers":0}`；`review-r6-probes.mjs pool-rescroll-cooldown` / `pool-rescroll` / `pool-promote` 全 `finalAccepted=[1,2], finalRetries=0`；仓内 `tests/integration/cover/746-pool-promote-tier.test.js` 新增 `pool-new-rest` 回归用例（4/4 PASS）。 |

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
| 750 | GM-313 | `src/server/cover/routes.js:55; src/server/cover/generator.js:187; src/web/waterfall/WaterfallMasonry.vue:138; src/web/waterfall/WaterfallPage.vue:224; src/web/waterfall/WaterfallPage.vue:248; src/web/waterfall/WaterfallPage.vue:273; src/web/waterfall/WaterfallPage.vue:377; src/web/waterfall/page-navigation.js:24; src/web/waterfall/refresh-channel.js:26` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`BASELINE_DIFF=54`，即 `added=23, modified=31, removed=0`）

### 新增（23）
- 源码（9）：`src/server/cover/cache.js`、`src/server/cover/fetcher.js`（6,291 B）、`src/server/cover/generator.js`（9,172 B）、`src/server/cover/routes.js`、`src/server/wiring/cover-domain.js`、`src/web/shell/cover-events.js`、`src/web/waterfall/cover-api.js`、`src/web/waterfall/reveal-api.js`（612 B）、`src/web/waterfall/waterfall-page.css`（460 B）。
- 测试（14）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-pool-promote-tier.test.js`（12,792 B）、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`（19,647 B）、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（31）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（12）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/port-pool.js`（18,404 B）、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/routes.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（12）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,623 B）、`src/web/waterfall/layout-model.js`、`src/web/waterfall/page-navigation.js`（3,513 B）、`src/web/waterfall/refresh-channel.js`（2,747 B）、`src/web/waterfall/request-query.js`、`src/web/waterfall/view-anchor.js`。
- 守卫测试（6）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/waterfall/689-page-navigation.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t7.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=897 BYTES=62962 SHA=617aa2fa40ad82c886fda82dcbdcf675681b0e4c48972b50b8714e58f85c86b9`

## 4. 全量门禁实跑输出（最后一次修改后）

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`tests/integration/cover/750-reopen-artist-recovery.test.js` 19,647 B、`src/web/waterfall/WaterfallPage.vue` 19,623 B、`src/server/platform/port-pool.js` 18,404 B、`tests/integration/cover/746-pool-promote-tier.test.js` 12,792 B、`src/server/cover/generator.js` 9,172 B、`src/server/cover/fetcher.js` 6,291 B、`src/web/waterfall/page-navigation.js` 3,513 B、`src/web/waterfall/refresh-channel.js` 2,747 B、`src/web/waterfall/reveal-api.js` 612 B、`src/web/waterfall/waterfall-page.css` 460 B）
- **结构纪律核查**：无新增 `extends`（全仓代码仅存量 `src/server/library/rename-undo.js:6` 与 `tests/unit/web/exit-flow.test.js:51` 2 处）、无未登记全局可变状态（`state=6`）、无无调用方公开导出。
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-Beg8lnxg.js 447.86 kB`，`✓ built in 16.42s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1665`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **归属快照**：`SNAPSHOT modules=324 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

B06_M3_FIX_T7: DONE 2 / PARTIAL 0
