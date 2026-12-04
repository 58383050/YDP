# CLOSING-16 整改 r2

B02 · seq 1098。基线为独立二审 `review-r2.md` 的 F-06、F-07、F-08。候选 `src/`、`tests/` 共 1,562 个 Git 可见现存文件，路径与文件 SHA-256 合成指纹 `8906f48359d8bd2835e3b923649cd4d995fbe0ce22ffd39ee18ea75f5f6ef164`。

## 改动与证据

| 阻断 | 实现 | 用例与现象 |
| --- | --- | --- |
| F-06 | `src/server/platform/port-qualification.js:102` 将实际通过核验的 Cookie 随资格交给端口池。`src/server/platform/port-pool.js:84,215,337` 保存资格并在获授时交出同一份凭据。`src/server/platform/works/record-fetcher.js:31–39,44–75` 和 `src/server/platform/refresh.js:69–71` 使用获授 Cookie。 | `tests/integration/platform/1098-port-credentials.test.mjs:12` 以真实登录路由保存同 UID 的两份 Cookie，用真实端口池验证 7911 的核验、目录、页列表及详情实参均为端口 Cookie。 |
| F-07 | `src/server/crawl/port-observer.js:223–238` 在重新探测开始时撤销旧映射，只允许同端口最新探测提交观测。`src/server/platform/port-pool.js:103–106` 清空映射时同时撤销资格；本次冲突不会注册出口。 | `tests/integration/crawl/port-observer.test.js:83` 先登记并核验 7912，再为新账号探测到与 7911 同 IP。落下冲突证据，`pool.run()` 实际输出 `[qualified=false, port=null, outcome='no_eligible_port']`。 |
| F-08 | `src/server/platform/accounts/pixiv-session.js:20–27` 和 `danbooru-session.js:18–26` 从已验证身份响应取邮箱。`accounts/login.js:114–119,203–218` 把邮箱随端口 Cookie 一次加密，读取时从同一密文恢复。 | `tests/integration/platform/1098-port-credentials.test.mjs:48` 从空端口验证 P/D 的邮箱经真实 GET 读出，数据库邮箱列为 `null`，密文字节无明文邮箱。`1098-danbooru-cookie-import.test.mjs:123` 验证已有邮箱可读、同 UID 重新导入后转入密文、换 UID 不带入旧邮箱。 |

F-06 的改动覆盖 `pool.run()` 的两个生产调用方，即记录获取和启动刷新。F-08 处理平台身份响应中已有的邮箱字段。站点响应没有邮箱时继续显示已知的 UID 与名字。既有端口记录在读取时仍能解析，正常重新导入时按当前格式保存，无数据库迁移。

## 验证

- 红态先运行 `node --test tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/crawl/port-observer.test.js`，`10 pass / 3 fail`，对应三项阻断。两个新增端口用例随后移到独立的 seq 1098 文件以保留原用例锚点。[红态日志](rem-r2-red.log)
- 最新焦点命令 `node --test tests/integration/platform/1098-port-credentials.test.mjs tests/integration/crawl/port-observer.test.js tests/integration/platform/1098-danbooru-cookie-import.test.mjs`，`12 pass / 0 fail`。平台、抓取、相似消费面串行定向合计 `433 tests / 432 pass / 0 fail / 1 skipped`。[定向日志](rem-r2-target.log)
- `node --test --test-concurrency=1` 全仓串测退出 0，`2671 tests / 2670 pass / 0 fail / 1 skipped`（526.9 秒）。在隔离副本运行，核对工作区 1,562 个 Git 可见源码及测试文件的字节一致，并纳入 `artifacts/` 下默认发现的 13 个测试文件。Windows 启动用例通过，在副本内重建前端。[全仓日志](rem-r2-full-retry.log)
- `node node_modules/vite/bin/vite.js build` 退出 0，已重建 `dist/web`。由于改动位于服务端，三个产物的 SHA-256 与审核 r2 时相同。构建仍有 Sass 弃用和 chunk 体积提示。[构建日志](rem-r2-build.log)
- Chromium 对重建产物执行账号管理、端口卡片和断链恢复回归，`12 passed (35.3s)`。站点响应采用测试夹具。[浏览器回归日志](rem-r2-e2e.log)
- 按 pre-commit 扩展名范围检查 `src/`、`tests/`，`CODE_COUNT=0`，最大代码文件 19,957 B。四支校验器分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1944`。需求包 `PASS_PACKAGE_CHECKS_ONLY`。按 Windows CRLF 运行 `git -c core.whitespace=cr-at-eol diff --check -- src tests dist`，退出 0。归属快照 `modules=473 seq=274/1 missing=0 state=27`。[归属快照](rem-r2-contract.json)

## 第 2 至 5 项自证

2. 模块化。清除出口映射通过既有池接口。资格器提供核验事实，池负责仲裁和交付获授凭据，目录及详情适配器消费请求参数。站点校验模块只解析对应平台身份，登录域负责端口凭据落盘与读出。端口池和观测中的可变状态分别登记为 `pixiv-port-pool`、`port-exit-observations`。无新增继承。
3. 单一权威。请求使用获授时记录的核验 Cookie。端口池的同一出口映射承担注册和撤销。新保存邮箱与 Cookie 同密文，旧记录的读取格式仅用于真实已存数据，无额外邮箱写入路径。
4. 可达判定。新增凭据随 `run` 回调供记录获取和启动刷新使用；观测代次用于同一端口异步重检竞争。两站邮箱读取只发生在稳定身份校验通过后，无预留端点。
5. 修改空间。三个修复分别落在端口授予、出口观测与账号凭据的既有职责里。选口与换口产生的 Cookie 均由同一授权入口携带；设置页和仪表盘仍按同一端口 GET 契约消费身份数据。
