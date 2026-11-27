# B06 M1 施工二审全量 r5

## §0 候选

| 起点 | `python -B D:/tmp/b06-second-r5/fingerprint.py start` |
|---|---|
| 候选 241 件 | `c5ed0029f9ccbf57523fc4a267db9c13942043f93999af05ba4271dfe2a64297` |
| 既有资产 1094 件，路径／长度／mtime | `5d20c444d6f201141da3f04582f6485b48adb83291b3f39f5eebda1b15311164` |


## §1 功能逐项

命令 `$p='D:/tmp/b06-second-r5'; node --test --test-timeout=15000 "$p/behavior.mjs" "$p/read-retry.mjs" "$p/sources.mjs" "$p/shared-state.mjs" "$p/same-path.mjs"` → `pass 20 / fail 0 / EXIT=0`。完整原始输出见 probes.txt。

| 项 | 判定 | 证据 |
|---|---|---|
| F1 | PASS | routes.js:7–12 → service.js:185–188；F1_UNKNOWN/BATCH 均 400／零任务，合法卡 200，仅用服务端 URL 和路径 |
| F2 | PASS | waterfall/repository.js:59–78,131–151；F2_SITES：D downloaded→deleted，Y 始终 not_downloaded，重下仅 D |
| F3 | PASS | transfer.js:22–45、runner.js:29–49；2991／5982 B 截断拒收，尺寸拒绝，清理后同任务完整落盘 |
| F4 | PASS | crawl/engine.js:122–163,229–239；普通与重扫晚成功／失败共四例，各调用 1、failed_terminal；下载 aborted／零文件 |
| F5 | FAIL | 执行／读面拆开；页键、在办、取件头及扩展名单点。前端共灭仍失败，见 §2 |
| F6 | FAIL | F6_KEYS 原键写任务、跨作品命中同任务、小版键清空；同作品同页异键仍合并，见 N1 |
| A1 | PASS | size-admission.js:33–51；ENOENT 后 failed、attempts 1、active 0、queued 1、temps 0；同 id 重试 completed |
| A2 | PASS | card-resolver.js:32–44,71–81；无会话 [client:P]，429 [client:P,fetch:P] 均无 URL；确认下架只取 Y |
| A3 | PASS | repository.js:83–98,131–151、filter.js:21–28、waterfall-model.js:28–31；等键两卡均显示已下载 |
| A4 | PASS | CSV :32＋fill rows.738 均待 @B06-M2；WaterfallPage.vue 的 download 空实现；588 三个 HTTP 用例通过 |
| A5 | PASS | 既有 activeCount 死面和 result.written 分支清除；批量／页键／在办各一处，§2 |
| B1 | PASS | card-resolver.js:36–45,79；P 空响应 [client:P,fetch:P]／url=null |
| B2 | PASS | Y 等键显示 downloaded、两筛选均排除；Y 异键和历史同键均不标已下载、两筛选均保留；D 专属路径不变 |
| B3 | PASS | 批量、页键和在办职责收敛到各自出口；原重合项与 R4-2 另判 |
| R4-1 | PASS | same-path.mjs：同路径旧键但新键申请得到 created=true、pending、新键、tasks=1；:81–82 |
| R4-2 | FAIL | sort-key 已收窄；移走徽标，external-links.js:23,31,40 仍消费来源行，见 §2 |
| R4-3 | PASS | ui-pref-catalog.js:8,10,12,13 四个无外部读者常量均私有，§2 |

| 新反例命令 | 原始输出摘录 |
|---|---|
| `node --test D:/tmp/b06-second-r5/version-in-flight.mjs` | `created:false, reason:"task_exists", task.content_key:"df87a382d7f9a6103d0ff7c39b40b160", tasks:1`；请求新键为 `8524a49944ae7ba2fa9d88067a7b0235` |
| `node --test D:/tmp/b06-second-r5/shared-conflict.mjs` | D 路径已有真实新键文件，Y 目标存旧键，实得 `created:true, task.id:1, tasks:1` |
| `node --test D:/tmp/b06-second-r5/version-commit.mjs` | `COMMIT={"status":"completed","before":"df87a382d7f9a6103d0ff7c39b40b160","after":"8524a49944ae7ba2fa9d88067a7b0235","samePath":true}` |

三组均用临时库和注入的站点结果；提交组使用真实 writer。GM-207 要求不同版本分别管理，GM-024/287 要求同内容本地原图跳过。


## §2 结构

| 判据 | 命令与实测 |
|---|---|
| 单向依赖 | `node D:/tmp/b06-second-r5/scan-domains.cjs` → `FILES=174 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；`FILE_CYCLES=0 PATHS=[]`；`DYNAMIC=[] UNRESOLVED=[]`。逐边见 domain-edges.tsv |
| 归属快照 | `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r5/contract.json` → `modules=294 seq=71/36 missing=0 state=2` |
| 单点 | `rg -n 'batch_not_supported|function pageIndexOf|ACTIVE_STATUSES|isActiveStatus|imageRequestHeaders|function extensionOfUrl' src/server`。各定义一处，见 authority.txt |
| 实际位置 | 批量 service.js:187；页键 platform/page-key.js:5–6；在办 task-status.js:3,5；头 platform/image-headers.js:3；URL 后缀 download/naming.js:35 |
| 死面 | `rg -n 'DOWNLOAD_STATES|result\.written|activeCount' src/server`。前两项零；activeCount 仅 runner.js:63→service.js:196→测试 |
| 偏好 | `rg -n 'WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)' src tests` 仅 ui-pref-catalog.js 内；:8,10,12,13 均私有；白名单由 :15 出料、:24 校验，order.js:9 与 task-routes.js:9 消费相应公开面 |
| 继承 | `rg -n '\bextends\b' src/server/download src/server/waterfall src/server/preview/hd.js src/server/platform/page-key.js src/server/platform/ui-pref-catalog.js src/web/waterfall` 退出 1、零命中 |
| 调用索引 | `python -B D:/tmp/b06-second-r5/module-imports.py` → `MODULE_ROWS=61`；module-imports.tsv 存导出与测试／生产导入点，下表为共灭实判 |

D/W/V 路径分别为 server/download、server/waterfall、web/waterfall。接口栏列生产消费者；状态「局部」表示无模块级写态。「存量」见表后证据。

| 模块 | 接口 | 移走问题 → 一起失效的输出 | 组合 | 状态 |
|---|---|---|---|---|
| D/admission.js | 通，service:169 | 通，去任务准入，批准单位和拒因共灭 | 通 | 局部 |
| D/card-resolver.js | 通，domain:43；取源和页键公开函数 | 通，去卡片取源，URL／版本／内容键共灭 | 通 | 局部 |
| D/domain.js | 通，wiring/download-domain:15；HTTP、main、库读端口 | 通，去默认生产装配，写／读／重下端口共灭 | 通 | 实例 |
| D/headers.js | 通，wiring/download-domain:23 | 通，去取件头适配，工厂结果共灭 | 通 | 局部 |
| D/naming.js | 通，admission/service/source-selection | 通，去正式文件命名，分站名／解析与替换后缀共灭 | 通 | 局部 |
| D/panel.js | 通，read-model:8 | 通，去面板状态投影，运行／历史／角标共灭 | 通 | 局部 |
| D/read-model.js | 通，domain:38、routes:18,23 | 通，去任务查询，进度和持久历史查询共灭 | 通 | 实例 |
| D/redownload.js | 通，domain:69→main:188→library/routes:61 | 通，去缺图主动重下，路径查卡与请求共灭 | 通 | 局部 |
| D/repository.js | 通，domain:37；写 service/runner，读 read-model | 通，去任务持久化，读写、认领、失败与恢复共灭 | 通 | DB 实例 |
| D/routes.js | 通，http/routes:115 绑定三签名 | 通，去下载 HTTP，POST 与两 GET 共灭 | 通 | 局部 |
| D/runner.js | 通，service:94,178,194–196 | 通，去队列执行，启停／唤醒／槽位共灭 | 通 | active/started 实例 |
| D/service.js | 通，domain:39，request/activeCount 有实测消费 | 通，去下载写链，准入／执行／终止共灭 | 通 | 实例 |
| D/size-admission.js | 通，domain:54,56 | 通，去实际尺寸及完整性，两种字节输入的校验共灭 | 通 | 调用局部 |
| D/source-of.js | 通，admission、headers、service | 通，去下载 URL 归站，分类结果失效 | 通 | 局部 |
| D/source-selection.js | 通，service:154；阈值有测试读取 | 通，去静态版本选择，策略阈值及选版同失效 | 通 | 只读 Set |
| D/task-status.js | 通，repository:3,5、panel:2,19 | 通，去在办分类，冻结枚举和谓词共灭 | 通 | 冻结列表 |
| D/transfer.js | 通，domain:50；平台 HTTP 和注入 sink | 通，去正式取件，两种字节传输结果共灭 | 通 | 任务实例 |
| D/writer.js | 通，service:102、domain:53 | 通，去原图落盘，缓冲写、流式暂存／提交／清理共灭 | 通 | sink 闭包 |
| W/display-source.js | 通，order:6、repository:12、D/card-resolver:7、preview/hd:11 | 通，去展示来源的有效行，取源及该行日期／PID 共灭 | 通 | 局部 |
| W/domain.js | 通，main:39 装配；:42 返回域端口 | 通，去瀑布装配，仓储／全序／视图／相似供给共灭 | 通 | 实例 |
| W/filter.js | 通，order:8；公开 DPY 标记函数 | 通，去卡片可见性筛选，黑名单、下载与边界谓词共灭 | 通 | 局部 |
| W/order.js | 通，domain:30，view 消费 orderKeys | 通，去可见全序，排序入口及其投影共灭 | 通 | 实例 |
| W/paging.js | 通，snapshot:12，分页测试补充 | 通，去分页算术，页大小／边界／计数／切片与夹取共灭 | 通 | 局部 |
| W/repository.js | 通，domain:22；返回面详见下表 | 通，去作品事实投影，卡／页／日期／定位／补回出料共灭 | 通 | 局部集合 |
| W/reveal.js | 通，http/routes:61，注入 spawn | 通，去库路径定位，定位端口及回执共灭 | 通 | 实例 |
| W/routes.js | 通，http/routes:18，视图和相似接口 | 存量，去视图分页，标签字典与相似事实仍可响应 | 通 | 常量 |
| W/snapshot.js | 通，view:12,50–62 | 通，去分页快照，freeze／seek／anchorByCurrent 共灭 | 通 | 实例 Map |
| W/sort-key.js | 通，order:7；:18 在内部及排序测试消费 | 通，去排序，来源秩、页秩、比较器共灭 | 通 | 秩表局部 |
| W/view.js | 通，domain:35；路由调用三个读面 | 通，去瀑布视图，构建／分页／单卡目标查询共灭 | 通 | 实例 |
| preview/hd.js | 通，http/routes:62；字节识别输出有测试 | 通，去高清取件，格式识别／动图排除／取件入口共灭 | 通 | 局部 |
| platform/page-key.js | 通，下载两个文件、瀑布两个文件、高清 | 通，去页键解释，选页、命名、本地页号与页秩失去输入 | 通 | 局部 |
| platform/ui-pref-catalog.js | 通，crawl/task-routes、W/order、偏好测试 | 通，去瀑布偏好值契约，白名单／校验／名单读写解析共灭 | 通 | 冻结名单 |
| V/BlacklistModal.vue | 通，WaterfallPage:77 | 通，去黑名单编辑，表格、输入和提交共灭 | 通 | 实例 |
| V/CardActions.vue | 通，WaterfallCard:19 | 通，去单卡操作栏，按钮显示与操作事件共灭 | 通 | 实例 |
| V/CardContextMenu.vue | 通，WaterfallPage:78 | 通，去右键菜单，菜单项与派发共灭 | 通 | 实例 |
| V/card-identity.js | 通，WaterfallMasonry:32、preview-model:7 | 通，去逐卡身份，渲染与旋转键共灭 | 通 | 局部 |
| V/completion-refresh.js | 通，WaterfallPage:88 | 通，去完成后刷新，异步门及回执共灭 | 通 | 局部 |
| V/dpy-api.js | 通，DpyAction:14 | 通，去 DPY 标记请求，唯一客户端请求共灭 | 通 | 局部 |
| V/dpy-model.js | 通，CardContextMenu:27 | 通，去 DPY 目标提取，dpyAnchor 共灭 | 通 | 局部 |
| V/DpyAction.vue | 通，WaterfallPage:80 | 通，去 DPY 操作，确认／提交／失败处理共灭 | 通 | 实例 |
| V/DpyConfirmDialog.vue | 通，DpyAction:13，props/emits | 通，去标记确认，确认及结果展示共灭 | 通 | 实例 |
| V/external-links.js | 通，CardActions/ContextMenu、Toolbar、WaterfallCard | 通，去站点回链，构造和打开六个出口共灭 | 通 | 冻结路径 |
| V/foreground-color.js | 通，CardActions:36 | 通，去底色选前景，唯一颜色结果失效 | 通 | 局部 |
| V/layout-model.js | 通，WaterfallMasonry:33 | 通，去网格排布，列尺寸／跨度／落位／可见共灭 | 通 | 局部 |
| V/page-navigation.js | 通，WaterfallPage:87，读公开 store 函数 | 通，去分页导航，跳页与待定位消费共灭 | 通 | 实例 |
| V/preview-model.js | 通，Actions、Dialog/Image、Masonry/Page | 存量，去对话框导航，网格旋转仍有读写者 | 通 | 存量 angles |
| V/PreviewDialog.vue | 通，WaterfallPage:79；组件事件 | 通，去预览交互，导航／缩放／工具栏事件共灭 | 通 | 实例 |
| V/PreviewImage.vue | 通，PreviewDialog:46 | 通，去预览图显示，渲染与载入反馈共灭 | 通 | 实例 |
| V/PreviewToolbar.vue | 通，PreviewDialog:47 | 通，去预览工具栏，按钮和动作派发共灭 | 通 | 实例 |
| V/refresh-channel.js | 通，WaterfallPage:89 | 通，去刷新通知，订阅、消费及清理共灭 | 通 | 实例 |
| V/request-query.js | 通，WaterfallPage:83、page-navigation:4 | 通，去请求参数编码，视图与分页查询串共灭 | 通 | 局部 |
| V/similarity-api.js | 通，similarity-session:19 | 通，去相似轮次读取，单轮与增量查询共灭 | 通 | 局部 |
| V/similarity-model.js | 通，main:13、similarity-session:18 | 存量，去游标持久化，范围匹配仍被调用 | 通 | 注入存储 |
| V/similarity-session.js | 通，web/main:12、相似测试 | 通，去相似会话，事件接收、补读和停止共灭 | 通 | 实例 |
| V/tag-cn.js | 通，web/main:11、PreviewToolbar:67 | 通，去标签译名，预热和查表共灭 | 通 | 存量 map |
| V/view-anchor.js | 通，WaterfallPage:84,85 | 通，去视图锚点，页面锚与当前可见锚输出共灭 | 通 | 局部 |
| V/ViewFilterControl.vue | 通，WaterfallPage:76 | 通，去筛选控制，表单与事件共灭 | 通 | 实例 |
| V/waterfall-model.js | 通，Card:21、Toolbar:66、external-links:10 | **FAIL**，去下载徽标，回链及来源展示照用；去来源展示，下载态照用 | 通 | 局部 |
| V/WaterfallCard.vue | 通，WaterfallMasonry:31 | 通，去单卡渲染，显示与单卡事件共灭 | 通 | 实例 |
| V/WaterfallMasonry.vue | 通，WaterfallPage:75 | 通，去网格渲染，列布局、占位与子卡事件共灭 | 通 | 实例 |
| V/WaterfallPage.vue | 通，App.vue:53，编排子组件及 store | 通，去瀑布页面，页面编排一起失效 | 通 | 实例 |

| W/repository.js:287 | 生产消费者 |
|---|---|
| previewFacts / revealTarget | http/routes:63 / view:68 |
| cardsOf | order:24、download/domain:29,70、wiring/similarity:56、同文件 admittedPagesOf |
| pagesOf / postedAtOf | main:220,221 → DPY 查询 |
| postedAtOfSource / recoveryOf | order:31；recoveryOf 经 W/domain:35 |
| admittedPagesOf | wiring/similarity:42 |

| 持有者 | 读写核验 |
|---|---|
| main.js:52 library／authorization | 写 :182,:155；读 :82,194,230,317,355／:60,132,168,269,310,363,367 |
| main.js:52 recordFetcher／portObserver | 写 :142,:263；读 :159,173,309／:119,326,365 |
| main.js:52 platformClients | :95 建，:103 写；:97,105 读。download :192 为 const |
| artist-focus.js:4 | :9–11 订退，:14–17 分发；ArtistPanel.vue:246,266 与 open-artist.js:16 |
| 存量未登记 | preview-model.js:16 angles，:23–34 写，:18 读；tag-cn.js:8 map，:19 写、:11 读。r4 已登记观察，本轮无新增持有者 |


## §3 账目

| 项 | 对照输出 |
|---|---|
| 键与字段 | `python -B D:/tmp/b06-second-r5/ledger.py` → `KEYS 36 36 36 ONLY_CSV [] ONLY_FILL []`；`ANCHORS 104 FIELD_MISMATCHES 0 []` |
| 状态 | 28 已实现；708、717、718、724、732、733、738、739 均待 @B06-M2 |
| 证据 | 46 个 CSV 测试文件全部在定向集合。逐键核 id/loc/status/depends/test↔ev，原行在 ledger.tsv |

D＝src/server/download，其余路径相对 src/server。下表列实读片段与 M1 义务判定。

| CSV 行／seq | loc → 当前片段 | 账面／本轮判定 |
|---|---|---|
| 2／708 | D/admission.js:19 `if (input.explicitClick !== true) return { created: false, rea…`；D/service.js:116 ``；D/routes.js:10 `const result = await service.requestCard(body ?? {})` | 待 M2，部分锚不成立 :116 空→:119,187–188／PASS |
| 3／709 | D/admission.js:45 `workId: input.workId,`；D/service.js:169 `const decision = admitDownload(selected, { localComplete: loca…` | 已实现，锚成立／PASS |
| 4／710 | D/service.js:80 `const root = rootOf()`；D/admission.js:40 `if (localComplete) return { created: false, reason: 'local_com…` | 已实现，部分锚不成立 :80 取根→:81–89／FAIL（§1 新反例） |
| 5／711 | D/service.js:123 `const ext = extensionOfUrl(resolved.url)`；D/repository.js:28 `(artist_id, work_id, page_index, url, ext, target_rel_path, co…` | 已实现，部分锚不成立 :123 后缀→:126／PASS |
| 6／712 | D/service.js:184 `// 已解析单位仅供进程内 request() 使用，不作为公开请求体的旁路。`；D/routes.js:8 `path: '/api/download/request',` | 已实现，部分锚不成立 :184 注释→:187／PASS |
| 7／713 | D/runner.js:18 `while (active < concurrency) {`；D/service.js:53 `concurrency = 4,` | 已实现，锚成立／PASS |
| 8／714 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:90 `"UPDATE download_task SET status = 'pending', updated_at = ? W…` | 已实现，锚成立／PASS |
| 9／715 | D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/repository.js:117 `WHERE status IN ${ACTIVE},` | 已实现，锚成立／PASS |
| 10／716 | D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；D/admission.js:21 `if (input.convertTo != null && String(input.convertTo).toLower…` | 已实现，锚成立／PASS |
| 11／717 | D/panel.js:28 `return { expandable: true, running, history, badge }`；D/read-model.js:7 `panel() {`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 待 M2，锚成立／PASS |
| 12／718 | D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/repository.js:126 `FROM download_task WHERE status = 'completed' ORDER BY complet…` | 待 M2，锚成立／PASS |
| 13／719 | library/removal.js:20 `if (download) cleanups.push((artistId) => download.abortForArt…`；library/removal.js:21 `if (crawl) cleanups.push((artistId) => crawl.abortForArtist(ar…`；crawl/engine.js:249 `function abortForArtist(artistId) {`；D/repository.js:109 `WHERE artist_id = ? AND status IN ${ACTIVE},` | 已实现，锚成立／PASS |
| 14／720 | D/size-admission.js:13 `if (!Number.isInteger(width) \|\| !Number.isInteger(height) \|\| w…`；D/service.js:95 `repo,`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 已实现，部分锚不成立 :95 注入 repo→:98／PASS |
| 15／721 | D/service.js:60 `return stat.isFile() && stat.size > 0`；D/service.js:80 `const root = rootOf()` | 已实现，部分锚不成立 :80 取根→:81–82／PASS |
| 16／722 | D/service.js:80 `const root = rootOf()` | 已实现，部分锚不成立 :80 取根→:81–82／PASS |
| 17／723 | D/repository.js:62 `(artist_id = ? AND work_id = ? AND page_index = ?)`；D/service.js:165 `targetRelPath: withExtension(unit.targetRelPath, version.ext),` | 已实现，部分锚不成立 :165 换后缀→:167–168／PASS |
| 18／724 | D/panel.js:19 `const running = tasks.filter((task) => isActiveStatus(task.sta…`；D/read-model.js:7 `panel() {`；D/routes.js:17 `path: '/api/download/panel',` | 待 M2，锚成立／PASS |
| 19／725 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/routes.js:4 `export function createDownloadRoutes({ service }) {` | 已实现，锚成立／PASS |
| 20／726 | D/service.js:86 `if (!file.present) continue`；D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；library/repository.js:70 `upsertFile({ artistId, relPath, present = 1, owned = 0, conten…`；library/scanner.js:52 `contentKey: contentKeyOfFile(path.join(dir, name)),`；db/migrations/022_local_file_content_key.sql:2 `ALTER TABLE local_file ADD COLUMN content_key TEXT` | 已实现，锚成立／FAIL（§1 新反例） |
| 21／727 | D/routes.js:4 `export function createDownloadRoutes({ service }) {`；waterfall/filter.js:21 `export function excludeDownloaded(card) {`；waterfall/filter.js:35 `export function downloadFilterOf(strict) {`；waterfall/filter.js:55 `export function applyBoundary(cards, { markerOf, postedAtOfSou…` | 已实现，锚成立／PASS |
| 22／728 | D/repository.js:63 `OR (? IS NOT NULL AND content_key = ?)`；db/migrations/023_download_task_content_key.sql:2 `ALTER TABLE download_task ADD COLUMN content_key TEXT` | 已实现，锚成立／FAIL（§1 新反例） |
| 23／729 | D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/repository.js:117 `WHERE status IN ${ACTIVE},`；main.js:357 `download.start()` | 已实现，锚成立／PASS |
| 24／730 | D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；D/repository.js:117 `WHERE status IN ${ACTIVE},` | 已实现，锚成立／PASS |
| 25／731 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:83 `"UPDATE download_task SET status = 'failed', attempts = attemp…` | 已实现，锚成立／PASS |
| 26／732 | D/service.js:176 `now: clock(),`；D/read-model.js:7 `panel() {`；D/runner.js:18 `while (active < concurrency) {` | 待 M2，部分锚不成立 :176 时间→:178／PASS |
| 27／733 | D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/panel.js:23 `const badge = { running: 0, failed: 0, completed: history.leng…`；D/repository.js:126 `FROM download_task WHERE status = 'completed' ORDER BY complet…`；D/read-model.js:10 `history() {` | 待 M2，锚成立／PASS |
| 28／734 | D/repository.js:53 `return one("SELECT * FROM download_task WHERE status = 'pendin…`；D/runner.js:18 `while (active < concurrency) {`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 已实现，锚成立／PASS |
| 29／735 | D/service.js:80 `const root = rootOf()`；D/service.js:84 `if (unit.contentKey == null) return false`；D/admission.js:40 `if (localComplete) return { created: false, reason: 'local_com…` | 已实现，部分锚不成立 :80 取根→:81–89／FAIL（§1 新反例） |
| 30／736 | waterfall/repository.js:151 `downloadState: downloadStateOf(statusFile ?? null),`；library/download-state.js:5 `if (file.present === 0) return 'deleted'`；waterfall/repository.js:60 `return parsedWork.startsWith('D_') ? parsedWork.slice(2) : par…` | 已实现，锚成立／PASS |
| 31／737 | D/routes.js:4 `export function createDownloadRoutes({ service }) {`；D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/service.js:80 `const root = rootOf()` | 已实现，部分锚不成立 :80 取根→:81–82／PASS |
| 32／738 | library/presence.js:23 `const present = isFile(fsOps, path.join(root, f.rel_path))`；library/routes.js:54 `path: '/api/library/redownload',`；D/redownload.js:8 `return requestCard({ workId: card.workId, pageKey: card.pageKe…`；waterfall/repository.js:151 `downloadState: downloadStateOf(statusFile ?? null),` | 待 M2，锚成立／PASS |
| 33／739 | D/repository.js:116 `UPDATE download_task SET status = 'pending', run_epoch = ?, u…`；D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/read-model.js:10 `history() {`；main.js:357 `download.start()` | 待 M2，锚成立／PASS |
| 34／1030 | D/naming.js:14 `const pid = String(sourcePid)`；D/naming.js:16 `if (source === 'p') return ${pid} p${pageIndex} ${artist}.${e…`；D/naming.js:17 `if (source === 'y') return ${pid} ${artist}.${extension}`；D/naming.js:18 `if (source === 'd') return D_${pid} ${artist}.${extension}`；D/service.js:162 `contentKey: version.url === unit.url ? unit.contentKey : null,` | 已实现，部分锚不成立 :162 版本键→:165／PASS |
| 35／1031 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:90 `"UPDATE download_task SET status = 'pending', updated_at = ? W…`；D/service.js:80 `const root = rootOf()` | 已实现，部分锚不成立 :80 取根→:81–82／PASS |
| 36／1066 | D/source-selection.js:51 `const smaller = sameSizeSmaller(original, options)`；D/service.js:151 `function request(input) {`；D/transfer.js:22 `const sink = openSink(task)`；D/writer.js:30 `export function createOriginalSink({ root, relPath }) {`；platform/http-get.js:103 `export async function httpStream(`；D/size-admission.js:33 `export async function assertOriginalFileAdmission(filePath) {` | 已实现，部分锚不成立 :151 入口头→:154–158／PASS |
| 37／1070 | D/repository.js:117 `WHERE status IN ${ACTIVE},`；D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/routes.js:4 `export function createDownloadRoutes({ service }) {` | 已实现，锚成立／PASS |

738 已指到 waterfall/repository.js:151，状态与 M2 归属均成立。712 先前已校正，本轮 service 前移导致再次漂到注释。另有 13 处弱锚，表内均给替代。执行证据见 §1 与定向。


## §4 回归

| 命令／范围 | 结果 |
|---|---|
| `rg --files tests/unit tests/integration -g '*.test.js'` 取 download／waterfall／preview／similarity；`node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000 @f` | 171 文件、`tests 447 / pass 447 / fail 0 / skipped 0`，退出 0 |
| `node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000` | `tests 1631 / pass 1630 / fail 0 / skipped 1`，退出 0。末行 `# duration_ms 71906.3507` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子 12 后缀并查 `Length -gt 20000` | `CODE_FILES=760 CODE_COUNT=0`，全仓最大 19992 B；候选变更代码最大 WaterfallPage.vue 18731 B |
| `node tools/verify-batch-plan.mjs`／`node tools/verify-schedule.mjs` | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06`／`node tools/verify-readers.mjs` | T1—T7 PASS；`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1326` |

全量端口环境跳过一条（full.tap.txt:7106）。各 CSV 证据文件均在定向集合，`EVIDENCE_REFS=46 UNIQUE=46 NOT_INCLUDED=0`。


## §5 结论

| 阻断 | 结论 | 实测位置 |
|---|---|---|
| N1／726、728 | 旧任务未完成时，已知异键的新版本直接收到旧任务回执。 | §1 version-in-flight.mjs；download/repository.js:56–70、service.js:167–168 |
| N2／710、735 | 同路径异键提前返回 false，图库其他路径的已验证同内容被跳过，造成重复入队。 | §1 shared-conflict.mjs；download/service.js:81–89 |
| N3／726 | 允许异键建项后，落盘仍使用旧版路径，完成时替换旧版字节。 | §1 version-commit.mjs；download/service.js:143,165、writer.js:21,79 |
| R4-2／共灭 | 页面键、查询和配色已析出；来源回链与下载徽标仍独立存活。 | waterfall-model.js:10,19,28；external-links.js:23,31,40；WaterfallCard.vue:31–35 |

| 最高要求 | 裁决 |
|---|---|
| 功能完整 | FAIL，四个 seq 的运行反例见 §1，八条 M2 归属逐行在 §3 |
| 模块化 | FAIL，前端展示模型共灭未过。目录与文件零环，组合及体积通过，新状态零 |
| 禁止补丁套补丁 | FAIL，准入已按异键放行，队列和正式落盘仍按未区分版本的身份处理 |
| 禁止无读者与冗余判定 | PASS，R4-3 四个常量已私有，批量分支一处，前轮所列死面清除 |
| 修改空间 | FAIL，版本事实跨图库匹配、任务识别、目标路径仍会分歧，实跑 N1–N3 |

| 观察 | 证据 |
|---|---|
| 账目 | 36 键字段对齐，738 锚已实；14 个次锚漂移，含 712。§3 列替代位置与独立可运行证据 |
| 存量 | §2 所列两处既有未登记状态及未触及职责，按存量登记审处理 |
| 起讫一致 | `python -B D:/tmp/b06-second-r5/fingerprint.py end` → `assets delta []`、`candidate delta []`。1094 件既有资产的路径／大小／mtime 相同，241 件候选哈希相同 |

**B06 M1 未通过终局闸。** 末行按 36 个 seq 计，710、726、728、735 未通过，共灭为独立结构阻断。

B06_M1_BUILD_REVIEW_SECOND: PASS 32 / FAIL 4
