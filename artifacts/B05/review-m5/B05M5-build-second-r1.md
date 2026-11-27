SECOND_REVIEW_FULL: FAIL/11
# B05 M5 施工 · 二审全量 r1

## §1 结论

**FAIL 11。** 30 条均按现行原件检查。全量 Node、四校验器、单文件代码体积、归属快照和三个独立浏览器 spec 均通过。生产相似轮 API 与 SSE 接线、整轮完成与跨轮写入、DPY 恢复及补回筛选存在可复现阻断。模块职责与状态纪律和未交付归属仍有须整改项。124/125 对 M5 代码施工不涉及。

## §2 seq 全量逐条表

| seq | 原件及本批义务 | 实现位置与可运行证据 | 判定 |
|---:|---|---|---|
| 124 | G-CAND-131（G 清单第 124 条）。排除 V5 核心实现、依赖和交接说明，保留非 V5 的已确认功能。 | 原件 `G_CURRENT_EFFECTIVE_CLEAN.json#G-CAND-131` 明示排除；本次未把旧代码、旧依赖作为依据。 | M5 代码施工不涉及，排除决定仍有效。 |
| 125 | G-CAND-132（G 清单第 125 条）。交接只剔除 V5 专属材料；适用交接中非 V5 原件须按字节保留。 | 原件 `G_CURRENT_EFFECTIVE_CLEAN.json#G-CAND-132` 明确对象为交接。包核查实测 PASS，唯一冻结业务脚本仍走来源登记。 | M5 代码施工不涉及；本轮不判历史材料交接验收。 |
| 675 | GM-015。同画师内比较。 | `similarity/runner.js:92-98,119-122` 每画师取页与事实，`similarity/admission.js:24-29` 从作品画师获取候选；`675-artist-scope.test.js` 排除候选外端点并断言同画师落账。 | 按上游按画师供料的公开契约成立。 |
| 676 | GM-031。簇的连续性优先于同 PID 多页连续。 | `similarity/cluster.js:68-109` 整块输出；`cluster.test.js:43` 验簇整体移动，`676-cluster-pages.test.js:5` 验页级身份；前者两个簇成员恰属同 PID，缺跨 PID 簇打断同 PID 连续的反例。 | 有实现。该优先级的独立反例尚缺，见 O-01。 |
| 677 | GM-032。默认展开，无需点击。 | `WaterfallMasonry.vue` 直接投影卡片；`cluster.spec.js:19` 实测簇成员连续可见且无折叠入口。`677-cluster-time.test.js` 的断言实际属于 678/679。 | 本条的运行证据成立，回填锚点用浏览器用例。 |
| 678 | GM-033。以合格新图日期定位，旧图日期不得拖动簇。 | `similarity/cluster.js:60-65,72-91`；`678-cluster-old-only.test.js` 验合格新图无日期、旧图不得代位；`677-cluster-time.test.js` 验晚于新图的旧图被排除。 | 局部规则有证据，真实全序落点仍受 R2-B03/R2-B04。 |
| 679 | GM-034。同簇有多张合格新图时取最新日期。 | `similarity/cluster.js:60-65` 的 `Math.max` 由 `677-cluster-time.test.js` 的两张合格新图及更晚旧图钉住；`679-cluster-visibility.test.js` 仅验单张合格新图落位。 | 最大值正确，同一插入间隙内多个簇的相对顺序违反定位语义，见 R2-B04。 |
| 680 | GM-070。遵循自动结果，无手工拆簇、合簇。 | `similarity/repository.js:230-246` 整轮写入，`676-cluster-persist.test.js` 验多簇共存；`WaterfallMasonry.vue` 与 `CardContextMenu.vue` 无手工拆合入口；`cluster.spec.js` 验实际卡片。 | 无手工功能成立；自动结果把无匹配的单页也作簇处理，见 R2-B04。 |
| 681 | GM-085。沿用综合质量、覆盖等算法，无用户阈值设置。 | `wiring/similarity.js:8,31-36` 注入 `similarity/comparator.js`；`681-comparator-vectors.test.js` 逐条断言 18 个样例，`681-comparator-production.test.js` 用真实解码落账，设置和瀑布流无阈值入口。 | 本批比较器及接缝通过，实际封面字节供应 @B06。 |
| 682 | GM-136。默认展开，无组别徽标等额外 UI。 | `WaterfallMasonry.vue:8-16` 卡片直接渲染，`cluster.spec.js:19` 断言成员可见、相邻、无折叠/徽标；`682-cluster-e2e.test.js` 只验证数据无 badge/group。 | 浏览器断言通过；夹具直接注入 repository，真实装配丢失簇投影，见 R2-B03。 |
| 683 | GM-300。进页即启动已准入封面和相似检索，无须滚动；维持可见 DOM 与发布门槛。 | `waterfall/routes.js:30` 调 `startForSelection`；`similarity/runner.js:117-129` 调 `warmAdmitted`；`683-runner-null.test.js` 验无供货不建 runner；`683-admission-outcome.test.js` 验例外为 false。`admission.spec.js:17` 验未供货时初始出卡。 | 本批门接缝有证据，封面/门控 @B06；仅有进页预热，无可运行证据表明预热后会推进当轮，见 R2-B05。 |
| 684 | GM-301。发现分组更新结果，全部完成才提示当前勾选范围已完成；按 GM-319，期间不移动已显示卡片。 | `similarity/runner.js:91-113` 重算持久簇，`:67-68` 条件完成后发信号；`684-round-complete-once.test.js` 真解码与生产监听下验证单轮去重；`684-artist-settle.test.js` 验同轮不同画师隔离。 | 进度供货 @B06，展示 @B08；现有终态与事件接缝有缺陷，见 R2-B02/R2-B03/R2-B05。 |
| 685 | GM-302。复用完成的旧旧配对；新×旧逐张，新×新两两。 | `similarity/pairing.js:54-66,81-95`；`685-pair-reuse.test.js:22` 核一对复用、另一对仍待做；`pairing.test.js` 验新新必要对。 | 配对规则成立；执行供货 @B06，runner 扩进成员绕过必要配对，见 R2-B05。 |
| 686 | GM-303。抓取后后台续跑封面与检索，前台任务最高优先。 | `wiring/similarity.js:43-59` 为按画师收敛及页对完成回调；`686-round-admission.test.js` 只验 running。`684-round-complete-once.test.js` 显式驱动 runner。 | 前台优先与封面执行 @B06；本批无首个推进和重启以外的可信活动驱动证据，见 R2-B05。 |
| 687 | GM-304。无需重开瀑布流即自动续跑，并复用已完成配对。 | `similarity/runner.js:131-137` 有实例方法；`684-round-complete-once.test.js:114` 手动调用 resume 后断言补跑；`687-round-resume.test.js` 仅验方法存在且仍 running。 | @B06 供货有归属；主组合根无相似 resume 调用，且只遍历选中画师，自动续跑义务仍缺，见 R2-B05。 |
| 688 | GM-319。轮中保存结果且不即时移动卡片；终态统一重排，不保观看/滚动锚点；真换序才报，入流仍按门槛。 | `runner.js:54-68` 仅比前后可见页键；`688-order-change.test.js:59-105` 验两态和派生键；`688-order-projection.test.js` 验真实条目及簇连续。`WaterfallPage.vue:145,314-344` 将完成处理接到普通保位刷新。 | 两态辅助判定通过；终态写入、生产读取与刷新语义失败，见 R2-B02/B03/B04/B06。 |
| 689 | GM-320。整轮真结束时只发一条准确通知，依实际换序显示不同内容；部分发布不报完成。 | `runner.js:65-68` 状态迁移成功才发信号；`689-round-reorder.test.js` 核消费一次并带序号。`main.js:69,231` 的生产发布签名与前端 `main.js:74-77` 的事件消费不相容。 | 文案/右栏 @B08；本批事件接缝和整轮真完成均有阻断，见 R2-B03/B05。 |
| 751 | GM-013。新绑定平台历史按人工 DPY 边界判已看；绑定本身不写 marker。 | `dpy/marker.js:7-16` 比较日期，`751-marker-boundary.test.js` 断言同日已看、缺日期及无合格页；`dpy/repository.js` 的 marker 写点仅 `settleTarget`，身份绑定无写入。 | 人工边界计算有证据；生产视图遗漏 marker 读面，见 R2-B07。 |
| 752 | GM-040。右键显式设置；所勾选画师各自计算边界；滚动不改。 | `CardContextMenu.vue:18` → `WaterfallPage.vue:356-361` → `DpyAction.vue:29-36`；`752-dpy-model.test.js` 验合法作品锚点，`dpy.spec.js:17` 验右键可达、取消零请求；真实 HTTP 只验证空提供方 503。 | 操作入口与 503 通过；生产成功段待真实账号供货，归属需核实，见 R2-B10。 |
| 753 | GM-045。按多个画师独立处理，成功保留、失败可重试、无全体回滚。 | `dpy/computation.js:7-21,30-50,53-83`；`753-mark-targets.test.js` 与 `mark.test.js:29` 都是单画师多平台；`759-retry-newer-wins.test.js` 仅验证旧重试被拒确权。 | 逐平台证据成立，多画师胜负并存及重试保留成功者缺真实断言，见 R2-B10。 |
| 754 | GM-046。先确认，无额外撤销。 | `dpy/routes.js:15`、`computation.js:26`，`754-confirm-gate.test.js` 和 `dpy.spec.js:24-31` 验拒绝及取消零写/零请求；DPY 路由仅 mark，无撤销动作。 | 行为通过；生产路径对已保证的 confirmed 重复判断，见 R2-B09。 |
| 755 | GM-092。失败后重新抓到的作品，重启或手动刷新后按补扫规则入候选，不能简单被旧 DPY 边界吞掉。 | `waterfall/repository.js:190-223` 判断补回，`filter.js:55-64` 使用；`755-marker-filter.test.js`、`dpy-filter.test.js` 验边界投影，`755-rescan-origin.test.js` 只验提交/执行轮阻断条件。 | 补扫执行归 @B06；生产 marker 读面失联，补回判据缺真实作品级反例，见 R2-B07 和 O-03。 |
| 756 | GM-093。合格补回可突破下载/历史筛选，尺寸等硬性门不放宽。 | `waterfall/filter.js:34-64`，`boundary-filter.test.js:22-63` 验两类突破，`756-recovery-break.test.js` 只验未给模式时直通。`waterfall/order.js:26` 在所有生产视图投影固定 `strict:null`。 | 两类突破有辅助断言，下载谓词在入口不可达；发布集上游验硬准入，见 R2-B07。 |
| 757 | GM-121。人工更新后不立即强制过滤当前瀑布流的已有图片。 | `dpy/computation.js:53-84` 只结算并返回结果，`DpyAction.vue:29-37` 只改对话框状态且无刷新事件。`757-no-refresh.test.js` 断言一个未接入的 `buildView` 计数恒零，不能单独证明页面。 | 负向义务可由真实读写链核实；用例证据偏弱，见 O-04。 |
| 758 | GM-122。重启恢复未完成计算。 | `main.js:330` 调用 `dpy/computation.js:87-96`。`758-resume-arbitration.test.js:30` 刻意断言最新任务保持 running；本审以可用账号提供方实测仍然 running、0 调用、0 marker。 | 启动调用和过时仲裁已落，真正恢复缺失，R2-B01。 |
| 759 | GM-123。可发新决定，旧计算不能覆盖较新决定。 | `dpy/computation.js:46-51` 传 `retryOf`，`dpy/repository.js:16-20,82-94` 仲裁；`759-retry-newer-wins.test.js` 验 C1 partial → C2 completed → C1 retry 继承旧序且 marker 不倒退。 | 已验证旧重试安全；同步提供方无法覆盖真正异步计算场景，恢复问题见 R2-B01。 |
| 760 | GM-184。同一画师同一平台账号共用一套边界。 | `dpy/computation.js:7-19,40-44,53-68` 按平台分组共用一份 boundary；`753-mark-targets.test.js` 验两个 P 账号落同一 target，Y 独立；`760-account-gate.test.js` 实际只验成功门槛。 | 分组义务有证据。真实入口受供货影响，见 R2-B10。 |
| 761 | GM-185。同画师同平台全部已绑定账号成功才能完成更新。 | `computation.js:53-75` 与 `marker.js:23-25`；`761-platform-complete.test.js` 同平台缺一成功则无 P marker，另平台 Y 成功；`mark.test.js:40` 交叉验证。 | 注入路径成立；真实生产提供方归属缺乏独立依据，见 R2-B10。 |
| 1041 | G14（`GENERAL_LOCKED.json` 第 13 条）。轮中不挪卡，全部完成后不保位地全流重排；唯一右栏通知区分真实换序。 | `runner.js:65-68` 生成事实；`1041-complete-once.test.js` 仅验同轮回调一次；`similarity-session.js:75-91` 和 `WaterfallPage.vue:145,319-344` 消费。 | 右栏与文案 @B08；现有会话/全流应用、事件链受 R2-B03/B06。 |
| 1068 | RUN-02（`DOMAIN_LOCKED.json` 第 3 条）。仅相关整轮终态全流重排且不保位；按真实换序合并通知；普通更新保位；部分发布不报完成。 | `1068-out-of-scope.test.js` 验起点即无关时 0 读取、0 通知；`similarity-session.js:99-107,120-125` 的等待后未复核范围，独立探针验证已切换仍消费。 | 右栏与文案 @B08；本批范围、刷新与真终态均有阻断，见 R2-B03/B05/B06。 |

## §3 一审判定复核表

| 一审项 | 本轮独立核对 | 判定 |
|---|---|---|
| R1-B01 | `pairing.js:81-95` 用两端点规范键；`685-pair-reuse.test.js:22` 复跑覆盖一对完成和另一对仍待做。 | 关闭。 |
| R1-B02 | `runner.js:81-88` 实例锁、`repository.js:252-266` 条件完成更新；定向运行覆盖 4/5/6 卡与恢复路径。两轮并存的陈旧快照仍能写已完成簇，独立反例见 R2-B02。 | 原重复完成指标关闭；终态缺陷仍阻断。 |
| R1-B03 | `repository.js:230-246` 一次事务写整轮；`676-cluster-persist.test.js` 验同轮两簇和替换后无残留。 | 关闭。 |
| R1-B04 | `wiring/similarity.js:8,31-36` 注入真实比较器；`681-comparator-production.test.js` 以不提供算法的封面桩解码并持久化 match。 | 接线关闭。 |
| R1-B05 | `main.js:207,299` 提供真实 computation；`752-route-provider-unavailable.test.js` 通过 HTTP 断言 503、类型和四表 0 行。 | 503 分支关闭，成功路径的归属见 R2-B10。 |
| R1-B06 | `computation.js:46-51` 向 repo 传源决定；`759-retry-newer-wins.test.js` 断言重试继承 C1、保留 C2 marker。 | 关闭。 |
| R1-B07 | `main.js:330` 调用了 resume；最新目标在提供方可用时仍未恢复。测试主动断言最新 running。 | 未完全关闭，见 R2-B01。 |
| R1-B08 | `wiring/similarity.js:43-47` 只计目标画师；`684-artist-settle.test.js` 验同轮其他画师有待发布仍可完成。 | 关闭。 |
| R1-B09 | `runner.js:56-65` 同一页键序列及 `orderChanged` 两态、派生字段变化不算重排均通过；`688-order-projection.test.js` 核输出条目形状。生产两次装配、过滤输入缺失、普通刷新与成轮事件缺独立契约。 | 比较表达修正；全流义务仍阻断，见 R2-B03/B06/B07/B08。 |
| R1-B10 | `cluster.spec.js` 实跑，簇卡片可见且连续、无展开动作；677 的纯单测仍标题错义。 | 可执行证据项关闭。 |
| R1-B11 | 三条 spec 均有真实断言，实跑 3 passed。`dpy.spec.js` 只取消，`admission.spec.js` 只观察首屏，簇夹具以 repository 替代生产组合；结论限于各自断言。 | 原不可运行项关闭。 |
| R1-B12 | 搜索空断言 `assert.ok(true)` 未命中；`round.test.js:50-73` 现各有可观察行为。 | 关闭。 |
| R1-B13 | `admission.js:9-18` 执行抛失败会返回 false；`683-admission-outcome.test.js` 验真、假两态。 | 原恒真分支关闭；空 ref 候选集合仍可落入零对成功，见 R2-B05。 |
| N-01 | `684-round-complete-once.test.js` 五例通过，含真正的生产监听重入、内存持久层条件更新及手动调用恢复场景。 | 同轮只完成一次关闭，与 R1-B02 同项计数；跨轮写入另列 R2-B02。 |

### 六条路径与交付归属

| 契约路径 | 路径是否存在及实质 |
|---|---|
| `src/server/crawl/drain.js` | 不存在。`crawl/engine.js` 的抓取队列执行可复用，但查无 `requestDrain` 或等价的已发布/封面推进连接。按 GM-303 验行为，文件名本身没有义务。见 R2-B05。 |
| `src/server/crawl/task-steps.js` | 不存在。抓取记录步骤与收尾仍由 `engine.js` 内部执行，无必须拆文件的规则。 |
| `src/server/crawl/rescan-execution.js` | 不存在。`engine.js` 现有 `enqueueRescan` 与 `executeRescanEntry` 承载 B04 重扫；封面/部分发布接缝随 @B06。 |
| `src/server/wiring/crawl.js` | 不存在。组合根的抓取构造存在；缺少相似域实接，不凭文件名要求重拆。 |
| `src/server/wiring/http.js` | 不存在。`main.js` 与 `http/routes.js` 装配真实路由；重复组装及遗漏接口见 R2-B03/B07/B08。 |
| `src/web/waterfall/dpy-confirm.js` | 不存在。`DpyAction.vue` 与 `DpyConfirmDialog.vue` 承载实际入口；取消已跑，生产成功与重试证据仍缺。 |

683–687 封面供货、755 补扫用例依赖、689/1041/1068 右栏文案分别登记为 @B06/@B08。752/753/761 的账号提供方在施工报告「未交付项去向」明写「无既有批次」，同一报告整改 r1 与 `main.js` 注释又写 @B06；B06 排期未见该承接。该矛盾仅凭注释不能关闭，见 R2-B10。未逐行改判 grill 终态。

## §4 一审漏判项

以下各项根据原件、公开入口与独立反例判定。本节的探针通过 `node --input-type=module -` 执行，SQLite 使用 `:memory:`。

| 项 | 复现与实际输出 | 判定 |
|---|---|---|
| 最终相似轮 API 有持久层却返回不可用 | `createSimilarityDomain({db, coverProvider:null})` 产生 repository；按 `http/routes.js:59-67` 将域对象交 `createWaterfallDomain`，再从 `createWaterfallRoutes` 用 `URLSearchParams({artistId:'7'})` 调两个 GET。实际 `/round 503 similarity_unavailable`、`/rounds 503 similarity_unavailable`。`createWaterfallDomain` 的返回面没有 `similarity`，其内部 view 收到的又是域包裹对象而非 repository。 | R2-B03。 |
| 生产发布端实现错误 SSE 事件契约 | 用真 `createEventStream` 订阅记录器，连接 `main.js:69,231` 的单参发布与 `runner.js:27` 的双参调用。实际帧为 `event: crawl-changed`，`data: "waterfall-changed"`。前端监听 `waterfall-changed` 并期望对象。 | R2-B03。 |
| 同一插入位置的簇走枚举序；无匹配也重排 | 日期递增四卡 `[1,2,3,4]`，传真实 `buildClusters` 和 `orderWithClusters`。无匹配、成员输入 `[1,3,2,4]` 时结果 `[1,3,2,4]`；有匹配 `2↔4` 和 `1↔3`、时间分别 40 与 30 但位于同一间隙时结果 `[2,4,1,3]`。 | R2-B04。 |
| 扩进当轮的页未经必要配对便报完成 | 真 `createSimilarityRunner` 和 repository。首个配对 `1↔2` 完成时令已发布集合多出页 3，画师抓取轮已 settle。实际 `status=completed; pages=[1,2,3]; evaluations=[[1,2]]; events=[similarity-complete]`。 | R2-B05。 |
| 比较待响应时切换勾选，旧画师仍被消费 | 会话以 `[7]` 收到相似轮 11 的 SSE，在 `fetchRound` 尚未返回时切为 `[8]`，再放行。实际消费 `artistId=7, roundId=11, reordered=true`，写入 `similarity_cursor_7=1`。生产还有更早的断点，`web/main.js:48` 把范围恒设 `[]`，未传勾选订阅，因此真实勾选画师也不消费，`admission.spec.js` 的零请求无法区分该断点与空封面提供方。同时 `subscribeApplied` 的调用方返回 Promise，`every` 直接按真值判断，初次失败队列无人启动重试。 | R2-B06。 |
| 下载过滤及补回在生产投影中不可用 | 真实 `createWaterfallOrder` / `createWaterfallView`，卡 1 已取得且在盘，卡 2 未取得。实际 `strict=[1,2]`、`lenient=[1,2]`。另以真实抓取仓库播种旧轮尝试无成功回执、该作品在 full-rescan 轮 released 且有同平台来源，`recoveryOf(workId)` 仍为 false。复测旧任务状态为 `failed_retryable`，`repository.js:212` 同一 SQL 的实测为 `unbound=[]`、`bound=[{"source":"Y"}]`，确认调用漏绑 `workId`；`:216-220` 也未按作品与成功状态核查 pair 回执。 | R2-B07。 |
| 固定比较阈值与通知记录为未登记的共享可变态 | `Object.isFrozen` 对 `comparator.js:9` 导出的 `CONSTANTS`、`direct`、`decision` 均为 false；比较器直接读取这些属性。`web/main.js:51-52` 创建和增长 `window.__similarityNotified`，全仓无读取方。快照 `state=0`。 | R2-B11。 |

两个一审已触及的场景也独立实测。DPY 给真 `createDpyFoundation` 注入可成功的账号提供方，播种两条同画师平台的 running 计算，执行 `resume()` 得 `最新=running，调用提供方=0，marker=0`。相似多轮以两个相关抓取轮 10/11 播种同画师；用 Promise 卡住轮 10 的封面判断，单独完成轮 11，再增加发布页 3 并放行轮 10。轮 11 的 `pages [1,2]→[1,2,3]`、簇 `c3,c4→c9,c10,c11`，`completedSeq=1`、事件数 `1`。分别见 R2-B01、R2-B02。

## §5 gate 实测

| 检查 | 本次实际结果 |
|---|---|
| `node --test`（Node v24.21.0） | `tests 1118 / pass 1117 / fail 0 / skipped 1`，退出 0，29.6 秒。 |
| 代码超过 20000 B | 扫 `src,tests,tools` 的钩子代码后缀，`CODE_COUNT=0`。`src,tests` 全文件口径为 2，分别为 `pinyin-table.json` 与 `tag-cn.json`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`。未实现 41、已实现 66、待依赖 15、待填 30、不涉及 1。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1074`。输出同时列 `TEST_ONLY createSimilaritySession.flush`。 |
| `node tools/export-contract.mjs --out <临时文件>` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`；实际末行 `missing seq: 124,125`。与交付快照 SHA-256 相等，`89AD70416EFC2D895DBAFBB844B7BFFDABCC4904C55C00D3FF6FD9B979F7B361`。 |
| `node node_modules/@playwright/test/cli.js test --config <临时配置> waterfall/cluster.spec.js waterfall/dpy.spec.js waterfall/admission.spec.js --reporter=list` | Chrome，1 worker，`admission` 1.1 秒、`cluster` 981 毫秒、`dpy` 1.5 秒，`3 passed (12.5s)`、退出 0。三个 spec 自行启动回环夹具。临时配置跳过无关的全局 webServer，沿用现有 `dist/web`，运行输出在临时目录。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 non-G、`zip_compared=true`。 |

附加定向复跑共 12 例通过，覆盖 684 同轮重入及恢复、752 的 503、759 重试和 688 重排比较。新增反例采用本地代码、内存库及受控 Promise，见 §4。

## §6 模块化四子条

### 依赖接口与单一职责

逐模块核 M5 产品交付表、同文件的存量消费面与实际接线。表中路径以 `src/` 为根。测试模块依其 seq 在 §2/§3 对照，数据与索引不作产品公开接口。缺席的六条路径见 §3。

| 模块 | 当前读者、依赖边 | 移走该问题，哪些输出一起失效 |
|---|---|---|
| `server/main.js` | 顶层进程构造 `createDpyFoundation`、`createWaterfallFoundation`、`createSimilarityDomain`，再交 `createRoutes`；启动链调 DPY。 | 移走启动装配，服务构造、生命周期和 HTTP 接线一同失效，组合根职责本身成立。把瀑布流基础的实例传递替换成在 HTTP 中再造同职责实例、以及双参事件给单参发布器，违反公开契约和单一装配，见 R2-B03/B08。 |
| `server/http/routes.js` | 消费 `services`，向 HTTP handler 给路由表。 | 移走 HTTP 路由装配，端点列表与附属依赖注入一起失效。现有 `createWaterfallDomain` 重建业务基础，marker 与相似约定在边上丢失，见 R2-B03/B07/B08。 |
| `server/wiring/similarity.js` | 两个工厂都由 `server/main.js` 消费；向比较器、repo、executor、runner 与 DPY 工厂的公开入口取依赖。 | 移走相似域，`createSimilarityDomain` 失效，`createDpyFoundation` 仍可在无相似域时运行，二者不共灭。见 R2-B08。 |
| `server/similarity/runner.js` | 接收仓库与 order 查询，`startForSelection` 被瀑布流路由调用，`runPending` 被生产装配的页对监听回调使用，`resume` 仅测试调用。 | 移走相似轮生命周期，三入口、页对推进、簇物化、完成比较、事件和在途锁一起失效。内部两处重建并存簇、直接在业务编排读取仓库 SQL 行字段及未接线的恢复入口，见 R2-B02/B05/B09。 |
| `server/similarity/repository.js` | runner 调用轮次和簇接口、executor 调用逐对账；路由和 view 期望对外读。 | 移走相似事实持久化，轮/页/配对/簇账、读面与条件终态一起失效；`listLiveClusters` 又当场由事实生成簇，与 runner 的物化语义要核为一个权威，见 R2-B02/B08。 |
| `server/similarity/pairing.js` | runner/仓库/admission 消费规范化或配对计划；无跨域深路径。 | 移走页对计划，页对规范键、必要对、复用/待做集合一起失效。逻辑共灭。 |
| `server/similarity/cluster.js` | runner/repository 取 `buildClusters`；瀑布流 order 取连续簇投影；runner 取 `orderChanged`。 | 移走相似簇构建，簇成员、定位、块投影失效，比较两份任意可见页序的 `orderChanged` 仍独立可用；页身份也跨域重复拼装。见 R2-B04/B08/B09。 |
| `server/similarity/comparator.js` | wiring 注入实际度量、最终判定；决定函数由本文件及测试调用，`alignedHitOf` 无读者。 | 移走封面比较，解码度量、阈值决策、比较结果一起失效。适用面共灭，公开可变阈值和无读者别名不合规，见 R2-B09/B11。 |
| `server/similarity/executor.js` | runner、admission 调 `ensure`，wiring 订阅完成。 | 移走逐对执行，复用、度量、结果落账与完成回调一起失效。闭包监听集合属单实例。 |
| `server/similarity/admission.js` | runner 消费 `warmAdmitted`；`similarity` 准入入口待封面门控生产接入。 | 移走已准入集合的封面预热与必要对服务，两个输出均失效；实际查不到未发布作品画师时，契约不足以完成发布前必要对，见 R2-B05。 |
| `server/dpy/computation.js` | DPY 路由发起 mark、启动链 resume；身份、页、账号结果经注入。 | 移走人工历史边界计算，确认后的展开、重试、新旧决定与恢复一起失效。恢复不完整及重复已确认前置判断见 R2-B01/B09。 |
| `server/dpy/repository.js` | computation 写目标与 marker，瀑布流基础消费 `listMarkers`。 | 移走 DPY 决定持久化，计算、目标、账号结果、marker 查询和事务一起失效。它仍是 018 的持久化权威。 |
| `server/dpy/marker.js` | computation 使用目标键、边界和全账号判断；repo 用决定序比较；瀑布流 filter 用已看谓词。 | 移走 DPY 历史标记，四类派生判断均失效。输入为值，无对外状态。 |
| `server/dpy/routes.js` | `http/routes.js` 构造 mark 路由，前端 API 消费。 | 移走 DPY HTTP 边界，mark 请求映射和 HTTP 失败输出一起失效。确认重复见 R2-B09。 |
| `server/waterfall/foundation.js` | `main.js` 组装；DPY 回调和 similarity wiring 使用 repository/orderProjection。 | 移走瀑布流基础组装，库读面与排序入口构造失效。HTTP 域又组装一份同职责基础，见 R2-B08。 |
| `server/waterfall/domain.js` | HTTP 路由组合、测试夹具构造；返回 repository/view。 | 移走瀑布流域组装，预览读面与视图实例一起失效。实际同名输入 `similarity` 传的是组合包、输出却没有该接口，见 R2-B03/B08。 |
| `server/waterfall/order.js` | view 和 runner 的可见序列；依赖 filter、sort-key、簇投影。 | 移走可见全序，排序入口和内部筛选、键派生一起失效；两处装配的输入分离，严格模式固定 null，见 R2-B07/B08。 |
| `server/waterfall/view.js` | domain 构造，路由消费 build/seek/reveal。 | 移走浏览视图，冻结和寻页失效，已下载页的本机路径解析仍可由 repository/现有 reveal 消费；比较器、可见筛选及来源派生也有独立全序责任。M5 新增不可达的双套消费路径见 R2-B08/B09。 |
| `server/waterfall/repository.js` | view/order、预览路由、DPY 锚点、相似 wiring 通过对象方法使用；直接读抓取内部表的补回逻辑没有走抓取读接口。 | 移走瀑布流卡片读取，卡片、页与来源投影失效；补回历史回执仍归属抓取事实，不能靠瀑布流内部复制判定；`admittedPagesOf` 也未被接到 admission。见 R2-B05/B07/B09。 |
| `server/waterfall/filter.js` | order 调用屏蔽、下载、边界；旧 fallback 调黑名单。 | 移走瀑布流可见性筛选，具体谓词与恢复突破一起失效。纯函数共灭；接线缺口见 R2-B07。 |
| `server/waterfall/routes.js` | 组合根生成路由表，web/api 消费加载、刷新、寻页、动作及相似读取。 | 移走瀑布流 HTTP 边界，现有路径与载荷映射一起失效。相似读面误接见 R2-B03。 |
| `server/crawl/artist-round-repository.js` | `crawl/repository.js` 组合，wiring 调用按画师/轮结算和在途补扫查询。 | 移走画师维度结算读取，任务、作品、补扫读数一起失效；只通过接口消费。 |
| `server/crawl/repository.js` | engine、gates、HTTP、artist-round 组合和补扫等通过公开方法访问。 | 移走抓取轮持久化，轮/任务/候选与按画师读面一起失效；新查询由专属模块承载。瀑布流另查内部事件表犯依赖界限，见 R2-B07。 |
| `server/crawl/engine.js` | 主组合根构造并调用任务/重扫执行入口；依赖队列、门控、仓库和 pair 提供者。 | 移走抓取执行，普通抓取、补扫及其出入流调度一起失效。不能据此认定相似 runner 已订阅启动/结算，见 R2-B05。 |
| `server/crawl/queue.js` | 抓取路由和引擎消费补扫排队对象。 | 移走补扫队列，提交、取出、恢复及记原始轮均失效；019 的状态通过 repo 读写。 |
| `server/crawl/routes.js` | `http/routes.js` 构造，对上提供抓取任务端点。 | 移走抓取 HTTP 动作，补扫提交等路由输出一起失效。补扫与相似的关联由内部注入承载。 |
| `server/crawl/gates.js` | engine 写入发布状态；瀑布流 repository 读 `releaseSet`。 | 移走抓取发布门控，候选、扫描完成状态、准入释放、可见集合、活动轮归派一起失效。没有新继承或全局状态。 |
| `server/artist-panel/stream.js` | 服务端多域经一个 SSE 广播；浏览器只由 panel-stream 建 EventSource。 | 移走 SSE 广播，帧发送、连接统计和关闭全失效；`WATERFALL_CHANGED` 公开常量尚未被生产发布调用，见 R2-B03。 |
| `server/db/migrations/017_similarity.sql` | `db.js` 迁移，主要由 similarity repo 读写。 | 移走相似账，轮、页、配对、簇及索引全失效。 |
| `server/db/migrations/018_dpy.sql` | `db.js` 迁移，DPY repo 唯一持久写者。 | 移走人工 DPY 账，计算、目标、账号结果与 marker 一起失效。 |
| `server/db/migrations/019_rescan_origin.sql` | `db.js` 迁移，crawl 队列/作业读写。 | 移走重扫提交轮归属，仅相关来源列和索引失效，仍由 019 单点表达。 |
| `web/main.js` | 前端组合根实例化会话、对接 SSE、挂到 Vue 并传通知回调。 | 移走应用启动装配，入口注册与生命周期一起失效。`window.__similarityNotified` 是独立的全局可变态，无真实消费方，见 R2-B11。 |
| `web/waterfall/similarity-session.js` | `web/main.js` 调 start/stop/event，`WaterfallPage` 订阅应用；`flush` 导出只有测试消费。 | 移走相似轮事实的会话消费，去重、游标、补拉、通知与下发应用一起失效；不持有 Vue/DOM。但实际把事实确认和视图刷新成功混作同步回调，范围与重试见 R2-B06。 |
| `web/waterfall/similarity-model.js` | session 用游标和范围，API 用轮次 URL。 | 移走相似事实的客户端表示，接口定位、游标键和范围判断一起失效。无共享可变态。 |
| `web/waterfall/waterfall-api.js` | similarity-session 使用两个 GET，DpyAction 使用 mark。 | 移走相似事实获取，两个 GET 失效，人工 DPY 的 POST 仍独立可用。两个业务客户端共居见 R2-B08。 |
| `web/waterfall/dpy-model.js` | 右键菜单/页面通过锚点函数传稳定作用域。 | 移走人工 DPY 卡片入口，锚点解析及入参约束一起失效。 |
| `web/waterfall/DpyAction.vue` | WaterfallPage 挂载并调用 `openDpy`；依赖确认组件和 mark API。 | 移走 DPY 人工操作，确认状态、结果和重试编排一起失效。确认/重试按钮的步骤需按实际结果区分，见 O-05。 |
| `web/waterfall/DpyConfirmDialog.vue` | DpyAction 传 props 并接 confirm/retry/cancel。 | 移走 DPY 确认与结果显示，文案、结果行和三项交互一起失效。组件 computed 属实例。 |
| `web/waterfall/CardContextMenu.vue` | WaterfallPage 承载；菜单经事件公开选项。 | 移走卡片右键菜单，菜单入口与各动作事件一起失效。DPY 项使用同一菜单边界。 |
| `web/waterfall/WaterfallPage.vue` | 应用页面装配视图；消费 session 的 `subscribeApplied`，通过组件事件连 DPY/预览。 | 移走瀑布流页面，读/加载/刷新与下层组件连线一起失效；把相似完成的专属滚动语义丢在普通刷新中，见 R2-B06。 |
| `web/waterfall/WaterfallMasonry.vue` | 瀑布流页交卡片集合；消费 `clusterId` 供可观测标记。 | 移走瀑布流卡片栅格，卡片渲染、虚拟布局与数据标记一起失效。 |

### 组合与状态纪律

- M5 产品路径未发现新增 `class … extends`，领域采用工厂、依赖注入和事件。`UndoFailure extends Error` 属本轮范围外的已有异常类。
- `runner.inFlight`、`executor.listeners`、`similarity-session` 的游标/已消费集合/等待 Promise/计时器、瀑布流快照的 `Map` 皆由工厂实例拥有。写者为各自实例方法，跨模块只由注入的接口调用。017–019 的持久状态由对应仓库写入，不计作 JS 模块级变量。
- 新快照标记数 0。`comparator.CONSTANTS` 的公开对象是可从外部修改的进程共享决策输入。`window.__similarityNotified` 全局可变且无读者，两处均无 `@state-holder`。组合根的已有端口观测、客户端缓存等命中不据本 M 新增算，独立整改账不在本轮复判。见 R2-B11。
- 体积门禁通过。单文件共灭性与接口核对的失败独立于文件大小。

## §7 阻断清单

```text
R2-B01 | 758 · src/server/dpy/computation.js:87 | 违反第 1 项「每条规则都落地」 | resume 只淘汰旧决定，即使注入可成功的逐账号提供方，最新合法 running 仍无调用、无结算、无 marker。 | 让首次计算与恢复从同一目标执行职责续跑，按已落账号事实补齐结果并结算；以重启前持久 running 目标、重启后最新目标真实完成为断言。
R2-B02 | 684/688/689 · src/server/similarity/runner.js:71 | 违反第 1 项「每条规则都落地」 | 入口拿到两轮快照，循环被第一轮挂起时第二轮可由他入口完成；陈旧快照继而在条件完成 SQL 前扩写已完成页并整轮替换簇。事件仍只一次，用户所读完成事实已经变动。 | 让推进与轮状态的权威一致，覆盖两轮并存和陈旧入口交错；断言已完成轮页、簇、完成序、通知均不再变化。
R2-B03 | 682/684/688/689/1041/1068 · src/server/http/routes.js:59、src/server/main.js:231 | 违反第 1 项「落地有可运行证据」及第 2 项「只认导出的函数签名与事件契约」 | HTTP 域未导出相似读面，两个轮次 GET 均 503；view 收到域包裹对象，读不到仓库方法。真实 SSE 把 waterfall-changed 作为 crawl-changed 的字符串数据发出。 | 组合根传递真正相似读面并按单一事件契约发布；补真实路由和同一 SSE 消费断言，不靠浏览器夹具直接注入 repo 掩盖边。
R2-B04 | 676/678/679/680/688 · src/server/similarity/cluster.js:36 | 违反第 1 项「每条规则都落地」 | 无匹配单页被视为簇，并能改变既定时间序；多簇落入同一间隙按枚举顺序而非各自合格新图时间。 | 保持未匹配卡片的正常全序；真实簇按定位时间及既定稳定顺位合并。补无匹配、同间隙多簇和跨 PID 簇优先三类断言。
R2-B05 | 683–687/689/1068 · src/server/similarity/runner.js:91 | 违反第 1 项「每条规则都落地」 | 完成判定查看扩展前待配对集合，新页被入账后可无必要对仍发完成。startForSelection 只预热，生产无相似 resume 或抓取结算驱动；发布前 artistOf 只看 released。 | 扩展成员后完成必要配对再结算；为进页、抓取结算和不用重开页面的恢复接入可用生产驱动，沿实际准入公开读面识别候选。分清本批编排/接缝和 @B06 的封面字节、优先级供货。
R2-B06 | 688/1041/1068 · src/web/waterfall/similarity-session.js:75 | 违反第 1 项「每条规则都落地」 | 生产范围恒为 `[]` 且未订阅勾选；给出真实范围后，读请求跨画师切换仍消费、写游标与提交回调；视图应用 Promise 被 every 当成真，刷新失败无人启动真实重试。重排事实未传到视图，完成与普通后台刷新共用同一调用且无明确不保位动作。 | 使用单一会话消费契约，以实际勾选状态装配会话，在响应后遵守当前范围，按真实应用结果续跑；经页面验证完成未换序、真换序和普通更新各自的刷新/位置语义，右栏文案继续归 @B08。
R2-B07 | 751/755/756 · src/server/waterfall/order.js:26、src/server/waterfall/repository.js:190 | 违反第 1 项「每条规则都落地」和第 2 项「依赖接口不依赖实现」 | HTTP 装配丢 marker；下载筛选恒给 null；recoveryOf 的来源查询漏参数，且用抓取内部任务事件的任意 pair 充当本作品成功。真实补回条件未能通过。 | 把当前模式与 marker 流入生产唯一投影；使用抓取公开作品/来源回执事实，复测失败后合格补回可突破两类可见筛选，已成功及硬准入未过的反例不突破。
R2-B08 | src/server/waterfall/foundation.js:10、src/server/wiring/similarity.js:14、src/web/waterfall/waterfall-api.js:4 | 违反第 2 项「一个模块的全部输出只归属一个问题」与第 3 项「同一业务规则只有一个权威实现」 | 瀑布流基础与 HTTP 域各构建相同 repository、order 与依赖，并持不同输入。相似 wiring 同时拥有可独立生存的 DPY 工厂；浏览器 API 同时承载相似事实读取和人工 DPY。runner 两处复制同一簇重建投影。 | 复用单一瀑布流基础及簇物化职责，按现有业务边界收归两组独立工厂与客户端；保留每个消费接口的真实调用。
R2-B09 | src/server/waterfall/view.js:40、src/server/dpy/routes.js:15、src/web/waterfall/similarity-session.js:183 | 违反第 4 项「不放无调用方的公开面」「不对上层已保证的不变量重复校验」与第 5 项「同一事实不得在多处重复表示」 | 所有 view 构造方都注入 orderProjection，仍保留第二套 fallback；路由确认后又让 computation 再判；`alignedHitOf` 无调用，`flush` 只有测试消费；同一页键在 runner/order/view/cluster 重复拼接。 | 删除不可达排序和无人使用的公开层，确认规则留一处；让测试走正常入口，页身份用单一权威表示。待依赖接口若有明确归属，保留其必要接缝并登记。
R2-B10 | 752/753/760/761 · artifacts/B05/m5/build/report.md:100 | 违反第 1 项「本批负责的每条规则都落地」及批次收口「未交付的 seq 逐条有归属」 | 真实逐账号计算必走 503，报告同时写提供方无承接与 @B06，排期无这项。现有隔离用例均为单画师多平台，没有两画师相互隔离及部分失败可重试的可运行证据。 | 登记有依据的账号提供方去向或交付其生产供应；补多画师成功/失败/重试断言且保留成功者，保留真实无供货 503 反例。
R2-B11 | src/server/similarity/comparator.js:9、src/web/main.js:51 | 违反第 2 项「全局/模块级可变状态只允许代码内 @state-holder 登记」 | 公共嵌套阈值可改并被比较器直接读取；window 通知数组为全局可变且没有消费者。快照 state=0。 | 让固定算法参数实际不可变，移除无真实消费的全局记录，按 B08 已登记分界接收通知回调。
```

计数为 11 个独立整改项。R1-B02 与 N-01 的单轮完成重复共用一项既有复核，R2-B02 只计跨轮陈旧入口篡改已完成事实。

## §8 观察项

- O-01。676 既有用例证明簇成块以及整体移动，但两成员恰属同 PID。把跨 PID 簇实际打断同 PID 连续的用例与 R2-B04 的排序修复一起纳入证据。
- O-02。`cluster.spec.js` 的初始可见与无折叠证明有效。`677-cluster-time.test.js` 实际验 678/679；`760-account-gate.test.js` 实际验 761 的门槛。按 §2 中真正的断言锚点回填即可。
- O-03。755 有边界筛选和重扫归属的分片证据，现有 e2e 未串过真实补回路径。漏参和回执作用域是 R2-B07 的实质阻断，完整重扫供货记 @B06。
- O-04。757 的独立 `buildView` 计数从未接到被测对象。页面和 HTTP 写链已显示人工 mark 不会直调视图重建；当前浏览器用例只验取消，单测名不能扩大证据范围。
- O-05。`DpyAction.vue:29-36` 成功响应后会写 retryOf，`DpyConfirmDialog.vue:19` 确认按钮依然存在。全部成功后再点确认会请求重试空失败集；这是 r1 已记的观察。实际成功接线及重试用例进入 R2-B10 时一并核对。
- O-06。`node --test` 全量绿及 28/30 文件名覆盖无法替代生产接口测试。本次浏览器复用现有 `dist/web`，临时 Playwright 配置只运行三个 spec 的独立回环夹具。快照、测试输出均写入临时目录，唯一审核交付为本报告。

B05M5_BUILD_REVIEW_SECOND: FAIL 11
