BEFORE_SHA=404a50655be004be797b3c28a9d48586ddaabff13cba897dd3a33e1c0af90faf

# B05 M5 方案整改 r2（二审全量 FAIL/16 闭环）

- 被改文件（唯一）：`artifacts/B05/m5-plan.md`。
- 判定来源：`artifacts/B05/review-m5/B05M5-part01-second-r2.md`（`B05_PLAN_REVIEW: FAIL/16`，§5 结论 1—16）。
- 本报告只作整改记录；不改清单、不改任何 `review-m5/*` 报告、不改 `ledger/`、不改 `src/`，未跑构建/测试/提交。
- 所有缺项写回既有小节（§2.1／§2.2／§2.3／§2.4／§2.6／§3／§4／§5／§6／§7／§8），未新增补充说明/附录章节。

## 1 逐条整改

### F-01（681-01｜GM-085 既有算法行为无保持依据）

- **二审原话**：规定四维新公式与固定 pHash 权重，但没有可授权引用的旧算法规格、参数或已知输入输出等价证据。
- **改前原文摘录**：`算法集合是具名列表 {phashDistance, coverageDelta, qualityDelta, aspectDelta}，pHash 在列表内且权重 0.35。`（无等价边界与替代判据）
- **改后原文摘录**：`**等价边界（F-01）**：本方案不承诺与任何旧工程算法在参数、权重或输入输出上等价——规则原件与冻结原件均未定义可引用的旧算法规格（GM-085 只约束「综合质量、覆盖等算法」的组成口径）。可判定替代判据＝固定人工标注样例集 tests/unit/similarity/comparator.fixtures.json（match 标注≥3 对：同画师近重复；no_match 标注各≥2 对：清晰不同/覆盖差异/宽高比差异）上 comparePair 输出与标注全一致…不设「与旧算法等价」断言。`
- **落在方案哪一行**：`m5-plan.md:125–129`（§2.1 等价边界五句）；`m5-plan.md:743`（§6 681 行追加 `'681 标注一致'`）；`m5-plan.md:725`（§5.2 转接行登记「不承诺与旧算法等价」）。
- **验收断言**：`tests/unit/similarity/comparator.test.js::'681 标注一致'`——固定人工标注样例集上 `comparePair` 输出与标注全一致；等价断言不设。

### F-02（683-01｜首屏 GET 只建相似轮）

- **二审原话**：不允许 GET 成为执行发起者；C2 已结束后才 GET 同样没有后续完成触发。
- **改前原文摘录**：`重新求值入口＝具名通知与 resume`；`runPending 的生产发起者只有组合根注入的 onCrawlSettled…与 resume，无其它调用方`。
- **改后原文摘录**：`建轮即求值（F-02）：startForSelection 返回前对每个画师触发一次 runPending({ artistId, crawlRoundId: 该轮冻结的相关轮身份 })——setImmediate 启动、不 await，GET 立即返回现状；相关轮已 settle 且页对全终态时，该次调用即走扩员→落账→completeRound，「C2 已结束后才首次 GET」的完成触发由此闭合`；发起者清单改为三个（onCrawlSettled／resume／建轮即求值）。
- **落在方案哪一行**：`m5-plan.md:221–223`（§2.1 契约）；`m5-plan.md:276`（§2.1 求值入口清单）；`m5-plan.md:522`（§2.4 执行顺序三发起者）；`m5-plan.md:746`（§6 新增 `683-求值` 行）。
- **验收断言**：`tests/integration/similarity/round.test.js::'683 建轮即求值'`——①C2 已结束后首次 GET → 建轮 → 同入口 runPending 完成扩员→落账→completeRound；②C2 未结束时不 complete、等待 ⑤ 通知。

### F-03（683/685/686/687｜生产封面供货与真实执行缺失）

- **二审原话**：在 B06 就位前不构造生产执行器；登记了归属，严格逐句判法仍只能认已给出的接缝与编排。
- **改前原文摘录**：`封面事实待 B06 | 待依赖 @B06（封面）；接缝交付；执行段缺口（§5.1）`（未写依赖点签名）。
- **改后原文摘录**：`封面事实 **[待依赖 @B06]**（依赖点＝factsOf 页事实与 coverStatesOf／coverStatesOfPair 现态投影，签名见 §2.1；本方案只承诺接缝与编排，不承诺生产执行器已具备）`；§5.1 各行去向列统一 `[待依赖 @B06]（依赖点同 683 行）`；§2.4 未就位条件补同一标注。
- **落在方案哪一行**：`m5-plan.md:21/23/24/25`（§1 683/685/686/687 行）；`m5-plan.md:706–710`（§5.1 对应行）；`m5-plan.md:523`（§2.4 未就位条件）。
- **验收断言**：归属指针本身即断言——`rg -n "\[待依赖 @B06\]" artifacts/B05/m5-plan.md` 命中上述行；执行段不判已交付（§5.1 传播表）。

### F-04（684/688/689/1041/1068＋S-02｜实时状态与可见完成通知未闭合）

- **二审原话**：未说明零分组轮如何从任务开始更新条目；错过最后一条完成后明确只在下次 GET 取顺序。
- **改前原文摘录**：`条件＝该 (artistId, roundId) 的 A01 条目存在且任务仍在进行`（条目来源缺失）；`错过事件：不补发通知；下一次 GET/refresh 直接按服务端顺序出料。`
- **改后原文摘录**：`**条目创建（F-04）**＝similarity-started 事实（§2.1 建轮即发、§2.3 载荷）——零分组轮自任务开始即有可见状态（0 组「相似度检索中」），不等首个 group 事件`；`完成状态与最终顺序不因错过事件丢失（F-04）：…完成事实经 GET /api/waterfall/similarity/round（latest 或定轮 roundId）读 017 不可变完成事实…A01/右侧栏重连后按该现状读面恢复终态 [待依赖 @B08 渲染]`。
- **落在方案哪一行**：`m5-plan.md:218`（§2.1 建轮即发 started）；`m5-plan.md:424`（§2.3 started 载荷）；`m5-plan.md:564/571`（§2.6 条目创建与错过事件）；`m5-plan.md:750/755`（§6 684-01／689 断言）。
- **验收断言**：`'684 建轮即建零组状态'`（startRound 成功即发 started、clusterCount=0）；`'689 错过事件重连取完成事实'`（错过后 GET 仍读 completed＋最终簇）。A01 可见渲染维持既有 `[待依赖 @B08]`。

### F-05（686/687/1041-07｜部分发布剩余项可停止自动重试）

- **二审原话**：明定 D2 结束后迟恢复只等新 POST 或重启；GM-325/RUN-01 要求失败项继续自动重试、成功后入流，GM-303/304 要求不依赖用户回到画师页继续。
- **改前原文摘录**：`**不存在迟恢复的自主触发**：比较器在 D2 之后恢复时，进程内没有任何事件会自己醒来——这是本方案的停止边界…禁止为此新增定时器/轮询/后台线程/第二唤醒源。`
- **改后原文摘录**：`**失败退避自动重试（F-05；GM-325/RUN-01/GM-303/304 的进程内闭环）**：D2 结束后仍 failed_retryable 时不再「只等新 POST 或重启」——requestDrain 链结束时若…则调度一次失败退避重入：触发源＝drain.js 内唯一退避定时器（§3 登记…）；退避＝min(5000ms × 2^连续失败链数, 60000ms)，链内出现任一成功即清零…；终止条件＝链结束时无任何 failed_retryable…即取消挂起定时器、计数清零…；成功后入流点＝既有链（…→applySimilarity 补发布→⑤ 通知 onCrawlSettled→runPending 扩员→唯一 complete，1041-07 及时入流）——全程无用户回页、无新 POST、无重启。`
- **落在方案哪一行**：`m5-plan.md:466`（§2.4 ③ 完整条款）；`m5-plan.md:589`（§3 drain 行登记定时器句柄＋计数）；`m5-plan.md:728`（§5.2 T14-01 改已闭合）；`m5-plan.md:752`（§6 686 断言）；`m5-plan.md:789`（§7 选择行同步）；`m5-plan.md:277`（§2.1 定时器例外口径）。
- **验收断言**：`'686 失败项退避自动重试'`——D2 后仍 failed_retryable（注入短退避）→ 定时器触发下一链 → 成功补发布入流并推进相似完成；无新 POST／重启／用户回页。

### F-06（688/1041/1068＋S-01｜无关画师完成可重锚当前流）

- **二审原话**：按事件核对轮次，却未与当前画师范围核对，A-only 页可被 B 的完成刷新并回顶。
- **改前原文摘录**：`**核对**＝按事件里的 artistId, roundId 调 GET…`（无画师集合判据）。
- **改后原文摘录**：`**画师范围判据（F-06）**＝完成事件的 artistId 必须属于当前页画师集合（WaterfallPage 当前 selected 画师）——不属于则直接忽略：不 GET、不刷新、不回顶、不登记去重表；落点＝WaterfallPage.vue 的 similarity-complete 处理器 handleSimilarityComplete（事件进入核对前的第一判据）`。
- **落在方案哪一行**：`m5-plan.md:566`（§2.6 核对前置判据）；`m5-plan.md:768`（§6 1068 行断言）。
- **验收断言**：`tests/e2e/waterfall/cluster.spec.js::'1068 无关画师完成不重锚'`——A-only 页收 B 完成事件后无 GET／refresh／回顶，顺序与锚点不变。

### F-07（752/753/761｜DPY 真实账号事实无提供方）

- **二审原话**：要求逐账号计算并禁止无供货装配，且无承接批次；正常右键路径只有注入替身能完成。
- **改前原文摘录**：`逐账号成功事实缺口（§5.1）`；`无承接批次；需用户裁决或新来源`（去向悬空）。
- **改后原文摘录**：`逐账号真实成败 **本批不交付**——依赖点＝accountBoundaryOf({ artistId, platform, accountUid, anchorPostedAt }) -> { ok, reason? } 注入缝（§2.2，无缺省）；承接批次未定，去向＝用户裁决/新来源（§5.2）`；§5.2 行改 `无既有承接批次（B06—B12 计划未含）；**该能力本批不交付**，去向＝用户裁决或新来源——不得写成已具备`。
- **落在方案哪一行**：`m5-plan.md:29/30/38`（§1 752/753/761 行）；`m5-plan.md:683`（§5 依赖表行）；`m5-plan.md:713–715`（§5.1 行）；`m5-plan.md:726`（§5.2 唯一去向登记）。
- **验收断言**：`rg -n "本批不交付" artifacts/B05/m5-plan.md` 命中上述各行；生产链在提供方未注入时不装配（§2.2 第 5 步「必须注入、无缺省」维持）。

### F-08（753-02＋S-03｜失败目标重提同时重算成功目标）

- **二审原话**：失败重试仍按全部勾选展开，混合成败后不能仅从本次失败结果发起可验证的重试。
- **改前原文摘录**：`7. **重试**：失败 target 由用户再次右键提交（新 computation）；不建独立重试端点、不构造撤销。`
- **改后原文摘录**：`失败集合重试契约（F-08）：重试输入＝「本次失败集合」而非全部勾选——产生点＝getComputation(retryOf) 读 018 dpy_target 终态行（status='partial'/'failed' 的键）；消费点＝mark 展开步骤 3 的收窄分支；混合成败时成功 target 零重算（accountBoundaryOf 不再收到该键）、失败 target 独立补算`；`mark` 签名增可选 `retryOf`，POST body 增 `{ retryOf, confirmed:true }` 形态。
- **落在方案哪一行**：`m5-plan.md:394–395`（§2.2 签名）；`m5-plan.md:404`（步骤 3 收窄）；`m5-plan.md:408–409`（步骤 7＋契约行）；`m5-plan.md:423`（§2.3 POST 行）；`m5-plan.md:758`（§6 753 断言）；`m5-plan.md:776`（§7 选择行）。
- **验收断言**：`'753 重试只算失败目标'`——C1 A 成功/B 失败 → `retryOf:C1` 新 computation 只含 B；`accountBoundaryOf` 不再收到 A、A marker 不变；空失败集合 → 400 `no_failed_targets`。

### F-09（688/1041/1068＋S-05｜扩员快照与最终簇提交之间失去全画师范围）

- **二审原话**：未规定扩员到最终提交期间对独立发布或完成投影的约束；交错断言只覆盖一种交错。
- **改前原文摘录**：`settle 后先扩员再完成：roundSettledOf 首次为 true 时，对 cardsOf(artistId)…增量入成员…随后重算 planPairs`（单次扩员语义）。
- **改后原文摘录**：`扩员→提交固定点（F-09）：settle 后扩员不是一次快照——「cardsOf 读集合→ensureRoundPages→重算 planPairs→executor 落账→完成判定」为一轮；completeRound 提交前重读 cardsOf，相对本轮扩员起点又出现新发布页（含等待期独立轮的迟到发布）时回到扩员再来一轮，直至一轮窗口内集合不再增长（固定点）才 completeRound；最终成员＝最后一次扩员集合，扩员到最终提交期间无页丢失。`
- **落在方案哪一行**：`m5-plan.md:272–275`（§2.1 固定点）；`m5-plan.md:288`（WF/VIEW 单轮读说明）；`m5-plan.md:747`（§6 新增 `676-反交错` 行）。
- **验收断言**：`tests/integration/waterfall/cluster-order.test.js::'676 反向交错终局全画师簇'`——S1 扩员窗口内 C2 发布 Z → 固定点重读再扩员 → 最终簇与真实 view 含 Z。

### F-10（C03/C10｜组合根构造顺序互为前置）

- **二审原话**：同时要求 crawl 先构造 engine 并供相似域使用，又要求相似域先供 engine 的 pairs、onCrawlSettled；缺少使依赖单向的构造契约。
- **改前原文摘录**：`src/server/wiring/similarity.js（由 main.js 调用）先构造唯一 SIM/EXEC，再装配 pairs…；src/server/wiring/crawl.js 把它交给 createEngine`；main.js 行 `按序调用 wiring/crawl.js→wiring/similarity.js→wiring/http.js`。
- **改后原文摘录**：`wiring/crawl.js 分两阶段导出——createCrawlFoundation(db, { clock }) 只构造 crawl repository／rounds 与 M5 追加只读导出…；…createSimilarityDomain…构造…pairs…，**onCrawlSettled 由本层持有＝runner.runPending 的绑定引用**；createCrawlEngine({ foundation, pairs, onCrawlSettled }) 第二阶段构造 scheduler/…/engine/drain/rescan-execution…依赖方向唯一：相似域→crawl 数据层只读导出，crawl 引擎→相似域注入…禁止用延迟绑定／运行时再取绕向。`
- **落在方案哪一行**：`m5-plan.md:455`（§2.4 调用入口段）；`m5-plan.md:629–631`（§4 main/crawl/similarity 三行）；`m5-plan.md:693`（§5 步骤 6）；`m5-plan.md:106–107`（§2.1 wiring 注释）；`m5-plan.md:798`（§8 表态）。
- **验收断言**：§4 wiring 三行与 §2.4 契约一致（单一顺序 foundation→相似域→crawl 引擎→http）；全文无「延迟绑定／运行时再取」绕向表述。

### F-11（C09｜getMarker 导出无生产读者）

- **二审原话**：新增导出，生产 markerOf 实由 listMarkers 供货；仅用作原文定位及零调用断言，没有生产调用方。
- **改前原文摘录**：`getMarker({ artistId, platform }) -> { boundaryWorkId } | null`
- **改后原文摘录**：该导出行已删除；`**755 唯一定义**…唯一读面＝listMarkers（F-11：getMarker 导出已删除——生产唯一读面＝listMarkers 供 applyBoundary 的 markerOf 注入）`；§1/§6 的 755 行定义位置改指 `listMarkers` 注释，零调用断言随导出一并删除。
- **落在方案哪一行**：`m5-plan.md:369–376`（§2.2 定义段）；`m5-plan.md:32`（§1 755 行）；`m5-plan.md:760`（§6 755 行）。
- **验收断言**：`rg -n "^getMarker" artifacts/B05/m5-plan.md` 0 命中；`rg -n "getMarker" artifacts/B05/m5-plan.md` 仅剩三处「已删除」说明（§1/§2.2/§6）。

### F-12（684-01＋S-04｜并簇事件可生成错误组数）

- **二审原话**：用新 id 累加显示的组数；二合一也会增加一次，信号缺少区分两个旧簇被替换与新增独立簇的信息。
- **改前原文摘录**：`已发现组数/真实进度按本次 clusterId +1（同一 clusterId 重复事件不重复计数）`。
- **改后原文摘录**：group 载荷增 `clusterCount`——`clusterCount＝本次演进后本轮当前簇集合大小——由 buildClusters 结果重算的唯一组数来源，禁止对事件累加计数，F-12`；A01 显示直接消费该值。
- **落在方案哪一行**：`m5-plan.md:238–239`（§2.1 载荷）；`m5-plan.md:424`（§2.3 载荷）；`m5-plan.md:564`（§2.6 显示）；`m5-plan.md:750`（§6 断言）。
- **验收断言**：`'684 并簇组数从簇集合重算'`——A/B、C/D 两簇后 B×C 合并 → 事件 `clusterCount=1`（非累加得出的 3）。

### F-13（755-01｜GM-092 手动刷新端未接到补扫候选）

- **二审原话**：可验链从已入队开始，唯一具名提交为 /api/crawl/rescan；单用手动刷新未证明会提交缓存补扫。
- **改前原文摘录**：`②手动刷新后的缓存补扫——同一 queue.submit→requestDrain→同一 submitCandidate。`（无提交点）
- **改后原文摘录**：`②手动刷新后的缓存补扫（F-13 提交点落名）——POST /api/waterfall/refresh（既有刷新入口）返回前，对勾选画师经组合根注入的 submitCacheRescan(artistIds)（内部逐画师 queue.submit，合并既有 queued/running 项）提交缓存补扫并 kick 同一 requestDrain（P2 同门）→重扫链 executeRescanEntry→同一 submitCandidate——单用手动刷新即可走通该链，不依赖 POST /api/crawl/rescan。`
- **落在方案哪一行**：`m5-plan.md:373–376`（§2.2 路径②）；`m5-plan.md:623`（§4 waterfall/routes 行）；`m5-plan.md:760`（§6 755 断言）。
- **验收断言**：`'755 补扫路径不读边界'` 变体②——真实 `POST /api/waterfall/refresh`（不调 `/api/crawl/rescan`）→ 队列出现该项 → 经同一链进入候选；crawl 侧 `listMarkers` 零调用。

### F-14（756-01＋S-06｜mixed 的普通新作被误判定为合格补回）

- **二审原话**：用轮类型加未发布过来放行，无法在同一 mixed 轮内区分日常新作和真实漏抓。
- **改前原文摘录**：`补回/漏抓事实：该作品在 full-rescan/mixed 轮（补扫）取得 released/partial_released，且此前未在更早轮 released；取自 010 的 crawl_round.kind＋crawl_work.release_state`
- **改后原文摘录**：`补回/漏抓事实（F-14 区分判据）：该作品在 full-rescan/mixed 轮（补扫）取得 released/partial_released，且该作品在更早轮已有 candidate/gate_pending 登记行（更早轮见过但未发布＝真实漏抓）；首次登记即发生在补扫轮内的新发布作品＝日常新作，recoveryOf=false、不入补回集合；事实源＝010 的 crawl_round.kind＋crawl_work 全历史行（按 workId 最早登记轮 vs 发布轮）`
- **落在方案哪一行**：`m5-plan.md:319–322`（§2.1 WF/REPO `recoveryOf`）；`m5-plan.md:761`（§6 756 反例断言）。
- **验收断言**：`'756 mixed 日常新作不入补回'`——mixed 轮内新发布 N（无更早轮登记）`recoveryOf=false` 不获突破；同轮 H（早轮登记未发布）`recoveryOf=true` 获突破。

### F-15（C07｜页面的预拆仍晚于实测超限）

- **二审原话**：以新增长成超限文件为拆分触发条件，548 B 余量还要容纳两处接线；同批完成不足以把判据变成施工前按边界预拆。
- **改前原文摘录**：`新增代码使实测超 20000 B 时按预写边界拆分：确认框装配拆 dpy-confirm.js、相似订阅与重排接线拆 similarity-subscribe.js，拆分随新增同批完成`
- **改后原文摘录**：`本批任何新增接线前先按功能边界预拆（F-15）：①DPY 确认装配拆 src/web/waterfall/dpy-confirm.js（确认框开合与 markDpy 编排，预估 1,600 B）；②相似完成订阅与重锚接线经既有新文件 similarity-subscribe.js＋similarity-model.js 承载（宿主只留事件绑定行）；预拆与本批接线同批第一步完成，拆后宿主预估 ≤18,500 B。「新增代码使实测超 20000 B 时再拆」的触发条件删除`
- **落在方案哪一行**：`m5-plan.md:669`（§4 预拆段）；`m5-plan.md:640`（§4 WaterfallPage 行）；`m5-plan.md:788`（§7 前端 API 拆分行）。
- **验收断言**：施工顺序断言——`dpy-confirm.js` 拆分先于 WaterfallPage 任何新增接线（§5 内部顺序施工时按此执行；split 后各文件 ≤20000 B）。

### F-16（C04/C10｜配对计划模块另持实时封面读取职责）

- **二审原话**：要求纯计划模块的 coverStatesOfPair 在判定时点取 B06 两端现态；当前签名没有供纯页对投影消费的事实输入，域接口职责混在同一文件。
- **改前原文摘录**：`SIM/PAIR…——coverStatesOfPair（:108）＝本模块内的原地扩展…不另建模块、不设第二配对实现。`
- **改后原文摘录**：`页对两端现态与作品级现态的唯一读面＝**SIM/COVER**（src/server/similarity/cover-state.js，F-16）：createCoverStateReader({ factsOf, normalizePair }) 导出 coverStatesOfPair…与 coverStatesOf({ workIds })…——与 factsOf 同一 @B06 封面获取链事实源…页对输入经 SIM/PAIR:normalizePair 同一无序规范化（只消费其导出签名）…唯一消费方＝gates 形态 2 条件②，经组合根注入、gates 不 import B06／pairing 内部`；SIM/PAIR 头注释回归三纯函数。
- **落在方案哪一行**：`m5-plan.md:130`（§2.1 读面定义）；`m5-plan.md:160`（SIM/PAIR 头注释）；`m5-plan.md:597–598`（§4 pairing／cover-state 两行）；`m5-plan.md:7/798`（缩写表与 §8 表态）。
- **验收断言**：§4 两行职责各一句话可述；`pairing.js` 无 I/O 读面（纯函数三导出）；`cover-state.js` 只经注入消费 factsOf＋normalizePair 签名；gates 不 import B06／pairing 内部。

## 2 汇总表

| 编号 | 闭合方式 a/b | 落点行 | 验收断言 | 若为 b 则依赖批次 |
|---|---|---|---|---|
| F-01 | a | 125–129／743／725 | `'681 标注一致'` | — |
| F-02 | a | 221–223／276／522／746 | `'683 建轮即求值'` | —（执行段本体随 @B06 既有归属） |
| F-03 | b | 21/23/24/25／706–710／523 | `[待依赖 @B06]` 归属标注＋接缝签名 | @B06（依赖点＝`factsOf`／`coverStatesOf`／`coverStatesOfPair`，签名 §2.1） |
| F-04 | a | 218／424／564／571／750／755 | `'684 建轮即建零组状态'`／`'689 错过事件重连取完成事实'` | —（A01 渲染维持 @B08 既有归属） |
| F-05 | a | 466／589／728／752／789／277 | `'686 失败项退避自动重试'` | — |
| F-06 | a | 566／768 | `'1068 无关画师完成不重锚'` | — |
| F-07 | b | 29/30/38／683／713–715／726 | `本批不交付`＋`accountBoundaryOf` 注入缝 | 无既有承接批次（B06—B12 未含）；去向＝用户裁决/新来源（§5.2） |
| F-08 | a | 394–395／404／408–409／423／758／776 | `'753 重试只算失败目标'` | — |
| F-09 | a | 272–275／288／747 | `'676 反向交错终局全画师簇'` | — |
| F-10 | a | 455／629–631／693／106–107／798 | §4 wiring 三行与 §2.4 契约一致；无延迟绑定绕向 | — |
| F-11 | a | 369–376／32／760 | `rg "^getMarker"` 0 命中；生产读面唯一＝`listMarkers` | — |
| F-12 | a | 238–239／424／564／750 | `'684 并簇组数从簇集合重算'` | — |
| F-13 | a | 373–376／623／760 | `'755 补扫路径不读边界'` 变体②（单用手动刷新走通全链） | — |
| F-14 | a | 319–322／761 | `'756 mixed 日常新作不入补回'` | — |
| F-15 | a | 669／640／788 | 预拆先于接线（拆后各文件 ≤20000 B） | — |
| F-16 | a | 130／160／597–598／7／798 | §4 两行职责单句可述；gates 不 import B06／pairing 内部 | — |

## 3 自检（最高要求第 2—5 项）

- **第 2 项（模块化）**：未违反——F-10/F-16 按单向构造与单一职责拆分职责（cover-state.js 新行、pairing 回归纯函数），F-15 改为施工前预拆，F-05 定时器为 §3 在案状态持有者，全部仍无 `extends`、各文件预估 ≤20000 B。
- **第 3 项（禁止补丁套补丁）**：未违反——全部缺项写回既有小节，未新增补充说明/附录/兼容层；F-11 是删除零读者导出而非补调用；F-05 用唯一登记定时器替代「等外部事件」旁路。
- **第 4 项（禁止给不存在的东西加判定）**：未违反——F-11 删除 `getMarker` 与零调用断言；F-07 明写「本批不交付、不得写成已具备」；F-01 的替代判据是可运行测试样例集，不是为不存在旧算法加等价校验。
- **第 5 项（必须留下良好的修改空间）**：未违反——组数唯一来源＝buildClusters 现集合、重试输入唯一＝018 失败 target 行、扩员收口唯一＝固定点协议、构造顺序唯一＝两阶段契约，同一事实无第二处权威表示。

AFTER_SHA=1773797a6ad86346a1fd22e8ddeec47fb19bc88b8642432bcf524f707083479d
BYTES=257799
LF=815
B05_M5_REMEDIATION_R2: DONE
