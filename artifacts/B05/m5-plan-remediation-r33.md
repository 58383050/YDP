# M5 方案整改 r33（F14-01…05 生命周期链重枚举闭合）

判据＝项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」），本报告末节逐条自证。

## 0 对象与上一轮已落说明

- 对象＝`artifacts/B05/m5-plan.md`（本轮改后整文件实测 **180598 B / 755 LF / SHA-256 `2d2251bb1fac763fed75316c32830c4719edcb6957efc3dd6c6b7a9a82c4bcaf`**；末行自指正文口径见 §6）。基线对照：`D:\tmp\m5-r33-before.md`（159600 B）、r31（146701 B）；本轮起步时相对 r33 基线已有 4 处改动（`:416—453` 区域，11+/7−）。
- 上一轮已落且本轮保留：①入口 3 唯一 P3 接线改名 `onCrawlSettled`（现 `:416`）；②入口 4 恢复主体改写「只恢复扫描完成事实已持久的组」（现 `:417` 前半）；③`:422` drain 编排快照化＋保证范围收窄（现 `:422`）；④六格事务表唯一契约（现 `:452—459`）。上一轮已落但口径需补齐的：判定表只留了引用没有实体、恢复无边界、生命周期表与断言脱节——本轮逐项落实体。
- 本轮判定链＝`NEXT: 整改 → 一审增量 → 二审增量`；上一轮有效二审＝全量 r14 `FAIL/5`。

## 1 逐条闭合

### F14-01 恢复待发布集合补「扫描时点资格」

- **改在哪几行**：`:417`（入口 4 内「恢复不得把没跑完的轮当完成（F14-01）」段＋恢复准入 `recoverablePartialRelease` 引用）；`:461—472`（**新增 §2.4.1-b 恢复准入判定表**，R1—R6 六行判定实体）；`:690`（§6 683 行新增「F14-01 恢复准入负向断点」真链断言）；`:427`（维度行补「不新增读面」声明）。
- **怎么算**：判定表（`:462—470`）行＝组内持久事实、列＝读面（表／列／导出函数）／结论／后续动作真实函数：R1 该组登记任务全 `done`（`crawl_task.status`＋`roundHasUnsettledTasksForArtist`）→可续办；R2 已有 released/partial_released 行（`crawl_work.release_state`）→可续办；R3 GM-325 失败例外在场（`failed_retryable`＋`listLatestPairReceipts` 成功回执）→可续办；R4 仅成功回执、任务未终态（纯正常扫描中断）→**不可续办、零迁移零发布**；R5 无待发布行→不进入判定；R6 另一画师已发布／轮 settling→不影响本组独立判定。全部由既有列与既有读面推导，不新增状态列、不新增第二完成标志（`:472` 挂 §6 断言）。
- **哪条断言能证伪**：红＝单画师普通增量 R 取数 [a,b]、a 回执已落 b 未扫时重启，旧口径按「candidate∪gate_pending＋成功回执」把 b 直接发布；绿＝`recoverablePartialRelease(R,A)` 按 R4 判 false，b 仍 candidate、不入流、`closeIfIdle` 不误关、同轮 B 组（任务已 done、b_B 已 gate_pending）照常推进、R 续跑后经既有 afterTask 正常发布（正向对照）——断言体见 `:690` F14-01 段（真实 `startup.register()` 链进入，禁预填、禁直调 advance/recover）。
- **未做与理由**：无。读面未扩（守「不解析散文」裁定，判定全部落既有查询）。

### F14-02 跨 drain 重试保证收窄为可证形态

- **改在哪几行**：`:422`（**进入时取一次 `snapshot`＝入口快照唯一候选集合；晋升＝`snapshot ∩ 当前仍 failed_retryable − skipIds`，两处引用同一变量；空查三种情形返回 null；「无 skipIds 取最小 id」缺省分支删除（O14-02）；保证范围 (a)(b)(c) 收窄——跨 envelope 再入逐个点名 P2 下一次 POST／P1 下一次启动／P3 同画师另一重扫 done，停止边界明写「比较器迟恢复时进程内无事件自醒」，缺口 T14-01 归属 seq 632**）；`:567`（repository 行 `promoteFailedRescan({snapshot, skipIds})` 均必传）；`:627`（§5 依赖行签名同步）；`:673`（**§5.2 新增 T14-01 缺口登记行**：消费方 P2/P1、归属 seq 632、不新增定时器/轮询/第二唤醒源）；`:690`（F13-01 变体 b 增「D2 返回后进程内无任何自主再入」断言＋变体 c「pass 中新失败项到达」）；`:730`/`:737`/`:741`（§7 选择与 §8 项 1/项 5 签名同步）；生命周期表 #2/#11/#12（`:432`/`:442`/`:443`）晋升签名统一。
- **怎么算**：保证＝(a) 本 pass 内每个快照 id 至多一次；(b) 本链内 pass 返回且仍有 failed_retryable 且预算未用时经既有 `setImmediate` 自动再入一个 pass（D2），D2 结束即停；(c) 跨 envelope 只由 P2/P1/P3 三个具名事件承担。观测值：空查（快照空／全在 skipIds／其间状态已变）→ null、pass 结束；回队→E 保持 failed_retryable、`(E,H)` 关联保留；预算耗尽→D2 结束即停、无 D3。
- **哪条断言能证伪**：红＝快照与晋升两集合各写一遍，空查可返回不在快照里的 id、变体 b 靠额外 POST 才成立「自动」；绿＝同一变量＋必传参数＋变体 b 断言「D2 返回后无任何自主执行直到 POST」＋变体 c 证明 D1 内新失败项（不在进入快照）经 P4 的 D2 新快照**同链内自动**获试——两类来源（进入时快照项、pass 中新失败项）各自晋升、互不吞并（`:690`）。
- **未做与理由**：变体 b 的 D3 仍由 P2 POST 触发——按 §0 允许的「明确降级为欠账」路径处理：进程内停止边界已单列断言、T14-01 已登记 §5.2（`:673`），POST 部分改述为「具名事件路径验证」，不再写成「以后会重试」。

### F14-03 生命周期表补可达格＋恢复不误处理 live 执行

- **改在哪几行**：`:429—450`（**生命周期表整表重列**）；`:427`（维度行：P1 改「门内恢复前导」、P3 改 `onCrawlSettled`、恢复边界声明、新增「持久读值来源」列说明）；`:417`（**恢复边界契约**：组合根 listen 前创建一次性启动链承诺，注入 `requestDrain` 门内首段 await，任何 kick 先等前导再 pass——恢复变更执行时本进程无 live 持有者，判据＝门内顺序而非内存持有者登记）；`:543`（§3 串行门登记增「启动链承诺引用」——只读 await，真值仍在持久表）；`:578`（main 行：listen 前创建承诺＋P1 kick 定义）；`:638`（§5 内部顺序 6 同步）；`:690`（**新增「F14-03 恢复不夺权」真链断言**）；`:731`（§7 新增「启动恢复边界取法」[选择]，备选与理由齐全）。
- **怎么算（表）**：改后 20 行＝17 个可达格（#1—#16 共 16 行＋新增 **#4a：E running × T queued（新建 T、executeTask 进行中、取数 await 停留）——`repository.js:99—105` 建 T 一律 queued、重扫路径 `engine.js:213—217` 不经 `claimNext`、`engine.js:120` 只写轮状态**）＋#17 扩为「done × 当次结算 T∈{不存在,queued,running,failed_retryable} 全列不可达（`engine.js:219` 反证）」＋新增 **#18（T=settling 全列不可达：`crawl_task` 无 settling 写点，settling 是 `crawl_round` 状态）**与 **#19（E=yielding 不可达：`rescan_queue` 状态机无 yielding，`updateRescan`/`queue.recover` 写点反证）**两个反证格。原表无删格（#1—#16 全保留，仅加列与措辞修正）。每行新增「持久读值来源（表／导出函数）」列，逐格挂真实读面行号。
- **恢复边界**：P2 与 `startup.register` 相对顺序＝P2 的 POST 在前导完成前只持久排队（drain 等待前导），恢复（register 的 recover 写点＋`recoverPartialRelease`＋resume）先于本进程任何 pass——`executeTask` 只在 pass 内发生，故恢复无 live 对象可夺权；不引入内存 registry 当真相。
- **哪条断言能证伪**：红＝`observeExits` 期间 POST 先到、drain 抢跑，register 的 recover 把本进程正持有的 E.running 回写 queued；绿＝断言 E2 仅持久排队、恢复链先于任何 pass 完成、首 pass 后 recover 调用计数恰 1（无重叠窗口）——`:690` F14-03 段。六格事务表统一契约（`:452—459`）为上一轮已落，本轮经 §6.1 对读核验一致，未再改。
- **未做与理由**：无。

### F14-04 删除旧执行入口的消费者迁移闭合

- **改在哪几行**：`:600—610`（**§4 新增消费者迁移表**：现调用点（文件:行）→原语义→新入口→原断言去向，含删除面核验 `rg "enqueueRescan\(" src tests` 零残留）；`:568`（routes 行：`requestDrain` 可选注入，未供货仅排队不报错）；`:578`（main 行：未供货不注入）；`:690`（**新增「F14-04 未接线断言」**）。
- **怎么算**：迁移表逐点列出 `rescan-queue.test.js:109/:116/:136/:159/:169/:187/:235`、`failure-stage.test.js:47/:68/:190`、`gates-flow.test.js:48` 与生产 `queue.js:13`（提交边，**不迁移**、勿与执行循环混淆）。`:109/:116` 两条专验「活动增量存在时不开始重扫」——**不许只换函数名**：改写为「普通源先清」语义（drain 内 `claimNext` 先认领执行 queued 增量任务、可控取数阻塞观察，增量未终态期间重扫阶段不开始、entry 保持 queued；「不越权扫」由 `runTasks` 源序承担，`:422`）。
- **哪条断言能证伪**：红＝比较器／封面未供货时 POST 调不存在的 `requestDrain` 报错、或接线后无人消费存量 queued；绿＝未注入时 POST 仅持久排队（origin 照写、返回成功、无报错、无 drain），接线后第一次具名 kick（P1 启动或下一次 P2 POST）真实消费一次、无第二消费入口（`:690`）。
- **未做与理由**：无。迁移不靠 `--no-verify`/改名/删断言；被删公开面（engine 执行循环）迁移后生产＋测试零调用方。

### F14-05 普通收尾的 SIM 重判具名生产接线

- **改在哪几行**：`:424`（**⑤ 唯一通知点**：①`afterTask` settling 循环内每次 `applySimilarity` 后通知——`round.id===task.round_id` 时对 `task.artist_id` **恒通知**（零发布情形靠它）、另按返回 `artistIds` 通知发布行画师；②入口 1/2 推进后通知；③入口 3 重扫终态（`:416`））；`:414`/`:415`（入口 1/2 加「推进后按⑤②通知」指针）；`:245`（SIM 侧「重新求值入口」重写为具名通知与 resume，删 `onRescanSettled` 旧形态）；`:477`（执行顺序末段点名 runPending 生产发起者＝`onCrawlSettled` 与 resume，无其它调用方）；`:563`（engine 行：三处通知点＋`onCrawlSettled` 注入依赖）；`:578`（main 行：唯一绑定 `onCrawlSettled → runner.runPending`，回调内不调 requestDrain——O14-01 收敛说明）；`:638`（§5 顺序 6 同步）；`:691`（§6 684 行：三处 `onRescanSettled` 改名 `onCrawlSettled`（rescanRoundsOf 逐轮）＋**新增 `::'684 S 等待期重启靠真实普通收尾完成'` 变体**）；`:690`（683 行 ensureTask 断点接线名同步）。
- **怎么算**：一套完成闸——通知只让 runner 重跑既有 `runPending`（§2.1），complete 仍只由 runner 写一次；无第二 SSE、无第二次 GET、无测试手调 runner、无新增完成判定。
- **哪条断言能证伪**：红＝S 绑 C 等 T、resume 后 T 由 P1 执行发布，收尾无 `runPending` 发起者，S 无限等待；绿＝`afterTask` 的 `markScanComplete`→settling→`applySimilarity` 后 ⑤① 恒通知 `task.artist_id` → `runPending` 重判 `roundSettledOf` 首次 true → 扩员→物化→唯一 complete，且断言触发者＝该通知（runPending 恰被调用一次）、无重扫、无第二次 GET；与 E.done 用例（F9-01，触发者＝入口 ③ 对 `rescanRoundsOf` 逐轮的 `onCrawlSettled`）**两条独立用例、各自观察触发者，不合并**（`:691`）。
- **未做与理由**：无。

## 2 顺带闭合（观察项）

- **O14-01**：`:416` 与 `:578` 收敛为一处——唯一接线＝组合根把 `onCrawlSettled` 绑到 `runner.runPending`；另一处（原 main 回调内 `engine.requestDrain()`）不再需要，因 engine 入口 3 自身已调 `requestDrain`（`:416` 明写「回调内不调 requestDrain」）。
- **O14-02**：`skipIds` 缺省分支删除，收敛为必传参数契约（`:422`/`:567`/`:730`），生产与测试只有一种调用形态。

## 3 生命周期表对账（正文×断言挂接）

改后 20 行（17 可达格＋#17—#19 不可达/反证）；新增格 #4a（正文 `:435`、断言挂 `:690` F13-02-w1/F13-04 执行窗口与 F14-03 反证）、#18/#19 反证格（正文 `:449—450`、依据＝状态写点枚举）；行 #2/#11/#12 晋升签名与 `:422`/`:567` 同一变量；行 #9/#14 的接线名与 `:416`/`:691` 一致。持久读值来源列逐格给出（`:429—450` 第 8 列）。

## 4 消费者迁移表（F14-04，全文见方案 §4 `:600—610`，此处为对账摘要）

| 调用点（文件:行） | 新入口 | 原断言去向 |
|---|---|---|
| `rescan-queue.test.js:109`、`:116` | `requestDrain()`——改写为「普通源先清」语义（不许只换函数名） | 两条「活动增量存在时不开始重扫」负向断言保留：drain 内 `claimNext` 先执行 queued 增量任务（可控取数阻塞观察），增量未终态期间重扫阶段不开始、entry 保持 queued；「不越权扫」由 `runTasks` 源序（`:422`）承担 |
| `rescan-queue.test.js:136`、`:159`、`:169`、`:187`、`:235` | `requestDrain()`（或真实 POST＋注入 kick） | FIFO／失败不阻塞／failed_retryable 回队重试／同画师合并单次执行断言逐条保留 |
| `failure-stage.test.js:47`、`:68`、`:190` | `requestDrain()` 真实链 | failureStage 经唯一写者落账断言保留 |
| `gates-flow.test.js:48` | `requestDrain()` 真实链 | gate 流转断言保留 |
| 生产 `queue.js:13` | **不迁移**（提交边，非被删执行循环） | 提交语义不变；删除面核验＝`rg "enqueueRescan\(" src tests` 仅剩 repository 定义与该提交调用 |

## 5 五项自证（最高要求 2—5）

1. **功能完整**——五条阻断与两个观察项全部闭合，均有改后行号与红→绿断言（§1）；30 seq／62 义务段口径未动（§1 归属表未改）。
2. **模块化**——新逻辑只经注入与导出：`onCrawlSettled`/`requestDrain` 组合根注入（`:424`/`:578`）、`recoverablePartialRelease` 为 gates 纯函数导出（`:461`）；无 `extends`；新增进程会话态（启动链承诺引用）已登记 §3（`:543`）；未动 src/tests（本轮只改方案文档，`git status` 可证），engine.js 19819 B 的拆分安排保留在 §4（`:567`），新增代码段均为契约描述、无实码落盘、不产生超限文件。
3. **禁止补丁套补丁**——恢复准入由既有列推导（`:461—472`），不写新状态列、不立第二完成标志；drain 单点（`:422`）、晋升单点（`:567`）、发布判定单点（`applySimilarity`）不变；六格唯一契约（`:452—459`）一处表示。
4. **禁止给不存在的东西加判定**——判定表每行都有既有读面（`:462—470`）；无消费者缺省分支删除（`:422`/`:567`）；不新增定时器/轮询/后台线程/第二唤醒源（`:417`/`:422`/`:673` 明写）；恢复边界用门内顺序而非内存 registry（`:417`）。
5. **必须留下良好的修改空间**——停止边界单点登记（T14-01，`:673`）；准入判定单点（§2.4.1-b）；通知接线单点（⑤）；保证收窄后 §7/§8 同步（`:730`—`:741`）；同一事实（六格、快照集合、接线名）各只一处权威定义。

## 6 指纹复算

- 方案整文件（含末行）：**bytes=180598 lines=755 sha256=`2d2251bb1fac763fed75316c32830c4719edcb6957efc3dd6c6b7a9a82c4bcaf`**。
- 方案正文口径（末行及其前导 CRLF 不计入，`:750` 指纹口径）：bytes=180480、lines=753、sha256=`abe5322d5fff6602f124374d50d07f9663ea0e460b124f820af783ba0ee14150`。
- 方案末行自指：`M5_PLAN: PASS-READY bytes=180480 lines=753 sha256=abe5322d5fff6602f124374d50d07f9663ea0e460b124f820af783ba0ee14150`——复算结果与末行逐字节一致 ✓。
- 本轮未改代码、未跑构建/测试/提交。

M5_PLAN_REMEDIATION_R33: DONE bytes=180598 lines=755 sha256=2d2251bb1fac763fed75316c32830c4719edcb6957efc3dd6c6b7a9a82c4bcaf
