SECOND_REVIEW_FULL: FAIL/7

# B06 M2 施工全量审核 r3

## 0 派单越界检查

派单越界检查：无

第 2 节规定审核取证及判定阈值。上轮报告和施工申报用于证据回读，未用来指定施工或预下结论。17 个 seq、B06、唯一可写报告与范围块相符。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m2/dispatch-codex-r3.md` 输出 `five-lines=11`、`scope BATCH=B06 … MUTATE=1 条`、`method-words=0` 三项 PASS。

## 1 M2-1 逐行功能与证据

按原件 JSON 数组项逐条回读，与 `ledger/rules.jsonl` record、`obligations-m2.md` 原文和当前 ID 对照，17/17 一致。CSV 的 `id/loc/test/status/depends` 与 fill 的 `id/loc/ev/status/depends` 差异 0。48 个位置均可回读，落点邻行及非实现行在对应条目标明。`$ev=@(Import-Csv -Encoding UTF8 artifacts/B06/m2/rows-b06-m2.csv | ForEach-Object { $_.test -split '; ' } | Sort-Object -Unique); node --test --test-concurrency=4 --test-reporter=spec @ev` 独立跑 27 个文件，**43 PASS、0 FAIL、0 skip**。G 为 `G_CURRENT_EFFECTIVE_CLEAN.json`，F08 为 `GM_F08.json`，数字是数组从 1 起算的索引。

| seq / 原件 | 条文与实际落点 | 独立申报证据 |
|---|---|---|
| 23 G-CAND-28 / G 23 | `runner.js:52–61` 与 `repository.js:131` 保留失败重试。无新剩余容量闸；清理异常本身可绕过失败登记，详 R3。 | `23-no-disk-space-guard` 2/2，正常 ENOSPC 回退。 |
| 30 G-CAND-35 / G 30 | `platform/limits.js:11`、`transfer.js:20–35,52–62` 走已有通道，无用户带宽阈值和暂停。账面 `transfer.js:19` 是签名结束。 | `30-no-bandwidth-limit` 1/1。 |
| 54 G-CAND-59 / G 54 | 正式原图实写 `writer.js:53–70,125–133`；JSON/TXT 边车仍缺席，`.rot` 属 D019。账面 `writer.js:29` 是 catch 结束括号，实际提交锚点为 `:21–40`。 | `54-no-sidecar-metadata` 1/1，原图字节及目录清单一致。 |
| 61 G-CAND-66 / G 61 | `service.js:202` 与 `download-actions.js:11` 无保存前容量风险提醒，合法失败由下载任务机制处理。 | `61-no-disk-warning` 1/1。 |
| 71 G-CAND-77 / G 71 | `card-resolver.js:82–130` 按 P→Y→D 的正式来源全序，临时失败保留等待意图，`PreviewDialog.vue:153` 没显示实际预览来源。可见的等待和 503 恢复有效，重试覆盖后一点击见 R7。 | `71-source-priority-no-preview-fallback-state` 2/2，加共享 `r1-r7-fixes` 4/4。 |
| 73 G-CAND-79 / G 73 | `CardActions.vue:30` 用共享档位，`DownloadPanel.vue:6,23` 只显示已发任务字节，无下载前预计大小、像素；`size-admission.js` 验实得尺寸。 | `73-no-estimated-size-display` 1/1。 |
| 83 G-CAND-89 / G 83 | `panel.js:34` 和 `DownloadPanel.vue:19–24` 无 ETA；正常缓冲、流式均有字节值，失败响应被当作原图进度见 R2。 | `83-no-eta-countdown` 1/1。 |
| 87 G-CAND-93 / G 87 | `CardActions.vue` 保留定位动作，`WaterfallPage.vue` 经 `/api/waterfall/reveal` 定位；`library/routes.js:63` 为原图重下，无壁纸复制。 | `87-no-wallpaper-copy` 1/1。 |
| 89 G-CAND-95 / G 89 | `source-selection.js:35` 保留 32MiB 触发、同尺寸小版及流式，`panel.js:13`→`DownloadPanel.vue:24` 投影有损提示，账面 `panel.js:12` 是相邻 attempts 字段。写入与清理反证见 R3。 | `89-large-static-32mib-lossy-notice`、`1066-static-version-selection` 共 5/5。 |
| 708 GM-022 / F08 1 | `DownloadTierMenu.vue:20,48–50` 由真实选择触发，卡片 `WaterfallPage.vue:368` 与预览 `PreviewDialog.vue:153` 共用 `download-actions.js:11`→`download/routes.js:8`→`service.js:202`，浏览不建下载任务。两入口共同判定和等待重复写入见 R4/R7。 | `708-explicit-click-only`、`708-card-payload`、`708-frontend-download-wiring` 共 8/8，加共享 `r1-r7-fixes`。 |
| 717 GM-077 / F08 10 | `TopBar.vue:148`→`store.js:106`→`App.vue:39`→`DownloadPanel.vue:6`，`panel.js:34–47` 出真实任务和等待角标，正常异常自动重试。清理锁住重试的反证见 R3。 | `717-panel-progress`、`717-download-panel-ui` 2/2，加共享 `r1-r7-fixes`。 |
| 718 GM-078 / F08 11 | `panel.js:39–41` 按 `run_epoch` 收本次完成，`DownloadPanel.vue:33` 可展开，重连补取不覆盖成旧数据。 | `718-completed-history`、`718-733-739-panel-history-ui` 共 2/2。 |
| 724 GM-202 / F08 17 | `download/routes.js:19` 的单一 GET 由 `App.vue:39` 唯一面板消费，沿同类日志模态视觉；正常字节进度有证据。 | `724-single-progress-panel`、`724-single-progress-panel-ui` 共 2/2。 |
| 732 GM-284 / F08 25 | `stream.js:24` → `stream-wiring.js:14` → `download-events.js:9` → `WaterfallPage.vue:192` 与面板。可在后台查询进度，同版本状态和错误正文的问题见 R1/R2。 | `732-background-progress`、`732-background-progress-stream` 2/2。 |
| 733 GM-285 / F08 26 | `panel.js:35–47` 与 `DownloadPanel.vue:19,33` 投影等待、运行、失败和本次完成，不删文件；真实补取后历史可见。清理失败可能残留运行态，见 R3。 | `733-panel-history-visible`、`718-733-739-panel-history-ui` 共 2/2。 |
| 738 GM-317 / F08 31 | `presence.js:35` 核实外部缺失；`library/routes.js:63`、`redownload.js:4`、`WaterfallPage.vue:192` 与 `writer.js:21` 构成库缺失、重下、写入、角标链。严格筛选和已加载页保留，迟到响应可逆转角标，见 R1。 | `738-deleted-redownload`、`588-redownload-triggers`、`738-redownload-tier-angle-rot` 共 6/6，加共享 `r1-r7-fixes`。 |
| 739 GM-318 / F08 32 | `panel.js:39–41`、`DownloadPanel.vue:33` 保持完成只在当次运行，持久历史/本地文件不随面板清除，待办行可在重启后读取。旧定时回合可以改写等待行，见 R7。 | `739-session-history`、`718-733-739-panel-history-ui` 共 2/2。 |

## 2 M2-2 候选相对基线

逐文件 SHA-256 比较 `D:/tmp/b06-m2/baseline.json` 的 848 个条目。`src/tests` 新增 29、修改 50、删除 1。逐名对照 T2 §4 的两个源码/测试名单，新增和修改无遗漏，源码唯一删除 `src/server/download/admission.js`。`node D:/tmp/b05-fp.cjs` 实跑 `FILE=874 BYTES=61266 SHA=009e884d6ed21ce7be754b8ebe80c29c1881f14fb6e11740e46ffdf5fc96fe09`，与申报候选指纹一致。

账目集合与 §4 的「删除 3」不符。`artifacts/B06/fill.json` 路径存在且字节已修改；`artifacts/B06/m1/rows-b06-all.csv` 路径存在且 SHA 与 M1 基线一致。M2 的 CSV、归属快照都是新增，连同四个 Markdown 取证/交付输入计入后，实际集合为 **新增 35、修改 51、删除 1**。M2-2 因明确的变更分类与申报数量错误不通过，工程指纹本身无漂移，见 §8 R8。

## 3 M2-3 上轮根因与消费端

原样运行 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r2.test.mjs D:/tmp/b06-m2/domain-r2.test.mjs`，**4 PASS、10 FAIL、exit 1**。其中四个 UI 用例仍从旧 `store` 取回调，图标探针查找直接子 SVG，流式错误注入还匹配旧 `.rot` 路径。其余反转证据包括等待数量 0→1、已有边车 90→90、buffered 记录 4065、库重下不再抛 400。原样结果保留，另建当前接口探针正向重跑。

独立消费端运行 **25 文件、94 PASS、0 FAIL、0 skip**。`node --test --test-concurrency=4 --test-reporter=spec` 后追加下列路径，扩展名均 `.test.js`。

- `tests/unit/web/1041-stream-wiring`，`tests/unit/platform/m7-negatives`，`tests/unit/waterfall/{preview-model,rotation-model,701-rotation-boundary,684-recovery-entry}`。
- `tests/unit/download/{708-download-boundaries,708-platform-identity,1030-site-naming,717-task-status-authority,1066-streaming-transfer,1066-stream-truncated-admission,1066-absent-session-stop-at-source}`。
- `tests/integration/download/{1066-temporary-source-wait,1066-empty-response-not-delisted,736-download-state,736-per-card-status,736-deleted-preview-premise,736-tagged-y-name-rescan,719-stream-abort-no-commit}`，`tests/integration/preview/hd-fetch`，`tests/integration/server/db`，`tests/integration/waterfall/{684-baseline-entry-points,684-cold-start-baseline,684-shared-cursor-broadcast}`。

当前探针 `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r3.test.mjs` 8 PASS、`node --test --test-reporter=spec D:/tmp/b06-m2/domain-r3.test.mjs` 10 PASS、`node D:/tmp/b06-m2/cleanup-r3.mjs` exit 0。临时 DB 和文件环境均指向 `D:/tmp/b06-m2`。UI 用真实 Vue VNode、SSE 帧、回环 HTTP 与控制响应交付顺序。域用迁移 SQLite、生产 runner/writer/HTTP 读取逻辑与可控网络、磁盘故障。探针 PASS 指对列出的行为断言成功，包含对缺陷已复现的断言。

| 上轮根因 | 本轮正向复核 | 剩余反证 |
|---|---|---|
| R1 角标与导航 | `PAGINATION_RACE … count:42 => … count:42`。严格筛选保留重下卡片，`SSE_STRICT_REDOWNLOAD … after_visible_count=1`，整流刷新 POST 为 0。 | **部分**。同版本两个合法状态请求倒序交付，`SAME_VERSION_STALE version 1 1 downloaded=>not_downloaded`；翻页版本门挡不住同版本旧下载事实。 |
| R2 面板及字节进度 | `REAL_PROGRESS stream 4065/8130 buffered 4065/8130 progress_events 2`；背景进度、旧面板 GET 防乱序、重连补取、历史与有损标记均正常。 | **部分**。普通缓冲 HTTP 503 的 HTML 错误正文触发 `ERROR_BODY_PROGRESS http=503 [{"id":12,"bytes":23,"total":23}]`，随后才抛 `download_http_503`。流式在读正文前拒绝相同状态。 |
| R3 `.rot` 与失败重试 | `ROT_STREAM_FAILURE task=failed final false part false retries 1`，`ROT_RENAME_FAILURE … sidecar_before=90 sidecar_after=90`，冷读 `snapshot_angle 90 state_api_angle 90`。 | **部分**。磁盘写入部分边车字节后 ENOSPC，`ROT_PARTIAL_WRITE final false photo_parts 0 sidecar_parts 1`。提交失败且临时文件暂时锁定时 `DISCARD_RETRY rejection=EPERM status=running retry_timers=0`。 |
| R4 提交与回执 | 两个界面都走真实 POST。`PREVIEW_RECLICK … status 200 … local_complete`，零新增任务；库重下 `LIBRARY_REDOWNLOAD_DEFERRED status=200 held=true then_task=1`。旧 `admission.js` 和 API 混责已移除。 | **结构未闭合**。两个 HTTP 适配器复制相同结果拒绝谓词，`library/routes.js:72` 再接受一套下载域理由清单，见 §5、R4。 |
| R5 共享档位和控件 | `MENU_ORDER cover-DOM=4,3,2 preview-DOM=2,3,4`，距按钮顺序相同；`ROTATE_GLYPH cover_frozen_svg=true preview_frozen_svg=true`。 | **关闭**。两处通用菜单和同一冻结 SVG 已由真实 VNode 对照。 |
| R6 开合与事件 | `download-events.js` 独立订阅，`store.js` 仅保留下载面板开合等既有 UI 职责，`service.js` 无撤销出口；实际 `PANEL_RECONNECT_GETS 1`。 | **登记未闭合**。新模块级 Set 的 `@state-holder` 将只读广播函数登记成写者，真实注销在订阅返回闭包，登记未对应真实读写，见 §4。 |
| R7 合法等待 | `DEFERRED_HELD … panel_running 1`，在途行仍有原档位和角度；503 后 `DEFERRED_AFTER_RECOVERY row null calls 3 tasks 1 timers 0`。全序选源回归通过。 | **部分**。先发 2/90° 的重试晚于后发 4/180° 的用户点击返回，`INTENT_REWIND accepted_tier=4 accepted_angle=180 stale_tier=2 stale_angle=90 final=画师甲/2/yande.re 33.jpg final_angle=90`。真实仓储已接受后一次点击，旧回调将其覆盖。 |

## 4 M2-4 模块化与文件体积

独立运行 `node tools/export-contract.mjs --seqs 23,30,54,61,71,73,83,87,89,708,717,718,724,732,733,738,739 --out D:/tmp/b06-m2/contract-r3.json`，`modules=316 seq=83/17 missing=0 state=5`。重生成与交付快照逐字节相同，SHA-256 `72d0060e96d7faccd52ceafc5f0c2e27e2296353da82c5faa5ff606b627b6d52`。代码按钩子后缀扫描 `CODE_COUNT=0`，`WaterfallPage.vue` **19,969 B**、`server/main.js` **19,907 B**；改动的产品文件无 `extends`。新接线使用工厂注入、组合和事件。

状态快照逐项回读。`main.js:53`、`artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8` 是已有持有者。本次调整的角度读面仍经 `rotationOf`，写面由 `rotate90/resetAngle` 负责。`progress.js` 的 `entries` 和 `deferred-request.js` 的 `armed` 均为每个工厂实例的闭包变量。开合保持在豁免 store，`http-get.js:24` 已有代理 Agent 缓存，本轮未改读写。**新增** `download-events.js:2` 标签明确列 `write=publishDownloadEvent,onDownloadChanged`，但 `:5–6` 只有读取 Set 并发回调，实际写是 `:10` 添加与 `:11` 退订闭包删除。生产写读的消费者为 `WaterfallPage.vue:192`、`DownloadPanel.vue:89`、`web/main.js:93`。快照一致只证明文字相同，登记与代码实义有出入，见 R6。

下表逐个核对 M1 基线新增及修改的 44 个源码模块，含两件 SQL。列出的失效能从导出及调用者反向追踪，测试文件集合见 §2 与 §3。

| 模块 | 移走该问题失效的生产面和调用者 | 判定 |
|---|---|---|
| `server/artist-panel/stream.js` | 广播失效后 server 入口、订阅端点、关闭路径一并失去写帧与事件类型。 | 一个共享 SSE 通道。 |
| `server/main.js` | 移走 server 装配会失去启动、路由、库域边车读取注入及下载发布。 | 新接线调用具名工厂，无内部字段读写。 |
| `server/wiring/download-domain.js` | 组合根失去带站点请求头的下载工厂。 | 装配职责，冗余默认发布见 §6。 |
| `server/download/domain.js` | 服务入口失去 `start`、命令、库重下、撤销、面板/history 的下载装配。 | 组装已有独立接口，撤销已移自 service。 |
| `server/download/card-resolver.js` | service 失去站源优先序、可用性及正式候选。 | 同一选源职责；经明确导出 `displaySourceOf` 与注入的优先表。 |
| `server/download/deferred-request.js` | service 失去等待保留/释放，domain 失去启动续跑；已经建单的执行不受影响。 | 等待调度单一，重试使用旧输入写回，R7。 |
| `server/download/panel.js` | read-model 失去运行/等待、历史及顶部计数投影。 | 同一面板视图，行字段具体读者见 §6。 |
| `server/download/read-model.js` | domain 失去面板和历史的读取适配；两套资料各自持久。 | 面板组装与历史查询两种读面在此适配，生产 `listDeferred` 已保证。 |
| `server/download/repository.js` | 去掉正式任务持久化，service、runner、history 失去建单、转态与历史；等待仓储单独移走只令 deferred 服务/等待面板失效。 | 以下载请求身份组织两个存储表，跨等待转入正式单未确立同一更新所有者，R7。 |
| `server/download/routes.js` | 应用失去请求、状态面板和管理历史端点。 | HTTP 适配共属一挂载，业务回执条件与库路由重复，R4。 |
| `server/download/runner.js` | worker 失去 start/wake、并发执行、失败重试、写完回调；进度清理由执行生命周期驱动。 | 同一任务执行，失败时清理遮蔽转态，R3。 |
| `server/download/service.js` | 下载 POST、重下、定时重试失去 `requestCard` 准入及回执。 | 撤销已移走；未入队结果及等待释放仍跨归属，R4/R7。 |
| `server/download/transfer.js` | worker 失去收到的原图字节或待提交对象及进度。 | 同一取件，不过成功文件与错误正文的处理在两条路径口径不一，R2。 |
| `server/download/worker.js` | domain 失去带尺寸/目标/图库写入/进度退场的执行器组装。 | 依公开回调，取件和 runner 通过结果契约解耦。 |
| `server/download/writer.js` | worker/domain 失去实际落盘及边车，缓冲和流式用同一 `commitPair`。 | 提交职责明确，暂存失败后的清理边界缺口，R3。 |
| `server/download/progress.js` | 读模型失去当前字节、transfer 不再发布字节、runner 没有字节清理。 | `of/record/clear` 同属传输进度，不再包装 writer。 |
| `server/db/migrations/028_download_task_angle.sql` | 任务仓储失去持久角度。 | 仅角度列。 |
| `server/db/migrations/029_download_deferred.sql` | 延后请求无法跨时间保存 work/page/档位/角度。 | 仅等待意图，交接语义见 R7。 |
| `server/library/rotations.js` | server 对卡片注入的冷读旋转角度消失。 | 单一边车读取，消费命名导出。 |
| `server/library/routes.js` | 库服务或库路由组失去装配及管理端口；删除下载结果判定不会影响库路径/扫描/修复。 | 新增重下回执仍在库适配层复制下载业务谓词，R4。 |
| `server/platform/http-get.js` | adapters、预览、下载失去 HTTP 请求与正文交付。 | 同一出网通道，新增 buffered 回调和现有 streaming 状态门不齐。 |
| `server/waterfall/domain.js` | server/路由失去瀑布流卡片、日期、补回、文档各构造器装配。 | 注入边车只读函数。 |
| `server/waterfall/repository.js` | 消费端同时失去卡片本地文件、角度、预览来源关联与定位。 | 文件选择仍取同一 `selectCardFile`。 |
| `server/waterfall/routes.js` | 应用失去浏览、分页、定位、状态查询等路由出口。 | DTO 源头是仓储，路由仍有逐页 key 拼接。 |
| `shared/download-tiers.js` | service 和共享菜单同时失去档位集合。 | 同一冻结常量。 |
| `web/App.vue` | 路由宿主、顶栏及唯一面板同时失去挂载。 | 通过 `isDownloadPanelOpen`，未读内部 state。 |
| `web/main.js` | App、主题和 SSE 初始化消失，失去公开事件发布函数注入。 | 组合入口。 |
| `web/shell/TopBar.vue` | 按钮意图及现有顶栏打开路径一并失效。 | 单一顶栏宿主，消费公开 toggle。 |
| `web/shell/store.js` | 移走下载开合会令 App、TopBar 失去面板开关，下载通知现已移至别处。 | 下载改动已不承担事件广播。 |
| `web/shell/download-events.js` | 派发或订阅下载事件失效，浏览和面板均失去通知；模态仍可手动开关。 | 共灭成立；持有者登记不符，R6。 |
| `web/shell/stream-wiring.js` | main 失去单个 EventSource 的各处理器与重连分发。 | `onDownload` 生产必供，空默认已移除。 |
| `web/waterfall/CardActions.vue` | WaterfallCard 失去悬停动作宿主、旋转及下载档位。 | 共享菜单和 icon；不注册任务。 |
| `web/waterfall/PreviewDialog.vue` | Page 失去预览会话、方向/缩放控制及详情下载回执。 | 消费公开命令函数，不发无监听事件。 |
| `web/waterfall/PreviewToolbar.vue` | 预览宿主失去工具条控件、旋转/下载意图。 | 两构件与封面共用。 |
| `web/waterfall/WaterfallCard.vue` | Masonry 失去单卡封面、角标及卡片事件转发。 | 同一卡的显示和信号出口。 |
| `web/waterfall/WaterfallMasonry.vue` | Page 失去多列布局、可见窗、卡实例及透传。 | `cardInstanceKey` 与 `rotationOf` 为公开事实。 |
| `web/waterfall/WaterfallPage.vue` | App 失去当前浏览会话、分页、状态合入、预览与点击宿主。 | 数据局部写回共用当前数组，但未校验同版本因果先后，R1。 |
| `web/waterfall/rotation-model.js` | 两处图像实时旋转及下载角度写入输入同时失效。 | 一个会话读写面，已有 `.rot` 走冷读回退。 |
| `web/waterfall/DownloadPanel.vue` | App 失去运行进度、历史、失败/等待及有损提示。 | 单一面板与自己的响应提交序。 |
| `web/waterfall/DownloadTierMenu.vue` | 两个宿主同时失去 hover 交互、距离顺序和选档。 | 单一构件。 |
| `web/waterfall/RotateIcon.vue` | 封面和详情同时失去与冻结图形一致的旋转 icon。 | 单一构件，两个活跃调用方。 |
| `web/waterfall/download-actions.js` | 卡片和预览失去下载点击提交与反馈。 | 只有命令，查询已分离。 |
| `web/waterfall/download-panel-api.js` | 面板失去 GET，其他生产入口独立。 | 单一 GET 消费面。 |
| `web/waterfall/download-states-api.js` | Page 失去已加载卡片状态和角度读取，命令仍可使用。 | 单一状态查询。 |

## 5 M2-5 权威实现

| 规则 | 权威及实际联动 |
|---|---|
| 显式提交与库重下 | 页面/预览经同一命令 API 到 `service.requestCard`，库通过 `createRedownload` 同样调用；退役 `admission.js` 无残留。回执中 `created/task/local_complete/source_deferred` 成功判据在两端点逐字重复，属 R4。 |
| 运行面板及进度 | `buildPanel` 是唯一视图投影，`progress.js` 是唯一运行进度表，缓冲/流式、完成/失败更新同一实例。缓冲和流式各自处理响应可计入条件，失败正文错误进入同一权威，R2。 |
| 卡片下载角标 | `local_file`→`selectCardFile`→`downloadStateOf`→`download-badge`，仍承接同一下载事实。新 API 与客户端使用稳定身份，客户端复用 `cardInstanceKey`；只按瀑布流版本提交，在同版本上仍出现两份下载事实相互覆盖，R1。 |
| 选源、同尺寸小版与等待 | 全源优先序取 `priority.pick`，预览回退独立。32MiB 与小版规则仍取 `source-selection.js`。仓储对延后意图的 upsert 不分用户点击与旧重试回填，R7。 |
| 流订阅 | 下载与 684 等变化共用服务端/浏览器各一条 SSE，下载事件总线已独立，面板和卡片都用同一订阅。状态登记是 R6 的缺口。 |
| D019 菜单及旋转 | 档位常量经 `shared/download-tiers.js`，两处共享 `DownloadTierMenu.vue` 与 `RotateIcon.vue`；角度经 `rotation-model` 单一会话读面，冷读用 `rotations.js`。writer 两种路径共用 `commitPair`；临时写路径的清理未与失败转态一起收口，R3。 |

## 6 M2-6 公开面与分支

- **调用边界。** `fetchDownloadStates` 仅供已加载页面状态读取、`submitDownload` 供两个真实命令入口，`fetchDownloadPanel` 只供面板。新的广播、订阅、共享菜单 props/`select`、icon 均有实际消费者。`progress.report/of/clear` 分别有 transfer/read-model/runner 生产调用，`hold/release/resume` 及库重下也有生产接线。`httpGet.onChunk` 由下载 transfer 使用，原有预览二进制调用继续使用整体读。
- **重复判定。** `download/routes.js:11` 与 `library/routes.js:72` 重复解释相同等待/完成理由。`service.js:215–216` 的无 `deferred` 后备会返回与真实持久保留相同的 200，但生产 domain 总是绑定，只有简化夹具走后备。`read-model.js:10` 可选 `repo.listDeferred?.()` 同样由生产仓储始终保证。`deferred-request.js:22–24` 与 `service.js:222` 对重试所走的同一个 400 各删一次同一行，第二次因为零改动不再通知。`service.js:159–160` 的私有 `request` 非对象分支仍由其唯一调用方 `resolveCardUnit` 的对象或异常结果预先排除。
- **返回形态。** 历史的 `fileRelPath`、等待/运行 `workId/pageIndex/status`、任务 `lossy`、运行字节字段和顶部 badge 都有实际模板读者。`panel.js:26–30` 等待行的 `attempts/fileRelPath/receivedBytes/totalBytes` 只有固定假值，`DownloadPanel.vue:114–122` 只对失败读 attempts、只对运行读进度，`fileRelPath` 仅用于完成历史。等待状态无需这组非适用字段。`library/routes.js:77` 新 `deferred` 是管理 API 公开的等待回执，探针沿真实 handler 消费。
- **执行错误与替身。** staged `commit/discard/tempPath` 有真实流式消费。`r1-r7-fixes.test.js` 在受控 runner 测 `discard` 调用和正常 503 回排，不能覆盖 discard 拒绝或 ENOSPC 已写部分边车。已有测试夹具可以替换来源和网络，站点命名本轮另跑真实 service 接口的 1030 消费用例。临时探针使用本地 SQLite、磁盘和受控网络响应。

独立四校验器输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1364`。末条同时打印 `ZERO_READER 0 / TEST_ONLY 95 / 通过 1269`。其中把 `buildPanel.badge` 和动态 SSE handler 列作 test-only，是因为模板和运行时注册形状，独立 UI 探针分别跑到。对象级结论以源码和消费端为准。

## 7 M2-7 样式与负向验收

对照冻结件 `Yande.re 瀑布流浏览-0.37.5.user.js:63,64,66,9645–9656` 和既有 Vue 构件。封面沿 `.posts-image-actions` 遮罩及 hover、详情沿 `.img-detail-toolbar` 和原有主题变量。`DownloadTierMenu.vue` 的桥接 padding 保持可连续命中，两个布局逆序/正序映射到相同距离顺序。两处均在下载左邻消费 `RotateIcon.vue`，探针拿到了与冻结件相同的 path。`DownloadPanel.vue:73–78,130–149` 与 `LogsModal.vue` 继续共享主题遮罩、层级 20、透明度 0.35 和 `min(90vw, 40em)`。本轮用实际组件 VNode 和 CSS 核验布局契约，浏览器鼠标轨迹与像素不在此次授权运行面。

| 负向条目 | 实跑缺席证据 |
|---|---|
| 23 独立磁盘剩余保护 | `23-no-disk-space-guard` 2/2，无容量闸，正常 ENOSPC 受现有队列处理。失败恢复的独立 R3 反证不改变缺席结果。 |
| 30 用户带宽上限、手动暂停 | `30-no-bandwidth-limit` 1/1，偏好键、固定限流、域、设置及路由。 |
| 54 原图 JSON/TXT 旁侧元数据 | `54-no-sidecar-metadata` 1/1，实际原图及目录清单；D019 `.rot` 另有来源。 |
| 61 保存前容量告警 | `61-no-disk-warning` 1/1，服务、路由及前端命令面缺席。 |
| 73 下载前预计大小或尺寸 | `73-no-estimated-size-display` 1/1，两个数字菜单和面板；运行时字节与实际准入来自本次响应。 |
| 83 预计剩余时间 | `83-no-eta-countdown` 1/1，抓取/下载视图与投影无 ETA 或倒计时。 |
| 87 内部壁纸复制 | `87-no-wallpaper-copy` 1/1，组件及路由源码无此入口，原图在库域仍能定位。 |
| 71 实际预览来源/回退标记 | 申报的 UI 缺席用例通过，`hd-fetch` 的临时回退仍可成立。实际组件 `PREVIEW_ABSENCE get=/api/preview/hd/23 blob=true work_source=P 501 actual_source_status=false`，显示的是作品数据而非当前原图取件源。 |

## 8 M2-8 根因归并

### R1 当前瀑布流下载状态缺少同版本响应的提交顺序。

- **影响** 732、738，联动 736。`WaterfallPage.vue:373–383` 检查浏览版本并基于当前数组合入，保留了已追加页；同版本多个下载事件加载真实状态时依然按到达顺序覆盖。服务器 `waterfall/routes.js:84–105` 的两份响应各自准确，只有客户端提交顺序错误。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/ui-r3.test.mjs`。真实 SSE 与本地文件行交错，输出 `SAME_VERSION_STALE version 1 1 downloaded=>not_downloaded`。同轮正向 `PAGINATION_RACE … count:42 => … count:42`。
- **删除自检** 移去自动状态合入，分页和筛选本身照常，角标不会自动更新。保留合入并去掉对过时事实的写入资格，才同时满足两项行为。

### R2 计入下载进度的字节缺少统一的成功响应资格。

- **影响** 83、717、732，联动 724、89。`http-get.js:74–90` 缓冲路径在检查 HTTP 状态前回调 `onChunk`，`transfer.js:52–64` 先发布计数再拒绝；`http-get.js:137–145` 的流式路径在读正文前拒绝失败状态。真实两种成功路径的字节进度已齐。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r3.test.mjs`，`ERROR_BODY_PROGRESS http=503 [{"id":12,"bytes":23,"total":23}]` 后任务按 503 拒绝。供体是带响应头的临时 503 HTML；采集的是 transfer 的实际进度回调，没有把通知当作已验证浏览器显示。
- **删除自检** 只移走服务的进度订阅，错误传输仍失败，成功传输也同时丢掉字节进度。应保留成功下载的进度这一职责，错误正文不在它的输入内。

### R3 临时文件的异常退场还不能保证正式任务进入可重试状态。

- **影响** 23、717、733、89、REQ-D019-4。`writer.js:14–18` 只有写完才把临时边车名交回，`:59–65` 在部分写入抛错时拿不到要清掉的名字。`runner.js:48–61` 先 await discard 才记失败；`writer.js:136–143` 的实际删除错误会使转态和定时器都不执行。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r3.test.mjs` 得 `ROT_PARTIAL_WRITE final false photo_parts 0 sidecar_parts 1`，以及正常失败注入的对照 `ROT_STREAM_FAILURE task=failed final false part false retries 1`。`node D:/tmp/b06-m2/cleanup-r3.mjs` 得 `DISCARD_RETRY rejection=EPERM status=running retry_timers=0`，捕获的是工作 Promise 的未处理拒绝。两个用例只在临时库注入对应文件操作错误。
- **删除自检** 移走边车暂存可避开第一种残留，但丢失 D019。移走清理仍能登记重试，却会积累临时文件。故障清理和队列故障事实需要同一可完成的退场契约。

### R4 正常下载结果的接受判据在两个 HTTP 入口各自维护。

- **影响** 708、738、71。`download/routes.js:11` 和 `library/routes.js:72` 对 `created/task/local_complete/source_deferred` 使用相同组合判断。`service.js:214–216` 在测试装配缺持久等待面时仍声称已接受等待，正常业务回执可脱离它所声明的事实。
- **复现** `rg -n 'if \(!result.created && !result.task|reason: .source_deferred.' src/server/download src/server/library/routes.js` 直接定位两处谓词和 service 后备。`node --test --test-reporter=spec D:/tmp/b06-m2/domain-r3.test.mjs` 的 `LIBRARY_REDOWNLOAD_DEFERRED status=200 held=true then_task=1` 说明上一轮 400 已改正，两条路径统一规则的要求仍缺独立所有者。
- **删除自检** 退役准入模块已经移除，下载状态查询也已与命令分离。任一 HTTP 入口去掉业务拒绝谓词后会留下不同回执解释；两端具体格式仍可独立组装，接受或拒绝应来自同一业务结果。

### R6 模块级下载订阅状态的登记与实际读写方不一致。

- **影响** 717、732、738 的生产通知，最高要求 2 的状态纪律。`download-events.js:2` 登记 `publishDownloadEvent` 为写者，`:5–6` 实际仅读取；写操作只有 `:10` 订阅和 `:11` 退订闭包。开合与通知共灭问题已消除。
- **复现** `rg -n '@state-holder|downloadListeners' src/web/shell/download-events.js`，与独立快照的 `write=publishDownloadEvent,onDownloadChanged read=publishDownloadEvent` 对照。`ui-r3.test.mjs` 实跑两个订阅者与 `PANEL_RECONNECT_GETS 1`，广播与开合各有生产消费。
- **删除自检** 删除登记中的伪写者不会改变可运行行为；去掉真实注销会在视图销毁后继续持有回调。这两者必须在登记语义上明确对应。

### R7 等待请求没有区分用户最新意图与旧重试回填。

- **影响** 71、708、717、738、739 及 D019-1/4 的档位/旋转。`deferred-request.js:15–20` 在等待旧源结果时已解除同键调度占用，`service.js:212–216` 仍让这个旧调用走 `hold`，`repository.js:186–195` 无条件覆盖已接受的新档位和角度。原先常态重试丢行问题已复验通过。
- **复现** `node --test --test-reporter=spec D:/tmp/b06-m2/domain-r3.test.mjs`。`INTENT_REWIND accepted_tier=4 accepted_angle=180 stale_tier=2 stale_angle=90 final=画师甲/2/yande.re 33.jpg final_angle=90`。同一作品普通二次点击、单旧重试与临时失败的可控交错；没有引入站点异常身份或跨源尺寸极端构造。
- **删除自检** 去掉旧回填对现有档位的写资格，站点排序和用户提交路径仍可独立工作。直接切掉全部 hold 会令真实首次故障不能等待，说明需区分提交和重试所拥有的状态更新。

### R8 T2 的文件变化申报与指定基线字节差不一致。

- **影响** 本轮 17 seq 的候选完备性核验。T2 `report-b06-m2-fix-t2.md` §4 申报「删除（3）」含两个仍存在的账件。实际唯一移除 `admission.js`，`fill.json` 属修改，M1 CSV 同字节。
- **复现** 对 `D:/tmp/b06-m2/baseline.json` 对称比较路径及 SHA-256。`Get-FileHash -LiteralPath artifacts/B06/fill.json,artifacts/B06/m1/rows-b06-all.csv` 配合基线对应 `sha256`，并以 `Test-Path -LiteralPath src/server/download/admission.js` 验删除。实测 `fill.json exists=True same=False`、`m1/rows-b06-all.csv exists=True same=True`、`admission.js exists=False`，工程新增/修改清单与候选指纹吻合。
- **删除自检** 去除两个虚列的删除项不会改变源码与测试位元组，能还原申报集合与实际工程证据的对应关系；不能以当前候选哈希吻合替代文件变更分类。

### 判定记账

R5 闭合。R1、R2、R3、R4、R6、R7 在验证后的当前表现中仍各有一个阻断，另有申报差异 R8。M2-7 视觉与负向缺席、M2-8 根因归并通过，其余必审项分别受上列阻断影响。末行 PASS 计通过的必审项，FAIL 计去重根因。核验包含 17 条账目、43 个申报用例、94 个消费端用例、18 个 Node 探针用例与 1 个独立清理探针。候选源码与测试指纹在审核前后核对。按派单运行定向用例，全量构建、产品测试套件和 e2e 不在本轮审核运行范围。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M2_BUILD_REVIEW_SECOND_R3: PASS 2 / FAIL 7
