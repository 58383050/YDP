## 结论

- **指纹门：PASS。** 整文件 `159600 B / 719 行 / e0a26ad2…`；正文 `159482 B / LF=717 / 973ea028…`；末行 `:719` 自报 `lines=717`、`sha=973ea028…` 与实测一致。r32 只改 `:714` 指针与 `:719` 行数，正文 SHA 随指针重算，无第三行变化。
- **F13-01 再入触发：PASS。** `:422` 唯一 `requestDrain()`；P1 `:556` 启动链、P2 `:546` POST、P3 `:416`／`:556` onRescanSettled、P4 `:422` 链内一次 `setImmediate` 均有真实调用点；D1 预算耗尽后由 P4 自动 D2，比较器恢复后不需要人工 recover/enqueue；`promoteFailedRescan({skipIds})` 按 failed 快照 id 每 pass 至多一次，E0 不饿死 E1；`requestDrain` 串行门（draining/wake/autoBudget）登记 §3 `:521`，不是第二调度器。
- **F13-02 生命周期表：PASS。** `:429—445` 17 行＋`:449—452` 6 格；四类窗口（#4 认领未登记、#9 T.done 未结算、#11 结算失败、#15 旧 T 残留）在表；#14 给出 advancePartialRelease→onRescanSettled→requestDrain；#17 标不可达并以 `engine.js:219` 收窄；每格「下一动作」均为正文既有函数，断言归属逐格挂接。
- **F13-03 gate_pending 恢复：PASS。** `:417`／`:544` 发现集合为 `listWorksByState(roundId, ['candidate','gate_pending'])`（candidate∪gate_pending），分组键 `(round_id, artist_id)`，同一 `partialReleaseEligible`＋同一 `applySimilarity`；`closeIfIdle` 计数不变；`:655` 断言覆盖 settling 前与 apply 前两个中断点，b 发布、A 的 f 不发布、R 不关闭、B 相似轮唯一完成。
- **F13-04 执行所有权：PASS。** `:422`／`:541` 删除 `enqueueRescan` 独立执行循环；P1/P2 改 `requestDrain`（`:546`／`:556`），drain 内重入只置 wake；`executeRescanEntry` 唯一执行，`:542` `isClaimable` 覆盖 queued/yielding；`:655` 双 POST 交错断言覆盖 T_A 只执行一次、B 项等待、无死锁、无预算竞争。

**无阻断。** 观察 3 条（O32-01—O32-03）。I4：本轮触「新增判据／改条目结构／删入口并替换」，**增量资格作废，下一轮二审须全量**。

## 指纹

| 口径 | 实测 | 与派单／末行比对 |
|---|---|---|
| 整文件 | **159600 B / 719 行（CRLF=719）/ SHA-256 `e0a26ad2b775efc95daef73aa99c031d74e1282961b0b5f128b501e6ccea791a`** | 与派单及 `m5-plan-remediation-r32.md` 末行逐字相等 |
| 正文（不含末行及其前导 CRLF） | **159482 B / LF=717 / SHA-256 `973ea028c7508bfef2b696d62b80bd6bdf64ddb77c499008474a758eac6d6b57`** | 与派单及 `:719` 末行 `bytes=159482 lines=717 sha256=973ea028…` 逐字相等 |
| 对照：内容行计数 | 718（含末行前的空行） | 仅口径对照；本轮 lines＝LF 计数 717 |

首三字节 35,32,66（无 BOM）；CRLF=719、孤立 LF=0、孤立 CR=0、C0=0、U+FFFD=0。

## I1—I4

- **I1 改动完备性：应改未改＝无。** F13-01：`:422`／`:416`／`:541`／`:546`／`:556`／`:604`／`:655`／`:695`；F13-02：`:419`／`:423—452`／`:655`；F13-03：`:417`／`:420`／`:544`／`:655`；F13-04：`:422`／`:541`／`:546`／`:547`／`:556`／`:604`／`:655`。四阻断每条均有落点。
- **I2 红→绿复现：** F13-01 旧反例「D1 预算耗尽后无 D2 触发」由 `:422` 的 P4 `setImmediate`＋`:655` 变体 a 挡住；F13-02 旧反例「表缺四窗口／#14 无下一动作／#17 未收窄」由 `:429—445` 的 #4/#9/#11/#15/#14/#17＋`:655` w1/w2/w3 挡住；F13-03 旧反例「gate_pending 已迁后无法发现」由 `:417`／`:544` 的 candidate∪gate_pending＋`:655` 的 settling 前中断断言挡住；F13-04 旧反例「两个 drain 争同一任务」由 `:422` 的单一 requestDrain、`:546` P2 改道、`:542` 守卫＋`:655` 双 POST 交错挡住。
- **I3 消费端反证：** `requestDrain` 出现于 `:416`／`:422`／`:541`／`:546`／`:556`／`:593`／`:604`／`:655`，签名 `requestDrain() -> Promise<void>` 一致；`promoteFailedRescan({skipIds})` 出现于 `:422`／`:545`／`:655`，仍只有 repository 一个写者；`runTasks() -> { retryableRescan }` 见 `:422`／`:541`；`candidate ∪ gate_pending` 见 `:417`／`:419`／`:544`；`requestDrain` 串行门登记 §3 `:521`，无未登记全局可变状态；发布仍唯一 `applySimilarity`（`:543`／`:655`）。
- **I4 增量资格：作废。** 本轮（r31 实质＋r32 指纹）新增 `requestDrain` 门、`promoteFailedRescan({skipIds})`、17 行生命周期表、`candidate ∪ gate_pending` 发现集合，并删除 `enqueueRescan` 独立执行循环——属「新增判据／改条目结构／删入口并替换」。**下一轮二审须全量**，不得沿用本轮增量结论。

## 阻断

无阻断。F13-01—F13-04 的旧反例均有可达生产路径与具名断言挡线，且各改法只有一处权威实现（requestDrain／promoteFailedRescan／applySimilarity／executeRescanEntry）。

## 观察项

- **O32-01**：P3 kick 有两处表述：`:416` 写「onRescanSettled 与 `requestDrain()`」，而 `:556` 的 `onRescanSettled` 内部已调 `engine.requestDrain()`。两次均只置 wake／由串行门合并，不产生第二个执行者；建议保留一处（或明写「onRescanSettled 内部已含 P3 kick，` :416` 的第二次仅幂等合并」），避免读者误以为有两个 P3。
- **O32-02**：派单措辞「`promoteFailedRescan` 一次 drain 一次调用」与 `:422` 的 per-id 快照循环（每个 failed id 每 pass 至少一次 `promoteFailedRescan({skipIds})`）需要对齐口径。建议写成「单一写者、每 id 每 pass 至多一次调用，预算＝快照大小」，避免把 per-id 多次调用误判为违反「一次 drain 一次调用」。
- **O32-03**：生命周期表 #1「唯一空终态／稳定」是抓取 E/T drain 的空态；若存在 running 相似轮 S，其完成仍由 `runPending`／`roundSettledOf` 独立判定。建议在 #1 注明「E/T drain 稳定；S 的完成由 F9/F13-03 行判定」，避免把 #1 读成整系统（含相似轮）稳定。

REVIEW_R32: PASS blockers=0 observations=3
