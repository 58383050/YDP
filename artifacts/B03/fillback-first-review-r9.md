# B03 账目回填 r9 · 一审结论

**FAIL / 4 阻断** — 复算哈希（5/5 与候选表一致）：`fill.json 6102b0dbd3c1` ｜ `CSV 8ad2593dce49` ｜ `rule-table.md 7e23cefc7247` ｜ `fillback-196-classification.csv ba8a8b7a4f4c` ｜ `fillback-fix-report-r9.md fbd0adc899d5`。全程只读，未改任何文件；不采信报告自述，下列数字均为本轮实跑。

| 对象 | 本轮复算前 12 位 | 候选表 | 结论 |
|---|---|---|---|
| fill.json | 6102b0dbd3c1 | 6102b0dbd3c1 | 一致 |
| G_需求到新实现_验收矩阵.csv | 8ad2593dce49 | 8ad2593dce49 | 一致 |
| rule-table.md | 7e23cefc7247 | 7e23cefc7247 | 一致 |
| fillback-196-classification.csv | ba8a8b7a4f4c | ba8a8b7a4f4c | 一致 |
| fillback-fix-report-r9.md | fbd0adc899d5 | fbd0adc899d5 | 一致 |

## 一、B7 / B8 闭合表（含反向核）

| # | seq | status | 缺席证明复现 | 保留载体 / 三列登记 | 反向核（是否放过真入口） | 判定 |
|---|---|---|---|---|---|---|
| B7 | 10 | 已实现 | `grep -rniE "批量(粘贴\|识别\|入库)\|pasteMany\|batch.?paste\|bulk.?add" src/` → **exit=1，0 命中** ✓ | 报告 §1 + fill ev 登记「源 seq 10｜目标 seq 3、144｜B02」；`BATCH_PLAN.csv:4` = `3,G-CAND-03,…,B03`、`**:145`** = `144,G-CAND-151,…,B03`、`**:11**`** = `10,G-CAND-14,…,B03` → **目标 seq 归属 B03，登记批 B02 与表不符**；`fillback-fix-report-r9.md:35` 自认「URL 字段生产接线随账号主页 URL 权威字段归 B02」 | 宽扫 `批量\|pasteMany\|batch.?paste\|bulk.?add` 仅 2 处注释（`path-config.js:51`、`scanner.js:68` 均为「不触发批量删除」）；`ReviewItem.vue:220 .split(',')` 是审核工作台参与者 ID 解析，非批量画师入口 → **未放过批量入口**；但 URL 半边本批未交付 | **未闭合** |
| B8 | 45 | 已实现 | `grep -rniE "画师根目录\|openRoot\|资源管理器\|shell.open\|explorer" src/` → **exit=1，0 命中** ✓ | `BATCH_PLAN.csv:697` = `696,GM-114,GM_F07.json,B05,file:GM_F07.json`，登记「源 45｜目标 696｜B05」与表一致 ✓ | `library/routes.js:38 POST /api/library/root` 字面含 `/root`，实为 `pathConfig.stageRoot/commitRoot`（seq 578/580 路径切换），非打开画师根目录；报告「library 路由五端点均无根目录/资源管理器端点」表述不精确但结论成立 → **未放过根目录入口** | **闭合**（证据表述有观察项） |

**反向核关键答复（用户 §三.1）**：`seq 10` 把「URL 生产接线」推向 B02 后 **(甲) 不成立**。逐字原件 `G_CURRENT_EFFECTIVE_CLEAN.json` G-CAND-14：「不新增一次粘贴多个不同画师的主页链接并批量识别、预览或入库的专门功能，**维持旧版单次输入一位画师的主页/作品URL或编号，经核验后识别、人工处理歧义并入库的既有能力**。」义务①否定型可由缺席可证履行；义务②「维持…既有能力」在新工程里是必须落地的正向能力（含「入库」持久化），缺席证明只证明「没新增批量入口」，不证明「既有能力已落地」。报告自认 URL 半边归 B02、且三列登记的最终批 B02 与 `BATCH_PLAN.csv` 的 B03 归属冲突 → 按 D (甲)「载体须在 `BATCH_PLAN.csv` 指名批次」不成立，`已实现` 应降为 `未实现` 或 `待依赖`。

CSV 两行实测：`G-CAND-14` / `G-CAND-50` 状态 `已实现/已验收`，实现位置长 189/177、证据长 81/87，三列全非空，残留 `未实现/未设计/待依赖/B04/未验收` 字样 **0**；全表仅这 2 行含 `r9/B7/B8` 字样。

## 二、归类表机读比对（B9 方法）

| 项 | 实测 | 要求 | 结论 |
|---|---|---|---|
| 数据行数 | 196 | 196 | ✓ |
| seq 集合 | 196 唯一，与 fill 完全相同（归类表有 fill 无 0；fill 有归类表无 0），范围 3—1028 | 一列不漏 | ✓ |
| obligation_type | {乙 175, 甲 16, 甲+乙 5, 不涉及 0} | ⊆ {甲,乙,甲+乙,不涉及} | ✓ |
| status_now ≠ fill | **0 行**（待依赖 20 / 已实现 43 / 未实现 133 三值逐行同） | 0 | ✓ |
| changed_r8 | {状态 6, loc 8, 空 182} | — | — |

**抽核 28 行明细**（覆盖 10/11/12/26/45/56/63/67、146/147/573、151/152/155—160/164/165/167/168/171，另加 537/129/555/587）：

| seq | 类型 | status_now | judge_basis 原文 | carrier_or_chain 落地 |
|---|---|---|---|---|
| 10 | 甲 | 已实现 | 逐字，句中截断「…既有能→力」 | 缺席证明 0 命中；首个 `routes.js:2` 为注释行 |
| 11 | 甲 | 已实现 | 逐字（句末。） | `001_identity.sql:2` |
| 12 | 甲 | 已实现 | 逐字 | `001_identity.sql:48` |
| 26 | 甲+乙 | 未实现 | 逐字，截断「…其他名称」→别」 | —（无代码，悬停未交付） |
| 45 | 甲 | 已实现 | 逐字 | 缺席证明 0 命中；枚举 `:46-47` 不穷尽 |
| 56 | 甲 | 已实现 | 逐字 | `001_identity.sql:2` |
| 63 | 甲 | 已实现 | 逐字 | 缺席证明 |
| 67 | 甲 | 已实现 | 逐字 | `001_identity.sql:2` |
| 146 | 乙 | 已实现 | 逐字，截断 | `probe-plan.js:18` 符号行，生产链 ✓ |
| 147 | 乙 | 已实现 | 逐字，截断 | `probe-plan.js:18` 符号行，生产链 ✓ |
| 573 | 甲 | 已实现 | 逐字 | `scanner.js:33-36` 生产链 |
| 151 | 乙 | 未实现 | 逐字，截断 | `probe-plan.js:74/:84` 符号行 ✓ |
| 152 | 乙 | 未实现 | 逐字 | `probe-verdict.js:16` **注释行** |
| 155 | 乙 | 未实现 | 逐字 | `probe-verdict.js:13` 注释行 |
| 156 | 乙 | 未实现 | 逐字 | `probe-verdict.js:30` 注释行 |
| 157 | 乙 | 未实现 | 逐字 | `probe-verdict.js:34` 注释行 |
| 158 | 乙 | 未实现 | 逐字 | `platform/profile.js:1` 注释行 |
| 159/160/168 | 乙 | 未实现 | 逐字 | `probe-runner.js:20/:37` 注释行 |
| 164/167/171 | 乙 | 未实现 | 逐字 | `human-actions.js:50/:91` 注释行 |
| 165 | 乙 | 未实现 | 逐字 | `probe-runner.js:47` 代码行 |
| 537 | 甲 | 已实现 | 逐字 | `binding.js:103` **注释行** |
| 129 | 甲+乙 | 未实现 | 逐字，截断 | 缺席证明 + UI 载体未交付 |
| 555 | 甲+乙 | 未实现 | 逐字 | `routes.js:2-3` 注释行 |
| 587 | 甲+乙 | 待依赖 | 逐字 | 缺席证明 + `verifyPresence` 生产链 |

机读全量结论：`judge_basis` 引文在 02 原件全文中 **196/196 逐字命中（0 改写）**，但 **122/196 引文在句中截断**（非完整关键句），196 行尾句只 5 种模板（124 行「(乙) 正向行为无生产调用链 → 未实现」／27「(乙) 本批有生产调用链」／20 待依赖模板／16 甲模板／9 同文差异模板），**无逐行差异**。43 条 `已实现` 的 carrier：符号行 6、其他代码行 14、注释行 23、空行 2、无 `文件:行` 3。

**151 族**：13 条全为 `未实现`，13 条 ev 全带三列登记（目标 seq 614/616｜B04），逐字原件 ✓。生产链实测：`createProbeRunner` 在 `account-health/routes.js:12` 构造、`:13` 返回 `services`，而 `createAccountHealthRoutes` 于 `:23` 只解构 `{repo, clock, publish}`；`src/` 内 `runner` 共 4 处出现（6/12/13 行 + `http-get.js:1` 注释），`main.js:33` 之后无任何 `health.runner` 使用 → `runProbe` 生产调用方 **0**，`applyProbeResult/recoverByProbe/autoCheckPaused/classifyObservation/parseRetryAfterMs/planAfterVerdict` 均只经 `probe-runner.js` 可达。**未发现 151 族某条实际有生产调用链**，此项 B9 子项闭合 ✓。

**146/147**：归类表已标 `乙` + 「本批有生产调用链（判据 D）」，报告 §3 L92 亦明确「依据是 (乙) 生产链判定，不是注记豁免」；链实测成立（`routes.js:39 commitAction` → `human-actions.js:40 decideAction` → `:16 initialPlan` → `probe-plan.js:18 stageIntervalMs`）。但 **fill.json 的 ev 仍是 r8 原文**：`146` 含「显式排除调度器…按原文不做调度器即满足」、`147` 含「按原文不实施调度器即满足」，两行 `(乙)`=False、`判据 D`=False、`注记豁免结论`=True → D「How to apply：『已实现』行的 ev 必须能看出走的是哪一支」未落实。

## 三、B9 判据 D 的评价：**不成立**（不足以让每条 `已实现` 可验证、可回查）

D 的分类框架本身与逐字原件不冲突：G-CAND-14/50 的义务确由「不新增/不增加」+「维持/继续有效」构成（甲）；G-CAND-153 末句「本轮仅更新Grill需求文件，不修改或启动任何原始源码」、G-CAND-154 末句「只记录需求，不实施调度器」确为写作状态注记，D 判其不豁免、不禁止，与原件一致；151 族 7 天复检/404-410/作废审计/24h 冷却属正向行为，按 (乙) 判 `未实现` 正确。**但落地有三处让未交付行通过**：

1. **seq 10（G-CAND-14）** —— 引原件逐字「维持旧版单次输入一位画师的主页/作品URL或编号，经核验后识别、人工处理歧义并入库的既有能力」。整句被归 (甲) 保留型而豁免生产调用链，URL 半边本批未接线（报告 §1 自认归 B02），三列登记批次与 `BATCH_PLAN.csv` 矛盾 → `已实现` 不可验证。
2. **seq 169（G-CAND-177）** —— 归类表判 `乙 / 已实现`、carrier `probe-plan.js:8`；逐字原件「24小时门控仅在人工"正常/可用"成功持久化后生效；保存其成功生效时间，软件重启后仍能基于现有已保存时间与电脑当前系统时间计算滚动24小时是否结束。」计算链 `autoCheckPaused`（`human-actions.js:94`）→ `withinCooldown`（`probe-plan.js:103`）唯一调用点是 `probe-runner.js:68` 的 `runProbe`，生产调用方 **0**；ev 只列 `human-actions.test.js:144` 单测。按 D (乙)「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」，此行不得 `已实现`。同族 167/168/171 判 `未实现` → **同一业务规则两套适用，B9 未收口**。
3. **甲/乙 误分** —— 原件 `GM_F01.json` GM-001（seq 537）逐字「同一画师跨平台身份识别发生冲突时，人工明确绑定优先于程序自动判断。」无「不新增/维持/保留」字样，是 D (乙) 明列的「判定规则」，却判 `甲` 并套用「缺席可证 + 保留载体在册」模板，carrier 指 `binding.js:103` 注释行；同类还有 556「平台账号ID未变但用户名改变时，完整沿用旧版改名识别与保存逻辑」、577「1an库路径暂时不可访问时不误判全部画师已被删除」——16 个甲行中 3 行原件零否定/保留关键词。D「已实现行 ev 必须能看出判据支」失效。

## 四、O1—O6 逐条结论

| # | 结论 | 数字与证据 |
|---|---|---|
| O1 | **成立** | §0 命令 + 时刻 `2026-11-09T07:52:53+0800` 齐全；5 个 §0 值中 2 个未变文件现值可复核：`fillback-fix-report-r8.md 536ec9a70ec4`、`fillback-first-review-r8.md 71a662325073` 与 §0 一致；3 个（`abcef40b…/0d486616…/ce8aa5d5…`）是 r8 末态即 r9 改前态，早于 fill/CSV/rule-table 的 mtime `08:02:11`，报告 §0「对照」列已明示「r8 报告 §5 一致」，未伪装成本轮改后值；改后 4 个哈希在 §5 以 `6102b0dbd3c1/8ad2593dce49/7e23cefc7247/ba8a8b7a4f4c` 列出，与我复算一致。r8 的「§0 用 r7 旧值」缺陷已消除 |
| O2 | **成立（有残留观察项）** | 3 处目标行实打：`SourceButtons.vue:76 = 'export default {'`（`:75` 为空行 `''`）、`probe-plan.js:74 = 'export function parseRetryAfterMs(raw, nowMs) {'`、`:84 = 'export function planAfterVerdict(plan, verdict, nowMs, retryAfterMs = 0) {'`；fill 中 seq 3/144 loc 已改 `:76`、151 loc 为 `:74/:84`。**残留**：174/175（及 145 的 ev）仍含 `SourceButtons.vue:75` 空行定位 |
| O3 | **成立** | seq 26 在归类表：`甲+乙 / 未实现`，basis 引「保留原项目各平台画师已知名/历史别名收集…悬停展示能力」，carrier 注明 `SourceButtons.vue` title 仅「主页地址待平台核实」、无别名悬停 |
| O4 | **不成立（阻断 4）** | 实列 21 个关键词、含「保留/维持/不增加」✓；但逐字复跑报告 §2 所附命令（`_r6_exhaust.json` → `rule` 字段），21 个命中数 **16 个不符**，仅 5 个一致（不猜测 2、不实施 1、不启动 2、维持 9、GRILL ONLY 5）。抽 3 个复跑：不新增 报 41 / 实测 **21**；保留 报 44 / 实测 **83**；不得 报 88 / 实测 **82**；另 继续有效 2/12、纯Grill 4/12、未运行 1/9、不移动 2/0、仅记录 1/0。`fillback-fix-report-r9.md:64` 声明扫描范围「全部 196 行原文（`ledger/rules.jsonl` 逐字，非子集）」，而 `rules.jsonl` 实为 **1120** 条、命令读的是 `_r6_exhaust.json`（196 行 `rule` 字段）；196 子集 `text` 字段复算亦 15/21 不符 |
| O5 | **成立** | 6 份误删在报告 §4-O5 / §5 / §8.5 三处如实登记；`artifacts/B03/_*.mjs` 仅剩 `_r7_scan.mjs`（只读扫描器），**新增写回器 0**；5 份授权删除已不在、6 份误删已不在、`_r6_exhaust.json`/`_r7_inventory.txt`/`_r7_scan.mjs` 锚点均在；`_r[3-7]_*` 约 90 份按裁定未动；**未发现未登记删除** |
| O6 | **成立** | 报告 §4-O6 / §5-L130 只用行级口径、未并列两口径；实测 fill `43/20/133` = rule-table 统计行 `43/20/133`；CSV 28 = 26 G-CAND 已实现 + 2 REQ-D019；26 个 G-CAND 逐行映射 fill 均 `已实现`，**行级不符 0** |

## 五、一致性与派生

| 处 | 分布 | 核对 |
|---|---|---|
| fill.json | 已实现 43 / 待依赖 20 / 未实现 133 = 196 | 基准 |
| rule-table.md | 已实现 43 / 待依赖 20 / 未实现 133 | `verify-batch-table B03` 统计行同值；mtime `08:02:19` > fill `08:02:11` > 导出器 `00:50:42` ✓ |
| CSV | 已实现/已验收 28 ｜ 未设计/未实现/未验收 527 = 555（536 G + 19 后发） | 28 行三列全非空 |

**28 行勾选清单**：`G-CAND-14 G-CAND-15 G-CAND-16 G-CAND-50 G-CAND-61 G-CAND-63 G-CAND-69 G-CAND-73 G-CAND-153 G-CAND-154 G-CAND-161 G-CAND-168 G-CAND-169 G-CAND-170 G-CAND-177 G-CAND-178 G-CAND-182 G-CAND-183 G-CAND-184 G-CAND-185 G-CAND-186 G-CAND-187 G-CAND-188 G-CAND-189 G-CAND-190 G-CAND-191 REQ-D019-2 REQ-D019-3`。

**depends 合法性**：非 `待依赖` 行带 depends **0**；`待依赖` 缺 depends **0**；depends 含 `B03` **0**；20 条待依赖批次为 B02/B04/B05/B06/B07/B08/B12。

**行级不符 0**；`REQ-D019-2/3` 不在 196 行内（后发裁决），按 O6 行级口径不计不符。

**「CSV 只动 10、45 两行」**：内容层证据为「全表仅 2 行含 r9/B7/B8 字样 + 勾选 26→28 + 26 行旧勾选无残留字样」；CSV 为 untracked（`?? artifacts/acceptance/`），无 `git diff` 基线，严格行级 diff 不可得 → 列观察项。

## 六、五支命令末行 + 测试末行（本轮实跑）

```
$ node tools/verify-batch-table.mjs B03
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 20 / 已实现 43 / 未实现 133
PASS BATCH-TABLE B03                                  EXIT=0

$ node tools/verify-schedule.mjs
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）              EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7                                            EXIT=0

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=443                             EXIT=0

$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 368
ℹ pass 368
ℹ fail 0                                              EXIT=0
```

## 七、五项表态

| 项 | 成立？ | 数字依据 |
|---|---|---|
| 1 功能完整 | **不成立** | seq 10 `已实现` 不成立（义务② URL 半边未交付 + 登记批次矛盾）；seq 169 `已实现` 无生产调用方仍通过；43 条 `已实现` 中 23 处 carrier 指注释行、2 处空行、仅 6 处符号行；122/196 归类引文截断；O4 16/21 计数不可复算 → 「逐条落地且可验证」不满足。勾选表 28 行三项齐全但含 1 条未闭合行 |
| 2 模块化 | 成立 | 本轮零代码改动；`runProbe` 0 生产调用方、`commitAction → initialPlan → stageIntervalMs` 生产链、UI 与领域分离均可静态核；368/368 测试通过 |
| 3 禁止补丁套补丁 | 基本成立 | fill.json 单一权威，CSV/rule-table 派生；`_*.mjs` 新增 0；但 146/147 的 fill ev（注记豁免）与归类表（乙）对同一事实两处不同表示，属口径不一 → 观察项 |
| 4 禁止给不存在的东西加判定 | 基本成立 | 151 族按 (b) 不成立维持 `未实现` 且未写 depends；`verify-readers PASS keys=443`；但 seq 169 给无生产调用方的 24h 门控判 `已实现`，正是给未接线的运行期加「已实现」判定 → 计入阻断 2 |
| 5 必须留下良好修改空间 | 基本成立 | 状态改动集中 fill.json，13 条登记为纯 ev 追加；归类表 1 条命令可重算（但本轮计数不可复算）；3 处 loc 修复命中符号行；残留 `SourceButtons.vue:75` 空行定位 3 处、151 族 carrier 13 处指注释行 → 观察项 |

## 八、阻断清单（4 项）

| # | 对象 | 文件:行 | 原件 seq | 缺哪条义务 / 不可验证点 |
|---|---|---|---|---|
| 1 | B7 未闭合 | `artifacts/B03/fill.json` seq10 loc/ev；`fillback-fix-report-r9.md:35`；`ledger/BATCH_PLAN.csv:4/:11/:145` | G-CAND-14 逐字「维持旧版单次输入一位画师的**主页/作品URL**或编号，经核验后识别、人工处理歧义并入库的既有能力」 | 义务② URL 半边本批无生产接线（自认归 B02）；三列登记「目标 3/144｜B02」与 `BATCH_PLAN.csv` 中 3/144 归属 B03 矛盾 → (甲) 载体不在册，`已实现` 不成立 |
| 2 | D 放过未交付正向行为 | `fill.json` seq169；`fillback-196-classification.csv` seq169；`human-actions.js:94-95`；`probe-runner.js:68`；`account-health/routes.js:12-13/:23` | G-CAND-177 逐字「24小时门控仅在人工"正常/可用"成功持久化后生效…软件重启后仍能…计算滚动24小时是否结束」 | `autoCheckPaused → withinCooldown` 生产调用方 0（runner 构造后未消费），只有常量 + 单测；按 D (乙)「只有规格函数 + 单测而无生产调用方，不算成立」不得 `已实现`；同族 167/168/171 为 `未实现` → 两套适用，B9 未收口 |
| 3 | B9 方法要求未落实 | `fillback-196-classification.csv` 全表；`fill.json` seq146/147 ev；`binding.js:103`；`SourceButtons.vue:75` | GM-001（seq 537）逐字「同一画师跨平台身份识别发生冲突时，人工明确绑定优先于程序自动判断。」；G-CAND-153/154 末句 | 122/196 引文句中截断、196 行尾句 5 种模板无逐行差异；43 条 `已实现` 的 carrier 23 注释行 + 2 空行 + 仅 6 符号行；537/556/577 原件无否定/保留字样仍判甲；146/147 ev `(乙)`=False、`判据 D`=False、注记豁免结论=True → D「How to apply」与 43 条 `已实现` 可回查性不成立 |
| 4 | O4 穷尽筛查不可复算 | `fillback-fix-report-r9.md:64 / :66-78 / :80-84` | 对应 B7/B8 同型行（G-CAND-14/50 族）的「同类穷尽筛查」外证 | 21 个命中数 16 个与所附命令实算不符（仅 5 一致）；扫描范围声明「196 行原文（rules.jsonl 逐字）」与 `rules.jsonl`=1120 条、命令读 `_r6_exhaust.json` 三者不一致 → 「逐行判定/穷尽」不可验证 |

## 九、观察项（不计阻断）

1. `fill.json` seq 45 loc / `fillback-fix-report-r9.md:44` / seq 144 loc 称「右键菜单仅『正常/停用』两项（`SourceButtons.vue:46-47`）」，实测 `:48-53` 有第三项「详细记录」→ `openReview`；入口枚举不穷尽，但该项非画师根目录入口，B8 缺席结论不受影响。
2. seq 45 称「library 路由五端点均无根目录/资源管理器端点」，`library/routes.js:38` 端点字面为 `POST /api/library/root`（实为 578/580 路径切换），表述不精确。
3. `SourceButtons.vue:75`（空行）仍被 seq 174/175 的 loc（及 145 的 ev）引用 3 处，O2 只修了 3/144/151。
4. 151 族及 158 的 loc / carrier 共 13 处指向注释行（`probe-verdict.js:13/16/30/34`、`probe-runner.js:20/37`、`human-actions.js:50/91`、`platform/profile.js:1`），非承载符号。
5. `artifacts/B03/` 残留 `_r4_apply.py`、`_r5_apply.py`、`_r6_apply.py`、`_r6_csv_apply.py`、`_r3_finalize.py` 等 `.py` 写回器，与报告 §4-O5「约 90 份只读分析产物」表述不符（按裁定这 90 份未动 ✓）；`_r7_scan.mjs` 保留待主控裁。
6. 主控要求的「B03 收口清单留一条『r3 分析器缺失』」在 r9 报告 §8.5 只见「待主控裁」，未见落盘清单条目（本次派单只授权核三项，未按阻断计）。
7. CSV 为 untracked，「只动 10、45 两行」无 git diff 基线，仅内容层证据。
8. r9 §0 的 5 个哈希是改前态（r8 末态），改后 4 个哈希在 §5；本轮 5 个候选哈希由我复算一致，未用上轮 PASS 替代。
9. 归类表 `changed_r8`= {状态 6, loc 8} 共 14 行，报告 §5 称 fill.json「改动 17 行」，差 3 行未解释（不影响本轮阻断判定）。