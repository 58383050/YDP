# B05 M5 整改 r10-b02：失败续跑绕过核证 / 补跑绕过去重

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」），见 §五项自证。

## 1. 缺陷与改法（逐条语义如何成立）

改动文件：`src/web/waterfall/similarity-session.js`（11516 B）、新增用例
`tests/unit/waterfall/1041-verify-retry.test.js`（3375 B）。`WaterfallPage.vue`、`stream-wiring.js`、
`src/server/` 未改动。

### 缺陷 1：核证失败被降级成「可应用」

原 `replayPending` 的 catch 分支写 `item.phase = 'view'`：核证抛错或非 `completed` 时，下一次重试直接走
`applyToViewers()` 应用视图，即使该轮从未被证实 `completed`。

改法（`similarity-session.js:59-98`）：

- 重试槽的语义收窄成两种互斥状态：`phase === 'view'` 只装「已核证 `completed`、仅视图未应用」的轮（带已核证
  `fact`）；其余一律按 `verify` 处理，**每次重试都重新 `fetchRound`**。
- 核证未通过（抛错或 `status !== 'completed'`）统一走 `requeueForVerify`（`:92-98`）：`attempts += 1`、强制
  `phase = 'verify'`、`delete item.fact`，然后只排退避重试，**不触碰视图**。
- 因此「未证实 `completed` 的轮」在代码里不存在可应用的路径：应用只可能发生在 `fact.status === 'completed'`
  之后（`:68-80`），核证失败分支在 `:68-71` 就 return，且 `requeueForVerify` 会删掉槽里的 `fact`（`:95`），
  下一次只可能重新核证。
- 保留 `view` 槽是为不破坏既有语义「视图失败重试不重复取轮」（`tests/unit/web/1068-selection-wiring.test.js:100`
  断言勾选变化只重放待办、不重复取已取过的轮）；`view` 槽里的 `fact` 只可能来自一次成功的 `completed` 核证
  （`:144`），不是核证失败的产物。

### 缺陷 2：补跑成功路径绕过已消费判定

原 `replayPending` 的 `view` 分支直接 `applyToViewers()` → `commitConsumption()`，不经
`consumedRounds`，同一轮重放会重复应用、重复通知、重复写游标。

改法（`similarity-session.js:73-88`）：重试槽核证通过后不再自己应用，而是把 `fact` 交给
`consumeCompletion()`——与首次消费（`:170`）、游标补取（`:189`）是同一条提交判定。三条路径共用：

- 范围判定 `isInScope`；
- 单次 flush 的 `attempted` 去重；
- **`consumedRounds` 唯一权威**：`:132-134` 已消费即 `return { consumed: false }`，不再应用、不再通知、不再写游标；
- `commitConsumption`（`:113-120`）仍是唯一提交点，写游标 + 通知 + 出队，且只在应用成功后到达（`:150`）。

未新增第二套「已消费」记录：`rg -n "consumedRounds" src/web/waterfall/similarity-session.js` 只有
`:19`（声明）、`:132-133`（读）、`:73`（注释指向）三处，没有并列集合。`pendingRefresh` 仍是「待处理槽」，
不是消费记录：`awaitingRetry` 只用于「本轮不再重复取」，提交时清槽（`:119`）。

## 2. 红态（实现改动前，实测输出）

```
✖ 1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始 (4.3964ms)
  AssertionError [ERR_ASSERTION]: 未证实 completed 的轮不得应用视图
  1 !== 0
✖ 1041 补跑成功与同轮重放共用已消费判定：应用/通知/游标各一次 (2.4658ms)
  AssertionError [ERR_ASSERTION]: 已消费的轮不得再次应用
  3 !== 2
ℹ tests 2 / pass 0 / fail 2
```

用例 ① 的 `1 !== 0` 正是缺陷 1（核证失败后仍应用了 1 次）；用例 ② 的 `3 !== 2` 正是缺陷 2（同轮应用第 3 次）。

## 3. 绿态（实测输出）

```
✔ 1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始 (4.0348ms)
✔ 1041 补跑成功与同轮重放共用已消费判定：应用/通知/游标各一次 (0.4981ms)
ℹ tests 2 / pass 2 / fail 0
```

本单直接覆盖的面（客户端会话全部用例）：

```
node --test "tests/unit/web/**/*.test.js" "tests/unit/waterfall/**/*.test.js"
ℹ tests 164 / pass 164 / fail 0 / skipped 0
node --test tests/unit/waterfall/1041-verify-retry.test.js
ℹ tests 2 / pass 2 / fail 0
```

单文件体积：`CODE_COUNT=0`（`similarity-session.js` 11516 B，新用例 3375 B）。

**仓内全量非全绿，但不是本单造成**（实测记录，不掩盖）：

- `node --test "tests/unit/**/*.test.js"` → `tests 601 / pass 597 / fail 3 / skipped 1`，失败为
  `681-comparator-production`、`683-runner-null`、`684-artist-settle`，全部 import
  `src/server/wiring/similarity.js`（该文件 mtime 2026/11/21 08:16:49，本单未触碰，`git diff` 为空）。
  本单只改 `src/web/waterfall/similarity-session.js`，三者与该文件无 import 关系
  （`rg -l "web/waterfall/similarity-session" tests/unit/similarity` 无命中）。
- `node --test "tests/integration/**/*.test.js"` → `tests 484 / pass 480 / fail 4`，失败为 684 生产监听四条，
  同为服务端相似域；`tests/integration/similarity/689-http-sse-contract.test.js` 当前报
  `SyntaxError: Identifier 'waterfall' has already been declared`（`:71` 与 `:152` 同名声明，并行整改单在改）。

按「不修无关 bug」：以上均属并行整改单范围（`src/server/`、该集成用例），本单未改、也未放宽其断言。

## 4. 两条变异红（仓外副本，各改一处）

副本：`%TEMP%\b02-mut-m1-*`、`%TEMP%\b02-mut-m2-*`（只复制 `similarity-session.js` /
`similarity-model.js` / `similarity-api.js` / 新用例，用例的 import 改为同目录）。

### 变异 ①：核证失败改回可应用（复刻原缺陷形态）

把 `:68-72` 的 `requeueForVerify(...)` 换成「标 `phase = 'view'` 并塞一个伪造 `completed` fact 后回槽」，
等价于原 `phase = 'view'` 降级：

```
✖ 1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始 (6.9302ms)
  AssertionError [ERR_ASSERTION]: 未证实 completed 的轮不得应用视图
  1 !== 0
ℹ tests 2 / pass 1 / fail 1
```

### 变异 ②：补跑绕过已消费判定

把 `:74-80` 的 `consumeCompletion({...})` 换成直接 `applyToViewers()` + `commitConsumption(...)`：

```
✖ 1041 补跑成功与同轮重放共用已消费判定：应用/通知/游标各一次 (3.3582ms)
  AssertionError [ERR_ASSERTION]: 已消费的轮不得再次应用
  3 !== 2
ℹ tests 2 / pass 1 / fail 1
```

两次变异各只打红对应用例，另一条保持绿——证明两条断言各自钉住一个缺陷，不是同一条断言的两种写法。

## 5. 五项自证

1. **功能完整**：缺陷 1、2 各有一条 seq 前缀用例（`1041-verify-retry.test.js` 两个 `test('1041 …')`），
   红→绿、两条变异红均有实际输出（§2—§4）。本单不新增 seq，只补 1041 既有义务段的证据缺口。
2. **模块化**：未新增 `extends`；`similarity-session.js` 仍只依赖 `similarity-model.js` /
   `similarity-api.js` 的导出函数（`:7-8`），未深引用内部路径；新增 `requeueForVerify` 是会话内部纯槽位操作，
   不导出；模块级可变状态仍只有 `createSimilaritySession` 闭包内的四个 Map 与三个标志，未新增全局持有者，
   `@state-holder` 登记面不变；文件 9501 B < 20000 B。
3. **禁止补丁套补丁**：没有新增并行实现或兼容层——`view`/`verify` 两个槽态是原有 `phase` 字段的既有语义
   （`phase` 早在原代码存在），改动是把「核证失败」从 `view` 挪回 `verify`，并删掉 `view` 分支里自己提交的
   旁路；提交判定仍只有 `consumeCompletion` 一处。
4. **禁止给不存在的东西加判定**：没有新增公开面（`requeueForVerify` 为内部函数，`createSimilaritySession`
   返回面未变）；`fact` 上不重复校验上层已保证的不变量（`status` 只在拿到事实处判一次）；没有不可达分支；
   没有「以后可能」的回退。`view` 槽保留有现存用例与生产语义支撑（不重复取轮），不是预留面。
5. **必须留下良好的修改空间**：改法集中在 `replayPending` 一个函数与新增 8 行 `requeueForVerify`；
   「已消费」这一事实仍只有 `consumedRounds` 一处表示，`commitConsumption` 仍是唯一提交点，没有把同一事实
   复制到新结构；后续调整重试策略只需动 `scheduleRetry`。
