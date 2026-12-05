# CLOSING-20 独立审核 r5 · B04 / seq 239

基线为 `artifacts/closing-20/review-r4.md`。本轮核查 F-01.b.1、`rem-r4.md` 所述的红态与试跑、随后 `rem-r5.md` 对应的实际工作树改动，以及端口资格、资格撤销和 S04 的直接联动。候选基于 `e84470a7a728949754cddcb21720818f3e3348ec`，`src/server/platform/authorization.js` 的工作树 Git blob 为 `8d4600be2ad7a1d422856ee3475b607a481c2fa4`，SHA-256 为 `384bc6972275aaf69955ec3363bedfedc2ce209fb3db550606324c11f200badc`。指定报告路径原有一份停在全量串测之前的草稿，本报告以本轮候选和独立复跑结果完成该路径的记录。

`ledger/BATCH_PLAN.csv:240` 将 239 归于 B04、G-CAND-251。有效原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1529–1532` 要求 7911—7918 正在使用的端口分别使用不同的上游节点和真实公网出口。证据不足的端口须标为待确认或不可用，并暂停相关请求。

## F-01.b.1 · 已闭合

`rem-r4.md` 记录了旧密钥夹具触发的红态和内存候选。当前工作树中，`src/server/platform/accounts/login.js:219–226,241–244,257–262` 仍可返回有绑定 UID、Cookie 为 `null` 的凭据。实际改动 `src/server/platform/authorization.js:56–59` 通过 `portCredentials(port)` 读取一次凭据，仅在 Cookie 可读时返回 UID。组合根在 `src/server/main.js:292` 注入此函数。因此 `src/server/crawl/port-observer.js:257–265` 会排除 7912，保留 7911 来判定节点隔离。

独立红态回放只在夹具子进程装载基线提交中的 `authorization.js`（`git show e84470a7a728949754cddcb21720818f3e3348ec:src/server/platform/authorization.js`，由 Node `registerHooks` 在进程内供给）。旧密钥用例退出 1，唯一失败为原用例 `:260` 的查新断言，实得 `[0,1]`，预期 `[1,0]`。诊断输出为 `{"completed":0,"pending":1,"catalogRequests":0,"statuses":["pending","pending"]}`。

真实启动回归 `tests/integration/crawl/1098-catalog-start.test.mjs:250–263` 通过。夹具在 `:174–179` 断言 7912 的绑定保留，当前密钥读得 `{ accountUid: '777', cookies: null }`。两口节点别名相同，出口分别为 `8.8.8.8` 与 `1.1.1.1`，两个出口观测都为 `verified=1`。S04 结果来自实际的 `GET /api/dashboard/ports`。

| 独立回环启动样本 | 查新完成 / 待处理 | 目录请求 | S04 7911 / 7912 |
| --- | ---: | ---: | --- |
| 7912 保留绑定，旧密钥凭据不可读 | 1 / 0 | 2 | `running / pending` |
| 两口的凭据均可读，共享上游节点 | 0 / 1 | 0 | `pending / pending` |
| 7912 未绑定，无已验证出口 | 1 / 0 | 2 | `running / pending` |
| 7912 未绑定，有已验证出口 | 1 / 0 | 2 | `running / pending` |
| 7911 的节点仅在订阅集中可见 | 1 / 0 | 2 | `running / pending` |

资格器经 `src/server/main.js:161` 和 `src/server/platform/port-qualification.js:99–115` 使用同一比较集合。复探后同节点时，`src/server/crawl/port-observer.js:243–245` 使用同一集合撤销已授资格。S04 从 `port-observer.js:283,309–312` 读取同一比较口径，同时显示原始节点观测，状态经 `src/server/crawl/port-observer-query.js:197–198` 与 `src/server/crawl/routes.js:15–16` 输出。定向串测还覆盖已授资格口在出口冲突时拒绝接单、节点身份不可核验时暂停，以及实际接单使用对应端口的已验证凭据。

对资格撤销另做了内存 SQLite 探针。用实际账号仓储、凭据解密、授权函数、观察器和端口池，夹具注入两个不同公网出口和同一个节点。7911 预先授予资格，7912 初始为另一 UID 的旧密钥绑定。只复探 7912 时，`nodeRefs()` 为 `[7911]`，池仍分配 7911 并执行 1 次回调，S04 投影视图为 `unknown / pending`，两口的观测别名均保留。用当前密钥重写同一绑定后，只复探 7912 即得到 `[7911,7912]`，池返回 `no_eligible_port`，回调 0 次，视图为 `pending / pending`。探针退出 0。

## 最高要求复核

| 项目 | 本轮证据与判断 |
| --- | --- |
| 1 · 功能完整 | F-01.b.1 有独立红态回放只在夹具子进程装载基线提交中的 `authorization.js`（`git show e84470a7a728949754cddcb21720818f3e3348ec:src/server/platform/authorization.js`，由 Node `registerHooks` 在进程内供给）。旧密钥用例退出 1，唯一失败为原用例 `:260` 的查新断言，实得 `[0,1]`，预期 `[1,0]`。诊断输出为 `{"completed":0,"pending":1,"catalogRequests":0,"statuses":["pending","pending"]}`。

真实启动回归和资格撤销探针。7912 凭据不可读时，7911 的查新和 S04 状态恢复正确。两口凭据可读时，共享节点仍暂停请求。 |
| 2 · 模块化 | 域逻辑通过工厂公开函数和组合根注入，可脱离 UI 验证。授权的会话凭据解析、资格触发、绑定后取数入口与隔离 UID 读取均依赖授权职责。移除端口观测职责，观察器的观测记录、节点证据和观测视图同时失去来源。改动无 `extends`，新增变量仅在调用内。观察器、资格器、端口池的状态分别登记于 `port-observer.js:70`、`port-qualification.js:42`、`port-pool.js:56`。两目录代码超限数均为 0。 |
| 3 · 禁止补丁套补丁 | 改动落在现有授权读取边界，解密由现有账号模块负责，比较范围由 `comparableNodeRefs` 决定，三处消费者复用 `nodeIsolationOf`。 |
| 4 · 禁止给不存在的东西加判定、校验 | Cookie 条件覆盖真实可达的解密失败分支。变更的 `isolationAccountUid` 由组合根注入，生产消费者见 `port-observer.js:259,294`。 |
| 5 · 必须留下良好的修改空间 | 凭据和 UID 由同一次读取提供。参与口规则收敛在授权读取和观察器的成员筛选，资格、撤销及 S04 共用该比较口径。 |

按 `tools/export-contract.mjs --seqs 239` 内存采集归属数据，结果为 `modules=477`、`state=28`、`seqMissing=[239]`。用例标题以 `239` 开头，承载文件沿用 `1098-catalog-start.test.mjs`，文件名前缀索引缺项沿用 r4 的观察登记。功能证据以本报告列出的用例、行号和实际输出核查。

## 门禁

Node `v24.21.0`，测试设置 `R275_CLASH_RUNTIME_FILE=NUL`。真实启动夹具单独注入回环控制器、夹具凭据及临时 SQLite。

| 命令 | 独立实测 |
| --- | --- |
| 定向串测，命令见下 | `59 tests / 58 pass / 0 fail / 1 skipped`，退出 0。跳过项为本环境无法构造的既有监听失败用例。 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `2693 tests / 2692 pass / 0 fail / 1 skipped`，`NODE_EXIT=0`，耗时 563.49 秒。跳过项与定向串测相同。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，按提交钩子代码后缀核对 `Length -gt 20000` | `src` 481 个代码文件，最大 19,957 B，`CODE_COUNT=0`。`tests` 938 个代码文件，最大 19,926 B，`CODE_COUNT=0`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`zip_compared=true`，退出 0。 |

```powershell
$env:R275_CLASH_RUNTIME_FILE = 'NUL'
node --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/crawl/port-observer.test.js tests/integration/crawl/dashboard-routes.test.js tests/integration/platform/1098-port-credentials.test.mjs tests/unit/crawl/port-observer.test.js tests/unit/crawl/port-observer-query.test.js tests/unit/platform/port-qualification.test.js
```

全量串测后再次核对文件体积，`src FILES=481 CODE_COUNT=0 MAX_BYTES=19957`，`tests FILES=938 CODE_COUNT=0 MAX_BYTES=19926`。HEAD 和审核范围内 9 个源码、用例文件的 SHA-256 与开跑前一致。

## 裁决

F-01.b.1 已闭合，五项最高要求在本轮范围内均通过。定向及全量测试均为 0 fail，代码体积门禁、四支校验器及需求包核查均通过。既有监听失败用例按环境条件跳过 1 项。

CLOSING20_AUDIT_R5: PASS
