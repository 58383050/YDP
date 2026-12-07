# CLOSING-29 独立二审 r1（全量）

审核范围为 B01 的 seq 536、B02 的 18 行及关联的 seq 1086 同步记录。候选基线为 `256f6a5eeab1879c566c39f10041622962b3c806` 上的当前工作树。审核以现行原件、生产入口及实际执行结果为依据。

## 1. 独立门禁

| 项目 | 实际结果 |
| --- | --- |
| 23 文件定向串行测试 | 46 tests / 46 pass / 0 fail / 0 skipped，exit 0 |
| 7 文件直接消费方回归 | 39 tests / 39 pass / 0 fail / 0 skipped，exit 0，覆盖 517、758、1098、适配器既有注册、端口换口及预览缓存 |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2854 tests / 2853 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo，832361.5988 ms，exit 0 |
| 同钩子后缀扫描 `src/`、`tests/` | `SCANNED=1473 CODE_COUNT=0`，最大文件 19,926 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2012` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102、G=536、nonG=572、old_implementation_payloads=0 |
| 派单头与 K 负向扫描 | `OK artifacts/closing-29/dispatch-review.md (11 lines)`、`PASS konachan-net hits=0` |

全量的唯一跳过项为「r5 B1 监听不过」测试，TAP 给出的理由为全部候选口被外部占用时无法构造测试环境。独立复跑使用 TAP 输出，测试范围与串行度按派单执行。复现使用本地 fixture 与内存数据库，K 未做线上验收。

## 2. 范围及账目

- 从 `artifacts/acceptance-final/scan-result.json` 取状态为「未实现」且归属 B01 或 B02 的行，独立得到 1 + 18 行。seq 1086 原为「已实现」，本轮只同步其证据。
- 按 CSV 字段解析工作矩阵、原矩阵及 `HEAD` 矩阵。工作矩阵共 555 行，已实现 447、未实现 102、不涉及 6。原件 536 行的前六列差异为 0。对比 `HEAD` 只有派单 19 行及 seq 1086 共 20 行变化。
- 核对这 20 行的规则 ID、实现位置、实际证据、状态，全部与相应 `fill.json` 逐字段一致。检查矩阵与 fill 共 176 个 `src/`、`tests/` 路径行号引用，越界或缺失 0。内容是否为有效证据见逐行核对。
- 用 `tools/export-batch-table.mjs` 的导出逻辑在内存再生 B01 与 B02 表，分别与在库 `rule-table.md` 比较。B01 的 10 行和 B02 的 75 行均逐字相同，`RULE_TABLE_MATCH equal=true` 两项。
- 候选指纹 `d0224c9d19e0d7ae4e31cda531cd1cc4236740b2e23feed622709cb91f866608`。取相对 `HEAD` 已改及未跟踪的 93 个 `src/`、`tests/` 与本单账目文件，按路径排序后依次输入 UTF-8 路径、NUL 字节及文件 SHA-256 原始摘要，再取 SHA-256。

## 3. 阻断项

下列原文行号均指 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。G557 同时按 `06_后发工程决定与裁决/G557_规则效力裁决.md` 与同目录《R275 后发工程决定》裁定。

### F-01 · seq 60、76、88 · 实例尚未通过实际抓取下载即生效

`REVIEW.md` §1.1、§1.2。G94 原文 L576 要求逐实例验证身份和账号隔离、认证权限、原图、作品、画师及抓取下载全流程。G65 和 G82 将启用与进入可选序列建立在真实验收上。

- 生产路径从 `src/server/platform/source-routes.js:37` 到 `src/server/platform/adapters/registry.js:96`。L128–139 用匿名响应和固定无效参数判隔离、认证。L148–162 只看图片与画师、标签端点的 HTTP 结果，随后 L165–170 将来源写为 `active` 并登记三序。流程未消费真正的作品、画师解析结果，也未调用正式下载的字节验证和落盘链（`src/server/download/domain.js:109,123`）。
- 用本地 HTTP fixture 返回有效形状的作品列表、无效凭据 403、图片及画师和标签端点均返回 `200 text/plain`。迁移内存数据库后走 `createAdapterRegistry(db).runVerification('X', origin)`，实际 `passed=true, state=active`。请求清单为两次 `/post.json?limit=1`、一次固定无效凭据请求、`/image`、`/artist.json?limit=1`、`/tag.json?limit=1`。即使三个后续端点全给非图片与非 JSON 正文也通过。
- 当前正例 `tests/integration/platform/88-instance-registration.test.mjs:12,22–45,66–82` 使用八字节 PNG 签名及空画师列表，最后仅检查 state、三序与客户端非空。一审 r1 的 O-05 在本轮以实际失败反例升级为阻断。认证 429、空作品列表及 K 改域这三项已分别被现在的断言拦住。

### F-02 · seq 90 · 启动核验失败写了待办事实，恢复链没有消费入口

`REVIEW.md` §1.1。G96 原文 L588 要求未完成在线核验进入已 Locked 的合规退避、持续重试与异常恢复。

- `src/server/wiring/startup-jobs.js:56–62` 调用 `startupRefresh.startRound()` 后进入普通抓取登记。核验链 `src/server/platform/refresh.js:104–132` 对登录失败与 429 直接记 pending，其他失败最多立即轮转一次。两路最终均只调用 `journal.append({ type: 'refresh_check_pending', ... })`。
- `rg -n 'refresh_check_pending|platformFactsFile|RUN-04' src/server` 定位到单一 pending 写点 `refresh.js:128`。生产文件消费者是 `src/server/wiring/login-facts.js` 的登录失效投影以及组合根里的登录事实、会话恢复登记。启动抓取 `crawlStartup.register()` 没有读取待办事件。待核验账号在本次进程内无法经原定恢复链恢复，页面仍可浏览旧缓存。定向用例 `90-startup-refresh.test.mjs:22,54` 覆盖缓存先行、同轮去重与触发入口，未覆盖这一失败路径。

### F-03 · seq 94 · 当前高清等待缺少可观测的队列状态和进度

`REVIEW.md` §1.1。G100 原文 L612 除优先仲裁与正式下载防饥饿，还要求等待中的前台高清预览和正式下载具有可观测的队列状态和进度。

- `src/server/preview/routes.js:31–49` 在 `detail.open` 完成后才写响应。`src/server/preview/detail-queue.js:128` 只提供 open、leave、clear，任务进入等待和传输时均无读面与事件。`src/web/waterfall/PreviewImage.vue:109` 的既有高清加载从请求直接开始等待，只有最终字节和失败结论。普通共享池 `src/server/platform/port-pool.js:279–306` 同样只给内部 grant Promise 与控制句柄。
- `tests/integration/platform/94-preview-download-fairness-consumers.test.mjs:43` 的真实池断言证明释放槽位后的顺序和下载晋升。它没有经前端或观测入口读取当前高清的等待状态。下载侧已有进度出口，仍欠当前高清义务段。一审 r1 的 O-06 在本轮按确切运行路径升级为阻断。

### F-04 · seq 92、93、95–99 · 独立详情绕过 Ajax 槽、已验 Cookie 和 429 冷却

`REVIEW.md` §1.1、§1.2。G102 只豁免普通图片 3 槽。G98/G99 的 Ajax 预算、授权、出口与 GM-196 冷却在 G101–105 明文保留。

- `src/server/platform/port-pool.js:142–155` 的 Ajax 配额未被 `detailPorts`（L263–268）消费。`src/server/preview/detail-channel.js:13–23` 直接开传输。到达 `src/server/preview/hd.js:33–39,92–96` 后，已验端口 Cookie 未被接收，实际重新读全局会话 Cookie。同一处将 `fetchIllustPages` 的 429 转为只带 outcome 的结果，L62–63 对图片 HTTP 429 同样未转发 `Retry-After`，导致 `detail-channel.js:28–31` 无法登记冷却。
- 独立 7911 fixture 复现：使用真实 `createPortPool`，以 `setQualification` 验明一个端口，以 `pool.acquire({kind:'ajax', category:'catalog', tier:'background', accountUid:'fixture-uid', batchCount:0}).wait` 占满三槽。经真实 `createHdFetcher`、`createDetailChannel` 打开 P 详情，上游桩只返回 `http_429, retryAfter:'30'`。实际 `held=[7911,7911,7911]` 时第四个 Ajax 已派发，发出的 Cookie 是 `fixture-session-cookie`（资格 Cookie 为 `fixture-port-cookie`），429 后 `detailPorts` 仍有 7911。
- `tests/integration/preview/95-detail-direct.test.mjs:49–59` 直接给通道返回含 retryAfter 的桩，绕过了丢字段的实际取图层。普通图片共享 3 槽和详情图片独立这一局部设计成立。

### F-05 · seq 95、96、99 · 点开正在普通预取的当前页会继续等普通队列

`REVIEW.md` §1.1、§1.2。G101 L618 和 G102 L624 要求实际打开的详情直通独立调度。G105 L642 保留未打开页的普通预取边界。可复用的是已可信完成的缓存。

- UI 的普通预取经 `src/web/waterfall/PreviewDialog.vue:236`、`src/server/preview/routes.js:52–62` 走 `cache.prefetch`。点开该页经 `preview/routes.js:31–35`、`src/server/http/routes.js:144–150` 走 `detailQueue.open` 和 `cache.get`。但 `src/server/preview/cache.js:45–62,81–88` 在取得 loader 前就返回共享在途 Promise，既不走独立取图，也没有把尚未开始的普通预取提升为当前任务。
- 独立复现使用实际 cache 和队列工厂。用未兑现的 Promise 模拟普通预取等待，当前详情 loader 另行记录调用。对同一 `{workId:1,pageKey:'p0',scope:'P:fixture'}` 先 prefetch 再 open。释放预取前 `calls=["ordinary"], finished=false`，释放后仍只有普通 loader 执行，当前详情直接取得预取字节 `[1]`。普通共享池中的正式下载公平逻辑无法使该详情脱离普通队列。

### F-06 · seq 100、101、1086、1087、1088 · 完整缓存和未校验字节被同等处理

`REVIEW.md` §1.1、§1.2。G106 L648、G107 L654、G108 L660、G109 L666、G110 L672 分别约束进程队列、成功且校验后的 24 小时缓存、退出只丢弃未校验完成片段，以及可信命中。

- `src/server/http/routes.js:243–250` 正常退出直接执行 `previewCache.clear()`，`src/server/preview/cache.js:19,92–97` 将已完成 Map 一并删除。缓存只存在于该进程，下一个进程没有读取已完成详情的缓存条目。G106 明确保留可复用的完成文件缓存，G109 明确已完成缓存不受退出清理影响。原先普通预览的内存缓存语义无法覆盖这条 Pixiv 专属详情规则。
- `src/server/preview/hd.js:56–71` 将 HTTP 2xx 后无法识别的正文回落到响应 Content-Type，再标 `ok:true`。`src/server/preview/cache.js:62–72` 即保存并开始 24 小时计时。浏览器解码在此之后，失败无法使服务端条目失效。用 P 适配器的页信息桩返回本地图片 fixture URL，通过真实 hd、详情通道和 cache 工厂连续 get。fixture 回 `200 text/plain` 时，两次均 `ok=true`，第二次命中 `text/plain`，总共只发一次 HTTP 请求。执行退出的 clear 并重建缓存实例后，HTTP 请求总数增为 2。
- `tests/integration/preview/1087-detail-exit-discard.test.mjs:9,26` 只断言迟到未完成结果与应用内 leave，未断言重启后保留有效的完成缓存。`101`、`1086` 的 TTL 夹具把 `ok` 当作已经校验成功，能证明时钟计算，覆盖不到生产的完整性门槛。

### F-07 · seq 95、99、1088 · 旧版本在途结果被当作新版本缓存复用

`REVIEW.md` §1.1、§1.2。G101 L618 按授权作用域和具体页版本合并，G110 L672 在其他正常流程已经证实源变化时要求安全失效。

- `src/server/waterfall/repository.js:137–144` 已提供 `content_key`，但生产 `src/server/http/routes.js:133–142` 的版本串只拼来源、PID、状态。内容键确认改变且来源及 PID 不变时，版本串不变，已缓存旧图会直接命中。授权作用域只取当前 P UID，而详情真正执行时 `src/server/preview/hd.js:33–39,74–75,115` 重新取当前会话；原作用域与在途工作的实际授权之间没有绑定。
- `src/server/preview/detail-key.js:3–5` 与 `detail-queue.js:76–95` 的在途键无版本。`src/server/preview/cache.js:59–76` 只按旧键去重并在网络完成时才采样版本。独立复现用真实 cache 工厂：v1 发起请求，挂起后把 `versionOf` 改为 v2，释放 v1 返回字节 `[1]`，再打开同页。实际 `version="v2", fetches=1, body=[1]`。旧字节被记作 v2，下一次命中跳过新版本加载。`tests/integration/preview/1088-detail-cache-scope-version.test.mjs:17–28` 先等旧结果结束再更新版本，覆盖不到实测竞态。

### F-08 · seq 536、95–98 · 新增公开面和任务字段没有消费者

`REVIEW.md` §1.4。G557 的五项登记由 `src/server/arbitration/pending-queue.js:8–17` 实现，生产路由 `src/server/arbitration/routes.js:9–23` 仅消费 list、add、resolve。L81 把只在队列内部调用的 `get` 也放进公开返回面。检索 `queue\.get\(|createPendingArbitrationQueue`，没有外部读者。详情队列的 `task.enqueuedAt`、`task.result`、`task.current` 分别在 `src/server/preview/detail-queue.js:21,28,66,83,103` 写入，无读取。L59 的入队数组负责 LIFO，L15–16、L48–59 的当前槽和计数负责调度，L27–29 用 Promise 交付结果。现有用例无需这些额外事实。

## 4. 逐行覆盖

下表列出独立定向命令 `node --test --test-concurrency=1 <用例文件…>` 的实际通过数。最后一列判断整个规则行，含现有用例未覆盖的义务。各行的矩阵与 fill 均填写「已实现」，表中所列缺口须随功能整改重核。

| 批次 / seq | 矩阵行 / 规则 | 定向用例和实际通过数 | 义务核查 |
| --- | --- | --- | --- |
| B01 / 536 | 537 / G-CAND-557 | `tests/unit/arbitration/536-pending-queue.test.mjs`，3 | 五字段、重复保护、追加裁决与三个路由闭合。全局后发裁决仍约束开发取证。F-08 拦新增死公开面。 |
| B02 / 9 | 10 / G-CAND-09 | `tests/unit/platform/9-konachan-com-only.test.mjs`，2 | 固定域、拒绝改域、负向扫描成立。K 线上可用性仍按原文待真实验收。 |
| B02 / 49 | 50 / G-CAND-54 | `tests/integration/platform/49-network-self-heal.test.mjs`，2 | 环境代理线路故障转直连，真实 403 停在原线路。429 在 `network-health.js:15–16,37` 同样不触发换线。生产路由无单源手动连通性测试入口。 |
| B02 / 60 | 61 / G-CAND-65 | `tests/unit/platform/60-source-toggle.test.mjs`、`tests/integration/platform/60-source-toggle-http.test.mjs`，4 | 单源开关、保留数据、基础源拒绝、抓取账号过滤成立。真实验收前即启用见 F-01。 |
| B02 / 76 | 77 / G-CAND-82 | `tests/unit/platform/76-new-source-tail.test.mjs`，3 | 三序默认、队尾、独立插位和旧三源相对次序成立。可选序列继承 F-01 的错误验收状态。 |
| B02 / 88 | 89 / G-CAND-94 | `tests/integration/platform/88-instance-registration.test.mjs`、`88-source-routes-http.test.mjs`，8 | 原四项整改中的固定域、429、空列表及 HTTP 接线已核实。生产全流程、有效图片和身份验收缺口见 F-01。 |
| B02 / 90 | 91 / G-CAND-96 | `tests/integration/platform/90-startup-refresh.test.mjs`，2 | 缓存先行、正常启动挂接、逐管理账号核验、同轮去重、F5 无另开入口成立。失败持续恢复无消费见 F-02。 |
| B02 / 92 | 93 / G-CAND-98 | `tests/integration/platform/92-eight-ports-consumers.test.mjs`，1 | 四类消费方接池，独立详情可列八口。实际详情出网违反保留的 Ajax/Cookie/冷却门控，见 F-04。 |
| B02 / 93 | 94 / G-CAND-99 | `tests/integration/platform/93-shared-three-slots-consumers.test.mjs`，1 | 普通图片三类同池，每口共三槽。保留的独立 Ajax 配额受 F-04 影响。 |
| B02 / 94 | 95 / G-CAND-100 | `tests/integration/platform/94-preview-download-fairness-consumers.test.mjs`，2 | 普通池预览优先、正式下载公平晋升成立。当前高清队列可观测性缺失，见 F-03。 |
| B02 / 95 | 96 / G-CAND-101 | `tests/integration/preview/95-detail-direct.test.mjs`，3 | 详情队列内当前优先、备用候选与不强停的局部断言成立。Ajax 准入、普通预取直通、版本隔离见 F-04、F-05、F-07。 |
| B02 / 96 | 97 / G-CAND-102 | `tests/integration/preview/96-detail-isolation.test.mjs`，2 | 专属图片传输免普通三槽。已有普通预取时当前详情仍等普通池，Ajax 准入与限流缺口见 F-04、F-05。 |
| B02 / 97 | 98 / G-CAND-103 | `tests/integration/preview/97-detail-parallel.test.mjs`，1 | 两路受控并行，已启动者保留。原文继续要求的授权限速见 F-04，任务字段见 F-08。 |
| B02 / 98 | 99 / G-CAND-104 | `tests/integration/preview/98-detail-lifo.test.mjs`，1 | 后台等待严格 LIFO，无年龄晋升。保留的授权限速见 F-04，任务字段见 F-08。 |
| B02 / 99 | 100 / G-CAND-105 | `tests/integration/preview/99-detail-multipage.test.mjs`，2 | 不为未打开的其他页建立详情任务，已打开的页可独立排队。实际预取粘连、准入及授权/版本缺口见 F-04、F-05、F-07。 |
| B02 / 100 | 101 / G-CAND-106 | `tests/integration/preview/100-detail-process-only.test.mjs`，1 | 临时队列不写库、不随新实例恢复。完整缓存也被丢弃，见 F-06。 |
| B02 / 101 | 102 / G-CAND-107 | `tests/integration/preview/101-detail-cache-24h.test.mjs`，1 | TTL 窗口与到期按需取图成立。完整性门槛未实现，见 F-06。 |
| B02 / 1086（同步记录） | 103 / G-CAND-108 | `tests/integration/preview/1086-detail-cache-ttl-start.test.mjs`，2 | 时间从 loader 返回开始、命中不续期、已回给调用方的字节可继续使用。生产 loader 可让未校验图片起算，见 F-06。 |
| B02 / 1087 | 104 / G-CAND-109 | `tests/integration/preview/1087-detail-exit-discard.test.mjs`，2 | leave 保留完成缓存，clear 拦迟到结果。退出清理误删已完成缓存，见 F-06。 |
| B02 / 1088 | 105 / G-CAND-110 | `tests/integration/preview/1088-detail-cache-scope-version.test.mjs`，2 | 夹具验证同作用域同版本命中及顺序变化。生产完整性、版本来源、在途竞态见 F-06、F-07。 |

关联的 `tests/integration/settings/516-verified-source-joins-orders.test.mjs` 另有 1 条通过，合计 46 条。该用例已改为独立的 Z 源，不依赖放开 K 固定域。

## 5. 红→绿核对与观察

- 整改 r1 原红态日志中，`rem-r1-red-88.log:1–12` 为 3 pass / 3 fail，`rem-r1-red-88http.log:1–8` 为 1 pass / 1 fail。当前相同两个文件分别为 6/6 和 2/2。三条注册拒绝的根因及 K 的 HTTP 路径从红转绿。`60` 的 HTTP 正例和更正后的 `516` 在整改日志中已是绿态。
- 独立将现行测试的 ESM `src/` 模块加载从工作树切到 `git show 256f6a5:<path>`，仅在 Node 内存替换载入源。10 个可载入的定向文件共 22 tests / 8 pass / 14 fail，exit 1。行为断言的红例包含 9 的固定域、49 的真实代理故障回退、76 的旧三源顺序、88 的注册门槛、93 的正式下载占槽、94 的生产任务层级、1088 的作用域/版本失效。另有 12 个定向文件在相同基线缺少所需模块或导出而未能载入，这类结果只证明基线缺少接口。
- `full-test-baseline.log:2913–2919` 记录 2809 tests / 2806 pass / 2 fail / 1 skipped，可定位的两项是 517 和 758 的启动链断言。它没有给出本单 19 行的逐条施工前行为红证。其中已存在的 101 与 1086 TTL 局部断言在前基线已绿。此次回放证明差异，无法反推首次施工时序。F-01 至 F-07 也说明当前绿色回归未覆盖完整义务。
- **W-01** seq 88 矩阵 L89 与 `artifacts/B02/fill.json` 的结果文字同步为 `3 pass 0 fail`，当前同命令实际 `6 pass 0 fail`，并缺整改新增的 HTTP 证据。旧路径仍可定位且旧三条用例仍通过，计数滞后单列观察。整体完成状态按 F-01 裁定。
- **W-02** `git diff --check` 在保留 CRLF 的行提示行尾空白。按 `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` 核验，exit 0。此项属于格式观察。

## 6. 最高要求五项

1. **功能完整 · FAIL。** 19 行及 seq 1086 的记账与定向用例齐备，F-01 至 F-07 的真实路径仍有缺口。现有状态数字不能作为整行交付成立的证明。
2. **模块化 · FAIL。** 合成根的新增路由经工厂接入，队列、端口、缓存实例可脱离 UI 验证。审阅候选导入与消费者，未见新增私有字段引用或 `extends`。按 `tools/export-contract.mjs` 的现行逻辑在内存生成索引，`modules=493`、20 个目标 seq 缺失 0、状态登记 28 个，相关登记仍为 `main.js:69` 与 `port-pool.js:56`。新增状态在工厂实例内，文件尺寸门禁通过。F-01 将协议验收与实际协议调用分成不同责任路径，F-04 把 Ajax 调度从单一准入边界拆到图片专属通道，F-08 显示队列输出面超出其生产调用需要。
3. **禁止补丁套补丁 · FAIL。** F-01 的裸 HTTP 验收和运行适配器分别解释同一实例能力，结果已证实可不一致。F-04 的详情图片例外演变为 Ajax 准入和冷却的旁路。组合根应让这些业务判定沿同一权威接口生效。
4. **禁止给不存在的东西加判定、校验 · FAIL。** F-08 有新公开面与状态无读点，F-01 将未经验证的字节和端点判为验收通过。K 固定域、429 和空列表拒绝均有真实消费及反例，继续成立。
5. **必须留下良好的修改空间 · FAIL。** 页键格式已集中，三序默认值由解析器与多个消费方共享。F-07 的版本串重新拼装已经由流水线提供的事实并漏掉内容键，F-08 将同一调度事实又存成无消费的字段。现有实现会随版本、任务与验证流程变化产生多处改动与状态漂移。

## 7. 结论

独立门禁通过，20 行结构、证据字段和批次对照表同步。八项阻断涉及真实验收、启动恢复、详情出网与调度、缓存生命周期与版本隔离、公开面与状态纪律。按最高要求和 `REVIEW.md`，当前候选功能及结构未达到二审通过条件。

CLOSING29_AUDIT_R1: FAIL
