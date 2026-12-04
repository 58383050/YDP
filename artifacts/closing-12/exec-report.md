# CLOSING-12 执行报告

## 规则与触发链

- 派单标识为 B05 / seq 654。`ledger/BATCH_PLAN.csv:655` 将 654 登记为 GM-081，原文为「用户手动改变勾选画师范围时，瀑布流重新从顶部显示。」本次按派单明示的端口登录故障处理，端口登录用例沿用 R-24 归属，不把结果回填为 GM-081 的证据。
- `src/server/platform/routes.js:26` 将 7911 的 POST 分派给 `startLogin`。`src/server/platform/accounts/login.js:125` 指定 `{ kind: 'port', port: 7911 }`，`src/server/platform/http-get.js:34` 将其解析为本地代理。受控浏览器读到有 UID 的会话 Cookie 后，`src/server/platform/accounts/pixiv-session.js:16` 经这个代理访问首页。其第 24 行将同源 HTTP 403 转成 `status_403`，`src/server/platform/accounts/login.js:167` 结束流程，端口卡经 GET 登录流程状态收到该原因。受控窗口初始导航及 Cookie 读取异常分别走 `browser_launch_failed` 或 `verify_failed`。
- 本地复现使用测试数据库、假账号和假站点真实 HTTP 403。续跑用例在假站点核对首次首页请求确实带有从测试登录会话读取的 `PHPSESSID`，同时确认 403 时 7911 无账号绑定。现场没有可用的脱敏 HTTP 响应证据，403 的返回方和原因仍待确认。本次交付范围为应用收到拒绝时的提示、手动重试和复现证据，实机登录恢复未完成。
- [选择] 在 `src/web/dashboard/PortAccount.vue:59` 使用既有状态位显示「代理端口会话校验被拒绝（HTTP 403）」。提示映射放在消费该状态的组件，另一做法是在服务端增加阶段字段。现有流程原因足以定位校验阶段，因此保留现有接口。

## 红态与绿态

- 红态运行 `node node_modules/@playwright/test/cli.js test --config artifacts/closing-12/playwright.local.config.mjs 262-port-login-forbidden --output D:/tmp/closing-12-red`。`red.log` 记录 `1 failed`，实际显示「端口账号操作失败（status_403）」。
- 同一用例覆盖 HTTP 403 时未登录、退出禁用、仅请求一次。假站点恢复 200 后用户再次点击登录，账号只在核验通过后绑定，退出后回到未登录。测试使用真实代理传输、真实登录 API 和 Chromium 端口卡，Cookie 来源由既有假站点启动器提供。该夹具补齐成功分支会调用的 `accountDetails` 接口，返回无附加资料。
- 最终浏览器运行见 `browser-final.log`，共 4 通过、0 失败。回归用例位于 `tests/e2e/dashboard/262-port-login-forbidden.spec.js:6`。截图见 `7911-verification-forbidden.png` 和 `7911-login-recovered.png`。
- 加入 Cookie 断言后复跑 `262-port-login-forbidden`，通过 1、失败 0，见 `browser-cookie-proof.log`。
- `node --test --test-concurrency=1 tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs` 共 2 通过、0 失败，见 `related-final.log`。

## 构建与门禁

- `npm.cmd run build` 退出码 0，重新生成 `dist/web/index.html` 与 `dist/web/assets/index-Z1Ec18RP.js`，见 `build-r2.log`。Vite 输出 Sass 弃用及 chunk 大小提示。
- `src/`、`tests/` 按钩子列出的代码扩展名扫描，`CODE_COUNT=0`。`git diff --check` 退出码 0。
- 校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1887`。需求包离线核查返回 `PASS_PACKAGE_CHECKS_ONLY`。
- `node --test --test-concurrency=1` 的第一次完整结果为 2664 条、2661 通过、2 失败、1 跳过，见 `full-test-r2.log`。两条失败的堆栈均指向 Node 自动发现的 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js`，底层原因为临时 HTTP 端口被 `fetch` 拒绝（`bad port`）。当前 `tests/integration/identity/routes.test.js` 单独运行 9/9 通过，见 `identity-diagnostic.log`。
- 原命令串行复跑退出码 0，共 2664 条、2663 通过、0 失败、1 跳过，见 `full-test-r3.log:2728`。

## 第 2—5 项自证

2. **模块化**。端口卡消费既有 `flow.status` 与 `flow.reason`，提示与卡片呈现共同归属端口账号交互。服务端会话核验仍可脱离 UI 运行。源码改动新增零 import、零继承、零全局状态，代码文件尺寸检查通过。
3. **禁止补丁套补丁**。会话身份与拒绝仍由同一条服务端核验路径决定。组件在既有提示位置呈现该事实，重试走现有登录入口。
4. **禁止给不存在的东西加判定、校验**。真实 HTTP 403 已走到新增提示分支，既有卡片读取该提示。新增零接口、零备用核验分支。
5. **必须留下良好的修改空间**。提示在唯一的端口账号组件内修改。出网、会话状态和账号绑定继续由各自现有实现管理。
