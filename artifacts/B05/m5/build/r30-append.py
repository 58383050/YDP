import io, os
path = 'artifacts/B05/m5/build/report-r30-attrib.md'
add = """
## 逐处还原矩阵

| 改动点 | 还原后哪条反例变红 | 依据行 |
| --- | --- | --- |
| U1 基线写入后自动 flush（handleSelectionChanged baselines+Promise.all().then(flush)） | D-01：r12 探针 D-no-next sample0/sampleN got:[]、cursor:"0"/"1"、unread:[1,2]；用例 684 D-01 基线写入后无后续信号 红（notified [] ≠ [2,1]） | src/web/waterfall/similarity-session.js:272-279；r30-revert-U1.txt 1-2 行；r30-tests-U1.txt 失败行 |
| U2 游标走查（advanceCursor(c, orderedUnread, resolvedRoundIds)＋批次内 resolved/stop＋消费后不直推） | S-02＋D-01：探针 S02 got:[6] cursor:"6"（第 5 轮丢）；D-no-next got:[2] cursor:"2"；用例 1041 S-02、684 D-01 两条红 | src/web/waterfall/similarity-session.js:65-75；r30-revert-U2.txt；r30-tests-U2.txt 失败 6 条含 1041 S-02 |
| U3 首个失败登记定时器（consumeRound 两处 scheduleHead、replayHead 用 scheduleHead） | S-03：探针 verify/view 两模式 S03-first timers:[]；用例 1041 S-03 两条红（timers 0≠1） | src/web/waterfall/similarity-session.js:120,157,171；r30-revert-U3.txt；r30-tests-U3.txt 失败 2 条 |
| U5 定时器回调改走 flushForArtist（从 replayHead 改为同一 flush 走查推进） | S-03：用例 1041 S-03 两条红（恢复后 notified []、游标仍 0）；探针 S03-idle notices:[] | src/web/waterfall/similarity-session.js:133-136；r30-revert-U5.txt；r30-tests-U5.txt 失败 2 条（1041-verify-retry.test.js:154/189） |
| U6 flush 先待办后批次（cursorOf==null 早退、drainPending 前置并返回状态、批次尾再 drain） | D-01：用例 684 D-01 基线写入后无后续信号 红（交付序 [1,2] ≠ [2,1]）；1041 场景① 红（后轮 12 不交付）；探针 D-no-next got:[1,2] | src/web/waterfall/similarity-session.js:209-216；r30-revert-U6.txt；r30-tests-U6.txt 失败 5 条 |
| U7 入口判重前置（consumeRound 入口 seen.has→dropRetry+skipped，去掉响应后判重） | S-03：用例 1041 verify-retry 4/4 红（核证连续失败、补跑重放共用判定、S-03 两条） | src/web/waterfall/similarity-session.js:147-153；r30-verify-U7-final4.txt 4 条失败；恢复后即绿 |
| U4 定时器订阅者门控（appliedSubscribers.size === 0 早退） | 无（单还原三文件 20/20 绿，r12 探针 11 行绿态不变） | r30-tests-U4.txt（tests 20 pass 20）；r30-revert-U4.txt 与 r30-green-current.txt 逐行一致 |
| U8 重试 attempts 语义（existing ? +1 : attempts，不叠加；fixed 为 (existing ?? attempts) + 1 叠加） | 无（单还原 20/20 绿；唯一差分 timers 5000→10000 属 S-03 绿态内重试节奏，不构成 r12 反例红） | r30-tests-U8.txt（tests 20 pass 20）；r30-revert-U8.txt S03-first timers [10000]；r30-verify-U8-final7.txt 4/4 绿 |

矩阵总口径：每一处改动（新增＋修改）单独还原，跑 r12 同一探针（probe-r30-r12edges.mjs，逐字 3590 B）＋三个反例用例文件；变红＝r12 反例的红态输出或对应用例断言失败。组合补证：U2+U6（S-02）、U2+U7（S-03 got）、U2+U4/U2+U8（无新增红）。全部原始输出在 artifacts/B05/m5/build/r30-*.txt。

## 整组还原（判据 2）

R30_UNIT=ALL（U1—U8 全部还原）跑 r12 探针：11 行输出与 similarity-session.fixed.js 红态逐字一致（r30-revert-ALL.txt ＝ r30-red-fixed.txt），三条反例逐字复现 r12。

## 三条反例现状（判据 3）

装回全部保留改动（U1/U2/U3/U5/U6/U7）后：

    D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
    D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
    S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
    S03-first {"mode":"verify","timers":[5000],...,"cursor":"1","unread":[]}
    S03-first {"mode":"view","timers":[5000],...,"cursor":"1","unread":[]}
    EXIT=0；用例 12 文件 47/47 绿（r30-tests-all-final.txt）

## 升序断言（判据 4）

按一审 r22 §3 判定不变：684-cold-start-baseline.test.js [1,2]→[2,1]、1041-cursor-prefix.test.js [11,12]→[12,11]、[...,[1,11],[1,12]]→[...,[1,12],[1,11]] 均为收紧（红态实测改前实现输出旧序）。本单只删 U4/U8，不触碰这三条断言；r30-tests-all-final.txt 47/47 含全部三条收紧断言绿。

## 死改动清单（已删）

| 原改动点 | 判定 | 依据 |
| --- | --- | --- |
| U4 scheduleRetry 的订阅者门控（零订阅者暂停定时器） | 死改动，已删 | 单还原三文件 20/20 绿；r12 探针逐行不变（r30-tests-U4.txt、r30-revert-U4.txt） |
| U8 queueForRetry attempts 不叠加（fixed 是叠加语义） | 死改动，已删 | 单还原 20/20 绿；唯一差分 S-03 timers 5000→10000 不是 r12 反例红（r30-tests-U8.txt、r30-revert-U8.txt） |

U7 曾按探针无独立红候选删除，还原器方向修正后实测 verify-retry 4/4 红，已恢复保留——不是死改动。

## 五项表态

1. 功能完整：成立。三条反例的归因面收敛（矩阵 8 行无一「无红证而保留」）；终态三反例仍绿（探针 EXIT=0＋用例 47/47）；升序断言维持收紧；本批 seq 覆盖未丢（12 个反例/回归用例文件全绿）。
2. 模块化：成立。改动面只 src/web/waterfall/similarity-session.js（15157 B ≤ 20000 B）；无 extends；无新增模块级可变状态（删除的 U4/U8 均为函数内行为差异，非状态持有者）；删除后无新增公开面；U1—U7 的保留项均有反例红证，非凭空保留。
3. 禁止补丁套补丁：成立。本单只删不增（git diff 统计只减）；同一游标/判重/重试各一个权威实现；无覆写或旁路层。
4. 禁止给不存在的东西加判定：成立。删除 U4/U8 后无无调用方公开面残留（rg scheduleHead|入口先查范围|appliedSubscribers.size===0|existing?existing|rows.sort 除 applyToViewers 的订阅者计数外无命中）；保留项全部有红证调用方。
5. 必须留下良好的修改空间：成立。删除后 diff（r30-final-diff2.txt）为 r29 必要行为差的最小面；同一事实单点表示（游标一写点、判重一账、重试一槽）。

## 自问自答

- 矩阵里几处还原后无任何反例变红？2 处：U4（订阅者门控）、U8（attempts 不叠加）。都已删除并记入死改动清单。U7 候选删除后因 verify-retry 全红恢复保留，不算死改动。
- 是否存在一处改动同时修两条反例？存在：U2 同时修 S-02（游标走查不越序）与 D-01（D-no-next 批次补交）；U3 同时覆盖 S-03 的核证失败与视图失败两模式（同一 scheduleHead 两处调用）。矩阵按单点保留，不拆分。
- 本单是否新增了与既有权威并存的第二套事实？否。只删死改动、不动任何既有权威实现；r30-revert-hook.mjs/探针文件在 artifacts/ 下，是取证工具不是产品事实。
"""
with io.open(path, 'a', encoding='utf-8') as f:
    f.write(add)
print('size', os.path.getsize(path))
