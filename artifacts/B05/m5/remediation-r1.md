BEFORE_SHA=7518b31fc970d573e1084a25542f5f69a36d9b442a21d69435ed0018b1da7971

# B05 M5 方案整改 r1（一审 FAIL/9 闭环）

## 0 对象与结论

- 被改文件（唯一）：`artifacts/B05/m5-plan.md`。
- 判定来源：`artifacts/B05/review-m5/B05M5-part01-first-r1.md`，`B05_PLAN_REVIEW: FAIL/9`。
- 本报告是整改记录；不构成方案二审，也不构成任何 seq 的施工完成。
- 整改方向：缺的内容落回既有小节（§2.1／§2.2／§2.4／§2.6／§4／§6），不新增“补充说明”章节、不建兼容层、不把缺项塞进附录。

## 1 逐条整改

### F-01（C07 模块化·体积上限）

**改前原文摘录（§4 表，整改前）**

> `| src/server/crawl/engine.js | 抓取任务编排与唯一 drain 门：负责逐记录处理、回执与既有失败重试；M5 追加 gates.advancePartialRelease 三个调用点……唯一生产入口 requestDrain() 串行化所有 kick…… |`
>
> `| src/server/main.js | 服务实例组合根负责装配相似/DPY 域、pairs 接缝与引擎，并构造唯一 requestDrain…… |`

**改后原文摘录（§4 表，整改后）**

> `| src/server/crawl/engine.js | 抓取任务执行循环：负责 executeTask 单任务进度游标与失败落账、runTasks 单 pass 普通源认领；不含逐记录流水线、drain 门与重扫执行（预估 8,500 B，F-01 功能预拆）。 |`
>
> `| src/server/crawl/task-steps.js | 单记录流水线与收尾步骤……（预估 5,000 B）。 |`
>
> `| src/server/crawl/drain.js | 唯一 drain 门……（预估 3,200 B，§3 状态持有者）。 |`
>
> `| src/server/crawl/rescan-execution.js | 重扫队列执行编排……（预估 4,800 B）。 |`
>
> `| src/server/main.js | 进程启动与组合根入口……（预估 7,500 B，F-01 功能预拆）。 |`
>
> `| src/server/wiring/crawl.js | 抓取域装配……（预估 6,500 B）。 |`
>
> `| src/server/wiring/similarity.js | 相似/DPY 域装配……（预估 5,500 B）。 |`
>
> `| src/server/wiring/http.js | HTTP 装配……（预估 3,500 B）。 |`

**落点**

- `artifacts/B05/m5-plan.md:587`—`:590`（engine.js／task-steps.js／drain.js／rescan-execution.js 四行）。
- `artifacts/B05/m5-plan.md:605`—`:608`（main.js／wiring/crawl.js／wiring/similarity.js／wiring/http.js 四行）。
- `artifacts/B05/m5-plan.md:669`（§5 内部顺序第 6 步：先按 F-01 预拆落位，再装配）。
- `artifacts/B05/m5-plan.md:566`（§3 `requestDrain` 状态持有者随文件迁移到 `crawl/drain.js`）。

**验收断言**

- §4 表内 engine.js 与 main.js 均不再以单文件出现；engine 侧子文件预估 8,500／5,000／3,200／4,800 B，main 侧 7,500／6,500／5,500／3,500 B，逐个 < 20000 B。
- 每个子文件一行一句职责，无「还…还…」式复合职责；`requestDrain` 的模块级可变状态只在 `drain.js` 一处登记（§3），未登记即违规。
- 施工出口仍跑既有 gate：`node --test` 0 fail、`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` count=0、四条校验器 PASS。

### F-02（C09 禁止给不存在的东西加判定·只写不读字段）

**改前原文摘录**

> `startRound({ artistId, cards, orderKeys, relatedRoundId }) -> { roundId, status }`
>
> `orderKeys＝进入轮次时的权威全序（orderOf 注入），原样存 base_order_keys_json——仅作轮次审计事实，不参与 reordered 比较`
>
> `resume()……建轮审计快照 base_order_keys（仅审计，不作重排输入……）`

**改后原文摘录**

> `startRound({ artistId, cards, relatedRoundId }) -> { roundId, status }`
>
> `startRound 时冻结 cards（成员范围不再随发布变化）；建轮不存基准全序快照——完成重排只比较同一最终成员在完成前后的两份 orderOf 实际全序，不设只写不读的审计列`
>
> `resume()……冻结成员与相关轮身份取 017 冻结快照`

**选择与理由**

- 选 **(a) 删掉该字段，同时删掉其写入点**。理由：`base_order_keys_json` 只写不读，唯一“用途”是审计；它不参与 `reordered` 比较、不参与恢复、不参与任何判定。保留它等于保留一个零读者公开面，违反最高要求 4；为它补一个读者或校验则是给不存在的东西加判定，同样违反第 4 项。删除后 `orderOf` 仍保留，但只在 `completeRound` 完成前后两次求值中使用（§2.1 `completeRound` 契约）。

**落点**

- `artifacts/B05/m5-plan.md:49`（`startRound` 签名去掉 `orderKeys`）。
- `artifacts/B05/m5-plan.md:107`（建轮不再冻结全序快照）。
- `artifacts/B05/m5-plan.md:211`（`startForSelection` 只冻结成员与相关轮身份）。
- `artifacts/B05/m5-plan.md:214`（`resume` 只取冻结成员与相关轮身份）。
- `artifacts/B05/m5-plan.md:251`（完成判定只用 `orderOf` 前后两份实际全序）。
- 017 迁移职责行（§4）不含 `base_order_keys` 列；§3 `similarity_round` 登记行也不含该列。

**验收断言**

- 验收对象是**方案正文**（不是本报告的“改前摘录”）：`rg -n "base_order" artifacts/B05/m5-plan.md` → 0 命中；`rg -n "startRound\(\{ artistId, cards, orderKeys" artifacts/B05/m5-plan.md` → 0 命中。
- `orderKeys`／`orderOf` 的剩余出现只指向 `WF/VIEW:orderKeys` 的完成前后两次求值，不再有“建轮审计快照”语义。

### F-03（C09·无具名消费动作的组）

**改前原文摘录**

> `similarity-group 不触发全流重排`
>
> `group 载荷 { kind:'similarity-group', artistId, roundId, clusterId }……B08 只按 kind／roundId／reordered 生成唯一提示`

**改后原文摘录**

> `逐组实时更新（684-01／GM-301）的唯一消费动作＝B08 右侧固定通知栏的 A01 状态条目（GENERAL_LOCKED A01／G-CAND-111；M5 只发事实、B08 渲染）。条件＝该 (artistId, roundId) 的 A01 条目存在且任务仍在进行；动作＝条目保持「相似度检索中」，已发现组数/真实进度按本次 clusterId +1（同一 clusterId 重复事件不重复计数）；可观察结果＝条目进度文本/数字立即变化……不移动卡片、不改排序、不弹窗（GM-319 rule/1）；similarity-group 不调用 refreshView。`
>
> `方案内其余 similarity-group 出现（§2.1／§2.3／§2.4／§6）均只引用本节同一消费动作，不另立第二个消费者。`

**落点**

- `artifacts/B05/m5-plan.md:401`（§2.3 SSE 载荷行：唯一消费动作指向 §2.6）。
- `artifacts/B05/m5-plan.md:541`（§2.6 逐组实时更新消费动作，唯一权威）。
- `artifacts/B05/m5-plan.md:226`—`:228`（§2.1 逐组物化：发事件时注明消费动作）。

**验收断言**

- `rg -n -o "similarity-group.{0,120}" artifacts/B05/m5-plan.md` 的每处出现均可回读 §2.6 的 A01 条目动作；无「只发信号、无人消费」的孤岛。
- 该动作不移动卡片、不改排序、不弹窗，满足 GM-319 rule/1；A01 的「离开该画师瀑布流也立即更新」由同一事件承担。
- 该消费动作与 F-06 共用（见 F-06 的共用说明），不另立第二个消费者。

### F-04（681-01｜GM-085）

**改前原文摘录**

> `681 比较器由组合根注入、无缺省实现；当前无具名生产来源，不自造算法；比较算法已按 §7 [选择] 登记本地感知哈希（阈值数值待定另案）`
>
> `[选择] 比较算法实现……授权实现＝本地感知哈希：sharp 解码＋imghash（或 blockhash-js）计算 pHash，汉明距离阈值判 match/no_match；阈值具体数值＝待定项`

**改后原文摘录**

> `681 比较器由组合根注入、无缺省实现；生产实现＝SIM/CMP（src/server/similarity/comparator.js）：comparePair 的评分＝四类具名差异按固定权重合成（GM-085「综合质量、覆盖等算法」的唯一落点）：① phashDistance……权重 W_PHASH；pHash 只是四项之一，不是唯一判据、不替代综合质量/覆盖维度；② coverageDelta……权重 W_COVER；③ qualityDelta……权重 W_QUALITY；④ aspectDelta……权重 W_ASPECT。归一化差异 d_i∈[0,1]→评分=1−Σ(W_i×d_i)；评分≥MATCH_SCORE 判 'match'。权重表 WEIGHTS 与 MATCH_SCORE 是 comparator.js 内固定常量（[选择]，§7 登记），不读 DB、无用户阈值入口；……算法集合是具名列表 {phashDistance, coverageDelta, qualityDelta, aspectDelta}，pHash 在列表内且权重 0.35。`
>
> §7 选择行只登记选择理由并指向 §2.1 唯一组合（pHash 为四项之一；权重与匹配分为固定常量）。

**落点**

- `artifacts/B05/m5-plan.md:112`—`:122`（§2.1 `comparePair` 比较链路：算法集合、输入、权重来源、pHash 位置）。
- `artifacts/B05/m5-plan.md:765`（§7 `[选择] 比较算法实现`：选择理由与固定常量来源；不再称“本地感知哈希唯一实现”）。
- `artifacts/B05/m5-plan.md:576`（§4 `comparator.js` 一句职责）。
- `artifacts/B05/m5-plan.md:619`（§4 `comparator.test.js` 单测职责）。
- `artifacts/B05/m5-plan.md:719`（§6 681 断言：四差异可分解、pHash 权重 0.35＜1）。

**验收断言**

- 方案中可读到具名列表 `{phashDistance, coverageDelta, qualityDelta, aspectDelta}`；pHash 在列表内、权重 0.35，不是唯一判据，也未把综合质量/覆盖维度排除。
- `rg -n "phashDistance|coverageDelta|qualityDelta|aspectDelta" artifacts/B05/m5-plan.md` 命中 §2.1 与 §6；`rg -n "阈值" src/server/similarity src/web/waterfall` 仍为 0 命中（权重/匹配分是固定常量，不是用户阈值）。
- `tests/unit/similarity/comparator.test.js::'681 四差异组成'`：固定样本的评分可逐维分解；pHash 权重 0.35＜1；权重表和 `MATCH_SCORE` 无用户入口。

### F-05（683-02｜GM-300）

**改前原文摘录**

> §2.4 原文只有 `SIM/ADMIT` 的准入/发布接缝：`// artistOf(workId) 定画师；admittedPagesOf(artistId)＝同画师“已准入未发布＋既有已发布”必要图片页全集（跨平台……）`；无 GM-197／可见区域／前端 DOM 句子（`rg -n "GM-197"`、`rg -n "可见区域"`、`rg -n "前端DOM"` 均 0 命中）。

**改后原文摘录**

> `前端 DOM 可见区域（GM-197／683-02；只渲染，不参与准入与排序）：可见区域由既有 src/web/waterfall/WaterfallMasonry.vue 的 layout computed 计算——layout-model.js:placeColumns 给出每卡列内偏移，visibleFlags(spaces,{viewTop,viewHeight}) 按窗口上下沿标记 rendered；窗口外条目保留同跨度占位元素（保持滚动高度，不假窗口）。WaterfallPage 始终把服务端已发布的权威全序 items 整表交给 Masonry，Masonry 只决定哪些卡片实例挂载。边界句：可见区域只影响渲染，不影响作品准入、不参与 GM-324 发布门槛，也不参与 compareWorks／orderWithClusters／orderKeys 排序；GET /api/waterfall 不接受可见范围参数，crawl/gates.applySimilarity、SIM/ADMIT 与 crawl_work.release_state 均不读可见范围。……落点＝WaterfallMasonry.vue（layout）＋layout-model.js:visibleFlags（B05 M2 既有实现；M5 只在 §6 加保持断言，不改实现）。`

**落点**

- `artifacts/B05/m5-plan.md:446`（§2.4 前端 DOM 可见区域边界段）。
- `artifacts/B05/m5-plan.md:722`（§6 `'683-02 可见区域只渲染'` 断言）。

**验收断言**

- 方案中可读到「可见区域只影响渲染，不影响准入与排序」的边界句，并指向 `WaterfallMasonry.vue`／`layout-model.js:visibleFlags`。
- `tests/e2e/waterfall/cluster.spec.js::'683-02 可见区域只渲染'`：大画师 N 卡只挂载窗口附近卡片（DOM 数 < N，占位元素保持总高度）；滚动/可见范围不改变页码、`crawl_work.release_state` 与权威全序；`GET /similarity/round` 仍 running。
- 683 的「进入即启动」仍由服务端 GET 建轮触发，与 DOM 实际挂载数无关。

### F-06（684-01｜GM-301）

**改前原文摘录**

> `发现一组就实时更新；`
>
> §2.1 `runPending` 有 `similarity-group` 通知；§2.6 只有「`similarity-group` 不触发全流重排」，没有具名消费动作；684-01 无可见状态断言。

**改后原文摘录**

> `逐组实时更新（684-01／GM-301）的唯一消费动作＝B08 右侧固定通知栏的 A01 状态条目……动作＝条目保持「相似度检索中」，已发现组数/真实进度按本次 clusterId +1（同一 clusterId 重复事件不重复计数）；可观察结果＝条目进度文本/数字立即变化（即使用户已离开该画师瀑布流，A01 要求立即更新）。不移动卡片、不改排序、不弹窗（GM-319 rule/1）……M5 可运行证据＝'684 逐组事件'（每组落账恰一条事件、clusterId 可在本轮簇集合解析）；可见面断言＝'684 A01 逐组进度'（条目 N→N+1，@B08）。`

**与 F-03 的共用说明**

- F-03 与 F-06 共用**同一个消费动作**：`similarity-group` 的唯一消费者＝A01 状态条目。F-03 规定“谁消费、条件、动作、可观察结果”，F-06 规定“一轮完成→什么被更新→谁观察得到→用什么断言”。不是两条各写一份消费链，也不是“同 F-03”一句带过。

**落点**

- `artifacts/B05/m5-plan.md:541`（§2.6 逐组实时更新消费动作）。
- `artifacts/B05/m5-plan.md:401`（§2.3 SSE 载荷行）。
- `artifacts/B05/m5-plan.md:724`（§6 `'684 逐组事件'`／`'684 A01 逐组进度'`）。

**验收断言**

- M5 可运行证据：`tests/integration/similarity/round.test.js::'684 逐组事件'`：每簇演进落账恰发一条事件，`clusterId` 可在本轮当前簇集合解析，同一 `clusterId` 重读不重复，事件不触发 `refreshView`／卡片位移。
- 可见面断言：`tests/e2e/waterfall/status.spec.js::'684 A01 逐组进度'`：A01 条目收到一组后进度 N→N+1，无需回到该画师瀑布流；@B08 渲染。
- 684-01 的 A01 可见条目渲染归 @B08（与 684-02 同一依赖口径，§5.1／§6 已登记）：M5 已交付“事实＋消费契约＋M5 事件断言”，可见面断言＝B08 e2e `'684 A01 逐组进度'`；缺口与去向见 §2 表第 12 行。

### F-07（688-02／1041-01／1068-01 同一根因）

**改前原文摘录**

> `reordered===true → refreshView({ preserveAnchor:false })＋回顶＋唯一通知（渲染归 B08）；reordered===false → 不刷新、不回顶，仅通知。`
>
> §6 688：`reordered=false → 只通知完成、不刷新、不回顶、不重建全流`；§6 689：`普通新增同序完成 → reordered=false（B08 只出完成提示）`。

**改后原文摘录**

> §2.1 `completeRound`：`reordered 完整状态语义（唯一权威；GM-319 rule/2—3、G14 rule/1、RUN-02 rule/1—2 同指本段）：reordered＝orderChanged(beforeKeys, afterKeys)。完成动作不因 reordered=false 跳过——整轮真正完成一律按本轮最终簇投影重算权威全序、整体替换该画师瀑布流顺序并重锚（回顶），满足「统一重排且不保护当前滚动/观看锚点」；reordered=false 时权威全序与完成前相同（无可见位移），reordered=true 时产生实际置换。reordered 只决定唯一通知的文本……`
>
> §2.6：`动作（完成一律刷新重锚；reordered 只决定通知文本，语义唯一权威＝§2.1 completeRound）：completionRefreshRequired(round) 为 true → refreshView({ preserveAnchor:false })＋回顶，reordered 真/假同此动作……`

**落点**

- `artifacts/B05/m5-plan.md:91`—`:96`（§2.1 `completeRound` 的 reordered 完整状态语义，唯一权威）。
- `artifacts/B05/m5-plan.md:249`—`:251`（§2.1 `runPending` 完成分支：false 仍刷新重锚，true 同动作＋合并文案）。
- `artifacts/B05/m5-plan.md:545`（§2.6 完成动作与通知文本分离）。
- `artifacts/B05/m5-plan.md:728`（§6 688：`reordered=false` 完成动作仍刷新重锚）。
- `artifacts/B05/m5-plan.md:729`（§6 689：同序完成仍刷新重锚，只出完成提示）。
- `artifacts/B05/m5-plan.md:741`—`:742`（§6 1041／1068：整轮完成含 `reordered=false` 一律不保位）。

**验收断言**

- 方案中 `reordered` 分支只有一处权威定义（§2.1 `completeRound`）；§2.6／§6／§7 均只引用，不另写第二套。
- `rg -n "reordered===false|不刷新" artifacts/B05/m5-plan.md` → 0 命中；`reordered=false` 不再对应“不刷新”。
- `tests/integration/similarity/round.test.js::'688 普通新增完成不误报重排'`：同序完成仍刷新重锚一次（无可见位移），通知只出完成；`::'688 真实簇置换仍重排'`：真置换刷新、不保锚点、回顶各 1 次、唯一通知。两分支与 G14／RUN-02「整轮完成不保观看/滚动位置」不矛盾。

### F-08（755-01｜GM-092）

**改前原文摘录**

> §1 755：`DPY/REPO:getMarker／listMarkers 供货边界值 → WF/FLT:applyBoundary；跨批登记 B04 补扫入流消费（三列登记）；本批不代改 B04 判定`
>
> §2.2：`getMarker 唯一消费方：WF/VIEW 边界筛选段与 B04 补扫入流（跨批三列登记）`
>
> §6 755：`'755 边界可读'`＋`'755 边界参与筛选'` 两条并列。

**改后原文摘录**

> §2.2：`755 唯一定义（GM-092；边界码与筛选码同此一处，不在 §1/§6 重述）：DPY 历史边界是只读的视图筛选事实，不是作品准入、不是补扫门槛。唯一读面＝WF/FLT:applyBoundary……crawl 侧（crawl/gates 准入与发布、crawl/queue 提交/恢复、engine.executeRescanEntry、SIM/ADMIT）从不读 getMarker／listMarkers。755 的两条进入候选路径同指本定义：①此前抓取失败、重启/手动刷新后补扫抓到达标——B04 既有 rescan 路径重新取数→gates.submitCandidate；②手动刷新后的缓存补扫——同一 queue.submit→requestDrain→同一 submitCandidate。两条都不读 marker……`
>
> §1 755：`定义位置＝§2.2 DPY/REPO:getMarker 注释（本行只引用，不重述边界码）……本批落点＝WF/FLT:applyBoundary＋756 boundaryBreak；补扫进入候选归 B04 既有 rescan（不读 marker）`
>
> §6 755：`定义位置见 §2.2……'755 边界只做视图筛选'`＋`'755 补扫路径不读边界'`（不再有“边界可读”与“边界参与筛选”的重复定义）。

**落点**

- `artifacts/B05/m5-plan.md:352`—`:358`（§2.2 `getMarker`／`listMarkers` 的唯一 755 定义）。
- `artifacts/B05/m5-plan.md:32`（§1 755 只引用定义与 B04 补扫段）。
- `artifacts/B05/m5-plan.md:734`（§6 755 两条断言：视图筛选、补扫不读边界）。

**验收断言**

- `rg -n "755" artifacts/B05/m5-plan.md` 只剩：§1 指针、§2.2 唯一定义、§6 两条断言名；无第二处边界码/筛选码定义。
- `tests/integration/waterfall/dpy-filter.test.js::'755 边界只做视图筛选'`：marker 存在→旧卡隐藏、新卡保留；同一 GET 前后 `crawl_work` 的 candidate/released 不变。
- `::'755 补扫路径不读边界'`：B04 真实 rescan／手动刷新后缓存补扫经 `queue.submit→requestDrain→executeRescanEntry→submitCandidate` 进入候选，`getMarker`／`listMarkers` 零调用；此前失败、后补扫达标的作品不被原边界漏掉；发布后可见性由 `applyBoundary`＋756 `boundaryBreak` 决定。

### F-09（C01／C02 汇总闭合）

30 行 seq 对照表见 §2。结论：原 7 条 `partial`（681-01、683-02、684-01、688-02、755-01、1041-01、1068-01）**全部闭合为 `in`**；684-01 的 A01 可见条目渲染与 684-02 一样归 @B08（依赖已登记，M5 交付事实、消费契约与 M5 事件断言）。

## 2 F-09 · 30 行 seq 对照表

| # | seq | 判 | 落点 | 断言／缺口 |
|---|---|---|---|---|
| 1 | 124 | 非义务 | §1 124（交接/流程约束） | `git grep -n "V5" -- src tests` 0 命中；无产品运行面 |
| 2 | 125 | 非义务 | §1 125（交接范围） | 同上；`sources/` 只有冻结原件 |
| 3 | 675 | in | §2.1 `SIM/CLUS:buildClusters`；§6 675 | `cluster.test.js::'675 同画师约束'` |
| 4 | 676 | in | §2.1 `orderWithClusters`；§6 676 | `cluster.test.js::'676 页级簇身份'`、`cluster-order.test.js::'676 簇优先于PID连页'`、`'676 并簇演进不停留首版'` |
| 5 | 677 | in | §2.6 `WaterfallPage` 默认展开；§6 677 | `cluster.spec.js::'677 默认展开'` |
| 6 | 678 | in | §2.1 `clusterTime`；§6 678 | `cluster.test.js::'678 按新图时间定位'`、`cluster-order.test.js::'678 真实view按新图时间定位'` |
| 7 | 679 | in | §2.1 `clusterTime` 多合格新图取最新；§6 679 | `'679 多合格新图取最新'`、`'679 块落点随最新新图'` |
| 8 | 680 | in | §1 680／§6 680 负向缺席 | 无拆/合簇端点与组件；自动并簇仍走 §2.1 |
| 9 | 681 | in | §2.1 `comparePair` 四差异组合；§7；§6 681 | `comparator.test.js::'681 四差异组成'`；pHash 权重 0.35＜1 |
| 10 | 682 | in | §6 682 负向缺席 | `cluster.spec.js::'682 无组别标记'` |
| 11 | 683 | in | §2.1 `startForSelection`；§2.4 GM-197 边界；§6 683／683-02 | `round.test.js::'683 进入即启动'`、`admission.test.js::'683 准入后发布前接缝'`、`cluster.spec.js::'683-02 可见区域只渲染'`；封面段 @B06 |
| 12 | 684 | in | §2.6 A01 逐组消费；§6 684-01／684 | `'684 逐组事件'` 已交付；可见面 `'684 A01 逐组进度'` 与 684-02 文案渲染同归 @B08（依赖已登记） |
| 13 | 685 | in | §2.1 `planPairs`／`necessaryPairs`；§6 685 | `pairing.test.js::'685 配对复用与全配对'`、`round.test.js::'685 逐对事实'`；逐对真实比值 @comparator |
| 14 | 686 | in | §2.5 资源边界；§6 686 | `round.test.js::'686 前台槽位优先、后台随后继续'`、`'686 前台请求先于下一对'` |
| 15 | 687 | in | §2.1 `resume`；§6 687 | `round.test.js::'687 重启续跑'`；pending 真实重算 @comparator |
| 16 | 688 | in | §2.1 `completeRound` reordered 语义；§2.6；§6 688 | `round.test.js::'688 普通新增完成不误报重排'`、`'688 真实簇置换仍重排'`、`cluster.spec.js::'688 完成只消费一次'` |
| 17 | 689 | in | §2.3 单条完成事件；§2.6；§6 689 | `round.test.js::'689 单一完成事件'`、`cluster.spec.js::'689 相邻轮完成仍可消费'`；真实 reordered 值 @comparator |
| 18 | 751 | in | §2.2 `seenStateOf`；§6 751 | `marker.test.js::'751 已看按标记'`、`dpy-filter.test.js::'751 已看按标记筛选'` |
| 19 | 752 | in | §2.2 `mark` 展开；§6 752 | `dpy.spec.js::'752 右键显式设置'`、`mark.test.js::'752 勾选集展开'`；逐账号事实 @§5.2 |
| 20 | 753 | in | §2.2 `mark` target 独立；§6 753 | `mark.test.js::'753 多 target 独立'`；逐账号事实 @§5.2 |
| 21 | 754 | in | §2.6 `DpyConfirmDialog`；§6 754 | `dpy.spec.js::'754 未确认不落库'`、`mark.test.js::'754 未确认400'` |
| 22 | 755 | in | §2.2 `getMarker` 唯一 755 定义；§6 755 | `dpy-filter.test.js::'755 边界只做视图筛选'`、`'755 补扫路径不读边界'` |
| 23 | 756 | in | §2.1 `boundaryBreak`；§6 756 | `dpy-filter.test.js::'756 补回突破历史边界不破尺寸'`、`'756 补回突破排除已下载'`、`'756 补回突破只看未下载'` |
| 24 | 757 | in | §2.2 `routes` 成功后不发重建；§6 757 | `dpy.spec.js::'757 不即时过滤'` |
| 25 | 758 | in | §2.2 `resume`；§6 758 | `mark.test.js::'758 重启恢复'`、`'758 完成收尾中断'` |
| 26 | 759 | in | §2.2 `latestRequestOf`／`settleTarget`；§6 759 | `mark.test.js::'759 新请求协调'` |
| 27 | 760 | in | §3 `dpy_marker UNIQUE`；§6 760 | `mark.test.js::'760 同画师同平台一套'` |
| 28 | 761 | in | §2.2 `allAccountsSucceeded`；§6 761 | `mark.test.js::'761 全账号成功才完成'`；逐账号事实 @§5.2 |
| 29 | 1041 | in | §2.1 `completeRound`；§2.6；§6 1041 | `cluster.spec.js::'1041 合并唯一通知'`；右侧栏渲染 @B08 |
| 30 | 1068 | in | §2.1 `completeRound`；§2.6；§6 1068 | `cluster.spec.js::'1068 普通更新保位'`；右侧栏渲染 @B08 |

## 3 最高要求第 2—5 项自检

| 项 | 结论 | 依据 |
|---|---|---|
| 2. 模块化（四子条＋20 KB） | 未违反 | 依赖仍只经导出接口与组合根注入，无新增深引用；engine/main 按功能预拆、各子文件预估 <20000 B；无新增 `extends`；`requestDrain` 状态持有者随文件迁移到 `drain.js` 并仍在 §3 登记；纯函数优先。 |
| 3. 禁止补丁套补丁 | 未违反 | 整改全部落回既有小节（§2.1／§2.2／§2.4／§2.6／§4／§6／§7），未新增“补充说明”章节、未加兼容旧写法的覆写层、未把缺项塞进附录；`reordered`／755／比较器各只有一处权威定义。 |
| 4. 禁止给不存在的东西加判定 | 未违反 | 删除只写不读的 `base_order_keys_json` 及其写入点，而非补校验；`similarity-group` 不再是无消费者的信号，改为 A01 条目一个具名消费动作；未新增零读者公开面、未给上层已保证的不变量重复校验。 |
| 5. 必须留下良好的修改空间 | 未违反 | 同一事实单点表示：reordered 语义只在 §2.1 `completeRound`，755 只在 §2.2 `getMarker`，比较器组成只在 §2.1 `comparePair`；§2.6／§6／§7 只引用；一处改动只牵动本域。 |

## 4 指纹

- 方案全文（含末行指纹）SHA-256：`404a50655be004be797b3c28a9d48586ddaabff13cba897dd3a33e1c0af90faf`
- 方案全文字节：`240187`
- 方案全文 LF：`790`
- 方案末行自报（正文口径）：`M5_PLAN: PASS-READY bytes=240069 lines=788 sha256=745583618c0623bc707d2d8cac7697e694ec31e376dd58220b855474b954f11e`

AFTER_SHA=404a50655be004be797b3c28a9d48586ddaabff13cba897dd3a33e1c0af90faf
BYTES=240187
LF=790
B05_M5_REMEDIATION: DONE
