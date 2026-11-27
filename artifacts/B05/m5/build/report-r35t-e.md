# report-r35t-e · 判重命中误删 view 槽

## 根因

`src/web/waterfall/similarity-session.js` 的 `consumeRound` 入口在命中本会话判重账
`consumedRounds` 时，调用 `dropRetry(artistId, roundId)`。该函数无差别按 `roundId` 过滤，
把该轮**所有**待重放槽一起删掉，含 `phase:'view'`。

复现路径（与派单一致，实测）：视图返回 `false` → `consumeRound:194` 通知后登记 `phase:'view'` 槽
→ 同一次 flush 继续走游标批次（`:692` ②）→ 同一轮被再次遇到 → `seen` 命中 → `dropRetry`
把 view 槽一并删掉 → 5 秒后定时器唤醒时 `drainRefresh` 只见空槽，该轮视图永不重放。

`phase:'view'` 的语义是「事实已交付、视图未应用」，它与「核证未过」的 `verify` 槽是两件事：
判重命中只说明不必再核证，不说明视图已经应用过。

## 改法

一处改动，`dropRetry` 增加可选 `phase` 参数；判重命中只出 `verify` 槽。

- `src/web/waterfall/similarity-session.js:94-102`：`dropRetry(artistId, roundId, phase = null)`，
  `phase == null` 保持原语义（删该轮全部槽），否则只删 `phase` 相同的槽。
- `src/web/waterfall/similarity-session.js:173-176`：`seen` 命中改调 `dropRetry(artistId, roundId, 'verify')`。

未新增第二张表、未新增重放函数、未改 `drainRefresh` 职责：view 槽重放成功后仍由
`drainRefresh` 自己调 `dropRetry(artistId, item.roundId)` 出槽（`:125`），走的是 `phase == null` 原路径。

## 红态 → 绿态

新用例 `tests/unit/waterfall/689-notify-before-view.test.js:147`
（`689 视图失败后同轮被游标再次遇到：view 槽保留，定时器唤醒后重放一次、通知仍一条`）。

红（改前，`node --test tests/unit/waterfall/689-notify-before-view.test.js`）：

```
✖ 689 视图失败后同轮被游标再次遇到：view 槽保留，定时器唤醒后重放一次、通知仍一条 (1.8657ms)
  AssertionError [ERR_ASSERTION]: 定时器唤醒后视图重放一次
  1 !== 2
    at TestContext.<anonymous> (tests/unit/waterfall/689-notify-before-view.test.js:166:12)
```

绿（改后，同一命令）：

```
✔ 689 view-ok：notify 早于 applied
✔ 689 无订阅者：notify 仍交付一次，且不启动任何定时器
✔ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知
✔ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大
✔ 689 视图失败后同轮被游标再次遇到：view 槽保留，定时器唤醒后重放一次、通知仍一条
tests 5 / pass 5 / fail 0
```

`1041-verify-retry.test.js` 的两条原红（`:79`、`:162`）：

| 用例 | 改前 | 改后 |
|---|---|---|
| `:162` S-03 首次视图失败即登记定时器 | ✖ `:188` 视图重放一次后提交 `1 !== 2` | ✔ |
| `:79` 补跑成功与同轮重放 | ✖ `:93` 视图失败的那一轮仍须被重放一次 `1 !== 2` | ✔ `:93`；余 `:99` 见下 |

## 未修项：`1041-verify-retry.test.js:99` 是已被本 bug 掩盖的过期断言（需主控裁决）

`:79` 用例改后在 `:99` 失败：

```
✖ 1041 补跑成功与同轮重放共用已消费判定
  AssertionError: 已消费的轮不得再次应用
  2 !== 1
    at tests/unit/waterfall/1041-verify-retry.test.js:99:10
```

该断言与同用例 `:93`（`assert.equal(seen.applied(), 2, '视图失败的那一轮仍须被重放一次（:692④ view 槽）')`）
互斥：`seen.applied()` 是**累计**计数，`:92` 的补跑已把计数推到 2，第三次
`handleWaterfallEvent` 之后计数不可能回落到 1，除非删掉 `:93` 要求的重放。
`:99` 表达的是「单次调用新增 0 次应用」，写成累计断言即为错位；改前它之所以「通过」，
正是因为本 bug 让重放从未发生（累计恰好停在 1）。

不在本单可写范围（`tests/unit/waterfall/1041-verify-retry.test.js` 只读），未改。建议改法二选一：

1. 把 `:99` 改为增量断言：记录 `:98` 调用前的计数，断言调用后计数不变；
2. 或把 `:99` 的期望值改为 `2` 并改写提示语（「已消费的轮不得**新增**应用」）。

同批已由 `report-r35t-d1.md:170-175` 登记、同样受本 bug 掩盖的还有
`1041-apply-result.test.js:45`、`:68`、`1041-cursor-prefix.test.js:133`、
`689-http-sse-contract.test.js:219`；本单复跑这几件均全绿（见下），未发现新缺口。

## 复跑

```
node --test tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-cursor-prefix.test.js \
  tests/unit/waterfall/1041-complete-once.test.js tests/unit/waterfall/684-retry-slot.test.js \
  tests/unit/waterfall/similarity-session.test.js
tests 17 / pass 17 / fail 0
```

```
node --test
tests 1321 / pass 1319 / fail 1 / skipped 1
```

唯一 fail 即上文 `1041-verify-retry.test.js:99`。

## 文件字节数

| 文件 | 字节 | 距 20000 B |
|---|---|---|
| `src/web/waterfall/similarity-session.js` | 18364 | 1636 |
| `tests/unit/waterfall/689-notify-before-view.test.js` | 7167 | 12833 |

`similarity-session.js` 由 18155 B 增至 18364 B（+209 B，其中 47 B 是 `dropRetry` 注释）。
**余量已从约 1.8 KB 降到 1636 B**：该文件下一次任何新增逻辑前必须先按功能边界拆分
（`drainRefresh` 重放 / 游标批次走查 / 待办核证 是三条现成的切分线），不得压缩或靠单行挤字。

## 对照最高要求 2—5 的自证

- **第 2 条（模块化）**：未新增 `extends`、未新增模块级可变状态、未新增跨模块 import、
  未新增公开面（`dropRetry` 是模块内函数，新增参数带默认值，既有三个调用点语义不变）；
  用例仍只 import `createSimilaritySession`，脱离 UI 可跑；两文件均 ≤ 20 KB。
  单一职责未被稀释：`dropRetry` 仍是「出待重放槽」的唯一实现，只是收窄了出槽范围。
- **第 3 条（不套补丁）**：没有新建重放函数、没有在 `drainRefresh` 里加兼容分支、
  没有在 `flushForArtist` 里补第二遍；修法落回既有职责，view 槽的出入仍只有
  `queueForRetry` / `dropRetry` 两处。
- **第 4 条（不给不存在的东西加判定）**：`phase` 参数不是「以后可能」的钩子——
  `dropRetry` 共三处调用（`:125` 重放成功出槽、`:195` 消费提交后出槽、`:174` 判重命中），
  只有判重命中这一处需要区分 phase，其余两处保持全删；没有新增不可达分支，
  没有为上层已保证的不变量（`consumedRounds` 判重）再加一层校验。
- **第 5 条（修改空间）**：槽的 phase 语义只在一处定义（`queueForRetry:84-88` 与
  `dropRetry` 的 `phase` 过滤），没有第二处再解释「view 槽该不该删」；
  改一处 `dropRetry` 调用即可回滚本修法，不牵动游标推进与通知路径。
