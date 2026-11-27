# B05M5 方案整改 r10（靶子＝二审增量 r11 `FAIL/10` S-01…S-10）

- 对象：`artifacts/B05/m5-plan.md`
- 施工前：`313149 B / 950 行 / 6a2b7bfc02470a84fae3fa0fae4e6783ddba4105932924f4b7c48b66e694fc31`
- 施工后末行：`M5_PLAN: PASS-READY bytes=323650 lines=951 sha256=e0e1a6028c3e68fce59ab6a86450dc9bf551847d9fca9417daadff0fc83cdecc`
- 变换脚本：`r10-apply.mjs`（63 处）→`r10-polish.mjs`（9 处）→`r10-polish2.mjs`（11 处）→`r10-polish3.mjs`（2 处）→`r10-polish4.mjs`（3 处）→`r10-polish5.mjs`（5 处）→`r10-polish6.mjs`（2 处）→`r10-polish7.mjs`（1 处），合计 96 处，全部断言唯一命中。
- 断言脚本：`node artifacts/B05/m5/r10-assertions.mjs` → 末行 `B05M5_R10_ASSERTIONS: PASS/10`。
- 原则：先删状态/旁路，再谈反例。所有新增判据只落在既有单一权威函数内；没有新增签名持有者、没有新增第二完成判据、没有新增第二发布器。

## 0 派单行号 → 现行行号

| 项 | 派单病根行 | 现行行（施工后） | 现行权威行 |
|---|---|---|---|
| S-01 | `:285–:286`、`:879` | `:285–:287`、`:883` | `:285–:287`、`:83`／`:87`、`:518`、`:883` |
| S-02 | `:567`、`:568`、`:623`、`:625`、`:735` | `:570`、`:571`、`:626`、`:628`、`:739` | `:571`（(d)＋无禁令单点）、`:621`、`:626`、`:739` |
| S-03 | `:516`、`:686`、`:692`、`:703` | `:519`、`:690`、`:696`、`:707` | `:676–:677`、`:690`①、`:707`、`:758` |
| S-04 | `:451–:452`、`:933`、`:942` | `:451–:455`、`:937`、`:946` | `:451–:455`、`:482`、`:449–:450` |
| S-05 | `:467–:470`、`:683–:684`、`:741`、`:921` | `:469–:472`、`:687–:688`、`:745`、`:925` | `:469–:472`、`:745`、`:898` |
| S-06 | `:683`、`:686` | `:687`、`:690` | `:687`（pendingRefresh）、`:690`④、`:707`、`:891` |
| S-07 | `:571`、`:584–:586`、`:733`、`:736`、`:738` | `:574`、`:584–:587`、`:737`、`:740`、`:742` | `:574`、`:737`、`:584`、`:710` |
| S-08 | `:85`、`:167–:170`、`:278`、`:573` | `:85`、`:168–:171`、`:278–:279`、`:576` | `:576`⑤②、`:278–:279`、`:83`／`:87` |
| S-09 | `:552`、`:568`、`:623`、`:888` | `:554`、`:571`、`:626`、`:892` | `:554`、`:557`、`:571`、`:626` |
| S-10 | `:518`、`:683`、`:685` | `:520`、`:687`、`:689` | `:676–:677`、`:687`、`:689`、`:893` |

## S-01 · live 投影签名与计数口径

- **病根行**：旧 `:285–:286` 要求「记住每轮上一次已发 live 签名且不落库」；`§3` 未登记该签名；旧 `:879` 断言 `live=2/a01=2` 与一簇两页的实算冲突。
- **选择**：取派单 ②（取消签名状态）。不把签名登记进前端会话——签名根本没有第二个真实读者；把「变化前投影」改为**同一调用内由进展输入反推**。
- **权威行**：
  - `m5-plan.md:285–:287`：事件触发唯一口径＝本次调用的进展输入是否改变 live 投影；输入只有三类——①`completedPairs`／本调用 `listPairFacts` 差集，②`publishedPages`，③本次新入成员。`before＝listLiveClusters({roundId, excludePages, excludePairs})`、`after` 不排除；只在同一调用栈内求差，不保存跨调用签名。
  - `m5-plan.md:83`／`:87`：`listLiveClusters({ roundId, excludePages?, excludePairs? })` 是唯一投影函数；排除集只服务「变化前」求值，不写库。
  - `m5-plan.md:518`：`clusterCount` 写死为**簇数**，非成员数；成员数只进入 A01 条目展示。
  - `m5-plan.md:883`：断言改为 `materialized=1 live=1 members=2 groupEvents=1 a01=1`，与一簇两页的实算一致。
- **全部使用点**：`:285–:295`（runPending 触发与零 pending 投影）、`:518`（事件载荷）、`:683`（A01 条目）、`:883`／`:886`／`:887`／`:891`（§6 断言）。
- **可跑断言实得**：`S-01 materialized=1 live=1 members=2 a01=1`；计划内 `上一次已发`、`live 投影签名`、`记住签名` 均 0 命中。
- **五项表态**：
  1. 功能完整：一簇两页可运行值 `1/1/2/1` 与 `:883` 逐字段一致；零 pending 的建轮/扩员仍由输入③发组。
  2. 模块化：触发只在 `SIM/RUN`，读面只在 `SIM/REPO:listLiveClusters`；view 不读 live（`:354–:355` 已移除 `listLiveClusters` 注入）。
  3. 禁止补丁：删掉旧「签名比较」，不是在其上再加一层去重；无第二投影函数。
  4. 禁止虚判：`excludePages`／`excludePairs` 只在真实进展输入存在时传，无输入时为空；没有零读者公开面。
  5. 修改空间：改触发规则只改 `:285–:287` 一处；计数口径只改 `:518` 一处。

## S-02 · (d) 与「已 partial_released 且任务未终态」禁令

- **病根行**：旧 `:567`／`:735` 排除「已 partial_released 且任务未终态」，旧 `:568`／`:623` 又让 (d) 在这种情况下为真 → `authority=true, prose=false`。
- **一次决策**：**允许**。组内已发布行不参与资格（R2 观察行）；已部分发布组在扫描取尽后，只要 (d) 的三事实成立，就可再发布有成功回执的行。理由：F17-02 防的是「部分发布授权未扫描的新候选」，而 (d) 已要求 `scan_exhausted`＋未完成件确定性无法完成，前提不成立时 (d) 自然为假；另设「任务未终态即禁止」只是第二判据。
- **权威行**：
  - `m5-plan.md:571`：`partialReleaseEligible` 内 (d) 的完整定义与「组内已存在 released／partial_released 行不使 (d) 失效」唯一决策句。
  - `m5-plan.md:570`／`:739`：只引用 `:571`，不再各写「不由恢复放行」。
  - `m5-plan.md:621`（R2）／`:626`（R7）／`:739`（恢复入口）：R2 只作观察行；恢复侧与其它组同判 `(a)／(d)`。
- **全部使用点**：`:566–:573`（入口 1–4）、`:620–:628`（R2/R7 推导表）、`:738–:739`（gates 两行）、`:878`（683 F08「恢复资格同一函数」）。
- **可跑断言实得**：`S-02 a=false d=true partialReleased=true taskDone=false authority=true prose=true`；`已 partial_released 但任务未终态`、`不由恢复放行` 均 0 命中。
- **五项表态**：
  1. 功能完整：`authority === prose` 已由同一函数保证；既有 683 F08 仍判 `recovery_d=true`。
  2. 模块化：判据在 `crawl/gates.js` 的 `partialReleaseEligible`；恢复行只引用，不 import 相似域。
  3. 禁止补丁：删除第二禁令，不是给 (d) 加例外分支；全篇只有 `:571` 一处决策。
  4. 禁止虚判：不再有「函数判真、散文判假」的双结果；R2 仍不被当资格输入。
  5. 修改空间：改「已部分发布能否再发布」只改 `:571` 一句。

## S-03 · 启动后新增勾选无基线，首事件被吞

- **病根行**：旧 `:703` 的「start 前基线」覆盖不了 start 后新增选择；旧 `:686`／`:692` 无「选择变更」触发；旧 `:516`／`:686` 首读只写最大值、不消费事件 `roundId`。
- **权威行**：
  - `m5-plan.md:676–:677`：session 合同新增 `subscribeSelectionChanged`；start 订阅一次，新增画师在 session 内建基线；notify 载荷同时写死 `completedSeq`。
  - `m5-plan.md:690`①：无游标且无 `roundId`（mount／重连／选择变更）才取基线；**无游标但携 `roundId`（实时完成事件）按非基线处理**，GET、notify、游标推进照常。
  - `m5-plan.md:696`／`:697`：页面与 `main.js` 只注入/订阅，不在页面侧补基线。
  - `m5-plan.md:707`：§3 会话行登记 selection 订阅句柄与 `pendingRefresh`，写方/释放时机在案。
- **全部使用点**：`:676–:677`、`:683`、`:687`、`:690`、`:696`、`:697`、`:707`、`:758`、`:893`（689 断言）。
- **可跑断言实得**：`S-03 mountBaseline=1 addArtistBaseline=1 notify=1 cursor=5 firstEventNoCursorNotify=1`。
- **五项表态**：
  1. 功能完整：挂载→新增 A→A 的 seq5 完成，notify 实得 1；无游标首事件也实得 notify 1。
  2. 模块化：基线只由 `similarity-session.js` 写；`similarity-model.js` 仍纯函数；页面不持游标。
  3. 禁止补丁：没有在页面加「首事件特判」；判据并入 flush 同一入口。
  4. 禁止虚判：selection 订阅有真实消费者（新增画师建基线）；无新增零读者公开面。
  5. 修改空间：以后改触发源只改 `:690` 一处，页面无需跟着改。

## S-04 · 仲裁缺「更大 seq」分支；id 与 seq 语义相反

- **病根行**：旧 `:451–:452` 只定义相等与更小，`[1,2,3]`（已登记 seq=2）得 `["superseded","apply",null]`；旧 `:933` 写 `dpy_target.computation_id`，与 `:942` 的 `decision_seq` 相反。
- **权威行**：
  - `m5-plan.md:451–:455`：三分支全定义——无行 `apply`；`candidateSeq >= latestDecisionSeq` `apply`（相等＝续办/重试，更大＝更晚的新决定）；`candidateSeq < latestDecisionSeq` `superseded`。`candidateSeq` 只取 `computation.decisionSeq`，`computationId` 是批次句柄。
  - `m5-plan.md:482`：`shouldApplyComputation` 写死 `applyingSeq >= latestSeq`。
  - `m5-plan.md:437–:438`：`decisionSeq`／`computationId` 字段语义唯一权威＝本段（其余出现均为引用）。
  - `m5-plan.md:449–:450`：`computation_id` 不作决定先后，`DpyTarget/Computation` 行持久 `decision_seq`。
  - `m5-plan.md:937`：§8 改为 `dpy_target.decision_seq`。
- **全部使用点**：`:437–:438`（startComputation）、`:456–:460`（settleTarget）、`:508–:512`（并发协议）、`:902`（759 断言）、`:937`（§8）。
- **可跑断言实得**：`S-04 latest=2 candidates=[1,2,3] decisions=["superseded","apply","apply"]`；`dpy_target.computation_id` 0 命中。
- **五项表态**：
  1. 功能完整：三分支无 `null`；C2（seq=3）可 `apply`，迟到 C3（seq=2）仍 `superseded`。
  2. 模块化：仲裁只在 `DPY/REPO:arbitrate`；`startComputation`／`settleTarget`／`resume` 全经它。
  3. 禁止补丁：没有在调用点加「等于/大于」旁路；三分支是同一函数。
  4. 禁止虚判：`computationId` 不再参与任何先后比较；字段语义单点。
  5. 修改空间：字段语义只改 `:449–:450`／`:455` 一处，§8 引用。

## S-05 · 自动刷新也提交并 kick 历史补扫

- **病根行**：旧 `:467–:470`／`:741` 只看 `submitCacheRescan` 是否注入，不看触发意图；手动/完成/普通后台三种都提交。
- **权威行**：
  - `m5-plan.md:469–:472`：refresh body 显式 `{ viewId, intent: 'manual' | 'auto' }`（缺省 `'auto'`）；只有 `intent==='manual'` 且注入才 `submitCacheRescan`＋kick；`auto` 零提交零 kick。意图是入口参数，不由注入推断。
  - `m5-plan.md:745`：§4 路由职责只引用同一意图判据。
  - `m5-plan.md:687`／`:688`：完成刷新与普通更新刷新都传 `intent:'auto'`。
- **全部使用点**：`:469–:472`、`:687–:688`、`:745`、`:898`（755 意图断言）。
- **可跑断言实得**：`S-05 manual=1/1 complete=0/0 ordinary=0/0`。
- **五项表态**：
  1. 功能完整：手动刷新仍走 `submitCacheRescan→queue.submit→requestDrain→executeRescanEntry`；自动刷新只做视图刷新。
  2. 模块化：业务副作用归 refresh 入口的显式 `intent`；HTTP/UI 不复制补扫逻辑。
  3. 禁止补丁：没有给自动路径加「跳过」旁路；同一入口同一分支。
  4. 禁止虚判：不再对「未手动」的调用做补扫判定；`auto` 分支是真实需求（保位刷新）。
  5. 修改空间：改触发策略只改 `:469–:472` 一处。

## S-06 · 刷新失败后无重放

- **病根行**：旧 `:683` 明订刷新失败不回滚完成记录，旧 `:686` 不再取同一序，游标已推进、提示已发，本轮全流更新丢失。
- **权威行**：
  - `m5-plan.md:687`：`applied` 返回 `{ok}`；`ok=false`（刷新失败/未提交）⇒ 记 `pendingRefresh[artistId]={roundId}`；下一次 flush 先重放一次刷新，成功后清除；游标与 notify 不重放。
  - `m5-plan.md:690`④：任何后续 flush（mount／重连／事件／选择变更）在处理游标前先重放。
  - `m5-plan.md:707`／`:758`：§3 登记 `pendingRefresh` 的持有者、写方与释放；§4 职责同步。
- **全部使用点**：`:687`、`:690`、`:707`、`:758`、`:891`（688 断言）。
- **可跑断言实得**：`S-06 cursor=5 refreshOK=false pendingRefresh=1 replayed=true notify=1`。
- **五项表态**：
  1. 功能完整：完成事实与 notify 不丢；挂载页失败后下一次 flush 仍有全流刷新/回顶。
  2. 模块化：重放状态只在 session（§3 登记）；页面不持标记。
  3. 禁止补丁：不是「刷新失败再发一次 notify」；只重放视图动作，不重放完成事实。
  4. 禁止虚判：pendingRefresh 有真实消费者（下一次 flush）；释放条件明确。
  5. 修改空间：重放时机只改 `:690`④ 一处。

## S-07 · 恢复后 E/T 双 queued 死锁

- **病根行**：旧 `:571` 用 `countActiveIncrementalTasks()==0` 作为重扫阶段门，被重扫持有的 queued T 仍算 active；旧 `:733` 的 `isClaimable` 已排除该 T → 普通认领和重扫都进不去。
- **权威行**：
  - `m5-plan.md:574`：重扫阶段门改为 `countClaimableIncrementalTasks()==0`；与 `claimNext` 同一 `isClaimable` 谓词，被重扫持有的 queued T 不计入。
  - `m5-plan.md:737`：`scheduler` 新增只读 `countClaimableIncrementalTasks()`，按同一 `isClaimable` 过滤，不新增查询表。
  - `m5-plan.md:574`：退避定时器触发覆盖 `failed_retryable`、可认领 queued 普通任务、**queued 重扫项**；终止条件同步。
  - `m5-plan.md:584`：生命周期表空终态改读 `countClaimableIncrementalTasks`。
- **全部使用点**：`:574`、`:584`、`:710`（§3 drain 行）、`:737`、`:878`（683 walkthrough）、`:889`（686 断言）。
- **可跑断言实得**：`S-07 queuedE=1 queuedT=1 claimableIncremental=0 rescanStarts=1 claimable=1 timer=0`。
- **五项表态**：
  1. 功能完整：恢复后的 E 可被 `claimNextRescan` 认领，`ensureTask` 复用 T，二者不再互堵。
  2. 模块化：门与认领共用 `scheduler.isClaimable`，没有第二判据；drain 只读计数。
  3. 禁止补丁：没有给 T 加「恢复特批」；换掉的是错误的 active 口径。
  4. 禁止虚判：`countClaimableIncrementalTasks` 有真实消费者（drain 门）；不新增零读者面。
  5. 修改空间：改认领口径只改 `:737` 一处，drain 门引用。

## S-08 · 发布只唤醒本轮，旧未定轮收不到 group

- **病根行**：旧 `:85` 要求 N 已发布；旧 `:167–:170` 的 pair-completed 早于发布；旧 `:573`／`:278` 的发布回调只重判绑定发布轮。
- **权威行**：
  - `m5-plan.md:576`⑤②：发布通知携带 `publishedPages`，组合根以 `runPending({artistId, publishedPages})`（缺省 `crawlRoundId` ⇒ 该画师全部 running 轮）唤醒；每个未定轮用 `excludePages` 取发布前投影，再取现值。
  - `m5-plan.md:278–:279`：`runPending` 的 `crawlRoundId` 缺省＝全部 running 轮；显式 `null` 才是 null 身份轮。
  - `m5-plan.md:83`／`:87`：`listLiveClusters` 支持 `excludePages` 求发布前投影。
- **全部使用点**：`:278–:279`、`:330`（⑤ 通知签名）、`:566–:568`（入口 1–3）、`:576`、`:886`（684 断言）、`:887`（group 触发）。
- **可跑断言实得**：`S-08 wakeBefore=[] wakeAfter=[1,2] r1Rechecked=true`。
- **五项表态**：
  1. 功能完整：旧未定轮 S1 在 N 发布时被唤醒并重判，live 从 `{O}` 变 `{O,N}` 并发组。
  2. 模块化：engine 只发 `publishedPages` 事实；runner 自行判各轮投影；相似域不引用 view。
  3. 禁止补丁：没有「稍后重试」旁路；发布时实时通知。
  4. 禁止虚判：`excludePages` 只为发布唤醒求差值，不常驻；无第二投影函数。
  5. 修改空间：改唤醒范围只改 `:576`⑤②，runner 语义在 `:278–:279` 单点。

## S-09 · 末记录「失败对＋未执行对」永不到达 (d)

- **病根行**：旧 `:552` 失败立即停后续对 → 未尝试对不存在；旧 `:568`／`:623` 又要求该记录全部必要对终态 → `terms=[failed,unattempted]` 时 `d=false`。
- **权威行**：
  - `m5-plan.md:554`：多页作品终态边界——确定性失败先落该对终态、继续评估其余必要页对并各自落终态，全部处理完再重抛首个确定性错误；可重试/未分类错误仍立即停止。
  - `m5-plan.md:557`：`runNecessaryPairs` 是此循环的唯一实现（私有，不导出）；`warmAdmitted` 与 `similarity` 共用。
  - `m5-plan.md:571`：`unfinishedWorkSettledOf(work)` 是 (c)② 与 (d) 共用的唯一逐件判据；**其余未尝试的必要对不再要求先执行**。
  - `m5-plan.md:626`（R7）／`:892`（688-04 多页变体）：同步到同一判据。
- **命名说明**：派单写「统一到 `recoveryOf` 一处」。`WF/REPO:recoveryOf`（`:395`）是**补扫/漏抓资格**，与 (d) 的「恢复发布资格」不是同一事实；把 (d) 塞进同名函数会制造同名第二含义（违反第 5 项）。因此把两件事统一到**恢复判定**的同一具名判据 `unfinishedWorkSettledOf`（gates 私有，(c)② 与 (d) 共用），而不是塞进 `recoveryOf`。这是唯一一处对派单措辞的偏移，理由是避免同名双义；行为按派单验收项执行。
- **全部使用点**：`:554`、`:557`、`:571`、`:626`、`:630`（scan_exhausted）、`:892`。
- **可跑断言实得**：`S-09 terms=["failed","unattempted"] d=true`。
- **五项表态**：
  1. 功能完整：末件确定性失败后其余对仍各自落终态；`terms=[failed,unattempted]` 下 (d)=true，S 可发布。
  2. 模块化：循环在 admission 私有函数；逐件判据在 gates；两边都只有一个实现。
  3. 禁止补丁：不是给 (d) 加「忽略未尝试」特判；是把未尝试的成因（fail-fast）从根上消除。
  4. 禁止虚判：未尝试对只在「已有确定性失败」前提下不阻断；`pending`／可重试仍阻断。
  5. 修改空间：改失败策略只改 `:557`；改 (d) 逐件判据只改 `:571`。

## S-10 · 通知载荷缺 completedSeq，B08 无法幂等

- **病根行**：旧 `:683`／`:685` 只定义 `{artistId, roundId, reordered}`，旧 `:685` 又要求按 `completedSeq` 幂等；旧 `:518` 只让 B08 读 `kind/roundId/reordered`。
- **权威行**：
  - `m5-plan.md:676–:677`：session → B08 的 notify 唯一合同 `{artistId, roundId, reordered, completedSeq}`；`completedSeq` 来自完成 GET 的核对返回。
  - `m5-plan.md:687`：完成动作实际调 `notify({artistId,roundId,reordered,completedSeq})`。
  - `m5-plan.md:689`：B08 只按该事实渲染/替换条目，以 `completedSeq` 为唯一键；不订阅 SSE、不自行推导去重。
  - `m5-plan.md:520`：SSE 完成载荷保持 `{kind, artistId, roundId, reordered}`；B08 不读 SSE，其输入是 session.notify。
- **全部使用点**：`:520`、`:676–:677`、`:687`、`:689`、`:893`（689 断言）、`:905`（1041 断言）。
- **可跑断言实得**：`S-10 hasCompletedSeq=true keys=["artistId","roundId","reordered","completedSeq"]`。
- **五项表态**：
  1. 功能完整：B08 可按 `(artistId, completedSeq)` 幂等；session 保证同一键至多 notify 一次。
  2. 模块化：SSE 事实与 session.notify 事实分开；B08 不订阅 SSE、不造第二完成判定。
  3. 禁止补丁：没有让 B08 用 `roundId` 猜序号；载荷字段直接补齐。
  4. 禁止虚判：`completedSeq` 有真实消费者（B08 条目键）；不是为以后预留。
  5. 修改空间：载荷只改 `:676–:677`／`:687`／`:689` 三处同源表述。

## 1 交叉核对（副带修正，不新增范围）

- `view` 不再接收 `listLiveClusters`：`m5-plan.md:354–:355` 只注入 `{ getLatestCompletedRound, listClusters }`；live 的唯一读者是 GET running 的 `clusters` 字段（`:517`）与 A01（`:683`）。
- `createWaterfallDomain` 不再接收 `markers`：`m5-plan.md:748` 与 `:936` 均改为「markers 经 foundation 的 orderProjection 持有」，与 `:357` 的签名一致。
- `:933`（现行 `:937`）的 DPY 字段由 `computation_id` 改为 `decision_seq`，与 `:946` 的自检第 4 问一致。

## 2 实跑记录

```text
$ node artifacts/B05/m5/r10-assertions.mjs
S-01 materialized=1 live=1 members=2 a01=1
S-02 a=false d=true partialReleased=true taskDone=false authority=true prose=true
S-03 mountBaseline=1 addArtistBaseline=1 notify=1 cursor=5 firstEventNoCursorNotify=1
S-04 latest=2 candidates=[1,2,3] decisions=["superseded","apply","apply"]
S-05 manual=1/1 complete=0/0 ordinary=0/0
S-06 cursor=5 refreshOK=false pendingRefresh=1 replayed=true notify=1
S-07 queuedE=1 queuedT=1 claimableIncremental=0 rescanStarts=1 claimable=1 timer=0
S-08 wakeBefore=[] wakeAfter=[1,2] r1Rechecked=true
S-09 terms=["failed","unattempted"] d=true
S-10 hasCompletedSeq=true keys=["artistId","roundId","reordered","completedSeq"]
B05M5_R10_ASSERTIONS: PASS/10
```

指纹自检：

```text
$ node -e "const fs=require('fs'),c=require('crypto');const s=fs.readFileSync('artifacts/B05/m5-plan.md','utf8');const i=s.lastIndexOf('M5_PLAN:');const b=s.slice(0,i-2);console.log(Buffer.byteLength(b),(b.match(/\r\n/g)||[]).length,c.createHash('sha256').update(b).digest('hex'))"
323650 951 e0e1a6028c3e68fce59ab6a86450dc9bf551847d9fca9417daadff0fc83cdecc
```

## 3 派单原命令复演（`node -e`／`node -p`）

```text
S01 {"materialized":1,"live":1,"members":2,"a01":1}
S02 {"a":false,"d":true,"partialReleased":true,"taskDone":false,"authority":true,"prose":true}
S03 {"flushedRounds":1,"cursor":5,"notify":1}
S04 ["superseded","apply","apply"]
S05 [["manual",1],["complete",0],["ordinary",0]]
S06 {"cursor":5,"refreshOK":false,"pendingRefresh":true,"replayed":true,"notify":1}
S07 {"queuedE":1,"queuedT":1,"claimableIncremental":0,"rescanStarts":1,"claimable":1,"timer":0}
S08 {"wakeBefore":[],"wakeAfter":[1,2],"r1Rechecked":true}
S09 {"terms":["failed","unattempted"],"d":true}
S10 {"hasCompletedSeq":true,"keys":["artistId","roundId","reordered","completedSeq"]}
```

B05M5_REMEDIATION: DONE
