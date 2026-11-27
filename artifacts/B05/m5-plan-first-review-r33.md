# B05 M5 方案一审增量 r33

判据＝项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

## 0 对象与范围

- 被审对象＝`artifacts/B05/m5-plan.md`。整文件实测 **180598 B / 755 LF / SHA-256 `2d2251bb1fac763fed75316c32830c4719edcb6957efc3dd6c6b7a9a82c4bcaf`**，与派单指纹一致。
- 正文口径复算：从首字节起、到末行 `M5_PLAN: PASS-READY` 前的 CRLF 之前，实测 **180480 B / 753 LF / SHA-256 `abe5322d5fff6602f124374d50d07f9663ea0e460b124f820af783ba0ee14150`**，与末行自指一致。
- 本轮只判 r33 整改及其直接触及面；对照基线 `D:\tmp\m5-r33-before.md` 增量＝87+/51-，另与 `D:\tmp\m5-r33-partial.md` 对读确认断线前改动已包含在当前文本中。基线差异只作定位，不据 diff 免检。

## 1 F14 逐项核验

### 2.1 F14-01 · 恢复集合的扫描时点资格 — PASS

1. 判定表实体闭合。`m5-plan.md:461—474` 给出 `recoverablePartialRelease({ roundId, artistId }) -> boolean`；R1—R6 逐行由持久事实→读面→结论→下一动作组成。R1 用 `crawl_task.status`／`roundHasUnsettledTasksForArtist`，R2 用 `crawl_work.release_state`，R3 用 `failed_retryable`＋成功回执，R4 明确不可续办，R5 不进入判定，R6 只说明组间噪声不影响本组。
2. “已写回执、记录未推进”的中途重启被挡住。单画师普通增量 R 中 b 仍 candidate、任务未终态且无发布事实，R4 判 false（`m5-plan.md:470`）；`m5-plan.md:690` 的 F14-01 真链断言要求 `recoverablePartialRelease`＝false、b 不入流、零迁移零发布、`closeIfIdle` 不误关。生产链从 `startup.register()`／组合根启动链进入，未允许直调 advance/recover，也未预填状态。
3. 未新增状态列或第二完成标志。`m5-plan.md:463` 明写全部由既有列与既有读面推导；§3 也未新增相关持久列。

### 2.2 F14-02 · 跨 drain 保证与快照/晋升同一集合 — PASS

1. 停止边界之后的具名再入口逐个点名。`m5-plan.md:422` 的保证范围 (c) 给出 P2 下一次 `POST /api/crawl/rescan`、P1 下一次进程启动（`queue.recover` 后由 P1 认领）、P3 另一重扫项 done 后 kick。比较器迟恢复的进程内无自醒窗口被写成停止边界，并在 §5.2 `m5-plan.md:673` 登记 T14-01，消费方＝P2/P1、归属 seq 632，未用“以后会重试”糊过。
2. 快照与晋升同一集合。`m5-plan.md:422` 将 `snapshot` 定义为本 pass 唯一候选集合，`promoteFailedRescan({ snapshot, skipIds })` 从 `snapshot ∩ 当前仍 failed_retryable − skipIds` 晋升；`m5-plan.md:567` 要求 snapshot/skipIds 均必传且引用同一变量。空查、回队、预算耗尽观测值均在 `m5-plan.md:422` 写明。
3. 公平断言可证伪。`m5-plan.md:690` F13-01 覆盖 E0 持续失败而 E1 获试的变体 b，也覆盖“pass 中新失败项到达”的变体 c，并要求 D2 后无自主再入。
4. 未引入定时器、轮询或后台线程。自动续跑只允许既有 `setImmediate` 一次，且 `m5-plan.md:422` 明写禁止第二唤醒源。

### 2.3 F14-03 · 生命周期表与 live 执行恢复边界 — PASS

1. `E.running × T.queued` 已入表。`m5-plan.md:435` 新增 #4a，给出 `repository.js:99—105` 建 T 为 queued、`scheduler.js:72—80` 才置 running、重扫路径不经 `claimNext` 的相位依据，并给真实下一动作 `executeTask → scheduler.complete → getTask → updateRescan`。
2. 恢复与 `startup.register` 相对顺序有断言。`m5-plan.md:417` 将启动链承诺作 `requestDrain` 门内恢复前导，任何 kick 先等前导再 pass；`m5-plan.md:690` F14-03 要求恢复链先于本进程任何 pass、E2 在前导完成前仅排队、首个 pass 后 recover 写点计数恰 1，因此不存在本进程 live 的 E.running 被 recover 回写 queued 的重叠窗口。
3. 六格事务表只有一套预期。`m5-plan.md:452—459` 定义新建/复用×三断点与“复用 COMMIT 后 `(E,T1.round_id)` 恰 1 行、已存在即零新增”的唯一契约；§6 `m5-plan.md:690` 的 F13-02 只引用该表，未另写第二套。
4. 表格逐格可读。20 行中 #17—#19 给出反证依据，#1—#16 与 #4a 的下一动作均引用正文函数；表列数核验一致。

### 2.4 F14-04 · 旧入口消费者迁移与装配边界 — PASS

1. 现库 11 处调用点逐条有去向。`m5-plan.md:600—610` 覆盖 `rescan-queue.test.js` 的 :109/:116/:136/:159/:169/:187/:235、`failure-stage.test.js` 的 :47/:68/:190、`gates-flow.test.js:48`，并把生产 `queue.js:13` 明确标为提交边、不迁移。实测 `rg "enqueueRescan"` 与该清单一致。
2. :109/:116 不是只换函数名。`m5-plan.md:604` 改写为“普通源先清”语义：drain 先经 `claimNext` 处理 queued 增量，增量未终态时重扫阶段不开始、entry 保持 queued；增量终态后同一链才认领重扫。这与原用例“活动增量存在时不开始重扫”等价，并保留负向断言与观察面。
3. 未供货装配边界自洽。生产路由可无条件挂，但 `createCrawlRoutes` 的执行触发注入可为空：`m5-plan.md:568`/`:578` 规定 engine 未供货不注入、POST 只持久排队；`m5-plan.md:690` F14-04 要求 origin 照写、返回成功、无报错、无 drain，接线后第一次具名 kick 才消费一次。
4. 未以删断言或改名绕测。迁移表要求 FIFO、失败隔离、回队重试、合并执行、failureStage、gate 流转断言逐条保留；删除面核验把 engine 侧与测试直调归零。

### 2.5 F14-05 · 普通收尾 SIM 重判接线 — PASS

1. 调用点为真实生产位置与条件。`m5-plan.md:424` 的 ⑤ 定义 `onCrawlSettled({ artistId, crawlRoundId })` 三处：afterTask 的 settling 循环在每次 `applySimilarity` 后通知，`round.id===task.round_id` 时对 task 画师恒通知；入口 1/2 按发布返回 `artistIds` 通知；入口 3 对 `rescanRoundsOf` 逐轮通知。对应现行 `engine.js:147—175` 与 `engine.js:213—219` 的结算/发布事件。
2. resume 等待后依赖真实收尾完成。`m5-plan.md:691` 的 `'684 S 等待期重启靠真实普通收尾完成'` 规定无重扫、无第二次 GET、测试不手调 runner；P1 经 `requestDrain` 执行 T 后由 afterTask ⑤① 通知 `runPending`，再扩员、物化、唯一 complete。
3. 仍只有一套完成闸。通知只调用既有 `runPending`；complete 仍只由 runner 写一次；无第二 SSE、第二条通知链或第二完成判定。
4. E.done 与普通收尾用例独立。`m5-plan.md:691` 明确 F14-05 与 F9-01 各自独立、各自观察触发者，不合并。

## 2 全局回归（增量表态）

1. 范围未变：§1 仍 30 seq、62 义务段；seq 序列与 `D:/tmp/b05-m5-obligations.md` 完全一致（124/125、675—689、751—761、1041、1068），无删 seq、无跨批越界。
2. 单一权威未破：无第二调度器、第二重试器、第二发布器、第二完成闸、第二唤醒源或第二执行权威；生产 kick 仍只经 `requestDrain`，`applySimilarity` 仍是唯一发布判定。
3. 状态纪律：`requestDrain` 串行门（draining/wake/autoBudget/启动链承诺引用）已登记 §3 `m5-plan.md:543`；`onCrawlSettled` 是注入依赖，不是新增模块级可变状态。
4. 体积判断自洽：`repository.js` 19819 B 的拆分与追加同批要求保留在 `m5-plan.md:567`/`:612`；`WaterfallPage.vue`、`waterfall.spec.js`、`view.test.js` 的预拆边界保留；本轮只改方案文本，不新增实码文件。
5. 记录卫生：`M5_PLAN: PASS-READY` 恰 1 处；Markdown 表格列数一致；U+FFFD=0、BEL=0；`[选择]` §7 清单 18 项与自检一致；`:750` 指针已指向 `m5-plan-remediation-r33.md`，无 r32 旧指针。

## 3 增量四项

- **I1 改动完备性**：应改未改＝无。r14 五条涉及的判定表、drain 快照/停止边界、生命周期表、恢复门、迁移表、普通收尾接线均有落点。
- **I2 红→绿复现**：五个 r14 反例在当前文本均被挡住——F14-01 由 R4/`:470`＋`:690` 负向断点；F14-02 由同一 snapshot/`:422`＋F13-01；F14-03 由 #4a/`:435`、恢复前导/`:417`＋`:690`；F14-04 由迁移表/`:600`＋未接线断言/`:690`；F14-05 由 ⑤/`:424`＋`:691` 独立用例。
- **I3 消费端反证**：`recoverablePartialRelease`、`onCrawlSettled`、`requestDrain`、`promoteFailedRescan({snapshot, skipIds})` 与迁移后的测试入口在全文出现面签名一致；无未登记全局可变状态；`applySimilarity` 仍唯一发布。
- **I4 增量资格**：本轮事实性触发了“新增判据”（恢复准入）、“改条目结构”（生命周期表加列/加格）、“删入口并替换”（删除 `enqueueRescan` 执行循环、替换为 `requestDrain`）；未新增/改状态取值。按派单只记录事实，不改判链、不提升轮次。

## 4 观察项（非阻断）

- O33-01：`m5-plan.md:422` 把 P3 的消费条件写为“该画师另一重扫项 done”；但 `m5-plan.md:416` 的入口 3 对任一重扫项 done 都会调 `requestDrain`，全局 FIFO 也可能处理其他画师的 failed_retryable 项。该表述偏保守，不扩大保证、不引入第二唤醒源，施工时按 `requestDrain` 的实际全局语义落断言即可。
- O33-02：`startup.register()` 与 `crawlStartup.register()` 在文中并存；现库组合根变量为 `crawlStartup`（`src/server/main.js:222`、`:287`），计划正文已在 `:417`/`:578` 使用精确名。施工与测试按精确名接生产链，`startup.register()` 仅作同域简称理解。

阻断项：无。

M5_PLAN_FIRST_REVIEW_R33: PASS/2
