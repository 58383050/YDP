**整改完成**
- 同步 seq 92 / 821 账目锚点：`artifacts/B02/fill.json:74,76,404,406`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv:93`。
- 用 `node tools/export-batch-table.mjs B02` 再生 `artifacts/B02/rule-table.md:21,64`，与 `fill.json` 一致。
- 新锚点按实际代码落位：`src/server/download/transfer.js:99-150`（429 结算与回传在 `:137-143`）、`src/server/cover/fetcher.js:33-78`（回传在 `:69-78`）。
- 补入 r9 回归证据：`tests/integration/closing29/1098-f04-exhaustion-gate.test.mjs:38,230`。

**门禁**
- 定向四文件：`13 pass / 0 fail`。
- 全量：`2917 tests / 2916 pass / 0 fail / 1 skipped`，exit 0。
- 体积：`1504` 件，`CODE_COUNT=0`，最大 `19926 B`。
- `verify-batch-plan`、`verify-schedule`、`verify-batch-table B02`、`verify-readers` 全 PASS。
- 需求包核查 `PASS_PACKAGE_CHECKS_ONLY`（G=536 / nonG=572 / old_implementation_payloads=0）。
- 首轮全量有 2 个 restore 域抖动失败，单跑均通过，第二轮无干扰全量 0 fail；已如实记入报告。

报告已写入 `artifacts/closing-29/rem-r10.md`，末尾含五项逐条表态；未提交 git。