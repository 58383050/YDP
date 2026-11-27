# B05 M5 方案二审全量 r7（终局闸）

候选实测129132 B／680行／SHA-256 `9ac815aef4f4c45a0b03a33200de3ed800893be1384356d61c6f49484ac7b5fc`，符合本轮指定对象。按AGENTS.md五项要求、30seq／62义务段与现行源码独立全量重判，不沿用历史“已核”结论。**总判FAIL/2：常规全轮发布旁路重扫前提（F01），execution错绑新开轮而非实际复用任务轮（F02）；另有4项非阻断观察。**指定C→E→H失败反例局部已被挡住，但未覆盖所有真实调用路径。仅写本报告，不运行构建／测试／提交，不改方案。

## 指纹、范围与核证口径

两种正文切法均不含末行自身：含末行前导CRLF＝129016 B／679行／`892ad0e53478dd906dd3eea2d2bafdfd7ceeb753f8833b8d07c0e27bb2a82314`；再去掉末尾0D0A两字节＝129014 B／678行／`c6a96f3e639903a376b5b8f08f44148613c4d9f72804c04f0b3cd87843293ac7`。末行采用第二种切法，三值吻合。无BOM，CRLF=680、bare LF=0，除TAB／CR／LF外C0=0、BEL=0、U+FFFD=0。无r6副本，不虚构逐行diff；通过现存契约、签名、状态、调用链、验收及表格不变量检查内容完整性。

## 逐seq核对

| seq | 判定 | 原义务／方案文件:行／证据形态与未交付去向 |
|---|---|---|
| 124 | 不涉及理由成立 | G-CAND-131三段针对V5旧核心交接；方案:11、:607未引入旧工程来源。本轮`git grep -n V5 -- src tests`无匹配；不把排除V5误作重读／迁入旧工程授权。 |
| 125 | 不涉及理由成立 | G-CAND-132三段为历史源码交接；方案:12、:608不伪造本M迁移交付；`rg --files sources`实得SOURCE_RECORD.json与唯一冻结user.js，新工程不承担原项目RAR交接改写。 |
| 675 | 契约通过 | GM-015两段；方案:13、:119、:274—286将成员、peer及settled按画师隔离；:609跨artist不合簇，:618真实共享轮反证比较器不收a×b。 |
| 676 | 契约通过 | GM-031两段；方案:118—130按页身份构连续簇块，:203—244逐组及完成物化，:251—258真实view只读完成轮；:610含PID页拆分、全复用、演进、交错完整簇及同刻完成序。 |
| 677 | 契约通过 | GM-032两段；方案:15与:611明确默认展开，无额外展开控件；簇直接出成员卡，具名e2e承载验收。 |
| 678 | 契约通过 | GM-033两段；方案:122—130、:263、:612按qualified_new的权威展示来源日期定位，旧O=200不得拖动新N=100；admission已完成配对仍由本轮完成物化写O/N簇。 |
| 679 | 契约通过 | GM-034两段；方案:125与:613对合格新页取最新日期，旧端点不混作新页；真实view块落点具名断言。 |
| 680 | 负向契约通过 | GM-070两段；方案:18、:614枚举无拆／合簇端点、控件与事件，合法自动并簇仍保留，检索只定位不解析散文。 |
| 681 | 负向段通过／正向欠账 | GM-085两段；方案:106—115、:408、:556、:581、:598、:615比较器显式注入无缺省，不增阈值；沿用算法无允许来源具名函数，去向为:594唯一receipts缺口，未冒充已交付。 |
| 682 | 负向契约通过 | GM-136两段；方案:20、:616默认展开且无组别角标／徽标／专门字段，与677共用出卡行为，不造冗余UI。 |
| 683 | 不通过：F01／F02 | GM-300两段；方案:21、:388—425、:617进入即启动、跨平台／页内必配及H失败路径有真实链验收；但常规全轮guard通过可绕过origin=C的queued前提，且ensureTask复用时execution错绑新开轮，均可提前迁移并发布S，未满足“不跳过GM-324”。封面@B06、比较器缺口各有去向，不抵销门槛错误。 |
| 684 | 完成契约受F01影响 | GM-301两段；方案:165—244、:618明确本画师冻结轮task／残留与页对终态同判，三态零作品等具名验收齐；但F01路径提前清空C残留后，:179—187输入也会误认为C/A已settle，E尚queued仍可能complete；同根不另计阻断。@B08与真实分组缺口保留。 |
| 685 | 配对清单段通过／执行欠账 | GM-302两段；方案:140—154、:395—400、:619由necessaryPairs／normalizePair同一实现供admission与runner，旧旧completed复用、页内新新与跨平台新旧均必配；真实比值按:584、:598登记。 |
| 686 | 资源契约通过／执行待提供方 | GM-303两段；方案:431—442、:620沿既有portPool背景档、公平提升、对间setImmediate及真实HTTP竞争验收，不建第二调度器；封面／比较器的真实后台执行按:585及@B06挂账。 |
| 687 | 恢复合同有承载，关联供货受F02阻断 | GM-304两段；方案:199—246、:417—420、:621从017持久轮恢复并复用completed配对、settle后幂等扩员，零pending仍物化；四入口同一前提且执行轮关系持久。但F02错绑也会持久恢复，F01常规路径亦须闭合；pending真实重算按:586欠账。 |
| 688 | 重排契约成立／入流受F01阻断 | GM-319两段；方案:131—163、:228—237、:469—470、:622对同一最终成员分别用已生效簇／最终簇求两份全序，普通新增同序false、真实置换true，不因group移动旧卡；失败消费不先登记。原义务同时要求新作遵守GM-324/325，F01未满足，不重复计数。 |
| 689 | 信号与消费契约成立／整链受F01影响 | GM-320两段；方案:87—91、:378—380、:467—472、:623仅一个complete事实与(artistId,roundId)消费身份；相邻轮及重读不重复通知，不以partial_released当完成。提前settle的同根风险按F01；@B08与真实值欠账明确。 |
| 751 | 契约通过 | GM-013两段；方案:294—309、:335—346、:624按同平台来源日期／持久marker判已看，不自动写标记；GET／筛选不写dpy_marker有具名断言。 |
| 752 | 确认／展开契约通过，账号事实欠账 | GM-040两段；方案:351—365、:379、:625真实右键POST只交锚点，服务端listSelection→listAccounts按画师／平台展开，滚动不提交；逐账号真实成功条件按:589、:599缺口登记。 |
| 753 | 独立处理契约通过，账号事实欠账 | GM-045两段；方案:329—334、:364—365、:626各target独立，成功保留、失败重新右键新请求，不全体回滚；:30明列逐账号事实缺口，传播表索引问题单列观察。 |
| 754 | 契约通过 | GM-046两段；方案:352、:379、:477、:627必须用户确认，未确认400且不写marker，无撤销凭据与额外撤销端点，HTTP及e2e各有具名断言。 |
| 755 | 接缝段契约通过 | GM-092两段；方案:287—289、:335—338、:628边界可读、可进入view筛选，B04补扫入流用唯一receipts三列登记引用；不擅改既有candidate／补扫判定，不把读取标记当作重做补扫本体。 |
| 756 | 契约通过 | GM-093两段；方案:294—309、:629合格recovery分别突破两下载谓词及历史边界，未补回作品不突破；上游硬准入仍唯一，尺寸不合格不得进入发布集合，真实HTTP正反断言齐。 |
| 757 | 契约通过 | GM-121两段；方案:379、:630成功mark不触发refresh／即时删卡，当前items与页码不变；边界下次GET／刷新才生效。 |
| 758 | 契约通过 | GM-122两段；方案:323—334、:369—372、:631只续running target，不另建计算；marker与completed同事务，收尾中断无单边生效窗口；被较新请求取代者恢复时同判拒绝。 |
| 759 | 契约通过 | GM-123两段；方案:327—334、:367—372、:632提交即写target，请求按(artist,platform)最大computation_id判最新，完成判定／marker生效／终态同事务；C1{A/P,B/P}晚完成不覆盖C2{A/P}，恢复同判。 |
| 760 | 契约通过 | GM-184两段；方案:361、:486—487、:633同画师同平台多账号一个target与UNIQUE marker，同键重写覆盖一套生效要求，不为账号复制标记。 |
| 761 | 门槛契约通过／提供方欠账 | GM-185两段；方案:325—348、:363—364、:590、:634名单只取listAccounts，逐账号成功只取必注入accountBoundaryOf；一账号失败不completed、不写marker，真实条件提供方按:599挂账，不以账号存在充成功。 |
| 1041 | 通知合同成立，受F01完成输入约束 | G14一段；方案:39、:464—472、:635随688／689同一事实及消费身份，不独立重排弹窗；右侧固定通知栏渲染@B08，真实簇结果欠账显式保留。 |
| 1068 | 保位／通知合同成立，受F01完成输入约束 | RUN-02三段；方案:40、:215—244、:469—472、:636普通更新保位，真完成且reordered才不保位；部分发布不充整轮完成。全链仍不能绕过F01提前settle，渲染@B08。 |

## 逐节与协议核对

**指定H反例的局部闭合**：`artifacts/B05/m5-plan.md:419`明确在openRescanRound后、ensureTask前由唯一bindRescanExecutionRound追加(E,H)，查询对同一队列项取origin=C或execution=H。E在running／failed_retryable／恢复queued时，H入口1与启动入口4均得executionPending=true，partialReleaseEligible=false，不执行画师域mark／apply，H/S仍candidate；H2重试保留H1/H2关联，origin=NULL也能凭execution保护H。此判断是从本轮合同与现行engine.js:213—219逐符号推演，未继承旧结论，也未运行测试。

**但整条发布协议仍有阻断F01**：常规afterTask全轮guard通过时，:415、:420、:509—510明定沿用原全轮mark／apply行为；现行guard只读crawl_task，不读排队历史重扫。origin=C的E尚queued而C任务刚done即可绕过四入口共享前提，详见后文。局部H反例被挡住，不等于全路径闭合。

**实际执行身份另有F02**：:419、:509在ensureTask前把新开的H记作execution，而scheduler.js:55—57可返回旧活动任务；顺序重试可使新E实际执行旧H1，关联却记新H3。错误关系即使持久、幂等、唯一写入，恢复后仍错误；详见F02。

| 全量核项 | 方案文件:行 | 独立结论／核证 |
|---|---|---|
| §1原义务／范围 | `artifacts/B05/m5-plan.md:9`—40、:605—636 | 范围30行、验收30行，均精确等于124、125、675—689、751—761、1041、1068，无重号／缺号。直接读取02原件对应JSON条目，将choice／topic／rule或title／rule／refs按义务原表段界核对：30条正文逐字匹配、0不符，总62段；逐seq判断如前表。未把30总数代替逐段语义审。 |
| 归属／欠账及依赖顺序 | `artifacts/B05/m5-plan.md:19`—40、:550—600 | 比较器不是B06，封面@B06、文案@B08、按账号成功事实无提供方各自有去向；:568—573提供方未就位不装配执行、替身不进生产。681负向与注入缝、685清单、686资源边界等分段不伪称真实算法。BATCH_PLAN.md:210—219要求施工时有实际本批生产承载才记待依赖，此处只审计划归属，不能凭计划改fill终态。索引／提供方措辞问题列观察。 |
| 身份三态与早轮复用 | `artifacts/B05/m5-plan.md:165`—202、:618、:650 | 010_crawl.sql:21—33任务行id为登记序、round_id为既有外键；startup.js:11—19先复用未关增量轮、再ensureTask及恢复，故C1创建早而T_new登记晚时应取T_new→C1；不取MAX(round_id)／最新running。C2关闭后任务仍在，取最新任务仍得C2；candidate零发布及queued／running／首抛失败零作品均保留同一任务身份。只有从无任务行才null，空范围可正常完成。:618所有阶段均具名从真实startup/scheduler/engine→GET→runner进入。 |
| settle／画师维度 | `artifacts/B05/m5-plan.md:179`—190、:215—244、:274—286、:618 | 同一冻结抓取轮内本画师task未定及candidate／gate_pending残留，加本相似轮页对终态共同决定完成；别的画师失败、无关旧轮残留不串入。扩员和admission供货按crawl_work.artist_id过滤，成员及簇返回字段足以排除别画师页，a×b不送比较器有真实消费端反证。closeIfIdle仍按全轮task／pending，partial_released作为已发布事实不永久卡完成。F01提前清空C残留后也可使此输入过早settle，需随发布根因修复。 |
| 簇物化／全复用／演进 | `artifacts/B05/m5-plan.md:58`—91、:118—154、:203—244、:610—613、:621 | 每对落账后buildClusters→整体替换本roundId簇行；完成时无论零pending、admission已completed或恢复全复用都再物化最终成员，不靠预填旧簇。输入含本轮事实与成员内历史旧旧completed；A×B→B×C收敛为A/B/C，旧簇身份被新合并簇替换。扩员与建轮共ensureRoundPages，页身份／qualified_new单一来源；无合格新图仍连续不被旧图时间拖动。 |
| 并存轮全流输出 | `artifacts/B05/m5-plan.md:219`—244、:251—267、:610、:652—653 | S1先冻O/X等N1失败，独立S2先完成O/N2；N1成功后S1扩全画师已发布集得到O/X/N1/N2，必要对跨轮复用汇入，物化完整O/N1/N2、定位max(30,40)=40；view取后来完成的S1。completedSeq由completeRound唯一持久写，解决同刻completedAt及先建后完成，不以建轮序选完成轮，也不前端拼多轮簇；重启／较早轮startup复用变体仍在:610。 |
| 实际重排／通知 | `artifacts/B05/m5-plan.md:131`—163、:228—237、:464—472、:622—623 | 同一orderOf对同一最终成员，before取当前生效完成轮簇、after取本轮最终簇；普通新增同序false只完成、真实[O,X,N]→[X,O,N]true才重排回顶。按事件artistId／roundId查不可变事实，只有真实刷新提交成功才登记去重；GET失败／刷新失败／未提交均不先消费。普通后台更新保位，group不动旧卡，文案渲染@B08。摘要未同步列O1。 |
| 发布前admission与资源 | `artifacts/B05/m5-plan.md:388`—408、:411—425、:431—442、:617、:619—620 | source只解析事实，peer跨平台同画师全集；新页对每张旧页、新页互配及同work p0×p1同源necessaryPairs，EXEC逐对复用落账。异常重抛沿既有failed_retryable重试，先回执后发布，首调releaseSet为空。网络只走同一池background、每对setImmediate真实让位；现有port-pool.js:181—186预览／下载／背景及下载公平提升吻合。没有第二调度器。 |
| 四推进入口与共享轮收敛 | `artifacts/B05/m5-plan.md:413`—423、:510—511、:617 | 失败、afterTask guard失败、队列done、启动恢复均明定共用partialReleaseEligible；画师过滤落在mark／apply同一原职责，A推进不转B、B前提解除由B自身收尾或队列done推进。共享R中A失败、Bqueued重扫、H全复用不复制候选、两种收尾交错及入口1—4均在验收族。该四入口合同没有各抄第二前提，**但正确绑定前提被F02破坏，四入口之外的全轮路径被F01漏掉**。 |
| done未推进恢复窗口 | `artifacts/B05/m5-plan.md:417`—420、:511、:521、:569、:617 | main具名startup.register→recoverPartialRelease→SIM／DPY resume，从未关轮candidate按(round_id,artist_id)重求同一前提，无映射缓存／定时器；queue.js:18—22与scheduler.js:130—133不重放done，故此单次启动读面能拾取done／advance之间窗口。队列done及task done两窗、较晚Q存在但b仍在原R的四条重启断言均在；读面不重放done、不以A成功作B前置。该入口对F02错关联不会自愈。 |
| DPY协议及日期来源 | `artifacts/B05/m5-plan.md:294`—372、:379、:624—634 | UI只交确认锚点，服务端取勾选集及账号、按画师／平台target；页日期来自权威work_source同平台行，不落第二套日期、不跨平台混比。请求提交即持久，latest按target键派生，settleTarget事务内判最新＋全账号＋marker／completed同提交，恢复同判据。原件G-CAND-119括注支持严格／宽松同序映射；现有filter两谓词差异保留。账号提供方缺口不以first_full_done等既有列擅自填成功。 |
| §3状态与§4职责 | `artifacts/B05/m5-plan.md:482`—545 | 017／018持久状态、019双关联、事件监听器及组件去重生命周期均有登记，engine／gates／repository职责、回执写方及唯一发布器仍具名；新增binding属于原crawl repository持久关系，未新增修补模块。逐文件职责、近20KB文件预拆边界及独立测试职责都在，结构判断见后表。 |
| §6验收可运行形态 | `artifacts/B05/m5-plan.md:603`—636 | 各seq有命令、具名用例或可枚举缺席断言；603明确替身只证接口编排。683族保留进入即启动、接缝、页内新新、逐对失败、跨平台、少数失败先发、无关旧轮、共享轮四入口、四条重启与完成闸，新增C→E→H失败＋恢复零迁移／零发布及结束后同apply发布。684族保留三态零作品、candidate零发布、closed后GET、早轮复用、空范围、画师隔离。**未覆盖F01常规guard通过仍有重扫，以及F02 ensureTask复用旧轮**；不能靠“新增用例名存在”判生产全路径闭合。 |
| §7选择／§8自证 | `artifacts/B05/m5-plan.md:639`—675 | 实测16选择行，取法／理由／替代项均有，匹配672（662是功能自证行，并非计数行）；两关联也标选择。658后五项自证逐项连到改法，非只有总括，但662“满足”被F01／F02反证。未发现另一项具反例的未标业务取舍；本轮不以历史架构PASS替代当前接口核对。675正文切法可复现680三值，前指载体滞后列O4。 |
| 删除／改写完整性及文本卫生 | `artifacts/B05/m5-plan.md:5`、:42、:480、:492、:546、:601、:637、:658 | 八个二级节连续，14围栏闭合；范围、接口面、状态、职责、依赖、欠账、验收、选择、自证表逐行列数均与表头一致，30seq与具名变体无缺号，关键签名—调用—登记—验收仍能对应。U+FFFD=0，C0／BEL=0、无bare LF及尾随空格／TAB；614／615正则已拆为无内嵌竖线的命令，验收30物理行未拆断。无旧副本只限制逐字diff，不独立立阻断，亦未据整改自述免查其它内容。 |

所有“契约成立”均指本次方案审核；本席实际执行的是只读文件／元数据核证及源码路径推演，未把尚待施工的用例说成已运行通过。

## 五项最高要求

五项须同时成立。本轮第1项不通过，第3项的统一前提覆盖也未闭合（与F01同根，不另增阻断）；其余结构子条没有仅凭推测新增FAIL。独立判断如下：

| 要求／子条 | 方案文件:行及现有事实 | 判断 |
|---|---|---|
| 1 功能完整 | `artifacts/B05/m5-plan.md:9`—40、:165—244、:413—425、:573—636 | 30seq／62段的落点、验收形态及欠账归属齐，否定项不伪造生产调用，比较器／账号条件无来源者明确不交付执行段；不在单M重判536＋19行终态。但常规路径漏前提（F01）、实际执行身份错绑（F02）均使门槛实质错误，故功能FAIL；684／688／689等同链受影响不重复计数。 |
| 2 接口依赖 | `artifacts/B05/m5-plan.md:93`—115、:157—190、:251—286、:351、:388—411、:515—521 | runner、admission、DPY通过签名与组合根注入；view只读similarity／markers，不读017／018内部状态，runner不反向深import WF实现；Crawl新增读面和写面在其repository接口。现有createRoutes→createWaterfallDomain、identity.listAccounts／listSelection与职责匹配。F02是未正确消费ensureTask返回身份的具体错误，不能因接口具名便忽略；未另见深引用／内部字段写入设计。 |
| 2 单一职责 | `artifacts/B05/m5-plan.md:494`—541 | cluster／pairing纯规则、EXEC执行落账、RUN编排、repository持久、ADMIT只完成发布前检索，DPY marker／computation／repository／routes分层。gates保留发布职责，engine只在既有事件点编排并生产execution关系，恢复复用同一内核，未新增修补文件。port_observation拆出是实际表功能边界，不是任意截断。 |
| 2 组合优先 | `artifacts/B05/m5-plan.md:48`、:112、:157、:315、:351、:388、:521、:663 | 新代码契约均函数工厂＋函数注入／事件／组合根，无新增extends设计；复用唯一EXEC、现有portPool／scheduler与刷新链。领域测试均可离开UI，不以UI继承封装代替领域逻辑。施工仍需核新代码实际导入与调用面，本报告不预支施工PASS。 |
| 2 状态纪律 | `artifacts/B05/m5-plan.md:482`—491、:508—512 | 017轮／成员／配对／簇、018请求／target／账号／marker、019的origin及execution均登记唯一写方与生命周期；监听集合登记，完成去重为组件实例态，pending及latest查询派生不另存缓存。只认store.js／panel-stream.js既有豁免，未借豁免增新持有者。execution表没有复制队列状态，只有追加关系；错误绑定归F02，不等于新增第二状态机。 |
| 2 单文件20 KB | `artifacts/B05/m5-plan.md:508`—545、:656 | 本轮按规定12种代码扩展名只读扫描src/tests，实际`CODE_GT_20000_COUNT=0`；crawl/repository.js=19819、WaterfallPage.vue=19452、waterfall.spec.js=19992、view.test.js=19732 B。追加查询／bind前按port_observation功能同批预拆，宿主按确认／订阅拆，临界spec不追加；新增019只是小型DDL及职责限定，不能借SQL迁移给原repository突破阈值。已读钩子LIMIT=20000及禁压缩／生成绕过原话，未执行提交／钩子。 |
| 3 禁止补丁套补丁 | `artifacts/B05/m5-plan.md:138`—154、:203—244、:413—421、:510、:664 | 必要对单点PAIR、逐对单点EXEC、簇单点buildClusters＋017写面、完成单点completeRound、DPY生效单点settleTarget、发布仍只有applySimilarity。**但新增前提只约束四推进入口，常规全轮分支仍走不同覆盖面的旧条件，形成F01所示前提旁路，因此本项不能无条件判满足。**没有第二发布器本身并不能证明所有调用方都遵守同一门槛；整改应归同一原职责，不能再加补洞层。 |
| 4 禁止给不存在的东西加判定 | `artifacts/B05/m5-plan.md:62`—82、:274—286、:319—348、:378—380、:408、:448—478、:573、:614—616 | 簇、边界、getMarker／listMarkers及查询均有声明消费方；binding有真实executeRescanEntry调用意图，不是为未来预留公开面。比较器／factsOf／accountBoundaryOf必注入，无默认no_match，不为无生产来源造伪链；无手动重跑／拆合簇／阈值／撤销。筛选不重复上游尺寸准入，日期不回退created_at／本地时间，缺失授权不靠邻近规则擅补。 |
| 5 良好修改空间 | `artifacts/B05/m5-plan.md:58`—61、:118—154、:219—244、:259—309、:327—372、:419、:488、:651、:666 | 页身份、资格、规范化、必要对、日期、最新DPY决定及完成身份各自单点，无新增work.source／排序时间缓存、无前端多轮簇合成。origin与execution是两个不可互推的关系事实，解释见下，不因分列而判重复；F02需修正生产身份而非复制关系／状态，F01需让原发布消费者共用前提，不能扩散成新状态机。 |

**双关联是否重复表示的独立判断**：origin记录“提交重扫时关联哪轮”，1个队列项至多1个值、无任务可NULL、queued尚无H时已存在；execution记录“该项的执行尝试实际归哪轮”，是追加的一对多历史，H1／H2可不同。只存execution无法保护queued时的C，只存origin无法保护执行中的H，覆盖origin又丢失提交事实。019旧表原本只有artist/status/时点（010_crawl.sql:63—69），无法从这些字段推导E↔执行任务关系。即便物理合成一张带角色列的关系表，仍须保留这两种语义和不同基数，不能把二者当同一事实消去。两者的状态唯一来自rescan_queue.status，新表没有“正在／完成”等第二套状态；不另立第5项阻断。但只有记录真实执行任务的轮，才能成立该论证，故F02必须闭合。

**同一查询的真值核对**：以成功候选存在为前提，q.artist必须匹配、q.status必须queued/running/failed_retryable，且origin或execution命中本轮才阻塞；origin=C零execution仍阻塞C，execution=H／H2仍阻塞相应轮，origin=NULL仍能保护H，异画师／done／origin和execution均在无关旧轮者不阻塞独立C。四入口按合同均用这个查询和同一partialReleaseEligible，未见四入口各抄判断。F01缺的是常规消费者，F02缺的是正确关系输入，不靠再加第二前提解决。

## 阻断

### F01 — 全轮guard通过的常规发布路径绕过重扫前提，origin=C的queued项仍可被提前放行

**方案位置＋违反项**：`artifacts/B05/m5-plan.md:415`、:418—421、:509—510及:617；违反最高要求1、seq683／GM-300所引用的GM-324门槛，亦与:419“queued零登记仍以origin阻塞C”矛盾。原件`02_现行规则原件_已修正/GM_F04.json#23` GM-324要求含手动历史重扫须扫描完毕后再发布；#24 GM-325也未豁免历史重扫完成前提。关联事实已存在，缺失的是**常规全轮发布消费者对同一关联前提的读取**，不是再补一个轮映射。

**真实可达反例（源码＋方案逐符号推演，未执行测试）**：

1. 画师A的增量轮C仅有本画师任务T_C，真实engine处理合格新页S；让具名比较器在必要S×O计算中可控等待。此时T_C=running、C/S=candidate，尚未有回执。通过真实queue.submit(A)提交全历史重扫E；按:419，唯一enqueueRescan写`E.origin_round_id=C`、E=queued，尚无execution行。增量正在执行，engine.js:198不认领E，因此排队未扫描是合法状态。
2. 释放S×O比较使成功，engine.js:93、:98—108落真实similarityOk回执，:141推进游标，:147将T_C置done。此时C无其它task未定、S仍candidate；E仍queued、origin=C。**正确共同前提应为**hasUnsettledRescanForArtistRound(A,C)=true、partialReleaseEligible=false。
3. 真实engine.js:148进入afterTask。:169仅调`roundHasUnsettledTasks(C)`；repository.js:61—66只数crawl_task中的queued/running/yielding/failed_retryable，T_C已done，E在rescan_queue不被计入，故guard通过。方案:415明确此分支仍按原路径，:420又明确不传artistId的行为不变，于是:170 `markScanComplete(C)`把S转gate_pending并置C settling；:172—173直接`applySimilarity(C)`按成功回执发布S。gates.js:18—22／:30—45的原行为没有读取E、origin或execution关系。
4. 以上发生在任务返回／重扫认领之前，E尚queued、全历史扫描尚未开始，S已经迁移并发布。随后即使重扫正常执行也不能撤回这次提前放行。该路径既不经过入口1（无失败），也不经过入口2（guard未失败），入口3／4来不及补救。若C还与B共享，只需所有C任务均done，同一全轮路径也能发布仍有origin=C重扫前提的B成功候选。

这没有手动mark、预填gate_pending／released或直接调advance；真实任务等待期间提交queue即可到达。不能用GM-326豁免：E正是在C的活动任务期间提交、origin明确等于C，**不是无关旧队列**。也不能在repository.roundHasUnsettledTasks中偷偷把队列并进去解释通过：现行读面只数任务，而方案要求全轮guard和closeIfIdle语义不变。

**核法与修改目标**：在:617增加真实engine＋admission＋gates的“C任务全部done、origin=C历史重扫仍queued／running”变体，覆盖单画师及共享轮；断言**常规guard通过分支**也不得使受阻画师行candidate→gate_pending或发布，E真正完成后才沿同一applySimilarity发布。明确所有发布消费者如何遵守同一重扫前提，同时保留既有task全轮guard及closeIfIdle的原职责；不得另建第二发布器／第二前提、篡改done回未完或只靠新增失败入口测试凑绿。指定C→E→H失败反例本轮已能被execution关联挡住，本条针对其之外仍然可达的全轮消费旁路。

### F02 — execution绑定开轮返回值，未绑定ensureTask实际返回任务的所属轮

**方案位置＋违反项**：`artifacts/B05/m5-plan.md:419`、:488、:509、:512、:651及:617新增H用例；违反最高要求1，seq683的GM-324／325执行范围仍可能漏判。唯一写点／只增不删不等于事实正确：合同把bind放在openRescanRound之后、ensureTask之前，而既有`scheduler.js:55—57`会复用同画师任一active任务，**不保证返回任务的round_id等于刚开的轮**。方案:509又承诺不改此重试／记录处理语义，不能把“每次新开H必定创建T_H”暗作不变量。

**无并发、无手动翻状态的可达反例**：

1. A的旧重扫项E1第一次执行开H1、建T1。T1在首条记录F0的必要相似对失败，T1=failed_retryable；E1也失败。按现有engine.js:203—204自动重试队列，E1再次执行开H2。failed_retryable不属active（repository.js:10、:111—115），故ensureTask真实新建T2→H2。使F0该次成功，T2完成、E1在:219置done，**T1仍留在H1 failed_retryable**。方案的新表只追加(E1,H1)、(E1,H2)，并不修改任务状态，符合本轮合同。
2. 随后的真实`engine.runTasks()`重试T1。来源后来有新页F2、U，F2的必要对持续抛错；进度仍停在首条。engine.js:188—191在retryPass结束前仍将失败任务回queued（:190的回队发生在:191的retryPass判断之前），因此drain返回后T1合法留queued，所属轮仍H1。这里没有手工updateTask、并发调用或新增状态机。
3. 此时E1已经done，真实queue.submit(A)可建新项E2（repository.js:350—354只合并queued／running，done不合并）。最新登记任务仍是较晚创建的T2→H2，故按:419，E2.origin_round_id=H2。H1是full-rescan，T1虽queued也不在countActiveIncrementalTasks内（repository.js:68—72），E2可被真实enqueueRescan认领。
4. E2执行时openRescanRound开H3，按方案先bind(E2,H3)；随后ensureTask发现queued的T1，直接返回T1（scheduler.js:56—57）。engine.js:217实际执行的是**H1的T1**，并非H3新任务。E2的origin=H2、execution={H3}，未记录(E2,H1)；旧E1虽有关联H1，但其status=done，查询排除。
5. 让来源此时返回[S,F2,U]，S对O/F2等peer成功并落回执，F2持续抛错，U未扫。新增失败入口真实调用advancePartialRelease({roundId:H1,artistId:A})。:419查询既排除done的E1，又无法用E2的H2/H3命中H1，结果executionPending=false，允许H1/S迁到gate_pending并发布，而E2仍在执行该未完成全历史扫描。启动恢复读取同一错误关联也不能纠正。

本反例与F01独立：即便已让常规mark／apply统一受前提约束，本例在**失败入口**得到的前提本身就是错的。根因是关联生产者记“刚开之轮”，消费者使用“实际返回任务之轮”，两边不是同一身份；不因两表数量而立阻断。

**核法与修改目标**：经真实enqueueRescan失败／重试→runTasks→再次queue.submit／enqueueRescan进入，保留scheduler.ensureTask真实复用行为，断言绑定事实覆盖`ensureTask`返回的task.round_id，随后失败与恢复两入口均不得迁移／发布S；实际范围扫描完成后再由同一发布器正常发布。契约应以实际执行任务的持久身份生产该关联，保留唯一写点、追加幂等及既有去重／任务生命周期，不为规避反例强制新建任务、恒定返回新轮或另造映射缓存。

## 非阻断观察

### O1 — orderOf摘要与详细参数契约未完全同步

`artifacts/B05/m5-plan.md:103`以“最终簇”概括两份序列，:265仍有clusters缺省说法；:159—163要求runner显式给投影，:228—237及:622又准确区分before生效簇与after最终簇。以具体执行步骤及正反断言可确定正确行为，故为摘要／接口措辞问题，不占阻断。

核法：同步摘要及WF/VIEW参数说明，保留同一最终成员、两份不同投影的orderOf求值；不能因成员新增误报重排，不能删除普通新增false、真置换true及消费失败三分支断言。

### O2 — 欠账传播表对三处范围行的索引不完整

`artifacts/B05/m5-plan.md:30`的753逐账号事实、:39／:40的1041／1068真实簇结果均指§5.1，而:581—590没有这三个seq各自索引。范围行已有缺口与@B08去向，:577—599仍能定位相同算法／账号提供方，验收:626、:635—636存在，因此不判新增无归属义务。

核法：将三处指针精确指向共同缺口，或在传播索引补清承接关系；不新增另一份算法／账号事实载体。施工按BATCH_PLAN.md:216—219逐义务段核实际证据，不能把计划用例直接记已实现。

### O3 — 资源让位依赖行将新增对间让位写成B04既有供货

`artifacts/B05/m5-plan.md:557`列crawl/engine.js及“B04既有”，但本方案:432说B04 scheduler提供的是任务档位／作品边界让位，:437明确SIM执行环新增逐对setImmediate。详细契约及:620竞争断言未丢，排序池也确有既有实现（port-pool.js:181—186），故按提供方／批次表述不齐列观察。

核法：分清既有portPool／scheduler与M5 runner对间让位的职责和交付时点，不能把未落码的setImmediate执行环冒称B04已交付；保留同一池background档及真实HTTP竞争验收。

### O4 — 指纹算法正确，整文件实测载体前指仍是r19

`artifacts/B05/m5-plan.md:675`将整文件实测另指向m5-plan-remediation-r19.md，本轮对象却为整改r20产物。该处是前指载体滞后；本席已独立复算两种切法，:680自报三值及指定整文件三值均吻合，**不立指纹阻断**。

核法：把整文件实测的定位指向当前对象的证据载体，保持现有“排除末行及前导CRLF”的算法与原始字节一致；若因此改候选字节，重算整文件和正文两口径，不手写拼值。

本轮最终为2项阻断、4项观察。未因无r6基线而立阻断；没有编造diff，也未据整改自述将其它段落免审。须按F01、F02分别闭合真实消费路径和实际身份供货，再回审核；本报告不构成方案收口、施工完成或grill终态验收。

M5_PLAN_SECOND_REVIEW_FULL_R7: FAIL/2
