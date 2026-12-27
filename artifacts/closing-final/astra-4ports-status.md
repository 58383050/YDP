# Pixiv 四端口与平台账号状态排查

2026-12-13 19:13:17（北京时间）复核。**无法证明四个端口当前全部登录有效。** 运行实例只对管理页账号 #2 给出有效结论。#3 未知，另两个身份仅有端口记录。没有证据表明后三个登录已失效。已修复两个导致已保存账号漏显有效的原因，未重启或部署生产服务。

## 生产实测

用 Node 24.21.0 的 DatabaseSync 以 readOnly=true 打开 .data/r275.db，只查询表结构、账号和端口元数据。对 http://127.0.0.1:3001 只发 GET。下表以本地账号行号代替 UID。四个端口的实际 UID 各不相同，逐口 GET 返回的身份与库中记录 4/4 一致。

|端口|port_account 绑定|同 UID 的 platform_account|管理页 loginState|仪表盘 status / pixivState|
|---|---|---|---|---|
|7911|saved_account_id=2|#2 active|valid|idle / unknown|
|7912|独立登录，外键为空|#3 active|unknown|idle / unknown|
|7913|独立登录，外键为空|无|无该行|pending / unknown|
|7914|独立登录，外键为空|无|无该行|pending / unknown|

查询依据为 platform_account 中 platform='P' 的全部行，以及 port_account 以 saved_account_id 关联平台账号、独立登录以 account_uid 对照同平台身份的结果。仅有两条 P 站平台账号，均有已保存凭据。两表没有 last_verified_at 或 last_error 列。active 表示本地启用。port_observation 四口只有 exit-check，最新均为 ok、verified=1，分别在 18:55:30、18:55:30、19:02:36、19:05:16。该记录只证明出口检查成功。

- GET /api/platform/accounts 返回 HTTP 200，共三行，P 站两行各为 valid、unknown。GET /api/platform/ports 返回 HTTP 200，P 站候选 7911–7918 中仅 7911 有 savedAccountUid。GET /api/platform/ports/{port}/account 对四口均返回身份。
- GET /api/dashboard/ports 返回 HTTP 200，四口 states.observedAt 均为空。src/server/crawl/port-observer.js:334 和 port-observer-query.js:218 将路由未确认映射为 pending，该值不能判定登录失效。
- 未提取或重放生产会话，未通过代理向 Pixiv 发起新的带登录请求。现有 GET 未公开逐口会话核验结果。账号刷新 POST 是平台账号核验，可能更新登录事实，不能代替独立端口核验。未调用写接口、未修改生产库。四个端口的即时在线有效性仍待确认。

## 为什么只有一个有效状态

1. src/server/platform/accounts/repository.js:10 的 listAccounts 仅读启用的平台账号。src/server/platform/routes.js:83 等待启动恢复后逐账号判定，失效事实优先。src/web/platform/AccountPanel.vue:16–28、90、110、150 按平台分组，逐 UID 渲染状态并单独刷新。没有只显示第一行的前端截断。
2. src/server/platform/accounts/login.js:150 把独立端口登录保存在 port_account。7912 与 #3 同 UID 也不代表当前凭据相同。tests/integration/platform/1098-account-port-binding.test.mjs 已约束独立登录不得自动进入平台账号列表、同 UID 不得互相覆盖。本次保留该边界。src/server/platform/authorization.js:32 逐口取各自登录信息，port-qualification.js 走独立资格核验。
3. src/server/main.js:407 调用启动恢复。原 stored-session.js 在首个成功后停止，#2 的凭据更新时间较新，按 repository.js 的降序排在 #3 之前。这个路径能复现现场结果，缺少生产逐次核验日志，不能断言 #3 的远端结果。
4. 另一个可复现问题是导入成功后只激活当前会话，未将刚核验的凭据登记到逐账号记录。后一次登录替换当前会话时，前一账号随即回到 unknown。

## 修复与验证

先在 tests/integration/platform/504-account-login-state.test.mjs:35、41 增加两条用例。运行 node --test --test-name-pattern="504 importing|504 startup" tests/integration/platform/504-account-login-state.test.mjs，修复前 tests 2 / pass 0 / fail 2。第一条收到 777 unknown、888 valid，第二条仅核验 888，漏掉 777。

- seq 504、1098。src/server/platform/accounts/stored-session.js:26–35 对 P 站继续逐账号核验，首个通过的账号保持活动，后续成功只登记对应凭据。遇到核验中断仍停止。依据现有 1098 F-03 测试保留 D/Y 首个成功即结束的恢复行为。
- seq 504。src/server/platform/accounts/login.js:158–170 在平台登录事务成功后按已保存凭据版本登记核验结果。沿用原有逐账号失效、停用和凭据变更检查。该保存路径由各平台共用。未改 UI、数据库结构、生产数据或独立端口登录归属。
- 首轮平台回归 283 项中 2 失败。D 站 F-03 暴露了将全量核验扩展到其他平台的行为变化，已收窄至 P 站。另一个 835/946⑤ 模拟站点 challenge 测试在继承系统代理时收到 ok，清除测试子进程 HTTP_PROXY、HTTPS_PROXY 后通过。未修改系统代理或既有断言。
- 最终在该测试进程环境执行 node --test --test-concurrency=1 tests/integration/platform/*.test.* tests/unit/platform/*.test.*，tests 283 / pass 282 / fail 0 / skipped 1。两条新增用例及 1098 F-03、835/946⑤ 均通过。未执行全仓测试。生产实例仍运行修复前代码，重启加载后才会重新核验，成功数取决于实际响应。
- 改动前后需求包均 PASS_PACKAGE_CHECKS_ONLY。node tools/verify-batch-plan.mjs → PASS V1–V7，node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03，node tools/verify-readers.mjs → PASS ZERO-READER keys=2166（改前 2165）。
- src、tests 按钩子扩展名检查 >20000 B，CODE_COUNT=0。不限扩展名有 101 PNG、2 JSON 超限。三个变更文件分别为 16627、4060、7774 B（login.js、stored-session.js、504 用例）。两份源码沿用仓库 CRLF，git -c core.whitespace=cr-at-eol diff --check 针对三文件退出 0。node tools/export-contract.mjs --seqs 504,1098 --out 临时快照输出 modules=528、missing=0、state=33。

## 第 2–5 项自证

2. 模块化。登录模块负责成功保存后的登记，存储会话模块负责核验顺序和结果，移除逐账号核验则登记、查询、清除随之失去用途。调用方通过返回的 recordVerified 函数登记，不访问内部 Map。复用已登记的 verified-account-credentials，无新增全局状态、继承或深引用。代码体积符合上限。
3. 禁止补丁套补丁。修改原核验循环和成功保存路径，保持 verifyStoredAccount 为已存凭据核验入口，没有前端覆写或生产数据修补。
4. 禁止无依据判定。recordVerified 有保存和核验成功两个实际调用点。仅登记在线成功的凭据，不从端口存在、同 UID、出口可达推断有效。
5. 修改空间。逐账号结果仍由一份版本记录维护。启动选择、登录保存、账号展示各保留既有职责，无新增持久字段或重复状态映射。
