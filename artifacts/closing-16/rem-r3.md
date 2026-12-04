# CLOSING-16 整改 r3

B02，seq 1098。依据 `review-r3.md` 整改 F-07、F-09。候选 `src/`、`tests/` 共 1,562 个 Git 可见现存文件，路径与文件 SHA-256 合成指纹 `147fa87bd03b6aab725412ee935e40104ddd4328e20b64391969aa55e5c29035`。

## 阻断闭合与证据

| 阻断 | 实现 | 用例 |
| --- | --- | --- |
| F-07 | `src/server/crawl/port-observer.js:187–238` 在完成探测时同步通过 `src/server/platform/port-pool.js:103–113` 的实时映射查询占用并登记。撤销映射即释放旧 IP。 `src/server/crawl/port-observation-repository.js:68–77` 从最近一次出口检查投影出口，最新失败或冲突时清除旧出口展示，历史证据仍保留在观测行。 | `tests/integration/crawl/port-observer.test.js:83` 先让 7912 获得资格，切换账号后探测到与 7911 冲突，再令 7913 报告原属 7912 的 IP。断言 7912 无法获授、7913 注册成功、7912 端口投影显示出口为空。 |
| F-09 | `src/server/platform/refresh.js:69–77` 将登录失效事实绑定到实际被拒的 Cookie。只有该 Cookie 仍是设置页当前凭据时，才调用登录域已有的 812 失效入口。`src/server/platform/port-pool.js:335–351` 在释放槽位前撤销本次被拒的端口资格，检查凭据仍与授予时一致，以保留期间换入的不同凭据。 | `tests/integration/platform/1098-port-credentials.test.mjs:68` 经真实路由保存同 UID 的两份 Cookie，并用真实池、资格器、查新流程和本地 HTTP 目录端点验证。端口凭据被拒后，其资格撤销，设置页仍为 `valid`，且没有 `login_invalidated`。共用凭据确实失效的 812 原用例仍通过。 |

## 运行证据

- 红态命令 `node --test --test-concurrency=1 tests/integration/crawl/port-observer.test.js tests/integration/platform/1098-port-credentials.test.mjs`。`8 tests / 6 pass / 2 fail`。7913 实得 `registered=false, conflictWith=7912`，设置页状态实得 `unknown`。[红态日志](rem-r3-red.log)
- 生产改动后运行上述两个文件、端口观测单测及两份启动查新测试，`27 tests / 27 pass / 0 fail`。[定向首轮日志](rem-r3-green-first.log)
- 扩大定向时，seq 92/818 的接口枚举检出新增的生产查询。更新 `tests/unit/platform/port-pool-switch.test.js:93` 的枚举，保留禁止完成判定和抢占接口的断言，单文件复跑 `6 pass / 0 fail`。平台、抓取、相似消费面最终定向串测退出 0，`434 tests / 433 pass / 0 fail / 1 skipped`。[定向最终日志](rem-r3-target-final.log)
- 用审核 r3 的原探针复跑当前候选，`2 tests / 2 pass / 0 fail`。探针输出 `otherExit={port:7913,registered:true,ip:"9.9.9.9"}` 以及 `before=valid after=valid withJournal=valid invalidated=false settingsStillAccepted=true`。[审核探针复跑](rem-r3-audit-replay.log)
- 按 pre-commit 代码扩展名检查 `src/`、`tests/`，`CODE_COUNT=0`，最大文件 `src/server/identity/repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests dist` 退出 0。
- 四校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1945`，需求包核查输出 `PASS_PACKAGE_CHECKS_ONLY`。归属快照 `modules=473 seq=274/1 missing=0 state=27`。[归属快照](rem-r3-contract.json)
- 隔离副本运行 `node node_modules/vite/bin/vite.js build --outDir <临时目录>`，退出 0，转换 761 个模块。构建产物与工作区 `dist/web` 同为 3 个文件，按相对路径逐项比较 `HASH_DIFF_COUNT=0`。本轮只有服务端和测试变更，工作区前端产物无需替换。[构建日志](rem-r3-build.log)
- Chromium 对账号管理、端口卡片和连接状态运行 8 份 spec，`12 passed (40.9s)`。使用隔离副本中的前端产物和合成站点响应。[浏览器日志](rem-r3-e2e.log)
- 最终候选执行 `node --test --test-concurrency=1`，退出 0，`2672 tests / 2671 pass / 0 fail / 1 skipped`（614.6 秒）。隔离副本与工作区的 1,562 个源码及测试文件逐字节一致，789 个默认发现入口逐路径与 SHA-256 一致。Windows 启动用例通过，在隔离副本完成前端重建。[全仓串测日志](rem-r3-full-final.log)

## 第 2 至 5 项自证

2. **模块化**。观察器解析回显并保存观测，端口池持有实时出口映射和端口授权状态，查新只消费获授凭据，登录域保留 812 事实的发布职责。跨模块通过池与登录域的导出接口调用。改动使用现有状态持有者，未新增继承，代码文件体积达标。
3. **单一权威**。当前出口占用以池内现有映射为准，数据库只提供观测结果与时间。端口授权失效沿现有资格撤销入口处理，设置页失效沿现有 812 入口发布。
4. **实际调用**。`exitOwner()` 由真实出口观测链消费。凭据比较处理已真实复现的同 UID 双会话，以及请求期间替换凭据的运行路径。目录与刷新共用池内端口授权处置。
5. **修改空间**。出口重探和第三口登记共享一处映射，撤销与查询都使用该事实。查新的结果直接与其发送的 Cookie 关联，账号显示继续消费现有登录状态契约。
