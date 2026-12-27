# Git 清账剩余历史证据处置（Group）

> 状态：输入 `860/860` 已逐条处置并由独立复验器核对。普通历史证据归档 `666`、私有历史内容同卷移动 `165`、活跃引用保留 `29`；错误 `0`、阻塞 `0`、策略拒绝 `0`。未运行测试、构建、服务、浏览器或实机验收，未派子代理，未暂存、提交或推送。执行日期：`2026-12-19`（Asia/Shanghai）。
> 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-git-remaining-history-evidence.md`（`BATCH=B03`）。
> 报告：`artifacts/B03/circle-y123-20261218/report-group-git-remaining-history-evidence.md`。
> 证据：`artifacts/B03/circle-y123-20261218/git-remaining-history-evidence/`。

## 1. 结论

| 项目 | 实测 |
|---|---:|
| 输入 `Stage=历史证据` 文件 | 860 |
| 输入唯一路径 | 860 / 860 |
| 输入字节 | 134,351,589 |
| 普通历史非活动证据归档 | 666 文件 / 38,934,854 字节 |
| 私有历史内容本地移动 | 165 文件 / 94,091,228 字节 |
| 活跃引用保留 | 29 文件 / 1,325,507 字节 |
| 处置失败 / 规划错误 | 0 / 0 |
| 目标碰撞 | 0 |
| 进程引用命中 | 0 |
| 源仍存在（已移动项） | 0 |
| 归档 SHA-256 匹配 | 666 / 666 |
| 私有目标 ACL 匹配 | 165 / 165 |
| 私有内容读取 / 哈希 | 0 / 0 |
| 保留文件 SHA-256 复核 | 29 / 29 |
| 重解析点问题 | 0 |
| 手工删除移交项 | 0 |

`860` 条在计划时全部是未跟踪普通文件，路径唯一，没有已跟踪项。分类结果严格为：

- `ARCHIVE_HISTORY=666`：历史用途已结束、未被当前控制面直接引用、未命中进程或私有内容规则，移动到 `D:\r275-history-archive-20261219` 的原仓库相对路径。
- `MOVE_PRIVATE=165`：本地历史截图、端口 E2E 私有状态或错误上下文，按保守私有规则移动到 `D:\r275-private-history-20261219` 的原仓库相对路径；未读取、未哈希文件内容。
- `RETAIN_ACTIVE_REFERENCE=29`：仍被当前 `AGENTS.md`、维护台账、交接、第二阶段/后续阶段基准或活跃报告直接引用，保持原位。

本报告只证明历史文件处置、目标完整性、哈希/ACL/路径后验和 Git 状态分类，不证明任何产品需求、阶段或验收矩阵 PASS。

## 2. 输入与分类边界

- 输入固定为 `artifacts/B03/circle-y123-20261218/git-private-local-retention/remaining-git-obligations.csv` 中 `Stage -eq '历史证据'` 的 `860` 行；全表 `1,517` 行、路径唯一，历史分类内重复路径为 `0`、已跟踪项为 `0`、`ThisRoundEvidence=True` 为 `0`。
- 分类前逐条核对仓库相对路径规范化、绝对路径位于仓库根内、源文件存在、非目录、非重解析点、祖先目录非重解析点、Git 状态为 `??`、未被 Git 跟踪。
- 活跃引用扫描覆盖当前 `AGENTS.md`、维护台账、`HANDOFF-current-20261218.md`、第二阶段/后续阶段报告和当前任务证据目录；排除本单及 Git 清账前序证据目录，避免把工具自身输出当作业务引用。
- 扫描记录 `36` 条精确引用，命中 `25` 个候选路径。`29` 个文件按活跃引用映射保留；其中 `28` 个位于 `artifacts/B05/live-7562eb7-20261217-234019/`，另 `1` 个为 `cross-day-live-review/report-review.md`。
- `tests/e2e/settings/532-display-prefs.spec.js:71,98,109,118,129` 引用 `artifacts/closing-final/astra-1345-ui/` 的 5 个 PNG 仅作为 `page.screenshot({ path: ... })` 输出目标，不是测试启动时读取的依赖，因此按历史非活动证据归档，并在 `active-reference-hits.csv` 保留映射。
- 所有候选和动作只来自上述历史快照；没有把产品、测试、配置、生产数据、共享 `dist`、验收矩阵候选、当前/后续阶段报告、台账、`NUL` 或快捷方式纳入移动范围。

### 2.1 私有分类

| 类别 | 文件 | 字节 |
|---|---:|---:|
| `PORT_E2E_PRIVATE_STATE`（DB/WAL/SHM/备份/账号或站点运行状态） | 28 | 58,660,544 |
| `ACCOUNT_UI_IMAGE` | 91 | 4,487,517 |
| `ACCOUNT_UI_ERROR_CONTEXT` | 9 | 60,622 |
| `B05_LIVE_UI_SCREENSHOT` | 32 | 28,680,251 |
| `B05_DESKTOP_SCREENSHOT` | 3 | 1,933,555 |
| `B05_USER_SCREENSHOT` | 2 | 268,739 |
| **合计** | **165** | **94,091,228** |

私有动作只使用路径、扩展名、元数据、ACL 和分类规则；不打开或解析文件内容，不计算内容哈希，不复制、上传或写入 Git。

## 3. 执行与异常

首次 Execute 在逐级创建目标目录时触发 PowerShell 脚本错误：`New-Item -ItemType Directory -LiteralPath` 不支持 `-LiteralPath`。这不是 ACL、策略、路径权限或私有文件拒绝；错误前已经发生的普通归档和私有移动，随后由修正后的续跑按“源不存在 + 目标路径/元数据/ACL 精确匹配（普通证据另核 SHA-256）”识别为 `ALREADY_*`。

续跑把目录创建改为 `[IO.Directory]::CreateDirectory(...)`，保留同一份计划文件并逐条重新核对。最终结果中：

- `ALREADY_ARCHIVED_HASH_VERIFIED=131`，`ARCHIVED_HASH_VERIFIED=535`，合计 `666`。
- `ALREADY_MOVED_PRIVATE_NO_HASH=5`，`MOVED_PRIVATE_NO_HASH=160`，合计 `165`。
- `RETAINED_VERIFIED=29`。
- `ERRORS=0`。

未通过绕过策略、递归扫除、跨 shell 删除或忽略规则掩盖来处理异常。

## 4. 移动后独立复验

`verify-results.ps1` 重新读取 `860` 条计划，不依赖执行脚本的自报成功。实际输出：

```text
CHECKS=860
CHECK_ERRORS=0
ARCHIVE_HASH_MATCH=666/666
PRIVATE_ACL_MATCH=165/165
PRIVATE_HASH_READ=0
RETAINED_HASH_MATCH=29/29
MOVED_SOURCE_PRESENT=0
REPARSE_ISSUES=0
CURRENT_GIT_STATUS_ENTRIES=743
```

- 普通归档逐条核对源不存在、目标普通文件存在、字节与最后写入时间一致、目标路径后缀保持原仓库相对路径、SHA-256 等于计划值。
- 私有移动逐条核对源不存在、目标普通文件存在、字节与最后写入时间一致、目标 ACL 等于源 ACL；没有读取或哈希目标文件。
- 保留项逐条核对源仍存在、普通文件、SHA-256 与计划值一致。
- 历史归档根 `D:\r275-history-archive-20261219` 与私有根 `D:\r275-private-history-20261219` 都存在、是目录、不是重解析点；私有根为保护继承 ACL，只授予当前用户、`SYSTEM`、`BUILTIN\Administrators` 完全控制。
- `D:\r275-manual-delete-20261219` 未创建，因为没有策略拒绝或需集中交给用户删除的确定项。

### 4.1 中间 JSON 计数字段说明

`post-move-verification.json` 为保留原始执行记录未作修改，其中 `PrivateContentReadCount=165` 和 `PrivateContentHashCount=165` 是字段命名歧义：实际筛选条件分别是 `ContentRead=No` 和 `ContentHash=NOT_COMPUTED_PRIVATE`，即“有 165 条未读取/未哈希”，不是“读取/哈希了 165 条”。

同一记录的 `move-results.csv` 显示私有行 `ContentRead=No=165`、`ContentHash=NOT_COMPUTED_PRIVATE=165`、`ContentHashOther=0`、`TargetSHA256` 为空 `165`；独立复验器给出 `PRIVATE_HASH_READ=0`。机器可读说明见 `counter-semantics-clarification.json`。

## 5. 重复与可再生产物

非私有候选中有 `59` 个 SHA-256 重复组、涉及 `250` 个文件；若每组只保留一份，理论可减少 `7,817,641` 字节。本轮没有删除任何重复文件：

- 相同字节可能属于不同名称、不同步骤、不同报告引用的独立证据快照，路径本身承载证据语义。
- 原授权允许归档重复项，但没有要求在不影响可复核性的前提下删除；保留原相对路径比压缩副本更安全。
- 没有证明为纯可再生产物的条目被单独删除；因此没有产生 `MANUAL_DELETE` 或额外清理目录。

完整重复映射见 `exact-content-duplicate-groups.csv`，所有重复项仍按原动作归档或移动。

## 6. Git 状态与剩余路径

执行前分类快照为 `1,558` 条（`113` 已跟踪修改、`1,445` 未跟踪）；执行后快照为 `743` 条（`113` 已跟踪修改、`630` 未跟踪）。直接原因是 `860` 条候选中 `831` 条源路径移出工作树，`29` 条按活跃引用保留；同期本单证据文件和并行任务会新增状态条目，因此 `1,558 - 831` 不等于简单的最终条目数。

执行后的阶段分类快照：

| 阶段/归属 | 条目 |
|---|---:|
| 历史证据（仅本轮保留的 29 条） | 29 |
| Git 清账前序证据 | 122 |
| Git 清账本轮证据 | 15 |
| 验收矩阵 | 51 |
| 流程/规范 | 21 |
| P2 | 358 |
| P2/P5/P6 | 1 |
| P2/P6 | 15 |
| P3 | 39 |
| P3-P6 | 5 |
| P3/P5 | 1 |
| P3/P6 | 3 |
| P4 | 9 |
| P5 | 13 |
| P6 | 17 |
| 安全边界 | 1 |
| 用户入口 | 1 |
| 新增/并行未归类 | 42 |
| **合计** | **743** |

最终落盘后的实际 Git 状态快照为 `779` 条（`113` 已跟踪修改、`666` 未跟踪）：历史证据 `29`、Git 清账本轮证据 `28`、新增/并行未归类 `66`，其余按既有阶段保留；`MOVED_SOURCE_STILL_PRESENT=0`、`RETAINED_SOURCE_MISSING=0`。时点为 `2026-12-19T11:59:16.2024074Z`，HEAD `d3ab260e4c280d7ecee1f7d53bf66c84c2ed1992`。逐路径见 `final-status-entries.csv`、`final-status-stage-summary.csv` 和 `final-status-summary.json`；它们是快照，不是提交或暂存。报告写作期间并行任务会使总数继续动态变化，不把该 779 条快照冒充为源移动结果或 Git 已干净。

### 6.1 保留的 29 个活跃引用

| 路径 | 保留依据 |
|---|---|
| `artifacts/B05/live-7562eb7-20261217-234019/HANDOFF-current-20261218.md` | 当前 `AGENTS.md` 直接入口 |
| `artifacts/B05/live-7562eb7-20261217-234019/T0-ready.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T0.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T5-summary.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T5.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T10-summary.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T10.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T15-summary.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/T15.json` | 第六阶段性能基线目录引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/cross-day-live-review/report-review.md` | 当前台账、交接和第六阶段基线共同引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/dispatch-all-gate-failures-triage.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-cross-day-startup.md` | 交接和第五阶段报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-fast-start-r3.md` | 当前用户裁决报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-fast-start.md` | 当前用户裁决报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-general-circle-continuation.md` | 交接和第二阶段派单/盘点引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-general-circle-identity.md` | 交接和第二阶段派单/盘点引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-astra-shortcut.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-circle-and-download-grill.md` | 交接和第二阶段引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-circle-attribution-and-badge.md` | 交接和第二阶段引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-delta.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-download-stop-and-resolution-chain.md` | 交接、第五阶段和派单引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-group-cross-day-acceptance.md` | 交接和第五阶段报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-group-general-circle-gate.md` | 当前绑定、第二阶段和用户裁决报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-group-real-db-measure.md` | 当前绑定和第三阶段调研引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-resolution-admission-options.md` | 当前台账、交接和用户裁决报告引用 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-review.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-shortcut-fast-readable-measure.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/report-shortcut-fast-readable.md` | 交接直接链接 |
| `artifacts/B05/live-7562eb7-20261217-234019/snapshot.ps1` | 第六阶段性能基线脚本引用 |

这 29 条不是“已清账”文件；它们是当前活跃引用，保持未跟踪原状，由主控在对应阶段结束时决定后续归档。

## 7. 五项最高要求核查（本单范围）

1. **功能完整**：`860/860` 条逐文件处置、路径、字节、结果、哈希/ACL/重解析点后验和剩余引用均有可运行脚本及 CSV/JSON 证据；没有把历史 PASS 当作产品通过，也没有把本单证据冒充验收矩阵。
2. **模块化**：未改产品模块、测试、配置、共享 `dist` 或矩阵；`run-remaining-history.ps1`、`verify-results.ps1` 仅为证据目录的一次性工具，没有产品导出面、运行消费者或模块级状态。
3. **禁止补丁套补丁**：只有一条处置规则源（历史候选 CSV + 明确的活跃/私有分类），没有复制副本、旁路迁移、兼容层或第二批补丁；每个源和目标路径唯一，未覆盖。
4. **禁止给不存在的东西加判定**：预检和后验只覆盖真实存在的 860 个普通文件、29 个活跃引用、两个目标根和实际 Git 状态；没有新增产品公开面、不可达分支或“以后可能”回退。
5. **必须留下良好的修改空间**：仓库内只新增本报告和证据目录文件，仓库外只创建/使用两个历史根；没有改动产品或并行任务，后续阶段可按原台账继续。

单文件限制：`run-remaining-history.ps1` 为 `46,237` 字节、`verify-results.ps1` 为 `11,700` 字节，均为 `.ps1` 证据脚本，不属于 `.git/hooks/pre-commit` 的 20KB 扩展集合；本单没有修改任何受该阈值约束的 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 文件。

## 8. 未执行与收口边界

- 未运行 `npm test`、Node 全量、Playwright、构建、服务、浏览器或实机验收；未启动或停止生产服务。
- 未派子代理，未暂存、提交或推送。
- 未移动、覆盖或删除产品、测试、配置、生产数据、共享 `dist`、`NUL`、快捷方式、当前/后续阶段报告、验收矩阵候选或维护台账。
- 未处理 `D:\r275-manual-delete-20261219`；没有策略拒绝项需要转交。
- 本单最终结论是历史证据处置完成，不是产品阶段验收或终局验收。

## 9. 证据索引

| 文件 | 用途 |
|---|---|
| `preflight-summary.json` | `860` 条计划、动作、字节、引用、重复、目标碰撞和错误汇总 |
| `file-disposition.csv` | `860` 条源/目标、分类、元数据、ACL、计划哈希和内容读取标记 |
| `move-results.csv` | `860` 条执行结果、源/目标后验、哈希/ACL/路径检查和错误 |
| `post-move-verification.json` | 执行脚本的原始汇总；私有计数字段语义见 `counter-semantics-clarification.json` |
| `counter-semantics-clarification.json` | 说明原始 JSON 两个歧义字段实际是“未读取/未哈希”计数 |
| `independent-reverification.csv` / `.json` | 独立复验器逐条结果及 `860/860` 汇总 |
| `active-reference-hits.csv` | 活跃引用扫描命中及逐路径映射 |
| `remaining-history-candidates.csv` | 实际保留的 29 条及原因 |
| `exact-content-duplicate-groups.csv` | `59` 组 / `250` 文件重复索引；未删除 |
| `candidate-reclassification.csv` | 候选处置结果的重新分类 |
| `before-status-entries.csv` / `execute-before-status-entries.csv` / `after-status-entries.csv` | 执行前、执行时和移动后的 Git 状态快照 |
| `current-status-reclassified.csv` / `current-status-stage-summary.csv` | 移动后的 `743` 条阶段归类和汇总 |
| `final-status-entries.csv` / `final-status-stage-summary.csv` / `final-status-summary.json` | 报告落盘后的实际 Git 状态快照 |
| `git-head.txt` / `git-branch.txt` / `execute-git-head.txt` | HEAD 与分支时点 |
| `process-reference-check.csv` | 进程命令行引用命中；本单为 0 |
| `run-remaining-history.ps1` / `verify-results.ps1` | 计划/执行与独立后验脚本，可重复审计 |
| `evidence-manifest.csv` | 本报告及证据文件的字节、时间和 SHA-256；清单自身不计入 |
