M3_PLAN_SECOND_REVIEW: PASS/0

# B05 M3 施工方案二审全量 r7（v30，终局闸）

## §1 全量资格、候选与41条逐条覆盖

本轮按最高要求五项，对41条seq及全部候选文件归属作全量审核，不以r4/r5/r6或一审PASS代替独立判断。对象是施工方案：判落点、算法合同、依赖及可运行验法，不把方案通过记为M3功能已实现，不填G行终态；已收口M2的存量结构问题不在本轮重开阻断。

`P:行号`均指`artifacts/B05/m3-plan.md:行号`。原件定位使用`ledger/rules.jsonl`的seq/file/index/id，再回`_intake/extracted/R275_D018/02_现行规则原件_已修正/`：26条直接规则读取`G_CURRENT_EFFECTIVE_CLEAN.json`，15条索引读取`UI_CHOICES_EFFECTIVE.json`并逐条核decision_ref及后发效力；同时核`D:/tmp/b05-m3-obligations.md`逐句清单及seq115裁决注记。没有把方案自述或旧“六项”索引当作现行原件。

| 候选身份 | 取证与口径 |
| --- | --- |
| 候选 | v30；466个LF（`wc -l`口径）；77083 B |
| SHA256 | `DCF63D4EB5CD047D6D77BCBD3AEF6E480ABDF4D018FBF5BF6BA8EA9693A8FC81` |
| 指纹来源 | 本会话r6对同一v30的实际取证；本轮沿用完整指纹，没有重新计算SHA。r7读取及本次恢复落盘前读取均为77083 B，`LastWriteTimeUtc=2026-11-16 10:57:30`。 |
| 文件面 | §4.1新建15件、§4.2增量14件，加§4.3既有指令复用及旧AppBar删除；不把表内件数当成所有受影响路径的总数。 |
| 证据边界 | 本轮独立阅读原件、方案、现存代码及测试正文，另有会话内解析合同模型；同候选r6真实HTTP/SQLite探针沿用原文。未把这些模型说成尚未施工的M3组件测试或产品gate。 |

下表“通过”指本批方案义务有落点、有可运行断言、代码引用可成立；未交付的跨批子段明确给去向，不表示全规则已实现。

| seq | 义务原文要点／原件 | 方案落点 | 可运行断言与引用核对 | 判 |
| --- | --- | --- | --- | --- |
| 85 | G-CAND-91：当前筛选可选全集Ctrl+A；Shift锚点连选、Ctrl切换；自定义键位冲突后生效；瀑布流不多选。 | P:305、P:315、P:325、P:332、P:342、P:363 | P:377：真实带修饰键click、两次锚点前移、Space只发一次、逐条POST失败提示；两个scope新键生效旧键失效、重启恢复、冲突不改、首次GET落定前根0/保存0。预览键激活明确`@B05/M4`。 | 通过 |
| 106 | G-CAND-113：真实滚动显隐；操作/聚焦时不消失，不改业务、不留遮挡，尊重减动态。 | P:146、P:153、P:171 | P:378：下滚隐藏、上滚/回顶恢复；点击/输入/选择/聚焦保护；逐项核路由、筛选、勾选、作品位置和后台状态不变。现有scroll-visibility可复用，不另建监听。 | 通过 |
| 107 | G-CAND-114：手动主题及整页全屏保留，独立语言入口取消；处理拒绝、Esc/系统退出与焦点变化。 | P:83、P:249、P:263 | P:379：主题/全屏不清业务；按钮态与fullscreenElement一致；无语言入口且不撤销标签辅助翻译。现theme.js确为可装配工厂，可完成异步启动接线。 | 通过 |
| 108 | G-CAND-115：原六种能力保留，后发总数七项；严格/宽松仍右下角单控件；设置遵G90/G92。 | P:96、P:158、P:171 | P:380：七项数量与顺序、严格/宽松不复制；SettingsDialog只放本批合法内容。完整配置进出口归`@B10`，`ledger/SCHEDULE.md:199`的B10-01含seq84/86，不冒称本M交付整套设置。 | 通过 |
| 109 | G-CAND-116：确认后安全退出本应用；取消不变、先清理后成功、失败不假报、不误杀、不重入、不主动拉起。 | P:265、P:282、P:284、P:299 | P:381：确认/取消、重复请求、长请求排空超时、SSE关闭与失败重放监听、清理后才回ok；普通导航不调S12。现stream.close有实物；下载检查点`@B06`。 | 通过 |
| 110 | G-CAND-117：单条顶栏左页面信息、右七入口；取消独立左导航，保留页码及合法功能。 | P:82、P:84、P:153 | P:382：单条结构、左信息含页码空间、右七项集中；App.vue更换宿主并删除旧AppBar，不并存。 | 通过 |
| 111 | G-CAND-118：保留可输入、可提交的当前合法筛选范围页码，不降格只读、不串画师。 | P:178、P:212、P:219、P:239 | P:383：输入跳页；loadMore在途不吞意图；同视图2→3交错，旧响应不提交、不清新槽，终态3。核现seekTo的number/append两入口，须在同一职责内适配。 | 通过 |
| 112 | G-CAND-119：筛后合法已发布稳定序列连续逻辑分页，被筛除项不占号。 | P:74、P:219 | P:384：筛后顺序切40段，可落纯函数及服务契约。现paging.js与view.test.js“112 筛后逻辑分页边界”确承接该层，不复用原站page。 | 通过 |
| 113 | G-CAND-120：每页固定40不可配置，末页不足照常显示。 | P:46、P:131、P:134 | P:385：40/不足40、无容量入口；首屏前0仅未提交哨兵，成功后pageCount正整数。现paging.js:7及snapshot.js:51保证已知，不新增不可达未知态。 | 通过 |
| 114 | G-CAND-121：合法按需读后自动跳；大页夹真末页；准备反馈与原子提交；失败保旧，空集不造假页。 | P:191、P:212、P:219、P:226、P:237 | P:386：8位/16位安全整数及overflow同一服务夹取；等待保草稿、派生准备文案；成功数字/画面同帧，失败保旧清槽；空集零请求/无结果。现resolveTargetPage确有夹取。 | 通过 |
| 115 | G-CAND-122：只审122-a冻结成员/顺序/页号、刷新原子替换、失败保旧、旧跳页失效；122-b提示豁免。 | P:241、P:242、P:243 | P:387：冻结后插入已发布记录，现有成员/顺序/页码/锚点不变；刷新三段由routes.test.js:96、view.test.js“115 冻结与刷新替换”、waterfall.spec.js:287正文承接。即时owned/封面态`@B06`；提示终局“不涉及”。 | 通过 |
| 116 | G-CAND-123：仅聚焦时上下翻页，左右编辑光标；首页不造第0页。 | P:244、P:353 | P:388：焦内/焦外对照、首页↑、左右光标、IME及repeat零并行请求；PageInput行为与pageInput作用域可落测。 | 通过 |
| 117 | G-CAND-124：十进制正整数；非法片段不进草稿、整段粘贴不抽取；临时空串允许，大数不因位数拒收。 | P:123、P:191、P:194、P:201、P:212 | P:389：整串ASCII白名单→有界转换；empty不可提交，overflow交MAX_SAFE_INTEGER，invalid反馈/零请求。纯数19位与同前缀e尾串分叉，长前导零→1；内存28向量0失败，非产品测试。 | 通过 |
| 118 | G-CAND-125：Esc/blur丢未提交草稿，不取消已提交跳转；层级、滚动保焦及无页态正确。 | P:213、P:240、P:245、P:246 | P:390：Esc只消费草稿不触发S12，blur不写seekRequest，滚动不失焦；高优先级模态时不处理该层；空视图不造页码。 | 通过 |
| 128 | G-CAND-135：记忆最后手动主题并恢复，不被系统覆盖；全局一致、不改业务。 | P:32、P:132、P:135、P:139、P:141、P:142、P:249 | P:391：暗色冷启动/运行切换，侧栏/来源管理/日志前背景变化，S04同主题；#A54438/#66509B保留，旧fixme触发面迁第四项。三处C.light及局部dark的现存引用已核。 | 通过 |
| 130 | G-CAND-137：S04顶栏直达、零任务可进；四页签留内容区，不复活左导航。 | P:158、P:171 | P:392：点第三项进入现有S04，零任务不禁用、不触发抓取；四页签不上顶栏，不新建镜像面。 | 通过 |
| 456 | G-CAND-477：下载与S04直接相邻，不夹其他入口。 | P:158、P:429 | P:393：顺序和相邻渲染；下载目标面明确`@B06`，本M不造空业务页冒充。 | 通过 |
| 457 | G-CAND-478：窄屏七项单行，极窄只右区横滚；不删项、不折更多、不使整页横滚。 | P:83、P:160、P:171 | P:394：宽/窄/极窄布局、七项语义及可达；比较右区与顶栏/正文溢出。 | 通过 |
| 458 | G-CAND-479：七入口完整全序、各自原合法动作，S04四页签不搬顶栏。 | P:31、P:158、P:429 | P:395：画师→下载→S04→主题→全屏→设置→退出；逐项动作，下载目标按`@B06`。运行时清单只有ACTIONS。 | 通过 |
| 459 | G-CAND-480：真实方向溢出才渐隐，到头消失；不占位、不挡点击，随主题/减动态。 | P:87、P:161 | P:396：左/右/双侧/无溢出，边界按钮可点；edges取真实几何，不造第八项或滚动箭头。 | 通过 |
| 460 | G-CAND-481：横滑停止后吸附合法按钮边界；两端可达、不误点/抖动，不扩其他作用域。 | P:87、P:162 | P:397：手写边界几何测snapTarget、首末可达；停止后才停靠且不模拟点击；新增过渡150ms Ease-out/减动态，不改旧动画或业务超时。 | 通过 |
| 461 | G-CAND-482：正常来源hover轻背景，故障/待确认优先；布局/业务不变。 | P:135、P:367 | P:398：正常/红/紫对照、hover进出实值及几何；不打开主页或改筛选。真实主页打开仍`@B12`，不以当前无href伪造已交付。 | 通过 |
| 462 | G-CAND-483：重新进入/重显回首入口，普通渲染不重置，不跨重启存位置。 | P:33、P:163 | P:399：enter/reveal回首、持续可见状态变化不重置，渐隐重算；事件＋shouldResetScroll承载，scrollResetSeq活声明删除。 | 通过 |
| 463 | G-CAND-484：按住背景比hover深一档，松开恢复，故障专色优先，布局/业务不变。 | P:135、P:367 | P:400：按住/松开/取消三态与几何；不提前点击、不自动确认/切换；真实链接动作归`@B12`。 | 通过 |
| 464 | G-CAND-485：主页按钮不产生持续选中；保留红紫故障、行选择及自然可访问性。 | P:135、P:367 | P:401：点击后离开无持续selected色/字段；红紫仍在，行勾选不取消，不复活额外键盘专项。 | 通过 |
| 521 | G-CAND-542：无有效手动偏好才默认light，已有dark不覆盖；全局一致，无向导/语言入口。 | P:32、P:249、P:253 | P:402：缺失偏好/已有dark两组冷启动，侧栏及两弹窗同色，不伪造历史、不加选择向导。 | 通过 |
| 991 | F17-UI-02，ref=G-CAND-113：顶栏显隐与布局重构边界。 | P:146、P:153 | P:403承接P:378；逐条核ref及业务不变判据，不另实现索引专用显隐。 | 通过 |
| 992 | F17-UI-02-FUNC-01，ref=G-CAND-114：主题/全屏保留，语言入口取消。 | P:249、P:263 | P:404承接P:379；系统退出反证、标签翻译保留。 | 通过 |
| 993 | F17-UI-02-SHORTCUT-01，ref=G-CAND-115：六种能力保留，总数按后发七项。 | P:158、P:171 | P:405承接P:380；核PARTIAL_SUPERSESSION，不按旧数量删S04；设置跨批归属同108。 | 通过 |
| 994 | F17-UI-02-EXIT-01，ref=G-CAND-116：应用级S12，不是只离开页面。 | P:265、P:284 | P:406承接P:381；确认/取消/失败/防重入/清理次序，不受旧“第六项”误导。 | 通过 |
| 995 | F17-UI-02-LAYOUT-01，ref=G-CAND-117：左信息右操作，后发七项。 | P:82、P:153 | P:407承接P:382；核索引后发覆盖，单条分区，不保留独立左导航。 | 通过 |
| 996 | F17-UI-02-PAGE-01，ref=G-CAND-118：可编辑页码及合法跳转。 | P:178、P:219 | P:408承接P:383；输入/提交/交错终态，不退化为只读标签。 | 通过 |
| 997 | F17-UI-02-PAGE-02，ref=G-CAND-119：筛后稳定序列分页。 | P:74、P:219 | P:409承接P:384及现有纯函数/服务契约，筛除项不占号。 | 通过 |
| 998 | F17-UI-02-PAGE-03，ref=G-CAND-120：固定40不可配置。 | P:46、P:134 | P:410承接P:385；40/末页不足/无容量入口，不复制容量常量。 | 通过 |
| 999 | F17-UI-02-PAGE-04，ref=G-CAND-121：合法按需读、真末页夹取、原子定位。 | P:191、P:219、P:237 | P:411承接P:386；大数、等待、成功/失败/空集逐态可验，不造不可达未知分支。 | 通过 |
| 1000 | F17-UI-02-PAGE-05，ref=G-CAND-122：冻结浏览映射、主动刷新，提示子句同受豁免。 | P:241、P:242、P:243 | P:412承接P:387，只审122-a；不以索引复活122-b或count/实时比对；即时显示态依赖同115。 | 通过 |
| 1001 | F17-UI-02-PAGE-06-KEY-01，ref=G-CAND-123：聚焦上下翻页、左右光标。 | P:244、P:353 | P:413承接P:388；焦内/焦外、IME、repeat及首页边界。 | 通过 |
| 1002 | F17-UI-02-PAGE-06-INPUT-01，ref=G-CAND-124：输入限制、临时空串、不得非法提交。 | P:123、P:194、P:201 | P:414承接P:389；ASCII白名单/四kind/大数夹取，不抽取“第12页”中的数字。 | 通过 |
| 1003 | F17-UI-02-PAGE-06-FOCUS-01，ref=G-CAND-125：Esc/blur丢草稿，不取消已提交请求。 | P:213、P:240、P:245 | P:415承接P:390；草稿/意图区分、模态优先级、滚动保焦。 | 通过 |
| 1012 | F17-UI08-THEME-INIT01，ref=G-CAND-135：恢复最后明确主题；首次默认由后发542补足。 | P:32、P:249、P:253 | P:416承接P:391并与P:402核恢复dark/首次light；不把历史“首次未锁定”当当前待决。 | 通过 |
| 1014 | F17-UI02-S04-TOPBAR-ENTRY，ref=G-CAND-137：S04移顶栏直达。 | P:158、P:171 | P:417承接P:392；零任务可进、不触发抓取、四页签留内容区。 | 通过 |

合计41行＝26条直接规则＋15条索引；41通过、0缺项。§6每条断言均可归入组件行为、纯函数或服务端契约，有输入/事件/回执与可观察终态；索引行复用被引用规则的权威实现，不形成第二套规则。

## §2 阻断与链内已闭合项终态

**阻断：无。** 没有把文风、历史报告名、豁免提示或未施工代码尚不存在算成阻断。以下逐点对当前v30确认，旧结论不充当当前条款的替代证据。

| 原问题 | 本轮终态核对 | 判 |
| --- | --- | --- |
| B-01 修饰键建在change上 | P:315的事件产生点改为checkbox真实click，载荷带shiftKey/ctrlKey；PanelList唯一分流。P:377明确真实鼠标及Space一次事件，未改成合成change测试。 | 闭合 |
| B-02 退出先成功后清理 | P:284明确前端退订→防重入→关闭服务端SSE→排空→停监听→响应成功→finish退进程；超时保活并返回失败，断连不猜成功。旧“先报成功再清理”不在合同中。 | 闭合 |
| B-03 跳页意图仅绑version | P:239明确同视图以seq判断响应归属；commit/clearIntent统一检查当前槽，旧响应既不提交也不清新意图；P:240的cancel只动草稿。version负责快照换代，seq负责同代意图，事实不同。 | 闭合 |
| B-04 大页码直接非法 | P:123、P:194、P:201取消位数拒收和maxlength；纯数字过安全范围是overflow，提交MAX_SAFE_INTEGER由既有服务夹真末页。长前导零不能按原串长拒收。 | 闭合 |
| B-05 三处硬编码亮色 | P:139、P:141、P:142逐个点名ArtistPanel/SourceManagerModal/LogsModal，按$vuetify.theme.dark取既有色板；P:135同时收敛SourceButtons局部dark，P:391列暗色冷启动和切换两条触发路径。 | 闭合 |
| M3S2-01 解析前缀相同而非法尾部穿透 | P:123、P:194明确阶段一整串ASCII白名单、不受17位限；阶段二只作有界数值转换。empty单独产生，全零invalid；四kind互斥且覆盖输入域。 | 闭合 |
| M3S4-01 有效改键无持有/消费合同 | P:39、P:89、P:342至P:363登记current为唯一有效配置；加载和保存成功都整体发布到该持有者，resolveKey显式读current；两个组件只调用解析函数，不持副本。P:377含同事件在两配置下反向响应的断言。 | 闭合 |
| M3S4-02 scrollResetSeq零消费 | 活声明已删；全文出现仅修订史P:7及P:33删除说明，不形成共享键。重显由enter/reveal事件和P:163的shouldResetScroll承载，P:399可验首位及普通渲染不重置。 | 闭合 |
| M3S5-01 首次GET迟到覆盖已保存B | P:137、P:342至P:344、P:363、P:377同为await initBindings落定后才建可交互根；保存的产生条件晚于首次加载，原交错中的“GET未落定先保存”不可达。未加第二版本、初始化守卫或绑定缓存。 | 闭合 |

seq115裁决三处一致：义务表seq115注记明确122-a保留、122-b两提示子句豁免；P:242声明豁免及理由，并禁止以轮询、SSE或文案占位复活；P:387及索引P:412按同一边界验收，终局对提示子句判“不涉及”。P:241保留冻结/刷新，P:243明确不冻结合法发布及即时显示状态。`updateHint`、`frozenTotal`、提示用途的`count()`、`/api/waterfall/count`、`onCrawlChanged`比对链无当前活合同，修订史的历史记述不算复活。现snapshot内部原有集合total不是新增head.total提示接口；S04本身合法crawl-changed通道也不在删除范围。不报“缺提示”。

## §3 沿用与历史观察的全量重判

本节逐项重判等级，未因旧报告写“观察”而免审。沿用的是同候选有效证据及跨批归属，不是将增量PASS扩成全量PASS。r5承接的r4九项逐一对应下列前九行；r6/r30同项合列注明，避免把同一个观察重复计数。均不占阻断数。

| 历史观察 | 当前事实、后果及独立等级 |
| --- | --- |
| r4 O-01；r5承接O-01：seekTo双入口 | 现WaterfallPage的数值跳页与append加载更多确有两种调用。P:219至P:239已限制共用pendingPage，loadMore不写seekRequest，提交归属要同时覆盖items/页码/锚点，不能仅对store页码判seq。可在既有方法/调用点适配，方案没有强制先提交旧items的错误实现；P:383含两种交错反证。非阻断。 |
| r4 O-02；r5承接O-02：主题异步冷启动 | theme.js:27为createVuetify工厂，web/main.js创建根前可以完成加载/装配；P:32/P:249明确唯一持有者、启动读方和渲染读点。不能把Promise当dark布尔或先写回默认，但当前合同未命令那样做；P:391/P:402要求暗色恢复与无偏好两组结果。非阻断，不新增第二状态。 |
| r4 O-03；r5承接O-03：批量部分失败刷新 | P:309为逐条写、单项失败继续、全部成功才ok；P:139成功后refresh不等于禁止部分失败后重取。持久真值仍是既有selection端点，失败项提示；不得另存本地selected集合。部分成功的展示可由现有重取完成，没有强制的全成全败算法。非阻断。 |
| r4 O-04；r5承接O-04：16位边界、空串与三处说明 | 16位大于9007199254740991属overflow，编辑空串属empty且不可提交；原件要求的提交反馈/零请求仍有效。内存模型覆盖max+1、16个9、空串和长零前缀。三处是同一接口契约的文档引用，不是三套运行时校验器。非阻断。 |
| r4 O-05；r5承接O-05：既有指令归属与AppBar收尾 | P:146显式登记scroll-visibility复用；14只是增量表行数。P:148删除断言限src/tests/tools且带--untracked，不删历史报告/夹具，也不误删Vuetify的VAppBar。现App.vue的1处待删引用说明施工目标，不构成方案断言不可达。非阻断。 |
| r4 O-06；r5承接O-06：Esc层级措辞 | P:245与P:390共同给出只消费草稿、不传播S12、高优先级模态先处理。不得把“不得stopPropagation到全局”误写成向全局传播或全局吞键；焦点/模态行为可测，未要求一个必错算法。非阻断。 |
| r4 O-07；r5承接O-07：queue.recover简称 | queue.js:17至20恢复rescan_queue，scheduler.js:130至133和startup.js:18至19另承接既有抓取恢复。当前载体真实存在；P:292简称不代表要新造checkpoint/stop接口，下载检查点仍@B06。非阻断，不冒称一个queue函数覆盖所有任务。 |
| r4 O-08；r5承接O-08：stream返回实例未被消费 | stream有main登记、退出前关闭及失败重开三种真实消费，不因返回值暂未使用而判整个函数零消费者。P:38/P:137禁止main/exit-flow持第二实例/监听；重开必须按登记表重放。保留窄接口观察，不新增只供测试读取连接的getter。非阻断。 |
| r4 O-09；r5承接O-09：历史名称/计数 | 首轮实物为m3-second-review-r1.md；链内个别PASS/n把观察计入n，旧记录的落盘完整度也不同。只采实际存在章节，不补想缺文。当前候选可独立定位与判断，记录层差异不形成该方案功能/结构阻断。 |
| r5新增O-01；r6 O-04；r30 O-04：init/load双名与写点措辞 | P:342明确initBindings(=loadBindings)是同一加载职责；current是唯一发布目标，load/save不是两个配置容器。“唯一写点之一”不佳，但没有要求再造独立包装器或第二份绑定。施工保持一个生产加载本体及统一发布点即可满足现合同。非阻断。 |
| r5新增O-02；r6 O-03；r30 O-03：冲突作用域 | 默认list/pageInput均含Ctrl+A，两个scope的消费边界明确，不能按全局互斥把默认表自己判冲突。当前文字未规定错误的全局算法；同域冲突与跨域同键可直接落测。非阻断，不增第三scope。 |
| r6 O-01；r30 O-01：P:347“不阻塞” | 无记录/请求失败后“照常启动”表示失败不阻止最终启动；四处显式await及禁止fire-and-forget规定了完成顺序。该括注措辞可改清，但不授权绕过等待，也不因此添加超时/重试防护。真实三条启动路径的既有证据支持先落定再建根。非阻断。 |
| r6 O-02；r30 O-02：④末句迟到加载不回滚 | await后保存前首次GET已落定；末句是结构不变量的结果，不是新增不可达生产分支。可测前半段是扣GET时根0/PUT0、落定后根1、保存B且首次GET在途0。无需伪造同一Promise再次回执或新增“已初始化”守卫。非阻断。 |
| r6 O-05；r30 O-05：字面向量未全部复写 | P:194的全串白名单与P:389的输入类别已给判据，不必在三处逐个复制无限字符清单。纯数长串/同前缀e尾串、标点、零宽、汉字等反证均能据合同构造。补向量是施工验法的直接展开，不是缺少规则。非阻断。 |
| r6 O-06；r30 O-06：16位超阈值归属 | 四kind及valid的安全边界确定了其余正整数字符串走overflow，不能落invalid；模型已覆盖9007199254740992及16个9。“其余→overflow”可写得更直，但无缺口或错误处置。非阻断。 |
| r6 O-07；r30 O-07：空串Enter轻量反馈 | empty可编辑不等于可提交，提交须零请求并按G-CAND-124反馈，不能把编辑期不报错扩大到提交。P:212的提交判定与P:389非法提交反馈可承接，不采“Enter空串也无提示”的放宽。非阻断。 |
| r6 O-08；r30 O-08：P:148句式 | “一会…二对”是记录文风，实际路径作用域、untracked及删除对象清楚。非功能/结构缺陷，不阻断。 |

沿用边界另核：分页40张和快照文档由现有paging/snapshot提供；下载目标、下载检查点和即时下载/封面态仍@B06；真实来源主页仍@B12；预览键激活仍@B05/M4；完整非敏感配置进出口仍@B10。上述依赖不作本M虚假交付，也不因尚未交付一律算阻断。

## §4 五项逐条判定、文件职责与状态纪律

### 4.1 功能完整：成立（方案层）

41条逐条从原件核到落点和§6断言，表内无缺行。所有跨批子段有真实归属；seq115仅按裁决后的122-a审核。可运行验法包含真实事件、几何、纯函数输入输出、服务回执、失败保旧及交错终态，不以“测试应当通过”代替行为判据。原件禁止的语言入口、更多收纳、第二严格/宽松、瀑布流多选、手动重启和复活提示均无新增活合同。当前方案可交施工，但这些验法仍须施工产物亲跑，不提前计入G行已实现。

### 4.2 模块化：四子条及20KB均成立（方案层）

**依赖接口。** web按HTTP契约消费后端，不导入server实现；领域分页/快照不依赖DOM。组合根http/routes只使用既有具名路由导出及注入services/hooks，不反向import main，不读服务内部store。P:101至P:119的18个services与main.js:279至320局部变量能一一对应；getServer/getInflight仅创建惰性闭包，请求执行时求值，避免提前访问未初始化server/handle。文件路径本身不等于深引用私有实现，未要求另造无必要的门面。

**单一职责。** 全部新建项逐个核对如下；多函数若共同完成一个明确的接口责任，不仅因函数数量判拆分。

| 新建文件（P:82至P:96） | 一句话职责与真实消费方 |
| --- | --- |
| shell/TopBar.vue | 布局和显隐的单条顶栏宿主，App.vue消费。 |
| shell/TopBarActions.vue | 右快捷区渲染/交互宿主，含其整页全屏按钮与浏览器反馈，TopBar消费；不复制业务清单。 |
| shell/TopBarInfo.vue | 左侧已提交页码/范围摘要展示，TopBar消费；不另存页码。 |
| shell/PageInput.vue | 输入草稿及焦点键盘交互，TopBar消费；只产seekRequest。 |
| shell/topbar-model.js | 快捷区顺序及几何决策的纯函数，Actions组件消费。 |
| shell/page-input-model.js | 单一输入边界的解析/提交判定纯函数，PageInput消费；不夹取末页。 |
| shell/theme-state.js | 手动主题的加载/保存/应用责任，theme启动及顶栏切换消费；不复制色板。 |
| shell/hotkeys.js | 有效键位配置的持有/发布/解析责任，main、SettingsDialog、PanelList、PageInput消费。 |
| artist-panel/panel-selection.js | 列表选择运算及既有选择API写入，PanelList/ArtistPanel消费；不持第二选择状态。 |
| shell/exit-flow.js | 前端确认/取消/提交S12流程，顶栏/确认框消费。 |
| shell/panel-stream.js | 面板SSE实例及处理器登记的唯一持有者，main与exit-flow消费。 |
| server/lifecycle/routes.js | S12应用退出端点及清理次序，组合根装配；只消费真实服务与惰性hooks。 |
| server/http/routes.js | 路由组合根，main消费；将装配整体迁出而非留一份兼容装配。 |
| shell/ExitConfirmDialog.vue | S12确认界面，顶栏宿主消费；不升级成无消费者的通用框架。 |
| shell/SettingsDialog.vue | 本批最小合法设置面（日志入口/键位配置），第六项消费；不重复主题入口。 |

路径前缀：上述shell/artist-panel均在src/web；server两行在src。14件增量逐个核体积、责任及调用落点：

| 增量文件 | 当前实物／方案增量与核对 |
| --- | --- |
| src/server/main.js | 19923 B；实物L279至320装配段2371 B，迁出并回加import/调用/handle绑定按550 B计，19923−2371+550＝18102 B。净减成立；生命周期不继续堆进main。 |
| src/web/App.vue | 4086 B；改挂TopBar及对话框宿主，删除旧AppBar引用与文件，只有一套壳。 |
| src/web/shell/store.js | 12453 B；只增shell.topbarHidden及既有waterfallUi的pageCount/seekRequest，不另存路由/主题/键位/七项表。 |
| src/web/shell/theme.js | 1646 B；现createVuetify工厂的dark初值来自加载的手动偏好；不以Promise充布尔。 |
| src/web/shell/tokens.json | 2369 B；只登记既有尺度/构件取值和合法选择；JSON不属于代码后缀限额，但不能作为藏代码的豁免。 |
| src/web/waterfall/WaterfallPage.vue | 14055 B；下沉pageCount到既有store单写点，保留真实pendingPage，共用请求通道与提交/清理，不增加平行分页状态。 |
| src/web/artist-panel/SourceButtons.vue | 12431 B；改主题读取、两档瞬时视觉，删除无调用list模式主题按钮及死CSS。四处仍用的边框变量名保留，未因改名丢定义。 |
| src/server/http.js | 4153 B→约4260 B；handler闭包入口+1/finally−1，inflight唯一消费者为退出排空，不新建全局计数容器。 |
| src/web/main.js | 3519 B→约3650 B；原EventSource转登记调用；首次await键位加载后建根；不再this.es持副本。 |
| src/web/artist-panel/PanelList.vue | 7361 B＋约2600 B＝9961 B；已有entries是筛后全集，加入键盘/点击分流及组件内唯一锚点，不按虚拟视口误做全选。 |
| src/web/artist-panel/ArtistPanel.vue | 18700 B；fetch细节下沉，单项/批量转调同一writeSelection并重取；主题改读既有dark对。净增上界650 B，合19350 B，小于20000；不是无扣减依据地再塞一套写入。 |
| src/web/artist-panel/ArtistRow.vue | 7302 B→约7420 B；仅在click产生点带修饰键和原event，无选择策略副本。 |
| src/web/artist-panel/SourceManagerModal.vue | 11819 B→约11940 B；只将既有C.light读取改为按真实主题取对。 |
| src/web/dashboard/LogsModal.vue | 6979 B→约7100 B；与上行同类的渲染读出收敛，无日志业务扩边。 |

另核复用的scroll-visibility.js当前3963 B，职责仍是既有容器滚动显隐，补保焦/减动态而不新增平行监听。新文件按布局、输入纯函数、键位、主题、退出、装配边界预先拆分，不要求施工先产超限文件再后拆。当前近阈值存量不因“接近”一律强制预拆；真正将增长的main和ArtistPanel已有具体边界及算术。预估不是实物证明，施工技术出口仍须按代码后缀亲跑≤20000 B；本报告未把预算写成已施工体积gate。

**组合优先。** 新接口均为函数、事件、组件组合及createRoutes注入；未新增extends合同，也未要求通过继承改造存量。装配下沉为职责迁移，不是继承或补丁覆写。

**状态纪律。** 实际持有者登记在P:26的§2表，§3是依赖顺序表，不能仅因派单简称写“§3”而错认未登记。store/panel-stream为现存豁免，另有已显式登记的hotkeys.current与theme-state主题模式；S12的exiting在退出持有者行及P:270具体声明。handler的inflight为每个createHandler实例闭包；PanelList锚点、PageInput草稿、WaterfallPage的pendingPage及顶栏滚动位置为对应组件实例局部状态，不是漏登的新模块全局。未新增时间戳队列、第二键位表、第二连接或scrollResetSeq共享状态。

### 4.3 禁止补丁套补丁：成立

分页夹取只有既有paging.resolveTargetPage；前端只做输入域判定，不自行估末页。空集判定统一为WaterfallPage.isEmptyView，模板/watch同读；固定40仍由原服务端分页提供。选择落盘统一为panel-selection.writeSelection→既有POST选择端点，ArtistPanel原fetch删除下沉，单/批量不保留两份。退出先清理后响应和失败恢复位于原定lifecycle/exit-flow/panel-stream职责；没有链尾再补第二关闭实现。主题只由theme-state应用到Vuetify，组件只读该模式；七项表只有ACTIONS，六处序号/相邻验法不等于六份运行清单。没有薄包装保留旧AppBar、后置DOM刷色或另建分页游标。

### 4.4 禁止给不存在的东西加判定：成立

逐个核公开函数的生产消费：topbar-model的ACTIONS/overflowOf/edges/snapTarget/shouldResetScroll均由快捷区使用；page-input-model由PageInput使用；hotkeys只开放list/pageInput两个真实scope，preview仅登记默认数据，不开空解析分支；init加载由main唯一启动点调用，save由设置面调用，validate由保存链消费。panel-selection的selectableIds服务Ctrl+A/Shift，rangeIds服务真实连选；锚点被筛掉后退化单目标是可达状态，不是不存在的回退；writeSelection服务单项及批量，不新增selectAll恒等包装/toggleId错形公开面。

POST /api/exit请求体为空；services及getServer/getInflight都有真实清理消费，不带getExecutors或未实现的stop句柄。inflight在途数不等于socket连接数，SSE仍须关闭避免重连；相应判定有实际对象。getShell/getTheme、未知末页态、空waterfall/other快捷键scope、scrollResetSeq及count提示面均无活合同。加载失败保持默认、退出失败保活/重开监听等是原件支持的真实失败路径，不因含有回退就机械判违规。

### 4.5 修改空间：成立

同一事实只有一个运行时表示：路由由main解析下发；七项顺序ACTIONS；有效键位current且默认表不变；渲染主题只读Vuetify布尔且色值只在tokens；已提交页码/pageCount由setWaterfallView写，PageInput只产意图，WaterfallPage经clearIntent清；panel-stream唯一实例/登记表；选择持久真值在既有服务。version和seq分别表达快照代际及同代意图，不能合并成一个事实；默认表和有效绑定也不是两个有效配置副本。文档三处解析说明有维护耦合，运行时仍只由page-input-model解析，不构成三套实现。

视觉取值仍受冻结原件L63/L64/L66与P:367至P:369约束：复用同类构件和既有尺度，普通hover/active不能覆盖账号故障专色，不给既有Vuetify默认蓝新增扩散授权。该约束是原工程判据，不是本报告另造的附加条件。

## §5 核验过程、沿用证据与收尾自检

### 5.1 原件与现存代码交叉核对

直接G规则共26条：91、113至125、135、137、477至485、542；UI索引共15条：seq991至1003、1012、1014。已逐条核ledger定位及原件的rule/decision_ref/后发覆盖，不引用其他旧工程、旧补丁链或禁用tag。索引中历史“六项”“首次默认未锁定”等表述分别受G137/G479及G542覆盖；裁决豁免只修改122-b，不删122-a其他义务。未新建永久的中文散文解析机检工具。

| 实物核对点 | 核到的事实与本方案后果 |
| --- | --- |
| src/server/waterfall/paging.js:7、:25 | 固定40、空集pageCount至少1及服务端夹取真末页均实存；M3输入模型不复制分页规则。 |
| src/server/waterfall/snapshot.js | 文档Map、freeze/seek及版本归属实存；pageCountKnown生产值为true；无DOM。原有内部total不等于已删的实时提示接口。 |
| src/web/waterfall/WaterfallPage.vue | 实读init/applyView/seekTo/loadMore/refreshView及pendingPage/ownerVersion；现有number与append路径是新意图合同需覆盖的真实消费接缝，不能只改store数字。 |
| src/web/artist-panel/PanelList.vue:27 | 当前entries/渲染转发确存在；全选用筛后entries而非已渲染行，锚点放该组件即可，不要建全局选择副本。 |
| src/web/artist-panel/ArtistPanel.vue:398 | 原onSelect真实发POST并重取；方案下沉该fetch到唯一writeSelection，不保留原实现平行跑。 |
| src/web/artist-panel/ArtistRow.vue:22、:127 | checkbox原change与toggle载荷实存；鼠标修饰键须从click产生点带入，不能在上层凭空读取。 |
| src/web/artist-panel/panel-model.js | buildEntries产artist/society与数值artistId；可选集合排society且保持数值同型，范围算法无需UI。 |
| src/server/main.js:279 | 18项services、原装配段、其后才createServer的顺序均核，故采用惰性getServer/getInflight，不能先读取尚未初始化的server。 |
| src/web/main.js:33、:43；shell/theme.js:27 | 根实例创建、原EventSource三个处理器及createVuetify工厂均存在；启动等待和实例/登记迁移有真实接线对象。 |
| SourceButtons.vue:37、:127、:135 | list模式主题按钮/局部dark/CSS变量均实存，但现调用模式只有row/search/exception；删除按钮含完整开闭标签和死CSS。仍用边框变量不得误删。 |
| SourceManagerModal.vue:94；LogsModal.vue:45 | 两处硬读light实存，与ArtistPanel同类；改为真实主题取对能承接暗色冷启动验法。 |
| server/crawl/queue.js:17；scheduler.js:130；startup.js:18 | 既有恢复载体分别存在；不将queue简称当完整恢复实现，也不因S12另造checkpoint格式。 |
| server/artist-panel/stream.js:40；server/http.js | close会结束全部订阅；handler/原始响应路径可装配退出路由。HTTP排空是handler执行数，不能换成keep-alive socket总数。 |
| src/server/waterfall/reveal.js:16 | 唯一实际spawn为detached explorer；不是自建附属进程，不能据此构造进程名扫描/强杀/不存在的进程登记表。 |
| .git/hooks/pre-commit | 实读LIMIT=20000、规定代码后缀及“Split by feature before committing. Do not compress or generate around this limit.”；未改钩子或阈值。 |

对现有承接测试打开正文核过，不只看名字：paging.test.js的“113 固定40与末页”“112 筛后分页边界（纯函数面）”“114 超大页归末页（确证后）与未确证如实报”；view.test.js的“112 筛后逻辑分页边界”“114 超大页归末页原子提交”“115 冻结与刷新替换”；routes.test.js:96的同文档刷新/旧版本失效；waterfall.spec.js:287的刷新500旧卡仍可交互、提示并可重试。P:387的承接指针均结合用例名与正文核对，不以行号本身代替实际断言。

account-buttons-visual.spec.js:180的既有深色fixme也核了正文：本M以顶栏第四项提供可达触发面，验保留两主色，不复活已无生产调用的list主题按钮。当前产品尚未施工这些改动，本报告不宣称该fixme已解除或M3 e2e已绿。

### 5.2 本轮解析合同的独立内存探针

先前已完成的本轮会话内JavaScript探针，无文件读写、无网络；按当前两阶段合同建模，以预先列出的28个向量判断结果。它不是未来page-input-model实现，也不是产品gate。原始标记与汇总：

```text
SCOPE=IN_MEMORY_PLAN_CONTRACT_MODEL_NOT_PRODUCT_TEST
PARSER_CASES=28 FAIL=0
```

关键终态：`1111111111111111111`→overflow；`11111111111111111e1`→invalid；空串→empty；长前导零接1→valid(1)；`9007199254740992`→overflow。另含全零、MAX_SAFE_INTEGER、16个9、Unicode数字、标点、汉字、换行/制表、零宽、正负号、小数/指数和长串，均按合同分类。全串扫描属于输入域验证，17位上限只约束数值转换，不能为了上限漏读非法尾部。overflow仍提交一次有界target交服务夹取，不在前端截成另一页。

### 5.3 同候选r6真实HTTP/SQLite证据的沿用

沿用本会话`D:/tmp/b05-m3-sr6-probe.txt`，本轮重新读取原文；它使用真实createTaskRoutes/createUiPrefs/createHandler及内存SQLite，current/根启动部分为闭包契约模型。其生成命令为`node D:/tmp/b05-m3-sr6-probe.cjs`。以下是既有原始输出节选，**不冒称r7重新运行Node或实际M3组件**：

```text
EVIDENCE_SCOPE=PLAN_CONTRACT_MODEL_REAL_HTTP_SQLITE_NOT_PRODUCT_COMPONENTS
V29_RED={"currentIsA":true,"persistedIsB":true,"newKeys":{"list":false,"pageInput":false},"bootGateFails":true}
V30-AWAIT_SUCCESS_HELD={"rootCreated":false,"bootSettled":false,"loadFinished":false,"putDelta":0,"firstGetPending":1}
V30_SUCCESS_GREEN={"load":{"ok":true,"source":"stored"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
V30_HTTP-503_GREEN={"load":{"ok":false,"source":"default"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
V30_NETWORK-ABORT_GREEN={"load":{"ok":false,"source":"default"},"rootCreated":true,"firstGetPending":0,"firstGetSettled":1,"save":{"ok":true,"status":200},"currentIsB":true,"persistedIsB":true,"newKeys":{"list":true,"pageInput":true},"oldKeys":{"list":false,"pageInput":false}}
DEFAULT_BINDINGS_MUTATED=false
BOOT_VARIANTS=4 BASELINE_RED=1 CANDIDATE_GREEN=3 ASSERTIONS=PASS
```

这份证据只支持启动完成顺序/真实持久端点合同：v29可保存B后被迟到GET拉回A，v30扣GET时根未创建且PUT为0，三种落定路径后可保存B并保持current与持久一致。默认表不随current发布而被改写。冲突、保存HTTP失败及重启恢复亦有原始记录；不是用一句旧PASS代替当前v30的接口核对。

### 5.4 收尾自检与结论

- 41条覆盖表齐全，集合和顺序与派单一致；26条直接义务及15条索引均逐条核，不抽样。
- 新建15件、增量14件及既有指令复用/删除对象均核；五项分别判定，模块化四子条和20KB另展开，没有以测试绿替代结构判断。
- r4九观察及r5/r6/r30观察均独立重判；阻断0，观察单列，不要求观察清零后再派施工。
- 122-b豁免三处一致，122-a保留；无活count提示机制，不复活已取消入口或把提示缺席判缺漏。
- 候选取证与沿用范围在§1明确：恢复落盘读取仍为77083 B、`LastWriteTimeUtc=2026-11-16 10:57:30`；完整SHA沿用同候选既有实际取证，未重新取哈希或冒称新的开收尾哈希比较。
- 本次只新写`artifacts/B05/m3-plan-second-review-r7.md`；未改src/tests/ledger/tools/sources、方案、义务表或既有报告；未提交、checkout、stash、运行改工作树的build/e2e、改阈值或使用no-verify。未新建临时脚本或永久审核机检工具。

**结论：M3_PLAN_SECOND_REVIEW: PASS/0。** 本轮全量方案审核五项同时成立，M3方案终局全量闸通过，可派施工。该结论只对上述v30方案负责，不等于M3功能已交付或B05已收口；施工、实物gate和后续记账仍按各自阶段执行，记账由主控组织，本轮不回填终态。

可交施工：无附加条件。
