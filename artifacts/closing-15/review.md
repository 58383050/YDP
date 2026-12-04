SECOND_REVIEW_FULL: FAIL/2

# CLOSING-15 独立二审 r1

B02 · SEQ 1098 · Node v24.21.0

## 候选与有效需求

- HEAD `0e4fb92d443d1e4b660072e2cb6cba92f968618a` 上的在场候选。指纹包含 8 个业务文件、4 个用例、`dist/web` 的 3 个实物和施工报告。按路径排序逐文件生成 `sha256␠␠path\n` 后再取 SHA-256，结果为 `8ba265aee03fdf9a15bfd4b879a9f4ee981ea0f05b5a18dc67b123217bad0958`，收尾复测一致。
- `ledger/BATCH_PLAN.csv:1099` 将 1098 指向 B02 的 `S08-3/Pixiv`。有效原件 `02_现行规则原件_已修正/S_CURRENT.json:1` 要求保留 Pixiv 受控登录、自动验证、加密复用及 UID 隔离。Danbooru 人工导入按 `artifacts/closing-15/dispatch-exec.md` 的追加裁决 B 审核，覆盖设置页登录、7907 端口绑定、校验与加密持久化，同时保留受控浏览器入口。
- `node tools/check-dispatch.mjs artifacts/closing-15/dispatch-review.md` → `OK … (11 lines)`。

## 独立验证

| 命令或方式 | 实际输出 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，exit 0，536 G / 572 nonG，`zip_compared=true` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1904`，exit 0 |
| `Get-ChildItem src,tests -Recurse -File`，按预提交钩子后缀筛 `Length -gt 20000` | `CODE_COUNT=0`。最大 `repository.js` 19,957 B，`accounts/login.js` 19,422 B。 |
| 用 `vite.config.js` 调用 `vite.build`，设置 `configFile:false` 及 `build.write:false`，逐字节比对现有 `dist/web` | `DIST_MATCH_COUNT=3`，`index.html`、`assets/index-CMlTUO16.js`、`assets/index-DsNpu070.css` 全相同。构建输出有既有 Sass 弃用提示。 |
| Chrome 无头加载现有 `dist/web`，本机夹具承接真实账号路由和 SQLite，独立断言设置及仪表盘 | `BROWSER_SETTINGS PASS password=masked malformed=rejected expired=rejected valid=d1 P=controlled_only`。`BROWSER_PORT PASS 7907=dan reload=dan 7911,8377=no_form browser_launches=0 page_errors=0`。失效样本来自项目夹具的 HTTP 401。 |
| `node --test --test-concurrency=1` 定向运行 `1098-danbooru-cookie-import`、`1098-pixiv-port-browser-session`、`262-port-accounts`、`sessions`、`504-account-login-state`、`654-port-login-timeout`、`837-account-panel-field-surface` 和 `egress-whitelist` | 25 项，25 通过，0 失败，exit 0。 |
| 本机临时 HTTP 代理承接 `httpGet`，先断言生产服务选择 `{kind:'port', port:7907}`，再把验证转到测试代理和本地假站 | `LOCAL_HTTP_PROXY PASS requested=7907 forwards=1 verified=d1`。真实线路与站点会话未纳入本轮。 |
| `node --test --test-concurrency=1` 全仓串测 | `FULL_NODE_EXIT=0`，进程退出码 0。本轮输出过滤只保留退出码，未采集全仓 spec 汇总计数。 |

## 阻断项

### F-01 · 真实会话失效被判作身份不符，启动复核未生成重新登录提醒

类别为站点身份判读与失效事件契约，对应 `REVIEW.md` §1.1、§1.2。GM-134（seq 812）要求确认过期时明显提示重新登录，`02_现行规则原件_已修正/GENERAL_LOCKED.json:64`（G16，seq 1044）要求 D/P 的确定失效持续显示在重要提醒区。Danbooru 上游的 `GET /profile.json` 对匿名请求仍返回当前匿名用户的 JSON。会话加载器在会话失效时保留默认匿名用户，模型的匿名级别为 `0`。见 [Danbooru profile 控制器](https://github.com/danbooru/danbooru/blob/master/app/controllers/users_controller.rb#L52-L61)、[会话加载器](https://github.com/danbooru/danbooru/blob/master/app/logical/session_loader.rb#L266-L280)、[匿名用户模型](https://github.com/danbooru/danbooru/blob/master/app/models/user.rb#L525-L529)。

`src/server/platform/accounts/danbooru-session.js:19–32` 将 401 判成 `requires_login`，延续受控 D 站登录原先的分类，将明确匿名 JSON 判成 `identity_mismatch`。手贴流程把后者交给 `src/web/platform/DanbooruCookieImport.vue:16–18,52–53`，界面提示无法确认身份。已导入的凭据在启动复用时也走这一判读。`src/server/main.js:379` → `accounts/login.js:290–334,337–340` 只有收到 `requires_login` 才登记 `login_invalidated`。`src/server/wiring/login-facts.js:29–39,54–61` 依赖该事实显示持续提醒。

独立复现用 `node --input-type=module` 运行本机 HTTP 夹具和实际账号路由。让同一 `/profile.json` 先返回 `200 {id:12345,name:"fixture",level:20}`，成功导入后改回 `200 {id:null,name:"Anonymous",level:0}`。直接提交过期样本返回 `identity_mismatch` 且原绑定未被替换。清空运行中会话后使用相同存储凭据执行 `verifyStored('D')`，得到 `D_ANON_RESTORE {"result":{"ok":false,"reason":"identity_mismatch"},"loginState":"unknown","invalidated":0,"expectedInvalidated":1}`。现有 `tests/integration/platform/1098-danbooru-cookie-import.test.mjs:86–89` 的过期样本来自 `_fixture.js` 的 401 响应。

另用生产同型装配复核。导入时使用 `loadLocalCredentialKey` 和真实事实日志，关闭 SQLite，重新打开同一数据目录并自动运行 `restorePlatformSessions`，随后读取账号路由和通知模块消费的 `createLoginLapses`。输出为 `D_REOPEN_ANON {"stored":1,"session":null,"state":"unknown","reminders":[],"factTypes":["login_bound"]}`。

复核断言需覆盖匿名 JSON 下的两种消费。提交新凭据失败时保留现有有效绑定并提示重新登录。复核原存储凭据确认过期时登记具体账号的失效事实，并走既有提醒链。非身份响应及网络失败继续如实分类。

### F-02 · 7907 同账号重新导入清空已确认的邮箱

类别为同一绑定更新时覆盖缺失观测，对应 `REVIEW.md` §1.2、§1.5。既有 262/R-24 端口卡从 `GET /api/platform/ports/7907/account` 读取邮箱、稳定身份和名称。打开受控窗口的分支通过 `src/server/platform/accounts/browser.js:102–110` 取得已验证账号的邮箱，`tests/integration/platform/262-port-accounts.test.mjs:35–46` 校验了这一响应契约。当前人工导入在 `accounts/login.js:116–119,209–211` 只取得 UID 和名称，邮箱默认写入 `null`。`accounts/repository.js:83–90` 在同端口更新时执行 `email = excluded.email`。直接消费方 `src/web/dashboard/PortAccount.vue:3–5,16–19` 因此切换为 UID 显示及无邮箱账号的备注表单。

独立复现用本机夹具和实际 `POST/GET /api/platform/ports/7907/account`。先用受控分支绑定 UID `12345`、邮箱 `fixture@example.test`，随后人工导入同一个身份的新 Cookie，两个 POST 均成功。重新 GET 输出 `D_PORT_EMAIL_REIMPORT {"uid":"12345","before":"fixture@example.test","after":null}`。现有 1098 用例从空端口开始，只断言新绑定的 `email:null`。

复核断言需覆盖同一 UID 导入后原本已核实的邮箱继续可用，以及换绑另一个 UID 时邮箱和备注不跨账号继承。

## 五项判定

| 最高要求 | 本轮判断 |
| --- | --- |
| 1 功能完整 | FAIL。正常设置页登录、7907 绑定、失败保留有效绑定、SQLite 加密与重开后恢复均有独立证据。Pixiv 受控登录、UID 校验和既有端口绑定用例通过。F-01、F-02 分别阻断过期状态提示和同账号端口资料保全。 |
| 2 模块化 | 本轮结构项通过。`routes.js:26–37,50,96–99` 只分派登录方式，`accounts/login.js:102–127,209–245` 管理登录生命周期和凭据写入，`danbooru-session.js:6,13` 的两个导出随 D 站 Cookie 校验一起失去用途。前端共用表单的直接消费者为 `AccountPanel.vue:31` 与 `PortAccount.vue:14–15`。调用经各自的 API 和公开签名。新增代码使用函数及组件组合，无 `extends`。在途互斥使用 `accounts/login.js:61` 已登记的 `login-flows`，表单状态属于组件实例。`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | 本轮结构项通过。人工、受控及重启复核共用 D 站身份判读。绑定复用现有平台或端口写入口和 AES-256-GCM 加解密。候选未增加迁移、旁路或第二资料源。 |
| 4 禁止给不存在的东西加判定、校验 | 本轮结构项通过。表单和新增函数均有生产调用方。输入格式、平台限制、同一绑定域冲突和上游身份判断均在实际路由中可达。 |
| 5 留下修改空间 | 本轮结构项通过。站点身份分支集中在 `danbooru-session.js`，端口绑定更新集中在 `accounts/repository.js`。两个问题各有单一修复落点。同类核查覆盖设置和端口的人工输入、受控登录及启动复核。 |

CLOSING15_AUDIT_R1: FAIL
