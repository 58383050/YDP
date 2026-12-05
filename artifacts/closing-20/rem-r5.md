# CLOSING-20 整改 r5 · B02 / seq 1098

本轮按派单修复 F-01.b.1。r4 报告与启动回归用例将同一端口隔离场景标为 B04 / seq 239，本轮沿用已有用例与场景编号。

## 红态与落盘

`tests/integration/crawl/1098-catalog-start.test.mjs:250` 从真实应用入口启动回环夹具。7912 保留旧密钥写入的绑定，当前密钥读得账号 UID，Cookie 为 `null`。两口观测到同一节点、不同且已验证的出口。落盘前定向串测 6 项，5 通过、1 失败，退出 1。失败断言 `:260` 期望查新完成数与待确认数 `[1, 0]`，实得 `[0, 1]`，目录请求 0 次，S04 状态为 `pending/pending`。

`src/server/platform/authorization.js:56` 在 `isolationAccountUid(port)` 内读取一次 `login.portCredentials(port)`。Cookie 非空时返回绑定 UID，其余情况返回 `null`。现有组合根继续把该接口注入端口观察器。

## 门禁实测

Node `v24.21.0`，Node 测试设置 `R275_CLASH_RUNTIME_FILE=NUL`。启动集成用例使用回环夹具、临时 SQLite 与夹具凭据。

| 命令 | 结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/crawl/1098-catalog-start.test.mjs` | 6 项，6 通过、0 失败，退出 0。`previous-key credentials` 查新 `completed=1, pending=0`，目录请求 2 次，S04 `running/pending`。两口凭据均可读的同节点对照仍得 `completed=0, pending=1`，目录请求 0 次，S04 `pending/pending`。 |
| `node --test --test-concurrency=1` | `2693 tests / 2692 pass / 0 fail / 1 skipped`，`NODE_EXIT=0`，耗时 550.29 秒。跳过项为既有监听失败用例，当前环境无法构造其监听失败状态。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，按提交钩子代码后缀检查 `Length -gt 20000` | 全量串测后复核 `CODE_COUNT=0`。`src` 481 个代码文件，最大 19,957 B。`tests` 938 个代码文件，最大 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。对应 r4 审核所列批次。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`zip_compared=true`，退出 0。 |

全量串测前后 `authorization.js` 的 SHA-256 均为 `384bc6972275aaf69955ec3363bedfedc2ce209fb3db550606324c11f200badc`。本轮未提交 Git。

## 最高要求第 2—5 项自证

2. **模块化**。授权模块从注入的 `login.portCredentials` 接口取得凭据，只对观察器提供可参与隔离比较的账号 UID 或 `null`。改动归授权职责，既有接口方向与返回类型保持一致，新增变量只存在于函数调用内。真实启动集成验证不依赖浏览器界面。
3. **禁止补丁套补丁**。直接修正 `isolationAccountUid` 的返回条件，复用账号模块已有的凭据读取与解密结果。节点隔离沿现有观察器调用链执行。
4. **禁止给不存在的东西加判定、校验**。旧密钥夹具证明绑定仍在且 Cookie 为 `null` 是可达状态。Cookie 条件用于这条真实分支。既有节点比较和 S04 投影均消费该接口。
5. **必须留下良好的修改空间**。账号 UID 和 Cookie 来自同一次凭据读取。可参与隔离的授权条件集中在 `isolationAccountUid`，两个消费位置共享结果口径。
