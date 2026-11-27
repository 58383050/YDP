# report-r35t-d2 — 四文件断言改写逐行记账

基线：`git diff` 对这四文件无输出——`git status --porcelain` 显示四者均为未跟踪（`?? tests/unit/waterfall/`、`?? tests/integration/similarity/`），无 git 基线可比。改用仓库内既有基线副本 `.tmp-mutation/tests/...`（三文件）逐行比对；`1041-cursor-prefix.test.js` 无任何基线副本，其原断言以旧用例名与 `report-r35t-b.md:224` 登记的旧断言清单为准。

| 文件:行 | 原断言 | 新断言 | 依据 | 复跑结果 |
|---|---|---|---|---|
| `tests/unit/waterfall/1041-apply-result.test.js:7`（基线同号） | `test('1041 视图应用返回 Promise<false>：不算消费，重试成功后才写游标与通知', …)` | `test('1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进', …)` | `m5-plan.md:689`（核证通过即 `notify`，离页也执行；视图应用只决定已挂载页是否回顶）＋`:692③`（游标只经 `advanceCursor` 由批次走查推进） | 通过（本文件 2/2） |
| `tests/unit/waterfall/1041-apply-result.test.js:45`（基线 `:38`） | `assert.deepEqual(writes, [], '刷新失败不得写游标')`；`assert.deepEqual(notified, [], '未应用不得宣称完成')`（基线 `:39`） | `assert.deepEqual(writes, [['similarity_cursor_7', '5']], '游标由批次走查推进到本轮完成序（:692③），与视图应用无关')`；`assert.deepEqual(notified.map((detail) => detail.roundId), [1], '视图未应用仍交付完成通知恰一次（离页也执行）')`（`:46`） | `m5-plan.md:689`（视图失败不回滚完成事实与 notify）＋`:692③`（游标由批次走查推进）；夹具 `:19-23` 改为按 `listCompletedRoundsAfter` 契约返回未读行 | 通过（本文件 2/2） |
| `tests/unit/waterfall/1041-cursor-prefix.test.js:115`（原用例名 `1041 视图应用失败不阻塞交付：两轮各通知一次，游标按批次走查推进`） | 用例体内「视图应用失败」分支按旧契约断言「视图未应用＝未提交」：游标不推进、后轮不得越过 | 用例改名为 `1041 视图失败的那轮留在待重放槽：后轮不越过，视图恢复后补交`；`assert.deepEqual(notified.map((detail) => detail.roundId), [1], '视图未应用仍交付完成通知恰一次（离页也执行）')`（`:133`）、`assert.equal(storage.getItem('similarity_cursor_7'), '1', '游标只由批次走查推进（:692③），不因视图失败冻结')`（`:134`）、`assert.equal(server.fetched.includes(2), false, '后轮事件先重放早轮槽，不取后轮')`（`:140`）、`assert.deepEqual(reloadNotified.map((detail) => detail.roundId), [2], '重载从游标 1 补取：只补交未交付的后轮')`（`:147`） | `m5-plan.md:689`（notify 先于视图、视图失败不回滚）＋`:692④`（view 槽按队首重放、失败即停，后轮不得越过） | 通过（本文件 8/8） |
| `tests/unit/waterfall/1041-verify-retry.test.js:79`（基线 `:64`） | `assert.deepEqual(seen.notified, [])`（基线 `:73`）；`assert.deepEqual(seen.writes, [])`（基线 `:74`）；用例名 `…：应用/通知/游标各一次` | `assert.deepEqual(seen.notified.map((detail) => detail.roundId), [2], '视图未应用仍交付完成通知恰一次（离页也执行）')`（`:88`）；`assert.deepEqual(seen.writes, [['similarity_cursor_7', '3']], '游标由批次走查推进（:692③），与视图应用无关')`（`:89`）；用例名 `…：通知/游标各一次，视图按真实结果重放` | `m5-plan.md:689`（notify 前移）＋`:692③`＋`:692④`（view 槽只重放视图、不再回 `consumeRound`）；夹具 `setup()` `:12`、`:24-33` 补已建立水位 0 与 `fetchSince` 契约 | **失败 1 条**：`:99` `assert.equal(seen.applied(), 1, '已消费的轮不得再次应用')` 实测 `actual 2 / expected 1` |
| `tests/unit/waterfall/1041-verify-retry.test.js:162`（基线无此用例，新增） | 无（新增用例） | 新增 `test('1041 S-03 首次视图失败即登记定时器，恢复后自动交付')`；断言 `probe.timers.length === 1`（`:181`）、`notified.map(roundId) === [env.roundId]`（`:182`、`:187`）、`appliedCalls === 2`（`:188`）、`values.get('similarity_cursor_1') === String(env.roundId)`（`:189`） | `m5-plan.md:689`／`:692④`（S-03：首个视图失败立即启动该画师唯一定时器，恢复后由同一 `replayPending` 重放一次；不依赖后续 SSE／重连／选择变更／重新挂载） | 通过（`:162` 用例绿；本文件整体仍因 `:79` 的 `:99` 断言 1 fail） |
| `tests/integration/similarity/689-http-sse-contract.test.js:186`（基线 `:185`） | `test('689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次')`；`assert.deepEqual(unwatchedNotified, [], '零订阅者不得提交完成事实')`（基线 `:213`） | `test('689 零订阅者仍交付通知、不写游标；挂上订阅者后恰应用一次')`；`assert.deepEqual(unwatchedNotified.map((detail) => detail.roundId), [fact.roundId], '零订阅者仍交付完成通知恰一次（离页也执行，m5-plan:689）')`（`:219-223`） | `m5-plan.md:689`（notify 与视图订阅解耦，离页也执行）；`assert.deepEqual(unwatchedStorage.writes, [], '零订阅者不得写游标')`（`:218`）保留不动 | 通过（本文件 2/2） |

## 四文件复跑统计

```text
$ node --test tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/unit/waterfall/1041-verify-retry.test.js tests/integration/similarity/689-http-sse-contract.test.js
ℹ tests 16
ℹ suites 0
ℹ pass 15
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

唯一 fail：`tests/unit/waterfall/1041-verify-retry.test.js:79` → `:99` `assert.equal(seen.applied(), 1, '已消费的轮不得再次应用')`，`actual 2 / expected 1`。

**是否触及产品代码：否。** 本单只改四个 `.test.js`；断言改的是用例观测面，`src/` 无本单写入。

**是否还有断言把「视图未应用」写成「不通知」：无。** 现存 `notified === []` 只有两处，均属「核证未通过」而非「视图未应用」：`1041-verify-retry.test.js:67`（`:66` 同段断言 `applied() === 0`）与 `:148`（`未证实完成不得通知`）。

## 两条取数注记

- `1041-cursor-prefix.test.js:115` 的原用例名取自本会话 12:03 版本实测；该文件于 12:17:31 被并发改写，`:115` 现为 `1041 视图失败的那轮留在待重放槽：后轮不越过，视图恢复后补交`（19358 B）。
- `src/web/waterfall/similarity-session.js` 于 12:19:01 被并发改写（18155 → 18364 B，SHA-256 `EE212D71…5D1BFA`），不在本单四个 `.test.js` 改动集内；上表 `:79` 那条 fail（`:99`，`actual 2 / expected 1`）在该次改写后复跑 3 次稳定复现。
