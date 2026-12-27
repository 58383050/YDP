# 一手平台账号管理

2026-12-15，基线 `86d9dace0ee4fb3b4127bca8a01d0c3c035a54a5`。执行席自测，未作独立审核、终局勾选或生产库变更。Node 24.21.0、Python 3.10、gallery-dl 1.32.22。

打开「设置 → 平台账号管理 → 一手传图平台账号」。按站点填写账号标识，粘贴凭证或选择文本文件。保存相同平台和标识会替换凭证并启用。点击校验可以立即获取状态。停用保留密文，确认删除会移除该账号、密文和健康记录。Pixiv 原有停用、端口绑定和校验路径不变。

## 运行证据

| 关联 seq | 实现位置 | 可运行证据，测试路径相对 tests/integration/platform |
| --- | --- | --- |
| 1096 | `src/server/platform/routes.js:157`、`src/web/platform/AccountPanel.vue:63` | `1096-gallery-account-api.test.mjs:6`，真实 main 临时库 HTTP 增删、停用、列表隔离和删除后 404 |
| 1097 | `src/server/platform/accounts/gallery-accounts.js:44` | `1097-gallery-account-isolation.test.mjs:10`，关库重开保留停用状态，越界操作 Pixiv 返回 404 |
| 1098 | `src/server/platform/accounts/gallery-credential.js:14`、`src/server/platform/accounts/gallery-accounts.js:31` | `1098-firstparty-accounts.test.mjs:6`、`tests/unit/platform/1098-gallery-credential.test.js:5`、`tests/e2e/settings/1098-gallery-accounts.spec.js:10` |
| 504 | `src/server/platform/accounts/gallery-accounts.js:66`、`src/server/platform/gallery-worker.py:74` | `504-gallery-verification.test.mjs:6`、`:28`、`:41`，换证并发、网络及身份响应判定 |
| 135 | `src/server/platform/accounts/gallery-accounts.js:80`、`src/server/platform/firstparty-catalog.js:59` | `135-gallery-rotation.test.mjs:6`，三账号顺序、失败后丢弃部分结果、停用跳过 |
| 594 | `src/server/platform/gallery-worker.py:52`、`:181`、`src/server/platform/gallery-process.js:7` | `594-gallery-credentials.test.mjs:5`，真实 X Cookie 域、Pawoo 配置、Skeb 请求头及认证错误分类 |
| 835 | `src/server/platform/firstparty-catalog.js:59` | `835-gallery-target.test.mjs:6`，非法作品号触发探测数从 1 修正为 0 |

红态先行。最初账号测试 3 条全部失败，账号模块缺失两条，真实提取器未取得 Cookie 一条。Chrome 在入口落地前等待 `gallery-accounts` 超时。后续格式反例 2 条、Skeb 相关 3 条、非法目标 1 条也分别在对应改动前失败。拆分后的专项 11/11 通过，Chrome 7/7 通过，扩大回归 491 项、490 通过、0 失败、1 跳过，既有 r5 B1 监听测试因候选口环境跳过。各组有交集，不相加。日志 `astra-firstparty-accounts-delivery.log`。

```powershell
node --test tests/integration/platform/1096-gallery-account-api.test.mjs tests/integration/platform/1097-gallery-account-isolation.test.mjs tests/integration/platform/1098-firstparty-accounts.test.mjs tests/integration/platform/135-gallery-rotation.test.mjs tests/integration/platform/504-gallery-verification.test.mjs tests/integration/platform/594-gallery-credentials.test.mjs tests/integration/platform/835-gallery-target.test.mjs tests/unit/platform/1098-gallery-credential.test.js
node --test --test-concurrency=3 "tests/unit/platform/*.test.*" "tests/integration/platform/*.test.*" "tests/integration/backup/*.test.*" "tests/integration/migration/*.test.*" tests/integration/artist-panel/sup-13-restart-snapshot.test.js tests/integration/download/1066-pixiv-unknown-size.test.js tests/integration/b12/837-account-panel-field-surface.test.mjs tests/integration/import/789-readonly-prepare.test.js tests/integration/server/db.test.js tests/integration/identity/551-multi-account.test.mjs tests/integration/library/566-firstparty-package.test.mjs tests/unit/library/592-firstparty-name.test.mjs tests/unit/identity/562-gallery-names.test.mjs
node node_modules/vite/bin/vite.js build
$env:R275_DATA_DIR=Join-Path $env:TEMP ('gallery-ui-'+[guid]::NewGuid())
$env:R275_LIBRARY_ROOT=Join-Path $env:R275_DATA_DIR 'library'
node node_modules/@playwright/test/cli.js test 1098-gallery-accounts 52-account-fields 1098-account-port-binding platform-accounts.spec --workers=1 --output=artifacts/closing-final/astra-accounts-ui-final
```

首轮施工中全仓 `node --test --test-concurrency=4` 得 3662 项、3651 通过、10 失败、1 跳过。其间迁移文件更名导致一例读不到原路径。表名、迁移夹具、数据库清单、接口登记和该路径共涉及 7 条，最终扩大回归均已通过。另以 `node --test tests/integration/notifications/25-candidate-preview.test.mjs tests/unit/b11/7-no-source-write.test.mjs` 在当前工作区和未改动 HEAD 的独立临时副本分别得到 9 项、6 通过、3 失败，均为通知链接 25、1046 和 B11 seq 7 的原有断言。本次未改这些模块。最终未再跑全仓，不宣称全仓绿。

需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` 得 `PASS V1–V7`，`node tools/verify-schedule.mjs` 得 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B02` 和 `B03` 分别 `PASS BATCH-TABLE B02`、`PASS BATCH-TABLE B03`，`node tools/verify-readers.mjs` 得 `PASS ZERO-READER keys=2277`。`node tools/export-contract.mjs --seqs 135,504,594,835,1096-1098 --out artifacts/closing-final/astra-firstparty-accounts-contract-final.json` 得 `modules=554 seq=415/7 missing=0 state=34`。

## 平台与凭证

| 平台 | 录入格式与使用场景 | 校验采用的正向证据 |
| --- | --- | --- |
| TWITTER/X | Cookie，含 auth_token，建议同时导入 ct0。用于登录时间线 | 账号设置的 screen_name |
| BLUESKY | 登录邮箱或 handle 和应用密码。公开内容可匿名 | 创建会话返回 accessJwt |
| MISSKEY | misskey.io API Token，按授权范围访问 | `/api/i` 的 id |
| PAWOO | Mastodon Access Token | `verify_credentials` 的 id |
| TUMBLR | OAuth 1.0 Token 与 Token Secret，以空白分隔 | 已签名的 user/info 返回用户名 |
| SKEB | Bearer Token，提取器请求头 | 账号接口返回账号 ID |
| BILIBILI | Cookie，含 SESSDATA，动态及图文 | nav 返回 isLogin 为真 |
| WEIBO | Cookie，建议同时导入 SUB 和 SUBP | 当前配置中的非零 UID |
| DEVIANTART | Cookie，建议包含 auth、auth_secure、userinfo | 设置页的退出登录标识 |
| NEWGROUNDS | Cookie，含 ng_session | 账号页的退出登录标识 |
| LOFTER | Cookie，登录后可见的内容 | 控制台的退出登录标识 |
| ARTSTATION | Cookie，公开作品可匿名 | 当前用户接口返回 ID |

校验测试使用合成凭证和受控响应，未用真实账号逐站联网。特别是依赖站点页面、非公开接口的判断仍需实号联测，无法确认时展示暂无可信状态。以上列出支持方式，不保证每站所有内容都要求登录。Netscape 导入只接收站点根域、www 和 X 的 twitter.com 根路径条目，跳过已过期及无关条目，按名称转换为站点 Cookie 字典。账号标识由用户填写，除 Bluesky 登录外仅作本地账号区分。

[选择] 复用 `platform_account`、`platform_credential` 和 AES-GCM 本机密钥，040 仅加健康记录。相比新增一套账号表，原有身份唯一键和密文读写可直接复用。凭证随单次 worker 标准输入传递，缓存限进程内存，避免把明文写入共享配置或临时文件。无启用账号时沿用原有提取方式及 `R275_GALLERY_CONFIG`。有启用账号但均无法验证时返回失败，避免将匿名结果当作已登录抓取。

[选择] 有效状态保留 30 分钟，过期后使用前复验，在每次探测和永久信任之间控制请求量。按平台选择最久未使用账号，明确认证失败才标失效并重试下一账号。受保护作品、限流和超时不作为凭证失效证据。停用保留密文以便恢复，删除前由页面确认。以上行为仅用于新增平台。

## 第 2—5 项自证

2. 凭证解析、账号池、目录转换、引擎和 UI 分层。移除凭证格式模块会同时失去格式提示和解析，移除池会同时失去一手账号管理与分配。组合根 `src/server/wiring/platform-clients.js:16` 注入同一池，域测试无需 UI。无新增继承或模块级可变状态。按钩子后缀加 Python 扫描 src/tests，超过 20000 B 的代码 `CODE_COUNT=0`，main.js 19647 B。
3. 账号入库与加密复用现有仓储和密码模块，Cookie 请求头沿用 readCookieHeader，只有原 gallery-worker 执行提取。无覆盖链或事后修表。
4. 管理端点均有页面调用。旧版数据库测试按 040 还原 031 真实结构，继续断言原备份字节不变。接口白名单仅登记实际调用的路径和函数，保留加载不触发抓取的断言。
5. 平台集合沿用 firstPartySources，UI 从后端获取格式提示，密钥装配一处。轮换与结果拼装分离，每次尝试重新构造作品集合。校验回写关联原凭证 IV，旧响应不能覆盖新凭证。
