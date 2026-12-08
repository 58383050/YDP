# CLOSING-30 · B04 独立二审 r1

## 候选与范围

基线为 `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e`，审核对象为其上当前工作树中的 CLOSING-30 候选。按 `dispatch-exec.md`、`exec-report.md` 与 `gap-scan-report.md` 的集合核对 20 行终局缺口和 15 行账目冲突。两组重叠 11 行，共 24 行。包括 seq 253 的 `OPEN_DEFERRED` 记录。

## 首批独立门禁

- 需求包检查返回 `PASS_PACKAGE_CHECKS_ONLY`，102 个文件、536 G、572 nonG，与 ZIP 一致。
- `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B04`、`verify-readers.mjs` 均退出 0，零读者扫描 `keys=2071`。
- `src/`、`tests/` 共扫 1512 个代码文件，`CODE_COUNT=0`，最大 19926 B。
- 首组定向 `node --test --test-concurrency=1` 26 项全部通过，包含五个新增测试文件和既有抓取引擎回归。

## 账目交叉核对

从原扫 `scan-result.json` 提取 B04 缺口 20 行与状态冲突 15 行，交集 11 行，并集 24 行。与 `HEAD` 比较，矩阵恰改这 24 行，555 条数据仍均为 10 列。逐行对 `fill.json` 的 `loc/plan/ev/status` 核对，差异 0，15 行冲突的字面状态已同步。批次表显示 290 已实现、24 待依赖、1 未实现。下列阻断项影响相应行状态的事实依据。

矩阵前六列的改动数为 0，B04 fill 恰改对应 24 个 seq，九个改判已实现的 seq 清除旧 `depends`。用原导出器 `tools/export-batch-table.mjs B04` 在内存捕获输出，规则表 315 行、910671 B，与候选逐字节一致，SHA-256 `55c8a88495abd480c86fb1c9d1f42dd7fec3cbaa4abf2f1e8d34d294f6d8bd3f`。

候选指纹（`src/`、`tests/` 全文件与矩阵、B04 fill、B04 rule-table，按路径排序串接路径、NUL 和各文件 SHA-256 二进制摘要）为 1669 文件，`a9c7b5f293c4fe7dc051bdff56572f6d43d2fe7841700142e885dd1018840484`。

## 阻断问题

### F-01 · 同轮 Y 续跑改写冻结边界（seq 135，G-CAND-142，CSV 136）

`src/server/crawl/engine.js:150-153` 载入既有逐账号事实，`:186-189` 每次成功取数仍覆盖该账号事实。`src/server/crawl/source-progress.js:18-25` 用最新响应第一条重建边界，并清空游标。`:160-162` 把该值直接送入详情。原件 G-CAND-142 要求显示本轮冻结边界和实际已保存游标。实测使用真迁移库、真引擎、真任务视图，第一次取 [9003,9002,9001]，配对途经 9002 失败时详情为 `unfinished / cursor 9003 / boundary 9003`。把同一任务的持久化行交回执行引擎，模拟来源新到 9004，此次详情变为 `finished / cursor 9001 / boundary 9004`。同轮边界已改写。现行集成用例 :44 只抓一次，没有覆盖续跑。

同一 seq 还缺真实结束证明。以回环 HTTP 夹具提供 21 条目录记录，走当前 Y 适配器、记录获取器、任务引擎和真库视图。实际只打一次 `/post.json?api_version=2&include_tags=1&tags=audit-artist&limit=20`，返回前 20 条，详情仍为 `checked:20, cursor:"9002", boundary:"9021", done:"finished"`。`record-fetcher.js:92-96` 只给 D 指定全目录取数，Y 适配器 `yandere.js:68-76` 只发送单页请求，`engine.js:216-221` 把消费完本次数组写成来源遍历结束。G-CAND-142 要求来源结束状态有真实依据。

### F-02 · 部分 Pixiv UID 被解释为整来源结论，未发请求也标列表证据（seq 137/139/140/142，G-CAND-144/146/147/149，CSV 138/140/141/143）

`src/server/crawl/source-progress.js:54-64` 先过滤无事实的已知账号，再由 `:68-70`、`:87-92`、`:105-112` 对过滤后集合给遍历、数量及聚合结论。双 UID 42、43 的真引擎/任务视图复现中，42 返回列表 404 后本轮取数抛错，实际请求清单只有 `["42"]`。详情同时返回 `aggregateState:"all_404"` 和 `uidStates:[{uid:"42",state:"dead"},{uid:"43",state:"pending"}]`。UI `src/web/dashboard/source-labels.js:44-47` 将其明示为「列表接口全 404」。另一路径 `engine.js:43-47` 因无授权在出网前抛 `no_credential`，`:179-183` 将它写成通用取数失败，`source-progress.js:111` 仍固定标 `profile_all`。真任务详情实测为 `pending / error / profile_all / 1700000000004`，且未调用取数。聚合理由、证据及影响说明受 G-CAND-146/147 的可证实范围约束。应在同一事实链上检查缺失观测与真实观测的区分，并覆盖 P 多 UID 第一条成功、第二条仍未取得候选或观测的同类路径。

另复跑两条时序。42 已处理 1 个候选、43 仍在取数时，真任务视图给出 `done:"finished", candidates:1, processed:1, percent:100, aggregateState:"ok"`，同时 UID 43 为 `pending`。首个 UID 已从列表接口实际收到两个 ID、单作品详情请求仍在途时，真记录获取器和任务视图却给 `done:null, candidates:null, processed:null, aggregateState:"unknown"`（`record-fetcher.js:79-84 → :58-69 → engine.js:186-189`，事实要等全部详情返回才写）。两者共同影响 G-CAND-144/149 的来源遍历与画师整体候选进度。逐 UID 三态及独立 Y 行的基础展示已跑通，反例发生在真实事实的读取范围和时机。

### F-03 · 逐页统计把返回条数充作已知页总数（seq 203，G-CAND-211，CSV 204）

`src/server/platform/works/record-fetcher.js:29-34` 用 `pages.length` 写统计分母，虽然同处有基本详情提供的 `detail.pageCount`。`src/server/crawl/task-event-repository.js:44-48` 及 `src/web/dashboard/source-labels.js:86-90` 将该分母一路送入页面。实测走真 `createRecordFetcher → engine → task event/counters → taskDetail`，基本详情 PID 77、`pageCount=5`，页端点只返回 4 条必要字段齐备的记录，得到 `basicDetail:1, validDetail:0, pageInfo:{complete:4,total:4}`，页面会写 4/4，原件明确要求此场景可见 4/5。用例 `tests/integration/crawl/135-source-progress-facts.test.mjs:109` 直接注入计算后的 4/5，未跑取数器口径。

再经真实 Pixiv 适配器与隔离 HTTP 夹具重跑，请求顺序为 `/ajax/user/42/profile/all`、`/ajax/illust/77/pages`、`/ajax/illust/77`，真实任务详情仍返回同一个 `pageInfo:{complete:4,total:4}`。

### F-04 · Y 已检查的既有作品消失于检查数（seq 136，G-CAND-143，CSV 137）

`src/server/crawl/engine.js:57-59` 先真实检查并准入比对。`:75-79` 对曾成功配对的旧作品返回，未走 `:82-88` 的本轮登记。`src/server/crawl/counters.js:69-76` 只数 `crawl_work` 登记行，`src/server/crawl/task-view.js:121-123` 把它当 Y「实际检查」的来源。真库运行两轮，每轮取同一条有效 Y 作品 9001。第 2 轮完成时 `done:"finished", cursor:"9001", checked:null, retained:null`。实际已完成该条的准入检查，累计结果也有确定的未新增。原件 G-CAND-143 要的是实际检查与筛选后保留两个独立数值。当前集成只断言三条新作品同时得到 3 与 3。矩阵指向 `counters.js:33`，该位置实际负责 Pixiv 详情事实，Y 计数在 :69–76。另外按同类路径核对准入后因尺寸不符而返回的分支 `engine.js:90-91`，避免将未保留当作未检查。

### F-05 · P 成果卡初次挂载抛真实浏览器异常（seq 211，G-CAND-219，CSV 212）

`src/web/dashboard/ResultsPage.vue:19,116` 在默认 `pixiv:null` 时实例化卡组。`src/web/dashboard/PixivKpiCards.vue:9,61-66` 以 `v-if` 产生注释节点，挂载钩子立即把 `this.$el` 交给 `ResizeObserver.observe`。在本地空库服务和 Chrome 打开成果页，延迟前端结果请求到默认状态后返回有效 P 成果。观察到参数 `nodeType:8`，原生异常为 `Failed to execute 'observe' on 'ResizeObserver': parameter 1 is not of type 'Element'.`。触发 `pagehide` 后从应用自身 `POST /api/logs/ui` 读到该异常，`location.info:"mounted hook"`。路径见 `src/web/shell/error-report.js:30-44`。在 1280 px 的桌面宽度另一次复跑中，真实卡组宽 1264 px，仍为 `data-narrow="1"`、`flex-direction:column`，与组件 :31 的 560 px 断点相反。卡片数值断言可绿，实际挂载和响应式状态仍有错误。

### F-06 · 新文件混置独立任务与成果职责（最高要求 2，REVIEW.md §1.3）

`src/web/dashboard/source-labels.js:8-102` 的进度、状态和详情文本由 `TaskSourceProgress.vue:61-62`、`TaskLastRound.vue:65` 消费。`:105-110` 的四项成果 KPI 词汇只由 `PixivKpiCards.vue:29,71-73` 消费。移走成果 KPI，任务进度及最近一轮字段全部继续运行。移走任务进度和最近一轮，成果 KPI 继续运行。归属快照与实际 import 一致。同样，`src/server/crawl/source-progress.js:44-51` 的 Pixiv 详情事件数据由 `engine.js:195-199 → task-event-repository.js:20 → counters.js:33-42 → task-view.js:144` 支撑原有已取得有效详情计数。移除本单来源进度投影，这条事件统计及最近一轮消费仍成立。职责边界须按这些调用面判断。

### F-07 · 新增无外部产品调用方的导出（最高要求 4，REVIEW.md §1.4）

`rg -n '\b(candidatePercent|SOURCE_TRAVERSAL|SOURCE_AGGREGATE|UID_STATE|SOURCE_REASON|SOURCE_EVIDENCE|PIXIV_IMPACT)\b' src tests/unit` 显示 `source-progress.js:134` 的 `candidatePercent` 在生产只由本文件 :171 调用，外部唯一读点是 `tests/unit/crawl/135-source-progress.test.js:6,97-102`。同时 `source-labels.js:36,42,50,56,68,70` 的六个导出均只在本文件的格式化函数内被使用。归属快照列出真实生产 import 消费者，逐项核对无人导入这些符号。本文件内使用仍成立，公开面无产品读点。

### F-08 · 生产任务路由漏接画师账号（seq 139/140/141，G-CAND-146/147/148，CSV 140–142）

`src/server/http/routes.js:200-208 → src/server/crawl/dashboard-services.js:10-17 → src/server/crawl/task-routes.js:91-98` 生产装配只注入画师名，`task-view.js:29,129-134` 因此用默认 `accountsOf=() => []`。本轮改的是 `src/server/wiring/log-domain.js:15-29`，该调用方只消费任务清单用于诊断，并非仪表盘 `GET /api/dashboard/tasks/:id`。真迁移库给画师 1 插入 Pixiv UID 42、43，经真实抓取引擎写本轮事实并调用 `createDashboardServices` 所产的 GET handler，完成任务返回 `aggregateState:"ok", uidStates:[]`。下一轮待执行任务对同一画师返回 `aggregateState:"no_uid", uidStates:[]`，库中两个 UID 始终存在。G-CAND-148 的逐 UID 读面没有生产接线，G-CAND-146 的无 UID 结论及 G-CAND-147 的无 P 来源提示均失真。现有 135 集成用例直接注入账号，浏览器探针替换任务详情 JSON，两者均绕过生产装配。

## 逐行结论

| CSV 行 | seq | 规则 | 独立复核 |
|---:|---:|---|---|
| 136 | 135 | G-CAND-142 | F-01。同轮恢复改变冻结边界。 |
| 137 | 136 | G-CAND-143 | F-04。实际检查的旧作品被排除在计数事实之外。 |
| 138 | 137 | G-CAND-144 | F-02。已知列表延迟出面，部分 UID 冒充整体走完。 |
| 140 | 139 | G-CAND-146 | F-02、F-08。全 404、核对来源和无 UID 存在错误断言。 |
| 141 | 140 | G-CAND-147 | F-02、F-08。Y 独立行可见，P 影响说明受错误聚合和缺失账号装配影响。 |
| 142 | 141 | G-CAND-148 | F-08。注入账号的领域用例显示合法三态，生产 GET 路由丢失全部 UID。 |
| 143 | 142 | G-CAND-149 | UID 行无候选数的断言通过。整体真实候选量保留仍受 F-02 阻断。 |
| 204 | 203 | G-CAND-211 | F-03。已知五页时可错误显示 4/4。 |
| 212 | 211 | G-CAND-219 | 主次数据和未知态断言通过。Chrome 实跑挂载异常 F-05，模块输出混置见 F-06。 |
| 253 | 252 | G-CAND-264 | Chrome `dashboard-shell.spec.js:135` 通过，标题、演示副说明和徽标均无。 |
| 254 | 253 | G-CAND-266 | 延期登记核对通过，矩阵与批次账仍为未实现，保留 `OPEN_DEFERRED`。依据 `open-deferred.md:4,41-45` 与 `closing-3/s04-recheck.md:61`。 |
| 255 | 254 | G-CAND-267 | Chrome 壳用例及 `port-monitor.spec.js:88` 通过，顶栏七项、端口详情由本卡标题栏展开、底部无展开按钮。 |
| 257 | 256 | G-CAND-269 | 手核原件 G269 与 `m6-closeout.md:102-118` 三阶段门控登记一致。 |
| 258 | 257 | G-CAND-270 | 手核 G270 与 `m6-closeout.md:119-138` 的禁止提前交付清单一致。 |
| 259 | 258 | G-CAND-271 | Chrome `dashboard-shell.spec.js:135` 与执行差异核验通过，S04 未新增手动重试入口。 |
| 266 | 265 | G-CAND-279 | 手核 G279 与 `m6-closeout.md:139-164` 的 53 项内容覆盖定案登记一致，17 项待实现或验证独立保留。 |
| 267 | 266 | G-CAND-280 | 手核 `m6-closeout.md:165-179` 的四内容组框架与 G283/G284 引用。Chrome `dashboard-shell.spec.js:24,34` 通过，四内页、顺序和默认端口页已实跑。 |
| 399 | 398 | G-CAND-415 | Chrome `results-toast-region.spec.js:36` 通过，内容 260 px、区域 128 px，可独立拖动。 |
| 400 | 399 | G-CAND-416 | 六条提示保留，128 px 最多完整容纳三条。 |
| 417 | 416 | G-CAND-433 | 自定义滑块出现与隐藏、真实拖动、空白区外不误命中均通过。视觉与命中消费见 `NewArtistToasts.vue:213-253`。 |
| 418 | 417 | G-CAND-434 | Chrome 实测常态 5 px、悬停 8 px。 |
| 419 | 418 | G-CAND-435 | Chrome 实测滑块自身命中层 14 px，距中线 6.2 px 可拖、10 px 不误拖。 |
| 420 | 419 | G-CAND-436 | Chrome 六条样本滑块 63 px，`NewArtistToasts.vue:161` 的下限 32 px 与轨道高度约束同时生效。 |
| 430 | 429 | G-CAND-450 | Chrome 实测 14 px 横向预留、真溢出出现轨道。空态移除由 `results-toast-region.spec.js:82` 复跑。 |

定位观察。CSV 418–420 所引 `tokens.json:68-71` 部分行号已经漂移，5/8/14/32 的实际配置在 `src/web/shell/tokens.json:71-74`。本轮保留实际 CSS 和浏览器断言作为判据。归属快照以文件名前缀命中 24 个范围 seq 中的 2 个（135、211），共报 missing=22。上表另核了组合用例、登记型和延期义务。六条测试对基线做了行为红态复跑，确证项见下节。

## 红绿、浏览器与五项判据

- 在 Node 24.21.0 中用标准 `node:module.registerHooks` 把候选的服务端改动模块按需加载为当前基线 `git show HEAD:<path>` 内容。用例和其余依赖均取工作树，无落盘回退。跑 `135-source-progress-facts.test.mjs` 加 `211-pixiv-results.test.js`，基线 **6/6 fail**。失败包括 Y 遍历 `null !== finished`、P 聚合 `unknown !== all_404`、基本详情 `undefined !== 1` 及成果 KPI 字段缺失。候选定向覆盖这 6 例。
- 另以同种内存替换向 SFC 夹具提供基线 `TaskSourceProgress.vue` 与 `KpiCard.vue`，给基线保留其 `SOURCE_STATE_UNKNOWN` 依赖。五条前端断言中 1 pass、4 fail。失败观测包括 `40` 对 `40%`、`finished` 对 `遍历结束`、主卡样式档位缺失及未得到 `未知/待核实`。这是相关组件退回基线的验证，候选新增组件和纯文案格式化仍取现行工作树。报告中的原始测试先行时间无独立提交链可核。
- 定向命令为 `node --test --test-concurrency=1` 加 10 个文件。五个本轮新增测试，`tests/unit/crawl/engine.test.js`，及 `tests/integration/crawl/` 下的 `199-valid-detail.test.mjs`、`task-routes.test.js`、`task-routes-round.test.js`、`results-routes.test.js`。实际 **51 tests / 51 pass / 0 fail / 0 skipped**。
- 在临时目录运行 `node node_modules/vite/bin/vite.js build --outDir <临时目录>`，退出 0。构建 764 模块，`index.html`、`assets/index-BHLK41sD.css`、`assets/index-CO5Ahrfj.js` 的 SHA-256 逐件与浏览器复跑使用的 `dist/web` 相同。构建提示既有 Sass 弃用和 chunk 大小警告。
- Chrome 隔离空库两次 Playwright 复跑均退出 0，共 6 pass，覆盖壳、端口卡、通知区域。四个 Puppeteer 探针中，壳、提示区和 P KPI 原样通过。任务来源探针首跑在 `probe-b04-task-progress.mjs:77` 点击异步任务行之前缺等待，报 `No element found for selector: [data-testid="task-row"]`。内存补等任务行出现、其余断言不变，得到 `PROBE_PASS`。该探针注入详情载荷，后端的 F-01 至 F-04 由独立领域复现判定。P KPI 原探针只检读面值，F-05 另抓到真实 Vue 应用日志。浏览器截图为框架临时产物，报告保留可重跑命令及观测值。
- **功能完整**依据逐行表与 F-01 至 F-05 及 F-08 判阻断。**模块化**中，实际依赖经导出函数装配，增量无 `extends`、无新增模块级可变状态，单文件门禁已绿。共灭边界仍有 F-06。**禁止补丁套补丁**方面，读取的主线上找到单一计数与投影入口，F-01 至 F-04 均在这些入口的事实生成或读取处复现。**禁止无主公开面**由 F-07 阻断。**修改空间**方面，F-06 的两个独立问题需要共同改动同一新文件。P 与批次 KPI 的同类窄屏阈值及观察器逻辑也分别存在 `PixivKpiCards.vue:31,61-77` 与 `BatchKpiCards.vue:37,110-132`，修改现有卡片断点会涉及两个组件，随 F-05/F-06 核对实际归属。

## 全量串行门禁

首次独立执行 `node --test --test-concurrency=1`，实际返回 `FULL_EXIT=1`。本席终端过滤只匹配 TAP 样式行，遗漏了默认报告器的用例名及计数。已改用 `node --test --test-concurrency=1 --test-reporter=tap` 做第二次独立串行复跑。实际为 **2933 tests / 2930 pass / 2 fail / 0 cancelled / 1 skipped**，`FULL_TAP_EXIT=1`，`duration_ms 923983.9575`。`exec-report.md` 另记执行席在本轮以前的 2933 tests、2932 pass、0 fail、1 skipped，本席首次结果以实际退出码为准。

第二次全量运行已报两个失败，独立定向复跑 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/attribution/reception.test.js tests/integration/attribution/sup-06-coop-review-unique.test.js` 同样为 7 tests、5 pass、2 fail，退出 1。seq 474（`tests/integration/attribution/reception.test.js:75`）在读取画师面板 `societies.find` 时遇到未定义，SUP-06（`tests/integration/attribution/sup-06-coop-review-unique.test.js:9`）在同面板读取 `counts.total` 时遇到未定义。诊断复跑仅附加记录 `GET /api/artist-panel` 的 HTTP 状态和响应，候选与回退本轮服务端改动的基线各为 7/7，接口均返回 200。两条红例具有运行间差异，归因暂未确认，独立全量 0 fail 门禁未达成。

派单机检对 `dispatch-review.md`、`dispatch-exec.md` 各返回 `OK (11 lines)`。任务范围的 1669 文件指纹复测一致。

## 结论

本轮记录 F-01 至 F-08 共八项阻断。15 行原有账目冲突的状态已对齐，逐行的实现证据按上表判定，seq 253 保留延期登记。

CLOSING30_AUDIT_R1: FAIL
