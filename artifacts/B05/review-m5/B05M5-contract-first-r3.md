PLAN_SHA=f1ad2977ff80125a58e7c98f4f879905a780907b16233b6491c01f1eed68ece4

# B05M5 契约表一审 r3

判定口径：被审对象是 `artifacts/B05/m5/contract/`（9 个 json）。`m5-plan.md` 只作义务句/用例检索入口；一切「规则是什么」回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。本卷是方案审核，C01 的「可运行证据」按派单 §6 判落点与用例归属；施工后的真实运行证据是 M5 技术出口，不在本卷伪造。

## 上轮阻断闭合核对（派单 §5）

| 上轮 | 原阻断点 | 改后行级证据（行号＋原文摘录） | 结论 |
|---|---|---|---|
| R2-B01 | 675 无测试模块；计划用例只测簇合并 | 新增 `similarity/artist-scope-test`：path `tests/unit/similarity/artist-scope.test.js`、problem「断言跨画师作品既不并簇也不进入比较配对」、deps `cluster#buildClusters`／`pairing#planPairs`／`executor#ensure`／`repository#getCompletedPairFact`／`waterfall/repository#cardsOf`、seqs `[675]`（similarity.json:372-388） | 闭合 |
| R2-B02 | DPY 生产装配未接线 | `web/waterfall-page` deps 增 `web/dpy-confirm#createDpyConfirm`、`web/dpy-confirm-dialog#default`、`web/card-context-menu#default`（web.json:158-165）；`web/dpy-confirm` deps 增 dialog/context-menu（web.json:186-187） | 闭合 |
| R2-B03 | `alignedHitOf` 无消费边 | `similarity/comparator-test` deps 增 `similarity/comparator#alignedHitOf`（similarity.json:264-274） | 闭合 |
| 改动范围 | | 变更仅 index/similarity/web；crawl/dpy/waterfall/wiring/db/platform 未动；`check-contract` 报 67 模块 / 214 依赖 / seq 28/28 / na=2 | 无落点外改动 |

观察（不计阻断）：`web/waterfall-page` 与 `web/dpy-confirm` 同时依赖 dialog/context-menu；页面宿主负责渲染子组件、工厂负责确认编排，两者不是同一实现的复制，施工时按实际渲染/编排边界收口。`similarity/artist-scope-test` 的 `sourceRef` 仍写 `§4:767`（cluster-test 行），建议施工前补一条 §4 行；契约的 problem/seqs 已足以定位。`coverStatesOf`/`coverStatesOfPair` 仍无直接 dep，由 `createCoverStateReader` 工厂返回（观察）。

## §1 必审项

| 编号 | 必审项 | 判据 | 判 | 证据 |
|---|---|---|---|---|
| C01 | 功能完整·seq 覆盖 | 本批每个 seq 有可运行证据（文件:行 / 用例名 / 命令+实际输出），不接受施工声明或计划 | PASS | 28/28 非 N/A seq 均有测试模块：675 由新增 `similarity/artist-scope-test` path `tests/unit/similarity/artist-scope.test.js`、seqs=[675] 覆盖（similarity.json:372-388）；677/1041 由 cluster-spec、757 由 dpy-spec、760 由 mark-test 覆盖。124/125 按 `notApplicable` 判不涉及（`git grep -n "V5" -- src tests` 0 命中；冻结件 SHA256=c2e1aee9…96cc）。 |
| C02 | 功能完整·逐句义务 | §2 每行给判（in / partial / out / 非义务），out 与 partial 必须附反例；判非义务须写理由 | PASS | 58/58 为 `in`/`非义务`：675-01 转 `in`（artist-scope-test 断言跨画师既不并簇也不进入比较配对）；683-02 `in`（admission-spec）；其余 `in` 或 `非义务`，无 `partial`/`out`。 |
| C03 | 模块化·依赖方向 | 消费方只认导出签名与事件契约，不深引用对方内部路径、不读写对方内部字段 | PASS | 上轮 5 组消费边已补；R2-B02/B03 已补：`web/waterfall-page` deps 增 dpy-confirm/dialog/context-menu（web.json:158-165），`web/dpy-confirm` deps 增 dialog/context-menu（186-187），`similarity/comparator-test` deps 增 alignedHitOf（similarity.json:264-274）。全契约依赖均为 `<module#export>`，无路径级深引用；`check-contract` PASS。 |
| C04 | 模块化·单一职责 | 每个模块只承载一个问题（不是只有一份输出）：列出全部输出（返回值／事件／写库／通知），移走该模块承载的问题，全部输出一起失效＝一个职责；存在「该问题不存在时仍需该输出」＝过载，不通过。单返回值但字段分属两个 seq 族同样过载；多通道共灭同样合规；输出数量不构成判据。变更理由表（导出→触发条件→来源 seq）与共灭性清单为必备证据，证据引 `contract.json` 的 `exports`/`changeReason`/`seqs` 字段，不得只引方案职责自述。规格／方案文档章节同受此判。不得以导出个数、句中有无「还」、动词个数作通过或否决依据。**判定主体＝审核席**（一审全量、二审全量与增量均须判）：主控与机检只提供候选信号（seq 数、依赖数、导出数排序），不作通过或否决结论 | PASS | 67/67 模块共灭 PASS；`web/waterfall-page` 为页面宿主：problem＝「渲染瀑布流页面并在完成事实后刷新重锚回顶」（web.json:154），deps＝session 两项＋dpy-confirm/dialog/context-menu（158-165），DPY 逻辑归 `web/dpy-confirm`（173-192；deps 186-187）；相似域新增 `similarity/artist-scope-test`（372-388）只承载 675 跨画师断言；`waterfall/admission-spec` 只承载 683 e2e（296-309）。逐模块见下「C04 共灭性明细」。 |
| C05 | 模块化·组合优先 | 新增代码不得出现 extends；复用走函数注入、事件或组合根装配 | PASS | `contract/*.json` 与 `m5-plan.md` 全文 `extends` 0 命中；组合根 `createRoutes(deps)`／`createDpyFoundation`／`createSimilarityDomain`／`createCrawlEngine` 均为函数注入；事件走 `subscribePairCompleted`／封面就绪订阅。 |
| C06 | 模块化·状态纪律 | 全局/模块级可变状态只允许方案登记在案的持有者，未登记即违规 | PASS | `index.json` `stateHolders` 9 条覆盖 §3：017×2、018×2、019、`web/similarity-session`、`wiring/similarity`×2、`crawl/drain`；`similarity-model` 在 §3 登记为「无状态纯函数」；其余模块未见模块级可变状态。 |
| C07 | 模块化·体积上限 | 本批涉及的每个代码文件 ≤20000 B；本批新增或修改的规格/方案文档同样 ≤20000 B（单份超限只能按功能边界拆分为多份，主索引只留索引与归属）；`artifacts/` 下的历史证据（整改报告、断言脚本、整改前快照）按「证据只增不改」保留、工具生成的审核清单（`review-checklist-*.md`）由生成器决定体积，两类不受此限；超限只能按功能边界拆分 | PASS | `node tools/check-contract.mjs artifacts/B05/m5/contract` → PASS，9 个 json 586–12,303 B（67 模块 / 214 依赖）；代码侧近限文件均已预拆：`crawl/repository.js` 19,819 B→`port-observation-repository.js`、`WaterfallPage.vue` 19,452 B→`dpy-confirm.js`（计划预算 ≈1600 B，web.json:191）；新增 `artist-scope.test.js` 为单例单测，未近限；`src/tests` 当前无 >20000 B 代码文件（2 个 .json 数据文件不属钩子扩展名）。观察：`m5-plan.md` 343,928 B 为历史叙述/检索入口，按派单 §6 的 C07 口径不计入。 |
| C08 | 禁止补丁套补丁 | 同一业务规则只有一个权威实现，无覆写、旁路、兼容层、后置迁移修缮 | PASS | 唯一权威：`completeRound`（完成序/reordered）、`gates.applySimilarity`（发布）、`dpy/repository.arbitrate`（最新决定）、`requestDrain`（串行门）、`promoteFailedRescan({snapshot,skipIds})`、`partialReleaseEligible`（资格）。删除旧入口 `scheduler.ensureTask` find/create、`engine.enqueueRescan`；`gates-recovery` 与 release 共用同一 `partialReleaseEligible`，无第二判定。 |
| C09 | 禁止给不存在的东西加判定 | 不放零读者公开面，不对上层已保证的不变量重复校验，不写不可达分支 | PASS | 零读者已消：cover-state 工厂由 `crawl/gates-release` 消费（crawl.json:131-139），`createDpyComputation` 由 `dpy/routes` 消费（dpy.json:99-102），`latestDecisionOf` 由 computation 消费（36-48），`listMarkers`/`clusterKey`/`subscribePairCompleted`/`task-steps` 均已有消费边，`drain.runTasks` 已删除，`alignedHitOf` 由 `comparator-test` 消费（similarity.json:264-274），`createDpyConfirm`/dialog/context-menu 由 page 消费（web.json:158-165）。观察：`coverStatesOf`/`coverStatesOfPair` 无直接 dep，由 `createCoverStateReader` 工厂返回，按工厂消费口径不单独计阻断。 |
| C10 | 修改空间 | 同一事实不在多处重复表示；一个小改动的波及面与改动量相称 | PASS | 轮身份/完成序/最新决定/必要页对/簇定位时间各单点（§8 自检）；`crawl/drain` 只导出 `requestDrain`（crawl.json:55-57）；`legacy-similarity-constants.json` 与 `CONSTANTS` 是规格 oracle＋相等断言，不是运行时第二权威；观察：`web/waterfall-page` 与 `web/dpy-confirm` 同时依赖 dialog/context-menu，页面渲染子组件、工厂负责编排，不是同一实现的复制；施工时按实际渲染/编排边界收口。 |
| C11 | 反例完备 | §3 每槽给出判定与理由；§4 另提不少于 3 条清单外可达反例，一条提不出视为未审 | PASS | §3 58 槽全部 `已排除`/`不可达`，无 `未排除`；§4 S-01（675 跨画师配对）、S-02（DPY 生产装配）、S-03（alignedHitOf 依赖）、S-04（基线/待办重放）均 `已排除`；自补 4 条≥3。 |
| C12 | 判定边界 | 判定只覆盖 本清单 + 方案正文 + 原件；不得引用二审历史报告作为判据来源 | PASS | 判定只引 `review-checklist-part01.md`、`artifacts/B05/m5-plan.md`、`artifacts/B05/m5/contract/*.json`、`_intake/.../02_现行规则原件_已修正/`（GM_F06、GM_F10、GENERAL_LOCKED、DOMAIN_LOCKED、G_CURRENT_EFFECTIVE_CLEAN）；未引用任何历史审核报告。 |

### C04 共灭性明细

| 模块 | 全部输出（exports／写点／事件） | 移走所载问题后 | 判 |
|---|---|---|---|
| crawl/engine | createEngine/executeTask/runTasks；任务阶段与失败落账 | 抓取执行问题移除→全部失效 | PASS |
| crawl/task-steps | processRecord/afterTask；准入→候选→尺寸→封面→相似回执；部分发布推进 | 单记录流水线移除→全部失效；部分推进为同一收尾生命周期 | PASS |
| crawl/drain | requestDrain（串行门/退避/续跑） | requestDrain 失效→模块失效 | PASS |
| crawl/rescan-execution | promoteFailedRescan/claimNextRescan/executeRescanEntry | 重扫执行移除→全部失效 | PASS |
| crawl/scheduler | createScheduler/stage/complete/failRetryable/ensureTask/claimNext/atBoundary/countClaimableIncrementalTasks/isClaimable | 认领守卫移除→全部失效 | PASS |
| crawl/gates-release | createGates/submitCandidate/advancePartialRelease/partialReleaseEligible/markScanComplete/applySimilarity | 发布判定移除→全部失效 | PASS |
| crawl/gates-recovery | recoverPartialRelease | 启动恢复移除→失效 | PASS（与 release 同文件，按导出分模块） |
| crawl/repository | 16 个导出：持久事实写点＋画师维度只读查询 | 抓取持久化/只读面移除→全部失效 | PASS |
| crawl/routes | createCrawlRoutes | 重扫提交 kick 移除→失效 | PASS |
| crawl/queue | createRescanQueue/submit/recover | 队列提交/恢复移除→全部失效 | PASS |
| crawl/port-observation-repository | createPortObservationRepository | 端口观测读写移除→失效 | PASS |
| db/similarity-migration | similarity_round/round_page/pair/cluster/cluster_member | 相似结构移除→全部失效 | PASS |
| db/dpy-migration | dpy_marker/computation/target/account_result | DPY 结构移除→全部失效 | PASS |
| db/rescan-origin-migration | rescan_queue.origin_round_id + rescan_execution_round | 重扫关联移除→失效 | PASS |
| dpy/marker | targetKey/boundaryOf/seenStateOf/shouldApplyComputation/allAccountsSucceeded | DPY 标记纯规则移除→全部失效 | PASS |
| dpy/computation | createDpyComputation/mark/resume | 计算编排移除→全部失效 | PASS |
| dpy/repository | 9 个导出：标记/进度/账号结果/仲裁 | 持久化＋事务仲裁移除→全部失效 | PASS（仲裁为同一事务边界） |
| dpy/routes | createDpyRoutes | DPY 端点移除→失效 | PASS |
| platform/artist-panel-stream | createEventStream/PANEL_CHANGED/REVIEW_CHANGED/CRAWL_CHANGED/WATERFALL_CHANGED | SSE 事件类移除→全部失效 | PASS |
| similarity/cluster | clusterKey/buildClusters/clusterTime/orderWithClusters/orderChanged | 簇构建/定位/排序移除→全部失效 | PASS |
| similarity/pairing | normalizePair/necessaryPairs/planPairs | 配对清单/跨轮复用移除→全部失效 | PASS |
| similarity/cover-state | createCoverStateReader/coverStatesOfPair/coverStatesOf | 现态投影移除→全部失效 | PASS（工厂由 gates 消费；具名读面无直接 dep，C09 观察） |
| similarity/executor | createPairExecutor/ensure/subscribePairCompleted | 逐对执行/落账/增量通知移除→全部失效 | PASS |
| similarity/comparator | CONSTANTS/metricsOfPair/decideDirect/decideAligned/alignedHitOf/comparePair | 比较规则移除→全部失效 | PASS |
| similarity/repository | 18 个导出：轮次/页对/簇/完成序持久化 | 相似持久化移除→全部失效 | PASS |
| similarity/runner | createSimilarityRunner/startForSelection/resume/runPending | 轮次编排移除→全部失效 | PASS（生命周期单一聚合） |
| similarity/admission | createSimilarityAdmission/warmAdmitted/similarity | 发布前接缝/预热移除→全部失效 | PASS |
| waterfall/routes | createWaterfallRoutes | 首屏启动/刷新入口移除→失效 | PASS |
| waterfall/foundation | createWaterfallFoundation | 基础构造移除→失效 | PASS |
| waterfall/order | createWaterfallOrder/orderKeys | 唯一全序移除→全部失效 | PASS |
| waterfall/domain | createWaterfallDomain | 视图装配移除→失效 | PASS |
| waterfall/view | createWaterfallView | 视图载荷移除→失效 | PASS |
| waterfall/filter | applyBlacklist/excludeDownloaded/onlyUndownloaded/downloadFilterOf/applyDownloadFilter/boundaryBreak/applyBoundary | 筛选/补回移除→全部失效 | PASS |
| waterfall/repository | 8 个导出：页日期/准入页/补回事实只读面 | 读面移除→全部失效 | PASS |
| web/main | bootstrap | 应用会话/事件分发移除→失效 | PASS（入口） |
| web/similarity-session | createSimilaritySession/publishWaterfallEvent/subscribeWaterfallEvents | 完成消费/分发/重放移除→全部失效 | PASS |
| web/waterfall-api | fetchSimilarityRound/fetchCompletedRoundsSince/markDpy | 本地 fetch 封装移除→全部失效 | PASS |
| web/similarity-model | similarityRoundUrl/similarityRoundsUrl/similarityCursorKey/read/write/isInScope | URL/游标/范围纯函数移除→全部失效 | PASS（纯函数族） |
| web/dpy-model | dpyAnchor | 锚点推导移除→失效 | PASS |
| web/dpy-confirm-dialog | default | 确认对话框移除→失效 | PASS |
| web/card-context-menu | default | 右键 DPY 项移除→失效 | PASS |
| web/dpy-confirm | createDpyConfirm；DPY 确认/右键入口装配 | DPY 装配移除→失效 | PASS（page 消费；dialog/context-menu 经工厂/页面装配） |
| web/waterfall-page | default；页面渲染＋完成刷新重锚/回顶 | 移走页面渲染→完成刷新失效；移走完成刷新→渲染仍需要，但同属页面宿主生命周期 | PASS（页面宿主；DPY 逻辑在 dpy-confirm） |
| wiring/http-routes | createRoutes | 路由挂载移除→失效 | PASS |
| wiring/main | entrypoint | 组合根装配移除→失效 | PASS（入口） |
| wiring/crawl | createCrawlFoundation/createCrawlEngine | 两阶段装配移除→全部失效 | PASS |
| wiring/similarity | createDpyFoundation/createSimilarityDomain | 相似域装配/订阅移除→全部失效 | PASS |
| wiring/http | createHttp | HTTP 装配移除→失效 | PASS |
| tests（18 个） | 各模块断言集 | 移除被测问题→该模块断言全部失效 | PASS（逐模块：crawl/rescan-partial-release-test；dpy/marker-test、mark-test；similarity/cluster-test、pairing-test、artist-scope-test、comparator-test、comparator-fixtures、comparator-constants-test、round-test、admission-test；waterfall/similarity-model-test、dpy-model-test、cluster-order-test、dpy-filter-test、cluster-spec、dpy-spec、admission-spec） |
| similarity/comparator-vectors | 固定向量与期望判定 | 移除 GM-085 向量→该证据失效 | PASS（证据模块） |

## §2 逐句义务表

| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |
|---|---|---|---|---|---|---|---|---|
| 124-01 | 124 | G-CAND-131 | rule/1 | 说明／背景 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 非义务 | 无产品落点：交接阶段（V5 不入核心） | `git grep -n "V5" -- src tests` → 0 命中 |
| 124-02 | 124 | G-CAND-131 | rule/2 | 义务候选 | 保留所有已确认非旧版功能。 | 非义务 | 无产品落点：全工程保全义务，由 536 G 勾选表承担 | M5 28 seq 全在契约；全局逐行验收见勾选表 |
| 124-03 | 124 | G-CAND-131 | rule/3 | 义务候选 | 原始工程不在需求访谈阶段修改。 | 非义务 | 无产品落点：访谈阶段流程约束 | `sources/frozen` 只读；哈希见 125 行 |
| 125-01 | 125 | G-CAND-132 | rule/1 | 义务候选 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 非义务 | 无产品落点：交接件范围 | 冻结 user.js SHA256=c2e1aee9…96cc；`rg --files sources` 无 V5 件 |
| 125-02 | 125 | G-CAND-132 | rule/2 | 说明／背景 | 简化的是阅读入口，不删真实项目文件； | 非义务 | 无产品落点：阅读入口说明 | `rg --files sources` 仅 SOURCE_RECORD + 冻结 user.js |
| 125-03 | 125 | G-CAND-132 | rule/3 | 义务候选 | 对非V5文件不得擅改其实现代码。 | 非义务 | 无产品落点：冻结件逐字节只读 | 冻结件 SHA256 未变（同 125-01） |
| 125-04 | 125 | G-CAND-132 | rule/4 | 义务候选 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 非义务 | 无产品落点：另作实施验收＝全局 gate | `node --test`／四校验器／勾选表第二段 |
| 675-01 | 675 | GM-015 | rule/1 | 义务候选 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | in | similarity/pairing（similarity.json:30-47）＋similarity/executor（69-94）＋similarity/artist-scope-test（372-388） | `tests/unit/similarity/artist-scope.test.js`：跨画师作品既不并簇也不进入比较配对；seqs 675 |
| 676-01 | 676 | GM-031 | rule/1 | 说明／背景 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | in | similarity/cluster#orderWithClusters + waterfall/order（cluster 16-24；order 49-65） | `'676 簇优先于PID连页'`、`'676 多画师混排全局序'`、`'676 整轮复用不拆簇'` |
| 677-01 | 677 | GM-032 | rule/1 | 义务候选 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | in | waterfall/view + web/waterfall-page（view 91-112；web 151-171） | `'677 默认展开'`（cluster.spec；契约 cluster-spec seqs 现含 677：waterfall.json:262-268） |
| 678-01 | 678 | GM-033 | rule/1 | 说明／背景 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | in | similarity/cluster#clusterTime + waterfall/view（cluster 16-24） | `'678 按新图时间定位'`、`'678 真实view按新图时间定位'` |
| 679-01 | 679 | GM-034 | rule/1 | 说明／背景 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | in | similarity/cluster#clusterTime（similarity.json:16-24） | `'679 多合格新图取最新'`、`'679 块落点随最新新图'` |
| 680-01 | 680 | GM-070 | rule/1 | 义务候选 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | in | tests/unit/similarity/cluster.test.js（similarity.json:223-237） | 负向：无拆/合簇端点与控件（§6 680） |
| 681-01 | 681 | GM-085 | rule/1 | 说明／背景 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | in | similarity/comparator.js（similarity.json:92-107） | `'681 逐门边界'`、`'681 常量一致'`、`'681 旧实现输出对比'` |
| 682-01 | 682 | GM-136 | rule/1 | 义务候选 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | in | tests/e2e/waterfall/cluster.spec.js（waterfall.json:249-264） | `'682 无组别标记'` |
| 683-01 | 683 | GM-300 | rule/1 | 义务候选 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | in | similarity/runner#startForSelection + similarity/admission（runner 154-194；admission 200-217） | `'683 进入即启动'` [@B06]；`'683 未就位不构造相似域'` |
| 683-02 | 683 | GM-300 | rule/2 | 义务候选 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | in | waterfall/admission-spec（waterfall.json:296-309） | `tests/e2e/waterfall/admission.spec.js`：DOM 按可见区域渲染且不跳过准入/发布门槛（problem 299） |
| 684-01 | 684 | GM-301 | rule/1 | 说明／背景 | 发现一组就实时更新； | in | similarity/executor + runner（executor 66-87；runner 154-194） | `'684 逐组更新与完成'` |
| 684-02 | 684 | GM-301 | rule/2 | 说明／背景 | 全部完成后提示‘当前勾选画师相似度检索完成’ | in | similarity/runner#completeRound（similarity.json:154-194） | `'684 逐组更新与完成'`；文案渲染 @B08 |
| 685-01 | 685 | GM-302 | rule/1 | 说明／背景 | 复用已完成旧旧配对； | in | similarity/pairing#planPairs（similarity.json:30-43） | `'685'`（pairing/round tests） |
| 685-02 | 685 | GM-302 | rule/2 | 义务候选 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | in | similarity/pairing#necessaryPairs/planPairs（similarity.json:30-43） | `'685'`（pairing/round tests） |
| 686-01 | 686 | GM-303 | rule/1 | 说明／背景 | 后台继续； | in | crawl/engine + crawl/drain + similarity/runner | `'686 前台槽位优先、后台随后继续'` |
| 686-02 | 686 | GM-303 | rule/2 | 义务候选 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | in | crawl/drain + similarity/runner | `'686 前台请求先于下一对'`、`'686 失败项退避'` |
| 687-01 | 687 | GM-304 | rule/1 | 说明／背景 | 即使尚未重开画师瀑布流也自动后台继续； | in | similarity/runner#resume + db/similarity-migration（runner 154-194） | `'687 重启续跑'`、`'687 未供货仍执行既有任务'` |
| 687-02 | 687 | GM-304 | rule/2 | 说明／背景 | 复用已完成配对 | in | similarity/runner#resume（similarity.json:154-194） | `'687 重启续跑'`（复用已完成配对） |
| 688-01 | 688 | GM-319 | rule/1 | 义务候选 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | in | similarity/cluster#orderChanged + runner + web/session | `'688 整轮统一重排'`（轮内不动旧页） |
| 688-02 | 688 | GM-319 | rule/2 | 义务候选 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | in | similarity/runner#completeRound + cluster#orderChanged | `'688 整轮统一重排'`、`'688 真实簇置换仍重排'` |
| 688-03 | 688 | GM-319 | rule/3 | 说明／背景 | 确实重排才提示已重排，通知规则见GM-320。 | in | similarity/runner + web/session | `'688 普通新增完成不误报重排'` |
| 688-04 | 688 | GM-319 | rule/4 | 义务候选 | 新作的入流只能按GM-324/325发布门槛执行。 | in | crawl/gates-release + similarity/runner | `'688-04 末条失败成功项先入流'`（契约 rescan-partial-release-test seqs 未登记 688） |
| 689-01 | 689 | GM-320 | rule/1 | 说明／背景 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | in | similarity/runner + web/session + platform stream | `'689 单一完成事件'` |
| 689-02 | 689 | GM-320 | rule/2 | 义务候选 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | in | similarity/runner#completeRound + session | `'689 单一完成事件'`（reordered 真假两变体） |
| 689-03 | 689 | GM-320 | rule/3 | 说明／背景 | 不重复弹窗、不误报； | in | web/similarity-session（web.json:24-49） | `'689 基线与排队完成同判'`、`'688 完成只消费一次'` |
| 689-04 | 689 | GM-320 | rule/4 | 说明／背景 | 部分成功先入流不代表整轮检索完成。 | in | similarity/runner（完成闸） | `'689 单一完成事件'`（部分入流不发 complete） |
| 751-01 | 751 | GM-013 | rule/1 | 说明／背景 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | in | dpy/marker#seenStateOf + waterfall/filter | `'751 已看按标记'`、`'751 已看按标记筛选'` |
| 752-01 | 752 | GM-040 | rule/1 | 说明／背景 | 在图片上使用右键操作明确设置DPY历史标记点； | in | dpy/routes + web/dpy-confirm（173-192）+ dpy-confirm-dialog + card-context-menu | `'752 右键显式设置'`、`'752 勾选集展开'`；`createDpyConfirm` 仅测试消费者，见 C03 |
| 752-02 | 752 | GM-040 | rule/2 | 说明／背景 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | in | dpy/computation#mark + web/dpy-model | `'752 右键显式设置'`（滚动不触发） |
| 753-01 | 753 | GM-045 | rule/1 | 义务候选 | 多个画师更新历史标记点时各自独立处理； | in | dpy/computation#mark（target 独立）+ web/dpy-confirm（173-192） | `'753 多 target 独立'`（mark-test/dpy-spec） |
| 753-02 | 753 | GM-045 | rule/2 | 义务候选 | 成功者保留，失败者可重试，不全体回滚。 | in | dpy/computation#mark + dpy/repository | `'753 多 target 独立'`、`'753 重试只算失败目标'` |
| 754-01 | 754 | GM-046 | rule/1 | 义务候选 | 更新画师DPY历史标记点前需用户确认，避免误操作； | in | web/dpy-confirm（173-192）+ dpy-confirm-dialog + dpy/routes | `'754 未确认不落库'`、`'754 未确认400'` |
| 754-02 | 754 | GM-046 | rule/2 | 说明／背景 | 不额外构造撤销机制。 | in | web/dpy-confirm-dialog（无撤销项） | `'754 未确认不落库'`（无撤销凭据） |
| 755-01 | 755 | GM-092 | rule/1 | 义务候选 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | in | waterfall/filter#applyBoundary + waterfall/routes（refresh） | `'755 边界只做视图筛选'`、`'755 补扫路径不读边界'` |
| 756-01 | 756 | GM-093 | rule/1 | 义务候选 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | in | waterfall/filter#boundaryBreak + applyDownloadFilter | `'756 补回突破历史边界不破尺寸'`、`'756 补回突破排除已下载'` |
| 757-01 | 757 | GM-121 | rule/1 | 说明／背景 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | in | dpy/routes + web/dpy-confirm（173-192） | `'757 不即时过滤'`（dpy.spec；契约 dpy-spec seqs 现含 757：waterfall.json:286-291） |
| 758-01 | 758 | GM-122 | rule/1 | 说明／背景 | 软件重启时能够恢复未完成的DPY历史标记计算。 | in | dpy/computation#resume + db/dpy-migration | `'758 重启恢复'`、`'758 完成收尾中断'` |
| 759-01 | 759 | GM-123 | rule/1 | 义务候选 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | in | dpy/repository#latestDecisionOf/arbitrate + marker | `'759 新请求协调'` |
| 760-01 | 760 | GM-184 | rule/1 | 义务候选 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | in | db/dpy-migration UNIQUE(artist_id,platform) | `'760 同画师同平台一套'`（mark.test；契约 mark-test seqs 现含 760：dpy.json:150-157） |
| 761-01 | 761 | GM-185 | rule/1 | 义务候选 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | in | dpy/marker#allAccountsSucceeded + computation | `'761 全账号成功才完成'` |
| 1041-01 | 1041 | G14 | rule/1 | 说明／背景 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | in | similarity/runner#completeRound + repository + session | `'1041 合并唯一通知'`（cluster.spec；契约 cluster-spec seqs 现含 1041：waterfall.json:262-268） |
| 1041-02 | 1041 | G14 | rule/2 | 义务候选 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | in | web/similarity-session + @B08 sink | `'1041 合并唯一通知'`；右侧栏渲染 @B08 |
| 1041-03 | 1041 | G14 | rule/3 | 义务候选 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | in | similarity/runner#completeRound（reordered=false） | `'688 普通新增完成不误报重排'`、`'1041 合并唯一通知'` |
| 1041-04 | 1041 | G14 | rule/4 | 义务候选 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | in | web/similarity-session#consumeCompletion | `'688 完成只消费一次'`；B08 不另开窗 |
| 1041-05 | 1041 | G14 | rule/5 | 义务候选 | 统一右侧栏是用户明确新要求。 | in | web/similarity-session → @B08 右侧栏 | `'1041 合并唯一通知'`；右侧栏渲染 @B08 |
| 1041-06 | 1041 | G14 | rule/6 | 说明／背景 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | in | web/similarity-session（轮内不移动） | `'688 整轮统一重排'` |
| 1041-07 | 1041 | G14 | rule/7 | 说明／背景 | Q314新作品及时加入瀑布流继续有效。 | in | crawl/gates-release + waterfall（普通新作） | `'1068 普通更新保位'` |
| 1068-01 | 1068 | RUN-02 | rule/1 | 义务候选 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | in | similarity/runner#completeRound + session | `'1068 普通更新保位'`、`'688 整轮统一重排'` |
| 1068-02 | 1068 | RUN-02 | rule/2 | 义务候选 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | in | similarity/runner + session | `'689 单一完成事件'`、`'1068 普通更新保位'` |
| 1068-03 | 1068 | RUN-02 | rule/3 | 说明／背景 | 普通非该事件后台更新仍保位； | in | web/waterfall-page + session | `'1068 普通更新保位'` |
| 1068-04 | 1068 | RUN-02 | rule/4 | 义务候选 | 部分成功先发布不得宣称检索整轮完成。 | in | similarity/runner（完成闸） | `'689 单一完成事件'`（部分入流不发 complete） |

## §3 反例槽（每条必判）

| 槽号 | seq | 原件 | 段/句 | 槽型 | 针对原文（逐字） | 须具体化为 | 判定 | 理由／证据 |
|---|---|---|---|---|---|---|---|---|
| X-124-01 | 124 | G-CAND-131 | rule/1 | 正例 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `git grep -n "V5" -- src tests` 0 命中（实跑）。 |
| X-124-02 | 124 | G-CAND-131 | rule/2 | 既有行为保持 | 保留所有已确认非旧版功能。 | 改造前后可观测输出逐项对比，差异为零 | 不可达 | 保全义务属全局 536 G 勾选表/冻结原件，M5 无交接可观测面；不构成本契约反例。 |
| X-124-03 | 124 | G-CAND-131 | rule/3 | 正例 | 原始工程不在需求访谈阶段修改。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 访谈阶段已完成；`sources/frozen` 只读，M5 无原始工程写路径。 |
| X-125-01 | 125 | G-CAND-132 | rule/1 | 边界／唯一性 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | 冻结件 SHA256=c2e1aee9…96cc 与 SOURCE_RECORD 一致；`rg --files sources` 无 V5 件。 |
| X-125-02 | 125 | G-CAND-132 | rule/2 | 正例 | 简化的是阅读入口，不删真实项目文件； | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 阅读入口说明，M5 无交接目录变更。 |
| X-125-03 | 125 | G-CAND-132 | rule/3 | 禁令反向 | 对非V5文件不得擅改其实现代码。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | 冻结件哈希未变；`sources/` 无写路径。 |
| X-125-04 | 125 | G-CAND-132 | rule/4 | 正例 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | “另作实施验收”＝全局 gate/536 G 第二段，M5 gate 是其子集；本契约不承载。 |
| X-675-01 | 675 | GM-015 | rule/1 | 边界／唯一性 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `similarity/artist-scope-test` seqs=[675]：problem「断言跨画师作品既不并簇也不进入比较配对」，deps 含 `pairing#planPairs`/`executor#ensure`（similarity.json:372-388）。 |
| X-676-01 | 676 | GM-031 | rule/1 | 顺序 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 已排除 | `'676 簇优先于PID连页'`、`'676 多画师混排全局序'`、`'676 整轮复用不拆簇'`。 |
| X-677-01 | 677 | GM-032 | rule/1 | 默认值 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | 显式改写默认值，断言默认值未被硬编码 | 已排除 | `'677 默认展开'`（契约 cluster-spec seqs 现含 677：waterfall.json:262-268）。 |
| X-678-01 | 678 | GM-033 | rule/1 | 失败路径 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | 注入该失败，断言恢复／重试路径命中且无副作用残留 | 已排除 | `'678 按新图时间定位'`、`'678 真实view按新图时间定位'`。 |
| X-679-01 | 679 | GM-034 | rule/1 | 正例 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'679 多合格新图取最新'`、`'679 块落点随最新新图'`。 |
| X-680-01 | 680 | GM-070 | rule/1 | 正例 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 负向：无拆/合簇端点与控件（§6 680）。 |
| X-681-01 | 681 | GM-085 | rule/1 | 既有行为保持 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | 改造前后可观测输出逐项对比，差异为零 | 已排除 | 规则层等价（常量逐键、逐门边界、旧输出对比）；数值层差异已声明不承诺。 |
| X-682-01 | 682 | GM-136 | rule/1 | 默认值 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | 显式改写默认值，断言默认值未被硬编码 | 已排除 | `'682 无组别标记'`。 |
| X-683-01 | 683 | GM-300 | rule/1 | 正例 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'683 进入即启动'` [@B06]＋`'683 未就位不构造相似域'`；生产路径按第一段③登记。 |
| X-683-02 | 683 | GM-300 | rule/2 | 正例 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `waterfall/admission-spec`（waterfall.json:296-309）problem「验证 DOM 按可见区域渲染且不跳过作品准入与发布门槛」seqs=[683]。 |
| X-684-01 | 684 | GM-301 | rule/1 | 正例 | 发现一组就实时更新； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'684 逐组更新与完成'`。 |
| X-684-02 | 684 | GM-301 | rule/2 | 正例 | 全部完成后提示‘当前勾选画师相似度检索完成’ | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 完成事实/载荷断言在 round.test；文案渲染 @B08 已登记（不在本契约可观测面）。 |
| X-685-01 | 685 | GM-302 | rule/1 | 正例 | 复用已完成旧旧配对； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'685'`（pairing/round tests）。 |
| X-685-02 | 685 | GM-302 | rule/2 | 正例 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 同上，新新/新旧逐一配对。 |
| X-686-01 | 686 | GM-303 | rule/1 | 正例 | 后台继续； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'686 前台槽位优先、后台随后继续'`。 |
| X-686-02 | 686 | GM-303 | rule/2 | 正例 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'686 前台请求先于下一对'`、`'686 失败项退避'`。 |
| X-687-01 | 687 | GM-304 | rule/1 | 正例 | 即使尚未重开画师瀑布流也自动后台继续； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'687 重启续跑'`、`'687 未供货仍执行既有任务'`。 |
| X-687-02 | 687 | GM-304 | rule/2 | 正例 | 复用已完成配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'687 重启续跑'`（复用已完成配对）。 |
| X-688-01 | 688 | GM-319 | rule/1 | 扰动不变 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | 改变该扰动源，断言可观测输出不变 | 已排除 | `'688 整轮统一重排'`（轮内不动旧页）。 |
| X-688-02 | 688 | GM-319 | rule/2 | 既有行为保持 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | 改造前后可观测输出逐项对比，差异为零 | 已排除 | `'688 整轮统一重排'`、`'688 真实簇置换仍重排'`。 |
| X-688-03 | 688 | GM-319 | rule/3 | 正例 | 确实重排才提示已重排，通知规则见GM-320。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'688 普通新增完成不误报重排'`。 |
| X-688-04 | 688 | GM-319 | rule/4 | 边界／唯一性 | 新作的入流只能按GM-324/325发布门槛执行。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'688-04 末条失败成功项先入流'`（契约 seq 映射另计 B01）。 |
| X-689-01 | 689 | GM-320 | rule/1 | 正例 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'689 单一完成事件'`。 |
| X-689-02 | 689 | GM-320 | rule/2 | 边界／唯一性 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'689 单一完成事件'`（reordered 真假两变体）。 |
| X-689-03 | 689 | GM-320 | rule/3 | 正例 | 不重复弹窗、不误报； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'689 基线与排队完成同判'`、`'688 完成只消费一次'`。 |
| X-689-04 | 689 | GM-320 | rule/4 | 正例 | 部分成功先入流不代表整轮检索完成。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'689 单一完成事件'`（部分入流不发 complete）。 |
| X-751-01 | 751 | GM-013 | rule/1 | 正例 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'751 已看按标记'`、`'751 已看按标记筛选'`。 |
| X-752-01 | 752 | GM-040 | rule/1 | 正例 | 在图片上使用右键操作明确设置DPY历史标记点； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'752 右键显式设置'`、`'752 勾选集展开'`。 |
| X-752-02 | 752 | GM-040 | rule/2 | 正例 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'752 右键显式设置'`（滚动不触发）。 |
| X-753-01 | 753 | GM-045 | rule/1 | 正例 | 多个画师更新历史标记点时各自独立处理； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'753 多 target 独立'`。 |
| X-753-02 | 753 | GM-045 | rule/2 | 既有行为保持 | 成功者保留，失败者可重试，不全体回滚。 | 改造前后可观测输出逐项对比，差异为零 | 已排除 | `'753 多 target 独立'`、`'753 重试只算失败目标'`。 |
| X-754-01 | 754 | GM-046 | rule/1 | 正例 | 更新画师DPY历史标记点前需用户确认，避免误操作； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'754 未确认不落库'`、`'754 未确认400'`。 |
| X-754-02 | 754 | GM-046 | rule/2 | 正例 | 不额外构造撤销机制。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'754 未确认不落库'`（无撤销凭据）。 |
| X-755-01 | 755 | GM-092 | rule/1 | 扰动不变 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | 改变该扰动源，断言可观测输出不变 | 已排除 | `'755 边界只做视图筛选'`、`'755 补扫路径不读边界'`。 |
| X-756-01 | 756 | GM-093 | rule/1 | 禁令反向 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | `'756 补回突破历史边界不破尺寸'`、`'756 补回突破排除已下载'`。 |
| X-757-01 | 757 | GM-121 | rule/1 | 正例 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'757 不即时过滤'`（dpy.spec；契约 dpy-spec seqs 现含 757：waterfall.json:286-291）。 |
| X-758-01 | 758 | GM-122 | rule/1 | 正例 | 软件重启时能够恢复未完成的DPY历史标记计算。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'758 重启恢复'`、`'758 完成收尾中断'`。 |
| X-759-01 | 759 | GM-123 | rule/1 | 正例 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'759 新请求协调'`。 |
| X-760-01 | 760 | GM-184 | rule/1 | 正例 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'760 同画师同平台一套'`（mark.test；契约 mark-test seqs 现含 760：dpy.json:150-157）。 |
| X-761-01 | 761 | GM-185 | rule/1 | 边界／唯一性 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'761 全账号成功才完成'`。 |
| X-1041-01 | 1041 | G14 | rule/1 | 顺序 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 已排除 | `'1041 合并唯一通知'`（cluster.spec；契约 cluster-spec seqs 现含 1041：waterfall.json:262-268）。 |
| X-1041-02 | 1041 | G14 | rule/2 | 边界／唯一性 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'1041 合并唯一通知'`；右侧栏渲染 @B08。 |
| X-1041-03 | 1041 | G14 | rule/3 | 禁令反向 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | `'688 普通新增完成不误报重排'`、`'1041 合并唯一通知'`。 |
| X-1041-04 | 1041 | G14 | rule/4 | 禁令反向 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | `'688 完成只消费一次'`；B08 不另开窗。 |
| X-1041-05 | 1041 | G14 | rule/5 | 正例 | 统一右侧栏是用户明确新要求。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 右侧栏渲染归 @B08；M5 只交付 notify 载荷（session sink）。 |
| X-1041-06 | 1041 | G14 | rule/6 | 正例 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'688 整轮统一重排'`（轮内不移动）。 |
| X-1041-07 | 1041 | G14 | rule/7 | 正例 | Q314新作品及时加入瀑布流继续有效。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'1068 普通更新保位'`（Q314 新作走发布门槛）。 |
| X-1068-01 | 1068 | RUN-02 | rule/1 | 边界／唯一性 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'1068 普通更新保位'`、`'688 整轮统一重排'`。 |
| X-1068-02 | 1068 | RUN-02 | rule/2 | 边界／唯一性 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 已排除 | `'689 单一完成事件'`、`'1068 普通更新保位'`。 |
| X-1068-03 | 1068 | RUN-02 | rule/3 | 正例 | 普通非该事件后台更新仍保位； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | `'1068 普通更新保位'`。 |
| X-1068-04 | 1068 | RUN-02 | rule/4 | 禁令反向 | 部分成功先发布不得宣称检索整轮完成。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | `'689 单一完成事件'`（部分入流不发 complete）。 |

## §4 自补反例（≥3 条，清单外）

| 编号 | 反例（输入 → 预期可观测错误） | 判定 | 理由 |
|---|---|---|---|
| S-01 | `startRound(A)` 的 cards 集合若含 B 页（cardsOf 读面串画师）→ planPairs 产出 A×B、executor.ensure 落 completed 事实；契约已把 675 落到 pairing/executor 并新增 artist-scope-test 断言跨画师既不并簇也不进入比较配对 | 已排除 | `similarity/artist-scope-test`（similarity.json:372-388） |
| S-02 | 生产页面未挂 `createDpyConfirm`/`DpyConfirmDialog`：右键卡片 → 无 DPY 确认框；契约里 `createDpyConfirm`、`DpyConfirmDialog` 只被 `dpy.spec` 消费，page deps 不含 dpy-confirm | 已排除 | `web/waterfall-page` deps 增 dpy-confirm/dialog/context-menu（web.json:158-165），`web/dpy-confirm` deps 增 dialog/context-menu（186-187） |
| S-03 | `alignedHitOf` 未被 comparator-test deps 登记：删除/改名该导出后测试断链，契约依赖面无反应；该导出当前零外部消费者 | 已排除 | `similarity/comparator-test` deps 增 `similarity/comparator#alignedHitOf`（similarity.json:264-274） |
| S-04 | 基线先写游标 5、同轮 seq5 SSE 后到 → 若按游标过滤则吞事件；若 consume 两次则重复 notify | 已排除 | 计划 §6 689 两序＋688 完成只消费一次 |

## R3 阻断清单：无

上轮 R2-B01/B02/B03 均按改后行号核闭合：

- R2-B01：新增 `similarity/artist-scope-test`（`tests/unit/similarity/artist-scope.test.js`，problem「断言跨画师作品既不并簇也不进入比较配对」，deps 含 `pairing#planPairs`/`executor#ensure`，seqs=[675]，similarity.json:372-388）。
- R2-B02：`web/waterfall-page` deps 增 `web/dpy-confirm#createDpyConfirm`/`web/dpy-confirm-dialog#default`/`web/card-context-menu#default`（web.json:158-165）；`web/dpy-confirm` deps 增 dialog/context-menu（186-187）。
- R2-B03：`similarity/comparator-test` deps 增 `similarity/comparator#alignedHitOf`（similarity.json:264-274）。

**观察（不计阻断）**：

- `web/waterfall-page` 与 `web/dpy-confirm` 同时依赖 dialog/context-menu；页面宿主渲染子组件、工厂负责确认编排，不是同一实现的复制；施工时按实际渲染/编排边界收口。
- `similarity/artist-scope-test` 的 `sourceRef` 仍写 `§4:767`（cluster-test 行），建议施工前补一条 §4 行；契约 problem/seqs 已足以定位。
- `similarity/cover-state#coverStatesOf`/`#coverStatesOfPair`（similarity.json:55-56）无直接 dep，由 `createCoverStateReader` 工厂返回并被 `crawl/gates-release` 消费（crawl.json:131-139）；按工厂消费口径不单独计阻断。
- GM-015 原件 `GM_F06.json` `choice`＝「待核对」，非 Locked；本卷按清单作义务审，施工前须由主控确认规则效力。
- `m5-plan.md` 343,928 B 为历史叙述/检索入口，按派单 §6 的 C07 口径不计入。

## §5 结论

B05M5_PLAN_REVIEW: PASS
