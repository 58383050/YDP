# B05 M5 方案整改 r31

## 0. 对象与基线

- 被改文件：`artifacts/B05/m5-plan.md`。
- 整改前：整文件 `146701 B / 702 行 / SHA-256 681e25d0f867c56ea035274d564386d75ea80e952c8e14c9be3790afb3cc847e`；正文 `146583 B / 700 行 / d245d54f…`；快照 `D:\tmp\m5-r31-before.md`。
- 本轮依据：`artifacts/B05/m5-plan-second-review-full-r13.md`，`M5_PLAN_SECOND_REVIEW_FULL_R13: FAIL/4`（F13-01…04）＋ O13-01/O13-02。
- 整改后：整文件 `159600 B / 719 行 / SHA-256 6c66beed98e668dbdbee27e990379de57b02fc2885089ae946008323e0f5b430`；正文（末行及其前导 CRLF 两字节均不计入）`159482 B / 718 行 / SHA-256 fcb7a05fe0e305e8c8719af53ed9eb47d4de3beb482ae7d69cd20e4524963c48`。
- 改动面：`git diff --no-index --stat` ＝ 99 行（58 insertions / 41 deletions）；全部落在 §2.1 resume 句、§2.4／§2.4.1、§3 一行、§4 文件表、§5 内部顺序与接缝行、§6 683/684 断言、§7 一行与计数、§8 四行、指纹指针、末行。
  改动块明细：§2.1 resume 1 行；§2.4 块（413—422）重写；§2.4.1 新增（423—452）；§3 +1 行；§4 engine 替换＋routes/queue 新增＋gates 恢复/repository/main 替换；§5 内部顺序 1 行＋接缝行；§6 683 尾部追加＋预算措辞替换、684 一处替换；§7 +1 行及 17 计数；§8 四行；指纹指针 1 行；末行。

## 1. F13-01：跨 drain 再入的具名生产触发

- **结论**：新增唯一 drain 门 `requestDrain()`；它串行化所有 kick，并在一次 pass 返回且仍有 `failed_retryable` 重扫项时，用既有 `setImmediate`（`library/presence.js:37` 的同一事件循环让出原语）自动再入 **至多 1 次**并 await 完成；之后回到稳定态，下一次真实 kick 开新链并重新获得 1 次预算。
- **API**：`runTasks() -> { retryableRescan: boolean }`（本 pass 结束时 failed_retryable 快照是否仍有未完成项）；`requestDrain() -> Promise<void>`，每个外部 kick 链的 autoBudget 初值 1，只据此决定 P4。
- **触发源逐一判定**（方案 `:422`）：`startup.register` 每进程仅一次；`crawl/routes` 提交、task-routes 查询、UI 可见性均为用户事件；`retryPass` 受同 drain 预算——均不能承担 D1 返回后的自动 D2。选定 P4 自动续跑，挂在「pass 返回且仍有 failed_retryable 重扫」这一既有生命周期状态上，不新增定时器/轮询/第二队列。
- **生产 kick 清单**：P1＝组合根启动链（`startup.register()` → `gates.recoverPartialRelease()` → `SIM/DPY resume` → `requestDrain()`）；P2＝`POST /api/crawl/rescan` 的 `queue.submit()` 后；P3＝入口 3 `onRescanSettled` 后（fire-and-forget；drain 内只置 wake，立即返回，避免自 await 死锁）；P4＝本链自动续跑。
- **公平晋升**：重扫阶段取进入时 `failed_retryable` 快照（id 去重），`promoteFailedRescan({ skipIds })` 按 id 序跳过本 pass 已尝试项；每 id 每 pass 至多 1 次（预算＝快照大小，有限；`retryPass` 不另给）。E0 持续失败不再吞 E1。
- **落点**：`:416`（入口 3 先 `onRescanSettled` 再 `requestDrain`）、`:422`（drain 单循环／P4／公平预算／所有权）、`:541`（engine 行）、`:556`（main 行）、`:604`（§5 内部顺序 6）、`:695`（§7 [选择] 行）、`:655`（683 断言）。
- **断言**：683 的 `F13-01 跨 drain 自动再入` 变体 a（比较器按调用序前 N 次失败、其后成功；一次 `await requestDrain()` 内 D1→P4→D2，E 仅 done 一次、关联相似轮各唯一完成）；变体 b（E0/E1 两个 failed 项在 D1＋D2 各试一次后均失败，返回稳定；比较器恢复后由真实 `POST /api/crawl/rescan` 开 D3，按快照各晋升 1 次，E0/E1 成功、E2 走新 queued 项；无忙等、无 E0 饿死 E1）。

## 2. F13-02：生命周期表按真实等价类重建

- **维度**：`E 状态 × 当次 T 状态 × 历史关联 × 相位 × 触发源`；active（queued/yielding/running）按 `repository.js:10` 同一 active 复用集合归并并给出理由；历史关联另列。
- **规模**：17 个生命周期行（`:429—445`）＋ 6 个事务断点格（`:449—452`），共 23 格。除 #1（唯一空终态）与 #17（不可达）外，其余 15 行均为「可达且需动作」；6 个断点格均为观察/断言格。
- **四类窗口补齐**：
  - #4：`claimNextRescan` 置 E running 后、`ensureTask` 前退出（repository.js:363—368 → engine.js:213—214），E.running/T 不存在 → R1 的 `queue.recover` 回 queued，回 #3。
  - #9／#10／#11：`engine.js:147` 已持久 T.done、`:219` 前退出（E.running/T.done → 重启 E.queued/T.done）；`:219` 写失败、`:223` 成功（E.failed/T.done）；均由下一次 drain 新建任务/新执行轮关联并只执行一次，旧 T.done 留历史。
  - #15：H1/T1 failed、H2/T2 成功、E done 后旧 T1 仍非 done；普通 retryPass（engine.js:188—191）把 T1 回 queued 并执行一次（revisited 全复用），E 保持 done、不再结算。
  - #14：E.done/T.done 不再是「无下一动作」——入口 3 还要 `advancePartialRelease({artistId})` → `onRescanSettled` → `requestDrain`；两者完成前不得称稳定完成。
- **#11 缩窄**：①前提正文与 #17 明确「当次结算 T 必须 done」仅指 `engine.js:219` 检查的那一个 T；历史关联旧 T 非 done 是可达状态（#15）。
- **表与正文同源**：表只索引 §2.4 ③ 的既有函数（claimNextRescan／ensureTask／executeTask／updateRescan／promoteFailedRescan／advancePartialRelease／onRescanSettled／requestDrain），不新增动作。
- **逐格断言归属**：1→F10-01；2→F13-01；3→F11/F12；4→F13-02-w1；5→F10/F11/F13-04；6→F11/F12；7→F12/F13-04；8→F11；9→F13-02-w2；10→F13-02-w2；11→F13-02-w2；12→F11/F12/F13-01；13→F9/F11；14→F9-01/F13-03；15→F13-02-w3；16→F9-01/F12；17→F13-02（负向不可达）。六格→683 `ensureTask事务断点`＋F13-02-w1/w2（新建-1/2 回滚无任务/关联；新建-3 同时存在；复用-1/2 保留 T1/旧关联、仅本次关联回滚；复用-3 INSERT OR IGNORE 不新增、不重复执行）。
- **落点**：`:419`（①＋六格指针）、`:423—452`（表＋六格）、`:655`（窗口断言）。

## 3. F13-03：已迁 gate_pending 的发布窗口纳入启动恢复

- **改法**：入口 4 `gates.recoverPartialRelease()` 的发现集合改为**可延续的待发布集合＝candidate ∪ gate_pending**：对每个未关状态（open／running／settling）分别调 `repository.listRoundsByStatus(status)`，再以 `repository.listWorksByState(roundId, ['candidate','gate_pending'])`（与 `gates.pendingSet` 同一查询）按 (round_id, artist_id) 分组；逐组复用同一 `partialReleaseEligible` 与同一 `markScanComplete`／`applySimilarity`。
- **窗口**：`markScanComplete` 写完 b→gate_pending、`setRoundStatus(R,'settling')` 前中断（R 仍 running）；重启后发现 (R,B)（b 已不在 candidate），同一 `markScanComplete(R,{artistId:B})` 幂等置 settling，再由同一 `applySimilarity` 发布 b。
- **不变**：`closeIfIdle` 仍按 candidate＋gate_pending 全量计数；不新建第二发布器/第二分组来源；不要求改 `markScanComplete` 为单事务（若施工改用事务，边界仍为 `withTransaction`/`db.js:21`，本方案不采用）。
- **落点**：`:417`（入口 4）、`:420`（无参恢复分组）、`:544`（gates 恢复行）、`:655`（`F13-03 已迁 gate_pending 的发布窗口`）。
- **断言**：共享 R、A 持续失败、B 的 b 有成功回执且无未终态重扫；中断于 settling 前（及 settling 已写、apply 前）→ 重启 → b 由原 R 发布（因 A 残留 partial_released）、A 的 f 不发布、R 不关闭、B 相似轮唯一完成、不提前整轮完成。

## 4. F13-04：重扫执行任务的唯一所有权

- **改法**：所有生产 kick 只调 `requestDrain`；drain 进行中第二次 kick 仅置 `wake=true` 并立即返回（不递归 await），不并发调用 `executeTask`。`enqueueRescan` 作为独立执行循环**删除**（不作别名/兼容层），提交 kick 由 `crawl/routes.js` 的 `queue.submit()` 之后调用注入的 `requestDrain` 承担；`executeRescanEntry` 是重扫任务唯一执行者，普通 `claimNext` 的 `isClaimable` 守卫排除有未终态重扫关联的 queued/yielding 任务。
- **死锁修正**：P3 在 drain 内部调用 `requestDrain` 时只置 wake 并立即返回；首个外部调用链负责 await 全程。main 行的 `onRescanSettled` 已改为 fire-and-forget。
- **落点**：`:422`（所有权）、`:541`（engine 行）、`:546`（crawl/routes 行）、`:547`（queue 行）、`:556`（main 行）、`:604`（§5 顺序）、`:655`（`F13-04 单 drain 所有权`）。
- **断言**：真实 POST 提交 A 开链、T_A 在取数 await 阻塞；第二次真实 POST 提交 B 触发 `requestDrain` → 合并（wake），T_A 执行计数=1，B 的队列项保持 queued；阻塞解除后 T_A/E_A 各一次完成，链再认领 B 的项；无死锁、无回队预算竞争、record 游标推进一次。

## 5. O13-01／O13-02

- **O13-01**：`:714` 指纹载体指针由 `m5-plan-remediation-r28.md` 指向 `artifacts/B05/m5-plan-remediation-r31.md`（本报告末行记录整改后整文件 159600 B／719 行／6c66beed…；r30 仍保留整改前候选 146701 B／702 行／681e25d0…，不改旧报告）。派单原文指定 r30 是因为其末行对应整改前候选；整改后当前载体为 r31，若仍指 r30 会重复上一轮的「载体滞后」，故按事实指向 r31。
- **O13-02**：`:200` 明确 `base_order_keys` 是建轮审计快照（仅审计、不作重排输入；重排判定见 `completeRound` 前后两次 `orderOf`）；`:55` 与 `:236—237` 原表述已同义，不另立第二判据。§3／§4 无审计消费面，避免施工误接回重排判定。

## 6. 自核（实测）

- 整文件：`bytes=159600`、`lines=719`（不含末尾空行）、`sha256=6c66beed98e668dbdbee27e990379de57b02fc2885089ae946008323e0f5b430`。
- 正文口径：从文件第一个字节到末行之前那个 CRLF 的两字节之前；`bytes=159482`、`lines=718`、`sha256=fcb7a05fe0e305e8c8719af53ed9eb47d4de3beb482ae7d69cd20e4524963c48`，与末行自报逐字相等。
- 结构：`##` 8＋`###` 9＝17 个标题；`M5_PLAN: PASS-READY` 1 处；`completeRound({ roundId, reordered })` 1 处；§1 30 行 seq＝124、125、675—689、751—761、1041、1068；§7 `[选择]` 17 行；gates 恢复行 1 条；所有 Markdown 表列数一致。
- 编码：CRLF＝719、孤立 LF＝0、BEL＝0、其它非法 C0＝0、U+FFFD＝0、无 BOM。
- 旧写法残留：`bindRescanExecutionRound`＝0、`BEGIN IMMEDIATE`＝0、`engine.enqueueRescan`＝0、`先 enqueueRescan`＝0、`同一承诺`＝0。
- 调用面清单：
  - `promoteFailedRescan`：`:422`（唯一回队动作／`skipIds` 公平预算）、`:430`（#2）、`:439`（#11）、`:440`（#12）、`:541`（engine 行）、`:545`（repository 唯一写者）、`:593`（§5 接缝行）、`:655`（断言）、`:695`（§7）、`:703`（§8 禁止补丁）、`:705`（§8 修改空间）。
  - `claimNextRescan`：`:422`（2 次）、`:429`（#1 空态）、`:431`（#3，2 次）、`:433`（#5）、`:434`（#6）、`:438`（#10）、`:439`（#11）、`:440`（#12）、`:444`（#16，2 次）、`:541`（engine 行）、`:655`（断言）。
  - `applySimilarity`：`:384`（接口契约）、`:415`（入口 2）、`:417`（入口 4）、`:420`（4 次：画师域动作／恢复分组）、`:422`（drain）、`:455`（执行顺序）、`:543`（3 次：gates 唯一发布判定／前提过滤／不建第二发布器）、`:593`（§5 接缝）、`:655`（16 次：683 断言族）、`:656`（684）、`:702—705`（§8 三项表态）。
- 改动面：见 §0；无越界文件改动，未新增文件，未跑构建/测试/提交。

## 7. 最高要求 1—5 逐项表态

1. **第 2 项（模块化）**：`requestDrain` 仅作为 `crawl/engine.js` 的导出生产入口，经组合根注入 `crawl/routes.js`；engine／gates 仍不 import SIM/RUN；`runPending({artistId,crawlRoundId})` 是 SIM 既有过滤形态，不新增跨域深引用；`requestDrain` 串行门（draining／wake／autoBudget）已登记 §3，未新增未登记全局可变状态；`promoteFailedRescan({skipIds})` 仍只在 `crawl/repository.js` 一个写者。**不违反。**
2. **第 3 项（禁止补丁套补丁）**：删除 `enqueueRescan` 独立执行循环而非保留别名；drain 唯一入口 `requestDrain`、回队唯一写者 `promoteFailedRescan({skipIds})`、发布唯一判定 `applySimilarity`、完成唯一调用 `completeRound`、重排唯一判据 `orderChanged(orderOf(...))` 均各只有一处。**不违反。**
3. **第 4 项（禁止给不存在的东西加判定）**：自动续跑有 P1—P4 真实调用方与停止条件（无 failed 或预算用尽），不是无调用方的公开面；六格断点表是事务观察值，不新增生产分支；表 #17 明确标「不可达」并给出 `:219` 依据，不写不可达代码；未新增测试专用生产分支。**不违反。**
4. **第 5 项（良好修改空间）**：drain 串行化与一次自动续跑单点在 `requestDrain`；失败项公平晋升单点在 `promoteFailedRescan({skipIds})`；生命周期表只索引既有动作，与 §2.4 ③ 同源；`base_order_keys` 只作建轮审计、不接回重排判定；同一事实不在两处各写一套迁移动作。**不违反。**
5. **第 1 项（功能完整）**：F13-01…04 的每条改法均落到 `方案文件:行`（见 §1—§4）；表 23 格均有断言归属；收口按批次第一段与终局第二段分别执行，本报告只提供方案证据，不预支施工/验收结论。**不违反。**

REMEDIATION_R31: DONE bytes=159600 lines=719 sha256=6c66beed98e668dbdbee27e990379de57b02fc2885089ae946008323e0f5b430