# CLOSING-16 执行报告

批次 B02，seq 1098。执行席交付。

## 参考实现

从安装包 `D:/Program Files (x86)/magpie/magpie.exe` 的内嵌 GUI ZIP 直接读取 `assets/app.js` 和 `assets/acctimport.js`。前者 12889–12955 行启动、替换和跟踪登录，桌面端经 `api("open", { url })` 打开网页。13252–13271 行生成代理选项，13484–13510 行在登录状态旁放置链接及复制、重开操作，13743 行起渲染已有账号。后者 58–106 行汇合文件与粘贴入口，并送服务端校验。

按本次用户裁定，账号设置页的 Pixiv、Danbooru 打开系统默认浏览器，完成网页登录后由用户导入其 Cookie 请求头或文本文件。导入经现有平台接口确认真实身份后加密存储。系统浏览器沿用其自身网络设置，页面选定的端口用于导入阶段的在线身份校验。仪表盘的独立端口登录沿用 R-24。

## 红态

- 账号布局与端口写入的初始红态见 [服务端日志](red-server.log) 与 [E2E 日志](red-e2e.log)。
- 系统浏览器用例先于实现运行。`node --test tests/integration/platform/1098-account-port-binding.test.mjs` 得到 `1 pass / 1 fail`，默认浏览器启动器未接到登录网址。 [日志](system-browser-red-node.log)
- Playwright 的系统浏览器用例对改动前的构建运行得到 `1 failed`，下方没有可复制的登录链接。 [日志](system-browser-red-e2e.log)

## 实现与证据

| seq | 落点 | 可运行证据 |
|---|---|---|
| 1098 | `src/web/platform/AccountPanel.vue:11` 已有账号区，`:28` 行内端口绑定，`:34` 下方新账号区 | `tests/e2e/settings/1098-account-port-binding.spec.js:5` 检查上下与左右位置、绑定成功、重载仍可解绑、文件导入、刷新 |
| 1098 | `src/server/platform/accounts/login.js:319` 端口账号读面，`:380` 绑定，`:391` 解绑，`repository.js:119` 持久化绑定 | `tests/integration/platform/1098-account-port-binding.test.mjs:10` 检查平台与端口匹配、缺失或占用拒绝、重复绑定、按身份解绑和停用、已保存凭据单点复用 |
| 1098 | `src/server/platform/accounts/system-browser.js:6` 系统打开，`login.js:57` 发起、`:295` 重开、`:301` 取消，`AccountPanel.vue:50` 链接操作 | 同一集成文件 `:43` 和 `:75`，E2E 文件 `:48`。覆盖准确 URL、失败时保留链接、复制、重开、取消后丢弃迟到的校验结果、代理选定与重试 |
| 1098 | `src/web/platform/CookieImport.vue:1` 导入，`login.js:91` 会话核验并保存，`stored-session.js:4` 核验已保存会话 | `tests/e2e/settings/1098-pixiv-home-login.spec.js:4` 双平台并行等待、Pixiv 文件导入拒绝与重试、Danbooru 粘贴成功。 `tests/integration/platform/sessions.test.js` 核验 UID、加密存储和失效恢复。 `839-local-credential-key.test.mjs` 覆盖重启。 |

端口绑定使用保存账号的数据库引用，端口独立登录继续使用其自身凭据。新增 schema 迁移承接已有数据库，保留已保存的独立端口账号、加密凭据及备注。

## 绿态与构建

- `node node_modules/vite/bin/vite.js build` 成功，`dist/web` 已更新。构建依旧有 Sass 弃用与 chunk 体积提示。 [构建日志](system-build-verified.log)
- Playwright 定向包含账号绑定、新账号区、Pixiv 重试、Danbooru 导入、7911 独立端口、端口备注、账号字段、停用和连接。实际 `12 passed`。 [E2E 日志](system-final-e2e.log) · [截图目录](system-final-screenshots/)
- 定向 Node 覆盖账号、端口、重启、生命周期和 B11/B12 边界。实际 `334 tests / 333 pass / 0 fail / 1 skipped`。补验两种平台分别绑定 7911 和 7907，账号绑定文件 `3 pass / 0 fail`。 [定向日志](system-final-target-node.log) · [两端口补验日志](system-bind-both-node.log)
- 全仓 `node --test --test-concurrency=1` 退出码 `0`。实际 `2683 tests / 2682 pass / 0 fail / 1 skipped`。 [日志](system-full-node.log)
- 源码和用例中受限后缀超过 20,000 B 的文件数为 `0`。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 无输出。归属快照 `modules=472 seq=274/1 missing=0 state=23`。 [快照](system-contract-snapshot.json)
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`，分批 `PASS V1–V7`，排期 `PASS SCHEDULE`，B02 `PASS BATCH-TABLE B02`，读者 `PASS ZERO-READER keys=1926`。
- Windows 对本地测试 URL 的系统打开命令返回成功。受限会话内的回环服务 5 秒内未收到浏览器导航，因此实机浏览器实际到达页面这一项仍未证实。E2E 通过注入的系统打开器核对 URL 和调用次数，使用真实 Chromium 操作账号管理页。全部平台请求指向测试站点。 [系统调用日志](system-browser-smoke.log)
- 探查归属快照工具参数时触发了默认路径写入，已用任务开始前留存的 `artifacts/closing-16/contract-snapshot.json` 恢复 B05 快照，两份 SHA-256 一致。新快照写入本任务目录。

## 最高要求第 2–5 项自证

2. 系统启动器只负责向操作系统发送 URL。账号域协调登录流程，存量凭据核验通过函数注入组装。Cookie 导入组件与行内绑定组件各处理自身交互。新增逻辑未引入继承或模块级可变状态。流程表沿用 `login-flows` 登记。源码与用例体积检查结果为 `0`。
3. 登录链接只从平台协议与源地址生成。手动导入和原有会话入口共用平台身份校验及持久化。绑定读取所引用账号的保存凭据，避免多存一份同源凭据。
4. 登录特有操作仅在活动流程出面。端口更新接收匹配平台与稳定 UID，请求边界处理待核验、已取消、占用和身份已变更等可达情况。账号设置页调用系统打开器，仪表盘独立端口流程调用自己的启动器。
5. 平台身份规则保留在原平台校验模块，Cookie 请求头格式由共用解析器负责，保存账号与端口的关系通过数据库引用表达。前端仅消费列表和操作回执，端口身份及凭据不从客户端重建。
