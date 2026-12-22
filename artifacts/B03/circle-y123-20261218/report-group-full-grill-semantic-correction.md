# 全量有效验收矩阵语义核查与纠偏报告（B03 / Group high）

- 日期：2026-12-19
- 额度模式：消耗额度链（台账已登记）
- 性质：独立文档/验收证据核查（非产品归因）；未改产品/测试/工具/共享矩阵/原始只读需求包/配置/生产运行；未提交；未派子任务；未切换共享矩阵、未发布
- 候选目录：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\`
- 原候选（保留未动）：`effective-acceptance.csv`（2309 条，SHA-256 `ce7675e9913318683d4e2f46b36c8464725eeba5aebc46dc98ba8c25d3f9421e`）、`source-coverage.csv`（1182 行，`7de56687d42b565a4f2d9a9737c48d59ea0cbd67685d5a56cf7b5867bec7a971`）
- 本报告路径：`artifacts/B03/circle-y123-20261218/report-group-full-grill-semantic-correction.md`

## 0. 接续事实与结论摘要

原会话 `01a28d70-dd6b-7623-816d-73c514a2ab10` 因 provider 元数据错误中断，未产出 reviewed CSV 与最终报告。本轮先核已有真实交付：候选目录中已有 `effective-acceptance.csv`、`source-coverage.csv`、`review/` 下结构审计、原文比对中间件（`fidelity2.json`、`rewrites.json`、`struct3.json`、`notest-evidence.tsv` 等）和双校验日志，全部保留复用，未覆盖原候选。本轮补做：逐条语义保真复核、8 组疑似同文裁定、标签维序冲突处置、124/125 独立义务拆分、路径/行号校正、204 条无 tests 证据逐项结论、42/54 条仅原件文档核查、高复用证据核查、reviewed 版本落盘与双校验复跑。

**结论**：

- 候选 reviewed 版本结构完整、双校验器本轮实跑退出码 0：E0–E8 全 PASS，S1–S5 全 PASS、S6 按候选模式 SKIP。
- 逐条语义核查已完成：2308 条有效条款中 1948 条逐字落在原文、8 条按分句逐字、291 条为已登记改写/摘要（其中 87 个 seq 的 100 处短语替换逐项核对，无未解释的数值/否定/规则引用丢失）、61 条为历史后发/最新裁决（非 1120 原文来源）。
- 合并 6 组逐字同文义务（保留全部源 seq 与来源 ID）、保留 2 组非同文/转指登记；有效条款 2309 → 2308（6 合并且 −2 个旧 124/125 行 +7 个拆分新行），来源覆盖 1182 行不变。
- 标签维序冲突 17 条已如实登记**待用户裁决**，不再按“17/17 绿”标绿；`EA-1072` 与 `EA-LAT-PRIORITY` 均改为待裁决，未擅改规则。
- 204 条无 tests 引用项：92 条解析到真实测试文件/用例（58 条缩写解析 + 34 条标题定位）、5 条随合并承载、26 条索引/跟随行、10 条不涉及、42 条最新裁决待所属阶段、19 条非绿待整改/待验收、2 条静态可运行检查、12 条降级为待补证（含 124/125 拆分后的缺口）。
- **不满足“全部无待裁决、无待补证”的正式切换前提**：仍存在 17 条待用户裁决（标签维序）、14 条待补证/证据缺口（10 条待补证 + 4 条 124/125 证据缺口）。逐条语义核查这一项本身已完成；是否切换及如何处理待裁决项交主控/用户。

## 1. 逐条语义核查方法与结果

### 1.1 全量条款保真

以 `ledger/rules.jsonl` 1120 条原文（G 记录取 rule/topic/note 字段，其余取 record/text）对 2308 条有效条款逐条做原文包含/分句包含比对，结果写入 `semantic-review-ledger.jsonl`（每条款一条 `kind=clause`，每原始 seq 一条 `kind=seq`，共 2308+1120 条）：

| sourceCheck | 条数 | 含义 |
|---|---|---|
| verbatim | 1948 | 条款文本逐字为原文子串（仅空白/全半角括号归一化） |
| split-verbatim | 8 | 按原文分条原样落入独立条款 |
| reviewed-diff | 291 | 已登记的后发改写/摘要/合并/拆条，逐项核对 |
| non-source | 61 | 19 历史后发 + 42 最新裁决（非 1120 原文来源） |

对 291 条 reviewed-diff 的 87 个 seq（100 处短语替换）逐项查看 `review/rewrites-flat.tsv` 与原文：替换分为 (a) 图片/下载来源优先级 P>Y>D→Y>P>D（代码与测试支持）、(b) Konachan/K 待验→已排除（LAT-NO-KONA）、(c) 命名/七入口/合作首位/单图停止/抓取日期等后发裁决改写（均有 `pending-user-requirements-20261219.md` 裁决依据）。全量数值常量/否定词/规则引用缺失扫描（`review/numeric-loss-true.json`）仅剩：K 403（按已排除裁决有意移除）与 seq 71 的 GM6/7/293 命名旧引用（被 LAT-NAMING 统一命名覆盖，已记于 EA-71-02 后发裁决依据）；无其他未解释丢失。

### 1.2 8 组疑似同文逐组裁定

| 组 | 原文比对 | 裁定 | 去向 |
|---|---|---|---|
| 89 / 1066 | 逐字相同 | **合并** | 承载 `EA-1066`（证据更全）；seq 89 覆盖处置→重复 |
| 90 / 1081 | 逐字相同 | **合并** | 承载 `EA-90`；seq 1081→重复；状态统一 |
| 91 / 1082 | 逐字相同 | **合并** | 承载 `EA-91`；seq 1082→重复；204 核查后统一为待补证 |
| 92 / 1083 | 逐字相同 | **合并** | 承载 `EA-92`；seq 1083→重复 |
| 97 / 1085 | 逐字相同 | **合并** | 承载 `EA-97`（有 97-detail-parallel 测试）；seq 1085→重复；“未实现”陈旧状态消除 |
| 612 / 1040 | 逐字相同 | **合并** | 承载 `EA-1040`（有 tag-display e2e 证据）；seq 612→重复；标签维序待裁决 |
| 370–374 | 仅末句“仅设计登记；不制作HTML…”重复，五条主体义务各不相同 | **保留** | 5 条各自保留，覆盖说明记录比对依据 |
| 596 / 597 / 600 | 逐字相同，均为“本题为旧规则；以Q216最新规则为准。” | **保留** | 非可施工义务，而是 GM-068/069/084 三个独立旧规则编号的转指/失效登记；保留 3 条不涉及记录以保源 ID 可追溯，不合并 |

合并后有效条款、覆盖映射、源 ID 均守恒：非承载 seq 的来源行处置为“重复”，`有效条款ID=替代条款ID=承载条款`；承载条款 `原始规则序号` 保留两个 seq、`规则ID`/`原始出处` 保留两个规则编号。

### 1.3 124 / 125 独立义务拆分

原 `EA-124`/`EA-125` 各自捆绑多条独立义务、状态相同。按用户要求拆分并保留来源（覆盖行 124/125 分别指向 3/4 条）：

- `EA-124-01` 旧版外壳/专属代码/历史说明不进入当前核心交接 —— 已证（包内核查 old_implementation_payloads=0、zip_compared=true）。
- `EA-124-02` 保留所有已确认非旧版功能 —— 待补证（缺 RAR 清单与删 V5 依赖后运行完整性）。
- `EA-124-03` 原始工程不在需求访谈阶段修改 —— 流程约束，历史已遵守（非运行功能）。
- `EA-125-01` 仅 V5 专属文件不交接 —— 已证（old_implementation_payloads=0）。
- `EA-125-02` 非 V5 文件及原 Yande.re JS 按原字节交接 —— 待补证（RAR 缺失，source_archive_compared=false）。
- `EA-125-03` 不删真实项目文件、不对非 V5 文件擅改实现 —— 待补证（需逐文件 SHA-256）。
- `EA-125-04` 删除 V5 依赖后的运行与功能完整性另作实施验收 —— 待补证。

未读取禁读旧工程；未要求用户本轮提供素材；缺证如实保留。

### 1.4 标签来源优先级冲突（EA-1072 / EA-LAT-PRIORITY）

实测事实：

- `src/server/platform/source-priority-defaults.js:3-4`：image=`['Y','P','D']`，name=`['Y','D','P']`。
- `src/server/platform/priority.js:16-28`：tag 序由 image 序按“有分类图站优先一手站”重排（classified={Y,D,S,galleryBoorus}），默认得 tag=`Y,D,P`，注释为“标签先取有分类的图站，再取一手站”。
- `tests/unit/platform/priority.test.js:21-28` 明确断言 image Y>P>D、name/tag Y>D>P。
- `AGENTS.md §1` 记“图片、标签固定子序列 Y>P>D；名称 Y>D>P”。
- 后发裁决称“有分类类 Yande 标签优先一手站”（与实现 Y>D>P 一致，与 AGENTS §1 的标签 Y>P>D 冲突）。

处置（未擅改规则，登记待裁决）：

- 17 条涉及标签维序的条款（`EA-4-06`、`EA-6-02`、`EA-71-01`、`EA-71-03`、`EA-76`、`EA-514-02`、`EA-515-03`、`EA-516-05`、`EA-610`、`EA-611`、`EA-613`、`EA-844`、`EA-959`、`EA-1040`、`EA-1072`、`EA-1091`、`EA-LAT-PRIORITY`）恢复原文标签口径 `Y>D>P`（图片维保留已证实的 `Y>P>D`、名称 `Y>D>P`），在后发裁决依据列写入冲突说明，状态改为**待裁决**（不再计 PASS）。
- `EA-1072`：由“未实现”改为“待裁决（标签维序冲突；图片/名称维已实现，17/17 绿）”；前序报告的 17/17 绿仅证明图片/名称维与实现一致，不证明标签维冲突已解决。
- `EA-LAT-PRIORITY`：保留 AGENTS §1 原文，状态改为“待裁决（标签维序冲突：AGENTS §1 记 Y>P>D，实现/测试 Y>D>P）”。
- 未修改 AGENTS 或产品代码；规则本身待用户裁决。

### 1.5 路径与行号校正

- 79 处陈旧/不存在路径均核到真实文件后替换，共 108 处出现（`src/web/shell/tokens.js→tokens.json` 48、`tests/e2e/waterfall/paging.spec.js→24-paging.spec.js` 6、`ledger/rules.js→rules.jsonl` 34、`src/server/pinyin-table.js→pinyin-table.json` 4、`src/server/platform/accounts/browser.js→system-browser.js` 4、`src/web/waterfall/completion-refresh.js→refresh-channel.js` 2、`artifacts/B02/fill.js→fill.json` 3、`src/server/tag-cn.js→tag-cn.json` 1、`960-g-source-absent→960-gallery-sources` 1，以及设计目标 `waterfall-model.js`、待产出 `baseline-inventory.md` 加注“尚未实现/待产出”）。
- 10 处越界行号（4 个唯一引用）改为“原行号越界，现文件 N 行；待复验重新定位”，未猜测新行号：`review.js:483`（现305）、`backfill.js:78-91`（现48）、`sort-key.js:55`（现45）、`1105-exit.test.mjs:311`（现89）。
- 复查 reviewed CSV：陈旧路径残留 0。

### 1.6 204 条无 tests 引用逐项结论

逐项结论见 `notest-204-verdicts.json`（每条款：id、seq、当前状态、独立结论、精确证据或缺口、标记）：

| 结论 | 条数 | 说明 |
|---|---|---|
| 有效证据（缩写已解析） | 58 | `E/topbar`、`E/page-input`、`U/topbar-model` 等解析为真实测试文件且含该 seq 用例；已写入 reviewed CSV 实际证据 |
| 有效证据（用例标题已定位） | 34 | 按引号内用例标题在 `tests/` 逐文件定位到真实 `tests/...:行`；已写入实际证据 |
| 已合并→承载条款 | 5 | EA-612/1081/1082/1083/1085 随合并承载条款 |
| 索引/跟随行（随主seq） | 22 | `decision_ref`/互认/跟随行，不单独补证，随主 seq 复验 |
| 不涉及/失效登记 | 10 | 原始取消/失效/废弃登记 |
| 最新裁决·待所属阶段 | 42 | 非可运行证据，按阶段验收 |
| 非绿状态·按阶段待整改/待验收 | 19 | 未实现/待依赖/基准归档等，保持非绿 |
| 静态可运行检查（grep/工具） | 2 | 非行为用例，已加注、本轮未重跑 |
| 待补证（仅静态代码锚点） | 8 | 有价值代码/迁移字面，但缺独立可运行用例；状态降为“待补证·不得计 PASS” |
| 待补证（仅原件/文档） | 2 | 仅文档行号指向 |
| 待补证（124/125 历史原件缺失） | 2 | 拆分后已分别登记到 EA-124/125 各条（拆分后共 4 条证据缺口：EA-124-02、EA-125-02/03/04） |

### 1.7 仅原件/文档证据与高复用证据

- 以“实际证据以 JSON 路径开头且不含 tests/”复算得 54 条（前序报告“42”为子集口径）。逐项结论见 `doc-only-54-verdicts.json`：35 条在 204 核查中已解析到真实测试/跨批证据；2 条仍需补证；17 条为不涉及/未实现/最新裁决阶段项，不要求运行用例。未把“仅原件文档”当作通过证据。
- 高复用核查：对 `tests/` 文件按“被引用次数 / 该文件是否含对应 seq 用例”统计。最高 `tests/unit/web/task-state.test.js` 被 355 条引用、含 seq 命中 315（89%）；`task-page.spec.js` 198/175（88%）；`results-toasts.spec.js` 146/140（96%）；`results-toast-region.spec.js` 128/128（100%）。对引用≥5 条且 seq 命中<20% 的 24 个文件，涉及 138 条条款已在当前阶段加注“高复用证据待核对应断言”（`reuse-suspicious.json`）；未据此判 FAIL，列为阶段复验必核项。

## 2. reviewed 版本与双校验实跑

命令（PowerShell，仓库根）：

```powershell
node tools/verify-effective-acceptance.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance-reviewed.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage-reviewed.csv
node tools/verify-schedule.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance-reviewed.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage-reviewed.csv
```

实际结果（`verify-effective-reviewed.log`、`verify-schedule-reviewed.log`）：

- 退出码：`effective=0`、`schedule=0`。
- E0–E8 全 `PASS`：E0 原始规则账、E1 CSV/表头、E2 独立ID/状态/必填、E3 原始规则序号、E4 来源覆盖、E5 1120 覆盖、E6 19 历史后发、E7 引用/无孤立、E8 重复/元数据/全部覆盖处置。
- S1 行格式 55 项 PASS；S2 项内无重复 PASS；S3 跨项/跨批重复 PASS；S4 覆盖完整（漏 0、多 0）PASS；S5 批次表与项数 PASS；S6 历史过渡 SKIP（候选模式改用有效矩阵校验）。
- 两工具末行均注明仅结构校验，不代表语义审核或验收通过。

## 3. 完整计数守恒

| 项 | 数量 | 说明 |
|---|---|---|
| 原始账 | 1120 | ledger/rules.jsonl 唯一 seq |
| 原始处置 | 映射 1087 + 全部覆盖 6 + 重复 15 + 非验收元数据 12 = 1120 | 重复 = 原 9（1004–1008、1086–1089）+ 新合并 6（89、1081、1082、1083、1085、612） |
| 历史后发 | 19 | SUP-01…15、REQ-D019-1…4，全部映射 |
| 最新裁决 | 43 行 → 42 条唯一条款 | LAT-ADOPT-16 为采纳汇总不新增义务 |
| 来源覆盖行 | 1182 | 1120+19+43，未增删 |
| 处置合计 | 映射 1149 + 全部覆盖 6 + 重复 15 + 非验收元数据 12 = 1182 | 映射 1149 = 原始 1087 + 19 + 43 |
| 有效条款 | 2308 | 2309 − 6 合并 − 2 旧124/125 + 7 拆分 = 2308；按来源：原始 2247 + 历史后发 19 + 最新裁决 42 |
| 覆盖引用 | 2308 条均被 source-coverage 引用 | E7 PASS，无孤立条款 |

关键输入与输出哈希（`hashes-reviewed.json`）：

| 文件 | 字节 | SHA-256 |
|---|---|---|
| `effective-acceptance-reviewed.csv` | 3,267,684 | `6a6e594dcddbdb45ecb6f36bfb893229d1c4943bbe579832c758d2bf8621dd8f` |
| `source-coverage-reviewed.csv` | 100,380 | `eb87ee1c92b23ea20cbeb98f37f71ff5d9b3c7296a807eb862cb48d8aaf2dd77` |
| `semantic-review-ledger.jsonl` | 2,549,739 | `f10765930423ab96c0bf84b9ddb99738255aa8503b859bc162dd218f1c9b0732` |
| `notest-204-verdicts.json` | 121,032 | `4446fe2f21a8454fc966ff50cf54b135d818bcf8e70662fd77fca3343ed21d3d` |
| `doc-only-54-verdicts.json` | 19,700 | `5fc2e87b6a58424298c2328069703281e872662b60feecd4231f65a658e46bd3` |
| `corrections-log.json` | 9,234 | `dfa63bd99377a8d5666ddd94f70f5e5caa1ca2c6478c85b2688b715935d77174` |

## 4. 剩余待裁决 / 待补证 / 待验收

- **待用户裁决（17 条）**：标签维序 Y>P>D（AGENTS §1）与 Y>D>P（原文、实现、测试、类 Yande 标签优先一手站）冲突。涉及条款见 1.4 列表；`EA-1072`、`EA-LAT-PRIORITY` 不再标绿。
- **待补证（14 条）**：204 项核查后 10 条（8 条仅静态代码锚点缺行为用例、2 条仅文档指向）+ 124/125 拆分后 4 条证据缺口（EA-124-02、EA-125-02/03/04：两份 RAR 缺失，非 V5 原字节、逐文件 SHA-256、删 V5 依赖后运行完整性）；EA-124-03 为流程约束历史已遵守。
- **非绿待阶段**：未实现 33 条（含 28 条纯未实现 + 变体）、待依赖/基准归档/红态等按原状态保留；最新 42 条款无一条计 PASS。
- **待核（不判 FAIL）**：138 条高复用证据需在阶段复验确认对应断言；10 处越界行号降为文件级待重新定位。

## 5. 是否满足切换前提

- **已满足**：逐条语义核查（2308 条款 + 1120 seq 逐源记录）、重复合并与保留依据、124/125 独立义务与缺口、204/54 条逐项结论、路径/行号校正、双校验器本轮实跑通过、计数与哈希守恒。
- **未满足**：不存在“全部无待裁决、无待补证”的干净状态——标签维序 17 条待用户裁决，124/125 等 12 条待补证。按五项最高要求“功能完整”与“不宣称未核查义务已验收”，这些条款不得在切换后计为通过。
- 建议：主控核对本轮交付真实性后，先由用户裁决标签维序（或明确决定接受现行实现 Y>D>P 并更新 AGENTS §1 与规则文本）；再按用户授权处理正式切换，切换时将待裁决/待补证状态一并带入维护台账。本单未提前切换共享矩阵、未发布。

## 6. 证据文件清单

候选目录 `D:\tmp\r275-full-grill-acceptance-rebuild-20261219\`：

- `effective-acceptance-reviewed.csv`、`source-coverage-reviewed.csv`（reviewed 候选，原候选保留）
- `semantic-review-ledger.jsonl`（2308 条款 + 1120 seq 逐条语义复核账）
- `notest-204-verdicts.json`（204 条无 tests 逐项结论）
- `doc-only-54-verdicts.json`（54 条仅原件/文档结论）
- `corrections-log.json`（36 项纠偏差异：标签恢复 16+1、合并 6、保留组 8、拆分 1、路径/行号、204 分类、高复用）、`build-stats-reviewed.json`
- `review/fidelity2.json`、`review/rewrites.json`、`review/rewrites-flat.tsv`、`review/struct3.json`、`review/notest-evidence.tsv`、`review/reuse-suspicious.json`、`review/numeric-loss-true.json`、`review/diff-loss-scan.json`
- `verify-effective-reviewed.log`、`verify-schedule-reviewed.log`、`hashes-reviewed.json`
- 既有原始中间件 `review/struct-audit.json`、`review/audit-fidelity.json`、`review/audit-class.json` 等保留未动

原始依据：`ledger/rules.jsonl`（1120）、`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`（16 项统一裁决、维护验收表、最新命名/短链/优先级/禁 K 裁决）、`report-group-full-grill-acceptance-rebuild.md`、`report-group-agents-validator-alignment.md`。

## 7. 未做与边界

- 未运行产品测试（仅沿用前序报告的 EA-1072 17/17 实测记录并核对源码/测试断言；本轮只运行校验器与只读结构比对脚本）。
- 未改产品/测试/工具/共享矩阵/配置/原始包；未读取禁读旧工程；未构建、未启动服务、未做生产运行/实机；未提交；未派子任务。
- 逐条语义核查基于“原文包含 + 改写清单逐项核对 + 数值/否定/引用缺失扫描 + 低覆盖 seq 人工复核”；291 条 reviewed-diff 的概括性改写未逐字重写为原文，属已登记裁决改写或摘要，风险已通过缺失扫描与标注控制。
