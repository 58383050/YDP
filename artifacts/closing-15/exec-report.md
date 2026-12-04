# CLOSING-15 执行报告

B02 · 派单 SEQ 1098 · Danbooru 人工导入 Cookie（追加用户裁定 B）

## 需求归属和交付

原始 seq 1098（`S08-3/Pixiv`）要求保留 Pixiv 受控浏览器辅助登录。Danbooru 人工导入是本次追加用户裁定，沿用派单的 seq 前缀组织用例。Pixiv 原义务由既有受控登录用例继续覆盖。

| 交付 | 实现位置 | 可运行证据 |
|---|---|---|
| 设置页验证并激活 Danbooru 登录，刷新身份和登录状态 | `src/web/platform/AccountPanel.vue:31`、`src/server/platform/routes.js:26`、`src/server/platform/accounts/login.js:102` | `1098 Danbooru cookie import encrypts both bindings and restores them from the reopened database`、浏览器用例 `1098 imports Danbooru cookies from settings and the Danbooru port card` |
| 指定 Danbooru 端口验证与加密绑定，账号域和其他端口各自隔离 | `src/web/dashboard/PortAccount.vue:14`、`src/server/platform/routes.js:50`、`src/server/platform/accounts/login.js:209` | 同一集成用例断言 7907 指定出口、设置页会话未被换绑、7911 未新增绑定。浏览器用例刷新后仍显示已绑定账号。 |
| 输入格式、远端身份和权限范围校验，失败保留现有有效凭据 | `src/server/platform/accounts/danbooru-session.js:6`、`src/server/platform/accounts/login.js:102`、`src/web/platform/DanbooruCookieImport.vue` | `1098 rejects invalid, expired and non-Danbooru cookie submissions without replacing existing bindings`。浏览器用例先提交过期 Cookie，再成功导入并验证界面反馈。 |
| 并发导入和退出与校验交错的状态收口 | `src/server/platform/accounts/login.js:102`、`src/server/platform/accounts/login.js:407` | `1098 logging out while port cookie verification is pending prevents a late binding` |
| 两种绑定加密落盘，平台重启复用，端口重启回读 | `src/server/platform/accounts/login.js:209`、`src/server/platform/accounts/login.js:336`、`src/server/platform/accounts/login.js:344` | 关闭服务和真 SQLite 库、用相同数据目录重新打开，检查数据库字节、平台真实重验、端口解密后回读及响应字段白名单。 |
| Pixiv 与 Danbooru 的受控入口继续可用 | `src/server/platform/routes.js:26`、`src/server/platform/accounts/login.js:74` | `tests/integration/platform/sessions.test.js` 和 `262-port-accounts.test.mjs`。Chrome 回归覆盖 Pixiv 慢登录、两站并行登录、Pixiv 端口登录及端口备注重启。 |

[选择] 现有两个 POST 登录端点以 `cookie` 字段选择人工导入，提交体沿用同源 JSON。未带该字段时应用原受控浏览器契约。替代方案是独立导入端点，会重复表达平台账号和端口账号两个已有资源的写入入口。人工导入校验结束后直接返回结果，受控窗口仍按原流程轮询。

[选择] 设置页与端口卡片复用一个遮蔽输入表单。替代方案是在两处分别实现表单，会重复保存状态、清除输入和失败提示。浏览器验证使用隔离 Playwright 配置及本地夹具。端口夹具核对传入的 7907 出口后走本地假站点，真实代理线路与真实 Danbooru 会话留待有授权的站点验收。

## 红态和绿态证据

- 红态 Node 定向用例 3 项失败，原端点进入受控登录、未拒绝非法输入、未直接校验导入值。见 `red-node.log`。
- 红态 Chrome 1 项失败，Danbooru 设置区找不到 Cookie 字段。见 `red-e2e.log`。
- `node --test` 定向运行人工导入、既有 P/D 登录、端口绑定、状态、超时与出网守卫，共 20 通过、0 失败。见 `final-focused-node.log`。837 凭据展示守卫单独复跑 1 通过、0 失败。全仓首轮发现该守卫把导入表单的提交函数绑定当成凭据展示，修正后只排除该函数属性，原响应和插值字段仍检查。
- `node node_modules/@playwright/test/cli.js test --config artifacts/closing-15/playwright.config.mjs 1098-danbooru-cookie-import 52-account-fields 1098-pixiv-home-login 1098-port-account-note 1098-pixiv-port-login-forbidden --workers=1 --output=artifacts/closing-15/green-e2e` → 6 通过。导入用例另跑 1 通过，见 `final-e2e.log`，截图为 [设置失败](final-e2e/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/settings-rejected.png)、[设置成功](final-e2e/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/settings-imported.png)、[7907 绑定成功](final-e2e/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/port-imported.png)。
- `node node_modules/vite/bin/vite.js build` → 757 个模块构建成功，已更新 `dist/web`。Vite 仍报告 Sass 弃用和产物体积提示。见 `build.log`。
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行 `PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1904`。代码体积 `CODE_COUNT=0`，登录模块 19,422 B。归属快照 `modules=467 seq=274/1 missing=0 state=23`。见 `final-gate.log` 与 `contract.json`。
- `node --test --test-concurrency=1` 最终重跑 → 2678 项，2677 通过、0 失败、1 跳过，见 `retry-full-node.log`。上一轮 `final-full-node.log` 记录历史快照的 R12 PATCH 用例随机取得 Fetch 禁用端口，异常为 `fetch failed / bad port`。最终重跑通过两处 R12 同名用例。

## 最高要求第 2—5 项自证

2. **模块化**。Danbooru 会话模块负责 Cookie 头解析与上游身份判读，账号登录服务负责登录流程、凭据和绑定。HTTP 请求由账号登录服务注入，继续经过既有出网通道。前端表单只管导入交互，通过传入的提交和刷新函数对接两种绑定。流程在途互斥复用已有 `login-flows` 状态持有者，导入值只驻留于表单与验证调用。新增代码采用函数组合，体积机检见最终门禁。
3. **禁止补丁套补丁**。受控浏览器、人工导入和重启复用共用 Danbooru `/profile.json` 验证。两种登录方式共用平台及端口凭据各自的入库函数，密钥、加密及表结构沿用既有实现。
4. **禁止给不存在的东西加判定、校验**。校验针对已存在的 POST 输入、站点响应和在途流程。新增服务接口有真实路由消费，新增表单只有两个真实消费者。端口归属直接使用服务端已有映射及端口视图源字段。
5. **必须留下良好的修改空间**。Danbooru 身份协议和提示分别集中在会话验证模块和表单。账号、端口和凭据的写入沿用各自现有权威入口，重新授权、停用及重启恢复沿既有链路。
