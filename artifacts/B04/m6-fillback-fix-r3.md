# B04 M6 回填 · 整改 r3（闭环 二审 r2 `FB-B03`／`I1-B01`）

判据源：`artifacts/B04/m6-fillback-second-review-r2.md`（11648 B，末行 `SECOND_REVIEW: FAIL/2`）。`FB-B01`／`FB-B02` 本轮已判 PASS；C6／I3／I4 PASS。两条阻断如下。

## 1 `I1-B01` 整改清单漏报行段 → 补全申报

二审事实：`m6-fillback-fix-r2.md:37` 的 I1 清单只列 §3／§4／§8／末行，而本轮相对 r1 实际还改了 `m6-fillback.md:16`（§2 数据源计数）与 `:59`／`:65`（§6 gate 表与留痕段）。原因：那三处是**一审 r3 FAIL 之后**才改的（一审 r3 只报「三处旧数字」），而 fix-r2 报告成文在前，未回填。一审 r4 的披露不能替代整改自报清单——这条成立。

处置：本节即**相对 r1 的全量申报**（不是相对 r2），逐处列出，含 r2 已列与 r3 后补：

| # | 文件 | 位置 | 改动 | 引入轮次 |
|---:|---|---|---|---|
| 1 | `artifacts/B04/fill.json` | seq 314 | `status` `已实现 → 未实现`；`ev` 前置改判段 | r2 |
| 2 | `artifacts/B04/fill.json` | seq 629 | 同上 | r2 |
| 3 | `artifacts/B04/m6-sweep.md` | 末尾新增 `## 改判（二审 r1 FB-B01／FB-B02）` | 两行改判表＋说明段 | r2 |
| 4 | `artifacts/B04/m6-fillback.md` | `:16`（§2 表） | sweep 计数改为「原建议 34/50/4；改判后 32/50/6」 | r3 |
| 5 | `artifacts/B04/m6-fillback.md` | `:25`（§3 代码块） | `261/50/4 → 259/50/6` | r2 |
| 6 | `artifacts/B04/m6-fillback.md` | `:31`／`:33`（§3 表） | 「已实现 261（含本批 34）」→「259（含本批 32）」；「未实现 4」→「6」 | r2 |
| 7 | `artifacts/B04/m6-fillback.md` | `:37`（§4 标题） | 「四条未实现」→「六条未实现」 | r2 |
| 8 | `artifacts/B04/m6-fillback.md` | §4 表末 | 增 314、629 两行去向 | r2 |
| 9 | `artifacts/B04/m6-fillback.md` | `:59`（§6 表） | `verify-batch-table` 统计 `261/50/4 → 259/50/6` | r3 |
| 10 | `artifacts/B04/m6-fillback.md` | `:65`（§6 留痕段） | `BEFORE=AFTER=7efd8235…` → `89615673…`；补「本文件唯一口径 259/50/6」 | r3 |
| 11 | `artifacts/B04/m6-fillback.md` | 末尾 | 新增 §8 整改 r2 段；末行 `FILLBACK` 数字同步 | r2 |
| 12 | `artifacts/B04/rule-table.md` | 全文 | 由裸 CLI 重生成（派生账目） | r2 |
| 13 | `artifacts/B04/evidence/m6-fillback-gate.txt` | 全文 | 重生成（四校验器／幂等／候选／体积） | r2 |

未改：`src/`、`tests/`、`ledger/SCHEDULE.md`、`AGENTS.md`、`PLAYBOOK.md`；未 `git add/commit/tag`。

## 2 `FB-B03` 裸 CLI 未执行 → 换可写沙箱重跑

二审 r2 在 `sandbox_mode=read-only` 下跑 `node tools/export-batch-table.mjs B04` 得 `EPERM`，属沙箱限制而非幂等不成立。**本轮把你这条会话切到 `sandbox_mode=workspace-write`**，使该 CLI 能真写盘；约束见下：

- **唯一允许写**：`artifacts/B04/rule-table.md`（由该 CLI 生成）。
- 其余 6 个受审对象＋候选 `src`/`tests` 在开工、收工两次取 SHA-256，**必须逐字节相同**；任一不等 → 本轮作废并计 FAIL。
- 该 CLI 只跑两次，命令与顺序固定：`node tools/export-batch-table.mjs B04` → 取 `EXIT` 与 `rule-table.md` SHA-256 → 再跑一次 → 再取。期望 `EXIT=0`／`EXIT=0`，两次 SHA 均 `89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB`、`948027 B`。
- 除该 CLI 外不得再写任何文件（含 `D:/tmp/` 之外）。

## 3 本轮不重判

`FB-B01`／`FB-B02`、C1—C7（含 C6 守恒）、I2（除归并到 `FB-B03` 的部分）、I3、I4、五项——r2 已判，本轮写 `沿用 r2 结论` 一行即可；只有当 §1 的申报表与实物不符、或 §2 的写入越界时，才升级为新的 E 编号。

## 4 五项条文（本轮改法为何不违反）

1. **功能完整**：不改任何 seq 终态，只补文档申报与重生成派生件；账目仍 `259/50/6`。
2. **模块化**：零代码、零新增层级。
3. **禁止补丁套补丁**：不新增第二套判定；申报表落在既有整改报告体系内，不另开机制。
4. **禁止给不存在的东西加判定**：不补任何未发生的证据；`FB-B03` 靠实跑取得，不靠声明。
5. **必须留下良好的修改空间**：同一事实单点表示——申报表只此一处，其余文档引用它。

FIX: 2/2
