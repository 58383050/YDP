# CLOSING-13 整改 r1 与 CLOSING-14 执行报告

B02 / seq 1098。CLOSING-14 已实现。CLOSING-13 F-01 保持开放。未提交 Git。

## 交付与取证

| 义务 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| CLOSING-13 F-01 | 受控浏览器仍按原流程启动，浏览器自动化标识未隐藏 | 未执行 Turnstile 实站验证，未交付隐藏启动标志或 `navigator.webdriver` 的实现及断言 |
| CLOSING-14 #1 · 平台账号 | `src/server/platform/accounts/login.js:198` 在同一事务写入账号与加密凭据。启动时 `src/server/main.js` 复用原站身份核验恢复平台会话，确认核验期间账号会话和凭据版本未变 | `tests/integration/platform/839-local-credential-key.test.mjs` 在临时库走登录入口，关闭服务后启动真实 `main.js`，断言本地假站核验后的账号为 `valid`，既有失效事实按同一账号解除 |
| CLOSING-14 #1 · 端口账号 | `src/server/db/migrations/035_port_account.sql:1` 与 `src/server/platform/accounts/repository.js:68` 按端口保存身份、邮箱和加密凭据。登录成功前同步入库，GET 使用同一数据目录和本地密钥读取，退出删除对应端口账号 | `tests/integration/platform/1098-account-restart.test.mjs:25` 覆盖重启读取账号与邮箱，以及退出后重启不恢复。真实 `main.js` 测试同时读取 Danbooru 端口的账号与邮箱 |
| CLOSING-14 #2 · 邮箱与同行备注 | 站点返回的邮箱由现有账号资料读取路径取得并持久化。端口账号缺少邮箱时，`src/web/dashboard/PortAccount.vue:14` 提供备注输入，`src/server/platform/routes.js:40` 接受 PATCH，由 SQLite 按端口和 UID 更新 | `tests/integration/platform/1098-account-restart.test.mjs:61` 验证错误 UID 返回 409 及备注重启恢复。Chromium 用例 `tests/e2e/dashboard/1098-port-account-note.spec.js:8` 验证同一账号行可保存并在服务重启后显示备注 |

[选择] 端口备注绑定当前端口和稳定 UID。对同一账号重新登录保留备注，更换账号或退出时清除原绑定，避免把一人的备注显示给另一人。另一可行的产品设计是按 UID 保留历史备注供回切账号时找回，这需要独立历史存储。平台账号列表沿用原身份字段。平台启动核验会发出原有的会话请求，端口读取检验本地密文可解读，无法证明远端会话此刻仍有效。已丢失的旧端口内存记录需要重新登录一次。

## 红态到绿态

- 实现前 `node --test --test-concurrency=1 tests/integration/platform/1098-account-restart.test.mjs` 为 0 通过、2 失败。端口重启返回 `null`，备注 PATCH 返回 HTTP 404。
- 实现前 Chromium 用例定位不到「账号备注」输入框。当前构建上用例通过，并核对页面异常和控制台错误均为零。
- [保存前](inline-note-before-save.png) · [保存后](inline-note-after-save.png) · [服务重启后](inline-note-after-restart.png)。

## 验证记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` 全仓最终串测 | 2672 例、2671 通过、0 失败、1 跳过，退出 0。[完整输出](rem-r1-node-test.log) |
| `node --test --test-concurrency=1` 定向运行账号、会话及备份恢复用例 | 28 通过、0 失败 |
| `node --test --test-concurrency=1` 定向运行 `789-readonly-prepare`、`1098-account-restart`、`839-local-credential-key` 和 `504-account-login-state` | 9 通过、0 失败 |
| `node --test --test-concurrency=1` 定向运行 `839-local-credential-key`、`504-account-login-state` 和平台 `sessions.test.js` | 13 通过、0 失败 |
| `node --test --test-concurrency=1 tests/integration/server/db.test.js tests/integration/import/789-readonly-prepare.test.js tests/unit/backup/29-no-backup-password-encryption.test.js` | 6 通过、0 失败。验证 035 表结构、旧备份导入和端口凭据排除 |
| `node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs tests/e2e/dashboard/1098-port-account-note.spec.js tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js --workers=1 --output=D:/tmp/r275-1098-note-final-evidence` | 2 通过、0 失败 |
| `npm.cmd run build` | 退出 0，755 modules transformed，已更新 `dist/web`。Sass 弃用与打包体积警告仍有输出 |
| 代码文件体积扫描 `src/` 与 `tests/` | `CODE_COUNT=0` |
| 需求包校验与四个项目校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1887` |
| `node tools/export-contract.mjs --out artifacts/closing-13/contract-snapshot.json --seqs 1098` | `SNAPSHOT modules=465 seq=274/1 missing=0 state=23` |

首轮全仓串测为 2672 例、2669 通过、2 失败、1 跳过。旧版导入夹具仍带 035 的表，数据库迁移测试的表清单也未纳入该表。已修正两处夹具或断言，定向回归通过。

探查归属导出命令时触发了默认写入，覆盖了任务开始前已有未提交改动的 `artifacts/B05/m5/build/contract-snapshot.json`。已用任务开始时的源码与测试、按默认参数重建该快照，缺少覆盖前的副本可做逐字节对照。本次范围的快照保存于 `artifacts/closing-13/`。

## 最高要求第 2—5 项自证

2. **模块化**。Vue 负责编辑状态与反馈，API 封装负责请求，路由验证输入并调用公开接口，登录域负责核验和加密，仓库负责 SQL。数据库及登录域均可脱离 UI 测试。采用注入和组合，未新增继承或模块级可变状态。
3. **禁止补丁套补丁**。端口账号、备注与凭据同属一条持久记录，读取走原 GET；废除已无生产读者的数字端口内存会话分支。平台账号启动直接复用原会话核验与本地密钥。
4. **禁止给不存在的东西加判定、校验**。备注 JSON 和稳定 UID 对应关系在实际写入边界校验。新增的 API 与仓库函数都有生产调用方。
5. **必须留下良好的修改空间**。备注归属由单条 SQL 更新按 port 与 UID 判定。数据库落盘为端口账号事实的唯一来源。Vue 中的编辑草稿只有提交成功后才更新已保存值。
