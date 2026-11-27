# B09 施工 · 整改 r3（F02／F04／F06／F10）

## 结论
B09_REMEDIATION_R3: DONE 4 / PARTIAL 0

判据：项目最高要求五项原文；缺陷原文见 `artifacts/B09/review/B09-build-first-r4.md` §2、§3。

## F02 · 候选与冲突证据（G545 第 3 段；G546 第 4 段）

红态（改前）：`F02 detailBoundValues` 的 `sourceLabel/kindLabel/artistName/artistId/conflict` 全为 `null`；模型把原始 `attempt.candidates` 交给详情，`MiscCandidateList` 读摊平字段。新增用例红输出：
```
not ok 14 - 524 详情来源行的候选与页面候选行同一形状：作者/来源/类型/冲突不丢
actual: [ undefined, undefined ]  expected: [ 'Yande.re', 'Yande.re' ]
```
日志：`D:\tmp\b09-r3-redlogs\red-all.log:120-139`。

绿态：`candidatesOf` 一次摊平并同时交出 `rowsBySource`；`sourceRowsOf` 对每站返回同一批摊平行，详情与页面共用一份形状，不再两套。
```
node --test ...tests/unit/web/524-misc-search-result-model.test.js
✔ 524 详情来源行的候选与页面候选行同一形状：作者/来源/类型/冲突不丢
ℹ tests 36 / pass 36 / fail 0
```
文件:行：`src/web/misc-search/result-model.js:22,46,48`（摊平与按源索引）、`:60,75`（来源行取摊平行）、`:92,101`（唯一形状）；`MiscImageDetail.vue:30` 仍传 `source.candidates`。
用例：`524 详情来源行的候选与页面候选行同一形状：作者/来源/类型/冲突不丢`（`tests/unit/web/524-misc-search-result-model.test.js:242`）。

## F04 · 跨会话持久与恢复（G547 第 1、3 段）

红态（改前）：探针 `F04 sameRootCreatesSecondBatch {"first":1,"second":2}`、`F04 routes` 仅 5 条、页面无挂载恢复、pending 不进分区。新增用例红输出：
```
not ok 3 - 526 真实 SQLite 重开：批次列表、pending 未完区与同目录接管同一批次
error: 'domain.list is not a function'
ERR_MODULE_NOT_FOUND: Cannot find module .../src/web/misc-search/page-restore.js
（页面恢复/pending 静态断言随该文件整体红）
```
日志：`D:\tmp\b09-r3-redlogs\red-all.log:45-56` 及 `:154-163`。

绿态（真实 SQLite 文件＋新域对象重开，不是纯函数单测）：
```
node --test --test-reporter=spec tests/integration/misc-search/526-batch-reopen.test.js
✔ 526 真实 SQLite 重开：批次列表、pending 未完区与同目录接管同一批次
✔ 526 恢复：优先最近 open 且仍有未决项，其次保留待办的 closed 批次
✔ 526 页面挂载即发现批次并回读，不依赖用户记住 batchId
✔ 526 pending 是独立未完区：未处理项可见且不带核实入口
ℹ tests 36 / pass 36 / fail 0
```
用例断言：关闭 `DatabaseSync` 后重开同一文件、新建 domain，`domain.list()` 发现批次；`read().pending` 为 `['b.png','c.png']`；同目录 `createBatch` 返回同一 `batchId` 且 `reused:true`。

改法：
- 仓库新增 `listBatches()` 与同目录 open 批次的未决接管；同目录再开不再冲掉旧 pending。
- 新增 `GET /api/misc-search/batches` 批次发现端点；`list()` 只转交仓库读面。
- `group-results/view/result-model` 增加独立 `pending` 区与计数；页面新增 `MiscPendingZone`（未处理不给人工核实入口）。
- 页面 `mounted()` 调唯一 `restore()`：`listBatches → resumableBatchOf → readBatch`；`refresh` 同时回填根目录。

文件:行：`src/server/misc-search/repository.js:11,44-66,76`；`src/server/wiring/misc-search.js:44-52`；`src/server/misc-search/routes.js:6-11`；`src/server/misc-search/group-results.js:27-32`；`src/server/misc-search/view.js:57`；`src/web/misc-search/page-restore.js:11`；`misc-search-api.js:23`；`MiscSearchPage.vue:48-69,148-160`；`MiscPendingZone.vue:1-25`；`result-model.js:125,136`。
用例：`526 真实 SQLite 重开：批次列表、pending 未完区与同目录接管同一批次`（`tests/integration/misc-search/526-batch-reopen.test.js:21`）；`526 恢复：优先最近 open…`、`526 页面挂载即发现批次并回读…`、`526 pending 是独立未完区…`（`tests/unit/web/526-misc-search-page-restore.test.js:17,32,40`）。

## F06 · 稳定身份定位与来源限定（G546 第 2、3 段）

红态（改前）：`afterRegisteredClick` 后 `panelSearch` 仍为 `previous`；未登记落点为裸 `777`；已开面板不触发既有定焦。新增/改后用例红输出：
```
✖ 525 打开既有侧栏… actual 'previous' expected 'Y:501'
✖ 525 点未登记入口… actual '777' expected 'Y:777'
✖ 525 面板已开… actual true expected false（未走重挂恢复）
```
日志：`D:\tmp\b09-r3-redlogs\red-all.log` 中 `525` 段。

绿态：
```
node --test --test-reporter=spec tests/unit/web/525-misc-search-view-artist.test.js
✔ 525 已登记：按内部稳定画师 ID 定位既有侧栏，不按重名
✔ 525 未登记：…预填平台限定的可信来源 UID…
✔ 525 面板已开：先让既有挂载恢复路径接手，关闭后重开并替换检索词
ℹ tests 17 / pass 17 / fail 0
```
改法：
- 服务端 registered 态同时交出稳定的 `platform/accountUid`；前端统一用 `Y:501` 形态，裸 ID 不再作为定位词。
- `openArtistTarget` 每次先替换 `panelSearch`，再写 `viewingArtistId`；面板已开时先关闭、`Vue.nextTick` 重开，让既有 `restoreSearch→applySearch→focusSingleHit` 消费本次词并调用 `scrollToArtist`，不在本文件复制搜索/滚动判定。

文件:行：`src/server/misc-search/view.js:36-42`；`src/web/misc-search/view-artist.js:12-15,25,36-42`；`open-artist.js:7-27`；既有消费点 `ArtistPanel.vue:340-343,353-355,474-476`、`PanelList.vue:179-185`。
用例：`525 已登记…`、`525 未登记…`、`525 打开既有侧栏…`、`525 点未登记入口…`、`525 面板已开…`（`tests/unit/web/525-misc-search-view-artist.test.js:10,17,59,70,89`）；服务端 registered 形状更新见 `tests/unit/misc-search/525-view-artist.test.js:41`、`tests/integration/misc-search/525-view-artist.test.js:59`。

## F10 · 视觉基线（冻结原件 L63／L64／L66）

红态（改前）：
```
not ok 15 - F10 死声明与不可追溯深色值不进入杂图页
error: 'MiscGroupPanel.vue 不消费死声明'
not ok 16 - F10 悬停只作用于原件的按钮档，不把整行/静态文字变暗
```
日志：`D:\tmp\b09-r3-redlogs\red-all.log:154-163`。

绿态：
```
node --test --test-reporter=spec tests/unit/web/524-misc-search-ui-baseline.test.js
✔ F10 死声明与不可追溯深色值不进入杂图页
✔ F10 悬停只作用于原件的按钮档，不把整行/静态文字变暗
ℹ tests 2 / pass 2 / fail 0
rg -n -- "var\(--ms-gap\)|var\(--ms-radius\)|var\(--ms-surface\)|#252525|\.row:hover" src/web/misc-search → 0 命中
```
改法：删除页面 `--ms-gap/--ms-radius/--ms-surface` 死声明；分区底色改取 `--ms-bg`（亮 `#fff`／暗 `#212121`，均见原件 L66），不再引用 `#252525`；删除整行 `:hover{opacity:.8}`、静态计数/提示/空态弱化与链接悬停变暗，只保留原件同类按钮悬停档。
文件:行：`MiscSearchPage.vue:139-145`（变量只剩使用中的）、`:284`（按钮 hover）；`MiscGroupPanel.vue:79,92`；`MiscUndecidedZone.vue:53,63`；`MiscPendingZone.vue:44`；`MiscImageRow.vue:29-45`（无整行 hover）；`MiscCandidateList.vue`、`MiscImageDetail.vue` 同步删静态/链接弱化。
用例：`F10 死声明与不可追溯深色值不进入杂图页`、`F10 悬停只作用于原件的按钮档…`（`tests/unit/web/524-misc-search-ui-baseline.test.js:13,23`）。

## 五项自证

- **功能完整**：F02/F04/F06/F10 每条均有红→绿可运行输出，F04 另给真实 SQLite 跨对象重开；未新增 seq 缺口。
- **模块化**：唯一形状/唯一恢复选择/唯一身份词分别落在 `result-model.js`、`page-restore.js`、`view-artist.js`；`open-artist.js` 只编排既有 store 与挂载恢复入口，不复制 `applySearch/focusArtist`。无新增 `extends`，无未登记全局可变状态；新增文件均 ≤ 2.7 KB。
- **禁止补丁套补丁**：删除旧的两套候选形状与死 CSS 声明，未保留兼容分支；同目录接管复用 `createBatch` 唯一写入口。
- **禁止给不存在的东西加判定**：`list()`、`listBatches()`、`resumableBatchOf()` 均有页面/路由生产消费方；未新增 `enabled`、未恢复裸 ID 降级路径。
- **修改空间**：改候选形状只动 `result-model.js`；改恢复策略只动 `page-restore.js`；改身份检索词只动 `qualifiedUid`；改视觉取值只动对应组件样式。

## gate

- 定向 B09：`tests 55 / pass 55 / fail 0`（`tests/unit/misc-search`＋`tests/integration/misc-search`）；Web B09 用例 `36/36`。
- 全量：`npm.cmd test` → `tests 1287 / pass 1286 / fail 0 / skipped 1`，EXIT=0，日志 `D:\tmp\b09-r3-full-final.log`。
- 构建：`npm.cmd run build` → `✓ built in 45.52s`，EXIT=0，日志 `D:\tmp\b09-r3-build-final.log`。
- 体积：`CODE_COUNT=0`（11 类后缀 >20000 B）；最大 B09 文件 `MiscSearchPage.vue` 9,572 B。
- 校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1208`。
- 未触碰 `src/server/similarity/**`、`src/web/waterfall/**`、`tests/**/similarity/**`、`tests/**/waterfall/**`；全量无归属失败。
