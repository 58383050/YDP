# B09 施工一审增量 r14

## §0 审核对象与指纹

审核对象＝工作树当前 B09 面（seq 522—526）；被审交付＝执行席整改 r12（`artifacts/B09/build/report-b09-remediation-r12.md`，`B09_REMEDIATION_R12: DONE 2 / PARTIAL 0`，只作线索，不作证据）。上一轮一审＝`artifacts/B09/review/B09-build-first-r13.md`（`PASS 2 / FAIL 0`）。本轮只判 N08／N09 及其副作用、归属机制单一性、回归与结构。

实测指纹（`Get-FileHash -Algorithm SHA256`，取前 16 位）：

| 字节 | SHA-256 前 16 | mtime | 文件 |
|---:|---|---|---|
| 19983 | `7A7BEBBDFABA0164` | 11-24 02:20:32 | `src/web/artist-panel/ArtistPanel.vue` |
| 1077 | `570F83B86171F815` | 11-24 02:20:09 | `src/web/misc-search/open-artist.js` |
| 752 | `2525639AE44CE3A8` | 11-24 01:50:36 | `src/web/misc-search/artist-focus.js`（本轮未改） |
| 4152 | `3E7CA3E77287ED2A` | 11-24 02:18:59 | `tests/unit/web/525-artist-search-ownership.test.js`（新增） |
| 6748 | `B99D2C90F41C7C4F` | 11-24 02:21:05 | `tests/unit/web/525-artist-focus.test.js` |
| 4012 | `199DC9BF73727799` | 11-24 02:21:07 | `tests/unit/web/525-artist-focus-lifecycle.test.js` |

改动面核对（`Get-ChildItem src,tests -Recurse -File` 过滤 `LastWriteTime -gt 11-24 01:00`）：当前仍有 01:00 后 mtime 的共 10 件——r12 首发 7 件、r13 改 2 件（`artist-focus.js` 与 `525-misc-search-view-artist.test.js`）、本轮 r14 改 5 件（`ArtistPanel.vue`、`open-artist.js`、`525-artist-search-ownership.test.js`、`525-artist-focus.test.js`、`525-artist-focus-lifecycle.test.js`）；其中 r12 的 4 件随后被 r13／r14 再改，故 01:1x 的 mtime 只剩 3 件。`src/server/misc-search/**` 最后改动 11-23 23:45（上一轮），`src/shared/**` 11-22，`src/server/wiring/misc-search.js` 11-23 23:45；本轮未触碰服务端或共享目录。`src/web/artist-panel/` 仅 `ArtistPanel.vue` 有 11-24 的 mtime，其余文件 ≤11-16 20:24:09。

## §1 逐条实测

### 1.1 N08 · 新旧点击的查询响应互不覆盖（闭合）

判据反例（二审 r6）：连发 #1、#2，控制 #2 先成功、再令 #1 失败，当前应为 #2 的成功结果且不出现旧错误 `hits:[], error:"检索失败，请重试"`。

自跑命令：`node D:\tmp\b09-r14\probe-ownership.mjs`（真实 Vue 2.7.16 调度＋真实 `openArtistTarget`／`artist-focus` 订阅＋真实 `ArtistPanel.vue` 方法切片；两段式 fetch 由探针控制先后）。

原始输出（节选）：

```text
n08.urls ["/api/artist-panel?q=Y%3A111","/api/artist-panel?q=Y%3A777"]
n08.beforeResponse {"appliedTerm":"Y:777","focusId":2,"hits":null,"error":"","note":"","busy":true,"seq":2,"focused":[]}
n08.afterNewerSuccess {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":2,"focused":[2]}
n08.afterOlderFailure {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":2,"focused":[2]}
n08.reverse.afterNewer {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":2,"focused":[2]}
n08.reverse.afterOlderSuccess {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":2,"focused":[2]}
```

原反例不复现；反向（旧成功晚到）也不覆盖新目标。代码落点：`ArtistPanel.vue:311` 分配序号，`:329/:334` 响应入口比对、`:339` 错误入口比对。

变异反证（I2／I3）：`node D:\tmp\b09-r14\probe-mutation.mjs` 把 `:329/:334/:339` 三处比对与 `:344` 忙状态比对从源码切片中删去后重跑同一序列：

```text
mut.urls ["/api/artist-panel?q=Y%3A111","/api/artist-panel?q=Y%3A777"]
mut.afterNewerSuccess {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","busy":false,"seq":2,"focused":[2]}
mut.afterOlderFailure {"appliedTerm":"Y:777","focusId":2,"hits":[],"error":"检索失败，请重试","busy":false,"seq":2,"focused":[2]}
mut.guardsRemoved true
```

去掉守卫即重现 N08 原反例，证明这四行就是红绿分界。**N08 闭合。**

### 1.2 N09 · 已开侧栏切到未登记画师（闭合）

判据反例（二审 r6）：注册 #1 的 `Y:111` 请求失败 → 点击未登记 `Y:999`，当前检索必须切到 `Y:999`；按「重试」必须请求当前目标而非 `q=Y:111`。

原始输出：

```text
n09.afterRegisteredClick {"appliedTerm":"Y:111","focusId":1,"hits":[],"error":"检索失败，请重试","note":"","busy":false,"seq":1,"focused":[],"urls":["/api/artist-panel?q=Y%3A111"]}
n09.afterUnregisteredClick {"appliedTerm":"Y:999","focusId":null,"hits":[],"error":"检索失败，请重试","note":"","busy":false,"seq":2,"focused":[],"uiTerm":"Y:999","urls":["/api/artist-panel?q=Y%3A999"]}
n09.afterRetry {"urls":["/api/artist-panel?q=Y%3A999"]}
```

`appliedTerm` 与真实请求 URL 都切到 `Y:999`，`focusId` 由点击意图清为 `null`（未登记无画师 ID，不伪造）；重试只打当前词。代码落点：`open-artist.js:13-16` 把已登记／未登记合并为同一交付分支（`artistId` 已登记为 ID，未登记为 `null`，`term` 恒为当前词），无第二发布点。**N09 闭合。**

### 1.3 归属机制单一性（机制单一，覆盖不全）

`rg -n "searchSeq" src tests`：

```text
src\web\artist-panel\ArtistPanel.vue:124:      searchSeq: 0,
src\web\artist-panel\ArtistPanel.vue:311:      const seq = ++this.searchSeq;
src\web\artist-panel\ArtistPanel.vue:329:          if (seq !== this.searchSeq) return null;
src\web\artist-panel\ArtistPanel.vue:334:          if (seq !== this.searchSeq) return;
src\web\artist-panel\ArtistPanel.vue:339:          if (seq !== this.searchSeq) return;
src\web\artist-panel\ArtistPanel.vue:344:          if (seq === this.searchSeq) this.busy = false;
```

- 生产只有一处：`applySearch():311`，全部检索入口（点击事件 `:240`、恢复 `:391`、重试 `:394`）都经它；无第二套比较逻辑、无第二令牌。
- 消费点都在同一条 promise 链内（响应、错误、忙状态），过期响应被丢弃而非部分写入（`return null` / `return`）。
- 缺口：`clearSearch():378-387` 是唯一不经 `applySearch` 的检索状态出口，它既不递增 `searchSeq`，也不清 `busy`。见 §2 N10。

**判定：机制本身单一，但取消路径未纳入归属**（细则按 §2 计 FAIL）。

### 1.4 新增副作用实测

连点三次（1→2→3，2 先回、3 后回、1 最后回），原始输出：

```text
three.urls ["/api/artist-panel?q=Y%3A111","/api/artist-panel?q=Y%3A777","/api/artist-panel?q=Y%3A333"]
three.afterSecond {"appliedTerm":"Y:333","focusId":3,"hits":null,"error":"","note":"","busy":true,"seq":3,"focused":[]}
three.afterThird {"appliedTerm":"Y:333","focusId":3,"hits":[3],"error":"","note":"","busy":false,"seq":3,"focused":[3]}
three.afterFirstFailure {"appliedTerm":"Y:333","focusId":3,"hits":[3],"error":"","note":"","busy":false,"seq":3,"focused":[3]}
```

终态为 3 的结果、无错误残留；过期失败未提前解除 busy：

```text
busy.afterStaleFailure {"appliedTerm":"Y:777","focusId":2,"hits":null,"error":"","note":"","busy":true,"seq":2,"focused":[]}
busy.afterCurrentSuccess {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":2,"focused":[2]}
```

取消（清空检索）组合：**失败**，见 §2 N10。

### 1.5 回归实测

| 项 | 命令 | 实数 | 退出码 |
|---|---|---|---|
| B03 侧栏回归（13 文件） | `node --test --test-timeout=60000 @files`（store／panel-stream／panel-selection／artist-panel-model／675-artist-scope／525 定位·生命周期·归属／525 查看／526 四件） | `tests 43 / pass 43 / fail 0 / skipped 0`（0.86 s） | 0 |
| B09 定向（34 文件） | `rg --files tests` 过滤 `misc-search`／`52[2-6]-` 后 `node --test` | `tests 146 / pass 146 / fail 0 / skipped 0`（2.11 s） | 0 |
| 全量（unit＋integration glob） | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1426 / pass 1425 / fail 0 / skipped 1`（34.4 s） | 0 |

全量无 `similarity`／`waterfall` 面失败，无需按 B05 登记。较 r13 基线（1424/1423/0/1）＋2 条，与新增 `525-artist-search-ownership.test.js` 两条一致。整改报告记「全量 1540」是裸 `node --test`（含 `artifacts/B03/snapshots` 等快照副本）口径；本单以 `tests/unit`＋`tests/integration` 口径为准。
## §2 新增缺陷

### N10 · 新缺陷 · 取消（清空检索）不宣告归属：旧请求写回已清空的面，忙态滞留在在途请求上

判据面向（派单 §2 第 4 项）：「切画师过程中取消／失败组合是否留下不可恢复的忙态」。实测两条可复现反例，均来自真实 `ArtistPanel.vue` 方法切片＋真实 Vue tick：

反例 A（清空后旧失败落到空检索上）——`node D:\tmp\b09-r14\probe-ownership.mjs` 第 6 段：

```text
clear.before {"appliedTerm":"Y:999","focusId":null,"hits":null,"error":"","note":"","busy":true,"seq":1,"focused":[]}
clear.afterClear {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":true,"seq":1,"focused":[]}
clear.afterLateFailure {"appliedTerm":"","focusId":null,"hits":[],"error":"检索失败，请重试","note":"","busy":false,"seq":1,"focused":[]}
```

反例 B（清空后旧成功把结果重新填回）——`node D:\tmp\b09-r14\probe-clear-late.mjs`：

```text
late.before {"appliedTerm":"Y:999","hits":null,"busy":true,"error":"","seq":1}
late.afterClear {"appliedTerm":"","hits":null,"busy":true,"error":"","seq":1}
late.afterLateSuccess {"appliedTerm":"","hits":[9],"busy":false,"error":"","seq":1}
```

根因（`文件:行`）：

- `ArtistPanel.vue:378-387` `clearSearch()` 只清词／命中／错误／备注／`focusId`／`identify`，**不递增 `searchSeq`、不清 `busy`**。
- 因此 `applySearch` 里四处守卫 `:329/:334/:339/:344` 对旧请求仍判为「当前请求」，响应、错误、忙状态照常写回；清空后的检索面（`appliedTerm:''`、`hits:null`）被旧请求重新填充或改写成错误态。
- `applySearch` 的 `fetch`（`:327-345`）无超时／取消；若请求一直不返回，`busy` 保持 `true` 直到该请求结束——`clearSearch` 无法把它拉回，即派单所指的「不可恢复的忙态」。
- `clearSearch` 与 `applySearch('')` 的空词分支（`:316-321`）是同一「清空检索」事实的两处实现：后者会 `++searchSeq`、`busy=false`，前者不会。二者语义分叉。

对照：清空后再发起新检索时旧响应不会写回（`clear2.afterBoth` 为 `seq:2, hits:[3]`），因为新检索自身递增了序号——证明缺陷只落在「只清空、不新搜」这条取消路径，而不是归属机制普遍失效。

整改报告的「全部检索出口经 `applySearch` 消费同一令牌（点击 `:240`、恢复 `:388`、重试 `:393`）」未包含 `clearSearch`，属覆盖缺口而非有意豁免；`clearSearch` 是搜索框 `@clear` 的真实用户入口（`:55`）。

**判定：未闭合。** 修法根因是让取消也宣告归属（例如清空走同一个 `applySearch('')` 语义或显式递增序号并复位忙态），而不是再加一处旁路。

## §3 gate、结构与观察

### 3.1 gate（本域）

| 项 | 命令 | 末行／实数 | 退出码 |
|---|---|---|---|
| B09 定向（34 文件） | `node --test --test-timeout=60000 @files` | `tests 146 / pass 146 / fail 0 / skipped 0`（2.11 s） | 0 |
| 全量 unit＋integration | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1426 / pass 1425 / fail 0 / skipped 1`（34.4 s） | 0 |
| B03 侧栏回归（13 文件） | 同定向形态 | `tests 43 / pass 43 / fail 0 / skipped 0` | 0 |
| 单文件体积（11 扩展名，`src`＋`tests`） | node 递归扫描 `>20000` | `SCANNED=711 CODE_COUNT=0`；`MAX=19992 tests/e2e/waterfall/waterfall.spec.js` | — |
| `verify-batch-plan` | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule` | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-batch-table B09` | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json`／`统计：（待填） 5`／`PASS BATCH-TABLE B09` | 0 |
| `verify-readers` | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1284` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r14/contract.json --seqs 522-526` | `SNAPSHOT modules=278 seq=70/5 missing=0 state=1` | 0 |

gate 全绿，但 N10 是功能缺陷，不因 gate 绿而豁免。

### 3.2 结构四条（全量重判）

1. **依赖接口不依赖实现**：`src/server/misc-search/**` 零 import `src/web/**`；`open-artist.js:3-4` 只 import `shell/store.js` 与 `artist-focus.js` 的导出；`ArtistPanel.vue` 只经 `onArtistFocus` 签名消费，未读写 `artist-focus.js` 内部字段。唯一跨目录边 `ArtistPanel.vue:98 → ../misc-search/artist-focus.js` 记观察 O4。
2. **单一职责（共灭问答）**：
   - 移走「B09 点击到侧栏的定位交付」→ `artist-focus.js` 的订阅表、`onArtistFocus`／`requestArtistFocus`、`open-artist.js:16` 发布、`ArtistPanel.vue:240` 订阅与 `:388-391` 的重复检索跳过一起失效；不牵动检索结果渲染与侧栏列表。
   - 移走「检索请求归属（`searchSeq`＋四处守卫）」→ N08 的旧响应覆盖问题复现（变异已证），`525-artist-search-ownership` 两例失效；`clearSearch` 不在其内，正是 N10 的结构根因。
   - 移走「未登记点击切换当前检索」→ `open-artist.js:13-16` 的合并分支与 `appliedTerm/focusId` 更新一起失效；已登记路径同分支，无第二份。
3. **组合优先于继承**：`rg -n "\bextends\b" src/web/artist-panel src/web/misc-search src/server/misc-search src/server/wiring/misc-search.js` 零命中；复用走函数／事件／Vue 生命周期。
4. **状态纪律**：`rg -n "@state-holder"` 唯一命中 `src/web/misc-search/artist-focus.js:4`，与快照 `state=1` 一致；读写方仅 `ArtistPanel.vue:240,260`（add/delete）与 `requestArtistFocus`（遍历），可枚举。`searchSeq`／`hits`／`busy`／`focusId` 是组件实例字段，非模块级状态。
5. **单文件 ≤20000 B**：`CODE_COUNT=0`；`ArtistPanel.vue` 19983 B（距线 17 B），见观察 O1。

### 3.3 五条最高要求逐条表态

1. **功能完整：FAIL。** N08／N09 有可运行证据且已闭合（§1.1／§1.2）；但同一 seq 525 的检索态在「清空＝取消」路径上仍被旧请求改写（N10 两条反例），用户可见功能不完整。
2. **模块化：PASS。** 四子条如上；领域仍可脱离 UI 测试（`526-*`／`525-*` 用例直接驱动域模块）。跨目录 import 记观察，不构成深引用。
3. **禁止补丁套补丁：PASS。** 归属令牌只有 `applySearch:311` 一处产生，无第二套比较、无兼容层；N10 的问题是「一条出口没被纳入」，不是第二份权威实现（但见第 5 条的重复清空分支）。
4. **禁止给不存在的东西加判定：PASS。** 序号守卫全部可达（变异与三连点实测）；未新增无调用方公开面；`artistId:null` 分支有真实未登记入口；无「以后可能」回退。
5. **必须留下良好的修改空间：FAIL。** 「清空检索」事实有两处实现（`applySearch:316-321` 与 `clearSearch:378-386`）且语义分叉；改「取消即作废在途请求」须同时改两处，属同一事实重复表示。归并为一处后 N10 与第 5 条可同时闭合。

### 3.4 观察（非阻断）

- **O1 体积贴线**：`ArtistPanel.vue` 19983 B，距 20000 仅 17 B；本轮已通过删注释腾字节。后续任何加行都会触发钩子，必须按功能边界拆分，不得再压注释。
- **O2 第二类在途请求未纳入令牌**：`identifyByUrl()`（`:286-307`）自设 `busy` 并在完成时无条件 `busy=false`；URL 识别响应可能提前解除新检索的忙态，或与检索结果互写。不在 N08／N09 声明面内，按同模式挂观察，建议后续单独立项。
- **O3 卸载出口同样不宣告归属**：`beforeDestroy`（`:253-262`）不递增序号；`unmount.afterLateSuccess` 显示晚到成功仍写入已销毁实例（`hits:[1]`）。真实 Vue 下销毁实例不再渲染，用户可见影响为零，但与 N10 同属「取消出口」模式。
- **O4 跨目录依赖**：`ArtistPanel.vue:98` 从 `misc-search/artist-focus.js` 导入，B03 侧栏→B09 模块。只消费导出签名、无环（`artist-focus.js` 仅 import vue），按纪律瑕疵挂账。
- **O5 全量件数口径**：整改报告「全量 1540」为裸 `node --test`（含 `artifacts/B03/snapshots` 快照副本）；本单 `tests/unit`＋`tests/integration` 口径为 1426，新增 2 条与 `525-artist-search-ownership.test.js` 一致。
- **O6 B09 批次表仍 `SKIP T6 无 fill.json`**，`统计：（待填） 5`；按收口判据第一段不阻断。
- **O7 操作披露**：探针与快照仅在 `D:/tmp/b09-r14/`；工作树本轮只写本报告。未跑构建、e2e、`npm test`、`git status/diff` 全树。

B09_BUILD_REVIEW: PASS 4 / FAIL 1