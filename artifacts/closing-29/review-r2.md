# CLOSING-29 独立二审 r2

按上一轮独立报告 `artifacts/closing-29/review.md` 核查 F-01 至 F-08、r2 整改差异及直接消费方。候选以 `256f6a5eeab1879c566c39f10041622962b3c806` 为 HEAD。按 r1 同一口径，对相对 HEAD 变更的 104 个源码、测试和账目文件按路径排序，以 UTF-8 路径、NUL、文件 SHA-256 原始摘要依次输入 SHA-256，得到 `47bbe1a407456bb83fabad35ac9d34e9ed6e3a171a2935e8ea65db4072e11446`。验证使用本地夹具。

## 1. 独立门禁

| 命令或检查 | 独立结果 |
| --- | --- |
| 定向 `node --test --test-concurrency=1 --test-reporter=tap <55 个文件>` | 186 tests / 186 pass / 0 fail / 0 skipped，45,957.7192 ms，exit 0 |
| 启动核验与端口池直接消费方 5 个测试文件，同参数串行 | 22 tests / 22 pass / 0 fail / 0 skipped，5,059.7105 ms，exit 0 |
| 全量 `node --test --test-concurrency=1 --test-reporter=tap` | 2870 tests / 2869 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo，888,338.1464 ms，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖 |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01`，含本单同步 seq 536 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2019` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102、G=536、nonG=572、old_implementation_payloads=0 |
| 钩子后缀扫描 `src/`、`tests/` | `SCANNED=1483 CODE_COUNT=0 MAX=19926` |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r2.md` | `OK artifacts/closing-29/dispatch-review-r2.md (11 lines)` |
| `node tools/scan-konachan-net.mjs` | `PASS konachan-net hits=0` |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |

定向范围包括 `tests/integration/platform` 内 seq 49、60、88、90、92–94、1098 和 `registry-verify`，`tests/integration/preview` 全目录测试，以及图像格式 77、封面缓存 741、启动 517、来源排序 516、DPY 恢复 758 和相关平台、仲裁单元测试。另跑启动失效处理 seq 812、`refresh.test.js`、`refresh-verify.test.js`、`refresh-challenge.test.js` 和 `port-pool.test.js`，均位于 `tests/integration/platform/`。

全量唯一跳过项为「r5 B1 监听不过」。TAP 原因是全部候选口被外部占用时无法构造该用例环境。全量结束后复算 104 文件，候选指纹与开审一致。

## 2. F-01 至 F-08 复核

原文行号均指 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。红态核对使用 `artifacts/closing-29/rem-r2-red.log` 与 r1 的复现记录。绿态和下列追加反例独立运行。

### F-01 · 未闭合 · seq 60、76、88 · 验收与真实业务链脱节

G94 原文 L576 要求作品、画师和抓取下载全流程验收。r2 已接入真实适配器和正式下载的解码尺寸准入。`88-instance-real-verification.test.mjs:69,79` 两条从误判通过转为拒绝无效图像和不可解析画师正文。新增阻断证据出在 r2 接入的真实适配器分支（`REVIEW.md` §1.1）。

- `src/server/platform/adapters/registry.js:133–147` 校验初次匿名请求的作品形状，却在 L166–178 消费另一请求的适配器结果。适配器 `src/server/platform/adapters/yandere.js:75–92` 将该作品缺失的 ID 映射为字符串 `undefined`。注册过程只检查首行存在和 `fileUrl`，L203–209 仍据此启用。
- 以真实 HTTP 夹具和迁移后的内存库调用 `createAdapterRegistry(db).runVerification('X', origin)`。初次作品列表含 ID，`api_version=2` 的实际适配器响应删除该 ID，原图使用可解码的 1700×770 PNG，画师响应有效。实际 `F01_WORK_ID {"adaptedPostHasId":false,"passed":true,"state":"active","requests":["/post.json","/post.json","/post.json","/post.json","/original","/artist.json","/tag.json"]}`。
- 现行路径在 `registry.js:41–48,178–199` 下载样本到临时文件、校验后立即删除，再探测画师和标签。生产正式下载另经 `src/server/download/domain.js:103–125` 装配传输、出站提交与落盘，实例验收仍未运行该链。G65/G82 的启用及三序资格继续继承这一验收结论。

### F-02 · 未闭合 · seq 90 · 合规冷却结束后没有同轮恢复

G96 原文 L588 明确要求把失败交给退避、持续重试与异常恢复，失败重试属于同一轮（`REVIEW.md` §1.1）。`90-startup-refresh-recovery.test.mjs:7` 的红态为没有恢复事件，绿态证明预置事实可在下一次启动重新排序并核验。

- 实际 429 从 `src/server/platform/refresh.js:119–121` 返回 `retryable:false`。L144–167 写 pending 后结束同轮。新增的回读入口只在 L171–176 的 `startRound`，其产品调用点只有 `src/server/wiring/startup-jobs.js:60`。`src/server/platform/cache-maintenance.js:2–10` 只读取在途缓存键。重新获准或冷却期结束无唤醒入口。
- 以迁移后的内存库、真实端口池和可控时钟启动 1 个管理账号。第一次回 429、Retry-After 1 秒，下一次设为成功。推进时钟至 1001 ms 并让出事件循环，观察 `F02_RECOVERY {"pending":[{"accountUid":"777","reason":"http_429"}],"afterCooldown":1,"requestsAfterExplicitStartRound":2,"completedAfterExplicitStartRound":1,"events":["refresh_check_pending","refresh_check_recovered"]}`。第二次请求由实验显式再调 `startRound()` 触发。
- 启动恢复本身也有联动回归。L133 按 `item.recovered` 记恢复，L142 重排临时失败时丢弃该字段。预写一个 pending，夹具第一次回 503、同轮第二次成功。实际 `F02_RECOVERY_MARKER {"completed":1,"requestsAtFirstRound":2,"recoveredAtFirstRound":0,"resumed":[["777"],["777"]]}`，已完成的旧事实再次进入下一轮恢复。

### F-03 · 未闭合 · seq 94 · 新读面无法反映实际准入等待和传输进度

G100 原文 L612 要求可观测队列状态和进度（`REVIEW.md` §1.1）。`94-detail-queue-observable.test.mjs:9,38` 从读面缺失转绿，覆盖详情内部预算占满时的排位，以及路由转发固定替身的状态。

- `src/server/http/routes.js:142–149,237–239` 将真实队列状态装进生产路由。队列在调用 loader 前即改为 `running`（`src/server/preview/detail-queue.js:32–38`），实际 Ajax 槽等待发生在 `src/server/preview/detail-channel.js:18–39`。`detail-queue.js:126–139` 的投影只看外层状态与排入时刻，无法跟踪真正的入场和进度。
- 用真池占满一口三 Ajax 槽，提交当前高清详情，从实际 `createPreviewRoutes` 的状态 handler 读取。实际 `F03_QUEUE {"upstreamStarted":false,"state":"running","position":null,"current":true,"running":1,"waiting":0,"queuedForMs":1}`。此时仍无高清请求派发。这是本轮 Ajax 准入与新增读面的联动缺口。

### F-04 · 未闭合 · seq 92、93、95–99 · 并发等待者在冷却登记前获准

G98–G105 保留 GM-196。现有红→绿证明第四个 Ajax 在槽满时等待、已验 Cookie 随 grant 到达适配器、带 Retry-After 的 429 会登记冷却。`95-detail-admission.test.mjs:18,40,50` 的 429 断言发生在当前详情 run 返回之后，未覆盖已经排队的消费者。

- `src/server/preview/detail-channel.js:45–55` 先 `grant.release()` 再处理 429。真实 `src/server/platform/port-pool.js:171–177,207–230` 在释放时同步仲裁并兑现等待者，导致同一口的冷却生效前已授下一请求（`REVIEW.md` §1.1、§1.2）。
- 真池只资格化 7911，二个普通 Ajax 与一个详情占满三槽，再让另一个 Ajax 排队。详情回 `http_429`、Retry-After 30 秒。实际 `F04_COOLDOWN {"outcome":"http_429","cooling":true,"grantForAlreadyWaiting":true}`。已获准消费者持有该端口及 Cookie，释放后的冷却检查无法撤回已交付的 grant。

### F-05 · 闭合 · seq 95、96、99 · 当前详情脱离普通预取等待

`95-prefetch-promotion.test.mjs:8` 红态只启动 `ordinary`，独立定向中绿态证实同一作品页的普通预取仍在途时，实际 cache 与 detail queue 已启动详情 loader，普通预取释放前详情完成。生产路径由 `src/server/preview/routes.js:39–42,60–68` 分流，`src/server/preview/cache.js:23,80–82,110–126` 为两类 loader 分开记录在途任务，共用同一已完成缓存。相关多页和普通三槽回归通过。

### F-06 · 未闭合 · seq 100、101、1086–1088 · 未解码完整的字节仍可命中，磁盘缓存越过容量

G106–G110 原文 L648–672 约束完整校验、过期回收及退出保留。红态失败的 `1087-complete-cache-persist.test.mjs:19,38` 独立复跑通过，证明新实例可复用已存条目，以及 `text/plain` 不再写缓存。以下反例仍阻断（`REVIEW.md` §1.1、§1.2、§1.5）。

- `src/server/preview/hd.js:73–82,153–158` 凭格式嗅探通过即返回 `ok`。用本地 HTTP 夹具为 Pixiv 适配器返回仅含 PNG 签名的 8 字节响应，走真实 HD 与 cache 两次读取。同一字节交给 `src/server/image/format.js:368` 的 `decodeProbe(bytes, {full:true})`。实际 `F06_INCOMPLETE {"fullDecode":"download_not_image","firstOk":true,"secondOk":true,"contentType":"image/png","bytes":8,"requests":1}`。这次命中既不完整也未经解码，仍开始了有效期。
- 新磁盘载体只按键读取。`src/server/preview/cache.js:31–41,56–67,89–102` 仅对内存中出现过的键计容量和回收，`src/server/preview/cache-store.js:22–59` 没有跨进程盘点或全盘上限。用真实 store 保存一张 96 B 的有效 PNG，上限 96 B / 1 条。调用 `clear()` 并重新构造 cache，时钟越过旧条目 TTL，打开另一 workId 后枚举磁盘。实际 `F06_STORE_LIMIT {"configuredBytes":96,"totalBytes":192,"binFiles":2,"oldEntryExpired":true}`。旧条目即使已过期也会占用容量，生产设置无法限制这一部分。
- 直接消费方 seq 77。改动后的 `hd.js:75–77` 识别动画时设置 `reason:animatable_excluded`，但 Pixiv 专属调用 L114–122 只转发 `outcome/retryAfter`，`src/server/preview/routes.js:43–46` 由此返回通用 502。用本地 CONNECT 夹具送出 ugoira ZIP 响应，由测试 grant 驱动真实 Pixiv 详情通道、HD、cache 和路由 handler，实测 `F06_PIXIV_U_GO_IRA {"bytesAnimatable":true,"status":502,"payload":{"error":"preview_fetch_failed","outcome":"error"}}`。`77-static-avif-chain.test.js:202,229–238,253–258` 仅覆盖 Y 的高清入口，故仍全绿。

### F-07 · 未闭合 · seq 95、99、1088 · 生产队列键与实际取图授权脱节

G101、G105、G110 原文 L618、L642、L672 要求按授权作用域和页版本识别工作与可信缓存。r2 补了 `content_key` 和版本入键。独立绿态通过 `1088-inflight-version-race.test.mjs:10,32,43`。整改红日志中该文件报 `ERR_MODULE_NOT_FOUND`，只证明缺少新增模块。r1 报告已有版本变动后旧字节被写成新版本的行为反例。

- `src/server/http/routes.js:136–149` 和 `src/server/preview/routes.js:28–30` 在入队时捕获 scope，`detail-queue.js:36–38` 已传递它。`src/server/preview/hd.js:85–86,110–115,140–141` 丢弃该作用域，实际入场重新读当前会话。以真实端口池分别资格化 u1 的 7911 与 u2 的 7912，二项占满详情预算，第三项按 `P:u1` 入队。切换测试会话至 u2 后释放预算，适配器替身记录真池实际交付的端口和 Cookie。实际 `F07_SCOPE_REAL_POOL {"queuedScope":"P:u1","preSwitch":"waiting_current","upstream":[{"pid":"3","cookies":"fixture-port-u2","port":7912}]}`。成功字节会按原 `P:u1` 键缓存（`REVIEW.md` §1.1、§1.2）。
- 生产 `argsOf` 总传显式版本。`src/server/preview/cache.js:51–54,86–103` 完成时使用同一个 `args.version` 优先的表达式，取不到已变化的现行版本。用显式 v1 发起请求，完成前将权威版本切为 v2，经实际缓存记录 store 写入。实际 `F07_EXPLICIT_VERSION {"current":"v2","writes":[{"key":"P:u1#4##v1","version":"v1"}]}`。新键确实隔离 v2 的直接命中，仍未执行报告声称的旧结果拒写。回归用例 :23 未携带显式版本，与生产请求不同。

### F-08 · 闭合 · seq 536、95–98 · 原公开面和无读者字段已处理

`536-public-surface.test.mjs:9` 的红态多出 `get`。当前 `src/server/arbitration/pending-queue.js:72–81` 只公开 `add/resolve/list`，三个生产消费者在 `src/server/arbitration/routes.js:9–23`，公开面守卫和旧路由回归通过。详情结果由 Promise 交付（`src/server/preview/detail-queue.js:26–29,99–109`），`task.result` 已移除。`enqueuedAt`、`current` 在 L126–139 由状态读面消费，其实际等待和进度语义见 F-03。

## 3. 账目与五项最高要求

以生成器在内存重算 B01、B02 的规则对照表，`RULE_TABLE_MATCH B01 equal=true`、`RULE_TABLE_MATCH B02 equal=true`。F-01、F-02、F-03、F-04、F-06、F-07 涉及的直接整改记录仍标为已实现。已逐字段核对其中 seq 88、90、94、95、1087、1088 的矩阵与 fill，ID、实现位置、证据与状态均相同。两载体内容依赖同一批旧锚点。例如矩阵第 96 行把 `preview/routes.js:67–75` 标为 leave，r2 该处是预取尾部与状态入口，leave 在 L83–92。第 104 行把 `cache.js:93–97` 标为清理已完成字节，r2 的清理在 L131–136，且保留持久已完成条目。账目仍需与最终功能证据同步（`REVIEW.md` §1.1）。

1. **功能完整 · FAIL。** F-01、F-02、F-03、F-04、F-06 与 F-07 的义务仍有独立反例。归属快照在内存生成，`modules=495 seq=294/20 missing=0 state=28`，表明本轮范围的 20 个 seq 皆可按命名找到用例。
2. **模块化 · FAIL。** 路由、缓存、详情调度与端口池通过导出接口装配。核对新增代码和调用方，未见新增 `extends` 或未登记模块级可变状态，相关登记仍在 `src/server/main.js:69` 与 `src/server/platform/port-pool.js:56`。类型后缀、体积门禁通过。端口冷却与下一槽仲裁的职责分落在详情通道和端口池，F-04 证明处理次序无法保证。校验入口与真实适配器的作品处理也未统一，见 F-01。
3. **禁止补丁套补丁 · FAIL。** F-01 的裸协议形状校验和实际适配器读取可以产生相反的作品验收结论。429 在 `src/server/preview/detail-channel.js:52–56` 与 `src/server/platform/port-pool.js:371–376` 分别解释并登记，F-04 的下一槽提前发放仍存在。
4. **禁止给不存在的东西加判定、校验 · FAIL。** F-08 原公开面已缩减。F-01 的 r2 实现在 `src/server/platform/adapters/registry.js:52–55,183–185` 新增公开的 `verifyOriginal` 注入项。`rg -n -U 'createAdapterRegistry\([\s\S]{0,70}' src tests` 与 `rg -n '\bverifyOriginal\b' src/server/platform tests/unit/platform tests/integration/platform` 的调用清单中，生产与测试均走同一默认实现，覆盖参数没有调用方（`REVIEW.md` §1.4）。
5. **必须留下良好的修改空间 · FAIL。** 页键及内容版本格式已集中。授权仍在入队和出网两次独立采样，缓存的文件和内存逐出事实也缺少共同容量统计，F-06、F-07 已分别观察到漂移。

## 4. 结论

原问题闭合 2/8。F-05、F-08 闭合。F-01、F-02、F-03、F-04、F-06、F-07 各有实际运行反例。全部要求的测试与机械门禁跑完，独立复现仍表明当前候选未达到最高要求。提交索引无变更。

CLOSING29_AUDIT_R2: FAIL
