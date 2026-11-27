# B05 M5 · r35 基线修正报告

对象：`src/web/waterfall/similarity-session.js`（14,988 B → 16,300 B，273 行）。
权威：`artifacts/B05/m5-plan.md:688—692`；反例：`review-m5/B05M5-build-second-r13.md` §2 D-01 补充、§3 O-1、§5 G-03。
范围：只改会话文件与 684／1041 用例；未改服务端、`similarity-api.js`、导出面，未提交。

候选字节（供审核核对）：

```text
src/web/waterfall/similarity-session.js   16300 B / 273 行  SHA-256 DA4E5832…9279E
tests/integration/waterfall/684-baseline-entry-points.test.js  6697 B  SHA-256 FDE063F0…88E788
tests/unit/waterfall/684-retry-slot.test.js                    2732 B  SHA-256 83FCA8AB…F82769
```

## 1. 改动的函数

| 函数 | 位置 | 改法 |
|---|---|---|
| `ensureBaseline` | `similarity-session.js:213` | 新增：`fetchSince(artistId, null, 1)` 取水位并写游标；读面失败或响应异常由同一 `try/catch` 兜住，游标保持未建立，下次入口重试 |
| `flushForArtist` | `:223` | ① 无游标且入口不携轮次时先 `ensureBaseline`；② 实时事件（`baseline:false`）直接重放／核对待办；④ 游标仍未建立则不取批次 |
| `flush` | `:274` | 每个选中画师各入自己的串行链；`Promise.all` 等本画师链，不再共用一个全局链 |
| `enqueueFlush` | `:287` | 新增：`artistId -> Promise`，同一画师串行、跨画师互不等待；链尾结算且无后继时释放登记 |
| `scheduleRetry` | `:128` | 定时器改为唤醒该画师同一条 `enqueueFlush` 链（`baseline:false`） |
| `handleSelectionChanged` | `:299` | 只剩 `return flush()`：不再自己 `fetchSince`、不再 `Promise.all(baselines)`、不再写游标 |
| `queueForRetry` | `:79` | 删除 `rows.sort((left, right) => left.roundId - right.roundId)`；不再声明槽内升序 |
| `handleWaterfallEvent` | `:263` | 非完成事件返回该画师当前链（无该画师则 resolved），不再返回全局链 |

关于 :688 的「第二个 flush 必须等第一个完成」：串行性按画师保留——同一画师的第二次 flush 仍等第一次完成，`pendingCompletions`／`consumedRounds`／`pendingRefresh` 全部按 artistId 分区，跨画师不共享待办或判重账，故不会双重消费；跨画师共享一条链正是 D-01 补充要求修掉的拖住点。

## 2. 新增用例（先红后绿）

红态（实测）：把候选文件换回改前字节 `D:\tmp\attrib2-orig.js`（14,988 B / `DC7FC91E…4F8B015`）后跑新用例，`9 tests / 2 pass / 7 fail`。失败＝无游标挂载、无游标重连、实时事件、并发单基线、跨画师两例、排序声明。通过的两条：选择变更（旧码由独立回调建基线，本单删的正是这条旁路，故旧码即绿，保留作「不换路径」守门）与重试槽重放行为（旧码槽内恰好也只有一项，保留作行为防回归）。改后同一命令 `9 / 9 pass`，字节还原为 `DA4E5832…39279E` / 16,300 B。

红态复现装置（不新增文件）：先用内存钩子把 `similarity-session.js` 解析到改前副本（该副本的相对导入指回 `src/web/waterfall/`），再另做一次「备份候选 → 放回改前字节 → 跑用例 → 写回候选并核对 SHA」的整文件替换；两者结果一致。

`tests/integration/waterfall/684-baseline-entry-points.test.js`

- `:83` 无游标挂载：mount flush 自建基线并按新游标交付断线期间的轮
- `:91` 无游标重连：open flush 走同一路径建基线
- `:99` 无游标选择变更：只经同一 flush 建基线（不另起基线路径）
- `:107` 无游标实时事件：携 roundId 直接核对待办，不被无游标短路
- `:117` 无游标并发入口只建一次基线：挂载与重连不重复取水位
- `:127` 跨画师基线：画师 2 挂起时画师 1 独立交付，随后的画师 2 不丢
- `:144` 跨画师基线：挂起的是链上第一个画师，后面的画师仍独立交付

`tests/unit/waterfall/684-retry-slot.test.js`

- `:44` 重试槽只重放当前失败点：后到的更小 roundId 不插队，恢复后按失败点→待办推进（reads `[2,2]` → `[2,2,2,1]`，notices `[2,1]`）
- `:57` 重试槽不含无区分力的排序：代码不再声明槽内升序（`/\.sort\(/` 零命中）

既有用例只改一处编排，未改断言：`tests/integration/waterfall/684-cold-start-baseline.test.js` 的 D-01 四例原本 `await handleWaterfallEvent(...)`；事件链现在正确地排在挂起基线之后，原地 await 会死锁。改为先持事件 promise、`await tick()` 后断言「未消费」，放行基线后再 await，原有断言逐条保留。

## 3. gate 结果

```text
node --test tests/integration/waterfall/684-baseline-entry-points.test.js tests/unit/waterfall/684-retry-slot.test.js
tests 9 / pass 9 / fail 0

node --test <全部 684／1041 及会话邻居 26 文件>
tests 87 / pass 87 / fail 0

node --test
tests 1261 / pass 1260 / fail 0 / skipped 1

node tools/verify-batch-plan.mjs      -> PASS V1–V7
node tools/verify-schedule.mjs        -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 -> PASS BATCH-TABLE B05
node tools/verify-readers.mjs         -> PASS ZERO-READER keys=1097

超 20 KB 文件 COUNT=0；similarity-session.js 16,300 B / 273 行（SHA-256 `DA4E5832…39279E`）
```

`node --test` 连续复跑：1 次 `1259 pass / 1 fail`（`tests/integration/server/drive-single-holder.test.js:97` 的子进程 `/api/exit` 排空超时，属全量负载下的进程退出计时），随后 3 次全量均 `1260 pass / 0 fail / 1 skipped`；该文件单独复跑 3 次也全绿。本单未触及服务端与 `/api/exit`，按观察项记录，不并入结论。

## 4. 改前／改后请求计数

**同一探针 A（选择先于挂载就绪，无持久游标）**：空存储、`selected=[1]`、start → 真实勾选回调 → 挂载 `flush()`。夹具：基线 `nextCompletedSeq=1`，`after<1` 返回轮 11（seq 1）。

```text
改前 total=4  since=[[1,null,1],[1,1,20],[1,1,20],[1,1,20]]  notices=[]
改后 total=3  since=[[1,null,1],[1,1,20],[1,1,20]]            notices=[]
```

改后少一次：旧码选择回调的立即 `flush()` 与基线 `.then(flush)` 各跑一次，加挂载一次；新码基线在唯一 flush 内完成，只剩选择一次＋挂载一次。**没有增加请求**。

**同一探针 B（无游标挂载／重连）**：r13 G-03 实测 `mount-open-with-no-cursor {"reads":[]}`；改后同一输入 `since=[[1,null,1],[1,0,20]]`（基线＋补取），用例 `:83`／`:91` 同时断言 `notices=[11]`、`cursor=1`。这是本次必须补上的基线请求，不是重复请求；三个并发入口仍只建一次基线（`:117` 用例）。

**跨画师探针**：旧码 `[[1,null,1],[2,null,1]] / notices=[]`（画师 2 挂起即无交付）；改后挂起期间 `[[1,null,1],[2,null,1],[1,0,20]] / notices=[1] / cursor1=1`，放行后 `notices=[1,2]`。删除排序本身零请求变化。

## 5. 三个自答问题

**① `handleSelectionChanged` 还剩什么职责？**
只剩把订阅回调转成唯一入口：`return flush()`（`:299`）。取基线、写游标、补取、消费、重试都在 `flushForArtist` 内；它不再持数据路径，也不再与 `flush()` 并列发起第二条链。

**② 删掉 `rows.sort` 后，「按 roundId 升序排队」由什么承担？**
由「槽内至多一项」这一事实承担，不需要排序。`queueForRetry` 的每个调用点都处在即将返回 `'failed'` 的路径上（`replayHead` 核证失败、`consumeRound` 核证失败／视图失败），而 `flushForArtist` 先 `replayHead` 且失败即返回；在途项未出槽前，任何新轮都进不了槽。单项列表对「升序」恒真，排序对义务没有贡献（r13 §3 两次测得 `retry-size=1`）。真正的升序义务在别处且已有实现：批次按 `fetchSince` 升序返回、`advanceCursor` 按列表位置推进连续前缀；待办按 roundId 逐条核证、不重排。删掉的是无实现的宣称，不是义务本身。

**③ 改前改后同一探针请求次数？**
探针 A：4 → 3；探针 B：0 → 2（新增基线＋补取，属 G-03 要求）；跨画师：2 → 3（画师 1 的补取，属 D-01 要求）。删除排序：不变。O-5 的挂载重复补取未单独修，探针 A 的剩余两次批次请求即其现状，未因本次改法增加。

## 6. 对照最高要求 2—5 的自证

- **第 2 条（模块化）**：无新增 `extends`；新增状态只有 `createSimilaritySession` 实例内的 `flushChains` Map（与既有 `pendingRefresh`／`refreshRetryTimers` 同类，非模块级；链尾结算且无后继时自行释放，不留永久条目）；领域用例全部 `node --test` 脱离 UI 运行；单文件 16,300 B，低于 20 KB。
- **第 3 条（不套补丁）**：基线只有一个发起函数 `ensureBaseline`，只被 `flushForArtist` 调用；选择回调不再有并行实现；重试仍只有 `pendingRefresh`＋`refreshRetryTimers`＋`replayHead` 一套，没有第二条链或第二张表。
- **第 4 条（不给不存在的东西加判定）**：删除的是可达但零区分力的 `rows.sort` 及其宣称；未新增公开面（`Object.keys(session)` 不变）；基线写入没有加响应字段校验，只用旧码已有的写函数与同一 `try/catch` 边界。
- **第 5 条（修改空间）**：同一画师串行、跨画师独立这一事实只由 `enqueueFlush` 一处表达；基线只由 `ensureBaseline` 一处表达；选择回调缩到一行；以后调整基线策略只动这两处。
