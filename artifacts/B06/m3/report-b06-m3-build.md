# B06 M3 施工交付报告

## 1. 范围与红态实录

本批（B06 M3）交付封面缓存与按需调度 13 条 seq（`69, 79, 740, 741, 742, 743, 744, 745, 746, 747, 748, 749, 750`），并落实用户 2026-11-26 硬要求（P 站 `fetchIllustPages` 对外暴露原比例封面 URL、本地完整原图缩放重生保持原图原始宽高比）。

- **测试先行 · 红态实录**（先写入全部 13 个 `<seq>-<语义>.test.js` 文件并运行 `node --test` 验证真实红态，再开始实现）：
  - `tests/integration/cover/741-cover-long-term-cache.test.js`、`742`、`743`、`745`、`746`、`750` 等：`ERR_MODULE_NOT_FOUND`（`src/server/cover/cache.js` / `generator.js` / `routes.js` 尚未创建）；
  - `tests/integration/preview/69-hd-cache-max-bytes.test.js`、`tests/unit/preview/79-no-custom-cache-dir.test.js`、`tests/unit/cover/740`、`744`、`748`、`749`：`AssertionError`（`ui-pref-catalog.js` 未注册 `hd_preview_cache_max_bytes`、`WaterfallCard.vue` 未接入封面与占位等）。

## 2. 13 seq 逐条对照表（与 `artifacts/B06/fill.json`、`artifacts/B06/m3/rows-b06-m3.csv` 同源）

| seq | id | 实现位置 (`loc`) | 可运行证据 (`ev`) | 状态 |
|---:|---|---|---|---|
| 69 | G-CAND-75 | `src/server/platform/ui-pref-catalog.js:14; src/server/preview/cache.js:25; src/web/shell/SettingsDialog.vue:197` | `tests/integration/preview/69-hd-cache-max-bytes.test.js; tests/integration/preview/preview-cache.test.js` | 已实现 |
| 79 | G-CAND-85 | `src/server/platform/ui-pref-catalog.js:17; src/server/cover/cache.js:33` | `tests/unit/preview/79-no-custom-cache-dir.test.js` | 已实现 |
| 740 | GM-120 | `src/server/cover/routes.js:26; src/web/waterfall/cover-api.js:4; src/web/waterfall/WaterfallCard.vue:21` | `tests/unit/cover/740-offline-placeholder-keeps-card.test.js` | 已实现 |
| 741 | GM-139 | `src/server/cover/cache.js:64; src/server/cover/cache.js:129; src/server/preview/cache.js:25` | `tests/integration/cover/741-cover-long-term-cache.test.js` | 已实现 |
| 742 | GM-147 | `src/server/cover/generator.js:104; src/server/cover/generator.js:199; src/server/platform/adapters/pixiv.js:19` | `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js` | 已实现 |
| 743 | GM-149 | `src/server/cover/routes.js:41; src/web/waterfall/CardContextMenu.vue:21; src/web/waterfall/cover-api.js:23` | `tests/integration/cover/743-purge-artist-only.test.js` | 已实现 |
| 744 | GM-211 | `src/web/waterfall/WaterfallCard.vue:11; src/web/waterfall/WaterfallCard.vue:139; src/web/waterfall/layout-model.js:33` | `tests/unit/cover/744-masonry-layout-stability.test.js` | 已实现 |
| 745 | GM-229 | `src/server/cover/generator.js:318; src/server/cover/generator.js:288` | `tests/integration/cover/745-on-demand-after-purge.test.js` | 已实现 |
| 746 | GM-230 | `src/server/cover/generator.js:261; src/server/cover/generator.js:295; src/web/waterfall/layout-model.js:73` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js` | 已实现 |
| 747 | GM-305 | `src/server/cover/generator.js:74; src/server/cover/generator.js:261` | `tests/unit/cover/747-failed-retry-yields.test.js` | 已实现 |
| 748 | GM-306 | `src/server/artist-panel/stream.js:26; src/web/shell/stream-wiring.js:16; src/web/shell/cover-events.js:9; src/web/waterfall/WaterfallCard.vue:105` | `tests/unit/cover/748-inplace-replace-cover-ready.test.js` | 已实现 |
| 749 | GM-307 | `src/web/waterfall/WaterfallCard.vue:21; src/web/waterfall/WaterfallCard.vue:22` | `tests/unit/cover/749-placeholder-clickable-detail.test.js` | 已实现 |
| 750 | GM-313 | `src/server/cover/routes.js:51; src/server/cover/generator.js:295; src/web/waterfall/WaterfallMasonry.vue:137; src/web/waterfall/WaterfallPage.vue:37` | `tests/integration/cover/750-reopen-artist-recovery.test.js` | 已实现 |

## 3. 相对 `D:/tmp/b06-m3/baseline.json` 的新增/修改清单

（相对 `D:/tmp/b06-m3/baseline.json` 875 项精确比对：`added=19, modified=21, removed=0`）

### 新增文件（19）
- **服务端与前端源码（6）**：
  - `src/server/cover/cache.js`（4,365 B）
  - `src/server/cover/generator.js`（12,450 B）
  - `src/server/cover/routes.js`（2,215 B）
  - `src/server/wiring/cover-domain.js`（933 B）
  - `src/web/shell/cover-events.js`（405 B）
  - `src/web/waterfall/cover-api.js`（1,161 B）
- **测试用例（13）**：
  - `tests/integration/cover/741-cover-long-term-cache.test.js`
  - `tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js`
  - `tests/integration/cover/743-purge-artist-only.test.js`
  - `tests/integration/cover/745-on-demand-after-purge.test.js`
  - `tests/integration/cover/746-visible-priority-and-pool-tier.test.js`
  - `tests/integration/cover/750-reopen-artist-recovery.test.js`
  - `tests/integration/preview/69-hd-cache-max-bytes.test.js`
  - `tests/unit/cover/740-offline-placeholder-keeps-card.test.js`
  - `tests/unit/cover/744-masonry-layout-stability.test.js`
  - `tests/unit/cover/747-failed-retry-yields.test.js`
  - `tests/unit/cover/748-inplace-replace-cover-ready.test.js`
  - `tests/unit/cover/749-placeholder-clickable-detail.test.js`
  - `tests/unit/preview/79-no-custom-cache-dir.test.js`

### 修改文件（21）
- **服务端（7）**：
  - `src/server/artist-panel/stream.js`（新增并导出 `COVER_READY = 'cover-ready'`）
  - `src/server/http/routes.js`（组合根注入 `maxBytesOf` 至 `createPreviewCache`，装配 `createCoverWiring` 并传入 `publishCover`）
  - `src/server/main.js`（19,934 B；导入 `COVER_READY` 并向 `services` 注入 `publishCover`）
  - `src/server/platform/adapters/pixiv.js`（`pickProportionalCoverUrl` 优先 `urls.small`→`urls.regular`→`urls.original` 对外暴露原比例 `coverUrl`）
  - `src/server/platform/ui-pref-catalog.js`（注册 `HD_PREVIEW_CACHE_MAX_BYTES`、`DEFAULT_HD_PREVIEW_CACHE_MAX_BYTES = 128 MiB` 与 `parseHdPreviewCacheMaxBytes` 正整数校验）
  - `src/server/preview/cache.js`（支持注入 `maxBytesOf`，命中后按最新上限淘汰且不影响在途/已打开预览）
  - `src/server/waterfall/repository.js`（`previewFacts` 增返回 `artistId: row.artistId`）
- **前端（8）**：
  - `src/web/main.js`（SSE 监听转发 `'cover-ready'`）
  - `src/web/shell/SettingsDialog.vue`（11,101 B；新增 `hd_preview_cache_max_bytes` MiB 数值设置项，无缓存目录设置与清空按钮）
  - `src/web/shell/stream-wiring.js`（新增 `'cover-ready'` 处理分发至 `publishCoverEvent`）
  - `src/web/waterfall/CardContextMenu.vue`（3,238 B；新增「清理该画师封面缓存」并调用 `purgeArtistCover`）
  - `src/web/waterfall/WaterfallCard.vue`（5,983 B；互斥 `<img v-if="coverUrl">` / `<div v-else>` 占位、`loadCover` 单次请求与 `onCoverChanged` 原地替换/画师清理回占位）
  - `src/web/waterfall/WaterfallMasonry.vue`（5,703 B；计算并 emit `viewport` 三组分组）
  - `src/web/waterfall/WaterfallPage.vue`（19,735 B；`@viewport="scheduleCovers"` 接线）
  - `src/web/waterfall/layout-model.js`（新增 `viewportGroups` 划分 `visible / imminent / rest`）
- **账目与守卫测试（6）**：
  - `artifacts/B06/fill.json`（新增 13 条 seq 落点与证据）
  - `tests/integration/identity/schema-negative.test.js`（`M3_CACHE_COVER_FILES` 登记本批 6 个封面缓存/事件/清理前端文件）
  - `tests/integration/waterfall/prefs-restart.test.js`（补充 `hd_preview_cache_max_bytes` 持久化校验）
  - `tests/unit/platform/egress-whitelist.test.js`（登记 `src/server/cover/generator.js`）
  - `tests/unit/platform/m7-negatives.test.js`（登记 `/api/cover` 前缀）
  - `tests/unit/web/1041-stream-wiring.test.js`（补充 `cover-ready` 用例覆盖）
- **本批交付物（未计入基线对比范围）**：`artifacts/B06/m3/rows-b06-m3.csv`（13 行）、`artifacts/B06/m3/contract-snapshot.json`、`artifacts/B06/m3/report-b06-m3-build.md`。

- **候选指纹（`node D:/tmp/b05-fp.cjs`）**：
  - `FILE=893 BYTES=62703 SHA=b11c1288b1030d5060e955a1d3d3cc7f42963b9fda098dfe989968a3738984f1`

## 4. 全量门禁实跑输出

- **对账门禁**：`CSV_ROWS=13`、`FIELD_DIFF=0 LOC_BAD=0`
- **归属快照**：`SNAPSHOT modules=322 seq=96/13 missing=0 state=6 out=artifacts/B06/m3/contract-snapshot.json`（`EXTENDS: []`）
- **四校验器**：
  - `PASS V1–V7`
  - `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `PASS BATCH-TABLE B06`
  - `PASS ZERO-READER keys=1390`
- **单文件体积机检（代码文件 >20000 B）**：`CODE_COUNT=0`（`src/server/main.js` 19,934 B、`src/web/waterfall/WaterfallPage.vue` 19,735 B、`src/server/cover/generator.js` 12,450 B）
- **全量单元+集成测试**：`node --test --test-concurrency=4 --test-reporter=dot "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `DOT_PASS_COUNT=1648`，exit code 0（0 fail）
- **生产构建**：`npm.cmd run build` → `../../dist/web/assets/index-DCfK8hgu.js 445.94 kB`，`✓ built in 23.61s`（exit code 0）

## 5. 最高要求第 2–5 项逐条自证与删除自检

- **第 2 项（模块化）**：
  - **依赖接口不依赖实现**：封面调度/缓存装配独立放在 `src/server/wiring/cover-domain.js`，`cover-domain.js` 不直接 `import` `artist-panel/stream.js`，而由组合根 `src/server/main.js` 经 `services.publishCover` 注入发布函数；前端卡片与菜单通过 `cover-api.js` 与 `cover-events.js` 导出接口解耦。
  - **单一职责与删除自检**：
    - `src/server/cover/cache.js` 仅负责普通封面长期磁盘缓存原子读写（`.part-` + 失败 `safeUnlink`）与按画师清理；移走则失去磁盘持久化，生成队列逻辑不受影响。
    - `src/server/cover/generator.js` 仅负责优先队列调度、本地保比例缩放与远端按需取图；移走则失去按需生成调度，静态接口解析与其余域照常运行。
    - `src/web/shell/cover-events.js` 仅负责前端 `COVER_READY` / `artist-purged` 事件总线；`src/web/waterfall/cover-api.js` 仅负责 `/api/cover/*` 请求与排程调用。
  - **组合优先于继承**：`EXTENDS: []`，未新增任何 `extends`。
  - **状态纪律**：`src/web/shell/cover-events.js:2` 按 `@state-holder coverListeners write=onCoverChanged read=publishCoverEvent` 精确登记，并与 `contract-snapshot.json`（`state=6`）一致。
  - **单文件上限 20 KB**：将 `cover-domain.js` 独立出 `main.js`（19,934 B），将 `cover-events.js` 与 `cover-api.js` 独立出 `WaterfallPage.vue`（19,735 B），全仓代码文件超限计数 `CODE_COUNT=0`。
- **第 3 项（禁止补丁套补丁）**：封面长期缓存与高清临时预览缓存按规范分目录与模块独立实现；所有远端取图经 `http-get` 与 `port-pool` 唯一通道，无兼容层或旁路。
- **第 4 项（禁止给不存在的东西加判定、校验）**：不留 `clearAll` 全站清封面接口、不留缓存目录自定义偏好键（seq 79）、不留轮询轰炸与死分支（`PASS ZERO-READER keys=1390`）。
- **第 5 项（必须留下良好的修改空间）**：P 站原比例封面选择逻辑收口于 `pixiv.js#pickProportionalCoverUrl`，封面缓存目录规则收口于 `src/server/cover/cache.js`，视口分组计算收口于 `layout-model.js#viewportGroups`，后续扩展互不牵连。

B06_M3_BUILD: DONE 13 / PARTIAL 0
