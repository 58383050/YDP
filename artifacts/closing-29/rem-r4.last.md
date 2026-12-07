CLOSING-29 整改 r4 已完成，报告写入 `artifacts/closing-29/rem-r4.md`，未提交 git。

**六项闭合**
- F-01：实例验收原图阶段改走 `downloadPlanOf` 正式命名/准入链，并提交暂存文件验证非空；无法被正式链命名的来源验收失败。
- F-02：新增 `refresh.resumePending()`，重登成功先完成端口资格登记再消费待核验事实。
- F-03：`queuePosition` 与仲裁共用 `rankOf`；详情读面 `running` 不再计入准入等待，`waiting` 如实计数。
- F-04：`markRateLimited` 成为唯一冷却写入点且只延长；一次性定时器在冷却到期唤醒仲裁；删除 `action`、`task.port` 等无读点字段。
- F-06：本地/远端共用 `integrityOf`；启动盘点清理 `.part` 与孤立 `.bin`；删除 `cache.js` 的 `totalBytes`。
- F-07：授权键与凭据只在 `authorizationAtBoundary` 成形一次；空作用域不读会话、不占端口、不出网。

**证据与门禁**
- 红态：`rem-r4-red.log`，14 tests / 2 pass / 12 fail；绿态：`rem-r4-targeted-green.log`，14/14 pass。
- 全量 `node --test --test-concurrency=1`：2897 tests / 2896 pass / **0 fail** / 1 skipped。
- 体积：`SCANNED=1496 CODE_COUNT=0 MAX=19977 src/server/platform/port-pool.js`。
- 四校验器全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- `fill.json`、`rule-table.md` 与验收矩阵 G-CAND-94/96/98/100/101/105/106/107/108/109/110 已同步到当前锚点。

注意：`port-pool.js` 距 20 KB 上限仅 23 B，后续新增逻辑需先按功能边界拆分。