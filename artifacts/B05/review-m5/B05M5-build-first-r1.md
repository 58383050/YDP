# B05 M5 施工 · 一审（全量）r1

- 审核对象：B05 M5 施工交付（30 seq：675—689、751—761、1041、1068；124/125 契约标 notApplicable）。
- 交付声明：`artifacts/B05/m5/build/report.md`；归属快照：`artifacts/B05/m5/build/contract-snapshot.json`；契约（仅索引）：`artifacts/B05/m5/contract/`；实现与用例：`src/`、`tests/`。
- 审核方式：只读取证；自行复跑 gate、逐 seq 读用例体、逐模块读导出面与全部调用方、对可疑实现用 `:memory:` SQLite 实测。允许写本文件，未改源码、未提交、未使用 `--no-verify`。

## §1 结论

**FAIL 13。**

gate 全绿（`node --test` 0 fail、体积 count=0、四校验器 PASS；归属快照 28/30），但 gate 只证明「现有断言没失败」，不证明「本批规则已落地」：

- 三个可复现的功能缺陷：新图与多张旧图的必要配对被静默丢弃（R1-B01）；多簇持久化只剩最后一簇（R1-B03）；`runPending` 把已完成轮反复重完成、`completedSeq` 递增并重复发完成通知（R1-B02）。
- 两条生产链未接：681 的比较器在 `src/` 零消费者，生产注入的是 `coverProvider.comparePair`（R1-B04）；DPY 编排在组合根是 `null`，`POST /api/waterfall/dpy/mark` 实测抛 `TypeError`，方案要求的 503 类型化分支不可达（R1-B05）。
- 证据问题：677 的断言落在 GM-033/034 上，GM-032 无任何可运行证据（R1-B10）；三条新 e2e 依赖 `src/` 不存在的钩子、必然失败（R1-B11）；`round.test.js:53` 是 `assert.ok(true)` 空测试（R1-B12）。

## §2 seq 逐条表

| seq | 用例文件 | 断言要点（读用例体） | 实现落点（文件:行） | 判定 |
|---|---|---|---|---|
| 675 | `tests/unit/web/675-artist-scope.test.js`（2 条） | 跨画师配对事实不并簇；pending 两端均在本画师；executor 同画师落账并通知 | `src/server/similarity/cluster.js:10`、`pairing.js:48`、`executor.js:4` | 合格 |
| 676 | `tests/unit/similarity/676-cluster-pages.test.js` | 同 workId 不同 pageKey 由配对事实并入一簇、anchor＝首成员 | `cluster.js:10-52` | 合格（仅聚合；「排序优先于同 PID 多页连续」未断言，见 O-01） |
| 677 | `tests/unit/similarity/677-cluster-time.test.js` | `clusterTime` 只取 qualifiedNew 的最大 postedAt，旧图更晚也不拖簇 | `cluster.js:60` | **不合格**：GM-032「默认展开」无任何断言（R1-B10） |
| 678 | `tests/unit/similarity/678-cluster-old-only.test.js` | 合格新图无日期→null，旧图日期不顶替 | `cluster.js:60` | 合格 |
| 679 | `tests/unit/similarity/679-cluster-visibility.test.js` | 单成员簇按时间插到非簇序列中间 | `cluster.js:68-111` | 合格（「多个取最新」只在 677 测，见 O-02） |
| 680 | `tests/unit/similarity/680-cluster-order.test.js` | 两个单成员簇各自落位 | `cluster.js:68-111` | 部分合格：自动落位合格；GM-070 负向义务无断言（O-03） |
| 681 | `tests/unit/web/681-comparator-constants.test.js`、`681-comparator-vectors.test.js` | 常量树与机读常量逐键相等；18 条向量逐条 `comparePair` | `comparator.js:9,212` | **不合格**：算法只在测试中跑，生产未注入（R1-B04） |
| 682 | `tests/unit/similarity/682-cluster-e2e.test.js` | 簇对象无 `badge`/`group` 字段 | `cluster.js:46-52` | 合格（e2e 引用无效，见 R1-B11） |
| 683 | `tests/unit/similarity/683-runner-null.test.js` | `coverProvider=null` → runner/admission 均 null | `src/server/wiring/similarity.js:24` | 合格（partial @B06） |
| 684 | `tests/unit/similarity/684-round-complete.test.js` | `completeRound` 后 status=completed、completedSeq>0 | `repository.js:246` | 合格（partial @B06；生产受 R1-B02/B08 影响） |
| 685 | `tests/unit/similarity/685-pair-reuse.test.js` | 已完成对进 `reused`、`pending=[]` | `pairing.js:75-95` | **不合格**：只放一对故偶然绿；1 新×2 旧实测丢对（R1-B01） |
| 686 | `tests/unit/similarity/686-round-admission.test.js` | `startRound` 即 running，latest roundId 一致 | `repository.js:39` | 合格（partial @B06；生产受 R1-B02/B08 影响） |
| 687 | `tests/unit/similarity/687-round-resume.test.js` | `runner.resume` 存在、不抛错、轮仍 running | `runner.js:116-121` | 合格（partial @B06；断言偏弱，O-07） |
| 688 | `tests/unit/similarity/688-order-change.test.js` | `orderChanged` 成员数变化也算变化 | `cluster.js:113` | **不合格**：helper 在 src 零调用；GM-319 未测（R1-B09） |
| 689 | `tests/unit/similarity/689-round-reorder.test.js` | 一次 notify、payload 含 completedSeq/roundId | `similarity-session.js:75-89` | 合格（partial @B08；未断言 reordered 两态，O-04） |
| 751 | `tests/unit/dpy/751-marker-boundary.test.js` | 无早于锚点的页→null；同日=seen；无日期=not-seen | `src/server/dpy/marker.js:7-17` | 合格 |
| 752 | `tests/unit/web/752-dpy-model.test.js` | 仅正整数 workId 产生锚点；小数/字符串/负数→null | `dpy-model.js:3`、`CardContextMenu.vue:73` | **不合格**：右键链无可用证据；生产端点不可达（R1-B05/B11） |
| 753 | `tests/unit/dpy/753-mark-targets.test.js` | 逐 target/账号落账；P 部分失败、Y 完成、不回滚 | `dpy/computation.js:25-83` | **不合格**：仅测试注入可用，生产 `dpyComputation=null`（R1-B05） |
| 754 | `tests/unit/dpy/754-confirm-gate.test.js` | confirmed!==true→400 且 computation/target 零行 | `dpy/routes.js:15`、`computation.js:26` | 合格（门禁路由可达；成功路不可达见 R1-B05） |
| 755 | `tests/unit/dpy/755-marker-filter.test.js`、`tests/unit/crawl/755-rescan-origin.test.js` | 同日已看隐藏、边界作品保留；rescan 三条件查询 | `waterfall/filter.js:55`、`artist-round-repository.js:20` | 合格（视图筛选段；补扫段 @B06） |
| 756 | `tests/unit/dpy/756-recovery-break.test.js` | 无谓词不筛选且返回新数组 | `waterfall/filter.js:47-53` | 合格（核心突破语义由 `tests/unit/waterfall/boundary-filter.test.js:34,54` 覆盖，见 O-06） |
| 757 | `tests/unit/dpy/757-no-refresh.test.js` | mark 期间 `buildView` 0 次 | `dpy/computation.js:25-83` | **不合格**：测试用注入的 computation；生产 mark 直接 TypeError（R1-B05） |
| 758 | `tests/unit/dpy/758-resume-arbitration.test.js` | mark 后 resume 不抛错、`listRecoverable()=[]` | `dpy/computation.js:86` | **不合格**：未造 running target，resume 空实现也绿；且 `resume` 在 src 无调用方（R1-B07） |
| 759 | `tests/unit/dpy/759-newer-wins.test.js` | `applyingSeq>=latestSeq` 才 apply | `marker.js:19-21`、`repository.js:84` | **不合格**：纯函数本身合格，但重试路径自造更大 seq、旧计算覆盖新决定（R1-B06） |
| 760 | `tests/unit/dpy/760-account-gate.test.js` | 单账号/缺 `ok` 均判失败 | `marker.js:23-25` | 部分合格（分组语义由 753/集成覆盖，O-05；生产不可达见 R1-B05） |
| 761 | `tests/unit/dpy/761-platform-complete.test.js` | 同平台缺一账号成功→不落 marker | `computation.js:56-70`、`marker.js:23` | **不合格**：仅测试注入可用（R1-B05） |
| 1041 | `tests/unit/waterfall/1041-complete-once.test.js` | 两次 flush 只 notify/applied 各一次 | `similarity-session.js:75-92` | 合格（partial @B08） |
| 1068 | `tests/unit/waterfall/1068-out-of-scope.test.js` | 无关画师不消费、不 GET | `similarity-session.js:94-97` | 合格（partial @B08） |
| 124 | — | 契约 notApplicable | 不适用 | **不涉及**：原件 G-CAND-131 是「V5 专属代码不进入当前核心交接」的交接范围规则；`src/` 无 V5 文件（`sources/frozen` 仅授权原件） |
| 125 | — | 契约 notApplicable | 不适用 | **不涉及**：原件 G-CAND-132 只约束交接包「仅 V5 专属文件不交接」，非新功能；包完整性由 `核查R275.py` 管 |

## §3 gate 实测（自行复跑，不采信报告数字）

| 检查 | 命令 | 末行/结果原文 |
|---|---|---|
| 全量单测 | `node --test` | `ℹ tests 1098` / `ℹ pass 1097` / `ℹ fail 0` / `ℹ skipped 1` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' -and $_.Length -gt 20000 }` | 无输出，count=0 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1` → `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1072`（ZERO_READER 0 / TEST_ONLY 90） |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0 out=artifacts/B05/m5/build/contract-snapshot.json`（missing 124,125） |

追加实测（只读，`:memory:`）：

1. `planPairs`（1 新 × 2 旧，其一已完成）→ `pending= []`、`reused=1`，1↔3 未进入 pending。
2. 同 round 连续 `saveCluster` 两簇 → `listClusters(round).length = 1`（只剩最后一簇）。
3. 同 artist 连续两次 `runPending` → 第一次后 `completedSeq=1`，第二次后 `completedSeq=2`，`similarity-complete` 多出一次。
4. `createDpyRoutes({computation:null})` 以 `{confirmed:true}` 调用 → `TypeError: Cannot read properties of null (reading 'mark')`（非 503）。
5. DPY 重试：C1 `seq=1` partial → C2 `seq=2` 新决定 → 重试 C1 得 `seq=3` 并写入 marker，覆盖 C2。

## §4 模块化四子条逐模块

### 4.1 依赖接口不依赖实现

- M5 新增/改动文件的 import 面全部指向导出符号，无 `../x/internal` 类深路径；跨域静态边只有 `waterfall/order.js:3 → similarity/cluster.js#orderWithClusters`、`waterfall/filter.js:2 → dpy/marker.js#seenStateOf`，两者均为导出函数。
- 消费方未读写对方内部字段：`view.js` 只经注入的 `similarity.getLatestCompletedRound/listClusters`；`wiring/similarity.js:35-36` 读 `waterfallFoundation.repository.artistOf`／`orderProjection.orderKeys` 属组合根装配职责。
- 唯一异类是 `src/server/similarity/comparator.js`：`rg "similarity/comparator"` 只命中 tests，src 零消费者，属「模块存在但接口无生产接入」（R1-B04），不是深引用。

### 4.2 单一职责（移走该问题，哪些输出一起失效）

| 模块 | 承载的问题 | 移走后的失效面 | 判定 |
|---|---|---|---|
| `similarity/cluster.js` | 把同画师页级配对事实组织成连续可排序簇 | `buildClusters`/`clusterTime`/`orderWithClusters` 失效；`orderChanged` 不失效（且 src 无调用方） | **不共灭**：序号变化判定是可分离问题（R1-B09） |
| `similarity/pairing.js` | 页对计划与跨轮复用 | 三个导出全部失效 | 通过 |
| `similarity/executor.js` | 逐对执行并落账 | `ensure`/`subscribePairCompleted` 失效 | 通过 |
| `similarity/admission.js` | 发布前必要对枚举与预热 | `warmAdmitted`/`similarity` 失效；`runNecessaryPairs` 恒真返回是死判定 | 结构通过，判定违规（R1-B13） |
| `similarity/comparator.js` | 解码度量与固定阈值判定 | 全部导出失效 | 通过（但生产无消费者，R1-B04） |
| `similarity/repository.js` | 相似域持久化事实 | 全部导出失效 | 通过 |
| `similarity/runner.js` | 轮次编排与完成信号 | 全部导出失效 | 通过（R1-B02/B08/O-08） |
| `dpy/marker.js` | DPY 纯判定 | 全部导出失效 | 通过 |
| `dpy/computation.js` | 确认后的 DPY 编排 | `mark`/`resume` 失效 | 通过 |
| `dpy/repository.js` | DPY 持久化、仲裁与 marker 唯一写点 | 全部导出失效 | 通过 |
| `waterfall/order.js` | 产出可见全序（过滤+排序+簇块） | `orderKeys` 失效 | 通过 |
| `waterfall/view.js` | 读模型/冻结/定位 | `buildView`/`seekPage`/`locateRevealTarget` 失效 | 通过（fallback 排序见 O-10） |
| `web/waterfall/similarity-session.js` | 完成事实一次消费与刷新协调 | `consume`/`notify`/`flush` 失效；`advanceCursor` 无调用 | 结构通过（O-09） |
| `web/waterfall/dpy-model.js`、`DpyAction.vue`、`DpyConfirmDialog.vue` | 锚点提取/动作/确认框 | 各自单一输出 | 通过 |
| `src/server/main.js` | 组合根装配 | 服务器、路由、启动链等全部失效 | 组合根天然多输出；M5 新增装配仍内联（O-12） |

### 4.3 组合优先于继承

- `rg -n "extends" src/server/similarity src/server/dpy src/server/waterfall src/web/waterfall src/server/crawl/artist-round-repository.js` → 0 命中。通过。

### 4.4 状态纪律

- 代码内 `@state-holder` 登记 0 条；`contract-snapshot.json` 的 `stateHolders` 为 `[]`，两者一致。
- M5 目录内未发现模块级 `let`/`var`/模块级可变容器（`new Map/Set` 均在闭包或函数内）；`similarity-session.js` 的游标/待办集合是每次 `createSimilaritySession` 的实例闭包态，不是模块级全局。通过。
- 附注：`contract/index.json` 手写列了 8 个 stateHolders（含已不存在的 `drain.js`），与代码/快照不一致；按裁定该表只作索引、不作判据，但建议重生成以免误导（O-15）。

### 4.5 报告「6 条契约路径不另立」逐条判

| 契约路径 | 判定 | 依据 |
|---|---|---|
| `crawl/drain` | **自述不符** | `requestDrain` 全仓 0 命中，并非「既有内联实现」；686 的串行 drain/后台续跑未落地，且 @B06 归属可疑（GM-303 是 crawl 侧，非封面供货，O-13） |
| `crawl/task-steps` | 合规 | `processRecord`/`afterTask` 内联 `engine.js:43,168`，无 seq 义务，不新增公开面 |
| `crawl/rescan-execution` | 合规 | `enqueueRescan`/`executeRescanEntry` 内联 `engine.js:196,207`，属 @B04 既有 |
| `wiring/crawl` | 合规 | 组合根职责，`main.js` 内联；未新增无调用方公开面（但 main.js 体积/职责见 O-12） |
| `wiring/http` | 合规 | `main.js` + `http/routes.js:112` 内联同职责 |
| `web/dpy-confirm` | 合规 | `DpyAction.vue` + `DpyConfirmDialog.vue` 已把确认/展开从 `WaterfallPage.vue` 拆出并真实接线 |

## §5 阻断清单

R1-B01 | seq 685（GM-302）· `src/server/similarity/pairing.js:83-84` | 违反第 1 项「本批负责的每条规则都落地，且落地有可运行证据」 | 已完成对过滤把 fact 与自身比较（`pairKeyOf(pageIdOf(row), pageIdOf(row))`），未用 `row.peerWorkId/peerPageKey`。实测 cards=[1\|p0 新、2\|p0 旧、3\|p0 旧]，仅 1↔2 completed → `pending=[]`，1↔3 被静默丢弃；685 只放一对，故偶然绿。 | 按规范化后的两端点比较；补「1 新 × 2 旧，其一已完成」用例，断言 pending 含未完成对。
R1-B02 | seq 684/686/689/1041（GM-301/320）· `src/server/similarity/runner.js:65-70,74`、`repository.js:137` | 违反第 1 项「每条规则都落地」/第 3 项「同一业务规则只有一个权威实现」 | `runPending` 遍历 `listRoundsByArtist` 的全部轮次且 `runRound` 不检查 `round.status`；`completedPairs` 参数未使用。实测同一 artist 连续两次 `runPending`：`completedSeq` 1→2，`similarity-complete` 再发一次。生产上每次 pairCompleted 都触发该路径，会反复重完成历史轮。 | 只处理 running 轮（或本次相关轮），完成幂等；补「第二次 runPending 不推进 completedSeq、不重复发事件」用例。
R1-B03 | seq 676/679/680（GM-031/034/070）· `src/server/similarity/repository.js:228-233`、`runner.js:34,96` | 违反第 1 项「每条规则落地」 | `saveCluster` 每次先 DELETE 本 round 全部簇/成员再插一个；runner 对 `buildClusters` 结果逐簇调用。实测同 round 保存 2 簇后 `listClusters=1`（只剩最后一簇）；多簇落位在生产持久层不存在。 | 改为整轮一次替换（`saveClusters(roundId, clusters)`）或循环外只清理一次；补 repository 级多簇用例，不只测 `orderWithClusters` 内存结果。
R1-B04 | seq 681（GM-085）· `src/server/wiring/similarity.js:27-28`、`src/server/similarity/comparator.js:212` | 违反第 1 项「落地有可运行证据」/第 3 项「同一业务规则只有一个权威实现」 | `comparator.js` 在 `src/` 零 import（仅 tests 引用）；executor 的 `metricsOfPair/comparePair` 取自 `coverProvider`。方案 §2.1（`artifacts/B05/m5-plan.md:134`）明确生产实现＝`SIM/CMP comparator.js` 由组合根注入。当前 681 算法只在单测中跑，生产不可达或由 B06 另供一份比较实现。 | 组合根 import `comparator.js` 并注入两个函数；`coverProvider` 只供 `factsOf/coverOf/admittedPagesOf`；补一条经组合根的注入断言。
R1-B05 | seq 752/753/757/758/759/760/761（GM-040/045/121/122/123/184/185）· `src/server/main.js:290`、`src/server/http/routes.js:112` | 违反第 1 项「每条规则落地」/第 4 项「不写不可达分支」 | 生产组合根 `services.dpyComputation=null`；`createDpyRoutes({computation:null})` 在 confirmed=true 时实测抛 `TypeError`，不是方案 §2.3/R7-03 要求的 503 `dpy_account_provider_unavailable`。`computation.js:27` 的 503 分支因此不可达，DPY 编排在 src 中从未构造。 | 组合根构造可返回 503 的 computation（或路由先判提供方）；补真实路由入口 + provider=null 断言 503 且 computation/target/账号结果/marker 零落账的集成用例。
R1-B06 | seq 759（GM-123）· `src/server/dpy/computation.js:46-52`、`repository.js:15-20` | 违反第 1 项「每条规则落地」/第 3 项「同一业务规则只有一个权威实现」 | 重试路径调用 `startComputation` 时未传 `retryOf`，`decisionSeq` 取 `MAX+1` 而非继承源决定；repository 的 `retryOf` 继承分支在 src 零调用。实测 C1 seq=1 partial → C2 seq=2 新决定 → 重试 C1 得 seq=3 并 apply，覆盖 C2 的 marker：旧计算覆盖新决定。 | 重试调用传 `retryOf` 继承源 `decision_seq`；补「C1 失败→C2 新决定→重试 C1 不得覆盖 C2」用例。
R1-B07 | seq 758（GM-122）· `src/server/dpy/computation.js:86` | 违反第 1 项「落地有可运行证据」/第 4 项「不放无调用方的公开面」 | `computation.resume` 在 src 零调用（`rg "\.resume\("` 仅定义）；启动链只调 `crawlStartup.register`。758 的 seq 用例先 mark 到全部 completed 再 resume，未构造 running target，`listRecoverable()=[]` 在 resume 为空实现时同样成立。 | 启动链在提供方就位时调用 resume；seq 用例先造 running target，再断言仲裁/终态。
R1-B08 | seq 684/686（GM-301/319）· `src/server/wiring/similarity.js:37-42`、`src/server/crawl/repository.js:72` | 违反第 1 项「每条规则落地」 | 方案（`artifacts/B05/m5-plan.md:123-124`）要求 artist 维三条件并「不用全轮计数」；实现用 `crawlRepo.countPendingWorks(crawlRoundId)` 全轮计数。同一 crawl 轮内其他画师的待发布作品会阻止本画师相似轮完成。 | 改用 `countPendingWorksForArtist(roundId, artistId)`；补「同轮他画师有待发布作品时本画师仍可完成」用例。
R1-B09 | seq 688（GM-319）· `src/server/similarity/cluster.js:113`、`runner.js:3,60` | 违反第 3 项「同一业务规则只有一个权威实现」/第 4 项「不放无调用方的公开面」 | `orderChanged` 仅被测试引用，src 零调用；runner 用 `JSON.stringify(entries)` 比较，且 `orderOf` 返回 entry 对象而 `orderChanged` 期望 key 串，二者不是同一表示。`runner.js:3` 注释仍写「完成＝orderChanged(...)」，与代码不符。688 只测这个未使用 helper，未测 GM-319 的「期间不即时移动/完成统一重排/不保锚点」。 | 统一 `orderOf` 的键投影，让 reordered 判定只走 `orderChanged`；删旧表示与注释；补一条经 runner 的 reordered 断言。
R1-B10 | seq 677（GM-032）· `tests/unit/similarity/677-cluster-time.test.js` | 违反第 1 项「每条规则落地有可运行证据」 | 677 的断言是 `clusterTime`（只取合格新图最新日期，属 GM-033/034）；GM-032「相似簇在瀑布流中默认展开，不必额外点击展开」全仓无任何断言。 | 在 677 或独立用例断言簇渲染为默认展开的连续卡片（无折叠控件/初始可见），或修正 seq 映射后补 GM-032 证据。
R1-B11 | seq 682/752/683 证据 · `tests/e2e/waterfall/cluster.spec.js:8`、`dpy.spec.js:8`、`admission.spec.js:8`（`report.md:81` 以三者作综合断言） | 违反第 1 项「可运行证据」 | 三条新 e2e 依赖的钩子在 src 全不存在：`data-cluster`（仅 spec 出现）、`data-testid="context-menu"`（CardContextMenu 无此 testid）、`window.__similarityStartedCalls`（全仓仅 spec 出现）。三条 spec 必然失败；`node --test` 不含 `.spec.js`，gate 绿掩盖了这一点。 | 要么在 src 落对应可观测钩子并实跑 `npm run test:e2e`，要么删除/改写为可运行断言；不得以不可运行文件充当证据。
R1-B12 | seq 683 证据 · `tests/integration/similarity/round.test.js:53` | 违反第 1 项「可运行证据」 | 名为「683 未就位不构造相似域：coverProvider=null 时 runner=null」的测试体只有 `assert.ok(true)`，零断言；与 seq 683 的真实用例同名冲突。 | 删除该空测试，或改为真实构造 `createSimilarityDomain({coverProvider:null})` 并断言 runner/admission 为 null。
R1-B13 | `src/server/similarity/admission.js:8-12` | 违反第 4 项「禁止给不存在的东西加判定」 | `runNecessaryPairs` 中 `let failed = 0` 后从未自增，`return failed === 0` 恒真；executor 抛错时直接向上抛，不会返回 false。该判定不可能为假。 | 删除该计数与返回值，或真实捕获/计数失败，让返回值表达真实结果。

## §6 观察项（不阻断）

- O-01 | seq 676（GM-031）：用例只断言同 PID 多页被并入一簇，未断言「簇块作为连续块优先于 p0→pN 连续规则」；建议补 2+ 成员簇在 `orderWithClusters` 输出中连续的断言。
- O-02 | seq 679（GM-034）：用例是单成员簇；「多个合格新图取最新」实际在 677 里测，seq 与规则错位，建议把 677 的 100/200 断言并回 679 或修正映射。
- O-03 | seq 680（GM-070）：用例验证自动多簇落位，未验证「无手工拆/合簇工具」；该规则是负向义务，建议补一条右键菜单/卡片操作枚举不含拆合簇的断言。
- O-04 | seq 689（GM-320）：只断言 notify 次数与 `completedSeq`，未断言 `reordered=true/false` 两态文本；@B08 交付后再判。
- O-05 | seq 760（GM-184）：760 文件断言的是 `allAccountsSucceeded`（GM-185）；「同画师同平台多账号共用一套要求」由 753 与集成 `mark.test.js` 覆盖，建议把分组断言移入 760。
- O-06 | seq 756（GM-093）：756 文件只断言无谓词直通；「合格补回突破下载/历史边界」由 `tests/unit/waterfall/boundary-filter.test.js:34,54` 覆盖；「不得突破尺寸硬性准入」属上游 admission，本层不重判，建议在用例注释中写明归属。
- O-07 | seq 687/758：seq 文件断言偏弱；集成 `mark.test.js` 已有 running target/resume 场景，建议把等价断言补进 seq 文件，避免验收时只读 seq 文件。
- O-08 | `src/server/similarity/runner.js:54`：`artistId === round.artist_id ? clustersOfProjection(artistId) : clustersOfProjection(artistId)` 两个分支完全相同，属无意义条件，建议删除。
- O-09 | `runner.runPending` 的 `completedPairs` 参数从未使用；`similarity-session.js:28 advanceCursor` 定义后无调用。两者是增量语义的残留，建议删或真正消费。
- O-10 | `src/server/waterfall/view.js:29-33`：`orderProjection` 缺席时用 `applyBlacklist(...).sort(compareWorks)` 形成第二套排序路径；`domain.js:30` 恒注入 orderProjection，生产不可达，建议删 fallback。
- O-11 | `src/server/dpy/routes.js:15` 与 `computation.js:26` 重复校验 `confirmed`；路由已传字面 `confirmed:true`，模块内的分支对路由路径不可达。建议只在模块出口保留一次。
- O-12 | `src/server/main.js`（16744 B）同时承担 DPY/瀑布流/相似域/端口观测/日志/启动/服务装配；M5 新增装配内联，虽未超 20 KB，但已是多问题共居，建议按域拆分组合根（不新增公开面）。
- O-13 | report 缺口表把 686 的后台续跑/串行 drain 归 @B06；`requestDrain` 全仓不存在，且 GM-303 属 crawl 侧而非封面供货，建议核实归属（@B04 或新批）。
- O-14 | `DpyAction.vue:32` 首次成功后把 `retryOf` 设为 `computationId`，对话框「确认」第二次点击即变成 retry；无失败目标时会拿到 400 `no_failed_targets`。建议区分「确认」与「重试失败项」两个入口。
- O-15 | `artifacts/B05/m5/contract/index.json` 手写 8 个 stateHolders（含未实现的 `drain.js`）与代码/快照 `stateHolders=[]` 不一致；该表只作索引，但建议重生成，避免下一轮误读。
- O-16 | 124/125 的 notApplicable 在契约里未附原件依据；本次已按原件（G-CAND-131/132 为交接范围规则）核实成立，建议把依据写进 report 以免每轮重查。

B05M5_BUILD_REVIEW: FAIL 13
