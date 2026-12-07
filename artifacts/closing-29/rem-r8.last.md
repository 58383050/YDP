**整改结果**
F-04 已按熔断重设计闭合：原口约束从调度器下沉到共享池授槽判定。重试入池时携带 `gatePort`，池在 `gateOpen` 中读取该口最新 `cooldownUntil`；冷却未到期前不向任何端口授槽，到期后才重新仲裁。

- 池：`src/server/platform/port-pool.js:357`、`:256`、`:277`、`:363`
- 封面链：`src/server/cover/fetcher.js:33`、`src/server/cover/generator.js:194`
- 下载链：`src/server/download/transfer.js:99`、`src/server/download/runner.js:42`、`src/server/download/worker.js:22`

**红→绿证据**
- 新增 `tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs:203,207`，覆盖“封面先 429 / 原图先 429”两种次序：6 秒入池、7 秒另一条 429 把 7911 延长到 67000、释放 7912 槽位后仍不得重发，67000 才允许。
- 红态（临时禁用闸门复现）：`2 tests / 0 pass / 2 fail`，两条均 `3 !== 2`（`artifacts/closing-29/rem-r8-red.log`）。
- 绿态：该文件 `2/2 pass`；定向 5 文件 `19/19 pass`；池级闸门用例 `1098-f04-cooldown-authority.test.mjs:97` 通过。

**门禁**
- 全量 `node --test --test-concurrency=1`：**2915 tests / 2914 pass / 0 fail / 1 skipped**（唯一跳过为既有 `port-qualification.test.js:204` 夹具）。
- `CODE_COUNT=0`，最大文件 19,926 B；`port-pool.js` 19,517 B。
- `verify-batch-plan`、`verify-schedule`、`verify-batch-table B02`、`verify-readers` 全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` 通过。

报告已写入 `artifacts/closing-29/rem-r8.md`，含逐 seq 对照与最高要求 2—5 的逐条表态。未提交 git。