# B04 M5 义务表逐行判定（r8 一审）

- 源表：`artifacts/B04/m5-seq-obligations.json`（records=2052，seq=121，候选=1427，missing=0）
- 判定口径：`in`＝该句义务已有可运行证据（代码位置＋用例/命令）；`partial`＝部分落地；`out`＝未落地；`非义务`＝不含可执行产品约束（过程标记／用户原话复述／空句／纯范围声明／复述其他 seq 已判规则），理由必填并写明由哪条 seq 判定。
- 一行一条，顺序与 JSON 完全一致，无抽样、无合并。

| itemId | seq | ruleId | 义务句（截断 60 字） | 判 | 证据（文件:行／用例名） | 理由 |
|---|---|---|---|---|---|---|
| 331-01 | 331 | G-CAND-345 | 用户在PG65后连续补充“还需要考虑后续k源及其他较少用上的源的空位”“这是整个ui设计需要考虑的东西”，明确其适用范围… | 非义务 |  | 复述用户 PG65 原话，不含可执行产品约束 |
| 331-02 | 331 | G-CAND-345 | 涉及来源的卡片、筛选、进度、抓取成果、历史、设置、监控及其他原有合法展示路径，需在信息架构上允许未来K源及其他正式接入、… | in | src/server/crawl/source-order.js:22-26（orderSourceKeys 唯一排序，无来源白名单）；src/server/crawl/results.js:29-31（sourceKeys 合并 metrics.sources）；src/server/crawl/task-view.js:101-105（快照+统计键合并）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-03 | 331 | G-CAND-345 | 兼容现行具体规则：G-CAND-82规定未来新增来源需正式开发接入与验收，且K源403仍待验； | in | src/server/crawl/results-routes.js:54-59（sourceOptions 只取 source_adapter.state='active'，未验收来源不入候选）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-04 | 331 | G-CAND-345 | G221/G254/G259对S04其他来源端口已有独立分组和无真实端口时简短空状态； | in | src/web/dashboard/PortMonitorPage.vue:25-29（其他来源端口独立分组＋无端口一行紧凑空状态）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-05 | 331 | G-CAND-345 | G304等来源进度容许原有合法其他来源； | in | src/web/dashboard/TaskSourceProgress.vue:40-49（进度面低频来源统一进 OtherSourcesGroup）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-06 | 331 | G-CAND-345 | G327—G333最近一轮已明确的YID/PID/DID三主卡顺序、三卡通栏详情与单开行为不得擅改； | in | src/web/dashboard/TaskLastRound.vue:7-29（三主卡按 mainSources 渲染）；:138-141（单开通栏详情）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-07 | 331 | G-CAND-345 | G336—G339整轮可信汇总固定三张指标卡也不因未来来源扩容而变成四张/以别的来源替换。 | in | src/server/crawl/task-view.js:147-152（summary.kpis 固定 newPages/completeWorks/partialWorks 三项）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-08 | 331 | G-CAND-345 | 新增来源遵循各页面已锁来源优先级、布局、统计和响应式边界，适配扩展而非推翻既有Locked。 | 非义务 |  | 复述后续 G346—G351 与各页既有 Locked（分别在 332—339、341—377 判定） |
| 331-09 | 331 | G-CAND-345 | 用户提出“考虑把少用源单列出来”作为**重要设计方向、下一题待确认**，暂不把具体UI格式（统一「其他来源」区域、每种低… | 非义务 |  | PG65 时点表决过程；具体形态已由 G346—G349 后发锁定 |
| 331-10 | 331 | G-CAND-345 | 任何来源尚未接入/未验收/该任务无真实数据时不得显示成已经支持、已经抓取成功或制造虚假作品数； | in | src/web/dashboard/TaskSourceProgress.vue:160-167（null/空→「当前未知」，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-11 | 331 | G-CAND-345 | 预留扩展能力不等于在每页为未接入来源强行放大块空白卡位。 | in | src/web/dashboard/OtherSourcesGroup.vue:9（v-if items.length>0，不为未接入来源留空卡位）；tests/e2e/dashboard/results-artist-groups.spec.js:72（331/332/333/334）；tests/integration/crawl/task-other-sources.test.js:35；tests/e2e/dashboard/task-other-sources.spec.js:34/66 |  |
| 331-12 | 331 | G-CAND-345 | 此项是**用户新补充的全局可扩展性约束**，不是对全部页面的已锁来源卡数量/位置的全面覆写； | 非义务 |  | 范围声明（「不是全面覆写」），无独立落点 |
| 331-13 | 331 | G-CAND-345 | 实际“少用源单列”的分组形态依后续PG66选择再后发锁定。 | 非义务 |  | 表决过程：分组形态依 PG66 后发锁定 |
| 331-14 | 331 | G-CAND-345 | 项目GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 331-15 | 331 | G-CAND-345 | 不制作HTML、不修改或运行项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 332-01 | 332 | G-CAND-346 | 用户明确选择S04-PG66=A：整个软件中**实际涉及来源展示**的UI，在各自原有、常用Y/P/D来源区域之外，为未… | in | src/web/dashboard/OtherSourcesGroup.vue:8-45（统一「其他来源」总分组，逐源独立行）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-02 | 332 | G-CAND-346 | 不要为每个低频来源分别在常用来源主区外无限叠加一个新的同级常驻来源大区，也不要因为只给Y/P/D示意而将其他原有合法来源… | in | src/web/dashboard/OtherSourcesGroup.vue:8-45（统一「其他来源」总分组，逐源独立行）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-03 | 332 | G-CAND-346 | 总分组内仍按各自真实来源身份分开显示、查询及访问合法内容，不能把K和Q等来源的ID、统计或问题混称YID/PID/DID… | in | src/web/dashboard/OtherSourcesGroup.vue:25,34（label=SOURCE_LABELS[key]??key，逐源 key 独立，不混称 YID/PID/DID）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-04 | 332 | G-CAND-346 | 适用范围为G345确认的**全UI来源可扩展性**，例如确实具有来源分类的当前任务进度、抓取成果、旧历史、相关筛选/设置… | in | src/web/dashboard/TaskSourceProgress.vue:42-49；TaskLastRound.vue:32-38；TaskHistory.vue:47-53；ResultsArtistGroups.vue:46-52（四消费面同一组件）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-05 | 332 | G-CAND-346 | 具体组件、占位大小、折叠状态和视觉细节须尊重不同页面的既有Locked，不能为了统一“其他来源”强制每一处都改成相同的卡… | in | src/web/dashboard/TaskSourceProgress.vue:42-49；TaskLastRound.vue:32-38；TaskHistory.vue:47-53；ResultsArtistGroups.vue:46-52（四消费面同一组件）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-06 | 332 | G-CAND-346 | 各个其他来源仍可在一个统一总分组中分别查看真实信息，不混用来源数据。 | in | src/web/dashboard/OtherSourcesGroup.vue:8-45（统一「其他来源」总分组，逐源独立行）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-07 | 332 | G-CAND-346 | 与来源现行局部Locked准确衔接：G82新源正式接入/验收前不能伪装已支持、K源403目前仍待验且优先级规则不变； | in | src/server/crawl/results-routes.js:53-59（仅 state='active' 来源入候选）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-08 | 332 | G-CAND-346 | G221/G254/G259对S04“其他来源端口”已有独立分组、**默认展开**及无真实可监控端口时一行紧凑空状态，属… | in | src/web/dashboard/PortMonitorPage.vue:25-34（端口监控其他来源默认展开、空状态一行）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-09 | 332 | G-CAND-346 | G304「当前任务及来源进度」原有Y/P/D纵向来源及真实其他来源可访问、可信异常自动展开Y>P>D和来源详情单开等保持… | in | src/web/dashboard/TaskSourceProgress.vue:122-157（Y>P>D 异常优先＋单开）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-10 | 332 | G-CAND-346 | G327—G333「最近一轮成果」仍以YID/PID/DID三张已锁主卡为固定首区，其他合法来源可在独立“其他来源”分组… | in | src/web/dashboard/TaskLastRound.vue:99-101（只渲染 main，不加第四张主卡）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-11 | 332 | G-CAND-346 | G334—G339整轮汇总三项固定重点数字卡、宽窄屏与其余指标列表完全不变。 | 非义务 |  | 复述 G334—G339（seq 321—325/432 已判） |
| 332-12 | 332 | G-CAND-346 | G344及G340—G343旧历史每轮按真实来源分区、默认轮次摘要、多轮详情可同时展开及单轮点击独立收起保持不变：用户展… | in | src/web/dashboard/TaskHistory.vue:138-146（展开轮次按 main 来源分区呈现真实成果）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-13 | 332 | G-CAND-346 | 该轮若确有合法K/低频源真实记录，则在统一“其他来源”区内再按各实际来源分别呈现完整证据，之后该轮可信汇总照旧。 | in | src/web/dashboard/TaskHistory.vue:30-62（轮次按来源分区＋末尾整轮汇总）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-14 | 332 | G-CAND-346 | 没有该来源的历史轮次不得制造空历史或将未来才接入的K源补写到旧轮次。 | in | src/server/crawl/task-view.js:169-203（只读真实旧轮次，不回填未接入来源）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-15 | 332 | G-CAND-346 | 本轮只锁定“**多个低频来源统一到一个独立其他来源总分组**”及其**全UI适用原则**，没有替用户决定该新增总分组在无… | 非义务 |  | 范围声明（未决定默认开合/密度/继承，G347—G351 已后发锁定） |
| 332-16 | 332 | G-CAND-346 | 其他来源分组默认收起、无真实来源时隐藏、实际来源逐行展示依G347—G349。 | in | src/web/dashboard/OtherSourcesGroup.vue:8-45（统一「其他来源」总分组，逐源独立行）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-17 | 332 | G-CAND-346 | 。 | 非义务 |  | 空句 |
| 332-18 | 332 | G-CAND-346 | 对于没有接入/验收或当前画师/任务无真实数据的来源，不能造假数值、状态、端口或大量空白卡。 | in | src/web/dashboard/OtherSourcesGroup.vue:9＋src/server/crawl/results.js:33-45（只渲染真实记录，未知为 null）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:45/54；tests/e2e/dashboard/task-other-sources.spec.js:34/118/136/160 |  |
| 332-19 | 332 | G-CAND-346 | G216/R58抓取/收录与图片文件下载严格分离、G320—G326恢复合并后发覆盖、G265撤销与G272排除分支均保… | 非义务 |  | 复述 G216/R58、G320—G326、G265/G272（其他批次已判） |
| 332-20 | 332 | G-CAND-346 | 本次仅登记需求，不制作HTML、不修改或运行项目源码，GRILL_ONLY/NOT_RUN/NOT_TESTED。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 333-01 | 333 | G-CAND-347 | 用户明确选择S04-PG67=A：对于在G345/G346统一全UI来源扩展方案下、**尚未有具体Locked规定初始开… | in | src/web/dashboard/OtherSourcesGroup.vue:12,24（data-open 默认 0，v-show 才展开）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-02 | 333 | G-CAND-347 | 其内如确有已正式接入/验收且与当前画师、任务、轮次对应的合法K或其他低频来源真实记录，默认仅呈现总分组的紧凑标题及可核实… | in | src/web/dashboard/OtherSourcesGroup.vue:21-22（紧凑标题＋可核实来源数量 items.length）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-03 | 333 | G-CAND-347 | 用户点击该分组标题后，才展开并访问各来源各自独立的真实抓取、收录、进度或其他原有合法内容。 | in | src/web/dashboard/OtherSourcesGroup.vue:14-20,32（点标题 toggle-open／点条目 toggle-item）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-04 | 333 | G-CAND-347 | 来源总分组收起不代表删数据，也不能把已有合法记录变为不可查看。 | in | src/web/dashboard/OtherSourcesGroup.vue:24（v-show 收起不销毁数据）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-05 | 333 | G-CAND-347 | 本轮**只是未另行Locked区域的总分组默认开合**：不擅自规定总分组当前没有真实来源时是完全隐藏还是显示紧凑空状态（… | 非义务 |  | 范围声明（空状态交 PG68，已由 G348/seq 334 判定） |
| 333-06 | 333 | G-CAND-347 | 也不决定总分组内部每个低频来源的子列表横排/纵排、每条来源的内容密度、展开层级、跨任务恢复或分组自动展开触发条件。 | 非义务 |  | 范围声明（内部排布/密度/继承交后续，已由 G349—G354 判定） |
| 333-07 | 333 | G-CAND-347 | 点击分组后必须保留对原合法来源记录的完整访问； | in | src/web/dashboard/OtherSourcesGroup.vue:14-20,32（点标题 toggle-open／点条目 toggle-item）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-08 | 333 | G-CAND-347 | 不将尚未验收的K源403伪装已可用，也不显示虚假的K/Q来源卡或臆造来源数量。 | in | src/server/crawl/results.js:29-31（来源键只来自真实参与/统计，不臆造 K/Q）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-09 | 333 | G-CAND-347 | **既有更具体Locked优先，绝不被全UI默认收起通则覆盖**：S04「端口监控」的「其他来源端口」已由G221/G2… | in | src/web/dashboard/PortMonitorPage.vue:25-29（端口监控其他来源仍默认展开＋一行空状态）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-10 | 333 | G-CAND-347 | G304—G312的当前任务来源进度Y/P/D纵向、可信异常Y>P>D自动展开和来源单开、跨画师切换行为不变，特别不以新… | in | src/web/dashboard/TaskSourceProgress.vue:122-157（Y>P>D 异常优先＋单开）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-11 | 333 | G-CAND-347 | G327—G339「最近一轮成果」三张YID/PID/DID主卡、完整抓取汇总/三重点指标卡及合法其他来源访问不变； | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 333-12 | 333 | G-CAND-347 | G340—G345旧历史轮次倒序、默认轮次摘要、多轮同时展开、同轮独立收起及按来源展示真实成果不变。 | 非义务 |  | 复述 G340—G345（seq 326—330 已判） |
| 333-13 | 333 | G-CAND-347 | G82新源正式接入及验收条件、K源403待验与既有优先级不变； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 333-14 | 333 | G-CAND-347 | G346多个低频来源统一“其他来源”总分组、内部真实来源独立、禁止未经可信去重跨源盲加不变。 | in | src/web/dashboard/OtherSourcesGroup.vue:12,24（data-open 默认 0，v-show 才展开）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/e2e/dashboard/task-other-sources.spec.js:34 |  |
| 333-15 | 333 | G-CAND-347 | G216/R58抓取/收录与图片文件下载结果分离； | 非义务 |  | 复述 G216/R58（其他批次已判） |
| 333-16 | 333 | G-CAND-347 | G320—G326可信故障恢复合并后发覆盖，G265撤销与v6.178 G272排除分支全部保留。 | 非义务 |  | 复述 G320—G326、G265、G272（其他批次已判） |
| 333-17 | 333 | G-CAND-347 | 本轮仅登记锁定需求，**不制作HTML、不修改、不运行、不测试947份项目源码**，GRILL_ONLY / NOT_R… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 334-01 | 334 | G-CAND-348 | 用户明确选择S04-PG68=A：对G345—G347已统一设计、且**尚无更具体空状态Locked**的来源内容区，如… | in | src/web/dashboard/OtherSourcesGroup.vue:9（items 为空整组不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-02 | 334 | G-CAND-348 | 该对象只呈现其实际可查的常用来源和已有合法成果。 | in | src/web/dashboard/OtherSourcesGroup.vue:9（items 为空整组不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-03 | 334 | G-CAND-348 | 不能为未验收的K源403、其他未来来源或并不存在的旧轮次抓取结果生成虚假来源卡和统计。 | in | src/server/crawl/results.js:29-31（只按真实参与/metrics 生成来源，未验收来源不生成卡）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-04 | 334 | G-CAND-348 | 隐藏仅作用于当前对象的**空来源内容分组呈现**，不删除已存在的合法来源信息、全UI扩展接口、来源选项、配置、来源可用性… | in | src/web/dashboard/OtherSourcesGroup.vue:9（隐藏仅作用于渲染，不改数据/选项/配置）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-05 | 334 | G-CAND-348 | 将来有正式验收且与该画师/任务/轮次匹配的合法K/其他低频来源**真实记录**时，统一「其他来源」分组按G346恢复可见… | in | src/web/dashboard/OtherSourcesGroup.vue:9（items 为空整组不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-06 | 334 | G-CAND-348 | 其默认开合按G347为收起，用户仍可手动展开访问每个来源独立的真实证据。 | in | src/web/dashboard/OtherSourcesGroup.vue:9（items 为空整组不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-07 | 334 | G-CAND-348 | 来源尚未验收与本轮没有记录并非同一事实，不应误写“未支持=已抓取0”，也不能将未知数字填0。 | in | src/web/dashboard/TaskSourceProgress.vue:160-167（null/空→「当前未知」，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-08 | 334 | G-CAND-348 | **更具体的既有Locked优先，不受本轮影响**：G221/G254/G259的S04端口监控「其他来源端口」已要求默… | in | src/web/dashboard/PortMonitorPage.vue:25-29（端口监控空状态不随之隐藏）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-09 | 334 | G-CAND-348 | G82新源接入验收与K源403待验继续有效。 | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 334-10 | 334 | G-CAND-348 | G304—G312当前任务及来源进度的真实来源可访问、可信异常优先Y>P>D、来源详情单开及自动展开规则不变； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 334-11 | 334 | G-CAND-348 | G327—G339最近一轮固定YID/PID/DID三主卡、完整可信抓取汇总、固定三项指标卡与其他合法来源访问不变，不能… | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 334-12 | 334 | G-CAND-348 | G340—G344旧历史最近轮次在前、默认轮次摘要、允许多轮同时展开、同轮再点独立收起以及轮内按真实来源分区均不变； | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 334-13 | 334 | G-CAND-348 | G345/G346全UI可扩展及其他低频来源统一分组、G347有真实来源时总分组默认收起亦不变。 | 非义务 |  | 复述 G345—G347（seq 331—333 已判） |
| 334-14 | 334 | G-CAND-348 | G320—G326可信失败恢复的后发覆盖全部保留； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 334-15 | 334 | G-CAND-348 | G216/R58 S04只展示抓取/收录，不把图片文件下载结果混入，撤销G265与排除v6.178 G272分支仍保持。 | 非义务 |  | 复述 G216/R58、G265/G272（其他批次已判） |
| 334-16 | 334 | G-CAND-348 | 本轮**只锁无真实低频来源时隐藏空总分组**（PG68=A），不决定统一分组实际存在多个来源时内部条目纵排或网格（下一题… | in | src/web/dashboard/OtherSourcesGroup.vue:9（items 为空整组不渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:72；tests/integration/crawl/task-other-sources.test.js:35/45/54 |  |
| 334-17 | 334 | G-CAND-348 | GRILL_ONLY / NOT_RUN / NOT_TESTED：不制作HTML，不修改、运行、测试947份原始项目源… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 335-01 | 335 | G-CAND-349 | 用户明确选择S04-PG69=A：在G345/G346已定义的全UI统一「其他来源」内容分组内，若当前对象存在多个**已… | in | src/web/dashboard/OtherSourcesGroup.vue:25-43（osg__item 逐源）＋:99-102（flex-direction: column 一行一个）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-02 | 335 | G-CAND-349 | 每条显示可信来源身份、必要抓取/收录摘要和真实状态； | in | src/web/dashboard/OtherSourcesGroup.vue:34-36（来源名称＋摘要）＋:37-42（真实详情字段）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-03 | 335 | G-CAND-349 | 可按已有合法入口访问此来源完整明细，不能合并不同来源原始ID或虚报总数。 | in | src/web/dashboard/OtherSourcesGroup.vue:32,37（按 item.key 独立展开，不合并来源 ID）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-04 | 335 | G-CAND-349 | 示例K/Q仅为将来验收通过的假设，不表示K源403已解决。 | 非义务 |  | 表决过程说明（K/Q 为假设场景，K 403 仍待验） |
| 335-05 | 335 | G-CAND-349 | 本轮只决定**统一「其他来源」分组内部来源条目的纵向单列排布**。 | in | src/web/dashboard/OtherSourcesGroup.vue:25-43（osg__item 逐源）＋:99-102（flex-direction: column 一行一个）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-06 | 335 | G-CAND-349 | G347仍决定未另锁总分组在有真实低频来源时默认收起，G348仍规定没有真实低频来源且无局部空状态Locked时整组隐藏… | in | src/web/dashboard/OtherSourcesGroup.vue:25-43（osg__item 逐源）＋:99-102（flex-direction: column 一行一个）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-07 | 335 | G-CAND-349 | 单个来源详情同开、重复点击、跨任务继承与排序依G350—G354后发规则。 | 非义务 |  | 复述 G350—G354（seq 336—340 已判） |
| 335-08 | 335 | G-CAND-349 | 用户并未选择改变固定三个主来源卡或常规来源进度逻辑。 | 非义务 |  | 范围声明：未改变三主卡与常规进度逻辑（由 313—319/290—312 判定） |
| 335-09 | 335 | G-CAND-349 | **各局部现行Locked优先**：G82新源合法接入验收和K源403待验不变。 | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 335-10 | 335 | G-CAND-349 | G221/G254/G259规定端口监控其他来源端口独立分组、默认展开、无端口紧凑单行空状态，不能由本规则改其端口具体排… | in | src/web/dashboard/PortMonitorPage.vue:25-34（端口监控其他来源分组与空状态未改）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-11 | 335 | G-CAND-349 | G304—G312的Y/P/D真实进度纵排、可信异常优先/自动展开、来源详情单开与跨画师切换仍有效。 | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 335-12 | 335 | G-CAND-349 | G327—G339的最近一轮YID/PID/DID三固定主卡、来源独立详情与可信整轮汇总仍有效，不增设第四张主卡。 | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 335-13 | 335 | G-CAND-349 | G320—G326的失败/恢复事件可信合并和后发覆盖不变。 | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 335-14 | 335 | G-CAND-349 | G340—G344旧历史轮次最近在前、默认摘要、多个轮次可同时展开、单轮标题再点仅收自身、轮内按真实来源分区并在末尾显示… | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 335-15 | 335 | G-CAND-349 | 旧历史中的独立「其他来源」内容分组如无更具体局部Locked，才使用本轮一行一个低频来源条目的排布。 | in | src/web/dashboard/TaskHistory.vue:47-53（历史面复用同一 OtherSourcesGroup 逐行排布）；tests/e2e/dashboard/results-artist-groups.spec.js:94（335/340） |  |
| 335-16 | 335 | G-CAND-349 | G345/G346全UI可扩展和统一低频来源分组、G347/G348默认收起与无真实数据隐藏都不变。 | 非义务 |  | 复述 G345—G348（seq 331—334 已判） |
| 335-17 | 335 | G-CAND-349 | G216/R58仪表盘只呈现抓取/收录，不纳入图片文件下载成果； | 非义务 |  | 复述 G216/R58（其他批次已判） |
| 335-18 | 335 | G-CAND-349 | 撤销G265和排除v6.178 G272分支继续不启用。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 335-19 | 335 | G-CAND-349 | GRILL_ONLY / NOT_RUN / NOT_TESTED：不创建HTML，不编辑、运行、测试947份原始项目源… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 336-01 | 336 | G-CAND-350 | 用户明确选择S04-PG70=B：在尚未被更具体局部Locked限制来源详情单开的全UI统一「其他来源」内容分组里，若确… | in | src/web/dashboard/other-sources-state.js:65-85（createOtherSourcesState 多开子详情）；tests/e2e/dashboard/results-artist-groups.spec.js:109（336/337/338 多开）；tests/e2e/dashboard/task-other-sources.spec.js:118（336/337 最近一轮面多开） |  |
| 336-02 | 336 | G-CAND-350 | 例如未来K/Q均合法接入且某画师旧历史第5轮确有K/Q两种来源记录，先点开K再点开Q，K详情继续保持展开、Q详情也展开，… | in | src/web/dashboard/OtherSourcesGroup.vue:37（v-if expanded.includes(key)，多 key 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:109（336/337/338 多开）；tests/e2e/dashboard/task-other-sources.spec.js:118（336/337 最近一轮面多开） |  |
| 336-03 | 336 | G-CAND-350 | 点击Q不得自动关闭K。 | in | src/web/dashboard/other-sources-state.js:74-78（toggleOtherItem 再点只收自身）；tests/e2e/dashboard/results-artist-groups.spec.js:109（336/337/338 多开）；tests/e2e/dashboard/task-other-sources.spec.js:118（336/337 最近一轮面多开） |  |
| 336-04 | 336 | G-CAND-350 | K/Q仅是假设场景，不代表K源403问题已解决，也不意味着未验收来源可以出现。 | 非义务 |  | 表决过程说明（K/Q 为假设场景） |
| 336-05 | 336 | G-CAND-350 | 本轮仅决定**一个统一「其他来源」分组内部不同低频来源的详情可同时多开**，不自行决定首次打开总分组时是否自动展开各个详… | 非义务 |  | 范围声明（首次展开/再点收起/跨对象继承/排序交 G351—G354，已在 337—340 判定） |
| 336-06 | 336 | G-CAND-350 | 这些仍为真实未决。 | 非义务 |  | 背景说明（「这些仍为真实未决」），无落点 |
| 336-07 | 336 | G-CAND-350 | G345/G346统一分组、G347总分组默认收起、G348无真实记录隐藏、G349分组内各低频来源单独纵向一行都不变。 | 非义务 |  | 复述 G345—G349（seq 331—335 已判） |
| 336-08 | 336 | G-CAND-350 | **局部更具体Locked优先且不受本轮覆盖**：G301右侧主分组只允许一个主分组打开； | 非义务 |  | 复述 G301（seq 287 已判） |
| 336-09 | 336 | G-CAND-350 | G304—G312当前任务来源进度的Y/P/D单来源详情、异常优先与重复点击收起继续有效； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 336-10 | 336 | G-CAND-350 | G327—G333最近一轮固定YID/PID/DID来源卡之间的通栏详情仍单开、新来源替换旧来源、再点收起； | 非义务 |  | 复述 G327—G333（seq 313—319 已判） |
| 336-11 | 336 | G-CAND-350 | G340—G344旧历史主轮次可多开且再点该轮只收自身，但不将其多开规则误认为所有详情自动展开。 | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 336-12 | 336 | G-CAND-350 | G221/G254/G259端口监控中的「其他来源端口」默认展开及无真实端口单行空状态和原有具体交互不变。 | 非义务 |  | 复述 G221/G254/G259（其他批次已判） |
| 336-13 | 336 | G-CAND-350 | G82要求新增来源正式接入并验收，K源403仍是待验而不是已可用； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 336-14 | 336 | G-CAND-350 | G320—G326失败与恢复事件可信合并后发覆盖全部保持； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 336-15 | 336 | G-CAND-350 | G327—G339最近一轮三主来源固定卡和三重点抓取指标汇总不能擅自扩增； | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 336-16 | 336 | G-CAND-350 | G216/R58仪表盘只包括抓取/收录数据，图片文件下载成果不进入S04。 | 非义务 |  | 复述 G216/R58（其他批次已判） |
| 336-17 | 336 | G-CAND-350 | 撤销G265及排除v6.178 G272分支继续不生效。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 336-18 | 336 | G-CAND-350 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不编辑、执行或测试947份原始源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 337-01 | 337 | G-CAND-351 | 用户明确选择S04-PG71=A：在没有更具体局部Locked覆盖该交互的统一「其他来源」内容分组中，每个经正式接入、验… | in | src/web/dashboard/other-sources-state.js:74-78（toggleOtherItem 打开/收起该 key）；src/web/dashboard/OtherSourcesGroup.vue:32；tests/e2e/dashboard/results-artist-groups.spec.js:109；tests/e2e/dashboard/task-other-sources.spec.js:118（再点只收自身） |  |
| 337-02 | 337 | G-CAND-351 | **再次点击已展开的同一条目，仅将这一来源的详情收起，其他来源不受影响**。 | in | src/web/dashboard/other-sources-state.js:76-77（index>=0 只 splice 自身）；tests/e2e/dashboard/results-artist-groups.spec.js:109；tests/e2e/dashboard/task-other-sources.spec.js:118（再点只收自身） |  |
| 337-03 | 337 | G-CAND-351 | 例如未来K/Q都已正式验收且此轮有真实记录，K与Q均已展开时再次点击K，仅收起K，Q仍展开； | in | src/web/dashboard/OtherSourcesGroup.vue:37（其余 key 仍在 expanded 内，保持展开）；tests/e2e/dashboard/results-artist-groups.spec.js:109；tests/e2e/dashboard/task-other-sources.spec.js:118（再点只收自身） |  |
| 337-04 | 337 | G-CAND-351 | 之后再点K可重新展开。 | in | src/web/dashboard/other-sources-state.js:74-78（toggleOtherItem 打开/收起该 key）；src/web/dashboard/OtherSourcesGroup.vue:32；tests/e2e/dashboard/results-artist-groups.spec.js:109；tests/e2e/dashboard/task-other-sources.spec.js:118（再点只收自身） |  |
| 337-05 | 337 | G-CAND-351 | 未验收K/Q仅为例子，不得当作当前运行成果。 | 非义务 |  | 表决过程说明（K/Q 为例子） |
| 337-06 | 337 | G-CAND-351 | 本轮仅决定**低频来源内再次点击同一来源的独立收起**：G350不同低频来源详情可同时展开不变，G349内部逐来源纵向各… | 非义务 |  | 范围声明＋复述 G345—G350（seq 331—336 已判） |
| 337-07 | 337 | G-CAND-351 | 本轮不决定切换画师任务后子详情开合是否继承、不决定父级「其他来源」总分组重复点击、不决定来源条目排序或收起后的滚动处理，… | 非义务 |  | 范围声明（继承/父组重复点击/排序交 PG72 及 G352—G354） |
| 337-08 | 337 | G-CAND-351 | **更具体局部Locked优先，不能覆盖或套用**：G301/G302右侧主分组单开和跨画师主分组继承； | 非义务 |  | 复述 G301/G302（seq 287—289 已判） |
| 337-09 | 337 | G-CAND-351 | G304—G312当前任务来源进度一次最多开一个来源子详情、重复点击收起、跨画师异常优先； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 337-10 | 337 | G-CAND-351 | G327—G333最近一轮YID/PID/DID三主卡通栏来源详情只能单开，新来源替换旧来源，再点收起，跨画师继承真实同… | 非义务 |  | 复述 G327—G333（seq 313—319 已判） |
| 337-11 | 337 | G-CAND-351 | G340—G344旧历史多轮可以同时展开且重复点击同轮仅收该轮，但不改变已有独立历史展开规则； | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 337-12 | 337 | G-CAND-351 | G221/G254/G259端口监控「其他来源端口」默认展开及无真实端口紧凑单行空状态均不变。 | 非义务 |  | 复述 G221/G254/G259（其他批次已判） |
| 337-13 | 337 | G-CAND-351 | G82对未来K/其他低频来源接入验收要求不变，K源403待验； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 337-14 | 337 | G-CAND-351 | G320—G326故障恢复可信合并和证据时序后发覆盖不变； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 337-15 | 337 | G-CAND-351 | G327—G339三主来源固定卡和三重点抓取指标不新增第四卡； | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 337-16 | 337 | G-CAND-351 | G216/R58禁止把图片文件下载成果放入S04抓取仪表盘。 | 非义务 |  | 复述 G216/R58（其他批次已判） |
| 337-17 | 337 | G-CAND-351 | 已撤销G265与排除v6.178 G272分支保持不生效。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 337-18 | 337 | G-CAND-351 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、执行或测试947份原始源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 338-01 | 338 | G-CAND-352 | 用户明确选择S04-PG72=A：当用户在S04抓取任务的真实画师/任务之间切换时，若统一「其他来源」内容分组中存在此前… | in | src/web/dashboard/other-sources-state.js:16-18,80-82（otherDetailsAfterSwitch→[] 唯一判定）；tests/e2e/dashboard/task-other-sources.spec.js:80/160（切换对象后子详情重置）；tests/e2e/dashboard/task-main-source-inherit.spec.js:58（G352 低频子详情清空） |  |
| 338-02 | 338 | G-CAND-352 | 如果新画师有对应的已正式接入、验收通过且有真实抓取/收录记录的低频来源，则其摘要可在合适的已展开父分组中显示，用户需要再… | in | src/web/dashboard/other-sources-state.js:16-18,80-82（otherDetailsAfterSwitch→[] 唯一判定）；tests/e2e/dashboard/task-other-sources.spec.js:80/160（切换对象后子详情重置）；tests/e2e/dashboard/task-main-source-inherit.spec.js:58（G352 低频子详情清空） |  |
| 338-03 | 338 | G-CAND-352 | 不得沿用旧画师的子详情展开状态，也不得展示旧画师的任何数值或证据。 | in | src/web/dashboard/TaskHistory.vue:112-116（切任务清空 otherExpanded）；TaskLastRound.vue:128-135（applyOtherSourcesSwitch）；tests/e2e/dashboard/task-other-sources.spec.js:80/160（切换对象后子详情重置）；tests/e2e/dashboard/task-main-source-inherit.spec.js:58（G352 低频子详情清空） |  |
| 338-04 | 338 | G-CAND-352 | 具体假设：K与Q未来均已正式验收，画师甲确有K、Q真实记录且K/Q子详情均展开； | 非义务 |  | 背景假设（K/Q 例子） |
| 338-05 | 338 | G-CAND-352 | 切换到仅有K真实记录的画师乙时，**K条目保留真实的乙数据摘要但K详情收起**，**Q因乙无真实记录而不显示**。 | in | src/web/dashboard/other-sources-state.js:16-18,80-82（otherDetailsAfterSwitch→[] 唯一判定）；tests/e2e/dashboard/task-other-sources.spec.js:80/160（切换对象后子详情重置）；tests/e2e/dashboard/task-main-source-inherit.spec.js:58（G352 低频子详情清空） |  |
| 338-06 | 338 | G-CAND-352 | 若乙没有任何真实低频来源，按G348隐藏整个「其他来源」内容分组。 | 非义务 |  | 复述 G348（seq 334 已判） |
| 338-07 | 338 | G-CAND-352 | 本条不把目前K403待验误判为已验收，也不伪造任何来源数据。 | 非义务 |  | 背景（K403 待验说明） |
| 338-08 | 338 | G-CAND-352 | 跨画师切换其他来源父级分组按G353继承，子详情依G352重置。 | 非义务 |  | 复述 G353（seq 339 已判） |
| 338-09 | 338 | G-CAND-352 | ； | 非义务 |  | 空句（仅分号） |
| 338-10 | 338 | G-CAND-352 | G347规定的是没有更具体覆盖时初次默认收起而非本题自动决定跨画师继承。 | 非义务 |  | 范围声明（G347 首次默认收起，非本题） |
| 338-11 | 338 | G-CAND-352 | G350同一画师的多低频来源详情可同时打开、G351重复点击同一低频来源仅收自己、G349各来源纵向单列、G346全UI… | 非义务 |  | 复述 G345—G351（seq 331—337 已判） |
| 338-12 | 338 | G-CAND-352 | **已有局部Locked优先，不能扩大覆盖范围**：G301/G302抓取任务右侧最上层主分组一次仅一组展开且切换画师保… | 非义务 |  | 复述 G301/G302（seq 287—289 已判） |
| 338-13 | 338 | G-CAND-352 | G304—G312「当前任务及来源进度」单来源详情、异常优先和跨画师继承特殊逻辑继续按原决定； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 338-14 | 338 | G-CAND-352 | G327—G333「最近一轮成果」YID/PID/DID来源卡跨画师真实同类详情继承仍有效，不能用本轮去强制收起它们； | in | src/web/dashboard/TaskHistory.vue:112-116（切任务清空 otherExpanded）；TaskLastRound.vue:128-135（applyOtherSourcesSwitch）；tests/e2e/dashboard/task-other-sources.spec.js:80/160（切换对象后子详情重置）；tests/e2e/dashboard/task-main-source-inherit.spec.js:58（G352 低频子详情清空） |  |
| 338-15 | 338 | G-CAND-352 | G221/G254/G259「端口监控」其他来源端口默认展开/空状态显示仍保持独立局部规定； | 非义务 |  | 复述 G221/G254/G259（其他批次已判） |
| 338-16 | 338 | G-CAND-352 | G340—G344历史轮次单独多开和按源展现不变。 | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 338-17 | 338 | G-CAND-352 | G82正式接入与验收要求（K源403待验）、G320—G326可信失败/恢复证据后发覆盖、G327—G339三主来源固定… | 非义务 |  | 复述 G82/G320—G326/G327—G339/G216/R58（其他批次已判） |
| 338-18 | 338 | G-CAND-352 | G265撤销、v6.178 G272排除分支继续不生效。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 338-19 | 338 | G-CAND-352 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不创建HTML、不修改、执行或测试947份源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 339-01 | 339 | G-CAND-353 | 用户明确选择S04-PG73=A：对于G345/G346统一「其他来源」内容分组且没有更具体局部Locked的界面，用户… | in | src/web/shell/store.js:40,212-215（taskUi.otherOpen 按面各持一份＋setTaskOtherOpen）；src/web/dashboard/other-sources-state.js:22-41（createOtherGroupOpen 唯一判定）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-02 | 339 | G-CAND-353 | 用户无需再点击一次父级标题，即可直接看见新画师的真实低频来源摘要； | in | src/web/dashboard/OtherSourcesGroup.vue:9,12,24（open 与 items 分离；items 由新任务载荷重算）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-03 | 339 | G-CAND-353 | 不能保留旧画师的统计或来源项。 | in | src/web/dashboard/OtherSourcesGroup.vue:9,12,24（open 与 items 分离；items 由新任务载荷重算）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-04 | 339 | G-CAND-353 | G352已经确定：**切换画师后，所有低频来源子详情一律收起**，本条仅继承父级「其他来源」已打开状态，不继承内部子详情… | in | src/web/shell/store.js:40,212-215（taskUi.otherOpen 按面各持一份＋setTaskOtherOpen）；src/web/dashboard/other-sources-state.js:22-41（createOtherGroupOpen 唯一判定）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-05 | 339 | G-CAND-353 | 例如未来K/Q都已验收，甲有K/Q且父级及K/Q详情均展开，切换到仅有K真实记录的乙：父级保持展开，显示乙的K摘要但K子… | in | src/web/shell/store.js:40,212-215（taskUi.otherOpen 按面各持一份＋setTaskOtherOpen）；src/web/dashboard/other-sources-state.js:22-41（createOtherGroupOpen 唯一判定）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-06 | 339 | G-CAND-353 | Q因乙无真实记录而不显示。 | in | src/web/dashboard/OtherSourcesGroup.vue:9,12,24（open 与 items 分离；items 由新任务载荷重算）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-07 | 339 | G-CAND-353 | K的403待验情况不因本例改变。 | 非义务 |  | 背景（K403 待验） |
| 339-08 | 339 | G-CAND-353 | 如果父级在切换前原本收起，则仍保持收起； | in | src/web/dashboard/other-sources-state.js:36-38（toggleOther 只改父组，不动子详情）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-09 | 339 | G-CAND-353 | 不能凭本条强制自动打开，也不覆盖G347规定的首次默认收起。 | in | src/web/dashboard/other-sources-state.js:36-38（toggleOther 只改父组，不动子详情）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-10 | 339 | G-CAND-353 | 如果新画师没有任何真实、已正式验收的低频来源记录，则按G348**直接隐藏整个其他来源内容分组**，而不是保留无数据的展… | in | src/web/dashboard/OtherSourcesGroup.vue:9,12,24（open 与 items 分离；items 由新任务载荷重算）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-11 | 339 | G-CAND-353 | 已有端口监控G259空状态等更具体Locked除外。 | 非义务 |  | 背景（端口监控 G259 例外） |
| 339-12 | 339 | G-CAND-353 | 本条不追加任何后台运行、自动抓取、额外通知或虚假来源。 | 非义务 |  | 背景（不追加后台运行/通知） |
| 339-13 | 339 | G-CAND-353 | 适用边界为未另有更具体局部Locked的「其他来源」**父级总分组跨画师状态**。 | 非义务 |  | 范围声明（适用边界） |
| 339-14 | 339 | G-CAND-353 | G301/G302右侧最上层主分组一次单开且跨画师继承原同类主分组； | 非义务 |  | 复述 G301/G302（seq 287—289 已判） |
| 339-15 | 339 | G-CAND-353 | G304—G312「当前任务及来源进度」一个来源子详情及异常优先/原来源继承； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 339-16 | 339 | G-CAND-353 | G327—G333「最近一轮成果」YID/PID/DID来源详情跨画师同来源继承，各自维持原Locked。 | 非义务 |  | 复述 G327—G333（seq 313—319 已判） |
| 339-17 | 339 | G-CAND-353 | G221/G254/G259端口监控其他来源端口默认展开与空状态规则优先，不被G353改为新的父级模式。 | in | src/web/dashboard/PortMonitorPage.vue:25-34（端口监控其他来源仍走既有默认展开/空状态，不套本模式）；tests/e2e/dashboard/results-artist-groups.spec.js:126；tests/e2e/dashboard/task-other-sources.spec.js:80/136/160（父组继承） |  |
| 339-18 | 339 | G-CAND-353 | G82正式接入验收/K403待验； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 339-19 | 339 | G-CAND-353 | G320—G326恢复失败可信证据后发覆盖； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 339-20 | 339 | G-CAND-353 | G327—G339固定主来源卡与完整可信抓取汇总； | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 339-21 | 339 | G-CAND-353 | G340—G344旧历史轮次； | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 339-22 | 339 | G-CAND-353 | G345—G351全UI低频来源独立分组、默认收起、无真实记录隐藏、内部逐源纵向、多详情可同时展开与独立再次点击收起，以… | 非义务 |  | 复述 G345—G352（seq 331—338 已判） |
| 339-23 | 339 | G-CAND-353 | G216/R58仅抓取收录不展示下载图片文件统计，G265撤销、v6.178 G272排除继续有效。 | 非义务 |  | 复述 G216/R58/G265/G272（其他批次已判） |
| 339-24 | 339 | G-CAND-353 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 339-25 | 339 | G-CAND-353 | 不制作HTML，不编辑、运行或测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 340-01 | 340 | G-CAND-354 | 用户明确选择S04-PG74=A：在全UI统一「其他来源」总分组中，若没有更具体局部Locked规定其他排序方式，多个已… | in | src/server/crawl/source-order.js:22-26（orderSourceKeys：登记序→来源键，稳定排序）；tests/e2e/dashboard/results-artist-groups.spec.js:94；tests/integration/crawl/results-routes.test.js:131（真库 K1/K_1 顺序一致） |  |
| 340-02 | 340 | G-CAND-354 | 保持G349的一来源一行。 | in | src/web/dashboard/OtherSourcesGroup.vue:99-102（一来源一行）；tests/e2e/dashboard/results-artist-groups.spec.js:94；tests/integration/crawl/results-routes.test.js:131（真库 K1/K_1 顺序一致） |  |
| 340-03 | 340 | G-CAND-354 | 来源顺序必须取自正式可信的来源登记/配置，不可根据示例名称臆造实际登记优先级。 | in | src/server/crawl/source-order.js:8-11（sourceRank 取 MAIN_SOURCE_KEYS 登记序，不读活动时间/抓取量）；tests/e2e/dashboard/results-artist-groups.spec.js:94；tests/integration/crawl/results-routes.test.js:131（真库 K1/K_1 顺序一致） |  |
| 340-04 | 340 | G-CAND-354 | 具体假设：未来K和Q都完成正式接入验收，可信来源登记顺序恰为K→Q； | 非义务 |  | 背景假设（K/Q 例子） |
| 340-05 | 340 | G-CAND-354 | 即便K来源最近可信活动为09:20，Q为10:10，列表仍按K在上、Q在下。 | 非义务 |  | 背景假设（时间例） |
| 340-06 | 340 | G-CAND-354 | 该时间和K/Q来源均是举例，不暗示当前K403问题已解决，也不得凭本条生成不存在的来源或抓取数据。 | 非义务 |  | 背景（K403／不生成来源） |
| 340-07 | 340 | G-CAND-354 | 正式增加新来源时按真实登记顺序确定稳定位置，不能从活动事件时间反推登记顺序。 | in | src/server/crawl/source-order.js:8-11（sourceRank 取 MAIN_SOURCE_KEYS 登记序，不读活动时间/抓取量）；tests/e2e/dashboard/results-artist-groups.spec.js:94；tests/integration/crawl/results-routes.test.js:131（真库 K1/K_1 顺序一致） |  |
| 340-08 | 340 | G-CAND-354 | 严格沿用G345/G346全UI来源可扩展及其他来源独立分组、G347首次默认收起、G348无真实记录隐藏、G349逐源… | 非义务 |  | 复述 G345—G353（seq 331—339 已判） |
| 340-09 | 340 | G-CAND-354 | 本条仅决定低频来源**条目排序**，不修改父级/子详情开合、源内抓取详情、实时数据、端口监控特殊展示或任务切换行为。 | 非义务 |  | 范围声明（仅决定排序） |
| 340-10 | 340 | G-CAND-354 | 所有更具体局部Locked及后发覆盖优先：G82来源正式接入验收和K403待验； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 340-11 | 340 | G-CAND-354 | G221/G254/G259端口监控其他来源端口默认展开/空状态； | 非义务 |  | 复述 G221/G254/G259（其他批次已判） |
| 340-12 | 340 | G-CAND-354 | G301/G302 S04任务右栏主分组与画师切换； | 非义务 |  | 复述 G301/G302（seq 287—289 已判） |
| 340-13 | 340 | G-CAND-354 | G304—G312当前进度来源Y>P>D可信异常优先、单详情； | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 340-14 | 340 | G-CAND-354 | G320—G326故障恢复合并证据和时间排序； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 340-15 | 340 | G-CAND-354 | G327—G339最近一轮YID/PID/DID固定主卡及可信抓取汇总； | 非义务 |  | 复述 G327—G339（seq 313—325 已判） |
| 340-16 | 340 | G-CAND-354 | G340—G344旧历史真实轮次倒序/轮次多开及按来源分区不变。 | 非义务 |  | 复述 G340—G344（seq 326—330 已判） |
| 340-17 | 340 | G-CAND-354 | G216/R58 S04禁止下载图片文件成果，G265已撤销、v6.178 G272排除支路仍无效。 | 非义务 |  | 复述 G216/R58/G265/G272（其他批次已判） |
| 340-18 | 340 | G-CAND-354 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不新增HTML、不修改/运行/测试947份源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 341-01 | 341 | G-CAND-355 | 用户明确选择S04-PG75=A：在S04独立内部「抓取成果」页面，页面首屏信息层级为**当前实际批次整体可信抓取/收录… | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-02 | 341 | G-CAND-355 | 先帮助用户了解本批次整体成果，再向下访问画师、来源的具体数值与证据。 | 非义务 |  | 背景（说明信息层级目的） |
| 341-03 | 341 | G-CAND-355 | 不是把独立成果页改成「抓取任务」页右栏，更不是把单画师历史从任务详情搬走。 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-04 | 341 | G-CAND-355 | 整批次汇总须来自真实任务/轮次/批次关联及可核实的数据范围，并明确统计口径、作品ID来源与收录单位； | in | src/server/crawl/results.js:112-126（overview 取 counters.batchMetrics 批次口径＋latestStatTakenAt）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-05 | 341 | G-CAND-355 | YID、PID、DID不可互换或未经可靠跨源身份映射去重直接累加为统一作品总量。 | in | src/server/crawl/results.js:121-125（三项 KPI 分 key 输出，不跨源累加为统一作品总量）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-06 | 341 | G-CAND-355 | 若总览某项数据未知或跨来源无法可靠合并，应标注未知、待核实或范围不足，不能编造、推断为0或把演示数字填入真实UI。 | in | src/server/crawl/results.js:121-125（缺值保留 null）；src/web/dashboard/KpiCard.vue:28-31（未知不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-07 | 341 | G-CAND-355 | 举例某真实批次有甲、乙两位画师，可靠批次汇总显示新收录图片页42页，则先看这项可信批次汇总，再查看甲/乙对应的真实YID… | 非义务 |  | 举例数字 |
| 341-08 | 341 | G-CAND-355 | 42、甲12/乙30等均仅用于说明，不表示实际统计。 | 非义务 |  | 举例数字（明示仅为说明） |
| 341-09 | 341 | G-CAND-355 | 本次仅锁定**独立「抓取成果」页首屏的整批次总览优先**和下方真实画师/来源明细的先后层级； | 非义务 |  | 范围声明（仅锁定首屏层级） |
| 341-10 | 341 | G-CAND-355 | 总览指标及排布、画师分组、排序、开合、搜索、筛选及分页按G356—G479与D011—D012后发有效规则； | 非义务 |  | 复述后续 G356—G479/D011—D012 |
| 341-11 | 341 | G-CAND-355 | 尚未锁定的像素设计仍不由本条擅自制定。 | 非义务 |  | 背景（像素设计未定） |
| 341-12 | 341 | G-CAND-355 | 所有已有合法抓取指标和事件可追溯，不因汇总置顶而丢失。 | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-13 | 341 | G-CAND-355 | 完整保留G280—G285四个S04内页及名称、端口监控→抓取任务→抓取成果→运行状态页签顺序、S04内顶部紧凑页签及G… | in | src/web/dashboard/DashboardPage.vue:19-28（四内页与页签顺序不变）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-14 | 341 | G-CAND-355 | G281抓取任务与整批次成果独立且单画师最近成果/历史仍归任务右栏； | in | src/web/dashboard/ResultsPage.vue:17-18（BatchKpiCards 位于画师分组之前）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-15 | 341 | G-CAND-355 | G292抓取任务左列表右详情不变； | 非义务 |  | 复述 G292（seq 278—285 已判） |
| 341-16 | 341 | G-CAND-355 | G320—G326故障与恢复后发覆盖； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 341-17 | 341 | G-CAND-355 | G327—G344单画师抓取成果、历史及真值等规则不变； | 非义务 |  | 复述 G327—G344（seq 313—330 已判） |
| 341-18 | 341 | G-CAND-355 | G345—G354全UI来源扩展与K/其他低频来源分组规则及局部例外不变； | 非义务 |  | 复述 G345—G354（seq 331—340 已判） |
| 341-19 | 341 | G-CAND-355 | G82新来源正式接入与K403待验； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 341-20 | 341 | G-CAND-355 | G216/R58 S04仅抓取与收录，不显示图片文件下载数量/结果，下载工作流仍独立； | in | src/web/dashboard/TaskGroups.vue:58（S04 明示仅抓取/收录，不含下载结果）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 341-21 | 341 | G-CAND-355 | G265撤销和v6.178 G272排除仍有效。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 341-22 | 341 | G-CAND-355 | GRILL_ONLY/NOT_RUN/NOT_TESTED，不制作HTML、不修改/执行/测试947份原始源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 342-01 | 342 | G-CAND-356 | 用户明确S04-PG76=A：S04独立「抓取成果」内页的结构为**当前实际批次整体可信抓取/收录/可靠去重总览（G35… | in | src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups 在总览之下）；src/web/dashboard/ResultsArtistGroups.vue:9-53（组内逐来源明细）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-02 | 342 | G-CAND-356 | 例如当前批次画师甲只有真实YID、PID成果、乙只有真实PID、DID成果，则甲组内看Y/P、乙组内看P/D； | in | src/server/crawl/results.js:26-58（groupOf 按 artistId 取 counters.batchMetrics({artistId})）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-03 | 342 | G-CAND-356 | 各画师、批次、轮次和来源ID关联必须对应实际可信记录，不能把同源多画师或跨源作品误合并。 | in | src/server/crawl/results.js:26-58（groupOf 按 artistId 取 counters.batchMetrics({artistId})）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-04 | 342 | G-CAND-356 | 本题只锁定独立成果页**整体总览下方明细的第一层组织方式是画师优先**。 | 非义务 |  | 范围声明（只锁定第一层组织方式） |
| 342-05 | 342 | G-CAND-356 | 画师默认开合、同开、排序、搜索筛选和分页均依G357—G479及D011—D012的后发有效规则； | 非义务 |  | 复述后续 G357—G479/D011—D012 |
| 342-06 | 342 | G-CAND-356 | 其他未锁定的像素细节不由本条擅自规定。 | 非义务 |  | 背景（像素细节未定） |
| 342-07 | 342 | G-CAND-356 | 不得擅自将「抓取任务」页右栏的最近一轮或更早历史移至独立成果页； | in | src/web/dashboard/TaskDetail.vue:46,57,62（最近一轮/更早历史仍在任务右栏，未迁至成果页）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-08 | 342 | G-CAND-356 | G292任务页左列表右详情及全部局部规则继续有效。 | 非义务 |  | 复述 G292（seq 278—285 已判） |
| 342-09 | 342 | G-CAND-356 | 画师内必须保留全部现有合法来源数据和指标，常用YID/PID/DID真实来源身份不混用； | in | src/server/crawl/results.js:26-58（groupOf 按 artistId 取 counters.batchMetrics({artistId})）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-10 | 342 | G-CAND-356 | K和其他低频来源在正式接入、验收且当前批次和画师有真实数据时，依据G345—G354的其他来源统一分组、显隐、排序、展开… | in | src/web/dashboard/ResultsPage.vue:47-56（ResultsArtistGroups 在总览之下）；src/web/dashboard/ResultsArtistGroups.vue:9-53（组内逐来源明细）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-11 | 342 | G-CAND-356 | 跨来源不同作品ID未经可信映射不得直接相加为统一已去重作品数； | in | src/server/crawl/results.js:121-125（三项 KPI 分 key，不跨源累加）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-12 | 342 | G-CAND-356 | 总览指标缺失应按可信状态标注未知，不得冒充0； | in | src/server/crawl/results.js:121-125（三项 KPI 分 key，不跨源累加）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-13 | 342 | G-CAND-356 | S04严格只显示抓取与收录，不得添加图片文件下载数或下载结果。 | in | src/web/dashboard/TaskGroups.vue:58（S04 明示仅抓取/收录）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 342-14 | 342 | G-CAND-356 | G82来源接入和K源403待验、G216/R58爬取下载分离、G280—G285四S04内页及位置、G281整体成果与个… | 非义务 |  | 复述 G82/G216/G280—G285/G281/G292/G320—G326/G327—G344/G345—G354/G355 |
| 342-15 | 342 | G-CAND-356 | G265撤销与v6.178 G272分支排除不变。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 342-16 | 342 | G-CAND-356 | GRILL_ONLY / NOT_RUN / NOT_TESTED：本轮不制作HTML、不修改、执行或测试947份项目源… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 343-01 | 343 | G-CAND-357 | 用户明确选择S04-PG77=A：在S04独立「抓取成果」页面，按G355在最上方呈现当前实际批次可信总体抓取/收录成果… | in | src/web/shell/store.js:53（expanded 默认空数组）；src/web/dashboard/ResultsArtistGroups.vue:28（v-if isOpen 才渲染详情）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-02 | 343 | G-CAND-357 | **首次进入此页面时，每位画师分组均默认收起完整详情，只展示该画师本批次可核实的简洁抓取成果摘要和实际来源提示**。 | in | src/web/dashboard/ResultsArtistGroups.vue:24-26（名称＋摘要＋实际参与来源）；:101-108（summaryText 取 group.summary）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-03 | 343 | G-CAND-357 | 点击对应画师分组才展开该画师本批次完整合法来源成果详情。 | in | src/web/shell/store.js:53（expanded 默认空数组）；src/web/dashboard/ResultsArtistGroups.vue:28（v-if isOpen 才渲染详情）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-04 | 343 | G-CAND-357 | 画师甲真实YID/PID与乙真实PID/DID仅为布局示例，不能编造实际数据。 | 非义务 |  | 举例（明示不得编造数据） |
| 343-05 | 343 | G-CAND-357 | 本题只锁定各画师分组的**首次默认开合状态**。 | 非义务 |  | 范围声明（只锁定首次默认开合） |
| 343-06 | 343 | G-CAND-357 | 多画师同时展开、独立收起、排序、搜索筛选、分页和来源详情分别按G358—G479、D011—D012执行，卡片密度仍需按… | 非义务 |  | 复述后续 G358—G479/D011—D012 |
| 343-07 | 343 | G-CAND-357 | 不能将「抓取任务」右栏的单画师最近一轮/更早历史挪至「抓取成果」页，G292与其现行交互不变。 | in | src/web/shell/store.js:53（expanded 默认空数组）；src/web/dashboard/ResultsArtistGroups.vue:28（v-if isOpen 才渲染详情）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-08 | 343 | G-CAND-357 | 画师分组摘要应仅来自该真实画师、真实批次、真实来源与合法可验证抓取/收录记录，不能将不同YID/PID/DID未经可信关… | in | src/server/crawl/results.js:52-57（summary 只取本画师本批次指标，缺值 null）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-09 | 343 | G-CAND-357 | 未知不得冒充0。 | in | src/web/dashboard/ResultsArtistGroups.vue:97-99（formatWithUnit 为 null→未知）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-10 | 343 | G-CAND-357 | 经G82正式接入验收且本批次该画师确有记录的K及其他低频来源必须保留且符合G345—G354等具体局部Locked，无记… | in | src/web/shell/store.js:53（expanded 默认空数组）；src/web/dashboard/ResultsArtistGroups.vue:28（v-if isOpen 才渲染详情）；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-11 | 343 | G-CAND-357 | S04继续严格不显示已下载图片文件数/下载成果（G216/R58）。 | in | undefined；tests/e2e/dashboard/results-artist-groups.spec.js:37（343 首次仅摘要） |  |
| 343-12 | 343 | G-CAND-357 | 既有G82、G216、G221/G254/G259、G280—G285、G281、G292、G301/G302、G304… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 343-13 | 343 | G-CAND-357 | G265撤销及v6.178 G272分支排除保持。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 343-14 | 343 | G-CAND-357 | 阶段GRILL_ONLY / NOT_RUN / NOT_TESTED：不制作HTML、不编辑、运行或测试任何947份项… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 344-01 | 344 | G-CAND-358 | 用户明确选择S04-PG78=A：在S04独立「抓取成果」页面，保持G355整批次可信抓取成果总览优先、G356下方按画… | in | src/web/dashboard/ResultsPage.vue:341-346（toggleArtist 只增删自身）；ResultsArtistGroups.vue:28（每组按 expanded 独立判断）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-02 | 344 | G-CAND-358 | 用户手动点击画师甲展开其完整合法来源成果后，再点击画师乙展开，**甲、乙两位（以及更多画师）完整成果可以同时保持展开**… | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-03 | 344 | G-CAND-358 | 新打开某画师**不自动折叠**已有的其他画师。 | in | src/web/dashboard/ResultsPage.vue:341-346（toggleArtist 只增删自身）；ResultsArtistGroups.vue:28（每组按 expanded 独立判断）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-04 | 344 | G-CAND-358 | 此为画师一级分组的同开数量，不是画师来源子详情的开合决定。 | 非义务 |  | 范围声明（画师一级，非来源子详情） |
| 344-05 | 344 | G-CAND-358 | 示例：当前真实批次若画师甲有YID/PID、画师乙有PID/DID成果，用户先展开甲再展开乙时两组各自显示其对应真实合法… | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-06 | 344 | G-CAND-358 | 两个画师的真实数据不混用。 | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-07 | 344 | G-CAND-358 | 多画师同时展开仅在独立「抓取成果」页面适用，绝不改变G301「抓取任务」右侧主分组单开、G342旧历史轮次多开、G304… | in | src/web/dashboard/task-state.js:68-70,155-157（任务页来源/最近一轮单开规则未改）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-08 | 344 | G-CAND-358 | 本题只Lock「是否允许多个画师一级成果分组同时展开」。 | 非义务 |  | 范围声明（只 Lock 画师一级多开） |
| 344-09 | 344 | G-CAND-358 | **同一画师重复点击、排序和搜索筛选依G359—G479； | 非义务 |  | 复述 G359—G479 |
| 344-10 | 344 | G-CAND-358 | 分页依D012，Y/P/D来源详情依D011； | 非义务 |  | 复述 D011/D012 |
| 344-11 | 344 | G-CAND-358 | 卡片密度仍仅在真正未决时另核**。 | 非义务 |  | 范围声明（卡片密度另核） |
| 344-12 | 344 | G-CAND-358 | 同画师重复点击结果已经由G359确定。 | 非义务 |  | 复述 G359（seq 345 已判） |
| 344-13 | 344 | G-CAND-358 | 所有成果必须可追溯至正确批次、画师、来源和真实抓取收录； | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-14 | 344 | G-CAND-358 | 不同YID/PID/DID不能未经可信映射去重就简单相加为统一作品数，未知不等于0。 | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-15 | 344 | G-CAND-358 | K及其他低频来源仅在G82正式验收并有真实记录时依G345—G354及现行局部Locked保留； | in | src/web/shell/store.js:53（expanded 数组，多 id 并存）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 多开与独立收起） |  |
| 344-16 | 344 | G-CAND-358 | S04不展示已下载图片文件数/下载成果（G216/R58）。 | 非义务 |  | 复述 G216/R58 |
| 344-17 | 344 | G-CAND-358 | 其他全部现行Locked及后发覆盖不变：G82、G216、G221/G254/G259、G280—G285四独立内页、G… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 344-18 | 344 | G-CAND-358 | G265撤销和v6.178 G272分支排除依旧。 | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 344-19 | 344 | G-CAND-358 | 阶段GRILL_ONLY / NOT_RUN / NOT_TESTED：不制作HTML、不编辑、运行或测试任何947份原… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 345-01 | 345 | G-CAND-359 | 用户明确选择S04-PG79=A：S04独立「抓取成果」页面内，点击某位画师标题展开其本批次真实合法来源成果后，**再次… | in | src/web/dashboard/ResultsPage.vue:341-346（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-02 | 345 | G-CAND-359 | 其他已经展开画师的成果分组**保持原样展开，不受影响**。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-03 | 345 | G-CAND-359 | 再次点击这个已收起的画师标题可重新展开； | in | src/web/dashboard/ResultsPage.vue:341-346（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-04 | 345 | G-CAND-359 | 同一画师的标题用于独立开合切换。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-05 | 345 | G-CAND-359 | 具体例子：假设本批次画师甲有真实YID/PID成果、画师乙有真实PID/DID成果，二者都已展开，此时再次点击画师甲标题… | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-06 | 345 | G-CAND-359 | 之后再点甲只展开甲。 | in | src/web/dashboard/ResultsPage.vue:341-346（splice 只移除该 artistId）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-07 | 345 | G-CAND-359 | 这是独立「抓取成果」页的画师一级分组，不是内部来源详情或「抓取任务」右侧主分组。 | 非义务 |  | 范围声明（画师一级，非来源详情/任务右栏主分组） |
| 345-08 | 345 | G-CAND-359 | G355整批次可信抓取成果总览先展示、G356下面先按画师分组、G357首次各画师分组仅显示摘要、G358允许多画师同时… | 非义务 |  | 复述 G355—G358（seq 341—344 已判） |
| 345-09 | 345 | G-CAND-359 | G359仅Lock同一画师标题重复点击收起**自己**； | 非义务 |  | 范围声明（只 Lock 收自己） |
| 345-10 | 345 | G-CAND-359 | 画师排序及搜索筛选依G360—G479，分页依D012，Y/P/D来源详情依D011。 | 非义务 |  | 复述 G360—G479/D012/D011 |
| 345-11 | 345 | G-CAND-359 | 必须将每个画师的结果严格限定于该画师及本批次真实抓取/收录来源，不得跨批次或跨来源未经可信去重相加，不得把未知写成0。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-12 | 345 | G-CAND-359 | 未来K及其他低频来源只有G82正式接入验收且有合法可信记录才可展示，保留G345—G354的其他来源统一分组及已Lock… | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-13 | 345 | G-CAND-359 | S04禁止展示图片文件下载数和下载结果（G216/R58）。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（data-open／aria-expanded／详情均按 isOpen(artistId)）；tests/e2e/dashboard/results-artist-groups.spec.js:51（344/345 再点只收自身） |  |
| 345-14 | 345 | G-CAND-359 | 其余全部现行Locked及后发覆盖保持：G82、G216、G221/G254/G259、G280—G285 S04四内页… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 345-15 | 345 | G-CAND-359 | G265撤销、v6.178 G272分支排除、G266视觉待验、其他工程风险未测试继续。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 345-16 | 345 | G-CAND-359 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML、不修改、运行或测试947份原始项目源… | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 346-01 | 346 | G-CAND-360 | 用户明确选择S04-PG80=A：S04独立「抓取成果」内页的**当前批次各画师成果分组按软件现有画师列表的稳定顺序展示… | in | src/server/crawl/results-routes.js:37-38（artistOrder=identity.listArtists() 既有顺序）；src/server/crawl/results.js:88-91（按 order 过滤，不按活动时间重排）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-02 | 346 | G-CAND-360 | 只继承既有列表经现行Locked定义的实际顺序，不修改、不重新定义原始画师列表自身的排序、筛选、边栏或相关其他页面； | in | src/server/crawl/results-routes.js:37-38（artistOrder=identity.listArtists() 既有顺序）；src/server/crawl/results.js:88-91（按 order 过滤，不按活动时间重排）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-03 | 346 | G-CAND-360 | 原有列表顺序变更的合法流程照旧，本题不引入自动按时间的二次排序。 | 非义务 |  | 背景（列表顺序变更流程照旧） |
| 346-04 | 346 | G-CAND-360 | 具体例子：软件现有画师列表中，画师甲排在画师乙前； | 非义务 |  | 举例 |
| 346-05 | 346 | G-CAND-360 | 本批次甲最近一次可信抓取活动是09:20、乙是10:10。 | 非义务 |  | 举例 |
| 346-06 | 346 | G-CAND-360 | 独立抓取成果页画师分组仍为甲→乙，活动时间变化后也不自动跳到乙→甲。 | in | src/server/crawl/results-routes.js:37-38（artistOrder=identity.listArtists() 既有顺序）；src/server/crawl/results.js:88-91（按 order 过滤，不按活动时间重排）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-07 | 346 | G-CAND-360 | 本例时间仅为解释顺序的假设，不构成任何真实抓取结果或运行数据。 | 非义务 |  | 举例说明（不构成真实数据） |
| 346-08 | 346 | G-CAND-360 | 只决定**独立抓取成果页的画师一级分组排序**。 | 非义务 |  | 范围声明（只决定画师一级排序） |
| 346-09 | 346 | G-CAND-360 | G355整批次可信抓取总览先展示、G356下方先按画师分组、G357首次进入各画师分组只显示摘要、G358允许多画师同时… | 非义务 |  | 复述 G355—G359（seq 341—345 已判） |
| 346-10 | 346 | G-CAND-360 | 画师实际参与范围依G361； | 非义务 |  | 复述 G361（seq 361 已判） |
| 346-11 | 346 | G-CAND-360 | 筛选搜索依G362—G479，分页依D012，来源详情依D011； | 非义务 |  | 复述 G362—G479/D012/D011 |
| 346-12 | 346 | G-CAND-360 | 其他确实未决项单独核实。 | 非义务 |  | 背景（其他未决项单独核实） |
| 346-13 | 346 | G-CAND-360 | G354其他低频来源按稳定登记顺序的排列独立保留； | in | src/server/crawl/source-order.js:22-26（来源序独立于画师序）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-14 | 346 | G-CAND-360 | G82 K及新来源必须正式接入验收，G345—G353全UI「其他来源」统一分组、显隐、开合、跨画师和局部例外保持； | 非义务 |  | 复述 G82/G345—G353 |
| 346-15 | 346 | G-CAND-360 | G304—G312当前来源进度不受影响。 | 非义务 |  | 复述 G304—G312（seq 290—312 已判） |
| 346-16 | 346 | G-CAND-360 | 禁止未经可靠去重直接合并YID/PID/DID或其他来源指标，未知不写为0； | in | src/server/crawl/results.js:121-125（缺值 null，不写 0）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-17 | 346 | G-CAND-360 | S04禁止图片文件下载结果与下载数（G216/R58）。 | in | src/web/dashboard/TaskGroups.vue:58（S04 仅抓取/收录）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 346-18 | 346 | G-CAND-360 | 所有其余现行Locked及后发覆盖不变：G82、G216、G221/G254/G259、G280—G285四独立内页、G… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 346-19 | 346 | G-CAND-360 | G265撤销、v6.178 G272分支排除、G266视觉待验、工程风险待验均不恢复或标记完成。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 346-20 | 346 | G-CAND-360 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 346-21 | 346 | G-CAND-360 | 不制作HTML，不修改、运行或测试947份真实项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 347-01 | 347 | G-CAND-361 | 用户明确选择S04-PG81=A：S04独立「抓取成果」页G355批次可信总览下方、G356画师一级成果列表，只收录**… | in | src/server/crawl/results.js:82-86,90（byArtist 只来自 listParticipation 真实参与记录）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-02 | 347 | G-CAND-361 | 不能单凭软件画师名单推断所有画师都参与； | in | src/server/crawl/results.js:89-91（orderedIds 只含真实参与画师，未参与者不入列）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-03 | 347 | G-CAND-361 | 本批次完全未参与、没有真实抓取记录的画师，不得加入此成果分组列表，也不得用「0」伪造其参与或成果。 | in | src/server/crawl/results.js:89-91（orderedIds 只含真实参与画师，未参与者不入列）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-04 | 347 | G-CAND-361 | 必须严格区分**实际参与抓取但是确认新增0**与**完全未参与**：例：软件有甲、乙、丙三画师，本批次甲有可信抓取且新收… | 非义务 |  | 举例（前提陈述） |
| 347-05 | 347 | G-CAND-361 | 乙实际执行抓取，真实新增页经核实是0； | 非义务 |  | 举例 |
| 347-06 | 347 | G-CAND-361 | 丙本批次无任何实际抓取参与记录。 | 非义务 |  | 举例 |
| 347-07 | 347 | G-CAND-361 | 成果分组必须列甲和乙，乙真实写0并保留真实过程/状态，丙不列。 | in | src/server/crawl/results.js:52-57（summary 缺值 null→未知；真实 0 保留 0）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-08 | 347 | G-CAND-361 | 0须来源于真实可核实统计，未知/无法确认不能当0； | in | src/server/crawl/results.js:52-57（summary 缺值 null→未知；真实 0 保留 0）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-09 | 347 | G-CAND-361 | 抓取失败/取消/中断等情形若存在真实参与证据，应保留记录与状态，本题不替其虚构成功成果或决定其他更细分类。 | in | src/server/crawl/results.js:82-86,90（byArtist 只来自 listParticipation 真实参与记录）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-10 | 347 | G-CAND-361 | 只限定**独立「抓取成果」页当前实际批次画师分组的入列范围**； | 非义务 |  | 范围声明（只限定入列范围） |
| 347-11 | 347 | G-CAND-361 | 不改变软件原有完整画师列表、不从其他页面删除未参与者； | 非义务 |  | 背景（不改原画师列表） |
| 347-12 | 347 | G-CAND-361 | 不等同于过滤「抓取任务」右侧历史或某个画师的以前轮次。 | 非义务 |  | 背景（不等同任务页历史过滤） |
| 347-13 | 347 | G-CAND-361 | G360的现有画师列表稳定顺序只应用于已纳入的本批次画师，不改变原列表自身排序。 | in | src/server/crawl/results.js:89-91（orderedIds 只含真实参与画师，未参与者不入列）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-14 | 347 | G-CAND-361 | 画师搜索和来源筛选依G362—G479，分页依D012； | 非义务 |  | 复述 G362—G479/D012 |
| 347-15 | 347 | G-CAND-361 | 批次切换及未锁定的组内指标排布仍须按有效规则核查。 | 非义务 |  | 范围声明（批次切换/组内排布另核） |
| 347-16 | 347 | G-CAND-361 | 保留G355整批次真实可信抓取/收录/去重总览置顶、G356画师优先分组、G357首次画师组仅摘要、G358多画师可同时… | 非义务 |  | 复述 G355—G360（seq 341—346 已判） |
| 347-17 | 347 | G-CAND-361 | 真实参入数和零成果必须来自同一批次及正确画师/来源，不把未参加的画师误计入批次参与数，不因UI只展示参入者而改变真实批次… | in | src/server/crawl/results.js:112-128（overview 取 counters.batchMetrics 全批次口径，不因列表只显示参与者而变）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-18 | 347 | G-CAND-361 | 完整保留G82新来源/K源403正式验收限制、G216/R58 S04抓取与图片文件下载严格分离、G221/G254/G… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 347-19 | 347 | G-CAND-361 | 未经可靠映射不得跨来源相加YID/PID/DID作品数，未知不得显示0。 | in | src/server/crawl/results.js:52-57（summary 缺值 null→未知；真实 0 保留 0）；tests/e2e/dashboard/results-artist-groups.spec.js:63（346/347）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 347-20 | 347 | G-CAND-361 | 撤销G265与v6.178 G272分支继续排除； | 非义务 |  | 复述 G265/G272（其他批次已判） |
| 347-21 | 347 | G-CAND-361 | G266视觉待验、17工程风险仍NOT_TESTED。 | 非义务 |  | 复述 G266/工程风险（其他批次已判） |
| 347-22 | 347 | G-CAND-361 | GRILL_ONLY / NOT_RUN / NOT_TESTED：不做HTML、不修改或执行任何947份源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 348-01 | 348 | G-CAND-362 | 用户两次提交的选择均明确为S04-PG82=A，按同一选择**仅登记一次**：为S04独立「抓取成果」内页增加专用画师搜… | in | src/web/dashboard/ResultsPage.vue:22,32-39（成果页专用 ResultsSearchBar，仅本页挂载）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-02 | 348 | G-CAND-362 | 不可把这项规则误应用到软件原有完整画师列表或「抓取任务」内页。 | in | src/web/dashboard/ResultsPage.vue:22,32-39（成果页专用 ResultsSearchBar，仅本页挂载）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-03 | 348 | G-CAND-362 | 此处只锁定搜索入口存在及其数据作用范围，不涉及UI实现和真实数据填充。 | 非义务 |  | 范围声明（只锁定入口与作用范围） |
| 348-04 | 348 | G-CAND-362 | 用户在该搜索框输入「小明」等画师查询后，筛选范围**仅限当前批次下方的画师成果分组**：仅可能显示G361规定的确实参与… | in | src/server/crawl/results.js:100-101（q 只过滤本批次参与画师集合）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-05 | 348 | G-CAND-362 | 已真实参与但可信新增为0的画师仍属于可搜索名单； | in | src/server/crawl/results.js:94-97（来源筛选与 q 均在参与集合内生效，未参与者不入列）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-06 | 348 | G-CAND-362 | 完全未参与者不得因为查询被重新加进成果列表。 | in | src/server/crawl/results.js:94-97（来源筛选与 q 均在参与集合内生效，未参与者不入列）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-07 | 348 | G-CAND-362 | 没有匹配画师时应表达无匹配，不能构造虚假成果。 | in | src/web/dashboard/ResultsPage.vue:136-139,42-45（无匹配→空态＋清空入口，不构造虚假成果）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-08 | 348 | G-CAND-362 | 搜索清空后恢复本批次实际参与的完整画师分组列表及G360已经Locked的稳定原列表顺序。 | in | src/server/crawl/results.js:100-101（q 只过滤本批次参与画师集合）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-09 | 348 | G-CAND-362 | 搜索不会修改、缩小或重算顶部G355所规定的**整批次可信抓取/收录/可靠去重总览的统计口径**。 | in | src/server/crawl/results.js:112-128（overview 在筛选后仍取批次口径，不受 q 影响）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-10 | 348 | G-CAND-362 | 批次汇总始终代表完整当前批次，而不是仅代表搜索匹配的画师； | in | src/server/crawl/results.js:112-128（overview 在筛选后仍取批次口径，不受 q 影响）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-11 | 348 | G-CAND-362 | 不得将搜索结果数量误当成批次画师参与数，不得把YID/PID/DID等无法核实去重的来源数字直接相加，不得引入图片文件下… | in | src/server/crawl/results.js:112-128（overview 在筛选后仍取批次口径，不受 q 影响）；tests/e2e/dashboard/results-search.spec.js:30（348/349）；tests/integration/crawl/results-routes.test.js:20（341/342/346/347） |  |
| 348-12 | 348 | G-CAND-362 | 本轮不锁定搜索框具体位置、视觉排布、实时还是回车后筛选、名称/账号标识匹配策略、模糊/前缀规则、输入防抖、筛选时原展开分… | 非义务 |  | 范围声明（位置/时机/匹配策略未锁，见 349—353） |
| 348-13 | 348 | G-CAND-362 | 下一道S04-PG83仅讨论独立成果页搜索执行时机； | 非义务 |  | 复述 PG83（seq 349 已判） |
| 348-14 | 348 | G-CAND-362 | 成果页及原画师列表的名称检索范围、模式、空态、控件位置、滚动、组合筛选等依G363—G375及G379等后发规则； | 非义务 |  | 复述 G363—G375/G379（seq 349—361 已判） |
| 348-15 | 348 | G-CAND-362 | 其它未明确的搜索语法或像素级体验不得由本条补造。 | 非义务 |  | 背景（不得补造） |
| 348-16 | 348 | G-CAND-362 | 。 | 非义务 |  | 空句 |
| 348-17 | 348 | G-CAND-362 | 严格沿用现行G82未来来源正式接入验收/K源403待验； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 348-18 | 348 | G-CAND-362 | G221/G254/G259端口来源默认展开与空状态； | 非义务 |  | 复述 G221/G254/G259（其他批次已判） |
| 348-19 | 348 | G-CAND-362 | G280—G285 S04四内页； | 非义务 |  | 复述 G280—G285（其他批次已判） |
| 348-20 | 348 | G-CAND-362 | G292/G300抓取任务左右栏及其独立搜索交互； | 非义务 |  | 复述 G292/G300（其他批次已判） |
| 348-21 | 348 | G-CAND-362 | G301/G302/G304—G312任务来源进度； | 非义务 |  | 复述 G301/G302/G304—G312（seq 287—312 已判） |
| 348-22 | 348 | G-CAND-362 | G320—G326失败恢复后发覆盖； | 非义务 |  | 复述 G320—G326（其他批次已判） |
| 348-23 | 348 | G-CAND-362 | G327—G344个人最近轮次及旧历史； | 非义务 |  | 复述 G327—G344（seq 313—330 已判） |
| 348-24 | 348 | G-CAND-362 | G345—G354全UI「其他来源」扩展与局部例外； | 非义务 |  | 复述 G345—G354（seq 331—340 已判） |
| 348-25 | 348 | G-CAND-362 | G355—G361批次成果页优先总览、画师优先、默认摘要、多画师展开、独立收起、稳定排序及仅纳入实际参与者。 | 非义务 |  | 复述 G355—G361（seq 341—347 已判） |
| 348-26 | 348 | G-CAND-362 | 保留G265撤销、v6.178 G272排除、G266视觉待验、17工程风险NOT_TESTED。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 348-27 | 348 | G-CAND-362 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 348-28 | 348 | G-CAND-362 | 不制作HTML，不修改、运行或测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 349-01 | 349 | G-CAND-363 | 用户三次明确重复选择S04-PG83=A，仅登记一次：S04独立「抓取成果」页面在G362所锁定的专属画师搜索框中，用户… | in | src/web/dashboard/ResultsPage.vue:295-299（@input 即时 onSearch→load，无回车/按钮）；src/web/dashboard/ResultsSearchBar.vue:8-12；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-02 | 349 | G-CAND-363 | 例如本批次120位实际参与的画师，输入「小」则显示当前可匹配的实际参与画师，继续输入「小明」则进一步按当前内容过滤； | 非义务 |  | 举例（120 位／输入「小」） |
| 349-03 | 349 | G-CAND-363 | 清空输入后立即恢复全部本批次实际参与画师。 | in | src/web/dashboard/ResultsPage.vue:300-304（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-04 | 349 | G-CAND-363 | 搜索**只能**作用于G356/G361下方的本批次实际参与画师成果分组； | in | src/server/crawl/results.js:100-101（q 只作用于本批次参与画师集合）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-05 | 349 | G-CAND-363 | 确实抓取但可信新增0的画师仍可被检索； | in | src/server/crawl/results.js:100-101（q 只作用于本批次参与画师集合）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-06 | 349 | G-CAND-363 | 完全未参与者绝不出现在结果内。 | in | src/server/crawl/results.js:100-101（q 只作用于本批次参与画师集合）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-07 | 349 | G-CAND-363 | 结果保留G360原软件画师列表稳定相对顺序，不能按输入、活动时间等擅自重排。 | in | src/server/crawl/results.js:88-91（结果保持画师列表稳定顺序）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-08 | 349 | G-CAND-363 | G355上方整批次可信抓取总览的统计范围**完全不随搜索词变化**； | in | src/server/crawl/results.js:112-128（总览不随 q 变化）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-09 | 349 | G-CAND-363 | 抓取、收录、可信去重仍保持完整本批次口径，不做搜索子集替换； | in | src/server/crawl/results.js:112-128（总览不随 q 变化）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-10 | 349 | G-CAND-363 | 不得将图片文件下载结果加入S04，不得将YID/PID/DID不同来源未经可靠去重直接相加。 | in | src/web/dashboard/TaskGroups.vue:58；src/server/crawl/results.js:121-125（三项 KPI 分 key，不跨源相加）；tests/e2e/dashboard/results-search.spec.js:30（348/349 即时筛选与清空恢复） |  |
| 349-11 | 349 | G-CAND-363 | G300「抓取任务」搜索框及其局部既定规则不受影响。 | 非义务 |  | 复述 G300（其他批次已判） |
| 349-12 | 349 | G-CAND-363 | 本轮仅Locked**搜索触发时机为输入即时筛选**，匹配字段、文本算法、搜索框位置、展开状态、无结果提示分别依G364… | 非义务 |  | 范围声明（匹配字段/算法/位置/展开/空态依 G364—G373） |
| 349-13 | 349 | G-CAND-363 | 分页依D012。 | 非义务 |  | 复述 D012 |
| 349-14 | 349 | G-CAND-363 | 仍未Locked的宽窄屏呈现由后续有效设计与验收确定。 | 非义务 |  | 背景（宽窄屏后续确定） |
| 349-15 | 349 | G-CAND-363 | 不把示例「小明」「ming123」视作实际项目数据。 | 非义务 |  | 背景（示例非真实数据） |
| 349-16 | 349 | G-CAND-363 | 严格保留全部原有现行Locked和后发覆盖：G82/K403新来源验收，G216/R58抓取与下载分离，G221/G25… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 349-17 | 349 | G-CAND-363 | 已撤销G265和排除v6.178 G272分支不复活，G266视觉待验和17项工程风险NOT_TESTED。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 349-18 | 349 | G-CAND-363 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 349-19 | 349 | G-CAND-363 | 无HTML，无947源文件编辑及运行。 | 非义务 |  | 过程标记：无 HTML／无源码运行 |
| 350-01 | 350 | G-CAND-364 | S04-PG84明确选择B：独立S04「抓取成果」页的专属画师搜索除画师列表显示名称外，还必须允许匹配**项目中真实存在… | in | src/server/crawl/results.js:16-24（fieldsOf：显示名＋有效别名＋合法账号 UID/显示名）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-02 | 350 | G-CAND-364 | 例如显示名「小明」、真实已有某平台账号「ming123」，输入「ming」也能在本批次画师成果列表中查找到小明； | 非义务 |  | 举例（解释性假设） |
| 350-03 | 350 | G-CAND-364 | 该名字与账号都是解释性假设，不是对实际源码数据的声称。 | 非义务 |  | 背景（假设声明） |
| 350-04 | 350 | G-CAND-364 | 仅可用软件既有、可验证且对该画师归属明确的账号/别名等合法字段； | in | src/server/crawl/results.js:16-24（fieldsOf：显示名＋有效别名＋合法账号 UID/显示名）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-05 | 350 | G-CAND-364 | 不得为了支持本题凭空新增账号表、别名数据、虚假的来源账户，或推定未来K源/其他待验来源已接入。 | in | src/server/crawl/results-routes.js:40-52（artistFacts：listNames 过滤 is_falsified，listAccounts 按画师）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-06 | 350 | G-CAND-364 | 若某画师没有有效别名或账号，则只按实际存在的字段匹配，不错误排除其原显示名。 | in | src/server/crawl/results.js:22（无别名/账号时 texts 只含真实存在的字段）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-07 | 350 | G-CAND-364 | 跨平台账号必须关联同一可信画师，不得错误合并不同画师。 | in | src/server/crawl/results-routes.js:40-52（artistFacts：listNames 过滤 is_falsified，listAccounts 按画师）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-08 | 350 | G-CAND-364 | 沿用G362专属搜索框、G363输入即时筛选与清空即时恢复； | 非义务 |  | 复述 G362/G363（seq 348/349 已判） |
| 350-09 | 350 | G-CAND-364 | 搜索结果**仅限G361中本批次实际参与抓取的画师**，包含真实参与且确认新增0的画师，不得将未参与者搜入； | in | src/server/crawl/results.js:83-86,100-101（搜索只过滤本批次参与集合）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-10 | 350 | G-CAND-364 | 维持G360原画师列表稳定相对顺序。 | 非义务 |  | 复述 G360（seq 346 已判） |
| 350-11 | 350 | G-CAND-364 | G355整批次可信成果总览的统计范围不随搜索词收缩，G300抓取任务页的搜索规则独立不变。 | in | src/server/crawl/results.js:112-128（总览不受 q 影响）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-12 | 350 | G-CAND-364 | S04继续仅统计抓取/收录/可信去重而不是图片文件下载； | in | src/web/dashboard/TaskGroups.vue:58；src/server/crawl/results.js:121-125（仅抓取/收录，三项 KPI 分 key）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-13 | 350 | G-CAND-364 | 来源ID不得不可信相加。 | in | src/web/dashboard/TaskGroups.vue:58；src/server/crawl/results.js:121-125（仅抓取/收录，三项 KPI 分 key）；tests/integration/crawl/results-routes.test.js:55（350/351/353）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 350-14 | 350 | G-CAND-364 | 本题只Locked**允许匹配的已有字段范围**。 | 非义务 |  | 范围声明（只 Lock 字段范围） |
| 350-15 | 350 | G-CAND-364 | 包含匹配、拼音、大小写、多关键词、搜索框、空态与过滤期间展开状态依G365—G375； | 非义务 |  | 复述 G365—G375 |
| 350-16 | 350 | G-CAND-364 | 分页依D012。 | 非义务 |  | 复述 D012 |
| 350-17 | 350 | G-CAND-364 | 保留全部现行Locked与后发覆盖，特别G82未来来源验收、G216抓取/下载区隔、G221/G254/G259其他来源… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 350-18 | 350 | G-CAND-364 | G265已撤销，v6.178 G272分支排除，G266视觉待验及17工程风险NOT_TESTED继续。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 350-19 | 350 | G-CAND-364 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 350-20 | 350 | G-CAND-364 | 无HTML、无947源文件修改/运行。 | 非义务 |  | 过程标记：无 HTML／无源码运行 |
| 351-01 | 351 | G-CAND-365 | S04-PG85明确选择A：独立S04「抓取成果」内页的画师搜索，对G364已锁定的真实画师显示名、已有合法平台账号及有… | in | src/server/search-match.js:75-86（matchesTerm 用 includes 连续包含，不限字段开头）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-02 | 351 | G-CAND-365 | 例：已有账号「ming123」，输入「123」可命中； | in | src/server/search-match.js:75-86（matchesTerm 用 includes 连续包含，不限字段开头）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-03 | 351 | G-CAND-365 | 显示名「小明」，输入「明」可命中； | in | src/server/search-match.js:75-86（matchesTerm 用 includes 连续包含，不限字段开头）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-04 | 351 | G-CAND-365 | 例子为假设，不代表实际数据。 | 非义务 |  | 举例声明 |
| 351-05 | 351 | G-CAND-365 | 仅在已有合法且实际存在的字段范围内进行文本匹配，不新增虚构账号/别名或字段； | in | src/server/crawl/results.js:16-24（字段范围＝显示名/有效别名/合法账号）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-06 | 351 | G-CAND-365 | G78已证伪的错误别名不得参与检索，不混淆不同画师和来源账号。 | in | src/server/crawl/results-routes.js:44-46（is_falsified 别名不参与检索）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-07 | 351 | G-CAND-365 | 未授权从“包含”推导拼音、拼写容错、正则、跨字段拆字拼接、多词组合或大小写不敏感，这些仍须另行明确； | 非义务 |  | 范围声明（拼音/容错/正则/多词/大小写另由 G367—G375 明确） |
| 351-08 | 351 | G-CAND-365 | 下一题PG86专门决定普通文本包含匹配的大小写语义。 | 非义务 |  | 复述 PG86（seq 353 已判） |
| 351-09 | 351 | G-CAND-365 | 保持G363即时输入筛选、清空恢复； | in | src/web/dashboard/ResultsPage.vue:295-304（即时筛选/清空恢复）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-10 | 351 | G-CAND-365 | 搜索只过滤G361本批次真实参与画师分组（包括确认新增0），维持G360原软件画师列表稳定相对排序； | in | src/server/crawl/results.js:100-101（只过滤本批次参与画师）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-11 | 351 | G-CAND-365 | G355顶部可信批次总览的统计范围不随搜索改变； | in | src/server/crawl/results.js:112-128（总览不随搜索变化）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-12 | 351 | G-CAND-365 | G216禁止下载文件结果进入S04、跨来源不得不可靠去重求和。 | in | src/web/dashboard/TaskGroups.vue:58；src/server/crawl/results.js:121-125（仅抓取/收录，不跨源相加）；tests/unit/server/search-match.test.js:24（350/351）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 351-13 | 351 | G-CAND-365 | 本项只确定S04抓取成果页已有合法画师搜索字段的关键词匹配位置。 | 非义务 |  | 范围声明（只确定匹配位置） |
| 351-14 | 351 | G-CAND-365 | 不得擅自改变G300抓取任务页搜索、画师列表已有独立UID精确定位、账号身份绑定/增删或异常筛选； | 非义务 |  | 复述 G300/G72（其他批次已判） |
| 351-15 | 351 | G-CAND-365 | 用户同轮补充的原画师列表普通名称搜索包含匹配另由G366独立限定。 | 非义务 |  | 复述 G366（seq 352 已判） |
| 351-16 | 351 | G-CAND-365 | 全部其他现行Locked及后发覆盖保留； | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 351-17 | 351 | G-CAND-365 | GRILL_ONLY/NOT_RUN/NOT_TESTED，无HTML或源码修改执行。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 352-01 | 352 | G-CAND-366 | 用户在明确S04-PG85=A后追加要求“名称搜索的设置也适配到画师列表搜索去”，并明确询问画师列表Grill进度。 | 非义务 |  | 复述用户追加原话与进度询问 |
| 352-02 | 352 | G-CAND-366 | 本项将**连续关键词可出现在字段任意位置**的普通名称搜索语义应用到现有500px画师列表侧栏，不只在S04抓取成果页生… | in | src/server/identity/repository.js:123-133（searchArtists：artist_name LIKE %term% AND is_falsified=0）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-03 | 352 | G-CAND-366 | 例：画师列表中真实显示名「小明」，普通名称查询「明」亦命中； | in | src/server/identity/repository.js:123-133（searchArtists：artist_name LIKE %term% AND is_falsified=0）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-04 | 352 | G-CAND-366 | 真实已登记且未证伪的别名若包含关键词中间文字也可命中。 | in | src/server/identity/repository.js:123-133（searchArtists：artist_name LIKE %term% AND is_falsified=0）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-05 | 352 | G-CAND-366 | 只为交互规范，不代表源码已实现或已测试。 | 非义务 |  | 表决过程说明（「只为交互规范」） |
| 352-06 | 352 | G-CAND-366 | 画师列表普通名称搜索**继续使用原先获授权的字段范围**（已存在的画师名称、列表名、有效别名等）； | in | src/server/identity/repository.js:123-133（searchArtists：artist_name LIKE %term% AND is_falsified=0）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-07 | 352 | G-CAND-366 | 绝不可把G364的成果页合法账号字段范围不经单独选择直接套用到旧列表，亦不可创造新账号/别名、恢复G78被证伪的错误历史… | in | src/server/identity/repository.js:123-133（searchArtists：artist_name LIKE %term% AND is_falsified=0）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-08 | 352 | G-CAND-366 | G72已经Locked的已入库画师平台+稳定账号UID只读**精确定位**与原项目UID/URL/PID/YID输入回车… | 非义务 |  | 复述 G72（其他批次已判） |
| 352-09 | 352 | G-CAND-366 | 必须保持G193“人工待办异常筛选与画师名称搜索互斥”、G197“非生效搜索关键词草稿保留”、G200/G204已锁定的… | 非义务 |  | 复述 G193/G197/G200/G204/G129/G126（其他批次已判） |
| 352-10 | 352 | G-CAND-366 | 不得把S04抓取成果页G361当前批次参与画师限制误应用到原画师列表。 | in | src/server/artist-panel/query.js:32-64,78（无批次参与过滤，列表仍为全部在册画师）；tests/integration/crawl/results-routes.test.js:55（同函数口径）；tests/unit/server/search-match.test.js:24（350/351） |  |
| 352-11 | 352 | G-CAND-366 | 不得由本轮擅改原画师列表输入触发时机、搜索位置、分页、排序、拼音、多关键词和大小写处理。 | 非义务 |  | 范围声明（未改输入时机/位置/分页/排序/拼音/多词/大小写） |
| 352-12 | 352 | G-CAND-366 | 本项属于**同轮用户明示的跨页面适配补充**而不是重新全面Grill或验收整个画师列表。 | 非义务 |  | 背景（属同轮跨页面适配补充） |
| 352-13 | 352 | G-CAND-366 | G355—G365抓取成果页和全局来源扩展规则继续生效； | 非义务 |  | 复述 G355—G365（seq 341—351 已判） |
| 352-14 | 352 | G-CAND-366 | 纯设计交接，不制作HTML、不修改或运行947份源码，所有实现及工程风险仍NOT_TESTED。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 353-01 | 353 | G-CAND-367 | 用户明确S04-PG86选择A：独立S04「抓取成果」页G363/G364/G365已有的普通画师搜索以及原画师列表G3… | in | src/server/search-match.js:13-15（foldText 统一小写，字段与关键词同一折叠）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-02 | 353 | G-CAND-367 | 例：真实已登记的名称/账号/有效别名「Ming123」，在该页面合法可搜索的字段范围内，输入「ming」「MING」「M… | in | src/server/search-match.js:75-86（matchesTerm 折叠后 includes 连续包含）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-03 | 353 | G-CAND-367 | 名称/账号均只是说明性例子，不能声称已有这些真实数据。 | 非义务 |  | 举例声明 |
| 353-04 | 353 | G-CAND-367 | G364抓取成果页可搜索字段仅限真实显示名、已有合法账号/有效别名； | in | src/server/crawl/results.js:16-24；src/server/artist-panel/query.js:65-79（两页字段范围不变）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-05 | 353 | G-CAND-367 | G366画师列表普通名称搜索仅限其原已授权字段，不因本轮增加搜索字段。 | in | src/server/crawl/results.js:16-24；src/server/artist-panel/query.js:65-79（两页字段范围不变）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-06 | 353 | G-CAND-367 | G78已证伪错误别名不得参与搜索； | in | src/server/crawl/results-routes.js:44-46（is_falsified 别名不参与）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-07 | 353 | G-CAND-367 | 原有G72平台+稳定UID只读**精确定位**及原项目身份识别/绑定路径不受大小写或包含搜索规则扩展，不能把平台UID精… | in | src/server/identity/identify.js:47（UID/URL 输入仍走身份识别路径，未改为模糊匹配）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-08 | 353 | G-CAND-367 | 保持G363输入即时筛选、清空恢复； | in | src/web/dashboard/ResultsPage.vue:295-304（即时筛选/清空恢复）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-09 | 353 | G-CAND-367 | G361当前批次真实参与画师范围（包括确认新增0）； | 非义务 |  | 复述 G361（seq 347 已判） |
| 353-10 | 353 | G-CAND-367 | G360稳定排序； | 非义务 |  | 复述 G360（seq 346 已判） |
| 353-11 | 353 | G-CAND-367 | G355整批次可信成果总览不随搜索改变； | in | src/server/crawl/results.js:112-128（总览不随搜索变化）；tests/unit/server/search-match.test.js:17（353）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 353-12 | 353 | G-CAND-367 | G193/G197画师列表人工待办异常筛选与名称搜索互斥及草稿保留，G200/G204已确定退出规则仍有效； | 非义务 |  | 复述 G193/G197/G200/G204（其他批次已判） |
| 353-13 | 353 | G-CAND-367 | G216禁止图片文件下载结果进入S04。 | 非义务 |  | 复述 G216/R58（其他批次已判） |
| 353-14 | 353 | G-CAND-367 | 本条仅确定普通文本搜索的拉丁字母大小写语义，**不另行决定**中文拼音检索、日文罗马音、模糊容错、正则、多关键词、搜索框… | 非义务 |  | 范围声明（拼音/罗马音/容错/正则/多词/位置/分页未锁） |
| 353-15 | 353 | G-CAND-367 | 所有既有Locked和后发覆盖保留。 | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 353-16 | 353 | G-CAND-367 | 仅Grill设计记录，不做HTML、不修改或运行947份原始源码； | 非义务 |  | 过程标记：不做 HTML、不修改源码 |
| 353-17 | 353 | G-CAND-367 | NOT_RUN/NOT_TESTED。 | 非义务 |  | 过程标记 NOT_RUN/NOT_TESTED |
| 354-01 | 354 | G-CAND-368 | 用户明确S04-PG87选择B：S04「抓取成果」页与原画师列表各自的普通画师名称文本搜索，**支持从真实已登记中文画师… | in | src/server/search-match.js:62-69（pinyinMatches 对中文显示名派生全拼/首字母）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-02 | 354 | G-CAND-368 | 例：真实中文显示名「小明」，并未另登记xiaoming为别名或账号时，也可用xiaoming搜到该画师； | in | src/server/search-match.js:62-69（pinyinMatches 对中文显示名派生全拼/首字母）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-03 | 354 | G-CAND-368 | 纯示例，不代表真实记录或已实现功能。 | 非义务 |  | 举例声明 |
| 354-04 | 354 | G-CAND-368 | 此为搜索派生表示，不写入新别名、不新增账号、不修改原身份数据或自动将不同画师合并。 | in | src/server/search-match.js:62-69（pinyinMatches 对中文显示名派生全拼/首字母）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-05 | 354 | G-CAND-368 | 保持G364成果页授权字段：真实显示名、已有合法账号、有效别名； | in | src/server/crawl/results.js:16-24（pinyinNames 只放 facts.name；别名/账号只走普通包含）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-06 | 354 | G-CAND-368 | G366原画师列表保持原有合法名称/列表名/有效别名等普通检索字段。 | in | src/server/artist-panel/query.js:71-77（列表页拼音派生只对 row.name）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-07 | 354 | G-CAND-368 | **本轮只对真实中文画师显示名称增加拼音搜索能力**，不自动把平台UID或其他非名称字段纳入拼音检索，不扩大跨页面字段授… | in | src/server/crawl/results.js:16-24（pinyinNames 只放 facts.name；别名/账号只走普通包含）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-08 | 354 | G-CAND-368 | G78已证伪错误别名不得参与搜索； | in | src/server/crawl/results-routes.js:44-46（is_falsified 别名不参与）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-09 | 354 | G-CAND-368 | G72平台+稳定UID只读精确定位必须保持精确且不受模糊/拼音匹配影响。 | in | src/server/identity/identify.js:47（UID/URL 身份识别路径独立，未改）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-10 | 354 | G-CAND-368 | 保持G365/G366普通文本连续任意位置包含匹配、G367拉丁字母大小写不敏感、G363成果页输入即时筛选与清空恢复、… | in | src/server/search-match.js:13-15,75-86（普通包含＋大小写折叠）；tests/unit/server/search-match.test.js:44（354）；:70（354 数据覆盖）；:31（354/355 授权边界）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 354-11 | 354 | G-CAND-368 | 中文显示名完整拼音与逐字首字母匹配依G369； | 非义务 |  | 复述 G369（seq 355 已判） |
| 354-12 | 354 | G-CAND-368 | 音节分隔、异读字、日文罗马音、拼写纠错及未单独锁定的实现/性能细节不因本条自动成为新增功能； | 非义务 |  | 范围声明（音节/异读/罗马音/纠错未锁） |
| 354-13 | 354 | G-CAND-368 | 多关键词、分页及搜索框定位依各自后发有效条款。 | 非义务 |  | 复述后续条款（G373—G479） |
| 355-01 | 355 | G-CAND-369 | 用户明确S04-PG88选择B：在S04独立「抓取成果」页和原画师列表已有的普通画师名称搜索中，针对真实已登记的中文画师… | in | src/server/search-match.js:30-58,68（matchFrom mode='initials' 逐字首字母）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-02 | 355 | G-CAND-369 | 例：中文显示名称「小明」可用xiaoming以及xm命中，即使系统未单独登记这两个字符串为别名或账号。 | in | src/server/search-match.js:62-69（pinyinMatches 先全拼后首字母）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-03 | 355 | G-CAND-369 | 该例不代表真实用户数据库或已实现的功能。 | 非义务 |  | 举例声明 |
| 355-04 | 355 | G-CAND-369 | 保持G368的中文显示名拼音检索、G365/G366的合法普通文本包含匹配、G367的英文字母大小写不敏感、G363的成… | in | src/server/search-match.js:30-58,68（matchFrom mode='initials' 逐字首字母）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-05 | 355 | G-CAND-369 | 新增首字母缩写只是中文显示名称的**搜索派生表达**，不得写入新别名/账号、改动身份映射、自动合并画师或使未验收来源获得… | in | src/server/search-match.js:30-58,68（matchFrom mode='initials' 逐字首字母）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-06 | 355 | G-CAND-369 | 保持各页面既有授权检索字段边界：G364成果页显示名称、真实已有合法账号及有效别名，G366画师列表沿用自己已有的名称/… | in | src/server/crawl/results.js:16-24；src/server/artist-panel/query.js:71-77（字段边界不变）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-07 | 355 | G-CAND-369 | G78已证伪错误别名必须排除； | in | src/server/crawl/results-routes.js:44-46（证伪别名排除）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-08 | 355 | G-CAND-369 | G72平台+稳定UID的只读精确定位继续是精确查询，不能按拼音、缩写或普通模糊搜索匹配。 | in | src/server/identity/identify.js:47（UID 精确定位独立）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-09 | 355 | G-CAND-369 | G193/G197原画师列表异常筛选与名称搜索互斥及未保存草稿边界保持。 | 非义务 |  | 复述 G193/G197（其他批次已判） |
| 355-10 | 355 | G-CAND-369 | 保持G360稳定排序、G361只列本批次确实参与抓取的画师（确认新增0仍保留）、G355批次总览不受画师搜索筛选、G21… | in | src/server/crawl/results.js:100-101,112-128；src/web/dashboard/TaskGroups.vue:58（范围/总览/无下载）；tests/unit/server/search-match.test.js:50（355）；:56（354/355 多音字）；:31（354/355 授权边界） |  |
| 355-11 | 355 | G-CAND-369 | G82来源验收及其他所有现行Locked和后发覆盖不变。 | 非义务 |  | 复述 G82（seq 331-03 已判） |
| 356-01 | 356 | G-CAND-370 | 用户明确 S04-PG89=A：S04 独立「抓取成果」页的画师搜索有非空查询但本批次没有任何符合既定合法检索字段的画师… | in | src/web/dashboard/ResultsPage.vue:42-45（results-search-empty：明确空态＋results-empty-clear）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-02 | 356 | G-CAND-370 | 可加简短引导「请尝试其他关键词，或清空搜索」。 | in | src/web/dashboard/labels.js:331,333（RESULTS_SEARCH_CLEAR／RESULTS_SEARCH_EMPTY 文案）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-03 | 356 | G-CAND-370 | 不能仅保留一块无提示的空白区域。 | in | src/web/dashboard/ResultsPage.vue:42-45（results-search-empty：明确空态＋results-empty-clear）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-04 | 356 | G-CAND-370 | 用户触发「清空搜索」后立即清除本页画师搜索词，并恢复本批次所有实际参与抓取画师的成果摘要列表，沿用 G363 的即时筛选… | in | src/web/dashboard/ResultsPage.vue:300-304（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-05 | 356 | G-CAND-370 | 不得更改画师自身的抓取数据、当前批次标识或原画师列表。 | in | src/web/dashboard/ResultsPage.vue:300-304（clearSearch 即时恢复）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-06 | 356 | G-CAND-370 | 搜索无匹配不等于没有画师参加该批次，更不等于抓取新增0，须与 G361「确实参与本批次但已确认新增0仍显示」及「完全未参… | in | src/server/crawl/results.js:103-109（total 只来自筛后参与集合，与批次无参与区分）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-07 | 356 | G-CAND-370 | 搜索无匹配状态**不应覆盖或重算** G355 顶部整批次真实可信成果总览。 | in | src/server/crawl/results.js:112-128（总览不重算）；tests/e2e/dashboard/results-search.spec.js:52（356 空态与清空） |  |
| 356-08 | 356 | G-CAND-370 | 保持 G362独立搜索入口、G363输入即时筛选、G364合法显示名/账号/别名、G365包含匹配、G366原画师列表字… | 非义务 |  | 复述 G362—G369（seq 348—355 已判） |
| 356-09 | 356 | G-CAND-370 | 保持 G72平台稳定UID精确只读定位、G78已证伪错误别名排除、G193/G197异常筛选与名称搜索互斥； | 非义务 |  | 复述 G72/G78/G193/G197（其他批次已判） |
| 356-10 | 356 | G-CAND-370 | G82来源验收、G216仪表盘禁图片文件下载统计、G280—G285 S04四内页、G292抓取任务左右栏、G300任务… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 356-11 | 356 | G-CAND-370 | 本轮只决定**S04成果页的画师搜索无匹配结果区显示及清空操作**； | 非义务 |  | 范围声明（只决定无匹配区） |
| 356-12 | 356 | G-CAND-370 | 不扩展到原画师列表无匹配样式，不决定搜索框具体位置、分页、滚动显隐、中文多音字消歧、日文罗马音、多关键词语法或全批次无参… | 非义务 |  | 范围声明（不扩展到列表样式/多音字/多词等） |
| 356-13 | 356 | G-CAND-370 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、执行或测试947份原始源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 357-01 | 357 | G-CAND-371 | 用户明确S04-PG90=A：S04独立「抓取成果」内页的**画师搜索栏放在顶部可信整批次成果总览之后、下方本批次实际参… | in | src/web/dashboard/ResultsPage.vue:18-30（总览→rp__toolbar（搜索）→画师分组）；tests/e2e/dashboard/results-search.spec.js:18（357 位置与独占一行） |  |
| 357-02 | 357 | G-CAND-371 | 保持G355「整批次可信成果总览在前」的层级，不将搜索栏塞入整批次数据卡片本体，也不放到「画师成果」标题右侧做紧凑内联框… | in | src/web/dashboard/ResultsPage.vue:18-30（总览→rp__toolbar（搜索）→画师分组）；tests/e2e/dashboard/results-search.spec.js:18（357 位置与独占一行） |  |
| 357-03 | 357 | G-CAND-371 | 示例：当前批次有120位真实参与画师，首屏先展示完整批次可信去重/收录总览，再单独一行显示「搜索本批次画师……」，下方按… | 非义务 |  | 举例（120 位画师） |
| 357-04 | 357 | G-CAND-371 | 搜索不得过滤或重算G355整批次统计； | in | src/server/crawl/results.js:112-128（总览不随搜索变化）；tests/e2e/dashboard/results-search.spec.js:18（357 位置与独占一行） |  |
| 357-05 | 357 | G-CAND-371 | 新增0和无匹配严格按G361/G370区分。 | 非义务 |  | 复述 G361/G370（seq 347/356 已判） |
| 357-06 | 357 | G-CAND-371 | 本轮仅锁定S04成果页专用搜索栏的层级位置及独立一行的自适应排布，不设固定像素宽度或额外大卡框，不移动G285/G289… | in | src/web/dashboard/ResultsPage.vue:21-22（独占一行、位于分组之前）；tests/e2e/dashboard/results-search.spec.js:18（357 位置与独占一行） |  |
| 357-07 | 357 | G-CAND-371 | **用户后发补充的该搜索栏下滑隐藏、上滑出现另见G-CAND-372**，须一同继承； | 非义务 |  | 复述 G372（seq 358 已判） |
| 357-08 | 357 | G-CAND-371 | 不擅自扩展到其他画师列表搜索框、分页和其它模块。 | 非义务 |  | 背景（不扩展其他搜索框） |
| 357-09 | 357 | G-CAND-371 | 保留G72平台UID只读精确定位、G78证伪错误别名排除、G193/G197异常筛选与名称搜索互斥、G82新增图源须验收… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 357-10 | 357 | G-CAND-371 | GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 357-11 | 357 | G-CAND-371 | 不制作HTML、不修改或运行947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 358-01 | 358 | G-CAND-372 | 用户在S04-PG90=A后明确补充「也按下滑消失上滑出现处理」：**仅针对本次已选择的S04「抓取成果」独立画师搜索栏… | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；:162-164；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-02 | 358 | G-CAND-372 | 浏览该成果页向下滚动时搜索栏智能隐藏； | in | src/web/shell/scroll-visibility.js:34-47（下滑隐藏、一上滑立即重现、页顶可见，无阈值延迟）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-03 | 358 | G-CAND-372 | 用户只要向上滚动就立即重新显示，不必返回顶部。 | in | src/web/shell/scroll-visibility.js:34-47（下滑隐藏、一上滑立即重现、页顶可见，无阈值延迟）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-04 | 358 | G-CAND-372 | 这是用户单独追加的确定需求，不是悬而未决的滚动显隐，优先覆盖R100的「搜索时的滚动显隐待决定」历史表述。 | 非义务 |  | 表决过程（覆盖 R100 历史表述） |
| 358-05 | 358 | G-CAND-372 | 此显隐**只改变搜索栏在视野内的可见性**，不得自动清除已输入关键字、已经合法筛出的画师范围、画师分组展开状态、当前真实… | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-06 | 358 | G-CAND-372 | 隐藏后上滑重现时仍可继续输入。 | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-07 | 358 | G-CAND-372 | 不得重置G355完整可信批次总览、将搜索结果误当下载结果或伪造未知来源数据。 | in | src/web/dashboard/ResultsPage.vue:21（只作用于 rp__toolbar，不动分组/总览/页签）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-08 | 358 | G-CAND-372 | 与G289四个S04内页签、G300抓取任务左栏搜索/状态筛选智能显隐保持相同「下滑隐藏、上滑立即显示」体验，**三个控… | in | src/web/shell/scroll-visibility.js:34-47（下滑隐藏、一上滑立即重现、页顶可见，无阈值延迟）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-09 | 358 | G-CAND-372 | G300只针对抓取任务左栏独立滚动； | in | src/web/shell/scroll-visibility.js:34-47（下滑隐藏、一上滑立即重现、页顶可见，无阈值延迟）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-10 | 358 | G-CAND-372 | 本题针对抓取成果页有效浏览滚动，不能将任务右栏滚动或画师列表滚动联动成成果页搜索栏的强制显隐。 | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；:162-164；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-11 | 358 | G-CAND-372 | G288/G291独立内页滚动记忆及同次运行浏览状态保留继续有效。 | 非义务 |  | 复述 G288/G291（seq 274/277 已判） |
| 358-12 | 358 | G-CAND-372 | 按G371继续保持搜索栏处于完整批次成果总览下方、画师成果列表上方独占一行的原始信息层级； | in | src/web/dashboard/ResultsPage.vue:21（v-scroll-visibility=getScrollContainer）；:162-164；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-13 | 358 | G-CAND-372 | 隐藏与重现是可见性变化，不应导致页面内容跳跃或遮挡合法控件。 | in | src/web/dashboard/ResultsPage.vue:21（只作用于 rp__toolbar，不动分组/总览/页签）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-14 | 358 | G-CAND-372 | 若搜索框正在输入、使用键盘或触屏，须可继续操作且保持焦点可达性； | in | src/web/dashboard/ResultsPage.vue:22（:value="ui.q"，搜索词存会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同一 sv-hidden 机制） |  |
| 358-15 | 358 | G-CAND-372 | 滚动阈值、动画时长与具体技术机制属实施/可视验收，本轮不擅自锁定。 | 非义务 |  | 范围声明（阈值/时长属实施与可视验收） |
| 358-16 | 358 | G-CAND-372 | 保留所有现行G72/G78/G82/G193/G197/G216/G280—G285/G289/G292/G300/G3… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 358-17 | 358 | G-CAND-372 | 此轮仅登记已明确的后发显隐规则，不制作HTML、不修改、执行或测试947份源码； | 非义务 |  | 过程标记：不做 HTML、不修改源码 |
| 358-18 | 358 | G-CAND-372 | GRILL_ONLY / NOT_RUN / NOT_TESTED。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 359-01 | 359 | G-CAND-373 | 用户明确S04-PG91=A：**独立S04「抓取成果」页面中，搜索关键词导致画师分组暂时不匹配、从可见成果列表消失，不… | in | src/web/shell/store.js:53（expanded 会话态数组）；src/web/dashboard/ResultsPage.vue:341-346（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-02 | 359 | G-CAND-373 | 只要仍属于当前批次真实参与画师，关键词改变或清空后，该画师重新匹配进入结果列表时，必须延续其搜索前由用户操作确定的展开或… | in | src/server/crawl/results.js:100-101（搜索只过滤 groups，不触碰 expanded）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-03 | 359 | G-CAND-373 | 已展开者继续展开，原本收起者继续收起。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（渲染按 isOpen(artistId)，过滤不影响状态）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-04 | 359 | G-CAND-373 | 具体例子：真实参与本批次抓取的画师甲和画师乙此前都已手动展开。 | 非义务 |  | 举例 |
| 359-05 | 359 | G-CAND-373 | 输入“甲”后只显示甲，乙暂时不可见但乙的“已展开”状态不改变； | in | src/server/crawl/results.js:100-101（搜索只过滤 groups，不触碰 expanded）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-06 | 359 | G-CAND-373 | 清空输入时乙重新出现仍展开，甲仍展开。 | 非义务 |  | 举例 |
| 359-07 | 359 | G-CAND-373 | 若乙在过滤前是收起摘要，则恢复后仍收起； | 非义务 |  | 举例 |
| 359-08 | 359 | G-CAND-373 | 不能因为恢复显示而自动强制全展开。 | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（渲染按 isOpen(artistId)，过滤不影响状态）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-09 | 359 | G-CAND-373 | 搜索对画师成果分组的**可见性过滤**与G357—G359的**手动展开状态**是两个独立状态：G357初次进入默认各画… | in | src/web/dashboard/ResultsArtistGroups.vue:15,21,28（渲染按 isOpen(artistId)，过滤不影响状态）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-10 | 359 | G-CAND-373 | 输入即时搜索G362/G363、G364—G369的合法名称/账号/别名及拼音检索规则、G370搜索无匹配与清空恢复、G… | 非义务 |  | 复述 G362—G370（seq 348—356 已判） |
| 359-11 | 359 | G-CAND-373 | 搜索关键词不改G355整批次统计口径。 | 非义务 |  | 复述 G355（seq 341 已判） |
| 359-12 | 359 | G-CAND-373 | 与G371/G372成果页搜索栏独占一行和下滑隐藏上滑立即出现协调：搜索栏的显示/隐藏、输入过滤与画师展开状态各独立； | in | src/web/shell/store.js:53（expanded 会话态数组）；src/web/dashboard/ResultsPage.vue:341-346（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-13 | 359 | G-CAND-373 | 不得由工具栏隐藏重现、单纯滚动、搜索清空等操作擅自重置或删除此前用户展开状态。 | in | src/web/shell/store.js:53（expanded 会话态数组）；src/web/dashboard/ResultsPage.vue:341-346（toggleArtist 只改 expanded）；tests/e2e/dashboard/results-search.spec.js:66（359 过滤后再现仍保持原展开态） |  |
| 359-14 | 359 | G-CAND-373 | 本题只规定同一页面/当前批次浏览上下文内搜索暂时过滤的状态保留，不决定跨重启持久化或切换批次后所有展开状态如何恢复。 | 非义务 |  | 范围声明（不决定跨重启/切批次恢复） |
| 359-15 | 359 | G-CAND-373 | 全量保留G72只读精确UID、G78错误别名排除、G82新增来源验证门槛、G193/G197异常筛选与名称搜索互斥、G2… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 359-16 | 359 | G-CAND-373 | G265撤销、G272未采用分支、G266视觉待验收均不变。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 359-17 | 359 | G-CAND-373 | GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 359-18 | 359 | G-CAND-373 | 不生成HTML、不修改或运行947份源码。 | 非义务 |  | 过程标记：不生成 HTML、不修改源码 |
| 360-01 | 360 | G-CAND-374 | 用户明确S04-PG92=B：**S04 独立「抓取成果」页的专属画师搜索区，不额外显示搜索匹配的画师数量，也不显示「匹… | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-02 | 360 | G-CAND-374 | 仅按既定搜索条件和真实批次参与范围展示过滤后的画师成果分组； | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-03 | 360 | G-CAND-374 | 不能自行增加独立计数标签、搜索栏角标或数量文案。 | in | src/web/dashboard/ResultsPage.vue:47-56（只渲染 ResultsArtistGroups，无匹配计数元素）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-04 | 360 | G-CAND-374 | 例如本批次确实参与抓取的画师共120位，输入「小明」后可信查询仅匹配3位：直接显示这3位的成果分组，保持G360已有稳定… | 非义务 |  | 举例 |
| 360-05 | 360 | G-CAND-374 | 不在画师搜索栏、画师成果标题旁新增「匹配3/120」「3位画师」等计数提示。 | 非义务 |  | 背景（不新增计数提示） |
| 360-06 | 360 | G-CAND-374 | 此例是解释假设，不代表软件实际数据。 | 非义务 |  | 举例声明 |
| 360-07 | 360 | G-CAND-374 | 搜索无匹配继续按照G370，在画师成果列表区展示「本批次没有匹配的画师」及真实可操作的「清空搜索」，而不是以「0/120… | in | src/web/dashboard/ResultsPage.vue:42-45（无匹配→空态＋清空入口，不以 0/N 代替）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-08 | 360 | G-CAND-374 | 清空后按G361恢复全部本批次实际参与画师。 | 非义务 |  | 复述 G361（seq 347 已判） |
| 360-09 | 360 | G-CAND-374 | 搜索词变化/清空不会重置G373各画师原展开或收起状态。 | 非义务 |  | 复述 G373（seq 359 已判） |
| 360-10 | 360 | G-CAND-374 | 禁止将**搜索匹配画师数**混同抓取新增图片页数、已收录作品数、来源工作量、下载文件数或G355整批次可信统计指标。 | in | src/server/crawl/results.js:112-128（总览不随搜索重算）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-11 | 360 | G-CAND-374 | G355顶部整批次总览始终保持原可信统计，不因搜索过滤重算； | in | src/server/crawl/results.js:112-128（总览不随搜索重算）；tests/e2e/dashboard/results-search.spec.js:80（360/361 无匹配计数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377） |  |
| 360-12 | 360 | G-CAND-374 | G216与下载文件数量隔离。 | 非义务 |  | 复述 G216/R58 |
| 360-13 | 360 | G-CAND-374 | 原G72平台稳定UID只读精确定位、G78已证伪别名排除、G82新来源准入、G193/G197名称搜索与异常筛选互斥、G… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 360-14 | 360 | G-CAND-374 | **仅本轮 PG92=B**，不将本题扩大成移除其它原有、已确认的合法计数或功能。 | 非义务 |  | 范围声明（不扩大到移除其他计数） |
| 360-15 | 360 | G-CAND-374 | G265已撤销、G272不采用、G266视觉未验收均不改变。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 360-16 | 360 | G-CAND-374 | GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 360-17 | 360 | G-CAND-374 | 不制作HTML，不修改/运行/测试任何947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 361-01 | 361 | G-CAND-375 | 用户明确S04-PG93=B：仅在S04独立「抓取成果」内页的专属画师文本搜索中，输入包含空格分隔的多个关键词时，应先拆… | in | src/server/search-match.js:90-92（matchesTerms = terms.every(matchesTerm)）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-02 | 361 | G-CAND-375 | 不能将多个词作为任意一个词匹配（OR），也不能仅凭其中一词命中就展示画师。 | in | src/server/search-match.js:90-92（matchesTerms = terms.every(matchesTerm)）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-03 | 361 | G-CAND-375 | 单关键词仍遵守G365的连续文本包含匹配。 | in | src/server/search-match.js:75-86（单词仍走连续包含/折叠/拼音）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-04 | 361 | G-CAND-375 | 各关键词允许命中**同一画师的不同已授权、真实合法字段**，例如真实画师显示名「小明」、软件已有合法平台账号「ming1… | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-05 | 361 | G-CAND-375 | 两个关键词也可以分别命中同一画师其他G364准许的已登记真实别名等合法文本，不得产生或伪造账号/别名。 | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-06 | 361 | G-CAND-375 | 严格**按画师实体逐个求AND**，不能将画师甲名称命中「小明」与另一个画师乙账号命中「ming」拼接成一个符合全部条件… | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-07 | 361 | G-CAND-375 | 不能把不同来源的作品ID、图片文件下载量或未经核实身份映射当作画师名称搜索字段。 | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-08 | 361 | G-CAND-375 | 画师入列仍严格受G361当前批次真实参与范围限制； | 非义务 |  | 复述 G361（seq 347 已判） |
| 361-09 | 361 | G-CAND-375 | 参与但确认新增0的画师不得被排除。 | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-10 | 361 | G-CAND-375 | 分词后每个关键词依旧沿用G365连续包含、G367英文大小写不敏感、G368中文显示名完整拼音与G369逐字首字母缩写等… | in | src/server/search-match.js:75-86（单词仍走连续包含/折叠/拼音）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-11 | 361 | G-CAND-375 | G364搜索范围仍为显示名/已有合法账号与别名，不扩大到未登记或已证伪别名（G78）； | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-12 | 361 | G-CAND-375 | 平台稳定UID精确定位（G72）独立且不因此变成模糊查询。 | in | src/server/identity/identify.js:47（UID/URL 精确定位路径独立）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-13 | 361 | G-CAND-375 | G363随输入即时筛选、G370无匹配明确空状态与可操作清空搜索、G371位置全宽独占行、G372下滑隐藏上滑显示、G3… | 非义务 |  | 复述 G363—G374（seq 349—360 已判） |
| 361-14 | 361 | G-CAND-375 | 顶部G355整批次可信成果总览不因过滤重新计数，不混入下载统计（G216）。 | in | src/server/crawl/results.js:99-101（逐词对同一画师 fieldsOf 求 AND）；tests/unit/server/search-match.test.js:62（361 多关键词逐词 AND、可跨字段）；tests/integration/crawl/results-routes.test.js:78（354/355/361） |  |
| 361-15 | 361 | G-CAND-375 | 本规则**只适用于成果页的多关键词组合**，不自动把空格AND同步扩展到原「画师列表」的搜索框； | 非义务 |  | 范围声明（只适用成果页多词） |
| 361-16 | 361 | G-CAND-375 | 其他画师列表已经单独锁定的包含匹配、拼音、大小写等规则保持原样。 | 非义务 |  | 复述列表页既有规则（seq 352 已判） |
| 361-17 | 361 | G-CAND-375 | 成果页文本多词匹配按G375执行，与来源筛选按G379取交集； | 非义务 |  | 复述 G379（seq 365 已判） |
| 361-18 | 361 | G-CAND-375 | 其他未锁定的引号、全角分隔语法与原画师列表多词行为不能据此推导。 | 非义务 |  | 范围声明（引号/全角语法不由此推导） |
| 361-19 | 361 | G-CAND-375 | 完整保留G82新来源正式注册验收与K403待验、G193/G197搜索异常筛选互斥、G280—G285四内页、G289/… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 361-20 | 361 | G-CAND-375 | G265撤销、v6.178 G272不纳入、G266视觉待验收、17项工程未测试风险继续保留。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 361-21 | 361 | G-CAND-375 | 严格GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、运行或测试947份源码。 | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 362-01 | 362 | G-CAND-376 | 用户对同一题先后发出PG94=B和PG94=A两条消息； | 非义务 |  | 表决过程（同题先后两条消息） |
| 362-02 | 362 | G-CAND-376 | **按最后发出的明确选择PG94=A登记**，先前B仅是已被最新选择覆盖的消息，不登记为Locked、不产生双状态。 | 非义务 |  | 表决过程（按最后 PG94=A 登记） |
| 362-03 | 362 | G-CAND-376 | 仅在S04独立「抓取成果」页增加**按真实合法抓取来源筛选本批次实际参与画师**的控件入口。 | in | src/web/dashboard/ResultsSourceFilter.vue:5-30（成果页来源筛选控件）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-04 | 362 | G-CAND-376 | 来源选项必须来自软件真实已有、**正式接入和通过必要验收**的抓取来源，并以本批次可信数据及其来源身份为基础； | in | src/server/crawl/results-routes.js:53-59（候选只取 source_adapter.state='active'）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-05 | 362 | G-CAND-376 | 典型示例为已满足准入条件且有实际记录的Y、P、D。 | 非义务 |  | 举例 |
| 362-06 | 362 | G-CAND-376 | 其他合法来源只有正式登记、通过验收且有可信记录，才可按G82/相关Locked纳入候选； | in | src/server/crawl/results-routes.js:53-59（候选只取 source_adapter.state='active'）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-07 | 362 | G-CAND-376 | 不得因为设计中提到来源字母就创造新的来源或声称其已经可用。 | in | src/server/crawl/results-routes.js:53-59（候选只取 source_adapter.state='active'）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-08 | 362 | G-CAND-376 | K403仍需正式验收； | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 362-09 | 362 | G-CAND-376 | 来源筛选多选、OR匹配、与文本AND、默认与互斥、恢复全部、位置与窄屏适配分别依G377—G390。 | 非义务 |  | 复述 G377—G390（seq 363—378 已判） |
| 362-10 | 362 | G-CAND-376 | 未接入来源不能伪装可选。 | in | src/server/crawl/results-routes.js:53-59（候选只取 source_adapter.state='active'）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-11 | 362 | G-CAND-376 | 。 | 非义务 |  | 空句 |
| 362-12 | 362 | G-CAND-376 | 选中某一来源（例如P）时，下方画师成果分组只显示**当前批次有可靠P来源实际抓取参与记录**的画师； | in | src/server/crawl/results.js:94-97（选中来源→只保留该来源有真实参与记录的画师）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-13 | 362 | G-CAND-376 | 例如甲本批次仅有Y抓取、乙有Y和P、丙仅D，则选P后只列乙。 | 非义务 |  | 举例 |
| 362-14 | 362 | G-CAND-376 | 不能按新增成果数量是否大于0来判断参与：真实参与P来源但确认新增0页仍需显示； | in | src/server/crawl/results.js:94-97（选中来源→只保留该来源有真实参与记录的画师）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-15 | 362 | G-CAND-376 | 参与记录缺乏可靠证明时不得虚报已参与或新增为0。 | in | src/server/crawl/results.js:94-97（选中来源→只保留该来源有真实参与记录的画师）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-16 | 362 | G-CAND-376 | 来源筛选**只影响独立成果页下方画师分组的可见范围**，不修改G355顶部整个批次可信抓取成果总览数值及其统计口径、不改… | in | src/server/crawl/results.js:112-128（总览取批次口径，不随筛选变化）；tests/e2e/dashboard/results-source-filter.spec.js:17/26/41；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 362-17 | 362 | G-CAND-376 | 展示依旧使用G360原画师列表稳定顺序及G357—G359真实既有展开状态逻辑。 | 非义务 |  | 复述 G357—G360（seq 341—346 已判） |
| 362-18 | 362 | G-CAND-376 | 保留G362—G375已经Locked的专属画师文本搜索、即时筛选、合法字段、包含匹配、大小写不敏感、拼音与首字母、无匹… | 非义务 |  | 复述 G362—G375（seq 348—361 已判） |
| 362-19 | 362 | G-CAND-376 | PG94只决定**增设来源筛选入口**，不擅定筛选控件具体位置、来源默认值、单选/多选、多个来源之间的AND/OR关系、… | 非义务 |  | 范围声明（不擅定位置/默认值/单选多选/AND-OR） |
| 362-20 | 362 | G-CAND-376 | 均交后续真正未决Grill。 | 非义务 |  | 背景（交后续 Grill） |
| 362-21 | 362 | G-CAND-376 | 不改变原画师列表页面的搜索字段、名称搜索、UID精确定位或异常筛选互斥（G72、G78、G193/G197）； | 非义务 |  | 复述 G72/G78/G193/G197（其他批次已判） |
| 362-22 | 362 | G-CAND-376 | 不改变G280—G285的S04四内页、G289内页签、G292/G300任务页布局与滚动、G320—G375当前成果/… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 362-23 | 362 | G-CAND-376 | 撤销G265、排除v6.178 G272、G266旧视觉待验收、17项工程风险NOT_TESTED继续保留。 | 非义务 |  | 复述 G265/G272/G266（其他批次已判） |
| 362-24 | 362 | G-CAND-376 | GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 |  | 过程标记 GRILL_ONLY/NOT_RUN/NOT_TESTED |
| 362-25 | 362 | G-CAND-376 | 不制作HTML，不修改/运行/测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 363-01 | 363 | G-CAND-377 | 独立「抓取成果」页G376来源筛选支持同时勾选多个正式接入、登记验收且本批次有可信抓取参与记录的合法来源； | in | src/web/dashboard/ResultsPage.vue:306-323（toggleSource 多选增删，互不清除其他选中项）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 多选与计数）；:17（366/376 默认全部） |  |
| 363-02 | 363 | G-CAND-377 | 切换或取消一个来源时不自动清除其他选中来源。 | in | src/web/dashboard/ResultsPage.vue:306-323（toggleSource 多选增删，互不清除其他选中项）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 多选与计数）；:17（366/376 默认全部） |  |
| 363-03 | 363 | G-CAND-377 | 例如同时选择Y和P属于有效多选状态； | 非义务 |  | 举例 |
| 363-04 | 363 | G-CAND-377 | 来源多选采用任一来源OR匹配，依G378。 | 非义务 |  | 复述 G378（seq 364 已判） |
| 363-05 | 363 | G-CAND-377 | 。 | 非义务 |  | 空句 |
| 363-06 | 363 | G-CAND-377 | 多选来源组合、默认选项和文本搜索AND组合依G378—G380及后发G规则； | 非义务 |  | 复述 G378—G380（seq 364—366 已判） |
| 363-07 | 363 | G-CAND-377 | 其他未锁定控件位置依后发有效规则； | 非义务 |  | 背景（控件位置依后发规则） |
| 363-08 | 363 | G-CAND-377 | 顶部G355可信整批次总览不变，G361实际参与、G216抓取下载分离及G82/K403验收限制不变。 | in | src/server/crawl/results.js:94-97（selected 多值 OR 过滤）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 多选与计数）；:17（366/376 默认全部） |  |
| 363-09 | 363 | G-CAND-377 | 仅新增PG95=B； | 非义务 |  | 范围声明（仅新增 PG95=B） |
| 363-10 | 363 | G-CAND-377 | G72、G78、G82、G193/G197、G216、G280—G285、G289、G292、G300、G320—G37… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 363-11 | 363 | G-CAND-377 | 不修改或运行947份原源码。 | 非义务 |  | 过程标记：不修改或运行源码 |
| 364-01 | 364 | G-CAND-378 | 独立「抓取成果」页G377多选合法来源时，按任意一个选中来源存在可信本批次抓取参与记录即匹配画师（OR），不要求画师同时… | in | src/server/crawl/results.js:94-97（selected.some(key => byArtist.has(key))＝来源 OR）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 364-02 | 364 | G-CAND-378 | 示例勾选Y、P：甲仅Y、乙Y+P、丙仅P、丁P+D均显示； | in | src/server/crawl/results.js:94-97（selected.some(key => byArtist.has(key))＝来源 OR）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 364-03 | 364 | G-CAND-378 | 戊仅D不显示。 | in | src/server/crawl/results.js:94-97（selected.some(key => byArtist.has(key))＝来源 OR）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 364-04 | 364 | G-CAND-378 | 参与但新增0仍算参与，不可按新增量错误排除。 | in | src/server/crawl/results.js:83-86（参与记录为准，不按新增量判断）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 364-05 | 364 | G-CAND-378 | 本OR仅限定成果页合法抓取来源之间的匹配，不修改G375画师搜索空格多词AND、不套用到原画师列表。 | in | src/server/crawl/results.js:94-97（selected.some(key => byArtist.has(key))＝来源 OR）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 364-06 | 364 | G-CAND-378 | 来源与文本搜索组合及来源默认值依G379/G380； | 非义务 |  | 复述 G379/G380（seq 365/366 已判） |
| 364-07 | 364 | G-CAND-378 | 控件位置依后发有效规则。 | 非义务 |  | 背景（控件位置依后发规则） |
| 364-08 | 364 | G-CAND-378 | G72、G78、G82、G193/G197、G216、G280—G285、G289、G292、G300、G320—G37… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 364-09 | 364 | G-CAND-378 | 顶部G355整批次可信总览不变，未验收K403不得成为来源候选，947份源码原字节不改。 | in | src/server/crawl/results-routes.js:53-59（未 active 的 K 不入候选）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373）；tests/integration/crawl/results-routes.test.js:55（350/351/353） |  |
| 365-01 | 365 | G-CAND-379 | 独立「抓取成果」页同时设置合法抓取来源筛选与画师文本搜索时，两个筛选条件之间采用AND：画师必须同时满足已选来源条件和文… | in | src/server/crawl/results.js:94-101（先来源 OR 过滤，再文本 terms AND 过滤）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-02 | 365 | G-CAND-379 | 来源筛选内部继续按G378对多选合法来源采用OR； | in | src/server/crawl/results.js:95-97（来源内部 OR）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-03 | 365 | G-CAND-379 | 文本搜索内部继续按G375对空格分隔多关键词采用AND； | in | src/server/search-match.js:90-92（文本内部多词 AND）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-04 | 365 | G-CAND-379 | 不得将两层组合逻辑混淆或扩展至原画师列表。 | in | src/server/crawl/results.js:94-101（先来源 OR 过滤，再文本 terms AND 过滤）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-05 | 365 | G-CAND-379 | 例如勾选Y和P，搜索「星空」：仅Y来源的「星空」和Y+P来源的「星空猫」显示； | in | src/server/crawl/results.js:94-101（先来源 OR 过滤，再文本 terms AND 过滤）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-06 | 365 | G-CAND-379 | 仅P来源的「月亮」和仅D来源的「星空少女」均不显示。 | in | src/server/crawl/results.js:94-101（先来源 OR 过滤，再文本 terms AND 过滤）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-07 | 365 | G-CAND-379 | 仅有可信参与记录而新增0的画师仍可按来源条件匹配。 | in | src/server/crawl/results.js:83-86（参与记录为准，新增 0 仍参与）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-08 | 365 | G-CAND-379 | 顶部G355完整可信批次总览不受筛选影响； | in | src/server/crawl/results.js:112-128（总览不随筛选变化）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-09 | 365 | G-CAND-379 | G72、G78、G82、G193/G197、G216、G280—G285、G289、G292、G300、G320—G37… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 365-10 | 365 | G-CAND-379 | 未验收K403不可作为筛选来源。 | in | src/server/crawl/results-routes.js:53-59（K403 不入候选）；tests/e2e/dashboard/results-source-filter.spec.js:26；tests/integration/crawl/results-routes.test.js:55 |  |
| 365-11 | 365 | G-CAND-379 | 来源筛选默认“全部来源”、互斥、末项取消与控件位置依G380—G383； | 非义务 |  | 复述 G380—G383（seq 366—369 已判） |
| 365-12 | 365 | G-CAND-379 | 其它合法来源条件及视觉体验另按有效条款。 | 非义务 |  | 背景（其他条件另按有效条款） |
| 365-13 | 365 | G-CAND-379 | ； | 非义务 |  | 空句 |
| 365-14 | 365 | G-CAND-379 | 不制作HTML，不修改或运行947份真实源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 366-01 | 366 | G-CAND-380 | 首次进入独立「抓取成果」页时，合法抓取来源筛选默认选中「全部来源」，下方展示本批次所有可信参与画师，不因默认来源过滤而隐… | in | src/web/shell/store.js:57-59（resultsUi.allSources 默认 true）；src/web/dashboard/ResultsPage.vue:215（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 首次默认全部、请求不带 sources） |  |
| 366-02 | 366 | G-CAND-380 | 用户主动选择具体来源后，继续遵循G377多选、G378来源间OR及G379来源与文本搜索AND； | 非义务 |  | 复述 G377—G379（seq 363—365 已判） |
| 366-03 | 366 | G-CAND-380 | 「全部」切换/清空及控件位置依后发有效规则； | 非义务 |  | 复述后发规则 |
| 366-04 | 366 | G-CAND-380 | 同次运行切换S04内页再返回时，来源选择已由后发G395锁定为保留； | in | src/web/shell/store.js:57-59（resultsUi.allSources 默认 true）；src/web/dashboard/ResultsPage.vue:215（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 首次默认全部、请求不带 sources） |  |
| 366-05 | 366 | G-CAND-380 | D012=B规定先对现行来源与名称筛选后的真实画师集合做每页20位的页码分页，切换结果页码不得擅自清空筛选。 | in | src/server/crawl/results.js:9,103-109（PAGE_SIZE=20，先筛后分页，页码钳到有效范围）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 首次默认全部、请求不带 sources） |  |
| 366-06 | 366 | G-CAND-380 | 同次运行切换S04内页后来源筛选保持依G395； | in | src/web/shell/store.js:57-59（resultsUi.allSources 默认 true）；src/web/dashboard/ResultsPage.vue:215（allSources 时不带 sources 参数）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 首次默认全部、请求不带 sources） |  |
| 366-07 | 366 | G-CAND-380 | 其余未明确跨重启保存的业务浏览上下文不得由此推导，G296已锁定的UI分栏比例除外。 | 非义务 |  | 范围声明（跨重启不由此推导） |
| 366-08 | 366 | G-CAND-380 | 。 | 非义务 |  | 空句 |
| 366-09 | 366 | G-CAND-380 | 顶部G355可信批次总览不变，G82来源验收、G216抓取下载分离及G72、G78、G193/G197、G280—G28… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 366-10 | 366 | G-CAND-380 | 不引入未验收K403，不制作HTML、不修改或运行947份源码。 | 非义务 |  | 背景（不引入未验收 K403） |
| 367-01 | 367 | G-CAND-381 | 独立「抓取成果」页来源筛选中，「全部来源」与任意具体来源互斥：首次进入按G380默认选择全部； | in | src/web/dashboard/ResultsPage.vue:306-311（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 互斥与计数） |  |
| 367-02 | 367 | G-CAND-381 | 用户点击Y等具体来源时自动取消「全部」； | in | src/web/dashboard/ResultsPage.vue:306-311（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 互斥与计数） |  |
| 367-03 | 367 | G-CAND-381 | 可继续选择P等多个具体来源，遵循G377多选和G378来源间OR。 | in | src/web/dashboard/ResultsPage.vue:306-311（「全部」状态下点具体来源→取消全部并置为该来源）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 互斥与计数） |  |
| 367-04 | 367 | G-CAND-381 | 用户点击「全部来源」时，清除所有具体来源勾选并恢复全部合法来源参与画师； | in | src/web/dashboard/ResultsPage.vue:324-329（点「全部」→清空具体来源）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 互斥与计数） |  |
| 367-05 | 367 | G-CAND-381 | 来源筛选与文本搜索之间仍按G379的AND组合，G375多关键词AND保持不变。 | 非义务 |  | 复述 G379/G375（seq 365/361 已判） |
| 367-06 | 367 | G-CAND-381 | 本题不决定取消最后一个具体来源后的状态、控件位置、清空操作、跨页返回恢复； | 非义务 |  | 范围声明（末项取消/位置/清空/跨页恢复未锁） |
| 367-07 | 367 | G-CAND-381 | G82验收限制、G216抓取下载分离、G355可信完整批次总览及全部既有Locked/后发覆盖保持不变； | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 367-08 | 367 | G-CAND-381 | 不引入未验收K403。 | 非义务 |  | 背景（不引入未验收 K403） |
| 368-01 | 368 | G-CAND-382 | 独立抓取成果页来源筛选中，用户取消最后一个具体来源勾选后，立即自动选中「全部来源」，恢复显示所有合法来源的本批次可信参与… | in | src/web/dashboard/ResultsPage.vue:311-319（取消最后一个→allSources=true、sources=null）；tests/e2e/dashboard/results-source-filter.spec.js:41（368 取消最后一个自动回到全部） |  |
| 368-02 | 368 | G-CAND-382 | 不得停留在全未选中的最终状态。 | in | src/web/dashboard/ResultsPage.vue:311-319（取消最后一个→allSources=true、sources=null）；tests/e2e/dashboard/results-source-filter.spec.js:41（368 取消最后一个自动回到全部） |  |
| 368-03 | 368 | G-CAND-382 | 若仍有其他具体来源被选中，只取消被点击的来源并保留其余来源，不提前恢复「全部」。 | in | src/web/dashboard/ResultsPage.vue:312-315（仍有其他来源时只移除被点击项）；tests/e2e/dashboard/results-source-filter.spec.js:41（368 取消最后一个自动回到全部） |  |
| 368-04 | 368 | G-CAND-382 | G380首次默认全部、G381全部与具体来源互斥、G377多选、G378来源OR、G379来源与搜索AND、G375文本… | 非义务 |  | 复述 G375—G381（seq 361—367 已判） |
| 368-05 | 368 | G-CAND-382 | G82验收、G216抓取下载分离及G355完整批次总览不变。 | 非义务 |  | 复述 G82/G216/G355 |
| 368-06 | 368 | G-CAND-382 | 本题不决定控件位置、跨页恢复、清空按钮； | 非义务 |  | 范围声明（控件位置/跨页恢复/清空未锁） |
| 368-07 | 368 | G-CAND-382 | 未验收K403不列为合法来源。 | 非义务 |  | 背景（K403 不列为合法来源） |
| 369-01 | 369 | G-CAND-383 | 独立「抓取成果」页中，画师文本搜索框独占上方一行； | in | src/web/dashboard/ResultsPage.vue:21-30（rp__toolbar 纵向：搜索栏一行、来源筛选下一行）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 位置与同步显隐） |  |
| 369-02 | 369 | G-CAND-383 | 合法抓取来源筛选控件在搜索框下方独立占一行，不与搜索输入框左右并排挤占宽度。 | in | src/web/dashboard/ResultsSourceFilter.vue:56-61（rsf 纵向、width:100%，不与输入框并排）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 位置与同步显隐） |  |
| 369-03 | 369 | G-CAND-383 | 只确定来源筛选与搜索框的相对排布； | 非义务 |  | 范围声明（只确定相对排布） |
| 369-04 | 369 | G-CAND-383 | G371搜索栏独占一行以及既有搜索栏滚动显隐、G289局部页签显隐均保持有效，不从本题推断来源筛选是否跟随搜索栏一起显隐… | in | src/web/shell/scroll-visibility.js:34-47（搜索栏既有滚动显隐未改）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 位置与同步显隐） |  |
| 369-05 | 369 | G-CAND-383 | G375多关键词AND、G376合法来源过滤、G377来源多选、G378来源间OR、G379来源与搜索AND、G380默… | 非义务 |  | 复述 G375—G382（seq 361—368 已判） |
| 369-06 | 369 | G-CAND-383 | 不改变G355完整可信批次总览、G82来源验收、G216抓取下载分离； | 非义务 |  | 复述 G355/G82/G216 |
| 369-07 | 369 | G-CAND-383 | 不引入未验收K403。 | 非义务 |  | 背景（不引入未验收 K403） |
| 369-08 | 369 | G-CAND-383 | 控件具体尺寸、窄屏响应式、跨页状态恢复、清空按钮另行Grill； | 非义务 |  | 背景（尺寸/窄屏/恢复/清空另 Grill） |
| 369-09 | 369 | G-CAND-383 | 不制作HTML、不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 370-01 | 370 | G-CAND-384 | 独立「抓取成果」页的来源筛选位于搜索框下方（G383），两者按此前已Locked的搜索栏滚动显隐规则作为同一组合一起隐藏… | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同步显隐） |  |
| 370-02 | 370 | G-CAND-384 | 向下滚动触发原有搜索栏隐藏时，来源筛选同步隐藏； | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同步显隐） |  |
| 370-03 | 370 | G-CAND-384 | 向上滚动触发搜索栏出现时，来源筛选同步出现，不新增独立显隐条件。 | in | src/web/shell/scroll-visibility.js:34-47（同一指令，无第二套显隐条件）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同步显隐） |  |
| 370-04 | 370 | G-CAND-384 | 显隐仅改变视觉展示，不清除已输入的搜索关键词、已选具体来源或「全部来源」状态； | in | src/web/dashboard/ResultsPage.vue:22-29（:value/:selected 绑定会话态，隐藏不清空）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同步显隐） |  |
| 370-05 | 370 | G-CAND-384 | 筛选结果保持连续。 | in | src/web/dashboard/ResultsPage.vue:21（rp__toolbar 同时包住搜索栏与来源筛选，共用同一 v-scroll-visibility）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 同步显隐） |  |
| 370-06 | 370 | G-CAND-384 | 不修改G371/G372、G375—G383、原有滚动触发条件、动画、时机或其他现行Locked和后发覆盖； | 非义务 |  | 复述 G371/G372/G375—G383（seq 357—369 已判） |
| 370-07 | 370 | G-CAND-384 | 不决定新的控件布局问题。 | 非义务 |  | 背景（不决定新布局问题） |
| 370-08 | 370 | G-CAND-384 | 仅设计登记； | 非义务 |  | 范围声明（仅设计登记） |
| 370-09 | 370 | G-CAND-384 | 不制作HTML，不修改、运行或测试947份真实源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 371-01 | 371 | G-CAND-385 | 抓取成果页来源筛选按钮随窗口可用宽度自动换行，展示全部合法来源，不采用单行横向滚动。 | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（flex-wrap: wrap，无单行横向滚动）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 窄屏换行、不限高、无内部滚动） |  |
| 371-02 | 371 | G-CAND-385 | 不隐藏、折叠或截断多出的来源按钮； | in | src/web/dashboard/ResultsSourceFilter.vue:19-28（全部合法来源逐 chip 渲染，不折叠/截断/隐藏）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 窄屏换行、不限高、无内部滚动） |  |
| 371-03 | 371 | G-CAND-385 | 行数按来源数量及可用宽度自然变化。 | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（flex-wrap: wrap，无单行横向滚动）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 窄屏换行、不限高、无内部滚动） |  |
| 371-04 | 371 | G-CAND-385 | 来源筛选仍位于搜索框下方，和搜索栏按G384同步显隐； | 非义务 |  | 复述 G384（seq 370 已判） |
| 371-05 | 371 | G-CAND-385 | G375—G384筛选逻辑不变。 | 非义务 |  | 复述 G375—G384（seq 361—370 已判） |
| 371-06 | 371 | G-CAND-385 | 仅设计登记； | 非义务 |  | 范围声明（仅设计登记） |
| 371-07 | 371 | G-CAND-385 | 不制作HTML，不修改、运行或测试947份真实源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 372-01 | 372 | G-CAND-386 | 抓取成果页来源筛选按钮按可用宽度自动换行，来源筛选区域不设置最大高度限制，全部合法来源直接展示。 | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（不设 max-height、无 overflow 内部滚动）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372） |  |
| 372-02 | 372 | G-CAND-386 | 不设置来源筛选区域内部滚动条，不折叠、截断或隐藏来源； | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（不设 max-height、无 overflow 内部滚动）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372） |  |
| 372-03 | 372 | G-CAND-386 | 画师成果列表自然排在来源筛选区域下方。 | in | src/web/dashboard/ResultsPage.vue:47-56（画师分组自然排在筛选区域之后）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372） |  |
| 372-04 | 372 | G-CAND-386 | 继续遵守G384来源筛选与搜索栏同步显隐、G385窄屏自动换行及此前全部来源筛选Locked。 | 非义务 |  | 复述 G384/G385（seq 370/371 已判） |
| 372-05 | 372 | G-CAND-386 | 仅登记Grill设计； | 非义务 |  | 范围声明（仅登记 Grill 设计） |
| 372-06 | 372 | G-CAND-386 | 不制作HTML，不修改、运行或测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 373-01 | 373 | G-CAND-387 | 抓取成果页来源筛选区域显示当前已选具体合法来源的数量； | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（countText：全部→「全部来源」，否则「已选 N 个来源」）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 计数实时更新） |  |
| 373-02 | 373 | G-CAND-387 | 例如同时勾选Y和P时显示“已选 2 个来源”，取消P后实时更新为“已选 1 个来源”。 | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（countText：全部→「全部来源」，否则「已选 N 个来源」）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 计数实时更新） |  |
| 373-03 | 373 | G-CAND-387 | 选中“全部”时显示“全部来源”，不将“全部”计为一个具体来源； | in | src/web/dashboard/labels.js:339（RESULTS_SELECTED_COUNT 文案唯一来源）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 计数实时更新） |  |
| 373-04 | 373 | G-CAND-387 | 数量仅统计当前勾选的合法具体来源，不统计文本搜索关键词。 | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（countText：全部→「全部来源」，否则「已选 N 个来源」）；tests/e2e/dashboard/results-source-filter.spec.js:26（367/373 计数实时更新） |  |
| 373-05 | 373 | G-CAND-387 | 保持G375—G386及其他现行Locked、后发覆盖； | 非义务 |  | 复述 G375—G386（seq 361—372 已判） |
| 373-06 | 373 | G-CAND-387 | 顶部完整批次可信总览不受影响。 | 非义务 |  | 复述 G355（seq 341 已判） |
| 373-07 | 373 | G-CAND-387 | 仅登记Grill设计； | 非义务 |  | 范围声明（仅登记 Grill 设计） |
| 373-08 | 373 | G-CAND-387 | 不制作HTML，不修改、运行或测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 374-01 | 374 | G-CAND-388 | 抓取成果页来源筛选的已选数量提示与“抓取来源”标题位于同一行，显示在标题右侧，不在来源按钮下方单独占行。 | in | src/web/dashboard/ResultsSourceFilter.vue:6-9（标题与计数同一行，计数在标题右侧）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 计数在标题右侧） |  |
| 374-02 | 374 | G-CAND-388 | 显示内容沿用G387：选中具体来源时为“已选 N 个来源”，选中“全部”时为“全部来源”； | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（文案沿用 G387）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 计数在标题右侧） |  |
| 374-03 | 374 | G-CAND-388 | 不改变来源筛选及文本搜索逻辑。 | 非义务 |  | 背景（不改变筛选逻辑） |
| 374-04 | 374 | G-CAND-388 | 来源按钮仍独立放在搜索框下方、窄屏自动换行且不限制高度； | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（按钮独立换行、不限高）；tests/e2e/dashboard/results-source-filter.spec.js:52（374/369/370 计数在标题右侧） |  |
| 374-05 | 374 | G-CAND-388 | 来源区域与搜索栏同步显隐。 | 非义务 |  | 复述 G384（seq 370 已判） |
| 374-06 | 374 | G-CAND-388 | 仅登记Grill设计； | 非义务 |  | 范围声明（仅登记 Grill 设计） |
| 374-07 | 374 | G-CAND-388 | 不制作HTML，不修改、运行或测试947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 375-01 | 375 | G-CAND-389 | 抓取成果页“抓取来源”标题右侧的已选来源数量提示，在窗口宽度不足以同行完整容纳时，自动换到下一行。 | in | src/web/dashboard/ResultsSourceFilter.vue:62-67（rsf__head flex-wrap: wrap，宽度不足换行）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 含计数自动换行） |  |
| 375-02 | 375 | G-CAND-389 | 保留完整文字“已选 N 个来源”或“全部来源”，不缩写、不截断。 | in | src/web/dashboard/labels.js:338-339（完整文字，无缩写/截断）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 含计数自动换行） |  |
| 375-03 | 375 | G-CAND-389 | 宽度充足时仍放在标题右侧； | in | src/web/dashboard/ResultsSourceFilter.vue:62-67（rsf__head flex-wrap: wrap，宽度不足换行）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 含计数自动换行） |  |
| 375-04 | 375 | G-CAND-389 | 来源按钮仍独立位于其下，自动换行且不限高度。 | in | src/web/dashboard/ResultsSourceFilter.vue:76-81（按钮独立换行、不限高）；tests/e2e/dashboard/results-source-filter.spec.js:73（371/375/372 含计数自动换行） |  |
| 375-05 | 375 | G-CAND-389 | 不改变G375—G388及全部其他有效Locked、后发覆盖； | 非义务 |  | 复述 G375—G388（seq 361—374 已判） |
| 375-06 | 375 | G-CAND-389 | 仅登记Grill设计，不制作HTML、不修改或运行源码。 | 非义务 |  | 过程标记：仅登记 Grill 设计、不修改源码 |
| 376-01 | 376 | G-CAND-390 | 当抓取成果页来源筛选处于“全部”选中状态时，“抓取来源”标题右侧的状态提示显示完整文字“全部来源”，不显示“共 N 个来… | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（allSelected→RESULTS_ALL_SOURCES，不显示总数）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 计数显示「全部来源」） |  |
| 376-02 | 376 | G-CAND-390 | 选中具体合法来源时，仍按G387显示“已选 N 个来源”； | in | src/web/dashboard/ResultsSourceFilter.vue:47-50（allSelected→RESULTS_ALL_SOURCES，不显示总数）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 计数显示「全部来源」） |  |
| 376-03 | 376 | G-CAND-390 | 全部按钮不计入具体来源数量。 | 非义务 |  | 背景（「全部」不计入数量） |
| 376-04 | 376 | G-CAND-390 | 维持G388标题右侧位置及G389窄屏自动换行完整显示； | in | src/web/dashboard/ResultsSourceFilter.vue:6-9,62-67（标题右侧＋窄屏换行）；tests/e2e/dashboard/results-source-filter.spec.js:17（366/376 计数显示「全部来源」） |  |
| 376-05 | 376 | G-CAND-390 | 不改变G375—G389及其他现行Locked。 | 非义务 |  | 复述 G375—G389（seq 361—375 已判） |
| 376-06 | 376 | G-CAND-390 | 本轮仅Grill登记，不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：仅 Grill 登记、不修改源码 |
| 377-01 | 377 | G-CAND-394 | 抓取成果页不显示筛选后匹配的画师数量； | in | src/web/dashboard/ResultsPage.vue:47-56（无匹配计数元素）；:42-45（无匹配空态保留）；tests/e2e/dashboard/results-source-filter.spec.js:120（377 不显示匹配画师数量） |  |
| 377-02 | 377 | G-CAND-394 | 搜索输入框右侧不放置“匹配 N 位”或“N 位”计数。 | 非义务 |  | 背景（输入框右侧不放计数，已由 377-01 覆盖） |
| 377-03 | 377 | G-CAND-394 | 明确覆盖G391的显示要求，以及依赖该计数的G392位置和G393窄屏缩写要求； | 非义务 |  | 表决过程（覆盖 G391—G393） |
| 377-04 | 377 | G-CAND-394 | 保留G391—G393原文作为历史，不删除、不执行。 | 非义务 |  | 表决过程（保留原文作历史） |
| 377-05 | 377 | G-CAND-394 | G374关于不显示匹配画师数量的原决定恢复执行； | in | src/web/dashboard/ResultsPage.vue:47-56（无匹配计数元素）；:42-45（无匹配空态保留）；tests/e2e/dashboard/results-source-filter.spec.js:120（377 不显示匹配画师数量） |  |
| 377-06 | 377 | G-CAND-394 | G370无匹配时的提示与清空搜索按钮继续有效。 | 非义务 |  | 复述 G370（seq 356 已判） |
| 377-07 | 377 | G-CAND-394 | G387—G390的已选具体来源数量及“全部来源”提示仍有效，此数量不是匹配画师数。 | in | src/web/dashboard/ResultsSourceFilter.vue:8（计数仅为已选来源数，不是匹配画师数）；tests/e2e/dashboard/results-source-filter.spec.js:120（377 不显示匹配画师数量） |  |
| 377-08 | 377 | G-CAND-394 | 本轮仅解决这一项冲突，不制作HTML、不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 378-01 | 378 | G-CAND-395 | 同一次软件运行中，用户从S04抓取成果内页切换到其他S04内页后再返回，应恢复离开前选中的具体来源（如Y、P）或全部来源… | in | src/web/shell/store.js:55-58（resultsUi.sources/allSources 会话态，切内页不重置）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来保留来源选择与滚动位置） |  |
| 378-02 | 378 | G-CAND-395 | 保留已选来源数量提示与既有筛选逻辑； | in | src/web/dashboard/ResultsPage.vue:125-135,215-217（筛选状态绑定 ui 并随请求发送）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来保留来源选择与滚动位置） |  |
| 378-03 | 378 | G-CAND-395 | 不擅自重置来源筛选。 | in | src/web/shell/store.js:55-58（resultsUi.sources/allSources 会话态，切内页不重置）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来保留来源选择与滚动位置） |  |
| 378-04 | 378 | G-CAND-395 | 本规则不涉及软件重启后的持久化，不改变搜索关键词已有的保留规则； | 非义务 |  | 范围声明（不涉重启持久化，不改搜索保留规则） |
| 378-05 | 378 | G-CAND-395 | 不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 379-01 | 379 | G-CAND-396 | 同一次软件运行中，用户从S04抓取成果内页切换至其他S04内页后返回，应恢复离开前的抓取成果页滚动位置，而不是无条件回到… | in | src/web/dashboard/ResultsPage.vue:165-170,189-200（readScrollState/applyRestore 按会话态恢复）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来恢复滚动位置） |  |
| 379-02 | 379 | G-CAND-396 | 与G395的来源筛选状态保留同时生效； | in | src/web/dashboard/ResultsPage.vue:165-170,189-200（readScrollState/applyRestore 按会话态恢复）；tests/e2e/dashboard/results-session.spec.js:37（378/379 切走再回来恢复滚动位置） |  |
| 379-03 | 379 | G-CAND-396 | 不改变搜索关键词、内部分页及既有筛选逻辑。 | 非义务 |  | 背景（不改搜索/分页/筛选） |
| 379-04 | 379 | G-CAND-396 | 仅决定S04内页切换返回时的滚动位置恢复； | 非义务 |  | 范围声明（仅内页切换返回） |
| 379-05 | 379 | G-CAND-396 | 不涉及软件重启持久化，不制作HTML、不修改或运行源码。 | 非义务 |  | 过程标记：不涉重启、不修改源码 |
| 380-01 | 380 | G-CAND-397 | 同一次运行中切换S04内页返回抓取成果页时，如列表内容或顺序发生变化，优先通过稳定画师身份定位离开前正在浏览的画师，不机… | in | src/web/dashboard/ResultsPage.vue:181-188（currentAnchor 按 .rag__group[data-artist-id] 取稳定身份）；tests/e2e/dashboard/results-session.spec.js:55（380 按画师身份定位，不按旧像素偏移） |  |
| 380-02 | 380 | G-CAND-397 | 如果原画师已不在当前筛选结果或无法定位，则尽可能回退恢复离开前滚动位置； | in | src/web/dashboard/ResultsPage.vue:189-200（按 artistId 定位；找不到回原 top）；tests/e2e/dashboard/results-session.spec.js:55（380 按画师身份定位，不按旧像素偏移） |  |
| 380-03 | 380 | G-CAND-397 | 不得为定位而更改用户既有筛选条件。 | in | src/web/dashboard/ResultsPage.vue:194-198（只设 scrollTop，不改筛选）；tests/e2e/dashboard/results-session.spec.js:55（380 按画师身份定位，不按旧像素偏移） |  |
| 380-04 | 380 | G-CAND-397 | 本规则补充G396，保持G395来源选择； | 非义务 |  | 复述 G395/G396（seq 378/379 已判） |
| 380-05 | 380 | G-CAND-397 | 不涉及重启持久化，不修改实现代码、不制作HTML。 | 非义务 |  | 过程标记：不涉重启、不修改代码 |
| 381-01 | 381 | G-CAND-398 | 同一次运行中从其他S04内页返回抓取成果页，若G397所定位的原画师已不在当前筛选结果或无法定位，则优先恢复到原浏览位置… | in | src/web/dashboard/ResultsPage.vue:195-198（原画师不可定位→回到 pending.top，不跳顶）；tests/e2e/dashboard/results-session.spec.js:73（381 回到最接近原位置，不跳顶） |  |
| 381-02 | 381 | G-CAND-398 | 保留既有来源筛选与搜索条件，不为恢复位置改变筛选或排序； | in | src/web/dashboard/ResultsPage.vue:194-198（仅改 scrollTop，不改筛选/排序）；tests/e2e/dashboard/results-session.spec.js:73（381 回到最接近原位置，不跳顶） |  |
| 381-03 | 381 | G-CAND-398 | 列表为空时继续遵守G370无匹配提示与清空搜索。 | 非义务 |  | 复述 G370（seq 356 已判） |
| 381-04 | 381 | G-CAND-398 | 本规则细化G397的回退策略，并与G395、G396共同生效； | 非义务 |  | 复述 G395—G397（seq 378—380 已判） |
| 381-05 | 381 | G-CAND-398 | 不涉及软件重启，不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：不涉重启、不修改源码 |
| 382-01 | 382 | G-CAND-399 | 同一次软件运行中，从其他S04内页返回「抓取成果」时，如画师列表尚未加载完成，先保持已选来源与搜索条件并显示加载提示，不… | in | src/web/dashboard/ResultsPage.vue:148-153,189-191（先置 loading 再取数；loading 时 applyRestore 直接返回）；tests/e2e/dashboard/results-session.spec.js:85（382 先加载提示、加载完成才恢复） |  |
| 382-02 | 382 | G-CAND-399 | 列表加载完成后，按G397优先定位离开前的原画师； | 非义务 |  | 复述 G397（seq 380 已判） |
| 382-03 | 382 | G-CAND-399 | 若原画师已消失，按G398恢复最接近原位置的有效画师或列表位置； | 非义务 |  | 复述 G398（seq 381 已判） |
| 382-04 | 382 | G-CAND-399 | 列表为空按G370显示无匹配提示。 | 非义务 |  | 复述 G370（seq 356 已判） |
| 382-05 | 382 | G-CAND-399 | 避免先跳顶部再跳回原位置造成视觉跳动； | in | src/web/dashboard/ResultsPage.vue:148-153,189-191（先置 loading 再取数；loading 时 applyRestore 直接返回）；tests/e2e/dashboard/results-session.spec.js:85（382 先加载提示、加载完成才恢复） |  |
| 382-06 | 382 | G-CAND-399 | 不改变筛选、排序或其他现行Locked。 | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 382-07 | 382 | G-CAND-399 | 仅约束同次运行的内页返回，不扩展至软件重启持久化。 | 非义务 |  | 范围声明（不扩展到重启持久化） |
| 383-01 | 383 | G-CAND-400 | S04独立「抓取成果」内页仍停留在当前页面浏览期间，后台如产生新的、经真实本批次抓取参与记录确认的画师成果分组，该画师应… | in | src/server/crawl/results.js:88-91（新参与画师按 artistOrder 稳定顺序入列）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-02 | 383 | G-CAND-400 | 仅在符合现行来源选择与文本搜索条件时才在可见成果列表出现，不因新增而清空或更改任何筛选条件。 | in | src/web/dashboard/ResultsPage.vue:240-255（后台刷新只同步提示，不清改筛选）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-03 | 383 | G-CAND-400 | 新增画师进入列表时，用户若正阅读原画师B，则保持B作为正在阅读的画师和当前可视浏览位置； | in | src/web/dashboard/ResultsPage.vue:202-208（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-04 | 383 | G-CAND-400 | 不得自动滚动/跳转到新画师D，不得强制跳至列表顶部、抢夺输入焦点或自动展开D； | in | src/web/dashboard/ResultsPage.vue:256-263（新画师只入提示，不自动展开/滚动）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-05 | 383 | G-CAND-400 | B既有由用户操作确定的展开/收起状态应保留。 | in | src/web/shell/store.js:53（expanded 会话态保留，不因刷新重置）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-06 | 383 | G-CAND-400 | 新画师首次出现的分组默认只显示可信摘要，遵守G357。 | in | src/web/shell/store.js:53（expanded 会话态保留，不因刷新重置）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-07 | 383 | G-CAND-400 | 若新画师按稳定顺序插入当前位置前面，不得因列表重新排列而强制把用户带离正在阅读的B； | in | src/web/dashboard/ResultsPage.vue:202-208（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-08 | 383 | G-CAND-400 | 允许UI为维持当前可视阅读上下文进行必要位置保持，但不改变G360排序或后台真实成果。 | in | src/web/dashboard/ResultsPage.vue:202-208（keepAnchor 后台刷新保持阅读锚点）；tests/integration/crawl/results-routes.test.js:185（383 稳定顺序入列、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:28（不打断当前阅读） |  |
| 383-09 | 383 | G-CAND-400 | 此规则仅约束「停留在抓取成果页」的实时画师入列行为，不改变G395—G399对切走并返回后的恢复逻辑。 | 非义务 |  | 范围声明（只约束停留期间入列） |
| 383-10 | 383 | G-CAND-400 | 本次选择不决定是否额外弹出新画师通知/角标，也不决定同一画师已有指标在后台变化时的刷新策略； | 非义务 |  | 背景（未决定通知/角标与指标刷新策略） |
| 383-11 | 383 | G-CAND-400 | 后续需去重再问。 | 非义务 |  | 背景（「后续需去重再问」） |
| 383-12 | 383 | G-CAND-400 | 严格遵守G355可信整批次总览、G361仅真实参与者入列且可信新增0不排除、G373过滤后开合状态、G374/G394不… | 非义务 |  | 复述清单（各条已在对应 seq 判定） |
| 384-01 | 384 | G-CAND-401 | S04独立「抓取成果」内页中，同一位用户已手动展开的真实本批次参与画师，其本批次抓取/收录成果若在后台产生新增、更新或重… | in | src/web/dashboard/ResultsPage.vue:223-232（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-02 | 384 | G-CAND-401 | 无需用户手动点击「有新成果」、手动刷新或重复关闭/打开画师分组。 | in | src/web/dashboard/ResultsPage.vue:151（onCrawlChanged→load({background:true})，无需手动刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-03 | 384 | G-CAND-401 | 这里“自动更新”不表示跳过后端证据校验、制造不可靠值，不能把未验证状态冒充已成功。 | in | src/web/dashboard/ResultsPage.vue:223-232（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-04 | 384 | G-CAND-401 | 自动更新只替换/增补确有变化且可信的同画师/同批次/同来源相应数值、状态和证据； | in | src/web/dashboard/ResultsPage.vue:223-232（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-05 | 384 | G-CAND-401 | 保持该画师此前由用户决定的展开状态和正在阅读的位置，不强制收起或重新展开、不抢占输入焦点、不跳至页面顶部或该画师新的明细… | in | src/web/dashboard/ResultsPage.vue:202-208（keepAnchor 保持正在阅读的画师位置）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-06 | 384 | G-CAND-401 | 其他画师的用户自定开合状态亦不受影响。 | in | src/web/shell/store.js:53（expanded 会话态保留，刷新不重置）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-07 | 384 | G-CAND-401 | 动态内容增减引起排版变化时，以不打断用户当前阅读上下文为目标，不改变G360稳定画师排序与G400新增画师入列但不跳转规… | 非义务 |  | 复述 G360/G400（seq 346/383 已判） |
| 384-08 | 384 | G-CAND-401 | 画师级真实成果发生变化不重置用户输入的画师搜索关键词、G375多关键词AND、G377—G382来源多选/OR/与搜索A… | in | src/web/shell/store.js:53（expanded 会话态保留，刷新不重置）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-09 | 384 | G-CAND-401 | 若更新后的可信执行与来源参与情况改变搜索或来源匹配，可依既有筛选定义改变该画师可见性，不为“保持展开”伪造匹配或更改筛选… | in | src/web/dashboard/ResultsPage.vue:223-232（重取替换 data 后按锚点回位）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-10 | 384 | G-CAND-401 | 顶部G355整批次可信抓取与收录总览若对应聚合数据有可靠的新证据，应按原整批次统计口径同步更新； | in | src/server/crawl/results.js:112-128（总览按批次口径重取，不混单画师值）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-11 | 384 | G-CAND-401 | 不能把单画师或过滤后数值当作整批次值，不得把YID/PID/DID未经可验证映射跨源相加去重、把未知写成零、把下载数量混… | in | src/server/crawl/results.js:112-128（总览按批次口径重取，不混单画师值）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-12 | 384 | G-CAND-401 | G82/K403未正式验收来源仍不可呈现为可用。 | 非义务 |  | 复述 G82/K403（seq 331-03 已判） |
| 384-13 | 384 | G-CAND-401 | 真实零、待核实/未知与确证新成果继续严格区分。 | in | src/web/dashboard/ResultsArtistGroups.vue:97-99（null→未知，真实 0 保留）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 已展开画师后台刷新原位更新且保持展开） |  |
| 384-14 | 384 | G-CAND-401 | 与G319抓取任务右侧「失败与恢复」时间线的新增事件保持原滚动位置且不补偿滚动规则属于不同页面和对象，PG119不得覆盖… | 非义务 |  | 复述 G319（seq 296 已判，不同页面/对象） |
| 384-15 | 384 | G-CAND-401 | 本次仅锁定「同画师已展开抓取成果可信数据自动更新且不打断阅读」，不新增手动更新按钮、通知角标、更新动画、提示气泡或未决定… | 非义务 |  | 范围声明（不新增按钮/角标/动画/气泡） |
| 385-01 | 385 | G-CAND-402 | S04-PG120=A：用户正在S04独立「抓取成果」内页浏览时，后台若有新的、具真实当前批次参与抓取/收录证据的画师加… | in | src/web/dashboard/ResultsPage.vue:256-263（addToast 每位新画师一条）；src/web/dashboard/NewArtistToasts.vue:10；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 后台新增两位各一条、不打断阅读） |  |
| 385-02 | 385 | G-CAND-402 | 该提示应反映有据可查的真实新增，不以重复轮询/重复回传同一位画师制造虚假新增，不冒充人工待办或任务完成通知。 | in | src/web/dashboard/ResultsPage.vue:240-255（只对 knownArtists 之外的新画师 addToast，重复回传不重复提示）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 后台新增两位各一条、不打断阅读） |  |
| 385-03 | 385 | G-CAND-402 | 新增画师继续按G360既有稳定顺序及G361仅真实参与者入列呈现； | 非义务 |  | 复述 G360/G361（seq 346/347 已判） |
| 385-04 | 385 | G-CAND-402 | 严格沿用G400/PG118=A：用户仍停留在页面阅读画师B时不自动跳往新增D、不滚动至顶部、不自动展开新画师、不强制折… | 非义务 |  | 复述 G400（seq 383 已判） |
| 385-05 | 385 | G-CAND-402 | 提示只是可感知的轻量信息，不是阻断式弹窗、警报对话框、强制自动导航、单独通知中心或全局F13待办。 | in | src/web/dashboard/toast/ToastItem.vue:5-17（按钮式轻提示，无弹窗/无阻断/无自动导航）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 后台新增两位各一条、不打断阅读） |  |
| 385-06 | 385 | G-CAND-402 | 提示只涉及「抓取成果」内页后台新增真实画师的事实，不是显示搜索与来源筛选后匹配画师总数量； | in | src/web/dashboard/ResultsPage.vue:47-56（不显示匹配画师计数）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 后台新增两位各一条、不打断阅读） |  |
| 385-07 | 385 | G-CAND-402 | G394覆盖G391—G393禁止匹配画师计数继续严格有效。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 385-08 | 385 | G-CAND-402 | G387—G390「抓取来源」右侧已选来源数／「全部来源」继续有效。 | 非义务 |  | 复述 G387—G390（seq 373—376 已判） |
| 385-09 | 385 | G-CAND-402 | G375—G382以及G395来源选择保持、G396—G399跨页位置恢复、G400当前页位置保持及G401同画师可信成… | 非义务 |  | 复述 G375—G382/G395—G401（seq 361—384 已判） |
| 385-10 | 385 | G-CAND-402 | 不得因为提示重置来源筛选、搜索条件、排序或当前批次可信总览。 | in | src/web/dashboard/ResultsPage.vue:240-255（只对 knownArtists 之外的新画师 addToast，重复回传不重复提示）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 后台新增两位各一条、不打断阅读） |  |
| 385-11 | 385 | G-CAND-402 | 与其他提示明确隔离：G196/G199/G201/G203仅针对F17左侧画师列表「异常筛选」中新增待人工确认画师及点击… | 非义务 |  | 复述 G196/G199/G201/G203（其他批次已判） |
| 385-12 | 385 | G-CAND-402 | 本题不授权对S04轻提示自动套用G203的点击跳转。 | 非义务 |  | 范围声明（不授权套用 G203 点击跳转） |
| 385-13 | 385 | G-CAND-402 | G241仅对可信的Pixiv端口抓取频率异常在受影响端口卡片显示标识，禁止额外总提示； | 非义务 |  | 复述 G241（其他批次已判） |
| 385-14 | 385 | G-CAND-402 | 本题不是端口异常，不能改变其告警策略。 | 非义务 |  | 复述（端口告警策略不变） |
| 385-15 | 385 | G-CAND-402 | G152停用账号探活成功恢复不额外提醒及G39不新增任务完成声音提示继续有效，不能将“新参与画师”与“账户恢复”“新待办… | 非义务 |  | 复述 G152/G39（其他批次已判） |
| 385-16 | 385 | G-CAND-402 | 点击定位、逐人提示、5秒自动消失及生命周期分别依G403—G412； | 非义务 |  | 复述 G403—G412（seq 386—395 已判） |
| 385-17 | 385 | G-CAND-402 | 区域位置、堆叠、阅读锚点及动画依G413—G449。 | 非义务 |  | 复述 G413—G449（seq 396—432 已判） |
| 385-18 | 385 | G-CAND-402 | 不得将尚未验收的技术实现称为已交付。 | 非义务 |  | 背景（不得称已交付） |
| 386-01 | 386 | G-CAND-403 | S04-PG121=A：在S04独立「抓取成果」内页，G402确认的“后台新增真实参与画师”轻量提示应支持用户主动点击； | in | src/web/dashboard/toast/ToastItem.vue:12（@click 触发 locate）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-02 | 386 | G-CAND-403 | 仅在点击后，才将成果页画师列表滚动定位到对应的新加入画师分组位置（示例：正在阅读画师B，后台新增当前批次真实参与的画师D… | in | src/web/dashboard/ResultsPage.vue:284-293（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-03 | 386 | G-CAND-403 | 点击提示后定位D）。 | 非义务 |  | 背景（点击后定位 D） |
| 386-04 | 386 | G-CAND-403 | 提示出现本身不得触发自动定位，严格遵守G400不打断当前阅读、G401同画师可信成果原位更新和G402非阻断轻提示。 | in | src/web/dashboard/ResultsPage.vue:284-293（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-05 | 386 | G-CAND-403 | 主动定位只作用于当前S04「抓取成果」页面的画师列表，不自动展开、收起或切换其他画师分组； | in | src/web/dashboard/ResultsPage.vue:284-293（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-06 | 386 | G-CAND-403 | 已手动展开的画师B、其他画师的展开状态均保持。 | in | src/web/dashboard/ResultsPage.vue:284-293（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-07 | 386 | G-CAND-403 | G357默认新画师只显示真实可信摘要、G358允许多个画师同开、G359点击画师标题独立收起均保留。 | 非义务 |  | 复述 G357—G359（seq 343—345 已判） |
| 386-08 | 386 | G-CAND-403 | 不能因点击提示打开「抓取任务」或F13、执行待办处置、操作下载、抢夺画师身份、修改既有画师排序，亦不改变G355可信批次… | in | src/web/dashboard/ResultsPage.vue:284-293（不展开分组、不改排序、不清筛选）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-09 | 386 | G-CAND-403 | 点击提示不自动清空/修改画师文本搜索关键词、多关键词AND、来源多选、来源OR、来源与文本搜索AND、「全部来源」选择及… | 非义务 |  | 复述（点击不清空搜索/来源） |
| 386-10 | 386 | G-CAND-403 | 只允许当前列表中满足既定条件且实际可见的真实新增画师作为定位目标，不得为定位擅自使筛选不匹配的画师强行出现。 | in | src/web/dashboard/ResultsPage.vue:285-290（找不到→failed 原位反馈，不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-11 | 386 | G-CAND-403 | 后台新增画师真实身份、批次与来源参与证据必须可靠； | in | src/web/dashboard/ResultsPage.vue:284-293（locate：scrollIntoView 到对应 artistId，成功后只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 点击定位并只移除该条，不改筛选） |  |
| 386-12 | 386 | G-CAND-403 | 重复轮询同一画师不构成新加入。 | 非义务 |  | 背景（重复轮询不构成新增） |
| 386-13 | 386 | G-CAND-403 | G394仍禁止匹配画师数量； | 非义务 |  | 复述 G394（seq 377 已判） |
| 386-14 | 386 | G-CAND-403 | G387—G390来源选中数量提示继续有效。 | 非义务 |  | 复述 G387—G390（seq 373—376 已判） |
| 386-15 | 386 | G-CAND-403 | 与G203作用域严格分离：G203仅在F17左侧异常筛选内对新进入人工待办集合的画师点击提示定位，且不打开F13； | 非义务 |  | 复述 G203（其他批次已判） |
| 386-16 | 386 | G-CAND-403 | 本规则限定S04抓取成果页普通真实批次参与画师，不引用G203人工待办数量/最新待办排序，也不改变G196/G199/G… | 非义务 |  | 背景（限定作用域） |
| 386-17 | 386 | G-CAND-403 | G241只负责确证频率异常的受影响端口卡片标识； | 非义务 |  | 复述 G241（其他批次已判） |
| 386-18 | 386 | G-CAND-403 | 新画师提示不更改端口告警策略。 | 非义务 |  | 背景（不改端口告警） |
| 386-19 | 386 | G-CAND-403 | G152账户探活成功后不额外提醒、G39不新增任务完成声音照旧。 | 非义务 |  | 复述 G152/G39（其他批次已判） |
| 386-20 | 386 | G-CAND-403 | 本题只决定“是否支持用户主动点击提示以定位新画师”（A）。 | 非义务 |  | 范围声明（只决定支持点击） |
| 386-21 | 386 | G-CAND-403 | 同批多位新增按G404逐人独立通知，G406显示5秒，G408定位成功后移除； | 非义务 |  | 复述 G404/G406/G408（seq 387/389/391 已判） |
| 386-22 | 386 | G-CAND-403 | G409仅对当前可见画师触发，G438—G441对定位失败原位反馈及重试。 | 非义务 |  | 复述 G409/G438—G441（seq 392/421 已判） |
| 386-23 | 386 | G-CAND-403 | 其它未锁定的精确像素动画不由此扩张。 | 非义务 |  | 背景（像素动画未锁） |
| 386-24 | 386 | G-CAND-403 | ； | 非义务 |  | 空句 |
| 386-25 | 386 | G-CAND-403 | 不得借本题提前Lock这些策略，也不得因新增画师数量推出“匹配 N 位画师”计数。 | 非义务 |  | 范围声明（不提前 Lock、不推匹配计数） |
| 386-26 | 386 | G-CAND-403 | 多人同时加入的提示方式依G404独立逐人提示。 | 非义务 |  | 复述 G404（seq 387 已判） |
| 387-01 | 387 | G-CAND-404 | S04-PG122=B：用户仍停留在S04独立「抓取成果」内页阅读时，若同一次可信后台更新真正新增多位本批次参与抓取的不… | in | src/web/dashboard/ResultsPage.vue:250-254（逐 group 逐个 addToast）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-02 | 387 | G-CAND-404 | 示例新入列画师D、E、F，对应独立显示「画师D已加入」「画师E已加入」「画师F已加入」三条提示； | in | src/web/dashboard/ResultsPage.vue:256-263（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-03 | 387 | G-CAND-404 | 示例名字仅供说明，实际文案须用对应真实合法画师身份，不得伪造新画师、来源、抓取结果或数量。 | 非义务 |  | 举例（名字仅供说明） |
| 387-04 | 387 | G-CAND-404 | 各提示须明确关联实际对应的新增画师，按G403允许用户主动点击对应提示，在该画师满足当前文本搜索和来源筛选、确实处于可见… | in | src/web/dashboard/ResultsPage.vue:256-263（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-05 | 387 | G-CAND-404 | 点D的提示不应跳到E或F。 | in | src/web/dashboard/ResultsPage.vue:256-263（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-06 | 387 | G-CAND-404 | 提示出现时不得自动跳转、抢焦点、弹出阻断对话框，须保留当前正在阅读的画师B的展开状态和可视阅读上下文； | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 逐条渲染，互不合并）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-07 | 387 | G-CAND-404 | G400、G401与G402仍有效。 | 非义务 |  | 复述 G400—G402（seq 383—385 已判） |
| 387-08 | 387 | G-CAND-404 | 用户手动打开的其他画师分组继续独立保持G358/G359规定状态，不因新增提示开合其他分组。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 逐条渲染，互不合并）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-09 | 387 | G-CAND-404 | “每位一条”以同一次真实更新中新进入本批次成果画师集合的【不同画师实体】为单位。 | 非义务 |  | 背景（「每位一条」单位说明） |
| 387-10 | 387 | G-CAND-404 | 重复回传、重复轮询、同一画师多来源新增内容、同一已在集合内画师的可信结果变化都不是新的画师加入事件，不可因多个作品/来源… | in | src/web/dashboard/ResultsPage.vue:250-254（逐 group 逐个 addToast）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-11 | 387 | G-CAND-404 | 同一画师可信成果增量仍由G401在已展开区域直接更新。 | 非义务 |  | 复述 G401（seq 384 已判） |
| 387-12 | 387 | G-CAND-404 | 画师分组仍依G360已有稳定排序与G361真实批次参与条件，仅列符合现行筛选的真实有效分组。 | 非义务 |  | 复述 G360/G361（seq 346/347 已判） |
| 387-13 | 387 | G-CAND-404 | 不得混淆G196/G199/G201/G203关于F17左侧「异常筛选」新进入人工待办集合的画师数量、排序与点击定位：那… | 非义务 |  | 复述 G196/G199/G201/G203（其他批次已判） |
| 387-14 | 387 | G-CAND-404 | G241确证端口频率异常只在受影响端口卡片显示； | 非义务 |  | 复述 G241（其他批次已判） |
| 387-15 | 387 | G-CAND-404 | 新增画师提示不触发端口告警。 | 非义务 |  | 背景（不触发端口告警） |
| 387-16 | 387 | G-CAND-404 | G394禁止显示当前搜索/来源筛选的【匹配画师数量】、继续覆盖G391—G393； | 非义务 |  | 复述 G394（seq 377 已判） |
| 387-17 | 387 | G-CAND-404 | 逐画师告知“某某已加入”不等于显示匹配N位。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 逐条渲染，互不合并）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-18 | 387 | G-CAND-404 | G387—G390来源选择数量状态提示照旧保留。 | 非义务 |  | 复述 G387—G390（seq 373—376 已判） |
| 387-19 | 387 | G-CAND-404 | 本轮只决定多位真实新加入画师的提示组织方式为B逐人独立、每条与画师对应且可按G403点击。 | 非义务 |  | 范围声明（只决定组织方式） |
| 387-20 | 387 | G-CAND-404 | 提示出现后的存续时长、是否/如何自动消失、手动关闭与点击后去留、提示所在位置/排列顺序/最大同时显示条数、密集新增时是否… | 非义务 |  | 复述 G409（seq 392 已判） |
| 387-21 | 387 | G-CAND-404 | 无法定位的点击反馈依G438—G441，不应因为选B而擅自实现。 | 非义务 |  | 复述 G438—G441（seq 421 已判） |
| 387-22 | 387 | G-CAND-404 | 无论后续如何决定，不得擅清筛选来强制定位被过滤画师。 | in | src/web/dashboard/ResultsPage.vue:256-263（每条独立 artistId，locate 只作用于对应画师）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 两位画师各一条独立提示） |  |
| 387-23 | 387 | G-CAND-404 | 只新增G-CAND-404/PG122=B，所有既有Locked、后发覆盖、撤销项及88条原DO_NOT_REASK无删… | 非义务 |  | 复述清单 |
| 387-24 | 387 | G-CAND-404 | 纯Grill，未制作HTML、未修改/导入/执行/测试947份项目源码，软件实现与验收不因此视为通过。 | 非义务 |  | 过程标记：未制作 HTML、未修改源码 |
| 388-01 | 388 | G-CAND-405 | S04-PG123=A：在S04独立「抓取成果」内页，当后台依据G402—G404可信确证新加入本批次抓取参与的不同画师… | in | src/web/dashboard/ResultsPage.vue:260-262（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 388-02 | 388 | G-CAND-405 | 无需要求用户点击、手动关闭或处理后才能消失。 | in | src/web/dashboard/toast/ToastItem.vue:5-17（无关闭按钮，不需手动处理）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 388-03 | 388 | G-CAND-405 | 提示的出现和存续不表示F17异常人工待办、端口异常、下载完成或全局F13消息。 | 非义务 |  | 背景（不代表待办/端口/下载） |
| 388-04 | 388 | G-CAND-405 | 自动消失的生命周期须以每条画师提示为单位独立处理：例如画师D、E、F同时新增，依G404仍分别产生D/E/F三条提示，不… | in | src/web/dashboard/toast/useToastTimers.js:9-46（按 id 独立计时，互不合并）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 388-05 | 388 | G-CAND-405 | 仅实际新入列的不同画师实体才能产生提示，不因重复轮询、已在列表画师更新、同一画师跨来源增量或重复后台事件反复制造新增通知… | in | src/web/dashboard/ResultsPage.vue:260-262（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 388-06 | 388 | G-CAND-405 | 具体显示秒数、是否从出现时或其他可见时点计时、动画均未在本次选择确定。 | 非义务 |  | 范围声明（秒数/计时起点未定，由 G406 定） |
| 388-07 | 388 | G-CAND-405 | 提示出现、存续、消失均不强制滚动、自动定位、清除或变更搜索关键词/来源筛选、改变G360稳定排序、收起已展开画师、改变正… | 非义务 |  | 背景（不强制滚动/清筛选） |
| 388-08 | 388 | G-CAND-405 | G400当前页位置保持、G401同画师可信结果原位自动更新与G403用户主动点击对应提示才定位对应当前筛选可见画师继续生… | 非义务 |  | 复述 G400/G401/G403（seq 383—386 已判） |
| 388-09 | 388 | G-CAND-405 | PG123=A并非用户主动点击的授权，也不更改G403定位边界。 | 非义务 |  | 背景（PG123=A 非点击授权） |
| 388-10 | 388 | G-CAND-405 | 严格与G196/G199/G201/G203的F17左侧「异常筛选」新进人工待办画师提示（包含数量、主动点击定位及处理规… | 非义务 |  | 复述 G196/G199/G201/G203（其他批次已判） |
| 388-11 | 388 | G-CAND-405 | 本轮“短暂显示后自动消失”只适用于S04独立抓取成果普通新画师提示，不将自动消失套用异常待办或F13消息。 | 非义务 |  | 范围声明（只适用新画师提示） |
| 388-12 | 388 | G-CAND-405 | G241在可信抓取频率异常时只显示于受影响端口卡片，不因本规则自动消失。 | 非义务 |  | 复述 G241（其他批次已判） |
| 388-13 | 388 | G-CAND-405 | G394不显示筛选后匹配画师总数、覆盖G391—G393，G387—G390已选来源数量提示保留。 | 非义务 |  | 复述 G394/G387—G390 |
| 388-14 | 388 | G-CAND-405 | 提示5秒及悬停暂停、成功定位移除、禁止补发和不设手动关闭分别依G406/G407/G408/G411/G437，其他合规… | 非义务 |  | 复述 G406—G411/G437（seq 389—394/420 已判） |
| 388-15 | 388 | G-CAND-405 | 不得因为通知消失而删除/隐去真实画师成果分组、改变实际已参与批次画师或修改用户搜索/来源筛选。 | in | src/web/dashboard/ResultsPage.vue:260-262（渲染后 timers.add，5 秒后 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 388-16 | 388 | G-CAND-405 | 本轮仅新增G-CAND-405/PG123=A； | 非义务 |  | 范围声明（仅新增本规则） |
| 388-17 | 388 | G-CAND-405 | 所有原Locked、后发覆盖、撤销、PG112禁重问及原88条DO_NOT_REASK保留。 | 非义务 |  | 复述清单 |
| 388-18 | 388 | G-CAND-405 | 不制作HTML，不编辑/导入/执行/测试947份项目源码，不将ZIP静态校验等同软件功能实现验收。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 389-01 | 389 | G-CAND-406 | S04-PG124=A：S04独立「抓取成果」内页后台有经当前真实批次参与证据确认的新画师加入时，按G402/G404为… | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-02 | 389 | G-CAND-406 | 5秒是本普通成果页新画师提示的已选固定可见时长； | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-03 | 389 | G-CAND-406 | 不改为10秒或需要用户手动关闭。 | in | src/web/shell/tokens.json results.toastDurationMs=5000；src/web/dashboard/ResultsPage.vue:142-145,260-262；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-04 | 389 | G-CAND-406 | G405短暂自动消失规则由本条补充具体时长，并非覆盖其余规则。 | 非义务 |  | 背景（本条补充具体时长） |
| 389-05 | 389 | G-CAND-406 | 每个新加入的不同画师各自适用5秒显示时间； | in | src/web/dashboard/toast/useToastTimers.js:39-46（每个 id 独立 entry，互不共用生命周期）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-06 | 389 | G-CAND-406 | 同时新增D、E、F仍为D/E/F独立三条，不得因时长相同合并成“新增3位”、合并共用生命周期或反复刷新重复同一画师的加入… | in | src/web/dashboard/toast/useToastTimers.js:39-46（每个 id 独立 entry，互不共用生命周期）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-07 | 389 | G-CAND-406 | 提示到时自动消失不删除其真实画师分组、改变本批次可信成果或改动画师列表既有稳定排序。 | in | src/web/dashboard/ResultsPage.vue:264-268（removeToast 只移除提示，不动分组/排序）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-08 | 389 | G-CAND-406 | 提示出现、5秒存续、自动消失均不得强制滚动、定位、抢焦点、改变当前阅读位置、收起原画师、清除文本搜索或变更来源筛选。 | in | src/web/dashboard/ResultsPage.vue:260-262,284-293（出现/消失不滚动、不抢焦点、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-09 | 389 | G-CAND-406 | 用户在提示可见期间主动点击某位画师的对应提示时，继续按G403仅定位当前过滤条件下确实可见的该位新画师； | in | src/web/dashboard/ResultsPage.vue:284-293（点击才定位，失败原位反馈）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-10 | 389 | G-CAND-406 | 未点不得自动跳转。 | in | src/web/dashboard/ResultsPage.vue:284-293（点击才定位，失败原位反馈）；tests/e2e/dashboard/results-toasts.spec.js:75（389 逐人提示 5 秒后自动消失） |  |
| 389-11 | 389 | G-CAND-406 | 保持G400、G401及G395—G399的既有页面位置和动态成果更新规则。 | 非义务 |  | 复述 G400/G401/G395—G399（seq 383—384/378—382 已判） |
| 389-12 | 389 | G-CAND-406 | 本5秒时长仅约束S04普通抓取成果页真实新参与画师提示。 | 非义务 |  | 范围声明（仅约束成果页提示） |
| 389-13 | 389 | G-CAND-406 | G196/G199/G201/G203的F17异常筛选人工待办提示数量、排序、点击操作不继承本规则； | 非义务 |  | 复述 G196/G199/G201/G203（其他批次已判） |
| 389-14 | 389 | G-CAND-406 | G241频率异常仅在受影响端口标示且不继承5秒超时； | 非义务 |  | 复述 G241（其他批次已判） |
| 389-15 | 389 | G-CAND-406 | 不影响F13和其他通知。 | 非义务 |  | 背景（不影响 F13 与其他通知） |
| 389-16 | 389 | G-CAND-406 | G394仍禁止展示筛选后匹配画师总数，G387—G390已选来源数量仍正常显示。 | 非义务 |  | 复述 G394/G387—G390 |
| 389-17 | 389 | G-CAND-406 | 仅锁定“5秒”这一时间长度。 | 非义务 |  | 范围声明（仅锁定 5 秒） |
| 389-18 | 389 | G-CAND-406 | 每条实际出现起计时G410； | 非义务 |  | 复述 G410（seq 393 已判） |
| 389-19 | 389 | G-CAND-406 | 悬停暂停G407、成功定位移除G408、手动关闭禁用G437； | 非义务 |  | 复述 G407/G408/G437（seq 390/391/420 已判） |
| 389-20 | 389 | G-CAND-406 | 容器最多完整3条及限高G415/G416，溢出滑块与细节G423、G433—G436； | 非义务 |  | 复述 G415/G416/G423/G433—G436（seq 398/399/406/416—419 已判） |
| 389-21 | 389 | G-CAND-406 | 窄屏不得挡住信息。 | 非义务 |  | 范围声明（窄屏不挡信息属可视验收） |
| 389-22 | 389 | G-CAND-406 | 。 | 非义务 |  | 空句 |
| 389-23 | 389 | G-CAND-406 | 与此前记录“时长未定”的历史语句为时间先后关系，当前以G406后发补充为准。 | 非义务 |  | 表决过程（历史语句先后关系） |
| 389-24 | 389 | G-CAND-406 | 本轮仅新增G-CAND-406/PG124=A； | 非义务 |  | 范围声明（仅新增本规则） |
| 389-25 | 389 | G-CAND-406 | 原有397条G-CAND记录、5条完全历史覆盖与2条部分覆盖、撤销项、88条DO_NOT_REASK均原样保留。 | 非义务 |  | 复述清单 |
| 389-26 | 389 | G-CAND-406 | 纯Grill，不制作HTML，不编辑/导入/运行/测试947份项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 389-27 | 389 | G-CAND-406 | ZIP静态完整性校验不等于软件实际功能验证。 | 非义务 |  | 过程标记（ZIP 校验不等于功能验收） |
| 390-01 | 390 | G-CAND-407 | S04-PG125=A：在S04独立「抓取成果」内页，用户将鼠标指针悬停于G402—G406已确认的某位真实新增画师的独… | in | src/web/dashboard/ResultsPage.vue:269-272（onToastHover→timers.pause/resume reason='hover'）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-02 | 390 | G-CAND-407 | 鼠标离开该条提示有效悬停区域后从尚未耗尽的【剩余时间】继续倒计时，剩余时间到零再自动消失。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停记剩余、恢复按剩余续计，不重置 5 秒）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-03 | 390 | G-CAND-407 | 禁止指针进入时重新获得完整5秒或强行关闭提示。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停记剩余、恢复按剩余续计，不重置 5 秒）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-04 | 390 | G-CAND-407 | 例如某条“画师D已加入”提示进入悬停前仅余2秒：保持悬停期间剩余2秒不递减，移开后从剩余2秒继续。 | 非义务 |  | 举例（剩余 2 秒） |
| 390-05 | 390 | G-CAND-407 | 鼠标在D提示上的悬停只冻结D对应的计时，不连带暂停另一条E/F提示； | in | src/web/dashboard/toast/useToastTimers.js:48-56（按 id 单条暂停，不连带其他提示）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-06 | 390 | G-CAND-407 | 每位真实新画师仍按G404各自独立一条、按G406有5秒基础显示时长、按G405不要求人工关闭。 | 非义务 |  | 复述 G404/G405/G406 |
| 390-07 | 390 | G-CAND-407 | 悬停离开后可按剩余时间继续递减，不重新开始5秒。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停记剩余、恢复按剩余续计，不重置 5 秒）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-08 | 390 | G-CAND-407 | 提示可见期间仍按G403由用户主动点击自己所选画师的对应提示，只有当前来源与文本搜索筛选下实际可见时才允许定位； | 非义务 |  | 复述 G403（seq 386 已判） |
| 390-09 | 390 | G-CAND-407 | 悬停本身不能触发导航、滚动、焦点跳转、自动展开/收起、清除过滤条件或改变画师列表稳定排序。 | in | src/web/dashboard/ResultsPage.vue:269-272（onToastHover→timers.pause/resume reason='hover'）；tests/e2e/dashboard/results-toasts.spec.js:86（390 悬停暂停、移开后按剩余时间续计） |  |
| 390-10 | 390 | G-CAND-407 | G400/G401规定的当前阅读位置稳定、可信数据原位刷新及G395—G399跨页定位规则保持。 | 非义务 |  | 复述 G400/G401/G395—G399 |
| 390-11 | 390 | G-CAND-407 | 鼠标悬停暂停仅适用于S04普通成果页真实新增画师的轻量提示，不套用到F17左侧异常筛选人工待办提示G196/G199/G… | 非义务 |  | 范围声明（不套用到其他提示） |
| 390-12 | 390 | G-CAND-407 | G394继续禁止显示筛选后匹配画师总数，G387—G390来源选择数量继续保留。 | 非义务 |  | 复述 G394/G387—G390 |
| 390-13 | 390 | G-CAND-407 | 本轮只锁定【鼠标悬停暂停、移开从剩余时间继续】。 | 非义务 |  | 范围声明（只锁定悬停暂停/续计） |
| 390-14 | 390 | G-CAND-407 | G410已锁定实际显示起算，G408定位成功移除，G437不提供额外关闭按钮，G415/G416及G423/G433—G… | 非义务 |  | 复述 G410/G408/G437/G415/G416/G423/G433—G436 |
| 390-15 | 390 | G-CAND-407 | 定位失败按G438—G441，非鼠标设备可用性按原有验收要求。 | 非义务 |  | 复述 G438—G441（seq 421 已判） |
| 390-16 | 390 | G-CAND-407 | 。 | 非义务 |  | 空句 |
| 390-17 | 390 | G-CAND-407 | 旧G405/G406关于“悬停未决”的说明属于历史时点，本轮以G407后发细化为准，其余内容不覆盖。 | 非义务 |  | 表决过程（历史时点说明） |
| 390-18 | 390 | G-CAND-407 | 仅新增G-CAND-407/PG125=A； | 非义务 |  | 范围声明（仅新增本规则） |
| 390-19 | 390 | G-CAND-407 | 原398条G-CAND历史登记、完全历史失效5条/部分覆盖2条、撤销项与原88条DO_NOT_REASK记录均保留。 | 非义务 |  | 复述清单 |
| 390-20 | 390 | G-CAND-407 | 纯Grill，只制作交接元数据与ZIP，不制作HTML，不编辑、导入、运行或测试947份项目源代码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 390-21 | 390 | G-CAND-407 | ZIP CRC/SHA256仅证明交接包字节完整性，不等于软件功能已经实现。 | 非义务 |  | 过程标记（ZIP 校验不等于功能实现） |
| 391-01 | 391 | G-CAND-408 | S04-PG126=A：在S04独立「抓取成果」内页，用户主动点击某位真实新增画师的独立轻提示（G402—G404），并… | in | src/web/dashboard/ResultsPage.vue:284-293（定位成功→removeToast 该条）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 成功定位后只移除该条） |  |
| 391-02 | 391 | G-CAND-408 | 该提示的剩余5秒倒计时在移除时终止，不再保留至原超时时点。 | in | src/web/dashboard/ResultsPage.vue:264-268（removeToast 清计时并移除该条，其余不受影响）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 成功定位后只移除该条） |  |
| 391-03 | 391 | G-CAND-408 | 示例：后台同次新增D/E/F并依G404各显示一条提示，用户点击D且确实定位到D后，立即清除D提示； | 非义务 |  | 举例 |
| 391-04 | 391 | G-CAND-408 | E、F提示继续各自的自动消失倒计时（G405/G406），鼠标悬停时继续遵守G407的单条暂停/移开续计。 | 非义务 |  | 背景（E/F 继续各自倒计时） |
| 391-05 | 391 | G-CAND-408 | 不得因为点D而删除E/F，亦不因定位成功重新发出D已加入的重复提示。 | in | src/web/dashboard/ResultsPage.vue:264-268（removeToast 清计时并移除该条，其余不受影响）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 成功定位后只移除该条） |  |
| 391-06 | 391 | G-CAND-408 | 用户点击但目标画师由于既有搜索、来源筛选或实时列表变化而未能成功定位时，不能以【已成功定位】为由立即删除提示； | in | src/web/dashboard/ResultsPage.vue:285-290（定位失败→failed 原位反馈，不移除、不强制定位）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 成功定位后只移除该条） |  |
| 391-07 | 391 | G-CAND-408 | 该情形的失败提示反馈和重试行为由G438—G441后发规则确定。 | 非义务 |  | 复述 G438—G441（seq 421 已判） |
| 391-08 | 391 | G-CAND-408 | G403禁止为定位擅自清除/修改过滤条件、使不符合筛选的画师强行可见。 | in | src/web/dashboard/ResultsPage.vue:285-290（定位失败→failed 原位反馈，不移除、不强制定位）；tests/e2e/dashboard/results-toasts.spec.js:48（386/391 成功定位后只移除该条） |  |
| 391-09 | 391 | G-CAND-408 | G400/G401的浏览位置与数据原位更新规则照旧。 | 非义务 |  | 复述 G400/G401 |
| 391-10 | 391 | G-CAND-408 | 本决定是G403的成功点击定位与G405/G406/G407自动消失生命周期之间的后发兼容细化，并非更改点击触发条件、真… | 非义务 |  | 背景（后发兼容说明） |
| 391-11 | 391 | G-CAND-408 | 除已成功定位的对应提示外，其他提示5秒规则不受影响。 | 非义务 |  | 背景（其他提示不受影响） |
| 391-12 | 391 | G-CAND-408 | 严格分域：F17左侧异常筛选人工待办G196/G199/G201/G203的点击通知、G241端口抓取频率异常提示、F1… | 非义务 |  | 复述 G196/G199/G201/G203/G241/F13 |
| 391-13 | 391 | G-CAND-408 | G394继续禁止显示筛选后匹配画师数量，G387—G390已选来源数量提示不受影响。 | 非义务 |  | 复述 G394/G387—G390 |
| 391-14 | 391 | G-CAND-408 | 只Locked「用户点击且成功定位后，该条提示立即移除」； | 非义务 |  | 范围声明（只 Lock 成功定位后移除） |
| 391-15 | 391 | G-CAND-408 | 定位失败依G438—G441在原位置以单行反馈替换，保留原剩余生命期并允许再次点击。 | 非义务 |  | 复述 G438—G441（seq 421 已判） |
| 391-16 | 391 | G-CAND-408 | 。 | 非义务 |  | 空句 |
| 391-17 | 391 | G-CAND-408 | 旧G403/G405—G407中将「点击后去留」列为未决仅说明其记录当时的历史状态，现以G408后发明确细化为准，不视作… | 非义务 |  | 表决过程（历史状态说明） |
| 391-18 | 391 | G-CAND-408 | 仅登记G-CAND-408/PG126=A； | 非义务 |  | 范围声明（仅登记本规则） |
| 391-19 | 391 | G-CAND-408 | 原399条G-CAND历史规则、5条完全被覆盖、2条部分覆盖、撤销项、原88条DO_NOT_REASK字节不变。 | 非义务 |  | 复述清单 |
| 391-20 | 391 | G-CAND-408 | 纯Grill：仅编辑交接文档/JSON/CSV及压缩封装； | 非义务 |  | 过程标记：仅编辑交接文档 |
| 391-21 | 391 | G-CAND-408 | 不制作HTML，不编辑/运行/测试947份真实项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不运行源码 |
| 391-22 | 391 | G-CAND-408 | ZIP的SHA256/CRC是交接静态校验，不代表软件功能实现。 | 非义务 |  | 过程标记（ZIP 校验不等于功能实现） |
| 392-01 | 392 | G-CAND-409 | S04-PG127=A：仅在S04独立「抓取成果」内页中，后台经可信当前批次抓取参与记录确认【真正新加入】的画师，且在本… | in | src/web/dashboard/ResultsPage.vue:240-255（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-02 | 392 | G-CAND-409 | 被当前筛选排除、暂不在可见列表中的新画师不产生该次加入轻提示； | in | src/web/dashboard/ResultsPage.vue:240-255（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-03 | 392 | G-CAND-409 | 不得为了提醒而显示与筛选不符的画师。 | in | src/web/dashboard/ResultsPage.vue:240-255（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-04 | 392 | G-CAND-409 | 示例：当前只选Y来源，新增画师D只有P来源可信参与，虽然D是真实本批次参与者，当前不满足来源条件，不显示「画师D已加入」… | 非义务 |  | 举例 |
| 392-05 | 392 | G-CAND-409 | 用户以后改选P时依既有规则能在真实成果列表看到D。 | 非义务 |  | 背景（改选 P 后可看到 D） |
| 392-06 | 392 | G-CAND-409 | 筛选变更后不补发之前未显示的新加入提示，依G411。 | in | src/web/dashboard/ResultsPage.vue:242-248（首次/非后台加载不补发）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-07 | 392 | G-CAND-409 | 。 | 非义务 |  | 空句 |
| 392-08 | 392 | G-CAND-409 | 可见的判定须复用现行筛选：G375空格多关键词按同画师合法字段分别满足AND； | 非义务 |  | 复述 G375（seq 361 已判） |
| 392-09 | 392 | G-CAND-409 | G377可多选合法真实已验收来源，G378多来源内部任一OR； | 非义务 |  | 复述 G377/G378（seq 363/364 已判） |
| 392-10 | 392 | G-CAND-409 | G379合法来源整体条件与文本搜索整体条件AND； | 非义务 |  | 复述 G379（seq 365 已判） |
| 392-11 | 392 | G-CAND-409 | G380—G382默认全部、全项互斥和取消最后来源恢复全部规则； | 非义务 |  | 复述 G380—G382（seq 366—368 已判） |
| 392-12 | 392 | G-CAND-409 | G395跨S04内页返回保留来源选择。 | 非义务 |  | 复述 G395（seq 378 已判） |
| 392-13 | 392 | G-CAND-409 | 不加入未验收来源或篡改可信画师身份； | in | src/web/dashboard/ResultsPage.vue:240-255（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-14 | 392 | G-CAND-409 | 已有真实参与、但本次新增0仍可满足来源参与条件。 | in | src/web/dashboard/ResultsPage.vue:240-255（visible 集合取自当前 data.groups，已按筛选过滤）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-15 | 392 | G-CAND-409 | 新画师始终进入G360/G361真正参与画师集合并按稳定顺序呈现，满足后续生效筛选时可正常显示其真实摘要与合法明细； | 非义务 |  | 复述 G360/G361 |
| 392-16 | 392 | G-CAND-409 | G355整批次可信总览不因提示可见性改变。 | 非义务 |  | 复述 G355（seq 341 已判） |
| 392-17 | 392 | G-CAND-409 | 仅控制本次新增轻提示显示条件，不删除真实数据，不改变原有筛选、排序或已展开画师状态。 | in | src/web/dashboard/ResultsPage.vue:245-247（不可见→移除该条）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-18 | 392 | G-CAND-409 | G400保持当前阅读位置、G401同画师可信成果原位更新，不因刷新或重复轮询反复弹同画师的加入提示。 | 非义务 |  | 复述 G400/G401 |
| 392-19 | 392 | G-CAND-409 | 符合筛选的各新画师依G404逐人各出现一条非阻断轻提示，G403允许点击定位当前确实可见的对应画师，G405/G406基… | 非义务 |  | 复述 G403—G408（seq 386—391 已判） |
| 392-20 | 392 | G-CAND-409 | 不能擅自清空文本或来源筛选，也不能为了定位失败目标错误标记为定位成功。 | in | src/web/dashboard/ResultsPage.vue:245-247（不可见→移除该条）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 只对可见画师提示、不补发、变不可见立即移除） |  |
| 392-21 | 392 | G-CAND-409 | 此决定与F17左侧异常筛选G196/G199/G201/G203的「新增待确认画师」提示及G241端口频率异常标识作用域… | 非义务 |  | 复述 G196/G199/G201/G203/G241 |
| 392-22 | 392 | G-CAND-409 | G394禁止显示筛选匹配画师总数仍有效，G387—G390来源选择数量继续保留； | 非义务 |  | 复述 G394/G387—G390 |
| 392-23 | 392 | G-CAND-409 | 普通新增画师提示文案并非异常待办、匹配画师总数或端口告警。 | 非义务 |  | 背景（文案非待办/非计数/非告警） |
| 392-24 | 392 | G-CAND-409 | 只Locked「新增事件发生时，仅对符合当前筛选而可见的新参与画师显示加入提示」； | 非义务 |  | 范围声明（只 Lock 生成范围） |
| 392-25 | 392 | G-CAND-409 | 过滤隐藏画师在未来筛选切换后是否补发旧通知、提示倒计时起点、提示溢出排布、自动/手动关闭按钮、定位失败反馈和非鼠标设备交… | 非义务 |  | 背景（未决项） |
| 392-26 | 392 | G-CAND-409 | 此前G403/G404/G408涉及被筛选隐藏的「点击失败」是历史边界说明，本条仅缩小普通首次新加入提示生成范围，不代表… | 非义务 |  | 表决过程（历史边界说明） |
| 392-27 | 392 | G-CAND-409 | 仅新增G-CAND-409/PG127=A。 | 非义务 |  | 范围声明（仅新增本规则） |
| 392-28 | 392 | G-CAND-409 | 原400条历史G-CAND、5条完全被覆盖、2条部分覆盖、撤销与全部旧禁重问记录原样保留，DO_NOT_REASK.js… | 非义务 |  | 复述清单 |
| 392-29 | 392 | G-CAND-409 | 纯Grill：只改交接MD/JSON/CSV及打包校验，不制作HTML，不编辑、运行或功能测试947份真实项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 393-01 | 393 | G-CAND-410 | S04-PG128=A：仅对独立「抓取成果」页依G402/G404/G409生成、当前生效筛选可见的新加入真实画师轻提示… | in | src/web/dashboard/ResultsPage.vue:258-262（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-02 | 393 | G-CAND-410 | 提示如由于渲染、排队或页面刷新晚于后台事件到达，应从真正可见起算，保证完整5秒基础可见时间。 | in | src/web/dashboard/ResultsPage.vue:258-262（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-03 | 393 | G-CAND-410 | 例子：t=0秒后台确认D是真实新加入画师，t=1秒对应轻提示首次显示； | 非义务 |  | 举例（t=0/1/6） |
| 393-04 | 393 | G-CAND-410 | 若用户不点击、不悬停、提示始终在可见UI中，则t=6秒自动消失。 | 非义务 |  | 举例 |
| 393-05 | 393 | G-CAND-410 | 不得因后台早1秒确认而t=5秒即删除，削减用户可见时间。 | in | src/web/dashboard/ResultsPage.vue:258-262（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-06 | 393 | G-CAND-410 | 此例中的延迟和画师名字仅供说明。 | 非义务 |  | 举例声明 |
| 393-07 | 393 | G-CAND-410 | G404多画师各一条的独立倒计时起点分别采用各自真正显示时刻，不统一使用本轮后台批量确认时间； | in | src/web/dashboard/toast/useToastTimers.js:39-46（每个 id 独立 entry，各自起点）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-08 | 393 | G-CAND-410 | G405/G406仍规定自动消失和基础五秒，G407指针悬停仅暂停对应提示倒计时、离开时续用剩余时长而不重置，G408点… | 非义务 |  | 复述 G405—G408（seq 388—391 已判） |
| 393-09 | 393 | G-CAND-410 | G409仅新增时满足当前来源筛选与文本搜索且实际可见的画师产生初次普通提示； | 非义务 |  | 复述 G409（seq 392 已判） |
| 393-10 | 393 | G-CAND-410 | 不因为本次时间起点口径而重置筛选、缓存或补发历史提示，亦不把原本被筛选隐藏的新画师当作已可见而开启倒计时。 | in | src/web/dashboard/ResultsPage.vue:258-262（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-11 | 393 | G-CAND-410 | 后台每轮重复轮询同一位画师不得当成新事件重新生成提示。 | in | src/web/dashboard/ResultsPage.vue:258-262（先 push 渲染，$nextTick 再 timers.add，从实际显示起算）；tests/e2e/dashboard/results-toasts.spec.js:75（389 5 秒）；tests/unit/web/toast-timers.test.js（假时钟计时） |  |
| 393-12 | 393 | G-CAND-410 | G400/G401继续保留原画师阅读位置和同画师可信成果原位更新。 | 非义务 |  | 复述 G400/G401 |
| 393-13 | 393 | G-CAND-410 | 严格分域：F17异常筛选的人工待确认新画师提示G196/G199/G201/G203、S04端口G241的频率异常标识、… | 非义务 |  | 复述 G196/G199/G201/G203/G241 |
| 393-14 | 393 | G-CAND-410 | G394不显示匹配画师总数，G387—G390来源选择数量提示、G375/G377—G382来源与文本过滤逻辑及G395… | 非义务 |  | 复述 G394/G387—G390/G375/G377—G382/G395 |
| 393-15 | 393 | G-CAND-410 | 本轮仅决定S04新画师提示的计时起点； | 非义务 |  | 范围声明（只决定计时起点） |
| 393-16 | 393 | G-CAND-410 | 后续筛选变更不补发旧新加入事件依G411； | 非义务 |  | 复述 G411（seq 394 已判） |
| 393-17 | 393 | G-CAND-410 | 定位失败依G438—G441原位反馈。 | 非义务 |  | 复述 G438—G441（seq 421 已判） |
| 393-18 | 393 | G-CAND-410 | 。 | 非义务 |  | 空句 |
| 393-19 | 393 | G-CAND-410 | 点击定位失败如何反馈、提示大量堆叠、手动关闭、非鼠标/触屏交互和视觉排布亦保持未决。 | 非义务 |  | 背景（未决项） |
| 393-20 | 393 | G-CAND-410 | 只新增G-CAND-410/PG128=A； | 非义务 |  | 范围声明（仅新增本规则） |
| 393-21 | 393 | G-CAND-410 | 继承原401条G-CAND历史记录及后发覆盖、撤销项、历史失效项和原88条禁重问原字节。 | 非义务 |  | 复述清单 |
| 393-22 | 393 | G-CAND-410 | 纯Grill，只改交接元数据并做静态完整性校验，不制作HTML、不编辑、运行或功能测试947份项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 394-01 | 394 | G-CAND-411 | S04-PG129=A：仅针对S04独立「抓取成果」页的普通真实新参与画师加入轻提示。 | in | src/web/dashboard/ResultsPage.vue:240-255（按 knownArtists 差集产生提示，首次/非后台只同步不补发）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-02 | 394 | G-CAND-411 | 某画师在真实首次加入本批次成果画师集合时，因当时的来源筛选或文本搜索不满足G409当前可见条件、没有生成相应加入提示； | in | src/web/dashboard/ResultsPage.vue:240-255（按 knownArtists 差集产生提示，首次/非后台只同步不补发）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-03 | 394 | G-CAND-411 | 用户随后主动更改或清除来源/文本筛选，令这位画师首次或再次出现在当前可见列表时【不补发过去未曾显示的旧加入提示】。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-04 | 394 | G-CAND-411 | 筛选改变产生的“变得可见”不等于新的抓取参与事件，不得借此制造新的入列通知。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-05 | 394 | G-CAND-411 | 例子：起初只选Y来源，画师D经可信证据加入当前批次，但只有P来源参与记录，按G409当时没有D加入提示； | 非义务 |  | 举例 |
| 394-06 | 394 | G-CAND-411 | 后来用户切换到P，D按真实成果分组照常显示，但不出现「画师D已加入」的历史补发提示。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-07 | 394 | G-CAND-411 | 文本搜索先隐藏、之后变得匹配时同理。 | 非义务 |  | 背景（文本搜索同理） |
| 394-08 | 394 | G-CAND-411 | 假设画师和来源仅为解释例子，不虚构真实运行数据。 | 非义务 |  | 举例声明 |
| 394-09 | 394 | G-CAND-411 | 本决定不抹除D本批次实际参与记录，也不使来源筛选或关键词搜索结果失效； | 非义务 |  | 背景（不抹除真实参与记录） |
| 394-10 | 394 | G-CAND-411 | G375文本多关键词AND、G377多选、G378来源OR、G379来源与搜索AND、G380—G382默认全部/互斥/… | 非义务 |  | 复述 G375—G382/G395 |
| 394-11 | 394 | G-CAND-411 | G360原画师列表稳定顺序、G361仅本批次真实参与画师入列（真实新增0仍保留）、G400新增不跳转、G401已列入画师… | 非义务 |  | 复述 G360/G361/G400/G401 |
| 394-12 | 394 | G-CAND-411 | 只对过往在新加入时被G409筛掉且从未生成该次普通轻提示的画师禁止历史补发。 | 非义务 |  | 范围声明（只对未生成的旧提示） |
| 394-13 | 394 | G-CAND-411 | 若画师此前已经入列，仅其已有抓取结果在后台变化，仍按G401更新，不因新增数据重复制造新的画师加入事件。 | in | src/web/dashboard/ResultsPage.vue:250-254（只对真正新进入集合的 group 提示）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-14 | 394 | G-CAND-411 | 后续用户修改筛选不能重放、缓存或重建旧事件形成假提示； | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad 或非后台→只重置 knownArtists）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-15 | 394 | G-CAND-411 | 但不禁止未来真正不同画师的真实新加入事件按G409当时可见条件触发独立提示。 | in | src/web/dashboard/ResultsPage.vue:250-254（只对真正新进入集合的 group 提示）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 改筛选不补发历史）；:99（411/412 离页新增返回不补发） |  |
| 394-16 | 394 | G-CAND-411 | G402首次真实新画师轻提示、G403用户主动点击定位当前筛选可见画师、G404多位独立提示、G405自动消失、G406… | 非义务 |  | 复述 G402—G410（seq 385—393 已判） |
| 394-17 | 394 | G-CAND-411 | PG129不重新触发或重置G410五秒计时，不改变已显示提示的生命周期。 | 非义务 |  | 复述 G410（seq 393 已判） |
| 394-18 | 394 | G-CAND-411 | 严格作用域：F17左侧异常筛选新增待确认画师提示G196/G199/G201/G203、S04端口频率异常标识G241、… | 非义务 |  | 复述 G196/G199/G201/G203/G241/G394 |
| 394-19 | 394 | G-CAND-411 | 原覆盖/撤销和禁重问全部继承，不许借本题重新打开。 | 非义务 |  | 复述清单 |
| 394-20 | 394 | G-CAND-411 | 本轮只处理【历史被筛选隐藏而未显示的旧加入提示是否补发】。 | 非义务 |  | 范围声明（只处理是否补发） |
| 394-21 | 394 | G-CAND-411 | 筛选变更使旧提示目标不再匹配时依G412立即移除该提示。 | 非义务 |  | 复述 G412（seq 395 已判） |
| 394-22 | 394 | G-CAND-411 | ； | 非义务 |  | 空句 |
| 394-23 | 394 | G-CAND-411 | 提示大量堆叠/溢出、定位失败反馈、手动关闭、触屏等仍未决。 | 非义务 |  | 背景（未决项） |
| 394-24 | 394 | G-CAND-411 | 仅登记G-CAND-411/PG129=A； | 非义务 |  | 范围声明（仅登记本规则） |
| 394-25 | 394 | G-CAND-411 | 原402条历史G-CAND条目原样携带（禁止改写历史），原88条DO_NOT_REASK.json原字节保留； | 非义务 |  | 复述清单 |
| 394-26 | 394 | G-CAND-411 | 不制作HTML，不修改、运行或测试947份真实项目源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 394-27 | 394 | G-CAND-411 | 全部验证仅为ZIP/哈希静态完整性。 | 非义务 |  | 过程标记（ZIP/哈希仅静态完整性） |
| 395-01 | 395 | G-CAND-412 | S04-PG130=A：仅适用于S04独立「抓取成果」内页的普通新增画师独立轻提示：若一条由G402—G410合法产生、… | in | src/web/dashboard/ResultsPage.vue:245-247（visible 不含该画师→removeToast 立即移除）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 变不可见立即移除） |  |
| 395-02 | 395 | G-CAND-412 | 例：只选Y来源时，真正新加入且具有Y成果的画师D符合条件，出现「画师D已加入」； | 非义务 |  | 举例 |
| 395-03 | 395 | G-CAND-412 | 提示原还剩3秒时，用户将来源切换到仅P而D没有P成果，D不再是当前筛选可见结果，则D这条提示立即消失，不再悬停倒计时，不… | 非义务 |  | 举例 |
| 395-04 | 395 | G-CAND-412 | 其他仍匹配P且已显示的提示继续保持原剩余时间与悬停状态。 | in | src/web/dashboard/ResultsPage.vue:240-255（visible 由当前筛选后的 groups 计算）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 变不可见立即移除） |  |
| 395-05 | 395 | G-CAND-412 | 数据、来源与时间均为说明例子，不是实际运行记录。 | 非义务 |  | 举例声明 |
| 395-06 | 395 | G-CAND-412 | 本条仅基于【现有提示目标因后来主动改变来源或文本筛选而不可见】触发提前移除。 | 非义务 |  | 范围声明（仅此移除原因） |
| 395-07 | 395 | G-CAND-412 | 用户切换后该画师仍符合筛选时不得无故移除、重启五秒或重新生成提示； | in | src/web/dashboard/ResultsPage.vue:245-247（visible 不含该画师→removeToast 立即移除）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 变不可见立即移除） |  |
| 395-08 | 395 | G-CAND-412 | 其他仍符合筛选的新画师提示不受影响，延续G404各画师独立、G406五秒、G407悬停冻结/离开续计、G410从提示首次… | 非义务 |  | 复述 G404/G406/G407/G410 |
| 395-09 | 395 | G-CAND-412 | 提示移除不删除真实本批次抓取参与记录、已取得的合法成果和画师分组，不篡改搜索关键字/来源多选、不自动跳转、不因本次隐藏而… | 非义务 |  | 背景（移除不删数据） |
| 395-10 | 395 | G-CAND-412 | 若随后用户再改筛选让D重新可见，仅因筛选恢复不重新显示已移除的旧提示（与G411禁止历史补发的结果一致）； | in | src/web/dashboard/ResultsPage.vue:240-255（visible 由当前筛选后的 groups 计算）；tests/e2e/dashboard/results-toasts.spec.js:114（392/394/395 变不可见立即移除） |  |
| 395-11 | 395 | G-CAND-412 | 真正不同的未来新加入事件仍由G409按事件当时可见状态判断。 | 非义务 |  | 复述 G409（seq 392 已判） |
| 395-12 | 395 | G-CAND-412 | G403主动点击提示定位与G408点击并成功定位后立即仅移除本条保持有效； | 非义务 |  | 复述 G403/G408（seq 386/391 已判） |
| 395-13 | 395 | G-CAND-412 | 本轮是另一个独立移除原因：目标画师在当前筛选中不再可见。 | 非义务 |  | 范围声明（独立移除原因） |
| 395-14 | 395 | G-CAND-412 | 不能把本条解释为已点击后定位成功，也不能改写G408的成功条件。 | 非义务 |  | 范围声明（不改写 G408 成功条件） |
| 395-15 | 395 | G-CAND-412 | G400阅读位置、G401已在列表的画师可信新增成果原位更新、G375文本多关键词AND、G377—G382来源筛选与搜… | 非义务 |  | 复述清单 |
| 395-16 | 395 | G-CAND-412 | 严格区分：G409=新增事件发生时看该画师是否属于当下可见成果列表、决定是否首次生成提示； | 非义务 |  | 复述 G409（seq 392 已判） |
| 395-17 | 395 | G-CAND-412 | G411=过去根本未生成的提示在用户改变筛选后不补发； | 非义务 |  | 复述 G411（seq 394 已判） |
| 395-18 | 395 | G-CAND-412 | G412=已经生成并实际显示的提示，其目标被后来筛选隐藏时立即移除。 | 非义务 |  | 复述 G412（本条） |
| 395-19 | 395 | G-CAND-412 | 三项互不重复。 | 非义务 |  | 背景（三项互不重复） |
| 395-20 | 395 | G-CAND-412 | F17左侧异常筛选的G196/G199/G201/G203、S04端口频率异常G241、禁止显示匹配画师数量G394与本… | 非义务 |  | 复述 G196/G199/G201/G203/G241/G394 |
| 395-21 | 395 | G-CAND-412 | 只登记G-CAND-412（S04-PG130=A）。 | 非义务 |  | 范围声明（仅登记本规则） |
| 395-22 | 395 | G-CAND-412 | 不擅自决定提示悬浮/内嵌位置、同时大量通知的垂直排列与溢出、定位失败反馈、手动关闭入口、触屏动作； | 非义务 |  | 范围声明（未决项） |
| 395-23 | 395 | G-CAND-412 | 下一道候选S04-PG131讨论提示在抓取成果页中的位置并需继续排重。 | 非义务 |  | 复述 PG131（seq 396 已判） |
| 395-24 | 395 | G-CAND-412 | 保留原88条禁重问文件原字节、全部历史Locked/后发覆盖/撤销项和947份原字节真实项目源码。 | 非义务 |  | 复述清单 |
| 395-25 | 395 | G-CAND-412 | 纯Grill，不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 396-01 | 396 | G-CAND-413 | S04-PG131=A：仅就S04独立「抓取成果」页G402—G412已锁定的真实新增画师逐人独立轻提示，选用【成果列表… | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 位于来源筛选之后、画师分组之前）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选显隐、仍在列表内自然滚动）；results-toasts.spec.js:28 |  |
| 396-02 | 396 | G-CAND-413 | 提示靠近本页的专用画师搜索与真实抓取来源筛选控件，属于其下方待浏览画师成果列表的内部区域，并安排在当前实际可见画师成果分… | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 位于来源筛选之后、画师分组之前）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选显隐、仍在列表内自然滚动）；results-toasts.spec.js:28 |  |
| 396-03 | 396 | G-CAND-413 | 不放进搜索输入框、来源按钮、不插入每位画师已展开明细或整批次数据总览卡片内。 | 非义务 |  | 背景（不放进输入框/按钮/明细） |
| 396-04 | 396 | G-CAND-413 | 遵守已生效的成果页层级：G355/G356先展示真实当前批次可信总览，再到G371专用画师搜索（独占一行），再到G383… | in | src/web/dashboard/ResultsPage.vue:21-30（搜索栏→来源筛选的层级）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选显隐、仍在列表内自然滚动）；results-toasts.spec.js:28 |  |
| 396-05 | 396 | G-CAND-413 | 所谓“列表内”不是新建顶级内页、覆盖整体批次汇总或移动原有控件，也不额外增设大型标题卡片或占据整页专用区。 | 非义务 |  | 背景（非新内页/不覆盖总览） |
| 396-06 | 396 | G-CAND-413 | 示例：后台真实新增且当前筛选可见画师D与E时，依G404仍各自显示「画师D已加入」「画师E已加入」独立可点击轻提示，但呈… | 非义务 |  | 举例 |
| 396-07 | 396 | G-CAND-413 | D、E仅为解释示例，来源、数据、排序须来自真正可信记录。 | 非义务 |  | 举例声明 |
| 396-08 | 396 | G-CAND-413 | 保留G371搜索栏与G383来源区的各自布局及G372/G384已锁定的搜索和来源筛选同步滚动显隐； | 非义务 |  | 复述 G371—G384（seq 357—370 已判） |
| 396-09 | 396 | G-CAND-413 | 本条仅规定新画师提示的位置归属，不擅自规定提示跟随搜索/来源区同步隐藏、吸顶悬停、独立固定位置或滚动策略。 | 非义务 |  | 范围声明（不规定显隐/吸顶/固定） |
| 396-10 | 396 | G-CAND-413 | 用户仍能按G400/G401在新画师加入与同画师成果更新时保留当前阅读上下文，不抢焦点、不自动跳转、不改变分组开合/排序… | 非义务 |  | 复述 G400/G401（seq 383—384 已判） |
| 396-11 | 396 | G-CAND-413 | 提示本身沿用G402轻量且真实、G403点击主动定位、G404各新增画师独立一条、G405/G406短暂并5秒自动消失、… | 非义务 |  | 复述 G402—G412（seq 385—395 已判） |
| 396-12 | 396 | G-CAND-413 | G394仍不显示当前匹配画师数量。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 396-13 | 396 | G-CAND-413 | 不得将本条解释为全局toast、F17左侧异常筛选人工待办G196/G199/G201/G203或S04端口频率异常G2… | 非义务 |  | 范围声明（不改其他提示位置） |
| 396-14 | 396 | G-CAND-413 | 本轮仅新增G-CAND-413（S04-PG131=A），不预先锁定多条提示的先后排列/堆叠方向、最大同时显示数量、空间… | 非义务 |  | 范围声明（未锁排列/上限/溢出/动画） |
| 396-15 | 396 | G-CAND-413 | 下一候选PG132仅询问同区域内同时多条独立提示按加入先后如何排列，需严格排重。 | 非义务 |  | 复述 PG132（seq 397 已判） |
| 396-16 | 396 | G-CAND-413 | 历史后发覆盖/撤销项及88条禁重问均保留； | 非义务 |  | 复述清单 |
| 396-17 | 396 | G-CAND-413 | 947份真实项目源码原字节不变。 | 非义务 |  | 背景（源码原字节不变） |
| 396-18 | 396 | G-CAND-413 | 纯Grill，不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 397-01 | 397 | G-CAND-414 | S04-PG132=A：在S04独立「抓取成果」页G413已Locked的列表内部新增画师独立轻提示区，多条提示同时存在… | in | src/web/dashboard/ResultsPage.vue:250-254（按 groups 顺序 push，追加在末尾）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 按加入先后自上而下） |  |
| 397-02 | 397 | G-CAND-414 | 该条仅固定多条同时显示时的上下顺序。 | 非义务 |  | 范围声明（只固定上下顺序） |
| 397-03 | 397 | G-CAND-414 | 具体例子：画师D先真实加入，接着E，再后F，且三条提示仍在各自有效显示时段内，区域中由上到下为「画师D已加入」「画师E已… | 非义务 |  | 举例 |
| 397-04 | 397 | G-CAND-414 | 之后若有G加入，追加在F之后。 | 非义务 |  | 背景（G 追加在 F 之后） |
| 397-05 | 397 | G-CAND-414 | 示例画师和数量不是实际成果，实际先后须依据可信真实加入事件； | 非义务 |  | 举例声明 |
| 397-06 | 397 | G-CAND-414 | 不伪造时间、不改变原始成果。 | 非义务 |  | 背景（不伪造时间） |
| 397-07 | 397 | G-CAND-414 | 保持G404每位画师一条独立可点击提示，G405/G406/G410各自从实际显示开始的5秒独立计时，G407各自鼠标悬… | 非义务 |  | 复述 G403—G412（seq 386—395 已判） |
| 397-08 | 397 | G-CAND-414 | 某条消失后其余在原有相对先后顺序下自然衔接，不重置其5秒，不引起列表自动跳转、当前阅读位置丢失或搜索/来源条件改变。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（v-for 自上而下，新条追加在下方）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 按加入先后自上而下） |  |
| 397-09 | 397 | G-CAND-414 | 维持G355/G371/G383/G413既有层级：本批次可信总览→画师搜索→来源筛选→列表内部新增画师独立轻提示→画师… | in | src/web/dashboard/ResultsPage.vue:250-254（按 groups 顺序 push，追加在末尾）；tests/e2e/dashboard/results-toasts.spec.js:28（385/387/397 按加入先后自上而下） |  |
| 397-10 | 397 | G-CAND-414 | 禁止把本条扩展为F17异常筛选人工待办G196/G199/G201/G203、端口异常G241或G394匹配画师数量展示… | 非义务 |  | 复述 G196/G199/G201/G203/G241/G394 |
| 397-11 | 397 | G-CAND-414 | 本轮只Lock G-CAND-414（PG132=A），不预定提示区域的最大高度、同时显示上限、提示超过可见空间的滚动/… | 非义务 |  | 范围声明（未锁高度/上限/滚动/动画） |
| 397-12 | 397 | G-CAND-414 | 下一候选PG133：若同时出现很多条，提示区域是否自然增高还是限制高度并内部滚动； | 非义务 |  | 复述 PG133（seq 398 已判） |
| 397-13 | 397 | G-CAND-414 | G415尚未登记。 | 非义务 |  | 背景（G415 当时尚未登记） |
| 397-14 | 397 | G-CAND-414 | 保留88条DO_NOT_REASK原字节，947份项目源码原字节不变，纯Grill不制作HTML不运行/修改源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 398-01 | 398 | G-CAND-415 | S04-PG133=B：在独立「抓取成果」页G413确定的列表内新增画师提示区域中，如同时存在较多条G404逐画师独立轻… | in | src/web/dashboard/NewArtistToasts.vue:71-75（listMaxHeight 最多完整 3 条）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 限高 3 条＋溢出常显细滑块） |  |
| 398-02 | 398 | G-CAND-415 | 此条仅选择提示容器的高度受限+内部滚动溢出策略，不锁定具体像素高度、最大可见提示数、滚动条样式。 | 非义务 |  | 范围声明（不锁像素高度/样式） |
| 398-03 | 398 | G-CAND-415 | 例子：后台短时间确证新增D、E、F、G、H、I等多位真实参与画师，依G404仍为每位生成各自独立提示、依G414旧上新下… | 非义务 |  | 举例 |
| 398-04 | 398 | G-CAND-415 | 在可用高度范围内显示部分条目，其余通过该区域内滚动浏览，不把多条合并为“新增N位”，也不丢弃超出高度的仍有效提示。 | in | src/web/dashboard/NewArtistToasts.vue:71-75（listMaxHeight 最多完整 3 条）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 限高 3 条＋溢出常显细滑块） |  |
| 398-05 | 398 | G-CAND-415 | 示例名字和数量均非实际数据。 | 非义务 |  | 举例声明 |
| 398-06 | 398 | G-CAND-415 | 保持G405/G406/G410每位提示从实际出现起独立5秒自动消失、G407指针悬停在对应提示上暂停其本人的剩余计时、… | 非义务 |  | 复述 G403—G412 |
| 398-07 | 398 | G-CAND-415 | 被滚动到非可视区域的条目不擅自重新计时、不因为区内滚动自动停止其他提示的计时。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y: auto 内部滚动，不挤压下方分组）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 限高 3 条＋溢出常显细滑块） |  |
| 398-08 | 398 | G-CAND-415 | 若可见性和倒计时存在进一步交互边界，应另行Grill，勿臆断。 | 非义务 |  | 背景（进一步边界另行 Grill） |
| 398-09 | 398 | G-CAND-415 | 提示容器仍位于G413已锁定的画师搜索及来源筛选之下、成果画师分组之前； | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y: auto 内部滚动，不挤压下方分组）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 限高 3 条＋溢出常显细滑块） |  |
| 398-10 | 398 | G-CAND-415 | 保留G414先加入在上，后加入在下； | 非义务 |  | 复述 G414（seq 397 已判） |
| 398-11 | 398 | G-CAND-415 | 区域内部滚动不能强迫主成果页跳转、抢焦点、自动改变筛选、挪动G355可信总览、G371搜索或G383来源控件。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y: auto 内部滚动，不挤压下方分组）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 限高 3 条＋溢出常显细滑块） |  |
| 398-12 | 398 | G-CAND-415 | 历史F17 G196/G199/G201/G203新增异常待办提示、G241端口频率异常和G394不显示筛选后匹配画师数… | 非义务 |  | 复述 G196/G199/G201/G203/G241/G394 |
| 398-13 | 398 | G-CAND-415 | 本轮仅Lock G-CAND-415/PG133=B； | 非义务 |  | 范围声明（仅 Lock 本条） |
| 398-14 | 398 | G-CAND-415 | 最多完整展示3条依G416，溢出时滑块依G423常显； | 非义务 |  | 复述 G416/G423（seq 399/406 已判） |
| 398-15 | 398 | G-CAND-415 | 通知区域主动滚动时依G426暂停计时并在G427规定的停止300ms后恢复。 | 非义务 |  | 复述 G426/G427（seq 409/410 已判） |
| 398-16 | 398 | G-CAND-415 | 窄屏实际可操作性仍须验证。 | 非义务 |  | 范围声明（窄屏可操作性待验证） |
| 398-17 | 398 | G-CAND-415 | 。 | 非义务 |  | 空句 |
| 398-18 | 398 | G-CAND-415 | 最多完整可见3条依G416； | 非义务 |  | 复述 G416（seq 399 已判） |
| 398-19 | 398 | G-CAND-415 | 具体像素高度仍由实际布局约束。 | 非义务 |  | 背景（像素高度由布局约束） |
| 398-20 | 398 | G-CAND-415 | 仍纯Grill，保留原88条禁重问记录、947源码原字节不动、不运行或生成HTML。 | 非义务 |  | 过程标记：不制作 HTML、不运行源码 |
| 399-01 | 399 | G-CAND-416 | S04-PG134=A：在G413确定的S04「抓取成果」页列表内部新增真实画师轻提示区，G415已锁限高和区域内部滚动… | in | src/web/dashboard/NewArtistToasts.vue:49-50,71-75（MAX_VISIBLE=3，高度按 min(count,3)）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 最多完整 3 条） |  |
| 399-02 | 399 | G-CAND-416 | 不采用5条为可见上限。 | in | src/web/dashboard/NewArtistToasts.vue:49-50,71-75（MAX_VISIBLE=3，高度按 min(count,3)）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 最多完整 3 条） |  |
| 399-03 | 399 | G-CAND-416 | 只Locked可见完整条数的目标上限，不规定固定像素高度。 | 非义务 |  | 范围声明（不锁像素高度） |
| 399-04 | 399 | G-CAND-416 | 例如D、E、F、G、H、I六位真实新画师先后加入且独立提示均未到期时，默认提示区域最多容纳3条完整提示，超出部分仍保留在… | 非义务 |  | 举例 |
| 399-05 | 399 | G-CAND-416 | 仍按G414旧上新下的实际加入先后排列，不因为超出可见区域而合并提示、丢弃提示或更改某条提示的计时。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（超出部分内部滚动，不合并/不丢弃）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 最多完整 3 条） |  |
| 399-06 | 399 | G-CAND-416 | 例中的字母不是实际项目数据。 | 非义务 |  | 举例声明 |
| 399-07 | 399 | G-CAND-416 | G404的逐画师独立提示不变； | 非义务 |  | 复述 G404（seq 387 已判） |
| 399-08 | 399 | G-CAND-416 | G405/G406/G410的每条5秒从实际显示开始计时、G407悬停仅暂停对应条目的剩余时间、G403/G408用户主… | 非义务 |  | 复述 G403—G412（seq 386—395 已判） |
| 399-09 | 399 | G-CAND-416 | 新提示加入与自动滚动依G417，滚动条可见条件依G423，常态5px/悬停8px/命中14px/最短32px依G433—… | 非义务 |  | 复述 G417/G423/G433—G436（seq 400/406/416—419 已判） |
| 399-10 | 399 | G-CAND-416 | 窄屏信息不遮挡仍须验收。 | 非义务 |  | 范围声明（窄屏信息不遮挡待验收） |
| 399-11 | 399 | G-CAND-416 | ； | 非义务 |  | 空句 |
| 399-12 | 399 | G-CAND-416 | 不能将“最多3条”误解释为所有窗口必须始终显示恰好3条。 | in | src/web/dashboard/NewArtistToasts.vue:49-50,71-75（MAX_VISIBLE=3，高度按 min(count,3)）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 最多完整 3 条） |  |
| 399-13 | 399 | G-CAND-416 | G413位置仍为批次可信总览→画师搜索→来源筛选→通知区域→画师成果分组； | 非义务 |  | 复述 G413（seq 396 已判） |
| 399-14 | 399 | G-CAND-416 | G415通知区域限高并内部滚动仍然生效。 | 非义务 |  | 复述 G415（seq 398 已判） |
| 399-15 | 399 | G-CAND-416 | 新增提示不得打断G400当前阅读、强制主列表跳转、重置筛选； | in | src/web/dashboard/NewArtistToasts.vue:49-50,71-75（MAX_VISIBLE=3，高度按 min(count,3)）；tests/e2e/dashboard/results-toast-region.spec.js:36（398/399/406/416/417/418/419/429 最多完整 3 条） |  |
| 399-16 | 399 | G-CAND-416 | G394禁止匹配画师总数展示不变。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 399-17 | 399 | G-CAND-416 | F17 G196/G199/G201/G203异常人工待办通知和G241端口频率异常提示属于不同作用域，不受3条上限约束… | 非义务 |  | 复述 G196/G199/G201/G203/G241（其他批次已判） |
| 399-18 | 399 | G-CAND-416 | 本轮只登记G-CAND-416/PG134=A。 | 非义务 |  | 范围声明（仅登记本规则） |
| 399-19 | 399 | G-CAND-416 | 尚未决定通知区域的具体高度、滚动条或触屏样式、窄屏可见规则，以及内嵌通知区已经滚动时新提示到来是否自动滚动到最下方。 | 非义务 |  | 背景（未决项） |
| 399-20 | 399 | G-CAND-416 | 下一候选S04-PG135研究“区域内已有滚动位置，新增提示到达后是否自动滚到末尾”，G417未登记。 | 非义务 |  | 复述 PG135（seq 400 已判） |
| 399-21 | 399 | G-CAND-416 | 保留原88条禁重问与947份源码原字节不变，不制作HTML、不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 400-01 | 400 | G-CAND-417 | S04-PG135=A：在S04「抓取成果」列表内部的普通新增画师独立轻提示区域中，用户已经滚动查看较早加入的画师提示时… | in | src/web/dashboard/NewArtistToasts.vue:94-96,127-146（beforeUpdate 记锚点、updated 恢复内部滚动，不跳底）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 追加新提示保留提示区内部滚动位置） |  |
| 400-02 | 400 | G-CAND-417 | 例如已有画师D/E/F/G/H的普通独立提示，用户在限高区域内查看较早的D/E/F； | 非义务 |  | 举例 |
| 400-03 | 400 | G-CAND-417 | 新增I时在H下方追加I的提示，但可见内容不突然跳到I。 | 非义务 |  | 举例 |
| 400-04 | 400 | G-CAND-417 | 需要查看I时，用户可自行在通知区域内部滚动。 | in | src/web/dashboard/NewArtistToasts.vue:94-96,127-146（beforeUpdate 记锚点、updated 恢复内部滚动，不跳底）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 追加新提示保留提示区内部滚动位置） |  |
| 400-05 | 400 | G-CAND-417 | 此为示例，不代表项目实际数据。 | 非义务 |  | 举例声明 |
| 400-06 | 400 | G-CAND-417 | 本题只限定“新有效提示加入时”通知区域内部滚动位置。 | 非义务 |  | 范围声明（只限定内部滚动位置） |
| 400-07 | 400 | G-CAND-417 | 不改变G400主成果浏览位置/阅读锚点、G413区域位置、G414加入先后旧上新下、G415限高内部滚动、G416空间允… | 非义务 |  | 复述 G400/G413—G416/G403/G408 |
| 400-08 | 400 | G-CAND-417 | G405/G406/G410每条提示从实际出现时独立计时5秒，G407鼠标悬停暂停对应条目，G409/G411/G412… | 非义务 |  | 复述 G405—G412（seq 388—395 已判） |
| 400-09 | 400 | G-CAND-417 | 不可把本轮解释成“新通知不得出现”或“主页面不更新”。 | 非义务 |  | 范围声明（不得解释为不出现/不更新） |
| 400-10 | 400 | G-CAND-417 | G196/G199/G201/G203 F17人工待办提示与G241端口告警不受本决定影响； | 非义务 |  | 复述 G196/G199/G201/G203/G241 |
| 400-11 | 400 | G-CAND-417 | G394仍不显示匹配画师总数。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 400-12 | 400 | G-CAND-417 | 本轮仅登记G-CAND-417/PG135=A。 | 非义务 |  | 范围声明（仅登记本规则） |
| 400-13 | 400 | G-CAND-417 | 提示到期、手动移除导致通知条数减少时，通知区高度是否随内容自动收缩尚未Locked； | 非义务 |  | 背景（高度收缩未 Lock，见 G418） |
| 400-14 | 400 | G-CAND-417 | 拟列为下一候选S04-PG136/G418。 | 非义务 |  | 复述 PG136/G418（seq 401 已判） |
| 400-15 | 400 | G-CAND-417 | 窄屏适配、实际高度、滚动条外观亦未Locked。 | 非义务 |  | 背景（窄屏/高度/滚动条未 Lock） |
| 400-16 | 400 | G-CAND-417 | 原88条禁重问原字节保留，947份源码原字节不变； | 非义务 |  | 复述清单 |
| 400-17 | 400 | G-CAND-417 | 纯Grill，不制作HTML，不修改或运行源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 401-01 | 401 | G-CAND-418 | S04-PG136=A：在S04「抓取成果」页搜索与来源筛选之后、画师成果分组之前的新增真实画师独立轻提示区域，当有效提… | in | src/web/dashboard/NewArtistToasts.vue:71-75（listMaxHeight 随 count 变化，1—2 条贴合内容）；tests/e2e/dashboard/results-toast-region.spec.js:80（401/402/406 提示减少时高度随内容收缩） |  |
| 401-02 | 401 | G-CAND-418 | 例如有效提示原有5条，之后只剩画师G、H的2条，则通知区域从G415/G416的上限高度收缩到实际两条所需高度，下面的画… | 非义务 |  | 举例 |
| 401-03 | 401 | G-CAND-418 | 若只剩1条则只占用1条空间。 | in | src/web/dashboard/NewArtistToasts.vue:71-75（listMaxHeight 随 count 变化，1—2 条贴合内容）；tests/e2e/dashboard/results-toast-region.spec.js:80（401/402/406 提示减少时高度随内容收缩） |  |
| 401-04 | 401 | G-CAND-418 | 例中名称和数字仅作交互说明。 | 非义务 |  | 举例声明 |
| 401-05 | 401 | G-CAND-418 | 本题仅决定“仍有至少1条有效提示时”的动态内容贴合高度； | 非义务 |  | 范围声明（只决定至少 1 条时） |
| 401-06 | 401 | G-CAND-418 | 不擅自确定全部提示消失后提示区域是否完全隐藏、是否保留占位或其过渡动画。 | 非义务 |  | 范围声明（全消失后是否隐藏由 G419 定） |
| 401-07 | 401 | G-CAND-418 | 下一候选PG137/G419待排重，未登记。 | 非义务 |  | 复述 PG137/G419（seq 402 已判） |
| 401-08 | 401 | G-CAND-418 | G413确定区域嵌于列表且位于筛选后； | 非义务 |  | 复述 G413（seq 396 已判） |
| 401-09 | 401 | G-CAND-418 | G414旧上新下； | 非义务 |  | 复述 G414（seq 397 已判） |
| 401-10 | 401 | G-CAND-418 | G415限高且超出内部滚动； | 非义务 |  | 复述 G415（seq 398 已判） |
| 401-11 | 401 | G-CAND-418 | G416最多完整显示3条； | 非义务 |  | 复述 G416（seq 399 已判） |
| 401-12 | 401 | G-CAND-418 | G417新有效提示到来时保持用户已选的通知区域内部滚动位置，这些均维持。 | 非义务 |  | 复述 G417（seq 400 已判） |
| 401-13 | 401 | G-CAND-418 | 内容减少后若当前内部滚动偏移超出有效范围，采用可用范围约束即可，不将此解释为新提示到来时自动滚动。 | in | src/web/dashboard/NewArtistToasts.vue:212（max-height 150ms ease-out 过渡收缩）；tests/e2e/dashboard/results-toast-region.spec.js:80（401/402/406 提示减少时高度随内容收缩） |  |
| 401-14 | 401 | G-CAND-418 | G400主成果阅读位置与G401同画师成果更新、G402—G412新增画师独立提示与五秒、悬停、点击定位、筛选变化规则均… | 非义务 |  | 复述 G400—G412（seq 383—395 已判） |
| 401-15 | 401 | G-CAND-418 | F17 G196/G199/G201/G203异常筛选人工待办提示、G241端口频率异常均不继承本规则； | 非义务 |  | 复述 G196/G199/G201/G203/G241 |
| 401-16 | 401 | G-CAND-418 | G394继续禁显示匹配画师总数。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 401-17 | 401 | G-CAND-418 | 仅登记G-CAND-418/PG136=A； | 非义务 |  | 范围声明（仅登记本规则） |
| 401-18 | 401 | G-CAND-418 | 88条原禁重问原字节保留； | 非义务 |  | 复述清单 |
| 401-19 | 401 | G-CAND-418 | 947份源码原字节未改，纯Grill，无HTML、不运行或修改源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 402-01 | 402 | G-CAND-419 | S04-PG137=A：在S04「抓取成果」页、画师搜索和来源筛选之后、画师成果分组之前的普通“新增画师”独立轻提示区域… | in | src/web/dashboard/NewArtistToasts.vue:9-10（v-if toasts.length > 0，0 条即不渲染、不占位）；tests/e2e/dashboard/results-toast-region.spec.js:80（401/402/406 全部消失后整区隐藏并回收占位） |  |
| 402-02 | 402 | G-CAND-419 | 下方画师成果列表自然衔接筛选区域。 | 非义务 |  | 背景（下方列表自然衔接） |
| 402-03 | 402 | G-CAND-419 | 本题只决定有效普通新增画师提示数为0时的空容器显隐和占位，不决定隐藏/重新显示过渡动画、具体像素、窄屏适配或滚动条样式。 | 非义务 |  | 范围声明（不决定动画/像素/窄屏/滚动条） |
| 402-04 | 402 | G-CAND-419 | 出现后续真实新增且满足当前筛选条件的画师时，依据G402/G409和G413正常在既定位置显示新通知区域； | in | src/web/dashboard/NewArtistToasts.vue:9-10（v-if toasts.length > 0，0 条即不渲染、不占位）；tests/e2e/dashboard/results-toast-region.spec.js:80（401/402/406 全部消失后整区隐藏并回收占位） |  |
| 402-05 | 402 | G-CAND-419 | 这不是针对旧已被筛选隐藏画师补发通知，G411仍有效。 | 非义务 |  | 复述 G411（seq 394 已判） |
| 402-06 | 402 | G-CAND-419 | G418仍剩1—2条时容器按内容缩小、G416最多同时完整显示3条、G415限高内滚、G414旧上新下、G417新增时保… | 非义务 |  | 复述 G414—G418（seq 397—401 已判） |
| 402-07 | 402 | G-CAND-419 | G400当前成果阅读位置、G401可信成果原位更新、G403/G408用户点击成功定位后移除、G405—G407/G41… | 非义务 |  | 复述 G400—G412（seq 383—395 已判） |
| 402-08 | 402 | G-CAND-419 | 本轮G-CAND-419仅登记PG137=A； | 非义务 |  | 范围声明（仅登记本规则） |
| 402-09 | 402 | G-CAND-419 | G196/G199/G201/G203是F17异常筛选待确认画师提示，G241是端口卡频率异常，均不同作用域； | 非义务 |  | 复述 G196/G199/G201/G203/G241 |
| 402-10 | 402 | G-CAND-419 | G394禁止显示匹配画师总数继续有效。 | 非义务 |  | 复述 G394（seq 377 已判） |
| 402-11 | 402 | G-CAND-419 | 原88条禁重问文件原字节保留； | 非义务 |  | 复述清单 |
| 402-12 | 402 | G-CAND-419 | 947份真实源码原字节不变。 | 非义务 |  | 背景（源码原字节不变） |
| 402-13 | 402 | G-CAND-419 | 纯Grill，不制作HTML，不修改或运行任何源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 403-01 | 403 | G-CAND-420 | S04-PG138=A：S04独立「抓取成果」页中，G413已经确定位置的逐画师新增轻提示区域，在从0条有效提示变为有新… | in | src/web/dashboard/NewArtistToasts.vue:9-10,254-269（transition nat：opacity＋max-height 150ms Ease-out）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-02 | 403 | G-CAND-420 | 当最后一条提示因独立5秒到期、成功点击定位或筛选变化等合法原因消失、有效提示变为0时，立即开始简短平滑的淡出/收起过渡，… | in | src/web/dashboard/NewArtistToasts.vue:9-10,254-269（transition nat：opacity＋max-height 150ms Ease-out）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-03 | 403 | G-CAND-420 | 过渡只影响提示区域的视觉显隐，不得制造、延迟或拦截真实提示事件。 | in | src/web/dashboard/NewArtistToasts.vue:255-269（只改 opacity/max-height，不拦截事件）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-04 | 403 | G-CAND-420 | 与G419共存：最后一条提示结束即刻触发清空/收起逻辑，短暂动画完成后容器必须完全退出布局、不保留空框、空白或不可交互遮… | in | src/web/dashboard/NewArtistToasts.vue:260-264（leave-to max-height:0，动画后退出布局）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-05 | 403 | G-CAND-420 | 不得将「平滑动画」作为长期保留占位的借口。 | in | src/web/dashboard/NewArtistToasts.vue:260-264（leave-to max-height:0，动画后退出布局）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-06 | 403 | G-CAND-420 | 与G418共存：非零1—2条时根据内容动态缩小； | 非义务 |  | 背景（与 G418 共存） |
| 403-07 | 403 | G-CAND-420 | G415内部滚动和G416最多完整3条继续有效。 | 非义务 |  | 复述 G415/G416（seq 398/399 已判） |
| 403-08 | 403 | G-CAND-420 | 与G400/G396—G399阅读恢复约束共存：通知区高度的视觉变化不得抢焦点、触发整页自动跳转、破坏搜索/来源筛选或用… | in | src/web/dashboard/NewArtistToasts.vue:255-269（只改 opacity/max-height，不拦截事件）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-09 | 403 | G-CAND-420 | G414旧上新下、G417新增保持通知内部滚动位置、G402—G412通知独立计时/筛选/点击定位不改； | 非义务 |  | 复述 G402—G418（seq 385—401 已判） |
| 403-10 | 403 | G-CAND-420 | 不得为了动效重置五秒计时、重复发送新画师事件或改变后端抓取结果。 | in | src/web/dashboard/NewArtistToasts.vue:255-269（只改 opacity/max-height，不拦截事件）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 统一 150ms Ease-out） |  |
| 403-11 | 403 | G-CAND-420 | 本题仅决定整个普通新增画师轻提示区域在出现和清空时使用简短平滑显隐动效，不锁定具体毫秒时长、缓动曲线、单条提示是否独立动… | 非义务 |  | 范围声明（不锁时长/曲线/单条动画） |
| 403-12 | 403 | G-CAND-420 | 动效应避免影响可操作性。 | 非义务 |  | 背景（动效不影响可操作性） |
| 403-13 | 403 | G-CAND-420 | F17异常筛选新待办画师提示G196/G199/G201/G203、端口频率异常G241与本题不同作用域，G394禁止显… | 非义务 |  | 复述 G196/G199/G201/G203/G241/G394 |
| 403-14 | 403 | G-CAND-420 | 纯Grill，不制作HTML，不修改或运行947份源码。 | 非义务 |  | 过程标记：不制作 HTML、不修改源码 |
| 404-01 | 404 | G-CAND-421 | S04-PG139=A：S04独立「抓取成果」页内、画师搜索和来源筛选后、成果列表前的普通新增画师独立轻提示区域，依据G… | in | src/web/dashboard/NewArtistToasts.vue:254-268（.nat-enter-active/.nat-leave-active opacity+max-height 过渡，时长取 var(--dash-motion)）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-02 | 404 | G-CAND-421 | 最后一条有效提示结束→容器淡出/收起的动画也持续150毫秒。 | in | src/web/dashboard/NewArtistToasts.vue:260-264（leave-to 时 max-height:0，动画结束退出布局）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-03 | 404 | G-CAND-421 | 每个过渡从开始到完成分别以150毫秒为目标，不选250毫秒。 | in | src/web/dashboard/NewArtistToasts.vue:254-268（.nat-enter-active/.nat-leave-active opacity+max-height 过渡，时长取 var(--dash-motion)）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-04 | 404 | G-CAND-421 | 只固定整块新增提示区域的显示和隐藏过渡时长，不改G406/G410每位画师提示实际显示起算的5秒生命期，不让150毫秒动… | in | src/web/dashboard/toast/useToastTimers.js（durationMs 来自 tokens.results.toastDurationMs=5000，容器过渡不参与计时）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-05 | 404 | G-CAND-421 | G407逐人鼠标悬停暂停计时、G408主动点击并成功定位后立即移除单条提示、G409/G411/G412筛选可见及不补发… | in | src/web/dashboard/NewArtistToasts.vue:254-268（.nat-enter-active/.nat-leave-active opacity+max-height 过渡，时长取 var(--dash-motion)）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-06 | 404 | G-CAND-421 | 最后一条提示结束立即启动隐藏过渡，150毫秒结束后按G419彻底隐藏并回收全部占位，不留下不可交互空层。 | in | src/web/dashboard/NewArtistToasts.vue:260-264（leave-to 时 max-height:0，动画结束退出布局）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-07 | 404 | G-CAND-421 | 与G400主成果阅读锚点和G396—G399跨页恢复共存，不能因150毫秒容器变化抢焦点、滚动主列表或破坏搜索筛选。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（readAnchor/restoreAnchor，提示增删只补偿容器内滚动量，不动主列表）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-08 | 404 | G-CAND-421 | G413区域位置、G414旧上新下、G415限高内滚、G416最多完整显示3条、G417新条不滚动通知区、G418非零1… | in | src/web/dashboard/NewArtistToasts.vue:49-50,207-214（MAX_VISIBLE=3；超出内部滚动，不合并/不丢弃）；tests/e2e/dashboard/results-toast-region.spec.js:161（403/404/405/426/427/428 150ms Ease-out）；:36（最多完整 3 条）；:80（收缩与隐藏）；tests/e2e/dashboard/results-toasts.spec.js:48（点击只移除本人）、:86（悬停暂停）、:196（失败反馈不重置生命期） |  |
| 404-09 | 404 | G-CAND-421 | 本轮G-CAND-421仅决定整个S04普通新增画师轻提示区域的显示和隐藏动画时长均为150毫秒，缓动曲线由G422确定… | 非义务 |  | 规则边界/归属说明：只声明本规则管时长、曲线归 G422，无可独立运行的行为 |
| 404-10 | 404 | G-CAND-421 | F17异常待确认画师提示G196/G199/G201/G203、端口频率异常G241不同作用域； | 非义务 |  | 作用域排除说明：F17 异常提示与端口异常提示不在本区，无实现义务 |
| 404-11 | 404 | G-CAND-421 | G394禁显匹配画师数量仍有效。 | 非义务 |  | 跨规则引用（G394 仍有效），本规则不新增行为 |
| 404-12 | 404 | G-CAND-421 | 纯Grill，不制作HTML、不修改、不运行947份项目源码。 | 非义务 |  | Grill 过程声明，非产品行为 |
| 405-01 | 405 | G-CAND-422 | S04-PG140=A：G420/G421已Locked的S04「抓取成果」页普通新增画师提示区域的显隐（出现、平滑展开… | in | src/web/dashboard/NewArtistToasts.vue:255-257,272,278（ease-out；仓内无 ease-in-out）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-02 | 405 | G-CAND-422 | 不选Ease-in-out。 | in | src/web/dashboard/NewArtistToasts.vue:255-257,272,278（ease-out；仓内无 ease-in-out）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-03 | 405 | G-CAND-422 | 只选速度曲线和承继已经Locked的时长，不改变动画是否存在、位置及生命周期。 | in | src/web/dashboard/NewArtistToasts.vue:257（时长仍取同一令牌，未改动画存在性/位置/生命周期）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-04 | 405 | G-CAND-422 | 用户本轮明确后发补充：“后续所有添加动画都统一使用这个过度动画标准”。 | 非义务 |  | 用户原话引述（后发补充），属背景 |
| 405-05 | 405 | G-CAND-422 | 据此将150毫秒+Ease-out登记为【此后Grill-me整个项目中未来新增的过渡动画默认统一标准】，跨S04、F1… | in | src/web/shell/tokens.json:29（motionMs=150）+ src/web/dashboard/DashboardPage.vue:83（根节点 --dash-motion，全仪表盘组件继承）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-06 | 405 | G-CAND-422 | 今后只要在后续Grill或实现中真正决定新增一段有始有终的UI过渡动画，默认采用duration=150ms、easin… | in | src/web/shell/tokens.json:29（motionMs=150）+ src/web/dashboard/DashboardPage.vue:83（根节点 --dash-motion，全仪表盘组件继承）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-07 | 405 | G-CAND-422 | 不重复询问持续时长或曲线。 | 非义务 |  | Grill 询问流程说明，非产品行为 |
| 405-08 | 405 | G-CAND-422 | 其他独立Grill仍可决定动画是否需要、触发条件、显示范围、布局和可访问性。 | 非义务 |  | Grill 决策权限说明（其他规则仍可决定动画是否需要/触发/布局），非运行时行为 |
| 405-09 | 405 | G-CAND-422 | 【时间与覆盖边界】这项后发全局统一标准面向本次决定之后新增的动画，并非把历史上明确Locked的其他参数暗改或撤销； | 非义务 |  | 时间与覆盖边界说明，无独立行为 |
| 405-10 | 405 | G-CAND-422 | 如果日后某项明确要求例外或与既有有效Locked发生冲突，必须把例外和后发覆盖来源显式登记再处理，不能默默覆盖。 | 非义务 |  | 流程约束（例外须显式登记），无可运行断言 |
| 405-11 | 405 | G-CAND-422 | 它不意味着给所有静态控件强制添加动画，不改变业务倒计时、抓取间隔、网络超时、加载状态的计时时间或软件运行性能参数。 | 非义务 |  | 作用域排除：不给静态控件强制加动画、不改业务计时 |
| 405-12 | 405 | G-CAND-422 | G400成果阅读位置与G396—G399跨页恢复保护不受影响； | 非义务 |  | 跨规则引用（G400 不受影响） |
| 405-13 | 405 | G-CAND-422 | G406/G410每条新画师提示实际显示5秒、G407悬停暂停、G408点击成功定位立即移除、G409—G412筛选判断… | in | tests/e2e/dashboard/results-toasts.spec.js:75/86/48；tests/e2e/dashboard/results-toast-region.spec.js:36/137；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-14 | 405 | G-CAND-422 | G420提示区域使用平滑过渡，G421显隐各150毫秒，本轮仅给G420的缓动曲线选Ease-out并确立后续新增动画全… | in | src/web/dashboard/NewArtistToasts.vue:255-257,272,278（ease-out；仓内无 ease-in-out）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-15 | 405 | G-CAND-422 | F17 G196/G199/G201/G203异常待办提示和G241端口频率异常提示仍是其他作用域，不受S04提示5秒生… | 非义务 |  | 作用域排除说明（F17/端口异常各自作用域） |
| 405-16 | 405 | G-CAND-422 | 但未来如果专门为它们新增UI过渡动画，适用统一150毫秒+Ease-out默认。 | in | src/web/shell/tokens.json:29（motionMs=150）+ src/web/dashboard/DashboardPage.vue:83（根节点 --dash-motion，全仪表盘组件继承）；tests/e2e/dashboard/results-toast-region.spec.js:161（150ms Ease-out 断言 getComputedStyle transition） |  |
| 405-17 | 405 | G-CAND-422 | G394禁显匹配画师数量仍生效。 | 非义务 |  | 跨规则引用（G394） |
| 405-18 | 405 | G-CAND-422 | 单条提示加入与消失的动效依G447—G449为150ms Ease-out，滚动条外观依G433—G436。 | 非义务 |  | 跨规则引用（单条动效 G447—449、滚动条 G433—436 由后续 seq 判定） |
| 405-19 | 405 | G-CAND-422 | ； | 非义务 |  | 标点残片，无命题内容 |
| 405-20 | 405 | G-CAND-422 | 纯Grill，不制作HTML、不修改或运行947份源码。 | 非义务 |  | Grill 过程声明 |
| 406-01 | 406 | G-CAND-423 | S04-PG141=A：独立「抓取成果」页G413的普通真实新增画师轻提示内嵌限高区域，在实际有效提示内容超过G416最… | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 与 thumb 以 v-if="overflow" 渲染，无 hover/滚动前置条件）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-02 | 406 | G-CAND-423 | 用户可以立即判断区域下方还有内容。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 与 thumb 以 v-if="overflow" 渲染，无 hover/滚动前置条件）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-03 | 406 | G-CAND-423 | 当有效提示数量不足以造成内部溢出（例如只有1、2或3条且空间足够）时，不显示多余滚动条； | in | src/web/dashboard/NewArtistToasts.vue:147-165（measure：scrollHeight>clientHeight+1 才置 overflow，否则 thumbHeight=0）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-04 | 406 | G-CAND-423 | G418非零1—2条高度自动收缩，G419零条容器回收保持有效。 | in | src/web/dashboard/ResultsPage.vue:41-46（零条时不渲染提示区，G419 回收占位）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-05 | 406 | G-CAND-423 | 滚动条显示条件以真实内容是否溢出为准，不机械假设画师数量必然导致溢出； | in | src/web/dashboard/NewArtistToasts.vue:147-165（measure：scrollHeight>clientHeight+1 才置 overflow，否则 thumbHeight=0）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-06 | 406 | G-CAND-423 | 狭窄窗口下应以实际可用尺寸决定。 | in | src/web/dashboard/NewArtistToasts.vue:99-102（ResizeObserver 观察 list，窄窗按实际 clientHeight 重算）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-07 | 406 | G-CAND-423 | 与G414旧提示在上新提示追加在下、G415区域限高内部滚动、G416最多完整显示3条、G417新提示到来时保持当前滚动… | in | src/web/dashboard/NewArtistToasts.vue:114-146（增删只按阅读锚点补偿，G414/G415/G416/G417 行为不变）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-08 | 406 | G-CAND-423 | 滚动条显隐不触发自动滚到底、不强制改变主成果阅读位置或已有通知锚点。 | in | src/web/dashboard/NewArtistToasts.vue:166-170（onScroll 仅 emit scroll + measure，不写 scrollTop 到底/不抢焦点）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-09 | 406 | G-CAND-423 | 滚动条应属于提示区域本身，不额外放在G371搜索框或G383来源筛选区； | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 与 thumb 以 v-if="overflow" 渲染，无 hover/滚动前置条件）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-10 | 406 | G-CAND-423 | G386明确来源筛选区不设内部滚动条，仍独立生效。 | in | src/web/dashboard/ResultsSourceFilter.vue:63-72（chips flex-wrap，无 max-height/overflow，不设内部滚动条）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-11 | 406 | G-CAND-423 | 仅选择“有溢出时常显，无溢出时隐藏”的可见性策略； | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 与 thumb 以 v-if="overflow" 渲染，无 hover/滚动前置条件）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-12 | 406 | G-CAND-423 | 滚动条外观及宽度已按G433—G436锁定； | 非义务 |  | 跨规则引用（滚动条外观/宽度由 G433—G436 判定） |
| 406-13 | 406 | G-CAND-423 | 提示移除的阅读锚点依G424/G425。 | 非义务 |  | 跨规则引用（锚点由 G424/G425 判定） |
| 406-14 | 406 | G-CAND-423 | 。 | 非义务 |  | 标点残片，无命题内容 |
| 406-15 | 406 | G-CAND-423 | 任何未来真正新增的显隐过渡动画依G421/G422统一150ms Ease-out，不因此强制给原本无动画的滚动动作新增… | 非义务 |  | 作用域说明：未来新增动画沿用 150ms Ease-out，不强制给滚动动作加动画 |
| 406-16 | 406 | G-CAND-423 | 保持G400成果阅读位置、G406/G410独立5秒、G407悬停暂停、G408点击成功后仅移除对应通知、G409—G4… | in | src/web/dashboard/NewArtistToasts.vue:114-146（增删只按阅读锚点补偿，G414/G415/G416/G417 行为不变）；tests/e2e/dashboard/results-toast-region.spec.js:36（溢出常显滚动条）、:80（无溢出即无 thumb）、:92（内部滚动保持）、:137（不随筛选显隐）、tests/e2e/dashboard/results-source-filter.spec.js:73（筛选区无内部滚动条） |  |
| 406-17 | 406 | G-CAND-423 | 纯Grill，不做HTML，不修改/运行947份源码。 | 非义务 |  | Grill 过程声明 |
| 407-01 | 407 | G-CAND-424 | S04-PG142=A：仅针对独立「抓取成果」页 G413 内嵌的真实新增画师独立轻提示滚动容器。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（锚点读写只作用于 nat__list 滚动容器）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-02 | 407 | G-CAND-424 | 在用户已主动向下滚动、正在阅读一条或多条仍有效画师提示时，如果这些当前可见目标之前的旧提示因各自5秒计时到期、用户成功点… | in | src/web/dashboard/NewArtistToasts.vue:114-126（readAnchor 取首个底部越过容器顶的条目 + 顺序表）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-03 | 407 | G-CAND-424 | 例如通知按G414真实加入先后排列D、E、F、G、H，用户已滚到查看G、H，旧提示D从上方移除； | in | src/web/dashboard/NewArtistToasts.vue:127-146（restoreAnchor 按 delta 补偿 scrollTop，不置 0、不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-04 | 407 | G-CAND-424 | 只要G、H仍有效且可见，就维持其阅读可见位置。 | in | src/web/dashboard/NewArtistToasts.vue:127-146（restoreAnchor 按 delta 补偿 scrollTop，不置 0、不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-05 | 407 | G-CAND-424 | 不能因删除上方D而强制将视线跳回列表顶部、跳至最新画师、跳至成果主列表或重置用户选择。 | in | src/web/dashboard/NewArtistToasts.vue:127-146（restoreAnchor 按 delta 补偿 scrollTop，不置 0、不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-06 | 407 | G-CAND-424 | 若被用户当作锚点的画师提示本身也到期、被合法移除或不满足筛选，原锚点已不存在，则不能强行保留不存在的提示，也不能改变真实… | in | src/web/dashboard/NewArtistToasts.vue:134-139（锚点消失时先找下方最近有效，再回退上方最近有效）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-07 | 407 | G-CAND-424 | 当前阅读通知消失后依G425由下一条有效通知接替。 | in | src/web/dashboard/NewArtistToasts.vue:134-139（锚点消失时先找下方最近有效，再回退上方最近有效）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-08 | 407 | G-CAND-424 | 没有任何有效通知时仍按G419隐藏回收占位； | in | src/web/dashboard/ResultsPage.vue:41-46（无有效提示时整区不渲染）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-09 | 407 | G-CAND-424 | 滚动偏移超出有效范围时允许限制在剩余可滚范围。 | in | src/web/dashboard/NewArtistToasts.vue:127-146（restoreAnchor 按 delta 补偿 scrollTop，不置 0、不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-10 | 407 | G-CAND-424 | 本题区别G417（新的有效提示追加时保留当前通知区滚动位置），并不覆盖G397/G398/G399（从其他S04内页返回… | in | src/web/dashboard/ResultsPage.vue:165-208（主列表滚动状态与提示容器互不写入）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-11 | 407 | G-CAND-424 | 本次只处理【旧提示从当前阅读位置上方移除】导致的提示区域内部滚动锚点，不跨作用域。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（锚点读写只作用于 nat__list 滚动容器）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-12 | 407 | G-CAND-424 | 继续遵守G404逐画师独立通知、G406/G410实际显示后5秒各自计时、G407悬停暂停、G408用户点击成功定位只移… | in | src/web/dashboard/toast/useToastTimers.js:78-104（移除只删条目，不重启/不延长他人计时）；tests/e2e/dashboard/results-toast-region.spec.js:106（上方旧条移除后保持阅读位置）、:122（锚点自身消失由下一条接替）、:149（边界滚动传给主页） |  |
| 407-13 | 407 | G-CAND-424 | 纯Grill，947份项目源码不改不运行，不制作HTML。 | 非义务 |  | Grill 过程声明 |
| 408-01 | 408 | G-CAND-425 | S04-PG143=A：仅针对S04独立「抓取成果」页、G413列表内部的真实新增画师独立轻提示区。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（同一容器内锚点接替，仅 nat__list）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-02 | 408 | G-CAND-425 | 用户正在阅读、作为通知容器内部滚动内容锚点的一条画师提示，如果该提示自身因5秒到期、用户成功点击定位后移除、或筛选变化不… | in | src/web/dashboard/NewArtistToasts.vue:134-139（present 判定后 after=下方最近有效，before=上方最近有效，after 优先）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-03 | 408 | G-CAND-425 | 按G414既有旧上新下排序找下一条，不回滚到无效/过期内容。 | in | src/web/dashboard/NewArtistToasts.vue:135-137（按 readAnchor 记录的 order 顺序向后/向前查找）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-04 | 408 | G-CAND-425 | 例如提示按E、F、G、H排列，用户正在看F，F合法消失时优先让G占据F原先所在的可见阅读区域。 | in | src/web/dashboard/NewArtistToasts.vue:134-139（present 判定后 after=下方最近有效，before=上方最近有效，after 优先）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-05 | 408 | G-CAND-425 | 若G已失效，依次向后寻找仍有效的H等； | in | src/web/dashboard/NewArtistToasts.vue:135-137（按 readAnchor 记录的 order 顺序向后/向前查找）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-06 | 408 | G-CAND-425 | 只有原锚点之后没有任何仍有效提示时，才回退寻找前面最近的一条仍有效提示（如E），尽量维持邻近阅读位置。 | in | src/web/dashboard/NewArtistToasts.vue:134-139（present 判定后 after=下方最近有效，before=上方最近有效，after 优先）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-07 | 408 | G-CAND-425 | 本规则的“接替阅读位置”只代表内部滚动位置和仍有效通知的视线锚点，不要求自动展开、强制选择或点击任何提示，不产生新事件、… | in | src/web/dashboard/NewArtistToasts.vue:140-145（只写 scrollTop 差值，不点击/不展开/不产生新事件）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-08 | 408 | G-CAND-425 | 所有提示消失按G419回收隐藏区域。 | in | src/web/dashboard/ResultsPage.vue:41-46（全消失时回收）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-09 | 408 | G-CAND-425 | 滚动偏移无法精确保持时限制在现存合法范围。 | in | src/web/dashboard/NewArtistToasts.vue:134-139（present 判定后 after=下方最近有效，before=上方最近有效，after 优先）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-10 | 408 | G-CAND-425 | 与G424不同：G424处理被删的是当前锚点上方的旧通知且当前锚点仍有效，本规则处理当前锚点【本身消失】时的定位回退； | 非义务 |  | 与 G424 的分工说明，无独立行为 |
| 408-11 | 408 | G-CAND-425 | 与G417新通知追加保留当前滚动位置、G397/G400主成果画师定位互不覆盖。 | in | src/web/dashboard/ResultsPage.vue:165-208（与主列表锚点/分页恢复互不覆盖）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-12 | 408 | G-CAND-425 | 保留G404逐人独立通知、G406/G410实际显示后各自5秒、G407悬停仅对应提示暂停、G408点击并成功定位移除对… | in | src/web/dashboard/toast/useToastTimers.js:78-104（接替不重启计时）；tests/e2e/dashboard/results-toast-region.spec.js:122（408 锚点自身消失由下一条接替）、:106（407 上方移除保持位置）、:149（不抢主列表滚动） |  |
| 408-13 | 408 | G-CAND-425 | 纯Grill不创建HTML、不运行或修改947份源码。 | 非义务 |  | Grill 过程声明 |
| 409-01 | 409 | G-CAND-426 | S04-PG144=A/G426：仅针对S04独立「抓取成果」页G413—G416内嵌、限高且允许内部滚动的真实新增画师… | in | src/web/dashboard/toast/useToastTimers.js:82-87（beginScroll → pauseAll('scroll')，并重置 300ms 结束计时）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-02 | 409 | G-CAND-426 | 用户【主动拖动该通知区自身滚动条、在该通知区内使用鼠标滚轮或其他等效指向设备连续发出滚动操作】期间，临时暂停该区域内【全… | in | src/web/dashboard/toast/useToastTimers.js:82-87（beginScroll → pauseAll('scroll')，并重置 300ms 结束计时）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-03 | 409 | G-CAND-426 | 已滚出提示容器可视范围、但仍真实有效的其他条目同样暂停； | in | src/web/dashboard/toast/useToastTimers.js:65-68（pauseAll 遍历 entries 全部条目，不只悬停条）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-04 | 409 | G-CAND-426 | 不能把这解释为重新计时或复活已失效通知。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（pause/resume 只停/续剩余时间，不重置、不复活）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-05 | 409 | G-CAND-426 | 例如当前D、E、F分别剩余2、3、4秒，用户主动拖动提示区域滚动条阅读G/H时，D/E/F以及该区域其他仍有效提示的剩余… | 非义务 |  | 举例说明（D/E/F 剩余秒数冻结），行为已由 409-02 判定 |
| 409-06 | 409 | G-CAND-426 | 滚动操作结束后，各条提示从各自尚存的剩余时间继续，不统一重新获得5秒、不更改原始实际显示时刻(G410)； | in | src/web/dashboard/toast/useToastTimers.js:48-63（pause/resume 只停/续剩余时间，不重置、不复活）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-07 | 409 | G-CAND-426 | 仍满足G407单条悬停暂停的条目，必须继续按悬停规则暂停，不能因全局滚动暂停解除而强行恢复计时。 | in | src/web/dashboard/toast/useToastTimers.js:17,42（activeReasons 集合，悬停 hover 与 scroll/drag 是并列原因）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-08 | 409 | G-CAND-426 | 【明确后发局部覆盖 G415】G415的第三条早期边界含“...不因为区内滚动自动停止其他提示的计时”，这与用户后来明确… | 非义务 |  | 规则冲突背景说明（G415 该句与 PG144=A 冲突），无独立行为 |
| 409-09 | 409 | G-CAND-426 | 在【用户主动实际滚动通知容器期间】以本G426为准，G415仅这一句在该限定范围内部分失效。 | 非义务 |  | 规则效力范围声明（G415 该句在主动滚动期间部分失效），行为由 409-02 判定 |
| 409-10 | 409 | G-CAND-426 | G415原有“通知区限高、超出内部滚动、非可见提示不重启5秒、其他交互不擅自停表、不得改变真实画师成果列表”的部分全部继… | in | src/web/dashboard/NewArtistToasts.vue:15,207-214（限高 + 内部滚动不变）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-11 | 409 | G-CAND-426 | G415历史规则原文保留，不静默改写。 | 非义务 |  | 原文保留声明，非产品行为 |
| 409-12 | 409 | G-CAND-426 | G407单条鼠标悬停暂停仍有效：未主动滚动时，仅悬停对应条目就仅暂停该条； | in | src/web/dashboard/ResultsPage.vue:269-272（单条悬停 pause(artistId,'hover')）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-13 | 409 | G-CAND-426 | 主动滚动时G426暂停全部。 | in | src/web/dashboard/toast/useToastTimers.js:82-87（beginScroll → pauseAll('scroll')，并重置 300ms 结束计时）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-14 | 409 | G-CAND-426 | 不得把“只要鼠标放在通知区任意空白位置就暂停全部”误作为本轮决定，滚动结束的精确事件/短暂停顿判据另设PG145候选，不… | in | src/web/dashboard/toast/useToastTimers.js:82-87（beginScroll → pauseAll('scroll')，并重置 300ms 结束计时）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-15 | 409 | G-CAND-426 | G405/G406/G410单条提示的基础5秒、自真正显示起算； | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自渲染后起算）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-16 | 409 | G-CAND-426 | G408点击成功定位后移除、G409/G411/G412来源/搜索过滤与历史不补发及筛选不再匹配时删除、G414旧上新下… | in | src/web/dashboard/ResultsPage.vue:269-272（单条悬停 pause(artistId,'hover')）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-17 | 409 | G-CAND-426 | 即使滚动期间触发点击成功/筛选不匹配等合法立即移除条件也不阻止删除； | in | src/web/dashboard/toast/useToastTimers.js:48-63（pause/resume 只停/续剩余时间，不重置、不复活）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-18 | 409 | G-CAND-426 | 暂停仅针对5秒自然到期。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（pause/resume 只停/续剩余时间，不重置、不复活）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-19 | 409 | G-CAND-426 | 严格分域：不改变G397/G400的主成果列表阅读位置与导航，不覆盖F17异常筛选G196/G199/G201/G203… | 非义务 |  | 作用域排除（不改主列表阅读位置/F17/端口异常），无新增行为 |
| 409-20 | 409 | G-CAND-426 | G422以后新增动画150ms Ease-out默认标准继续生效，不将150ms当作倒计时或滚动结束判据。 | in | src/web/dashboard/toast/useToastTimers.js:17,42（activeReasons 集合，悬停 hover 与 scroll/drag 是并列原因）；tests/e2e/dashboard/results-toast-region.spec.js:92（400 内部滚动保持）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停）、:196（失败不重置生命期） |  |
| 409-21 | 409 | G-CAND-426 | 本轮纯Grill，不制作HTML、不修改、不导入或运行947份项目源码。 | 非义务 |  | Grill 过程声明 |
| 410-01 | 410 | G-CAND-427 | S04-PG145=B/G427：仅针对S04独立「抓取成果」内页的新增真实参与画师轻提示内嵌滚动容器，细化G426【用… | in | src/web/dashboard/toast/useToastTimers.js:82-87（每次滚动输入 clearTimer 后重设 scrollIdleMs 计时）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-02 | 410 | G-CAND-427 | 例如用户第一次滚动后间隔200毫秒又发出滚动输入，前段200毫秒仍属持续滚动期间，区内所有当前有效提示倒计时继续冻结； | 非义务 |  | 举例说明（200ms 内二次输入仍属持续滚动） |
| 410-03 | 410 | G-CAND-427 | 从第二次输入重新计算300毫秒安静期。 | in | src/web/dashboard/toast/useToastTimers.js:82-87（每次滚动输入 clearTimer 后重设 scrollIdleMs 计时）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-04 | 410 | G-CAND-427 | 连续滚动输入反复刷新结束判据，不能把两次短暂间隔错误当成已结束。 | in | src/web/dashboard/toast/useToastTimers.js:82-87（每次滚动输入 clearTimer 后重设 scrollIdleMs 计时）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-05 | 410 | G-CAND-427 | 计时结束后每条通知从自己原本的剩余秒数续计； | in | src/web/dashboard/toast/useToastTimers.js:89-95（endScroll → resumeAll('scroll')）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-06 | 410 | G-CAND-427 | 绝不统一重置成5秒、改变G410实际显示起点、复活/补发过期通知。 | in | src/web/dashboard/toast/useToastTimers.js:89-95（endScroll → resumeAll('scroll')）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-07 | 410 | G-CAND-427 | G426用户拖动通知区域本身的滚动条时，滚动暂停自拖动开始并持续到释放滚动条为止； | in | src/web/dashboard/toast/useToastTimers.js:97-104（beginDrag/endDrag 直接 pauseAll/resumeAll，不附加 300ms）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-08 | 410 | G-CAND-427 | 拖动条释放即作为该次拖动结束，不强行附加本条的300毫秒滚轮防抖延迟。 | in | src/web/dashboard/toast/useToastTimers.js:97-104（beginDrag/endDrag 直接 pauseAll/resumeAll，不附加 300ms）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-09 | 410 | G-CAND-427 | 若同时仍有滚轮/触控板输入尚在300毫秒无新输入判定期内，须等对应滚动暂停条件全部解除后才恢复，不得靠释放一个条件解除另… | in | src/web/dashboard/toast/useToastTimers.js:60-63（paused 集合清空才 start，两个原因互不解除）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-10 | 410 | G-CAND-427 | 恢复时仍要分别遵守G407单条鼠标悬停暂停：鼠标仍悬停于某一有效提示时该条继续停表，其他没有额外暂停原因的有效提示各自继… | in | src/web/dashboard/toast/useToastTimers.js:60-63（paused 集合清空才 start，两个原因互不解除）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-11 | 410 | G-CAND-427 | 只将滚动结束检测细化，不改变G426“主动滚动期间暂停全区所有仍有效提示”或G415被G426局部覆盖的历史判定； | in | src/web/dashboard/toast/useToastTimers.js:82-87（每次滚动输入 clearTimer 后重设 scrollIdleMs 计时）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-12 | 410 | G-CAND-427 | G415限高内滚仍有效，不新增后发覆盖。 | in | src/web/dashboard/toast/useToastTimers.js:89-95（endScroll → resumeAll('scroll')）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-13 | 410 | G-CAND-427 | 此次【300毫秒】是滚动操作结束的无输入间隔判据，不是UI动画，不与G422全项目未来新增过渡动画150ms Ease-… | 非义务 |  | 概念澄清（300ms 是输入间隔判据，不是动画时长），无独立行为 |
| 410-14 | 410 | G-CAND-427 | 不修改G406/G410的5秒基础生命周期，不修改G408成功定位后移除、G409/G411/G412来源/文本搜索匹配… | in | src/web/dashboard/toast/useToastTimers.js:60-63（paused 集合清空才 start，两个原因互不解除）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-15 | 410 | G-CAND-427 | 计时暂停也不阻止筛选不再匹配或成功定位等合法即时移除。 | in | src/web/dashboard/toast/useToastTimers.js:75-80（remove 立即删除，不受暂停约束）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-16 | 410 | G-CAND-427 | 作用域限于S04成果页新增真实画师提示滚动容器，禁止把300ms应用于主成果列表页面滚动、S04其他内页、F17异常筛选… | in | src/web/dashboard/NewArtistToasts.vue:16（滚动事件只来自提示容器）；tests/e2e/dashboard/results-toasts.spec.js:86（悬停暂停/恢复）、:99（切页清除）；tests/e2e/dashboard/results-toast-region.spec.js:149（边界滚动传递） |  |
| 410-17 | 410 | G-CAND-427 | 是否暂停整个提示区域时鼠标仅悬停在容器空白处、转到别的S04页时旧通知生命周期等，不能据本轮擅自决定； | 非义务 |  | 明确未决项（空白处悬停、转页后生命周期另议），本轮无义务 |
| 410-18 | 410 | G-CAND-427 | 下一候选PG146必须排重后才提问。 | 非义务 |  | Grill 流程要求（下一候选须排重），非产品行为 |
| 410-19 | 410 | G-CAND-427 | 纯Grill； | 非义务 |  | Grill 过程声明 |
| 410-20 | 410 | G-CAND-427 | 不制作HTML、不修改、导入或运行947份项目真实源码。 | 非义务 |  | Grill 过程声明 |
| 411-01 | 411 | G-CAND-428 | 【R182后发修正优先】离开抓取成果可见结果视图即清除旧新增画师提示，含切到其他S04页、切换应用、最小化等使成果结果视… | in | src/web/dashboard/ResultsPage.vue:270-273（clearToasts 清 timers+toasts）；src/web/dashboard/ResultsPage.vue:364-371（visibilityState=hidden 调 clearToasts 后 return）；tests/e2e/dashboard/results-toasts.spec.js:226（411-01/411-02/411-11 视图 hidden 清除全部提示、返回不恢复、新事件可再生成） | 原判 out（r8）：hidden 分支只 reload 不清提示、计时不终止。整改 r8b 关闭：hidden 与切页 beforeDestroy（:154-161）走同一 clearToasts；e2e :226 造 2 条（1 条 hover 暂停）→ hidden 断言 0、visible 仍 0、新事件再生成 1 |
| 411-02 | 411 | G-CAND-428 | 返回不恢复旧提示。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） | 切页返回路径已实现（firstLoad 不产提示）；「最小化后返回」路径的缺口随 411-01 登记 |
| 411-03 | 411 | G-CAND-428 | 原文仅以切页为触发条件的更窄口径失效； | 非义务 |  | 规则效力声明（更窄口径失效），行为由 411-01 判定 |
| 411-04 | 411 | G-CAND-428 | 其余限定仍有效。 | 非义务 |  | 效力保留声明，无独立行为 |
| 411-05 | 411 | G-CAND-428 | S04-PG146=A / G428：用户在同一次软件运行中从S04独立「抓取成果」内页切换离开、进入其他S04内页时，… | in | src/web/dashboard/ResultsPage.vue:154-160（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-06 | 411 | G-CAND-428 | 离页行为为这些既有提示的终止条件，不能继续保留其剩余倒计时或在返回时恢复显示同一旧提示。 | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-07 | 411 | G-CAND-428 | 例如画师D的新增加入提示已经真实显示2秒、基础5秒还剩3秒，此时用户切换到S04「抓取任务」内页：当离开抓取成果内页时就… | in | src/web/dashboard/ResultsPage.vue:154-160（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-08 | 411 | G-CAND-428 | 2秒后返回抓取成果内页，不重新显示D那条旧提示、也不把原剩余3秒或补足5秒作为恢复展示理由。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-09 | 411 | G-CAND-428 | 其他原本正在显示的E/F等独立提示同样全部清除。 | in | src/web/dashboard/ResultsPage.vue:154-160（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-10 | 411 | G-CAND-428 | 若离开时用户正悬停某条提示而依G407暂停，或正在主动滚动提示容器而依G426/G427暂停全区倒计时，仍须在离开成果内… | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-11 | 411 | G-CAND-428 | 全区暂停、悬停暂停与300毫秒滚动结束条件只约束页面内仍有效提示的自然到期计时，不阻止本G428的切页清除，不遗留跨页暂… | in | src/web/dashboard/toast/useToastTimers.js:106-113（clear 清条目 + 结束滚动计时 + 清 activeReasons）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-12 | 411 | G-CAND-428 | 清除不删除画师的真实抓取成果或对应列表分组。 | in | src/web/dashboard/ResultsPage.vue:154-160（beforeDestroy：timers.clear() + toasts=[]）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-13 | 411 | G-CAND-428 | 离开与返回继续遵守G395来源筛选保留、G396页面滚动位置恢复、G397优先原画师、G398原画师消失时回到最近有效位… | in | src/web/dashboard/ResultsPage.vue:165-208（滚动位置/锚点会话态独立保存恢复）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-14 | 411 | G-CAND-428 | 上述数据与阅读状态必须保留。 | in | src/web/dashboard/ResultsPage.vue:165-208（滚动位置/锚点会话态独立保存恢复）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-15 | 411 | G-CAND-428 | 本G428只清除G402—G425所述「S04抓取成果内页普通新增真实参与画师轻提示」，不得顺带清除搜索词、改变筛选、画… | in | src/web/dashboard/ResultsPage.vue:295-350（搜索词、来源筛选、展开态各有独立 setter，清除提示不触碰）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-16 | 411 | G-CAND-428 | 本轮没有决定【用户不在成果内页期间后台新加入的真实画师，返回时是否为这类新事件另行产生加入提示】，必须保留为PG147独… | 非义务 |  | 明确未决项（PG147 另案），本轮无义务 |
| 411-17 | 411 | G-CAND-428 | 也不修改G409新增当时可见筛选条件、G411改变筛选不补发历史提示、G412筛选变为不可见即清除。 | in | src/web/dashboard/ResultsPage.vue:242-248（firstLoad/非后台分支只同步 knownArtists，不产提示）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-18 | 411 | G-CAND-428 | 禁止把此次回页不恢复「离页前已有旧提示」扩展推断为其他时间发生的新事件一律不通知。 | 非义务 |  | 解释边界（禁止外推），无独立行为 |
| 411-19 | 411 | G-CAND-428 | 不同作用域隔离：F17异常筛选待确认画师的提示G196/G199/G201/G203、G241端口异常标识、其他S04内… | 非义务 |  | 作用域排除（F17/端口异常/其他内页不受约束） |
| 411-20 | 411 | G-CAND-428 | G419零条通知时提示区隐藏并回收占位、G420/G421/G422相关过渡动画及全局未来动画150ms Ease-ou… | in | src/web/dashboard/ResultsPage.vue:41-46（零条时整区不渲染）；tests/e2e/dashboard/results-toasts.spec.js:99（411/412 切离成果页清除已显示提示；离页期间新增返回不补发） |  |
| 411-21 | 411 | G-CAND-428 | 仅登记本G-CAND-428/PG146=A，原88条DO_NOT_REASK、现行后发覆盖与撤销项完整保留，继续纯Gr… | 非义务 |  | Grill 过程声明 |
| 412-01 | 412 | G-CAND-429 | S04-PG147=A / G429：仅针对用户离开S04独立「抓取成果」内页、停留在其他S04内页期间，后台首次可信确… | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-02 | 412 | G-CAND-429 | 用户以后返回「抓取成果」时，【不为这段离页期间已经发生的新画师加入事件补发任何普通加入轻提示】； | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-03 | 412 | G-CAND-429 | 这些画师仍须正常进入真实抓取成果集合，符合当前筛选时正常列在画师成果列表中。 | in | src/server/crawl/results.js:63-130（画师成果集合由服务端分页生成，与前端提示无关）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-04 | 412 | G-CAND-429 | 例如用户在S04「抓取任务」内页时后台首次新增画师D（仅有P来源或有Y/P来源的可信参与记录），后来用户返回S04「抓取… | in | src/server/crawl/results.js:63-130（画师成果集合由服务端分页生成，与前端提示无关）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-05 | 412 | G-CAND-429 | 无论D在返回时是否恰好可见，都不补发「画师D已加入」。 | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-06 | 412 | G-CAND-429 | 不得为重新打开页面、加载完成、列表刷新或恢复定位而把这次离页事件再次认定为刚加入。 | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-07 | 412 | G-CAND-429 | 与G428分域：G428处理离开成果页之前【已经显示】的旧提示在切页瞬间清除、返回不恢复； | 非义务 |  | 与 G428 的分工说明，无独立行为 |
| 412-08 | 412 | G-CAND-429 | 本G429处理离页期间首次发生、过去根本未在成果页显示过的新事件在返回时也不补发。 | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-09 | 412 | G-CAND-429 | 两者不能合并或相互混淆； | 非义务 |  | 两规则不可合并的说明，无独立行为 |
| 412-10 | 412 | G-CAND-429 | 不删除真实记录，不禁用用户正在成果页时发生的、符合G402/G409的后续真正新增事件的正常提示。 | in | src/web/dashboard/ResultsPage.vue:250-253（仅后台刷新且不在 knownArtists 才提示）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-11 | 412 | G-CAND-429 | 继续遵守G395—G399：来源筛选、搜索与主成果页面阅读位置、原画师锚点和加载完成后的定位按原Locked恢复； | in | src/web/dashboard/ResultsPage.vue:165-208（筛选/阅读位置恢复）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-12 | 412 | G-CAND-429 | G409要求新增事件触发提示时需符合当前来源/文本筛选可见性，G411禁止仅因后来更改筛选而补发未展示的旧加入提示； | in | src/web/dashboard/ResultsPage.vue:250-253（仅后台刷新且不在 knownArtists 才提示）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-13 | 412 | G-CAND-429 | 本G429明确将离页期间的首次新增事件排除在返回补发机制之外，无须评价它在发生当时的页面内筛选可见性。 | in | src/web/dashboard/ResultsPage.vue:240-255（syncToasts：firstLoad 或非后台时只同步 knownArtists 并清理不可见条，不 addToast）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-14 | 412 | G-CAND-429 | 不得擅自清空来源筛选、跳转到刚加入的画师或自动展开其他画师。 | in | src/web/dashboard/ResultsPage.vue:295-350（不清空筛选、不跳转、不展开）；tests/e2e/dashboard/results-toasts.spec.js:99（离页期间新增 302 返回后无提示且列表含 12 组） |  |
| 412-15 | 412 | G-CAND-429 | F17异常筛选待确认画师提醒G196/G199/G201/G203、G241端口异常标识、抓取任务内页状态信息以及非本轮… | 非义务 |  | 作用域排除说明 |
| 412-16 | 412 | G-CAND-429 | G422以后新增的UI过渡动画统一150ms Ease-out继续有效； | 非义务 |  | 跨规则引用（G422 150ms 标准继续有效），无新增行为 |
| 412-17 | 412 | G-CAND-429 | 不需要为本轮添加动画。 | 非义务 |  | 本轮不新增动画，无可运行义务 |
| 412-18 | 412 | G-CAND-429 | 边界：本轮仅定离开「抓取成果」且仍处于其他S04内页期间产生的新画师首次加入事件在用户返回时【不补发】。 | 非义务 |  | 本轮边界声明 |
| 412-19 | 412 | G-CAND-429 | 不就软件最小化、失焦、其他软件主页面切换等尚无明确证据的额外情形扩展推断； | 非义务 |  | 明确不外推（最小化/失焦另核），本轮无义务 |
| 412-20 | 412 | G-CAND-429 | 上述情形是否视作离页另行核对。 | 非义务 |  | 待核事项声明 |
| 412-21 | 412 | G-CAND-429 | 原88条禁重问、已有后发覆盖及撤销项保留。 | 非义务 |  | 禁重问台账声明 |
| 412-22 | 412 | G-CAND-429 | 只登记G-CAND-429，不制作HTML，不修改、导入、执行或测试947份源码。 | 非义务 |  | Grill 过程声明 |
| 413-01 | 413 | G-CAND-430 | S04-PG148=A / G430：仅约束S04独立「抓取成果」内页、G402/G404/G413已明确的【真实新增画… | in | src/web/dashboard/toast/ToastItem.vue:16（:title="toast.name"，完整可信名）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-02 | 413 | G-CAND-430 | 提示内容维持【单行】，超出部分在视觉上使用省略号，不让名称自动换行、撑高单条提示或增加整块区域高度； | in | src/web/dashboard/toast/ToastItem.vue:58-63（white-space:nowrap + text-overflow:ellipsis + overflow:hidden）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-03 | 413 | G-CAND-430 | 短名称完整显示，不为了省略而无谓截断。 | in | src/web/dashboard/toast/ToastItem.vue:58-63（white-space:nowrap + text-overflow:ellipsis + overflow:hidden）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-04 | 413 | G-CAND-430 | 例如真实画师显示名Very_Long_Artist_Name_Example_2026放入当前提示可用宽度不足时，在一行… | in | src/web/dashboard/toast/ToastItem.vue:58-63（white-space:nowrap + text-overflow:ellipsis + overflow:hidden）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-05 | 413 | G-CAND-430 | 不要将截断后的显示字符串写回真实画师标准名、已登记账号或别名，也不得拿截断的文字参与画师身份匹配、排序、来源筛选或普通文… | in | src/server/crawl/results.js:16-24（group.name 取自真实画师名，提示只渲染不回写）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-06 | 413 | G-CAND-430 | 鼠标指针悬停在该提示内对应的画师名称上时，应可读取【该画师未经截断的完整可信显示名称】，例如使用轻量悬停说明； | in | src/web/dashboard/toast/ToastItem.vue:16（:title="toast.name"，完整可信名）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-07 | 413 | G-CAND-430 | 不要求点击才能知道全名。 | in | src/web/dashboard/toast/ToastItem.vue:16（:title="toast.name"，完整可信名）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-08 | 413 | G-CAND-430 | 完整名称需来自现存可信画师身份/显示名字段，不得虚构或将未经确认的别名当成标准名。 | in | src/server/crawl/results.js:16-24（group.name 取自真实画师名，提示只渲染不回写）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-09 | 413 | G-CAND-430 | 悬停说明只是查看文本，不触发画师定位、展开/收起、跳页或其他导航； | in | src/web/dashboard/toast/ToastItem.vue:5-15（button 点击定位、hover 事件；title 不拦截点击/不导航）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-10 | 413 | G-CAND-430 | 具体说明层外观、方位及非鼠标设备的查看方式不由本轮决定。 | 非义务 |  | 明确未决项（说明层外观/方位/非鼠标查看方式另议），本轮无义务 |
| 413-11 | 413 | G-CAND-430 | 继续遵守G403/G408：点击对应独立提示只有目标确实可见且成功定位时才移除该条提示； | in | src/web/dashboard/ResultsPage.vue:284-293（locate：仅命中真实分组才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-12 | 413 | G-CAND-430 | 单行省略与悬停全名不能使提示不可点击或把用户导向其他画师。 | in | src/web/dashboard/toast/ToastItem.vue:5-15（button 点击定位、hover 事件；title 不拦截点击/不导航）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-13 | 413 | G-CAND-430 | G407悬停在对应提示范围内仍暂停该条5秒倒计时； | in | src/web/dashboard/toast/ToastItem.vue:5-15（button 点击定位、hover 事件；title 不拦截点击/不导航）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-14 | 413 | G-CAND-430 | 查看全名不重置计时、不额外延长超过剩余时间。 | in | src/web/dashboard/toast/ToastItem.vue:5-15（button 点击定位、hover 事件；title 不拦截点击/不导航）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-15 | 413 | G-CAND-430 | 用户主动滚动通知区时G426/G427全区计时暂停及300ms恢复判据保持。 | in | src/web/dashboard/toast/ToastItem.vue:5-15（button 点击定位、hover 事件；title 不拦截点击/不导航）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-16 | 413 | G-CAND-430 | 提示区仍按G413位于画师搜索与来源筛选之后、画师成果分组之前，G414先加入在上新加入在下，G415/G416限高并最… | in | src/web/dashboard/ResultsPage.vue:32-39（提示区位于搜索/来源筛选之后、成果分组之前）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-17 | 413 | G-CAND-430 | 采用单行截断不改变G418/G419高度随有效提示数收缩及全清空回收占位，也不改变G400阅读位置稳定、G422未来新增… | in | src/web/dashboard/toast/ToastItem.vue:58-63（white-space:nowrap + text-overflow:ellipsis + overflow:hidden）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-18 | 413 | G-CAND-430 | 与G31画师列表历史别名悬停展示严格分域：G31既有画师名称按钮的其他已知名称与历史别名，不等于S04普通新画师加入提示… | 非义务 |  | 与 G31 画师列表历史别名悬停的分域声明，无新增行为 |
| 413-19 | 413 | G-CAND-430 | 本轮不改画师列表通用名称排版、名字历史、身份识别、已证伪别名过滤(G78)或其他页面。 | 非义务 |  | 作用域排除（不改通用名称排版/身份识别/别名过滤） |
| 413-20 | 413 | G-CAND-430 | G394仍禁止显示筛选后匹配画师总数，G387—G390已选来源数量状态保留； | in | src/web/dashboard/ResultsPage.vue:32-39（提示区位于搜索/来源筛选之后、成果分组之前）；tests/e2e/dashboard/results-toasts.spec.js:131（413/420 单行省略 + title 全名 + 无关闭按钮）、:48（点击定位移除） |  |
| 413-21 | 413 | G-CAND-430 | F17异常待办G196/G199/G201/G203和S04端口告警G241不继承该提示文本规则。 | 非义务 |  | 作用域排除（F17/端口告警不继承） |
| 413-22 | 413 | G-CAND-430 | 本轮只确定超长真实画师名【单行省略+鼠标悬停查看完整名称】。 | 非义务 |  | 本轮决定范围声明 |
| 413-23 | 413 | G-CAND-430 | 不擅自决定提示中姓名与“已加入”文字的优先保留比例、说明层具体位置、触屏键盘焦点补充方式、窄屏视觉验收或是否提供手动关闭… | 非义务 |  | 明确未决项（保留比例/说明层位置/触屏/窄屏/关闭按钮另议） |
| 413-24 | 413 | G-CAND-430 | 若未来对非鼠标设备作无障碍适配，须独立Grill。 | 非义务 |  | 后续 Grill 流程要求，非产品行为 |
| 413-25 | 413 | G-CAND-430 | 只有G-CAND-430为本轮新增； | 非义务 |  | 规则登记声明 |
| 413-26 | 413 | G-CAND-430 | 其他所有有效Locked/部分覆盖/历史撤销/原88禁重问保留。 | 非义务 |  | 历史 Locked/撤销/禁重问保留声明 |
| 413-27 | 413 | G-CAND-430 | 纯Grill，只修改交接文档数据，不制作HTML，不修改或运行任何947份源码。 | 非义务 |  | Grill 过程声明 |
| 414-01 | 414 | G-CAND-431 | S04-PG149=B/G431：仅适用于S04独立「抓取成果」页G413已经Locked的普通、真实新增画师逐人独立轻… | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-02 | 414 | G-CAND-431 | 用户在成果列表内向下滚动，G372（搜索栏）与G384（来源筛选）按既有规则同步隐藏时，该新增画师提示区域【不跟随搜索/… | in | src/web/dashboard/ResultsPage.vue:21（.rp__toolbar 绑定 v-scroll-visibility，仅搜索栏+来源筛选参与联动显隐）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-03 | 414 | G-CAND-431 | 搜索和来源筛选上滑再显示时，通知区亦不因此强制浮现、重播或跳转； | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-04 | 414 | G-CAND-431 | 选择B代表通知区与搜索/筛选的显隐机制分离。 | 非义务 |  | 选项 B 的决策记录，无独立行为 |
| 414-05 | 414 | G-CAND-431 | 具体空间关系仍为：批次可信总览 → 成果页画师搜索 → 来源筛选 → 新增画师提示区（仅存在有效提示才占位）→ 画师成果… | in | src/web/dashboard/ResultsPage.vue:18-56（顺序：总览卡 → toolbar(搜索+来源) → 提示区 → 成果分组）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-06 | 414 | G-CAND-431 | 提示区继续位于成果列表文档布局中，随成果列表页面的自然滚动进入或离开视野； | in | src/web/dashboard/NewArtistToasts.vue:203-206（.nat 普通文档流 margin，无 position:fixed/sticky）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-07 | 414 | G-CAND-431 | 【不新增sticky吸顶、浮窗、固定右上角或跨页面悬浮通知】，也不因为搜索/来源筛选隐藏就自动跳到画师分组或主动改变当前… | in | src/web/dashboard/NewArtistToasts.vue:203-206（.nat 普通文档流 margin，无 position:fixed/sticky）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-08 | 414 | G-CAND-431 | G400主成果阅读位置稳定继续生效。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（滚动只补偿容器内部锚点，不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-09 | 414 | G-CAND-431 | G372/G384原样有效：用户下滑时画师搜索和来源筛选按已确定的滚动方向规则同步隐藏，上滑即时一起重现，保留搜索词、来… | in | src/web/dashboard/ResultsPage.vue:21（.rp__toolbar 绑定 v-scroll-visibility，仅搜索栏+来源筛选参与联动显隐）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-10 | 414 | G-CAND-431 | G431不撤销、修改或联动这两个控件； | 非义务 |  | 不撤销/不联动的声明，行为已由 414-02/414-09 判定 |
| 414-11 | 414 | G-CAND-431 | 若原有区域发生布局变化，应按照G400的非抢占阅读原则避免不必要滚动跳跃，本题不单独锁定补偿算法。 | in | src/web/dashboard/NewArtistToasts.vue:92-146（滚动只补偿容器内部锚点，不滚主列表）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-12 | 414 | G-CAND-431 | 提示本身的状态和生命周期继续仅按原有效规则决定：G402/G404逐人独立轻提示，G403/G408主动点击且成功定位后… | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-13 | 414 | G-CAND-431 | 搜索栏的自动隐藏/重现不等于通知重新生成、倒计时重新获得5秒或补发旧通知。 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-14 | 414 | G-CAND-431 | G420/G421/G422仍限定已有通知区首次出现及归零隐藏的动画，G422未来新增过渡统一150ms Ease-ou… | in | src/web/dashboard/NewArtistToasts.vue:203-206（.nat 普通文档流 margin，无 position:fixed/sticky）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-15 | 414 | G-CAND-431 | 但【通知不参与筛选栏联动显隐】，因此不为其新增同步显隐动画。 | in | src/web/dashboard/ResultsPage.vue:32-39（NewArtistToasts 在 toolbar 之外，独立渲染）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-16 | 414 | G-CAND-431 | F17 G196/G199/G201/G203异常筛选提示、G241端口频率异常及其他S04内页通知不继承本规则。 | 非义务 |  | 作用域排除（F17/端口异常/其他内页不继承） |
| 414-17 | 414 | G-CAND-431 | G394禁止展示筛选后匹配画师总数继续有效。 | in | src/web/dashboard/ResultsPage.vue:18-56（顺序：总览卡 → toolbar(搜索+来源) → 提示区 → 成果分组）；tests/e2e/dashboard/results-toast-region.spec.js:137（414 提示区不随筛选联动显隐）；tests/e2e/dashboard/results-search.spec.js:30（348/349 搜索栏随滚动显隐） |  |
| 414-18 | 414 | G-CAND-431 | 本轮仅决定通知区域对搜索/来源筛选滚动显隐的独立性。 | 非义务 |  | 本轮决定范围声明 |
| 414-19 | 414 | G-CAND-431 | 无新覆盖或撤销； | 非义务 |  | 无新覆盖声明 |
| 414-20 | 414 | G-CAND-431 | 历史G-CAND-112、171、391—393仍为完全历史失效； | 非义务 |  | 历史失效清单声明 |
| 414-21 | 414 | G-CAND-431 | G115/G117/G415部分后发覆盖继续维持，G415→G426局部计时覆盖未撤销； | 非义务 |  | 历史部分覆盖状态声明 |
| 414-22 | 414 | G-CAND-431 | 原88条DO_NOT_REASK原字节保留。 | 非义务 |  | 禁重问台账声明 |
| 414-23 | 414 | G-CAND-431 | 通知区滚动到边界的滚动链传递依G432后发规则。 | 非义务 |  | 跨规则引用（边界滚动链依 G432 判定） |
| 414-24 | 414 | G-CAND-431 | 仅修改交接文档/清单，不制作HTML、不修改或运行947份源码。 | 非义务 |  | Grill 过程声明 |
| 415-01 | 415 | G-CAND-432 | S04-PG150=A/G432：仅针对独立「抓取成果」页G413—G416已Locked的真实新增画师逐人轻提示内嵌通… | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-02 | 415 | G-CAND-432 | 鼠标位于通知区域内、使用鼠标滚轮向下滚动时，若该容器自身已经触及底部、无法再消耗同向的有效滚动距离，则继续同向滚动【允许… | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-03 | 415 | G-CAND-432 | 而非必须把鼠标移出通知区后才能继续滚动主页面。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-04 | 415 | G-CAND-432 | 同理，通知区已经滚动到自身顶部，用户仍继续向上滚动时，也允许将无法在通知区内部消耗的向上滚动传递给主成果页面。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-05 | 415 | G-CAND-432 | 尚未抵达边界时，应优先正常滚动提示容器自身，不越级强迫主页面滚动； | in | src/web/dashboard/NewArtistToasts.vue:15,72-75（限高 + 内部滚动，未到边界先在容器内滚）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-06 | 415 | G-CAND-432 | 允许传递的是边界处同方向未能由通知区消费的滚动输入，不是主动瞬移、自动跳顶、自动跳底或滚动页面到指定画师。 | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-07 | 415 | G-CAND-432 | 不改变G415通知区域限高且内部滚动、G416空间允许时最多完整显示3条、G423仅溢出时常显滚动条、G414旧上新下、… | in | src/web/dashboard/NewArtistToasts.vue:15,72-75（限高 + 内部滚动，未到边界先在容器内滚）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-08 | 415 | G-CAND-432 | 传递给外层主页面后仍应尊重G400尽可能保持画师阅读位置； | in | src/web/dashboard/ResultsPage.vue:165-208（主列表阅读位置独立保存/恢复）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-09 | 415 | G-CAND-432 | 用户主动滚动主页面不构成软件自动跳转，也不重排分组、改变搜索和来源筛选。 | in | src/web/dashboard/NewArtistToasts.vue:166-170（onScroll 仅暂停计时，不写外层 scrollTop、不跳画师）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-10 | 415 | G-CAND-432 | G426/G427仍仅按其原本限定的实际主动滚动通知区域输入与停止滚动300毫秒判据，判定各有效提示是否暂时暂停倒计时； | in | src/web/dashboard/NewArtistToasts.vue:166-170（onScroll 仅暂停计时，不写外层 scrollTop、不跳画师）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-11 | 415 | G-CAND-432 | 边界滚动链传递不能被解释成重置5秒、延长原有通知生命周期、抢焦点、清空通知或禁止G407单条悬停暂停。 | in | src/web/dashboard/NewArtistToasts.vue:166-170（onScroll 仅暂停计时，不写外层 scrollTop、不跳画师）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-12 | 415 | G-CAND-432 | 只锁定滚动链允许传递，不新增滚动中的动画，也不据此决定触屏手势动量、浏览器边界事件分发、原生/定制滚动条的尺寸外观和计时… | in | src/web/dashboard/NewArtistToasts.vue:207-214（overflow-y:auto 且显式不设 overscroll-behavior:contain，边界剩余滚动交浏览器链给主页面）；tests/e2e/dashboard/results-toast-region.spec.js:149（415 边界滚动传给主页面，主页面 scrollTop 增加） |  |
| 415-13 | 415 | G-CAND-432 | 作用域严格限定于S04「抓取成果」内部新增画师提示的滚轮滚动链：不是对其他S04内页、F17异常筛选新待办提示G203、… | 非义务 |  | 作用域排除（不覆盖其他内页/F17/端口告警） |
| 415-14 | 415 | G-CAND-432 | G422全项目未来新增UI过渡统一150ms Ease-out仍有效，而滚轮链路传递本身不强制新增动画。 | 非义务 |  | 跨规则引用（G422 150ms 标准），滚动链本身无动画 |
| 415-15 | 415 | G-CAND-432 | 本轮仅正式登记G-CAND-432/PG150=A，原有后发覆盖、撤销历史及88条禁重问原字节保留； | 非义务 |  | 规则登记声明 |
| 415-16 | 415 | G-CAND-432 | 尤其G415受G426局部后发覆盖的旧计时表述继续维持，无新覆盖。 | 非义务 |  | 历史覆盖状态声明 |
| 415-17 | 415 | G-CAND-432 | 下一候选PG151：仅新画师提示区域的滚动条外观采用系统默认样式还是较窄定制样式，需先核对原锁定，G433尚未登记。 | 非义务 |  | 下一候选待办声明 |
| 415-18 | 415 | G-CAND-432 | 严格纯Grill：不制作HTML，不修改、导入、运行或测试947份源码。 | 非义务 |  | Grill 过程声明 |
| 416-01 | 416 | G-CAND-433 | S04-PG151=B/G433：针对S04独立「抓取成果」页G413的内嵌真实新增画师独立提示区域，用户明确选择【自定… | in | src/web/dashboard/NewArtistToasts.vue:213-218（scrollbar-width:none + ::-webkit-scrollbar 宽度 0，不用系统默认滚动条）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-02 | 416 | G-CAND-433 | 范围仅限该通知区G415限高内部滚动容器，滚动条显示条件继续严格按照G423：实际内容溢出时持续可见，不溢出时隐藏； | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 以 v-if="overflow" 渲染，不常驻空轨道）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-03 | 416 | G-CAND-433 | 不得将选择B解释为在任何时刻常驻显示空轨道。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 以 v-if="overflow" 渲染，不常驻空轨道）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-04 | 416 | G-CAND-433 | 同轮后续用户进一步明确要求复用此前【画师列表右边缘滑块】风格，并确认采纳建议。 | in | src/web/dashboard/NewArtistToasts.vue:237,240-243（配色取 --dash-border/--dash-primary，随主题令牌变化）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-05 | 416 | G-CAND-433 | 经检查G129画师列表滑块的历史规则，通知区仅【借用其柔和配色体系、精简细滑块视觉、悬停时视觉反馈】； | in | src/web/dashboard/NewArtistToasts.vue:237,240-243（配色取 --dash-border/--dash-primary，随主题令牌变化）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-06 | 416 | G-CAND-433 | 浅色/深色主题沿用已有风格方向，注意通知区背景对比度和可访问性。 | in | src/web/dashboard/NewArtistToasts.vue:237,240-243（配色取 --dash-border/--dash-primary，随主题令牌变化）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-07 | 416 | G-CAND-433 | 保留普通滚轮滚动、拖动滑块、操作滚动条的基本行为，不新增独立全屏快速定位器。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动滑块只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-08 | 416 | G-CAND-433 | 这里的“视觉风格复用”不是把画师列表G129的全部行为或原始完整组件移植到S04。 | in | src/web/dashboard/NewArtistToasts.vue:224-243（自定义 .nat__track 14px + .nat__thumb，悬停变色加宽）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-09 | 416 | G-CAND-433 | 明确不移植G129针对500px画师列表的专用【点击轨道按比例快速跳转】【按名称排序时鼠标右上方的首字母/数字浮窗】【画… | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动滑块只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-10 | 416 | G-CAND-433 | 通知区只有至多3条完整可见提示，保持普通短列表的滚动语义； | in | src/web/dashboard/NewArtistToasts.vue:72-75（最多 3 条完整高度，普通短列表语义）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-11 | 416 | G-CAND-433 | 用户拖动滑块仅滚动该通知区当前真实内容，不能滚主成果页至某画师、改变搜索筛选或强制触发G403的主动点击画师通知定位。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动滑块只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-12 | 416 | G-CAND-433 | 滚动条本身不显示按名称排序字母/数字浮窗。 | in | src/web/dashboard/NewArtistToasts.vue:224-243（自定义 .nat__track 14px + .nat__thumb，悬停变色加宽）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-13 | 416 | G-CAND-433 | 本轮不照搬G129的500px画师列表轨道长度、40px滑块最小长度、8px常态/12px悬停/14px命中宽度等专属几… | in | src/web/shell/tokens.json:67-71（toastTrackPx 14 / toastThumbPx 5 / toastThumbHoverPx 8 / toastThumbHitPx 14 / toastThumbMinPx 32）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-14 | 416 | G-CAND-433 | 通知区的具体像素宽度、命中区、最小滑块长度和实际绘制细节仍需依据通知区高度与设备适配另行Grill。 | 非义务 |  | 明确未决项（像素宽度/命中区/最短长度另议，后续由 417—419 锁定） |
| 416-15 | 416 | G-CAND-433 | 已有G129针对画师列表的字节及原有Locked不更改。 | 非义务 |  | G129 保持不变的声明，本批未改动 src/web/artist-panel（git status 该路径为空） |
| 416-16 | 416 | G-CAND-433 | 即使颜色风格复用，也不得盲目把旧V5侧栏背景颜色作为S04通知区的新背景。 | in | src/web/dashboard/NewArtistToasts.vue:237,240-243（配色取 --dash-border/--dash-primary，随主题令牌变化）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-17 | 416 | G-CAND-433 | 与G414提示旧上新下、G416最多完整3条、G417新增不自动滚动、G424/G425删除提示时保留或接替阅读锚点、G… | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动滑块只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-18 | 416 | G-CAND-433 | 拖动通知区滚动条时依G426/G427暂停/恢复计时，不因为定制样式而改变事件触发或给单条通知重新计5秒。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动滑块只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-19 | 416 | G-CAND-433 | F17画师列表G129原始快滑块继续原样有效，不受此条改变。 | 非义务 |  | 跨功能保持声明（F17 画师列表滑块） |
| 416-20 | 416 | G-CAND-433 | G422全项目未来真正新增的过渡动画统一150ms Ease-out，通知区滚动条如未来确实新增悬停视觉过渡应遵守此标准… | in | src/web/dashboard/NewArtistToasts.vue:224-243（自定义 .nat__track 14px + .nat__thumb，悬停变色加宽）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-21 | 416 | G-CAND-433 | 不强制给原本无动画的滚动行为添加动画。 | 非义务 |  | 不强制新增动画的声明 |
| 416-22 | 416 | G-CAND-433 | G394禁止显示筛选后匹配画师总数不变。 | in | src/web/dashboard/NewArtistToasts.vue:72-75（最多 3 条完整高度，普通短列表语义）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-23 | 416 | G-CAND-433 | G196/G199/G201/G203异常筛选与G241端口异常提示、S04其他内页不在本条范围内。 | 非义务 |  | 作用域排除说明 |
| 416-24 | 416 | G-CAND-433 | 本轮仅登记G-CAND-433（S04-PG151=B含本轮用户对滑块的明确补充），所有后发覆盖、撤销、原88条禁重问记… | 非义务 |  | 规则登记声明 |
| 416-25 | 416 | G-CAND-433 | 没有对G129或G415/G426等原规则做无声覆盖。 | 非义务 |  | 无静默覆盖声明 |
| 416-26 | 416 | G-CAND-433 | 滑块可视宽度依G434常态5px、悬停8px，命中宽度依G435为14px，最短长度依G436为32px。 | in | src/web/shell/tokens.json:67-71（toastTrackPx 14 / toastThumbPx 5 / toastThumbHoverPx 8 / toastThumbHitPx 14 / toastThumbMinPx 32）；tests/e2e/dashboard/results-toast-region.spec.js:36（416 轨道 14px、最多完整 3 条）、:80（无溢出不绘制） |  |
| 416-27 | 416 | G-CAND-433 | 。 | 非义务 |  | 标点残片，无命题内容 |
| 416-28 | 416 | G-CAND-433 | 纯Grill：不制作HTML、不修改、导入、运行或测试947份真实源码。 | 非义务 |  | Grill 过程声明 |
| 417-01 | 417 | G-CAND-434 | S04-PG152=B/G434：S04「抓取成果」页G413/G415的【新增画师通知区域】使用G433已Locked… | in | src/web/shell/tokens.json:68-69（toastThumbPx=5 / toastThumbHoverPx=8）＋ src/web/dashboard/NewArtistToasts.vue:80-81（下发 --toast-thumb/--toast-thumb-hover）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-02 | 417 | G-CAND-434 | 此处“5px / 8px”是【视觉滑块宽度】且只适用于S04通知区，不是轨道宽度、命中区域宽度或纵向滑块长度。 | in | src/web/dashboard/NewArtistToasts.vue:231-243（宽度只作用 .nat__thumb 视觉，轨道宽 14px 不变）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-03 | 417 | G-CAND-434 | 视觉继续按G433借鉴G129的柔和配色、亮暗主题适配及悬停反馈。 | in | src/web/dashboard/NewArtistToasts.vue:238-243（width/background 过渡 150ms ease-out；滚动本身无动画）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-04 | 417 | G-CAND-434 | 常态到悬停如新增宽度/颜色过渡动效，严格遵循G422全项目未来新增动画统一【150ms Ease-out】； | in | src/web/dashboard/NewArtistToasts.vue:238-243（width/background 过渡 150ms ease-out；滚动本身无动画）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-05 | 417 | G-CAND-434 | 但不得要求为原本无动画的普通滚动强加动画。 | in | src/web/dashboard/NewArtistToasts.vue:238-243（width/background 过渡 150ms ease-out；滚动本身无动画）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-06 | 417 | G-CAND-434 | 两种视觉宽度变换应不挤压或重排通知内容、不覆盖画师名称、不得造成列表/通知区滚动位置跳动。 | in | src/web/dashboard/NewArtistToasts.vue:225-236（thumb 绝对定位居中，宽度变化不挤压正文）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-07 | 417 | G-CAND-434 | 鼠标命中宽度依G435为14px，纵向最短滑块长度依G436为32px； | in | src/web/dashboard/NewArtistToasts.vue:244-252（命中区 14px 透明扩展）＋ tokens.json:71（toastThumbMinPx=32）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-08 | 417 | G-CAND-434 | 轨道与布局仍须保持可用、不可直接移植F17全部交互。 | in | src/web/dashboard/NewArtistToasts.vue:225-236（thumb 绝对定位居中，宽度变化不挤压正文）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-09 | 417 | G-CAND-434 | 严格保留G433禁止移植F17 G129的点击空白轨道按比例快跳、排序首字母/数字浮窗与画师选择联动等专属功能； | in | src/web/dashboard/NewArtistToasts.vue:174-197（仅普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-10 | 417 | G-CAND-434 | 仅保持普通滚动、拖动滑块。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（仅普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-11 | 417 | G-CAND-434 | G423内容实际溢出时滑块持续可见、不溢出隐藏； | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-12 | 417 | G-CAND-434 | G415/G416限高、最多完整显示3条； | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-13 | 417 | G-CAND-434 | G417通知新增不抢滚动； | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-14 | 417 | G-CAND-434 | G424/G425旧通知移除位置/目标接替； | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-15 | 417 | G-CAND-434 | G426/G427主动滚动时计时暂停及300ms结束判定； | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-16 | 417 | G-CAND-434 | G432通知区边界滚动自然传递主成果页，全部继续有效。 | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-17 | 417 | G-CAND-434 | G129原画师列表滑块8px常态/12px悬停/14px命中以及其专属快速定位逻辑全部保持不变。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（仅普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-18 | 417 | G-CAND-434 | G433仍完全有效，本条G434是其未决几何参数的独立补充，不构成对G433的后发覆盖。 | 非义务 |  | G433 与 G434 的补充关系声明，无独立行为 |
| 417-19 | 417 | G-CAND-434 | G394不显示筛选后的匹配画师总数等原有现行Locked不受影响。 | in | src/web/dashboard/NewArtistToasts.vue:28-40,148-165（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px）、:80（无溢出不显示）、:161（150ms Ease-out） |  |
| 417-20 | 417 | G-CAND-434 | 原88条禁重问原字节不改，历史撤销与G415→G426等局部覆盖保留。 | 非义务 |  | 禁重问/历史状态保留声明 |
| 417-21 | 417 | G-CAND-434 | 纯Grill：本轮只登记G-CAND-434（S04-PG152=B），不制作HTML，不修改或运行947份真实项目源码… | 非义务 |  | 规则登记声明 |
| 417-22 | 417 | G-CAND-434 | 下一候选S04-PG153：独立于5px/8px可视宽度的鼠标拖动命中区域多宽？ | 非义务 |  | 下一候选待办声明 |
| 417-23 | 417 | G-CAND-434 | 须以R164排重为前提； | 非义务 |  | Grill 排重流程要求 |
| 417-24 | 417 | G-CAND-434 | G435尚未Locked。 | 非义务 |  | G435 尚未 Locked 的状态说明 |
| 418-01 | 418 | G-CAND-435 | S04-PG153=B/G435：S04「抓取成果」页新增画师提示区域的G433/G434自定义细滚动条，确定独立的【鼠… | in | src/web/shell/tokens.json:70（toastThumbHitPx=14）＋ src/web/dashboard/NewArtistToasts.vue:82（--toast-thumb-hit）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-02 | 418 | G-CAND-435 | 14px仅指针对滑块本体的可交互命中区域横向宽度，不代表滑块视觉宽度、轨道绘制宽度或纵向最短长度； | in | src/web/dashboard/NewArtistToasts.vue:244-252（::before 透明 14px 命中区，居中于滑块）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-03 | 418 | G-CAND-435 | 不擅自扩大到画师行、通知文字或其他控制区域。 | in | src/web/dashboard/NewArtistToasts.vue:244-252（::before 透明 14px 命中区，居中于滑块）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-04 | 418 | G-CAND-435 | 严格保留G434锁定的【常态可视宽度5px、悬停可视宽度8px】。 | in | src/web/dashboard/NewArtistToasts.vue:235-236（可视宽仍取 --toast-thumb 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-05 | 418 | G-CAND-435 | 鼠标命中区应与视觉滑块对齐，允许透明/不可见扩展命中范围以便直接拖动滑块； | in | src/web/dashboard/NewArtistToasts.vue:244-252（::before 透明 14px 命中区，居中于滑块）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-06 | 418 | G-CAND-435 | 滑块悬停变化不得挤压文字或改变布局、来源筛选或通知区内部滚动位置。 | in | src/web/dashboard/NewArtistToasts.vue:235-236（可视宽仍取 --toast-thumb 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-07 | 418 | G-CAND-435 | G422规定全项目未来新增UI过渡动画统一150ms Ease-out； | in | src/web/dashboard/NewArtistToasts.vue:235-236（可视宽仍取 --toast-thumb 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-08 | 418 | G-CAND-435 | 若滑块悬停宽度变化采用过渡，使用此标准，不强加无必要的新动画。 | in | src/web/dashboard/NewArtistToasts.vue:235-236（可视宽仍取 --toast-thumb 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-09 | 418 | G-CAND-435 | G129的F17画师列表滑块恰也使用约14px鼠标命中，但其常态8px/悬停12px可视宽、至少40px纵向滑块长度及轨… | in | src/web/dashboard/toast/ToastItem.vue:12（只有提示本体 button 触发 locate）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-10 | 418 | G-CAND-435 | G435是S04通知区的独立命中宽决定，与G129仅数值相同，不构成组件完整移植或改变G129几何。 | 非义务 |  | G435 与 G129 数值相同但独立的关系声明，无独立行为 |
| 418-11 | 418 | G-CAND-435 | S04通知区G433只复用G129柔和配色、细滑块和悬停反馈； | in | src/web/dashboard/NewArtistToasts.vue:244-252（::before 透明 14px 命中区，居中于滑块）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-12 | 418 | G-CAND-435 | 保留普通滚轮及拖动滑块，禁止按空白轨道比例快速跳转、名称字母/数字提示浮窗、画师排序/选择联动。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（拖动只改 list.scrollTop）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-13 | 418 | G-CAND-435 | 用户点击的是实际画师新加入通知才可触发G403定位； | in | src/web/dashboard/toast/ToastItem.vue:12（只有提示本体 button 触发 locate）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-14 | 418 | G-CAND-435 | 拖动通知区滑块不能被误判为点击通知、不能触发G403或改变主页面画师选择。 | in | src/web/dashboard/NewArtistToasts.vue:38（@mousedown.stop.prevent 拖动滑块，不触发 button 点击）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-15 | 418 | G-CAND-435 | 继续保留G423有溢出时滚动条常显、无溢出隐藏； | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-16 | 418 | G-CAND-435 | G415/G416限高且最多完整显示3条； | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-17 | 418 | G-CAND-435 | G417通知加入时保持当前滚动位置； | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-18 | 418 | G-CAND-435 | G424/G425删除通知时保留或接替阅读锚点； | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-19 | 418 | G-CAND-435 | G426/G427主动滚动时全部提示暂停计时且滚轮/触控板300ms无输入判结束，滚动条拖动释放即结束； | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-20 | 418 | G-CAND-435 | G432在通知区滚动边界将同向滚动自然传递主成果页。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（G423 溢出才渲染）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道/命中几何）、:161（150ms Ease-out）；tests/e2e/dashboard/results-toasts.spec.js:48（点击定位） |  |
| 418-21 | 418 | G-CAND-435 | G415被G426局部后发覆盖与所有历史撤销/禁重问记录保留。 | 非义务 |  | 历史覆盖状态保留声明 |
| 418-22 | 418 | G-CAND-435 | 本轮不Lock鼠标命中区如何处理触控端、最小滑块纵向长度（F17 G129的40px下限不可直接照搬到S04）、轨道间距… | 非义务 |  | 明确未锁定项（触控/纵向最短长度/间距/绘制另议） |
| 418-23 | 418 | G-CAND-435 | 下一候选S04-PG154只Grill通知区滑块纵向最小长度，不重新问14px命中或5px/8px可视宽度。 | 非义务 |  | 下一候选待办声明 |
| 418-24 | 418 | G-CAND-435 | 纯Grill：本轮只登记G-CAND-435（S04-PG153=B）。 | 非义务 |  | 规则登记声明 |
| 418-25 | 418 | G-CAND-435 | 不制作HTML，不修改、导入、运行或测试任何947份项目源码。 | 非义务 |  | Grill 过程声明 |
| 419-01 | 419 | G-CAND-436 | S04-PG154=B / G436：S04「抓取成果」内页新增画师通知区域的G433—G435自定义细滚动滑块，锁定【… | in | src/web/dashboard/NewArtistToasts.vue:159-161（thumbHeight = min(clientHeight, max(32, ratio*clientHeight))）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-02 | 419 | G-CAND-436 | 滑块随内容长度与可视比例自然变化； | in | src/web/dashboard/NewArtistToasts.vue:159-161（thumbHeight = min(clientHeight, max(32, ratio*clientHeight))）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-03 | 419 | G-CAND-436 | 内容很多导致比例滑块较短时，至少保留32px以方便抓住和拖动。 | in | src/web/dashboard/NewArtistToasts.vue:159-161（thumbHeight = min(clientHeight, max(32, ratio*clientHeight))）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-04 | 419 | G-CAND-436 | 仅在通知区实际内容溢出、滚动条依G423显示时适用； | in | src/web/dashboard/NewArtistToasts.vue:154-158（无溢出 thumbHeight=0，不显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-05 | 419 | G-CAND-436 | 不是固定长度为32px。 | in | src/web/dashboard/NewArtistToasts.vue:159-161（thumbHeight = min(clientHeight, max(32, ratio*clientHeight))）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-06 | 419 | G-CAND-436 | 轨道有效纵向可用长度不足32px时，滑块长度必须受轨道边界约束，不得超过轨道或向外溢出； | in | src/web/dashboard/NewArtistToasts.vue:159-161（thumbHeight = min(clientHeight, max(32, ratio*clientHeight))）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-07 | 419 | G-CAND-436 | 在不溢出的情况下依G423隐藏滚动条，不为满足最短长度强行制造滚动/轨道。 | in | src/web/dashboard/NewArtistToasts.vue:154-158（无溢出 thumbHeight=0，不显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-08 | 419 | G-CAND-436 | 不得因为最短长度限制而改变通知独立5秒生命期、最多完整3条可见上限或滚动内容比例。 | in | src/web/dashboard/NewArtistToasts.vue:72-75（最多 3 条高度不变）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-09 | 419 | G-CAND-436 | 严格保持G434常态可视宽5px/悬停可视宽8px以及G435滑块本体鼠标命中宽14px。 | in | src/web/shell/tokens.json:71（toastThumbMinPx=32）＋ src/web/dashboard/NewArtistToasts.vue:83（--toast-thumb-min）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-10 | 419 | G-CAND-436 | G433仅复用G129的柔和视觉、悬停及普通滚动/拖动，不移植点击空白轨道快跳、字母数字浮窗或F17画师排序选择联动。 | in | src/web/dashboard/NewArtistToasts.vue:154-158（无溢出 thumbHeight=0，不显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-11 | 419 | G-CAND-436 | G129画师列表的纵向最短40px及8px/12px/14px几何保留，不受本轮32px影响。 | 非义务 |  | 跨功能保持声明（F17 画师列表 40px 下限），本批未改动 src/web/artist-panel |
| 419-12 | 419 | G-CAND-436 | 保留G415/G416提示区域限高、内部滚动及最多完整显示3条，G417新提示到来时保持通知区滚动位置，G424/G42… | in | src/web/dashboard/NewArtistToasts.vue:154-158（无溢出 thumbHeight=0，不显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-13 | 419 | G-CAND-436 | G415与G426的既有局部后发覆盖继续有效。 | 非义务 |  | 历史部分覆盖状态声明 |
| 419-14 | 419 | G-CAND-436 | G422全项目未来新增UI动画统一150ms Ease-out，已有Locked旧动画不擅自覆盖。 | 非义务 |  | 跨规则引用（G422 标准），无新增行为 |
| 419-15 | 419 | G-CAND-436 | 滑块若采用宽度过渡，须按此标准； | in | src/web/shell/tokens.json:71（toastThumbMinPx=32）＋ src/web/dashboard/NewArtistToasts.vue:83（--toast-thumb-min）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-16 | 419 | G-CAND-436 | 本轮不强加新动画，也不规定轨道与内容的横向间距、具体边框、触控命中区或CSS/绘制实现。 | 非义务 |  | 不新增动画/不规定间距边框的声明 |
| 419-17 | 419 | G-CAND-436 | 不提供单条手动关闭按钮，依G437； | in | src/web/dashboard/toast/ToastItem.vue:5-17（无关闭按钮，仅点击定位）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-18 | 419 | G-CAND-436 | 既有自动消失、成功定位后移除规则不变。 | in | src/web/dashboard/toast/ToastItem.vue:5-17（无关闭按钮，仅点击定位）；tests/e2e/dashboard/results-toast-region.spec.js:36（最短 32px/轨道 14px）、:80（无溢出不显示）、:161（宽度过渡 150ms） |  |
| 419-19 | 419 | G-CAND-436 | ； | 非义务 |  | 标点残片，无命题内容 |
| 419-20 | 419 | G-CAND-436 | 要排重并且仅决定这一功能，不改变点击正文成功定位后移除和五秒自动消失。 | 非义务 |  | Grill 排重流程要求 |
| 419-21 | 419 | G-CAND-436 | G437在用户选择前不得登记。 | 非义务 |  | 下一候选登记前提声明 |
| 419-22 | 419 | G-CAND-436 | 本轮仅锁定G-CAND-436（S04-PG154=B），纯Grill，不制作HTML，不修改、导入、运行或测试947份… | 非义务 |  | 规则登记声明 |
| 419-23 | 419 | G-CAND-436 | ZIP SHA256/CRC是静态交接检查，不代表软件已实现。 | 非义务 |  | 静态校验不代表功能实现的说明 |
| 420-01 | 420 | G-CAND-437 | S04-PG155=B / G437：仅针对S04独立「抓取成果」页G402—G404的“真实新增画师加入”逐人独立轻提… | in | src/web/dashboard/toast/ToastItem.vue:5-17（button 内只有名称 span，无 × 图标/关闭热区/菜单）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-02 | 420 | G-CAND-437 | 不出现每条通知右端关闭图标，也不设置独立关闭热区、关闭菜单或批量清除入口； | in | src/web/dashboard/toast/ToastItem.vue:5-17（button 内只有名称 span，无 × 图标/关闭热区/菜单）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-03 | 420 | G-CAND-437 | 不借用户本次选择将它变为必须手工处理的常驻提示。 | in | src/web/dashboard/ResultsPage.vue:256-262（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-04 | 420 | G-CAND-437 | 每条轻提示仍按G405/G406/G410的实际显示后5秒自动消失； | in | src/web/dashboard/ResultsPage.vue:256-262（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-05 | 420 | G-CAND-437 | 单条悬停依G407暂停，用户主动滚动整个通知区域依G426/G427暂停并在滚轮/触控板最后输入后300ms恢复。 | in | src/web/dashboard/ResultsPage.vue:269-272（悬停暂停单条）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-06 | 420 | G-CAND-437 | 点击提示正文并按G403成功定位该真实画师分组时，按G408立即移除仅该条通知； | in | src/web/dashboard/ResultsPage.vue:284-293（点击且命中真实分组才移除该条；未命中只置 failed）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-07 | 420 | G-CAND-437 | 此“定位成功后移除”不等于额外的关闭按钮。 | 非义务 |  | 概念区分说明（定位移除≠关闭按钮），无独立行为 |
| 420-08 | 420 | G-CAND-437 | 未成功定位不可伪装已定位并移除； | in | src/web/dashboard/ResultsPage.vue:284-293（点击且命中真实分组才移除该条；未命中只置 failed）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-09 | 420 | G-CAND-437 | 具体失败反馈另列未决。 | 非义务 |  | 失败反馈另案说明（由 421 判定） |
| 420-10 | 420 | G-CAND-437 | 保留G409仅当前筛选可见新画师触发通知、G411筛选变化不补发过去未发通知、G412筛选变更造成目标不可见立即移除、G… | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见即移除、不补发）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-11 | 420 | G-CAND-437 | 关闭按钮不提供不代表禁止既有自动移除、合法筛选移除或离页清除。 | in | src/web/dashboard/ResultsPage.vue:256-262（每条 5 秒后自动移除）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-12 | 420 | G-CAND-437 | 通知区域继续沿用G413列表内部来源筛选之后的位置、G414旧上新下、G415/G416限高内部滚动及最多完整3条、G4… | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条/内部滚动）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-13 | 420 | G-CAND-437 | G433—G436滑块常态5px/悬停8px、14px命中、纵向最短32px不变，不新增关闭按钮侵占名称或拖动区。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（溢出才显示滚动条）；tests/e2e/dashboard/results-toasts.spec.js:131（420 无关闭按钮）、:75（5 秒自动消失）、:48（点击定位只移除本人） |  |
| 420-14 | 420 | G-CAND-437 | 严格区分F17异常筛选人工待办提示（G196/G199/G201/G203）和S04端口频率异常标识（G241），本次不… | 非义务 |  | 作用域保持声明（F17 人工待办/端口异常的关闭动作不受影响） |
| 420-15 | 420 | G-CAND-437 | G422未来新增过渡动画统一150ms Ease-out继续有效； | 非义务 |  | 跨规则引用（G422） |
| 420-16 | 420 | G-CAND-437 | 不因为本轮取消手动关闭而添加其他动画。 | 非义务 |  | 不新增动画的声明 |
| 420-17 | 420 | G-CAND-437 | 下一候选S04-PG156：用户点击仍显示的新增画师提示时，若实时列表已变化、目标画师无法定位，是否提供短暂非阻断反馈？ | 非义务 |  | 下一候选待办声明 |
| 420-18 | 420 | G-CAND-437 | 这与G403可点击、G408仅成功定位后移除不重复； | 非义务 |  | 与 G403/G408 不重复的说明 |
| 420-19 | 420 | G-CAND-437 | 必须核对当前筛选/实时数据变更规则再提出，G438未登记。 | 非义务 |  | Grill 前提/排重要求 |
| 420-20 | 420 | G-CAND-437 | 仅登记G-CAND-437 / PG155=B，其他全部历史Locked、后发覆盖、撤销与88条禁重问原字节保留。 | 非义务 |  | 规则登记声明 |
| 420-21 | 420 | G-CAND-437 | 阶段GRILL_ONLY：不制作HTML，不修改、导入、执行、测试947份原始项目源码，静态ZIP校验不是功能实现验收。 | 非义务 |  | Grill 过程声明 |
| 421-01 | 421 | G-CAND-438 | S04-PG156=A / G438：只针对S04独立「抓取成果」页G402—G404已经合法显示、用户主动点击但因后台… | in | src/web/dashboard/ResultsPage.vue:284-293（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-02 | 421 | G-CAND-438 | 反馈不得阻断成果页正常操作、不得使用模态弹窗或强制切到其他内页，也不得以提示失败为由改动用户当前搜索词/来源筛选、排序、… | in | src/web/dashboard/ResultsPage.vue:284-293（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-03 | 421 | G-CAND-438 | 严格保留G403仅在用户主动点击后允许定位对应当前筛选可见真实画师的前提、G408【只有确实定位成功后才立即移除该条通知… | in | src/web/dashboard/labels.js:346（TOAST_LOCATE_FAILED 文案）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-04 | 421 | G-CAND-438 | 若点击后无法定位，不得伪造成功、滚到旧序号/错误画师或误删其他画师通知； | in | src/web/dashboard/ResultsPage.vue:284-293（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-05 | 421 | G-CAND-438 | 给出G438简短失败反馈，同时原条通知继续服从既有合法剩余生命周期，不重启5秒、不重复生成新加入事件。 | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-06 | 421 | G-CAND-438 | G405/G406/G410的每条实际显示后5秒独立生命期仍有效； | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-07 | 421 | G-CAND-438 | G407悬停该条暂停，G426/G427主动滚动提示区域暂停所有有效提示并遵守滚动停止300ms条件。 | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-08 | 421 | G-CAND-438 | 失败反馈只是一种当前通知内部的非阻断展示状态，不是第二条独立新增通知，不新建计时器，也不改变G414先旧后新顺序、G41… | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-09 | 421 | G-CAND-438 | 具体反馈在同条提示内是临时替换标题还是追加说明、提示视觉样式以及是否/何时恢复原文案可单独继续Grill； | 非义务 |  | 明确未决项（临时替换还是追加说明、样式、恢复时机另议） |
| 421-10 | 421 | G-CAND-438 | 本次不得自行Lock新时长、无限驻留或额外关闭按钮。 | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器、不改剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-11 | 421 | G-CAND-438 | G409只在新画师首次加入事件当时符合现行来源与搜索筛选可见条件才出现提示； | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-12 | 421 | G-CAND-438 | G411历史未显示事件不补发； | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-13 | 421 | G-CAND-438 | G412用户后来主动改变筛选、导致已显示通知的对应画师不再匹配时【立即移除该通知】，其优先级不因失败反馈而降低。 | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-14 | 421 | G-CAND-438 | G438仅处理未被G412等合法原因提前移除、且用户点击时因实时数据或定位证据失效导致定位失败的残余情形，不能借反馈恢复… | in | src/web/dashboard/ResultsPage.vue:284-293（未命中分组：原位置 failed=true 后 return，不弹窗、不滚页、不改筛选）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-15 | 421 | G-CAND-438 | G437已Locked不提供手动关闭×或其他额外热区； | in | src/web/dashboard/toast/ToastItem.vue:5-15（失败态仍是同一条 button，无关闭入口）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-16 | 421 | G-CAND-438 | 失败提示不新增关闭入口，也不允许点击原提示等同手动关闭。 | in | src/web/dashboard/toast/ToastItem.vue:5-15（失败态仍是同一条 button，无关闭入口）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-17 | 421 | G-CAND-438 | G428离开「抓取成果」内页即清除已有提示、G429离页期间新增事件返回不补发继续有效； | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-18 | 421 | G-CAND-438 | 因切页移除通知也不需跨页显示失败反馈。 | in | src/web/dashboard/ResultsPage.vue:240-255（筛选不可见仍按 G412 移除，优先级不受失败态影响）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-19 | 421 | G-CAND-438 | G422全项目未来新加UI过渡动画默认150ms Ease-out，但不擅自为失败反馈添加动画、不影响业务提示倒计时。 | in | src/web/dashboard/ResultsPage.vue:264-268（移除只按 artistId 删本条）；tests/e2e/dashboard/results-toasts.spec.js:155（421/422/423/424 失败原位反馈并可重试）、:196（423 失败不重置生命期） |  |
| 421-20 | 421 | G-CAND-438 | 本条只处理S04抓取成果的普通新参与画师轻提示，不能扩散到F17人工待确认的异常画师提示G196/G199/G201/G… | 非义务 |  | 作用域排除（不扩散到 F17/端口异常/其他消息） |
| 421-21 | 421 | G-CAND-438 | 全部现行Locked、后发覆盖、撤销和原88条DO_NOT_REASK原字节保留。 | 非义务 |  | 历史 Locked/覆盖/撤销保留声明 |
| 421-22 | 421 | G-CAND-438 | 下一候选S04-PG157：G438失败反馈原位置呈现，文案单行临时替换依G439后发裁决，不得改变G430画师名单行省… | 非义务 |  | 下一候选待办声明 |
| 421-23 | 421 | G-CAND-438 | G439仍未登记； | 非义务 |  | G439 尚未登记的状态说明 |
| 421-24 | 421 | G-CAND-438 | 必须继续检查全部规则及待Grill排重。 | 非义务 |  | Grill 排重要求 |
| 421-25 | 421 | G-CAND-438 | 只新增G-CAND-438 / PG156=A。 | 非义务 |  | 规则登记声明 |
| 421-26 | 421 | G-CAND-438 | 纯Grill：不制作HTML，不修改、导入、运行、测试任何947份真实原项目源码； | 非义务 |  | Grill 过程声明 |
| 421-27 | 421 | G-CAND-438 | ZIP成员哈希及CRC静态校验不能代表产品功能已经实现。 | 非义务 |  | 静态校验不代表功能实现的说明 |
| 422-01 | 422 | G-CAND-439 | S04-PG157=A / G439：仅适用于S04独立「抓取成果」页的G402—G404普通新参与画师独立通知，用户点… | in | src/web/dashboard/toast/ToastItem.vue:16,29-31（同一 span 内把正常文案换成 TOAST_LOCATE_FAILED，原位单行）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-02 | 422 | G-CAND-439 | 不在原文下新增次级说明行，不新建通知卡、第二条通知或模态对话框。 | in | src/web/dashboard/toast/ToastItem.vue:16,29-31（同一 span 内把正常文案换成 TOAST_LOCATE_FAILED，原位单行）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-03 | 422 | G-CAND-439 | 失败反馈保持单行轻提示高度及原通知容器布局，沿用G413—G416区域限高、旧先新后和同时最多完整3条可见的全部规则。 | in | src/web/dashboard/toast/ToastItem.vue:41（height 固定 var(--toast-h)，替换不增高）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-04 | 422 | G-CAND-439 | 不得因为失败替换增大通知条高度、推挤原来的主成果阅读锚点或引起无谓通知区跳动。 | in | src/web/dashboard/toast/ToastItem.vue:41（height 固定 var(--toast-h)，替换不增高）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-05 | 422 | G-CAND-439 | G430关于画师真实姓名过长时单行省略、悬停查看全名，仅适用于正常仍显示姓名的文案； | in | src/web/dashboard/toast/ToastItem.vue:16,29-31（同一 span 内把正常文案换成 TOAST_LOCATE_FAILED，原位单行）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-06 | 422 | G-CAND-439 | 失败状态不展示姓名不代表修改或删除画师真实身份，恢复正常文案后仍遵循G430。 | in | src/web/dashboard/toast/ToastItem.vue:16,29-31（同一 span 内把正常文案换成 TOAST_LOCATE_FAILED，原位单行）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-07 | 422 | G-CAND-439 | G438原位、简短、非阻断反馈继续成立：不弹窗、不跳错画师、不自动改变用户搜索词/来源筛选、不改变用户原浏览位置、不要将… | in | src/web/dashboard/ResultsPage.vue:284-293（失败只置 failed，不弹窗/不改筛选/不滚页）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-08 | 422 | G-CAND-439 | G408仍仅在确实定位成功后即时移除对应条； | in | src/web/dashboard/ResultsPage.vue:264-268（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-09 | 422 | G-CAND-439 | 失败替换不作为独立关闭行为，也不带回已被G412因用户筛选失配而移除的通知。 | in | src/web/dashboard/ResultsPage.vue:264-268（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-10 | 422 | G-CAND-439 | G437无「×」或额外手动关闭入口不变。 | in | src/web/dashboard/toast/ToastItem.vue:5-17（无 × / 无关闭热区）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-11 | 422 | G-CAND-439 | 正常通知按G405/G406/G410的【原始实际显示后5秒剩余有效生命周期】继续，不因失败提示开始新5秒、延长、缩短或… | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器，沿用剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-12 | 422 | G-CAND-439 | G407悬停单条暂停及G426/G427主动滚动期间全体暂停、滚轮/触控板停止输入后300ms恢复等规则同样作用在失败状… | in | src/web/dashboard/ResultsPage.vue:256-262（失败不新建计时器，沿用剩余生命期）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-13 | 422 | G-CAND-439 | 若通知依G412/G419/G428等合法原因移除，失败文字随同移除。 | in | src/web/dashboard/ResultsPage.vue:264-268（成功才移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-14 | 422 | G-CAND-439 | PG157仅锁定【原位单行临时替换】这一排版机制； | 非义务 |  | 本轮锁定范围声明（仅原位单行替换） |
| 422-15 | 422 | G-CAND-439 | 失败提示究竟维持到原通知的既定到期时刻，还是显示短暂时长后恢复原标题，是另一个尚未Locked的时间维度，不得在G439… | 非义务 |  | 明确未锁定项（保持到到期还是短时恢复另议，后续由 423 锁定） |
| 422-16 | 422 | G-CAND-439 | 下一候选S04-PG158/G440分别比较「维持失败状态至原通知按既定生命周期消失」和「反馈显示约1秒后恢复原文，原有… | 非义务 |  | 下一候选待办声明 |
| 422-17 | 422 | G-CAND-439 | 禁止将G422全项目未来新UI动画150ms Ease-out误当作业务提示显示时长。 | 非义务 |  | 概念澄清（150ms 不是业务提示时长） |
| 422-18 | 422 | G-CAND-439 | G422未来新增UI过渡动画统一150ms Ease-out，若确需文案状态切换过渡应尊重其标准，但不强制额外动画。 | in | src/web/dashboard/toast/ToastItem.vue:16,29-31（同一 span 内把正常文案换成 TOAST_LOCATE_FAILED，原位单行）；tests/e2e/dashboard/results-toasts.spec.js:155（422 原位单行失败文案）、:196（不重置生命期） |  |
| 422-19 | 422 | G-CAND-439 | G395—G400的内页来源筛选和成果阅读位置、G428离开成果内页即清除旧通知、G429离页期间新加入画师不回放等均不… | 非义务 |  | 作用域保持声明（G395—400/G428/G429 不受影响） |
| 422-20 | 422 | G-CAND-439 | 本轮只新增G-CAND-439 / S04-PG157=A，不改历史G-CAND、撤销和后发覆盖边界（尤其G415受G4… | 非义务 |  | 规则登记声明 |
| 422-21 | 422 | G-CAND-439 | 原88项DO_NOT_REASK.json原字节保留。 | 非义务 |  | 禁重问台账声明 |
| 422-22 | 422 | G-CAND-439 | 纯Grill：不创建HTML、不修改/导入/运行/测试947份项目真实源码； | 非义务 |  | Grill 过程声明 |
| 422-23 | 422 | G-CAND-439 | 静态ZIP/哈希校验不是功能实现验收。 | 非义务 |  | 静态校验不代表功能实现的说明 |
| 423-01 | 423 | G-CAND-440 | S04-PG158=A / G440：仅适用于S04独立「抓取成果」页、G402—G404已合法生成且实际显示的真实新增… | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-02 | 423 | G-CAND-440 | 用户主动点击提示后，若由于实时成果列表变化等原因无法按G403定位当前确实可见的对应画师，依G438提供原位非阻断反馈、… | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-03 | 423 | G-CAND-440 | 本轮进一步Locked【失败文案一直保持到该条原通知按既有合法剩余生命周期到期而自然消失】，不再在其存续期间自动恢复「画… | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-04 | 423 | G-CAND-440 | 例如画师D原本的独立提示还剩3秒，用户点击但定位失败，同一条通知立即把文案改为「该画师暂不可定位」并继续使用原剩余3秒； | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-05 | 423 | G-CAND-440 | 在没有合法暂停和提前移除时，该失败文案显示至这3秒计完后整条提示自然消失。 | in | src/web/dashboard/ResultsPage.vue:264-268（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-06 | 423 | G-CAND-440 | 通知不得因变为失败文案获得新的5秒、重新计时、延长、缩短生命期、回补旧加入事件或新增另一条消息； | in | src/web/dashboard/ResultsPage.vue:284-293（失败只置 failed，不重启计时、不新增消息）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-07 | 423 | G-CAND-440 | 提示到期自然消失不删减真实参与画师成果。 | in | src/web/dashboard/ResultsPage.vue:264-268（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-08 | 423 | G-CAND-440 | 所谓「保持到原通知消失」指在原通知仍有效的条件下保持失败文案，并【不强制失败文案连续经过真实墙钟时间3秒才消失】。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停/恢复沿用原剩余时长）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-09 | 423 | G-CAND-440 | G407指针悬停在对应提示时暂停该条剩余倒计时； | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停/恢复沿用原剩余时长）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-10 | 423 | G-CAND-440 | G426/G427在用户主动滚动通知容器时暂停全体仍有效提示，停止滚轮/触控板输入300毫秒后按各自剩余时长恢复。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停/恢复沿用原剩余时长）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-11 | 423 | G-CAND-440 | 上述既有暂停及叠加语义对失败文案同样有效，不因定位失败事件清空暂停状态或重置计时。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（暂停/恢复沿用原剩余时长）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-12 | 423 | G-CAND-440 | G408只有实际成功定位当前可见真实目标才立即移除对应提示。 | in | src/web/dashboard/ResultsPage.vue:284-293（失败只置 failed，不重启计时、不新增消息）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-13 | 423 | G-CAND-440 | G412用户修改来源或搜索条件导致目标失配时立即移除该条（即使此时正展示失败文案）； | in | src/web/dashboard/ResultsPage.vue:240-255（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-14 | 423 | G-CAND-440 | G428离开成果内页即清除全部已有旧提示； | in | src/web/dashboard/ResultsPage.vue:264-268（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-15 | 423 | G-CAND-440 | G419有效通知数量归零时隐藏整个通知区域并回收占位。 | in | src/web/dashboard/ResultsPage.vue:264-268（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-16 | 423 | G-CAND-440 | 上述合法提前移除的触发条件继续高于「失败文案保持到原通知自然到期」这一常态显示规则； | in | src/web/dashboard/ResultsPage.vue:240-255（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-17 | 423 | G-CAND-440 | 不得因锁定本G440阻止即时合法移除或在返回成果页重放旧提示（G429）。 | in | src/web/dashboard/ResultsPage.vue:240-255（G412 失配即移除，失败态不豁免）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-18 | 423 | G-CAND-440 | G439单行原位文字替换、G430正常状态超长真实画师名单行省略悬停全名、G413—G416原位置及最多完整3条/内部滚… | in | src/web/dashboard/ResultsPage.vue:264-268（到期/合法移除统一走 removeToast）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-19 | 423 | G-CAND-440 | G438失败提示不得弹窗、重设筛选或滚至错误画师，也不能将失败当作成功。 | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-20 | 423 | G-CAND-440 | 原通知存续期间显示失败文案不修改画师真实姓名或当前批次真实成果。 | in | src/web/dashboard/toast/ToastItem.vue:29-31（failed 时持续显示失败文案，无 1 秒回退计时/无恢复逻辑）；tests/e2e/dashboard/results-toasts.spec.js:155/196（失败文案原位、生命期不变） |  |
| 423-21 | 423 | G-CAND-440 | 本轮只独立锁定【定位失败后，失败文案不自动恢复原文、持续到原通知按既有合法条件移除】这一时长/恢复策略； | 非义务 |  | 本轮锁定范围声明 |
| 423-22 | 423 | G-CAND-440 | 若失败状态仍有效，用户再次点击原通知时是否允许重试定位，尚无此前Locked明确规定，留作下一真正独立待核候选PG159… | 非义务 |  | 明确未决项（重试另案，由 424 锁定） |
| 423-23 | 423 | G-CAND-440 | 此时业务倒计时仍是原G406/G410的5秒上限及暂停语义，G422全项目未来新增UI过渡动画150ms Ease-ou… | 非义务 |  | 概念澄清（150ms 不得用作失败文案计时） |
| 423-24 | 423 | G-CAND-440 | 作用域仅为S04抓取成果普通真实新增画师通知，不外扩F17异常筛选人工待确认画师提醒、其他S04页面状态、G241端口异… | 非义务 |  | 作用域排除声明 |
| 423-25 | 423 | G-CAND-440 | 不改历史G-CAND、撤销记录及任何原有后发覆盖边界（尤其G415被G426局部后发覆盖）； | 非义务 |  | 历史状态保留声明 |
| 423-26 | 423 | G-CAND-440 | 原88条DO_NOT_REASK.json原字节保留。 | 非义务 |  | 禁重问台账声明 |
| 423-27 | 423 | G-CAND-440 | 阶段GRILL_ONLY，不生成HTML，不编辑/导入/运行/测试947份项目真实源码，SHA256/CRC静态校验不等… | 非义务 |  | Grill 过程声明 |
| 424-01 | 424 | G-CAND-441 | S04-PG159=A / G441：仅适用于S04独立「抓取成果」内页G402—G404已合法显示的真实新增画师逐人独… | in | src/web/dashboard/toast/ToastItem.vue:5-15（失败态仍是可点击 button，未禁用定位交互）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-02 | 424 | G-CAND-441 | 用户首次点击某条提示并按G403尝试定位对应画师失败后，按G438原位显示简短非阻断反馈、G439同条单行文案替换为「该… | in | src/web/dashboard/toast/ToastItem.vue:5-15（失败态仍是可点击 button，未禁用定位交互）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-03 | 424 | G-CAND-441 | 本轮进一步Locked：只要该【原通知仍真实有效、尚未依法到期或清除】，用户再次点击这条显示失败文字的通知时，【允许重新… | in | src/web/dashboard/toast/ToastItem.vue:5-15（失败态仍是可点击 button，未禁用定位交互）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-04 | 424 | G-CAND-441 | 每次再次点击都需要根据点击时的真实数据，重新确认该条通知原本对应的【同一真实画师身份】，及该画师在当前文本搜索+抓取来源… | in | src/web/dashboard/ResultsPage.vue:284-293（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-05 | 424 | G-CAND-441 | 不得复用之前失败时的过期列表索引或阅读锚点，更不能通过变更搜索、来源筛选、排序、分组或自动切页绕开G403可见性约束； | in | src/web/dashboard/ResultsPage.vue:284-293（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-06 | 424 | G-CAND-441 | 不得误跳到其他画师或仅提交滚动动作就伪称成功。 | in | src/web/dashboard/ResultsPage.vue:284-293（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-07 | 424 | G-CAND-441 | 如果重试【确实成功定位】到原对应、当前真实可见的画师分组，立即依G408移除【仅此一条】新增画师提示，同时按已有规则结束… | in | src/web/dashboard/ResultsPage.vue:264-268（重试成功只移除该条）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-08 | 424 | G-CAND-441 | 如果重试【仍失败】，保留该条原位置、G439/G440已经显示的「该画师暂不可定位」单行文字，不创建重复失败消息、不弹模… | in | src/web/dashboard/ResultsPage.vue:284-293（每次点击都重新查询当前 DOM 分组，不复用旧索引/锚点）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-09 | 424 | G-CAND-441 | 再次点击/反复失败都【不得重新启动5秒、补足耗费时间、延长或缩短原通知合法剩余寿命】。 | in | src/web/dashboard/ResultsPage.vue:256-262（重试不重启 5 秒、不新增条目）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-10 | 424 | G-CAND-441 | G405/G406/G410原首次实际展示后的5秒计时，G407当前单条悬停暂停，G426全体滚动暂停以及G427连续3… | in | src/web/dashboard/toast/useToastTimers.js:48-63（失败重试不清除已有暂停标记）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-11 | 424 | G-CAND-441 | 在合法暂停中再次点击失败也不得清除已有暂停标记。 | in | src/web/dashboard/toast/useToastTimers.js:48-63（失败重试不清除已有暂停标记）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-12 | 424 | G-CAND-441 | G422今后新UI动画150ms Ease-out不得当成重试节流或业务倒计时。 | 非义务 |  | 概念澄清（150ms 不作重试节流/倒计时） |
| 424-13 | 424 | G-CAND-441 | 若原通知已经到期、G412因用户修改筛选条件导致目标失配而即时清除、G428因离开成果内页而清除、G419归零收起或其他… | in | src/web/dashboard/ResultsPage.vue:240-255（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-14 | 424 | G-CAND-441 | G429离页期间加入的新画师返回后不补发也不受本轮重试规则影响。 | in | src/web/dashboard/ResultsPage.vue:240-255（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-15 | 424 | G-CAND-441 | 若同一画师短时间后重新因新的真实加入事件出现，也必须走新的G402—G410合法通知条件，不能借旧失败态重播。 | in | src/web/dashboard/ResultsPage.vue:240-255（已按 G412 移除的条目不因旧点击复活）；tests/e2e/dashboard/results-toasts.spec.js:155（421/424 失败后可再次点击重试） |  |
| 424-16 | 424 | G-CAND-441 | 本轮仅解决【失败态仍有效通知是否允许再次点击发起真实定位】这一独立决策，不再重问G438有无失败反馈、G439单行原位排… | 非义务 |  | 本轮决策范围声明 |
| 424-17 | 424 | G-CAND-441 | 用户使用Tab键聚焦通知、Enter/Space激活是否享有与鼠标点击同等定位权限，则在已有S04普通通知Locked中… | 非义务 |  | 明确未决项（键盘激活另案，后续 R176 撤销） |
| 424-18 | 424 | G-CAND-441 | 本轮不能代替用户授权键盘行为或键盘专用快捷键。 | 非义务 |  | 不代替用户授权键盘行为的声明 |
| 424-19 | 424 | G-CAND-441 | 历史后发覆盖、撤销与禁重问保持原样（特别是G415被G426局部覆盖，G112/G171/G391—G393已历史失效而… | 非义务 |  | 历史状态保留声明 |
| 424-20 | 424 | G-CAND-441 | 本轮只补充G403/G408/G438/G439/G440的失败后重试边界，不修改F17画师列表操作、其他S04内页、其… | 非义务 |  | 规则登记范围声明 |
| 425-01 | 425 | G-CAND-446 | S04-PG165=A / G446：仅针对独立S04「抓取成果」页G402—G404/G413合法显示、仍有效的【逐个… | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-02 | 425 | G-CAND-446 | 当用户鼠标指针进入某一条通知本体的合法交互区域时，为【该条】施加轻微、克制、与当前明暗主题协调的背景高亮； | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-03 | 425 | G-CAND-446 | 鼠标离开该条通知范围后恢复该条原背景。 | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-04 | 425 | G-CAND-446 | 其他未被悬停的有效通知不应跟随一起高亮； | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-05 | 425 | G-CAND-446 | 不选PG165-B的无新增悬停背景反馈。 | 非义务 |  | 选项 B 的决策记录 |
| 425-06 | 425 | G-CAND-446 | 此条针对通知卡/正文而非滚动滑块。 | in | src/web/dashboard/NewArtistToasts.vue:240-243（滑块 hover 独立，不触发整条背景高亮）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-07 | 425 | G-CAND-446 | 【可读性与配色边界】：高亮应属于轻量交互反馈，与原有普通提示背景有温和但可辨的差异，明暗模式都保证通知文本/图标可读，不… | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-08 | 425 | G-CAND-446 | 具体色值可沿用合法主题设计令牌或后续整体视觉验收； | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-09 | 425 | G-CAND-446 | 本轮不锁定精确RGBA或新增独立色值题。 | 非义务 |  | 明确不锁精确 RGBA 的声明 |
| 425-10 | 425 | G-CAND-446 | 【无布局跳动/无新功能】：仅改变实际悬停的原通知卡片背景视觉，不扩大通知卡片实际外框、行高或容器最大高度，不增添边框宽度… | in | src/web/dashboard/toast/ToastItem.vue:41（固定行高，悬停不撑高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-11 | 425 | G-CAND-446 | 通知被合法移除、区域归零或离页清除时，悬停背景状态自然终止，不残留空占位或幽灵高亮。 | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-12 | 425 | G-CAND-446 | 【保留原有交互】：G407已Locked悬停单条通知暂停剩余5秒倒计时、离开后从原剩余时长续计； | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-13 | 425 | G-CAND-446 | G430仅在画师名实际超长且被单行省略时允许鼠标悬停读取真实全名； | in | src/web/dashboard/toast/ToastItem.vue:16（title 全名，悬停可读）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-14 | 425 | G-CAND-446 | G403/G408点击并真正成功定位后移除原通知、G438—G441失败原位文案及仍有效通知鼠标再次点击重试均保留。 | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-15 | 425 | G-CAND-446 | PG165的高亮不主动触发点击、定位、滚动、展开或补发提示，不能修改搜索/来源筛选、真实画师身份、计时长度和各暂停条件。 | in | src/web/dashboard/toast/ToastItem.vue:55-57（.ti:hover 仅换背景 var(--dash-surface)，不改外框/行高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-16 | 425 | G-CAND-446 | 【独立于滑块和键盘撤销】：G433/G434自定义通知区滚动滑块专属悬停反馈、可视宽5/8px及G435/G436的命中… | in | src/web/dashboard/NewArtistToasts.vue:240-243（滑块 hover 独立，不触发整条背景高亮）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-17 | 425 | G-CAND-446 | R176明确撤销的G442—G445全部额外键盘适配维持REVOKED_BY_USER_R176且禁止实施、禁止复问； | in | src/web/dashboard/toast/ToastItem.vue:5-15（无 tabindex/keydown，键盘适配未实施）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-18 | 425 | G-CAND-446 | PG164键盘全名候选仍CANCELLED_NEVER_LOCKED。 | 非义务 |  | PG164 状态说明 |
| 425-19 | 425 | G-CAND-446 | 本轮虽使用顺延G446编号，但G446表示新选择PG165=A，与撤销的未锁PG164完全不同，绝不恢复Tab/Ente… | 非义务 |  | 编号顺延的说明 |
| 425-20 | 425 | G-CAND-446 | F17既有键盘功能不变。 | 非义务 |  | F17 键盘保持声明 |
| 425-21 | 425 | G-CAND-446 | 【动效边界】：G422面向此后全项目真正新增的UI过渡动画统一150ms Ease-out； | 非义务 |  | 跨规则引用（G422） |
| 425-22 | 425 | G-CAND-446 | 本轮只Locked悬停背景高亮的存在及触发/恢复，不要求为了高亮额外制造不必要的动画。 | in | src/web/dashboard/toast/ToastItem.vue:53（background-color 过渡 150ms ease-out）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-23 | 425 | G-CAND-446 | 如果实现引入悬停渐变过渡，则该新增过渡必须按G422采用150ms Ease-out； | in | src/web/dashboard/toast/ToastItem.vue:53（background-color 过渡 150ms ease-out）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-24 | 425 | G-CAND-446 | 不影响G406/G410五秒业务生命周期、G427滚动300ms输入停止阈值或G420/G421已有整个通知容器显隐动画… | in | src/web/dashboard/toast/ToastItem.vue:53（background-color 过渡 150ms ease-out）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-25 | 425 | G-CAND-446 | 【审计与后续待核】：本轮仅登记S04-PG165=A / G-CAND-446，不撤销、更改或重新启用任何其他现行规则。 | 非义务 |  | 规则登记声明 |
| 425-26 | 425 | G-CAND-446 | G407只涉及悬停暂停计时，G430只涉及超长名称全名，G433只涉及滚动滑块悬停外观，故本轮只补充通知卡正文背景视觉，… | 非义务 |  | 无新冲突的审计声明 |
| 425-27 | 425 | G-CAND-446 | 单条通知合法消失（同一区域仍保留其它提示）时，相邻通知如何视觉填补空位尚未独立Locked； | 非义务 |  | 明确未锁定项（相邻通知补位另议，由 426 锁定） |
| 425-28 | 425 | G-CAND-446 | 单条新增淡入及移除补位依G447/G448为150ms Ease-out； | 非义务 |  | 跨规则引用（G447/G448） |
| 425-29 | 425 | G-CAND-446 | 既有容器级显隐动效保持。 | in | src/web/dashboard/toast/ToastItem.vue:41（固定行高，悬停不撑高）；tests/e2e/dashboard/results-toasts.spec.js:183（425 悬停高亮，离开恢复） |  |
| 425-30 | 425 | G-CAND-446 | 。 | 非义务 |  | 标点残片，无命题内容 |
| 425-31 | 425 | G-CAND-446 | 纯Grill：不制作HTML，不修改、导入、运行、测试947份真实项目源码。 | 非义务 |  | Grill 过程声明 |
| 425-32 | 425 | G-CAND-446 | 原88条DO_NOT_REASK.json字节保留； | 非义务 |  | 禁重问台账声明 |
| 425-33 | 425 | G-CAND-446 | 所有撤销及覆盖记录原字节保留。 | 非义务 |  | 撤销/覆盖记录保留声明 |
| 425-34 | 425 | G-CAND-446 | ZIP静态SHA256及CRC只验证交接文件完整性，不代表新功能已经实现。 | 非义务 |  | 静态校验说明 |
| 426-01 | 426 | G-CAND-447 | S04-PG166=A / G447：仅针对独立S04「抓取成果」页G413定位的内嵌普通逐画师新增通知区。 | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-02 | 426 | G-CAND-447 | 【通知区尚有至少1条其他仍有效通知】时，一条通知因原5秒有效期结束、主动点击真实成功定位、筛选改变造成失配或其他已Loc… | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-03 | 426 | G-CAND-447 | 用户选A，不采用PG166-B完全无动效瞬间挪位。 | 非义务 |  | 选项 A 的决策记录 |
| 426-04 | 426 | G-CAND-447 | 比如D、E、F有效，E超时立即失效后F可以用150ms Ease-out平滑上移到D下方。 | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-05 | 426 | G-CAND-447 | 【法律效力/时钟先行，动效不拖延】：E等原通知按G405/G406/G408/G412及其他现行合法条件即时从有效集合移… | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 以 artistId 为 key，移除条目立即出数据）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-06 | 426 | G-CAND-447 | 不得让E为完成动效额外存活150ms、不得以占位/幻影遮挡区域阻止后续点击； | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 以 artistId 为 key，移除条目立即出数据）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-07 | 426 | G-CAND-447 | 也不得延长或重置任何其他通知的原始剩余5秒，保持G407/G426/G427暂停叠加、G410实际显示起算。 | in | src/web/dashboard/toast/useToastTimers.js:75-80（移除即 stop+delete，不延长他条）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-08 | 426 | G-CAND-447 | 合法移除后的原通知不可被动画重新激活或补发。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 以 artistId 为 key，移除条目立即出数据）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-09 | 426 | G-CAND-447 | 【锚点和滚动严格优先】：继续遵守G414旧通知在上新通知在下、不重新排序； | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-10 | 426 | G-CAND-447 | G417新增时内部滚动位置稳定； | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-11 | 426 | G-CAND-447 | G424浏览目标上方通知被移除时保持原可见且仍有效通知的阅读锚点，G425当前阅读通知失效则优先下一条、否则上一条最近有… | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-12 | 426 | G-CAND-447 | G400主成果阅读位置不受影响。 | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-13 | 426 | G-CAND-447 | 若平滑位移与维持滚动锚点/当前阅读位置冲突，必须【以锚点和位置稳定优先】，可针对相关移动禁用、压缩或消除可见位移，不得用… | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-14 | 426 | G-CAND-447 | 【容器生命周期区别】：G415/G416最多完整显示3条、限高并内部滚动继续； | in | src/web/dashboard/NewArtistToasts.vue:72-75（收缩到 1—2 条高度贴合内容）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-15 | 426 | G-CAND-447 | 当非零数量减少到1或2时，仍按G418实际内容高度收缩，非零剩余条目平滑补位配合合法高度收缩。 | in | src/web/dashboard/NewArtistToasts.vue:72-75（收缩到 1—2 条高度贴合内容）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-16 | 426 | G-CAND-447 | 最后一条失效后整个区域进入0条，优先按G419零条完全隐藏及G420/G421/G422已Locked整个容器150ms… | in | src/web/dashboard/NewArtistToasts.vue:9-42（0 条整区 v-if 退出 + .nat 150ms 过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-17 | 426 | G-CAND-447 | G447不重复向最后一条通知施加“其他有效通知补位”，也不叠加第二套容器显隐计时。 | in | src/web/dashboard/NewArtistToasts.vue:9-42（0 条整区 v-if 退出 + .nat 150ms 过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-18 | 426 | G-CAND-447 | 首次从0到非0显示仍按原G420/G421/G422。 | in | src/web/dashboard/NewArtistToasts.vue:9-42（0 条整区 v-if 退出 + .nat 150ms 过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-19 | 426 | G-CAND-447 | 【作用域隔离】：仅适用于S04抓取成果普通新加入画师的逐条可点击轻提示，不能传播到F17异常待办通知、端口异常、下载进度… | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-20 | 426 | G-CAND-447 | G446悬停轻微背景高亮与G430长名称悬停读取全名保持。 | in | src/web/dashboard/NewArtistToasts.vue:114-146（补位同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-21 | 426 | G-CAND-447 | 【R176撤销永久保持】：R176正式撤销的G442—G445仍为REVOKED_BY_USER_R176，PG164键… | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-22 | 426 | G-CAND-447 | 本轮不得附加键盘聚焦、键盘激活、暂停、焦点描边、快捷键、焦点交接或恢复任何键盘专项适配。 | in | src/web/dashboard/NewArtistToasts.vue:270-278（.toast-move 150ms ease-out transform 补位）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427 150ms Ease-out）、:122（408 补位）、:106（407 锚点保持） |  |
| 426-23 | 426 | G-CAND-447 | F17等其他模块原有合法键盘功能仍保留。 | 非义务 |  | F17 键盘保持声明 |
| 426-24 | 426 | G-CAND-447 | 【冲突核对及未来待决】：G420/G421仅规定整个通知区0↔非0的平滑显隐，G422对未来新增动画统一150ms Ea… | 非义务 |  | 冲突核对声明 |
| 426-25 | 426 | G-CAND-447 | 本轮独立补充有其他通知仍有效时的视觉补位时间，不覆盖原规则。 | 非义务 |  | 本轮补充范围声明 |
| 426-26 | 426 | G-CAND-447 | 审计无新增冲突/后发覆盖。 | 非义务 |  | 无新冲突审计声明 |
| 426-27 | 426 | G-CAND-447 | 下一可去重候选S04-PG167/G448：已存在其他通知时后台追加的【单条新通知】是否采用轻微150ms Ease-o… | 非义务 |  | 下一候选待办声明 |
| 426-28 | 426 | G-CAND-447 | 不同于G420/G421整个空容器首次出现，也不同于G447单条合法消失后的补位。 | 非义务 |  | 规则区分说明 |
| 426-29 | 426 | G-CAND-447 | 尚未Locked。 | 非义务 |  | 未 Locked 状态说明 |
| 426-30 | 426 | G-CAND-447 | 纯Grill：不制作HTML，不修改、导入、运行或测试947份真实项目源码。 | 非义务 |  | Grill 过程声明 |
| 426-31 | 426 | G-CAND-447 | 原DO_NOT_REASK.json 88条逐字节保留； | 非义务 |  | 禁重问台账声明 |
| 426-32 | 426 | G-CAND-447 | R176撤销台账及历史后发覆盖记录原字节保留； | 非义务 |  | 撤销/覆盖记录保留声明 |
| 426-33 | 426 | G-CAND-447 | ZIP SHA256/CRC只证明静态交接完整性，不代表功能已实施。 | 非义务 |  | 静态校验说明 |
| 427-01 | 427 | G-CAND-448 | S04-PG167=A / G448：仅针对S04独立「抓取成果」页G413确认的内嵌逐真实新画师轻提示区域。 | in | src/web/dashboard/NewArtistToasts.vue:270-273（.toast-enter-active 150ms ease-out opacity 淡入）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-02 | 427 | G-CAND-448 | 在【区域已有至少一条仍有效提示】时，后台经G402/G404/G409验证新增另一位真实本批次且符合当前搜索和来源筛选的… | in | src/web/dashboard/NewArtistToasts.vue:270-273（.toast-enter-active 150ms ease-out opacity 淡入）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-03 | 427 | G-CAND-448 | 不选PG167-B的无淡入立即显示。 | 非义务 |  | 选项 A 的决策记录 |
| 427-04 | 427 | G-CAND-448 | 比如D、E有效，此时真实新增F，F在E下方淡入，D/E不被动画重新出现或重播。 | 非义务 |  | 举例说明，行为已由 427-02 判定 |
| 427-05 | 427 | G-CAND-448 | 【真实显示、计时独立】：新增F的轻提示以G410规定的合法首次实际UI显示时间为5秒独立倒计时起点（G405/G406）… | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-06 | 427 | G-CAND-448 | 150ms淡入属于这5秒基础显示生命周期中的视觉过渡，不在淡入结束后才重新启动或延长5秒，不提前从后台事件到达时扣时，也… | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-07 | 427 | G-CAND-448 | 新通知在首次实际可感知展示后起算，不以动画帧变化重复产生新增事件。 | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自 $nextTick 首次显示起算，淡入在生命期内）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-08 | 427 | G-CAND-448 | 原始真实画师身份及逐人独立提示G404不变。 | in | src/web/dashboard/NewArtistToasts.vue:270-273（.toast-enter-active 150ms ease-out opacity 淡入）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-09 | 427 | G-CAND-448 | 【原位置优先、溢出不抢阅读】：G414旧上新下，G417新提示追加时保留通知内部现有滚动位置，不自动滚到底部，不转到新通… | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条，不因动画滚到底）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-10 | 427 | G-CAND-448 | G400主成果列表阅读位置与G424/G425仍有效提示阅读锚点不受打断。 | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条，不因动画滚到底）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-11 | 427 | G-CAND-448 | 新F若追加于限高滚动区下方并位于当前视口外，禁止为了动画强行滚动、闪烁、强制变更视口或移动已在阅读的D/E。 | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条，不因动画滚到底）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-12 | 427 | G-CAND-448 | G415/G416最多可完整显示3条及内部滚动规则保持； | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条，不因动画滚到底）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-13 | 427 | G-CAND-448 | 已存在的有效提示不为新F重新淡入。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 仅新 key 播放入场，旧条目不重播）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-14 | 427 | G-CAND-448 | 【区别整容器首次出现】：若原提示区域是0条/隐藏状态，合法新增第一条提示使容器从0变为非0时，按已Locked的G419… | in | src/web/dashboard/NewArtistToasts.vue:9-42（0→非 0 走整区 .nat 过渡，不叠单条淡入）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-15 | 427 | G-CAND-448 | G448不在该首次出现情形叠加额外单条独立150ms淡入，以免双套动画、增加不必要延迟。 | in | src/web/dashboard/NewArtistToasts.vue:9-42（0→非 0 走整区 .nat 过渡，不叠单条淡入）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-16 | 427 | G-CAND-448 | G447仅适用于已有其他有效通知时【一条合法消失】后剩余提示的150ms平滑补位； | 非义务 |  | G447 与 G448 的分工说明 |
| 427-17 | 427 | G-CAND-448 | G448仅适用于已有有效通知时【新一条到来】的独立淡入，两者并非互相覆盖。 | 非义务 |  | 两条规则互补的说明 |
| 427-18 | 427 | G-CAND-448 | 【其他既有边界】：G407某条通知鼠标悬停暂停、G426/G427用户主动滚动区域全体暂停以及300ms判结束、G428… | in | src/web/dashboard/NewArtistToasts.vue:72-75,207-214（限高/最多 3 条，不因动画滚到底）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-19 | 427 | G-CAND-448 | 新增淡入不得改变G408成功定位移除、G412筛选失配立即移除或G438—G441失败反馈及重试的合法性。 | in | src/web/dashboard/NewArtistToasts.vue:18-26（transition-group 仅新 key 播放入场，旧条目不重播）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-20 | 427 | G-CAND-448 | 【R176撤销强制保留】：G442—G445均REVOKED_BY_USER_R176，PG164 CANCELLED_… | in | src/web/dashboard/toast/ToastItem.vue:5-15（无键盘适配）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-21 | 427 | G-CAND-448 | 本轮仅为鼠标/普通视觉呈现决定，不得恢复、旁路或再次提问S04通知专用Tab键盘聚焦、Enter/Space键盘激活、键… | in | src/web/dashboard/toast/ToastItem.vue:5-15（无键盘适配）；tests/e2e/dashboard/results-toast-region.spec.js:161（427/428 150ms Ease-out 淡入）、:36（最多 3 条） |  |
| 427-22 | 427 | G-CAND-448 | F17现有合法键盘行为不在本题范围。 | 非义务 |  | F17 键盘保持声明 |
| 427-23 | 427 | G-CAND-448 | 【冲突审计及下一未决】：G420/G421锁的是0↔非0整块提示容器显隐，G422此后全项目新动画150ms Ease-… | 非义务 |  | 冲突审计声明 |
| 427-24 | 427 | G-CAND-448 | 下一候选S04-PG168/G449：通知容器已有1或2条时新增通知、但仍未达到3条可视上限，容器为容纳新增条目而增长高… | 非义务 |  | 下一候选待办声明 |
| 427-25 | 427 | G-CAND-448 | 不得重问首次容器出现、单条淡入或已有补位； | 非义务 |  | 禁重问要求 |
| 427-26 | 427 | G-CAND-448 | 待排重，未Locked。 | 非义务 |  | 未 Locked 状态说明 |
| 427-27 | 427 | G-CAND-448 | 只登记PG167=A/G448； | 非义务 |  | 规则登记声明 |
| 427-28 | 427 | G-CAND-448 | 纯Grill，不生成HTML，不修改、导入、执行或测试947份真实源码。 | 非义务 |  | Grill 过程声明 |
| 427-29 | 427 | G-CAND-448 | 原88条DO_NOT_REASK.json、R176撤销台账及全部其他历史文件原字节保留。 | 非义务 |  | 历史文件字节保留声明 |
| 427-30 | 427 | G-CAND-448 | ZIP CRC和SHA256仅证明交接文件完整性，绝非功能已实现或验收通过。 | 非义务 |  | 静态校验说明 |
| 428-01 | 428 | G-CAND-449 | S04-PG168=A / G449：仅针对S04独立「抓取成果」页G413确定的真实新增画师内嵌轻提示区域【已经存在至… | in | src/web/dashboard/NewArtistToasts.vue:72-75（listMaxHeight = min(count,3)*40 + gap，1→2/2→3 增高，3 条封顶）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-02 | 428 | G-CAND-449 | 当经G402/G404/G409确认新的本批次真实新画师提示加入，导致有效通知从1→2条或从2→3条并且需要增加容器实际… | in | src/web/dashboard/NewArtistToasts.vue:212（.nat__list max-height 过渡 150ms ease-out，容器增高走同一过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-03 | 428 | G-CAND-449 | 示例D一条→新增E两条，或D/E→新增F三条。 | 非义务 |  | 举例说明，行为已由 428-02 判定 |
| 428-04 | 428 | G-CAND-449 | 是否能展示三条取决于实际可用空间，不能强迫窄屏超出可用高度。 | in | src/web/dashboard/NewArtistToasts.vue:72-75（listMaxHeight = min(count,3)*40 + gap，1→2/2→3 增高，3 条封顶）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-05 | 428 | G-CAND-449 | 【与单条淡入并行，不重复动画】：G448锁定【已有其他有效提示】时新通知本体150ms Ease-out轻微淡入； | in | src/web/dashboard/NewArtistToasts.vue:9-42（0→非 0 走 .nat 整区过渡，不叠单条入场）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-06 | 428 | G-CAND-449 | 本轮G449只锁因合法追加使容器实际高度增长时的容器150ms Ease-out高度过渡。 | 非义务 |  | 本轮锁定范围声明（只锁高度增长） |
| 428-07 | 428 | G-CAND-449 | 两者可同一150ms窗口协调进行，不能顺序叠加为300ms、不能让旧通知重新淡入或改变原排序。 | in | src/web/dashboard/NewArtistToasts.vue:212（.nat__list max-height 过渡 150ms ease-out，容器增高走同一过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-08 | 428 | G-CAND-449 | 若原容器为0条而首次出现，严格依G419/G420/G421/G422整体150ms出现，不再另叠G449高度增长/G4… | in | src/web/dashboard/NewArtistToasts.vue:9-42（0→非 0 走 .nat 整区过渡，不叠单条入场）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-09 | 428 | G-CAND-449 | 若原容器已有3条且再加第四条导致内部溢出，应维持G415/G416高度上限及G423滚动条条件，不能为了动画将容器无限继… | in | src/web/dashboard/NewArtistToasts.vue:28-40（第 4 条只触发内部滚动条，不继续增高）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-10 | 428 | G-CAND-449 | 【真实时间与有效性先行】：新增新画师提示依G410以UI首次实际可见展示为其5秒独立倒计时起点； | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-11 | 428 | G-CAND-449 | G449的150ms高度过渡不延迟新增事件，不额外延长五秒，不暂停或重置旧通知倒计时。 | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-12 | 428 | G-CAND-449 | 每条仍受G405/G406/G407/G408/G412/G426/G427/G428/G429及G438—G441各自… | in | src/web/dashboard/ResultsPage.vue:256-262（5 秒自首次实际显示起算）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-13 | 428 | G-CAND-449 | 容器高度过渡中若对应条目合法到期或筛选失配，先执行合法移除与G447留下条目平滑补位，避免幽灵条目、双重占位或错误延时。 | in | src/web/dashboard/NewArtistToasts.vue:114-146（增高同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-14 | 428 | G-CAND-449 | 【用户阅读与内部滚动保护优先】：G414旧加入在上、新条在下； | in | src/web/dashboard/NewArtistToasts.vue:72-75（listMaxHeight = min(count,3)*40 + gap，1→2/2→3 增高，3 条封顶）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-15 | 428 | G-CAND-449 | G417新提示追加时不得自动滚动通知区至底部； | in | src/web/dashboard/NewArtistToasts.vue:114-146（增高同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-16 | 428 | G-CAND-449 | G424/G425通知区当前有效画师阅读锚点及G400主成果列表阅读位置不得因容器高度增长而跳动。 | in | src/web/dashboard/NewArtistToasts.vue:114-146（增高同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-17 | 428 | G-CAND-449 | 若150ms高度动画会导致滚动锚点抖动、可见条目异常移动或整页抢焦点，则对冲突部分让位于维持阅读位置，不准借用动画强制跳… | in | src/web/dashboard/NewArtistToasts.vue:114-146（增高同时按锚点补偿，阅读位置优先）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-18 | 428 | G-CAND-449 | G418减少到1—2条时根据剩余实际内容收缩仍有效，G447单条合法消失后有效通知平滑补位仍有效，本轮仅锁新增时非零容器… | in | src/web/dashboard/NewArtistToasts.vue:72-75（listMaxHeight = min(count,3)*40 + gap，1→2/2→3 增高，3 条封顶）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-19 | 428 | G-CAND-449 | 【已有细滑块规则不变】：G415限高/内部滚动、G416最多完整3条、G423溢出常显滚动条无溢出隐藏、G431通知区域… | in | src/web/dashboard/NewArtistToasts.vue:28-40（第 4 条只触发内部滚动条，不继续增高）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-20 | 428 | G-CAND-449 | 容器高度动画不得使这些既有能力失效。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（第 4 条只触发内部滚动条，不继续增高）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-21 | 428 | G-CAND-449 | 【R176撤销和历史边界】：G442—G445四条通知专项额外键盘适配仍为REVOKED_BY_USER_R176，S0… | in | src/web/dashboard/NewArtistToasts.vue:212（.nat__list max-height 过渡 150ms ease-out，容器增高走同一过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-22 | 428 | G-CAND-449 | G422是全项目此后新增动画默认150ms Ease-out，本轮完全符合。 | in | src/web/dashboard/NewArtistToasts.vue:212（.nat__list max-height 过渡 150ms ease-out，容器增高走同一过渡）；tests/e2e/dashboard/results-toast-region.spec.js:161（426/427/428 150ms Ease-out）、:36（最多 3 条高度封顶） |  |
| 428-23 | 428 | G-CAND-449 | G418只锁减少到1—2条时容器内容贴合收缩，G420/G421只锁0↔非0整容器显隐，G447只锁单条消失后剩余通知补… | 非义务 |  | 与 G418/G420/G421/G447/G448 的分工说明 |
| 428-24 | 428 | G-CAND-449 | G449锁已有通知时从1→2、2→3使容器增高的动画，均为互补、无新冲突或后发覆盖。 | 非义务 |  | 互补关系/无新冲突的审计声明 |
| 428-25 | 428 | G-CAND-449 | 【后续已排重候选S04-PG169/G450，尚未Locked】：在通知条数从最多3条变为4条且首次产生真实内部溢出、G… | 非义务 |  | 下一候选待办声明 |
| 428-26 | 428 | G-CAND-449 | A：预留与G435 14px命中宽度协调的轨道横向空间，真实溢出才实际绘制滚动条； | 非义务 |  | 候选 A 的描述 |
| 428-27 | 428 | G-CAND-449 | B：平时不预留，出现溢出时才占用横向空间但不得改变已Locked的行高和阅读锚点。 | 非义务 |  | 候选 B 的描述 |
| 428-28 | 428 | G-CAND-449 | 与滚动条是否可见、实际5px/8px滑块宽、14px命中宽度不是同一道问题，须核对既有Locked后再问。 | 非义务 |  | 题目区分说明 |
| 428-29 | 428 | G-CAND-449 | 本轮仅登记PG168=A/G449并维护交接元数据； | 非义务 |  | 规则登记声明 |
| 428-30 | 428 | G-CAND-449 | 保持R176全部撤销、88条DO_NOT_REASK原字节、947份源码原字节不变。 | 非义务 |  | 历史字节保留声明 |
| 428-31 | 428 | G-CAND-449 | 不制作HTML，不修改、导入、运行或测试任何真实源码。 | 非义务 |  | Grill 过程声明 |
| 428-32 | 428 | G-CAND-449 | ZIP CRC和逐文件SHA256属于交接完整性验证，不代表功能实现或正式验收。 | 非义务 |  | 静态校验说明 |
| 429-01 | 429 | G-CAND-450 | S04-PG169=A / G450：仅针对S04独立「抓取成果」页G413确认的【新增画师逐人独立轻提示区域】，用户选… | in | src/web/dashboard/NewArtistToasts.vue:207-209（.nat__list 右侧恒定 padding-right: var(--toast-track)=14px，非空即预留）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-02 | 429 | G-CAND-450 | 轨道占位应与G435通知滑块【14px鼠标命中宽度】相协调，原则上使用固定14px布局预留，以保证从3条变4条首次产生真… | in | src/web/shell/tokens.json:67（toastTrackPx=14）＋ :67-71（5/8/14/32 几何）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-03 | 429 | G-CAND-450 | 示例数量只为说明状态转变，实际是否溢出仍依可用高度判定。 | 非义务 |  | 举例说明，行为已由 429-01 判定 |
| 429-04 | 429 | G-CAND-450 | 【预留空间不等于显示滚动条】：G423原有Locked严格保留——只有内容真实内部溢出时滚动条持续可见； | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 仍 v-if="overflow"，预留不等于显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-05 | 429 | G-CAND-450 | 无实际溢出时不得绘制滑块/轨道或伪造滚动条，也不允许为了让轨道“显眼”另加视觉边框、底色、常驻假滑块。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 仍 v-if="overflow"，预留不等于显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-06 | 429 | G-CAND-450 | G450所锁为【右侧透明/空白的横向占位】，不是滚动条可见性，更不是始终显示空滚动条。 | in | src/web/dashboard/NewArtistToasts.vue:207-209（.nat__list 右侧恒定 padding-right: var(--toast-track)=14px，非空即预留）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-07 | 429 | G-CAND-450 | 0条通知时，G419整块通知区域完全隐藏、回收全部占位，本轮的14px横向预留亦不存在。 | in | src/web/dashboard/NewArtistToasts.vue:9-42（0 条整区 v-if 不渲染，14px 预留随之消失）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-08 | 429 | G-CAND-450 | 【几何与交互边界】：G433自定义细滑块与旧画师列表仅复用视觉、绝不移植快速定位； | in | src/web/dashboard/NewArtistToasts.vue:174-197（只有普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-09 | 429 | G-CAND-450 | G434常态可视5px、悬停可视8px； | in | src/web/shell/tokens.json:67（toastTrackPx=14）＋ :67-71（5/8/14/32 几何）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-10 | 429 | G-CAND-450 | G435独立14px鼠标命中宽； | in | src/web/shell/tokens.json:67（toastTrackPx=14）＋ :67-71（5/8/14/32 几何）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-11 | 429 | G-CAND-450 | G436纵向最短32px（不足轨道长度时不得超出）； | in | src/web/shell/tokens.json:67（toastTrackPx=14）＋ :67-71（5/8/14/32 几何）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-12 | 429 | G-CAND-450 | 本轮预留14px横向轨道空间只为稳定通知正文宽度，不把视觉滑块画成14px，也不扩大鼠标命中到正文，且不擅自新增点击空白… | in | src/web/dashboard/NewArtistToasts.vue:225-236（轨道 14px、滑块绝对定位居中，视觉仍 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-13 | 429 | G-CAND-450 | 纵向溢出、内滚和最多完整3条依G415/G416/G423，边界滚动传递依G432。 | in | src/web/dashboard/NewArtistToasts.vue:72-75,148-165（高度封顶 + 溢出才显示滚动条）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-14 | 429 | G-CAND-450 | 【名称省略与阅读锚点】：G430真实长画师显示名仍在通知中单行省略，悬停查看全名； | in | src/web/dashboard/NewArtistToasts.vue:225-236（轨道 14px、滑块绝对定位居中，视觉仍 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-15 | 429 | G-CAND-450 | 通过固定轨道空间避免3→4时因轨道突占宽引发额外重排，但不承诺所有真实长名字都完全展示。 | in | src/web/dashboard/NewArtistToasts.vue:207-209（.nat__list 右侧恒定 padding-right: var(--toast-track)=14px，非空即预留）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-16 | 429 | G-CAND-450 | G417新提示追加不自动滚到最下方，G424/G425保留通知区有效画师阅读锚点，G400主成果阅读位置不因横向占位、滑… | in | src/web/dashboard/NewArtistToasts.vue:225-236（轨道 14px、滑块绝对定位居中，视觉仍 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-17 | 429 | G-CAND-450 | 通知新增依G414旧上新下排序，并遵守G405—G410独立5秒生命周期与合法提前移除规则。 | in | src/web/dashboard/NewArtistToasts.vue:207-209（.nat__list 右侧恒定 padding-right: var(--toast-track)=14px，非空即预留）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-18 | 429 | G-CAND-450 | 【已有动画及容器高度规则不变】：G449从1→2、2→3条引起实际容器高度增长时150ms Ease-out平滑展开，与… | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 仍 v-if="overflow"，预留不等于显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-19 | 429 | G-CAND-450 | 已达到G416三条上限新增第4条时不得继续增长高度，只依法触发溢出内部滚动条可见性。 | in | src/web/dashboard/NewArtistToasts.vue:72-75,148-165（高度封顶 + 溢出才显示滚动条）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-20 | 429 | G-CAND-450 | G447单条合法消失时其余通知150ms平滑补位，G420/G421零条至有条整区域150ms显现及归零隐藏保持。 | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 仍 v-if="overflow"，预留不等于显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-21 | 429 | G-CAND-450 | G422此后全项目新增UI动画统一150ms Ease-out标准完整有效； | in | src/web/dashboard/NewArtistToasts.vue:28-40（track 仍 v-if="overflow"，预留不等于显示）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-22 | 429 | G-CAND-450 | 本轮不是额外发明轨道宽度过渡动画，不得使内容宽度跳动。 | in | src/web/dashboard/NewArtistToasts.vue:225-236（轨道 14px、滑块绝对定位居中，视觉仍 5px）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-23 | 429 | G-CAND-450 | 【不影响既有撤销、禁重问】：R176用户明确撤销G442—G445通知专项额外键盘适配继续为REVOKED_BY_USE… | in | src/web/dashboard/NewArtistToasts.vue:174-197（只有普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-24 | 429 | G-CAND-450 | 不准恢复、不再提问，任何本轮规则不得暗含键盘焦点/快捷键功能。 | in | src/web/dashboard/NewArtistToasts.vue:174-197（只有普通拖动，无轨道快跳/字母浮窗）；tests/e2e/dashboard/results-toast-region.spec.js:36（轨道 14px 常驻占位、溢出才显示滑块）、:80（无溢出无滑块） |  |
| 429-25 | 429 | G-CAND-450 | PG169=A/G450已Locked，需加入禁重问记录，不删除历史原88条DO_NOT_REASK字节，不更改任何旧G… | 非义务 |  | 禁重问台账登记要求 |
| 429-26 | 429 | G-CAND-450 | 原G115/G117/G415→G426部分覆盖与全部历史失效/撤销状态原样保留。 | 非义务 |  | 历史覆盖/失效状态保留声明 |
| 429-27 | 429 | G-CAND-450 | 【下一道已排重非键盘候选PG170/G451（未Locked）】：当S04「抓取成果」内页仍处于当前页面，但整个软件窗口… | 非义务 |  | 下一候选提问（未 Locked，且 R182 已撤题） |
| 429-28 | 429 | G-CAND-450 | 区别于G428离开S04内页清除已显示通知、G429离页期间新事件不补发、G407鼠标悬停暂停和G426主动滚动暂停。 | 非义务 |  | 题目区分说明 |
| 429-29 | 429 | G-CAND-450 | 需要审阅全部历史规则和撤销记录再问。 | 非义务 |  | Grill 审阅要求 |
| 429-30 | 429 | G-CAND-450 | 本轮只新增S04-PG169=A/G-CAND-450并更新索引、最新MD/JSON/CSV及静态SHA256校验报告。 | 非义务 |  | 规则登记声明 |
| 429-31 | 429 | G-CAND-450 | ZIP内947份真实源码、历史Locked与撤销台账未修改、未导入或运行； | 非义务 |  | 源码/台账未改动声明 |
| 429-32 | 429 | G-CAND-450 | 不制作HTML。 | 非义务 |  | Grill 过程声明 |
| 429-33 | 429 | G-CAND-450 | 交接静态校验不能代替软件功能实现与测试。 | 非义务 |  | 静态校验说明 |
| 430-01 | 430 | G-CAND-451 | S04-PG171=A / G-CAND-451：仅针对S04独立「抓取成果」内页由G355确定置于真实画师/来源明细之… | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-02 | 430 | G-CAND-451 | 进入或返回页面顶部时总览正常完整出现； | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-03 | 430 | G-CAND-451 | 向下浏览画师成果时正常离开视口，不能额外生成悬浮、sticky吸顶或固定于屏幕上缘的迷你总览条。 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-04 | 430 | G-CAND-451 | 此处仅锁总览滚动排布，不改变G355总览先于明细的信息层级。 | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-05 | 430 | G-CAND-451 | 【与G289 S04四页签的作用域严格分开】：G289已Locked独立S04四个横向页签在有效内页下滑隐藏、上滑立即出… | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 普通块级外框，无吸顶样式）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-06 | 430 | G-CAND-451 | G451绝不修改这一页签机制。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 普通块级外框，无吸顶样式）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-07 | 430 | G-CAND-451 | G372/G384已Locked成果页画师搜索栏与来源筛选下滑同步隐藏、上滑立即重现，G451也绝不改变它们。 | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-08 | 430 | G-CAND-451 | 总览既不自动附着页签，也不纳入搜索/来源筛选的方向性显隐组：它只是普通主成果文档布局的一部分，滚动离开、返回页首才完整重… | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-09 | 430 | G-CAND-451 | 不得假借本条让页签、搜索和来源筛选重新变成固定常驻。 | in | src/web/dashboard/ResultsPage.vue:21（只有 .rp__toolbar 绑定 v-scroll-visibility，总览不在该组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-10 | 430 | G-CAND-451 | 【可信数据与层级不变】：G355真实当前批次可信整体汇总始终先展示，未知/不可靠跨来源身份映射不得虚构可靠去重，YID/… | in | src/web/dashboard/BatchKpiCards.vue:2-13（三卡来自 KPI_LABELS，值取服务端 summary.kpis）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-11 | 430 | G-CAND-451 | G216抓取收录与下载业务仍隔离。 | 非义务 |  | 跨规则引用（G216 抓取/下载隔离），本规则不新增行为 |
| 430-12 | 430 | G-CAND-451 | G356整批总览后先按画师、画师内再按合法来源的详细成果顺序不变。 | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-13 | 430 | G-CAND-451 | G371画师搜索位于批次总览之后独占一行，G383来源筛选再其下一行，G413合法新增画师轻提示区域在其下、画师成果分组… | in | src/web/dashboard/ResultsPage.vue:18-56（层级：总览 → 搜索/来源 → 提示 → 分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-14 | 430 | G-CAND-451 | 页面垂直滚动只影响此真实层级中的可见性，不改变数据、来源筛选、搜索条件、分组展开状态或真实画师名单。 | in | src/web/dashboard/ResultsPage.vue:165-208（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-15 | 430 | G-CAND-451 | 【阅读位置和内页状态】：G400留在成果页时后台入列不能打断正在阅读的画师或强制滚动到新画师、页首； | in | src/web/dashboard/ResultsPage.vue:165-208（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-16 | 430 | G-CAND-451 | G395—G399从其它S04内页返回时恢复来源选择、原阅读画师及最接近合法位置，先等列表加载后再恢复； | in | src/web/dashboard/ResultsPage.vue:165-208（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-17 | 430 | G-CAND-451 | G288各内页滚动位置记忆仍有效。 | in | src/web/dashboard/ResultsPage.vue:165-208（滚动只影响可见性，不改筛选/展开/阅读锚点）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-18 | 430 | G-CAND-451 | G451不因总览随页面滚动而抢占阅读位置、不触发自动回顶部、不强制恢复已滚离视野的总览，也不改变任何原有全局顶栏。 | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-19 | 430 | G-CAND-451 | 【严格保留R176/R182与既有覆盖】：R176撤销G442—G445的通知专项额外键盘适配，PG164取消且从未Lo… | in | src/web/dashboard/ResultsPage.vue:18（BatchKpiCards 位于 .rp__scroll 文档流首个块，无 position:sticky/fixed）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-20 | 430 | G-CAND-451 | R182用户纠错PG170撤题禁重问、G451当时尚未登记，不得再问离开可见成果页后已清除通知的计时问题； | 非义务 |  | PG170 撤题/禁重问的状态声明 |
| 430-21 | 430 | G-CAND-451 | R182对G428窗口切换/最小化清除旧提示的最新有效范围说明保留，G429不补发不变。 | 非义务 |  | R182 对 G428 的口径保留声明（G428 实现缺口登记在 411-01） |
| 430-22 | 430 | G-CAND-451 | 本轮新G451属于PG171，不可错绑撤题PG170； | 非义务 |  | 题号归属说明 |
| 430-23 | 430 | G-CAND-451 | 原G115/G117/G415部分覆盖、5条历史失效完整保留。 | 非义务 |  | 历史覆盖/失效状态保留声明 |
| 430-24 | 430 | G-CAND-451 | 【不擅自额外Locked】：整批次总览三张连续指标卡、零间距竖线及指标内容依G452/G456； | 非义务 |  | 后续规则引用（G452/G456） |
| 430-25 | 430 | G-CAND-451 | 其余真实未决的响应式和像素细节另据后发规则核实。 | 非义务 |  | 像素细节另核的声明 |
| 430-26 | 430 | G-CAND-451 | 所有新UI动画仍须遵守G422默认150ms Ease-out，但G451普通随页面滚动不需要创造额外动画。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 普通块级外框，无吸顶样式）；tests/e2e/dashboard/results-artist-groups.spec.js:25（341/342/430 总览随页面滚动离开视口，无吸顶） |  |
| 430-27 | 430 | G-CAND-451 | 仅纯Grill，绝不制作HTML、不修改/导入/运行947份项目源码； | 非义务 |  | Grill 过程声明 |
| 430-28 | 430 | G-CAND-451 | 静态交接完整性审计不代表代码功能已实现。 | 非义务 |  | 静态审计说明 |
| 431-01 | 431 | G-CAND-452 | 【PG172=A/G452+同轮用户后发补充为本轮最终决定】独立S04「抓取成果」内页G355规定的当前真实批次可信跨任… | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-02 | 431 | G-CAND-452 | 这三张卡在业务/语义上各自独立，但视觉上【三张连续相接、卡片之间完全不设间隔，仅在相邻卡片之间以两条竖直分隔线划分】，而… | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-03 | 431 | G-CAND-452 | 此条的“三张”和“零间距+中间竖线”是用户明确补充的最终生效决定，覆盖本轮选项初版描述“卡片数尚未锁定、视觉分开”的非最… | 非义务 |  | 用户后发补充的决策记录 |
| 431-04 | 431 | G-CAND-452 | R183以前G_CURRENT历史仍保持原值，不存在新增另一个G-CAND或把旧G336数量悄悄迁移到成果页的情况。 | 非义务 |  | 历史 G-CAND 不迁移的登记声明 |
| 431-05 | 431 | G-CAND-452 | 【三卡指标已由G456确定】后发G456/PG176已由用户明确选择：当前真实批次的三张卡，从左至右是「新收录图片页」（… | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）＋ src/web/dashboard/labels.js（三指标名/单位/顺序）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-06 | 431 | G-CAND-452 | G452三卡零间距和两条分隔线仍有效。 | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-07 | 431 | G-CAND-452 | 任何指标不可靠时显示未知/待核实，不能自动填0或杜撰值。 | in | src/web/dashboard/KpiCard.vue:28-31（value==null → RESULTS_UNKNOWN，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-08 | 431 | G-CAND-452 | 后发G457—G476已经锁定窄屏排列、卡片是否可点击、等宽、文字布局、可信更新高亮、共享外框和内部细线等明确选择； | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-09 | 431 | G-CAND-452 | 不得把旧时的未决描述继续当成现行提问。 | 非义务 |  | 禁止把旧未决当现行提问的说明 |
| 431-10 | 431 | G-CAND-452 | 【其他卡片风格已由后发G453—G455分别裁决】「抓取任务」最近一轮整轮三重点卡按G453改为连续零间距+分隔线，窄屏… | 非义务 |  | 跨规则引用（G453—G455） |
| 431-11 | 431 | G-CAND-452 | YID/PID/DID三来源摘要卡按G454改为连续布局并保持原下方通栏来源详情机制； | in | src/web/dashboard/TaskLastRound.vue:7-28（Y/P/D 三来源摘要卡连续布局）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-12 | 431 | G-CAND-452 | 7911—7918端口卡按G455明确保留各自独立外框与间距、宽屏两列，不改为连续三栏。 | in | src/web/dashboard/TaskLastRound.vue:7-28（Y/P/D 三来源摘要卡连续布局）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-13 | 431 | G-CAND-452 | 各卡的抓取范围、来源身份和合法交互严格隔离，不再将三个已答的视觉选项放回待Grill清单。 | 非义务 |  | 作用域隔离声明 |
| 431-14 | 431 | G-CAND-452 | 【G355/G216可信口径及层级】三卡只可用当前真实批次可核实的抓取/收录/可靠去重指标； | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）＋ src/web/dashboard/labels.js（三指标名/单位/顺序）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-15 | 431 | G-CAND-452 | YID/PID/DID无合法跨源身份映射时不可相加冒充已去重作品数； | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）＋ src/web/dashboard/labels.js（三指标名/单位/顺序）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-16 | 431 | G-CAND-452 | 抓取与原图下载统计严格分离。 | 非义务 |  | 抓取/下载隔离的引用说明 |
| 431-17 | 431 | G-CAND-452 | G355总览始终先于G356画师/来源详情，G371单行搜索与G383来源筛选/G413内嵌通知在后，G451三卡总览随… | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-18 | 431 | G-CAND-452 | G289页签、G372/G384搜索来源控件显隐、G400/G395—G399阅读锚点和返回状态继续有效。 | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-19 | 431 | G-CAND-452 | 【已决视觉与未定实现细节区分】三卡名称、单位、顺序按G456； | in | src/web/dashboard/BatchKpiCards.vue:7-13（cards 来自 KPI_LABELS 三项）＋ src/web/dashboard/labels.js（三指标名/单位/顺序）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-20 | 431 | G-CAND-452 | 窄屏纵排与横线按G457； | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-21 | 431 | G-CAND-452 | 只读不可点击按G458； | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-22 | 431 | G-CAND-452 | 宽屏等宽、数字单位同行、居中、数值在上标题在下、整数千分位分别按G459/G460/G461/G463/G464； | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-23 | 431 | G-CAND-452 | 可信值变化仅变化卡150ms Ease-out轻微高亮、连续更新不中断真实值分别按G462/G471； | in | src/web/dashboard/BatchKpiCards.vue:52-95（值变化只给变化卡加 flash，150ms；不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-24 | 431 | G-CAND-452 | 超长数值安全显示按G470； | in | src/web/dashboard/KpiCard.vue:28-31（value==null → RESULTS_UNKNOWN，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-25 | 431 | G-CAND-452 | 共享外框、内部分隔线1px、外角、色阶分别按G473—G476； | in | src/web/dashboard/BatchKpiCards.vue:120-131（.bkc__cards gap:0；.bkc__cell+.bkc__cell 1px 左竖线，共两条）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-26 | 431 | G-CAND-452 | 最近可信核实时间辅助行按G465—G469/G472。 | in | src/web/dashboard/BatchKpiCards.vue:140-146（核实时间辅助行）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-27 | 431 | G-CAND-452 | 任何具体像素断点、字体数值、配色实现仍须达到可读性与主题安全验收，不把工程细节当作未决产品题。 | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-28 | 431 | G-CAND-452 | G422和G418—G450其他页面规则不变。 | 非义务 |  | 跨规则引用（G422/G418—G450），无新增行为 |
| 431-29 | 431 | G-CAND-452 | 【撤销与禁重问永久保留】R176用户撤销G442—G445新画师通知额外键盘适配，PG164取消且未Locked； | in | src/web/dashboard/KpiCard.vue:4-12（div 只读，无点击/无 tabindex）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/两条竖线/值未知显示未知） |  |
| 431-30 | 431 | G-CAND-452 | R182 PG170重复撤题禁重问及G428离开可见成果视图即清除通知的最新澄清仍有效。 | 非义务 |  | R182 澄清保留声明（G428 缺口登记在 411-01） |
| 431-31 | 431 | G-CAND-452 | G115/G117/G415部分后发覆盖、五条历史完全失效、88条原DO_NOT_REASK及R176撤销台账原字节保留… | 非义务 |  | 历史台账保留声明 |
| 431-32 | 431 | G-CAND-452 | 本轮仅登记G452一个G-CAND； | 非义务 |  | 规则登记声明 |
| 431-33 | 431 | G-CAND-452 | 不制作HTML、不修改/导入/运行947份项目源码。 | 非义务 |  | Grill 过程声明 |
| 436-01 | 436 | G-CAND-457 | 【S04-PG177=A／G457 仅当前整批次三指标卡窄屏布局】在S04独立「抓取成果」内页G355/G452/G45… | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏 flex-direction:column、零间距、相邻改 border-top 横线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-02 | 436 | G-CAND-457 | 不选PG177-B的强制窄屏三列、挤字和横向滚动。 | 非义务 |  | 选项 B 的决策记录 |
| 436-03 | 436 | G-CAND-457 | 响应式判据以真实可用空间和可读性为准，不擅自锁定具体像素断点、字号或最小宽度。 | in | src/web/dashboard/BatchKpiCards.vue:108（measure：clientWidth < NARROW_WIDTH(560) 置 narrow，按真实可用宽度判定）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-04 | 436 | G-CAND-457 | 【无间隔分隔线随方向改变】沿用G452/G456三张业务上各自独立的固定指标卡位，宽屏仍三块紧贴、间隔0、相邻用两条竖线… | in | src/web/dashboard/BatchKpiCards.vue:120-131（宽屏 gap:0 + 相邻 1px 竖线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-05 | 436 | G-CAND-457 | 窄屏三块纵向紧贴、间隔0，相邻两处改用【横向分隔线】，不在小屏再强行保留不合适的竖线。 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏 flex-direction:column、零间距、相邻改 border-top 横线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-06 | 436 | G-CAND-457 | 三项内容、顺序、单位、数量与可信数值的计算口径不因重排改变，也不改动原页面其它卡/明细。 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三卡顺序/名称/单位取 KPI_LABELS，不因重排改变）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-07 | 436 | G-CAND-457 | 【不同统计范围禁止互相覆盖】G338早已锁定「抓取任务→最近一轮成果」最近轮次三卡窄屏纵排； | in | src/web/dashboard/TaskLastRound.vue:222-231（G338 最近轮次三卡窄屏纵排、竖线改横线，独立保留）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-08 | 436 | G-CAND-457 | G457属于独立「抓取成果」页当前整批次三卡的新增独立适用范围。 | in | src/web/dashboard/TaskLastRound.vue:222-231（G338 最近轮次三卡窄屏纵排、竖线改横线，独立保留）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-09 | 436 | G-CAND-457 | 两处可呈现相似视觉，但统计对象、数据来源和更新时机不同，不能相互拷贝数值或混算。 | in | src/web/dashboard/TaskLastRound.vue:222-231（G338 最近轮次三卡窄屏纵排、竖线改横线，独立保留）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-10 | 436 | G-CAND-457 | G453的最近轮次三卡、G454来源Y/P/D连续摘要及G455端口独立卡均不改动。 | in | src/web/dashboard/TaskLastRound.vue:222-231（G338 最近轮次三卡窄屏纵排、竖线改横线，独立保留）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-11 | 436 | G-CAND-457 | 【可信数据与现有阅读秩序】数据不足仍保持三个卡位并标记「未知／待核实」，可靠核实为零才显示0； | in | src/web/dashboard/KpiCard.vue:28-31（缺数显示未知/待核实，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-12 | 436 | G-CAND-457 | 不依赖抓取文件的下载数，不把YID/PID/DID未经可信映射混算。 | in | src/web/dashboard/KpiCard.vue:28-31（缺数显示未知/待核实，不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-13 | 436 | G-CAND-457 | G451总览自然滚走，G371搜索栏在总览之后，G356先画师后各来源明细，G400阅读位置保留继续有效。 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三卡顺序/名称/单位取 KPI_LABELS，不因重排改变）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 436-14 | 436 | G-CAND-457 | 不得自动增删卡或借窄屏触发页面切换、筛选或其它交互。 | in | src/web/dashboard/BatchKpiCards.vue:108（measure：clientWidth < NARROW_WIDTH(560) 置 narrow，按真实可用宽度判定）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡零间距/分隔线）、results-source-filter.spec.js:73（窄屏换行） |  |
| 437-01 | 437 | G-CAND-458 | 【S04-PG178=A／G458 整批次三指标卡仅展示统计】仅针对S04独立「抓取成果」页G452/G456当前真实批… | in | src/web/dashboard/KpiCard.vue:4-12（根为 div，无 @click/tabindex/role=button，纯静态展示）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-02 | 437 | G-CAND-458 | 三个卡位始终用于清晰呈现新收录图片页（页）、完整收录作品（个）、部分收录作品（个）的真实本批次统计或未知／待核实，不因鼠… | in | src/web/dashboard/KpiCard.vue:4-12（根为 div，无 @click/tabindex/role=button，纯静态展示）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-03 | 437 | G-CAND-458 | 禁止把看似无害的卡片点击当作已授权操作，亦不得把统计卡伪装成可操作按钮。 | in | src/web/dashboard/KpiCard.vue:4-12（根为 div，无 @click/tabindex/role=button，纯静态展示）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-04 | 437 | G-CAND-458 | 【明细入口完全保留】用户仍在G355/G356/G371等已确定的位置使用原有画师搜索、来源筛选、画师分组、来源真实成果… | in | src/web/dashboard/TaskLastRound.vue:32-38（来源摘要卡保留展开交互，与顶部三卡分离）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-05 | 437 | G-CAND-458 | G458不删除任何真实结果、不禁止其他合法卡片原有点击或展开。 | in | src/web/dashboard/TaskLastRound.vue:32-38（来源摘要卡保留展开交互，与顶部三卡分离）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-06 | 437 | G-CAND-458 | G454 YID/PID/DID来源摘要卡仍按旧Locked支持点击展开单组通栏详情； | in | src/web/dashboard/TaskLastRound.vue:32-38（来源摘要卡保留展开交互，与顶部三卡分离）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-07 | 437 | G-CAND-458 | G455端口卡仍可原位展开，不能因为顶部三张指标只读而剥夺其他区域既有交互。 | in | src/web/dashboard/PortCard.vue:1-30（端口卡保留原位展开，不受三卡只读影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-08 | 437 | G-CAND-458 | 【布局与统计范围不变】G452宽屏三块0间隔两条竖线及G457窄屏纵排横向分隔线均保持； | in | src/web/dashboard/BatchKpiCards.vue:120-139（宽/窄屏分隔线规则不变）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡只读、点击无导航） |  |
| 437-09 | 437 | G-CAND-458 | G456三指标名称顺序、单位、整批次核算及未知/待核实处理不变； | 非义务 |  | 跨规则引用（G456 指标口径不变） |
| 437-10 | 437 | G-CAND-458 | G337/G338/G453最近一轮卡统计范围不变。 | 非义务 |  | 跨规则引用（G337/G338/G453 统计范围） |
| 437-11 | 437 | G-CAND-458 | G451总览随页面自然滚走，G371下方搜索，G216抓取/收录和下载严格隔离。 | 非义务 |  | 跨规则引用（G451/G371/G216） |
| 437-12 | 437 | G-CAND-458 | 不新增统计卡 hover 指针、隐藏跳转行为或随焦点抢占操作，也不触及R176撤销的键盘专项功能。 | 非义务 |  | 不新增交互/不触键盘的声明 |
| 438-01 | 438 | G-CAND-459 | 【S04-PG179=A／G459 独立成果页当前批次三KPI宽屏等宽】仅S04独立「抓取成果」页G355/G452/G… | in | src/web/dashboard/BatchKpiCards.vue:124-127（.bkc__cell flex:1 1 0，三卡各占三分之一）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-02 | 438 | G-CAND-459 | 三卡视觉零间隔、相邻两条竖线分隔，不采用PG179-B内容自适应不等宽方案。 | in | src/web/dashboard/BatchKpiCards.vue:120-131（零间距 + 两条竖线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-03 | 438 | G-CAND-459 | 三张卡属于三个独立指标，不因此合并为一张不可区分的综合指标，也不改变外层容器宽度或页面其它信息层级。 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三独立指标，不合并）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-04 | 438 | G-CAND-459 | 【固定指标与可读性】沿用G456左→右①新收录图片页（页）、②完整收录作品（个）、③部分收录作品（个）； | in | src/web/dashboard/BatchKpiCards.vue:7-13（三独立指标，不合并）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-05 | 438 | G-CAND-459 | 真实可信数值各自使用当前实际批次，未知／待核实不能用0替代。 | in | src/web/dashboard/KpiCard.vue:28-31（未知不填 0）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-06 | 438 | G-CAND-459 | 等宽不是强行挤压：当真实可用空间不足以完整清晰呈现三项标题、数值、单位和缺失提示时，按G457切换窄屏一列三行、零间隔两… | in | src/web/dashboard/BatchKpiCards.vue:133-139（空间不足切窄屏一列三行，不横向滚动）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-07 | 438 | G-CAND-459 | 不得为保持三列而擅改文案、隐藏未知提示或给用户横向滚动。 | in | src/web/dashboard/BatchKpiCards.vue:133-139（空间不足切窄屏一列三行，不横向滚动）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-08 | 438 | G-CAND-459 | 【作用域隔离】G459不擅自修改G453「抓取任务最近一轮」三重点卡的宽屏等宽比例（该处若有独立Locked继续依其原规… | in | src/web/dashboard/BatchKpiCards.vue:124-127（.bkc__cell flex:1 1 0，三卡各占三分之一）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡等宽 1:1:1、零间距两竖线） |  |
| 438-09 | 438 | G-CAND-459 | G451总览随主页面自然滚走，G371搜索/来源筛选与下方真实画师结果仍原位。 | 非义务 |  | 跨规则引用（G451/G371 位置不变） |
| 439-01 | 439 | G-CAND-460 | 【S04-PG180=A／G460 数值与单位同一行】仅S04独立「抓取成果」内页当前整个批次顶部G456三张只读可信指… | in | src/web/dashboard/KpiCard.vue:28-31（`${formatCount(value)} ${unit}` 数字与单位同一行紧邻）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-02 | 439 | G-CAND-460 | 数值为主要视觉元素，单位紧随数字且相对次要但必须可辨认； | in | src/web/dashboard/KpiCard.vue:10-11（数值块与名称块上下排列，单位跟随数值）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-03 | 439 | G-CAND-460 | 不选PG180-B单位换行放在数字下方。 | 非义务 |  | 选项 B 的决策记录 |
| 439-04 | 439 | G-CAND-460 | 三卡的名称、顺序和原本真实单位严格按G456保留。 | in | src/web/dashboard/labels.js（三指标名称/单位单一来源）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-05 | 439 | G-CAND-460 | 【可信未知状态不虚构数值】当某项当前批次缺少可信核算依据时，在该卡位明确完整显示**「未知／待核实」**或等义合法缺数状… | in | src/web/dashboard/KpiCard.vue:29（value==null → RESULTS_UNKNOWN，不附单位、不以 0 代未知）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-06 | 439 | G-CAND-460 | 真实核实为0时允许显示“0 页”“0 个”。 | in | src/web/dashboard/format.js:1-12（formatCount 千分位，非有限数返回 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-07 | 439 | G-CAND-460 | 数值较长及未知提示仍须可读； | in | src/web/dashboard/KpiCard.vue:28-31（`${formatCount(value)} ${unit}` 数字与单位同一行紧邻）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-08 | 439 | G-CAND-460 | 如空间不足应优先遵循G457窄屏纵排，不为此题擅改字体像素、裁掉单位或修改三卡等宽规则。 | in | src/web/dashboard/KpiCard.vue:28-31（`${formatCount(value)} ${unit}` 数字与单位同一行紧邻）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-09 | 439 | G-CAND-460 | 【严格限制页面范围与其他功能】本轮只限定整批次顶部三张KPI的数值和单位之间的排版相对位置； | 非义务 |  | 本轮限定范围声明 |
| 439-10 | 439 | G-CAND-460 | 并不强行修改G337/G338/G453「抓取任务最近一轮」统计卡的既定样式，也不触及G454来源卡、G455端口卡或画… | 非义务 |  | 跨功能不改动声明 |
| 439-11 | 439 | G-CAND-460 | G458的只读、不可点击/下钻不变。 | in | src/web/dashboard/KpiCard.vue:28-31（`${formatCount(value)} ${unit}` 数字与单位同一行紧邻）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-12 | 439 | G-CAND-460 | G216抓取与下载严格分离； | 非义务 |  | 跨规则引用（G216 抓取/下载隔离） |
| 439-13 | 439 | G-CAND-460 | 跨Y/P/D未经可靠映射不可拼凑作品总数； | in | src/web/dashboard/labels.js（三指标名称/单位单一来源）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值与单位同行、未知显示未知） |  |
| 439-14 | 439 | G-CAND-460 | 历史撤销及用户纠错继续有效。 | 非义务 |  | 历史撤销状态保留声明 |
| 440-01 | 440 | G-CAND-461 | 【PG181=A／G461 仅S04独立抓取成果顶部三卡内容居中】在独立「抓取成果」页、当前真实批次顶部G456已确定的… | in | src/web/dashboard/KpiCard.vue:37-43（.kc display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-02 | 440 | G-CAND-461 | 选择PG181-A，不采用PG181-B左对齐。 | 非义务 |  | 选项 B 的决策记录 |
| 440-03 | 440 | G-CAND-461 | 三卡本身G459的1:1:1等宽、G452零间隔及两竖线不变，内容居中不得改变卡外边距、分隔线位置、标题原文、字体具体大… | in | src/web/dashboard/BatchKpiCards.vue:124-131（等宽与分隔线不受内容对齐影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-04 | 440 | G-CAND-461 | 【宽窄屏读性】宽屏每张卡各自居中； | in | src/web/dashboard/KpiCard.vue:37-43（.kc display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-05 | 440 | G-CAND-461 | 当按G457进入窄屏一列三行时，同一张卡里的标题及数字+单位仍整体居中，两条横向分隔线位置与窄屏顺序不变。 | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏纵排时同样居中）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-06 | 440 | G-CAND-461 | G460数字与单位同行且作为整体居中对齐，不允许把单位孤立贴在栏边、与数值错行。 | in | src/web/dashboard/KpiCard.vue:28-31（数值+单位作为整体一个文本节点，整体居中）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-07 | 440 | G-CAND-461 | 数值过长或未知／待核实状态必须完整可读，宁可走既有响应式布局也不截断、臆造或用0补位。 | in | src/web/dashboard/KpiCard.vue:37-43（.kc display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-08 | 440 | G-CAND-461 | 【作用域隔离】本条仅是独立抓取成果当前批次顶部三张只读KPI卡的排版决定。 | 非义务 |  | 作用域声明 |
| 440-09 | 440 | G-CAND-461 | G337/G338/G453最近一轮KPI、G454 YID/PID/DID可展开来源卡、G455端口独立卡及其他页面的… | in | src/web/dashboard/BatchKpiCards.vue:124-131（等宽与分隔线不受内容对齐影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 440-10 | 440 | G-CAND-461 | G451总览自然滚走、G458三卡不可点击、G371搜索与来源筛选、G400阅读位置等旧规则全部保留。 | in | src/web/dashboard/KpiCard.vue:37-43（.kc display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center）；tests/e2e/dashboard/results-artist-groups.spec.js:25（三卡内容居中、等宽不变） |  |
| 441-01 | 441 | G-CAND-462 | 【PG182=B／G462 仅同批次可信KPI数值变化时的非阻断高亮】当独立「抓取成果」页G456当前同一个真实抓取批次… | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-02 | 441 | G-CAND-462 | 未变化的卡片不高亮。 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-03 | 441 | G-CAND-462 | 选择PG182-B，不采用PG182-A完全无反馈效果； | 非义务 |  | 选项 B 的决策记录 |
| 441-04 | 441 | G-CAND-462 | G422未来新增动画统一150ms Ease-out标准，绝不把高亮时长当作业务延迟或统计刷新间隔。 | in | src/web/shell/tokens.json:63（kpiHighlightMs=150）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-05 | 441 | G-CAND-462 | 【更新与动画不得打断阅读】高亮是内容更新同步的视觉反馈，不等待高亮结束才显示真实新值，不以动画推迟后端结算或改动数据，不… | in | src/web/dashboard/BatchKpiCards.vue:68-72（数据立即更新，动画不延迟显示）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-06 | 441 | G-CAND-462 | 若两个或三个卡的已核实值同时真正变化，可各自按同一非阻断高亮规则执行； | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-07 | 441 | G-CAND-462 | 未知／待核实到有可信值、或有可信值被最新核实状态撤回到待核实时，必须以真实证据状态为准，仍可标识发生真实可信显示状态变更… | in | src/web/dashboard/KpiCard.vue:28-31（未知↔有值同属显示值变化）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-08 | 441 | G-CAND-462 | 绝不强迫没有变化的卡出现效果。 | 非义务 |  | 不强迫无变化卡出效果的声明 |
| 441-09 | 441 | G-CAND-462 | 不把不可信反复轮询、重复渲染或无数值变化的后端消息当成应高亮事件。 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-10 | 441 | G-CAND-462 | 【真实统计与其他区域隔离】G401先前已经明确可信成果可以同画师原位更新及整批次真实可靠证据同步，该规则决定的是数据真实… | 非义务 |  | 与 G401 的分工说明（本条只管视觉） |
| 441-11 | 441 | G-CAND-462 | G456固定三项和真实批次核算、G458三卡只读、G459等宽、G460同一行单位、G461居中、G457窄屏纵排均原样… | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-12 | 441 | G-CAND-462 | 不跨区域给G453最近一轮或G454来源、G455端口卡自动加高亮。 | 非义务 |  | 作用域隔离（不给最近一轮/来源/端口卡加高亮） |
| 441-13 | 441 | G-CAND-462 | 【历史禁重问及撤销】R176用户撤销G442—G445、取消PG164； | 非义务 |  | R176 撤销状态声明 |
| 441-14 | 441 | G-CAND-462 | R182 PG170因重复撤题禁重问且G428离开可见成果页清除通知的最新澄清保持。 | 非义务 |  | R182 口径保留声明（G428 缺口登记在 411-01） |
| 441-15 | 441 | G-CAND-462 | 不得恢复任何通知专项键盘适配。 | in | src/web/dashboard/BatchKpiCards.vue:63-83（watcher 逐卡比较 lastValues，只有 before!==value 的卡置 flash；高亮未结束不重启计时）；tests/e2e/dashboard/results-artist-groups.spec.js:157（384 后台刷新原位更新仍展开）；高亮路径见 results-artist-groups 三卡用例 |  |
| 441-16 | 441 | G-CAND-462 | G462不是通知倒计时动画，也不是点击交互或抓取进度图动画。 | 非义务 |  | 概念区分说明 |
| 441-17 | 441 | G-CAND-462 | 纯Grill阶段，不制作HTML、不修改、导入或运行源码。 | 非义务 |  | Grill 过程声明 |
| 442-01 | 442 | G-CAND-463 | 【PG183=B／G463：整批次顶部三卡纵向顺序】仅在S04独立「抓取成果」内页当前真实批次顶部G456的三张只读可信… | in | src/web/dashboard/KpiCard.vue:10-11（.kc__value 数值+单位在上，.kc__label 名称在下）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-02 | 442 | G-CAND-463 | 三项仍按G456原序①新收录图片页（页）②完整收录作品（个）③部分收录作品（个）。 | in | src/web/dashboard/BatchKpiCards.vue:7-13（三指标名称/顺序取 KPI_LABELS）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-03 | 442 | G-CAND-463 | 数字与单位仍按G460在同一行并成组显示，G461规定数值组和指标标题各自在卡内水平居中，宽窄屏都一致。 | in | src/web/dashboard/KpiCard.vue:28-31（数值与单位拼成同一文本组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-04 | 442 | G-CAND-463 | 此条只决定同一指标卡内的上下先后，不改变数值字号、图标、统计对象、真实数字或三卡的外部排列。 | 非义务 |  | 本轮决定范围声明（不改字号/统计/外部排列） |
| 442-05 | 442 | G-CAND-463 | 【未知和可信零的布局】若当前批次某张卡缺少可靠核算依据，原本的数值区域应完整显示「未知／待核实」或现行等义明确缺数状态，… | in | src/web/dashboard/KpiCard.vue:29（未知态不附单位、不以 0 代未知）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-06 | 442 | G-CAND-463 | 其下仍展示该指标已Locked的完整名称。 | in | src/web/dashboard/KpiCard.vue:10-11（.kc__value 数值+单位在上，.kc__label 名称在下）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-07 | 442 | G-CAND-463 | 真实可核实的0才按本卡合法单位显示「0 页」「0 个」，仍在名称上方。 | in | src/web/dashboard/KpiCard.vue:28-31（数值与单位拼成同一文本组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-08 | 442 | G-CAND-463 | 异常长数值或未知文字必须可读，不得在窄屏强制挤压； | in | src/web/dashboard/KpiCard.vue:51-61（长值 overflow-wrap + 窄屏 clamp 字号）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-09 | 442 | G-CAND-463 | 依G457可用空间响应式纵排。 | in | src/web/dashboard/KpiCard.vue:51-61（长值 overflow-wrap + 窄屏 clamp 字号）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-10 | 442 | G-CAND-463 | 【作用域不跨页面】G463仅适用于独立抓取成果当前整批次三张只读KPI卡，不把数字在上的样式传播给G337/G338/G… | 非义务 |  | 作用域排除（不传播到最近一轮/来源卡/端口卡） |
| 442-11 | 442 | G-CAND-463 | G452/G457/G458/G459/G460/G461/G462分别规定的卡数、间距分隔、只读、等宽、同行、居中和可… | in | src/web/dashboard/KpiCard.vue:10-11（.kc__value 数值+单位在上，.kc__label 名称在下）；tests/e2e/dashboard/results-artist-groups.spec.js:25（数值在上、名称在下、居中） |  |
| 442-12 | 442 | G-CAND-463 | R176/R182用户撤销纠错与DO_NOT_REASK不变。 | 非义务 |  | 历史撤销/禁重问保留声明 |
| 443-01 | 443 | G-CAND-464 | 【PG184=A／G464：可信整数千分位展示】仅独立S04「抓取成果」内页当前整批次顶部G456三张可信只读KPI卡的… | in | src/web/dashboard/format.js:1-12（formatCount 每三位加英文逗号，不做万/千缩写、不四舍五入）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-02 | 443 | G-CAND-464 | 不选PG184-B不分组的连续数字方案。 | 非义务 |  | 选项 B 的决策记录 |
| 443-03 | 443 | G-CAND-464 | 精确整数和单位不改变，G460数字单位同行且G461水平居中，G463数字+单位位于标题上方。 | in | src/web/dashboard/KpiCard.vue:28-31（只格式化显示字符串，底层整数不变）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-04 | 443 | G-CAND-464 | 假设数字仅用于排版说明，绝不是实际运行结果。 | 非义务 |  | 示例数字非真实结果的说明 |
| 443-05 | 443 | G-CAND-464 | 【只处理视觉格式，数据不变】千分位只用于呈现字符串，不得修改底层整数、真实抓取收录统计口径、去重数量、批次归属、汇总计算… | in | src/web/dashboard/KpiCard.vue:28-31（只格式化显示字符串，底层整数不变）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-06 | 443 | G-CAND-464 | 真实0显示「0 页」「0 个」，不足千位的整数按原整数直接显示； | in | src/web/dashboard/format.js:1-12（formatCount 每三位加英文逗号，不做万/千缩写、不四舍五入）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-07 | 443 | G-CAND-464 | 数字非常大也须尽量完整可读，必要时按既定G457响应式转为窄屏纵向展示，不为千分位自动裁剪关键位数。 | in | src/web/dashboard/KpiCard.vue:51-61（长值 overflow-wrap + 窄屏 clamp 字号，不裁位）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-08 | 443 | G-CAND-464 | 【未知、动画及作用域】没有可信数值时完整显示「未知／待核实」而非附带伪数字，绝不把未知写成0或伪造已收录； | in | src/web/dashboard/KpiCard.vue:29（未知显示未知，不写 0）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-09 | 443 | G-CAND-464 | 若确有可靠的新数值变化，依G462原位实时更新并仅变化的卡片轻微高亮150ms Ease-out，不因为加入千分位人为触… | in | src/web/dashboard/BatchKpiCards.vue:63-83（千分位不触发高亮，只有真实值变化才触发）；tests/unit/web/results-format.test.js（formatCount 千分位/非有限值）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 443-10 | 443 | G-CAND-464 | G422全项目未来新增动画统一150ms Ease-out不受影响。 | 非义务 |  | 跨规则引用（G422） |
| 443-11 | 443 | G-CAND-464 | G464仅本整批次三张KPI卡，不擅自强制修改最近一轮汇总、来源卡、端口卡、其他项目数字呈现。 | 非义务 |  | 作用域排除声明 |
| 443-12 | 443 | G-CAND-464 | R176撤销G442—G445/PG164取消与R182 PG170禁重问、G428可见性澄清继续生效。 | 非义务 |  | 历史撤销/禁重问保留声明 |
| 444-01 | 444 | G-CAND-465 | 【PG185=B／G465：当前批次总览标题不增加批次标识】仅S04独立「抓取成果」内页当前真实抓取批次的G355/G4… | in | src/web/dashboard/BatchKpiCards.vue:1-19（总览无标题行/无批次编号/无徽章，仅三卡 + 可选核实行）；tests/e2e/dashboard/results-artist-groups.spec.js:25（总览三卡、无批次编号） |  |
| 444-02 | 444 | G-CAND-465 | 明确不采用PG185-A额外显示批次ID的提案。 | 非义务 |  | 选项 A 未采用的决策记录 |
| 444-03 | 444 | G-CAND-465 | 此条只决定该顶部总览的额外标识是否展示，不新建数据、也不改动真实批次归属、后台标识和任何任务实际行为。 | 非义务 |  | 本轮决定范围声明 |
| 444-04 | 444 | G-CAND-465 | 【保留三卡与相关功能】G452三张卡相接无间距分隔线、G456固定「新收录图片页（页）」「完整收录作品（个）」「部分收录… | in | src/web/dashboard/BatchKpiCards.vue:120-139（三卡零间距、宽窄屏分隔线不变）；tests/e2e/dashboard/results-artist-groups.spec.js:25（总览三卡、无批次编号） |  |
| 444-05 | 444 | G-CAND-465 | G451总览随主页面自然滚走； | in | src/web/dashboard/ResultsPage.vue:18-56（总览之后仍是搜索/来源/提示/画师分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（总览三卡、无批次编号） |  |
| 444-06 | 444 | G-CAND-465 | 下方全部真实画师/来源详情、搜索和来源筛选仍完整保留。 | in | src/web/dashboard/ResultsPage.vue:18-56（总览之后仍是搜索/来源/提示/画师分组）；tests/e2e/dashboard/results-artist-groups.spec.js:25（总览三卡、无批次编号） |  |
| 444-07 | 444 | G-CAND-465 | 【跨区域与后发修正边界】本条**不禁止其他此前已Locked的软件合法页面/任务管理区域显示其真实批次标识**，不隐去后… | 非义务 |  | 跨区域边界声明（不禁止他处显示真实批次标识） |
| 444-08 | 444 | G-CAND-465 | 用户在同一批量请求中先发PG185=A/PG186=A，尚未正式完成G465/G466的Locked交接前明确后发改为P… | 非义务 |  | 同批后发改口的决策历史说明 |
| 444-09 | 444 | G-CAND-465 | R176 G442—G445撤销/PG164取消、R182 PG170重复撤题/G428离开可见成果页面即清除通知的用户… | 非义务 |  | 历史撤销/纠错保留声明 |
| 445-01 | 445 | G-CAND-466 | 【PG186=A／G466：有真实可信记录才显示最近核实时间】仅S04独立「抓取成果」页当前真实批次顶部G456三张只读… | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-02 | 445 | G-CAND-466 | 明确选择PG186-A，有可信记录时展示，不选PG186-B完全不显示。 | 非义务 |  | 选项 A 的决策记录 |
| 445-03 | 445 | G-CAND-466 | 【数据缺失与语义准确】若当前业务记录未提供可证实的核实时间，绝不根据抓取任务开始/结束、前端刷新或本机系统时钟猜出时间，… | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-04 | 445 | G-CAND-466 | 只要求可信时间才能展现具体时间； | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-05 | 445 | G-CAND-466 | 无可靠可展示核实时间时依后发G468=B整条辅助行隐藏且不留空位，不再就该空态重问。 | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-06 | 445 | G-CAND-466 | 若三项KPI各自的核实时间不相同，不能未经核实把某项核实时刻说成三项同时核实的整体时间； | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-07 | 445 | G-CAND-466 | 无可信核实时间时按G468隐藏整条辅助行； | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"：无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-08 | 445 | G-CAND-466 | 有证据时按G467用绝对日期和时分显示； | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，null 返回 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-09 | 445 | G-CAND-466 | 不同指标核实时间不一致时仍须坚持真实语义，不能伪造一个共同核实时间。 | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-10 | 445 | G-CAND-466 | 。 | 非义务 |  | 标点残片，无命题内容 |
| 445-11 | 445 | G-CAND-466 | 【仅展示、不创造业务逻辑】G401既定的画师和整批次真实可信证据原位更新规则与G462仅可信值/状态实际变化时高亮150… | in | src/web/dashboard/BatchKpiCards.vue:63-83（核实行显示不触发刷新/不高亮）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-12 | 445 | G-CAND-466 | G466不新增或改变后台数据采集、核实周期、计数、缓存、刷新或时间戳写入机制； | 非义务 |  | 不新增采集/刷新机制的声明 |
| 445-13 | 445 | G-CAND-466 | 不能用“显示最近核实时间”触发刷新、改变统计真实性状态或高亮。 | in | src/web/dashboard/BatchKpiCards.vue:63-83（核实行显示不触发刷新/不高亮）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-14 | 445 | G-CAND-466 | 顶部总览标题遵守同轮PG185=B/G465，不新增批次ID； | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-15 | 445 | G-CAND-466 | 三张卡既定无间隔、可信指标、单位/数字排版及不点击继续有效。 | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 445-16 | 445 | G-CAND-466 | G422全项目未来新过渡统一150ms Ease-out，仅当此辅助行未来确有合法过渡动画时适用，不自行添加动画。 | in | src/server/crawl/results.js:126（verifiedAt 取 repository.latestStatTakenAt(batchId) 的真实统计时刻，缺则 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（有可信时间显示辅助行，无则隐藏） |  |
| 446-01 | 446 | G-CAND-467 | 【PG187=A／G467：最近统计核实时间显示为绝对日期与时分】仅S04独立「抓取成果」页G355/G456三张当前整… | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，无相对时间）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-02 | 446 | G-CAND-467 | 此例纯为格式示意，不是任何真实核实时间。 | 非义务 |  | 示例时间非真实数据的说明 |
| 446-03 | 446 | G-CAND-467 | 明确选择PG187-A，不使用「12分钟前」等相对时间作为该行主要显示格式。 | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，无相对时间）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-04 | 446 | G-CAND-467 | 【真实时刻与时区】只可显示原始可信核实记录的实际时刻，并依据已有合法且可核实的时间信息和明确的展示时区正确转换； | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，无相对时间）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-05 | 446 | G-CAND-467 | 不得假定记录的时区、把UTC误当本地、按当前电脑时间编造、在不能确定时间或时区时展示虚假的精确年月日时分。 | in | src/server/crawl/results.js:126（时刻取真实统计记录 latestStatTakenAt，缺失为 null）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-06 | 446 | G-CAND-467 | 时分粒度为展示格式，不授权补造记录未具有的分钟精度。 | 非义务 |  | 时分粒度说明，无独立行为 |
| 446-07 | 446 | G-CAND-467 | 若现有数据不足以可信转换为该绝对时间，归为无可可信展示时间，按G468隐藏时间辅助行。 | in | src/web/dashboard/BatchKpiCards.vue:18（无可信时间整行不渲染）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-08 | 446 | G-CAND-467 | 【不扩展统计/业务】不新增时间采集、时间戳写入、后台周期刷新、相对时间定时器或数字轮播； | 非义务 |  | 不新增时间采集/刷新的声明 |
| 446-09 | 446 | G-CAND-467 | 不修改G401/G462可信KPI原位更新和150ms Ease-out变化卡高亮； | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，无相对时间）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-10 | 446 | G-CAND-467 | G465总览标题不额外显示批次编号。 | in | src/web/dashboard/format.js:14-25（formatVerifiedAt 输出 YYYY-MM-DD HH:mm，无相对时间）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-11 | 446 | G-CAND-467 | G466已规定三KPI统计时刻不一致不得把某一指标时刻冒充整个批次共同核实时刻，保持； | in | src/server/crawl/results.js:126（时刻取真实统计记录 latestStatTakenAt，缺失为 null）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 446-12 | 446 | G-CAND-467 | 仅对能够真实代表辅助行所述核实范围的时刻做绝对格式展示，不能伪造三项均核实。 | in | src/server/crawl/results.js:126（时刻取真实统计记录 latestStatTakenAt，缺失为 null）；tests/unit/web/results-format.test.js（formatVerifiedAt 格式与 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25 |  |
| 447-01 | 447 | G-CAND-468 | 【PG188=B／G468：缺少可信时间时隐藏整行】仅S04独立「抓取成果」页当前批次三张顶部只读KPI卡下方的G466… | in | src/web/dashboard/BatchKpiCards.vue:18（v-if="verifiedText"，无可信时间整行不渲染、不留高度）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-02 | 447 | G-CAND-468 | 明确选择PG188-B，不选PG188-A显示缺失文字。 | 非义务 |  | 选项 B 的决策记录 |
| 447-03 | 447 | G-CAND-468 | 【存在可信时间时仍显示】当确有可追溯且能准确解释的可信核实记录时，继续按G466显示一条轻量「最近核实：YYYY-MM-… | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-04 | 447 | G-CAND-468 | 没有共同可信的整组三指标核实时刻时，不得把其中单项核实时刻误作整体核实时间； | in | src/server/crawl/results.js:126（时间源缺失即 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-05 | 447 | G-CAND-468 | 只有真实可信可用于该行的记录才展示，否则隐藏。 | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-06 | 447 | G-CAND-468 | 不得虚构、推导伪时间、用任务运行时间/电脑当前时间/界面刷新时刻替代核实时刻，不主动新建后端字段或更新逻辑。 | in | src/server/crawl/results.js:126（时间源缺失即 null）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-07 | 447 | G-CAND-468 | 【显示状态与布局边界】隐藏的仅是最近核实辅助行，不删除三张KPI，不改变它们已有的准确统计、未知／待核实状态、数据真实性… | in | src/web/dashboard/BatchKpiCards.vue:13-17（隐藏辅助行不影响三卡渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-08 | 447 | G-CAND-468 | G452/G456—G465的三卡视觉和业务规则完全保留。 | in | src/web/dashboard/BatchKpiCards.vue:13-17（隐藏辅助行不影响三卡渲染）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-09 | 447 | G-CAND-468 | 若日后时间重新具备可信依据，可按G466重新显示； | in | src/web/dashboard/BatchKpiCards.vue:51-54（verifiedText 仅在 formatVerifiedAt 非 null 时生成）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-10 | 447 | G-CAND-468 | 显示/隐藏不是新增通知也不触发其他S04页面切换或抓取事件。 | in | src/web/dashboard/BatchKpiCards.vue:63-83（显示/隐藏不触发高亮或刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-11 | 447 | G-CAND-468 | G422只约束此后真正明确新增的过渡动画； | in | src/web/dashboard/BatchKpiCards.vue:63-83（显示/隐藏不触发高亮或刷新）；tests/e2e/dashboard/results-artist-groups.spec.js:25（无时间无辅助行、有则显示） |  |
| 447-12 | 447 | G-CAND-468 | 本轮不擅自添加动画。 | 非义务 |  | 本轮不添加动画的声明 |
| 448-01 | 448 | G-CAND-469 | 【PG189=B／G469：最近可信统计核实时间辅助行右对齐】仅S04独立「抓取成果」页当前真实批次顶部三张只读KPI卡… | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-02 | 448 | G-CAND-469 | 不选择PG189-A左对齐。 | 非义务 |  | 选项 A 未采用的决策记录 |
| 448-03 | 448 | G-CAND-469 | 右对齐的是一整组辅助文字及其若存在的现行合法小图标，不能把时间从三张卡下方移到卡内、顶部标题旁或其他地方，不能把三卡的内… | in | src/web/dashboard/BatchKpiCards.vue:18（辅助行独立于三卡之下）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-04 | 448 | G-CAND-469 | 【可信时间及空态全部继承】只使用真实、能追溯且时区有可靠依据的统计核实时间，采用G467绝对年月日与时分（YYYY-MM… | in | src/web/dashboard/format.js:14-25（绝对时间 YYYY-MM-DD HH:mm）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-05 | 448 | G-CAND-469 | 没有可合法显示的共同可信核实时间时依G468整行隐藏且不留空白，既不会留下空的右侧占位，也不会为了保持右对齐而制造假时间… | in | src/web/dashboard/BatchKpiCards.vue:51-54（无可信时间 → 整行不渲染，不留右侧空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-06 | 448 | G-CAND-469 | 仅对真实存在的文字应用排版规则。 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-07 | 448 | G-CAND-469 | 【不改数据和刷新】PG189只决定时间辅助行的左右对齐； | 非义务 |  | 本轮决定范围声明 |
| 448-08 | 448 | G-CAND-469 | 不得改变G355/G456三KPI的真实批次范围、G459宽屏等宽与G457窄屏纵排、G462可信数值变化时仅变化卡15… | in | src/web/dashboard/KpiCard.vue:37-43（三卡内容仍居中，未被右对齐影响）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-09 | 448 | G-CAND-469 | 不得创建后台核实时刻、修改获取/刷新/统计/动画计时机制。 | in | src/web/dashboard/BatchKpiCards.vue:51-54（无可信时间 → 整行不渲染，不留右侧空位）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-10 | 448 | G-CAND-469 | 文字窄屏须仍可完整阅读，不可为了右对齐而截掉真实年月日或使文本越界； | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified text-align:right、淡色、无专用分隔线）；tests/e2e/dashboard/results-artist-groups.spec.js:25（辅助行右对齐、三卡居中不变） |  |
| 448-11 | 448 | G-CAND-469 | 具体响应式空间适配如未Locked仍需后续独立审议。 | 非义务 |  | 明确未锁定项（响应式适配另议） |
| 449-01 | 449 | G-CAND-470 | 【PG190=A／G470：整批次顶部三KPI极长可信整数窄屏优先适度缩小数值字号】仅S04独立「抓取成果」页当前批次G… | in | src/web/dashboard/KpiCard.vue:58-61（.kc--narrow .kc__value font-size: clamp(13px,3.4vw,20px)，有下限适度缩小）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-02 | 449 | G-CAND-470 | 在G457已切换窄屏一列三行，且某项真实可信整数使用G464千分位后过长、无法完整放入该卡可用宽度时，**优先有下限地适… | in | src/web/dashboard/KpiCard.vue:58-61（.kc--narrow .kc__value font-size: clamp(13px,3.4vw,20px)，有下限适度缩小）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-03 | 449 | G-CAND-470 | 选择PG190-A，不采取PG190-B“坚持原字号并首先换行”作为首选解决方式。 | 非义务 |  | 选项 B 未作为首选的决策记录 |
| 449-04 | 449 | G-CAND-470 | 按实际内容需要调整，不将任意示例字体尺寸/缩小比例视为已Locked像素。 | in | src/web/dashboard/KpiCard.vue:58-61（.kc--narrow .kc__value font-size: clamp(13px,3.4vw,20px)，有下限适度缩小）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-05 | 449 | G-CAND-470 | 【数字必须完整与可读】任何字号调整都不得截断真实整数的任一位、隐藏逗号分组或单位、四舍五入、缩写为“万/亿”、用0取代未… | in | src/web/dashboard/KpiCard.vue:51-57（overflow-wrap:anywhere，极端值换行兜底，不截位/不藏逗号/不横向溢出）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-06 | 449 | G-CAND-470 | 适度缩小也必须保持有效可读性。 | in | src/web/dashboard/KpiCard.vue:58-61（.kc--narrow .kc__value font-size: clamp(13px,3.4vw,20px)，有下限适度缩小）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-07 | 449 | G-CAND-470 | 若遇极端值，在安全可读字号下仍不能单行显示，必须以完整准确可读为优先、允许必要的合法排版兜底（例如完整换行），不能继续无… | in | src/web/dashboard/KpiCard.vue:51-57（overflow-wrap:anywhere，极端值换行兜底，不截位/不藏逗号/不横向溢出）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-08 | 449 | G-CAND-470 | 此兜底不是选PG190-B作为首选，而是遵守无截断和可读性上位规则。 | in | src/web/dashboard/KpiCard.vue:51-57（overflow-wrap:anywhere，极端值换行兜底，不截位/不藏逗号/不横向溢出）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-09 | 449 | G-CAND-470 | 【其它布局和作用域不变】G460的数值单位“优先同行”、G461卡内居中、G463数值单位在上标题在下、G459宽屏三卡… | in | src/web/dashboard/BatchKpiCards.vue:133-139（窄屏一列三行）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-10 | 449 | G-CAND-470 | 缺可信数值仍完整显示“未知／待核实”，不因G470裁切状态文字，且不制造假数值。 | in | src/web/dashboard/KpiCard.vue:28-31（未知态完整显示未知，不裁切）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 449-11 | 449 | G-CAND-470 | 此规则不跨域改变G337/G453最近一轮汇总、G454 Y/P/D来源卡、G455独立端口卡或F17其它数值格式。 | 非义务 |  | 作用域排除声明 |
| 449-12 | 449 | G-CAND-470 | G462/G422的150ms Ease-out仅对已准许视觉效果生效，本轮不增加字号变化动画，不影响业务计数、数据获取… | in | src/web/dashboard/KpiCard.vue:58-61（.kc--narrow .kc__value font-size: clamp(13px,3.4vw,20px)，有下限适度缩小）；tests/e2e/dashboard/results-artist-groups.spec.js:25（窄屏长值不截断、不横向滚动） |  |
| 450-01 | 450 | G-CAND-471 | 【PG191=B／G471：同一卡片连续可信更新不重启尚未完成的150ms高亮】仅独立S04「抓取成果」页当前真实批次G… | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-02 | 450 | G-CAND-471 | 继续完成原本尚未结束的该次150ms高亮，**不在同一卡片上重新启动高亮，不延长原动画剩余时间或以第二次变化重新计时**… | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-03 | 450 | G-CAND-471 | 选择PG191-B，不选择PG191-A每次重触发； | 非义务 |  | 选项 B 的决策记录 |
| 450-04 | 450 | G-CAND-471 | 这里禁止延迟、合并、吞掉、排队等待或漏掉任何真实数据更新。 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-05 | 450 | G-CAND-471 | 【高亮完成后新的真实变化依然有效】G471仅规定既有高亮尚在进行的短暂时间窗口内，针对同一张卡后续真实变化的**视觉触发… | 非义务 |  | 抑制范围说明（仅窗口内视觉触发） |
| 450-06 | 450 | G-CAND-471 | 当原高亮自然完成后，下一次可信值/可信状态若再次实际变化，仍依据G462独立触发正常150ms Ease-out高亮。 | in | src/web/dashboard/BatchKpiCards.vue:76-79（150ms 到点熄灭后 timer 置 null，下一次变化可重新点亮）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-07 | 450 | G-CAND-471 | 对其他未处于高亮中的卡仍可因其真实变化分别高亮； | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-08 | 450 | G-CAND-471 | 不同KPI之间不互相抑制。 | in | src/web/dashboard/BatchKpiCards.vue:74-79（timer 已存在则 continue：窗口内再次变化只换值、不重启、不延长）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-09 | 450 | G-CAND-471 | 后台无新可信变化的重渲染、重复轮询与消息不能误触发新动画。 | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-10 | 450 | G-CAND-471 | 【与G422/G462业务边界完全隔离】每次实际合法变更必须按G401/G462和G456可信统计口径立即显示； | in | src/web/dashboard/BatchKpiCards.vue:68-72（先写 lastValues/最新值，再决定是否点亮，数据立即更新）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-11 | 450 | G-CAND-471 | G471只消除连续高亮的视觉重启动作，不修改时长150ms、Ease-out曲线、读数真实性、跨YID/PID/DID去… | in | src/web/dashboard/KpiCard.vue:46（150ms ease-out 背景过渡）；tests/e2e/dashboard/results-kpi.spec.js:96（441/450 窗口内连续更新不重启，实测熄灭 <200ms；只变卡才闪） |  |
| 450-12 | 450 | G-CAND-471 | 也不将任何其他页面的卡片、F17端口状态、G453最近一轮或G454来源卡默认添加/撤销动画； | 非义务 |  | 作用域排除声明 |
| 450-13 | 450 | G-CAND-471 | 不新增业务定时器、后台节流或数据缓冲。 | 非义务 |  | 不新增定时器/节流的声明 |
| 451-01 | 451 | G-CAND-472 | 【PG192=B／G472：最近可信核实时间辅助行不增加独立分隔线】仅独立S04「抓取成果」页当前真实批次顶部G456三… | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified 无 border-top，仅 padding + opacity）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 451-02 | 451 | G-CAND-472 | 当可信时间存在时，仅用G469已定的右对齐、较淡的辅助文字与已有合理间距区分主次。 | in | src/web/dashboard/BatchKpiCards.vue:141-146（.bkc__verified 无 border-top，仅 padding + opacity）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 451-03 | 451 | G-CAND-472 | 本条不擅定具体留白像素、不新增行高变化或额外动画。 | 非义务 |  | 不擅定留白像素/动画的声明 |
| 451-04 | 451 | G-CAND-472 | 【无可信时间时不留下线与空白】当现有资料无法证明一条可用于三KPI总览的真实核实时刻，继续严格按G468隐藏「最近核实」… | in | src/web/dashboard/BatchKpiCards.vue:18,51-54（无可信时间整行不渲染、不留空位）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 451-05 | 451 | G-CAND-472 | 存在可信记录时继续按G466/G467显示真实绝对格式YYYY-MM-DD HH:mm（有可靠时区依据，不能猜）、按G4… | in | src/web/dashboard/format.js:14-25（绝对时间 YYYY-MM-DD HH:mm）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 451-06 | 451 | G-CAND-472 | 不会用当前时间、界面刷新、某单项时间冒充整组共同核实时刻。 | 非义务 |  | 禁止伪造时间的说明 |
| 451-07 | 451 | G-CAND-472 | 【分隔线对象严格隔离】本条只取消在主KPI三卡区域与核实时间辅助行之间**新增**的横向分隔线，不取消G452/G459… | in | src/web/dashboard/BatchKpiCards.vue:128-139（宽屏两条竖线、窄屏两条横线仍保留）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 451-08 | 451 | G-CAND-472 | 不自动消除其他成果明细合法分隔线、卡片外边框或未决其他视觉样式。 | 非义务 |  | 不消除其他合法分隔线的声明 |
| 451-09 | 451 | G-CAND-472 | G465不新增批次编号、G458三卡只读、G461卡内居中、G462/G471高亮效果、G470可信长数值完整可读均不变… | in | src/web/dashboard/BatchKpiCards.vue:18（辅助行独立一行，与三卡之间无分隔元素）；tests/e2e/dashboard/results-kpi.spec.js:141（451 辅助行 borderTopWidth=0）、:157（447 无时间整行隐藏） |  |
| 452-01 | 452 | G-CAND-473 | 【PG193=A／G473：整批次三KPI组合共享一圈轻量外边框】仅S04独立「抓取成果」内页当前真实批次G355/G4… | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-02 | 452 | G-CAND-473 | 明确选择PG193-A，不采用PG193-B完全无组合外框方案。 | 非义务 |  | 选项 B 未采用的决策记录 |
| 452-03 | 452 | G-CAND-473 | **不得围绕三个指标各自再画独立外框**，也不得在卡间增加空隙。 | in | src/web/dashboard/BatchKpiCards.vue:196-202（.bkc__cell 无独立外框/无圆角，测试实测 border 0px、radius 0px）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-04 | 452 | G-CAND-473 | 共享外框只是整个组的外围视觉轮廓，卡片业务与语义仍分别独立。 | in | src/web/dashboard/BatchKpiCards.vue:14-17（三卡仍各自独立 KpiCard，仅视觉连续）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-05 | 452 | G-CAND-473 | 【与已有内部线/响应式形态合并但互不替代】宽屏继续G459的1:1:1等宽、G452零间隔、相邻卡之间两条内部竖线； | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡 gap:0，仅相邻 1px 内竖线）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-06 | 452 | G-CAND-473 | 窄屏继续G457每卡一整行、零间隔、两条内部横线。 | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡 gap:0，仅相邻 1px 内竖线）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-07 | 452 | G-CAND-473 | 联合外框在宽窄屏均包围全部三卡而不是分别包围每行，不自作主张设定具体圆角半径、边框色号或宽度等原本尚未Locked的细节… | 非义务 |  | 不擅定圆角/色号/宽度的声明 |
| 452-08 | 452 | G-CAND-473 | G474随后只决定两条**内部**线的1px粗细，不把该1px默认为共享外框宽度。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-09 | 452 | G-CAND-473 | 【严格不得跨作用域】G473外框不能包围G466-G469按可信记录有条件存在的「最近核实」时间辅助行，G472不新增的… | in | src/web/dashboard/BatchKpiCards.vue:116-122（.bkc__cards 承担 border/border-radius/overflow:hidden，仅含三 KPI）；src/web/dashboard/BatchKpiCards.vue:140-145（.bkc__verified 在 .bkc__cards 之外、无 border-top）；tests/e2e/dashboard/results-kpi.spec.js:216（cardsBorderTop=1px、sectionBorderTop=0px、verifiedTop≥cardsBottom-0.5、verifiedBorderTop=0px） | 原判 out（r8）：外框挂 section 把辅助行包进框内。整改 r8b 关闭：三条外框声明迁至 .bkc__cards，辅助行落框外；e2e :216 断言辅助行在外框之外且无分隔线 |
| 452-10 | 452 | G-CAND-473 | 不能把共享外框扩展到G453选中画师最近一轮三重点卡、G454 YID/PID/DID来源可展开三摘要卡，也不能替换G4… | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 452-11 | 452 | G-CAND-473 | 三项统计值、可信未知状态、原位更新及150ms高亮、无点击、源和任务业务均完全不变。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（.bkc 一圈共享外边框 border: 1px solid var(--kpi-outer) + 卡片圆角 + overflow:hidden）；tests/e2e/dashboard/results-kpi.spec.js:177（452/453/454/455 一圈 1px 外框、cell 无独立框） |  |
| 453-01 | 453 | G-CAND-474 | 【PG194=A／G474：三KPI内部两条线统一1px低对比】仅S04独立「抓取成果」内页当前整个真实批次G452/G… | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-02 | 453 | G-CAND-474 | 宽屏为卡一/卡二、卡二/卡三之间两条竖线； | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-03 | 453 | G-CAND-474 | 依G457切换窄屏一列三行时，变为对应两条横线。 | in | src/web/dashboard/BatchKpiCards.vue:136-139（窄屏同两条改横线，粗细不变）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-04 | 453 | G-CAND-474 | 宽窄屏的分隔线方向随已确定的排列改变，粗细和低对比特征保持一致。 | in | src/web/dashboard/BatchKpiCards.vue:136-139（窄屏同两条改横线，粗细不变）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-05 | 453 | G-CAND-474 | 【恰好两条内部线、零间距、不增加其他边界】G474只固定**内部两条**既有分隔线的粗细和低对比视觉，不额外制造其它分隔… | in | src/web/dashboard/BatchKpiCards.vue:120-123（gap:0，无卡间空白、无重复边框）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-06 | 453 | G-CAND-474 | G473已选共享组合外框，两条内部线与**共享外围一圈外框**属于不同边界； | 非义务 |  | 外框与内线的边界区分说明 |
| 453-07 | 453 | G-CAND-474 | 此条**不默默决定外框的像素宽度、颜色或圆角**。 | 非义务 |  | 不决定外框像素/颜色的声明 |
| 453-08 | 453 | G-CAND-474 | 【G472的时间行禁加线继续有效】G466-G469可信核实时间辅助行始终在三KPI组外的下方，有真实合法时间才右对齐显… | in | src/web/dashboard/BatchKpiCards.vue:141-146（辅助行无额外线）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-09 | 453 | G-CAND-474 | 按G472该辅助行与三卡组合之间**不绘制额外专用分隔线**。 | in | src/web/dashboard/BatchKpiCards.vue:141-146（辅助行无额外线）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 453-10 | 453 | G-CAND-474 | G474的1px仅存在于三KPI卡之间，不能误复活这条不存在的线，也不调整G453最近一轮、G454来源摘要或G455端… | in | src/web/dashboard/BatchKpiCards.vue:128-131（.bkc__cell + .bkc__cell border-left: var(--kpi-line) solid var(--dash-border)）；tests/e2e/dashboard/results-kpi.spec.js:203-209（内线 1px、颜色 #dadada 低对比） |  |
| 454-01 | 454 | G-CAND-475 | 【PG195=A／G475：当前批次三KPI共享外框沿用项目现有主题自适应卡片圆角】仅S04独立「抓取成果」页面当前真实… | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193（外角 6px）、:200-202（cell radius 0） |  |
| 454-02 | 454 | G-CAND-475 | 本轮**不建立新圆角像素半径、固定色码、影子或新组件**； | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193（外角 6px）、:200-202（cell radius 0） |  |
| 454-03 | 454 | G-CAND-475 | 取用项目既有设计规范中合法的卡片圆角，避免自创不同样式。 | 非义务 |  | 取用既有圆角的说明 |
| 454-04 | 454 | G-CAND-475 | 【只有整组外围四角为圆角】G452/G459/G457三卡间保持零间隔，G474只保留卡与卡之间**两条1px低对比内部… | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡零间距、两条 1px 内线，内线为直线不弯）；tests/e2e/dashboard/results-kpi.spec.js:192-193（外角 6px）、:200-202（cell radius 0） |  |
| 454-05 | 454 | G-CAND-475 | 宽屏三卡1:1:1且内部两竖线，窄屏三行且内部两横线； | in | src/web/dashboard/BatchKpiCards.vue:120-131（三卡零间距、两条 1px 内线，内线为直线不弯）；tests/e2e/dashboard/results-kpi.spec.js:192-193（外角 6px）、:200-202（cell radius 0） |  |
| 454-06 | 454 | G-CAND-475 | 整个连续三卡容器四个外角沿用圆角，卡内名称数值可信状态保持现行规则。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（border-radius: var(--dash-radius)，取 tokens.layout.radiusPx=6，仅整组四角）；tests/e2e/dashboard/results-kpi.spec.js:192-193（外角 6px）、:200-202（cell radius 0） |  |
| 454-07 | 454 | G-CAND-475 | 【不跨作用域】G475对G453画师最近一轮整轮三KPI、G454来源YID/PID/DID摘要卡和详情、G455端口监… | 非义务 |  | 作用域排除声明 |
| 454-08 | 454 | G-CAND-475 | G472明确禁止额外在可信核实时间行上方加分隔线，G473共享外框仅包围三KPI不包围下方时间行。 | in | src/web/dashboard/BatchKpiCards.vue:118（border-radius 落在 .bkc__cards 四外角）；src/web/dashboard/BatchKpiCards.vue:140-145（.bkc__verified 无 border-top，不加上分隔线）；tests/e2e/dashboard/results-kpi.spec.js:216（同一条边界断言） | 原判 out（r8）：与 452-09 同根因，辅助行被外框包住。整改 r8b 关闭：辅助行移出 .bkc__cards 且不增加上分隔线，e2e :216 覆盖 |
| 454-09 | 454 | G-CAND-475 | G263既有明暗主题体系继续适用。 | 非义务 |  | 明暗主题体系引用说明 |
| 455-01 | 455 | G-CAND-476 | 【PG196=B／G476：三KPI共享外框比内部两条1px线略明显】仅S04独立「抓取成果」当前真实批次G456顶部三… | in | src/web/dashboard/BatchKpiCards.vue:55-61（外框色 --kpi-outer 取 tokens.results.kpiOuterBorderDark/Light）；tests/e2e/dashboard/results-kpi.spec.js:210-212（外框色阶深于内线，外框更明显） |  |
| 455-02 | 455 | G-CAND-476 | 不是PG196-A外框与内线完全同色同强度。 | 非义务 |  | 选项 A 未采用的决策记录 |
| 455-03 | 455 | G-CAND-476 | 【明暗主题自适应，禁止固定色号/额外线条】共享外框和内部两线均遵循G263项目既有明暗主题与合法配色，深浅主题下保持可辨… | in | src/web/dashboard/BatchKpiCards.vue:55-61（外框色 --kpi-outer 取 tokens.results.kpiOuterBorderDark/Light）；tests/e2e/dashboard/results-kpi.spec.js:210-212（外框色阶深于内线，外框更明显） |  |
| 455-04 | 455 | G-CAND-476 | 本轮不硬编码固定RGB/Hex，不另造颜色设定，也不默默规定共享外框精确线宽。 | 非义务 |  | 不硬编码色号的声明 |
| 455-05 | 455 | G-CAND-476 | 保留G474两条内部线均1px低对比、G473外围**恰好一圈**，不得为每卡加独立外框、不得制造新的分隔线或卡间空白。 | in | src/web/dashboard/BatchKpiCards.vue:115-119（恰好一圈外框，无每卡独立框）；tests/e2e/dashboard/results-kpi.spec.js:210-212（外框色阶深于内线，外框更明显） |  |
| 455-06 | 455 | G-CAND-476 | 【保护其它UI与业务】G472禁止三KPI与最近可信核实时间辅助行之间额外分隔线继续有效，G466-G469真实核实时间… | in | src/web/dashboard/BatchKpiCards.vue:120-123（无卡间空白、无新增分隔线）；tests/e2e/dashboard/results-kpi.spec.js:210-212（外框色阶深于内线，外框更明显） |  |
| 455-07 | 455 | G-CAND-476 | 不影响G453最近一轮三卡、G454可展开YID/PID/DID来源摘要卡、G455端口独立卡或项目其他色彩。 | 非义务 |  | 作用域排除声明 |

## 机检汇总

```
ROWS=2052 / in=1055 / partial=0 / out=3 / 非义务=994
```

复算命令（脚本在 `D:/tmp/`，不入仓）：`node D:/tmp/r8-render.cjs` —— 该命令合并 `D:/tmp/r8-v*.cjs` 判定分片后重算上述四个数并重写本表；行数恒等于 `artifacts/B04/m5-seq-obligations.json` 的 `records.length`（2052）。
