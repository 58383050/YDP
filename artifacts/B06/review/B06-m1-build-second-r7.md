# B06 M1 施工二审全量 r7

## §0 指纹

|对象|起始实测|
|---|---|
|候选|36 seq。810 文件，SHA-256 `6c56430ac110d7fad336d556a3c5a2eb433cc13639a43df1ed0a5bee87bc0ccb`。|
|既有资产|2108 文件，清单含大小、纳秒 mtime，SHA-256 `e9353bf5b798421b28b163e656c0e898e7436f65d88333aa8d3e3e3d98f4cbab`。|
|命令|`python -B D:/tmp/b06-second-r7/fingerprint.py start`。r12 与 L 报告仅作索引。|
|结束快照|`python -B D:/tmp/b06-second-r7/fingerprint.py end`：同两 SHA，`assets delta []`、`candidate delta []`；既有资产 mtime 无变化。|

## §1 功能

同目录 `probes.tap.txt` 记录 `node --test --test-reporter=tap` 实跑。下表探针简称对应 `D:/tmp/b06-second-r7/*.mjs`。

|项目|判定与证据|
|---|---|
|F1 准入|通过。behavior：未知卡／批量 400，tasks/transfers/files 均 0；合法卡 200，取平台 URL。|
|F2 站点身份|通过。behavior：同号 D/Y 为 work 1/2，D `downloaded→deleted`，Y 无路径；重下 work 1。|
|F3 生命周期|通过。behavior：2991/5982 B 截断，`closed→verify→download_integrity_rejected→discarded`；1699×770 拒收；重跑 completed、active/queued 归 0。|
|A1 读故障|通过。read-retry：`failure=ENOENT,active:0,temps:0`；同任务 id=1 重试 completed、等字节。|
|A2／B1 转站|通过。sources：空页、无会话、429 均无 URL；确认下架后仅 `[client:Y,fetch:Y]`。|
|F4 重扫／终止|通过。behavior：普通／重扫晚成功及失败均 failed_terminal；下载 aborted，files=[]、active=0。|
|F6 内容键|通过。behavior：同摘要复用 id=1，替代小版键 null；本地等内容 local_complete、tasks=0。|
|R4-1／K1 写端版本|通过。same-path、version-in-flight 新版本各建项；version-commit 不覆旧；shared-conflict 等内容不建项。|
|A3／B2 等键共享|通过基例。shared-state 等键 D/Y downloaded，异键、历史等键未下载；deleted-own-present-shared 两卡徽标一致，两个筛选均排除。|
|A4／738 基例|通过，UI 待 M2。两支 r10/K4 双版本实跑均定位 `-1.jpg`；删除后 deleted，重下 `workId:1,pageKey:null`。|

|项目|判定与证据|
|---|---|
|726 等键共享|**失败**。shared-owned-unowned：两份真实等字节，D owned=1、Y owned=0；D downloaded、Y not_downloaded，两筛选也分裂。退出 1。|
|726 选择点|W/repository:79–87 先取 present 的本卡副本，未保留等键已下载事实；library/download-state:4–7 消费 owned。|
|K4 旧版预览|通过旧版基例。old-only-checked 以相同输入跑 r6 隔离快照与本轮：红 `returnedOld:true,localReads:1,upstreamCalls:0`；绿 `false,0,1`。|
|K4 删档可用性|**失败**。deleted-preview：无键 deleted，仍 `previewPath:"X/910 X.jpg",localReads:1,upstreamCalls:0,outcome:"read_failed"`；有键对照 null/0/1。退出 1。|
|K4 路径选择|W/repository:63–88 给路径、可用行与状态行；:132–135 卡片，:165 预览、:178 定位，D/redownload:6–8 透传 workId/pageKey。|
|646 页身份|W/repository:103–105 按 distinct pageKey；:118–120 卡片、:222 准入。683-admitted-pages-identity 五例复跑。|
|F5 读写／取件|通过。D/domain:37–71 分装执行、查询；platform/image-headers:3 给 D/headers:9、preview/hd；URL 后缀仅 D/naming:44。|
|A5／B3 单点|通过。批量入口 D/service:222，页键 platform/page-key:5，在办集合 D/task-status:3。|
|R4-2／K2/K3|通过。726-badge-source-split；display-source:18 选行、Web/source-display:10 取下标；angle/navigation 隔离结果见 §2。|
|R4-3|通过。platform/ui-pref-catalog:8–59 主题、列数、锚点、热键四常量只在本模块读。|

|红／绿对照|r7 实跑|
|---|---|
|两支 r10/K4 双版本|r10-red-green：仓外退回旧路径后 REDL_NEW/DELETED 都 null、736 0/3；恢复后均 workId=1，736 3/0。|
|r6 删除等键基例|同脚本用 r6 隔离快照重跑，Y deleted、fail 1；当前等键基例 D/Y downloaded、pass 1。|
|r6 原旧版预览探针|原远端依赖缺 priority，当前候选抛 TypeError。补齐夹具后，旧快照 0/1、当前 1/0；见上表。|

## §2 模块结构

|复核项|判定与证据|
|---|---|
|标识与日期分离|posted-at:7 与 recovery:12 各有独立出口。去掉 selectCardFile 后 recovery 单体仍绿；756 严格视图依赖卡片输入，集成红 1。|
|准入页与本地选择|**共灭不成立**。W/repository:206–228 候选页在移除选择时照常出料；已发布页 :229 调 cardsOf，耦合无关本地选择。|
|准入反证|`node D:/tmp/b06-second-r7/boundaries.mjs`：移除 select 后 683 4/1；红项仅发布＋候选合并。消费者 wiring/similarity:42。|
|角度与导航|同命令移 rotate90：角度 0/2、导航 6/0；移 buildSequence：角度 2/0、导航 5/1。|
|目录依赖／组合|见 Gate `CYCLES=0`；`rg -n '\bextends\b'` 按表路径全扫描，0 命中。|
|状态纪律|注册测试 3/3。rotation-model:15 写 rotate90/resetAngle；读含 rotationOf。tag-cn:8 写 ensureTags、读 translate。|
|状态继续|快照另含 artist-focus:4（:10–11 注册／:16 派发）、main:52（四槽与缓存）；下载 main:192 const。|
|公开面|`python -B D:/tmp/b06-second-r7/readers.py`：141 具名导出，ZERO=0。旧 result.written、domain.activeCount 已无命中。|

D 下载、W 服务端瀑布、V Web 瀑布、M Web 杂图、P 平台、H 预览、S 服务端、U Web。四格次序为接口／共灭／组合／状态。每行的出处是导出行及调用方 import 行。完整符号、双向边及测试路径见 r6 的 module-imports.tsv、readers.tsv。

|模块／导出行|生产调用面|移走问题后输出|四子条|
|---|---|---|---|
|D/admission.js:16|D/service.js:8；测试 1|正式下载准入→建任务输入|✓／✓／✓／✓|
|D/card-resolver.js:22|D/domain.js:10；测试 5|卡片取源→URL、尺寸、键和候选|✓／✓／✓／✓|
|D/domain.js:15|S/wiring/download-domain.js:3|生产下载装配→执行、查询与重下端口|✓／✓／✓／✓|
|D/headers.js:6|S/wiring/download-domain.js:4；测试 1|正式取件头适配→任务请求头|✓／✓／✓／✓|
|D/naming.js:12、23、35、44|D/admission.js:4、D/service.js:12、D/source-selection.js:4；测试 2|正式落盘定名→站点名、后缀、避重名|✓／✓／✓／✓|
|D/panel.js:18|D/read-model.js:3|运行面板→行、角标、本轮折叠历史|✓／✓／✓／✓|
|D/read-model.js:5|D/domain.js:6；测试 2|任务读面→面板与持久历史|✓／✓／✓／✓|
|D/redownload.js:4|D/domain.js:11；测试 2|重下入参转换→路径到卡片身份|✓／✓／✓／✓|
|D/repository.js:8|D/domain.js:5；测试 6|任务持久化→状态读写、查重和历史|✓／✓／✓／✓|
|D/routes.js:4|S/http/routes.js:28；测试 11|下载 HTTP→受理、面板、历史端点|✓／✓／✓／✓|
|D/runner.js:2|D/service.js:10|队列执行→唤醒、重试、启停、槽位|✓／✓／✓／✓|
|D/service.js:45|D/domain.js:4；测试 5|下载写链→受理、执行控制、中止|✓／✓／✓／✓|
|D/size-admission.js:26、33|D/domain.js:9；测试 4|实得原图准入→缓冲和流路径核验|✓／✓／✓／✓|
|D/source-of.js:3|D/admission.js:5、D/headers.js:4、D/service.js:13；测试 1|下载 URL 归站→唯一站点分类|✓／✓／✓／✓|
|D/source-selection.js:6、35|D/service.js:11；测试 2|静图取件版本→阈值、源与大小选择|✓／✓／✓／✓|
|D/task-status.js:3、5|D/panel.js:2、D/repository.js:3、D/service.js:14；测试 1|在办分类→SQL 集合和代码谓词|✓／✓／✓／✓|
|D/transfer.js:9|D/domain.js:7；测试 7|取件→字节或暂存文件|✓／✓／✓／✓|
|D/version-identity.js:7、11|D/repository.js:4、D/service.js:15|版本同一性→内容等同与任务去重|✓／✓／✓／✓|
|D/writer.js:18、30|D/domain.js:8、D/service.js:9；测试 7|正式原图写入→整份写和流暂存|✓／✓／✓／✓|
|P/page-key.js:5|D/card-resolver.js:9、D/service.js:16、H/hd.js:8、W/repository.js:11、W/sort-key.js:8；测试 1|页键解析→页号|✓／✓／✓／✓|
|P/ui-pref-catalog.js:9、11、15、24、35、83、98|S/crawl/task-routes.js:9、W/order.js:9；测试 3|瀑布偏好契约→键集、归一、校验|✓／✓／✓／✓|
|H/hd.js:18、93、110|S/http/routes.js:23；测试 4|高清预览取件→字节格式、动图准入及响应|✓／✓／✓／✓|
|W/display-source.js:12、25、32、38|D/card-resolver.js:7、H/hd.js:11、W/order.js:6、W/posted-at.js:5、W/recovery.js:10、W/repository.js:12；测试 1|有效展示来源→来源、下标、日期、PID|✓／✓／✓／✓|
|W/domain.js:18|S/main.js:39；测试 15|生产瀑布流装配→仓储、全序、视图接口|✓／✓／✓／✓|
|W/filter.js:13、21、27、35、42、47、55|W/order.js:8；测试 8|列表可见性→名单、下载和 DPY 筛选结果|✓／✓／✓／✓|
|W/order.js:12|W/domain.js:15；测试 5|可见全序→筛后序列与相似簇排序|✓／✓／✓／✓|
|W/paging.js:6、8、13、18、25|W/snapshot.js:12；测试 1|定长分页→页数、边界、切片、目标页|✓／✓／✓／✓|
|W/posted-at.js:7|W/domain.js:13|来源日期→作品日期与来源日期|✓／✓／✓／✓|
|W/recovery.js:12|W/domain.js:14|合格补回→补回判据|✓／✓／✓／✓|
|W/released-facts.js:8|W/domain.js:11|发布集合与来源接口→轮次、来源投影|✓／✓／✓／✓|
|W/repository.js:15|W/domain.js:12|✗ 去本地选择，候选身份仍存；发布并集受牵连|✓／✗／✓／✓|
|W/reveal.js:10|S/http/routes.js:20；测试 7|本地定位→资源管理器目标|✓／✓／✓／✓|
|W/routes.js:22|S/http/routes.js:18；测试 8|瀑布 HTTP→视图、翻页、定位、标签译表|✓／✓／✓／✓|
|W/snapshot.js:18|W/view.js:8|固定浏览快照→分页与锚点定位|✓／✓／✓／✓|
|W/sort-key.js:11、18、27|W/order.js:7；测试 1|卡片比较→来源、页序权重与全键比较|✓／✓／✓／✓|
|W/view.js:11|W/domain.js:16；测试 2|浏览读会话→首屏、后续页、定位代理|✓／✓／✓／✓|
|M/artist-focus.js:9、14|U/artist-panel/ArtistPanel.vue:95、M/open-artist.js:4；测试 5|定位事件→注册、退订与派发|✓／✓／✓／✓|
|M/artist-search.js:7、19|U/artist-panel/ArtistPanel.vue:96；测试 3|侧栏检索会话→形态分派、提交、取消、重试|✓／✓／✓／✓|
|M/batch-close.js:4|M/MiscSearchPage.vue:90；测试 1|关闭后同步→关闭、回读、应用|✓／✓／✓／✓|
|M/misc-search-api.js:14、23、27、37、49、53|M/MiscSearchPage.vue:91、M/MiscThumb.vue:18；测试 2|杂图 HTTP→建批、推进、读批、缩图地址、关闭|✓／✓／✓／✓|
|M/misc-search-labels.js:4、10、18、23、31、40、47、55、62、67、69|M/MiscSearchPage.vue:86、M/result-model.js:14、M/view-artist.js:5|杂图文案→状态、原因、候选及操作标签|✓／✓／✓／✓|
|M/MiscCandidateList.vue:35|M/MiscImageDetail.vue:49|图匹配候选→逐条候选展示|✓／✓／✓／✓|
|M/MiscGroupPanel.vue:58|M/MiscSearchPage.vue:92|画师结果组→展开、图行与定位|✓／✓／✓／✓|
|M/MiscImageDetail.vue:51|M/MiscSearchPage.vue:95|单图证据→缩图、候选与逐站详情|✓／✓／✓／✓|
|M/MiscImageRow.vue:19|M/MiscGroupPanel.vue:56、M/MiscPendingZone.vue:22、M/MiscUndecidedZone.vue:30|单图列表项→缩图和摘要、选择事件|✓／✓／✓／✓|
|M/MiscPendingZone.vue:24|M/MiscSearchPage.vue:94|待反查区→待处理图行|✓／✓／✓／✓|
|M/MiscSearchPage.vue:99|U/App.vue:61|杂图页装配→批次操作与结果交互|✓／✓／✓／✓|
|M/MiscThumb.vue:20|M/MiscImageDetail.vue:48、M/MiscImageRow.vue:17|杂图缩图→可读地址与图像显示|✓／✓／✓／✓|
|M/MiscUndecidedZone.vue:32|M/MiscSearchPage.vue:93|未决结果→分类及图行|✓／✓／✓／✓|
|M/open-artist.js:6|M/MiscSearchPage.vue:89；测试 5|移交画师定位→侧栏打开、请求事件|✓／✓／✓／✓|
|M/page-restore.js:4|M/MiscSearchPage.vue:88；测试 4|恢复入口→可恢复批次选择|✓／✓／✓／✓|
|M/result-model.js:87、108、127|M/MiscSearchPage.vue:87；测试 5|杂图结果投影→图行、组、分类计数|✓／✓／✓／✓|
|M/view-artist.js:44|M/result-model.js:16；测试 1|查看画师动作→分类、目标和提示|✓／✓／✓／✓|
|V/BlacklistModal.vue:52|V/WaterfallPage.vue:77|名单编辑→输入、导入、确认|✓／✓／✓／✓|
|V/card-identity.js:5|V/WaterfallMasonry.vue:32、V/preview-model.js:5、V/rotation-model.js:6；测试 1|组件卡身份→旋转键和渲染复用键|✓／✓／✓／✓|
|V/CardActions.vue:45|V/WaterfallCard.vue:19|卡片动作交互→旋转、标签和按钮事件|✓／✓／✓／✓|
|V/CardContextMenu.vue:29|V/WaterfallPage.vue:78|卡片右键→菜单选项与派发|✓／✓／✓／✓|
|V/completion-refresh.js:6|V/WaterfallPage.vue:88；测试 1|完成后刷新→调度与归属抑制|✓／✓／✓／✓|
|V/download-badge.js:8|V/WaterfallCard.vue:22；测试 6|下载状态展示→角标种类、文案|✓／✓／✓／✓|
|V/dpy-api.js:4|V/DpyAction.vue:14|DPY 提交→同源写请求|✓／✓／✓／✓|
|V/dpy-model.js:3|V/CardContextMenu.vue:27；测试 2|DPY 边界→卡片锚点载荷|✓／✓／✓／✓|
|V/DpyAction.vue:16|V/WaterfallPage.vue:80|DPY 操作入口→确认后写入与提示|✓／✓／✓／✓|
|V/DpyConfirmDialog.vue:模板|V/DpyAction.vue:13|DPY 确认交互→确认或取消|✓／✓／✓／✓|
|V/external-links.js:22、30、39、45、50、55|V/CardActions.vue:35、V/CardContextMenu.vue:26、V/PreviewToolbar.vue:65、V/WaterfallCard.vue:20；测试 4|外部回链→三类链接及打开|✓／✓／✓／✓|
|V/foreground-color.js:18|V/CardActions.vue:36；测试 1|前景对比→可读颜色|✓／✓／✓／✓|
|V/layout-model.js:13、23、33、48、65|V/WaterfallMasonry.vue:33；测试 1|瀑布布局→列数、尺寸、分列、可见性|✓／✓／✓／✓|
|V/page-navigation.js:7|V/WaterfallPage.vue:87；测试 1|浏览分页导航→请求、到位与跳转|✓／✓／✓／✓|
|V/preview-model.js:9、15、21、29、41、53、59、64|V/PreviewDialog.vue:50、V/PreviewImage.vue:31、V/WaterfallPage.vue:86；测试 3|预览交互→窗口步进、比例与高清入参|✓／✓／✓／✓|
|V/PreviewDialog.vue:56|V/WaterfallPage.vue:79|预览窗口操作→缩放、导航和互动作业|✓／✓／✓／✓|
|V/PreviewImage.vue:33|V/PreviewDialog.vue:46|预览图层→高清请求、图片渲染|✓／✓／✓／✓|
|V/PreviewToolbar.vue:72|V/PreviewDialog.vue:47|预览工具条→按钮、来源、译名|✓／✓／✓／✓|
|V/refresh-channel.js:6|V/WaterfallPage.vue:89；测试 2|刷新请求归属→发送与过期丢弃|✓／✓／✓／✓|
|V/request-query.js:6、13|V/WaterfallPage.vue:83、V/page-navigation.js:4|浏览查询编码→首屏和分页参数|✓／✓／✓／✓|
|V/rotation-model.js:18、23、33|V/CardActions.vue:34、V/PreviewDialog.vue:49、V/WaterfallMasonry.vue:34；测试 2|共享角度→读取、旋转、清除|✓／✓／✓／✓|
|V/similarity-api.js:4、10|V/similarity-session.js:19|相似轮事实→单轮及完成序列读取|✓／✓／✓／✓|
|V/similarity-model.js:4、8、15、21、27|U/main.js:13、V/similarity-session.js:18；测试 1|相似通知投影→游标及当前画师范围|✓／✓／✓／✓|
|V/similarity-session.js:24|U/main.js:12；测试 30|相似通知会话→轮次吸收与刷新|✓／✓／✓／✓|
|V/source-display.js:10、16|V/PreviewToolbar.vue:66、V/WaterfallCard.vue:21、V/external-links.js:10；测试 2|卡片来源展示→指定行及作品号|✓／✓／✓／✓|
|V/tag-cn.js:11、16|U/main.js:11、V/PreviewToolbar.vue:67|标签翻译→词典加载及查询|✓／✓／✓／✓|
|V/view-anchor.js:9、14|V/WaterfallPage.vue:84、V/WaterfallPage.vue:85|浏览锚点→取值与可视位置|✓／✓／✓／✓|
|V/ViewFilterControl.vue:32|V/WaterfallPage.vue:76|浏览筛选控件→模式展示与切换|✓／✓／✓／✓|
|V/WaterfallCard.vue:24|V/WaterfallMasonry.vue:31|单卡展示→图片、来源、徽标、事件|✓／✓／✓／✓|
|V/WaterfallMasonry.vue:39|V/WaterfallPage.vue:75|多列展示→卡片分列与滚动|✓／✓／✓／✓|
|V/WaterfallPage.vue:93|U/App.vue:53|瀑布页装配→列表、分页、预览连接|✓／✓／✓／✓|

|模块／边界|调用与共灭|四子条|
|---|---|---|
|S/main.js 组合根|:192、:196、:220–226 装配下载、瀑布与 DPY；去掉生产装配，启动与接线均失效。登记 :52.|✓／✓／✓／✓|

## §3 账目

|核对|证据|
|---|---|
|36 键／108 锚|`python -B D:/tmp/b06-second-r7/ledger.py`：ONLY_CSV []、ONLY_FILL []、FIELD_MISMATCHES 0。|
|单一权威|tools/export-batch-table.mjs:30 读 fill。独立投影 fill 五字段，CSV 保留其 note，实际 `PROJECTED_CSV_IDENTICAL=True`。|
|状态|28 已实现、8 待 M2。49 ev 文件实跑 80/80；锚与行为分别判。|

D＝src/server/download，其余 loc 相对 src/server。

|CSV 行／seq|逐锚回读|账面与判定|
|---|---|---|
|2／708|D/admission.js:19 `if (input.explicitClick !== t…`；D/service.js:181 `explicitClick: true,`；D/routes.js:10 `const result = await service.…`|待 @B06-M2／锚✓|
|3／709|D/admission.js:45 `workId: input.workId,`；D/service.js:169 `return {`|已实现／锚✓|
|4／710|D/service.js:91 `return candidates.some(`；D/admission.js:40 `if (localComplete) return { c…`|已实现／锚✓|
|5／711|D/service.js:160 `const pageIndex = pageIndexOf…`；D/repository.js:28 `INSERT INTO download_task`|已实现／锚✓|
|6／712|D/service.js:222 `if (Array.isArray(card.items)…`；D/routes.js:8 `path: '/api/download/request'…`|已实现／锚✓|
|7／713|D/runner.js:18 `while (active < concurrency) …`；D/service.js:53 `clock,`|已实现／锚✓|
|8／714|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:90 `now,`|已实现／锚✓|
|9／715|D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/repository.js:117 `runEpoch,`|已实现／锚✓|
|10／716|D/writer.js:18 `export function writeOriginal…`；D/admission.js:21 `if (input.convertTo != null &…`|已实现／锚✓|
|11／717|D/panel.js:28 `return { expandable: true, ru…`；D/read-model.js:7 `panel() {`；D/panel.js:23 `const badge = { running: 0, f…`|待 @B06-M2／锚✓|
|12／718|D/panel.js:21 `.filter((task) => task.status…`；D/repository.js:125 `FROM download_task WHERE stat…`|待 @B06-M2／锚✓|
|13／719|library/removal.js:20 `if (download) cleanups.push((…`；library/removal.js:21 `if (crawl) cleanups.push((art…`；crawl/engine.js:249 `function abortForArtist(artis…`；D/repository.js:109 `now,`|已实现／锚✓|
|14／720|D/size-admission.js:13 `if (!Number.isInteger(width) …`；D/service.js:132 `if (result.bytes) await verif…`；D/runner.js:40 `if (repo.recordFailure(task.i…`|已实现／锚✓|
|15／721|D/service.js:62 `return stat.isFile() && stat.…`；D/service.js:83 `if (unit.contentKey == null) …`|已实现／锚✓|
|16／722|D/service.js:59 `function fileComplete(root, r…`；D/service.js:62 `return stat.isFile() && stat.…`|已实现／锚✓|
|17／723|D/repository.js:58 `findActive(unit) {`；D/service.js:201 `const existing = repo.findAct…`|已实现／锚✓|
|18／724|D/panel.js:19 `const running = tasks.filter(…`；D/read-model.js:7 `panel() {`；D/routes.js:17 `path: '/api/download/panel',`|待 @B06-M2／锚✓|
|19／725|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/routes.js:4 `export function createDownloa…`|已实现／锚✓|
|20／726|D/service.js:86 `if (!file.present) continue`；D/writer.js:18 `export function writeOriginal…`；library/repository.js:70 `upsertFile({ artistId, relPat…`；library/scanner.js:52 `contentKey: contentKeyOfFile(…`；db/migrations/022_local_file_content_key.sql:2 `ALTER TABLE local_file ADD CO…`；waterfall/repository.js:87 `const statusFile = usable ?? …`；waterfall/repository.js:132 `relPath: selection.relPath,`|已实现／锚✓；功能失败 §1|
|21／727|D/routes.js:4 `export function createDownloa…`；waterfall/filter.js:21 `export function excludeDownlo…`；waterfall/filter.js:35 `export function downloadFilte…`；waterfall/filter.js:55 `export function applyBoundary…`|已实现／锚✓|
|22／728|D/repository.js:63 `contentKey: task.content_key,`；db/migrations/023_download_task_content_key.sql:2 `ALTER TABLE download_task ADD…`|已实现／锚✓|
|23／729|D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/repository.js:117 `runEpoch,`；main.js:357 `download.start()`|已实现／锚✓|
|24／730|D/writer.js:18 `export function writeOriginal…`；D/repository.js:115 `UPDATE download_task SET stat…`|已实现／锚✓|
|25／731|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:83 `now,`|已实现／锚✓|
|26／732|D/service.js:214 `return { created: true, task …`；D/read-model.js:7 `panel() {`；D/runner.js:18 `while (active < concurrency) …`|待 @B06-M2／锚✓|
|27／733|D/panel.js:21 `.filter((task) => task.status…`；D/panel.js:23 `const badge = { running: 0, f…`；D/repository.js:125 `FROM download_task WHERE stat…`；D/read-model.js:10 `history() {`|待 @B06-M2／锚✓|
|28／734|D/repository.js:53 `nextPending() {`；D/runner.js:18 `while (active < concurrency) …`；D/runner.js:40 `if (repo.recordFailure(task.i…`|已实现／锚✓|
|29／735|D/service.js:91 `return candidates.some(`；D/service.js:84 `const candidates = [unit.targ…`；D/admission.js:40 `if (localComplete) return { c…`|已实现／锚✓|
|30／736|waterfall/repository.js:63 `function selectCardFile(files…`；waterfall/repository.js:135 `downloadState: downloadStateO…`；library/download-state.js:5 `if (file.present === 0) retur…`；waterfall/repository.js:25 `function platformWorkOf(parse…`|已实现／锚✓|
|31／737|D/routes.js:4 `export function createDownloa…`；D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/runner.js:40 `if (repo.recordFailure(task.i…`；D/admission.js:40 `if (localComplete) return { c…`|已实现／锚✓|
|32／738|library/presence.js:23 `const present = isFile(fsOps,…`；library/routes.js:54 `path: '/api/library/redownloa…`；D/redownload.js:6 `const card = cardsOf(artistId…`；waterfall/repository.js:86 `const ownRow = ownCurrent[0] …`|待 @B06-M2／锚✓|
|33／739|D/repository.js:113 `resumeUnfinished(now, runEpoc…`；D/panel.js:21 `.filter((task) => task.status…`；D/read-model.js:10 `history() {`；main.js:357 `download.start()`|待 @B06-M2／锚✓|
|34／1030|D/naming.js:14 `const pid = String(sourcePid)`；D/naming.js:16 `if (source === 'p') return ${…`；D/naming.js:17 `if (source === 'y') return ${…`；D/naming.js:18 `if (source === 'd') return D_…`；D/service.js:162 `const fileName = downloadFile…`|已实现／锚✓|
|35／1031|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:90 `now,`；D/service.js:83 `if (unit.contentKey == null) …`|已实现／锚✓|
|36／1066|D/source-selection.js:51 `const smaller = sameSizeSmall…`；D/service.js:188 `const version = selectDownloa…`；D/transfer.js:22 `const sink = openSink(task)`；D/writer.js:30 `export function createOrigina…`；platform/http-get.js:103 `export async function httpStr…`；D/size-admission.js:33 `export async function assertO…`|已实现／锚✓|
|37／1070|D/repository.js:117 `runEpoch,`；D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/routes.js:4 `export function createDownloa…`|已实现／锚✓|

## §4 Gate

|命令|实测|
|---|---|
|`node --test --test-reporter=tap --test-concurrency=4 --test-timeout=180000`|`# tests 1653 / # suites 0 / # pass 1652 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 67457.9693`，exit 0。|
|同命令 concurrency=2，传 unit/integration 的 download/waterfall/preview/dpy/similarity|208 文件，`# tests 505 / # pass 505 / # fail 0`，exit 0。|
|同命令传 fill.ev 展开的 49 个文件|80/80，exit 0。|
|`node tools/verify-batch-plan.mjs`|`PASS V1–V7`|
|`node tools/verify-schedule.mjs`|`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`|
|`node tools/verify-batch-table.mjs B06`|`PASS BATCH-TABLE B06`|
|`node tools/verify-readers.mjs`|`PASS ZERO-READER keys=1331`|
|`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r7/contract.json`|`SNAPSHOT modules=300 seq=73/36 missing=0 state=4`。|
|`node D:/tmp/b06-second-r7/scan-domains.cjs`|`FILES=178 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；文件环 0，动态／未解析 0。|
|Get-ChildItem src,tests，钩子 12 种后缀，Length>20000|`CODE_FILES=780 COUNT=0 MAX=19992`。|
|`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`|`PASS_PACKAGE_CHECKS_ONLY`。|

## §5 根因与结论

|根因|影响 seq|实测位置|命令与原始输出|
|---|---|---|---|
|等键已下载事实缺统一裁决|726|W/repository:79–87；library/download-state:4–7|node --test D:/tmp/b06-second-r7/shared-owned-unowned.mjs → `"state":"downloaded"`／`"state":"not_downloaded"`、`# fail 1`。|
|预览本地可用性缺统一前提|702、736、738 联动|W/repository:69–76,165；preview/hd:135–143|node --test D:/tmp/b06-second-r7/deleted-preview.mjs → `"localReads":1,"upstreamCalls":0,"outcome":"read_failed"`；有键 0/1。|
|准入页身份依赖不相关的本地选择|683、646，牵涉 726/736|W/repository:206–238；wiring/similarity:42|node D:/tmp/b06-second-r7/boundaries.mjs → `select candidate EXIT=1 # tests 5 # pass 4 # fail 1`。|

|对照 r12 §2.7|判定|
|---|---|
|当前版本地文件|分歧。r12 以双版本删档、旧版-only、等键本卡缺失过关。r7 复现绿态，另有两组反例。|
|服务端共灭|分歧。r12 756 反证确认补回分离。r7 确认该点，683 分支证明卡仓储仍承担独立准入事实。|
|角度／导航|一致。仓外红绿互证，§2。|
|账目权威|一致。36 键、108 锚、字段差异 0，fill 投影等同 CSV，§3。|

ROOTCAUSE_ALIGN: 分歧 2

|最高要求|判定|
|---|---|
|1 功能完整|失败。726 两卡状态及筛选分裂；702 联动删档未回远端。|
|2 模块化|失败。准入页和本地选择共灭不成立。接口、组合、状态、体积通过。|
|3 禁止补丁套补丁|失败。W/repository:75,83 对本地可用性执行不同前提。|
|4 禁止无主判定|通过。141 具名导出有读者；A5 旧死面归零。|
|5 修改空间|失败。改变本地选档仍会触及与文件无关的准入页并集。|

|观察|证据|
|---|---|
|环境跳过|full.tap.txt L7167，候选监听口全被占。|
|重复求值|W/repository:154,157，同一选择器重复算。|
|阶段归属|八条明确待 M2，见 §3。|

终局闸未通过。末行以 36 个 seq 为分母，失败 726。702/683 联动及结构另列。

B06_M1_BUILD_REVIEW_SECOND_R7: PASS 35 / FAIL 1
