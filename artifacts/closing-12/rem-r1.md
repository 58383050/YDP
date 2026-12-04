# CLOSING-12 整改 r1

## F-01 与红态

派单标记为 B05 / SEQ=654。本轮修复 7911 端口登录。规则账 seq 654 对应 GM-081 的瀑布流回顶，新增集成证据按受控浏览器登录规则 S08-3/Pixiv（seq 1098）命名。

`node --test --test-concurrency=1 tests/integration/platform/1098-pixiv-port-browser-session.test.mjs` 在修改产品源码前退出码为 1。正例在要求同一次登录成功处断言失败，实际为 `failed / status_403`。三个反例已经拒绝绑定，但服务器没有发起浏览器身份核验，因而缺少预期的第二份首页请求。汇总为 0 通过、5 失败（含父用例）。

## 实现与证据

- [选择] 当交互式 Pixiv 端口登录的 Node 首页请求收到 403 时，才采集同一受控浏览器的首页响应。另一种做法是将全部 Pixiv 登录改由浏览器验证。本轮保留 Node 的正常核验链，把浏览器取证限于 F-01 场景及当前登录窗口。
- `src/server/platform/accounts/login.js:138–167` 在交互式 Pixiv 端口流程中传入浏览器读首页的能力。`src/server/platform/accounts/browser.js:49–79` 在该窗口所属浏览器中新开临时页，采集首页状态、最终 URL、响应正文和导航前后的站点 Cookie，并关闭临时页。
- `src/server/platform/accounts/pixiv-session.js:12–46` 要求浏览器首页返回同源 HTTP 200，导航前后的完整 `PHPSESSID` 与原登录凭据一致，再用 Node 路径共用的首页 `self` 核验匹配账号 UID。浏览器证据缺失或不一致时保留 `status_403`。成功仍走 `login.js:184–194` 既有绑定路径和 `routes.js:39–44` 端口读取。
- `tests/integration/platform/1098-pixiv-port-browser-session.test.mjs:7` 让真本地 HTTP 代理返回 Node 403，浏览器替身携带同一合成 Cookie 读取假站点首页。正例只发一次登录 POST，断言流程成功且 GET 返回 `{ accountUid: '777', name: 'pixiv-user', email: null }`。反例覆盖未登录、UID 不符和同 UID 会话在导航时更换，均断言 `status_403` 且 GET 返回 `null`。
- `tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js:6` 从既有 Chromium 用例演进，使用独立 Chromium 上下文承载控制浏览器句柄。两次 Node 探测均为 403。第一轮浏览器亦收到 403，卡片显示失败。第二轮浏览器首页核验通过，用户一次点击即绑定。截图见 [拒绝](rem-r1-7911-verification-forbidden.png) 和 [绑定](rem-r1-7911-browser-session-bound.png)。
- 环境验证边界。生产 Puppeteer 启动器在本地假代理探针中超时，假站点未收到登录请求。Chromium 回归改用 Playwright 管理登录上下文。另以 `node --input-type=module -` 将生产 `browser.js:63` 的首页读取接到同一真实 Chromium API 适配器，调用生产 `verifyPixivSession`，得到 `{"nodeStatuses":[403],"verdict":{"ok":true,"uid":"777","username":"pixiv-user"},"proofTabClosed":true}`，退出码 0。验证使用本地假站点及测试账号。

## 门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | `tests 2669 / pass 2668 / fail 0 / skipped 1`，`duration_ms 499301.1094`，退出码 0。 |
| `node --test --test-concurrency=1 tests/integration/platform/1098-pixiv-port-browser-session.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/port-qualification.test.js tests/integration/platform/refresh-challenge.test.js` | 14 通过、0 失败。既有端口资格用例因固定端口已被占用运行其退化断言，F-01 用例使用临时端口完成验证。 |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-12/playwright.local.config.mjs 1098-pixiv-port-login-forbidden 262-source-ports-and-gallery-import --output <临时目录>` | Chromium 6 通过、0 失败。 |
| `npm.cmd run build` | 退出码 0，转换 755 模块，重新生成 `dist/web/index.html`、`index-Z1Ec18RP.js` 与 `index-IQ0yRl_v.css`。本轮修复位于服务端，三份前端产物与前一候选字节一致。 |
| `src/` 与 `tests/` 代码后缀扫描 | `CODE_COUNT=0`，1393 件，最大 `src/server/identity/repository.js` 19,957 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1881` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |
| `git --no-optional-locks -c core.whitespace=cr-at-eol diff --check` | 退出码 0，保留 `pixiv-session.js` 原有 CRLF。 |

## 项目最高要求第 2–5 项自证

2. **模块化**。浏览器模块采集页面和会话事实，Pixiv 核验模块解释身份，登录模块决定并发布流程结果。调用者按句柄方法和结果签名装配，新增零继承、零模块级可变状态。身份与端口绑定能脱离 UI 验证，代码文件均在 20,000 B 内。
3. **禁止补丁套补丁**。两种首页响应复用同一 `verifyIdentity`，端口绑定复用 `completePortLogin`。状态投影继续消费既有流程原因。
4. **禁止给不存在的东西加判定、校验**。浏览器校验只进入实际可达的 Node 403 分支。同源、会话值和 UID 分别绑定响应来源、凭据和身份，正反例均走端口 API。新增句柄方法由运行时登录链直接调用。
5. **必须留下良好的修改空间**。Cookie 格式由 `sessionCookie` 集中解析，首页身份由 `verifyIdentity` 集中核验，浏览器只产出原始观测，端口账号仍经既有接口读取。
