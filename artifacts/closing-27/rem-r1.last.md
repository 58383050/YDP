整改完成，`F-01`、`F-02`、`F-03` 已落地并有红→绿证据，报告写入 `artifacts/closing-27/rem-r1.md`。

**改动**
- `F-01`：`src/server/crawl/engine.js:217` 新增唯一发布闸门，`promoteArtist` 与 `settlePublishing` 在 `isImportPending()` 时不再写发布集合、入流、结算或关轮；覆盖启动补发、任务收尾、封面回执三条路径。
- `F-02`：`src/server/crawl/repository.js:81` 新增 `artistScanComplete`，`listSettledArtistIds` 同口径；启动登记新建的 `queued` 任务不再撤销已完成画师的发布资格，进行中/让位/待重试仍阻断。
- `F-03`：`src/server/crawl/repository.js:16` 单一声明 `UNSETTLED_TASK_STATES`，三处判定统一引用；画师发布判定由同一数组派生，四态字面量只出现一次。

**红→绿**
- 新增 `784 import pending pauses publication...`（`tests/unit/import/784-pending-admission.test.js:61`）：修复前 `1 !== 0`，修复后通过。
- 新增 `1098 startup registration does not re-block...`（`tests/integration/crawl/1098-per-artist-publish.test.mjs:86`）：修复前 `actual []`，修复后通过。
- 真实库快照复跑：`hongVisible` 在 upstream `ok`/`fails` 两种情况下均为 `20`（修复前 `fails` 为 `0`）。

**门禁**
- 全量 `node --test --test-concurrency=1`：`2764 tests / 2763 pass / 0 fail / 1 skipped`。
- `CODE_COUNT=0`（`engine.js=19911 B`、`repository.js=18692 B`）。
- 四支校验器与需求包核查全 PASS。
- 未提交 git。