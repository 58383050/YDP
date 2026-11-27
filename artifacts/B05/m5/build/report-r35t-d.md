# R35T-D 极窄整改：8 条「视图未应用 ⇒ 不通知」旧断言改写为权威口径

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。


对象：6 个既有用例文件的期望值。**本单对产品代码零写入**——`src/` 下最近一次写入是
`src/web/waterfall/similarity-session.js` 于 12:19:01（18,364 B，并行整改单 r35t-e 的
`dropRetry(...,'verify')`），早于本单任何一次写盘；`Get-ChildItem src -Recurse -File | ? LastWriteTime -gt <本单起>`
返回空。本单全部写入落在 6 个 `.test.js` 与本报告。

权威依据：

- `artifacts/B05/m5-plan.md:689`：「session 核对返回 `status==='completed'` 且动作时范围判据仍真 →
  调唯一 `consumeCompletion`：**先调 `notify({artistId,roundId,reordered,completedSeq})`（唯一提示事实；
  completedSeq 来自本次完成 GET 的核对返回，是 B08 条目唯一键；离页也执行）**，再向已挂载页发 `applied`」；
  同句「**无挂载页/刷新失败/未提交不回滚完成事实与 notify**（GET 未完成才不登记不通知）」。
- `artifacts/B05/m5-plan.md:692③`：「游标推进只有一个函数、一条规则（S-02）＝
  `advanceCursor(c, orderedUnread, resolvedRoundIds)`……**待办分支与实时 roundId 分支不直接赋值游标**」。
- `artifacts/B05/m5-plan.md:692④`：「`phase='view'` 只重放一次 `applied` 刷新；……成功的元素出队」。

三者的合成口径（本单全部 8 条按此改）：

1. 核证通过即交付通知，**与视图应用成败无关**；「视图未应用」只能由「视图应用次数」「该轮留在待重放槽」
   表达，不得由「通知数 0」兼任。
2. 游标只由批次走查（`advanceCursor`）推进，与通知、与视图成败均无关；原有用例里的游标断言原样保留。
3. 「只发一次」保留「只一次」，只把「第一次失败时 0 次」改为「第一次失败时 1 次、重试后仍 1 次」。

## 1 逐条改动

「原断言」一律取自派单时点的字节快照 `D:/tmp/b05m5-r22-20261121/`（6 文件大小与派单文本逐条相符：
11097 / 2690 / 19159 / 8745 / 5829 / 5222 B）。该目录已用 `sha256` 与 `D:/tmp/b05m5-r22-final-manifest.tsv`
核对（4/6 逐字节命中；`1041-apply-result` 与 `689-document-reorder` 两件在 r22 之后另有并行整改写入，
其原断言按 `report-r35t-d2.md` 的登记与本单实跑红态双向确认）。

### ① `tests/integration/similarity/689-http-sse-contract.test.js:186`

| 项 | 内容 |
|---|---|
| 原断言 | `:219` `assert.deepEqual(unwatchedNotified, [], '零订阅者不得提交完成事实');` |
| 原用例名 | `689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次` |
| 新断言 | `:219-223` `assert.deepEqual(unwatchedNotified.map((d) => d.roundId), [fact.roundId], '零订阅者仍交付完成通知恰一次（离页也执行，m5-plan:689）');` |
| 新用例名 | `689 零订阅者仍交付通知、不写游标；挂上订阅者后恰应用一次` |
| 依据 | `:689` notify 先于视图、离页也执行；`:692④` 无订阅者时视图槽保留、定时器暂停 |
| 保留不动 | `:218` `assert.deepEqual(unwatchedStorage.writes, [], '零订阅者不得写游标')`（`:692③` 游标只由批次走查推进，零订阅者不取批次） |
| 红态 | `AssertionError: 零订阅者不得提交完成事实`；`actual [{artistId:1, roundId:77, reordered:false, completedSeq:5}]` / `expected []` |
| 绿态 | `✔ 689 零订阅者仍交付通知、不写游标；挂上订阅者后恰应用一次` |

### ② `tests/unit/waterfall/1041-apply-result.test.js:7`（用例 1 的两条断言）

| 项 | 内容 |
|---|---|
| 原断言 | `:39` `assert.deepEqual(writes, [], '刷新失败不得写游标');`　`:40` `assert.deepEqual(notified, [], '未应用不得宣称完成');` |
| 原用例名 | `1041 视图应用返回 Promise<false>：不算消费，重试成功后才写游标与通知` |
| 新断言 | `:45` `assert.deepEqual(writes, [['similarity_cursor_7', '5']], '游标由批次走查推进到本轮完成序（:692③），与视图应用无关');`　`:46` `assert.deepEqual(notified.map((d) => d.roundId), [1], '视图未应用仍交付完成通知恰一次（离页也执行）');` |
| 新用例名 | `1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进` |
| 依据 | `:689` 视图失败不回滚 notify；`:692③` 游标由批次走查推进 |
| 夹具同步（必需） | `:19-23` `fetchSince` 由 `async () => ({rounds: [], nextCompletedSeq: 0})` 改为按 `listCompletedRoundsAfter` 契约返回该轮：`:692③` 要求游标经批次走查推进，夹具不返回未读行则游标无从推进。已实测：保留旧夹具时 `:45` 得 `actual []`，断言无法成立 |
| 保留不动 | `:44` `assert.ok(applied >= 1)`；`:49` `assert.equal(notified.length, 1)`；`:50` 游标仍 `'5'`（重试不重复推进） |
| 红态 | `AssertionError: 刷新失败不得写游标`；`actual [['similarity_cursor_7','5']]` / `expected []` |
| 绿态 | `✔ 1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进` |

### ③ `tests/unit/waterfall/1041-apply-result.test.js:53`（用例 2）

| 项 | 内容 |
|---|---|
| 原断言 | `:62` `assert.deepEqual(notified, []);`（用例名 `1041 视图应用抛错同样按失败处理`） |
| 新断言 | `:68` `assert.deepEqual(notified.map((d) => d.roundId), [2], '视图抛错仍交付完成通知恰一次');` |
| 新用例名 | `1041 视图应用抛错：完成事实仍交付一次` |
| 依据 | `:689`（视图抛错属「刷新失败」，不回滚 notify） |
| 红态 | `AssertionError: Expected values to be strictly deep-equal`；`actual [{artistId:7, roundId:2, reordered:false, completedSeq:6}]` / `expected []` |
| 绿态 | `✔ 1041 视图应用抛错：完成事实仍交付一次` |

### ④ `tests/unit/waterfall/1041-cursor-prefix.test.js:115`

| 项 | 内容 |
|---|---|
| 原断言 | `:133` `assert.deepEqual(notified, [], '应用失败不得宣称完成');`　`:134` `assert.equal(storage.getItem('similarity_cursor_7'), '0', '失败轮不推进游标');`　`:138` `assert.deepEqual(notified, [], '早轮未提交即停：后轮不得越过它交付（方案 §2.6 ②）');`　`:140` `assert.equal(..., '0', '缺口未补：游标停在缺口前');`　`:146` `assert.deepEqual(reloadNotified.map(...), [1, 2], '重载从游标 0 补取：缺口轮与后轮各交付一次');`　`:147` `assert.equal(..., '2', ...)` |
| 原用例名 | `1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次` |
| 新断言 | `:133` 通知 `[1]`；`:134` 游标 `'1'`（`:692③` 只由批次走查推进，不因视图失败冻结）；`:135` 新增 `state.applies === 1`（视图未应用＝应用次数 1 且该轮留在待重放槽）；`:139` 通知仍 `[1]`（早轮视图槽未重放成功，后轮不得越过）；`:141` 游标仍 `'1'`；`:147` 重载只补交 `[2]`；`:148` 游标 `'2'` |
| 新用例名 | `1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮` |
| 依据 | `:689` notify 前移＋视图失败不回滚；`:692③` 游标由批次走查推进；`:692④` view 槽保留、后轮不得越过、重载从同一游标补取 |
| 保留不动 | `:140` `assert.equal(server.fetched.includes(2), false, ...)`（后轮事件先重放早轮槽，不取后轮）——本单原样保留，已实测删掉该断言仍绿，故其非必需但属既有覆盖，不动 |
| 用例名锚点 | 保留 `单画师缺口` 前缀词：`artifacts/B05/review-m5/B05M5-build-second-r12.md:93` 的 I3 反证用 `--test-name-pattern=单画师缺口` 定点复现，改名不得断该锚点。已实测 `node --test --test-name-pattern="单画师缺口"` → `tests 1 / pass 1 / fail 0` |
| 红态 | `AssertionError: 后轮照常应用与通知`；`actual [1]` / `expected [1,2]`（把 `:133` 换回旧期望后的实跑） |
| 绿态 | `✔ 1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮` |

### ⑤ `tests/unit/waterfall/1041-verify-retry.test.js:79`

| 项 | 内容 |
|---|---|
| 原断言 | `:88` `assert.deepEqual(seen.notified, []);`　`:89` `assert.deepEqual(seen.writes, []);`（用例名 `…：应用/通知/游标各一次`） |
| 新断言 | `:88` 通知 `[2]`；`:89` `writes === [['similarity_cursor_7', '3']]`（`:692③`）；`:93` `applied() === 2`（视图失败那轮仍须被重放一次，`:692④`） |
| 新用例名 | `1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放` |
| 依据 | `:689` notify 前移＋视图失败不回滚；`:692③`；`:692④` view 槽只重放视图 |
| 夹具同步（必需） | `:12` `map` 预置 `similarity_cursor_7='0'`、`:22-33` `fetchSince` 按契约返回未读行：`:692③` 要求游标经批次走查推进 |
| `:99` 修正 | 原值 `2`（派单时字节），并行整改单曾误改为 `1`（迁就实现缺陷 `report-r35t-e`），本单恢复为 `2`。理由：`seen.applied()` 是累计计数，`:93` 已把计数推到 2，第三次入口不得再增也不得回退，故期望 2；原 `1` 与同用例 `:93` 互斥 |
| 红态 | `AssertionError: Expected values to be strictly deep-equal`；`actual [{artistId:7, roundId:2, reordered:true, completedSeq:3}]` / `expected []` |
| 绿态 | `✔ 1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放` |

### ⑥ `tests/unit/waterfall/1041-verify-retry.test.js:162`（S-03 视图失败）

| 项 | 内容 |
|---|---|
| 原断言 | `:182` `assert.deepEqual(env.notified, [], '视图未应用不得通知');` |
| 新断言 | `:182` `assert.deepEqual(env.notified.map((d) => d.roundId), [env.roundId], '视图未应用仍交付完成通知恰一次');` |
| 依据 | `:689`（离页也执行）＋`:692④`（S-03：视图失败立即登记同一重试定时器，恢复后由同一 `replayPending` 重放一次） |
| 保留不动 | `:181` `probe.timers.length === 1`；`:187` 通知仍 `[env.roundId]`；`:188` `appliedCalls === 2`；`:189` 游标 |
| 红态 | `AssertionError: 视图未应用不得通知`；`actual [{artistId:1, roundId:1, reordered:false, completedSeq:1}]` / `expected []` |
| 绿态 | `✔ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付` |

### ⑦ `tests/unit/web/1068-selection-wiring.test.js:32`

| 项 | 内容 |
|---|---|
| 原断言 | `:58` `assert.deepEqual(notified, [], '未接视图时不发完成通知');` |
| 新断言 | `:60` 通知 `[10]`（恰一次）；另加 `:61` `assert.equal(applied, 0, '视图未应用：应用次数为 0')`、`:71` `assert.equal(applied, 3, ...)`（待重放槽在视图接上后被重放（10），再加 11、21） |
| 依据 | `:689` notify 与视图订阅解耦；`:692④` 无订阅者时视图槽保留，下次 mount 的 flush 重放 |
| 说明 | 按派单「视图未应用只体现在『视图应用次数 0／无挂载页』与『该轮留在待重放队列』上」：新增的 `applied` 计数是这两件事的可观测载体，不是新判定 |
| 保留不动 | `:59` `storage.writes === []`；`:72` 补取范围 `[1,2]`；`:74-78` 游标 |
| 红态 | `AssertionError: 未接视图时不发完成通知`；`actual [{artistId:1, roundId:10, reordered:false, completedSeq:10}]` / `expected []` |
| 绿态 | `✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]` |

### ⑧ `tests/unit/web/689-document-reorder.test.js:91`

| 项 | 内容 |
|---|---|
| 原断言 | `:103` `assert.equal(notified.length, 0, '未应用成功不得发完成通知');` |
| 原用例名 | `689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实` |
| 新断言 | `:104` `assert.equal(notified.length, 1, '视图未应用不阻断通知，该轮恰通知一次');` |
| 新用例名 | `689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实` |
| 依据 | 派单「保留『只一次』，把『第一次失败时 0 次』改为『第一次失败时 1 次、重试后仍 1 次』」；`:689` |
| 保留不动 | `:103` `attempts === 1`；`:107-109` 重试后 `attempts === 2`、`notified.length === 1`、`reordered === true`；`:112` 再进同一轮仍 `1` |
| 未改 | `:15`、`:71` 的 `getItem: () => '0'` 是派单前的既有字节（并行单 r35t-d1 写入）。本单实测把它换回 `null` 仍 5/5 绿，故不属必需；按「其余只读」不擅动 |
| 红态 | `AssertionError: 未应用成功不得发完成通知`；`1 !== 0` |
| 绿态 | `✔ 689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实` |

## 2 红态复现方法（可重跑）

红态不是靠改回旧断言文本贴出来的「看起来对」，而是**把每条新断言逐条换回其原断言文本**（即派单时点的旧契约），
再跑同一命令。装置：`D:/tmp/r35t-d/mk-red.cjs`（读 6 文件 → 按 8 组 `原断言 → 新断言` 逆替换 → 跑
`node --test <6 文件>` → `finally` 无条件写回原字节并逐文件比对恢复）。

```text
$ node D:/tmp/r35t-d/mk-red.cjs
✖ 689 零订阅者仍交付通知、不写游标；挂上订阅者后恰应用一次
✖ 1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进
✖ 1041 视图应用抛错：完成事实仍交付一次
✖ 1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮
✖ 1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放
✖ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付
✖ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]
✖ 689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实
ℹ tests 23
ℹ pass 15
ℹ fail 8
restored
```

8 条红点与派单列出的 8 条失败点逐条对应（`689-http-sse-contract:186`、`1041-apply-result:7`、`:53`、
`1041-cursor-prefix:115`、`1041-verify-retry:79`、`:162`、`1068-selection-wiring:32`、`689-document-reorder:91`）。

## 3 绿态（逐文件，6 文件 23/23）

```text
$ node --test tests/integration/similarity/689-http-sse-contract.test.js \
    tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-cursor-prefix.test.js \
    tests/unit/waterfall/1041-verify-retry.test.js \
    tests/unit/web/1068-selection-wiring.test.js tests/unit/web/689-document-reorder.test.js
✔ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情
✔ 689 零订阅者仍交付通知、不写游标；挂上订阅者后恰应用一次
✔ 1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进
✔ 1041 视图应用抛错：完成事实仍交付一次
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
✔ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮
✔ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
✔ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮
✔ 1041 S-02 待办交付不推水位：在途空快照之后仍交付更小序号的轮
✔ 1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始
✔ 1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放
✔ 1041 S-03 首次核证失败即登记定时器，恢复后自动交付
✔ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付
✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]
✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次
✔ 689 轮级 reordered=true → 通知一次、载荷 true
✔ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02）
✔ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现）
✔ 689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实
✔ 689 轮事实缺 reordered（null）→ false，不猜
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
```

## 4 全量 `node --test`

```text
$ node --test
ℹ tests 1321
ℹ suites 0
ℹ pass 1320
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

连续 3 次全量复跑：`1320 pass / 0 fail / 1 skipped` × 2，另 1 次 `1319 pass / 1 fail`。
唯一一次 fail 落在 `tests/integration/server/drive-single-holder.test.js`（`/api/exit` 子进程排空超时），
单独复跑该文件 `tests 2 / pass 2 / fail 0`。该文件不在本单 6 文件内、本单未触碰服务端与 `/api/exit`，
属 `report-r35-baseline.md` §3 已登记的负载下进程退出计时观察项。

## 5 改动面与体积

本单写入 6 个文件，均 ≤ 20000 B：

| 文件 | 字节 |
|---|---|
| `tests/integration/similarity/689-http-sse-contract.test.js` | 11,193 |
| `tests/unit/waterfall/1041-apply-result.test.js` | 3,399 |
| `tests/unit/waterfall/1041-cursor-prefix.test.js` | 19,379 |
| `tests/unit/waterfall/1041-verify-retry.test.js` | 9,156 |
| `tests/unit/web/1068-selection-wiring.test.js` | 6,192 |
| `tests/unit/web/689-document-reorder.test.js` | 5,340 |

```powershell
$ext=('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html')
Get-ChildItem src,tests -Recurse -File | ? { $ext -contains $_.Extension -and $_.Length -gt 20000 }
=> CODE_COUNT=0
```

全文件口径 `>20000` 仅 2 件，均为已登记数据文件、非钩子覆盖后缀：`src/server/pinyin-table.json`（266,981 B）、
`src/server/tag-cn.json`（388,749 B）。

**本单产品代码零写入**：本单只写 6 个 `.test.js` 与本报告。`src/web/waterfall/similarity-session.js`
最近一次写入是 12:19:01 的并行整改单 r35t-e（`dropRetry(...,'verify')`，修「判重命中误删 view 槽」），
早于本单首次写盘；本单全程未碰 `src/`。

## 6 gate（四校验器）

```text
$ node tools/verify-batch-plan.mjs      -> PASS V1–V7
$ node tools/verify-schedule.mjs        -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 -> PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         -> PASS ZERO-READER keys=1200
```

## 7 对照最高要求 2—5 的自证

1. **功能完整**：8 条逐条有「原断言 → 新断言 → 依据 → 红态实跑 → 绿态实跑」（§1）；8 条红态在 §2
   一次命令内全部复现，与派单失败点逐条对应；seq 覆盖未变（6 文件仍只归属 `689`／`1041`／`1068`，
   无新增、无丢失）。本单只改期望，不主张任何新增功能。
2. **模块化**：未新增 `extends`、未新增模块级可变状态、未新增跨模块 import、未新增公开面；6 个用例
   仍只 import 各自被测模块的既有导出，脱离 UI 可跑；6 文件均 ≤ 20 KB。新增的 `applied`／`appliedCalls`
   计数是 `test` 体内的局部变量，不是模块级状态。
3. **禁止补丁套补丁**：没有为让旧断言继续通过而在产品侧加旁路、兼容层或覆写；「视图未应用」仍由
   产品唯一实现（`consumeRound` 的 `unmounted`／`failed` → view 槽）承载，用例只观测它。产品代码零改动，
   不存在第二个权威实现。
4. **禁止给不存在的东西加判定**：新增断言全部指向产品既有可观测事实（`notify` 载荷、`setItem` 写入、
   `subscribeApplied` 回调计数、`pendingRefresh` 重放次数），没有新增分支、没有为「以后可能」留回退；
   删除的两处夹具差异经实测确认非必需（`689-document-reorder` 的 `getItem`）或必需（`1041-apply-result`
   的 `fetchSince`，附实测反证），未做无据改动。
5. **必须留下良好的修改空间**：同一事实只在一处表示——「通知次数」只在 `notified` 一处断言，
   「视图未应用」只在 `applied`／重放次数一处断言，不再由「通知数 0」兼任两义；游标断言与通知断言
   互不牵连（`:692③`）。用例名保留 `单画师缺口` 等既有检索锚点，I3 反证可继续定点复现。
