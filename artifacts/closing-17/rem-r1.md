# CLOSING-17 整改 r1

B02 · seq 1098 · 基线审核 `artifacts/closing-17/review.md` · F-01、F-02

## 红态

`node --test --test-concurrency=1 tests/integration/platform/1098-cookie-import-egress.test.mjs` 在生产代码修改前退出 1，5 pass / 2 fail。原始输出见 `rem-r1-red.log`。

- F-01 两站导入已成功，随后刷新均返回 `status_503`，重开同一数据库后两账号均为 `unknown`。假站记录四次直连，覆盖两次刷新与两次启动恢复。
- F-02 真实本地代理已收到两次 CONNECT 并分别返回 407、502。旧实现对 407 返回泛化的「无法建立连接」，未标出 HTTP 状态码。

## 实现

- F-01 导入、已有账号刷新和启动恢复统一调用 `login.js` 的 `verifyAccountSession`，共用自动出网解析和 P/D 的 15 秒 HTTP 校验预算。端口卡携带自己的代理端口，端口资格核验保留显式出网。账号绑定、独立端口凭据及既有会话恢复的身份校验继续由原有写入与验证服务承担。
- F-02 `http-get.js` 在 Undici 的公开 `ProxyAgent` `clientFactory`／`Pool.compose` 接口中取得 CONNECT 数字状态，将它经现有会话核验协议交给 `session-egress.js`。407 显示「代理需要认证」，5xx 显示「代理上游故障」，其余拒绝显示「代理拒绝建立隧道」。详情保留路由、目标和状态码。错误页面消息、认证字符串与请求头留在原传输边界内。

## Seq 1098 绿态证据

| 阻断 | 生产锚点 | 可运行证据 |
| --- | --- | --- |
| F-01 | `src/server/platform/accounts/login.js:46,104,338`、`src/server/platform/accounts/stored-session.js:35,74` | `tests/integration/platform/1098-cookie-import-egress.test.mjs:129`。两站各三次经代理完成导入、刷新及重开数据库后的凭据恢复，四次原直连变为零次，两个账号状态为 `valid`。 |
| F-02 | `src/server/platform/http-get.js:27,52,80`、`src/server/platform/accounts/pixiv-session.js:34`、`src/server/platform/accounts/danbooru-session.js:8`、`src/server/platform/accounts/session-egress.js:89`、`src/web/platform/CookieImport.vue:62` | `tests/integration/platform/1098-cookie-import-egress.test.mjs:193`。两个真实 CONNECT 响应分别得到带路由的 HTTP 407 与 502 详情，响应中没有凭据，账号表为空。 |

- 最终候选全仓串测 `node --test --test-concurrency=1` 退出 0，2679 tests / 2678 pass / 0 fail / 1 skipped，见 `rem-r1-final-test.log`。跳过的是环境中候选端口均已占用时无法构造的既有端口探测用例。
- `1098-cookie-import-egress.test.mjs` 单文件绿态 7 pass / 0 fail。定向回归包含七个 seq 1098 集成文件、存量会话复用、显式代理超时和出网白名单，共 35 pass / 0 fail，见 `rem-r1-target-test.log`。
- 隔离的两个 `main.js` 进程依次打开同一磁盘库，账号恢复走组合根启动入口。输出 `PASS MAIN_RESTART_AUTO_PROXY processes=2 restored_accounts=2 proxy_requests=6 direct_requests=0`。
- 本地受信 TLS 探针在同一端口代理实例先返回 407，再恢复为 200 并完成 HTTPS 请求。输出 `PASS HTTPS_CONNECT_RETRY status=407,200 tls_verified=true cookie_header_unchanged=true`。
- Chrome 对隔离的 `main.js`、现有 `dist/web` 与本地代理执行两站真实导入，输出 `PASS CHROME_CONNECT_DETAIL status=407,502 account_rows=0 page_errors=0`。截图 `rem-r1-connect-407.png` 和 `rem-r1-connect-502.png`。
- 本轮改动位于服务端。按现有 Vite 配置内存构建，输出 `DIST_FILE_COUNT=3 IN_MEMORY_BUILD_MATCH=true`，现有 `dist/web` 三个文件逐字节一致。
- 四校验器退出 0。末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1955`。包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- `src/`、`tests/` 代码文件体积检查 `CODE_COUNT=0`。归属快照 `rem-r1-contract-snapshot.json` 得到 `modules=474 seq=274/1 missing=0 state=28`。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。

验证使用本地假站、临时数据库和合成 Cookie。现场平台及用户实际代理环境未实测。

候选包含 `src/`、`tests/` 差异及 `dist/web` 文件，共 13 件。按路径排序的文件 SHA-256 清单再取 SHA-256，得 `df9645c20152f156843502425ad38c2d0013c532b07ec4922f2cb79cfd4698a3`。

## 最高要求第 2—5 项自证

2. **模块化**。登录编排调用会话出网策略，存储会话服务只接收核验函数。HTTP 传输使用 Undici 公开接口采集 CONNECT 状态，错误文案在账号域形成。移除账号校验的出网职责时，`session-egress.js` 的选路与诊断输出一起失效。既有共享代理连接池登记为 `@state-holder proxy-agents`，登录流程继续由 `login-flows` 持有。无新增 `extends`，体积门禁通过。
3. **禁止补丁套补丁**。两站的导入、刷新和恢复走唯一的 `verifyAccountSession`。CONNECT 拒绝在已有代理连接客户端内采集，复用同一连接池、同一请求和同一站点身份协议。凭据仍使用原有密文写入与读取路径。
4. **禁止给不存在的东西加判定、校验**。会话策略的两个导出都有生产调用方。CONNECT 数字状态来自真实响应，经站点协议传给账号诊断。移除了已由共享 P/D 校验预算覆盖的 Danbooru 默认值，Pixiv 端口资格核验保留实际使用的既有预算。
5. **必须留下良好的修改空间**。P/D 平台会话的预算和出网优先级各有一处定义。CONNECT 状态在传输层采集一次，账号域集中解释。修改代理配置优先级或拒绝文案分别只涉及相应职责，导入、刷新与启动恢复共享出网变更。
