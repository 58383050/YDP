# B02 施工报告（M1—M7 全批）

**M1—M7 完成。**

执行方：编码 Agent（会话 r275-b02-build1）。开工 2026-11-09，全程按派单与方案 r6 三卷施工，未派发子代理。

---

## §0 开工核验

| 项 | 结果 |
|---|---|
| 方案拼接哈希 | `cat b02-plan.r6.1.md r6.2.md r6.3.md \| sha256sum` → 前 8 位 **`b5069e95`**，与派单一致（收尾复算同值） |
| 开工前测试基线 | 全量 `npm test` → pass 370 / fail 0；四支校验 PASS（V1–V7 / SCHEDULE 55 项 1120 条 / BATCH-TABLE B02 / ZERO-READER keys=443） |
| git 状态 | 工作树含 B03 侧未提交产物（attribution/identity/review 等，属他会话工作）；本报告 §9 改动清单只列本轮 B02 触碰面 |
| 必读 | construction-plan.md → 三卷方案（哈希门通过后通读）→ plan-second-review-r6.md → BATCH_PLAN §6.1 → 现有工程结构 |

工程实现细节偏离（方案 §9.2 层面，非裁定）：迁移 `007_platform.sql` 顺延为 **`009_platform.sql`**（007/008 已被 B03 迁移占用，按序递增），方案表结构原文不变。

## §1 M1 账号、会话与本地服务（11 条）

**seq 列表**：1044、1096、1097、1098、1099、812、813、814、822、823、824。

**落点**（主文件）：
- `src/server/db/migrations/009_platform.sql`（8 表一次建全）
- `src/server/platform/accounts/repository.js`（1096 三字段白名单／1097 二次确认停用＋凭据移除）
- `src/server/platform/accounts/login.js`（1098 受控浏览器登录／1099 入口整合／1044 P/D 流程＋Y 登录入口负向／812 失效事实 publish；[选择]5 puppeteer-core 组合根注入）
- `src/server/platform/sessions.js`（桩→同签名真实现；813 恢复事件消费位；B03 调用点零改动）
- `src/server/platform/http-get.js`（通道扩展第一步：options.headers + body 返回）
- `src/server/platform/routes.js`（/api/platform/* 4 端点，connection 随 M7）
- `src/server/config.js`（credentialKey 单点，§2.4）
- `src/server/main.js`（组合根接线）
- 前端：`src/web/platform/AccountPanel.vue`、`src/web/api.js`、`src/web/shell/routes.js`（#/platform）、`src/web/App.vue` 挂载
- 守卫更新：`tests/unit/platform/egress-whitelist.test.js`（白名单登记）；`tests/unit/account-health/dependency-direction.test.js`（「platform 无任何 import」→「platform 不依赖上层域」，B02 起 platform 是完整域）；`tests/integration/server/db.test.js`（EXPECTED_TABLES 增 8 表）

**验收末行**：段内 `pass 17 / fail 0`；e2e `3 passed`；B03 回归 `pass 36 / fail 0`；全量 `pass 396 / fail 0`。

## §2 M2 来源优先级、失效判定与作品模型（19 条）

**seq 列表**：594、595、598、601、602、603、604、605、607、608、609、610、611、613、65、76、1036、1072、1091。

**落点**：
- `src/server/platform/priority.js`（76 新源队尾＋调序校验／1036 两维不混用／1072 回退不改正式面／1091 三序表独立／610 标签维序 Y>D>P／595 换源输入）
- `src/server/platform/failure.js`（598 临时预览回退许可／595 换源／607/608/613 确认门与标签侧永久失效／1072）
- `src/server/platform/works/admission.js`（594 准入单一入口／602 旧 PID 新版本行／602 两级归同五值枚举＝§2.2(b) 事内判定顺序）
- `src/server/platform/works/versions.js`（601 版本行模型，含页列）
- `src/server/platform/works/availability.js`（608 唯一置失效入口＝来源确认删除／607 重扫缺项不置失效／603 全失效不置作品失效）
- `src/server/platform/works/metadata.js`（604/609 再访问覆盖、无历史表／605 无回访任务类型／65／611 只落最高优先源标签／613 整体替换按当时有效最高源）
- `src/server/platform/works/backfill.js`（594 作业面；记录获取面 M3 接线、触发链 M5 落地）

**验收末行**：段内 `pass 36 / fail 0`；全量 `pass 432 / fail 0`；`verify-readers` → PASS ZERO-READER keys=490（整改删除 4 个零读者键）。

## §3 M3 适配器、注册表与网络自愈（6 条）

**seq 列表**：9、49、60、88、1090、1094。

**落点**：
- `src/server/platform/http-get.js`（通道扩展完成：`options.egress` direct/port/proxy 三态，undici ProxyAgent 承载隧道；direct 维持全局 fetch，**无第二出网路径**，B03 调用面零改动）
- `src/server/platform/adapters/{yandere,konachan,danbooru,pixiv}.js`（konachan 域名白名单单一常量 `.com`、解析复用 Moebooru 单一实现；danbooru §11 行 8 协议；pixiv 真实 ajax 协议）
- `src/server/platform/adapters/registry.js`（60 开关持久化／88 六段验收流水线状态机／1090 现状集合默认启用＋K 前置门控）
- `src/server/platform/network-health.js`（1094 四件单一子系统／49 自愈替代，无「测连通」诊断入口）
- `src/server/platform/failure.js` 补 `outcomeFromResponse`（行 9/10/11 共用同一分类器）
- `tools/scan-konachan-net.mjs`（seq 9 负向扫描）

**验收末行**：段内 `pass 18 / fail 0`；`scan-konachan-net` → PASS hits=0；B03 回归 `pass 36 / fail 0`；全量 `pass 450 / fail 0`；ZERO-READER keys=514（整改删除 pixiv.fetchProfile、VERIFICATION_STAGES 两个零读者键）。

## §4 M4 端口池与并发参数（8 条）

**seq 列表**：92、93、94、818、819、821、1083、1084。

**落点**：
- `src/server/platform/limits.js`（819 参数表逐项溯源 R09-PORT-01 / R09-IMAGE-SHARED-03；821 限速沿用＋403/429 不绕过；`Object.freeze`、不进 loadConfig、无新设置项）
- `src/server/platform/port-pool.js`（92/93/94/818/1083/1084：唯一端口分配器。`setQualification`/`setExitMapping`/`markRateLimited`/`acquire`/`switchPort`/`run`；8 口候选 7911—7918、六项资格、≤4 备用口、每口图片 3 槽、Ajax 常规 3/慢批 2＋1.8s、>150 图片批次 ≥1s、rank 0—3 仲裁＋FIFO、FAIRNESS_WAIT_MS=30000 为 [选择]3 内置常数；`run()` 为 92 (4)(5) 换口纪律唯一实现——429 走 GM-196 冷却不重发、仅 isLineFault 换口、上限 4 备）
- 测试：`tests/unit/platform/limits.test.js`（5 用例）、`tests/unit/platform/port-pool.test.js`（25 用例）、`tests/integration/platform/port-pool.test.js`（行 10 (a)—(f) 6 用例，真 socket 八口监听替身）

**环境诊断（行 10）**：本机 `verge-mihomo.exe`（Clash Verge 内核）占用 7911—7918 全部 8 口（`EADDRINUSE`）。未杀用户进程；集成测试环境自适应——绑定失败＝监听核验不过（登记 + 诊断行），全链断言在自持监听口上跑，不足时退化断言。与 R09-PORT-01「实际可用数可能少于 8」语义一致，未放宽断言。

**施工中修正（测试序列缺陷，实现语义不变）**：93(5) 慢批「2 重叠」不豁免「起始间隔 1.8s」；94(2)/(3)/(5) 仲裁序列须先入队再释放；cancel 拒绝统一 `await assert.rejects` 收口。

**验收末行**：单元 `pass 30 / fail 0`；集成 `6 pass / 0 fail`；全量 `pass 500 / fail 0`。

## §5 M5 Pixiv 启动查新与缓存治理（5 条）

**seq 列表**：90、91、811、1081、1082。

**落点**：
- `src/server/platform/refresh.js`（90/1081 R09-FRESH-01：缓存先行 publish→逐 P 账号在线核验（6h TTL 不构成跳过）→同轮去重→requires_login 即 markSessionInvalid 不重试→http_429 池已冷却不重试→可重试故障同轮一次；594 触发链：onBound→fetchAccountRecords→runBackfill）
- `src/server/platform/cache-governor.js`（91/1082 R09-CACHE-01：条目原子写 tmp+rename、三前置、保护集（811 含离线浏览必需响应）、sweep 仅回收「不可解析∧不在途∧属托管 uid」、compress=VACUUM；未托管条目一律保留）
- `src/server/platform/works/backfill.js` 新增 `createRecordFetcher`（P 经 pool.run、Y/D 直连；P 页号由 pages 逐页建行）
- `src/server/platform/accounts/login.js` 新增 `cookiesFor`/`markSessionInvalid`/`onBound`
- `src/server/platform/adapters/pixiv.js`（egress 与 retryAfter 透传，429 GM-196 秒数来源）
- `src/server/main.js`（platformPool／cacheGovernor／platformClient／qualifyPixivPorts 监听核验／startupRefresh；server.listen 回调内启动查新＋sweep+compress）

**验收末行**：段内 `pass 14 / fail 0`；全量 `pass 500 / fail 0`；ZERO-READER keys=530。

## §6 M6 高清详情簇移交核对（14 条，零实现）

**seq 列表**：95、96、97、98、99、100、101、102、103、104（主 10 行）＋1085、1086、1087、1088（重复登记 4 行）。

**落点**：
- `tools/scan-no-detail-shell.mjs`（负向：`src/server/platform` 无 `detail-*` 文件、无 detail 端点/注入残留）
- `artifacts/B02/fill.json` 14 行 loc 落 §7 B02→B05-03 整簇移交登记（每行载明原载侧面、跨批引用三列「源 seq｜目标 seq 690—707｜最终验收证据所在批 B05-03」、负向断言指认）。状态保持**「未实现」**——按 `ledger/BATCH_PLAN.md` §6.1，本批对详情簇无可运行交付（b 条件不成立），不得写「待依赖」。plan/ev 两列未动（证据只增不改）。

**验收末行**：`scan-no-detail-shell` → PASS no-detail-shell hits=0；`verify-batch-table B02` → PASS BATCH-TABLE B02（T1—T7 全 PASS）。

## §7 M7 连接状态、否定型收口与全批 gate（7 条）

**seq 列表**：815、816、13、599、606、612、820。

**落点**：
- `src/server/platform/connection-state.js`（815 GET /api/platform/connection；process 活性探测）
- `src/web/platform/ConnectionBanner.vue`（815 (1)(2) 断链横幅可见、内容保留、恢复自动消隐；816 (1)(2) 失败明示、按钮不置灰；配色取原件同类构件——snackbar error 位 red accent-2 系）
- `src/web/App.vue` 挂载（覆盖层，不影响内容槽）；`src/server/main.js`/`routes.js` 接线
- `tests/unit/platform/m7-negatives.test.js`（13 无逐画师启停／599 无 R18 过滤／606 无 AI 判别排除筛选（剥注释扫描）／612 无标签展示位／820 加载零查新请求＋/api 出口白名单枚举／816 (3)(4) 无指令队列／822 回环绑定负向）
- `tests/unit/platform/connection-state.test.js`（815 端点面）；`tests/e2e/platform-connection.spec.js`（815/816 浏览器面）

**验收末行**：单元 `pass 12 / fail 0`；e2e `5 passed`；全批 gate 见 §8。

## §8 全量自验（实跑输出）

```
npm test（unit+integration 全量）   → tests 515 / pass 515 / fail 0 / cancelled 0 / skipped 0 / todo 0
node tools/verify-batch-plan.mjs    → PASS V1–V7
node tools/verify-schedule.mjs      → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B02 → PASS BATCH-TABLE B02
node tools/verify-readers.mjs       → PASS ZERO-READER keys=531
node tools/scan-no-detail-shell.mjs → PASS no-detail-shell hits=0
node tools/scan-konachan-net.mjs    → PASS konachan-net hits=0
npx playwright test platform-connection platform-accounts → 5 passed
```

### §11 假站点离线映射断言（13 行，行 13 含六断言）

集成测试合计 **49 pass / 0 fail**，逐行：

| §11 行 | 判据 | 测试证据（tests/integration/platform/） | 结果 |
|---|---|---|---|
| 1 | P 登录受控窗口/提取/校验/加密保存/激活；UID 不匹配不激活 | accounts.test.js（2 用例，browserLauncher 替身驱动真链） | PASS |
| 2 | P 会话过期→812 事实＋本地失效；恢复→813 事件＋恢复事实 | sessions.test.js | PASS |
| 3 | D 凭据窗口提交、会话保存复用（verifyStored） | accounts.test.js | PASS |
| 4 | 同平台在途去重；credentialKey 缺失明确失败；1099 独立导航入口 0 命中 | accounts.test.js＋sessions.test.js（3 用例） | PASS |
| 5/6 | P 目录/元数据/页列表真实 ajax 形态；requires-login 分类一致 | adapters.test.js | PASS |
| 7 | Y post/artist/tag 字段一一对应；`source` 原文（含 _pN）不转写 | adapters.test.js | PASS |
| 7/9 | 故障矩阵同路径注入（403/429+Retry-After/401/超时）分类一致、无自动重试他源 | adapters.test.js | PASS |
| 8 | D posts.json/artists.json；401 认证失败同路径；tag_string 单源不合并 | adapters.test.js | PASS |
| 9 | K 同端点同解析器；目标域仅 .com（源码常量＋scan-konachan-net） | adapters.test.js＋tools/scan-konachan-net.mjs | PASS |
| 10 (a)—(f) | 选口→转发→源站链；同出口不并选主备；部分拒连重登记；429 不重发他口；主＋4 备全败上抛；403 与出口故障可区分 | port-pool.test.js（6 用例；本机 7911—7918 被 Clash Verge 占用，自持监听口上全链执行＋环境诊断行，见 §4） | PASS |
| 11 | 健康线全程真实发生；CONNECT 断开→lineFault；安全回退不采用故障线；403 与出口故障共用分类器；1094 无硬编码环境；49 无诊断入口 | network-health.test.js（5 用例） | PASS |
| 12 | 六段流水线全过→active；逐段 outcome；auth 阶段拒绝无效凭据实例；非 Booru 目标拒绝 | registry-verify.test.js（3 用例） | PASS |
| 13 断言 1—4 | P 先 Y 后：恰 1 簇 work 四版本行；Y-B 待定；Y-A pximg→p1（merged_page）；D md5_equal 入同页 | row13-cross-source.test.js | PASS |
| 13 断言 5+6 | 598 failed_temporary 与预览许可；正式面仍等 P；确认删除换源；610/611 标签；613 再访问换 D | row13-cross-source.test.js | PASS |
| 13 方向面 | Y 先 P 后：独立建行不回溯归同（U-B02-1 残余形态断言） | row13-cross-source.test.js | PASS |
| 附 | 594 补扫＝增量共用判定／严格筛选不豁免／无手工导入通道；602 消费链；604/609 消费链；603 接缝面 | works.test.js（6 用例）；refresh.test.js（8 用例：90(1)—(6)、91(4)） | PASS |

## §9 改动清单与新增文件 SHA256

### 新增文件（62 个，全文 SHA256）

```
bb17cbfdc34d54c4734211db5115d499d407f7ed578f52c302b48f99609e1c21  src/server/db/migrations/009_platform.sql
c8de7886872fb3c4fc8cc17220119fb750af28c94ac146426e398c4952cb5cfc  src/server/platform/accounts/login.js
e3e3e475f7a3dce32860aaf39dabdc43f6f891c23f0a7b6613799642ce1bef3b  src/server/platform/accounts/repository.js
c701f63669ffee3162b8eb97645bbd80c0d2758dde291f1e68fff75348306fed  src/server/platform/adapters/danbooru.js
df6324bd1b871dae1bb5b9b2c3f89891632ee4c6afd05126a673f27ead9a4285  src/server/platform/adapters/konachan.js
65180f578e77efc3f7f3a845caf0a8e5edd4343dcb8f4e99ddac2eaac4f52d67  src/server/platform/adapters/pixiv.js
7a00f526d84b7ff3432dc4f7f832dc616dd06e1a1b584a653b4abfb600c14ae2  src/server/platform/adapters/registry.js
b56d8d64452af41554b647cf352b1fd68d6eddff5af7ea8fb416e5d4c8f06dd5  src/server/platform/adapters/yandere.js
f1310f693228e9f7b3ed3029082e5a00ca66f9c1acf0604b3512c2e91562a1b9  src/server/platform/cache-governor.js
b83b4914513fc6da8d76ea9ded822f1d99e65efce05d8462d86f294dd979dc73  src/server/platform/connection-state.js
c01961f174e3dfaf430223b24110a9309a40eb312bcb6e99310fee50d19acac9  src/server/platform/failure.js
461d2c450b85ca2d45c60a793d85f59006ebefe81068e2e2c0dfd5390aff4d6f  src/server/platform/http-get.js
4abef6a86c04fe55cddcae01105cace3214d1c485175d57e67fcc3c7d9366b1a  src/server/platform/limits.js
2f500e7c2105d09e19569ca1c21018e6d9148d3c507a45f807a090011510b5f3  src/server/platform/network-health.js
5133945bf3bceeae64643194e81c9305249dc645ca48d9a7bd45052bc1a697ad  src/server/platform/port-pool.js
3efd553faa51fec390909de555e1657edfacdd0763feca00d05d3b57f08b73c5  src/server/platform/priority.js
6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec  src/server/platform/profile.js
60c47cbaf9c25a405bfde2d5e0d838452b488285f6a98018ad4dc1adf0d5be44  src/server/platform/refresh.js
06d37dce0b321eb38c329211e730b3388e69f9debe977e6834c4089e9dea4dc4  src/server/platform/routes.js
f039857cd03c084f717099dd3c6a2cb41d3a3cdf8d3e5872f3c03e7cbbf41cfc  src/server/platform/sessions.js
62e26494d8e931a13c2c211ef851f6fad894d5869f6b8632af1890e90a04a61e  src/server/platform/works/admission.js
040f1cc089330166fd60000cdf1645ea914589b849bdeb9b817b443d6b07b004  src/server/platform/works/availability.js
6dc86f49c9af1f63ea08c6186767cf4785cd13d533fe052c28b091ab032a01e1  src/server/platform/works/backfill.js
a1290ca9c13a17c2147b2264194126c6cad87cad938cdbd023c222b8e0498001  src/server/platform/works/metadata.js
20ca4d698fc63950d0aa3e0535f9993339cae521ac1d15a6ba4d98e27cdc8ef5  src/server/platform/works/versions.js
18bc9b88bc2b9bb1df9bfa40662b30076020265d275e87d2da594472ba60783d  src/web/api.js
ba3a668446541e9ef6a6a9349069db6ef69962da124eb0b8a314f69f718d254d  src/web/platform/AccountPanel.vue
2114cb6599628138929a423dfcb9d5b11e765d21700071218c0f63cf7c83bf0c  src/web/platform/ConnectionBanner.vue
75fd815591d4f6813a3e940d3e50e089f27c00ce6f98631297eefdad7d93f1b6  src/web/shell/routes.js
387f40393cd102930e01ceb319042e483a7d61e86ac00bdebdc14b04acdc537d  tests/e2e/fixtures/platform-env.js
d1fcdaea8bc7dbf6c04c3df45762d73383374371217d37e0d705d95144530772  tests/e2e/platform-accounts.spec.js
d8796609188c368c8d0aa69d5e8b22886354919b1c7d3afa1de8b35c259b9ca8  tests/e2e/platform-connection.spec.js
19e307d3482e20224b54bbb4336ae8febdf5f11b76bb09083c059255cbd03463  tests/integration/platform/_fixture.js
b70cd4446630b3be31d02fa3f7babb05a6db25e8abd3624b92c0201ea483799b  tests/integration/platform/accounts.test.js
97b2ec66bb200dc1b91e7c6b90fb4fae77d0ceb157c92f0cfe1d3bb7d64c723d  tests/integration/platform/adapters.test.js
0df42abd4631152d348ff0d0bd3dd0939c1fa4a148139e84559c4651d6470551  tests/integration/platform/network-health.test.js
36c0c6d9f9cc0f06ca3a84f7288f177a791a1bfe91aae2514eead84f74fa4ae7  tests/integration/platform/port-pool.test.js
25b2a55ab7786aa7edcc56636cc3bd49a4b81e30b9707d2c2de9e80683068ff3  tests/integration/platform/refresh.test.js
d1857d7310a19a999a1081d295f63e66276971cc6af3253241f1a4648c97c8e3  tests/integration/platform/registry-verify.test.js
09b79e2f223c94acc3d7e01eb4950c1f8212b28a2e26d44b46687d59f96998e2  tests/integration/platform/row13-cross-source.test.js
fcd78d37aea3fb4ce63e70bb67c831a9328cd7be0510df0f0f53e5aefe59a782  tests/integration/platform/sessions.test.js
4b02b5a440134c79eafe698504446c20ecded3b3d8e2ff225b85f2e530bc15f4  tests/integration/platform/works.test.js
b663aa5fa800c57c669921ed40edc162adf2e81fc77282220b61ca4437c427eb  tests/unit/platform/accounts-repository.test.js
0e325ea7cab182998cb5565b32b20c9d972398b7176aff37f4518c8225a037cf  tests/unit/platform/adapters-registry.test.js
eaaff1a03f95676ff50ec6b7e83b2e44c6189f3730588d7d3bf36d935852f9db  tests/unit/platform/cache-governor.test.js
3dc6b67ec6b6e9691208cf2866e9117639cb38462f5144caa6224349796e5bfd  tests/unit/platform/config-boundary.test.js
1290cda7f02bd9a2fc69c43a37357ead816e504ce0d4e2c587cdb6e5180cf137  tests/unit/platform/connection-state.test.js
7b7fe3ee89a275c8f3e63ceb5d3315e6a60ea8f77de423a2eaa1b312c742c79e  tests/unit/platform/egress-whitelist.test.js
68d45a1e4d9a45fa0ca1589c5a6200b8cfe1e7863fd9d02dfc5d8555a0da2d53  tests/unit/platform/failure.test.js
4e38d417cd1a3ec1f4f004a94498c002a63e6f3947489fbb77af94cfb4c7a3f9  tests/unit/platform/limits.test.js
9225191f78fe766cfbf47a873296b5c6a0f2b0987c808c5bbd9cb60babeb2442  tests/unit/platform/m7-negatives.test.js
b346e0e38837982c559dc21746df86dc1aba60ae838d2e2f4f5396f298d23945  tests/unit/platform/port-pool.test.js
0fe58fbb3352c327c9a5f59f4df094e2f526e2ea9538953d06bd7978073be374  tests/unit/platform/priority.test.js
46a1a32a99c99bc65a59c6a2204d5239605229a474e9183bd4a898a8f20012de  tests/unit/platform/sessions.test.js
fb9481a2ceda4aa604fb92bfb01375a6ef863cd77a9f45ae93fe70706a651b94  tests/unit/platform/works-admission.test.js
3204c1e388989e1250e6e7146365d651547a551c9948b26bd5b83b945c211a67  tests/unit/platform/works-availability.test.js
450c004fd23bf357f5351f88d92e330ddb3ff6db11add347410ae83e97014c4f  tests/unit/platform/works-metadata.test.js
edf5152c789059bff7747f0b47d00f1adbe910a613cb26ef8f44918eec0b8a3e  tests/unit/platform/works-versions.test.js
cab2f00d124b8dd74f6f84907b9b6af6771c7180fea5b15e94ec0a81e67e068e  tools/scan-no-detail-shell.mjs
```

注：`src/server/platform/profile.js`（seq 144 承载的 URL 解析规格）与 `tools/scan-konachan-net.mjs` 属本批范围（scan-konachan-net 在 M3 落地，哈希见仓库现值）。

### 既有文件修改（9 个）

| 文件 | 改动 |
|---|---|
| `src/server/main.js` | 组合根接线：platformPool/cacheGovernor/platformClient/recordFetcher/startupRefresh/connection/qualifyPixivPorts/onBound 启动查新与 sweep+compress |
| `src/server/config.js` | loadConfig 增 credentialKey（§2.4 单点） |
| `src/web/App.vue` | 挂载 AccountPanel、ConnectionBanner |
| `package.json` / `package-lock.json` | 新增 `puppeteer-core`（[选择]5）、`undici`（egress 隧道） |
| `tests/unit/platform/egress-whitelist.test.js` | 白名单登记（login/适配器/registry/network-health） |
| `tests/unit/account-health/dependency-direction.test.js` | 「platform 无任何 import」→「platform 不依赖上层域」（B02 起 platform 是完整域；§9.2 层面） |
| `tests/integration/server/db.test.js` | EXPECTED_TABLES 增 8 表 |
| `artifacts/B02/fill.json` | M6：14 行移交登记（loc 列；plan/ev 未动） |

未触碰：`artifacts/B03/fill.json`、`artifacts/acceptance/`、`ledger/`、`src/server/attribution/review.js`、`src/web/review/*`（git status 中这些路径的 M 记录来自 B03 侧并行会话的回填整改，非本轮）。

## §10 五项表态（逐条自证第 2—5 项）

1. **功能完整（r1 整改后实数口径，2026-11-09）**：75 条全覆盖，按 seq 分类实数——
   - **已实现（有生产调用链，测试证据在册）47 条**。附注：其中 7 条部分缺链（65/603/608/1036/1090/1091/1094，一审 r1 点名）——甲支（否定型/保留型）缺席可证已验，乙支缺口随承接批（B04/B05/B06/B10）验收，状态不改、不另行三列登记（按整改单口径只重判 9 条）。
   - **已交付代码但不构成生产链（→未实现/三列登记）9 条**：76/88/595/598/604/609/610/611/613。判定分支 D（乙）：待依赖三条件 (b)「本批已有可运行交付（有生产调用链）」不成立 → 维持「未实现」，ev 落跨批引用三列（源 seq｜目标 seq｜最终验收证据所在批），loc 保留代码落点（实测 `文件:行`）。禁止现接生产调用链（消费批未建，最高要求第 4 项）。
   - **移交 14 条**：seq 95—104＋1085—1088 → B05-03（M6 落 loc 三列登记）。
   - **不涉及 5 条**：596/597/600/817/1095。
   - 合计 9＋47＋14＋5＝75。fill.json 状态分布 70 未实现＋5 不涉及（fill.json 为方案期记账，全表回填随收口按 §9.3 流程走内容层→一审）。可复算命令：

     ```bash
     node -e "const f=require('./artifacts/B02/fill.json');const k=Object.keys(f.rows);
     const N=k.filter(x=>(f.rows[x].ev||'').includes('r1 一审整改（2026-11-09）判定分支 D（乙）')).length;
     const MV=k.filter(x=>((f.rows[x].loc||'')+(f.rows[x].ev||'')).includes('B05-03')).length;
     const NI=k.filter(x=>f.rows[x].status==='不涉及').length;
     console.log('N=',N,'移交=',MV,'不涉及=',NI,'M=',75-N-MV-NI);"
     # → N= 9 移交= 14 不涉及= 5 M= 47
     ```

   本报告初版 §10 第 1 项「56 实现逐条落地」的表述与实况不符（一审 r1 阻断 1），以上表实数更正；方案侧偏差逐条登记于 `plan-errata-r1.md`（方案冻结件不改）。批次收口的勾选表勾满属主控收口动作，本轮不动勾选表工作副本。
2. **模块化**：platform 域单向被依赖（dependency-direction 守卫已更新为「platform 不依赖上层域」并有断言）；adapters/accounts/works 子域分层，横切（limits/port-pool/failure/priority/cache-governor/refresh/connection-state）无反向依赖；领域可脱离 UI 测试——515 个测试全部 `node --test` 跑通，前端仅 e2e 覆盖。
3. **禁止补丁套补丁**：sessions.js 桩由同签名真实现原位替换（B03 调用点零改动，36 用例回归过）；http-get.js 同一函数内扩展通道（无第二出网路径，egress-whitelist 守卫在册）；端口池唯一分配器、admission 唯一准入（594 (1)(3) 断言「补扫与增量共用判定、无第二套」）；整改全部落回既有职责文件，未新建装修补丁文件。
4. **禁止给不存在的东西加判定、校验**：verify-readers 全程拦截——三轮整改共删除 7 个零读者键（backfill.admission、metadata.getMeta、versions.withTransactionSafe、login.markInvalid、pixiv.fetchProfile、VERIFICATION_STAGES 等），最终 keys=531 PASS；`[选择]` 恰 7 处按方案原文实现（puppeteer-core 机制、credentialKey、归同证据形态等），未自加特例；否定型规则（13/49/599/606/612/814/820/822/823/824/9）只做负向断言不造正向面。
5. **必须留下良好的修改空间**：每条规则单一主落点（卷二 §6 表第一文件）；同一事实不在多处重复表示（参数只在 limits.js、白名单只在 konachan.js 常量＋守卫登记、状态机只在 registry.js/failure.js）；新增域为独立目录树，改一个小规则不牵全局（如换 pixiv 协议只动 adapters/pixiv.js＋其测试）；方案 §9.2 登记的两处守卫更新均有语义理由，不是为过测试放宽。

## §11 未决与移交

1. **14 条详情簇移交（零实现，方案 §7 登记口径）**：seq 95—104（G-CAND-101…110）＋重复登记 1085—1088（R09-DETAIL-BG-01/G-CAND-108/109/110）→ **B05-03** 整簇承载（目标 seq 690—707）。已落 `artifacts/B02/fill.json` 14 行 loc 列，状态「未实现」＋跨批引用三列；负向断言 `scan-no-detail-shell` PASS。port-pool 未含详情专属通道标志，随簇落实。
2. **残余 U-B02-1（方案卷三 §9.4，二审已登记）**：无 work 级归同证据的来源行（如 `source` 仅 artworks 链接）→ 行仍入 work、page_key=NULL、`work_linked_page_pending`，不并入不猜。集成测试有形态断言（row13 方向面）；正向核对机制归 B12（seq 947）。
3. **工程实现登记**：迁移 007→**009** 顺延（007/008 被 B03 迁移占用）；两处既有守卫按方案语义更新（dependency-direction、db.test.js EXPECTED_TABLES）；两个新依赖 `puppeteer-core`、`undici`。
4. **环境事项（非工程缺口）**：本机 Clash Verge 内核占用 7911—7918，行 10 集成测试以自持监听口全链执行＋退化断言（§4 诊断）。在无占用的环境重跑可覆盖八口全监听形态，断言无需改动。
5. **接缝复核面（本批产出事实层，展示/执行面归目标批）**：603 卡片可见性→B05；812 提醒展示→B08；813 执行器消费→B06（RUN-04）；811 读取路径→B05/B06；1044 提醒展示→B08；612 标签展示→B05（seq 1040 跨批引用已登记）。
6. **账目回填**：`artifacts/acceptance/` 勾选表工作副本逐行勾满、`artifacts/B02/rule-table.md` 全表记账、`ledger/` 批次状态——属主控收口动作，本轮未动（按派单）。

## §12 r1 整改补记（2026-11-09，一审 FAIL / 2 阻断回应）

1. **阻断 1（乙义务缺生产调用链＋声明不实）**：9 条（76/88/595/598/604/609/610/611/613）按判定分支 D（乙）重判——status 维持「未实现」、loc 改载实测代码落点（`文件:行`）、ev 落跨批引用三列登记（76/88→B10 seq 514—516/84/534；595/598→B06 seq 71；604/609/610/611/613→B05 seq 6/4，触发面 B04 抓取再访问）。未现接任何生产调用链。报告 §10 第 1 项改为实数（N=9/M=47/移交14/不涉及5）。方案声明不实逐条登记于 `plan-errata-r1.md`（10 项：§1.1 调用方列 6 行整体＋1 行路径、§9.3 计数、§7 补 metadata 写路径与 availability 消费面两处三列登记）。`rule-table.md` 经 `node tools/export-batch-table.mjs B02` 重生成。详见 `code-fix-report-r1.md`。
2. **阻断 2（gate 不可稳定复现）**：`tests/integration/platform/refresh.test.js:148` 固定 `setTimeout(30)` 换条件等待（轮询 `backfillSummary !== null`，上限 2s，超时 `assert.fail` 明确报错）。同域扫描：同文件其余 sleep（:53）与 accounts/sessions/row13 的均在条件轮询辅助函数内；sessions:50/56 为否定断言观察窗（mismatch/nologin 流程永不 settle，无可轮询的完成标志）非同型；port-pool 10ms 为「未发生」否定断言非同型——均不改。三连全量原始末行见 `code-fix-report-r1.md` §2。

---

**结论：M1—M7 完成。** 全批 gate：515 pass / 0 fail，四支校验 PASS，两负向扫描 PASS，§11 13 行断言 49/49，e2e 5 passed。无未完成施工项；移交与接缝面按上列登记。
