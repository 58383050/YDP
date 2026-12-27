# D001—D006 实机核查

核查时间 2026-12-14T07:43:27+08:00。需求依据仅为各节列出的六份 JSON。引文按字段值原样提取，数组下标从 0 起。D004 保留澄清原文。not_decided 只作边界记录。

**证据口径**　可由直接调用链判定的行为采用代码事实。涉及实数、状态迁移或界面观察时，分别标明实测与未覆盖部分。存在缺口或关键环节证据不足记为部分达成。纯范围声明不涉及独立操作。整题忽略范围声明，任一生效项部分达成则整题部分达成。

## 实机记录

首次 GET `http://127.0.0.1:3001/` 返回 `HTTP/1.1 200 OK`、`Content-Length: 445`、`Date: Sun, 13 Dec 2026 23:37:05 GMT`，HTML 引用 `/assets/index-DNdsJg3v.js` 与 `/assets/index-BiUTMizU.css`。GET `/api/dashboard/tasks` 8 秒超时。下列 GET 在同一次并发复查中均报 `timed out`，超时设置 45 秒。随后首页复查 3 秒收到 0 字节。未推断超时原因。

~~~text
/api/review/items?status=open
/api/notifications
/api/waterfall/similarity/round?artistId=582
/api/dashboard/tasks/677
/api/dashboard/tasks/678
/assets/index-DNdsJg3v.js
~~~

另用 65 秒超时逐个串行读取上述五个 /api/ 地址，五次均返回 timed out。未取得上述复查请求的业务 JSON。未操作生产勾选、审核、重启、抓取或下载。未对生产页面执行点击。以下构建证据来自首页所指同名本地文件，未完成在线脚本逐字节比对。

本地 `dist/web/assets/index-DNdsJg3v.js` 共 691653 B，SHA-256 `3e373e013b3dc189c7691578c6c360113c82c5735d5e25eff17364e501cc950f`。下列为 UTF-8 字节偏移，从 0 起。

**构建证 P**　`validDetail` 571217

**构建证 F**　`panelSearch` 74309，`panelDraft` 74324，`待确认事项已全部解决` 471465

**构建证 A**　`notification-similarity-count` 672982

**构建证 H**　`task-history-head-` 586562，`task-history-page-` 588551，`historyEmpty` 589430

### 生产库查询与返回值

Python sqlite3 以 `file:.data/r275.db?mode=ro` 打开，`PRAGMA query_only` 返回 1。以下为同一读事务中逐条 fetchall 的结果。

**库证 P**

~~~sql
SELECT kind,count(*) FROM crawl_task_event GROUP BY kind;
-- [('failure', 25), ('pair', 6056), ('source_fetched', 70)]
SELECT count(*) FROM crawl_task_event WHERE kind='p_valid_detail';
-- [(0,)]
~~~

**库证 F**

~~~sql
SELECT status,count(*) FROM review_item GROUP BY status;
-- []
SELECT key FROM ui_pref ORDER BY key;
-- [('waterfall_anchor',), ('waterfall_full_img_preload',), ('waterfall_hotkeys',), ('waterfall_show_reso',), ('waterfall_strict',), ('waterfall_theme',)]
SELECT artist_id FROM artist_selection;
-- [(582,)]
~~~

**库证 A**

~~~sql
SELECT status,count(*) FROM similarity_round GROUP BY status;
-- [('completed', 917), ('running', 9)]
SELECT artist_id,id,status,completed_seq FROM similarity_round WHERE artist_id IN (SELECT artist_id FROM artist_selection) ORDER BY artist_id,id;
-- [(582, 582, 'completed', 582), (582, 926, 'running', None)]
~~~

**库证 H**

~~~sql
SELECT count(*),count(DISTINCT artist_id),count(DISTINCT round_id) FROM crawl_task;
-- [(855, 794, 1)]
SELECT id,artist_id,round_id,status FROM crawl_task WHERE id IN (677,678);
-- [(677, 1, 1, 'queued'), (678, 2, 1, 'queued')]
SELECT id,status FROM crawl_round;
-- [(1, 'running')]
SELECT round_id,json_type(snapshot_json,'$.artists'),json_extract(snapshot_json,'$.probe') FROM crawl_round_stat;
-- [(1, None, 'm2-migrate')]
SELECT t.id,count(DISTINCT r.id) FROM crawl_task t JOIN crawl_round c ON c.id=t.round_id LEFT JOIN crawl_task x ON x.artist_id=t.artist_id LEFT JOIN crawl_round r ON r.id=x.round_id AND (r.started_at<c.started_at OR (r.started_at=c.started_at AND r.id<c.id)) WHERE t.id IN (677,678) GROUP BY t.id;
-- [(677, 0), (678, 0)]
~~~

同节内文件名沿用该节所列目录。D002、D003 的组件位于 `src/web/artist-panel/`，artist-search.js 位于 `src/web/misc-search/`，store.js 位于 `src/web/shell/`。D004 的通知前端位于 `src/web/shell/`。D005、D006 的任务前端位于 `src/web/dashboard/`，抓取后端位于 `src/server/crawl/`。

## R275-GRILL-D001

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D001_用户裁决.json

SHA-256 `1d8b35b02c155dcc2eda0171cb5e02a736dc1332cc2d85cfb7c85884ea16839c`

**decision_id**

> R275-GRILL-D001

**status**

> LOCKED_BY_USER_IN_THIS_CONVERSATION

**decision_date**

> 2026-11-01

**question**

> Pixiv多页作品，什么情况下算“成功取得有效详情”？

**user_choice**

> B

**choice_text**

> 所有必需页面元数据完整才算成功。5页作品须取得全部5页的必需页面元数据，才计为1件；不要求实际下载图片。

**scope**

> ONLY_S04_PIXIV_VALID_DETAIL_SUCCESS_COUNT

**not_decided**

> “全部必需页面元数据”的字段清单/验证技术规则，本条没有自行新增字段定义；优先遵循其他已有有效规则。

> 部分有效资料的具体保存、显示、重试方式和最终合格计数，仍遵循现行有效规则；本条不新增方案。

> 历史数据是否回填及其他未决统计口径，不在此裁决范围内。

**origin**

> 用户在本对话明确回复“记录后要在压缩包中留痕 B”；对应上轮单选题B。

**整题结论　达成**　达成 3、部分达成 0、未达成 0、不涉及 1

### `effective_requirement[0]`

> S04 Pixiv“本轮成功取得有效详情的作品数”：同一不同PID只有在本轮实际联网取得详情、经现行规则验证有效，且该PID全部必需图片页元数据完整时，才计入1件。

**达成**　src/server/platform/works/record-fetcher.js:14–16,34–42,56–65 经 runObserved 请求 pages 和 illust。成功标志同时检查 basicDetail、pagesPending、正整数 pageCount、数组长度及逐页完成数。src/server/crawl/task-event-repository.js:20–36,48 按轮次和画师取事件，Set 以 sourcePid 去重。库证 P。

### `effective_requirement[1]`

> 任何一页必需页面元数据缺失或验证未完成，该PID不计入这一成功计数；即使其他页或作品基本信息有效，也不能以部分有效冒充完整成功。

**达成**　record-fetcher.js:38–42 的 pagesComplete 必须等于 pages.length。src/server/crawl/pixiv-detail-fact.js:5–12 在标志为假时写 sourcePid:null，task-event-repository.js:36 将其排除。未在生产库观察到缺页样本。

### `effective_requirement[2]`

> 此计数与实际图片下载、封面、网络尝试次数、缓存命中、候选游标、作品实际展示及最终合格作品数分离。

**达成**　src/server/crawl/engine.js:202–214 在逐作品处理之前记录 p_valid_detail。src/server/crawl/counters.js:33–42 单独合入 sources.P，task-view.js:124,144 读取 validDetail。计数表达式仅取事件 PID 集合大小。

### `effective_requirement[3]`

> 仅补充G-CAND-145与G-CAND-207所保留的多页/局部元数据统计口径，其他有效规则继续适用。

**不涉及**　该段限定适用范围，无独立运行操作。核查位置为 src/web/dashboard/source-labels.js:12 与 src/server/crawl/counters.js:33–42。未对引用的外部规则另行判定。

## R275-GRILL-D002

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D002_用户裁决.json

SHA-256 `ff49a74666ce41f69d730de193c9cee428c9d286ce9ba179501f074e3fe1b2ae`

**decision_id**

> R275-GRILL-D002

**status**

> LOCKED_BY_USER_IN_THIS_CONVERSATION

**decision_date**

> 2026-11-01

**question**

> 500px画师列表异常筛选因最后一位待办真实处理完毕而自动退出时，是否立即恢复先前名称搜索？

**user_choice**

> A

**choice_text**

> 自动退出异常筛选后，立即恢复并应用此前保留的有效名称搜索关键词，返回该搜索匹配的普通画师列表。

**scope**

> ONLY_F17_EXCEPTION_FILTER_AUTO_EXIT_AFTER_LAST_VALID_PENDING_ITEM_RESOLVED

**limited_override**

> G-CAND-197

> 只有用户主动返回普通名称搜索模式时才恢复关键词；E08自动返回时是否复搜另待Grill。

> G200/G204异常筛选真实归零并自动退出后

> 在此特定自动退出场景恢复并立即应用保留的名称搜索草稿；禁止将本决定解释为异常筛选期间两个搜索并存。

> G197其他场景、G193搜索互斥、G200/G204自动退出的真实条件与G204非持久提示。

**not_decided**

> 名称搜索草稿是否跨应用退出、页面刷新或程序重启持久保存；本次没有批准跨重启持久化。

> 在异常筛选尚有真实待办但用户主动关闭异常筛选等其他场景，仍按既有G197及有关规则，不从D002推断额外自动恢复行为。

> 普通名称搜索的匹配算法、语言支持、排序与空态表现继续依现行有效规则，本裁决不新增实现细节。

**origin**

> 用户在本对话明确回复“R275 Grill 第2题我选择 A。请将该决定追加写入上次生成的完整ZIP，保留D001和原规则，更新哈希校验，提供新版压缩包，然后继续下一道真正未决的需求题。”

**整题结论　部分达成**　达成 5、部分达成 1、未达成 0、不涉及 0

### `effective_requirement[0]`

> 当前开启G150人工待办异常筛选且因所有有效待办确已解决、持久保存、筛选集合真实归零而按G200/G204自动退出时，如果进入异常筛选前留有G197非生效的名称搜索草稿，则自动切回普通名称搜索模式、恢复该原关键词并立即按既有普通名称搜索规则应用，展示符合当前真实数据的画师列表。

**达成**　src/web/artist-panel/exception-feed.js:33–41,52–61,78–80 仅让最新成功读数进入集合比较，非空转空调用 leave。panel-feed.js:20–22 接至 ArtistPanel.vue:390–394、356–357。src/web/misc-search/artist-search.js:201–207,97–106 发起带 q 的本地查询并更新命中集合。库证 F，未执行待办处置。

### `effective_requirement[1]`

> 恢复发生在异常筛选已经退出之后；不能在异常筛选活动期间把名称搜索暗中叠加为交集，不能继续显示异常筛选状态和虚假人工待办数。

**达成**　src/web/shell/store.js:175–185 在进入时存草稿并将 panelSearch 清空。src/web/artist-panel/panel-model.js:67–72 对 exception 直接返回。ArtistPanel.vue:27,177,390–394 在切回 search 后才调用 restoreSearch。构建证 F。

### `effective_requirement[2]`

> 如果此前没有非空有效搜索关键词，则按G200/G204返回普通画师列表，不凭空产生搜索条件；如果关键词现已无匹配，遵守现行F17普通搜索空态规则显示真实无匹配。

**达成**　src/web/misc-search/artist-search.js:201–207,210–214 取消时清空 hits，空串不发查询。:97–111 将成功结果转为 Set，失败另记 error。src/web/artist-panel/panel-model.js:71–72 区分 null 和空集合，EmptyState.vue:1–30 提供空态。

### `effective_requirement[3]`

> 人工成功处理最后待办触发的G200与后台合法处理清零触发的G204均适用；G204已有的一次性非持久简短提示仍保留。

**达成**　ArtistPanel.vue:248–255,303–307 接收后台刷新和审核事件。exception-feed.js:78–79 将 source !== manual 的布尔结果传给 leave。ArtistPanel.vue:390–394 与 :251–255 负责提示并按序号定时清除。

### `effective_requirement[4]`

> 仅恢复原已保存的普通名称搜索文本/条件；不自动更改画师勾选、作品范围或浏览位置，不凭此启动扫描、账号抓取、重试、下载、人工处置或新通知。

**部分达成**　ArtistPanel.vue:393 → artist-search.js:207,74,105–106,65–69。local 的 revealMatch 默认 true，单一命中调用 scrollToArtist。ArtistPanel.vue:476–477 → PanelList.vue:184–189 直接设置画师列表 scrollTop。此路径未调用勾选写入或抓取。可确认列表有主动定位，未见修改瀑布流锚点，未实测位移。

### `effective_requirement[5]`

> G197“只有用户主动返回普通名称搜索模式时才恢复关键词”只在本D002明示的自动清零退出场景作局部后发例外，其他手动模式切换场景和未规定行为继续遵守原规则。

**达成**　exception-feed.js:78–80 的自动分支要求 exception、before.size > 0 且 afterIds.size === 0。ArtistPanel.vue:385–393 另有手动退出入口，两个入口共用 leaveException。

## R275-GRILL-D003

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D003_用户裁决.json

SHA-256 `5cc1a0ddc958bd6fe88b45ec0ef7afe6c6120c2a83136f737c7e17e410b3753e`

**decision_id**

> R275-GRILL-D003

**status**

> LOCKED_BY_USER_IN_THIS_CONVERSATION

**decision_date**

> 2026-11-01

**question**

> 500px画师列表名称搜索关键词（含切换异常筛选后保留的非生效搜索草稿）是否跨程序重启保留？

**user_choice**

> A

**choice_text**

> 仅本次运行期间保留名称搜索草稿；程序重启后清空搜索草稿。同次运行时仍遵守D002自动退出异常筛选后恢复并应用先前名称搜索的规定。

**scope**

> ONLY_F17_ARTIST_NAME_SEARCH_QUERY_AND_INACTIVE_DRAFT_ACROSS_PROGRAM_RESTART

**limited_closure**

> G-CAND-197

> 草稿跨程序重启保存与否没有获授权。

> 仅本次程序运行期间保留；程序重启后清空关键词和非生效草稿。

> G193互斥、G197同次运行草稿保留、D002自动清零退出后恢复和应用原搜索、G200/G204退出条件。

**not_decided**

> 本裁决没有单独定义浏览器页面刷新、窗口重载、进程崩溃后恢复和程序内部热重载是否等同于“程序重启”；在这些边界下不推导额外产品要求。

> 不改变其他画师列表状态、勾选、滚动位置、普通搜索算法、搜索历史或其他模块的持久化规则。

> 不涉及通知栏跨重启、清除和聚合策略。

**origin**

> 用户在本对话明确回复“R275 Grill 第3题我选择 A。请以D001_B_D002_A完整ZIP为基底，追加D003裁决，保持全部原规则和历史裁决，更新索引及SHA256，交付最新完整ZIP，再继续下一道真正未决的需求题。”

**整题结论　部分达成**　达成 2、部分达成 2、未达成 0、不涉及 1

### `effective_requirement[0]`

> F17画师列表名称搜索关键词及在G197异常筛选期间暂存的不生效搜索草稿，均仅在当前程序运行期间保留；程序结束并重新启动时，不恢复上次运行的名称搜索关键词或搜索草稿，下一次运行开始时为空。

**部分达成**　src/web/shell/store.js:12–13 初始化两字段为空，库证 F 未见持久键。保留网页只重启后端时，NotificationSidebar.vue:324–340 处理 runId 变化，但未清空这两个字段。未重启生产实例。

### `effective_requirement[1]`

> 正常同一次运行中，普通搜索与异常筛选仍按照G193、G197互斥，进入异常筛选时保留已有关键词为非生效草稿；不得因本次选择A提前清除同次运行的草稿。

**达成**　store.js:175–189 在模式切换和输入时更新内存值。ArtistPanel.vue:378–383 取消检索会话，artist-search.js:210–214 清理会话命中，未清除 store 的 panelDraft。

### `effective_requirement[2]`

> 同一次运行期间，如真实有效待办全部解决导致G200/G204自动退出异常筛选，仍须按照D002自动恢复并立即应用此前保留的名称搜索；不能借D003否定D002。

**达成**　exception-feed.js:78–80 → panel-feed.js:22 → ArtistPanel.vue:390–394 → store.js:181 → artist-search.js:201–207。构建证 F 可见同一调用顺序。

### `effective_requirement[3]`

> 程序重新启动时不自动应用上次运行的搜索关键词，也不将其作为不生效草稿恢复；不影响已有画师数据、勾选、人工待办或其他规则授权的持久数据。

**部分达成**　构建证 F 显示新建页面的默认值。src/web/shell/store.js:175–189 的写入来自输入和切换模式。仅后端换代且前端存活时，已有草稿仍可由 :181 取回。库证 F 中画师勾选独立存储。

### `effective_requirement[4]`

> 本裁决仅规定F17名称搜索关键词与搜索草稿的跨程序重启生命周期，不扩大为其他列表筛选、搜索历史、其他UI状态或通知的持久化政策。

**不涉及**　范围声明，无独立运行结果。仅核查 store.js:12–13 的两个字段，未将 ui_pref 的其他键纳入结论。

## R275-GRILL-D004

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D004_用户澄清.json

SHA-256 `1977c2544d60d7d4d26d7e349e2c04b45c414976c8bd6a84a313414f43041a39`

**decision_id**

> R275-GRILL-D004

**status**

> USER_CLARIFICATION_LOCKED_EXISTING_REQUIREMENTS_REAFFIRMED

**decision_date**

> 2026-11-01

**origin**

> 用户在R275 Grill第4题指出：“相似度检索完成是针对当前已勾选画师的动态提醒，每次勾选都要重新进行核实，包括重启”。

**decision_kind**

> 已有规则澄清与重复提问纠正，不把未选择的A/B/C冒充用户已选

**subject**

> A01 / F13 当前已勾选画师的相似度检索实时状态和完成提醒

**important_correction**

> 原Grill第4题“已经完成的通知是否跨重启保留”错误地把已由G30/N03-A解决的事项视为未决，故撤销该选择题；本D004记录用户对A01动态范围的明确澄清，不是选择该题的A/B/C。

**scope**

> ONLY_A01_CURRENT_SELECTED_ARTISTS_SIMILARITY_STATUS_REVALIDATION_AND_G30_NO_REASK

**not_decided**

> 未将本轮讨论扩展为其他A02-A34类别的持久化或界面改动。

> 未以本次澄清批准每次切换勾选都无条件重跑已完成的相似度计算。

> 未修改历史真实任务结果、通知排序或旧项目实现。

**整题结论　部分达成**　达成 3、部分达成 2、未达成 0、不涉及 0

### `effective_requirement[0]`

> “相似度检索完成”不能作为一条脱离当前勾选画师范围的跨重启固定成功标记；当前范围变化、真实后台状态变化以及程序重启后，都必须根据当前实际勾选范围及可信的必要相似度检索任务状态重新核实。

**部分达成**　库证 A 中同一画师有 completed 和 running。src/web/shell/NotificationSidebar.vue:127–128,161–165,324–341 监听选择并在换代时重置。similarity-notifications.js:128–142,167–187 对新增画师和已知活动轮发起读取。冷启动时 src/server/waterfall/routes.js:139–144 → src/server/similarity/round-view.js:15–16 → src/server/similarity/round-store.js:128–130 仅取最大 id，无法从该读取枚举此前未知的活动轮。当前样本的运行轮恰为最新。

### `effective_requirement[1]`

> 当前勾选范围内，只要有任一画师必要相似度检索处于待做、正在执行或失败重试，则现有数字提醒框按G-CAND-111为红底；仅当全部必要任务真实完成且无残留时为绿底；无勾选时沿用既有空态。任何历史完成条目、上次运行显示状态或缓存的UI颜色都不得代替真实重核。

**部分达成**　src/web/shell/similarity-notifications.js:27–35 遍历 selection 内已知轮。similarity-badge.js:2–8 对 pending、running、failed_retryable 计数，完成判定检查 residual。NotificationSidebar.vue:28–33 和 notification.css:33–41 控制隐藏、#ffaaae、#c4ffc7。库证 A 对应的代码预期为红底 1，未读取实际 DOM。冷启动读取范围见上条。 另核 src/server/similarity/round-store.js:48–56 和 round-view.js:6–7,15–17，返回字段未含 residual，只追加 clusters。前端对 undefined 取反为 true，无法单凭此字段证明无残留。

### `effective_requirement[2]`

> 勾选范围改变立即重评展示结论；取消勾选仅使该画师不属于当前聚合结果，不因而擅自取消其既有后台任务。后台任务本身及G14/G15每画师真实完成和重排时合并提示的语义不改变。

**达成**　src/web/waterfall/similarity-model.js:27–29 只选 selected === true。similarity-notifications.js:179–187 替换 selection 后立即 publishBadge，未发取消请求。:38–50,66–78 按 artistId 生成卡片并传递 reordered，notification-text.js:47–48 合并文案。

### `effective_requirement[3]`

> “每次勾选都要重新进行核实”按核实既有真实任务与实际完成状态的需求处理；本条不授权每次勾选、取消勾选或启动时无条件重跑已经完成的相似度计算，不新增未授权抓取。是否需要实际执行新任务仍由既有准入、相似度与重试规则判断。

**达成**　similarity-notifications.js:128–142,158–187 调用 readRound 和 readCompleted。NotificationSidebar.vue:207–214 注入 src/web/waterfall/similarity-api.js:5,12 的 GET。未见该链调用创建轮次或抓取接口。

### `effective_requirement[4]`

> 跨重启的已处理通知历史依GENERAL_LOCKED G30（N02、N03、N04）办理：已解决/已完成历史在本次运行可保留到用户清理；后端/程序重启不恢复历史完成通知，而从实际进行中任务、登录状态及尚未处理人工待办重建活动通知。其余已Locked N系列不改。

**达成**　src/server/notifications/routes.js:12–13 创建 runId。NotificationSidebar.vue:324–341 换代时以空 units 接收 cards。similarity-notifications.js:39,100–118,171–178 配合 round-store.js:142–154，首次无游标只取水位，未观测的已完成轮不发卡。src/server/notifications/cards.js:55–86 读取登录失效和待办。未重启服务。

## R275-GRILL-D005

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D005_用户裁决.json

SHA-256 `df5c017fd747e3a6d9ab72239d53c86d2520364f9314c4a5a762e3d16738f65c`

**decision_id**

> R275-GRILL-D005

**status**

> LOCKED_USER_DECISION

**decision_date**

> 2026-11-01

**origin**

> 用户在R275 Grill第5题回答：“R275 Grill 第5题我选择 B。请以D004最新完整ZIP为基底，追加D005用户裁决，保留所有原始规则和D001-D004留痕，更新索引与SHA256，交付新版完整ZIP，然后继续严格去重后的下一道未决需求题。”

**choice**

> B

**decision_kind**

> 用户明确需求裁决（非工程实现、非运行验收）

**subject**

> S04抓取任务详情 → 更早抓取历史：大量旧轮次的固定分页浏览

**example**

> 假设真实旧历史有300轮：固定15页，每页最多20轮。第1页显示最新的20轮旧历史摘要，第2页显示接下来的20轮，依此类推。若总数301轮，最后第16页只有1轮。示例数量不是源码运行结果。

**local_override**

> 仅解决G-CAND-261中的“大量历史的具体分页方式”及G-CAND-342保留的“历史分页/长列表分段”未决部分；用户明确选择B固定20轮/页并提供可跳页码。不把这些原规则整条覆盖或视其他未决问题已解决。

**not_decided**

> 切换不同历史页时，此前页面内手动展开的旧轮次详情是否保留其展开状态，用户尚未选择；不能把G342同页多轮可并开擅自扩为跨页状态持久保存。

> 主动切换不同画师/任务时，旧历史轮次内部已展开详情是否继承的产品行为仍未由G302决定；G302只锁定主分组类别继承。

> 历史列表内部独立滚动方式、明确上限之外的特殊跳转/搜索、跨程序重启具体旧轮次开合状态和空态如无有效Locked，均不由本裁决额外锁定。

> 不重新选择G340倒序、G341摘要默认、G342多轮同开、G343同轮再点击收起、G344按来源及G345—G353其他来源等已Locked规则。

**整题结论　部分达成**　达成 4、部分达成 2、未达成 0、不涉及 0

### `effective_requirement[0]`

> S04“抓取任务”页面对应真实画师/任务的“更早抓取历史”主分组采用固定分页浏览，不将全部长历史一次性列成一条无限长列表，也不采用逐批“加载更多”作为本入口的主要浏览模式。

**达成**　src/web/dashboard/TaskDetail.vue:62–66 将 detail.history 交给 TaskHistory.vue:9–14,124–129，渲染循环使用 pageRounds。:68–79 是页码按钮。库证 H 当前无旧轮。

### `effective_requirement[1]`

> 每页最多显示20轮有可信记录的真实旧抓取轮次摘要。用户通过明确可见的页码导航，在各页之间切换，并可直接跳转指定有效历史页码；最后一页不足20轮时按实际数量呈现。

**达成**　src/web/dashboard/task-state.js:204–210 定义 HISTORY_PAGE_SIZE = 20，以 Math.ceil 求页数并 slice。TaskHistory.vue:68–79,156–159 逐页生成按钮并传入 p。构建证 H。未将原件示例当作库中记录。

### `effective_requirement[2]`

> 跨页依G340保持该真实画师/任务更早轮次从新到旧的顺序；当前“最近一轮成果”的最新轮次继续独立展示，不能重复纳入更早历史分页或重复统计。分页仅是视觉/浏览层切片，不能删减、覆盖或裁剪持久化历史。

**达成**　src/server/crawl/task-view.js:174–195,226–228 查询限定 artist_id，按 started_at、id 严格早于目标轮，双键倒序并按 round_id 去重。task-state.js:208–210 仅切片。库证 H 复核两个任务均无更早轮次。

### `effective_requirement[3]`

> 每页内各轮首次显示摘要，用户可依G341点击该轮在摘要下原位展开完整抓取/收录证据；依G342允许本页多个不同旧轮次详情同时展开，依G343再次点击同轮仅收起其自身。不得因为分页变动错误串用其他任务/画师/轮次的真实数据。

**达成**　TaskHistory.vue:10–30,112,147–153 以 roundId 为键在按钮下展开。task-state.js:187–190 只过滤已点 ID 或追加该 ID。TasksPage.vue:134–140,175–192 清旧详情并丢弃过期响应。

### `effective_requirement[4]`

> 旧轮次展开后按G344依真实来源分区展示完整合法成果及可信整轮汇总，包含以后正式接入且通过验收的低频来源的合法记录；仍遵守G345—G353“其他来源”的已有适用及局部例外，不将原图文件下载成果混入S04抓取/收录历史。

**部分达成**　src/server/crawl/counters.js:205–224 生成 artists[id]。task-view.js:189–209 仅取目标画师快照。TaskHistory.vue:32–62,169–193,207–211 按 main 分流，汇总取 newPages 和 workCounts，缺快照显示未知。库证 H 的唯一快照无 artists，未能核对真实低频来源、完整成果与汇总值。

### `effective_requirement[5]`

> G301右侧主分组单开、G302切换画师保持同类主分组、G303未展开时全部收起及G286/G291已Locked的同任务浏览记忆继续生效。页码跳转不得触发后台重复抓取、修改历史成果、改写任务状态或添加不存在的旧轮次。

**部分达成**　task-state.js:42–51 控制单开与原值返回。TasksPage.vue:111–115 恢复任务 ID，TaskHistory.vue:156–159 跳页只改本地字段。窄屏 TasksPage.vue:38–46,142–144 返回列表会销毁 TaskDetail，再选时 TaskDetail.vue:124,142–145 将 openGroup 初始化为 null。store.js:40–53,313–315 未保存该外层分组。

## R275-GRILL-D006

_intake/extracted/R275_D018/09_需求补全与用户裁决/R275-GRILL-D006_用户裁决.json

SHA-256 `9afb1e375586662ca8f6f85f8d288b8f5ffba413f5910928849c7da833f9ffb3`

**decision_id**

> R275-GRILL-D006

**status**

> LOCKED_USER_DECISION

**decision_date**

> 2026-11-01

**origin**

> 用户原话：“R275 Grill 第6题我选择 A。请以D005最新完整ZIP为基底追加D006裁决，保留全部原规则及D001-D005留痕，更新索引和SHA256，提供新版完整ZIP，然后继续下一道严格去重的需求题。”

**choice**

> A

**decision_kind**

> 用户明确需求裁决；仅决定S04旧历史内部轮次卡片跨真实画师/任务切换的展示行为

**subject**

> S04「更早抓取历史」：主动切换真实画师/任务后旧轮次详细内容一律恢复为摘要态

**example**

> 画师甲旧历史第5轮、第4轮已手动展开；用户改选画师乙后，乙旧历史仅显示自己的各轮摘要。用户随后切回画师甲，甲的第5轮、第4轮也均为仅摘要，需重新点击才能展开。若原先历史主分组处于展开状态，改选画师后外层仍是“更早抓取历史”组展开；若原先外层无打开组，则依G303保持全收起。

**local_override**

> 仅补完G-CAND-342及G-CAND-343等明确保留的“切换不同真实画师/任务时更早旧历史具体轮次展开项是否继承”问题。对G302的外层主分组类型继承和G303的空态不构成覆盖；与G317失败恢复事件、G333最近成果来源次级详情的独立规则不混用。

**not_decided**

> 在同一个真实画师/任务内，从旧历史分页第1页切到第2页再返回第1页时，先前手动展开的旧轮次详情是否恢复，仍属独立未决问题；D006不预设答案。

> 非主动改选真实画师/任务的其它导航场景（如切换S04内页再返回、关闭S04同次运行重开）按G286/G291已Locked的适用范围处理；D006不擅自重写其既有查看上下文规则。

> 旧轮次展开状态是否跨软件重启持久保存、历史内部滚动与空历史提示的其他未决细节不由本题裁定。

**整题结论　部分达成**　达成 5、部分达成 1、未达成 0、不涉及 0

### `effective_requirement[0]`

> 当用户在S04「抓取任务」页左侧主动从真实画师/任务甲改选为不同的真实画师/任务乙时，乙的「更早抓取历史」主分组内部所有旧轮次详情默认均收起，只显示乙的真实旧轮次摘要。不得继承或复用甲此前手动展开的轮次详情。

**达成**　TasksPage.vue:134–140 切换 ID 时置 detail=null。TaskDetail.vue:17,62–66 使旧组件卸载。TaskHistory.vue:112,132–143 配合 task-state.js:193–198 重置 openRounds。库证 H 给出两个真实目标，均无可点旧卡。

### `effective_requirement[1]`

> 同次运行内，之后再从乙切回甲或改选任何其他真实任务，目标任务旧历史轮次详情仍全部收起。即使用户此前对该任务展开过第5、第4轮，也不按画师分别记忆和恢复展开项；需要时由用户再次手动展开。

**达成**　TaskHistory.vue:112,132–143 每次新建或变更 taskId 取空数组。store.js:40–53,337–338 的 historyOtherOpen 仅被 TaskHistory.vue:47–53,196–198 用于内层其他来源，未用于 :147–152 的轮次开合。

### `effective_requirement[2]`

> 遵守G302：若原来已打开「更早抓取历史」这一右侧主分组，跨真实任务切换时仍保留“同类主分组已打开”这一外层类型，里面呈现新任务真实历史摘要；仅其内部具体轮次详情重置为全收起。若先前右侧全部主分组收起，遵守G303，改选新任务后仍全部收起，不为本规则额外打开历史主分组。

**部分达成**　宽屏 TasksPage.vue:16–33 保留 TaskDetail 实例，TaskDetail.vue:148–154 经 task-state.js:49–51 原样返回 openGroup，包括 null。目标 confirmedEmpty 时主动清空。窄屏 :38–46 返回列表后重新创建详情，原打开组丢失。库证 H 无非空历史可做点击对照。

### `effective_requirement[3]`

> 用户在目标真实画师/任务的旧历史内可以按G341手动展开某轮，依G342多轮同时展开，依G343重新点击某轮只收起该轮；本规则只要求跨真实任务改选时清空该内部轮次展开状态，不改变同一任务内正常多轮展开能力。

**达成**　TaskHistory.vue:17–30,147–153 调用 task-state.js:187–190。includes 命中只 filter 当前 ID，未命中以展开运算符保留已有 ID。此处为代码证据。

### `effective_requirement[4]`

> 旧历史内容、轮次排序、数据归属、可信来源成果与统计不变，遵守G340/G344及G345-G353；只重置旧轮次展开的视觉状态，不删除旧历史、重置抓取成果、改变任务执行、不触发额外抓取、下载或网络探测。

**达成**　TasksPage.vue:134–140,172–196 请求本地 GET /api/dashboard/tasks/${id}，序号匹配才接纳。task-view.js:177–210 只 SELECT 目标画师数据。TaskHistory.vue:138–144 只更新展示变量。未见切换链路提交抓取、探测、下载或写库。

### `effective_requirement[5]`

> D005已锁定的固定20轮每页、页码直达继续有效。本决定不授权改变已锁定的页码设计，也不预先规定跨页返回时先前展开项是否保留。

**达成**　TaskHistory.vue:68–79,125–141 的 taskId 监听只重置页码与展开项，分页仍调用 task-state.js:204–213。未对跨页返回赋予额外判据。

## 统计

整题 6 题，达成 1、部分达成 5、未达成 0、不涉及 0。

effective_requirement 共 32 条，达成 22、部分达成 8、未达成 0、不涉及 2。choice_text、澄清、局部裁决及示例与对应生效条文合并核查，不重复计数。

## 第 2—5 项自证

2. 本次仅生成本报告。未增加模块、依赖、继承、可变状态或代码文件。报告中按调用方、状态持有者和数据读取位置列证。

3. 未改动产品逻辑，未增加补丁、旁路或迁移。

4. 未增加公开接口和校验。未将空样本、超时或未决项认定为实测通过。

5. 引文直接取自六份 JSON。共用查询和构建定位集中列示，各条按证据编号引用。
