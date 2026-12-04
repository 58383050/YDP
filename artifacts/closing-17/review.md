SECOND_REVIEW_FULL: FAIL/2

# CLOSING-17 独立二审 r1

B02 · seq 1098 · 全量审核

本轮以候选工作树、`artifacts/closing-17/exec-report.md`、`REVIEW.md` 和 seq 1098 的 B02 现行裁定为依据。运行验证使用本地假站与合成 Cookie。

基线为 `64c52317cf62d5ea298f4356c0375ee96277b9d7`。候选指纹涵盖 `src` 和 `tests` 变更及 `dist/web` 文件，共 13 件。按路径排序的文件 SHA-256 清单再取 SHA-256，得 `1b0effa9a76613d4253c0202df688f08f341aef70201a854e44d19b3ad1132d9`。

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0 · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0 · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0 · `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | exit 0 · `PASS ZERO-READER keys=1953` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0 · `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，ZIP 已比对 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子规定的代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`，最大文件 19,957 B |
| `node --test --test-concurrency=1 --test-reporter=dot` 全仓串测 | exit 0 · 0 fail |
| `node --test --test-concurrency=1` 定向 7 个 `1098*.test.mjs`、`654-port-login-timeout.test.mjs`、`egress-whitelist.test.js` | exit 0 · 26 pass / 0 fail |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | exit 0 · 无输出 |

## 阻断项

### F-01 · 成功导入后，账号刷新与重启复用绕过可用代理

类别为需求义务缺失与跨层契约断裂（`REVIEW.md` §1.1、§1.2，最高要求 1）。`artifacts/B02/rule-table.md:85` 记载 seq 1098 的现行验收义务，包括持久化、重启复用及非当前账号刷新。导入在 `src/server/platform/accounts/login.js:89-98` 使用已解析的出网代理。账号刷新进入 `src/server/platform/routes.js:73-79`，启动恢复从 `src/server/main.js:378` 调用 `restorePlatformSessions`。两条路径在 `src/server/platform/accounts/stored-session.js:35-46,74-79` 汇合，经 `src/server/platform/accounts/login.js:332-335` 调用同一个身份核验协议，但没有传入 `egress`。`src/server/platform/http-get.js:54-58` 因而使用直连。自动代理保持设置且持续可用时，账号仍无法刷新或恢复。

独立探针用 `tests/integration/platform/_fixture.js:313` 起真实账号路由与临时 SQLite。把 D 站目标设为本地直接连接会被断开的地址，通过同一个运行进程的 `http_proxy` 提供可访问该目标的本地代理。代理只对收到完整合成 Cookie 的 `/profile.json` 返回 UID 315。经真实导入与刷新 API 请求，再清除运行时会话并调用生产启动使用的恢复服务。期间保持代理可用，实测如下。随后关闭首个服务，以同一磁盘库创建新服务并调用生产启动恢复链，确认密文仍在而会话未激活。

```text
IMPORT status=success proxy_hits=1
REFRESH HTTP=200 ok=false reason=connection proxy_hits=1
RESTORE active_uid=null account_state=unknown proxy_hits=1
REOPEN_DB credential_present=true account_state=unknown active_uid=null proxy_hits=1
```

同类范围覆盖 P/D 的平台账号复用。整改验收应在直连不可用、自动代理仍可用的同一场景验证导入、刷新与重启恢复通过，维持端口卡固定出口与身份隔离。

### F-02 · HTTPS 代理拒绝 CONNECT 时，校验诊断丢失实际原因

类别为需求义务失真（`REVIEW.md` §1.1，最高要求 1）。`artifacts/closing-17/dispatch-exec.md`「实机问题」第 2 项要求校验失败明确指出具体出网或端口原因。HTTPS 平台请求经过 `src/server/platform/http-get.js:25-34,54-70`。代理返回非 200 的 CONNECT 响应时，传输层只提取异常 `code`，没有保留可辨认的代理拒绝原因，`src/server/platform/accounts/import-egress.js:89-100` 因而生成同一条泛化文案。它经 `src/server/platform/accounts/login.js:101-103,207-211` 到 `src/web/platform/CookieImport.vue:62,72` 直接显示。

独立探针把 P 站目标设为 `https://127.0.0.1:4443`，`https_proxy` 指向本地代理。对 `/api/platform/login` 连续提交同一合成多字段 Cookie，代理在同一 CONNECT 入口先返回 `407 Proxy Authentication Required`，再返回 `502 Bad Gateway`。代理确认收到两次 CONNECT，两个响应的 JSON 逐字段相等，账号记录数为 0。

```text
CONNECT_407 status=failed reason=connection detail=无法建立连接（环境代理 127.0.0.1:9917 → 127.0.0.1:4443）
CONNECT_502 status=failed reason=connection detail=无法建立连接（环境代理 127.0.0.1:9917 → 127.0.0.1:4443）
```

同类范围覆盖 P/D 经代理的 HTTPS 校验。整改验收应能区分代理要求认证与代理上游故障，并保留现有路径信息及脱敏约束。

## 已验证行为与构建产物

- 两站合成多字段 Cookie 按完整请求头到达各自校验端点。自动代理、`NO_PROXY`、显式端口优先级、端口范围及原有绑定行为有定向用例覆盖。Windows 手动代理以注册表输出样本验证。另以本地受信 TLS 假站和真实 CONNECT 代理验证两站，输出 `PASS HTTPS_CONNECT_MULTI_COOKIE tunnels=2 platform_accounts=2 cookie_headers_unchanged=true`。
- Danbooru 独立本地 HTTP 探针在返回响应头后延迟发送正文，`SLOW_BODY elapsed_ms=5463 status=success`。停滞响应在 `elapsed_ms=15019` 返回 `failed / timeout`，详情显示直连端点和 15 秒预算。
- 官方 Chrome 加载交付的 `dist/web`，选择 Pixiv 自定义端口并打开登录流程后，完整 Cookie 经本地代理到达假站并显示 UID，输出 `PASS UI_PIXIV_FULL_COOKIE_PROXY hits=1 account_uid=777`。Danbooru 选择已关闭端口后显示 `ECONNREFUSED`，账号和目标站访问记录均为空，输出 `PASS UI_DANBOORU_CONNECTION_REFUSED reason=ECONNREFUSED accounts=0 page_errors=0`。JS 和 CSS 的 HTTP 状态均为 200。
- 使用 Vite 和 Vue 2 插件按 `vite.config.js` 的配置内存构建，`build.write=false`。输出 `DIST_FILE_COUNT=3 IN_MEMORY_BUILD_MATCH=true`。`dist/web/index.html`、`assets/index-CCZbyC6h.js`、`assets/index-CgmJVbDl.css` 文件名和内容均逐字节匹配。

## 最高要求核对

| 要求 | 判定与依据 |
| --- | --- |
| 1 功能完整 | FAIL。导入、刷新、启动复用和 HTTPS 代理诊断见 F-01、F-02。 |
| 2 模块化 | 本轮改动使用账号域注入、路由导出面和共享 HTTP 传输。`resolveImportEgress`、`importNetworkDetail` 的生产读面均在登录编排，移除导入出网职责时两项输出均失效。新增流程字段由既有 `login-flows` 持有，无新增模块级可变状态或 `extends`，代码体积门禁通过。 |
| 3 禁止补丁套补丁 | 导入沿用既有 Cookie 解析、站点身份核验、代理传输和密文写入。F-01 的修正需覆盖复用调用链。 |
| 4 禁止给不存在的东西加判定、校验 | 新端口校验位于 HTTP 输入边界，网络详情由两个站点验证器与 Cookie 导入界面真实消费。 |
| 5 必须留下良好的修改空间 | 导入的 15 秒预算和自动代理优先级各有一处定义。代理复用时应由同一出网策略供给。 |

实机 Pixiv/Danbooru、用户现场代理及 Windows PAC/WPAD 未验证。浏览器探针使用真实构建和本地假站，按本轮唯一交付物授权记录文字结果。

CLOSING17_AUDIT_R1: FAIL
