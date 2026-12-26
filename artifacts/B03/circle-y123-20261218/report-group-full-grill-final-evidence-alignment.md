# 全量有效矩阵最终证据对齐报告

日期：2026-12-19
模式：节省额度链 · Group 文档/证据任务
范围：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219` 独立候选与 `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/`

## 1. 结论

本轮已完成最终证据对齐，候选可交主控正式切换：

- `effective-acceptance-final.csv`：2308 条数据行，SHA-256 `36b8654c71e4398474508b749b4f9cb9fc58117002bf2b08536862fd10d03cca`。
- `source-coverage-final.csv`：1182 条数据行（CSV 含表头共 1183 行），SHA-256 `eb87ee1c92b23ea20cbeb98f37f71ff5d9b3c7296a807eb862cb48d8aaf2dd77`。
- 双结构校验实跑通过：`verify-effective-acceptance.mjs` 退出 0，E0–E8 PASS；`verify-schedule.mjs` 退出 0，S1–S5 PASS（S6 为历史过渡，候选模式跳过）。
- 结构通过不等于产品验收通过。当前仍有 23 条证据缺口、41 条待整改/未实现、56 条待依赖、36 条阶段/基准待验收、1 条专项复验（`EA-479-01`）；无一条因历史 PASS 被提升为当前 PASS。
- 未发现需要用户重新裁决的业务歧义。17 条标签义务的裁决已明确；124/125 四条属于历史原件证据缺口，不是业务裁决分歧，已登记且不阻塞候选切换。

本单未切换共享矩阵、未修改产品/测试/工具/原件/共享矩阵/生产数据，未运行产品测试、未构建、未启动服务、未提交或发布。

## 2. 候选与证据位置

候选目录：

- `D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance-final.csv`
- `D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage-final.csv`

最终证据目录：

- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-hashes.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-diff.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-clause-status-evidence.csv`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-noncomplete-status.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-status-counts.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/pending-action-summary.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/final-verification-summary.json`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/verify-effective-final-latest.log`
- `artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/verify-schedule-final-latest.log`

哈希核对结果：

| 文件 | 字节 | SHA-256 | 数据行 |
|---|---:|---|---:|
| `effective-acceptance-final.csv` | 3293122 | `36b8654c71e4398474508b749b4f9cb9fc58117002bf2b08536862fd10d03cca` | 2308 |
| `source-coverage-final.csv` | 100380 | `eb87ee1c92b23ea20cbeb98f37f71ff5d9b3c7296a807eb862cb48d8aaf2dd77` | 1182 |

两份最终 CSV 均带 UTF-8 BOM；effective 表头为 13 列，coverage 表头为 6 列。`final-hashes.json` 的条数与 `Get-FileHash` 实际值一致。reviewed effective 的 SHA-256 为 `6a6e594dcddbdb45ecb6f36bfb893229d1c4943bbe579832c758d2bf8621dd8f`；`source-coverage-final.csv` 与 reviewed 版本相同（哈希未变）；effective 相对 reviewed 版本有 248 行变更，详见 `final-diff.json`。

## 3. 17 条标签义务裁决对齐

依据：

- `AGENTS.md:36`：图片固定子序列 `Y>P>D`；名称 `Y>D>P`；标签先分类图站后一手站 `Y>D>P`，标签组内沿用图片序 `Y>P>D`。
- `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md:183`：完整抓取分类标签（含 general）、详情默认隐藏 general、详情只显示抓取来源自身标签、来源顺序与社团颜色裁决。

实际核对 17 条独立条款，结果如下：

产物：`tag-17-audit.json`、`tag-17-audit.csv`。

| 状态 | 数量 | 条款 |
|---|---:|---|
| 历史已实现·待本轮复验 | 12 | `EA-4-06`、`EA-6-02`、`EA-76`、`EA-514-02`、`EA-515-03`、`EA-516-05`、`EA-610`、`EA-611`、`EA-613`、`EA-844`、`EA-959`、`EA-1091` |
| 历史已实现·待本轮复验（下载原字节/命名全链待复验） | 1 | `EA-1072` |
| 待整改·待本轮验收（命名链未按最新裁决） | 2 | `EA-71-01`、`EA-71-03` |
| 待依赖·未验收（@B02） | 1 | `EA-1040` |
| 已裁定·待本轮复验/待所属阶段验收（非当前 PASS） | 1 | `EA-LAT-PRIORITY` |

说明：

- 17 条中没有任何一条被计为当前 PASS；历史“已实现”只保留为待本轮复验。
- 17 条中 `EA-71-01`、`EA-71-03` 为命名链待整改；17 条之外 `EA-71-02`、`EA-1030` 仍是同一命名链的待整改条款，合计 4 条，不得用标签裁决替代命名实现验收。
- `EA-1040` 仍依赖 `@B02`；`EA-1072` 仍需下载原字节与命名全链复验。
- 17 条“待用户裁决”命中均为“已裁定、不再待用户裁决”的说明文本；最终扫描 `tag_pending_adjudication=0`。

## 4. 138 条高复用证据逐项审计

产物：

- `reuse-138-audit.json`
- `reuse-138-audit.csv`
- `reuse-138-input.csv`
- `suspicious-files.txt`

审计不靠文件名或 seq 字符串命中，而是读取真实测试文件的用例标题、断言、条件与负例，再与条款原文逐项比对。结果：

| 分类 | 数量 |
|---|---:|
| 覆盖 | 92 |
| 部分覆盖 | 38 |
| 缺测 | 5 |
| 登记项 | 3 |
| 合计 | 138 |

共核对 1143 个证据引用、5454 条断言。6 条条款没有任何可运行测试：

- `EA-71-03`
- `EA-272-06`
- `EA-315-06`
- `EA-315-07`
- `EA-458-05`
- `EA-671`

其中 `EA-71-03` 保留命名链待整改；`EA-272-06`、`EA-315-06`、`EA-458-05` 保留不涉及/登记状态；`EA-315-07`、`EA-671` 保留证据缺口，均不提升为 PASS。`EA-607` 虽有相邻可运行用例，但没有直接断言“全量重扫缺项不得视为永久删除”的独立义务，仍按“仅静态代码锚点”保留待补证。

错误引用已按实际位置纠正或标记缺测/待补证；未用旧文件名、旧 seq 或历史测试名前缀代替真实断言。详见 `reuse-138-audit.json` 每条 `actualTests`、`condition`、`negative`、`note`。

## 5. 291 条改写/摘要保真审计

产物：

- `rewrites-291-machine-analysis.jsonl`
- `rewrites-291-machine-summary.json`
- `rewrites-291-audit.jsonl`
- `rewrites-291-audit-summary.json`
- `rewrites-291-audit-summary-corrected.json`

机器初筛 291 条：

- 186 条归一化后仍包含原文/原文独立义务；
- 85 条存在已登记短语改写，且有可追来源；
- 20 条机器无法直接匹配，全部进入人工复核。

最终人工核对 20 条后，291 条均有最终裁定，`unmatched=0`，无解析失败。人工核对重点：

- 原文的独立义务、适用条件、禁止事项、例外是否保留；
- 后发覆盖是否有明确来源，覆盖后旧义务是否退出有效矩阵；
- 是否把“同一事实”重复写成多条，或把旧摘要当成新证据；
- 命名、图名/mpkg、旧名识别、直接下载/数字档等易丢条件是否完整。

`rewrites-291-audit-summary.json` 的 `originalRetained=291` 是“最终可追/已人工复核”的粗粒度结果，不等于 291 条都逐字保留原文；逐条真实分类以 `rewrites-291-audit.jsonl` 的 `treatment` 为准：186 条原文包含/归一化保留，85 条已登记短语改写，20 条人工复核。准确计数另见 `rewrites-291-audit-summary-corrected.json`。未发现需要重新裁决的语义歧义。

## 6. 204 条无测试结论与计数纠偏

产物：

- `notest-204-count-reconciliation.json`
- `pending-evidence-14.json`
- `D:\tmp\r275-full-grill-acceptance-rebuild-20261219\notest-204-verdicts.json`（只读输入）

正式计数（合计 204）：

| 类别 | 数量 |
|---|---:|
| 有效证据·缩写已解析 | 58 |
| 有效证据·用例标题已定位 | 34 |
| 索引/跟随行 | 22 |
| 不涉及/失效登记 | 10 |
| 最新裁决·待所属阶段 | 42 |
| 非绿状态 | 19 |
| 待补证·静态代码锚点 | 8 |
| 待补证·原件/文档 | 2 |
| 待补证·124/125 历史原件 | 2 |
| 静态可运行检查 | 2 |
| 已合并承载 | 5 |
| 合计 | 204 |

旧统计纠偏：

- 旧报告“35 条标题定位”纠正为 34；
- 旧报告“26 条索引/跟随”纠正为 22；
- 旧报告“12 条待补证”不再作为单一笼统类，拆为 8 条静态代码锚点 + 2 条原件/文档 + 2 条 124/125 历史原件；总数仍为 12；
- `review/notest-204-final.json` 是 146 行旧中间文件，不能作为最终计数；正式计数以 204 条 verdict JSON 为准；
- 204 中 `EA-124`、`EA-125` 为旧合并 ID，拆分后进入 `EA-124-02`、`EA-125-02`、`EA-125-03`、`EA-125-04` 四条独立证据缺口；因此待补证明细为 14 条，而 204 分类中历史原件类仍计 2 条旧 ID。

14 条待补证明细：

- 静态/能力缺口：`EA-91`、`EA-815`、`EA-816`、`EA-819`、`EA-1090`、`EA-1095`、`EA-1096`、`EA-1097`
- 原件/文档缺口：`EA-644`、`EA-987`
- 124/125 历史原件：`EA-124-02`、`EA-125-02`、`EA-125-03`、`EA-125-04`

## 7. 证据路径与行号修正

### 7.1 旧引用纠正

旧报告写“10 处越界”；按最终候选前的原始行逐行实核，4 个旧引用实际影响 **11 个条款行**：

- `src/server/attribution/review.js:483`：影响 `EA-498-01` 至 `EA-498-04` 共 4 行；纠正为 `src/server/attribution/transfer.js:22-63` 与 `review.js:302`。
- `src/server/platform/works/backfill.js:78-91`：影响 `EA-594` 1 行；纠正为 `record-fetcher.js:143-177`、`danbooru.js:67-87`、`yandere.js:79-130`、`backfill.js:14-16`。
- `src/server/waterfall/sort-key.js:55`：影响 `EA-644`、`EA-659`、`EA-674`、`EA-1069` 共 4 行；纠正为 `sort-key.js:27#compareWorks` 及对应 `view.js` 调用点。
- `tests/integration/lifecycle/1105-exit.test.mjs:311`：影响 `EA-934`、`EA-984` 共 2 行；纠正为 `:23` 与 `:23/60/72`。

追加残留同批纠正：

- `EA-647`：`sort-key.js:45/55` → `sort-key.js:18-20/27-44`；
- `EA-673`：`sort-key.js:45` → `sort-key.js:18-20`；
- `EA-30`：`limits.js:11` → `limits.js:1-10`（当前文件无带宽上限键）；
- `EA-819`：`limits.js:11-32` → `limits.js:1-10` 与 `port-pool.js:1-20/289/387`。

`EA-819` 的旧锚点曾在 204 审计注记追加阶段重新出现；构建脚本已在 204 追记之后重设该行，最终旧引用命中为 0。

### 7.2 最终引用范围修正

最终全量扫描发现 6 个真实越界范围，均已定位并修正到现行文件边界：

| 条款 | 旧范围 | 新范围 | 当前文件行数 |
|---|---|---|---:|
| `EA-85` | `hotkeys.js:5-149` | `hotkeys.js:5-97` | 98 |
| `EA-88` | `registry.js:107-227` | `registry.js:107-226` | 226 |
| `EA-92` | `detail-channel.js:9-67` | `detail-channel.js:9-55` | 59 |
| `EA-832` | `rename-undo.js:1-119` | `rename-undo.js:1-94` | 96 |
| `EA-839` | `system-browser.js:16-43` | `system-browser.js:16-37` | 39 |
| `EA-946` | `page-identity.js:21-205` | `page-identity.js:21-101` | 102 |

`EA-1064` 的 `artifacts/B05（BATCH_PLAN.md:39` 是括号内文档名的正则误匹配，不是仓库文件引用；扫描器已排除中英文括号，最终不再命中。上述修正是“定位可修正”的部分；没有出现“无法定位但必须补证”的额外越界项。

修正记录：`boundary-line-corrections.json`。最终扫描：7816 个带行号引用、856 个实际文件、`outOfRangeCount=0`、`oldRefHits=0`。

## 8. 124/125 与证据缺口

124/125 已拆分为独立条款：

- `EA-124-02`：非 V5 文件清单及逐文件原字节对照缺失；
- `EA-125-02`：两份 RAR 全量逐文件对照缺失；
- `EA-125-03`：逐文件 SHA-256 对照缺失；
- `EA-125-04`：删除 V5 依赖后的运行/功能完整性实测证据缺失。

四条状态均为 `证据缺口·待历史原件核验（非产品运行功能）`。`EA-124-03` 为流程约束，历史已遵守。四条先登记，不要求补齐后才允许切换；主控切换时应保留为待补证，不能计 PASS。

最终 23 条证据缺口 = 14 条 `pending-evidence-14.json` + 9 条复核新增/保留缺口：

- `EA-4-03`、`EA-4-05`、`EA-6-05`、`EA-6-06`
- `EA-315-07`、`EA-531-02`、`EA-531-03`
- `EA-607`、`EA-671`

其中 `EA-6-05` 为备份含标签证据缺口；`EA-607` 为仅静态代码锚点；`EA-671` 需全仓/路由核验无来源筛选入口。

## 9. 状态分布与非绿去向

`pending-action-summary.json` 分类合计 2308：

| 分类 | 数量 | 去向 |
|---|---:|---|
| 历史已实现·待本轮复验 | 2135 | 保留历史实现，未计当前 PASS；按阶段复验 |
| 证据缺口 | 23 | 14 条待补证明细 + 9 条复核缺口；不得计 PASS |
| 待整改/未实现 | 41 | 命名链 4、未实现 26、历史改名/mpkg 2、停止接口/面板 2、第三阶段 4（预编写红 1、尺寸门槛 1、待补测 2）、其他红态/负例/授权整改 3 |
| 待依赖 | 56 | 18 条历史 fill 未标 `@Bxx`、23 条 `@B05`、11 条 `@B06`、2 条 `@B02`、1 条 `@B07`、1 条 `@B04` |
| 阶段/基准待验收 | 36 | 16 条已裁定待阶段、5 条基准待启用、其余为红态/实机/24 小时/合并等验收项 |
| 不涉及/历史已遵守 | 16 | 12 条不涉及 + 4 条不涉及/历史登记 |
| 专项待复验 | 1 | `EA-479-01` 合作首位个人作者归档分流 |
| 合计 | 2308 | — |

重点非绿条款：

- 命名链：`EA-71-01`、`EA-71-02`、`EA-71-03`、`EA-1030` 仍待整改，不能因标签来源裁决已明确而计 PASS。
- `EA-1072`：图片/名称已实现，但下载原字节与命名全链仍待复验。
- `EA-1040`：待 `@B02`。
- `EA-479-01`：合作首位个人作者归档分流未证。
- 未实现 41 条中包含停止接口/面板、第三阶段真实红、历史改名/mpkg 等，均按台账保留，不冒充完成。

## 10. 残留扫描

产物：`residual-risk-scan.json`、`reference-boundary-scan-final.json`、`final-scan-summary.json`。

最终扫描结果：

| 模式 | 命中 | 说明 |
|---|---:|---|
| `P>Y` / `P＞Y` | 37 | 仅存在于 `后发裁决依据` 35、`当前阶段` 1、`实际证据` 1；均为“旧顺序已被覆盖”的来源描述或旧测试/审计注记 |
| 待裁决（标签维序） | 0 | 17 条均已明确裁决，不再待用户裁决 |
| `AGENTS §1 记 Y>P>D` | 0 | 旧笔误已同步 |
| `rules.jsonlonl` | 0 | `rules.jsonl` 拼写清理完成 |
| 旧边界引用 | 0 | `review.js:483`、`backfill.js:78`、`sort-key.js:55/45`、`1105-exit:311`、`limits.js:11` 均为 0 |
| 原行号越界标记 | 0 | 不再保留旧越界说明 |

`P>Y` 在 `有效验收要求`、`验收计划`、`新工程实现位置` 三列均为 0；不得把来源描述里的旧顺序当成当前有效要求。

## 11. 构建、扫描与双结构校验实跑

候选构建与扫描命令（均在仓库根执行，输出已保存日志）：

```powershell
node artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/build-final.mjs
```

- 退出码：0
- 输出：`rows=2308`、`changedRows=248`、`auditRows=138`
- 日志：`full-grill-final-evidence-alignment/build-final-run.log`

```powershell
node artifacts/B03/circle-y123-20261218/full-grill-final-evidence-alignment/finalize-scans.mjs
```

- 退出码：0
- 输出：`P_gt_Y=37`、`tag_pending_adjudication=0`、`old_boundary_refs=0`、`refsWithLine=7816`、`outOfRangeCount=0`
- 日志：`full-grill-final-evidence-alignment/finalize-scans-run.log`

两份脚本均先经 `node --check`，退出码 0。

命令与结果：

```powershell
node tools/verify-effective-acceptance.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance-final.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage-final.csv
```

- 退出码：0
- E0–E8：全部 PASS
- 统计：有效条款 2308 / 来源覆盖 1182 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 43 行
- 处置：映射 1149、全部覆盖 6、重复 15、非验收元数据 12
- 末行：`PASS EFFECTIVE-ACCEPTANCE（仅结构校验，不代表语义审核或验收通过）`

```powershell
node tools/verify-schedule.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance-final.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage-final.csv
```

- 退出码：0
- S1–S5：全部 PASS
- S6：SKIP（历史 555 行过渡，不参与新矩阵判定）
- 统计：55 项 / 1120 条；候选模式 + 有效矩阵结构校验通过
- 末行：`PASS SCHEDULE（55 项 / 1120 条；候选模式 + 有效矩阵结构校验通过，非语义审核）`

两项校验只证明结构、来源覆盖和必填约束，不证明产品功能、性能、真实 UI 或实机验收。

## 12. 边界与未执行事项

本单严格只写独立候选、指定报告和证据目录。未执行：

- 产品测试、全量 Node 回归、浏览器/E2E；
- 产品构建（`npm run build`）、启动服务、真实桌面快捷方式、实机采样；
- 共享矩阵、产品代码、测试、工具、原件、账本、生产库的任何写入；
- Git 提交、推送或发布。

当前工作树存在并行未提交修改，本单未清理、未批量暂存、未提交。候选切换属于主控动作；切换后仍需按台账保留待补证、待整改、待依赖、待验收项，不得把结构 PASS 写成产品验收 PASS。

## 13. 切换建议

建议主控在核实本报告、两份最终 CSV、双校验日志及哈希后，正式将 `effective-acceptance-final.csv` 与 `source-coverage-final.csv` 作为当前有效矩阵切换目标；同时保留以下未完成去向：

- 23 条证据缺口，其中 4 条 124/125 历史原件待核验；
- 41 条待整改/未实现，命名链 4 条优先保留；
- 56 条待依赖，按 `@B02/@B04/@B05/@B06/@B07` 阶段推进；
- 36 条阶段/基准待验收，按对应阶段启用和补证；
- `EA-479-01` 合作首位个人作者归档分流专项复验；
- 17 条标签义务中仍非 PASS 的条款，按本轮复验/整改/依赖状态继续。

本报告不宣称全量产品验收通过；只宣称最终证据对齐候选已完成，且结构校验、来源覆盖、证据缺口登记和残留扫描已达到可切换状态。
