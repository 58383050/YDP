# 第四阶段补充基准｜瀑布流 UI 与反查缺测归档报告

- 批次：B03
- 日期：2026-12-19
- 角色：节省额度链 Group（只读共享产品/测试/配置/矩阵/dist/运行库；仅隔离副本施工）
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase4-supplemental-baseline.md`
- 隔离副本：`D:\tmp\r275-phase4-supplemental-20261219`
- 补丁：`artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline-tests.patch`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline/`
- 结论：本补丁为**测试基准归档**，不是产品验收、不是实机通过、不是发布。产品红态与拟定接口红态严格分开记录；未改共享产品与测试。

## 0. 结论摘要

1. **补丁**：21 个文件，`+1398/-13`，84,923 bytes，SHA256 `6FA18DB26E445E5388A7548154BB841F41143223264C31B7C30AE60822D2D733`；全部为 `tests/` 路径。原 `phase4-waterfall-ui-baseline-tests.patch` 的 17 个文件段逐段比对**字节级不变**（COMMON_CHANGED=0），新增 4 个文件、274 行。
2. **Node 定向红绿**：19 个文件、**86 tests / 22 pass / 64 fail / 0 skipped**（exit 1）。分组：原归档新增 67 例（6 绿/61 红）、旧测试纠偏 14 例（11 绿/3 红）、本轮新增 5 例（5 绿/0 红，均为 Node 例；角标 e2e 另计）。
3. **既有 473/1068 回归**：12 tests / 12 pass / 0 fail（exit 0）。
4. **浏览器**：新增角标穿透 e2e 1 红（真实产品缺口）；r13 全文件 4 例 3 绿/1 红（circle 色真实缺口）；688/1068 滚动隔离 3 例全绿；仪表盘短标签 1 绿；04-05 既有 e2e 定向 2 绿，另有 1 个既有面板用例账号标签漂移、1 个环境缺服务后另跑绿。
5. **红态分诊**：64 个 Node 红中，仅 **8 例直接对应当前真实代码面的缺口**（522×1、525×2、角标结构×2、circle 结构×3）；其余 **56 例为阶段功能未实现/拟定模块不存在**（分辨率 15、杂图入口与路径/通知 24、簇代表与 not found/建表优先 17）。64 红不得表述为 64 个独立产品 Bug。浏览器侧另有角标穿透 1 红、circle 色 1 红，分别与上述结构红同根因，不重复计为新缺陷。
6. **未执行**：真实三站联网、真实调度/限流、真实桌面构建实机、全仓 Node/全量门禁、未列出的浏览器用例。报告第 8 节逐项登记，不提前销账。

> 说明：派单头 `SEQ=` 未填具体值，本单不据此宣称 seq 校验通过；下表按已生效台账、现行 2308 义务矩阵与测试原文逐条列出实际 seq/裁决映射。`BATCH=B03` 仅为本轮归档批次。

## 1. 基线与隔离环境

### 1.1 基线

隔离副本是从共享工作树只读快照复制的独立工程，不是共享仓库提交：

| 项 | 值 |
|---|---|
| 隔离副本 | `D:\tmp\r275-phase4-supplemental-20261219` |
| 本地基线提交 | `2a9fb959d5b01c4baa2d850e459dd8b8624f97b0`（本地根提交） |
| `src` tree | `5a913c971fad64b09277bd5a41d3fa65d19b5f19` |
| `tests` tree | `120f57cfb4fc5579ed1939e1d2d3a971089087b0` |
| `package.json` blob | `c4f0739b39aba873186fa8b497613939e7052427` |
| `package-lock.json` blob | `3ba62f1170e10e89a90fe3d63ed5ee626aea6edf` |
| Node / npm | `v24.21.0` / `11.19.0` |
| OS | Microsoft Windows NT 10.0.19045.0 |

核对时共享仓库 `HEAD` 为 `d3ab260`，但共享工作树有大量并行未提交/未跟踪内容；因此本单用上述 **tree/blob 哈希**锁定实际快照，而不是把共享 `HEAD` 当作基线。

### 1.2 隔离数据、端口与构建物

- 所有 Node 测试使用临时 SQLite 真库（`mkdtemp`）与临时目录；未复制生产数据、备份、Cookie、key、真实图片。
- 所有 e2e 使用 `tests/e2e/fixtures/waterfall-env.js` 的进程内真实服务 + 临时真库 + 隔离 `dist/web`；端口经 `listenFree` 动态分配，不复用生产服务。
- 仪表盘短标签例按 `playwright.config.js` 自起隔离服务 `127.0.0.1:15199`，`R275_DATA_DIR` 指向隔离目录；运行完确认 `15199` 无监听残留。
- 构建只在隔离副本执行：`npm run build` 退出 0，`vite v5.4.21`，`built in 25.56s`；产物 `dist/web` 3 文件、1,552,679 bytes。共享 `dist` 未被写入。
- 已应用原 `phase4-waterfall-ui-baseline-tests.patch`（17 文件、`+1124/-13`）后构建；再追加本轮 4 个测试文件。构建物只用于隔离 e2e。

### 1.3 浏览器运行形态

- 系统 Chrome（`channel: 'chrome'`），`playwright.phase4.config.js`：`workers: 1`、`testDir: './tests/e2e'`、输出到隔离 `phase4-supplemental-logs/playwright-results`。
- 该配置只设运行形态，不改产品断言；不使用 `--no-verify`、不提高 20KB 阈值、不跳过失败例。

## 2. 补丁范围与原补丁差异

### 2.1 统计

| 项 | 原补丁 | 本补丁 |
|---|---:|---:|
| 文件数 | 17 | 21 |
| 新增行 | 1124 | 1398 |
| 删除行 | 13 | 13 |
| 大小 | 71,299 bytes | 84,923 bytes |
| SHA256 | `69DDD3F3DC8DBD7AA3583832D1EBBDFC8C392BE19DADF1CC267A82243671DCCF` | `6FA18DB26E445E5388A7548154BB841F41143223264C31B7C30AE60822D2D733` |

### 2.2 与原补丁的逐文件差异

- 将两个补丁按 `diff --git` 段拆分，对原 17 个文件段逐段比较：`COMMON_CHANGED=0`，原文件段无任何字节变化。
- 新增 4 个文件、共 274 行（1398 − 1124；删除行不变）：
  - `tests/e2e/phase4/phase4-tag-badge-layer.spec.js`（1 例，真实浏览器红）
  - `tests/integration/phase4/phase4-general-tags.test.mjs`（1 例，绿）
  - `tests/integration/phase4/phase4-multi-artist-order.test.mjs`（2 例，绿）
  - `tests/unit/web/phase4/phase4-multi-completion-session.test.mjs`（2 例，绿）

### 2.3 文件清单（21）

| 组 | 文件 | 例数 |
|---|---|---:|
| 旧测试纠偏 | `tests/e2e/waterfall/r13-visual-alignment.spec.js` | 4 e2e（既有文件） |
| 旧测试纠偏 | `tests/unit/misc-search/522-source-order.test.js` | 5 |
| 旧测试纠偏 | `tests/unit/web/525-misc-search-view-artist.test.js` | 9 |
| 原归档新增 | `tests/unit/phase4/phase4-resolution-filter-model.test.mjs` | 7 |
| 原归档新增 | `tests/unit/phase4/phase4-source-version-admission.test.mjs` | 5 |
| 原归档新增 | `tests/integration/phase4/phase4-resolution-filter-view.test.mjs` | 5 |
| 原归档新增 | `tests/unit/phase4/phase4-cluster-representative.test.mjs` | 5 |
| 原归档新增 | `tests/unit/phase4/phase4-not-found-move.test.mjs` | 6 |
| 原归档新增 | `tests/integration/phase4/phase4-not-found-move-batch.test.mjs` | 3 |
| 原归档新增 | `tests/unit/phase4/phase4-import-artist.test.mjs` | 6 |
| 原归档新增 | `tests/unit/phase4/phase4-reverse-search-priority.test.mjs` | 3 |
| 原归档新增 | `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs` | 7 |
| 原归档新增 | `tests/unit/phase4/phase4-misc-folder-path.test.mjs` | 5 |
| 原归档新增 | `tests/integration/phase4/phase4-misc-folder-preference-package.test.mjs` | 3 |
| 原归档新增 | `tests/unit/phase4/phase4-misc-search-failure-card.test.mjs` | 5 |
| 原归档新增 | `tests/unit/phase4/phase4-circle-tag-color.test.mjs` | 4 |
| 原归档新增 | `tests/unit/phase4/phase4-badge-layer.test.mjs` | 3 |
| 本轮新增 | `tests/integration/phase4/phase4-general-tags.test.mjs` | 1 |
| 本轮新增 | `tests/integration/phase4/phase4-multi-artist-order.test.mjs` | 2 |
| 本轮新增 | `tests/unit/web/phase4/phase4-multi-completion-session.test.mjs` | 2 |
| 本轮新增 | `tests/e2e/phase4/phase4-tag-badge-layer.spec.js` | 1 e2e |

### 2.4 校验

- `git apply --check`：在 detached worktree `D:\tmp\r275-phase4-patch-check`（基线 `2a9fb959`）执行 exit 0；在共享工作树执行 exit 0。
- `git diff --check`：隔离副本 exit 0，无空白/补丁格式错误。
- 补丁内测试文件最大 7,414 bytes，全部 < 20,000 bytes。
- 补丁不含 `src/`、`dist/`、配置、迁移、运行库、日志、依赖材料。结构索引快照 `tools/export-contract.mjs --out .../phase4-supplemental-baseline/export-contract.json` 已生成（exit 0：591 modules、seq 434/30、state 43、missing 124/125）；按项目规范只作索引，不作结构/功能判定。

## 3. 本轮新增测试与实际证明

### 3.1 general 标签完整存储与卡片带出（1 绿）

文件：`tests/integration/phase4/phase4-general-tags.test.mjs`

- `createMetadata(env.db).applyVisit` 写入 5 类标签：`circle/artist/copyright/character/general`（`:24`）。
- `tagFactsOf(workId, { withSource: true })` 返回 `{ source:'Y', tags, types }`，`general` 未在存储层被过滤（`:26`）。
- 真实瀑布流仓储 `cardsOf(artistId)` 的卡片带出 `tagSource:'Y'`、完整 `tags`、完整 `tagTypes`（`:29-31`）。
- 结论：**存储与出料不丢 general**；这是既有真实行为，非本补丁制造。详情默认隐藏 general 由 r13 的 `.tag_type_general, .tag_type_faults` 计数 0 断言覆盖（r13 `:143`，该断言在 circle 色失败前已通过）。

### 3.2 多画师归属、主卡与发布集读取次数（2 绿）

文件：`tests/integration/phase4/phase4-multi-artist-order.test.mjs`

- 真 SQLite + `createWaterfallEnv({ withAttribution: true })` + 真实 `applyOwnerDecision`：
  - 主作者从 uploader 改判到 main 后，旧主作者个人视图移出、新主作者个人视图进入，参与者只保留关联卡（`:42-44`）。
- 真实 `createWaterfallOrder` 注入 fake repository：
  - 同一作品 `workId=501` 在两位画师及关联视图中只出 1 张主卡（`:96`）；
  - 重复身份优先保留个人主卡（`:97`）；
  - 一次排序求值只装载 1 份发布集合（`inventoryLoads === 1`，`:98`）。
- 结论：覆盖“同一合作作品只按可信主作者出个人主卡、参与者只留关联入口、同一作品全序只出现一次、一次求值只装载一份发布集合”。

### 3.3 多画师同轮/连续完成的通知一次性（2 绿）

文件：`tests/unit/web/phase4/phase4-multi-completion-session.test.mjs`

- 真实 `createSimilaritySession`：
  - 两位画师同轮完成：各通知一次、各取轮一次、各应用视图一次（`:46-48`）；
  - 重复 `similarity-complete`：不再取轮、不再通知、不再应用视图（`:52-54`）；
  - 连续完成：范围外画师 9 不消费，范围内 1/2 各一次交付（`:63-65`）。
- 结论：覆盖“同轮/连续完成各通知一次、重复事件幂等、范围外不消费”；不覆盖真实网络与真实调度。

### 3.4 角标穿透面板真实浏览器红态（1 红）

文件：`tests/e2e/phase4/phase4-tag-badge-layer.spec.js`

- strict 模式保留“已取得但盘上已删除”的卡及 `deleted` 角标；控制点面板未开时角标中心像素为 `#777777`（`:57`）。
- 打开画师面板后，同点像素仍为 `119,119,119`（`:72`），说明 `.dl-badge` 仍浮在 `.artist-panel` 之上。
- 结构根因：`src/web/waterfall/WaterfallCard.vue:285-289` `.dl-badge { z-index: 50; }`；`src/web/artist-panel/ArtistPanel.vue:513-518` `.artist-panel { z-index: 5; }`。
- 证据：`phase4-supplemental-baseline/badge-layer-e2e.log`、`badge-layer-panel-open.png`、`badge-debug.log`。

### 3.5 刷新与滚动隔离（3 绿，既有 e2e 实跑）

本轮使用既有 `688-completion-rescroll.spec.js` 与 `1068-keep-position.spec.js`，不是新增文件：

- `688` 第 1 例：整轮完成 `reordered=false` 与 `reordered=true` 都回顶（GM-319、RUN-02）。
- `688` 第 2 例：第 2 页触发完成 → 请求无 `anchorWorkId`、响应第 1 页无锚、回顶。
- `1068`：普通后台刷新在内容变化且候选跨页后仍回到当前作品（保位），与完成回顶互不混用。
- 实际：3 tests / 3 pass / 0 fail。证据：`scroll-isolation-e2e.log`。

## 4. 实际执行与逐文件红绿

### 4.1 Node 合并执行

命令形态（19 个文件，串行）：

```powershell
node --test --test-concurrency=1 `
  tests/integration/phase4/phase4-general-tags.test.mjs `
  tests/integration/phase4/phase4-misc-folder-preference-package.test.mjs `
  tests/integration/phase4/phase4-multi-artist-order.test.mjs `
  tests/integration/phase4/phase4-not-found-move-batch.test.mjs `
  tests/integration/phase4/phase4-resolution-filter-view.test.mjs `
  tests/unit/misc-search/522-source-order.test.js `
  tests/unit/phase4/phase4-badge-layer.test.mjs `
  tests/unit/phase4/phase4-circle-tag-color.test.mjs `
  tests/unit/phase4/phase4-cluster-representative.test.mjs `
  tests/unit/phase4/phase4-import-artist.test.mjs `
  tests/unit/phase4/phase4-misc-folder-path.test.mjs `
  tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs `
  tests/unit/phase4/phase4-misc-search-failure-card.test.mjs `
  tests/unit/phase4/phase4-not-found-move.test.mjs `
  tests/unit/phase4/phase4-resolution-filter-model.test.mjs `
  tests/unit/phase4/phase4-reverse-search-priority.test.mjs `
  tests/unit/phase4/phase4-source-version-admission.test.mjs `
  tests/unit/web/525-misc-search-view-artist.test.js `
  tests/unit/web/phase4/phase4-multi-completion-session.test.mjs
```

实际末行：

```text
ℹ tests 86
ℹ pass 22
ℹ fail 64
ℹ skipped 0
```

### 4.2 逐文件红绿

| 文件 | 组 | tests | pass | fail | 主要红因 |
|---|---|---:|---:|---:|---|
| `tests/integration/phase4/phase4-general-tags.test.mjs` | 新 | 1 | 1 | 0 | 绿：general 存储/出料 |
| `tests/integration/phase4/phase4-misc-folder-preference-package.test.mjs` | 原 | 3 | 0 | 3 | `misc_search_root` 未入可迁移偏好键 |
| `tests/integration/phase4/phase4-multi-artist-order.test.mjs` | 新 | 2 | 2 | 0 | 绿：归属/主卡/发布集 1 次 |
| `tests/integration/phase4/phase4-not-found-move-batch.test.mjs` | 原 | 3 | 0 | 3 | 缺 `not-found-move` 模块 |
| `tests/integration/phase4/phase4-resolution-filter-view.test.mjs` | 原 | 5 | 2 | 3 | 筛选未生效；2 个既有守卫绿 |
| `tests/unit/misc-search/522-source-order.test.js` | 纠偏 | 5 | 4 | 1 | Yande/SauceNAO 未真实接入 |
| `tests/unit/phase4/phase4-badge-layer.test.mjs` | 原 | 3 | 1 | 2 | `.dl-badge` z-index 50 > 面板 5 |
| `tests/unit/phase4/phase4-circle-tag-color.test.mjs` | 原 | 4 | 1 | 3 | 缺 circle 令牌/变量/样式；1 守卫绿 |
| `tests/unit/phase4/phase4-cluster-representative.test.mjs` | 原 | 5 | 0 | 5 | 缺 `cluster-representative` 模块 |
| `tests/unit/phase4/phase4-import-artist.test.mjs` | 原 | 6 | 0 | 6 | 缺 `import-artist` 模块 |
| `tests/unit/phase4/phase4-misc-folder-path.test.mjs` | 原 | 5 | 0 | 5 | 缺 `folder-path` 模块；偏好键未入册 |
| `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs` | 原 | 7 | 1 | 6 | 顶栏无入口；详情缺原图/主页/导入 |
| `tests/unit/phase4/phase4-misc-search-failure-card.test.mjs` | 原 | 5 | 1 | 4 | 缺 `misc-search-cards` 模块；1 守卫绿 |
| `tests/unit/phase4/phase4-not-found-move.test.mjs` | 原 | 6 | 0 | 6 | 缺 `not-found-move` 模块 |
| `tests/unit/phase4/phase4-resolution-filter-model.test.mjs` | 原 | 7 | 0 | 7 | 缺 `resolution-filter` 模块 |
| `tests/unit/phase4/phase4-reverse-search-priority.test.mjs` | 原 | 3 | 0 | 3 | 缺 `reverse-search-priority` 模块 |
| `tests/unit/phase4/phase4-source-version-admission.test.mjs` | 原 | 5 | 0 | 5 | 缺 `resolution-admission` 模块 |
| `tests/unit/web/525-misc-search-view-artist.test.js` | 纠偏 | 9 | 7 | 2 | 导入到画师列表入口不存在 |
| `tests/unit/web/phase4/phase4-multi-completion-session.test.mjs` | 新 | 2 | 2 | 0 | 绿：通知一次性/范围 |
| **合计** | | **86** | **22** | **64** | |

### 4.3 6 个原归档守卫绿例

这些绿例证明既有行为/单一事实守卫，不作为阶段功能完成证据：

1. `phase4-resolution-filter-view`：去重口径不变——同内容跨源仍只出一卡。
2. `phase4-resolution-filter-view`：条件组全部关闭时恢复完整集合。
3. `phase4-badge-layer`：卡片悬停层不得高于面板层。
4. `phase4-circle-tag-color`：同一事实不重复表示——全前端不出现第二处社团色字面量。
5. `phase4-misc-search-entry-and-original`：杂图页是精确路由形态。
6. `phase4-misc-search-failure-card`：页面同步——失败图在结果页有对应状态与文案。

### 4.4 旧测试纠偏 11 绿 / 3 红

- 绿：522 顺序固定、三站都有机会、顺序是数据、共享传输（4 例）；525 已登记定位、未登记检索、无平台身份、存疑只读、三态唯一、打开既有侧栏、面板已开不重挂载（7 例）。
- 红：
  - `522-source-order.test.js:73`：`yande 缺文件应报实际错误`，实际 `unavailable`，期望 `error`。
  - `525-misc-search-view-artist.test.js:90`：`导入到画师列表入口必须存在`。
  - `525-misc-search-view-artist.test.js:117`：`导入入口必须存在`。
- 这 3 红直接对应真实产品面（Y/S 适配器未接、导入入口缺失），不是拟定接口测试。

### 4.5 既有 473/1068 回归（12 绿）

实际运行文件与结果（exit 0）：

- `tests/integration/b03/473-main-author-view.test.mjs`：4 例全绿（可信主作者、可见瀑布流只出一张、未可信不指认、无归属事实旧行为）。
- `tests/unit/similarity/1068-cross-artist-reorder.test.js`：2 例绿（无换序仅完成提示、跨画师实际重排）。
- `tests/integration/similarity/1068-domain-scope-projection.test.js`：1 例绿（部分成功先发布不得宣称整轮完成）。
- `tests/unit/waterfall/1068-merge-notify.test.js`：2 例绿（真重排合并通知、未重排只完成通知）。
- `tests/unit/waterfall/1068-out-of-scope.test.js`：1 例绿（无关画师完成不消费）。
- `tests/unit/web/1068-selection-wiring.test.js`：2 例绿（会话范围活取值、勾选变化补取）。

证据：`existing-regression.log`。

### 4.6 浏览器结果

| 用例 | 命令 | 结果 | 证据 |
|---|---|---|---|
| 角标穿透 | `playwright.phase4.config.js` 单文件 | 1 failed（真实红） | `badge-layer-e2e.log` |
| r13 全文件 | `playwright.phase4.config.js` 单文件 | 4 tests / 3 pass / 1 fail（circle 色） | `r13-full-e2e.log` |
| 688 完成回顶 | `playwright.phase4.config.js` 两文件 | 3 tests / 3 pass | `scroll-isolation-e2e.log` |
| 1068 普通刷新保位 | 同上 | 同上 | 同上 |
| 仪表盘短标签 261 | `playwright.config.js` 自起 15199 | 1 passed | `task-notes-261-e2e.log` |
| 04-05 定向既有 e2e | `playwright.phase4.config.js` 四文件 `-g` | 2 pass / 2 fail（1 测试漂移、1 环境缺服务） | `r04-05-targeted-e2e.log` |
| 04-05 定向既有单元 | `node --test` 三文件 | 14 tests / 14 pass | `r04-05-targeted-node.log` |

r13 失败原文：

```text
Expected: "rgb(38, 198, 218)"
Received: "rgb(194, 231, 255)"
at tests/e2e/waterfall/r13-visual-alignment.spec.js:153
```

同例在失败前的 `.tag_type_general, .tag_type_faults` 计数 0 断言已通过（`:143`）。

## 5. 红态分诊：真实缺陷、阶段未实现、测试/环境

### 5.1 真实当前产品缺口（8 Node 红 + 2 浏览器红，4 个根因）

| 根因 | Node 红 | 浏览器红 | 证据 | 说明 |
|---|---:|---:|---|---|
| 522 Yande/SauceNAO 未真实接入 | 1 | 0 | `522-source-order:73` | 缺文件时返回 `unavailable`，非实际读取错误；顺序/共享传输绿 |
| 525 导入到画师列表入口缺失 | 2 | 0 | `525:90,117` | 既有批次读/推进端点保留，但导入入口不存在 |
| 角标 z-index 穿透面板 | 2 | 1 | `WaterfallCard.vue:285-289`、`ArtistPanel.vue:513-518`、`phase4-tag-badge-layer.spec.js:72` | 50 > 5；e2e 像素 119,119,119 |
| circle 社团色缺失 | 3 | 1 | `PreviewToolbar.vue:258-276`、r13 `:153` | 无 `tag_type_circle` 变量/样式；实际浅蓝 `rgb(194,231,255)` |

同一根因不重复计数：角标结构 2 红 + e2e 1 红是同一缺陷；circle 结构 3 红 + r13 1 红是同一缺陷。

### 5.2 阶段功能未实现 / 拟定接口（56 Node 红）

| 组 | 文件 | 红数 | 性质 |
|---|---|---:|---|
| 分辨率筛选/逐来源准入 | `resolution-filter-model` 7、`source-version-admission` 5、`resolution-filter-view` 3 | 15 | 拟定模块不存在/筛选未生效；2 个既有守卫绿 |
| 杂图入口、导入、路径、通知 | `misc-search-entry-and-original` 6、`import-artist` 6、`misc-folder-path` 5、`folder-preference-package` 3、`failure-card` 4 | 24 | 入口/原图/主页/导入/路径/通知模块未实现 |
| 簇代表、not found、建表优先 | `cluster-representative` 5、`not-found-move` 6、`not-found-move-batch` 3、`reverse-search-priority` 3 | 17 | 拟定模块不存在；真实调度/外站未验证 |
| **合计** | | **56** | |

这些红证明“阶段功能尚未落地”，但测试使用了拟定的模块路径/字段名；**不能把 56 条直接当作 56 个当前产品 Bug**。阶段到达时先核真实接口：若实现采用等价新路径/字段，调整导入与夹具，但保留行为断言、适用条件、负例与“三站成功无结果才移动/未知尺寸先放行后重判/逐来源准入”等实质预期。

### 5.3 测试/环境/并行漂移（不计入 86 例红）

- **面板账号标签漂移**：`panel-shell.spec.js:61` 期望 `P1/P2/Y/D`，实际 `DA/PB1/PB2/YA`；半屏宽度、覆盖位置、勾选保留断言在此之前已通过。该文件不在本补丁内，失败原因是基线账号标签格式与旧断言不一致，保留旧断言，交阶段启用时按最新裁决对账；不作为 phase4 产品红。
- **仪表盘缺测试服务**：首次定向运行 `task-notes` 时 15199 无服务，`ERR_CONNECTION_REFUSED`；随后按标准配置自起隔离服务，单例 1 绿。环境问题，已消除。
- **既有浏览器用例未全量**：r13 的 4 例已全跑；其他 04-05 e2e（面板、仪表盘、旋转、预览）只跑了定向例，未跑全文件。

### 5.4 为什么 64 红不是 64 个产品 Bug

- 原归档新增 67 例 = 6 绿 + 61 红。61 红中真实当前缺口 5 个（角标结构 2 + circle 结构 3），阶段未实现 56 个（分辨率 15 + 杂图入口/路径/通知 24 + 簇代表/not found/建表优先 17）。
- 旧测试纠偏 14 例 = 11 绿 + 3 红，3 红全部是真实当前缺口（522 Y/S 接入 1 + 525 导入入口 2）。
- 因此 64 个 Node 红 = 8 个真实当前缺口 + 56 个阶段未实现；不是 64 个独立产品 Bug。浏览器侧角标穿透 1 红、circle 色 1 红分别与上述结构红同根因，不重复计为新缺陷。
- 原归档的“模块不存在”红在实现前不能作为回归缺陷；本轮报告把它们作为**阶段未实现清单**，而不是“修 56 个 Bug”。

> 计数核对：67 + 14 + 5 = 86；6 + 11 + 5 = 22 绿；61 + 3 + 0 = 64 红。真实当前 Node 红 5（原归档）+ 3（旧纠偏）= 8；阶段未实现 56。该拆分与逐文件表一致。

## 6. 规则覆盖映射（04-01～04-05 与关键 seq）

> 下表只陈述本轮测试覆盖与状态，不把“测试名”当作功能完成。历史 536 行 G 勾选表与 19 项追补只是历史证据；后续裁决新增/覆盖以台账和现行 2308 矩阵为准。

| 台账项 | seq/裁决要点 | 对应测试 | 本轮状态 |
|---|---|---|---|
| 04-01 分辨率筛选与准入 | G-CAND-26(seq21)、GM-089、G-CAND-119/120、GM-115；自由增删、与/或/非、整组开关、未知尺寸放行后重判、逐来源版本准入、先筛后分页/去重、下载不重复固定尺寸拒绝 | `phase4-resolution-filter-model` 7、`phase4-source-version-admission` 5、`phase4-resolution-filter-view` 5 | 17 tests / 2 绿 / 15 红；红为拟定模块/筛选未生效；去重与全关守卫绿；未做真实下载联调 |
| 04-02 杂图反查入口与三站顺序 | G-CAND-543–547（seq522–526）、G-CAND-546、G-CAND-543；Yande.re→IQDB→SauceNAO、核实即停、可见入口、原图/主页/导入、失败/无证据通知、默认路径 `D:\1uid备份\新建文件夹` | `522-source-order` 5、`525` 9、`misc-search-entry-and-original` 7、`import-artist` 6、`misc-folder-path` 5、`folder-preference-package` 3、`failure-card` 5 | 40 tests / 13 绿 / 27 红；522 顺序/共享传输绿、真实 Y/S 接入 1 红；525 导入入口 2 红；其余为阶段未实现；真实外站未跑 |
| 04-03 簇代表、not found、建表优先 | GM-085(seq681)、G-CAND-543–547；总像素最大代表、同像素稳定、复用 comparator 阈值、三站成功均无结果才移动、失败不动、同簇一致、幂等不覆盖、建表反查优先于杂图 | `phase4-cluster-representative` 5、`phase4-not-found-move` 6、`phase4-not-found-move-batch` 3、`phase4-reverse-search-priority` 3 | 17 tests / 0 绿 / 17 红；均为拟定模块不存在；真实调度/限流/外站未验证 |
| 04-04 标签、社团色、角标 | G-CAND-02、493/495/533、535–537、12-17～19 后发 UI/标签裁决；完整抓取含 general、详情默认隐藏 general、按抓取来源显示、社团标签 #26C6DA 白字、无重复作者标签、角标不穿透 | `phase4-general-tags` 1、`phase4-circle-tag-color` 4、`phase4-badge-layer` 3、r13 4、`phase4-tag-badge-layer` 1 e2e | 结构 8 tests / 3 绿 / 5 红；r13 3 绿 / 1 红；角标 e2e 1 红；general 存储绿、general/faults 隐藏断言通过；circle 与角标为真实缺口 |
| 04-05 原件 UI 细节 | G-CAND-31、G-CAND-80（去 fetchDate）、REQ-D019-1、GM-035/036、0.39.2 原件；卡片右上来源简称/左上状态角标、合并查看大图/原始大小、删独立重下、1 秒提示、面板半屏/去别名入口/悬停直显、仪表盘短标签、旋转/主题色、原件登记 | r13 4、26/698/699 14、rotate 5（定向 1）、preview（定向 1）、panel 11（定向 1）、task-notes 3（定向 1） | r13 3/4 绿；26/698/699 14/14 绿；旋转白图标、下载提示绿；面板半屏/位置通过后账号标签漂移；仪表盘短标签绿；原件登记未补；详见 §7 |
| 多画师/通知/滚动隔离（第二阶段承接） | seq473、seq1068、GM-319/RUN-02；主作者改判、参与者关联、同一作品一张主卡、同轮/连续完成各通知一次、普通刷新保位/整轮完成回顶 | `phase4-multi-artist-order` 2、`phase4-multi-completion-session` 2、既有 473/1068 12、688/1068 e2e 3 | 新 4 绿；既有 12 绿；滚动 3 绿；真实 UI 全流程未跑 |

### 6.1 关键 seq 明细

- **seq 473**：`473-main-author-view` 4 绿；新增多画师归属 2 绿。覆盖可信主作者个人视图、参与者关联卡、同一作品只出一张、未可信不指认、无归属事实旧行为。
- **seq 522–526**：`522-source-order` 4 绿/1 红；真实链路缺口是 Yande/SauceNAO；`525` 7 绿/2 红；入口/导入/路径/通知 24 红为阶段未实现。
- **seq 681**：`phase4-cluster-representative` 5 红；测试要求复用 `similarity/comparator.js` 冻结阈值、总像素代表、同像素稳定、成员映射；模块未实现，未虚称通过。
- **seq 688/1068**：688 两例与 1068 一例全绿；覆盖完成回顶与普通刷新保位；不是新增测试，但本轮实跑。
- **seq 698/699/26/261/119/1004**：698/699/26 共 14 绿；261 绿；119/1004 半屏/定位通过后在账号标签处漂移。对应 04-05 的原件交互与仪表盘短标签。

## 7. 04-05 原件 UI 细节补核

本轮没有把 04-05 全部项目都写成新测试；下表区分“本轮实跑绿”“既有覆盖未全跑”“尚未补断言”。

| 04-05 细节 | 本轮证据 | 状态 |
|---|---|---|
| 卡片约 8px 间距、多列紧凑 | r13 第 1 例：justified 首行高度一致、相邻卡 8px、卡片分辨率可见 | 绿 |
| 卡片右上仅来源简称 | r13 Danbooru 例：`card-source` 文本 `D` | 绿 |
| 卡片左上状态角标 | 角标 e2e 能定位 `card-status` 并取像素；未单独断言“左上”几何位置 | 部分覆盖；位置断言待补 |
| 合并“查看大图/原始大小” | `698 查看大图与缩小共用一个位置` 绿；r13 详情 zoom 绿 | 绿 |
| 删除独立重下按钮 | `699` 详情 2/3/4/5 强制下载 + 1 秒提示绿；未显式断言“无重下按钮” | 行为绿、缺失断言待补 |
| 「开始下载」提示 1 秒 | `699-preview-request` 999ms 仍显示、1000ms 消失；`preview.spec` 699 例绿 | 绿 |
| 画师面板半屏、覆盖式、不改顶栏宽度 | `panel-shell` 119/1004 的半屏宽度/位置/勾选断言在账号标签失败前已通过 | 绿到标签断言；文件整体红为既有测试漂移 |
| 去独立别名入口、悬停直显 | `26-rename-timeline` 4 绿（悬停只给曾用名/其他平台名，不含时间）；未显式断言“无别名按钮” | 悬停绿；入口缺失断言待补 |
| 仪表盘短标签/总览 | `task-notes` 261 绿（TASK_TERMS 六词真实渲染、失败标签互斥） | 绿（隔离 15199） |
| 旋转图标白色、主题色 | rotate 白/黑封面例绿；r13 卡片 hover 旋转色在允许集合 | 绿 |
| 设置抽屉胶囊控件 | r13 第 1 例绿 | 绿 |
| 最新原件登记 | `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 实体存在；`sources/SOURCE_RECORD.json` 未检索到 `0.39.2` 登记项 | **未完成**；本单只读，未改登记文件 |

## 8. 缺测、依赖与未运行项

### 8.1 未运行

- 真实三站联网反查（Yande.re/IQDB/SauceNAO）、真实图片上传、真实配额/429/证据判定。
- 真实建表反查调度、统一限流/运行可观测、杂图真实目录移动；测试只用站点替身/临时目录/合成图片。
- `npm test`、全量 Node、`tools/verify-*`、全量门禁；本单只跑阶段定向。
- 生产构建/真实桌面快捷方式/实机四轮采样；未启停生产服务。
- 未列出的浏览器用例：r13 已全跑；688/1068/角标/仪表盘/旋转/预览已定向；面板/设置/其他 dashboard e2e 未全跑。
- 杂图路径设置页的具体 UI 位置（与图库/备份路径同位的组件边界）未做浏览器断言。

### 8.2 依赖/接口漂移

- 拟定模块：`resolution-filter.js`、`resolution-admission.js`、`cluster-representative.js`、`not-found-move.js`、`import-artist.js`、`reverse-search-priority.js`、`folder-path.js`、`misc-search-cards.js`、`misc_search_root` 偏好键。阶段到达时按真实实现核导入/字段，保持行为断言与负例。
- 既有测试冲突：`panel-shell` 账号标签 `DA/PB1/PB2/YA` vs `P1/P2/Y/D`；保留原预期，待阶段/并行任务统一裁决，不以改测试迁就实现。
- 原件登记：`SOURCE_RECORD.json` 仍只登记 0.37.5；0.39.2 实体已存在但未登记。该事项是资料归档，不是本补丁的 UI 测试，需主控/归档席处理。

### 8.3 风险

- 测试使用拟定路径；若产品实现采用等价新模块名/字段，需调整导入与夹具，不能把“模块不存在”当作永久产品 Bug。
- r13 是旧测试纠偏文件；其 circle 断言按最新裁决已改为 `rgb(38,198,218)`，本轮保留原预期并实测红，不能为了绿而改回浅蓝。
- 角标 e2e 使用像素取色，依赖 strict 模式与固定视口；阶段启用时若卡片尺寸/主题改变，应保持“面板覆盖后不得露出任何下载态颜色”的实质断言，可调整定位方式，不得放宽为“仅检查 z-index”。

## 9. 到阶段启用与重验方式

1. **重新取基线**：从最新共享工作树创建新的隔离副本，记录 `src/tests` tree 与 `package*.json` blob；不复制生产数据/Cookie/key/真实图片，不写共享 `dist`。
2. **应用补丁**：在隔离副本执行 `git apply --check artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline-tests.patch`，再应用；若与并行工作冲突，先在隔离副本解决，不改共享测试。
3. **接口核对**：按 §8.2 核对拟定模块/偏好键；接口变化时只改导入/夹具，保留 §3/§6 的行为断言、条件、负例。
4. **Node 重验**：

```powershell
node --test --test-concurrency=1 `
  tests/integration/phase4/phase4-*.test.mjs `
  tests/unit/phase4/phase4-*.test.mjs `
  tests/unit/web/phase4/phase4-*.test.mjs `
  tests/unit/misc-search/522-source-order.test.js `
  tests/unit/web/525-misc-search-view-artist.test.js
```

预期：阶段实现落地后 56 个“模块不存在/未实现”红逐项转绿；6 个守卫绿保持；2 个真实 UI 缺口（circle、角标）在产品整改后转绿；522/525 真实缺口由对应阶段修复。

5. **浏览器重验**：隔离构建后执行：

```powershell
npx playwright test --config playwright.phase4.config.js tests/e2e/phase4/phase4-tag-badge-layer.spec.js --workers=1
npx playwright test --config playwright.phase4.config.js tests/e2e/waterfall/r13-visual-alignment.spec.js --workers=1
npx playwright test --config playwright.phase4.config.js tests/e2e/waterfall/688-completion-rescroll.spec.js tests/e2e/waterfall/1068-keep-position.spec.js --workers=1
```

6. **阶段门禁**：按 AGENTS §7 并行派构建实机合并单与全量门禁；本单不改共享产品，不提前运行生产/门禁，不把归档当验收。

## 10. 只读边界与证据清单

### 10.1 共享仓库写入

本单在共享仓库只新增/更新以下三个允许路径：

- `artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline-tests.patch`
- `artifacts/B03/circle-y123-20261218/report-group-phase4-supplemental-baseline.md`
- `artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline/`（证据目录）

未改共享 `src/`、`tests/`、`tools/`、配置、`dist/`、矩阵、运行库、生产数据；未启动/停止生产服务；未访问外站；未复制生产数据/Cookie/key/真实图片；未提交、未推送；未派子代理。

### 10.2 证据目录

`artifacts/B03/circle-y123-20261218/phase4-supplemental-baseline/`：

- `README.md`：证据索引
- `environment-and-baseline.txt`：版本/哈希/隔离构建
- `patch-and-check.txt`：补丁统计、原补丁逐段一致、apply-check
- `test-commands.txt`：Node 命令与 86 例计数
- `browser-commands.txt`：浏览器命令与实际红绿
- `merged-node-all.log`、`per-file-summary.json`：全量 Node 与逐文件
- `new-node.log`、`old-corrective-node.log`、`existing-regression.log`
- `badge-layer-e2e.log`、`badge-layer-panel-open.png`、`badge-debug.log`
- `r13-general-circle-e2e.log`、`r13-full-e2e.log`
- `scroll-isolation-e2e.log`
- `r04-05-targeted-e2e.log`、`r04-05-targeted-node.log`、`task-notes-261-e2e.log`
- `export-contract.json`、`export-contract.log`（结构索引，仅索引）

### 10.3 结论边界

- 本单是**基准归档**：证明测试已补齐、已隔离执行、红绿与原因已记录；不证明产品已实现，不证明实机/全量门禁通过。
- 22 个 Node 绿与浏览器绿是“当前快照的实际证据”；64 个 Node 红按 §5 分诊，不把拟定接口红冒充产品 Bug，也不把历史 PASS 替代未执行证据。
- 阶段到达后必须重新取最新基线、重新 `git apply --check`、重新执行；本轮结果只作原始证据，不作为下一阶段验收通过。
