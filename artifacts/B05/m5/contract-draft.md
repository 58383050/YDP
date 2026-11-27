# B05M5 模块契约草表（从 §4 抽取，机器生成）

- 源：`artifacts/B05/m5-plan.md` §4（716—784 行）
- 模块数：64（server 39／web 8／test 16／evidence 1）
- 缺列：**导出面**、**依赖**、**来源 seq** —— 这三列是契约本体，§4 没有

## 一、模块清单（按新 C04 粗筛）

| 模块 | 类 | 并列动作数 | 粗筛 | 职责句 |
|---|---|---|---|---|
| `src/server/similarity/cluster.js` | server | 2 | — | 纯函数负责同画师页级簇构建、簇定位时间、簇块放置与全序变化判定。 |
| `src/server/similarity/pairing.js` | server | 2 | — | 纯函数负责按已完成事实制定可复用与新配对清单（`normalizePair`／`necessaryPairs`／`planPairs`）；实时封面读取已移出本模块（F-16，见下行）。 |
| `src/server/similarity/cover-state.js` | server | 1 | — | 封面现态投影：消费注入的 @B06 `factsOf` 与 `pairing.js:normalizePair` 导出签名，供 `coverStatesOfPair`（页对两端）与 `coverStatesOf`（作品级聚合）两个读面，唯一 |
| `src/server/similarity/executor.js` | server | 3 | **疑似过载** | 逐对执行、复用与落账的唯一权威，admission 与 runner 共用同一实例；completed 落账后发唯一 `pair-completed` 通知。 |
| `src/server/similarity/comparator.js` | server | 1 | — | 比较算法：`metricsOfPair` 是唯一解码/重采样点（封面字节→`varianceMin`＋`direct`＋`aligned` 度量），`decideDirect`／`decideAligned`／`comparePair` 是 |
| `src/server/similarity/repository.js` | server | 1 | — | 017 五表（round/round_page/pair/cluster/member）的唯一写者负责轮次、逐对事实、簇结果与完成序游标读面（`listCompletedRoundsAfter`）。 |
| `src/server/similarity/runner.js` | server | 2 | — | 轮次编排负责建轮/配对清单/恢复，执行环经统一 `SIM/EXEC` 逐对落账、零 pending 也复用同一构簇投影，并判定完成与全序变化。 |
| `src/server/similarity/admission.js` | server | 1 | — | 准入后发布前的相似调用与已准入页预热（`warmAdmitted`）经统一 `SIM/EXEC` 完成必要检索，只返回结果/落页对事实，不写回执与发布态。 |
| `src/server/dpy/marker.js` | server | 2 | — | 纯函数负责目标键、锚点边界定位、已看判定、按键最新决定与全账号门槛。 |
| `src/server/dpy/computation.js` | server | 1 | — | DPY 编排负责确认后的勾选集展开、逐 target 独立处理、账号结果协调与重启恢复。 |
| `src/server/dpy/repository.js` | server | 1 | — | 018 四表（computation/target/account_result/marker）的唯一写者负责 DPY 标记、计算进度与 `decision_seq` 仲裁（`latestDecisionOf`／`arbitrate`）持久 |
| `src/server/dpy/routes.js` | server | 2 | — | DPY 端点负责参数校验、确认门槛与逐 target 成败返回。 |
| `src/server/db/migrations/017_similarity.sql` | server | 1 | — | 迁移负责相似轮次（含 `completedSeq` 完成序列）、簇、成员与逐对完成事实的结构。 |
| `src/server/db/migrations/018_dpy.sql` | server | 1 | — | 迁移负责 DPY 标记与计算进度的结构。 |
| `src/server/db/migrations/019_rescan_origin.sql` | server | 1 | — | 迁移负责给 `rescan_queue` 增列 `origin_round_id`（提交时画师最新登记任务所属轮；NULL＝无登记活动），并创建 `rescan_execution_round(rescan_id, round_id, PR |
| `src/server/crawl/engine.js` | server | 2 | — | 抓取任务执行循环：负责 `executeTask` 单任务进度游标与失败落账、`runTasks` 单 pass 普通源认领；不含逐记录流水线、drain 门与重扫执行（预估 8,500 B，F-01 功能预拆）。 |
| `src/server/crawl/task-steps.js` | server | 1 | — | 单记录流水线与收尾步骤：准入→候选→尺寸→封面→相似回执、`afterTask` 全轮 guard 与 §2.4⑤①② 通知调用点；M5 只在此追加 `gates.advancePartialRelease` 三个调用点与 `markSca |
| `src/server/crawl/drain.js` | server | 1 | — | 唯一 drain 门：`requestDrain()` 串行化所有 kick（P1—P4）、启动链前导 await、链内一次 `setImmediate` 自动续跑；只经注入的 `runTasks` 执行单 pass，不持业务事实（预估 3 |
| `src/server/crawl/rescan-execution.js` | server | 2 | — | 重扫队列执行编排：入口 failed 快照、`promoteFailedRescan({snapshot,skipIds})`、`claimNextRescan`、`executeRescanEntry` 与 `ensureTask({.. |
| `src/server/crawl/scheduler.js` | server | 3 | **疑似过载** | `ensureTask` 仅 pass-through 委托 `crawl/repository.ensureTask`；不再自持 find/create，任务与执行关联的唯一写点为 repository；`claimNext` 与 `at |
| `src/server/crawl/gates.js` | server | 3 | **疑似过载** | 门槛与统一入流唯一权威；M5 追加 `advancePartialRelease`（四入口及 `markScanComplete`／`applySimilarity` 唯一前提 `partialReleaseEligible({ round |
| `src/server/crawl/gates.js` | server | 2 | — | `recoverPartialRelease()`＝入口 4：启动时对全部未关轮的待发布集合（candidate ∪ gate_pending，`listWorksByState`/`pendingSet` 同一查询）按 (round_id |
| `src/server/crawl/repository.js` | server | 3 | **疑似过载** | 010/013/015/019 表唯一写者兼跨域只读查询面；M5 追加画师维度只读查询（`latestTaskRoundForArtist` 轮身份、`roundHasUnsettledTasksForArtist`／`countPendi |
| `src/server/crawl/routes.js` | server | 2 | — | `POST /api/crawl/rescan` 端点：只做入参校验与 `queue.submit`，提交成功后调用组合根注入的 `requestDrain`（P2 kick；fire-and-forget，异常不改变已持久排队事实）；`r |
| `src/server/crawl/queue.js` | server | 0 | — | 重扫队列的提交与重启恢复（`submit` 合并同画师 queued/running、`recover` 把 running／failed_retryable 回 queued、done 不回置）；不执行、不认领；恢复后由 P1 的 `re |
| `src/server/crawl/port-observation-repository.js` | server | 0 | — | 215—247 端口观测行（追加/翻转/查询/每口聚合）的唯一读写面，组合进主仓库读面，不持产品逻辑。 |
| `src/server/artist-panel/stream.js` | server | 1 | — | 事件流在既有 SSE 上新增 `waterfall-changed` 事件类。 |
| `src/server/waterfall/routes.js` | server | 3 | **疑似过载** | 瀑布流路由在既有入口后追加相似轮次只读查询并触发进入即启动；`POST /api/waterfall/refresh` **恒执行既有 viewId 视图刷新并返回 200/视图结果**；body `intent` 显式区分触发意图（缺省  |
| `src/server/waterfall/foundation.js` | server | 1 | — | 瀑布流基础：只构造 WF/REPO 与 WF/ORDER，先于相似域与 view 输出 `{ repository, orderProjection }`，不装配相似域。 |
| `src/server/waterfall/order.js` | server | 1 | — | 瀑布流可见全序的唯一实现：生成展示来源、调既有三项筛选、compareWorks 全序与簇块放置，导出 orderKeys 供 view 与 SIM/RUN 共用；不读相似域/017 内部表。 |
| `src/server/waterfall/domain.js` | server | 1 | — | 瀑布流域视图装配：接收 foundation（repository/orderProjection）与相似域只读面（markers 已由 foundation 的 orderProjection 持有），构造唯一 view；不另建第二个 W |
| `src/server/waterfall/view.js` | server | 2 | — | 视图编排只做读卡片行与按可见全序装配 payload（顺序全由 orderProjection.orderKeys 给出，本文件不筛选、不排序）；view 不向 runner 提供排序键、runner 不 import view。 |
| `src/server/waterfall/filter.js` | server | 1 | — | 筛选编排负责黑名单之外的 DPY 边界段（`applyBoundary` 只调 `DPY/MK:seenStateOf` 导出函数、不读 dpy 表）与补回突破谓词（756）；尺寸等硬准入仍只读复用 B02 准入。 |
| `src/server/waterfall/repository.js` | server | 0 | — | 读模型仓库在既有已发布集合上补按画师/平台的页日期事实与补扫恢复事实只读面（不复制准入/发布判定）。 |
| `src/server/http/routes.js` | server | 1 | — | 路由装配负责把相似轮次只读查询与 DPY 端点挂到既有路由表，并转交已装配域。 |
| `src/server/main.js` | server | 2 | — | 进程启动与组合根入口：打开 DB、按序调用 `wiring/similarity.js#createDpyFoundation`→`wiring/crawl.js#createCrawlFoundation`→`waterfall/foun |
| `src/server/wiring/crawl.js` | server | 2 | — | 抓取域两阶段装配（F-10）：`createCrawlFoundation` 构造 crawl repository/rounds 与 M5 只读导出；`createCrawlEngine` 接收可为空的 `pairs.similarity |
| `src/server/wiring/similarity.js` | server | 3 | **疑似过载** | 相似/DPY 域装配（F-13）两阶段：`createDpyFoundation({db,clock})` 先构造 018 repository（供 markers 注入）；`createSimilarityDomain` 消费 crawl |
| `src/server/wiring/http.js` | server | 1 | — | HTTP 装配：组装 services/routes/handler 并挂既有路由与已装配域，不持业务判定（预估 3,500 B）。 |
| `src/web/main.js` | web | 1 | — | 根实例负责创建并持有唯一 `similarity-session`（应用会话）与把既有 SSE 的 `waterfall-changed` 载荷交给唯一事件分发入口。 |
| `src/web/waterfall/similarity-session.js` | web | 1 | — | 会话级唯一 SSE 订阅与完成消费门：一条 EventSource 订阅＋selection 基线订阅、flush 串行、游标推进、刷新失败待重放、applied 分发与 notify（不存轮状态、不重放轮事实）。 |
| `src/web/waterfall/waterfall-api.js` | web | 1 | — | 前端 API 模块负责相似轮次/跨断线补取与 DPY 标记的本地 fetch 封装。 |
| `src/web/waterfall/similarity-model.js` | web | 2 | — | 纯函数负责相似轮次 URL、游标键/读写与画师范围判定（不持游标、不判完成、不存轮状态）。 |
| `src/web/waterfall/dpy-model.js` | web | 1 | — | 纯函数负责从卡片事实推导 DPY 锚点（作品身份）。 |
| `src/web/waterfall/DpyConfirmDialog.vue` | web | 1 | — | 模态负责 DPY 标记的用户显式确认、逐 target 结果展示与失败集合重试入口（F-08），无撤销项。 |
| `src/web/waterfall/CardContextMenu.vue` | web | 1 | — | 右键菜单在既有外链项后新增 DPY 标记项。 |
| `src/web/waterfall/WaterfallPage.vue` | web | 5 | **疑似过载** | 瀑布流宿主负责装配 DPY 确认、mount 时经 session 补取/订阅 applied 并执行「刷新＋重锚＋回顶」；reordered 只透传通知文本；不持游标/SSE 订阅；施工前置预拆（F-15）——DPY 确认装配先拆 `dp |
| `tests/unit/similarity/cluster.test.js` | test | 1 | — | 单测负责页级簇构建、定位时间、块放置与全序变化纯函数。 |
| `tests/unit/similarity/pairing.test.js` | test | 1 | — | 单测负责配对清单与跨轮复用纯函数。 |
| `tests/unit/similarity/comparator.test.js` | test | 1 | — | 单测负责 `decideDirect`／`decideAligned` 逐门阈值内/外、旧实现输出对比、度量确定性与「无用户阈值入口」。 |
| `artifacts/B05/m5/comparator-vectors.json` | evidence | 3 | **疑似过载** | 度量层固定向量与期望判定（direct 五门成对、aligned 三门成对、串接例）；期望由 `legacy-similarity-spec.md` 逐门推导，非新实现输出；供 `'681 旧实现输出对比'` 读取。 |
| `tests/unit/similarity/comparator.fixtures.json` | test | 0 | — | 可选补充回归样例集（label/provenance、`canonicalSha256` 冻结）；规则层判据＝§6 681 五条＋旧实现输出对比，本文件不作唯一判据。 |
| `tests/unit/similarity/comparator.constants.test.js` | test | 1 | — | 单测负责 `CONSTANTS` 与 `legacy-similarity-constants.json` 逐键严格相等（键集合、数值、比较方向）。 |
| `tests/unit/dpy/marker.test.js` | test | 2 | — | 单测负责目标键、边界定位、已看判定、最新决定与全账号门槛纯函数。 |
| `tests/unit/waterfall/similarity-model.test.js` | test | 1 | — | 单测负责相似轮次 URL、游标键/单调推进与画师范围纯函数。 |
| `tests/unit/waterfall/dpy-model.test.js` | test | 1 | — | 单测负责卡片锚点推导纯函数。 |
| `tests/integration/similarity/round.test.js` | test | 2 | — | 集成负责真库轮次、配对复用、完成信号、封面就绪再入、重排判定、资源让位与重启恢复链。 |
| `tests/integration/similarity/admission.test.js` | test | 1 | — | 集成负责准入后发布前的相似接缝与已准入预热（空 `releaseSet`→回执→发布；F-02）。 |
| `tests/integration/waterfall/cluster-order.test.js` | test | 1 | — | 集成负责真实 view 的页级簇排序与「新轮运行中仍用上一完成轮簇」。 |
| `tests/integration/waterfall/dpy-filter.test.js` | test | 1 | — | 集成负责真实 view/HTTP 的 DPY 边界筛选、补回突破与不破尺寸准入。 |
| `tests/integration/dpy/mark.test.js` | test | 1 | — | 集成负责真库 DPY 确认展开、独立成败、最新决定协调与重启恢复链。 |
| `tests/integration/crawl/rescan-partial-release.test.js` | test | 1 | — | 集成负责重扫扫描取尽后的成功项先入流、失败项继续重试与整轮未完成分离（F-12）。 |
| `tests/e2e/waterfall/cluster.spec.js` | test | 2 | — | e2e 负责簇默认展开、无组别标记、完成只消费一次与普通更新保位。 |
| `tests/e2e/waterfall/dpy.spec.js` | test | 1 | — | e2e 负责右键、确认（只提交锚点）、不即时过滤与不误报完成。 |

## 二、疑似过载（并列动作 ≥3，共 8 个，需人工共灭性复核）

### `src/web/waterfall/WaterfallPage.vue`（5 段）
- 瀑布流宿主负责装配 DPY 确认
- mount 时经 session 补取/订阅 applied 并执行「刷新＋重锚＋回顶」
- 不持游标/SSE 订阅
- 施工前置预拆——DPY 确认装配先拆 `dpy-confirm.js`
- 会话订阅经 `similarity-session.js`，再动宿主文件。

### `src/server/similarity/executor.js`（3 段）
- 逐对执行
- 复用与落账的唯一权威，admission 与 runner 共用同一实例
- completed 落账后发唯一 `pair-completed` 通知。

### `src/server/crawl/scheduler.js`（3 段）
- 不再自持 find/create，任务与执行关联的唯一写点为 repository
- 不抢占不执行，交给 executeRescanEntry 唯一执行
- 被重扫持有的 queued T 不计入，不新增第二谓词或查询表

### `src/server/crawl/gates.js`（3 段）
- M5 追加 `advancePartialRelease`＋页对两端现态读面＝组合根注入的 `coverStatesOfPair(pair)`＋`SIM/REPO:listPairFailures({ workIds, necessaryPairs })`，gates 不 import similarity／B06 内部，判据见 :566），与【可发布行】同函数同输入
- 不导出），按画师域判定＋既有 `markScanComplete`/`applySimilarity` 编排——两函数增可选画师维度参数供推进路径按 (roundId, artistId) 行级收敛，无重扫前提的组保持既有全轮行为，有未终态重扫的组按同一 `partialReleaseEligible` 停在 candidate/gate_pending 且不发布
- 发布判定仍唯一归 applySimilarity，不建第二发布器），不改 `closeIfIdle` 语义。

### `src/server/crawl/repository.js`（3 段）
- M5 追加画师维度只读查询
- `ensureTask({...,rescanId})` 执行轮关联写点
- 余 181 B——施工前按功能边界把 port_observation 段同批拆至 `port-observation-repository.js`，拆分与追加同批完成

### `src/server/waterfall/routes.js`（3 段）
- 瀑布流路由在既有入口后追加相似轮次只读查询并触发进入即启动
- `POST /api/waterfall/refresh` **恒执行既有 viewId 视图刷新并返回 200/视图结果**
- body `intent` 显式区分触发意图，仅当 `intent==='manual'` 且组合根注入 `submitCacheRescan(artistIds)`才在返回前追加勾选画师缓存补扫并 kick `requestDrain`。

### `src/server/wiring/similarity.js`（3 段）
- 相似/DPY 域装配两阶段：`createDpyFoundation({db,clock})` 先构造 018 repository
- `createSimilarityDomain` 消费 crawl/waterfall/dpy foundation，组装 `relatedRoundOf`／`roundSettledOf`，构造 017 repository
- 只订阅一次 `executor.subscribePairCompleted` 与 `coverProvider.subscribeCoverSettled`。

### `artifacts/B05/m5/comparator-vectors.json`（3 段）
- 度量层固定向量与期望判定
- 期望由 `legacy-similarity-spec.md` 逐门推导，非新实现输出
- 供 `'681 旧实现输出对比'` 读取。
