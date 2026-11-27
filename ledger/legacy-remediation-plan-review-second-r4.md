LCRM_PLAN_SECOND_REVIEW_FULL: PASS/13

# B05 存量整改方案终局全量二审 r4（v4）

判据 = 项目最高要求（五项原文照抄，末条逐项表态）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责（一个模块一句话说得清负责什么，需要「还…还…顺手…」才算完即屎山信号）；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮对象为 `ledger/legacy-remediation-plan.md` v4，实读 **100557 B／867行／SHA-256 `a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201`**。不是沿用增量r3的PASS：本轮重新核登记账45条、当前源码和测试、全部方案段落及观察。只有本报告获得写入授权；未改方案、登记账或代码，未运行测试、构建、校验器或提交。

“通过”均指**方案可以施工**，不表示改法已经落码、用例已经执行或运行gate已经通过。首行观察数计本轮仍挂/可接受的独立事项，已修的历史观察不计入：36个观察编号逐条处置，已修22、仍挂5、可接受9；其中r4-O3与W-08并项，故保留观察 `5+9−1=13`，阻断0。增量r3的R3-O1与r4-O1同源，不另计。

下文“方案L…”均为上述v4行号。源码简写 **W＝`src/web/`、S＝`src/server/`、T＝`tests/`**。§1末列固定按最高要求 **②／③／④／⑤** 的顺序说明关系；表中“观察”只涉及引用、归属或说明精度，不计功能/结构阻断。M4施工已使部分源码和测试偏离登记快照，具体实读差异集中记W-08，不能为旧引用恢复旧代码。

## §1 45条逐条表（含分批核对）

### §1.1 清单1：深引用18条

| 登记编号 | 档／批 | 结论 | 方案落点、改法及源码实读 | ②／③／④／⑤关系 |
|---|---|---|---|---|
| 1.1-1 | D／P3 | 通过 | L70、L220—285：17个写点收敛至7个setter，读本体受键集约束；W/dashboard/ResultsPage.vue:317—373仍有列举写点，W/shell/store.js:257为getResultsUi。onSearch/clearSearch同时给q与page=1，toggleArtist的push/splice整体迁移。 | 导出写接口／单store／无重复入参校验／保留唯一会话对象。 |
| 1.1-2 | B／P0 | 通过 | L71、L164—178登记panel读键；W/artist-panel/ArtistPanel.vue:121持有getter本体，:139/:168/:178/:355等实际读取均在键表，写侧仍用setter。 | 键集构成接口／不造副本／不添getter／键变更有消费方索引。 |
| 1.1-3 | B／P0 | 通过 | L72；W/dashboard/DashboardPage.vue:71返回getPanelUi，:158读取dashboardScroll[key]；L178给出该共享键的归属与写口。 | 明确读面／单滚动表／无新公开面／同一对象下发。 |
| 1.1-4 | B／P0 | 通过 | L73、L184—189；W/dashboard/TasksPage.vue:87返回getTaskUi，:90/:113/:272读取selectedTaskId，写走setTaskSelection。 | 冻结task接口／单持有者／无额外校验／不复制选择态。 |
| 1.1-5 | B／P0 | 通过 | L74；W/dashboard/TaskGroups.vue:98、:112—113读取同一taskUi的search/statusFilter，L185—186逐键登记。 | 读写配对／单筛选事实／不增空接口／改键只追已列消费者。 |
| 1.1-6 | B／P0 | 通过 | L75/L178；W/dashboard/ResultsPage.vue:175/:184、TasksPage.vue:209—218、DashboardPage.vue:158使用store同一本dashboardScroll。 | 明确跨段读契约／唯一表／不加第二校验层／不复制滚动持久态。 |
| 1.1-7 | B／P0 | 通过 | L76、L168/L176/L177/L189；W/dashboard/PortMonitorPage.vue:64、W/App.vue:90/:93、TaskHistory.vue:121为四个真实读点，不造isPanelOpen。 | 命名读契约／已有setter／无无读者面／四键各一事实。 |
| 1.1-8 | B／P0 | 通过 | L77/L187—188；W/dashboard/other-sources-state.js:27/:53读otherOpen/mainSourceOpen[surface]，:14导入对应setter；两个消费组件仍经mixin组合。 | 接口及surface冻结／单状态源／无新分支／工厂组合复用。 |
| 1.2-9 | C／P1 | 通过 | L78、L297—338：换序走options.overview，连续高亮走完整overview队列、文本观察及实测δ；T/e2e/dashboard/_results-payload.js:74—94/98—135、results-kpi.spec.js:40—56/96—139与W/dashboard/ResultsPage.vue:19—23已回读。S-01/S-04独立反证见§4。 | 走既有夹具接口／不写prop／新增setter有用例读者／不另建网络桩。 |
| 1.2-10 | D／P4 | 通过 | L79、L340—388：5个data-wf属性与13处替换逐点对应；T/e2e/waterfall/paging.spec.js:250—265为3/4键精确比较，:255—260及:320—324仍要求200与45/46张。 | DOM只读面／同源快照／每属性有读者／4个helper收敛读取。 |
| 1.2-11 | D／P4 | 观察 | L80/L390—402：分辨率改读holder的data-resolution，保留公开$listeners读取；W/waterfall/WaterfallMasonry.vue:12—13已有work-id/page-key，T/e2e/waterfall/waterfall.spec.js:218—230有实际比例断言。当前:279—280已含open，L401“无open消费者”是M4前说明，须保留当前断言，见W-08。 | 只读几何接口／不复制监听事实／不造data-listeners／保留既有断言职责。 |
| 1.2-12 | D／P4 | 通过 | L81/L404—407：ready改读data-wf-state，严格模式读既有选中类；T/e2e/waterfall/restart-strict.spec.js:72—83同时核ready、请求模式、选中态、卡数及偏好，不新增data-value。 | DOM现成契约／不复制模式／不新增无用属性／只替换取值入口。 |
| 1.2-13 | C／P1 | 通过 | L82/L409—421：6处主题直写改ensureTheme先读后点并poll；W/shell/TopBarActions.vue:11/:84—85、TopBar.vue:158—161确为真实主题读写口，T/e2e/shell/theme.spec.js:92—93已有同法先例。 | 既有按钮接口／单主题通道／不假定初态／共享helper。 |
| 1.3-14 | B′／P0 | 通过 | L83/L431—432：解绑和绑回登记到终态undo.js，P5前仍在review；S/attribution/review.js:209/:214确调S/identity/binding.js导出的两个函数，迁移边界L518—522闭合。 | 导出符号依赖／单写路径／不建转发兼容层／登记随唯一调用点改挂。 |
| 1.3-15 | B′／P0 | 通过 | L84/L433；S/attribution/confirm.js:8/:169实际import/调用writeBinding，S/identity/binding.js:84导出。零代码补登记有事实。 | 依赖导出面／单绑定实现／无额外函数／补一个调用事实。 |
| 1.3-16 | B／P0 | 通过 | L85/L434；S/waterfall/repository.js:7/:43调用S/library/naming.js的parseImageName，未复制命名规则。 | 导出解析函数／单规则／无新判定／补依赖索引。 |
| 1.3-17 | B／P0 | 观察 | L86/L435—437列三条装配边；当前三条实际在S/waterfall/domain.js:6—8/:15/:22—23，S/waterfall/routes.js:8—9已声明M4迁移。登记项及被调符号仍有落点，调用方归属应按当前domain定位，见W-08。 | 工厂导出面／唯一装配点／不复活旧装配／登记随实际持有者。 |
| 1.3-18 | B′／P0 | 通过 | L87/L438；S/platform/adapters/danbooru.js:7/:44、konachan.js:8/:13实读复用yandere.js:22/:33导出符号，同族单一解析，不造moebooru转发文件。 | 同族导出面／单解析器／无空转发层／避免无行为改3文件。 |

### §1.2 清单2：单一职责12条

| 登记编号 | 档／批 | 结论 | 方案落点、改法及源码实读 | ②／③／④／⑤关系 |
|---|---|---|---|---|
| 2-1 | E／P5 | 通过 | L93/L444—490：授权分辨、资格核验、绑定补捞4函数及隔离uid搬到authorization.js；S/main.js:117—193/:199/:248/:319—323的依赖/调用均有接线，6项注入写全。 | 单向工厂注入／唯一SELECT／隔离接口有读者／入口只留装配。 |
| 2-2 | E／P5 | 通过 | L94/L530—552：UndoFailure、undoMoves、moveAll整体迁到rename-undo；S/library/renamer.js:37—76/:170/:192/:330/:353及4处instanceof实读；主文件不再导出/定义同一类型。 | 回退职责独立／单信号与实现／3导出均有调用方／计划执行不随回退改动。 |
| 2-3 | E／P5 | 通过 | L95/L492—528：撤销写体搬undo.js，repairExecuted仍在review.js；S/attribution/review.js:183—245、:248—251/:266显示两个真实读者；requireItem/changed/operator及仓储依赖均列齐。 | 静态导出面＋注入／不复制谓词／不复制校验／review返回面稳定。 |
| 2-4 | E／P5 | 通过 | L96/L554—570：启动器、CHROME_CANDIDATES和fs一起迁browser.js；S/platform/accounts/login.js:79—114的依赖完整，path在:172仍用，PROTOCOLS四个用点仍留登录文件。 | 启动职责独立／常量一份／唯一导出有默认参数消费者／登录签名不变。 |
| 2-5 | A／不改 | 通过 | L97/L572—583；S/crawl/port-observer.js:116/:126是写路径，:238—287从repo/pool取实时事实再调query；port-observer-query.js:268/:310已有纯读模型。不再新建port-views。 | 读模型与装配分层已在／不重复实现／不造无读者函数／保持实时依赖边界。 |
| 2-6 | E／P3 | 通过 | L98/L585—629：9方法及toasts/knownArtists/firstLoad搬静态mixin，timers创建/清理同迁；W/dashboard/ResultsPage.vue:121—124/:149—152/:164—168/:255—314实读，onVisibility:386仍可调mixin。 | 组合非继承／同一计时器／实例生命周期明确／提示变化不碰装载。 |
| 2-7 | A／不改 | 通过 | L99/L633；W/artist-panel/ArtistPanel.vue:489—505读取modalOpen、panelPopover、activeElement及$el，离栏守卫与DOM同生命周期，不为单个timeout造模块。 | 页面交互边界／不复制守卫／不造shouldLeave空接口／保留局部小逻辑。 |
| 2-8 | A／不改 | 通过 | L100；W/dashboard/TasksPage.vue:70/:172—200/:206—245/:248—262为同一双栏任务页的装载、恢复与比例编排，滚动恢复确依赖detail与选中任务。不强制另起持有者。 | 页面编排职责／单detail事实／无新面／共享输入不搬来搬去。 |
| 2-9 | A／不改 | 通过 | L101；当前W/waterfall/WaterfallPage.vue:84/:191—205/:277—286/:338—342仍为同一items提交与意图清理，7个清理调用仍归同一方法。M4后行号/体积变化见W-08，不以旧行号改结构。 | 唯一提交与清理职责／不复制items／不加回退／不为定位拆文件。 |
| 2-10 | A／不改 | 通过 | L102/L634；W/review/ReviewWorkbench.vue:121/:175/:207/:209/:239证明请求为具体端点、verifyImport会reload；T/unit/platform/egress-whitelist.test.js:67—96仍约束该组件的字面量fetch。 | 组件编排＋既有解析／无第二请求层／不造一行JSON模块／守卫适配真实调用。 |
| 2-11 | A／不改 | 观察 | L103原来不拆域内装配的结论有快照依据；当前S/waterfall/routes.js:8—9/:22—24已经消费现成domain，域实例见domain.js:12—25。此条仍零代码，不要求恢复旧混装，归W-08说明时点。 | 当前分层已发生／不复原基线／不造第二services／零无效搬迁。 |
| 2-12 | A／不改 | 通过 | L104/L635；W/review/ReviewItem.vue:147—166/:179—261四类动作读同一卡表单，字段与buildPayload共用。审计账标边界项，保留一张卡的交互职责可核；“拆必两份”的绝对理由降N-03。 | 卡片交互边界／单表单持有／无额外props协议／不强制无收益拆分。 |

### §1.3 清单3：extends 2条

| 登记编号 | 档／批 | 结论 | 方案落点、改法及源码实读 | ②／③／④／⑤关系 |
|---|---|---|---|---|
| 3-1 | A′／随P5的2-2 | 通过 | L110/L534—548；S/library/renamer.js:37—43是既有Error信号，:188/:225/:259/:349消费同一类型；只原样迁移，不新增继承关系，迁移后旧定义删除。 | 不新增extends关系／唯一错误类型／不添code兼容分支／4个读点只改归属。 |
| 3-2 | A／不改 | 通过 | L111；T/unit/web/exit-flow.test.js:8/:51—56局部FakeEventSource/CountingSource用于统计重建次数。存量假件保留，不向产品扩展继承。 | 仅同文件测试复用／无产品旁路／不加包装API／不复制add/close转发。 |

### §1.4 清单4：未登记全局可变状态13条

| 登记编号 | 档／批 | 结论 | 方案落点、改法及源码实读 | ②／③／④／⑤关系 |
|---|---|---|---|---|
| 4-1 | C／P2 | 通过 | L117/L141/L636：登记proxyAgents并在既有agentFor内做有界LRU、命中续期/淘汰close；当前S/platform/http-get.js:21—30确为无清理Map，binary传输:61不在改动内；K_CAP为候选口数+4，余量标选择。 | 登记持有者／单出网点／不增公开缓存面／容量事实集中。 |
| 4-2 | A／不改 | 通过 | L118/L142/L637；S/platform/accounts/login.js:133/:155/:160/:263—269确为保留流程查询，S/platform/routes.js:60消费getFlow；nextFlowId:167依赖size。不凭虚构“格式改变”解释不删。 | 状态登记／单流程账／不加淘汰和计数器／保留可查询终态。 |
| 4-3 | A／不改 | 通过 | L119/L143；login.js:134/:151/:161/:235/:256为同平台去重Map，写删成对，受平台数约束。 | 登记生命周期／单并发闸门／无重复判断／复用现成状态。 |
| 4-4 | B／P0 | 通过 | L120/L144；S/platform/refresh.js:42/:57/:144/:150/:173/:176确为单在途轮，正常和异常均回null；补登记no-round判据即可。 | 登记闭包持有者／单轮／不添回退／原启停面完整。 |
| 4-5 | B／P0 | 通过 | L121/L145/L638；renamer.js:119/:133/:221/:227/:242/:255/:261/:375/:383有单槽、失败闸门与出口；S/library/routes.js:26—27未暴露pending，5个测试文件15次读取实查。 | 单槽登记／单失败事实／不虚构HTTP面／不增未来清理器。 |
| 4-6 | C／P2 | 通过 | L122/L146—147；S/library/path-config.js:27—35为pauses与gateHistory；前者保留配对，后者在既有两处push后按200封顶；T/integration/library/renamer-core.test.js:140实际读history。 | 两状态登记同持有者／不复制闸门／有测试读者／界限一次定义。 |
| 4-7 | A／不改 | 通过 | L123/L148；S/http.js:92/:95/:138—143入口加、finally减、只读暴露，S/lifecycle/routes.js:39/:42为排空消费者。 | 已登记计数／单排空事实／不重复清零／异常生命周期完整。 |
| 4-8 | A／不改 | 通过 | L124/L149；S/db.js:23—39嵌套事务finally恢复入栈前d，非一律归零，WeakMap键为db实例。 | 登记深度／唯一事务实现／不加错误归零／恢复语义一处。 |
| 4-9 | A／不改 | 通过 | L125/L150；S/artist-panel/stream.js:20/:29—30/:33—42加入/close移除/关闭全清，单条事件流有真实生命周期。 | 注册集合／单SSE通道／不加空监听面／原清理成对。 |
| 4-10 | A／不改 | 通过 | L126/L151；W/shell/scroll-visibility.js:10/:39/:74—77/:89—94实有解绑取消raf和delete，换容器detach不等同元素销毁。 | 状态登记／单显隐函数／不再补无效取消／保留实际容器生命周期。 |
| 4-11 | A／不改 | 通过 | L127/L152；W/shell/error-report.js:8—9/:19—22/:28—33确有buffer/installed及pagehide flush，登记三源归一安装门。 | 注册闭包状态／单异常通道／无新定时器／复用flush出口。 |
| 4-12 | B／P0 | 通过 | L128/L153/L204—208；S/main.js:59/:86/:100/:108—110/:144/:212/:242均实存，listen现:310，取portObserver晚于赋值；新增authorization槽及5个读方已登记，不用?.制造未赋值分支。 | 组合根槽登记／单装配／不添伪回退／惰性接线清晰。 |
| 4-13 | B′／P0 | 通过 | L129/L154；S/waterfall/snapshot.js:14/:17—18/:39—58为服务端8份文档，W/shell/store.js的waterfallUi.viewId只是前端关联身份，非第二份服务端实体。 | 两端持有者明确／同viewId关联／无新迁移／不把协议两端误判重复事实。 |

覆盖汇总：**18＋12＋2＋13＝45**，45个唯一登记编号；42条通过、3条观察、0条阻断。观察行均归W-08的当前定位/说明时点，未遗漏任何落码项或补账项。所有C/D/E行均有§3改法；A/A′/B/B′行均有零代码理由或登记出处。

## §2 分批与计数一致性

独立从L70—129的结构化表行枚举45个ID及档/批，再与L46—60和L655—664逐项对照；未只比较总数。

| 档位 | §1.1／逐项表／本审复点 | 编号集合 |
|---|---|---|
| A | 15／15／15 | 2-5、2-7、2-8、2-9、2-10、2-11、2-12、3-2、4-2、4-3、4-7、4-8、4-9、4-10、4-11 |
| A′ | 1／1／1 | 3-1 |
| B | 12／12／12 | 1.1-2…1.1-8、1.3-16、1.3-17、4-4、4-5、4-12 |
| B′ | 4／4／4 | 1.3-14、1.3-15、1.3-18、4-13 |
| C | 4／4／4 | 1.2-9、1.2-13、4-1、4-6 |
| D | 4／4／4 | 1.1-1、1.2-10、1.2-11、1.2-12 |
| E | 5／5／5 | 2-1、2-2、2-3、2-4、2-6 |

| 施工归属 | 条数 | 与§4逐项对齐的ID |
|---|---:|---|
| P0 | 16 | 1.1-2…1.1-8、1.3-14…1.3-18、4-4、4-5、4-12、4-13 |
| P1 | 2 | 1.2-9、1.2-13 |
| P2 | 2 | 4-1、4-6 |
| P3 | 2 | 1.1-1、2-6 |
| P4 | 3 | 1.2-10、1.2-11、1.2-12 |
| P5 | 4 | 2-1、2-2、2-3、2-4 |
| 随批 | 1 | 3-1随2-2，不另计入P5的4项 |
| 不改 | 15 | 上表A集合 |

两套分解均恰为45，交集/重复编号为0；清单交叉分布也为L57—60的18/12/2/13。P0只计B/B′，A类随案的状态登记不再算一遍施工项；13条状态问题因4-6拆成两行而有14条S登记，L666已解释。

文件数也独立复点：P3新建1、P5新建4，共5；既有产品改文件10；P1五个测试文件、P4三个测试文件，waterfall.spec跨批共用，去重7个。L671—676未漏共享夹具、无额外新测试文件。P3先拆toast再迁setter是施工顺序问题，两个编号均在同批，无档位漂移。

## §3 状态登记与键集

### §3.1 S-01…S-14逐项

| 状态编号／登记问题 | 持有者及实际读写 | 结论 |
|---|---|---|
| S-01／4-1 | http-get.js的proxyAgents仅agentFor读写；L141把LRU及容量登记在同一持有者。 | 通过 |
| S-02／4-2 | login.js flows保留查询终态；L142列getFlow/snapshot/cancel/session消费，不要求新增淘汰。 | 通过 |
| S-03／4-3 | login.js inflightByPlatform同平台去重，成功/失败删；L143。 | 通过 |
| S-04／4-4 | refresh.js round单在途，drain及catch均置空；L144。 | 通过 |
| S-05／4-5 | renamer.js pendingRename单槽，失败与覆盖/清理有现成出口；L145。 | 通过 |
| S-06／4-6 | path-config.js pauses，pause/resume成对，供isPaused/reasons；L146。 | 通过 |
| S-07／4-6 | 同文件gateHistory，唯一history快照读者为测试，200封顶；L147。 | 通过 |
| S-08／4-7 | http.js inflight，finally减；退出排空只读；L148。 | 通过 |
| S-09／4-8 | db.js depth，恢复原d；L149。 | 通过 |
| S-10／4-9 | stream.js clients，每个事件流实例持有、连接关闭移除；L150。 | 通过 |
| S-11／4-10 | scroll-visibility.js BOUND及元素绑定状态，unbind取消raf并删键；L151。 | 通过 |
| S-12／4-11 | error-report.js buffer/installed，装配一次、满批或pagehide清出；L152。 | 通过 |
| S-13／4-12及新增槽 | main.js既有接线槽＋authorization一次赋值；L153明确声明/赋值顺序和5个调用面。 | 通过 |
| S-14／4-13 | snapshot.js documents/nextId，服务端文档上限8；L154与前端viewId分清实体。 | 通过 |

§2.4“新模块内模块级可写状态0”与改法相符：authorization/undo只封装注入依赖，rename-undo只做移动/回退，browser只持只读候选常量；toast的Set、数组、timers均在实例data/created内。main的新增let槽不是被隐去，已并入S-13。测试overviewQueue由installResultsRoutes每次调用创建，是每用例夹具状态，不是新产品模块单例。MAX_HISTORY/K_CAP为只读界限，不是新可变持有者。

构造序也有实际反证：S/identity/repository.js:151的onAccountAdded在实际账号写入时调用，不在工厂构造时调用；login.js:242—245的onBound在登录完成后调用；main.js的startupRefresh、portObserver和listen均在portQualifier后装配。无需为authorization未赋值增加回退。

### §3.2 读面键集冻结

| 读面 | 冻结键及读写配对 | 全量结论 |
|---|---|---|
| getPanelUi | panelOpen、panelMode、panelSearch、panelSort、panelScroll、panelPopover、viewingArtistId、exceptionNotice、logsOpen、portExpanded、dashboardScroll；L168—178逐键列读者、setter和失效路径。 | App/ArtistPanel/PanelList/DashboardPage/PortMonitor/ResultsPage/TasksPage的实际读键均有承接，无新增隐含可写契约。 |
| getTaskUi | selectedTaskId、search、statusFilter、otherOpen.{progress,lastRound}、mainSourceOpen.{progress,lastRound}、historyOtherOpen；L184—189。 | TasksPage、TaskGroups、TaskHistory及other-sources-state真实读点一致，写仍走导出函数。 |
| getResultsUi | q、page、sources、allSources、expanded、otherOpen；L195—200配7个setter。 | ResultsPage模板5处＋方法6处只读仍有效；17写点全部收回store，pageScrollTop/pendingPageScroll保持组件局部。 |

L202明确禁止借getPanelUi深读其他整段，已有专用getter/订阅继续走专用面。表格是导出对象的明确读契约，不是把整个store本体开放为无限内部字段。后续新增键必须同步契约和消费者，未增新机检工具解析散文。

## §4 §3各节可施工性

| 方案节 | 独立复核及边界 | 结论 |
|---|---|---|
| §3.1（L214—293） | 7个setter覆盖搜索合写2组、来源切换/全选、翻页、展开重置/切换和其他来源。toggleArtist保留互斥push/splice完整体；7导出全部有真实调用。setResultsQuery/Page只赋值，输入字符串/正页码来自SearchBar原生value、v-for和常量1。 | B-01/S-03真闭合，无二次校验。 |
| §3.2（L295—423） | 5条测试改造都有替代面。S-01完整overview进入既有buildPayload与五个props；文本观察覆盖childList/characterData/subtree；S-02两个精确toEqual仅投影原3/4键，其余viewId断言保留；主题入口读aria再置目标。 | B-02/B-03/B-04及S-01/S-02真闭合；执行上下文/时序列观察。 |
| §3.3（L425—442） | 8行登记包含解绑、绑回、confirm绑定、命名、3工厂边及同族复用；review→undo只改挂一次，不向过审原件追加。当前3工厂调用方迁至domain，按W-08作归属校正，不恢复旧代码。 | 登记范围完整，路径时点降观察。 |
| §3.4（L444—490） | 6注入为db/login/journal/records/backfill/ports；4函数及隔离uid迁移，LIMITS直接导入；资格核验的onBound/绑定补捞/启动3站点全接，startupRefresh和observer两个额外读者不漏。publishLoginFact与客户端装配留根。 | B-05闭合，无反向依赖、第二SELECT或新增未登记槽。 |
| §3.5（L492—528） | undoDecision完整63行体搬迁；errors/ownership/binding为静态导出依赖，仓储方法/requireItem/repairExecuted/changed/operator注入。repairExecuted两读者共用一份；返回面与KINDS留review。7个实际测试import均无需改。 | B-06闭合；L528“反向依赖”措辞按L514实际方向读。 |
| §3.6（L530—552） | 3符号同迁、4个instanceof接新类型；moveAll内回退与doRename/merge失败回退共用undoMoves；不再从旧文件再导出。测试以e.name识别，不需要符号兼容。 | 2-2/3-1闭合；提名测试文件的数量偏差并W-08。 |
| §3.7（L554—570） | CHROME_CANDIDATES、launcher、fs一起搬，login仍需path构造userDataDir；PROTOCOLS四处用在原文件。browser不import login，默认参数从新文件import，不新建登录入口。出网白名单只查http-get导入，不因搬浏览器launcher需放宽守卫。 | B-07闭合，无循环、常量复制或调用方断裂。 |
| §3.8（L572—583） | 既有query文件承担纯读模型；portsView/runtimeView读取repo/pool/isolation/cacheStats等实时依赖，mapOutcome/errorSummary参与写路径。 | B-08真闭合，“不拆”有实际函数/调用依据。 |
| §3.9（L585—629） | mixin拥有9方法、3数据项及timers创建/清理；组件删除对应旧体，仅保留offCrawl/visibility清理及局部页滚动状态。Vue钩子组合可承接组件mounted/load/onVisibility调用。 | B-09闭合，实例timer一份，无模块状态。 |
| §3.10（L631—638） | 不拆离栏/导入/审核卡均有真实共享生命周期/请求守卫/表单输入依据；LRU和history封顶落既有职责；flows查询/pending失败保留均未编造用户面。 | B-10/B-11/B-12真闭合；理由过强仅N-03。 |

### §4.1 拆分职责、依赖与体积

| 新文件 | 一句话职责／单向依赖 | 方案预估（新／旧改后） |
|---|---|---|
| platform/authorization.js | 授权身份及依赖该身份的资格/补捞编排；main注入6依赖，无反向import。 | 4.6KB／main约13.7KB，L488 |
| attribution/undo.js | 审核撤销的事务写入体；review注入共享谓词，undo不import review。 | 2.9KB／review约14.1KB，L526 |
| library/rename-undo.js | 文件搬移失败的统一逆向回退；只操作注入fsOps。 | 2.2KB／renamer约17.1KB，L550 |
| platform/accounts/browser.js | 受控浏览器的启动及句柄封装；login→browser。 | 2.8KB／login约12.9KB，L568 |
| dashboard/toast/useResultsToasts.js | 成果页新增画师提示生命周期；静态mixin调用既有useToastTimers。 | 3.4KB／ResultsPage阶段14.5、终态13.9KB，L627/L291 |

当前静态元数据另核：main17713B、store14323B、WaterfallPage19135B，均因M4等变动高于方案快照值；WaterfallPage仅加5个短属性仍有明确余量，store增加约1.3KB仍低于20000B。新文件预算不接近上限。**本次只读体积统计为422个代码文件超限0**，不是运行gate通过，也不是对施工结果作承诺。

### §4.2 S-04与精确断言独立反证

实读T/e2e/dashboard/results-kpi.spec.js:106—110用performance.now记录、:130/:132保留150/200两个上界；W/shell/tokens.json:63为150；W/dashboard/BatchKpiCards.vue:99已有timer则continue，:100—103只让首timer熄灭。由代码独立推出：正确熄灭约150ms；每次变化都重计的坏实现为 `δ+150`。v4 L331—333新增/保留 `80≤δ<150` 与熄灭 `<200`，故坏实现至少230ms会红。取δ=100：正确150通过、坏实现250失败；上轮δ=20时坏实现170虽然小于200，却不能通过新下界。不是引用作者时刻表自证。观察R3-O1/r4-O1只涉及实际调度余量。

精确键集另回原测试：paging.spec.js:254只有version/strict/items，:265另有page；方案L379/L380恰为两种投影，未带viewId多余键。:258/:259与:323/:324仍要求200和45/46张，跨视图三个readView站点仍带viewId，:314改DOM错误提示缺席也不删失败反证。S-01—S-04均不再构成阻断。

## §5 seq义务链

这是结构整改方案，登记45项不是45个新业务seq。核的是每个受影响义务仍有改法/保留边界及对应验法，不重填G行终态，也不借整改扩展M4/M5/B06范围。方案L678—682给施工gate，L745明确落码后补实际证据；以下测试均实读文件/用例名，**本轮未执行**。

| 受影响seq/义务组 | 改法或不变边界（方案） | 可复跑验法/实际证据锚点 |
|---|---|---|
| 431/435、441/450及KPI展示组430—455 | L299—337换序与高亮改真实overview输入；卡片顺序、数字、窄屏、核实时间/辅助行等不改。 | results-kpi.spec.js:40、:96两用例；:58/:80/:141/:157/:168/:177/:216/:242原断言保留；150ms代码实读及红绿推导见§4.2。 |
| G118/119/121/122、648/653 | L340—388/L404—407换DOM取值，不改版本冻结、迟到响应丢弃和恢复。 | paging.spec.js::“118/119乱序刷新不得回滚视图…”（:215）、“已销毁首屏…”（:274）、“两页签各自冻结分页…”（:332）；精确键集及200/45/46张见§4.2；restart-strict.spec.js:72—83。 |
| 24/646/696、656/664与瀑布流视觉/负向面 | L392—402只把分辨率来源换data-resolution；尺寸误差、定位页身份、窗口/holder计数及当前监听集合保留。 | waterfall.spec.js:208—283的B05-R5（比例误差<1px等）；paging.spec.js:69的“664长图跨屏仍渲染”、:97的“24多页卡片定位”；m2-seq-table.md的25行保留原证据及待依赖指针。 |
| 108/458/85，连带128/521/1012主题 | L409—421只让测试经既有顶栏第4项切换，七项全序、设置/日志和键位职责不变。 | T/unit/web/topbar-model.test.js:12“458/108七项全序固定”；T/e2e/shell/topbar.spec.js:20及:214“85顶栏设置面”；theme.spec.js:38/:73/:89；dashboard-shell.spec.js:136—154/:157—204。不新造主题/设置入口。 |
| 348/349/356/359/360/361、366/367/368/373/376/377、344/345/339及SUP-04/08/09/10 | L224—285的7setter保持搜索即时、来源互斥、展开、分页/重启语义；页面局部滚动状态保留。 | results-search.spec.js的即时输入/无匹配/原样多词用例；results-source-filter.spec.js的互斥与最后一项取消；results-artist-groups.spec.js:138“SUP-08翻页后返回…”；results-paging/restart/session既有用例。 |
| 385—429提示生命周期组（含389/390/393/409/410/411/412/423） | L608—624九方法及实例timer原样迁；计时唯一实现useToastTimers不另起。 | results-toasts.spec.js:28/:48/:75/:86/:99/:114/:155/:196/:226覆盖新增、定位、5秒、暂停、不可见/离页清除、失败剩余期；results-toast-region.spec.js:36—161覆盖限高/滚动/补位/过渡；useToastTimers.js:39—113为实际计时与清理。 |
| 90/91/239/594、812/813及启动链585/614/1100 | L449—486授权/补捞面迁移；保留唯一准入、授权账号与目标账号区分，listen与其他启动职责不迁。 | T/integration/platform/refresh.test.js:23“594绑定写入触发历史补捞”、:123/:166/:187/:202/:215/:237；port-qualification.test.js；S/main.js:310—338现有启动链及S/crawl/port-observer.js:220—225。 |
| 1098/1099/1044、812/813登录会话 | L558—566只搬浏览器启动器，流程/协议/加密/会话判定保留。 | T/integration/platform/sessions.test.js:22/:43/:60/:73/:105/:115/:123实际用例；6个browserLauncher注入调用方及生产缺省签名均实读。 |
| 565/566/567/589/590/591/592/593及GM-291/293、578/579/580 | L534—548回退体原样迁，失败信号4读点一致；L122/L147历史封顶不动真实暂停/恢复。 | renamer-core.test.js:140/:150/:175；renamer-rollback-undo/unique/terminal及renamer-removal的真实回退/失败终态用例；path-config.test.js的578/579/580用例。 |
| 审核492/497及确认/撤销关联义务、SUP-06/13 | L501—522完整搬撤销体；事务、快照恢复、审计、修复已执行拒撤销不改；KINDS/confirm/repairApproval留原职责。 | T/unit/attribution/review.test.js:83“492结论链”；T/integration/attribution/repair-flow.test.js:132/:157/:177/:212；source-preference、sup-13-restart-snapshot等原门面消费者不改import。 |
| 126/127/469/1010、272/274/277/278/282及退出109、异常1104 | 不拆项保留原生命周期；L123—127登记既有inflight/BOUND/error缓冲，无新增行为。 | ArtistPanel.vue:489—505、TasksPage.vue:206—262、http.js:95/:138—143、scroll-visibility.js:89—94、error-report.js:28—33为实际证据锚点；原相关单测/集成继续由施工gate覆盖。 |

m2-seq-table.md的25个ID为 **2/5/6/14/15/17/18/19/20/21/22/24/25/32/36/38/41/42/43/47/48/51/57/75/1040**。本方案不重判这些行，也不删改“partial的缺段＋去向”；整改触及的几何、定位、主题和内部读取均有上表承接，其他负向枚举仍保留。原表13 in/12 partial不被当作本轮产品验收终态。

## §6 观察全量复核

“已修”指当前方案已明确修法/归属，不等于源码已施工。每条均回当前正文；既往审核结论不充当本轮证据。

### §6.1 O-01—O-15

| 编号 | 判定 | 本轮依据 |
|---|---|---|
| O-01 键集冻结 | 已修 | L164—202三表与实际读取配对，见§3.2。 |
| O-02 错误census/旧行号 | 已修 | L19删除“41文件无差异”；原缺口关闭，后续M4漂移归W-08。 |
| O-03 flows的id理由 | 已修 | L118/L637明确格式相同，保留理由改为真实HTTP查询面；login:167/:263证实。 |
| O-04 proxy余量/在途 | 已修 | L117/L141标+4选择、无proxy生产线路和close等待语义，端口数量小于cap；不改出网协议。 |
| O-05 离栏另造模块 | 已修 | L99/L633明确不造leave-timer，实际DOM/浮层守卫见ArtistPanel:497—505。 |
| O-06 回退命名/再导出 | 已修 | L532—548统一rename-undo并禁止旧文件再导出，同一错误信号迁出。 |
| O-07 extends子条 | 已修 | L110/L751指组合优先，不把状态条款当继承依据，不新增继承关系。 |
| O-08 装配边数量 | 已修 | L86/L435—437确为3条；当前调用方迁移归W-08，数量仍3。 |
| O-09 多余data-value | 已修 | L407只读既有模式选中类，不新增该属性。 |
| O-10 错节号 | 已修 | L388指§5契约登记，不再指不存在的§2.4替换表。 |
| O-11 双标签 | 已修 | L128/L129分别唯一B/B′，已与§1.1/§4复点。 |
| O-12 写点/导出计数 | 已修 | L265—285的17写点与7导出全覆盖，list.push/splice整体迁移。 |
| O-13 clearIntent计数 | 已修 | L101的7点与当前同一清理函数调用链相符，只是整体行号后移。 |
| O-14 toast锚点 | 已修 | L608—616的9方法和当前ResultsPage:255—314一致，创建/清理随迁。 |
| O-15 dashboard-shell路径 | 已修 | L82/L671给T/e2e/dashboard/dashboard-shell.spec.js全路径。 |

### §6.2 W-01—W-08

| 编号 | 判定 | 本轮依据 |
|---|---|---|
| W-01 P3先拆后改 | 可接受 | L649同批两项；按L622—624先移toast、再按方法名改setter即可，不以旧行号保结构。 |
| W-02 A与登记边界 | 可接受 | L42/L666明确A的随案状态登记与P0的16条施工补账分开，不漏登记也不双计。 |
| W-03 两阶段体积 | 可接受 | L627先14.5KB、L291完成setter后13.9KB，阶段不同而非两份终态。 |
| W-04 主题初态 | 已修 | L414—417读aria、不符才点、poll目标；真实按钮与持久化链存在。 |
| W-05 readView类型 | 已修 | L357—365版本/页码Number、viewId字符串、items计数；精确投影不带多余键。 |
| W-06 api头注 | 已修 | L634登记头注适用范围差，不据此重构全仓请求；api.js:5现为“B02前端唯一”，当前组件字面量请求确存在。 |
| W-07 拆后头注 | 已修 | L519明确与import删除同批改review:9—10为undo归属，不留旧调用说明。 |
| W-08 计数/定位及快照时点 | 仍挂 | 当前main:310/:323、store:getResultsUi:257、WaterfallPage:191/:277等已漂移；3工厂装配在domain.js，routes旧归属不再真实；waterfall.spec:279—280已含open，L401仍用M2“无open”说明，但L402“断言不变”应保留当前open集合；L546“2个测试文件提名UndoFailure”当前实为3个（另有rollback-unique），仍无符号import，零测试改动结论未变。均为归属/引用精度，不能据此恢复旧接线、删除现行open或改变产品。 |

### §6.3 N-01—N-04及R2-O1—O3

| 编号 | 判定 | 本轮依据 |
|---|---|---|
| N-01 authorization槽 | 已修 | L153/L204—208明列新增槽与5读方，L480—482有构造序，源码调用时机已核。 |
| N-02 新登记载体 | 已修 | L427/L440/L666以本方案承载增量、不改过审原件，登记与施工分账。 |
| N-03 不拆理由绝对化 | 可接受 | L100/L101/L104关于“拆必两份”的论断不具普适性；本审按具体页面生命周期、共享输入及既有分层判不拆，不把该措辞立成禁止函数注入的新规则。 |
| N-04 深度恢复 | 已修 | L124/L149明确恢复d，S/db.js:39一致，不要求改为归零。 |
| R2-O1 strictMode第三态 | 可接受 | store.strict初始''，但helper的两个精确快照在paging:241已选择lenient后使用；不为无人消费的初态增分支。 |
| R2-O2 helper执行上下文 | 仍挂 | L368称浏览器侧helper，表中waitForFunction消费者须在相应页面回调内定义/取得函数，不能直接捕获Node闭包。可在既有回调内落码，方案未强制错误注入方式，不构成结构缺失。 |
| R2-O3 总结详略 | 可接受 | setter权威实现在L224—231，§8的L788说明删除校验；无需每个总结再抄同一函数。 |

以上30项重新处置仍为：已修22、可接受6、仍挂2。

### §6.4 一审r4-O1—O6及增量r3观察

| 编号 | 判定 | 本轮依据与是否影响功能/结构 |
|---|---|---|
| r4-O1／二审增量r3 R3-O1 | 仍挂 | L316的90ms等待不能保证含首值轮询/第二次往返的实测δ<150；例如首值被测试端观察到晚70ms，再等90ms、往返5ms，δ=165使正确产品也红。L331—332核的是实测值，越界不能假绿；施工时序余量观察，不改产品窗口、不放宽现有断言。只计一次。 |
| r4-O2 下界余量措辞 | 仍挂 | L827把多等10ms说成给渲染“留余量”不准确，真正紧的是上界；权威断言仍是L331—333的实测区间。属理由措辞，不改变可执行判据。 |
| r4-O3 行号口径 | 可接受，并W-08 | 使用v3行号描述历史差异可以；一审称“多1行且0字节”不是证明。本审独立算文首+1、旧1行扩成18行+17、§9追加56，合计74，与867−793一致；后段恰+18。按内容锚点定位，不另计一个引用观察。 |
| r4-O4 首次off覆盖边界 | 可接受 | 原测试只取首次off，上界不能穷尽“瞬亮即灭/先灭再亮”等一切错误实现。但当前KPI实现:99—103确有150ms首timer且方案不改它；本轮已恢复原“不重启”的区分力，没有引入这些错误。保留此覆盖边界，不因假设的其他坏实现新增本方案规则。 |
| r4-O5 trace跨回调传递 | 可接受 | L316由测试端串行等待，on/assign2/off需在同一浏览器时钟记录后返回trace；可在既有用例内实现，不要求新产品公开面、模块单例或新文件。属施工细节，未规定不可执行方式。 |
| r4-O6 摘要/注释版本 | 仍挂 | L10仍写待一审、L774只总结v2/v3，五项实际在L861—865（§9.5而非派单简写§9.4）；旧spec:131的80+150注释在改为90ms触发时也应同批对齐。历史摘要/引用与注释精度不改权威实现，不升阻断。 |

36个编号合计：**已修22、可接受9、仍挂5**。r4-O3与W-08合并后，当前独立观察 **13**。W-08的M4归属变化没有导致原函数/消费者消失；R2-O2及r4-O5均有既有用例内的直接落法；r4-O1超区间会红、不会让原坏实现过关。因此仍挂项不构成功能缺漏或结构性缺失，**不升阻断**。

## §7 五项逐条表态

| 最高要求 | 终局方案结论 | 与方案表态及实际改法的对应 |
|---|---|---|
| 1 功能完整 | 通过 | 45项均有归属/落点/改法或不改理由；§5逐组追到现有证据入口，17写点/13替换及S-04反证完整。L742—745明确施工后补运行证据，L861的“通过”只能读作方案推导，不能当已执行测试。 |
| 2 模块化 | 通过 | L749—753的5职责与§4拆分边界一致；依赖接口、函数注入/组合，无新增继承关系；14行登记覆盖13项，authorization槽无遗漏，新模块级可变状态0。预拆体积及当前代码体积均未见超20000B。 |
| 3 禁止补丁套补丁 | 通过 | L757—759落到唯一SELECT、唯一repairExecuted、唯一UndoFailure/undoMoves、唯一launcher常量与唯一toast计时器；删除旧体，不再导出兼容，不为旧定位恢复旧装配。 |
| 4 禁止不存在的判定/校验 | 通过 | L763—766删除无调用方setter、data-value等面；新7setter/5属性/队列均有实际消费者，setter不重复输入校验；不制造authorization未赋值回退、pending虚构HTTP面或第三态helper义务。 |
| 5 良好修改空间 | 通过 | L770—772及L865对应按功能拆分、返回面稳定、数据单持有；不把只改一行的解析/离栏逻辑另造模块。N-03的绝对措辞不作为施工判据。 |

本轮是**全量终局闸PASS**：上述指纹v4的方案可以交施工，按账逐项启动整改。13条观察随施工按实际符号/断言对齐，不要求修改旧证据或重开已闭合业务义务；本结论不等于产品整改完成、单批gate通过或G行终态验收。

## §8 指纹实算与收尾自检

### §8.1 对象实算

读取均用UTF8 Get-Content/Select-String、rg、Get-Item/Get-FileHash；未运行产品/测试代码。首次批量读文的PowerShell单范围数组参数错误及一个通配检索错误已换定点读法完成；不存在据读失败猜结论的条目。

| 对象 | 字节／行数 | SHA-256 |
|---|---|---|
| 被审方案v4 | 100557／867 | `a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201` |
| 唯一登记账legacy-audit.md | 33455／174 | `69271a1f5000fc009c348edc65f7298025ef37d37e01768f8b754d848b979e5c` |
| 一审增量r4报告 | 20299 | `3562cd692d72030a5b5ac206a0360cdac0fdc8b3477b3bdd6d9dbb47de4aa9ed` |
| 二审增量r2报告 | 25414 | `4a1e8468c09dadac0c502907a48367a077d4b25e986b12461620279ab9488566` |
| 二审增量r3报告 | 15060 | `9310c435bcb315edb849be29ec252a6a8f73af37c1600d95ca5e942848dae5a7` |
| m2-seq-table.md | 13224 | `14d672c75939782abacb69c1ddd11e596b4af9f497514ab0b4161390a893f61a` |

审读方案指纹与派单一致。登记账冻结清单仍为其L13记载的 `1cf334d5a7709dea3ca6ec42acb520fb52e0d986861df3a5820001cddff46f7b`，不把当前M4工作区冒充冻结快照；当前读取只用于核对实际改法与消费面。

写前实际 `TARGET_EXISTS=False`。在会话内存保存441个src/tests文件及12个相关规范/方案/登记/上游报告/seq表的字节/SHA，共453对象；不落临时文件。代码后缀按项目钩子集合，422个代码文件 `>20000B=0`；两个大JSON数据文件不属于代码上限后缀，未用它们制造虚假体积阻断。

写后对比时，450个对象字节/SHA不变；3个并行变动为 `W/shell/SettingsDialog.vue`、`W/waterfall/preview-model.js`、`T/unit/waterfall/preview-model.test.js`，无新增/缺失。被审方案、登记账、全部上游报告及本案直接拟改的文件在该次比对均未变。已重读设置面：日志仍在 `:9/:124—126`，主题仍只在顶栏；新增预览键位行 `:68—70` 属M4延伸，不改变本方案的ensureTheme入口。预览模块的变动不在本方案迁移/属性改造面，不据此代审M4或给v4增加新整改项；不声称工作区全程冻结不变。

### §8.2 收尾自检

1. 登记账45项按原顺序全部列出，18/12/2/13齐全；42通过、3观察、0阻断。
2. 档位15/1/12/4/4/4/5及P0—P5、随批、不改全部按编号核对；无重复、无漏项。
3. 状态14行、键集3表、§3.1—3.10、5个新文件职责/依赖/预算均有独立读取；S-01—S-04未借前轮PASS代判。
4. 观察36个编号逐条处置，当前独立13条；没有把同源时序/行号观察再计阻断。
5. 仅写本报告；方案、登记账、上游报告、源码、测试、原件均未由本轮修改；未跑测试、构建、校验器或提交。
6. 写后453对象比对结果见上段；候选SHA仍与派单一致。结构实查：8个主节、45个登记表行、O/W/N/R2/r4观察各15/8/4/3/6行、首末行PASS/13均齐全；M2的25个ID已直接从原表复点，无待填项。
7. 本轮为全量终局闸。PASS即可交施工；若后续候选内容变化产生FAIL，按本次派单的链型整改→一审增量→二审增量→二审全量，不把本轮PASS挪用于不同指纹。

结论：**LCRM_PLAN_SECOND_REVIEW_FULL: PASS/13**（阻断0；上述指纹v4方案可交施工，未声称已落码或测试通过）。
