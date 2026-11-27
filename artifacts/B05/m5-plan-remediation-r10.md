# B05 M5 方案整改 r10（二审增量 r9 FAIL/1 → F2 闭合）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审 r9 候选 **94803 B／624 行／SHA-256 `e38eb28bd1e0e430a02414afdbef7c70754ce4ce0afadf959d200c76415f74a0`**。
- 按「身份取法 → 冻结/恢复 → 完成与扩员 → 验收断言 → 前端消费」顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **97626 B／632 行／SHA-256 `96c0bce2d1d8326d4007ef6047dd8fc78718024ca02cc454e9ec237807f0f399`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=97512 lines=631 sha256=3ed78e42…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F2（阻断闭合）：身份取法改「最新登记任务行所属轮」——轮创建序≠任务登记序

- **身份取法（改了什么）**：`relatedRoundOf(artistId)` 改为该画师**最新登记任务行**（`crawl_task` 按任务行主键 id 最大＝任务登记序）所属抓取轮；查询改名 `latestTaskRoundForArtist`（M5 追加的画师维度只读导出）。排序键依据：任务行 id 单调即登记序（010 既有事实）；**轮次 id 只表示轮创建顺序，不表示该轮中后续任务的新登记顺序**（`rounds.findResumableIncrementalRound` 跨启动复用未关闭增量轮 → 新任务 round_id 可小于历史轮号）。B04 生命周期依据：画师新活动必经任务登记（startup.register→ensureTask；重扫队列同画师在队即合并不并发开新任务；routeDiscovery 并入活动轮或独立新轮后仍由任务承载）——故最新登记任务所属轮＝当前登记活动范围，既表达「已关闭独立 C2 的身份」（其任务是最新登记任务），也表达「C1 被真实启动复用并新登记 A 任务后的范围」（T_new 是最新登记任务）。作品行只随任务处理产生，candidate/gate_pending 与 released/partial_released 阶段由所属任务行承载同一身份（不设「有作品行而无任务行」的不可达分支）。null＝该画师无任何 crawl_task 登记行。未改 `rounds.js`／`startup.js`／`scheduler.js` 既有生命周期，不把「每次新任务必有更大 round_id」当不变量，无第二状态机/映射缓存。
- **落在哪**：`m5-plan.md:148-160`（relatedRoundOf 定义＋排序键依据＋生命周期依据＋null）、`:89-93`（组合根装配）、`:161-164`（roundSettledOf null 语义：无任务登记行）、`:467`（§4 crawl/repository 职责行）、`:507`（§5 供货行）、`:519`（§5 内部顺序）、`:605`（§7「相关整轮身份取法」，备选列补 r9 反例）。

- **冻结/恢复（改了什么）**：startForSelection 幂等键措辞补「启动复用早轮时即早轮身份」；resume 补「不重新推导身份——任务阶段重启后仍按建轮冻结轮等待其任务终态，与 B04 scheduler.recover 续任务同态」。冻结引用仍在 017，协议本身未变。
- **落在哪**：`m5-plan.md:173-182`（startForSelection／resume）。

- **完成与扩员（改了什么）**：runPending 的 null 扩展说明改「无任何任务登记行；其后被新抓取轮登记任务时按幂等键归新 GET 的新轮」；补扩员范围口径——扩员只从冻结轮取（releasedPagesOfRound 按冻结 round_id＋artistId），早轮复用时其间其它轮已发布作品在建轮时已经 cardsOf 冻结入成员、不因身份指向早轮而丢失，早轮内新任务随后发布的页由扩员增量入成员。
- **落在哪**：`m5-plan.md:210-214`（null 说明＋扩员范围）。

- **验收断言（改了什么）**：§6 684 整行同步——既有具名断言全部保留并改任务行口径（candidate 零发布、C2 关闭后 GET 得 S2→C2 且 completed 仍按 roundId 可消费、C2 尚未发布负向、C1/C2 均结束、交错恢复、零结果到终态、任务阶段重启、GM-326 无关旧轮隔离、共享轮画师隔离、partial_released、等待扩员）；**新增具名断言 `::'684 启动复用早轮不误绑晚轮'`**（r9 反例，真实域链按序制造，身份不用替身、不预填相似完成事实、不为测试强制新建更大号轮）：C1(A 零结果 done＋B failed_retryable、C1 因 B 未定不关闭) → A 的 C2 full-rescan 零结果 done/closed → 真实 `startup.register`（`findResumableIncrementalRound` 返回 C1、scheduler 真实创建 T_new(A, round_id=C1, queued)）→ GET 身份＝C1 → `roundSettledOf(C1,A)`＝false → 不 complete／不报完成／不回顶；覆盖 T_new queued／取数 running／取数首抛 failed_retryable／真实零结果到终态（终态后唯一完成）／任务阶段重启五变体；T_new 仍未定时再次 GET 幂等复用（不新建绑定 C2 的完成轮）。「无登记行按页对终态完成」改为「无任务登记行」口径（不被 null 卡死）；身份排序键断言改任务行 id 登记序（含 T_new round_id 可小于历史轮号）。
- **落在哪**：`m5-plan.md:573`（§6 684 行）。

- **前端消费（改了什么）**：§2.6 核对段补职责分界——completed 只由 runner 真实完成判据（该画师该所属轮真正 settle＋页对终态）产生，前端不重推所属轮身份、不纠正上游范围，错发完成在 §6 684 的身份断言层阻断；消费协议（roundId 核对、去重、动作）不变。
- **落在哪**：`m5-plan.md:427`。

### MAX 错例在改后如何走（输入→查询→身份=C1→不完成）

1. **输入**（真实域链按序制造）：C1（id=10，incremental）先含 A、B——A 旧任务取数零结果 done、B 取数抛错 failed_retryable（C1 因 B 未定不关闭；failed_retryable 不算 active 但算未定，两口径各自真实用途）；A 经既有重扫队列完成 C2（id=11，full-rescan，取数零结果、任务 done，C2 无未定任务/残留而 closed；A 两轮 crawl_work 均零行）；再执行真实 `startup.register`——`ensureStartupRound`→`findResumableIncrementalRound` 查 kind=incremental 且未关闭 → 返回 **C1**（不返回已关闭 C2、不新建更大号轮），scheduler 只排除 A 的 queued/running/yielding 活动任务（A 旧任务均 done）→ 真实创建 **T_new(A, round_id=10, queued)**。
2. **查询**：GET → `latestTaskRoundForArtist(A)` 按 artist_id 取 A 的任务行、按任务行主键 id 取最新——A 的任务行 id 序＝t1(C1)＜t2(C2)＜**t3=T_new(C1)**，最新＝T_new → **身份＝C1**（不再被 MAX(round_id)={10,11,10}→11 选中已结束晚轮；轮 id 只表创建序）。
3. **身份**：现有 running 相似轮无绑 C1 → 新建 S，冻结 `relatedRoundId=C1`、`cardsOf=[]` 冻结空成员；若此前已有 S(A/C1) running（同画师同身份）→ 幂等复用、不新建。
4. **不完成**：`roundSettledOf(C1,A)`＝false——`roundHasUnsettledTasksForArtist(10,A)` 命中 T_new（queued/running/failed_retryable 三态均未定），与作品零行无关；B 的 failed_retryable 属 B 自身范围不进入 A 的判定 → 页对空集与 settle 未满不同时成立 → 不发 complete、不回顶、不报完成、不供给「相似度检索完成」（断言 `m5-plan.md:573`「684 启动复用早轮不误绑晚轮」）。任务阶段重启：T_new 经 B04 scheduler.recover 恢复仍在，S 按 017 冻结 C1 恢复，同判据等待；T_new 仍未定时再次 GET 幂等复用（不新建绑定 C2 的完成轮）；T_new 真正终态（含真实零结果）后 C1/A 范围 settle → 空成员唯一完成。

### C2 已关闭时如何仍能按身份消费

身份源是**任务行**（持久事实），不看轮状态：C2 的任务只要仍是 A 最新登记任务（其后无新任务登记），`latestTaskRoundForArtist(A)`＝C2——轮已关闭不使身份消失（r6 反例闭合保持）；C2 settle 后 `roundSettledOf(C2,A)`＝true → S2 在自身身份完成，completed 相似轮按 roundId 持久可消费（§2.6 定轮 GET、§6 684 ①③；`:158`、`:573`）。启动复用早轮后（T_new 登记），身份随最新登记活动切到 C1——此时 C2 的已完成范围已由此前 GET 的相似轮按其身份消费完毕，其已发布作品在建轮时经 cardsOf 冻结入成员、不被丢失（`:210-214`）；两条路径由「最新登记任务行」同一事实区分，无轮身份映射、无第二权威。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **身份取法（最新登记任务行）**：②身份只经 `crawl/repository` 画师维度只读查询注入，runner 不触 crawl 内部表；③身份即既有任务行 `round_id`＋主键 id 登记序事实，沿用 B04 生命周期不动 `rounds/startup/scheduler`，无第二状态机、无映射缓存、无「大 round_id 必新」假设；④`latestTaskRoundForArtist` 有具名消费方（建轮幂等键＋完成/恢复同一协议），null 对应真实「无任务登记行」输入；⑤身份定义一处、三态与早轮复用同一规则覆盖，不牵动簇/配对/前端契约。
- **冻结/恢复**：②③④恢复仍只读 017 冻结身份、不重新推导，与 B04 recover 同态，无新状态；⑤措辞补齐一行，无第二份成员来源表示。
- **完成与扩员**：②③④扩员仍只从冻结轮＋artistId 取（既有 releasedPagesOfRound 契约），早轮复用的作品经 cardsOf 冻结承载、无旁路补簇；⑤null 说明与扩员范围各一处写明，不新增判定面。
- **验收断言**：②③④新增具名断言从真实 startup/scheduler/engine→GET→runner 链进入，不用身份替身、不预填相似完成事实、不为测试强制新建更大号轮；⑤五变体落既有 §6 684 结构，复用 687 恢复链与既有负向断言，无新夹具层。
- **前端消费**：②③④仅补职责分界一句，前端协议（roundId 核对/去重/动作）不变、无新接口；⑤完成事实单一来源（runner 判据）表述与 §6 断言同源，无第二份表示。

REMEDIATION_R10: DONE bytes=97626 lines=632 sha256=96c0bce2d1d8326d4007ef6047dd8fc78718024ca02cc454e9ec237807f0f399
