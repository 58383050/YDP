# CLOSING-13 整改 r4

B02 / seq 1098。基线为 [独立二审 r4](review-r4.md)。本轮按裁定核查旧工程的 D 站登录与凭据处理。未找到 D 站人工导入 Cookie 的实现，新增入口的条件未触发。F-01 保持开放。未提交 Git。

## 源码核查

以下旧路径以 `D:/program files/tools/codex-yande-pixiv` 为根。只查阅源码、文档和测试断言，未运行旧程序，未读取实际凭据或访问实站。

| 核查项 | 证据 |
| --- | --- |
| D 站作品与作者请求 | `app/sources.py:20` 将来源请求交给 `public_json`。`:125` 为 D 站选用 `/posts.json`，`:137` 只传 URL。`app/network.py:298` 为 D 站公开 JSON 请求限速。`:316` 选择专用端口 7907，`:330` 发起请求时未传 Cookie。 |
| D 站专用端口的用例 | `tests/test_network.py:28` 的 `test_d_json_uses_its_dedicated_port_without_p_fallback` 对公开作者与作品 JSON 请求检查端口 7907，并检查请求失败时只调用一次。 |
| 旧账号面板的登录归属 | `app/accounts.py:48` 解析 Pixiv 会话标识，`:110` 的登录由 `:131` 的 `pixiv_login_worker.py` 执行。 |
| 旧手动会话入口的归属 | `web/k-session.html:20` 提交到 `/unified/k-session`。`app/network.py:312` 仅在目标为 Konachan 时调用现有 K 会话，`:227` 的 Cookie 域名限制未包含 Danbooru。 |
| 当前工程 | `src/server/platform/routes.js:47`、`:96` 沿用 D 站原登录入口，经 `src/server/platform/accounts/login.js:30` 的 `/profile.json` 校验。启动器 `browser.js` 的 SHA-256 仍为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`。 |

因此，本轮无产品代码变更，也没有新增功能需要执行红绿测试。现有 D 站登录集成用例验证的是本地假站的提交、保存和复用。它不构成 F-01 的实站证据。

## 本轮门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2675 例、2674 通过、0 失败、1 跳过，耗时 520331.9328 ms。[完整输出](rem-r4-node-test.log) |
| 定向串测 `839-local-credential-key`、`504-account-login-state`、`812-startup-refresh-lapse-account`、`sessions.test.js`、`1098-account-restart`、`262-port-accounts` | 22 通过、0 失败 |
| `npm.cmd run build` | 退出 0，755 modules transformed。重建结果引用 `index-D3bCHl9B.js`、`index-B-mvd58V.css`，构建有既有 Sass 弃用和体积警告 |
| 按提交钩子的代码后缀扫描 `src/`、`tests/` | `CODE_COUNT=0` |
| 包核查和四支校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1888` |
| `git diff --check` | 退出 0 |
| 沿用独立二审的候选指纹算法 | 23 文件，SHA-256 `da83d8499570673cc6bb9ccd3c4bab4ff810898b0fe287c152ecd3ea50bfc73b`，与二审 r4 一致 |

## 项目最高要求第 2–5 项自证

2. **模块化**。现有模块职责、依赖方向和状态持有者均保持原状，无新增继承或模块级可变状态。通过代码文件体积检查。
3. **禁止补丁套补丁**。D 站继续使用当前工程的单一登录及身份核验路径，无兼容层或旁路。
4. **禁止给不存在的东西加判定、校验**。旧工程源码未提供受裁定约束的 D 站手动导入路径，因此未新增接口或校验。
5. **必须留下良好的修改空间**。旧工程查阅结果只进入本报告，无新增状态或业务规则副本。
