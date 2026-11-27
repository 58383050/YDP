- 三条反例：D-01（sortOrder 未随层重排生效）、S-02（similarSession 未在 similar-map 重建时重置）、S-03（round 轮换/归属记录未按 revolveResult 刷新）。
- 要改的唯一文件：`src/web/waterfall/similarity-session.js`（相对 `artifacts/B05/m5/build/similarity-session.fixed.js`，只删死改动，不加新逻辑）。

## 逐处还原矩阵（表头）

| 改动点 | 还原后哪条反例变红 | 依据行 |
| --- | --- | --- |

## 进展落盘

- 04:12:02 盘点 `artifacts/B05/m5/build/` 结果：r22/r12 报告、`similarity-session.fixed.js`（14785 B）、`hook-delete-r29.mjs`、`probe-r29-r12edges.mjs` 均在位
- 04:12:04 建报告骨架（三行＋矩阵表头） apply_patch 成功
- 04:12:05 读回骨架 内容正常（PowerShell 控制台乱码为显示编码，文件 UTF-8 正常）
- 04:12:10 读 `B05M5-build-first-r22.md` 结果：§2 判「删除自检不成立」——hook 静态替换后行为与绿态逐字相同；§3 三条升序断言判「收紧」
- 04:12:16 读 `B05M5-build-second-r12.md` 结果：D-01/S-02/S-03 原始输入＝附录 `$r12Edges` 探针；I3 变异法＝`registerHooks` 内存变异、不写被测文件
- 04:12:22 读 `m5-plan.md:683—692` 与 `:928` 结果：`:688` 入口先查 consumedRounds、`:692①` flush 先逐条核对待办/待办清空后再走批次、`:692③` advanceCursor 前缀走查、`:692④` 升序队列＋订阅者暂停、`:928` 同句
- 04:12:28 `git diff --no-index fixed.js 当前` 结果：81 增 / 65 删，集中在 advanceCursor、queueForRetry、scheduleHead/scheduleRetry、consumeRound、drainPending、flushForArtist、handleSelectionChanged
- 04:12:34 读 `hook-delete-r29.mjs`＋当前 `similarity-session.js` 结果：hook 四个替换中三个含 `\n` 的两行模式对 CRLF 文件不命中，仅单行插入可能命中；r22 实测整体无效
- 04:12:40 核对字节与用例 结果：当前 15204 B / fixed 14785 B；`684-*`、`1041-*` 用例清单与输入表一致
- 04:12:50 读 `report-r29-d01.md` 结果：r29 自述三处新增＋落点行号；其删除自检 hook 与 r22 复测矛盾，本单以自己的逐处矩阵重做

- 04:14:20 读 `report-r29-d01.md` 结果：r29 自述三处新增与删除自检成功；r22 复测该 hook 无效，矛盾已登记
- 04:14:30 逐字提取 r12 `$r12Edges` → `probe-r30-r12edges.mjs` 结果：3590 B，与 r29 提取件逐字节一致（same=True）
- 04:15:10 跑绿态基准（当前产品字节，r12 同探针） 结果：EXIT=0，11 行与 r22 §2 绿态逐字一致
- 04:15:20/35 红态基准首跑 结果：stdin 相对导入失败（ERR_MODULE_NOT_FOUND），未产生行为输出
- 04:15:55 红态基准重定向器（URL 前缀改写 + data URL 装入 fixed 字节） 结果：EXIT=0，11 行与 r12/r22 红态逐字一致
- 04:16:05 读 `tests/unit/waterfall/1041-verify-retry.test.js` 结果：S-03 两条用例断言 timers.length=1、恢复后 notified=[roundId]、游标=roundId
- 04:16:20 读 `tests/unit/waterfall/1041-cursor-prefix.test.js` 结果：S-02 用例断言通知序 [sixth,fifth]、游标 '6'；场景 X/①/跨画师缺失用例锁升序断言
- 04:16:35 读 `tests/integration/waterfall/684-cold-start-baseline.test.js` 结果：D-01「无后续信号」用例基线释放后不再调任何入口，断言 notified [2,1]、游标 '2'
- 04:18:05 写 `r30-revert-hook.mjs`（8 单元还原器，R30_UNIT 环境变量选择）＋`r30-run-stub.mjs`（hook+URL 改写探针） apply_patch 成功
- 04:18:15 R30_UNIT=ALL 组合还原跑 r12 探针 结果：EXIT=0，11 行与 fixed 红态逐字一致（还原器组合面有效）
- 04:18:25 8 单元各自单独还原跑 r12 探针＋3 用例文件 结果：探针差分 U1→D-01、U2→S-02+D-01、U3→S-03、U8→S-03 定时器 [10000]≠[5000]；测试批误跑（未挂 hook）作废
- 04:18:55 重跑带 hook 的测试批（`--import r30-test-stub.mjs`） 结果：U1 fail 1（D-01 无后续信号）、U2 fail 6（S-02＋D-01 两条＋场景 X/①/跨画师缺失）、U3 fail 2（S-03 两条）、U5 fail 2（S-03 两条·游标断言）、U6 fail 5（D-01 两条＋场景 X/①/跨画师缺失）、U4/U7/U8 全绿
- 04:19:05 定向补跑 U6+U2 / U2+U7 / U2+U4 / U2+U8 探针与用例 结果：组合态红证均归 U2；U7/U4/U8 单还原无任何反例红
- 04:19:15 U5 单独还原失败定位 结果：S-03 两条用例的「交付后游标推进」断言失败（replayHead 不走批次走查，游标停在 0）→ U5 有红证，保留

- 04:19:40 断言明细核对 结果：U5 红在 `1041-verify-retry.test.js:154/189`（游标推进 0≠1）；U3 红在 `:147/181`（timers 0≠1）；U1 红在 `684-cold-start-baseline.test.js`「待办 2 交付，批次补交第 1 轮」；U6 红含 D-01 交付序 [1,2]≠[2,1] 与场景①后轮不交付
- 04:19:50 U4/U7/U8 红证复验 结果：单还原无任何反例红；U2+U4/U2+U7/U2+U8 组合红证均归 U2；U8 仅 timers 5000→10000（attempts 语义差分），不构成 r12 反例
- 04:20:00 判定死改动＝U4/U7/U8 结果：进入删除阶段（apply_patch 逐块删）
- 04:20:10 apply_patch 删 U4（订阅者门控）/U7（前置判重）/U8（attempts 叠加） 结果：node --check EXIT=0，体积 14615→15135→15142 B（含中途误改还原）
- 04:21:00 删除后绿态探针 结果：r29 三反例仍绿（D-01 got [2,1]、S-02 got [6,5] cursor 6、S-03 timers [5000]）；U8 删除方向核对结果：r29 语义＝重试不叠加 attempts，fixed 语义＝叠加；还原器 U8 已改为「existing ? +1 : attempts」方向，与 r29 一致
- 04:22:30 r30-revert-hook.mjs 修正（U4/U7/U8 的 before/after 方向、ORDER 去 U8） 结果：hook check EXIT=0
- 04:23:15 U4/U7 定向复验 结果：U4 verify-retry 4/4 绿；U7 探针 got 重复属 U2+U6 组合效应，非独立反例
- 04:24:00 U7 定向复验（还原器方向修正后） 结果：verify-retry 4/4 红（核证连续失败、补跑重放共用判定、S-03 两条全部红）→ U7 有红证，不是死改动，恢复保留
- 04:24:20 U8 定向复验（还原器方向修正后） 结果：verify-retry 4/4 绿 → U8 无反例红证，死改动
- 04:25:00 最终字节＋回归 结果：唯一交付文件 15157 B；r12 探针 EXIT=0、11 行绿态；12 个测试文件 47/47 绿；死改动清零（U4/U8 删除，U7 保留）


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

## Gate（最终）

```text
node --test            tests 1247 / pass 1246 / fail 0 / skipped 1（r30-node-test-full.txt）
CODE_COUNT（钩子扩展名）  0（两个超限 JSON 为登记数据文件，不在钩子扩展名内）
verify-batch-plan.mjs  PASS V1–V7
verify-schedule.mjs    PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table B05 PASS BATCH-TABLE B05
verify-readers.mjs     PASS ZERO-READER keys=1097
similarity-session.js  15157 B ≤ 20000 B
```

- 04:26:30 技术出口（node --test 全量＋四校验器＋CODE_COUNT） 结果：全绿；报告与唯一交付文件落盘完成


- 04:27:00 交付物核对 结果：报告 14172 B（UTF-8）、代码 15157 B（63 增/45 删 vs fixed）；本单路径均在允许写范围内（src/web/waterfall/similarity-session.js、tests/ 未动、artifacts/B05/m5/build/）

