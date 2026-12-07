**整改结果**
F-04 已按根因修复：两条重试现在记住 429 的原获授口，并在真正重发前重查池内最新冷却期限；同口冷却被后到的 429 延长时继续等待，不再从另一合格口提前重发。

- 池新增只读查询 `cooldownRemaining`：`src/server/platform/port-pool.js:348`
- 封面回传原口并在调度前重查：`src/server/cover/fetcher.js:63`、`src/server/cover/generator.js:183`
- 原图回传原口并在重发前重查：`src/server/download/transfer.js:132`、`src/server/download/runner.js:29`
- 新增双路径回归：`tests/integration/closing29/1098-f04-late-429-recheck.test.mjs:183`（封面）、`:187`（正式原图）
- 报告：`artifacts/closing-29/rem-r7.md`

**红 → 绿**
- 红态：`2 tests / 0 pass / 2 fail`，两条均为 30 秒时点从 7912 发出第三个请求（`3 !== 2`）。
- 绿态：新用例 `2/2`；F-04 定向合计 `16/16`；162 文件消费方回归 `439 tests / 438 pass / 0 fail / 1 skipped`。

**门禁**
- 全量 `node --test --test-concurrency=1`：`2912 tests / 2911 pass / 0 fail / 1 skipped`，exit 0（跳过为既有 r5 B1 夹具）。
- 体积：`CODE_COUNT=0`，`MAX=19926`；`port-pool.js` 19,014 B。
- 四支校验器：`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B01/B02`、`PASS ZERO-READER keys=2053`。
- 需求包核查：`PASS_PACKAGE_CHECKS_ONLY`，G=536 / old_implementation_payloads=0。

**结构说明**
新增查询使 `port-pool.js` 一度达到 20,313 B；按功能边界把已单列的请求链执行器 `run()` 拆到 `src/server/platform/request-chain.js`，行为不变，未压缩或绕过阈值。

账目已同步：`artifacts/B02/fill.json` seq 821/92、再生的 `rule-table.md`、验收矩阵 G-CAND-98 行。未提交 git。