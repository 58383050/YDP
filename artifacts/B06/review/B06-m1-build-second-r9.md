# B06 M1 施工二审全量 r9

## §0 指纹

|对象|起始实测|
|---|---|
|候选|23:00:15 +08:00 开始。822 文件，清单 SHA-256 `540ad964687451416751324fd3acb7ae0e79fad7b0008a3b1f5ceefb519942b9`。|
|范围|src、tests、两份账目。清单含路径、大小、纳秒 mtime 与文件 SHA-256。|
|既有资产|6441 文件，路径／大小／mtime 清单 SHA-256 `78fbb8c493e343983dfd23229cdd535e0146ed6fbaae536e5a909131e4a862c1`。|
|命令|`python -B D:/tmp/b06-second-r9/fingerprint.py start`。O 报告仅作定位。|
|截止复核|23:06:10 +08:00，`fingerprint.py end` → `candidate delta []`，822 件与清单 SHA 完全一致，I1 通过。|
|既有材料|资产清单一处变化，`b06-r14/isolated3/src/server/waterfall/admitted-pages.js`。该副本未用于本轮探针。|

## §1 功能与反例

下表脚本简称均在 `D:/tmp/b06-second-r9`。旧探针在当前候选合跑 31/31；r13 原探针 12/12，打印型输出另判。

|项目|判定与取证|
|---|---|
|F1 准入|通过。behavior：未知卡、批量 HTTP 400，tasks/transfers/files=0；合法卡 200，服务端取源。|
|F2 站点身份|通过。behavior：D/Y 同号各 work 1/2；D 独立下载／删除，重下只发 work 1。|
|F3 传输|通过。behavior：截断 2991/5982 B，closed→verify→discarded；1699×770 拒收；重试落盘等字节。|
|F3 代选|behavior：null、空、NaN 保留原图；已知尺寸才比较并选较小版本。|
|A1 清理|通过。read-retry：ENOENT 后 active/temps=0；同 id=1 重试 completed。|
|A2／B1 转站|通过。sources：空页、缺会话、429 只留 P；确认下架 hits=[client:Y,fetch:Y]。|
|F4 终止与重扫|通过。behavior：迟成功／失败不复活，重扫 done，下载 aborted 无文件。|
|F6 内容键|通过写入基例。behavior：摘要进任务 1，等键复用；替代小版键 null。|
|A3／B2 等键共享|通过基例。shared-state 当前等键同态；shared-owned-unowned 与 deleted-own-present-shared 双 downloaded。|
|R4-1／K1 有键版本|通过。same-path、version-in-flight 异键另建；version-commit 不覆旧；shared-conflict 等键不建。|
|R4-1／K1 无键版本|**失败**。keyless-version-write：P 同页换版，分辨率 1800×800→2000×900，第二次退 local_complete。|
|无键实测|`node --test D:/tmp/b06-second-r9/keyless-version-write.mjs`，0/1：`"previewIsOld":true,"previewIsCurrent":false,"taskCount":1`。|
|K4 同原图选档|r8 duplicate-reveal 0/1→1/0。当前 relPath、预览、定位同为 `-1.png`，Explorer 目标存在。|
|K4 旧版与删档|r6 old-only-checked 红盘读 1、返回旧字节；当前 0 次盘读、1 次远端。单一缺失行有键／无键均 deleted。|
|A4／738|基例通过，UI 待 M2。r10 双版本删档后 relPath 仍为 `-1.jpg`，重下 workId=1；736-keyless-current-file 重下恢复。|
|K4 两类输入|r13 branch-pair、keyless、share-p2：r8 无键 deleted；本轮同夹具 downloaded，预览和定位恢复。|
|K4 无键边界|**失败**。W/repository:65–92 从本卡文件汇集摘要；无法排除同页已确认上一版，仍向预览／定位供旧档。|
|646／683 页身份|通过。W/page-identity:8–26 提供页事实；W/admitted-pages:24 只调 clusterKey。移除选档后 683 5/0。|
|R4-2／K2/K3|通过。726-badge-source-split、668-display-source-authority 实跑，展示行取下标。|
|R4-3 私有偏好|通过。platform/ui-pref-catalog:8–59 四常量仅文件内读。|
|摘要单点|通过。library/content-key:5–14 工厂，D/writer:5,24,35 分别整包、流式消费；728-content-key-algorithm 绿。|

|补充反证|实际输出|
|---|---|
|准入证实换版|`node --test D:/tmp/b06-second-r9/keyless-version-admitted.mjs` → `result:"versioned",versionIds:[2]`，旧文件仍触发 local_complete，0/1。|
|旧任务仍在跑|`node --test D:/tmp/b06-second-r9/keyless-version-inflight.mjs` → `first:1,second:1,reason:"task_exists",created:false`，0/1。|
|r10 红／绿|`node D:/tmp/b06-second-r9/r10-red-green.mjs`。旧路径两探针重下 null；恢复后指本卡；736 0/3→3/0。|
|r7 红／绿|以 r7 隔离副本复跑共享／删档，1/2；本轮 3/0；683 隔离移除选档后仍 5/0。|
|r13 边界回归|branch-pair 的 P 在 r8 为 deleted、r9 为 downloaded；share-p2 同样转绿。原 reach 已打印 local_complete。|

## §2 模块与权威

|项|判定及取证|
|---|---|
|F5 权威|写链管理与读面分装 D/domain:37–71；取件头 platform/image-headers:3；扩展名 D/naming:44。|
|A5／B3 单点|批量 D/service:222；页键 platform/page-key:5；在办 D/task-status:3；三处定义各一。|
|A5／R3 公开面|**失败**。W/domain:71 的 recovery、D/domain:65 的 stop 只有测试出口读者。详见 §5。|
|683／R3 单出口|通过。W/repository:189 四卡片输出，W/domain:48 合成；wiring/similarity:42 消费准入。|
|准入与选档共灭|通过。boundaries 移选档：683 5/0、卡片 1/5；移补回：补回 0/3、卡片 6/0。|
|旋转与预览|通过。移 rotate90：角度 0/2、导航 6/0；移 buildSequence：角度 2/0、导航 5/1。|
|K5 状态|注册测试 3/3。快照 4 行：rotation-model:15、tag-cn:8、artist-focus:4、main:52。|
|K5 读写|角度 rotate90/resetAngle 写，含 rotationOf 读；词典 ensureTags 写、translate 读；侧栏创建／销毁注册退订。|
|组合根状态|main:52 登记四个后赋值槽与平台缓存；:97–105 缓存读写，下载 :192 常量。|
|依赖／组合|下表实读调用面；18 域 CYCLES=0；表内 rg extends 退出 1。|
|索引限制|143 个具名导出均有导入，verify-readers 通过；域工厂返回对象另查实际生产读者。|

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
|D/writer.js:17、29|D/domain.js:8、D/service.js:9；测试 8|正式原图写入→整份写和流暂存|✓／✓／✓／✓|
|P/page-key.js:5|D/card-resolver.js:9、D/service.js:16、H/hd.js:8、W/repository.js:11、W/sort-key.js:8；测试 1|页键解析→页号|✓／✓／✓／✓|
|P/ui-pref-catalog.js:9、11、15、24、35、83、98|S/crawl/task-routes.js:9、W/order.js:9；测试 3|瀑布偏好契约→键集、归一、校验|✓／✓／✓／✓|
|H/hd.js:18、93、110|S/http/routes.js:23；测试 5|高清预览取件→字节格式、动图准入及响应|✓／✓／✓／✓|
|W/admitted-pages.js:9|W/domain.js:13|当前准入与已发布页并集→admittedPagesOf|✓／✓／✓／✓|
|W/display-source.js:12、25、32、38|D/card-resolver.js:7、H/hd.js:11、W/admitted-pages.js:6、W/order.js:6、W/posted-at.js:5、W/recovery.js:10、W/repository.js:12；测试 1|有效展示来源→来源、下标、日期、PID|✓／✓／✓／✓|
|W/domain.js:20|S/main.js:39；测试 18|生产瀑布流装配→仓储、全序、视图接口|✓／✓／✓／✓|
|W/filter.js:13、21、27、35、42、47、55|W/order.js:8；测试 9|列表可见性→名单、下载和 DPY 筛选结果|✓／✓／✓／✓|
|W/order.js:12|W/domain.js:17；测试 5|可见全序→筛后序列与相似簇排序|✓／✓／✓／✓|
|W/page-identity.js:8|W/domain.js:12；测试 1|作品页身份→版本页事实、去重页键|✓／✓／✓／✓|
|W/paging.js:6、8、13、18、25|W/snapshot.js:12；测试 1|定长分页→页数、边界、切片、目标页|✓／✓／✓／✓|
|W/posted-at.js:7|W/domain.js:15|来源日期→作品日期与来源日期|✓／✓／✓／✓|
|W/recovery.js:12|W/domain.js:16|合格补回→补回判据|✓／✓／✓／✓|
|W/released-facts.js:8|W/domain.js:11|发布集合与来源接口→轮次、来源投影|✓／✓／✓／✓|
|W/repository.js:15|W/domain.js:14；测试 1|本地卡片事实→卡片、页投影、预览、定位|✓／✓／✓／✓|
|W/reveal.js:10|S/http/routes.js:20；测试 8|本地定位→资源管理器目标|✓／✓／✓／✓|
|W/routes.js:22|S/http/routes.js:18；测试 8|瀑布 HTTP→视图、翻页、定位、标签译表|✓／✓／✓／✓|
|W/snapshot.js:18|W/view.js:8|固定浏览快照→分页与锚点定位|✓／✓／✓／✓|
|W/sort-key.js:11、18、27|W/order.js:7；测试 1|卡片比较→来源、页序权重与全键比较|✓／✓／✓／✓|
|W/view.js:11|W/domain.js:18；测试 2|浏览读会话→首屏、后续页、定位代理|✓／✓／✓／✓|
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
|V/download-badge.js:8|V/WaterfallCard.vue:22；测试 7|下载状态展示→角标种类、文案|✓／✓／✓／✓|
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

|模块|调用面与共灭|四子条|
|---|---|---|
|S/library/content-key.js:5,9,13|D/writer:5，D/service:6，library/scanner:9；摘要工厂、整包及文件摘要一起失效。|✓／✓／✓／✓|
|S/main.js|:192、:196、:220–226 生产组合根；移除装配，各启动与接线失效。|✓／✓／✓／✓|
|S/wiring/download-domain.js:6|main:45,192，移除默认生产装配，下载端口不再出料。|✓／✓／✓／✓|
## §3 账目

|核对|证据|
|---|---|
|36 键／113 锚|`python -B D:/tmp/b06-second-r9/ledger.py`：ONLY_CSV []、ONLY_FILL []、FIELD_MISMATCHES 0。|
|单一权威|tools/export-batch-table.mjs:30 读 fill。独立投影 fill 五字段，CSV 保留其 note，实际 `PROJECTED_CSV_IDENTICAL=True`。|
|状态|28 已实现、8 待 M2。55 ev 文件实跑 89/89；锚与行为分别判。|

D＝src/server/download，其余 loc 相对 src/server。

|CSV 行／seq|逐锚回读|账面与判定|
|---|---|---|
|2／708|D/admission.js:19 `if (input.explicitClick !== t…`；D/service.js:181 `explicitClick: true,`；D/routes.js:10 `const result = await service.…`|待 @B06-M2／成立|
|3／709|D/admission.js:45 `workId: input.workId,`；D/service.js:169 `return {`|已实现／成立|
|4／710|D/service.js:91 `return candidates.some(`；D/admission.js:40 `if (localComplete) return { c…`|已实现／成立|
|5／711|D/service.js:160 `const pageIndex = pageIndexOf…`；D/repository.js:28 `INSERT INTO download_task`|已实现／成立|
|6／712|D/service.js:222 `if (Array.isArray(card.items)…`；D/routes.js:8 `path: '/api/download/request'…`|已实现／成立|
|7／713|D/runner.js:18 `while (active < concurrency) …`；D/service.js:53 `clock,`|已实现／成立|
|8／714|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:90 `now,`|已实现／成立|
|9／715|D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/repository.js:117 `runEpoch,`|已实现／成立|
|10／716|D/writer.js:17 `export function writeOriginal…`；D/admission.js:21 `if (input.convertTo != null &…`；library/content-key.js:5 `export function createContent…`|已实现／成立|
|11／717|D/panel.js:28 `return { expandable: true, ru…`；D/read-model.js:7 `panel() {`；D/panel.js:23 `const badge = { running: 0, f…`|待 @B06-M2／成立|
|12／718|D/panel.js:21 `.filter((task) => task.status…`；D/repository.js:125 `FROM download_task WHERE stat…`|待 @B06-M2／成立|
|13／719|library/removal.js:20 `if (download) cleanups.push((…`；library/removal.js:21 `if (crawl) cleanups.push((art…`；crawl/engine.js:249 `function abortForArtist(artis…`；D/repository.js:109 `now,`|已实现／成立|
|14／720|D/size-admission.js:13 `if (!Number.isInteger(width) …`；D/service.js:132 `if (result.bytes) await verif…`；D/runner.js:40 `if (repo.recordFailure(task.i…`|已实现／成立|
|15／721|D/service.js:62 `return stat.isFile() && stat.…`；D/service.js:83 `if (unit.contentKey == null) …`|已实现／锚成立；无键换版不成立 §1|
|16／722|D/service.js:59 `function fileComplete(root, r…`；D/service.js:62 `return stat.isFile() && stat.…`|已实现／成立|
|17／723|D/repository.js:58 `findActive(unit) {`；D/service.js:201 `const existing = repo.findAct…`|已实现／成立|
|18／724|D/panel.js:19 `const running = tasks.filter(…`；D/read-model.js:7 `panel() {`；D/routes.js:17 `path: '/api/download/panel',`|待 @B06-M2／成立|
|19／725|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/routes.js:4 `export function createDownloa…`|已实现／成立|
|20／726|D/service.js:86 `if (!file.present) continue`；D/writer.js:17 `export function writeOriginal…`；library/repository.js:70 `upsertFile({ artistId, relPat…`；library/scanner.js:52 `contentKey: contentKeyOfFile(…`；library/content-key.js:5 `export function createContent…`；db/migrations/022_local_file_content_key.sql:2 `ALTER TABLE local_file ADD CO…`；waterfall/repository.js:65 `function selectCardFile(files…`；waterfall/repository.js:84 `const ownRow = ownCurrent.fin…`；waterfall/repository.js:92 `statusFile: verifiable ? usab…`|已实现／锚成立；无键换版不成立 §1|
|21／727|D/routes.js:4 `export function createDownloa…`；waterfall/filter.js:21 `export function excludeDownlo…`；waterfall/filter.js:35 `export function downloadFilte…`；waterfall/filter.js:55 `export function applyBoundary…`|已实现／成立|
|22／728|D/repository.js:63 `contentKey: task.content_key,`；library/content-key.js:5 `export function createContent…`；db/migrations/023_download_task_content_key.sql:2 `ALTER TABLE download_task ADD…`|已实现／锚成立；无键换版不成立 §1|
|23／729|D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/repository.js:117 `runEpoch,`；main.js:357 `download.start()`|已实现／成立|
|24／730|D/writer.js:17 `export function writeOriginal…`；D/repository.js:115 `UPDATE download_task SET stat…`|已实现／成立|
|25／731|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:83 `now,`|已实现／成立|
|26／732|D/service.js:214 `return { created: true, task …`；D/read-model.js:7 `panel() {`；D/runner.js:18 `while (active < concurrency) …`|待 @B06-M2／成立|
|27／733|D/panel.js:21 `.filter((task) => task.status…`；D/panel.js:23 `const badge = { running: 0, f…`；D/repository.js:125 `FROM download_task WHERE stat…`；D/read-model.js:10 `history() {`|待 @B06-M2／成立|
|28／734|D/repository.js:53 `nextPending() {`；D/runner.js:18 `while (active < concurrency) …`；D/runner.js:40 `if (repo.recordFailure(task.i…`|已实现／成立|
|29／735|D/service.js:91 `return candidates.some(`；D/service.js:84 `const candidates = [unit.targ…`；D/admission.js:40 `if (localComplete) return { c…`|已实现／锚成立；无键换版不成立 §1|
|30／736|waterfall/repository.js:65 `function selectCardFile(files…`；waterfall/repository.js:92 `statusFile: verifiable ? usab…`；waterfall/repository.js:124 `downloadState: downloadStateO…`；library/download-state.js:5 `if (file.present === 0) retur…`；waterfall/repository.js:25 `function platformWorkOf(parse…`|已实现／锚成立；无键换版不成立 §1|
|31／737|D/routes.js:4 `export function createDownloa…`；D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/runner.js:40 `if (repo.recordFailure(task.i…`；D/admission.js:40 `if (localComplete) return { c…`|已实现／成立|
|32／738|library/presence.js:23 `const present = isFile(fsOps,…`；library/routes.js:54 `path: '/api/library/redownloa…`；D/redownload.js:6 `const card = cardsOf(artistId…`；waterfall/repository.js:84 `const ownRow = ownCurrent.fin…`|待 @B06-M2／成立|
|33／739|D/repository.js:113 `resumeUnfinished(now, runEpoc…`；D/panel.js:21 `.filter((task) => task.status…`；D/read-model.js:10 `history() {`；main.js:357 `download.start()`|待 @B06-M2／成立|
|34／1030|D/naming.js:14 `const pid = String(sourcePid)`；D/naming.js:16 `if (source === 'p') return ${…`；D/naming.js:17 `if (source === 'y') return ${…`；D/naming.js:18 `if (source === 'd') return D_…`；D/service.js:162 `const fileName = downloadFile…`|已实现／成立|
|35／1031|D/runner.js:40 `if (repo.recordFailure(task.i…`；D/repository.js:90 `now,`；D/service.js:83 `if (unit.contentKey == null) …`|已实现／成立|
|36／1066|D/source-selection.js:51 `const smaller = sameSizeSmall…`；D/service.js:188 `const version = selectDownloa…`；D/transfer.js:22 `const sink = openSink(task)`；D/writer.js:29 `export function createOrigina…`；platform/http-get.js:103 `export async function httpStr…`；D/size-admission.js:33 `export async function assertO…`|已实现／成立|
|37／1070|D/repository.js:117 `runEpoch,`；D/runner.js:56 `repo.resumeUnfinished(clock()…`；D/routes.js:4 `export function createDownloa…`|已实现／成立|

## §4 Gate

|命令|实际尾部|
|---|---|
|`node --test --test-reporter=tap --test-concurrency=4 --test-timeout=180000`|tests 1669 / suites 0 / pass 1668 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 71279.3715，exit 0。|
|同命令 `--test-concurrency=1`|tests 1669 / suites 0 / pass 1668 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 224273.0363，exit 0。|
|同命令 concurrency=2，下载／瀑布／预览／DPY／相似 unit、integration|218 文件，521/521，exit 0。|
|按 fill.ev 展开 55 文件|89/89，exit 0。|
|`node tools/verify-batch-plan.mjs`|`PASS V1–V7`|
|`node tools/verify-schedule.mjs`|`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`|
|`node tools/verify-batch-table.mjs B06`|`PASS BATCH-TABLE B06`|
|`node tools/verify-readers.mjs`|`PASS ZERO-READER keys=1333`|
|`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r9/contract.json`|`SNAPSHOT modules=302 seq=74/36 missing=0 state=4`。|
|`node D:/tmp/b06-second-r9/scan-domains.cjs`|`FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`；文件环、动态和未解析均 0。|
|Get-ChildItem src,tests，按钩子 12 种后缀，Length>20000|`CODE_FILES=792 COUNT=0 MAX=19992`。|
|`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`|`PASS_PACKAGE_CHECKS_ONLY`。|

## §5 根因与结论

|缺失的唯一权威|影响 seq|实测位置|命令与原始输出|
|---|---|---|---|
|无键原图缺跨层版本归属。旧任务与旧文件均被当作当前版本|721、726、728、735、736；702、696 联动|platform/works/admission:101–103,232–245；D/service:83,201–203；D/version-identity:11–19；W/repository:74,82–92,153,167|`node --test D:/tmp/b06-second-r9/keyless-version-{admitted,inflight}.mjs` 分别运行：`versionIds:[2]`、`"second":"local_complete"`；`"reason":"task_exists","created":false`；两支均报旧尺寸与 0/1。|
|生产域返回面仍携带两项仅测试消费的能力|755/756、1066 的测试入口；结构独立计数|W/domain:58,71；D/domain:65；tests/integration/waterfall/_waterfall-fixture:102；tests/integration/download/1066-pixiv-unknown-size:107|`rg -n '\.recovery\b\|domain\.stop\(' src/server tests`：分别只见测试 fixture:102、756-recovery-fact-boundary:20、1066-pixiv-unknown-size:107 等读者。|

|一审 r14 §2.7|独立对照|
|---|---|
|R1 读面|分歧。r14 以 P1/P3 与删在盘优先变异证明，r9 复现；P 无键已准入换版仍读旧图。|
|R2 页编码|一致。admitted-pages:24 → clusterKey；683-page-identity-encoding 通过。|
|R3 域返回面|分歧。r14 的顶层准入键移除已确认；r9 查出另两项仅测试出口。|
|R4 摘要|一致。md5 工厂一处，整包／流式等键，728 两例通过。|
|R5 冻结|一致。r9 起讫 822 文件指纹完全相同。|

ROOTCAUSE_ALIGN: 分歧 2

|最高要求|判定|
|---|---|
|1 功能完整|失败。GM-207 要求不同版本分别管理，GM-141／287 的完成跳过限同一原图。无键换版两支反例均红。|
|2 模块化|通过。准入页、选档、补回、旋转与导航分别取证，状态登记与体积合规。|
|3 禁止补丁套补丁|失败。无键时，队列按位置、完成按非空文件、读端按既有摘要，各自推定当前版。|
|4 禁止无主判定|失败。两个 domain 返回面仅为测试消费。|
|5 修改空间|失败。版本准入已有新事实，队列、本地完成与预览未共用身份。|

|观察|证据|
|---|---|
|环境跳过|full-4.tap.txt、full-1.tap.txt L7233，候选监听口全被占。|
|既有审阅副本变化|r14 隔离 admitted-pages.js：2916→2932 B，mtime 22:19:05.065→23:01:57.124；候选不变，未用该副本。|
|阶段归属|8 项待 @B06-M2，逐键对齐。|

终局闸未通过。末行计 36 个 seq 与一项独立公开面阻断。五个 seq 的失败同属无键版本归属根因。

B06_M1_BUILD_REVIEW_SECOND_R9: PASS 31 / FAIL 6
