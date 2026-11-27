# B04 M6 义务表逐行判定（r1 一审）

- 源表：`artifacts/B04/m6-obligations.md`（790 行）＋`artifacts/B04/m6-obligations-nong.md`（62 行），合计 852 行 / 88 seq。
- 判定口径：`in`＝该句义务已有可运行证据（代码位置＋用例/命令）；`partial`＝实现在场但缺该义务的可运行断言；`out`＝无实现或无运行证据；`非义务`＝过程/范围/版本/示例标记或纯背景，不含可执行产品约束。
- 一行一条，顺序与源表完全一致，无抽样、无合并。`非义务` 的理由写在「实跑断言」列。

| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |
|---|---|---|---|---|---|---|---|---|
| 133-01 | 133 | G-CAND-140 | 1/1 | 义务候选 | S04可访问完整可用的失败与恢复事件，包括发生时间、失败原因、累计次数、恢复结果/进程等原系统确实保留且可核实的信息； | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 133-02 | 133 | G-CAND-140 | 1/2 | 说明／背景 | 不把记录摘要代替合法的详细事件。 | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 133-03 | 133 | G-CAND-140 | 1/3 | 义务候选 | 原定事件/摘要保留期限不改（原版界面说明流水30天，未恢复摘要长期保留）； | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 133-04 | 133 | G-CAND-140 | 1/4 | 说明／背景 | 不将恢复步骤成功误解释为整个画师抓取完成。 | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 133-05 | 133 | G-CAND-140 | 1/5 | 说明／背景 | 现行F13负责错误处理及用户审核入口； | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 133-06 | 133 | G-CAND-140 | 1/6 | 义务候选 | 本规则不创建独立错误日志/技术诊断页面（S11），不自动触发重试或改变任务。 | in | src/server/crawl/task-view.js:28,110-129；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132「133/244/249/262/299/313/321/326 详情只读投影」 |
| 135-01 | 135 | G-CAND-142 | 1/1 | 义务候选 | 用户明确选择 Y01=C：S04对应画师的可信任务详情直接显示Yande.re来源当前是否遍历结束/未结束/未知、实际已保存的Y游标（检索作品ID位置，并非作品数或下载数）以及本轮依据原有合法抓取状态冻结的Y来源检索边界； | in | src/server/crawl/task-view.js:110-129（cursor/boundary 字段；无事实→null） | tests/integration/crawl/task-routes.test.js:132（135：cursor/boundary=null 断言） |
| 135-02 | 135 | G-CAND-142 | 1/2 | 义务候选 | 不得凭游标差值计算数量、伪造抓取完成、从原已取消的手动新一轮查新按钮引入新操作，或因该项修改底层数据和任务。 | in | src/server/crawl/task-view.js:110-129（cursor/boundary 字段；无事实→null） | tests/integration/crawl/task-routes.test.js:132（135：cursor/boundary=null 断言） |
| 135-03 | 135 | G-CAND-142 | 1/3 | 义务候选 | 仅规定可查看的内容，不决定UI布局/分页或行动按钮； | 非义务 | — | 非义务：含「未决声明」，无产品可执行约束 |
| 135-04 | 135 | G-CAND-142 | 1/4 | 说明／背景 | 沿用S04/S14、G130、G139、S09等后发Locked，运行未验收。 | in | src/server/crawl/task-view.js:110-129（cursor/boundary 字段；无事实→null） | tests/integration/crawl/task-routes.test.js:132（135：cursor/boundary=null 断言） |
| 136-01 | 136 | G-CAND-143 | 1/1 | 义务候选 | 用户明确选择 Y02=C：新版本须在S04该画师Y来源的任务详情中分别提供本轮真实检查过的Y来源作品记录数量，以及经现行合法筛选与准入规则处理后最终计入保留口径的作品记录数量； | in | src/server/crawl/task-view.js:113；src/server/crawl/counters.js:14 | tests/integration/crawl/task-routes.test.js:132（136：checked=1）；tests/unit/crawl/counters.test.js:52 |
| 136-02 | 136 | G-CAND-143 | 1/2 | 义务候选 | 两者相互独立，不能用Y游标ID大小/差值、请求次数、候选列表位置、下载次数、图片页数、缓存命中数或不可靠估算填充。 | in | src/server/crawl/task-view.js:113；src/server/crawl/counters.js:14 | tests/integration/crawl/task-routes.test.js:132（136：checked=1）；tests/unit/crawl/counters.test.js:52 |
| 136-03 | 136 | G-CAND-143 | 1/3 | 义务候选 | 原版源码没有能直接无损替代这两项的完整现成计数，因此这是新增统计需求，未实现、未测试。 | 非义务 | — | 非义务：含「未实现未测试声明」，无产品可执行约束 |
| 136-04 | 136 | G-CAND-143 | 1/4 | 义务候选 | 去重计数单位、已保留状态口径、跨页面和重试/中断恢复累计方式、同一作品跨源归并、历史数据不可重算时的未知状态均需后续专项核定和验收； | in | src/server/crawl/task-view.js:113；src/server/crawl/counters.js:14 | tests/integration/crawl/task-routes.test.js:132（136：checked=1）；tests/unit/crawl/counters.test.js:52 |
| 136-05 | 136 | G-CAND-143 | 1/5 | 义务候选 | 没有可靠数据就显示未知/未提供，不擅定具体算法。 | in | src/server/crawl/task-view.js:113；src/server/crawl/counters.js:14 | tests/integration/crawl/task-routes.test.js:132（136：checked=1）；tests/unit/crawl/counters.test.js:52 |
| 136-06 | 136 | G-CAND-143 | 1/6 | 义务候选 | 不得因此改动现行抓取、过滤、归并、发布、恢复或人工核对决策； | in | src/server/crawl/task-view.js:113；src/server/crawl/counters.js:14 | tests/integration/crawl/task-routes.test.js:132（136：checked=1）；tests/unit/crawl/counters.test.js:52 |
| 136-07 | 136 | G-CAND-143 | 1/7 | 义务候选 | 不把本轮选择当作许可开始编码。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 137-01 | 137 | G-CAND-144 | 1/1 | 义务候选 | 用户明确选择P01=B：在S04相应画师/同一可信任务详情直接显示Pixiv候选作品ID列表的已处理位置（原p_index/p_processed）、候选总数（已取得候选ID列表时原p_candidates）和P来源遍历结束/未结束/未知状态（原p_done与可信快照）； | in | src/server/crawl/task-view.js:117-119（candidates/processed/done） | tests/integration/crawl/task-routes.test.js:132（三字段=null） |
| 137-02 | 137 | G-CAND-144 | 1/2 | 义务候选 | 可仅在候选总数已知且非零并且计数相容时显示候选进度百分比，不能把未知当0、把已处理候选ID当作实际成功读取详情/最终通过筛选/图片页数/原图下载数，不能把p_done混作整个任务所有缓冲/归并完成。 | in | src/server/crawl/task-view.js:117-119（candidates/processed/done） | tests/integration/crawl/task-routes.test.js:132（三字段=null） |
| 137-03 | 137 | G-CAND-144 | 1/3 | 义务候选 | 属于原版已有字段的需求展示，未开发未运行验收。 | 非义务 | — | 非义务：含「未开发声明」，无产品可执行约束 |
| 137-04 | 137 | G-CAND-144 | 1/4 | 义务候选 | 仅决定信息，任务列表仍遵守G139基础字段，G130精准直达及S04/S14有效； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 137-05 | 137 | G-CAND-144 | 1/5 | 说明／背景 | 布局和展示刷新方式未决定。 | 非义务 | — | 非义务：含「未决声明」，无产品可执行约束 |
| 138-01 | 138 | G-CAND-145 | 1/1 | 义务候选 | 用户明确选择P02=C：在S04对应可信画师/任务的Pixiv候选处理进度之外，额外分别提供本轮成功取得并验证有效详情的作品数量和通过现行合法筛选/准入规则最终合格的Pixiv作品数量； | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 138-02 | 138 | G-CAND-145 | 1/2 | 说明／背景 | 与已处理候选ID位置/候选总数、图片页数、实际展示、正式下载数量等严格分开，不以旧代码的p_index、p_ids长度、HTTP计数或缓存命中硬推算。 | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 138-03 | 138 | G-CAND-145 | 1/3 | 义务候选 | 原版没有可直接等价且可靠复用的这两项完整独立计数； | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 138-04 | 138 | G-CAND-145 | 1/4 | 义务候选 | 是未来新统计需求，当前未实现、未测试。 | 非义务 | — | 非义务：含「未实现未测试声明」，无产品可执行约束 |
| 138-05 | 138 | G-CAND-145 | 1/5 | 义务候选 | '取得有效详情'在本地已可核实的缓存/已有作品是否计入、最终合格的判定时点与范围、重复候选/多UID/跨来源归并、失败重试恢复后的计数及历史数据可追溯性须按有效后发规则核对； | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 138-06 | 138 | G-CAND-145 | 1/6 | 说明／背景 | 多页作品有效详情成功口径由D001确定； | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 138-07 | 138 | G-CAND-145 | 1/7 | 义务候选 | 不能默许自动修改抓取、人工确认、过滤、发布、恢复逻辑或启动开发，无法可靠得数时展示未知。 | in | src/server/crawl/task-view.js:96-97；src/server/crawl/counters.js:33 | tests/unit/crawl/counters.test.js:78；tests/integration/crawl/task-routes.test.js:132 |
| 139-01 | 139 | G-CAND-146 | 1/1 | 义务候选 | 用户明确选择P03=C：S04对应同一可信画师/任务详情中的Pixiv来源聚合状态直接说明可用(ok)、待确认(pending)、全404(all_404)、无UID(no_uid)或实际未知，并在已有可核实数据允许时显示导致状态的具体原因、证据类型/来源与最近核对时间； | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 139-02 | 139 | G-CAND-146 | 1/2 | 义务候选 | 无法证实的原因、证据或时间显示未知或不提供。 | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 139-03 | 139 | G-CAND-146 | 1/3 | 义务候选 | 区分Pixiv作品列表/profile/all接口的HTTP404/负缓存、艺术作品404与账号主页经独立保守核对的证据：原版_profile resolver的dead/all_404仅表明列表接口404观察，绝不等于账号已永久注销或画师身份已被确认无效。 | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 139-04 | 139 | G-CAND-146 | 1/4 | 义务候选 | 不得为了显示仪表盘信息而额外联网/主动探测，不恢复S10-1独立统计页、S11独立诊断页、S09手动查新，不取消已有来源和UID处理规则。 | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 139-05 | 139 | G-CAND-146 | 1/5 | 义务候选 | 逐UID可信状态类别与候选计数边界分别按G-CAND-148、G-CAND-149执行； | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 139-06 | 139 | G-CAND-146 | 1/6 | 说明／背景 | 未被有效规则明确的局部布局细节不由本条规定。 | in | src/server/crawl/task-view.js:120（aggregateState） | tests/integration/crawl/task-routes.test.js:132（aggregateState=unknown） |
| 140-01 | 140 | G-CAND-147 | 1/1 | 义务候选 | 用户明确选择P04=C：S04中说明已记录Pixiv来源聚合状态对当前P来源处理的真实影响，分别显示Y来源独立实际状态，并依据原有真实任务/故障与人工审核规则解释是自动等待/恢复还是需要经F13现有通知审核路径处理； | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-02 | 140 | G-CAND-147 | 1/2 | 义务候选 | 不能以P异常推广为整个画师或Y来源失败，不得宣称某个动作必定执行或猜测账号注销，不得创建未授权人工确认入口、主动重试/探测按钮或新抓取动作。 | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-03 | 140 | G-CAND-147 | 1/3 | 义务候选 | 只有既有可核实数据支撑时说明具体处置； | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-04 | 140 | G-CAND-147 | 1/4 | 说明／背景 | 未知明确未知。 | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-05 | 140 | G-CAND-147 | 1/5 | 说明／背景 | S04/S14/G130、S10-2/F13、S09及所有更晚Locked继续有效。 | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-06 | 140 | G-CAND-147 | 1/6 | 说明／背景 | 逐UID状态和候选计数边界按G-CAND-148、G-CAND-149执行； | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 140-07 | 140 | G-CAND-147 | 1/7 | 说明／背景 | 其他未被有效规则决定的展示细节不由本条补定。 | in | src/server/crawl/task-view.js:120-128（hasAnomaly 按来源） | tests/integration/crawl/task-routes.test.js:132（P 来源 hasAnomaly=true） |
| 141-01 | 141 | G-CAND-148 | 1/1 | 义务候选 | 用户明确选择U02=A：在S04对应画师逐UID状态中仅直接提供每个UID的作品列表接口可用(active)、列表404(dead)、待确认(pending)等可信状态。 | in | src/server/crawl/task-view.js:124（uidStates） | tests/integration/crawl/task-routes.test.js:132（uidStates=[]） |
| 141-02 | 141 | G-CAND-148 | 1/2 | 义务候选 | 只显示实际可验证状态，列表接口404绝不等于账号已注销； | in | src/server/crawl/task-view.js:124（uidStates） | tests/integration/crawl/task-routes.test.js:132（uidStates=[]） |
| 141-03 | 141 | G-CAND-148 | 1/3 | 说明／背景 | 不额外在该UID状态位置常显错误时间、缓存出处及下次重试时点。 | in | src/server/crawl/task-view.js:124（uidStates） | tests/integration/crawl/task-routes.test.js:132（uidStates=[]） |
| 141-04 | 141 | G-CAND-148 | 1/4 | 义务候选 | P03=C画师聚合状态的证据/原因/时间仍保留，不能被U02=A倒推删除。 | in | src/server/crawl/task-view.js:124（uidStates） | tests/integration/crawl/task-routes.test.js:132（uidStates=[]） |
| 141-05 | 141 | G-CAND-148 | 1/5 | 说明／背景 | 无运行、纯Grill。 | 非义务 | — | 非义务：含「过程标记」，无产品可执行约束 |
| 142-01 | 142 | G-CAND-149 | 1/1 | 义务候选 | 用户明确选择U03=A：不为每个Pixiv UID增加单独候选作品数量、重叠数或跨UID去重计数显示； | in | src/server/crawl/task-view.js:124 | tests/integration/crawl/task-routes.test.js:132（不新增逐 UID 候选数） |
| 142-02 | 142 | G-CAND-149 | 1/2 | 义务候选 | 既有逐UID访问状态和P01/P02锁定的画师整体Pixiv候选进度/新增结果指标仍保留。 | in | src/server/crawl/task-view.js:124 | tests/integration/crawl/task-routes.test.js:132（不新增逐 UID 候选数） |
| 142-03 | 142 | G-CAND-149 | 1/3 | 义务候选 | 不能误删底层已有作品数据或身份关联记录。 | in | src/server/crawl/task-view.js:124 | tests/integration/crawl/task-routes.test.js:132（不新增逐 UID 候选数） |
| 142-04 | 142 | G-CAND-149 | 1/4 | 说明／背景 | 无运行、纯Grill。 | 非义务 | — | 非义务：含「过程标记」，无产品可执行约束 |
| 197-01 | 197 | G-CAND-205 | 1/1 | 义务候选 | D-C01=A：S04单画师同一可信任务/本轮Y来源“实际检查作品数”，统计本轮确已检查的不同Y作品ID数量； | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 197-02 | 197 | G-CAND-205 | 1/2 | 义务候选 | 同一Y作品ID因重试、恢复或再次遇到只计1，不以请求次数、候选位置、游标差值、图片张数或下载次数代替。 | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 197-03 | 197 | G-CAND-205 | 1/3 | 义务候选 | 只有可可靠识别本轮检查记录时才计； | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 197-04 | 197 | G-CAND-205 | 1/4 | 义务候选 | 同一可信抓取批次内跨重启续跑和结束批次不得混计，依G-CAND-260按真实作品/页身份去重； | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 197-05 | 197 | G-CAND-205 | 1/5 | 义务候选 | 若无法可靠识别同一批次或需历史回填、跨不同任务轮次归并的具体证据不足，仍应标注未知并保留待核实边界，不得跨批次擅自累计。 | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 197-06 | 197 | G-CAND-205 | 1/6 | 义务候选 | 保持G143 Y02=C两项统计独立，未授权改抓取流程。 | in | src/server/crawl/counters.js:14 checkedStat | tests/unit/crawl/counters.test.js:21/30/39 |
| 198-01 | 198 | G-CAND-206 | 1/1 | 义务候选 | D-C02=B：S04 Y“筛选后保留作品数”以经过现有合法筛选、准入和跨来源去重/归并后本轮实际新增的不同作品为准，来源自身初步符合但实际上先前已经入库的作品不算本轮新增。 | in | src/server/crawl/counters.js:22 retainedCount | tests/unit/crawl/counters.test.js:52/68 |
| 198-02 | 198 | G-CAND-206 | 1/2 | 义务候选 | 不得将Y初筛合格数、网络请求数或下载张数称作最终保留； | in | src/server/crawl/counters.js:22 retainedCount | tests/unit/crawl/counters.test.js:52/68 |
| 198-03 | 198 | G-CAND-206 | 1/3 | 义务候选 | 不同来源怎样确定作品一一对应、部分结果及恢复持久化未由本题发明算法，保留已有规则，无法确认时显示未知。 | in | src/server/crawl/counters.js:22 retainedCount | tests/unit/crawl/counters.test.js:52/68 |
| 198-04 | 198 | G-CAND-206 | 1/4 | 义务候选 | 此为对G143最终保留口径的后发细化，不改变抓取/去重。 | in | src/server/crawl/counters.js:22 retainedCount | tests/unit/crawl/counters.test.js:52/68 |
| 199-01 | 199 | G-CAND-207 | 1/1 | 义务候选 | D-C03=A：S04 P“成功取得有效详情的作品数”只统计本轮实际向Pixiv联网取得并经现有规则验证为有效的作品详情记录； | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 199-02 | 199 | G-CAND-207 | 1/2 | 义务候选 | 之前已保存的可靠详情在本轮被复用但未重新联网取得，不计入这一新增指标。 | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 199-03 | 199 | G-CAND-207 | 1/3 | 义务候选 | 一次PID请求重试成功只应计为一个不同PID作品详情，不以网络尝试次数、PID所含图片页数、封面、图片下载成功数或候选游标代替。 | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 199-04 | 199 | G-CAND-207 | 1/4 | 义务候选 | 若部分必需图片页元数据缺失，按D001不计入本轮成功取得有效详情作品数； | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 199-05 | 199 | G-CAND-207 | 1/5 | 义务候选 | 全部必需页面元数据完整且本轮联网有效才计入。 | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 199-06 | 199 | G-CAND-207 | 1/6 | 义务候选 | 与G145 P02=C一致，缓存是否可用于实际处理遵守原有有效缓存规则，不能因统计口径排除合法缓存。 | out | — | out：无实现/无运行证据；无；本批 r5 删除冒充用例（artifacts/B04/m2-remediation-r5.md） |
| 200-01 | 200 | G-CAND-208 | 1/1 | 说明／背景 | D-C04=B：S04 P“最终合格作品数”统计经过既有合法P来源筛选、准入和跨来源归并后，本轮实际新增的不同作品，而非P来源初筛合格候选PID总数或图片文件数。 | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-02 | 200 | G-CAND-208 | 1/2 | 说明／背景 | 已有其他来源完整收录的对应作品不作为本轮新增作品； | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-03 | 200 | G-CAND-208 | 1/3 | 义务候选 | 不得因一个PID含多页而默认把一个PID当成一张图片。 | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-04 | 200 | G-CAND-208 | 1/4 | 义务候选 | 已有GM-029/030/298明确多页PID各图片页独立瀑布流卡片及下载状态； | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-05 | 200 | G-CAND-208 | 1/5 | 说明／背景 | 新增PID与新增图片页分别统计依G209—G212，完整/部分PID归类按G213/G214； | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-06 | 200 | G-CAND-208 | 1/6 | 说明／背景 | 页面级准入、失败与去重仍依原有效规则，不因分类改变而放宽。 | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-07 | 200 | G-CAND-208 | 1/7 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 200-08 | 200 | G-CAND-208 | 1/8 | 义务候选 | 此项只为G145 P02=C最终合格作品的“最终跨来源归并后新增”范围定界； | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 200-09 | 200 | G-CAND-208 | 1/9 | 义务候选 | 数不可可靠取得时显示未知。 | in | src/server/crawl/counters.js:22 | tests/unit/crawl/counters.test.js:78 |
| 201-01 | 201 | G-CAND-209 | 1/1 | 义务候选 | MP01=B：S04中Pixiv新增成果同时明确显示作品PID数量和图片页数，计量单位分开标注。 | in | src/web/dashboard/labels.js:228；src/web/dashboard/TaskLastRound.vue | tests/integration/crawl/task-routes.test.js:132（lastRound.sources/newPages）；tests/unit/web/task-state.test.js:163 |
| 201-02 | 201 | G-CAND-209 | 1/2 | 义务候选 | 一个PID含p0—pN各独立图片页，新增PID与新增图片张数不能相互替代，任何失败、待确认、仅缓存或先前已收录的图片页都不得冒充本轮新增成功图片。 | in | src/web/dashboard/labels.js:228；src/web/dashboard/TaskLastRound.vue | tests/integration/crawl/task-routes.test.js:132（lastRound.sources/newPages）；tests/unit/web/task-state.test.js:163 |
| 201-03 | 201 | G-CAND-209 | 1/3 | 说明／背景 | 示例单PID五页，p0/p1已收录、p2/p3本轮经现有合法准入和去重后真实新增、p4失败，则真实新增图片为2张，不是1张或5张。 | in | src/web/dashboard/labels.js:228；src/web/dashboard/TaskLastRound.vue | tests/integration/crawl/task-routes.test.js:132（lastRound.sources/newPages）；tests/unit/web/task-state.test.js:163 |
| 201-04 | 201 | G-CAND-209 | 1/4 | 义务候选 | 保持GM-029/030/298各页独立瀑布流卡片、排序及下载，D-C04=B既有作品归并和G208口径仅由MP02进一步细化显示； | in | src/web/dashboard/labels.js:228；src/web/dashboard/TaskLastRound.vue | tests/integration/crawl/task-routes.test.js:132（lastRound.sources/newPages）；tests/unit/web/task-state.test.js:163 |
| 201-05 | 201 | G-CAND-209 | 1/5 | 义务候选 | 不创建下载或匹配新算法，无法准确得知时显示未知。 | in | src/web/dashboard/labels.js:228；src/web/dashboard/TaskLastRound.vue | tests/integration/crawl/task-routes.test.js:132（lastRound.sources/newPages）；tests/unit/web/task-state.test.js:163 |
| 202-01 | 202 | G-CAND-210 | 1/1 | 义务候选 | MP02=C：S04在PID级新增统计中分别列出“完整新增PID”和“部分新增PID”两个独立计数，且可与MP01=B“本轮新增图片张数”对照。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-02 | 202 | G-CAND-210 | 1/2 | 义务候选 | 例：同PID五张中p0/p1已收录、p2/p3本轮真实新增、p4失败，该PID归“部分新增PID=1”，不得算“完整新增PID=1”； | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-03 | 202 | G-CAND-210 | 1/3 | 义务候选 | 本轮新增图片只算2张。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-04 | 202 | G-CAND-210 | 1/4 | 义务候选 | 不得因某一页成功就将所有页状态统一为完成，也不得因其他页失败抹除已真实新增的页； | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-05 | 202 | G-CAND-210 | 1/5 | 说明／背景 | 按GM-029/030/298逐页管理和合法准入/跨源归并。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-06 | 202 | G-CAND-210 | 1/6 | 义务候选 | 完整与部分新增PID依G213/G214分类并分别显示，既有逐页准入不变。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-07 | 202 | G-CAND-210 | 1/7 | 说明／背景 | ； | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 202-08 | 202 | G-CAND-210 | 1/8 | 义务候选 | 总新增PID数字怎样汇总两类也待明确，不能偷偷改原G208的计量语义。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 202-09 | 202 | G-CAND-210 | 1/9 | 义务候选 | 此项只定义指标展示与分类，不改抓取、下载、相似度或页面交互逻辑。 | in | src/server/crawl/settlement.js:51 classifyPidPages；src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120/131/141 |
| 203-01 | 203 | G-CAND-211 | 1/1 | 义务候选 | MP03=C：对本轮实际联网取得的Pixiv多页PID，在已可靠获得并验证PID必要基本信息、但部分图片页必要信息缺失的情况下，S04区分展示“本轮成功取得有效PID基本详情”与“该PID图片页必要信息完成程度/完整情况”； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-02 | 203 | G-CAND-211 | 1/2 | 义务候选 | 例如已验证PID基本详情且确定共有5页，只有4页获得必要信息，必须能表达“基本PID详情成功1个； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-03 | 203 | G-CAND-211 | 1/3 | 义务候选 | 图片页信息完整4/5”，剩余1页为缺失/未知，不得写成5/5，也不得误称所有图片页完整取得。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-04 | 203 | G-CAND-211 | 1/4 | 义务候选 | 与G207 D-C03=A的“仅本轮真实联网成功并验证的PID详情才计入，不将纯复用缓存算新取得”严格一致； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-05 | 203 | G-CAND-211 | 1/5 | 义务候选 | 这里明确的是PID基本详情和逐页信息的分开展示，并不修改既有何为必要字段/有效验证/候选下载或重试的规则。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-06 | 203 | G-CAND-211 | 1/6 | 义务候选 | 无法可靠获知页总数及分子时明确未知，不虚构页数。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 203-07 | 203 | G-CAND-211 | 1/7 | 义务候选 | 一个PID仍只计一个基本详情。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109/120 |
| 204-01 | 204 | G-CAND-212 | 1/1 | 义务候选 | MP04=B：同一Pixiv PID多个图片页经过现有合法逐页筛选与跨来源匹配时，S04直接分项显示真实“新增图片张数”“已重复图片张数”“待确认/未知图片张数”，不只显示新增、不将其余分类藏在二次展开里。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120（三项互斥） |
| 204-02 | 204 | G-CAND-212 | 1/2 | 义务候选 | 示例五页：p0/p1经原规则已确认与Y来源收录图片重复，p2/p3确实本轮新增，p4尚未可靠确认→显示新增2张、已重复2张、待确认1张。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120（三项互斥） |
| 204-03 | 204 | G-CAND-212 | 1/3 | 义务候选 | 三项须互斥，以可信页身份及现有去重证据为准，未知不得计入新增或重复； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120（三项互斥） |
| 204-04 | 204 | G-CAND-212 | 1/4 | 义务候选 | 并保留每页独立瀑布流卡片、下载、原有重试/异常记录。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120（三项互斥） |
| 204-05 | 204 | G-CAND-212 | 1/5 | 义务候选 | 此决定只是展示统计口径，不制定新的跨源相似度、图片匹配或自动合并算法。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:120（三项互斥） |
| 205-01 | 205 | G-CAND-213 | 1/1 | 说明／背景 | MP05=B：对G210 MP02=C的“完整新增PID/部分新增PID”两类，后发明确**完整状态按本轮处理结束时，该PID所有依据既有规则应收录的图片页是否已经完整齐全**判定； | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-02 | 205 | G-CAND-213 | 1/2 | 义务候选 | 不要求所有页必须都是本轮新下载/新收录。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-03 | 205 | G-CAND-213 | 1/3 | 说明／背景 | 例如五页中p0/p1以前已收录，p2/p3/p4本轮真实新增且无缺失/失败/待确认页→完整新增PID=1、部分新增PID=0、本轮新增图片=3张； | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-04 | 205 | G-CAND-213 | 1/4 | 说明／背景 | 旧有页绝不冒充本轮新增图片。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-05 | 205 | G-CAND-213 | 1/5 | 说明／背景 | 五页中以前收录2、新增2、余1失败→完整新增PID=0、部分新增PID=1、本轮新增图片=2张，与G210一致。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-06 | 205 | G-CAND-213 | 1/6 | 义务候选 | 需至少有一页/一项作品在本轮真实新增且经现行跨源归并可识别，才归本轮“新增PID”统计； | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-07 | 205 | G-CAND-213 | 1/7 | 说明／背景 | 完全没有新增的旧PID即使全页齐全，也不算本轮新增。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-08 | 205 | G-CAND-213 | 1/8 | 义务候选 | 无法核实全部应收录页齐全时不得宣称完整。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 205-09 | 205 | G-CAND-213 | 1/9 | 义务候选 | 此项仅澄清完整/部分归类，保持G208按本轮真正新增且去重后的作品口径； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 205-10 | 205 | G-CAND-213 | 1/10 | 说明／背景 | 不改变筛选、下载、去重或页面状态。 | in | src/server/crawl/settlement.js:24/51 | tests/unit/crawl/counters.test.js:91/101/109/151/161 |
| 206-01 | 206 | G-CAND-214 | 1/1 | 义务候选 | MP06=A：S04 Pixiv 多页PID新增统计主界面同时显示“完整新增PID”“部分新增PID”“新增PID合计”“本轮新增图片张数”四项，四项单位与含义明确区别； | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 206-02 | 206 | G-CAND-214 | 1/2 | 义务候选 | 合计为本轮经既有准入和跨来源归并后实际新增的不同PID集合的完整数+部分数，不得以图片页数、请求数、缓存命中或下载文件数替代。 | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 206-03 | 206 | G-CAND-214 | 1/3 | 说明／背景 | 示例完整新增PID3、部分新增PID2 → 新增PID合计5，同时本轮真实新收录有效图片页16张。 | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 206-04 | 206 | G-CAND-214 | 1/4 | 义务候选 | 只统计真实已收录的抓取/入库成果； | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 206-05 | 206 | G-CAND-214 | 1/5 | 义务候选 | 作品抓取与文件下载独立，下载结果不得作为上述指标计入条件。 | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 206-06 | 206 | G-CAND-214 | 1/6 | 义务候选 | 任何不可可靠求得值标记未知而不编造。 | in | src/web/dashboard/labels.js:228；src/server/crawl/task-view.js:131-152 | tests/integration/crawl/task-routes.test.js:132（summary.kpis/rows） |
| 207-01 | 207 | G-CAND-215 | 1/1 | 义务候选 | MP08=C：对同一Pixiv多页PID，分别保留各抓取轮次的真实历史统计快照（每轮实际新增PID类别、实际新增收录图片页数、当轮哪些应收录页未完成核查或收录）与该PID现在最新已知的收录完整状态，**不将后续补齐追溯改写为前一轮当时已完整**。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-02 | 207 | G-CAND-215 | 1/2 | 义务候选 | 例第一轮新收录3张、其余2张未完成抓取/准入确认，历史保留当轮部分； | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-03 | 207 | G-CAND-215 | 1/3 | 义务候选 | 第二轮合法补录2张且现已齐全→当轮仅计第二轮真实新增的2张、当前PID显示已齐全，并保留第一次历史部分状态。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-04 | 207 | G-CAND-215 | 1/4 | 义务候选 | 相同PID跨轮不得虚增为两个不同作品身份。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-05 | 207 | G-CAND-215 | 1/5 | 义务候选 | **本项仅涉及抓取/记录收录完整性，与图片文件下载独立**； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 207-06 | 207 | G-CAND-215 | 1/6 | 义务候选 | 不能把原图下载失败视作抓取缺页，不能因为下载后来成功修改历史抓取结果。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-07 | 207 | G-CAND-215 | 1/7 | 说明／背景 | 旧历史归属和查看位置按G-CAND-261； | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-08 | 207 | G-CAND-215 | 1/8 | 义务候选 | 旧轮次倒序、默认摘要与原位展开按G-CAND-340至G-CAND-343； | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-09 | 207 | G-CAND-215 | 1/9 | 义务候选 | D005规定20轮分页、D006/D007规定切换重置、D008规定随右侧详情整体滚动、D009规定Y/P/D来源完整详情直接展示、D010规定确证无历史时显示禁用空分组。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 207-10 | 207 | G-CAND-215 | 1/10 | 义务候选 | 未由有效规则明定的细小视觉参数不得从旧项目推断。 | in | src/server/crawl/rounds.js:48；src/server/crawl/repository.js:237 | tests/integration/crawl/counters-settlement.test.js:145 |
| 209-01 | 209 | G-CAND-217 | 1/1 | 义务候选 | SC01=B：S04对应可信Pixiv PID的总图片页数不能从合法、可靠的当前数据证实时，页进度明确显示“已确认N张／总数未知”，如仅得到PID基本详情和3张可信图片页则为“已确认3张／总数未知”，而不是“3/3已齐全”。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-02 | 209 | G-CAND-217 | 1/2 | 义务候选 | 这里“已确认页”仅指原有规则已核实的页信息，**不可未经正式准入与去重就等同本轮新收录N张**； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-03 | 209 | G-CAND-217 | 1/3 | 说明／背景 | 真实新收录图片数仍按G209/G212/G214既有合法口径另计。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-04 | 209 | G-CAND-217 | 1/4 | 义务候选 | 页总数未知时不得冒充G213完整新增PID； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-05 | 209 | G-CAND-217 | 1/5 | 义务候选 | 若PID新增类别在可信证据下也无法确认，须保持未知/待核，不擅自塞入完整或部分计数，也不伪造G214合计。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-06 | 209 | G-CAND-217 | 1/6 | 义务候选 | 仍保留G211基本PID详情与逐页完成情况独立展示，未知不写0或错误总数。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-07 | 209 | G-CAND-217 | 1/7 | 义务候选 | 依据后发R275-GRILL-D013=A，对“总页数未知”PID仅在对应作品详情和逐页完成情况中保留已锁定的可信“已确认N张／总数未知”标记； | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-08 | 209 | G-CAND-217 | 1/8 | 义务候选 | 不在Pixiv来源成果区域额外添加“总页数未知作品数”的独立统计卡、数量汇总行或专用总量指标。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-09 | 209 | G-CAND-217 | 1/9 | 义务候选 | 这不删除G211/G212/G214/G219等已确定的基本详情、逐页进度、待确认图片张数和新增PID/图片页统计，也不更改G456整个批次顶部固定三KPI。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 209-10 | 209 | G-CAND-217 | 1/10 | 义务候选 | 对于何时重新核验未知页数及具体图片抓取方法，本项不新设算法或重试周期，须遵守其他现行有效规则与可信证据，不得从“不另设卡片”推导为永不重核。 | in | src/web/dashboard/labels.js:228 | tests/unit/crawl/counters.test.js:109；tests/unit/web/task-state.test.js:163 |
| 210-01 | 210 | G-CAND-218 | 1/1 | 义务候选 | SC02=B：正在抓取某Pixiv多页PID时，S04可以按原有G144/G145和G211真实信息显示该PID抓取阶段、候选及进度，但本轮新增PID类别和该PID本轮新收录图片张数等**成果统计待该PID本轮处理结束后再入S04的本轮结果汇总**。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-02 | 210 | G-CAND-218 | 1/2 | 义务候选 | 例如PID共5页，仅p0/p1已通过既有合法准入且正式入库、p2—p4仍在处理时，不提前把该PID的2张新增计入此结果汇总； | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-03 | 210 | G-CAND-218 | 1/3 | 义务候选 | 本轮处理结束后按当时真实已入库页与可信状态更新。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-04 | 210 | G-CAND-218 | 1/4 | 义务候选 | **这里仅改变S04统计呈现/汇总时机，不得阻止、延迟、回滚实际合法抓取、正式收录、缓存或逐页记录； | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-05 | 210 | G-CAND-218 | 1/5 | 说明／背景 | 也不将未展示的进度误作真实0。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-06 | 210 | G-CAND-218 | 1/6 | 说明／背景 | **“处理结束”按现有任务/每PID处理事实，不额外引入新重试、强制完成或下载门槛。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-07 | 210 | G-CAND-218 | 1/7 | 义务候选 | 按G215保留轮次历史； | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-08 | 210 | G-CAND-218 | 1/8 | 义务候选 | 中断后可恢复任务依G273不提前最终结算，终止时按可信已收录成果结算； | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-09 | 210 | G-CAND-218 | 1/9 | 说明／背景 | 同批次重启续跑依G260，Pixiv多页有效详情计数按D001； | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-10 | 210 | G-CAND-218 | 1/10 | 说明／背景 | 其它恢复性能属于工程验收而非新的产品待决。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 210-11 | 210 | G-CAND-218 | 1/11 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 210-12 | 210 | G-CAND-218 | 1/12 | 说明／背景 | G216抓取与原图下载完全分离。 | in | src/server/crawl/counters.js:92 | tests/integration/crawl/counters-settlement.test.js:82 |
| 211-01 | 211 | G-CAND-219 | 1/1 | 说明／背景 | SC03=A：S04中Pixiv本轮抓取成果主展示层优先突出“新增PID合计（个）”和“新收录图片（张）”两个已由G214定义的真实统计； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163 |
| 211-02 | 211 | G-CAND-219 | 1/2 | 义务候选 | “完整新增PID”“部分新增PID”仍在邻近次级位置清楚可见、名称及单位明确，不隐藏或取消，且保留G211取得PID基本详情/逐页进度与G212已重复/待确认张数等已锁定信息的合法查看途径。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163 |
| 211-03 | 211 | G-CAND-219 | 1/3 | 说明／背景 | 主要视觉层级不是所有来源混合求和，不将Y游标/图片文件下载计数混入； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163 |
| 211-04 | 211 | G-CAND-219 | 1/4 | 义务候选 | 原有G138—G149 S04任务、来源、故障、封面缓存及监控信息都必须保留其可查看性。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163 |
| 211-05 | 211 | G-CAND-219 | 1/5 | 义务候选 | 本题只锁定P统计显著性，不指定S04总体布局、顶部工具栏七项按钮顺序、具体字体色值、卡片尺寸或历史区位置。 | 非义务 | — | 非义务：含「未决声明」，无产品可执行约束 |
| 243-01 | 243 | G-CAND-255 | 1/1 | 说明／背景 | SL01=B：S04端口监控区仍居页面最优先位置（G220）； | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-02 | 243 | G-CAND-255 | 1/2 | 义务候选 | 其后抓取成果的汇总层显示**当前相关真实抓取任务**范围内的可信整体成果，而非只随当前画师任务切换的顶部数字。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-03 | 243 | G-CAND-255 | 1/3 | 说明／背景 | 涉及同一真实PID/同一收录图片被多个任务或来源引用时，按现行作品/页级证据和去重规则去重，不把相同对象重复相加； | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-04 | 243 | G-CAND-255 | 1/4 | 义务候选 | 无法可靠关联与去重时明确统计范围不足/未知，不编造合计。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-05 | 243 | G-CAND-255 | 1/5 | 义务候选 | 汇总必须清楚注明任务范围、统计口径与来源，不将原图下载量、HTTP请求次数、缓存使用数冒充新增PID/新增图片。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-06 | 243 | G-CAND-255 | 1/6 | 义务候选 | 点开某个画师/抓取任务仍能查看其独立成果与进度； | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-07 | 243 | G-CAND-255 | 1/7 | 义务候选 | 保留G219 Pixiv新增PID/新增图片优先显示、G214/G210完整/部分PID等合法字段。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-08 | 243 | G-CAND-255 | 1/8 | 义务候选 | 本项真实任务集合的跨轮次累计边界已由后发G260按同一可信抓取批次锁定，同一批次合规重启续跑的可信成果继续归属本批次； | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-09 | 243 | G-CAND-255 | 1/9 | 说明／背景 | 已结束其他批次不混入。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 243-10 | 243 | G-CAND-255 | 1/10 | 义务候选 | 不可靠归并仍按本条如实标未知，技术断点恢复仍按现行任务安全规则。 | in | src/server/crawl/results.js:112（batchMetrics 无 artistId 整批） | tests/integration/crawl/counters-settlement.test.js:243；tests/e2e/dashboard/results-artist-groups.spec.js:25 |
| 244-01 | 244 | G-CAND-256 | 1/1 | 义务候选 | SL03=A：每位画师的抓取历史在S04中对应的画师/任务详情内部按真实轮次展开查看，允许分辨例如昨天新增3张与今天补充2张； | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-02 | 244 | G-CAND-256 | 1/2 | 义务候选 | 与MP08=C已锁定的当轮历史快照和PID当前完整度分开呈现，不追溯把旧轮次部分新增改写成当时完整。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-03 | 244 | G-CAND-256 | 1/3 | 义务候选 | 保留真实时间、来源、任务身份和确证的历史数字； | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-04 | 244 | G-CAND-256 | 1/4 | 义务候选 | 不存在/不能还原的历史不虚构。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-05 | 244 | G-CAND-256 | 1/5 | 义务候选 | 无须为本题额外创设独立全局历史页面，亦不限制既有合法入口的精准跳转。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-06 | 244 | G-CAND-256 | 1/6 | 义务候选 | 历史轮次默认摘要与排序依G340/G341； | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 244-07 | 244 | G-CAND-256 | 1/7 | 说明／背景 | 20轮页码分页依D005，切画师/切页展开重置依D006/D007，空历史禁用提示依D010。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 248-01 | 248 | G-CAND-260 | 1/1 | 义务候选 | SL04=B：G255当前相关任务总览按同一个具备可靠身份的抓取批次进行去重累计； | in | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | tests/integration/crawl/counters-settlement.test.js:175/207 |
| 248-02 | 248 | G-CAND-260 | 1/2 | 义务候选 | 本批次若中途重启后按既有恢复机制继续，后续可信成果仍归同一批次，不能重新启动进程就丢失或双计。 | in | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | tests/integration/crawl/counters-settlement.test.js:175/207 |
| 248-03 | 248 | G-CAND-260 | 1/3 | 说明／背景 | 昨天已结束的其它真实批次不混入当前批次。 | in | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | tests/integration/crawl/counters-settlement.test.js:175/207 |
| 248-04 | 248 | G-CAND-260 | 1/4 | 义务候选 | 跨画师/跨来源对PID和图片页按真实唯一性去重，不能可靠关联则标注不完整或未知，不凭空生成批次ID或恢复成功事实。 | in | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | tests/integration/crawl/counters-settlement.test.js:175/207 |
| 248-05 | 248 | G-CAND-260 | 1/5 | 义务候选 | 批次/轮次身份、时间锚和历史如何访问必须尊重原有Locked与现有可证状态。 | in | src/server/crawl/repository.js:214；src/server/crawl/counters.js:141 | tests/integration/crawl/counters-settlement.test.js:175/207 |
| 249-01 | 249 | G-CAND-261 | 1/1 | 义务候选 | SL05=B：S04画师任务详情默认显示最近一轮真实抓取摘要； | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 249-02 | 249 | G-CAND-261 | 1/2 | 义务候选 | 更早历史放在下方可展开的同一画师历史区域，点击后按最新轮次在前查看，不能另建S11/独立全局历史页。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 249-03 | 249 | G-CAND-261 | 1/3 | 义务候选 | 历史记录应保留当时结果与当前PID收录完整度的区别，禁止追溯重写旧结果； | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 249-04 | 249 | G-CAND-261 | 1/4 | 说明／背景 | 无法还原则如实未知。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 249-05 | 249 | G-CAND-261 | 1/5 | 义务候选 | 大量历史依D005每页20轮并提供页码跳转，依D008随右侧详情整体滚动，无额外历史内部滚动框。 | in | src/server/crawl/task-view.js:28；src/server/crawl/task-routes.js:23 | tests/integration/crawl/task-routes.test.js:132；tests/e2e/dashboard/task-page.spec.js:180 |
| 250-01 | 250 | G-CAND-262 | 1/1 | 义务候选 | 用户后发明确：进入S04默认选中“端口抓取情况/端口监控”内分页； | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-02 | 250 | G-CAND-262 | 1/2 | 义务候选 | 该分页只呈现Pixiv 7911—7918卡片和其后按PT26=A默认展开的真实其他来源端口，不能把本批次成果/画师任务/抓取历史直接堆在同一纵向页面端口下方。 | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-03 | 250 | G-CAND-262 | 1/3 | 义务候选 | 抓取成果、真实批次可信去重汇总（SL01=B、SL04=B）、单画师任务和其内部抓取轮次历史（SL03=A、SL05=B）全部保留，在S04其他内部分页经用户切换查阅； | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-04 | 250 | G-CAND-262 | 1/4 | 义务候选 | 不能删减任何既有合法信息、统计或历史。 | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-05 | 250 | G-CAND-262 | 1/5 | 说明／背景 | S04四个内页名称与顺序依G280—G285； | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-06 | 250 | G-CAND-262 | 1/6 | 说明／背景 | 顶栏七入口全序依G479，不把外部HTML示意当选择。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 250-07 | 250 | G-CAND-262 | 1/7 | 说明／背景 | 端口八卡PC每排两张且正常高度不压缩（PT24=B/PT27=C），四排自然滚动，其他来源区域仍按原规则排在八口后； | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-08 | 250 | G-CAND-262 | 1/8 | 义务候选 | “只显示端口”指端口分页的内容范围，不要求900px首屏物理塞进八张卡。 | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 250-09 | 250 | G-CAND-262 | 1/9 | 说明／背景 | 页签切换不重启/暂停真实后台任务、不会额外探测或下载，遵循G216抓取和原图下载分离。 | in | src/web/dashboard/DashboardPage.vue:19-39 | tests/e2e/dashboard/dashboard-shell.spec.js:27（250/276 默认端口监控） |
| 253-01 | 253 | G-CAND-266 | 1/1 | 说明／背景 | 用户指出最新截图中所示“当前这个区域”与此前Grill决定严重不符，明确指示“等后续整体验收再改”。 | in | artifacts/B04/evidence/open-deferred.md §一/§三/§四/§五 | grep -nE "已达标\|PASS\|RESOLVED\|已关闭\|已完成\|已实现" → 0 命中；OPEN_DEFERRED 在第 1/4/41/45/51 行 |
| 253-02 | 253 | G-CAND-266 | 1/2 | 义务候选 | 将其登记为未完成的整体验收差异/阻断风险（OPEN_DEFERRED），不得擅自依据独立演示HTML的样例数据、字段、排布声称该区已达到Locked验收，也不得在本轮为了调整页签而顺手重设计、删字段或改此区域； | in | artifacts/B04/evidence/open-deferred.md §一/§三/§四/§五 | grep -nE "已达标\|PASS\|RESOLVED\|已关闭\|已完成\|已实现" → 0 命中；OPEN_DEFERRED 在第 1/4/41/45/51 行 |
| 253-03 | 253 | G-CAND-266 | 1/3 | 义务候选 | 待最终整体验收时用全量现行Locked、原项目源码和真实应用呈现逐项核查后再明确整改。 | in | artifacts/B04/evidence/open-deferred.md §一/§三/§四/§五 | grep -nE "已达标\|PASS\|RESOLVED\|已关闭\|已完成\|已实现" → 0 命中；OPEN_DEFERRED 在第 1/4/41/45/51 行 |
| 253-04 | 253 | G-CAND-266 | 1/4 | 说明／背景 | 此条是延后处理授权边界，不代表用户同意错误布局； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 253-05 | 253 | G-CAND-266 | 1/5 | 义务候选 | 不得自动标记PASS/RESOLVED。 | in | artifacts/B04/evidence/open-deferred.md §一/§三/§四/§五 | grep -nE "已达标\|PASS\|RESOLVED\|已关闭\|已完成\|已实现" → 0 命中；OPEN_DEFERRED 在第 1/4/41/45/51 行 |
| 256-01 | 256 | G-CAND-269 | 1/1 | 义务候选 | 用户明确要求将S04后续访谈严格按门控推进：(1)先按全量现行Locked和947份原始源码审计所有S04合法功能、真实字段、数据口径、业务边界、错误及恢复、任务/画师/来源信息，做去重功能清单，逐项深入Grill，直到全部必要功能与内容已确认； | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 256-02 | 256 | G-CAND-269 | 1/2 | 说明／背景 | (2)完成第1阶段后才开始提问S04内分页数量、页名、顺序、控件位置、端口卡片细节布局及跨页状态； | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 256-03 | 256 | G-CAND-269 | 1/3 | 说明／背景 | (3)最后进行完整设计对比和用户指出的不符区域整体验收。 | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 256-04 | 256 | G-CAND-269 | 1/4 | 义务候选 | 现阶段不得继续就页签位置、页面排布、视觉像素细节向用户发问； | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 256-05 | 256 | G-CAND-269 | 1/5 | 义务候选 | 已存在的合法布局Locked保留作为将来排布阶段约束，不删除。 | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 256-06 | 256 | G-CAND-269 | 1/6 | 义务候选 | 不得因未勾选或尚待决就取消原项目合法功能。 | in | artifacts/B04/evidence/m6-closeout.md §5（:102-117） | 文档登记：三阶段门控顺序＋本轮所处阶段 |
| 257-01 | 257 | G-CAND-270 | 1/1 | 义务候选 | 用户明确要求“暂时不出完整html，仪表盘下次grill完毕再创建”。 | in | artifacts/B04/evidence/m6-closeout.md §6（:119-137） | 文档负向清单：本批无整页 HTML/真实比例截图/UI 模拟交付；auto 落图不列交付物 |
| 257-02 | 257 | G-CAND-270 | 1/2 | 义务候选 | 在S04功能及内容全部Grill完成前，不生成新的整页HTML/PC浏览器真实比例截图/可操作UI模拟作为交付或用其代替需求确认。 | in | artifacts/B04/evidence/m6-closeout.md §6（:119-137） | 文档负向清单：本批无整页 HTML/真实比例截图/UI 模拟交付；auto 落图不列交付物 |
| 257-03 | 257 | G-CAND-270 | 1/3 | 义务候选 | 既有v6.173—v6.175 HTML及截图只作为历史参考，含不符Locked/示例内容，不应视为已批准的设计或项目实现。 | in | artifacts/B04/evidence/m6-closeout.md §6（:119-137） | 文档负向清单：本批无整页 HTML/真实比例截图/UI 模拟交付；auto 落图不列交付物 |
| 257-04 | 257 | G-CAND-270 | 1/4 | 义务候选 | 本轮只交付精简Markdown/JSON/CSV与947原源码未改的完整ZIP。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 257-05 | 257 | G-CAND-270 | 1/5 | 义务候选 | 后续布局/整体验收阶段再按用户最新要求制作新预览。 | in | artifacts/B04/evidence/m6-closeout.md §6（:119-137） | 文档负向清单：本批无整页 HTML/真实比例截图/UI 模拟交付；auto 落图不列交付物 |
| 259-01 | 259 | G-CAND-273 | 1/1 | 义务候选 | 在同一多页Pixiv PID本轮处理过程中，遇网络异常、程序中断或可恢复错误且按已有规则仍可自动重试/重启恢复时，该PID成果暂保持待结算； | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-02 | 259 | G-CAND-273 | 1/2 | 义务候选 | S04可以显示真实处理阶段、已确认页信息及状态，但不能把未结束的PID当作已经完成最终汇总。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-03 | 259 | G-CAND-273 | 1/3 | 义务候选 | 遵守G218=SC02=B，不能用正在等待重试推定“失败终止”。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-04 | 259 | G-CAND-273 | 2/1 | 义务候选 | 只有存在可信的本轮PID处理已终止、无法按现有合法机制继续处理的事实和时间/任务身份，才把该轮已完成合法准入、跨源去重并真实收录的图片页按实际数量纳入S04对应轮次结果； | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-05 | 259 | G-CAND-273 | 2/2 | 说明／背景 | 未收录/待确认/未知页不计为新增。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-06 | 259 | G-CAND-273 | 2/3 | 义务候选 | 五张中本次真实新增2张、余页处理无法继续时，本轮新增图片只计2张，PID完整或部分状态仍按G210/G213/G217和已知/未知总页证据判定。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-07 | 259 | G-CAND-273 | 3/1 | 义务候选 | 之后若按原有自动恢复或合法补抓取得剩余页，只计算后续阶段或轮次真正新增的PID/图片页贡献； | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-08 | 259 | G-CAND-273 | 3/2 | 义务候选 | 已收录过的2张不得重复新增。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-09 | 259 | G-CAND-273 | 3/3 | 义务候选 | 若恢复属于同一可信批次，遵守G260继续归该批次可信去重汇总； | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-10 | 259 | G-CAND-273 | 3/4 | 义务候选 | 若是另一次真正的抓取轮次，则按G215/G256/G261分别保留当轮历史，不把旧轮次部分结果倒改为完整。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-11 | 259 | G-CAND-273 | 3/5 | 义务候选 | 同一PID身份不能因轮次不同虚构第二个独立PID。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-12 | 259 | G-CAND-273 | 4/1 | 义务候选 | 无可靠证据区分“暂时可恢复”“已经实际终止”“恢复后属于同一批次还是新轮次”时如实显示处理中、待确认或未知，不凭没有后续日志推断终止； | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-13 | 259 | G-CAND-273 | 4/2 | 义务候选 | 不能把失败/未知写作0、已完成或完整新增。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-14 | 259 | G-CAND-273 | 4/3 | 义务候选 | 真实已入库记录独立保留，不为了S04展示时机回滚、延迟或取消收录。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-15 | 259 | G-CAND-273 | 5/1 | 义务候选 | 仅细化S04统计结算口径及真实历史呈现，不改原有后台自动重试次数/规则、合法限流退避、F13待办权限、跨来源去重或批次身份算法； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 259-16 | 259 | G-CAND-273 | 5/2 | 说明／背景 | 绝不新增手动重试按钮（G271）。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 259-17 | 259 | G-CAND-273 | 5/3 | 义务候选 | 正式原图文件下载独立（G216），不能把下载完成作为图片已收录/结算的条件。 | in | src/server/crawl/settlement.js:85；src/server/crawl/rounds.js:47 | tests/integration/crawl/counters-settlement.test.js:100/116 |
| 261-01 | 261 | G-CAND-275 | 1/1 | 义务候选 | S04面向普通用户的状态文案优先简洁易懂，但不得改变日志、HTTP状态码、错误类型或实际业务机制。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-02 | 261 | G-CAND-275 | 1/2 | 义务候选 | 详细诊断数据和已有合法原始技术信息仍可依原有权限查询，不以改文案删功能。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-03 | 261 | G-CAND-275 | 2/1 | 义务候选 | 请求超时的用户可读短标签采用“服务器无响应”； | partial | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-04 | 261 | G-CAND-275 | 2/2 | 义务候选 | 但仅代表本次请求等待超过期限，不可在缺乏证据时断言远端服务器宕机或将网络/代理/节点问题归因于服务器。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-05 | 261 | G-CAND-275 | 2/3 | 义务候选 | 保留技术日志原始超时类型。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-06 | 261 | G-CAND-275 | 3/1 | 义务候选 | HTTP 429 访问限制的用户可读短标签采用“访问频繁”，仍保留原 HTTP 429/限流、合法退避与恢复记录，不因改字改变原因诊断或自动重试机制。 | partial | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-07 | 261 | G-CAND-275 | 4/1 | 义务候选 | “缓存命中”明确保持这一术语，不改成“调用本地文件”“调用本地封面”或其他同义替代； | partial | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-08 | 261 | G-CAND-275 | 4/2 | 义务候选 | 缓存可能来自封面、本地已存数据、元数据或内存，不能把所有缓存命中归为本地封面。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-09 | 261 | G-CAND-275 | 5/1 | 义务候选 | 只有真实“封面下载/获取请求失败”的场景才显示“封面下载失败”； | partial | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-10 | 261 | G-CAND-275 | 5/2 | 义务候选 | 本地数据写盘/保存失败、原图下载失败、图片抓取/收录失败仍按自己的真实错误类型表示，不得混报为封面下载失败。 | partial | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-11 | 261 | G-CAND-275 | 6/1 | 说明／背景 | “节点切换”和“监控数据过期”两处术语维持原样，不改。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-12 | 261 | G-CAND-275 | 6/2 | 义务候选 | 真实节点切换状态和监控过期可靠性边界仍继承G220—G251等有效规则。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-13 | 261 | G-CAND-275 | 7/1 | 义务候选 | 本轮只锁定S04用户可见文案方向与上述六处词语，不决定详细说明展开层级、具体视觉位置、排版或分页； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 261-14 | 261 | G-CAND-275 | 7/2 | 说明／背景 | 原有其他全部Locked维持。 | in | src/web/dashboard/labels.js:186-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_TERMS/TASK_SHORT_NOTE tests = 0） |
| 261-15 | 261 | G-CAND-275 | 7/3 | 说明／背景 | G265撤销、G272来自不采用的v6.178，不加入现行规则。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 264-01 | 264 | G-CAND-278 | 1/1 | 义务候选 | 用户明确选择历史S04-C08=A：平时只展示足以准确理解真实状态、指标与操作后果的简短标签或说明； | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-02 | 264 | G-CAND-278 | 1/2 | 义务候选 | 详细定义、技术限制、统计口径、必要注意事项保留按需可查，不让原版大段技术文本全部常显。 | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-03 | 264 | G-CAND-278 | 2/1 | 义务候选 | 与G-CAND-275现行用户文案完全兼容：请求超时的可读短标签“服务器无响应”、HTTP429“访问频繁”、真实封面获取失败“封面下载失败”、术语“缓存命中”“节点切换”“监控数据过期”维持用户最后确定的原词及真实含义。 | partial | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-04 | 264 | G-CAND-278 | 2/2 | 义务候选 | 短标签不得代替原始HTTP状态码、错误分类和证据。 | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-05 | 264 | G-CAND-278 | 3/1 | 义务候选 | 需要理解关键限制时，已有详细技术定义、日志与可信观测仍按原合法权限及原有入口查询； | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-06 | 264 | G-CAND-278 | 3/2 | 义务候选 | 必要的防误读提示不能因简化说明而丢失，例如缓存命中≠新联网请求、请求次数≠作品数、Pixiv访问≠节点可连接、抓取收录≠原图下载。 | partial | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | partial：实现在场但缺该义务的可运行断言；无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-07 | 264 | G-CAND-278 | 4/1 | 义务候选 | 不增加独立诊断页、冗长技术说明常显区、手动重试、主动探活、数据清理或其它未授权功能； | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-08 | 264 | G-CAND-278 | 4/2 | 义务候选 | S04仅只读查看。 | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-09 | 264 | G-CAND-278 | 4/3 | 义务候选 | 旧源码中已存在的合法信息与故障历史继续保留。 | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-10 | 264 | G-CAND-278 | 5/1 | 义务候选 | 仅确定说明内容的层级/详略，不决定具体在哪里点击展开、内部分页数量/顺序/位置、卡片排布、像素或HTML。 | 非义务 | — | 非义务：含「未决声明」，无产品可执行约束 |
| 264-11 | 264 | G-CAND-278 | 5/2 | 说明／背景 | 这些后续阶段再Grill； | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 264-12 | 264 | G-CAND-278 | 5/3 | 说明／背景 | 当前不开发、不运行、不测试，不修改947份源码。 | 非义务 | — | 非义务：含「不触碰源码声明」，无产品可执行约束 |
| 264-13 | 264 | G-CAND-278 | 6/1 | 义务候选 | G265已撤销、未采纳v6.178分支的G272不得继承/复用。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 264-14 | 264 | G-CAND-278 | 6/2 | 义务候选 | G271、G273至G277及其余全部有效Locked继续保留，C05=B(G276)、C06=现行PT/NH覆盖、C07=B(G277)、C08=A(G278)均为禁重问。 | in | src/web/dashboard/labels.js:194-201；src/web/dashboard/TaskDetail.vue:69-77 | 无点名断言（grep TASK_SHORT_NOTE tests = 0） |
| 265-01 | 265 | G-CAND-279 | 1/1 | 说明／背景 | 用户明确选择“S04功能与内容最终覆盖确认=A”：以v6.177-R09完整交接ZIP的53项去重功能审计及全部现行有效Locked为边界，确认当前S04功能与内容覆盖完整，正式结束功能与内容Grill阶段。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 265-02 | 265 | G-CAND-279 | 1/2 | 说明／背景 | S04四内页名称和顺序已由G283/G284确定，全局七入口顺序由G479确定。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 265-03 | 265 | G-CAND-279 | 1/3 | 说明／背景 | G266视觉整体验收及原有真实取证条件继续有效； | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-04 | 265 | G-CAND-279 | 1/4 | 义务候选 | 不得重问已锁定内容。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-05 | 265 | G-CAND-279 | 1/5 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 265-06 | 265 | G-CAND-279 | 2/1 | 说明／背景 | 完整继承G-CAND-137—G-CAND-278等现行全部相关有效规则，以及GM292/FS42/PF121/DO_NOT_REASK88； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 265-07 | 265 | G-CAND-279 | 2/2 | 说明／背景 | 不删除、收缩原项目仍合法功能。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-08 | 265 | G-CAND-279 | 2/3 | 说明／背景 | C05=B(G276)、C06=现行PT/NH已覆盖、C07=B(G277)、C08=A(G278)均已闭合； | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-09 | 265 | G-CAND-279 | 2/4 | 义务候选 | G271保留自动重试且不新增手动重试，G273中断成果按证据结算，G274默认最近完成连续24小时，G275用户文字保持原意。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-10 | 265 | G-CAND-279 | 3/1 | 说明／背景 | 53项功能与内容核查结果维持：24项Locked禁重问、5项原源码合法继承、17项待实现或验证、4项分页/展示延期、3项撤销禁重问。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 265-11 | 265 | G-CAND-279 | 3/2 | 义务候选 | 阶段定案仅表示用户确认需求覆盖完成，不表示47/53项都已实施或通过测试，不表示17项技术风险已解决。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-12 | 265 | G-CAND-279 | 4/1 | 义务候选 | 维持G251的7911—7918同时使用时不同真实公网出口IP、G216抓取与下载分离、来源进度和Pixiv PID逐页统计、F13原错误/人工复核、任务及来源历史真实性、G238简化频率提醒、S04查看只读等原有要求； | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-13 | 265 | G-CAND-279 | 4/2 | 义务候选 | 原源码已有其他合法信息不可因未常显而删除。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-14 | 265 | G-CAND-279 | 5/1 | 义务候选 | 所有其他区域和后续阶段PENDING继续保留：V08、G266待整体界面验收、全局七按钮顺序、S04分页数/页名/顺序/入口、跨页状态/卡片排布/响应式细节及网络重构静态风险等均未在本轮代选或通过。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 265-15 | 265 | G-CAND-279 | 6/1 | 义务候选 | 本轮只关闭“S04功能与内容覆盖是否已全部确认”这道门控，不在本轮提问分页、排布，也不创建HTML，不开发、不运行、不测试或修改947份原始非V5源码。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 265-16 | 265 | G-CAND-279 | 6/2 | 说明／背景 | 待后续单独进入分页/排布Grill，最后再制作PC HTML预览并整体核验。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 265-17 | 265 | G-CAND-279 | 7/1 | 说明／背景 | G265的误读已撤销； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 265-18 | 265 | G-CAND-279 | 7/2 | 义务候选 | v6.178支线G272从未纳入当前规则，也不得复用； | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-19 | 265 | G-CAND-279 | 7/3 | 说明／背景 | G279不是对它们的恢复。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 265-20 | 265 | G-CAND-279 | 7/4 | 义务候选 | 禁止将本轮定案当作正式程序或UI验收PASS。 | in | artifacts/B04/evidence/m6-closeout.md §7（:139-163） | 文档登记：53 项审计边界＋定案≠实现验收 |
| 266-01 | 266 | G-CAND-280 | 1/1 | 说明／背景 | 用户明确选择S04分页总体方向C：先以端口监控、抓取任务、抓取成果、运行状态四个内容组规划； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-02 | 266 | G-CAND-280 | 1/2 | 义务候选 | 现行最终决定为G-CAND-283四个独立内页及正式名称、G-CAND-284固定从左至右顺序； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-03 | 266 | G-CAND-280 | 1/3 | 义务候选 | 本条的先期讨论不再构成现行未决。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-04 | 266 | G-CAND-280 | 2/1 | 义务候选 | 四组的现行页面归属：端口监控独立默认页（G-CAND-262）、任务与整批成果分开（G-CAND-281）、运行状态独立（G-CAND-282）； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-05 | 266 | G-CAND-280 | 2/2 | 说明／背景 | 四内页的名称及排序依G-CAND-283/G-CAND-284，顶部紧凑横向内页签依G-CAND-285。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-06 | 266 | G-CAND-280 | 2/3 | 义务候选 | 跨内页状态按G-CAND-286至G-CAND-291，具体仍未获锁定的视觉排布和实施验收不得自行推断。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-07 | 266 | G-CAND-280 | 3/1 | 义务候选 | 继承G-CAND-262：第一次进入S04默认端口监控内页； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-08 | 266 | G-CAND-280 | 3/2 | 义务候选 | 该内页只显示端口监控，不在下面堆叠任务、成果； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-09 | 266 | G-CAND-280 | 3/3 | 说明／背景 | 继承G263原瀑布流主题、G268标题栏同卡原位展开、PT24/PT27等合法版式规则。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-10 | 266 | G-CAND-280 | 4/1 | 义务候选 | 错误/F13、真实运行状态、画师任务及各轮历史、来源进度、多页PID、批次去重、封面与作品信息缓存等已于G279定案内容全部保留，不因暂定四组而删去、收缩或要求重新确认。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-11 | 266 | G-CAND-280 | 5/1 | 说明／背景 | 全局顶部七个合法入口顺序已由G-CAND-479确定； | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-12 | 266 | G-CAND-280 | 5/2 | 说明／背景 | G265错误页签上移理解已撤销； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 266-13 | 266 | G-CAND-280 | 5/3 | 说明／背景 | G266界面不符整体待验收、V08及其他未决继续有效。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 266-14 | 266 | G-CAND-280 | 6/1 | 义务候选 | 本轮仅登记规划原则，不制作HTML、不修改原947份源码、不运行或测试； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 266-15 | 266 | G-CAND-280 | 6/2 | 义务候选 | 17项实现验证风险与其他PENDING保持，不能称UI验收通过。 | in | artifacts/B04/evidence/m6-closeout.md §8（:165-178） | 文档登记：四内容组为框架，最终依 G283/G284 |
| 266-16 | 266 | G-CAND-280 | 7/1 | 说明／背景 | 后续每轮依现行ZIP/MD/JSON/CSV维护有效Locked、撤销、后发覆盖、禁重问与全部947份源码，并逐文件SHA256核验。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 267-01 | 267 | G-CAND-281 | 1/1 | 说明／背景 | 用户明确选S04-PG02=A：抓取任务/进度/对应画师的各来源过程与任务历史归属“任务”内部内容页面； | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-02 | 267 | G-CAND-281 | 1/2 | 义务候选 | 整个可核实批次跨任务跨来源去重后的新增PID、图片及成果汇总归属另外的独立“成果”内部内容页面，两者不合并同一内页。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-03 | 267 | G-CAND-281 | 2/1 | 说明／背景 | 单个画师本人的最近一轮摘要、往期抓取历史与成果快照仍归该画师的任务详情，不因总成果有单独内部页面而强行搬走，遵守G256/G261及53项功能内容审计。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-04 | 267 | G-CAND-281 | 3/1 | 义务候选 | 继承G262：端口监控继续是首次进入S04的独立默认内页，只放合法端口监控，不与上述两个内部内容页面混合。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-05 | 267 | G-CAND-281 | 4/1 | 义务候选 | 继承G280：四个内容组只是讨论框架。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-06 | 267 | G-CAND-281 | 4/2 | 义务候选 | 本轮仅锁定任务与成果分开、端口独立； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 267-07 | 267 | G-CAND-281 | 4/3 | 义务候选 | 运行状态已由G-CAND-282明确独立； | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-08 | 267 | G-CAND-281 | 4/4 | 说明／背景 | 最终四内页数量、名称和顺序依G-CAND-283/G-CAND-284，顶部局部页签依G-CAND-285。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-09 | 267 | G-CAND-281 | 4/5 | 说明／背景 | 跨内页选择/滚动/端口展开及同次关闭重开的浏览上下文依G-CAND-286至G-CAND-291； | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-10 | 267 | G-CAND-281 | 4/6 | 义务候选 | 具体未获正式决定的视觉排布仍不得自行推断。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-11 | 267 | G-CAND-281 | 5/1 | 义务候选 | 全部已Locked功能内容及原源码合法功能保持，不增加新抓取操作、不删除F13统一错误处理、G251不同真实公网出口IP、G216抓取/下载独立等边界，G265历史误读和v6.178支线G272仍禁止恢复。 | in | src/web/dashboard/DashboardPage.vue:19-28；src/web/dashboard/DashboardTabs.vue:7 | tests/e2e/dashboard/dashboard-shell.spec.js:17 |
| 267-12 | 267 | G-CAND-281 | 6/1 | 义务候选 | 本轮只做分页结构Grill归档，不生成HTML、不修改或运行测试947份源码； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 267-13 | 267 | G-CAND-281 | 6/2 | 义务候选 | 17项实现/验证风险以及G266/V08仍须按正式要求核验； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 267-14 | 267 | G-CAND-281 | 6/3 | 义务候选 | 全局七项按钮次序按G-CAND-479已锁定，不再待问。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 267-15 | 267 | G-CAND-281 | 6/4 | 说明／背景 | 每轮用户确认后即时同步完整MD/JSON/CSV/交接ZIP并校验SHA256。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 277-01 | 277 | G-CAND-291 | 1/1 | 说明／背景 | 用户明确选择S04-PG12=A：在**同一次程序运行/应用会话中**关闭整个S04仪表盘，之后再打开时，不清空此前四个内页各自的浏览上下文。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-02 | 277 | G-CAND-291 | 1/2 | 义务候选 | 任务内页先前选中的画师及准确任务ID/轮次、搜索文本和状态筛选继续保留； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-03 | 277 | G-CAND-291 | 1/3 | 说明／背景 | 端口监控先前已展开的卡片继续展开； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-04 | 277 | G-CAND-291 | 1/4 | 义务候选 | 各个内页记住关闭前的独立滚动位置。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-05 | 277 | G-CAND-291 | 1/5 | 义务候选 | 此处的“保留”是界面查看状态，不是把后台业务运行状态冻结或对抓取、队列、缓存实施任何操作。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-06 | 277 | G-CAND-291 | 2/1 | 说明／背景 | 严格继承G290：每次S04整体关闭后重新打开，**激活的仍是「端口监控」内页**，并非直接返回关闭前浏览的其他内页； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-07 | 277 | G-CAND-291 | 2/2 | 义务候选 | 进入端口监控后可看到此前仍被展开的合法端口卡片及其之前的有效浏览位置，再切往其他三页时仍能看到其先前的浏览上下文。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-08 | 277 | G-CAND-291 | 2/3 | 义务候选 | G262、G281、G282、G283、G284、G285关于四页独立、名称、顺序、顶部紧凑横向内页签全部有效。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-09 | 277 | G-CAND-291 | 3/1 | 义务候选 | 跨页/跨S04关闭的端口卡片保留不得突破G268、PT11=C、PT14=A、PT13=A：最多同时展开两张，第三张打开收起最早一张； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-10 | 277 | G-CAND-291 | 3/2 | 说明／背景 | 卡片标题栏操作后在同卡下方原位展开，**不因打开/关闭卡片自动滚动**。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-11 | 277 | G-CAND-291 | 3/3 | 义务候选 | G288四页滚动位置各自恢复，若布局或数据变化导致旧位置失效，实施时采取安全可视位置，不伪造项目内容； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-12 | 277 | G-CAND-291 | 3/4 | 义务候选 | 不要擅自清空合法筛选或把选择换成另一条同画师任务。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-13 | 277 | G-CAND-291 | 4/1 | 义务候选 | 所有任务、端口、缓存和错误显示始终从真实可核验数据更新。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-14 | 277 | G-CAND-291 | 4/2 | 义务候选 | 原任务不存在、身份不可确认或信息过期时应如实提示不可用/未知，不允许恢复陈旧的“完成/正常”截图冒充当前状态，也不能据此额外执行重试、探测、换口、抓取、暂停、下载等动作； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-15 | 277 | G-CAND-291 | 4/3 | 义务候选 | 仅保留可恢复的用户查看上下文。 | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-16 | 277 | G-CAND-291 | 5/1 | 义务候选 | 本次PG12的时间范围只涉及**同一程序运行期间关闭并重新打开S04**，不等于确认浏览器页面刷新、软件退出重启、跨设备或跨会话后仍保留状态； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-17 | 277 | G-CAND-291 | 5/2 | 义务候选 | 这些持久化行为未授权，本轮不决定、不擅自实施，也不无必要地重复询问已确定的跨内页保留。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 277-18 | 277 | G-CAND-291 | 6/1 | 说明／背景 | 继续继承G279功能/内容已定案； | in | src/web/shell/store.js（portExpanded/dashboardScroll） | tests/e2e/dashboard/dashboard-shell.spec.js:70；tests/e2e/dashboard/task-scroll.spec.js:114 |
| 277-19 | 277 | G-CAND-291 | 6/2 | 义务候选 | G289页签下滑隐藏、上滑立即显示（原顶栏实际行为静态源码未验证）、G266旧预览不符待整体验收、V08、七个全局快捷入口自身顺序、17项工程与数据真实性验收风险继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 277-20 | 277 | G-CAND-291 | 6/3 | 义务候选 | G265已撤销，未采用v6.178支线G272不得继承。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 277-21 | 277 | G-CAND-291 | 6/4 | 义务候选 | 下一阶段只谈四个内部页的具体模块排布与显示层级，不把旧已 Locked 功能重新提出让用户选择。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 277-22 | 277 | G-CAND-291 | 7/1 | 义务候选 | 本轮严格以v6.177-R21完整交接ZIP为唯一来源，原282条G_CURRENT逐项不修改，只追加G291成为283条。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 277-23 | 277 | G-CAND-291 | 7/2 | 说明／背景 | GM292/FS42/PF121/DO_NOT_REASK88不变； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 277-24 | 277 | G-CAND-291 | 7/3 | 义务候选 | 947份非V5原始项目源码保持字节与SHA256全部一致。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 277-25 | 277 | G-CAND-291 | 7/4 | 说明／背景 | 仍为GRILL_ONLY、NOT_RUN、NOT_TESTED； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 277-26 | 277 | G-CAND-291 | 7/5 | 说明／背景 | 不制作HTML、不修改或执行项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 277-27 | 277 | G-CAND-291 | 7/6 | 义务候选 | 每轮必须及时滚动交付完整MD/JSON/CSV、含947份源码交接ZIP及SHA256验证。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 284-01 | 284 | G-CAND-298 | 1/1 | 义务候选 | 用户在S04-PG19明确选择A：S04「抓取任务」页宽屏可拖动分隔线的最小宽度和拖动限位**依据两栏真实可显示内容的基本可读、可操作需要自适应约束**； | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-02 | 284 | G-CAND-298 | 1/2 | 义务候选 | 左栏任务列表、右栏任务详情均不得被拖到影响正常使用的狭窄程度，达到可用边界时限制继续向不利方向拖动。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-03 | 284 | G-CAND-298 | 1/3 | 义务候选 | 不在产品决定中写死固定的280px、520px或其他任意像素下限。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-04 | 284 | G-CAND-298 | 2/1 | 义务候选 | 沿用G292/G293：足够宽时左任务列表、右选中任务详情并排，默认约35%/65%，允许用户拖动； | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-05 | 284 | G-CAND-298 | 2/2 | 义务候选 | G294左右栏分别独立滚动； | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-06 | 284 | G-CAND-298 | 2/3 | 义务候选 | G295/G296用户调整的比例在切换内页、关闭重开S04、网页刷新、程序重启后保留。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-07 | 284 | G-CAND-298 | 2/4 | 义务候选 | 此选择不取消比例持久化，不删除已保存的比例，实际可见布局同时满足本轮可读性边界。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-08 | 284 | G-CAND-298 | 3/1 | 义务候选 | 若窗口可用宽度不足以让左右两栏保持基本可读和操作，沿用G297已锁定的窄屏方式：先显示任务列表，选择精确真实任务ID／轮次后查看完整详情，并有返回列表入口； | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-09 | 284 | G-CAND-298 | 3/2 | 说明／背景 | 不强行硬塞双栏、无故横向滚动、上下堆两个长区域。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-10 | 284 | G-CAND-298 | 3/3 | 义务候选 | 具体断点值/算法、字体/内容测量方法、拖动动效及精确尺寸归属后续实现和视觉验收，不能把本次的内容自适应原则改写成固定像素值。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-11 | 284 | G-CAND-298 | 4/1 | 义务候选 | 保留G130精准任务定位、G139任务基础信息、G256/G261画师历史、G286/G288/G290/G291浏览状态、G289 S04内页签下滑隐藏上滑显示。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-12 | 284 | G-CAND-298 | 4/2 | 义务候选 | 不能因栏宽约束截断或删除可信可查询字段，也不能让选中任务映射到同画师其他轮次； | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-13 | 284 | G-CAND-298 | 4/3 | 说明／背景 | 原有合法功能不删。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-14 | 284 | G-CAND-298 | 5/1 | 义务候选 | 本轮只决定**最小宽度/可拖动边界使用内容可用性自适应原则**。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 284-15 | 284 | G-CAND-298 | 5/2 | 义务候选 | 没有决定独立滚动容器的精确高度/外观、具体响应式断点、窄屏任务详情模块排布、其他浏览状态跨刷新/程序重启持久化，也没有决定全局顶栏七项顺序和其他页面排布。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-16 | 284 | G-CAND-298 | 5/3 | 义务候选 | 端口页G252/G257/PT27的窄屏两列优先约束另行独立生效。 | in | src/web/dashboard/task-state.js:12（clampRatio/isNarrow） | tests/unit/web/task-state.test.js:31/40；tests/e2e/dashboard/task-page.spec.js:24 |
| 284-17 | 284 | G-CAND-298 | 6/1 | 义务候选 | G265撤销不得复活，未采用的v6.178 G272支线不得引入； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 284-18 | 284 | G-CAND-298 | 6/2 | 义务候选 | G266旧预览严重不符仍待整体验收，V08及17项工程实现/验证风险继续待处理，不能冒称已验收。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 284-19 | 284 | G-CAND-298 | 6/3 | 义务候选 | 仅Grill：不制作HTML，不修改、运行、测试947份原始非V5源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 284-20 | 284 | G-CAND-298 | 6/4 | 说明／背景 | 每轮实时更新全量交接ZIP、MD/JSON/CSV和SHA256。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 285-01 | 285 | G-CAND-299 | 1/1 | 义务候选 | 用户在S04-PG20明确选择A：S04「抓取任务」页在足够宽的窗口中仍采用左任务列表/右选中任务详情并排布局，**两个独立滚动区域都尽量利用S04当前可用的窗口高度**，减少无谓的底部留白，不采用无故缩短的固定小滚动框。 | partial | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | partial：实现在场但缺该义务的可运行断言；tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-02 | 285 | G-CAND-299 | 1/2 | 说明／背景 | 左栏滚动任务列表时右栏不跟着移动，右栏查看详细来源进度或历史时左栏维持位置（G294）。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-03 | 285 | G-CAND-299 | 2/1 | 义务候选 | 可用高度指实际视窗内减去原有合法顶栏、S04页签及其他必须占用空间后仍可用于双栏的部分； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-04 | 285 | G-CAND-299 | 2/2 | 义务候选 | 不是强行超出屏幕、遮挡顶部功能、隐藏合法字段，也不是规定某个固定像素高度。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-05 | 285 | G-CAND-299 | 2/3 | 说明／背景 | 不同窗口高度应合理适配； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-06 | 285 | G-CAND-299 | 2/4 | 说明／背景 | 确切高度计算方式和滚动条视觉效果属于实施/验收，不是本轮新增Locked像素值。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-07 | 285 | G-CAND-299 | 3/1 | 义务候选 | 保持G289：S04四个内部页签随下滑隐藏、上滑显示； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-08 | 285 | G-CAND-299 | 3/2 | 义务候选 | 本轮不改页签可见性逻辑。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 285-09 | 285 | G-CAND-299 | 3/3 | 义务候选 | 保持G288/G291：内页之间和同次运行关闭重开S04期间的浏览位置按已确定规则保留； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-10 | 285 | G-CAND-299 | 3/4 | 义务候选 | 两栏独立滚动行为与现有各页滚动记忆在实现时应协调，不能因容器高变化清空选择/筛选或无故跳到不相关任务。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-11 | 285 | G-CAND-299 | 4/1 | 义务候选 | 沿用G292、G293、G295、G296、G297、G298：任务页宽屏左右分栏默认约35%/65%、可拖分隔线、调整后的比例跨刷新/重启持久保留； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-12 | 285 | G-CAND-299 | 4/2 | 义务候选 | 最小宽度依真实可读/可操作内容自适应限制； | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-13 | 285 | G-CAND-299 | 4/3 | 义务候选 | 窗口不足以并排时按已锁定窄屏“任务列表→详情→返回列表”模式显示。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-14 | 285 | G-CAND-299 | 4/4 | 义务候选 | 本次只决定**宽屏独立滚动区域应尽量占用可用窗口高度**，不改变窄屏规则。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-15 | 285 | G-CAND-299 | 5/1 | 义务候选 | 所有合法任务字段、真实任务ID与轮次定位、各来源Y/P/D处理进度、失败恢复和历次抓取成果仍完整可查（G130/G139/G256/G261/G276）。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-16 | 285 | G-CAND-299 | 5/2 | 义务候选 | 不能将空间优化变成删功能、隐藏关键数据或新增额外独立页面。 | in | src/web/dashboard/task-state.js:12；src/web/dashboard/TasksPage.vue:284-292 | tests/e2e/dashboard/task-scroll.spec.js:73（两栏独立滚动） |
| 285-17 | 285 | G-CAND-299 | 6/1 | 义务候选 | 本轮不决定具体高度数字、滚动条样式、左侧搜索与状态筛选是否固定在任务列表顶部、窄屏详情模块内部排布、其他浏览状态跨刷新/重启持久化、全局七项入口顺序及其余页面布局。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 285-18 | 285 | G-CAND-299 | 6/2 | 说明／背景 | G265历史误解已撤销、G272未采用v6.178支线不继承； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 285-19 | 285 | G-CAND-299 | 6/3 | 说明／背景 | G266旧预览严重不符仍待整体视觉验收，V08及17项工程风险未验收。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 285-20 | 285 | G-CAND-299 | 6/4 | 义务候选 | 仅Grill，不生成HTML，不修改/运行/测试947份非V5原始源码。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 291-01 | 291 | G-CAND-305 | 1/1 | 义务候选 | 用户S04-PG26明确选择A：在用户已主动打开右侧「当前任务及来源进度」主分组，且Y/P/D等来源**没有任何可被现有可靠数据证实的问题**时，来源次级详情**默认全部收起**； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-02 | 291 | G-CAND-305 | 1/2 | 义务候选 | Y、P、D及其他原有合法来源的真实状态摘要、进度与可点开的入口继续显示。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-03 | 291 | G-CAND-305 | 1/3 | 义务候选 | 用户需要时自行点击来源打开详情。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-04 | 291 | G-CAND-305 | 1/4 | 义务候选 | 不得把「未采集到」「未知」「过期」推断为健康或已无异常，也不因单纯字段缺失自动打开。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-05 | 291 | G-CAND-305 | 2/1 | 义务候选 | 只有存在可信证据的来源异常时，仍按G304优先打开一个异常来源：对Y、P、D同时有问题按Y>P>D优先； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-06 | 291 | G-CAND-305 | 2/2 | 义务候选 | 其他异常来源继续显示提醒、可人工查看； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-07 | 291 | G-CAND-305 | 2/3 | 义务候选 | 异常不能由旧探测、空字段或不可信原因虚构。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-08 | 291 | G-CAND-305 | 2/4 | 义务候选 | 本轮仅补齐**无可信异常的初始状态**，不改变G304触发范围、已确定的异常优先级或真实错误处理。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 291-09 | 291 | G-CAND-305 | 3/1 | 义务候选 | 严格保留G303：首次选定任务时右侧所有**主分组**默认收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-10 | 291 | G-CAND-305 | 3/2 | 义务候选 | G305只在用户已打开来源进度主分组后生效，不穿透主分组。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-11 | 291 | G-CAND-305 | 3/3 | 义务候选 | G301主分组一次仅开一个、打开新主组收起旧主组、再次点当前主组收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-12 | 291 | G-CAND-305 | 3/4 | 说明／背景 | G302改选任务沿用此前展开的**主分组类型**并换成新任务真实数据。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-13 | 291 | G-CAND-305 | 3/5 | 义务候选 | 来源次级菜单仍按G304下滑隐藏、上滑立即显示，滚动显隐不自动改变已展开的内容。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-14 | 291 | G-CAND-305 | 4/1 | 义务候选 | 本次**没有决定**来源次级分组手动打开时是否可同时展开多组、再次点击当前来源是否收起、实时新增异常是否打断当前用户主动展开的来源； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-15 | 291 | G-CAND-305 | 4/2 | 义务候选 | 这三项不得从主组G301自动推导。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-16 | 291 | G-CAND-305 | 4/3 | 义务候选 | 下一题PG27只问次级来源手动多开限制。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 291-17 | 291 | G-CAND-305 | 4/4 | 义务候选 | PG14可拖动分栏、PG18窄屏任务列表/详情切换、端口G268最多两张展开、G262默认端口页、G216抓取与下载独立等全部现行Locked保持。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-18 | 291 | G-CAND-305 | 5/1 | 说明／背景 | S04功能内容阶段已关闭； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61；tests/e2e/dashboard/task-page.spec.js:126 |
| 291-19 | 291 | G-CAND-305 | 5/2 | 义务候选 | 本轮只登记PG26=A，不新建UI功能、导航栏或与F13平行的审核页面。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 291-20 | 291 | G-CAND-305 | 5/3 | 说明／背景 | G265历史误解已撤销、未采用v6.178 G272不继承； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 291-21 | 291 | G-CAND-305 | 5/4 | 说明／背景 | G266预览、V08和17项真实性/工程风险继续按有效验收门槛执行； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 291-22 | 291 | G-CAND-305 | 5/5 | 义务候选 | 全局七入口次序依G479，不能重新标为未决。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 291-23 | 291 | G-CAND-305 | 5/6 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 291-24 | 291 | G-CAND-305 | 5/7 | 说明／背景 | 947份非V5原始源码不修改、不运行、不测试； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 291-25 | 291 | G-CAND-305 | 5/8 | 说明／背景 | 不制作HTML。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 294-01 | 294 | G-CAND-308 | 1/1 | 义务候选 | 用户在S04-PG29明确选择A：当「当前任务及来源进度」主分组已展开，用户正在手动查看例如Y来源次级详情时，后台若发现P或其他来源**新发生、证据可信**的抓取异常，界面**不自动切走当前已展开的来源、不自动收起Y、不自动替用户展开P**。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-02 | 294 | G-CAND-308 | 1/2 | 义务候选 | 当前查看内容保持不变，用户自行决定何时打开异常来源。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-03 | 294 | G-CAND-308 | 2/1 | 义务候选 | 新可信异常必须在其**所属来源**的可见状态摘要中明确、准确提示； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-04 | 294 | G-CAND-308 | 2/2 | 义务候选 | 相关真实错误类型、发生时间、来源证据、影响范围和恢复记录仍按此前G140/G146-G149、F13及G304等有效规则保留和查询。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-05 | 294 | G-CAND-308 | 2/3 | 义务候选 | 异常不能因没有抢占焦点而被隐瞒、误标为正常、随意清除，也不新增独立错误审批系统。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-06 | 294 | G-CAND-308 | 2/4 | 义务候选 | 未知和过期状态不得伪报为已确认异常或正常。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-07 | 294 | G-CAND-308 | 3/1 | 义务候选 | 仅覆盖「用户已手动打开某次级来源、另一来源运行中发生新可信异常」这一场景，不修改G304：当用户**主动打开**「当前任务及来源进度」主分组且已有可信异常时，按Y>P>D优先级在父组内**初始仅展开一个异常来源**； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 294-08 | 294 | G-CAND-308 | 3/2 | 义务候选 | 也不修改G305：进入父组且无可信异常时次级详情默认全部收起。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-09 | 294 | G-CAND-308 | 3/3 | 义务候选 | PG29=A不应被解释为撤销首次打开时的异常自动优先展开。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-10 | 294 | G-CAND-308 | 4/1 | 义务候选 | 继续遵守G306：手动次级来源最多同时展开一个，打开新来源则旧来源收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-11 | 294 | G-CAND-308 | 4/2 | 说明／背景 | G307：再点当前来源收起到零； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-12 | 294 | G-CAND-308 | 4/3 | 义务候选 | G301/G302/G303右侧主分组单开、切换任务保持已开同类主分组、无组时默认主组全收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-13 | 294 | G-CAND-308 | 4/4 | 义务候选 | G304次级菜单下滑隐藏上滑显示只改变菜单可见性，不是次级内容收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-14 | 294 | G-CAND-308 | 4/5 | 义务候选 | G268端口卡片最多同时两张不变。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-15 | 294 | G-CAND-308 | 4/6 | 说明／背景 | G286-G291浏览状态记忆、G292-G300左右双栏排布、G262-G285四页导航等均继续有效。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-16 | 294 | G-CAND-308 | 5/1 | 义务候选 | 本轮仅确认**正在手动查看一个来源**时的新异常不抢占。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 294-17 | 294 | G-CAND-308 | 5/2 | 义务候选 | 若当前所有次级来源都由用户主动收起、没有正在查看的来源，而运行中又出现新可信异常，是否自动打开异常来源尚未由PG29确定； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-18 | 294 | G-CAND-308 | 5/3 | 义务候选 | 新增可信异常的自动展开和不自动滚动分别依G309/G310。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-19 | 294 | G-CAND-308 | 5/4 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 294-20 | 294 | G-CAND-308 | 5/5 | 义务候选 | 异常提示与原有合法报警逻辑仍需保留。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:79；tests/e2e/dashboard/task-page.spec.js:126 |
| 294-21 | 294 | G-CAND-308 | 6/1 | 义务候选 | S04仍为PAGING_LAYOUT_GRILL_ONLY / NOT_RUN / NOT_TESTED：以v6.177-R38完整ZIP为唯一基线，新增且仅新增G308； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 294-22 | 294 | G-CAND-308 | 6/2 | 义务候选 | 原有299条G-CAND逐条原样保留，GM292 / FS42 / PF121 / 禁重问88不变。 | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 294-23 | 294 | G-CAND-308 | 6/3 | 说明／背景 | 947份非V5原始源码字节不变； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 294-24 | 294 | G-CAND-308 | 6/4 | 说明／背景 | 不制作HTML、不修改/运行/测试源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 294-25 | 294 | G-CAND-308 | 6/5 | 说明／背景 | G265撤销、未采用v6.178分支G272排除； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 294-26 | 294 | G-CAND-308 | 6/6 | 义务候选 | G266旧预览未通过整体验收、V08、全局七入口顺序及17项工程风险仍保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 295-01 | 295 | G-CAND-309 | 1/1 | 义务候选 | 用户在S04-PG30明确选择B：当用户已经打开右侧「当前任务及来源进度」主分组，但**所有Y/P/D等次级来源详情均处于收起状态**，后台运行中**新发生且有可靠证据**的来源抓取异常出现时，允许**自动展开对应异常来源的次级详情**，使其可直接查看； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-02 | 295 | G-CAND-309 | 1/2 | 说明／背景 | 这是用户明确授权的全收起状态下的异常自动展开行为。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-03 | 295 | G-CAND-309 | 1/3 | 义务候选 | 来源状态摘要、真实异常原因和发生时间仍保留可查，不能以旧采样、未知或过期数据假造“新异常”。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-04 | 295 | G-CAND-309 | 2/1 | 义务候选 | 如果符合本场景的多个Y/P/D来源同时有新的可信异常，只自动打开**一个**来源，按Y→P→D优先级选择（Y优先、其次P、再D）； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-05 | 295 | G-CAND-309 | 2/2 | 义务候选 | 其他来源的可信异常继续在各自摘要中明确提示，可由用户点击查看。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-06 | 295 | G-CAND-309 | 2/3 | 义务候选 | Y/P/D以外的原有合法来源继续按其已有记录、提示和合法交互保留； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-07 | 295 | G-CAND-309 | 2/4 | 说明／背景 | 本轮不臆造其相对优先顺序。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 295-08 | 295 | G-CAND-309 | 2/5 | 义务候选 | 遵守G306次级最多同时展开一个与G307再次点击当前来源可收起的规则。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-09 | 295 | G-CAND-309 | 3/1 | 义务候选 | 严格保留G308/PG29=A：**用户已经手动展开并正在查看一个次级来源时**，另一个来源运行中新出现可信异常，不自动抢占、不收起当前来源、不自动切换； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-10 | 295 | G-CAND-309 | 3/2 | 说明／背景 | 仍在异常所属来源摘要提示，由用户决定是否打开。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-11 | 295 | G-CAND-309 | 3/3 | 义务候选 | G309只补充**全部次级来源收起、无人正在查看来源详情**的动态新异常情形，不覆盖用户正在查看来源的情形。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-12 | 295 | G-CAND-309 | 4/1 | 义务候选 | 严格保留G303：右侧任务详情**主分组默认全部收起**。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-13 | 295 | G-CAND-309 | 4/2 | 义务候选 | 本轮自动展开只发生在「当前任务及来源进度」**主分组已经打开**之内，**不允许**因为新异常而越过G303强行展开此前关闭的主分组。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-14 | 295 | G-CAND-309 | 4/3 | 义务候选 | G304初次主动打开父组已有可信异常时按Y>P>D自动打开一个来源、G305无可信异常时次级默认全收起全部不变； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-15 | 295 | G-CAND-309 | 4/4 | 说明／背景 | G301主组单开与G302切任务继承同类主组也继续有效。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-16 | 295 | G-CAND-309 | 5/1 | 义务候选 | 本轮只确认全收起状态下对新可信异常的**自动选择并展开对应次级来源**，不替用户决定自动展开后是否滚动到该来源、滚动条及动画细节，也不改变G289/G300/G301/G304各层标题下滑隐藏上滑出现的行为。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 295-17 | 295 | G-CAND-309 | 5/2 | 义务候选 | G268端口卡片最多同时展开两张、打开卡片不自动滚动的规则继续单独有效，不从端口规则推导本来源详情的自动滚动选择。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:61/79 |
| 295-18 | 295 | G-CAND-309 | 5/3 | 说明／背景 | 下一题PG31专门确认自动展开后是否滚动。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 295-19 | 295 | G-CAND-309 | 6/1 | 义务候选 | 本轮仅登记PG30=B，以v6.177-R39完整交接ZIP为唯一基线； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 295-20 | 295 | G-CAND-309 | 6/2 | 义务候选 | 原有300项有效G-CAND逐条原样保留，GM292/FS42/PF121/禁重问88不变。 | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 295-21 | 295 | G-CAND-309 | 6/3 | 说明／背景 | 947份非V5原始源码字节未修改，S04仍处于PAGING_LAYOUT_GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 295-22 | 295 | G-CAND-309 | 6/4 | 说明／背景 | 不制作HTML、不编辑、运行或测试源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 295-23 | 295 | G-CAND-309 | 6/5 | 义务候选 | G265截图误解撤销、未采用v6.178 G272排除、G266旧预览整体验收不通过、V08、七个全局快捷入口顺序、17项真实性/工程风险继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 296-01 | 296 | G-CAND-310 | 1/1 | 义务候选 | 用户在S04-PG31明确选择B：当符合G309条件——用户已展开「当前任务及来源进度」主分组、全部次级来源已收起，运行中新出现可信来源异常，系统自动展开一个异常来源时——**右侧任务详情滚动位置不因这次后台自动展开而被强制跳转**，即使展开的异常来源不在当前可视区域，也不自动滚动到它。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-02 | 296 | G-CAND-310 | 1/2 | 说明／背景 | 用户自行决定何时滚动查看。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-03 | 296 | G-CAND-310 | 2/1 | 义务候选 | 自动展开仍真实发生，异常来源状态摘要、可信异常提示、证据、发生时间和实际任务ID/来源归属保持可见或按原有合法方式可查询； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-04 | 296 | G-CAND-310 | 2/2 | 义务候选 | 不得把右栏“保持当前位置”实现为吞掉异常、延迟状态刷新或关闭异常详情。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-05 | 296 | G-CAND-310 | 2/3 | 义务候选 | 若原本查看位置因内容高度改变不再有效，仅做必要的安全范围约束，不主动定位异常来源。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-06 | 296 | G-CAND-310 | 3/1 | 义务候选 | 严格保留G309/PG30=B：只在父级来源进度主分组已经打开、且全部次级收起时，新的可信异常允许自动展开一个； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-07 | 296 | G-CAND-310 | 3/2 | 说明／背景 | 多个Y/P/D同时新异常按Y→P→D优先。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-08 | 296 | G-CAND-310 | 3/3 | 义务候选 | 严格保留G308/PG29=A：如果用户已经手动展开并查看某来源，其他来源新出现的异常不能抢占该来源。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-09 | 296 | G-CAND-310 | 3/4 | 义务候选 | G304主动初次打开父组时的既有异常优先与G305无异常默认次级全收起继续有效。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-10 | 296 | G-CAND-310 | 4/1 | 义务候选 | 严格保留G306/G307的次级最多同时单开及再次点击收起、G301/G303的主组单开与默认收起、G302的跨画师任务继承同类主组。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-11 | 296 | G-CAND-310 | 4/2 | 义务候选 | 保留G294左右双栏独立滚动、G288各S04内页滚动位置记忆、G289/G300/G301/G304各层下滑隐藏上滑显示。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-12 | 296 | G-CAND-310 | 4/3 | 说明／背景 | 左侧任务列表不受右侧异常自动展开的滚动影响。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-13 | 296 | G-CAND-310 | 4/4 | 义务候选 | G268端口卡片打开不自动滚动是另一独立已锁规则，不由本决定修改端口交互。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-14 | 296 | G-CAND-310 | 5/1 | 义务候选 | 本轮**只决定“自动展开异常次级时是否自动滚动”的PG31=B**； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-15 | 296 | G-CAND-310 | 5/2 | 说明／背景 | 不扩展到用户手动点击来源的定位动画，不追加滚动条样式、定位偏移、动画时间、响应式阈值，跨任务切换次级来源继承依G311/G312后发规则。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无 scrollIntoView） | tests/unit/web/task-state.test.js:116；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 296-16 | 296 | G-CAND-310 | 6/1 | 义务候选 | 严格以v6.177-R40完整交接ZIP为唯一基线，原有301项有效G-CAND保持内容与顺序不变，只新增G310为第302项； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 296-17 | 296 | G-CAND-310 | 6/2 | 说明／背景 | GM292/FS42/PF121/禁重问88均不改。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 296-18 | 296 | G-CAND-310 | 6/3 | 说明／背景 | 947份非V5原始源码逐文件SHA256相同； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 296-19 | 296 | G-CAND-310 | 6/4 | 说明／背景 | S04仍为PAGING_LAYOUT_GRILL_ONLY / NOT_RUN / NOT_TESTED，不生成HTML、不编辑、运行或测试项目源码。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 296-20 | 296 | G-CAND-310 | 6/5 | 义务候选 | G265误解撤回、v6.178未采纳G272排除、G266旧预览未通过整体验收、V08、全局七入口顺序和17项工程真实性风险继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 297-01 | 297 | G-CAND-311 | 1/1 | 义务候选 | 用户在S04-PG32明确回答“B＞A”：切换到另一位画师的真实任务后，如果右侧「当前任务及来源进度」主分组已处于展开状态，**先按新画师、新任务的可信来源异常决定次级展开项(B优先)**：新任务已有可信异常时，按现行G304的Y→P→D优先级选择一个实际有问题的来源自动展开，其他异常继续在各自来源摘要提示； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-02 | 297 | G-CAND-311 | 1/2 | 说明／背景 | 不把旧画师的异常或旧采样复制成新画师异常。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-03 | 297 | G-CAND-311 | 2/1 | 义务候选 | 仅在新任务**没有可信来源异常**时，**退回A**：如切换前已展开P，则继续展开新画师任务的P来源，前提是该来源在新任务真实存在且可查看，必须显示**新任务ID/真实轮次对应的新数据**，禁止残留旧任务信息。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-04 | 297 | G-CAND-311 | 2/2 | 义务候选 | 原有合法其他来源仍须保留，不因Y/P/D优先级而删除。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-05 | 297 | G-CAND-311 | 3/1 | 义务候选 | 如果切换前所有Y/P/D次级来源都是收起的，且新任务没有可信异常，保持次级全部收起，遵守G305/G307； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-06 | 297 | G-CAND-311 | 3/2 | 义务候选 | 不因本次B＞A强行打开一个默认来源。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-07 | 297 | G-CAND-311 | 3/3 | 义务候选 | 新任务不存在原已展开来源且没有可信异常时，依G312全部次级详情收起。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-08 | 297 | G-CAND-311 | 3/4 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 297-09 | 297 | G-CAND-311 | 3/5 | 义务候选 | 来源异常无法确证时不得伪称可信异常、不得据未知状态强行展开。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-10 | 297 | G-CAND-311 | 4/1 | 说明／背景 | 严格遵守G302：跨画师任务切换时右侧**主分组类别**继承； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-11 | 297 | G-CAND-311 | 4/2 | 义务候选 | G301主分组一次仅打开一组、G303无展开主组时首次选中任务不自动打开任何主组。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-12 | 297 | G-CAND-311 | 4/3 | 义务候选 | 只有主分组「当前任务及来源进度」**已经打开时**，本次B优先A次选的次级规则才生效，绝不因换画师而越过父组默认收起约束。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-13 | 297 | G-CAND-311 | 5/1 | 义务候选 | 保留G304/G305首次打开父组时异常优先/无异常次级全收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-14 | 297 | G-CAND-311 | 5/2 | 义务候选 | G306/G307次级最多同时展开一个且再次点击收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-15 | 297 | G-CAND-311 | 5/3 | 义务候选 | G308/G309仅在**同一任务运行中新异常**时的不抢占/全收起后自动打开； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-16 | 297 | G-CAND-311 | 5/4 | 说明／背景 | G310后台自动展开不滚动。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-17 | 297 | G-CAND-311 | 5/5 | 义务候选 | 跨画师切换是本轮独立场景，不将G308的新异常不抢占误用于切换到新任务； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-18 | 297 | G-CAND-311 | 5/6 | 义务候选 | 原有左右栏滚动记忆、搜索筛选、隐藏显现以及端口最多同时展开两张均不改变。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 297-19 | 297 | G-CAND-311 | 6/1 | 义务候选 | 本轮只锁定PG32=B＞A组合优先级，不决定新任务无异常且原来源不存在的后备来源（PG33），不新增数据字段、来源、异常定义、自动滚动或滚动动画，也不改变任务精准定位与F13真实错误处理； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 297-20 | 297 | G-CAND-311 | 6/2 | 说明／背景 | 不制作HTML，不编辑或运行/测试任何项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 297-21 | 297 | G-CAND-311 | 7/1 | 说明／背景 | 严格以v6.177-R41完整交接ZIP为唯一基线； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 297-22 | 297 | G-CAND-311 | 7/2 | 义务候选 | 302条现行G-CAND原文原顺序全部保留，新增G-CAND-311成为第303项； | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 297-23 | 297 | G-CAND-311 | 7/3 | 义务候选 | GM292/FS42/PF121/禁重问88不改，947份非V5原始源码字节和SHA256保持一致； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 297-24 | 297 | G-CAND-311 | 7/4 | 义务候选 | G265已撤销、v6.178未采纳G272排除、G266旧预览未验收、V08、全局七入口顺序、17项工程真实性风险均继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 297-25 | 297 | G-CAND-311 | 7/5 | 说明／背景 | S04仍为PAGING_LAYOUT_GRILL_ONLY / NOT_RUN / NOT_TESTED。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 298-01 | 298 | G-CAND-312 | 1/1 | 义务候选 | 用户在S04-PG33明确选择A：仅当从画师A的真实任务切换到另一个画师B的真实任务，B**没有可信来源异常**，且A此前展开的次级来源类型（例如P）在B任务中**并不存在或不可查看**时，右侧「当前任务及来源进度」主分组中的**次级来源全部保持收起**，不会自动替B展开Y或任何其他存在的来源。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-02 | 298 | G-CAND-312 | 1/2 | 义务候选 | 仅显示B任务实际有证据的各来源状态摘要，由用户自行点击要查看的来源。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-03 | 298 | G-CAND-312 | 2/1 | 义务候选 | 这项“缺失来源时全部收起”是G311/PG32=B＞A后的严格兜底：**B新任务可信异常优先**（存在异常则按Y→P→D优先展开一个实际有异常的来源）； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-04 | 298 | G-CAND-312 | 2/2 | 义务候选 | **没有异常才考虑A沿用原展开来源**（该来源在新任务真实存在且可查看时，继续展开该来源）； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-05 | 298 | G-CAND-312 | 2/3 | 说明／背景 | **沿用来源不存在时才按本轮G312全部收起**。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-06 | 298 | G-CAND-312 | 2/4 | 说明／背景 | 此前本来所有次级都收起且新任务也无异常时，仍全部收起。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-07 | 298 | G-CAND-312 | 2/5 | 义务候选 | 不得把“未知/无法确证”解释为可信异常。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-08 | 298 | G-CAND-312 | 3/1 | 义务候选 | G302跨任务保持已打开的**主分组类别**，G301主分组最多单开且可再次点击收起，G303无已展开主分组时不自动打开父级； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-09 | 298 | G-CAND-312 | 3/2 | 义务候选 | 本轮只作用于本来已经打开的「当前任务及来源进度」主分组，不强制打开父级、不中断右侧正在查看的其他主分组。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 298-10 | 298 | G-CAND-312 | 3/3 | 说明／背景 | G304/G305首次打开来源父组时的异常优先与无异常全部收起规则不变。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-11 | 298 | G-CAND-312 | 4/1 | 义务候选 | 保留G306/G307次级一次最多开一个、再次点击同一来源收起； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-12 | 298 | G-CAND-312 | 4/2 | 义务候选 | G308/G309/G310同一任务运行中新异常不抢占已手动查看来源、全收起时新异常自动展开、异常自动展开不滚动等独立逻辑； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-13 | 298 | G-CAND-312 | 4/3 | 说明／背景 | G311跨任务优先级不变。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-14 | 298 | G-CAND-312 | 4/4 | 义务候选 | 按真实新画师的任务ID/轮次取数，来源状态与异常证据不可拼接或遗留上个任务，原有合法D/K等来源保留，不因Y/P/D优先描述而删减或虚构。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-15 | 298 | G-CAND-312 | 5/1 | 义务候选 | 本轮只锁定PG33=A的兜底处理； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 298-16 | 298 | G-CAND-312 | 5/2 | 说明／背景 | 不新增来源、错误分类、警告阈值、自动定位、滚动动画或详情视觉样式。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-17 | 298 | G-CAND-312 | 5/3 | 说明／背景 | 异常与恢复主分组内部事件排布由G313后发裁决确定； | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-18 | 298 | G-CAND-312 | 5/4 | 说明／背景 | 已锁定的抓取功能与内容、端口卡片及其“两张同时展开”规则均不更改。 | in | src/web/dashboard/task-state.js:8 | tests/unit/web/task-state.test.js:87 |
| 298-19 | 298 | G-CAND-312 | 6/1 | 说明／背景 | 严格以v6.177-R42完整交接ZIP为唯一基线； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 298-20 | 298 | G-CAND-312 | 6/2 | 义务候选 | 原有303项G-CAND逐项逐字节保持不变，只新增G-CAND-312成为第304项； | 非义务 | — | 非义务：含「编号登记」，无产品可执行约束 |
| 298-21 | 298 | G-CAND-312 | 6/3 | 说明／背景 | GM292/FS42/PF121/禁重问88不改； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 298-22 | 298 | G-CAND-312 | 6/4 | 说明／背景 | 947份非V5源码逐文件字节及SHA256一致。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 298-23 | 298 | G-CAND-312 | 6/5 | 义务候选 | 继续保留G265撤销、未采纳的v6.178 G272排除、G266旧预览待验收、V08、全局七入口顺序及17项工程风险。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 298-24 | 298 | G-CAND-312 | 6/6 | 说明／背景 | S04仍为PAGING_LAYOUT_GRILL_ONLY / NOT_RUN / NOT_TESTED； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 298-25 | 298 | G-CAND-312 | 6/7 | 说明／背景 | 不制作HTML、不修改或运行项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 304-01 | 304 | G-CAND-318 | 1/1 | 义务候选 | 用户在S04-PG39明确选择A：用户在同一真实画师／同一任务ID及抓取轮次的「失败与恢复」时间线里手动展开某条较早的事件详情后，后台新增一条（或多条）**真实且有证据的**失败、重试或恢复事件，事件应依G313加入跨来源按发生时间倒序的时间线，**原先被用户手动展开的旧事件仍保持展开**，且仍只显示该旧事件本身对应的真实详细证据。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-02 | 304 | G-CAND-318 | 2/1 | 义务候选 | 不得因新事件到来将用户已展开的旧事件自动收起，不得改为自动展开最新事件或让新事件抢占原本手动查看的事件； | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-03 | 304 | G-CAND-318 | 2/2 | 义务候选 | G315「同一时间最多一条事件详情展开」继续有效，G314「详情在事件下方原位展开／重复点击同一事件可收起」继续有效。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-04 | 304 | G-CAND-318 | 3/1 | 说明／背景 | 若新事件恰好更新已有事件的恢复状态，事件摘要、时间、状态和真实证据按现有合法真实流程及时更新； | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-05 | 304 | G-CAND-318 | 3/2 | 义务候选 | 不得伪造新增事件、重复计算成功，也不得将局部恢复误写为任务整体完成。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-06 | 304 | G-CAND-318 | 3/3 | 义务候选 | 事件身份需稳定，不能因按时间重新排序导致展开的对象从旧事件错配到另一条事件。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-07 | 304 | G-CAND-318 | 4/1 | 义务候选 | 尊重G317跨画师／跨任务切换时新任务全部事件详情收起，以及G316首次手动打开「失败与恢复」主分组时全部事件详情默认收起； | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-08 | 304 | G-CAND-318 | 4/2 | 义务候选 | G318仅覆盖**同一任务运行期间实时新增事件时**已展开旧事件的保留场景。 | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 304-09 | 304 | G-CAND-318 | 4/3 | 义务候选 | 不得将「当前任务及来源进度」Y/P/D次级来源的独立规则改写到「失败与恢复」事件。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-10 | 304 | G-CAND-318 | 5/1 | 说明／背景 | 新事件插入不额外补偿旧事件屏幕锚点，依G319使列表自然下移； | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-11 | 304 | G-CAND-318 | 5/2 | 义务候选 | 不得抢焦点。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-12 | 304 | G-CAND-318 | 5/3 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 304-13 | 304 | G-CAND-318 | 5/4 | 义务候选 | G294/G295左右独立滚动、G288分内页滚动记忆、G310异常来源自动展开不强制滚动均有效且不受本轮改变。 | in | src/web/dashboard/task-state.js:93 | tests/e2e/dashboard/task-other-sources.spec.js:66；tests/unit/web/task-state.test.js:136 |
| 304-14 | 304 | G-CAND-318 | 6/1 | 义务候选 | 本轮唯一基线v6.177-R48完整交接ZIP，原309条G-CAND结构与内容逐条保持不变，仅追加G-CAND-318作为第310条； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 304-15 | 304 | G-CAND-318 | 6/2 | 义务候选 | GM292、FS42、PF121、DO_NOT_REASK88原样保留； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 304-16 | 304 | G-CAND-318 | 6/3 | 说明／背景 | 原947份非V5源码与R48逐字节SHA256一致。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 304-17 | 304 | G-CAND-318 | 6/4 | 义务候选 | G265撤销、v6.178 G272不纳入、G266旧预览不符待验收、V08、七个全局入口排序、17项真实性工程风险持续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 304-18 | 304 | G-CAND-318 | 6/5 | 义务候选 | 只登记Grill决定，不创建HTML、不修改、导入、运行或测试源码； | 非义务 | — | 非义务：含「不触碰源码声明」，无产品可执行约束 |
| 304-19 | 304 | G-CAND-318 | 6/6 | 说明／背景 | 阶段GRILL_ONLY / NOT_RUN / NOT_TESTED。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 305-01 | 305 | G-CAND-319 | 1/1 | 义务候选 | 用户明确选择S04-PG40=B：在同一真实画师／任务ID及轮次的「失败与恢复」时间线上，后台新增可信事件并按G313时间倒序插入列表顶部时，**不针对用户当前可见的旧事件执行滚动锚定、反向滚动补偿或自动滚动定位**； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-02 | 305 | G-CAND-319 | 1/2 | 义务候选 | 保持右侧任务详情滚动容器当时的数值/位置，不为保留旧事件的屏幕坐标额外校正。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-03 | 305 | G-CAND-319 | 2/1 | 义务候选 | 新增事件可以自然增加上方列表高度，使原先可见的旧事件在屏幕中下移、甚至暂时离开视野； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-04 | 305 | G-CAND-319 | 2/2 | 义务候选 | 需要用户自己滚动寻找，界面不得以「防止阅读跳动」为由私自补偿滚动，也不得自动滚动至顶部的新事件。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-05 | 305 | G-CAND-319 | 2/3 | 义务候选 | 这里「保持滚动数值」指应用不主动修改该滚动位置，不保证浏览器所有情况下的精确像素绝对恒定； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-06 | 305 | G-CAND-319 | 2/4 | 义务候选 | 若渲染机制自带滚动锚定，设计与验收须以本轮不锚定的明确选择为准，实际实现仍待工程验证。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-07 | 305 | G-CAND-319 | 3/1 | 义务候选 | G318（S04-PG39=A）在同任务后台新增事件时**用户原来手动展开的旧事件详情继续保持展开**，即使该事件被新内容挤出视野也不得自动收起或改为展开新事件； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-08 | 305 | G-CAND-319 | 3/2 | 义务候选 | G315同一时间最多一条事件详情、G314原位展开再次点击收起，仍完全有效。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-09 | 305 | G-CAND-319 | 4/1 | 说明／背景 | G313跨来源真实事件按发生时间倒序、G316首次手动进入失败恢复事件详情全收起、G317跨画师切换后新任务事件详情全收起，与本轮不冲突。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 305-10 | 305 | G-CAND-319 | 4/2 | 义务候选 | 保留事件真实ID、来源、任务及轮次对应，失败/恢复证据与异常标识完整； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-11 | 305 | G-CAND-319 | 4/3 | 说明／背景 | 不伪造事件或把部分恢复写成任务全部成功。 | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-12 | 305 | G-CAND-319 | 5/1 | 义务候选 | G294左右两栏独立滚动、G288各S04内页滚动记忆、G300左任务列表搜索/筛选标题随上下滑显隐、G301右主分组标题显隐、G304来源次级菜单上下滑显隐、G310异常来源自动展开不自动滚动以及G268端口卡片不自动滚动等其他现行Locked均保持原效力； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-13 | 305 | G-CAND-319 | 5/2 | 义务候选 | 本轮仅决定失败恢复时间线顶部插入新事件时的旧事件屏幕位置，不覆盖其他滚动场景。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 305-14 | 305 | G-CAND-319 | 6/1 | 说明／背景 | 本轮严格以v6.177-R49完整交接ZIP为唯一基线； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 305-15 | 305 | G-CAND-319 | 6/2 | 义务候选 | 原310条G-CAND逐项原样保留，只追加G-CAND-319为第311条； | in | src/web/dashboard/task-state.js:93；src/web/dashboard/TaskFailureTimeline.vue（无滚动补偿） | tests/unit/web/task-state.test.js:136；grep -n scroll TaskFailureTimeline.vue → 0 命中 |
| 305-16 | 305 | G-CAND-319 | 6/3 | 说明／背景 | GM292、FS42、PF121、DO_NOT_REASK88不变。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 305-17 | 305 | G-CAND-319 | 6/4 | 说明／背景 | 947份非V5源码逐文件SHA256与R49相同，未修改、导入、执行或测试源码； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 305-18 | 305 | G-CAND-319 | 6/5 | 说明／背景 | 不制作HTML。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 305-19 | 305 | G-CAND-319 | 6/6 | 义务候选 | G265撤销、v6.178 G272未纳入、G266预览不符待验收、V08、七全局入口顺序以及17项工程真实风险均保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 305-20 | 305 | G-CAND-319 | 6/7 | 说明／背景 | 状态GRILL_ONLY / NOT_RUN / NOT_TESTED。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 307-01 | 307 | G-CAND-321 | 1/1 | 说明／背景 | 用户明确选择S04-PG42=A。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-02 | 307 | G-CAND-321 | 1/2 | 义务候选 | 若用户正手动展开某条**尚未恢复的真实失败事件**详情，随后该故障有可信、可关联的实际恢复记录，并根据G320将原失败UI顶层条目合并进对应的恢复事件，则已展开状态应随**同一故障链身份**转移/承接到合并后的恢复顶层条目：保持该恢复条目的详情展开，立即能看到真实的原始失败、必要重试、恢复时间和实际恢复证据，不因条目显示形态变化迫使用户再次点击。 | out | — | out：无实现/无运行证据；tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-03 | 307 | G-CAND-321 | 1/3 | 说明／背景 | 此处是同一次故障链的状态继承，而不是自动展开另一条无关事件。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-04 | 307 | G-CAND-321 | 2/1 | 义务候选 | 严格继承G320恢复合并前提：**仅可验证同一任务ID、来源、轮次及同一次故障链**，且确实发生恢复时才允许合并并继承展开。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-05 | 307 | G-CAND-321 | 2/2 | 义务候选 | 恢复证据不足、无法可靠匹配的失败不得伪装成已恢复事件，也不得用“相同来源”粗暴迁移展开状态或误把局部恢复写成完整任务成功。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-06 | 307 | G-CAND-321 | 2/3 | 义务候选 | 所有失败/恢复底层事件、F13原始证据、真实时间和独立未解决异常继续保留。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-07 | 307 | G-CAND-321 | 3/1 | 义务候选 | 如果该次故障原先未由用户手动展开，则仅因为恢复合并**不应额外自动展开**恢复条目； | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-08 | 307 | G-CAND-321 | 3/2 | 义务候选 | 如果当前展开的是另一条真实故障，不能因无关故障恢复而抢占用户正在看的事件。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-09 | 307 | G-CAND-321 | 3/3 | 义务候选 | G315同一时刻最多展开一条的限制保持有效； | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-10 | 307 | G-CAND-321 | 3/4 | 义务候选 | 承接展开后仍可点击该恢复事件标题收起。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-11 | 307 | G-CAND-321 | 3/5 | 说明／背景 | G316首次进入全部收起、G317跨画师切换全部收起、G318实时新增事件不抢占旧事件等规则继续生效。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-12 | 307 | G-CAND-321 | 4/1 | 说明／背景 | G313/G320的外层跨来源真实事件时间倒序与“已恢复故障失败并入单个恢复条目”不变，合并后按**实际恢复时间**确定其时间线位置。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-13 | 307 | G-CAND-321 | 4/2 | 说明／背景 | 按G319：不主动滚动到新恢复条目，不为时间线插入/排序实施滚动补偿； | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-14 | 307 | G-CAND-321 | 4/3 | 说明／背景 | 按G310亦不自动滚动到异常来源。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-15 | 307 | G-CAND-321 | 4/4 | 义务候选 | 事件可能因真实时间倒序排序改变其屏幕位置，但展开状态只跟同一真实故障链绑定，不跟列表行索引绑定，避免把旧错误详情渲染到无关条目。 | out | — | out：无实现/无运行证据；tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-16 | 307 | G-CAND-321 | 5/1 | 说明／背景 | 合并恢复详情内部过程按G322以真实发生时间正序展示。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-17 | 307 | G-CAND-321 | 5/2 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 307-18 | 307 | G-CAND-321 | 5/3 | 义务候选 | 全部历史Locked按优先级保留，G320对G313/G315的**局部后发覆盖继续有效**； | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-19 | 307 | G-CAND-321 | 5/4 | 说明／背景 | G321不覆盖或撤销该覆盖，不修改来源进度、失败处理或实际重试功能。 | in | src/web/dashboard/task-state.js:102-133（orderTimeline 合并） | tests/unit/web/task-state.test.js:116（合并/排序）；无「展开状态随故障链继承」断言 |
| 307-20 | 307 | G-CAND-321 | 6/1 | 义务候选 | 严格以v6.177-R51完整交接ZIP为唯一基线，旧312条有效G-CAND逐项不动，只新增G-CAND-321为313条； | 非义务 | — | 非义务：含「编号登记」，无产品可执行约束 |
| 307-21 | 307 | G-CAND-321 | 6/2 | 说明／背景 | GM292、FS42、PF121、禁重问88不变； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 307-22 | 307 | G-CAND-321 | 6/3 | 说明／背景 | 947份非V5原始源码逐项SHA256与R51相同。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 307-23 | 307 | G-CAND-321 | 6/4 | 义务候选 | G265撤销、v6.178 G272不继承、G266旧预览待验收、V08、顶栏七入口顺序及17项真实性验证风险仍保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 307-24 | 307 | G-CAND-321 | 6/5 | 义务候选 | 仅Grill文档与打包，GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 307-25 | 307 | G-CAND-321 | 6/6 | 说明／背景 | 不制作HTML，不修改或运行项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 311-01 | 311 | G-CAND-325 | 1/1 | 说明／背景 | 用户明确选择S04-PG46=A。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-02 | 311 | G-CAND-325 | 1/2 | 义务候选 | 严格针对G320已由可信真实故障链证据确认恢复、并把相应失败与重试合并为同一条顶层“已恢复”事件的情况，该顶层事件的跨来源时间线排序锚点为**实际恢复确认时间**，而非该故障首次失败时间。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-03 | 311 | G-CAND-325 | 1/3 | 义务候选 | 外层继续遵守G313真实事件最新在前的倒序排列。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-04 | 311 | G-CAND-325 | 1/4 | 说明／背景 | 例如真实失败10:00、真实恢复确认10:30时，合并后的恢复顶层条目按10:30在跨来源事件时间线定位。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-05 | 311 | G-CAND-325 | 2/1 | 义务候选 | G320原有“按恢复事件真实发生时间参加倒序排序”本已与本次PG46=A一致：本轮是**正式解除PG46待决并细化确认**，不是推翻或修改G320，不得把它虚构成此前不存在或已实现、测试的功能； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-06 | 311 | G-CAND-325 | 2/2 | 义务候选 | 旧G-CAND-320、321、322、323、324原文逐条保持不变。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-07 | 311 | G-CAND-325 | 3/1 | 义务候选 | 原故障首次失败时间、各真实重试/失败时间、最终实际恢复确认时间及全部错误请求、恢复证据与真实来源/画师/任务ID/轮次/故障身份均保留； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-08 | 311 | G-CAND-325 | 3/2 | 说明／背景 | G322已确定合并事件展开后内部每一步**按真实发生时间正序**，与本轮外层**按恢复时间倒序**分属不同层级。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-09 | 311 | G-CAND-325 | 3/3 | 说明／背景 | G321合并后原手动展开的同一故障详情承接展开； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-10 | 311 | G-CAND-325 | 3/4 | 义务候选 | G323步骤摘要按需展开技术细节； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-11 | 311 | G-CAND-325 | 3/5 | 义务候选 | G324同条恢复事件内技术步骤最多同时开一个； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-12 | 311 | G-CAND-325 | 3/6 | 义务候选 | G315外层事件最多一个及G314原位展开保留。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-13 | 311 | G-CAND-325 | 4/1 | 义务候选 | 只在有真实恢复证据且与原故障可可靠关联时合并和按恢复时刻排序； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-14 | 311 | G-CAND-325 | 4/2 | 义务候选 | 尚未恢复、恢复时间/关联未知、仅局部恢复或不同故障，继续依G320与F13保留独立、真实状态与事件发生时间，不编造恢复确认时间/步骤/完整完成结论。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-15 | 311 | G-CAND-325 | 4/3 | 义务候选 | 如果恢复真实时间不能确认，不得伪造排序时间； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-16 | 311 | G-CAND-325 | 4/4 | 说明／背景 | 具体未知数据处理沿用现行真实数据边界而不擅自定义新算法。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-17 | 311 | G-CAND-325 | 5/1 | 义务候选 | 本轮只登记S04-PG46=A的**外层排序依据**，不额外决定恢复事件摘要要同时显示首次失败时间还是只展示恢复时间（PG47另议）、不改变时间线滚动补偿G319或G318新增事件保持展开，不调整主分组与来源进度规则； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 311-18 | 311 | G-CAND-325 | 5/2 | 说明／背景 | G320对G313/G315既有局部后发覆盖继续有效，既不撤销也不扩大。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-19 | 311 | G-CAND-325 | 6/1 | 说明／背景 | 唯一基线v6.177-R55完整交接ZIP； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 311-20 | 311 | G-CAND-325 | 6/2 | 义务候选 | 原有316条G-CAND原样逐条保留，只追加G-CAND-325成为第317条； | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 311-21 | 311 | G-CAND-325 | 6/3 | 义务候选 | GM292、FS42、PF121、禁重问88保持不变。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 311-22 | 311 | G-CAND-325 | 6/4 | 说明／背景 | 947份非V5原始源码字节与SHA256全部等于R55； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 311-23 | 311 | G-CAND-325 | 6/5 | 义务候选 | 仅更新交接MD、JSON、CSV、ZIP。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:87/116 |
| 311-24 | 311 | G-CAND-325 | 6/6 | 义务候选 | G265已撤销、v6.178 G272未采纳支线排除、G266旧预览待验收、V08、七个全局入口顺序及17项工程真实性风险继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 311-25 | 311 | G-CAND-325 | 6/7 | 说明／背景 | GRILL_ONLY/NOT_RUN/NOT_TESTED，不制作HTML、不修改或运行项目源码。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 312-01 | 312 | G-CAND-326 | 1/1 | 说明／背景 | 用户明确S04-PG47=A。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-02 | 312 | G-CAND-326 | 1/2 | 义务候选 | 仅针对G320已证实同一次故障并将相应失败合并进确认恢复事件的**外层顶层摘要**：优先同时显示该故障的真实首次失败时间与真实恢复确认时间（如“10:00首次失败 → 10:30确认恢复”），不必先展开详情才能看见故障的起止时间。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-03 | 312 | G-CAND-326 | 1/3 | 义务候选 | 该展示取证据对应的确切故障链，不应拿另一任务/来源/轮次/故障或未知缓存时间拼接。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-04 | 312 | G-CAND-326 | 2/1 | 义务候选 | 仅当首次失败时间与实际确认恢复时间均有可信记录、时间基准和先后可可靠核定、持续时间真实可计算时，摘要**可以**附显示实际故障持续时长（如30分钟）； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-05 | 312 | G-CAND-326 | 2/2 | 义务候选 | 未核实、缺失或无法比较的时间/历时，明确未知或不展示计算值，绝不能伪造时刻、推断持续时长或把局部恢复伪装为整项完成。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-06 | 312 | G-CAND-326 | 2/3 | 义务候选 | 时间展示不得删除F13错误与恢复的真实证据。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-07 | 312 | G-CAND-326 | 3/1 | 说明／背景 | G325外层跨来源时间线仍按**实际恢复确认时间**最新在前排序； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-08 | 312 | G-CAND-326 | 3/2 | 义务候选 | 同时显示首次失败时间只是摘要的补充，不改变排序锚点。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-09 | 312 | G-CAND-326 | 3/3 | 义务候选 | G322合并事件内部仍严格按真实发生时间从早到晚展示故障、重试、再次失败与确认恢复过程，外层倒序与内层正序保持明确分层。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-10 | 312 | G-CAND-326 | 4/1 | 义务候选 | G320对G313/G315的局部后发覆盖继续有效：只有可靠关联并真实恢复的同次故障才合并展示，未恢复/仅部分恢复/无可靠关联的失败维持真实独立事件； | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-11 | 312 | G-CAND-326 | 4/2 | 说明／背景 | 底层真实日志完整。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-12 | 312 | G-CAND-326 | 4/3 | 义务候选 | G321同一故障恢复合并后保留原先手动展开，G323逐步骤摘要按需展开证据，G324同条恢复事件内部技术步骤最多单开，G314外层原位展开、G315外层单开均保持。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-13 | 312 | G-CAND-326 | 5/1 | 义务候选 | 本次仅锁定PG47=A的已合并恢复事件**摘要时间信息密度**； | 非义务 | — | 非义务：含「范围/效力声明」，无产品可执行约束 |
| 312-14 | 312 | G-CAND-326 | 5/2 | 义务候选 | 不额外变更故障合并算法、历史数据、默认主分组展开、次级来源卡、时间线新事件滚动G319、跨画师G317或其他UI。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-15 | 312 | G-CAND-326 | 5/3 | 说明／背景 | PG48另询最近一轮成果主分组内部组织，不在本轮代选。 | in | src/web/dashboard/task-state.js:93 | tests/unit/web/task-state.test.js:116 |
| 312-16 | 312 | G-CAND-326 | 5/4 | 义务候选 | 此前有效G-CAND原文逐条保留。 | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 312-17 | 312 | G-CAND-326 | 6/1 | 义务候选 | 唯一基线v6.177-R56完整交接ZIP：原有317条G-CAND原样逐条保留，只追加G-CAND-326成为318条； | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 312-18 | 312 | G-CAND-326 | 6/2 | 说明／背景 | GM292/FS42/PF121/禁重问88不变； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 312-19 | 312 | G-CAND-326 | 6/3 | 说明／背景 | 947份非V5原始源码字节及SHA256全部与R56一致。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 312-20 | 312 | G-CAND-326 | 6/4 | 义务候选 | G265撤销、v6.178 G272排除、G266旧预览待整体验收、V08、七个全局入口顺序及17项工程真实性风险继续保留。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 312-21 | 312 | G-CAND-326 | 6/5 | 说明／背景 | GRILL_ONLY/NOT_RUN/NOT_TESTED； | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 312-22 | 312 | G-CAND-326 | 6/6 | 说明／背景 | 不制作HTML、不修改或运行项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 314-01 | 314 | G-CAND-328 | 1/1 | 说明／背景 | 用户明确S04-PG49=B。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-02 | 314 | G-CAND-328 | 1/2 | 义务候选 | 在「抓取任务」页右侧真实选定任务的“最近一轮成果”主分组内，将Y来源YID、P来源PID、D来源DID对应的抓取/收录成果模块，在**实际可读、可操作的宽屏可用区域**横向并排，按Y→P→D先后顺序； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-03 | 314 | G-CAND-328 | 1/3 | 义务候选 | 当容器/窗口/设备变窄以致三列难以清楚呈现真实数字和必要控件时，自动改为纵向上下排列（Y→P→D），避免压缩、裁切、横向溢出或隐藏合法数据。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-04 | 314 | G-CAND-328 | 1/4 | 义务候选 | 宽/窄切换基于真正可用布局空间，不预设固定屏幕像素阈值； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-05 | 314 | G-CAND-328 | 1/5 | 说明／背景 | 自适应细节留待实施验证。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 314-06 | 314 | G-CAND-328 | 2/1 | 义务候选 | 仅针对“**最近一轮成果**”内的来源抓取成果模块； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-07 | 314 | G-CAND-328 | 2/2 | 义务候选 | 不覆盖G304（PG25）“**当前任务及来源进度**”Y/P/D次级来源**始终上下纵排**这一不同主分组的既有Locked，也不影响G293/294/297/298/299关于抓取任务左35%右65%起始比例、可拖动、右侧独立滚动、窄屏任务列表/详情切换及真实容器尺寸约束。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-08 | 314 | G-CAND-328 | 2/3 | 义务候选 | 不能把本轮来源成果横排错误传播到来源进度、端口卡片或其他内页。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-09 | 314 | G-CAND-328 | 3/1 | 义务候选 | 严格继承G327（PG48=B）：各来源卡的真实标识必须写YID、PID、DID，不能一概叫PID； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-10 | 314 | G-CAND-328 | 3/2 | 义务候选 | 来源成果区域在前，整轮可信抓取/收录汇总在下； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-11 | 314 | G-CAND-328 | 3/3 | 义务候选 | 如果仍存在其他原有合法来源，应保持合法来源成果与可访问性，具体额外来源布局遵循适配而非暗中删除。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-12 | 314 | G-CAND-328 | 3/4 | 说明／背景 | 本轮不新定其他来源卡数或顺序。 | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 314-13 | 314 | G-CAND-328 | 3/5 | 义务候选 | 禁止将不同来源ID计数未经可信身份关联与去重直接相加冒称统一作品数。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-14 | 314 | G-CAND-328 | 4/1 | 义务候选 | 所有已Locked的真实来源抓取/收录数据、来源独有指标、部分/完整收录、新收录图片页数和正确任务ID/轮次必须保留，是否在默认卡内显示全部字段或摘要、详细信息怎样展开是下一道PG50待决，不能由本轮B代选； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-15 | 314 | G-CAND-328 | 4/2 | 义务候选 | 也不能为了保持三列而裁剪原有合法字段。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-16 | 314 | G-CAND-328 | 4/3 | 义务候选 | S04仍仅呈现抓取/收录成果，不包含原图文件下载成果，G216及R58纠偏边界、总菜单独立下载结果入口不变。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-17 | 314 | G-CAND-328 | 5/1 | 义务候选 | 保留PG01—PG48全部有效现行Locked及其后发覆盖，尤其G320—G326失败/恢复事件展示与G327来源ID标签； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:136；tests/e2e/dashboard/task-last-round.spec.js:17 |
| 314-18 | 314 | G-CAND-328 | 5/2 | 说明／背景 | G265撤销、v6.178 G272排除、G266旧预览待整体验收、V08、全局七入口排布及17项工程真实性风险仍为原状态，不产生替代决定。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 314-19 | 314 | G-CAND-328 | 5/3 | 义务候选 | 本轮仅Grill记录，不制作HTML、不修改或运行源码； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 314-20 | 314 | G-CAND-328 | 5/4 | 说明／背景 | GRILL_ONLY / NOT_RUN / NOT_TESTED。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 314-21 | 314 | G-CAND-328 | 6/1 | 义务候选 | 唯一基线v6.177-R59完整交接ZIP：之前319条G-CAND内容原样保留，只追加本条G-CAND-328至320条； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 314-22 | 314 | G-CAND-328 | 6/2 | 说明／背景 | GM292/FS42/PF121/禁重问88不变； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 314-23 | 314 | G-CAND-328 | 6/3 | 说明／背景 | 947份非V5源码逐文件字节及SHA256与R59一致。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 319-01 | 319 | G-CAND-333 | 1/1 | 义务候选 | 用户明确S04-PG54选择B：在「抓取任务」右侧“最近一轮成果”主分组已经展开、其YID/PID/DID某个**来源成果详情**也已经在三卡下方通栏展开时，切换左侧真实画师/真实任务，若新任务最近一轮确实存在**相同来源类型**，该来源详情继续保持展开，但内容**全部替换成新画师、新真实任务ID和对应最新轮次的来源抓取/收录真实数据**。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-02 | 319 | G-CAND-333 | 1/2 | 说明／背景 | 例（假设）：画师A第8轮PID新增4、图片页12； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-03 | 319 | G-CAND-333 | 1/3 | 义务候选 | 切换画师B第3轮也有P来源，仍展开PID，显示B第3轮真实新增8个PID、图片页19，不得残留A旧数据。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-04 | 319 | G-CAND-333 | 1/4 | 义务候选 | 不能仅保留旧标题或旧数值，也不能混合新旧轮次指标。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-05 | 319 | G-CAND-333 | 2/1 | 义务候选 | 如果新任务的最近一轮**根本没有之前已展开的该来源**，则三个来源的通栏成果详情全部收起，保留新任务确实存在的YID/PID/DID来源摘要卡和整轮可信抓取汇总，不凭空构造不存在来源，不强制打开其他来源。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-06 | 319 | G-CAND-333 | 2/2 | 义务候选 | 原本所有来源详情均收起时，跨任务切换仍全收起，不能因本次决定自动打开新来源。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-07 | 319 | G-CAND-333 | 2/3 | 义务候选 | 本轮不替用户决定“新任务尚无任何有效最近轮次”等未验收的特殊展示，必须如实呈现缺失/未知。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-08 | 319 | G-CAND-333 | 3/1 | 说明／背景 | 严格限定范围：这是“**最近一轮成果**”内部**次级来源成果通栏详情**的跨画师/任务切换行为。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-09 | 319 | G-CAND-333 | 3/2 | 说明／背景 | G302规定的是上一级右侧主分组按类型跨真实任务继承，仍有效； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-10 | 319 | G-CAND-333 | 3/3 | 说明／背景 | 若上一级主分组本来全收起，遵守G303，不因本轮主动打开它。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-11 | 319 | G-CAND-333 | 3/4 | 义务候选 | 与“**当前任务及来源进度**”G311/G312的异常优先继承是不同主分组的独立规则，不交叉套用，也不更改“失败与恢复”G317的跨画师事件全部收起。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-12 | 319 | G-CAND-333 | 4/1 | 义务候选 | G327/PG48 B：先显示来源YID/PID/DID后放整轮可信抓取汇总，ID不能混称PID、不能把不同来源ID直接加为已去重统一作品总数； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-13 | 319 | G-CAND-333 | 4/2 | 说明／背景 | G328/PG49 B成果卡宽屏三列并排、窄屏纵排； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-14 | 319 | G-CAND-333 | 4/3 | 义务候选 | G329/PG50 A来源卡默认关键抓取摘要； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-15 | 319 | G-CAND-333 | 4/4 | 说明／背景 | G330/PG51 B详细成果在三来源卡整体下方通栏展开； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-16 | 319 | G-CAND-333 | 4/5 | 义务候选 | G331/PG52 A同时只开一个来源，点击新来源替换旧来源； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-17 | 319 | G-CAND-333 | 4/6 | 义务候选 | G332/PG53 A再次点已开同来源即可收起。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-18 | 319 | G-CAND-333 | 4/7 | 义务候选 | 所有上述规则与真实指标保留。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-19 | 319 | G-CAND-333 | 5/1 | 义务候选 | G214/G216/G219/G255及R58纠偏继续适用：S04仪表盘仅显示抓取/收录成果，不包含图片文件下载结果、已下载文件计数或原图下载进度，下载结果由总菜单独立入口管理，原有合法菜单入口保留； | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-20 | 319 | G-CAND-333 | 5/2 | 义务候选 | 不存在或不能核实的数值不造数。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-21 | 319 | G-CAND-333 | 5/3 | 说明／背景 | G320—G326关于真实故障恢复合并、外层时间线与内部故障证据的全部后发覆盖不变。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-22 | 319 | G-CAND-333 | 6/1 | 义务候选 | 本轮只Locked S04-PG54=B，不扩展浏览器刷新/重启后的次级展开保存范围（当前仅继承G286/G291及已Locked的具体状态规则）； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 319-23 | 319 | G-CAND-333 | 6/2 | 义务候选 | 整轮可信抓取成果汇总的信息密度依G334—G339后发裁决。 | in | src/web/dashboard/task-state.js:143 | tests/unit/web/task-state.test.js:144 |
| 319-24 | 319 | G-CAND-333 | 6/3 | 义务候选 | G265撤销、v6.178 G272排除支线、G266旧预览待整体验收、V08、已锁定的G479全局入口顺序及仍须核验的17项工程真实性风险保持原状态。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 319-25 | 319 | G-CAND-333 | 6/4 | 说明／背景 | 严格GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、运行或测试原947份项目源码。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 319-26 | 319 | G-CAND-333 | 7/1 | 义务候选 | 唯一基线v6.177-R64完整交接ZIP：原324条有效G-CAND完整原样保留，只追加G333至325项，GM292/FS42/PF121/禁重问88不变； | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 319-27 | 319 | G-CAND-333 | 7/2 | 说明／背景 | 947份原始非V5源码逐项SHA256与R64一致，ZIP CRC与SHA256SUMS中每个文件逐一复核。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 320-01 | 320 | G-CAND-334 | 1/1 | 义务候选 | 用户明确S04-PG55选择A：在“抓取任务”右侧“最近一轮成果”主分组中，先展示YID/PID/DID来源成果摘要卡（以及如用户所选的单个通栏来源详情），**其下的「整轮可信抓取成果汇总」应当默认直接完整显示全部已有合法且可核实的整轮抓取/收录指标**，包括在真实来源证据支持时的新增收录、去重、图片页收录、完整与部分收录、部分成功等对应口径信息。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-02 | 320 | G-CAND-334 | 1/2 | 义务候选 | 不得只给少量数字、把其余指标藏在“查看完整汇总”二次折叠里； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-03 | 320 | G-CAND-334 | 1/3 | 义务候选 | 用户进入已展开的最近一轮成果主分组后即可阅读全部汇总内容，必要时滚动右侧独立滚动区域。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-04 | 320 | G-CAND-334 | 2/1 | 义务候选 | 例（**纯假设且需要有一致口径的真实证据**）：某画师本轮Y新YID7、P新PID4、D新DID3，来源卡按已锁定显示； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-05 | 320 | G-CAND-334 | 2/2 | 义务候选 | 整轮汇总若存在可验证新收录图片页42、完整收录作品12、部分收录作品2，则这些指标**全部直接显示**，不需要第二次点“展开完整汇总”。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-06 | 320 | G-CAND-334 | 2/3 | 义务候选 | 此例数值绝不代表真实运行记录，也绝不表示YID+PID+DID可直接相加为统一去重作品数； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-07 | 320 | G-CAND-334 | 2/4 | 义务候选 | 如实际无法可信跨来源关联去重，应分别报告各来源计数、标明汇总未知/不可直接合计，而非伪造数字。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-08 | 320 | G-CAND-334 | 3/1 | 义务候选 | 本轮只决定**整轮汇总的默认可见指标范围**，不新增任何计算逻辑、要求编造不可获取字段或擅自重定义来源指标； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 320-09 | 320 | G-CAND-334 | 3/2 | 义务候选 | 无可信证据的数据应显示未知/不可核实或沿用合法缺失提示，不用0代替未知。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-10 | 320 | G-CAND-334 | 3/3 | 义务候选 | 整轮成果汇总按G335以重点数值卡在上、其他指标列表在下排列。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-11 | 320 | G-CAND-334 | 3/4 | 说明／背景 | 。 | 非义务 | — | 非义务：含「空句」，无产品可执行约束 |
| 320-12 | 320 | G-CAND-334 | 4/1 | 义务候选 | 维持G327/PG48 B：按YID、PID、DID区分来源，来源成果先显示，整轮汇总最后显示； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-13 | 320 | G-CAND-334 | 4/2 | 说明／背景 | G328/PG49 B：来源卡宽屏三列并排窄屏纵向； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-14 | 320 | G-CAND-334 | 4/3 | 义务候选 | G329/PG50 A：三个来源卡默认只显示关键抓取数字； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-15 | 320 | G-CAND-334 | 4/4 | 说明／背景 | G330/PG51 B：来源详情在三卡下方通栏； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-16 | 320 | G-CAND-334 | 4/5 | 义务候选 | G331/PG52 A：新来源替换旧来源，最多一个展开； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-17 | 320 | G-CAND-334 | 4/6 | 说明／背景 | G332/PG53 A：再次点击当前来源收起； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-18 | 320 | G-CAND-334 | 4/7 | 说明／背景 | G333/PG54 B：跨画师任务时若新任务同来源存在则继承展开类型并全部刷新正确任务轮次数据，否则收起。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-19 | 320 | G-CAND-334 | 4/8 | 义务候选 | G302/G303主分组的展开继承规则及其他主分组独立操作均不变。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-20 | 320 | G-CAND-334 | 5/1 | 义务候选 | 维持G214/G216/G219/G255与R58范围纠偏：S04仪表盘只有抓取与收录成果，**没有原图/图片文件下载结果、下载成功作品数、已下载文件数或图片文件下载进度**； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-21 | 320 | G-CAND-334 | 5/2 | 说明／背景 | 总菜单中单独的下载结果入口及其他已有合法功能维持不变。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-22 | 320 | G-CAND-334 | 5/3 | 义务候选 | 抓取成果的PID等作品ID与图片页收录、完整/部分等不同计量口径不能混称。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-23 | 320 | G-CAND-334 | 6/1 | 义务候选 | 维持G320—G326关于可信故障恢复后合并、同一故障证据保留、外层恢复确认时间排序、内部处理步骤正序、单开折叠及双时间摘要的全部后发覆盖； | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-24 | 320 | G-CAND-334 | 6/2 | 说明／背景 | 不恢复被覆盖的旧展示约束。 | in | src/server/crawl/counters.js:117；src/server/crawl/repository.js:245 | tests/integration/crawl/counters-settlement.test.js:243 |
| 320-25 | 320 | G-CAND-334 | 6/3 | 义务候选 | G265撤销、v6.178 G272排除支线、G266旧预览待整体验收、V08、顶栏入口顺序及17项工程真实性风险保持现状。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 320-26 | 320 | G-CAND-334 | 6/4 | 说明／背景 | 严格GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、运行或测试原947份项目源码。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 320-27 | 320 | G-CAND-334 | 7/1 | 义务候选 | 本轮唯一基线为v6.177-R65完整交接ZIP：325条原有效G-CAND规则逐条原样保留，只追加G334至326项； | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 320-28 | 320 | G-CAND-334 | 7/2 | 说明／背景 | GM292/FS42/PF121/禁重问88不变。 | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 320-29 | 320 | G-CAND-334 | 7/3 | 说明／背景 | 947份非V5原始源码逐项SHA256与R65一致，全ZIP CRC及SHA256SUMS逐文件校验。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 323-01 | 323 | G-CAND-337 | 1/1 | 义务候选 | 用户明确S04-PG58选择A：在「抓取任务」→「最近一轮成果」→「整轮可信抓取成果汇总」顶部的**三个固定重点指标卡位**，自左至右固定为①**新收录图片页**（单位：页），②**完整收录作品**（单位：个），③**部分收录作品**（单位：个）。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-02 | 323 | G-CAND-337 | 1/2 | 义务候选 | 此三项名称、顺序、含义现已Locked，不再视为可轮换的示例项。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-03 | 323 | G-CAND-337 | 1/3 | 义务候选 | 适用选中画师及其真实最近轮次，不得跨画师、轮次混算。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-04 | 323 | G-CAND-337 | 1/4 | 义务候选 | 只展示抓取/收录成果，绝非图片文件下载数量或下载成功数。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-05 | 323 | G-CAND-337 | 2/1 | 义务候选 | G336/PG57=B继续有效：三个位置即使缺少可信数据也保持原位，逐卡明确标记“未知/待核实”，不能用0、空白、臆测值代替未知； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-06 | 323 | G-CAND-337 | 2/2 | 义务候选 | 确实可核实为零时才显示0。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-07 | 323 | G-CAND-337 | 2/3 | 义务候选 | 不以另一个指标补位，不因缺数改变固定指标名称和顺序。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-08 | 323 | G-CAND-337 | 2/4 | 说明／背景 | 示例（纯假设、非运行数据）：新收录图片页42页，完整收录作品12个，部分收录作品未知/待核实； | 非义务 | — | 非义务：含「显式假设数据」，无产品可执行约束 |
| 323-09 | 323 | G-CAND-337 | 2/5 | 说明／背景 | 第三卡不消失。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-10 | 323 | G-CAND-337 | 3/1 | 义务候选 | 上述三项的统计只能基于现有合法记录和可验证口径：图片页须为本轮**新成功抓取/收录**的页面，而非原图文件下载页； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-11 | 323 | G-CAND-337 | 3/2 | 义务候选 | 完整/部分收录作品须按真实归档/抓取结算状态分别显示，不得把尝试抓取、失败、重复、多来源同一作品或尚未结束的记录虚构为成功。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-12 | 323 | G-CAND-337 | 3/3 | 义务候选 | 不可靠的跨来源YID/PID/DID身份映射不能直接加和冒充唯一作品总数； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-13 | 323 | G-CAND-337 | 3/4 | 义务候选 | 无法可信求得汇总则在对应卡位显示未知/待核实。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-14 | 323 | G-CAND-337 | 3/5 | 义务候选 | 单位、来源、去重、轮次、证据状态保持一致。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-15 | 323 | G-CAND-337 | 4/1 | 义务候选 | G334/PG55=A及G335/PG56=A继续有效：三个重点数字卡片在上，下方**其他全部合法且可核实的抓取成果指标默认完整可见**，无须再点击“展开整轮汇总”； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-16 | 323 | G-CAND-337 | 4/2 | 义务候选 | 未纳入三张固定卡的合法抓取字段不得删除、遗漏或藏入其他页面。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-17 | 323 | G-CAND-337 | 4/3 | 义务候选 | G327—G333：上方独立来源卡YID/PID/DID（宽屏并排、窄屏纵排，详情在三卡下方通栏单开、同卡再点击收起，跨画师继承相同存在来源）与整轮汇总这三张KPI卡明确不同层，彼此排布/展开规则不混淆。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-18 | 323 | G-CAND-337 | 5/1 | 义务候选 | G214/G216/G219/G255及R58纠偏继续有效：S04仪表盘只显示抓取/收录，不展示原图文件下载成果； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-19 | 323 | G-CAND-337 | 5/2 | 义务候选 | 总菜单独立下载结果入口不受影响。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-20 | 323 | G-CAND-337 | 5/3 | 说明／背景 | G320—G326关于已恢复失败并入恢复事件、真实时间及展开的后发覆盖不变； | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-21 | 323 | G-CAND-337 | 5/4 | 说明／背景 | G265撤销、G272排除支线、G266旧预览待后续整体验收、V08及其他未决工程事项均不改变。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 323-22 | 323 | G-CAND-337 | 6/1 | 义务候选 | 本轮只解决PG58的**三个固定重点指标名称及顺序**； | 非义务 | — | 非义务：含「本轮范围限定」，无产品可执行约束 |
| 323-23 | 323 | G-CAND-337 | 6/2 | 说明／背景 | 三卡窄屏布局依G338后发规则。 | in | src/web/dashboard/task-state.js:169；src/web/dashboard/labels.js:238 | tests/unit/web/task-state.test.js:163 |
| 323-24 | 323 | G-CAND-337 | 6/3 | 义务候选 | 以v6.177-R68完整ZIP为唯一基线，原328条G-CAND保持逐条原样，仅追加G-CAND-337（现行329条）； | 非义务 | — | 非义务：含「原文保留声明」，无产品可执行约束 |
| 323-25 | 323 | G-CAND-337 | 6/4 | 说明／背景 | GM292/FS42/PF121/DO_NOT_REASK88不变； | 非义务 | — | 非义务：含「既有裁决沿用声明」，无产品可执行约束 |
| 323-26 | 323 | G-CAND-337 | 6/5 | 说明／背景 | 947份原始非V5源码逐项SHA256与R68一致，ZIP全成员CRC及SHA256SUMS验证。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 323-27 | 323 | G-CAND-337 | 6/6 | 说明／背景 | GRILL_ONLY / NOT_RUN / NOT_TESTED，不制作HTML，不修改、运行或测试项目源码。 | 非义务 | — | 非义务：含「GRILL_ONLY/NOT_RUN 标记」，无产品可执行约束 |
| 433-01 | 433 | G-CAND-454 | 1/1 | 义务候选 | 【S04-PG174=A/G454本次唯一改动：三来源摘要卡视觉】仅「抓取任务」→所选真实画师/任务→「最近一轮成果」中的YID/PID/DID三来源抓取/收录摘要卡，宽屏依据G328可并排且满足真实可读空间时，三张卡视觉上紧贴为连续三栏，卡片之间间距为0，YID\ | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-02 | 433 | G-CAND-454 | 1/2 | 义务候选 | 每张卡在业务和操作上仍为独立来源摘要入口； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-03 | 433 | G-CAND-454 | 1/3 | 义务候选 | 不把YID/PID/DID视为可互换身份，也不修改G327先来源后整轮汇总的层级。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-04 | 433 | G-CAND-454 | 1/4 | 义务候选 | 视觉风格呼应G452/G453，但统计对象不同，绝不能相互挪用数据。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-05 | 433 | G-CAND-454 | 2/1 | 义务候选 | 【窄屏和其他合法来源继续有效】依G328，三栏在真实可用空间不足以保证内容与操作清晰时，维持YID→PID→DID一张占一行的自适应纵排； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-06 | 433 | G-CAND-454 | 2/2 | 说明／背景 | 此时以两处横向分隔线替代竖线，三卡间不额外留空隙，不裁掉真实关键数字、状态或入口。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-07 | 433 | G-CAND-454 | 2/3 | 义务候选 | 若已存在其他合法来源，仍按原有真实来源分组和容器适配显示，不能硬塞进三来源卡、伪造来源或删掉可用功能； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-08 | 433 | G-CAND-454 | 2/4 | 义务候选 | 具体切换宽度未Locked，需按实际可读空间验收。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-09 | 433 | G-CAND-454 | 3/1 | 义务候选 | 【G329—G333详情机制原样保留】来源摘要默认仅真实关键抓取/收录数字和必要状态； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-10 | 433 | G-CAND-454 | 3/2 | 说明／背景 | 点击来源详情入口时在**整个三来源摘要卡区域下方**打开**一处通栏**真实完整指标，不在狭窄单卡内展开； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-11 | 433 | G-CAND-454 | 3/3 | 说明／背景 | 同时至多一组详情，点击不同来源替换通栏内容，重复点击已开来源则收起； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-12 | 433 | G-CAND-454 | 3/4 | 义务候选 | 跨真实任务切换时只在新任务确实有同类型来源时继承并刷新为新任务/真实最近轮次数据，无对应来源则全收起。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-13 | 433 | G-CAND-454 | 3/5 | 义务候选 | 完整整轮可信汇总仍位于来源详情之后； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-14 | 433 | G-CAND-454 | 3/6 | 义务候选 | 不得因零间距样式修改交互、来源/任务身份、展开状态或信息完整性。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-15 | 433 | G-CAND-454 | 4/1 | 说明／背景 | 【真实抓取/收录、去重与下载业务隔离】G216/G327/G355及所有合法来源规则不变：Y来源YID、P来源PID、D来源DID各自正确标识； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-16 | 433 | G-CAND-454 | 4/2 | 说明／背景 | 不直接求和冒充跨源去重作品； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-17 | 433 | G-CAND-454 | 4/3 | 义务候选 | 本轮无真实证据的数字显示未知/待核实，只有确认真零才能为0； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-18 | 433 | G-CAND-454 | 4/4 | 义务候选 | 抓取/入库与实际图片文件下载始终分离。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-19 | 433 | G-CAND-454 | 4/5 | 说明／背景 | 不新增统计字段、改变任务后发覆盖或隐藏已有合法详细信息。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-20 | 433 | G-CAND-454 | 5/1 | 义务候选 | 【相邻卡边界视觉限定】本次A只替换来源卡此前彼此留间距的视觉边界为0间距及两条分隔线，明确限定于G327—G333所属最近一轮来源摘要卡； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-21 | 433 | G-CAND-454 | 5/2 | 义务候选 | 不覆盖G304“当前任务及来源进度”独立纵排来源项、不覆盖G222/G252/G257端口卡、不覆盖G452整批次3KPI或G453整轮3KPI已锁样式。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-22 | 433 | G-CAND-454 | 5/3 | 义务候选 | 如旧规则称“独立卡”，独立表示业务及点击对象仍独立，不代表必须保留旧物理间距。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-23 | 433 | G-CAND-454 | 5/4 | 说明／背景 | 不存在新的互斥业务Locked。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-24 | 433 | G-CAND-454 | 6/1 | 说明／背景 | 【R176/R182与纯Grill边界】G442—G445通知额外键盘适配仍撤销，PG164仍取消，PG170仍撤题禁重问； | 非义务 | — | 非义务：含「过程标记」，无产品可执行约束 |
| 433-25 | 433 | G-CAND-454 | 6/2 | 义务候选 | R182对G428离开可见成果页清除通知的澄清生效，G115/G117/G415部分后发覆盖不变。 | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-26 | 433 | G-CAND-454 | 6/3 | 义务候选 | G422未来新增UI动画如有则150ms Ease-out，本轮没有要求添加动画； | in | src/web/dashboard/labels.js:228 | tests/unit/web/task-state.test.js:163；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 433-27 | 433 | G-CAND-454 | 6/4 | 义务候选 | 所有947份源码原字节保留，禁止制作HTML或修改、导入、运行源码。 | 非义务 | — | 非义务：含「交接基线/字节保留声明」，无产品可执行约束 |
| 435-01 | 435 | G-CAND-456 | 1/1 | 义务候选 | 【用户明确“那就直接复制”——PG176/G456已最终决定】将此前已Locked G337/PG58=A 的整轮可信汇总前三项**配置**直接复用于独立 S04「抓取成果」内页 G355/G452 的【当前整个真实抓取批次】三张顶部重点指标卡。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-02 | 435 | G-CAND-456 | 1/2 | 义务候选 | 自左向右固定为 ①「新收录图片页」（单位：页），②「完整收录作品」（单位：个），③「部分收录作品」（单位：个）。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-03 | 435 | G-CAND-456 | 1/3 | 说明／背景 | 名称、含义、顺序、单位与G337严格一致； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-04 | 435 | G-CAND-456 | 1/4 | 说明／背景 | G452三张卡无间隔、相邻两竖线视觉不变。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-05 | 435 | G-CAND-456 | 1/5 | 义务候选 | 本轮用户明确不再对相同三项指标重新A/B选型； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-06 | 435 | G-CAND-456 | 1/6 | 说明／背景 | PG176的本次直接复制等价于原候选A，由用户本人而非系统代选。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-07 | 435 | G-CAND-456 | 2/1 | 说明／背景 | 【复制配置、绝不复制统计值或统计对象】G337原范围仍严格是「抓取任务→最近一轮成果」中**选中画师的真实最近轮次**； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-08 | 435 | G-CAND-456 | 2/2 | 义务候选 | G456新范围仅是独立「抓取成果」页**当前整个真实批次**的多真实画师/多任务/多轮次可信抓取与收录汇总。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-09 | 435 | G-CAND-456 | 2/3 | 义务候选 | 两处各自独立按真实范围计算，不能把最近一轮已显示的数字拷贝到整批次卡； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-10 | 435 | G-CAND-456 | 2/4 | 义务候选 | 不能把不同批次/画师/轮次直接无证据相加。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-11 | 435 | G-CAND-456 | 2/5 | 说明／背景 | 任何样例的42页/12个/2个都不是真实软件数据。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-12 | 435 | G-CAND-456 | 3/1 | 义务候选 | 【本批次三项KPI的可信口径】新收录图片页必须是当前真实批次有可核实证据的**新成功抓取/收录页面**，不是原图文件下载页。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-13 | 435 | G-CAND-456 | 3/2 | 义务候选 | 完整收录作品与部分收录作品必须基于本批次真实结算状态，分别统计符合定义的作品，不把失败、重复、尝试记录或未知状态冒充成功收录。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-14 | 435 | G-CAND-456 | 3/3 | 义务候选 | 跨YID/PID/DID来源作品身份必须存在可靠关联/去重依据，不可靠或无法明确批次归属的合计不得包装为已去重的统一作品数。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-15 | 435 | G-CAND-456 | 3/4 | 义务候选 | 任何KPI若不能按要求可信算出，保持该卡位并明确显示「未知／待核实」，不能代以0； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-16 | 435 | G-CAND-456 | 3/5 | 义务候选 | 实际证明确认为零时才显示0； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-17 | 435 | G-CAND-456 | 3/6 | 说明／背景 | 绝不拿文件下载成功数替代抓取/收录成果。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-18 | 435 | G-CAND-456 | 4/1 | 说明／背景 | 【三卡布局与数据层级持续遵守原有效Locked】G452恰好三卡、无间隔、两条竖线； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-19 | 435 | G-CAND-456 | 4/2 | 说明／背景 | G451整批次顶部总览随主成果页自然滚走； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-20 | 435 | G-CAND-456 | 4/3 | 义务候选 | G355整批次可信总览位于本页画师和来源详细成果之前； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-21 | 435 | G-CAND-456 | 4/4 | 说明／背景 | G356/G371等真实画师与来源详情、搜索/筛选、分组功能不变。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-22 | 435 | G-CAND-456 | 4/5 | 义务候选 | G337/G338/G453的最近一轮相同三项指标、窄屏纵排及零间隔竖线视觉仍各在原范围保持，G454来源三卡、G455端口独立卡严格隔离。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-23 | 435 | G-CAND-456 | 4/6 | 义务候选 | 三张卡以外全部合法、可核实的抓取/收录及真实去重信息必须继续可见和可追溯，不因为未列入顶部三卡而删去。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-24 | 435 | G-CAND-456 | 5/1 | 义务候选 | 【仅指标配置与范围，此轮不擅定剩余排布】G452原先“整批次三卡具体指标尚待后续用户选择”被此次用户明确直接复制的G456所填补； | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 435-25 | 435 | G-CAND-456 | 5/2 | 说明／背景 | 是该未决字段的正式新增决定，**不是**改写或撤销G452其他规则，亦不修改G337历史原文。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-26 | 435 | G-CAND-456 | 5/3 | 义务候选 | 独立成果页三卡在窄屏如何排布、是否可点击下钻、分隔线外观等此前G452明确留待后续，仍应独立排重，不能自动借用G338或假定新增交互。 | 非义务 | — | 非义务：含「待后续/另议」，无产品可执行约束 |
| 435-27 | 435 | G-CAND-456 | 6/1 | 义务候选 | 【撤销纠错永久保留】R176中G442—G445用户已撤销、PG164取消且禁重问，R182中PG170因重复撤题禁重问、G428离开可见成果页清除旧提示的用户澄清继续有效； | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-28 | 435 | G-CAND-456 | 6/2 | 义务候选 | G115/G117/G415部分后发覆盖与5条历史完全失效保持。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-29 | 435 | G-CAND-456 | 6/3 | 义务候选 | G422新增动画150ms Ease-out标准保持但此轮不新增动画。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-30 | 435 | G-CAND-456 | 6/4 | 义务候选 | 原88条DO_NOT_REASK和R176撤销台账原字节保留。 | in | src/server/crawl/counters.js:141；src/server/crawl/repository.js:214 | tests/integration/crawl/counters-settlement.test.js:273/290；tests/e2e/dashboard/results-kpi.spec.js:40 |
| 435-31 | 435 | G-CAND-456 | 6/5 | 说明／背景 | 严格纯Grill，不制作HTML，不修改、导入、执行或测试947份项目源码。 | 非义务 | — | 非义务：含「不制作HTML声明」，无产品可执行约束 |
| 615-01 | 615 | GM-050（GM_F04.json） | 1/1 | 义务候选 | 批量抓取多位画师时某一画师失败不能卡住其余画师的后续处理； | in | src/server/crawl/scheduler.js:94；src/server/crawl/engine.js:76-79 | tests/integration/crawl/engine-egress.test.js:43 |
| 615-02 | 615 | GM-050（GM_F04.json） | 1/2 | 说明／背景 | 失败任务之后再重试。 | in | src/server/crawl/scheduler.js:94；src/server/crawl/engine.js:76-79 | tests/integration/crawl/engine-egress.test.js:43 |
| 616-01 | 616 | GM-058（GM_F04.json） | 1/1 | 说明／背景 | 后台重启后恢复并持续处理未完成的画师抓取管理状态和任务。 | in | src/server/crawl/rounds.js:15；src/server/crawl/scheduler.js:78；src/server/main.js:275 | tests/integration/crawl/rounds.test.js:74 |
| 617-01 | 617 | GM-059（GM_F04.json） | 1/1 | 说明／背景 | 日常抓取已有画师优先增量； | in | src/server/crawl/scope.js:7；src/server/main.js:273 | tests/unit/crawl/scope.test.js:6 |
| 617-02 | 617 | GM-059（GM_F04.json） | 1/2 | 说明／背景 | 新增画师首次全量获取历史。 | in | src/server/crawl/scope.js:7；src/server/main.js:273 | tests/unit/crawl/scope.test.js:6 |
| 618-01 | 618 | GM-091（GM_F04.json） | 1/1 | 说明／背景 | 任务完成不额外弹出阻塞通知； | in | src/server/crawl/routes.js（仅 1 端点）；src/web/dashboard/TasksPage.vue:6 | routes.js 端点枚举无通知端点；无点名 e2e |
| 618-02 | 618 | GM-091（GM_F04.json） | 1/2 | 义务候选 | 保留现有页面状态与日志。 | in | src/server/crawl/routes.js（仅 1 端点）；src/web/dashboard/TasksPage.vue:6 | routes.js 端点枚举无通知端点；无点名 e2e |
| 620-01 | 620 | GM-138（GM_F04.json） | 1/1 | 义务候选 | 同画师作品入流须通过GM-324必要相似度门控； | in | src/server/crawl/gates.js:30-47 | tests/unit/crawl/gates.test.js:41 |
| 620-02 | 620 | GM-138（GM_F04.json） | 1/2 | 义务候选 | 不同画师的独立抓取或封面失败不阻塞其他画师处理。 | in | src/server/crawl/gates.js:30-47 | tests/unit/crawl/gates.test.js:41 |
| 621-01 | 621 | GM-144（GM_F04.json） | 1/1 | 说明／背景 | 异常中断的图片处理批次从合法、已持久化进度恢复； | in | src/server/crawl/engine.js:82-87；src/server/crawl/scheduler.js:78 | tests/unit/crawl/engine.test.js:94 |
| 621-02 | 621 | GM-144（GM_F04.json） | 1/2 | 义务候选 | 可发布部分须满足GM-324/325的实际门槛。 | in | src/server/crawl/engine.js:82-87；src/server/crawl/scheduler.js:78 | tests/unit/crawl/engine.test.js:94 |
| 622-01 | 622 | GM-145（GM_F04.json） | 1/1 | 说明／背景 | 封面处理阻塞当前批次时展示适度失败状态，不制造阻塞式弹窗。 | in | src/server/crawl/engine.js:76-79 | tests/integration/crawl/engine-egress.test.js:43（失败不阻塞；TSP 占位 UI 未点名） |
| 623-01 | 623 | GM-146（GM_F04.json） | 1/1 | 说明／背景 | 同画师一轮正在处理时发现的同期新图并入该轮候选； | in | src/server/crawl/gates.js:63-67 | tests/unit/crawl/gates.test.js:92；tests/integration/crawl/gates-flow.test.js:58 |
| 623-02 | 623 | GM-146（GM_F04.json） | 1/2 | 义务候选 | 手动重扫场景按GM-327，后续独立轮按GM-326。 | in | src/server/crawl/gates.js:63-67 | tests/unit/crawl/gates.test.js:92；tests/integration/crawl/gates-flow.test.js:58 |
| 624-01 | 624 | GM-218（GM_F04.json） | 1/1 | 义务候选 | 允许人工对已管理的某一画师执行平台账号覆盖范围内的历史作品全量重扫，只补缺漏，不重复已有正式下载。 | in | src/server/crawl/scope.js:14；src/server/crawl/routes.js:18；src/server/crawl/engine.js:34-40 | tests/unit/crawl/scope.test.js:23 |
| 625-01 | 625 | GM-219（GM_F04.json） | 1/1 | 义务候选 | 画师列表右键菜单提供全量重扫入口，执行前确认； | in | src/server/main.js:292-294；src/server/crawl/routes.js:41；src/server/crawl/queue.js:13；src/server/crawl/repository.js:336 | tests/integration/crawl/rescan-queue.test.js:31 |
| 625-02 | 625 | GM-219（GM_F04.json） | 1/2 | 说明／背景 | 与在图片上右键设置DPY标记不同。 | in | src/server/main.js:292-294；src/server/crawl/routes.js:41；src/server/crawl/queue.js:13；src/server/crawl/repository.js:336 | tests/integration/crawl/rescan-queue.test.js:31 |
| 626-01 | 626 | GM-220（GM_F04.json） | 1/1 | 说明／背景 | 已启动的常规增量抓取完成后，排队的画师历史全量重扫按队列执行； | in | src/server/crawl/queue.js:12；src/server/crawl/repository.js:185；src/server/crawl/engine.js:126 | tests/unit/crawl/queue.test.js:6；tests/integration/crawl/rescan-queue.test.js:99 |
| 626-02 | 626 | GM-220（GM_F04.json） | 1/2 | 说明／背景 | 同画师重复提交请求合并。 | in | src/server/crawl/queue.js:12；src/server/crawl/repository.js:185；src/server/crawl/engine.js:126 | tests/unit/crawl/queue.test.js:6；tests/integration/crawl/rescan-queue.test.js:99 |
| 627-01 | 627 | GM-221（GM_F04.json） | 1/1 | 说明／背景 | 已确认排队的全量重扫不增加取消排队入口； | in | src/server/crawl/repository.js:200 | tests/integration/crawl/rescan-queue.test.js:74 |
| 627-02 | 627 | GM-221（GM_F04.json） | 1/2 | 说明／背景 | 与旧任务归并、防重复执行。 | in | src/server/crawl/repository.js:200 | tests/integration/crawl/rescan-queue.test.js:74 |
| 628-01 | 628 | GM-222（GM_F04.json） | 1/1 | 义务候选 | 等待中的画师全量重扫在后端重启后自动恢复排队执行，并保持队列顺序。 | in | src/server/crawl/queue.js:18；src/server/main.js:276 | tests/unit/crawl/queue.test.js:48；tests/integration/crawl/rounds.test.js:99 |
| 629-01 | 629 | GM-223（GM_F04.json） | 1/1 | 义务候选 | 在画师列表里直接显示该画师全量重扫的排队、扫描及失败重试等状态，不新增独立页面。 | in | src/web/artist-panel/RowStatus.vue:29-33 | tests/e2e/artist-panel/row-state.spec.js:81（全量重扫排队中） |
| 630-01 | 630 | GM-232（GM_F04.json） | 1/1 | 说明／背景 | 全量重扫完成不额外发弹窗、提示或统计页； | in | src/server/crawl/engine.js:135-147 | tests/unit/crawl/queue.test.js:61 |
| 630-02 | 630 | GM-232（GM_F04.json） | 1/2 | 说明／背景 | 结果记录在软件已有日志，画师任务状态正常结束。 | in | src/server/crawl/engine.js:135-147 | tests/unit/crawl/queue.test.js:61 |
| 631-01 | 631 | GM-233（GM_F04.json） | 1/1 | 义务候选 | 多个画师历史全量重扫按用户确认提交先后FIFO执行，重启继续保留队列顺序。 | in | src/server/crawl/repository.js:200 | tests/integration/crawl/rescan-queue.test.js:123 |
| 632-01 | 632 | GM-234（GM_F04.json） | 1/1 | 义务候选 | 某画师全量重扫持续失败时独立自动重试，不阻塞其他画师已排队的全量重扫。 | in | src/server/crawl/repository.js:209；src/server/crawl/engine.js:131-132 | tests/integration/crawl/rescan-queue.test.js:145 |
| 633-01 | 633 | GM-241（GM_F04.json） | 1/1 | 说明／背景 | 自动恢复账号补扫与用户手动全量重扫共用FIFO队列，按进入顺序执行。 | in | src/server/crawl/queue.js:12 | tests/integration/crawl/rescan-queue.test.js:173 |
| 634-01 | 634 | GM-242（GM_F04.json） | 1/1 | 义务候选 | 同画师的自动历史补扫与人工全量重扫扫描范围有交集时自动合并、保留最早排队位置、不漏处理任务范围。 | in | src/server/crawl/repository.js:185-199 | tests/integration/crawl/rescan-queue.test.js:173；tests/unit/crawl/queue.test.js:6 |
| 635-01 | 635 | GM-315（GM_F04.json） | 1/1 | 说明／背景 | 不设置为解除批次阻塞而人工排除、跳过相似度失败作品的按钮或流程； | in | src/server/crawl/engine.js:47-50；src/server/crawl/gates.js:30 | tests/integration/crawl/gates-flow.test.js:72 |
| 635-02 | 635 | GM-315（GM_F04.json） | 1/2 | 义务候选 | 封面失败允许合法入流后以可点击占位显示并后台自动重试、成功后原位补齐； | in | src/server/crawl/engine.js:47-50；src/server/crawl/gates.js:30 | tests/integration/crawl/gates-flow.test.js:72 |
| 635-03 | 635 | GM-315（GM_F04.json） | 1/3 | 义务候选 | 实际入流时机必须遵守GM-324/325。 | in | src/server/crawl/engine.js:47-50；src/server/crawl/gates.js:30 | tests/integration/crawl/gates-flow.test.js:72 |
| 636-01 | 636 | GM-324（GM_F04.json） | 1/1 | 说明／背景 | 同画师同一轮的合格日常新作与历史重扫补录统一进入待发布集合； | in | src/server/crawl/gates.js:12-47 | tests/integration/crawl/gates-flow.test.js:6 |
| 636-02 | 636 | GM-324（GM_F04.json） | 1/2 | 义务候选 | 如含手动历史重扫，必须扫描完毕且满足相应必要相似度检索要求，再于同一发布时点一起进入瀑布流； | in | src/server/crawl/gates.js:12-47 | tests/integration/crawl/gates-flow.test.js:6 |
| 636-03 | 636 | GM-324（GM_F04.json） | 1/3 | 义务候选 | 扫描或检索期间仅保存候选、元数据、任务及封面缓存，不提前作为新卡片加入。 | in | src/server/crawl/gates.js:12-47 | tests/integration/crawl/gates-flow.test.js:6 |
| 636-04 | 636 | GM-324（GM_F04.json） | 1/4 | 说明／背景 | 少数相似度失败的部分成功发布例外见GM-325； | in | src/server/crawl/gates.js:12-47 | tests/integration/crawl/gates-flow.test.js:6 |
| 636-05 | 636 | GM-324（GM_F04.json） | 1/5 | 说明／背景 | 发布排序见GM-323。 | in | src/server/crawl/gates.js:12-47 | tests/integration/crawl/gates-flow.test.js:6 |
| 637-01 | 637 | GM-325（GM_F04.json） | 1/1 | 义务候选 | G-CAND之外主线Q325最终B：同轮少数作品相似度持续失败时，只有在本轮历史重扫（如有）已完成的前提下，可将已成功完成必要相似度的合格作品作为同一成功部分先行发布； | in | src/server/crawl/gates.js:30-47；src/server/crawl/engine.js:34-40 | tests/unit/crawl/engine.test.js:134/202；tests/unit/crawl/gates.test.js:57/82 |
| 637-02 | 637 | GM-325（GM_F04.json） | 1/2 | 说明／背景 | 未成功项继续自动重试、成功后入流； | in | src/server/crawl/gates.js:30-47；src/server/crawl/engine.js:34-40 | tests/unit/crawl/engine.test.js:134/202；tests/unit/crawl/gates.test.js:57/82 |
| 637-03 | 637 | GM-325（GM_F04.json） | 1/3 | 义务候选 | 禁止人工强行排除或跳过，且部分发布不算整轮检索完成。 | in | src/server/crawl/gates.js:30-47；src/server/crawl/engine.js:34-40 | tests/unit/crawl/engine.test.js:134/202；tests/unit/crawl/gates.test.js:57/82 |
| 638-01 | 638 | GM-326（GM_F04.json） | 1/1 | 义务候选 | 同画师旧轮存在失败残留时，后来确实划分为新一轮的作品可以独立开展必要相似度检索和按GM-324/325发布，不等待旧轮恢复； | in | src/server/crawl/gates.js:63-67；src/server/crawl/rounds.js:30 | tests/unit/crawl/gates.test.js:110 |
| 638-02 | 638 | GM-326（GM_F04.json） | 1/2 | 说明／背景 | 旧轮残留继续合法重试，不谎报整轮完成。 | in | src/server/crawl/gates.js:63-67；src/server/crawl/rounds.js:30 | tests/unit/crawl/gates.test.js:110 |
| 639-01 | 639 | GM-327（GM_F04.json） | 1/1 | 义务候选 | 同画师手动历史重扫正在运行时，同期增量发现的新作品必须并入该重扫轮次，待扫描完成并符合GM-324/325的相似度门槛后共同发布； | in | src/server/crawl/gates.js:63-65 | tests/unit/crawl/gates.test.js:101；tests/integration/crawl/gates-flow.test.js:31 |
| 639-02 | 639 | GM-327（GM_F04.json） | 1/2 | 义务候选 | 不得误用GM-326的后续独立新轮来拆开本轮。 | in | src/server/crawl/gates.js:63-65 | tests/unit/crawl/gates.test.js:101；tests/integration/crawl/gates-flow.test.js:31 |
| 1017-01 | 1017 | F17-S04-CONTENT-C03（UI_CHOICES_EFFECTIVE.json） | 1/1 | 说明／背景 | id=F17-S04-CONTENT-C03； | 非义务 | — | 非义务：含「元数据键」，无产品可执行约束 |
| 1017-02 | 1017 | F17-S04-CONTENT-C03（UI_CHOICES_EFFECTIVE.json） | 1/2 | 说明／背景 | decision_ref=G-CAND-140； | 非义务 | — | 非义务：含「元数据键」，无产品可执行约束 |
| 1017-03 | 1017 | F17-S04-CONTENT-C03（UI_CHOICES_EFFECTIVE.json） | 1/3 | 说明／背景 | choice=C； | 非义务 | — | 非义务：含「元数据键」，无产品可执行约束 |
| 1017-04 | 1017 | F17-S04-CONTENT-C03（UI_CHOICES_EFFECTIVE.json） | 1/4 | 说明／背景 | topic=完整失败恢复记录； | 非义务 | — | 非义务：含「元数据键」，无产品可执行约束 |
| 1017-05 | 1017 | F17-S04-CONTENT-C03（UI_CHOICES_EFFECTIVE.json） | 1/5 | 说明／背景 | effective_status=LOCKED__DETAIL_PRESENTATION_PENDING | 非义务 | — | 非义务：含「元数据键」，无产品可执行约束 |
| 1032-01 | 1032 | G04（GENERAL_LOCKED.json） | 1/1 | 义务候选 | 所有前台加载、下载、排列、检索最高优先； | in | src/server/crawl/engine.js（取数链 tier=background） | tests/integration/crawl/engine-egress.test.js:11 |
| 1032-02 | 1032 | G04（GENERAL_LOCKED.json） | 1/2 | 说明／背景 | 抓取资料后封面缓存与相似检索后台持续进行。 | in | src/server/crawl/engine.js（取数链 tier=background） | tests/integration/crawl/engine-egress.test.js:11 |
| 1033-01 | 1033 | G05（GENERAL_LOCKED.json） | 1/1 | 说明／背景 | 按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行； | in | src/server/crawl/engine.js:30-74 | tests/unit/crawl/engine.test.js:11/33；tests/integration/crawl/engine-egress.test.js:66 |
| 1033-02 | 1033 | G05（GENERAL_LOCKED.json） | 1/2 | 义务候选 | 旧作品已完成配对可复用。 | in | src/server/crawl/engine.js:30-74 | tests/unit/crawl/engine.test.js:11/33；tests/integration/crawl/engine-egress.test.js:66 |
| 1038-01 | 1038 | G11（GENERAL_LOCKED.json） | 1/1 | 说明／背景 | 在确认作品真实尺寸并通过统一准入后才处理其封面候选及封面缓存，不为封面重复维护不同阈值。 | in | src/server/crawl/engine.js:47-50 | tests/unit/crawl/engine.test.js:57 |
| 1067-01 | 1067 | RUN-01（DOMAIN_LOCKED.json） | 1/1 | 义务候选 | 同轮合格新图与历史重扫补录须满足扫描完成（如有）和必要相似度完成后同批入流； | in | src/server/crawl/gates.js:12-47（跟随 636-639） | tests/unit/crawl/gates.test.js:145；tests/integration/crawl/gates-flow.test.js:149 |
| 1067-02 | 1067 | RUN-01（DOMAIN_LOCKED.json） | 1/2 | 义务候选 | 少数失败项允许成功部分先发，失败持续重试； | in | src/server/crawl/gates.js:12-47（跟随 636-639） | tests/unit/crawl/gates.test.js:145；tests/integration/crawl/gates-flow.test.js:149 |
| 1067-03 | 1067 | RUN-01（DOMAIN_LOCKED.json） | 1/3 | 义务候选 | 后续新轮独立； | in | src/server/crawl/gates.js:12-47（跟随 636-639） | tests/unit/crawl/gates.test.js:145；tests/integration/crawl/gates-flow.test.js:149 |
| 1067-04 | 1067 | RUN-01（DOMAIN_LOCKED.json） | 1/4 | 说明／背景 | 重扫进行中同期新作并入当前重扫轮。 | in | src/server/crawl/gates.js:12-47（跟随 636-639） | tests/unit/crawl/gates.test.js:145；tests/integration/crawl/gates-flow.test.js:149 |
| 1092-01 | 1092 | S04（S_CURRENT.json） | 1/1 | 义务候选 | 保留原项目独立抓取仪表盘和专属入口，用于集中查看画师抓取整体统计、当前抓取、等待/队列、失败、恢复、任务进展等旧实现实际能提供且可核实的信息； | in | src/web/shell/AppBar.vue:11；src/web/shell/routes.js；src/web/App.vue；src/web/dashboard/DashboardPage.vue:19-28 | tests/e2e/dashboard/dashboard-shell.spec.js:189（B04-R1）；tests/e2e/dashboard/task-page.spec.js；tests/e2e/dashboard/results-*.spec.js |
| 1092-02 | 1092 | S04（S_CURRENT.json） | 1/2 | 说明／背景 | 页面具体布局和视觉风格留给F17单独Grill-me。 | in | src/web/shell/AppBar.vue:11；src/web/shell/routes.js；src/web/App.vue；src/web/dashboard/DashboardPage.vue:19-28 | tests/e2e/dashboard/dashboard-shell.spec.js:189（B04-R1）；tests/e2e/dashboard/task-page.spec.js；tests/e2e/dashboard/results-*.spec.js |
| 1104-01 | 1104 | S11（S_CURRENT.json） | 1/1 | 义务候选 | 不保留独立运行错误日志/技术诊断页面。 | in | src/web/shell/error-report.js:12；src/web/main.js:21；src/server/logs/routes.js:44 | tests/integration/logs/logs-domain.test.js:45/65/110；tests/e2e/dashboard/logs-modal.spec.js:67 |
| 1104-02 | 1104 | S11（S_CURRENT.json） | 1/2 | 义务候选 | 完整错误日志、结构化抓取结果与排除原因、请求诊断、前端异常采集、审核证据与必要审计继续由后台持久化，不能因用户界面整合而丢失。 | in | src/web/shell/error-report.js:12；src/web/main.js:21；src/server/logs/routes.js:44 | tests/integration/logs/logs-domain.test.js:45/65/110；tests/e2e/dashboard/logs-modal.spec.js:67 |

## 汇总

- 合计 852 行：in 651 / partial 8 / out 8 / 非义务 185
- 阻断行：out 8（seq 199、307）、partial 8（seq 261、264、285）。详见 `artifacts/B04/m6-first-review-r1.md` 阻断清单。
