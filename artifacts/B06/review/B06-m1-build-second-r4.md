# B06 M1 施工二审全量 r4

## §0 候选与资产

| 项 | 本轮起点 |
|---|---|
| 审核候选 | 236 件，`386c4779bb0896427e2e8400f5fc3d9becff497762fec0d387891f553d583d7f` |
| 既有审核资产 | 1044 件，路径／长度／mtime 清单 `f39018162f3db07e490feb74fbf4fa1cb55fc6025dbd023fda15720b7628d4f2` |
| 取证命令 | `python -B D:/tmp/b06-second-r4/fingerprint.py start` |


## §1 逐项复判

| 项 | 判定 | 证据与说明 |
|---|---|---|
| F1 准入 | PASS | download/routes.js:7–12 → service.js:116–145,182–185。陌生卡 400，合法卡用服务端地址。 |
| F2 站点身份 | PASS | waterfall/repository.js:59–78,131–151。D/Y 同号不借路径；重下命中 D 的 workId 1。 |
| F3 生命周期 | PASS | download/transfer.js:22–45、runner.js:29–49。截断拒收，两次失败清理，原任务写入完整字节。 |
| F4 终止重扫 | PASS | crawl/engine.js:122–163,229–239；download/runner.js:29–37。四种迟到结果均不复活。 |
| F5 结构权威 | FAIL | 控制流单点已收敛；实际调用未满足全部共灭，见 §2。 |
| F6 内容键 | FAIL | download/service.js:78–86,157–166。键贯通、队列去重成立；同路径异键仍误跳过。 |
| A1 读取故障 | PASS | download/size-admission.js:33–51。ENOENT 进入失败、临时文件清零、释放后同任务成功。 |
| A2 会话与换源 | PASS | download/card-resolver.js:32–44,71–81。缺会话或 429 停 P，确认下架改走 Y。 |
| A3 共享状态 | PASS | waterfall/repository.js:83–98,131–151；waterfall-model.js:77–80；filter.js:21–28。跨站覆盖徽标和两筛选。 |
| A4 738 依赖 | PASS | CSV :32 与 fill 均待 `@B06-M2`；WaterfallPage.vue:361 尚无点击消费，588 服务端回归通过。 |
| A5 单点与死面 | FAIL | 批量／页键／在办均单点，旧死面已删；平台偏好表仍透出 4 个无外部读者常量。 |
| B1 空响应 | PASS | download/card-resolver.js:36–38,43–45,79。空结果停留原站。 |
| B2 徽标与筛选 | PASS | 同键、异键、历史同键三组均符合；另有同路径异键的新反例，见 F6。 |
| B3 共灭 | FAIL | 页键、在办分类归位有效；sort-key 与前端 waterfall-model 仍有独立输出，见 §2。 |

`node --test --test-timeout=15000 D:/tmp/b06-second-r4/behavior.mjs D:/tmp/b06-second-r4/read-retry.mjs D:/tmp/b06-second-r4/sources.mjs D:/tmp/b06-second-r4/shared-state.mjs`，`pass 19 / fail 0 / EXIT=0`。各行完整输出见 `probes.txt`。

| 原始标签 | 实测片段 |
|---|---|
| F1_UNKNOWN / F1_BATCH / F1_VALID | 400／查卡 1／取件 0／任务 0；400／任务 0；200／URL yande.re/909.png／任务 1 |
| F2_SITES | D downloaded→deleted，路径 D_910；Y 始终 not_downloaded、路径 null |
| F3_CUT / F3_SMALL / F3_DONE | 截断 2991／5982 B，failed；1699×770，failed；completed，saved=5982、equalBytes=true |
| F4_CRAWL / F4_DOWNLOAD | 普通与重扫晚成功／晚失败，calls 均 1、failed_terminal；下载 aborted、active 0、files [] |
| F6_KEYS | 原图 key=ff7fcc4c79ba85e63cb6c5d6ee797fca；同键 task_exists；JPEG key=null；等键本地跳过 |
| A1_FAIL / A1_RETRY | id 1：failed／attempts 1／active 0／queued 1／temps 0 → completed／active 0／queued 0／temps 0／equal=true |
| SOURCE no-session / http-429 | [client:P]／null；[client:P,fetch:P]／null |
| SOURCE confirmed / empty-p | [client:Y,fetch:Y]／Y；[client:P,fetch:P]／null |
| SHARED same | 两卡 downloaded，徽标 downloaded，两筛选均不保留；D 有路径，Y null |
| SHARED different / updated | 两例 Y 均 not_downloaded、徽标 null、两筛选均保留；D downloaded |
| VERSION_BOUNDARY | `{"oldKey":"df87a382d7f9a6103d0ff7c39b40b160","newKey":"8524a49944ae7ba2fa9d88067a7b0235","relPath":"artist/302 artist.png","result":{"created":false,"reason":"local_complete"},"tasks":0}` |

`VERSION_BOUNDARY` 复现用 `node --test D:/tmp/b06-second-r4/same-path.mjs`，真实 requestCard 与任务库，注入站点解析结果。GM-207 要求不同版本分别管理。


## §2 依赖与结构

| 判据 | 实测证据 |
|---|---|
| 域依赖 | `node D:/tmp/b06-second-r4/scan-domains.cjs` → `FILES=173 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`，`FILE_CYCLES=0 PATHS=[]`，`DYNAMIC=[] UNRESOLVED=[]` |
| 瀑布→抓取 | waterfall/domain.js:8,10 → crawl/gates、crawl/ui-prefs 公开工厂；反向 0。逐边路径见 `domain-edges.tsv` |
| 页键 | `rg -n 'pageIndexOf|\^p\(\\d\+\)\$' src/server`。定义和正则各 1（platform/page-key.js:5,6），下载／预览／瀑布 5 个生产文件消费 |
| UI 偏好 | `rg -n 'WATERFALL_PREF_KEYS|isWaterfallPref|parseBlacklistPref' src/server`。平台目录一表，crawl/task-routes.js:9,23,64 写验，waterfall/order.js:8,28 读 |
| 在办／批量 | `rg -n 'ACTIVE_STATUSES|batch_not_supported' src/server`。task-status.js:3,5 统一分类，repository.js:3,5 和 panel.js:2,19 消费；批量仅 service.js:184 |
| 死面／取件 | `rg -n 'DOWNLOAD_STATES|result\.written|activeCount|imageRequestHeaders|extensionOfUrl' src/server`。前两项零；activeCount 仅 runner→service→测试；取件头和 URL 后缀各一个定义 |
| 模块索引 | `python -B D:/tmp/b06-second-r4/module-imports.py` → `MODULE_ROWS=57`；每个导入点与导出名见 module-imports.tsv，表内列生产调用 |
| 快照／继承 | `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-second-r4/contract.json` → `modules=290 seq=71/36 missing=0 state=2`；五个目标路径 `rg '\bextends\b'` 零命中 |

表内「通」＝该子条成立，「旧疑」＝按存量登记，四子条分别列。路径前缀 D/W/V 对应 server/download、server/waterfall、web/waterfall。生产消费缩写以表中的模块文件名为准，测试调用全量在索引。Vue 组件检查 props、emit 与真实挂载。

| 模块 | 接口依赖／调用 | 移走该问题的共灭判定 | 组合 | 状态 |
|---|---|---|---|---|
| D/admission.js | 通，service:167 | 通，去准入，建项裁决与拒因共灭 | 通 | 局部 |
| D/card-resolver.js | 通，domain:43；平台页键与故障导出 | 通，去卡片取源，URL／版本／键出料共灭 | 通 | 局部 |
| D/domain.js | 通，wiring/download-domain；:62–73 由 HTTP、main、库与 stop 测试消费 | 通，去生产装配，所有默认端口共灭 | 通 | 实例 |
| D/headers.js | 通，wiring/download-domain:23 | 通，去取件头适配，唯一结果共灭 | 通 | 局部 |
| D/naming.js | 通，admission/service/source-selection | 通，去原图命名，站点名／后缀处理共灭 | 通 | 局部 |
| D/panel.js | 通，read-model:8 调 buildPanel | 通，去进度投影，进行／历史／角标共灭 | 通 | 局部 |
| D/read-model.js | 通，domain:38；路由 :18,23 | 通，去任务查询，进度与历史查询共灭 | 通 | 实例 |
| D/redownload.js | 通，domain:69；main:188→library/routes:61 | 通，去缺图重下，唯一请求共灭 | 通 | 局部 |
| D/repository.js | 通，domain:37；service 建项/去重/终止，runner 认领/结算/重试/恢复，读面列表/历史 | 通，去任务持久化，任务 CRUD/状态方法共灭 | 通 | DB 经实例 |
| D/routes.js | 通，http/routes:115；消费 requestCard/panel/history | 通，去下载 HTTP，三个路由共灭 | 通 | 局部 |
| D/runner.js | 通，service:91,175,191–193 | 通，去执行，启停／唤醒／槽位共灭 | 通 | active/started 实例 |
| D/service.js | 通，domain:39；直接用例消费 request/activeCount | 通，去下载写链，请求／执行／中止共灭；读面独立 | 通 | 实例 |
| D/size-admission.js | 通，domain:54,56；两类校验用例 | 通，去尺寸与完整性准入，两种输入共灭 | 通 | 调用独占流 |
| D/source-of.js | 通，admission:27、headers:8、service:38,119 | 通，去下载地址归站，唯一分类共灭 | 通 | 局部 |
| D/source-selection.js | 通，service:151；阈值有单测 | 通，去静态文件选版，阈值与选版共灭 | 通 | Set 只读 |
| D/task-status.js | 通，repository:3,5、panel:2,19 | 通，去在办分类，列表与谓词共灭 | 通 | 冻结列表 |
| D/transfer.js | 通，domain:50；httpGet/Stream 与注入 sink | 通，去取件，完整字节和流式暂存共灭 | 通 | 实例 |
| D/writer.js | 通，service:99、domain:53 | 通，去写原图，缓冲写和流式 sink 共灭 | 通 | 每 sink 闭包 |
| W/domain.js | 通，main；repo/order/view 与 similarity 注入组装 | 通，去瀑布域接线，实例全部失效 | 通 | 实例 |
| W/filter.js | 通，order:7；dpy/marker 公共接口 | 通，去可见集合筛选，黑名单、下载与边界谓词共灭 | 通 | 局部 |
| W/order.js | 通，domain:30；view 读 orderKeys | 通，去可见全序，orderKeys 与排序投影共灭 | 通 | 实例 |
| W/paging.js | 通，snapshot:12；页数/边界单测 | 通，去分页算术，页大小／计数／切片／目标页共灭 | 通 | 局部 |
| W/repository.js | 通，domain:22；:289 读面见下表 | 通，去作品事实投影，页、卡、日期、定位与补回投影共灭 | 通 | 局部 |
| W/reveal.js | 通，http/routes:61；调用 OS 注入 | 通，去库路径定位，revealByRelPath 共灭 | 通 | 实例 |
| W/routes.js | 通，http/routes:18；视图与相似只读契约 | 旧疑，去瀑布分页，标签字典／轮次端点仍可响应 | 通 | 常量 |
| W/snapshot.js | 通，view:12,50–62 | 通，去快照分页，freeze/seek/anchorByCurrent 共灭 | 通 | 快照实例 Map |
| W/sort-key.js | 通，order:6、repository:12、download/card-resolver:7、preview/hd:11 | **FAIL**，去排序后，高清与下载仍直接使用展示源选择 | 通 | 秩表局部 |
| W/view.js | 通，domain:35；路由消费 buildView/seekPage/locateRevealTarget | 通，去瀑布视图读面，分页与按卡定位端口共灭 | 通 | 实例 |
| preview/hd.js | 通，http/routes:62；测试消费字节识别函数 | 通，去高清取件，静图识别、动画排除、取件工厂共灭 | 通 | 局部 |
| platform/page-key.js | 通，D 的两个文件、W 的两个文件、preview/hd | 通，去页键解释，五处选页／命名／页秩失去输入 | 通 | 局部 |
| platform/ui-pref-catalog.js | 通，crawl/task-routes 与 W/order | 通，去瀑布偏好契约，键、准入、值规范化和解析共灭 | 通 | 冻结名单 |
| V/BlacklistModal.vue | 通，WaterfallPage:77、弹窗读写事件 | 通，去黑名单编辑，表格／输入／提交共灭 | 通 | 实例 |
| V/CardActions.vue | 通，WaterfallCard:19；旋转与回链函数 | 通，去卡片操作栏，按钮展示与操作事件共灭 | 通 | 实例 |
| V/CardContextMenu.vue | 通，WaterfallPage:78；右键与 DPY 事件 | 通，去右键菜单，菜单项及派发共灭 | 通 | 实例 |
| V/completion-refresh.js | 通，WaterfallPage:87 | 通，去完成时刷新，唯一异步门及结果共灭 | 通 | 调用局部 |
| V/dpy-api.js | 通，DpyAction:14 | 通，去 DPY 标记请求，唯一客户端接口共灭 | 通 | 局部 |
| V/dpy-model.js | 通，CardContextMenu:27 | 通，去标记目标提取，dpyAnchor 共灭 | 通 | 局部 |
| V/DpyAction.vue | 通，WaterfallPage:80；组合确认弹窗 | 通，去 DPY 操作，确认／提交／失败处理共灭 | 通 | 实例 |
| V/DpyConfirmDialog.vue | 通，DpyAction:13；setup props/emits | 通，去标记确认展示，确认／结果事件共灭 | 通 | 实例 |
| V/external-links.js | 通，CardActions、CardContextMenu、WaterfallCard、PreviewToolbar | 通，去站点回链，构造与打开六个输出共灭 | 通 | 冻结路径 |
| V/layout-model.js | 通，WaterfallMasonry:33 | 通，去列布局，列数／宽／跨度／可见标志共灭 | 通 | 局部 |
| V/page-navigation.js | 通，WaterfallPage:86 与 shell 公开清理函数 | 通，去分页导航，跳页与请求定位共灭 | 通 | 实例 |
| V/preview-model.js | 通，PreviewDialog/Image、WaterfallMasonry/Page、CardActions | 旧疑，去预览导航，网格旋转与下载载荷仍有接口 | 通 | 旧疑，:16 angles |
| V/PreviewDialog.vue | 通，WaterfallPage:79；用子组件事件 | 通，去预览交互，导航／缩放／工具栏连接共灭 | 通 | 实例 |
| V/PreviewImage.vue | 通，PreviewDialog:46 | 通，去预览图显示，渲染与加载状态共灭 | 通 | 实例 |
| V/PreviewToolbar.vue | 通，PreviewDialog:47；派发工具项 | 通，去预览工具栏，按钮与快捷动作出口共灭 | 通 | 实例 |
| V/refresh-channel.js | 通，WaterfallPage:88 | 通，去刷新通知通道，订阅与清理共灭 | 通 | 实例 |
| V/similarity-api.js | 通，similarity-session:19 | 通，去相似轮次读取，单轮与增量读取共灭 | 通 | 局部 |
| V/similarity-model.js | 通，main:13、similarity-session:18 | 旧疑，去游标持久化，选中范围判定照用 | 通 | 存储注入 |
| V/similarity-session.js | 通，web/main:12 与相似用例；读外部轮次接口 | 通，去相似轮次会话，入口协调／补读／停止共灭 | 通 | 实例 |
| V/tag-cn.js | 通，web/main:11 写，PreviewToolbar:67 读 | 通，去标签译名，预热和查表共灭 | 通 | 旧疑，:8 map |
| V/view-anchor.js | 通，WaterfallPage:84 | 通，去可见锚点读取，唯一函数共灭 | 通 | 局部 |
| V/ViewFilterControl.vue | 通，WaterfallPage:76 | 通，去筛选控制，筛选表单和事件共灭 | 通 | 实例 |
| V/waterfall-model.js | 通，Page/导航、Card/Masonry、Toolbar、链接、动作及 preview-model | **FAIL**，去下载徽标，查询、链接来源、实例键和配色仍有效 | 通 | 局部 |
| V/WaterfallCard.vue | 通，WaterfallMasonry:31；公开状态/操作函数 | 通，去单卡渲染，显示与单卡事件共灭 | 通 | 实例 |
| V/WaterfallMasonry.vue | 通，WaterfallPage:75 | 通，去网格渲染，排布、虚拟占位与子卡事件共灭 | 通 | 实例 |
| V/WaterfallPage.vue | 通，App.vue:53；组件事件、store 和模型导出 | 通，去瀑布页面编排，整页装配共灭 | 通 | 实例 |

| W/repository.js:289 返回面 | 直接生产读取 |
|---|---|
| previewFacts / revealTarget | http/routes.js:63 / waterfall/view.js:68 |
| cardsOf | order.js:23，download/domain.js:29,70，wiring/similarity.js:56，本文件 admittedPagesOf |
| pagesOf / postedAtOf | main.js:220,221 → dpy |
| postedAtOfSource / recoveryOf | order.js:30；后者经 domain.js:35 注入 |
| admittedPagesOf | wiring/similarity.js:42 |

| 快照持有者 | 声明／写入 | 读处 |
|---|---|---|
| main.js:52 library | :67,182 | :82,194,230,317,355 |
| authorization | main.js:56,155 | :60,132,168,269,310,363,367 |
| recordFetcher | main.js:109,142 | :159,173,309 |
| portObserver | main.js:117,263 | :119,326,365 |
| platformClients | main.js:95,103 | :97,105 |
| artist-focus.js:4 Set | onArtistFocus 订阅／退订 | requestArtistFocus 分发；非本批目录 |

存量状态实读。preview-model.js:16,19,25–34 持有 angles，CardActions/PreviewDialog 写，Masonry/PreviewDialog 读。tag-cn.js:8,11,15–20 持有 map，main 启动写，Toolbar 读。两者登记缺口作为存量观察。main.js:192 的 download 为常量。

| 最高要求 | 判定 | 证据 |
|---|---|---|
| 功能完整 | FAIL | 726 同路径异键旧版导致新版本不建任务，§1 VERSION_BOUNDARY。 |
| 模块化 | FAIL | 本轮触及的 W/sort-key 和 V/waterfall-model 共灭失败；循环、组合、体积通过。 |
| 禁止补丁套补丁 | FAIL | W/repository.js:135–151 判当前版本，D/service.js:80 另以存在性判 local_complete。 |
| 禁止无调用面与冗余判定 | FAIL | 批量与旧死面闭合；ui-pref-catalog.js:8,10,12,13 的四个公开常量无外部读者。 |
| 修改空间 | FAIL | 版本更新要同时对齐卡片状态与下载准入，两处判据已分歧。 |


## §3 账目

| 项 | 对照输出 |
|---|---|
| 键与字段 | `python -B D:/tmp/b06-second-r4/ledger.py` → `KEYS 36 36 36 ONLY_CSV [] ONLY_FILL []`；`ANCHORS 104 FIELD_MISMATCHES 0 []` |
| 状态 | 28 已实现；708、717、718、724、732、733、738、739 均待 @B06-M2 |
| 证据 | 46 个 CSV 测试文件全部在定向集合。逐键核 id/loc/status/depends/test↔ev，原行在 ledger.tsv |

D＝src/server/download，其余路径相对 src/server。下表列实读片段与 M1 义务判定。

| CSV 行／seq | loc → 当前片段 | 账面／本轮判定 |
|---|---|---|
| 2／708 | D/admission.js:19 `if (input.explicitClick !== true) return { created: false, rea…`；D/service.js:116 `async function resolveCardUnit(card) {`；D/routes.js:10 `const result = await service.requestCard(body ?? {})` | 待 M2，成立／PASS |
| 3／709 | D/admission.js:45 `workId: input.workId,`；D/service.js:169 `...decision.unit,` | 已实现，成立／PASS |
| 4／710 | D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true`；D/admission.js:40 `if (localComplete) return { created: false, reason: 'local_com…` | 已实现，成立／PASS |
| 5／711 | D/service.js:123 `const pageIndex = pageIndexOf(card.pageKey) ?? 0`；D/repository.js:28 `(artist_id, work_id, page_index, url, ext, target_rel_path, co…` | 已实现，成立／PASS |
| 6／712 | D/service.js:184 `if (Array.isArray(card.items)) return { created: false, reason…`；D/routes.js:8 `path: '/api/download/request',` | 已实现，成立／PASS |
| 7／713 | D/runner.js:18 `while (active < concurrency) {`；D/service.js:53 `concurrency = 4,` | 已实现，成立／PASS |
| 8／714 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:90 `"UPDATE download_task SET status = 'pending', updated_at = ? W…` | 已实现，成立／PASS |
| 9／715 | D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/repository.js:117 `WHERE status IN ${ACTIVE},` | 已实现，成立／PASS |
| 10／716 | D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；D/admission.js:21 `if (input.convertTo != null && String(input.convertTo).toLower…` | 已实现，成立／PASS |
| 11／717 | D/panel.js:28 `return { expandable: true, running, history, badge }`；D/read-model.js:7 `panel() {`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 待 M2，成立／PASS |
| 12／718 | D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/repository.js:126 `FROM download_task WHERE status = 'completed' ORDER BY complet…` | 待 M2，成立／PASS |
| 13／719 | library/removal.js:20 `if (download) cleanups.push((artistId) => download.abortForArt…`；library/removal.js:21 `if (crawl) cleanups.push((artistId) => crawl.abortForArtist(ar…`；crawl/engine.js:249 `function abortForArtist(artistId) {`；D/repository.js:109 `WHERE artist_id = ? AND status IN ${ACTIVE},` | 已实现，成立／PASS |
| 14／720 | D/size-admission.js:13 `if (!Number.isInteger(width) \|\| !Number.isInteger(height) \|\| w…`；D/service.js:95 `if (result.bytes) await verifyOriginal(result.bytes)`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 已实现，成立／PASS |
| 15／721 | D/service.js:60 `return stat.isFile() && stat.size > 0`；D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true` | 已实现，成立／PASS |
| 16／722 | D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true` | 已实现，成立／PASS |
| 17／723 | D/repository.js:62 `(artist_id = ? AND work_id = ? AND page_index = ?)`；D/service.js:165 `if (existing) return { created: false, reason: 'task_exists', …` | 已实现，成立／PASS |
| 18／724 | D/panel.js:19 `const running = tasks.filter((task) => isActiveStatus(task.sta…`；D/read-model.js:7 `panel() {`；D/routes.js:17 `path: '/api/download/panel',` | 待 M2，成立／PASS |
| 19／725 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/routes.js:4 `export function createDownloadRoutes({ service }) {` | 已实现，成立／PASS |
| 20／726 | D/service.js:86 `if (fileContentKey(root, file.rel_path) === unit.contentKey) r…`；D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；library/repository.js:70 `upsertFile({ artistId, relPath, present = 1, owned = 0, conten…`；library/scanner.js:52 `contentKey: contentKeyOfFile(path.join(dir, name)),`；db/migrations/022_local_file_content_key.sql:2 `ALTER TABLE local_file ADD COLUMN content_key TEXT` | 已实现，锚成立；义务 FAIL（同路径异键） |
| 21／727 | D/routes.js:4 `export function createDownloadRoutes({ service }) {`；waterfall/filter.js:21 `export function excludeDownloaded(card) {`；waterfall/filter.js:35 `export function downloadFilterOf(strict) {`；waterfall/filter.js:55 `export function applyBoundary(cards, { markerOf, postedAtOfSou…` | 已实现，成立／PASS |
| 22／728 | D/repository.js:63 `OR (? IS NOT NULL AND content_key = ?)`；db/migrations/023_download_task_content_key.sql:2 `ALTER TABLE download_task ADD COLUMN content_key TEXT` | 已实现，成立／PASS |
| 23／729 | D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/repository.js:117 `WHERE status IN ${ACTIVE},`；main.js:357 `download.start()` | 已实现，成立／PASS |
| 24／730 | D/writer.js:18 `export function writeOriginal({ root, relPath, bytes }) {`；D/repository.js:117 `WHERE status IN ${ACTIVE},` | 已实现，成立／PASS |
| 25／731 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:83 `"UPDATE download_task SET status = 'failed', attempts = attemp…` | 已实现，成立／PASS |
| 26／732 | D/service.js:176 `return { created: true, task }`；D/read-model.js:7 `panel() {`；D/runner.js:18 `while (active < concurrency) {` | 待 M2，成立／PASS |
| 27／733 | D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/panel.js:23 `const badge = { running: 0, failed: 0, completed: history.leng…`；D/repository.js:126 `FROM download_task WHERE status = 'completed' ORDER BY complet…`；D/read-model.js:10 `history() {` | 待 M2，成立／PASS |
| 28／734 | D/repository.js:53 `return one("SELECT * FROM download_task WHERE status = 'pendin…`；D/runner.js:18 `while (active < concurrency) {`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {` | 已实现，成立／PASS |
| 29／735 | D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true`；D/service.js:84 `if (file.contentKey != null && file.contentKey !== unit.conten…`；D/admission.js:40 `if (localComplete) return { created: false, reason: 'local_com…` | 已实现，成立／PASS |
| 30／736 | waterfall/repository.js:151 `downloadState: downloadStateOf(statusFile ?? null),`；library/download-state.js:5 `if (file.present === 0) return 'deleted'`；waterfall/repository.js:60 `return parsedWork.startsWith('D_') ? parsedWork.slice(2) : par…` | 已实现，成立／PASS |
| 31／737 | D/routes.js:4 `export function createDownloadRoutes({ service }) {`；D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true` | 已实现，成立／PASS |
| 32／738 | library/presence.js:23 `const present = isFile(fsOps, path.join(root, f.rel_path))`；library/routes.js:54 `path: '/api/library/redownload',`；D/redownload.js:8 `return requestCard({ workId: card.workId, pageKey: card.pageKe…`；waterfall/repository.js:58 `// D 站下载名保留 D_ 前缀` | 待 M2，:58 仅注释，不成立为实现锚；其余成立，PASS |
| 33／739 | D/repository.js:116 `UPDATE download_task SET status = 'pending', run_epoch = ?, u…`；D/panel.js:21 `.filter((task) => task.status === 'completed' && task.run_epoc…`；D/read-model.js:10 `history() {`；main.js:357 `download.start()` | 待 M2，成立／PASS |
| 34／1030 | D/naming.js:14 `const pid = String(sourcePid)`；D/naming.js:16 `if (source === 'p') return ${pid} p${pageIndex} ${artist}.${e…`；D/naming.js:17 `if (source === 'y') return ${pid} ${artist}.${extension}`；D/naming.js:18 `if (source === 'd') return D_${pid} ${artist}.${extension}`；D/service.js:162 `targetRelPath: withExtension(unit.targetRelPath, version.ext),` | 已实现，成立／PASS |
| 35／1031 | D/runner.js:40 `if (repo.recordFailure(task.id, clock())) {`；D/repository.js:90 `"UPDATE download_task SET status = 'pending', updated_at = ? W…`；D/service.js:80 `if (fileComplete(root, unit.targetRelPath)) return true` | 已实现，成立／PASS |
| 36／1066 | D/source-selection.js:51 `const smaller = sameSizeSmaller(original, options)`；D/service.js:151 `const version = selectDownloadVersion({`；D/transfer.js:22 `const sink = openSink(task)`；D/writer.js:30 `export function createOriginalSink({ root, relPath }) {`；platform/http-get.js:103 `export async function httpStream(`；D/size-admission.js:33 `export async function assertOriginalFileAdmission(filePath) {` | 已实现，成立／PASS |
| 37／1070 | D/repository.js:117 `WHERE status IN ${ACTIVE},`；D/runner.js:56 `repo.resumeUnfinished(clock(), runEpoch)`；D/routes.js:4 `export function createDownloadRoutes({ service }) {` | 已实现，成立／PASS |

712 的 service.js:184 确实是批量拒绝，routes.js:8 是 POST 路径。738 工厂与 HTTP 证据成立，次要注释锚的可执行行在 waterfall/repository.js:60。726 旧锚点可定位摘要流程，新增一卡异键反例仍阻断。





## §4 回归

| 命令／范围 | 结果 |
|---|---|
| `rg --files tests/unit tests/integration -g '*.test.js'` 筛 download／waterfall／preview／similarity，170 文件；`node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000 @f` | 首跑 445 pass／1 fail。隔离 720 为 1/1。并发 2、再按原并发 4 复跑均 446/446，退出 0 |
| `node --test --test-reporter=tap --test-concurrency=4 --test-timeout=120000` | `tests 1630 / pass 1629 / fail 0 / skipped 1`，退出 0。末行 `# duration_ms 90772.215` |
| `Get-ChildItem src,tests -Recurse -File` 筛钩子 12 后缀，严格 `Length -gt 20000` | `CODE_FILES=755 CODE_COUNT=0`；57 个审查模块最大 19297 B |
| `node tools/verify-batch-plan.mjs`；`node tools/verify-schedule.mjs` | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06`；`node tools/verify-readers.mjs` | T1—T7 PASS，`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1326` |

720 首跑 `targeted.tap.txt:1221`，expected failed／actual running，测试 :13–14 最多 500 次即时轮询。独立 A1 等待实测、隔离及两次回归均绿。全量跳过仅端口环境条件。


## §5 阻断与观察

| 阻断 | 结论 | 复现定位 |
|---|---|---|
| R4-1／726 | 同路径旧内容会短路当前异键版本，返回 local_complete，任务为 0。 | `node --test D:/tmp/b06-second-r4/same-path.mjs`；§1 VERSION_BOUNDARY；download/service.js:78–86 |
| R4-2／共灭 | 取源脱离排序仍有真实调用；卡片徽标脱离查询／配色仍可独立使用。 | §2 W/sort-key.js、V/waterfall-model.js；完整调用在 module-imports.tsv |
| R4-3／零调用公开面 | 偏好主题、列数、位置、热键四个常量只在文件内读取。 | `rg -n 'WATERFALL_THEME|WATERFALL_COLUMNS|WATERFALL_ANCHOR|WATERFALL_HOTKEYS' src tests`；仅 ui-pref-catalog.js:8–59 命中，见 pref-exports.txt |

| 观察 | 证据 |
|---|---|
| 738 次锚漂到注释 | CSV :32 的 waterfall/repository.js:58 属注释；:60 才运行，其他锚、回归及 M2 依赖仍成立 |
| 720 首跑不稳定 | 单测实际 running；隔离、两次定向复跑与全量通过，文件内等候按迭代次数 |
| 非改动存量 | §2 列出原有共灭疑点和前端两个未登记可变状态，按存量登记审处理 |
| 审核资产与候选 | `python -B D:/tmp/b06-second-r4/fingerprint.py end` → `assets delta []`、`candidate delta []`；1044 件既有审核资产路径／大小／mtime 起讫相等，未被再次写入；236 件候选哈希一致 |

末行按 36 个 seq 计。726 的 M1 义务未通过，另两项结构阻断单列。**B06 M1 未具备收口条件。**

B06_M1_BUILD_REVIEW_SECOND: PASS 35 / FAIL 1
