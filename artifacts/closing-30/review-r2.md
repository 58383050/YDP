# CLOSING-30 · B04 独立二审 r2

## 候选与范围

派单标记 `BATCH=B04 / SEQ=239`。基线为 `artifacts/closing-30/review.md`。本轮核查 F-01 至 F-08、两条归属用例、本轮整改差异及直接消费方，并独立复跑门禁。工作树以 `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e` 为 HEAD。

取证前将 `src/`、`tests/` 所有文件与 B04 `fill.json`、`rule-table.md`、工作副本矩阵按路径排序，逐文件串接 UTF-8 路径、NUL、文件内容的 SHA-256 二进制摘要。共 1680 文件，汇总 SHA-256 为 `4c02703f317ffdaf67d24c2baf5ce6afee873de888072eae69ffa99faa594294`。

## 原阻断复核

### F-01 · 未闭合 · Y 目录的分页与完成证据（seq 135，G-CAND-142，REVIEW.md §1.1、§1.2）

同轮已有边界和游标保留，`135-y-resume-boundary.test.mjs:39` 的单条新入目录样本覆盖这一点。目录取全仍有两条可复现的失败路径。

- 冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:5734` 的 Y 站配置继承 `:6623` 的 `page` 默认值，`:6044-6052` 从第 1 页构造查询。候选 `src/server/platform/adapters/yandere.js:76-83` 发 `pid=0,1`。现有回归 `tests/integration/crawl/135-y-resume-boundary.test.mjs:91-95` 的假站按 `pid` 分页，复写了候选的请求约定。独立探针按原件让 `GET /post.json` 的 `page=1,2` 分别返回 20、1 条，缺 `page` 时回首页。实际请求 `pid=0,1`，两次拿到同一首页，`yandere.js:106` 返回 `read_failed`。经真记录获取器、引擎、迁移库和任务视图，得到 `status=failed_retryable, done=unfinished, checked=null`，21 条合法目录无法遍历。
- 分页新增了后续页失败路径。让第一页返回 20 条，第 2 次 HTTP 200 返回 `{ "error": "no_valid_catalog" }`。`yandere.js:88` 返回 `ok:true, shape:invalid, works:[]`，`record-fetcher.js:102-104` 只查 `ok`，前一页也被丢弃。真引擎 `engine.js:202,230-234` 得到空数组并记遍历结束，任务详情实测 `status=done, done=finished, checked=null, boundary=null, cursor=null`。G-CAND-142 要求完成状态有可信依据。样本与首轮 21 条目录复现走的是同一生产链。

### F-02 · 未闭合 · 取数前失败仍标列表证据（seq 137/139/140/142，G-CAND-144/146/147/149，REVIEW.md §1.1）

原先的多 UID 部分观测、无授权、候选先到、首 UID 完成而第二 UID 在途，均有定向用例覆盖（`tests/integration/crawl/137-pixiv-partial-observation.test.mjs:57,84,107,138`）。同类未出网路径仍错标。使用真实 `createRequestChain`，不给任务任何合格端口，给引擎注入有效授权；`src/server/platform/request-chain.js:8-10` 直接返回 `no_eligible_port`，记录获取器 `record-fetcher.js:84-88` 将其作为 `outcome` 抛出。`fetch-facts.js:28-32` 仅见 `outcome` 就填 `profile_all`，任务视图把它送到前端 `src/web/dashboard/TaskSourceProgress.vue` 的证据读面。独立运行真引擎和任务视图，`fetchProfileAll` 调用数为 0，实际 `reason=no_eligible_port, evidence=profile_all, aggregateState=pending, uidStates=[42:pending]`。缺端口的本地状态不足以证明列表接口已有观测。

### F-03 · 未闭合 · 缺已知页数时仍以响应条数充作分母（seq 203，G-CAND-211，REVIEW.md §1.1）

已知五页回四条的用例通过（`tests/integration/crawl/203-page-info-fetcher.test.mjs:16`）。原件还要求无法可靠获知总页数时明确未知。用真实 Pixiv 适配器、记录获取器、引擎和任务详情，回环夹具给 `/ajax/user/42/profile/all` 返回 PID 77，`/ajax/illust/77/pages` 返回 4 条必要字段完整的记录，`/ajax/illust/77` 返回匹配 PID、缺 `pageCount` 的成功基本详情。实测 `basicDetail=1, validDetail=0, pageInfo={complete:4,total:4}`。`record-fetcher.js:31-36` 的 `declaredPages ?? pages.length` 把确实返回的四条充作总页数，`task-event-repository.js:40-46` 接受该分母，`source-labels.js:86-90` 将其显示为 4/4。整改报告明确保留了该分支，因此同一计数口径问题仍未闭合。

### F-04 · 未闭合 · 复查计数经发布候选写入，改变本轮发布集合（seq 136，G-CAND-143，REVIEW.md §1.1、§1.2）

`tests/integration/crawl/136-y-recheck-count.test.mjs:11` 通过，第二轮确实得到 `checked=1, retained=0`。原件同时要求新增统计保持现行发布决策。整改把 `gates.submitCandidate` 移到复查早退前（`src/server/crawl/engine.js:83-92`），`gates.js:12-13` 因此把已有成功回执的旧作写成本轮发布候选；`publishing.js:14-29` 推进该候选，`gates.js:32-40` 以历史成功回执放行。`src/server/waterfall/released-facts.js:19-31` 消费逐轮集合并跨轮去重，因此可见卡片仍可去重，但本轮发布集已变。以同一 Y 作品 9001 跑两个真库轮次，首轮 `released=[1]`、`taskPairs=1`，第二轮 `released=[1]`、`taskPairs=0`。仅将成功回执早退恢复至登记前，在内存重跑同一脚本，首轮结果相同，第二轮 `released=[]`、`taskPairs=0`。变化由统计整改使用发布候选写入口引起。B04 表第 17 行的 `counters.js:33` 仍指向 Pixiv 详情统计，实际 Y 两项读点在 `counters.js:69-76`。

### F-05 至 F-08

| 问题 | 结论 | 独立核对 |
| --- | --- | --- |
| F-05（seq 211） | 闭合 | `PixivKpiCards.vue:59-105` 经真实节点引用绑定观察器，数据到达后再挂接。`211-pixiv-kpi-mount.test.js:28,54,96` 覆盖 `null` 初始、真实引用到达、1264/400 px 及解绑。 |
| F-06（职责混置） | 闭合 | `pixiv-detail-fact.js:5` 的独立输出经 `engine.js:207-211` 进入事件，`task-event-repository.js:20` 与 `task-view.js:144-155` 消费最近轮详情。来源进度投影移除后该事件链仍成立。`pixiv-kpi-labels.js:3` 仅由 `PixivKpiCards.vue:30,100` 消费，移除 P 成果卡可整块删除该表。任务用词仍由 `TaskSourceProgress.vue:61-62` 和 `TaskLastRound.vue:65` 消费。 |
| F-07（无主导出） | 闭合 | `source-progress.js:140` 的 `candidatePercent` 为私有并由 `:180` 调用。`source-labels.js:37-77` 六个字典均为私有。快照和调用点均确认保留的 `SOURCE_UID_STATES`、`PIXIV_KPI_LABELS` 分别有真实组件消费者。 |
| F-08（seq 139/140/141） | 闭合 | `http/routes.js:201-208` 经 `dashboard-services.js:10-17`、`task-routes.js:91-96` 将真实账号读接口接至 `task-view.js:129-134`。`139-task-account-wiring.test.mjs:43,86` 经生产工厂装配的 GET handler 验证已知 UID 未观测时可见、完成后均 active、真正无 UID 时为 no_uid。诊断装配 `log-domain.js:15-21` 同样使用身份仓储。 |

F-05 另用 Vite 在内存构建当前前端，Chrome 158 打开回环成果页，延迟结果响应以保留初次空态。原生 `ResizeObserver.observe` 的 `nodeType` 从 `[1,1]` 到 `[1,1,1]`。数据到达后，卡组宽 1262 px、`data-narrow=0`、横排；视口调整后卡组宽 402 px、`data-narrow=1`、纵排。两项主指标与两项次指标均可见，页面异常与 UI 日志均为空。

## 本轮 Diff 的联动回归

### F-09 · 宿主助手恢复后仍沿用替代排序（PF-116、GM-137，REVIEW.md §1.1）

归属两用例已过，排序助手不可用时也能输出完整排名。整改引入的新分支在 `src/server/artist-panel/name-order.js:74-89` 把本地替代排序结果和宿主成功结果缓存为同一种、只以名称序列为键的 Promise。实际生产路径 `src/server/artist-panel/routes.js:11,28-32` 每个路由实例固定持有同一个排序器，将排名作为 `nameRank` 返回，`src/web/artist-panel/panel-model.js:73` 消费。Windows 独立探针使用 `['A2','A02','A10']`，进程内空 `PATH` 模拟启动失败，首读排名 `[0,1,2]`。恢复 `PATH` 后同一个实例仍给 `[0,1,2]`，同等输入的新实例经宿主助手给 `[1,0,2]`。后续同名列表读取会持续沿用故障时的排序，违反已锁定的资源管理器式名称顺序。现有 `832-name-order-host-fallback.test.mjs:15-16` 只查排名完整且唯一，能放行任意排列。

再经回环 HTTP 读取真迁移库的 `/api/artist-panel`，三次均为 200，按接口 `nameRank` 排序分别得到 `A2,A02,A10`（助手失败）、`A2,A02,A10`（同一路由实例恢复后）、`A02,A2,A10`（同一库的新路由实例）。

### F-10 · 成果词汇迁移后验收锚点失效（seq 211，G-CAND-219，REVIEW.md §1.1）

F-06 的拆分已生效，但 `artifacts/B04/fill.json:188`（seq 211）、`artifacts/B04/rule-table.md:38` 及工作矩阵 CSV 第 212 行仍将 `source-labels.js:105（PIXIV_KPI_LABELS）` 写为成果卡名称与单位的实现位置。`rg -n 'PIXIV_KPI_LABELS' src/web/dashboard` 只命中 `pixiv-kpi-labels.js:3` 和 `PixivKpiCards.vue:30,100`。原来有效的具体锚点由本轮迁移移除，`rem-r1.md` 的路径说明未进入三个载体。成果卡行为已通过 F-05 的浏览器验证，账目仍指向不存在的实现位置。

## 定向与结构门禁

| 门禁 | 独立实测 |
| --- | --- |
| 定向串行 `node --test --test-concurrency=1 --test-reporter=tap` | 104 tests / 104 pass / 0 fail / 0 skipped，退出 0，48.639 s。覆盖抓取、候选取数、详情与成果路由、KPI 挂载、832 排序故障、两条归属用例所在文件、restore 全目录。首个命令把 restore 目录作为位置参数被 Node 拒绝，已改为显式枚举各测试文件复跑。 |
| 单文件体积（源码与用例的受限代码后缀） | `CODE_COUNT=0 MAX=19926 FILES=1523`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0，290 已实现 / 24 待依赖 / 1 未实现。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2078`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0，102 文件 / 536 G / 572 nonG，ZIP 已对照。 |
| `node tools/check-dispatch.mjs artifacts/closing-30/dispatch-review-r2.md` | `OK ... (11 lines)`，退出 0。 |

`tools/export-contract.mjs --seqs 135-142,203,211` 将输出捕获于内存，得到 `modules=506 state=29`。138 属相邻 seq，超出本轮实际整改；140/141/142 的文件名前缀未单列，分别核对 137 和 139 组合用例的实际断言。`name-order.js:68` 持有原有 `panel-name-order` 登记，F-09 是该持有者的缓存写入语义，不涉及新增状态。新增模块的导入者与实际调用均已查阅。

### 归属两用例与测试红态

- 独立运行 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/attribution/reception.test.js tests/integration/attribution/sup-06-coop-review-unique.test.js`，实际 **7 tests / 7 pass / 0 fail**。首轮失败的 474 混排读面和 SUP-06 重复受理计数均为 `ok`。缺宿主助手时完整排名的守卫通过，恢复后的排序回归另见 F-09。
- 使用 `node:module.registerHooks` 和针对 SFC 读取的内存替换复核 `rem-r1.md` 引用的 11 个变异点。候选文件按原内容独立参与全量测试。11 个变异进程均退出 1，报错均命中目标断言。部分 UID 聚合与观察器回退各触发 2 条断言，其余各 1 条。定向绿态覆盖这 11 个变异对应的原用例。
- restore 全目录显式枚举复跑 **24 tests / 24 pass / 0 fail**。`tests/integration/restore/_fixture.js:105-117` 等待执行器空闲及已入库任务终态，随后关库，覆盖 809 组合恢复路径。

## 账目与五项判据

矩阵 555 行，每行 10 列。相对 HEAD 改动 24 行，前六列改动 0。与 B04 `fill.json` 的同 24 行逐行比较 `loc/plan/ev/status`，差异为 0。规则表 SHA-256 `55c8a88495abd480c86fb1c9d1f42dd7fec3cbaa4abf2f1e8d34d294f6d8bd3f` 与首轮一致。`git -c core.whitespace=cr-at-eol diff --check` 退出 0，矩阵保有原来的 556 个 CRLF。三份账目的同步只证明记录一致，F-01 至 F-04、F-10 仍影响相应记录的事实和定位。

| 最高要求 | 独立结论 |
| --- | --- |
| 1 功能完整 | 不成立。F-01 至 F-04 的同类反例仍可达，F-09 为门禁修复引入的行为回归，F-10 为整改后失效的证据锚点。 |
| 2 模块化 | F-06 关闭。检查本轮拆出的模块和直接消费方，依赖经导出函数、注入参数与事件契约，领域用例脱离界面可跑，未见新增 `extends` 或未登记的模块级可变状态。单文件门禁通过。 |
| 3 禁止补丁套补丁 | 不成立。F-09 把第二种排序长期留在 Windows 权威排序的读路径，宿主恢复时仍出替代结果。F-04 又以发布候选行承载新增检查事实，影响发布路径。 |
| 4 禁止给不存在的东西加判定、校验 | F-07 关闭，所核导出均有生产调用方。F-02 仍用端口分配失败推断列表证据，F-03 仍用本次响应条数推断未知的作品总页数。 |
| 5 良好修改空间 | 本轮分离任务文案、成果文案和详情事件存储。F-04 的检查事实和发布候选仍耦合。F-09 的同一名称顺序由两个不同口径同时给出。 |

## 全量串行与结论

`node --test --test-concurrency=1 --test-reporter=tap` 独立复跑退出 0，实际输出 `tests 2947 / pass 2946 / fail 0 / cancelled 0 / skipped 1`，`duration_ms 954512.3558`。复跑后候选指纹与开跑前一致，1680 文件，SHA-256 `4c02703f317ffdaf67d24c2baf5ce6afee873de888072eae69ffa99faa594294`，HEAD 仍为 `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e`。体积复查 `CODE_COUNT=0`，最大 19926 B。

首轮八项关闭四项（F-05 至 F-08）。F-01 至 F-04 仍阻断，整改 Diff 新增 F-09、F-10。两条归属用例和全部指定门禁均通过。上述六项均有运行复现或确定的失效定位，候选未达到五项并立的审核判据。

CLOSING30_AUDIT_R2: FAIL
