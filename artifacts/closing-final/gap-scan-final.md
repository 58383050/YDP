# 终局第二段 · 跨批缺口扫描（脚本结果）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）——见 `artifacts/closing-final/exec-report.md` §0，本文不重复。

- 扫描对象：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（555 行 = 536 G-CAND + 19 后发 SUP/REQ）
- 扫描脚本：`artifacts/closing-final/gap_scan.py`（只做结构核验，不解析散文）
- 机读结果：`artifacts/closing-final/gap-scan-final.json`
- 扫描时间：2026-12-11

## 1. 判定口径

状态语义（已实现／未实现／待依赖／不涉及）不由脚本改写；脚本只回答三件可机检的事：

1. **证据路径存在性**：`实际证据` 列中出现的 `tests/…`、`artifacts/…` 路径是否真实存在（缺失即「证据跑不通」）。
2. **实现位置存在性**：`新工程实现位置` 列中出现的 `src/…:行` 路径是否存在、行号是否越界。
3. **已实现行必须有可运行证据**：`实际证据` 至少含一个 `tests/` 或 `artifacts/` 路径。

## 2. 扫描结果（修后）

| 指标 | 数值 |
|---|---:|
| 总行数 | 555 |
| 已实现 | 552 |
| 未实现 | 1 |
| 待依赖 | 0 |
| 不涉及 | 2 |
| 后发行（SUP-01…15、REQ-D019-1…4） | 19（全部已实现） |
| 证据路径缺失 | 0 |
| 实现位置路径缺失 | 0 |
| 实现位置行号越界 | 0 |
| 已实现但无可运行证据 | 0 |

## 3. 本轮修正的锚点（4 行，仅「实现位置」列）

| 规则ID | 原锚点 | 修正后 | 依据 |
|---|---|---|---|
| G-CAND-05 | `src/web/waterfall/external-links.js:22-60` | `:22-58` | 文件实长 59 行；`openSourceWork` 止于 :58 |
| G-CAND-194 | `src/web/artist-panel/panel-model.js:202-220` | `:202-217` | 文件实长 218 行；`anchorIndex` 止于 :217 |
| G-CAND-198 | 同上 | 同上 | 同上 |
| G-CAND-202 | 同上 | 同上 | 同上 |

> 说明：首轮扫描曾报 24 条 `tokens.js` / `tag-cn.js` / `pinyin-table.js` 路径缺失，经复核为**扫描正则前缀误报**（`\.js` 命中 `.json` 的前缀），文件实际为 `.json` 且均存在。正则已改为最长优先＋词边界，复扫为 0；未对 CSV 做任何路径改写。

## 4. 残余未实现（1 行，单列，不自行锁定）

| 规则ID | 模块 | 现状 | 依据 |
|---|---|---|---|
| G-CAND-266 | M05 / S04 | `未实现`（OPEN_DEFERRED） | 用户明确「等后续整体验收再改」；登记载体 `artifacts/B04/evidence/open-deferred.md`（状态字串固定 OPEN_DEFERRED，含复检三条件）。属第 ③ 阶段整体验收保留事项，**本报告不宣布关闭**。 |

## 5. 不涉及（2 行，附依据）

| 规则ID | 依据 |
|---|---|
| G-CAND-131 | 后发核心实现范围调整：V5 不再属于新核心依赖与主实现基线，原始源码仅作只读历史证据 |
| G-CAND-132 | 从新交接中剔除 V5 专属实现与冗长 V5 说明；保留其他真实项目源码 |

## 6. B03 账目面（不在 CSV 内的 GM 行）

`G_需求到新实现_验收矩阵.csv` 只承载 G-CAND 536 行 + 后发 19 行；B03 的 GM-* 规则（41 行）与 F17 引用行（1 行）只登记在 `artifacts/B03/fill.json` / `rule-table.md`。本轮对这 45 行（含 4 行 G-CAND 的暗色/任务目标缺段）逐行复核，证据与生产链见 `artifacts/closing-final/exec-report.md` §3 与 `artifacts/closing-final/b03-evidence.log`（174 tests / 174 pass / 0 fail）。

## 7. 复现命令

```powershell
python -B artifacts/closing-final/gap_scan.py
```

末行输出（2026-12-11）：

```
rows=555
status={"不涉及": 2, "已实现": 552, "未实现": 1}
missing_evidence_paths=0
missing_impl_paths=0
line_out_of_range=0
implemented_without_test=0
not_implemented=1
pending=0
not_applicable=2
post_issued=19
```
