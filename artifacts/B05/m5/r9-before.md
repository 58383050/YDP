# B05 M5 方案（薄规格）

> 骨架由主控机检生成（来源 `D:\tmp\b05-m5-obligations.md`）。执行方在此基础上**逐节补写**：§1 只允许改写「落点文件/函数」与「归属」两列，其余列不得改动；每写完一节立即写盘（落盘纪律见派单 §0）。

## §1 范围与 seq 归属表

缩写对照：`SIM/CLUS`=src/server/similarity/cluster.js、`SIM/PAIR`=src/server/similarity/pairing.js、`SIM/COVER`=src/server/similarity/cover-state.js、`SIM/REPO`=src/server/similarity/repository.js、`SIM/RUN`=src/server/similarity/runner.js、`SIM/ADMIT`=src/server/similarity/admission.js、`SIM/CMP`=src/server/similarity/comparator.js、`DPY/MK`=src/server/dpy/marker.js、`DPY/REPO`=src/server/dpy/repository.js、`DPY/COMP`=src/server/dpy/computation.js、`WF/VIEW`=src/server/waterfall/view.js、`WF/FLT`=src/server/waterfall/filter.js、`WF/REPO`=src/server/waterfall/repository.js、`B02/admission`=src/server/platform/works（B04 准入）、`MIG017/018`=src/server/db/migrations/017_similarity.sql／018_dpy.sql、`T/U`＝tests/unit/、`T/I`＝tests/integration/、`T/E`＝tests/e2e/（域子目录随域：similarity／dpy／waterfall）；`WW/WM`、`WW/WP`、`AP/CM`、`DPY/RT` 停用，涉改行写全路径。

| seq | 义务指针 | 落点文件/函数 | 归属 |
|---|---|---|---|
| 124 | G-CAND-131（3 段） | 无产品实现落点；理由＝`git grep -n "V5" -- src tests` 0 命中，`sources/` 只有冻结 user.js | 不涉及 |
| 125 | G-CAND-132（3 段） | 无产品实现落点；理由＝本仓无 V5 专属文件或 V5 说明可交接，冻结原件不是 V5 专属实现 | 不涉及 |
| 675 | GM-015（2 段） | `SIM/CLUS:buildClusters`（输入按 `artistId` 隔离——扩员供给＝`cardsOf` 既有画师维度读面贯通到成员；成员身份＝页 `{workId,pageKey}`；成员的新旧身份只取 `similarity_round_page.qualified_new`，按建轮序口径判定（§2.1）） | 交付 |
| 676 | GM-031（2 段） | `SIM/CLUS:orderWithClusters` ← `WF/VIEW:sortedCards`（簇只读面＝`SIM/REPO:getLatestCompletedRound(artistId)`＋`listClusters(roundId)`；所有簇都按块输出，无合格新图的簇按原锚点保连续，见 §2 WF/VIEW 增量） | 交付 |
| 677 | GM-032（2 段） | `SIM/CLUS:buildClusters`（展开态无开关） ← `src/web/waterfall/WaterfallPage.vue`（默认展开渲染，无展开控件） | 交付 |
| 678 | GM-033（2 段） | `SIM/CLUS:clusterTime`（定位键＝`similarity_round_page.qualified_new=1` 的页的权威 `postedAt`，经 `WF/VIEW:postedAtOf`；`pair_origin` 不参与新旧判定） ← `orderWithClusters` | 交付 |
| 679 | GM-034（2 段） | `SIM/CLUS:clusterTime`（多个 `qualified_new=1` 的页取最新） ← `orderWithClusters` | 交付 |
| 680 | GM-070（2 段） | 负向缺席：无拆/合簇端点与组件；证据走 `tests/unit/similarity/cluster.test.js` 反例 | 交付 |
| 681 | GM-085（2 段） | `SIM/RUN:runPending()`：`metricsOfPair`／`comparePair` 经 `SIM/EXEC` 构造显式注入、无缺省；算法＝§2.1 `comparePair` 段复用规格（`artifacts/B05/m5/legacy-similarity-spec.md`）的 direct／aligned 级联 AND 门与固定阈值常量（pHash 是四道门之一、非唯一判据），无用户阈值 | 交付（负向段＋注入缝＋规格复用契约＋本批算法落码：`comparator.js`＋`CONSTANTS`＋判定纯函数＋七项等价判据）；真实封面字节整链执行归 685/686 的 @B06 段 |
| 682 | GM-136（2 段） | 负向缺席：无组别标记；证据走 `tests/e2e/waterfall/cluster.spec.js` 反例 | 交付 |
| 683 | GM-300（2 段） | `SIM/RUN:startForSelection`（GET 首屏即建轮契约，不待滚动；生产入口随 coverProvider 就位启用）＋发布前相似接缝 `SIM/ADMIT`（§2.4，读 `admittedPagesOf` 跨平台全集＝已准入未发布＋既有已发布）；封面事实 **[待依赖 @B06]**（依赖点＝`factsOf` 页事实与 `coverStatesOf`／`coverStatesOfPair` 现态投影，签名见 §2.1；本方案只承诺接缝与编排，不承诺生产执行器已具备） | partial——本批交付＝接口签名＋装配契约＋测试替身证据（未就位时组合根不构造相似域，可运行）；生产路径（coverProvider 就位后首次 GET 建轮与逐对检索）[待依赖 @B06]（§5.1） |
| 684 | GM-301（2 段） | `SIM/RUN:runPending` 经唯一 `SIM/EXEC` 执行器逐对落账并即发 group 信号；簇物化协议（逐组演进＋完成物化，§2.1，零 pending 也投影）；settle 闸＋最终成员扩展 → 唯一 `completeRound`；完成提示渲染待 B08 | 待依赖 @B06（执行段）／@B08（渲染）；执行段缺口（§5.1） |
| 685 | GM-302（2 段） | `SIM/PAIR:planPairs({ cards, previousFacts })`（cards 由 `SIM/RUN:listRoundPages` 注入，含扩员增量）＋`SIM/REPO:listPairFacts(roundId)`（当轮）＋`SIM/REPO:listCompletedPairFacts(artistId)`（跨轮 completed）；逐对真实比值 **[待依赖 @B06]**（依赖点同 683 行，执行段见 §5.1） | 交付（配对清单段）；逐对真实比值缺口 [待依赖 @B06]（§5.1） |
| 686 | GM-303（2 段） | `SIM/RUN:runPending`（§2.5 资源边界与对间让位；不阻塞前台）；真实后台执行 **[待依赖 @B06]**（依赖点同 683 行） | 交付（资源边界契约）；执行段缺口 [待依赖 @B06]（§5.1） |
| 687 | GM-304（2 段） | `SIM/RUN:resume`（只恢复 `running` 轮，成员取 017 冻结页快照；该画师该所属轮 settle 后沿同一扩展协议补齐最终成员，完成物化形成本轮簇）＋ `MIG017:similarity_round`；pending 真实重算 **[待依赖 @B06]**（依赖点同 683 行） | 交付（状态/恢复段）；pending 重算缺口 [待依赖 @B06]（§5.1） |
| 688 | GM-319（2 段） | `SIM/CLUS:orderChanged` ＋ `SIM/RUN:completeRound`（排序事实由 `SIM/RUN:orderOf` 注入；reordered 按最终成员已落账簇计算）→ `src/web/waterfall/similarity-session.js`／`WaterfallPage.vue` 一次性重排（§2.6） | 交付（信号＋消费段）；触发重排的真实簇结果缺口（§5.1） |
| 689 | GM-320（2 段） | `WATERFALL_CHANGED(kind='similarity-complete', roundId, reordered)`＋前端按事件 `roundId` 查不可变完成事实并按持久游标 `completedSeq` 一次性消费；跨断线按 `completedSeq` 游标经 `GET /similarity/rounds` 补取未读轮（F-05，§2.6）；文案渲染待 B08 | 待依赖 @B08；reordered 真实值缺口（§5.1） |
| 751 | GM-013（2 段） | `DPY/MK:seenStateOf`（只读持久标记，不自动写已看；输入＝卡片与边界作品同平台日期，生产消费方＝`WF/FLT:applyBoundary`） | 交付 |
| 752 | GM-040（2 段） | `src/web/waterfall/CardContextMenu.vue` 新增 DPY 项 → `src/web/waterfall/DpyConfirmDialog.vue` 确认 → `POST /api/waterfall/dpy/mark`（只提交锚点，服务端按勾选集展开逐画师/平台，§2.2）；逐账号真实成败 **本批不交付**——依赖点＝承接方导出 `accountBoundaryOf({ artistId, platform, accountUid, anchorPostedAt })`（返回值形状见 §2.2 步骤 5；单独模块，唯一注入 DPY/COMP，无缺省；提供方缺席时路由仍挂载并返回类型化 503（R7-03））；无既有承接批次，去向＝用户裁决/新来源（§5.2） | 部分交付（确认／展开／边界值段）；逐账号成功事实缺口＝本批不交付，端到端不判已交付（§5.1／§5.2） |
| 753 | GM-045（2 段） | `DPY/COMP:mark`（target 间独立，成功保留、失败可重提、不全体回滚；返回 `{computationId, decisionSeq, results}` 供失败集合重试，§2.2）；逐账号事实同 752 行＝本批不交付（依赖点与去向见 §5.2） | 部分交付（独立段）；逐账号事实缺口＝本批不交付，端到端不判已交付（§5.1／§5.2） |
| 754 | GM-046（2 段） | `src/web/waterfall/DpyConfirmDialog.vue` 显式确认；无撤销端点 | 交付 |
| 755 | GM-092（2 段） | 唯一定义与归属＝§2.2 `DPY/REPO:listMarkers` 注释（F-11：`getMarker` 导出已删除，本行只引用、不重述边界码/归属；归属＝本批视图筛选＋refresh 入口、@B04 既有补扫执行，@B06 封面供货不改变本归属）；本批落点＝`WF/FLT:applyBoundary`＋756 `boundaryBreak`；补扫进入候选的两条路径（B04 既有 rescan＋手动刷新 `submitCacheRescan`，§2.2/F-13）都不读 marker | 交付（视图筛选段）；补扫段 @B04 既有 |
| 756 | GM-093（2 段） | `WF/FLT:boundaryBreak` ← `WF/FLT:applyDownloadFilter`（两下载谓词各自消费，突破只对合格补回）＋`WF/FLT:applyBoundary`（由 `WF/VIEW:sortedCards` 生产调用）；尺寸等硬准入仍 `B02/admission` 只读复用 | 交付 |
| 757 | GM-121（2 段） | `src/server/dpy/routes.js` 成功后不发瀑布流重建请求 | 交付 |
| 758 | GM-122（2 段） | `DPY/COMP:resume`（只续 running target）＋ `MIG018:dpy_computation`／`dpy_target`／`dpy_account_result` | 交付 |
| 759 | GM-123（2 段） | `DPY/REPO:latestDecisionOf`／`arbitrate`／`settleTarget`（按 decision_seq 仲裁、target 终态与 marker 生效同一事务）＋ `DPY/MK:shouldApplyComputation`（纯比较）＋ `DPY/COMP:resume` 同仲裁点 | 交付 |
| 760 | GM-184（2 段） | `MIG018:dpy_marker UNIQUE(artist_id, platform)` | 交付 |
| 761 | GM-185（2 段） | `DPY/MK:allAccountsSucceeded` ← `dpy_account_result` 的逐 target 账号结果（名单＝`identityRepo.listAccounts`，结果＝注入的 `accountBoundaryOf`，签名/返回值同 752 行）；逐账号真实成败同 752 行＝本批不交付（无既有承接批次，去向＝用户裁决/新来源，§5.2） | 部分交付（门槛段）；逐账号成功事实缺口＝本批不交付，端到端不判已交付（§5.1／§5.2） |
| 1041 | G14（1 段） | 随 688/689 同一信号与一次性消费链；完成动作与通知文本语义唯一权威＝§2.1 `completeRound`；右侧栏渲染待 B08 | 待依赖 @B08；真实簇结果缺口（§5.1） |
| 1068 | RUN-02（3 段） | 随 688/689；普通更新沿既有刷新链保锚点，整轮完成（含 reordered=false）一律刷新重锚；不另建第二套 | 待依赖 @B08；真实簇结果缺口（§5.1） |

## §2 接口契约

### 2.1 服务端新增 · 相似域

```js
// SIM/REPO
createSimilarityRepository(db, { clock })
startRound({ artistId, cards, relatedRoundId }) -> { roundId, status }
//   cards＝本轮冻结的已发布页集合（cardsOf 注入）；经 ensureRoundPages 逐页写 similarity_round_page：
//   qualified_new＝该画师不存在任何「建轮序早于本轮」（round_id 更小）且成员表含该页的轮次。
//   非交错时与「上一 completed 轮冻结集合」口径等价（该轮必是更早建轮轮次）；交错并发轮
//   （GM-326 独立轮可晚于本轮建轮）不算「此前」——避免先建轮终局扩员时把并发轮合法发布的
//   真实新页重判为旧、避免终局定位回退。
//   relatedRoundId＝建轮时刻该画师的相关抓取轮身份（relatedRoundOf 注入）；持久供完成判定与
//   重启恢复消费，不复制抓取轮状态机。
ensureRoundPages({ roundId, pages }) -> void
//   轮次页行的唯一写入实现：逐页写 similarity_round_page（页身份已存在则跳过，幂等）；
//   qualified_new 判定唯一实现（同 startRound 规则：不存在任何建轮序早于本轮且成员含该页的
//   轮次）；startRound 建轮与 runner 成员扩展共用，不另写第二份页行写入
getRoundById({ roundId, artistId }) -> { roundId, artistId, status, completedAt, completedSeq, reordered, clusters } | null
//   完成事件的不可变完成事实：按事件指定 roundId 读取，不以“当前最新轮”为核对前提；artistId 不符返回 null
getLatestRound(artistId) -> { roundId, artistId, status, completedAt, completedSeq, reordered, clusters } | null
//   消费方＝GET /api/waterfall/similarity/round（不含 roundId 时的现状查询；含 running 态；
//   同画师多轮并存时按 roundId 最大＝最近建轮）
getLatestCompletedRound(artistId) -> { roundId, completedAt, completedSeq } | null  // 只取 status='completed'；按 completedSeq 最大（完成序，唯一单调）取最新完成轮——同刻 completedAt 无法区分完成先后，completedAt 仅随行返回供展示；保证重复调用同一结果
listCompletedRoundsAfter(artistId, { afterCompletedSeq, limit }) -> { rounds, nextCompletedSeq }
//   跨断线补齐（F-05）的唯一读面：按 completedSeq 升序返回该画师 completedSeq > afterCompletedSeq
//   的 completed 轮（shape 同 getRoundById＋completedSeq）；limit≤50；nextCompletedSeq＝本页最大
//   completedSeq（无行时＝afterCompletedSeq）；只读 017，不建第二完成状态、不做服务端已读记录。
//   消费方＝GET /api/waterfall/similarity/rounds；缺省 afterCompletedSeq 时返回基线
//   { rounds: [], nextCompletedSeq: 当前最大 completedSeq }（首次加载不回放历史完成）。
listRoundPages(roundId) -> [{ workId, pageKey, qualifiedNew }]
//   轮次成员范围＝页身份＋新旧资格（建轮冻结＋相关轮 settle 后扩展增量）；不冻结 postedAt——无历史/恢复日期消费者，
//   clusterTime 的唯一日期口径＝WF/VIEW:postedAtOfSource 展示来源日期现读（见下 clusterTime），
//   不设第二套排序时间快照。消费方＝SIM/RUN 恢复、buildClusters；不读当前卡片表推断成员
listPairFacts(roundId) -> [{ workId, pageKey, peerWorkId, peerPageKey, pairResult, pairState, pairOrigin }]
//   消费方＝SIM/RUN 逐组物化与完成物化共用的当轮新完成＋复用页对事实（完成物化后接 orderChanged）：当轮新完成＝本函数，
//   复用＝planPairs.reused（previousFacts＝listCompletedPairFacts）；两源同链汇入，不新增事实行
listClusters(roundId) -> [{ id, artistId, anchor, members }]
//   anchor＝{ workId, pageKey }；members＝[{ workId, pageKey, qualifiedNew }]
//   簇不存定位时间：qualifiedNew 只取 similarity_round_page.qualified_new；pairOrigin 只表配对来源
listLiveClusters({ roundId }) -> [{ id, artistId, anchor, members }]
//   **运行时只读展示投影（R7-06／GM-301 发现一组就实时更新）**：成员＝本轮当前成员（冻结＋已入成员）∪
//   该轮已完成页对两端、且已发布的页（冻结成员不含的新发布页 N 由此进入），经同一 SIM/CLUS:buildClusters
//   纯函数求值——同一规则、不同输入范围，不是第二套构簇规则。
//   不写 017（不写 similarity_cluster、不改 similarity_round_page 成员），不参与完成判定，
//   不参与顺序判定。消费方唯一＝GET /api/waterfall/similarity/round（running 态）的 clusters 字段→A01 条目；
//   view 的卡片顺序不读本读面（GM-319 rule/1：逐组信号不移动已显示卡片），仍取 getLatestCompletedRound→listClusters。
//   listClusters 消费方：① WF/VIEW 排序前置（getLatestCompletedRound→listClusters）；② GET clusters 的 `completed` 态（分派唯一处见 §2.3）
listCompletedPairFacts(artistId) -> [{ workId, pageKey, peerWorkId, peerPageKey, pairResult, pairState, pairOrigin }]
//   该画师全部 completed 逐对事实（跨轮，含 admission 产生的 completed 事实）；消费方＝planPairs
getCompletedPairFact({ workId, pageKey, peerWorkId, peerPageKey }) -> PairFact | null
//   无序页对规范化后唯一查询；SIM/EXEC 复用的唯一命中面；listPairFailures({ workIds, necessaryPairs }) -> [{ workId, pageKey, peerWorkId, peerPageKey, reason }]＝给定作品集合内的终态失败行（仅 state='failed'，且同一次查询内联过滤：页对键 ∈ necessaryPairs＝本次传入的该组当前必要页对集合——无临时映射、不二次查询；唯一消费方＝gates 的【例外资格】(c)②形态 2——解码确定性的在案表示，现态绑定与必要对归属判据单点见 :566（必要对提供方＝admission 候选集合，[选择] 见 §7）；经组合根注入，不深引用本模块；行不携带尝试代次、不携带页对端点现态、不单独作为现态证据——页对两端现态不经本读面取得，唯一按页现态读面＝`coverStatesOfPair`（:108））
savePairFact({ artistId, roundId, workId, pageKey, peerWorkId, peerPageKey, pairResult, pairState, pairOrigin })
//   无序页对唯一；roundId 只记事实首次落账轮次（admission 产生的事实 roundId=null）；
//   pairOrigin ∈ {'new','reused','admission'}；pairState ∈ {'completed','failed'}；不接受同一页对的第二份事实（唯一约束）——failed 仅由 SIM/EXEC 在确定性终点落账（recordPairFailure({ artistId, roundId, 页对键, reason })，:115），后续成功同键更新为 completed；failed 行不携带尝试代次、新尝试开始时不失效不删除不改写为 pending——其证据资格只由判定时点现态＋当前必要页对归属决定（单一判据＝:566，读面＝:82 在案行＋:108 页级两端现态），reason 列登记见 §7；listCompletedPairFacts／getCompletedPairFact 只命中 completed
saveCluster({ roundId, artistId, anchor, members })
completeRound({ roundId, reordered })
//   同一次写入持久 completed_seq＝当时 similarity_round 全表 MAX(completed_seq)+1（完成序，唯一单调、持久恢复同态）——getLatestCompletedRound 的选轮赖据；017 结构（§3）
//   同一最终成员求值，簇投影分别为「完成前当前已生效簇投影」（getLatestCompletedRound→
//   listClusters；无完成轮＝[]）与「本轮最终簇投影」；只反映簇投影变化造成的实际顺序变化；
//   成员新增（扩员）不构成 reordered=true 的事实
//   **reordered 完整状态语义（唯一权威；GM-319 rule/2—3、G14 rule/1、RUN-02 rule/1—2 同指本段）**：
//   reordered＝orderChanged(beforeKeys, afterKeys)。完成动作不因 reordered=false 跳过——整轮真正完成
//   一律按本轮最终簇投影重算权威全序、整体替换该画师瀑布流顺序并重锚（回顶），满足「统一重排且
//   不保护当前滚动/观看锚点」；reordered=false 时权威全序与完成前相同（无可见位移），reordered=true
//   时产生实际置换。reordered 只决定唯一通知的文本：true→「相似度检索完成，瀑布流顺序已重排」；
//   false→仅「相似度检索完成」。不设第二份「是否刷新」开关，不以 reordered 决定是否回顶。

// 017 与 WF 的组合根装配（F-13 单向构造契约；数据方向唯一，防“组合根注入”隐含无签名参数）：
// 阶段 0 DPY 基础＝wiring/similarity.js#createDpyFoundation({ db, clock }) → { repository }（018 repository，供 markers 注入；先于瀑布流基础）。
// 阶段 A 瀑布流基础＝waterfall/foundation.js#createWaterfallFoundation({ db, identityRepo, crawlRepo, libraryRepo, adapterRegistry, dpyRepository, clock })
//   → { repository, orderProjection }；orderProjection＝waterfall/order.js#createWaterfallOrder（签名唯一权威＝§2.1 WF/ORDER；foundation 一次构造并持有
//   prefs＝createUiPrefs(db)、priority＝createPriorityResolver(db)、siteOriginOf＝adapterRegistry 既有导出、markers＝dpyRepository.listMarkers），先于相似域与 view 构造，orderKeys 由本层持有；
// 阶段 B 相似域＝wiring/similarity.js#createSimilarityDomain({ crawlFoundation, waterfallFoundation, dpyFoundation,
//   identityRepo, coverProvider, publish, clock }) → 构造 SIM/REPO → SIM/CMP → SIM/EXEC → SIM/ADMIT →
//   SIM/RUN({ repository, executor, publish, clock, warmAdmitted: admission.warmAdmitted,
//   cardsOf: waterfallFoundation.repository.cardsOf, orderOf: waterfallFoundation.orderProjection.orderKeys,
//   relatedRoundOf: crawl/repository.latestTaskRoundForArtist（M5 在 crawl 既有职责文件
//     追加的画师维度只读查询导出）；roundSettledOf: 组合根按 M5 追加的
//     roundHasUnsettledTasksForArtist／countPendingWorksForArtist／hasUnsettledRescanForArtistRound 组装的只读判定（三条件与关系；不调用
//     closeIfIdle、不用全轮计数 })。
// cardsOf/orderOf 是 runner 的瀑布流数据入参（cardsOf 同时供终局扩员的全画师已发布集合）；
// 构造顺序＝§2.4 调用入口段（F-13：瀑布流基础→相似域→视图→crawl 引擎；pairs／
// onCrawlSettled 由相似域持有并向下传递；相似域不接收、不引用 view）；
// 相关轮完成输入＝relatedRoundOf／roundSettledOf（全部只读注入）。runner 不 import WF/REPO、WF/VIEW，不读 waterfall/work 内部表。
// startRound 时冻结 cards（成员范围不再随发布变化）；建轮不存基准全序快照——完成重排只比较
// 同一最终成员在完成前后的两份 orderOf 实际全序，不设只写不读的审计列；
// completeRound 前用 orderOf({ artistId, 最终簇 }) 对同一最终成员求值完成前后两份实际全序，
// 调用 orderChanged(完成前实际全序, 完成后实际全序)——成员增长不算重排（判定契约见 runPending）。

// 681 比较器由组合根注入、无缺省实现；生产实现＝SIM/CMP（src/server/similarity/comparator.js），规则复用 GM-085 所指「现有综合质量、覆盖等算法」：
//   规格原件＝artifacts/B05/m5/legacy-similarity-spec.md，机读常量＝artifacts/B05/m5/legacy-similarity-constants.json；
//   provenance＝用户 2026-11-19 指令授权主控读取旧工程（D:/program files/tools/codex-yande-pixiv），只取定义/常量/判定顺序，不复制代码、不迁入文件。
//   综合质量＝级联 AND 门，无总分、无单一得分。指纹（32×32 归一化域，内存计算、不落第二份事实）：pixels＝灰度 resize 32×32（LANCZOS）的 1024 值；variance＝其总体方差（除 1024）；
//   phash＝32×32 灰度 8×8 二维 DCT（32 点余弦表）去直流后的 63 个系数、按中位数（`sorted(coeff[1:])[31]`）二值化的 **63 位**整数，位序＝系数遍历序（v 外 u 内）；
//   dhash＝灰度 resize 17×16（LANCZOS）逐行 left>right 的 256 位整数；colors＝RGB resize 16×16（LANCZOS）的 768 字节。
//   direct（无对齐）按序逐门 AND，任一不满足即不相似：任一侧 variance<100 → ph≤10 → dh=bits/256≤0.20 → corr(32×32 pixels)≥0.94 → color=mean(|Δ|)/(768×255)≤0.12；
//   命中产出 { phash_distance, edge_difference=dh, correlation, color_difference, algorithm:'preview-phash-structure-v1' }。
//   aligned（direct 未命中才走，双向 a→b／b→a 任一命中即返回）：19 个窗口（s∈{28,30,32} × 偏移集合 {0,(32-s)/2,32-s} 作用于 x、y 的笛卡尔积：3×3、3×3、1×1）；
//   每窗口 resize 17×16（LANCZOS）算 256 位 dHash 描述子、每向按汉明升序取前 2、描述子距离≤62、初值 corr≥0.75；
//   细化 (1,2)→(0.5,1)→(0.25,1)（取相关最大者）、严格门 corr≥0.965、结构门 edge=bits/256≤0.18、颜色门按 (s/2,x/2,y/2) 重采样 color≤0.08；最终选中的 source/window 写入 metrics.aligned（source/window 度量位置，coverage 由 alignedHitOf 派生、不预存）；
//   命中度量 { algorithm:'preview-aligned-content-v1', correlation, edge_difference, color_difference, phash_distance, source:'a'|'b', window:[x,y,s,s] }。
//   `alignedHitOf(metrics) -> { hit:boolean, alignment:{ source, window, coverage:(s/32)^2 } | null }`——对齐命中的唯一具名导出结构：hit 为判定位，window 为窗口位置，coverage＝(s/32)^2；未命中 alignment=null。
//   metricsOfPair(coverA, coverB) → metrics（`varianceMin`＋`direct`＋`aligned`，唯一解码/重采样点）；comparePair(metrics)：direct 或 aligned 任一命中 → 'match'，两者皆未命中 → 'no_match'（只回字符串，不携带窗口/命中字段）；解码失败由 metricsOfPair 抛类型化确定性错误（§7 登记的唯一失败模式）。
//   导出面＝CONSTANTS／metricsOfPair／decideDirect／decideAligned／alignedHitOf／comparePair；decideDirect／decideAligned／comparePair 是度量层纯判定（不读封面/配置/DB），单测直接对规格表与 comparator-vectors.json。
//   **等价判据（规格 §5 五条＋旧实现输出对比，替代旧「人工标注集唯一判据」）**：①CONSTANTS 与常量 JSON 逐键严格相等；②decideDirect／decideAligned(...).hit 逐门阈值内/外各 1 例；
//   ③`metricsOfPair` 对同一固定 PNG 字节两次调用逐字段严格相等（确定性；不读时间/随机/配置），输出形状与 §2.1 metrics 契约逐键一致；④rg "threshold|阈值" 0 命中（无用户阈值入口，不读配置/DB）；⑤同画师作用域由调用方候选范围保证、跨画师负向；
//   ⑥`comparator-vectors.json` 每条向量的 decideDirect 判定／decideAligned(...).hit／comparePair 三列判定与规格推导的 expected* 逐条相等（§6 681，旧实现输出对比）。
//   metrics 形状（唯一契约，comparator 与 comparator-vectors.json 同用）：`{ varianceMin, direct: { phashDistance, dhashRate, correlation, colorDifference }, aligned: { eligible, correlation, edgeDifference, colorDifference, source, window } }`（source/window 在 eligible=false 时为 null；coverage 由 alignedHitOf 派生，不存 metrics）；
//   decideDirect 读 varianceMin＋direct 四门；decideAligned 读 varianceMin＋aligned（eligible=false 直接拒，再 corr／edge／color 三门）并返回 alignedHitOf 结构；comparePair＝direct OR decideAligned(...).hit。
//   **边界说明**：解码/重采样实现（sharp 与旧 PIL 的 LANCZOS 数值差异）不承诺逐位相同；**规则层（阶段、常量、比较方向、判定顺序、作用域）等价即满足 GM-085**——
//   不得据数值差异反推「未沿用」，也不得以「数值相近」替代规则层断言（规格 §5 末注）；comparator.fixtures.json 可作补充回归，不作唯一判据。
//   规格 §3 的判定顺序（direct 先、aligned 后）是本实现的唯一分支顺序；不设第二份阈值表、不设用户可调参数。
//   失败分类（cover_unavailable／undecodable）与 §7 登记同源；比较器只抛类型化错误，不落事实、不改写旧行。
//   `legacy-similarity-spec.md`／`legacy-similarity-constants.json` 是只读赖据；实现独立落码，不复制/迁入旧工程文件。
// Fact＝{ workId, pageKey, cover, coverState }（同来自 @B06 封面获取链的单一事实读面 factsOf；两字段同一行返回；ready 后封面字节不变是 B06 事实语义——形态 2 解码确定性的契约前提）；页对两端现态与作品级现态的唯一读面＝**SIM/COVER**（src/server/similarity/cover-state.js，F-16）：`createCoverStateReader({ factsOf, normalizePair })` 导出 `coverStatesOfPair({ workId, pageKey, peerWorkId, peerPageKey }) -> [{ workId, pageKey, coverState }, { workId, pageKey, coverState }]` 与 `coverStatesOf({ workIds }) -> [{ workId, coverState }]`（逐件聚合：任一页 pending→'pending'、否则任一页 unavailable→'unavailable'、否则 'ready'）——与 factsOf 同一 @B06 封面获取链事实源、coverState 语义同一，页对输入经 SIM/PAIR:normalizePair 同一无序规范化（只消费其导出签名）后按页身份返回两端当前值，判定时点现值；无候选库、无第二配对实现、无缓存表；唯一消费方＝gates 形态 2 条件②，经组合根注入、gates 不 import B06／pairing 内部
metricsOfPair(coverA, coverB) -> metrics   // 仅两侧 coverState='ready' 时调用；唯一解码/重采样点，解码失败抛类型化确定性错误（§7 登记的唯一失败模式）
comparePair(metrics) -> 'match' | 'no_match'   // 纯判定（direct OR aligned），不读封面/配置/DB
//   coverState ∈ 'ready'（可比较）｜'pending'（获取链在途/尚未轮到，可恢复）｜'unavailable'（获取链确定性终点：确认取不到）——只由提供方按链终点给出，不由调用位点、失败次数或异常文本推断；非 ready 由 executor 在比较前分类，不是 comparePair 的判据
// SIM/EXEC（逐对执行／复用／落账的唯一权威；admission 与本域 runner 共用同一实例）
createPairExecutor({ repository, metricsOfPair, comparePair, factsOf })
ensure(pair, { artistId, roundId, origin }) -> PairFact
//   pair 先规范化为无序页对；repository.getCompletedPairFact 命中即返回原事实（不重算、不落第二行）；
//   未命中才 factsOf 两侧 → 两侧 coverState='ready' 才 metricsOfPair → comparePair → savePairFact；确定性终点失败（'unavailable'／解码失败）→ repository.recordPairFailure（同一 017 相似对行的 state='failed'＋reason——失败分类的在案表示，资格证据按现态绑定判据消费，:566）后原样重抛；'pending'／未分类抛错不落事实、不改写旧行（缺席＝还没轮到/在途，判定时现态压倒历史行）。metricsOfPair／comparePair／factsOf 必须显式注入、无缺省。
subscribePairCompleted(cb) -> unsubscribe
//   `ensure` 成功把某页对由未完成落为 completed 后发 `{ artistId, workId, pageKey, peerWorkId, peerPageKey }`；
//   **唯一订阅方＝wiring/similarity**，cb 只调 `runner.runPending({ artistId })`（F-06 增量投影）；
//   不缓存、不重放、不因失败发事件；事件不是第二完成判据，只是让同一构簇投影及时运行。

// SIM/CLUS（纯函数，不触 DB）
clusterKey({ workId, pageKey }) -> string   // 页级簇身份键（pageKey null＝单页卡）；消费方＝WF/VIEW 的页→簇映射
buildClusters({ artistId, pages, pairFacts }) -> [{ id, artistId, anchor, members }]
//   anchor＝簇内首个成员页（按配对落账序，确定性）；只作簇身份，不参与定位
//   pages＝listRoundPages 的最终成员（冻结＋扩展增量，含 qualifiedNew）；成员身份＝页，不用 workId 合并
clusterTime(cluster, { postedAtOfPage }) -> number | null
//   postedAtOfPage(member)＝经 postedAtOf（展示来源日期，内部即 postedAtOfSource）现读，不依赖当前
//   是否可见——clusterTime 的唯一日期口径，不读 017 冻结快照、不落库第二套排序时间
//   仅 members 中 qualifiedNew=true 的页参与，取最大 postedAt；无合格新图 → null（不定位）
orderWithClusters(entries, clusters, { postedAtOfPage }) -> entries
//   entries＝已按既有 compareWorks 排好的 [{ card, key }]（key 含 workId/pageKey）
//   所有簇都作为连续块输出：有定位时间的块放到该时间在非簇序列中的落点；
//   无定位时间的块仍整体放回其锚点成员在 entries 中的位置（簇内成员保持连续，旧图不把簇拖走）。
//   块内仍按既有全序；不重写 compareWorks。
orderChanged(beforeKeys, afterKeys) -> boolean
//   只判「用户可见顺序」是否变化：两份序列都由同一个 WF/ORDER:orderKeys 产出（同一可见筛选域＋同一
//   compareWorks 全序＋同一簇块放置），不是「已发布卡片全集的顺序」：
//   beforeKeys＝完成物化前以「当时生效簇投影」求值的可见全序（getLatestCompletedRound→listClusters；无完成轮＝[]）；
//   afterKeys＝完成物化后以「本轮最终簇投影」求值的可见全序。两次调用同一函数、同一最终成员、
//   同一次读数窗口内的同一批卡片与同一 prefs/markers 输入。
//   被既有筛选隐藏的页不出现在任一序列里 ⇒ 隐藏页的换位不算重排（A,X,B 且 B 被隐藏 → 前后皆 [A,X] → false）。
//   成员集不同的两个序列不构成重排证据——普通入流在轮内保位；整轮完成动作仍按 completeRound 重锚
//   （§2.1）；调用契约见 runPending。

// SIM/PAIR（页级必要配对规则的唯一实现边界；admission 与 runner 都只消费本文件导出，不各抄循环）：normalizePair／necessaryPairs／planPairs 三个纯函数——实时封面读取（coverStatesOfPair／coverStatesOf）已移出本模块、归 SIM/COVER（F-16），后者只消费本文件导出的 normalizePair 签名；不设第二配对实现。
// previousFacts＝该画师全部 completed 逐对事实（含历史轮与 admission 事实；跨轮复用 GM-302）
normalizePair({ workId, pageKey, peerWorkId, peerPageKey }) -> { leftPage, rightPage }
//   无序页对规范化的唯一实现（按页身份稳定定序）；消费方＝SIM/PAIR 计划、SIM/EXEC.ensure、
//   SIM/REPO getCompletedPairFact/savePairFact 的键规范化——不另抄第二份定序/规范化
necessaryPairs({ requiredPages, peerPages }) -> [{ workId, pageKey, peerWorkId, peerPageKey }]
//   必要页对集合的唯一实现：必配侧×（必配侧∪对侧）组成无序页对，只排除左右为同一页身份的对；
//   同 workId 不同 pageKey 不排除（GM-302 新图互配按页，无「不同 workId 才比较」例外）。
//   admission＝{ requiredPages: ref 各页, peerPages: admittedPagesOf(artistId) 跨平台全量 }；
//   planPairs＝{ requiredPages: 本轮合格新页, peerPages: 轮次成员全集 }（新图×旧图＋新图互配由此得出）
planPairs({ cards, previousFacts }) -> { reused: PairFact[], pending: [{ workId, pageKey, peerWorkId, peerPageKey }] }
//   cards＝当前轮次成员（listRoundPages，含扩展增量）；reused＝构簇所需轮成员页对的全部
//   completed 命中（含旧旧历史事实——不只 necessaryPairs 输出内的命中；buildClusters 的
//   pairFacts 输入＝当轮新完成 listPairFacts ∪ reused，零合格新页时成员内历史 match 仍成连续簇）；
//   pending＝necessaryPairs({requiredPages: 成员中合格新页, peerPages: 成员全集}) 减去 completed
//   命中（不再写第二行）。pairOrigin 只表配对来源，不参与页面新旧判定；本轮合格新图只由
//   similarity_round_page.qualified_new 表达。

// SIM/RUN
createSimilarityRunner({ repository, executor, publish, clock, cardsOf, orderOf, relatedRoundOf, roundSettledOf, warmAdmitted })
//   warmAdmitted(artistId) -> void：建轮后预热入口（注入 admission.warmAdmitted；runner 不 import admission）；
//   `warmAdmitted` 由组合根注入；B06 未供货时组合根不构造本 runner（§2.4），不存在「runner 已建而预热可缺省」的半装配态；本 runner 构造即要求 `executor` 与 `warmAdmitted` 均已就位（均必传、无缺省），不写伪事实。
//   cardsOf(artistId) -> cards：已发布页的只读集合（WF/REPO 注入）；不读 waterfall/work 内部表
//   orderOf({ artistId, clusters }) -> string[]：权威页级全序（WF/ORDER 经瀑布流 foundation 注入）；clusters 必传＝
//     调用方显式给定的簇投影（无缺省）。完成重排判定取两次调用、同一最终成员：
//     完成前＝「当前已生效簇投影」（view 当时实际在用的簇——getLatestCompletedRound→listClusters，
//     无完成轮＝[]）；完成物化后＝「本轮最终簇投影」。不取 running 轮已物化尚未生效的簇充作
//     完成前投影——view 在 running 期只读上一完成轮簇（§2.1）
//   executor＝SIM/EXEC 同一实例（组合根创建；必传、无缺省——未就位时组合根不构造本 runner，§2.4）；publish＝既有单条 SSE 广播
//   relatedRoundOf(artistId) -> crawlRoundId | null：该画师当前相关抓取轮身份＝其最新登记任务行
//     （crawl_task 按任务行主键 id 最大＝登记序最新）所属抓取轮。排序键赖据＝任务行 id 单调即
//     任务登记序（010 既有事实）——轮次 id 只表示轮的创建顺序，不表示该轮中后续任务的新登记
//     顺序（启动复用早轮登记新任务：startup.register()→rounds.ensureStartupRound()→
//     repository.findResumableIncrementalRound() 返回未关闭增量轮，
//     新任务 round_id 可小于历史轮号）；B04 生命周期保证画师新活动必经任务登记（startup.register
//     →ensureTask；重扫队列同画师在队即合并、不并发开新任务；routeDiscovery 把发现并入活动轮
//     或独立新轮后仍由任务承载），故最新登记任务所属轮＝该画师当前登记活动范围。身份覆盖全部
//     合法阶段：任务行 queued/running/failed_retryable（可零作品）表达「已开始、尚未发布、仍待做」，
//     done/closed 后仍可按同一身份消费已完成范围；作品行只随任务处理产生，candidate/gate_pending
//     与 released/partial_released 阶段由其所属任务行承载同一身份。
//     crawl/repository.latestTaskRoundForArtist 只读查询注入，M5 追加导出，不复制其状态机。
//     身份随任务行持久——所属轮 settle/关闭后仍可取得，不回退其它残留轮；该画师无任何
//     crawl_task 登记行（从未被任何抓取轮登记任务）→ null。
//   roundSettledOf({ artistId, crawlRoundId }) -> boolean：相关整轮的权威完成输入，与候选集合
//     同源且同一画师维度——crawlRoundId=null → true（该画师无任何 crawl_task 登记行、从未被
//     任何抓取轮登记任务——作品行只随任务处理产生，无任务行即无登记活动；不是忽略
//     failed_retryable 或残留——有任务登记行的所属轮内自身残留仍按本定义阻断）；否则＝该轮中
//     「该画师」的未定任务为零（crawl_task 既有状态口径 queued/running/yielding/failed_retryable——
//     任务已登记而作品零行的三态同样未定，与 closeIfIdle 关轮前置同口径；M5 在 crawl/repository
//     追加 roundHasUnsettledTasksForArtist(roundId, artistId) 只读查询）
//     且「该画师」的 candidate/gate_pending 待发布残留为零（M5 追加 countPendingWorksForArtist
//     (roundId, artistId)——两者均按既有 crawl_task.artist_id／crawl_work.artist_id 事实过滤；**第三条件**＝该画师在该相关轮无未终态重扫（复用 `hasUnsettledRescanForArtistRound(artistId, roundId)` 只读导出，三条件为与关系）。
//     **重扫两问分开（F-12）**：上句 `hasUnsettledRescanForArtistRound` 回答「整轮是否全部终态」——供
//     roundSettledOf；`hasUnfinishedRescanScanForArtistRound(artistId, roundId)` 回答「历史扫描是否取尽」——
//     供 `partialReleaseEligible` 【可发布行】：关联队列项 status∈queued/running，或 status=failed_retryable
//     且该队列项（rescan_id）无 `crawl_task_event kind='scan_exhausted'`。`scan_exhausted` 由 executeTask 在
//     账户/记录循环遍历完最后一个账户的最后一条记录时写一次（该条比较成功或确定性失败均算扫描已取尽），
//     唯一写点、按 task 幂等；它只表示扫描取尽，不表示比较完成，也不解除 roundSettledOf 的第三条件
//     （失败项仍 failed_retryable，整轮仍 running）。
//     抓取轮整体计数（全轮 roundHasUnsettledTasks／countPendingWorks）只属 B04 closeIfIdle
//     轮次生命周期职责（全部画师终态才关轮），不得作为该画师的完成输入；不复制状态机、
//     不调用 closeIfIdle 代读（其结算/写状态不属于判定）。
startForSelection(artistIds) -> { roundIdByArtist }
//   调用方＝GET /api/waterfall（artistIds 来自 identityRepo.listSelection，经域注入）；
//   每画师先取 relatedRoundOf 当前相关轮身份（最新登记任务所属轮——启动复用早轮时即早轮身份），
//   再按「同一画师＋同一相关轮身份」判幂等：
//   已有 running 相似轮冻结的 relatedRoundId 与当前相关轮身份相同 → 复用该轮（GET 重复进入不新建）；
//   否则新建 running 轮——cardsOf 冻结成员、冻结当前相关轮身份（不冻结全序快照，§2.1 completeRound），并在建轮成功后立即发一条 `{kind:'similarity-started', artistId, roundId, clusterCount:0}` SSE 事实（F-04：零分组轮可见状态的唯一起点；幂等复用不重发；消费动作＝§2.6 A01 建条目，渲染 [待依赖 @B08]）。
//   旧相似轮（绑更早相关轮）保持 running，不迁移、不并入、不谎报完成；同画师可并存多个
//   running 轮，各自只按自身冻结轮身份判定完成（GM-326：独立新轮获得自己的轮身份）。
//   建轮即预热（F-02 单一触发链）：startForSelection 返回前对每个画师按序触发
//   ① `warmAdmitted(artistId)`（组合根注入＝admission.warmAdmitted，不 import admission）——已准入未发布页 U 经 @B06 `coverOf(U)` 取封面，封面 ready 事件
//     经唯一 `subscribeCoverSettled` → `kickCoverSettled` → 再入 warmAdmitted，逐对 executor.ensure；
//   ② `runPending({ artistId, crawlRoundId: 该轮冻结的相关轮身份 })`——扩员→落账→完成判定。
//   两者均 setImmediate 启动、不 await，GET 立即返回现状。U 的完成判定＝其全部必要对 state∈{completed,failed}
//   （已进入比较且终结，failed 留重试）；该相似轮完成仍由 runner 的 roundSettledOf＋页对终态唯一判定。
//   提供方（`coverProvider`／`comparePair`）任一未就位时组合根不构造相似域（§2.4），故**不建轮、不写 017 相似轮行**、不存在 `warmAdmitted`/`runPending` 半装配态；就位后才建轮即预热（①`warmAdmitted` ②`runPending`）。
resume() -> void
//   只恢复 status='running' 的轮；冻结成员与相关轮身份取 017 冻结快照（不重新推导身份
//   ——任务阶段重启后仍按建轮冻结轮等待其任务终态，与 B04 scheduler.recover 续任务同态）；
//   相关轮 settle 后的最终成员沿 runPending 同一扩展协议补齐（不另建第二份成员来源）
runPending({ artistId, crawlRoundId }?) -> void
//   传参时只处理该 (artistId, crawlRoundId)；crawlRoundId 是 crawl 相关轮标识（同 roundSettledOf 的 crawlRoundId）；过滤谓词 similarity_round.artist_id==artistId 且 status='running'，且 crawlRoundId==null 时取 related_round_id IS NULL、非 null 时取 related_round_id==crawlRoundId——**null 是「无任务登记行」的合法身份，不得早退**；只有该 (artistId, 该身份) 确无 running 相似轮才返回、不建轮/不写；空必要集合仍走同一完成路径（settle=true 且无待做页对 → 完成物化 → complete，§6 684 `'684 无任务登记行按页对终态完成'`），不得以「空集合」或 「null 身份」提前 return；禁止因 crawl 轮 closed 早退（closed + E done 正是入口 3 完成场景）；不传参保持全量；同一对重复调用只允许一次 complete（沿用既有 completed_seq／getLatestCompletedRound 去重）。逐轮独立判定（每轮只消费自身冻结 relatedRoundId；同画师无关旧/新轮互不进入输入，
//   不得阻断确实独立的新轮，GM-326）：
//   pending＝planPairs({cards: listRoundPages, previousFacts: listCompletedPairFacts}) 现算
//   （不另存 pending 表）；每对经 executor.ensure 落账后（确定性/在途失败由 ensure 抛类型化错误——runPending 逐对捕获、继续下一对、本轮不完成；失败对不当 completed、不中断其它对推进，未成功项继续重试），簇物化协议＝对当前轮次成员＋已知全部
//   页对事实（当轮 listPairFacts ∪ planPairs.reused 的 completed 命中）重跑同一纯函数
//   SIM/CLUS:buildClusters，结果整体替换本轮 similarity_cluster 行（saveCluster 系列唯一写点；
//   并簇随演进收敛——A×B 后再 B×C 收敛为 A/B/C 一个完整簇，不停留在首个版本），簇集合与
//   落账前不同才发一次 similarity-group（载荷 clusterId＝本次演进中新增或合并产生的新簇身份——
//   A/B 与 C/D 经 B×C 合并 → 新合并簇 id（旧簇身份被整体替换不再存在）；clusterCount＝本次演进后**实时进度投影**
//   的簇集合大小（唯一进度源＝`SIM/REPO:listLiveClusters({roundId})`，与 GET running 同一读面；不读物化簇、不累加事件计数，F-12）；事件 id 可在本轮当前
//   簇集合中解析；GM-301 逐组实时更新、按真实簇事件；消费动作＝§2.6「逐组实时更新」A01 状态条目），
//   随后真实让出事件循环（§2.5）。**零 pending 也先投影（F-06）**：每次 runPending 在页对事实重读后
//   无条件执行同一「buildClusters→整体替换本轮 similarity_cluster→簇集合变化即发 similarity-group」，
//   不等逐对触发；因此 admission 已落账的 match 在 running 期即有真实组数（clusterCount 由同一 listLiveClusters
//   现集合重算），物化簇只服务持久化与完成、不参与进度口径；完成时仍调用同一构簇函数，不另设计数权威；零 pending 不跳过本步。
//   整轮完成判据＝本轮全部必要页对 completed（`similarity_pair.state='completed'`；`state='failed'` 属未成功、不计完成、继续重试）且 roundSettledOf({ artistId, 建轮冻结的相关轮身份 })——
//   完成信号、全流重排与重启恢复统一消费此判据；「已发布快照内没有 pending 对」只是必要条件，
//   不得直接提升为整轮结束。
//   settle 前等待：roundSettledOf 为 false 时不发 complete、不重排、不报完成，也不迁移轮身份。
//   settle 后先扩员再完成：roundSettledOf 首次为 true 时，对 cardsOf(artistId)（既有注入读面＝
//   全画师已发布集合）中不在当前成员的页经 ensureRoundPages 增量入成员
//   （qualified_new 按 startRound 同一规则求值——建轮序口径，并发独立轮发布的真实新页仍合格；
//   已入成员页跳过，幂等、可恢复），随后重算 planPairs——扩展页的必要页对经 executor.ensure
//   落账（admission 已落 completed 的命中复用，缺失的现算），回到页对完成判定；全部 completed 且
//   settle 仍 true 才最终物化：对最终成员（冻结＋扩员）＋已知全部页对事实再跑一次同一纯函数
//   buildClusters 并整体替换本轮簇行（与逐组路径同一权威、同一规则——本轮新事实与历史复用
//   事实都在此形成完整本轮簇：全复用零 pending、admission 已完成的 O×N、恢复轮无 pending
//   均由此得簇；结果确定性，无演进时与逐组路径一致）→ listClusters（本轮最终簇）→ 重排判定＝
//   orderChanged(beforeKeys, afterKeys)，两次调用同一 orderOf、同一最终成员（冻结＋扩员）：
//   beforeKeys＝orderOf(artistId, **完成前当前已生效簇投影**)——当前生效簇＝getLatestCompletedRound
//   (artistId)→listClusters（复用既有只读读面，与 view 同源；无完成轮＝[]）；不取本轮 running
//   已物化尚未生效的簇（view 在 running 期只读上一完成轮簇，逐组物化簇对 view 尚未生效）；
//   afterKeys＝orderOf(artistId, **本轮最终簇投影**)＝本轮完成物化后的 listClusters。两份序列
//   同成员，差异只来自簇投影变化造成的实际顺序变化：普通入流新增（no_match、最终簇与生效
//   投影同序）→ false：完成动作仍按 §2.1 reordered 状态语义刷新＋重锚＋回顶（权威全序与完成前
//   相同，无可见位移），通知只出「相似度检索完成」；等待期真实簇置换（生效投影无该簇、最终簇
//   含新簇并移动既有页）→ true：同一刷新＋回顶，通知出合并文案。reordered 不决定是否刷新。建轮冻结的
//   成员增长不构成重排证据→ completeRound＋唯一完成事件。relatedRoundId=null → 扩展集为空（该画师
//   建轮时无任何任务登记行、无所属范围；其后该画师被新抓取轮登记任务时，按幂等键归新 GET
//   的新相似轮，不并入本轮）。终局成员范围＝冻结成员∪全画师已发布集合（扩员）——并存独立轮
//   （GM-326）在等待期合法发布的页由此进入最终成员与资格/配对事实消费：其 completed 页对
//   经 listCompletedPairFacts(artistId) 复用汇入物化，交错终局输出完整全画师簇；
//   独立完成闸不变＝只看自身冻结相关轮的画师维度 settle，不等待无关旧失败；发布集合单调
//   增长使最新完成轮的成员集 ⊇ 此前完成轮，view 取 getLatestCompletedRound 即得完整权威簇
//   （GM-319 整画师全流簇重排不缺页）；completeRound 仍只有这一处调用。
//   扩员→提交固定点（F-09）：settle 后扩员不是一次快照——「cardsOf 读集合→ensureRoundPages→
//   重算 planPairs→executor 落账→完成判定」为一轮；completeRound 提交前重读 cardsOf，相对本轮
//   扩员起点又出现新发布页（含等待期独立轮的迟到发布）时回到扩员再来一轮，直至一轮窗口内集合
//   不再增长（固定点）才 completeRound；最终成员＝最后一次扩员集合，扩员到最终提交期间无页丢失。
//   重新求值入口＝建轮预热/求值（startForSelection，F-02）、`onCrawlSettled`（O14-01）、封面就绪 `kickCoverSettled`（F-04）、executor 的 pair-completed 订阅（F-06）与 `resume()`；全部汇入同一 `runPending`，无第二执行器。`onCrawlSettled({ artistId, crawlRoundId })` 通知点统一见 §2.4 ⑤（:424 唯一通知点：⑤① 任务终态——done 在 afterTask 末尾、failed_retryable 在入口 1 推进之后；⑤② 发布事实在 settling 循环内按实际发布键；⑤③ 重扫终态对 `rescanRoundsOf` 逐轮；除 ⑤② 的发布键通知外不在 settling 循环内另设通知）。除 §2.4 ③ 登记的唯一失败退避定时器（F-05）外不新增其它定时器、轮询或跨域 import；
//   除 §2.4 ③ 登记的唯一失败退避定时器（F-05）外，不新增其它定时器、不建第二触发器、不为扩员新增第二份发布/抓取终态。
```

```js
// WF/ORDER（src/server/waterfall/order.js，新文件；**瀑布流可见全序唯一实现**，先于相似域与 view 构造）
createWaterfallOrder({ repository, prefs, priority, siteOriginOf, markers }) -> { orderKeys }   // 唯一签名权威；§2.1 组合根只引用本行
// 唯一职责：把「该画师当前可见的卡片」算成页级全序。可见性判定与排序在同一函数、同一次求值内完成——
// 逐卡 displaySourceOf → applyBlacklist → applyDownloadFilter → applyBoundary（WF/FLT 既有三谓词，
// 本文件只调用、不重写）→ compareWorks 全序 → orderWithClusters（clusters 由调用方给定）。
// 只读 WF/REPO 已发布卡片与页日期读面、WF/FLT 纯谓词、注入的 prefs（createUiPrefs(db)）、priority（createPriorityResolver(db)）、siteOriginOf（adapterRegistry 既有导出）与 markers（dpyRepository.listMarkers，DPY 边界只读面）；
// 不读相似域/running 轮/017 内部表；无模块级状态。
orderKeys({ artistId, clusters }) -> string[]
// **该画师瀑布流可见全序**（＝渲染顺序＝重排比较顺序；同一事实只在此处定义）：被既有筛选（黑名单／
// 下载严格宽松／DPY 边界）隐藏的页**不在序列中**，故隐藏页之间的换位不产生任何顺序差异。
// clusters 必传（无缺省；调用方显式提供当前生效/本轮最终投影）；纯读，不写库、不发事件。
// 消费方唯一两名：① WF/VIEW:sortedCards（渲染顺序直接取本序列，view 不再自行筛选/排序）；② SIM/RUN
// 完成前后的两次求值（同一最终成员、同一次读数窗口内的同一批卡片与同一 prefs/markers 输入），供
// orderChanged 只判「用户可见顺序」是否变化。view 与 SIM/RUN 共用 foundation 构造的同一 orderProjection 实例；相似域不得另建无筛选排序，隐藏页只在本次 orderKeys 求值中消失。
// 禁止另设「只读已发布卡片投影」的第二比较域：不经过本函数的顺序不构成重排证据（§6 688／1041 反例）。


// WF/VIEW 增量（M1 既有编排；**可见性与排序不再由 view 计算**）
createWaterfallView({ repository, orderProjection, similarity, clock })
//   orderProjection＝瀑布流 foundation 持有的 WF/ORDER（先于相似域构造，内含展示来源生成、三项筛选、
//   compareWorks 全序与簇块放置）；similarity＝{ getLatestCompletedRound, listClusters, listLiveClusters }
//   是只读接口，由 main.js 在相似域之后经 createWaterfallDomain 注入；view 单向消费 orderProjection 与
//   相似域读面，不读 dpy 表、不反向调用 runner，也不被相似域引用
// createWaterfallDomain({ foundation, similarity, clock }) 只调用本 view，
//   复用 foundation.repository／orderProjection，不重建第二份读模型或排序投影（F-13）。
// sortedCards：可见全序直接取 orderProjection.orderKeys({ artistId, clusters })——展示来源与三项筛选
//   都在 WF/ORDER 内完成，本文件不再逐卡筛选、不再自行调用 compareWorks／orderWithClusters（同一事实不在两处表示）；
//   排序键仍含 workId/pageKey（compareWorks 不读这两键，全序语义不变）。
// 簇＝selected 画师各自 getLatestCompletedRound → listClusters（无完成轮＝[]；
// 最新完成轮的终局成员随发布单调增长覆盖全画师已发布集合（§2.1 扩员协议——完成提交按固定点
// 收口，单轮读到的即提交时点的完整集合，F-09），不合成多轮簇）；
// 排序＝orderProjection.orderKeys 给出的同一全序（块内仍用同一 compareWorks 全序）。
// 日期读面归 WF/REPO（postedAtOf／postedAtOfSource，见下），本文件不另存第二份。
```

```js
// WF/REPO 增量（只读，不复制准入/发布判定）
artistOf(workId) -> artistId | null
//   作品归属画师（010 crawl_work 既有事实的唯一读面）
cardsOf(artistId) -> cards
//   该画师已发布卡片（与 listCards 同一 cardOf 装配，只按 artistId 过滤）；消费方＝SIM/RUN 建轮
//   冻结成员与相关轮 settle 后的终局扩员（全画师已发布集合，§2.1 runPending）
pagesOf({ artistId, source }) -> [{ workId, pageKey, postedAt }]
//   已发布集合内的页；source＝平台代码（与 DPY 的 platform 同一枚举）；
//   postedAt＝该平台 work_source 行日期（与 sort-key:selectedRowOf 同一口径）
postedAtOf(workId) -> number | null
//   作品展示来源日期（同一 sort-key:postedAtOf 规则）；消费方＝DPY/COMP 锚点时间与 WF/ORDER 的簇定位/边界比较，均经本读面现读、不落第二份快照
postedAtOfSource({ workId, source }) -> number | null
//   按指定平台来源取该平台 work_source.posted_at（与 sort-key:selectedRowOf 同一口径）；
//   消费方＝applyBoundary 的边界比较与 clusterTime；日期只作展示/排序，不作补回资格输入
admittedPagesOf(artistId) -> [{ workId, pageKey, postedAt, source }]
//   同画师全部必要图片页的事实读面：当前活动 crawl 轮（＝该画师 latestTaskRoundForArtist 身份，与 runner 建轮同源）的 candidate＋gate_pending，加既有
//   released/partial_released，跨平台全集；source 逐页附带，仅用于解析该页身份/日期等来源事实，
//   不作为排除其它平台图片的业务条件；只经 crawl/repository 的 listPublishedPages／listPendingWorks 只读查询（gates 判定所用同一实现）与 work_version 读取，
//   不绕过准入、不提前送给 UI（消费方＝SIM/ADMIT＋gates 形态 2 必要对现算的 peerPages 取值——gates 经组合根注入消费同一公开读面，不新增第二读取路径，:566）；行级按 crawl_work.artist_id 过滤——共享
//   扫描轮中其它画师的行不进入 peer 集合（与 roundSettledOf 的画师维度计数同一画师维度协议），
//   admission 的必要页对不含跨画师页对
//   跨轮未发布候选排除（F-16）：上述 candidate/gate_pending 只取当前活动 crawl 轮；其它轮的未发布行
//   不进入 peerPages——GM-302 的「旧图」＝已发布页，未发布候选不是旧图。该页在后续轮发布后按已发布
//   旧图配对，其跨轮 completed 事实由 listCompletedPairFacts 复用；不得要求独立新轮配对旧轮未发布候选。
recoveryOf(workId) -> boolean
//   补回/漏抓判据（F-14／F-10／R7-10，唯一）：设 R＝该作品本次取得 released/partial_released 的 full-rescan/mixed 轮；
//   E＝同画师、有 crawl_task 登记、started_at 早于 R.started_at 的全部更早轮次集合（按 started_at 升序；不取最近一轮、不跳过任何未尝试段）。
//   true 的充要条件三条同时成立：①E 集合中**至少存在一轮**使该作品在该轮确有被尝试过的事实（该轮 round_id 下存在该作品的
//   crawl_work 行——candidate／gate_pending 均算尝试）且**无成功回执**（repository.listLatestPairReceipts 按
//   source+workId 无 similarityOk=true）；②该 (source, work_id) 在 E 集合及更早任何轮无 released/partial_released 行；
//   ③R 内该行通过硬准入（尺寸等，B02/admission 既有判定，本函数不重判）。
//   **发布时间不参与判定**：作品完全可能在上轮开扫之后才出现、并在该轮真被取到且失败——这仍是漏抓
//   （R7-10 反例：上轮开始 100、作品 110 发布且上轮失败、本轮补回 ⇒ 资格成立）。
//   work_source.posted_at 只作展示/排序日期（postedAtOfSource），不作补回资格输入、不落第二套时间窗。
//   否则（E 集合为空／E 内无任何该作品行／所有尝试轮均已有成功回执／已发布过／未过硬准入）→ false；E1 真实失败、E2 未尝试、R 达标 ⇒ true（未尝试段不覆盖 E1 的漏抓事实）。
//   事实源＝crawl_round.kind／started_at＋crawl_task(artist,round)＋crawl_work(round_id, release_state)＋
//   crawl_task_event 回执；不新增列、不新增第二读面。
```

```js
// WF/FLT（纯函数；既有黑名单与两下载谓词保留，不合并）
downloadFilterOf(strict) -> predicate | null
//   [选择] strict→excludeDownloaded、lenient→onlyUndownloaded；赖 G-CAND-119 原文括注
//   「严格/宽松（排除已下载/只看未下载）」同序对应；非 strict/lenient 值 → null（不过滤）
applyDownloadFilter(cards, { strict, recoveryOf }) -> cards
//   按 downloadFilterOf 选一个既有谓词；predicate(card) 为 true 保留；
//   predicate(card) 为 false 但 boundaryBreak({recovery: recoveryOf(card.workId)}) 为 true → 保留（756 突破）
boundaryBreak({ recovery }) -> boolean
//   true＝合格补回/漏抓作品，可突破两下载谓词与历史边界筛选（recovery 由 WF/REPO:recoveryOf 注入）
applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf }) -> cards
//   markerOf(artistId, platform) -> { boundaryWorkId } | null（DPY/REPO:listMarkers 经组合根注入）
//   卡片平台＝card.displaySource（由 WF/ORDER 在筛选前生成）；无 marker → 保留；
//   seenStateOf({postedAt: 卡片该平台日期, boundaryPostedAt: 边界作品该平台日期})==='seen'
//   且 !boundaryBreak → 隐藏。日期两侧都取同一平台来源，不跨平台混比。
```

`WF/ORDER:orderKeys` 编排（756 的生产调用点）：`orderKeys → 逐卡 displaySourceOf → applyBlacklist → applyDownloadFilter → applyBoundary → compareWorks 全序 → orderWithClusters`（全部在 WF/ORDER 内完成，view 只消费其输出）。两下载谓词各自经 `applyDownloadFilter` 消费，`boundaryBreak` 只在合格补回时覆盖；边界日期不在筛选层另存，全部经 `postedAtOfSource` 现读；尺寸等硬准入仍只在上游 `B02/admission`，筛选层不复制、也不重判。

### 2.2 服务端新增 · DPY 域

```js
// DPY/REPO
createDpyRepository(db, { clock })
startComputation({ targets, retryOf }) -> { computationId, decisionSeq }
//   targets＝[{ artistId, platform, anchorWorkId, anchorPostedAt, accounts:[accountUid] }]
//   由 DPY/COMP 按勾选集展开后传入；不是前端入参（前端只提交锚点，见 §2.3）
//   decisionSeq（F-09）＝用户决定的唯一先后：初算在同一事务写 MAX(decision_seq)+1；retryOf 形态
//   继承源 computation 的 decision_seq（重试是旧决定的续办，不是新决定）；computationId 只是批次句柄。
//   同一事务内对每个 target 先 `arbitrate`：早于最新决定的重试 target 直接写 'superseded'、不计算。
getComputation(computationId) -> { computationId, status, targets }
//   targets 含各 target 的账号结果行（dpy_account_result）；
//   消费方＝DPY/COMP.mark 的返回组装（逐 target 状态与 failedAccountUids 从本读面的
//   targets/账号结果派生，§2.2 mark 返回契约），不另建轮询、进度端点或缓存
listRecoverable() -> [{ computationId, status, targets }]
//   只返回至少有一个 target 仍为 running 的 computation（partial/failed target 不自动续跑）
recordAccountResult({ computationId, artistId, platform, accountUid, ok, reason }) -> void
//   逐账号结果唯一写面；target 终态未定前可重写同一账号结果（重算），不单独构成完成
latestDecisionOf({ artistId, platform }) -> { computationId, decisionSeq } | null
//   ＝该键在 dpy_target 中 decision_seq 最大的一行（派生自持久事实，不另存「最新」状态）；
//   computation_id 不作决定先后。DpyTarget/Computation 行持久 decision_seq（018）。
arbitrate({ artistId, platform, candidateSeq }) -> 'apply' | 'superseded'
//   **唯一仲裁点**（F-09）：单事务读 latestDecisionOf；无行或 candidateSeq===latestDecisionSeq → 'apply'，
//   candidateSeq<latestDecisionSeq → 'superseded'。startComputation（写 target 前）与 settleTarget／resume
//   都只经本函数；不得各自比较 computation_id 或另写一套「最新」判断。
settleTarget({ computationId, artistId, platform, status, boundaryWorkId }) -> { applied, targetStatus }
// 单事务，判定顺序固定两步：①取代仲裁 arbitrate({candidateSeq: 本 computation.decisionSeq})——仅当该键存在更新决定
// （candidateSeq < latestDecisionSeq）才置 superseded 并返回，无更新决定 ⇒ apply 进第②步；②账号结果落终态——通过 ⇒ upsert marker＋completed，任一账号失败或 partial/failed ⇒ partial/failed（可重试）、不写 marker，永不 superseded。
// 事务内按全部 target 重算 computation 聚合状态（running/completed/partial/failed）。
//   target 终态与 marker 生效同一次提交，不存在「completed 但无 marker」或反向窗口。
listMarkers(artistIds) -> [{ artistId, platform, boundaryWorkId }]
// **755 唯一定义与归属（GM-092；边界码、筛选码与归属同此一处，不在 §1/§6 重述；归属＝本批视图筛选＋refresh 入口、@B04 既有补扫执行，@B06 封面供货不改变本归属）**：DPY 历史边界是**只读的
// 视图筛选事实**，不是作品准入、不是补扫门槛。唯一读面＝`WF/FLT:applyBoundary`（§2.1 筛选链；
// 合格补回再由 756 的 `boundaryBreak` 放行）；crawl 侧（`crawl/gates` 准入与发布、
// `crawl/queue` 提交/恢复、`engine.executeRescanEntry`、`SIM/ADMIT`）从不读 `listMarkers`（F-11：
// `getMarker` 导出已删除——生产唯一读面＝`listMarkers` 供 `applyBoundary` 的 `markerOf` 注入）。
// 755 的两条进入候选路径同指本定义：①此前抓取失败、重启后补扫抓到达标——B04 既有
// rescan 路径重新取数→`gates.submitCandidate`；②手动刷新后的缓存补扫（F-13 提交点落名）——
// `POST /api/waterfall/refresh`（既有刷新入口；**视图刷新恒走既有 viewId 路径并返回 200/视图结果，不因封面或引擎未供货而 503**）返回前，仅当 `submitCacheRescan` 已注入（createCrawlEngine 装配后）才对勾选画师经该注入
// `submitCacheRescan(artistIds)`（内部逐画师 `queue.submit`，合并既有 queued/running 项）提交
// 缓存补扫并 kick 同一 `requestDrain`（P2 同门）→重扫链 `executeRescanEntry`→
// `submitCandidate`（未注入时只完成既有刷新、零提交、零 kick）——单用手动刷新即可走通该链，不依赖 `POST /api/crawl/rescan`；未供货只影响封面字节获取与补扫追加，不影响 refresh 入口本身。两条都不读 marker，故不会因原 DPY 边界漏掉；
// 发布后是否在视图可见只由 `applyBoundary`＋756 决定。dpy_marker 唯一写方＝`DPY/REPO:settleTarget`。

// DPY/MK（纯函数，不触 DB）
targetKey({ artistId, platform }) -> string
//   消费方：DPY/REPO 的 dpy_target 行与 latestDecisionOf 键（同一键推导，不另写拼接）
boundaryOf({ anchorPostedAt, pages }) -> { workId, pageKey, postedAt } | null
//   pages＝[{ workId, pageKey, postedAt }]（该画师该平台的权威页日期事实，WF/REPO:pagesOf 注入）
//   取 postedAt<=anchorPostedAt 的最新一页；无 → null（该 target 独立失败，不猜边界）
seenStateOf({ postedAt, boundaryPostedAt }) -> 'seen' | 'not-seen'   // 消费方＝WF/FLT:applyBoundary
shouldApplyComputation({ applyingSeq, latestSeq }) -> boolean        // 纯比较，消费方＝DPY/REPO:arbitrate（唯一仲裁点）
allAccountsSucceeded(accountResults) -> boolean                      // 消费方＝DPY/REPO:settleTarget

// DPY/COMP
createDpyComputation({ repository, identityRepo, pagesOf, postedAtOf, accountBoundaryOf, clock })
mark({ anchorWorkId, confirmed, retryOf }) -> { computationId, decisionSeq, results: [{ artistId, platform, status, failedAccountUids }] }
//   retryOf＝可选 computationId：失败集合重试形态（F-08，见下「失败集合重试契约」）；缺省＝初算
//   返回必须含本次 computationId（F-08）——失败集合重试的唯一入口键；缺失即前端类型化错误，不得回退全量重算。
// 锚点＝被点卡片所属作品；定位用作品日期（页不参与定位），故不传页身份
resume() -> void
```

`mark` 展开路径（GM-040／GM-045／GM-184／GM-185 的唯一生产链）：

1. **锚点时间**：`retryOf` 形态**跳过本步**（锚点/边界值从 018 失败 target 行复用，不接受 `anchorWorkId`）；初算才调 `postedAtOf(anchorWorkId)`（`WF/VIEW` 注入，展示来源日期，同一 `sort-key:postedAtOf` 规则）；取不到 → 422 `anchor_date_unavailable`，不启动计算（不猜日期）。
2. **勾选集**：`identityRepo.listSelection()`（`artist_selection` 唯一读面）。
3. **逐画师/平台**：每个画师 `identityRepo.listAccounts(artistId)` → 按 `platform` 分组；同画师同平台＝**一个 target**、一条 marker 要求（GM-184）。**retryOf 形态本步收窄**：targets 只取 `getComputation(retryOf)` 中 `status∈{'partial','failed'}` 的 target 键（产生点＝018 `dpy_target` 终态行经 `getComputation` 读面；成功 target 不进入新 computation、零重算），锚点/边界值直接复用该 target 行已落的 `anchorWorkId/anchorPostedAt/boundaryWorkId`（不重取日期、不重算成功端）；失败集合为空 → 400 `no_failed_targets`。
4. **边界值**：`boundaryOf({ anchorPostedAt, pages: pagesOf({ artistId, source: platform }) })`；`pagesOf` ＝ `WF/REPO` 只读页日期事实（不复制准入/发布判定）。失败只影响该 target。
5. **逐账号**：`accountBoundaryOf({ artistId, platform, accountUid, anchorPostedAt })` → `{ ok:boolean, reason?:string }`；**必须注入、无缺省**（按账号历史事实提供方见 §5.2）。账号名单只来自 `listAccounts`；「找到账号」≠「该账号计算成功」。
6. **门槛与落账**：账号结果逐条 `recordAccountResult` 后，只调一次 `settleTarget({..., status, boundaryWorkId})`；仓库在单事务内判 latest、判全账号成功、写 marker 与 target 终态。全账号成功＝target completed＋marker 生效同一提交；否则 target partial/failed、不写生效 marker，其它 target 不受影响（GM-045）。
7. **重试**：失败 target 经「失败集合重试契约」重提——同一 `POST /api/waterfall/dpy/mark` 携 `{ retryOf: <computationId>, confirmed:true }`，服务端 `startComputation({ targets, retryOf })` 继承源决定序并只对本次失败集合开新 computation（F-08／F-09）；不建独立重试端点、不构造撤销。重启恢复用同一仲裁（`listRecoverable` → `arbitrate` 过滤旧决定）。
   失败集合重试契约（F-08）：重试输入＝「本次失败集合」而非全部勾选——产生点＝`getComputation(retryOf)` 读 018 `dpy_target` 终态行（`status='partial'/'failed'` 的键）；消费点＝`mark` 展开步骤 3 的收窄分支；**入口键＝初算响应的 `computationId`（`mark` 返回字段，§2.2／§2.3）**，前端在 DpyConfirmDialog 结果区对有失败 target 的结果显示「重试失败项」，只以该字段调 `markDpy({ retryOf, confirmed:true })`；响应缺 `computationId` 时前端抛类型化 `dpy_computation_id_missing`、显示用户可见错误、不发重试 POST（不得回退全量重算）。混合成败时成功 target 零重算（`accountBoundaryOf` 不再收到该键）、失败 target 独立补算（§6 753 断言）。

并发新决定的提交/落账协议（GM-123，R8）：

- **提交即落决定**：`startComputation` 在同一事务写 `dpy_computation`＋全部 `dpy_target`（含 decision_seq）；初算取 `MAX(decision_seq)+1`，`retryOf` 继承源 computation 的 `decision_seq`。新决定在运行中即可被 `latestDecisionOf` 看到，不必等计算结束。
- **按键取最新决定**：`latestDecisionOf({artistId,platform})` 取该键 `decision_seq` 最大的行，不取 `computation_id` 最大。C1{A/P,B/P}、C2{A/P} 时 A/P 的最新决定＝C2、B/P 仍＝C1；不误伤 B/P。
- **迟到重试仲裁（F-09）**：C1 A/P 失败后用户提交新决定 C2{A/P}；随后 C1 的失败重试创建 C3 时继承 C1 的 `decision_seq`（小于 C2），`arbitrate` 判 `superseded`——C3 不得覆盖 C2、不得应用 C1 的旧锚点；C3 的 computationId 仍存在，但对该键不生效。反向：用户对 C2 再重试 C4 时继承 C2 的 seq，若没有更新的决定则 C4 可 `apply`。作废是逐 `(artistId,platform)` 的 `superseded`，不是删除编号或回滚 marker。
- **完成收尾单事务**：`settleTarget` 在同一事务内调 `arbitrate({candidateSeq: 本 computation.decisionSeq})`；`superseded` 则 target 置 `superseded`、不 upsert marker；`apply` 且全账号成功才写 marker＋completed。判决定先后、target 终态、marker 生效三者一次提交，不存在「判完再写」或「先完成再落 marker」的窗口。
- **恢复同判据**：`resume()` 只取 `listRecoverable()`（仍有 running target 的 computation），逐个 target 调 `arbitrate`；`superseded` 置终态（不计算、不写），`apply` 续算；已 partial/failed 的 target 不自动续跑。重启后旧 C1 完成仍按同一仲裁点被拒。

### 2.3 HTTP 与事件

| 面 | 契约 |
|---|---|
| `GET /api/waterfall/similarity/round?artistId=<n>&roundId=<n>` | 只读；带 `roundId` 时经 `getRoundById` 返回该事件轮的不可变完成事实，允许它在同画师新 running 轮开始后仍被消费；不带 `roundId` 时返回 `getLatestRound` 现状（可含 running）。200 返回 `{ artistId, roundId, status, completedAt, completedSeq, reordered, clusters }`（`clusters` 按 `status` 分派同一读面：`running` ⇒ `SIM/REPO:listLiveClusters({roundId})`（只读投影，不写 017）；`completed` ⇒ `SIM/REPO:listClusters`（不可变完成事实）。两分支互斥，无第三来源）；缺 `artistId` 或非正整数 400。没有手动重跑入口 |
| `GET /api/waterfall/similarity/rounds?artistId=<n>&afterCompletedSeq=<n>&limit=<n>` | 只读；F-05 跨断线按轮取事实：经 `listCompletedRoundsAfter` 返回 `{ artistId, rounds: [{ roundId, status:'completed', completedAt, completedSeq, reordered, clusters }], nextCompletedSeq }`，按 `completedSeq` 升序、每页≤50；`afterCompletedSeq` 缺省时**只返回基线** `{ rounds: [], nextCompletedSeq: 当前最大 completedSeq }`（不回放历史）；`artistId` 缺失/非正整数 400，`afterCompletedSeq` 非负整数、`limit` 1—50。无写入、无手动重跑 |
| `POST /api/waterfall/dpy/mark` | 只写 DPY；body `{ anchorWorkId, confirmed:true }`（初算：前端只提交被点卡片所属作品这一锚点，服务端按 §2.2 展开勾选集）或 `{ retryOf:<computationId>, confirmed:true }`（失败集合重试，F-08：只展开该 computation 的失败 target 键，见 §2.2 契约）；`confirmed !== true` 400。**返回 `{ computationId, decisionSeq, results:[{ artistId, platform, status, failedAccountUids }] }`**（F-08：computationId 是失败集合重试的唯一入口键，缺省即契约违约）；不触发 `/api/waterfall/refresh`，不返回撤销凭据；接口在任何装配态都挂载（路由存在性与提供方无关）；`accountBoundaryOf` 未注入时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用：不建 computation、不写 target／账号结果／marker），不返回伪成功、也不以「缺路由」掩盖 |
| `WATERFALL_CHANGED='waterfall-changed'` | 沿既有单条 SSE。started 载荷 `{ kind:'similarity-started', artistId, roundId, clusterCount:0 }`（F-04：建轮即发一次，A01 零组条目的唯一起点；幂等复用不重发）。group 载荷 `{ kind:'similarity-group', artistId, roundId, clusterId, clusterCount }`（clusterId＝本次演进新增/合并产生的新簇身份，可在该轮当前簇集合中解析；合并轮发新簇 id，旧簇 id 随整体替换不再存在；**clusterCount＝本次演进后 `SIM/REPO:listLiveClusters({roundId})` 的当前集合大小——唯一进度源，与 GET running 同一读面；物化簇不参与进度口径，禁止对事件累加计数，F-12**）；**唯一消费动作＝§2.6「逐组实时更新」A01 状态条目**（B08 渲染，M5 只发事实）。完成载荷 `{ kind:'similarity-complete', artistId, roundId, reordered }`；reordered 只决定 §2.1 定义的通知文本，完成动作一律刷新重锚。只发事实、不携带可渲染文案；B08 只按 `kind`／`roundId`／`reordered` 生成唯一提示 |

### 2.4 发布前相似接缝（B04 准入后、发布前）

B04 入流链已定（对齐现行 engine 次序）：`gates.submitCandidate`（只存候选）→ 每条记录 `crawl/engine.js:93` 调 `pairs.similarity(ref)` → `crawl/engine.js:98-108` 落回执（`crawl_task_event kind='pair'`）→ 任务完成后 `afterTask` → `gates.markScanComplete`（候选转 `gate_pending`、轮次 settling）→ `gates.applySimilarity` 翻转 `released/partial_released`。**发布判定只归 gates**；M5 只补 `pairs.similarity` 的实现与装配，不新增第二套发布路径。

```js
// SIM/ADMIT（src/server/similarity/admission.js）
createSimilarityAdmission({ executor, admittedPagesOf, artistOf, coverOf, clock })
warmAdmitted(artistId) -> void
// 进入即预热（GM-300；F-02 的单一触发链）：页集合＝admittedPagesOf(artistId)（当前活动轮 candidate＋
// gate_pending，加既有 released/partial_released，跨平台）；①对尚未 ready 的页 ref 经 @B06 coverOf(ref)
// 发起同一 background 档封面获取；②页对集合＝necessaryPairs({ requiredPages: 该页, peerPages: 该页集合 })，
// 逐对 executor.ensure；③executor 在页对落 completed 后发 `subscribePairCompleted` 事件（F-06 的唯一
// 增量投影信号，组合根订阅后只调 runner.runPending({ artistId })）；④终止＝该页全部必要对 state∈{completed,failed}，
// failed 留既有重试、不阻塞其它页；幂等＝executor 命中 completed 即复用。本函数与 similarity(ref) 共用
// 同一 executor／necessaryPairs，不建第二配对、比较或落账路径；B06 未供货时 coverOf 不注入、本入口不装配。
similarity(ref) -> { ok }
// ref＝engine 既有形状 { workId, source, sourcePid, resolution }
// artistOf(workId) 定画师；admittedPagesOf(artistId)＝同画师“已准入未发布＋既有已发布”必要图片页全集
// （跨平台；WF/REPO 只读注入，不读 waterfall/work 内部表）。ref.source 只用于解析 ref 自身来源事实，
// 不作为排除其它平台图片的业务条件。executor＝SIM/EXEC 同一实例——admission 与 runner
// 共用逐对执行/复用/落账权威；admission 不直接拿 metricsOfPair／comparePair／factsOf、不另抄比较逻辑。
// similarity(ref) 的必要检索与发布后 planPairs 同源于 SIM/PAIR:necessaryPairs／normalizePair
// （唯一实现边界在 pairing.js，本文件不另写两两循环与排除判定）：
// admission＝necessaryPairs({ requiredPages: ref 各页, peerPages: admittedPagesOf(artistId)
// 跨平台全量 })——同画师其它平台的已发布旧页同样必配（ref 经 submitCandidate 入 candidate 后，
// 其同作品其它页已在集合内——单个新多页作品的 p0×p1 也属必要页对）；planPairs＝
// necessaryPairs({ requiredPages: 本轮合格新页, peerPages: 轮次成员全集 })（§2.1）。
// 逐对 executor.ensure；executor 在页对落 completed 后发同一 `subscribePairCompleted` 事件（F-06）；
// 全部页对终态且无 failed 则 ok=true；任一 failed 或抛错时 similarity(ref)
// 原样重抛、不吞成 ok=false——现行 engine 只有异常分支才落失败重试（crawl/engine.js:149—155
// catch→failRetryable；engine.js:188—191 只从 failed_retryable 取重试；返回 false 只会写
// similarityOk 后照常 scheduler.complete，gates 留 gate_pending，不会自动重试）。重抛后该作品当轮
// 不得越过发布门槛、不得当作已完成跳过；**多页作品 fail-fast 边界**：任一对抛错即停止后续工作；该作品只有在全部必要页对均 completed 时才可返回 ok，存在 failed 或未尝试对时整组不发布、不写成功回执，未尝试对留既有重试——要么全对终态（全部 completed）、要么整组不发布，不存在「末件失败但前件已放行」。既有自动重试再入时 engine 重调 similarity，
// executor.ensure 内部经 repository.getCompletedPairFact 命中的已 completed 页对直接复用、只重算未完成页对。M5 不新增
// 补丁调度器、不改 engine/scheduler/gates 既有契约。
// metricsOfPair／comparePair／factsOf 由 executor 构造时显式注入、无缺省；coverOf 由组合根注入、无缺省；
// 任一提供方未就位时组合根不构造 executor、warmAdmitted 与 pairs.similarity。
```

- **调用入口／组合根归属（F-13 单向构造契约；F-10 两阶段抓取装配保留）**：`wiring/similarity.js#createDpyFoundation` 先于瀑布流基础构造 018 repository；`wiring/crawl.js` 分两阶段导出——`createCrawlFoundation(db, { clock })` 只构造 crawl repository／rounds 与 M5 追加只读导出（`latestTaskRoundForArtist` 等；不构造 scheduler/gates/engine/drain）；`waterfall/foundation.js#createWaterfallFoundation({ db, identityRepo, crawlRepo, libraryRepo, adapterRegistry, dpyRepository, clock })` 构造 `{ repository, orderProjection }`（内部先 `createWaterfallRepository` 再 `createWaterfallOrder`；foundation 一次构造并持有 prefs／priority／siteOriginOf／markers，orderProjection 的可见性输入不缺项）；`wiring/similarity.js#createSimilarityDomain({ crawlFoundation, waterfallFoundation, dpyFoundation, identityRepo, coverProvider, publish, clock })` 消费三者构造 SIM/REPO→SIM/CMP→SIM/EXEC→SIM/ADMIT→SIM/RUN（`warmAdmitted: admission.warmAdmitted`），装配 `pairs = { similarity: admission.similarity, cover: coverProvider.coverOf }`，**`onCrawlSettled` 由本层持有＝`runner.runPending` 的绑定引用**，并**只订阅一次** `executor.subscribePairCompleted`（F-06，cb 只调 `runner.runPending({artistId})`）与 `coverProvider.subscribeCoverSettled`（F-04）；`createWaterfallView({ repository, orderProjection, similarity: 相似域只读面, clock })` 在相似域之后构造，只单向消费；`createCrawlEngine({ foundation, pairs, onCrawlSettled })` 第二阶段构造 scheduler/queue/rounds/gates/engine/drain/rescan-execution 与启动链承诺，把 `pairs` 交给 `createEngine({ …, pairs })`、把 `onCrawlSettled` 注入 rescan-execution（P3）与 ⑤ 接线；`crawl/engine.js:93` 是 `pairs.similarity` 唯一调用点。依赖方向唯一：瀑布流基础→相似域→视图→crawl 引擎→HTTP；相似域只认 `orderProjection.orderKeys` 导出，不接收、不引用 view；engine 与相似域运行期互不 import；禁止用延迟绑定／运行时再取绕向。`coverProvider`（`coverOf`／`subscribeCoverSettled`）**[待依赖 @B06]**，签名见 §5.1。**已发布集合读面归属（R7-12）**：该读面＝`crawl/repository.listPublishedPages(roundId)`（gates 判定所用同一查询），由 `createCrawlFoundation` 在瀑布流基础之前提供，`createWaterfallRepository` 只接收该函数、不接收 gates 实例——冷启动按 §2.4 顺序构造时不存在「gates 尚未装配即读」的窗口（无延迟绑定、无运行时再取）。
- **封面就绪再入（F-04，唯一入口）**：@B06 提供方导出 `subscribeCoverSettled(cb) -> unsubscribe`，`cb({ artistId, workId, pageKey, coverState })` **[待依赖 @B06]**；组合根在 `wiring/similarity` 只订阅一次，`cb` 只调本层唯一处理器 `kickCoverSettled({ artistId })`（不导出产品面）：先 `admission.warmAdmitted(artistId)` 再 `runner.runPending({ artistId })`（不带 crawlRoundId＝该画师全部 running 轮，与 F-03 的 null 身份过滤不冲突）。幂等键＝`(artistId, workId, pageKey, coverState)`，由 executor 的 completed 命中与 `completeRound` 去重承担；终止＝该画师无 running 轮且 `admittedPagesOf` 无未终态页对（此时零写）；同一执行器、background 档、每对 `setImmediate` 让出（§2.5），不新增定时器／轮询／第二队列。事件只表示封面现态变化，不是第二完成判据。
- **完成回执**：`similarity` 只在成功路径返回结果；回执仍由 engine 既有 `appendTaskEvent({ kind:'pair', detail.similarityOk })` 落账（抛错路径不落回执，直接走上述异常重试链）——M5 不写回执、不写 `release_state`、不读 gates 内部字段。
- **部分发布推进（GM-325 协作点，B04 生命周期接缝）**：`gates.advancePartialRelease`（gates 新增唯一导出，编排既有两步、不含第二份发布判定）的**真实生产入口与时点**——全部挂在 engine 既有流程的既有事件点上，无定时器、无轮映射缓存、无第二触发器：
  - **入口 1 · 任务失败分支**：executeTask catch→`scheduler.failRetryable`（engine.js:153—158）后 → `advancePartialRelease({ roundId: task.round_id, artistId: task.artist_id, failureSite })`——engine 以既有代码结构区分本次抛错位点（`fetchRecordsFor` 取数位点／`processRecord` 内 `pairs.similarity` 相似度位点），`failureSite` 只在本次调用的内存中传递：不落库、不进 failure 事件 `detail`（261-09/10 的 `detail.type` 口径不变，两类仍同为 'crawl'、UI 标签不新增）；入口 1 对任意 catch 恒调同一推进（函数判假即零操作），但仅相似度位点的现场事实可满足①例外资格分支 (c)（:566——(c) 两块事实：①本轮任务本次执行已失败在案＋②该组未完成集合逐件有各自的现态绑定确定性失败证据（判定时点现态＋当前必要集合内 undecodable 在案行，判据见 :566，写者/读面见 :108—115 与 §3）；`failureSite` 只表态位点、分类不随本次异常转交，无次数判据、不读 `fail_count`），普通取数失败传非相似度位点 ⇒ (c) 不求值（恒假） ⇒ 零迁移零发布（F16-01：GM-324 普通扫描期间候选不得入流；:469 的「现场上下文」由此落实为调用条件）；前提①以 `task.round_id` 同时求值提交轮与执行轮关联，H 不会被漏判；推进后按⑤①（本任务键）＋⑤②（artistIds，同键由①承担）通知。
  - **入口 2 · 任务完成收尾 guard 失败**：afterTask（engine.js:168—175）既有全轮 guard（:169 `roundHasUnsettledTasks`）失败——该轮仍有其它画师未定任务、既有全轮 `markScanComplete`（:170）不执行——时，对刚完成任务所属画师 → `advancePartialRelease({ roundId: task.round_id, artistId: task.artist_id })`；guard 通过时调用点仍为既有全轮路径（engine.js:169—170 不变），但 `markScanComplete`／`applySimilarity` 内部按同一 `partialReleaseEligible` 逐画师组过滤；无重扫前提的组行为不变。覆盖「B 的 R 任务在重扫完成后成功收尾，但被 A 的未定任务挡住全轮 guard」。推进后按⑤①（本任务键）＋⑤②（artistIds，同键由①承担）通知。
  - **入口 3 · 重扫队列终态**：executeRescanEntry 中该画师重扫任务 done → 队列项置 done（engine.js:219）后 → `advancePartialRelease({ artistId: entry.artist_id })`（画师全域形态，见②）——重扫完成后前提解除，此前入口 2 因前提未满足无操作的轮在此获得推进；H 自身已由其 afterTask 正常收尾（engine.js:148），revisited 成功不在 H 复制候选（engine.js:49—54 跳过成功 revisited），对 H 无操作。覆盖「B 的 R 任务先收尾（当时前提未满足）、重扫后完成」。随后**唯一 P3 接线**（O14-01 收敛为单点）：rescan-execution 内对 `repository.rescanRoundsOf(entry.id)` 的每个 crawlRoundId 调组合根注入的 `onCrawlSettled({ artistId: entry.artist_id, crawlRoundId })`，再调一次 `requestDrain()`（E done 可令后续 failed/queued 重扫项可执行；该 kick 是全门 wake——现 pass 内合并、跨 envelope 开链依赖 P1/P2，与 `onCrawlSettled` 的画师定向 SIM 重判是两个范围：wake 只解决队列可推进性、不定向画师，O15-02）；组合根的 `onCrawlSettled` 只绑 `runner.runPending`，**不在回调内调 requestDrain**。engine／gates 不 import SIM/RUN，不新增第二触发器。
- **入口 4 · 启动恢复**（只恢复「扫描完成事实已持久」的组）：入口 1—3 都是「终态提交→推进」两个写点，进程在两者之间退出会留下合法持久组合——队列项/任务已 done、候选仍 candidate **或已 gate_pending**（markScanComplete 已把候选转 gate_pending、轮 settling 尚未写入）、queue.js:18—22 只回置 running/failed_retryable、done 项不再执行入口 3；scheduler 不重放 done 任务，入口 2 不再触发；启动新建任务落较晚未关增量轮 Q 且 revisited 跳过不在 Q 复制候选，入口 2 带 {roundId:Q} 也不迁原 R。**恢复不得把没跑完的轮当完成（F14-01）**：单画师普通增量 R 在扫描中途退出时，已写回执、尚有记录未扫的作品 b 只是 candidate，R 没有任何「扫描完成」事实；恢复若照旧按「candidate∪gate_pending 且有成功回执」推进，就会把 b 直接发布。**组合根启动恢复链**（`wiring/crawl.js` 的启动链，main.js listen 前创建：`crawlStartup.register()` 之后、`SIM/RUN` resume 之前）调用 `gates.recoverPartialRelease()`（无参、每进程启动执行一次）：对全部未关轮（'open'／'running'／'settling' 分别调用 `repository.listRoundsByStatus(status)`）读**待发布集合** `repository.listWorksByState(roundId, ['candidate','gate_pending'])`（既有 repository 读面，与 `gates.pendingSet` 同一查询），按 `crawl_work.round_id`＋`crawl_work.artist_id` 分组，不建映射缓存；**逐组调用同一 `partialReleaseEligible({ roundId, artistId })`（不传 `failureSite`——重启无现场位点，(c) 恒假，即 §2.4.1-b 持久分支为 (a)∨(d)；原 `recoverablePartialRelease` 恢复准入双口径并入本函数，F16-01；(b) 支路已删除，F17-02），为真才执行同一②画师域两步**（复用 `{ artistId }` 形态的分组推进内核；`markScanComplete` 对已 gate_pending 组幂等——无 candidate 可迁时仍置 settling，随后同一 `applySimilarity` 发布）；准入为假的组**零迁移、零发布**，候选留在 candidate 等具名入口。例外资格与可发布行是同一 `partialReleaseEligible` 内的两个必真条件（F16-01：不得一处查、一处不查）——资格回答「这组是否已留下扫描完成事实、或入口 1 正携相似度位点且该组未完成集合逐件在案确定性失败」——组内已有发布行不参与资格（F17-02），可发布行回答「现在这一行能否发布」；恢复拿不到现场事实 ⇒ 资格只剩持久分支，结果与 §2.4.1-b 一致；不新增第三完成标志、不写新状态列，持久部分全部由既有列（`crawl_task.status`、`crawl_round.status`、跨轮成功回执）推导（`crawl_work.release_state` 只用于待发布集合读取，不参与资格；不读 `fail_count`——F17-01）。`closeIfIdle` 仍按 candidate＋gate_pending 全量计数，语义不变。**恢复边界（F14-03）**：上述恢复链整体经唯一 `requestDrain` 门作**恢复前导**——组合根在 listen 之前创建一次性启动链承诺（observeExits→资格核验→startRound→`crawlStartup.register()`→`recoverPartialRelease()`→SIM/DPY resume），注入 `requestDrain` 门内首段 await 该承诺；任何 kick（P1/P2）进入时若承诺未完成则先等待（合并 wake，不轮询），承诺落定（register 的 recover 写点＋恢复＋resume 全部完成）后才开始本进程首个 pass。由此恢复变更执行时本进程无 live 持有者（`executeTask` 只在 pass 内发生）——恢复不夺权、不与 pass 并发，判据＝门内顺序而非内存持有者登记（无 run_id 新列、无第二真相）；P2 与 `startup.register` 的相对顺序由此保证：P2 的 POST 在前导完成前只持久排队，其 drain 等待前导。前导失败按现行 `roundJob.catch` 记错误继续（不新增重试/定时器）。
  时点＝每个入口实时求值前提（回执读面跨轮＋`rescan_queue`／`rescan_execution_round` 读面），入口 2/3 合计覆盖「B 任务在重扫完成后收尾」与「B 任务先收尾、重扫后完成」两种交错；**入口 4 只愈合「扫描完成事实已提交、推进未提交」的中断窗口**（含 candidate→gate_pending 后、settling 前，以及已 partial_released 且任务全 done 的组——经 R1；已 partial_released 但任务未终态的组不由恢复放行，F17-02，由重试链的 live 入口 1 愈合），**不愈合「扫描未完成」**；不传 artistId 的 B04 全轮 guard（engine.js:169—170）在常规路径保持原样。
  ①前提（gates 内唯一判定，四入口共用；F16-01 收敛为单函数——原 `recoverablePartialRelease` 并入，不再两套判定）＝`partialReleaseEligible({ roundId, artistId, failureSite? }) -> boolean`＝【例外资格】∧【可发布行】，两半在同一函数内一次求值，四入口与②两步（`markScanComplete`／`applySimilarity` 重查）传同一输入——不得一处查、一处不查：【例外资格】＝(a) 该组登记任务行数＞0 且全部终态 done（`roundHasUnsettledTasksForArtist(roundId, artistId)=false`＋登记行数＞0——扫描完成事实已在案；入口 2/3 与恢复 R1）∨ (c) 入口 1 现场位点＋整组在案证据（GM-325「相似度持续失败」在本工程的收缩表达，用户 2026-11-18 定稿；仅入口 1 的调用事实可供，恢复不传 ⇒ 恒假）＝①本轮任务本次执行已失败——进 `failed_retryable` 后由既有重试链回队，在案持久事实、来源无关（P 的端口链耗尽（G-CAND-98）、授权为空直接失败（`engine.js:32—38`）与 D/Y/K 直连失败都只是该事实的成因；资格只读「本次任务失败在案」，不按成因分叉、不写两套判据）∧②该组未完成作品集合**逐一**有自身「确定性无法完成」的现态绑定证据（F19-01：证据只认判定时点现态，历史失败行不单独作证）——集合圈定＝该 (roundId, artistId) 组 candidate∪gate_pending 行中无成功回执者（`listWorksByState`＋`listLatestPairReceipts` 同口径，与【可发布行】同一读面）；每件的证据按判定时点该件全部参与页的 `coverState` 现态判（读面＝组合根注入的 `coverStatesOf({ workIds }) -> [{ workId, coverState }]`——@B06 `factsOf` 逐件聚合：任一页 pending→'pending'、否则任一页 unavailable→'unavailable'、否则 'ready'；同一提供方同一契约，不新增第二封面事实源；gates 不 import B06 内部，:565）：**任一页现态 `pending` ⇒ 证据不成立（无条件一票否决）**——在途/未轮到压倒任何历史 failed 行，旧行不得复用、不得改写、不得删除（F19-01 红例：上次尝试 `cover_unavailable` 行＋本次 pending ⇒ ②假 ⇒ 零迁移零发布）；**任一页现态 `unavailable` ⇒ 证据成立**（本次获取链确定性终点＝「确认取不到」的现值，该页全部必要对随之确定性失败、全 completed 不可达；不要求行在案、不读行）；**全部页现态 `ready` 且该件参与的 `similarity_pair` 终态失败页对同时满足以下三条件 ⇒ 证据成立**（三条件同时满足、任一不满足 ⇒ 该件证据不成立 ⇒ ②假 ⇒ 零迁移零发布，三条件各由具名导出函数承载、判定单点＝本段：①该失败页对 ∈ 本次 `(roundId, artistId)` 组当前必要页对集合——具名承载＝判定时点现算 `SIM/PAIR:necessaryPairs({ requiredPages: 该组未完成件全部参与页, peerPages: admittedPagesOf(artistId) })`——必要对唯一权威＝既有同一规则实现（planPairs／admission 同源消费、不得另立），提供方＝admission 的候选集合：判定对象是 crawl 组未完成件的 admission 必要检索（engine.js:93 `pairs.similarity`＝SIM/ADMIT），失败执行自身即按此规则与对侧口径取必要对，判定时点现值与执行口径同源、不落快照缓存（[选择] 见 §7）；planPairs 不作提供方——相似轮成员全集口径与入口 1 判定时点 admitted 集合不同源，且 GET 未建轮时无产出可消费；旧失败页对已退出当前必要集合（历史轮页对、对端已不在 admitted 集合）不得作证（F20-01）；②该页对两端现态均为 `ready`——具名承载＝按页身份读两端现态的唯一读面 `coverStatesOfPair({ workId, pageKey, peerWorkId, peerPageKey })`（:108——同一 @B06 封面获取链事实源、coverState 语义同一，输入页对经同一无序规范化后按页身份返回两端当前值，判定时点现值；作品级聚合读面 `coverStatesOf({ workIds })` 每件只回一个聚合值，a0 `ready`／a1 `pending` 时该件聚合＝`pending`，判不出命中页对单端现态，不得以聚合值替代页级两端判据、页对端点现态不得经作品聚合泄漏；无候选库、无第二配对实现、无缓存表；经组合根注入，gates 不 import B06 内部，:565）；③该失败页对本次仍确定性失败——具名承载＝`SIM/REPO:listPairFailures({ workIds, necessaryPairs })`（:82——行 `reason='undecodable'` 是解码确定性的在案表示；行不携带尝试代次，②的两端页级现态＋:108 ready 后字节不变契约使同一封面字节上的确定性终点在判定时点重新成立——本次尝试在途抛错不落终态行（:115）、缺一端 `ready` 即 ②不成立 ⇒ ③不成立；行仅在此形态作为在案表示消费，同一次查询内联过滤当前必要集合，必要对集合不在 gates 内重建：规则经组合根注入的唯一 `necessaryPairs` 现算，无第二判据函数），reason 列登记见 §7）；**其余（无行、行分类与现态不符、①②③任一不满足）⇒ 证据不成立**——`cover_unavailable` 行不单独作证：行不是现势权威，现态非 `unavailable` 即被现态推翻（:732）；缺席（无行且现态非 `unavailable`）＝还没轮到/未及比较 ⇒ 该件证据不成立 ⇒ ②假（「还没下载好」、取数中断未及比较、未分类抛错均落缺席侧；不是入口 1 的一次异常）；「确认取不到」只在判定时点现态成立，不按调用位点或失败次数推断；一行页现态 `unavailable`（或形态 2 成立）即该件确定性无法完成——该页的必要对覆盖同行页全部 peer 页；授权对象＝该轮已成功完成必要相似度的行，逐行成立——组内已存在 released／partial_released 行不参与资格（原 (b) 支路删除，F17-02：先合法部分发布无法授权后来才扫到的新候选，r17 反例判假）；【可发布行】＝该 (roundId, artistId) 待发布集合＝candidate ∪ gate_pending 非空，且其中存在成功回执（`repository.listLatestPairReceipts` 按 source+workId 命中 similarityOk=true）且 `hasUnfinishedRescanScanForArtistRound(artistId, roundId)`=false（F-12：扫描已取尽即不算未完成扫描；整轮终态仍另由 roundSettledOf 的 hasUnsettledRescanForArtistRound 判，两问分开）。**【例外资格】完整析取＝(a)∨(c)∨(d)**；(d)＝该组存在关联重扫、扫描已取尽、待发布集合有成功回执，**且**该组未完成集合逐件的必要页对均已有终态（completed／failed），其中至少一对 failed 且该失败在**判定时点现态**仍为确定性终点（与 (c)② 同一读面与同一判据，:566）——先发布成功行，未成功行留 candidate/gate_pending 继续重试；E 可仍 failed_retryable；**一次可重试失败（pending／retryable）不得触发**，失败次数与时间不作判据。任务/失败既有列不足以区分「取数失败」与「相似度持续失败」（两类同 stage('crawl')、`detail.type` 同值、261-09/10 禁按 reason 猜）——因此 (c) 的证据不从失败列派生、也不落新完成标志、无「大概／通常」：事实①＝入口 1 调用时该任务行的在案失败状态；事实②＝该组未完成集合逐件的现态绑定证据（:566 本段判据）；判定与次数无关——`fail_count`（`scheduler.js:125`／`repository.js:142-152` 持有的通用累计，混计一切任务异常、无法区分取数失败与比较失败）不得作为资格证据：一次现态确定性分类（形态 1 现态 `unavailable`／形态 2 三条件①②③同真——两端页级现态 `ready`＋当前必要集合内 `undecodable` 在案行）即满足该件的②；任一未完成作品现态 `pending` 或证据不成立使整组②假。关联事实（019）双关联：①提交轮 `rescan_queue.origin_round_id`，唯一写方 `crawl/repository.enqueueRescan`（提交时写该画师 `latestTaskRoundForArtist`，无任务行→NULL；认领/执行/失败重试/done/重启均不改；queued 零登记仍以 origin 阻塞 C）；②实际执行轮 `rescan_execution_round(rescan_id, round_id)`：由 `crawl/repository.ensureTask({roundId, artistId, scope, rescanId})` 在既有 withTransaction／repository.transaction（db.js:21；由其统一提供深度 0 事务边界与嵌套 SAVEPOINT）单事务内与任务行同提交——事务内复用 active 任务或 INSERT 新任务后，以返回任务 `task.round_id`（复用 T1 即 H1，不取刚开的 H）INSERT OR IGNORE 关联；COMMIT 前任务/关联对 drain 不可见，不传 rescanId 的既有调用方行为不变。关联行键＝`rescan_execution_round(rescan_id, round_id)`——E 的身份是键的一部分，复用任务 T1 ≠ 复用关联行；`INSERT OR IGNORE` 只吞「本次键已存在」、不吞新键。崩溃窗口按「新建任务／复用任务」×「本次关联键已提交／未提交」四象限（新建任务必用本次新开轮 ⇒ 本次键必未提交，「新建×已提交」象限不可达）记于 §2.4.1 表后六格，每格唯一预期（F15-02／F16-02）：本次键未提交（新建格＋复用·新键格）——断点1/2 回滚 ⇒ 本次写皆无（新建：任务/关联皆无；复用·新键：T1 与旧键关联保留）、该键终止读值 0 行，断点3 提交 ⇒ 本次键新增 1 行、读值 1 行；本次键已提交（复用·旧键格）——断点1/2 回滚不动已提交行、断点3 IGNORE 吞同键：三断点一律该键读值 1 行、本次补写 0，T1 与旧关联不变。010_crawl.sql:63—70 无轮/任务/范围键、queued 无 H、执行不持久关联，故不能只靠登记交集。查询＝EXISTS(rescan_queue q WHERE q.artist_id=? AND q.status IN ('queued','running','failed_retryable') AND (q.origin_round_id=? OR EXISTS(rescan_execution_round x WHERE x.rescan_id=q.id AND x.round_id=?)))；【可发布行】真值表＝成功回执 T、originPending F、executionPending F→allowed T（allowed 另须【例外资格】为真，F16-01）；T/T/F、T/F/T、T/T/T→F；F/*/*→F。对 roundSettledOf，`done` 是唯一排除态，其余 queued/running/failed_retryable 均未完成；对【可发布行】，F-12 改判「扫描是否取尽」：failed_retryable 且该 (artistId, roundId) 已有 `scan_exhausted` 事实 ⇒ 扫描完成、不再阻塞成功项发布（失败项仍继续重试、整轮仍 running）；queued/running 或 failed_retryable 无 scan_exhausted ⇒ 仍阻塞。故 origin=C、execution=H 的同一队列行使 C 被 origin 阻塞、H 被 execution 阻塞；H1 失败重试开 H2 后两者都保留，直到 E done；无关旧 E 不命中；origin=NULL 只可经 execution 阻塞 H。前提未满足的画师行不迁移；入口 3 按候选行分组逐组求值。**当次结算 T 必须 done 仅指 `engine.js:219` 检查的那一个 T**；历史关联的旧 T 可为 failed/queued（§2.4.1 #15），不得据「关联存在且 T 非 done」判 E.done 不可达。
  ②动作＝**画师域收敛**——`markScanComplete(roundId, { artistId, failureSite? })`／`applySimilarity(roundId, { artistId, failureSite? })`（既有导出增可选画师维度与现场位点参数：传入 artistId 时 `markScanComplete` 只把该 (roundId, artistId) 的 candidate 转 gate_pending、`applySimilarity` 只发布该画师的 gate_pending 行——行级沿用既有 `crawl_work.artist_id` 过滤；**r20 所述「不传参时与 B04 全轮契约逐字不变」作废**——B04 时代尚无重扫前提，现全轮 mark/apply 也逐 (roundId, artistId) 求同一 `partialReleaseEligible`，无前提的组保持旧行为、有未终态重扫的组停在 candidate/gate_pending 且不发布；全轮 guard 的调用时机与 `closeIfIdle` 语义不变）。参数三形态：`{ roundId, artistId }`（入口 1/2——单轮单画师）、`{ artistId }`（入口 3——gates 按该画师待发布行的既有 round_id 分组、对每组执行同一画师域两步）、无参（入口 4——`recoverPartialRelease` 自发现：全部未关轮 pending 行按 (round_id, artist_id) 分组、逐组求值前提后执行同一画师域两步；分组键＝既有待发布行列，非缓存）。本推进只迁移/发布该画师的行——共享轮中其它画师的候选不转 gate_pending、其已回执行不被发布；发布判定仍唯一归 `applySimilarity`（画师过滤是同一发布判定内的行级筛选，不建第二发布器）；`closeIfIdle` 语义不变（其它画师的 candidate 残留仍计入全轮未定/待发布计数，轮不关）。`markScanComplete(roundId,{artistId,failureSite?})` 与 `applySimilarity(roundId,{artistId,failureSite?})` 均只调用同一 `partialReleaseEligible`（与本次推进同一输入——入口 1 携 `failureSite` 时两步同携，一处查、处处查，F16-01）：前者仅迁移 eligible 组的 candidate→gate_pending，blocked 组保持 candidate；后者在发布每一 gate_pending 行前重求同一函数，rescan 在迁移后提交也不放行；组外其它画师不受影响。全轮 mark 仍把轮置 settling（settling 只表示发布尝试可开始；blocked candidate 与 gate_pending 均由 closeIfIdle 全量计数，轮不关）；无第二迁移/发布判断。
  这是 GM-325 部分发布例外对「settling 前置＝无未定任务」既有约束的受控放宽（engine 常规调用点 `engine.js:169` 不变）；GM-324 扫描期分离仍成立——只发布已取得完整相似结果的成功部分，未处理记录不停留在发布集合外；GM-326 语义落实＝重扫阻塞按 origin_round_id（提交轮）或 rescan_execution_round（实际执行轮）关联生效，无关旧队列不进判定输入；closeIfIdle 关轮前置（无未定任务且无待发布残留）不变，F 未成功时 gate_pending 残留使轮不关、相关相似轮 `roundSettledOf=false` → 不发相似完成（§2.1）。H 的常规 afterTask 仍走 engine.js:169 的全轮 guard；repository.js:61—67 将 T_H 的 queued/running/yielding/failed_retryable 计为未定，故 H 扫描未完不会 markScanComplete(H)，该路径足够；失败入口在 guard 之前，必须由①的 execution 关联补齐。
  ③失败作品重试不变：task failed_retryable → engine 既有重试重跑 → admission 重调 similarity → executor 复用已完成对、只算未完成对；F 成功后沿既有 afterTask→markScanComplete→applySimilarity 补发布，整轮唯一完成。**单一 drain 编排（重扫执行所有权唯一）**：`crawl/drain.js`（engine 执行循环注入 `runTasks`）新增唯一生产入口 `requestDrain()`；`runTasks() -> { retryableRescan: boolean }` 只作单个逻辑 pass 的内部体（返回值摘要＝「pass 结束时仍有 failed_retryable」，含 pass 中新失败项，与 (b) 及 §6 690 变体 c 一致，O15-02；仍导出供 B04 既有用例调用，生产调用方只经 `requestDrain()`，后者 `-> Promise<void>` 且每链 autoBudget 初值 1）；`enqueueRescan` 作为独立执行循环删除，其提交 kick 由 `crawl/routes.js` 在 `queue.submit` 之后调用注入的 `requestDrain` 承担。`requestDrain` 进程内串行化：已有 drain 在跑时仅置 `wake=true` 并立即返回（不等待、不递归 await；合并调用，不新增锁表、无第二调度器）；循环 `wake=false → await runTasks()` → `wake` 则继续。pass 内先按原语义 `claimNext`→`executeTask` 全清增量；`claimNext` 为空且 `countActiveIncrementalTasks()==0` 时进入重扫阶段：**进入时取一次 `snapshot = repository.listRescanByStatus(['failed_retryable']).map(e => e.id)`（本 pass 唯一候选集合）**；`claimNextRescan()` 为空时调 `repository.promoteFailedRescan({ snapshot, skipIds })` 晋升 `snapshot ∩ 当前仍 failed_retryable − skipIds` 的最小 id 一条，再 `claimNextRescan()`；`skipIds` 是本 pass 已尝试 id 的有序子序列、恒为 snapshot 子集——**入口快照与晋升集合是同一个变量，不各写一遍**。空查（snapshot 空／snapshot 内全在 skipIds／其间状态已变）返回 null，本 pass 结束；每个 snapshot id 在本 pass 至多晋升/认领一次（预算＝快照大小，有限；`retryPass` 不另给），一次循环最多执行一个重扫项，执行后回循环开头；持续失败则本 pass 返回，E 保持 failed_retryable、关联保留；多个失败项按 id 序各获一次机会，E0 持续失败不吞 E1。`promoteFailedRescan` 的「无 skipIds 时取最小 id」缺省分支删除（O14-02）：`snapshot`、`skipIds` 均必传，生产与测试只有这一种调用形态。普通任务失败回队（engine.js:188—191）仍每次 drain 一次、`retryPass` 只递归一次，与重扫预算互不占用（普通源先清、重扫源后清），普通 `claimNext` 始终优先。**保证范围（收窄为可证形态）**：(a) 本 pass 内每个 snapshot id 至多一次；(b) 本链内，pass 返回时若仍有 failed_retryable 且预算未用，则以既有 `setImmediate`（进程内既有事件循环让出原语，见 library/presence.js:37；非 setTimeout/setInterval、非轮询）再跑一个 pass（D2）并 await 其完成，D2 结束即停，不产生 D3；(c) 跨 envelope 的具名再入事件逐个点名——P2 下一次 `POST /api/crawl/rescan`（`crawl/routes` 提交后 kick，开新链、重新获得 1 次预算）、P1 下一次进程启动（`queue.recover` 把 failed_retryable 回 queued，由 P1 的 `requestDrain` 认领）、P3（入口 3 任一 E.done 后的 `requestDrain`，:416）是全门 wake——现 pass 内合并、不限「该画师另一重扫项」、不作为跨 envelope 再入项（与 :416 同口径，O16-01）。**失败退避自动重试（F-05；GM-325/RUN-01/GM-303/304 的进程内闭环）**：D2 结束后仍有 failed_retryable 或可认领 queued 普通任务时不再「只等新 POST 或重启」——`requestDrain` 链结束时若 `listRescanByStatus(['failed_retryable'])` 非空、仍有 failed_retryable 任务、**或存在可认领的 queued 普通任务**（重试预算耗尽回队，经同一 `isClaimable` 过滤），则调度一次失败退避重入：触发源＝drain.js 内唯一退避定时器（§3 登记；进程内至多一个挂起句柄，新 kick 先清定时器立即入链并重置退避）；退避＝`min(5000ms × 2^连续失败链数, 60000ms)`，链内出现任一成功即清零，测试经注入的退避调度观察；终止条件＝链结束时无任何 failed_retryable（重扫与任务）且无可认领 queued 普通任务即取消挂起定时器、计数清零，进程退出沿 observeExits 清理；成功后入流点＝既有链（executeRescanEntry/executeTask 成功→admission 复用已完成对→afterTask→markScanComplete→applySimilarity 补发布→⑤ 通知 onCrawlSettled→runPending 扩员→唯一 complete，1041-07 及时入流）——全程无用户回页、无新 POST、无重启。**queued 自主再入（F09）**：普通任务重试预算耗尽回 queued 与 failed_retryable 同等触发同一退避定时器；定时器到点开新链，`claimNext` 认领该 queued 任务并执行；重启恢复不是常驻再入源。除该唯一登记的失败退避定时器外，仍禁止其它定时器/轮询/后台线程/第二唤醒源；T14-01 缺口由此闭合（P2/P1 仍有效，但不再是唯一再入源）。kick 清单＝①组合根启动恢复链（`crawlStartup.register()` → `gates.recoverPartialRelease()` → SIM/DPY resume）收尾后；②`POST /api/crawl/rescan` 的 `queue.submit()` 之后；③入口 3 的 `onCrawlSettled` 之后（rescan-execution 内同一处调 `requestDrain`）。候选触发源判定：`crawlStartup.register` 每进程仅一次；`crawl/routes` 提交、task-routes 查询、UI 可见性均为用户事件；`retryPass` 受同 drain 预算——均不能承担 D1 返回后的自动 D2，故链内自动续跑挂在「pass 返回且仍有 failed_retryable 重扫」这一既有生命周期状态上、跨链再入由失败退避定时器唯一承担（[选择] 见 §7），除该定时器外不新增定时器/轮询/第二队列。**所有权**：所有生产 kick 只调 `requestDrain`；drain 进行中第二次 kick 合并（`wake`），不并发调用 `executeTask`；`executeRescanEntry` 是重扫任务唯一执行者，普通 `claimNext` 的 `isClaimable` 守卫排除有未终态重扫关联的 queued/yielding 任务（§4 scheduler 行），二者不是两个执行者。启动恢复的 `scheduler.recover()` 把 running/yielding 回 queued、`queue.recover()` 把 running/failed_retryable 回 queued（done 不回置），再由 kick 进入同一 `requestDrain`。

- **⑤ 普通收尾／部分发布的 SIM 重判接线（F14-05，唯一通知点；F15-03 修订通知条件）**：engine 新增注入依赖 `onCrawlSettled({ artistId, crawlRoundId })`，组合根只把它绑到 `runner.runPending`（与入口 3 同一函数、同一完成闸——它只重判、不写完成）。调用点四处，全部挂在既有结算／发布事件上，**不以「有发布结果」「全轮 guard 通过」「进入 settling 循环」为通知前提**：①**任务终态恒通知**——凡本进程有任务从非终态进入终态，对 `(task.artist_id, task.round_id)` 无条件通知：done（含零候选与有候选）在 `afterTask` 末尾（settling 循环之后）通知；failed_retryable 在 executeTask catch→`failRetryable`→入口 1 `advancePartialRelease` 之后通知（重试后再失败再通知，SIM 自判幂等）；guard 通过时该通知即原「轮 settle 是 S 的等待条件」的同一通知（同键恰一次）；②**发布事实通知**——`afterTask` 的 settling 循环内每次 `applySimilarity(round.id)` 之后，对该次实际发布行涉及的画师（`applySimilarity` 返回值新增 `artistIds`，去重；无发布为空）各通知一次；engine 入口 1／2 调 `advancePartialRelease` 之后，按其返回的同一 `artistIds` 各通知一次——与①同键的由①承担、不重复（同一 `(artistId, crawlRoundId)` 每次结算恰一次）；③**重扫终态通知**——入口 3 的重扫终态（见上）。**为何不产生无意义唤醒或第二通知链（F15-03）**：四类调用点汇入同一注入函数→同一 `runPending`；通知只保证「进入既有 `runPending`」，其在轮未 settle 时的行为完全沿用 runner 既有契约（:203—218）——允许逐对推进（写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6）），只禁止 complete／重排／报完成，不另立「零写零发」第二承诺（F16-03）；仅当该 (artistId, crawlRoundId) 无 running 相似轮或无 pending 页对时本次调用自然零写——这是既有三条件判据（:180—187）与页对事实的可证结果，不是通知层的新判据；终态通知每任务每次结算至多一次（不是每取数／每对），失败重试的再次终态才再次通知；发布与重扫通知沿用原有触发点——不新增状态列、第二完成闸、定时器、第二唤醒源。**不新增完成判定**：通知只让 runner 重跑既有 `runPending`（§2.1），complete 仍只由 runner 写一次；无第二 SSE、无第二次 GET、无测试手调 runner。`resume()` 返回后仍在等 T 的 S（`roundSettledOf=false`），由真实普通收尾的那次 `afterTask`（或失败分支通知）进入扩员与唯一完成。
- **前端 DOM 可见区域（GM-197／683-02；只渲染，不参与准入与排序）**：可见区域由既有 `src/web/waterfall/WaterfallMasonry.vue` 的 `layout` computed 计算——`layout-model.js:placeColumns` 给出每卡列内偏移，`visibleFlags(spaces,{viewTop,viewHeight})` 按窗口上下沿标记 `rendered`；窗口外条目保留同跨度占位元素（保持滚动高度，不假窗口）。`WaterfallPage` 始终把服务端已发布的**权威全序** `items` 整表交给 Masonry，Masonry 只决定哪些卡片实例挂载。**边界句**：可见区域只影响渲染，不影响作品准入、不参与 GM-324 发布门槛，也不参与 `compareWorks`／`orderWithClusters`／`orderKeys` 排序；`GET /api/waterfall` 不接受可见范围参数，`crawl/gates.applySimilarity`、`SIM/ADMIT` 与 `crawl_work.release_state` 均不读可见范围。683 的「进入即启动」由服务端 GET 建轮触发，与 DOM 实际挂载多少卡无关；封面获取与相似检索仍后台持续（GM-300）。落点＝`WaterfallMasonry.vue`（`layout`）＋`layout-model.js:visibleFlags`（B05 M2 既有实现；M5 只在 §6 加保持断言，不改实现）。
### 2.4.1 抓取任务／重扫队列生命周期表（唯一权威）

维度＝`E 状态 × 当次 T 状态 × 历史关联 × 相位 × 触发源`；等价态按合并理由归并（active＝queued/yielding/running 同属 `repository.js:10` 的 active 复用集合，ensureTask 行为相同；历史关联另列，不并入「当次 T」）。触发源代号：P1＝组合根启动恢复链在 `requestDrain` 门内**恢复前导**（启动链承诺：register→recoverPartialRelease→resume，见入口 4 恢复边界）完成后 kick；P2＝`POST /api/crawl/rescan` 的 `queue.submit()` 后 kick；P3＝入口 3 `onCrawlSettled`（rescanRoundsOf 逐轮）后 kick；P4＝`requestDrain` 链内 `setImmediate` 自动续跑（每链至多 1 次）；R1＝重启链（`scheduler.recover`＋`queue.recover`＋P1）；P5＝同一 pass 的普通 `claimNext` 与 retryPass。恢复边界＝恢复链是门内前导、先于本进程任何 pass（F14-03）：恢复变更执行时无 live 持有者，不夺权。每行「下一动作」只引用正文既有函数；「持久读值来源」列＝该格状态判定的持久事实读面（表／导出函数），不新增读面；表不新增动作。

| # | E 状态 | 当次 T 状态 | 历史关联／相位 | 触发源 | 可达路径 | 下一动作（具体函数） | 持久读值来源（表／导出函数） | 稳定终态／断言归属 |
|---|---|---|---|---|---|---|---|---|
| 1 | 无未终态 E | 不存在 | 无；drain 入口 | P1/P2/P3/P4 | `claimNext=null`、`claimNextRescan=null`、failed 快照空、`countActiveIncrementalTasks=0` | 无（唯一空终态） | `listTasksByStatus`／`listRescanByStatus`（repository.js:389—392）＋`countActiveIncrementalTasks`（repository.js:68—72） | 稳定；F10-01 空队列返回 |
| 2 | failed_retryable（快照项，无当前执行） | 不存在 | failed 快照非空；pass 返回前 | P4 或下一次 kick | 本链自动续跑预算尚有／新 kick 开链 | `requestDrain` 重扫阶段→`promoteFailedRescan({snapshot, skipIds})` | `listRescanByStatus(['failed_retryable'])`（repository.js:389—392） | 非稳定；F13-01 跨 drain |
| 3 | queued（origin-only，未 claim） | 不存在 | 无 execution；重扫阶段 | P1/P2/P4 | `claimNextRescan` 可选 | `claimNextRescan`（E→running）→`repository.ensureTask({rescanId})` 新建任务＋关联→`executeTask` | `claimNextRescan`（repository.js:363—368） | 可继续；F11/F12 |
| 4 | running（claim 后、ensureTask 前） | 不存在 | 无关联；认领窗口 | drain 重扫阶段 | repository.js:363—368 → engine.js:213—214 之间 | `ensureTask` 新建任务＋关联→`executeTask`；若退出→R1 的 `queue.recover` 使 E→queued 回 #3 | `claimNextRescan`＋`updateRescan`（repository.js:363—368、385—388） | 窗口可愈合；F13-02-w1 |
| 4a | running | **queued（新建 T，executeTask 进行中）** | 本次关联；轮已 running（engine.js:120 只写轮状态）、任务仍 queued——`repository.js:99—105` 建 T 一律 queued，重扫路径 `engine.js:213—217` 不经 `claimNext`、无任务 running 写点，取数 await 期间停留 | drain 重扫阶段 | `ensureTask` 已提交→`executeTask` 进行中 | 成功：`executeTask` 内部先 `scheduler.complete` 写 done（engine.js:147）→ 返回后调用方 `getTask` 读状态→`updateRescan` 结算（engine.js:218—219）；失败：catch→`failRetryable` 返回、不写 done（engine.js:149—157） | `crawl_task.status` 经 `repository.getTask`（repository.js:107—109）；`rescan_queue.status` 经 `updateRescan`（repository.js:385—388） | 可继续；F14-03 新增格（r14 漏列的真实可达格） |
| 5 | queued | active（queued／yielding／running 合并，见上；running 仅旧进程崩溃遗留，R1 先回 queued，不重启不出现） | 本次或历史关联；重扫阶段 | P1/P2/P4 | 普通 claimNext 被 `isClaimable` 排除 | `claimNextRescan`→`ensureTask` 复用 T→`executeTask` | `findActiveTaskByArtist`（scheduler.js:55—57）＋isClaimable EXISTS 查询 | 可继续；F10/F11/F13-04 |
| 6 | queued | failed_retryable | 本次/旧关联保留；重扫阶段 | P1/P2/P4 | `claimNextRescan` 可选 | `ensureTask` 不复用 failed（新建任务＋新执行轮关联）→`executeTask`；旧 T 留历史 | ACTIVE_TASK_STATES 不含 failed_retryable（repository.js:10） | 可继续；F11/F12 |
| 7 | running | running／yielding | 本次关联；执行中（复用被 claim 的 active T，或执行中 atBoundary 让位） | drain 执行期 | `executeTask` 进行中 | `executeTask` 返回→`updateRescan` 结算 | `getTask`（engine.js:218）／`updateRescan`（repository.js:385—388） | 可继续；F12/F13-04 |
| 8 | running | failed_retryable | 本次关联；catch 相位 | `executeTask` 失败返回 | engine.js:149—157 | `updateRescan(entry,'failed_retryable')` | `scheduler.failRetryable`（engine.js:155）＋`updateRescan`（engine.js:223） | 可继续；F11 |
| 9 | running | done | 本次关联；engine.js:147 已持久、:219 前 | 结算窗口 | engine.js:147 → :219 之间 | `updateRescan(done)`→入口 3 `advancePartialRelease({artistId})`→`onCrawlSettled`（rescanRoundsOf 逐轮）→`requestDrain` | `scheduler.complete`（engine.js:147）＋`getTask`（engine.js:218） | 可继续；F13-02-w2 |
| 10 | queued | done | 关联保留；:219 前中断→R1 | R1 | queue.recover E→queued；scheduler 保留 done | `claimNextRescan`→`ensureTask` 不复用 done（新建任务＋新执行轮关联）→`executeTask`；旧 T.done 留历史 | `queue.recover`（queue.js:18—22） | 可继续；F13-02-w2 |
| 11 | failed_retryable | done | 关联保留；:219 写失败、:223 成功 | 结算失败窗口 | engine.js:219 → :223 | `promoteFailedRescan({snapshot, skipIds})`→`claimNextRescan`→`ensureTask` 新建任务→`executeTask` | `listRescanByStatus`＋`promoteFailedRescan`（repository.js:372—378） | 可继续；F13-02-w2 |
| 12 | failed_retryable | queued／failed_retryable | 关联保留；drain 重扫阶段 | P1/P2/P4 | 快照 id 未尝试 | `promoteFailedRescan({snapshot, skipIds})`（每 id 每 pass 至多 1 次）→`claimNextRescan`→`ensureTask`→`executeTask` | 同 #11 | 可继续；F11/F12/F13-01 |
| 13 | failed_retryable | running／yielding | 关联保留；跨进程 | R1 | queue.recover E→queued；scheduler.recover T→queued | 回 #5/#6 的 `ensureTask`→`executeTask` | `scheduler.recover`＋`queue.recover`（启动链恢复前导内） | 可继续；F9/F11 |
| 14 | done | done（当次结算 T） | 历史关联可另有未定；返回前 | 入口 3（E done） | engine.js:219 后 | `advancePartialRelease({artistId})`→`onCrawlSettled`（rescanRoundsOf 逐轮）→`requestDrain`；两者完成前不得称稳定完成 | `updateRescan(done)`（engine.js:219） | 非稳定；F9-01/F13-03 |
| 15 | done | done | 历史旧 T=queued／failed_retryable（旧执行轮残留） | P5 的 retryPass | engine.js:188—191 | 旧 T 回 queued→`claimNext` 执行一次（revisited 全复用、不在旧轮复制候选）→旧 T done；E 保持 done、不再结算 | `listTasksByStatus(['failed_retryable'])`（engine.js:188—190） | 可继续；F13-02-w3 |
| 16 | queued | 不存在 | origin=NULL、无 execution；重扫阶段 | P1/P2/P4 | `claimNextRescan` 可选 | `claimNextRescan`→`ensureTask` 新建任务＋关联→`executeTask`；入口 3 `rescanRoundsOf` 跳过 NULL，仅 execution=H 唤醒 `runPending` | `claimNextRescan`＋`rescanRoundsOf`（repository.js:372—378 区段） | 可继续；F9-01/F12 |
| 17 | done | 不存在／queued／running／failed_retryable（当次结算 T） | 任意 | — | 无 | 无——`engine.js:219` 仅在任务存在且 `settled.status==='done'` 时置 E done，其余结算分支落 failed_retryable | `getTask`（engine.js:218—219）反证 | 不可达（不是稳定终态）；F13-02 |
| 18 | 任意 | settling | 任意 | — | 无 | 无——`crawl_task` 状态机无 settling 写点：`scheduler.complete`→done、`failRetryable`→failed_retryable、`claimNext`→running、回队 `updateTask`→queued；settling 是 `crawl_round` 状态（`markScanComplete` 写轮不写任务） | `scheduler.js:50—90`＋`engine.js:114—158` 状态写点反证 | 不可达；F14-03 反证格 |
| 19 | yielding（E 状态） | 任意 | 任意 | — | 无 | 无——`rescan_queue` 状态机无 yielding：`updateRescan` 只写 queued/running/failed_retryable/done（repository.js:385—388）、`queue.recover` 只回置 running/failed_retryable（queue.js:18—22） | repository.js:385—392 反证 | 不可达；F14-03 反证格 |

表后六格＝`ensureTask({rescanId})` 单事务的新建/复用 × 三断点（观察值与 §6 683 行 `::'683 ensureTask事务断点'` 六格变体一一对应，O15-03；**唯一契约**——§6 的 683／687 行只引用本表，不另写第二套预期）：

| 分支（关联行键＝`(E,T.round_id)`＝`rescan_execution_round(rescan_id, round_id)`；复用任务 T1 ≠ 复用关联行） | 断点1：任务 INSERT 后、关联 INSERT 前 | 断点2：关联 INSERT 后、COMMIT 前 | 断点3：COMMIT 后、`executeTask` 前 |
|---|---|---|---|
| 新建（task INSERT 必发生；本次键必未提交——新建任务必用本次新开轮，「新建×已提交」象限不可达） | 回滚：本次任务无、关联无——读值 **0 行**、写增量 **0**；观察 `task.id` 不存在、本次键 `(E,T.round_id)` count=0；重启后 `claimNextRescan`→`ensureTask` 重新建 | 同左（两写同一事务，一起回滚；读值 0／写增量 0） | 提交：本次键新增 1 行——读值 **1 行**、写增量 **+1**；观察 `task.id` 存在、本次键 count=1；重启 `ensureTask` 复用该任务，只执行一次 |
| 复用（task INSERT 不发生；关联 `INSERT OR IGNORE` 只吞本次键已存在、不吞新键；按「本次键 `(E,T1.round_id)` 是否已提交」分叉——终止读值口径见下注） | 本次键已提交（首登记 `(E,H1)` 已 COMMIT——如 T1 取数 await 中退出、重启后重扫源再认领同 E 复用 T1）：回滚不动已提交行——读值 **1 行**、写增量 **0**，T1 与旧关联不变，重启 `ensureTask` 复用 T1、零新增；本次键未提交（本次事务首写该键；含 r16 真实路径——`(E1,H1)` 已提交、T1 回 queued 后新 POST 提交 E2 复用 T1 时本次键＝`(E2,H1)`）：回滚——读值 **0 行**、写增量 **0**（T1 与旧键关联保留，重启复用 T1 并补写该 1 行） | 同左（回滚：本次键已提交→读值 1／写增量 0；本次键未提交→读值 0／写增量 0） | 提交：本次键已提交→IGNORE 吞同键——读值 **1 行**、写增量 **0**；本次键未提交→新键不被 IGNORE 吞——读值 **1 行**、写增量 **+1**。**两子分支 COMMIT 后各自本次键恰 1 行、T1／E 各只执行一次** |

六格只有这一套预期，按「新建任务／复用任务」×「本次关联键已提交／未提交」四象限读值（F15-02／F16-02；新建×已提交不可达）：本次键已提交（复用·旧键）⇒ 三断点一律该键 **读值 1 行、写增量 0**（断点3 的 `INSERT OR IGNORE` 只吞同键已存在）；本次键未提交（新建格、复用·新键格）⇒ 断点1/2 回滚 **读值 0 行、写增量 0**、断点3 提交 **读值 1 行、写增量 +1**（新键不被 IGNORE 吞）。终止读值口径＝事务外已提交快照对 `rescan_execution_round` 按 `(rescan_id, round_id)` 主键逐键计数（019 既有表既有主键，经既有连接只读观察，不新增表/列/状态/导出面；多 E 共用同一执行轮时各自键独立为 0/1）。§6 的 683 行同名表述按本句读，不得写成与两子分支读值互斥的第二套。

#### 2.4.1-b 例外资格持久分支推导表（F14-01；统一判定函数 `partialReleaseEligible` 的 (a)／(d)——恢复不传 `failureSite` ⇒ (c) 恒假；`recoverablePartialRelease` 双口径并入，F16-01；(b) 支路已删除，F17-02）

本表是统一判定函数 `partialReleaseEligible`（:566）【例外资格】持久分支 (a)／(d) 的真值推导账，不是第二判定函数；判定对象＝(roundId, artistId) 组的待发布集合（candidate ∪ gate_pending，`repository.listWorksByState` 同一查询），行＝组内持久事实，全部由既有列与既有读面判定，**不新增状态列、不新增第二完成标志**。持久资格有 R1（扫描完成事实已提交）与 R7（关联重扫扫描已取尽）两种已落库业务事实；R2 的部分发布事实不参与资格（F17-02）；不含以「轮内有失败」为唯一前提的分支（F15-01；R7 的前提是扫描取尽这一独立事实，不是失败本身）；(c) 只在入口 1 携相似度位点时求值（证据＝该组未完成集合逐件的现态绑定确定性失败证据，:566），恢复不传 ⇒ 恒假（R3 行），R4—R6 一律零迁移、零发布；R7 在恢复时可由 `scan_exhausted` 持久事实判真。

| # | 组内持久事实 | 读面（表／列／导出函数） | 结论 | 后续动作（真实函数） |
|---|---|---|---|---|
| R1 | 该组登记任务行存在且全部终态 `done`（扫描完成事实已提交、推进未提交——入口 1/2/3 的「终态提交→推进」中断窗口） | `crawl_task.status`（该 roundId＋artistId 的登记行）；`repository.roundHasUnsettledTasksForArtist(roundId, artistId)=false` 且登记行数＞0 | 可续办 | `markScanComplete(roundId,{artistId})`→`applySimilarity(roundId,{artistId})`（同一②画师域两步） |
| R2 | 组内已存在 released／partial_released 行——**观察行，不参与【例外资格】**（原 (b) 支路删除，F17-02：先合法部分发布无法授权后来才扫到的新候选）；组能否续办仍只按 R1／现场 (c) 另判 | `crawl_work.release_state`（已发布集合读面）——消费者＝最终成员扩员／view（§2.1）与 `closeIfIdle`／`roundSettledOf` 残留计数，均非资格判定 | 不授权（资格按 R1／(c) 另判） | 无（同组 R1 成立则按 R1 两步；任务未终态时候选留 candidate，等重试链的 live 入口 1） |
| R3 | GM-325 失败例外（少数作品相似度持续失败）——**恢复入口不携 `failureSite`，(c) 不求值，一律判假、不放宽**（:566 定稿：例外只由入口 1 承担；相似对终态失败行不作恢复输入——恢复只走 (a) 或 R7 (d) 持久分支，F14-01／F15-01 不因新增事实读面而放宽）；任务/失败既有列本身仍不能区分两类失败（同 stage('crawl')、`detail.type` 同值、261-09/10 禁按 reason 猜；「已准入候选缺最新成功回执」亦不足为判据——尺寸未确认的合法候选同样无回执），故恢复不据此判。GM-325 例外只由入口 1 的现场位点＋整组证据承担（:414／:566 (c)——事实①任务本次执行已失败在案＋事实②未完成集合逐件现态绑定证据（:566——现态 `unavailable`／`ready`＋`undecodable` 在案行；`pending` 一票否决），无次数判据、不读 `fail_count`；入口 2/3 走 (a) 扫描完成事实，不靠失败上下文），中断的推进由 P1 重试链重执行任务、再失败时重入入口 1 愈合（§6 683 行 F15-01 正例） | `crawl_task.status`（事实①）＋判定时点现态＋`undecodable` 在案行（仅入口 1 的事实②，:566；恢复不读） | **不可续办（判假）** | 无（零迁移零发布；该组候选留 candidate，等待任务重试的 live 入口 1 推进） |
| R4 | 仅成功回执、任务未终态（queued／running／failed_retryable），纯正常扫描中断（已写回执、尚有记录未扫；组内即有部分发布事实亦不授权——R2 观察行，F17-02）；R3 判假的失败例外组同落此格 | 同上读面；`roundHasUnsettledTasksForArtist=true` | **不可续办**——该组没有扫描完成事实、R1 假（失败例外在既有读面不可判，见 R3；部分发布事实不参与资格，R2），恢复不得把没跑完的轮当完成 | 无（零迁移零发布；b 留 candidate 等具名入口；`closeIfIdle` 全量计数不关轮） |
| R5 | 组内无任何待发布行（candidate/gate_pending 皆无） | `listWorksByState` 空集 | 不进入判定（无组） | 无 |
| R6 | 另一画师已发布／轮已 settling | `crawl_work.release_state`（其它画师行）、`crawl_round.status` | 不改变本组判定——组级事实独立求值，互为噪声 | 无（本组按 R1—R4 独立判定；同轮已获准组照常推进） |
| R7 | 关联重扫扫描已取尽（该 rescan_id 的 `crawl_task_event kind='scan_exhausted'`）但队列项仍 failed_retryable；组内有成功回执与失败残留 | 该 rescan_id 的 `scan_exhausted` 事件、`rescan_execution_round`、`listLatestPairReceipts` | **可部分发布（F-12 / GM-325 的 (d)）**——成功行先入流，失败行留 candidate/gate_pending 继续重试；不要求 (c) 的逐件全量确定性证明；(d) 只要求逐件必要页对各为终态、其中至少一对在判定时点现态仍为确定性失败（`:566` 同一判定；`:419` 只是 boundary 筛选，不是资格判定），一次可重试失败不触发 | `markScanComplete(roundId,{artistId})`→`applySimilarity(roundId,{artistId})`（同一画师域两步，只发布有成功回执的行）；E 保持 failed_retryable，整轮 `roundSettledOf` 仍 false |

恢复对每组调用同一 `partialReleaseEligible({roundId, artistId})`（不传 `failureSite`——(a)／(d) 与【可发布行】在同一函数内一次求值，F16-01 不再两段判；(b) 支路已删除，F17-02），为真才发布；R7 的扫描取尽事实可持久判，(d) 在恢复时同样成立、只发布有成功回执的行；R4 的负向断点（普通扫描中途重启 → b 仍 candidate、不入流、`closeIfIdle` 不误关、同轮另一已获准组不受影响）挂 §6 683 行 F14-01 断言。

- **扫描取尽事实（F-12）**：`executeTask` 在最后一个账户的最后一条记录处理返回或确定性抛出后（账户记录集为空时该账户循环正常结束也算），经唯一写者 `repository.markScanExhausted({ taskId, roundId, artistId, rescanId })` 追加 `crawl_task_event kind='scan_exhausted'`（按 task 幂等；重扫执行必带 rescanId，事件归属该队列项）；只表示记录遍历完成、不表示比较完成；供 `hasUnfinishedRescanScanForArtistRound` 判【可发布行】，不参与 `roundSettledOf`（失败项仍 failed_retryable，整轮仍 running）。
  ④重启：failed_retryable 与已 partial_released 行均持久；恢复后重试失败再入推进点（前提重判）；T.done 先于 E 结算的窗口、认领后未登记的窗口与新/复用六格见 §2.4.1。
- **执行顺序（对齐现行 engine）**：候选 → 每条记录 `processRecord` 内 `pairs.similarity` → 回执 `appendTaskEvent` → 任务完成 `afterTask` → `markScanComplete` → `gates.applySimilarity` → 已发布集合 → 瀑布流读模型 → `SIM/RUN` 建轮/恢复（runPending 重新判完成＝相关轮 settle 后扩员与结轮的既有合法入口，§2.1；runPending 的生产发起者只有五个，全部汇入同一函数：①组合根注入的 `onCrawlSettled`（§2.4 ⑤①②③）②`resume()` ③`startForSelection` 建轮即求值（§2.1，F-02）④封面就绪 `kickCoverSettled`（§2.4 F-04，唯一订阅）⑤executor 落 completed 后的 pair-completed 订阅（F-06，仅触发现有投影）——无其它调用方，F14-05）。**首次 `pairs.similarity` 调用发生在 `markScanComplete` 之前，`releaseSet(roundId)` 为空**，因此必须读 `admittedPagesOf` 而不是发布后 `pagesOf`。
- **未就位条件与撤出范围（F-15，取 a）**：`comparePair`（§2.1 登记的 `SIM/CMP` 本批落码并显式注入；级联阈值常量为固定字面常量、非待定项）或 `coverProvider`（**[待依赖 @B06]**：`coverOf`／`factsOf`／`coverStatesOf`／`coverStatesOfPair`／`subscribeCoverSettled`）缺一，组合根不构造 `SIM/EXEC`、`pairs`、`warmAdmitted` 与 `createCrawlEngine`；**runner 的 `executor` 必传契约不变**——未就位时组合根不构造 `SIM/EXEC→SIM/RUN`，因而不存在「必传 executor 却构造不出来」的半装配 runner；683 因此为 `partial`（§1 第 683 行、§6 第 683 行）。**受影响而显式撤出的 B04 任务消费＝`createCrawlEngine` 生产构造、`engine.js:88` `pairs.cover`、`engine.js:93` `pairs.similarity`、`afterTask`/rescan-execution 的 `onCrawlSettled` ⑤ 接线与入口 3 `requestDrain` 接线**；这些调用点在本批一律标 `[待依赖 @B06]`，不判已交付，不以测试替身驱动生产链。`POST /api/waterfall/refresh` 的**视图刷新不属于撤出范围**——只要有 `viewId` 就沿既有 refresh 返回 200 与视图结果，绝不因封面/引擎未就位返回 503（唯一权威＝§2.2 `listMarkers` 注释 755 段）；未就位时只跳过 `submitCacheRescan`→`queue.submit`→`requestDrain`→`executeRescanEntry` 的缓存补扫追加，`crawl_task` 零新增、`listMarkers` 零调用。缓存补扫资格不在本入口重判：唯一判定＝`WF/REPO:recoveryOf`（:392），提交只提交扫描，R 达标不跳过更早失败/未尝试段。保留交付＝不依赖封面/比较器的建轮/成员扩展/完成判定、**已注入 `accountBoundaryOf` 时**的 DPY 确认→展开→边界值→target 落账（未注入时按 §2.3 返回 503 `dpy_account_provider_unavailable`，零 computation／target／账号结果／marker 落账，F03）、HTTP 只读面与前端消费段；B04 既有 repository/queue/startup 与 B04 测试不撤出。接入条件＝本批比较器落码注入＋B06 coverProvider 注入后，按 §2.4 阶段顺序构造 engine。欠账与去向见 §5.1（683/684）。

### 2.5 资源边界与给前台让位（686）

既有仲裁接口（不新建调度器）：

- `platform/port-pool.js#acquire`：图片/Ajax 槽位按 `tier` 排队，基础档为 预览(1) > 下载(2) > 后台(3)，同档 FIFO；既有公平提升分支保留——下载等待超阈值升至 rank 0。M5 不重写该比较器，竞争断言按真实 `acquire` 语义验证。
- `crawl/scheduler.js#claimNext`／`atBoundary`：抓取任务按档位认领（当前勾选＝档 1）、作品边界让位——「检索」类前台工作的既有优先面；两者共用同一个 `isClaimable(task)` 判据（§4 scheduler 行），被挡 queued T 不参与认领/更高档计数。

M5 的调用方式与资源边界：

1. 相似执行环只以 `tier:'background'` 申请图片/网络资源（封面事实由 @B06 提供方经**同一** `portPool` 取得），不申请 `preview`/`download` 档、不并发占满槽位（每次一对，取得即用、用完释放）。
2. 执行环以「一对」为工作单位，对间 `await new Promise(resolve => setImmediate(resolve))` 真实交还事件循环（不 `await` 已解决 Promise）；`GET /api/waterfall`、`GET /page`、`POST /refresh`、排序与筛选在同进程内先获得执行机会，随后 runner 继续。
3. 不新增暂停/取消/优先级入口（PF-048/G03），不复制池的档位判定。

M5 不自行实现封面请求：M5 只经 @B06 的 `coverOf(ref)` 发起（F-02／F-04），提供方必须以 `background` 档走同一池，`factsOf`／`coverStatesOf` 同源；若接入时不遵守该档位，视为接入不成立（失败的证据按 §6 686 的竞争场景断言）。

前台执行段归属：加载/跳页/刷新/排序由本进程 HTTP＋`WF/VIEW` 承担（既有），高清预览槽位属 B05 M4、正式下载通道属 B06——M5 不新增前台执行段，也不改变它们的档位。

### 2.6 前端消费

```js
// src/web/waterfall/waterfall-api.js
fetchSimilarityRound(artistId, roundId) -> Promise<{ artistId, roundId, status, completedAt, completedSeq, reordered, clusters }>
//   roundId 透传为查询参数（§2.3 定轮查询契约；不带 roundId 才走 latest）
fetchCompletedRoundsSince(artistId, afterCompletedSeq, limit = 20) -> Promise<{ rounds, nextCompletedSeq }>
//   F-05：按 completedSeq 升序补取未读完成轮；缺省 afterCompletedSeq 时只取基线（rounds=[]）
markDpy({ anchorWorkId, retryOf }) -> Promise<{ computationId, decisionSeq, results }>
//   确认框确认后调用，confirmed 恒 true；retryOf 只用于失败集合重试（F-08）。
//   computationId 缺失/非正整数 → 抛 `dpy_computation_id_missing`（类型化用户可见错误），不重试、不回退全量。

// 纯函数
// similarity-model.js
similarityRoundUrl(artistId, roundId) -> string   // 消费方＝waterfall-api；roundId 拼入查询串
similarityRoundsUrl(artistId, afterCompletedSeq, limit) -> string   // F-05 跨断线补取；缺省 after 时不带该参数
similarityCursorKey(artistId) -> string   // localStorage 游标键（每画师一个高水位，不存轮状态）
readSimilarityCursor(storage, artistId) -> number | null   // storage 注入（浏览器 localStorage）；缺省＝尚未建立基线
writeSimilarityCursor(storage, artistId, completedSeq) -> void   // 只增不减；写方只有 WaterfallPage
isInScope(artistId, currentSelected) -> boolean   // F-06／F-11 画师范围唯一实现；两次调用同一函数
// dpy-model.js
dpyAnchor(card) -> { anchorWorkId } | null   // 消费方＝CardContextMenu 的 mark-dpy（页不参与定位）

// src/web/waterfall/similarity-session.js（唯一 EventSource 仍是 shell/panel-stream.js；会话级订阅与完成消费门）
createSimilaritySession({ fetchRound, fetchSince, storage, selectedArtists, notify }) -> { start, stop, flush, subscribeApplied }  // 仅 web/main.js 构造一次（应用会话）
publishWaterfallEvent(detail) -> void；subscribeWaterfallEvents(cb) -> unsubscribe  // 写方＝web/main.js；读方＝session.start（一次），WaterfallPage 不直接订阅
```

完成事实的一次性消费（GM-319/320 前端段）：

- **逐组实时更新（684-01／GM-301）的唯一消费动作**＝**B08 右侧固定通知栏的 A01 状态条目**（`GENERAL_LOCKED` A01／`G-CAND-111`；M5 只发事实、B08 渲染，§5 已登记）。**条目创建（F-04）**＝`similarity-started` 事实（§2.1 建轮即发、§2.3 载荷）——零分组轮自任务开始即有可见状态（0 组「相似度检索中」），不等首个 group 事件；条件＝该 `(artistId, roundId)` 的 A01 条目存在且任务仍在进行；动作＝服务端已按 §2.1 逐组物化**整体替换本轮簇行**（物化只服务持久化与完成，不参与进度口径），条目读 `GET /api/waterfall/similarity/round` 的 `clusters`＝`SIM/REPO:listLiveClusters({roundId})`（运行中含未 settle 的 N）；`similarity-group` 只作触发，其 `clusterCount` 同源＝listLiveClusters 当前集合大小（§2.3——**禁止对事件累加计数**，F-12；同一 `clusterId` 重复事件不重复计数仅用于幂等）；可观察结果＝条目进度文本/数字立即变化（即使用户已离开该画师瀑布流，A01 要求立即更新）。**不移动卡片、不改排序、不弹窗**（GM-319 rule/1）；`similarity-group` 不调用 `refreshView`。M5 可运行证据＝`'684 逐组事件'`（每组落账恰一条事件、`clusterId` 可在本轮簇集合解析、`clusterCount` 与 listLiveClusters 当前集合大小一致）；可见面断言＝`'684 A01 逐组进度'`（条目 N→N+1，@B08）。方案内其余 `similarity-group` 出现（§2.1／§2.3／§2.4／§6）均只引用本节同一消费动作，不另立第二个消费者。
- **触发**＝SSE 事件 `kind==='similarity-complete'`；每轮只由 `SIM/RUN:completeRound` 发一次，载荷带 `roundId`。
- **画师范围判据（F-06／F-11）**＝完成事件的 `artistId` 必须属于**动作执行时**的应用当前选择（session 注入的 `selectedArtists()`，离开瀑布流页仍存在；不取页内局部状态）。唯一实现＝`similarity-model.isInScope(artistId, currentSelected)`；事件进入时调用一次（不属于→不 GET、不刷新、不回顶、不登记），**完成 GET 返回后、`refreshView` 前以当时 selected 再调用同一函数**（防等待期取消选中 B 后仍重锚 A-only 新视图）——两次是同一判据，不是两套范围规则；第二次为假→不刷新、不回顶、不通知、不登记。落点＝`similarity-session.js` 的 flush 内核（WaterfallPage 只在 applied 后刷新视图）；A-only 页收 B 完成事件（含 B 查询跨过取消选中）后顺序不变，断言＝§6 1068 `'1068 无关画师完成不重锚'`。**核对**＝通过范围判据后，按事件里的 `artistId, roundId` 调 `GET /api/waterfall/similarity/round?artistId&roundId`，要求返回同 `roundId` 且 `status==='completed'`（017 完成事实唯一权威；SSE 只是触发器；**这是唯一完成判定，不再经辅助函数复判**）。**不以当前最新轮等于事件轮为前提**，所以 R1 complete 后真实 GET 已建 R2 running，仍能消费 R1；completed 只由 runner 的真实完成判据（该画师该所属轮真正 settle＋页对终态）产生——前端不重推所属轮身份、不纠正上游范围，错发完成在 §6 684 的身份断言层阻断。
- **一次性消费的唯一闸门＝session.flush 串行链＋持久游标**：`similarity-session.js` 的 `flushChain` 使 mount 补取与 SSE 触发在同一会话内串行——第二个 flush 必须等第一个完成并重读游标，故 `completedSeq=4` 的两个入口只有一个能处理 seq5；某轮完成动作成功后其 completedSeq 已 ≤ 游标，任何后续事件/重连都不再包含它，离页再回页同样从游标起算（R7-07）。不另设组件内去重表、不建第二份轮次权威；flushChain 是 §3 登记的会话状态，不是第二游标。
- **动作（完成消费与视图刷新分离；reordered 只决定通知文本，语义唯一权威＝§2.1 completeRound）**：session 核对返回 `status==='completed'` 且动作时范围判据仍真 → 先写完成事实并调 `notify({artistId,roundId,reordered})`（唯一提示事实，B08 只渲染；离页也执行），再向已挂载页发 `applied`；有挂载页且范围仍真时该页 `refreshView({ preserveAnchor:false })`＋回顶，**`reordered` 真/假同此动作**（false 时权威全序与完成前相同，无可见位移）。通知文本按 `reordered`：true→合并提示「相似度检索完成，瀑布流顺序已重排」，false→仅「相似度检索完成」。`refreshView` 落回既有刷新职责（`WaterfallPage.vue:317—344`）：无挂载页/刷新失败/未提交只影响画面位置，不回滚完成事实与 notify（GET 未完成才不登记不通知）；e2e 覆盖分支，§6 688；不建第二条刷新链。
- **普通更新保位**：`similarity-group` 不触发全流重排、不移动卡片；其它已发布瀑布流变更继续沿既有 GET/refresh 更新链出料，并保留当前浏览锚点。只有整轮 `similarity-complete` 走「不保锚点」例外（1068）——该例外不因 `reordered=false` 取消，`reordered` 只决定通知文本。
- **B08 渲染面**：只消费 session 的 `notify` 事实（`artistId/roundId/reordered`），按 `completedSeq` 幂等；不持游标、不订阅 SSE、不造第二套完成判定，也不承担离页消费。
- **错过事件／跨断线补取（F-05／R7-05）**：不补发通知。唯一补取/消费路径＝`session.flush({artistId, roundId?})`——WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件都只调它，不设第二条推进路径；session 在应用会话内常驻，离开瀑布流页不退订、不停 flush。①无游标⇒`fetchCompletedRoundsSince(artistId)` 取基线（rounds=[]＋当前最大 completedSeq）只写游标、不回放；②有游标 c⇒循环取升序 `completedSeq > c` 的批次，逐轮按序「范围判据⇒GET 核对⇒完成动作」，**每轮成功后才把游标推进到该轮的 completedSeq**；任一轮失败或未提交 ⇒ 立即停止，游标停在最后一个成功的 seq，其后的轮（含序号更大者）一律不处理，下次 flush 从同一游标重试；③整批成功且 nextCompletedSeq > c 才继续下一批。**游标只推进到「升序未读列表中已连续处理完的最大 seq」**：completedSeq 是全表 MAX+1 的完成序、逐画师并不连续，故「连续」按升序列表位置判定、不按数字差 1 判定；绝不按 max(旧,新) 越过未处理的更小 seq——seq5 失败、seq6 成功 ⇒ 游标仍 < 5；重连补 5 后 6 已被游标判为已处理，完成动作只执行一次。游标只是 completedSeq 高水位，不是轮状态、不是第二完成权威；完成事实仍读 017。A01/右侧栏重连后按 017 现状恢复终态 [待依赖 @B08 渲染]。

| 组件 | 外部可见面 |
|---|---|
| `CardContextMenu.vue` | 新增 `mark-dpy(card)` emit；菜单项文本固定为「设置 DPY 历史标记点」 |
| `DpyConfirmDialog.vue` | props `{ open:boolean, anchor:object }`；emit `confirm`、`retry`、`cancel`；结果区展示逐 target 结果与 `computationId` 来源的失败集合，有失败时出现「重试失败项」（只显示、不写库）；无撤销项 |
| `WaterfallPage.vue` | mount 时调 `session.flush(当前画师)` 并订阅 `session.subscribeApplied`；只在本页挂载且范围真时执行「刷新＋重锚＋回顶」（reordered 不影响是否刷新，只影响通知文本）；卸载只退 applied，不持游标、不去重、不停会话；装配 DPY 确认与 `markDpy`，把响应 `computationId` 透传给 `retry` |
| `web/main.js` | 应用级创建一次 `similarity-session.js#createSimilaritySession` 并 `start()`（跨页面导航存活）；新增 `'waterfall-changed': (event) => publishWaterfallEvent(JSON.parse(event.data))`；不新增第二条 SSE |
## §3 状态持有者登记表

| 持有者文件 | 状态 | 谁写 | 生命周期 |
|---|---|---|---|
| `src/server/db/migrations/017_similarity.sql` → `similarity_round` | 轮次状态：`running/completed`、`completedAt`、`completedSeq`（完成序，`completeRound` 一次写入 MAX+1）、`reordered`、建轮冻结的相关抓取轮身份（完成判定的只读输入）；同画师可并存多轮 `running`（各绑不同相关轮，互不迁移） | 仅 `SIM/REPO` | 进入瀑布流或重启恢复时开始；自身页对终态且自身冻结相关轮 settle 并算出 `orderChanged` 后终止（旧轮不被新轮身份取代） |
| `src/server/db/migrations/017_similarity.sql` → `similarity_round_page` / `similarity_pair` / `similarity_cluster` / `similarity_cluster_member` | 轮次成员范围（建轮冻结＋相关轮 settle 后扩展增量，页行写入单一实现）、逐对终态事实（页身份＋`pair_origin`；`state='completed'` 带结果、`state='failed'` 带确定性 reason（017 新增列，列变更登记见 §7）——唯一写者 `SIM/REPO`，解码形态 2 的在案表示，资格证据现态绑定（:566））与页级簇成员 | 仅 `SIM/REPO`（`listRoundPages`／`listClusters` 只读派生） | 建轮冻结成员；扩展页在 settle 后增量入表（幂等）；配对事实随配对落账；簇按同一物化协议落账——逐组路径每对落账后经同一纯函数重算并整体替换、完成时对最终成员再物化一次（同一权威，演进收敛，结果确定性）；不存定位时间（按权威日期派生）；不因视图刷新重建 |
| `src/server/db/migrations/018_dpy.sql` → `dpy_marker` | 画师＋平台唯一历史边界 | 仅 `DPY/REPO` | `settleTarget` 判最新且全账号成功后与 target completed 同事务写入；后续请求只覆盖同一键，不建撤销态 |
| `src/server/db/migrations/018_dpy.sql` → `dpy_computation` / `dpy_target` / `dpy_account_result` | 计算批次状态（running/completed/partial/failed）、逐 target 状态（running/partial/failed/superseded/completed）、`decision_seq`（用户决定先后；重试继承源决定、初算 MAX+1）与逐账号结果；`latestDecisionOf` 由 `dpy_target.decision_seq` 最大值派生，`arbitrate` 是唯一仲裁 | 仅 `DPY/REPO` | 提交即持久（先落决定再执行）；重启只续 running target；partial/failed 属 target/computation 终态，不因整批部分失败而自动重跑 |
| `src/server/db/migrations/019_rescan_origin.sql` → `rescan_queue.origin_round_id` + `rescan_execution_round(rescan_id, round_id)` | 提交轮＝该重扫提交时该画师的登记活动轮（NULL＝无登记活动）；执行轮＝该队列项每次实际执行任务所属轮（复用既有 H1 时仍是 H1；同项可多 H，全部保留） | 提交轮仅 `crawl/repository.enqueueRescan` 写；执行轮仅 `crawl/repository.ensureTask({...,rescanId})` 在任务事务内以 INSERT OR IGNORE 追加；`hasUnsettledRescanForArtistRound` 只读 | 提交时 origin 一次写入、之后不改；每次 executeRescanEntry 以 ensureTask 返回的 task.round_id 追加 execution（可复用既有 H1）；queue.recover/失败重试回队不改两事实；供 GM-325 同一前提按提交轮或执行轮求值 |
| `src/web/waterfall/similarity-session.js` → 会话状态（SSE 订阅句柄、flushChain 串行门、每画师 completedSeq 游标、applied 订阅者集合、notify sink） | 会话级完成消费与分发；不存轮状态、不存簇、不作第二完成权威 | session.start 订阅一次；flush 串行推进游标；subscribeApplied 增删；notify 只调 B08 sink | 应用会话（跨页面导航存活）；start 前无游标取基线不回放；不落库、不重放 |
| `src/server/wiring/similarity.js` → `coverProvider.subscribeCoverSettled` 订阅句柄 | B06 封面就绪事件的一个消费者句柄（F-04）；不存事件事实、不缓存页状态 | 仅 wiring/similarity 订阅一次、进程退出时退订 | 进程会话；句柄随域销毁；事件幂等由 executor/complete 去重承担 |
| `src/server/wiring/similarity.js` → `executor.subscribePairCompleted` 订阅句柄 | 相似对 completed 落账后的增量投影通知（F-06）；只调 `runner.runPending({artistId})`，不存事实 | 仅 wiring/similarity 订阅一次、退订 | 进程会话；事件不重放，投影幂等由 buildClusters/complete 去重承担 |
| `src/server/crawl/drain.js` → `requestDrain` 串行门（draining／wake／autoBudget／启动链承诺引用／失败退避定时器句柄＋连续失败链计数，F-05） | 进程内 drain 串行化、一次自动续跑预算、恢复前导等待（F14-03：门内首段 await 组合根注入的启动链承诺，先于本进程任何 pass）与链结束时的失败退避重入调度（触发源/退避/终止条件＝§2.4 ③；触发含 failed_retryable 与可认领 queued 普通任务）；不存业务事实、不缓存轮/队列/映射 | 仅 `requestDrain` 读写；`runTasks` 不读写该门；承诺引用由组合根注入、只读 await——恢复状态真值仍只在持久表 | 进程会话；drain 链结束即复位、退避定时器触发或链成功清零即复位；不落库、不跨进程 |
| `src/web/waterfall/similarity-model.js` → 无状态纯函数（游标键/读写、isInScope） | 只提供 localStorage 游标的纯读写与画师范围判定；不持游标、不持 flush 链、不判完成 | 无（调用方传 storage；写方＝similarity-session.js） | 无状态；不落库、不跨进程 |

除上表外，M5 不新增模块级可变状态。相似轮次与 DPY 计算不在 runner/computation 闭包里另存进行态（pending 事实只回 017/018 持久表）；一次性消费身份由 similarity-session.js 的 completedSeq 游标承担（浏览器持久、每画师一键），flushChain 为 §3 登记的会话串行门，WaterfallPage 不持任何游标或组件内去重表；seq 交付状态唯一载体＝§1 归属表（683＝`partial`：本批＝接口签名＋装配契约＋测试替身证据，生产路径 [待依赖 @B06]；两段验收见 §6 第 683 行），本表不另持 seq 交付状态。
## §4 每文件一句职责

| 文件 | 一句职责 |
|---|---|
| `src/server/similarity/cluster.js` | 纯函数负责同画师页级簇构建、簇定位时间、簇块放置与全序变化判定。 |
| `src/server/similarity/pairing.js` | 纯函数负责按已完成事实制定可复用与新配对清单（`normalizePair`／`necessaryPairs`／`planPairs`）；实时封面读取已移出本模块（F-16，见下行）。 |
| `src/server/similarity/cover-state.js` | 封面现态投影：消费注入的 @B06 `factsOf` 与 `pairing.js:normalizePair` 导出签名，供 `coverStatesOfPair`（页对两端）与 `coverStatesOf`（作品级聚合）两个读面，唯一消费方＝gates 形态 2 条件②（经组合根注入，F-16）。 |
| `src/server/similarity/executor.js` | 逐对执行、复用与落账的唯一权威，admission 与 runner 共用同一实例；completed 落账后发唯一 `pair-completed` 通知。 |
| `src/server/similarity/comparator.js` | 比较算法：`metricsOfPair` 是唯一解码/重采样点（封面字节→`varianceMin`＋`direct`＋`aligned` 度量），`decideDirect`／`decideAligned`／`comparePair` 是纯度量层判定；导出 `CONSTANTS`，无外部 I/O（不读 DB/网络/配置）、无用户阈值（预估 ≤8,000 B）。 |
| `src/server/similarity/repository.js` | 017 五表（round/round_page/pair/cluster/member）的唯一写者负责轮次、逐对事实、簇结果与完成序游标读面（`listCompletedRoundsAfter`）。 |
| `src/server/similarity/runner.js` | 轮次编排负责建轮/配对清单/恢复，执行环经统一 `SIM/EXEC` 逐对落账、零 pending 也复用同一构簇投影，并判定完成与全序变化。 |
| `src/server/similarity/admission.js` | 准入后发布前的相似调用与已准入页预热（`warmAdmitted`）经统一 `SIM/EXEC` 完成必要检索，只返回结果/落页对事实，不写回执与发布态。 |
| `src/server/dpy/marker.js` | 纯函数负责目标键、锚点边界定位、已看判定、按键最新决定与全账号门槛。 |
| `src/server/dpy/computation.js` | DPY 编排负责确认后的勾选集展开、逐 target 独立处理、账号结果协调与重启恢复。 |
| `src/server/dpy/repository.js` | 018 四表（computation/target/account_result/marker）的唯一写者负责 DPY 标记、计算进度与 `decision_seq` 仲裁（`latestDecisionOf`／`arbitrate`）持久化。 |
| `src/server/dpy/routes.js` | DPY 端点负责参数校验、确认门槛与逐 target 成败返回。 |
| `src/server/db/migrations/017_similarity.sql` | 迁移负责相似轮次（含 `completedSeq` 完成序列）、簇、成员与逐对完成事实的结构。 |
| `src/server/db/migrations/018_dpy.sql` | 迁移负责 DPY 标记与计算进度的结构。 |
| `src/server/db/migrations/019_rescan_origin.sql` | 迁移负责给 `rescan_queue` 增列 `origin_round_id`（提交时画师最新登记任务所属轮；NULL＝无登记活动），并创建 `rescan_execution_round(rescan_id, round_id, PRIMARY KEY(rescan_id, round_id))`（每次实际执行任务所属轮的追加关联）——提交范围与执行范围的单一权威事实。 |
| `src/server/crawl/engine.js` | 抓取任务执行循环：负责 `executeTask` 单任务进度游标与失败落账、`runTasks` 单 pass 普通源认领；不含逐记录流水线、drain 门与重扫执行（预估 8,500 B，F-01 功能预拆）。 |
| `src/server/crawl/task-steps.js` | 单记录流水线与收尾步骤：准入→候选→尺寸→封面→相似回执、`afterTask` 全轮 guard 与 §2.4⑤①② 通知调用点；M5 只在此追加 `gates.advancePartialRelease` 三个调用点与 `markScanExhausted` 扫描取尽事实（预估 5,000 B）。 |
| `src/server/crawl/drain.js` | 唯一 drain 门：`requestDrain()` 串行化所有 kick（P1—P4）、启动链前导 await、链内一次 `setImmediate` 自动续跑；只经注入的 `runTasks` 执行单 pass，不持业务事实（预估 3,200 B，§3 状态持有者）。 |
| `src/server/crawl/rescan-execution.js` | 重扫队列执行编排：入口 failed 快照、`promoteFailedRescan({snapshot,skipIds})`、`claimNextRescan`、`executeRescanEntry` 与 `ensureTask({...,rescanId})` 执行轮关联；队列项 done 后对 `rescanRoundsOf` 逐轮发 `onCrawlSettled` 并调 `requestDrain`（预估 4,800 B）。 |
| `src/server/crawl/scheduler.js` | `ensureTask` 仅 pass-through 委托 `crawl/repository.ensureTask`；不再自持 find/create，任务与执行关联的唯一写点为 repository；`claimNext` 与 `atBoundary` 共用唯一 `isClaimable(task)`（内部只读查询 `EXISTS (SELECT 1 FROM rescan_execution_round x JOIN rescan_queue q ON q.id=x.rescan_id WHERE x.round_id=T.round_id AND q.status <> 'done')`）；claimNext 过滤候选、atBoundary 统计更高档时同样过滤；守卫覆盖 queued 与 yielding（被挡任务不会因让位成 yielding 而绕过）；被挡 queued T 留在队列、不抢占不执行，交给 executeRescanEntry 唯一执行；旧 find/create 体已删。 |
| `src/server/crawl/gates.js` | 门槛与统一入流唯一权威；M5 追加 `advancePartialRelease`（四入口及 `markScanComplete`／`applySimilarity` 唯一前提 `partialReleaseEligible({ roundId, artistId, failureSite? })`（例外资格 (a) 任务全 done／(c) 入口 1 携相似度位点且该组未完成集合逐件有现态绑定确定性失败证据——任务本次执行已失败在案＋逐件判定时点现态证据（读面＝组合根注入的 `coverStatesOf({workIds})`（@B06 `factsOf` 逐件聚合：任一页 pending→'pending'、否则任一页 unavailable→'unavailable'、否则 'ready'；同一提供方同一契约）＋页对两端现态读面＝组合根注入的 `coverStatesOfPair(pair)`（:108——形态 2 条件②：按页身份返回该页对两端当前 coverState，同一 @B06 事实源）＋`SIM/REPO:listPairFailures({ workIds, necessaryPairs })`（仅 undecodable 形态 2 条件③消费，签名与必要对提供见 :566），gates 不 import similarity／B06 内部，判据见 :566），与【可发布行】同函数同输入；组内已有发布行不参与资格，F17-02；`recoverablePartialRelease` 双口径已并入，F16-01），按画师域判定＋既有 `markScanComplete`/`applySimilarity` 编排——两函数增可选画师维度参数供推进路径按 (roundId, artistId) 行级收敛，无重扫前提的组保持既有全轮行为，有未终态重扫的组按同一 `partialReleaseEligible` 停在 candidate/gate_pending 且不发布；发布判定仍唯一归 applySimilarity，不建第二发布器），不改 `closeIfIdle` 语义。 |
| `src/server/crawl/gates.js`（恢复入口） | `recoverPartialRelease()`＝入口 4：启动时对全部未关轮的待发布集合（candidate ∪ gate_pending，`listWorksByState`/`pendingSet` 同一查询）按 (round_id, artist_id) 分组，**逐组调用同一 `partialReleaseEligible({roundId,artistId})`（不传 `failureSite` ⇒ (c) 恒假；持久分支＝§2.4.1-b 推导账——只有 R1 任务全 done→资格真；R2 部分发布事实不参与资格（F17-02）；R3 失败例外只由入口 1 求值、恢复判假（恢复不携 failureSite），R4 纯扫描中断（含 R3 判假组）→零迁移零发布）**，为真才执行同一画师域两步（资格与可发布行同一函数一次求值，F16-01）；覆盖「候选转 gate_pending 后、轮 settling 前」「done 后、advance 前」两类经 R1 愈合的中断；「已 partial_released 但任务未终态」的组不由恢复放行（F17-02）——由 P1 重试链再执行、再失败时重入 live 入口 1 愈合，**不愈合扫描未完成**；复用同一推进内核，非定时器、非映射缓存，不改 closeIfIdle 计数。 |
| `src/server/crawl/repository.js` | 010/013/015/019 表唯一写者兼跨域只读查询面；M5 追加画师维度只读查询（`latestTaskRoundForArtist` 轮身份、`roundHasUnsettledTasksForArtist`／`countPendingWorksForArtist` 画师维度未定/残留、`hasUnsettledRescanForArtistRound` 整轮终态前提／`hasUnfinishedRescanScanForArtistRound` 扫描取尽前提／`markScanExhausted({taskId,roundId,artistId,rescanId?})` 写 `scan_exhausted` 事实（重扫执行必带 rescanId）、`rescanRoundsOf(rescanId)` 重扫关联轮并集（origin∪execution，去重去 NULL））、`enqueueRescan` 的 `origin_round_id` 写点（提交时该画师最新登记任务所属轮）、`ensureTask({...,rescanId})` 执行轮关联写点（任务与关联同一事务；同一 rescan_id+round_id INSERT OR IGNORE 幂等）、失败回队唯一写者 `promoteFailedRescan({snapshot, skipIds})`（snapshot／skipIds 均必传、无缺省分支——O14-02；晋升集合＝入口快照 ∩ 当前仍 failed_retryable − skipIds，与 `requestDrain` 引用同一变量，不各写一遍），不改既有写路径与状态机；实测 19819 B、余 181 B——施工前按功能边界把 port_observation 段（:263—345，约 6 KB）同批拆至 `port-observation-repository.js`（同 `task-event-repository` 组合模式，原导出面不变），拆分与追加同批完成、各文件 ≤20000 B、不事后拆。 |
| `src/server/crawl/routes.js` | `POST /api/crawl/rescan` 端点：只做入参校验与 `queue.submit`，提交成功后调用组合根注入的 `requestDrain`（P2 kick；fire-and-forget，异常不改变已持久排队事实）；`requestDrain` 为可选注入——engine 未供货阶段不注入，端点仅持久排队（origin_round_id 照写）、不 kick、不报错，接线后由下一具名 kick（P1 启动或下一次 P2 POST）消费存量 queued 项（§4 消费者迁移表）；本文件不执行任务、不写队列状态。 |
| `src/server/crawl/queue.js` | 重扫队列的提交与重启恢复（`submit` 合并同画师 queued/running、`recover` 把 running／failed_retryable 回 queued、done 不回置）；不执行、不认领；恢复后由 P1 的 `requestDrain` 进入同一 drain。 |
| `src/server/crawl/port-observation-repository.js` | 215—247 端口观测行（追加/翻转/查询/每口聚合）的唯一读写面，组合进主仓库读面，不持产品逻辑。 |
| `src/server/artist-panel/stream.js` | 事件流在既有 SSE 上新增 `waterfall-changed` 事件类。 |
| `src/server/waterfall/routes.js` | 瀑布流路由在既有入口后追加相似轮次只读查询并触发进入即启动；`POST /api/waterfall/refresh` **恒执行既有 viewId 视图刷新并返回 200/视图结果**；仅当组合根注入 `submitCacheRescan(artistIds)`（createCrawlEngine 装配后）才在返回前追加勾选画师缓存补扫并 kick `requestDrain`（755 路径②的具名提交点，§2.2；未注入时零提交、绝不 503）。 |
| `src/server/waterfall/foundation.js` | 瀑布流基础：只构造 WF/REPO 与 WF/ORDER，先于相似域与 view 输出 `{ repository, orderProjection }`，不装配相似域。 |
| `src/server/waterfall/order.js` | 瀑布流可见全序的唯一实现：生成展示来源、调既有三项筛选、compareWorks 全序与簇块放置，导出 orderKeys 供 view 与 SIM/RUN 共用；不读相似域/017 内部表。 |
| `src/server/waterfall/domain.js` | 瀑布流域视图装配：接收 foundation（repository/orderProjection）与相似域只读面、markers，构造唯一 view；不另建第二个 WF 域，不反查相似域内部。 |
| `src/server/waterfall/view.js` | 视图编排只做读卡片行与按可见全序装配 payload（顺序全由 orderProjection.orderKeys 给出，本文件不筛选、不排序）；view 不向 runner 提供排序键、runner 不 import view。 |
| `src/server/waterfall/filter.js` | 筛选编排负责黑名单之外的 DPY 边界段（`applyBoundary` 只调 `DPY/MK:seenStateOf` 导出函数、不读 dpy 表）与补回突破谓词（756）；尺寸等硬准入仍只读复用 B02 准入。 |
| `src/server/waterfall/repository.js` | 读模型仓库在既有已发布集合上补按画师/平台的页日期事实与补扫恢复事实只读面（不复制准入/发布判定）。 |
| `src/server/http/routes.js` | 路由装配负责把相似轮次只读查询与 DPY 端点挂到既有路由表，并转交已装配域。 |
| `src/server/main.js` | 进程启动与组合根入口：打开 DB、按序调用 `wiring/similarity.js#createDpyFoundation`→`wiring/crawl.js#createCrawlFoundation`→`waterfall/foundation.js#createWaterfallFoundation`→`wiring/similarity.js#createSimilarityDomain`→`waterfall/domain.js#createWaterfallDomain`→`wiring/crawl.js#createCrawlEngine`→`wiring/http.js`（F-13 单向构造契约，§2.4）、listen、信号与启动前导编排；不内联任何域构造细节（预估 7,500 B，F-01 功能预拆）。 |
| `src/server/wiring/crawl.js` | 抓取域两阶段装配（F-10）：`createCrawlFoundation` 构造 crawl repository/rounds 与 M5 只读导出；`createCrawlEngine` 接收 `pairs`／`onCrawlSettled` 注入，构造 scheduler/queue/gates/engine/drain/rescan-execution 与启动链承诺（register→`recoverPartialRelease`→resume），返回唯一 `requestDrain`（预估 6,500 B）。 |
| `src/server/wiring/similarity.js` | 相似/DPY 域装配（F-13）两阶段：`createDpyFoundation({db,clock})` 先构造 018 repository（供 markers 注入）；`createSimilarityDomain` 消费 crawl/waterfall/dpy foundation，组装 `relatedRoundOf`／`roundSettledOf`，构造 017 repository、`SIM/CMP`、`SIM/EXEC`、`SIM/ADMIT`、`SIM/RUN`（`warmAdmitted` 注入）、`pairs`；`onCrawlSettled`＝`runner.runPending` 绑定引用；只订阅一次 `executor.subscribePairCompleted` 与 `coverProvider.subscribeCoverSettled`（预估 5,500 B）。 |
| `src/server/wiring/http.js` | HTTP 装配：组装 services/routes/handler 并挂既有路由与已装配域，不持业务判定（预估 3,500 B）。 |
| `src/web/main.js` | 根实例负责创建并持有唯一 `similarity-session`（应用会话）与把既有 SSE 的 `waterfall-changed` 载荷交给唯一事件分发入口。 |
| `src/web/waterfall/similarity-session.js` | 会话级唯一 SSE 订阅与完成消费门：一条 EventSource 订阅、flush 串行、游标推进、applied 分发与 notify（不存轮状态、不重放）。 |
| `src/web/waterfall/waterfall-api.js` | 前端 API 模块负责相似轮次/跨断线补取与 DPY 标记的本地 fetch 封装。 |
| `src/web/waterfall/similarity-model.js` | 纯函数负责相似轮次 URL、游标键/读写与画师范围判定（不持游标、不判完成、不存轮状态）。 |
| `src/web/waterfall/dpy-model.js` | 纯函数负责从卡片事实推导 DPY 锚点（作品身份）。 |
| `src/web/waterfall/DpyConfirmDialog.vue` | 模态负责 DPY 标记的用户显式确认、逐 target 结果展示与失败集合重试入口（F-08），无撤销项。 |
| `src/web/waterfall/CardContextMenu.vue` | 右键菜单在既有外链项后新增 DPY 标记项。 |
| `src/web/waterfall/WaterfallPage.vue` | 瀑布流宿主负责装配 DPY 确认、mount 时经 session 补取/订阅 applied 并执行「刷新＋重锚＋回顶」；reordered 只透传通知文本；不持游标/SSE 订阅；施工前置预拆（F-15）——DPY 确认装配先拆 `dpy-confirm.js`、会话订阅经 `similarity-session.js`，再动宿主文件。 |
| `tests/unit/similarity/cluster.test.js` | 单测负责页级簇构建、定位时间、块放置与全序变化纯函数。 |
| `tests/unit/similarity/pairing.test.js` | 单测负责配对清单与跨轮复用纯函数。 |
| `tests/unit/similarity/comparator.test.js` | 单测负责 `decideDirect`／`decideAligned` 逐门阈值内/外、旧实现输出对比、度量确定性与「无用户阈值入口」。 |
| `artifacts/B05/m5/comparator-vectors.json` | 度量层固定向量与期望判定（direct 五门成对、aligned 三门成对、串接例）；期望由 `legacy-similarity-spec.md` 逐门推导，非新实现输出；供 `'681 旧实现输出对比'` 读取。 |
| `tests/unit/similarity/comparator.fixtures.json` | 可选补充回归样例集（label/provenance、`canonicalSha256` 冻结）；规则层判据＝§6 681 五条＋旧实现输出对比，本文件不作唯一判据。 |
| `tests/unit/similarity/comparator.constants.test.js` | 单测负责 `CONSTANTS` 与 `legacy-similarity-constants.json` 逐键严格相等（键集合、数值、比较方向）。 |
| `tests/unit/dpy/marker.test.js` | 单测负责目标键、边界定位、已看判定、最新决定与全账号门槛纯函数。 |
| `tests/unit/waterfall/similarity-model.test.js` | 单测负责相似轮次 URL、游标键/单调推进与画师范围纯函数。 |
| `tests/unit/waterfall/dpy-model.test.js` | 单测负责卡片锚点推导纯函数。 |
| `tests/integration/similarity/round.test.js` | 集成负责真库轮次、配对复用、完成信号、封面就绪再入、重排判定、资源让位与重启恢复链。 |
| `tests/integration/similarity/admission.test.js` | 集成负责准入后发布前的相似接缝与已准入预热（空 `releaseSet`→回执→发布；F-02）。 |
| `tests/integration/waterfall/cluster-order.test.js` | 集成负责真实 view 的页级簇排序与「新轮运行中仍用上一完成轮簇」。 |
| `tests/integration/waterfall/dpy-filter.test.js` | 集成负责真实 view/HTTP 的 DPY 边界筛选、补回突破与不破尺寸准入。 |
| `tests/integration/dpy/mark.test.js` | 集成负责真库 DPY 确认展开、独立成败、最新决定协调与重启恢复链。 |
| `tests/integration/crawl/rescan-partial-release.test.js` | 集成负责重扫扫描取尽后的成功项先入流、失败项继续重试与整轮未完成分离（F-12）。 |
| `tests/e2e/waterfall/cluster.spec.js` | e2e 负责簇默认展开、无组别标记、完成只消费一次与普通更新保位。 |
| `tests/e2e/waterfall/dpy.spec.js` | e2e 负责右键、确认（只提交锚点）、不即时过滤与不误报完成。 |

**消费者迁移表（F14-04，`engine.enqueueRescan` 独立执行循环删除的唯一迁移账；迁移后该公开面生产＋测试零调用方，无 `--no-verify`、无改名绕测、无删断言）**

| 现调用点（文件:行） | 原语义 | 新入口 | 原断言去向 |
|---|---|---|---|
| `tests/integration/crawl/rescan-queue.test.js:109`、`:116` | 直调执行入口验「活动增量存在时不开始重扫」（:109 增量 queued 期提交后 entry 保持 queued；:116 增量完成后执行） | `requestDrain()`——**不许只换函数名**：改写为「普通源先清」语义——drain 内 `claimNext` 先认领并执行 queued 增量任务（可控取数阻塞观察），增量未终态期间重扫阶段不开始、entry 保持 queued；增量终态后同一链才进入重扫阶段认领执行。「活动增量存在时不越权扫」由 `runTasks` 源序承担（§2.4 ③） | 两条负向断言保留、观察面不变（增量任务推进计数＋entry 终态时机） |
| `tests/integration/crawl/rescan-queue.test.js:136`、`:159`、`:169`、`:187`、`:235` | 直调执行入口验 FIFO（:136/:137）、失败隔离与回队（:159/:169）、同画师合并（:187/:188）等 | `requestDrain()`（或真实 `POST /api/crawl/rescan`＋注入 kick）真实链 | FIFO、失败不阻塞、failed_retryable 回队重试、合并单次执行断言逐条保留 |
| `tests/integration/crawl/failure-stage.test.js:47`、`:68`、`:190` | 直调执行入口验失败阶段落账 | `requestDrain()` 真实链 | failureStage 经唯一写者落账断言保留 |
| `tests/integration/crawl/gates-flow.test.js` `:48` | 直调执行入口验 gate 流转 | `requestDrain()` 真实链 | gate 流转断言保留 |
| 生产 `src/server/crawl/queue.js:13` | `queue.submit` → `repository.enqueueRescan`（提交写点） | **不迁移**——这是提交边，不是被删的执行循环，勿与执行入口混淆 | 提交语义不变 |

删除面核验：迁移完成后 `rg -n "enqueueRescan\(" src tests` 仅剩 `crawl/repository.js` 定义与 `crawl/queue.js:13` 提交调用，engine 侧执行循环与全部测试直调归零。

`tests/e2e/waterfall/waterfall.spec.js`（实测 19992 B）与 `tests/integration/waterfall/view.test.js`（实测 19732 B、余 268 B）都不在本 M 触碰清单内；756 用例族落独立 `dpy-filter.test.js`、676/678/679 落独立 `cluster-order.test.js`，施工前按功能分文件，不产出超限文件再事后拆。`src/server/crawl/repository.js` 实测 19819 B、余 181 B——M5 追加画师维度只读查询前按 §4 拆分安排同批拆出 port_observation 段，拆分与追加同批完成、不事后拆。

`src/web/waterfall/WaterfallPage.vue` 现状 19452 B、余量 548 B——本批任何新增接线前先按功能边界预拆（F-15）：①DPY 确认装配拆 `src/web/waterfall/dpy-confirm.js`（确认框开合与 `markDpy` 编排，预估 1,600 B）；②相似完成订阅与重锚接线经既有新文件 `similarity-session.js`＋`similarity-model.js` 承载（宿主只留事件绑定行）；预拆与本批接线同批第一步完成，拆后宿主预估 ≤18,500 B。「新增代码使实测超 20000 B 时再拆」的触发条件删除——预拆先于接线、不压缩、不事后拆。
## §5 依赖顺序表

| 依赖 | 提供方 | 所在批次/M | 消费方与门控 |
|---|---|---|---|
| 已勾选画师、画师账号、`artist_selection` | `identity/repository.js` | B03 已交付 | `SIM/RUN:startForSelection`、`DPY/COMP` 读取账号与 target |
| 已发布集合与已准入未发布事实 | `crawl/gates.js`、`waterfall/repository.js` | B04／B05 M1 已交付 | runner 建轮只消费已发布 `cardsOf`；SIM/ADMIT 只消费 `admittedPagesOf`；不复制发布判定 |
| 相关整轮身份、画师维度完成输入与最终成员供给 | 既有 `crawl/repository.js` 持久事实（`crawl_task.artist_id`＋任务行主键 id＝任务登记序；轮次 id 只表轮创建序）＋M5 追加只读导出：`latestTaskRoundForArtist`（轮身份——该画师最新登记任务行所属轮，覆盖任务先行零作品、启动复用早轮与已发布两态）、`roundHasUnsettledTasksForArtist`／`countPendingWorksForArtist`（画师维度未定/残留）、`hasUnsettledRescanForArtistRound`（GM-325 整轮终态前提，同时为 roundSettledOf 第三条件——按 `rescan_queue.origin_round_id`＋`rescan_execution_round` 双关联；另 `hasUnfinishedRescanScanForArtistRound` 供【可发布行】判扫描取尽，§2.4）——组合根组装 `relatedRoundOf`／`roundSettledOf`，不调用 `closeIfIdle` 代读、不用全轮计数；终局扩员＝WF/REPO:`cardsOf` 既有读面（全画师已发布集合，画师维度天然隔离，不建第二份发布/抓取终态读面） | B04 事实已交付；画师维度只读导出为 M5 追加（非 B04 既有） | SIM/RUN 轮身份、完成信号、最终成员扩展、全流重排与恢复统一消费（§2.1）；轮身份、settled 消费、扩员供给三者同以画师维度既有事实为界；不复制状态机；无关旧轮残留与其它画师残留都不阻断（GM-326/GM-015） |
| 单条 SSE 广播器 | `artist-panel/stream.js` | B05 M4 已交付 | M5 只新增事件类，不新增第二条流 |
| 内容/版本事实、硬准入与补扫规则 | `platform/works/*`、`crawl/gates.js` | B02/B04 已交付 | DPY 只读边界事实；不接管准入；681 只消费事实 |
| 瀑布流排序投影（F-13） | `waterfall/foundation.js`＋`waterfall/order.js` | M5 新增（瀑布流基础阶段，先于相似域） | SIM/RUN 的 `orderOf` 与 WF/VIEW 共用同一 `orderProjection.orderKeys`；相似域不引用 view，构造单向无环 |
| 可比较封面/原图事实 | B06 封面缓存（seq 740—750） | B06 | 683 封面段与 684/685/686 执行段排在 B06 之后；681 不挂依赖批 |
| 比较算法实现 | `SIM/CMP` 规格复用（`artifacts/B05/m5/legacy-similarity-spec.md`：direct／aligned 级联 AND 门与固定阈值常量；规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范） | 已有规格（用户 2026-11-19 授权旧工程只读）；本批 M5 施工落码 | 681 验常量／逐门边界／度量确定性／无阈值入口／作用域五条＋旧实现输出对比＋真实读图差异（七项）判据；生产链就位仍待封面事实 @B06 |
| 资源让位（事件循环让出） | `crawl/engine.js`（§2.5，686） | B04 既有 | 686 后台任务对间 setImmediate 让出，不新建调度器 |
| GM-325 部分发布推进接缝 | `crawl/task-steps.js` 三入口＋`crawl/drain.js` 的 `requestDrain`（P1—P4 kick 合并、一次自动续跑；门内恢复前导，F14-03）；`crawl/gates.js`（`applySimilarity` 唯一发布判定、`advancePartialRelease`、`recoverPartialRelease`＋唯一判定函数 `partialReleaseEligible`——恢复准入双口径已并入，F16-01）；`crawl/repository.js`（`hasUnsettledRescanForArtistRound` 整轮终态前提／`hasUnfinishedRescanScanForArtistRound` 扫描取尽前提、`enqueueRescan` 的 `origin_round_id` 写点、`ensureTask({...,rescanId})` 执行轮关联写点、`promoteFailedRescan({snapshot, skipIds})` 唯一回队写者） | M5 补齐（019；原件 GM-324/325/326、687） | 683 真实链；推进按 (roundId, artistId) 收敛，发布仍唯一归 gates |
| 按账号历史边界事实 | 无提供方（`010_crawl.sql` 的 `crawl_work` 无 account 维；016/017 亦无） | 无既有承接批次；**本批不交付**（§5.2：需用户裁决或新来源；依赖点＝`accountBoundaryOf({artistId,platform,accountUid,anchorPostedAt})`（返回值形状见 §2.2 步骤 5），唯一注入 DPY/COMP、无缺省；缺席不构造 DPY 计算） | 752/761 逐账号成功段缺口（§5.1）；「找到账号」≠「计算成功」 |
| 右侧固定通知栏渲染 | B08 | B08 | 684/689/1041/1068 的提示文案渲染与 A01 逐组状态条目（684-01 可见面）排在 B08；M5 只发唯一事实信号（消费动作见 §2.6） |

M5 内部顺序：

1. `017`／`018`／`019` 迁移 → 两个域 repository＋`crawl/repository.js` 按功能边界拆出 port_observation 段并追加画师维度只读查询与 `enqueueRescan` origin 写点（`latestTaskRoundForArtist`／`roundHasUnsettledTasksForArtist`／`countPendingWorksForArtist`／`hasUnsettledRescanForArtistRound`，拆分与追加同批，runner 装配前置）；
2. `SIM/CLUS`／`SIM/PAIR`、`DPY/MK` 纯函数与其单测；
3. `SIM/RUN` 轮次/配对清单/恢复段（建轮与计划不需要比较器）；
4. `waterfall/view` 簇排序、DPY 边界筛选与按页日期读面；
5. `SIM/RUN:runPending` 执行环与 `SIM/ADMIT` 接缝（比较器/封面提供方就位后才装配）；
6. HTTP、SSE、启动恢复与组合根装配——先按 F-01 预拆落位（`crawl/engine.js`→`engine.js`＋`task-steps.js`＋`drain.js`＋`rescan-execution.js`；`main.js`→`main.js`＋`wiring/crawl.js`＋`wiring/similarity.js`＋`wiring/http.js`＋`waterfall/foundation.js`＋`waterfall/order.js`，各件预估 <20000 B），再按 F-13 单向契约装配：`createDpyFoundation`（018 repository）→`createCrawlFoundation`（crawl repository＋只读导出）→`createWaterfallFoundation`（WF/REPO＋`orderProjection`）→`createSimilarityDomain`（相似域＋`pairs`＋`onCrawlSettled`＋pair/cover 订阅，消费 `dpyFoundation` 与 `orderProjection.orderKeys`）→`createWaterfallDomain`（唯一 view，消费 foundation 与相似域读面）→`createCrawlEngine`（engine＋唯一 `requestDrain`，注入 `pairs`／`onCrawlSettled`）；listen 前创建一次性启动链承诺（observeExits→资格核验→startRound→`startup.register()`→`gates.recoverPartialRelease()` 入口 4→SIM/RUN 与 DPY 计算 resume），承诺注入 `requestDrain` 作门内恢复前导（F14-03：任何 kick 先 await 前导再 pass，恢复先于本进程首个 pass），前导完成后的门内首 pass 即 P1 kick；`onCrawlSettled` 绑 `runPending`（P3/⑤ 通知）；POST /api/crawl/rescan 接 P2（engine 未供货阶段不注入、只排队）；提供方未就位则不构造 `pairs`；
7. 前端 API/model/一次性消费/组件与宿主接线；
8. 集成与 e2e。

门控约束：681 按「算法落码＋负向义务＋注入缝」交付，`metricsOfPair`／`comparePair` 必须显式注入、无缺省，不自造算法；本批落码即唯一实现。提供方（B06 封面、按账号历史事实）未就位前，**依赖它们的执行段一律不判「已交付」**：§5.1 逐 seq 给出本批可交付段、未交付缺口、去向与接入条件；不为凑链增加空实现、缺省 `no_match` 或测试替身生产路径，也不把 B06 改名当算法提供方。相似完成通知的渲染供货方未到位时，684/689/1041/1068 不判整段交付。B06/B08 门控项不排在自身供货项之前。

### 5.1 义务段传播（比较器已落码）

提供方缺口——按账号历史边界事实（§5.2）；比较器不再列为缺口：本批 M5 施工即落 `src/server/similarity/comparator.js`（`metricsOfPair`＋`decideDirect`／`decideAligned`／`comparePair`）与 `CONSTANTS`；规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范；pHash 只是四道门之一，无用户阈值。下列义务段**只交付接口/纯函数/持久状态/信号与消费段**，执行段（真实比值、真实簇结果、真实账号成败）不预支「已交付」；可运行证据见 §6。比较器接入条件＝「组合根注入 `metricsOfPair`／`comparePair`（均显式、无缺省）→ `runPending` 启动」；账号事实接入条件＝「取得按账号历史作品事实提供方 → 注入 `accountBoundaryOf`」。

| seq | 被传播的义务段 | 本批交付（可运行证据） | 未交付缺口 | 去向 | 接入条件 |
|---|---|---|---|---|---|
| 681 | 「沿用现有算法」正向段 | **本批落码**：`comparator.js`（`metricsOfPair`／`decideDirect`／`decideAligned`／`comparePair`）＋`CONSTANTS`＋注入缝无缺省＋§6 681 七项等价判据（五条＋旧实现输出对比＋真实读图差异） | 无（本批落码）；真实封面字节的整链执行归 685/686 的 @B06 段 | 本批 M5 施工 | 无（本批落码）；组合根按 §2.4 注入 `metricsOfPair`／`comparePair`（均显式、无缺省） |
| 683 | 封面获取＋相似检索即时启动 | 装配契约＋未就位不构造相似域（§6 683①，本批可运行）；首次 GET 建轮路径 [待依赖 @B06]（§6 683②） | 封面事实＋逐对检索执行＋生产建轮 | **[待依赖 @B06]**（依赖点＝§2.1 `factsOf`／`coverStatesOf`／`coverStatesOfPair`；本方案只承诺接缝；按 AGENTS 收口判据第一段 ③，未交付项有具名 @Bxx 归属即不阻断本批收口） | 封面提供方（比较器本批落码） |
| 684 | 逐组实时更新＋全部完成 | 轮次/簇落账、group 事件、settle 闸＋最终成员扩展与完成判定（信号段；消费动作＝§2.6 A01 条目） | 真实分组结果；A01 可见状态（684-01 渲染） | 真实分组结果 **[待依赖 @B06]**（依赖点同 683 行）；A01 渲染 [待依赖 @B08] | 封面提供方（比较器本批落码）；B08 状态条目 |
| 685 | 新图逐一配旧图、新图互配 | `planPairs` 配对清单（含跨轮复用） | 逐对真实比值 | **[待依赖 @B06]**（依赖点同 683 行） | 封面提供方（比较器本批落码） |
| 686 | 后台持续、前台最高优先 | 资源边界契约（§2.5）＋让位断言 | 封面/检索的真实后台执行 | **[待依赖 @B06]**（依赖点同 683 行） | 封面提供方（background 档；比较器本批落码） |
| 687 | 重启续跑、复用已完成配对 | 轮次与 pending 清单恢复 | pending 的真实重算 | **[待依赖 @B06]**（依赖点同 683 行） | 封面提供方（比较器本批落码） |
| 688 | 整轮统一重排、不保锚点 | `orderChanged`＋重排信号＋一次性消费（§2.6） | 触发重排的真实簇结果 | §5.2 | 封面提供方（比较器本批落码） |
| 689 | 完成/重排合并唯一通知 | 唯一完成事件（roundId/reordered 事实） | 真实 `reordered` 值 | §5.2 | 封面提供方（比较器本批落码） |
| 752 | 所勾选画师分别计算边界 | 确认→勾选集→逐画师/平台展开＋艺术家/平台边界值（权威页日期事实，§2.2） | 逐账号成功事实 | **本批不交付**（无既有承接批次）——依赖点＝承接方模块导出 `accountBoundaryOf({ artistId, platform, accountUid, anchorPostedAt })`（返回值形状见 §2.2 步骤 5），唯一注入 DPY/COMP、无缺省；接入条件＝提供方存在才注入；路由始终挂载，缺席时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用：不构造 DPY 计算、不返回伪成功）；去向＝用户裁决/新来源（§5.2） | 账号历史事实提供方 |
| 761 | 全账号成功才算完成 | `allAccountsSucceeded` 门槛＋逐 target 独立落账 | 逐账号成功事实提供方 | **本批不交付**（无既有承接批次；同 752 行：导出名／签名／返回值／接入条件一致，§5.2） | 账号历史事实提供方 |
| 753 | 逐账号成功事实（索引见 §6 753） | 索引行，交付段见 §6 | 逐账号成功事实 | **本批不交付**（无既有承接批次；同 752 行，§5.2） | 账号历史事实提供方 |
| 1041 | 右侧栏真实簇结果（索引见 §6 1041） | 索引行，交付段见 §6 | 真实簇结果 | §5.2 | 封面提供方（比较器本批落码） |
| 1068 | 真实 reordered 值（索引见 §6 1068） | 索引行，交付段见 §6 | 真实 reordered 值 | §5.2 | 封面提供方（比较器本批落码） |

F-15 撤出范围（不入 seq 表，避免把 B04 已收口行重判）：`createCrawlEngine` 生产构造、`engine.js:88` `pairs.cover`、`engine.js:93` `pairs.similarity`、`afterTask`/rescan-execution 的 `onCrawlSettled` ⑤ 接线与入口 3 `requestDrain` 接线，均在 B06 `coverProvider` 就位前（比较器本批落码）**[待依赖 @B06]**、不判已交付；B04 既有 repository/queue/startup 与测试不撤出。

@B06 `coverProvider` 接缝（F-02／F-04，M5 只消费、不实现）：`coverOf(ref) -> Promise<{ ok }>`（与 `pairs.cover` 同一 background 档）、`factsOf(workId,pageKey) -> { workId, pageKey, cover, coverState }`、`coverStatesOf({workIds})`／`coverStatesOfPair(pair)`（现态投影）、`subscribeCoverSettled(cb) -> unsubscribe`（`cb({artistId,workId,pageKey,coverState})` 唯一事件源）。

### 5.2 缺口登记（唯一载体）

唯一写入路径＝`artifacts/B05/evidence/receipts.md` 新增「M5 缺口」节（唯一载体，追加证据不改写既有 M1 段；§2/§6/§8 全文只引用该路径）。

| 缺口 | 现状（实测） | 去向 | 备注 |
|---|---|---|---|
| `comparePair` 算法（方案层已闭合；落码在 M5 施工，无设计缺口） | 本批 M5 落码：`src/server/similarity/comparator.js`（`metricsOfPair`／`decideDirect`／`decideAligned`／`comparePair`）＋`CONSTANTS`；规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范。规则层等价判据＝§6 681 五条（常量逐键、逐门边界、度量确定、无阈值入口、作用域）＋旧实现输出对比＋真实读图差异（七项） | 本批 M5 施工（无缺口） | 解码/重采样数值差异不承诺逐位相同，不得据此反推「未沿用」；规则层等价仍承诺。§5.1 不再列为未交付缺口，本行保留实现位置与 provenance |
| 按账号历史边界事实 | `010_crawl.sql` 的 `crawl_work` 无 account 维；016 亦无；B06—B12 计划未含该能力 | 无既有承接批次；**该能力本批不交付**，不得写成已具备；依赖点＝承接方导出 `accountBoundaryOf({artistId,platform,accountUid,anchorPostedAt})`（返回值形状见 §2.2 步骤 5；单独模块，名称固定；唯一注入 DPY/COMP，无缺省）；接入条件＝提供方存在时组合根才注入；路由始终挂载，提供方缺席时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用）；去向＝用户裁决或新来源（新增批次/授权来源） | 752/753/761 逐账号成功所需 |
| 严格/宽松枚举值来源 | §18-1：旧状态代码核验手段不可用 | M1 已登记 | 谓词映射已按 G-CAND-119 括注同序对应（§2.1 [选择]）；枚举值来源不在 M5 预置 |
| 跨 envelope 失败重扫再入（T14-01） | **已闭合（F-05）**：D2 结束后仍 failed_retryable 时，由 §2.4 ③ 登记的唯一失败退避定时器自动重入（触发源/退避/终止条件/成功后入流点见 §2.4 ③；退避 5s 起、×2 递增、60s 封顶，链内成功清零）；P2/P1 仍为有效具名再入，但不再是唯一来源 | 已闭合——归属 seq 632 的跨 envelope 义务段由 drain 失败退避承担；除该定时器外不新增其它定时器/轮询/后台线程/第二唤醒源 | 缺口闭合登记；「失败项继续自动重试、成功后入流、不依赖用户回页」为 §2.4 ③ 可执行条款（§6 686 断言） |
## §6 验收断言

凡 `accountBoundaryOf`／封面 `factsOf`（以及集成用例中为编排失败路径而注入的 `comparePair` 替身）在集成用例中以具名替身注入，只作接口与编排证据；**真实比较实现是本批 `comparator.js`，替身不构成第二实现**（§5.1／§5.2）；用例名与断言不得写成生产封面链已通。

| seq | 证据形态与断言 |
|---|---|
| 124 | `命令+输出`：`git grep -n "V5" -- src tests` 输出 0 命中；断言新核心无 V5 专属实现 |
| 125 | `命令+输出`：`git grep -n "V5" -- src tests` 输出 0 命中且 `rg --files sources` 只有登记原件；断言交接范围无 V5 专属件 |
| 675 | `tests/unit/similarity/cluster.test.js::'675 同画师约束'`：跨 artistId 的 match 不合并簇（同一 workId 在两画师下各成簇） |
| 676 | `tests/unit/similarity/cluster.test.js::'676 页级簇身份'`：A.p0 与 B.p0 同簇、A.p1 单独成簇（作品级身份不能表达）；`tests/integration/waterfall/cluster-order.test.js::'676 簇优先于PID连页'`：真实 view 出料同簇成员连续且块先于同 PID `p0→p1`；`::'676 运行中新轮仍用上一完成轮簇'`：新轮 running 期间 GET 排序仍取上一 completed 轮簇；`::'676 整轮复用不拆簇'`：上一完成轮 A/B 已成簇、基准全序为 A/X/B，本轮全部 pair facts 复用且无合格新图——经真实 runner（零 pending，不走逐对路径）完成构簇物化后 `listClusters` 非空、真实 view 输出 A/B 连续块（本 roundId 的簇由完成物化协议写入，非预填夹具、非复制旧簇）；`::'676 并簇演进不停留首版'`：同轮先落 A×B、再落 B×C——逐组物化收敛为 A/B/C 一个完整不重叠簇（不停留在首个 A/B 版本），完成物化与最终 `listClusters`／真实 view 同结果；`::'676 交错完成轮终局全画师簇'`（F-16 口径；真实准入、发布、GET、runner/resume 进入，按序制造，不预填最终轮簇、不直接调用纯 buildClusters、不只断言 `listClusters` 非空）：O、X 已发布；C1 登记 N1、O×N1 比较失败、N1 未发布 → GET 建 S1(A/C1) 冻结 `{O,X}` 等待；按 GM-326 开独立 C2 登记 N2——**C2 的 peerPages 只含已发布 O/X＋C2 当前行**，admission 对 N2×O 完成 match、对 X 必要对 no_match；N1 属 C1 未发布候选、**不进入 C2 的 peer 集合**（F-16：未发布候选不是旧图），C2 不调用 N2×N1；N2 经 engine 回执与 gates 合法发布、C2 结束 → GET 建 S2(A/C2) 冻结 `{O,X,N2}`、物化 `{O,N2}`、S2 完成（此刻不含 N1 合法；断言各时点发布集合 `{O,X}`→`{O,X,N2}` 与 S1/S2 身份，且 N2×N1 的第一次调用属于 C1 终局扩员）；C1 重试 O×N1 成功、X 必要对终态、**N2 已发布后**C1 扩员按已发布旧图配对 N1×N2（复用/新算）→ N1 真实发布、C1/A settle → S1.runPending（及等待期重启 resume 变体）按扩员协议取得全画师已发布集合 `{O,X,N1,N2}`——N2 进入终局成员、资格按建轮序判定（S2 晚于 S1 建轮，N2 对 S1 仍合格）、N1×N2／N2×O 经跨轮复用汇入 → 物化 `{O,N1,N2}`＋`{X}` → S1 唯一完成；真实 view（getLatestCompletedRound=S1→listClusters）输出完整 O/N1/N2 连续簇、定位＝max(N1@30,N2@40)=40、X 独立簇按既有规则放置（权威日期 O=10／N1=30／X=35／N2=40——漏页被 X 分隔，不能靠日期相邻成块）、唯一通知；**同刻 completedAt 分支**：两次 completeRound 注入同一 clock 值 T（main.js:63 为 Date.now，无必异值保证）→ `getLatestCompletedRound` 按 completedSeq 最大选中后完成的 S1（完整簇）而非先完成的 S2（roundId 更大但 seq 更小）——真实完成后 GET／view 及重启读取均消费 S1 的完整 O/N1/N2 连续簇，同刻不按建轮 id 回退；旧 running 轮被 startup 复用变体（T_new 落 C1、S(A/C1) 复用后终局扩员仍取全画师集合）同结果 |
| 677 | `tests/e2e/waterfall/cluster.spec.js::'677 默认展开'`：簇成员卡片同时可见，无展开控件 |
| 678 | `tests/unit/similarity/cluster.test.js::'678 按新图时间定位'`：簇内只有旧图时 `clusterTime=null` 不移动；`tests/integration/waterfall/cluster-order.test.js::'678 真实view按新图时间定位'`：O.p0 与 P.p0 有历史 completed 配对（O 日期 200），本轮新合格页 N.p0（日期 100）与 O.p0 新配对；经 `startRound→planPairs→executor 落账→completeRound→listClusters→真实 view`，定位取 N 的 100，旧端点 O 的 200 不参与（非直接调用 `clusterTime`）；`::'678 admission已完成事实仍构本轮簇'`：发布前 admission 已落 O×N=match、runner 全部复用不再调用比较器——完成物化按 reused 事实形成本轮 O/N 簇与 N 的 `qualifiedNew`/定位事实（簇行由本协议写入，非预填夹具） |
| 679 | `tests/unit/similarity/cluster.test.js::'679 多合格新图取最新'`：两个合格新图同簇时 `clusterTime` 取最新；`tests/integration/waterfall/cluster-order.test.js::'679 块落点随最新新图'`：真实 view 的块落点随之后移，且配对端点为旧图时不得把该旧图计入合格新图集合 |
| 680 | 负向断言（人工操作面缺席）：HTTP 路由表无拆/合簇端点（`POST/GET /…split` 或 `POST/GET /…merge` 类路由不存在）、前端无拆/合簇控件与事件（CardContextMenu／WaterfallPage 无对应 emit/处理器）、无修正工具公开面——簇演进只由相似事实经自动并簇驱动（§2.1 物化协议，合法自动并簇不受影响）；`rg "拆簇"` 与 `rg "合簇"` 文本检索仅作定位线索、不作判据，不为凑零命中删除合法自动并簇实现或注释，不建散文解析机检 |
| 681 | 负向段＋注入缝＋规格复用：`命令+输出` `rg -n "threshold" src/server/similarity src/web/waterfall` 与 `rg -n "阈值" src/server/similarity src/web/waterfall` 均 0 命中；断言 `metricsOfPair`／`comparePair` 经 `SIM/EXEC` 构造显式注入、无缺省值（`SIM/RUN:runPending()` 不接收比较器入参）；`tests/unit/similarity/comparator.constants.test.js::'681 常量一致'`：读 `artifacts/B05/m5/legacy-similarity-constants.json`，逐键断言 `CONSTANTS` 严格相等（键集合、数值、比较方向），新增或缺失键即 fail；`tests/unit/similarity/comparator.test.js::'681 逐门边界'`：`decideDirect`／`decideAligned` 每道门阈值内/外各 1 例（`ph=10/11`、`dh=0.20/0.201`、`corr=0.94/0.9399`、`color=0.12/0.1201`、`corr=0.965/0.9649`、`edge=0.18/0.1801`、`color=0.08/0.0801`），断言与规格表一致；`::'681 度量确定'`：同一固定 PNG 字节两次调用 `metricsOfPair`，返回 `metrics` 逐字段严格相等（确定性；不读时间/随机/配置），且形状与 §2.1 metrics 契约逐键一致（无多余/缺省字段）；`::'681 指纹覆盖'`：direct 命中字段齐全；aligned 命中经具名导出 `alignedHitOf(metrics)` 断言 `hit=true`、`alignment.window=[x,y,s,s]`、`coverage=(s/32)^2`；未命中 `hit=false`、`alignment=null`；`comparePair` 只回字符串，不承担命中字段；`::'681 跨画师不入比较'`：跨画师负向（调用方候选范围外不入比较，落点 `tests/unit/similarity/pairing.test.js`）；`::'681 标注一致'`：`comparator.fixtures.json` 仅作补充回归（label 人工预裁定、`canonicalSha256` 冻结），不充当规则层唯一判据；**`::'681 旧实现输出对比'`**：逐条读 `artifacts/B05/m5/comparator-vectors.json`（18 条；direct 五门成对、aligned 三门成对、串接与双未命中例），逐条把 `metricsA`／`metricsB` 组装为 §2.1 `metrics`，分别跑 `decideDirect`／`decideAligned`／`comparePair`，三列判定逐条等于 `expectedDirect`／`expectedAligned`／`expectedVerdict`；不相等即 fail 并打印 `id`＋`legacyRef`；期望值由规格表逐门推导、非新实现回填（文件头 `derivation`）；`::'681 真实读图差异'`：两张 32×32 PNG（A＝左半黑/右半白；B＝上半黑/下半白，两者方差均 ≥100），字节以 base64 内嵌于测试；断言 metricsOfPair(A,A) 与 metricsOfPair(A,B) 至少一项度量不同、comparePair(metricsOfPair(A,B)) 为 「no_match」、comparePair(metricsOfPair(A,A)) 为 「match」（自比必 hit；不选全白样本——方差 0 会因 §2.1 首门 varianceMin < 100 被判 no_match，那是规格行为不是缺陷）；「向量期望由规格推导」与「度量必须来自解码」两条判据并列：向量只证判定层，本条证 metricsOfPair 真读了图；规则层判据＝上述五条＋本条＋真实读图差异（七项），本条不替代前五条 |
| 682 | `tests/e2e/waterfall/cluster.spec.js::'682 无组别标记'`：无组别角标、徽标或专门字段 |
| 683 | **分段①（本批可运行，装配契约）**：`tests/integration/similarity/round.test.js::'683 未就位不构造相似域'`——组合根以 `coverProvider=null` 启动：不构造 `SIM/EXEC`／`SIM/RUN`／`pairs`、不构造 `createCrawlEngine`，`GET /api/waterfall` 正常返回既有视图（无 running 轮、017 无相似轮行），进程不抛「必传 executor」半装配错误；**分段② [待依赖 @B06]**（coverProvider 就位后）：`tests/integration/similarity/round.test.js::'683 进入即启动'`：首次 GET 后不滚动即创建 running round（真实路由＋真库）；``tests/integration/similarity/admission.test.js::``'683 准入后发布前接缝'``：真实 ``SIM/ADMIT``＋真实 engine＋真实 gates，从空 ``releaseSet`` 起收录两件新多页作品；仅比较器与封面提供方用具名替身注入 ``SIM/EXEC``，不替换整段 ``pairs.similarity``。断言 engine 先落 pair 回执、``afterTask`` 后 ``markScanComplete→applySimilarity`` 才 released；发布后 ``runPending`` 复用同页对 completed 事实、不重复计算；``::``'683 单作品页内新新对'``：单个新多页作品仅 p0/p1 时必要集合含 p0×p1；该对完成前 gates 不得翻 ``released``（不得越过发布门槛），完成后 ``applySimilarity`` 才发布；发布后 ``runPending`` 建轮复用该已完成页对、不重算；``::``'683 逐对失败一次后沿既有重试成功'``：同一真实链上比较器替身首轮对必要页对抛错 → ``similarity`` 重抛 → 任务落 ``failed_retryable``、作品当轮停留 ``candidate``、未发布（不得当作已完成跳过、不得发布；断言分阶段核 ``candidate`` → 既有链推进经 ``markScanComplete`` 后 ``gate_pending`` → ``applySimilarity`` 后 ``released``，不为迎合断言提前 ``markScanComplete``）；既有自动重试再入后已 completed 页对复用（断言比较器不再收到该对）、未完成页对重算成功 → 回执 → ``applySimilarity`` 才 released；``::``'683 跨平台必要对先于发布'``：同一真实链上，同画师 P 平台已发布旧页 O＋Y 平台新单页 N（不同 workId）：必要集合必含 N×O 且先于发布执行；该对延迟或比较器首抛时 N 不得发布（不得越过 gates 门槛）；该对完成且 engine 落 ``similarityOk`` 回执后 ``applySimilarity`` 才 released，发布后 ``runPending`` 建轮复用 N×O completed 事实、不重算；再核 P/Y 两件新单页 N_P×N_Y 同样必配；异画师页不进入必要集合、不被比较；``::``'683 少数持续失败部分先行发布'``（真实 admission＋engine＋gates 进入，比较器与封面提供方仅具名替身；不预置发布状态、不强行 markScanComplete、不把 similarity 改 false 失去重试）：旧 O 已发布；增量轮 C 的取数逐记录顺序 **[S, F]**——**S 先处理**（当时 `admittedPagesOf(A)`＝{O}，F 尚未 `submitCandidate`）：`engine.js:88` cover 回执就绪 → `:93` `pairs.similarity(S)` 经真实 executor 走 necessaryPairs(S,{O}) → S×O 成功 → `:98—109` 落 similarityOk=true 回执，S 停 candidate 等发布；**F 随后准入**（`:57—62` 已提交候选，`admittedPagesOf` 此时＝{O,S}）：封面提供方返回 `coverState='unavailable'`（替身只设获取链确定性终点，不按页对名字伪造成败）→ executor 在比较前分类（:108—110）→ F×O 落 `recordPairFailure(reason='cover_unavailable')` 并原样重抛 → `stage('crawl')` 标位点 → `:149—157` 落 failed_retryable（事实①＝本轮任务本次执行已失败在案）→ 失败分支携 `failureSite='similarity'` 调 ``gates.advancePartialRelease``：gates 圈未完成集合＝{F}（S 有回执不在集合内），逐件按现态绑定判据（:566）判：F 判定时点现态 `unavailable`（本次尝试的确定性终点）⇒ 事实②真（形态 1，不依赖历史行）⇒ (c) 真；无重扫前提满足 → ``markScanComplete(C,{artistId})``（S、F candidate→gate_pending、轮 settling）→ ``applySimilarity(C,{artistId})``（S 合法 released、因 F 残留如实 partial_released；F 无成功回执停 gate_pending）——断言 S 已发布可见而 F 不发布、轮不关（F 的 failed_retryable／pending 残留）、whole complete／回顶／完成通知均不发；**可达性（F18-02 定稿）**：必要对是按页身份的全配图（`necessaryPairs`：必配页 ×（必配∪peer），只排除同页自身），故坏封面对该页的每一对都确定性失败——例外只能在「已完成行的必要集不含坏页」时触发；真实可达来源＝处理次序（engine 逐记录/逐账号串行、`submitCandidate` 单调扩集）：S 的回执取得于 F 准入之前。GM-325（`GM_F04.json#23—24`）「同轮少数作品相似度持续失败」在此收缩为：坏页在其后所有行上持续 failed_retryable 重试，已取得回执的行先行发布；若坏页先于所有同行作品准入（F 先、S 后：S 的必要对必含 S×F），则本组「已成功完成必要相似度的合格作品」为空集 ⇒ 例外不触发、零发布——这是 GM-325 前提不成立，不是实现降级。红→绿（F18-01／F18-02 定稿判据）：**红 1＝整组证据不齐**（r18 反例）——同轮 a 已成功；g 已登记（`engine.js:56—62`）但尺寸/页事实未取得（`:79—80` 返回前不比较）、无回执、封面链在途（`coverState='pending'`、无失败事实）；f 的必要对遇已确认不可解码封面、`:155` 落任务失败。入口 1 拿 f 的确定性分类＋任务失败就迁 a 是假推广：未完成集合＝{g,f}，g 判定时点现态 `pending` ⇒ 证据不成立（:566 一票否决，无论历史行）⇒ ②假 ⇒ (c) 假 ⇒ a 零迁移零发布、回执仍在。**红 2＝坏页先准入（按真实执行走查，F19-02）**——同一趟取数改 [F,S]：F 先经 `engine.js:57—62` 提交候选、`:88` 封面链返回（替身只设获取链确定性终点 `unavailable`）→ `:93` `pairs.similarity(F)` 经真实 executor 对必要对（F×O）比较前分类（:108—110）→ 落 `recordPairFailure(reason='cover_unavailable')` 并原样重抛 → `:149—155` 落 failed_retryable，`engine.js:140—141` 随即离开整条记录循环、`:141` 不推进 ⇒ **S 从未准入、从未比较、无回执**（`:188—191` 重试从 F 起步，确认缺失未解除仍到不了 S）⇒ 断言零发布、零 candidate→gate_pending、无候选泄漏（S 不在 crawl_work）——原「S×F 在 F 侧失败 ⇒ S 无回执」因果删除（单趟 [F,S] 到不了 S×F，r19 F19-02），本红例只主张「S 未准入故零发布」，不主张「已准入坏 peer 阻挡后到作品」；该阻断场景由绿例反向承载：S 已在更早记录取得回执、坏页 F 其后由同一趟下一记录真实准入（`engine.js:140—141` 串行次序可达）⇒ S 的旧回执不被新 peer 作废（:566 可发布行只认 S 自身回执，F 的失败行只进未完成集合）。**红 3＝跨尝试旧行不复用**（F19-01）——a 成功写回执；g×O 在上一次尝试的确定性终点落 `failed/cover_unavailable`，进程在发布前中止（回执、进度与失败行已在案而 a 未发布——engine.js:93—109、138—155 的间隙）；重启冷恢复（:469 不传位点、a 仍 candidate），P1 重试同一 g（无成功回执不被 engine.js:49—54 revisited 跳过），本次封面获取在途（判定时点 `coverState='pending'`）→ executor 抛可重试错误且不写失败行、旧行不改写（:85）→ 任务再次失败、入口 1 携相似度位点：g 现态 pending ⇒ 证据不成立（旧行不得复用，:566 一票否决）⇒ ②假 ⇒ a 零迁移零发布、旧行原样保留。**红 4＝旧失败页对已退出当前必要集合**（F20-01，真实链走查；r45 按 F26-01 重构阻塞构造——原「重启后 POST 提交 E_C」会撞恢复排队的同画师合并（`repository.js:350—354` 只对 queued/running 合并、`queue.js:18—22` 重启把 failed_retryable 回 queued），弃用）——同画师 A（无已发布旧页）：**旧失败行与 F 的 candidate 行产生于启动增量轮 R0**（`startup.js:11` `ensureStartupRound`＋`:16` `scheduler.ensureTask` 登记；此前 A 无任何重扫队列项）：取数 [F, w]（处理序 F→w）——F 先处理（单页、当时无已发布旧页且无其它候选 → 必要对为空集、逐对全终态即 ok=true）经 `engine.js:57—62` 准入、`:88` 封面回执、`:93—109` 落 similarityOk=true 回执（F 的 candidate 行真实落于 R0，R0 任务随后失败不结算、F 停 candidate）；w 次之（单页、封面已取回现态 `ready` 但字节不可解码）：w 准入（`engine.js:57—62`）后其必要对 w×F 经真实 executor 比较、`comparePair` 对 w0 已取回字节确定性抛 `undecodable` → `:115` 落 `failed/undecodable` 在案行并原样重抛（w 无成功回执）→ `engine.js:149—157` catch→`failRetryable`（T_R0 failed_retryable，失败路径不进 afterTask）→ R0 不结算不关，F/w 停 candidate。**开 C 与 origin=C 真实写出（F26-01 定稿，全程无合并窗口）**：①真实 `POST /api/crawl/rescan`（`routes.js:41—43`）提交 E0——此刻 A 无同画师 rescan 队列项，合并查询（仅 queued/running，`repository.js:350—354`）不命中 → 真实 INSERT（`repository.js:355—358`），origin＝提交时 A 最新登记任务所属轮＝R0（M5 写点，:567）；P2 kick 进 drain，普通源先清（T_R0 failed_retryable 经 `engine.js:188—191` 回队重试、重比 w×F 同字节再抛），`claimNext` 空且 `countActiveIncrementalTasks()`＝0（`repository.js:10` 不含 failed_retryable、`:68—72`）→ 重扫阶段认领 E0 置 running（`repository.js:363—369`）→ `executeRescanEntry` 调 `ensureTask({...,rescanId:E0})`：T_R0 非 active → 单事务 INSERT 新任务 T_C＋新开轮 C（full-rescan）＋关联 (E0,C)（:566 关联写点，新建必用本次新开轮）→ 执行 T_C：取数 [a, g, w]（a/g 为新记录；w 已在 R0 登记但无回执，`engine.js:49—54` 不跳过）——a 准入（当时必要对空集）→ ok 回执；g 准入、g×a0 经真实 executor 比较成功落 completed → 回执；w 准入（此时 C 的活动候选＝{a0,g0,w0}——F 的 candidate 行属 R0、不在 C 的当前活动轮候选，F 已退出必要对集合）、必要对产出序 w×a0 先于 w×g0（:143 纯函数对本输入确定性产出，测试以真实函数产出为准），w×a0 的 `comparePair` 对 w0 同一已取回字节确定性抛 `undecodable` → `:115` 落 `failed/undecodable` 在案行并原样重抛（w×g0 未尝试、无行）→ `:401—402` admission 原样重抛 → `engine.js:141` 不执行、`engine.js:149—157` catch→`failRetryable`（T_C failed_retryable）→ `:414` 入口 1 `advancePartialRelease({roundId:C, artistId:A, failureSite:'similarity'})`：(c) 经 w×a0 成立（见下）、`hasUnsettledRescanForArtistRound(A,C)`＝true（E0 的 execution=C 关联且 E0 status∈running/failed_retryable，:566／:724 双关联任一命中）→ 本次求值已零迁移零发布；executeRescanEntry 随后把 E0 落 failed_retryable。②E0 落 failed_retryable 后，真实 `POST /api/crawl/rescan` 再提交 E1——合并查询（仅 queued/running，`repository.js:350—354`）对 failed_retryable 的 E0 不命中 → 真实 INSERT（`repository.js:355—358`），origin＝提交时 A 最新登记任务所属轮＝T_C 的轮＝**C**（任务行 id 登记序，:723）→ **E1 的 origin=C 由 `enqueueRescan` 真实写出，此后沿 drain 链保持未终态（queued→running→failed_retryable），全程无「同画师 queued 项导致 merged」的窗口**（两次 POST 分别落在「无任何队列项」与「既有项 failed_retryable」两个时点）；③决定性求值＝E1 在案后 (C,A) 组的入口 1 求值——后续具名 kick 的 drain 内 T_C 经 `engine.js:188—191` 回队重试、自游标 w 起步（`engine.js:117—122`）重比 w×a0 同字节再抛 → 入口 1 携相似度位点；E1 自身被认领执行时开执行轮 H3 并失败回 failed_retryable，origin=C 不因认领/执行/失败改写（:724），此刻 E1 status∈failed_retryable。**主例钉态（F23-01，断言名 `B05-683 红4-主例-F现态钉ready`）**：C 判定时点页对 w×F 的两端现态显式为 `ready`——w0 判定时点现态 `ready`（字节已取回，解码失败只在比较时发生）、F0 现态 `ready`（R0 期封面已取回且回执在案），封面获取替身按页给出，w×F 与 w×a0 为同一封面字节（:108 ready 后字节不变）——在此钉态下 w×F 旧行的形态 2 条件②③均真，唯一不满足的是①：w×F ∉ 当前必要页对集合（判定时点 `necessaryPairs({requiredPages: w 的页, peerPages: admittedPagesOf(A)})`＝{w×a0, w×g0}，F 不在对侧）⇒ 该旧行因①不入 w 的证据求值（过滤位点放在查询内联还是求值后属语义等价的实现自由度，不作区分断言——见下单变异）。**主例求值与期望（F25-01 定稿）**：入口 1 该次 `partialReleaseEligible` 求值两半同求（:566「两半在同一函数内一次求值」）——【例外资格】(c)：本轮任务本次执行已失败在案（①真）＋未完成集合逐件证据：未完成集合＝candidate∪gate_pending 无成功回执者＝{w}（a、g 有成功回执不在集合；F 属 R0 不属 C 的 (roundId,artistId) 组）；w 判定时点现态全 `ready`（`coverStatesOf([w])` 聚合＝`ready`）→ 形态 2；w×F 旧行因①（∉当前必要集合）不入证据求值，w 的证据页对＝w×a0——条件②：两端现态均 `ready`（钉态）→ 成立；③行 `reason='undecodable'` 在案（:108 ready 后字节不变使确定性终点在判定时点重新成立）→ w 该件证据成立 ⇒ (c) 真；【可发布行】：待发布集合＝{a,g,w}（candidate∪gate_pending）非空、其中存在成功回执（a、g）、`hasUnsettledRescanForArtistRound(A,C)`＝true（E1 origin=C）⇒ **假** ⇒ `partialReleaseEligible`＝假 ⇒ **a 零迁移零发布**（a、g 仍 candidate、crawl_work 无新 released/partial_released 行）、轮不关（C 任务 failed_retryable 未定、E0/E1 未终态，closeIfIdle 计数不空、C 未 closed）、**w×F 旧行与 w×a0 行保留不动**（不删除、不改写、不失效）、w×g0 未尝试沿既有重试链待试、w×a0 重比同字节再抛且旧行不改写。**断言只认行为观测（r45 定稿，替代原页对读面调用证据 F24-01／O-R25-1）**：发布集合＝`crawl_work` 的 released／partial_released／candidate 现态（a、g 停 candidate、无新发布行）；`markScanComplete`／`applySimilarity` 是否发生（以 candidate→gate_pending 迁移与发布行写入为准，本次均无）；是否关轮（C 未 closed）；HTTP 面可见结果（本例未建相似轮 S，无 GET/complete 面，行为观测以库面现态为准）；持久失败行是否被改写（w×F 与 w×a0 行 `state='failed'`、`reason='undecodable'` 原样）。**单变异一撤销（r45，F26-02 定稿）**：r26 已证明「只移除『∈当前必要集合』过滤」不产生任何可观测差异——变异查询可先返回较新的 w×a0，w 的形态 2 仍成立、求值提前停止，页对读面真实调用轨迹与正确实现相同；过滤放在查询内联还是放在求值后是语义等价重构，不改变任何可观测结果，属实现自由度，不作区分断言（同一次行为观测下两个语义等价的实现必须都通过；最高要求 4：不给不存在的可观测差异加判定）——原「单变异一必须红」要求撤销；:82 的内联过滤仍是本方案登记的唯一权威实现，:566 条件①「旧失败页对已退出当前必要集合不得作证」的语义要求不变。**唯一保留的单变异（原单变异二，只把条件②的读面换成作品级聚合）**：仅把 :566 条件②的读面换成作品级聚合（以 :565 `coverStatesOf({ workIds })` 每件单值替代 `coverStatesOfPair` 按页两端值），①过滤、③行消费、重扫前提不动——该变异改变可观测行为：对照条件的行一输入（作品聚合 `pending`、页对两端均 `ready`）下 a 的聚合值被充作 a0 页现态 ⇒ 行一被误拦（a 不发布，行一期望落空）⇒ 红（红＝`B05-683 红4-对照-聚合读面反例` 的行为断言）；挡住的方案行＝:566 条件②（「该页对两端现态均为 `ready`」的具名承载＝:108 `coverStatesOfPair` 按页身份读两端现值）。红例不要求真实网络：比较器替身对 w0 已取回字节（w×F 与 w×a0 同一封面字节）确定性抛 `undecodable`、g×a0 比较成功，经真实 executor 落终态失败行并在后续求值持续在案，a／g／F／w 现态全部由封面获取替身按页给出。**对照条件（F22-01 变体＋F23-01 双端读面钉态；保留 r22 区别输入：a 已有成功回执、只有 g 未完成）**：同一未关增量轮内 a（双页 a0/a1）已有成功回执、g（单页）无回执——未完成集合＝{g}，a 能否发布由 g 的证据经同一 `partialReleaseEligible` 授权；g×a0 为同一必要失败对（`undecodable` 行在案，写于 a0 曾 `ready` 的更早尝试；判定只认判定时点现态，历史行不作现态证据，F19-01）；判定时点现态由封面获取替身按页给出（不要求真实网络），经 :414 入口 1 携相似度位点进入同一 `partialReleaseEligible` 判定。**行一／行二（断言名 `B05-683 红4-对照-双端现态两行`）**：对换 a0／a1 的 `ready` 与 `pending`，分别观察——行一 a0 `ready`／a1 `pending`、g `ready`：本次 g×a0 重比在同一封面字节上仍确定性失败（行在案，:108 ready 后字节不变）、`coverStatesOfPair(g×a0)`（:108）按页身份读出两端均 `ready`（a1 不在该页对内、a 的作品聚合值不得泄漏进页对判据）⇒ g 证据成立 ⇒ (c) 真 ⇒ 期望＝a 发布（因 g 残留如实 partial_released；g 停 gate_pending；轮不关、不发整轮 complete）；行二 a0 `pending`／a1 `ready`、g `ready`：本次 g×a0 因 a0 现态 `pending` 在比较前被分类（:108—110）、不落新行 ⇒ 两端读出 a0 现态 `pending` ⇒ :566 条件②假 ⇒ g 证据不成立 ⇒ (c) 假 ⇒ 期望＝a 阻断（a 留 candidate、零迁移零发布、旧行保留不动）。**聚合读面反例（断言名 `B05-683 红4-对照-聚合读面反例`）**：行一输入即「作品级聚合为 `pending`（因同作品另有页 a1 在途）但本页对两端均 `ready`」⇒ 必须发布（行一期望）；若把双端读面退回单值聚合读面——以 :565 `coverStatesOf({ workIds })` 的每件聚合值替代 `coverStatesOfPair` 的按页两端值——a 的聚合 `pending` 被充作 a0 页现态，两行均被挡、行一误拦 ⇒ 红。挡住该变异的具体行＝:108 读面返回形状（按页身份返回两条 `{workId,pageKey,coverState}`，不返回作品聚合值）＋:566 条件②判据（「该页对两端现态均为 `ready`」逐端按页求值、页对端点现态不得经作品聚合泄漏）。反向变异（只认 g 的 `ready`、不读 a0 现态）＝行二输入误发布 ⇒ 红；两行互为反例，共同钉死「双端现态读面」与「单值聚合读面」的区分。**绿**＝上段 [S,F] 次序＋F 判定时点现态 `unavailable`（本次尝试的确定性终点）⇒ (c) 真，S 放行（形态 1 不依赖历史行；S 的回执取得于 F 准入之前，F 后失败不回滚 S）；逐步走查＝`engine.js:46—48` 准入 → `:57—62` 候选登记 → `:79—80` 尺寸门 → `:88` 封面回执 → `:93—109` 相似度与回执落账 → `:140—141` 游标推进 → `:149—155` 失败落账：S 全程成功、F 在 `:93` 被 executor 的 `coverState` 分类拦下；后续新候选不承袭组内发布事实（F17-02 反例；(b) 支路删除的**可达**反例不能起自上例绿组——该组里 F 是任何后来候选的 peer，后来候选的必要对必含 F、拿不到成功回执，「组内已有发布行＋后到候选有回执」在该组不存在）：取无确定性坏页的平行组——a 已合法发布（同组任务仍未定），T 再执行扫到新候选 b（当时 peer 不含后来才准入的 h）取得成功回执，随后 h 准入且封面链在途（`coverState='pending'`）→ 相似调用在 h 处 retryable 失败、位点＝similarity；未完成集合＝{h}、h 判定时点现态 `pending` ⇒ 证据不成立（:566 一票否决）⇒ ②假；(b) 支路已删 ⇒ 组内已有发布行 a 不参与资格 ⇒ b 不发布、保持 candidate、任务照常无限重试（G03）；有重扫未完成变体：前提不满足 → 推迟（S 停 candidate），重扫完成后 F 再失败时推进 → S 发布；有重扫已完成变体同无重扫；F 成功后沿既有 afterTask→markScanComplete→applySimilarity 补发布且整轮唯一完成（相似轮 ``roundSettledOf`` 在 F 残留清空前为 false，清空后 settle 才完成，§2.1）；任务阶段重启：failed_retryable 与 partial_released 持久，恢复后重试失败再入推进点（前提重判）；无关旧轮重扫不阻塞变体（GM-326，真实链：同画师 A 的历史重扫 H 及队列项 E_H 均 failed_retryable、当前无未关增量轮、A 在勾选集且首次全量已完成 → 真实 ``startup.register``：rounds.js:24—27 建增量轮 C、startup.js:11—16 登记 A 的 C 任务（scheduler.js:55—58 不复用 failed_retryable 的 H）、同一次 register 的 startup.js:19→queue.js:18—22 把旧 E_H 回 queued → C 逐记录先处理 S（当时 F 未准入）取得成功回执、停 candidate；随后处理 F（封面链确定性终点 unavailable）落终态失败行 → C 任务失败走入口 1 ``advancePartialRelease({roundId:C, artistId:A, failureSite:'similarity'})``（F 判定时点现态 `unavailable`（本次确定性终点）、S 不在未完成集合 ⇒ ②真（形态 1）⇒ (c) 真）：C/S 成功回执条件为真，且 `hasUnsettledRescanForArtistRound(A,C)`＝false（旧 E_H 的 `origin_round_id`＝更早轮 ≠ C——旧 E_H queued 不阻塞；E_H 与 H 无权威关联也不需要：前提按 origin 关联求值，不按登记交集）→ ``markScanComplete(C,{artistId:A})``＋``applySimilarity(C,{artistId:A})`` → S 合法发布（因 F 残留如实 partial_released）、F 不发布、H 仍 failed_retryable 且未关闭、不发 C 整轮 complete（F 残留使 closeIfIdle 不关、SIM ``roundSettledOf(C,A)``=false）；C 自身所含历史重扫未完成的反向保留（origin=C 的重扫项 queued/running/failed_retryable 仍阻塞）；任务阶段退出/startup 恢复变体：恢复入口 4 对 failed_retryable 组判假零操作（§2.4.1-b R3——恢复不携 failureSite，(c) 不求值），P1 重试链重执行 T、相似度再失败（事实①在案＋该组未完成集合逐件现态绑定证据成立（:566）⇒ (c) 真）→ live 入口 1 携 `failureSite='similarity'` 按同一 origin 前提推进，S 仍发布；共享轮变体（B04 startup 单轮多画师，真实共享 R、B 重扫队列、admission／engine／gates 进入，禁手动 mark／直接调 advance(B) 替代生产入口、禁以 A 成功为 B 发布前置）：R 同含 A、B——A 任务 failed_retryable 且 A 有成功回执候选（入口 1：s 发布、f 不发布），B 候选 b 已回执成功但 B 的重扫项（origin_round_id=R）仍 queued（零 H 登记——`hasUnsettledRescanForArtistRound(B,R)`=true，B 的 GM-325 前提不满足）→ A 调 ``gates.advancePartialRelease({roundId:R, artistId:A})``：``markScanComplete(R,{artistId:A})`` 只转 A 的候选（B 候选停 candidate）、``applySimilarity(R,{artistId:A})`` 只按 A 行发布（B 已回执行不被发布）——断言 A 的推进不发布 B、B 的状态迁移为零；B 前提解除后的真实推进入口（engine 既有流程调用）：①B 的 R 任务在重扫完成后成功收尾 → afterTask 全轮 guard 失败（A 未定，engine.js:169）→ 入口 2 ``advancePartialRelease({roundId:R, artistId:B})`` 推进 b（``markScanComplete(R,{artistId:B})``：b candidate→gate_pending；``applySimilarity(R,{artistId:B})``：b released，因 A 残留如实 partial_released）；②B 的 R 任务已在重扫进行中先收尾（入口 2 当时前提未满足、无操作）→ 重扫 H 内 B 任务 done、队列项置 done（engine.js:219，H 全复用 b 成功回执、不在 H 复制候选）→ 入口 3 ``advancePartialRelease({ artistId:B })`` 按 R 分组推进 b——两变体各自断言：b 经原 R 发布、A 的 f 仍不发布、R 不关闭（``closeIfIdle`` 全轮计数含 A 的 failed_retryable 与 f 的 candidate/gate_pending 残留）、不提前发整轮完成（SIM ``roundSettledOf(R)``=false）、各画师范围真正 settle 后才各自唯一完成；含任务阶段重启（failed_retryable／部分发布持久，恢复后各入口实时重判前提）；**重启断言四条**（从真实共享 R、B 重扫队列、admission／engine／gates 进入；不得直接调 advance(B) 替代被审生产入口——生产入口＝组合根启动恢复链调用的 gates.recoverPartialRelease()；不预填 gate_pending／released）：①队列 done 提交后、advance 前中断（engine.js:219 已持久、入口 3 未执行）→ 重启；②重启保留较晚合法未关增量轮 Q（GM-326，R 仍有失败残留）：startup.register 把 B 新任务落 Q（rounds.js:24—27 选 Q 非 R），Q 内 revisited 全复用 b 成功回执、不在 Q 复制候选（engine.js:49—54）；③原 R/B 由**具名恢复入口**发布：组合根启动链调 gates.recoverPartialRelease() → 按 (R,B) 分组调用同一 `partialReleaseEligible({roundId:R, artistId:B})`（不传 `failureSite`：(a)＝R1 任务已 done；【可发布行】＝b 有成功回执且 B 重扫已 done 不再阻塞——同一函数一次求值）→ markScanComplete(R,{artistId:B})＋applySimilarity(R,{artistId:B}) → b 经原 R released（因 A 残留如实 partial_released）、A 的 f 不发布、R 不关闭（closeIfIdle 全轮计数含 A 残留）、不提前报 A 完成（A 页对未终态且 ``roundSettledOf(R,A)``=false）、B 自身真正 settle 后唯一完成；④入口 2 同类时点覆盖：B 任务 ``scheduler.complete`` 已持久（engine.js:147）、afterTask 推进前中断 → 重启由同一入口 4 愈合（同组前提重判推进），并断言 guard 通过路径（无其它画师未定）在重启后仍走既有全轮 ``markScanComplete`` 调用点（engine.js:169—170），其内部按同一 ``partialReleaseEligible`` 逐画师组过滤、无重扫组行为不变；四变体均断言 C/A 或 R/A 真正 settle 后才发各自唯一 complete、此前不发 complete、不重排、不报完成（§2.1）。仅比较器／封面提供方可用具名替身，不预置 released 新页、不替换整段 ``pairs.similarity``。``::'683 H执行轮历史重扫未完不发布'``（r6-F01 反例全链，真实 engine＋admission＋gates，不预填夹具、不手动 mark）：A 的增量轮 C 有失败候选 F（F×O 持续抛错）→ 真实 queue.submit(A) 提交 E（origin_round_id=C）→ executeRescanEntry 开 H 并调用 scheduler.ensureTask({...,rescanId:E}) 同事务写 T_H(scope=full_history) 与 (E,H) → H 取数 [S,F,U]：S 经 admission 对 O/F 成功并落回执，F 再抛错、U 未扫、T_H failed_retryable → 入口 1 ``advancePartialRelease({roundId:H,artistId:A})``：成功回执在但 executionPending=true → allowed=false，断言 H/S 零发布、零 candidate→gate_pending、E 未完成；入口 4 重启同判据同态；E 真实 done 后才由同一 `applySimilarity(H,{artistId:A})` 发布 S（F 仍不发布，F 成功后整轮唯一完成）；同时保留 origin=C 的 queued 阻塞 C、无关旧 E 不阻塞 C 断言；``::'683 常规 guard 通过但 origin=C 重扫未完成'``（单画师与共享轮各一条，真实 engine 常规 afterTask 支路，不手动 mark）：C 全部任务 done、S 已取得成功回执、E 仍 queued（或 running，origin=C）→ engine.js:169 roundHasUnsettledTasks(C)=false 后进入常规 `markScanComplete(C)`；因同一 `partialReleaseEligible` 的 originPending=true，S/C 组保持 candidate、零 candidate→gate_pending，`applySimilarity(C)` 零发布，轮不关、不发 complete；共享轮中 B 组无重扫仍可迁移/发布；E 真正 done 后由入口 3/4 的 `advancePartialRelease` 先以同一 `partialReleaseEligible` 调 `markScanComplete` 将 S 迁 gate_pending，再由 `applySimilarity` 发布 S。``::'683 执行轮绑定取 ensureTask 返回轮'``（F02 反例）：E1 开 H1；T1 首条记录失败后由 engine.runTasks 收尾回队（engine.js:188—191，:190 先于 :191 retryPass 判断）置 `queued`，drain 结束时 T1 仍 `queued`、`round_id=H1`（不是 failed_retryable），E1 队列项 failed_retryable；E2（origin=H1）开 H3 时 `ensureTask` 在 scheduler.js:55—57 看到 active `queued` T1（`repository.js:10` 的 ACTIVE_TASK_STATES 含 queued）并复用 T1（task.round_id=H1）；`ensureTask({...,rescanId:E2})` 同事务写入 `(E2,H1)`（提交后该键恰 1 行且本次新增 1——新键不被 `INSERT OR IGNORE` 吞，F16-02 与 §2.4.1 表后象限同口径），`(E2,H3)` 不存在或存在也不影响 H1 的阻塞判定；H1 的候选在 E2（以及 E1 若仍未终态）期间零 candidate→gate_pending、零发布，直到对应 E2 真正 done；断言 H1 被查询命中、H3 不被绑定；``::'683 ensureTask事务断点'``（F8-01，真实 queue.submit→ensureTask，进程断点）：E 的 origin_round_id=C；`scheduler.ensureTask({...,rescanId:E})` 经 withTransaction 单事务复用/新建任务并写关联；终止读值口径＝事务外已提交快照对 `rescan_execution_round` 按 `(rescan_id, round_id)` 主键的行数（019 既有表既有主键，经既有连接只读观察，不新增表/列/状态/导出面）；复用按「本次键是否已提交」分叉、新建必属本次键未提交（F15-02／F16-02；逐 `(rescan_id, round_id)` 键计数）：①任务 INSERT 后、关联 INSERT 前退出（复用为事务内查回 T1 后）：新建分支回滚后本次任务/关联皆不存在、终止读值 **0 行**；复用·本次键已提交（首登记 `(E,H1)` 已 COMMIT——T1 取数 await 中退出、重启后 queue.recover 回 queued、重扫源再认领 E 复用 T1 同键重写）回滚后该行保留——持久读值断言 **1 行、本次补写 0**，T1 与旧关联不变；复用·本次键未提交对照值 **0 行**（重启复用 T1 并补写该 1 行）；②关联 INSERT OR IGNORE 后、COMMIT 前退出：同①象限——本次键已提交复用 **读值 1／写增量 0**、本次键未提交复用与新建 **读值 0／写增量 0**；③COMMIT 后、executeTask 前退出→任务与本次关联同时存在（本次键读值 1 行——已提交复用补写 0／未提交新增 1）；重启 startup.register（「断点1/2 则新建」只限本次为新建任务分支——新建回滚后任务皆无、重启重建；复用任务分支断点1/2 回滚保留 T1 与已提交旧键关联、重启复用 T1 并按本次键是否已提交决定补写，F16-02）→queue.recover（E→queued）→requestDrain 的普通 claimNext 跳过关联 T（守卫命中）→重扫阶段认领 E 复用/新建并执行一次→E done、入口 3 的 `onCrawlSettled`（`rescanRoundsOf` 逐轮）→`requestDrain`；断言 T1 只执行一次、E 只 done 一次、rescan_execution_round 不新增 (E,H2)；取数 [S,F,U]（S 成功、F 抛错、U 未扫），E 未 done 时 H/S 零 candidate→gate_pending、零发布；E done 后同一 `applySimilarity` 发布 S；可重复台架：子进程＋可注入 db 代理／测试专用 hook，在 task INSERT 后、association INSERT 后、COMMIT 后各退出一次；或用 SQLite trigger 模拟回滚；生产代码不留测试专用分支。；``::'683 claimNext与atBoundary同守卫'``（真实 commit/重启，不夹具）：A档1、B新任务档3、B一条合法记录；COMMIT 后、executeTask 前退出→重启 startup.register（A复用 T_A、B新建 T_B）→queue.recover（E→queued）；分别按先 P1 启动 kick／先 P2 提交 kick 执行（都进同一 requestDrain）：断言 B record 游标真实推进、requestDrain 返回、无 yielding 死循环且 record 不重复取数；E 经唯一 executeRescanEntry 认领一次、T_A 只执行一次、关联不新增 (E,H2)；无关旧 E／异画师任务照常、无关联普通任务按原档位调度。；F10-01 单 drain 两源收尾：沿用 A档1/B档3/B一条合法记录，COMMIT后executeTask前退出→重启 startup.register＋queue.recover；提交侧 P2 kick 与启动侧 P1 kick 无论先后都只进同一 requestDrain：断言一次 requestDrain 调用内完成 B 收尾→无活动增量→认领 E→executeRescanEntry 执行一次→返回；B record 推进且不重复；E 自动认领、不在测试尾手工调用；T_A 只执行一次、关联只新增实际 H；E done 后原相关轮各完成一次；无 yielding 死循环；保留关联 done/无关联普通任务与异画师任务断言。；F11-01 失败重扫回队：两种 kick 顺序均从真实 queue/engine/admission/gates 进入——E 首抛后下一轮成功，断言首抛项自动再入（不需手工调用执行函数/queue.recover）、已完成页对不重算、E 仅 done 一次并唤醒 `rescanRoundsOf` 全部关联轮；持续失败分支：比较器同画师持续抛错且另有 E2，E 按每 drain 每个 id 1 次上限有限重试后 `requestDrain` 返回、不忙等、E 保持 failed_retryable 且 `(E,H)` 保留、E2 照常处理并完成、发布/完成闸拒绝；不得测试尾补调 requestDrain 以外的入口。；F12-01 跨 drain 恢复：D1 内 E 连续失败耗尽预算后正常返回（E=failed_retryable、关联全保留、E2 可完成）；比较器恢复后由既有 requestDrain 生产入口（P2 提交 kick）进入 D2（不手工 queue.recover/不调用内部执行函数/不直接调 advance），断言 E 被回队并可认领、必要对成功、completed 对不重算、E 仅 done 一次、全部关联相似轮各完成一次；两种认领顺序各一条；预算口径＝每 drain 每个 failed_retryable id 至多 1 次晋升（入口快照、去重；总分＝快照大小）、retryPass 二次不另给。；F13-01 跨 drain 自动再入（真实 engine＋POST 路由＋requestDrain 链，不手工 queue.recover/enqueueRescan、不直接调 advance）：变体 a 比较器替身按调用序在前 N 次抛错、其后成功——`await engine.requestDrain()` 内 D1 pass 失败耗尽快照预算后，由 P4 的 setImmediate 自动再入 D2，D2 中 E 被回队并可认领、必要对成功、已完成配对不重算、E 仅 done 一次、`rescanRoundsOf(E)` 全部关联相似轮各唯一完成；变体 b 持续失败——D1＋P4 的 D2 中两个 failed 项 E0/E1 各试一次后均失败、requestDrain 返回、两者 failed_retryable、关联保留、发布/完成闸拒绝；变体 b′（独立参数场景，O15-01）：D2 中 E0 持续抛错、E1 第二次尝试成功——同链内 E0 保留 failed_retryable（关联保留、零发布、完成闸不放行）、E1 当轮 done 并经入口 3 对 `rescanRoundsOf(E1)` 逐轮唯一完成相关轮；快照交集与 skip 规则（§2.4 ③：每 id 每 pass 至多 1 次）允许该结果；**断言 D2 返回后由 §2.4 ③ 登记的同一失败退避定时器续跑**（链结束仍有 failed_retryable 即按 5s×2ⁿ／60s 封顶开新链，直到重扫项与普通任务都无 failed_retryable 才取消定时器并停止；无第二条唤醒源、无轮询、无第二个定时器）；随后比较器恢复，由真实 `POST /api/crawl/rescan`（另一画师 E2；既有生产入口 P2 具名事件，不手工 queue.recover/enqueueRescan）开新链 D3：failed 快照含 E0/E1，按 id 序各晋升 1 次（`promoteFailedRescan({snapshot, skipIds})`，晋升集合＝入口快照 ∩ 当前仍 failed_retryable − skipIds），E0/E1 各执行一次并成功 done，E2 走新提交 queued 项执行一次；无忙等、无 E0 饿死 E1；变体 c「pass 中新失败项到达」：D1 内 queued E2 被认领执行并失败（不在 D1 进入时快照）→ P4 的 D2 重取快照含 E2 → E2 同链内自动获一次尝试并成功——两类来源（进入时快照项、pass 中新失败项）各自晋升、互不吞并；F13-02 生命周期四窗口（真实 submit/engine/admission/gates，不预填）：w1 `claimNextRescan` 置 E running 后、`ensureTask` 前退出→重启 `queue.recover` 回 queued→drain 新建任务＋关联一次（观察 task/association 各 1）；w2 `scheduler.complete` 已持久 T.done、`:219` 前退出→重启 E=queued/T=done→drain 新建任务与执行轮关联并只执行一次（旧 T.done 留历史、已 completed 页对/回执复用不重算）、E 按新 T done 结算；同窗口另一变体 `:219` 抛错、`:223` 落 failed_retryable→promote→新建任务→E done；w3 H1/T1 failed、H2/T2 成功 E done 后，普通 retryPass（engine.js:188—191）把旧 T1 回 queued→claimNext 执行 T1 一次（revisited 复用）→T1 done、E 保持 done、不重复完成；六格（新建/复用×三断点）逐格断言观察值见 §2.4.1 表后六格；F13-03 已迁 gate_pending 的发布窗口（真实共享 R、A 持续失败、B 的 b 候选有成功回执且无未终态重扫）：B 走入口 2 `advancePartialRelease({roundId:R,artistId:B})`，`markScanComplete(R,{artistId:B})` 写完 b→gate_pending、在 `setRoundStatus(R,'settling')` 前中断（R 仍 running）→重启 `startup.register()`→`gates.recoverPartialRelease()` 以 candidate∪gate_pending 发现 (R,B)（b 已不在 candidate）→同一 `partialReleaseEligible`（不传 `failureSite`：(a)＝R1 任务已 done 真＋【可发布行】真，一次求值）通过→同一 `markScanComplete(R,{artistId:B})`（幂等置 settling）＋同一 `applySimilarity(R,{artistId:B})` 发布 b（因 A 残留落 partial_released）→B 相似轮唯一完成；A 的 f 仍不发布、R 不关闭（closeIfIdle 计数含 A 的 failed_retryable 与 f 的 gate_pending）、不提前整轮完成；同变体在 settling 已写、apply 前中断亦由入口 4 愈合；F13-04 单 drain 所有权（真实提交＋两个生产 kick＋可控取数阻塞）：POST 提交 A 开链、重扫阶段认领 E_A 并执行 T_A 在取数 await 阻塞；此时另一次真实 POST 提交 B 触发 `requestDrain`——第二次 kick 合并（wake），不并发调用 `executeTask`、T_A 执行计数=1；B 的队列项保持 queued 直到本链处理；阻塞解除后 T_A done、E_A done 一次，链回到循环再认领 B 的项；无死锁、无回队预算竞争、B record 游标推进一次；T_A 只执行一次、关联只含实际执行轮。；F14-01 恢复准入负向断点（真实启动链，禁预填状态、禁直调 advance/recoverPartialRelease）：单画师普通增量 R（无任何重扫 E）、取数 [a,b]，a 的成功回执已落、b 未扫时进程退出 → 重启 `startup.register()`（scheduler/queue recover：R 的任务 running→queued）→ 组合根启动链的 `gates.recoverPartialRelease()` 对 (R,A) 调同一 `partialReleaseEligible({roundId:R, artistId:A})`＝false（不传 `failureSite`——(a) 假、(c) 恒假；§2.4.1-b R4：无扫描完成事实——任务未终态；(b) 已删除、组内发布事实不参与资格）→ 断言 b 仍 candidate、不入流、零迁移零发布、`closeIfIdle` 不误关轮（b 计入待发布残留）、不误报扫描完成；同轮另一画师 B 的 R 任务已 done、其候选 b_B 已 gate_pending（另一已获准组，中断前经入口 2 迁移）→ 恢复仅对 B 组执行两步并发布 b_B、A 组零操作；随后 R 续跑成功收尾 → 既有 afterTask 路径发布 b（正向对照，触发者＝⑤① `onCrawlSettled`）。；F15-01 一般抓取失败不构成恢复准入与 live 推进资格（真实启动链，F16-01 修订断言窗口＝恢复前导完成 → P1 重试链收尾：T 重执行、第二账号取数再失败、入口 1 已携非相似度 `failureSite` 真实调用并被拒；断言显式观察首件 a 的持久事实而非只测任务状态迁移——错误实现若在入口 1 放行 a 即红）：普通增量 R 取数跨两账号——A 先成功处理 a（a 已 candidate 且 `listLatestPairReceipts` 按 (a.source, a.sourcePid) 命中 similarityOk=true——回执与候选状态各自读出作证），下一账号取数首抛 → T failed_retryable（failure 事件 detail.type='crawl'）→ 进程在入口 1 推进前退出 → 重启 startup.register＋组合根启动链 `recoverPartialRelease()`：R3 判假（§2.4.1-b——fetchRecordsFor 与 pairs.similarity 同 stage('crawl')、detail.type 同值、261-09/10 禁按 reason 猜、候选缺回执不足为判据）→ 断言 a 仍 candidate、其成功回执仍在、零迁移零发布（crawl_work 无新 released/partial_released）、`closeIfIdle` 不误关轮；正例对照（真持续相似度失败的组不被一刀切死，同一真实链）：重启后 P1 drain 的 retryPass 重执行 T、相似度再失败（事实①在案＋该组未完成集合逐件现态绑定证据成立（:566）⇒ (c) 真）→ live 入口 1 携 `failureSite='similarity'` 调 `advancePartialRelease` 推进（S 发布/F 停留、partial_released 如实）——续办经生产入口完成，恢复准入判假不阻断该组。``::'683 取数重试链走完仍不发布'``（F16-01 独立负向，同一真实链续跑：第二账号持续取数失败，P1 重试链及后续具名 kick 的自动重试全部耗尽、任务终态＝**queued**（engine.js:190 先把失败任务回 queued、:191 才因 retryPass 停递归——与同表 E2 复用用例依赖的回队路径一致，不为凑断言改 :190/:191 顺序）——全程现场位点＝`fetchRecordsFor`、`failureSite` 从非 'similarity' ⇒ (c) 恒假；断言整链结束后发布被阻止（a 仍 candidate、零迁移零发布、`closeIfIdle` 不误关、不发 complete）；与 F15-01 负向互补——彼处断言点在入口 1 单次调用被拒，本例覆盖重试耗尽后的终态）；F14-03 恢复不夺权（真实链）：启动链承诺在 listen 前创建、注入 `requestDrain` 作门内恢复前导——observeExits 期间发起真实 `POST /api/crawl/rescan`（E2）：断言 E2 仅持久排队（queued）、其 drain 等待前导，恢复链（register 的 recover 写点＋`recoverPartialRelease`＋resume）先于本进程任何 pass 完成，前导完成后首 pass 才认领 E2；断言恢复一次性——首个 pass 开始后无任何 recover 写点再触发（queue.recover／scheduler.recover 调用计数恰 1），无 E.running 被 recover 回写的重叠窗口。；F14-04 未接线断言：比较器／封面未供货、engine 未构造阶段，`createCrawlRoutes` 的 `requestDrain` 注入为空——真实 `POST /api/crawl/rescan` 仅 `queue.submit` 持久排队（origin_round_id 照写、返回成功、无报错、无 drain 启动）；接线（engine 构造并注入）后的第一次具名 kick（P1 启动或下一次 P2 POST）真实消费存量 queued 项一次（无第二消费入口、无轮询补洞）；`::'684 运行时簇投影'`（R7-06）：O 已发布、N 新命中且本轮未 settle ⇒ GET /api/waterfall/similarity/round（running）的 clusters 已含 O/N 同簇（A01 条目可读，read face＝listLiveClusters），而真实 view 的卡片顺序与锚点不变（GM-319 rule/1），reordered 仍只由完成前后的可见全序决定；settle 后沿 §2.1 既有扩员路径把 N 写入成员；`::'683 恢复资格同一函数'`（F08）：同一 (roundId,artistId) 组构造 (a)=false／(d)=true 的持久事实，入口 4 与 §2.4.1-b 同调 `partialReleaseEligible`，两者均判 true（不再出现「恢复只认 (a)」的第二判据）；:419 的 boundary 筛选不被引作资格。@B06 补证真实封面获取段 |
| 683-求值 | `tests/integration/similarity/round.test.js::'683 建轮即求值'`（F-02——「GET 建轮之后谁触发执行、在哪一步完成」的单一链路）：①C2 已结束（`roundSettledOf=true`）后首次 GET → 建轮 → `startForSelection` 返回前触发的 `runPending` 完成扩员→落账→`completeRound`（GET 响应即时返回，事件循环 flush 后轮次 `completed`、唯一 complete 事件发出）；②C2 未结束时同入口只推进可做页对、不 complete，等待 ⑤ 通知；提供方未就位时以替身注入执行段验证接缝（执行段本体 [待依赖 @B06]） |
| 683-预热 | `tests/integration/similarity/admission.test.js::'683 已准入未发布页进入比较'`（F-02 单一触发链，@B06 coverProvider 具名替身）：大画师已准入未发布页 U（worker 暂停在 U 之前）→ 首次 GET：`startForSelection` 建轮后同入口调 `warmAdmitted(artistId)`；U 经 `coverOf(U)` 发起封面获取（替身记调用）→ 替身发 `subscribeCoverSettled({artistId,workId:U,pageKey,coverState:'ready'})` → 唯一 cb 调 `kickCoverSettled` → `warmAdmitted` 对 U 的 `necessaryPairs(U, admittedPagesOf)` 逐对 `executor.ensure`（比较器替身收到调用）→ 全部终态后 U 的必要对事实均为 completed/failed；全程不滚动、不额外 GET；无 running 轮或全 ready 时事件零写；不构造第二执行器（executor 调用计数与 pair 事实键一致） |
| 686-再入 | `tests/integration/similarity/round.test.js::'686 封面就绪再入'`（F-04，@B06 事件替身＋真实 runner/executor）：已 settle 轮的已发布必要对首读 `coverState='pending'` → runner 不完成、该对不落事实；无用户动作，替身发 `subscribeCoverSettled(... 'ready')` → 唯一订阅 cb 调 `warmAdmitted`＋`runPending({artistId})` → 同一 executor 重算该对并落 completed → 该轮满足完成判据后 `completeRound`；重复发同一事件（同 coverState）→ executor 命中 completed 零重算、complete 不重复；事件 cb 计数＝1（唯一订阅），不新增定时器/轮询/第二执行器；事件间每对 `setImmediate` 让出、封面走 background 档（§2.5） |
| 683-空轮 | `tests/integration/similarity/round.test.js::'683 空必要集合完成'`（F-03）：无任何 crawl_task 登记行的画师 → `relatedRoundOf=null` → GET 建 running 轮（related_round_id IS NULL）→ `runPending({artistId, crawlRoundId:null})` **命中该 null 身份轮、不早退**；`roundSettledOf=null→true`、`planPairs` 空集 → 完成物化（空簇）→ `completeRound` 一次、完成事件一次；再调同一入口命中 completed 去重、零重复；不新建第二个 running 轮；`crawlRoundId=null` 且确无 null 身份 running 轮时零副作用 |
| 684-投影 | `tests/integration/similarity/round.test.js::'684 运行中组数非零'`（F-06，真实 admission→executor→runner）：running 轮（未 settle）中 admission 的 `similarity(ref)` 落 O×N=match 后 executor 发 `pair-completed({artistId})` → 唯一订阅的 `runPending` 在零 pending 下仍执行 buildClusters→整体替换→簇集合变化发 `similarity-group`（`clusterCount=1`）；A01 状态条目在 running 期读到的簇成员含 O/N 两页（live 投影 listLiveClusters），不是物化簇的仅 O（F06）；完成时 `completeRound` 复用同一 buildClusters 结果、组数一致；不另设计数表/第二投影函数（事件 clusterCount 与当轮簇集合大小逐一相等） |
| 676-反交错 | `tests/integration/waterfall/cluster-order.test.js::'676 反向交错终局全画师簇'`（F-09 相反交错）：S1 扩员窗口内（首次扩员读集合后、completeRound 提交前）独立 C2 发布 Z → S1 按 §2.1 固定点协议重读 `cardsOf` 发现 Z、再次扩员落账 → 最终簇与真实 view 含 Z（扩员到最终提交期间无页丢失；与 §6 676 既有「先独立发布再旧轮扩员」交错互补） |
| 683-02 | `tests/e2e/waterfall/cluster.spec.js::'683-02 可见区域只渲染'`（GM-197／§2.4 边界）：大画师已发布 N 卡、无滚动时只挂载窗口附近卡片（`waterfall-item-*` 数 < N，窗口外占位元素保持总高度）；`GET /api/waterfall/similarity/round` 仍 running（进入即启动不受 DOM 挂载数影响）；滚动/可见范围不改变页码、`crawl_work.release_state` 与 `GET /api/waterfall` 的权威全序（`sortedCards` 全序＝`orderWithClusters`，可见范围未参与准入与排序） |
| 684 | `tests/integration/similarity/round.test.js::'684 逐组更新与完成'`：每簇演进落账即发 group 信号（消费动作＝§2.6）；完成判据＝全部页对终态且相关整轮 settle（§2.1）；`::'684 相关轮未定不完成'`：真实 runner 消费注入的 `roundSettledOf`（B04 事实只读，不复制状态机）——S 已发布、同一相关轮 N 的必要对比较失败（该轮该画师存在未定任务或 candidate/gate_pending 待发布残留，画师维度口径见下）时，即使本轮页对全终态也不发 complete、GET 现状仍 running、前端不回顶不报完成；N 重试成功且相关轮真正 settle 才发唯一 complete；历史成功行的 `partial_released` 标志不作为独立阻断——残留清空后即使该行仍带 `partial_released` 也允许正确完成（不为清标志新增迁移）；`::'684 独立新轮不被旧轮阻断'`：建轮冻结的相关轮身份＝当时该画师最新登记任务行所属轮（`latestTaskRoundForArtist`），同画师无关旧轮残留不进入新轮的 `roundSettledOf` 输入、新轮照常完成（GM-326）；`::'684 旧相似轮不吞并独立新轮'`（真实 GET＋runner＋B04 域事实进入，`roundSettledOf` 用真实供货链，不恒 true、不手动重建成员夹具、不用恒定返回 C2 的身份替身）：先 GET 建 S1（绑 C1）并留 N1 比较失败残留（C1 无活动任务仅余残留），再赖 638 分派开独立 C2——①C2 必要检索与发布独立完成并 settle／关闭，之后再 GET：`latestTaskRoundForArtist(A)` 只读任务行事实返回 C2（C2 的任务是 A 最新登记任务；不回退 C1、不因 C2 已关闭而消失）→ 取得 S2（冻结 relatedRoundId=C2）而非复用 S1，S1 仍 running、不被迁移、不被误称完成，C1 残留不阻断 S2 在自身身份上完成，C2 已关闭的 completed 相似轮仍按 roundId 可消费；②C2 尚未发布变体（b 仍 candidate/gate_pending、C2 无任何已发布行）：GET 的身份查询按任务行取得 C2 → S2→C2 并等待 C2（不发 complete；旧 C1 有残留或已 settle 均不回退 C1、不为旧范围新建完成轮）；③C1/C2 均结束变体：S1、S2 各自在自身身份完成，再 GET 建新轮绑 C2（页对全复用、无第二条重排链）；④重启后交错恢复同态（S1 绑 C1、S2 绑 C2 各按 017 冻结身份恢复与完成，§6 687 恢复链）；`::'684 零发布首轮等待'`（从真实准入候选且零发布开始的全链）：C2 已有合法 candidate 页 N（任务 running／failed_retryable、无任何已发布行）→ GET：`latestTaskRoundForArtist(A)`＝C2（C2 的任务行表达「已开始、尚未发布、仍待做」）→ S 绑 C2、`cardsOf=[]` 冻结空成员 → `roundSettledOf(C2,A)`=false → 页对空集与 settle 未满，不发 complete、不回顶、不报完成；N 重试成功 → admission 落账 → gates 发布 → C2 settle → 同一 runner 入口扩员（N 入最终成员）→ 按簇物化协议构簇 → 唯一 complete；`::'684 任务先行零作品等待'`（真实 startup/scheduler/engine→GET→runner 链，roundSettledOf 用真实供货链，不预填 candidate、不恒 false）：新画师 A 绑定账号、在勾选集且有抓取范围 → startup 开 C2 并建任务 T——①三态零作品变体：T 为 queued（scheduler 持久排队）、取数 running（engine 已置轮 running、await 取数未入 processRecord）、取数首抛 failed_retryable，三种状态 A 在 crawl_work 均零行 → GET：`latestTaskRoundForArtist(A)`＝C2（任务行携带 round_id；不以作品零行推出无所属范围）→ S 绑 C2、`cardsOf=[]` 冻结空成员 → `roundSettledOf(C2,A)`＝false（queued/running/failed_retryable 均未定）→ 页对空集与 settle 未满，不发 complete、不回顶、不报完成、不供给「相似度检索完成」；②首次取数与必要相似成功、真实发布并 settle 后才唯一 complete（扩员→物化→完成同链）；③实际零结果扫描变体：T 取数完成但无作品 → 仍须等 T 终态（任务未定口径）后才完成，不因作品零行提前；并新增 origin=C 零候选变体：C 任务取数 [] done、E 为 queued/running/failed_retryable 且零候选 → roundSettledOf(C,A)=false（第三条件 hasUnsettledRescanForArtistRound 命中），不发 complete、不报完成、不回顶；E 真正 done 后经入口 3 对 `rescanRoundsOf(E)` 逐轮调 `onCrawlSettled({artistId,crawlRoundId})` → `runPending({artistId,crawlRoundId})` 才允许一次完成；E 重启同态子例：E 为 queued/running/failed_retryable → 执行 `startup.register()`／`queue.recover()` → running/failed_retryable 回 queued、done 不回置，`rescan_queue.status` 与 `origin_round_id` 同态；`roundSettledOf(C,A)=false`，不 complete／不报完成／不回顶；E 重启后普通 runTasks 的 claimNext 跳过与 E 关联的 T（守卫），requestDrain 的重扫阶段认领 E 并复用/重建任务执行至 done，再经入口 3 的 `onCrawlSettled({artistId,crawlRoundId})`（`rescanRoundsOf(E)` 逐轮）→ `runPending({artistId,crawlRoundId})` 唯一一次完成；S(C) 必须由 related_round_id=C 查得（不是按 similarity id 命中）；crawlRoundId=null／无 running 相似轮时零副作用；无关联 E 的真实零结果仍可完成、无关旧 E 与异画师 E 不阻断；F9-01 关联轮联邦：C 零结果 done→queue.submit(E, origin=C)→执行轮 H 零结果建 S_H（related_round_id=H）→E done 仅经入口 3 对 `rescanRoundsOf(E)`＝{C,H} 逐轮调 `onCrawlSettled({artistId,crawlRoundId})`→`runPending({artistId,crawlRoundId})`；断言 S_H 与 S_C／其它受该 E 影响的 running 相关轮各唯一 complete；origin=NULL 跳过 NULL 元素、但有 execution=H 时仍完成 S_H 一次（其余零副作用）；H1/H2 多执行轮均被唤醒；重启同态；无关轮不完成。；O26-01 共享轮断言：S(B,C) 的 artist_id=B、related_round_id=C，A 的 `runPending({artistId:A,crawlRoundId:C})` 不得完成 S(B,C)，仅 B 自身唤醒可完成；④任务阶段重启同态：T 经 B04 恢复仍在，相似轮按 017 冻结 C2 恢复，同判据等待；⑤已完成旧范围＋新轮任务尚无作品：C1 已 settle、C2 任务 T 零作品 → GET 身份＝C2（T 为最新登记任务）→ 不误消费 C1 的完成、不为旧范围新建完成轮；`::'684 启动复用早轮不误绑晚轮'`（r9 反例，真实域链按序制造，身份不用替身、不预填相似完成事实、不为测试强制新建更大号轮）：C1（id 小，incremental）先含 A、B——A 旧任务取数零结果 done、B 取数抛错 failed_retryable（C1 因 B 未定不关闭；failed_retryable 不算 active（仅供新建/ensureTask 的 active 复用集合，`repository.js:10`）但算未定（`roundHasUnsettledTasks`，`repository.js:61—67`），两口径各自真实用途）；A 经既有重扫队列完成 C2（full-rescan，取数零结果，任务 done，C2 无未定任务/残留而 closed；A 两轮 crawl_work 均零行）→ 执行真实 `startup.register`：`ensureStartupRound` 经 `findResumableIncrementalRound` 返回未关闭增量轮 C1（不返回已关闭 C2、不强制新建更大号轮），scheduler 为 A 真实创建 T_new(A, round_id=C1, queued) → GET：`latestTaskRoundForArtist(A)`＝**C1**（T_new 是 A 最新登记任务——任务行 id 登记序；轮 id 只表创建序，不表任务登记序）→ S 绑 C1、`cardsOf=[]` 冻结空成员 → `roundSettledOf(C1,A)`＝false（T_new 未定；B 的 failed_retryable 属 B 自身范围，不进入 A 的判定）→ 不发 complete、不回顶、不报完成、不供给「相似度检索完成」；覆盖 T_new queued、取数 running、取数首抛 failed_retryable、真实零结果到终态（T_new 终态后 C1/A 范围 settle → 空成员唯一完成）、任务阶段重启（T_new 经 B04 恢复、S 按 017 冻结 C1 恢复，同判据等待）五变体；T_new 仍未定时再次 GET 幂等复用 S(A/C1)（不新建绑定 C2 的完成轮）；`::'684 等待期发布页入最终成员'`：S1 建轮时 O 已发布、N 已准入未发布，N×O 比较失败 → N 停 candidate/gate_pending、S1 冻结成员不含 N；N 重试成功 → admission 落 N×O=match → gates 发布 N（含 `partial_released` 变体）→ 相关轮 settle → 同一 runner 入口扩员后完成：最终 `listClusters` 与真实 view（`sortedCards`）含 O/N 连续簇、N 的 `qualifiedNew=true` 与 clusterTime 定位时间（GM-033/034 口径），其后才发唯一 complete；等待期间重启变体：恢复后同判据扩员（已入页跳过、幂等），最终成员/资格/页对事实与不重启同链取得；`::'684 无任务登记行按页对终态完成'`：该画师无任何 crawl_task 登记行（从未被任何抓取轮登记任务；作品行只随任务处理产生，`relatedRoundOf`=null；不是忽略所属轮内的 failed_retryable 或残留）→ S 绑 null、页对全终态后正常完成（不被 null 卡死）；身份排序键断言：同画师新登记任务（任务行 id 最大者取身份——含启动复用早轮的 T_new，round_id 可小于历史轮号）与所属轮已关闭（任务行仍在、身份不消失）均按任务行 id 登记序解析，不新增时间戳或映射缓存；`::'684 S 等待期重启靠真实普通收尾完成'`（F14-05，真实 startup/requestDrain/engine/gates＋runner 链，无任何重扫 E、无第二次 GET、测试不手调 runner、`runPending` 只经组合根注入的 `onCrawlSettled` 触发）：S 绑 C、T 未定且 C 零发布（零作品或候选未清）→ 重启 → `resume()` 后 S 仍等待（`roundSettledOf`=false）；P1 经 `requestDrain` 真实执行 T 并收尾：`afterTask` 的全轮 `markScanComplete`（guard 通过）→ 轮 settling → 同一 settling 循环内 `applySimilarity`（无发布时 `artistIds` 为空）之后，⑤① 对 `task.artist_id` 恒通知 `onCrawlSettled({artistId:A, crawlRoundId:C})` → `runPending` 重判 `roundSettledOf` 首次为 true → 扩员（有发布页则入最终成员）→ 物化 → 唯一 complete；断言触发者＝engine afterTask 的 ⑤① 通知（`runPending` 恰被该通知调用一次、无其它发起者）、complete 恰一次、`reordered` 按实际全序；与 E.done 用例（F9-01，触发者＝入口 ③ 对 `rescanRoundsOf` 逐轮的 `onCrawlSettled`）各自独立用例、各自观察触发者，不合并成一条；`::'684 共享轮按画师隔离'`（真实同轮双画师，供货链与过滤用真实域事实 `crawl_work.artist_id`／`crawl_task.artist_id`，不以预先按 A 筛好的供给替身回避）：抓取轮 R 同含画师 A 的页 a 与画师 B 的页 b——B 仍有 failed_retryable／candidate 残留时不阻断 A 的完成判据（`roundHasUnsettledTasksForArtist`／`countPendingWorksForArtist` 只计 A 在 R 的自身范围，不把全轮计数当 A 的完成）；R 最终允许扩员时 A 的 `listRoundPages`／planPairs 页对键／`listClusters` 绝不含 b、比较器从未收到 a×b，B 对称（b 的相似轮不含 a）；admission 的 peer 集合同样不含对方画师页；部分发布推进隔离：A 的 `gates.advancePartialRelease({roundId:R, artistId:A})` 在 B 重扫进行中（B 的 origin=R 重扫项 queued——`hasUnsettledRescanForArtistRound(B,R)`=true，GM-325 前提不满足）时不发布 B——`markScanComplete(R,{artistId:A})` 不转 B 的候选（B 停 candidate）、`applySimilarity(R,{artistId:A})` 不发布 B 的已回执行，B 的状态迁移为零；B 前提满足后经入口 2／入口 3（B 自身收尾 guard 失败或重扫队列终态的真实 engine 调用）或启动恢复入口 4（中断窗口愈合，§6 683 重启断言）发布；覆盖一个画师失败、两者全部成功、`partial_released`、重启扩员四变体。；`::'684 共享轮零结果收尾仍重判'`（F15-03，真实 startup/engine/admission/gates＋runner 链，无任何重扫 E、无发布事实、无手动通知；与 E.done 用例（入口 ③）、全轮 guard 用例（F14-05）各自独立用例、各自观察触发者，不合并）：同一增量轮 C 为 A、B 登记任务（startup.js:11—16），GET 先建 S_A（绑 C）、`resume()` 后 S_A 等待（`roundSettledOf(C,A)`=false）；A 取数返回 `[]` → T_A 经 engine.js:120、134、147—148 置 C running、T_A done 且 C/A 零候选；B 持续在取数阶段失败（failed_retryable）、无候选无部分发布——B 未定使全轮 guard 为假（engine.js:169）、C 未进 settling、:172 循环不访问 C、无重扫。断言：①T_A done 经⑤①对 `(A, C)` 恒通知 `onCrawlSettled` → `runPending({artistId:A, crawlRoundId:C})` 重判——既有三条件判据（:180—187）此刻对 (A,C) 为真且 B 的状态不进入 A 的判定 → S_A 扩员（零发布、空成员照常）→ 物化 → 唯一 complete；触发者＝afterTask 的⑤①通知（恰一次、无其它发起者）；②B 的 failed_retryable 经⑤①对 (B, C) 通知 → `runPending` 沿既有契约进入：B 任务未终态 ⇒ 不 complete／不重排／不报完成（S_B 不误完成）；若 (B,C) 仍有可推进 pending 页对，则照常写配对、物化簇、按实发 similarity-group（消费动作＝§2.6）——未 settle 只封整轮完成，不封逐对进展（F16-03，与 :424 同口径）；③「有发布结果」路径（⑤② artistIds）与「全轮 guard 通过」路径（F14-05 用例）各自保留不回归、各自独立观察。``::'684 未 settle 通知不吞逐对进展'``（F16-03，真实链）：共享轮 C 中 B 本次扫描无候选、但 B 的冻结相似轮 S_B 已有历史发布成员且仍有一待比较页对——B 在 engine.js:134 取数失败、:155 落 failed_retryable → ⑤① 对 (B,C) 通知 → `runPending({artistId:B, crawlRoundId:C})`：该 pending 页对本次成功 ⇒ 写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6；合法逐对进展不被吞）；同时 B 未终态 ⇒ 不 complete／不重排／不报完成，C 的完成仍唯一——待 B 真正 settle 后才唯一 complete。既有「相关轮未 settle 不回顶、不报完成」负向断言保留；`::'684 离页完成提示'`（F07）：WaterfallPage 卸载后 session 仍消费完成事件 → notify 恰 1 次、游标推进、无页面 refresh；重新进入不重放；`::'684 双 flush 单次终局'`（F05）：mount flush 与 SSE flush 同时从 completedSeq=4 起跑 → flushChain 串行，终局动作恰 1 次、notify 恰 1 次。@B08 补证提示渲染 |
| 684-01 | `tests/integration/similarity/round.test.js::'684 逐组事件'`：每簇演进落账恰发一条 `similarity-group`，`clusterId` 可在本轮当前簇集合解析；同一 `clusterId` 重读不重复；事件不触发 `refreshView`／卡片位移；消费动作＝§2.6 A01 状态条目（`GENERAL_LOCKED` A01／`G-CAND-111`）；`::'684 建轮即建零组状态'`：startRound 成功即发一条 `similarity-started`（载荷 `clusterCount:0`，幂等复用不重发）——零分组轮自任务开始即有可见状态事实（F-04；A01 渲染 @B08）；`::'684 并簇组数从簇集合重算'`：A/B、C/D 两簇后 B×C 合并 → 事件载荷 `clusterCount=1`（非对事件累加得出的 3；唯一进度源＝listLiveClusters 现集合，物化簇不参与进度口径，F-12/F06）。可见面断言 `tests/e2e/waterfall/status.spec.js::'684 A01 逐组进度'`（条目 N→N+1、无需回画师页，@B08 渲染） |
| 685 | `tests/unit/similarity/pairing.test.js::'685 配对复用与全配对'`＋`tests/integration/similarity/round.test.js::'685 逐对事实'`：复用 completed，跳过重复对，新图对旧图与新图互配都落账（页级身份，含同作品不同页 p0×p1，只排除同一页身份对自身）；必要页对与无序规范化均由 `SIM/PAIR:necessaryPairs`／`normalizePair` 单点产出，admission 与 runner 消费同一实现（断言两侧必要集合一致，无第二份循环/排除判定）；集成含跨轮复用历史 completed 对（`listCompletedPairFacts(artistId)`） |
| 686 | `tests/integration/similarity/round.test.js::'686 前台槽位优先、后台随后继续'`：后台封面请求在 `portPool` 队列等待时，preview/download 请求进入并先获释放槽，后台仍在队列、随后获槽继续；`::'686 前台请求先于下一对'`：runner 有 pending 对时 GET/page/refresh 返回 200 且先于下一对落账，之后 runner 继续；`::'686 失败项退避自动重试'`：D2 结束后仍有 failed_retryable（测试注入短退避观察 drain 定时器）→ 定时器触发下一链 → 失败项重试成功 → 沿既有 afterTask→markScanComplete→applySimilarity 补发布入流并经 ⑤ 通知推进相似完成（1041-07 及时入流）——全程无新 POST／无重启／无用户回页（F-05；终止条件＝链结束时无 failed_retryable 且无可认领 queued 即取消定时器并清零计数）；`::'686 queued 任务自主再入'`（F09）：STATE=queued、RECURSE=false、TIMER=true（唯一退避定时器），无用户 POST/重启，定时器到点开链认领该 queued 任务并执行一次 |
| 687 | `tests/integration/similarity/round.test.js::'687 重启续跑'`：重启后 running round 恢复，pending 配对继续，completed 不重算；恢复后该画师该所属轮仍有发布残留时不 complete，该范围 settle 且页对终态才完成（与建轮同一判据，不另建第二份完成输入）；settle 后恢复同走扩员（cardsOf 全画师已发布集合增量、已入页跳过），最终成员/资格/页对事实与不重启取得同一口径；无 pending 的恢复轮（全部复用）仍经完成物化形成本轮簇，`listClusters` 非空；completedSeq 持久恢复同态——重启后 getLatestCompletedRound 仍按同一完成序选轮（同刻完成的两轮不因重启改变选择） |
| 688 | `tests/integration/similarity/round.test.js::'688 整轮统一重排'`：轮内不动旧页；完成判据（§2.1）满足后才 `completeRound`，`reordered`＝orderChanged(完成前实际全序, 完成后实际全序)——两份序列由 orderOf 对**同一最终成员**各求值一次，簇投影分别为「完成前当前已生效簇投影」（getLatestCompletedRound→listClusters，无完成轮＝[]；不取本轮 running 已物化未生效簇）与「本轮最终簇投影」；成员新增（扩员）本身不构成 reordered=true（轮内普通入流保位；完成动作仍按 §2.1 重锚）；该画师该所属轮未 settle 时不发 complete、不触发重排；等待期扩员与重启前后最终簇/资格/成员一致，group 按真实簇事件发出（消费动作＝§2.6）、完整终态后才唯一 complete；group 断言：每次事件 clusterId 在本轮当前簇集合中可解析（A/B＋C/D 经 B×C 合并 → 发新合并簇 id，旧 A/B id 不再出现）；`::'688 普通新增完成不误报重排'`（真实 GET→admission→engine 回执→gates→普通 refresh→runner 完成→SSE 消费进入，比较器替身可控延迟与 no_match，不预填 released/completed 轮）：O 已发布、N 已准入待检索（O@10、N@20、最终 no_match）→ GET 建 S 冻结；同轮旧 failed_retryable 任务 T_old 零作品留 pending；N×O no_match 成功回执 → N 任务 done → afterTask 全轮 guard 失败（`engine.js:169`，T_old 未定）→ 入口 2 无 `failureSite` ⇒ (a) 假、(c) 不求值 ⇒ **零 candidate→gate_pending、零发布**；**T_old 未定期间 refresh 断言只有 [O]**（N 不提前入流、无候选泄漏、无位移）→ T_old 真实重试结束（零结果/revisited 复用）→ C settle → 全轮 guard 通过 → 既有 `markScanComplete(C)`→`applySimilarity(C)` 两步入流发布 N（**结清后只断言此两步入流与无提前发布**——F19-03：不对 HTTP 刷新与 runner 完成的先后作断言；`:424`/`:578` 在 engine 收尾即可直接 `runPending`，`:219—237` 可先于刷新请求完成并提交新簇，`:255—258` 读最新完成轮投影随真实交错二序皆可达，生产接线无「两次写入之间必经一次 HTTP 读」契约）→ runner 完成：完成前实际全序（生效簇投影＝[]）[O,N]、完成后（最终簇无新簇）同序 → **reordered=false** → 完成动作仍按 §2.1 reordered 状态语义刷新＋重锚＋回顶一次（权威全序与完成前相同、无可见位移），不重建全流；通知只出完成提示（SSE 载荷 reordered=false，B08 只出完成提示）；红→绿（F18-03）：红＝旧文「T_old 结束前 refresh 看到 [O,N]」——新资格下 N 不可迁移，只能靠恢复已删的提前发布；绿＝本条「未定期间 refresh 只有 [O]／[O,X]、N 零迁移零发布；结清后 N 经既有两步入流（刷新与完成的先后不作断言）」；`::'688 真实簇置换仍重排'`（同一真实链，三页反例）：O@10、X@20 已发布、生效完成轮簇为空；N@30 准入后 N×O=match、N×X=no_match 经 engine 回执；T_old 未定期间入口 2 零发布 ⇒ refresh 只有 **[O,X]**；T_old 结束、C/A settle → 既有 `markScanComplete`→`applySimilarity` 两步入流发布 N（无提前发布；**不对 HTTP 刷新与 runner 完成的先后作断言**，F19-03 同前）→ 最终成员 {O,X,N}、最终簇 K={O,N} 定位 30 → 完成前实际全序（生效簇投影＝[]，**完成前的内部投影**——runner 完成判据满足时按 :229—232 对同一最终成员内部求值，不经 HTTP 时序，与 :255—258 的 HTTP 读面（读最新完成轮）无先后耦合；HTTP 刷新在本用例仅承担未定期间「只有 [O,X]」断言与完成后的最终消费）**[O,X,N]**、完成后（最终簇 K）**[X,O,N]** → **reordered=true** → 刷新、不保锚点、回顶各 1 次、唯一通知；e2e 分支保留（F07）：完成核对 GET 失败 → 不登记、不回顶、不通知，重试取得完成事实后仍消费一次；refreshView 刷新失败与版本过期/applyView 未提交 → 完成事实与 notify 已成立（各 1 次），仅画面位置不更新，沿既有 UI 错误链反馈；`tests/e2e/waterfall/cluster.spec.js::'688 完成只消费一次'`：A 完成（reordered）→ refresh＋回顶各 1 次；B 的 group 事件、同一 round 状态被重读均不再触发；B 完成（新 roundId）各自作用一次；`reordered=false` 仍走完成刷新＋重锚一次（无可见位移），通知只出完成提示；`::'688 隐藏页不构成重排'`（F04）：DPY marker 隐藏 B 时 orderKeys 前后均 [A,X]、orderChanged=false；移除 marker 后 B 进入序列且顺序变化，证明真实 markers 参与同一比较域 |
| 688-04 | `tests/integration/crawl/rescan-partial-release.test.js::'688-04 末条失败成功项先入流'`（F-12，真实 rescan/engine/gates 链）：历史重扫取尽、成功项 S 的必要对 completed、末条 F 的比较失败（仅 `undecodable` 变体满足 (d) 的现态确定性终点；一次可重试异常变体断言零发布、候选留 candidate）→ `executeTask` 在最后一个账户最后一条记录落 `scan_exhausted` 事实；S 的组经 `partialReleaseEligible` 的 (d)（扫描已取尽＋成功回执）通过（E 仍 failed_retryable）→ S 先 `markScanComplete`→`applySimilarity` 入流（只发布有成功回执行）；E 保持 failed_retryable、关联保留、F 不发布；整轮相似 `roundSettledOf` 仍 false（F-12 两问分开）→ 不发 complete；F 重试成功后补发布、E done 才允许唯一 complete；失败项继续重试、成功项不因队列未 done 被挡；`scan_exhausted` 缺失时同场景仍阻塞（负例） |
| 689 | `tests/integration/similarity/round.test.js::'689 单一完成事件'`：一轮只发一条 complete，载荷含 `artistId/roundId/reordered`，`reordered` 与 orderChanged(完成前实际全序, 完成后实际全序) 一致且**准确反映实际顺序变化**——普通新增同序完成 → `reordered=false`（完成动作仍刷新重锚、B08 只出完成提示）、真实簇置换（生效簇投影→最终簇投影）→ `true`（GM-320 通知准确，非仅唯一），部分入流不发 complete；`::'689 错过事件重连取完成事实'`：监听方错过 complete 后经 `GET /api/waterfall/similarity/round`（latest／定轮 `roundId`）仍读到 `status='completed'`＋最终簇（017 不可变事实）——最终顺序与完成状态不因错过事件丢失（F-04；A01/右栏恢复渲染 @B08）；`::'689 跨断线取回R1'`（F-05，真库＋真路由＋前端 model）：R1 在断线窗口完成且 R2 随后建为 latest、客户端从未持有 R1 键 → 重连读游标（断线前 `completedSeq`）→ `fetchCompletedRoundsSince` 取回 `completedSeq>游标` 的 R1（`roundId`、`reordered` 真假两变体）→ 按 R1 事实选择合并/仅完成文案并消费一次、游标推进；再取同游标返回空，不重复；首次无游标只取基线、不回放历史；`tests/e2e/waterfall/cluster.spec.js::'689 相邻轮完成仍可消费'`：R1 complete 事件发出后另一 GET 已建 R2 running，前端按 `roundId` 查询取得 R1 completed 并消费一次，不因最新轮是 R2 而丢弃；GET 失败时同一完成未被登记，重试后仍消费。@B08 补证文案渲染 |
| 751 | `tests/unit/dpy/marker.test.js::'751 已看按标记'`：`seenStateOf` 按同平台日期比较（等于边界＝已看）；`tests/integration/waterfall/dpy-filter.test.js::'751 已看按标记筛选'`：marker 存在时旧卡被隐藏、边界后新卡保留；GET/筛选不写 `dpy_marker`（无自动标记已看路径） |
| 752 | `tests/e2e/waterfall/dpy.spec.js::'752 右键显式设置'`：右键→确认框→一次 POST，请求体只有 `{ anchorWorkId, confirmed:true }`（无 `targets`）；滚动不触发；`tests/integration/dpy/mark.test.js::'752 勾选集展开'`：两个勾选画师、其一有两同平台账号 → 每个 `(artist,platform)` 一个 target、各自一条 marker 要求；测试从真实 POST 入口进入，不直接构造多 target；`::'752 提供方缺席时路由仍挂载并返回类型化 503'`：组合根以 `accountBoundaryOf=null` 启动 → 路由仍挂载，返回 503 `dpy_account_provider_unavailable`；不执行任何计算、不写任何 marker（computation/target/账号结果/marker 落账计数均 0，F03）；注入后才返回计算成功，返回形状逐字段按 §2.3 `POST /api/waterfall/dpy/mark` 唯一定义校验（不得混入提供方内层返回字段）；`accountBoundaryOf` 的返回值仅是提供方内部返回（§2.2 步骤 5 唯一定义），不出现在 POST 响应断言 |
| 753 | `tests/integration/dpy/mark.test.js::'753 多 target 独立'`：一 target 的账号计算失败不影响另一 target 生效；失败 target 不写 marker，重新右键提交（新 computation）后补算成功；`::'753 重试只算失败目标'`（F-08）：初算 `POST /api/waterfall/dpy/mark` 的响应必须含 `computationId`（值来自 `startComputation`）→ C1 两 target A 成功／B 失败 → 用**该响应字段**而非先验值，body `{ retryOf:<响应 computationId>, confirmed:true }` → 新 computation 只含 B（失败集合产生点＝`getComputation(retryOf)` 读 018 `dpy_target` 终态行；消费点＝mark 展开步骤 3 收窄）——`accountBoundaryOf` 不再收到 A、A 的 marker 不变；B 补算成功后 marker 生效；失败集合为空 → 400 `no_failed_targets`；`::'753 无编号用户可见错误'`：响应缺 `computationId`（契约违约）→ 前端 `markDpy` 抛 `dpy_computation_id_missing`，DpyConfirmDialog 显示错误且不发重试 POST，不回退全量重算；`tests/e2e/waterfall/dpy.spec.js::'753 结果区重试入口'`：有失败 target 时结果区出现「重试失败项」，点击只带响应 computationId 重提 |
| 754 | `tests/e2e/waterfall/dpy.spec.js::'754 未确认不落库'`＋`tests/integration/dpy/mark.test.js::'754 未确认400'`：无确认不落 marker，也无撤销凭据 |
| 755 | 定义与归属唯一权威见 §2.2 `listMarkers` 注释（F-11：`getMarker` 导出已删除，本行只引用、不复述边界码/归属）。断言：`tests/integration/waterfall/dpy-filter.test.js::'755 边界只做视图筛选'`：marker 存在→旧卡隐藏、新卡保留，且 `crawl_work` 的 candidate/released 集合与 marker 读写无关（同一 GET 前后 release_state 不变）；`::'755 补扫路径不读边界'`：①B04 真实 rescan；②**单用手动刷新**（真实 `POST /api/waterfall/refresh`，不调用 `/api/crawl/rescan`）：**分段①（本批）**未就位时 `POST /api/waterfall/refresh` 仍返回 200＋既有视图（有 viewId 时正常刷新），`crawl_task` 零新增、`listMarkers` 零调用、`submitCacheRescan` 未调用，绝不返回 503（该原因码不再是 refresh 的返回；`::'755 无封面供货 refresh 仍可观测'`）；**分段②`[待依赖 @B06]`**就位后断言原链路 `submitCacheRescan → queue.submit → requestDrain → executeRescanEntry → submitCandidate`（F-13——手动刷新端接到同一补扫候选链，不得把分段②写成已验证）；两路径 `listMarkers` 在 crawl 侧零调用（注入计数 0），此前抓取失败、后补扫达标的作品不被原边界漏掉；发布后是否可见由 `applyBoundary`＋756 `boundaryBreak` 决定 |
| 756 | 正向＋负向：`tests/integration/waterfall/dpy-filter.test.js::'756 补回突破历史边界不破尺寸'`（真实 HTTP/GET＋真库）：合格补回作品（recoveryOf=true）突破历史边界筛选可见；`::'756 补回突破排除已下载'`／`::'756 补回突破只看未下载'`：同一合格补回作品在两种下载谓词原本为 false 时仍可见；`::'756 补回按上轮失败事实判定'`（R7-10）：上轮 E 于 100 开扫，作品 H 于 110 发布且 E 内**真实取到并失败**（H 的 crawl_work 行在 E 且无成功回执）⇒ 补扫轮 R 发布 H 时 recoveryOf=true、获突破；作品 N 在最近一轮 E2 **无任何行**（未尝试）但更早 E1 真实失败且无成功回执 ⇒ recoveryOf=true、获突破（遍历全部更早轮，E2 未尝试不覆盖 E1，F10）；仅当所有更早轮均无该作品行才 false；H 换成「上轮已成功发布过」⇒ false；无更早轮 E ⇒ false；尺寸准入未过者根本不在已发布集合（不复制、不重判准入）；**发布时间只作展示排序、不参与资格判定**（110 晚于 100 仍判补回）；::'756 E1失败E2未尝试仍补回'：E1 真实失败、E2 未尝试、R 达标 ⇒ recoveryOf=true，E2 未尝试不阻断 |
| 757 | `tests/e2e/waterfall/dpy.spec.js::'757 不即时过滤'`：POST 成功后当前瀑布流 items 与页码不变（标记只在下次 GET/refresh 生效） |
| 758 | `tests/integration/dpy/mark.test.js::'758 重启恢复'`：重启后 running target 按持久决定续跑，不重建新 computation；恢复时经 `arbitrate` 丢弃被更新决定取代的旧 target。`::'758 完成收尾中断'`：在完成收尾内部提交前中断/退出，重启后要么同一事务无 completed＋marker，要么 completed＋marker 同时生效；无「completed 但无 marker」窗口，也无误称 completed |
| 759 | `tests/integration/dpy/mark.test.js::'759 新请求协调'`：C1{A/P,B/P}、C2{A/P}；C1 晚完成时 A/P 被拒（不覆盖 C2 决定、状态 `superseded`）、B/P 仍生效；C2 完成后 A/P 生效；C2 未完成与仅覆盖部分 target 两态各断言；重启后旧 C1 完成同样被拒。**F-09 迟到重试**：C1 A/P 失败→C2 新锚点→C1 的失败重试 C3 继承 C1.decisionSeq＜C2.decisionSeq→`arbitrate` 判 C3 superseded，C2 决定保留、C1 旧锚点不应用；C3 的 computationId 存在但不作新决定；对 C2 的重试 C4 继承 C2.seq 且在无更新决定时 apply。不只测纯比较返回值；C2 未完成时 C1 的 A/P 不得先落 completed 再等拒绝——仲裁、target 终态与 marker 生效同事务决定 |
| 760 | `tests/integration/dpy/mark.test.js::'760 同画师同平台一套'`：同键二次写入覆盖原值，唯一 marker 生效（`UNIQUE(artist_id,platform)`） |
| 761 | `tests/integration/dpy/mark.test.js::'761 全账号成功才完成'`：画师 A/P 两账号其一 `ok=false` → target `status≠completed`、marker 不落库；两账号均 ok → 才写生效 marker；`allAccountsSucceeded` 只对该 target 的绑定账号集合求值；提供方缺席时不装配计算（同 752 `'752 提供方缺席时路由仍挂载并返回类型化 503'`），不得以替身冒充生产 |
| 1041 | `tests/e2e/waterfall/cluster.spec.js::'1041 合并唯一通知'`＋随 688/689 同一信号链：只发一次合并信号（roundId 唯一），完成动作按 §2.1 `completeRound` 一律刷新重锚、通知文本按 reordered，不产生第二次独立重排提醒；离页时 session 仍消费完成并 notify 恰 1 次（不依赖页面挂载），回页不重放。@B08 补证右侧栏渲染 |
| 1068 | `tests/e2e/waterfall/cluster.spec.js::'1068 普通更新保位'`：普通新作合法发布后沿既有刷新链可见，且当前浏览锚点保留；`similarity-group` 不触发全流重排或滚动移动（消费动作见 §2.6）；整轮 `similarity-complete`（含 reordered=false）一律走不保位例外；`::'1068 无关画师完成不重锚'`（F-06）：A-only 页订阅期间收到 B 的 `similarity-complete`（B 事件轮已 completed）→ 范围判据（§2.6，session 的 `selectedArtists()` 进入时）直接忽略——无 GET、无 refresh、无回顶、游标不推进，A 页顺序与锚点不变；**F-11 延迟查询变体**：A+B 同时选中时收到 B 完成事件并开始 GET，等待期间用户取消 B（当前 selected＝A-only），B 查询随后返回 completed → 动作前 `isInScope(B, 当前 selected)` 为假 → 不 refresh、不回顶、不通知、不登记，A-only 页顺序与锚点不变（同一判据第二次调用，不是第二套规则）；不建第二条重排链或第二个 SSE 完成事件。@B08 补证右侧栏渲染 |
## §7 [选择] 清单

| 选择 | 取法 | 理由 | 备选 |
|---|---|---|---|
| [选择] SSE 事件类 | 沿既有单条 SSE 新增 `waterfall-changed`，不按相似/DPY 拆事件类 | 既有架构已锁定单条流；事实信号只需变更触发器 | 每个 M 独立事件类——会造成第二条 SSE 消费链 |
| [选择] 簇身份粒度 | 页级 `{workId,pageKey}`（不是作品级） | 一页一卡（seq 646）；相似度按图片页判定，同作品 p0/p1 可属不同簇——作品级身份无法表达，且会把 p1 拖进 p0 的簇 | 作品级 workId——p0/p1 被迫同簇，违反一页一卡与逐页下载/配对语义 |
| [选择] 簇排序合成 | 既有 `compareWorks` 全序＋`orderWithClusters` 块放置（块内仍用同一全序） | 不重写已收口排序键；簇按定位时间成块，满足「簇优先于同 PID 连页」且无合格新图的簇不被旧图拖动 | 把簇键并入 `compareWorks`——扩大已 PASS 比较器并复制排序规则；`clusterPriority` 逐对比较——不能保证同簇成员相邻 |
| [选择] DPY 请求形态 | 初算前端只提交锚点 `{ anchorWorkId, confirmed }`，服务端按勾选集展开逐画师/平台（§2.2）；重试形态＝`{ retryOf:<computationId>, confirmed:true }`——服务端按 018 失败 target 行收窄展开（F-08），成功 target 不带入重算 | GM-040 要求「所勾选画师分别计算」，展开必须在服务端才覆盖勾选集；数组入参会让 UI 成为边界计算的事务边界，测试也可从专用多 target 入口绕过；重试若按全部勾选重展开会重算已成功目标（S-03） | 前端提交 `targets[]` 数组——勾选集变化时 UI 要复制展开规则，失败重试边界散在 UI；重试复用全部勾选——成功目标被无谓重算 |
| [选择] DPY 进度载体 | 规范表 `dpy_target`（含账号名单/状态/decision_seq）＋账号结果行 | 决定先后必须与批次编号分离：`latestDecisionOf` 按 `(artist,platform)` 取最大 `decision_seq`，迟到重试继承旧决定序；JSON 快照无法按键索引，防旧覆盖就没有权威来源 | 只存 `dpy_computation.snapshot_json`——写 marker 时无法按键判最新；按 `computation_id` 最大判最新——迟到重试可覆盖新决定（F-09） |
| [选择] 已看判定 | 同一平台来源的 `postedAt` 比较：`seenStateOf({ postedAt, boundaryPostedAt })` | 边界与卡片取自同一平台来源日期，避免跨平台混比；原件未另定时间口径，上传日期是既有唯一时间事实 | 用 workId 隐式推导——比较面不可测 |
| [选择] 边界筛选生效面 | 存在该 `(artist,platform)` marker 即过滤该平台展示来源的卡片；无 marker 不过滤；严格/宽松→下载谓词映射已按 G-CAND-119 括注生效（§2.1 [选择]），边界生效不挂该枚举、枚举值来源缺口仍以 §5.2 登记为准 | GM-013 要求已看状态按标记处理、GM-244 把 DPY 边界列为保留筛选、GM-121 的「不即时」预设重建时会过滤；挂到未定枚举会让 756 无生产入口（死码） | 由严格/宽松枚举控制——枚举未定，756 无生产入口；始终不过滤——756 正向段无对象 |
| [选择] 边界定位口径 | 锚点时间 → 该画师该平台 `postedAt<=锚点时间` 的最新一页（`boundaryOf`） | GM-040/GM-033「分别计算对应边界」；用既有上传日期定位，不猜旧代码或记录顺序 | 按入库/记录顺序取最后一条——与上传日期语义脱钩 |
| [选择] 逐账号成功条件 | 由注入的 `accountBoundaryOf` 返回 `{ok}`（无缺省，未就位不装配） | GM-185 只锁「所有绑定账号都满足成功条件」，具体条件在规则原件/已授权来源中未具名；本批不自造布尔，提供方缺口登记（§5.2） | 以 `account.first_full_done` 等既有列直接当成功条件——未经规则授权，属自造 |
| [选择] 相关整轮身份取法 | 建轮时刻冻结该画师最新登记任务行（crawl_task 按任务行主键 id 最大＝登记序）所属抓取轮身份（`relatedRoundOf`＝`latestTaskRoundForArtist` 只读查询，M5 追加导出）——任务行 queued/running/failed_retryable（可零作品）表达「已开始、尚未发布、仍待做」，done/closed 后仍按同一身份消费已完成范围；身份随任务行持久，不随轮 settle/关闭消失、不回退其它残留轮；GET 幂等键＝画师＋该身份，旧相似轮不迁移；完成输入＝该轮该画师无未定任务、无待发布残留且无未终态重扫（hasUnsettledRescanForArtistRound=false，第三条件）（`roundSettledOf` 只读注入，任务先行零作品的三态同样未定） | 任务行 id 单调即登记序，最新登记任务所属轮＝当前登记活动范围：既覆盖独立晚轮（其任务最新），也覆盖启动复用早轮后新登记的任务（新任务 id 最大、round_id 可小于历史轮号）；B04 保证画师新活动必经任务登记，作品行随任务承载同一身份；复用 B04 既有事实、不复制状态机 | 两表登记行取 MAX(round_id)——轮创建序≠任务登记序，启动复用早轮后恒选中已结束晚轮、假完成（r9 反例）；只取已发布行——零发布首轮被误判 null 假完成、C2 发布前 GET 回退 C1（r7 反例）；只取 crawl_work 登记行——任务先行零作品被误判无所属范围（r8 反例）；只取「最新未 settle 轮」——C2 先关闭后再 GET 回退 C1（r6 反例）；以「画师全部历史残留清零」为完成条件——旧残留无限阻断独立新轮；以「每画师已有 running 则不新建」判幂等——C2 永远挂到 S1→C1 身份上 |
| [选择] 重扫范围关联取法 | ``rescan_queue.origin_round_id``（019，提交轮；唯一写方``enqueueRescan``）＋``rescan_execution_round(rescan_id, round_id)``（019，每次实际执行轮＝`ensureTask` 返回的 `task.round_id`，可复用既有 H1；唯一写方``ensureTask({...,rescanId})``，与任务同事务 INSERT OR IGNORE 追加、不改不删） | origin 保留 queued 零登记对 C 的阻塞；execution 覆盖 H/H2 及失败重试；同一前提``hasUnsettledRescanForArtistRound(artistId, roundId)``按两关联任一命中且 status∈queued/running/failed_retryable 阻塞，done 才解除（整轮终态）；【可发布行】另用 ``hasUnfinishedRescanScanForArtistRound``：failed_retryable 且有 scan_exhausted 不阻塞扫描取尽；两事实均持久、重启同态 | 只存 origin——H 漏判（r6-F01）；把 origin 改成 H——C 失去阻塞；只存 execution——queued 零登记漏判；按 created_at 或登记交集——无权威关联；定时补洞/映射缓存——第二权威 |
| [选择] 完成序取法 | ``similarity_round`` 增列 ``completedSeq``（017 迁移内，唯一写点＝``completeRound`` 一次写入 MAX+1）；``getLatestCompletedRound`` 按 ``completedSeq`` 最大选轮，``completedAt`` 只随行返回供展示 | 完成先后须与墙钟无关且持久可恢复——两次完成可落同一 ``Date.now()`` 毫秒（main.js:63），同刻并列无权威次序；写序单调唯一，交错例（先建 S1 后完成、持完整簇）被正确选中 | 按 completedAt 最大＋roundId 并列——同刻仍歧义（r5-F03 反例）；按建轮 id——以建轮先后替代完成先后，先建后完成者被遮蔽；sleep 拉开时钟——掩盖真实同刻；前端拼多轮簇——第二份簇权威 |
| [选择] 最终成员范围协议 | 完成范围＝建轮冻结成员∪全画师已发布集合（`cardsOf` 既有读面扩员，`ensureRoundPages` 幂等入表）；扩展时点固定在自身冻结相关轮 settle 后首次求值；资格按建轮序口径判定（并发轮不算「此前」） | GM-319 整画师全流簇重排要求最终成员完整：扩员覆盖全画师已发布集合，交错独立轮发布的页进入终局成员，其 completed 页对经跨轮复用汇入物化；独立完成闸不变（只看自身冻结轮），不等待无关旧失败；发布集合单调增长使最新完成轮成员集⊇此前完成轮，view 单轮读即完整 | 持续随发布扩员——成员范围随时间漂移，恢复与完成难取同一口径；只认冻结集合——等待期发布页缺席（反例 B）；只从冻结轮扩员——并存轮各自后发页互相缺席，单轮簇不完整（r3-F01 反例）；复制各轮旧簇再补丁合簇——两份簇权威 |
| [选择] 完成事实消费 | SSE 只作触发器；完成状态以 `GET /similarity/round` 的 `roundId+status` 为准；前端按 session.flush 串行链＋持久游标 `completedSeq` 一次性消费（§2.6 唯一闸门；游标已 ≥ 该轮 `completedSeq` 即不再执行）；不持组件内去重表；跨断线以 `completedSeq` 游标经 `GET /similarity/rounds` 补取（F-05） | 完成身份唯一权威留在 017 轮次表；事件可丢但不能把事件当第二份状态；游标覆盖合法交错与重读；游标只补事实、不回放历史 | 直接消费 SSE 载荷当状态并 bump revision——交错/重读会重复重排；在 store 存「最后完成」——同 tick 两个事件互相覆盖；无游标只读 latest——R1 在 R2 之后不可恢复 |
| [选择] 全流重排触发 | 服务端只发 `reordered` 事实；前端核对后**完成一律**调用既有刷新链并重锚/回顶，`reordered` 只选通知文本（§2.1 唯一状态语义） | 服务端不直接操作浏览器滚动/视图；G14/RUN-02 要求完成不保锚点，refresh 与否不是 reordered 分支 | runner 直接改 view 快照——跨域反向改读模型 |
| [选择] 前端 API 拆分 | 新建 `waterfall-api.js` 承载相似/DPY fetch；`WaterfallPage.vue` 施工前先按功能预拆 `dpy-confirm.js`（确认框装配，F-15）——预拆先于新增接线、同批第一步完成 | `WaterfallPage.vue` 当前 19452 B、余量 548 B，直接扩参会超过 20 KB；拆分沿网络边界与确认框装配边界；「超限后再拆」违反施工前预拆判据 | 压缩现有文件——禁止；实测超限后再拆——后置修缮基线 |
| [选择] 跨 drain 再入与失败项公平晋升 | `requestDrain` 在一次 pass 返回且仍有 failed_retryable 重扫项时，用既有 `setImmediate` 让出后自动再入 1 次（每外部 kick 链至多 1 次并 await 完成）；重扫阶段按进入时 failed 快照（`snapshot`）∩ 当前仍 failed_retryable 每 id 至多晋升 1 次（`promoteFailedRescan({snapshot, skipIds})`，两参必传、无缺省分支）；**链结束后仍有 failed_retryable 时由 drain 内唯一登记的失败退避定时器自动开新链**（F-05：5s×2ⁿ 递增、60s 封顶、链内成功清零、无 failed 即取消——触发源/退避/终止/入流点见 §2.4 ③） | 现有触发源（startup.register 每进程一次、POST 提交／task-routes 查询／UI 可见性均为用户事件、retryPass 受同 drain 预算）都不能承担 D1 返回后的自动 D2；自动续跑挂在既有生命周期状态上、有限可停；GM-325/RUN-01/GM-303/304 要求失败项不依赖用户事件继续重试，故跨链再入由唯一登记的退避定时器承担（有限退避、成功即停，非忙等），一次性晋升机会让多个失败项不被 E0 饿死；除该定时器外不新增其它定时器/轮询/第二队列 | 只靠下一次用户事件——违反 GM-303/304 后台继续；无界即时重试——忙等；未登记的额外定时器/周期轮询——第二调度器；每 drain 全局只晋升最早一条——E0 持续失败吞 E1 |
| [选择] 启动恢复边界取法 | 恢复链（register 的 recover 写点→`recoverPartialRelease`→resume）作 `requestDrain` 门内恢复前导：listen 前创建一次性启动链承诺，任何 kick 先 await 前导再 pass（F14-03） | 恢复变更由此先于本进程任何 pass（无 live 持有者可夺权），无需 run_id 新列或内存持有者登记（禁第二真相）；P2 POST 在前导完成前只持久排队，相对顺序由门保证 | 恢复读面加 run_id／进程启动时刻判据——需新增列或内存 registry，违反单一表示；恢复整体限定 listen 之前——会被 observeExits 网络链阻塞监听，改变 B04 启动次序 |
| [选择] 比较算法实现 | `comparePair(metrics)` ＝规格复用（度量层判定；`metricsOfPair(coverA,coverB)` 是唯一解码/重采样点并产出 `metrics`）：`SIM/CMP` 按 `artifacts/B05/m5/legacy-similarity-spec.md` 实现 direct／aligned 级联 AND 门与固定阈值常量（规范／常量／判定顺序唯一权威＝`artifacts/B05/m5/legacy-similarity-spec.md`＋`artifacts/B05/m5/legacy-similarity-constants.json`；实现形态唯一落点＝§2.1 `comparePair` 段（`comparator.js`）；§7 只登记选择理由、不持规范；本行只登记选择理由与 provenance）：pHash 为四道门之一而非唯一判据；`sharp` 解码，pHash 用 8×8 DCT 计算；全部阈值为模块内固定字面常量（[选择]，不读 DB、无用户阈值入口——GM-085 明文）；provenance＝用户 2026-11-19 指令授权主控读取旧工程（只读），只取定义与常量，不复制代码、不迁入文件；失败模式唯一且确定＝封面缺失（事实提供方 `coverState='unavailable'`，executor 比较前分类）／解码失败（`metricsOfPair` 抛类型化确定性错误）——发布例外事实②的现态绑定判据唯一出处（:566：形态 1 只认判定时点现态 `unavailable`、形态 2＝两端页级现态 `ready`（`coverStatesOfPair`，:108/:566 条件②）＋当前必要集合内 `undecodable` 在案行；`pending` 一票否决）；该分类的在案表示＝同一 `similarity_pair` 行的 `state='failed'`＋`reason`（**持久列登记（O19-02）**：`reason` 为 017 迁移新增列 [选择]——TEXT、NULLable，`state='completed'` 行恒 NULL、仅 `state='failed'` 行有值 `cover_unavailable`／`undecodable`（:538 同步登记）；复用既有字段的替代与拒绝理由＝复用 `pair_result` 列存分类（判值 match/no_match 与失败分类混装，破坏单一表示，违反最高要求 5）／落回执事件 `detail`（:412 已声明抛错路径不落回执，事件非资格读面且 detail 禁复制）／独立失败表（本行上文已否——行是页对唯一事实）；唯一写者＝SIM/REPO，由 SIM/EXEC 在终点经 `recordPairFailure` 落账；读面＝`listPairFailures({ workIds, necessaryPairs })`（仅形态 2 消费，判据单点＝:566）；形态 2 的「当前必要页对集合」由判定时点现算提供＝`SIM/PAIR:necessaryPairs({ requiredPages: 该组未完成件全部参与页, peerPages: admittedPagesOf(artistId) })`（唯一规则实现经组合根注入，判定时点现值、不落快照缓存），消费点＝`partialReleaseEligible` (c)② 形态 2（:566）；不另立失败表、不在回执 `detail` 复制；`reason` 只记该次配对尝试的终态分类，行不携带尝试代次、不因新尝试失效——证据资格由现态绑定判据（:566）决定，封面状态真值仍只在 @B06，不构成第二份封面状态） | GM-085 要求沿用现有算法，用户 2026-11-19 给出旧实现位置并授权取规格；规则层（阶段/常量/顺序/作用域）等价可机核，数值层解码差异（sharp 与旧 PIL 的 LANCZOS）不承诺逐位相同、不得据此反推「未沿用」；本地实现无网络依赖、可复现、失败模式唯一且确定；形态 2 必要对由判定时点现算提供——判定口径与执行口径同源（失败执行自身按同一规则与对侧口径取必要对）才回答「本次必要检索是否确定性失败」，判定时点现值随 admitted 集合演进、不预存 | 远程语义向量比对——误合簇且引入网络不确定性；必要对提供方用 planPairs 产出——SIM/RUN 相似轮成员全集口径与入口 1 判定时点 admitted 集合不同源、GET 未建轮时无产出可消费；gates 内重建配对循环——第二份规则实现，违反必要对唯一权威 |

## §8 五项要求逐条表态与自检指纹

| 项 | 表态 | 赖据 |
|---|---|---|
| 1. 功能完整 | 满足（按 §1 分段归属＋§5.1 分段） | 30 行逐 seq 归属；交付段均有 §6 可运行证据路径，执行段缺口逐条有去向（§5.1／§5.2）；跨平台必要配对、少数持续失败部分先行发布与无关旧轮重扫不阻塞独立轮（683，admission＋engine＋gates 具名替身接缝链（生产构造待 @B06），重扫阻塞按 origin_round_id（提交轮）＋ rescan_execution_round（实际执行轮）双关联判定）、任务先行零作品三态等待、零发布首轮身份、启动复用早轮不误绑晚轮与交错完成轮终局全画师簇（684/676，真实 startup/scheduler/engine→GET→runner→view 链）、簇物化协议（676/678：全复用、admission 已完成事实、并簇演进均成完整本轮簇）、相关整轮完成判据及终局扩员（684/687/688）与实际重排判定（688/689：完成前后同一最终成员实际全序比较——完成前取当前已生效簇投影、完成物化后取本轮最终簇投影，普通新增同序 `reordered=false` 完成动作仍刷新重锚但无可见位移、真置换 [O,X,N]→[X,O,N] true 产生置换并回顶一次，三页真实链断言）与完成序选轮（676：completedSeq 同刻分支，完整簇被消费）、跨 drain 自动再入与生命周期窗口（§2.4.1／F13，含恢复准入判定与扫描中断负向断点、恢复不夺权、未接线只排队——§2.4.1-b／F14-01／F14-03／F14-04）与普通收尾 SIM 重判接线（§2.4 ⑤／F14-05，两条独立触发者用例）均有真实链断言；待依赖＝683/684/685/686/687（@B06）、689/1041/1068（@B08）；F-15 撤出的 B04 engine 生产构造与 `pairs` 接线单列 §5.1；124/125 以机检事实判不涉及 |
| 2. 模块化 | 满足 | 相似/DPY 独立域，域间只经导出接口与组合根注入（`requestDrain` 串行门登记于 §3，为进程会话态；生产 kick 只经它；`view` 只读 `similarity`／`markers` 接口；`COMP` 只经 `pagesOf`／`accountBoundaryOf` 注入；`runner` 只经 `relatedRoundOf`／`roundSettledOf`／`cardsOf` 只读注入消费 B04/WF 事实；engine 只追加 `gates.advancePartialRelease` 三处编排调用点与 `onCrawlSettled` 通知注入（§2.4 ⑤），组合根启动链追加 `recoverPartialRelease` 入口 4（逐组调同一 `partialReleaseEligible`——不传 `failureSite`，双口径已并入，F16-01；门内恢复前导，F14-03），发布判定仍唯一归 `applySimilarity`）；组合根按 F-13 单向构造（瀑布流基础→相似域→视图→crawl 引擎，`orderProjection`／`pairs`／`onCrawlSettled` 向下传递；相似域不引用 view）；实时封面读取归 `cover-state.js`、`pairing.js` 回归纯计划（F-16）；`WaterfallPage.vue` 施工前预拆 `dpy-confirm.js`（F-15）；drain 失败退避定时器为 §3 在案状态（F-05）；cover/pair 两个订阅句柄为 §3 在案状态（F-04/F-06）；无 `extends`；§3 登记全部新状态（含前端监听器集合与 completedSeq 游标）；engine/main 按 §4 F-01 预拆（各子文件预估 <20000 B），不新增超限文件，`view.test.js`／`waterfall.spec.js` 不触碰 |
| 3. 禁止补丁套补丁 | 满足 | 排序仍只 `compareWorks`（簇随后置块放置）；发布判定仍只 `gates.applySimilarity`；跨 drain 只有一个 `requestDrain`（无第二调度器），失败回队只有一个 `promoteFailedRescan({snapshot, skipIds})`（无缺省分支）；DPY 边界与最新决定各只一处（`dpy_marker`／`dpy_target.computation_id`）；SSE 仍单条流；无覆写、旁路、兼容层 |
| 4. 禁止给不存在的东西加判定 | 满足 | 无手动重跑、拆/合簇、撤销；级联阈值常量＝§2.1 登记的固定字面常量、无用户阈值入口，`CONSTANTS` 与常量 JSON 逐键相等（代码 0 命中 threshold/阈值）；`comparePair`／`accountBoundaryOf` 必注入无缺省，未就位不装配、不返回伪结果、无缺省 `no_match`；`listMarkers`／`getLatestCompletedRound`／`latestDecisionOf`／`arbitrate`／`recoveryOf` 均有声明消费方 |
| 5. 必须留下良好的修改空间 | 满足 | 页级身份、完成身份、最新决定来源、必要页对与无序规范化各只一处定义（配对规则单点在 `SIM/PAIR`）；轮身份幂等键与最终成员扩展协议单点在 `SIM/RUN`＋`SIM/REPO`（页行写入单一实现，扩员复用既有 `cardsOf` 读面、无第二份发布/抓取终态读面）；簇物化单点＝同一 `buildClusters` 纯函数（逐组与完成共用，017 簇行唯一持久权威）；部分发布推进单点＝`gates.advancePartialRelease`（编排既有两步，发布判定仍唯一归 `applySimilarity`）；drain 串行化与自动续跑预算单点在 `requestDrain`，失败项公平晋升单点在 `promoteFailedRescan({snapshot, skipIds})`（快照∩仍 failed 集合单一来源）；簇定位时间与边界时间都不落库（按 `sort-key` 日期派生，`clusterTime` 唯一口径＝`postedAtOfSource` 现读）；一处改动只牵动本域；同一事实不在两处表示 |

自检四问：

1. §1 三十行是否齐：30/30，无缺行；「义务指针」列逐字未改。
2. §5 有无缺提供方的项排在交付项前：无「缺提供方却判已交付」——两个缺口（B06 封面、逐账号历史事实）在 §5.1 逐段登记、§5.2 为唯一载体，执行段不预支交付；比较器不再是无授权算法缺口——SIM/CMP 已按 §2.1／§7 登记为规格复用（级联 AND 门与固定阈值常量），执行段仍受封面事实门控；§5 内部顺序把执行环排在提供方之后。
3. §7 是否漏标选择：19 项均标 `[选择]`；未标者为义务直接推导或既有已 PASS 架构。
4. 同一事实是否单点：簇定位时间与边界时间不落库（按 `sort-key` 日期派生）；完成身份＝017 `roundId`；最新决定＝`dpy_target` 最大 `decision_seq`（`computation_id` 只表批次编号）；相关轮身份＝建轮冻结的 crawl 轮 id（B04 既有事实，无第二份轮权威）；无第二份轮次／标记权威。

指纹口径：末行自报＝正文的字节／行数／SHA-256，唯一口径＝**去末行及其前导 `CRLF`**（正文＝从文件第一个字节起、到末行前导 `CRLF` 之前的全部字节——末行自身与其前导 `CRLF` 均不计入，避免自指；不再并行其它切分口径，O-R23-1）；整文件实测（含末行）与该口径实测并列记于 `artifacts/B05/m5/remediation-r4.md`，防漂移。




M5_PLAN: PASS-READY bytes=311732 lines=945 sha256=f053ff2a0163703641153658ee6bde6fb3f7542c00d60a874d0cda2ceaece83f
