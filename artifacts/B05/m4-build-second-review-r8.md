M4_BUILD_SECOND_REVIEW_FULL: PASS/27

# B05 M4 施工二审第 8 轮：全量终局闸

日期：2026-11-17。范围仅为M4施工19 seq及本M承接面、S-07闭合；不判B05整批、不判fill.json回填。

## §0 结论、收口判定与指纹

**本轮全量 PASS/27，阻断0；M4施工第一段可收口。** 本轮为终局闸，19 seq的本M交付段均有本席实际运行证据，未交付子段有既定@B06归属，build／Node／M4相关e2e／体积／四校验器均过闸。27项观察逐项复核后均不阻断。没有附加产品整改条件；收口登记仍由主控另写，本报告不声称登记已写，也不把M4通过扩张为B05整批或终局G行勾选通过。

此前FAIL→整改→增量PASS只作边界。本席本轮重新打开源码与测试、逐项执行，不使用历史PASS/CLOSED替代本轮证据。S-01—S-06／F-1／F-2不重开结论；核其当前形态及断言未被S-07破坏。S-07另造坏图／有效图、迟到结果与URL回收反例，输出在§2。

原始字节实算，不归一换行。对照列是派单指定或r7审时的输入指纹，后列为本轮实算：

| 对象 | 对照 B／SHA-256 | 本轮 B／SHA-256 | 判 |
|---|---|---|---|
| artifacts/B05/m4-plan.md v3.2 | 63664／ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 | 63664／ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 | 一致 |
| m4-plan-change-1.md | 8131／72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd | 8131／72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd | 一致 |
| m4-plan-change-2.md | 6788／54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e | 6788／54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e | 一致 |
| src/web/waterfall/PreviewImage.vue | 7812／e0162db6347909498c6d4e6af95c01f9e4174d79a2c950cc4720865030085c51 | 7812／e0162db6347909498c6d4e6af95c01f9e4174d79a2c950cc4720865030085c51 | 一致 |
| tests/e2e/waterfall/preview.spec.js | 18040／6688687c9c8ae1412a4cc23fa0af34a128326e629af8ecb5c50daff5c22894b9 | 18040／6688687c9c8ae1412a4cc23fa0af34a128326e629af8ecb5c50daff5c22894b9 | 一致 |
| artifacts/B05/m4-build-report.md | 28975／8ae981fe841af5a7c467fec36bdd777d702bc9b36033e5d3f1f6345a39f50d76 | 28975／8ae981fe841af5a7c467fec36bdd777d702bc9b36033e5d3f1f6345a39f50d76 | 一致 |
| r6全量报告 | 72298／537132c4effcba574a455f1b2548f9243d7b7e5a76c7bdd2b9b73aa0dd179841 | 72298／同左 | 未改 |
| r7增量报告 | 51382／ea811cc3ec9cdf7b1d804bfff10ee3108a225d3d5ae3972ba721d4393a576617 | 51382／同左 | 未改 |

**定位纠正：**实际方案状态持有者登记在§2，§3是依赖顺序；变更单实存1、2，没有3。没有虚构第三张并声称已审；具体搜索及判据见§1.2。这类节号／数量定位差异合入R10，不增加功能阻断。

简称：PV＝src/server/preview/；WF＝src/server/waterfall/；WW＝src/web/waterfall/；SW＝src/web/shell/。N＝本轮node --test（1024 tests／1023 pass／0 fail／1 skip）；E＝本轮5个M4相关e2e spec合计64 passed。TE／TU／TI分别为tests/e2e/waterfall/、tests/unit/、tests/integration/。Image／Dialog／Page／Toolbar均指WW同名PreviewImage.vue／PreviewDialog.vue／WaterfallPage.vue／PreviewToolbar.vue。表内缩写路径与行号均指当前实文件。

## §1 全量范围逐项结论

### 1.1 19 seq逐条：实现→证据→真跑→判定

清单以施工报告§2的19行为索引，并对D:/tmp/b05-m4-obligations.md的19条choice／rule原文逐条读回。下表不把已有行号或测试标题当作“已经执行”，最后两列明确本轮运行与本M归属。

| seq／义务 | 当前实现位置 | 自开测试文件核到的实际用例名与行号 | 本轮真跑 | 本M判定／未交付归属 |
|---|---|---|---|---|
| 690 点击瀑布流图片时在软件内部打开图片大图预览。 | WW/WaterfallCard.vue:11→WaterfallMasonry.vue:22→Page:360—362；Dialog:6—42。 | TE/preview.spec.js:42「690 点击封面在软件内部打开大图预览（不离开瀑布流页面）」；另§2.3 INTERNAL_PREVIEW实际spy window.open。 | E通过；探针windowOpenCalls=0、URL不变。 | 通过。 |
| 691 点击封面打开大图预览后，可在后台获取高清原图并在获取成功时替换预览。 | PV/hd.js:132—145本地优先、:166—188远端；Image:63／:71—73代次失效、:90—129失败提交与解码后发布；Dialog:157—160映射。 | TE/preview.spec.js:52「691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）」、:60失败、:69解码失败、:95恢复、:111／:138迟到失败、:260／:285／:314生命周期；TI/preview/hd-fetch.test.js:87远端、:310缺目标页。 | N、E通过；§2本席重新构造24／75 B及两阶段迟到反例。 | 本M通过；低清封面本体段仍@B06，不用该归属掩盖预览显示失败。S-07本轮独立闭合。 |
| 692 预览中的上一张/下一张按用户当前瀑布流实际排序和筛选后的卡片顺序导航。 | WF/view.js:21—39出筛后顺序；WW/preview-model.js:40／:46／:52；Page:361快照；Dialog:142—149步进。 | TU/waterfall/preview-model.test.js:21「692 步进严格按序列、首尾停住（不循环、不自动加载）」；TE/preview-keys.spec.js:35「692 上一张/下一张严格按当前瀑布流顺序：首尾停住，不循环」。 | N、E通过。 | 通过；没有循环或自动加载下一页。 |
| 693 高清预览缓存使用有限容量的自动淘汰机制，区别于长期封面缓存。 | PV/cache.js:14—24 entries／totalBytes与LRU逐出，:31—47过期及写入。 | TI/preview/preview-cache.test.js:102「693 条目数限额：超出即逐出最久未用（LRU，非 FIFO）」、:120「693 字节限额：总字节超限即逐出，直到回到限额内」。 | N通过；两种限额均实际执行。 | 通过；进程内缓存，无长期封面落表。 |
| 694 查看大图预览时允许预取下一张高清预览图以便快速切换。 | Dialog:194—201下一张、末张返回；PV/routes.js:55→cache.js:57—58同一get。 | TE/preview.spec.js:162「694 打开预览即预取下一张（末张不预取）」；TI/preview/preview-cache.test.js:38「694 预取＝同一 get 的普通取图：预取后真实取图命中，预取不返回结果给调用方」、:48预取失败、:66在途共享。 | N、E通过。 | 通过；浏览器请求断言与缓存去重断言分层，不冒称单个e2e覆盖所有层。 |
| 695 排除动画类图片，包括Pixiv ugoira和动态GIF/WebP；静态WebP仍按普通图片处理。 | PV/hd.js:16先定格式，:38／:77判对应块，:91—97唯一动画判定器；:144／:185消费；routes.js:35唯一415映射。 | TU/preview/preview-format.test.js:37动图、:45静态放行、:52错标、:67「695 内容权威：声明类型/扩展名与实际字节错配时一律按字节判定」；TI/preview/hd-fetch.test.js:102／:123本地远端排除。 | N通过；§2.3真HD→HTTP415→浏览器提示／占位另跑通过。 | 预览交付段通过；封面／列表管线排除仍@B06。没有把HTTP声明或URL后缀恢复为最终权威。 |
| 696 图片卡片提供在Windows资源管理器中定位其本地原始文件的操作。 | WW/CardActions.vue动作→Page:347—352→WF/routes.js:64—76→view.js:65→repository.js:139→reveal.js:13／:23。 | TI/waterfall/routes.test.js:35「696 资源管理器定位」；TE/waterfall.spec.js:196「24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）」。 | N、E通过；明确断言explorer数组参数。 | 已实现、由既有M交付，本M回归通过；施工索引“不涉及”只可指非本M新增主落点，不能指本工程不适用。 |
| 697 保留旧项目现有瀑布流列数/布局控制方式，不新增另一套列数设置。 | SW/SettingsDialog.vue:15—22、:76—80完整16档，:131—160回填／保存；WF/prefs.js:41—44；SW/store.js:298—309信号；Page:132／:179—185重读；layout-model.js断点。 | TI/waterfall/prefs-restart.test.js:56「697 列数单一设置：0＝自动／固定值，重启原样恢复，非法值不落库」；TE/waterfall.spec.js:339「697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表」。 | N、E通过；另COLUMNS_RANGE missing=[]，9／20各1个选中项且真实渲染9／20列。 | 通过；0自动，ui_pref持久权威，失败不通知，消费者重读，无第二控件或缩小服务端上限。 |
| 698 保留旧项目现有的大图预览键盘、鼠标快捷操作，不擅自增加新按键。 | WW/preview-model.js:60／:72键集与守卫；Dialog:53单一GATE_MS、:164门、:181无动作键过滤前重设、:188轮独立；Image:11／:24背景关／图像切工具条。 | TU/waterfall/preview-model.test.js:29守卫、:37完整a/A/d/D与f/F；TE/preview-keys.spec.js:61别名／未登记键、:84门、:91放大守卫、:204持续输入、:223无动作键重设。 | N、E通过；冻结:9525—9555本轮回读，两通道独立由:142用例的键后独立轮动作另覆盖。 | 通过；f/F未实现，未加键或第二计时算法。 |
| 699 大图预览页面点击下载只下载当前所看图片，不自动跳到下一张。 | Toolbar:30—43仅2／3／4；Dialog:151—154点击时取当前card／angle，发载荷并如实回执；Page:371下载执行接缝。 | TE/preview.spec.js:179「699 下载只作用于当前所看图片：不前进、不关闭、如实回执」；TU/waterfall/preview-model.test.js:72「D019-4 下载时附着：点击瞬间读取实时角度（旋转两次＝180°）」。 | N、E通过。 | 本M入口／当前载荷／不前进不关闭通过；执行／选档／落盘@B06，当前没有声称已下载。 |
| 700 关闭大图预览后，瀑布流保持旧软件现有的返回位置/滚动恢复行为；不新增强制定位最后预览图、强制回顶部等新规则。重构时由WorkBuddy根据旧代码核实具体细节并保持一致。 | Page:366—367只置preview=null；Dialog:119—120只发close，:105—109销毁监听与门。 | TE/preview.spec.js:192「700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图）」；实际非零前置及±2px断言在本用例体内。 | E通过；本轮源码搜索close路径无新增scroll调用。 | 通过；没有另造关闭定位。 |
| 701 保持旧项目现有大图预览放大缩小交互方式。 | WW/preview-model.js:77—85四档；Dialog:125—136档位单点，:129—132同点归零角度与位移，:142—149切图不动缩放；Image:84—86唯一位移归零、:132—146拖动。 | TU/waterfall/preview-model.test.js:51四档、:58归零；TE/preview-keys.spec.js:115四档、:142「701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航」、:165「701-b 退出放大归零位移与角度；Original 放大态仍禁止换图」。 | N、E通过；本轮重新打开冻结:9391—9405、:9475—9478、:9493—9496、:9573。 | 通过；无第三态，无为放行另开旁路。 |
| 702 高清预览优先使用本地已有的对应完整图片原图。 | WF/repository.js:106—135给该页relPath；PV/hd.js:136—145直接读；http/routes.js:70经reveal.absolutePathOf。 | TI/preview/hd-fetch.test.js:59「702 本地已有原图优先：直接读盘，一次上游都不发」、:72「702 本地读盘失败：如实失败，不改用远端（不悄悄换源）」；TE/preview.spec.js:52。 | N、E通过；§2完整75 B真实解码宽2。 | 通过；读盘失败如实失败，未悄悄换源。 |
| 703 高清预览缓存按既有容量限制与自动淘汰管理，不提供多余的手动清理入口。 | PV/cache.js:63只暴露get／prefetch；PV/routes.js:25—59只两端点。 | TI/preview/preview-cache.test.js:150「703 无清理入口：模块只暴露 get／prefetch，无 clear/purge/delete/reset」。 | N通过；接口清单与源码负向核对一致。 | 通过；没有清理／重置控制面。 |
| 704 若后台高清预览已完整取得该图片可作为正式原图的内容，用户点击下载时可复用现有已获取的原始内容。 | PV/cache.js:29—38命中返回同一result含body，不二次格式转换。 | TI/preview/preview-cache.test.js:28「704 已取得即复用：第二次取图不再触上游，返回同一结果」。 | N通过。 | 已取得内容复用读面通过；正式下载消费者@B06，未冒称消费者存在。 |
| 705 高清预览原图正在获取时，用户点击正式下载可复用同一原图请求，避免重复网络获取。 | PV/cache.js:40—53按workId＋pageKey共享同一Promise，finally移除在途，失败不入缓存。 | TI/preview/preview-cache.test.js:66「705 在途共享：同一 (workId,pageKey) 并发两次只发一次上游」、:86「705 在途键含页身份：不同 pageKey 是两个上游请求」。 | N通过。 | 在途共享通过；正式下载侧消费者@B06，未新建下载队列。 |
| 706 关闭大图预览不会终止已启动的高清缓存获取；已点击正式下载时共享任务完成并保存到1an。 | PV/cache.js:42—53后台完成入缓存；Image:63只废提交资格，不abort请求；无UI关闭→服务端取消接线。 | TI/preview/preview-cache.test.js:155「706 客户端断开不终止在途：丢弃结果仍在后台完成并入缓存」；本席§2.3 HTTP_DISCONNECT另实际断HTTP连接。 | N通过；HTTP_DISCONNECT upstreamCalls=1、cached=true、clientClosed=true。 | 关闭不中止预览获取通过；正式下载完成并保存到1an子段@B06。 |
| 707 大图预览打开时冻结其上/下张导航序列，后台瀑布流新图更新不改变当次预览顺序；下次打开用最新顺序。 | WW/preview-model.js:40—41浅拷贝；Page:360—367只在打开建cards、关闭置null；Dialog:74消费快照。 | TU/waterfall/preview-model.test.js:79「707 序列快照：打开时浅拷贝，后台 items 变化不改当次顺序；重开取最新」。 | N通过；断言数组非同一对象、原items追加不改本次长度、重开取4项及多页实例定位。 | 通过；固定浏览器707用例仍缺，记R01，不把不存在的e2e称为已跑。 |
| 663 浏览器F5后的瀑布流滚动位置使用旧版真实行为，不擅自规定不同恢复策略。 | Page:144—170读既有锚点→服务端归页→滚入该锚点；WF/view.js:51—55；src无beforeunload／scrollRestoration写入。 | TE/waterfall.spec.js:315「663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）」；本席另§2.3 F5_NONZERO。 | E通过；额外实证reload前scrollY=1200，之后锚点入视口、restoration仍auto。 | 通过；沿用既有651锚点，未另造像素恢复策略。该探针锚点是首卡，恢复后scrollY=0，如实记录，不冒称保存了1200像素。 |

漏句自查：集合为690—707＋663，19行、19不同seq、缺0、重复0。700后半核旧行为义务、706保存到1an及707下次打开均明确列出。695／699／704／705／706与691封面本体的未交付子段照方案:350—355逐条指向@B06；批次收口不是要求所有后续消费者已施工。696不是工程不适用。没有因S-07修完而省略其他18条。

同M承接面也实核：B05-R1＝PV/cache.js:31／:36／:45及TI/preview/preview-cache.test.js:135的24h不续期；B05-R2＝PV/hd.js:160—188与TI/preview/hd-fetch.test.js:134／:158／:181的临时同页许可／跨页禁止／永久失败收口，均N通过。B05-R3的41／51／1040＝tag-cn.js:8—22、main.js:39—47、Toolbar:47—59及TE/tag-display.spec.js:34／:45／:52／:70／:110／:133／:152，全部E通过；挂起取表时没有可交互根，成功后首帧译名就位，失败500仍可交互并显示原文，无第二词典／选区修补。三个外链构造点与空p.source由TU/waterfall/external-links.test.js及TI/waterfall/external-links.test.js:21／:33／:43／:53／:63的真实读模型字段形状核到并N通过；内容回链为空不导致平台站点消失。REQ-D019-1后半另实际执行TE/rotate-download.spec.js:142，关闭不归零、退出放大归零；REQ-D019-4前半由上述点击瞬间角度载荷用例覆盖，不跨入B06下载执行。

### 1.2 方案与变更单一致性

**通过，带既有文字观察，不需要新的方案修订才能判产品。** 当前方案全文63664 B／443行／ccc746ce…104d29；删文首自指行后的正文63385 B／442行／e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44。实际标题为v3.2，状态登记是§2，依赖顺序是§3，每文件职责是§4。

| 对象 | 本轮逐句／差异核验 | 结论 |
|---|---|---|
| change-1 | :47切图不改缩放态；:205 indexOfCard无缺项回退；:238—239 zoom-out与角度同点复位位移。逐字对当前方案，并打开Dialog:129—149、model:46—49、Image:84—86核实现。冻结showNextPost:9391—9405不写档位、rotateImg:9475—9478置FitToPage、zoomOutImg:9493—9496清放大／角度／拖动。 | 三处实质文本＋标题／文首指纹元数据相符。 |
| change-2 | :172 isAnimatable只取bytes；:183明确目标页缺失不可用，空pageKey仍索引0；:187—190内容权威与对应格式块；:250逐事件重设静默窗口。hd:91—97／:124、Dialog:164／:181／:189逐句对应。 | 四组实质句＋版本／指纹元数据相符；旧句的括注与省略号精度另R22。 |
| 派单列出的change-3 | rg --files artifacts/B05只找到change-1／2；直接Get-Content change-3为路径不存在。rg全文命中整改r3:24、整改r4:21及二审r3:329明确“方案未改，不出变更单3”。全文实算仍是派单给定v3.2指纹。 | **实文件不存在，没有可供逐字审的第三张。** 本轮没有第三个设计差异集需要追认；不伪造文档，不把编号定位偏差当产品功能缺漏。纳入R10的文书精度。 |
| 差异完备性 | 本轮实际执行内存反向还原：先撤change-2，得到v3.1正文63097 B／8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd；再撤change-1，精确回到v3全文62848 B／b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea。 | REVERSE_MATCHES=13，两个基准match=true；没有其他隐含改句。 |

本轮反向还原实际输出：

~~~text
FULL {"bytes":63664,"lines":443,"sha256":"ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29"}
BODY {"bytes":63385,"lines":442,"sha256":"e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44"}
REVERSE_V31_BODY {"bytes":63097,"lines":442,"sha256":"8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd","match":true}
REVERSE_V3 {"bytes":62848,"lines":440,"sha256":"b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea","match":true}
REVERSE_MATCHES 13
PLAN_REVERSE_EXIT=0
~~~

变更影响701及691／695／698的既定实现口径，不改变19条义务边界及@B06归属；本轮没有推翻已通过seq判项。契约文字中的now／url／translated／step／not_ready及两处缩放简写，仍按R04／R08／R09／R11接受其文字差异，不能倒逼产品增加无消费者参数、状态、回退或多余提示。

### 1.3 状态登记与实际读写方

**M4新增的模块级／长期闭包可变状态未登记持有者为0。** 常量路径表、四档样式表、COLUMN_VALUES、GATE_MS／IMAGE_TIMEOUT_MS是只读配置，未发现业务写入。组件瞬态按方案§2表后明确豁免模块级登记，但实际持有／失效仍逐项核了。

| 状态／位置 | 实际持有者与读写面 | 登记对应／结论 |
|---|---|---|
| PV/cache.js:14 entries、:15 inflight、:16 totalBytes | 工厂实例内唯一缓存；get:27—53／evict:18—24写，prefetch:57—58复用get；http/routes.js:72装配一次。 | §2缓存／在途／预取三行；totalBytes是同一缓存的容量计数，未另持图像副本。 |
| WW/preview-model.js:16 state.angles | rotate90:23—27写累计角度；resetAngle:33—35唯一归零；卡片、预览、下载经rotationOf读。 | §2角度行继承M2持有者；没有第二角度表。 |
| WW/tag-cn.js:8 state.map | ensureTags:15—22成功整表替换，translate:10—11只读；main:45先await，随后:46 new Vue。 | §2标签映射行；ready在实际实现未新增，没有无消费者就绪状态。 |
| WF/routes.js:24 tagCn | 装配一次读JSON，GET只序列化返回，无业务写者；domain.js:24只从adapterRegistry.getState读target_domain。 | §2服务端映射常量；传输前后读缓存不是第二词典规则。 |
| SW/store.js:298 columnsListeners、:301—309 revision与通知 | 唯一列数变更信号持有者；Settings成功PUT后bump，Page:132订阅／:135退订，:179—185 GET重读。 | §2列数信号＋既有store持有者。回调实参是revision计数，**不传列数值**；消费方忽略实参重读，不是第二列数仓库。 |
| Page:90 preview、:361—367 cards/start | 打开时唯一快照，关闭置null；Dialog只消费，索引只由Dialog:64／:145推进。 | §2导航序列／索引行；start是起点事实，不是第二当前索引。 |
| Dialog:65—70 scaleOn／scaleMode／notice／toolbarVisible／两门timer | 仅本组件写；props下发缩放／角度；destroy:105—109销毁监听与timer。 | §2缩放／提示行及§5.4组件瞬态；不移入store。 |
| Image:43 objectUrl／offset／drag／reqSeq，load:110 probeUrl | 代次在:108领取、:63销毁失效；局部probeUrl仅单次load持有，:123—124移交objectUrl；release／finally共用revoke。 | §2表后组件blob等局部瞬态豁免及§5.4 Image职责；没有新增模块全局或第二代→URL表。 |
| ui_pref与既有hotkeys.current、http-get.proxyAgents | M4只增既有偏好0值／preview动作／binary读取，未另设长期持有者；旧平台／键位持有者仍在既有职责，模块接口消费。 | §2既有持有者／§4.2既有增量；存量登记整改不在本单重开。 |

### 1.4 文件职责、接口依赖与单一权威

逐个对照§4新建8文件及增量清单，没有把Page扩成高清取图／词典／计时实现：

| 文件 | 本轮核到的一句话职责 |
|---|---|
| WF/domain.js:12—27 | 装配唯一waterfall仓库与视图并注入站点读取接口。 |
| PV/hd.js:113—193 | 取得当前作品页的高清字节并应用既定候选许可和动画排除。 |
| PV/cache.js:7—64 | 管理有限预览内容及同页在途请求的复用生命周期。 |
| PV/routes.js:25—60 | 将两个预览HTTP端点的输入与结果映射到协议。 |
| Dialog:55—203 | 编排一次预览会话的意图、索引、缩放与本地提示。 |
| Image:33—149 | 将当前请求字节解码为可发布图像并管理其显示资源。 |
| Toolbar:72—112 | 呈现详情动作和只读标签并发出既定用户意图。 |
| WW/tag-cn.js:8—22 | 启动取得一次标签译表并供只读查表。 |
| WW/preview-model.js:16—98 | 提供预览模型运算及唯一角度写接口。 |
| WW/external-links.js:22—57 | 从来源行的两类事实构造并打开三类外链。 |
| Page:132／:179／:360—371（19135 B） | 保持瀑布流页面取数与子界面接线，M4只增加预览开合及列数重读。 |
| TE/preview-keys.spec.js（11969 B） | 固定预览导航、键轮静默门及缩放的浏览器回归断言。 |

增量18文件的职责边界亦核：platform/http-get.js只增binary正文读取（:59）；WF/repository.js:106—141提供同页事实并派生reveal；WF/reveal.js:13／:23集中路径构造；WF/view.js:21—39只给来源行出siteOrigin；WF/routes.js:22使用现成domain并提供只读译表；WF/prefs.js:41只扩0合法值；server/http/routes.js:55—72集中装配；server/main.js只传已有platformClient。WW/WaterfallCard.vue:11只发open、Masonry:22透传；external-links／preview-model／Page职责如表。SW/theme.js:11／:16登记实际用到的VDialog；hotkeys.js:136从动作前缀推作用域，不复制一套preview绑定；SettingsDialog.vue:15及:131—160在原设置面承接单一列数控件；store.js只增通知；web/main.js:39—47安排启动就绪顺序。这些是既有职责上的输入、契约或装配增量，不把HD／文件匹配／译表／静默门堆入Page。

**接口依赖通过。** hd.js只消费failure.js的导出函数、sort-key.displaySourceOf及唯一httpGet；域／路由通过工厂注入factsOf、cache、registry等导出面，没有读取别的模块私有变量。Image只导入hdUrlOf／scaleStyleOf；Dialog通过props和error事件消费Image，通过其公开resetOffset()复位，没有直接改offsetX／objectUrl／reqSeq。相对路径导入的是该文件导出的接口，不把“文件路径导入”一概误判成深引用；源码未见对他模块私有实现字段的穿透。测试读DOM／合成事件不扩成产品依赖面。

**继承通过：M4新增extends=0。** 全src/tests实际只有两处：src/server/library/renamer.js:37的UndoFailure extends Error（存量语言错误类型）、tests/unit/web/exit-flow.test.js:51的CountingSource extends FakeEventSource（测试假类）。本轮已核ledger/legacy-audit.md:93—94登记，两处不在M4新增逻辑中；不隐瞒全仓匹配，也不把存量遗留审强塞本M。

**唯一权威逐项核定：**

| 业务事实／转移 | 唯一实现与本轮直接证据 |
|---|---|
| 请求提交资格 | Image:71—73 isCurrent(token)，领取:108、关闭失效:63；§2请求阶段与解码阶段迟到均通过。 |
| UI失败提交 | Image:90—93 fail，HTTP失败:115／异常:126汇入；唯一error发射:92；Dialog:157—160仅映射。PV路由的HTTP错误适配不是另一条UI提交链。 |
| 预览URL回收 | Image:75—77 revoke；release:79和finally:128共用；§2.1／§2.2收支相等、重复回收0。 |
| 内容格式／动画 | PV/hd.js:16 sniffContentType与:91 isAnimatable；先格式后对应块；:144／:185两调用共用一判定器；415来源唯一PV/routes:35。 |
| 缺页对应 | hd.js:124只取pageIndex对应项；WF/repository.js:106按页卡身份取事实；TI/hd-fetch:310明确p1缺失不取p0，空pageKey仍取0。 |
| 静默门 | Dialog:53 GATE_MS及:164 passGate各一处，两个timer只是独立通道；:181任何非close keyup都先重设，无动作键不导航。 |
| 列数档／持久偏好 | Settings:76完整值集；WF/prefs:41唯一持久校验；ui_pref是值权威；通知不带列数，Page重读。 |
| 译表启动顺序 | web/main.js:39—47先await ensureTags再new Vue；tag-cn:15唯一装载；成功／失败e2e均过。 |
| 切图缩放态 | Dialog.step:142—149不写scaleOn／scaleMode；701-a键后仍FitToPage放大、轮再前进一步。 |
| 角度／位移归零 | preview-model:33唯一角度归零；Image:84唯一位移归零；Dialog:129—132同点调用；关闭不归零。 |
| 外链三构造点 | external-links:22／:30／:39分别标签、作品页、原站内容回链，平台siteOrigin不由p.source猜出。 |

**第4、5项通过。** 每个新增公开函数均有现行调用者或既有导出契约消费者；verify-readers末行PASS。isCurrent的三处load检查跨fetch／blob／decode三个await，各保护读body／建URL／发布不同转移；fail内判定是所有失败共享的提交检查。revoke的空值检查服务于实际未创建／已移交句柄，不是未来回退。没有解码超时、重试、第二格式判定、父侧过滤或后置清洗。私有未使用siteOriginOf与注释精度仍如实挂R21／R20，不扩成第二活动规则权威。probeUrl和objectUrl之间是无await的资源所有权移交，当前索引、列数持久值、站点与回链各不另存第二份。

## §2 自造反例与原始输出

以下均为**本轮新执行输出**。已有探针代码可以复用，历史运行结论没有复用。实际命令从既有报告提取本席自己的无落盘脚本重新交给node执行；其全部assert在本轮重跑。只用本机临时服务／Chrome，不连生产或外站认证实例。

### 2.1 S-07：坏图、有效对照、A→B→A、关闭迟到、URL计数

同一75 B完整2×2 PNG的base64：

~~~text
iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC
~~~

坏图仅取它前24 B；实际链为createHdFetcher→createPreviewCache→createPreviewRoutes→createHandler→Chrome当前App。Node实际读到的body长度与HTTP Content-Length同时核；不把Content-Type声明或仅一个Response.ok当解码成功。为排除假绿，本轮还在内存摘除S-07修法，原组件精确回到6487 B／6dda9b15…7827df，红／绿树均write:false，产品文件从未回写。

~~~text
RECON_IMAGE 6487 6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df
RECON_SPEC 13201 50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7
MEMORY_BUILD {"mode":"RED","write":false,"substituted":1,"js":"/assets/index-CMp_GXkN.js","bytes":406061,"sha256":"e30c98c9bbd731e0e870871b126940a6e21609cb74fe536b4e21d735c0413c45"}
MEMORY_BUILD {"mode":"GREEN","write":false,"substituted":0,"js":"/assets/index-Dw9bOO9A.js","bytes":406237,"sha256":"eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8"}
RED DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":1,"complete":true,"naturalWidth":0,"src":"blob:http://127.0.0.1:1768/9adae20e-a4ca-4a22-a519-242c61005e91","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
RED DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/1058ee35-8db1-4615-a028-042c647b869d","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
GREEN DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":1,"notice":"高清原图获取失败，已保留占位","urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}}
GREEN DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/05837691-c902-42e1-a94d-c7622790d767","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
URL_AFTER_BAD {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":1,"notice":"高清原图获取失败，已保留占位","urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}}
URL_AFTER_VALID {"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/a591eb68-f7ce-4001-84c5-d4dbf2c77de6","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}}
URL_AFTER_RELEASE {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":2,"live":0,"duplicateRevoke":0}}
URL_EVENTS [{"action":"create","url":"blob:http://127.0.0.1:1768/31d6e4a8-fac6-456e-8505-76b4c865ca29","published":null},{"action":"revoke","url":"blob:http://127.0.0.1:1768/31d6e4a8-fac6-456e-8505-76b4c865ca29"},{"action":"create","url":"blob:http://127.0.0.1:1768/a591eb68-f7ce-4001-84c5-d4dbf2c77de6","published":null},{"action":"revoke","url":"blob:http://127.0.0.1:1768/a591eb68-f7ce-4001-84c5-d4dbf2c77de6"}]
ABA_LATE_BAD {"before":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/772a9e34-201b-46f0-9a83-b416bdb1f47f","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}},"after":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/772a9e34-201b-46f0-9a83-b416bdb1f47f","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}},"srcSame":true,"requests":3}
CLOSE_LATE_BAD {"closed":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":0,"revoked":0,"live":0,"duplicateRevoke":0}},"reopened":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:1768/7687e90a-bd72-41c1-8f5e-e4ac894aac7c","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"requests":2}
PROBE_ASSERTIONS PASS
EXIT=0
~~~

四类结论分别成立：当前坏图不挂img、保占位并报既有文案；完整同图naturalWidth=2；A1挂起→B有效→回A2有效→A1坏字节迟到后src不变／提示0；关闭A1→坏字节迟到→重开后宽2／提示0。坏路径create=1/revoke=1；有效图移交objectUrl后由release回收，最终2/2，duplicateRevoke=0。旧红是当前有效请求的解码失败，不把关闭前暂存URL夸称为永久泄漏。

### 2.2 解码已启动时迟到，以及唯一失败出口

为复判O-R7-01，额外挂起浏览器**真实decode拒绝的交付**：坏图已经创建临时URL、decode已拒绝，组件的await尚未接到结果；此时切B→A或关闭，再释放旧拒绝。另从当前Image原样提取methods，分别注入HTTP404／415、fetch／blob／decode异常，并在三个异步边界过期。前者是真浏览器，后者是确定性组件方法探针，不混称证据类别。

~~~text
DIST_EQUALS_MEMORY_GREEN {"bytes":406237,"sha256":"eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8"}
DECODE_PHASE_ABA {"pending":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"before":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:2185/25c7729b-cf0a-4b83-a903-7887f38bd503","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":3,"revoked":1,"live":2,"duplicateRevoke":0}},"after":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:2185/25c7729b-cf0a-4b83-a903-7887f38bd503","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":3,"revoked":2,"live":1,"duplicateRevoke":0}},"srcSame":true}
DECODE_PHASE_RELEASE {"scenario":"ABA","urls":{"created":3,"revoked":3,"live":0,"duplicateRevoke":0}}
DECODE_PHASE_CLOSE {"pending":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"closed":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}},"reopened":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:2185/c2aa31be-7c2a-4288-bdf2-1dca78cb2b5e","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}}}
DECODE_PHASE_RELEASE {"scenario":"CLOSE","urls":{"created":2,"revoked":2,"live":0,"duplicateRevoke":0}}
DECODE_PHASE_BROWSER PASS
DECODE_EXIT=0
FAIL_EXIT {"kind":"HTTP404","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"HTTP415","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["animatable_excluded"],"url":null}
FAIL_EXIT {"kind":"FETCH_THROW","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"BLOB_THROW","bodyReads":1,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"DECODE_THROW","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
TRANSITION_GUARD {"kind":"STALE_HEADERS","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"STALE_BODY","bodyReads":1,"created":0,"revoked":0,"decodeCalls":0,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"STALE_DECODE","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"DESTROY_DECODE_REJECT","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":1,"errors":[],"url":null}
FAIL_AND_TRANSITIONS PASS
TRANSITION_EXIT=0
~~~

由此fail(token,reason)与isCurrent各只有一处实现；当前失败只failCalls=1，销毁后虽进fail却errors=[]；没有父侧清洗。未发布URL进入finally回收；已发布URL只由release回收。挂起期间的live句柄是尚在await的资源，释放后及最终关闭后均归零，没有用统一超时／abort掩盖生命周期。

### 2.3 历史观察的独立消费端补证

~~~text
DIST_EQUALS_MEMORY_GREEN {"bytes":406237,"sha256":"eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8"}
INTERNAL_PREVIEW {"windowOpenCalls":0,"previewVisible":true,"urlUnchanged":true}
ANIMATION_HTTP {"status":415,"payload":{"error":"animatable_excluded"}}
ANIMATION_BROWSER {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":1,"notice":"动画类图片已排除，不提供预览","urls":{"created":0,"revoked":0,"live":0,"duplicateRevoke":0}}
COLUMNS_CONSUMER {"value":9,"matchingRadioOptions":1,"checked":true,"columns":"repeat(9, 1fr)"}
COLUMNS_CONSUMER {"value":20,"matchingRadioOptions":1,"checked":true,"columns":"repeat(20, 1fr)"}
OBSERVATION_BROWSER PASS
SPEC_PARTITION {"previewCases":17,"keysCases":9,"unique":26,"duplicates":0,"currentMergedBodiesBytes":27161,"beforeS07MergedBodiesBytes":22570}
COLUMNS_RANGE {"expected":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"actual":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"missing":[]}
HTTP_DISCONNECT {"upstreamCalls":1,"cached":true,"clientClosed":true,"bytes":3}
EMPTY_PAGE_CACHE {"inputs":["omitted",null,""],"upstreamCalls":1}
BOUNDARY_PROBE PASS
F5_NONZERO {"before":{"scrollY":1200,"restoration":"auto"},"after":{"scrollY":0,"restoration":"auto","anchorInViewport":true}}
EXIT=0
~~~

这批新增探针分别证明：站内打开无window.open；真实动画排除HTTP415与浏览器占位／既有文案；9／20当前选中并渲染；两spec无同名重复，合并当前调用体最少27161 B、去S-07段仍22570 B，均超20000；原有空／null／缺省页键共用一次缓存；真实HTTP连接销毁后服务端在途仍完成并命中同一缓存。

F5补证不是声称恢复绝对像素1200：本次夹具的持久锚点为首卡，现有651路径归该锚点，reload后scrollY=0且锚点在视口；history.scrollRestoration仍auto。它证明非零前置和原锚点消费路径，固定spec缺前置断言仍挂R17。没有借此新增强制滚动政策。

### 2.4 本轮可复跑入口

工程根目录执行；r7报告的完整指纹见§0，先核该输入不变。第0段是红→绿／四类S-07；第1段是真decode阶段迟到；第2段是失败出口／三转移。下列提取的是JavaScript输入，输出必须以本轮新执行为准：

~~~powershell
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$r = Get-Content -Encoding UTF8 -Raw artifacts/B05/m4-build-second-review-r7.md
$scripts = [regex]::Matches($r, '(?s)~~~javascript\r?\n(.*?)\r?\n~~~')
$scripts[0].Groups[1].Value | node --input-type=module
$scripts[1].Groups[1].Value | node --input-type=module
$scripts[2].Groups[1].Value | node --input-type=module
~~~

方案反向差异集同样重新执行r6报告的第二个JavaScript段（索引1），本轮输出已列§1.2。不会将历史正文改写成新证据。

另两个本轮探针的完整输入如下，均从标准输入执行，不落脚本。

消费端／HTTP断连／文件分工：

~~~javascript
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import http from 'node:http';
import {createPreviewCache} from './src/server/preview/cache.js';import {createPreviewRoutes} from './src/server/preview/routes.js';import {createHandler} from './src/server/http.js';import {listenFree} from './tests/integration/_listen.js';
const preview=fs.readFileSync('tests/e2e/waterfall/preview.spec.js','utf8'),keys=fs.readFileSync('tests/e2e/waterfall/preview-keys.spec.js','utf8');
const blocks=s=>[...s.matchAll(/^test\('([^']+)'[\s\S]*?^\}\);/gm)].map(m=>({name:m[1],text:m[0]}));
const a=blocks(preview),b=blocks(keys),names=[...a,...b].map(x=>x.name);assert.equal(names.length,new Set(names).size);
const header=preview.slice(0,preview.indexOf("test('"));const joined=header+[...a,...b].map(x=>x.text).join('\r\n')+'\r\n';
const old=preview.split('\r\n').filter((s,i)=>i<66||i>160).join('\r\n');
const oldJoined=header+[...blocks(old),...b].map(x=>x.text).join('\r\n')+'\r\n';
assert.equal(crypto.createHash('sha256').update(old).digest('hex'),'50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7');
console.log('SPEC_PARTITION',JSON.stringify({previewCases:a.length,keysCases:b.length,unique:new Set(names).size,duplicates:names.length-new Set(names).size,currentMergedBodiesBytes:Buffer.byteLength(joined),beforeS07MergedBodiesBytes:Buffer.byteLength(oldJoined)}));
const frozen=fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js','utf8'),ui=fs.readFileSync('src/web/shell/SettingsDialog.vue','utf8');
const expected=JSON.parse(frozen.match(/const allColList = (\[[^\]]+\])/)[1]),actual=JSON.parse(ui.match(/const COLUMN_VALUES = (\[[^\]]+\])/)[1]);assert.deepEqual(actual,expected);
console.log('COLUMNS_RANGE',JSON.stringify({expected,actual,missing:expected.filter(x=>!actual.includes(x))}));
let calls=0,finish,entered;const started=new Promise(r=>entered=r);
const cache=createPreviewCache({fetchPreview:()=>{calls++;entered();return new Promise(r=>finish=()=>r({ok:true,body:new Uint8Array([1,2,3]),contentType:'image/png'}))}});
const server=http.createServer(createHandler({routes:createPreviewRoutes({cache})}));let req;
try{
 const port=await listenFree(server);req=http.get('http://127.0.0.1:'+port+'/api/preview/hd/55');req.on('error',()=>{});await started;
 const closed=new Promise(r=>req.once('close',r));req.destroy();await closed;finish();
 const result=await cache.get({workId:55});const again=await cache.get({workId:55});assert.equal(calls,1);assert.equal(again,result);
 console.log('HTTP_DISCONNECT',JSON.stringify({upstreamCalls:calls,cached:again===result,clientClosed:req.destroyed,bytes:result.body.byteLength}));
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
let n=0;const normalized=createPreviewCache({fetchPreview:async()=>{n++;return{ok:true,body:new Uint8Array(1)}}});
await normalized.get({workId:1});await normalized.get({workId:1,pageKey:null});await normalized.get({workId:1,pageKey:''});assert.equal(n,1);
console.log('EMPTY_PAGE_CACHE',JSON.stringify({inputs:['omitted',null,''],upstreamCalls:n}));
console.log('BOUNDARY_PROBE PASS');

~~~

F5非零前置：

~~~javascript
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {startWaterfallEnv,seedWaterfall} from './tests/e2e/fixtures/waterfall-env.js';
const env=await startWaterfallEnv();let browser;try{const ids=await seedWaterfall(env,{count:45});browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}});await page.goto(env.baseUrl);await page.getByTestId('waterfall-masonry').waitFor({state:'visible'});await page.mouse.wheel(0,1200);await page.waitForTimeout(200);const before=await page.evaluate(()=>({scrollY,restoration:history.scrollRestoration}));assert.ok(before.scrollY>0);await page.reload();await page.getByTestId('waterfall-masonry').waitFor({state:'visible'});await page.waitForFunction(id=>{const r=document.querySelector('[data-work-id="'+id+'"]')?.getBoundingClientRect();return r&&r.bottom>0&&r.top<innerHeight;},String(ids.workIds[0]));const after=await page.evaluate(id=>{const r=document.querySelector('[data-work-id="'+id+'"]').getBoundingClientRect();return{scrollY,restoration:history.scrollRestoration,anchorInViewport:r.bottom>0&&r.top<innerHeight}},String(ids.workIds[0]));assert.equal(after.restoration,'auto');console.log('F5_NONZERO',JSON.stringify({before,after}));}finally{await browser?.close();await env.close();}

~~~

window.open／动画415／列数9与20的完整输入：

~~~javascript
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {chromium} from 'playwright';
import {listenFree} from './tests/integration/_listen.js';
import {createHdFetcher} from './src/server/preview/hd.js';
import {createPreviewCache} from './src/server/preview/cache.js';
import {createPreviewRoutes} from './src/server/preview/routes.js';
import {createHandler} from './src/server/http.js';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC','base64');
const cards=[1,2].map(workId=>({workId,pageKey:null,resolution:'800x600',displaySource:'Y',tags:['touhou'],sources:[{source:'Y',sourcePid:String(100+workId),status:'available',siteOrigin:'https://yande.re',originUrl:null}]}));
const prefs=new Map();let assets,handler;
function configure(bad){const hd=createHdFetcher({factsOf:workId=>({workId,pageKey:null,relPath:bad&&workId===1?'truncated.png':'valid.png',versions:[]}),readBytes:p=>p==='truncated.png'?png.subarray(0,24):png});handler=createHandler({routes:createPreviewRoutes({cache:createPreviewCache({fetchPreview:hd.fetchPreview})})});}
const json=(res,v)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(v));};
const server=http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/api/artist-panel/stream'){res.writeHead(200,{'content-type':'text/event-stream'});res.write(': probe\n\n');return;}
 if(p==='/api/waterfall/tag-cn')return json(res,{touhou:'东方'});
 if(p==='/api/artist-panel')return json(res,{artists:[],societies:[],counts:{total:0}});
 if(p.startsWith('/api/ui-prefs/')){const k=p.split('/').at(-1);if(req.method==='PUT'){let b='';for await(const c of req)b+=c;prefs.set(k,JSON.parse(b).value);}return json(res,{value:prefs.get(k)??null});}
 if(p==='/api/waterfall')return json(res,{viewId:'probe',version:1,page:1,pageCount:1,items:cards,anchor:null});
 if(p.startsWith('/api/preview/hd/'))return handler(req,res);
 if(p.startsWith('/api/'))return json(res,{status:'ok',connected:true});
 const file=p==='/'?'/index.html':p,b=assets.get(file);
 if(!b){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html'});res.end(b);
});
let browser;
const trace=()=>{window.__urls={created:[],revoked:[],duplicateRevoke:0,events:[],live:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
 URL.createObjectURL=b=>{const u=create(b),s=window.__urls;s.created.push(u);s.live.push(u);s.events.push({action:'create',url:u,published:document.querySelector('[data-testid="preview-image"]')?.src??null});return u;};
 URL.revokeObjectURL=u=>{const s=window.__urls;s.revoked.push(u);if(!s.live.includes(u))s.duplicateRevoke++;s.live=s.live.filter(x=>x!==u);s.events.push({action:'revoke',url:u});return revoke(u);};};
const snapshot=page=>page.evaluate(()=>{const i=document.querySelector('[data-testid="preview-image"]'),s=window.__urls;return{imageCount:document.querySelectorAll('[data-testid="preview-image"]').length,complete:i?.complete??null,naturalWidth:i?.naturalWidth??null,src:i?.src??null,placeholder:document.querySelectorAll('[data-testid="preview-placeholder"]').length,noticeCount:document.querySelectorAll('[data-testid="preview-notice"]').length,notice:document.querySelector('[data-testid="preview-notice"]')?.textContent.trim()??null,urls:{created:s.created.length,revoked:s.revoked.length,live:s.live.length,duplicateRevoke:s.duplicateRevoke}};});
const loaded=page=>page.waitForFunction(()=>document.querySelector('[data-testid="preview-image"]')?.naturalWidth===2);
const open=(page,id=1)=>page.getByTestId('waterfall-item-'+id).getByTestId('card-cover').click();
try{
 const port=await listenFree(server),baseUrl='http://127.0.0.1:'+port;
 browser=await chromium.launch({channel:'chrome',headless:true});
 const contextFor=async()=>{const c=await browser.newContext();await c.addInitScript(trace);const p=await c.newPage();await p.goto(baseUrl);await p.getByTestId('waterfall-item-1').waitFor({state:'visible'});return[c,p];};

 assets=new Map([['/index.html',fs.readFileSync('dist/web/index.html')],...fs.readdirSync('dist/web/assets').map(n=>['/assets/'+n,fs.readFileSync('dist/web/assets/'+n)])]);
 const js=fs.readFileSync('dist/web/assets/index-Dw9bOO9A.js');
 const digest=crypto.createHash('sha256').update(js).digest('hex');assert.equal(digest,'eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8');
 console.log('DIST_EQUALS_MEMORY_GREEN',JSON.stringify({bytes:js.length,sha256:digest}));

 configure(false);
 {
  const[c,p]=await contextFor();await p.evaluate(()=>{window.__opens=[];window.open=(...args)=>window.__opens.push(args)});
  const before=p.url();await open(p);await loaded(p);
  const r=await p.evaluate(()=>({windowOpenCalls:window.__opens.length,previewVisible:!!document.querySelector('[data-testid="preview-dialog"]')}));
  r.urlUnchanged=p.url()===before;assert.deepEqual(r,{windowOpenCalls:0,previewVisible:true,urlUnchanged:true});console.log('INTERNAL_PREVIEW',JSON.stringify(r));await c.close();
 }
 {
  const bytes=Buffer.from([...'GIF89a'].map(x=>x.charCodeAt(0)).concat([1,0,1,0,0,0,0],...[1,2].map(()=>[0x2c,0,0,0,0,1,0,1,0,0,2,2,0x44,1,0]),[0x3b]));
  const hd=createHdFetcher({factsOf:workId=>({workId,pageKey:null,relPath:'animation.gif',versions:[]}),readBytes:()=>bytes});
  handler=createHandler({routes:createPreviewRoutes({cache:createPreviewCache({fetchPreview:hd.fetchPreview})})});
  const response=await fetch(baseUrl+'/api/preview/hd/1'),payload=await response.json();assert.equal(response.status,415);assert.equal(payload.error,'animatable_excluded');console.log('ANIMATION_HTTP',JSON.stringify({status:response.status,payload}));
  const[c,p]=await contextFor();await open(p);await p.getByTestId('preview-notice').waitFor({state:'visible'});const s=await snapshot(p);
  assert.equal(s.imageCount,0);assert.equal(s.placeholder,1);assert.equal(s.notice,'动画类图片已排除，不提供预览');console.log('ANIMATION_BROWSER',JSON.stringify(s));await c.close();
 }
 configure(false);
 for(const n of [9,20]){
  prefs.set('waterfall_columns',String(n));const[c,p]=await contextFor();
  await p.waitForFunction(n=>document.querySelector('[data-testid="waterfall-masonry"]')?.style.gridTemplateColumns==='repeat('+n+', 1fr)',n);
  await p.getByTestId('topbar-settings').click();await p.getByTestId('columns-'+n).waitFor({state:'visible'});
  await p.waitForFunction(n=>document.querySelector('[data-testid="columns-'+n+'"]')?.checked,n);
  const out=await p.evaluate(n=>({value:n,matchingRadioOptions:document.querySelectorAll('input[name="wf-columns"][value="'+n+'"]').length,checked:document.querySelector('[data-testid="columns-'+n+'"]').checked,columns:document.querySelector('[data-testid="waterfall-masonry"]').style.gridTemplateColumns}),n);
  assert.equal(out.matchingRadioOptions,1);assert.equal(out.checked,true);console.log('COLUMNS_CONSUMER',JSON.stringify(out));await c.close();
 }
 console.log('OBSERVATION_BROWSER PASS');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}

~~~

## §3 历史观察逐条复判表

27行＝r6的R01—R26＋r7的O-R7-01，逐项重新打开当前来源，没有整段沿用旧判词。计数为当前保留的27条去重非阻断观察；本轮无新增阻断或额外观察号。

| 旧号／事实 | 本轮复判 | 本轮直接证据与为何不阻断 |
|---|---|---|
| R01 707标准浏览器例缺席 | 仍挂，可接受 | 当前两个preview spec共26标题，确无707；TU/waterfall/preview-model.test.js:79实际N通过，Page:361只在open建浅拷贝并于:367失效。运行单测＋真实接线已覆盖冻结规则；不把方案不存在的e2e当已跑。 |
| R02 690固定spec无window.open spy | 仍挂，可接受 | preview:42实际只验站内面／URL；本轮INTERNAL_PREVIEW另得windowOpenCalls=0、previewVisible=true、urlUnchanged=true。保留固定用例精度观察，功能反证已实际补。 |
| R03 固定415浏览器例缺席 | 仍挂，可接受 | 当前spec新增的是HTTP200解码失败，未把它冒称415例；本轮真实ANIMATION_HTTP=415、ANIMATION_BROWSER占位1／图0／排除文案／URL0。HTTP及消费行为另有实跑，非功能空白。 |
| R04 方案createHdFetcher的now参数 | 仍挂，可接受 | 方案:168列now，实际hd:113无now；cache:9消费TTL时钟、:31／:45用now，缓存TTL测试:135实际通过。HD无时钟需求，不为文书添无消费者参数。 |
| R05 P标签button与“不渲染可点”文字 | 仍挂，可接受 | Toolbar:50—59一律呈文本button，external-links:22对P返回null，Toolbar:109不打开；TU外链P无标签分支实际N通过，冻结:9282—9289只有Y／D动作。未发明P URL；是外观契约文字差异，不是丢标签／错误导航。 |
| R06 文件余量 | 可接受 | 423代码文件超限0；waterfall.spec.js19939（余61）、Page19135（余865）、crawl/repository.js19819（余181）。当前均合规；不把余量小预判成已超限。 |
| R07 694浏览器例只核请求 | 仍挂，可接受 | preview:162实际验下一张POST及末张无预取；TI/cache:38／:66实际验同get／一次上游，路由:55→cache:58接线已读。分层证据合起来完整，未夸大一个浏览器断言。 |
| R08 方案两处缩放简写漏位移 | 仍挂，可接受 | 方案:47失效列及:251简写只列角度，同行生命周期及:238—239已列位移；Dialog:129—132同点复位，keys:165本轮先80/60与90度、后双归零实际通过。产品事实无缺漏，不为简写重复加写点。 |
| R09 方案旧prop／多余枚举 | 仍挂，可接受 | 方案:237写url、:240 translated/step、:207 toggleToolbar、:235 not_ready、:49 ready；当前Image收card，Toolbar自translate，keyIntent无toggleToolbar，提示只有现行生产原因，tag-cn无ready位。当前两端接口同形且有消费者，不因旧文字补空面或第三提示。 |
| R10 文书时点与定位精度 | 可接受 | build-report仍留v3施工起点与1022／326历史计数；本轮重新算v3.2／1024／64和当前字节。派单§3状态实际§2、change-3不存在也在§1.2如实更正；未见第三内容改动需要变更单。索引文字不能取代本轮实跑，也不据此改写旧报告。 |
| R11 方案测试简称与迁移锚 | 仍挂，可接受 | 方案§6仍用短名与原preview路径；本轮19行全给实际完整标题／现行keys行号并执行其所在文件，707单列R01。执行入口无缺失，保留导航文书精度。 |
| R12 701-b合成鼠标事件 | 可接受 | keys:179—181派发mousedown／window mousemove／mouseup，:185验80/60位移、:193—194验双归零，实际E通过；事件进真实处理器，没有直接写子字段。其证明范围不等于所有拖动组合均已穷举。 |
| R13 POST预取的选择标记 | 可接受 | PV/routes:50—56 POST只登记，cache:57同get；E及N预取／去重实际通过。传输方式标记不产生第二业务队列，不构成功能／结构缺失。 |
| R14 替代方案未逐一穷举 | 可接受 | 方案§9 P1—P13仍列取舍；本轮已核唯一装配／缓存／事件链和文件职责，未见因未穷举散文导致活动旁路。没有以补文书为由新增产品层。 |
| R15 移动浮动标签位置 | 仍挂，可接受 | Toolbar:182—193实际仍是详情底部标签构件，tag-display:152实际证明仅详情显示，不提供移动位置控件。没有把“移动设置开关”说成已交付；本M交付的是详情展示位与标签语义，历史位置设置观察保留。 |
| R16 三源实网探测限度 | 仍挂，可接受 | 本轮重读hd-url-probe.md，仍只登记历史D成功、Y/P受限；未拿该声明冒充本轮三源实网。TI/hd-fetch全套本机HTTP及适配器协议输入已N通过，P授权／缺页／同页回退都有实际断言。不为验收索取生产凭据。 |
| R17 F5固定例缺非零前置 | 仍挂，可接受 | waterfall:315体内仍无reload前scrollY>0断言；本轮另跑F5_NONZERO，前1200、后restoration auto且原锚点入视口。固定例精度仍挂，但本轮前置与消费证据已补，不虚称像素保持。 |
| R18 缓存空串标题比原体宽 | 仍挂，可接受 | TI/cache:94原体只传缺省／null，未传空串；本轮EMPTY_PAGE_CACHE真实追加空串得上游1次。cache:28与路由输入归一均读过；标题覆盖精度仍保留，功能有独立实证。 |
| R19 P作品页原件引用精度 | 可接受 | 当前external-links:14是/artworks/，TI/waterfall/external-links:53真实视图P行实际N通过，作品页不借Y路径。行号注记精度不影响实际唯一构造点。 |
| R20 preview-model纯函数注释 | 仍挂，可接受 | :3—4仍称唯resetAngle写，:23—27 rotate90也写；本轮明确登记两写接口，角度归零只:33。持有者与调用链唯一，注释失真不另造结构阻断。 |
| R21 私有siteOriginOf无调用 | 仍挂，可接受 | external-links:17私有函数仍未用；活动构造点:22／:30直接消费displaySourceRow，没有第二份站点表，也不是零调用公开API。仅私有冗余，读者校验PASS，未出现第二活动规则权威。 |
| R22 change-2旧句省略精度 | 仍挂，可接受 | 本轮实际内存逆变换13处命中，精确回v3.1正文及v3全文；当前新句逐字相符。省略括注／门句ellipsis使表不宜直接充补丁，但差异集已被摘要证明完整，不阻断产品。 |
| R23 六处注释错位 | 仍挂，可接受 | 当前preview:249／:283／:312和keys:140／:163／:202的注释仍错接下一用例；本轮读的是标题及断言体，并实际跑64条。保留误导注释观察，不让它覆盖真实断言。 |
| R24 三个测试helper重复 | 仍挂，可接受 | 两spec各有openHome／openPreview／indexText；产品规则仍集中model／Dialog／Image。它们是页面准备／读取步骤，测试标题交集0，没有第二套产品权威；不要求本轮扩大改码。 |
| R25 ABA例依赖可见时序 | 可接受 | 当前preview:368等图可见，:372实际验B与A4共2次创建、:377验旧代成功不增URL，E通过；本轮另有请求阶段及真实decode阶段src不变／收支实证。未拿旧多次运行次数顶替当前证据。 |
| R26 keys拆分原授权偏差 | 可接受 | 本轮明确纳入keys；17＋9标题26唯一，交集0；keys11969 B、preview18040 B；合并当前体至少27161 B，去S-07体仍22570 B。已实读迁入8例的顺序／别名／门／守卫／四档／701-a／701-b／持续输入断言及新增q例；原preview恢复13201 B完整SHA不变，keys与r6/r7指纹相同。没有放宽既有断言，删除会丢覆盖，必须并回会超限，按功能拆分可接受。 |
| O-R7-01 两个新增迟到例没到decode阶段 | 仍挂，可接受 | preview:111／:138先挂HTTP，旧代在Image:113即丢弃，确实不能单靠它们证明decode后的finally。§2.2本轮另实跑真实decode拒绝延迟交付的ABA／关闭两方向，最终3/3与2/2、提示0；故功能／资源边界成立，固定回归覆盖阶段观察保留。 |

R26独立处置结论：**可接受（记观察）**。没有因“一审接受”免复核，也没有仅因原派单授权偏差直接计功能阻断。当前19 seq证据与结构由本轮全量覆盖。

## §4 观察与残留

保留上述27项非阻断观察，当前没有仍挂的功能缺漏／结构缺失需要升级。文书、注释、固定测试覆盖精度与文件余量都有本轮明确证据边界，不能被读成无条件宣称所有浏览器分支、所有实网来源均已证明。

696沿用既有交付；695封面／列表排除、691低清封面本体、699下载执行／选档／落盘、704／705正式下载消费者、706共享任务完成保存到1an仍是方案已登记@B06去向。它们不是本M新欠账或本轮阻断；本报告也不替它们填终态。没有新增第二下载链、取消接口、格式判定器、译表或猜页回退来“清零归属”。

本轮未发现新阻断，故不造整改任务。若此后产品字节再变，按项目审核链处理，不以本报告替代后续变更的审查。本次“可收口”仅针对§0指纹所代表的M4施工候选。

## §5 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。

本轮表态：**成立。** 19行逐项具实现／实际标题／本轮N或E证据，未交付子段各有@B06归属；S-07同输入有效对照、坏图、两阶段迟到与回收独立通过。build成功，1024/1023/0/1，5族64 passed、超限0、四校验器PASS，满足M4施工第一段技术出口。

2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。

本轮表态：**成立。** §1.3状态持有者及§1.4文件职责／接口逐项核定，M4新增未登记全局持有者0；不深穿他模块字段，复位经公开resetOffset，HD／缓存工厂注入，M4新增extends0，423代码文件全部≤20000 B。Page只接线，没有吞入取图／词典／门。

3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。

本轮表态：**成立。** §1.4十一个重点单点均核到且有消费证据。S-07替换同一发布路径，fail与revoke各一处；无@error第二失败链、第二代到URL表、父侧过滤、显示后清洗或abort服务端缓存。

4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。

本轮表态：**成立。** 新增导出有现行调用方，读者校验PASS；decode针对真实24 B反例而非未来猜测，三次isCurrent分别跨三个异步边界守不同转移。没有为了文书now／ready／not_ready、缺项index或不存在的change-3补无用参数／状态／回退。私有冗余与文字精度留观察，不掩饰也不扩大整改。

5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮表态：**成立。** 请求代次、错误提交、资源回收、列数偏好、站点与回链、角度／位移归零均单一事实或单一写接口。临时URL只作所有权移交，两个通道timer不是两份算法；完整新测试段可独立去除精确回原文件，keys按功能分工且无重复标题。27项非阻断维护观察均逐项给了证据与边界。

## §6 未改声明、工作区、产物与gate末行

**本席未改产品/测试文件。** 唯一手工交付物为artifacts/B05/m4-build-second-review-r8.md；未改方案、账目、ledger或既有报告，未提交，未连生产。src/tests/artifacts/B05在审前与全部运行完成后的内存清单一致，975文件、106255清单字节，SHA-256＝eb795a4c3a9804934917578a672509406e553f69e30a5a9e20c3147ff0a30aa0。收尾比较剔除本单新交付物；该一致性覆盖现存报告而不仅是src/tests，不能靠改mtime或只看git状态充证明。

### 6.1 07:37后写入面与git status

以本机LastWriteTime、2026-11-17 07:37:00为界，对src、tests、artifacts/B05全递归统计，审前只有：

| 文件 | LastWriteTime（本机） | 归属 |
|---|---|---|
| m4-build-remediation-r5.md | 07:37:10 | 授权整改新报告 |
| m4-build-first-review-r6.md | 07:57:13 | 授权一审新报告 |
| m4-build-second-review-r7.md | 08:11:08 | 授权二审新报告 |

本轮再增加本报告r8，属于本单唯一交付物。Image与preview.spec实际最后写于07:31:46，施工总报告07:35:19，方案02:51:50；均在阈值之前，且当前指纹核同。没有阈值后被写的第四个产品／测试文件。时间戳只作定位，前述完整内容清单及§0原始指纹才是本轮未改证明。

git status --porcelain -uall的相关片段：

~~~text
 M src/web/main.js
?? artifacts/B05/m4-build-second-review-r6.md
?? artifacts/B05/m4-build-second-review-r7.md
?? artifacts/B05/m4-build-second-review-r8.md
?? src/web/waterfall/PreviewDialog.vue
?? src/web/waterfall/PreviewImage.vue
?? tests/e2e/waterfall/preview.spec.js
~~~

这些M／??大多是审前就存在的B05工作树状态，不能全部归为本轮新增。src/tests的既有442文件清单仍为45879 B／b45f0791877bf27a532e3225d0bb01607254cd67d9c0738942685a923e44356d；Page19135 B指纹7d0ee745d3d3f204554d22b69604506c7c8f216df93e6ea1750f5dd8d51aeb18、keys11969 B指纹025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e也未变。

dist为授权构建产物。本轮先尝试保留旧目录内容构建，旧dist/web/index.html写权限EPERM，退出1；随后在dist/m4-second-review-r8新目录成功构建。不是修改源代码绕开失败，仍由同一npm build脚本／Vite配置生成，HTML、CSS、JS分别与e2e读到的dist/web原字节匹配：

~~~text
BUILD_MATCH index.html True a41db52ca9927ebf28e6f472052bc470be65d2c1debba979f67b12531b79ec7f
BUILD_MATCH assets/index-DP87U7ey.css True 14d6e5051b044fb523bb5095a104b7ecb5fd6c18492adef8b75f34f2e50ef3e3
BUILD_MATCH assets/index-Dw9bOO9A.js True eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8
~~~

本轮e2e cwd＝D:/tmp，proof夹具截图落该处相对artifacts/B03/screenshots，Playwright输出＝D:/tmp/b05-m4-second-review-r8-e2e；没有手工改写仓内既有证据。仓内test-results按运行产物对待，本轮没有把它充作产品改动／产品证据，也没有手工清理它。Node及startWaterfallEnv按原夹具使用临时数据库，结束由夹具回收；不虚称整台机器仅有一个文件写入。没有全量G账目回填或收口登记。

### 6.2 本轮gate命令与原样末行

构建（PowerShell策略下用npm.cmd执行同一npm脚本；只换授权dist输出目录）：

~~~text
npm.cmd run build -- --outDir ../../dist/m4-second-review-r8
✓ 622 modules transformed.
rendering chunks...
computing gzip size...
../../dist/m4-second-review-r8/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/m4-second-review-r8/assets/index-DP87U7ey.css  770.74 kB │ gzip:  94.41 kB
../../dist/m4-second-review-r8/assets/index-Dw9bOO9A.js   400.08 kB │ gzip: 118.55 kB
✓ built in 15.03s
BUILD_EXIT=0
~~~

~~~text
node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 19010.7528
EXIT=0
~~~

M4相关5族全部执行，未抽选其中用例：preview.spec.js 17、preview-keys.spec.js 9、waterfall.spec.js 22、tag-display.spec.js 11、rotate-download.spec.js 5，合计64。未声称跑全仓e2e；本单允许按环境既有方式跑M4相关族，当前全部M4证据均在N＋这5族或§2自写探针内执行。

~~~text
node "D:/program files/tools/codeg-YDP/node_modules/@playwright/test/cli.js" test waterfall/preview.spec.js waterfall/preview-keys.spec.js waterfall/waterfall.spec.js waterfall/tag-display.spec.js waterfall/rotate-download.spec.js --config "%TEMP%/b05-m4-r4-pw.config.mjs" --workers=1 --reporter=line --output D:/tmp/b05-m4-second-review-r8-e2e
Running 64 tests using 1 worker
[64/64] ... waterfall.spec.js:339:1 › 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表
  64 passed (1.0m)
EXIT=0
~~~

沿用既存临时配置，没有写配置；Chrome／Desktop Chrome／testDir相同，只省略该5族并不消费的全局webServer。各spec仍经原fixture起真实临时服务／库，不使用那一条全局baseURL。已在本轮读该配置与fixture。

~~~text
代码扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html
Get-ChildItem src,tests -Recurse -File
CODE_FILES=423 OVER_COUNT=0
waterfall.spec.js 19939
repository.js 19819
view.test.js 19732
counters-settlement.test.js 19506
WaterfallPage.vue 19135

node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0
node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0
node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
EXIT=0
node tools/verify-readers.mjs
PASS ZERO-READER keys=951
EXIT=0
~~~

自检：19 seq无漏句／无重复；27历史观察逐项复判；§0—§6结构齐；五项原文照抄并逐项表态；源码／测试／既有报告内容守恒；方案v3.2指纹不变；S-07四类及解码阶段迟到与唯一提交／回收实证齐；本轮全量终局PASS仅判M4施工第一段可收口，未代写登记。

M4_BUILD_SECOND_REVIEW_FULL: PASS/27

