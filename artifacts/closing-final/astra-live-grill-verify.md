# Grill 核心要求实机核查

2026-12-14，上海时间。结论为部分达成。第 6 项社团列表可见，作品视图为空。第 5 项中 #582 仍有 12 个待确认候选。不能据此签发全量 PASS。

现场为 127.0.0.1:3001，netstat -ano 显示 Node PID 32996，启动于 04:46:45。工作区 HEAD 为 2cf3465f966596e66055e80cc439f177ed06dfe0，有既存改动。版本号仅标识取证工作区。Node v24.21.0 用 DatabaseSync('.data/r275.db',{readOnly:true}) 并设置 PRAGMA query_only，回读 1。浏览器为独立 Edge，拦截非同源及非 GET 请求。未切节点、登录、保存勾选或处理候选。

## 1　服务及构建

04:47 起 GET /api/health 返回 200 {"status":"ok"}，GET / 返回 200、435 字符，标题 R275 瀑布流浏览。Edge 真实加载 /assets/index-DNdsJg3v.js 和 /assets/index-BiUTMizU.css，均 200，仪表盘可交互。

## 2　账号与卡片

GET /api/platform/accounts 200，6 个 valid（P 5、D 1）。GET /api/platform/ports 200，10 项（P 8、D 7907、Y 8377）。按平台与 UID 核对，6 条绑定全部命中。GET /api/dashboard/ports 的 pixiv 有 8 行。Edge /#/dashboard 实际渲染 10 张 port-card，7911–7915 顺序显示 24061201、130008413、129889720、129942203、129922584，均为“平台绑定 · 登录有效”。7916–7918 的 savedAccountUid 均为 null，显示“尚未登录”。8 张卡片头出现“暂无可信状态”0 次。网络观测字段另列，7912–7915 状态未知，7916–7918 待确认，不能当作已有抓取样本。

## 3　出口与 7911 计数

verge-mihomo PID 15940 监听 9097、7911–7918。通过项目 clashRuntime().controller.groups() 读取 /proxies，readNode 复核选中叶节点。04:49:23 以项目 httpGet 逐口指定 egress={kind:'port',port}、freshProxy=true 访问 https://api.ipify.org，8 个 HTTP 200。curl.exe 的 Schannel 失败未计作出口故障。

|端口|组大小 / 从 0 起的索引|节点别名末 8 位|实测 IPv4|面板 IP|
|---|---|---|---|---|
|7911|1 / 0|f14eac2b|136.0.5.187|一致|
|7912|103 / 12|324a94da|124.244.210.112|一致|
|7913|103 / 60|74368765|3.115.7.192|一致|
|7914|103 / 57|972beb4c|13.192.209.192|一致|
|7915|103 / 59|ad34a333|35.78.235.45|一致|
|7916|103 / 16|e79d05c8|52.195.167.50|一致|
|7917|103 / 61|0d379a62|18.181.80.137|一致|
|7918|103 / 55|8e0c3a4d|54.238.236.130|18.181.221.135|

7912–7918 实测 7 个不同 IP，节点别名全部与面板一致。7918 同节点的即时出口与面板采样有差异。未验证长期固定性或全池最优。

04:48:28 端口 7911 本轮 network_error=0，随后升为 1。04:49:51 卡片显示成功 188、网络错误 1、最近错误 network timeout。按启动时间筛 port_observation，后续采样 HTTP 200/ok 276 条、pending 1 条，另有 ok/NULL 1 条，唯一 network_error 是 id=6610、ts=1797194935227、ajax/catalog、status=0、network timeout。没有看到把 200 计作错误或成批 unknown error 的旧现象。仅凭超时记录无法确认外部故障原因。

**后续复测修正。** 04:54:39 再测 8 口均 200，实测 IP 与上表逐一相同，7918 面板仍不一致。7912–7915 已变为 idle。7911 本轮已升至 2 次错误。第二条 id=7004、ts=1797195202923、ajax/catalog、status=200、error=network timeout。面板一次采样 run.ok=556、run.network_error=2，五分钟窗口 407/2。两条记录同属 collectionId 0eb3d9f1-2749-4410-a2d7-5f11c2bad203。src/server/platform/http-get.js:154–163 在响应头之后读正文超时会保留 HTTP 状态，pixiv.js:31–38 设 10 秒期限。故 200 与超时可并存。两次错误均有超时分类，未复现旧的无状态 unknown error，但没有逐请求的完整正文及耗时证据，不能断言零误报。

## 4　画师列表、快捷入口与社团（119、474、507、508、511、512）

GET /api/artists 返回 404。实际 GET /api/artist-panel 200，counts.total=918。Edge 1440×900 展开画师面板，918 个 .artist-row，两个“社团”按钮，均宽 36 px。名称按钮 clientWidth / scrollWidth 实测如下，七个样本没有截断。

|ID|可见名称|宽度 px|
|---|---|---|
|919|sarena|42 / 42|
|25|again_(depr4447)|110 / 110|
|32|akipopopopoon|97 / 97|
|60|asashin_(asn)|87 / 87|
|799|tomid|36 / 36|
|582|niliu_chahui|73 / 73|
|606|otakueden1995|97 / 97|

#919 没有 artist_folder 行，Y 41950 为手动绑定，行内仅 Y。#25 的真实链接为 Y yande.re/artist/show/52128、P www.pixiv.net/users/70308051、D danbooru.donmai.us/artists/375722。#582 显示 Y1/Y2/Y3。#919、25、582、606 的复选框均通过 Playwright click({trial:true}) 可操作性检查，checked 分别为 false、false、true、false。没有点击写入，不判持久化。只核对外链目标，未打开外站主页。

生产 society 有 82 条 confirmed；接口 societies 仅有 13→画师 582、16→画师 606，均有同名目录，页面没有另起重复行。其余 80 个未展示。

## 5　通知与启动发现（25、1098、1055–1059）

GET /api/notifications 200，runId 69ec6748-7a91-4b93-b7d2-c9c4a6a7527e。90 张卡中 24 张抓取失败取 artistName，66 张 A04 取 target.preview.artistName。空名 0，与画师面板不一致 0。88 张与目录名相同，另外两张为无目录的 #919 sarena、#918 haori_io。Edge 展开两个通知组，看到 akipopopopoon 和“niliu_chahui · 候选 #453”等，另有“niliu_chahui · 相似度检索中”。src/server/wiring/notification-domain.js:25 按画师显示名再取目录名；现场未找到能单独证明第一项为空而命中目录的样本。

### 关联状态

以 artist-panel、binding_candidate、account.binding_origin 和 identity_event 交叉核对。下表五人均为 confirmed，列出的 15 条绑定均为 auto。末列按账号关联 binding_auto 事件取最近时间，均早于本次 04:46:45 启动。

|对象|已自动建联的 UID|候选状态|最近自动建联（上海）|
|---|---|---|---|
|#25 AgAin|Y 52128、P 70308051、D 375722|275 confirmed，待确认 0；AgAin 是 P 名|12-14 01:08:22|
|#32 akipopopopoon|Y 53898、P 21446974、D 200243|10、437 confirmed，待确认 0；B04:32:crawl 是任务 71 抓取失败|12-14 01:09:35|
|#60 asashin_(asn)|Y 54482、P 29432311、D 203516|440 confirmed，P 有 local_work_author 100140480|12-14 00:41:10|
|#799 tomid|Y 44556、P 35738228、D 233852|431 confirmed，待确认 0|12-14 00:25:50|
|#582 niliu_chahui|Y 43532、33499、33878|179 denied，444–455 pending|12-14 00:51:57|

**启动进度限制。** 04:52:06 新增事件 3124（account:1561，画师 #10，Y），04:55 前后复查仍是最新事件。启动后确有自动建联活动，五个目标没有本次新增绑定。库中 51 位画师共 66 个 pending。启动器继承控制台输出，本次未取得该进程逐人 full attempt 日志或队列结束标记。startup-discovery.js:247–270、348–355 有直接取样、完整发现和延期重试，不能用健康响应、扫描完成或候选数稳定证明整轮已跑完。以下是当前快照及能确认的约束。

### #582 的 12 个通知

按 binding_candidate.evidence 解包，用平台与 UID 联查 account。12 项均无 local_work_author。startup-arbitration.js:96–131 要求当轮独立作品证据或无冲突的一致证据，并核账号占用和作品归属。历史线索数量不能替代当轮验证。

|候选|现场证据及限制|
|---|---|
|444 P 13693035、447 P 9568913、448 P 3218669|各 1 条作品候选，分别为 83679906、630235、740921。P 同时有 5 个候选，单条不能证明独立多作。|
|445 P 50258193 逆流茶会|81 个 workId、70 个 URL，均为 local_work_candidate。无其他账号占用，未保留当轮逐件仲裁结果，无法确定为何未升级。|
|446 P 5271609、450 Y 32279、451 Y 37018|已有归属分别为 #495、#495、#29，无法再次自动绑定到 #582。|
|449 Y 45022、452 Y 44091、453 Y 27624|各有标签及 1 个作品线索，Y 已绑定 3 个账号，另有 6 个待确认。|
|454 Y 27459|只有同名 catalog_tag 与 folder_name，作品证据 0。|
|455 D 142920|同名标签、目录及 1 条 P 147990420 到 D 11917185 的候选回链，未见已核实作者证据。|

用 startup-samples.js 的 localWorks 读取生产 local_file，按 id 排序得到 P 5 件、Y 244 件，初始样本 P 81281324、81580405，Y 1131428、1191742、1193121。此为当前选样复算，未冒充启动时远端返回。

## 6　瀑布流与合作作品（479、649）

- 生产 artist_selection 仅 #582。Edge 打开首页，GET /api/waterfall?strict=lenient&anchorWorkId=49487 返回 200、items.length=0。点击 #582 的“社团”，真实请求 strict=lenient&societyId=13，200、0 项，页面仍显示“当前勾选画师暂无已发布作品”。社团入口响应正常，空态文案未区分社团。
- 直接 GET /api/waterfall?artistId=582 和 ?societyId=13 均为 pageSize=40、pageCount=1、items=[]。对照 GET /api/waterfall?strict=lenient&artistId=490 为 200、6 页、首屏 40 项。
- #582 的 local_file 有 249 条 present=1，version_id 非空 0。identity_event 中 site_circle 的 niliu_chahui 有 271 个不同作品键，例如 Y:893055。按 source 和 source_pid 联查 work_source 命中 271 件，采样时 205 件仅 candidate、66 件没有 crawl_work 行，已发布 0。画师 #582 自身任务 786 running，进度从 record 137 到 138，candidate 从 257 增至 258。两组统计分别按社团作品键和抓取画师计数。
- src/server/waterfall/released-facts.js:19–32 从 releaseSet 取已发布集合，repository.js:212–224 再筛归属或站点社团标记。当前空列表与发布状态一致。全库 work_attribution、work_participant、society_relation 各 0 行。对 released 和 partial_released 作品展开 work_meta.tags_json.types，至少两个 artist 标签的作品 0 件。没有可供验证的已发布合绘正例，无法确认展示、去重和参与者归属。未绕过发布条件或补写生产数据。

## 第 2–5 项自证

2. 模块化。本次只写本报告，复用项目控制器、HTTP 和选样接口，无新增产品模块、继承、状态持有者或代码文件。
3. 单一实现。没有修改发布规则、加旁路、修补旧观测或重写候选。动态数据按采样时间区分。
4. 仅核实存在的事实。未新增校验或公开接口。没有把按钮可操作性等同保存成功，也未用未发布样本推定合作展示通过。
5. 修改空间。账号、端口、候选和发布状态沿用现有主键关联，未复制产品规则到新实现。无 src/、tests/ 改动，未运行全仓施工门禁，未改终局勾选表。
