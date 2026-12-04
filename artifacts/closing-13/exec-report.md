# CLOSING-13 施工报告

## 结果

状态：未修复。现场报告来自用户。代码检查和现有测试作为基线，本次未连接生产站点，未在实机复现 Turnstile 失败。

任务单标注 B05 / seq 654。规则账 `ledger/BATCH_PLAN.csv:655` 的 seq 654 对应 GM-081，原件义务为「用户手动改变勾选画师范围时，瀑布流重新从顶部显示。」本报告按 CLOSING-13 跟踪登录问题。

## 现有路径

- `src/server/platform/accounts/browser.js:16` 使用 Puppeteer 启动可见 Chrome 或 Edge。`:24` 是启动参数入口，`:49` 起由受控会话提供站点 Cookie。
- `src/server/platform/accounts/login.js:122` 启动登录流程，随后轮询 Cookie，调用平台校验并绑定账号。普通浏览器中的登录与这一绑定流程目前没有接续入口。
- 隐藏受控浏览器的自动化身份以避开第三方真人验证的自动化识别，不在此次可交付范围内。普通浏览器登录及由平台支持的授权接续涉及账号绑定入口和凭据契约变更，需要按新的范围处理。

## 基线验证

- 定向测试：`node --test --test-concurrency=1 tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/accounts.test.js tests/integration/lifecycle/1105-exit.test.mjs`，26 项通过，0 项失败。见 `exec-targeted-tests.log`。
- 全仓串测：`node --test --test-concurrency=1`，退出码 0。共 2,669 项，2,668 通过，0 失败，1 跳过。见 `exec-full-tests.log`。
- 文件体积：按提交钩子规定的代码扩展名检查 `src/` 和 `tests/`，`CODE_COUNT=0`，`browser.js` 为 5,503 B。不按扩展名过滤时，超限文件为 101 个 PNG 和 2 个 JSON。
- 四项结构校验末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1881`。
- 需求包离线核查为 `PASS_PACKAGE_CHECKS_ONLY`，核对 102 个文件及 ZIP。
- 本次没有产品改动，未新增红绿用例。既有测试结果只证明当前基线，无法验证第三方真人验证结果。

## 最高要求第 2—5 项自检

2. 模块化：本次交付为报告及测试日志，无产品模块、依赖边、继承或可变状态变更。代码扩展名体积检查超限 0 件。
3. 禁止补丁套补丁：本次没有增加业务实现，既有浏览器启动和账号绑定各使用原入口。
4. 禁止给不存在的东西加判定、校验：本次没有新增公开接口、校验或回退分支。
5. 修改空间：现有接口和事实存储保持原有结构。本次发现的任务编号差异记录在报告内。
