SECOND_REVIEW_FULL: FAIL/5

# B06 M2 施工全量审核 r4

## 0 派单越界检查

派单越界检查：无

原单与续写单均只规定审核对象、取证、范围与输出。前次报告、T3 申报和既有裁定分别作为复核线索、候选说明和规则来源。两单用 `node tools/check-dispatch.mjs --strict` 分别核 `D:/tmp/b06-m2/dispatch-codex-r4.md` 和 `D:/tmp/b06-m2/dispatch-codex-r4-continue.md`，各得 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0` 三项 PASS。终判按 `REVIEW.md` 的五类红线和不拦清单分级。

## 1 M2-1 逐行功能与证据

从 `02_现行规则原件_已修正/` 的 `G_CURRENT_EFFECTIVE_CLEAN.json`（G）和 `GM_F08.json`（F08）回读原文，与 `ledger/rules.jsonl`、`obligations-m2.md` 核对 **17/17 一致**。数字为原件数组的一起算索引。CSV 的 `id/loc/test/status/depends` 与 fill 的 `id/loc/ev/status/depends` 差异 0，48 个锚点均可读。表中同时列出接续实现行，便于从组件或声明锚点追到实际行为。

独立执行 `$ev=@(Import-Csv -Encoding UTF8 artifacts/B06/m2/rows-b06-m2.csv | ForEach-Object { $_.test -split '; ' } | Sort-Object -Unique); node --test --test-concurrency=4 --test-reporter=spec @ev`，**27 文件、48 PASS、0 FAIL、0 skip**。右列为该行覆盖文件的简称，共用用例只在总数中计一次。申报用例全绿，补充证据仍发现义务缺口。

| seq / ID / 原件 | 逐条核对与实现锚点 | 实跑文件 |
|---|---|---|
| 23 / G-CAND-28 / G 23 | `runner.js:56–69`、`repository.js:131` 保留失败和重试，无容量门。缓冲正式原图部分写入仍在清理边界外，见 R3。 | `23-no-disk-space-guard` |
| 30 / G-CAND-35 / G 30 | `platform/limits.js:11`、`transfer.js:20–62` 使用既有队列和站点通道，无用户带宽上限或手动暂停。 | `30-no-bandwidth-limit` |
| 54 / G-CAND-59 / G 54 | `writer.js:70–88,142–150` 保留取件字节；无 JSON/TXT 旁侧元数据，D019 的 `.rot` 另有权威。 | `54-no-sidecar-metadata` |
| 61 / G-CAND-66 / G 61 | `service.js:201–238` 和 `download-actions.js:11–29` 无保存前容量风险提示。失败继续经队列处理，部分写入残留见 R3。 | `61-no-disk-warning` |
| 71 / G-CAND-77 / G 71 | `card-resolver.js:82–130` 与 `priority.pick` 承接 P→Y→D，临时失败留待优先源恢复。`PreviewDialog.vue:153` 接下载菜单，模板无实际预览来源投影。旧重试仍能删除合法等待行，见 R7。 | `71-source-priority-no-preview-fallback-state`、`r1-r7-fixes` |
| 73 / G-CAND-79 / G 73 | `CardActions.vue:28` 的菜单只给档位，`DownloadPanel.vue:19–24` 显示实际任务字节，实得尺寸在 `size-admission.js`。 | `73-no-estimated-size-display` |
| 83 / G-CAND-89 / G 83 | `panel.js:29–42`、`DownloadPanel.vue:19–24` 投影任务状态和实际进度，无 ETA 或倒计时。503 正文已不计入进度。 | `83-no-eta-countdown` |
| 87 / G-CAND-93 / G 87 | `CardActions.vue:28` 是同一操作区的菜单锚点，定位需接着回读同组件的 reveal 点击与 `WaterfallPage.vue` 的 reveal 路由。`library/routes.js:63` 提供原图重下。无内部壁纸复制。 | `87-no-wallpaper-copy` |
| 89 / G-CAND-95 / G 89 | `source-selection.js:35` 以 32 MiB 触发同作品、同源、同尺寸小版；否则可流式落原字节。`panel.js:13` 到 `DownloadPanel.vue:24` 投影可能有损。缓冲原图暂存缺口见 R3。 | `89-large-static-32mib-lossy-notice`、`1066-static-version-selection` |
| 708 / GM-022 / F08 1 | `DownloadTierMenu.vue:30` 的档位来自共享常量，选择事件经 `WaterfallPage.vue:368` 或 `PreviewDialog.vue:153`，汇入 `download-actions.js:11`、`download/routes.js:8` 和 `service.js:201`。未操作时无下载 POST。已接受点击的等待事务见 R7。 | `708-explicit-click-only`、`708-card-payload`、`708-frontend-download-wiring`、`r1-r7-fixes` |
| 717 / GM-077 / F08 10 | `TopBar.vue:148`→`store.js:106`→`App.vue:39`→`DownloadPanel.vue:6`。`panel.js:29–42` 投影运行、等待和失败，有失败重试。等待意图仍可能丢失，见 R7。 | `717-panel-progress`、`717-download-panel-ui`、`r1-r7-fixes` |
| 718 / GM-078 / F08 11 | `panel.js:34–36` 按 `run_epoch` 收当次完成项，`DownloadPanel.vue:33` 展开。管理历史仍由 `read-model.js:15–16` 读取持久记录。 | `718-completed-history`、`718-733-739-panel-history-ui` |
| 724 / GM-202 / F08 17 | `download/routes.js:19` 的面板 GET 由 `App.vue:39` 唯一挂载的 `DownloadPanel.vue:6` 消费，外壳沿用日志模态。 | `724-single-progress-panel`、`724-single-progress-panel-ui` |
| 732 / GM-284 / F08 25 | `stream.js:24`→`stream-wiring.js:14`→`download-events.js:9`→`WaterfallPage.vue:192`，面板订阅同一流。正常后台进度可查，一次状态查询失败压掉成功卡片状态见 R1。 | `732-background-progress`、`732-background-progress-stream` |
| 733 / GM-285 / F08 26 | `panel.js:29–42` 和 `DownloadPanel.vue:19,33` 投影运行、失败和本次历史，完成投影没有删文件副作用。等待行/暂存退场边界见 R7/R3。 | `733-panel-history-visible`、`718-733-739-panel-history-ui` |
| 738 / GM-317 / F08 31 | `presence.js:35` 核缺失；`library/routes.js:63`、`redownload.js:4`、`writer.js:30` 正式重下。`WaterfallPage.vue:373` 保留加载页与筛选节奏；已保存状态仍可被一次失败查询挡掉，见 R1。 | `738-deleted-redownload`、`588-redownload-triggers`、`738-redownload-tier-angle-rot`、`r1-r7-fixes` |
| 739 / GM-318 / F08 32 | `panel.js:34–36`、`DownloadPanel.vue:33` 只展示本次完成，重启不清原图或持久历史；`runner.js:79–82` 恢复未完成任务。合法等待超出正常历史投影，独立坏例见 R7。 | `739-session-history`、`718-733-739-panel-history-ui` |

## 2 M2-2 候选相对基线

按 `D:/tmp/b06-m2/baseline.json` 的 848 个条目逐文件 SHA-256 对账。实际 `src/tests` 新增 29、修改 **54**、删除 1。计入修改的 `fill.json` 和新增的 M2 CSV/快照后为 **新增 31、修改 55、删除 1**；再计入五份原件摘录/交付 Markdown，新增合计 36。`fill.json` 是修改，M1 CSV 同字节，`src/server/download/admission.js` 是唯一删除，r3 的三件错误分类已修正。

T3 §4 的修改清单少列 `tests/integration/download/726-card-content-key.test.js`，其 53/54 计数各少 1。§2 的 R4 落点已经披露该路径，整份施工申报覆盖实际改动集合。新增、删除和其余修改逐名匹配。实跑 `node D:/tmp/b05-fp.cjs` 为 `FILE=874 BYTES=61266 SHA=ae22a4e43b241b07f85688d77e5fe4b6cbac9c9255a340c100dca3bee0d48afd`，与 T3 候选指纹相同。R8 的文件清单计数差异记 WARNING，见 §8。

## 3 M2-3 上轮根因与消费端

原样执行 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r3.test.mjs D:/tmp/b06-m2/domain-r3.test.mjs`，14 PASS、4 FAIL、exit 1。四个失败均为断言旧缺陷的用例：同版本旧状态未覆回，`.rot.part` 数量 1→0，旧重试后的档位/角度维持 4/180，503 正文进度为空。另原样执行 `node D:/tmp/b06-m2/cleanup-r3.mjs`，exit 13，旧脚本在等待未处理拒绝时退出。这只表明旧观察条件未触发；以下正向探针另查状态与定时器。原探针均未改。

消费端另跑 **27 文件、103 PASS、0 FAIL、0 skip**。用 `node --test --test-concurrency=4 --test-reporter=spec` 加下列文件（扩展名均为 `.test.js`）。

- `tests/unit/web/1041-stream-wiring`，`tests/unit/platform/m7-negatives`，`tests/unit/waterfall/{preview-model,rotation-model,701-rotation-boundary,684-recovery-entry}`。
- `tests/unit/download/{708-download-boundaries,708-platform-identity,1030-site-naming,717-task-status-authority,1066-streaming-transfer,1066-stream-truncated-admission,1066-absent-session-stop-at-source}`。
- `tests/integration/download/{1066-temporary-source-wait,1066-empty-response-not-delisted,736-download-state,736-per-card-status,736-deleted-preview-premise,736-tagged-y-name-rescan,719-stream-abort-no-commit,726-card-content-key}`，`tests/integration/preview/hd-fetch`，`tests/integration/server/db`，`tests/integration/library/routes`，`tests/integration/waterfall/{684-baseline-entry-points,684-cold-start-baseline,684-shared-cursor-broadcast}`。

`node --test --test-reporter=spec D:/tmp/b06-m2/ui-r4.test.mjs D:/tmp/b06-m2/domain-r4.test.mjs` 得 **13 PASS、0 FAIL**。探针 PASS 表示断言的行为已观测，包含特意断言仍存在的问题。`TEMP/TMP/TMPDIR` 均指向 `D:/tmp/b06-m2`。UI 以真实 Vue 组件渲染和回环 HTTP 取证，操纵的是响应交付次序。域探针使用迁移后的 SQLite、实际服务/仓储与临时库，只有网络结果、定时器触发时点和磁盘错误受控。

| 上轮根因 | 独立复核与现状 |
|---|---|
| R1 卡片状态先后 | `SAME_VERSION_RETAINS version 1 1 downloaded`，两次成功查询互换返回时迟到旧值不覆回。翻页 `count:42 => count:42`，严格筛选重下后 `after_visible_count=1`，两页后台更新 `refresh_posts 0`。但较新的失败查询仍可作废在途成功查询，`LATEST_REQUEST_FAILED captured_200=downloaded later_http=503 card=not_downloaded requests=2`。部分闭合。 |
| R2 HTTP 错误正文进度 | 真实响应 `ERROR_BODY_PROGRESS http=503 []`，成功下载 `REAL_PROGRESS stream 4065/8130 buffered 4065/8130 progress_events 2`。失败正文计入进度的问题关闭。重复状态判断另见 §6。 |
| R3 文件清理和重试 | 边车部分写入 `sidecar_parts 0`，`CLEANUP_POSITIVE status=failed retry_timers=1 unhandled=0`。缓冲原图部分写入 `ORIGINAL_PARTIAL_WRITE final=false parts=1 bytes=2`，原图暂存退场仍缺口。 |
| R4 两端点回执 | `download/routes.js:11` 与 `library/routes.js:72` 消费同一 `result.accepted`，旧谓词复制和无等待仓储的伪成功路径已移除。真实接口 `LIBRARY_REDOWNLOAD_DEFERRED status=200 held=true then_task=1`，卡片正式保存及预览重复点击也经过真实 POST，后者回 `local_complete`、新增任务 0。库路由在正常调用面仍新增死拒绝，见 §6 与 §8。 |
| R5 共享菜单/旋转（r3 已关闭） | `MENU_ORDER cover-DOM=4,3,2 preview-DOM=2,3,4`，两处与下载按钮的距离顺序一致。`ROTATE_GLYPH cover_frozen_svg=true preview_frozen_svg=true`，`ROT_FRESH_CARD sidecar 90 fresh_runtime_angle 90`。 |
| R6 订阅登记 | 生产订阅、注销和广播与快照一致。同一帧驱动面板和卡片，`PANEL_RECONNECT_GETS 1`。通过 `TopBarActions` 真实按钮开面板、面板关闭按钮清开合，运行/历史及有损投影实测 `PANEL_NEWER running 0 history 1 lossy true`。登记关闭。 |
| R7 合法等待 | 连续保有等待行时，旧重试已不能覆写 4/180。行删除再建立后旧 400 仍能删除新意图，`WAITING_ROW_REUSE … old_revision=1 new_revision=1 … row_after=null tasks=0`。两次点击相反完成时还出现 `OLDER_CLICK newer_click=4/180 final_file=画师甲/2/yande.re 224.jpg angle=90`。部分闭合。 |
| R8 文件申报 | 上轮两件账目被错列删除的问题关闭。按基线核算的 §4 修改名单仍少 `726-card-content-key.test.js`，判定见 §2、§8。 |

追加运行 `node --test --test-reporter=spec` 加 `tests/integration/download/{1066-response-bound-version-race,1066-pixiv-unknown-size,719-removal-terminates}.test.js` 和 `tests/unit/download/{712-no-batch-download,712-single-batch-gate}.test.js`，**7 PASS、0 FAIL**。独立的 R1 已删除卡片探针、R3 成功重试后残留探针各 1 PASS，输出见 §8。

## 4 M2-4 模块化与文件体积

按基线圈出 44 个在场新增或改动的源码模块，另核唯一删除的 `download/admission.js`。用 `tools/export-contract.mjs` 的 import/exports 索引找入口，再回源文件和调用方判定。跨域新增联动使用具名工厂、方法、DTO 或事件，例如 download 调平台的 HTTP 和优先序接口，waterfall 经组合根传入 `readRotationAngle`，库域通过 `download.redownload` 调下载，前端从 store 的函数面取开合并经事件模块订阅。未发现新增相反依赖或跨模块写入内部字段。等待重试控制字段穿过对外入参的问题见 §6。

`node tools/export-contract.mjs --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739 --out D:/tmp/b06-m2/contract-r4.json` 得 `modules=316 seq=83/17 missing=0 state=5`。与交付快照逐字节相同，SHA-256 `cf800612df06faeb7b15c953974a1885c1ea3f948d4b309f514d08f71c96f3cf`。对比基线变化集合审查类定义，零新增 `extends`。用 `.git/hooks/pre-commit` 的后缀和 20000 B 上限扫描 `src/tests`，`CODE_COUNT=0`，`WaterfallPage.vue=19631 B`，`server/main.js=19907 B`。

五处登记回读：`server/main.js:53` 是既有组合根槽和平台客户端缓存，下载工厂消费已装配的接口。`artist-focus.js:4` 是既有画师聚焦订阅，写为 ArtistPanel 的订阅/销毁，读为 `requestArtistFocus`。`tag-cn.js:8` 由 `ensureTags` 写、`translate` 读。`rotation-model.js:15–35` 仍由 `rotate90/resetAngle` 写、由上述函数与 `rotationOf` 读，卡片、详情及提交只走具名函数。新增 `download-events.js:2,5–11` 的 Set 由 `onDownloadChanged` 及其退订闭包写、由 `publishDownloadEvent` 读。生产发布方是 `web/main.js` 注入的 `stream-wiring.js`，订阅者为面板和瀑布流，均按销毁注销。面板开合在豁免 `store.js`，写方 TopBar/App，读方 App。进度表、等待定时器 Set、状态同步序号、面板请求序号分别属于工厂或组件实例；`http-get.js:24` 的既有 Agent 缓存本轮读写未改。未新增未登记模块级可变状态。

逐模块按“移走该问题，哪些输出一起失效”核对。右列给出实际消费端或生产边界。

| 模块 | 该问题移走后共同失效的输出与调用方 |
|---|---|
| `server/artist-panel/stream.js` | 移走共享 SSE，服务端订阅、历史事件类型、下载事件与关闭清理均失效；`main.js` 和订阅路由消费。同一通道可承载多个事件。 |
| `server/main.js` | 移走进程组合根，路由、启动、下载发布和图库角度注入共同失效；CLI 入口运行。 |
| `server/wiring/download-domain.js` | 移走下载生产接线，main 失去带现有站点标头的下载域，域本身仍可用工厂组装。 |
| `server/download/domain.js` | 移走下载域装配，主入口失去启动、准入、库重下、按画师撤销、面板及历史的装配出口；各职责仍由被装配模块承担。 |
| `server/download/card-resolver.js` | 移走正式来源解析，service 失去作品来源全序、临时等待信号和取件候选。 |
| `server/download/deferred-request.js` | 移走合法等待的生命周期，service 失去保留和释放，domain 失去启动续跑；已建单执行仍在 runner。请求世代协作缺口见 R7。 |
| `server/download/panel.js` | 移走面板投影，read-model 的运行、失败、等待、历史和计数一并失效。 |
| `server/download/read-model.js` | 移走下载读面，domain 向路由提供的面板与管理历史一并失效，写请求仍可运行。 |
| `server/download/repository.js` | 移走下载生命周期持久化，service/runner/read-model/deferred 同时失去建单、等待、状态转换及任务历史的读取；等待与建单的身份交接见 R7。 |
| `server/download/routes.js` | 移走下载 HTTP 挂载，应用失去显式请求、面板与管理历史入口；回执接受规则由域给出。 |
| `server/download/runner.js` | 移走执行循环，worker 失去 start/wake、并行执行、转态、失败重排和进度退场。 |
| `server/download/service.js` | 移走下载准入和交接，POST、库重下、定时重试同时失去 `requestCard`；队列执行及读面仍独立。 |
| `server/download/transfer.js` | 移走原图取件，worker 失去缓冲字节、可提交对象与当前响应进度。 |
| `server/download/worker.js` | 移走执行装配，domain 失去 runner 与尺寸验收、写盘、入库、进度清理的组合；准入不受影响。 |
| `server/download/writer.js` | 移走原图正式保存，worker 与 domain 分别失去缓冲/流式保存，以及同一保存动作的边车和文件元信息；暂存范围见 R3。 |
| `server/download/progress.js` | 移走在途字节状态，transfer 失去上报，read-model 失去字节读面，runner 失去退场清空，不影响落盘。 |
| `server/db/migrations/028_download_task_angle.sql` | 移走任务角度列，仓储与执行器失去可恢复的下载角度。 |
| `server/db/migrations/029_download_deferred.sql` | 移走等待持久表，仓储失去待恢复的卡片、档位、角度与世代，见 R7。 |
| `server/library/rotations.js` | 移走图库边车读取，main 注入到 waterfall 的冷读角度失效。 |
| `server/library/routes.js` | 移走管理库挂载，应用失去库服务和路径、扫描、修复、重下 HTTP 出口。重下回执只适配同域提供的业务结果。 |
| `server/platform/http-get.js` | 移走公共 HTTP 通道，适配器、预览、下载失去统一代理/传输及正文交付；进度资格统一性见 §6。 |
| `server/waterfall/domain.js` | 移走瀑布流装配，main/路由失去卡片、日期、补回、浏览文档构造输出；库角度经注入。 |
| `server/waterfall/repository.js` | 移走已发布卡片读事实，domain 失去文件归属、角度、预览来源和定位的相应输出；本地状态复用 `selectCardFile`。 |
| `server/waterfall/routes.js` | 移走瀑布流 HTTP 适配，前端失去浏览、分页、定位、下载状态等读出口。 |
| `shared/download-tiers.js` | 移走档位集合，service 的准入与封面、详情共用菜单失去同一组值。 |
| `web/App.vue` | 移走页面外壳，main 失去路由内容、顶栏及模态宿主。 |
| `web/main.js` | 移走浏览器组装，App、主题和 SSE 注册一并失效。 |
| `web/shell/TopBar.vue` | 移走顶栏宿主，App 的快捷入口、按钮意图和顶栏交互一并失效。 |
| `web/shell/store.js` | 移走 UI 外壳状态，App、TopBar 与瀑布流的开合和外壳偏好失去共同读写面；下载事件另经具名订阅。 |
| `web/shell/download-events.js` | 移走下载通知，main 失去分发、瀑布流和面板失去订阅；开合仍独立。 |
| `web/shell/stream-wiring.js` | 移走 EventSource 分发接线，main 失去各处理函数和重连同步。 |
| `web/waterfall/CardActions.vue` | 移走封面操作区，WaterfallCard 失去悬停动作、旋转和下载选择信号。 |
| `web/waterfall/PreviewDialog.vue` | 移走详情会话，Page 失去预览内容、方向/缩放控制和详情下载回执。 |
| `web/waterfall/PreviewToolbar.vue` | 移走详情工具条，PreviewDialog 同时失去工具条显示和操作信号。 |
| `web/waterfall/WaterfallCard.vue` | 移走单卡呈现，Masonry 失去封面、角标和卡片意图转发。 |
| `web/waterfall/WaterfallMasonry.vue` | 移走多列布局，Page 失去可见窗、列宽、卡实例和布局中的事件透传。 |
| `web/waterfall/WaterfallPage.vue` | 移走当前浏览会话，App 失去分页、卡片状态合入及卡片/详情事件宿主；状态查询已下沉。 |
| `web/waterfall/rotation-model.js` | 移走会话角度，Masonry/封面和详情失去显示角度，两处下载命令失去同一角度输入。 |
| `web/waterfall/DownloadPanel.vue` | 移走面板视图，App 失去运行进度、失败/等待、有损提示和可展开本次历史。 |
| `web/waterfall/DownloadTierMenu.vue` | 移走档位选择控件，封面与详情同时失去 hover 菜单和选档事件。 |
| `web/waterfall/RotateIcon.vue` | 移走旋转图形，两处操作按钮失去与冻结件一致的图标。 |
| `web/waterfall/download-actions.js` | 移走显式点击提交，封面与详情都失去 POST 与回执提示，状态查询仍独立。 |
| `web/waterfall/download-panel-api.js` | 移走面板取数，DownloadPanel 失去 GET 读取。 |
| `web/waterfall/download-states-api.js` | 移走已加载卡片状态同步，Page 失去查询、响应提交和角度合入；裸查询无外部消费者，见 §6。 |

## 5 M2-5 权威实现

| 规则 | 权威实现与联动 |
|---|---|
| 显式下载请求 | 封面、详情汇入 `submitDownload`，由 `service.requestCard` 解析、准入、去重和建单。admission 退役且无引用。批量拒绝由通用下载入口消费；同一判据在库路由接上不可到达的拒绝分支，详 R4。等待和新点击的先后没有完整提交权威，详 R7。 |
| 面板投影与下载进度 | `progress.js` 是运行字节表，`buildPanel` 是唯一面板读模型，模态消费同一 GET。历史按 `run_epoch` 筛选，管理历史仍走持久表。成功输入边界仍有二次校验，详 §6。 |
| 卡片角标 | `selectCardFile` 与 `downloadStateOf` 是本地文件状态来源；`statusBadge` 以同一字段投影角标，`cardInstanceKey` 对齐页身份。并发状态查询仍缺“最新成功状态”的提交语义，详 R1。 |
| 正式选源与 32 MiB | 站源顺序由 `priority.pick` 提供；`card-resolver.js` 依平台故障分类决定等待或下一个有效源，`source-selection.js` 决定同源小版或原图，预览回退继续独立。临时等待的持久世代未贯穿交接，详 R7。 |
| 库重下 | `presence.verifyPresence` 判缺失，库端点经 `createRedownload` 使用瀑布流卡片读取、调用原下载服务。瀑布流缺失卡片仍经同一显式点击发请求。重下成功与原下载共享写入、历史、事件和角标。 |
| 流订阅 | `main.js` 服务侧发布到既有 `createEventStream`，浏览侧单个 EventSource 经 `createStreamHandlers` 和 `download-events.js` 通知两个视图，重连以同一订阅补取。开合状态由 store 单独持有。 |
| D019 档位与角度 | `download-tiers.js` 与 `DownloadTierMenu.vue` 统一菜单，两处消费同一旋转 SVG。会话角度从 `rotationOf` 读，正式落盘的两条路径同走 `commitPair`，冷读经 `readRotationAngle`。原图部分暂存失败覆盖不完整，详 R3。 |

## 6 M2-6 公开面与分支

- **前端边界。** `submitDownload` 由卡片和详情消费，`fetchDownloadPanel` 由面板消费，`createDownloadStateSync` 由瀑布流消费。状态查询模块的 `fetchDownloadStates` 只有同文件调用，生产端和测试均无导入，R9。菜单的 `direction/buttonClass` 分别由两个宿主传入，`select` 真实驱动 POST。组件的 testid 用于定位实际渲染节点。面板开合、订阅与撤销均有独立运行消费者。
- **领域和路由边界。** 出网、时间、调度、仓储、写盘和状态发布由生产入口装配。库重下从文件记录匹配单一卡片，成功和暂缓回执有实跑证据。库路由的 `!result.accepted` 拒绝只有夹具构造的批量回执能进入，R4。调度内部的 `retryRevision` 进入同一 `requestCard` 入参，仓储校验它时当前等待表状态已可能重建，归 R7。
- **读模型和事件。** `progress.of/report/clear` 对应读模型、取件、执行退场。面板的任务 ID、工作 ID、页码、失败次数、实时字节、可能有损、文件相对路径和计数，都在模板或方法中有读者。动态 `download-changed` 键由 `main.js` 注册的 EventSource 读取。待源任务的对象已移除上轮固定假字段，`listDeferred()` 已直接接真实仓储。
- **拒绝与夹具。** 文件越界、真实 HTTP 错误、实际尺寸/字节不合格、未知来源和通用下载端点的批量拒绝都有对应输入。有些单元夹具只提供适配器或网络输入，独立复核补跑真实请求、库历史和站点命名。R4 的库路由夹具是例外，构造了生产重下合同不会返回的 `accepted:false`。另外，原版传输有无法成立的二次条件候选。现有 Node 与项目安装的 undici 的 `Response.ok` 均已表达 2xx，`http-get.js:75` 的显式范围是同一条件的冗余操作数。`transfer.js:36–38` 对成功返回的流式状态再作检查；生产 `httpStream` 先拒绝非 2xx。R2 的错误进度行为已闭合，这两处记 WARNING，不再按新的故障根因计数。

独立四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1365`。最后一项另报 `ZERO_READER 0 / TEST_ONLY 94 / 通过 1271`。其中 `buildPanel.badge` 和 `createStreamHandlers.download-changed` 均通过 §3 的 Vue 与 SSE 消费复核。死导出 R9 来自模块级 import 核对。

## 7 M2-7 样式与负向验收

回读冻结件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:63,64,66,8366–8372,9645–9656`。封面沿 `CardActions.vue:78–93` 的 `.posts-image-actions` 遮罩色和圆角变量，预览 `PreviewToolbar.vue:126–141` 沿 `.img-detail-toolbar` 及自身已有变量。两处使用 `DownloadTierMenu.vue:5–24,61–99` 的同一控件，绝对定位外包层用 padding 跨按钮与选项间距。实际组件渲染和 hover 事件给出封面 `4,3,2`、详情 `2,3,4` 的 DOM 顺序，按各自展开方向、距按钮顺序均为 `2,3,4`。两个宿主复用同一旋转图形，输出 `ROTATE_GLYPH cover_frozen_svg=true preview_frozen_svg=true`。

面板 `DownloadPanel.vue:73–82,129–152` 与既有 `dashboard/LogsModal.vue:47–59,135–164` 复用主题、紧凑间距、圆角、叠层 20、遮罩 0.35 与 `min(90vw, 40em)`。单一下载面板无第二套进度控件，运行态显示实际字节，完成态折叠为当次历史。视觉核验覆盖冻结样式、Vue VNode 与实际处理函数，浏览器像素和实鼠标轨迹受本轮派单运行范围限制。

独立复跑负向组，命令为 `$f=@(Get-ChildItem tests/unit/download -File | Where-Object {$_.Name -match '^(23|30|54|61|71|73|83|87)-'} | ForEach-Object FullName); node --test --test-reporter=spec @f`，**10 PASS、0 FAIL**。下表标明静态缺席断言和动态取证各自覆盖的面。

| seq | 缺席及保留行为 |
|---|---|
| 23 | `23-no-disk-space-guard` 2/2。无独立容量预检。真实队列探针确认 ENOSPC 后仍可转态和重试，原图暂存清理另见 R3。 |
| 30 | `30-no-bandwidth-limit` 1/1。偏好、平台配置、设置面与实际路由表均无用户带宽阈值、手动暂停入口；已有站点通道仍被使用。 |
| 54 | `54-no-sidecar-metadata` 1/1。测试实际下载后比较原图字节和目录，无 JSON/TXT 旁侧文件。D019 的 `.rot` 按另行裁定落盘。 |
| 61 | `61-no-disk-warning` 1/1。命令、服务及路由未声明保存前容量提醒。动态 ENOSPC 是进入队列后的失败处理。 |
| 73 | `73-no-estimated-size-display` 1/1，检查卡片、预览工具条及下载面板。真实渲染的预下载选项只含档位，面板字节来自运行中任务。 |
| 83 | `83-no-eta-countdown` 1/1。公开面板投影、既有抓取和下载组件无 ETA 或倒计时，仍显示进度与任务状态。 |
| 87 | `87-no-wallpaper-copy` 1/1，检查点击入口、下载域和库域。保留的定位链为 `CardActions.vue:14`→`WaterfallCard.vue:17`→Masonry→`WaterfallPage.vue:345–347`。 |
| 71 | `71-source-priority-no-preview-fallback-state` 2/2。真实 VNode 消费了回退预览字节，`PREVIEW_ABSENCE get=/api/preview/hd/23 blob=true work_source=P 501 actual_source_status=false`。作品来源字段仍正常展示，实际取件源和回退专门状态不出现在界面。 |

## 8 M2-8 根因归并

### R1 · FAIL · 重下状态的提交只认最近发起的请求，导致最近一次成功事实无法送达角标

- **类别及范围** `REVIEW.md` §1.1/§1.2。直接影响 738 的“正式保存成功，立即更新为已下载”，联动 732/736 的后台通知与原地状态投影。
- **运行路径** `WaterfallPage.vue:192,373–380` 接收下载事件。`download-states-api.js:23–28` 在发请求前递增序号，新响应失败时 `:12` 返回空值。此前已读到 `downloaded` 的同版本响应抵达时也因序号失去更新资格。分页和两个成功响应防倒序已有正向证据。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r4-redownload-state.test.mjs` → `REDOWNLOAD_STATE_DROPPED captured_200=downloaded later_http=503 card=deleted requests=2`。同一个页面消费真实瀑布流状态路由、SQLite 和 SSE，控制后一次 HTTP 失败和成功响应晚到，未切换视图。卡片初态取自真实缺失记录。
- **删除自检** 去掉全部顺序判断会恢复 r3 的成功响应倒序覆盖。只取消失败请求淘汰已在途成功事实的资格，并保留已应用事实的防倒序和浏览版本门，才直接对应这个坏例。

### R3 · FAIL · 原图暂存失败未纳入文件退场边界

- **类别及范围** `REVIEW.md` §1.5。影响 23/61 的磁盘故障处理，联动 89/717 的正式原图执行和自动重试。
- **运行路径** `writer.js:74–83` 在清理块之前进行缓冲原图写入，部分写入后 ENOSPC 直接跳出。`runner.js:51,56–69` 正常记录失败并重试，但缓冲路径没有可回收该临时文件的 `staged` 对象。下一次正式写入使用另一个临时路径。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r4.test.mjs D:/tmp/b06-m2/buffered-retry-r4.test.mjs`。直接写件输出 `ORIGINAL_PARTIAL_WRITE final=false parts=1 bytes=2`；真实队列、SQLite、图库写入及边车输出 `BUFFERED_RETRY_PART first=failed retry=completed final=true residual_bytes=2 rot=90`。用两字节制造真实部分文件，避免占满审核机器。
- **删除自检** 移除重试会丢任务恢复且残留仍在。临时文件实际写入及其失败清理都归正式写件边界。r3 的边车部分写入和清理拒绝阻断队列问题已经关闭。

### R4 · FAIL · 通用下载的批量拒绝被挂在只接收已解析单卡的库重下路径

- **类别及范围** `REVIEW.md` §1.4 的不可达校验和夹具伪分支。708、738 的回执合同。
- **运行路径** `library/routes.js:64–73` 从图库记录构造参数，经 `redownload.js:4–8` 只传 `workId/pageKey` 给 `requestCard`。沿 `service.js:175–195,201–247` 与 `deferred-request.js:36–45` 核对，唯一正常返回 `accepted:false` 的是 `service.js:203` 的 `Array.isArray(card.items)`，而库路由无法生成 `items`。原件缺失保留、匹配不到 404、准入异常仍各走现有路径。
- **复现** `rg -n 'accepted:\s*false|return requestCard\(|if \(!result.accepted\)' src/server/download/service.js src/server/download/redownload.js src/server/download/routes.js src/server/library/routes.js` 定位唯一拒绝来源和两处消费者。实跑 `node --test --test-reporter=spec --test-name-pattern R4 tests/unit/download/r1-r7-fixes.test.js` 得 1 PASS，回读 `:278–289` 证实库分支只由直接伪造的批量拒绝触发。独立真实库路径输出 `LIBRARY_REDOWNLOAD_DEFERRED status=200 held=true then_task=1`。
- **删除自检** 按生产返回枚举移除库路由的这条拒绝及伪造它的断言，真实库重下、找不到和准入异常路径保持；`download/routes.js` 仍需要处理通用请求的真实批量拒绝。该自检为调用链推导。

### R7 · FAIL · 同一卡片的等待意图缺少跨异步解析和行重建的提交身份

- **类别及范围** `REVIEW.md` §1.1/§1.5。71、708、717、733、738、739 的合法等待与恢复，及 D019 档位和角度。
- **运行路径** `WaterfallPage.vue:368–370` 的多次显式点击可各自发请求。`service.js:212–220` 异步解析后进入 `deferred-request.js:36–45`，显式点击按响应完成顺序 upsert。另据 `repository.js:186–203`，等待行重建时 revision 复位为 1，致使 `service.js:237–244` 和 `deferred-request.js:31–35` 的旧 400 释放能删除新等待行。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r4.test.mjs` → `OLDER_CLICK newer_click=4/180 final_file=画师甲/2/yande.re 224.jpg angle=90`，以及 `WAITING_ROW_REUSE old_revision=1 new_revision=1 accepted_tier=4 accepted_angle=180 row_after=null tasks=0`。真实 SQLite 和下载路由，控制普通两次点击的来源响应先后，或同一等待回合和新点击交叠。没有跨图、跨版本、路径别名或多进程假设。
- **删除自检** 修掉复用 revision 只会消除旧删除，响应倒序覆盖仍在。移除等待机制会丢掉合法暂缓。两个反例共同要求同一等待意图的写入、释放及入队依据同一先后事实。

### R9 · FAIL · 裸状态读取在同步工厂接管后仍保留无调用方的公开入口

- **类别及范围** `REVIEW.md` §1.4。732/738 状态读取接口，最高要求 4。
- **局部调用面** `download-states-api.js:4` 仍导出裸查询，唯一调用在本文件 `:27`。实跑 `node --input-type=module -e "console.log('DOWNLOAD_STATE_EXPORTS='+Object.keys(await import('./src/web/waterfall/download-states-api.js')).join(','))"` → `DOWNLOAD_STATE_EXPORTS=createDownloadStateSync,fetchDownloadStates`。`rg -n 'fetchDownloadStates|createDownloadStateSync' src tests` 显示外部只导入工厂（`WaterfallPage.vue:90,186` 与 `r1-r7-fixes.test.js:18,136`）。
- **删除自检** 只去掉 `:4` 的 `export`，同文件查询和状态合入仍有调用。这条判定独立于 R1 的响应顺序。

### WARNING 与结论

- **R8 · WARNING**。T3 `report-b06-m2-fix-t3.md:27` 已披露 `726-card-content-key.test.js`，`:55` 的精确名单遗漏，修改数相应少 1。基线和当前 SHA-256 分别为 `a5df89bb1f1f20ff90f071fa9543c4c9e0c856952dfb9902907a259c1c45a7af`、`4e2206220a4aa25b732abf46ff0398db95de5f607ad816021d17c93c89f2a45b`。§2 的披露、17 行核验和实际候选指纹均可对账，按续写单的五类红线放行此记录差异。
- **R2 的行为缺陷、R6 的登记缺陷关闭，R5 的菜单复核通过。** R2 冗余状态条件记 §6 WARNING。R1、R3、R7 同类根因从 r2、r3 至 r4 连续未闭合，达到 `REVIEW.md` §4 的三轮熔断线。
- **必审项计数**。M2-2、M2-4、M2-7、M2-8 通过。M2-1、M2-3、M2-5、M2-6 有已证阻断。首行和末行 FAIL 均计去重后的 5 个根因，末行 PASS 计通过的 4 个必审项。已核 17 条，申报用例运行 48 PASS，消费端两批运行分别为 103 PASS 和 7 PASS，定向探针结果见 §3、§7、§8。构建、全量产品测试、e2e 和 Playwright 依派单未运行。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R4: PASS 4 / FAIL 5
