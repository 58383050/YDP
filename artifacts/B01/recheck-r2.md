# B01 规则对照表 第二轮只读复核（RECHECK-R2）

复核对象：`artifacts/B01/rule-table.md:12-21`（10 行，seq 536/1029/1037/1042/1060/1061/1062/1063/1064/1065），判定源 `artifacts/B01/fill.json:4-73`。
上一轮：`artifacts/B01/recheck.md`（12 条问题）。
方式：只读。机械项自己跑，事实项按原件逐字比对，不采信表内自述结论。

## 0. 本次自跑的机械核对（全部通过，不列为问题）

- `node tools/verify-batch-table.mjs B01` → `PASS T1–T7`：表 10 / 计划 10；seq 序列一致；id/原件/条目三元一致；原文逐字；状态与证据；fill 10 键全部命中；fill 行 id 对齐；统计「未实现 9 / 不涉及 1」。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`（B01 = 10 条）。
- 原文列 10/10 与 `ledger/rules.jsonl` 逐字节一致（含 seq 536 的 1576 字符、13 处 `<br>`，对应原文 7 段 rule）：抽样三行 seq 536（`ledger/rules.jsonl:536`）、seq 1029（`:1029`，207 字符）、seq 1037（`:1037`，65 字符）完全相等，其余七行同样相等。
- `fill.json` 的 `loc/plan/ev/status` 四字段 10 行全部字面出现在对应表格行，表内无表外改判。

## 1. 上轮 12 条逐条判定

| 上轮问题 | 结论 | 当前实际文字/证据位置 | 说明 |
|---|---|---|---|
| 1. seq 536「无单一实现点」抹掉独立待核队列（5 字段），仓库无载体 | 已闭合 | `fill.json:6`：「原文【不能判明时的开发处理】要求的独立待核队列须含编号、具体冲突句、证据路径、风险、验证动作五字段；仓库内尚无此载体：ledger/ 与 artifacts/ 无该结构的队列文件，BATCH_PLAN.md:242-246 §7.2 只有 F17（已关闭）与 E1-D012-01/02/03 两条登记，字段不含上述五项」 | 我复核：`BATCH_PLAN.md:242` 为 §7.2 标题，`:244` F17 已关闭，`:245-246` 仅 E1-D012-01/02/03；`ledger/`+`artifacts/` 全量检索「待核队列／冲突句」只命中 `rules.jsonl`、`RULE_LEDGER.csv` 的规则原文与 B01 自身文字，确无五字段载体。状态仍 未实现，与「无载体」自洽 |
| 2. seq 536 验收计划缺【禁止重复问】【实施门控】；四级效力排序为原件未写且未标 [选择] | 已闭合 | `fill.json:7`：「…【禁止重复问】R273-ARB-01 的 A/B 与未知旧编号不得再向用户提出，FORBIDDEN_LEDGER.csv 的 123 条已列禁重问清单；确需新询问时须集齐证据与相互排斥选项后一次提出…【实施门控】在新工作分支/副本改码前，须先有提交、测试、截图与对应规则的证据，并遵循 R176 撤销、R182 纠错…不得把 R255/R256/R260 失败 UI 当作真实视觉基线」 | 两项断言已入判定；未标 [选择] 的四级排序已删除，改为「冲突按原件判」。旁证：`ledger/FORBIDDEN_LEDGER.csv` 实测 124 行（表头 1 + 123 条）；`RULE_PRECEDENCE_G557.json:8-22` 的 13 个编号按 `id` 在 `G_CURRENT_EFFECTIVE_CLEAN.json`（536 条）命中 0 |
| 3. seq 1029 验收计划只覆盖 6 项硬要求中 1 项；基线替代未标 [选择]；证据未指向包内位置 | 已闭合 | `fill.json:14` 全段；`fill.json:15`：「08_来源与校验/打包边界.json:8 old_implementation_files=0；09_需求补全与用户裁决/当前仍待核实的需求缺口.md:9「原包不含旧项目」」 | 原文硬要求实测 7 条（①以旧项目真实功能为基线盘点且旧版存在≠已决定保留 ②按功能区逐项落六类之一 ③已有最新 Locked 不重问且必须实施 ④未决旧功能按安全迁移基线保护、存续纳入 Grill-me ⑤新撤销/改造可后发覆盖但保留审计链 ⑥不得仅凭旧源码/UI 原型擅自新建不存在界面 ⑦移除前核查依赖、受保护数据与其他 Locked）；计划 7/7 覆盖（「附证据」补足①的盘点口径）。[选择] 已写理由与替代方案及代价；`打包边界.json:8` 实测 `"old_implementation_files": 0`（同文件 `business_code_files` 仅 1 份 user.js）；`缺口.md:9` 确有「原包不含旧项目」 |
| 4. seq 1037 证据索引错（index=10 实为 G11，G10 在 index=9） | 已闭合 | `fill.json:22`：「GENERAL_LOCKED.json:35-36（index=9，id=G10）；同文件 index=10（第 39-40 行）为 G11，编号与索引不齐；ledger/rules.jsonl seq 1037 index=9」 | 我数过：`GENERAL_LOCKED.json` 共 37 个元素，第 9 个 `id=G10`（:35-36），第 10 个 `id=G11`（:39-40）；`rules.jsonl:1037` 的 `index=9`；表「条目」列 9，与账本一致（verify T3 PASS） |
| 5. seq 1060 证据「全包递归检索 0 命中」不实 | 已闭合（计数口径记于说明） | `fill.json:36`：「包内无 04_feature_records 目录，该字符串实测仅 2 处且均为本条自述：02_现行规则原件_已修正/GENERAL_LOCKED.json:128、04_开发执行与验收/非G规则完整索引.csv:98」 | 我按内容检索 102 个包内文件：`04_feature_records` 共出现 3 次、分布在 2 个位置——`GENERAL_LOCKED.json:128` 同一句内 2 次，`非G规则完整索引.csv:98` 1 次（该索引行复刻本条全文）；目录名 0 个。按「文件位置」计为 2 处成立，按「出现次数」应为 3 处，仍差 1 次；上轮「0 命中」的实质错误已消除 |
| 6. seq 1061 锚点 seq 1011 已 DEFERRED 关闭，验收计划不可执行 | 已闭合（触发链残留见说明） | `fill.json:41`：「—（流程约束，无代码落点）；仓库内尚无功能 Grill 题目登记载体。F17 左主导航专项 Grill 已关闭（BATCH_PLAN.md:244），当前无新 Grill 轮次」；`fill.json:42`：「当前无新 Grill 轮次；若未来启动任何功能 Grill（含新增需求），按本条执行…」 | F17 确已关闭：`BATCH_PLAN.md:244`；`UI_CHOICES_EFFECTIVE.json:124-129` #21 为 `DEFERRED`、`:136-141` #23 为 `CANCEL`（`decision_ref=G-CAND-136`，`G_CURRENT_EFFECTIVE_CLEAN.json` 该条「取消整个主导航 UI」）。seq 1011 不再被当作适用前提，故 §6 的跨批三列登记也不再触发。残留（非阻断）：触发条件是「任何功能 Grill」，但 B02—B12 无任何批次排期 Grill，也未引 `09_…/当前仍待核实的需求缺口.md:12-17` 的三条严格条件作为唯一可能入口，故 B01 内不会产出证据，状态维持「未实现」 |
| 7. seq 1062 同问题 6（适用条件挂在 1061 的 F17 触发上） | 已闭合（同上残留） | `fill.json:48`：「适用条件同 seq 1061：F17 已关闭，当前无新 Grill 轮次」；`fill.json:50` 证据同 1061（`BATCH_PLAN.md:244`、#21 DEFERRED／#23 CANCEL） | 与 1061 同因同解：F17 不再是适用前提，计划改为对未来 Grill 的条件执行；原文四项（跨方向、题量、每题独立编号且未选保持 Pending、重大冲突先排除）均已成断言 |
| 8. seq 1063 证据与实现位置写「模板十项」，实为 9 项 | 已闭合 | `fill.json:55`：「按 04_开发执行与验收/质量与交付状态模板.md:3-11 的 9 项逐项填写（范围与适用需求／候选提交·差异／设计与实现位置／实际验证命令·环境·输入·预期·输出／未运行·失败及未覆盖／可维护性与相关变更影响／回退与数据恢复边界／累计问题新增·闭合·待核验·重开及依据／原独立审核结论与范围）」；`fill.json:57`「逐行数得 9 个字段」 | 我逐行数 `质量与交付状态模板.md`：`:3` 范围与适用需求、`:4` 候选提交/差异、`:5` 设计与实现位置、`:6` 实际验证命令…、`:7` 未运行/失败/未覆盖、`:8` 可维护性…、`:9` 回退与数据恢复边界、`:10` 累计问题…、`:11` 原独立审核结论与范围 = 9 项，与所列 9 项名称逐项对应 |
| 9. seq 1063 原件指定规范文件包内不存在、替代未标 [限制]、缺「需求可追溯」「旧代码退役」断言 | 已闭合（[限制] 措辞见说明） | `fill.json:55` 尾：「[限制] 原件指定的 02_按需读取的现行规则/ENGINEERING_GOVERNANCE_LOCKED.json 与 05_顶层工程治理与UI预实现_非项目源码目录 包内均不存在，正式规范文本以 AGENTS.md 顶替」；`fill.json:56` 含「需求可追溯」「旧代码退役」「不引入不必要微服务或复杂抽象」 | 包内实测：`ENGINEERING_GOVERNANCE` 全包仅 1 次命中且为 `GENERAL_LOCKED.json:140` 自引用；`02_现行规则原件_已修正/` 下无「按需读取」子目录；顶层无 `05_顶层工程治理…` 目录（顶层目录实测 10 个，无此名）。措辞残留（非阻断）：`AGENTS.md`（§0 起 `:6`、§4 `:48`、§5 `:58`）不含「模块化单体／需求可追溯／旧代码退役」等十条正文，「以 AGENTS.md 顶替」只对协议层成立，十条实际仅承载于本行验收计划 |
| 10. seq 1064 证据「B05/B10 的 UI 条目」错，B10 无 UI 条目 | 已闭合 | `fill.json:62`：「…进入 UI 阶段落 artifacts/B05（BATCH_PLAN.md:39，B05 构成含 UI 15 条）与未来 UI 阶段产物目录；B10 不含 UI 条目（BATCH_PLAN.md:102）」；`fill.json:64` 同引 `BATCH_PLAN.md:102` | 我读原文：`BATCH_PLAN.md:102`「实际分布：**B03 18 / B04 4 / B05 15 / B00 1**，B10 不含 UI 条目」；`BATCH_PLAN.md:44` B10 构成 = M06 17 + DOMAIN 1 + S 1；`BATCH_PLAN.md:39` B05 含 UI 15。错引已改为正确引 |
| 11. seq 1064 漏四项硬要求（枚举 Locked、R254/V5 阻断、不改 01 源码与 947 份、不做破坏性迁移） | 已闭合 | `fill.json:63`：「…严格采用现行 Locked：G479 七顶栏、G126 500px 悬浮侧栏、G394-G398、G523-G541、G543-G547…不更改 01_真实项目源码 的 947 份原文件字节、不运行破坏性迁移；R254 UI 静态验收未通过与缺失 V5 运行外壳均保持阻断，须有隔离可运行副本及真实截图后方可进行最终 UI 验收」；`fill.json:64` 增「08_来源与校验/打包边界.json:8 old_implementation_files=0（包内无 R254/V5 产物，阻断无解除载体）」 | 四项逐条可核；枚举编号实测在 `G_CURRENT_EFFECTIVE_CLEAN.json` 各 1 条（479/126/394/398/523/541/543/547 计数均为 1）；`R254`/`V5运行外壳` 全包各 1 次命中（`GENERAL_LOCKED.json:144`），无对应产物文件，「阻断无解除载体」成立 |
| 12. seq 1065 漏三项硬要求，并高估 `AGENTS.md` §0 覆盖面 | 已闭合 | `fill.json:69`：「AGENTS.md §0 只写入继承项（Vue2+Vuetify2.7 Material、多列原始比例、紧凑卡片、约 8px 间距、原浏览/悬停/右键行为），不含「不得重画为后台仪表盘」与「已取消功能不得复活」；产品实现落 B05（BATCH_PLAN.md:39）」；`fill.json:70` 三项齐全：「原代码已取消的功能不得借保留风格恢复」「R255 独立 HTML 可保留为历史但不再作为当前 UI 视觉验收基线，R256 新预览才是现行视觉基线」「预览页面不放「非实现」等身份标签，但交接文档必须注明其后端未连接、源图库图片未提供」 | 覆盖面已不再高估（明确写出 §0 只有继承项，`AGENTS.md:6-12` 实际内容与所述一致）；`fill.json:71` 增「R255/R256/R254/V5 产物在包内 102 个文件中按文件名检索 0 命中，属不可核，非已核通过」——我按文件名实测 0 命中，包内 102 个文件，成立 |

## 2. 独立重核（任务清单逐项，不看作者结论）

| 检查项 | 实测结果 | 位置 |
|---|---|---|
| seq 1037：G10 的 index | G10 = 第 9 个元素（index=9）；index=10 是 G11 | `GENERAL_LOCKED.json:35-36`、`:39-40`；`ledger/rules.jsonl:1037` index=9 |
| seq 1060：`04_feature_records` 出现处 | 3 次 / 2 个文件位置 / `04_feature_records` 目录 0 个 | `GENERAL_LOCKED.json:128`（2 次）、`04_开发执行与验收/非G规则完整索引.csv:98`（1 次） |
| seq 1029：原文硬要求条数 | 7 条（上轮计 6 条是把①并入②）；计划 7/7 覆盖 | 原文见 `rule-table.md:13`；覆盖见 `fill.json:14` |
| seq 1029：[选择] 理由与替代 | 理由（包内无旧实现文件，`old_implementation_files=0`，business_code_files 仅 1 份 user.js）+ 替代方案（先取得可信旧版清单再补盘）+ 代价（补证前保持「待核」）齐备 | `fill.json:14` |
| seq 1029：`打包边界.json:8` | `"old_implementation_files": 0` | `08_来源与校验/打包边界.json:8`（该行即 `"old_implementation_files": 0`） |
| seq 1061/1062：F17 状态 | 已关闭（`DEFERRED` 原文保留不改）；#21 `DEFERRED`、#23 `CANCEL`＋`G-CAND-136` | `ledger/BATCH_PLAN.md:244`；`UI_CHOICES_EFFECTIVE.json:124-129`、`:136-141` |
| seq 1061/1062：是否仍挂在永不触发的 Grill | 不再挂 F17；改为「任何功能 Grill（含新增需求）」的条件执行，但无任何批次排期该事件，也未引 `缺口.md:12-17` | `fill.json:41-42`、`:48-50`；`09_…/当前仍待核实的需求缺口.md:12-17` |
| seq 1063：模板字段数 | 9 个字段 | `04_开发执行与验收/质量与交付状态模板.md:3-11` |
| seq 1063：`ENGINEERING_GOVERNANCE_LOCKED.json` 是否存在 | 不存在（全包仅 `GENERAL_LOCKED.json:140` 的自引用文字） | 全包 102 文件检索 `ENGINEERING_GOVERNANCE` = 1 次 |
| seq 1064：`BATCH_PLAN.md:102` | 明写「B10 不含 UI 条目」 | `ledger/BATCH_PLAN.md:102` |
| seq 1065：三项硬要求是否入计划 | 三项全部入计划（已取消功能不得借风格恢复／R255 历史 vs R256 现行基线／预览页标签与交接文档注明义务） | `fill.json:70` |
| seq 536：五字段＋【禁止重复问】＋【实施门控】 | 三项全部入判定 | `fill.json:6`（五字段）、`fill.json:7`（两项断言） |

## 3. 表尾 notes 与 rows 一致性

- `rule-table.md:25-26` 两条 notes 与 `fill.json:76-77` 逐字相同，内容只涉及 seq 1029 的 [选择] 说明与 seq 1060 的「待裁决-3（已关闭）」。
- 表内与 fill 内**无**「38 条」「28 条」「待填」「（待填）」残留；`rule-table.md:6` 列的校验器 `tools/verify-batch-table.mjs` 已实跑通过，导出器 `tools/export-batch-table.mjs` 本次未复跑（只读复核，不重写表文件）。
- 唯一「待产出」出现在 `rule-table.md:13`「artifacts/B01/baseline-inventory.md（待产出）」与 `fill.json:13` 同句，与状态「未实现」一致：`artifacts/` 下确无该文件（复核前现有 B00 三份、B01 四份产物与 `rule-ledger/` 七份报告）。
- 另：`artifacts/B01/remap-proposal.md:1` 标题仍为「（待裁决）」，`:6`/`:10` 写「28 条」；该文件是回填归属提案，已被 `BATCH_PLAN.md:94`、`:113` 采纳为表源（`tools/export-batch-plan.mjs:84` 直接读它），但 `BATCH_PLAN.md:271` 载明该修订「待一审/二审」，故其标题不构成本表 notes 的失实。

## 4. 新问题（返工引入，1 条）

| 新问题 | 结论 | 当前实际文字/证据位置 | 说明 |
|---|---|---|---|
| B01 降为 10 条后，机器摘要仍写「GENERAL_LOCKED 37 条」 | 未闭合 | `ledger/BATCH_SUMMARY.json:24`「"scope": "M00 全局安全 1 条 + GENERAL_LOCKED 37 条"」与同对象 `:25`「"records": 10」自相矛盾；`ledger/BATCH_PLAN.md:35` 写「10 ｜ M00 1 + GENERAL 9」，`:94` 写「GENERAL_LOCKED ｜ 9 + 28 逐条 ｜ B01（余 9 条）」，`:237` 写「余 9 条归 B01」 | 根在导出器硬编码：`tools/export-batch-plan.mjs:34` `scope: 'M00 全局安全 1 条 + GENERAL_LOCKED 37 条'`，复跑 `node tools/export-batch-plan.mjs` 会重现该文字（V1—V7 只校验计数，不校验 scope 文本，故仍 PASS）。同类问题在分批计划上一轮被判过：`artifacts/rule-ledger/batch-plan-second-review-r1.md:28`（SR-N01，B10 scope 与实持记录不符）。本表 10 行判定不受影响，但 B01 出口若引 `BATCH_SUMMARY.json` 会读到 37 条 |

## 结论

上轮 12 条问题：**12 条已闭合**，0 条未闭合、0 条部分闭合。10 行四列与 `rules.jsonl` 逐字节一致（verify T1–T7 PASS），表尾 notes 无失实陈述。
返工在 `artifacts/B01/` 之外引入 1 条新问题：`ledger/BATCH_SUMMARY.json:24` 与其导出源 `tools/export-batch-plan.mjs:34` 仍写「GENERAL_LOCKED 37 条」，与 `records: 10`、`BATCH_PLAN.md:35/:94/:237` 矛盾。

FAIL RECHECK-R2 B01（问题 1 条）
