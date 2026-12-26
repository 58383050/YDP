# 第4阶段｜瀑布流筛选、UI 与反查基准测试预编写归档报告

- 批次：B03
- 日期：2026-12-19
- 隔离副本：`D:\tmp\r275-phase4-baseline-20261219`
- 归档补丁：`artifacts/B03/circle-y123-20261218/phase4-waterfall-ui-baseline-tests.patch`
- 补丁大小：71,299 bytes；SHA256 `69DDD3F3DC8DBD7AA3583832D1EBBDFC8C392BE19DADF1CC267A82243671DCCF`
- 补丁范围：17 个测试文件（14 个新增 + 3 个旧测试纠偏），`+1124 / -13`；不含 `src/`、`dist/`、配置、运行库、日志或依赖材料。
- 当前执行结果：新测试合计 67 例，6 通过、61 失败（exit 1）；旧测试纠偏文件合计 14 例，11 通过、3 失败（exit 1）。失败均为阶段功能尚未落地或旧断言按新裁决收紧后的真实红态；6 个通过例为既有行为/回归守卫，不作为功能完成证据。

## 1. 原代码基线与未提交差异

- 共享工作树 `D:\program files\tools\codeg-YDP` 当前 `HEAD`：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`（`main...origin/main`）；核对时工作树有 298 项未提交/未跟踪条目（含其他阶段在途工作）。
- 本阶段直接相关的共享树未提交差异：
  - `M src/server/waterfall/repository.js`（20 行变化）
  - `M src/web/shell/BindingCandidateDialog.vue`（16 行变化）
  - `?? src/server/waterfall/card-file.js`
- 隔离副本由共享工作树只读快照复制而来（仅源码、测试、`sources/`、`tools/`、`package*.json` 等；`node_modules` 为只读 junction；未复制生产数据、真实备份、凭据、图片或 `dist`）。隔离副本本地基线提交为 `eb1e055`（仅作为归档补丁基准，不是共享仓库提交）。
- 抽样核对隔离快照与共享工作树当前文件一致：`src/server/main.js`、`src/server/waterfall/repository.js`、`src/web/shell/tokens.json` 的 SHA256 相同。故本补丁针对的是上述共享工作树现状，而非仅 `HEAD`。
- 在共享树只读执行 `git apply --check artifacts/B03/circle-y123-20261218/phase4-waterfall-ui-baseline-tests.patch`，退出码 0。

## 2. 补丁范围

| 状态 | 文件 | 用例数 |
|---|---|---:|
| M | `tests/e2e/waterfall/r13-visual-alignment.spec.js` | 旧 e2e 纠偏 |
| M | `tests/unit/misc-search/522-source-order.test.js` | 旧单测纠偏（1 例） |
| M | `tests/unit/web/525-misc-search-view-artist.test.js` | 旧单测纠偏（2 例） |
| A | `tests/unit/phase4/phase4-resolution-filter-model.test.mjs` | 7 |
| A | `tests/unit/phase4/phase4-source-version-admission.test.mjs` | 5 |
| A | `tests/integration/phase4/phase4-resolution-filter-view.test.mjs` | 5 |
| A | `tests/unit/phase4/phase4-cluster-representative.test.mjs` | 5 |
| A | `tests/unit/phase4/phase4-not-found-move.test.mjs` | 6 |
| A | `tests/integration/phase4/phase4-not-found-move-batch.test.mjs` | 3 |
| A | `tests/unit/phase4/phase4-import-artist.test.mjs` | 6 |
| A | `tests/unit/phase4/phase4-reverse-search-priority.test.mjs` | 3 |
| A | `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs` | 7 |
| A | `tests/unit/phase4/phase4-misc-folder-path.test.mjs` | 5 |
| A | `tests/integration/phase4/phase4-misc-folder-preference-package.test.mjs` | 3 |
| A | `tests/unit/phase4/phase4-misc-search-failure-card.test.mjs` | 5 |
| A | `tests/unit/phase4/phase4-circle-tag-color.test.mjs` | 4 |
| A | `tests/unit/phase4/phase4-badge-layer.test.mjs` | 3 |

## 3. 新增与变更测试清单

### 3.1 瀑布流宽高筛选与逐来源准入

- `phase4-resolution-filter-model.test.mjs`（7 例，全红）：条件自由增减、与/或组合与用户示例 `(x>=1700 或 y>=1700) 且 (x>=770 且 y>=770)`、非与嵌套组、整组开关、比较符 `gte/lte/eq` 边界、未知尺寸暂放行并在补齐后重判、`waterfall_resolution_filter` 偏好键入册与非法树 `400`。
- `phase4-source-version-admission.test.mjs`（5 例，全红）：逐来源版本“任一版本达标才准入”、保留输入顺序与原对象、未知版本放行与补齐重判、总开关/组开关、复用同一条件求值且不硬编码阈值。
- `phase4-resolution-filter-view.test.mjs`（5 例，2 通过 3 失败）：真 SQLite + 真瀑布流夹具验证保存即生效、跨来源版本选择、先筛后分页（`PAGE_SIZE=40`）、既有跨源去重不变、全部关闭恢复完整集合。通过的 2 例是去重守卫与“总开关关闭恢复全集”，因筛选未实现而平凡通过。

### 3.2 杂图反查入口、原图、画师主页与导入

- `phase4-misc-search-entry-and-original.test.mjs`（7 例，1 通过 6 失败）：顶栏首个动作 `misc-search` 与可读标签、`TopBar` 跳 `#/misc-search`、精确路由形态、详情原图大图承载点、画师主页新窗口链接、分组/详情导入按钮与页面接住事件、前端 api 导入入口且不新造注册端点。通过 1 例为既有 `parseHash('#/misc-search')` 精确路由。
- `phase4-import-artist.test.mjs`（6 例，全红）：已登记画师复用零写动作、未登记走既有 `/api/identify`、存疑进既有 `/api/binding-candidates/:id/confirm` 且不自动绑定、无平台稳定身份不冒充已登记、未知态不臆造落点、静态守卫不直接写身份表/不新造注册端点。
- `phase4-reverse-search-priority.test.mjs`（3 例，全红）：建表自动反查排在杂图反查前且同类 FIFO、后到建表任务下一执行位优先且杂图不丢、排序稳定幂等。

### 3.3 相似簇代表、not found 移动与通知

- `phase4-cluster-representative.test.mjs`（5 例，全红）：按总像素（宽×高）选代表而非长边、同像素稳定且与输入顺序无关、未知尺寸不冒充最大/整簇未知稳定选一张、一簇一次查询并保留 `memberImageIds`、复用 `similarity/comparator.js` 的冻结阈值且不另声明阈值。
- `phase4-not-found-move.test.mjs`（6 例，全红）：仅三站均实际完成且均无结果才移动；失败/冲突/已核实/未完成/少一站不移动；确认同簇一起移动、任一成员未完成整簇不动；真临时目录移动保留相对层级与字节；目标存在不覆盖；重复执行幂等；源缺失不造假移动。
- `phase4-not-found-move-batch.test.mjs`（3 例，全红）：真 SQLite + 真临时目录 + 合成 PNG（sharp）+ 三站替身走真实 `createMiscSearchDomain` 批次推进；验证移动后文件/记录一致、限流与已核实原地保留、幂等/不覆盖、确认同簇一起移动与未确认整簇不动。
- `phase4-misc-search-failure-card.test.mjs`（5 例，1 通过 4 失败）：网络/配额失败与真实无证据不同卡码、每卡带页面回跳目标、同图同类合并计数、经既有 `buildCards` 聚合且新码登记真实分区、页面结果区与原因文案同步。通过 1 例为既有 `view.js`/`misc-search-labels.js` 已含 `failed`、`no_match`、`rate_limited`、网络原因文案。

### 3.4 杂图路径、偏好包与 UI 对齐

- `phase4-misc-folder-path.test.mjs`（5 例，全红）：默认 `D:\1uid备份\新建文件夹`、改真实可写目录后持久化并重建可读、空值/不存在目录 `400` 且不落库、`misc_search_root` 作为可迁移 UI 偏好并校验、重置回默认不残留 `custom`。
- `phase4-misc-folder-preference-package.test.mjs`（3 例，全红）：已设置路径随偏好包导出（未设置不带默认值）、导入冲突提示且仅在明确 `overwrite` 后写同一 `ui_pref`、非法路径整包拒绝不落一半。
- `phase4-circle-tag-color.test.mjs`（4 例，1 通过 3 失败）：令牌 `tagTypeCircleBackground=#26C6DA`、`tagTypeCircleText=#FFFFFF`；弹层挂同名 CSS 变量不写第二份字面值；标签构件 `.img_detail_tag.tag_type_circle` 按变量取色；全前端除令牌外无第二处社团色字面量。通过 1 例是“当前没有第二处字面量”的守卫（因令牌尚未引入而平凡通过）。
- `phase4-badge-layer.test.mjs`（3 例，1 通过 2 失败）：下载角标 `z-index` 不高于画师面板、角标相对卡片绝对定位且层级不越面板、卡片悬停层不高于面板。通过 1 例为悬停层守卫（当前未设更高层级）。

### 3.5 旧测试纠偏（保留有效断言）

- `tests/unit/misc-search/522-source-order.test.js`：保留顺序、三站都有机会、顺序是数据、共享传输等断言；将“默认来源 yande/saucenao 为 `unavailable/not_connected`”的旧占位预期改为三站真实接入、缺文件时如实报 `error/image_unreadable`。执行时该例红态，其余 4 例通过。
- `tests/unit/web/525-misc-search-view-artist.test.js`：保留三处既有会话态、批次 6 个端点、无改名/移动/删除/建画师入口等断言；按“新增导入到画师列表、复用既有身份链”裁决，将“API 面恒为 6 项且无导入”改为“6 项必须保留 + 必须有 import 入口 + 禁止 register/createArtist/rename/move/delete”。该文件 2 个新增断言红态，其余通过。
- `tests/e2e/waterfall/r13-visual-alignment.spec.js`：按原件社团色裁决将 `rgb(194, 231, 255)` 改为 `rgb(38, 198, 218)`，并补 `circle` 标签白字 `rgb(255, 255, 255)` 断言；未删除既有圆角、来源标签等断言。此 e2e 本轮未执行（需隔离构建与浏览器）。

## 4. 执行命令与实际红绿输出

环境：Node `v24.21.0`；工作目录 `D:\tmp\r275-phase4-baseline-20261219`；所有日志在隔离副本 `phase4-logs/`，未进入补丁。

### 4.1 新增测试合并执行

```powershell
$files = @(Get-ChildItem tests/unit/phase4,tests/integration/phase4 -Filter *.test.mjs | ForEach-Object { $_.FullName })
node --test --test-concurrency=1 @files *> phase4-logs/phase4-all-new-tests.log
```

实际汇总（exit 1）：

```text
ℹ tests 67
ℹ pass 6
ℹ fail 61
ℹ skipped 0
ℹ duration_ms 4455.5764
```

逐文件红绿（单独执行命令均为 `node --test --test-concurrency=1 tests/<路径>/<文件>`）：

| 测试文件 | tests | pass | fail | 红态实际原因 |
|---|---:|---:|---:|---|
| `tests/unit/phase4/phase4-resolution-filter-model.test.mjs` | 7 | 0 | 7 | 缺 `src/server/waterfall/resolution-filter.js`；偏好键未入册 |
| `tests/unit/phase4/phase4-source-version-admission.test.mjs` | 5 | 0 | 5 | 缺 `src/server/waterfall/resolution-admission.js` |
| `tests/integration/phase4/phase4-resolution-filter-view.test.mjs` | 5 | 2 | 3 | 筛选未生效；未设置/全关的既有守卫通过 |
| `tests/unit/phase4/phase4-cluster-representative.test.mjs` | 5 | 0 | 5 | 缺 `src/server/misc-search/cluster-representative.js` |
| `tests/unit/phase4/phase4-not-found-move.test.mjs` | 6 | 0 | 6 | 缺 `src/server/misc-search/not-found-move.js` |
| `tests/integration/phase4/phase4-not-found-move-batch.test.mjs` | 3 | 0 | 3 | 缺 `src/server/misc-search/not-found-move.js` |
| `tests/unit/phase4/phase4-import-artist.test.mjs` | 6 | 0 | 6 | 缺 `src/server/misc-search/import-artist.js` |
| `tests/unit/phase4/phase4-reverse-search-priority.test.mjs` | 3 | 0 | 3 | 缺 `src/server/misc-search/reverse-search-priority.js` |
| `tests/unit/phase4/phase4-misc-search-entry-and-original.test.mjs` | 7 | 1 | 6 | 顶栏无 `misc-search`；详情缺原图/画师主页/导入入口；API 缺导入 |
| `tests/unit/phase4/phase4-misc-folder-path.test.mjs` | 5 | 0 | 5 | 缺 `src/server/misc-search/folder-path.js`；`misc_search_root` 未入册 |
| `tests/integration/phase4/phase4-misc-folder-preference-package.test.mjs` | 3 | 0 | 3 | `misc_search_root` 不在可迁移偏好键 |
| `tests/unit/phase4/phase4-misc-search-failure-card.test.mjs` | 5 | 1 | 4 | 缺 `src/server/notifications/misc-search-cards.js`；分区表无杂图码 |
| `tests/unit/phase4/phase4-circle-tag-color.test.mjs` | 4 | 1 | 3 | 令牌无 circle 色；弹层无变量；工具条无 `.tag_type_circle` 样式 |
| `tests/unit/phase4/phase4-badge-layer.test.mjs` | 3 | 1 | 2 | `.dl-badge z-index:50` 高于 `.artist-panel z-index:5` |

6 个通过例（均为既有事实/回归守卫，不是功能完成）：`端到端：去重口径不变`、`端到端：条件组全部关闭时恢复完整集合`、`角标层级：卡片悬停层不得高于面板层`、`社团色：同一事实不重复表示`、`路由：杂图页是精确形态`、`通知：页面同步——失败图在结果页有对应状态与文案`。

关键失败原文摘录：

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'D:\tmp\r275-phase4-baseline-20261219\src\server\waterfall\resolution-filter.js' imported from D:\tmp\r275-phase4-baseline-20261219\tests\unit\phase4\phase4-resolution-filter-model.test.mjs
AssertionError [ERR_ASSERTION]: 角标 50 不得高于面板 5
expected: /\.img_detail_tag\.tag_type_circle\s*\{/,
AssertionError [ERR_ASSERTION]: 已设置值必须随包迁移
```

### 4.2 旧测试纠偏执行

```powershell
node --test --test-concurrency=1 tests/unit/misc-search/522-source-order.test.js tests/unit/web/525-misc-search-view-artist.test.js *> phase4-logs/phase4-old-tests-corrected.log
```

实际汇总（exit 1）：

```text
ℹ tests 14
ℹ pass 11
ℹ fail 3
ℹ skipped 0
ℹ duration_ms 790.9479
```

3 个失败均为本轮按新裁决收紧后的真实缺口：`522 默认来源按配置顺序，三站都是真实接入`（实际 `unavailable`，期望 `error`）、`525 点未登记入口`（导入入口不存在）、`525 面`（导入入口不存在）。`r13-visual-alignment.spec.js` 纠偏已入补丁，本轮未运行 e2e。

## 5. 范围与裁决覆盖映射

| 用户/16 项裁决或本阶段义务 | 对应测试 | 当前状态 |
|---|---|---|
| 三站 Yande.re → IQDB → SauceNAO 顺序、核实即停、真实证据 | `522-source-order`（纠偏）、既有 `523-stop-on-verified`、`phase4-not-found-move-batch`（三站替身） | 522 新预期红；顺序/核实旧断言保留 |
| 建表自动反查优先于杂图反查 | `phase4-reverse-search-priority` | 全红（缺调度模块） |
| 杂图顶栏可见入口、原图、画师主页、导入到画师列表 | `phase4-misc-search-entry-and-original`、`phase4-import-artist`、`525`（纠偏） | 红；路由精确形态既有绿 |
| 杂图路径默认值、修改即时生效、持久化、偏好包迁移 | `phase4-misc-folder-path`、`phase4-misc-folder-preference-package` | 全红 |
| 失败/无法确认进通知栏且页面同步，区分网络/配额与无证据 | `phase4-misc-search-failure-card` | 4 红 1 既有绿 |
| 三站实际完成且均无结果才移 `not found`；失败不移动；幂等不覆盖；确认同簇一起移动 | `phase4-not-found-move`、`phase4-not-found-move-batch` | 全红 |
| 同簇按总像素选最高代表、同像素稳定、复用统一相似阈值、保存成员映射 | `phase4-cluster-representative` | 全红 |
| 宽高条件自由增删、与/或/非嵌套、整组开关、保存即生效、未知尺寸放行后重判 | `phase4-resolution-filter-model`、`phase4-resolution-filter-view` | 7 红 + 3 红/2 既有绿 |
| 逐来源版本达标才准入、全部不达标不展示、保留去重/分页（先筛后分页） | `phase4-source-version-admission`、`phase4-resolution-filter-view` | 5 红 + 3 红/2 既有绿 |
| 原件社团 `#26C6DA` 白字、单一色值来源 | `phase4-circle-tag-color`、`r13-visual-alignment`（纠偏） | 3 红/1 守卫绿；e2e 待跑 |
| 下载角标不穿透画师面板 | `phase4-badge-layer` | 2 红/1 守卫绿；e2e 待补 |
| 仅合成图片、站点替身、无真实网络上传/无真实杂图操作 | `not-found-move-batch` 用 sharp 合成 PNG 与三站替身；其余用临时目录/SQLite/静态夹具 | 已遵守 |

## 6. 拟定接口与当前真实接口差异（阶段到达时必须重核）

以下为测试中标注的“拟定落点”，当前代码尚未存在或尚未接线；阶段到达后以真实实现为准调整导入路径/字段名，但保留行为断言：

- `src/server/waterfall/resolution-filter.js`：拟导出 `matchesResolution(tree, resolution)`；条件树拟为 `{enabled, root}`，节点 `kind: 'cmp'|'group'|'not'`、`axis: 'width'|'height'`、`op: 'gte'|'lte'|'eq'`、`group.op: 'and'|'or'`。
- `src/server/waterfall/resolution-admission.js`：拟导出 `admitCardsByVersionResolution(cards, tree)`；输入卡 `{workId, versions:[{source, resolution:{width,height}}]}`。
- `src/server/platform/ui-pref-catalog.js`：当前无 `waterfall_resolution_filter`、`misc_search_root`；`src/server/settings/preference-package.js` 的 `TRANSFERABLE_KEYS` 亦无 `misc_search_root`。
- `src/server/misc-search/cluster-representative.js`：拟导出 `pickRepresentative(members)`、`planClusterQueries(clusters)`；成员字段 `{imageId, relPath, width, height}`。
- `src/server/misc-search/not-found-move.js`：拟导出 `planNotFoundMoves({images, clusters})`、`applyNotFoundMoves({rootPath, moves})`；结果理由拟为 `target_exists`/`already_moved`/`file_missing`。
- `src/server/misc-search/import-artist.js`：拟导出 `planArtistImport({view})`，输出 `kind: 'reuse'|'identify'|'confirm'`，复用 `/api/identify` 与 `/api/binding-candidates/:id/confirm`。
- `src/server/misc-search/folder-path.js`：拟导出 `createMiscFolderPath({prefs})`，返回 `status()`、`setFolder(path)`、`resetFolder()`。
- `src/server/misc-search/reverse-search-priority.js`：拟导出 `orderReverseSearchTasks(tasks)`；任务 `kind: 'identity'|'misc'`。共享限流/可观测入口接线尚未存在。
- `src/server/notifications/misc-search-cards.js`：拟导出 `miscSearchCards({failures})`，并经既有 `buildCards({miscSearchFailures})` 与 `zoneOf` 分区表出卡。
- 前端拟变更：`src/web/shell/topbar-model.js` 的 `ACTIONS[0]`、`TopBar.vue` 的 `#/misc-search` 跳转、`MiscImageDetail.vue` 的原图与画师主页/导入 testid、`MiscGroupPanel.vue`/`MiscSearchPage.vue` 导入事件、`misc-search-api.js` 导入入口。
- UI 令牌/样式：当前 `tokens.json` 无 `tagTypeCircleBackground`/`tagTypeCircleText`；`PreviewDialog.vue` 无 `--pt-tag-circle-*`；`PreviewToolbar.vue` 有 `tag_type_circle` 类名但无对应样式；`WaterfallCard.vue` `.dl-badge{z-index:50}`，`ArtistPanel.vue` `.artist-panel{z-index:5}`。
- 既有真实接口已核对并直接使用：`createWaterfallEnv`（`tests/integration/waterfall/_waterfall-fixture.js`）、`createMiscSearchDomain`（`src/server/wiring/misc-search.js`）、`createPreferencePackage`（`src/server/settings/preference-package.js`）、`createUiPrefs`/`migrate`、`buildCards`/`zoneOf`、`CONSTANTS`（`src/server/similarity/comparator.js`，`schema=gm085-legacy-similarity-v1` 且冻结）。

## 7. 缺测、依赖与风险

- **未运行浏览器 e2e**：社团色 `#26C6DA`/白字与角标层级的真实渲染覆盖仍需隔离构建后的 Playwright 实测；本轮只完成静态结构测试和 `r13` 旧断言纠偏。不得用静态测试替代真实覆盖关系验证。
- **设置页 UI 位置未静态断言**：当前无壁纸库路径设置，杂图路径设置位于图库/备份路径同位的具体组件边界待整改定案；已覆盖服务端默认值/校验/持久化/偏好包迁移，UI 落位需阶段到达补测。
- **共享限流与可观测入口未测**：建表反查优先级只测纯排序函数，尚未验证与现有限流/运行观测入口共用同一调度面；需真实接线后补集成测试。
- **真实三站未联网**：所有测试使用站点替身，不访问真实外站、不上传图片；真实适配器/证据判定/配额行为需在后续获准的隔离环境验证。
- **接口漂移风险**：其他阶段在途，`createWaterfallEnv`、`createMiscSearchDomain`、`createPreferencePackage` 等真实接口可能变化；补丁仅归档，启用前必须重新复制当前共享树并核对导入与字段。
- **组件边界风险**：入口/导入测试依赖 `MiscImageDetail.vue`、`MiscGroupPanel.vue`、`MiscSearchPage.vue`、`misc-search-api.js` 及若干 `data-testid`；若实现采用等价新组件/命名，应保持用户可见行为并同步更新定位点，不得放宽行为断言。
- **数据与运行库**：本补丁未包含产品代码、迁移、配置、`dist` 或运行库；阶段到达后需由整改席实现真实接口并另行执行定向/全量门禁与实机验收。

## 8. 后续启用与重验方式

1. 阶段到达时从最新共享工作树创建新的隔离副本（不覆盖其他席位工作，不复用生产数据/图片/凭据），再 `git apply artifacts/B03/circle-y123-20261218/phase4-waterfall-ui-baseline-tests.patch`（仅在隔离副本应用）。
2. 先按第 6 节逐项核对真实接口与组件边界；如接口不同，更新测试导入/夹具，但保留第 3、5 节的行为预期和负例。
3. 新测试重验：

```powershell
$files = @(Get-ChildItem tests/unit/phase4,tests/integration/phase4 -Filter *.test.mjs | ForEach-Object { $_.FullName })
node --test --test-concurrency=1 @files
node --test --test-concurrency=1 tests/unit/misc-search/522-source-order.test.js tests/unit/web/525-misc-search-view-artist.test.js
```

4. 补齐产品实现后，按阶段门禁重跑相关既有回归：`tests/unit/misc-search`、`tests/integration/misc-search`、`tests/unit/waterfall`、`tests/integration/waterfall`、`tests/unit/web`；隔离构建后运行 `tests/e2e/waterfall/r13-visual-alignment.spec.js` 及角标层级真实浏览器用例。
5. 预期：当前红态在实现落地后转绿；既有 6 个守卫例保持绿；若真实接口变更导致测试调整，须记录理由并确保不是为迁就实现而弱化断言。

## 9. 只读与操作边界声明

- 共享树仅新增本报告与 `phase4-waterfall-ui-baseline-tests.patch` 两个归档文件；未改 `src/`、`tests/`、配置、`dist`、运行库或其他席位工作，未应用补丁、未提交/推送、未运行全仓门禁、未启动生产服务。
- 未使用真实网络上传、未操作真实杂图目录、未复制生产数据/真实备份/凭据/图片；未修改用户快捷方式；未在共享 `dist` 构建。
- 所有测试执行与日志均位于独立隔离副本 `D:\tmp\r275-phase4-baseline-20261219`，补丁只含 `tests/` 路径。
