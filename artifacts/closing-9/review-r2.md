# CLOSING-9 独立审核 r2

基线为 `artifacts/closing-9/review.md`（F-01 至 F-04），并复核 `first-review.md` 的 F-05。按 `rem-r1.md`、R-24／R-26／R-27 与现行规则核对 B04 seq 262 及直接关联义务。

## 逐项判定

### F-01 · R-24 端口卡片账号（闭合）

`src/web/dashboard/PortCard.vue:86` 在展开卡片时装配 `PortAccount`。`src/web/dashboard/PortAccount.vue:1–11` 显示名字、邮箱和操作，`:28–36` 向当前端口发请求。`src/server/platform/routes.js:26–48` 提供按端口读取、登录和退出，`src/server/platform/sessions.js:26–43` 按数字端口保管已核验会话，`src/server/platform/accounts/browser.js:24–28` 将受控窗口接到所选代理入口。

Chrome 在八张 P 卡与 Y/D 两卡上逐张执行登录、显示对应名字与邮箱、退出，验证了十组操作的端口号。真实 `main.js` 的十口读取分别返回未登录。真实 HTTP 集成用例 `tests/integration/platform/262-port-accounts.test.mjs:6` 经过 P 两口及 Y/D 的登录与退出，覆盖校验等待、退出隔离和未知端口。站点认证与真实邮箱提取使用离线响应或浏览器替身，真实站点和账号未参与验证。

补跑 `node --test --test-concurrency=1 D:/tmp/r275-c9-r2-if6_6tc_/f01-chrome.test.mjs`，Chrome 的账号请求转发到实际账号 HTTP 处理器，上游为离线夹具。1 例通过，实测 P `7911`、D `7907`、Y `8377` 各显示对应名字和邮箱，D 退出后仍能读取 P/Y 的独立会话。[P 卡](D:/tmp/r275-c9-r2-if6_6tc_/f01-7911-signed-in.png) · [D 卡](D:/tmp/r275-c9-r2-if6_6tc_/f01-7907-signed-in.png) · [Y 卡](D:/tmp/r275-c9-r2-if6_6tc_/f01-8377-signed-in.png)

### F-02 · R-27 启动扫描与单画师反查早停（闭合）

`src/server/main.js:400–403` 启动扫描，`:421–422` 在扫描后启动自动反查。`src/server/wiring/artist-rename.js:25–43` 取得一项即核验，画师名与目录名匹配且判定存在即终止该目录的后续请求。`tests/integration/library/640-startup-library-scan.test.mjs:22` 验证真实服务启动导入画师、图片与默认勾选，`:42` 验证 P/Y/D 首项 `101` 命中时均未请求第二项，`:64` 验证首项不符、第二项命中时仍可退出该目录的反查。本轮定向运行三例全部通过。来源反查使用离线夹具。

### F-03 · 迁移复核拒绝后跳过启动扫描（闭合）

`src/server/wiring/migration-domain.js:33–34` 依据复核后的作业状态放行启动，`src/server/main.js:400–403` 与 `:421–422` 共用就绪结果。`tests/integration/migration/520-switch-state-resume.test.js:22` 在真实 SQLite 与服务子进程中模拟路径提交后中断、已提交目标内容随后失配。定向运行实测状态保持 `blocked / migration_state_inconsistent`，目录索引仍只有 `alice`，原 `alice/101 alice.jpg` 在索引中保持 `present=1`。

### F-04 · 迁移扫描统计与库扫描器公开面（闭合）

`src/server/migration/job.js:166–167` 经 `src/server/migration/routes.js:6` 发布扫描结果，`src/web/settings/MigrationPanel.vue:76–78` 消费新增和移除计数。Chrome 用例 `tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:91` 完成图库核验切换，显示「新增 1，移除 0」，已打开的画师列表即时出现 `closing-nine-local`。`src/server/library/routes.js:35` 持有唯一 `rescan` 装配，`:41–44` 的服务接口已收回 `scanner`。`node tools/verify-readers.mjs` 实报 `ZERO_READER 0 / TEST_ONLY 90 / 通过 1784`，其中无 `createLibraryServices.scanner`。另对当前 HEAD 的 Git 归档独立运行校验并对照 `TEST_ONLY` 项名，双方均为 90 项，差异为 0。

### F-05 · G-CAND-259 空态与验收锚点（FAIL，REVIEW §1.1／§1.4）

R-26 明确要求显示 D `7907` 与 Y `8377`。系统 Chrome 已在真实服务确认这两张卡均显示「当前未知」，符合 R-26 的卡片义务。G-CAND-259（seq 247）的现行原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1577`、`:1580` 按是否有真实可监控的逐口数据规定其他来源分组的空态，成功读取前和首读失败均不能据此断言没有端口。

`src/server/crawl/port-observer.js:246` 将 D/Y 固定加进 `otherPorts`，`:277` 总是返回这两个非 P 口。`src/web/dashboard/PortMonitorPage.vue:28` 仅按 `other.length === 0` 出空态，`:60` 初始化为空，`:99–101` 首读失败后保留该空数组。独立复现 `node D:/tmp/r275-c9-r2-if6_6tc_/f05-chrome.mjs` 从隔离副本运行，使用真实 `main.js`、空白图库与系统 Chrome `158.0.8127.89`。页面上三种状态实测如下。

| 输入 | 实际输出 |
| --- | --- |
| 挂起第一次 `GET /api/dashboard/ports`，服务尚未给页面数据 | 「其他来源：暂无可监控端口」 |
| 放行同一请求，真实 HTTP 200，D/Y 的 `events` 分别为 `[]` | D `7907`、Y `8377` 都显示「当前未知」，空态元素为 0 |
| 新页面第一次请求返回受控 HTTP 503 | 「其他来源：暂无可监控端口」，卡片为 0 |

这次端口列表改动使成功读取后无法进入原空态，留下了将首读未完成或失败显示为「暂无端口」的分支。`git diff HEAD -- tests/e2e/dashboard/port-monitor.spec.js` 还显示原 seq 247 空态断言已被 R-26 双卡断言取代。`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:248` 仍以 `tests/e2e/dashboard/port-monitor.spec.js:156` 证明 G-CAND-259 已实现，该锚点现只证明双卡出面。`artifacts/B04/rule-table.md:74` 和 `artifacts/B04/fill.json:469` 仍引用已被替换的空态用例。即使按 R-26 认定两个固定口始终可监控，首读误报与验收证据失配依然成立。[首次请求挂起截图](D:/tmp/r275-c9-r2-if6_6tc_/f05-pending.png) · [成功响应截图](D:/tmp/r275-c9-r2-if6_6tc_/f05-fresh-200.png) · [首读 503 截图](D:/tmp/r275-c9-r2-if6_6tc_/f05-first-503.png)

## 五项最高要求

1. **功能完整未成立。** F-05 的 G-CAND-259 空态义务及证据锚点未闭合。B04 seq 262 的任务详情投影在 `tests/integration/crawl/task-routes.test.js:133` 独立实跑通过。
2. **模块化。** 端口来源归属的输出统一由 `egress-ports.js` 提供，生产读方为端口观察和账号路由。登录作业持有流程，已核验会话由登记的 `platform-sessions` 持有。迁移就绪由组合根消费，图库服务仍负责扫描。所核差异及直接调用路径未发现新增 `extends`、私有字段跨层读写或未登记的模块级可变状态。代码体积门禁通过。
3. **单一权威实现。** 手动刷新、图库切换和启动复用 `library/routes.js:35` 的 `rescan`。启动扫描和反查共用迁移就绪事实，P/Y/D 早停和后续汇总沿用同一 `judgeSample` 核验。
4. **现有条件与生产消费。** F-04 的扫描字段有生产消费方。F-05 的原空态条件在成功读面下不可达，仍会在首读未完成或失败时输出失实提示。
5. **修改空间。** 所核新路径的端口映射、迁移就绪和扫描统计各有一个来源。F-05 的界面条件与验收锚点需一并反映最终确定的空态语义。

## 独立运行与候选指纹

候选基于 HEAD `d11abac6f6a90ff2f25c98a281ed0539c04c0c5e` 的当前工作树。构建、测试、浏览器输出与数据均落隔离临时目录。全量 Node 与浏览器服务使用本地回环运行，配置指向本地且未连接生产实例。对源码、测试、工具、账目、构建配置及本轮裁决和报告依据共 1,595 个文件取哈希，工作树与执行副本清单 SHA-256 相同，均为 `7d53d78d2f69a5450ea19dba9346b6a414cb4429b2c40cacb5b74bf29800cb17`。[指纹脚本](D:/tmp/r275-c9-r2-if6_6tc_/fingerprint.py)

| 门禁 | 本轮实测 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2,654 例，2,653 通过、0 失败、1 跳过，455.02 秒。[全仓日志](D:/tmp/r275-c9-r2-if6_6tc_/full.stdout) |
| `node node_modules/vite/bin/vite.js build --emptyOutDir` | 退出 0，754 个模块，18.90 秒。日志含 Sass 弃用及 Vite 包体积提示。 |
| `node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js tests/e2e/dashboard/port-monitor.spec.js --workers=1 --output=<临时目录> --reporter=list` | 系统 Chrome `158.0.8127.89`，13 passed，退出 0。测试断言跑完后，审核用临时服务经 `/api/exit` 正常退出，返回 `200 {"ok":true}`。 |
| 定向串行 Node | 23 通过、0 失败、0 跳过，覆盖端口账号、640 启动扫描、520 迁移复核、262 图库切换、仪表盘路由及逐口观测。另跑 `--test-name-pattern '133/244/249/262' tests/integration/crawl/task-routes.test.js`，1 通过。 |
| 源码及测试体积，按 pre-commit 代码后缀过滤 | `CODE_COUNT=0`，`src/server/main.js = 19,772 B`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1874` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，536 G 行。 |
| `node tools/export-contract.mjs --seqs 262,640 --out <临时目录>/contract.json` | `modules=463 seq=273/2 missing=0 state=22` |

本轮 F-01 至 F-04 闭合，R-26 的 D/Y 双卡显示通过。F-05 仍阻断，依据为系统 Chrome 实测的首读空态失实，以及 G-CAND-259 的验收证据指向已替换的用例。

CLOSING9_AUDIT_R2: FAIL
