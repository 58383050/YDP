SECOND_REVIEW_FULL: FAIL/6

# B06 M4 施工全量审核 r1

## 派单越界检查

派单越界检查：无。范围块的批次、16 个 seq 与报告目录一致。实际写入以 §0 的唯一报告路径及临时探针授权为准。派单列出审核口径与证据入口，未给出施工步骤或预判合规。

## M4-1 功能完整与逐行证据

原文独立比对 `02_现行规则原件_已修正/GM_F12.json:1`、`GENERAL_LOCKED.json:26` 与 `obligations-m4.md`，16 行编号、选项和原文无差异。`fill.json` 与 CSV 的 `id/loc/ev(test)/status/depends` 字段 `FIELD_DIFF=0`。按 CSV 的 16 件唯一证据文件运行 `node --test --test-concurrency=2 --test-reporter=spec`，结果 `21 pass / 0 fail / 0 skipped`。以下逐行区分通过的断言与原文义务核验。

| seq | 原文义务、实现链与测试所证 | 审核判定 |
|---:|---|---|
| 795 | `restore/missing.js:5–19` → `restore/routes.js:16`；`795-missing-list.test.js` 覆盖编号、来源链接、已登记与未登记分类。导入全部管理记录段登记 `待依赖 @B07`，与 §6.1 相符。 | 读取段有证据，导入段待依赖 |
| 796 | `restore/routes.js:16,18` 的两个读取入口零下载；`ViewFilterControl.vue:25` → `App.vue:40` → `RestorePanel.vue:124–128,148–156,172–176`。`796-manual-restore-no-auto-download.test.js` 跑 GET 后下载表为空；`804-restore-panel-display.test.js` 核入口绑定。 | PASS |
| 797 | `restore/service.js:17–40` 入既有队列；`download/runner.js:77–91` → `download/repository.js:124–134`。`797-restore-queue-retry.test.js` 有失败状态、一次自动重试、成功文件落盘断言。普通执行失败原因未持久化，见 F-01。 | FAIL |
| 798 | `size-admission.js:26–74` → `unreadable.js:9` → `runner.js:44–58` → `restore/pending.js:57–114`。`798-pending-confirm.test.js` 有异常字节入表、确认前不计、确认后文件和 `.rot` 及本地登记断言。人工审核未展示候选内容，见 F-02。 | FAIL |
| 799 | `runner.js:93–96` 在异常项终止后继续 `pump`；`799-pending-nonblocking.test.js` 覆盖正常文件仍完成。`pending.js:51–52,89` 在单项交接后立即出料与通知，`RestorePanel.vue:128,151–155` 即时显示，见 F-02。 | FAIL，正常队列不受阻已证 |
| 800 | `030_download_task_request_identity.sql:2–3`、`031_restore_pending.sql:5–21`、`restore/pending.js:51–52,57–83,94–114`；`800-pending-persist-restart.test.js` 关闭首库并重新打开同一数据库，另构造持有者，保留临时字节并确认入库。 | PASS，正常重启路径 |
| 801 | `runner.js:44–58,80–96`、`repository.js:181–184,244–251`、`unreadable.js:9–12`；`801-pending-terminal-no-retry.test.js` 证实交接后 `aborted` 不重试、尺寸不符和无法证明完整的截断进失败重试。 | PASS，补充分流探针见 M4-3 |
| 802 | `pending.js:118–121` → `routes.js:20–25`；`802-pending-discard.test.js` 实删临时图，库内无成功行，作品仍可重下。`pending.js:138` 是下一行画师清理入口的说明，实际入口在 `:139`，主体断言仍指向真实实现。 | PASS，行锚备注 W-01 |
| 803 | `pending.js:125–135` → `routes.js:28–31` → `RestorePanel.vue:50,185–192`。`803-pending-single-retry.test.js` 运行持久行原始 `workId/pageKey/tier/angle` 入队，核对新任务路径和值，随后成功、清空临时文件。 | PASS，显式重试路径 |
| 804 | `missing.js:12–19` → `restore-api.js:20` → `RestorePanel.vue:24,31–39`；`804-restore-panel-display.test.js` 核模板入口、历史文案、全选与 HTTP 调用，真实瀑布流的历史反例见 F-03。 | FAIL |
| 805 | `store.js:115–130` 初始化 `selected: []`，`restore-model.js:28–35` 经主动操作才写选择，`805-restore-default-unselected.test.js` 验证初值及请求体。 | PASS |
| 806 | `restore-model.js:13–20`、`RestorePanel.vue:24,101–102,163–165`；`806-restore-select-visible-only.test.js` 验证只增选可见项且无重复。 | PASS |
| 807 | `restore-model.js:39–42`、`RestorePanel.vue:22,98–109`；`807-restore-keep-selection-cross-filter.test.js` 验证切换筛选保留原集合，累计计数从同一集合派生。 | PASS |
| 808 | `restore-model.js:23–26`、`RestorePanel.vue:25–26,163–171`；`808-restore-deselect-visible-and-clear.test.js` 验证取消可见与清空全选各自作用域。 | PASS |
| 809 | `RestorePanel.vue:27,172–183` → `restore-model.js:45–47` → `restore-api.js:22` → `restore/routes.js:17` → `restore/service.js:17–40`。`809-restore-composite-download.test.js` 验证清单外身份整批拒绝和有效身份直接提交，`804-restore-panel-display.test.js` 验证前端无二次确认。 | PASS，补回执行结果另见 F-01 |
| 1035 | `missing.js:5–19` → `routes.js:16`；`1035-missing-no-reason-judgement.test.js` 验证无缺失原因字段，读取无任务写入。已知历史显示的错误归入 804/F-03。 | PASS |

除 802 的邻接注释锚点外，CSV 其余 `loc` 均落在实现语句、模板元素或 DDL 上。附带的义务表标题含 `undefined`，编号、选项及原文实际比对无差异。
## M4-2 基线差异与候选指纹

**PASS。** 以 `D:/tmp/b06-m4/baseline.json` 的路径与 SHA-256 为基准，逐文件重算 `src/**`、`tests/**` 与 `artifacts/B06/fill.json`。`BASE=898 CUR=926 added=28 modified=19 removed=0`，逐路径与施工报告 §3 一致。新增为 11 件源码/迁移、17 件测试/夹具；修改为 11 件服务端、3 件前端、4 件既有测试及 1 件账目。

`node D:/tmp/b05-fp.cjs` 实跑 `FILE=925 BYTES=65120 SHA=41ee4ce9f9b407be092ade2f4c7972cb04f9ecab5b4d4ee9403f5f4683ce3dd8`，与申报一致。该指纹覆盖 `src/**`、`tests/**`，另外重算三件账目与快照：

| 文件 | SHA-256 |
|---|---|
| `artifacts/B06/fill.json` | `8e2270c2f10ab39001b0555ad61fd692b55d3d36fd82c812e427a3509dca7e86` |
| `artifacts/B06/m4/rows-b06-m4.csv` | `cb36d2f59598eadea2dfe0652fca0f441af5bf5bcf2da3225a84a78a16bdb87d` |
| `artifacts/B06/m4/contract-snapshot.json` | `47e5f7a640368a9f6f1dd4dcb354bb4ebf6f23537cc2863c36597c92e0dc6a2c` |

## M4-3 跨层消费端联动

**FAIL。** 本节实跑 `node --test --test-reporter=spec D:/tmp/b06-m4/review-r1-probe.mjs`，临时目录设为 `D:/tmp/b06-m4`，`6 pass / 0 fail`。探针断言的是候选实际行为，以下差异按规则单列。HTTP 只连临时本机路由，图像为生成夹具。

| 检查 | 消费端结论与证据 |
|---|---|
| 完整不可读结果与 720 分流 | `download/domain.js:82–100` → `transfer.js:25–55` / `worker.js:24–38` → `size-admission.js:49–74`、`unreadable.js:9–12` → `runner.js:44–58,77–96`。801 定向用例跑了流式、非图像、无可证完整长度的截断、完整到达但解码失败与小图。独立缓冲混合探针 `COMPLETE_DECODE` 实得 `[[9001,"aborted"],[9002,"failed"]]`、`pending=[[9001,"download_integrity_rejected"]]`、`scheduled=1`。正式 HTTP 流先由 `platform/http-get.js:159–171` 核响应体长度，再向下游提交 `contentLength`。 |
| 终态、重试与队列继续 | `repository.js:181–184` 落 `aborted`，该状态排除于 `task-status.js:3` 的活动态及 `repository.js:244–251` 的恢复；`runner.js:93–96` 释放槽继续执行。799/801 定向用例及 `EARLY_PENDING` 探针证实另一项仍运行。失败普通任务的原因丢失见 F-01，集中展示时点和内容见 F-02。 |
| SSE 生产接线与重启 | `main.js:198` 发布 `DOWNLOAD_CHANGED`，`web/shell/stream-wiring.js:14` 传事实，`RestorePanel.vue:128,148–156` 重取。`800-pending-persist-restart.test.js` 证实关闭及重开数据库后仍能列出与保存原临时字节。 |
| 确认与库登记 | `pending.js:94–114` → `writer.js:74–101,42–61`，原图和 `.rot` 同一正式提交路径；成功后 `upsertFile` 落 `present=1, owned=1`，暂存清空。`798-pending-confirm.test.js` 实测文件名与 `.rot`。既有完成计数和下载历史未收到确认成功，见 F-04。 |
| 删除与单独重试 | `pending.js:118–135` 的删除只清临时图及处置态。单独 retry 从持久表读 `work_id/page_key/tier/angle`，经 `wiring/download-domain.js:30` 的 `domain.requestCard` 入同一队列；802/803 定向用例均通过。 |
| 必须显式勾选与复合身份 | `missing.js:5–19` 只读，`restore/service.js:18–24` 在任何入队前解析全部复合身份，`809-restore-composite-download.test.js` 验证混入清单外项整批 400，`1035` 实跑验证无原因推断和自动补回，805–808 纯函数用例实跑。旧版历史反例见 F-03。 |
| 移除画师 | 实际装配 `main.js:185–198` → `library/removal.js:20,29–31` → `download/domain.js:111–114` → `restore/pending.js:139–143`。独立以两个画师接 `createLibraryServices` 与生产 `createDownloadWiring`，调用正式移除入口，实得 `ARTIST_REMOVAL {"removed":true,"rows":[2],"files":1}`。 |

## M4-4 模块化与体积

**FAIL。** 新待确认交接口将下载域的 SQL 行泄漏到补回域（F-05）。`RestorePanel.vue` 同时拥有可补回清单的选择/提交与异常内容的审核/处置，两套输出各自具备完整且独立的操作目的，另见 F-02。

下表以当前导出和生产消费链判职责。路径均相对 `src/`。

| 新增或修改模块 | 生产消费方及抽走该问题后一起消失的输出 |
|---|---|
| `server/download/unreadable.js` | `transfer.js`/`worker.js` 调 `markUnreadable`，`runner.js` 调 `discardUnreadable`。撤去不可读字节交接，两种来源的标记与未接管清理一同失效。 |
| `server/download/size-admission.js` | `download/domain.js:94,86` 装配字节与文件准入，`unreadable.js:7` 读其错误码。撤去验图，两种输入校验及其分类契约一同失效。 |
| `server/download/transfer.js` | `domain.js:82` 配置正式 HTTP 取件。撤去取件，缓冲字节、流式暂存及字节进度产生均失效。 |
| `server/download/worker.js` | `domain.js:89` 安装执行器。撤去正式执行器装配，验图、写盘和完成回调的默认接线一起失效，队列策略仍在 `runner.js`。 |
| `server/download/runner.js` | `worker.js:20` 创建执行环。撤去任务执行，领取、结算、退避、继续调度等一起失效，下载仓储与受理仍可独立调用。跨域交接参数问题见 F-05。 |
| `server/download/repository.js` | 下载域装配、受理、执行、等待恢复与读模型经方法调用；撤去下载任务事实仓储，任务的读写和状态迁移输出一起失效。 |
| `server/download/service.js` | `domain.js:50,104` 将受理方法供下载路由、重下及补回消费，`deferred-request.js` 经注入调用后台受理。撤去下载受理，选源/去重/占位/显式受理/等待重入共灭。 |
| `server/download/writer.js` | `worker.js:42` 供缓冲写，`domain.js:85` 供流式写，`restore/pending.js:96` 供确认写，均调用导出签名。撤去正式原图落盘，三种入口及 `.rot` 配套提交一同失效。 |
| `server/download/domain.js` | `wiring/download-domain.js:33` 消费生产装配；撤去该装配，受理、执行、读模型、重下不能以生产默认依赖运行，子模块仍可独立测试。 |
| `server/restore/missing.js` | `wiring/restore-domain.js:30,35`、`restore/routes.js:16`。撤去无本地文件候选清单，服务端允许身份集和 HTTP 清单一起失效。 |
| `server/restore/service.js` | `wiring/restore-domain.js:34`、`restore/routes.js:17`。撤去人工批量补回受理，身份核对、历史属性恢复及逐项入队共灭，已有执行器继续工作。 |
| `server/restore/pending.js` | 下载域注入 `intake/discardForArtist`，补回路由消费 `list/confirm/discard/retry`。撤去暂存待审核结果的生命周期，登记、列出、确认、删除、重试及画师清理都失效。F-05 记录其下载存储字段依赖。 |
| `server/restore/routes.js` | `http/routes.js:140`。撤去补回 HTTP 入口，六个路由输出共灭，服务和仓储可继续独立验证。 |
| `server/wiring/restore-domain.js`、`server/wiring/download-domain.js` | 前者由下载组合层调用，撤去后只失去补回三部件接线；后者由 `main.js:190` 调用，撤去后失去下载及补回的联合生产装配。双方由方法和闭包接线，未形成 ESM 循环。 |
| `server/main.js`、`server/http/routes.js` | 分别供进程启动和 HTTP 路由分派。撤去各自装配职责，对应生产组合根或注册路由表整体失效；业务决策留在各域。 |
| `server/db/migrations/030_download_task_request_identity.sql`、`031_restore_pending.sql` | DB 迁移统一执行。前者两列同属原始请求身份；后者表和索引同属待确认事实保存，撤去相应存储能力后关联 DDL 均失效。 |
| `web/restore/restore-model.js` | `RestorePanel.vue:63–72,98–109,156–175` 调显式纯函数。撤去选择模型，筛选、选择变换、计数和提交体派生共灭。`FILTERS` 对外导出问题见 F-06。 |
| `web/restore/restore-api.js` | `RestorePanel.vue:62,151,175,185–192`。撤去补回 API 客户端，两个读取及四个操作封装同失效。 |
| `web/restore/RestorePanel.vue` | `App.vue:40,63`。撤去补回选择/提交，仍可独立列出、确认、删除及重试异常结果；撤去异常处置，仍可选择并下载无本地文件作品。该组件直接实现两套显示、状态和操作，见 F-02。 |
| `web/waterfall/ViewFilterControl.vue`、`web/App.vue` | 前者由瀑布流挂载，其导出为筛选入口同层控制条；新增按钮只调用开合入口。后者由 `web/main.js` 挂载，其输出为应用级宿主和模态组合。 |
| `web/shell/store.js` | `ViewFilterControl.vue:42` 与 `App.vue:108,122` 走开合访问函数，`RestorePanel.vue:98–99,156–176` 走选择访问函数。追加状态属于既有会话 UI 状态持有者，计数不另行缓存。 |

新增 17 件测试/夹具及修改 4 件既有测试均在 `tests/`，未被 `src/` 导入。定向覆盖负责各 seq，辅助夹具只装配依赖与返回测试入口。20 KB 扫描按钩子后缀完整读取 `src/**`、`tests/**`，`CODE_COUNT=0`。`main.js=19977 B`、`store.js=16469 B`、`RestorePanel.vue=9612 B`。本轮源码无新增 `extends`。

用 `node tools/export-contract.mjs --out D:/tmp/b06-m4/review-r1-snapshot.tmp.json --seqs 795,796,797,798,799,800,801,802,803,804,805,806,807,808,809,1035` 重导，`modules=333 seq=112/16 missing=0 state=6`，SHA-256 与候选快照相同。六处登记仍为 `main.js` 组合根、`artist-focus.js`、`cover-events.js`、`download-events.js`、`rotation-model.js` 与 `tag-cn.js`。新增状态仅在既有 `store.js`、Vue 实例或工厂闭包。`restoreUi` 的开合和选择由本表访问入口写入；`download-events.js:3–11` 仍负责事件订阅集读写，新增组件只订阅并在销毁时退订。

## M4-5 单一权威实现

**PASS。** 核对本节五个权威实现。异常确认成功未接到下载完成事实，见 F-04。

- 正式文件及 `.rot` 提交由 `download/writer.js:42–61` 的 `commitPair` 单点处理，缓冲与确认经 `placeAt`，流式经 `createOriginalSink.commit`。三种方式只各自决定如何生成临时文件。
- `download/size-admission.js:13–20,33–53,56–71` 统一尺寸、嗅探与整体解码判据。`unreadable.js:9–12` 仅判断交接条件，取件模式不另订验图阈值。
- `restore/pending.js:45–47,57–145` 是 `restore_pending` 和待确认目录的唯一业务写者。`download/repository.js:181–184` 只落原任务的执行终止态。
- `restore/missing.js:5–19` 是两条清单用途的共同投影。无本地文件清单走卡片现有下载态，没有新增缺失原因判定或第二写入路径。投影使用当前版 `owned` 丢失历史，见 F-03。
- `restore-model.js:17–47` 为选中集合变换与计数的唯一逻辑。`store.js:115–131` 只持有该集合，`RestorePanel.vue:98–109,156–175` 读集合并派生渲染或请求。

## M4-6 公开面、可达性与校验器

**FAIL。** 新导出及 HTTP 投影仍有无主项（F-06）。检查了 8 个新增 JS 模块的命名导出、2 个新增/改动 Vue 入口的默认导出、新扩展的下载/仓储/会话访问方法、三个补回工厂的返回面和 6 条路由。公开动作与装配调用见 M4-4。生产注入的 `requestCard`、`freeNameFor`、`onUnreadable` 与 `discardForArtist` 均有真实调用。`placeFile` 由确认路径调用，`settleUnreadable` 由执行器调用，大小写、扩展名或未知来源的既有下载准入口径未复制到补回域。

`restore/routes.js:8–11` 的非法 id 和 `pending.js:39–42` 的未知/已处置 id 对应不同 HTTP 边界；798 例实跑 400、404 和重复确认 404。`service.js:18–24` 的空/非数组请求与清单外复合身份也是各自可达的输入拒绝，809 测得清单外导致整批拒绝。`unreadable.js:15–17` 的非接管清理由 `runner.js:46–55` 调用，入表失败或移除已使任务不处于运行时会进入。`pending.js:22–30` 的跨盘分支区分图库与数据目录在不同卷的实际装配。

四个校验器独立运行，全部 exit 0，末行分别为：

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1432` |

另跑本轮修改的四件既有测试（两个 1066 集成文件、`tests/integration/server/db.test.js`、`tests/unit/platform/m7-negatives.test.js`），`15 pass / 0 fail / 0 skipped`。复核 795/799/802 夹具只验证所实际接到的调用层：795 注入卡片状态，799 验两任务独立但测试等待两项结算后才读清单，802 直接调用待确认清理器。真实卡片投影、未完成时点及画师移除装配另用 M4-3 探针覆盖。

## M4-7 UI 基线、负向验收与根因

**界面基线与四项负向验收 PASS。** `ViewFilterControl.vue:25,66–75` 的新增按钮直接使用同排 `wf-filter__mode`，沿用既有按钮配色、圆角、间距与布局。`RestorePanel.vue:5–11,111–121,198–253` 与 `DownloadPanel.vue:73–83,131–178` 使用相同模态层级、遮罩透明度、最大高度、令牌来源及按钮样式。面板内间距取 `tokens.json:25` 的 8 px。对照冻结件 `prepareStyle:63`、`ydStyle:64`、`customStyle:66` 的同类控件，并核对 `App.vue:39–40` 的既有模态宿主。此次视觉证据为源码对照。

| 负向项 | 独立证据 |
|---|---|
| 无自动启动补回 | `796-manual-restore-no-auto-download.test.js` 与 `1035-missing-no-reason-judgement.test.js`，两条 GET 与下载表行数为 0 实测通过。`rg -n 'restore/download\|requestRestoreDownload' src` 只见路由、API 封装及显式点击方法；启动钩子及 SSE 仅恢复既有下载或重读列表。 |
| 无 `missingKind` | `1035-missing-no-reason-judgement.test.js` 对 HTTP JSON 明确断言 `missingKind` 缺席。生产 `missing.js:12–19` 投影无原因字段。 |
| 无「失败不再重试」 | `797-restore-queue-retry.test.js` 同时验失败后发生再调度与面板源码无该选项。`runner.js:82–91` 普通失败重试无停止选项；交给待确认的结果另行走终态。 |
| 无二次确认弹窗 | `804-restore-panel-display.test.js` 检查 click 与确认调用缺席，`809` HTTP 用例验证直接入队。探针执行 `RestorePanel.vue:172–183` 的真实组件方法，确认函数置为调用即报错，实得 `DIRECT_SUBMIT {"calls":[{"post":{"items":[{"workId":1,"pageKey":"p0"},{"workId":2,"pageKey":"p0"}]}},"reload"],"selected":[],"busy":false,"error":""}`。当前筛选隐藏的已选项也随一次提交发送。 |

### 阻断根因（6 项）

**F-01 · 需求义务缺失（seq 797 / GM-265）。普通执行失败原因未留存。** `src/server/download/runner.js:77–82` 捕获真实异常后，以 `id` 和时间调用 `recordFailure`，`src/server/download/repository.js:124–134` 只保存失败状态、次数与时间。`src/server/db/migrations/021_download_task.sql:2–17` 及 `022–030` 下载任务后续迁移均无失败原因承载。`src/server/download/panel.js:6–17` 和 `src/web/waterfall/DownloadPanel.vue:115–119` 也只有重试状态和次数。探针从 `POST /api/restore/download` 触发取件错误 `download_http_503`，实得 `FAILURE {"status":"failed","attempts":1,"scheduled":1,"reasonColumns":[],"panel":{…,"status":"failed","attempts":1,…}}`。自动重试有效，原件要求保存的原因在失败时已丢弃。现有 797 用例只断言状态、重试及后来成功。

**F-02 · 需求义务缺失及单一职责（seq 798、799 / GM-266、GM-267）。待确认审核沿用补回清单的即时元数据投影，缺少可供判断的候选内容与批次完成门槛。** `src/server/restore/pending.js:11–20,51–52,89` 入表即发布，清单只投影编号、页码、档位、角度、内容键、原因和时间。`src/server/restore/routes.js:18–31` 只列元数据及变更接口，`src/web/restore/RestorePanel.vue:43–51,124–128,151–155` 在线重读，只展示编号、原因及三个处置按钮。执行同一显式 POST 的两项，阻塞正常项完成并请求待确认清单，实得 `EARLY_PENDING` 的 `tasks=[[8301,"aborted"],[8302,"running"]]`，此时已返回待审核行且没有候选内容读取面。原件 GM-267 及 `GENERAL_LOCKED.json:76` 均要求该批操作后集中审核。`plan.md:77,306` 写的即时出料不能覆盖原件。本轮面板的 `:14–41,163–183` 还直接承担缺图筛选、勾选与提交。两组操作互相移除后仍独立成立，符合拆分职责的判据。

**F-03 · 跨层投影断裂（seq 804 / GM-273）。存在确定历史时仍显示“从未登记”。** `src/server/waterfall/repository.js:64–79,99–111` 以当前版本生成 `owned/present`，同时单独在 `relPath` 保留已知旧版路径；`src/server/restore/missing.js:18` 把当前版 `owned` 当历史事实，`src/web/restore/RestorePanel.vue:35,88–89` 据此显示及筛选。探针用真实瀑布流、生产 `createDownloadWiring`、在册且实际在盘的 P 站旧版及缺失的新版本，经 `GET /api/restore/missing` 得 `MISSING_HISTORY {"record":{"path":"artist/8601 p0 artist.png","present":1,"owned":1,"version":1},"card":{"path":"artist/8601 p0 artist.png","present":null,"owned":null,"state":"not_downloaded"},"recorded":false}`。当前版本可在清单上，已知旧版登记仍需保留。795 的夹具直接写 `owned/downloadState`，覆盖不到此真实入口。

**F-04 · 跨层契约断裂（seq 798 / GM-266，M4-3 确认计成功）。人工保存后未进入下载成功统计与历史。** `src/server/download/repository.js:181–184` 将原任务落 `aborted`；`src/server/restore/pending.js:94–114` 保存文件并登记图库/待确认行，但原任务状态未变。`src/server/download/panel.js:34–37` 仅计 `completed`，`src/server/download/repository.js:252–257` 只查询 `completed` 历史，生产接口见 `src/server/download/routes.js:18–25`。探针 HTTP 确认后实得 `CONFIRMED {"state":"aborted","history":[],"owned":1}`。正式库及 `.rot` 成功落盘的独立证据成立，下载完成计数仍排除这项人工成功。

**F-05 · 结构违规。待确认消费者直接读下载任务表内部字段。** 生产路径 `src/server/download/repository.js:83–84` `SELECT * FROM download_task` → `src/server/download/runner.js:25–30,48` 将同一个 SQL 行交给注入端口 → `src/server/download/domain.js:100` 接 `pending.intake` → `src/server/restore/pending.js:67–82` 直接解包 `artist_id/work_id/page_key/content_key/version_id/target_rel_path` 等下载表列。接线没有越过 ESM 导出，但该运行路径把下载表的字段布局接进补回域。下载域单独更改任务存储列时，补回域的 INSERT 也须改动。

**F-06 · 死公开面。内部筛选表及新增投影字段没有生产消费者。** `src/web/restore/restore-model.js:5,13–14` 导出的 `FILTERS` 只在本文件内部使用，`rg -n 'FILTERS' src/web/restore tests/unit/restore` 仅命中声明和同文件调用。`src/server/restore/missing.js:16–17` 的 `artistId`、`sources.status` 经 `routes.js:16` 对外输出，只被 `tests/integration/restore/795-missing-list.test.js:18,20` 的键快照要求。正式客户端 `restore-api.js:20` → `RestorePanel.vue:31–39,98–109,151–156` 与 `restore-model.js:5–14,45–47` 只消费身份、历史、站点编号和链接；服务端校验用另一条 `missing.cards` 口读取内部卡片。在 `pending.js:11–20` 出料的 `tier/angle/contentKey/createdAt` 也不被 `RestorePanel.vue:43–51,155,185–192` 读取，`pending.retry` 直接从持久表自行取值。该轮 `verify-readers` 的末行通过，以上结论来自实际调用和渲染面。

### 观察项

- **W-01** `rows-b06-m4.csv` 的 802 辅助锚点 `src/server/restore/pending.js:138` 指向紧邻 `discardForArtist` 的注释，函数从 `:139` 开始。该行删除义务的主锚点 `:118` 与路由锚点准确，另有真实移除链实测。

最高要求结论：功能完整 FAIL（F-01 至 F-04）；模块化 FAIL（F-02、F-05）；五处既定权威实现核对 PASS；无主公开面 FAIL（F-06）；修改空间 FAIL（F-05 将一侧存储变更传给另一侧）。七个必审项全部取证，其中 M4-2、M4-5、M4-7 的基线与负向检查通过，其余见对应根因。测试范围为派单引用用例、修改的既有测试及本机探针。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M4_BUILD_REVIEW_SECOND_R1: PASS 3 / FAIL 6
