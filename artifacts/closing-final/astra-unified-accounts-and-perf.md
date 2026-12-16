# 全平台账号、站点端口与后台响应验收

2026-12-16 · 执行席交付，未提交、未推送、未重启生产服务。以下日志与复测脚本均位于 `artifacts/closing-final/`。本轮覆盖派单及三项追加要求，未改 grill 终态、冻结原件或规则账。

## 交付与证据

| 范围 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 1096、1097、1098、1099、1044、504 统一账号管理 | `src/web/platform/AccountPanel.vue:10` 共用账号行和站点栏。P、D 的 Cookie 文件、粘贴、重试和并行等待仍由 `BrowserLogin.vue` 处理。其他站点用 `GalleryAccounts.vue` 导入。无 Y 新登录入口 | `platform-accounts.spec.js`、`52-account-fields.spec.js`、`1098-pixiv-home-login.spec.js`、`504-notification-account-tab.spec.js` |
| 1098、212、262、1083 本站绑定、新建直绑、解绑 | `AccountPanel.vue:132` 按站过滤，`AccountPortBinding.vue:1` 显示占用状态。`src/server/platform/routes.js:39` 以站点和端口核对归属。`site-ports.js:78`、`:92` 将端口写入和绑定放在同一事务，成功后才启动节点。P、D 复用 `accounts/login.js:360`，其他站走 `site_port.gallery_account_id` | `1098-account-port-binding.spec.js` 验 D 7907 绑定、重载、解绑和 18543 新建直绑。`1098-unified-ports.test.mjs` 验 G、R34、TWITTER 共用 7897、跨站拒绝、冲突与失败回滚。`212-dynamic-site-ports.test.mjs` 验 P 资格及移除 |
| 1098、594 抓取使用绑定身份 | `site-ports.js:123` 交付本次出口和 UID，`gallery-catalog.js:37` 将 UID 纳入在途请求键。`firstparty-catalog.js:59` 和 Booru 目录进入 `accounts/gallery-accounts.js:86`，指定账号不可用时不换号 | `1098 shared ports are site-scoped, direct creation rolls back and only the bound credential runs`、`594 worker injects cookies and native tokens into real extractors` |
| 1098 G 与 R34 一体导入 | `accounts/gallery-credential.js:42` 接受本站完整 HTTPS URL、带 `&` 或 `?` 的参数串、独立 UID 和 key。自动提取并解码，拒绝重复、缺项、冲突和跨站链接。`accounts/gallery-accounts.js:34` 以提取的 UID 识别账号 | `1098 native URLs and parameter strings derive UID and reject conflicts`、`1098 save and verify multiple native Booru accounts` |
| 追加 1 国内首个出口 | `src/shared/site-egress.js:1` 定义 BILIBILI、WEIBO、LOFTER。`site-ports.js:10`、`:56`、`:123` 为直连保留内部编号 0，发请求时转换为 `kind=direct`，不进入代理节点探测。`gallery-catalog.js:37` 与 `gallery-accounts.js:70` 向 `gallery-worker.py:68` 显式传空代理并关闭环境继承。用户新增数字代理仍按指定出口工作 | `212 direct sessions ignore gallery configuration and HTTPS_PROXY` 用真实 gallery-dl 会话验证。`212 direct catalog disables proxy inheritance and custom proxy stays explicit`、`212 direct routes are never probed as a numeric proxy during node selection`、`1098 domestic account binds and releases the displayed direct route` |
| 追加 2 右键菜单 | `src/web/dashboard/SitePortGrid.vue:6` 右键只打开 Vuetify 菜单，选择删除才发 DELETE。Esc 消费本次按键，外点取消。删除默认直连后可在添加入口恢复 | `212-dynamic-site-ports.spec.js:23` 验两种取消、点击删除、重载持久化、跨站保留、三站标签与恢复直连 |
| 追加 3 登录 | `AccountPanel.vue:41`、`:126`、`:151` 仅对下拉选项按英文显示名排序，保留列表顺序。`accounts/gallery-login.js:19` 按固定站点获取 URL，`accounts/login.js:90`、`:232` 共用 `openSystemBrowser`，不接收任意跳转地址 | `1098 sorted sites, login recommendations and private opener follow selection` 检查 16 个选项及 14 个 Gallery 站点的 HTTPS 主机。P、D 单独验登录链接。`1098-private-login.test.mjs` 验 Chrome `--incognito`、Edge `--inprivate` 及启动失败不退回普通窗口 |

[选择] 用户未指定推荐名单。先标 Pixiv、Danbooru、Gelbooru、Rule34.xxx、TWITTER、WEIBO，前四项对应本次重点登录和 API 凭证导入，后两项用于提示社交站点登录态。提示不强制登录，不改变抓取资格。可替代方案是按各站实测的匿名访问限制维护名单。登录测试用替身捕获系统启动请求，未逐站使用真实账号完成外站登录，站方跳转和页面变化仍需线上复核。

[选择] 内部编号 0 使直连沿用现有整数端口键及绑定事务，界面显示「直连 (direct)」。可替代方案是扩展表结构另设出口类型。该编号只在三站有效，其他站仍以 1 为最小值。原有独立账号、凭证和端口会话采用原存储，集合统一在管理界面完成。

## 卡顿核验与负载结果

旧服务 `127.0.0.1:3001` 的只读抽查中，`curl.exe --noproxy '*' -sS -m 6 -o NUL -w '%{response_code} %{time_total}\n'` 请求 `/api/health`、`/api/platform/gallery-accounts` 分别得到 `000 6.011604`、`000 6.005277`，另一次健康检查为 `200 2.981647`。当时库内 921 位画师、24,352 条本地文件记录、2,012 条 queued。以下区分可复现开销和推测，未将所有超时归给单一路径。

| seq | 独立核查与处理 | 证据 |
| --- | --- | --- |
| 574 | 扫描原本已异步读文件，单个 Buffer 的 MD5 计算同步。`src/server/library/content-key.js:14` 按 1 MiB 让出事件循环，`scanner.js:39` 在异步计算后核对根、目录和文件记录，`:67` 每 64 项让出。仍核验全部字节 | `574 large original yields during hashing without changing byte identity` |
| 91 | Promise 回调内的同步 VACUUM 仍会阻塞。只读现场约 532 MB，`freelist_count=0`，无法归因持续超时。`src/server/platform/cache-governor.js:66` 异步枚举并逐项让出，`:92` 无空闲页跳过，否则 `cache-vacuum.js` 独立线程执行。SQLite 写锁仍可能与其他写事务竞争 | `91 no wasted pages skips VACUUM and reclaiming pages leaves the event loop available`、`91(3) 压缩原子执行` |
| 832 | `src/server/wiring/artist-rename.js:238` 每 8 位画师让出。`startup-artist-rename.js:16`、`identity/artist-existence.js:75` 按需枚举对照，首个有效即停。没有可用对照时仍可能遍历全部候选，未将最坏复杂度宣称为线性 | `832 startup yields to pending I/O before enumerating all artists` 及全仓改名、缺席判定用例 |
| 1033 | 实测 34,907 条 pair 事件约 5.2 MB。每张封面重复加载解析历史，改前同一只读库 20 次查询耗时 2.319 秒。`src/server/crawl/task-event-repository.js:9` 按递增 id 更新最新回执和待封面集合，事务读隔离，回滚不污染已提交状态。`043_pair_lookup.sql:1` 为按来源与作品取最新一条建表达式索引 | `1033 cover completion only parses new events and rollback never replaces the latest receipt` 检查解析次数、回滚和查询计划 |
| 615 | `src/server/crawl/task-drain.js:44` 在一次同步领取内按站复用容量，按画师复用账号，下一轮重读，避免反复解密 D 凭证 | `615 one synchronous claim reads each artist and site capacity only once` 走 2,000 行，容量读 1 次、10 位画师读 10 次 |

1. `node artifacts/closing-final/astra-unified-startup.mjs` 实启候选 `main.js`，独立临时库和图库，921 个目录、24,352 份各 4 KiB 的合成字节，扫描结束核对全部 `content_key`。每轮请求后等 50 ms，超时阈值 3 秒。`unified-startup.log` 中 health 940 次 HTTP 200，p95 7.0 ms，最大 97.2 ms。gallery-accounts 940 次 HTTP 200，p95 6.5 ms，最大 97.5 ms。测试结束已关闭子进程并清理该临时库。
2. `node artifacts/closing-final/astra-unified-load.mjs` 只读生产历史回执，叠加 6 轮 64 MiB 分块哈希。HTTP 使用同进程隔离夹具，health 为夹具响应，账号走真实路由。`unified-load.log` 中 20 次回执查询首轮 164.3 ms，热轮 0.4–0.5 ms。两个接口各 50 次 HTTP 200，health 最大 203.5 ms，gallery-accounts 最大 199.8 ms。
3. 上述压测分别覆盖真实启动扫描和历史数据热路径，未复刻线上全部网络、数据库写入和文件大小分布。生产仍运行旧进程，未做新进程 T+5、T+10、T+15 核查，不能据此宣称生产超时已消失。

## 凭证与迁移

生产数据库只以 `DatabaseSync(..., {readOnly:true})` 查询，版本仍为 41。前后 `SELECT * FROM platform_credential ORDER BY account_id` 的 18 行 JSON 整体 SHA-256 均为 `67b63ae2c622e3bf508ee5aea1706a97d2ad715b3525267598f7e442cf16dcd0`。另查 `port_account` 7 行，未对生产执行导入、迁移或解密。`042_gallery_port.sql` 只增加可空外键并在账号删除时置空，043 只建索引。`1098 v41 upgrade preserves sealed credentials and existing custom ports byte for byte` 在隔离 v41 结构中验证升级、密文逐字节一致、原端口保留及升级后解密。绑定、解绑、删除端口另有凭证全行相等断言。

## 红绿与门禁

- 先行失败覆盖账号导入与隔离、画师让出、哈希和压缩、回执和容量。首轮 UI 缺导入平台，见 `unified-ui-red/`。追加要求的失败见 `unified-extra-red.log`、`unified-extra-ui-red.log`、`unified-probe-red.log`。初版 Esc 会关闭整个仪表盘、排序改变账号顺序，复测已覆盖修正。
- 专项 `unified-focused-verified.log` 共 34 项，33 通过、0 失败、1 跳过。覆盖平台、抓取、gallery-dl 真实提取器和私密窗口参数。全仓 `node --test --test-concurrency=5 --test-reporter=spec` 见 `unified-all-verified.log`，3750 项，3748 通过、0 失败、2 跳过，302.28 秒。跳过项为未提供 `R275_X_COOKIE_FILE` 的真实 X 会话、候选口全部被外部占用时无法构造的监听失败场景。 Windows npm 启动测试结束后遗留的恢复服务，已按监听 PID、`db_corrupt` 及本轮 `r275-jxl-npm-*` 备份目录核实后停止，未停止生产实例。
- Vite 构建成功，`unified-build-verify.log` 末行 `built in 28.21s`。有 Sass 弃用和大分块警告。输出隔离于 `unified-web-verify`，未覆盖生产静态资源。`unified-ui-verified.log` 为 Chromium 17/17 通过，31.8 秒。复测从仓库根运行以下 PowerShell 命令。

```powershell
$env:R275_E2E_WEB_ROOT = "$PWD\artifacts\closing-final\unified-web-verify"
$env:R275_E2E_SCREENSHOTS = 'artifacts/closing-final/unified-ui-shots-verified'
node node_modules/vite/bin/vite.js build --outDir $env:R275_E2E_WEB_ROOT
node node_modules/@playwright/test/cli.js test --config=artifacts/closing-final/astra-unified-ui.mjs --workers=2 --output=artifacts/closing-final/unified-ui-verified
```

- `unified-gates-verified.log` 记录需求包 `PASS_PACKAGE_CHECKS_ONLY`，`verify-batch-plan.mjs` → `PASS V1–V7`，`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`，`verify-readers.mjs` → `PASS ZERO-READER keys=2347`。按钩子代码扩展名扫描 src、tests，`CODE_COUNT=0`，最大 19,926 B。未过滤时超限文件为 JSON 数据和 PNG 证据。部分跟踪文件原为 CRLF，裸 `git diff --check` 将 CR 标为尾空白，`git -c core.whitespace=cr-at-eol diff --check -- src tests` 返回 0，未修改仓库设置。
- `node tools/export-contract.mjs --out artifacts/closing-final/astra-unified-contract-verified.json --seqs 91,212,262,574,615,832,1033,1083,1098` 得 `modules=565 seq=424/9 missing=0 state=36`。其他联动用例由全仓及 UI 日志给证。当前派单无另行延期的功能项，终态勾选与独立审核保留原流程。

## 第 2—5 项执行席自证

2. 模块化。选择与展示由 Vue 组件处理，端口归属及调度由 site-ports 持有，凭证解析、登录地址和私密启动各有单一入口。移除站点绑定，失效的是该站端口的 UID 关联与取用。移除回执索引，失效的是增量读取和待封面查找。调用经导出函数、现有路由和注入回调，领域测试不依赖 Vue。无新 `extends`，无新模块级可变状态，索引、忙闲、菜单和登录状态分别随仓库、端口服务或组件实例持有。归属快照供独立审核检索。
3. 单一实现。沿用 P/D 登录、加密仓库、事务、节点启动与原来的 worker 配置入口。绑定随建口一起提交或回滚，无补写脚本、重复凭证库或后置凭证迁移。
4. 有实际调用。校验集中在输入和资源归属边界。重复参数、跨站、占用、错误 UID、回滚、取消菜单和直连误探测都有对应反例。新增浏览器地址由选择栏消费，未暴露任意 URL 启动接口。
5. 修改空间。国内站点集与直连显示放在 `site-egress.js`，新增登录地址只改站点页映射，推荐名单只影响选项。MD5 算法仍复用 `createContentHash`。回执索引只由事件仓库维护，调度快照只在一次领取期间存在。此处为施工自证，未代替独立审核结论。
