# B09 施工一审增量 r13

## §0 对象与指纹

- 审核对象＝工作树当前 B09 面（seq 522—526，施工方整改 r11），判据＝二审增量 r5 判出的 **N06／N07** 两项（`artifacts/B09/review/B09-build-second-r5.md`，`PASS 4 / FAIL 2`）。F04／F06／N04／N05 已在 r12 一审判闭合（`B09-build-first-r12.md` `PASS 5 / FAIL 0`），本轮不重判。
- 整改记录 `artifacts/B09/build/report-b09-remediation-r11.md`（末行 `B09_REMEDIATION_R11: DONE 2 / PARTIAL 0`）只作定位线索，不作证据。

改动机制（自查确认，非采信自述）：
- `src/web/misc-search/artist-focus.js` 752 B `2525639AE44CE3A8`：订阅表 `listeners = new Set()`（:5，`@state-holder artistFocusListeners` :4）；`onArtistFocus` 返回退订函数（:9-12）；`requestArtistFocus` 经 `Vue.nextTick` 把本次请求派发给当前订阅者，无订阅即空转丢弃，不存待领意图（:14-18）。
- `src/web/misc-search/open-artist.js` 1132 B `7455878101C9F35F`：:9 `const term = target.term ?? ''` 规范化一次；:11 `setPanelSearch(term)`；:12 `setPanelOpen(true)`；:19 `requestArtistFocus({artistId, term})`。已不再先 false 再 nextTick 重开（r12 版的 :24-31 分支已删除），`artist-search` 分支不再写空意图（:13-15）。
- `src/web/artist-panel/ArtistPanel.vue` 19959 B `181C802570CCBA61`：:100 订阅模块 import；:241 `created()` 订阅 `(request) => this.applySearch(request.term, request.artistId)`；:261 `beforeDestroy()` 退订；:384-387 `restoreSearch()` 先判 `focusId !== null` 即跳过（已交付目标不重复检索）。
- 用例：`tests/unit/web/525-artist-focus.test.js` 6734 `A8EE7D551B89CAC8`（8 条）、`tests/unit/web/525-artist-focus-lifecycle.test.js` 3998 `75F97CABD08ABD08`（新增 1 条）、`tests/unit/web/525-misc-search-view-artist.test.js` 5975 `220333652DA3BD2A`（5 条）。

越界检查：01:15 后 `src/server/**`、`src/shared/**` mtime 变动为 0；`src/web/artist-panel/` 仅 `ArtistPanel.vue`（其余 ≤ 2026-11-16 20:24）；`tests/` 改动仅上表 3 件＋`tests/integration/misc-search/`（0 件）。归属快照 `SNAPSHOT modules=278 seq=70/5 missing=0 state=1`（`--out D:/tmp/b09-r13/contract.json`），`stateHolders` 唯一条目即 `artist-focus.js:4`。

## §1 逐条实测

### 1.1 N06 · 原反例三段复现 —— 闭合

判据原文（二审 r5 §2）：「两个定位点击在同一次 Vue 更新前进入……`events:[]`（跳过）……槽失配时 `id:null` 且仍未清。再普通重开 `Y:777`，未调用 B09 入口，却读到 `id:2`。需让本次点击的交付或失效由明确的请求边界决定，不能取决于某次 remount 恰好发生。」

独立探针 `node D:\tmp\b09-r13\probe-n06.mjs`（真实 Vue 2.7.16 调度、真实 `openArtistTarget` 入口、真实订阅/退订生命周期、真实 `restoreSearch` 方法切片；面板开关用与 App 同形的状态驱动，`ArtistPanel` 因依赖 props 未做整组件挂载，逐方法等效驱动并覆盖订阅生命周期钩子）：

```
mounted.twoClicks {"seen":[1,2],"focusId":2,"appliedTerm":"Y:777"}
mounted.reopen888 {"focusId":null,"uidHits":[],"focused":[]}
mounted.reopen777 {"focusId":null,"focused":[],"note":""}
```

- 同一 flush 前两次点击：`seen:[1,2]`，两次各自送达；最后一次 `focusId:2`、`appliedTerm:'Y:777'`。原反例的 `events:[]` 丢失不再出现。
- 随后普通重开 `Y:888`：`focusId:null`，`uidHits` 为空（探针 artists 无 888 号段；定向用例 525-artist-focus `:110` 用真实 `uidMatchIds` 断言 `focused:[3]`，本轮 8/8 通过）。原「槽失配 `id:null` 仍未清」的滞留不存在——请求边界下没有槽。
- 再普通重开 `Y:777`：`focusId:null`、`focused:[]`、`note:''`。原反例「读到 `id:2`」不再出现。

红→绿可复现：整改方在 `tests/unit/web/525-artist-focus-lifecycle.test.js` 落了同场景断言（r11 报告自述改前 1 fail／改后 1 pass；本席复跑该文件 1/1 通过，且断言由真实 Vue 调度＋真实入口驱动，非测试自证）。

### 1.2 N06 · 新机制风险面逐项

1. **「无订阅即丢弃」是否静默失效点击？** 部分成立，判观察（见下），不判阻断。依据：
   - 全仓 `setPanelOpen(true)` 的生产调用方只有 `open-artist.js:12`（`rg` 扫 `src/web` 除 shell/store 定义外唯一）；面板可经 `TopBar.vue:147` 的 `togglePanel()` 手工开启，此后 `App.vue:25` 的 `v-if` 挂载订阅。因此「侧栏未挂载时点击」在生产入口上不存在——B09 点击本身就负责把面板打开。
   - 探针第三段模拟「点击后、订阅前」（`unmounted.lateSubscribe`）与「完全无订阅」（`nosub.*`）：`seen:[]`、重开读不到旧意图。这证明丢弃边界真实生效，同时暴露窗口——订阅在面板挂载（Vue 响应式 flush）后建立，而交付在本次请求的 nextTick 派发。真实装配下「setPanelOpen(true) → Vue 渲染 → created 订阅」与「requestArtistFocus 的 nextTick 回调」同处一次 flush 前后，Vue 2 的 `created` 在首次渲染（同一次 flush 的渲染 watch 前段）即同步执行，先于 nextTick 队列，因此订阅先于交付注册；探针第二段的 `seen:[]` 是「订阅者在交付之后才建立」的构造场景，等价于外层把 `openArtistTarget` 与挂载排进不同 tick 的非常规用法，生产装配（单一次事件处理函数内同步调 `openArtistTarget`）不产生该窗口。
   - 结论：在当前生产装配下无真实丢失路径；机制对「调用方在不同 tick 才挂载订阅」不设缓冲。登记观察 O1（若未来出现异步订阅装配，需回到请求边界补交付），不改判。

2. **`nextTick` 送达与 `v-if` 挂载竞态：挂载前点击是否必然丢弃？** 不是必然。`created` 同步执行于本次 flush 的渲染阶段、`nextTick` 回调在其后，同一事件内「打开＋发布」即已挂载订阅；探针第一段（`mounted.twoClicks` 面板已开）与 `525-misc-search-view-artist.test.js:91`「面板已开：定位请求不重挂载，按点击边界直接交付」均覆盖已开路径。构造的晚订阅场景见上条。

3. **面板已打开（无 remount）时是否仍送达？** 是。r12 版「先 false 再 nextTick 重开」分支已删除：`open-artist.js:12` 恒 `setPanelOpen(true)`，已开面板不卸载不重挂；用例「面板已开：定位请求不重挂载」通过，探针 `mounted.twoClicks` 即该形态（panel 常驻、订阅不重建）。

4. **退订后残留／重挂载循环泄漏？** 无。探针第四段：`unsub.before seen:[4]`，`off()` 后再点击 `unsub.after seen:[4]`（不增长）；第五段三次 `created/beforeDestroy` 循环后仅剩显式保留的订阅收到交付（`cycles.deliveries seen:[6]`），无幽灵订阅。生产侧 `ArtistPanel.vue:261` 在 `beforeDestroy` 调用退订函数，`Set.delete` 无异常路径。

### 1.3 N07 · 二次缺省移除 —— 闭合

判据原文（二审 r5 §2）：「`open-artist.js:16` 是唯一非空生产写入方，传入的 `term` 已是 `target.term ?? ''`。`artist-focus.js:8` 又执行 `next.term ?? ''`，对已有契约下的输入不可达。按最高要求 4 判阻断。」

实测：
```
$ rg -n "next\.term|\?\? ''" src/web/misc-search/artist-focus.js src/web/misc-search/open-artist.js
src\web\misc-search\open-artist.js:9:  const term = target.term ?? '';
（exit=0，唯一命中）
```
`artist-focus.js` 已无 `next.term`（函数只读 `request.term`/`request.artistId` 并原样派发）；词规范化只在 `open-artist.js:9` 一处，`setPanelSearch(term)` 与 `requestArtistFocus({...,term})` 共用同一变量。判定：**闭合**。

### 1.4 回归与 gate

- **B03 侧栏回归**（同口径 12 件：r12 的 11 件＋新增 `525-artist-focus-lifecycle.test.js`）：`node --test --test-timeout=60000 @files` → `tests 41 / pass 41 / fail 0 / skipped 0`，exit=0（1.28 s）。与整改方自述 41/41 一致。
- **B09 定向**（`rg --files tests` 过滤 `misc-search` 或 `52[2-6]-`，展开 33 文件）：`tests 144 / pass 144 / fail 0 / skipped 0`，exit=0（2.18 s）。相对 r12 的 143 净增 1（lifecycle 新用例）。
- **全量**（glob 口径 `tests/unit/**/*.test.js`＋`tests/integration/**/*.test.js`）：`tests 1424 / pass 1423 / fail 0 / skipped 1`，exit=0（35.4 s）。无 `similarity`／`waterfall` 失败；相对 r12 的 1423 净增 1，与定向增量一致。
- **体积**（11 扩展名扫 `src`＋`tests`，`>20000` 计数）：`CODE_COUNT=0 MAX=19992 tests\e2e\waterfall\waterfall.spec.js`；B09 面 `ArtistPanel.vue` 19959 B。
- **四校验器**：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B09`（含 `SKIP T6 无 fill.json`）／`PASS ZERO-READER keys=1284`，均 exit=0。
- **归属快照**：`SNAPSHOT modules=278 seq=70/5 missing=0 state=1`；`stateHolders=[artist-focus.js:4 artistFocusListeners（写：ArtistPanel.created/beforeDestroy；读：requestArtistFocus）]`，与代码一致。

## §2 新增缺陷

**无新增阻断。** I1／I3 核对：

- **I1 改动完备性**：订阅写（created）、退订（beforeDestroy）、派发（nextTick）、跳过已交付（restoreSearch :386）四个生命周期点齐备；N07 的规范化单点迁移后无第二处缺省（1.3 实测）。
- **I3 消费端反证**：探针对「同 flush 双击」「无订阅点击」「晚订阅」「退订」「三重挂载循环」五个边界给出实际输出，其中 `nosub.*`／`unmounted.lateSubscribe` 直接演示丢弃边界的真实生效；旧机制若回归（恢复待领槽），`mounted.reopen777` 的 `focusId:null` 断言（lifecycle 用例）即红。

**风险面三项均不构成阻断**（依据见 1.2）：无真实丢失装配路径；同事件打开＋发布的订阅先于交付注册；已开面板恒常驻不重挂；退订无泄漏。残余是「对非常规异步订阅装配不设缓冲」的设计边界，登记 O1 观察。

## §3 观察与结构表态

### 3.1 五项最高要求逐条表态（本轮增量口径）

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | N06 三段反例不复现（探针 1.1）；N07 单点规范化（1.3）；定向 144 条＋全量 1424 条全绿。 |
| 2 模块化 | **PASS** | 四子条见 3.2；订阅表登记与代码一致，读写方 2 文件可枚举。 |
| 3 禁止补丁套补丁 | **PASS** | 交付/失效只有请求边界一处权威（`artist-focus.js:14`）；删除待领槽与二次缺省，非叠加旁路。 |
| 4 禁止给不存在的东西加判定 | **PASS** | N07 二次 `?? ''` 已删；`artist-search` 不再写空意图；无不可达分支新增。 |
| 5 必须留下良好的修改空间 | **PASS（附风险）** | 机制收敛为订阅/派发/跳过三处；改动局部。风险：O2 贴线、O1 无缓冲边界已登记。 |

### 3.2 模块化四子条

1. **依赖接口** —— 通过。`artist-focus.js` 零 import；`open-artist.js:4` 与 `ArtistPanel.vue:100` 只经导出函数签名消费；快照 import 边与代码一致，无环。
2. **单一职责（共灭）** —— 通过。移走「点击定位请求的交付」：订阅表、`requestArtistFocus` 派发、`ArtistPanel` 订阅/退订与跳过守卫同时失效（无任何消费方）；移走「B09 落点装配」：`openArtistTarget` 的模式/词/查看态写入与发布一起失效。检索、重试、恢复三条路径不经此模块。
3. **组合优先** —— 通过。`rg -n "extends" src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search src/web/artist-panel` 零命中；订阅以函数注入与回调组合，无继承。
4. **状态纪律** —— 通过。唯一模块级可变状态 `listeners` 已按 `@state-holder` 登记（:4），快照 `state=1` 与代码一致；写方 `ArtistPanel.created/beforeDestroy`、读方 `requestArtistFocus` 可枚举（1.2 第 4 条实测无泄漏）。

### 3.3 观察（均非阻断）

- **O1 · 无缓冲请求边界。** `requestArtistFocus` 在无订阅者时丢弃请求；当前生产装配下订阅必然先于派发注册（同事件内 `setPanelOpen(true)` → flush → `created` 订阅 → nextTick 交付），无丢失路径。若未来出现「点击与订阅分处不同 tick」的装配，须回到请求边界补交付语义，防止静默失效。
- **O2 · `ArtistPanel.vue` 19959 B**，距 20000 上限仅 41 B。本轮为承载订阅/退订净增代码，靠删 r12 的重开分支腾字；后续任何行为加行必须按功能边界拆分（如订阅接线独立小模块），不得再压注释。
- **O3 · `restoreSearch` 的 `focusId !== null` 守卫**（`ArtistPanel.vue:386`）是「已交付目标不重复检索」的判定点。它与 `:241` 的订阅交付构成一对（交付置目标、恢复跳过），语义单一；若后续增加第二个交付方，须复用同一守卫，不得另设判定。
- **O4 · 探针取径说明。** `ArtistPanel.vue` 依赖 props（`panel`/`refresh`），本席未做整组件真挂载，改以逐方法切片＋真实订阅生命周期驱动；与整改方 r5 二审的探针取径一致（二审 r5 §1 明示同样「驱动候选 Vue 方法」）。覆盖差异由 33 文件定向 144 条＋12 文件侧栏 41 条兜底。
- **O5 · 结转观察**：`closed_at` 一列两语义（r7 O3）、B09 无 `fill.json`、`526-batch-persist.test.js` 19912 B 贴线、`open-artist.js` 历史遗留的 `import Vue` 已随重开分支删除而消失（本轮 0 命中）。本轮未运行 e2e／构建／提交，工作树除本报告外零写入；探针与快照落 `D:\tmp\b09-r13\`，收口删除。

B09_BUILD_REVIEW: PASS 2 / FAIL 0