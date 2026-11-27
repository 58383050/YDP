# B09 第三段 · 前端「杂图反查结果页」施工报告

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」），逐条表态见 §9。
本单只做前端；`src/server/`、后端端点、数据库、迁移一律未改动。

## 1. 交付清单（文件 → 导出/组件 → 调用方）

| 文件 | 导出／组件 | 字节 | 调用方 |
|---|---|---|---|
| `src/web/misc-search/misc-search-api.js` | `createBatch`／`advanceBatch`／`readBatch`／`closeBatch` | 1273 | `MiscSearchPage.vue`（唯一消费者；四端点唯一 HTTP 出口） |
| `src/web/misc-search/misc-search-labels.js` | `SOURCE_LABELS`／`VERDICT_LABELS`／`ATTEMPT_STATUS_LABELS`／`NOT_QUERIED_REASONS`／`FAILURE_REASONS`／`IMAGE_STATUS_LABELS`／`ZONE_TITLES`／`VIEW_ARTIST_LABELS`／`VIEW_ARTIST_REASONS`／`labelOf` | 1855 | `result-model.js`、`view-artist.js`、`MiscSearchPage.vue` |
| `src/web/misc-search/result-model.js` | `resultZones`／`zoneTotals`／`imageRowOf` | 3038 | `MiscSearchPage.vue`；`tests/unit/web/524-*` |
| `src/web/misc-search/view-artist.js` | `viewArtistAction` | 2242 | `result-model.js`（每组的 `action`）；`tests/unit/web/525-*` |
| `src/web/misc-search/open-artist.js` | `openArtistTarget` | 543 | `MiscSearchPage.vue#onViewArtist`（唯一调用方） |
| `src/web/misc-search/MiscSearchPage.vue` | 组件 `MiscSearchPage` | 14026 | `src/web/App.vue`（`route.page === 'misc-search'` 分支） |
| `src/web/shell/routes.js`（改） | `parseHash` 增 `#/misc-search` | — | `src/web/main.js` 挂载入口 |
| `src/web/App.vue`（改） | 分支 + `import` + `components` 注册 | — | 根实例 |

单文件全部 ≤ 20 000 B（最大 14 026 B）；`src`/`tests` 代码面 `>20000` count=0（唯一超限件是既有的
`src/server/pinyin-table.json`、`src/server/tag-cn.json` 数据文件，非本单产物、不在钩子扩展名内）。

## 2. 路由（seq 524）

`src/web/shell/routes.js` 只加一条精确形态，沿用 499 纪律（不猜批次号、不做深链）：

```js
if (h === '/misc-search') return { page: 'misc-search' };
```

`App.vue` 加 `<MiscSearchPage v-else-if="route.page === 'misc-search'" />` 与对应 import/注册；
不新建第二套路由表。批次由页面内按钮发起，不写进 hash。

## 3. 四区与逐图证据（seq 524）

- 四区来自 `GET /api/misc-search/batches/:id` 原样：`groups`／`unknown`／`conflict`／`failed`
  （`src/server/misc-search/view.js#viewOf`）。`resultZones()` 只做「记录 → 渲染行」映射，
  **不合并、不重排、不跨来源合并**。
- 每张图固定三行来源状态（`Yande.re`／`IQDB`／`SauceNAO`）：已查询取 `attempts`，
  未查询取 `notQueried` 并显示原因（`stopped_after_verified` → 「已核实原创，停止后续查询」），
  两者都没有则标 `absent`——不补一条「已查询」冒充。
- 逐图详情显示：本地路径（`root + relPath`）、状态文案、可信链接（只取 `originalUrl`）、
  失败原因、三站状态/判定/候选数。分组只作视图，不删原图维度。

## 4. 「查看画师」三态落点（seq 525）

状态只认后端 `view.js#artistViewOf` 的判定，前端不二次判身份（`view-artist.js` 纯函数）：

| 后端态 | 实际返回字段 | 按钮 | 落点 |
|---|---|---|---|
| `registered` | `{ state, artistId, name }` | 可用「查看画师」 | `openArtistTarget()` → 既有画师侧栏：`setPanelMode('search')` ＋ `setViewingArtist(artistId)` ＋ `setPanelOpen(true)`。按内部稳定画师 ID 定位，不按重名（G-CAND-546 原文），不新建画师页 |
| `unregistered` | `{ state, platform, accountUid, artist }` | **禁用**「核实并添加画师」＋原因提示 | **缺口**：见 §5 第 1 条 |
| `disputed` | `{ state, platform, accountUid, candidates }` | 可用「查看证据」 | 就地展开该组逐图来源状态与候选证据，不打开画师面板、不提供任何身份确认落点 |

「查看画师」入口只渲染在已核实分组标题行；未知／冲突／失败区行不携带任何画师动作
（用例 `524 只有已核实分组带「查看画师」动作…` 反证）。

## 5. 缺口（阻断项，须后端/后续批次补）

1. **`unregistered` → 既有「一次处理一位画师」添加流程不存在**（本单按任务口径禁用按钮）。
   实测依据：
   - `src/server/identity/binding.js:45` 的 `registerArtist()` **零生产调用方**（全仓 `rg "registerArtist\("` 另有测试调用方，生产代码零调用）；
   - `src/server/identity/routes.js` 无创建画师端点：`POST /api/accounts` 要求已存在的 `artistId`
     （`writeBinding` → `requireArtist`），`POST /api/binding-candidates/:id/confirm` 只能确认
     **已带 `artist_id`** 的候选；
   - `denyCandidate({ createIndependentArtist: true })` 是唯一会新建画师的分支
     （`binding.js:194`），但它以「已存在的候选」为前提，而候选只由「对某个已存在 artistId 调
     `/api/identify`」产生（`identify.js#resolve` 无 `artistId` 时只返回候选、不落库）。
   缺的是：**「以平台稳定 UID 新建画师并绑定」的人工入口（端点＋服务）**。补齐前不得自造第二套注册。
2. **单图缩略图**：后端没有杂图本地字节端点（`/api/preview/hd/:workId` 只服务已入库作品，
   `src/server/preview/routes.js`）。本页只显示本地路径，不渲染伪造预览，也不用外链冒充。
   若要缩略图，需后端提供只读的杂图字节端点（本单禁改后端）。

## 6. seq → 用例 → 红/绿 → 统计

| seq | 用例文件 | 用例名 | 红态（实现前） | 绿态 |
|---|---|---|---|---|
| 524 | `tests/unit/web/524-misc-search-result-model.test.js` | `524 四区互斥独立：…` | 模块不存在 → ERR_MODULE_NOT_FOUND | PASS |
| 524 | 同上 | `524 分组数量只取返回载荷：…` | 同上 | PASS |
| 524 | 同上 | `524 逐图证据按来源返回顺序呈现：…` | 同上 | PASS |
| 524 | 同上 | `524 只有已核实分组带「查看画师」动作；…` | 同上 | PASS |
| 524 | `tests/unit/web/routes.test.js` | `B09 #/misc-search 精确形态解析；…` | `{page:'home'}` ≠ `{page:'misc-search'}` | PASS |
| 525 | `tests/unit/web/525-misc-search-view-artist.test.js` | `525 已登记：…` | 模块不存在 | PASS |
| 525 | 同上 | `525 未登记：既有「一次处理一位画师」落库面不存在，按钮禁用并如实给原因` | 模块不存在 | PASS |
| 525 | 同上 | `525 存疑：只给查看证据，…` | 模块不存在 | PASS |
| 525 | 同上 | `525 打开既有侧栏：…` | 模块不存在 | PASS |
| 525 | 同上 | `525 只读面：本域 api 只导出四个既有端点调用，…` | 模块不存在 | PASS |

红态实跑证据（实现前，节选）：

```
✖ B09 #/misc-search 精确形态解析；尾随路径/查询/前缀相似一律回 home
  actual:   { page: 'home' }
  expected: { page: 'misc-search' }
```

绿态：`node --test tests/unit/web/524-misc-search-result-model.test.js tests/unit/web/525-misc-search-view-artist.test.js tests/unit/web/routes.test.js`
→ `tests 13 / pass 13 / fail 0`。

构建：`node node_modules/vite/bin/vite.js build` → `✓ built in 18.60s`，EXIT=0。

## 7. 三项自答

1. **视觉取自原件哪几行类名**：`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`
   **第 66 行 `customStyle`** 的 `.posts-image-card{margin-bottom:8px}`（8px 紧凑间距）、
   `.justified-container .posts-image-card{background-color:#dcdcdc}`（卡片底色 #dcdcdc）、
   `.justified-container .post-image{border-radius:4px}`（圆角 4px）、
   `.posts-image-card:hover`（悬停过渡反馈，本页 `.ms__row:hover` 同口径）；
   **第 64 行 `ydStyle`** 的 `#post-list img.preview{border-radius:5px}` 与
   `.mm-masonry{--gap:24}` 作为同类构件参照。本页未引入新配色体系或新间距刻度：
   间距/圆角/字号数值走既有 `src/web/shell/tokens.json`（`gapPx:8`、`radiusPx:6`、
   `controlFontSizePx:13`）。
2. **分组数量为什么不是前端自算**：组内数量取 `group.images.length`，区总数取响应里的
   `counts`（`verified`／`no_match`／`conflict`／`failed`）——两者都是后端 `groupByArtist()` 与
   `repository.countByStatus()` 的既有事实。前端不扫描图片自己数、不估算、不把 0 当未知。
   用例 `524 分组数量只取返回载荷` 直接断言这一点。
3. **为什么没有批量入口**：G-CAND-546 明确禁止批量添加画师、一键导入分组、批量改名/移动/删除。
   本页只有「开始反查／继续反查／关闭批次」（都作用于本批次，且是后端既有四端点）＋每组的
   单个「查看画师」；没有任何多选、批量、导入、删除控件。`misc-search-api.js` 只导出四个既有端点
   函数，用例 `525 只读面…` 以导出面清单反证没有第五个写入面。

## 8. 未覆盖项与原因

- **e2e 未跑**：本批交付为纯前端结果页，`tests/e2e/` 无 misc-search spec；页面依赖真实批次数据，
  后端三站默认 `createUnconnectedSources()` 零外连（`sources.js`），e2e 只能验「全部失败区」一种形态，
  覆盖价值低于维护成本。未覆盖项：真实三站返回下的四区渲染、点击「查看画师」后的侧栏定位。
  这两项建议在 B09 收口 e2e 中与后端联调时补。
- **`node --test` 全量**：本单相关用例全绿；全量存在 9 条失败，全部位于并发在途的 B05 M5 会话链
  （`tests/unit/waterfall/similarity-session.test.js`、`tests/unit/web/1068-selection-wiring.test.js`、
  `tests/unit/web/1041-stream-wiring.test.js`、`tests/unit/web/689-notify-sink.test.js`），
  依赖 `src/web/waterfall/similarity-session.js`（本单未改，mtime 11:28 由他人在途改动）。
  排除本单新增用例后重跑全量，失败集合不变（1201 tests／1191 pass／9 fail），可证与本单无关。
- **`verify-readers.mjs` FAIL**：`TEST_ONLY createStreamHandlers.waterfall-changed`
  （`src/web/shell/stream-wiring.js:14`，B05 M5 在途，本单未改）。
  其余三条校验器 PASS：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、
  `PASS BATCH-TABLE B09`。

## 9. 五项自证（逐条表态）

1. **功能完整**：seq 524（四区＋逐图证据）与 seq 525（三态入口＋只读）均有可运行用例，
   文件与用例名见 §6；未交付部分（缩略图、未登记态落点）已在 §5 写明缺口与缺失项，不冒充已实现。
2. **模块化**：纯逻辑（`result-model.js`／`view-artist.js`）无 Vue/DOM/网络依赖，可脱离 UI 在
   `node --test` 下执行；网络只在 `misc-search-api.js` 一个出口；依赖单向
   （组件 → result-model/view-artist/open-artist/api，反向零 import）；无 `extends`；
   无模块级可变状态（无 `@state-holder` 新增），会话态只经既有 `shell/store.js` 写入口。
   全部文件 ≤ 20 000 B，按功能边界预拆（api／labels／model／action／open／page 各一职责）。
3. **禁止补丁套补丁**：路由只有 `routes.js` 一处权威实现；来源顺序/文案只在 `misc-search-labels.js`
   一处；四端点只在 `misc-search-api.js` 一处；无覆写、无兼容层。
4. **禁止给不存在的东西加判定**：无「以后可能」空态分支（`absent` 是后端真实可能形态，非预留）；
   不重复校验后端已保证的不变量（不重判三态、不自算数量）；每个导出都有调用方（§1）。
5. **良好的修改空间**：一个小改动（例如加一种未查询原因）只动 `misc-search-labels.js` 一张表；
   三态落点集中在 `view-artist.js` 一处；同一事实不重复表示（数量只在载荷、来源名只在一张表）。
