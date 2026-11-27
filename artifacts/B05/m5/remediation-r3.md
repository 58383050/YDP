BEFORE_SHA=1773797a6ad86346a1fd22e8ddeec47fb19bc88b8642432bcf524f707083479d

# B05 M5 方案整改 r3（二审全量 r4 FAIL/16 闭环）

- 被改文件（唯一）：`artifacts/B05/m5-plan.md`
- 判定来源：`artifacts/B05/review-m5/B05M5-part01-second-r4.md`（`B05M5_PLAN_REVIEW: FAIL/16`，§2 判 `partial` 的 30 行、§3 判 `未排除` 的 30 槽、§4 的 S-01…S-04）
- 一审依据：`artifacts/B05/review-m5/B05M5-part01-first-r4.md`（`PASS`，结构机检 `PASS REPORT`）
- 上轮整改：`artifacts/B05/m5/remediation-r2.md`（`DONE`；仅作交付状态记录，不作本批判据来源）
- 本轮只改 `m5-plan.md` 并新增本报告；未改清单、未改任何 `review-m5/*` 报告、未改 `ledger/`、未改 `src/`、未跑构建/测试/提交。
- 全部缺项写回既有小节（§2.1／§2.2／§2.3／§2.4／§2.4.1-b／§2.6／§3／§4／§5／§5.1／§5.2／§6／§7／§8），未新增「补充说明／附录／勘误」章节。
- 方案内既有 `F-xx` 字样是历史上轮标签；本报告的 `F-01`—`F-16` 只指二审 r4 的 16 条阻断，按本报告编号阅读。

## 1 逐条整改（F-01—F-16）

### F-01（681-01｜GM-085 既有算法行为无保持依据）

- **二审原话（行号）**：`取现算法判 match 而新权重和匹配分判 no_match 的同画师输入，人工标注小样例验收无法约束这个差异。`（`B05M5-part01-second-r4.md:53`；§3 `X-681-01` 在 `:122`）
- **改前原文摘录**：`本方案不承诺与任何旧工程算法在参数、权重或输入输出上等价……可判定替代判据＝固定人工标注样例集 tests/unit/similarity/comparator.fixtures.json（match 标注≥3 对……）上 comparePair 输出与标注全一致`——没有输入域、没有标注产生/冻结方式，也没有对「旧算法 match／新分 no_match」差异的显式边界。
- **改后原文摘录**：`**等价边界（F-01；取 b：明确不承诺等价）**……可判定替代判据＝固定人工标注样例集……**输入域**＝同画师、两侧 coverState='ready'、解码成功、页身份互异；每条含 {left,right,label,reason,provenance,frozenAt}，label 由人工按 GM-085 的组成口径预先裁定，**不得由 comparator 输出回填**……**冻结方式**＝fixtures 顶部 canonicalSha256……失配即 fail，改动必须换新哈希并走同轮审核、不自动更新；**覆盖约束**……另含 |score−MATCH_SCORE|≤0.05 的边界对≥2；……域外「旧算法判 match／新公式判 no_match」不在等价承诺内（无旧规格可核）`。
- **落在方案哪一行**：`m5-plan.md:137–146`（§2.1 等价边界）；`m5-plan.md:732`（§4 fixtures 职责）；`m5-plan.md:820`（§5.2 缺口转接）；`m5-plan.md:838`（§6 681 断言）。
- **验收断言**：`tests/unit/similarity/comparator.test.js::'681 标注一致'`——固定样例集按输入域逐条与 label 全一致；测试先复算 `canonicalSha256`，失配 fail；边界对覆盖 `|score−MATCH_SCORE|≤0.05`；不设「与旧算法等价」断言。

### F-02（683-01｜首屏 GET 只建相似轮，不启动已准入未发布页）

- **二审原话（行号）**：`B06 供货就位后，取有已准入未发布页 U 的大画师且 worker 尚未处理 U。单独首次 GET 只触发以已发布页为输入的 runner，U 无封面获取或比较调用。`（`B05M5-part01-second-r4.md:55`；§4 `X-683-01` 在 `:125`）
- **改前原文摘录**：`建轮即求值（F-02）：startForSelection 返回前对每个画师触发一次 runPending({ artistId, crawlRoundId: 该轮冻结的相关轮身份 })`——只启动已发布页 runner，没有 `warmAdmitted`、没有 U 的封面触发，也没有「U 从准入到封面就绪到进入比较」的单一链。
- **改后原文摘录**：`建轮即预热（F-02 单一触发链）：startForSelection 返回前对每个画师按序触发 ① warmAdmitted(artistId)……已准入未发布页 U 经 @B06 coverOf(U) 取封面，封面 ready 事件经唯一 subscribeCoverSettled → kickCoverSettled → 再入 warmAdmitted，逐对 executor.ensure；② runPending({ artistId, crawlRoundId: 该轮冻结的相关轮身份 })`；`warmAdmitted` 的完成判定＝`U 的全部必要对 state∈{completed,failed}`。`coverOf`／`subscribeCoverSettled` 均标 **[待依赖 @B06]**（§2.4、§5.1）。
- **落在方案哪一行**：`m5-plan.md:252–258`（§2.1 startForSelection 链）；`m5-plan.md:495–500`（§2.4 SIM/ADMIT warmAdmitted）；`m5-plan.md:527–528`（§2.4 构造/事件入口）；`m5-plan.md:842`（§6 683-预热）。
- **验收断言**：`tests/integration/similarity/admission.test.js::'683 已准入未发布页进入比较'`——worker 停在 U 之前、首次 GET、不滚动：`coverOf(U)` 被调用；B06 替身发 cover-settled 后 `executor.ensure` 收到 U 的必要对；U 全部必要对终态；无额外 GET；`subscribeCoverSettled` 订阅恰 1 个消费者；不构造第二执行器（B06 具名替身，不冒充生产）。

### F-03（683-01／1068-01｜无任务画师空必要集合定向首跑直接返回）

- **二审原话（行号）**：`无任务画师可建 running 条目，但定向首跑遇 null 直接返回。L749 写了应完成的断言，L230 阻断该生产入口。`（`B05M5-part01-second-r4.md:58`；§4 `X-1068-01` 在 `:157`）
- **改前原文摘录**：`过滤谓词 similarity_round.artist_id==artistId 且 similarity_round.related_round_id==crawlRoundId 且 status='running'；crawlRoundId=null 或找不到该 related 轮下 running 相似轮→直接返回、不建轮/不写`。
- **改后原文摘录**：`crawlRoundId==null 时取 related_round_id IS NULL、非 null 时取 related_round_id==crawlRoundId——**null 是「无任务登记行」的合法身份，不得早退**；只有该 (artistId, 该身份) 确无 running 相似轮才返回……空必要集合仍走同一完成路径（settle=true 且无待做页对 → 完成物化 → complete）`。
- **落在方案哪一行**：`m5-plan.md:263–265`（§2.1 runPending）；`m5-plan.md:844`（§6 683-空轮）。
- **验收断言**：`tests/integration/similarity/round.test.js::'683 空必要集合完成'`——无任务画师建 `related_round_id IS NULL` 的 running 轮；`runPending({crawlRoundId:null})` 命中该轮、不早退；空 `planPairs` → 完成物化 → 恰一次 `completeRound`/完成事件；再调命中 completed 去重；确无 null 身份 running 轮时零副作用。既有 `'684 无任务登记行按页对终态完成'` 保留。

### F-04（686-01／686-02／687-01｜已发布必要补算对无自动再入）

- **二审原话（行号）**：`已 settle 轮的封面先 pending 后 ready，前台请求先完成且后续没有用户动作或新抓取终态，后台仍不会补算。`（`B05M5-part01-second-r4.md:61–62`；`687-01` 在 `:63`：`重启 resume 首次取得 pending，此后只有封面变 ready，不重开画师页就没有第二次求值入口。`）
- **改前原文摘录**：`全复用零 pending 轮没有逐对触发，由完成构簇步骤兜底（下）`；`重新求值入口＝建轮即求值、具名通知与 resume`——没有封面 pending→ready 的事件源，也没有唯一消费点。
- **改后原文摘录**：`**封面就绪再入（F-04，唯一入口）**：@B06 提供方导出 subscribeCoverSettled(cb) -> unsubscribe……组合根在 wiring/similarity 只订阅一次，cb 只调本层唯一处理器 kickCoverSettled({artistId})：先 admission.warmAdmitted(artistId) 再 runner.runPending({artistId})……幂等键＝(artistId,workId,pageKey,coverState)，由 executor 的 completed 命中与 completeRound 去重承担；终止＝该画师无 running 轮且 admittedPagesOf 无未终态页对；同一执行器、background 档、每对 setImmediate 让出（§2.5），不新增定时器/轮询/第二队列`。
- **落在方案哪一行**：`m5-plan.md:528`（§2.4 F-04 唯一入口）；`m5-plan.md:672`（§3 订阅句柄）；`m5-plan.md:843`（§6 686-再入）。
- **验收断言**：`tests/integration/similarity/round.test.js::'686 封面就绪再入'`——已 settle 轮的已发布必要对首读 `pending` 时不落事实、不完成；无用户动作、B06 替身发 `cover-settled('ready')` 后同一 executor 重算并落 completed → `completeRound`；同事件重复发零重算、不重复 complete；订阅 cb 恰 1 个；不新增定时器/轮询/第二执行器。

### F-05（689-01／689-02／1041-02／1041-03／1041-05／1068-02｜断线跨 R1，R2 为 latest 后取不回 R1）

- **二审原话（行号）**：`R1 的开始与完成均落在断线窗口，R2 随后创建。重连只读到 latest R2，客户端从未知道 R1 的定轮查询键，A01 丢失 R1 的完成状态。`（`B05M5-part01-second-r4.md:69`；`689-02` 在 `:70`）
- **改前原文摘录**：`不带 roundId 时返回 getLatestRound 现状`；`错过事件：不补发通知；下一次 GET/refresh 直接按服务端顺序出料`——客户端只持有 `(artistId, roundId)` 的瞬时事件键，断线期间完成的 R1 无任何可恢复键。
- **改后原文摘录**：`listCompletedRoundsAfter(artistId,{afterCompletedSeq,limit}) -> {rounds,nextCompletedSeq}`（§2.1）；`GET /api/waterfall/similarity/rounds?artistId&afterCompletedSeq&limit` 返回按 `completedSeq` 升序的未读完成轮，缺省 `afterCompletedSeq` 只返回基线（不回放历史）（§2.3）；前端 `readSimilarityCursor/writeSimilarityCursor`（localStorage 注入）按 `completedSeq` 单调推进，重连补取全部未读轮，逐轮走同一范围判据＋GET 核对＋去重＋动作（§2.6）；游标只是高水位，不是轮状态/第二完成权威。
- **落在方案哪一行**：`m5-plan.md:67–70`（§2.1 读面）；`m5-plan.md:484–486`（§2.3 端点）；`m5-plan.md:625–627`（§2.6 API）；`m5-plan.md:654–656`（§2.6 补取流程）；`m5-plan.md:675`（§3 游标）；`m5-plan.md:855`（§6 689）。
- **验收断言**：`tests/integration/similarity/round.test.js::'689 跨断线取回R1'`——R1 在断线窗口完成、R2 随后 latest、客户端从未持 R1 键：重连用断线前 `completedSeq` 调 `fetchCompletedRoundsSince` 取回 R1（`reordered` 真假两变体）→ 选合并/仅完成文案并消费一次、游标推进；同游标再取为空；首次无游标只取基线不回放。`'689 相邻轮完成仍可消费'` 保留。

### F-06（684-01｜A01 运行中组数恒为 0）

- **二审原话（行号）**：`A 的状态条目已开始显示 0 组，admission 完成匹配和落账，runner 全复用、零 pending。完成物化才得到该簇，运行中的 A01 收不到发现一组的进度信号。`（`B05M5-part01-second-r4.md:57`）
- **改前原文摘录**：`全复用零 pending 轮没有逐对触发，由完成构簇步骤兜底（下）`；admission 只 `逐对 executor.ensure`，没有 completed 落账后的投影信号。
- **改后原文摘录**：`**零 pending 也先投影（F-06）**：每次 runPending 在页对事实重读后无条件执行同一「buildClusters→整体替换本轮 similarity_cluster→簇集合变化即发 similarity-group」……clusterCount 由同一 buildClusters 现集合重算，完成时仍调用同一构簇函数，不另设计数权威；零 pending 不跳过本步`；executor 增加 `subscribePairCompleted(cb)`，唯一订阅方 wiring/similarity，cb 只调 `runner.runPending({artistId})`。
- **落在方案哪一行**：`m5-plan.md:275–279`（§2.1 零 pending 投影）；`m5-plan.md:156–158`（executor 事件）；`m5-plan.md:499/515`（admission 消费）；`m5-plan.md:673`（§3 订阅）；`m5-plan.md:845`（§6 684-投影）。
- **验收断言**：`tests/integration/similarity/round.test.js::'684 运行中组数非零'`——running 轮 admission 落 O×N=match 后 executor 发 pair-completed → 零 pending 的 `runPending` 仍构簇并发 `similarity-group(clusterCount=1)`；A01 running 期读到 1 而非 0；完成时同 buildClusters 结果一致；事件 clusterCount 与当轮簇集合大小逐一相等。

### F-07（752-02／761-01｜DPY 逐账号成败无生产提供方）

- **二审原话（行号）**：`A/P 有两条账号身份记录时，生产链没有 accountBoundaryOf 来取得逐账号成败，本批无承接方，无法完成按画师计算。`（`B05M5-part01-second-r4.md:75`；`761-01` 在 `:81` 附近同指）
- **改前原文摘录**：`逐账号真实成败 本批不交付——依赖点＝accountBoundaryOf({ artistId, platform, accountUid, anchorPostedAt }) -> { ok, reason? } 注入缝；承接批次未定，去向＝用户裁决/新来源`；§5.2 同样只有「承接批次未定」，没有提供方导出名/返回值/接入条件。
- **改后原文摘录**：`依赖点＝承接方导出 accountBoundaryOf({artistId,platform,accountUid,anchorPostedAt}) -> {ok:boolean, reason?:string}（单独模块，名称固定；唯一注入 DPY/COMP，无缺省）；接入条件＝提供方存在时组合根才注入并挂 POST /api/waterfall/dpy/mark，否则不构造 DPY 计算、不返回伪成功；无既有承接批次；该能力本批不交付，去向＝用户裁决或新来源（新增批次/授权来源）`。§2.3 POST 行同步 `提供方缺席时该路由不挂载（F-07，不返回伪成功）`。
- **落在方案哪一行**：`m5-plan.md:29/38`（§1 752/761）；`m5-plan.md:466`（§2.2 步骤 5）；`m5-plan.md:485`（§2.3 POST 备注）；`m5-plan.md:774`（§5.1 缺口行）；`m5-plan.md:804–806`（§5.1 752/761/753 行）；`m5-plan.md:821`（§5.2 唯一去向）；`m5-plan.md:857/866`（§6 752/761）。
- **闭合方式**：(b) 无承接批次。未伪造实现、未加占位消费；生产链缺席时不装配。
- **验收断言**：`tests/integration/dpy/mark.test.js::'752 提供方缺席不装配'`——`accountBoundaryOf=null` 启动不构造 DPY 计算、不挂 POST、不返回伪成功；显式注入具名提供方后才装配，返回形状按 `{ok:boolean, reason?:string}`。`'761 全账号成功才完成'` 保留逐账号一失败/两成功与门槛断言；提供方缺席同 752，不用替身冒充生产。

### F-08（753-02｜初算不返回 computationId，失败集合重试入口缺）

- **二审原话（行号）**：`用户初算只得到逐 target results，未得到重试所需 computationId，前端只声明初算。直接送 retryOf 形态时步骤 1 仍读取缺失的 anchorWorkId，未约定跳过此求值。测试直接注入 C1 跳过了用户入口。`（`B05M5-part01-second-r4.md:77`）
- **改前原文摘录**：`mark({ anchorWorkId, confirmed, retryOf }) -> { results: [...] }`；步骤 1 `postedAtOf(anchorWorkId)` 无条件执行；前端 `markDpy({ anchorWorkId })`；`mark` 展开步骤 3 有失败集合收窄，但没有编号返回/无编号错误/重试 UI。
- **改后原文摘录**：`mark(...) -> { computationId, decisionSeq, results: [...] }`；`mark` 返回必须含本次 computationId——失败集合重试的唯一入口键，缺失即前端类型化错误，不得回退全量重算；步骤 1 `retryOf 形态跳过本步（锚点/边界值从 018 失败 target 行复用，不接受 anchorWorkId）`；§2.3 返回 `{computationId, decisionSeq, results}`；§2.6 `markDpy({anchorWorkId,retryOf}) -> Promise<{computationId,decisionSeq,results}>`，缺编号抛 `dpy_computation_id_missing`；DpyConfirmDialog 结果区有失败时显示「重试失败项」。
- **落在方案哪一行**：`m5-plan.md:453–455`（§2.2 返回）；`m5-plan.md:462–469`（步骤 1/7 与重试契约）；`m5-plan.md:476`（§2.2 协议）；`m5-plan.md:485`（§2.3）；`m5-plan.md:625–627`（§2.6 API）；`m5-plan.md:659`（§4 对话框）；`m5-plan.md:858`（§6 753）。
- **验收断言**：`tests/integration/dpy/mark.test.js::'753 重试只算失败目标'`——初算响应含 computationId；用响应字段（非先验）作 `retryOf` 只重算 B；A 不再收到 accountBoundaryOf、A marker 不变；空失败集合 400 `no_failed_targets`；`'753 无编号用户可见错误'`——缺 computationId 时 `markDpy` 抛 `dpy_computation_id_missing`、显示错误、不发重试 POST；`'753 结果区重试入口'`——有失败 target 时出现「重试失败项」，点击只带响应 computationId。

### F-09（759-01｜旧目标迟到重试复用旧锚点生成 C3）

- **二审原话（行号）**：`C1 的 A/P 失败后，用户明确提交不同锚点 C2，随后迟到的 C1 重试创建 C3。C3 复用 C1 锚点并取得最新编号，C2 可能被 superseded，旧决定可生效。`（`B05M5-part01-second-r4.md:84`；§4 `S-05` 同指）
- **改前原文摘录**：`latestRequestOf({artistId,platform}) ＝该键 dpy_target.computation_id 的最大值`；`提交即落请求……新请求在运行中即可被 latestRequestOf 看到`；`settleTarget 在同一事务内取 latestRequestOf 并调 shouldApplyComputation({applyingId: computationId, latestId})`——迟到重试的新 computationId 必然大于 C2，旧锚点可覆盖新决定。
- **改后原文摘录**：`decisionSeq＝用户决定的唯一先后：初算 MAX(decision_seq)+1；retryOf 继承源 computation 的 decision_seq（重试是旧决定的续办，不是新决定）；computationId 只是批次句柄`；`latestDecisionOf` 取 `decision_seq` 最大；`arbitrate({artistId,platform,candidateSeq}) -> 'apply'|'superseded'` 是**唯一仲裁点**，startComputation／settleTarget／resume 都只经它；C3 继承 C1 的 seq＜C2 → superseded，C2 保留、C1 旧锚点不应用；C3 编号存在但不生效；C4 继承 C2 seq，无更新决定时 apply。
- **落在方案哪一行**：`m5-plan.md:400–422`（§2.2 start/ latest/ arbitrate/ settleTarget）；`m5-plan.md:473–477`（§2.2 并发协议）；`m5-plan.md:864`（§6 759）。
- **验收断言**：`tests/integration/dpy/mark.test.js::'759 新请求协调'` 的 F-09 变体——C1 A/P 失败→C2 新锚点→C1 的失败重试 C3 继承 C1.decisionSeq＜C2.decisionSeq→`arbitrate` 判 C3 superseded，C2 决定保留、C1 旧锚点不应用；C3 computationId 存在但不作新决定；对 C2 的重试 C4 继承 C2.seq 且无更新决定时 apply；仲裁、target 终态、marker 生效同事务。

### F-10（756-01｜补扫找到的合格 H 被误归日常新作）

- **二审原话（行号）**：`H 在源站已存在，首次抓取中断于插入 H 的候选之前。历史补扫时 H 达硬准入并发布。H 因缺先前候选行被归成日常新作，不能突破下载和历史边界。`（`B05M5-part01-second-r4.md:81`；§4 `S-06` 同指）
- **改前原文摘录**：`补回/漏抓事实（F-14 区分判据）：该作品在 full-rescan/mixed 轮取得 released/partial_released，且该作品在更早轮已有 candidate/gate_pending 登记行；首次登记即发生在补扫轮内的新发布作品＝日常新作`——以「更早轮是否有候选行」为判据，插入前中断的 H 没有行，必被误判。
- **改后原文摘录**：`设 R＝该作品取得 released/partial_released 的 full-rescan/mixed 轮；E＝同画师、有 crawl_task 登记、started_at 最近且 < R.started_at 的上一轮（无则 false）；该作品发布来源行的 work_source.posted_at < E.started_at（作品在上一轮扫描开始前已存在），且该 (source,work_id) 在 E 或更早任何轮无 released/partial_released 行 → true；否则（posted_at ≥ E.started_at／无 E／已发布过）→ false`；`不依赖「更早轮是否有 candidate 行」——插入前中断的 H 仍按时间窗口判漏抓，补扫轮内首次出现的 N 判日常新作`。
- **落在方案哪一行**：`m5-plan.md:366–374`（§2.1 recoveryOf）；`m5-plan.md:861`（§6 756）。
- **验收断言**：`tests/integration/waterfall/dpy-filter.test.js::'756 mixed 日常新作不入补回'`——H 的 `posted_at < E.started_at` 且 E 在插入 H 前中断（无 H 行）→ `recoveryOf=true` 获突破；N 的 `posted_at ≥ E.started_at` → `recoveryOf=false` 不获突破；无更早 E 一律 false；同日期未补回仍隐藏；尺寸硬准入不复制/不重判。

### F-11（688-02／1041-01／1068-03｜B 的迟到完成查询重锚 A-only 新流）

- **二审原话（行号）**：`B 的完成查询延迟期间退出 B 选择，之后仍可对 A-only 新流执行无锚刷新。`（`B05M5-part01-second-r4.md:66`；`1041-01` 在 `:87`，`1068-03` 在 `:96`）
- **改前原文摘录**：`画师范围判据……事件进入核对前的第一判据`；`动作（完成一律刷新重锚）`——只在事件入口核对一次，GET 等待期间取消 B 后，返回仍刷新 A-only 视图。
- **改后原文摘录**：`唯一实现＝similarity-model.isInScope(artistId,currentSelected)；事件进入时调用一次……完成 GET 返回后、refreshView 前以当时 selected 再调用同一函数（防等待期取消选中 B 后仍重锚 A-only 新视图）——两次是同一判据，不是两套范围规则；第二次为假→不刷新、不回顶、不通知、不登记`；动作句也改为 `核对返回 status==='completed' 且动作时范围判据仍真 → refreshView`。
- **落在方案哪一行**：`m5-plan.md:636`（§2.6 纯函数）；`m5-plan.md:649`（§2.6 范围判据/唯一完成判定）；`m5-plan.md:651`（动作）；`m5-plan.md:868`（§6 1068）。
- **验收断言**：`tests/e2e/waterfall/cluster.spec.js::'1068 无关画师完成不重锚'`——A-only 收 B 完成事件直接忽略；**F-11 延迟变体**：A+B 同时选中时收到 B 事件并开始 GET，等待期间取消 B → 动作前 `isInScope(B, 当前 selected)` 假 → 不 refresh、不回顶、不通知、不登记，A-only 顺序与锚点不变（同一判据第二次调用）。

### F-12（683-02／688-04／1041-07｜重扫队列以整任务 done 结束，末条 F 失败挡住 S 入流）

- **二审原话（行号）**：`历史重扫已取尽且逐条登记 S、F，S 成功，最后一条 F 的比较确定性失败。重扫队列以整个任务 done 为结束条件，F 抛错使其始终未终态，S 无法走扫描完毕后的部分发布。`（`B05M5-part01-second-r4.md:56`；`688-04` 在 `:68`）
- **改前原文摘录**：`【可发布行】＝……且 hasUnsettledRescanForArtistRound(artistId, roundId)=false`；`done 是唯一排除态，其余 queued/running/failed_retryable 均未完成`——扫描已取尽的 failed_retryable 仍被当作未完成扫描，S 被队列 done 挡住。
- **改后原文摘录**：`重扫两问分开（F-12）：hasUnsettledRescanForArtistRound 回答「整轮是否全部终态」——供 roundSettledOf；hasUnfinishedRescanScanForArtistRound 回答「历史扫描是否取尽」——供 partialReleaseEligible【可发布行】：关联队列项 status∈queued/running，或 status=failed_retryable 且该队列项（rescan_id）无 crawl_task_event kind='scan_exhausted'`；`executeTask` 在最后账户最后记录（或空记录集）后经唯一写者 `markScanExhausted({taskId,roundId,artistId,rescanId})` 追加 `scan_exhausted`（按 task 幂等；重扫必带 rescanId）；`【例外资格】完整析取＝(a)∨(c)∨(d)`，`(d)＝该组存在关联重扫、扫描已取尽且待发布集合有成功回执——按 GM-325 先发布成功行，未成功行留 candidate/gate_pending 继续重试；E 可仍 failed_retryable`；§2.4.1-b 增 R7（扫描取尽，可部分发布）并保留 R1（任务全 done）；`roundSettledOf` 仍用 `hasUnsettledRescanForArtistRound`（整轮未完成仍 false）。
- **落在方案哪一行**：`m5-plan.md:235–240`（§2.1 两问分开）；`m5-plan.md:536`（§2.4 前提 (d)）；`m5-plan.md:581–591`（§2.4.1-b R7）；`m5-plan.md:595`（§2.4 扫描取尽事实）；`m5-plan.md:704/766/773`（§4/§5 读面登记）；`m5-plan.md:854`（§6 688-04）；`m5-plan.md:883`（§7 选择）。
- **验收断言**：`tests/integration/crawl/rescan-partial-release.test.js::'688-04 末条失败成功项先入流'`——重扫取尽、S 必要对 completed、末条 F 失败（undecodable 与可重试异常两变体）：S 经 (d)（扫描取尽＋成功回执）先入流；E 保持 failed_retryable、F 不发布；整轮 `roundSettledOf` 仍 false、不发 complete；F 重试成功后补发布、E done 才唯一 complete；`scan_exhausted` 缺失时同场景仍阻塞（负例）。

### F-13（C04／C10｜相似域与 waterfallView.orderKeys 互相前置）

- **二审原话（行号）**：`旧 crawl 装配边按 foundation→相似→engine 明确，但相似 runner 的 orderOf 又依赖后续装配的 view，该 view 反向需要相似读面。`（`B05M5-part01-second-r4.md:25`；`C10` 在 `:32`，`S-01` 在 `:166`）
- **改前原文摘录**：`cardsOf: waterfallRepository.cardsOf, orderOf: waterfallView.orderKeys`；`构造顺序＝crawl foundation→相似域→crawl 引擎`；`createWaterfallView({ repository, prefs, priority, siteOriginOf, similarity, markers, clock })`——相似域需要尚未装配的 view，view 又需要相似域读面。
- **改后原文摘录**：新增 `WF/ORDER`：`createWaterfallOrder({repository,priority,siteOriginOf}) -> { orderKeys }`，只依赖 WF/REPO 与既有排序键，**先于相似域与 view 构造**；阶段 A `createWaterfallFoundation(...) -> { repository, orderProjection }`；阶段 B `createSimilarityDomain({ crawlFoundation, waterfallFoundation, ... })` 只消费 `orderProjection.orderKeys`、不接收/不引用 view；阶段 C `createWaterfallView({ repository, orderProjection, ... })` 在相似域之后单向消费；阶段 D `createCrawlEngine`；依赖方向唯一 `瀑布流基础→相似域→视图→crawl 引擎→HTTP`，禁止延迟绑定／运行时再取绕向。
- **落在方案哪一行**：`m5-plan.md:104–118`（§2.1 装配顺序）；`m5-plan.md:319–333`（§2.1 WF/ORDER 与 view）；`m5-plan.md:527`（§2.4 调用入口）；`m5-plan.md:717–719`（§4 main/wiring）；`m5-plan.md:769`（§5 依赖行）；`m5-plan.md:784`（§5 内部顺序）；`m5-plan.md:898`（§8 模块化）。
- **验收断言**：`命令+输出`——`rg -n "waterfallView.orderKeys" artifacts/B05/m5-plan.md` 0 命中；`rg -n "orderOf: .*orderProjection.orderKeys"` 命中 §2.1 阶段 B；§4 main.js 调用序为 `createCrawlFoundation→createWaterfallFoundation→createSimilarityDomain→createWaterfallDomain→createCrawlEngine→http`；`createWaterfallView` 入参含 `orderProjection`；无「延迟绑定／运行时再取」表述（静态核对）。

### F-14（最高要求 4｜completed 判定重复且含恒真公开面）

- **二审原话（行号）**：`L553 声明「completed 恒 true」，L566 已按同一事实提前拒绝非 completed，L568 仍经该公开辅助函数另判才刷新。`（`B05M5-part01-second-r4.md:167`；§1 `C09` 在 `:31`、`C10` 在 `:32`）
- **改前原文摘录**：`completionRefreshRequired(round) -> boolean // 消费方＝WaterfallPage；completed 恒 true`；L568 `completionRefreshRequired(round) 为 true → refreshView(...)`。
- **改后原文摘录**：该公开辅助函数整行删除；§2.6 只保留 `核对返回同 roundId 且 status==='completed'（017 完成事实唯一权威；SSE 只是触发器；**这是唯一完成判定，不再经辅助函数复判**）`；动作改为 `核对返回 status==='completed' 且动作时范围判据仍真 → refreshView({preserveAnchor:false})＋回顶`；`similarity-model.js` 职责改为「URL、跨断线游标读写与画师范围判定（不判完成、不存轮状态）」。
- **落在方案哪一行**：`m5-plan.md:649`（§2.6 唯一完成判定）；`m5-plan.md:651`（动作）；`m5-plan.md:724`（§4 纯函数职责）；`m5-plan.md:733`（§6 单测职责）。
- **验收断言**：`命令+输出`——`rg -n "completionRefreshRequired|completed 恒 true" artifacts/B05/m5-plan.md` 0 命中；§6 `'688 完成只消费一次'` 仍覆盖 completed 只刷新一次；无假分支可走。

### F-15（C07／B06 依赖｜engine 供货前不注入与「本批可撤出」冲突）

- **二审原话（行号）**：`缺 B06 封面时明确不构造整个引擎，负向用例也明定仅排队。B06 依赖允许真实比较执行延期，现有 B04 任务消费没有被归为本批可撤出的交付。`（`B05M5-part01-second-r4.md:168`，`S-03`）
- **改前原文摘录**：`未就位条件：comparePair 或封面事实缺一，组合根不构造 SIM/EXEC、pairs 与引擎`——只写了不构造，没有把受影响的 B04 任务消费显式归为可撤出，也没有列撤出范围/接入条件。
- **改后原文摘录**：`未就位条件与撤出范围（F-15，取 a）……**受影响而显式撤出的 B04 任务消费＝createCrawlEngine 生产构造、engine.js:88 pairs.cover、engine.js:93 pairs.similarity、afterTask/rescan-execution 的 onCrawlSettled ⑤ 接线与入口 3 requestDrain 接线**；这些调用点在本批一律标 [待依赖 @B06]、不判已交付，不以测试替身驱动生产链。保留交付＝不依赖封面/比较器的建轮/成员扩展/完成判定、DPY 确认→展开→边界值→target 落账、HTTP 只读面与前端消费段；B04 既有 repository/queue/startup 与测试不撤出。接入条件＝比较器落码＋B06 coverProvider 注入后按 §2.4 阶段顺序构造 engine`；§5.1 F-15 撤出范围行同文。
- **落在方案哪一行**：`m5-plan.md:598`（§2.4 未就位/撤出）；`m5-plan.md:810`（§5.1 撤出范围）；`m5-plan.md:898`（§8 模块化）。
- **验收断言**：`命令+输出`——`rg -n "\[待依赖 @B06\]"` 命中 683/684/685/686/687 与 §2.4/§5.1 撤出行；`rg -n "createCrawlEngine"` 的构造只在接入条件之后出现；§6 683 的 engine 链只以具名替身作接缝证据，不声称生产已通。

### F-16（685-02｜单轮清单与跨轮排除互斥）

- **二审原话（行号）**：`单轮全配对清单覆盖同 PID 多页。让旧轮 C1 的准入页 N1 封面持续无法取得，再开始可独立运行的 C2。L312 的活动范围和 L745 的跨轮排除断言使 N1 不能进入 C2 的 pair；L738 的交错验收却硬要求 C2 先匹配 N2×N1。`（`B05M5-part01-second-r4.md:60`；`S-04` 在 `:169`）
- **改前原文摘录**：`admittedPagesOf……当前活动 crawl 轮的 candidate＋gate_pending，加既有 released/partial_released`（未写明跨轮未发布候选排除）；`admission 对 N2×O、N2×N1 完成 match（N1 已准入在 peer 集合）`。
- **改后原文摘录**：`跨轮未发布候选排除（F-16）：上述 candidate/gate_pending 只取当前活动 crawl 轮；其它轮的未发布行不进入 peerPages——GM-302 的「旧图」＝已发布页，未发布候选不是旧图。该页在后续轮发布后按已发布旧图配对，其跨轮 completed 事实由 listCompletedPairFacts 复用；不得要求独立新轮配对旧轮未发布候选`。§6 676 交错用例改为 `C2 的 peerPages 只含已发布 O/X＋C2 当前行；N1 属 C1 未发布候选、不进入 C2 的 peer 集合，C2 不调用 N2×N1；N1×N2 的第一次调用属于 C1 终局扩员（N2 发布后按已发布旧图配对）`。
- **落在方案哪一行**：`m5-plan.md:357–364`（§2.1 admittedPagesOf）；`m5-plan.md:833`（§6 676 交错断言）。
- **验收断言**：`tests/integration/waterfall/cluster-order.test.js::'676 交错完成轮终局全画师簇'`——C2 只配对 N2×O（match）/N2×X（no_match），不调用 N2×N1；C2 独立完成发布；N1 由 C1 重试/扩员在 N2 已发布后配对 N1×N2，最终 S1 完整簇含 O/N1/N2；断言各时点发布集合与 S1/S2 身份，且 N2×N1 第一次调用属于 C1 终局扩员。

## 2 汇总表

| 编号 | 闭合方式 a/b | 落点行 | 验收断言 | 若为 b 则依赖批次 |
|---|---|---|---|---|
| F-01 | b（明确不承诺等价，给可判定替代判据） | 137–146／732／820／838 | `'681 标注一致'`＋`canonicalSha256` 冻结＋边界对 | —（无旧算法提供方；以人工标注集替代） |
| F-02 | b | 252–258／495–500／527–528／842 | `'683 已准入未发布页进入比较'` | @B06（`coverOf`／`subscribeCoverSettled`） |
| F-03 | a | 263–265／844 | `'683 空必要集合完成'` | — |
| F-04 | b | 528／672／843 | `'686 封面就绪再入'` | @B06（`subscribeCoverSettled`） |
| F-05 | a | 67–70／484–486／625–627／654–656／675／855 | `'689 跨断线取回R1'` | —（B08 仅渲染既有） |
| F-06 | a | 275–279／156–158／499/515／673／845 | `'684 运行中组数非零'` | — |
| F-07 | b | 29/38／466／485／774／804–806／821／857/866 | `'752 提供方缺席不装配'`／`'761 全账号成功才完成'` | 无既有承接批次；本批不交付，去向＝用户裁决/新来源 |
| F-08 | a | 453–455／462–469／476／485／625–627／659／858 | `'753 重试只算失败目标'`／`'753 无编号用户可见错误'`／`'753 结果区重试入口'` | — |
| F-09 | a | 400–422／473–477／864 | `'759 新请求协调'`（F-09 变体） | — |
| F-10 | a | 366–374／861 | `'756 mixed 日常新作不入补回'` | — |
| F-11 | a | 636／649／651／868 | `'1068 无关画师完成不重锚'`（F-11 延迟变体） | — |
| F-12 | a | 235–240／536／581–591／595／704/766/773／854／883 | `'688-04 末条失败成功项先入流'` | — |
| F-13 | a | 104–118／319–333／527／717–719／769／784／898 | `rg "waterfallView.orderKeys"` 0 命中＋§4 调用序 | — |
| F-14 | a | 649／651／724／733 | `rg "completionRefreshRequired|completed 恒 true"` 0 命中＋`'688 完成只消费一次'` | — |
| F-15 | a（显式撤出） | 598／810／898 | `[待依赖 @B06]` 撤出范围＋`rg createCrawlEngine` 只在接入条件后 | @B06（撤出范围内的封面/比较器） |
| F-16 | a | 357–364／833 | `'676 交错完成轮终局全画师簇'` | — |

## 3 改动范围表（逐处申报）

> 行段为整改后 `m5-plan.md` 的行号；所有改动均在下列范围内，无未申报改动。

| 文件 | 行段 | 改前摘录 | 改后摘录 |
|---|---|---|---|
| `artifacts/B05/m5-plan.md` | 65–70 | `getLatestCompletedRound`；无跨轮补取读面 | 增 `listCompletedRoundsAfter`、`completedSeq` 返回字段与基线语义（F-05） |
| `artifacts/B05/m5-plan.md` | 104–118 | `wiring/similarity.js` 注入 `waterfallView.orderKeys`；`crawl foundation→相似域→crawl 引擎` | `createWaterfallFoundation→{repository,orderProjection}`；`createSimilarityDomain` 只消费 `orderProjection.orderKeys`；阶段 A/B/C/D 单向序（F-13） |
| `artifacts/B05/m5-plan.md` | 137–146 | 等价边界只说不承诺等价＋小样例集 | 增输入域、label/provenance、`canonicalSha256` 冻结、边界对、域外差异显式排除（F-01） |
| `artifacts/B05/m5-plan.md` | 200–258 | runner 无 `warmAdmitted`；startForSelection 只 runPending | `createSimilarityRunner` 增 `warmAdmitted`；建轮即预热链（warm→cover-settled→ensure→runPending）；B06 缺席可跳预热（F-02） |
| `artifacts/B05/m5-plan.md` | 263–265 | `crawlRoundId=null 或找不到→直接返回` | null 身份取 `related_round_id IS NULL`，不早退；空必要集合走完成路径（F-03） |
| `artifacts/B05/m5-plan.md` | 275–279 | `全复用零 pending 轮没有逐对触发，由完成构簇兜底` | 零 pending 也执行同一 buildClusters 投影并发 group；组数唯一来源（F-06） |
| `artifacts/B05/m5-plan.md` | 319–333 | `createWaterfallView({repository,...})`；`orderKeys` 在 view 内 | 新增 `WF/ORDER createWaterfallOrder`；view 接收 `orderProjection`；`orderKeys` 只在 WF/ORDER 定义一次（F-13） |
| `artifacts/B05/m5-plan.md` | 357–364 | `admittedPagesOf` 未说明跨轮未发布候选 | 增「只取当前活动轮；其它轮未发布候选不进入 peerPages」；旧图＝已发布页（F-16） |
| `artifacts/B05/m5-plan.md` | 366–374 | `更早轮已有 candidate/gate_pending 登记行` | 改为 `work_source.posted_at < 上一轮 E.started_at` 且无更早发布行的时间窗口判据（F-10） |
| `artifacts/B05/m5-plan.md` | 400–422 | `startComputation({targets})`；`latestRequestOf` 最大 computation_id | 增 `decisionSeq`、`latestDecisionOf`、`arbitrate` 唯一仲裁；start/settle/resume 同点（F-09） |
| `artifacts/B05/m5-plan.md` | 453–469 | `mark -> {results}`；步骤 1 无条件取 anchorWorkId；重试无编号 | `mark -> {computationId,decisionSeq,results}`；retryOf 跳过步骤 1；响应缺编号抛类型化错误；对话框重试项（F-08） |
| `artifacts/B05/m5-plan.md` | 473–477 | 提交即落请求／按键取最新／完成收尾单事务／恢复同判据（按 computation_id） | 提交即落决定／按键取最新决定／迟到重试仲裁 C3/C4／完成收尾与恢复同 `arbitrate`（F-09） |
| `artifacts/B05/m5-plan.md` | 484–486 | 仅 `GET /similarity/round`；POST 返回逐 target | 增 `GET /similarity/rounds` 游标端点；POST 返回 `computationId/decisionSeq/results`；提供方缺席不挂载（F-05/F-08/F-07） |
| `artifacts/B05/m5-plan.md` | 495–528 | admission 仅 `similarity`；无封面事件 | 增 `warmAdmitted`、`coverOf`、`subscribeCoverSettled`、`kickCoverSettled`；`SIM/ADMIT→SIM/RUN` 装配；pair/cover 订阅（F-02/F-04/F-06） |
| `artifacts/B05/m5-plan.md` | 536 | `【可发布行】…hasUnsettledRescan…=false`；`done 唯一排除态` | `hasUnfinishedRescanScanForArtistRound`；例外资格 `(a)∨(c)∨(d)`；扫描取尽不阻塞成功项（F-12） |
| `artifacts/B05/m5-plan.md` | 581–591 | R1 唯一持久资格；无 R7 | 增 R7（重扫扫描取尽可部分发布）；R1 保留；恢复可由 R7 判真（F-12） |
| `artifacts/B05/m5-plan.md` | 595 | 无扫描取尽事实 | `markScanExhausted({taskId,roundId,artistId,rescanId})` 写 `scan_exhausted`；只表扫描完成（F-12） |
| `artifacts/B05/m5-plan.md` | 598 | 未就位只说不构造 engine | 显式列 B04 撤出范围与接入条件（F-15） |
| `artifacts/B05/m5-plan.md` | 625–627 | `markDpy({anchorWorkId})`；无游标 API | `markDpy({anchorWorkId,retryOf})` 返回三字段；`fetchCompletedRoundsSince`、游标函数（F-05/F-08） |
| `artifacts/B05/m5-plan.md` | 636／649／651 | 完成判据经 `completionRefreshRequired`；只在事件入口核对范围 | `isInScope` 同一函数入口＋动作前两次调用；删恒真辅助函数，唯一完成判定＝GET `status==='completed'`（F-11/F-14） |
| `artifacts/B05/m5-plan.md` | 654–656 | 错过事件只读 latest/定轮 | 游标补取未读完成轮；无游标基线不回放；逐轮同一消费（F-05） |
| `artifacts/B05/m5-plan.md` | 672–675 | §3 无 cover/pair 订阅、无游标 | 登记 cover/pair 订阅句柄与 completedSeq 游标（F-04/F-05/F-06） |
| `artifacts/B05/m5-plan.md` | 704／766／773 | 只有 `hasUnsettledRescanForArtistRound` | 并列登记 `hasUnfinishedRescanScanForArtistRound`、`markScanExhausted`（F-12） |
| `artifacts/B05/m5-plan.md` | 717–719／769／784 | main/wiring 旧序；无 WF foundation/order 行 | 新装配序与 WF/ORDER 依赖行；main.js 调用序更新（F-13） |
| `artifacts/B05/m5-plan.md` | 774／804–806／821 | 承接批次未定／`{ok,reason?}`／无接入条件 | 明确无既有承接批次、`{ok:boolean,reason?:string}`、缺席不装配、去向（F-07） |
| `artifacts/B05/m5-plan.md` | 820 | 缺口行只说不承诺等价 | 增输入域/label 预裁定/`canonicalSha256`（F-01） |
| `artifacts/B05/m5-plan.md` | 833 | `N1 已准入在 peer 集合`；C2 必配 N2×N1 | C2 只配已发布 O/X；N1 不入 C2 peer；N1×N2 首调属 C1 扩员（F-16） |
| `artifacts/B05/m5-plan.md` | 838–868 | §6 旧 681/683/684/686/689/752/753/759/761/1068 行 | 增/改 `681 标注一致`、`683-预热`、`686-再入`、`683-空轮`、`684-投影`、`688-04`、`689 跨断线`、`753 编号/重试`、`759 F-09`、`1068 F-11` 等断言 |
| `artifacts/B05/m5-plan.md` | 877／883 | §7 DPY 进度载体按 computation_id；重扫前提只有 done | 改按 decision_seq／扫描取尽两问（F-09/F-12） |
| `artifacts/B05/m5-plan.md` | 898 | §8 模块化未含 cover/pair 订阅、F-13 序 | 增 F-13 单向序、F-04/F-06 订阅与游标登记（F-13/F-04/F-05/F-06） |
| `artifacts/B05/m5-plan.md` | 915 | 旧自报指纹 257681/814/eac06e… | 新自报指纹 288566/914/156f30…（本次整改后重算） |

## 4 自检（最高要求第 2—5 项）

- **第 2 项（模块化）**：未违反。F-13 把 `orderKeys` 提为 WF/ORDER 单向基础，F-02/F-04/F-06 只经注入函数/事件（`warmAdmitted`、`subscribeCoverSettled`、`subscribePairCompleted`），F-12 把两问拆成两个只读谓词；新增状态只有 §3 登记的 cover/pair 订阅与 completedSeq 游标；无 `extends`、无深引用对方内部字段。
- **第 3 项（禁止补丁套补丁）**：未违反。全部缺项写回既有小节，没有新增补充说明/附录/兼容层；F-14 删除恒真公开面，F-09 以 `arbitrate` 唯一仲裁替代按 computation_id 的旧判据，F-12 用 `scan_exhausted` 这一独立事实而非第二完成标志。
- **第 4 项（禁止给不存在的东西加判定）**：未违反。F-14 删除 `completionRefreshRequired` 与不可达假分支；F-07 明写「本批不交付、无承接批次、缺席不装配」，不用替身冒充；F-01 的替代判据是可运行固定样例集，不为旧算法加等价校验。
- **第 5 项（必须留下良好的修改空间）**：未违反。完成判定只剩 §2.6 一处 `status==='completed'`；完成序只剩 `completedSeq`；决定先后只剩 `decision_seq`＋`arbitrate`；必要配对仍单点 `SIM/PAIR`；F-12 两问由两个具名谓词分别回答，未在同一调用链重复判同一事实。

## 5 方案指纹

自报指纹按方案末行约定（正文＝末行及其前导 CRLF 之前）：

- 正文：`bytes=288642`、`lines=914`、`sha256=2e3c6da567bd3995f544e9fb79648e07cea5f34eb1c2ba4814efc8d865edef74`
- 整文件（含末行）：`bytes=288760`、`lines=915`、`sha256=3fc1ecb21f74b5fa98b467dbd19330bec01fb261130bc0a6258b15a090fcf18e`

AFTER_SHA=3fc1ecb21f74b5fa98b467dbd19330bec01fb261130bc0a6258b15a090fcf18e
BYTES=288760
LF=915
B05_M5_REMEDIATION_R3: DONE
