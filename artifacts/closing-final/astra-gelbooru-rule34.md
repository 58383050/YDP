# Gelbooru 与 Rule34.xxx 接入交付记录

2026-12-16 · 执行席自测完成，待独立审核。依据本轮用户裁定，K 的退出原因和禁恢复范围已登记在 `AGENTS.md:31`。未修改冻结材料或终局勾选表，未提交、推送或重启生产。

## 规则与运行证据

下表路径相对仓库根目录。新站顺序与认证参数取自本轮裁定，seq 用于追踪受影响的既有行为。

| seq | 实现位置与行为 | 可运行证据 |
|---|---|---|
| 9、88、960 | `src/server/platform/priority.js:48`、`src/server/platform/adapters/registry.js:112` 移除旧库 K 注册和排序，阻止重新登记 K 及改写 G、R34 固定域。删除 K 种子、适配器和专项扫描工具。历史绑定保留，无活动抓取入口 | `tests/integration/platform/594-gallery-native.test.mjs:50`、`:63`，`tests/integration/platform/88-instance-registration.test.mjs:142`，`tests/unit/b12/960-gallery-sources.test.mjs:24` |
| 60、76、119、514–516、1090 | `src/server/platform/artist-sites.js:10`、`src/server/platform/priority.js:57` 按 P → Y → D → 一手来源 → G → R34 → S 排列画师和抓取来源。三序保留原固定子序列，图片和标签为 Y/P/D，名称为 Y/D/P。已设置停用状态保留 | `tests/integration/platform/1090-gallery-order.test.mjs:7`、`tests/unit/b03/119-source-button-order.test.mjs:20`、`tests/integration/settings/515-save-takes-effect.test.mjs`、`tests/unit/platform/60-source-toggle.test.mjs` |
| 135、594、835 | `src/server/platform/gallery-worker.py:44`、`:62`、`:208` 使用 gallery-dl 1.32.22 原生提取器，启用分类标签，按 G 0.1 秒、R34 1.0 秒设置 sleep-request。`src/server/platform/adapters/gallery-booru.js:13` 处理原图、标签和来源。R34 XML 数字字段转数值，时间统一至 UTC | `tests/integration/platform/594-gallery-native.test.mjs:11`、`tests/integration/platform/1098-gallery-booru-worker.test.mjs:5`、`tests/integration/platform/135-gallery-engine.test.mjs:120` |
| 1098 | `src/web/platform/GalleryAccounts.vue:10`、`src/server/platform/accounts/gallery-credential.js:44`、`src/server/platform/accounts/gallery-accounts.js:82`、`src/server/platform/gallery-catalog.js` 支持 user_id 与 api_key 录入、格式检查、加密保存、探活和注入。指定 egress.accountUid 时按该账号取凭证，停用后拒绝替换 | `tests/integration/platform/594-gallery-native.test.mjs:70` 同时使用三个端口、两个 G 账号和一个 R34 账号。`tests/e2e/settings/1098-gallery-accounts.spec.js:14` 核对界面录入和验证 |
| 25 | `src/server/wiring/platform-clients.js` 的 profileOrigins 选择启用账号的站点，`src/server/identity/profile-cache.js:106` 续跑候选，`src/server/wiring/startup-identity.js:41` 与 `src/server/platform/adapters/gallery-booru.js` 的 fetchArtist 提取单画师标签及来源，复用共同一手账号建联 | `tests/integration/platform/594-gallery-native.test.mjs:103` 覆盖多画师排除，`tests/integration/identity/25-profile-fleet.test.mjs:12` 核对绑定入库 |
| 9、461、466、1030 | `src/shared/gallery-booru.js:1`、`src/server/platform/source-url.js:49`、`src/web/waterfall/external-links.js:25`、`src/web/artist-panel/panel-model.js:10` 接入标签、作品外链和带数字的平台前缀。封面和文件名见 `src/server/cover/fetcher.js:230`、`src/server/library/naming.js:115` | `tests/integration/platform/9-gallery-links.test.mjs:9`、`tests/integration/b03/466-other-sources-read.test.mjs` 及全仓回归 |

## 红态与复验

1. 先运行 `node --test tests/integration/platform/594-gallery-native.test.mjs`，初次 4 项失败，涉及缺少 gallery 站点、账号被拒和旧 K 未退出。随后补测指定账号隔离、XML 数字类型、401 和 R34 UID。回归第二轮的受保护推文误判已修正，保留原有凭证用例。
2. `astra-gr-native-final.log` 30/30，`astra-gr-focused.log` 16/16。`node --test --test-concurrency=5` 最终 3730 项，3728 通过、0 失败、0 取消、2 跳过，见 `astra-gr-regression-final.log`。跳过项为未提供真实 X Cookie、无法构造全部候选端口被外部占用。Windows 的 npm 恢复测试在退出清理时卡住，核对父子进程与临时目录后手动停止该用例派生的末端服务，原用例通过，见日志第 2218 行。
3. Chromium 设置页 2/2 通过，见 `astra-gr-browser-final.log`。临时 Playwright 配置继承仓库配置并关闭重复 webServer，测试自行启动服务。`npm.cmd run build` 成功，17.02 秒，见 `astra-gr-build-verified.log`，保留 Sass 和大分块警告。
4. 需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` 为 `PASS V1–V7`，`node tools/verify-schedule.mjs` 为 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs <批次>` 在 B02、B03、B04、B05、B10、B12 均 PASS，`node tools/verify-readers.mjs` 为 `PASS ZERO-READER keys=2320`。
5. `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } | Group-Object Extension` 仅列既有 101 个 PNG 和 2 个 JSON。钩子代码扩展名及 Python 的 `CODE_COUNT=0`。`git -c core.whitespace=cr-at-eol diff --check -- src tests AGENTS.md tools` 通过。
6. `node tools/export-contract.mjs --out artifacts/closing-final/astra-gelbooru-rule34-contract-verified.json --seqs 9,25,60,76,88,119,135,461,466,514-516,594,835,960,1030,1090,1098` 输出 `modules=558 seq=420/18 missing=0 state=36`，供独立审核核对调用方。

## 第 2—5 项自证

- **2 模块化**。共享模块只管站点与 URL，适配器负责作品与画师数据转换，账号池负责凭证选择，组合根注入提取器。移除某站点的 URL 规则后，该站点的链接识别与生成一起失效。并发请求表由目录实例持有，未新增模块级可变状态或继承。账号、建表与链接均可脱离 UI 测试。
- **3 单一实现**。K 从种子和执行路径删除，存量注册与排序在平台装配事务中退出。保留拒绝重新登记的约束及历史绑定读取。两站共用 gallery-dl 提取、现有账号池和身份建联链。
- **4 有效调用**。站点格式由账号表单与保存接口消费，指定账号由目录调用传入，身份刷新只选择有启用账号的新站点。错误凭证、停用账号和多画师歧义均有反例。
- **5 修改空间**。两站共用 JS 域名与 URL 定义、标签适配器和账户接口。请求间隔在 worker 的原生提取器配置处调整，端口选择通过出口参数传递，无固定账号或端口常量进入产品代码。

## 选择与验证边界

- [选择] 按本地未证伪的 artist_name 逐名抽取首条样本，以便复用现有刷新游标并限制请求量。另一方案是枚举全站或逐名扫描多页。当前索引不覆盖本地未知画师，首条缺少有效回链或含多名画师时可能漏联。仅同名不足以建立共同一手账号证据。
- 用户给出的三个 ID 只用于假密钥测试。原生提取器用模拟 HTTP 响应验证，浏览器使用测试凭证服务。未持真实 API 密钥访问两站，未测实网持续吞吐。sleep-request 是提取器请求间隔，未验证跨进程聚合速率。已验证指定出口与账号的并发隔离，后续多端口卡片尚未配置。
