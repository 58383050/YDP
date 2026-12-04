# CLOSING-13 整改 r2 执行报告

B02 / seq 1098。对照 `artifacts/closing-13/review-r2.md`，F-03 与 F-04 已整改并取得运行证据。F-01 仍开放。未提交 Git。

## 逐项交付

| 项目 | 实现和运行证据 |
| --- | --- |
| F-01 · 受控登录浏览器 | 本轮未实现自动化标识隐藏，未接入真实 Danbooru 或执行 Turnstile 验证。 |
| F-03 · 多账号重启 | `src/server/platform/accounts/repository.js:59` 按已保存凭据更新时间由新到旧读取同平台活动账号，同时间以账号 ID 决定顺序。`src/server/platform/accounts/login.js:276` 逐一核验，命中有效凭据后恢复该账号会话。凭据失效沿既有事实发布接口限于对应 UID（`login.js:370`）。`tests/integration/platform/839-local-credential-key.test.mjs:189` 用实际 `main.js` 复现并覆盖两份都有效、旧凭据已过期及最新凭据已过期三个场景。 |
| F-04 · 已打开的账号管理页 | `src/server/main.js:379` 启动核验，由账号列表路由在 `src/server/platform/routes.js:56` 等待这次核验结束再响应。已打开的页面在 `src/web/platform/AccountPanel.vue:12` 显示读取提示，首个响应返回时沿现有渲染路径显示核验后的状态。`tests/integration/platform/839-local-credential-key.test.mjs:214` 固定假站核验时序，验证请求在核验中等待、核验完成后首个响应为 `valid`。实际 Chrome 使用重新构建的 `dist/web`，先看到读取提示，放行本地假站后同一页面显示「登录有效」，账号列表只请求 1 次。 |

[选择] 使用现有账号列表请求等待进程启动核验。页面保留现有请求、响应形状和更新方式；等待期间显示读取提示。另一可行方案是用轮询或状态通知刷新，需引入独立的刷新时序。健康检查和端口账号接口可以在启动核验期间响应。

## 红态与绿态

- `node --test --test-concurrency=1 --test-name-pattern 'F-03|F-04' tests/integration/platform/839-local-credential-key.test.mjs` 红态 0 通过、2 失败。两个有效账号的用例实际为 `[valid, unknown]`，期望 `[unknown, valid]`。启动核验未结束时，账号列表实际已返回，期望仍等待。
- 跨账号失效回归红态为 0 通过、1 失败。登记旧 UID 的失效事实导致当前另一个 UID 由 `valid` 转为 `unknown`。同一 [504 用例](../../tests/integration/platform/504-account-login-state.test.mjs) 已回归通过。
- 整改后定向串测为 21 通过、0 失败。命令为 `node --test --test-concurrency=1 tests/integration/platform/839-local-credential-key.test.mjs tests/integration/platform/504-account-login-state.test.mjs tests/integration/platform/812-startup-refresh-lapse-account.test.mjs tests/integration/platform/sessions.test.js tests/integration/platform/1098-account-restart.test.mjs tests/integration/platform/262-port-accounts.test.mjs`。

## 门禁

| 命令或验证 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2674 例、2673 通过、0 失败、1 跳过，耗时 518432.6862 ms。[完整输出](rem-r2-node-test.log) |
| `npm.cmd run build` | 退出 0，755 modules transformed。新入口引用 `index-D3bCHl9B.js` 和 `index-B-mvd58V.css`。仍有 Sass 弃用和打包体积警告 |
| `node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs tests/e2e/platform-accounts.spec.js tests/e2e/dashboard/1098-port-account-note.spec.js --workers=1 --output=D:/tmp/r275-closing-13-rem-r2-e2e` | 4 通过、0 失败 |
| Chrome 访问实际入口和已构建静态产物，暂缓本地假站的核验响应 | `F04_BUILT_CHROME`，`badge=登录有效`，`uiListReads=1` |
| 扫描 `src/` 和 `tests/` 中提交钩子规定的代码后缀 | `CODE_COUNT=0`，`main.js=19704 B`，`login.js=18849 B` |
| 包核查及四支校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1888` |
| `node tools/export-contract.mjs --out artifacts/closing-13/rem-r2-contract-snapshot.json --seqs 1098` | `SNAPSHOT modules=465 seq=274/1 missing=0 state=23` |
| `git diff --check` | 退出 0 |

## 项目最高要求第 2–5 项自证

2. **模块化**。仓库查询凭据顺序，登录域核验凭据并恢复会话，组合根将启动结果交给 HTTP，页面呈现请求状态。模块间通过公开方法和 Promise 接线。无新增继承或模块级可变状态，启动流程有脱离 UI 的集成证据，代码体积检查通过。
3. **禁止补丁套补丁**。多个候选复用原站核验和会话激活；过期凭据及查新失效共用一个事实发布入口。账号列表沿原路由投影会话。
4. **禁止给不存在的东西加判定、校验**。SQL 读取实际存在的活跃凭据。异步核验返回时核对现存会话与凭据版本，防止覆盖在途登录或停用结果。新增仓库函数和启动结果都有生产调用点。
5. **必须留下良好的修改空间**。最近成功登录顺序取自既有凭据更新时间，页面使用账号列表原有字段，核验结果仍由既有会话与登录事实投影。
