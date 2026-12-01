# B12 M2 收口登记（四条阻断）

## 结论

**`M2_R22_SECOND: PASS`，`closed=4/4 fail=0 warn=3`**（`artifacts/B12/review/m2-r22-second.md`）。

| seq | 规则 | 终态 | 核心证据 |
|---|---|---|---|
| 832 | PF-004 | 闭合 | 场景矩阵 27 格（`artifacts/B12/m2-832-matrix.md`）逐格对应用例；操作日志 + 单一 `undoOperations` 回滚，不按名字重规划；库/图库/包根三者一致 |
| 833 | PF-005 | 闭合 | `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:79,217,246` |
| 884 | PF-056 | 闭合 | `884-corrupt-cover-rebuilds.test.mjs:121`、`884-import-hit.test.mjs:109-115` |
| 907 | PF-079 | 闭合 | `907-restart-force.test.mjs`（两进程真实 SQLite）、`907-ui-redownload-entry.test.mjs`、迁移 034 |
| 945 | PF-117 | 闭合 | `945-real-panel`、`945-review-pending-disabled`、`945-inflight-archive-confirm(-two-accounts)`、`945-bulk-deferred-health-write` |

## 链路

r5（初判 4 条）→ r5b/r5c（907 迁移扩范围获批 + 技术出口）→ r6（生产重试）→ r7（回滚路径/死面/复查入口）→ r8（包根移动集）→ r9（清理实参/空目录）→ r10（包根目标目录事实）→ r11（多层清理/同本地名）→ r12（不可达守卫）→ r13（兜底/确认归档/跨域写入）→ **矩阵重设计**（`m2-832-matrix.md` 27 格）→ r14（noop 语义/死面）→ r15（mkdir 侧 noop）→ r16（中断，防循环终止）→ r17（六条收尾）→ r18（批量逐账号）→ r19（不可达分支）→ r20（批量写回时点）→ r21（同类扫净）→ r22（`archiveConfirmedSince` 整簇）→ **二审 PASS**。

## 熔断记录（REVIEW.md §4.1）

832 在 r5—r13 连续 8 轮 FAIL 后由用户裁定走熔断重设计：先出 27 格场景矩阵、统一操作日志模型，再实现。重设计后剩余问题均为边界与死面，r14—r22 逐条收敛。

## 账目

`node tools/export-batch-table.mjs B12` 再生后 `verify-batch-table.mjs B12`：**162 条 / 已实现 153 / 待依赖 3 / 未实现 6**。

- 待依赖 3：830、842、958 → `@B02`
- 未实现 6：960（DEBT-06 缺 G 缺席守卫）、835（DEBT-07 八种输入）、920（DEBT-08 底部提示条）、857（DEBT-09 暂缓守卫）、946（DEBT-10 状态机）、画师存在性（DEBT-11）

## 观察项（WARNING，不阻断）

r22 二审三条 WARNING 见报告 §WARNING；r21/r20 的同类死面已在 r21—r22 扫净。

## 未做（明确排除）

R-08 的「启动时后台反查 + 自动改名」不属本 M：它依赖 832 的批改名链已稳（本轮完成），但入口与反查链另立施工单。
