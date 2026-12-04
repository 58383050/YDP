# CLOSING-13 整改 r4 与 CLOSING-14 独立二审 r5

本轮复核 B02 / seq 1098 对应派单中的 F-01、整改 Diff、直接消费方及 `dist/web`。基线为 [独立二审 r4](review-r4.md)，对照 [整改 r4](rem-r4.md)。运行环境为 Node `v24.21.0`，HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`。

## F-01 复核

**保持开放。** 独立读取整改报告所列旧工程源码。旧 `app/sources.py:24`、`:125`、`:137` 将 D 站作品请求交给公开 JSON 取数。`app/network.py:316` 为该站请求选择专用端口，`:330` 的调用未传 Cookie。旧手动会话入口位于 `web/k-session.html:20`，范围为 Konachan（`app/network.py:312`）。旧账号登录入口在 `app/accounts.py:110`，由 `:131` 的 Pixiv worker 执行。上述源码证据支持整改报告关于 D 站人工导入条件未触发的结论。

当前工程仍由 `src/server/platform/routes.js:47`、`:96` 进入 `startLogin`，默认启动器由 `src/server/platform/accounts/login.js:80` 注入、`:128` 调用，执行点为 `src/server/platform/accounts/browser.js:24`。该文件 Git diff 为空，SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，与 r4 基线一致。F-01 没有新增实现或验收证据。旧工程源码仅作只读核对。未执行旧程序、读取实际凭据或访问实站。

## Diff、直接消费方和构建产物

- 按 r4 算法核对 23 文件，聚合 SHA-256 为 `da83d8499570673cc6bb9ccd3c4bab4ff810898b0fe287c152ecd3ea50bfc73b`，与二审 r4 及整改报告一致。候选源码、测试与前端产物均无字节变化。
- 独立回归覆盖 D 站本地登录、凭据保存及复用，F-03 候选停用后的继续恢复、F-04 启动时状态同步、账号及端口隔离。定向串测 22 项全部通过。
- 用 Chrome 加载候选 `dist/web`，通过账号管理页和本地假 Danbooru 验证 D 站登录、取消停用和确认停用。页面显示 `d1` 和「登录有效」，存储凭据数先为 1、确认停用后为 0。停用期间假站新增请求 0 次，页面错误 0。这项验证覆盖现有 UI 到服务端的消费链。
- 通过 Vite `build.write=false` 在内存中独立构建，比较完整文件清单和生成字节。`index.html`（445 B）、`index-D3bCHl9B.js`（657302 B）、`index-B-mvd58V.css`（826755 B）均与候选产物一致。

## 独立门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2675 例、2674 通过、0 失败、1 跳过、0 取消，耗时 503185.0242 ms |
| 定向串测 `839-local-credential-key`、`504-account-login-state`、`812-startup-refresh-lapse-account`、`sessions.test.js`、`1098-account-restart`、`262-port-accounts` | 22 通过、0 失败 |
| 按提交钩子代码后缀扫描 `src/`、`tests/` | `CODE_COUNT=0`，`main.js=19704 B`、`login.js=18907 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1888` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过 |
| `git diff --check` | 退出 0 |

## 结论

旧工程调查的条件性结论成立。F-01 缺少闭合证据，仍是本轮的验收阻断项。当前候选的直接消费方回归和构建产物核对通过。

CLOSING13_AUDIT_R5: FAIL
