# B09 施工一审增量 r12

## §0 对象与指纹

- 审核对象＝工作树当前 B09 面（seq 522—526，施工方整改 r10），判据＝二审增量 r4 判出的 **F04／F06／N04／N05** 四项（`artifacts/B09/review/B09-build-second-r4.md`，`PASS 2 / FAIL 4`）。
- 上一轮一审 r11（`PASS 4 / FAIL 0`）覆盖上一版整改；本轮不重判已闭合项，只判这四项及其回归。
- 整改记录 `artifacts/B09/build/report-b09-remediation-r10.md` 只作定位线索，不作证据。

| 字节 | SHA-256 前 16 | 文件（mtime 2026-11-24） |
|---:|---|---|
| 789 | `C709E7068469BCDB` | `src/web/misc-search/artist-focus.js`（新增 01:10:48） |
| 11512 | `930F71555316E6C0` | `src/web/misc-search/MiscSearchPage.vue`（01:11:59） |
| 19848 | `EE3963050E403317` | `src/web/artist-panel/ArtistPanel.vue`（01:12:36） |
| 1470 | `BEA6514D0D820113` | `src/web/misc-search/open-artist.js`（01:10:54） |
| 6650 | `32DD333BE61F2A0E` | `tests/unit/web/525-artist-focus.test.js`（01:11:17） |
| 4527 | `A1D1F9157A580ACA` | `tests/integration/misc-search/526-restore-takeover.test.js`（01:11:31） |
| 3902 | `2FF102737C727BDA` | `tests/integration/misc-search/526-restore-continue-scope.test.js`（01:11:37） |

- 未改（与 r11 同字节，抽核）：`repository.js` 11407 `5E618FDB…`、`advance.js` 3577 `858CAD30…`、`wiring/misc-search.js` 5362 `71EB8A3B…`、`routes.js` 2079 `55E0F4CD…`、`misc-search-api.js` 2371 `383E1D2D…`、`page-restore.js` 528 `E6AC855E…`、`result-model.js` 5470 `9DB08F77…`。
- 越界检查：`src/web/artist-panel/` 今日仅有 `ArtistPanel.vue` 一处 mtime（其余 ≤ 2026-11-16 20:24）；`src/web/misc-search/` 只有上表 3 件；`tests/` 只有上表 3 件。无 `src/server/**`、`src/shared/**` 改动。
- 探针与快照只落 `D:\tmp\b09-r12\`（`probe-f04.mjs`、`probe-focus-state.mjs`、`probe-mutant.mjs`、`contract.json`），工作树除本报告外零写入。

## §1 五项逐条实测

### 1.1 F04 · 同批接管保留恢复范围 —— 闭合

判据原文（二审 r4 表格 F04 行）：「恢复页的目录已预填，用户点『开始反查』也可接管原批次……`MiscSearchPage.vue:193–203` 无条件走普通回读，清掉范围。对另一个真实重开批次实测 `before:2,after:2,pending:["b.png"],scope:null,verified:["a.png"],calls:[]`，请求 `POST /batches → GET /batches/2`。旧已决行未经本会话查询即重现。」

链路（每步可点开）：
- `src/web/misc-search/MiscSearchPage.vue:203-205`：`created.reused && this.data !== null && created.batchId === this.data.batchId && this.restoreScope !== null` 时 `refresh(batchId, {restore:true, scope:this.restoreScope})`，否则才走完整回读。
- `MiscSearchPage.vue:216`：只有 `options.restore` 才把服务端交出的 `scope` 记入组件态，完整读面一律清 null。
- `MiscSearchPage.vue:224-226`：续跑时 `[...restoreScope, ...result.touchedImageIds]` 合并后仍按 `restore:true` 回读。
- `src/server/misc-search/repository.js:74-84`：同根 `status='open'` 批次在 `progressOf().canContinue` 为真时复用同 `id`（`reused:true`）。

命令：`node D:\tmp\b09-r12\probe-f04.mjs`。探针用真实 `migrate`＋`DatabaseSync`＋两个域对象跨对象重开，走真实路由表 `POST /api/misc-search/batches` / `GET /api/misc-search/batches/:id`，并直接切片 `MiscSearchPage.vue` 的 `startBatch()` 方法体驱动。

原始输出：
```
f04.before 1
f04.picked 1
f04.restored.pending ["b.png"]
f04.restored.scope [2]
f04.after 1
f04.calls [{"id":1,"options":{"restore":true,"scope":[2]}}]
f04.requests [{"method":"POST","path":"/api/misc-search/batches"},{"method":"GET","id":1,"options":{"restore":true,"scope":[2]}}]
f04.shown [["b.png"]]
f04.after.pending ["b.png"]
f04.after.verified []
f04.after.restoreScope [2]
f04.a.pngPresent false
f04.old.created {"batchId":1,"root":"D:\\tmp\\b09r12-f04-MOF6Mz","total":2,"reused":true}
f04.old.pending ["b.png"]
f04.old.verified ["a.png"]
f04.old.scope [2]
f04.continue.processed 1
f04.continue.touched [2]
f04.continue.shown ["b.png"]
f04.continue.a.pngPresent false
```

判定：**闭合**。`f04.requests` 证明 POST 后紧跟的是带 `restore=1&scope=2` 的 GET，不是普通回读；`f04.after.verified []`＋`a.pngPresent false` 证明上一会话已决的 `a.png` 未在未查询时重现。红态对照由 `f04.old.*` 同场给出：同一批次走 `options` 为空的旧完整回读时 `verified ["a.png"]` 重现，即二审反例可复现，现实现已消除。

### 1.2 F06 · 重试保持定位目标 —— 闭合

判据原文（二审 r4 表格 F06 行）：「首次读取失败后，当前真实『重试』路径 `:388–390` 调用 `applySearch(this.appliedTerm)`，默认覆盖 `focusId=null`，下一次收到 #2 名称命中即静默滚过去。实跑首次 `focusId:1,emptyState:"error"`；重试后 `focusId:null,focused:[2],note:"",error:""`。」

链路：
- `ArtistPanel.vue:308-312`：`applySearch(term, focusId = null)` 把本次目标写入 `this.focusId`；普通输入 `:282` 不带第二参，显式清空。
- `ArtistPanel.vue:388-390`：`retry()` 在 `searchError !== ''` 时调用 `applySearch(this.appliedTerm, this.focusId)`，把目标原样带回。
- `ArtistPanel.vue:346-349`：`focusSingleHit` 首分支只看 `focusId`，不可见即写 `searchNote` 并 `return`，不落名称命中分支。

命令：`node D:\tmp\b09-r12\probe-focus-state.mjs`（驱动真实 `ArtistPanel.vue` 方法切片，`scrollToArtist` 用可见集合桩）。

原始输出（相关两行）：
```
f06.first {"focusId":1,"searchError":"检索失败，请重试","searchNote":"","emptyState":"error","intentLeft":null}
f06.retry {"focusId":1,"focused":[],"searchNote":"点击的画师 #1 不在当前结果中","searchError":""}
```

判定：**闭合**。首读失败后 `focusId` 仍为 1，重试返回 #2 的载荷下 `focused` 为空、只写如实提示；二审反例的 `focusId:null,focused:[2]` 不再出现。同一命令的红态由内存变异副本 `probe-mutant.mjs`（只回退 `retry` 一行）复现：
```
red.retry.first {"focusId":1,"emptyState":"error"}
red.retry {"focusId":null,"focused":[2],"note":"","error":""}
```
即该行是红绿唯一分界，非测试自证。

### 1.3 N04 · 定位目标不由查看状态推断 —— 闭合

判据原文（二审 r4 §2）：「`ArtistPanel.vue:385` 仅凭检索词的冒号前缀，将共享 `ui.viewingArtistId` 解释为本次 B09 点击目标。该字段也由普通行内单独查看写……`focus.mjs` 对同一状态 `viewing:1,term:"Y:888",uidHits:[3]` 驱动两版组件：r3 `focused:[3]`；r4 `focusId:1,attempts:[1],focused:[],note:"点击的画师 #1 不在当前结果中"`。」

链路：
- `src/web/misc-search/artist-focus.js:5-16`：点击意图是独立一次性槽（`setArtistFocusIntent`／`takeArtistFocusIntent`，按检索词匹配后置 null）。
- `src/web/misc-search/open-artist.js:12-18`：只有 B09 点击落点写意图；`artist-search`（未入库/名称提示）显式 `setArtistFocusIntent(null)`，不伪造目标。
- `ArtistPanel.vue:382-386`：重开只消费 `takeArtistFocusIntent(this.ui.panelSearch)`，不再读 `viewingArtistId`。

命令：`node D:\tmp\b09-r12\probe-focus-state.mjs`，原始输出（相关行）：
```
n04.reopen {"focusId":null,"uidHits":[3],"focused":[3],"searchNote":"","searchError":""}
plain.viewOnly {"focusId":null,"focused":[3],"searchNote":""}
```
红态由 `probe-mutant.mjs` 内存回退 `restoreSearch` 一行复现：
```
red.reopen {"focusId":1,"uidHits":[3],"focused":[],"note":"点击的画师 #1 不在当前结果中"}
```

判定：**闭合**。普通 `Y:888` 检索重开按本次 UID 命中定位 #3，不再被长期查看对象 #1 挡住；普通行内查看（只写 `viewingArtistId`）不产生点击目标。`rg -n "viewingArtistId" src/web/artist-panel/ArtistPanel.vue` 仅余 `:515` 的异常筛选目标（`nextExceptionTarget`），与点击定位不是同一问题。
### 1.4 N05 · 不可达缺省分支清除 —— 闭合

判据原文（二审 r4 §2 N05）：「`advance.js:29,84` 在每个成功载荷里都返回数组 `touchedImageIds`，零处理时也是 `[]`；……`MiscSearchPage.vue:222` 再使用 `result.touchedImageIds ?? []`。此分支无法从成功生产者到达，且会静默吞掉契约变化。按最高要求 4 判阻断。」

实测：
```
$ rg -n "touchedImageIds \?\?" src/web/misc-search
（无输出；exit=1）
```
代码与用例：
- `src/server/misc-search/advance.js:29` `const touchedImageIds = [];`，`:84` `return { batchId, processed, counts, touchedImageIds }`（零处理也返回 `[]`）。
- `src/web/misc-search/MiscSearchPage.vue:225`：`const scope = [...new Set([...this.restoreScope, ...result.touchedImageIds])];`，无 `??` 回退。
- `tests/integration/misc-search/526-restore-continue-scope.test.js:94`：`assert.deepEqual(idle.touchedImageIds, [], '零处理的成功载荷仍交数组，页面无需缺省回退')`——把「生产者必给数组」变成可跑断言，而非注释。

判定：**闭合**。消费端缺省分支已删除，生产者契约由真实零处理载荷断言守住；不残留「以后可能缺字段」的回退。

### 1.5 状态纪律专项（`artist-focus.js` 的 `@state-holder`）

问题：这是真模块级可变状态，还是常量／闭包？登记是否过度？「消费一次即失效」是否引入隐式全局时序依赖？

代码：
```
src/web/misc-search/artist-focus.js:4  // @state-holder artistFocusIntent（写：openArtistTarget；读：ArtistPanel.restoreSearch→takeArtistFocusIntent）
src/web/misc-search/artist-focus.js:5  let intent = null;
```
文件零 import（17 行／789 B），只导出两个函数。

读写方可枚举（生产）：
- 写：`src/web/misc-search/open-artist.js:13`（`setArtistFocusIntent(null)`，未入库/名称提示入口清空）、`:16`（写入 `{artistId, term}`）。
- 读：`src/web/artist-panel/ArtistPanel.vue:385`（`takeArtistFocusIntent(this.ui.panelSearch)`，消费后置 null）；挂载链 `ArtistPanel.vue:242-251` → `restoreSearch()` → `:382-386`。
- 测试引用：`tests/unit/web/525-artist-focus.test.js:9,112,126-127`。

机检一致性：
```
$ rg -n "@state-holder" src
src\web\misc-search\artist-focus.js:4:// @state-holder artistFocusIntent（写：openArtistTarget；读：ArtistPanel.restoreSearch→takeArtistFocusIntent）

$ node tools/export-contract.mjs --out D:/tmp/b09-r12/contract.json --seqs 522-526
SNAPSHOT modules=278 seq=70/5 missing=0 state=1 out=../../../tmp/b09-r12/contract.json
$ node -e "const j=require('D:/tmp/b09-r12/contract.json');console.log(JSON.stringify(j.stateHolders))"
[{"path":"src/web/misc-search/artist-focus.js","line":4,"text":"artistFocusIntent（写：openArtistTarget；读：ArtistPanel.restoreSearch→takeArtistFocusIntent）"}]
```
现存豁免名单 `store.js`／`panel-stream.js` 无标记，不在快照条目内；`state=1` 即本轮唯一新增登记持有者，与代码一致。

时序语义实测（`probe-focus-state.mjs`）：
```
state.empty.take null
state.mismatch.take null
state.afterMismatch.take 1
state.afterConsume.take null
state.lastWins.takeA null
state.lastWins.takeB 2
state.clear.take null
single.afterClick.intent 1
single.afterClick.second null
single.afterClick.viewing 1
single.plainReopen {"focusId":null,"focused":[1],"searchNote":""}
```
判定：**登记成立，未过度**。它是模块级 `let`（非组件闭包、非常量），被两个组件跨文件共享，必须登记；标记行写者/读者与代码一致。语义为「写一次、按同一检索词取一次即置空」：词不匹配时保留（供同词检索消费），末次写入覆盖前次（`lastWins`），显式 `null` 可清空，普通重开不产生目标。未发现功能残留：失败重试只复读组件内 `focusId`（`:389`），重挂载由 `mounted → restoreSearch` 消费一次。

残余（非阻断，记观察 O2）：`term` 为空串时 `restoreSearch` 的 `panelSearch !== ''` 守卫使该意图永不被消费，会滞留到下次写入；它不会造成错误定位（空词不触发检索），但属可清理的滞留槽。

### 1.6 F06／N04 是否同一设计的一次解决

是，不是两处补丁。三条路径共用同一输入语义「`focusId`＝本次点击目标，非点击一律 null」：
- 普通检索：`ArtistPanel.vue:282` → `applySearch(term)`（第二参默认 null，显式清目标）；
- 重试：`:389` → `applySearch(this.appliedTerm, this.focusId)`（原样带回，不重新推断）；
- 重开：`:385` → `applySearch(this.ui.panelSearch, takeArtistFocusIntent(this.ui.panelSearch))`（唯一非空来源是 B09 点击意图）。

`rg -n "applySearch\("` 的全部 5 处（`:282,308,385,389,430`）只有 `:385` 产生非空 `focusId`；`:430`（退出异常筛选后重放草稿）与普通输入同义，均为 null。`rg -n "viewingArtistId" ArtistPanel.vue` 只剩 `:515` 的异常筛选目标，不再参与定位输入。故 F06（重试保持目标）与 N04（不推断查看状态）由同一「显式意图＋`focusId`」设计同时满足。

## §2 新增缺陷

**无新增阻断。** 逐项按 I1／I3 核对：

- **I1 改动完备性**：四处改动的写入、清除、消费、失效边界齐全——F04 覆盖「同批复用」「非该批/新建仍完整读面」（`526-restore-takeover.test.js:62,106`）；F06 覆盖「失败→重试」；N04 覆盖「普通检索／普通行内查看不产生目标」；N05 删除后无孤儿引用。`rg -n "touchedImageIds \?\?"` 与 `rg -n "@state-holder" src` 均与实现一致。
- **I3 消费端反证**：把 `retry` 与 `restoreSearch` 两行分别内存回退，二审两条反例逐字重现（`red.retry`／`red.reopen`，见 1.2／1.3）；F04 在 `probe-f04.mjs` 同场给出旧完整读面的 `verified ["a.png"]` 对照。说明这些行是真实分界，不是测试旁证。

结构面两项（均非阻断，记观察）：
- **O1 跨功能目录 import**：`ArtistPanel.vue:100` `import { takeArtistFocusIntent } from '../misc-search/artist-focus.js'` 是 `src/web` 下唯一一条非 `../shell/` 的跨功能目录 import（`rg -n --glob '*.vue' --glob '*.js' "\.\./[a-z-]+/" src/web` 除 shell 外仅此一行）。判为纪律观察而非阻断：消费的是导出函数签名（非内部字段／非子路径深引用），`artist-focus.js` 零 import 为叶子，依赖单向 `artist-panel → misc-search` 且无反向（`rg -n "artist-panel|ArtistPanel" src/web/misc-search` 为零），无环；若该契约继续扩散，建议上移 `shell/`。
- **O5 结转 `closed_at` 一列两语义**（r7 O3 未收）：`020_misc_search.sql:11` 的 `closed_at` 既被 `getBatch`／`listBatches` 当作「关闭时刻」对外（open 给 null），又被 `closeBatch`／`openBatchForContinue` 当作单调世代。本轮未改该列，行为无误（N1 依赖它），但仍是同一列两种语义，属要求 5 的遗留观察。
## §3 观察与另判

### 3.1 回归与 gate

**B09 定向**（`rg --files tests` 过滤 `misc-search` 或 `52[2-6]-` 后展开为文件实参；Node 24 不接受目录实参）：
```
files=32
node --test --test-timeout=60000 @files
ℹ tests 143 / pass 143 / fail 0 / cancelled 0 / skipped 0 / duration_ms 2190.5
exit=0
```

**B03 侧栏回归**（与二审 r4 §3 同口径 11 件：`store`、`panel-stream`、`panel-selection`、`artist-panel-model`、`675-artist-scope`、`525-artist-focus`、`525-misc-search-view-artist`、`526-close-reload`、`526-misc-search-continue`、`526-misc-search-page-restore`、`526-misc-search-restore-advance`）：
```
files=11
node --test --test-timeout=60000 @files
ℹ tests 40 / pass 40 / fail 0 / cancelled 0 / skipped 0 / duration_ms 1808.6
exit=0
```
整改报告自述 40/40，本席独立复跑一致。

**全量**：
```
node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1423 / suites 0 / pass 1422 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 36317.5
exit=0
```
无 `similarity`／`waterfall` 失败。口径说明：该 glob 只含 `tests/unit`＋`tests/integration`，不含裸 `node --test` 会扫到的 `artifacts/**` 快照副本（此前实测裸跑另扫到 `artifacts/**` 快照副本）；本单以 glob 口径为准。

**体积**（11 扩展名：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，扫 `src`＋`tests`，`>20000` 计数）：
```
CODE_COUNT=0 MAX=19992 tests\e2e\waterfall\waterfall.spec.js
```
B09 面最大 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B；`ArtistPanel.vue` 19848 B。

**四校验器末行／退出码**：
```
node tools/verify-batch-plan.mjs        → PASS V1–V7                                  exit=0
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）   exit=0
node tools/verify-batch-table.mjs B09   → SKIP T6 无 fill.json / 统计：（待填） 5 / PASS BATCH-TABLE B09   exit=0
node tools/verify-readers.mjs           → PASS ZERO-READER keys=1284                  exit=0
```

**归属快照**：`SNAPSHOT modules=278 seq=70/5 missing=0 state=1`（`--out D:/tmp/b09-r12/contract.json --seqs 522-526`）。

### 3.2 结构四条全量重判

1. **依赖接口不依赖实现 —— 通过。** `rg -n "web/" src/server/misc-search src/server/wiring/misc-search.js` 零命中（域不依赖 UI，可脱 UI 测试）；页面只经 `src/web/misc-search/misc-search-api.js` 发 HTTP；`misc-search` 不 import `artist-panel`。唯一非 shell 跨功能 import 见 O1，消费的是导出签名。
2. **单一职责（共灭问答）—— 通过。**
   - 移走「B09 点击意图的一次性传递」：`artist-focus.js` 的两个导出与槽、`open-artist.js:13,16` 的写入、`ArtistPanel.vue:385` 的消费、`focusId` 的唯一非空来源同时失效；`focusId` 只剩 null，F06／N04 的定位目标语义整体消失（共灭）。
   - 移走「恢复会话范围」：`MiscSearchPage.vue:203-205,216,224-226` 的范围分支、`repository.js:149-156` 的 `scope` 过滤、`526-restore-takeover`／`526-restore-continue-scope` 两条断言一起失效（共灭）。
   - 移走「杂图结果页」：批次发现／回读／推进／关闭／候选展示与 `App.vue:61` 的挂载整体失效（前轮已判，本轮未改结构）。
   - 移走「侧栏检索与定位」：提交检索、`focusId` 定位、`searchNote` 提示、`emptyState` 分类一起失效；本轮对 `ArtistPanel.vue` 的改动全部落在这个问题内，未触排序／选择／浮层／异常筛选算法。
3. **组合优先于继承 —— 通过。** `rg -n "extends" src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search src/web/artist-panel` 零命中。新增复用是函数注入（`takeArtistFocusIntent` 注入方法切片）与既有 store 事件/会话装配；`open-artist.js:3` 的 `import Vue` 仅为 `nextTick` 框架调用，非继承（O7）。
4. **状态纪律 —— 通过。** 唯一新增模块级可变状态 `artist-focus.js:5` 已按 `@state-holder` 登记，快照 `state=1` 与代码一致；读写方 2 生产文件＋1 测试文件可枚举；`focusId／searchNote／restoreScope` 均为组件实例字段，不构成模块级状态。

### 3.3 五项最高要求逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | 五 seq 定向 32 文件 143 条全绿；F04／F06／N04／N05 各有真实 SQLite 或组件切片的可运行证据与红态对照（1.1—1.4）。 |
| 2 模块化 | **PASS** | 四子条逐条成立（3.2）；域不 import UI；`CODE_COUNT=0`。跨功能 import 记 O1 观察，不构成内部字段／反向依赖。 |
| 3 禁止补丁套补丁 | **PASS** | 二审指出的第二入口（`viewingArtistId` 推断、无范围回读）已删除，非叠加旁路：点击目标只有 `artist-focus.js` 一处来源，恢复范围只有 `restorableBatch`＋`restoreScope` 一处权威。 |
| 4 禁止给不存在的东西加判定 | **PASS** | N05 的 `?? []` 已删；`currentSha256Of` 由组合根注入、无缺省答案；无不可达分支新增。 |
| 5 必须留下良好的修改空间 | **PASS（附风险观察）** | 四项改动局部（7 行新模块＋3 处页面分支＋1 行重试）；同一事实单一表示。遗留风险：O3 贴线、O5 `closed_at` 双语义，另行挂账。 |

### 3.4 观察项（均非阻断）

- **O1 · 跨功能目录 import。** `ArtistPanel.vue:100` 是 `src/web` 唯一非 shell 的 `../<feature>/` import。消费导出签名、无内部字段、无环、依赖单向；若该契约扩散应上移 `shell/`。
- **O2 · 空词意图滞留。** `artist-focus.js` 的意图以 `term` 匹配；`term === ''` 时 `restoreSearch` 的 `panelSearch !== ''` 守卫使意图不被消费，滞留到下次写入。不造成错误定位，但可清理。
- **O3 · `ArtistPanel.vue` 19848 B**，距 20000 仅 152 B；后续任何行为加行须按功能边界拆分，不得再以删注释换空间（AGENTS.md「编码前按功能预拆」）。
- **O4 · 体积贴线文件**：`tests/e2e/waterfall/waterfall.spec.js` 19992 B、`tests/integration/misc-search/526-batch-persist.test.js` 19912 B；本轮未改，后续加行即破线。
- **O5 · `closed_at` 双语义**（结转 r7 O3）：关闭时刻与单调世代同列，本轮未改；功能正确（N1 依赖世代），属要求 5 遗留。
- **O6 · B09 无 `fill.json`**：`verify-batch-table B09` 报 `SKIP T6 无 fill.json`、`统计：（待填） 5`，末行仍 PASS；勾选表终态按最高要求 1 第二段统一执行，不是本单阻断。
- **O7 · 关面板重开的并发语义未做并发用例**：`open-artist.js:25-31` 以 `setPanelOpen(false) → nextTick → true` 重挂载；两次快速点击按末次意图生效（`state.lastWins`），面板可能多一次装载，未见功能错误，建议后续补并发用例。
- **O8 · 操作披露**：本轮只在 `D:\tmp\b09-r12` 建探针与快照，未跑 e2e／构建／提交，工作树除本报告外零写入；探针与快照在收口时删除。

### 3.5 二审条件

四项全部闭合、无新增阻断、本域 gate 全绿，**具备二审增量条件**。已闭合的 F01／F02／F03／F05／F07／F08／F09／F10 未被本轮改动触及（改动面见 §0，且定向 143 条与全量 1423 条全绿）。

B09_BUILD_REVIEW: PASS 5 / FAIL 0