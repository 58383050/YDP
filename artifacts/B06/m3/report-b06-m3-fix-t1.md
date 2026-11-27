# B06 M3 整改 T1 交付报告

针对 Codex B06 M3 全量审核 r1（`artifacts/B06/review/B06-m3-build-second-r1.md`，PASS 2 / FAIL 9）所列 F01–F09 全部 9 项根因完成闭环整改与全量门禁复验。

## 1. F01–F09 逐项闭环与探针/用例实测

| 根因 | 改法与落点 | 探针（`review-r1-probes.mjs`）/ 仓内用例实测 |
|---|---|---|
| **F01**（seq 746/750：视口真实可见优先 + 多页重开补齐） | `src/web/waterfall/layout-model.js:73` 仅将真正与 `[viewTop, viewTop + viewHeight]` 相交的项归入 `visible`，前后一屏缓冲归入 `imminent`，其余归 `rest`；`src/server/waterfall/snapshot.js:89` 与 `src/server/waterfall/view.js:71` 暴露 `itemsOf(viewId)`；`src/web/waterfall/WaterfallPage.vue:374` 携带 `viewId` 发送排程；`src/server/cover/routes.js:50` 按 `viewItemsOf(body.viewId)` 补齐未加载页剩余作品进 `rest`。 | `viewport` 探针：`currentlyVisible: 11` 与 `listedAsVisible: [11]` 完全一致；`746` 断言屏前缓冲 10 与屏后缓冲 12 进 `imminent`；`750 F01` 实测 45 件/2 页携带 `viewId` 排程 `scheduled=45`，首张生成为 `11` 且 41–45 全部恢复落盘。 |
| **F02**（seq 746/747/750：生产远端封面接入共享端口池） | `src/server/main.js:337` 将 `platformPool` 传入 `services`；`src/server/http/routes.js:63,89` 将 `platformPool` 注入 `createCoverWiring`；`src/server/cover/fetcher.js:30,130` 对 P 站远端取图按 `preview` / `background` tier 调用 `pool.acquire({ kind: 'image', category: 'cover', tier, accountUid, batchCount: 0 })` 并将 `{ kind: 'port', port }` 传给 `fetchIllustPages` 与 `httpGet`。 | `pool` 探针触发 `platformPool.acquire()` 拦截并命中 `probe_would_intercept_slot`（r1 时 `acquire: 0`）；`746 F02` 经真实 `createRoutes` 验证 `GET` 走 `tier: 'preview'`、带 `{ kind: 'port', port }`，`schedule rest` 走 `tier: 'background'`。 |
| **F03**（seq 745/747/748/750：清理代次与退避贯穿在途与重排） | `src/server/cover/generator.js:199` 在 `purgeArtist` 时立即将旧代次 `inflight` 条目从 `inflight` Map 脱钩；`generateAndCache:87` 在 `scheduleRetry` 之前及 `scheduleRetry:63` 内核对 `artistEpoch`，旧代次失败绝不写盘、绝不发布、绝不登记退避；`schedule:176` 与 `pump:157` 跳过已在 `retryEntries` 中的项，尊重既有退避定时器。 | `purge` 探针：`success` 输出 `{"outcome":"success","first":false,"second":true,"fetches":2,"timers":0,"written":true,"events":1}`；`failure` 输出 `{"outcome":"failure","first":false,"second":null,"fetches":1,"timers":0,"written":false,"events":0}`；`retry` 探针：`{"before":1,"resubmission":1,"originalTimerFired":false}`；`745 F03` 与 `747 F03` 均 PASS。 |
| **F04**（seq 741/747/750：后台写盘原子回滚与异常闭环） | `src/server/cover/cache.js:81` 增加 `binRenamed` 跟踪，第二阶段 `.meta.json` `renameSync` 失败时回滚删除已落盘 `.bin`；`src/server/cover/generator.js:94` 在 `cache.write` 外捕获异常转入 `scheduleRetry`，`pump:159` 对后台链挂 `.catch(() => {})`。 | `write` 探针超时 1.5s 内无 `unhandledRejection`；`741 F04` 实测注入 `.meta.json` 目录故障后 `9_single.bin` 与 `.part-` 均被回滚清除且 `unhandled === null`。 |
| **F05**（seq 742 + P 站硬要求：P 站封面单一权威，绝不回退 `originUrl`） | `src/server/cover/fetcher.js:79` 仅读取 `pixiv.js` 产出的 `page?.coverUrl ?? null`，移除向 `page?.originUrl` 的绕过回退。 | `pixiv` 探针拒绝页面 1 的禁用 `square1200`（`cover.ok === false`，未发图请求）；`742 F05` 实测 `remoteImageCalls === 0` 且 `res.ok === false`。 |
| **F06**（seq 748/750：SSE 重连后已挂载占位卡单次补取） | `src/web/shell/stream-wiring.js:20` 在 `open` 重连回调中触发 `onCover({ kind: 'reconnect' })`；`src/web/waterfall/WaterfallCard.vue:116` 收到 `reconnect` 且处于 `!this.coverUrl && !this.coverLoading && !this._isDestroyed` 时单次调用 `loadCover()`。 | `ui` 探针输出 `afterReconnect: true`、`requests: ["/api/cover/1","/api/preview/hd/1","/api/cover/1","/api/preview/hd/1"]`；`748 F06` 单测实测重连后仅发起 1 次 `/api/cover/42` 恢复占位。 |
| **F07**（按单一职责拆分 `cover/generator.js`） | 将来源选择、本地 `sharp` 保比例缩放与远端取图拆出至 `src/server/cover/fetcher.js`（5,749 B）；`src/server/cover/generator.js`（7,739 B）专注队列调度、代次、在途共享、退避与发布，出网白名单同步迁至 `fetcher.js`。 | `tests/unit/platform/egress-whitelist.test.js` 实测 `fetcher.js` 为封面域唯一 `http-get` 调用方。 |
| **F08**（seq 69：高清缓存容量默认值与校验单一权威） | `src/server/platform/ui-pref-catalog.js:15,109` 保持 `DEFAULT_HD_PREVIEW_CACHE_MAX_BYTES` 私有不导出，提供 `readPrefValue`（缺省时返回 `'134217728'`）并简化 `parseHdPreviewCacheMaxBytes`；`src/server/crawl/task-routes.js:49` GET `/api/ui-prefs/:key` 经 `readPrefValue` 出料；`src/server/preview/cache.js:11,19` 移除重复 `128 * 1024 * 1024` 与正数重校验；`src/web/shell/SettingsDialog.vue:121,187` 移除硬编码 `128` 默认值。 | `tests/integration/preview/69-hd-cache-max-bytes.test.js` 3/3 PASS；`SettingsDialog.vue` 无 `128` 硬编码默认值。 |
| **F09**（清理全部无消费方死公开面） | 移除 `src/server/http/routes.js:82` 无调用方的 `services.cover ??` 覆盖分支；`src/server/wiring/cover-domain.js:27` 仅返回 `{ generator }`（移除无消费者 `cache` 与 `clock`）；`src/server/cover/cache.js:32,74,106` 移除 `now`/`cachedAt` 与 `read()` 中无消费者 `artistId`；`src/web/waterfall/cover-api.js:30` 的 `purgeArtistCover` 仅返回 `{ ok: true | false }`（移除无读者 `purged`）。 | `verify-readers.mjs`：`PASS ZERO-READER keys=1391`；`743-purge-artist-only.test.js` 2/2 PASS。 |

## 2. 13 seq 逐条对照表（校准自 `artifacts/B06/fill.json` 与 `artifacts/B06/m3/rows-b06-m3.csv`）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 69 | G-CAND-75 | `src/server/platform/ui-pref-catalog.js:14; src/server/crawl/task-routes.js:49; src/server/preview/cache.js:23; src/web/shell/SettingsDialog.vue:200` | `tests/integration/preview/69-hd-cache-max-bytes.test.js; tests/integration/preview/preview-cache.test.js` | 已实现 |
| 79 | G-CAND-85 | `src/server/platform/ui-pref-catalog.js:17; src/server/cover/cache.js:33` | `tests/unit/preview/79-no-custom-cache-dir.test.js` | 已实现 |
| 740 | GM-120 | `src/server/cover/routes.js:26; src/web/waterfall/cover-api.js:4; src/web/waterfall/WaterfallCard.vue:21` | `tests/unit/cover/740-offline-placeholder-keeps-card.test.js` | 已实现 |
| 741 | GM-139 | `src/server/cover/cache.js:64; src/server/cover/cache.js:130; src/server/preview/cache.js:23` | `tests/integration/cover/741-cover-long-term-cache.test.js` | 已实现 |
| 742 | GM-147 | `src/server/cover/fetcher.js:47; src/server/cover/fetcher.js:143; src/server/platform/adapters/pixiv.js:19` | `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js` | 已实现 |
| 743 | GM-149 | `src/server/cover/routes.js:41; src/web/waterfall/CardContextMenu.vue:21; src/web/waterfall/cover-api.js:23` | `tests/integration/cover/743-purge-artist-only.test.js` | 已实现 |
| 744 | GM-211 | `src/web/waterfall/WaterfallCard.vue:11; src/web/waterfall/WaterfallCard.vue:151; src/web/waterfall/layout-model.js:33` | `tests/unit/cover/744-masonry-layout-stability.test.js` | 已实现 |
| 745 | GM-229 | `src/server/cover/generator.js:199; src/server/cover/generator.js:169` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/fetcher.js:30; src/server/cover/generator.js:139; src/server/cover/generator.js:176; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:63; src/server/cover/generator.js:139` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/stream-wiring.js:20; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:110` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:51; src/server/cover/generator.js:176; src/web/waterfall/WaterfallMasonry.vue:137; src/web/waterfall/WaterfallPage.vue:374` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单与最新指纹

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`added=20, modified=24, removed=0`）

### 新增（20）
- 源码（7）：`src/server/cover/cache.js`（4,389 B）、`src/server/cover/fetcher.js`（5,749 B）、`src/server/cover/generator.js`（7,739 B）、`src/server/cover/routes.js`（2,503 B）、`src/server/wiring/cover-domain.js`（905 B）、`src/web/shell/cover-events.js`（405 B）、`src/web/waterfall/cover-api.js`（1,099 B）。
- 测试（13）：`tests/integration/cover/741-cover-long-term-cache.test.js`、`tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`、`tests/integration/cover/743-purge-artist-only.test.js`、`tests/integration/cover/745-on-demand-after-purge.test.js`、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/cover/750-reopen-artist-recovery.test.js`、`tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/cover/740-offline-placeholder-keeps-card.test.js`、`tests/unit/cover/744-masonry-layout-stability.test.js`、`tests/unit/cover/747-failed-retry-yields.test.js`、`tests/unit/cover/748-inplace-replace-cover-ready.test.js`、`tests/unit/cover/749-placeholder-clickable-detail.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`。

### 修改（24）
- 账目（1）：`artifacts/B06/fill.json`。
- 服务端（10）：`src/server/artist-panel/stream.js`、`src/server/crawl/task-routes.js`、`src/server/http/routes.js`、`src/server/main.js`（19,950 B）、`src/server/platform/adapters/pixiv.js`、`src/server/platform/ui-pref-catalog.js`、`src/server/preview/cache.js`、`src/server/waterfall/repository.js`、`src/server/waterfall/snapshot.js`、`src/server/waterfall/view.js`。
- 前端（8）：`src/web/main.js`、`src/web/shell/SettingsDialog.vue`（11,160 B）、`src/web/shell/stream-wiring.js`、`src/web/waterfall/CardContextMenu.vue`、`src/web/waterfall/WaterfallCard.vue`（6,367 B）、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`（19,845 B）、`src/web/waterfall/layout-model.js`。
- 守卫测试（5）：`tests/integration/identity/schema-negative.test.js`、`tests/integration/waterfall/prefs-restart.test.js`、`tests/unit/platform/egress-whitelist.test.js`、`tests/unit/platform/m7-negatives.test.js`、`tests/unit/web/1041-stream-wiring.test.js`。
- 本批交付产物（基线外）：`artifacts/B06/m3/rows-b06-m3.csv`、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-fix-t1.md`。

- **最新候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=894 BYTES=62758 SHA=80743ff0b5ec18dae60893bc1d5b30d1f2f19f42f7155819bc036d4d5b24f125`

## 4. 全量门禁实跑输出

- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,950 B、`src/web/waterfall/WaterfallPage.vue` 19,845 B、`src/server/cover/generator.js` 7,739 B、`src/server/cover/fetcher.js` 5,749 B）
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-TfuPBlq8.js 446.19 kB`，`✓ built in 25.01s`（exit code 0）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1655`，exit code 0（0 fail）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1391`
- **归属快照**：`SNAPSHOT modules=323 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`（`EXTENDS=[]`）
- **两账对账**：`CSV_ROWS=13 FIELD_DIFF=0 LOC_BAD=0`

## 5. 最高要求第 2–5 项逐条自证

- **第 2 项（模块化）**：`fetcher.js` 与 `generator.js` 按「选源与原比例缩放」vs「视口队列、代次、退避」拆为两个共灭模块；`platformPool` 经 `main.js → http/routes.js → cover-domain.js → fetcher.js` 单向注入；零新增 `extends`（`EXTENDS=[]`）；状态持有者仅 `cover-events.js`（`@state-holder` 登记与 `state=6` 一致）；全部代码文件 ≤ 20,000 B（`CODE_COUNT=0`）。
- **第 3 项（禁止补丁套补丁）**：P 站封面单一权威收口至 `pixiv.js#pickProportionalCoverUrl`，`fetcher.js` 去除向 `originUrl` 的回退；高清容量默认值与校验单一权威收口至 `ui-pref-catalog.js`，移除 `preview/cache.js` 与 `SettingsDialog.vue` 重复默认值。
- **第 4 项（禁止给不存在的东西加判定、校验）**：移除 `services.cover ??`、`cover-domain.js` 的 `cache` 返回、`cover/cache.js` 的 `now`/`cachedAt` 与 `read().artistId`、`cover-api.js` 的 `purged` 字段、`preview/cache.js` 对上游已规范化正整数的重复校验，以及多余测试专用常量导出。
- **第 5 项（必须留下良好的修改空间）**：视口全量范围通过既有 `snapshot.itemsOf(viewId)` 单一冻结视图提供，无第二套状态查询；`stream-wiring` 统一处理 `cover-ready` 与 `open` 断线重连补取。

B06_M3_FIX_T1: DONE 9 / PARTIAL 0
