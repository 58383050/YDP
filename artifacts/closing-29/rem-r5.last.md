整改 r5 完成。五项阻断均已闭合，红→绿与全量门禁全部通过。

**修复与证据**
- `F-01` 验收与正式链共用同一 URL 事实：`src/server/platform/adapters/registry.js:163,182` 直接消费适配器 `fileUrl`，经 `downloadPlanOf` 单一准入与真实传输链；删除 `invalidPost` 后的不可达 `if (!work)` 复检。回归 `1098-f01-...:131,166`。
- `F-02` 在途核验期间重新获准不丢恢复事件：`src/server/platform/refresh.js:264-279` 先记 `resumeRequested`，`refresh.js:203` 收口后消费。真实端口池回归 `1098-f02-...:53`，事件次序回归 `:124`。
- `F-03` 排位与仲裁共用同一候选关系：`port-pool.js:274-301`（`competingPorts`＋`queuePosition`），`detail-queue.js:135-175` 投影。回归 `1098-f03-...:20,43,70`。
- `F-04` 限流头单一权威：`port-pool.js:198` 复用 `failure.parseRetryAfterMs`；导出面移除 `markRateLimited`（`port-pool.js:457-460`）。回归 `1098-f04-...:16,31,65,70`。
- `F-06` 持久缓存配对区分提交：`cache-store.js:15-19` 字节名含内容摘要，`65-87` 以元数据改名作提交点，`98-141` 盘点清孤儿。回归 `1098-f06-...:70,117`（含子进程退出 79 夹具）。

**门禁**
- 红态 `rem-r5-red.log`：21 tests / 10 pass / **11 fail**（临时回退五项修复后复原，SHA-256 校验一致）。
- 绿态 `rem-r5-targeted-green.log`：23/23 pass。
- 全量 `rem-r5-full.log`：2906 tests / 2905 pass / **0 fail** / 1 skipped。
- 体积 `CODE_COUNT=0`（MAX=19942 B）；四支校验器全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`；`diff --check` exit 0。

**账目**：`fill.json`、`rule-table.md`、验收矩阵 L89/L91/L93/L94/L95/L104/L105 已同步当前锚点与用例，两载体逐列比对 `MISMATCH=0`。报告见 `artifacts/closing-29/rem-r5.md`；未提交 git。