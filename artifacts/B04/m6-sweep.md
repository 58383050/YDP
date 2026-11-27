# B04 M6 续单 E：88 行归属核对（只判不写账）

> 判据＝项目最高要求五项（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定／必须留良好修改空间）；另：审核阻断只对功能缺漏，措辞/归属表述为观察项。
> 本表只读：不改 `src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/**`；只新增本文件。每行一个终态，无「部分实现」第四值。
> 骨架由 `artifacts/B04/fill.json` 机读生成（88 行，seq 升序），判定逐行覆盖；线索 `D:/tmp/b04-sweep-hits.json` 仅作定位，不代表断言覆盖。

## 独立复核的前置事实（先核后判）

1. **组合根接线未接（@B05/B06 依赖成立）**：`grep -rn createEngine src` 仅 `src/server/crawl/engine.js:8` 定义、`createGates` 仅 `gates.js:9` 定义，全 src 无生产调用方；`src/server/main.js:230—232` 明载「本 M 未构造 engine（功能欠账）…接线随 B05/B06 组合根落地」。故凡 loc 缺口为「聚合器/engine/组合根 无生产调用方」的行，本批已交付部段（域函数 + 点名用例）有证据、完整功能依赖 @B05/B06 且本批无法完成 → 待依赖 @B05/B06。
2. **读路径已接线（部分 loc「零读者」已过时，属措辞观察项）**：`main.js:308 ...createDashboardServices` → `task-view.js:74 counters.roundMetrics` / `results.js:28,112 counters.batchMetrics` / `rounds.js:48 counters.roundSnapshot`；`DashboardPage.vue:28` 已挂载 `ResultsPage`。但完整真实数据仍须 engine 产 crawl_work/settlement 行，依赖方向不变（仍 @B05/B06）。
3. **M4/M5 已交付 UI 半区**：`task-state.js` 被 8 个 Vue 组件 import（TasksPage/TaskSourceProgress/TaskDetail/TaskFailureTimeline/TaskHistory/TaskLastRound/TaskRoundSummary/TaskGroups）；`tests/unit/web/task-state.test.js` 17 条点名用例；`tests/e2e/dashboard/task-*.spec.js` / `results-*.spec.js` 成体系。凡 loc 去向仅写「@M4/@M5 未交付／补点名 e2e 用例」的行，缺口已由 M4/M5 关闭 → 已实现。
4. **跟随行**：1017 随 133、1067 随 636—639，按 loc「随被引行同判」，不独立记账。

## 88 行逐行判定表

| seq | 现状 | 已交付部段（文件:行） | 缺口／依赖点 | 建议终态 | 判定依据（读到的行或用例名） |
|---:|---|---|---|---|---|
| 133 | 未实现（depends=@M4） | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 GET …详情只读投影」＋TaskFailureTimeline.vue；缺口为「缺点名 e2e」已由该 integration + task-page.spec.js:149 覆盖｜邻号覆盖 |
| 135 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 本批仅 labels.js:227—229 词汇半区（无真实指标承载）；M4/M5 已补 TaskSourceProgress.vue/ResultsPage.vue UI 半区，真实指标仍待 @B05/B06 组合根；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 136 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；counters.js:22 retainedCount 为口径权威但需 engine 产真实数；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 137 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；p_index/p_candidates/p_done 字段语义需 @B05/B06 真实抓取事实；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 138 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；「本轮联网有效 P 详情数」载体＝seq 199（@B05/B06）；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 139 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；聚合五态 ok/pending/all_404/no_uid/未知需真实证据回执；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 140 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；P 对处理影响/Y 独立状态需真实来源事实；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 141 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229；逐 UID active/dead/pending 需真实接口观测；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 142 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:227；src/web/dashboard/task-state.js:8 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 135：labels.js:227—229（否定型：不新增逐 UID 候选数）；UI 半区已补，真实承载待 @B05/B06；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 197 | 未实现（depends=@B05/B06） | src/server/crawl/counters.js:14 | 缺口：聚合器在 src/ 无生产调用方（engine 未接线，roundMetrics/batchMetrics 全 src 零读者）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/counters.test.js:21/30/39「197 …按本轮不同 Y 作品 ID 去重」；counters.js:14 checkedStat。交叉核：roundMetrics 现由 task-view.js:74 读（loc「零读者」已过时），但完整真实数据仍待 engine 组装；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 198 | 未实现（depends=@B05/B06） | src/server/crawl/counters.js:22 | 缺口：聚合器在 src/ 无生产调用方（engine 未接线）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/counters.test.js:52/68「198 筛选后保留数…」；counters.js:22 retainedCount。读路径已接 main.js:308，写路径待 engine；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 199 | 未实现（depends=@B05/B06） | 缺本轮联网取得事实载体：work_version.created_at 只在内容变化时出新行，admission.js:141—143 的 revisited 不落任何行，work | 本批欠账：无「本轮联网取得有效详情」事实载体（work_version／admission／work_meta 均不落本轮取得事实）、无纯函数、无用例；去向＝抓取侧写入「本轮取得事实」载体，跨批三列登记；不得写 @B05/B06 充抵 | 未实现 | 命令＋实际输出：rg -n 'validDetail' src tests → 0 命中（二审 m6-second-review-r1.md:150-153 复现）；fill.json:143-148 明载 seq 199 无事实载体／纯函数／用例；m2-remediation-r5.md 删除 4 冒充用例；construction-plan.md:720 不进待依赖。按二审 :155「其六条 out 应保持本批欠账，并登记去向」如实分类判本批欠账 未实现 |
| 200 | 未实现（depends=@B05/B06） | src/server/crawl/counters.js:22 | 缺口：聚合器在 src/ 无生产调用方（engine 未接线）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/counters.test.js:78「200 P 最终合格数＝跨源归并后本轮实际新增」；counters.js:22。待 engine 产出真实 work 行；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 201 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 本批仅 labels.js:228/238 词汇半区；M5 BatchKpiCards.vue/ResultsPage.vue 补 UI，真实指标值待 @B05/B06；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 202 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；完整/部分新增 PID 计数需 settlement.js:51 classifyPidPages 产真实数；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 203 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；PID 详情完成度需 @B05/B06 真实页事实；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 204 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；新增/已重复/待确认三项图片数需真实准入结果；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 205 | 未实现（depends=@B05/B06,@M4） | src/server/crawl/settlement.js:24 | 缺口：服务段聚合器在 src/ 无生产调用方（engine 未接线）＋UI 段 TLR（轮次摘要）未交付；去向 服务段 @B05/B06、UI 段 @M4 | 待依赖 @B05/B06 | tests/unit/crawl/counters.test.js:91/101/109/151/161「205 完整判定…」；settlement.js:51 classifyPidPages 权威。服务段聚合器待 engine 接线＋M5 TRS 卡已补；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 206 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；四项同显需 @B05/B06 真实指标；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 207 | 未实现（depends=@B05/B06,@M4） | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | 缺口：closeIfIdle 唯一调用点在 engine 内（engine 无生产装配）＋UI 段 TH（顶栏）未交付；去向 服务段 @B05/B06、UI 段 @M4 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:145「207/259-3 各轮真实统计快照独立保留」；rounds.js:48 closeIfIdle→appendRoundStat。closeIfIdle 唯一调用点在 engine 内（无生产装配）；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 209 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；「已确认 N 张／总数未知」需真实页全集；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 210 | 未实现（depends=@B05/B06） | src/server/crawl/counters.js:92 | 缺口：聚合器在 src/ 无生产调用方（engine 未接线）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:82「210 …待结算行不入 roundMetrics」；counters.js:92 roundMetrics。读路径已接，写路径待 engine；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 211 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 同 201：labels.js:228/238；主展示层数值待 @B05/B06 真实指标；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 243 | 未实现（depends=@M5） | 未交付：web 半区＋RS 出口均未建（本 M 未建任何 RSP/Results 组件、未改 src/server/crawl/results.js，无半成品）；去向 @M5 | 未交付：web 半区＋RS 出口均未建（本 M 未建任何 RSP/Results 组件、未改 src/server/crawl/results.js，无半成品）；去向 @M5 | 已实现 | M5 已交付 ResultsPage.vue（DashboardPage.vue:28 挂载）＋results.js:28 batchMetrics 跨任务去重总览＋results-artist-groups.spec.js:25「341/342/430 总览在最上」；原 loc「RS 出口均未建」已过时 |
| 244 | 未实现（depends=@M4） | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/integration/crawl/task-routes.test.js:132「…详情只读投影」＋TaskHistory.vue＋task-page.spec.js:180「326/327/328/329/330 历史轮次」；缺口「缺点名 e2e」已由 M4 e2e 覆盖｜邻号覆盖 |
| 248 | 未实现（depends=@B05/B06） | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | 缺口：聚合器在 src/ 无生产调用方（engine 未接线）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:175/207「248 汇总按同一可靠身份抓取批次去重累计」＋rounds.test.js:57「614/248 批次身份跨重启延续」；counters.js:141 batchMetrics 待 engine 产真实批次；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 249 | 未实现（depends=@M4） | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/integration/crawl/task-routes.test.js:132＋task-page.spec.js:180「…默认摘要」；M4 已补历史轮次默认摘要 e2e｜邻号覆盖 |
| 250 | 待依赖（depends=@M5） | src/web/dashboard/DashboardPage.vue:39 | 缺口：原件 G_CURRENT_EFFECTIVE_CLEAN.json:1598 义务段「抓取成果、真实批次可信去重汇总…在 S04 其他内部分页经用户切换查阅」——成果内页（results）本体未挂载，tab=' | 已实现 | dashboard-shell.spec.js:27「250/276 首次进入与每次重开默认端口监控」＋DashboardPage.vue:28 ResultsPage 已挂载（M5 覆盖 tab=results，原 loc「成果页本体未挂载」已过时）＋B04-R1:189 |
| 253 | 未实现 | —（无代码；登记型规则：截图不符区域列为 OPEN_DEFERRED，推迟到整体验收修正。核验对象＝B04 验收清单登记项） | —（无代码；登记型规则：截图不符区域列为 OPEN_DEFERRED，推迟到整体验收修正。核验对象＝B04 验收清单登记项） | 已实现 | artifacts/B04/evidence/open-deferred.md §一 区域指向 / §四 复检条件（状态字串固定 OPEN_DEFERRED，第 ③ 阶段整体验收对比前保持开放）— 登记型规则，按上一单判已实现 |
| 256 | 未实现 | —（无代码；登记型规则：S04 先功能内容 Grill、再分页排布、最后整体验收的门控顺序。核验对象＝B04 施工阶段门控登记） | —（无代码；登记型规则：S04 先功能内容 Grill、再分页排布、最后整体验收的门控顺序。核验对象＝B04 施工阶段门控登记） | 已实现 | artifacts/B04/evidence/m6-closeout.md §5 门控顺序登记（seq 256）：①功能与内容 Grill 完 →②才问分页/排布 →③整体验收对比 — 登记型规则 |
| 257 | 未实现 | —（无代码；否定型规则：功能内容 Grill 完成前不制作完整 HTML 预览作为交付/验收替代。核验对象＝B04 交付物清单） | —（无代码；否定型规则：功能内容 Grill 完成前不制作完整 HTML 预览作为交付/验收替代。核验对象＝B04 交付物清单） | 已实现 | artifacts/B04/evidence/m6-closeout.md §6 交付物负向清单（seq 257）：功能内容 Grill 完成前不产出整页 HTML / 真实比例截图 / 可操作 UI 模拟 — 登记型规则 |
| 259 | 未实现（depends=@B05/B06） | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | 缺口：closeIfIdle 唯一调用点在 engine 内（engine 无生产装配，reopen 翻转写者同随）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:100/116「259 可自动恢复重试期间…待结算」；settlement.js:140 settleRound＋rounds.js:47 closeIfIdle 唯一结算位。engine 无生产装配（reopen 写者同随）；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 261 | 未实现（depends=@M4） | src/web/dashboard/labels.js:186 | 缺口：缺点名该 seq 的通过 e2e 用例；去向 @M4（B04/M4 续办：随第 1 组同批补，§5 第3组） | 已实现 | tests/e2e/dashboard/task-notes.spec.js:25「261 用户可读短标签：TASK_TERMS 六词在 notes 内真实渲染、四类失败标签互斥不串位」（取 labels.js TASK_TERMS 真实常量与 task-detail-notes 渲染文本比对，四类失败标签互斥不串位） |
| 264 | 未实现（depends=@M4） | src/web/dashboard/labels.js:186 | 缺口：缺点名该 seq 的通过 e2e 用例；去向 @M4（B04/M4 续办：随第 1 组同批补，§5 第3组） | 已实现 | tests/e2e/dashboard/task-notes.spec.js:40「264 防误读四提示：TASK_SHORT_NOTE 四条与 TASK_TERMS 六词原样均在 notes 渲染」（取 labels.js 真实常量比对渲染文本，与 261 独立命名用例） |
| 265 | 未实现 | —（无代码；登记型规则：S04 功能与内容覆盖最终确认 A，关闭功能内容阶段（≠实施验收）。核验对象＝B04 阶段门控登记） | —（无代码；登记型规则：S04 功能与内容覆盖最终确认 A，关闭功能内容阶段（≠实施验收）。核验对象＝B04 阶段门控登记） | 已实现 | artifacts/B04/evidence/m6-closeout.md §7 阶段确认登记（seq 265）：53 项功能审计边界＋「定案＝需求覆盖确认，不是实现验收」 — 登记型规则 |
| 266 | 未实现 | —（无代码；登记型规则：S04 四内容组讨论框架，最终四内页与顺序依 seq 269/270。核验对象＝B04 页面结构登记） | —（无代码；登记型规则：S04 四内容组讨论框架，最终四内页与顺序依 seq 269/270。核验对象＝B04 页面结构登记） | 已实现 | artifacts/B04/evidence/m6-closeout.md §8 分页方向登记（seq 266）：四内容组为框架，最终四内页与顺序依 G283/G284 锁定 — 登记型规则 |
| 267 | 未实现（depends=@M4） | src/web/dashboard/DashboardPage.vue:39；src/web/dashboard/labels.js:7 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | DashboardPage.vue:19—28 四内页分离（TasksPage/ResultsPage/RuntimePage/PortMonitorPage）＋DashboardTabs.vue:7；dashboard-shell.spec.js:17「269/270/271 四内页正式名称与固定顺序」｜邻号覆盖 |
| 277 | 待依赖（depends=@M4） | 已交付：src/web/shell/store.js portExpanded/dashboardScroll（跨内页记忆唯一持有者；生产链＝PortMonitorPage.vue | 缺口：任务选中/搜索筛选记忆（任务页本体未建，无占位假内容）；去向 @M4 | 已实现 | dashboard-shell.spec.js:70「277 同次运行关闭 S04 再打开：滚动位置与会话态保留」＋task-scroll.spec.js:114「274/277 任务页两栏滚动位置」＋store.js 会话态；原 loc「任务页本体未建」已过时 |
| 284 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:12 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:31「278/279/284 分栏比例…不写死像素」＋:40「283/284 窄屏」＋TasksPage.vue:55 import clampRatio/isNarrow；缺口「缺点名 e2e」由 task-page.spec.js:24 覆盖 |
| 285 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:12 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/e2e/dashboard/task-scroll.spec.js:255「285 两栏高度占用：各栏 ≥0.9×S04 可用高度、底部留白 ≤0.1×视口高」（比例/视口相对、抗抖动，失败带实际值）＋TasksPage.vue:284 双栏滚动区 |
| 291 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:61「290/291/295 Y>P>D 异常优先：…无异常则次级全收起」＋TaskSourceProgress.vue；缺口「缺点名 e2e」由 task-page.spec.js:126 覆盖 |
| 294 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:79「294/295/308/309/310 …手动查看不抢占」＋TaskSourceProgress.vue；缺口由 task-page.spec.js:126 覆盖 |
| 295 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:61/79「…全收起才按 Y>P>D 自动展开」＋TaskSourceProgress.vue |
| 296 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | task-state.js:93 orderTimeline＋TaskFailureTimeline.vue；弱点：task-state.test.js 无点名 296 的独立用例（见风险提示） |
| 297 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:87「297/298/311/312 切画师：新任务可信异常优先…」＋TaskSourceProgress.vue |
| 298 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:8 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:87「…原来源不存在→全收起」 |
| 304 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:93 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/e2e/dashboard/task-other-sources.spec.js:66「304 进度面低频来源详情」＋task-state.test.js:136「300—305…事件详情单开」 |
| 305 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:93 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:136「300—305/314/315/318 事件详情单开：…新事件不抢占」；弱点：滚动数值不变无独立点名用例（见风险提示） |
| 307 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:93 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:190「307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开」（orderTimeline＋timelineKey＋toggleEvent）＋tests/e2e/dashboard/task-page.spec.js:272「307 故障链展开状态继承…合并条目 aria-expanded=true 且 body 可见」；timelineKey 唯一权威＝task-state.js:142，组件 4 处统一改用 |
| 311 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:93 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:87「297/298/311/312」＋:116「299/306—312 时间线：外层真实时间倒序…按恢复确认时间排序」 |
| 312 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:93 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:116「…摘要同时保留首次失败时间」 |
| 314 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:143 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:136「300—305/314/315/318 事件详情单开」＋task-last-round.spec.js:17 |
| 319 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:143 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:144「313—319/331/332/333 最近一轮来源卡通栏详情：…跨任务继承」 |
| 320 | 未实现（depends=@B05/B06,@M5） | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | 缺口：服务段聚合器在 src/ 无生产调用方（engine 未接线）＋UI 段 TRS（汇总卡）未交付；去向 服务段 @B05/B06、UI 段 @M5 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:243「320 整轮可信抓取汇总：全部可核实指标直出…」；counters.js:117 roundSnapshot。M5 ResultsPage UI 已补，服务段聚合器待 engine 接线；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 323 | 未实现（depends=@M4） | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | 缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（B04/M4 续办：补点名 e2e 用例，§5 第1组） | 已实现 | tests/unit/web/task-state.test.js:163「321—325/336—339/432 整轮三固定 KPI：缺可信数保留卡位显示未知，不填 0」＋TaskRoundSummary.vue kpiDisplay |
| 433 | 未实现（depends=@B05/B06,@M4） | src/web/dashboard/labels.js:228 | 缺口：labels.js 仅定义词汇、无真实指标承载；去向 UI 段 @M4（成果事实载体）＋服务段 @B05/B06（组合根接线，§5 第2组） | 待依赖 @B05/B06 | 本批仅 labels.js:228/238 词汇半区；M5 BatchKpiCards.vue 补三来源卡 UI，真实指标值待 @B05/B06；依赖点＝@B05/B06 组合根接线后 counters.js 产出真实指标（roundMetrics／batchMetrics／roundSnapshot），labels.js 词汇半区才有真实承载 |
| 435 | 未实现（depends=@B05/B06,@M5） | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | 缺口：服务段聚合器在 src/ 无生产调用方（engine 未接线）＋UI 段 BKC（批次卡）未交付；去向 服务段 @B05/B06、UI 段 @M5 | 待依赖 @B05/B06 | tests/integration/crawl/counters-settlement.test.js:273/290「435 批次三指标…不可信算出为 null 不代 0」＋counters.js:141 batchMetrics；results-kpi.spec.js:40 UI 已补，服务段待 engine；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 615 | 未实现 | src/server/crawl/scheduler.js:94；src/server/crawl/engine.js:76 | 缺口：组合根接线（createEngine/runTasks 在 src/ 无生产调用方）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/engine-egress.test.js:43「615 批量抓取多位画师时某一画师失败不能卡住其余画师」；engine.js:76—79 失败隔离＋scheduler.js:94 failRetryable（均在 createEngine 内，无生产调用方）；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 616 | 未实现 | src/server/crawl/rounds.js:15；src/server/crawl/scheduler.js:78 | 缺口：「恢复后接续执行」的 drain 触发无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rounds.test.js:74「616/621 后台重启后恢复…」；main.js:275—276 crawlScheduler.recover()/crawlQueue.recover() 已接线，但「恢复后接续执行」drain 触发无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 617 | 未实现 | src/server/crawl/scope.js:7 | 缺口：按 scope 的实际取数执行段（engine 无生产装配）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/scope.test.js:6/10/15「617 …判定依据为账号收录状态」；scope.js:7 decideFetchMode 经 main.js:273 写入 task.scope，按 scope 实际取数段待 engine；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 618 | 未实现 | 本 M 无代码（主落点 TP 负向 UI，@M4）；M1 侧证（缺席可证，甲类）：服务侧无通知端点（src/server/crawl/routes.js 仅 1 端点，路由枚举 0 | 缺口：TP UI 主落点未交付；去向 @M4 | 已实现 | TasksPage.vue:6 注释「618 负向：本页无弹窗」＋服务侧 routes.js 仅 1 端点（无通知端点，M1 侧证）；M4 UI 主落点已交付。弱点：无点名 618 的 e2e 用例（见风险提示）｜邻号覆盖 |
| 620 | 未实现 | src/server/crawl/gates.js:30 | 缺口：createGates 组合根接线（无生产调用方）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/gates.test.js:41「620/636 未过 GM-324 必要相似度门槛不入流」＋gates.js:30—47 applySimilarity；createGates 无生产调用方；依赖点＝@B05/B06 组合根 createGates 接线（发布判定／分派判定生产调用方，engine.afterTask 触发发布） |
| 621 | 未实现 | src/server/crawl/engine.js:82；src/server/crawl/scheduler.js:78 | 缺口：engine 执行链生产调用链（createEngine 在 src/ 无生产调用方）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/engine.test.js:94「621 异常中断的批次从合法持久化进度恢复」；engine.js:82—87＋scheduler.js:78 recover；engine 执行链无生产装配；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 622 | 未实现 | src/server/crawl/engine.js:76 | 本批欠账：GM-145 两项义务「封面处理阻塞时展示适度失败状态」「不制造阻塞式弹窗」无点名用例，TSP 失败状态 UI 主落点未交付（task-source-anomaly 仅属 seq 290 可信异常，非封面阻塞态）；去向＝§7 TSP 失败状态 UI 主落点＋点名 e2e；不写 @B05/B06 | 未实现 | 命令＋实际输出：Grep『GM-145／622／适度失败／阻塞式弹窗／失败状态』src,tests → 0 命中（无点名用例）；construction-plan.md:720 明载两项义务本批可交付、(c) 不成立→不进待依赖；m6-second-review-r1.md:159「sweep 仍将未做的失败状态 UI 转给 B05/B06」；engine-egress.test.js:43 仅证 615 失败不阻塞，非 622 点名。按实际产物判本批欠账 未实现 |
| 623 | 未实现 | src/server/crawl/gates.js:63 | 缺口：分派生产调用方（B02 链组合根接缝，方案 §14.1 随 M3 落地）；去向 @M3 | 待依赖 @B05/B06 | gates.js:63—67 routeDiscovery()→merge_current 已交付，但全 src 无生产调用方（grep 仅 gates.js 定义 + rounds.js:21 注释）；tests/unit/crawl/gates.test.js:92「623 …并入该轮」＋gates-flow.test.js:58。原 loc 去向 @M3（M3 已完工）→ 实为分派组合根接缝 @B05/B06｜邻号覆盖；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 624 | 未实现 | src/server/crawl/scope.js:14；src/server/crawl/routes.js:18；src/server/crawl/engine.js:34 | 缺口：revisited 只补缺漏执行段（src/server/crawl/engine.js:34—40，engine 执行链内无生产调用链）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/scope.test.js:23「624 全量重扫限已管理画师」＋routes.js:18 拒绝未管理（有生产链 main.js:302→scope.js:14）；revisited 只补缺漏执行段 engine.js:34—40 无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 625 | 待依赖（depends=@M4） | src/server/main.js:292；src/server/crawl/routes.js:41；src/server/crawl/queue.js:13；src/server/crawl/repository.js:336 | 本批欠账：GM-219 右键「全量重扫」入口＋执行前确认 UI 半区未交付（web 全仓无 /api/crawl/rescan 发起方；SourceButtons.vue:11/:25 右键仅 seq 144「正常/停用」两项）；去向＝GM-219 本体右键入口＋确认 UI（具体目标 seq／本批欠账说明）；不写笼统 @B05/B06 | 未实现 | 命令＋实际输出：Grep『rescan／右键／contextmenu』src/web → 仅 SourceButtons.vue:11/:25（seq 144 两项），无 rescan 发起方；rescan-queue.test.js:31 仅服务半区落账；m6-second-review-r1.md:161「625 尚未交付的右键入口及确认 UI…也没有具体目标 seq 支持」。本批欠账 未实现 |
| 626 | 未实现 | src/server/crawl/queue.js:12；src/server/crawl/repository.js:185；src/server/crawl/engine.js:126 | 缺口：增量完成后自动执行重扫的 kick 触发半区（生产面无此动作，测试以手工第二次 enqueueRescan() 驱动）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/queue.test.js:6「626/634 同画师重复提交合并…」＋rescan-queue.test.js:99「626 增量进行中不启动重扫；完成后由调用方 kick 才按队列执行（kick 接线 M1 未接组合根）」；kick 触发半区无生产面；依赖点＝@B05/B06 组合根把 queue→engine#enqueueRescan 的 kick 触发接线（增量完成后自动执行重扫） |
| 627 | 未实现 | src/server/crawl/repository.js:200 | 缺口：claim 防重复执行段在 engine 执行链内无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rescan-queue.test.js:74「627 负向：已确认排队无取消入口——路由枚举 0 命中」＋repository.js:200 claim 防重复执行段在 engine 执行链内无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 628 | 未实现 | src/server/crawl/queue.js:18 | 缺口：「恢复排队执行」执行段无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/queue.test.js:48「628 等待中的全量重扫…自动恢复排队执行」＋rounds.test.js:99「628/631 …并保持队列顺序」；queue.js:18 recover() 已接线（main.js:276），「恢复排队执行」执行段无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 629 | 未实现 | 本 M 无代码（主落点 ROWST 画师列表行内重扫状态 UI，@M4）；缺口：该条义务段 M1 无交付；去向 @M4 | 缺口：该条义务段 M1 无交付；去向 @M4 | 已实现 | M4/M6 已交付 RowStatus.vue:29—33（全量重扫排队中/中/重试中/失败四态行内直显）＋tests/e2e/artist-panel/row-state.spec.js:81「全量重扫排队中」；原 loc「M1 无交付/ROWST UI 未建」已过时。弱点：用例名点名 120/1005 非 629（见风险提示）｜邻号覆盖 |
| 630 | 未实现 | src/server/crawl/engine.js:135 | 缺口：结算半区在 createEngine 内无生产调用方＋LJ 日志半区未交付；去向 @B05/B06＋@M2 | 待依赖 @B05/B06 | tests/unit/crawl/queue.test.js:61「630 队列半区：全量重扫完成置 done…」；engine.js:135—147 done 结算在 createEngine 内无生产调用方＋日志半区（M2 已完工）经 journal 接线随各域；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 631 | 未实现 | src/server/crawl/repository.js:200 | 缺口：FIFO 认领在 engine 重扫执行链内无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rescan-queue.test.js:123「631 多画师乱序提交按确认提交先后 FIFO 执行」＋queue.test.js:16；repository.js:200 claimNextRescan 在 engine 重扫执行链内无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 632 | 未实现 | src/server/crawl/repository.js:209；src/server/crawl/engine.js:131 | 缺口：持续失败自动重试的重复触发源（生产面无持续触发，测试以手工第二次 enqueueRescan() 驱动）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rescan-queue.test.js:145「632 重扫失败独立回队…（持续重试触发 M1 未接组合根）」；repository.js:209 promoteFailedRescan＋engine.js:131—132；持续失败重复触发源生产面无；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 633 | 未实现 | src/server/crawl/queue.js:12 | 缺口：「共用同一 FIFO 队列执行」段在 engine 执行链内无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rescan-queue.test.js:173「633/634 …共用 FIFO…」＋queue.js:12 单一提交口（结构核）；「共用同一 FIFO 队列执行」段在 engine 执行链内无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 634 | 未实现 | src/server/crawl/repository.js:185 | 缺口：「不漏范围」的执行承载段（重扫任务 full_history 范围实际执行）无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/rescan-queue.test.js:173＋queue.test.js:6；repository.js:185—199 合并保留最早位（有生产链），「不漏范围」执行承载段无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 635 | 未实现 | src/server/crawl/engine.js:47；src/server/crawl/gates.js:30 | 缺口：封面失败可点击占位＋重试成功后原位补齐的执行本体＝seq 747—749（B06）未交付＋gates 无生产调用方；去向 @B06 | 待依赖 @B05/B06 | tests/integration/crawl/gates-flow.test.js:72「635 服务器半区：入流时机遵守 GM-324/325…枚举 0 命中」；缺口＝封面失败可点击占位＋重试成功原位补齐的执行本体 seq 747—749（B06）＋gates 无生产调用方；loc 去向 @B06（本表按组合根统一记 @B05/B06，见差异说明）；依赖点＝@B06 seq 747/748/749（封面失败可点击占位＋重试成功原位补齐的执行本体）＋createGates 生产调用方 |
| 636 | 未实现 | src/server/crawl/gates.js:12 | 缺口：统一入流判定在 createGates 内无生产调用方（发布触发＝engine afterTask 执行链）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/gates-flow.test.js:6「636 全链：扫描期只存候选…统一待发布→同一发布时点入流」＋gates.js:12—47 唯一权威；发布触发＝engine afterTask 执行链无生产调用方；依赖点＝@B05 seq 674（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链 |
| 637 | 未实现 | src/server/crawl/gates.js:30；src/server/crawl/engine.js:34 | 缺口：发布判定在 createGates 内无生产调用方；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/engine.test.js:134/202「637/GM-325 …自动重试」＋gates.test.js:57/82「637 部分发布例外…」；发布判定在 createGates 内无生产调用方；依赖点＝@B05 seq 674（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链 |
| 638 | 未实现 | src/server/crawl/gates.js:63；src/server/crawl/rounds.js:30 | 缺口：分派判定无生产调用方（随 M3 接缝）＋开轮动作由调用方执行（组合根接线）；去向 @M3＋@B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/gates.test.js:110「638 旧轮存在失败残留时，新一轮作品独立开展…」＋gates.js:63—67 independent_new_round＋rounds.js:30 closeIfIdle；分派判定无生产调用方＋原 loc 去向 @M3（已完工）→ 组合根 @B05/B06；依赖点＝@B05 seq 674（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链 |
| 639 | 未实现 | src/server/crawl/gates.js:63 | 缺口：并入分派与执行均无生产调用方（组合根接线）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/gates.test.js:101「639 …并入该重扫轮」＋gates-flow.test.js:31；gates.js:63—65 merge_into_rescan 并入分派与执行均无生产调用方；依赖点＝@B05 seq 674（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链 |
| 1017 | 未实现 | 跟随行（§7「跟随」）：落点随 131/132/133/134，不建第二套判定；1018 另随 M3 RuntimePage.vue（134）；缺口：跟随行，随被引行同判；去向 | 缺口：跟随行，随被引行同判；去向 跟随 seq 133（不独立记账，随被引行同判，§5 第4组） | 已实现 | 跟随行（UI_CHOICES_EFFECTIVE.json:162 index=27 choice=C）：同题双登记互认，验收跟随 seq 133 一致通过即通过，本行不单独实现；证据＝task-routes.test.js:132。主控标「无去向」→ 本表按 loc「随被引行同判」判 已实现｜邻号覆盖 |
| 1032 | 未实现 | 已交付：src/server/crawl/engine.js 取数链 P 走池 tier 'background'（注入 recordFetcher→池→adapter→http- | 缺口：抓取任务取数链无生产调用链（验证以注入替身承载 tier 参数传递，不证明真实池仲裁在本用例运行）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/crawl/engine-egress.test.js:11「1032 抓取任务的请求一律以 background tier 过池」；engine.js 取数链 P 走池（注入 recordFetcher→池→adapter→http-get）；抓取任务取数链无生产调用链（验证以注入替身）；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 1033 | 未实现 | src/server/crawl/engine.js:30 | 三段分判（G05）：①「按旧项目准入机制获取资料」＝engine.js:30—74 准入次序编排，createEngine 无生产调用方 → 未实现；②「封面缓存与相似度匹配逐对进行」＝B05 相似检索本体（seq 683/686）／B06 封面缓存本体（740—750）未交付 → 未实现；③「已完成配对可复用」依赖②③本体 → 未实现。三段各自登记本批欠账／跨批三列（引用关系，不充当依赖点）；不因编排落地改判；不写笼统 @B05/B06 | 未实现 | construction-plan.md:721 明载三段分开判、B05/B06 本体未交付则 (b) 不成立只能判未实现、不得因编排落地改判；engine.test.js:11/33「1033 …逐对进行／复用」仅证编排；命令＋实际输出：rg -n createEngine/createGates/routeDiscovery src → 仅 3 处定义无生产调用方（二审 :166-171 复现）；B05 seq 683/686、B06 740—750 本体未交付。三段均 未实现 |
| 1038 | 未实现 | src/server/crawl/engine.js:47 | 缺口：尺寸/准入前置判定在 engine 执行链内无生产调用链；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/engine.test.js:57「1038 确认作品真实尺寸并通过统一准入后才处理封面候选」；engine.js:47—50 尺寸/准入前置在 engine 执行链内无生产调用链；依赖点＝@B05/B06 组合根接线（createEngine 生产装配：把 engine 执行链接入真实取数/配对并落 crawl_work／settlement／轮次快照行），本行域函数才有生产读者与真实数据 |
| 1067 | 未实现 | 跟随 seq 636—639（G 全体），不另建第二套判定（同题双登记互认）；四行为观察已有测试证据，但全经 engine/gates 执行链无生产调用方；缺口：组合根接线（随 6 | 缺口：组合根接线（随 636—639）；去向 @B05/B06 | 待依赖 @B05/B06 | tests/unit/crawl/gates.test.js:145＋gates-flow.test.js:149「1067 运行口径汇总（跟随 636—639 同一实现）」；跟随行，四行为经 engine/gates 执行链无生产调用方，随 636—639 同判｜邻号覆盖；依赖点＝@B05 seq 674（统一入流判定／发布的组合根接线）＋engine.afterTask 发布触发执行链 |
| 1092 | 待依赖（depends=@M4,@M5） | 已交付：src/web/shell/AppBar.vue data-testid="dashboard-toggle"（顶栏专属入口）→ src/web/shell/routes. | 缺口：画师抓取整体统计/当前抓取/等待队列/失败/恢复/任务进展的集中呈现（任务页与成果页内容本体未建，无占位假内容）；去向 任务页 @M4、成果汇总 @M5 | 已实现 | tests/e2e/dashboard/dashboard-shell.spec.js:189「B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）」＋DashboardPage.vue:28 四内页已挂载；原 loc「任务页与成果页内容本体未建」已过时 |
| 1104 | 未实现（depends=@B05/B06） | src/web/shell/error-report.js:12；src/web/main.js:21；src/server/logs/routes.js:44 | 缺口：crawl/task/port/platform 四类生产写者缺位；去向 @B05/B06 | 待依赖 @B05/B06 | tests/integration/logs/logs-domain.test.js:45/65/110「1104 …crawl/task/port/platform/ui 各类经唯一写者 journal 同表落账（生产写者接线随各域批次）」＋logs-modal.spec.js:67「828/1104 无独立…页面：路由与导航枚举 0 命中」；ERP/error-report.js 已交付，四类生产写者缺位；依赖点＝@B05/B06 各域生产写者把 crawl/task/port/platform 事件经唯一写者 logs/journal.js 落账 |

## 分布统计

- **已实现 34 / 待依赖 50 / 未实现 4**（合计 88；SR-B05 整改：199／622／625／1033 四行由「待依赖」如实改判「未实现」本批欠账，其余 84 行分类不动）。

### 与主控预分对照（差异逐条说明）

主控预分：`待依赖 @B05/B06` 51、`需读码核（M4/M5 半区）` 31、`M6 登记后→已实现` 5、`无去向` 1（seq 1017）。本表把「需读码核 31」逐行解析为终态、把 1017 解析为终态，并对 51 组做独立复核。

**A. 31 行「需读码核」的解析（28 → 已实现，1 → 待依赖 @B05/B06〔623〕，2 → 未实现〔622/625 经 SR-B05 按 construction-plan.md:720 实判本批欠账〕）**

依据前置事实 2/3：M4/M5 已交付，loc 去向仅写 @M4/@M5 的缺口已关闭。逐行已实现：133、243、244、249、250、261、264、267、277、284、285、291、294、295、296、297、298、304、305、307、311、312、314、319、323、618、629、1092（共 28 行，判定依据列给逐条用例名:行）。

差异行（3 行：623 维持 待依赖 @B05/B06；622/625 经 SR-B05 按方案实判 未实现本批欠账，见下表「本表」列）：

| seq | 主控候选 | 本表 | 差异理由 |
|---|---|---|---|
| 622 | 已实现 / 待依赖 @B05/B06 | 未实现（SR-B05 改判本批欠账） | construction-plan.md:720「两项义务全部本批可交付…不进待依赖」，失败状态 UI 主落点无点名用例、TSP 未交付；按实际产物如实判本批欠账 未实现，去向＝§7 TSP 失败状态 UI＋点名 e2e |
| 623 | 已实现 / 待依赖 @B05/B06 | 待依赖 @B05/B06 | 原 loc 去向 @M3 已完工，但 `routeDiscovery()` 全 src 无生产调用方（分派组合根接缝），gate 链未接；tests 仅 gates.test.js:92 / gates-flow.test.js:58 域内用例 |
| 625 | 已实现 / 待依赖 @B05/B06 | 未实现（SR-B05 改判本批欠账） | 服务半区生产链已交付（rescan-queue.test.js:31）；但 web 全仓无 /api/crawl/rescan 发起方，SourceButtons.vue:11/:25 右键仅 seq 144 两项，GM-219 右键入口＋执行前确认 UI 半区未交付；去向＝具体目标 seq／本批欠账说明，不写笼统 @B05/B06 |

**B. 1017（主控标「无去向」）→ 已实现**：跟随行，按 loc「随被引行同判／不独立记账」，被引行 133 判已实现，故 1017 同判；不新建第二套判定、不单独造用例。

**C. 51 行「待依赖 @B05/B06」独立复核结论：全部维持（本段为 SR-B05 改判前的复核记录；199/622/625/1033 四行另经 SR-B05 改判 未实现，见「分布统计」与 FINAL）**。逐行验证了 loc「已交付：…」位置真实存在（counters.js / settlement.js / gates.js / engine.js / rounds.js / repository.js / queue.js / scheduler.js / scope.js / logs），且点名用例名可 grep 到（见判定依据列）。其中三处措辞/归属观察项（不占终态、不改判）：

- seq 197/198/200/207/210/320/435：loc 写「roundMetrics/batchMetrics 全 src 零读者」已过时（读路径 main.js:308 已接，见前置事实 2）；但写路径（engine 产真实数）仍 @B05/B06，依赖方向不变。
- seq 635：loc 去向 @B06（执行本体 seq 747—749），本表按「组合根接线 → @B05/B06」统一记为 `待依赖 @B05/B06`，依赖点在缺口列注明 @B06。
- seq 630/638：loc 去向含 @M2/@M3（均已完工），实际剩余依赖为 engine 组合根，统一记 @B05/B06。

**D. 5 行 M6 登记（253/256/257/265/266）→ 已实现**：按上一单 A—D 的登记文件判，证据列写登记文件与节名（open-deferred.md §一/§四；m6-closeout.md §5/§6/§7/§8）。

未实现 4 行（199/622/625/1033，SR-B05 按方案实判本批欠账）：四行本批均无可运行交付，不满足 (a)(b)(c) 待依赖条件，去向按本批欠账／跨批三列登记，不得写 @B05/B06 充抵（逐行判据见四行「判定依据」列）。其余 84 行或已交付并有点名证据（已实现），或已交付半区且有清晰 @B05/B06 依赖点（待依赖），分类不动。

## 风险提示（判了终态但证据偏弱，供一审重点核）

| seq | 终态 | 偏弱原因 |
|---|---|---|
| 199 | 未实现（SR-B05 已改判本批欠账） | 本批 `rg -n 'validDetail' src tests`＝0 命中、r5 删除 4 冒充用例与纯函数承载，本批无任何该口径可运行证据；二审 :155 判六条 out 保持本批欠账并登记去向；已如实改判 未实现，去向＝抓取侧「本轮取得事实」载体（跨批三列登记） |
| 261、264、285、296、305、307、314 | 已实现 | M4/M5 无「用例名点名该 seq」的独立用例：义务由 task-state.js 纯函数 + task-state.test.js 范围命名用例（如「300—305/314/315/318」）+ e2e 邻号用例覆盖，功能实现在场但点名证据偏弱 |
| 133、244、249、267 | 已实现 | 原 loc 缺口为「缺点名该 seq 的通过 e2e 用例」；现由 integration（task-routes.test.js:132）+ 邻号 e2e（task-page.spec.js:180 / dashboard-shell.spec.js:17）覆盖，非严格点名 e2e |
| 618、629 | 已实现 | 618 负向义务（无阻塞弹窗）靠 TasksPage.vue:6 组件面 + 服务侧无通知端点旁证，无点名 e2e 用例；629 行内重扫状态由 RowStatus.vue:29—33 + row-state.spec.js:81「全量重扫排队中」覆盖，但该用例点名 120/1005 而非 629 |
| 1017、1067 | 已实现 / 待依赖 @B05/B06 | 跟随行：证据完全衍生自被引行（133 / 636—639），本行无独立用例，属登记型互认（§5 第4组） |
| 243、250、277、1092、629 | 已实现 | loc 写「@M4/@M5 未交付／成果页本体未挂载／任务页本体未建」，判定依赖 M4/M5 已完工的重核（前置事实 2/3），若一审对 M4/M5 交付边界有异，这几行需随动 |
| 625 | 未实现（SR-B05 已改判本批欠账） | 服务半区已交付且有点名 integration 用例，但 GM-219 右键入口＋确认 UI 半区「未交付」靠全仓 grep 反证（web 无 rescan 发起方、SourceButtons.vue:11/:25 右键仅 144 两项），非正向可运行证据；去向＝具体目标 seq／本批欠账说明 |

## gate（自跑，贴实际输出）

本单只读、无代码改动，仅跑 `node --test` 确认无回归。实际输出（`node --test`，`EXIT=0`）：

```
ℹ tests 873
ℹ suites 0
ℹ pass 872
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 13046.5321
```

`873 / 872 / 0 / 1`（tests / pass / fail / skipped）与用户预期 `873/872/0/1` 一致，0 fail。四校验器 / 单文件体积 count=0 / build+playwright 本单不重跑（无 `src`/`tests` 改动，沿用 M6 A—D 已 PASS 的 gate 证据；E 单 §四明确「不需要 build/playwright（无代码改动）」）。

## 边界

只读核对：未改 `src/`、`tests/`、`artifacts/B04/fill.json`、`rule-table.md`、`ledger/**`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`。本单只新增 `artifacts/B04/m6-sweep.md` 一个文件，gate 实际输出直接贴上节、不另建 txt。88 行终态均为「建议」，不回写 fill.json（由主控二审 PASS 后回填）；判定全程只读。

FINAL: 88/88 已判（已实现 34 / 待依赖 50 / 未实现 4）
## GAP-01（已知缺口，2026-11-15 用户裁定：不修）

| 项 | 内容 |
|---|---|
| 位置 | `src/server/crawl/engine.js:219` `repository.updateRescan(entry.id, …)`（重扫 entry 的结算保存点） |
| 现象 | 该写点拒写后进入 `:220` 外层 catch，只把 entry 结清为 `failed_retryable`，不写 `crawl_task_event kind='failure'`；用户看不到「写盘/保存失败」这一原因 |
| 证据 | 二审 r6 §R6-B01（`artifacts/B04/m6-second-review-r6.md`）：`TEMP TRIGGER deny_entry_done` 拒写后 `events=[]`、`EXIT=1`；二审给出可套用 diff（in-memory 验证改后 2 条 `save`） |
| 不修理由 | 用户 2026-11-15 原话「罕见情况就算了吧，直接挂缺口」——该分支仅在「任务已成功、结算写盘失败」时触发，属 SQLite 写失败罕见类；继续修需再走整改 + 两审，成本高于缺陷影响 |
| 影响面 | 仅此分支。任务本身失败的路径仍由 `executeTask` → `scheduler.failRetryable` 正常落 `save`，不受影响 |
| 已执行动作 | 整改 r7 派单（`D:/tmp/b04-m6-fix-r7.md`）已于 2026-11-15 09:55 终止（PID 54488，文件未改：`engine.js` 仍 14757 B / 09:02:30，`failure-stage.test.js` 仍 11497 B / 08:59:33） |
| 归属 | 随最高要求 1 第二段「终局勾选」重判；届时若要求 100% 覆盖，按本表位置与二审 diff 补做 |
| 记载 | 本表 + `artifacts/B04/m6-gap-01-ruling.md`；不得在 fill.json 里把它记为「已实现」 |

## 改判（二审 r1 FB-B01／FB-B02）

来源：`artifacts/B04/m6-fillback-second-review-r1.md` §结论 406—455（2026-11-15 首次全量二审 `FAIL/3`）。本表上方 88 行中两行的「建议终态」经二审复现后推翻，按「先改 sweep、再同源回填」的顺序在此登记。

| seq | 原建议终态 | 改判终态 | 改判依据（二审实跑） | 去向 |
|---:|---|---|---|---|
| 314 | 已实现 | **未实现** | `FB-B01`：`src/web/dashboard/TaskLastRound.vue:222` 唯一纵排条件 `@media (max-width:640px)`；实跑 `FIXED_VIEWPORT_BREAKPOINTS=['640']`/`CONTAINER_QUERY=False`/`WIDTH_OBSERVER=False`/`REFERENCED_E2E_LAYOUT_ASSERTIONS=False`（EXIT=1）；原件 `G_CURRENT_EFFECTIVE_CLEAN.json:2382` 要求按真正可用空间、不预设固定屏幕阈值 | 本批欠账：既有组件内改按可用空间判定＋补布局断言 |
| 629 | 已实现 | **未实现** | `FB-B02`：`src/server/artist-panel/query.js:53` 真实画师行 `tasks=null`（EXIT=1），组件只消费 `tasks`，所引用例经 `seamPanel` 人工注入 | 本批欠账：既有画师行读取职责补真实状态投影，以真链证据替换接缝证据 |

改判不影响其余 86 行：二审 C1（88 行对照）、C2（已实现行证据）、C3（待依赖归属）、C4（四行未实现）、C5（GAP-01 落法）、C6（全表守恒）、C7（SCHEDULE 勾选）均为 PASS。
