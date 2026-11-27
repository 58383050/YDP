M4_BUILD_SECOND_REVIEW_FULL: FAIL/1

# B05 M4 施工终局全量二审 r3（交付文件 r6）

**本轮是 M4 施工终局闸；只有全量 PASS 才能宣布 M4 施工第一段可收口。本轮 FAIL/1，尚不可收口。** 唯一阻断为新发现的 **S-07：691 的浏览器图像解码失败路径未闭合**。当前有效请求取得 HTTP200／Blob 后，图像若解码失败，占位已被移除，且没有失败提示。真实 hd→cache→HTTP→当前浏览器产物的独立反例及有效图对照见 §5.7；完整复跑脚本见 §8.3。

S-01—S-06 与 F-1／F-2 按本轮源码、运行重新核验，未发现原问题复发。指定 gate 全绿不能替代遗漏失败路径的功能判定。历轮报告只用于定位、原始指纹／变迁基准和观察索引，历史 PASS／CLOSED 结论不作本轮功能证据。

路径缩写：PV＝src/server/preview/，WF＝src/server/waterfall/，WW＝src/web/waterfall/，SW＝src/web/shell/；TI＝tests/integration/，TU＝tests/unit/，TE＝tests/e2e/waterfall/。下文缩写后的路径及行号均指当前文件。组件简称 Page／Dialog／Image／Toolbar 分别指 WaterfallPage.vue／PreviewDialog.vue／PreviewImage.vue／PreviewToolbar.vue；用例简称 preview／keys／waterfall／tag-display 分别指相应 .spec.js，keys 的完整名为 preview-keys.spec.js；TI/cache 指 TI/preview/preview-cache.test.js。

## §1 义务表逐行（19 行＋漏句自查）

本席重新读取 D:/tmp/b05-m4-obligations.md 的全部 choice 与 rule，逐条打开实现与测试。第一列完整保留规则原文；“部分”既区分合法后续归属，也明确本 M 当前缺漏，不能混成已实现。

| seq／原文 | 当前实现位置 | 本轮可运行证据 | 全行判定 |
|---|---|---|---|
| **663／GM-194**<br>浏览器F5后的瀑布流滚动位置使用旧版真实行为，不擅自规定不同恢复策略。 | WW/WaterfallPage.vue:144、:150、:164—:171；WF/view.js:51—:55。F5 沿用 651 的锚点归页与居中，关闭不另写恢复策略。 | TE/waterfall.spec.js:315「663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）」；本轮 22 passed；TU/preview-model.test.js:95 的标题不作为 F5 位置证据。 | **已实现** |
| **690／GM-035**<br>点击瀑布流图片时在软件内部打开图片大图预览。 | WW/WaterfallCard.vue:11 → WaterfallMasonry.vue:22 → WaterfallPage.vue:360—:362、:54 → PreviewDialog.vue:6。 | TE/preview.spec.js:42「690 点击封面在软件内部打开大图预览（不离开瀑布流页面）」；本轮 13 passed；另有本轮 INTERNAL_PREVIEW：windowOpenCalls=0、urlUnchanged=true。 | **已实现** |
| **691／GM-036**<br>点击封面打开大图预览后，可在后台获取高清原图并在获取成功时替换预览。 | PV/hd.js:132—:145 本地优先，:166—:188 远端对应页取字节；WW/PreviewImage.vue:63、:71、:90、:94、:100、:103 统一代次资格，成功才建 URL，失败如实提示。 | TI/preview/hd-fetch.test.js:87、:310；TE/preview.spec.js:52、:60、:165、:190、:219，本轮 13 passed；ABA_REJECT／ABA_SUCCESS／DESTROY_BLOB_PHASE、HD_REPLACEMENT 实输出见 §5。 | **部分：S-07 阻断——当前代解码失败会移除占位且无提示；低清封面本体 @B06 不掩盖此缺口。** |
| **692／GM-037**<br>预览中的上一张/下一张按用户当前瀑布流实际排序和筛选后的卡片顺序导航。 | WF/view.js:21—:39 给筛后实际排序；WW/preview-model.js:40、:46、:52；Page:361 冻结数组，Dialog:143 只按索引步进。 | TU/waterfall/preview-model.test.js:21「692 步进严格按序列、首尾停住（不循环、不自动加载）」；TE/preview-keys.spec.js:35 同序、首尾停住，本轮 9 passed。 | **已实现** |
| **693／GM-038**<br>高清预览缓存使用有限容量的自动淘汰机制，区别于长期封面缓存。 | PV/cache.js:14—:24、:31—:47：entries/inflight、LRU、条目数和总字节双限；只有进程内内存，不写长期封面缓存。 | TI/preview/preview-cache.test.js:102「693 条目数限额：超出即逐出最久未用（LRU，非 FIFO）」、:120「693 字节限额：总字节超限即逐出，直到回到限额内」；本轮 Node 全跑通过。 | **已实现** |
| **694／GM-039**<br>查看大图预览时允许预取下一张高清预览图以便快速切换。 | WW/PreviewDialog.vue:194—:201 只为 next 登记预取，末张直接返回；PV/routes.js:55 → cache.prefetch:57 → 同一 get:58。 | TE/preview.spec.js:67「694 打开预览即预取下一张（末张不预取）」；TI/preview/preview-cache.test.js:38、:48、:66 验同一 get、失败重试及在途去重；均本轮运行。 | **已实现** |
| **695／GM-067**<br>排除动画类图片，包括Pixiv ugoira和动态GIF/WebP；静态WebP仍按普通图片处理。 | PV/hd.js:16、:38、:77、:91 先按字节定格式，再按块结构判动画；本地 :144、远端 :185 共用一判定器；routes:35 唯一 415 分支；Dialog:157 映射提示。 | TU/preview/preview-format.test.js:37、:45、:52、:67；TI/preview/hd-fetch.test.js:102、:123；本轮 CONTENT_WEBP=true、CONTENT_PNG_ZIP_URL=false、ANIMATION_HTTP=415、ANIMATION_BROWSER 无图且如实提示。 | **部分：预览面已实现；封面／列表管线排除归 @B06（方案:355）。** |
| **696／GM-114**<br>图片卡片提供在Windows资源管理器中定位其本地原始文件的操作。 | WW/CardActions.vue:14 发 reveal；Page:349—:352 调既有端点；WF/routes.js:64—:76 → view:65 → repository:139 → reveal.js:13、:23。 | TI/waterfall/routes.test.js:35「696 资源管理器定位」；TE/waterfall.spec.js:196「24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）」实断言 explorer 数组参数，本轮 22 passed。 | **已实现（M2 交付，本 M 回归）。“不涉及”仅指非本 M 新增主落点，不能解释为工程不适用。** |
| **697／GM-116**<br>保留旧项目现有瀑布流列数/布局控制方式，不新增另一套列数设置。 | SW/SettingsDialog.vue:15—:22、:76—:80 全 16 档；:131 回填，:146 保存；WF/prefs.js:41—:44；SW/store.js:301 无值信号；WW/Page:132、:179 重读；layout-model.js:13—:19 处理自动。 | TE/waterfall.spec.js:339 整表 toEqual、12 列即时／刷新／回填／回自动；TI/waterfall/prefs-restart.test.js:56；本轮 COLUMNS_RANGE missing=[]、9／20 matchingRadioOptions=1，COLUMNS_BROWSER 9／20／0 均正确。 | **已实现** |
| **698／GM-117**<br>保留旧项目现有的大图预览键盘、鼠标快捷操作，不擅自增加新按键。 | WW/preview-model.js:60、:72 的键集与守卫；Dialog:53 单一 GATE_MS，:164 单一静默门，:181 在无动作键过滤前重设，:189 独立轮门；Image:11、:24 为背景关／切工具条。 | TU/waterfall/preview-model.test.js:29、:37；TE/preview-keys.spec.js:61、:84、:91、:204、:223，本轮 9 passed；完整 KEYUP_TRACE 与独立轮门输出见 §5。 | **已实现** |
| **699／GM-125**<br>大图预览页面点击下载只下载当前所看图片，不自动跳到下一张。 | WW/PreviewToolbar.vue:30—:41、:81 只有 2/3/4；Dialog:151—:154 读取当前 card 载荷，发事件并明确执行未接入，不 step、不 close；Page:371 仍为空接缝。 | TE/preview.spec.js:84「699 下载只作用于当前所看图片：不前进、不关闭、如实回执」；TU/waterfall/preview-model.test.js:72 验点击瞬间角度；本轮通过。 | **部分：入口／载荷／不前进已实现；下载执行、选档和落盘 @B06（方案:352），未称已下载。** |
| **700／GM-127**<br>关闭大图预览后，瀑布流保持旧软件现有的返回位置/滚动恢复行为；不新增强制定位最后预览图、强制回顶部等新规则。重构时由 WorkBuddy 根据旧代码核实具体细节并保持一致。 | WW/WaterfallPage.vue:366—:367 关闭只置 preview=null；Dialog:119 发 close，:105 销毁监听；无新增关闭定位写点。 | TE/preview.spec.js:97「700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图）」：:118 明确非页首，:124 差≤2px；本轮 13 passed；src 中恢复策略关键词搜索见 §4。 | **已实现** |
| **701／GM-140**<br>保持旧项目现有大图预览放大缩小交互方式。 | WW/preview-model.js:77—:85 四档；Dialog:125—:136 单点写缩放态，:129—:132 同点归零角度／位移；step:142—:149 不写缩放；Image:80 唯一位移复位方法、:108 拖动。 | TU/waterfall/preview-model.test.js:51、:58；TE/preview-keys.spec.js:115、:142（701-a）、:165（701-b），本轮 9 passed；本轮独立回读冻结:9391—:9405、:9475—:9478、:9493—:9496、:9573。 | **已实现** |
| **702／GM-162**<br>高清预览优先使用本地已有的对应完整图片原图。 | WF/repository.js:106—:135 按作品页给 relPath；PV/hd.js:136—:145 直接 readBytes；http/routes.js:70 经 reveal.absolutePathOf 唯一路径构造点。 | TI/preview/hd-fetch.test.js:59「702 本地已有原图优先：直接读盘，一次上游都不发」、:72 读盘失败如实；本轮通过；TE/preview.spec.js:52 和 HD_REPLACEMENT 真实解码宽度 2。 | **已实现** |
| **703／GM-195**<br>高清预览缓存按既有容量限制与自动淘汰管理，不提供多余的手动清理入口。 | PV/cache.js:63 仅暴露 get/prefetch；PV/routes.js:25—:59 仅两个预览端点；无 clear/purge UI、端点或缓存表。 | TI/preview/preview-cache.test.js:150「703 无清理入口：模块只暴露 get／prefetch，无 clear/purge/delete/reset」本轮通过；源码接口清单与负向搜索相符。 | **已实现** |
| **704／GM-203**<br>若后台高清预览已完整取得该图片可作为正式原图的内容，用户点击下载时可复用现有已获取的原始内容。 | PV/cache.js:29—:38 命中返回已取得的同一原始 result（含 body），不再取上游；没有第二缓存或二次格式转换。 | TI/preview/preview-cache.test.js:28「704 已取得即复用：第二次取图不再触上游，返回同一结果」本轮通过。 | **部分：复用读面已实现；“点击正式下载”的消费者 @B06（方案:350）。** |
| **705／GM-204**<br>高清预览原图正在获取时，用户点击正式下载可复用同一原图请求，避免重复网络获取。 | PV/cache.js:40—:53 按 workId＋pageKey 复用同一在途 Promise；finally 清在途条目，失败不缓存。 | TI/preview/preview-cache.test.js:66「705 在途共享：同一 (workId,pageKey) 并发两次只发一次上游」、:86 不同页独立，本轮通过。 | **部分：同请求共享已实现；正式下载消费端 @B06（方案:350）。** |
| **706／GM-205**<br>关闭大图预览不会终止已启动的高清缓存获取；已点击正式下载时共享任务完成并保存到1an。 | PV/cache.js:42—:53 完成后入缓存，无关闭取消路径；WW/Image:63 只取消提交资格，不 abort；服务端异步获取与 UI 生命周期分离。 | TI/preview/preview-cache.test.js:155；本轮真实 HTTP 断连探针 HTTP_DISCONNECT：upstreamCalls=1、cached=true、clientClosed=true。不是只凭“放弃 await”推断实际断连。 | **部分：“关闭不终止获取”已实现；“已点击正式下载时共享任务完成并保存到1an” @B06（方案:351）。** |
| **707／GM-225**<br>大图预览打开时冻结其上/下张导航序列，后台瀑布流新图更新不改变当次预览顺序；下次打开用最新顺序。 | WW/preview-model.js:40 返回 items.slice；Page:360—:367 仅在打开时建 cards、关闭置 null；Dialog:74 只消费该快照，不跟 items 重排。 | TU/waterfall/preview-model.test.js:79「707 序列快照：打开时浅拷贝，后台 items 变化不改当次顺序；重开取最新」本轮通过；没有冒称 707 浏览器用例已存在。 | **已实现** |

### 1.1 漏句与归属自查

机读集合＝663＋690—707，19 个不同 seq，重复0、缺0；本报告主表恰19行。700 的两句均保留，706 的“保存到1an”、707 的“下次打开”均没有省略。原文 choice 已逐项读过，不以方案摘要替代原文。

按完整义务行计：**13 已实现、6 部分、未实现整行0、工程不适用0**。六项部分中：

- 695／699／704／705／706 的未交付子段分别已有方案:350—:355 的 @B06 指向，不是本轮阻断；不写成正式下载或封面排除已交付。
- **691 的解码失败子段是本 M 当前缺漏 S-07，不能推给 @B06。** 691 另有低清封面本体归属:354，但它与本次原图显示失败无关。
- 696 的“不涉及”只可作为“不是本 M 新增主落点”的施工归类；它适用于本工程，现有产品行为和在用测试均存在，规则状态应如实写已实现。
- 搜索反证：PV 的真实路由清单只有 GET hd 与 POST prefetch；Page:371 是空 download 接缝，没有正式下载执行；WW/WaterfallCard.vue:11 仍为同款占位背景，封面管线未被冒称完成。S-07 的解码处理零命中搜索及可达反例详见 §5.7。

本轮是批次第一段终局闸，未执行 B00—B12 全部完成后的 536＋19 行终局勾选，也不以 fill.json 的旧状态替代当前源码证据。

### 1.2 同批接收项

| 接收项 | 当前实现与本轮证据 | 判定／边界 |
|---|---|---|
| B05-R1／seq101 | PV/cache:31、:36、:45；TI/preview/preview-cache.test.js:135「B05-R1 TTL 24h：过期即视为未命中并重取；命中不续期」，本轮 Node 通过。 | 24h 从成功写入起算，命中只调 LRU，不续期。 |
| B05-R2／seq598 | PV/hd:160—:188 只经 classifyOutcome／previewFallbackPermitted；TI/preview/hd-fetch.test.js:134、:158、:181，临时同页许可、不同页拒绝、永久失败收口，本轮通过。 | 不改正式选源；Y/D/P 候选消费路径仍成立。 |
| seq41／G-CAND-46、seq51／G-CAND-56 | 本轮打开 G_CURRENT_EFFECTIVE_CLEAN.json 原件：必须有中文辅助译文与真实成功／失败／选文证据，禁止自定义纠错词典。main:45 await 后才 :46 new Vue；tag-cn:15—:24 单点取表／失败放行；Toolbar:58、:94 原文恒显。TU/waterfall/tag-cn.test.js:33/:47/:61/:71、TE/tag-display:34/:45/:52/:70/:110/:133，本轮均运行。 | B05-R3 译表就绪顺序已成立；挂起600ms及三类失败探针见 §5.6。不新增标题／简介管理面或第二词典。 |
| seq1040／GENERAL G13 | 本轮打开 GENERAL_LOCKED.json:47—:48；WW/Toolbar:49、:182—:205 沿详情标签位，卡片不加标签信息区；TE/tag-display:152，本轮通过。 | 展示面成立；移动位置切换设置的观察见 R15，不虚构其已实现。 |
| seq2／5／6 外链接收段 | WF/domain:24 → view:26 输出注册站点 siteOrigin；WW/external-links:22/:30/:39 三构造点；TI/waterfall/external-links:21/:33/:43/:53/:63、TU 同名测试及 TE/tag-display:164/:178/:188/:197，本轮通过。 | p.source 为空不意味着无站点；四类真实字段探针见下。P 无标签页不猜 URL。 |
| REQ-D019-1／4 前半 | WW/preview-model:23/:33/:90 与 Dialog:129—:136；TU/preview-model:58/:72，TE/keys:91/:165 本轮通过。 | 旋转实时角度及下载载荷已交付；.rot、正式下载产出仍 @B06。未越权运行 rotate-download.spec.js，也不引用其历史通过数。 |

另做无落盘探针：仅用 SQLite :memory:；真实 Y/D 客户端解析本机响应→真实 createAdmission→仓库／视图→真实三个外链函数。站点取迁移种子及 createAdapterRegistry，未把内容回链手工改写成站点；未访问外站。实际 stdout：

~~~text
LINK_REAL_FIELDS {"source":"Y","pSource":"https://www.pixiv.net/artworks/777","siteOrigin":"https://yande.re","tag":"https://yande.re/post?tags=touhou","post":"https://yande.re/post/show/9001","backlink":"https://www.pixiv.net/artworks/777"}
LINK_REAL_FIELDS {"source":"Y","pSource":null,"siteOrigin":"https://yande.re","tag":"https://yande.re/post?tags=touhou","post":"https://yande.re/post/show/9002","backlink":null}
LINK_REAL_FIELDS {"source":"D","pSource":"https://www.pixiv.net/artworks/777","siteOrigin":"https://danbooru.donmai.us","tag":"https://danbooru.donmai.us/posts?tags=touhou","post":"https://danbooru.donmai.us/posts/9003","backlink":"https://www.pixiv.net/artworks/777"}
LINK_REAL_FIELDS {"source":"D","pSource":null,"siteOrigin":"https://danbooru.donmai.us","tag":"https://danbooru.donmai.us/posts?tags=touhou","post":"https://danbooru.donmai.us/posts/9004","backlink":null}
~~~

## §2 方案 v3.2 与两张变更单

### 2.1 必要差异与现值

重新读取方案全文及两单。状态登记实际在方案 **§2（:38）**，§3 是依赖顺序；按实际登记表审核，不因编号转述计阻断。

| 单号／句 | 当前方案精确落点 | 源码／原件核对 |
|---|---|---|
| change-1① | :47：切图不改缩放态，退出放大由 zoom-out 触发并归零角度与位移。 | Dialog:142—:149 不写 scale；:129—:132 同点归零；冻结:9391—:9405、:9493—:9496。 |
| change-1② | :205：indexOfCard 按 cardInstanceKey 定位，调用方保证存在，无缺项回退。 | preview-model:46—:48 直接 findIndex；Page:361—:362 的卡来自同一 items。不得反向要求实现补0或猜首张。 |
| change-1③ | :238—:239：位移复位点＝zoom-out，与角度同点；切图复位可保留。 | Image:80 唯一复位方法，:88 与 Dialog:132 两处真实调用，无外部直接写子字段。 |
| change-2① | :172：isAnimatable({bytes})，只按已得字节判定。 | hd:91—:96；:144/:185 仅传 bytes。 |
| change-2② | :183：pages[目标序号]，缺目标页不可用，不跨页顶替；缺省单页取0。 | hd:108—:110、:124—:125；本轮 MISSING_P1／DEFAULT_P0 实跑。 |
| change-2③ | :187—:190：字节定格式后按该格式块结构判动画，声明／扩展名不覆盖。 | hd:16/:38/:77/:91；本轮错配内容输出与格式单测。 |
| change-2④ | :250：首次立即生效，其后每个事件重设静默窗口，静默满500ms再武装。 | Dialog:164—:171；:181 先于 :182；冻结 debounce:5326—:5336、两通道:9535/:9540。 |

两单实质分别为三处／四处必要内容，另有标题版本与文首指纹元数据。解释、影响面和五项表态不被当成新增产品规则。change-2 动画首行用括注、门句用省略号描述，**不是每格均可直接套用的完整逐字补丁**；实际新句核心与方案一致，旧句复算便利问题记 R22。

### 2.2 独立反向还原

本席无写入脚本剔除自指指纹行，反替 change-2 的四组内容（动画组含四行）及标题，得到 v3.1 正文；再反替 change-1 三组及标题，去掉文首新增空行，得到 v3 原始全文。每个替换唯一命中；没有读取禁用 tag、旧工程或旧补丁链。当前实际输出：

~~~text
FULL {"bytes":63664,"lines":443,"sha256":"ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29"}
BODY {"bytes":63385,"lines":442,"sha256":"e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44"}
REVERSE_V31_BODY {"bytes":63097,"lines":442,"sha256":"8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd","match":true}
REVERSE_V3 {"bytes":62848,"lines":440,"sha256":"b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea","match":true}
REVERSE_MATCHES 13
~~~

动画旧首行按真实“isAnimatable，纯函数，按内容而非扩展名”还原；没有用近义句冒称逐字证明。13 次字符串替换包括标题、动画组分行及空行，不代表13项业务变更。两次摘要命中证明声明差异组以外正文未动；当前文首记录的正文指纹亦独立匹配。

### 2.3 对已判项的影响

两张变更单本身未增加或删去19条原文义务；691／695／698／701 的既有整改范围与原件一致。697 恢复完整原有档位、seq41 落实预热，不需把已准许的范围改窄。

**本轮新反例推翻了此前“691整行已实现”的判定，现为部分，S-07阻断。** 触发点是浏览器解码失败，不是请求代次资格复发，也不是两单引入的新规则。其余主表判定按当前证据重核；五项 @B06 部分保持真实归属。没有因文书简写、编号或旧报告计数推翻功能判定。

## §3 gate 独立复跑实输出

### 3.1 Node 与体积

命令：node --test。本轮实际尾部：

~~~text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18822.0138
EXIT=0
~~~

src/tests 代码扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 按原始字节统计：

~~~text
CODE_FILES=423 OVER_20000_COUNT=0
~~~

最大五件：TE/waterfall.spec.js 19939 B；src/server/crawl/repository.js 19819 B；TI/waterfall/view.test.js 19732 B；TI/crawl/counters-settlement.test.js 19506 B；WW/WaterfallPage.vue 19135 B。未压缩、未生成代码绕限。

### 3.2 四校验器

~~~text
node tools/verify-batch-plan.mjs
PASS V1–V7
BATCH_PLAN_EXIT=0
node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
SCHEDULE_EXIT=0
node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
BATCH_TABLE_EXIT=0
node tools/verify-readers.mjs
PASS ZERO-READER keys=951
READERS_EXIT=0
~~~

### 3.3 四个指定单文件 e2e

每个文件分别起一次 Playwright，均只访问各自 waterfall-env 真实进程内服务和临时真库。已重新读取仓内配置及现有 %TEMP%/b05-m4-r4-pw.config.mjs：相同 testDir、chromium／Desktop Chrome／系统 chrome，后者只省略这些 spec 不消费的全局 webServer。复用现有配置，未新建配置、未修改用例或夹具。

cwd=D:/tmp，让 proof.js 既有相对截图路径落临时目录；因此本轮没有重复上一轮仓内截图 EPERM，也没有启动全局主服务。四命令各以以下形式执行，SPEC 分别取下表文件，N＝1…4；已清空本进程代理环境：

~~~powershell
node 'D:/program files/tools/codeg-YDP/node_modules/@playwright/test/cli.js' test waterfall/SPEC --config "$env:TEMP/b05-m4-r4-pw.config.mjs" --reporter=line --output D:/tmp/b05-m4-second-review-r6-e2e-N
~~~

| SPEC | 本轮实际末行 | 退出码 |
|---|---|---:|
| preview.spec.js | 13 passed (21.1s) | 0 |
| preview-keys.spec.js | 9 passed (23.3s) | 0 |
| waterfall.spec.js | 22 passed (20.8s) | 0 |
| tag-display.spec.js | 11 passed (16.0s) | 0 |

**合计55例，仅这四个文件；没有运行全量 e2e。** S-07 的坏图解码输入不在这55例中，故“55 passed”与存在该阻断并不矛盾。

### 3.4 用例名回读（超过8条）

以下均重新打开实际测试体，并在本轮各文件运行输出中看到相同标题：

| 文件:行 | 实际用例完整名称 | 本轮关键断言 |
|---|---|---|
| TE/preview.spec.js:42 | 690 点击封面在软件内部打开大图预览（不离开瀑布流页面） | URL不变、canvas可见、1/N。 |
| :52 | 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先） | blob src、图可见、占位0；解码有效宽度另由本轮探针补证。 |
| :165 | 691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃） | 旧拒绝后 notice=0、当前图仍在。 |
| :190 | 691 关闭后迟到的成功不新建 blob URL | 关闭后释放响应，创建计数不增加。 |
| :219 | 691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL） | :257/:258、:277/:278/:282/:283。 |
| TE/preview-keys.spec.js:35 | 692 上一张/下一张严格按当前瀑布流顺序：首尾停住，不循环 | 前后次序及两端停住。 |
| :91 | 698/701 放大态（非 FitToPage）不换图；退出放大归零角度 | Original键轮均挡，退出归零再恢复。 |
| :115 | 701 四档缩放按原件 scaleImgStyleMap 取值 | 四档内联尺寸逐值相等。 |
| :142 | 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航 | :154 2/N，:156/:157档位／放大保留，:161独立轮3/N。 |
| :165 | 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图 | :185先80/60，:188先90°，:193/:194同点归零，:200守卫。 |
| :223 | 698 混合键序列：无动作键同样重设静默窗口，静默 500 ms 后恢复导航 | 右→400ms→q→200ms→右仍2/N，静默后3/N。 |
| TE/waterfall.spec.js:315 | 663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写） | auto两次、重载后锚点卡入视口；采样限度见R17。 |
| :339 | 697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表 | 完整值集、12列即时／刷新／回填、回自动3列。 |
| TE/tag-display.spec.js:70 | 41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应 | 挂起／边界／释放及 before=after 文本与Selection。 |
| :110 | 41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用 | 500 后原文、可交互和外链实参。 |

## §4 结构五条

### 4.1 依赖导出面与公开复位

PV/hd.js:8—:10 只消费 failure、sort-key、http-get 的已导出函数；cache 只收 fetchPreview；routes 只收 cache.get/prefetch。http/routes.js:55—:72 是唯一产品装配点，factsOf 指向同一个 waterfallDomain.repository.previewFacts，readBytes 经 reveal.absolutePathOf；不在 hd 内复制路径匹配、站点或 URL 解析。

WW/preview-model.js 只消费 cardInstanceKey；Image 只收 card/angle/mode/zoomed 并用模型导出；Toolbar 只用 external-links／displaySourceRow／translate。父侧只在 Dialog:132 调公开 resetOffset()，没有写 offsetX/offsetY/reqSeq/objectUrl。对这些字段的跨文件搜索仅命中 Image 自身。

未出现依赖未导出内部符号、父侧过滤错误提示或显示后清洗。测试读取 DOM／组件实例作断言，不被当作产品运行时的跨组件接口。

### 4.2 每文件一句职责

| 文件 | 实际职责 |
|---|---|
| WW/preview-model.js | 提供预览身份、导航、键意图、缩放／下载载荷推导及唯一角度写接口。 |
| PV/hd.js | 取得指定作品页的可预览原始内容，集中本地／来源候选与动画排除。 |
| PV/cache.js | 管理预览内容的有限缓存、TTL、在途共享与同路预取。 |
| PV/routes.js | 处理两个预览端点的参数与 HTTP 响应。 |
| WF/domain.js | 装配一次 waterfall 仓库与视图并注入只读站点事实。 |
| WW/external-links.js | 构造三类详情外链及其打开动作。 |
| WW/tag-cn.js | 预热唯一译表并提供只读查表。 |
| WW/PreviewDialog.vue | 持有预览会话交互态并统一分派用户意图。 |
| WW/PreviewImage.vue | 显示取得的图像内容并管理 URL、请求资格和视觉位移。当前缺解码失败闭合，计 S-07 功能缺口。 |
| WW/PreviewToolbar.vue | 渲染详情工具条与标签并上抛交互意图。 |
| TE/preview-keys.spec.js | 验证预览导航、键轮静默门、缩放与复位。 |

WaterfallPage.vue 19135 B，新增仅预览开关／快照接线和列数订阅，HD、缓存、门、译表、外链计算均未塞入该文件。其职责仍是当前瀑布流页面及页面级动作编排；体积余量记 R06，不在本轮凭假设先拆新文件。

### 4.3 extends

本轮全仓代码搜索实际仅两处：

~~~text
src/server/library/renamer.js:37: class UndoFailure extends Error
tests/unit/web/exit-flow.test.js:51: class CountingSource extends FakeEventSource
~~~

两处均在 ledger/legacy-audit.md:89—:96 已登记，是本 M 之前的存量；M4 新文件、相关修改源码及 git diff 新增行均未新增 extends。测试假类完整列出，不把“当前全仓有2处”偷换成“本 M 新增2处”，也不替存量整改提前销账。

### 4.4 状态纪律

| 当前持有者／写点 | 登记依据 | 本轮读写核对 |
|---|---|---|
| PV/cache.js:14 entries、:15 inflight、:16 totalBytes | 方案:42—:44 的同一 cache 实例持有者 | entries 的字节汇总属于同一缓存事实；get/evict/finally 收口；产品构造点 http/routes:72 一处。 |
| WW/preview-model.js:16 angles；:23 rotate90、:33 resetAngle | 方案:48，继承M2角度持有者 | CardActions／Masonry、Dialog／Image、下载载荷均经接口读写；不另存组件角度。 |
| WW/tag-cn.js:8 map，:20 整体写 | 方案:49 | main:45 唯一生产预热；Toolbar:95 只读。方案多写 ready 字段是 R09，不要求实现加无消费者状态。 |
| SW/store.js:76 columnsRevision、:299 columnsListeners | 方案:52，既有 store 持有者 | :301 成功通知，:307 订阅，Page:132/:135装卸；计数／订阅表不携带列数。 |
| WF/routes.js:25 装配时 tagCn | 方案:50 | 启动读一次只读表，端点只返回；无第二可变词典。 |
| sqlite ui_pref 的 waterfall_columns 等既有键 | 方案:51 | prefs唯一校验、ui-prefs唯一写者，Settings与Page分草稿／渲染，不新增键或仓库。 |
| Page:90 preview.cards；Dialog:64/:65/:66/:67/:69/:70；Image:43 | 方案:45—:47/:53及:55明确的实例瞬态范围 | 序列／索引／缩放／提示／两门／URL与reqSeq分别按组件生命周期管理，销毁清timer、作废请求、revoke。S-07不是新持有者漏登，仍按同一功能缺口计一次。 |

HD 的 seen/candidates/failure、仓库的临时 Map 仅为单次调用局部变量；domain／external-links 的路径配置是只读配置，无新增跨请求可变持有者。main 的既有 errorReport 等 M3 持有者没有因本次 await 新增状态。

测试的 env/ids 在各 spec:8/:9，由 beforeAll:11 创建、afterAll:16 关闭，是独立测试环境句柄，不持产品状态或跨 spec 共享业务事实；proof.js:17 的截图序号属于既有测试设施。未发现未登记的新增生产模块／闭包状态持有者。

### 4.5 单一权威

| 规则 | 唯一实现与消费 |
|---|---|
| 高清原图 | PV/hd.js:132 fetchPreview；路由／预取均经同一 cache；没有另起前端取源或绕过 http-get 的外网取图。 |
| 列数 | WF/prefs.js:41唯一值校验＋ui_pref持久权威；Settings:76唯一产品选项集，Page:179唯一布局消费映射；信号不带值。 |
| 角度／位移复位 | preview-model:33唯一角度归零接口；Image:80唯一位移复位方法；Dialog:129—:132为退出放大的组合调用点。初始化0不是第二复位实现。 |
| 外链 | external-links:22/:30/:39分别构造标签／作品页／内容回链；站点只来自 registry→domain:24→view:26。 |
| 静默门 | Dialog:53唯一 GATE_MS、:164唯一 passGate；两个实例字段分通道；keyIntent不计时。 |
| 启动就绪 | main:39—:46唯一 bootstrap 顺序；译表在 tag-cn:20唯一写。没有 ready 旁路、第二换表或选区修补。 |

## §5 五轮整改最终形态与新阻断

### 5.1 S-01：请求代次资格——原问题闭合

Image:90领取递增序号，:71—:72唯一资格判定，:94/:100/:103覆盖响应、Blob和异常三路；:63销毁自增。当前代码没有 dead＋card 双资格、父侧过滤、显示后回滚或关闭 abort。

本轮提取真实 SFC 方法，仅替换 fetch／URL／window 边界。当前有效新代实际提交，旧失败／成功均不能回活；销毁卡在 Blob 等待阶段也不能新建 URL。最终脚本 EXIT=0，实输出：

~~~text
ABA_REJECT {"noticeEvents":0,"created":2,"revoked":1,"currentUnchanged":true,"newGenerationCommitted":true}
ABA_AFTER_CLOSE {"created":2,"revoked":2,"unreclaimed":0}
ABA_SUCCESS {"noticeEvents":0,"created":2,"revoked":1,"currentUnchanged":true,"newGenerationCommitted":true}
ABA_AFTER_CLOSE {"created":2,"revoked":2,"unreclaimed":0}
DESTROY_LATE {"created":0,"noticeEvents":0}
DESTROY_BLOB_PHASE {"created":0,"noticeEvents":0}
HTTP_DISCONNECT {"upstreamCalls":1,"cached":true,"clientClosed":true}
~~~

最后一条另经真实 HTTP 断开，服务端完成后命中同一缓存；http-get 自身的既有请求超时不等于“关闭预览取消缓存”。没有永久拒绝新代的反向假绿。S-07是随后浏览器解码的另一失败阶段，不把 S-01 的旧请求复活问题重新计一次。

### 5.2 S-02／S-03：内容权威与对应页——原问题闭合

hd:91—:96先字节格式再按该族结构判动画；:144/:185两生产调用共用；415只由 routes:35 的 animatable_excluded 来。hd:124仅目标索引，:125缺页给null；pageIndexOf:108保留空key取0，没有猜页或跨页回退。

~~~text
CONTENT_WEBP {"declaredGif":true}
CONTENT_PNG_ZIP_URL {"animatable":false}
MISSING_P1 {"ok":false,"reason":"no_source","hits":[]}
DEFAULT_P0 {"ok":true,"source":"P","hits":["/p0.png"]}
ANIMATION_HTTP {"status":415,"body":{"error":"animatable_excluded"}}
ANIMATION_BROWSER {"notice":" 动画类图片已排除，不提供预览 ","images":0,"placeholder":1}
~~~

declaredGif=true 表示实际 ANIM WebP 在声明为 GIF 时仍判动画，不是采用声明类型。目标页探针使用本机真实原图端点和适配器返回边界。hd-fetch 全部15条及格式单测均在本轮 Node 全跑内通过；Y/D/P候选、同页临时许可与永久失败收口未被放宽。

### 5.3 S-04：完整事件静默门——原问题闭合

本轮重新读取冻结 debounce:5326—:5336、onWheel:9535和onKeyup:9540；每次事件重设窗口。Dialog:181先重设门，:182才滤无动作键；轮在:189用独立字段。

~~~text
KEYUP_TRACE {"time":1000,"key":"ArrowRight","navigation":["next"]}
KEYUP_TRACE {"time":1400,"key":"q","navigation":["next"]}
KEYUP_TRACE {"time":1600,"key":"ArrowRight","navigation":["next"]}
KEYUP_TRACE {"time":2200,"key":"ArrowRight","navigation":["next","next"]}
GATE_CHANNELS {"keyboardThenWheel":3,"independent":true}
~~~

最后3次＝两次键导航＋独立轮门一次，不是 q 导航。keys:204／:223均本轮通过；f/F无收藏实现，a/A/d/D固定别名、可改键解析、Original放大守卫不变。Esc关闭必销毁该实例，关闭后沿用原门的消费者不可达，不造额外计时。

### 5.4 F-1／F-2：缩放与复位——原问题闭合

冻结:9391—:9405 的切图路径不写 imgScaleState；:9475—:9478旋转改 FitToPage并加90°；:9493—:9496退出放大归零并释放拖动；:9573按scaleOn切两种容器。本轮已独立回原件，未靠变更单自洽替代。

Dialog.step:142—:149不写scaleOn／scaleMode，无第三态／旁路；Original放大禁键轮仍由canNavigate负责。zoom-out:129—:132与角度同点经公开resetOffset归零；只有Image:80实际归零位移。

本轮701-a／701-b实跑通过。若回退F-1，keys:156档位active和:161独立轮继续到3/N会红；若删回F-2复位调用，:185先证明的80/60位移将留存，:194的translate(0px, 0px)会红。:200同时守住Original放大禁换图。不是只看按钮数量。

### 5.5 S-05：列数档——原问题闭合

设置选项与冻结:8751全16档相等，:8752仅virtual过滤；:8833—:8835是实际选择动作。未改小prefs值域，未加第二控件。Settings:153—:158只在成功后发无值信号；Page:132/:181重读同一偏好，0走自动。

~~~text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"missing":[]}
COLUMNS_CONSUMER {"value":9,"rendered":9,"draft":9,"matchingRadioOptions":1}
COLUMNS_CONSUMER {"value":20,"rendered":20,"draft":20,"matchingRadioOptions":1}
COLUMNS_BROWSER {"value":9,"immediate":"repeat(9, 1fr)","refreshed":"repeat(9, 1fr)","backfillChecked":true,"radioOptions":16}
COLUMNS_BROWSER {"value":20,"immediate":"repeat(20, 1fr)","refreshed":"repeat(20, 1fr)","backfillChecked":true,"radioOptions":16}
COLUMNS_BROWSER {"value":0,"immediate":"repeat(3, 1fr)","refreshed":"repeat(3, 1fr)","backfillChecked":true,"radioOptions":16}
~~~

浏览器探针只在内存API边界给值，不冒称数据库证据；真库刷新保持由waterfall:339与prefs-restart:56承担。:349整表toEqual替换错误count=9是改对，不是放宽。

### 5.6 S-06：预热与失败放行——原问题闭合

main:45 await先于:46 new Vue；tag-cn:18非2xx直接return，:21—:23捕获fetch／JSON拒绝后正常落定。唯一写点:20必在可交互根实例之前，没有第二词典、父侧补偿或后置选区清洗。

本轮独立Chrome探针在确认译表请求已挂起后等600ms，再观察交互边界；释放后首帧含译文，选中再等600ms，after不重新选择：

~~~text
LATE_TAG_BOUNDARY {"requestSeen":true,"heldMs":600,"whileHeld":{"shell":0,"cards":0,"preview":0}}
LATE_TAG_SELECTION {"before":{"text":"touhou [ 东方 ]","selection":"touhou [ 东方 ]"},"after":{"text":"touhou [ 东方 ]","selection":"touhou [ 东方 ]"},"unchanged":true}
TAG_FAIL_BRANCH {"failure":"HTTP_500","text":"touhou","interactive":true,"opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]]}
TAG_FAIL_BRANCH {"failure":"FETCH_REJECT","text":"touhou","interactive":true,"opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]]}
TAG_FAIL_BRANCH {"failure":"JSON_REJECT","text":"touhou","interactive":true,"opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]]}
~~~

挂起期没有可选标签，不能虚构“已先选中原文”；新顺序把交互边界排到取表落定后。三类已失败请求都放行、原文可用；未返回的请求仍在预热，不以虚构超时回退替代真实失败判据。指定tag-display的两个新例及其余9例均本轮通过。

### 5.7 新阻断 S-07：HTTP成功后的真实图像解码失败未闭合

**依据与归属。** 这是691当前M的图像显示失败路径，属于方案:309“保持占位、不渲染破图、出现如实原因”及Image现有显示职责。不是要求新增内容格式判定器、文件完整性扫描或封面管线。能到达的浏览器error不是“上层已保证可解码”的重复校验；现行HD只识别格式／动画，没有保证HTMLImage一定解码成功。

**源码定位。**

- WW/PreviewImage.vue:13仅以!objectUrl决定占位，:17决定是否挂img。
- :93—:100的try/catch只覆盖fetch和Blob；:101立即createObjectURL并赋值。原始字节可取得，不代表浏览器已解码成功。
- img模板:16—:25只有click／mousedown，没有error处理；真正的浏览器图像解码发生在此后，不进入fetch的catch:102—:104。Dialog只有:157接收error事件，没有自行过滤或补偿。
- 当前搜索反证：

~~~text
rg -n '@error|\.decode\(|naturalWidth|onerror' src/web/waterfall/PreviewImage.vue
# 无命中，EXIT=1
~~~

另搜preview_fetch_failed只见Image:96（HTTP非成功）和:104（fetch/Blob异常）；没有解码失败提交提示／回收当前坏URL的入口。

**本轮实跑。** 无文件写入脚本读取当前dist；其它首页API仅作内存输入，取图部分用**真实createHdFetcher→createPreviewCache→createPreviewRoutes→createHandler**。唯一替身是readBytes返回内容：work1为现有有效PNG的前24B（头部仍可识别PNG），work2为完整75B的同一2×2PNG。API原样返回，Node实际读取字节数与HTTP Content-Length共同核对，再由Chrome加载当前App／Image。

~~~text
DECODE_REAL_CHAIN {"workId":1,"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":1,"complete":true,"naturalWidth":0,"naturalHeight":0,"placeholder":0,"notice":null}
DECODE_VALID_CONTROL {"workId":2,"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"naturalHeight":2,"placeholder":0,"notice":null}
~~~

这是当前有效代、当前作品、HTTP200、Blob成功后的解码失败：image.complete=true但宽高为0，img节点仍留着，占位0、提示null。可能显示为空白，不需要把它夸称为“肉眼可见破图图标”才成立。完整内容对照正常显示，排除了浏览器／探针一概不能显示的假反例。URL在关闭时仍由原release回收，本席不把它夸称为关闭后永久泄漏。

该反例脚本EXIT=0表示成功观察并核对现状；对业务验收谓词“失败应占位＋如实提示”而言明确为红，不是验收通过。完整脚本见§8.3。

**为什么55个e2e绿仍阻断。** 既有691成功用例用有效PNG，失败用例是HTTP404／请求拒绝，销毁例也是请求生命周期；没有提供HTTP200、能被嗅探成PNG但实际不可解码的输入。S-01—S-06与F-1／F-2没有复发，不能因此宣称全部失败路径闭合。

**解除判据。** 在现有Image显示职责内闭合真实解码失败：仅当前有效代可提交失败；当前坏图回到占位并给既有如实失败提示，相关URL得到回收；随后有效新代仍能正常显示。切卡／关闭后的迟到图像失败不能污染新图或新提示。用同一24B坏PNG与75B有效PNG作反例／对照，不放宽现有生命周期、701或静默门断言；不把处理移到父组件，不造第二格式／动画判定器、第二词典、猜页、统一超时或显示后清洗链。无需新建产品文件。

**S-07计一个功能阻断。** 不重复拆成服务端、CSS、URL或S-01多条，也不将其塞进观察。

## §6 观察与残留

以下逐条重新判历史观察。**本轮26项去重观察均不阻断；唯一阻断是S-07。** “可接受”不等于凭空补出测试覆盖；已解决问题不计入这26项。重复出现的同一事实只映射一次R编号，正常设计与历史证据边界的接受说明不额外重复计数。

### 6.1 当前去重观察清单

| 本轮号 | 事实 | 当前判定 | 当前实读／实跑依据 |
|---|---|---|---|
| R01 | 707 浏览器例／方案锚 | 仍挂，可接受 | TU/preview-model.test.js:79 与 Page:361 证明实际冻结；两个预览 spec 无 707 用例，方案:325 的 e2e 名称落空。只认本轮实际单测，不把缺测试规格等同功能缺失。 |
| R02 | 690 标准 spec 未 spy window.open | 仍挂，可接受 | TE/preview:42 只断言 URL 与站内界面；本轮额外 INTERNAL_PREVIEW 实测 windowOpenCalls=0。功能证据已补，固定 spec 的观察精度仍如实保留。 |
| R03 | 415 标准浏览器用例缺席 | 仍挂，可接受 | 本轮真实 HTTP=415 及 ANIMATION_BROWSER 已验证提示／占位；仓内仍无专门 415 e2e。与新 S-07 的 HTTP200 解码失败完全分开，不能互相抵消。 |
| R04 | 方案 HD now 参数 | 仍挂，可接受 | 方案:168 仍列 now；hd.js 无时间消费者，TTL 时钟在 cache:9。不为文字补一个无用途参数。 |
| R05 | P 标签 button 与“不渲染”文字 | 仍挂，可接受 | Toolbar:50 仍为 button；external-links:22 对 P 返回 null，:109 不打开；冻结:9282—:9289 同样仅 Y/D 动作。未造 P URL，属于外观／方案措辞差异。 |
| R06 | 文件余量 | 可接受 | 本轮 waterfall.spec.js 19939 B，余61；Page19135，余865；crawl/repository.js19819，余181。WF/repository 不是19819 B。当前代码超限0，后续按功能边界安排。 |
| R07 | 694 e2e 只数预取请求 | 仍挂，可接受 | TE/preview:67 验下一张和末张；同一路径少取一次由 TI/cache:38/:66 实测，路由源码接线成立，不冒称浏览器例单独证明所有上游去重。 |
| R08 | 方案两处缩放简写漏位移 | 仍挂，可接受 | 方案:47失效列、:251未穷举位移；:47生命周期列及:238—:239已明确，当前 Dialog:129—:132 同点归零。文字不另构成产品规则。 |
| R09 | 方案契约旧字段／多余枚举 | 仍挂，可接受 | 方案:237 写 url、:240 写 translated/step，:207 列 toggleToolbar，:235 列 not_ready，:49 写 ready；现实现用 card、纯查表、鼠标 toggle，且无第三提示生产者。生产两端同形，不要求加空 prop、ready 位或无用分支。 |
| R10 | 施工／整改报告的时点与描述精度 | 可接受 | 旧施工基线、Node/e2e计数及最大新增文件字节已过期；“只追加”未列新增 PNG_2PX import 等。现行报告不是运行证据；本轮提供新实值，不改旧报告来伪造历史。 |
| R11 | 方案用例简称／迁移锚 | 仍挂，可接受 | §6 的短名称并非实际可执行标题，导航族已迁 keys；本报告 §3 按实际完整标题与行号核读。707 的不存在用例归 R01，不重复计数。 |
| R12 | 701-b 合成鼠标事件 | 可接受 | keys:179—:181 调真实三个处理器，:185 先证位移，再 :193—:194 证归零；未直接写子字段。未额外证明所有拖动中的组合交互。 |
| R13 | POST 预取未逐项标选择 | 可接受 | PV/routes:50、cache:57 真实只登记同一 get；传输方式的文书标记不构成第二队列或功能缺口。 |
| R14 | 替代方案未逐项穷举 | 可接受 | 方案 P1—P13 已列取舍与理由；现行接口／调用链可核，不因散文未穷举另一切法增加阻断。 |
| R15 | 移动浮动标签位置 | 仍挂，可接受 | Toolbar:182—:193 使用详情标签构件，未建位置切换设置；本轮 tag-display:152 只证展示位置，不声称移动设置开关已交付。 |
| R16 | 真实 Y/P 来源探测限度 | 仍挂，可接受 | hd-url-probe.md 仅为历史 D 成功／Y、P受限声明；本轮不连外站／不使用凭据。Y/D/P 协议消费和二进制通路由本机服务及边界输入验证，不称三源实网成功。 |
| R17 | F5 用例未先断言非零滚动 | 仍挂，可接受 | waterfall:315 有滚动、reload、锚点入视口及 auto 断言，但 reload 前未断言 scrollY>0；该例本轮实跑通过。700 的非零断言不移作本例的断言。 |
| R18 | 缓存单页用例标题含空串 | 仍挂，可接受 | TI/cache:94 标题说空串，实际仅缺省／null；cache:28、PV/routes:13/:55、WF/repository:107 当前均归一。标题证明范围小于文字，功能实现可核。 |
| R19 | P 作品页原件引用精度 | 可接受 | external-links:14 为 /artworks/，TI/waterfall/external-links:53 本轮通过；旧报告引用行号精度不改实际路径。 |
| R20 | preview-model 纯函数注释 | 仍挂，可接受 | :3—:4 称仅 resetAngle 写状态，但 rotate90:23 同样写 angles。两写接口实际职责和持有者明确；注释失真不另计结构阻断。 |
| R21 | 私有 siteOriginOf 无调用 | 仍挂，可接受 | external-links:17 小私有函数无调用；真实构造点用 displaySourceRow，没有第二份站点存储，也不是无调用方公开 API。 |
| R22 | 变更单2省略旧括注／整句 | 仍挂，可接受 | 动画首行旧括注和门句以括注／省略号列示，不是可直接套用的完整补丁；本轮反向还原精确命中两个旧正文摘要，实质差异集完备。 |
| R23 | 拆分后六处注释错位 | 仍挂，可接受 | preview:154/:188/:217，keys:140/:163/:202 仍与紧随用例不对应；整改报告“只加两处交叉引用”不精确。断言自身按 §6.3 逐条核，不用注释当判据。 |
| R24 | 三个测试 helper 重复 | 仍挂，可接受 | 两 spec 的 openHome/openPreview/indexText 各一份；它们是准备步骤，未形成第二份产品规则。未来维护空间观察，不要求本轮扩大文件改动。 |
| R25 | ABA 用例等待依赖可见时序 | 可接受 | preview:273 等图可见后 :277 验确有 B＋新代 A 两次创建，:282 验旧代成功不增 URL；本轮实跑通过。未用历史重复运行次数作为本轮证据。 |
| R26 | 新增 keys spec 的原范围偏差 | 可接受（记观察） | 曾超出整改 r3 原清单的事实保留；本轮明确纳入审核。按职责、断言、重复面和体积独立判可接受，见 §6.3；不单凭原授权偏差计功能阻断。 |

### 6.2 历轮逐项对应与销账

一审r1 O-A—O-L（亦为本会话r1 §6.1；r4 §6.1）：

| 旧项 | 本轮判定／落点 |
|---|---|
| O-A 707缺e2e | 仍挂，可接受 → R01。 |
| O-B 迟到响应／blob | 已解决：本轮ABA、销毁Blob阶段、2建2收及preview:219通过；不拿它遮盖独立S-07。 |
| O-C 690无window.open spy | 仍挂固定用例精度，可接受 → R02；本轮另有真实浏览器0次调用。 |
| O-D 415与文案无e2e | 仍挂固定用例精度，可接受 → R03；本轮HTTP及浏览器链补实际证据。 |
| O-E HD now | 仍挂，可接受 → R04。 |
| O-F indexOfCard回退文本 | 已解决：方案:205、模型:46、Page:362同形；本轮反向还原也已核实。 |
| O-G P标签按钮 | 仍挂，可接受 → R05。 |
| O-H 0→自动两处映射 | 可接受，不另挂：草稿回填与布局消费用途不同，ui_pref唯一、信号无值；S-05已按实际完整档位关闭。 |
| O-I download空接缝 | 可接受的已登记批次边界：Page:371仍空，Dialog:154明确@B06，不当作执行已交付，不提前建下载链。 |
| O-J 文件余量 | 可接受 → R06。 |
| O-K 预取e2e证据范围 | 仍挂，可接受 → R07。 |
| O-L not_ready第三提示 | 生产实现可接受；方案多余枚举仍挂R09，不要求补不存在生产者。 |

一审r2的8项（亦为本会话r1 §6.2、r4 §6.2）：

| 旧项 | 本轮判定／落点 |
|---|---|
| O-1 :251少位移 | 仍挂，可接受 → R08；不把旧“全量前须收敛”的建议自动升成功能阻断。 |
| O-2 :47失效列少位移 | 同R08；同行生命周期列与真实实现已明确。 |
| O-3 707不存在的e2e | 仍挂，可接受 → R01，不重复。 |
| O-4 Image props写url | 仍挂，可接受 → R09。 |
| O-5 施工报告v3指纹 | 可接受 → R10，本轮指纹独立实算。 |
| O-6 历史326与新增例计数 | 可接受 → R10，本轮只声称指定四文件55例。 |
| O-7 用例名漂移 | 仍挂，可接受 → R11。 |
| O-8 合成MouseEvent | 可接受 → R12。 |

一审r1承接的16项方案观察（亦为本会话r1 §6.3、r4 §6.3）：

| 旧项 | 本轮判定／落点 |
|---|---|
| O-2 POST预取选择 | 可接受 → R13。 |
| O-3 替代方案 | 可接受 → R14。 |
| O-5 readBytes提供方 | 已解决：当前http/routes:70经reveal.absolutePathOf。 |
| O-6 HD/cache构造 | 已解决：当前http/routes:64/:72各一处，域仓库共用。 |
| O-7 WaterfallPage体积 | 可接受 → R06；职责未叠入HD／词典／门实现。 |
| O-11 移动标签位置 | 仍挂，可接受 → R15。 |
| O-12 真实来源探测 | 仍挂，可接受 → R16；不沿用历史探测作本轮外网成功证据。 |
| O-15 单页pageKey | 实现已解决：边界／仓库／缓存统一；用例标题精度仍挂R18。 |
| O-18 VDialog滚动锁 | 已解决：700真实非页首且关闭差≤2px，本轮通过。 |
| O-19／O-S1 F5采样 | 可接受 → R17；本轮确实跑了waterfall文件。 |
| O-r2-4 error(reason)取得 | HTTP错误映射已解决；标准415测试精度R03；新增真实解码失败归S-07，不因该旧项“已解决”而漏审。 |
| O-S4 indexOfCard | 已解决；同前O-F。 |
| O-I2-01 dispatch／门范围 | 已解决：当前键轮入口过门、显式按钮直派，静默语义本轮实跑。 |
| O-I2-02 siteOriginOf注入 | 已解决：domain:24→view:26；本轮四类真实字段链输出成立。 |
| O-I2-03 P路径引用 | 可接受 → R19。 |
| O-I2-04 监听／计时器销毁 | 已解决：Dialog:101—:109装卸与clear两timer；Image:63作废请求。 |

本会话r1 §6末尾两项无编号项：纯函数注释仍挂R20，私有死函数仍挂R21；均可接受，没有把它们重复计结构阻断。

本会话增量r2 §5的5项（亦见r4 §6.4）：

| 旧项 | 本轮判定／落点 |
|---|---|
| ABA可降观察 | 其旧降级理由不成立；功能现已由本轮S-01证据解决，不重复挂阻断。 |
| q无可观察差异 | 其旧降级理由不成立；本轮完整事件迹线及恢复已解决。 |
| 动画旧括注不全 | 仍挂，可接受 → R22。 |
| 三测试“只追加”不精确 | 可接受 → R10；PNG_2PX是必要输入，不代表放宽业务断言。 |
| 旧范围证明精度限制 | 可接受的历史边界，不额外计观察：未跟踪文件的git diff不提供旧全文；本轮全量按当前全部范围实读，起止全树摘要独立实算。 |

一审增量r3的8项（亦见r4 §6.5）：

| 旧项 | 本轮判定／落点 |
|---|---|
| O-1 ABA边界 | 已解决：当前reqSeq及本轮新代成功／旧代不提交。 |
| O-2 now | 可接受 → R04。 |
| O-3 旧报告计数 | 可接受 → R10。 |
| O-4 旧格式例额外带元数据 | 可接受，不另挂：多余键实际被忽略；format:67双向错配及本轮CONTENT探针承担内容权威证明。 |
| O-5 位移旧简写 | 仍挂，可接受 → R08。 |
| O-6 707引用 | 仍挂，可接受 → R01。 |
| O-7 无动作键不延窗 | 已解决：当前:181在:182前，q迹线及keys:223通过。 |
| O-8 preview单文件逼近上限 | 已解决：当前13201／11969 B分族；不把waterfall的新余量问题混成同一文件旧问题。 |

一审增量r4的4项（亦见r4 §6.6）、本会话增量r3三项、以及r5：

| 来源旧项 | 本轮判定／落点 |
|---|---|
| 一审r4 O-1 六处错位注释 | 仍挂，可接受 → R23。 |
| 一审r4 O-2 Esc不延窗 | 可接受，不另挂：close必销毁该实例，不造不可达的关闭后计时需求。 |
| 一审r4 O-3 ABA可见等待 | 可接受 → R25；本轮实际运行及创建计数断言仍在。 |
| 一审r4 O-4 helper重复 | 仍挂，可接受 → R24。 |
| 本会话r3 O-1 keys原范围偏差 | 可接受 → R26，本轮独立处置如下。 |
| 本会话r3 O-2 错位注释／描述 | 仍挂，可接受 → R23。 |
| 本会话r3 O-3 helper | 仍挂，可接受 → R24。 |
| 一审r5 O-1及本会话r5 §5唯一观察 | 可接受 → R06，waterfall.spec.js余61 B。 |

本会话r4 §6的各行已分别在以上对应表逐条覆盖；其当时升为阻断的S-05／S-06本轮按§5.5／§5.6解除，不沿用旧结论。**残留升级结果：这26项仍未构成新的功能／结构缺失；实际可达的解码失败另升S-07。**

### 6.3 preview-keys.spec.js 独立处置

本轮用已安装@babel/parser读取两文件的顶层test原始区间，并重新核读全部测试体：

~~~text
FILE_CASES preview.spec.js: 13; 13201 B
FILE_CASES preview-keys.spec.js: 9; 11969 B
TOTAL_UNIQUE 22 22
ONE_FILE_EXISTING_BODIES 22570
~~~

22570 B是本轮算法：保留preview的一份import／fixture／helper文首，加全部22个现有调用体，仅以一个CRLF分隔，不带用例间说明。与历史算法22579 B的9B分隔差异不当成产品问题；本轮实值本身已超20000。删除keys会丢8条既有和1条新增用例。

逐条语义对照如下。旧行号／原断言值取自本会话当时的源码摘录记录，**只作变迁基准，不取历史PASS或“全文还原已命中”的结论充本轮执行**；当前列则由本轮实开调用体及9 passed核实。本轮不虚称再次得到旧19259 B全文的独立重建摘要。

| 原preview行 → 当前keys行 | 逐条对比的原断言语义与当前依赖行 | 本轮判 |
|---|---|---|
| 69→35，692顺序 | 1/N→右2/N→左1/N；首张再左仍1/N；末张再右仍末张；当前:39/:43/:47/:51/:56/:59。 | 相同，无放宽。 |
| 114→61，698别名／未登记键 | d→2/N、a→1/N；f/F/q各后仍1/N；Esc后dialog0；当前:67/:71/:74—:82。大小写及可改键的完整证明另用模型／hotkeys，不冒认本例全覆盖。 | 相同，无放宽。 |
| 138→84，键门 | 连续两次右键仍2/N；当前:87—:89。轮门另由701-a／探针证明。 | 相同，无放宽。 |
| 146→91，放大守卫 | 先90°，Original放大时键与轮均不换，退出normal／0°后恢复导航；当前:97/:103/:105/:108/:109/:113。 | 相同，无放宽。 |
| 171→115，四档 | Width100vw、Height100vh、FitPage双max、Original清width/height/maxWidth；当前:121/:124/:127/:133。 | 相同，无放宽。 |
| 282→142，701-a | 键后2/N，FitToPage active且仍放大，独立轮后3/N；当前:154/:156/:157/:161。 | 相同，F-1防线保留。 |
| 306→165，701-b | 先80/60位移及90°，退出同点归零，Original放大仍挡；当前:185/:188/:191/:193/:194/:200。 | 相同，F-2防线保留。 |
| 397→204，持续输入 | 首发2/N，400＋200ms后仍2/N，静默后3/N；当前:210/:212—:221。 | 相同，无放宽。 |

原preview未保留这8条的第二副本。原12条留在preview，新增ABA在preview:219、新增q序列在keys:223；标题22个唯一，业务断言分族，没有第二份产品判定实现。重复helper仅R24。

**三选一结论：可接受（记观察R26）。** 本轮不因原派单授权偏差直接计功能阻断，也不因一审已接受就免于复核。当前分工、断言和体积均可接受。

## §7 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| 项 | 本轮表态 |
|---|---|
| 1 功能完整 | **不成立，FAIL。** 19行0漏句；合法@B06子段有归属，但691当前解码失败缺少占位／提示，有本轮真实链反例。55 e2e与1024 Node全绿不能补偿未覆盖的失败阶段。 |
| 2 模块化 | **接口、职责、组合、状态登记与体积成立。** 新逻辑无extends；实际生产持有者均在方案登记／既有持有者内，组件复位经公开面，代码超限0。S-07落回Image职责，不重复计第二个结构阻断。 |
| 3 禁止补丁套补丁 | **当前单点结构成立。** HD／缓存／动画／对应页／静默门／列数／外链／角度位移／启动顺序均有唯一权威；没有父侧过滤、客户端关闭取消缓存、第二判定器、猜页或第二词典。修S-07不应叠服务端格式校验或后置补偿链。 |
| 4 禁止给不存在的东西加判定、校验 | **未见另一个结构性阻断。** 不为index缺项、P标签页、无消费者ready或not_ready补分支。S-07是浏览器实际已发生的error，不是要求为未来假设造校验。 |
| 5 必须留下良好的修改空间 | **单点结构成立，附26项非阻断观察。** 修S-07应集中现有图像显示职责，保留同一资格和提示通道；列数、词典、缓存、站点事实无第二表示。测试边界与文件余量如实记录，不能以结构空间替代功能缺口。 |

## §8 指纹实算与收尾自检

### 8.1 原始字节指纹

不做换行归一化：

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| artifacts/B05/m4-plan.md | 63664 | ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29 |
| artifacts/B05/m4-plan-change-1.md | 8131 | 72370fa483cf59ee623eb4f25c70783c5561a7ae334e7bae84813383b6e206fd |
| artifacts/B05/m4-plan-change-2.md | 6788 | 54a3eb15e24f81d55ee3c3996e56e7538a8ea536c7efc02d2d25a61f5b6b059e |
| D:/tmp/b05-m4-obligations.md | 2921 | acf6ddf499fa2fa435888aaa952bed359c57a3dca1b0ad88035b43dba1d73653 |
| sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js | 469175 | c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc |
| src/server/preview/hd.js | 8860 | af8d33d19b835edd1ed667cdf073c0b1e9895d56c6ea282188a8545f3397898a |
| src/server/preview/cache.js | 2670 | 613bcbad4534c596e45ef8fddee88361d330ad15dd2e25cca147c0a246869813 |
| src/web/waterfall/PreviewImage.vue | 6487 | 6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df |
| src/web/waterfall/PreviewDialog.vue | 10322 | 5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e |
| src/web/waterfall/preview-model.js | 5058 | 94bbde49f9e125dc5f6fa66ea8d321ede77399ae9bcdd6384f0d80a011d47faf |
| src/web/waterfall/external-links.js | 2934 | 2881d9f8bed9c8574e90945f0e1601c96550bbe5d2d77044572f95d2d740aaa1 |
| src/web/waterfall/tag-cn.js | 976 | cbb2dd0c14d11101279ce35ca66c6ffb9c92ffa9be11fdaf029a3f51549cade3 |
| src/web/main.js | 4717 | 528d79b685f870a2eed3321862a1190fefc06c6507fecddce029fb768b26e116 |
| src/web/shell/SettingsDialog.vue | 9438 | 6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d |
| tests/e2e/waterfall/preview.spec.js | 13201 | 50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7 |
| tests/e2e/waterfall/preview-keys.spec.js | 11969 | 025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e |
| tests/e2e/waterfall/waterfall.spec.js | 19939 | 94ec932f0a34978268c1b36204157c4f4503797aa67d61c95dc8323cc0c7586a |
| tests/e2e/waterfall/tag-display.spec.js | 9667 | 798772db5d9ed2fef1773e31c139f9068d68bd9d738f71555697e406ccf78a9c |
| dist/web/assets/index-CMp_GXkN.js（仅读） | 406061 | e30c98c9bbd731e0e870871b126940a6e21609cb74fe536b4e21d735c0413c45 |

### 8.2 起止守恒与操作边界

src/tests全部文件按PowerShell FullName排序；每行规范化相对路径（/）＋空格＋文件SHA-256小写，以LF连接、无末尾LF，对UTF-8清单取摘要；清单仅内存。审阅开始与所有测试／探针完成后一致：

~~~text
FILES=442
MANIFEST_BYTES=45879
SRC_TESTS_SHA=76e36081982259e415bed4921e2cd1a44f2c2c1e03fefa683df95002fa5e19e7
~~~

方案、两单、义务表、冻结原件收尾值均已与§8.1核同。**未改产品/测试文件。** 唯一手工写入文件为 artifacts/B05/m4-build-second-review-r6.md；未改ledger、方案、既有报告；未提交、未跑构建、未跑全量e2e、未连接生产或使用生产凭据。没有临时回退产品再恢复。

指定测试依既有夹具使用临时数据库并自动落图；四个e2e进程cwd=D:/tmp，截图在该处的artifacts/B03/screenshots对应四族，Playwright输出为D:/tmp/b05-m4-second-review-r6-e2e-1…4。Node测试也有其既有临时运行产物；本席未手工清理、移除或改写这些副产物，不虚称整个磁盘只写了报告。

自写定向脚本全部通过标准输入执行，不落脚本／截图／配置。字段链探针只用SQLite内存库；浏览器和HTTP探针只用本机临时上下文／端口，结束后关闭。未修改已有临时Playwright配置。

### 8.3 S-07 完整无落盘复跑脚本

cwd为工程根。以下JavaScript通过标准输入交给 node --input-type=module；PowerShell先设 $OutputEncoding = New-Object System.Text.UTF8Encoding($false)。不保存脚本，不改候选；所有页面仍来自当前dist，HD／cache／HTTP处理器为当前源码原样运行。首页API只是最小输入，readBytes是受控字节边界。

~~~javascript
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {listenFree} from './tests/integration/_listen.js';
import {createHdFetcher} from './src/server/preview/hd.js';
import {createPreviewCache} from './src/server/preview/cache.js';
import {createPreviewRoutes} from './src/server/preview/routes.js';
import {createHandler} from './src/server/http.js';
const root=path.resolve('dist/web'),prefs=new Map(),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC','base64');
const card={workId:1,pageKey:null,resolution:'800x600',displaySource:'Y',tags:['touhou'],sources:[{source:'Y',sourcePid:'100',status:'available',siteOrigin:'https://yande.re',originUrl:null}]};
const json=(r,v,status=200)=>{r.writeHead(status,{'content-type':'application/json'});r.end(JSON.stringify(v));};
const hd=createHdFetcher({factsOf:(workId)=>({workId,pageKey:null,relPath:workId===1?'truncated.png':'valid.png',versions:[]}),readBytes:p=>p==='truncated.png'?png.subarray(0,24):png});
const previewHandler=createHandler({routes:createPreviewRoutes({cache:createPreviewCache({fetchPreview:hd.fetchPreview})})});
const server=http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/api/artist-panel/stream'){res.writeHead(200,{'content-type':'text/event-stream'});res.write(': probe\n\n');return;}
 if(p==='/api/waterfall/tag-cn')return json(res,{touhou:'东方'});
 if(p==='/api/artist-panel')return json(res,{artists:[],societies:[],counts:{total:0}});
 if(p.startsWith('/api/ui-prefs/')){const k=p.split('/').at(-1);if(req.method==='PUT'){let body='';for await(const c of req)body+=c;prefs.set(k,JSON.parse(body).value);}return json(res,{value:prefs.get(k)??null});}
 if(p==='/api/waterfall')return json(res,{viewId:'probe',version:1,page:1,pageCount:1,items:[card],anchor:null});
 if(p.startsWith('/api/preview/hd/'))return previewHandler(req,res);
 if(p.startsWith('/api/'))return json(res,{status:'ok',connected:true});
 const file=p==='/'?path.join(root,'index.html'):path.join(root,p);
 if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html'});res.end(fs.readFileSync(file));
});
let browser;
try{
 const port=await listenFree(server),url='http://127.0.0.1:'+port;
 browser=await chromium.launch({channel:'chrome',headless:true});
 for(const workId of [1,2]){
  card.workId=workId;const transport=await fetch(url+'/api/preview/hd/'+workId);const transportBytes=(await transport.arrayBuffer()).byteLength;assert.equal(transportBytes,workId===1?24:png.length);const context=await browser.newContext(),page=await context.newPage();await page.goto(url);
  const responsePromise=page.waitForResponse(r=>r.url().includes('/api/preview/hd/'+workId));
  await page.getByTestId('waterfall-item-'+workId).getByTestId('card-cover').click();const response=await responsePromise;
  await page.getByTestId('preview-image').waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('[data-testid="preview-image"]')?.complete);
  const result=await page.evaluate(()=>{const img=document.querySelector('[data-testid="preview-image"]');return{imageCount:document.querySelectorAll('[data-testid="preview-image"]').length,complete:img.complete,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,placeholder:document.querySelectorAll('[data-testid="preview-placeholder"]').length,notice:document.querySelector('[data-testid="preview-notice"]')?.textContent.trim()??null};});
  const out={workId,httpStatus:response.status(),contentType:response.headers()['content-type'],bodyBytes:transportBytes,contentLength:Number(response.headers()['content-length']),...result};
  if(workId===1){assert.equal(out.httpStatus,200);assert.equal(out.naturalWidth,0);assert.equal(out.placeholder,0);assert.equal(out.notice,null);}
  else {assert.equal(out.naturalWidth,2);assert.equal(out.placeholder,0);}
  console.log(workId===1?'DECODE_REAL_CHAIN':'DECODE_VALID_CONTROL',JSON.stringify(out));
  await context.close();
 }
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}

~~~

### 8.4 方案差异集复跑脚本

同样经标准输入运行，仅在内存反向还原，不覆盖方案：

~~~javascript
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const d=String.fromCharCode(96),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const full=fs.readFileSync('artifacts/B05/m4-plan.md','utf8'),lines=full.split('\n');
const info=x=>({bytes:Buffer.byteLength(x),lines:x.split('\n').length-1,sha256:sha(x)});
let body=full.replace(/^方案指纹：.*\r?\n/m,'');
console.log('FULL',JSON.stringify(info(full)));console.log('BODY',JSON.stringify(info(body)));
let n=0;const once=(s,a,b)=>{assert.equal(s.split(a).length-1,1,'unique '+a);n++;return s.replace(a,b);};
let old=once(body,'施工方案（薄规格）v3.2','施工方案（薄规格）v3.1');
const pairs=[
['isAnimatable({bytes}) -> boolean                          // 纯函数：只按已取得的字节判定（见下）','isAnimatable({url, contentType, bytes}) -> boolean        // 纯函数；见下'],
['//        → pages[pageKey 的序号].originUrl（＝urls.original；.zip 即 ugoira）；缺目标页＝该候选不可用（不跨页顶替；缺省单页取第 0 页）','//        → pages[pageKey 的序号 ?? 0].originUrl（＝urls.original；.zip 即 ugoira）'],
['// 动画类判定（isAnimatable，纯函数；已取得的字节是唯一权威，HTTP 声明与 URL 后缀不覆盖内容）：','// 动画类判定（isAnimatable，纯函数，按内容而非扩展名）：'],
['//   字节为 zip 容器 → ugoira 动图；GIF 含 >1 图像描述符 → 动态；其余 GIF 静态＝普通','//   .zip／application/zip → ugoira 动图；image/gif 含 >1 图像描述符 → 动态；其余 GIF 静态＝普通'],
['//   WebP 含 ANIM/ANMF 块 → 动态；其余 WebP（VP8/VP8L/VP8X 无动画）＝普通（695 明文）','//   image/webp 含 ANIM/ANMF 块 → 动态；其余 WebP（VP8/VP8L/VP8X 无动画）＝普通（695 明文）'],
['//   其他字节 → false（错标的声明/扩展名不改判；静态内容配错扩展名也不排除）','//   其他类型 → false'],
['首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满 500 ms 才重新武装','首次事件立即生效、窗口内重复事件不连跳']
];
for(const [a,b]of pairs)old=once(old,a,b);
console.log('REVERSE_V31_BODY',JSON.stringify({...info(old),match:sha(old)==='8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd'}));
assert.equal(sha(old),'8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd');
old=once(old,'施工方案（薄规格）v3.1','施工方案（薄规格）v3');
old=once(old,'预览打开期间；切图不改变缩放态（原件 '+d+'showNextPost'+d+' 不改 '+d+'imgScaleState'+d+'）；退出放大只由 '+d+'zoom-out'+d+' 触发，并同时归零角度与位移','预览打开期间；**切图唯一写点**重置为原件默认 '+d+'Original'+d);
old=once(old,'indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位，返回索引；调用方保证卡在快照内，无缺项回退分支','indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位；不存在时 0');
old=once(old,old.match(/\/\/ 不持缩放态、不写角度：样式＝scaleStyleOf\(mode\)＋angle；放大拖动偏移只在本组件，复位点＝zoom-out\n\s*\/\/（与角度归零同一写点），切图复位可保留但不是唯一点/)[0],'// 不持缩放态、不写角度：样式＝scaleStyleOf(mode)＋angle；放大拖动偏移只在本组件（视觉瞬态）');
old=once(old,'\n\n\n日期：','\n\n日期：');
console.log('REVERSE_V3',JSON.stringify({...info(old),match:sha(old)==='b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea'}));
assert.equal(sha(old),'b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea');
console.log('REVERSE_MATCHES',n);

~~~

本轮收尾结论：S-01—S-06、F-1／F-2原问题已按当前证据闭合；新增S-07功能阻断1项，26项观察不阻断。**本轮为M4施工终局闸，FAIL，M4施工第一段尚不可收口。须整改后按本轮派单重走增量一轮，再回终局全量；不得用本轮gate全绿代替功能闭合。**

M4_BUILD_SECOND_REVIEW_FULL: FAIL/1
