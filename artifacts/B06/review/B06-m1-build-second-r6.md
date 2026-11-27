# B06 M1 施工二审全量 r6

## §0 候选与边界

|项|取证|
|---|---|
|候选|seq 708–739、1030、1031、1066、1070。r11 与整改报告作定位索引。|
|起始清单|`python -B D:/tmp/b06-second-r6/fingerprint.py start`：候选 801，SHA-256 `622ee27512b836cae603acfcb8ec6f472b7d778cc9ce2994def930a7eb4cb7c9`。|
|既有资产|同命令记录 1199 个文件的大小与 mtime，清单 SHA-256 `6ac9bb83671034d9bd03e73c5865e82c681c0ed320626d1ec87baeb2f854952a`。|
|结束复核|1199 资产与 801 候选两次 SHA 相同，`assets delta [] / candidate delta []`；文件清单、mtime 对照未见既有资产再写入。|

## §1 功能与反例

命令均从仓根运行。下表短名 `probe(NAME)`＝`node --test D:/tmp/b06-second-r6/NAME.mjs`；完整原始输出在同目录。

|项|判定|证据／原始输出摘录|
|---|---|---|
|F1 准入|成立|`probe(behavior)` 退出 0。陌生卡 HTTP 400，`adapters:[],transfers:0,tasks:0,files:0`；批量 400；合法卡 200，使用服务端 `909.png`。|
|F2 站点身份|成立|同探针：D/Y 同号各是 work 1/2，D `downloaded→deleted`，Y 恒 `not_downloaded/null`；重下 `{"workId":1,"pageKey":null}`。|
|F3 传输|成立|同探针：`contentLength:null,bytes:2991,full:5982`；`closed→verify→download_integrity_rejected→discarded`；失败后 `active:0,files:[]`。|
|F3 重试与体积|成立|1699×770 拒绝；重试 `completed,attempts:2,active:0,queued:0,equalBytes:true`；null、空、NaN 留原图，10000000 B 命中同尺寸较小图。|
|A1 读取故障|成立|`probe(read-retry)` 退出 0：`id:1,failed,attempts:1,active:0,temps:0`，`closed→ENOENT→discarded`；同 id `completed,equal:true`。|
|A2／B1 取源|成立|`probe(sources)` 4/4，退出 0。无会话 `[client:P]`；429、空响应 `[client:P,fetch:P]`；确认下架 `[client:Y,fetch:Y]`。前三类 URL 均 null。|
|F4 终止|成立|`probe(behavior)`：普通和重扫的晚成功／失败均 `failed_terminal`，各 `calls:1`；下载晚结果 `aborted,active:0,files:[],library:0`。|
|F6 内容键|成立|同探针：键 `ff7fcc4c79ba85e63cb6c5d6ee797fca` 入任务 1；等键同任务，小版键 null，本地同内容 `local_complete,tasks:0`。|
|R4-1／K1 写面身份|成立|`probe(same-path)` 新键建 `pending`，路径 `-1.png`；`probe(version-in-flight)` 新任务 2；`probe(shared-conflict)` 命中 `local_complete,tasks:0`；`probe(version-commit)` `samePath:false`，旧摘要前后一致。四支退出 0。|
|A4／738|成立|CSV L32／fill 738 均待 `@B06-M2`；重下服务端入口实测见 K4。|

|项|判定|证据／原始输出摘录|
|---|---|---|
|A3／B2 基线|成立|`probe(shared-state)` 3/3。Y 等键 `downloaded/null`，两筛选均排除；异键、历史同键均 `not_downloaded`，两筛选均保留。探针更新徽标 import。|
|726 等键冲突|**不成立**|`probe(deleted-own-present-shared)` 退出 1：等键 D `downloaded,strictKeeps:false`，Y `deleted,strictKeeps:true`。GM-207 要求共享。|
|726 决策点|**不成立**|`server/waterfall/repository.js:109–119` 先命中本卡缺失行，未看等键在盘行。两徽标和「排除已下载」分裂。|
|K4 两版与删除|成立|`node --test D:/tmp/b06-r10/probe-versioned.mjs`、`node --test D:/tmp/b06-fix-k4/probe-real726y-versioned.mjs` 均 1/1。卡片与 reveal 同为 `-1.jpg`；删后 `present:0,state:deleted`，新旧时点重下均投 `workId:1,pageKey:null`。|
|K4 唯一入口|成立|`repository.js:96,156–168,197,201–203`；`download/redownload.js:6–8`。`rg -n 'matchLocalFile\|sharedLocalFileOf' src` 零命中。|
|K4 共灭实跑|成立|在仓外 `isolated` 运行 `node ../commutation.mjs`：`K4_COMMUTATION_PROBE` 三处，`pass 0/fail 3,EXIT=1,RESTORED=true`；恢复后 3/3，退出 0。|
|K5 注册|成立|`node --test tests/unit/waterfall/state-holder-registry.test.js`：3/3，退出 0；登记点与实读写见 §2。|

|项|判定|证据／原始输出摘录|
|---|---|---|
|F5 执行／查询|成立|`download/domain.js:37–71` 分别装配 service 与 readModel；`service.js:226–234` 只出执行，`read-model.js:7–12` 只出面板、历史。|
|F5 装配／取件|成立|`main.js:192` 下载为 const；`platform/image-headers.js:3` 给 download/headers:9、preview/hd:171；URL 扩展名只在 download/naming:44。|
|A5／B3|成立|`rg -n 'Array.isArray\((card\|input)\.items\)\|function pageIndexOf\|ACTIVE_STATUSES' src/server`：批量从 3 道到 service:222；页键从 2 到 platform/page-key:5；在办从 2 到 task-status:3。|
|A5 公开面|成立|`rg -n 'DOWNLOAD_STATES\|result\.written\|activeCount' src/server/download`：前两项 0；旧 domain.activeCount 1→0，runner→service 仍由 720 用例读取。|
|R4-3|成立|`rg -n 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests`：原 4 个公开常量现 4 个私有，仅 platform/ui-pref-catalog:8–59 命中。|
|R4-2／K2|成立|`tests/unit/waterfall/726-badge-source-split.test.js`：徽标缺席，来源展示和三类外链等值；卡片只读服务端下载态。|
|K3|成立|`tests/unit/waterfall/668-display-source-authority.test.js`、`726-display-row-single-point.test.js`：失效首行不抢有效行；K2/K3 合跑 8/8。实际选行在 display-source:18，Web 下标出料在 source-display:10–13。|
|K4 旧式路径反证|复现|仓外令选择器回首个本卡路径，两支输出探针均 `CARD=旧路径, REDL_NEW=null, REDL_DELETED=null`。两支仅打印，退出 0；原始输出见 isolated-probe-*.mjs.red.txt；同变异下 736 三断言 `pass 0/fail 3`，退出 1。|

|项|判定|证据|
|---|---|---|
|K4 旧版预览|**不成立**|`probe(old-only-preview)`：`downloadState:not_downloaded,present:null,previewOrigin:local,returnedOld:true`。真实盘读旧版 JPEG；探针打印，退出 0。|

## §2 结构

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
|H/hd.js:18、93、110|S/http/routes.js:23；测试 3|高清预览取件→字节格式、动图准入及响应|✓／✓／✓／✓|
|W/display-source.js:12、25、32、38|D/card-resolver.js:7、H/hd.js:11、W/order.js:6、W/repository.js:12；测试 1|有效展示来源→来源、下标、日期、PID|✓／✓／✓／✓|
|W/domain.js:15|S/main.js:39；测试 14|生产瀑布流装配→仓储、全序、视图接口|✓／✓／✓／✓|
|W/filter.js:13、21、27、35、42、47、55|W/order.js:8；测试 7|列表可见性→名单、下载和 DPY 筛选结果|✓／✓／✓／✓|
|W/order.js:12|W/domain.js:12；测试 5|可见全序→筛后序列与相似簇排序|✓／✓／✓／✓|
|W/paging.js:6、8、13、18、25|W/snapshot.js:12；测试 1|定长分页→页数、边界、切片、目标页|✓／✓／✓／✓|
|W/repository.js:15|W/domain.js:11|✗ 去本地文件选择，来源日期与补回独立存活|✓／✗／✓／✓|
|W/reveal.js:10|S/http/routes.js:20；测试 7|本地定位→资源管理器目标|✓／✓／✓／✓|
|W/routes.js:22|S/http/routes.js:18；测试 8|瀑布 HTTP→视图、翻页、定位、标签译表|✓／✓／✓／✓|
|W/snapshot.js:18|W/view.js:8|固定浏览快照→分页与锚点定位|✓／✓／✓／✓|
|W/sort-key.js:11、18、27|W/order.js:7；测试 1|卡片比较→来源、页序权重与全键比较|✓／✓／✓／✓|
|W/view.js:11|W/domain.js:13；测试 2|浏览读会话→首屏、后续页、定位代理|✓／✓／✓／✓|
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
|V/card-identity.js:5|V/WaterfallMasonry.vue:32、V/preview-model.js:6；测试 1|组件卡身份→旋转键和渲染复用键|✓／✓／✓／✓|
|V/CardActions.vue:45|V/WaterfallCard.vue:19|卡片动作交互→旋转、标签和按钮事件|✓／✓／✓／✓|
|V/CardContextMenu.vue:29|V/WaterfallPage.vue:78|卡片右键→菜单选项与派发|✓／✓／✓／✓|
|V/completion-refresh.js:6|V/WaterfallPage.vue:88；测试 1|完成后刷新→调度与归属抑制|✓／✓／✓／✓|
|V/download-badge.js:8|V/WaterfallCard.vue:22；测试 5|下载状态展示→角标种类、文案|✓／✓／✓／✓|
|V/dpy-api.js:4|V/DpyAction.vue:14|DPY 提交→同源写请求|✓／✓／✓／✓|
|V/dpy-model.js:3|V/CardContextMenu.vue:27；测试 2|DPY 边界→卡片锚点载荷|✓／✓／✓／✓|
|V/DpyAction.vue:16|V/WaterfallPage.vue:80|DPY 操作入口→确认后写入与提示|✓／✓／✓／✓|
|V/DpyConfirmDialog.vue:模板|V/DpyAction.vue:13|DPY 确认交互→确认或取消|✓／✓／✓／✓|
|V/external-links.js:22、30、39、45、50、55|V/CardActions.vue:35、V/CardContextMenu.vue:26、V/PreviewToolbar.vue:65、V/WaterfallCard.vue:20；测试 4|外部回链→三类链接及打开|✓／✓／✓／✓|
|V/foreground-color.js:18|V/CardActions.vue:36；测试 1|前景对比→可读颜色|✓／✓／✓／✓|
|V/layout-model.js:13、23、33、48、65|V/WaterfallMasonry.vue:33；测试 1|瀑布布局→列数、尺寸、分列、可见性|✓／✓／✓／✓|
|V/page-navigation.js:7|V/WaterfallPage.vue:87；测试 1|浏览分页导航→请求、到位与跳转|✓／✓／✓／✓|
|V/preview-model.js:18、23、33、40、46、52、60、72、84、90、95|V/CardActions.vue:34、V/PreviewDialog.vue:49、V/PreviewImage.vue:31、V/WaterfallMasonry.vue:34、V/WaterfallPage.vue:86；测试 1|✗ 去预览导航，卡片旋转仍独立运行|✓／✗／✓／✓|
|V/PreviewDialog.vue:55|V/WaterfallPage.vue:79|预览窗口操作→缩放、导航和互动作业|✓／✓／✓／✓|
|V/PreviewImage.vue:33|V/PreviewDialog.vue:46|预览图层→高清请求、图片渲染|✓／✓／✓／✓|
|V/PreviewToolbar.vue:72|V/PreviewDialog.vue:47|预览工具条→按钮、来源、译名|✓／✓／✓／✓|
|V/refresh-channel.js:6|V/WaterfallPage.vue:89；测试 2|刷新请求归属→发送与过期丢弃|✓／✓／✓／✓|
|V/request-query.js:6、13|V/WaterfallPage.vue:83、V/page-navigation.js:4|浏览查询编码→首屏和分页参数|✓／✓／✓／✓|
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

|四子条复核|判定与证据|
|---|---|
|接口|80 件依赖出入面已核，`CYCLES=0`。W/repository:7 命名深引用见存量登记 `legacy-audit.md:60`。|
|共灭|**不成立**。仓外 `node ../commutation-recovery.mjs`：移走本地选择后 756 补回 1/1。卡面旋转独立消费 V/preview-model:23，V/CardActions:71、WaterfallMasonry:127。|
|组合|`rg -n '\bextends\b'` 扫 80 件目录／文件，0 命中，退出 1。|
|状态|快照 4 个登记。V/preview-model:15，rotate90/resetAngle 写，二者与 rotationOf 读；V/tag-cn:8，ensureTags 写、translate 读。|
|状态续|M/artist-focus:4，:10–11 增删、:16 读；ArtistPanel:246/266 订退。S/main:52 槽写点 :142/:155/:182/:263，读取 :60/:119/:168–173/:188–203/:309–310/:363–367；缓存 :97–105；下载 :192 常量。|
|公开面|`python -B D:/tmp/b06-second-r6/readers.py`：`NAMED=138`，零导入 `ZERO` 0；实际边见表。|

## §3 账目

|项|实测|
|---|---|
|逐键|python -B D:/tmp/b06-second-r6/ledger.py → KEYS 36 36 36 ONLY_CSV [] ONLY_FILL []|
|字段|id、status、depends、test↔ev 均 36/36 对齐。ANCHORS 107，FIELD_MISMATCHES 17，均为 loc。|
|分布|28 已实现；708、717、718、724、732、733、738、739 待 @B06-M2。|
|738|CSV L32 与 fill 的 id、loc、ev、status、depends 均一致。M1 服务端段实跑见 §1。|

D＝src/server/download，其余 loc 相对 src/server。完整片段与逐键差异在 r6 的 ledger.tsv。

|CSV 行／seq|loc → 实读片段|账面|锚点与对齐判定|
|---|---|---|---|
|2／708|D/admission.js:19 `if (input.explicitClick !…`；D/service.js:116 `}`；D/routes.js:10 `const result = await serv…`|待 M2|不成立 service:116 → :181 显式点击；loc 与 fill 不同|
|3／709|D/admission.js:45 `workId: input.workId,`；D/service.js:169 `return {`|已实现|成立|
|4／710|D/service.js:80 `// 无内容键的旧请求形态没有版本事实，才以目标路…`；D/admission.js:40 `if (localComplete) return…`|已实现|不成立 service:80 → :91–94 比对本地摘要；loc 与 fill 不同|
|5／711|D/service.js:123 `const slash = posix.lastI…`；D/repository.js:28 `INSERT INTO download_task`|已实现|不成立 service:123 → :160 取请求页号；loc 与 fill 不同|
|6／712|D/service.js:184 `空行`；D/routes.js:8 `path: '/api/download/requ…`|已实现|不成立 service:184 空行 → :222 批量拒绝；loc 与 fill 不同|
|7／713|D/runner.js:18 `while (active < concurren…`；D/service.js:53 `clock,`|已实现|成立|
|8／714|D/runner.js:40 `if (repo.recordFailure(ta…`；D/repository.js:90 `now,`|已实现|成立|
|9／715|D/runner.js:56 `repo.resumeUnfinished(clo…`；D/repository.js:117 `runEpoch,`|已实现|成立|
|10／716|D/writer.js:18 `export function writeOrig…`；D/admission.js:21 `if (input.convertTo != nu…`|已实现|成立|
|11／717|D/panel.js:28 `return { expandable: true…`；D/read-model.js:7 `panel() {`；D/runner.js:40 `if (repo.recordFailure(ta…`|待 M2|成立；loc 与 fill 不同|
|12／718|D/panel.js:21 `.filter((task) => task.st…`；D/repository.js:126 `)`|待 M2|不成立 repository:126 → :125 已完成历史查询；loc 与 fill 不同|
|13／719|library/removal.js:20 `if (download) cleanups.pu…`；library/removal.js:21 `if (crawl) cleanups.push(…`；crawl/engine.js:249 `function abortForArtist(a…`；D/repository.js:109 `now,`|已实现|成立|
|14／720|D/size-admission.js:13 `if (!Number.isInteger(wid…`；D/service.js:95 `}`；D/runner.js:40 `if (repo.recordFailure(ta…`|已实现|不成立 service:95 尾括号 → :132 实得尺寸校验；loc 与 fill 不同|
|15／721|D/service.js:60 `try {`；D/service.js:80 `// 无内容键的旧请求形态没有版本事实，才以目标路…`|已实现|不成立 service:60、80 → :62、83 实际判断；loc 与 fill 不同|
|16／722|D/service.js:59 `function fileComplete(roo…`；D/service.js:62 `return stat.isFile() && s…`|已实现|成立|
|17／723|D/repository.js:62 `{`；D/service.js:165 `pageIndex,`|已实现|不成立 repository:62、service:165 → repository:58–72、service:201–202；loc 与 fill 不同|
|18／724|D/panel.js:19 `const running = tasks.fil…`；D/read-model.js:7 `panel() {`；D/routes.js:17 `path: '/api/download/pane…`|待 M2|成立|
|19／725|D/runner.js:40 `if (repo.recordFailure(ta…`；D/routes.js:4 `export function createDow…`|已实现|成立|
|20／726|D/service.js:86 `if (!file.present) contin…`；D/writer.js:18 `export function writeOrig…`；library/repository.js:70 `upsertFile({ artistId, re…`；library/scanner.js:52 `contentKey: contentKeyOfF…`；db/migrations/022_local_file_content_key.sql:2 `ALTER TABLE local_file AD…`；waterfall/repository.js:96 `function selectCardFile(f…`|已实现|成立；功能反例见 §1|
|21／727|D/routes.js:4 `export function createDow…`；waterfall/filter.js:21 `export function excludeDo…`；waterfall/filter.js:35 `export function downloadF…`；waterfall/filter.js:55 `export function applyBoun…`|已实现|成立|
|22／728|D/repository.js:63 `contentKey: task.content_…`；db/migrations/023_download_task_content_key.sql:2 `ALTER TABLE download_task…`|已实现|成立|
|23／729|D/runner.js:56 `repo.resumeUnfinished(clo…`；D/repository.js:117 `runEpoch,`；main.js:357 `download.start()`|已实现|成立|
|24／730|D/writer.js:18 `export function writeOrig…`；D/repository.js:117 `runEpoch,`|已实现|不成立 repository:117 → :115–116 任务重置；loc 与 fill 不同|
|25／731|D/runner.js:40 `if (repo.recordFailure(ta…`；D/repository.js:83 `now,`|已实现|成立|
|26／732|D/service.js:176 `ext,`；D/read-model.js:7 `panel() {`；D/runner.js:18 `while (active < concurren…`|待 M2|不成立 service:176 → :214 建任务回执；loc 与 fill 不同|
|27／733|D/panel.js:21 `.filter((task) => task.st…`；D/panel.js:23 `const badge = { running: …`；D/repository.js:126 `)`；D/read-model.js:10 `history() {`|待 M2|不成立 repository:126 → :125 持久历史查询；loc 与 fill 不同|
|28／734|D/repository.js:53 `nextPending() {`；D/runner.js:18 `while (active < concurren…`；D/runner.js:40 `if (repo.recordFailure(ta…`|已实现|成立|
|29／735|D/service.js:80 `// 无内容键的旧请求形态没有版本事实，才以目标路…`；D/service.js:84 `const candidates = [unit.…`；D/admission.js:40 `if (localComplete) return…`|已实现|不成立 service:80 → :91–94 内容去重；loc 与 fill 不同|
|30／736|waterfall/repository.js:96 `function selectCardFile(f…`；waterfall/repository.js:168 `downloadState: downloadSt…`；library/download-state.js:5 `if (file.present === 0) r…`；waterfall/repository.js:59 `function platformWorkOf(p…`|已实现|成立|
|31／737|D/routes.js:4 `export function createDow…`；D/runner.js:56 `repo.resumeUnfinished(clo…`；D/runner.js:40 `if (repo.recordFailure(ta…`；D/service.js:80 `// 无内容键的旧请求形态没有版本事实，才以目标路…`|已实现|不成立 service:80 → admission:40 完成则跳过；loc 与 fill 不同|
|32／738|library/presence.js:23 `const present = isFile(fs…`；library/routes.js:54 `path: '/api/library/redow…`；D/redownload.js:6 `const card = cardsOf(arti…`；waterfall/repository.js:96 `function selectCardFile(f…`|待 M2|成立|
|33／739|D/repository.js:116 `WHERE status IN ${ACTIVE}…`；D/panel.js:21 `.filter((task) => task.st…`；D/read-model.js:10 `history() {`；main.js:357 `download.start()`|待 M2|成立；loc 与 fill 不同|
|34／1030|D/naming.js:14 `const pid = String(source…`；D/naming.js:16 `if (source === 'p') retur…`；D/naming.js:17 `if (source === 'y') retur…`；D/naming.js:18 `if (source === 'd') retur…`；D/service.js:162 `const fileName = download…`|已实现|成立|
|35／1031|D/runner.js:40 `if (repo.recordFailure(ta…`；D/repository.js:90 `now,`；D/service.js:80 `// 无内容键的旧请求形态没有版本事实，才以目标路…`|已实现|不成立 service:80 → :83 本地已完成出口；loc 与 fill 不同|
|36／1066|D/source-selection.js:51 `const smaller = sameSizeS…`；D/service.js:151 `// 708 显式点击入口：请求体只带卡片身份（w…`；D/transfer.js:22 `const sink = openSink(tas…`；D/writer.js:30 `export function createOri…`；platform/http-get.js:103 `export async function htt…`；D/size-admission.js:33 `export async function ass…`|已实现|不成立 service:151 → :188 选取版本；loc 与 fill 不同|
|37／1070|D/repository.js:117 `runEpoch,`；D/runner.js:56 `repo.resumeUnfinished(clo…`；D/routes.js:4 `export function createDow…`|已实现|成立|

## §4 Gate

|命令|结果|
|---|---|
|`node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000`|`# tests 1648 / # suites 0 / # pass 1647 / # fail 0 / # cancelled 0 / # skipped 1 / # todo 0 / # duration_ms 80029.0483`|
|同命令改 `--test-concurrency=2`，参数为 `rg --files tests/unit tests/integration -g '*.test.js'` 中的 download／waterfall／preview／similarity|180 文件，`# tests 464 / # pass 464 / # fail 0 / # skipped 0`。|
|`node tools/verify-batch-plan.mjs`|`PASS V1–V7`|
|`node tools/verify-schedule.mjs`|`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`|
|`node tools/verify-batch-table.mjs B06`|`PASS T6 fill 键集合 — 36 键全部命中`、`PASS T7 fill 行对齐 — 已填行 id 全部对齐`、`PASS BATCH-TABLE B06`。|
|`node tools/verify-readers.mjs`|`PASS ZERO-READER keys=1326`|
|`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r6/contract.json`|`SNAPSHOT modules=296 seq=72/36 missing=0 state=4`。|
|`Get-ChildItem src,tests -Recurse -File`，按钩子 12 类后缀统计 `Length -gt 20000`|`CODE_FILES=771 COUNT=0 MAX=19992`。|
|`node D:/tmp/b06-second-r6/scan-domains.cjs`|`FILES=175 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；`FILE_CYCLES=0 PATHS=[]`；`DYNAMIC=[] UNRESOLVED=[]`。|
|账目证据回归|按 fill.ev 展开 47 件，`node --test --test-reporter=tap --test-concurrency=2 @f`：78/78，退出 0。|
|需求包|`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。|

## §5 根因对照与结论

|根因|seq|实测位置|命令与输出|
|---|---|---|---|
|当前版可用文件缺统一裁决。等键在盘与旧版兜底各自出料|726、736、702|W/repository:109–121,165–168,197；H/hd:132–142。GM-207 前半与 GM-162「对应」|probe(deleted-own-present-shared) → `"state":"downloaded"／"state":"deleted"，# fail 1`；probe(old-only-preview) → `returnedOld:true`|
|补回与本地文件各有独立事实边界|755／756、726／736|W/repository:96,241,305；W/domain:35|仓外 `node ../commutation-recovery.mjs` → `pass 1,EXIT=0`|
|卡面角度与预览导航各有独立调用边界|701、692／698|V/preview-model:18–40；V/CardActions:71、WaterfallMasonry:127|导入 rotate90/rotationOf 只调卡片角度 → `CARD_ROTATION=90`|
|同一 seq 的实现定位有两份索引|§3 的 17 行|rows CSV L2–37、fill.rows|`python -B D:/tmp/b06-second-r6/ledger.py` → `FIELD_MISMATCHES 17`|

|r11 归并|对照|
|---|---|
|R1，§2.7|分歧。选择入口共用与两版断言确立；r11 删除自检三红，r6 另有等键缺失和旧版预览反例。|
|R2，§2.7|一致。缺登记已闭合；注册用例 3/3，快照 state=4，与实际读写对齐。|

ROOTCAUSE_ALIGN: 分歧 1

|最高要求|判定及证据|
|---|---|
|1 功能完整|FAIL，726 跨站与 K4 预览联动失败，§1；§3 另有锚点差异。|
|2 模块化|FAIL，两件共灭未过，§2；体积与其余三子条通过。|
|3 禁止补丁套补丁|FAIL，W/repository:121 历史路径仍经高清本地优先出图。|
|4 禁止无主判定|PASS，138 具名导出有读者，A5 附可达调用。|
|5 修改空间|FAIL，下载与预览对当前版的本地可用性结论分歧，§1。|

|观察|证据|
|---|---|
|环境跳过 1|full.tap.txt L7155，所有候选监听口被占。|
|八条待依赖|§3 明确归 `@B06-M2`，归属本身通过。|

终局闸未通过。末行分母为 36 个 seq，17 行索引未对齐加 726 功能失败。结构阻断另列。

B06_M1_BUILD_REVIEW_SECOND_R6: PASS 18 / FAIL 18
