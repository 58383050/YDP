# B02 施工进度（抗中断：每完成一个里程碑立即追加本文件）

- 执行开始：2026-11-09。方案哈希开工自算＝`b5069e95`（拼接 r6.1+6.2+6.3，与派单一致）。
- 开工基线：全量测试 370 pass / 0 fail；四支校验 PASS（V1–V7 / SCHEDULE 55 项 1120 条 / BATCH-TABLE B02 / ZERO-READER 443）。

## M1 完成（2026-11-09）

改动文件：
- 新增 `src/server/db/migrations/009_platform.sql`（方案原文写 007，007/008 已被 B03 迁移占用，按序递增顺延为 009；属方案 §9.2 工程实现细节，不涉裁定；§2.1 全部 8 表一次建全）
- 新增 `src/server/platform/accounts/repository.js`（1096/1097 存储面）
- 新增 `src/server/platform/accounts/login.js`（1098/1099/1044/812；[选择]5 受控浏览器＝puppeteer-core 连本机 Chrome/Edge；browserLauncher 为组合根注入模式依赖，测试注入替身驱动同一条「提取→校验→加密保存→激活」链）
- 重写 `src/server/platform/sessions.js`（桩删除→真实现；usableSession 签名不变；813 恢复事件消费位）
- 扩展 `src/server/platform/http-get.js`（§1.4 通道扩展第一步：options.headers + 返回 body；egress 随 M3；probe-runner 调用面零改动）
- 新增 `src/server/platform/routes.js`（/api/platform/* 5 端点中的 4 个；connection 端点随 M7 接线）
- `src/server/config.js`：loadConfig 新增 credentialKey（env 覆盖文件键；§2.4 单点）
- `src/server/main.js`：组合根接线（platformRepo/platformLogin/publishLoginFact 注入位/813 消费位）
- `package.json`：新增 puppeteer-core（[选择]5）
- 前端：新增 `src/web/platform/AccountPanel.vue`（原生 HTML+原件构件 CSS，与 ReviewWorkbench 同型）、新增 `src/web/api.js`（fetch 字面量守卫合规）、`src/web/shell/routes.js` 增加 #/platform 精确形态、`src/web/App.vue` 挂载
- 出网白名单登记更新：`tests/unit/platform/egress-whitelist.test.js`（accounts/login.js）
- 既有守卫按方案语义更新（登记为 B02 改动）：`tests/unit/account-health/dependency-direction.test.js`「platform 无任何 import」→「platform 不依赖上层域」（B02 起 platform 是完整域，B03 时代断言已过时）；`tests/integration/server/db.test.js` EXPECTED_TABLES 增 8 表
- 新增测试：unit（accounts-repository/sessions/config-boundary）、integration（platform/_fixture + accounts + sessions，真实 socket 假 P/D 站点）、e2e（fixtures/platform-env + platform-accounts.spec.js）

验收命令末行：
- `node --test tests/unit/platform/accounts*.test.js tests/integration/platform/{accounts,sessions}*.test.js` → pass 17 / fail 0
- e2e `npx playwright test tests/e2e/platform-accounts.spec.js` → 3 passed
- B03 回归 `node --test "tests/integration/account-health/*.test.js"` → pass 36 / fail 0
- 全量 `npm test` → pass 396 / fail 0

剩余项：无（M1 范围内）。

## M3 完成（2026-11-09）

改动文件：
- `src/server/platform/http-get.js`：§1.4 通道扩展完成（options.egress direct/port/proxy 三态；undici ProxyAgent 承载隧道——传输层选型属 §9.2 工程细节，direct 路径维持全局 fetch、B03 调用面零改动）
- 新增 `src/server/platform/adapters/yandere.js`（Moebooru 家族唯一解析器；Y 目标域常量）
- 新增 `src/server/platform/adapters/konachan.js`（域名白名单单一常量 .com；解析复用 yandere.js——§11 行 9 同端点同解析器）
- 新增 `src/server/platform/adapters/danbooru.js`（§11 行 8 协议）
- 新增 `src/server/platform/adapters/pixiv.js`（§11 行 5/6/13 真实 ajax 协议；fetchProfile 留待 M5 消费时落——第 4 项无调用方不预置）
- 新增 `src/server/platform/adapters/registry.js`（60/88/1090：状态机 active/pending_verification/disabled + 六段验收流水线）
- 新增 `src/server/platform/network-health.js`（1094/49：四件同一子系统、isLineFault、pickHealthyLine 安全回退）
- `src/server/platform/failure.js`：补 outcomeFromResponse（§11 行 9/10/11 共用同一分类器）
- 新增 `tools/scan-konachan-net.mjs`（seq 9 判据 (1) 负向扫描）
- `package.json`：新增 undici（egress 隧道实现）
- 出网白名单登记：login/pixiv/yandere/danbooru/registry/network-health
- 测试：unit adapters-registry；integration adapters（行 7/8/9 协议+故障矩阵）、network-health（行 11）、registry-verify（行 12）；夹具扩展 fakeMoebooru/fakeProxyLine（CONNECT+绝对形态双模式）/假 P/D 数据端点
- verify-readers 整改：删除 pixiv.fetchProfile（M5 消费时落）、registry.VERIFICATION_STAGES 导出（阶段名经验证结果断言）

验收命令末行：
- `node --test tests/unit/platform/adapters*.test.js tests/integration/platform/network-health*.test.js` 相关段 → pass 18 / fail 0
- `node tools/scan-konachan-net.mjs` → PASS konachan-net hits=0
- B03 回归 → pass 36 / fail 0
- 全量 `npm test` → pass 450 / fail 0；`verify-readers` → PASS ZERO-READER keys=514

剩余项：M4（port-pool、limits）。

## M2 完成（2026-11-09）

改动文件：
- 新增 `src/server/platform/priority.js`（76/1036/1072/1091/610/611：三序表存储+解析、新源队尾、不可破坏子序列校验、已验收枚举、pick）
- 新增 `src/server/platform/failure.js`（598/595/607/608/613/1072：同页谓词、临时/永久分类、确认门、预览回退许可）
- 新增 `src/server/platform/works/admission.js`（594 准入面/602：准入单一入口、work 身份同事务创建、两级归同五值枚举）
- 新增 `src/server/platform/works/versions.js`（601：版本行模型）
- 新增 `src/server/platform/works/availability.js`（603/607/608：唯一置失效入口+确认门、failed_temporary/恢复、603 全失效判定）
- 新增 `src/server/platform/works/metadata.js`（604/605/609/65/611/613：当前值覆盖、无历史表、只落最高优先源标签）
- 新增 `src/server/platform/works/backfill.js`（594 作业面：绑定触发回捞，fetchRecords 由 M3 适配层接线）
- 测试：unit priority/failure/works-{admission,availability,metadata,versions} + integration works.test.js
- verify-readers 整改：删除 4 个零读者键（login.markInvalid 留待 M5 refresh 消费时加、backfill.admission、metadata.getMeta、versions.withTransactionSafe——最高要求第 4 项拦截）

里程碑内拆分登记：594 的「账号绑定完成回调 → backfill.runBackfill」组合根接线随 M5 refresh 落地（记录获取面 M3 适配层接线），本段完成作业循环+准入共用（594 (1)(2)(3)(5) 已验，触发链 M5 补全）。

验收命令末行：
- `node --test tests/unit/platform/{priority,failure,works}*.test.js tests/integration/platform/works*.test.js` → pass 36 / fail 0
- 全量 `npm test` → pass 432 / fail 0
- `node tools/verify-readers.mjs` → PASS ZERO-READER keys=490

剩余项：M3（http-get egress 扩展、adapters/*、registry、network-health、9/49 负向）。

## M4 完成（2026-11-09）

改动文件：
- 新增 `src/server/platform/limits.js`（818 (4)/821 (2)：LIMITS 冻结参数表，每键注释溯源 R09-PORT-01 / R09-IMAGE-SHARED-03；Object.freeze、不进 loadConfig）
- 新增 `src/server/platform/port-pool.js`（92/93/94/818/821/1083/1084：唯一端口分配器；setQualification/setExitMapping/markRateLimited/acquire/switchPort/run；仲裁 rank 0—3、FIFO、FAIRNESS_WAIT_MS=30000 为 [选择]3 内置常数；run() 为 92 (4)(5) 换口纪律唯一实现——429 走 GM-196 冷却不重发、仅 isLineFault 换口、上限 4 备）
- 新增 `tests/unit/platform/limits.test.js`（5 用例：键集封闭、取值对原文、例外不扩大、冻结+loadConfig 键集恰 7 项、限速键名 0 命中）
- 新增 `tests/unit/platform/port-pool.test.js`（25 用例，判据 92(1)—(7)/93(1)—(5)/94(1)—(5)(7)/818/821(3)；调度面枚举断言）
- 新增 `tests/integration/platform/port-pool.test.js`（行 10 (a)—(f) 6 用例；真 socket 八口监听替身）

环境诊断（行 10）：本机 `verge-mihomo.exe`（PID 14996，Clash Verge 内核）占用 7911—7918 全部 8 口，`EADDRINUSE`。按 R09-PORT-01「实际可用数可能少于 8」语义，集成测试改环境自适应：绑定失败＝监听核验不过（登记 `listener:false` + 诊断行），全链断言在自持监听口上跑；自持监听不足 2 口时执行退化断言并输出诊断。未杀用户进程、未放宽断言语义。

施工中修正（测试序列缺陷，实现语义不变）：93(5) 慢批「2 重叠」不豁免「起始间隔 1.8s」，第二路须先推进时钟；94(2)/(3)/(5) 预览须先入队再释放才能表达仲裁序；94(4) 须三路占满才能断言排队；cancel 拒绝统一 `await assert.rejects` 收口、`wait.then` 派生 Promise 补拒绝处理器（消除 unhandledRejection 泄漏）。

验收命令末行：
- `node --test tests/unit/platform/port-pool.test.js tests/unit/platform/limits.test.js` → tests 30 / **pass 30 / fail 0**（exit 0，无 unhandledRejection）
- `node --test tests/integration/platform/port-pool*.test.js` → 6 pass / 0 fail（含 6 条环境诊断行）
- 全量 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → **pass 500 / fail 0**

剩余项：无（M4 范围内）。

## M5 完成（2026-11-09）

改动文件：
- 新增 `src/server/platform/cache-governor.js`（91/1082 R09-CACHE-01：条目原子写 tmp+rename、三前置逐项证明、保护集、sweep 仅回收「不可解析∧不在途∧属托管 uid」、compress=VACUUM；未托管账号条目一律保留）
- 新增 `src/server/platform/refresh.js`（90/1081 R09-FRESH-01 + 594 触发链：startRound 缓存先行 publish→逐 P 账号在线核验（6h TTL 不构成跳过）→同轮去重（state.done 挂 done）→requires_login 即 markSessionInvalid 不重试→http_429 池已冷却不重试→可重试故障同轮一次；inFlightCacheKeys 供 sweep 保护集）
- `src/server/platform/works/backfill.js`：新增 `createRecordFetcher`（记录获取面：P 经 pool.run 走池、Y/D 直连；P 页号由 pages 逐页建行承载 originUrl）
- `src/server/platform/accounts/login.js`：新增 `cookiesFor(platform, accountUid)`（active+解密，失败 null）、`markSessionInvalid(platform)`（invalidateSession+publish login_invalidated）；`onBound` 回调（594 绑定完成触发位，异步派发不阻塞绑定链）
- `src/server/platform/adapters/pixiv.js`：getJson/fetchProfileAll/fetchIllust/fetchIllustPages 透传 egress 与 retryAfter（429 GM-196 秒数来源）
- `src/server/main.js`：组合根接线（platformPool/cacheGovernor/platformClient 按 source_adapter.target_domain 建 P/D/Y 客户端/qualifyPixivPorts net.connect 监听核验/platformLogin onBound→资格登记→fetchAccountRecords→runBackfill/recordFetcher/startupRefresh；server.listen 回调内启动查新 + sweep+compress）
- 测试：unit `cache-governor.test.js`（6 用例含 VACUUM 后 integrity_check=ok、面枚举）；integration `refresh.test.js`（8 用例：90(1)(2) 缓存先行+TTL+Cookie 归属、594 onBound 全链、90(4) 新发现准入、90(3) 同轮去重、90(5)a/b/c 三故障分支、90(6)+91(4) 否定面）；夹具 `_fixture.js` 增 profileAll429 独立路由与 cookie 日志

验收命令末行：
- `node --test tests/integration/platform/refresh.test.js tests/unit/platform/cache-governor.test.js` → **pass 14 / fail 0**
- 全量回归 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → **pass 500 / fail 0**
- `node tools/verify-readers.mjs` → PASS ZERO-READER keys=530
- `node tools/verify-batch-plan.mjs` → PASS V1–V7；`node tools/verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）；`node tools/verify-batch-table.mjs B02` → PASS BATCH-TABLE B02

剩余项：M6（详情簇移交核对、scan-no-detail-shell、BATCH-TABLE B02 复核）、M7（connection-state、13/599/606/612/820 负向、全批 gate）、§11 13 行断言、construction-report.md。

## M6 完成（2026-11-09）

改动文件：
- 新增 `tools/scan-no-detail-shell.mjs`（§8 M6 负向断言：src/server/platform 无 detail-* 文件、内容 `detail-` 命中 0、main.js 无 detail 模块 import/装配残留；port-pool 的 Ajax category 'detail' 为 seq 93 普通分账、无连字符，不在判据内）
- `artifacts/B02/fill.json`：seq 95—104、1085—1088 共 14 行 loc 落 §7 B02→B05 整簇移交登记（每行载明原载侧面、跨批引用三列「源 seq｜目标 seq 690—707｜最终验收证据所在批 B05-03」、负向断言指认）；状态保持「未实现」——按 `ledger/BATCH_PLAN.md` §6.1，本批对详情簇无可运行交付（b 条件不成立），不得写「待依赖」，只能「未实现」＋跨批引用登记。plan/ev 两列未动（证据只增不改）
- rule-table.md 全表记账（实现位置/证据/状态三列按实际产物回填）按「账目随施工同步：二审 PASS 即记账」流程随收口进行，不在施工段改动

验收命令末行：
- `node tools/scan-no-detail-shell.mjs` → **PASS no-detail-shell hits=0**
- `node tools/verify-batch-table.mjs B02` → **PASS BATCH-TABLE B02**（T1—T7 全 PASS）

剩余项：M7（connection-state + connection 端点接线 + ConnectionBanner + 13/599/606/612/820 负向 + 全批 gate）、§11 13 行断言、construction-report.md。

## M7 完成（2026-11-09）

改动文件：
- 新增 `src/server/platform/connection-state.js`（815：GET /api/platform/connection；process 活性探测，无假连接态）
- `src/server/main.js`：接线 connection 端点（registerConnectionRoute）
- `src/server/platform/routes.js`：connection 端点挂载位
- 新增 `src/web/platform/ConnectionBanner.vue`（815 (1)(2)：断链横幅可见、已渲染内容保留、恢复后自动消隐；816 (1)(2)：断链时按钮不置灰仍可点、点击失败明示非静默；配色取原件同类构件——Vuetify red accent-2 系 snackbar error 位，与原件 snackbar 通知构同型）
- `src/web/App.vue`：挂载 ConnectionBanner（覆盖层，不影响内容槽渲染）
- `tests/e2e/fixtures/platform-env.js`：夹具注入 connection 探测
- 新增 `tests/e2e/platform-connection.spec.js`（2 用例：815 (1)(2)、816 (1)(2)）
- 新增 `tests/unit/platform/connection-state.test.js`（5 用例：815 端点面）
- 新增 `tests/unit/platform/m7-negatives.test.js`（7 用例：13 无逐画师启停、599 无 R18 过滤、606 无 AI 判别/排除/筛选（剥注释扫描）、612 无标签展示位（B02 无卡片 UI 改动）、820 加载零查新请求（/api 出口白名单枚举）、816 (3)(4) 无指令队列、822 回环绑定负向）

验收命令末行：
- `node --test tests/unit/platform/connection-state.test.js tests/unit/platform/m7-negatives.test.js` → **pass 12 / fail 0**
- `npx playwright test tests/e2e/platform-connection.spec.js tests/e2e/platform-accounts.spec.js` → **5 passed**
- 全批 gate `npm test` → **tests 515 / pass 515 / fail 0**
- 四支校验：`verify-batch-plan` → PASS V1–V7；`verify-schedule` → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）；`verify-batch-table B02` → PASS BATCH-TABLE B02；`verify-readers` → PASS ZERO-READER keys=531
- 两扫描：`scan-no-detail-shell` → PASS hits=0；`scan-konachan-net` → PASS hits=0
- §11 13 行断言：49 个集成用例全 pass / 0 fail（行 1—4 登录链、行 5/6 P 取数、行 7/8/9 Y/D/K 协议、行 10 端口池传输面 (a)—(f)、行 11 健康线、行 12 验收流水线、行 13 六断言＋两方向面）

剩余项：construction-report.md（交付报告）。
