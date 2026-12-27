# Git 清账并行：工具链独立复验与历史归档准备（Group 只读）

> 状态：独立复验完成；未暂存、提交、删除、移动、推送任何真实文件；未运行产品测试、生产构建或服务；未读取敏感浏览器/DB/凭据内容。报告时点：`2026-12-19T17:00:44+08:00`。
> 依据：`AGENTS.md` 五项最高要求、六阶段 Git 清账规则、本轮派单；`report-group-six-stage-git-cleanup-inventory.md`、`inventory.csv`、`coverage.json` 只作既有盘点入口，全部关键事实本轮重新实测。

## 1. 基线、范围与既有盘点复用

| 项 | 实测 |
|---|---|
| HEAD / 分支 | `7562eb7ad8bd2603e9f48775c1e3053e56bb06ea` / `main` |
| 暂存区 | 0 项 |
| 工作树（交付前快照；`git status --porcelain=v1 --untracked-files=all`） | 12,996 项 = 已跟踪修改 115 + 未跟踪 12,881；本单新增报告与 4 份证据共 5 项，交付后 13,001 项 |
| 既有盘点 | 12,921 路径 / 382 分组；`coverage.json` 覆盖 12,921/12,921 |
| 盘点入口 | `inventory.csv`（382 行）、`coverage.json`（12,921 条映射）仅作索引，本报告关键事实均重新实测 |

工作树较既有快照增长，源于并行任务与证据继续落盘；不改变既有覆盖关系，但主控执行提交、归档或删除前必须重新采样，不得直接复用本报告计数。

**边界**：本单只追加本报告与 `git-cleanup-tools-and-archive/` 证据；未改工具、代码、测试，未暂存或提交，未移动/删除历史文件。

## 2. 工具链独立复验

全部命令在仓库根执行，退出码以实际命令为准：

| 检查 | 命令/范围 | 退出 | 实际结果 | 证据 |
|---|---|---|---|---|
| 工具测试 | `node --test --test-concurrency=1` 覆盖 `tests/tools` 6 个测试文件（另含 1 个夹具） | 0 | 65 pass / 0 fail / 0 skipped / 0 todo | `tests-tools-run.txt` |
| 独立副本测试 | 仅复制下述 18 项到 `D:\tmp\r275-tools-commit-verify-20261219-1655` 后重跑 | 0 | 65 pass / 0 fail | `clean-copy-tests.txt` |
| gallery 运行依赖 | `npm run gallery:check` | 0 | `gallery-dl 1.32.22` | `gallery-check.txt` |
| 有效矩阵结构 | `node tools/verify-effective-acceptance.mjs --effective <候选> --coverage <候选>` | 0 | E0–E8 PASS；有效条款 2,309 / 覆盖 1,182 行 / 原始 1,120/1,120 / 历史 19/19 / 最新 43 行 | `matrix-validation.txt` |
| 排期叠加矩阵 | `node tools/verify-schedule.mjs --effective <候选> --coverage <候选>` | 0 | S1–S5 + E0–E8 PASS；S6 按候选模式 SKIP | `matrix-validation.txt` |
| 现行派单 | `node tools/check-dispatch.mjs --strict` 4 份 | 0 | 4 份 PASS；五项头 11 行、范围与改法词均 PASS | `dispatch-validation.txt` |
| 历史派单 | `node tools/check-dispatch.mjs --history --strict` | 0 | 历史固定指纹复验 PASS | `history-dispatch-validation.txt` |
| approval 记录 | `--strict --approval-record` 显式记录 | 0 | PASS，未静默扩大授权 | `approval-validation.txt` |
| 新头生成 | `--emit` | 0 | 11 行五项原文，首尾标记正确 | `history-dispatch-validation.txt` |
| 20 KB | `src`、`tests`、`tools` 代码文件 | 0 | 0 个超限 | `size-over-20kb.csv` |
| 全仓超限索引 | 全仓代码扩展名 | — | 27 个，均为历史证据/构建物/原件；无本轮新代码 | `size-over-20kb-all-code.csv` |
| 空白错误 | `git diff --check` | 0 | 无输出 | `diff-and-dependency.txt` |

结论：工具链可独立入库。65 项绿不是旧 PASS 复用；证据为本轮实际执行输出，独立副本也在无产品代码、无测试夹具之外依赖的条件下通过。

## 3. 可独立提交文件清单及必要依赖

**实际提交载荷 17 项**（5 项修改 + 12 项新增），另有 1 项已跟踪未变测试作为回归依赖保留：

| 路径 | Git 状态 | 字节 | 作用 |
|---|---:|---:|---|
| `AGENTS.md` | `M` | 32,251 | 现行五项头/流程/台账引用 |
| `tools/check-dispatch.mjs` | `M` | 8,595 | 派单校验 CLI |
| `tools/lib/highest.mjs` | `M` | 2,378 | 现行头动态抽取、历史固定 SHA |
| `tools/lib/scope.mjs` | `M` | 17,127 | scope/多批/approval 范围判定 |
| `tools/verify-schedule.mjs` | `M` | 8,268 | 排期与有效矩阵候选模式 |
| `tools/lib/approval-record.mjs` | `??` | 5,498 | 显式 approval 记录解析 |
| `tools/lib/csv.mjs` | `??` | 2,618 | CSV 解析 |
| `tools/lib/effective-acceptance.mjs` | `??` | 14,503 | 有效矩阵结构校验 |
| `tools/verify-effective-acceptance.mjs` | `??` | 2,667 | 有效矩阵 CLI |
| `tests/tools/approval-record.test.mjs` | `??` | 8,985 | approval 正负例 |
| `tests/tools/highest-history.test.mjs` | `??` | 4,811 | 历史固定 SHA/旧头拒绝 |
| `tests/tools/scope-gate.test.mjs` | 未变 | 8,762 | scope 门禁回归依赖，非提交载荷 |
| `tests/tools/scope-multibatch.test.mjs` | `??` | 6,910 | 多批/seq/通配负例 |
| `tests/tools/verify-effective-acceptance.test.mjs` | `??` | 10,538 | 矩阵正负例 |
| `tests/tools/verify-schedule.test.mjs` | `??` | 3,199 | 排期候选/旧矩阵负例 |
| `tests/tools/helpers/effective-fixture.mjs` | `??` | 3,764 | 矩阵夹具 |
| `requirements-gallery.txt` | `??` | 20 | Python 运行依赖固定版本 |
| `artifacts/B03/circle-y123-20261218/AGENTS-history-before-cleanup-20261219.md` | `??` | 40,503 | 历史派单复验固定指纹原文 |

完整逐文件 SHA-256 见 `commit-candidate-sha256.csv`，18/18 当前存在且字节、哈希均匹配预设。

**必要依赖核对**

- `AGENTS-history-before-cleanup-20261219.md` 是 `tools/lib/highest.mjs:15-17` 的运行时输入，固定 SHA-256 实测 `ea7b3767d2705489fe5096954dabd7de558f8844d2e7e817b4d42bc3e46dd83f`、40,503 B，与工具常量一致；不可只提交工具而漏掉该历史原文。
- 当前 `AGENTS.md` 实测 `48D7F3CE64A37CEE1314A99DBF08A4284BD52263E2DACA88C3619E76E9A17FBF`、32,251 B；其第 8、9 行分别引用最新台账与历史归档。最新台账 `pending-user-requirements-20261219.md` 实测 `63951A86909943EE4786470F15F1C1E3288052EA2302EED399C55109E582DA60`、99,670 B，是活动输入，**不在本工具链提交载荷**；主控若要求干净副本可独立复现文档链，需另行决定是否同轮入库。
- `requirements-gallery.txt` 被 `package.json:13` 与 `sources/SOURCE_RECORD.json:12` 引用；`npm run gallery:check` 实测 1.32.22，不是凭旧 PASS。
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/acceptance/README.md` 是活动矩阵候选与说明，已纳入保护哈希，但**不随本工具链提交**；矩阵切换仍按业务验收另行处置。
- `tests/tools/scope-gate.test.mjs` 未变；它不是提交载荷，但独立副本必须保留，否则 65 项回归不成立。

## 4. 历史归档实际准备

### 4.1 盘点结果

既有 `archive-groups-classified.csv` 共 **31 组 / 11,629 个 git 可见条目**；本轮逐组核对路径存在性与数量，31/31 与快照一致。按用途：

| 类别 | 组 | 条目 | 处置 |
|---|---:|---:|---|
| 可再生构建物 | 3 | 9 | `dist/web`、`dist/m4-second-review-r8`、`closing-final/unified-web*`；源码可重建，禁止提交 |
| 独立运行副本/截图/临时候选 | 11 | 6,916 | 隔离工程副本、端口/统一 UI 运行目录、截图候选；保留可回查，默认不提交 |
| 原始报告/截图 | 1 | 625 | `closing-final/unified-extra-red`；唯一证据，按原目录归档 |
| 含潜在私有数据的独立运行副本 | 16 | 4,079 | B05 Chrome profile 与 synth 运行库；只按路径/元数据处置，禁止提交或外传 |

敏感路径专项：`archive-sensitive-groups.csv` **25 组**，`sensitive-path-groups.csv` **79 个路径组 / 200 个敏感文件名命中**（Cookies、Login Data、Local State、credential、r275.db 等）。本轮只统计路径与数量，未打开、复制或外传实际内容。

**计数口径**：11,629 是 git 可见条目；原始文件系统另有 150 个被忽略的缓存文件，合计 11,779 个文件（例如单个 Chrome profile 快照 168 个 git 条目、177 个原始文件，差值 9 个 ignore 文件）。归档 Chrome/DB 目录时不能只复制 git 可见集，否则运行副本不完整；规划时应按原始目录整树复制并只记录元数据。

### 4.2 外部归档方案（未执行）

| 项 | 方案 |
|---|---|
| 归档根 | `D:\r275-history-archive-20261219`（当前不存在） |
| 映射 | `archive/<仓库相对路径>`，保留原目录层级与文件名 |
| 范围 | 上述 31 组；敏感组本地封存，禁止入库/外传 |
| 归档前 | 重新采样 `git status`；记录仓库相对路径、类型、字节数、mtime；非敏感文件做 SHA-256；目录生成按相对路径排序的逐文件清单与集合哈希 |
| 敏感组例外 | 只读路径、大小、时间元数据；不打开内容、不计算内容哈希、不生成预览；整树复制后只核对路径集、字节数与时间 |
| 复制后 | 路径集、字节数、非敏感 SHA-256 全量回对；生成 `manifest.csv` 与 `SHA256SUMS`（敏感组只列路径/大小） |
| 安全 | 拒绝仓库外路径、`..` 穿越、符号链接/重解析点；不覆盖已有目标；不复用共享 `dist` |
| 删除门槛 | 归档校验完成、主控核对清单并明确批准后才允许删除源；本单不删除 |

完整逐组精确路径、类别、条目数、目标与 `SourceReason` 引用/用途说明见 `archive-groups-classified.csv`；敏感组见 `archive-sensitive-groups.csv`。`NUL` 不能按普通路径访问，本轮用 `\\.\D:\program files\tools\codeg-YDP\NUL` 读到 324,697 B、SHA-256 `C245E779221E033033BECA710574ADB9720E8AA490A991DA633EE7C4D5EDFC38`；归档时必须显式处理设备名路径，不能按普通文件复制。

### 4.3 保护边界

`protected-input-hashes.csv` 的 12 项本轮全部重算匹配（12/12；字节与 SHA-256 均一致，见 `protected-input-verification.txt`）：

- 第二阶段活动证据、`pending-user-requirements-20261219.md`、`AGENTS.md`、历史归档原文；
- 矩阵候选 `effective-acceptance.csv`、`source-coverage.csv`、`build-stats.json`、`struct-audit.json`；
- `ledger/rules.jsonl`、`ledger/BATCH_PLAN.csv`、`ledger/DECISION_LEDGER.md`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/acceptance/README.md`。

上述文件及其所在的活动报告/派单/日志不进入归档移动范围；本单未移动或删除任何文件。外部归档根当前不存在，故“实际准备”仅为清单、映射、校验方法和保护边界，尚未复制。

## 5. 删除候选复核（47 → 24）

原盘点 47 项 = `ports-ui-candidate-shots/` 23 + `ports-ui-shots/` 23 + `scratch-dbg.mjs` 1。本轮逐文件哈希、路径映射和引用复核后收紧：

| 项 | 实测 | 引用 | 结论 |
|---|---|---|---|
| `artifacts/closing-final/ports-ui-candidate-shots/` | 23 文件 / 1,113,366 B；与 `ports-ui-final-shots/` 23/23 同路径同 SHA-256 | 仅历史盘点/status 快照 2 处 | **可删**，保留 `final-shots` 唯一副本 |
| `scratch-dbg.mjs` | 1,156 B；SHA-256 `9CC330697363AC2A7FEEF3C4AF1EAF8FBB5456DFE20027061B1B444711BB90B8`；引用不存在的 `039_review_decision_note_meta.sql` | 仅历史 status/报告提及；无测试/产品调用 | **可删** |
| `artifacts/closing-final/ports-ui-shots/` | 23 文件 / 1,113,366 B；仅 13/23 与 final 同路径同哈希，10 个不同或缺失 | 仅历史 status | **撤回可删**；归档或逐文件确认 |
| `启动瀑布流.lnk` | 仓库副本与桌面快捷方式均 1,287 B、SHA-256 `5279D4B31F42E92A2B59FD9F25C4D048F50803AC3561CDAA1B22DC00BD7F05F5` | B05 多份验收报告引用；桌面原件存在 | 不在 47 内；建议保留或归档，主控确认后才可删仓库副本 |

**最终确认可删范围：24 项** = candidate-shots 23 + `scratch-dbg.mjs` 1。`ports-ui-shots` 23 项不计入；仓库快捷方式 1 项作为额外待确认项，当前不建议删。上述 24 项目前均未删除。

## 6. 待主控处理

1. **归档尚未执行**：`D:\r275-history-archive-20261219` 不存在；按 §4.2 先做非敏感清单/哈希，再整树复制敏感组并只核元数据。
2. **并行漂移**：工作树已从 12,921 增至交付后 13,001 项；提交/归档/删除前必须重新采样，不能复用本报告行数。
3. **矩阵切换未做**：工具结构校验 PASS 仅证明 E0–E8/S1–S5 结构，不代表 2,309 条语义全部验收；活动矩阵候选仍在保护范围。
4. **原件未登记**：`sources/Yande.re 瀑布流浏览-0.39.2.user.js` 实测 723,781 B、SHA-256 `38F2EBA1C310761F4782EF963FFFA9F7E1DE0DFE0F7BA917DBEF24483DD4511E`；`sources/SOURCE_RECORD.json` 的 `code_authority` 仅登记 0.37.5（`userscript_version: 0.37.5`），当前未见 0.39.2 条目；保留/归档，不作为代码提交。
5. **审核结论**：工具链五项独立门禁未发现真实失败；没有把历史 PASS 当作本轮验收。

## 7. 证据索引

核心证据均在 `artifacts/B03/circle-y123-20261218/git-cleanup-tools-and-archive/`：

- 工具与矩阵：`tests-tools-run.txt`、`clean-copy-tests.txt`、`gallery-check.txt`、`verification-summary.csv`、`matrix-validation.txt`；
- 派单/范围：`dispatch-validation.txt`、`history-dispatch-validation.txt`、`approval-validation.txt`；
- 提交候选：`commit-candidate.csv`、`commit-candidate-status.csv`、`commit-candidate-sha256.csv`、`dependency-evidence.csv`；
- 归档：`archive-groups.csv`、`archive-groups-classified.csv`、`archive-classification.csv`、`archive-sensitive-groups.csv`、`sensitive-path-groups.csv`、`archive-count-recheck.txt`、`external-archive-plan.csv`、`protected-input-hashes.csv`、`protected-input-verification.txt`；
- 删除：`final-delete-scope.csv`、`delete-candidate-hashes.csv`、`delete-scope-recheck.txt`、`ports-ui-candidate-vs-final.csv`、`ports-ui-shots-vs-final.csv`、`reference-check-delete-clean.txt`；
- 快照：`git-state-current.txt`（全量 `git status`）、`diff-and-dependency.txt`、`size-over-20kb.csv`、`size-over-20kb-all-code.csv`。

本报告与上述证据之外未产生任何真实文件处置。
