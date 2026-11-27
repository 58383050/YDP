# B09 施工一审增量 r5

审核对象＝工作树当前 B09 面（522/523/524/525/526）。判据＝项目最高要求五项；本轮只判 r4 判出的四条未闭合项（F02/F04/F06/F10）及其回归、新缺陷、结构四条与 gate。探针与日志在 `D:\tmp\b09-r5`（未写入工作树；无变异副本；供复核复跑）。

## §1 结论

```
B09_BUILD_REVIEW: PASS 3 / FAIL 1
```

| 项 | 判定 | 一句话 |
|---|---|---|
| F02 · 候选与作者证据 | **闭合** | 详情绑定的是模型摊平行；真实域探针得到 `sourceLabel/kindLabel/artistName/artistId/conflict` 全非空，未核实区有既有核实入口。 |
| F04 · 跨会话恢复与继续 | **未闭合** | 列表端点、挂载恢复、pending 区均已落地，但 `page-restore` 会恢复 closed 且仍有未决的批次，页面「继续反查」在 `status!=='open'` 时禁用，`advance` 对 closed 批次返回 400 `batch_closed`；同根目录再开新建第二批次。未决项「可见」但不可「继续」。 |
| F06 · 查看画师定位 | **闭合** | 未登记 term 用 `Y:777`（平台限定），已登记用 `Y:501`；`openArtistTarget` 写三处会话态并关闭→重开面板，既有 `restoreSearch→applySearch→focusSingleHit→scrollToArtist` 链条可消费。 |
| F10 · 视觉基线 | **闭合** | `--ms-gap/--ms-radius/--ms-surface`、`#252525`、整行 `.row:hover` 在杂图页零命中；色/间距/圆角/悬停逐项有原件 63/64/66 同值落点与静态用例。 |

五条最高要求：**功能完整 FAIL（F04）｜模块化 PASS（四子条＋20 KB）｜禁止补丁套补丁 PASS｜禁止给不存在的东西加判定 PASS（观察 O2/O3）｜留下修改空间 PASS（观察 O1）**。

gate：定向 17 文件 **87/87/0/0**；全量 `npm.cmd test` **1287/1286/0/1**、裸 `node --test` **1378/1377/0/1**；体积 **COUNT=0**；四校验器末行全 PASS。gate 全绿，本轮 FAIL 是功能义务缺口，不是用例红。

## §2 四条逐项

### F02 · 524/525 · 候选与作者证据（闭合）

判据原文（r4）：“`result-model.js:70` 把**原始** `attempt.candidates` 交给详情…而 `MiscCandidateList.vue:13,14,23-24,29` 读的是模型 flatten 后的 `sourceLabel/kindLabel/artistName/artistId/conflict`；两套形状未对齐…链接可见、作者证据不可见，故不满足「作者证据」。”

自跑探针（`D:/tmp/b09-r5/probe.mjs`，真实 `migrate`＋真实域＋真实来源返回 `original` 候选）：

```
F02 counts {"pending":0,"no_match":1,"conflict":1,"failed":0,"verified":0}
F02 conflict image {"imageId":1,"hasConflict":true,
  "flatCandidates":[
    {"sourceLabel":"Yande.re","kindLabel":"原创","artistName":"Artist A","artistId":"11","conflict":true,"workUrl":"https://yande.re/post/show/1"},
    {"sourceLabel":"Yande.re","kindLabel":"原创","artistName":"Artist B","artistId":"22","conflict":true,"workUrl":"https://yande.re/post/show/2"}],
  "sources":[{"sourceId":"yande","state":"queried","candidateCount":2},
             {"sourceId":"iqdb","state":"queried","candidateCount":0},
             {"sourceId":"saucenao","state":"queried","candidateCount":0}]}
```

代码落点：`result-model.js:24-48` 逐候选摊平为同一形状；`result-model.js:75` 每站返回 `candidates: rowsBySource.get(sourceId) ?? []`；`result-model.js:91-105` 图行同时带 `candidates: rows`；`MiscImageDetail.vue:30` `:candidates="source.candidates"`；`MiscCandidateList.vue:13-29` 读 `sourceLabel/kindLabel/workUrl/originalUrl/artistName/artistId/conflict`；`MiscUndecidedZone.vue:16-23` 与 `MiscImageDetail.vue:36-43` 均有「进入既有核实」按钮，`MiscSearchPage.vue:235-237` 交 `openArtistTarget`。

用例（自跑，全绿）：`✔ 524 候选数组逐条可读：来源站、候选链接、作者候选与冲突标记都来自真实载荷`；`✔ 524 详情来源行的候选与页面候选行同一形状：作者/来源/类型/冲突不丢`；`✔ 524 详情模板真正读候选数组：逐条渲染来源/链接/作者，不是只读长度`。静态断言把「两套形状」钉死为同一份：`tests/unit/web/524-misc-search-result-model.test.js:264` `assert.deepEqual(source.candidates, conflictRow.candidates, '详情与页面候选行同一份摊平事实，不出现两套形状')`。

结论：r4 指出的「原始候选 vs 摊平字段」不对齐已消除；作者、来源、类型、冲突均可读，未核实区有既有核实入口。**F02 闭合。**

### F04 · 526 · 跨会话恢复与继续（未闭合）

判据原文（G-CAND-547 第 3 段）：“无结果、多个候选、作者或出处证据不足、搜索服务限流、连接超时、尚未搜完等分别保留真实待处理原因、原图稳定标识及必要完整性指纹、已访问来源状态、可回查的候选作品/作者/原始链接和中断检查点。**下次打开只恢复未决待办和未完任务；继续查询时遵守 G543 顺序和 G544 可靠原创及作者确认即停。**”

r4 要求的落点是“定位、展示并**继续**未决/未完成项”。本轮已补：`listBatches()`（`repository.js:76-86`）、`GET /api/misc-search/batches`（`routes.js:6-11`）、`page-restore.js:11-16`、`MiscSearchPage.vue:148-160` 挂载恢复、`group-results.js:29` 与 `result-model.js:125,136` 的 pending 区/计数、`MiscPendingZone.vue`。但这些只解决“定位＋展示”，没有解决“继续”。

自跑探针（真实 SQLite 文件；`createBatch(3 图)` → `advance(limit 1)` → `close` → `db.close()` → 新 `DatabaseSync(dbPath)`＋新域对象）：

```
F04 before close counts {"pending":2,"no_match":1,"conflict":0,"failed":0,"verified":0}
F04 close result {"batchId":1,"removed":0,"remaining":3,"batchKept":true}
F04 reopen list [{"batchId":1,"status":"closed","counts":{"pending":2,"no_match":1,"conflict":0,"failed":0,"verified":0}}]
F04 resumableBatchOf {"batchId":1,"root":"...","status":"closed",...,"counts":{"pending":2,"no_match":1,...}}
F04 reopened status/pending {"status":"closed","pending":["b.png","c.png"],"counts":{"pending":2,"no_match":1,...}}
F04 advance closed {"ok":false,"status":400,"message":"batch_closed"}
F04 createBatch same root after close {"batchId":2,"root":"...","total":3,"reused":false}
F04 list after create [{"batchId":2,"status":"open","counts":{"pending":3,...}},
                        {"batchId":1,"status":"closed","counts":{"pending":2,"no_match":1,...}}]
```

可运行反例链：
1. `page-restore.js:13-14` 明确把 `closed` 且 `undecidedCount>0` 的批次选为可恢复目标；单元用例 `✔ 526 恢复：优先最近 open 且仍有未决项，其次保留待办的 closed 批次` 断言 `closedTodo` 被选中。
2. 页面因此会把 `data.status` 置为 `closed`；`MiscSearchPage.vue:21` 的「继续反查」条件是 `:disabled="busy || data === null || data.status !== 'open'"`，closed 时按钮禁用。`:28` 的「关闭批次」同样禁用。
3. 即使绕过按钮，服务端 `advance.js:24` 先调 `requireOpenBatch(batchId)`；`repository.js:90-95` 对 `status !== 'open'` 抛 `badRequest('batch_closed')`。探针实测 400 `batch_closed`。
4. 用户唯一能点的「开始反查」在 `MiscSearchPage.vue:186-197`；`refresh` 已把 `root` 回填为旧批次根目录（`:198-206`），同根目录 `createBatch` 只复用 `status='open'` 的批次（`repository.js:46-56`），对 closed 批次一律新建——探针得到 `batchId:2, reused:false`，旧批次的 `no_match`/`failed` 证据与检查点被留在旧批次里，新批次全部重置为 `pending`。

这与 G547 第 3 段直接冲突：规则要求保留“已访问来源状态、可回查的候选作品/作者/原始链接和中断检查点”并“继续查询”；当前实现把 closed 批次的未决项变成只读陈列，继续只能靠新建批次，恰好丢掉规则要求保留的证据。r4 的“同目录再开必然新建第二批次”症状对 closed 批次仍然成立。

结论：定位（list）与展示（pending 区）已补，**继续未决/未完成项**未补；F04 未闭合。反例最短复现：`node D:/tmp/b09-r5/probe.mjs` 看 `F04 advance closed {"status":400,"message":"batch_closed"}` 与 `F04 createBatch same root after close {"batchId":2,...,"reused":false}`。

### F06 · 525 · 查看画师定位（闭合）

判据原文（r4）：“`open-artist.js:13` 只写 `viewingArtistId`，不清/不换检索词，也不调用既有 `scrollToArtist/focusArtist`；`view-artist.js:21` 的未登记 term 只用裸 `accountUid`，丢掉 `platform`（`Y:777` 才是既有 `uidMatchIds` 的平台限定形态）。”

自跑探针：

```
F06 registered action {"state":"registered","label":"查看画师",
  "target":{"kind":"artist-panel","artistId":12,"term":"Y:501"}}
F06 unregistered action {"state":"unregistered","label":"核实并添加画师",
  "target":{"kind":"artist-search","term":"Y:777"},"hint":"下一步需在画师侧栏人工确认并添加；本页不新建画师"}
F06 uidMatchIds Y:777 [7]
F06 uidMatchIds bare 777 [7,9]
F06 unregistered store {"panelOpen":true,"panelMode":"search","panelSearch":"Y:777","viewingArtistId":null}
F06 open->closed transition {"panelOpen":false,"panelSearch":"Y:501","viewingArtistId":12}
F06 open->reopened {"panelOpen":true,"panelSearch":"Y:501","viewingArtistId":12}
```

代码落点：`view-artist.js:36-42` 的 `qualifiedUid()` 生成 `平台:UID`；已登记 target `:12-16` 带 `term: qualifiedUid(viewArtist)`；未登记 target `:25` 为 `qualifiedUid(viewArtist) || viewArtist.artist.name`（无平台身份才退回画师名，不伪造 UID）；`open-artist.js:6-28` 依次写 `setPanelMode('search')`、`setPanelSearch(target.term)`、`setViewingArtist(...)`，面板未开直接开，已开则 `setPanelOpen(false)` → `Vue.nextTick` → `setPanelOpen(true)`，让既有挂载恢复路径重新接手。

既有定位链条实读：`App.vue:24-25` 用 `v-if="panelOpen"`（关闭即销毁、重开即重挂）；`ArtistPanel.vue:252-255` mounted 后 `$nextTick(restoreSearch)`；`:353-356` `restoreSearch` 在 `panelMode==='search' && panelSearch!==''` 时 `applySearch(panelSearch)`；`:309-330` `applySearch` 计算 `uidHits = uidMatchIds(artists, text)` 并在服务端名称命中返回后 `$nextTick(focusSingleHit)`；`:340-343` `focusSingleHit` 只在 `searchIds.size===1` 时 `scrollToArtist(id)`；`:474-476` `scrollToArtist` → `PanelList.focusArtist`（`PanelList.vue:179-186`，按 `artist-row-a<id>` 定位并滚动）。探针的 `Y:777`/裸 `777` 对比证明平台限定确实收窄了命中（`[7]` vs `[7,9]`），这正是 r4 指出的丢失点。

用例（自跑，全绿）：`✔ 525 未登记：可点进入既有画师侧栏检索，预填平台限定的可信来源 UID，并注明仍需人工确认`；`✔ 525 点未登记入口：写三处既有会话态并清掉旧查看画师，不新增画师记录`；`✔ 525 面板已开：先让既有挂载恢复路径接手，关闭后重开并替换检索词`；`✔ 525 打开既有侧栏：写同一份会话态（面板开、检索词、查看画师），不新建画师页`。

边界如实登记：未登记入口只进入既有搜索/证据复核流程的搜索步；最终确认与添加仍依赖既有身份流程（`@B03 seq 505`），`identity/binding.js#registerArtist()` 在 `src/` 零生产调用方（`rg registerArtist` 仅测试命中），本页未新建第二套注册。此边界与 r3/r4 已登记的交付边界一致。

结论：r4 指出的“只写 viewing ID、不换词、不定位”和“裸 UID 丢平台”两处均已改；正常加载态下既有定位链条成立。启动期数据竞态（面板 `panelState='loading'` 时 `uidHits` 对空 `artists` 计算）登记 O11，不改变本条闭合判定。**F06 闭合。**

### F10 · 524 · 视觉基线（闭合）

判据原文（r4）：“`MiscImageRow.vue:43-45` 整行 `:hover{opacity:.8}` 与原件 L66 的「悬停显内层动作」语义不同；`MiscSearchPage.vue:126-127` 的 `--ms-gap`／`--ms-radius` 零消费且 radius=6 ≠ 实际 4；`tokens.json:16` 的 `#252525` 经 `--ms-surface` 进入分区且原件 63/64/66 零命中。”

自跑静态检查（`rg` 仅扫 `src/web/misc-search`）：

```
$ rg -n -- "var\(--ms-gap\)|var\(--ms-radius\)|var\(--ms-surface\)|#252525|\.row:hover" src/web/misc-search
(0 命中)
$ rg -n "opacity" src/web/misc-search/*.vue
MiscSearchPage.vue:284: .ms__btn:hover:not(:disabled) { opacity: 0.8; }
MiscImageDetail.vue:92: .detail__close:hover { opacity: 0.8; }
MiscImageDetail.vue:140: .detail__verify:hover { opacity: 0.8; }
MiscGroupPanel.vue:108: .panel__name:hover { opacity: 0.8; }
MiscGroupPanel.vue:121: .panel__action:hover { opacity: 0.8; }
MiscUndecidedZone.vue:86: .zone__verify:hover { opacity: 0.8; }
```

逐项追溯（冻结原件 63/64/66 同值）：
- 间距 8px：`MiscSearchPage.vue:250,259,289`、`MiscGroupPanel.vue:75,86,129`、`MiscUndecidedZone.vue:49`、`MiscPendingZone.vue:40`、`MiscCandidateList.vue:47,56`、`MiscImageRow.vue:33`、`MiscImageDetail.vue:67,76,105,116` 均取 8px；原件 L66 `.justified-container{gap:8px}`、`.posts-image-card{margin-bottom:8px}` 命中。
- 圆角 4px：`MiscSearchPage.vue:268,276`、`MiscGroupPanel.vue:78`、`MiscUndecidedZone.vue:52`、`MiscPendingZone.vue:43`、`MiscCandidateList.vue:58`、`MiscImageRow.vue:39`、`MiscImageDetail.vue:70,87`、`MiscThumb.vue:53`；原件 L66 `.post-image{border-radius:4px}` 命中（`grep -o -F 'border-radius:4px'` 计数 6）。
- 底色/文字：`#dcdcdc` 只出现在候选行/路径/冲突块（`MiscCandidateList.vue:59`、`MiscImageDetail.vue:97,126`、`MiscThumb.vue:54`），原件 L66 `.justified-container .posts-image-card{background-color:#dcdcdc}` 命中；`#000000de` 只出现在同一组构件（`MiscCandidateList.vue:60`、`MiscImageDetail.vue:98,127`），原件 L64/L66 `.theme--light .v-app-bar .v-icon{color:#000000de}` 命中；深色分区改取 `tokens.colors.dark.background` `#212121`（`MiscSearchPage.vue:143`），原件 L66 `.img_detail_cont{background-color:#212121}` 命中。
- 悬停：只作用于按钮/可点名称，不再整行变暗；`#enter-masonry:hover{opacity:.8}`（L63）是按钮档，`posts-image-card:hover .posts-image-actions{opacity:1;visibility:visible}`（L66）是“悬停显内层动作”；整行 `.row` 无 `:hover`（`MiscImageRow.vue:29-49`）。

`tokens.json:16` 的 `#252525` 仍存在，但它是 `colors.dark.surface`，杂图页不再声明/消费 `--ms-surface`，分区走 `--ms-bg`；F10 的判据是“页面不消费”，不是“tokens 不含”。F10 的静态用例 `✔ F10 死声明与不可追溯深色值不进入杂图页`、`✔ F10 悬停只作用于原件的按钮档，不把整行/静态文字变暗` 均绿。

结论：r4 指出的三处具体缺陷均已消除，且新增构件的色/间距/圆角/悬停都能逐项回到原件 63/64/66 同值；**F10 闭合。**

## §3 新缺陷与消费端反证（I1／I3）

### ① `GET /api/misc-search/batches` 与 `listBatches`

生产消费方存在且唯一：`MiscSearchPage.vue:154` 的 `restore()` 调 `listBatches()`，`misc-search-api.js:23-25` 发同源 GET，`routes.js:6-11` → `wiring/misc-search.js:51-53` → `repository.js:76-86`。它不是“第二份批次是否可恢复”的判定：`listBatches` 只返回原始 `status/counts`，可恢复选择在 `page-restore.js`。但 `page-restore` 的“closed 且未决＝可恢复”与 `advance` 的“仅 open 可推进”不同源，这正是 §2 F04 的反例；不是新增的第二个列表判定，而是选择面与推进面契约不一致。

### ② `page-restore.js` 与 `advance` 的批次状态判定

不同源。`page-restore.js:3` 自带 `UNDECIDED = ['pending','no_match','conflict','failed']`，`:13-14` 允许 `closed` 且 `undecidedCount>0`；`repository.js:90-95` 的 `requireOpenBatch` 只认 `status==='open'`；`advance.js:24` 先走它。两处对“closed 批次是否还能继续”给出相反答案：前端选它、后端拒它。对应 §2 F04 的 400 `batch_closed` 反例。**这是 F04 的唯一阻断，不另计第二项。**

### ③ `open-artist.js` 关闭再重开面板

`App.vue:24-25` 的 `v-if="panelOpen"` 使 `setPanelOpen(false)` → `nextTick` → `setPanelOpen(true)` 走一次销毁/重挂；探针 `F06 open->closed transition`/`F06 open->reopened` 证明最终状态正确（`panelOpen:true, panelSearch:'Y:501', viewingArtistId:12`）。理论上存在两个窄竞态：a) 两次快速点击时第二次走“面板未开”分支直接 `setPanelOpen(true)`，第一次的 `nextTick` 再置 true（幂等，不重复挂载）；b) 用户在 `nextTick` 前手动关闭面板，回调会把它重新打开。二者均未在现有交互中造成重复挂载或状态错误，登记为观察 O6，不阻断。

### ④ 已闭合六项是否被本轮破坏

| 项 | 证据 | 结论 |
|---|---|---|
| F01 缩略图 | `✔ 524 图行与详情都渲染逐图缩略图...`；`✔ 524 集成 HTTP：缩略图读面返回原始文件字节与真实类型...`；`MiscThumb.vue:5-12` 的 `<img>`；字节与原文件一致、跨批次 404、缺失 404、非图像 415 均绿。 | 未破坏 |
| F03 组键 | 探针 `F03 server group keys ["yande|dup","saucenao|dup"]`、`F03 client rowKeys` 同值、`F03 group sizes [1,1]`；`✔ 524 同 ID 不同来源各自成组...`；`groupKeyOf` 被 `view.js:49`→`result-model.js:117`→`MiscGroupPanel.vue:10,13,22,39`→`MiscSearchPage.vue:161-164` 全部消费。 | 未破坏 |
| F05 关闭交错 | `✔ 526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）`；`saveVerified/saveUndecided/resetForNewContent` 三处仍走 `requireOpenBatch`（`repository.js:115,127,138`）。 | 未破坏 |
| F07 wiring 共灭 | `rg -n "orderForAdvance|for \(const image" src/server` 仅 `advance.js:4,27`、`advance-plan.js:12`；`wiring/misc-search.js:29-38` 只 `createAdvance({…deps})`，无第二份循环。 | 未破坏 |
| F08 公开面/不可达 | `rg -n "export function (isSearchImage|contentHashOf)" src/server/misc-search/enumerate.js` → 0；`rg -n "enabled" src/web/misc-search` → 0；`✔ 526 路由：根目录文本只由枚举域校验，路由不重复同一判定`。页面 `:187` 的空路径是 UI 反馈，服务端权威校验只在 `enumerate.js:42`。 | 未破坏 |
| F09 来源目录 | `sources.js:7-9` 从 `SOURCE_CATALOG` 派生 `SOURCE_ORDER`；`result-model.js:15,58-88` 只消费 `SOURCE_IDS/SOURCE_LABELS`；`✔ 522 服务端顺序与前端显示顺序同源：改数据文件一处两侧同时改变`。 | 未破坏 |

### `image-bytes.js` 读面 / `groupKeyOf` / `enabled`

- `image-bytes.js`：`absoluteImagePath` 唯一定位（`advance.js:29`、`image-bytes.js:37` 共用）；`createImageReader` 生产消费方 `wiring/misc-search.js:76-81` 的 `thumb`；404（`image_file_missing`）与 415（`image_not_supported`）均有 HTTP 用例；无“以后可能”的回退分支。
- `groupKeyOf`：唯一组键产出点 `group-results.js:7-9`；组键随组交出（`:19`），`view.js:49` 原样透传，`result-model.js:117` 映射为 `rowKey`，`MiscGroupPanel.vue` 的 `:key`/展开/上抛全用 `rowKey`，页面 `toggle(rowKey)` 与 `openKeys` 同用。无裸 ID 降级路径。
- `enabled`：全仓 `src/web/misc-search` 零命中；`view-artist.js` 三态都直接产出 `target`，无禁用字段；页面无 `!action.enabled` 分支。`MiscGroupPanel.vue:27` 的 `v-if="group.action"` 是理论上可空的守卫（服务端只产三态），登记 O4。

## §4 结构四条全量重判

### 4.1 依赖接口不依赖实现

`rg` 结果：`src/web/misc-search` 无 `src/server` 导入；`src/server/misc-search`/`wiring/misc-search.js` 无 `src/web` 导入；`extends` 零命中。消费面只认导出函数/常量：

- 页面 ↔ 前端模块：`listBatches/readBatch/advanceBatch/closeBatch/createBatch/thumbUrlOf`（`misc-search-api.js`）、`resultZones/zoneTotals`（`result-model.js`）、`resumableBatchOf`（`page-restore.js`）、`openArtistTarget`（`open-artist.js`）、`closeAndReload`（`batch-close.js`）；组件只收 props、只发事件。
- 服务端：`wiring/misc-search.js` 只向 `misc-search/*` 注入函数（`requireOpenBatch/listImages/hashOf/search/saveVerified/saveUndecided/resetForNewContent/countsOf`，`:29-38`）；`misc-search/*` 不反向导入 wiring/HTTP。`advance.js:4-6` 只 import `advance-plan.js`、`image-bytes.js`、`errors.js`。
- 共享顺序：`shared/misc-search-sources.js` 是唯一目录；`sources.js` 与 `result-model.js` 都只消费其导出，不深读 JSON 内部字段。

判定：**PASS**。

### 4.2 单一职责（共灭问答）

| 模块 | 导出面 | 移走该问题后一起失效的输出 | 判定 |
|---|---|---|---|
| `image-bytes.js` | `absoluteImagePath/createImageReader` | 单图定位与字节读取均失效（路径构造无第二用途） | 单一 |
| `page-restore.js` | `resumableBatchOf` | 恢复选择失效；无其他输出 | 单一 |
| `batch-close.js` | `closeAndReload` | 关闭后的空态/回读分支失效；无其他输出 | 单一 |
| `advance.js` | `createAdvance` | 逐图推进的读/判/问/写回全部失效；wiring 无副本 | 单一 |
| `group-results.js` | `groupByArtist` | 五区派生全部失效 | 单一 |
| `view.js` | `createResultView` | 四区视图＋查看画师三态判定一起失效 | 单一 |
| `verify.js` | `judgeSourceResult` | 单来源核实/冲突判定失效 | 单一 |
| `search-image.js` | `searchImage` | 三站依次查询与停搜编排失效 | 单一 |
| `result-model.js` | `imageRowOf/resultZones/zoneTotals` | 载荷→渲染模型的图行/分区/计数一起失效 | 单一 |
| `view-artist.js` | `viewArtistAction` | 三态→按钮/落点一起失效 | 单一 |
| `open-artist.js` | `openArtistTarget` | 面板打开/检索词/查看画师写入一起失效 | 单一 |
| `MiscSearchPage.vue` | 页面装配 | 页面状态与分区装配一起失效（组合根） | 单一 |
| `repository.js` | `createMiscSearchRepository` | 020 两表的读写/关闭一起失效（唯一写者） | 单一 |
| `wiring/misc-search.js` | `createMiscSearchDomain` | 域装配与六端点接线一起失效（组合根） | 单一 |

未发现“还…还…顺手…”式跨问题输出。`result-model` 的候选摊平、未核实入口、分区计数都归属“把 GET 载荷整理成结果页模型”这一个问题。判定：**PASS**。

### 4.3 组合优先于继承

`rg "\bextends\b" src/server/misc-search src/web/misc-search src/server/wiring/misc-search.js` → 0。复用全是函数注入/组合：`createAdvance({…deps})`、`createMiscSearchDomain({db,identityRepo,sources,fsOps,clock})`、`createResultView({identityRepo})`、`createImageReader({fsOps})`、`createMiscSearchRoutes({miscSearch})`；前端 `closeAndReload({closeBatch,readBatch,batchId,apply})`。判定：**PASS**。

### 4.4 状态纪律

`tools/export-contract.mjs` 快照（`D:/tmp/b09-r5/contract.json`）：`stateHolders: []`，`state=0`。B09 新增模块无模块级可变状态：`page-restore.UNDECIDED` 是只读常量（虽未 `Object.freeze`，无写入方）；`result-model/view-artist/advance-plan` 纯函数；Vue 的 `data()` 是组件局部状态；`open-artist` 只经 store 函数写会话态。现存豁免 `store.js`/`panel-stream.js` 未新增读写方。判定：**PASS**。

单文件上限：`src`+`tests` 全 11 扩展名 `>20000 B` **COUNT=0**；B09 最大件 `tests/integration/misc-search/526-batch-persist.test.js` 16939 B、`MiscSearchPage.vue` 9572 B、`repository.js` 7642 B，均未超；无压缩/生成绕过。

## §5 五条最高要求逐条表态

| 最高要求 | 判定 | 依据 |
|---|---|---|
| 1 功能完整（522/523/524/525/526） | **FAIL** | 522/523/524/525 全落地；526 的“定位＋展示”已落地，但 G547 第 3 段“继续未决/未完”未落地（F04：closed＋未决被恢复却不可推进，`advance` 400 `batch_closed`；同根再开新建第二批次）。按第一段收口，526 交付项未全部有可运行证据。 |
| 2 模块化（四子条＋20 KB） | **PASS** | 依赖单向（web 无 server 导入、server 无 web 导入）；单一职责共灭表 §4.2；零 `extends`，全函数注入/组合根；`stateHolders=[]` 无新增模块级可变状态；COUNT=0。观察 O1：`page-restore` 与 `repository` 各存一份 `UNDECIDED`，属最高要求 5 的候选信号，不阻断本条。 |
| 3 禁止补丁套补丁 | **PASS** | 同一规则只有一份权威实现：推进只在 `advance.js`；020 两表只在 `repository.js`；分组只在 `group-results.js`；三态只在 `view-artist.js`；来源顺序只在 `shared/misc-search-sources.json`。无覆写/旁路/兼容层/后置迁移。 |
| 4 禁止给不存在的东西加判定 | **PASS（观察 O2/O3/O4/O5）** | `verify-readers` ZERO_READER 0；`isSearchImage/contentHashOf` 私有；`enabled` 零命中；服务端根路径非空只在 `enumerate.js:42`。O2 `repository.transaction` 无仓外调用方；O3 `advance.processed` TEST_ONLY（src=0/tests=6）；O4 `MiscGroupPanel.vue:27` 理论可空守卫；O5 `imageRowOf.statusLabel/trustedUrl` 是 Vue 模板消费、verify-readers 不解析模板导致的 TEST_ONLY 假阳性。 |
| 5 必须留下良好的修改空间 | **PASS（观察 O1/O8）** | F02 的“两套候选形状”已合成一份（用例断言 `source.candidates === conflictRow.candidates`）；F10 的死变量/不可追溯色值已删；组键/来源顺序都单点产出。O1 `UNDECIDED` 双份表示需后续收成一处；O8 `526-batch-persist.test.js` 16939 B 逼近上限，下次改动按功能边界预拆。 |

## §6 gate

### 6.1 定向 B09（17 文件，按文件列表）

```
$ files=$(find tests -name '52[2-6]-*.test.js' | sort); node --test $files
ℹ tests 87
ℹ pass 87
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
EXIT=0
```

覆盖：522 两文件、523 一文件、524 五文件、525 三文件、526 六文件；`export-contract` 的 `seqTests` 显示 522—526 均有归属，`seqMissing=[]`。定向红态未出现；F04 缺口没有被现有用例覆盖（§7 O10）。

### 6.2 全量

```
$ npm.cmd test
ℹ tests 1287 / pass 1286 / fail 0 / cancelled 0 / skipped 1 / todo 0
EXIT=0

$ node --test
ℹ tests 1378 / pass 1377 / fail 0 / cancelled 0 / skipped 1 / todo 0
EXIT=0
```

无 `similarity`/`waterfall` 失败，B05 并行面本轮无需登记失败归属。

**件数差异解释（1363 vs 1287 vs 1378）**：`npm test` 的 glob 是 `tests/unit/**/*.test.js`＋`tests/integration/**/*.test.js`，得 **1287**；裸 `node --test` 还会发现 `artifacts/B03/snapshots/m01-closed/tests` 下的 12 个用例文件，单独跑该目录得 **91** 条，`1287+91=1378`。r4 记 **1363** 是整改前裸跑；整改后 B09 定向从 79→87（+8，含新增 3 文件 6 条＋既有文件扩 2 条），其余 +7 来自同期其他面/并行会话新增；`1363+15=1378`，与 `1287` 的差 76＝91 条快照用例被 npm glob 排除、再抵掉 15 条新增。两种口径都不是“丢测试”。

### 6.3 体积

```
$ node -e "... 11 扩展名 >20000 ..."
COUNT 0
```

### 6.4 四校验器

```
$ node tools/verify-batch-plan.mjs      → PASS V1–V7                       EXIT=0
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
$ node tools/verify-batch-table.mjs B09 → 统计：（待填） 5 / PASS BATCH-TABLE B09  EXIT=0
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=1208       EXIT=0
```

`verify-batch-table B09` 的 `统计：（待填） 5` 与 r3 O6 一致（B09 无 `fill.json`，T6 SKIP）；末行 PASS，不阻断。

### 6.5 归属快照

```
$ node tools/export-contract.mjs --out D:/tmp/b09-r5/contract.json --seqs 522-526
SNAPSHOT modules=264 seq=34/5 missing=0 state=0 out=../../../tmp/b09-r5/contract.json
```

## §7 新问题与观察项

| 编号 | 类型 | 内容 | 是否阻断 |
|---|---|---|---|
| O1 | 最高要求 5 候选 | `page-restore.js:3` 的 `UNDECIDED` 与 `repository.js:9` 的 `UNDECIDED` 是同一事实的两份表示；新增/改名未决状态必须同改两处。当前值一致，未造成本轮功能错误。应收成服务端返回 `undecidedCount` 或共享状态模块。 | 否（登记） |
| O2 | 公开面 | `repository.js:41` 的 `transaction` 仍是返回对象成员；仓外无生产调用方（`rg transaction` 仅本文件 `:45,151` 与测试）。 | 否（r4 O2 未收） |
| O3 | 公开面 | `advance.js:79` 返回的 `processed` 在 `src/` 零读取（`verify-readers`：`TEST_ONLY createAdvance.processed src=0 tests=6`）；页面只回读四区。 | 否（r4 O3 未收） |
| O4 | 不可达守卫候选 | `MiscGroupPanel.vue:27` `v-if="group.action"`：服务端 `view.js:14-43` 只产 `registered/unregistered/disputed`，`viewArtistAction` 对三态恒有返回；该守卫在生产不可达。 | 否（r4 O4 未收） |
| O5 | 机检假阳性 | `verify-readers` 报 `imageRowOf.statusLabel/trustedUrl` TEST_ONLY，但二者由 `MiscImageRow.vue:12`/`MiscImageDetail.vue:13` 模板消费；`verify-readers` 不解析 `.vue` 模板，故非真零读者。 | 否 |
| O6 | 竞态候选 | `open-artist.js:22-27` 的 `setPanelOpen(false)`→`Vue.nextTick`→`setPanelOpen(true)`：若用户在 tick 前手动关闭面板，回调会重新打开；快速重复点击会多一次重挂。当前无重复挂载/状态错误，属交互边界。 | 否 |
| O7 | 恢复范围 | `listBatches` 返回全部批次，但页面 `restore()` 只自动恢复“最近一个可恢复批次”；多个不同根目录的未完成批次中，其余需用户重新输入根目录（会复用其 open 批次）。规则未明确要求多批次选择器。 | 否 |
| O8 | 体积预警 | `tests/integration/misc-search/526-batch-persist.test.js` 16939 B，接近 20000 B；下次改动按功能边界预拆，不得事后压缩。 | 否 |
| O9 | 记账 | B09 无 `fill.json`；`verify-batch-table B09` 输出 `统计：（待填） 5`、`SKIP T6`，末行 PASS。终态勾选随最高要求 1 第二段统一执行，不作单批收口条件。 | 否 |
| O10 | 用例缺口（与 F04 同源） | `tests/unit/web/526-misc-search-page-restore.test.js:17-30` 只断言 closed 批次“恢复可见”（`.batchId`），没有断言“恢复后可继续”；`526-batch-reopen.test.js` 只覆盖 open 批次。F04 的继续缺口因此未被用例捕获。 | 是（并入 F04 的唯一阻断） |
| O11 | 启动期数据竞态 | 若用户在首屏 `GET /api/artist-panel` 返回前点「查看画师」，`ArtistPanel.mounted` 的 `restoreSearch` 会对空 `artists` 算 `uidHits`，`focusSingleHit` 不会在数据到达后重跑；面板仍打开并预填词，但可能不滚动到目标行。既有面板的加载时序问题，非本轮引入；正常加载后路径成立。 | 否 |

### 本轮操作披露

- 探针与日志：`D:/tmp/b09-r5/probe.mjs`、`D:/tmp/b09-r5/directional.log`、`D:/tmp/b09-r5/contract.json`；未写入工作树。
- `export-contract` 显式 `--out D:/tmp/b09-r5/contract.json`，未使用默认 `artifacts/B05/...` 输出。
- 只写本报告 `artifacts/B09/review/B09-build-first-r5.md`；未跑提交、未改产品代码、未建分支。

### 结论边界

F02/F06/F10 三条已闭合；F04 未闭合，唯一阻断是“closed＋未决批次可恢复但不可继续”。修法应落在既有职责内：让 `page-restore` 与 `advance` 对“可继续”的判定同源（例如 closed 且仍有未决时允许推进，或在恢复时显式重开同一批次），并补一条“close→新域对象→advance 成功”的真实 SQLite 用例；不得新建第二套批次系统、不得用新批次重查来冒充继续（会丢 G547 要求保留的已访问来源状态与检查点）。
