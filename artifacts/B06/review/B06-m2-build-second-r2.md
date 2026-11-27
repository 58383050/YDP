SECOND_REVIEW_FULL: FAIL/7

# B06 M2 施工全量审核 r2

## 0 派单越界检查

派单越界检查：无

第 2 节给出审核取证动作与阈值，未指定产品施工步骤或预判候选。既有裁定和前次报告明确列为判据或取证入口。范围块与 17 条对象范围、唯一可写报告路径一致。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m2/dispatch-codex-r2.md` 输出 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0` 三项 PASS。

## 1 M2-1 逐行功能与证据

直接读取 `02_现行规则原件_已修正/` 中两份 JSON 的 17 个索引项，与 `ledger/rules.jsonl` record、`obligations-m2.md` 原文和行 ID 对照，17/17 一致。CSV 的 `id/loc/test/status/depends` 与 fill 的 `id/loc/ev/status/depends` 差异 0。48 个 loc 均有实际代码，个别入口相邻锚点与未闭合义务在下表标明。`$ev = @(Import-Csv -Encoding UTF8 artifacts/B06/m2/rows-b06-m2.csv | ForEach-Object { $_.test -split '; ' } | Sort-Object -Unique); node --test --test-concurrency=4 --test-reporter=spec @ev` 独立跑 27 件，**43 PASS、0 FAIL、0 skip**。表中 G 为 `G_CURRENT_EFFECTIVE_CLEAN.json`、F08 为 `GM_F08.json`，数字是原件数组 1 起算的位置。

| seq / 原件 | 条文及实际实现 | 申报用例复跑与审核结果 |
|---|---|---|
| 23 G-CAND-28 / G 23 | `runner.js:46–55`、`repository.js:132` 延续失败恢复。范围内无独立磁盘剩余闸或主动删除正式图动作。 | `23-no-disk-space-guard` 2/2。该测试以取件抛出 ENOSPC 模拟磁盘类错误，新增实际提交故障另核。 |
| 30 G-CAND-35 / G 30 | `platform/limits.js:11`、`transfer.js:19–28` 保留已有站点限流和超时；无用户自定带宽和暂停能力。 | `30-no-bandwidth-limit` 1/1。 |
| 54 G-CAND-59 / G 54 | `writer.js:29–47` 保存来源字节；`.rot` 来自独立 D019 义务，新增临时文件属于写入过程。管理历史持久读面保留。 | `54-no-sidecar-metadata` 1/1，无正式原图 JSON/TXT 元数据边车。 |
| 61 G-CAND-66 / G 61 | `service.js:202` 与 `download-actions.js:11` 无保存前容量风险 UI，任务执行失败照既有队列重试。 | `61-no-disk-warning` 1/1。 |
| 71 G-CAND-77 / G 71 | `card-resolver.js:82–130` 以落盘优先序选择全部候选。预览与正式入口分离，临时故障不换低源。重试接入后正式点击存在持久空窗，见 §3。 | `71-source-priority-no-preview-fallback-state` 2/2，加 `r1-r7-fixes` 4/4（多行共用）。 |
| 73 G-CAND-79 / G 73 | `CardActions.vue:30` 挂共享档位菜单；`DownloadPanel.vue:6,23` 只显示已发任务进度，没添加下载前尺寸/文件大小展示；原图准入由 `size-admission.js` 延续。 | `73-no-estimated-size-display` 1/1。 |
| 83 G-CAND-89 / G 83 | `panel.js:19` 和 `DownloadPanel.vue:19–24` 只有计数、状态和字节，无 ETA。实际取件进度的 buffered 交接见 §3。 | `83-no-eta-countdown` 1/1，覆盖抓取页和下载页缺席。 |
| 87 G-CAND-93 / G 87 | `CardActions.vue` 保留定位，经 `WaterfallPage.vue` → `/api/waterfall/reveal`；账面 `:30` 是同一动作条的下载菜单，`library/routes.js:63` 为重下入口。无壁纸复制。 | `87-no-wallpaper-copy` 1/1，后端及前端动作面。 |
| 89 G-CAND-95 / G 89 | `source-selection.js:35` 仍以 32MiB 触发同尺寸小版或流式，标记经 `panel.js:12` 到 `DownloadPanel.vue:24`（历史同样显示）。字节完整性和收尾故障见 §3。 | `89-large-static-32mib-lossy-notice`、`1066-static-version-selection` 共 5/5。 |
| 708 GM-022 / F08 1 | `DownloadTierMenu.vue:20,48–50` 选档 → 两个 Vue 宿主 → `download-actions.js:11` → 路由 `:8` → `service.js:202`。浏览不会出任务。已下载回执闭合，临时请求和测试独占准入残留见 §3、§6。 | `708-explicit-click-only`、`708-card-payload`、`708-frontend-download-wiring` 共 8/8，加共用 `r1-r7-fixes`。 |
| 717 GM-077 / F08 10 | `TopBar.vue:148`、`store.js:107`、`App.vue:39` 打开唯一面板，`panel.js:19–29` 出角标与历史计数，`runner.js:46–55` 继续自动重试。形成正式任务之前的待办与 buffered 进度有缺口。 | `717-panel-progress`、`717-download-panel-ui` 2/2，加共用 `r1-r7-fixes`。 |
| 718 GM-078 / F08 11 | `panel.js:21` 按 runEpoch 收本次完成，`DownloadPanel.vue:33` 可展开，本次旧 GET 不会覆盖完成项；管理历史继续独立可读。 | `718-completed-history`、`718-733-739-panel-history-ui` 共 2/2；运行时复验见 §3。 |
| 724 GM-202 / F08 17 | `download/routes.js:19`、`App.vue:39`、`DownloadPanel.vue:6` 唯一面板及入口；尺寸对齐既有日志模态，常态真实进度见 R2。 | `724-single-progress-panel`、`724-single-progress-panel-ui` 共 2/2。 |
| 732 GM-284 / F08 25 | `stream.js:24` → `stream-wiring.js:14` → `store.js:119` → 两个消费端，断线重连可补取。实际流式传输进度可见，普通带大小的原图传输只显示进行状态。 | `732-background-progress`、`732-background-progress-stream` 共 2/2，完整路径见 §3。 |
| 733 GM-285 / F08 26 | `panel.js:20` 与 `DownloadPanel.vue:19,33` 显示运行/失败及当次完成历史。下载源合法等待的正式请求没有状态行，见 R7。 | `733-panel-history-visible`、`718-733-739-panel-history-ui` 共 2/2。 |
| 738 GM-317 / F08 31 | `presence.js:35` 核实缺失；点卡或库端点发起重下。静止严格筛选视图保留并更新角标。下载态与在途翻页交错时丢页，管理重下在临时来源失败时回执与实际动作不符。 | `738-deleted-redownload`、`588-redownload-triggers`、`738-redownload-tier-angle-rot` 共 6/6，加共用 `r1-r7-fixes`；生产联动反证见 §3。 |
| 739 GM-318 / F08 32 | `panel.js:21` 只读取同运行批次完成；`DownloadPanel.vue:33` 无清历史动作，已落盘原件、管理数据及既有正式任务恢复均保留。临时选源重复解析时没有可恢复持久行，见 R7。 | `739-session-history`、`718-733-739-panel-history-ui` 共 2/2。 |

## 2 M2-2 候选相对基线

用 `D:/tmp/b06-m2/baseline.json` 的 848 个 SHA-256 对当前实际字节做对称差，基线 SHA-256 `305a248c9cea8fcca0724f31c4e0a51bff38f093c8d354470f7b33d72e1f78d8`。`src/tests` 实际新增 26、修改 40、删除 0。加 `fill.json` 修改及 M2 CSV/快照新增后得申报的新增 28、修改 41、删除 0。M2 目录另外三个 Markdown 是原件摘录、前次施工报告与本次申报，连同它们全区新增 31、修改 41、删除 0。M1 CSV 不变。施工报告对测试文件使用合计和简称，以下逐名补足集合，可与其两组数量和明确列名对齐。

- 新增 16 个测试。`integration/download/738-redownload-tier-angle-rot`，`unit/download/{23-no-disk-space-guard,30-no-bandwidth-limit,54-no-sidecar-metadata,61-no-disk-warning,708-frontend-download-wiring,71-source-priority-no-preview-fallback-state,717-download-panel-ui,718-733-739-panel-history-ui,724-single-progress-panel-ui,73-no-estimated-size-display,732-background-progress-stream,83-no-eta-countdown,87-no-wallpaper-copy,89-large-static-32mib-lossy-notice,r1-r7-fixes}`，均 `.test.js`。
- 修改 10 个测试。`e2e/shell/topbar.spec.js`，`integration/download/{1066-empty-response-not-delisted,1066-temporary-source-wait}`，`integration/server/db`，`unit/download/{1066-absent-session-stop-at-source,717-panel-progress,724-single-progress-panel,733-panel-history-visible}`，`unit/platform/m7-negatives`，`unit/web/1041-stream-wiring`。除明确的 spec 外均 `.test.js`。
- 候选源码 10 件新增、30 件修改，逐名对应申报 §3，`runner.js` 与 M1 基线同字节。`node D:/tmp/b05-fp.cjs` 输出 `FILE=872 BYTES=61138 SHA=587e56e9efaa855f7a497129c23aac8e5879565ef8a04166588d357ab300ee1e`，与申报一致。

## 3 M2-3 上轮根因与消费端

原样运行 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r1.test.mjs D:/tmp/b06-m2/domain-r1.test.mjs`，**1 PASS、9 FAIL、exit 1**。这是旧反证脚本，PASS/FAIL 按脚本断言方向解读。旧脚本确认 P 限流 HTTP 由 400 改 200、P 永久删除后的实际调用由 `P,D` 改 `P,Y`、`.rot` 写失败后缓冲路径没有正式原图、预览实际来源状态仍缺席。四个旧 UI 断言仍找原组件结构、原 store 订阅形状或等待旧整流版本上升；旧流式用例未接此次新增 progress board。以上不能作为当前联动已通过的证据。

另独立跑 20 个直接消费与跨层回归文件，**70 PASS、0 FAIL、0 skip**。命令 `node --test --test-concurrency=4 --test-reporter=spec` 加下列路径，各项扩展名 `.test.js`。

- `tests/unit/web/1041-stream-wiring`、`tests/unit/platform/m7-negatives`、`tests/unit/waterfall/{preview-model,rotation-model,701-rotation-boundary}`。
- `tests/unit/download/{708-download-boundaries,708-platform-identity,717-task-status-authority,1066-streaming-transfer,1066-stream-truncated-admission,1066-absent-session-stop-at-source}`。
- `tests/integration/download/{1066-temporary-source-wait,1066-empty-response-not-delisted,736-download-state,736-per-card-status,736-deleted-preview-premise,736-tagged-y-name-rescan,719-stream-abort-no-commit}`、`tests/integration/preview/hd-fetch`、`tests/integration/server/db`。

本轮独立探针 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r2.test.mjs` 和 `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r2.test.mjs` 各 7 PASS。临时目录环境设 `TEMP/TMP/TMPDIR=D:/tmp/b06-m2`。UI 探针运行真实 Vue VNode、真实候选 SSE 帧和回环 HTTP，用可控响应复现交错；域探针用真实迁移 SQLite、生产读模型和 writer，流式与缓冲进度用生产 `createDownloadDomain`、真实图像解码、离线受控 HTTP 响应。探针的 PASS 是确认列出的现象，其中包括反例。

| 上轮项 | 正向闭合进展 | 独立反证与判定 |
|---|---|---|
| R1 冻结角标更新 | `SSE_WATERFALL … size:42,page:2 … => … size:42,page:2,badge:downloaded refresh_posts 0`、`SSE_STRICT_REDOWNLOAD before=deleted after_visible_count=1`。已修复静止页面整流重筛。 | **部分**。真实第二页在状态回执等待时追加，随后 `PAGINATION_RACE {"version":1,"page":2,"count":42} => {"version":1,"page":2,"count":40}`。`WaterfallPage.vue:373–374` 将请求发出时的整个数组回写，`download-actions.js:47–50` 返回整份旧数组，和现有 `applyView`/导航共写。 |
| R2 面板事实、重连与实时进度 | 实际顶栏开关、旧 GET 被拒绝、完成保留 `history=1`、`lossy=true`、重连 `PANEL_RECONNECT_GETS 1`。生产流式板已在半程拿到 `4065/8130` 及一个 progress 事件。 | **部分**。同一生产装配、同一 JPEG、仅平台声明大小不同的正常 buffered 原图半程 `REAL_PROGRESS stream 4065/8130 buffered 0/null progress_events 1`。`transfer.js:48` 与 `http-get.js:75` 一次性等 `arrayBuffer()`，不经过进度记账或事件。 |
| R3 `.rot` 提交与冷读 | 首次落盘维持原字节，旧探针的原图残留断言变红。新探针 `ROT_FRESH_CARD sidecar 90 fresh_runtime_angle 90`、`ROT_COLD_READ snapshot_angle 90 state_api_angle 90`，普通零角度可清除旧边车。 | **部分**。真实 runner 调用 staged commit 时，边车写入 EACCES 输出 `ROT_STREAM_FAILURE task=failed final false part true retries 1`。普通原图改名失败还能留下边车副作用，`ROT_RENAME_FAILURE old_bytes_unchanged true sidecar_before=90 sidecar_after=180`。 |
| R4 正式点击和回执 | 封面点档位 3 真实 POST、真实入队、落 `画师甲/3/8001 p0 画师甲.jpg`；再点详情真实得 `200 {"created":false,"reason":"local_complete"}`，提示「该图片已下载（档位 3）」且零新增任务。预览空 emit 已移除。 | **部分**。既有库端点 `LIBRARY_REDOWNLOAD_DEFERRED status=400 held=true then_task=1 …`，临时来源结果对两个入口口径不一。`admission.js` 只剩测试读者，仍保存另一套命名/目录判定；`download-actions.js` 合并两个各自独立的生产调用面。 |
| R5 下载菜单、原件视觉与旋转 | 真实两个组件点击经同一 `DownloadTierMenu`，`MENU_ORDER cover-DOM=4,3,2 preview-DOM=2,3,4`；CSS padding 桥接，按距按钮的顺序均为 2、3、4。两个旋转按钮已移至下载左邻。 | **部分**。正式 `D019-1` 要求两处同一旋转图形。封面 `CardActions.vue:15–28` 为 SVG；详情 `PreviewToolbar.vue:29` 仍仅渲染文字「旋转」，见 §7。 |
| R6 开合和事件边界 | `store.js:101–121` 开合读点改为函数，App 不再穿透。真实 `createStreamHandlers` 将事件对象传到订阅者，`progress` 不触发卡片刷新，原 revision 计数已消失。 | **部分**。生产 `main.js` 总是提供 `onDownload`，`stream-wiring.js:4` 仍有空回调缺省；普通事件的 `taskId/status/artistId` 无生产消费，回调只看 `kind`。开合/订阅共处 store 与准入/撤销共处 service 的共灭复核见 §4。 |
| R7 正式来源顺序与合法等待 | 原探针三源 `P_GONE_FALLBACK stored P,D,Y image_order P,Y,D called P,Y chosen 92`，排序已修。一次纯临时返回后可正常恢复 `DEFERRED_NORMAL_RECOVERY 画师甲/4/yande.re 32.jpg 90 deferred_rows 0`。 | **部分**。真实 SQLite 在重新解析前先删已持久行，输出 `DEFERRED_IN_FLIGHT null timers 0`。随后一次普通 503 异常，下一轮定时回调查无行并返回，恢复后 `DEFERRED_AFTER_RECOVERY row null calls 2 tasks 0 timers 0`。待办行实际不会进入面板，`DEFERRED_HELD … panel_running 0`。 |

## 4 M2-4 模块化与文件体积

独立运行 `node tools/export-contract.mjs --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739 --out D:/tmp/b06-m2/contract-r2.json`，`modules=314 seq=83/17 missing=0 state=6`，与交付快照逐字节同 SHA-256 `f224bc24f9ebf3d5d7be3d3eabc70d3135f300f5a0707eb0ada0c2baa367563a`。`CODE_COUNT=0`，`WaterfallPage.vue` **19,515 B**、`server/main.js` **19,907 B**。对改动源码回读及 `rg -n '\bextends\b'` 检索无命中。组合以注入及 Vue 事件为主。

状态逐个比对源码：`deferred-request.js:8` 的 `armed` 在工厂内，`arm` 检查/新增、定时回调删除；`progress.js:6` 的 `entries` 在工厂内，`of` 和 `record` 读取，`record` 写、包装的 `commit/discard` 删除。后者标签 `write=record,clear read=of` 漏掉 `record` 读与两个实际删除调用点，`clear` 也没有相应函数。`main.js:53` 组合根槽、`artist-focus.js:4`、`tag-cn.js:8` 三处登记与本轮变更无新增读写。`rotation-model.js:15` 的 `state.angles` 真实读点在 `rotationOf`，写于 `rotate90/resetAngle`，两处外部消费者经导出。`store.js:87,101` 为既有豁免持有者的新状态，消费者及职责分界见下表。`http-get.js:24` 的模块级 `proxyAgents` 是 M1 已存在的缓存，本轮新增流式长度参数没有写它；本轮无新增未登记模块级状态。快照和人工核对的作用不同，快照一致不会消除标签语义差异或职责问题。

| 变动模块 | 取掉该问题后一起消失的输出及主要生产调用方 | 审核 |
|---|---|---|
| `server/artist-panel/stream.js` | SSE 帧事件名、广播、订阅、清理在 server 入口和事件端点失效。 | 共享通道；原有订阅数仅测试读。 |
| `server/main.js` | 进程组装、路由、启动及读角度回调失效；消费者是启动脚本。 | 角度和下载发布通过公开工厂和回调注入。 |
| `server/wiring/download-domain.js` | 组合根不能获得附站点请求头的下载门面。 | 组合装配；上游总传 publish，连续缺省见 §6。 |
| `server/download/domain.js` | 丢掉下载组合根会使 server 错失任务、进度、重试、重下、启停等组装端口；各业务已有独立构造器。 | 组装与其他域通过已导出的工厂门面相连。 |
| `server/download/admission.js` | 去掉该模块当前生产无任何输出失效。只有两件测试失去旧式单元准入/命名判定。 | 生产移除后残留测试独占权威，R4。 |
| `server/download/card-resolver.js` | `domain→service` 失去正式候选全序、原图选择事实和来源暂不可达结果。 | 同一来源解析职责。`:7,93` 仍消费 `waterfall/display-source.js` 已导出的 `displaySourceOf`，对全部候选重复调用注入的 `priority.pick`；未读取展示组件的状态或预览回退结果。 |
| `server/download/service.js` | 去掉命令准入，下载 POST、临时重试、库重下都失去请求与回执。去掉画师撤销，库移除失去 `abortForArtist`，命令准入仍可独立运行。 | 两组独立业务动作仍共处，临时状态生命周期与准入相互回调，R6/R7。 |
| `server/download/deferred-request.js` | 去掉未解析点击的持久等待调度，domain 启动不能恢复，service 不能保留，既已建任务的 runner 仍运行。 | 输出同属待选源调度；释放与保留语义跨两个调用方，R7。 |
| `server/download/repository.js` | 正式任务仓储的状态迁移、历史和队列 ID 供 service/runner/read-model；移掉未解析请求存储只影响 deferred 服务的四个方法。 | 单一正式记录与第二套等待生命周期不共灭，存在业务边界缺口，R7。 |
| `server/download/routes.js` | 去掉下载 HTTP 接出，应用失去显式命令、面板 GET、管理历史 GET。 | 路由适配共属同一挂载；HTTP 业务状态与库消费者不一致，R4。 |
| `server/download/panel.js` | 面板读模型失去运行筛选、进度、完成批次与顶部计数，消费者是 read-model。 | 单一投影；按运行/完成分支的字段裁剪见 §6。 |
| `server/download/read-model.js` | 去掉进度投影影响 `panel`，管理持久 `history` 仍独立来自仓储；两者都经 domain 分别挂端点。 | 以领域读取适配组装，两个用户读面不同；历史不依赖当次进度。 |
| `server/download/progress.js` | 面板失去进程内实时字节值和节流，传输和提交本可独立。现有生产调用却要经过 `track` 替换 `sink.write/commit/discard`。 | 进度事实与落盘接口被包装绑定，当前仅接流式，R2。 |
| `server/download/transfer.js` | worker 失去缓冲或流式原字节及 staged 交付。 | 取件职责同一；流式块经 sink 进入新增事实通道，缓冲无同一观察口，R2。 |
| `server/download/worker.js` | domain 失去已装好尺寸验证、目标占用、字节写入与库记录回写的执行器。 | 函数组合。与未改 runner 的 staged 失败交接见 R3。 |
| `server/download/writer.js` | 缓冲、流式原图提交及边车事实一起失效，分别供 worker/domain。 | 两种写法均有调用，原图与边车提交边界未统一，R3。 |
| `server/db/migrations/028_download_task_angle.sql` | 正式任务仓储不再存取下载请求角度。 | 一个存储事实。 |
| `server/db/migrations/029_download_deferred.sql` | 失去等待态点击行，应用重启不能恢复该类输入。 | 局部迁移归持久等待职责，生命周期未闭合，R7。 |
| `server/library/rotations.js` | 冷启动卡片的在盘角度查询失效，主要调用者是 server 入口注入。 | 单一边车读职责，沿用 library/naming。 |
| `server/platform/http-get.js` | 应用各平台客户、预览、正式下载等失去统一 HTTP 出网及数据交付。 | 流式 `onChunk` 新第二参数由 transfer 消费，原始长度头在通道解析。 |
| `server/waterfall/domain.js` | 组合根、路由失去瀑布流文档、卡片/日期、补回投影的组装。 | 注入 `rotAngleOf`，业务根由各工厂持有。 |
| `server/waterfall/repository.js` | 卡片出料、在盘下载态、所选文件角度、预览及定位一起丧失相同 `selectCardFile` 事实。 | 同一图像页本地文件选择；`:112` 从已有 `localPath` 取值。 |
| `server/waterfall/routes.js` | 去掉浏览路由组，应用失去视图/分页/定位与新状态读取；去掉下载态操作，新 handler 自己持有身份键合并与投影，其他 handler 无需同改。 | 新路由处理域内身份匹配与 DTO 组合，见 R1/§5。 |
| `shared/download-tiers.js` | service 和两处菜单共享的档位集合一并失效。 | 同一固定输入事实，无可变状态。 |
| `web/main.js` | App、主题、路由及 SSE 初始化均失效。 | 组合根传发事件函数，不访问 store 私有面。 |
| `web/App.vue` | 应用宿主与唯一模态挂载失效，TopBar 与 DownloadPanel 无此宿主。 | 下载开合走 `isDownloadPanelOpen`，接口穿透消除。 |
| `web/shell/TopBar.vue` | 去掉顶栏编排，用户失去顶栏动作入口；组件本身没有下载请求逻辑。 | 下载消费单一开关函数。 |
| `web/shell/store.js` | 去掉开合态影响 TopBar 和 App，去掉流事件影响 DownloadPanel 和瀑布流观察，两组可独立运行。 | 私有字段已封装，开合和通知的总出口仍位于同一存量模块，R6。 |
| `web/shell/stream-wiring.js` | 去掉分发装配，浏览器入口失去各 SSE event 与重连的具名处理器。 | 事件解析有实际入口；具名回调生产必供与弃读载荷，见 R6。 |
| `web/waterfall/DownloadPanel.vue` | 运行、失败、进度、历史和有损视觉共同失效，唯一宿主 App。 | 实例负责视图提交顺序，重连用同一 load，R2 缺口在事实来源。 |
| `web/waterfall/DownloadTierMenu.vue` | 封面和详情同时失去档位 hover、距离顺序及选档事件。 | 共用一套行为；旋转图形在消费者另行实现，R5。 |
| `web/waterfall/download-panel-api.js` | 仅 DownloadPanel 失去读取 GET。 | 独立接口。 |
| `web/waterfall/download-actions.js` | `submitDownload` 移除后封面和详情点下载失效；移除 `patchDownloadStates` 后只影响当前瀑布流状态读取。 | 两个问题各自有真实生产消费，R4。 |
| `web/waterfall/CardActions.vue` | WaterfallCard 失去捕获封面悬停动作、旋转、定位和档位事件。 | 同一悬停动作宿主；原件旋转 SVG 保留。 |
| `web/waterfall/PreviewToolbar.vue` | PreviewDialog 失去详情工具条和档位事件。 | 同一工具条宿主；旋转图形仍与封面分叉，R5。 |
| `web/waterfall/PreviewDialog.vue` | WaterfallPage 失去预览会话宿主、方向/缩放/旋转和下载回执反馈。 | 下载消费单一 submit，无旧空事件旁路。 |
| `web/waterfall/WaterfallCard.vue` | Masonry 失去单卡覆盖层、来源、角标及具体卡的动作转发。 | 读 `download-badge.js`，存量裁剪与共享菜单联动见 §7。 |
| `web/waterfall/WaterfallMasonry.vue` | WaterfallPage 失去卡片排布、可见窗口与转发。 | 下载链只透传；使用现有 `cardInstanceKey` 和 `rotationOf`。 |
| `web/waterfall/WaterfallPage.vue` | App 失去浏览会话 DOM 宿主、视图状态与组件接线；点击提交权威在外部。 | 新异步状态同步直接回写 `items`，与分页提交产生第二写口，R1。 |
| `web/waterfall/rotation-model.js` | 封面、预览和下载载荷同时失去当前角度读写。 | 会话值优先、冷读回退同一接口。 |

## 5 M2-5 权威实现

| 事实 | 当前生产链与裁定 |
|---|---|
| 下载命令与重下 | 两个前端入口共用 `submitDownload → /api/download/request → requestCard`，已下载只跳过，不再产生错误提示。库重下也经 `requestCard`，但 `library/routes.js:70–72` 独立把无 task 的已保留回执变成 400。旧 `admitDownload` 虽退出生产，改动后仍作为测试独占的旧判断保留，R4。 |
| 面板投影与字节事实 | `read-model → panel.js:19` 单一按状态/运行批次投影，`DownloadPanel` 只渲染该结果，`progress` 在流式块路径出料；普通原图走完全独立的等待正文路径且进度没有事实，R2。 |
| 角标、卡片身份和冻结文档 | 库事实→`waterfall/repository`→`downloadStateOf`→`download-badge` 的语义权威沿用。新路由与前端辅助各自拼 workId/pageKey，前端又已有 `card-identity.js:5`。`patchDownloadStates` 写回早先快照，向 `items` 引入不同于导航 `applyView` 的写回顺序，R1。 |
| 站点选择与等待 | 站点全序由 `platform/priority.pick` 驱动，不向预览模块取正式来源。最终大文件和同尺寸小版仍由 `source-selection.js` 单判。正式任务与新 `download_deferred` 分别实现运行、重试和重启，**等待→正在建任务**跨两套状态而没有可恢复过渡，R7。 |
| 流订阅 | 服务端单条 `createEventStream`，浏览器单条共享 stream，生产开合/通知分接口。Repository 处理正常任务状态转换，进度器也向同事件名发布 `kind=progress`；这是不同事实，避免将两处实际发布误判成同一规则双实现。R6 仍见只为冗余载荷和默认回调扩展的接口面。 |
| D019 档位 | `shared/download-tiers.js:3` 为当前生产数字单点，两个宿主共用 `DownloadTierMenu`，服务消费同一数组做子目录选择。旧 `admission.js:9` 的 `/^[234]$/` 还在测试独占的竞争实现中。菜单经 CSS 桥接；详情-封面旋转图形不同，R5。 |
| `.rot` 角度 | 角度来源经同一会话模型与冷读回退；边车命名沿用 `rotationSidecarOf`。直接写和流式 commit 都先写真实 `.rot` 再改名原图，但各自独立处理失败，边车与原图之间并未提交为同一事实，R3。 |

## 6 M2-6 公开面与分支

- **已移除的旧面。** `requestDownload`、`formatDownloadNotice` 外部导出、`submitDownload({request})` 注入及 `ok/result/error` 无用行均已消失，预览不再向宿主发无读取的下载事件。`read-model/panel` 的 `expandable`、原行级 `badge/artistId/ext` 已清理；面板顶部 `badge` 仍由模板实际读取。真实 `size/attempts/receivedBytes/totalBytes` 数据分别供准入、重试或 UI 使用。
- **仍只有测试消费的准入。** `rg -n 'admitDownload' src tests` 的源代码只有 `src/server/download/admission.js:13` 定义，导入/调用者为 `1030-site-naming` 和 `708-platform-identity`。生产请求函数已内联真正判定，旧模块连同 `folderOf`、`naming_mismatch` 和硬编码数字正则不再参与。现有用例覆盖的是竞争实现，不能证明新服务拒绝相同非法阶段。`service.js:160,25–38` 仍在内部检查已由 `resolveCardUnit` 赋型的 input、pageIndex、URL、ext 和 targetRelPath。真正外部来源/PID/页边界保留可达的输入拒绝，内部重复子条件归 R4。
- **状态和菜单参数。** `patchDownloadStates(items)` 实际结果是旧时间点 `items` 的映射，误导宿主把它当当前结果。服务和客户端重复构造 workId/pageKey 键；`cardInstanceKey` 现供 Masonry 和角度模型。`DownloadTierMenu` 的 `direction`、`testidPrefix`、`buttonClass` 在两个真实宿主都有消费，`select` 事件也活跃；三档事实只有 shared 导出在生产使用。
- **下载事件边界。** `stream-wiring.js:4` 后备空 `onDownload` 由不传下载回调的反馈测试走到，生产 `web/main.js:93` 始终注入。`store.js:115–121` 订阅真实，两个生产回调仅区分 `kind=progress`（页面）或无参重取（面板）。`repository.js:17,71,183` 的 `taskId/status/artistId` 在这些生产消费者中没有读点，尚未承担按卡和任务的更新。`wiring/download-domain.js:14`、`domain.js:28`、`repository.js:10` 的兜底 `publish` 逐层重复，组合根有真实发布。`store.js:111` 的布尔 setter 只有生产关闭使用，打开由 toggle 单独提供。归 R6。
- **回执与等待接口。** `source_deferred` 在下载 POST 是正常回执，库 API 则把已写等待行当错误；`formatNotice` 的末尾默认分支没有生产正常 `200` 形态可抵达。`deferred=null` 缺省允许测试拿到 `source_deferred` 却没有持久行；正分支 `release/hold/resume` 都有真实调用。`deferred-request.js:20` 用任意 400 当永久终态，未按具体结果和行状态核对。实际 503 回收失败见 R7。
- **写盘与证据替身。** 两个 writer 导出分别由 worker 和 domain 使用，sink 的 `tempPath` 供真实流式准入，`write/close/commit/discard` 均有调用，颜色与阈值字段未新增无主设置。`r1-r7-fixes.test.js:85–93` 的 `request: async () => ({created:true})` 测的是定时回调被唤起，没调用真实 `requestCard` 的先释放动作；同文件 `track` 的三个 mock sink 方法没有失败语义。既有集成夹具自行构造 card→URL，提供边界用例输入。生产来源、命名和故障联动以 §3 的真实 service、repo、runner、writer 与组件调用为证。

独立四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1379`。`verify-readers` 实际输出 `ZERO_READER 0 / TEST_ONLY 95 / 通过 1284`；其 `buildPanel.badge` 与动态 SSE handler 条目不能覆盖 Vue 模板和动态订阅的真实读者。上面的对象级判断来自实际 import、调用、模板及状态契约。

## 7 M2-7 样式与负向验收

对照冻结件 `Yande.re 瀑布流浏览-0.37.5.user.js:63,64,66` 及 `:9645–9656`。封面仍为 `.posts-image-actions` 既有遮罩和显隐，详情仍为 `.img-detail-toolbar` 与既有颜色变量；共享菜单吃两处现有 palette、圆角和遮罩。`DownloadPanel.vue:77,131,139–147` 与 `LogsModal.vue:51,140,148–156` 的主题遮罩来源、层级 20、透明度 0.35 和 `min(90vw, 40em)` 宽度一致，r1 自定容器偏差消除。

现有 Vue VNode 与 `DownloadTierMenu.vue:64–82` 证悬停桥和菜单由近到远顺序，独立输出 `MENU_ORDER cover-DOM=4,3,2 preview-DOM=2,3,4`。两处旋转紧邻在左，但 D019-1 正式口径要求两个图标同冻结件「查看大图」图形。`CardActions.vue:15–28` 读取原件 SVG，`PreviewToolbar.vue:29` 仍为纯文字。真实模板探针 `ROTATE_GLYPH cover_frozen_svg=true preview_svg=false`，R5。此轮 hover 通过 CSS 与组件事件核验，浏览器鼠标轨迹和像素未实跑。

| 排除项 | 实测 |
|---|---|
| 23 独立磁盘剩余保护 | `23-no-disk-space-guard` 2/2，无容量闸，注入 ENOSPC 后任务保留并重试；实际边车异常清理由 R3 单列。 |
| 30 用户带宽上限、手动暂停 | `30-no-bandwidth-limit` 1/1。静态站点限流与下载配置保持，路由/面板未出现该控件。 |
| 54 原图 JSON/TXT 旁侧元数据 | `54-no-sidecar-metadata` 1/1，真实原图字节及目录清单；旋转 `.rot` 和持久管理历史各有原件依据。 |
| 61 保存前容量告警 | `61-no-disk-warning` 1/1，加真实提交回执探针；本轮没有此提示。 |
| 73 下载前预计像素或大小 | `73-no-estimated-size-display` 1/1；真实档位只有 2/3/4，面板字节来自正在传输的任务。 |
| 83 抓取/下载预计剩余时间 | `83-no-eta-countdown` 1/1，相关 DTO 与 UI 无 ETA/倒计时；现有进度要求见 R2。 |
| 87 内部壁纸复制 | `87-no-wallpaper-copy` 1/1，未出现复制入口，定位仍有 `WaterfallPage.vue` `/api/waterfall/reveal` 与库原图事实。 |
| 71 预览实际来源/回退标记 | `71-source-priority-no-preview-fallback-state` 对实际渲染组件检查过，`hd-fetch` 有同页回退；真实组件 probe `PREVIEW_ABSENCE get=/api/preview/hd/23 blob=true work_source=P 501 actual_source_status=false`。探针替换浏览器解码和传入离线响应，验证了真实消费及渲染选择。 |

## 8 M2-8 根因归并

### R1 下载事实与瀑布流当前快照仍缺同一提交边界

- **涉及** 738、732，联动 736、瀑布流追加/跳页。`WaterfallPage.vue:370–374` 把 `download-actions.js:38–50` 基于早先数组构造的结果整份覆盖。`applyView` 的版本/分页受既有导航控制，状态回写绕过此边界；状态 identity 亦在新前后端分别拼接。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r2.test.mjs`，`PAGINATION_RACE {"version":1,"page":2,"count":42} => {"version":1,"page":2,"count":40}`。实际先加载第二页，再释放旧状态读取的 HTTP 响应。静止版本正向已修，交错丢页仍在。
- **删除自检** 去掉异步下载回写，翻页与冻结版本一致，失去自动角标更新。去掉无谓的整份旧对象返回仍可用稳定身份表达所需状态变化。

### R2 下载进行中没有覆盖正常原图与流式原图的同一进度事实

- **涉及** 83、717、724、732，联动 89。`domain.js:79–87` 只给流式 sink 挂 progress board，`transfer.js:48`→`http-get.js:75` 的普通原图读法不采集字节，面板 `:118–121` 在整段传输显示 0 B。真实 SSE 重连、版本保护与历史已修。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r2.test.mjs`，`REAL_PROGRESS stream 4065/8130 buffered 0/null progress_events 1`；同一原始 JPEG，响应停在同一半程。两图继续完成并写入历史。
- **删除自检** 去掉 `progress.track` 包装，传输和磁盘落盘仍能运行，面板失去全部实时字节。已存在的普通传输恰好处在这种缺事实状态。

### R3 边车与正式原图的提交、失败清理没有共同所有者

- **涉及** REQ-D019-4、54、89、708、738。`writer.js:35–40,97–100` 先改变正式边车再提交正式文件；`runner.js:39,43–55` 的 staged 提交抛错进入重试，没有调用 staged discard，`transfer.js:43–45` 的 catch 早已随取件成功退出。该联动跨本轮改动的 writer/transfer 与 M1 同字节的 runner。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r2.test.mjs`，`ROT_STREAM_FAILURE task=failed final false part true retries 1`；`ROT_RENAME_FAILURE old_bytes_unchanged true sidecar_before=90 sidecar_after=180`。分别注入常规 EACCES、EPERM，真正写磁盘与 SQLite。冷读链 `ROT_COLD_READ snapshot_angle 90 state_api_angle 90` 已正向通过。
- **删除自检** 单独移去边车写，能避开该故障形式，但丢掉 D019 的持久角度。单独清理 `.part` 不会恢复已改变的正式边车。原图与 `.rot` 的成功及失败应由同一提交事实验证。

### R4 正式下载业务结果仍有分裂边界与残留准入权威

- **涉及** 708、738、71，联动 GM-024。`download/routes.js:11`、`library/routes.js:70–72` 对同一 `source_deferred` 分别返回业务成功与 400，后者仍留下真实待办。`admission.js:7–31` 无生产调用，保留竞争命名判据。`download-actions.js:11,38` 混用显式命令和独立状态读。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r2.test.mjs` 输出 `LIBRARY_REDOWNLOAD_DEFERRED status=400 held=true then_task=1 target=画师甲/yande.re 82.jpg angle=0`；`rg -n 'admitDownload|submitDownload|patchDownloadStates' src tests` 只见 `admitDownload` 的生产定义和测试导入，两个前端导出的生产消费者互不依赖。UI 探针的 `local_complete` 200 已正向通过。
- **删除自检** 移掉旧准入源码，当前生产结果不变，失去的是两件测试保护的已退役判断。去掉点击命令不会使状态读取业务失效。两个入口都应据同一等待和命中事实给真实回执。

### R5 下载菜单已共享，详情旋转控件仍缺同一个原件图形

- **涉及** REQ-D019-1，联动 708、89 的封面/详情入口。`CardActions.vue:15–28` 保留原件旋转 SVG，`PreviewToolbar.vue:29` 仍以文字独立表示同一控件。D019-1 明确要求同「查看大图」菜单旋转图形。距离、悬停结构和邻接位置已修。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r2.test.mjs`，`ROTATE_GLYPH cover_frozen_svg=true preview_svg=false`；与冻结件 `:2469,9609` 的图形路径一致性在同一探针验证。
- **删除自检** 去掉封面 SVG，下载数量、档位及鼠标桥仍可工作，封面与详情失去共同图形的唯一现有基准。去掉共享下载菜单则两处档位同步失效，可独立于旋转图形核验。

### R6 下载开合与变更接口仍混入独立职责和没有消费者的约定

- **涉及** 717、724、732、738；最高要求 2、4、5。`store.js:101–121` 仍同时承担相互独立的模态开合和任务广播，`service.js:221–225` 仍将命令准入与画师撤销绑在同一业务工厂。`stream-wiring.js:4,14` 设生产不会缺省的回调，仓储发布 `:17,71,183` 的对象载荷被现有 UI 丢弃，进度 `kind` 有实际消费者。`progress.js:6–39` 的持有者标注和内部读写点差异见 §4。
- **复现** `rg -n 'onDownload = |onDownload: |publishDownloadEvent|onDownloadChanged|downloadPanelState|abortForArtist|@state-holder entries' src`，比对 `web/main.js:93` 必传，运行 `ui-r2.test.mjs` 可分别执行顶栏开合和 SSE 更新；读者仅使用是否为 progress 的分界。旧 revision 和 App 可变对象穿透均已删除。
- **删除自检** 移去开合接口，两个下载订阅仍有实际作用；移去下载通知，两处模态开关仍能使用。移去无读者的事件具体字段不会改变当前重取逻辑。命令入口和画师清理可独立由各自调用者触发。

### R7 等待、重试和正式入队之间没有连续的持久请求生命周期

- **涉及** 71、708、717、732、733、738、739，联动 89。`service.js:205–218` 在尝试解析前删持久等待；`deferred-request.js:19–25` 下一轮要靠持久行重新取回输入，普通非 400 错误只重挂 timer，不能复建那行。重启发生在再次 hold 或队列创建前也无法恢复。`download/read-model.js:6–9` 只读 `download_task`，待合法来源的正式点击无行可见。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r2.test.mjs`，`DEFERRED_HELD … panel_running 0`、`DEFERRED_IN_FLIGHT null timers 0`、`DEFERRED_AFTER_RECOVERY row null calls 2 tasks 0 timers 0`；可控临时 503 后不再访问已恢复来源。对照正常 `DEFERRED_NORMAL_RECOVERY …/4/… 90 deferred_rows 0` 和原探针 P 永久失效后正确选 Y。
- **删除自检** 去掉优先序修复会让 P 永久删除后的 Y/D 次序退化，却不会恢复断掉的持久行。去掉面板读接口会阻断可见性，正式队列仍执行。待办、重试与转入执行的持久生命周期问题独立存在。

### 判定记账

M2-2 候选对账和 M2-8 根因归并通过。M2-1、M2-3、M2-4、M2-5、M2-6、M2-7 仍有阻断，合并为上列 7 个根因。结尾 PASS 计通过的必审项，FAIL 计去重根因。17 条行证据、43 个申报用例、70 个消费端用例、四校验器与 `CODE_COUNT=0` 独立验证。14 个补充探针运行真实消费接口或可控故障，结果含已修正行为和失败反例。核验未执行产品构建、全量套件及 e2e。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R2: PASS 2 / FAIL 7
