# B09 施工整改 r6（N3）

B09_REMEDIATION_R6: DONE 0 / PARTIAL 1

## 1. 现场核对（已读 5 件）

- `repository.js:16-19` `awaitingWork`：只认 `pending` 与 `failed(非 file_missing)`；`conflict`、`failed(file_missing)` 均判「无活」。
- `repository.js:112-115` `progressOf`：`canContinue = hasAwaitingWork`。
- `repository.js:56-61` `createBatch` 同根复用也吃同一判定。
- `advance-plan.js:13-17` `planQuery`：`conflict`→`skip`；`failed(file_missing)` 文件回来→`query`。
- `page-restore.js:1-4` 只按 `canContinue` 选批次，自身不另算——冲突点确在服务端单一值语义被复用成两件事。
- `advance.js:29-47`：`skip` 不计数，`missing` 写 failed(file_missing) 后 `continue`，故 `processed` 只统计真正问过的行。

### 1.1 需超五件读取（先登记）
1. `tests/unit/misc-search/**`、`tests/integration/misc-search/**`、`tests/unit/web/**` 中与本缺陷相关的既有用例（红态基线）。
2. `src/server/wiring/misc-search.js` 的装配面（确认 canContinue 消费方）。
3. `src/web/misc-search/MiscSearchPage.vue` 的恢复/继续按钮消费面。
4. G547 / G543 / G544 原件原文（判定口径依据）。
