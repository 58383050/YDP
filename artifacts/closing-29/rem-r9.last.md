Done. Here's the summary.

**F-04 修复**
- `src/server/download/transfer.js:113-121`：带原口闸门（`options.gatePort`）的 `acquire` 遇到 `hasEligible=false` 时，错误现在携带 `retryPort`。下一轮仍以 `gatePort=7911` 入池，`runner.js:33-39` 的 `cooldownRemaining` 重查把排期落到 67 s，不再 10 s 从 7912 重发。
- `src/server/cover/fetcher.js:49-59`：r8 点名的同类路径（封面）按同一契约补齐 `retryPort` 回传。
- `src/server/platform/port-pool.js:355-361`：删除 `gateOpen` 中不可达的 `s == null`（`gatePort` 只来自 `makeGrant`，状态必在 `ports`）。

**回归证据**
- 新用例 `tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs:38`：红态实测 `[7911, 7912]`（`rem-r9-red.log`），绿态全程 `[7911, 7911]`，67 s 才重发并落盘。
- 封面用例 `:230`：内存移除 `retryPort` 回传后红（`undefined !== 7911`，`rem-r9-red-cover.log`），修复后绿。
- 定向 30/30 pass；166 文件扩大定向 448 tests / 447 pass / 0 fail / 1 已知跳过。

**门禁**
- 全量 `node --test --test-concurrency=1`：2917 tests / 2916 pass / **0 fail** / 1 skipped（`rem-r9-full.log`）。
- `CODE_COUNT=0`（1504 件，最大 19 926 B）；四支校验器全 PASS；需求包核查 PASS；`diff --check` exit 0。

**报告与边界**
- `artifacts/closing-29/rem-r9.md` 已写入，含五项逐条表态；未提交 git。
- r8 复现脚本尾部以“10 s 落盘”为前提，修复后该时刻本就不该落盘，脚本会等待到超时，故未作为回归（临时副本已删）。
- 观察到一次与本改动无调用关系的既有 flake：`tests/integration/restore/809-restore-composite-download.test.js`（`database is not open`），随后 restore 目录 21 次运行仅复现 1 次，最终全量 0 fail；未修改。