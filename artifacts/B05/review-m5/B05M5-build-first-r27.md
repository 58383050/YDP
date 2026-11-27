# B05 M5 施工 · 一审增量 r27（r35t 整改后）

依据：`artifacts/B05/m5-plan.md:683–692`（权威原文，UTF-8 直读）；上游 `artifacts/B05/review-m5/B05M5-build-second-r13.md`（二审全量 FAIL 9）。
审核范围：只写本文件；变异实验在 `D:\tmp\` 副本内做，未改工作树。

## §1 结论

B05M5_BUILD_REVIEW: PASS 9 / FAIL 0

- 上游 r13 全量二审 `FAIL 9`（O-5、D-01、S-03、O-1、G-01…G-05）逐条复判，**九条全部闭合**。
- 九条均以独立探针复跑（只 import 仓内产品代码，不复用被测用例断言），命令与输出摘要见 §2；用例改动合法性 I1—I4 见 §3；gate 见 §4。
- 无新增阻断。观察项见 §6，均不阻断 M5 收口。

## §2 九条关闭表

自跑探针：`D:/tmp/r27probe/probe.mjs`、`probe-timers.mjs`、`probe-unmounted.mjs`（只 import 仓内产品代码，工作树零写入）。

| # | 条款 | 判定 | 自跑命令 | 实际输出摘要 |
|---|---|---|---|---|
| G-01 | `:685` 逐组事件 | 闭合 | `node D:/tmp/r27probe/probe-g01.mjs`；`node --test tests/unit/similarity/684-live-group-event.test.js` | 原输入：`clustersBefore=0 clustersAfter=1 groups=1 groupClusterCount=1 clusterIdResolvable=true kinds=["similarity-started","similarity-group"]`；用例 5/5 |
| G-02 | `:689` notify 先于 applied | 闭合 | `node D:/tmp/r27probe/probe.mjs` | `G02 no-view notices=[1] applied=0`；`view-ok notices=[1] applied=1`；`view-fail notices=[1] applied=1` |
| G-03 | `:688`／`:692` 无游标三入口 | 闭合 | `probe.mjs`、`probe-g03-fail.mjs` | `mount/open` 均 `reads=[[1,null,1],[1,0,20],[1,1,20]] notices=[1]`；`realtime-event reads=[[1,1,20]] notices=[1]`；首次基线失败 `cursor=null`，再次 `open` 成功交付 `notices=[1] cursor="2"` |
| D-01 | `:692` 跨画师独立 | 闭合 | `probe.mjs`、`probe-d01-count.mjs` | `before-release reads` 含 `["since",2,null,1]` 在途、`notices=[[1,1]]`、`cursor1="2"`；`after-release` 画师 2 单独 `["since",2,0,20]`，画师 1 只补取一次 |
| S-03 | `:689`／`:692` 重试计时 | 闭合 | `node D:/tmp/r27probe/probe-timers.mjs`、`probe-unmounted.mjs` | 首次 `timers=[5000]`；退避 `5000,10000,20000,40000,60000`；无订阅者 `timers=[] notices=[1]`，回挂后 `applied=1` 且通知仍 1 |
| G-04 | `:687`／`:692` 轮身份 | 闭合 | `node D:/tmp/r27probe/probe.mjs` | `G04 identity reads=[[1,1,20]] notices=[] cursor="0"` |
| G-05 | 要求 4／5 零读者导出 | 闭合 | `rg -n "similarityRoundUrl\|similarityRoundsUrl" src tests` | 零命中（退出 1）；前端路由串只在 `src/web/waterfall/similarity-api.js:5,12` 各一处，服务端路由定义在 `src/server/waterfall/routes.js:90,110` |
| O-1 | 要求 4 冗余排序 | 闭合 | `probe-o1.mjs`；`node --test tests/unit/waterfall/684-retry-slot.test.js` | `684 重试槽不含无区分力的排序：代码不再声明槽内升序` 通过；`rg -n "\.sort\(" src/web/waterfall/similarity-session.js` 零命中 |
| O-5 | `:692` 唯一推进路径 | 闭合 | `node D:/tmp/r27probe/probe-o5.mjs` | 四种入口组合均 `notices=[[1,1]] applied=1`；无重复消费、无二次通知 |

G-01 实现位置：`src/server/similarity/runner.js:50-65` 的 `materialize` —— `repository.materializeRunningClusters` 返回 `{before, after}`，`changedClusterOf` 判差异后发 `similarity-group`，`clusterCount: materialized.after.length` 与 `listClusters` 同一读面（`repository.js:129-131`）。原文的 `listLiveClusters({roundId})` 在实现里即 `repository.listClusters`（`repository.js:230`，`read.js:9` 对外同签名），运行中含未 settle 的 N，命名差异不改读面唯一性。

### O-5 复判（只按 `:692` 原文）

原文：「唯一补取/消费路径＝`session.flush({artistId, roundId?})`——WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件、selection 变更（新增画师建基线）**都只调它，不设第二条推进路径**」。

据此要回答的唯一问题是：「selection 一次 flush ＋ mount 一次 flush」是否属同一条唯一路径的合法两次调用。判据只看可运行事实——第二条进度路径／同一 `(artistId,roundId)` 被 `consumeCompletion` 两次／通知两次／游标越过未处理项。

探针四种组合的实测（`probe-o5.mjs`，退出 0）：

```text
O5 same-round-two-entry    {"reads":[["round",1,1],["since",1,0,20],["since",1,2,20]],"notices":[[1,1]],"applied":1,"cursor":"2"}
O5 mount-then-selection    {"reads":[["since",1,0,20],["round",1,1],["since",1,2,20]],"notices":[[1,1]],"applied":1,"cursor":"2"}
O5 concurrent-baseline     {"reads":[["since",1,null,1],["since",1,0,20],["round",1,1],["since",1,2,20]],"notices":[[1,1]],"applied":1,"cursor":"2"}
O5 selection-after-consume {"reads":[["round",1,1],["since",1,0,20],["since",1,2,20],["since",1,2,20]],"notices":[[1,1]],"applied":1,"cursor":"2"}
```

判定：**闭合**。四个入口（`flush` 的 mount／重连、`waterfall-changed` 事件、selection 变更回调）在代码里都只调 `flush()`（`src/web/waterfall/similarity-session.js:304`），`handleSelectionChanged()` 只转发（`:329`），`stream-wiring.js` 的 `open` 只转发。同一轮被两个入口同时触发时：核证 GET 只发一次（`reads` 中 `["round",1,1]` 仅一条），`notices` 恰一条，`applied` 恰一次，游标只前进到 2。不存在第二条进度路径，也没有第二次 `consumeCompletion`。

去重由 `consumedRounds`＋`advanceCursor` 承担，证据行号：

- `similarity-session.js:34` 声明 `consumedRounds` 为本会话唯一判重账；`:172` 入口先查命中；`:194` 未命中才写入。
- `similarity-session.js:69` 的 `advanceCursor` 是游标前进唯一函数，只在批次走查里调用（`:286`）；待办与实时分支不直接赋值游标（`:211-247` 只入队／出队）。
- `similarity-session.js:227` 待办命中 `consumedRounds` 即出队不再消费。

r18 旧装配的「2 次请求」不是原文条款，本判不采；`probe-r28b-r11behavior.mjs` 的 `known-real` 组本轮实测 `since=[[1,0,20]] round=[1] notice=[1] cursor=1`，与 r13 引用的「当前 2→3 次」不符，说明该对照已随装配改动变化（见 §6 观察 OBS-1）。

## §3 用例改动合法性 I1—I4

### I1 改动完备性

9 处断言逐条核对（行号为当前候选字节），均只把「视图未应用 ⇒ 不通知／不写游标」的旧期望改为 `:689`／`:692③` 的权威口径，无放宽：

- `tests/integration/similarity/689-http-sse-contract.test.js:219-223`：`零订阅者仍交付完成通知恰一次`；`:218` `writes=[]` 原样保留，覆盖 r13 G-02 no-view。
- `tests/unit/waterfall/1041-apply-result.test.js:45`：游标推进到 5、与视图无关；`:44` `applied>=1` 保留。
- `tests/unit/waterfall/1041-apply-result.test.js:46`：通知 `[1]` 恰一次；`:49` 重试后仍 `length===1`。
- `tests/unit/waterfall/1041-apply-result.test.js:68`：抛错仍通知 `[2]`，覆盖 G-02 view-throw。
- `tests/unit/waterfall/1041-cursor-prefix.test.js:133`：早轮通知 `[1]`、后轮不越过；`:140` 后轮不取、`:141` 游标停在 1 均保留。
- `tests/unit/waterfall/1041-verify-retry.test.js:88`：通知 `[2]` 恰一次；`:94` 重试后仍 1。
- `tests/unit/waterfall/1041-verify-retry.test.js:182`：视图失败仍通知 `[roundId]`；`:187` 重放后仍 1 条，覆盖 S-03 view-fail。
- `tests/unit/web/1068-selection-wiring.test.js:60`：未接视图也通知 `[10]`；`:61` `applied===0` 保留。
- `tests/unit/web/689-document-reorder.test.js:104`：失败仍通知 1 条；`:108` 重试后仍 1。

两处随同夹具变更，不是放宽，是让断言能成立：`1041-apply-result.test.js:19-23` 的 `fetchSince` 由空快照改为按 `listCompletedRoundsAfter` 契约返回该轮（`:692③` 要求游标经批次走查推进，空快照下 `:45` 无法成立）；`689-http-sse-contract.test.js:190-191` 起点由「无游标」改为「已建水位 0」，使本例只证零订阅者守卫、不与基线义务混叠。

结论：r13 判红的断言全部覆盖，无漏改、无放宽。

### I2 红→绿

装置 `D:/tmp/r27probe/mk-red.mjs`，作用于 `D:/tmp/r27probe/m1`（`src`＋`tests` 副本，`node_modules` 为指向工作树的 junction），逆替换后复跑再还原；工作树零写入。

```text
MISSED=none
--- RED (inverse expectations restored) ---
ℹ tests 23 / pass 15 / fail 8
✖ 689 零订阅者仍交付通知…            AssertionError: 零订阅者不得提交完成事实
✖ 1041 视图应用返回 Promise<false>…  AssertionError: 刷新失败不得写游标
✖ 1041 视图应用抛错…                 AssertionError: Expected values to be strictly deep-equal
✖ 1041 单画师缺口…                   AssertionError: 后轮照常应用与通知
✖ 1041 补跑成功与同轮重放…           AssertionError: Expected values to be strictly deep-equal
✖ 1041 S-03 首次视图失败…            AssertionError: 视图未应用不得通知
✖ 1068 会话范围取自当前勾选…         AssertionError: 未接视图时不发完成通知
✖ 689 丢响应…                        AssertionError: 未应用成功不得发完成通知
--- GREEN (candidate expectations) ---
ℹ tests 23 / pass 23 / fail 0
```

8 红命中 r13 判红的同一批断言，8 绿与候选一致。

### I3 消费端反证

唯一实现位置：`src/web/waterfall/similarity-session.js:197` 的 `notify?.(...)` 与 `:198` 的 `applyToViewers()`，notify 在前、applied 在后；视图失败分支（`:200-206`）只登记 view 槽、不回滚通知。产品侧无「为让断言通过」的旁路：

- `applyToViewers()`（`:45-60`）三态返回值只决定重试与暂停，不参与是否通知；
- 游标推进只在 `advanceCursor`（`:69`）内，调用点唯一（`:286`），与 `notify`／`applyToViewers` 无共同分支；
- 视图侧 `src/web/waterfall/WaterfallPage.vue:188-190` 只订阅 `subscribeApplied` 并 `flush()`，不读通知数、不写游标。

### I4 增量资格

实测变更文件（`mtime` 晚于 r13 报告 09:40），按字节与时间：

- 产品面：`src/web/waterfall/similarity-session.js` 18364 B / 12:19:01；`src/web/waterfall/similarity-model.js` 1298 B / 11:21:18。
- 用例面：`684-live-group-event` 5479 B / 10:02:36、`684-baseline-entry-points` 6697 B / 10:04:18、`684-cold-start-baseline` 17028 B / 10:14:15、`684-retry-slot` 2732 B / 10:26:12、`689-notify-before-view` 7167 B / 12:18:48、`689-reorder-fact` 3286 B / 11:22:04、`1041-apply-result` 3399 B / 13:00:42、`1041-cursor-prefix` 19379 B / 13:00:42、`1041-verify-retry` 9156 B / 13:00:42、`1068-selection-wiring` 6192 B / 13:00:42、`689-document-reorder` 5340 B / 13:00:42、`689-http-sse-contract` 11193 B / 13:00:42。
- 服务器面：`src/server/similarity/{cluster,repository,runner}.js` 10:03:50—10:04:09，属 G-01 逐组事件同一批整改，由 `684-live-group-event` 覆盖。
- 非本候选：`src/server/misc-search/*`、`src/web/misc-search/*`、`src/server/http/routes.js`、`src/web/App.vue` 等 10:52—11:35 写入属并行批次，不在 M5 功能面，仅参与 gate。

产品面改动范围只有 `src/web/waterfall/` 两件（消费顺序／重试计时／基线入口／轮身份，以及删两个零读者导出）。增量资格成立：改动可由 `:689`／`:692` 原文逐句推出，无「为过测试而改产品」的痕迹（见 I3），gate 全绿（见 §4）。

## §4 gate

- `node --test`（全量，`D:/tmp/r27probe/node-test.txt`）末六行：`tests 1321 / pass 1320 / fail 0 / cancelled 0 / skipped 1 / todo 0`，退出 0。
- 体积（十一种扩展名，`src`＋`tests`）：`COUNT=0`。另有 `src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B 两份登记数据文件，不在钩子扩展名内，按要求注明不计。
- 四校验器末行：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B05`；`PASS ZERO-READER keys=1200`。
- `src/web/waterfall/similarity-session.js`：18364 B，356 行。

## §5 新问题

无新增阻断。

九条逐一反证（每条的「必须给可运行反例」一项，均已尝试并失败）：

- G-01：`684-live-group-event` 5 例全过；探针未构造出「running 簇 0→1 而无事件」的输入。
- G-02：`probe-order.mjs` 三态调用序 `GET→notify→applied`（no-view 无 applied），通知均在视图前，且零订阅者／视图失败各恰一次。
- G-03：`probe.mjs` 三入口（mount／open／realtime）各自取基线并交付，`open` 首连失败后再次 `open` 仍走同一 flush。
- D-01：`probe-d01-count.mjs` 画师 2 基线在途时画师 1 已完成交付，且画师 1 只补取一次；释放后画师 2 单独补取。
- S-03：`probe-timers.mjs` 首次 5000 ms、退避至 60000 ms 封顶；`probe-unmounted.mjs` 无订阅者 `timers=[]`、队列保留、回挂重放且不重复通知。
- G-04：`probe.mjs` 返回另一 `roundId` 时 `notices=[] cursor="0"`，且不拼接。
- G-05：`rg` 零命中；`probe-g05.mjs` 在镜像中插回两个导出后相关 15 例仍全绿，说明删掉的确为零读者面。
- O-1：`probe-o1.mjs` 在真实 SQLite 上分别跑「无排序（候选）」与「插回 `rows.sort`」两变体，逐行输出相同（`Compare-Object` 差异 0 行）。
- O-5：`probe-o5.mjs` 四种入口组合均单次核证、单次通知、单次应用、游标单点推进。

## §6 观察项

以下均不阻断 M5 收口，登记供后续批次处理。

- **OBS-1 · `probe-r28b-r11behavior.mjs` 不可复跑。** 该脚本本轮退出 1（`Detected unsettled top-level await`，`probe-r28b-r11behavior.mjs:235`），`I2 {"version":"r18","pass":1,"fail":3}`。r13 引用它作为 O-5 的 2→3 次请求证据，但脚本已不能给出稳定结论；本轮 O-5 改用自建 `probe-o5.mjs`。建议后续把该探针改成可重入的 `node --test` 用例，或标记为历史记录不再引用。
- **OBS-2 · 基线响应缺 `nextCompletedSeq` 会写入字符串 `"undefined"`。** `probe-edge.mjs`：`fetchSince` 返回 `{rounds:[]}` 时 `entries=[["similarity_cursor_1","undefined"]]`。`ensureBaseline`（`similarity-session.js:243-251`）只在抛错时跳过，不校验字段。当前 `repository.listCompletedRoundsAfter` 必返回该字段，故属「上层已保证的不变量」；但 `writeSimilarityCursor` 未防 `undefined`，一旦上游契约漂移，会写入字面量 `"undefined"`；`readSimilarityCursor` 因 `Number.isFinite(NaN)=false` 把它读成 `null`，等价于「基线未建立」，每次入口都会重取基线（已实测：`setItem(k, undefined)` → 存 `"undefined"` → 读面 `null`）。归 @B06 或契约层处理，不阻断。
- **OBS-3 · `handleWaterfallEvent` 对非完成事件在链空闲时返回 `Promise.resolve()`。** `probe-edge.mjs` 实测 `isPromise=true`。行为正确（不建第二条路径），仅登记：`similarity-group` 在此函数里被显式忽略，与 `:690`「`similarity-group` 不触发全流重排」一致。
- **OBS-4 · 用例面 mtime 混杂。** `1041-*`、`689-http-sse-contract`、`1068-selection-wiring`、`689-document-reorder` 六件同一时刻 13:00:42 写入，`684-*` 四件 10:02—10:26 分散写入，说明整改分多单并行。本轮已按 I4 逐件列字节，未发现跨批次误改。
- **OBS-5 · 浏览器端到端仍缺本轮证据。** 682、1068 的浏览器专属断言（`677/682 簇默认展开`、`1068 普通后台刷新保位`）沿用 r13 结论「无当前候选 dist 的证明」。本轮未构建，不重复取证；M5 收口的技术出口以 `node --test` 与探针为准，浏览器证据归 B06 封面链一并补。
- **OBS-6 · 幂等 flush 会重复取同一批次（只读，不产生第二通知）。** `probe-dup.mjs`：同一画师连续两次空 `flush()` 得 `reads=[["since",2],["since",2]] notices=[1] cursor="2"`。`flushForArtist`（`similarity-session.js:253-292`）在待办与重放槽都空后仍按游标取一次批次；游标不前进时下一次入口再取同一段。`:692` 只要求「待办清空后再走普通游标路径」，未禁止重复取数；`consumedRounds` 保证不重复交付。属读放大而非第二条推进路径，仅登记，不指派批次。
