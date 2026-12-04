# CLOSING-13 整改 r5 与 CLOSING-14 独立二审 r6

本轮复核 B02 / seq 1098 的 F-01、方案 B 交付、直接消费方回归和 `dist/web`。以 [独立二审 r5](review-r5.md) 为基线，对照 [整改 r5](rem-r5.md)。Node 为 `v24.21.0`，HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`。

## F-01 · 方案 B 交付核对

**仍开放。** 整改报告登记方案 B 未实施。独立比对候选源码、测试及构建文件，共 23 个文件，聚合 SHA-256 为 `da83d8499570673cc6bb9ccd3c4bab4ff810898b0fe287c152ecd3ea50bfc73b`，与二审 r5 的候选指纹一致。未发现本轮新增的人工导入入口、服务端实现、持久化或绑定逻辑，也没有对应的红绿测试及端到端验收证据。

现有账号页入口见 `src/web/platform/AccountPanel.vue:30`、`:98`，服务端入口见 `src/server/platform/routes.js:47`、`:96`，仍由 `src/server/platform/accounts/login.js:128` 调用浏览器启动器。启动器 `src/server/platform/accounts/browser.js` 的 Git diff 为空，SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`。本轮未访问 Danbooru 实站或运行真人验证。

## 直接消费方与构建产物

- 定向串测覆盖既有 D 站登录、凭据保存和复用、账号与端口隔离，以及 F-03、F-04 的上轮回归。22 项全部通过。
- Chrome 加载候选 `dist/web`，用本地假站复验账号页登录、取消停用和确认停用。页面显示 `d1` 与「登录有效」，凭据数由 1 降为 0，停用期间假站新增请求 0 次，页面错误 0。这是既有路径的联动证据。
- 用现有 Vite 配置做内存构建（`build.write=false`），完整文件清单及字节比对通过。入口 HTML 为 445 B，`index-D3bCHl9B.js` 为 657302 B，`index-B-mvd58V.css` 为 826755 B，三者均与 `dist/web` 一致。

## 独立门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2675 例、2674 通过、0 失败、1 跳过、0 取消，耗时 494628.3097 ms |
| 定向串测 `839-local-credential-key`、`504-account-login-state`、`812-startup-refresh-lapse-account`、`sessions.test.js`、`1098-account-restart`、`262-port-accounts` | 22 通过、0 失败 |
| 按提交钩子代码后缀扫描 `src/`、`tests/` | `CODE_COUNT=0`，`main.js=19704 B`、`login.js=18907 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1888` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过 |
| `git diff --check` | 退出 0 |

## 结论

方案 B 未交付，F-01 继续阻断验收。既有登录链回归和构建产物核对通过。本轮未提交 Git。

CLOSING13_AUDIT_R6: FAIL
