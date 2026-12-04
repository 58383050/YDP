# CLOSING-16 整改 r1

B02，seq 1098。按用户实机反馈统一账号设置和仪表盘端口卡的登录步骤，并处理独立二审 F-01 至 F-05。工作树 `src/`、`tests/` Git 可见现存文件 1,561 个，按路径与文件 SHA-256 合成指纹 `0b730a93ec8e97869c8503ddce1e8e363c377753fa204565c2fbdb62db9f4a43`。

## 实装与可运行证据

| 范围 | 实现位置 | 验证 |
| --- | --- | --- |
| 实机反馈 1，端口卡登录 | `src/web/dashboard/PortAccount.vue:10`、`src/web/platform/BrowserLogin.vue:1`、`src/server/platform/accounts/login.js:43`、`system-browser.js:6` | `262-port-accounts.test.mjs:5` 覆盖 P、D、Y 的 URL 与口内导入。`1098-pixiv-port-login-forbidden.spec.js:6` 覆盖 7911 复制、重开、403 明示及手动重试。`1098-danbooru-cookie-import.spec.js:6` 覆盖 7907 文件导入与换号。 |
| 实机反馈 2，普通浏览器登录后的下一步 | `BrowserLogin.vue:11`、`CookieImport.vue:3` | `1098-account-port-binding.spec.js:50` 断言登录后导入说明及复制、重开、取消。两处均提供如何从浏览器复制 Cookie 的说明和明确的「导入并校验」按钮。 |
| F-01，端口资格和账号归属 | `src/server/platform/authorization.js:27`、`accounts/login.js:219`、`port-qualification.js:52` | `1098-account-port-binding.test.mjs:83` 经真实路由将 888 绑定到 7911，端口资格也收到 888 的 Cookie。变更会撤销旧资格，核对出口与当前 Cookie。`port-observer.test.js:110` 另验单口重新核验识别既有出口冲突。 |
| F-02，独立会话保护 | `accounts/repository.js:119`、`accounts/login.js:296`、`src/web/platform/AccountPortBinding.vue:37` | `1098-account-port-binding.test.mjs:71` 验证同 UID 的独立 Cookie 保留，设置页 PUT 与 DELETE 返回 409。Chromium 验证设置页同 UID 行没有独立会话的解绑按钮。 |
| F-03，刷新非当前账号 | `accounts/stored-session.js:18,35`、`src/server/platform/routes.js:23` | `1098-account-port-binding.test.mjs:11` 与设置 E2E 核对 d1 在线确认后为有效，既有 d2 会话保持活动。核验事实随账号凭据、更换及失效处理。 |
| F-04，校验代理 | `src/web/platform/AccountPanel.vue:40–51`、`accounts/login.js:84–86` | `1098-account-port-binding.test.mjs:102` 核对系统打开器收到登录 URL，选定端口进入导入时的在线校验。Chromium 断言「校验代理」标签。 |
| F-05，账目 | `artifacts/B02/fill.json:566`、`artifacts/B02/rule-table.md:85` | `node tools/export-batch-table.mjs B02` 输出 `75 条，已判定 75，未判定 0`。B02 校验退出 0，`PASS BATCH-TABLE B02`。 |

Yande.re 端口对照账号设置页响应中的 `user_id` 与导入 Cookie 的 UID。供测试的 HTTP 夹具返回 `Set-Cookie`；只把数字 UID 交给核验逻辑。上游 Moebooru 在 HTML 响应中依据服务端当前用户写入该属性。以本地夹具测试响应匹配、身份不一致拒绝和端口邮箱重启恢复。[Moebooru 应用控制器](https://github.com/moebooru/moebooru/blob/master/app/controllers/application_controller.rb#L223-L235)

## 独立可复跑的验证

- 最终 `node --test --test-concurrency=1` 退出码 0，`2668 tests / 2667 pass / 0 fail / 1 skipped`。全仓运行中的 Windows 启动、账号流程和两条 1066 下载流回归均通过。[全仓日志](rem-r1-full-node-green.log)
- 红态 `node --test tests/integration/platform/1098-account-port-binding.test.mjs` 实得 `2 pass / 4 fail`，分别为非当前账号仍未知、端口卡未调用系统打开器、独立会话仍被设置列表混用、资格核验使用错误 UID。[红态日志](rem-r1-red-node.log)
- 追加的 Yande.re 身份不一致断言先得到 `null !== 'identity_mismatch'`，核验响应 UID 后 `262-port-accounts.test.mjs` 通过。[用例](../../tests/integration/platform/262-port-accounts.test.mjs)
- `node node_modules/vite/bin/vite.js build` 退出 0，重建 `dist/web`。入口加载 `index-9CPg1kc3.js` 和 `index-76aUe7A1.css`，构建有 Sass 弃用和 chunk 体积提示。[构建日志](rem-r1-build-final.log)
- 包核查 `PASS_PACKAGE_CHECKS_ONLY`。四支校验器均退出 0，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1944`。`node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-16/rem-r1-contract-final.json` 输出 `modules=473 seq=274/1 missing=0 state=25`。[归属快照](rem-r1-contract-final.json)
- 单文件钩子范围 `CODE_COUNT=0`，当前最大代码文件 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B02` 无输出。
- 最终定向 Node 17 通过、0 失败，包括账号、端口重新核验、重启和退出。[定向日志](rem-r1-target-last.log)
- 最终 Chromium 定向 12 通过、0 失败，退出码 0，耗时 36.3 秒。入口为 `node node_modules/@playwright/test/cli.js test --config artifacts/closing-16/playwright.config.mjs --workers=1`，覆盖设置页、端口卡、账号资料、端口备注与平台连接八份 spec。[浏览器日志](rem-r1-e2e-candidate.log) · [设置截图](rem-r1-final-screenshots/1098-account-port-binding/) · [端口截图](rem-r1-playwright-candidate/)
- 首轮全仓 Windows 启动用例中，测试的浏览器替身被 npm 误用为构建 shell。定向复跑将 npm 交回真实 Windows 命令行后，构建超过夹具原来共用的 8 秒等待。`640-startup-library-scan.test.mjs:90–137` 单独为批处理的真实构建保留等待时间，仍断言原图读取尚未完成时首页和 JS 均返回 200。定向复测 3 通过、0 失败。[启动日志](rem-r1-640-green.log)
- 第一次完整重跑中，两条 1066 流式取件用例在响应头没有 `getSetCookie` 方法时失败。将 UID 采集移入 `httpGet` 的显式请求选项，只有 Yande.re 身份验证调用它。两份下载测试与 Yande.re、端口隔离回归合计 11 通过、0 失败。[回归日志](rem-r1-header-regression.log)

浏览器自动化使用本地假站点和可观测的系统打开器注入，覆盖实际页面点击与 URL 交接。独立回环验证输出 `OS_LAUNCH=resolved` 与 `OS_BROWSER_HTTP=not-observed-within-8s`。Windows 打开命令已成功返回，系统默认浏览器实际到达网页仍待实机确认。Pixiv 或 Danbooru 核验响应未提供邮箱时，仪表盘显示 UID 和用户名，已有同 UID 端口邮箱由仓库保留。[系统打开器日志](rem-r1-system-browser.log)

## 第 2 至 5 项自证

2. 模块化。`BrowserLogin` 只负责浏览器链接、导入和反馈流程，`CookieImport` 处理表单，设置页与端口卡经各自导出的 HTTP 调用和回调复用该流程。服务端按站点协议核验，仓库表达并维护账号绑定，资格服务消费端口凭据接口。新增状态 `verified-account-credentials` 与 `port-qualification-probes` 在各自持有者登记，未新增继承。
3. 单一权威。两处入口共用同一登录流程和站点校验路径。端口绑定由 `saved_account_id` 表示，独立端口使用自身密文，资格与展示都从同一端口仓库读取。移除了受控浏览器启动器和旧前端轮询路径。
4. 可达判定。重开、取消、端口绑定、解绑和账号刷新均有实际消费者。按账号解绑采用数据库条件删除，独立端口记录不会被同 UID 误删。移除了无人消费的登录状态查询。
5. 修改空间。登录后的说明、复制、重开与导入动作集中在共用组件。修改某站身份协议只影响其核验入口。账号是否经设置页绑定由关系字段决定，组件消费该投影。
