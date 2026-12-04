# CLOSING-17 执行报告

B02 · seq 1098 · 施工候选

## 根因与修复

- 原「默认连接」提交时省略 `proxyPort`。服务端据此调用无显式代理的 `fetch`，导入校验本身没有读取环境变量或 Windows 手动代理设置。原 Pixiv 默认和 Danbooru 校验预算都是 5 秒，只有 Pixiv 显式选口时是 15 秒。传输失败在 `http-get.js` 折叠为 `timeout` 或 `connection`，后者被界面原样显示。
- 本次排查读到 Windows 手动代理未启用，进程环境中仅有绕行变量 `NO_PROXY`，TCP 监听表显示 `127.0.0.1:7897` 正在监听。原选项仅列平台已登记端口，账号登录接口也拒绝未登记端口，因此界面无法显式使用该口。监听记录仅证明端口当前开放。
- [选择] 导入时使用显式端口 → 环境代理 → 当前 Windows 用户的手动代理 → 直连。环境代理按目标协议选择，遵循 `NO_PROXY`。Windows 手动代理按 `ProxyEnable`、`ProxyServer` 和 `ProxyOverride` 读取。选择依据是尊重用户的显式选择及既有配置。自动扫描常见端口会把 Cookie 交给未经选择的本地服务，故选择单一路径。[Microsoft WinINet 设置说明](https://learn.microsoft.com/en-us/windows/win32/wininet/enabling-internet-functionality)
- [选择] 两站手工导入的 HTTP 请求预算统一用 15 秒，沿用此前 Pixiv 显式代理导入的预算。共享传输计时覆盖正文读取，连接阶段仍保留传输层自身的超时。移除每站在导入入口分支配置预算的差异，沿用各平台现有的身份核验及凭据写入点。
- [选择] 在账号管理的校验代理下拉框增加「自定义本地代理」，用户可输入未登记的 loopback HTTP 代理端口。账号绑定接口仍用原有的端口归属约束；账号登录接口对已登记端口继续核对平台。这样可以使用已启动但尚未纳入 Windows 或环境设置的代理，也可选择改用系统或环境配置。
- 连接失败保留原机器可读原因，并返回含路径、目标及可用网络错误码的展示信息。代理不可用时当前尝试失败。报告给界面的地址只含主机和端口。Windows 支持当前用户的手动 HTTP/HTTPS 代理，PAC/WPAD 不在本次实现范围内。

## Seq 1098 交付证据

| 行为 | 实现位置 | 可运行证据 |
|---|---|---|
| 两站导入的代理选择及 15 秒预算 | `src/server/platform/accounts/import-egress.js:60`、`src/server/platform/accounts/login.js:72` | `1098-cookie-import-egress.test.mjs:28` 两站走真实本地代理，断言校验端点收到完整合成 Cookie 及预算；`:49` 断言绕行和显式端口优先；`:86` 断言 HTTPS 环境配置优先及 Windows 注册表样本解析 |
| 代理拒绝连接时返回脱敏原因且不保存 | `src/server/platform/http-get.js:62`、`src/server/platform/accounts/import-egress.js:89`、`src/web/platform/CookieImport.vue:62` | `1098-cookie-import-egress.test.mjs:71` 真实关闭端口返回 `ECONNREFUSED` 和主机端口；账号表与目标访问记录均为空，响应中无代理认证信息和 Cookie |
| 自定义本地 HTTP 代理端口可单独用于导入 | `src/server/platform/routes.js:120`、`src/web/platform/AccountPanel.vue:48` | `1098-cookie-import-egress.test.mjs:105` 未登记端口经浏览器登录流程传到导入请求，真实代理收到转发；越界端口返回 400 |
| 显式 Pixiv 端口在 5 秒后仍可完成身份核验 | `src/server/platform/accounts/login.js:96` | `654-port-login-timeout.test.mjs` 首次请求超时，重试经代理等待 5.4 秒后成功绑定 |
| 页面显示自动代理选项及失败详情 | `src/web/platform/AccountPanel.vue:43`、`src/web/platform/CookieImport.vue:62` | `npm.cmd run build` exit 0，`dist/web/index.html` 引用 `assets/index-CCZbyC6h.js` |

测试只使用本地假站和合成 Cookie。Windows 路由分支使用注册表输出样本。真实 Pixiv、Danbooru 及用户现场代理连通性未实测。

## 红 → 绿与门禁

- 实现前 `node --test tests/integration/platform/1098-cookie-import-egress.test.mjs` 得到 1 pass / 2 fail。环境代理收到 0 次请求，关闭代理端口时导入误走直连并成功；显式端口原有行为通过。
- 自定义端口用例在放开入口前得到 0 pass / 1 fail，账号登录接口返回 400。随后 `node --test --test-concurrency=1` 定向运行平台全部 `1098*.test.mjs`、`654-port-login-timeout.test.mjs` 与 `egress-whitelist.test.js` 得到 26 pass / 0 fail。
- 最终候选全仓串测 `node --test --test-concurrency=1` exit 0，2677 tests / 2676 pass / 0 fail / 1 skipped。实际输出见 `artifacts/closing-17/final-test.log`。
- 需求包完整性 `PASS_PACKAGE_CHECKS_ONLY`。B02 四校验器 `PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1953`。
- 源码与测试的代码文件体积 `CODE_COUNT=0`。归属快照 `contract-snapshot.json` 报 `modules=474 seq=274/1 missing=0 state=27`。
- 构建成功，保留构建器报告的 Sass 弃用和产物体积提示。源码差异检查按仓库现有 CRLF 运行 `git -c core.whitespace=cr-at-eol diff --check -- src tests`，无输出。
- 使用 Playwright Chrome 加载最终构建和本地假站，得到 `PASS UI_CUSTOM_PROXY`（Pixiv 自定义端口经过浏览器流程保留，代理转发完整 Cookie 并展示账号）和 `PASS UI_PROXY_REFUSED`（Danbooru 显示本地地址及 `ECONNREFUSED`，账号未创建）。

## 最高要求第 2—5 项自查

2. 导入路由与传输分层，两个站点保留各自的身份协议。路由模块无新增可变状态和继承，导入流程仍由既有状态持有者管理。
3. 代理 HTTP 请求沿用 `httpGet` 与既有代理 Agent，身份核验及密文保存仍经同一实现。
4. 新的路由函数及诊断字段均有生产消费方。地址校验位于进程环境及系统配置的输入边界；显式端口沿用路由上游的平台注册校验。
5. 两站导入预算与代理优先顺序分别只在一处定义。前端显示服务端返回的脱敏详情，保留既有业务原因映射。
