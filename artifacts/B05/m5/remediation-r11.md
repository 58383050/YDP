# B05M5 方案整改 r11（靶子＝二审增量 r12 `FAIL/9` S-01…S-09）

- 对象：`artifacts/B05/m5-plan.md`
- 施工前：`323768 B / 953 行 / 7063cd189cc404e3794f9e26316f530dce5039a86c2e8b57a6b77b5b8a4beb79`
- 施工后正文（去末行及前导 CRLF）：`330801 B / 954 行 / 9f1899647ada80e667d2c2ae3806547f2a7390609316b1ae71b2eee45318eaa6`
- 施工后整文件：`330919 B / 956 行 / 072be8170211a060b8c2164e9a194b25efc4d96976be7c4b8c92a88e35ff98c7`
- 末行：`M5_PLAN: PASS-READY bytes=330801 lines=954 sha256=9f1899647ada80e667d2c2ae3806547f2a7390609316b1ae71b2eee45318eaa6`
- 施工方式：临时 Node 变换脚本逐处替换并断言唯一命中（合计 63 处，施工后删除）；唯一保留的可运行脚本＝`r11-assertions.mjs`。
- 断言脚本：`node artifacts/B05/m5/r11-assertions.mjs` → 九行输出；末行 `B05M5_R11_ASSERTIONS: PASS/9`。
- 原则：先消除第二真值/第二触发源，再谈验收；A1、A2 为首两项，A 组未闭合前不报 DONE。

## A1 · 基线建立与完成事件入队的竞态

- **病根行（r12）**：`:676/:677` 的基线只写游标；`:686` 的 `flushChain` 让基线先完成、事件后执行；`:690①` 于是把已排队但未消费的完成事件写成「已消费」，按 `> 游标` 过滤后 `notify=0`。
- **权威行（现行）**：`:692` 的 `①` 段；`:688` 的 flush 闸门；`:709` 的会话状态行。
- **唯一决策**：`similarity-complete` 到达时**先同步写入** `pendingCompletions[artistId]`（只存 `roundId`，先于 flush 入队）；基线响应返回时取 `preBaselineEvents` 快照，基线只写上游返回的 completedSeq，**不把快照中的事件当成已消费**；随后逐轮核对并强制消费该快照（即使 `seq <= 基线游标`），成功后才删除并推进游标。基线与事件消费因此是同一次判定，不再出现「基线先写 5、事件按 >5 取不到自己」。
- **全部使用点**：`:678`（session 合同）、`:688`（flush 串行闸门）、`:692`（基线/游标算法）、`:709`（状态持有者登记）、`:895`（`'689 基线与排队完成同判'`）。
- **可跑断言实得**：`node artifacts/B05/m5/r11-assertions.mjs` 首行
  `A1 {"queuedLive":5,"cursor":5,"notify":1,"forced":1}`
  复演「基线请求先完成、A 的 seq5 事件已在 `pendingCompletions`」，断言 `notify=1`。
- **五项表态**：
  1. 功能完整：已排队完成事件不再被基线吞掉，`notify` 实得 1；基线历史仍不回放。
  2. 模块化：`pendingCompletions` 只归 `similarity-session.js`，`similarity-model.js` 仍纯函数；页面不持游标、不持待消费集合。
  3. 禁止补丁：不是给事件加「首事件特判」，而是把基线写游标与事件消费合并为同一判定。
  4. 禁止虚判：`pendingCompletions` 有真实删除点（成功消费后）与真实消费者（基线快照）；无零读者公开面。
  5. 修改空间：以后改基线策略只改 `:692①`；状态生命周期只改 `:709` 一行。

## A2 · 刷新失败后无任何后续触发则永不重放

- **病根行（r12）**：`:687/:690④` 只在「下一次以 A 为目标的 flush」重放；若之后无重连、无结轮、无选择变更、无重新挂载，旧顺序永久保留。
- **权威行（现行）**：`:689` 的 `pendingRefresh` 登记与 `refreshRetryTimer`；`:692④` 的自主重放源；`:709` 的状态登记。
- **唯一决策**：`pendingRefresh[artistId]` 登记时**立即启动该 artist 的 `refreshRetryTimer`**；退避 `min(5000ms×2^attempts,60000ms)`，到点调同一 `applied` 重放刷新；成功清 pending 并停表，失败递增 attempts 重排；无挂载订阅者时定时器暂停、pending 保留，下次 mount 的 flush 先重放。不再依赖任何后续 SSE／重连／选择变更／重新挂载。
- **全部使用点**：`:689`（动作与失败登记）、`:692④`（重放源与不依赖外部事件）、`:709`（写方/释放时机）、`:893`（`'688 静默期自主重放'` 与 `'688 刷新失败待重放'`）。
- **可跑断言实得**：断言脚本第二行
  `A2 {"cursor":5,"notify":1,"pending":false,"replays":1,"reorderedView":true}`
  复演 `cursor=5, refreshOK=false, 之后无任何事件`，断言 `replays>=1`。
- **五项表态**：
  1. 功能完整：完成事实与 notify 不重复，刷新重放在静默期仍发生；`reorderedView=true` 实得。
  2. 模块化：定时器句柄只在 session；`WaterfallPage` 仍只订阅 `applied`，不持 pendingRefresh、不持定时器。
  3. 禁止补丁：不是「失败后多调一次刷新」，而是把重放从外部 flush 依赖改为登记的自主源。
  4. 禁止虚判：定时器有明确启动、停止与失败重排条件；无未登记的后台轮询。
  5. 修改空间：重放时机只改 `:692④`；释放时机只改 `:709` 的会话行。

## B1 · 同一页对经差集与订阅产生两个 group

- **病根行（r12）**：`:168–:170` 订阅收到该对；`:285–:290` 原调用又用 `listPairFacts` 前后差集把同一对计入；两个 `before` 都排除该对、`after` 都读到它 → 两次 group。
- **权威行（现行）**：`:286–:287` 的「事件触发唯一口径」；`:168–:170` 的订阅面；`:889` 的 `'684 同一进展单触发'`。
- **唯一决策**：`pair-completed` 订阅携带的 `completedPairs` 是**唯一触发源**；`runPending` 本次调用内 `executor.ensure` 新建（非复用）的 completed 页对只更新物化持久化，**不再进入 `before/after` 的 `excludePairs`**，因此不产生第二个 group。:887 的「同一组恰一条」由这一唯一订阅源保证。
- **全部使用点**：`:168–:170`（事件与唯一订阅方）、`:286–:287`（进展输入、before/after）、`:889`（684 逐组事件与单触发断言）、`:893`（`'684 投影` 的触发来源改为订阅事件）。
- **可跑断言实得**：断言脚本第三行
  `B1 {"transitions":1,"groupEvents":1,"ownPersisted":1}`
  复演 `[{own:["A-B"],event:[]},{own:[],event:["A-B"]}]`，断言 `groupEvents=1`。
- **五项表态**：
  1. 功能完整：同一进展只发一条 group，另一条仍完成物化持久化，不丢簇落账。
  2. 模块化：触发判断只在 `SIM/RUN:runPending`，订阅只在 `wiring/similarity`；executor 不判断 group。
  3. 禁止补丁：删除了差集触发路径，不是在两条触发上再加去重表。
  4. 禁止虚判：`completedPairs` 有真实订阅消费者；`own` 差集仍有物化消费者，不是死代码。
  5. 修改空间：以后换触发源只改 `:286–:287` 一处；订阅面不动。

## B2 · 发布入口 3 缺发布键，旧未定轮收不到

- **病根行（r12）**：`:568` 调 `advancePartialRelease` 后丢弃返回的发布页，只按 `rescanRoundsOf` 定轮唤醒；`:576` 的全部画师发布键只认 settling 与入口 1/2，R1 独立未命中。
- **权威行（现行）**：`:570` 的入口 3 单次调用与返回值消费；`:578⑤②` 的发布事实通知；`:331` 的通知点摘要。
- **唯一决策**：`advancePartialRelease({artistId})` **全流程只调用一次**并解构 `{artistIds, publishedPages}`；P3 先对 `rescanRoundsOf(entry.id)` 逐轮调 `onCrawlSettled({artistId,crawlRoundId})`，再以同一 `publishedPages` 调 `onCrawlSettled({artistId,publishedPages})`（缺省 `crawlRoundId` ⇒ 该画师**全部 running 轮**，含未与本次 execution 关联的旧未定轮），最后 `requestDrain()`。唤醒集合＝「本轮（execution 关联轮）＋该画师全部未定轮」。
- **全部使用点**：`:570`（入口 3）、`:578⑤②`（发布事实通知）、`:331`（⑤③ 摘要）、`:892`（`'687` 的唤醒链）；r11 断言 B2。
- **可跑断言实得**：断言脚本第四行
  `B2 {"published":["N"],"woken":[1,2,3],"oldRoundWoken":true}`
  复演 `running=[1,2,3], execution=[2,3]`，断言 `oldRoundWoken=true`。
- **五项表态**：
  1. 功能完整：R1 这类未与本次 execution 关联的旧未定轮也收到发布键并重判。
  2. 模块化：engine/gates 只返回 `publishedPages` 事实；runner 自行判各轮投影，不反向读 gates。
  3. 禁止补丁：删除了「只按 rescanRoundsOf 定轮唤醒」的窄路径，改为同一返回值驱动完整唤醒集合。
  4. 禁止虚判：`publishedPages` 有真实消费者（`runPending` 的 `excludePages`）；返回值不再被丢弃。
  5. 修改空间：改唤醒范围只改 `:570` 与 `:578⑤②` 两处引用。

## B3 · `round_id` 把非本轮的普通任务挡在认领外

- **病根行（r12）**：`:737` 的 `EXISTS` 只有 `x.round_id=T.round_id` 与 `q.status` 条件；`:574` 的 `countClaimable` 同用；同执行轮里 A 的重扫持有 A 的任务后，B 的普通任务也不能认领并被排除出档位优先。
- **权威行（现行）**：`:739` 的唯一 `isClaimable` SQL；`:576` 的 drain 门说明；`:891` 的 `'686 同轮跨画师不连坐'`。
- **唯一决策**：认领判据按**任务所属画师**判定——SQL 增加 `q.artist_id=T.artist_id`；`claimNext`、`atBoundary`、`countClaimableIncrementalTasks` 全部消费同一 `isClaimable`，不新增第二谓词或查询表。
- **全部使用点**：`:576`（drain 重扫阶段门）、`:642`（§2.5 资源边界引用）、`:739`（scheduler 唯一谓词）、`:891`（跨画师不连坐断言）。
- **可跑断言实得**：断言脚本第五行
  `B3 {"aClaimable":0,"bClaimable":1,"countClaimable":1}`
  复演 A 重扫持有、B 普通 queued，断言 `bClaimable=1`。
- **五项表态**：
  1. 功能完整：A 的任务仍被重扫独占，B 的普通任务恢复可认领与档位计数。
  2. 模块化：唯一谓词留在 scheduler，repository 只提供关联事实；drain 只读计数。
  3. 禁止补丁：不是给 B 加「特批」，而是把跨画师连坐的错误条件从根上删除。
  4. 禁止虚判：SQL 的 `q.artist_id` 是既有列；没有新增表、列或零读者分支。
  5. 修改空间：改认领口径只改 `:739` 一处，其它使用点只引用。

## B4 · 未供货装配撤掉 B04 既有执行能力

- **病根行（r12）**：`:633/:741/:754/:848` 明订无 `coverProvider` 时不构造 crawl engine，只 `queue.submit` 而不 kick → 本进程永久只接提交、不能认领和完成既有 B04 任务。
- **权威行（现行）**：`:635` 的解耦与撤出范围；`:743` 的 P2 恒注入；`:756` 的两阶段装配；`:824` 的组合根顺序；`:850` 的 F-15 撤出清单；`:892` 的 `'687 未供货仍执行既有任务'`。
- **唯一决策**：`coverProvider` 缺席只关闭封面字节获取与相似域（`pairs.cover`/`pairs.similarity`、`SIM/EXEC`、`warmAdmitted`），**`createCrawlEngine` 恒构造**、`requestDrain` 恒注入；`processRecord` 只跳过封面/相似两段，任务认领、取数、准入、完成与既有执行链保留。
- **全部使用点**：`:635`（未就位条件）、`:743`（crawl routes）、`:756`（wiring/crawl）、`:824`（§5 装配顺序）、`:850`（F-15）、`:880`（683 测试「createCrawlEngine 仍构造」）、`:892`（687 测试）。
- **可跑断言实得**：断言脚本第六行
  `B4 {"coverProvider":false,"crawlEngine":true,"queued":true,"claimed":1}`
  复演 `coverProvider=false, queued=true`，断言 `claimed=1`。
- **五项表态**：
  1. 功能完整：B06 未供货时 B04 任务仍可认领、执行并结算；M5 相似段按归属继续待 @B06。
  2. 模块化：engine 只依赖可缺席的 `pairs.cover`/`pairs.similarity`，不依赖 `coverProvider` 整体；相似域仍单向装配。
  3. 禁止补丁：删除的是「无 coverProvider 即不构造 engine」的错误前置，不是给 engine 加旁路。
  4. 禁止虚判：`pairs` 缺席是真实装配态；跳过两段有真实任务路径消费，不写不可达分支。
  5. 修改空间：以后接 B06 只填 `pairs` 两成员，engine 生命周期不变。

## B5 · DPY 初算无边界，重试算不出边界

- **病根行（r12）**：`:478–:480/:496–:502` 通用步骤能求出页 91，但重试专门分支规定失败 target 直接用原 `boundaryWorkId`；第一次没有边界就没有可复用值；`:896` 只覆盖「有边界」的账号失败。
- **权威行（现行）**：`:480` 的 `boundaryOf`；`:500` 的重试复用/现算规则；`:504` 的恢复与重试同判；`:898` 的 `'753 首次无边界重试补算'`。
- **唯一决策**：重试 target 的 `boundaryWorkId` **非空才复用**；为空则按步骤 4 同一 `boundaryOf({ anchorPostedAt, pages: pagesOf(...) })` 现算，仍无合格页才判该 target 失败；恢复与重试同判，不直接取 null。
- **全部使用点**：`:480`（边界纯函数）、`:500`（mark 展开步骤 3/4）、`:504`（失败集合重试契约）、`:898`（753 无边界变体）。
- **可跑断言实得**：断言脚本第七行
  `B5 {"anchor":200,"oldBoundary":null,"retryBoundary":91}`
  复演 `anchor=200, oldBoundary=null, pages=[{id:91,postedAt:180}]`，断言 `boundary=91`。
- **五项表态**：
  1. 功能完整：首次无边界失败后补回页 91，重试能算出边界并补算成功。
  2. 模块化：边界算法仍在 `DPY/MK:boundaryOf`；COMP 只编排调用，不复制比较。
  3. 禁止补丁：删除「失败 target 直接复用空边界」的特例，重试回到同一通用步骤。
  4. 禁止虚判：空边界是真实可达态；现算分支由真实 pages 输入驱动，不是防御性回退。
  5. 修改空间：改边界来源只改 `:480`；重试规则只改 `:500` 一处。

## B6 · 共享未完成件判据两套真值

- **病根行（r12）**：`:571` 的 (c)① 要求 F 自身 unavailable 或两端 ready 且有 undecodable；同一行的 (d) 又允许必要对任一端 unavailable；`:626` 再引用同一函数 → 同一 F 得 false/true。
- **权威行（现行）**：`:573` 的「未完成件唯一真值表」；`:573` 的 (c) 引用；(d) 仅在 `:573` 引用；`:628`（R7 表）；`:741`（gates 恢复行）；`:894` 的 `'688-04 共享谓词同真'`。
- **唯一决策**：`unfinishedWorkSettledOf(work)` 只有一张真值表——任一参与页 `pending` ⇒ false；否则任一端 `unavailable` ⇒ true；否则全部 `ready` 时仅当当前必要页对存在在案 `undecodable` 且两端页级 `ready` ⇒ true；其余 false。`(c)②` 与 `(d)` 只引用它，不再写「全部终态」或「任一端 unavailable」的第二真值。
- **全部使用点**：`:573`（cexception 资格与 (d)）、`:628`（R7 推导表）、`:741`（恢复入口职责）、`:894`（688-04 多页变体与共享谓词断言）。
- **可跑断言实得**：断言脚本第八行
  `B6 {"self":"ready","peer":"unavailable","fact":"failed","unfinishedForC":true,"unfinishedForD":true}`
  复演 `self=ready, peer=unavailable, fact=failed`，断言两分支同为 `true`。
- **五项表态**：
  1. 功能完整：同一 F 在 (c)/(d) 得同一结果，成功部分发布不再被两套真值拉扯。
  2. 模块化：判据只在 `crawl/gates.js` 内一次定义，(`c`) 与 (`d`) 只引用；不新增导出面。
  3. 禁止补丁：删除 (d) 的第二真值，而不是在 (c) 上加例外。
  4. 禁止虚判：`pending` 一票否决、`unavailable` 确定终点、`ready+undecodable` 三条件都是可达输入；无不可达分支。
  5. 修改空间：改「何谓未完成」只改 `:573` 真值表一处，R7 与恢复行只引用。

## B7 · 多画师混排无法保留全局顺序

- **病根行（r12）**：`:182–:194/:309–:317/:342–:348/:360–:366` 的 view 只取单画师 `artistId` 的唯一序列；合法混排 `[A1,B,A2] → [B,A1,A2]` 只保 A 内部相对序，无法按唯一接口产出正确混排。
- **权威行（现行）**：`:182` 的 `orderWithClusters` 入参（跨画师 entries＋簇并集）；`:220–:223` 的 `orderOf({artistIds,clustersOf})`；`:311–:316` 的完成前后全局求值；`:343–:350` 的 `orderKeys({artistIds,clustersOf})`；`:361–:368` 的 view 只消费；`:873` 的 `'676 多画师混排全局序'`。
- **唯一决策**：`orderProjection.orderKeys` 是**所选画师并集**的唯一全局序出口——一次读取全部 `artistIds` 的卡片，按同一 `compareWorks` 全序与同一 `orderWithClusters`（全部画师簇并集）产出唯一序列；单画师页等价于 `artistIds:[artistId]`。view 只把 `selected` 与 `clustersOf` 交给该出口，不按画师拼接、不二次排序；SIM/RUN 完成前后用同一 `artistIds: selectedArtistIds()` 与 `clustersOf` 求值，通知才与混合视图一致。
- **全部使用点**：`:131`（completeRound 求值）、`:182`（`orderWithClusters` 注释）、`:220–:223`（runner 合同）、`:311–:316`（完成前后）、`:343–:350`（orderKeys 权威）、`:361–:368`（view）、`:873`（676 混排断言）。
- **可跑断言实得**：断言脚本第九行
  `B7 {"before":["A1","B","A2"],"after":["B","A1","A2"],"output":["B","A1","A2"]}`
  复演混排输入，断言输出全局序等于 `after`。
- **五项表态**：
  1. 功能完整：合法混排的全局序由唯一出口产出，A 簇块与 B 卡的实际置换不被单画师比较漏报。
  2. 模块化：view 只消费 `orderProjection`；SIM/RUN 也只消费同一导出签名，不互相引用。
  3. 禁止补丁：删除单画师 `artistId` 唯一签名与 view 自排路径，不是在 view 里加合并补丁。
  4. 禁止虚判：`artistIds`/`clustersOf` 都有真实消费者（view、完成前后）；无零读者公开面。
  5. 修改空间：改全序规则只改 `:343–:350` 一处；view 与 runner 只跟着传参。

## 断言实得全文

```text
A1 {"queuedLive":5,"cursor":5,"notify":1,"forced":1}
A2 {"cursor":5,"notify":1,"pending":false,"replays":1,"reorderedView":true}
B1 {"transitions":1,"groupEvents":1,"ownPersisted":1}
B2 {"published":["N"],"woken":[1,2,3],"oldRoundWoken":true}
B3 {"aClaimable":0,"bClaimable":1,"countClaimable":1}
B4 {"coverProvider":false,"crawlEngine":true,"queued":true,"claimed":1}
B5 {"anchor":200,"oldBoundary":null,"retryBoundary":91}
B6 {"self":"ready","peer":"unavailable","fact":"failed","unfinishedForC":true,"unfinishedForD":true}
B7 {"before":["A1","B","A2"],"after":["B","A1","A2"],"output":["B","A1","A2"]}
B05M5_R11_ASSERTIONS: PASS/9
```

B05M5_REMEDIATION: DONE
