# CLOSING-16 独立二审 r2

B02，seq 1098。基线为本席 `artifacts/closing-16/review.md`。复核 F-01 至 F-05、两项实机反馈、整改差异及直接消费方。候选以 `cef831dcf5abd5aeec4fa98f97c8d81d30a34d00` 为工作树基点，`src/` 和 `tests/` Git 可见现存文件共 1,561 个，按路径与文件 SHA-256 合成指纹 `0b730a93ec8e97869c8503ddce1e8e363c377753fa204565c2fbdb62db9f4a43`，与整改报告一致。

## 独立门禁

- `node --test --test-concurrency=1` 在完整隔离副本退出 0，`2668 tests / 2667 pass / 0 fail / 1 skipped`，Windows 批处理启动、账号和 1066 流式取件通过。测试输出位于临时目录 `D:/tmp/c16r2-kzuxgjae/node-audit-full.log`。
- 包核查退出 0，`PASS_PACKAGE_CHECKS_ONLY`。
- 四支校验器均独立退出 0，末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1944`。
- `src/`、`tests/` 按项目钩子的代码扩展名扫描，`CODE_COUNT=0`，最大代码文件 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B02` 无输出。
- 全仓串测、构建和 Chromium 在按候选字节复制的临时目录运行。Windows 启动用例会重建 `dist/web`，隔离运行使用相同脚本并保护工作树的构建产物。
- 首次隔离扫描运行 2,576 项，2,575 通过、0 失败、1 跳过。与执行报告比对后查明，Node 默认发现还包括 `artifacts/B03/snapshots/m01-closed/tests` 的快照用例和 `artifacts/B06/m1/occupancy-zero-reader.test.mjs`。追加的 13 个测试文件单独运行 92 项全过。使用 Node 24 默认发现规则比对完整隔离目录和工作树，均为 788 个测试入口，相对路径及 SHA-256 无差异。
- `node node_modules/vite/bin/vite.js build --outDir <临时目录>` 退出 0。构建 3 个文件，`dist/web` 同为 3 个文件，逐文件 SHA-256 比较 `HASH_DIFF_COUNT=0`。入口引用 `index-9CPg1kc3.js`、`index-76aUe7A1.css`。
- 运行 `node node_modules/@playwright/test/cli.js test --config artifacts/closing-16/playwright.config.mjs --workers=1`，覆盖 1098 设置与端口、52 账号字段、账号停用及连接状态八份 spec，Chromium 实际 `12 passed (36.6s)`，退出 0。
- 定向执行 `node --test tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/1098-account-restart.test.mjs tests/integration/crawl/port-observer.test.js tests/unit/download/1066-stream-no-content-length.test.js tests/unit/download/1066-streaming-transfer.test.js`，`21 pass / 0 fail`，退出 0。
- 独立归属快照 `modules=473 seq=274/1 missing=0 state=25`，退出 0。代码与快照中的 `login-flows`、`verified-account-credentials`、`port-qualification-probes` 登记一致。

## 逐项复核

| 范围 | 判定 | 独立证据 |
| --- | --- | --- |
| F-01，端口显示身份与资格核验 | 原复现关闭，直接消费方有回归 | `accounts/login.js:201–221` 由同一条端口记录读出显示身份及待核验凭据，`authorization.js:27–32` 逐口交给核验器。`1098-account-port-binding.test.mjs:83` 独立通过，绑定 888 的 7911 资格实参确为 888。新增的资格与实际请求、账号变更后重核各有断裂，见 F-06、F-07。 |
| F-02，独立端口凭据保护 | 关闭 | `accounts/repository.js:121–126,135–140` 分别按保存账号 ID 判断绑定冲突和条件删除，`accounts/login.js:214–216,296–301` 公开设置页自己的绑定归属。`1098-account-port-binding.test.mjs:71` 的同 UID 两次 409 与端口会话保留断言通过，Chromium 验证设置页没有独立会话的解绑按钮。 |
| F-03，刷新非当前账号状态 | 关闭 | `stored-session.js:18–23,35–66` 保存当前凭据版本的核验事实，`accounts/login.js:269–270` 和 `routes.js:23–28` 将它投影给列表。Node `1098-account-port-binding.test.mjs:11` 与设置 Chromium 用例均验证 d1 刷新后显示有效并保留 d2 活动会话。 |
| F-04，代理选择的名称与作用 | 关闭 | `AccountPanel.vue:40–51` 明示「校验代理」仅用于 Cookie 在线校验。`1098-account-port-binding.test.mjs:102` 验证打开器只接收 URL，导入校验取得所选端口。Chromium 复核名称。 |
| F-05，seq 1098 账目同步 | 关闭 | `artifacts/B02/fill.json:566–571` 与 `rule-table.md:85` 已填现行浏览器、导入、权限与端口路径。临时目录独立再生输出 `75 条，已判定 75，未判定 0`，再生前后 `TABLE_HASH_MATCH=True`。单条参考 `1098-account-port-binding.spec.js:48` 实际从 `:50` 起，代码与实际测试证据可定位，记为观察。 |
| 用户反馈 1，端口卡统一登录 | 应用链验证通过 | `PortAccount.vue:10–13` 与设置页共同消费 `BrowserLogin.vue:1–20`，`accounts/login.js:43–66` 共用系统打开器路径。真实路由 Node 验证 P/D/Y URL 交接及分口导入。Chromium 验证 7911 复制、重开及 7907 文件导入。与登录方式变更直接关联的邮箱回归见 F-08。 |
| 用户反馈 2，浏览器登录后的下一步 | 应用链验证通过 | `BrowserLogin.vue:11–17` 说明登录后如何复制 Cookie 并返回导入，`CookieImport.vue:2–10,51–72` 处理文件、粘贴和校验反馈。Chromium 验证等待时可见引导、拒绝后可重试、导入后显示实际账号。 |

独立执行 `openSystemBrowser()` 打开本机回环地址，输出 `OS_LAUNCH=resolved`、`OS_BROWSER_HTTP=not-observed-within-8s`。实际 Windows 调用完成，当前环境未观察到默认浏览器抵达页面。此限制单独记录，Chromium 所验证的是页面交互及系统打开器 URL 交接。

## 本轮新增的直接消费方回归

### F-06 · Pixiv 目录使用与该端口在线核验不同的 Cookie

类别为跨层凭据契约断裂，`REVIEW.md` §1.1、§1.2。整改后的 `src/server/platform/authorization.js:27–32` 与 `port-qualification.js:64–74` 按端口凭据进行在线核验。`port-pool.js:84–96,120–124,330–336` 只以 UID 授予端口。直接消费者 `src/server/platform/works/record-fetcher.js:44–55,70–79` 在选口前从平台账号库取 Cookie，获授端口后将它用于实际目录与详情请求。两个 Cookie 可以属于同一 UID，但有不同的有效性。此问题由本轮将资格输入切换为独立端口凭据后触发，原先核验和请求都使用平台账号 Cookie。

独立探针经真实 `POST /api/platform/login` 和 `POST /api/platform/ports/7911/account`，为 UID 777 保存两份不同的合成 Cookie。实际 `createAuthorization().qualifyPixivPorts(7911)` 经真实资格器与端口池，验证替身仅接受端口 Cookie。再从 `createRecordFetcher().fetchAccountRecords('P', '123', '777')` 发目录请求，回环服务仅对同一有效端口 Cookie 返回 200。实得 `VERIFIED_COOKIE_NOT_USED {"uid":"777","qualifiedCookie":"port","requestCookie":"settings","result":"profile_all_failed:requires_login"}`。本地端口已核验其有效凭据，用户的正常目录请求却因发送另一份凭据失败。对应 R09-PORT-01 对实际合格端口的有效 Cookie 与资源授权要求。

### F-07 · 变更账号后重新探测到出口冲突，端口仍可获授

类别为动态资格状态失真，`REVIEW.md` §1.2、§1.5。`src/server/main.js:138,159` 新增账号变更时的单口出口观测。`src/server/crawl/port-observer.js:180–216` 在当前探测失败或发现冲突时记下本次结果，保留池里上一轮的出口映射。`src/server/platform/port-qualification.js:52–57,92–114` 等待该次观测后直接用池里旧映射判隔离，并可能重新授予资格。已登记端口发生变化是本轮新增调用的正常输入。现有 239 回归只用从未登记成功的冲突口，旧映射为空时断言成立。

独立探针使用真实 SQLite、观察器、资格器及调度池。先让回环回显为 7911、7912 分别报告 `8.8.8.8`、`9.9.9.9`，两口均按不同账号和不同节点别名核验合格。让 7912 的后续回显改成 7911 的 IP，再走新账号变更的 `qualifyPort({port:7912,accountUid:'999',cookies:<测试凭据>}, true)` 入口。实得 `STALE_EXIT_GRANTED {"observed":{"port":7912,"registered":false,"ip":"8.8.8.8","conflictWith":7911},"isolation":false,"qualified":true,"grant":7912}`。该探针输出中的 `isolation` 是 `exitSharedWithOtherAccount()` 的返回值，`false` 表示旧映射仍被判为不共享。观察器已经记录本次冲突，实际 `pool.run()` 仍授出 7912，违反序号 239 的冲突端口待确认和暂停要求。

### F-08 · P/D 端口的新登录丢失 R-24 邮箱字段

类别为替换登录方式时丢失既有账号资料，`REVIEW.md` §1.1、§1.2。`artifacts/B12/rulings.md:357–361` 明确端口卡片展示邮箱与名字。r1 的独立端口流程在验证后通过 `accountDetails()` 取资料，P 读取账号邮箱页，D 读取账号设置，旧 `262-port-accounts.test.mjs` 覆盖 P/D 邮箱交付。本轮按用户裁定移除受控窗口，替代实现 `src/server/platform/accounts/pixiv-session.js:20–26` 与 `danbooru-session.js:18–25` 仅返回 UID、名字，`accounts/login.js:89–92,114–116` 加密写入时将这两个平台的邮箱恒定为默认 `null`。`PortAccount.vue:3–5` 因而只能以 UID 替代。当前 `262-port-accounts.test.mjs:34–37` 将 P/D 期望改为 `null`。

独立探针从空库走 7911 与 7907 的真实发起、Cookie 导入和端口 GET，两个假站核验回包均携带 `fixture@example.test`。实得 `VERIFIED_PROFILE_EMAIL {"replyHasEmail":true,"requests":["/","/profile.json"],"rows":[{"port":7911,"account":{"accountUid":"777","name":"fixture","email":null}},{"port":7907,"account":{"accountUid":"777","name":"fixture","email":null}}]}`。假站点仅用于证明资料链的实际丢失，当前实现也没有先前的已验证邮箱资料读取路径。既有同 UID 端口邮箱保留行为不覆盖新账号。

## 五项判据

1. 功能完整未通过。F-01 至 F-05 的原复现已有验证，F-06 至 F-08 影响端口的实际消费、隔离与资料展示。
2. 模块边界检查覆盖 `BrowserLogin` 和 `CookieImport` 的共享流程、端口关系仓库、站点会话校验及资格消费者。使用导出接口和注入点，未新增 `extends` 或未登记的模块状态。代码文件体积合格。
3. 单一权威未通过。F-06 显示合格会话与发出请求所用会话仍从两处取得。
4. 可达性核对通过。重开、取消、账号绑定、解绑及端口更换后的观察入口均有直接生产调用方，旧状态轮询已移除。两条 1066 下载流回归通过。
5. 修改空间未通过。F-07 显示新的观测结果和既有映射缺少统一的当前出口事实，重新资格判定仍能消费已经过时的状态。

CLOSING16_AUDIT_R2: FAIL
