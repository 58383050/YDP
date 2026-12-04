# CLOSING-16 独立二审 r1

批次 B02，seq 1098。审核当前工作树中的账号设置、端口卡及其共用服务，并对照执行报告、当前裁定和规则原件。候选基于 `cef831dcf5abd5aeec4fa98f97c8d81d30a34d00`，工作树 `src/`、`tests/` 的 Git 可见现存文件 1,560 个，按路径与文件 SHA-256 合成指纹 `fb59b560ad4b7e7d68d9f185ef6c50a551a90c275a6cf4bd7e931268866950cc`。

## 独立门禁

- `node --test --test-concurrency=1` 完成，实际输出 `NODE_EXIT=0`，全仓串测无失败。本次输出过滤未保留 Node 的计数行。执行席日志的 `2683 tests / 2682 pass / 0 fail / 1 skipped` 为执行席原始计数。
- 需求包核查退出码 0，`PASS_PACKAGE_CHECKS_ONLY`。
- 四支校验器退出码均为 0，末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1926`。
- `src/`、`tests/` 按项目钩子的代码扩展名扫描，`CODE_COUNT=0`，最大代码文件 19,957 B。字面扫描所有文件共有 103 个超过 20,000 B，其中 JSON 数据 2 个、历史 PNG 101 个。
- `node --test tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/platform/1098-danbooru-cookie-import.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/sessions.test.js` 得到 `16 pass / 0 fail`，退出码 0。
- `node node_modules/@playwright/test/cli.js test --config artifacts/closing-16/playwright.config.mjs --workers=1 --reporter=line --output=<临时目录>`，文件过滤为 `1098-account-port-binding`、`1098-pixiv-home-login`、`1098-danbooru-cookie-import`、`1098-pixiv-port-login-forbidden`、`1098-port-account-note`、`52-account-fields`、`platform-accounts.spec`、`platform-connection.spec`。现有 `dist/web` 上 12 通过，退出码 0。`R275_E2E_SCREENSHOTS` 指向临时目录，定向用例共生成 9 张截图。
- `node node_modules/vite/bin/vite.js build --outDir <临时目录> --logLevel error` 退出码 0，有 Sass 弃用提示。3 个输出文件与现有 `dist/web` 逐文件 SHA-256 一致，`HASH_DIFF_COUNT=0`。
- `node tools/export-contract.mjs --seqs 1098 --out <临时文件>` 退出码 0，`modules=472 seq=274/1 missing=0 state=23`。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 无输出。

## 规则、参考实现与已验证行为

- `ledger/BATCH_PLAN.csv:1099` 对应原件 `02_现行规则原件_已修正/S_CURRENT.json` 第 9 项 `S08-3/Pixiv`，原件含受控浏览器、自动提取、在线验证、加密和 UID 隔离。账号设置的浏览器入口按当前派单 `artifacts/closing-16/dispatch-exec.md:22–29` 审查。仪表盘独立端口仍按 `artifacts/B12/rulings.md:357–361` 的 R-24 审查。稳定身份、验证、加密和既有端口消费者仍在本轮范围。
- 从已安装 Magpie 可执行文件内嵌 GUI ZIP 读取参考实现。`assets/app.js:12912` 将代理选项交给登录后端，`:12927–12932` 桌面端调用 `api("open", { url })`，`:13484–13510` 提供链接、复制、重开及代理入口。`assets/acctimport.js:60–82,94–106` 读取文件与粘贴文本，一起提交服务端验证。执行报告引用的 `acctimport.js:158–206` 超出该文件实际 129 行。
- Chromium 用例验证已有账号区位于新账号区上方、绑定输入在状态右侧、空闲的 7907 保存后可重载和解绑。真实路由和临时 SQLite 验证了 7911 与 7907 的平台匹配、不同 UID 的占用拒绝、在线身份校验和加密保存。已有账号展示、确认停用、两平台分别等待、粘贴及文件导入、拒绝后重试、复制、重开和取消均有通过用例。
- 独立运行 `migrate()` 检查 v35 端口行升级。使用 `035_port_account.sql` 建立在内存中的旧表，写入含邮箱、备注和凭据的测试记录，再通过实际迁移入口升级，输出 `MIGRATION_V35_V36 {"version":36,"previousFieldsPreserved":true,"savedAccountId":null}`。F-02 发生于迁移后的常规账号交互。
- 实际调用 `openSystemBrowser()` 打开本机回环测试 URL。Windows 命令成功返回，8 秒内未观测到浏览器访问回环页面。Chromium 端到端用例对系统打开器注入替身，核验 URL 和启动次数。系统默认浏览器真正完成导航仍未验证。这项记录为运行证据边界。

## 阻断项

### F-01 · 端口展示与 Pixiv 资格核验使用不同账号（REVIEW §1.1、§1.2）

绑定由 `src/server/platform/accounts/login.js:380–387` 写入，端口读面由 `src/server/platform/routes.js:59` 返回该绑定。生产组合根在 `src/server/main.js:142–148,422–425` 调用 `qualifyPixivPorts()`，后者在 `src/server/platform/authorization.js:27–31` 将传入账号的凭据交给所有候选口，路径没有读取对应端口的账号绑定。`src/server/platform/port-qualification.js:58–65` 据传入凭据核验并登记端口身份，`src/server/platform/port-pool.js:123` 消费该身份。

独立复现经真实登录/绑定路由、临时 SQLite 和生产 `createAuthorization()`，只替换本地假 Pixiv 回包与末端 `qualifyPort` 以记录实参。依次导入测试 UID 777、888，`PUT /api/platform/ports/7911/account` 绑定 888，再走启动时同型调用 `qualifyPixivPorts(pixivAuthorization().accountUid)`。实际输出 `QUALIFICATION_UID_MISMATCH {"port":7911,"cardUid":"888","qualification":{"port":7911,"accountUid":"777","cookieUid":"777"}}`。设置页和仪表盘已读到 888，实际业务消费者继续拿 777 的凭据核验同一端口。

### F-02 · 同 UID 的独立端口会话被误认为设置页绑定（REVIEW §1.2、§1.5）

`src/server/platform/routes.js:51–56` 只返回端口 UID。`src/web/platform/AccountPortBinding.vue:36–38` 用 UID 相等决定是否显示解绑。设置页删除请求在 `src/server/platform/accounts/login.js:391–397` 只比对 UID，随后删除整个端口记录。`src/server/platform/accounts/repository.js:119–123` 还允许设置页的同 UID 绑定直接覆写独立凭据。

Chromium 复现。先通过 `/api/platform/ports/7907/account` 导入独立会话，再用平台登录接口保存同一 UID `d1`，从未发起过 `PUT`。打开 `/#/settings/account` 后实见 `INDEPENDENT_UNBIND_SHOWN=true`。点击「解绑 7907」显示成功，`GET /api/platform/ports/7907/account` 实返 `null`。另一次由真实路由复验同 UID `PUT`，返回 200，数据库从 `{saved_account_id:null,owns_cookie:1}` 变为 `{saved_account_id:1,owns_cookie:0}`；随后停用设置页账号，端口读面同样返回 `null`。复现使用两条含不同附加值的测试会话，端口独立凭据在这条常规交互中丢失。

### F-03 · 刷新非当前有效账号后状态仍是未知（REVIEW §1.2）

`src/server/platform/accounts/stored-session.js:34` 在线验证通过后为非当前账号返回 `{ok:true}`，`src/server/platform/routes.js:24–29,75–79` 只从当前活动会话读 `valid`。`src/web/platform/AccountPanel.vue:146–153` 在请求成功后显示已刷新，再读取同一份列表。

在本地假 Danbooru 保存两个有效账号，进入设置页并点击非当前账号 `d1` 的「刷新」。Chromium 实际输出 `REFRESH_UI {"status":"暂无可信状态","message":"账号 d1 的登录状态已刷新"}`。独立 API 取证为 `{"refresh":{"ok":true},"rows":[["d1","unknown"],["d2","valid"]]}`。保持 `d2` 当前活动的同时，页面未反映刚取得的 `d1` 有效身份。

### F-04 · 登录区代理选项只用于后续 Cookie 校验（REVIEW §1.1）

当前派单要求登录区提供代理选择。`src/web/platform/AccountPanel.vue:40–58` 命名为「登录代理」。`src/server/platform/accounts/login.js:77–85,286–289` 发起与重开都只交付登录 URL，代理端口在 `:107–109` 的导入后验证首次进入请求。`src/server/platform/accounts/system-browser.js:6–15` 将该 URL 交给 Windows 注册的浏览器。经真实路由选 7907 并完成导入，独立探针输出 `PROXY_HANDOFF {"openerArgs":[[1,"/login"]],"flowPort":7907,"verificationEgress":{"kind":"port","port":7907}}`。浏览器登录阶段没有消费选定代理。Magpie 的桌面打开动作同样传 URL，这一事实本身不能证明 Magpie 会修改系统浏览器的代理。

### F-05 · seq 1098 送审账目仍指向被替换的账号设置登录链（REVIEW §1.1）

`artifacts/B02/fill.json:566–571` 和 `artifacts/B02/rule-table.md:85` 仍将 `login.js:188–196` 标为账号设置的自动 Cookie 提取证据，将 `:220–221` 标为凭据加密写入证据，并记为 `已实现`。当前代码这两个行段分别处于独立端口轮询收尾、账号 upsert 参数区。账号设置的可运行证据是 `AccountPanel.vue:126–133,182–195` 与 `login.js:83–85,91–120,213–223`。四支校验器全绿只证明账表结构完整。执行报告另将系统浏览器用例锚到 `1098-account-port-binding.test.mjs:43,75`，当前两例实际从 `:52`、`:84` 起。

## 五项判据

1. 功能完整未通过。布局和本地持久化等主路径有实证，F-01 至 F-05 阻断本轮收口。
2. 模块化检查覆盖组件、HTTP 边界、仓库、账户流程、独立端口及资格消费者。新增组件分别负责绑定和导入交互，系统打开器负责交付 URL，存储凭据校验是单独模块；直接调用使用导出的接口。新增候选无 `extends`，过程状态仍由 `login-flows` 登记，体积合格。
3. 单一权威未通过。F-01 的同一端口在持久化绑定和实际资格消费者中得出两个账号身份。F-02 的独立凭据和设置绑定共用存储时丢失归属语义。
4. 公共面审查核对了新增的端口列表、绑定/解绑、账号刷新、重开和取消调用方。路由边界的端口与流程检查有真实请求入口。
5. 修改空间未通过。F-01、F-02 表明端口归属缺少供设置页、仪表盘与资格消费者共同读取的事实，导致读写各自推断身份。

CLOSING16_AUDIT_R1: FAIL
