# CLOSING-29 整改 r3 报告

- 批次：B02；同步 seq 1098。本单涉及 seq 88 / 90 / 94 / 95 / 100 / 101 / 1087 / 1088 的回归。
- 输入：`artifacts/closing-29/review-r2.md` §2 F-01—F-08。
- 范围：F-01、F-02、F-03、F-04、F-06、F-07。**F-05、F-08 已闭合，未改动。**
- 交付顺序：用例（红）→ 实现（绿）→ 全量回归。本报告落盘，**未提交 git**。
- 红态：`artifacts/closing-29/rem-r3-red.log`（13 tests / 1 pass / 12 fail）。
- 定向绿态：`artifacts/closing-29/rem-r3-targeted-green.log`（13 tests / 13 pass / 0 fail）。
- 全量：`artifacts/closing-29/rem-r3-full.log`（2883 tests / 2882 pass / 0 fail / 1 skipped）。

## 1. F-01 · seq 60、76、88 · 验收与真实适配器/下载链统一

**根因**：协议段校验初次匿名请求的裸正文形状，原图段却消费另一次适配器请求；适配器把缺失的
`id` 映射成字符串 `'undefined'`，注册仍据首行存在与 `fileUrl` 启用。原图字节只落临时文件做
解码准入，未运行正式下载的传输→落盘链；工厂另保留无调用方的 `verifyOriginal` 注入项。

**改法**

- `src/server/platform/adapters/yandere.js:76-88`：`fetchPosts` 增加 `shape`
  （`array` / `wrapped` / `invalid`）。正文既非数组也无 `posts` 数组＝协议不兼容；空数组仍是
  合法协议下的空结果，两者不再混为一谈。
- `src/server/platform/adapters/registry.js:122-137`：协议段直接消费真实适配器的
  `fetchPosts({limit:1})` 结果；`shape==='invalid'`、或适配器产出的作品缺 `sourcePid` /
  为 `'undefined'` 时拒绝为 `protocol_compat`。原图段与全流程段复用同一份 `work`。
- `src/server/platform/adapters/registry.js:162-181`：原图段改为运行正式下载链：
  `createHttpTransfer` + `createOriginalSink` + `verifyStreamed: assertOriginalFileAdmission`；
  验证通过后丢弃临时暂存，临时目录整体清理。失败经 `outcomeOfDownloadError` 统一分类，
  解码/动图拒绝映射为 `invalid_image_bytes`。
- `src/server/platform/adapters/registry.js:42`：工厂不再接受 `verifyOriginal` 注入项；
  源码中不再出现该标识（用例守卫）。
- `src/server/download/transfer.js:11-25`：把取件错误→outcome 分类导出为
  `outcomeOfDownloadError`，`run()` 与实例验收共用同一实现，不各写一套。

**回归用例**

- `tests/integration/platform/88-adapter-work-identity.test.mjs:70` 适配器丢 `id` 不得通过。
- `:79` 只有 PNG 签名、不能完整解码不得通过原图段。
- `:92` 工厂不再保留无调用方的 `verifyOriginal`。
- 既有 `88-instance-real-verification`（3）、`88-instance-registration`（6）、
  `registry-verify`（3）全部保持通过。

红态：`:70` 误判 `passed:true`、`:79` 误判 `passed:true`；绿态：上述 15 条 15 pass。

## 2. F-02 · seq 90 · 429 冷却后同轮恢复，恢复标记不丢

**根因**：429 返回 `retryable:false`，写 pending 后结束同轮；可重试失败同轮重排时丢弃
`recovered`，已恢复账号会在下一轮再次进入恢复链。

**改法**

- `src/server/platform/refresh.js:120-129`：429 返回 `retryAfterMs`（取自 `Retry-After`），
  仍不换口、不立即齐射。
- `src/server/platform/refresh.js:150-167`：新增轮内 `state.retries`；429 项记录到期时刻，
  可重试失败同轮重排时**携带 `recovered`**。
- `src/server/platform/refresh.js:176-186`：队列清空后取最早到期项，等待冷却结束再并回队列，
  外层 `for(;;)` 继续同一轮；重试仍受「每账号最多一次」约束。
- `src/server/platform/refresh.js:63` / `:212` / `:238`：`pendingRecovery()` 继续在
  `startRound()` 消费 `refresh_check_pending`，恢复账号排到队首并发布
  `refresh_recovery_resumed`；`retries` 随轮次状态创建与释放。

**回归用例**

- `tests/integration/platform/90-startup-refresh-cooldown.test.mjs:24` 429 冷却后同轮重试一次，
  等待时长取自 `Retry-After`，不写 pending。
- `:50` 恢复账号同轮临时失败重排后仍保留 recovered，成功后登记且下一轮不再恢复。
- 既有 `90-startup-refresh-recovery.test.mjs` 1/1 通过。

红态：两条分别 `4 !== 2`（把新发现作品的记录请求误计入）与恢复标记丢失；绿态：2/2 pass。

## 3. F-03 · seq 94 · 高清等待的真实可观测队列状态与进度

**根因**：队列在调用 loader 前即置 `running`，真实 Ajax 槽等待发生在详情通道；读面只看外层
状态与入队时刻，看不到准入等待与上游是否已开始。

**改法**

- `src/server/preview/detail-queue.js:32-46`：任务启动时置 `phase='starting'`，构造
  `report(patch)` 接收取图层的进度上报（phase / position / port），并随 `fetchDetail` 传入。
- `src/server/preview/detail-queue.js:135-160`：`status()` 返回 `phase`、
  `admissionPosition`、`upstreamStarted`；`phase==='admission'` 时状态投影为
  `waiting_admission`，位置函数在读取时求值。
- `src/server/preview/detail-channel.js:38,45`：准入前上报 `phase:'admission'` 与真实排队位，
  拿到 grant 后上报 `phase:'fetching'` 与端口。
- `src/server/preview/hd.js:147`：`fetchViaDetail` 把 `ctx.report` 作为详情通道第三参，
  读面与真实执行同源。

**回归用例**

- `tests/integration/preview/94-detail-admission-observable.test.mjs:19` 真池 3 槽占满时
  `phase='admission'`、`state='waiting_admission'`、`upstreamStarted=false`、位置为 0。
- `:48` 取图层把准入/传输进度交给详情队列。

红态：读面仍报 `running`、`upstreamStarted=false` 但无准入相位；绿态：2/2 pass。

## 4. F-04 · seq 92、93、95—99 · 429 冷却与下一槽仲裁统一入口

**根因**：详情通道先释放槽位再处理 429；`port-pool` 在释放时同步仲裁，已排队消费者在冷却
生效前拿到同一口。429 的冷却登记在详情通道与端口池两处分别解释。

**改法**

- `src/server/platform/port-pool.js:182-195`：新增 `settleGrant(task, s, result)` 作为结算
  唯一入口——429 先写 `cooldownUntil`，再 `releaseSlot→arbitrate`；成功事实也只在此登记；
  返回 `done/stop/switch`。
- `src/server/platform/port-pool.js:197-213`：`makeGrant` 暴露 `release(result)` 与
  `position()`；`release` 只结算一次。
- `src/server/platform/port-pool.js:384-420`：`run()` 改为 `grantResult.release(res)` 后按
  `verdict.outcome` 分支，删除 run 内的重复 429 登记。
- `src/server/preview/detail-channel.js:53`：详情只调 `grant.release(result)`，本文件不再
  解释/登记 429。
- `src/server/cover/fetcher.js:61`、`src/server/download/transfer.js:122,128`：封面与正式
  原图同走该结算口，成功登记与 429 冷却不再分散。

**回归用例**

- `tests/integration/preview/95-cooldown-arbitration.test.mjs:18` 同口已排队消费者不得在
  冷却登记前获授。
- 既有 `95-detail-admission`、`95-detail-direct`、`port-pool-switch`、
  `port-pool-eligibility`、平台池消费方用例全部通过。

红态：`grantForAlreadyWaiting=true`；绿态：1/1 pass；定向池与消费方用例 24/24 pass
（`artifacts/closing-29/rem-r3-targeted-pool.log`）。

## 5. F-06 · seq 100、101、1086—1088 · 完整解码与文件/内存共用容量

**根因**：取图层凭格式嗅探即返回 `ok`，8 字节 PNG 签名也能命中并开始 24h 有效期；磁盘载体
只按键读取，没有跨进程盘点/全盘上限，过期旧条目继续占盘；动画排除原因在 Pixiv 专属包装层
被丢掉，路由回 502。

**改法**

- `src/server/preview/hd.js:100-125`（远端）与 `:175-195`（本地）：字节一律
  `decodeProbe(bytes, {full:true})`；只有签名的半截字节/不可解码 → `invalid_image_bytes`。
  运行期缺解码器（`DECODER_UNAVAILABLE`，格式已知但无法完整校验）→ 返回原字节但标记
  `cacheable:false`，不得当作已校验缓存。
- `src/server/preview/hd.js:36-50`：`failureOf` 保留内层 `reason/outcome/retryable/
  skipFailure/retryAfter`；动画排除 `reason:'animatable_excluded'` 穿过详情通道到路由 415。
- `src/server/preview/cache-capacity.js:3-17`：新增 `overflowKeys`，内存与磁盘共用同一
  条目数/字节数逐出算法。
- `src/server/preview/cache.js:32-44,96-110,145`：内存逐出改用 `overflowKeys`；写入后与构造
  时调用 `store.enforce`；`result.cacheable===false` 不写缓存。
- `src/server/preview/cache-store.js:80-105`：`enforce` 全盘盘点——先清过期，再按 mtime 最旧
  优先逐出；`read()` 命中刷新 mtime，容量统计只认这一处次序。

**回归用例**

- `tests/integration/preview/1087-complete-cache-capacity.test.mjs:42` 仅 PNG 签名不得入缓存。
- `:66` 文件 store 与内存共用 `maxEntries/maxBytes`，过期旧条目不得占盘。
- `:95` 动画排除原因穿过详情通道到路由 415。
- `tests/integration/image/80-static-formats-chain.test.js` 7/7（静态 JXL 在无 libjxl 时
  仍返回原字节、但不作为已校验缓存）。
- `tests/integration/preview/hd-fetch.test.js` 15/15（夹具改为 sharp 生成的完整可解码字节）。

红态：签名字节 `firstOk=true`、磁盘 2 条 192 B 超 96 B 上限、ugoira 路由 502；绿态：上述
25 条 25 pass。

## 6. F-07 · seq 95、99、1088 · 授权单次采样并随版本贯穿

**根因**：路由入队时捕获的 scope 在 `hd` 取图层被丢弃，实际入场重读当前会话；缓存完成时
优先使用入队时的显式 `args.version`，权威版本变化后仍把旧结果写成旧键。

**改法**

- `src/server/http/routes.js:136-139`：`previewScope` 在请求边界采样一次
  `P:<accountUid>`；`preview/routes.js:28-30` 的 `argsOf` 把它随 work/page/version 一起入队。
- `src/server/preview/detail-queue.js:38-44`：scope 原样随任务传给取图层。
- `src/server/preview/hd.js:56-60`：任务账号优先取入队 scope；仅缺 scope 的旧调用在本次取图
  边界采样当前会话一次。
- `src/server/preview/hd.js:61-68`：无 grant Cookie 时，若存在 scope 且当前会话账号不匹配，
  该候选不可用；详情/普通预取都使用 scope 账号选口，不再按当前会话换账号。
- `src/server/preview/cache.js:58-60,96-99`：键含 scope+版本；完成时以
  `versionOf(args)` 重算权威版本，与发起版本不一致即拒写（显式版本请求同样适用）。

**回归用例**

- `tests/integration/preview/1088-scope-single-sample.test.mjs:12` 显式 v1 在途、权威版本变
  v2 时不写任何缓存键，下一次重新取图。
- `:40` 详情出网使用入队 `P:u1` 的 Cookie/端口 7911，不读当前会话 u2，也不牵连 u2 的端口。

红态：旧版本写入 `v1` 键、详情实际走 7912/u2；绿态：2/2 pass。

## 7. 旧断言与夹具更新（行为变更说明）

- `tests/integration/platform/refresh.test.js` 90(5)b 与
  `refresh-challenge.test.js` 429+challenge：旧断言为「429 后只发 1 次、冷却 1 条」。G-CAND-96
  原文要求失败重试属于同一轮，本单实现为冷却到期后同轮重试一次，因此断言改为 2 次请求、
  2 条冷却记录（第二次仍 429 后交退避，pending 仍为 `http_429`）。这是原文义务的直接体现，
  不是放宽断言。
- `tests/integration/preview/hd-fetch.test.js`：旧夹具只有 PNG/JPEG 签名；F-06 要求完整解码，
  夹具改为 sharp 生成的完整可解码字节，断言语义不变。
- `tests/integration/platform/93-shared-three-slots-consumers.test.mjs`：未带 scope 的预取
  通过 `accountUidAtBoundary` 采样当前会话一次，池任务账号仍为 `u1`，同账号隔离不变。

## 8. 最高要求第 2—5 项自证

| 项 | 第 2 项 模块化 | 第 3 项 禁补丁套补丁 | 第 4 项 禁无主判定 | 第 5 项 修改空间 |
| --- | --- | --- | --- | --- |
| F-01 | registry→download 只调导出接口（`createHttpTransfer`/`createOriginalSink`/`assertOriginalFileAdmission`）；适配器只管解析、registry 只管验收编排、transfer 只管取件 | 协议段与原图段消费同一 `work`；无第二套形状校验或第二套下载实现 | 删除无调用方 `verifyOriginal`；新增 `shape` 有真实消费方；无不可达分支 | 只新增一个适配器字段并复用正式下载链，未复制下载逻辑 |
| F-02 | 轮内 `retries` 随 `round` 生命周期；refresh 仍是单模块 | 429 冷却仍只由端口池登记，refresh 只等待 `Retry-After`，不另设冷却 | `retries` 仅由 429 分支写入、drain 消费；无新公开面 | 复用既有 state 结构，新增一个数组，不触碰 login/pool |
| F-03 | 队列只持有调度状态，进度由取图层 `report` 上报，职责分离 | 读面与真实执行同源，无第二套估算/轮询 | `phase/admissionPosition/upstreamStarted` 均有路由与用例消费 | 只加三个状态字段与一个上报函数 |
| F-04 | 结算唯一入口 `makeGrant.release`；detail/cover/transfer 只调用它 | 删除详情通道的 429 登记，冷却只在 `port-pool` | `release` 返回 verdict 被三个消费方真实使用，无重复 `markRateLimited` | 一处 `settleGrant`，消费方只替换调用方式 |
| F-06 | 容量算法独立 `cache-capacity.js`；hd 只做解码判定；store 只管落盘 | 内存与磁盘共用同一逐出算法，无第二套容量统计/解码探测 | `cacheable` 由 hd 产出、cache 消费；`DECODER_UNAVAILABLE` 是既有错误码的导出，有真实消费方 | 新增一个纯函数模块，不复制 store 逻辑 |
| F-07 | scope 在路由边界采样，经 queue 原样传递，hd 只消费 | 版本拒写复用 `versionOf` 单一权威，无第二套版本比较 | `accountUidAtBoundary` 只对缺 scope 的旧调用兜底一次，有池消费方用例 | 只改任务账号来源与缓存完成判定 |

## 9. 门禁结果

| 项目 | 实际结果 |
| --- | --- |
| 红态定向 | 13 tests / 1 pass / 12 fail（`rem-r3-red.log`） |
| 绿态定向 | 13 tests / 13 pass / 0 fail（`rem-r3-targeted-green.log`） |
| 全量 `node --test --test-concurrency=1` | 2883 tests / 2882 pass / **0 fail** / 1 skipped（`rem-r3-full.log`；跳过项为环境不可构造的 r5 B1 监听） |
| 单文件体积 | `CODE_COUNT=0`，`MAX=19926` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2020` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files=102、G=536、old_implementation_payloads=0） |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-rem-r3.md` | `OK (11 lines)` |
| `git diff --check`（src/tests/closing-29） | exit 0 |

**结论**：F-01、F-02、F-03、F-04、F-06、F-07 均按根因重设计并通过红→绿回归；F-05、F-08
未改动。工作区未提交 git。
