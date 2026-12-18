# 端口卡片与平台账号冲突排查和修复

2026-12-13，实机只读核查，修复在工作区及隔离实例验证。生产服务未重启，未部署，未改生产库。未对生产账号发起登录、刷新、探活或凭据重放。

## 现场事实

用 Node DatabaseSync 以 readOnly=true 打开 .data/r275.db。实际表为 platform_account、platform_credential、port_account。查表结构后按 saved_account_id 关联平台账号，独立记录以 platform='P' 和 account_uid 对照。只读取身份、状态、关联和凭据存在性，未输出 UID、邮箱或凭据。四口 UID 互不相同。

|端口|库中凭据归属|平台账号 GET|仪表盘 status / pixivState|
|---|---|---|---|
|7911|引用 #2，有平台凭据|#2 active，valid|unknown / unknown|
|7912|独立凭据，与 #3 同 UID|#3 active，unknown|unknown / unknown|
|7913|独立凭据，无同 UID 平台行|无|unknown / unknown|
|7914|独立凭据，无同 UID 平台行|无|pending / unknown|

对 127.0.0.1:3001 的 GET /api/platform/accounts、/api/platform/ports、/api/dashboard/ports 及四个 /api/platform/ports/{port}/account 均返回 200。账号列表共三行，其中 Pixiv 两行。逐口 UID 与库中对应 4/4，汇总只有 7911 返回 savedAccountUid。四口 observedAt 均为空。PortCardStatus.vue:65 展示的是网络访问观测，不能据此判登录失效。active 表示本地启用。此快照无法证明四份会话此刻均在线有效，也无法证明现场曾发生覆盖。

## 根因和处理

1. seq 1098（B02）。repository.js:9 只列启用的平台账号，:85 按外键读取绑定凭据或读取端口自身凭据。原汇总仅投影绑定 UID，独立端口和空口都返回 null。AccountPortBinding.vue:38 只认真实绑定，这个解绑边界应保留。src/server/platform/accounts/login.js:270 和 src/server/platform/routes.js:54 现在分别返回 savedAccountUid、independentAccountUid。src/web/platform/AccountPanel.vue:31 在平台分组下单列独立端口与 UID，说明在仪表盘管理。未把独立登录复制成平台账号，也未给同 UID 的独立凭据套用平台有效状态。
2. seq 1098。原卡片对绑定账号也开放重新登录和无身份退出。端口导入经 repository.js:110 调用 :98 的 UPSERT，未传 savedAccountId 时把外键置空，即使 UID 相同也会切换凭据来源。原无身份 DELETE 也会删掉绑定。[选择] 在 login.js:83、98、121、354 守住登录和退出入口，已绑定时拒绝卡片发起登录、直接导入及无身份退出（409），在管理页按平台和 UID 显式解绑后才能独立登录。相比自动替换，显式解绑能保留用户原有的凭据选择。平台重登仍更新被引用的凭据。停用只移除绑定口，独立口保留。
3. seq 504（B10）。原卡片只有身份信息，管理页另有逐账号核验结果。routes.js:23、58–63、89–93 对绑定卡片和账号列表复用 loginStateOf，等待启动恢复并保留失效优先。src/web/platform/login-state.js:1 为两页共用文案。独立端口只标明来源，不推测在线结果。未改端口资格核验、访问观测或账号表结构。
4. seq 1098、504。设置以浮层打开，原 PortAccount.vue 只在挂载及自身操作后读数据。设置改绑并不会重挂卡片。AccountPanel.vue:155 在最新端口列表读取成功后发出事件。src/web/dashboard/PortAccount.vue:45–76 在同一页面按端口更新，丢弃过期读取结果，保留同 UID 未保存备注，销毁时退订。绑定口显示来源和状态并指明解绑位置。独立口保留重登、退出与备注。没有跨浏览器窗口推送。

## 红态与绿态

- 在测试进程清空 HTTP_PROXY、HTTPS_PROXY，使用临时库和模拟站点。运行 `node --test --test-name-pattern="1098 bound port|1098 ports distinguish|504 bound card" tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/1098-account-port-binding.test.mjs`。修复前 3 fail，分别为导入 200 而非 409、独立 UID 缺失、绑定状态缺失。补测绕过 HTTP 直接调用登录域时又得到 Missing expected rejection，将限制收回登录域后 3 pass / 0 fail。
- tests/integration/platform/1098-account-port-binding.test.mjs:165、180 覆盖同 UID 与换 UID 导入、无身份退出、显式解绑、7911–7914 四种现场组合和空口、停用后独立凭据保留。tests/integration/platform/504-account-login-state.test.mjs:158 覆盖绑定状态随平台核验记录从 valid 变到 unknown。
- tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js:51–75 在同页打开设置，原卡片绑定后仍为“尚未登录”。修复后不重载即可见绑定状态及解绑结果，独立登录在设置中可见且无解绑按钮。首次布局回归发现备注按钮下移 29 px，改为在身份栏内分行标明来源，原同排断言通过。
- Vite 构建到临时目录，R275_E2E_WEB_ROOT 指向该目录。Playwright 继承仓库 Chrome 配置，关闭额外 webServer，使用用例自建的临时服务。运行 `playwright test 1098-danbooru-cookie-import.spec.js 1098-port-account-note.spec.js 1098-pixiv-port-login-forbidden.spec.js --workers=1`，3 passed。覆盖 7911 的 403 手动重试、备注同排与重启恢复。
- `node --test --test-concurrency=1 "tests/integration/platform/*.test.*" "tests/unit/platform/*.test.*"`，286 tests / 285 pass / 0 fail / 1 skipped。未跑全仓测试，未执行终局勾选或独立审核。
- 改动前后需求包 PASS_PACKAGE_CHECKS_ONLY，node tools/verify-batch-plan.mjs → PASS V1–V7，verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19），verify-batch-table.mjs B03 → PASS BATCH-TABLE B03，verify-readers.mjs → PASS ZERO-READER keys=2166。另验 B02、B10 均 PASS。src 和 tests 按钩子代码扩展名扫描，CODE_COUNT=0，最大改动文件 login.js 17156 B。git -c core.whitespace=cr-at-eol diff --check -- src tests 无输出。node tools/export-contract.mjs --seqs 504,1098 --out 临时快照，modules=529 missing=0 state=33。

## 第 2–5 项自证

2. 模块化。登录域负责凭据归属和操作权限，路由投影核验结果，页面通过事件和公开接口同步。移除登录状态展示则共用文案一并失效。无新增继承、跨模块内部字段访问或全局可变状态，读取序号由组件实例持有，代码文件均在上限内。
3. 无补丁链。直接修正登录域、路由与现有组件，沿用原绑定外键和核验函数。未增加迁移、旁路凭据或第二套有效性判定。
4. 只处理可达冲突。绑定导入、过期卡片退出和浮层改绑均有对应测试，新增字段和事件均有消费方。未将网络未知转换成登录失败。
5. 修改空间。库中仍只有一处绑定事实。两页共享状态判定与文案，独立登录按端口展示。修改账号状态文案或绑定规则无需同步维护两套实现。
