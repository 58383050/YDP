# CLOSING-15 整改 r1

B02 · SEQ 1098 · 基线 [独立二审 r1](review.md) · 范围 F-01、F-02 及直接消费方

| 阻断 | 根因处的改动 | 可运行证据 |
| --- | --- | --- |
| F-01 | `src/server/platform/accounts/danbooru-session.js:29–33` 将可信 `/profile.json` 返回的 `id:null`、`name:"Anonymous"`、`level:0` 判为 `requires_login`。手贴失败保留现有有效绑定，既有表单提示重新登录。启动复核通过 `accounts/login.js:330–332,385–387` 记录具体 UID，账号列表和 A02 消费同一事实。 | `tests/integration/platform/1098-danbooru-cookie-import.test.mjs` 中 `1098 rejects anonymous Danbooru profiles and invalid imports without replacing valid bindings` 和 `1098 startup records the expired Danbooru UID and exposes its A02 reminder`。启动用例先以本地密钥保存 Cookie，关闭服务后以同一目录启动 `main.js`，核对 UID、`lapsed`、`login_invalidated` 和 `A02:D`。手贴用例同时核对非身份 HTML 仍返回 `identity_mismatch`。 |
| F-02 | `src/server/platform/accounts/repository.js:83–93` 的同一条 SQLite UPSERT 中，同 UID 缺少新邮箱时沿用已核实邮箱。同 UID 提供新邮箱时采用新值。换 UID 时采用新账号邮箱，旧备注随原绑定失效。 | `1098 reimporting on 7907 preserves same-UID metadata and clears it on account change`。通过实际 POST、PATCH、GET 和 SQLite 核对 d1 的邮箱和备注均保留，然后换到 d2，断言邮箱为 `null`、响应无旧备注。 |

## 用例红态与整改绿态

| 验证 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/platform/1098-danbooru-cookie-import.test.mjs`，修代码前 | 5 项，2 通过、3 失败。实际值分别为 `identity_mismatch`、`unknown` 和 `email:null`。[红态日志](rem-r1-red-node.log) |
| Chrome 运行 `1098-danbooru-cookie-import`，修代码前 | 1 失败。页面显示「导入失败：无法确认 Danbooru 登录身份」。[红态日志](rem-r1-red-e2e.log) |
| Node 定向回归，包含 Danbooru 导入、账号重启、Pixiv 受控登录、端口绑定、账号登录状态及出网守卫 | 32 项，32 通过、0 失败，exit 0。首轮已证实修复行为，同时发现用例把初始化产生的既有 `login_restored` 也当作失败，随后将断言限定为拒绝手贴时不应产生 `login_invalidated`。[最终日志](rem-r1-final-focused-node.log) |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-15/playwright.config.mjs 1098-danbooru-cookie-import 52-account-fields 1098-pixiv-home-login 1098-port-account-note 1098-pixiv-port-login-forbidden --workers=1 --output=artifacts/closing-15/rem-r1-browser`，`R275_E2E_SCREENSHOTS=artifacts/closing-15/rem-r1-browser-shots` | 6 通过，exit 0。验证过期提示和已有有效绑定，并从实际端口组件重绑同 UID 与不同 UID。[绿态日志](rem-r1-browser.log) |
| `node node_modules/vite/bin/vite.js build` | 757 模块，exit 0，刷新 `dist/web`。两处产品改动都在服务端，前端三份产物的哈希与二审记录一致。构建有既有 Sass 弃用及 chunk 体积提示。[构建日志](rem-r1-build.log) |
| `Get-ChildItem src,tests -Recurse -File`，按代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。改动最大的 `_fixture.js` 为 17,371 B。 |
| 需求包和四支校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1906`。 |
| `node tools/export-contract.mjs --out artifacts/closing-15/rem-r1-contract.json --seqs 1098` | `modules=467 seq=274/1 missing=0 state=23`。[归属快照](rem-r1-contract.json) |
| `node --test --test-concurrency=1` 全仓串测 | 2,680 项，2,679 通过、0 失败、1 跳过，exit 0。[全仓日志](rem-r1-full-node.log) |

浏览器截图：[设置页拒绝过期 Cookie](rem-r1-browser/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/settings-rejected.png)、[同 UID 保留邮箱](rem-r1-browser/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/port-imported.png)、[换绑后显示新身份](rem-r1-browser/dashboard-1098-danbooru-co-2b6dd--and-the-Danbooru-port-card-chromium/port-account-changed.png)。浏览器及重启验收均使用本机假站和临时数据库。补跑既有 Chrome 回归时，截图夹具按默认路径写入 `artifacts/B03/screenshots/1098-pixiv-home-login/`；随后通过 `R275_E2E_SCREENSHOTS` 将输出定向到本批目录。误用 `export-contract --help` 曾刷新预先已有修改的 B05 历史快照，后续归属快照写入本批获准目录。

## 项目最高要求第 2–5 项自证

2. **模块化**。站点会话模块保留 Cookie 头与 `/profile.json` 判读的职责，数据库仓库保留端口绑定写入的职责。两处改动都在现有公开签名内，未增加依赖、继承或全局可变状态。测试通过真实 API、SQLite 和既有事实链验证行为，`CODE_COUNT=0`。
3. **禁止补丁套补丁**。手贴、受控登录和重启复核继续共享原有 Danbooru 校验函数。邮箱与备注更新依同一条端口 UPSERT 原子完成，账号状态和 A02 仍消费既有失效事实。
4. **禁止给不存在的东西加判定、校验**。匿名身份的确切组合由 `/profile.json` 返回，端口更新的 UID 对比由真实重绑触发。新增判断都走现有生产路径，无新增公开面。
5. **必须留下良好的修改空间**。匿名身份的语义集中在站点会话模块，同 UID 时的端口资料保留集中在仓库写入。提示文案和启动消费方沿用共同的结果与事件契约。
