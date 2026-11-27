SECOND_REVIEW_FULL: FAIL/7

# B06 M2 施工全量审核 r1

## 0 派单越界检查

派单越界检查：无

1. 第 2 节的动作是核验候选和复现证据，第 0 节的顺序只约束审核报告落盘。派单没有指定产品施工步骤。
2. 第 2 节中的 `0 fail`、`CODE_COUNT=0` 和零新增 `extends` 均由「核对」「实跑」管辖，属于验收阈值。实际结果由下文取证。
3. 命名与业务边界列为既有用户裁定。`obligations-m2.md` 和 `plan.md` 分别用作回读入口和业务索引，派单没有把报告或索引正文当作施工指令。
4. `BATCH=B06`、17 条 `SEQ` 和报告目录彼此匹配，实际报告写入受第 0 节的唯一路径约束。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m2/dispatch-codex-r1.md` 返回 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0` 三项 PASS。

## 1 M2-1 逐行功能与证据

从 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`、`GM_F08.json` 按原件数组索引直取对象，与 `ledger/rules.jsonl` 的 record、`obligations-m2.md` 的义务原文、CSV 的 ID 对照。17/17 一致。CSV 的 `id/loc/test/status/depends` 与 `fill.json` 的 `id/loc/ev/status/depends` 一致，空依赖按空数组比较。48 个 `loc` 逐点读到源码。独立执行 `$ev = @(Import-Csv -Encoding UTF8 artifacts/B06/m2/rows-b06-m2.csv | ForEach-Object { $_.test -split '; ' } | Sort-Object -Unique); node --test --test-concurrency=4 --test-reporter=spec @ev`，26 件、39 PASS、0 FAIL、0 skip。表内判断还包括 §3 的反证。原件位置为 1 起算的数组项。

| seq / 原件定位 | 义务核对与源码 | 独立用例及结果 |
|---|---|---|
| 23 G-CAND-28 / G 第 23 项 | 下载域无独立剩余空间保护。`runner.js:49` 失败记账并重试，`repository.js:119` 是小版失败的任务恢复分支。 | `23-no-disk-space-guard` 2/2，注入 ENOSPC 后保留任务并重试；保留既有文件另核实无主动删图分支。 |
| 30 G-CAND-35 / G 第 30 项 | `platform/limits.js:11` 固定站点限流，`download/transfer.js:19` 走既有限流取件。前端/偏好没有用户带宽上限或暂停动作。 | `30-no-bandwidth-limit` 1/1，配置、前端、下载域缺席检查。 |
| 54 G-CAND-59 / G 第 54 项 | `writer.js:25` 写原字节，新增旋转边车是 `.rot`；管理下载记录继续由仓储保存。运行时边车失败联动另见 §3。 | `54-no-sidecar-metadata` 1/1，实存原字节，无 JSON/TXT。 |
| 61 G-CAND-66 / G 第 61 项 | `service.js:203` 与 `download-actions.js:37` 的请求及回执路径无保存前容量提醒，磁盘错误恢复见 23。 | `61-no-disk-warning` 1/1，服务、路由与点击入口缺席检查。 |
| 71 G-CAND-77 / G 第 71 项 | `PreviewDialog.vue:141,153` 传卡身份与档位，预览工具条显示作品来源事实，无实际取图/回退状态。正式命名由 `download/naming.js:15` 按所选来源决定，画师、标签读面独立。`card-resolver.js:90–109` 在 P 临时失败时不误换站，但丢掉正式请求；P 确认永久失效后，余源按存储顺序继续，可让 D 越过 Y。见 R7。 | `71-source-priority-no-preview-fallback-state` 2/2；`integration/preview/hd-fetch` 证预览临时回退。三源和请求级重试反证见 §3。 |
| 73 G-CAND-79 / G 第 73 项 | `CardActions.vue:16`、`PreviewToolbar.vue:31`、`DownloadPanel.vue:5` 未加下载前预计大小与像素；`worker.js:24`、`domain.js:72` 保留实际取件后的尺寸准入。 | `73-no-estimated-size-display` 1/1；§3 流式准入补证。 |
| 83 G-CAND-89 / G 第 83 项 | `panel.js:19` 与 `DownloadPanel.vue:19` 都无 ETA 与倒计时。既有后台抓取状态与日志代码未列入改动集，下载状态与重试路径保留。 | `83-no-eta-countdown` 1/1；失败状态可见性另见 717/733 与 §3。 |
| 87 G-CAND-93 / G 第 87 项 | `CardActions.vue:13` 的定位与 `:16` 的下载均在，`library/routes.js:63` 是缺失重下端点。组件及服务路由没有复制到壁纸目录的入口。 | `87-no-wallpaper-copy` 1/1；定位/预览与下载状态回归见 §3。 |
| 89 G-CAND-95 / G 第 89 项 | `source-selection.js:35` 执行 32MiB 触发阈值及小版选择，`panel.js:14` 投影 `lossy`，UI 真正的标记在 `DownloadPanel.vue:22,39`（账面 `:21` 是紧邻状态格）。保留源字节、扩展名和流式准入。新接的面板并发更新会倒退，见 §3。 | `89-large-static-32mib-lossy-notice`、`1066-static-version-selection` 共 5/5；流式附加回归见 §3。 |
| 708 GM-022 / F08 第 1 项 | `routes.js:10` 进入 `service.js:203` 卡片准入。`CardActions.vue:16–25` 与 `WaterfallPage.vue:366–368` 及 `PreviewDialog.vue:141,153–157` 实际点击可走同源 POST，浏览和旋转不会建任务。已下载卡再次请求的回执语义有分叉，见 R4。 | `708-explicit-click-only`、`708-card-payload`、`708-frontend-download-wiring` 共 8/8；§3 补跑实际组件事件。 |
| 717 GM-077 / F08 第 10 项 | `panel.js:19–29` 出计数，`TopBar.vue:148`（账面 `:147` 是相邻 `artists` 分支）、`App.vue:39`、`store.js:103`、`DownloadPanel.vue:5` 串起面板；`runner.js:49–60` 自动重试。面板可能在完成后回到失败态，见 R2。 | `717-panel-progress`、`717-download-panel-ui` 共 2/2；在办状态权威附加用例 1/1。 |
| 718 GM-078 / F08 第 11 项 | `panel.js:21–23` 用运行批次筛本次完成，成功项离开运行区。`DownloadPanel.vue:31–40` 可展开，管理历史由持久读模型保留。旧响应可覆盖已折入历史的结果，见 R2。 | `718-completed-history` 及共用 `718-733-739-panel-history-ui` 共 2/2。 |
| 724 GM-202 / F08 第 17 项 | `/api/download/panel` 与 `App.vue:39` 单一宿主，界面只渲染一个面板。面板配色和几何的基线来源见 §7。 | `724-single-progress-panel`、`724-single-progress-panel-ui` 共 2/2；§3 运行真实宿主 VNode。 |
| 732 GM-284 / F08 第 25 项 | `stream.js:24` → `stream-wiring.js:14` → `store.js:116` → `WaterfallPage.vue:189–190` 与 `DownloadPanel.vue:82`。请求先返回，后台继续，状态可查询。面板掉线与交付倒序可持续显示过期进度，见 R2。 | `732-background-progress`、`732-background-progress-stream` 共 2/2；§3 跑真实事件帧。 |
| 733 GM-285 / F08 第 26 项 | `panel.js:20–23` 分待办和已完成；`DownloadPanel.vue:18–40` 运行/失败常显与历史折叠，持久管理历史、原图继续保留。旧响应可让成功项重现为失败，见 R2。 | `733-panel-history-visible` 及共用 `718-733-739-panel-history-ui` 共 2/2。 |
| 738 GM-317 / F08 第 31 项 | `library/presence.js:27` 更改在盘位，库路由 `:63` 与 `redownload.js:4–8` 汇入同一准入，卡片 `WaterfallPage.vue:366` 可主动请求；在盘和历史复原可跑。接收完成事件时强制重筛整瀑布流且丢已加载页，违反旧更新节奏，见 R1。`.rot` 义务另见 R3。 | `738-deleted-redownload`、`588-redownload-triggers`、`738-redownload-tier-angle-rot` 共 6/6；旧顺序用例直接调用读模型，未触发新 UI 刷新链。 |
| 739 GM-318 / F08 第 32 项 | `panel.js:21–23` 以 runEpoch 收本次完成；`DownloadPanel.vue:31–40` 无清空按钮；重启保留在盘文件与管理数据并恢复未完成任务。面板在较早响应覆盖后无法维持本次完成结果，见 R2。 | `739-session-history` 及共用 `718-733-739-panel-history-ui` 共 2/2。 |

## 2 M2-2 候选相对基线

采用派单指定 `baseline.json` 的 848 个 SHA-256，包含 `src/tests` 846 件及 `fill.json`、M1 CSV 两件。按 `node D:/tmp/b05-fp.cjs` 的 manifest 规则用基线持久值重算 `FILE=846 BYTES=59172 SHA=7db1ae0c7e81a6227073696f85429878353f329c91c7073085c8e80cc5870c37`，与 `baseline-fp.txt` 一致。当前同脚本实跑 `FILE=864 BYTES=60619 SHA=990476a553853ee3ebbbdfc51cb8d16dcfc499c33a8479d69d53778002c3aef7`，与施工报告 §4 一致。

- `src/tests` 新增 18、修改 24、删除 0。按集合与施工报告 §3 对账，42 件逐名相符；包括 `tests/e2e/shell/topbar.spec.js`（仅核字节及内容）。M1 的 `rows-b06-all.csv` 字节未漂移。
- 工程账范围中 `fill.json` 修改；`rows-b06-m2.csv` 和 `contract-snapshot.json` 新增，均列于施工报告 §3。M2 目录另有新增的原件摘录 `obligations-m2.md` 和施工报告本身，两件已由派单分别列为取证输入与施工申报。计入两件后，全审计集合新增 22、修改 25、删除 0。
- 申报大小有 4 处漂移。报告记 `DownloadPanel.vue` 6,177 B、`download-actions.js` 1,528 B、`main.js` 19,892 B、`WaterfallPage.vue` 19,011 B，当前分别为 **6,189 / 1,638 / 19,754 / 19,040 B**。完整候选指纹仍吻合 §4。集合无遗漏，字节数字列为记录偏差。

## 3 M2-3 消费端与跨层联动

独立运行 16 个直接/跨层消费文件，共 **58 PASS、0 FAIL、0 skip**。命令为 `node --test --test-concurrency=4 --test-reporter=spec` 加下列文件，均为 `.test.js`。

- `tests/unit/web/1041-stream-wiring`、`tests/unit/platform/m7-negatives`。
- `tests/unit/waterfall/{preview-model,rotation-model,701-rotation-boundary}`。
- `tests/unit/download/{708-download-boundaries,708-platform-identity,717-task-status-authority,1066-streaming-transfer,1066-stream-truncated-admission}`。
- `tests/integration/download/{736-download-state,736-per-card-status,736-deleted-preview-premise,736-tagged-y-name-rescan,719-stream-abort-no-commit}`、`tests/integration/preview/hd-fetch`。

现有 UI 证据以读源码匹配为主，另跑 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs`，临时 DB 通过 `TEMP/TMP/TMPDIR=D:/tmp/b06-m2` 限定。探针用真实 Vue 组件模板的 VNode 事件与具名监听器，接候选 HTTP handler、回环测试服务器和 SQLite 夹具。SSE 使用真实 `createEventStream` 输出帧、前端 `createStreamHandlers` 和 `store`。面板网络交付顺序由探针控制。5 PASS 是对实测现象的断言成立，其中含缺陷的反证。探针未执行产品构建、浏览器或 e2e。

| 链路 | 实际输出及判断 |
|---|---|
| 卡片点击与缺失态 | 运行 `CardActions→WaterfallCard→WaterfallMasonry→WaterfallPage→submitDownload→POST /api/download/request`。实际 VNode 角标 `deleted`，只旋转时零 POST；选档 3 后实际 POST `{workId:8001,pageKey:"p0",tier:3,angle:90}`，HTTP 200，回执「已加入下载队列（档位 3）」，实落 `画师甲/3/8001 p0 画师甲.jpg`，库行 `present=1`，`.rot=90`。真实删除复验及历史保留由 `738-deleted-redownload` 补证。 |
| 预览工具条 | 实际 `PreviewToolbar→PreviewDialog→submitDownload→POST`，同一卡下载后再点击，载荷仍准确，预览不关闭、不换图。`PREVIEW_RECLICK … status 400 reply {"error":"local_complete"} notice 下载请求失败（档位 3）：local_complete new_tasks 0`。服务把已完整下载识别为业务跳过，HTTP/UI 当失败，见 R4。 |
| 下载流与瀑布流 | 实际完成 SSE 进入页面后，输出 `{"version":1,"size":42,"page":2,"badge":"not_downloaded"} => {"version":2,"size":40,"page":1,"badge":"downloaded"} refresh_posts 1`。严格筛选、缺失重下时 `SSE_STRICT_REDOWNLOAD before=deleted after_visible_count=0`。`WaterfallPage.vue:190` 对所有事件调 `refresh()`，经 `refresh-channel.js:14–30` 到 `waterfall/routes.js:54–65`、`view.js:52–58` 的全量筛排、`WaterfallPage.vue:263` 替换 items。见 R1。 |
| 顶栏、面板、历史及有损标记 | 实际顶栏下载按钮打通 `TopBarActions→TopBar→store→App→DownloadPanel`，真实运行行有「可能有损」，完成后可展开且同样显示标记，关闭事件能卸载面板。相邻失败/完成 SSE 下先交付新响应输出 `PANEL_NEWER running 0 history 1 lossy true`，后交付旧响应输出 `PANEL_OLDER running 1 history 0 state failed`；重连 `PANEL_RECONNECT_GETS 0`。旧响应可使完成项回到失败区，断线窗口也没有补取，见 R2。 |
| 32MiB 与流式 | 触发阈值和同尺寸小版选择 5/5；附加流式及中止用例覆盖块间停滞、截断与完整性、原扩展名、失败恢复、已中止不提交。`transfer.js:23–42` 延迟提交；UI 最终可见性另受 R2 影响。 |
| 实时旋转及冷读 | `ROT_FRESH_CARD sidecar 90 fresh_runtime_angle 0`。落盘有 `.rot`，`src/server/waterfall/repository.js:100–115` 无边车角度出料，`rotation-model.js:18–19` 新会话缺会话覆盖时直接回 0。冷读及失败重试另见 R3。 |

附加探针 `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r1.test.mjs` 返回 5 PASS、0 FAIL，临时路径与 UI 探针相同，实测：

- 正式来源实际经 SQLite 序表与候选 resolver 到 HTTP 路由。`P_INITIAL 400 {"error":"card_source_unavailable"} tasks 0 source_calls ["P"]`，恢复后同一点击没有留下可重试任务；再次手点才 `P_MANUAL_RECLICK 200 created true source_calls ["P","P"]`。三来源用真实已发布卡及存储顺序，`P_GONE_FALLBACK stored P,D,Y image_order P,Y,D called P,D chosen 784`。P 确认永久删除后，Y 有效且优先，实际选 D 并将用 D 命名。
- `.rot` 写入模拟普通的 `EACCES`，缓冲与流式正式原图都已出现在目标位置，见 `ROT_EACCES direct_original_exists true stream_original_exists true stream_temp_exists false`；原图外删而边车保留，角度 0 重写同路径后 `ROT_AFTER_ZERO_REDOWLOAD 90`。此处只对探针进程的 `.rot` 写调用注入失败。
- `HOVER_CSS cover=above gap=2px nearest-to-farthest=4,3,2 preview=below gap=4px nearest-to-farthest=2,3,4`。几何由候选 CSS 和运行模板的菜单项顺序推导，采信范围见 §7。
- 40MiB 流式取件经真实 sink 写到一半时输出 `STREAM_PROGRESS transfer 20971520/41943040 panel {"id":1,"artistId":1,"workId":21,"pageIndex":0,"status":"running","badge":"running","attempts":0,"ext":"jpg","lossy":0,"fileRelPath":"画师甲/2/yande.re 921.jpg"}`。之后完成入历史。面板只有状态及计数，无法表达真实取件进度，见 R2。

## 4 M2-4 模块化与文件体积

独立生成 `node tools/export-contract.mjs --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739 --out D:/tmp/b06-m2/contract-r1.json`，`modules=308 seq=83/17 missing=0 state=4`，与交付快照 SHA-256 同为 `05f006d3cc7fe17771ec5eba1e908023a5f625c7b2e62050006ddef3183e46ee`。四项显式登记为 `server/main.js:52` 组合根槽、`misc-search/artist-focus.js:4`、`waterfall/rotation-model.js:15`、`waterfall/tag-cn.js:8`。`store.js` 是 AGENTS 已列持有者，快照扫描显式登记为 0 笔属于其豁免；`server/artist-panel/stream.js:27` 的集合在工厂内。当前变更代码中 `extends` 新增 0。按钩子后缀和原字节扫描 `CODE_COUNT=0`，`WaterfallPage.vue` **19,040 B**，`src/server/main.js` **19,754 B**。

下表逐件以调用者实际失去的输出判断共灭。SFC 的 `export default` 由组件宿主消费；模板具名事件和 computed 阅读面也纳入。文件名缩写沿实际目录。

| 模块 | 移走承担的问题后的输出／消费面 | 审核判断 |
|---|---|---|
| `server/main.js` | 移走进程运行装配，路由、监听、启动与事件注入一同失效；新下载注入只把 `DOWNLOAD_CHANGED` 交公共 stream。 | 组合根新增接线成立。 |
| `server/artist-panel/stream.js` | 移走变更帧广播，订阅、发布、连接计数/关闭和用于广播的事件契约一起失效；公开消费者为组合根、面板 SSE 路由与进程退出路径。 | 工厂实例持有连接，新增常量有生产读者。 |
| `server/wiring/download-domain.js` | 移走下载域的入口适配，组合根拿不到带 headers/publish 的领域门面。 | 同一组装职责。 |
| `server/download/domain.js` | 移走下载领域装配，组合根失去运行启动、下载命令、终止、运行面板、持久历史与缺失重下端口；这些由独立服务/构造器实现。 | 接口注入，无向 stream 模块反向 import。 |
| `server/download/service.js` | 移走正式请求准入，路由/库域重下失去解析、去重、建单；移走画师任务撤销，库域移除失去 `abortForArtist`，普通准入仍可独立工作。 | 同一工厂暴露两个不共灭的业务动作；新增发布加深各动作与刷新扇出的耦合，见 R6。 |
| `server/download/admission.js` | 移走正式任务准入纯转换，服务失去 unit 决策；文件名格式生成在服务已完成，解构目录再校验是第二个拒绝权威。 | 只有生产调用 `service.js:177`，重复确认见 R4。 |
| `server/download/repository.js` | 移走持久任务仓储，服务建单/去重、runner 状态转移及 read model 的 SQL 读写都失效。 | `angle` 作为任务持久列，仓储、runner/worker 使用返回行契约。 |
| `server/download/writer.js` | 移走正式原图提交，缓冲写盘、流式 sink 交付、边车与文件事实都失效；由 worker 与 domain 两条传输形态共同消费。 | 一个落盘职责；提交顺序使原图与角度分离，R3。 |
| `server/download/worker.js` | 移走执行器组装，domain 失去尺寸验证、路径占用、写盘和库事实合成的 runner。 | 使用公开函数及注入依赖。 |
| `server/download/runner.js` | 移走调度状态机，worker 失去 start/wake、并发取件、停止后 discard 与失败重试；状态反馈与任务状态变更共灭。 | `active/started` 仅实例内；当前事件粒度及刷新消费为 R1/R2。 |
| `server/db/migrations/028_download_task_angle.sql` | 移走任务角度持久列，仓储无法写入/读回请求角度。 | SQL 只承载一个列变更。 |
| `web/main.js` | 移走浏览器入口装配，失去 App、共享 SSE 消费、路由和主题启动；新增只注入处理器。 | 入口内部闭包，无新增模块级可变状态。 |
| `web/App.vue` | 移走应用壳，路由视图、侧栏和模态宿主均失去挂载。 | 新开合通过 `getPanelUi()` 泄出的 observable 内部字段读取，R6。 |
| `web/shell/TopBar.vue` | 移走顶栏入口编排，TopBarActions 触发的侧栏、下载、S04 等全失去壳层入口。 | 生产经 `toggleDownloadPanel`，无下载任务读写。 |
| `web/shell/store.js` | 移走下载面板开合，顶栏/App 失去开关，页面和面板仍需要下载事件订阅；移走通知下载变更，开关仍可用。 | store 持有者豁免成立，新增内部状态泄漏与不共灭读写面见 R6。 |
| `web/shell/stream-wiring.js` | 移走事件处理器装配，前端 stream 失去各事件的单一具名分发。 | 不存订阅实例；生产总供回调，下载可选调用及丢失事件事实见 §6。 |
| `web/waterfall/DownloadPanel.vue` | 移走进度面板，App 失去运行区、当次历史、计数、失败和小版标记这一组渲染。 | 实例数据归组件；刷新/显示真实程度见 R2。 |
| `web/waterfall/download-actions.js` | 移走点击提交/回执，卡片与预览失去 POST 和提示；移走面板读取，只有 DownloadPanel 失去 GET，点击路径不受影响。 | 任务命令/UI 文案和面板查询不共灭，公开面也有无读者成员，R4。 |
| `web/waterfall/CardActions.vue` | 移走卡片悬停动作界面，WaterfallCard 失去打开、定位、旋转、接收下载项；依赖可通过同一宿主卸载。 | 新菜单和预览菜单各存同一档位规则与交互，R5。 |
| `web/waterfall/WaterfallCard.vue` | 移走单卡渲染，Masonry 丧失封面、来源、状态角标和本卡事件转发。 | `statusBadge` 消费卡片 DTO，转发未自判下载态。 |
| `web/waterfall/WaterfallMasonry.vue` | 移走多列卡栅格，WaterfallPage 失去比例布局、可见窗及卡片相对位置的事件透传。 | 下载仅转发，不另建规则。 |
| `web/waterfall/WaterfallPage.vue` | 移走瀑布流宿主，App 丧失视图生命周期、卡片宿主、预览开合和交互接线；下载规则经独立调用执行。 | 新事件跨责任调用了全量刷新，R1。 |
| `web/waterfall/PreviewToolbar.vue` | 移走详情工具条，PreviewDialog 失去缩放、原站、标签、下载等工具条出口。 | 下载菜单复制同一交互规则，R5。 |
| `web/waterfall/PreviewDialog.vue` | 移走预览会话宿主，WaterfallPage 失去打开图片、缩放、导航、工具响应与提示；工具条单独无会话。 | 下载委托同一请求，额外 emit 无生产消费，R4。 |

## 5 M2-5 权威实现

| 业务事实 | 从入口到权威的独立核对 |
|---|---|
| 正式建任务和缺失重下 | 两个前端入口统一进 `download-actions.js:35→download/routes.js:10→service.requestCard`。管理缺失路径从 `library/routes.js:63` 经 `redownload.js:4–8` 也调用 `requestCard`。两条 HTTP 路由共享业务服务，只有 `service.js:179` 建正式任务。施工报告 §5 说缺失重下都经下载 POST，管理入口实际经库端点。已生成文件名被准入重算并检查，回执又由 HTTP 与 UI 分别猜测，见 R4。 |
| 运行面板与持久历史 | 面板投影唯一在 `panel.js:19–29`，运行状态谓词来自 `task-status.js`，`read-model.js` 分别读运行面板与持久历史。前端没有自筛完成所属批次，实测响应提交顺序破坏权威性，见 R2。 |
| 下载角标 | `local_file.present/owned` → `waterfall/repository.js:100–111` → `downloadStateOf` → `download-badge.js` → `WaterfallCard.vue`。判词无平行副本。SSE 更新错误调用整页重建，见 R1。 |
| 正式来源与大小 | `source-selection.js:35` 单一判 32MiB、同尺寸选项和流式。正式站点的 `card-resolver.js:90–109` 只用 priority 选首站，余站直接按存储顺序；临时恢复前无法重试该次正式请求。见 R7。 |
| 事件 | 单条服务器 `createEventStream`，`main.js:198` 注入下载发布，`web/main.js:93` 走同一 stream-wiring。面板与卡片现在分别把无对象事实的通知读成 GET 面板和 POST 重建全瀑布流，见 R1/R2/R6。 |
| 档位与角度 | `CardActions.vue:63`、`PreviewToolbar.vue:81` 各存 `[2,3,4]`，`service.js:128` 再定义一次，`admission.js:9` 又从路径反解。这些读写点同时改才可变动一条档位规则。边车名称共用 `rotationSidecarOf`，角度持久化只有写半链，见 R3/R5。 |

## 6 M2-6 公开面与分支

- **HTTP 请求与回执。** `download-actions.js:13` 的 `requestDownload` 仅同模块 `submitDownload` 调，外部用例只要求它带 `export`；`:25` 的 `formatDownloadNotice` 也仅同模块调用。`submitDownload(req,{request})` 的第二参数由测试注入，返回的 `ok` 只在测试读，`result/error` 无生产读者，两个真实消费者都只读 `notice`。`:28` 的 `skipped/reason === 'already_downloaded'` 没有候选生产提供者；实际 `admission.js:31` 给 `local_complete`，`routes.js:11` 将其转 400。HTTP 成功形态只有 created 或 task_exists，`:32` 的兜底在正常契约不可达。`PreviewDialog.vue:157` 继续向宿主发 `download`，`WaterfallPage.vue:63–68` 无监听，组件自己的 POST 已完成。归 R4。
- **服务器请求边界。** `requestCard(card)` 是服务公开入口，空体防守、items 数组拒绝和真实来源/扩展名不可用均可达，`admitDownload` 的后置命名不一致只能靠手造解析后的 unit 触发。`service.js:128–139,158–177` 已生成站点名称、文件名和路径，并且只在内部调用 `request`；`admission.js:7–29` 再从路径恢复画师和档位、用相同命名函数重建比较。`:159` 的非对象分支也被 `request(await resolveCardUnit(...))` 的返回契约排除。没有把对线路/真实文件系统数据的检查一并判多余。归 R4。
- **读模型对消费端。** 前端确实读取行 `id/workId/pageIndex/status/attempts/lossy/fileRelPath` 与面板顶部三计数。`panel.js:7,11,13,29` 的行 `artistId/badge/ext` 与 `expandable` 没有该面板生产读取点；行 `badge` 再表达一次 `status`，`expandable` 是常量而 UI 自渲染。`717-panel-progress`、`724-single-progress-panel` 读到的是测试占位契约。管理历史 `read-model/history` 是另一端点，持久历史项的 `ext` 不能替面板行背书。归 R2。
- **发布与对象边界。** 生产组合根总是注入 `publish` 与 `bumpDownloadRevision`。`wiring/download-domain.js:14`、`domain.js:26`、`service.js:53`、`worker.js:8`、`runner.js:15` 各自默认同一空回调，下两层的缺省在生产装配中被上层排除。`stream-wiring.js:14` 可选调用也是生产已保证；现有夹具对缺省的需要是测试装配。事件实际带 `taskId/status`，前端生产忽略全部 payload；`bumpDownloadRevision` 写的修订数也无生产回调读者，两个真实订阅只消费信号。保留 wire 的具名 handler 是生产必需，`main.js` 遍历登记，机检将 `'download-changed'` 识别为 TEST_ONLY 属动态键误报。既有 `stream.subscriberCount` 只见两个 M2 未改用例和原定义，记存量观察。归 R6。
- **写盘/执行公开面。** `writer.js` 的两个导出各有 buffered/streamed 生产调用，`commit/discard` 由执行器消费，`tempPath` 供流式准入真实读文件，目标越界守卫与 I/O 错误处理有实际边界。`createTask` 的 `angle` 进入两条落盘路径，`runner.start/wake` 在组合根与领域装配使用；`complete`、`recordFailure/retry` 对有竞争的运行态做真实状态原子限制。边车提交面的问题见 R3。
- **测试红绿证据强度。** `708-frontend-download-wiring` 的 `submitDownload(...,{request})` 绕开真实 fetch 和服务器；`732-background-progress-stream` 实跑 stream map + store，但页面使用源码匹配；`738-redownload-tier-angle-rot` 只验证首次写入，文件名中的重下未被该用例触发。既有 738 测试的顺序段重新调用 `view.buildView()`，没有运行 UI SSE 触发。`tests/integration/download/_fixture.js` 中默认解析/`cardOf` 自拼源 URL/artist/page，给 service 测试提供夹具，不能证明生产 `card-resolver` 或组装；本轮未修改此夹具。§3 用真实请求契约、实际 resolver 和生产组件补足这些断点。

四个校验器独立返回 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1368`。后者是全局属性名计数，实际打印 `TEST_ONLY 96`，不能覆盖上述对象级证据。

## 7 M2-7 样式与负向验收

回读冻结件 `Yande.re 瀑布流浏览-0.37.5.user.js:63,64,66`。卡片动作条的 `.posts-image-actions`、底部遮罩 `rgba(0,0,0,.4)`、`blur(10px)`、4px 卡片圆角与 hover 显隐对应 L66；详情沿用 `.img-detail-toolbar`、同组遮罩及原标签容器。`DownloadPanel.vue:65–74` 的色值来自既有 `shell/tokens.json`，其遮罩对照冻结 L66，边框与字色沿既有 `LogsModal/SettingsDialog` 模态构件。新面板 `:115,128–131` 自定了层级与 `560px/92vw` 宽度组合，找不到冻结样式块或既有同类模态的同值来源，记为视觉基线偏差，纳入 R2 的面板合并验收。

下载菜单的相同交互有两套独立状态、样式与项列表。原件 `:9645–9656` 走 `v-menu open-on-hover` 与 `v-list`；`CardActions.vue:15–25,136–145` 和 `PreviewToolbar.vue:30–42,158–168` 的组件在按钮与菜单之间分别留 2px、4px 区域，`mouseleave` 立即销毁菜单，CSS 没有覆盖该空隙的命中区。卡面菜单朝上且 DOM 顺序自上向下 2、3、4，因此按离下载按钮由近到远是 4、3、2。卡面旋转现位于下载右侧；详情模板还在旋转与下载间插入「退出放大」，旋转为文字。以上与 `R275-GRILL-D019.md` 用户原话 1–3、正式 D019-1 不符，见 R5。几何结论来自源码盒模型与真实组件模板，实际屏幕像素和浏览器鼠标轨迹未在本轮执行。

| 排除义务 | 实测缺席与保留面 |
|---|---|
| 23 独立磁盘剩余保护 | `23-no-disk-space-guard` 2/2。正式下载代码无 statfs/容量闸；失败注入不中止任务，重试接原队列。临时流文件清理仅处理该次 `.part`。 |
| 30 用户带宽上限与暂停 | `30-no-bandwidth-limit` 1/1，固定限流配置、偏好、设置、下载路由检查；真实菜单和面板无此动作。 |
| 54 JSON/TXT 等原图旁侧元数据 | `54-no-sidecar-metadata` 1/1，临时库真实目录枚举只有原图，原字节相等；D019 旋转角度 `.rot` 为单独授权，持久下载历史仍有读者。 |
| 61 保存前独立容量风险提示 | `61-no-disk-warning` 1/1，服务、路由和组件中缺席。卡片/预览 VNode 点击只发真实任务请求与回执。 |
| 73 预计像素或大小 | `73-no-estimated-size-display` 1/1，两处菜单只有数字档位；`panel` DTO 无预计尺寸与预计大小字段，实得尺寸门仍可运行。 |
| 83 ETA／倒计时 | `83-no-eta-countdown` 1/1，下载读模型、面板和抓取任务面没有 ETA 字段与控件。保留下载进度的正向义务见 R2。 |
| 87 软件内复制到壁纸目录 | `87-no-wallpaper-copy` 1/1，前端菜单和下载、库路由缺席；定位行为仍经 `WaterfallPage.vue:345` 的 `/api/waterfall/reveal` 与既有服务路由。 |
| 71 实际取图平台与临时回退状态 | `71-source-priority-no-preview-fallback-state` 的 UI 缺席用例过；`hd-fetch` 返回真实同页回退证据；另用实际 PreviewImage/Toolbar 取模拟 Y 响应并渲染，`PREVIEW_ABSENCE get=/api/preview/hd/23 blob=true work_source=P 501 actual_source_status=false`。探针以可控解码替代浏览器 Image，页面仍只显示作品来源 P 501。 |

## 8 M2-8 根因归并

### R1 下载角标没有保留冻结视图的状态更新入口

- **受影响**：738、732，消费端 736。`WaterfallPage.vue:189–190,263` 把下载事件接到换整份文档的 `refresh-channel.js:14–30`，服务端 `waterfall/routes.js:54–65` 和 `view.js:52–58` 会重新获得所有勾选画师的筛排结果。严格筛选中，缺失原图重下后卡片立即消失，用户没有看到应即时更新的已下载角标。普通两页浏览也会失去已加载的另一页。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs`，`SSE_WATERFALL … size:42,page:2 … => … size:40,page:1 … refresh_posts 1`、`SSE_STRICT_REDOWNLOAD before=deleted after_visible_count=0`。
- **删除自检**：删整流刷新订阅，手动刷新、翻页和相似度专用刷新仍可用，下载角标不再自动变化。这表明缺的能力是保持卡片序列、已加载页面和筛选节奏的下载状态更新。

### R2 面板没有按最新任务事实提交进度的权威

- **受影响**：83、89、717、718、724、732、733、739。`DownloadPanel.vue:82,93–105` 任意 GET 回来即覆盖，`stream-wiring.js:17–19` 重连只刷新相似度；流式 `transfer.js:23–28` 交付数据块，`panel.js:4–15` 却没有进行中的字节进度。冻结件 `:8366–8372` 曾显示实际 `loaded/total`。面板字段与真实消费面漂移，视觉容器的自定尺寸见 §7。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs D:/tmp/b06-m2/domain-r1.test.mjs`。`PANEL_NEWER running 0 history 1 lossy true` 后，旧响应覆盖成 `PANEL_OLDER running 1 history 0 state failed`；`PANEL_RECONNECT_GETS 0`；`STREAM_PROGRESS transfer 20971520/41943040` 时返回只有运行态、计数相关字段和文件名，没有取件进度。
- **删除自检**：移去下载面板，后台队列、原件及管理历史都照常，失去的是实时可见进度、当次完成收纳及有损标记。删只供测试读取的展开常量、行 `badge` 等，当前渲染不受影响。

### R3 `.rot` 没有从正式落盘到显示与下次下载的完整角度权威

- **受影响**：REQ-D019-4、REQ-D019-1，联动 54、708、738、89 两种取件形态。`writer.js:9–11,25–29,86–89` 先提交正式原图再写边车，写失败时原图已经存在；原图外删、边车留存时，提交角度 0 不处理旧边车。`waterfall/repository.js:100–115` 无持久角度数据，`rotation-model.js:18–19` 冷会话只回 0。`R275-GRILL-D019.md` D019-4 要求既有 `.rot` 用于显示与后续下载。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs D:/tmp/b06-m2/domain-r1.test.mjs`，`ROT_FRESH_CARD sidecar 90 fresh_runtime_angle 0`、`ROT_EACCES direct_original_exists true stream_original_exists true stream_temp_exists false`、`ROT_AFTER_ZERO_REDOWLOAD 90`。第一条结合实读卡片出处证冷读缺口，后两条用临时库实际写盘。
- **删除自检**：移除目前的写边车半链，任务传输以及原图字节校验依旧可用，会话实时旋转仍可用，但跨会话和后续请求的角度彻底无从恢复。重下验收须包含重新打开正式产物与后续请求，不能以只读边车文本代替。

### R4 正式点击缺少统一的准入结果与回执契约

- **受影响**：708、738，联动 GM-024 已入库跳过。`service.js:128–139,158–178` 已生成正式文件名，`admission.js:7–29` 为相同单位反解后再判一次。`admission.js:31` 给业务 `local_complete`，`download/routes.js:11` 把它当 400，`download-actions.js:25–41` 却为生产从未返回的 `already_downloaded` 写另一套回执，另有 §6 的零读者导出、选项和预览空事件。面板 GET 也挂在只负责点击回执的模块上，独立消费者见 §4。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs`，`PREVIEW_RECLICK … status 400 … {"error":"local_complete"} … 下载请求失败（档位 3）：local_complete new_tasks 0`。`rg -n 'local_complete|already_downloaded|formatDownloadNotice|requestDownload' src/server/download src/web/waterfall` 显示服务与 UI 使用不同分支契约，公开 formatter/底层 POST 无外部生产引用。
- **删除自检**：移走旧回执分支、无监听 emit 和专为用例保留的调用面，生产结果没有变化。移走点击提交/回执后，面板 GET 按业务应可独立工作。正常点击仍需保留真实业务拒绝与既有完成跳过的不同含义。

### R5 封面和详情没有共享 D019 的下载菜单行为

- **受影响**：REQ-D019-1、708、89 入口。`CardActions.vue:15–39,63,136–145`、`PreviewToolbar.vue:28–42,81,158–168` 各自维护数字项、悬停状态和位置，`service.js:128` 再列一次数字。封面距离顺序反向，两处鼠标离开按钮到菜单的路径有空隙且立即隐藏，旋转按钮位置亦不符。原文要求是按离下载按钮的距离，不等同于 DOM 项顺序。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/domain-r1.test.mjs D:/tmp/b06-m2/ui-r1.test.mjs`。`HOVER_CSS cover=above gap=2px nearest-to-farthest=4,3,2 preview=below gap=4px nearest-to-farthest=2,3,4`，模板事件可程序化点出真实 POST。鼠标间隙风险由盒模型复核，未做浏览器轨迹测试。
- **删除自检**：仅去掉任一套本地档位定义会令对应菜单无项，另一入口照常；当同一档位业务变更时，多个多余消费者必须一起改。命令执行与字节选择本身可独立于菜单组件。

### R6 下载面板开合和下载变更的契约泄漏到调用者

- **受影响**：717、724、732、738。`store.js:22–23,89,103–124` 同时把面板开合放进侧栏 observable，把跨页通知写成无消费值的计数；`App.vue:102–103` 从 `getPanelUi()` 穿透读取其内部新增字段。`stream-wiring.js:4,14` 在生产已必供回调上用可选调用，事件 payload 从消费者丢失。`service.js:195,215–220` 把不共灭的准入和撤销一起发布给同一宽泛刷新链。
- **复现**：`rg -n 'getPanelUi\(|downloadRevision|onDownloadChanged|bumpDownloadRevision|publish =' src/web src/server/download src/server/wiring/download-domain.js`。生产新增开合读点为 `App.vue:103`；生产两个回调 `DownloadPanel.vue:82`、`WaterfallPage.vue:190` 都不用 revision 值，测试 `732-background-progress-stream` 仅靠计数/回调触发证边。§3 的实际 VNode 和流链证开关与通知能单独运行。
- **删除自检**：移走 App 的面板开合消费，两处下载通知仍需要工作；移走通知发布，顶栏开合照常。删除只向回调传递的修订数，两个生产消费者仍能处理通知。已备案 store 的状态持有资格不覆盖这个边界问题。

### R7 正式来源在等待及降级中失去同一顺序权威

- **受影响**：71、89、708、717，联动 seq 1030 正式命名。`card-resolver.js:90–109` 仅首选经 `priority.pick`，剩余用库返回顺序；`platform/works/availability.js:15–18` 确按 ID 给顺序。临时故障和无来源归同一个 `null`，`service.js:113–115` 直接拒绝该次点击，`runner.js` 无该正式任务可合法恢复。普通临时限流与三站来源先后入库均属实际业务。
- **复现**：`node --test --test-reporter=spec D:/tmp/b06-m2/domain-r1.test.mjs`。`P_INITIAL 400 … tasks 0 source_calls ["P"]`；恢复后再次点击才 `P_MANUAL_RECLICK 200 created true …`；已确认 P 永久删除时，`P_GONE_FALLBACK stored P,D,Y image_order P,Y,D called P,D chosen 784`。排除了预览回退因果，实际由正式读面库行顺序触发。
- **删除自检**：去掉按存储顺序拼尾部，不影响预览临时回退、三站文件名构造或 32MiB 选项判断；仅移除 `deferred` 并成空值的分支不能自行恢复合法任务。正式站点顺序和临时等待语义由此可独立验证。

### 判定记账

M2-2 候选文件集合和 M2-8 根因归并完成并通过。M2-1、M2-3、M2-4、M2-5、M2-6、M2-7 存在阻断，归上列 7 个根因。结尾 `PASS` 记通过的必审项数，`FAIL` 记去重后的根因数。17 行账目的一致性、39 项申报用例、58 项消费端用例与 `CODE_COUNT=0` 已独立验证。10 项临时探针包括缺陷复现，产品候选仅核验。派单明确排除产品全量测试、构建和 e2e。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R1: PASS 2 / FAIL 7
