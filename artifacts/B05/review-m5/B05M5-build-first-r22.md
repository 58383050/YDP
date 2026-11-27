B05M5_BUILD_REVIEW_FIRST: FAIL 3

# B05 M5 施工一审增量 r22（二审 r12 四条阻断经 r29 整改）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本单判二审 r12 的 D-01（无后续触发）／S-02／S-03／O-5 是否闭合、r29 是否改弱既有断言，以及增量四项。

## §1 结论
**FAIL 3**：D-01／S-02／S-03 红态与绿态都成立，但“只删 r29 新增即复现”的删除自检没有通过；按增量 I3 三条不判闭合。O-5 按条文判非缺陷。三条升序断言为收紧，未改弱输入与覆盖集合。

## §2 D-01／S-02／S-03 红→绿复现

### 绿态（当前产品字节，命令 `Get-Content 'artifacts/B05/m5/build/probe-r29-r12edges.mjs' -Raw | node --input-type=module -`）
```text
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[5000],"reads":[[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"verify","timers":[5000],"reads":[[1,1,20],[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[5000],"reads":[[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"view","timers":[5000],"reads":[[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
EXIT=0
```
view 模式同型：`timers:[5000]`、idle `notices:[1]`。判定：三条绿态与 r29 报告 §4 一致；D-01 无后续触发交付、S-02 第二次读仍从游标 4 取到第 5 轮并最终交付 `[6,5]`、S-03 两类失败均登记 5000ms 定时器且 idle 后自动交付。

### 红态（改前字节 `artifacts/B05/m5/build/similarity-session.fixed.js`＝14785 B 放入副本后，同探针同输入）
```text
D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[1,2],"notices":[1,2],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,6,20],[1,6,20]],"got":[6],"notices":[6],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
EXIT=0
```
红态与 r12 三条反例一致：D-01 `got:[]`／`unread:[1,2]`；S-02 只交付 6、丢 5；S-03 两模式 `timers:[]`、恢复后不通知。

### 删除自检（副本还原当前字节后，执行 `node --import 'file:///D:/program%20files/tools/codeg-YDP/artifacts/B05/m5/build/hook-delete-r29.mjs'` 跑同一探针）
```text
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[5000],"reads":[[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[5000],"reads":[[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
EXIT=0
```
**删除自检不成立**：静态替换对本轮模块未产生行为变化（运行时输出与绿态一致）。因此“只删本轮新增即复现”没有通过；改前字节虽能复现 r12 三条，但还包含 r28b 前版其他差异，不构成“只删本轮新增”的反证。判定：**D-01／S-02／S-03 未闭合（阻断 3）**。

### 用例（当前测试字节在产品实现与改前实现上）
产品实现：
```text
node --test tests/integration/waterfall/684-cold-start-baseline.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/unit/waterfall/1041-verify-retry.test.js
tests 20 / pass 20 / fail 0 / EXIT=0
```
改前实现（副本内只替换 `similarity-session.js` 为 `similarity-session.fixed.js`）：
```text
tests 20 / pass 12 / fail 8 / EXIT=1
8 条红：
684 D-01 无游标冷启动基线迟到 → actual [1,2], expected [2,1]
684 D-01 基线写入后无后续信号 → actual [], expected [2,1]
1041 场景 X → actual [11,12], expected [12,11]
1041 场景 ① → actual [], expected [12]
1041 跨画师交替且事件缺失 → actual [[2,21],[1,11],[1,12]], expected [[2,21],[1,12],[1,11]]
1041 S-02 → actual [6], expected [6,5]
1041 S-03 首次核证失败 → timers 0 !== 1
1041 S-03 首次视图失败 → timers 0 !== 1
```
上述红态与 r12 三条反例一致；但删除自检仍以本节“删除自检不成立”为准。

## §3 三条升序断言改动：收紧／等价／放宽
改前（r20 副本）与改后（产品仓）输入相同；三项都只改期望顺序：
1. `684-cold-start-baseline.test.js:251`：改前 `[1, 2]`，改后 `[2, 1]`（“第 2 轮（待办）先交付，第 1 轮由批次补交”）。**收紧**：红态实测改前实现输出 `[1,2]`、当前实现 `[2,1]`。
2. `1041-cursor-prefix.test.js:277`：改前 `[11, 12]`，改后 `[12, 11]`。**收紧**：红态实测改前 `[11,12]`、当前 `[12,11]`。
3. `1041-cursor-prefix.test.js:334`：改前 `[[2,21],[1,11],[1,12]]`，改后 `[[2,21],[1,12],[1,11]]`。**收紧**：红态实测改前 `[...,[1,11],[1,12]]`、当前 `[...,[1,12],[1,11]]`。

三条都保留同一输入、同一交付集合断言、同一游标断言和重载不重复断言；没有删除覆盖。`1041-cursor-prefix.test.js:317` 的 `[11,12]` 仍保留（早轮恢复后的最终交付序），未被改。

## §4 夹具真实性
r29 自述把恒空 `fetchSince` 夹具改成生产契约的 6 个文件中，我实测了 4 份改后夹具在改前实现上的红态：
- `1041-verify-retry.test.js`：真 SQLite 生产读面；改前实现 `timers 0 !== 1`，两条 S-03 红。
- `1041-cursor-prefix.test.js`（含 S-02 真 SQLite）：改前实现 `S-02 actual [6], expected [6,5]`，场景 X／①也红。
- `684-cold-start-baseline.test.js`：生产装配；改前实现两条 D-01 红。

`689-http-sse-contract`、`1068-selection-wiring`、`688-session-scope` 在改前实现上仍 6/6 绿，不能单独区分缺陷。抽样对照显示 `688-session-scope` 第 2 条已改：改前夹具 `fetchSince: async () => ({ rounds: [], nextCompletedSeq: 6 })`，改后 `fetchSince: async (_artistId, after = null) => { const rows = after != null && 6 > after ? [{ roundId: 2, completedSeq: 6 }] : []; return { rounds: rows, nextCompletedSeq: rows.length ? 6 : (after ?? 0) }; }`；但该输入走同一事件路径，不产生红态。判定：**夹具修正非放宽，但“6 个文件都能区分缺陷”没有成立；相关缺陷区分证据以 §2 的 D-01／S-02／S-03 用例为准**。

## §5 O-5 判据表态
`m5-plan.md:690`：「mount 时调 `session.flush`」；`:692`：「WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件、selection 变更（新增画师建基线）都只调它」。原文要求的是这些入口都调用同一个 `flush`，没有“已就绪对照下不得多读一次”。r12 O-5 把请求序列从 2 到 3 当阻断，依据是行为保持对照，不是上述两行条文。判定：**该时序下的第 3 次读取是条文点名入口的结果，不是缺陷；不构成阻断**。

## §6 五条最高要求表态
1. **功能完整**：不成立。三条反例红→绿成立，但“只删本轮新增即复现”未通过；本单按增量 I3 判 D-01／S-02／S-03 未闭合。O-5 判非缺陷（§5）。
2. **模块化**：本轮可见面成立。改动集中在 `similarity-session.js` 与既有用例，无新增公开面；无 `extends`；未见新增模块级可变状态；20 KB 机检在增量面内未见超限（`similarity-session.js` 15,204 B）。四子条在增量面内成立。
3. **禁止补丁套补丁**：不成立。r29 把三个症状集中进同一会话机制，但删除自检失败，说明行为对改前字节仍不能唯一归因于这三处新增；同一业务规则的权威实现尚不能由本轮字节单独证明。
4. **禁止给不存在的东西加判定、校验**：本轮新增的失败重试定时器、待办优先、基线写入后内部 `flush` 都有 r12 反例调用方；未见无调用方公开面。此条成立。
5. **必须留下良好的修改空间**：本轮集中修改一处会话模块、同事实仍有唯一游标与待办队列，增量面内成立；但删除自检失败削弱了“新改动即最小因果面”的可验证性。

## §7 观察项
- 非阻断：`689-http-sse-contract`／`1068-selection-wiring`／`688-session-scope` 在改前实现上仍绿；夹具契约化本身未见放宽。
- 非阻断：r29 报告称“删除自检三条复现”，但 `hook-delete-r29.mjs` 静态替换对本轮模块无效；本报告未采纳该自述。
- 非阻断：r12 O-5 的请求序列对照不是 `m5-plan.md:690/692` 的原文要求；按条文判非缺陷。

## 增量四项记录
- I1：产品仓 `src`＋`tests` 582 文件；清单 SHA-256 `7962575e32740cbf0d88c2b07fe141bf3444b50c4198982de5ee704eea664e04`（与本会话取证起点一致）。r29 声称改动集为 1 产品＋9 测试文件；未发现本轮额外产品路径。
- I2：见 §2 红→绿；改前字节复现 r12 三条。
- I3：删除自检未通过（§2），故 D-01／S-02／S-03 不判闭合。
- I4：未见第二个水位、判重表、入口或槽；本轮新增仍在同一会话状态内。
