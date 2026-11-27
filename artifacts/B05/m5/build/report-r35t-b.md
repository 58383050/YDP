# R35T-B 通知与视图解耦（一个函数的三段顺序）

## 判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）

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

## 权威依据

- `m5-plan.md:689`：核证通过且范围仍真 ⇒ 先调 `notify(...)`（离页也执行），再向已挂载页发 `applied`。
- `m5-plan.md:692④`：无挂载订阅者时定时器暂停、列表保留。

## 断言改写（原 → 新 → 依据）

| 位置 | 原断言 | 新断言 | 依据 |
|---|---|---|---|
| `tests/unit/waterfall/similarity-session.test.js`（688 零订阅者，原 :79 起） | 用例名「零订阅者不推进游标…不写游标、不发通知」；`assert.equal(notified.length, 0)`（原 :103），注释「没人应用就不发完成通知」 | 用例名「零订阅者仍交付通知：视图留在待重放队列，不写游标、不启动定时器」；`assert.deepEqual(notified.map(d => d.roundId), [4])`，游标仍 `'0'`、`appliedCalls` 仍 0；挂载后 `[4, 5]`（离页那轮不重复通知） | `m5-plan.md:689` 通知离页也执行；`:692④` 视图暂停、列表保留 |
| 同上（挂载后） | `assert.equal(notified.length, 2)`（原 :114，不区分哪两轮） | `assert.deepEqual(notified.map(d => d.roundId), [4, 5])`（第 4 轮离页时已通知，挂载后只补视图、不重复通知） | 同上 |
| `tests/unit/waterfall/689-notify-before-view.test.js`（新增） | —（原无：旧实现把「离页不通知」当期望，且 notify 在 applied 之后） | 三条：view-ok `calls = ['GET:1','notify:1','applied']`；无订阅者 `notices = [1]` 且 `timers = []`；视图失败 `notices = [1]`、`timers[0].ms = 5000`、重放后仍 `notices = [1]` | `m5-plan.md:689` / `:692④` |

## 红态（用例先改、实现未改）

```
$ node --test "tests/unit/waterfall/689-notify-before-view.test.js" "tests/unit/waterfall/similarity-session.test.js"
✖ 689 view-ok：notify 早于 applied (16.1181ms)
✖ 689 无订阅者：notify 仍交付一次，且不启动任何定时器 (1.5433ms)
✖ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知 (2.6682ms)
✔ 688 同一轮只消费一次（SSE 与补取两路同过一登记） (4.7812ms)
✔ 689/1041 reordered 只影响通知文本语义（payload 载荷一致） (0.6402ms)
✔ 1068 无关画师完成不消费（范围判据） (0.5428ms)
✖ 688 零订阅者仍交付通知：视图留在待重放队列，不写游标、不启动定时器 (8.5645ms)
ℹ tests 7
ℹ pass 3
ℹ fail 4
```

失败原因与 r13 探针一致：`calls` 为 `['GET:1','applied','notify:1']`（顺序反）、视图失败时 `notices` 为空、无订阅者时 `notices` 为空。

## 实现改动

三处改动都在 `src/web/waterfall/similarity-session.js`（当前 18,155 B / 352 行），未改导出面，
未改 `similarity-model.js`／`similarity-api.js`。

改前／改后的取法：每处都只把**该处**换回旧写法、其余保持当前候选，经 `registerHooks` 把
`similarity-session.js` 解析到该变体（`data:` URL），跑 `node --test tests/unit/waterfall/689-notify-before-view.test.js`。
仓库内文件全程未改，候选始终是 18,155 B 的绿态版本。

### 改动 1 · notify 前移到视图应用之前，`consumedRounds` 同步写

- 文件:行：`src/web/waterfall/similarity-session.js:188—194`
  - `:188—190` 判重账先写（`consumedRounds.set(artistId, nextSeen)`），`:191` 出重试槽，`:193` `notify?.(...)`，
    `:194` 才 `await applyToViewers()`。故「通知已发」与「本会话已消费」在同一次调用内成立。
  - 对应 `m5-plan.md:689`「先调 `notify(...)`（离页也执行），再向已挂载页发 `applied`」。
- 用例名：`689 view-ok：notify 早于 applied`（`tests/unit/waterfall/689-notify-before-view.test.js:61`）、
  `689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知`（同文件 `:85`）。
- 改前实测（`:193`／`:194` 互换，即先 `applied` 后 `notify`）：

  ```text
  ✖ 689 view-ok：notify 早于 applied
    actual:   [ 'GET:1', 'applied', 'notify:1' ]
    expected: [ 'GET:1', 'notify:1', 'applied' ]
  ✖ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知
    actual:   [ 'GET:1', 'applied', 'notify:1' ]
    expected: [ 'GET:1', 'notify:1', 'applied' ]
  ℹ tests 4 / pass 2 / fail 2
  ```

- 改后实测：见下「绿态汇总」`4/4 pass`（`calls = ['GET:1','notify:1','applied']`）。

**`consumedRounds` 同步写这一半单独可测**：只把 `:190` 的 `consumedRounds.set(...)` 挪到
`applyToViewers()` 之后（notify 仍在视图之前），`689 离页两轮完成` 立刻红：

```text
✖ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大
  AssertionError: 离页两轮各通知一次
  actual:   [ 4 ]
  expected: [ 4, 5 ]
ℹ tests 4 / pass 3 / fail 1
```

原因：离页时 `applyToViewers()` 返回 `'unmounted'`，若判重账在它之后才写，第二轮进 `drainPending`
时仍未被判重命中，于是两轮都走完 `consumeRound` 的完整路径——`notify` 只能交付一次的顺序假设被破坏，
待办队列的去重与 `'skipped'` 短路同时失效。故「notify 先于视图」与「判重账先于 notify」必须同批成立，
两者由 `:188—194` 这一段唯一表达。

### 改动 2 · `drainRefresh` 的 view 槽不再走 `consumeRound`，循环推进到空／失败／暂停

- 文件:行：`src/web/waterfall/similarity-session.js:113—144`，view 分支 `:118—128`。
  - `:118—123`：`phase === 'view'` 只调 `applyToViewers()`，成功即 `dropRetry` 后 `continue`。
  - `:124`：`'unmounted'` → `return 'paused'`；`:125—127`：真失败才 `queueForRetry` ＋ `scheduleHead` ＋ `return 'failed'`。
  - 旧实现对该槽调 `consumeRound(..., { fact })`；该轮已在 `consumedRounds`，`consumeRound:169—171` 立即
    `'skipped'` 返回，视图一次都不应用，且一次只推一个槽。
- 用例名：`689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大`（同文件 `:108`）、
  `689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知`（同文件 `:85`）。
- 改前实测（view 分支换回 `consumeRound` 一次即返回）：

  ```text
  ✖ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知
    AssertionError: 重放不再核证
    actual:   [ 'GET:1', 'notify:1', 'applied' ]
    expected: [ 'GET:1', 'notify:1', 'applied', 'applied' ]
  ✖ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大
    AssertionError: 两次视图应用都发生
    actual: 0 / expected: 2
  ℹ tests 4 / pass 2 / fail 2
  ```

- 改后实测：见下「绿态汇总」（第二次 `applied` 发生、离页两轮 `applied = 2`）。

### 改动 3 · 无订阅者（`'unmounted'`）只留 view 槽，不启动定时器

- 文件:行：`src/web/waterfall/similarity-session.js:196—202`
  - `:196—198` 只有 `applied === 'failed'` 才 `queueForRetry` ＋ `scheduleHead`。
  - `:199—201` `'unmounted'` 只 `queueForRetry`（带 `fact` 转 view 槽）并 `return 'paused'`，不调 `scheduleHead`；
    `applyToViewers:48—49` 在零订阅者时直接返回 `'unmounted'`，不把「没人接」当失败。
- 用例名：`689 无订阅者：notify 仍交付一次，且不启动任何定时器`（同文件 `:73`）、
  `689 离页两轮完成`（同文件 `:108`，断言 `timers = []`）。
- 改前实测（在 `:200` 后补 `scheduleHead(artistId);`）：

  ```text
  ✖ 689 无订阅者：notify 仍交付一次，且不启动任何定时器
    actual:   [ { ms: 5000, unref: [Function: unref], fn: [Function (anonymous)] } ]
    expected: []
  ✖ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大
    AssertionError: 无订阅者不排定时器
    actual: [ {ms:5000…}, {ms:5000…} ] / expected: []
  ℹ tests 4 / pass 2 / fail 2
  ```

- 改后实测：见下「绿态汇总」（两条用例的 `timers` 均为 `[]`）。

## 离页两轮 drain：为什么 view 槽要循环、verify 槽不参与

`flushForArtist` 的第 ② 步（`similarity-session.js:254`）在取批次之前先 `await drainRefresh(artistId)`，
`drainRefresh`（`:113—144`）对**同一画师的待重放列表**按队首顺序推进，每轮三选一：

| 槽类型 | 本轮动作 | 成功 | 无订阅者 | 真失败 |
|---|---|---|---|---|
| `view`（`fact` 已带，已核证、已通知） | 只 `applyToViewers()`，**不重取、不再走 `consumeRound`** | `dropRetry` 后 `continue` → 推进下一槽 | `return 'paused'`（槽保留、不排定时器） | `queueForRetry` ＋ `scheduleHead` ＋ `return 'failed'` |
| `verify`（核证未过） | 本次只 `fetchRound` 一次 | 交 `consumeRound` | — | `return 'failed'`，停 |

**为什么 view 槽必须循环到空**：离页期间可能积压多轮（用例 `689 离页两轮完成` 就是 4、5 两轮）。
每轮在离页时已 notify、已进 `consumedRounds`，只剩「已挂载页回顶」这一件事没做。若一次 flush 只重放队首一槽，
回挂后第二次视图应用永远不发生（实测 `actual: 0 / expected: 2`，见改动 2 的改前块）。
循环的终止条件只有三个，且都由既有槽状态决定：列表空（`'empty'`）、离开范围（`'aborted'`）、
视图未挂载（`'paused'`）或真失败（`'failed'`）。

**为什么 view 槽不能再走 `consumeRound`**：`consumeRound:168—172` 先查 `consumedRounds`，命中即
`dropRetry` 并返回 `'skipped'`——该轮在离页时已登记，所以这条路径必然短路，视图一次都不会应用。
判重账是对的（同一轮不得二次通知），错的只是「用判重账当视图重放入口」；故 view 槽只调用视图出口，
不碰核证、不碰判重账、不碰游标。

**为什么 verify 槽不参与 drain 循环**：verify 槽意味着该轮**还没核证通过**，此时既没有通知、也没有进
`consumedRounds`。它的重试节奏由 `scheduleRetry` 的退避（`min(5000 × 2^attempts, 60000)`，`:149`）唯一决定。
若让 drain 在 verify 槽上继续循环，一次 flush 会连续重取同一轮，等于取消退避、变成忙等；
故 `:140—142` 的判据是「`consumeRound` 返回非 `consumed`/`skipped` 即停」＋「该槽仍在队首（`headOf(...)?.roundId === item.roundId`）即停」——
核证成功但视图失败时该槽已转成 `view` 留在队首，交由定时器下一轮再推。

**批次走查是否被拖住**：不会。`:255` 只在 `'failed'/'aborted'` 时返回；`:260` 把 `'paused'` 与「游标未建立」
一起作为「不取批次」的条件——事实管道（重放槽、交付待办）已经走完，只是视图侧还差回挂。

**跨画师**：`drainRefresh` 只读 `pendingRefresh.get(artistId)`，`flushChains` 按 artistId 分区（`:313—322`），
一个画师的 drain 循环不会推进另一个画师的槽。

## 绿态汇总

两条命令，本轮复跑（2026-11-22，Node v24.21.0），不引用任何既有报告数字。

**命令 1**：`node --test tests/unit/waterfall/689-notify-before-view.test.js`

```text
✔ 689 view-ok：notify 早于 applied (10.9049ms)
✔ 689 无订阅者：notify 仍交付一次，且不启动任何定时器 (0.4875ms)
✔ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知 (4.8264ms)
✔ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大 (1.1441ms)
ℹ tests 4 / pass 4 / fail 0 / skipped 0 / cancelled 0
```

**命令 2**：`node --test tests/integration/waterfall/684-baseline-entry-points.test.js tests/unit/waterfall/684-retry-slot.test.js tests/unit/waterfall/1041-verify-retry.test.js tests/unit/waterfall/similarity-session.test.js`

```text
✔ 684 无游标挂载：mount flush 自建基线并按新游标交付断线期间的轮 (4.3765ms)
✔ 684 无游标重连：open flush 走同一路径建基线 (0.5652ms)
✔ 684 无游标选择变更：只经同一 flush 建基线（不另起基线路径） (0.4257ms)
✔ 684 无游标实时事件：携 roundId 直接核对待办，不被无游标短路 (0.5358ms)
✔ 684 无游标并发入口只建一次基线：挂载与重连不重复取水位 (0.5025ms)
✔ 684 跨画师基线：画师 2 挂起时画师 1 独立交付，随后的画师 2 不丢 (6.9541ms)
✔ 684 跨画师基线：挂起的是链上第一个画师，后面的画师仍独立交付 (1.2396ms)
✔ 1041 核证连续失败：任何路径都不触发视图应用，重试仍从核证开始 (3.0144ms)
✖ 1041 补跑成功与同轮重放共用已消费判定：应用/通知/游标各一次 (1.6288ms)
✔ 1041 S-03 首次核证失败即登记定时器，恢复后自动交付 (34.4622ms)
✖ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付 (26.0135ms)
✔ 684 重试槽只重放当前失败点：后到的更小 roundId 不插队，恢复后按失败点→待办推进 (4.4614ms)
✔ 684 重试槽不含无区分力的排序：代码不再声明槽内升序 (1.0294ms)
✔ 688 同一轮只消费一次（SSE 与补取两路同过一登记） (2.603ms)
✔ 689/1041 reordered 只影响通知文本语义（payload 载荷一致） (0.3743ms)
✔ 1068 无关画师完成不消费（范围判据） (0.3437ms)
✔ 688 零订阅者仍交付通知：视图留在待重放队列，不写游标、不启动定时器 (2.2345ms)
ℹ tests 17
ℹ pass 15
ℹ fail 2
ℹ skipped 0
ℹ duration_ms 287.7524
```

**命令 2 的 2 条 fail 是旧契约断言，不是本单回归**（复跑 6 次结果恒为 `15 pass / 2 fail`，失败集合逐条相同）：

- `tests/unit/waterfall/1041-verify-retry.test.js:88`：`assert.deepEqual(seen.notified, [])`，
  实际 `[{ artistId: 7, roundId: 2, reordered: true, completedSeq: 3 }]`。
  该用例名即「应用/通知/游标各一次」——旧写法要求「视图失败时 0 次通知」，与 `m5-plan.md:689` 相反。
- `tests/unit/waterfall/1041-verify-retry.test.js:182`：`assert.deepEqual(env.notified, [], '视图未应用不得通知')`，
  实际 `[{ artistId: 1, roundId: 1, reordered: false, completedSeq: 1 }]`。断言自带的标签就是被 `:689` 推翻的旧规则。

这两条与 `tests/unit/waterfall/689-notify-before-view.test.js` 的新断言互相排斥，只能留一套；
按本单可写范围（只含会话文件与 689 用例）未改它们，已由并行整改单 `report-r35t-d.md` 覆盖同一批 8 条旧断言。
其余 15 条（含 `684` 全部 7 条、`1041` 核证失败与定时器两例）在本单字节下全绿。

**体积**：`src/web/waterfall/similarity-session.js` = 18,155 B（`Get-Item` 实测，与题述一致）。
同批相关文件：`tests/unit/waterfall/689-notify-before-view.test.js` = 5,675 B。

## 20 KB 余量警示

`src/web/waterfall/similarity-session.js` 现为 **18,155 B**，上限 20,000 B，余量 **1,845 B（约 9.2%）**。

按本次三处改动的实际增量看，这个余量只够一到两处同等规模的改动：

- 改动 1（notify 前移＋判重账前置）净增约 1 行注释与重排，几乎不占字节；
- 改动 2（`replayHead` → `drainRefresh` 循环）是本轮最大增量，新增循环骨架与四个出口的注释；
- 改动 3 只有两行分支调整。

后续任何 M5 改动落在这个文件之前，先回答「这段代码属于哪个问题」：

- 若属于**待重放槽的推进策略**（`pendingRefresh`／退避／drain），可留在本文件；
- 若属于**游标与范围判据**，已在 `similarity-model.js`，不要再搬回来；
- 若是新的独立问题（例如通知文案、视图回顶时机），应按功能边界拆出新文件，而不是继续挤进本文件。

禁止的省字节手段（与最高要求 2 并列、不因本警示放松）：压缩代码、代码生成绕过、`--no-verify`、上调 `LIMIT`。
钩子原话：「Split by feature before committing. Do not compress or generate around this limit.」

## 附：对照最高要求 2—5 的自证

- **第 2 条（模块化）**：无新增 `extends`；未新增模块级可变状态（改动只在 `createSimilaritySession`
  闭包内，`headOf` 是纯读取函数）；无新增跨模块 import，仍只用 `similarity-model.js`／
  `similarity-api.js` 的导出名；用例脱离 UI 可跑；单文件 18,155 B ≤ 20000。
- **第 3 条（不套补丁）**：`replayHead` 被替换而不是包一层，无第二套重放实现
  （`rg -n "replayHead" src` 0 命中）；仍只有一张 `pendingRefresh`、一个 `refreshRetryTimer`、
  一个重放函数 `drainRefresh`。
- **第 4 条（不给不存在的东西加判定）**：没有新增公开面（`Object.keys(session)` 未变）；没有为
  「以后可能」加分支——循环的每个出口都由既有槽状态（`view`／`verify`／`failed`／`unmounted`）决定；
  `headOf` 只被 `scheduleHead`／`drainRefresh` 这两个真实调用点使用。
- **第 5 条（修改空间）**：「离页积压多轮要逐个重放」这一事实只由 `drainRefresh` 一处表达；
  「`paused` 的含义」只由 `drainPending` 的返回值一处表达。以后要改重放策略只动 `drainRefresh`，
  不会牵动 `consumeRound` 与游标推进。
