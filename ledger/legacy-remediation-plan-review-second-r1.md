LCRM_PLAN_SECOND_REVIEW_FULL: FAIL/3

# B05 存量整改方案二审全量 r1

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（文件:行、测试用例名，或命令＋实际输出），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 extends）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

对象：`ledger/legacy-remediation-plan.md` v2，78794 B，SHA-256 `7864f0971088e50fb242e0b8a6f8cd5bbf4ee1420d2f2ebb379727178c5e6dbd`。实算 703 行，下文“方案 L…”一律按此行号。登记源 `ledger/legacy-audit.md` DONE/45；上游判据为一审 r1 的 B-01—B-13、O-01—O-15 与一审增量 r2。没有以一审 PASS 代替本轮判读。

写入范围：允许写本报告；其余目录只读，不跑构建、测试、提交。本轮只执行文本读取、检索、元数据及哈希读取。下文“通过”表示方案契约可执行或保留现状的理由可接受，**不表示整改已落码或运行验收已通过**。3 个阻断均由现文与实际消费代码的确定矛盾得出；没有把未运行测试误写成测试失败。

## §1 45 条逐项判定

表中产品路径以 `src/` 为根，测试路径以 `tests/` 为根；均为本轮实读。顺序与登记账一致。统计：45/45＝通过 31／观察 11／阻断 3；观察行可以共享一个观察编号，不按行数重复计问题。

| 登记项 | 方案位置及结论 | 判定 | 实读依据与理由 |
|---|---|---|---|
| 1.1-1 | L69、L218—276；D，7 setter 收回写点 | **阻断 S-03** | `web/dashboard/ResultsPage.vue:316—360` 的写点有迁移落点；但 L222—228 给已由 `ResultsSearchBar.vue:12`、`ResultsPage.vue:67/74/342/348/358` 保证的字符串、正整数再次加类型/范围校验及回退，违反第 4 项；详见 §3.2。 |
| 1.1-2 | L70、L163—177；B，冻结 panel 读面 | 通过 | `web/artist-panel/ArtistPanel.vue:121/139/148/151/168/208/215/355/484` 读键与表相符；`PanelList.vue:33/34/45/58/117` 的下发读键也在表内，写侧继续经 setter。 |
| 1.1-3 | L71、L177；B，冻结 dashboardScroll | 通过 | `web/dashboard/DashboardPage.vue:70—72/158` 实际经 getter 读取滚动表，保存经 `:148` 的 `setDashboardScroll`；无组件直写该表。 |
| 1.1-4 | L72、L183；B，task 读面 | 通过 | `web/dashboard/TasksPage.vue:86—90/113/272` 读取 `selectedTaskId`，`:138` 写经 `setTaskSelection`，与登记一致。 |
| 1.1-5 | L73、L184—185；B，task 读面 | 通过 | `web/dashboard/TaskGroups.vue:18/23/98/112/113` 的搜索和状态键已冻结，`:122/:125` 经导出 setter 写入。 |
| 1.1-6 | L74、L177；B，滚动位归 store | 通过 | `web/dashboard/ResultsPage.vue:175/184`、`TasksPage.vue:209—218`、`DashboardPage.vue:148/158` 读写同一表；`shell/store.js:175—181` 已接受任务左右栏对象，不另造一套滚动状态。 |
| 1.1-7 | L75、L167/175/176/188；B，配对读写登记 | 通过 | `web/dashboard/PortMonitorPage.vue:64/102`、`web/App.vue:90/93/98/101`、`TaskHistory.vue:121/197` 的 4 个读键和相应 setter 均存在。 |
| 1.1-8 | L76、L186—187；B，冻结 surface 键 | 通过 | `web/dashboard/other-sources-state.js:27/30/53/56` 是 computed getter/setter 配对，`progress/lastRound` 与 `shell/store.js:40/45` 同形；无需另造状态副本。 |
| 1.2-9 | L77、L288—296；C，路由桩替代改 prop | **阻断 S-01** | `e2e/dashboard/results-kpi.spec.js:113—122` 的 `kpis(value)` 返回数组，方案却把该数组放入 overview 队列；`_results-payload.js:91/120` 与 `ResultsPage.vue:19—23` 要求 overview 对象，队列元素契约未闭合。 |
| 1.2-10 | L78、L298—328；D，5 属性替代 13 个实例读点 | **阻断 S-02** | 属性和 13 个站点齐全，但 L321—322 展开含 `viewId/page` 的完整 `readView`；`e2e/waterfall/paging.spec.js:254/265` 仍是少键对象的精确 `toEqual`，正常页面也无法通过。 |
| 1.2-11 | L79、L330—342；D，resolution 属性＋保留事件面 | 通过 | `e2e/waterfall/waterfall.spec.js:218—226` 确需分辨率；`web/waterfall/WaterfallMasonry.vue:8—18/83—89` 的 holder 持有同一卡片事实，属性可直接投影；`:267—280` 确为 `$listeners` 集合，保留理由成立。 |
| 1.2-12 | L80、L344—347；D，state 属性＋既有选中类 | 通过 | `e2e/waterfall/restart-strict.spec.js:72—83` 的实例 state/strict 可分别改读 ready 属性与 strict/lenient 选中态，仍保留请求参数和偏好重读断言；不需要再加 `data-value`。 |
| 1.2-13 | L81、L349—351；C，主题按钮替代框架直写 | 观察 W-04 | `web/shell/TopBarActions.vue:11/81/85` 与 `topbar-model.js:9` 提供真实入口；6 处站点实存，但 `theme-state.js:15—24/29—38` 会恢复/保存主题，单次 toggle 不能无条件等价于“置暗”。 |
| 1.3-14 | L82、L361—362；B′，binding 边随 undo 改挂 | 观察 W-07、N-02 | `server/attribution/review.js:12/209/214` 两符号均为导出（`identity/binding.js:84/212`）；随撤销体迁移可行，需同步头注和登记落盘归属，不新增产品改法。 |
| 1.3-15 | L83、L363；B′，补确认绑定消费点 | 通过 | `server/attribution/confirm.js:8/159—170` 实际调用 `writeBinding`，补登记与现状相符。 |
| 1.3-16 | L84、L364；B，补命名解析依赖 | 通过 | `server/waterfall/repository.js:7/43` 消费 `library/naming.js:55` 的导出 `parseImageName`，没有另写命名解析器。 |
| 1.3-17 | L85、L365—367；B，补三条装配边 | 通过 | `server/waterfall/routes.js:14—16/34/39/40` 与 gates、ui-prefs、priority 的导出逐一对应；L85 实例化行号把 priority/ui-prefs 次序列反，属引用精度，不改变三边与符号的明确对应。 |
| 1.3-18 | L86、L368；B′，同族共用导出面 | 通过 | `server/platform/adapters/danbooru.js:7/44`、`konachan.js:8/13` 分别消费 `yandere.js:22/33`；已有唯一解析实现，补记此依赖足够。 |
| 2-1 | L92、L374—420；E，授权/绑定后补捞迁出 main | 观察 N-01 | `server/main.js:117—193/199/248/317/321` 与 6 项注入、4 项返回面及 3 个 qualify 调用点逐一对齐；新增 `let authorization` 接线已在 L410 说明，但 S-13/新增状态摘要未同步。 |
| 2-2 | L93、L459—481；E，回退体迁入 rename-undo | 通过 | `server/library/renamer.js:37—76` 的三符号只依赖 fsOps/入参；`:170/188/192/225/259/330/349/353` 的消费点可由同一 import 承接；不保留第二定义或再导出层。 |
| 2-3 | L94、L422—457；E，撤销体迁出 review | 观察 W-07 | `server/attribution/review.js:183—245` 的依赖均在 L444 明列；`:193/:266` 共用的 `repairExecuted` 留原文件注入，7 个测试导入方只消费未改返回面/枚举；头注须随 import 删除同步。 |
| 2-4 | L95、L483—499；E，只迁浏览器启动器 | 通过 | `server/platform/accounts/login.js:79—114` 的候选表、fs 与 launcher 闭合；`:145/190/293/337` 四处 PROTOCOLS 仍归登录域，默认 launcher 改 import 不破坏注入签名。 |
| 2-5 | L96、L501—512；A，保留现有编排 | 通过 | `server/crawl/port-observer.js:19—22/238—288` 已把纯聚合交给 `port-observer-query.js:268/310`；`:116/126` 的 outcome/errorSummary 属写链，保留同一端口观测编排可接受。 |
| 2-6 | L97、L514—558；E，toast 静态 mixin | 观察 W-01 | `web/dashboard/ResultsPage.vue:121/123/124/149—152/164—168/255—314/386` 对应 3 个 data 键、计时器生命周期与 9 方法，mixin 实例持有可行；与 1.1-1 同文件施工需按方法锚点操作。 |
| 2-7 | L98、L562；A，不造 leave-timer | 通过 | `web/artist-panel/ArtistPanel.vue:489—506` 的 Esc、DOM 焦点、浮层和离栏定时器属于宿主交互接线，纯检索/列表/选择已分别导入独立模块；无需为单个定时器增模块。 |
| 2-8 | L99；A，保留任务页宿主 | 观察 N-03 | `web/dashboard/TasksPage.vue:146—158/206—245/248—273` 包含分栏几何和页面装载协调，现有 `task-state.js` 已承接纯判定；保留可接受，但“拆开必把 detail 两处表示”并非事实，比例路径并不读 detail。 |
| 2-9 | L100；A，保留瀑布流视图宿主 | 观察 N-03 | `web/waterfall/WaterfallPage.vue:171/205/240/257/260/287` 确有唯一 applyView/runPage/clearIntent 和同一 items；7 个 clearIntent 调用点相符，可保留，但传入共享值本身不等于复制事实。 |
| 2-10 | L101、L563；A，不造 import-flow 请求层 | 观察 W-06 | `web/review/ReviewWorkbench.vue:121/175/200—239` 与字面量请求守卫实况一致，保留文件导入/核对宿主可行；`web/api.js:5` 的分工头注与现状需说明，不据此扩为全仓请求重构。 |
| 2-11 | L102；A，保留域内路由装配 | 通过 | `server/waterfall/routes.js:9—12/27—43` 已明确唯一装配序列，99 行端点/装配同属本域入口；登记账自身标边界项，保留理由可接受。 |
| 2-12 | L103、L564；A，保留审核卡动作 | 观察 N-03 | `web/review/ReviewItem.vue:145—187/192—263` 的表单、反馈和 4 类动作确属同一卡片交互，领域派生已在 item-model；不必拆，但 say 是方法、paramGroup 是 computed，不能统称“5 个状态字段”。 |
| 3-1 | L109、L463—475；A′，原错误类随拆分移动 | 通过 | `server/library/renamer.js:37—43/59` 是既有 Error 信号，4 个 instanceof 的行为不变；仅迁移原有唯一类，不新增继承关系；沿用一审同源的存量保留口径。 |
| 3-2 | L110；A，保留测试计数子类 | 通过 | `unit/web/exit-flow.test.js:8—20/51—64` 为同文件 FakeEventSource 的计数夹具，不是新产品继承体系，无需新增包装转发。 |
| 4-1 | L116、L140、L565；C，登记＋Agent LRU | 通过 | `server/platform/http-get.js:18—27/35` 确有缓存与复用点，L116 的续期/限额/close 有既有责任；`platform/network-health.js:21—22` 是 proxy 消费接口而 src 中无其调用方，方案已明示当前无 proxy 生产线路。 |
| 4-2 | L117、L141、L566；A，保留流程查询 | 通过 | `server/platform/accounts/login.js:133/155/160/167/263—269` 与 `platform/routes.js:58—66` 构成真实流程查询面；允许登记并保留，不借结构审擅加保留期限；“人工次数”只能说明增长来源，不能视作固定容量。 |
| 4-3 | L118、L142；A，方案生效补现状登记 | 通过 | `server/platform/accounts/login.js:134/151/161/235/256/356` 的同平台在途表有建立/成功/失败释放与取消读面，S-03 点名持有者。 |
| 4-4 | L119、L143；B，活动轮登记 | 通过 | `server/platform/refresh.js:42/57/144/150/173/176` 是单在途轮与结束清槽，S-04 点名且不增加新判定。 |
| 4-5 | L120、L144、L567；B，单槽登记 | 通过 | `server/library/routes.js:26—27` 确未解构 renamer；`renamer.js:119/133/221/227/242/255/261/375/383` 有单槽上限及覆盖/清除出口；pending 快照的 5 文件 15 处测试读者实存，原虚构 HTTP 前提已删。 |
| 4-6 | L121、L145—146；C，历史上限 200 | 通过 | `server/library/path-config.js:27—34` 的 pauses 与 gateHistory 是两份不同事实；`integration/library/renamer-core.test.js:131—147` 仅验改名 pause/resume 片段；有限历史不影响当前 gate 集合语义。 |
| 4-7 | L122、L147；A，inflight 登记 | 通过 | `server/http.js:92/95/136—141` 的 finally 减计数与 `lifecycle/routes.js:39/42` 排空消费闭合，不新增计数器或退出旁路。 |
| 4-8 | L123、L148；A，事务深度登记 | 观察 N-04 | `server/db.js:23—40` 的 WeakMap 与 finally 恢复存在；但实际恢复的是原深度 d，嵌套时并非“归零”，保留实现正确，登记措辞需改。 |
| 4-9 | L124、L149；A，SSE clients 登记 | 通过 | `server/artist-panel/stream.js:20/29/30/35/40—42` 建立、close 移除及退出清空均存在，按实例登记即可。 |
| 4-10 | L125、L150；A，BOUND 登记 | 通过 | `web/shell/scroll-visibility.js:10/39/85/89—94` 已 cancel rAF 并 delete；无需为已存在的解绑清理再叠一层。 |
| 4-11 | L126、L151；A，错误采集登记 | 通过 | `web/shell/error-report.js:8—22/28—44` 确有 buffer、一次安装门与 pagehide flush；登记账旧快照“未满批丢失”已不对应当前代码，方案以实读保留成立。 |
| 4-12 | L127、L152、L410—414；B，组合根状态登记 | 观察 N-01 | `server/main.js:59/86/100/108—110/144/212/242/301/308` 的原接线均在服务接请求前装妥；新 authorization 槽需要与 S-13 的持有者清单对齐，不需要增加未赋值回退。 |
| 4-13 | L128、L153；B′，补服务器快照持有者 | 通过 | `server/waterfall/snapshot.js:17—18/42—58/65—75` 的 nextId、8 份快照及 stale_view 出口存在；`web/shell/store.js:65—73` 只持浏览标识与页码，是不同角色的事实，不重复存服务器文档实体。 |

## §2 四类覆盖与 I4 范围

| 类别 | 登记数/本轮逐项数 | 方案实际处置 | 本轮判断 |
|---|---|---|---|
| 深引用 | 18/18 | 1.1-1 写入口迁移；7 条读侧冻结键契约；5 条测试面逐点替换或说明保留；5 条跨域/同族依赖补记 | 覆盖完整，S-01/S-02/S-03 均在此类内，不能宣告该类已过。getter 返回对象的显式键集按上游 O-01 的可接受路径审核，没有另立“必须逐键 getter”判据。 |
| 单一职责存疑 | 12/12 | 2-1/2/3/4/6 共 5 条拆分；其余 7 条保留现有宿主/编排 | 5 个新文件有职责、依赖、接线和移出点；保留项已实读，登记项是“存疑”而非必须拆成 12 份的命令。N-03 仅要求准确说明保留理由，不新增拆分范围。 |
| extends | 2/2 | 既有 Error 信号迁移，测试局部子类保留 | 按上游同源口径可接受：不新增类/继承关系，不从存量迁移推导今后可新写 extends 的豁免。 |
| 未登记可变状态 | 13/13 | S-01—S-14 共 14 行覆盖 13 条（4-6 两份状态）；Agent/历史两处有限化，其余登记生命周期 | 持有者均有落点；新 authorization 接线遗漏于汇总列为 N-01，不把已经在 §3.4 明列的接线槽当“完全未登记的新状态”重复阻断。 |

**I4：范围合格。** 45 个编号结构、状态标签体系和四类判据均可回到登记账/最高要求。5 个新文件分别服务登记项 2-1/2/3/4/6；新增 setter、6 个 DOM 属性、overview 测试队列都有本轮消费者，没有夹带 M4/M5 新功能、生产探测或全仓 fetch 重构。方案新增键集约束是已有接口纪律的承载，不是新的验收规则。P0—P5＋随批＋不改的 16+2+2+2+3+4+1+15＝45；文件集合 5 新/10 改产品文件与 7 个去重测试文件可核。

范围合格不替代可执行性：S-03 是范围内多写了不需要的校验；S-01/S-02 是范围内消费契约未闭合。本轮为首轮全量，不以增量资格免审任何行。

## §3 B-01—B-13 独立复核

### §3.1 原阻断逐条复核

“真闭合”只针对原红点；新发现独立编号，不把同一问题重复计入 FAIL 数。

| 上游项 | 复核 | 本轮独立依据 |
|---|---|---|
| B-01 | 真闭合；另有 S-03 | L69/L218—276 已统一 7 个导出，原多余 `setResultsSources` 和两个错误名字删除；`ResultsPage.vue:316—373` 的方法都有 setter 承接，读键也有 L194—199 契约。新增校验另计 S-03，不把已消失的名单错误重新判红。 |
| B-02 | **假闭合 → S-01** | L290 的首次换序载荷正确；L291 的连续变化队列却放入 `kpis(value)` 数组，没有写出到 overview 对象的转换契约，无法驱动既有页面的 150ms 断言。不是只换掉 vm.kpis 字样就完成。 |
| B-03 | **假闭合 → S-02** | L304—308 已补 viewId、pending 与 item DOM 替身，13 个取值站点齐全；但 L321—322 替换表达式与 `paging.spec.js:254/265` 精确期望的键集冲突，正常结果也会红。 |
| B-04 | 真闭合 | L332 直接把 `entry.card.resolution` 投影到原 holder，替换 `waterfall.spec.js:219—223` 的 resOf；L341 明确保留事件集合读取，对应 `:267—280`，没有再拿布局事实冒充 wiring 事实。 |
| B-05 | 真闭合 | L380—412 写全 db/login/journal/records/backfill/ports、isolationAccountUid 返回面及 3 个 qualify 使用点；对照 `main.js:117/134/159/166/177—191/199/248/317/321` 均可接线，构造后才进入外部回调。 |
| B-06 | 真闭合 | L431/L444/L448—453 的 import/注入参数覆盖 `review.js:183—245` 全部依赖；repairExecuted 同时供 `:193/:266` 使用，留原处注入避免复制；现有返回面与 7 个测试 import 不需改。 |
| B-07 | 真闭合 | L487—495 明迁 CHROME_CANDIDATES＋fs＋launcher，`login.js:87` 是候选表/fs 的实际消费点；PROTOCOLS 四处调用未迁，依赖为 login→browser，没有反向边。 |
| B-08 | 真闭合 | L505—510 删除新 port-views 路径；`port-observer-query.js:268/310` 的 build 函数已经存在，`port-observer.js:238—288` 是实时取数装配而非 v1 所称纯函数，保留现有划分可行。 |
| B-09 | 真闭合 | L522—548 是无参静态 mixin 工厂；与 `ResultsPage.vue:149—152/164—168/255—314` 对照，timer 创建/清理和 9 方法均有迁移点，实例态不会被模块级工厂实参捕获。 |
| B-10 | 真闭合 | L101/L563 已明确不造 import-flow/post/get；`ReviewWorkbench.vue:207/209/236—239` 保留本地解析、字面量请求及 reload，符合 `egress-whitelist.test.js:64—94` 的真实约束；api 头注问题列 W-06。 |
| B-11 | 真闭合 | L103/L564/592 已一致判 A，2-12 从 E/P5 移除；`ReviewItem.vue:145—187/192—263` 确为同一卡片表单和动作消费，没有留下一个缺 props/emits 的必做拆分。 |
| B-12 | 真闭合 | L120/L144 已删除虚构 HTTP 读面；`library/routes.js:26—27`、`renamer.js:119/221/227/375` 与 5 个测试文件的 pending 读点支持“单槽＋既有覆盖/清除出口”，不再依赖不存在的用户终态页面。 |
| B-13 | 真闭合 | L45—52 的 A15/A′1/B12/B′4/C4/D4/E5 与 45 行逐项表、L586—593 编号清单相同；S-01—S-14 对 13 条状态的附列口径在 L595 解释，P0 明确 16 条，2-12 不再未定。A 的文字边界见 W-02，未发现具体项漏归属。 |

合计：11 条真闭合，2 条假闭合；没有沿用一审的“13/13 闭合”结论。

### §3.2 本轮阻断（3 项，唯一计数）

**S-01（1.2-9／B-02）overview 队列输入与页面消费形状不一致。**

- 方案 L291 明写 `routes.setOverviewQueue([kpis(12346), kpis(12347)])`，路由按请求 shift，队空回落 `state.overview`；但没有声明队列输入是 KPI 数组、如何包装成 overview。
- 实读 `tests/e2e/dashboard/results-kpi.spec.js:113—117`：`kpis(value)` 返回 `[{key,value}, …]` 数组；`_results-payload.js:74—94/117—120` 把 overview 原样装进响应，`src/web/dashboard/ResultsPage.vue:19—23` 消费 `data.overview.kpis/verifiedAt/scope/caliber/sources`。因此按示例直接出队会使 `data.overview.kpis` 变为 undefined，三张卡不再得到两次目标值；不能完成 `results-kpi.spec.js::441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口`。
- 静态反例推演（未执行）：`overview = kpis(12346)` → `overview.kpis === undefined` → 不会得到 `12,346`，更不可能按 L293 记录第二次 `12,347` 的到达。
- **最低闭合要求**：明确队列元素为完整 overview 对象并改示例，或明确 setter 接受 KPI 数组、在唯一夹具入口包装成与既有 overview 同形的对象；保留文案/高亮窗口及单卡不牵连断言。L293 若以 MutationObserver 记录文案到达，还需让观察配置覆盖文本变化；当前 `results-kpi.spec.js:112` 只观察 class，不能直接沿用它捕获窗口内第二次文本更新。后者并入本项验法，不另计阻断。
- 违反第 1、2 项的消费契约完整性。不是要求新产品接口，不要求网络时序的额外抽象。

**S-02（1.2-10／B-03）统一 readView 展开破坏两处精确结果键集。**

- 方案 L317/L325/L326 要求 `readView(page)` 替换 `{version, viewId, page, items}`；L321/L322 又指定 `{ ...readView(page), strict: activeStrict(page) }`。
- 实读 `tests/e2e/waterfall/paging.spec.js:250—254` 的期望只有 `{version, strict, items}`；`:261—265` 的期望只有 `{version, strict, page, items}`。两者均用 `toEqual`，没有采用子集匹配。L321 的展开必额外带 `viewId/page`，L322 至少额外带 `viewId`；不是 W-05 的字符串转数字问题。
- 静态反例推演（未执行）：正常 `readView={version:2,viewId:'wf-…',page:1,items:40}`，按 L321 得到 5 键对象，不能等于当前 3 键期望；页面完全正确也会使 `118/119 乱序刷新不得回滚视图，加载更多仍可用` 红。
- **最低闭合要求**：在这两处明确投影回原键集，或明确把期望扩为同一真实快照字段并逐项校验；保留版本不倒退、严格模式、卡片数、加载更多返回 200/45 张的原义务。不得仅删掉版本或模式断言来过关。其余 readView 站点继续保留 viewId 的跨文档验证。
- 违反第 1、5 项。13 个取值点有名单不能替代精确断言的消费核对。

**S-03（1.1-1）新 setter 重复校验页面已经保证的不变量。**

- 方案 L222—228 给 `setResultsQuery` 增加空参数/缺页默认、`typeof q`、正整数页校验和非法页回退 1；`setResultsPage` 再做一遍正整数/范围校验。
- 本方案 L260—273 的全部调用方已封闭：搜索值来自 `src/web/dashboard/ResultsSearchBar.vue:12` 的原生输入 `.value`，清空是 `''`；`setResultsQuery` 两个调用都显式给 `page:1`。分页来自 `ResultsPage.vue:67/74` 的 `v-for p in data.pageCount`，再经 `goPage(page)`，其余两处页码固定为 1（`:342/:348`）。方案没有任何调用方传缺参数、非字符串或非法页。
- 页面原本按这些值直接赋值（`ResultsPage.vue:317/318/322/323/342/348/358`）；本次结构迁移反而新增了无对应输入的判定及回退。`store.js:265—272` 的现有瀑布流 setter 也明确按上游保证直传，不能用其他旧 setter 有防御代码为本次新增校验辩护。
- **最低闭合要求**：在本节的权威 setter 实现中直接接收并写入已保证的 q/page；去掉无调用方的可选参数/非法值回退路径，保留现有唯一写入口与实际来源切换/展开语义。不要新增“非法 setter 输入”测试来制造需求。
- 违反第 4 项，属于结构性缺失，不能以功能正常或“已有调用方”降成措辞观察。原 B-01 的命名/名单问题仍判真闭合，本项独立计一次。

## §4 五项逐条表态与可施工结论

| 最高要求 | 本轮表态 | 证据与边界 |
|---|---|---|
| 1 功能完整 | **不通过** | 45/45 的归属没有漏，但 S-01/S-02 使既有 KPI 与 G118/119/121/122 测试替换不能按指令执行；现有 `artifacts/B05/m2-seq-table.md` 的 25 行与 partial 去向本轮未改，不能用结构整改抹掉原证据或依赖。 |
| 2 模块化 | **尚不能整体 PASS** | 5 个拆分模块依赖方向、职责与实例生命周期基本可执行，状态 13 条已列持有者，既有继承无新关系，静态体积代码超限数为 0；S-01 的夹具/组件输入契约仍不匹配。N-01 等仅作观察，未借此增设机检工具或全仓重构。 |
| 3 禁止补丁套补丁 | 方案层通过 | 迁移后删除原定义，repairExecuted/解析器/回退信号各保留唯一权威；不建 port-views/import-flow/leave-timer 旁路。跨文档登记载体的处理列 N-02，不重复计结构阻断。 |
| 4 禁止给不存在的东西加判定、校验 | **不通过** | 7 个 setter、6 个新增 DOM 属性都有消费者，但 S-03 仍对这些真实调用方已经保证的值再做不可达校验/回退；“函数有调用方”并不足以证明其每个分支有需求。 |
| 5 良好修改空间 | **不通过** | 多数权威实现收敛成立；S-02 把统一 helper 的完整返回面无差别套到两个不同精确期望，未闭合下游修改，仍需明确投影/断言契约。 |

**能否作为施工指令逐项启动整改：不能作为本案已经全量二审 PASS 的统一施工指令启动。** 本轮 3 个阻断均在授权审核范围内；应先修正方案 S-01—S-03，再按既定链复核。已判通过条目不意味着本报告授权跳过方案终局闸自行落码。本报告不开展施工，不改规则账、勾选终态或其他批次。

## §5 观察单列

判定值仅用“已修／仍挂／可接受”。已修是相对一审原观察的方案文本整改，不表示代码已完成。观察不进入 `FAIL/3`；涉及 S-01/S-02/S-03 的同源事实只在 §3.2 计阻断。

### §5.1 一审 r1 的 O-01—O-15

| 编号 | 本轮处置 | 独立核对 |
|---|---|---|
| O-01 键集未冻结 | 已修 | 方案 L163—201 给出 panel/task/results 键、类型、读写方和失效路径；与 §1 对应组件实读一致，按一审允许的键契约路径接受。 |
| O-02 行号漂移/错误 census | 已修 | L18 删“41 文件无差异”；`scroll-visibility.js:89—94`、`renamer.js` 4 个 instanceof、WaterfallPage 7 个 clearIntent 与现文一致；残余精度另列 W-08。 |
| O-03 flows 的“改 id 格式”理由 | 已修 | L117/L566 已承认格式相同，改用真实 HTTP 查询保留理由；`login.js:167/263`、`platform/routes.js:60` 可核。 |
| O-04 proxy 余量与在途处理 | 已修 | L116 已明示无 proxy 生产线路并改 close；本地安装的 `undici/lib/dispatcher/proxy-agent.js:311—316` 调各 client/agent.close，`dispatcher-base.js:69—113` 的 close 与 destroy 分离，不沿用 r1“close 直接中断在途”的断言。`+4` 已标选择，不把它包装成已发生生产负载。 |
| O-05 为离栏定时器造模块 | 已修 | L98/L562 判 A；ArtistPanel 的焦点/浮层守卫与 Esc 实况支持不造 leave-timer。 |
| O-06 回退文件命名/再导出矛盾 | 已修 | L461—475 统一 rename-undo、单一导出点，不再同时肯定与否定再导出。 |
| O-07 extends 子条引用 | 已修 | L109 改为第三子条，存量迁移结论未扩成新继承豁免。 |
| O-08 装配边“两行/三行” | 已修 | L85/L365—367 明确三边；个别实例化行号次序偏差仅归 W-08 引用精度。 |
| O-09 多余 data-value | 已修 | L80/L347 删除新增属性，用 `restart-strict.spec.js:76—77` 已有选中态。 |
| O-10 不存在的 §2.4 指引 | 已修 | L328 改指 §5；实际测试契约表在 L615 起。 |
| O-11 4-12/4-13 双标签 | 已修 | L127/L128 分别唯一 B/B′；L47/L48、分批清单同数。 |
| O-12 results 写点计数 | 已修 | L69/L256—276 对既有“17 点”口径一致，包含整个 toggleArtist 别名修改分支；同方法源码 `:368/:369` 的两个互斥数组动作应按语句锚点整体迁移，不恢复旧直写。 |
| O-13 clearIntent 计数 | 已修 | L100 已列 `WaterfallPage.vue:143/220/232/244/249/263/309` 七点，实读一致。 |
| O-14 toast 方法行号 | 已修 | L97/L537—545 的 255/271/279/286/290/294/298/301/305 与 ResultsPage 现文一致。 |
| O-15 dashboard-shell 路径 | 已修 | L81/L600 已给 `tests/e2e/dashboard/dashboard-shell.spec.js` 全路径，实体及两个主题直写点实存。 |

### §5.2 一审 r2 的 W-01—W-08（8 条全判）

| 编号 | 本轮处置 | 理由与去向 |
|---|---|---|
| W-01 P3 顺序/行号 | 可接受 | L578 写“先拆后改”会移动行号，但 L260—276 同时给了原语句，施工可按 onSearch/toggleSource/goPage 等方法与语句锚点执行；不要求为了行号反复改方案。2-6 与 1.1-1 同批协调即可。 |
| W-02 A/登记边界 | 可接受 | L41 已区分“全案附列现状登记”和“P0 施工补账”，L595 明说状态表随方案生效；A“不新增登记”措辞有张力，但 45 行/16 项 P0 的具体归属不含糊，不复活 B-13。 |
| W-03 字节两数 | 可接受 | L556 明写 14.5 KB 后还有“1.1-1 再 −0.6 KB”，与 L282 的最终约 13.9 KB 一致；这是两个中间阶段，未证成“两份冲突终态”。本轮静态超限数 0，施工仍须实量。 |
| W-04 主题状态前置 | 仍挂 | L351 仍把 toggle 当置位；真实持久偏好可能是 dark。施工用既有 DOM/按钮 aria-pressed 先确认主题后点击并等待目标态，参考 `TopBarActions.vue:85`、`e2e/shell/theme.spec.js:92`，不直写框架内部。 |
| W-05 readView 类型转换 | 仍挂 | L315 只点名 version 数字化，L307 的 page 进入 DOM 后是字符串；helper 应明确 version/page 数字、viewId 字符串、items 数字，保留精确值断言。S-02 只计键集不一致，未把此观察再计一遍阻断。 |
| W-06 api 头注/现状 | 仍挂 | `web/api.js:5` 仍写 B02 唯一请求出口/组件不做网络逻辑，其他组件实际存在字面量 fetch。2-10 不拆结论可接受；分工头注的历史范围说明留账处理，不借本轮另推全仓 API 集中化。 |
| W-07 拆分后头注 | 仍挂 | L448 只要求删除 `review.js:12` import，`:9—10` 的 binding 边头注仍将过时；随 P5 更新调用归属即可，不新增实现或文件。 |
| W-08 行数/定位/简写路径 | 仍挂 | 本轮实算 703 行；`main.js:199` 才是 startupRefresh 的 authorization 属性（L412 引196为调用起点）；实体 `src/web/dashboard/PortMonitorPage.vue`、`src/web/App.vue` 均实存。另 L85 的 priority/ui-prefs 实例化行次序应按 routes.js:39/40 修准，均为引用问题。 |

### §5.3 本轮补充观察（4 条）

| 编号 | 本轮处置 | 依据与最小处理 |
|---|---|---|
| N-01 authorization 状态汇总 | 仍挂 | 方案 L410 明列 main 的 `let authorization` 和赋值顺序，但 L152 S-13 未列该槽，L203 的“新增模块级状态0”也未区分新增槽与新模块。将这一已明确接线事实同步到持有者表，读方为 repo.onAccountAdded、login.onBound、startupRefresh、portObserver、listen；不加未赋值回退或第二持有者。 |
| N-02 登记载体/证据只增不改 | 仍挂 | L357/L370/L595 拟向既有 B05/B03 M4 方案追加并在 P5 改挂归属；项目协议要求证据新增轮次保存。具体登记增量宜留在本方案/新的登记交付物并由主控记索引，避免改写已过审原件；此为文档归属观察，按派单口径不计阻断。 |
| N-03 不拆理由的准确性 | 可接受 | L99/L100/L103 的“传共享状态就必定两处表示”过强；组合注入并不必然复制。TasksPage 比例不消费 detail，ReviewItem 的 say 是方法。现有页面/卡片宿主保留有实际协调职责可支持，不要求另行拆分；以后按真实变更边界评估，不把此表述固化成禁止组合的规则。 |
| N-04 事务 finally 非一律归零 | 仍挂 | 方案 L123/L148 应写“恢复入栈前深度 d”；`server/db.js:39` 在嵌套时恢复 d>0 是正确行为。只修登记文字，禁止把产品改成无条件归零。 |

合计逐条处置 27 条观察：已修 15／可接受 4／仍挂 8。没有把观察升级后再在观察数里重复计阻断。

## §6 指纹实算与收尾自检

### §6.1 实算指纹

读取命令：`Get-Item -LiteralPath <路径>`、`(Get-Content -Encoding UTF8 -LiteralPath <路径>).Count`、`Get-FileHash -Algorithm SHA256 -LiteralPath <路径>`。实际输出（SHA 统一写小写）：

| 文件 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| `ledger/legacy-remediation-plan.md` | 78794 | 703 | `7864f0971088e50fb242e0b8a6f8cd5bbf4ee1420d2f2ebb379727178c5e6dbd` |
| `ledger/legacy-audit.md` | 33455 | 174 | `69271a1f5000fc009c348edc65f7298025ef37d37e01768f8b754d848b979e5c` |
| `ledger/legacy-remediation-plan-review-r1.md` | 34045 | 313 | `86a81ec43bd7828ea4bad96e8241d527349668cfa8696f11a656b23bbd3c0c5e` |
| `ledger/legacy-remediation-plan-review-r2.md` | 26690 | 151 | `9b6f4f80e39d7eb6aa97f0530b29fe2b08aa0471b139534e966139125d05a78f` |
| `artifacts/B05/m2-seq-table.md` | 13224 | 49 | `14d672c75939782abacb69c1ddd11e596b4af9f497514ab0b4161390a893f61a` |

登记账记载的 `1cf334d5a7709dea3ca6ec42acb520fb52e0d986861df3a5820001cddff46f7b` 是当时 434 文件冻结清单指纹（登记账 L11—17），不是当前 `legacy-audit.md` 自身哈希，也不是本轮工作区指纹；本轮未冒称重新读取仓库外冻结副本。

### §6.2 静态读取与范围证据

- 写报告前目标不存在：`REPORT_EXISTS=False`，本轮新建指定 r1 报告，未覆盖既有证据。
- 对 `src/tests` 文件元数据读取实得：`BASELINE_FILES=427 CODE_FILES=408 CODE_GT20000=0 FILES_NEWER_THAN_PLAN=0`。代码后缀按项目钩子集合，JSON 数据不计代码体积。这是静态体积读取，**不是运行 gate 通过声明**。
- 方案五个拟新建产品文件逐一 `Test-Path`：authorization.js／rename-undo.js／undo.js／browser.js／useResultsToasts.js 均 `EXISTS=False`；本轮审的是施工指令，没有把未来文件当既有实产。
- `rg -n 'from .*attribution/review' tests` 实得 7 个导入方：unit 的 review/reminder-type-negative，integration 的 sup-13-restart-snapshot/source-preference/attribution fixture/library fixture，e2e 的 m3-env。`rg` 同时核到了 pending 的 5 文件 15 处与 gate.history 的实际断言；未执行这些测试。
- 写报告前把 427 个 src/tests 文件和上表 5 个对象逐文件 SHA 保存在会话内存，供落盘后比较；不在仓库或临时目录生成校验脚本/manifest 文件。比对结果追加于下方收尾记录。

### §6.3 收尾记录

1. 45 条按登记顺序全部给出“通过／阻断／观察”与方案、基线锚点；四类分别 18/12/2/13，未抽样。
2. B-01—B-13 独立复核 13/13，11 真闭合、2 假闭合；唯一阻断 S-01—S-03＝3，不重复算上游编号。
3. 五项逐条表态和“不能作为已 PASS 统一施工指令启动”的结论已写；I4 无夹带登记账外工程范围。
4. O-01—O-15、W-01—W-08 均逐条处置，新增 N-01—N-04 为文档/执行观察，不扩施工范围。
5. 本轮未运行构建、node --test、Playwright、四校验器、需求包核验或提交；不引历史 gate 作为本轮实跑结果。未修改被审方案、登记账、源码、测试或旧报告。
6. 写后逐文件 SHA 比对实际输出：`hash_compare_files=432 changed=0 removed=0 new_files=0`；427 个 src/tests 文件、被审方案、登记账、两份上游报告和 m2-seq-table 与写前一致。
7. 对本报告表格的静态读取实际输出：`ROWS=45 PASS_ROWS=31 OBS_ROWS=11 BLOCK_ROWS=3`；`OBS_TOTAL=27 FIXED=15 ACCEPTED=4 OPEN=8`；首行 `LCRM_PLAN_SECOND_REVIEW_FULL: FAIL/3`。这是本报告结构/计数核对，不是新增项目校验器或运行测试。

结论：**FAIL/3，先闭合 S-01—S-03。** 按 `AGENTS.md` §5 的同任务审核链继续；本轮阻断数≥2，不适用“全量 FAIL/1 后直接再全量”的例外。
