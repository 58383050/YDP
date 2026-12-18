# R275 实机核查 · D013—D018 与两份后发决定

2026-12-14 上海时间。原件根目录为 `_intake/extracted/R275_D018/`。下文代码路径以 `src/` 为根。各题先列题级结论，再按 effective_requirement 数组原序逐条判定。末附八份完整原文，保留原字段、用户原话、范围和覆盖说明。题级与条级分开统计。

达成可依据完整代码路径。部分达成包括已见实现但关键分支缺证的情况。未达成须有反向证据。不涉及用于范围说明、已被覆盖的旧边界或本次未触发的治理事项。代码路径未标实调的均为静态核对。

## 取证记录

- **H**　`curl.exe -sS --max-time 5 http://127.0.0.1:3001/` 首次返回 `<title>R275 瀑布流浏览</title>`，引用 `/assets/index-DNdsJg3v.js` 与 `/assets/index-BiUTMizU.css`。随后 GET `/api/dashboard/tasks`、`/api/dashboard/results`、`/api/ui-prefs/task_split_ratio`、`/api/artist-panel`、`/api/review/items?status=open`、`/api/notifications` 各轮超时上限 55 秒、45 秒，均返回客户端 `timed out`。首轮任务详情 /api/dashboard/tasks/855 也超时。第二轮首页与 JS 请求超时。单独复取审核接口得 `curl: (28) Operation timed out after 3015 milliseconds with 0 bytes received`。未把超时解释为业务空集。
- **J**　同名本地 `dist/web/assets/index-DNdsJg3v.js` 字面检索。已确认、总数未知各 0 次，新增PID合计、待确认图片页、作品归属／来源冲突待核、新增待确认画师、本批新增的画师、待确认事项已全部解决各 1 次，task_split_ratio 2 次。CSS 中 artist-panel__notice 1 次。未比对线上脚本字节。
- **P**　Python sqlite3 以 `file:.data/r275.db?mode=ro`、uri=True、`PRAGMA query_only=ON` 读取。各次查询独立取样。`SELECT source,count(*) FROM crawl_work GROUP BY source` → D 179、Y 3138，无 P 行。
- **T**　`SELECT status,count(*) FROM crawl_task GROUP BY status` → done 36、failed_retryable 25、queued 793、running 1。`SELECT * FROM ui_pref` 共 6 行，键为 waterfall_theme、waterfall_hotkeys、waterfall_show_reso、waterfall_full_img_preload、waterfall_strict、waterfall_anchor。
- **A**　逐表 `SELECT count(*) FROM 表名` → artist 918，work_attribution、work_participant、review_item、account_fault 各 0。`SELECT count(*) FROM account WHERE status='pending_archive'` → 0。没有向生产库补造样本。
- **F**　Node 直接导入前端纯函数，参数为内存示例，未接生产写面。画师 1、2 分别带 issue f1、f2。exceptionIdSet 的 subjects 为 ['123']、['123','f1'] 时分别得 []、[1]。newlyEnteredArtists([1],[1,2,2,3]) 得 [2,3]。exceptionNewCard({ids:[2,2,3],seq:1}) 得 code G199、zone normal、count 2、target.ids [2,3]。另实调 sourceFieldText 与 clampRatio，结果见 D013、D014。
- **B**　Node 导入 `web/artist-panel/exception-feed.js` 的 createExceptionFeed，注入 F 两行、mode 固定 exception，先读空集，再对两种 source 各读 f1/f2 两项、空集、空集。实际输出如下。此为前端分支取证，未在生产触发审核。

```text
manual
new [ 2, 1 ]
leave false
background
new [ 2, 1 ]
leave true
```

## R275-GRILL-D013 · 部分达成

S04 Pixiv总页数未知的PID只按已有逐件标记显示，不另设未知总页数作品数量统计卡或专门汇总行

choice　A

### R275-GRILL-D013 · 1

~~~text
Pixiv单PID图片页总数确实未知时，继续依G217在对应真实作品详情显示“已确认N张／总数未知”；无法验证时保持未知，不伪造N或总数。
~~~

**未达成**　server/crawl/task-event-repository.js:31–50 只在全部 basicPids 的 pagesTotal 都为整数时求和，否则 pageInfo=null。web/dashboard/TaskSourceProgress.vue:165 调用 source-labels.js:88–91。实调 complete=3、total=null 得「当前未知」。构建 J 无「已确认」「总数未知」。库 P 无该来源样本。

### R275-GRILL-D013 · 2

~~~text
不另外设立“总页数未知作品”数量的独立统计卡、专用汇总行或总量指标；不把未知件数放进G456已锁定的三张整批次KPI。
~~~

**达成**　server/crawl/results.js:135–157 的 kpis 仅 newPages、completeWorks、partialWorks。web/dashboard/PixivKpiCards.vue:46–49 另取 newPidTotal、newImages、completeWorks、partialWorks。ResultsArtistGroups.vue:69–78 无未知作品计数。

### R275-GRILL-D013 · 3

~~~text
现有G211基本PID详情及图片页信息、G212待确认/未知图片张数、G214新增PID与新收录图片数、G219突出信息仍须按其自身真实口径展示，不能因本裁决删除。
~~~

**部分达成**　web/dashboard/source-labels.js:12–14、88–91 有 basicDetail、pageInfo。ResultsArtistGroups.vue:69–78 有 pendingPages，PixivKpiCards.vue:16–21、46–49 将前两项放入 primary 卡。server/crawl/task-event-repository.js:39–50 只返回汇总值，未见逐件页进度。库 P 无从核对实际数字。

### R275-GRILL-D013 · 4

~~~text
页数重核时机、抓取算法、身份验证、下载和重试不由本题改变或发明；如后续技术核实证明缺业务规则，需另据证据处理。
~~~

**不涉及**　server/crawl/results.js:135–157 和 web/dashboard/source-labels.js:81–95 是读投影与格式化路径。未发起抓取、验证或下载。

## R275-GRILL-D014 · 部分达成

S04程序重启后不恢复此前选中的具体抓取任务；不把业务视图/数据恢复与UI体验偏好持久化混为一谈

choice　A

### R275-GRILL-D014 · 1

~~~text
退出并重新启动程序后，进入S04仍按G262/G290默认「端口监控」；主动进入「抓取任务」时，不自动恢复上一运行中选中的画师、准确任务ID或轮次，不擅自改选另一个任务。
~~~

**部分达成**　web/dashboard/DashboardPage.vue:43–60 普通进入取 ports，web/shell/store.js:40–42 初值 null。但 TasksPage.vue:111–116 在未指定深链时复用 taskUi.selectedTaskId。前端 runId 变化处理见 NotificationSidebar.vue:320–333，只重建通知模型。保持网页打开、服务重启再进任务页的路径没有相应清空。未重启实机。

### R275-GRILL-D014 · 2

~~~text
在同一次程序运行期间，S04内部切页以及关闭S04面板再打开的合法选中任务/筛选等查看上下文仍按G286/G290/G291维持，不得将D014的跨进程重启重置误用于同次运行。
~~~

**达成**　web/shell/store.js:310–338 保存选中 ID、搜索、状态筛选和展开项。web/dashboard/TasksPage.vue:105–124 重挂读同一对象，卸载取消监听。DashboardPage.vue:43–60 单独初始化页签。库 T 未见任务选中偏好。

### R275-GRILL-D014 · 3

~~~text
S04不以历史界面快照作为真实任务/统计数据的跨重启恢复依据；重启后应读取当时可核验的业务数据。真实任务、抓取历史、已入账成果、队列与故障恢复等按照现有业务持久化与数据安全规则继续保存或恢复，本条不授权清空或放弃恢复。
~~~

**部分达成**　库 T 可读 855 条任务。web/dashboard/TasksPage.vue:160–185、265–274 重新请求列表及详情，server/crawl/task-routes.js:35–48 按 ID 读取，无记录返回 404。接口 H 超时，未做重启、故障恢复或跨重启数据比对。

### R275-GRILL-D014 · 4

~~~text
G296由用户拖动的抓取任务左右分栏比例跨网页刷新和程序重启保存，属于UI体验偏好，仍完整有效；有有效比例则恢复，无有效比例按G293默认约35%/65%。
~~~

**达成**　web/dashboard/TasksPage.vue:145–158、248–260 拖动结束保存，挂载读 task_split_ratio。server/crawl/task-routes.js:15、51 起与 ui-prefs.js:7–12 连接 ui_pref。库 T 无此键。实调 task-state.js:12–20 的 clampRatio(null)、clampRatio(0.42) 得 0.35、0.42。未写偏好或重启。

### R275-GRILL-D014 · 5

~~~text
其他S04浏览/交互状态如搜索、筛选、端口卡片展开、滚动位置或页码是否跨重启持久化，本条不作未经用户逐项明确的普遍裁决；如另有现行有效后发规则，依其执行，不得自行删除已锁定的UI偏好。
~~~

**不涉及**　web/shell/store.js:40–49、310–338 可见会话字段。此处不据其存储位置推定其他字段的跨重启义务。

## R275-GRILL-D015 · 部分达成

可信合作作品的作品级“归属待核实”不因其参与关系自动映射为每位参与画师的F17异常筛选；作品待核仍留右侧重要区

choice　B

### R275-GRILL-D015 · 1

~~~text
合作作品已有可信多位参与画师，但主要作者及合法作品归属仍需人工核实：该作品只在G496/G499规定的右侧重要区“归属待核实”按原有真实证据展示或处理，不因为其涉及画师甲、乙就自动使甲、乙进入左侧500px画师级“需要人工确认”异常筛选。
~~~

**达成**　web/artist-panel/panel-model.js:41–63 只查 pendingArchive 和账号故障 issue，不遍历参与表。server/notifications/cards.js:81–82、zone-registry.js:23–30 将 work_owner_pending 放在 G499 important。见实调 F、库 A。

### R275-GRILL-D015 · 2

~~~text
同一作品待核是一项真实作品级审核事项，不因有两位或更多参与创作者而复制成多条人工待办，也不把作品归属争议误写成任何参与画师账号故障。
~~~

**达成**　server/attribution/review.js:53–67、88–93 以 kind 与 subjectKey 找既有项，participants 追加为证据。server/notifications/cards.js:81–90 按 item.id 出卡，账号故障另走 issue。库 A 无合作实例。

### R275-GRILL-D015 · 3

~~~text
如果画师甲或乙本身另有可信、独立有效的账号、身份关联或人工审核待办，则该画师仍按现行F13/GM/G150进入异常筛选；本条只排除“仅由该合作作品待核自动推导画师级异常”的情况，不阻断其他真实状态。
~~~

**部分达成**　实调 F 加入 f1 后只返回 1。server/artist-panel/query.js:106 另供 pendingArchive。web/artist-panel/panel-model.js:41–63 没有从独立身份审核项直接关联画师的分支，未能证实不带账号故障的身份待办可入列。

### R275-GRILL-D015 · 4

~~~text
保留G494可信主要作者归属、G496作品待核入口、G499右侧重要区位置及G520跳转原人工审核页；仅有证据并依法审批后才能修改归属，不额外授权自动推断作者、同步全库绑定、修改文件或跨来源无证据合并。
~~~

**部分达成**　server/notifications/cards.js:81–82 → web/shell/notification-targets.js:7 按 item.id 进 review-item。server/attribution/routes.js:29–30、53–55 接受受理与裁决。review.js:53、69–79、168–176 允许 work_owner_pending 默认空 evidence，confirm.js:79–98 检查画师存在与冲突后调用 applyOwnerDecision，未见该类空证据的阻断。未执行写请求。

### R275-GRILL-D015 · 5

~~~text
不为剩余未明确的其他类别待办设计统一自动映射，F13/GM对应已有的真实人工待办继续有效。
~~~

**达成**　web/artist-panel/panel-model.js:41–63 未对任意 subject 作画师映射。server/notifications/cards.js:78–90 仍各自输出绑定候选、审核和故障卡。库 A 为空，按代码判。

## R275-GRILL-D016 · 部分达成

F17异常筛选同批新增多位画师：点击合并人数提示后先列出本批真实新增画师，由用户选定一位再精确定位

choice　B

### R275-GRILL-D016 · 1

~~~text
仅当F17左侧500px画师列表的“需要人工确认”异常筛选已启用，且一次后台真实更新使至少两位不同画师首次进入当前异常筛选集合，按G199短提示显示本批新增不同画师人数。
~~~

**部分达成**　web/artist-panel/exception-feed.js:52–69 用 hadLoaded、mode 和集合差，实调 F 得两人。该段未区分 source，manual 也可进入。App.vue:25–26 关闭侧栏会卸载，ArtistPanel.vue:316–319 释放订阅，重挂首次读不报新增。展示位置依 D017。

### R275-GRILL-D016 · 2

~~~text
用户主动点击该次“新增N位待确认画师”提示时，先展示本批真正新进入的画师列表供选择，不自动定位第一位、不连续轮转；每位画师只出现一条名单选项，同画师多待办不复制。
~~~

**达成**　web/shell/notification-targets.js:15–22、NotificationSidebar.vue:54–66、141–146、392–394 点击只设置 pickBatch。exception-notice.js:10–24 的 Set 去重见 F，选项按 ID 生成，无自动选首项。

### R275-GRILL-D016 · 3

~~~text
用户明确选择名单中某位后，定位左侧当前真实筛选集合内该画师并使其可见；按现行L02排序和G129滚动定位，不擅自改变勾选、名称搜索、其他筛选、任务或F13处理焦点。仅定位、不可自动执行人工决定或打开F13。
~~~

**部分达成**　web/artist-panel/panel-model.js:90–104、134–164 排序。web/shell/NotificationSidebar.vue:300–307 请求指定 ID，ArtistPanel.vue:284–288、476–477 → PanelList.vue:184–189 仅滚动。未在定位时要求 panelMode 为 exception。

### R275-GRILL-D016 · 4

~~~text
如果提示对应画师已被合法处理并退出筛选或已无法核实定位，不能冒充定位成功或跳转其他画师；可以如实显示不可定位，名单和定位始终基于真实当前状态。取消选择不得产生业务副作用。
~~~

**部分达成**　web/shell/NotificationSidebar.vue:141–146 直接映射旧 pickBatch，缺行仍生成编号选项，:300–311 可取消。退出筛选后若普通列表仍有同 ID，web/artist-panel/PanelList.vue:184–189 查到 DOM 即返回 true，未核对 exceptionIds。无行时有失败反馈（侧栏 :188–195）。

### R275-GRILL-D016 · 5

~~~text
与S04独立抓取成果G402—G441的每画师独立新加入提示完全隔离；其5秒倒计时、滚动容器和点击清除语义不因此套用于F17异常画师提示。
~~~

**达成**　web/dashboard/useResultsToasts.js:17、47，dashboard/toast/useToastTimers.js 与 shell/tokens.json:67 使用 5000 ms。web/shell/exception-notice.js:10–25 只建 G199 卡，NotificationSidebar.vue:256–265 送入 applyCards。

### R275-GRILL-D016 · 6

~~~text
F17此人数提示的到期、关闭与名单呈现细节未由B决定；原G203对此仍保留真实未决的生命周期边界。
~~~

**不涉及**　D017 duplicate_review.change 及 effective_requirement[1] 已后发覆盖。web/shell/notification-model.js:43–85 为实际消费路径，不另判旧未决时限。

## R275-GRILL-D017 · 部分达成

G196/G203新增N位异常画师变化提醒统一迁至现有右侧普通通知区，按已Locked的N系列规则运行；左侧不重复弹提醒

choice　右侧通知栏，遵循现行右侧通知规则（无新时限选项）

### R275-GRILL-D017 · 1

~~~text
F17异常筛选已开启、后台真实更新使一个或多个此前未在筛选中的不同画师进入真实人工待办集合时，按G199计算新增不同画师数量；本次新增提示只通过现有右侧通知栏的普通通知区呈现，不在左侧另外弹独立短提示。
~~~

**部分达成**　实调 F、B 显示去重和来源边界。web/artist-panel/panel-feed.js:20–25 → shell/store.js:228–235 → shell/exception-notice.js:10–25 → server/notifications/zone-registry.js:23 指向 normal。ExceptionFilterBar.vue:7–15 只有计数和退出。B 中 manual 也产生新增回调。

### R275-GRILL-D017 · 2

~~~text
新的右侧普通区通知依GENERAL G28—G30和N01—N19适用的同类合并/折叠、排序、可见已读、未读数、完成状态、清理及重启按真实待办重建规则处理；不添加本提醒的独立5秒/10秒倒计时或自动消失/点击后必清除规则。显示完成不等同人工事项处理完成。
~~~

**部分达成**　web/shell/NotificationSidebar.vue:256–298、357–381 接入合并、解决、可见已读和清理，notification-model.js:43–85 按 code 合组及排序。:320–333 的 runId 变化会舍弃旧通知模型，但 store.js:228–235 留有 exceptionNew，侧栏 :215 挂载时可重投旧批。未实测服务重启。

### R275-GRILL-D017 · 3

~~~text
不把“新增N位”事件伪造成N个新的独立人工待办；同一画师多待办只计一个新入列画师。若重启时已有待办依N04重建活动状态，不能将其伪称为本次刚新增事件。
~~~

**部分达成**　实调 F 为一张卡，web/artist-panel/exception-feed.js:53–68 首读不报新增。web/shell/NotificationSidebar.vue:215、320–333 在保留网页的情况下未同步清除旧批次，重新挂载存在重投路径。库 A 无真实重建样本。

### R275-GRILL-D017 · 4

~~~text
用户点击该右侧通知后，按D016=B先展示本批真实新进入画师供用户选择，再按G150/G203当前有效性确认定位到F17左侧对应画师；不自动打开F13处置页、不勾选或更改过滤、无证据定位时不假称成功。
~~~

**部分达成**　web/shell/NotificationSidebar.vue:392–394、300–311 先选后请求，不改过滤或打开审核。web/artist-panel/ArtistPanel.vue:284–288 只转交 ID，PanelList.vue:184–189 用 DOM 命中回报成功。见 D016 第 4 条。

### R275-GRILL-D017 · 5

~~~text
F17原有行内状态、异常筛选人数、排序、画师定位及G180同故障两端联动保持；只移走额外变化提醒，不取消任何真实待办及状态。
~~~

**达成**　web/artist-panel/ArtistRow.vue:142–146、ExceptionFilterBar.vue:7–15、panel-model.js:134–164 保留状态、计数和排序。SourceButtons.vue:215–217 与 web/shell/notification-targets.js:8 同用故障 issue。库 A 无真实故障，按代码判。

### R275-GRILL-D017 · 6

~~~text
G204异常全部解决时的另一条说明，及S04抓取成果G402—G441的新增参与画师提示，均不属于此次迁移范围，需依各自现行规则。
~~~

**不涉及**　web/artist-panel/ArtistPanel.vue:390–394 与 dashboard/useResultsToasts.js:47 是另外两个出口。前者另见 D018。

## R275-GRILL-D018 · 部分达成

F17异常筛选所有待办全部真实解决的G204一次性提示，锚定当前可见画师列表最上端显示3秒，右侧通知栏不显示

choice　A

### R275-GRILL-D018 · 1

~~~text
仅当满足G204后台合法处理最后有效待办、当前F17异常筛选真实归零的原触发条件，产生一次“待确认事项已全部解决”（或同义）提示。
~~~

**部分达成**　实调 B 只有后台清零得到一次 leave true，重复空集无回调。web/artist-panel/exception-feed.js:78–80 只比较 ID 集合。ArtistPanel.vue:248–249 将 panel 更新统一标为 background，未核验最后一项的处理结论。web/artist-panel/open-items-api.js:5–10 对请求失败抛错。

### R275-GRILL-D018 · 2

~~~text
提示显示在F17画师列表当前可见结果区域的最上端，3秒后自动消失；不要求滚动至列表起点，不抢焦点、不改变画师勾选、任务或筛选结果。
~~~

**部分达成**　web/artist-panel/PanelList.vue:6–14、226–233 在滚动容器首位用 sticky/top:0 和 role=status。ArtistPanel.vue:251–255 监听文本，shell/tokens.json:57 为 3000。App.vue:25–26 用 v-if 卸载，ArtistPanel.vue:324 清计时器，shell/store.js:102–103、212–222 仍留提示。三秒内关闭再开时文本监听未设 immediate，存在不再到期的路径。

### R275-GRILL-D018 · 3

~~~text
此提示不加入右侧F13通知栏、不作为真实人工审核待办、不会因消失而改变实际持久化业务事实。
~~~

**达成**　web/artist-panel/ArtistPanel.vue:390–394 仅调用 showExceptionNotice。web/shell/store.js:212–222 按 seq 清除 exceptionNotice，不产生 G199、审核写入或数据库操作。构建 J 有对应提示文本。

### R275-GRILL-D018 · 4

~~~text
G200异常筛选清零退出、D002恢复名称搜索、D003同次运行草稿约束全部保持有效，提示和恢复行为互不阻塞。
~~~

**达成**　web/shell/store.js:175–190 进出时保留和恢复 panelDraft。web/artist-panel/ArtistPanel.vue:390–394 同步切 search，再调用 restoreSearch；web/misc-search/artist-search.js:201–207 对非空草稿重新检索，不等待计时器。

### R275-GRILL-D018 · 5

~~~text
D017的“新增N位待确认画师”通知继续位于右侧普通通知区，按其既定生命周期；G204完成提示单独按本D018展示，不套用D017的N系列通知规则。
~~~

**达成**　web/artist-panel/panel-feed.js:22–24 分派 leave 与 onNewArtists，web/shell/store.js:212–235 分别持有 exceptionNotice 和 exceptionNew。G199 分区见 server/notifications/zone-registry.js:23。这里只判两个显示出口，计时缺口见本题第 2 条。

### R275-GRILL-D018 · 6

~~~text
G204原文对后台真实清零单次说明有明确触发条件；不借D018单独新增手工清零消息类型或其他后发未批准行为。
~~~

**达成**　web/shell/stream-wiring.js:23 传 source，ArtistPanel.vue:306–307、385–386 与 exception-feed.js:78–80 的明确 manual 路径静默。实调 B 得 leave false，未见单独手动消息类型。其他更新来源的边界见本题第 1 条。

## R275_后发工程决定.md · 部分达成

~~~text
本文件记录用户在R274之后明确确认的工程约束，不新增、删减或重新选择产品Locked，不新增G编号。
~~~

~~~text
1. 从零建设独立、干净、经得起调整的新工程；旧工程不作为代码参考、复用来源或运行依赖，不读取包外旧源码、旧补丁、集成版或旧报告中的实现片段来绕回。
~~~

**部分达成**　package.json:1–28 指向 src/server/main.js、Vite、Vue 与 Vuetify。H 对应 R275 首页，T 可读独立库。当前入口可核，单凭运行产物无法追溯所有历史代码来源。

~~~text
2. 唯一例外为本包 `01_唯一授权代码基底/Yande.re 瀑布流浏览-0.37.5.user.js`，与R274原条目及用户F盘文件逐字节一致；保留原件，新工程可按需求拆分调整。正常第三方依赖允许，不强制重写通用库。
~~~

**部分达成**　Get-FileHash 对包内 01_唯一授权代码基底 与 sources/frozen 下同名 JS 实测 SHA256 均为 C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC。未读取 F 盘或旧工程，不能证实其余副本。

~~~text
3. 瀑布流视觉结构与浏览行为按 `G-GOV-UI-ORIGINAL-WATERFALL-20261029` 及后发有效专项Locked保留，不把从零建设解释为重画UI，也不冻结内部代码组织；不恢复已取消功能及被否定的V5。
~~~

**部分达成**　web/waterfall/WaterfallCard.vue:10、208–216 有 posts-image-card、右键 ctx 与悬停动作。H 后续超时，没有逐屏视觉比对或全部浏览行为回归证据。

~~~text
4. R274有效需求、G557、禁重问、撤销和部分覆盖继续生效。原件中的旧源码路径、旧工程状态、保全947文件或必须运行旧工程等描述，只是R274来源记录，不能作为R275施工指令。G04-SOURCE-AUDIT及G557中要求借旧源码取证的工程手段在此范围被后发决定覆盖，功能保护与证据诚实要求不变。
~~~

**达成**　本次按 D017 duplicate_review.change 核 D016，第 6 条保留原句并分开计数。取证仅用 H、J、P、T、A、F、B 和现工程代码、授权 JS 哈希。未按旧路径取证。此为本次核查执行结论。

~~~text
5. 既有E0仅复用仍有效且不引入旧实现的非代码证据。新工程建立独立运行/测试基线；旧E1绑定旧工程的架构与实施路线须重新设计审核，旧PASS不覆盖新设计。不重做Grill，不把旧项目小修计作新工程完成。
~~~

**部分达成**　package.json:8–16 有独立启动、构建和测试入口，H 有实际首页。未用旧 PASS，亦未检查历史设计审核。没有以入口存在推定测试通过。

~~~text
6. UI、设置、安全、任务和下载等产品规则按现行有效原文验收；文档与哈希通过不等于功能、性能或恢复通过。来源不明/证据缺口如实登记，不猜测、不盲删合法功能。
~~~

**部分达成**　H 业务请求未得到有效响应，T 只证实任务记录。D013 第 1 条有直接反证；设置见下文 G551。未取得全产品性能、恢复及下载验收证据。

~~~text
7. 本包不批准具体架构、数据库切换、生产迁移或服务重启。原R274完整封存，本包仅删除新工程输入中的旧实现材料；不删除或覆盖用户旧项目及已有成果。
~~~

**不涉及**　本次仅 GET、只读 SQL、文件读取及内存函数调用。未启动迁移、重启或架构变更，旧项目封存状态未检查。

## G557_规则效力裁决.md · 部分达成

~~~text
**新增权威决议：G-CAND-557。** 这是单次人工后发全局覆盖，之前R273的A/B草案已失效，不再作为可选择内容保留。
~~~

**不涉及**　裁决效力声明。当前应用 H 不提供历史裁决版本读面。本次未引入旧草案。

## 直接执行的六条原则

~~~text
1. **以具体证据为准**：明确后发Locked与撤销、纠错优先；完整失效项不进入执行规则；局部覆盖只执行剩余有效内容。
~~~

**达成**　本次按 D017 的 change 字段与 D018 的 choice_resolution 分别核对，保留 D016 定位检查。实调 B 和 web/shell/exception-notice.js:10–25 可区分两种通知。

~~~text
2. **禁止凭统计盲删**：旧统计多报的所谓“额外2条”无编号/逐句后发证据，不是清理对象，也不能让用户猜。
~~~

**不涉及**　本次未清理规则。生产库 A 的零行未用作删除依据。

~~~text
3. **历史工作阶段文字不再约束当前编码**：旧`GRILL_ONLY`、旧“等待Grill”和旧“不能运行源码”等只记录当时状态；R274启动编码副本合法，不能由此推导旧代码已经实现或测试通过。
~~~

**不涉及**　H 与 F、B 是现工程实际输出。未核历史启动副本或旧测试状态。

~~~text
4. **合法原版功能不丢**：未被明确取消的原始功能保留并回归验证；旧代码里已被否决的功能不得重启。
~~~

**部分达成**　web/waterfall/WaterfallCard.vue:10、208–216 可核右键及悬停。未取得所有合法原版功能的实机回归证据。

~~~text
5. **证据不足时隔离具体冲突，不猜测**：遇到有真实编号/原文的冲突，在待核队列写明双方原句、代码路径、风险和下一步证据验证；不让编码代理自己决定用户产品行为。
~~~

**不涉及**　D016 与 D017 有明确覆盖文本。D013 的代码差异已列为未达成，未发现需在这八份原件之间新增裁决的具体冲突。

~~~text
6. **禁重问**：这类旧决议效力政策一次裁决，不得换个名字重问；只在出现新的、无法通过现有规则和源码解决的具体冲突时才可能收集新的用户决策。
~~~

**达成**　本轮未就旧决议提问，D018 按原件 choice_resolution 核定。该结论限本轮操作。

## 执行优先级（按事项而非简单编号大小）

~~~text
用户本次G557及其后的明确裁决 > 有效后发专项Locked和明确纠错/撤销 > 未被覆盖的较早Locked > 仍合法的原版行为。撤销与被覆盖的文字没有执行效力；未验收状态不得被静态记录伪装成实现。非G规则遇后发G冲突亦按具体事实与生效范围核验，不能整文件删除。
~~~

**达成**　本次按作用范围分别检查 G199 与 G204。H 超时和 A 空表均保留取证边界。未用旧静态记录认定服务恢复。

## 已核实的样例

~~~text
- G543撤销G19库外反查禁令，旧G19不在R274现行G中。
~~~

**达成**　web/App.vue:14 起有 misc-search 结果页，web/misc-search/MiscSearchPage.vue:16–23 有开始及继续入口，构建 J 的「开始反查」出现 2 次。仅核现产品入口，未对外发起查询。

~~~text
- G551覆盖G550的“同时展示并可同时操作”部分，G550保留抽屉原状态的条款。
~~~

**达成**　web/shell/TopBar.vue:33–35 以独立状态挂载抽屉和扩展页。SettingsDrawer.vue:10、404 处理 extensionOpen，settings-extension/ExtensionOverlay.vue:54–58 用 showModal()，关闭扩展不卸载抽屉。

~~~text
- G479顶栏七入口取代G115/G117过期的六入口表述，不删除尚有效的旧规则其余部分。
~~~

**达成**　web/shell/TopBar.vue:18–29 同时装配 TopBarInfo 与 TopBarActions。TopBarInfo.vue:3–4 有一个画师按钮，topbar-model.js:6–15 六个 action 经 TopBarActions.vue:6–18 渲染，合计七处。

~~~text
- G548—G556是设置适配现行选择；不可再询问Q1—Q9。
~~~

**部分达成**　web/shell/SettingsDrawer.vue:4–18 与 settings-extension/ExtensionOverlay.vue:25–28 可见设置及账号、优先级、数据页面。本次未重问，指定原件未给 Q1—Q9 全部具体断言，未据页签推定全部适配。

~~~text
- R176撤销、R182纠错及G394禁显示匹配数量继续遵守。
~~~

**部分达成**　web/dashboard/ResultsSearchBar.vue:4–21 仅输入、清空，ResultsPage.vue:152 及 labels.js:336 有无匹配空态。未取得 R176、R182 的逐项内容，亦未据此扩大检索范围。

## R275工程适用边界

~~~text
上述产品规则效力和禁重问原则保留；引用旧代码取证或947源码基线的工程步骤，按同目录《R275_后发工程决定.md》替换。唯一可参考业务代码为授权原版JS，旧项目不参与新实现。
~~~

**达成**　本次取证只对包内授权原件与冻结 JS 做哈希比对，运行基线为 H、J、P、T、A。未使用旧工程。

## 原件全文

以下按 UTF-8 解码，统一换行。附录不重复计数。

### 09_需求补全与用户裁决/R275-GRILL-D013_用户裁决.json

```json
{
  "decision_id": "R275-GRILL-D013",
  "status": "LOCKED_USER_DECISION",
  "decision_date": "2026-11-01",
  "choice": "A",
  "origin": "用户原话：“a ，你自己再好好检查一下是不是重复”",
  "subject": "S04 Pixiv总页数未知的PID只按已有逐件标记显示，不另设未知总页数作品数量统计卡或专门汇总行",
  "duplicate_review": {
    "result": "NOT_ALREADY_LOCKED_AS_AN_EXACT_CHOICE",
    "evidence": [
      "G-CAND-217/SC01=B已锁定的是单PID“已确认N张／总数未知”的进度文案；原文明确保留“未知类别是否单设总量卡片”未决定。",
      "G-CAND-211已锁定PID基本详情及逐页进度，G-CAND-212/214/219已锁定其它统计字段，未就未知总页数PID另设数量卡作决定。",
      "G-CAND-452与G-CAND-456仅锁定独立抓取成果页整批次顶部恰好三张KPI；不能自动推断Pixiv来源详情是否额外存在“未知总页数作品数”的卡片或汇总行。",
      "已检索D001—D012用户裁决和包内全部G/非G规则文本，未发现该特定“是否新增未知数量卡”问题的后发明确选择。"
    ],
    "caution": "若未来找到早于D013但有效且精确覆盖该问题的用户裁决，须依规则效力流程核对；本检查不是全量未决需求清零证明。"
  },
  "effective_requirement": [
    "Pixiv单PID图片页总数确实未知时，继续依G217在对应真实作品详情显示“已确认N张／总数未知”；无法验证时保持未知，不伪造N或总数。",
    "不另外设立“总页数未知作品”数量的独立统计卡、专用汇总行或总量指标；不把未知件数放进G456已锁定的三张整批次KPI。",
    "现有G211基本PID详情及图片页信息、G212待确认/未知图片张数、G214新增PID与新收录图片数、G219突出信息仍须按其自身真实口径展示，不能因本裁决删除。",
    "页数重核时机、抓取算法、身份验证、下载和重试不由本题改变或发明；如后续技术核实证明缺业务规则，需另据证据处理。"
  ],
  "references": [
    "G-CAND-211",
    "G-CAND-212",
    "G-CAND-214",
    "G-CAND-217",
    "G-CAND-219",
    "G-CAND-452",
    "G-CAND-456"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012"
  ],
  "scope": "仅S04 Pixiv总页数未知作品的专门数量汇总展示方式；不覆盖既有统计口径、正常进度或顶部三KPI。",
  "decision_source": "用户本轮选择A并要求严格复核是否为重复需求。"
}
```

### 09_需求补全与用户裁决/R275-GRILL-D014_用户裁决及澄清.json

```json
{
  "decision_id": "R275-GRILL-D014",
  "status": "LOCKED_USER_DECISION_WITH_SCOPE_CLARIFICATION",
  "decision_date": "2026-11-01",
  "choice": "A",
  "origin": [
    "用户原话：“R275 Grill 第14题我选择 A。请以D013有效需求精简包为基底追加D014，保留D001-D013及全部有效规则，清理被本轮排重确认的过期待定，更新索引和SHA256，交付完整ZIP，然后继续严格去重后的需求审查。”",
    "用户后续补充：“仪表盘不考虑跨重启数据恢复”",
    "用户纠正：“分栏比例不属于数据啊，这是ui体验方面的”"
  ],
  "subject": "S04程序重启后不恢复此前选中的具体抓取任务；不把业务视图/数据恢复与UI体验偏好持久化混为一谈",
  "effective_requirement": [
    "退出并重新启动程序后，进入S04仍按G262/G290默认「端口监控」；主动进入「抓取任务」时，不自动恢复上一运行中选中的画师、准确任务ID或轮次，不擅自改选另一个任务。",
    "在同一次程序运行期间，S04内部切页以及关闭S04面板再打开的合法选中任务/筛选等查看上下文仍按G286/G290/G291维持，不得将D014的跨进程重启重置误用于同次运行。",
    "S04不以历史界面快照作为真实任务/统计数据的跨重启恢复依据；重启后应读取当时可核验的业务数据。真实任务、抓取历史、已入账成果、队列与故障恢复等按照现有业务持久化与数据安全规则继续保存或恢复，本条不授权清空或放弃恢复。",
    "G296由用户拖动的抓取任务左右分栏比例跨网页刷新和程序重启保存，属于UI体验偏好，仍完整有效；有有效比例则恢复，无有效比例按G293默认约35%/65%。",
    "其他S04浏览/交互状态如搜索、筛选、端口卡片展开、滚动位置或页码是否跨重启持久化，本条不作未经用户逐项明确的普遍裁决；如另有现行有效后发规则，依其执行，不得自行删除已锁定的UI偏好。"
  ],
  "references": [
    "G-CAND-262",
    "G-CAND-286",
    "G-CAND-290",
    "G-CAND-291",
    "G-CAND-293",
    "G-CAND-295",
    "G-CAND-296"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012",
    "R275-GRILL-D013"
  ],
  "scope": "仅S04跨程序重启后不恢复准确任务选中、重新核实业务状态，与G296已锁定的UI分栏比例跨重启偏好并行有效；不修改真实业务持久化、同次运行状态记忆或其他已有UI决定。",
  "duplicate_review": "G286、G291仅同次程序运行状态记忆；G296仅分栏比例跨重启偏好，均未锁定上次选中任务跨重启恢复。D014对上次任务选择属新增用户裁决，与G296不冲突。"
}
```

### 09_需求补全与用户裁决/R275-GRILL-D015_用户裁决.json

```json
{
  "decision_id": "R275-GRILL-D015",
  "status": "LOCKED_USER_DECISION",
  "decision_date": "2026-11-01",
  "choice": "B",
  "origin": "用户原话：“R275 Grill 第15题我选择 B。请先复核G150/G494/G496/G499及所有后发裁决，确认不重复后，以D014有效需求精简ZIP为基底追加D015，保留已有有效规则及D001-D014，清除失效待Grill冗余，更新索引与SHA256并提供最新完整ZIP，然后继续严格排重审查。”",
  "subject": "可信合作作品的作品级“归属待核实”不因其参与关系自动映射为每位参与画师的F17异常筛选；作品待核仍留右侧重要区",
  "duplicate_review": {
    "conclusion": "CONFIRMED_NEW_LOCAL_PRODUCT_BOUNDARY",
    "rules_checked": [
      "G-CAND-150",
      "G-CAND-151",
      "G-CAND-170",
      "G-CAND-193..204",
      "G-CAND-494",
      "G-CAND-496",
      "G-CAND-499",
      "G-CAND-500",
      "G-CAND-501",
      "G-CAND-502..520",
      "G-CAND-531",
      "GENERAL_LOCKED",
      "GM_F01..GM_F15",
      "FS_CURRENT_EFFECTIVE",
      "PF_CURRENT",
      "R275-GRILL-D001..D014"
    ],
    "reason": "G150将跨类别人工待办向画师级异常筛选的映射留待裁决；G496/499/520已确定作品级入口、位置及点击跳转，但未规定由合作作品参与关系导致的画师级异常归集。D001—D014无该特定选择。",
    "limits": "若有某参与画师自身确实存在独立的人工账号/身份/审核待办，仍按已有F13/GM/G150条件进入异常筛选，不能误删其真实待办。可信社团归属作品按G500等特例另行保持。"
  },
  "effective_requirement": [
    "合作作品已有可信多位参与画师，但主要作者及合法作品归属仍需人工核实：该作品只在G496/G499规定的右侧重要区“归属待核实”按原有真实证据展示或处理，不因为其涉及画师甲、乙就自动使甲、乙进入左侧500px画师级“需要人工确认”异常筛选。",
    "同一作品待核是一项真实作品级审核事项，不因有两位或更多参与创作者而复制成多条人工待办，也不把作品归属争议误写成任何参与画师账号故障。",
    "如果画师甲或乙本身另有可信、独立有效的账号、身份关联或人工审核待办，则该画师仍按现行F13/GM/G150进入异常筛选；本条只排除“仅由该合作作品待核自动推导画师级异常”的情况，不阻断其他真实状态。",
    "保留G494可信主要作者归属、G496作品待核入口、G499右侧重要区位置及G520跳转原人工审核页；仅有证据并依法审批后才能修改归属，不额外授权自动推断作者、同步全库绑定、修改文件或跨来源无证据合并。",
    "不为剩余未明确的其他类别待办设计统一自动映射，F13/GM对应已有的真实人工待办继续有效。"
  ],
  "references": [
    "G-CAND-150",
    "G-CAND-494",
    "G-CAND-496",
    "G-CAND-499",
    "G-CAND-500",
    "G-CAND-501",
    "G-CAND-516",
    "G-CAND-520"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012",
    "R275-GRILL-D013",
    "R275-GRILL-D014"
  ],
  "scope": "仅F17左侧画师级异常筛选与右侧作品级归属待核的归集边界，其他真实独立待办不受影响。",
  "cleanup": {
    "stale_fragments_removed": 18,
    "modified_rule_ids": [
      "G-CAND-150",
      "G-CAND-199",
      "G-CAND-204",
      "G-CAND-255",
      "G-CAND-380",
      "G-CAND-452",
      "G-CAND-453",
      "G-CAND-466",
      "G-CAND-494",
      "G-CAND-495",
      "G-CAND-496",
      "G-CAND-517"
    ],
    "open_issues_removed_as_resolved": [
      "G-CAND-255 by G-CAND-260",
      "G-CAND-380 by G-CAND-395 and D012"
    ],
    "other_scope": "修正G199/G204/G494/G495/G496/G517/G452已被后发决定覆盖的过期或矛盾待定句，仅保留有效要求。",
    "extra_confirmed_resolved": "G452/G453 old PG174-PG196 pending text superseded by G454-G476; G466 empty timestamp hint by G468. G452 title updated in both active CSV indices."
  }
}
```

### 09_需求补全与用户裁决/R275-GRILL-D016_用户裁决.json

```json
{
  "decision_id": "R275-GRILL-D016",
  "status": "LOCKED_USER_DECISION",
  "decision_date": "2026-11-01",
  "choice": "B",
  "origin": "用户原话：“R275 Grill 第16题我选择 B。请先复核G196/G199/G201/G203及所有后发规则，确认不重复后，以D015最终精简ZIP为基底追加D016，保留全部有效规则和D001-D015历史裁决，清理已解决的冗余，更新索引和SHA256，交付完整ZIP并继续严格去重审查。”",
  "subject": "F17异常筛选同批新增多位画师：点击合并人数提示后先列出本批真实新增画师，由用户选定一位再精确定位",
  "duplicate_review": {
    "conclusion": "CONFIRMED_NEW_LOCAL_PRODUCT_DECISION",
    "rules_checked": [
      "G-CAND-150",
      "G-CAND-180",
      "G-CAND-193..204",
      "G-CAND-402..441",
      "GENERAL_LOCKED G15/G19/G29/G30/N01..N16",
      "PF_CURRENT",
      "FS_CURRENT_EFFECTIVE",
      "GM_F01..GM_F15",
      "DO_NOT_REASK",
      "R275-GRILL-D001..D015"
    ],
    "reason": "G196 E04=C已决定有新异常画师时短提示且不强制跳转；G199 E07=B已决定同批次新增的不同画师数，G201 E09=B只新增已有画师待办时不弹新增人数提示；G203 E11=B已决定点击才定位且明确将同批多位定位交互留作后续。G402..441为S04抓取成果的其他通知作用域，不能混淆。D001-D015中无针对F17同批多目标选择的裁决。",
    "unresolved_independent": "F17该提示何时失效、点击弹出名单后原提示何时移除，未由本条授权决定，需后续查重。"
  },
  "effective_requirement": [
    "仅当F17左侧500px画师列表的“需要人工确认”异常筛选已启用，且一次后台真实更新使至少两位不同画师首次进入当前异常筛选集合，按G199短提示显示本批新增不同画师人数。",
    "用户主动点击该次“新增N位待确认画师”提示时，先展示本批真正新进入的画师列表供选择，不自动定位第一位、不连续轮转；每位画师只出现一条名单选项，同画师多待办不复制。",
    "用户明确选择名单中某位后，定位左侧当前真实筛选集合内该画师并使其可见；按现行L02排序和G129滚动定位，不擅自改变勾选、名称搜索、其他筛选、任务或F13处理焦点。仅定位、不可自动执行人工决定或打开F13。",
    "如果提示对应画师已被合法处理并退出筛选或已无法核实定位，不能冒充定位成功或跳转其他画师；可以如实显示不可定位，名单和定位始终基于真实当前状态。取消选择不得产生业务副作用。",
    "与S04独立抓取成果G402—G441的每画师独立新加入提示完全隔离；其5秒倒计时、滚动容器和点击清除语义不因此套用于F17异常画师提示。",
    "F17此人数提示的到期、关闭与名单呈现细节未由B决定；原G203对此仍保留真实未决的生命周期边界。"
  ],
  "references": [
    "G-CAND-150",
    "G-CAND-193",
    "G-CAND-196",
    "G-CAND-199",
    "G-CAND-201",
    "G-CAND-203",
    "G-CAND-402",
    "G-CAND-404",
    "GENERAL_LOCKED G30"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012",
    "R275-GRILL-D013",
    "R275-GRILL-D014",
    "R275-GRILL-D015"
  ],
  "cleanup": {
    "old_pending_resolved_in_G193": "草稿保留由G197+D002+D003锁定",
    "old_pending_resolved_in_G196": "新增人数口径由G199、G201锁定",
    "G203_partial": "已解决“多位同批”定位方式，仅提示生命周期仍未决",
    "modified_rule_ids": [
      "G-CAND-193",
      "G-CAND-196",
      "G-CAND-203"
    ],
    "stale_fragments_removed_or_narrowed": 3
  }
}
```

### 09_需求补全与用户裁决/R275-GRILL-D017_用户澄清.json

```json
{
  "decision_id": "R275-GRILL-D017",
  "status": "LOCKED_USER_CLARIFICATION",
  "decision_date": "2026-11-01",
  "choice": "右侧通知栏，遵循现行右侧通知规则（无新时限选项）",
  "origin": "用户原话：“可以，就在右侧，按右侧的规矩来”。针对上一问“你希望这种‘新增异常画师’的变化提醒，也统一显示在右侧通知区域吗？”明确同意。",
  "subject": "G196/G203新增N位异常画师变化提醒统一迁至现有右侧普通通知区，按已Locked的N系列规则运行；左侧不重复弹提醒",
  "duplicate_review": {
    "conclusion": "USER_CLARIFICATION_SUPERSEDES_D016_LOCATION_AND_G203_PENDING_LIFECYCLE",
    "checked": [
      "G-CAND-150",
      "G-CAND-180",
      "G-CAND-193..204",
      "G-CAND-402..441",
      "GENERAL G14/G15/G28/G29/G30",
      "GENERAL G-N05-N19",
      "R275-GRILL-D001..D016"
    ],
    "existing_rules": "G28/G29已固定重要区四类；G30及N01—N19已规定同类去重/折叠、已读、解决与清理、重启重建及侧栏显示行为；D016已决定同批多位新增画师点击后用户选定再定位。",
    "change": "取消原G203和D016文本中“非右侧F13通知”及“F17专属时限待定”对本提醒的适用，以用户后发澄清覆盖；D016合法定位行为不撤销。",
    "not_covered": "G204后台最后待办已解决时的一次性说明未被本次新增异常提醒放置决策覆盖；S04 G402—G441另有独立通知机制，保持不变。"
  },
  "effective_requirement": [
    "F17异常筛选已开启、后台真实更新使一个或多个此前未在筛选中的不同画师进入真实人工待办集合时，按G199计算新增不同画师数量；本次新增提示只通过现有右侧通知栏的普通通知区呈现，不在左侧另外弹独立短提示。",
    "新的右侧普通区通知依GENERAL G28—G30和N01—N19适用的同类合并/折叠、排序、可见已读、未读数、完成状态、清理及重启按真实待办重建规则处理；不添加本提醒的独立5秒/10秒倒计时或自动消失/点击后必清除规则。显示完成不等同人工事项处理完成。",
    "不把“新增N位”事件伪造成N个新的独立人工待办；同一画师多待办只计一个新入列画师。若重启时已有待办依N04重建活动状态，不能将其伪称为本次刚新增事件。",
    "用户点击该右侧通知后，按D016=B先展示本批真实新进入画师供用户选择，再按G150/G203当前有效性确认定位到F17左侧对应画师；不自动打开F13处置页、不勾选或更改过滤、无证据定位时不假称成功。",
    "F17原有行内状态、异常筛选人数、排序、画师定位及G180同故障两端联动保持；只移走额外变化提醒，不取消任何真实待办及状态。",
    "G204异常全部解决时的另一条说明，及S04抓取成果G402—G441的新增参与画师提示，均不属于此次迁移范围，需依各自现行规则。"
  ],
  "references": [
    "G-CAND-150",
    "G-CAND-180",
    "G-CAND-196",
    "G-CAND-199",
    "G-CAND-201",
    "G-CAND-203",
    "G-CAND-204",
    "GENERAL G28",
    "GENERAL G29",
    "GENERAL G30",
    "GENERAL G-N05-N19",
    "R275-GRILL-D016"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012",
    "R275-GRILL-D013",
    "R275-GRILL-D014",
    "R275-GRILL-D015",
    "R275-GRILL-D016"
  ],
  "cleanup": {
    "removed_open_candidate": "G-CAND-193/196/203 F17-exclusive reminder expiry",
    "modified_rule_ids": [
      "G-CAND-196",
      "G-CAND-203"
    ],
    "no_extra_open_expiry_question": true
  }
}
```

### 09_需求补全与用户裁决/R275-GRILL-D018_用户裁决及位置时限澄清.json

```json
{
  "decision_id": "R275-GRILL-D018",
  "status": "LOCKED_USER_DECISION_AND_CLARIFICATION",
  "decision_date": "2026-11-01",
  "choice": "A",
  "latest_user_clarification": "“就在画师列表 中的当前可见画师列表的最上端，显示3秒”",
  "choice_resolution": "用户先选择B，随后明确更改为A，再指定列表可见区顶部及3秒；最终只以A+位置+3秒生效，B不记录为正式有效选择。",
  "subject": "F17异常筛选所有待办全部真实解决的G204一次性提示，锚定当前可见画师列表最上端显示3秒，右侧通知栏不显示",
  "duplicate_review": {
    "conclusion": "NOT_DUPLICATE__G204_TRIGGER_ALREADY_LOCKED__PLACEMENT_AND_DURATION_NEW",
    "checked": [
      "G-CAND-150",
      "G-CAND-193",
      "G-CAND-196",
      "G-CAND-199",
      "G-CAND-200",
      "G-CAND-201",
      "G-CAND-202",
      "G-CAND-203",
      "G-CAND-204",
      "GENERAL G28",
      "GENERAL G29",
      "GENERAL G30",
      "GENERAL N01—N19",
      "R275-GRILL-D002",
      "R275-GRILL-D003",
      "R275-GRILL-D016",
      "R275-GRILL-D017"
    ],
    "already_locked": "G204已定义后台真实清零一次性提示，G200定义手动/真实清零自动退出，D002/D003定义同次运行搜索恢复；D017定义“新增N位待确认画师”右侧通知。均未指定G204该条提示的左侧当前可见区域顶部和3秒。",
    "new_scope": "仅为G204一次性说明确认位置与3秒生命周期；不重新选择是否提示、不覆盖D017新增画师通知。",
    "no_reask": "不再以此问题提问右侧通知、5秒/10秒等不适用选项。"
  },
  "effective_requirement": [
    "仅当满足G204后台合法处理最后有效待办、当前F17异常筛选真实归零的原触发条件，产生一次“待确认事项已全部解决”（或同义）提示。",
    "提示显示在F17画师列表当前可见结果区域的最上端，3秒后自动消失；不要求滚动至列表起点，不抢焦点、不改变画师勾选、任务或筛选结果。",
    "此提示不加入右侧F13通知栏、不作为真实人工审核待办、不会因消失而改变实际持久化业务事实。",
    "G200异常筛选清零退出、D002恢复名称搜索、D003同次运行草稿约束全部保持有效，提示和恢复行为互不阻塞。",
    "D017的“新增N位待确认画师”通知继续位于右侧普通通知区，按其既定生命周期；G204完成提示单独按本D018展示，不套用D017的N系列通知规则。",
    "G204原文对后台真实清零单次说明有明确触发条件；不借D018单独新增手工清零消息类型或其他后发未批准行为。"
  ],
  "references": [
    "G-CAND-200",
    "G-CAND-203",
    "G-CAND-204",
    "GENERAL G30",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D016",
    "R275-GRILL-D017"
  ],
  "previous_decisions_preserved": [
    "R275-GRILL-D001",
    "R275-GRILL-D002",
    "R275-GRILL-D003",
    "R275-GRILL-D004",
    "R275-GRILL-D005",
    "R275-GRILL-D006",
    "R275-GRILL-D007",
    "R275-GRILL-D008",
    "R275-GRILL-D009",
    "R275-GRILL-D010",
    "R275-GRILL-D011",
    "R275-GRILL-D012",
    "R275-GRILL-D013",
    "R275-GRILL-D014",
    "R275-GRILL-D015",
    "R275-GRILL-D016",
    "R275-GRILL-D017"
  ],
  "cleanup": {
    "replaced_resolved_G204_placement_duration_boundary": true,
    "modified_rule_ids": [
      "G-CAND-204"
    ],
    "added_redundant_candidate": false
  }
}
```

### 06_后发工程决定与裁决/R275_后发工程决定.md

```markdown
# R275 后发工程决定（2026-10-31）

本文件记录用户在R274之后明确确认的工程约束，不新增、删减或重新选择产品Locked，不新增G编号。

1. 从零建设独立、干净、经得起调整的新工程；旧工程不作为代码参考、复用来源或运行依赖，不读取包外旧源码、旧补丁、集成版或旧报告中的实现片段来绕回。
2. 唯一例外为本包 `01_唯一授权代码基底/Yande.re 瀑布流浏览-0.37.5.user.js`，与R274原条目及用户F盘文件逐字节一致；保留原件，新工程可按需求拆分调整。正常第三方依赖允许，不强制重写通用库。
3. 瀑布流视觉结构与浏览行为按 `G-GOV-UI-ORIGINAL-WATERFALL-20261029` 及后发有效专项Locked保留，不把从零建设解释为重画UI，也不冻结内部代码组织；不恢复已取消功能及被否定的V5。
4. R274有效需求、G557、禁重问、撤销和部分覆盖继续生效。原件中的旧源码路径、旧工程状态、保全947文件或必须运行旧工程等描述，只是R274来源记录，不能作为R275施工指令。G04-SOURCE-AUDIT及G557中要求借旧源码取证的工程手段在此范围被后发决定覆盖，功能保护与证据诚实要求不变。
5. 既有E0仅复用仍有效且不引入旧实现的非代码证据。新工程建立独立运行/测试基线；旧E1绑定旧工程的架构与实施路线须重新设计审核，旧PASS不覆盖新设计。不重做Grill，不把旧项目小修计作新工程完成。
6. UI、设置、安全、任务和下载等产品规则按现行有效原文验收；文档与哈希通过不等于功能、性能或恢复通过。来源不明/证据缺口如实登记，不猜测、不盲删合法功能。
7. 本包不批准具体架构、数据库切换、生产迁移或服务重启。原R274完整封存，本包仅删除新工程输入中的旧实现材料；不删除或覆盖用户旧项目及已有成果。
```

### 06_后发工程决定与裁决/G557_规则效力裁决.md

```markdown
# R275沿用｜R273-ARB-01=A 用户最终裁决（已Locked）

**新增权威决议：G-CAND-557。** 这是单次人工后发全局覆盖，之前R273的A/B草案已失效，不再作为可选择内容保留。

## 直接执行的六条原则

1. **以具体证据为准**：明确后发Locked与撤销、纠错优先；完整失效项不进入执行规则；局部覆盖只执行剩余有效内容。
2. **禁止凭统计盲删**：旧统计多报的所谓“额外2条”无编号/逐句后发证据，不是清理对象，也不能让用户猜。
3. **历史工作阶段文字不再约束当前编码**：旧`GRILL_ONLY`、旧“等待Grill”和旧“不能运行源码”等只记录当时状态；R274启动编码副本合法，不能由此推导旧代码已经实现或测试通过。
4. **合法原版功能不丢**：未被明确取消的原始功能保留并回归验证；旧代码里已被否决的功能不得重启。
5. **证据不足时隔离具体冲突，不猜测**：遇到有真实编号/原文的冲突，在待核队列写明双方原句、代码路径、风险和下一步证据验证；不让编码代理自己决定用户产品行为。
6. **禁重问**：这类旧决议效力政策一次裁决，不得换个名字重问；只在出现新的、无法通过现有规则和源码解决的具体冲突时才可能收集新的用户决策。

## 执行优先级（按事项而非简单编号大小）

用户本次G557及其后的明确裁决 > 有效后发专项Locked和明确纠错/撤销 > 未被覆盖的较早Locked > 仍合法的原版行为。撤销与被覆盖的文字没有执行效力；未验收状态不得被静态记录伪装成实现。非G规则遇后发G冲突亦按具体事实与生效范围核验，不能整文件删除。

## 已核实的样例

- G543撤销G19库外反查禁令，旧G19不在R274现行G中。
- G551覆盖G550的“同时展示并可同时操作”部分，G550保留抽屉原状态的条款。
- G479顶栏七入口取代G115/G117过期的六入口表述，不删除尚有效的旧规则其余部分。
- G548—G556是设置适配现行选择；不可再询问Q1—Q9。
- R176撤销、R182纠错及G394禁显示匹配数量继续遵守。


## R275工程适用边界

上述产品规则效力和禁重问原则保留；引用旧代码取证或947源码基线的工程步骤，按同目录《R275_后发工程决定.md》替换。唯一可参考业务代码为授权原版JS，旧项目不参与新实现。
```

## 统计与第 2—5 项自证

六道题均为部分达成。两份后发文件均为部分达成。题级、文件级结论不叠加到条数。G557 计效力声明、六条原则、优先级、五个样例及适用边界。工程决定导言只作范围说明。治理条目只判本轮适用行为。

|范围|达成|部分达成|未达成|不涉及|合计|
|---|---:|---:|---:|---:|---:|
|R275-GRILL-D013|1|1|1|1|4|
|R275-GRILL-D014|2|2|0|1|5|
|R275-GRILL-D015|3|2|0|0|5|
|R275-GRILL-D016|2|3|0|1|6|
|R275-GRILL-D017|1|4|0|1|6|
|R275-GRILL-D018|4|2|0|0|6|
|六题小计|13|14|1|4|32|
|后发工程决定|1|5|0|1|7|
|G557|7|3|0|4|14|
|总计|21|22|1|9|53|

2. **模块化**　本轮仅写本报告，未新增模块、依赖、继承或状态持有者。核查区分生产事实、读模型、组件和内存实调，不对全仓结构作通过声明。
3. **禁止补丁套补丁**　未覆写生产逻辑。B 通过现有参数注入内存数据，不改服务与数据库。
4. **禁止给不存在的东西加判定、校验**　未新增产品校验。无生产样本的地方列明代码路径，超时不计成功，治理事项不从业务空表推断。
5. **必须留下良好的修改空间**　证据集中在 H、J、P、T、A、F、B，逐条引用。题号与裁决文本从八份原件直接取值，统计从对应结论计数。
