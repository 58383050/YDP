# 历史证据本地归档执行报告（Group）

> 状态：已执行安全非敏感复制与校验；源清理因工具策略拒绝未执行（已登记，未绕行）；敏感组仅元数据登记未复制、未哈希、未删除；未运行测试、构建或服务；未提交、未推送。执行时间：`2026-12-19`（Asia/Shanghai）。
> 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-git-history-archive-execution.md`（BATCH=B03）。
> 依据：`report-group-git-cleanup-tools-and-archive.md`、`git-cleanup-tools-and-archive/archive-groups-classified.csv`、`archive-sensitive-groups.csv`、`protected-input-hashes.csv`。

## 1. 范围与基线

| 项 | 实测 |
|---|---|
| 仓库 / HEAD | `D:\program files\tools\codeg-YDP` / `d3ab260`（main，ahead 1） |
| 外部归档根 | `D:\r275-history-archive-20261219`（无重解析点） |
| 归档根进入本单前 | 32 文件 / 5,739,720 B（主控已归档 `ports-ui-shots` 23 + 三个 `unified-web*` 9） |
| 归档根完成本单后 | 34 文件 / 5,746,513 B |
| 分类清单 | `archive-groups-classified.csv` 31 组，逐组复核存在性与文件数 |
| 本单新增仓库文件 | `report-group-git-history-archive-execution.md`、`git-history-archive-execution/*`（证据） |
| 源码/测试/工具/配置/活跃报告/矩阵候选/需求原件 | 未修改 |

说明：`protected-input-hashes.csv` 对应的 12 项均未由本单写入。复核时 `pending-user-requirements-20261219.md` 与历史快照哈希不同（101,965 B），系并行主控持续更新活动台账所致，不是本单改动；其余 11 项与快照一致。

## 2. 31 组处置汇总

| 处置 | 组数 | 内容 |
|---|---:|---|
| `COPIED_VERIFIED_SOURCE_BLOCKED` | 2 | `_patch1053.txt`、`B03/.../tmp-head.md`：已复制并 SHA-256 校验一致；源 `Remove-Item` 被工具策略拒绝，源文件保留待主控清理 |
| `PREVIOUSLY_ARCHIVED_BY_MAIN` | 3 | `closing-final/unified-web`、`-final`、`-verify`：主控已归档 3 文件/组并删源；仓库仅剩空目录壳（0 文件） |
| `RETAINED_SENSITIVE_METADATA_ONLY` | 25 | 命中 `Cookies`/`Login Data`/`Local State`/`credential.key`/`r275.db*`：未读内容、未输出哈希、未复制、未删除 |
| `DEFERRED` | 1 | `NUL` 设备名特殊文件：按派单先留待核，未冒险操作 |
| 合计 | 31 | 逐组明细见 `git-history-archive-execution/group-disposition.csv` |

## 3. 本轮实际复制（2 文件，6,793 B）

| InventoryId | 仓库源路径 | 外部归档路径 | 字节 | SHA-256 | 校验 | 源状态 |
|---|---|---|---:|---|---|---|
| INV-0110 | `_patch1053.txt` | `D:\r275-history-archive-20261219\_patch1053.txt` | 3,826 | `C9BACB2C647C477143F42ADD26F45C43795D6154BB65E60F69C61F0DD29D4DE2` | 大小与哈希一致 | 保留（`Remove-Item` 被策略拒绝） |
| INV-0258 | `artifacts/B03/circle-y123-20261218/tmp-head.md` | `D:\r275-history-archive-20261219\artifacts\B03\circle-y123-20261218\tmp-head.md` | 2,967 | `F482EFDBCFF93E34C07247D83DE509837BEB559B33553B6F79628EC4FF91D1AC` | 大小与哈希一致 | 保留（同上） |

**安全与消费面核对**：

- 两文件均未被 Git 跟踪（`git ls-files` 为 0），源路径及归档根无重解析点，归档目标复制前不存在（未覆盖）。
- 活动进程命令行核查：无任务引用这两个路径（仅本单自身 pwsh 进程命中检索词）。
- `src`、`tests`、`tools`、`package.json`、`config.json` 无这两个路径引用（0 命中）；仓库内引用仅见历史盘点/报告与历史 status 快照。
- `_patch1053.txt` 是已消费补丁文本：其新增注释已存在于 `tests/integration/notifications/1053-dpy-and-candidate-providers.test.js:2`（“A04 时机（第二阶段裁定第 47 行）…”）。
- `tmp-head.md` 是派单五项头草稿文本（2,967 B），无工具/测试调用面。
- 目的路径保持完整原相对路径；未在归档根写入任何 manifest 或临时文件，证据只在仓库 `artifacts/.../git-history-archive-execution/`。

## 4. 主控既有归档核对（32 文件，5,739,720 B）

| 归档目录 | 文件数 | 仓库源目录现状 |
|---|---:|---|
| `artifacts/closing-final/ports-ui-shots/` | 23 | 0 文件（仅空目录壳） |
| `artifacts/closing-final/unified-web/` | 3 | 0 文件（仅空目录壳） |
| `artifacts/closing-final/unified-web-final/` | 3 | 0 文件（仅空目录壳） |
| `artifacts/closing-final/unified-web-verify/` | 3 | 0 文件（仅空目录壳） |

外部归档 32 文件逐个生成 SHA-256 清单：`git-history-archive-execution/archive-main-controller-32-manifest.csv`。源文件已由主控在归档校验后删除，本单不重复拷贝、不覆盖，仅核对归档存在与字节合计；4 个空目录壳因 `Remove-Item` 被策略拒绝而保留。

## 5. 敏感组仅元数据登记（25 组）

| 类别 | 组数 | 文件数 | 字节 |
|---|---:|---:|---:|
| 含潜在私有数据的独立运行副本（B05 13 个 Chrome profile + 3 个 synth 运行副本） | 16 | 4,229 | 267,470,692 |
| 独立运行副本/截图/临时候选（closing-final 的 ports-ui-* 与 unified-ui-* 运行副本） | 8 | 6,913 | 66,358,127 |
| 原始报告/截图（`unified-extra-red`） | 1 | 625 | 7,342,216 |
| 合计 | 25 | 11,767 | 341,171,035 |

命中文件类别（仅文件名，不含内容）：`Cookies`、`Login Data`、`Local State`、`credential.key`、`r275.db`/`-shm`/`-wal`、Chrome `*.db` 缓存。

- 本单对这些组**未打开任何文件内容、未计算内容哈希、未复制到归档根或其他位置、未删除**。
- 仅记录路径、文件数、总字节、命中文件名与非敏感元数据；逐组见 `git-history-archive-execution/sensitive-groups-metadata.csv`。
- 其中 closing-final 运行副本中的 `credential.key` 与 `r275.db*` 可能是测试生成，但按派单“含数据库/凭据/可能生产数据的组不得复制”统一按敏感组保留，待主控本地受控处置。

## 6. 未处置、阻断与失败登记

| 项 | 状态 | 原因 / 证据 |
|---|---|---|
| 清除 `_patch1053.txt`、`tmp-head.md` 源文件 | 未执行（已登记） | `Remove-Item` 被 CreateProcess 策略拒绝（`blocked by policy`）；按派单“若工具审批拒绝即登记，不绕行”，未使用其他删除方式 |
| `NUL`（INV-0109） | 留待主控 | 设备名特殊文件；既有报告以 `\\.\` 路径记录 324,697 B；派单要求先留待核，本单未访问未操作 |
| 4 个空目录壳（`ports-ui-shots`、三个 `unified-web*`） | 保留 | 文件已归档且源文件已删；空目录清理同样需 `Remove-Item`，被策略拒绝 |
| `启动瀑布流.lnk`（仓库根） | 保留未处置 | 不在分类清单 31 组内；报告§5 建议保留或由主控确认 |
| 敏感 25 组 | 保留待受控处置 | 不自动删除、不复制、不哈希内容 |

工具拒绝记录：`git-history-archive-execution/policy-refusals.txt`。

## 7. 归档映射、数量与回查方法

1. 映射规则：外部归档路径 = `D:\r275-history-archive-20261219\<仓库相对路径>`（反斜杠），保留原目录层级与文件名。
2. 本轮已复制 2 文件（6,793 B）：见 §3；主控既有 32 文件（5,739,720 B）：见 §4 与 `archive-main-controller-32-manifest.csv`；归档根合计 34 文件 / 5,746,513 B（`archive-root-all-34-manifest.csv`）。
3. 逐文件原始引用回查：若历史报告/status 引用仓库路径 `P`，则在归档根按同相对路径查找同名文件；非敏感文件用 SHA-256 与 `ordinary-copy-results.csv` / 对应 manifest 比对（本轮 2 文件大小与哈希一致）。
4. 敏感组不提供内容哈希；只能按 `sensitive-groups-metadata.csv` 的路径、文件数、字节与命中文件名类别回查，内容核验须在主控受控环境进行。

## 8. 证据索引（`artifacts/B03/circle-y123-20261218/git-history-archive-execution/`）

- `group-disposition.csv`：31 组逐组处置（2 复制/1 延迟/3 主控既有/25 敏感保留）。
- `ordinary-copy-results.csv`：本轮 2 文件映射、字节、SHA-256、校验与源保留状态。
- `archive-main-controller-32-manifest.csv`：既有 32 文件逐文件 SHA-256 与字节。
- `archive-this-round-2-manifest.csv`、`archive-root-all-34-manifest.csv`：本轮与归档根全量清单。
- `sensitive-groups-metadata.csv`：25 敏感组元数据（无内容哈希）。
- `deferred-or-special.csv`：NUL、空目录壳、`启动瀑布流.lnk` 等未处置项。
- `policy-refusals.txt`：工具策略拒绝记录。
- `path-safety-checks.txt`、`active-code-reference-check.txt`：重解析点/跟踪状态/活动代码引用核查。
- `git-status-after.txt`：执行后 `git status --porcelain=v1 --untracked-files=all` 快照。

## 9. 主控待办

1. 核对归档后清理两个源文件：`_patch1053.txt`（SHA-256 `C9BACB2C…4DE2`）、`artifacts/B03/circle-y123-20261218/tmp-head.md`（`F482EFDB…D1AC`），先与归档副本比对再删。
2. 决定 `NUL` 特殊文件的处置方式（需显式设备路径，不建议普通路径操作）。
3. 对 25 个敏感组安排本地受控处置（保留或销毁须主控/用户裁决；本单未动）。
4. 视需要清理 4 个空目录壳与仓库根 `启动瀑布流.lnk`。

> 本单未运行任何产品测试、构建或服务；未提交、未推送；未改动运行库或生产数据。
