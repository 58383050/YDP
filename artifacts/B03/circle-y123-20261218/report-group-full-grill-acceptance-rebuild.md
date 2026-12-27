# 1120 条有效验收矩阵重建：最终交付核查报告（B03 / Group high）

- 日期：2026-12-19
- 额度模式：消耗额度链（用户裁定，台账已登记）
- 性质：只读核查 + 候选数据语义抽检；未切换共享矩阵、未改产品/测试/工具、未提交、未派子任务
- 候选目录：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\`
- 报告路径：`artifacts/B03/circle-y123-20261218/report-group-full-grill-acceptance-rebuild.md`

## 0. 结论摘要

候选矩阵**结构完整、双校验器本轮实跑通过**，可作为切换基线；但**语义核查发现 5 类缺口**，其中 2 类影响“独立义务独立状态”，1 类影响证据可运行性。按五项最高要求，**当前不满足“功能完整”与“同一事实不重复表示”**，建议**有条件切换**：先处置 P1 两项，再切换共享矩阵。

- 通过：2309 条有效条款、1182 来源覆盖（1120 原始 + 19 历史后发 + 43 最新裁决），原始 1120/1120、历史后发 19/19，无孤立条款，9 条重复/12 条元数据/6 条全部覆盖均有登记去向。
- 通过：`verify-effective-acceptance.mjs` E0–E8 全 PASS，退出码 0；`verify-schedule.mjs` S1–S5 全 PASS、S6 按候选模式 SKIP，退出码 0。
- 缺口：8 组源记录原文逐字相同却各自成条且标“映射”，未按重复处置（P1-A）。
- 缺口：`EA-1072` 状态“未实现”与 `EA-LAT-PRIORITY`“已裁定待复验”矛盾；本轮实跑其 5 个引用测试 **17/17 全绿**，确属状态陈旧（P1-B）。
- 缺口：124/125 历史证据缺口属实（原始包无 RAR，`source_archive_compared=false`），候选已如实登记，但需合法补证路径（P2）。
- 缺口：79 处证据路径陈旧/不存在（其中 `tokens.js`→`tokens.json` 占 48 处），10 处行号越界，204 条无测试证据（P2）。
- 缺口：证据高度复用（`tests/unit/web/task-state.test.js` 被 355 条条款引用），存在“一条测试撑多条独立义务”的语义风险（P3）。

## 1. 实际候选与版本事实

| 文件 | 字节 | SHA-256 |
|---|---|---|
| `effective-acceptance.csv` | 3,240,822 | `ce7675e9913318683d4e2f46b36c8464725eeba5aebc46dc98ba8c25d3f9421e` |
| `source-coverage.csv` | 99,143 | `7de56687d42b565a4f2d9a9737c48d59ea0cbd67685d5a56cf7b5867bec7a971` |
| `build-stats.json` | 305 | `74b9b6155f1bf72e2eda0607ebde452512e19bd409d797316d7ec6e8ae0035fa` |

`build-stats.json` 实际内容：`clauses=2309`、`originalMapped=1093`、`dup=9`、`metadata=12`、`covered=6`、`coverageRows=1182`、`coverageLatest=43`、`coveragePost=19`、`coverageOriginal=1120`。

候选为 13 列有效矩阵 + 6 列来源覆盖，与 `tools/lib/effective-acceptance.mjs` 机读契约一致。共享矩阵 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` **未改动**（仍为原 536+19 历史增强版）。

## 2. 双校验实测（本轮重跑，非引用旧日志）

命令（PowerShell，仓库根）：

```powershell
node tools/verify-effective-acceptance.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage.csv
node tools/verify-schedule.mjs --effective D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance.csv --coverage D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage.csv
```

实际结果（`verify-effective-rerun.log`、`verify-schedule-rerun.log`）：

- 退出码：`exit1=0`、`exit2=0`。
- E0 原始规则账 PASS；E1 有效矩阵 CSV/表头 PASS；E2 独立ID/状态/必填 PASS；E3 原始序号引用有效 PASS；E4 来源覆盖类别/处置 PASS；E5 1120 源记录完整覆盖 PASS；E6 19 历史后发覆盖 PASS；E7 条款引用有效且无孤立条款 PASS；E8 重复/元数据/全部覆盖处置约束 PASS。
- S1 行格式 55 项 PASS；S2 项内无重复 PASS；S3 跨项/跨批重复 PASS；S4 覆盖完整（漏 0、多 0）PASS；S5 批次表与项数 PASS；S6 后发需求对应 SKIP（候选模式改用有效矩阵校验，旧 555 行仅历史）。
- 两工具末行均明示“仅结构校验，不代表语义审核或验收通过”。

## 3. 覆盖与映射守恒

来源覆盖 1182 行 = 1120 原始 + 19 历史后发 + 43 最新裁决，无缺行。

原始 1120 处置分布：

- 映射 1093 行（逐源映射，多义务按原文条目拆为 `EA-<seq>-NN`）。
- 全部覆盖 6 行：seq 9、21、74、720、842、958，均映射到最新裁决条款（如 seq 9/842/958 → `EA-LAT-NO-KONA`；seq 21 → `EA-LAT-M04-01`；seq 74 → `EA-LAT-M04-05`；seq 720 → `EA-LAT-M03-03`），说明有替代去向。
- 重复 9 行：seq 1004–1008、1086–1089，`ledger dupOf` 指向 seq 119–123、102–105，说明为 UI_CHOICES/DOMAIN_LOCKED 的显式重复记录，有真实理由。
- 非验收元数据 12 行：seq 1109–1120，为 `authority`/`release`/`policy` 等效力元数据，非独立产品义务。

守恒校验：27 个未直接成条的 seq（9、21、74、720、842、958、1004–1008、1086–1089、1109–1120）恰好等于 6+9+12，无静默丢失。1120 个 seq 中 1093 个直接映射、27 个有处置去向，合计 1120。

历史后发 19 行（SUP-01…15、REQ-D019-1…4）全部映射为独立 `EA-` 条款，状态均为“历史已实现·待本轮复验”。最新裁决 43 行全部落到有效条款，无悬空 ID。

## 4. 最新裁决覆盖核查

43 行最新裁决 = 16 项统一裁决（`LAT-ADJ-01…16`）+ 21 组维护项目（`LAT-M02-01…M06-04`）+ 4 项独立约束（`LAT-NAMING`、`LAT-SHORTLINK`、`LAT-PRIORITY`、`LAT-NO-KONA`）+ 1 项门禁（`LAT-GATE`）+ 1 行采纳汇总（`LAT-ADOPT-16`，引用已列 16 条，不新增义务）。

逐字核对 16 项统一裁决与台账 `pending-user-requirements-20261219.md` 第 22–43 行：场景与裁定文本一致，无改写、无扩义。

重点裁决落地情况：

- **类 Y 命名**：`EA-LAT-NAMING` 明确 Y=yande.re、D=danbooru、R34=rule34、G=gelbooru、S=sakugabooru，单空格、标签字典序、240 字节、隐藏标签删除、未知分类全保留、历史改名/mpkg 同步；状态“未实施产品整改·待第三阶段补测”，与台账一致。
- **隐藏标签删除/未知分类全保留**：已写入 `EA-LAT-NAMING` 正文，未丢失条件与例外。
- **Pixiv 可信短链核实 UID**：`EA-LAT-SHORTLINK` 要求跳转后核实合法主页/真实 UID 才绑定，网络失败/循环提示不可达；状态“已授权整改·待独立复验”。
- **来源优先级 Y>P>D / Y>D>P**：`EA-LAT-PRIORITY` 已裁定待复验；实际 `src/server/platform/source-priority-defaults.js:3-4` 为 `['Y','P','D']` 与 `['Y','D','P']`，代码属实。
- **禁止 Konachan(K)**：`EA-LAT-NO-KONA` 已裁定；`src` 检索无适配器，仅有测试夹具中出现 `konachan.com` 字面（`tests/integration/platform/594-gallery-native.test.mjs:53` 用于断言 KONACHAN 格式不存在），不构成产品入口。
- **jfif 不适配**：未单列条款，属用户“以后自行替换、此轮不额外适配”的负向范围，未制造假义务，合理。

## 5. 124/125 历史证据缺口专项

原始义务（`ledger/rules.jsonl` seq 124/125，G-CAND-131/132）：

- seq 124：旧版外壳及专属代码、历史说明不进入核心交接；保留所有已确认非 V5 功能；原始工程不在访谈阶段修改。
- seq 125：仅 V5 专属文件不交接，其他真实源码（两份 RAR 所含非 V5 文件及原 Yande.re JS）按原字节交接；删除 V5 依赖后的运行与功能完整性另作实施验收。

候选登记：`EA-124`、`EA-125`，状态“证据缺口·待历史原件核验（非产品运行功能）”，历史状态“不涉及”。

实测事实：

- `_intake/R275_D018_package.zip` 共 102 条目，`Get-ChildItem` 与 zip 条目枚举均**无 `.rar`/`.7z`/内层 `.zip`**，包内不含两份 RAR。
- 包内核查输出：`files=102`、`G=536`、`nonG=572`、`byte_preserved_entries=38`、`zip_compared=true`、`old_implementation_payloads=0`、**`source_archive_compared=false`**（`_intake/extracted/R275_D018/核查R275.py:77`；`artifacts/B05/m2-second-review-r1.md:151` 同值）。
- 旧 `stage2-reconcile-report.md:182–183` 的“不涉及”仅是 B05 批次分类，不是 124/125 的验收通过证据。

结论：**已证**包检查与 38 条字节保留、`zip_compared=true`、`old_implementation_payloads=0`；**未证**两份 RAR 非 V5 文件清单、逐文件原字节对照、原 Yande.re JS 独立字节比对、删除 V5 依赖后的运行完整性。候选如实登记缺口，未伪造覆盖，符合要求。

合法补证方式（不读禁读旧工程）：取得原始交接的两份 RAR 只读副本 → 列出 V5 专属/非 V5 清单 → 对非 V5 文件逐文件 SHA-256 与原 Yande.re JS 比对 → 另立“删除 V5 依赖后的运行/功能完整性”实施验收项。补证前 `EA-124/125` 保持“证据缺口”，不得计 PASS。

## 6. 语义核查发现（按严重度）

### P1-A：8 组源记录原文重复却各自成条（影响“独立义务独立状态”）

以下 seq 对/组的 `ledger/rules.jsonl` 原文逐字相同（仅 `choice`/`title` 头不同），但候选均标“映射”并各自生成独立 EA：

| 组 | seq | 候选条款 |
|---|---|---|
| 下载 32MiB | 89 / 1066 | `EA-89` / `EA-1066` |
| Pixiv 启动查新 | 90 / 1081 | `EA-90` / `EA-1081` |
| Pixiv 缓存回收 | 91 / 1082 | `EA-91` / `EA-1082` |
| Pixiv 8 口 | 92 / 1083 | `EA-92` / `EA-1083` |
| 详情 LIFO | 97 / 1085 | `EA-97` / `EA-1085` |
| 设计登记 947 源码 | 370 / 371 / 372 / 373 / 374 | `EA-370-05` / `EA-371-04` / `EA-372-04` / `EA-373-04` / `EA-374-04` |
| 旧规则以 Q216 为准 | 596 / 597 / 600 | `EA-596` / `EA-597` / `EA-600` |
| 标签展示沿用旧版 | 612 / 1040 | `EA-612` / `EA-1040` |

`ledger` 的 `dup` 标志只标了 9 条 UI/DOMAIN 重复，未标这 8 组。候选照单全收，导致同一事实在多处重复表示，违反最高要求第 5 项；同时同一义务出现不同状态（如 `EA-90` 历史已实现 vs `EA-1081` 待依赖；`EA-97` 历史已实现 vs `EA-1085` 未实现；`EA-612` 未实现 vs `EA-1040` 待依赖），违反“独立义务独立状态”的一致性。

处置建议：由主控裁决这 8 组是否确为同一义务。若是，`source-coverage` 标“重复”、`替代条款ID` 指向承载条款，被替代条退出有效矩阵；若否（例如确为不同来源文件的同文记录），须在 `说明` 写明差异依据，不能只写“原文单条映射”。

### P1-B：EA-1072 状态与最新优先级裁决矛盾（已实证为陈旧状态）

- `EA-1072`（seq 1072）原始文本为“P>Y>D”，候选已按 `LAT-PRIORITY` 改写为 Y>P>D / Y>D>P 并注明依据，正文正确。
- 但状态仍写“未实现”，而 `EA-LAT-PRIORITY` 同一事实写“已裁定·待本轮复验（已为 Y>P>D 与 Y>D>P）”，同一事实两种状态。
- 本轮实跑 `EA-1072` 证据列全部 5 个测试文件，**17/17 通过、0 失败**（命令：`node --test tests/unit/platform/priority.test.js` 7/7；`node --test tests/integration/settings/515-save-takes-effect.test.mjs tests/unit/platform/76-new-source-tail.test.mjs tests/unit/download/71-source-priority-no-preview-fallback-state.test.js tests/unit/platform/adapters-registry.test.js` 10/10）。
- 其中 `priority.test.js:22` 断言“图片 Y>P>D、标签与名称 Y>D>P”，`priority.test.js` 另断言“K（pending_verification）不冒充可用”，覆盖最新裁决的正例与负例。
- 结论：代码与测试均已实现，`EA-1072` 的“未实现”是陈旧状态，不是真实红态。建议改为“历史已实现·待本轮复验”，与 `EA-LAT-PRIORITY` 对齐。

### P2-A：124/125 证据缺口

见第 5 节。候选登记正确，但缺证属实，不得在切换时计 PASS。

### P2-B：证据路径陈旧与行号越界

10,703 处证据引用中 79 处路径不存在，10 处行号越界。已核实为历史重命名/版本漂移，非证据凭空编造，但会误导复验：

| 引用 | 次数 | 实际对应 |
|---|---|---|
| `src/web/shell/tokens.js` | 48 | 实际为 `src/web/shell/tokens.json`（`ExitConfirmDialog.vue:18` 等导入） |
| `tests/e2e/waterfall/paging.spec.js` | 6 | 实际为 `tests/e2e/waterfall/24-paging.spec.js` |
| `ledger/rules.js` | 5 | 实际为 `ledger/rules.jsonl` |
| `src/server/pinyin-table.js` | 4 | 实际为 `src/server/pinyin-table.json`（`search-match.js:10` 读取） |
| `src/server/platform/accounts/browser.js` | 4 | 实际为 `system-browser.js` / `pixiv-browser-home.js` |
| `src/web/waterfall/completion-refresh.js` | 2 | 实际为 `src/web/waterfall/refresh-channel.js` 等 |
| `src/server/tag-cn.js` | 1 | 实际为 `src/web/waterfall/tag-cn.js` 与 `src/server/tag-cn.json` |
| `artifacts/B02/fill.js` | 3 | 实际为 `artifacts/B02/fill.json` |
| `artifacts/B01/baseline-inventory.md` | 3 | 文件不存在（`artifacts/B01/` 仅 fill/open-gaps/recheck/rule-table/remap-proposal） |
| `src/web/waterfall/waterfall-model.js` | 1 | 文件不存在（`EA-652` 本身即“未实现”） |
| `tests/unit/b12/960-g-source-absent.test.mjs` | 1 | 实际为 `tests/unit/b12/960-gallery-sources.test.mjs` |

行号越界示例：`src/server/attribution/review.js:483`（现 305 行）、`src/server/platform/works/backfill.js:78`（现 47 行）、`src/server/waterfall/sort-key.js:55`（现 44 行）、`tests/integration/lifecycle/1105-exit.test.mjs:311`（现 88 行）。

处置建议：切换前做一次机械路径校正（只改引用，不改义务与状态），对 `artifacts/B01/baseline-inventory.md`、`waterfall-model.js` 等确实不存在的证据，改为“未实现/无落点”或补真实文件，不得保留假路径。

### P2-C：204 条无测试证据

204 条 `实际证据` 不含任何 `tests/` 引用，其中 109 条仍标“历史已实现·待本轮复验”，26 条“未实现”，16 条“已裁定待阶段验收”。这些条款只有代码位置或原始 JSON 行号，缺少可运行证据，按最高要求第 1 项不能直接计 PASS；作为“待本轮复验”状态是诚实的，但切换后必须逐条补跑或降级为“待补证”。

另有 878 条证据以原始 JSON 行号开头，其中 836 条同时含测试引用，42 条仅 JSON/文档，需在阶段复验时补可运行证据。

### P3：证据复用与“一条测试撑多条义务”

单文件被引用次数最高：`tests/unit/web/task-state.test.js` 355 次、`tests/e2e/dashboard/task-page.spec.js` 198 次、`results-toasts.spec.js` 146 次、`results-toast-region.spec.js` 128 次。这些多为同一测试文件内不同用例/行号，属正常复用；但需在阶段复验时确认每个 seq 至少有一个语义对应用例，不能以“同文件被引用”代替“该义务被断言”。本报告不将其判为 FAIL，列为 WARNING。

## 7. 非绿状态分布（切换后待办的真实账）

2309 条聚合状态：

| 类别 | 条数 |
|---|---|
| 历史已实现·待本轮复验（含带括注变体） | 2155 |
| 待依赖·未验收（@B02/B04/B05/B06/B07/未标） | 58 |
| 未实现 / 未实现待整改 | 36 |
| 已裁定·待所属阶段验收 | 18 |
| 不涉及 | 12 |
| 基准归档·待启用复验 | 9 |
| 待整改 / 未实施产品整改 | 8 |
| 红态/待补验未验收 | 7 |
| 证据缺口（124/125） | 2 |
| 未执行（构建/全量/实机） | 2 |
| 进行中·未验收 | 1 |
| 已授权整改·待独立复验（短链） | 1 |

最新 43 行对应 42 个唯一条款：16 条“已裁定·待按所属阶段验收”，其余为基准归档/红态/未实现/未执行/已授权整改，**无一条已验收 PASS**。这与“最新裁决尚未落地”的事实一致，未虚报。

12 条“不涉及”均为旧规则失效、用户取消或 DEFERRED 的登记项（seq 596/597/600/788/817/896/1011/1060/1075/1076/1077/1101），有原文依据，非偷删。

## 8. 五项最高要求逐项判定

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **不通过（待补证）** | 结构 1120/1120 完整；但 204 条无测试证据、42 条仅 JSON/文档证据、124/125 缺证，不能声称“每条有效独立义务均有可运行证据”。EA-1072 已实测 17/17 绿，可作为“状态陈旧可被实证纠正”的样例。 |
| 2 模块化 | 本单未改产品/测试，不适用新改动；存量结构核查不在本单范围 | 派单限定文档与结构验证；未做 export-contract/调用面核查。 |
| 3 禁止补丁套补丁 | 未发现候选引入覆写/旁路；但 8 组重复义务属“同一事实多处表示”，接近第 5 项问题 | 第 6 节 P1-A。 |
| 4 禁止给不存在的东西加判定 | 未发现新增无调用方公开面 | 候选为数据表，不含产品代码。 |
| 5 良好修改空间 | **不通过** | 8 组原文重复各自成条、同一事实两种状态（EA-1072 vs EA-LAT-PRIORITY），违反“同一事实不得在多处重复表示”。 |

## 9. 切换建议（交主控裁决）

**建议：有条件切换**，顺序如下：

1. 先处置 P1-A（8 组重复源记录）与 P1-B（EA-1072 状态统一）。这两项是业务账正确性问题，不改会污染后续阶段验收。
2. 机械校正 P2-B 的 79 处陈旧路径与 10 处越界行号（只改引用文本，不改义务、状态、证据语义）；`EA-1072` 改状态并保留其 17/17 实测记录。
3. 切换共享矩阵，同时保留旧 536+19 为历史证据，不删除。
4. 切换后把 204 条无测试证据、42 条仅 JSON 证据、124/125 缺口、8 组重复处置结果登记到维护台账，作为下一阶段补证清单。

若主控决定“先切换、后补语义”，则必须在台账明确标注：本次切换仅代表**结构基线切换**，不代表 2309 条义务已验收；`EA-124/125` 与 204 条无测试证据不得计 PASS。

## 10. 未做与边界

- 未逐条通读 2309 条全文（派单要求少量读取、逐段补证）；本报告基于结构统计 + 定向抽检 + 关键裁决逐字核对。
- 未运行产品测试、未构建、未启动服务、未实机验收（派单限定）。
- 未修改候选 CSV、未切换共享矩阵、未改工具/测试/产品、未提交、未派子任务。
- 未读取或运行禁读旧工程；124/125 仅使用包内与现有原始证据。
- 语义抽检覆盖：16 项统一裁决逐字、43 行最新裁决落位、8 组重复文本、124/125 证据链、79 处路径、10 处行号、204 条无测试证据、状态分布与守恒；另实跑 EA-1072 的 5 个引用测试（17/17 绿）。

## 11. 证据文件

- 候选：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\effective-acceptance.csv`
- 覆盖：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\source-coverage.csv`
- 统计：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\build-stats.json`
- 本轮校验日志：`D:\tmp\r275-full-grill-acceptance-rebuild-20261219\verify-effective-rerun.log`、`verify-schedule-rerun.log`
- 原始包核查：`_intake/extracted/R275_D018/核查R275.py:77`
- 历史复核：`artifacts/B05/m2-second-review-r1.md:151`、`artifacts/acceptance/stage2-reconcile-report.md:182–183`
- 最新裁决台账：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`（第 22–43 行统一裁决、第 45–47 行重建状态、第 107 行短链授权、第 160 行下载命名最新裁决）

## 12. 待裁决

1. 8 组原文重复的 seq（89/1066、90/1081、91/1082、92/1083、97/1085、370–374、596/597/600、612/1040）是否确为同一义务？若确认，由谁执行 source-coverage 改“重复”与替代指向？
2. `EA-1072` 状态统一为“历史已实现·待本轮复验”是否认可？
3. 是否接受“有条件切换”：先改 P1、再切换、P2 路径校正同轮完成？
4. 124/125 的两份 RAR 原始副本是否可由用户提供只读路径，以便完成逐字节补证？
