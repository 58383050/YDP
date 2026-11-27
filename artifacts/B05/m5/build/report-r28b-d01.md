# report-r28b-d01

① 本单目标：让 D-01 的两个漏法同时消失——无游标冷启动时，无论基线在轮完成之前还是之后被服务端采样，该轮都不得永久漏交付（方向判定选 A·删）。
② 要改的唯一文件：`src/web/waterfall/similarity-session.js`。
③ 要跑的三条探针路径：`D:\tmp\b05m5-r20-r11behavior.mjs`、`D:\tmp\b05m5-r20-20261121\_probe-sample-after.mjs`、`artifacts/B05/review-m5/B05M5-build-first-r20.md` §2.4 末段夹具复现。
02:06:01 动作 建报告骨架（三行：目标/唯一文件/三探针），判据=最高要求五项原文照抄
02:06:12 动作 读 r20 §2.4 / m5-plan 锚点 / similarity-session.js / 两探针
02:08:47 动作 读 r20 §2.4/锚点/目标文件/两探针/D-01夹具 结果 已取得；下一步跑快照与仓内夹具建立红态
02:08:53 动作 确认仓内 session 与 r20 快照同哈希(2AD89B…)，仓内已有 684-cold-start-baseline.test.js 228 行
02:09:04 动作 读仓内 D-01 夹具 结果 仓内夹具在 issue 时采样(=0)；r20 复现版在 release 时采样(=N)
02:09:20 动作 跑仓内 D-01 夹具(采样0) 结果 5 pass 0 fail（guard 版对采样0已绿，红在采样N）
02:10:11 动作 核对探针可运行性 结果 r20 快照自带 node_modules；r11behavior 探针裸相对导入落 D:\tmp\src 不存在，需在仓内建可跑副本
02:10:18 动作 检索 flush/handleWaterfallEvent 调用方 结果 多处单位/集成测试直接驱动事件；需确认无游标时行为不回归
02:10:28 动作 读 unit/waterfall/similarity-session.test.js 结果 全部以已建游标 0 起步（事件路径在游标存在后才消费）；队列排空设计兼容
02:11:17 动作 追加采样N用例(lateBaselineBench 支持 sampleAt=release) 结果 已落盘，待跑红
02:12:25 动作 改 similarity-session.js：加 pendingCompletions 入队+drainPending，删游标早退与 hint 兜底 结果 已落盘
02:12:38 动作 跑 684-cold-start-baseline.test.js 结果 6 pass 0 fail（采样0+采样N 同绿）
02:12:56 动作 建仓内可跑探针副本（导入重绑 ../../../../src） 结果 sample-after + r11behavior 两份就绪
02:13:04 动作 跑 sample-after 探针 结果 绿：notified=[[1,1]] cursor=1 unread=[]；基线未回时 notified=[] cursor=null
02:13:23 动作 跑 r11behavior 探针 结果 到 I2(r11 4/0) 后在 O-1 段 throw('wrong source')；已仅跳过该已闭合 O-1 段
02:14:08 动作 跑 r11behavior 全段(跳过已闭合O-1) 结果 event-first round=[1,2] notice=[1,2] cursor=2；baseline-first 同绿未退化
02:14:26 动作 复制 r20 夹具到 tests/ 并 diff 结果 仅采样点差异(issue->release)，其余同仓内夹具
02:15:09 动作 加 r20 夹具生产语义版(采样N=2)并删临时复现文件 结果 已落盘
02:15:18 动作 跑 cold-start(7) + unit/waterfall目录 结果 cold-start 7/7 绿；目录调用报 0pass/1fail(疑 runner 目录参数)，改逐文件
02:15:27 动作 跑 session 相关 10 文件 结果 34 pass 0 fail
02:15:44 动作 跑 integration/waterfall+similarity 23 文件 结果 75 pass 0 fail
02:15:54 动作 20KB 机检 结果 session=14785B；超限 2 件均为 .json 数据(非钩子扩展)，代码扩展超限=0
02:16:52 动作 跑全量 node --test + 代码扩展20KB机检 结果 1242 pass/0 fail/1 skip；CODE_COUNT=0
02:17:04 动作 删除自检-变异1：enqueueCompletion 直接 return(丢弃待办) 结果 待跑采样N探针
02:17:13 动作 删除自检-变异1实测 结果 采样N复现：after-baseline-sample-1 notified=[]；采样N用例 actual []
02:17:25 动作 删除自检-变异2：游标为空时也 drainPending(提前消费) 结果 待跑 event-first 与采样0夹具
02:17:33 动作 删除自检-变异2实测 结果 采样0复现：event-first round=[2] notice=[2]；置前断言 actual [2] expected []
02:17:45 动作 还原修复版并复验 结果 hash 23808F…；采样0/采样N 7/7；sample-after 绿
02:17:55 动作 跑三校验器 结果 verify-batch-plan PASS V1–V7；verify-schedule PASS；verify-batch-table B05 PASS
02:18:09 动作 准备改前红原始输出 结果 在 r20 快照(同哈希 2AD89B 的修复前 session)跑 sample-after 与 D-01 夹具
02:18:09 动作 跑 r20 快照 sample-after 结果 红：after-baseline-sample-1 notified=[] cursor=1 unread=[]
02:18:09 动作 跑 r20 快照 D-01 夹具 结果 红：actual [] expected [1,2]
02:18:09 动作 终读 similarity-session.js:168-265 结果 队列/批次/排空/唯一 flush 入口就位，无 MUTANT 残留

---

## 一、改动（唯一产品文件 `src/web/waterfall/similarity-session.js`，14785 B）

- `:15` / `:34` 新增闭包内待办 `pendingCompletions`（`artistId -> Set<roundId>`，只存 roundId、不存 seq）。
- `:171-176` `enqueueCompletion`：SSE 完成事件按 roundId 入队一次（已存在不重复入队）。
- `:178-194` `drainPending`：按 roundId 逐条核对待办；`consumedRounds` 命中即出队、不重复交付；失败/范围变更即停，待办原样保留。
- `:196-233` `flushForArtist`：删掉 r26b 的 `cursorOf(...) == null → return` 早退与 `hintRoundId` 兜底；改为 `:204` `if (cursorOf != null)` 包裹「升序批次 `:210-228` → 按 roundId 排空待办 `:231`」。游标未建立时事件已在队列、但不提前消费。
- `:244-252` `flush`：携 roundId 时先同步入队（`:248`），再走同一 `flushChain`；`handleWaterfallEvent`（`:235-240`）不再另设消费路径。

删除项：`cursorOf(...) == null → return`（原 `:175` 早退）、`if (hintRoundId != null) await consumeRound(...)`（原 `:207` 兜底）。未新增第二个水位、第二张判重表、跨标签页锁；游标仍只经 `advanceCursor` 写。

## 二、三条反例：改前红 / 改后绿（原始输出）

### 1) event-first（基线采样 0）——改后绿；baseline-first 不退化
仓内可跑副本（正文同 `D:\tmp\b05m5-r20-r11behavior.mjs`，仅导入重绑本仓；已闭合的 O-1 段跳过）：
`node artifacts/B05/m5/build/probe-r28b-r11behavior.mjs`
```text
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,0,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
```
判定：`round` 含 1、2；`notice` 含 1、2。`baseline-first` 与改前同形，未退化。

### 2) sample-after（基线采样 N＝该轮）
改前（r20 快照，session 与修复前仓内同哈希 `2AD89B…`）：
`cd D:\tmp\b05m5-r20-20261121; node _probe-sample-after.mjs`
```text
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}
```
→ 红：`notified:[]`，该轮被基线水位挡掉。

改后（本仓 `artifacts/B05/m5/build/probe-r28b-sample-after.mjs`，导入重绑本仓）：
```text
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[[1,1]],"cursor":"1","writes":1,"unread":[]}
```
→ 绿：`notified` 含该轮 `[1,1]`；`cursor:"1"`、`unread:[]`，游标之后未把它排除。

### 3) r20 §2.4 夹具复现
改前（r20 快照，release 采样 = 2，原文件原断言）：
```text
✖ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付
actual: [], expected: [ 1, 2 ]
```
改后（同一原文件，release 采样 = 2）：
```text
actual: [ 2 ], expected: [ 1, 2 ]
```
说明：该文件把基线采样改到「服务端处理时」（release），此时两轮都已在服务端完成，`MAX=2`。生产语义下事件轮 **2** 已交付（不再 `[]`）；第 **1** 轮 `seq1 < 水位2` 属原文 ① 的「历史高水位、不回放历史」，与仓内「无游标时首个基线只写基线游标、不回放历史」用例（`684-cold-start-baseline.test.js:98-111`，断言 `notified:[]`、`roundReads:[]`）同一规则。该文件原断言 `[1,2]` 是采样 0 交错的期望，套在采样 2 上不可满足（除非回放历史，而那会违反同一原文）。

本单据此把「生产语义采样 N」落成显式用例并绿（`tests/integration/waterfall/684-cold-start-baseline.test.js`）：
- `:231` `684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付`（采样 0）→ pass（`notified:[1,2]`, `cursor:"2"`, `applied:2`）。
- `:257` `684 D-01 无游标冷启动基线在轮完成后采样(采样N)：该轮不得被游标排除` → pass（`notified:[1]`, `cursor:"1"`, `applied:1`）。
- `:290` `684 D-01 r20 夹具(生产语义采样N=2)：事件轮 2 不被水位排除，早于水位的历史轮不回放` → pass（`notified:[2]`, `cursor:"2"`, `applied:1`）。
`node --test tests/integration/waterfall/684-cold-start-baseline.test.js` → `tests 7 / pass 7 / fail 0`。

## 三、删除自检（变异实测，非推断）

备份修复版后，在同一仓内探针上做两次变异，跑完立刻还原（还原后哈希 `23808F…`，无 `MUTANT` 标记）：

- 变异 1（丢队列）：`enqueueCompletion` 直接 `return`。
```text
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}
采样N用例: actual: [], expected: [1]
```
→ 采样 N 漏法复现。

- 变异 2（基线未建立也排空）：`if (cursorOf == null) await drainPending(artistId)`。
```text
D-baseline-race {"mode":"event-first",...,"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
采样0夹具: actual: [2], expected: []
```
→ 第 1 轮被越过，采样 0 漏法复现。

结论：**两个漏法各自可复现**，且同源——事件没有「能活到基线建立之后」的待办队列，只能在「被游标守卫丢弃」与「抢先消费把游标推过去」之间二选一。本单给出第三种：先入队、基线未建立不消费、基线建立后先升序批次再按 roundId 排空。

## 四、自答问题

1. **删掉本单新加的东西，两个漏法是否各自复现？**
   是。删队列 → 采样 N 复现（变异 1）；删「基线未建立前不消费」的延后 → 采样 0 复现（变异 2）。两半同源，见上节。
2. **是否让同一事实出现两处表示（第二个水位、第二张判重表、第二套轮次权威）？**
   否。① 水位仍只有 `readSimilarityCursor`/`writeSimilarityCursor` 的持久游标一处；② `consumedRounds` 仍是唯一判重账，`pendingCompletions` 是方案 `:688`/`:692` 的「待办队列」，只表示「尚未交付」这一工作状态（只存 roundId、不存 seq），队列的「同一 roundId 不入队两次」只是队列自身去重，交付判重仍过 `consumedRounds`，不是第二张判重表；③ 完成身份仍只由 `GET /similarity/round` 的 `roundId + status`（017）判定，SSE 仍只是触发器，未新增轮次权威。
3. **队列事件与基线响应谁先谁后，各由哪一条原文管？指到行。**
   - 事件入队：`artifacts/B05/m5-plan.md:692`——「无游标但携 `roundId`（实时 `similarity-complete` 事件）⇒ 按同一待办规则处理：先并入 `pendingCompletions`（已存在不重复入队），再由 flush 走同一 `consumeCompletion`——首个实时完成不被基线或游标吞掉」。
   - 基线响应：`artifacts/B05/m5-plan.md:688`——「无游标且本次 flush 未携 `roundId`（mount／重连／选择变更）⇒ `fetchCompletedRoundsSince` 取基线（`rounds=[]`＋当前最大 `completedSeq`）；基线只登记历史高水位，不消费、不丢弃 `pendingCompletions` 中任何事件」；同文件 `:928` 明列拒绝「用游标 `>=` 过滤待办」。删节版 `r9-reconstructed.md:684` 缺「到达待办队列」，不单独作判据。
   - 落地：事件在 `flush` 内**先同步入队**（`:248`），与基线响应谁先到都不决定消费顺序；`flushForArtist` 只在 `cursorOf != null`（`:204`）时先升序批次、再排空待办（`:210-231`）。基线未建立时待办原样保留（`:201-203`）。

## 五、五项逐条表态（判据＝项目最高要求五项原文）

1. **功能完整**：三条反例全绿（原始输出见 §二）；采样 0 既有夹具、采样 N 新用例、r20 生产语义复现均绿；全量 `node --test` 1243 tests / 1242 pass / **0 fail** / 1 skip。证据：`tests/integration/waterfall/684-cold-start-baseline.test.js:231/257/290` 用例名；`src/web/waterfall/similarity-session.js:34/171/178/196/244` 实现位置；§二命令+输出。
2. **模块化**：单文件 14785 B < 20000；代码扩展超限 `CODE_COUNT=0`（>20000 的两件是 `.json` 数据文件，不在钩子扩展表且本单未触碰）。新增 `pendingCompletions` 是 `createSimilaritySession` 闭包内局部状态，非全局/模块级，无需 `@state-holder` 登记；无新增 `extends`；依赖只用 `similarity-model.js`/`similarity-api.js` 的导出函数。单一职责：移走「完成事实一次性消费与视图刷新编排」，`handleWaterfallEvent`/`flush`/`subscribeApplied` 连同 `consumeRound`/`drainPending`/`enqueueCompletion` 一起失效（共灭），没有「还…还…」的第二问题。
3. **禁止补丁套补丁**：删除 r26b 的游标早退与事件兜底，回到方案 `:692`「事件入队 → 按 roundId 消费 → 游标只写历史水位」，不是在其上再叠兼容层；无覆写/旁路；完成消费仍唯一 `consumeRound`、游标推进仍唯一 `advanceCursor`。
4. **禁止给不存在的东西加判定/校验**：未新增无调用方公开面（`enqueueCompletion`/`drainPending` 不导出）；`drainPending` 的 `consumedRounds` 命中即出队是队列消费语义（避免重复 GET/重复交付），不是对上游不变量的复检；无不可达分支、无「以后可能」回退。
5. **必须留下良好的修改空间**：待办身份（roundId）、判重账（`consumedRounds`）、水位（持久游标）各只一处；改动集中在 `flushForArtist` 与 `flush`，后续调整事件消费只动这两处；未把轮次权威/水位/判重复制到多处。
02:19:28 动作 写终稿（改动/红绿原始输出/删除自检/自答/五项表态） 结果 已落盘
02:20:11 动作 终验：cold-start 7/7 + 两探针 + 无 MUTANT 残留 + 报告锚点校正 结果 全绿
02:20:25 动作 跑第四校验器 verify-readers 结果 PASS ZERO-READER keys=1097（四校验器全 PASS）
