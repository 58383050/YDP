SECOND_REVIEW_INCREMENTAL: PASS/0

# CLOSING-17 独立二审 r2

B02 · seq 1098 · 基线 `artifacts/closing-17/review.md` · 整改报告 `artifacts/closing-17/rem-r1.md`

本轮核查 F-01、F-02、本轮差异、直接调用方和 `dist/web`。相对 `64c52317cf62d5ea298f4356c0375ee96277b9d7`，候选 `src/`、`tests/` 变更和 `dist/web` 共 13 件。按路径排序的文件 SHA-256 清单再取 SHA-256，得 `df9645c20152f156843502425ad38c2d0013c532b07ec4922f2cb79cfd4698a3`，与整改报告一致。

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0 · `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0 · `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0 · `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | exit 0 · `PASS ZERO-READER keys=1955` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0 · `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，ZIP 已比对 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`，最大 19,957 B |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | exit 0 · 无输出 |
| `node --test --test-concurrency=1` 全仓串测 | exit 0 · 2679 tests / 2678 pass / 0 fail / 1 skipped · 531514.4913 ms |
| `node --test --test-concurrency=1` 定向 seq 1098、端口超时、存量会话与出网守卫 | exit 0 · 35 pass / 0 fail |

全仓跳过项为既有端口探测用例。所有候选端口已占用时，该用例按既定条件跳过。门禁完成后复算候选指纹，13 个文件保持一致。

## 原阻断复核

### F-01 · 已闭合

`src/server/platform/routes.js:78` 的刷新入口与 `src/server/main.js:378` 的启动恢复通过 `stored-session.js:35,74` 调用 `login.js:338` 注入的核验函数。导入在 `login.js:104` 调用同一函数。`login.js:46-57` 统一解析代理并用该出口完成在线身份核验，P/D 共享 15 秒请求预算。`stored-session.js:47-65` 继续检查会话中断、凭据版本及 UID。

独立起两个 `main.js` 进程并依次打开同一磁盘库。两站目标的直连端点固定返回 503，代理只对收到对应完整合成 Cookie 的校验请求返回正确身份。分别完成导入、平台账号刷新、退出和重启，实际输出如下。

```text
PASS R2_MAIN_RESTART P=863:valid D=271:valid proxy_import=2 proxy_refresh=2 proxy_restore=2 direct=0
```

`1098-cookie-import-egress.test.mjs:129` 的定向复跑通过。`login.js:87,104,268` 的端口卡与端口资格核验仍使用显式出口。`1098-account-port-binding.test.mjs:54,71,83,133` 和 `1098-port-credentials.test.mjs:15,68` 分别覆盖端口凭据读写、同 UID 隔离、资格核验及取消未完成校验。

### F-02 · 已闭合

`src/server/platform/http-get.js:27,52,80-89` 经公开的 `clientFactory`／`Pool.compose` 在 CONNECT 响应处采集数字状态，继续使用既有代理连接池。`accounts/pixiv-session.js:32-35` 和 `accounts/danbooru-session.js:2-9` 将状态交给账号核验，`accounts/session-egress.js:89-107` 形成脱敏详情，`src/web/platform/CookieImport.vue:62,72` 显示结果。定向复跑 `1098-cookie-import-egress.test.mjs:193` 通过。

Chrome 加载现有 `dist/web`，通过隔离服务分别提交 P/D 合成 Cookie，实际显示三种代理拒绝。代理的 CONNECT 报文未收到站点 Cookie，响应详情无代理认证值或测试 Cookie，失败后账号表为空。

```text
PASS R2_CHROME_CONNECT 407=auth 502=upstream 403=tunnel_denied credentials_exposed=0 accounts=0 assets=200,200 console_errors=0
导入失败：代理需要认证（环境代理 127.0.0.1:5372 → 127.0.0.1:4443，HTTP 407）
导入失败：代理上游故障（环境代理 127.0.0.1:5372 → 127.0.0.1:4443，HTTP 502）
导入失败：代理拒绝建立隧道（环境代理 127.0.0.1:5372 → 127.0.0.1:4443，HTTP 403）
```

直接消费方覆盖 `http-get.js:147` 的下载流。独立以本地 TLS 代理和 TLS 目标测试并发拒绝、后续成功及二进制流。代理授权头只交给代理，目标 Cookie 只交给目标，下载调用保持既有 `download_connection` 分类。

```text
PASS R2_HTTPS_PROXY concurrent_status=407,502 httpStream_refusal=download_connection tls_get=200 tls_stream=200 bytes=5 auth_scoped=true
```

## 本轮差异与构建核对

- **功能完整**。F-01、F-02 均通过真实路由与本地代理复验。端口资格核验、会话隔离和下载传输的直接消费方通过本轮验证。
- **模块化**。`session-egress.js` 的选路与诊断仅由 `login.js:48,57` 在账号在线核验中消费，移除该出网职责时两项输出一起失效。`http-get.js` 的导出消费方通过公开传输接口使用它，CONNECT 处理复用 Undici 公开组合接口。`proxyAgents` 的读写均在该文件 `:42-60`，与 `@state-holder proxy-agents` 登记一致。登录与已验证账号继续由既有持有者管理。无新增 `extends`，体积门禁通过。
- **禁止补丁套补丁**。账号校验的自动代理解析与各站身份协议各只有一处实现。拒绝状态在已存在的 CONNECT 路径采集一次，下载与账号均复用原传输。
- **禁止给不存在的东西加判定、校验**。新增状态由两个站点协议和账号诊断实际消费。删去了 Danbooru 已无调用方的单独预算默认值，P 站原口资格核验仍使用其默认值。
- **必须留下良好的修改空间**。调整自动出网规则只涉及选路函数，通用传输层只提供数字状态，界面沿用已有 `detail` 读点。账号核验预算由共同入口定义。
- **构建产物**。按 `vite.config.js` 的 Vue 2 插件和根目录配置内存构建。`index.html`、`assets/index-CCZbyC6h.js`、`assets/index-CgmJVbDl.css` 名称和内容逐字节匹配，输出 `DIST_FILE_COUNT=3 IN_MEMORY_BUILD_MATCH=true`。

运行取证使用本地假站、临时数据库和合成 Cookie。真实站点与现场代理未实测。

原阻断闭合 2/2。本轮新增阻断 0。

CLOSING17_AUDIT_R2: PASS
