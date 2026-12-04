# CLOSING-13 整改 r2 与 CLOSING-14 独立二审 r3

基线为 [二审 r2](review-r2.md)，候选取 [整改 r2](rem-r2.md) 对应的当前工作树。范围为 B02 / seq 1098 的 F-01、F-03、F-04、本轮改动、直接消费方和 `dist/web`。HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`，Node 为 `v24.21.0`。沿用 r2 指纹算法，纳入 `src/`、`tests/` 的变更和未跟踪文件、浏览器启动器与 `dist/web`，共 23 文件，SHA-256 为 `3c89c5a9e2690cb94e5e4c8394e098ee2aeeb99b1d6d091014af92ae342742c6`。

## 既有阻断复核

### F-01 · 受控登录浏览器

**仍开放。** `src/server/platform/accounts/login.js:128` 仍调用由 `:80` 注入的默认启动器，候选实际启动点为 `src/server/platform/accounts/browser.js:24`。独立计算该文件 SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，与 r2 基线一致。执行报告登记未交付。未运行实站登录或真人验证。

### F-03 · 同平台多账号重启恢复

**上轮两个复现场景已通过。启动核验期间停用候选账号仍会遗漏可恢复会话（REVIEW.md §1.2、§1.5）。**

新查询按凭据更新时间降序取活动账号（`src/server/platform/accounts/repository.js:59`）。独立通过登录 API 依次登录本地假 Danbooru 的 `d1` 和 `d2`，复用临时 SQLite 库和密钥启动真实 `main.js`。用账号列表响应核对投影并在假站记录核验顺序：

| 条件 | 实际请求 | 实际状态 |
| --- | --- | --- |
| 两份凭据均有效 | `["d2"]` | `d1=unknown, d2=valid` |
| 最新凭据 `d2` 返回 401 | `["d2","d1"]` | `d1=valid, d2=lapsed` |
| `d2` 核验在途，本地停用该账号，`d1` 仍有效 | `["d2"]` | 停用 HTTP 200，启动核验后的列表仅有 `d1=unknown` |

第三行的独立复现是在假站收到 `d2` 的 `/profile.json` 后暂缓响应，经 `POST /api/platform/accounts/D/d2/disable` 提交 `{"confirm":true}`，收到 200 后放行假站，再读取 `GET /api/platform/accounts`。停用经 `src/server/platform/routes.js:85` 删除 `d2` 的凭据。`login.js:298` 将凭据版本变化与当前会话变化归并为 `verification_interrupted`，`:280` 随即终止整个平台的遍历。丢弃停用账号的迟到结果成立，其他有效账号也随这次遍历被跳过。此路径由本轮新增的多账号恢复循环触发，既有 F-03 系列测试只覆盖核验期间账号集合稳定的情况。

### F-04 · 已打开页面与启动核验结果同步

**闭合。** `src/server/main.js:379` 启动核验并将同一个 Promise 经 `src/server/http/routes.js:194` 交给账号列表。`src/server/platform/routes.js:56` 等待核验结束后投影状态。`src/web/platform/AccountPanel.vue:12` 在首个列表响应前显示读取提示，之后由既有读取链渲染结果。独立在真实 `main.js` 和候选 `dist/web` 上暂缓本地假站核验，Chrome 显示「正在读取账号状态」。放行后同一页面显示「登录有效」，账号列表请求数为 1，页面错误为 0。

## 改动与直接消费方

- 仓库负责凭据候选的持久化排序，登录域复用既有 UID 和会话核验。启动编排通过 Promise 接入原列表路由，账号面板沿既有对象契约消费结果。新增调用均有生产调用方，模块依赖单向，未新增继承或模块级可变状态。
- 定向测试覆盖 504 账号列表状态、812 失效事实、平台会话、端口账号重启、邮箱与备注保存及单端口退出。向另一个 UID 登记失效时，当前有效会话仍可读。F-03 的在途停用缺陷如上。
- 端口备注的 Chrome 回归使用候选静态文件。保存按钮与重新登录按钮同排，PATCH 返回 200，重开账号服务并刷新后仍读到「二审 r3 备注」，页面及控制台错误为 0。
- 用现有 `vite.config.js` 做内存构建（`build.write=false`）并逐字节比较 3 个文件。入口 HTML 为 445 B，引用的 JS 为 `index-D3bCHl9B.js`（657302 B），CSS 为 `index-B-mvd58V.css`（826755 B），三者与候选 `dist/web` 一致。

## 独立门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2674 例、2673 通过、0 失败、1 跳过、0 取消，耗时 509551.914 ms |
| 定向串测 `839-local-credential-key`、`504-account-login-state`、`812-startup-refresh-lapse-account`、`sessions.test.js`、`1098-account-restart`、`262-port-accounts` | 21 通过、0 失败 |
| 按提交钩子代码后缀扫描 `src/`、`tests/`，筛 `Length -gt 20000` | `CODE_COUNT=0`，`main.js=19704 B`，`login.js=18849 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1888` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，ZIP 对照通过 |
| `git diff --check` | 退出 0 |

## 结论

F-04 闭合。F-01 缺交付，F-03 在核验期间停用候选账号时仍会漏掉可恢复的有效凭据。两项继续阻断验收。

CLOSING13_AUDIT_R3: FAIL
