B05M5_BUILD_REVIEW_FIRST: FAIL 1

# B05 M5 施工一审增量 r15（二审 r9 七条整改后）

## §1 结论

七条中六条闭合：F-01、F-03、F-04、S-01、S-02、S-03。**F-02 未闭合**——原反例（单画师缺口）确已修好，
但修复所依赖的「连续已交付前缀」在真实编号下不成立：`completed_seq` 由服务端**全局**分配
（`src/server/similarity/repository.js:303` `SELECT MAX(completed_seq) … FROM similarity_round`，无 artist 条件），
而游标是**按画师**存储并按连续整数折叠（`src/web/waterfall/similarity-session.js:129-142`）。
多画师交替完成时，别的画师占用的完成序对该画师是永不补齐的空洞：游标永久冻结，重载／下一次事件会把
已交付的旧轮重新应用与重新通知。这是本轮新引入的功能缺陷，不是原 F-02 的残留。

候选：`src`＋`tests` 577 个文件，排序清单（`path<TAB>SHA-256<TAB>bytes<LF>`）SHA-256
`7ad0c481c6b60cd7ca5ffb05b704d32c75c05e1a9dcedb982ea548af1ffb5fe7`；相对二审 r9 候选
（571 文件，清单 SHA `0bcfcbf9ca01ecbb8a1cf6cbad86c257429362517fbe3f50a7d0dccba5376d72`，
本席用 `D:\tmp\b05m5-r9-stale-e8s667hm\project` 复算并复核到同一 SHA）新增 7、修改 32、删除 1。
仓外副本 `D:\tmp\b05m5-r15-20261121` 与产品仓逐字节一致（`COPY_DIFFS=0`，同一清单 SHA）。

## §2 七条逐条

### F-01 · 闭合（保位刷新抢先时完成停在第 2 页）

- 三态是「是否已应用」的唯一答案：`src/web/waterfall/refresh-channel.js:36`（被更新版本取代→`'superseded'`）、
  `:37`／`:48`（`'failed'`）、`:44`（`'applied'`，唯一在 `applyView` 返回真之后）。没有第二个「已应用」标记。
- 重取只在 `'superseded'` 发生、且只服务完成路径：`src/web/waterfall/completion-refresh.js:9-11`
  （`applied`→真；`superseded` 且 `stillOurs()`→重发；其余→假）。`runCompletionRefresh` 的唯一生产调用点是
  `src/web/waterfall/WaterfallPage.vue:308`。
- 退出条件只有两条：`WaterfallPage.vue:310` `!this._isDestroyed && this.wf.viewId === viewId`。
- 只在 `applied` 后回顶一次：`WaterfallPage.vue:312-313`。

独立复现（真 SQLite＋真 HTTP 路由＋真 `createRefreshChannel`＋组件方法原文，
`D:\tmp\b05m5-r15-probe-f01.mjs`；41 张卡，先取第 2 页；完成无锚请求先被服务端处理为 `v2/page=1` 并扣住响应，
随后保位刷新提交 `v3/page=2`，再放行 `v2`）：
```
completion-first-payload { version: 2, page: 1 }
after-keep { version: 3, page: 2, items: 1 }
result { applied: true, page: 1, version: 4, scrolls: 1,
         requests: [ 'no-anchor', 'anchor:41', 'no-anchor' ] }
```
把 `refresh-channel.js:36` 改回旧语义 `return 'applied'` 后，同一探针实得
`page: 2, version: 3, scrolls: 1, requests: [ 'no-anchor', 'anchor:41' ]`，
且 `tests/unit/web/688-completion-refresh-race.test.js` 由 6/6 绿变 2/6（4 红）。即用例真能钉住本缺陷。

### F-02 · 未闭合（阻断）

- **缺陷一句话**：游标按画师连续整数折叠，而完成序是全局分配的；跨画师空洞永不补齐，游标永久冻结，
  已交付轮在重载后每次都被重新应用与重新通知。
- **可复现步骤**（仓外副本，真 SQLite／真 HTTP 补取／真会话，`D:\tmp\b05m5-r15-probe-f02b.mjs`）：
  会话只观察画师 A，B 是库中另一位画师（其历史轮次占住全局完成序，B 无需仍在勾选）；
  按真实生产顺序让 A 完成（seq 1）、B 完成（seq 2）、A 再完成（seq 3）；
  以 `similarity_cursor_A='0'` 建会话，走真实 `/api/waterfall/similarity/rounds?afterCompletedSeq=` 补取；
  停会话后用同一持久游标新建会话（等价重载），再重复一次。
  该场景不要求 B 仍在勾选：B 的历史轮次留在 `similarity_round`，同样占住全局完成序；
  只要 A 的相邻两轮之间存在任何别画师的完成，A 的编号就出现永不补齐的空洞。
```
B-session1 { notified: [ [3,1], [5,3] ], cursor: '1', seqs: { a1: 1, b1: 2, a2: 3 } }
B-reload   { notified: [ [5,3] ],         cursor: '1' }
B-reload-again { notified: [ [5,3] ],     cursor: '1' }
```
  同一路径下新完成事件也不再只应用本轮（`D:\tmp\b05m5-r15-probe-f02c.mjs`；游标 '1'、A 已有 seq 1/3）：
```
{ appliedCalls: 2, notified: [ 4, 3 ], cursor: '1' }
```
  即一个 seq=4 的新完成，触发**两次**视图应用（seq4 与本已交付的 seq3），并在通知口再报一次 seq3。
  生产侧 `applyToViewers` → `WaterfallPage.vue:306-313` 每次都做整页刷新＋`scrollTo(0,0)`，
  故重复应用是用户可见的（额外整页刷新与回顶），不依赖 @B08 的通知接线。
- **期望 vs 实际**：期望 `cursor` 追平该画师已交付末端（3），重载不再交付 seq3，一次新完成只应用一次。
  实际 `cursor` 停在 1 不动，每次重载与新事件都重复交付 seq3、重复应用旧轮。
- **对应最高要求**：1（完成事实的一次交付与正确补取；「不丢 seq 覆盖」的另一面是不得重复交付与重复回顶）。
  同时触及 5（交付进度被表示为「按画师连续序」与「全局 completed_seq」两种互不兼容的事实）。
- 根因位置：`src/web/waterfall/similarity-session.js:129-142`（`advanceCursor`）；
  `src/server/similarity/repository.js:303`（全局 `MAX(completed_seq)`）；
  `src/server/similarity/repository.js:172-180`（补取按 `completed_seq > 游标`，游标语义被当成全局序）。

同一 F-02 还有一条同根证据：真实补取路径下，缺口后的轮**不会**在其完成事件当场应用与通知，
而是被补取路径预先塞进重试槽后跳过（`D:\tmp\b05m5-r15-probe-f02d.mjs`，单画师、游标 0、两轮均已完成）：
```
after-r1 { notified: [],    applies: 2, cursor: '0' }
after-r2 { notified: [ 1 ], applies: 3, cursor: '1' }   // 轮 2 的完成事件未交付轮 2
```
报告 `report-r15-02.md` 与用例标题声明「缺口未补时后轮照常应用与通知」，实际不成立；
该用例之所以是绿的，是因为把 `fetchSince` 桩成空集绕开了这条路径
（`tests/unit/waterfall/1041-cursor-prefix.test.js:52`、`:67`、`:120` 均为
`fetchSince: async () => ({ rounds: [], nextCompletedSeq: 0 })`）。详见 §4。

已闭合的部分（不作为闭合结论的抵销）：单画师缺口时游标确实停在缺口前、重载后两轮各交付一次，
`D:\tmp\b05m5-r15-probe-f02b.mjs` 的 A 场景实得 `A-session1 { notified: [1], cursor: '1' }`、
`A-reload { notified: [[2,2]], cursor: '2' }`。报告声称的红态也可复现：把提交点改回
`writeSimilarityCursor(storage, artistId, detail.completedSeq)` 后 `1041-cursor-prefix` 3/4 红，
失败行 `actual: '2', expected: '0'`，与 `report-r15-02.md` §② 一致。

### F-03 · 闭合（取消勾选后本轮真重排记成 false）

- 比较范围只取本轮所属画师，与完成瞬间勾选无关：`src/server/similarity/runner.js:72-77`
  `orderOf({ artistIds: [ownerArtistId], … })`（前后两次同范围）；`orderOf` 由组合根注入
  `waterfall.orderProjection.orderKeys`（`src/server/wiring/similarity.js:56`）。
- `selectedArtistIds` 已从 runner 与装配面删净：`rg -n selectedArtistIds src/server/similarity src/server/wiring`
  零命中；`src/server/waterfall/view.js:11,19` 与 `src/server/waterfall/domain.js:42` 的是视图自身筛选面，
  不属于本轮比较。
- 自己跑 r9 §6 F-03 场景（画师四卡、1↔4 相似、轮进行中改勾选；真 SQLite／真 HTTP／真会话）：
  `node --test tests/integration/similarity/689-reorder-scope.test.js` → `tests 3 / pass 3 / fail 0`
  （取消勾选 true、保持勾选 true、无换序 false 三态）。
- 反证：把 `runner.js:74-75` 的两处 `[ownerArtistId]` 改成 `[]`（等价 r9 的「按勾选取范围、画师已被排除」）后
  同文件 2/3 红，`actual: false, expected: true`；还原后 3/3 绿（哈希一致）。

### F-04 · 闭合（门禁接受上次遗留的成功 JSON）

- 报告路径带本次唯一标识：`artifacts/B05/m5/build/run-e2e-1068.ps1:41-43`
  （`results-<guid>.json`）；`Remove-Item` 整段已删（`rg -n "Remove-Item|results\.json"` 零命中）。
- `errors` 与 `stats`／spec 覆盖进同一判红表达式：`:211` `$errorCount`、`:224` 汇总、
  `:226` `$missingSpec -or $jsonExpected -ne $expected -or $unexpected -ne 0 -or $skippedCount -ne 0 -or $flakyCount -ne 0 -or $errorCount -ne 0`。
- `runner exit` 只打印不参与判定：`:179`；JSON 缺失／不可解析单独判红：`:195-203`。
- reporter 与 teardown 未改动：与 r9 脚本（11,652 B，SHA `e7137b8a…e210`）逐行 diff 只有
  jsonPath 三行、`Remove-Item` 四行删除、一行 `=== report: ===`（8 增 4 删）；`--reporter=list,json`、
  端口释放调度、`Clear-Port15199`／`Stop-StaleServers` 均未变。

自己验原反例（副本 `D:\tmp\b05m5-r15-20261121`）：把上一轮成功 JSON 复制成旧固定路径
`%TEMP%\r275-e2e-1068\results.json` 并设只读，同时在 `1068-keep-position.spec.js` 注入一条必然失败的断言：
```
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: D:\tmp\r275-e2e-1068\results-48d91d0e….json ===
=== runner exit: 1 ===
=== summary: expected=2 unexpected=1 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 1            SCRIPT_EXIT=1
```
正常路径（同一副本、同一脚本）：
```
=== vite exit: 0 ===
=== expected tests: 3 ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0            SCRIPT_EXIT=0
```

### S-01 · 闭合（瀑布流补回读抓取域存储列名）

- 瀑布流只消费公开投影：`src/server/waterfall/repository.js:187-190`
  `crawlRepo.roundFacts(row.roundId)` → `releasedRound.startedAt`，
  `crawlRepo.recoveryRoundsForArtist(…, { beforeStartedAt: releasedRound.startedAt })`。
- 投影定义在抓取域：`src/server/crawl/round-read-repository.js:8-11`（`kind`／`startedAt`）、
  `:47-55`（`{ id, kind, startedAt }`）。`rg -n "started_at" src/server/waterfall` → 零命中。
- 反证：在副本里把两处投影键改名 `startedAt → beganAt`（存储列仍 `started_at`，值不变）后，
  `tests/integration/waterfall/756-recovery-filter.test.js` 由 2/2 绿变 0/2：
  `actual: 500, expected: 200` 与 `actual: ['beganAt','kind'], expected: ['kind','startedAt']`。
  还原后哈希一致、2/2 绿。

### S-02 · 闭合（排序工厂无人读的 siteOriginOf）

- 形参已真删，不是留着不读：`src/server/waterfall/order.js:11`
  `createWaterfallOrder({ repository, prefs, priority, markers, recoveryOf })`；
  `rg -n siteOriginOf src/server/waterfall/order.js` 零命中。
- `domain.js` 只向 view 传：`src/server/waterfall/domain.js:30-36` 不再传；`:39` 传给
  `createWaterfallView`（真实读者在 `view.js:42`）。
- 反证：在副本里给排序工厂**额外注入** `siteOriginOf: () => { throw … }`（保留视图实参），
  合跑 `756-recovery-filter`＋`688-order-projection`＋`routes.test.js` → `tests 6 / pass 6`，
  证明这条注入零调用；还原后哈希一致。

### S-03 · 闭合（作品归属与轮次查询未共灭）

- 两个新模块各只答一问，导出面不重叠：
  `src/server/crawl/artist-of-work-repository.js:4-11` 只导出 `artistOfWork`；
  `src/server/crawl/round-read-repository.js:5-69` 只导出轮次／任务／重扫／补回八项。
  旧混合模块 `src/server/crawl/artist-round-repository.js` 已删除，`rg` 零命中；
  `src/server/crawl/repository.js:316-317` 由两模块展开组合。
- 瀑布流转发壳已拆：`src/server/waterfall/repository.js` 不再导出 `artistOf`（返回值列表 `:247` 无该项），
  相似准入直取抓取域导出面：`src/server/wiring/similarity.js:42` `artistOf: crawlRepo.artistOfWork`。
- 双向共灭实跑：`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js`
  → `tests 7 / pass 7`；其中「拿掉轮次读面→归属仍成立」（`:122-127`）、
  「拿掉归属读面→轮次八项逐项成立」（`:129-140`）。
- 反证：把 `artistOfWork` 塞回轮次读面（同一模块同时答两问）后，该文件 1/7 红
  （`actual` 多出 `artistOfWork`，`expected` 为八项）；还原后哈希一致、7/7 绿。

## §3 第二套事实（PLAYBOOK §3.9 固定项）

① 刷新通道 vs 服务端 page/version：**没有第二套分页事实**。通道只按服务端单调版本决定
「提交／丢弃」（`refresh-channel.js:36-44`），页面与页数仍只来自响应（`WaterfallPage.vue:248-262`），
e2e 1068／688 与 `688-refresh-body` 覆盖真实请求体与落页。

② 会话游标 vs 持久游标：设计意图是「已折入的连续前缀（持久）」＋「越过前缀待折入的完成序（会话内 Set）」
两态互斥；实现上也确实只有 `cursors`／`deliveredSeqs` 两份且不相交
（`similarity-session.js:129-142` 折入即 `delete`）。但两者与 `consumedRounds`（按 roundId 去重）
不是同一事实的重复表示——它们回答「该轮是否已应用」「该完成序是否已折入游标」两个不同问题。
**问题不在「第二套表示」，而在编号命名空间**：持久游标是画师局部量，`completed_seq` 是全局量，
见 §2 F-02（阻断）。

③ 重排事实仍只有一处算点：`rg -n orderChanged src` 只命中 `src/server/similarity/cluster.js:128`
（定义）、`src/server/similarity/runner.js:9,76`（唯一调用与 import）；`reordered` 的全部生产命中为
`repository.js:301,305-309`（完成迁移唯一写入 `similarity_round.reordered`）、
`repository.js:142,156,188`（三个读面映射）、`runner.js:130`（完成事件载荷）、
`similarity-session.js:172-173`（会话只透传 `fact.reordered === true`）。
`rg -n "orderChanged|reorderedOf|setWaterfallOrderChanged|payload\.reordered|sequenceProvider|provideSequence|baselines|card-sequence" src`
无第二个比较点、无前端可见序比较入口。本轮未新增第二套重排事实。

## §4 用例真实性

- `tests/unit/web/688-refresh-body.test.js`（改写）：从「取源码表达式」改为直接调
  `createRefreshChannel` 断言**实际请求体**（`sent[0]` 深比较），并保留两处 `keepPosition:false` 入口与
  锚点单一实现的源码结构断言。是加强，不是放宽；无删除既有断言。
- `tests/integration/similarity/688-order-projection.test.js`（改写）：删除的是「读源码正则」，
  新增「注入抛错 `siteOriginOf` 后出料逐项不变」的行为断言。原正则断言的是同一事实的第二套表示
  （源码文本），删除符合 2026-11-03 裁定；保留的行为面更强。
- `tests/unit/waterfall/1041-cursor-prefix.test.js`（新增）：报告贴出的红态**属实**（我复现
  `actual: '2', expected: '0'`）。但第 1／2／4 条都把 `fetchSince` 桩成空集
  （`:52`、`:67`、`:120`），真实补取路径被绕开，正是它让 §2 F-02 的两条缺陷通过。
  这是「只在夹具里通过」的实例，不是断言写错。
- `tests/integration/similarity/689-reorder-scope.test.js`（新增）：真 SQLite、真 runner／仓库／
  全序投影、真 HTTP 读面与真会话补取；三态（取消勾选／保持勾选／无换序）互为反例，无恒真断言。
- `tests/unit/web/688-completion-refresh-race.test.js`（新增）：假 `fetch` 仅用于控制响应时序，
  断言的是提交序列、页码与 `scrollTo` 次数；第 6 条为结构断言（本方法内 `scrollTo` 一次、
  `runCompletionRefresh` 一处），与行为断言互补。用旧语义复跑 4/6 红，非恒真。
- `tests/integration/waterfall/689-reorder-ignore-page.test.js:107` 的 `sequenceOf` 是**惰性键**：
  会话既不解构也不读取，换成抛错函数仍绿；它只在「有人把比较机制加回来」时才有意义。
  现状是死输入（见 §7 O-1）。

## §5 结构四项（只判本轮改动面）

| 文件 | 依赖方向 | 单一职责：移走该问题→哪些输出一起失效 | extends | 状态 |
|---|---|---|---|---|
| `src/web/waterfall/refresh-channel.js`（新） | 零 import，不引组件／不深引他域 | 移走刷新通道→请求体构造、版本归属、提交结果三输出共灭（页面三入口的刷新全部失效） | 无 | 每次调用局部；无模块级可变绑定 |
| `src/web/waterfall/completion-refresh.js`（新） | 零 import | 移走完成重取策略→完成入口的「被取代即重发」与回顶判定失效 | 无 | 纯控制流，无状态 |
| `src/web/waterfall/similarity-session.js` | 只 import 同层 `similarity-model`／`similarity-api`；视图契约仍是无参回调 | 移走完成事实消费→核证、重试、游标、订阅与通知共灭 | 无 | `cursors`／`consumedRounds`／`deliveredSeqs` 等归会话实例闭包，非模块级；但游标语义见 F-02 |
| `src/web/waterfall/WaterfallPage.vue` | 只 import 同目录两个新模块与既有 store／模型 | 移走瀑布流页面→分页、筛选、保位、刷新、完成订阅共灭 | 无 | 组件生命周期状态；`refreshView` 为 `created()` 装配的实例面（`:169`） |
| `src/server/crawl/artist-of-work-repository.js`（新） | 零 import；注入 `one` | 移走归属问题→`artistOfWork` 及其准入输出失效；轮次八项仍成立（683 实测） | 无 | 无模块级状态 |
| `src/server/crawl/round-read-repository.js`（新） | 零 import；注入 `one`/`all` | 移走轮次读面→八个轮次查询与相似完成判定失效；归属仍成立（683 实测） | 无 | 无模块级状态；出料一律 camelCase 投影 |
| `src/server/crawl/repository.js` | 同域 import 两个新模块，组合进既有读面 | 移走组合面→抓取域全部读面失效 | 无 | 工厂闭包 `one/all`，无新增可变绑定 |
| `src/server/crawl/artist-round-repository.js`（删） | 无残留 import（`rg` 零命中） | 旧混合面的两个问题已分别迁入上两个模块 | 无 | 无存续状态 |
| `src/server/wiring/similarity.js` | 消费 `crawlRepo` 导出面（`artistOfWork`），不再经瀑布流转发 | 移走相似域装配→`read`/`drive` 两面共灭 | 无 | `let runner` 为既有（r9 同字节段），本轮未新增 |
| `src/server/waterfall/repository.js` | 消费抓取域公开投影 `roundFacts`／`recoveryRoundsForArtist` | 移走作品页投影→视图、预览、排序、DPY、补回共灭 | 无 | 库与 gates 归工厂实例 |
| `src/server/similarity/runner.js` | 无新增 import | 移走轮次推进→开轮、running 推进与恢复失效 | 无 | `inFlight` 归实例（既有） |
| `src/server/waterfall/order.js` | 无 import 变化 | 移走可见全序→view 与 runner 排序出料共灭 | 无 | 纯计算；删掉无读者形参 |
| `src/server/waterfall/domain.js` | 组装点，只删一条多余实参 | 移走流域组装→仓库／排序／视图／相似读面接线共灭 | 无 | 组装值归实例 |

状态纪律：`node tools/export-contract.mjs --out D:\tmp\b05m5-r15-contract.json` →
`SNAPSHOT modules=231 seq=29/30 missing=2 state=0`，`stateHolders=[]`；`rg -n "@state-holder" src` 零命中
（`store.js`／`panel-stream.js` 两处豁免项见 §7 O-6）。本轮新增文件均无模块级可变绑定，`extends` 零新增
（`rg -n extends src tests` 仅命中既有 `rename-undo.js` 与 `exit-flow.test.js`）。

## §6 gate 复核（本席实跑）

| 命令／场景 | 实际输出 |
|---|---|
| `node --test`（产品仓，`D:\tmp\b05m5-r15-node-test.log`） | `tests 1216 / pass 1215 / fail 0 / cancelled 0 / skipped 1`，`EXIT=0` |
| 钩子扩展名 `>20000 B` 计数 | `CODE_COUNT=0`（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，`EXIT=0` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`EXIT=0` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，`EXIT=0` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095`，`EXIT=0`（含一条既有 `TEST_ONLY createStreamHandlers.waterfall-changed`） |
| `node tools/export-contract.mjs` | `SNAPSHOT modules=231 seq=29/30 missing=2 state=0`，缺 `124,125`，`EXIT=0` |
| 原样 `run-e2e-1068.ps1`（副本） | `vite exit: 0`／`teardown 3/3`／`runner exit: 0`／`summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0`／`SCRIPT_EXIT=0` |
| 旧只读成功 JSON ＋ 本次真实失败 | `runner exit: 1`／`summary: expected=2 unexpected=1`／`SCRIPT_EXIT=1` |
| 体积 | `WaterfallPage.vue` 18,536 B（388 行，最长行 117）、`similarity-session.js` 13,097 B（283 行）、`run-e2e-1068.ps1` 11,812 B；r9 时 `WaterfallPage.vue` 19,472 B（402 行，最长行 117）——行数与最长行未变，减重来自按功能移出，不是压缩 |

## §7 观察项（非阻断）

- **O-1** `tests/integration/waterfall/689-reorder-ignore-page.test.js:107` 的 `sequenceOf` 是惰性键：
  会话不解构该形参，换成抛错函数仍绿。它的「护栏」价值只在有人恢复可见序比较时成立，
  当前属死输入；建议删除，或改由 `689-document-reorder.test.js:49` 的 `provideSequence === undefined`
  断言独自承担。
- **O-2** 本轮申报清单与实际字节有出入：① 漏列 1 处删除（`src/server/crawl/artist-round-repository.js`）；
  ② 测试改动实际 24 个，派单点名 5 个、其余概括为「similarity 两目录共 9 个文件」，
  而这两目录实际改动 16 个（integration 4：`683-entry-drive`、`684-round-complete-once`、
  `689-stale-round-snapshot`、`round.test`；unit 12：`681-comparator-production`、`683-extension-settle`、
  `683-runner-null`、`684-artist-settle`、`684-live-cluster-projection`、`684-run-pending-idempotent`、
  `686-crawl-settle-drive`、`686-running-scope-single-source`、`687-resume-drive`、`687-round-resume`、
  `688-order-change`、`689-reordered-strict`）；③ 另有 3 个不在 similarity 目录的测试未点名：
  `tests/integration/waterfall/683-admitted-pages-identity.test.js`、
  `tests/unit/crawl/755-rescan-origin.test.js`、`tests/unit/waterfall/668-display-source-authority.test.js`。
  抽查内容均为删除已不存在注入／模块改名／`artistOf→artistOfWork` 的机械后果，未削弱任何断言；
  但账实不符，建议补正清单。
- **O-3** `runCompletionRefresh` 无重取上限（`completion-refresh.js:7-12` 的 `for(;;)`）：
  只要并发保位刷新持续抢先，完成路径就会持续重发请求。实际会被版本单调推进收敛，
  但没有显式上限或退避。
- **O-4** 生产未注入 `notify`（`src/web/main.js:50-60`，注释「通知出口归 @B08，无消费者即不注入」），
  故 F-02 的**重复通知**目前不外显；但重复的视图刷新与回顶已由生产线生效（`applyToViewers` →
  `applySimilarityCompletion`），不依赖该接线。
- **O-5** 派单 §6 的体积括号（`WaterfallPage.vue 19,472 B`／`similarity-session.js 11,878 B`）是 r14 时点值；
  本轮实测 18,536 B／13,097 B，与派单自己的 gate 行为一致。
- **O-6** `export-contract` 的 `state=0` 不枚举 `src/web/shell/store.js:84`、`src/web/shell/panel-stream.js:6`
  两处豁免名单内的模块级 `let`（与 r9／r12／r14 同一条存量观察）；快照不可当作模块级可变状态的完整清单。
- **O-7** `deliveredSeqs` 在缺口未补齐时只增不清（`similarity-session.js:130-132`），
  与 F-02 同根；修好编号命名空间后应随之收敛。
