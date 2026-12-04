# CLOSING-13 整改 r3 与 CLOSING-14 独立二审 r4

范围为 B02 / seq 1098 的 F-01、F-03、本轮 Diff、直接消费方和 `dist/web`。基线为 [二审 r3](review-r3.md)，对照 [整改 r3](rem-r3.md)。HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`，Node 为 `v24.21.0`。沿用 r3 指纹算法，23 个候选文件的聚合 SHA-256 为 `da83d8499570673cc6bb9ccd3c4bab4ff810898b0fe287c152ecd3ea50bfc73b`，与整改报告一致。

## 阻断复核

### F-01 · 受控登录浏览器

**仍开放。** `src/server/platform/accounts/login.js:80` 注入并由 `:128` 调用默认启动器，实际启动点为 `src/server/platform/accounts/browser.js:24`。启动器 SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，与 r3 基线一致，该文件 Git diff 为空。整改报告登记该项未交付。本轮未执行实站登录或真人验证。

### F-03 · 停用正在核验的候选后恢复其余账号

**闭合。** `src/server/platform/routes.js:85` 的停用操作移除对应账号的存储凭据。核验响应返回后，`src/server/platform/accounts/login.js:301` 发现该候选的凭据版本已变，丢弃结果。候选循环在 `:280` 继续。退出或当前平台会话改变时，`:298` 仍中止遍历，避免迟到结果覆盖已变化的会话。

独立复验沿用真实启动入口、本地假站及临时 SQLite 库。依次登录 `d1`、`d2` 后重启，挂起 `d2` 的核验，通过 `POST /api/platform/accounts/D/d2/disable` 停用该账号，再放行迟到响应并读取账号列表。除候选回归用例覆盖的迟到 200 外，独立补验迟到 401。

| 假站迟到响应 | 停用结果 | 核验顺序 | 停用后的账号列表 | `d2` 新增失效或恢复事实 |
| --- | --- | --- | --- | --- |
| HTTP 200 | HTTP 200 | `["d2","d1"]` | `[["d1","valid"]]` | 0 |
| HTTP 401 | HTTP 200 | `["d2","d1"]` | `[["d1","valid"]]` | 0 |

仓内集成证据为 `tests/integration/platform/839-local-credential-key.test.mjs:214` 的 `1098 F-03 disabling the candidate being verified still restores the other account`。

## Diff 与联动

- 本轮生产改动限于登录域的核验结果分类，候选顺序和版本比较继续由既有仓库接口提供。无需增加状态、公开方法、迁移或重复遍历路径。账号列表仍等待同一启动核验 Promise（`src/server/platform/routes.js:56`），F-04 的首个响应集成测试通过。
- 定向回归覆盖最近凭据优先、已过期凭据回退、启动期间首个账号列表读取、账号失效隔离、端口账号重启、邮箱与备注保存及单端口退出。共 22 项，全部通过。
- 独立使用现有 Vite 配置进行内存构建（`build.write=false`），核对完整文件清单并逐字节比较。HTML 445 B、`index-D3bCHl9B.js` 657302 B、`index-B-mvd58V.css` 826755 B，三者均与候选 `dist/web` 一致。

## 独立门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2675 例、2674 通过、0 失败、1 跳过、0 取消，耗时 495721.2051 ms |
| 定向串测 `839-local-credential-key`、`504-account-login-state`、`812-startup-refresh-lapse-account`、`sessions.test.js`、`1098-account-restart`、`262-port-accounts` | 22 通过、0 失败 |
| 按提交钩子代码后缀扫描 `src/`、`tests/` | `CODE_COUNT=0`，`main.js=19704 B`、`login.js=18907 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1888` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过 |
| `git diff --check` | 退出 0 |

## 结论

F-03 闭合，直接消费方回归与构建产物验证通过。F-01 仍是本轮验收的阻断项。

CLOSING13_AUDIT_R4: FAIL
