# B09 施工一审增量 r10

审核对象＝工作树当前 B09 面；只判二审增量 r2 判出的四项未闭合（F02／F04／F06／F08）的整改，另判回归、改动面、
五项最高要求与体积。探针全部在 `D:/tmp/b09-r10/`，工作树除本报告外零写入。

## §0 对象与指纹

改动面实测字节与 r8 报告清单逐项一致（SHA-256 前 16 位实测）：

| 文件 | 字节 | SHA-256 前 16 | mtime |
|---|---:|---|---|
| `src/server/misc-search/repository.js` | 11006 | `2CD8B4E5C05C2189` | 11-23 22:58 |
| `src/server/misc-search/restore-plan.js` | 1367 | `AA876DC60D7E31B5` | 11-23 22:55 |
| `src/server/misc-search/routes.js` | 1927 | `EF51A64FF7BA015F` | 11-23 22:55 |
| `src/server/wiring/misc-search.js` | 5257 | `130CB425C8050682` | 11-23 22:55 |
| `src/web/misc-search/result-model.js` | 5470 | `9DB08F77901A8347` | 11-23 22:53 |
| `src/web/misc-search/MiscImageDetail.vue` | 4541 | `00366268AA996F56` | 11-23 22:53 |
| `src/web/misc-search/MiscSearchPage.vue` | 10744 | `AFE92E27FDDD25B4` | 11-23 22:55 |
| `src/web/misc-search/misc-search-api.js` | 2066 | `F9499712429CCBC2` | 11-23 22:55 |
| `src/web/artist-panel/ArtistPanel.vue` | 19926 | `AF51E6965BD5D265` | 11-23 22:57 |

用例侧本轮新增／改动 6 件，均在 B09 路径内：`524-misc-search-conflict-authority`、`524-misc-search-result-model`、
`525-artist-focus`、`526-restore-mode`、`526-restore-plan`、`526-repository-surface`。

未改核心件（字节＋mtime 未变）：`advance.js` 3440、`advance-plan.js` 1554、`search-image.js`、`view.js` 2687、
`group-results.js`、`enumerate.js`、`026` 之前的迁移 `020_misc_search.sql`。**共享来源两件未动**：
`src/shared/misc-search-sources.js` 796 B（11-22 16:09）、`.json` 163 B（11-22 16:09）。

改动时窗落在 22:53—22:58；同一时段（22:40 之后）唯一的非 B09 文件是
`src/server/db/migrations/021_download_task.sql`（22:44，B06 在跑）。

## §1 四项逐条实测

### 1.1 F02 · 冲突事实单一权威

原反例：`{"server":"verified","verdict":"verified","web":true,"candidates":[["A",true],["B",true]]}`（前端按候选作者
ID 重算冲突，与服务端核实级判定冲突），且详情同屏「未指认任何一位」、`target.candidates` 无人读。

代码面：

- `result-model.js:21-45` `candidatesOf` 只读 `attempt.verdict === 'conflict'`，不再按作者集合重算；
  `rg -n "hasConflict|distinct|new Set\(" src/web/misc-search/result-model.js` → **零命中**。
- `MiscImageDetail.vue:33` 冲突提示 `v-if="image.status === 'conflict'"`；`rg -n conflict MiscImageDetail.vue`
  只余该 v-if 与样式类，无二次判级。
- `MiscSearchPage.vue:237-243` 读取 `group.action.target.candidates` 写 `disputeNote`（`:36` 渲染）；
  `view-artist.js:27-31` 的 `disputed` 落点把 `viewArtist.candidates` 原样交出。

实跑（`node D:/tmp/b09-r10/probe.mjs` 与 `probe2.mjs`）：

```text
f02.verifiedWithRepost.candidates [["A",false],["B",false]]     ← 服务端判 verified，前端不再重算
f02.conflictBoth.candidates       [["A",true],["B",true]]
f02.disputed.target               {"kind":"evidence","candidates":[7,9]}
f02.page.onViewArtist.disputeNote "绑定冲突：候选画师 #7、#9，已展开本组证据供人工判断"
f02.page.onViewArtist.openKeys    ["yande|9"]
f02.server.counts                 {"verified":2,...}            ← 真实域：original A + repost B
f02.server.candidateConflict      [["A",false],["B",false]]     ← 逐图候选与分组同结论
conflict.status                   "conflict"
conflict.statusLabel              "候选冲突"
conflict.candidates               [["A",true],["B",true]]       ← 真冲突时逐条可见
conflict.verifyLabel              "进入既有核实"
```

**判定：闭合。** 判级只有服务端一处；详情文案与判级同源（同一 `status`）；绑定冲突候选有可见消费。

### 1.2 F04 · 未决恢复与继续

原反例：`{"batch":1,"canRestore":true,"verified":1,"pending":1,"groups":1}`（跨会话回读重放已核实分组）与
`{"status":"closed","canContinue":true,"canRestore":false,"picked":1,"target":2}`（文件已回来的 closed 批次被排除）。

代码面（恢复读模式逐跳）：

```text
MiscSearchPage.vue:157-163  restore() → refresh(batch.batchId, { restore: true })
MiscSearchPage.vue:203-205  refresh(...) → readBatch(batchId, options)
misc-search-api.js:36-39    readBatch → '/api/misc-search/batches/:id?restore=1'
routes.js:26-31             query.get('restore') === '1' → miscSearch.read({ batchId, restore })
src/server/http.js:117      route.handler({ params, query: url.searchParams, ... })   ← 真实 query 对象
wiring/misc-search.js:66-80 restore=true → repository.restorableBatch(id)
repository.js:147-152       restorableBatch = listImages().filter(needsRestore(row, 当前指纹))
restore-plan.js:13-21       failed(file_missing) 仅在 currentSha256 !== null 时纳入恢复
```

实跑（真实 SQLite，`close()` 后换 `new DatabaseSync` 与新域对象）：

```text
f04.mixed.advance  {"processed":1,"counts":{"pending":1,"verified":1,...}}
f04.mixed.full     {"status":"open","counts":{"pending":1,"verified":1,...},"groups":1}   ← 普通读面完整
f04.mixed.restore  {"counts":{"pending":1,"verified":0,...},"groups":0,"pending":["b.png"]} ← 恢复读面不重放
f04.mixed.listed   {"canRestore":true,"canContinue":true}
f04.returned.missingAdvance {"processed":0,"counts":{"failed":1,...}}
f04.returned.close {"removed":0,"remaining":1,"batchKept":true}  closedList.canRestore=false ← 文件仍缺：不恢复
f04.returned.listed {"status":"closed","canContinue":true,"canRestore":true}   ← 文件回来：恢复入口在
f04.returned.picked 1
f04.returned.restoreRead {"counts":{"failed":1,...},"failed":["a.png"]}        ← 打开不再为空
f04.returned.advance {"processed":1,"counts":{"verified":1,...}}               ← closed 批次可继续
f04.gone.listed {"status":"closed","canContinue":false,"canRestore":false}
f04.gone.picked null
```

**判定：闭合。** 混合 open 批次的重放问题消失（恢复读面 `verified:0, groups:0`）；文件回来的 closed 批次既可恢复
又可推进；文件仍缺的批次不恢复（与「原文未列举文件不存在」一致）。

### 1.3 F06 · 稳定身份定位

原反例：`{"target":1,"term":"Y:777","uidHits":[1],"nameHits":[2],"merged":[2,1],"focus":[],"feedback":""}`
（按合并集合首项定位到名称命中、真正目标是另一个，且零反馈）。

代码面：

- `panel-model.js:21-33` `uidMatchIds` 支持 `平台:UID` 前缀（`Y:777` 只命中 Y 平台账号；裸 `777` 跨平台命中）。
- `ArtistPanel.vue:309-339` `applySearch` 先算 `uidHits` 再取服务端名称命中；`:342-366` `focusSingleHit` 以
  `uidHits` 优先，名称命中只作补充，零／多命中与不可见都写 `searchError`；`:496-498` `scrollToArtist` 返回可见性。
- `view-artist.js:12-16,25,36-42` 落点 `registered` 交 `Y:501` 形态的 `term` 与稳定 `artistId`；`unregistered` 有平台 UID
  时交 `Y:777`，无平台身份才退回画师名。

实跑（直接驱动 SFC 的 `applySearch`／`focusSingleHit` 源码切片，非复制实现）：

```text
f06.uidMatchIds.Y777  [1]        f06.uidMatchIds.bare777 [1,2]      ← 平台限定确有其效
f06.uidFirst.focused  [1]        f06.uidFirst.feedback "已按稳定 ID 定位 1 位；名称另命中 1 位"
f06.zero.focused      []         f06.zero.feedback "没有命中任何画师"
f06.invisible.feedback "已找到画师 #1，但当前结果中不可见"
f06.multiName.focused []         f06.multiName.feedback "命中 2 位，无法唯一定位"
f06.viewArtist.registered   {"kind":"artist-panel","artistId":1,"term":"Y:501"}
f06.viewArtist.unregistered {"kind":"artist-search","term":"Y:777"}
f06.viewArtist.noPlatform   {"kind":"artist-search","term":"N"}
```

**判定：闭合。** 定位只认点击携带的稳定身份；零／多命中、目标不可见都有如实反馈；`Y:777` 未被降为裸 UID。

### 1.4 F08 · 公开面收紧

代码面：`repository.js:44-70` 把 `transaction`／`batchRow`／`decisionRows`／`requireWritable` 收成模块内
`const`；对外只保留真实外部消费的 `requireOpenBatch`（`:156`，wiring 关闭入口）等。

复核命令与实跑：

```text
$ rg -n "\b(transaction|batchRow|decisionRows|requireWritable)\b" src tests
  src/server/misc-search/repository.js:45,46,51,61,66,75,100,121,133,148,173,185,196,209  ← 全是本模块局部名
  tests/unit/misc-search/526-repository-surface.test.js:9                                   ← 用例自身
  （其余命中均为 crawl／identity／library／dpy 等其它域的同名成员，非 B09）

$ node --test ... 526-repository-surface.test.js（含在 133 条内）→ pass
f08.internalOnSurface  []
f08.publicFns ["createBatch","getBatch","listBatches","openBatchForContinue","progressOf","restorableBatch",
               "requireOpenBatch","listImages","findImage","countByStatus","resetForNewContent",
               "saveVerified","saveUndecided","closeBatch"]
verify-readers: PASS ZERO-READER keys=1266
```

删除未破坏用例（定向 133 条全绿，见 §2.2）。**判定：闭合。**

## §2 新增缺陷与五项最高要求表态

### 2.1 新增缺陷

无阻断缺陷。本轮未见四项整改互相破坏：`526-query-authority`（r9 的 N5 单一权威）仍在 133 条内全绿，冲突、
恢复、定位、公开面各自只有一处实现。

一条**候选信号**（非阻断）登记在 §3 O1：`restore-plan.js:19` 的 `batchNeedsRestore` 在本轮之后已无生产调用方。

### 2.2 五项最高要求逐条表态

1. **功能完整 · PASS**：522—526 均有可运行证据。本轮四项：F02（§1.1 两探针）、F04（§1.2 真实 SQLite 跨对象）、
   F06（§1.3 驱动真实 SFC 方法）、F08（§1.4 rg＋表面枚举）。定向 29 文件 **133/133/0**，全量 **1377/1376/0/1**（exit 0）。
2. **模块化 · PASS**：
   - *依赖接口*：`repository.js` 只 import `../db.js`／`../errors.js`／`./advance-plan.js`／`./restore-plan.js`；
     `restorableBatch` 由 wiring 调用，仓库不 import fs（指纹由组合根注入 `wiring:26-29`）；`rg "from '.*web/"`
     `src/server/misc-search` 零命中。
   - *单一职责（共灭）*：移走「恢复侧判定」`restore-plan.js`，`repository.progressOf` 的 `canRestore` 与
     `restorableBatch` 的过滤、以及「继续可处理的 closed 批次」整条恢复链一起失效，而 `planQuery` 侧不受影响；
     移走「结果页模型」`result-model.js`，四区、候选摊平、冲突标记、`zoneTotals` 一起失效。两个问题互不越界。
   - *组合优先*：本轮无新 `extends`；`rg -n "\bextends\b" src/server/misc-search src/web/misc-search` 零命中。
     复用走注入／props／事件（`wiring` 注入 `currentSha256Of`、Vue props）。
   - *状态纪律*：`@state-holder` 零命中；归属快照 `stateHolders: []`；`restore-plan` 的 `RESTORED`、
     `advance-plan` 的 `AWAITING_QUERY` 都是只读常量集合。
   - *20 KB*：`CODE_COUNT=0`；但 `ArtistPanel.vue` 19926 B 距线仅 74 B（§3 O4）。
3. **禁止补丁套补丁 · PASS**：冲突＝服务端 `attempt.verdict` 一处；恢复＝`restore-plan.js:13` 一处；定位＝
   `focusSingleHit` 一处；「要不要再问」＝`advance-plan.js:18` 一处。未发现覆写、旁路或兼容层。
4. **不加不存在的判定 · PASS（带 §3 O1／O2 候选）**：本轮净删了 `hasConflict` 与仓库四个内部成员，未新增公开面；
   `restorableBatch` 有真实消费方（wiring 恢复读面）；无不可达分支。`batchNeedsRestore` 与 `imageRowOf` 属
   「仅用例消费」的候选信号，按 r4／r7 对 TEST_ONLY 的既有口径登记为非阻断。
5. **修改空间 · PASS**：改冲突规则只动 `verdict` 读法；改恢复范围只动 `needsRestore`；改定位只动
   `focusSingleHit`；三站目录仍只由 `src/shared/misc-search-sources.json` 表示一次（N01 因此消解，见 §3 O5）。

## §3 观察与 gate

### 3.1 观察（非阻断）

- **O1 · `batchNeedsRestore` 已无生产调用方（本轮新增的候选信号）**：r8 把 `repository.progressOf` 改成内联
  `needsRestore` 后，`restore-plan.js:19` 的这个导出只剩用例在用
  （`rg -n "batchNeedsRestore" src tests` → 仅 `restore-plan.js` 与 `526-restore-plan.test.js`）。
  `verify-readers` 未把它列入 TEST_ONLY，故属人工核对项。收口修法（3 行＋3 断言）：删该导出，用例改断言
  `needsRestore` 或页面 `canRestore`。
- **O2 · `imageRowOf` 同类候选（既有）**：`result-model.js` 的 `imageRowOf` 生产侧零 import（页面只用
  `resultZones`／`zoneTotals`），仅 `524-*` 用例消费。与 O1 同类，一并挂账。
- **O3 · 恢复模式缺一条端到端用例**：页面 `{restore:true}` → `?restore=1` → `wiring.read` 这条链目前只有行级断言
  与我的服务端探针，没有一条「HTTP 查询串 → 恢复读面」的整链用例。链路本身已按 `src/server/http.js:117` 实证可通。
- **O4 · 贴线文件**：`src/web/artist-panel/ArtistPanel.vue` 19926 B（距 20000 仅 74 B，本轮因其改动而接近上限）；
  全仓 `CODE_MAX=19992`（`tests/e2e/waterfall/waterfall.spec.js`，非 B09）。此后任何加行即破线。
- **O5 · N01 范围问题消解**：`src/shared/misc-search-sources.{js,json}` 仍是唯一数据源
  （`sources.js:5` 与 `result-model.js:15` 单向消费；`json` 内 order/label 各一次），两件 mtime 停在 11-22 16:09，
  本轮未改。按派单 §0 的确认，原 N01 不再成立。
- **O6 · 既有两类观察未收**：`closed_at` 一列兼「关闭时刻」与「单调世代」（`repository.js:102,113,124,217`）；
  `requireWritable` 虽已私有化，缺省参数 `sessionGeneration = null` 仍在（`repository.js:66`），生产路径恒显式传入。
  两者均非本轮引入。
- **O7 · `fill.json` 仍缺**：`verify-batch-table B09` → `SKIP T6 无 fill.json`、`统计：（待填） 5`，末行 PASS；
  随 M 收口按施工报告对照表回填。

### 3.2 gate

```text
定向（rg --files 展开，29 文件）
  node --test --test-timeout=60000 <files>     → tests 133 / pass 133 / fail 0 / skipped 0   exit=0
全量（glob 形态，不含 artifacts 快照副本）
  node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
                                               → tests 1377 / pass 1376 / fail 0 / skipped 1   exit=0（34.4s）
体积（11 扩展名，src＋tests）                    → CODE_COUNT=0；CODE_MAX=19992（非 B09 e2e）
四校验器口径（本轮只需表面相关项）              → PASS ZERO-READER keys=1266（exit 0）
归属快照                                       → SNAPSHOT modules=274 seq=48/5 missing=0 state=0
```

计数口径说明：r8 报告的 1488 是裸 `node --test`（含 `artifacts/**` 快照副本）；本表用 glob 限定
`tests/unit`＋`tests/integration`，故为 1377。两者差异全部来自未纳入的副本用例，非 B09 失败。

### 3.3 操作披露

- 探针：`D:/tmp/b09-r10/probe.mjs`、`probe2.mjs`；归属快照 `D:/tmp/b09-r10/contract.json`（未用默认输出）。
- 未跑 e2e／构建／`npm test`；未改 `src`／`tests`；未提交。

计数口径：本轮 4 个判定项（F02／F04／F06／F08）各一票，全闭合＝`PASS 4`；五项最高要求另在 §2.2 逐条表态，
全部 PASS（O1／O2 为候选信号，非阻断）。无 FAIL 项。

B09_BUILD_REVIEW: PASS 4 / FAIL 0
