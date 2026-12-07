# CLOSING-29 独立二审 r3

批次 B02，派单 seq 1098。以上一轮独立二审 `artifacts/closing-29/review-r2.md` 为基线，核查 F-01、F-02、F-03、F-04、F-06、F-07、`rem-r3.md`、本轮改动与直接调用方。运行验证使用本地夹具。

## 1. 候选与独立门禁

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`。按 r2 口径，将 `src/`、`tests/`、`artifacts/B01`、`artifacts/B02`、`artifacts/acceptance` 相对 HEAD 的变更文件与未跟踪文件排序，将每个 UTF-8 路径、NUL 和原始 SHA-256 摘要连续输入 SHA-256。开审计得 118 文件，`122f67226f5f51cb0dbd2cd3f76950fca35c26bd28332fb7bc7abd3bd5e81ea2`。r2 报告记录当时工作区 104 文件的总摘要，本轮范围据 r2 指认路径、整改报告和现行差异交叉确定。

| 命令或检查 | 独立结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap <80 个定向文件>` | 319 tests / 318 pass / 0 fail / 1 skipped，80,379.6234 ms，exit 0 |
| 同参数追加运行 seq 1098 登录/端口绑定和 seq 49 网络自愈的 6 个文件 | 26 tests / 26 pass / 0 fail / 0 skipped，24,491.7098 ms，exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2883 tests / 2882 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo，930,278.9853 ms，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖 |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2020` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `Get-ChildItem src,tests -File -Recurse` 按钩子 12 种代码后缀扫描 | `SCANNED=1490 CODE_COUNT=0 MAX=19926`，最大文件为 `tests/integration/waterfall/view.test.js` |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r3.md` | `OK ... (11 lines)` |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |

定向覆盖平台集成 seq 49、60、88、90、92–94、812、1098，启动查新、注册和端口池集成，预览集成全目录、平台与仲裁单元用例，及 seq 77、80、516、517、741、758 的匹配用例。定向和全量的唯一跳过项均为 r5 B1 监听故障夹具，TAP 标明该环境无法构造。r3 新增六个测试文件的 13 条用例均在定向中通过。红态以执行席落盘的 `rem-r3-red.log` 核对，当前绿态及以下追加反例独立运行。全量运行后重算候选，118 文件的指纹一致（`MATCH=true`），提交索引为空（`INDEX_COUNT=0`）。

## 2. 原问题与直接调用方

原文锚点中 G‑CAND 行号指 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。

### F-01 · 未闭合 · seq 60、76、88 · 实例验收与生产下载契约断裂

G-CAND-94 L576 要求按实际合法协议验证作品、画师和抓取下载全流程，再启用新实例。r3 已令协议、原图和画师阶段共用适配器解析出的作品。欠缺 `id` 的原反例和工厂注入守卫转绿（`tests/integration/platform/88-adapter-work-identity.test.mjs:70,92`，红日志 L3、L32）。同文件 L79 的签名用例在红日志 L26 已通过，`rem-r3.md` §1 将它记为红态误判，和原始记录不符。

- **作品身份仍可误判（REVIEW.md §1.1）。** `src/server/platform/adapters/yandere.js:79–94` 对作品先读 `p.tags` 再把 ID 字符串化，`src/server/platform/adapters/registry.js:125–135` 只拒绝空值字符串与 `'undefined'`。使用内存迁移库、环回 HTTP Moebooru 夹具、可解码 1700×770 PNG 和有效画师响应，直接调用 `createAdapterRegistry(db).runVerification('X', origin)`。普通列表含 ID，实际适配器响应的作品 ID 为 JSON `null`，输出 `F01_NULL_ID {"adaptedId":null,"passed":true,"state":"active","requests":["/post.json","/post.json","/post.json","/post.json","/image","/artist.json","/tag.json"]}`。同一夹具若返回 `[null]`，则直接抛出 `TypeError: Cannot read properties of null (reading 'tags')`，也绕过了协议阶段的结构化拒绝。
- **暂存验收仍可放行无法正式下载的来源（§1.1、§1.2）。** `registry.js:162–174` 以硬编码 `relPath:'original'` 走传输与解码，然后 `staged.discard()`。真实卡片链先经 `src/server/download/service.js:114–141,212–232` 识别站点和文件名，再由 `src/server/download/runner.js:84–97` 提交文件。自定义实例的下载 URL 主机若非 P、Y、D 的固定主机，`src/server/download/source-of.js:3–13` 返回 `null`，卡片请求在 `service.js:124–126` 拒绝。用独立的合法 ID 正例，以真实客户端工厂读取已验收的 X 站作品，将返回的同一图片 URL 送入正式服务的 `requestCard`，输出 `F01_FORMAL_DOWNLOAD {"passed":true,"state":"active","clientResolved":true,"submitStatus":400,"submitError":"card_source_unknown"}`。失败发生在 r3 所复用的传输函数之前。实例已经写成 `active` 并进入三序。

### F-02 · 部分闭合 · seq 90 · 同轮冷却等待已实现，重新获准仍缺恢复入口

G-CAND-96 L588 要求未完成核验进入合规退避、持续重试和异常恢复。红日志 L59 的原断言是 **1 !== 2**，L82 为恢复标记未落事实。当前 `tests/integration/platform/90-startup-refresh-cooldown.test.mjs:24,50` 均通过。新增 `refresh.js:150–186` 保留 `recovered`，延时重排回当轮。用真实池、迁移内存库和可控时钟复核数值 Retry-After，适配器夹具先回 429、再成功，结果 `F02_REAL_POOL {"sent":[{"uid":"777","port":7911,"at":5},{"uid":"777","port":7911,"at":1005}],"waits":[1000],"completed":1,"pending":[]}`。

- **重新获准仍不唤醒未完成核验（§1.1）。** 同一夹具无授权开始一轮，结束后恢复有效授权并让出事件循环，结果 `F02_REAUTH {"pending":[{"accountUid":"777","reason":"no_credential"}],"afterReauth":0,"afterExplicitStartRound":1,"completed":1,"events":["refresh_check_pending","refresh_check_recovered"]}`。`src/server/platform/refresh.js:75–78,164–174,204–234` 把该事实留到下一次 `startRound()`。生产调用仅 `src/server/wiring/startup-jobs.js:56–62`，而重登成功回调 `src/server/main.js:148–158` 更新登录事实及端口资格，没有消费核验待办。故 r2 所列重新获准场景仍需重启才会恢复；新增定向用例只从显式开启的轮次恢复。

### F-03 · 未闭合 · seq 94 · 准入相位已连通，显示排位与实际仲裁相反

G-CAND-100 L612 要求等待的高清预览和正式下载有可观测队列状态和进度。`tests/integration/preview/94-detail-admission-observable.test.mjs:19,48` 从红日志 L247、L270 转绿。`src/server/preview/detail-queue.js:32–46,145–158` 和 `src/server/preview/detail-channel.js:38–49` 现在能区分等待 Ajax 准入和取图已开始。

- **生产读面返回插入索引作为排位（§1.1、§1.2）。** 用真池填满一个口的 3 个 Ajax 槽，先排入普通后台请求、再打开当前详情，通过实际 `GET /api/preview/detail/status` 的 handler 读取，得到 `F03_STATUS {"actualStarted":false,"status":{"state":"waiting_admission","phase":"admission","position":null,"admissionPosition":1,"upstreamStarted":false,"current":true,"running":1,"waiting":0,"queuedForMs":1}}`。释放一槽后，详情先于后台取得授权，读面转 `phase:"fetching",upstreamStarted:true`。`src/server/platform/port-pool.js:227–232,245–264` 按业务优先级和端口资格仲裁，L326–328 却直接用 `waiters.indexOf(waiter)` 供 `detail-channel.js:38` 上报。用例只有一个等待者，无法区分插入顺序与排位。等待详情也计入状态体的 `running`，`waiting` 同时为 0。

### F-04 · 未闭合 · seq 92、93、95–99 · 冷却结算后的唤醒与期限错误

`tests/integration/preview/95-cooldown-arbitration.test.mjs:18` 从红日志 L292 的提前放行转绿。详情、封面、正式下载与 `pool.run` 已接入同一结算，`src/server/platform/port-pool.js:171–195` 先设冷却再释放。G-CAND-98 L600 与 GM-196 要求完整遵守冷却、失败恢复与端口并发约束。

- **就绪后等待者挂起（§1.5）。** 真池仅资格化 7911，占满 Ajax 槽并排下一项。一项回 429（Retry-After 1 秒），其余运行项在冷却期内释放。推进时钟到期后观察 `F04_WAKE {"during":false,"after":false,"qualifiedAfter":[7911],"deliveredAfterNewAcquire":true,"port":7911}`。`port-pool.js:171–195,235–264,318–348` 在放槽、重新登记或新任务等入口才仲裁，冷却结束没有唤醒，新增请求才让旧任务取得已空闲的槽。r3 的拒绝提前放行用例在冷却内结束，未覆盖本场景。
- **另一在途响应可缩短已生效冷却（§1.1）。** 两个已获授任务先后返回 30 秒和 1 秒的 Retry-After。L185–186 无条件覆盖到期时间。真池复核得到 `F04_COOLDOWN_SHORTEN {"elapsedFromFirst":2001,"firstRetryAfterMs":30000,"eligiblePorts":[7911]}`，首个仍生效的约束被后收到的值覆盖。

### F-06 · 未闭合 · seq 100、101、1086–1088 · 未完成文件跨启动保留

G-CAND-106 至 110（L648–672）要求仅复用完整可信缓存，退出后丢弃未校验完成的临时字节，并同时遵守容量与有效期。`tests/integration/preview/1087-complete-cache-capacity.test.mjs:42,66,95` 的签名误命中、过期完整条目占盘、动画原因丢失三条从红日志 L110、L133、L155 转绿。`src/server/preview/hd.js:103–123,180–193` 已用完整解码，`src/server/preview/cache-capacity.js:3–14` 由内存与持久层共用。动画另以本地 HTTP 上游及代理、夹具 grant、真实详情通道、HD、cache、queue 和路由 handler 复跑，结果 `F06_PIXIV_ANIMATION {"responses":1,"status":415,"payload":{"error":"animatable_excluded"}}`。

- **中断暂存绕过盘点（§1.1、§1.5）。** `src/server/preview/cache-store.js:57–71` 先写 `.bin.part` 和 `.json.part`，再依次重命名。L23–29、L80–105 的启动清理只枚举已提交的 `.json` 元数据。在系统临时夹具目录通过真实 `store.write` 分别在首次及第二次 `renameSync` 前中断，再构造新 store 和 cache 并配置 32 B 上限。输出 `F06_REOPEN {"maxBytes":32,"remaining":[".bin",".bin.part",".json.part",".json.part"],"binBytes":128,"hitFirst":false,"hitSecond":false}`。残留虽然无法命中，仍跨启动留盘并绕过字节容量。r3 的容量测试只覆盖已提交的元数据和文件对。

### F-07 · 未闭合 · seq 95、99、1088 · 空授权仍会重新采样并得到账号凭据

G-CAND-101、105、110（L618、L642、L672）要求以实际授权作用域、作品页和版本识别任务和缓存。`tests/integration/preview/1088-scope-single-sample.test.mjs:12,40` 对应红日志 L179、L211，当前均通过。显式 v1 的旧结果在权威版本变更后拒写，入队为 `P:u1` 的任务也确实按 u1 选口。

- **空授权键与出站账号不同（§1.1、§1.2）。** `src/server/http/routes.js:136–149` 用空字符串表示当时无可用 P 登录。随后 `src/server/preview/hd.js:29–32,56–68,141–149` 将该状态等同为缺少作用域，重读会话，仍为空时以 `accountUid:null` 进入真池。`src/server/platform/port-pool.js:131–135,298–307` 对 null 不约束端口账号，实际授予已资格化的端口凭据。端口资格取自独立的端口凭据（`src/server/platform/authorization.js:27–32,60–63`）。用生产形状的路由作用域函数、真实 route/cache/queue/HD/池和仅记录参数的本地适配器替身，得到 `F07_EMPTY_SCOPE {"capturedScope":"","sessionReads":2,"seen":[{"port":7911,"usedPortCredential":true}],"responseStatus":502}`。响应失败由夹具主动返回，已观察到凭据被用于取数调用。成功时 `cache.js:58–60,96–110` 仍按空作用域写入。原回归仅覆盖非空 `P:u1`。

## 3. 项目最高要求与结论

### 账目与直接调用方

在内存运行 `tools/export-batch-table.mjs`，B01、B02 均为 `RULE_TABLE_MATCH equal=true`。以原 19 行、同步 seq 1086 及派单 seq 1098 运行 `tools/export-contract.mjs`，拦截写入并在内存取数，结果 `modules=496 seq=294/21 missing=0 state=28`。批次账与验收矩阵的具体锚点仍失真。例如 seq 88 的 `artifacts/B02/fill.json:48` 和矩阵 L89 把 `registry.js:75–164` 描述为六阶段全过才启用，但实际启用在 L197–205，且正式下载失败见 F-01。seq 1087 的 `fill.json:512` 和矩阵 L104 仍称 `cache.js:93–97` 清理已完成字节，实际该处是载入和版本判定，退出清理在 L137–145，已完成缓存应保留。两个账目载体语义同步但仍待更新到可运行证据。F-05、F-08 沿用 r2 已关闭结论。本轮定向中覆盖已通过的预取直通、仲裁公开面和 seq 1098 登录核验与账号绑定回归。

### 五项判据

1. **功能完整 · FAIL。** 六项各有未关闭的业务证据。seq 文件有索引及绿态运行证据，实测仍能出现错误启用、等待与恢复中断、盘上残留和授权错位。
2. **模块化 · FAIL。** 核对改动模块及直接调用面。端口池、详情通道、队列和路由用了导出的接口，内存队列与缓存由各自工厂闭包持有，`main.js:69`、`port-pool.js:56` 的登记与组合相符。增量无新增 `extends`，体积通过。F-01 的验收与正式供货之间、F-03 的仲裁与消费者投影之间实际契约断裂，见对应可复现路径。端口池的排序接口交出插入位置，导致观察方必须了解队列内部存储顺序与真实选择规则的差异。
3. **禁止补丁套补丁 · FAIL。** F-01 仍用独立人工暂存判定生产下载可用性，实际接受条件已证明与正式卡片链相反。F-04 的新统一结算又与 `port-pool.js:125–128` 的 `markRateLimited` 各自写冷却截止值。F-06 的本地和远端分支各自实现同一完整性结果策略，见 `hd.js:103–123,180–193` 的动画排除、解码器不可用与禁止缓存三分支。
4. **禁止给不存在的东西加判定、校验 · FAIL。** 已删除 `verifyOriginal` 注入项。新增 `port-pool.js:202–205` 的 grant `position()` 没有消费方，详情只读取 acquire handle 的 L326–328。L191–194、L206–213 返回的 `action` 无读者，现有四个 `verdict` 调用方只读取 `outcome`（`port-pool.js:409–420`、`detail-channel.js:53–59`、`cover/fetcher.js:61–63`、`download/transfer.js:128–131`）。`detail-channel.js:45` 写的报告端口在 `detail-queue.js:42` 存入私有任务，状态投影与调度无读取。容量改用 `overflowKeys` 后，`cache.js:25,44,53,71,107,142` 的旧 `totalBytes` 只在维护自身，容量决策只读 L36–40 的条目集合。全局属性名校验无法归因这些特定接口。
5. **必须留下良好的修改空间 · FAIL。** 缓存容量算法与页键已复用，冷却事实仍分为 `refresh.js:123–128,150–157` 的独立重试时间和 `port-pool.js:182–186` 的实际可用时间。两个写冷却处、两层期限和 F-04 的错误资格结果表明变更容易再次漂移。F-07 的空作用域又在出网边界被解释成重新询问当前会话，造成同一请求出现授权键与实际凭据两份事实。

### 收口

F-01 的「实例验收未贯穿正式下载」与 F-02 的「待核验事实在本进程重新获准后无恢复入口」自 r1、r2 至本轮仍有直接证据，达到 `REVIEW.md` §4.1 的同根因三轮熔断线。定向、全量与四支校验器均通过。六项原阻断仍有未闭合的义务，当前候选未达到收口判据。

CLOSING29_AUDIT_R3: FAIL
