# B00/B01 规则对照表与分批计划修订 一审报告（R2）

- 结论：**FIRST_REVIEW_FAIL**（阻断 1 项；上轮 5 项中 1 项部分闭合、4 项已闭合；本轮新增非阻断 3 项）
- 席位：一审（非 GPT，只读，独立会话；本轮除本报告外未改任何文件）
- 来源执行助手：ID 9；账号/模型：`custom:workbuddy-cn2` / `deepseek-v4.1-flash`
- 审核会话：`01a19f7d-22c6-7825-9852-f24f6aa03c2e`（记录 `C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-cn2\projects\d-program files-tools-codeg-YDP\01a19f7d-22c6-7825-9852-f24f6aa03c2e.jsonl`；与 R1 会话 `01a19ef7-…` 不同）
- 日期：2026-11-03
- 判据顺序：用户 2026-11-03 两条指令 → `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 原件 → `04_开发执行与验收/G_需求到新实现_验收矩阵.csv` → `09_需求补全与用户裁决/` → `ledger/rules.jsonl`（仅对照）
- 不作为判据：`artifacts/*/recheck*.md`（作者自查）、作者对本轮返工的自述、`artifacts/B01/remap-proposal.md` 结论段
- 问题编号：本轮新号 `FR-01…`，括注沿用 R1 的 `B-01/S-01…S-04` 别名

## 0. 候选清单与哈希（SHA256）

| 文件 | 本轮 | 与 R1 比对 |
|---|---|---|
| `ledger/BATCH_PLAN.md` | `98d43edca08ecfeb3317f35200a56bdaa156b2a702f7ab7571d1ee846ac70531` | 变（R1 `f1816ee…`） |
| `ledger/BATCH_PLAN.json` | `cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e` | 未变 |
| `ledger/BATCH_PLAN.csv` | `eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9` | 变（R1 `5e73c53…`） |
| `ledger/BATCH_SUMMARY.json` | `2344d9c7533692956a93e11e269a76ce2dc8d26d88c9ce33b45b0ee907efbba3` | 变（R1 `3f3f98f…`） |
| `tools/export-batch-plan.mjs` | `f70c350c6d058b3a970c3ea6572ac77e0b088a66f3a6f5c2a10efb531c6827aa` | 变（R1 `38f854e…`） |
| `tools/verify-batch-plan.mjs` | `750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0` | 未变 |
| `tools/verify-batch-table.mjs` | `8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf` | 未变 |
| `artifacts/B00/fill.json` | `446e966ec8ac536ce8e89412dc4ab841d0a474163a84811612364eddf202971d` | 未变 |
| `artifacts/B00/rule-table.md` | `f811a51d713cd239ef1f86ea44089fa376a1a1de0ca91942b58588354ebb191c` | 未变 |
| `artifacts/B01/fill.json` | `ccf387de5633d8c6b9e07e82a04f716f188c8b42e598423d85799757f2d2260d` | 变（R1 `bf8c1c6…`） |
| `artifacts/B01/rule-table.md` | `ed622b2ecfc8de943ed39b91c5dcd4dedbbd6126f1b692259ef120c22410ddd3` | 变（R1 `ec82dc1…`） |
| `artifacts/B01/remap-proposal.md` | `8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134` | 未变 |

`BATCH_PLAN.json` 与 `remap-proposal.md` 未变，说明本轮返工未动逐条归属，只改了导出器的 `scope` 生成、CSV 的 `id` 表示与 B01 表文字。

## 1. 上轮 5 项逐条闭合

| 上轮项 | 判定 | 当前实际文字/代码 |
|---|---|---|
| B-01 `BATCH_SUMMARY.json` 6 个批次 `scope` 硬编码、与 `records` 矛盾 | **部分闭合** | 「`scope` 内数字之和 = `records`」已修：`tools/export-batch-plan.mjs:203-213`（`scopeOf()` 遍历 `out` 现算）、`:182-200`（按 `basis` 前缀分组）、`:220`（`scopeOf(b.id)` + 可选 `scopeNote`）；代码内已无手写计数（`scopeNote` 仅在 `:33`、`:48` 出现，前者只含 `E1-D012-01/02/03` 编号、后者无数字）。13 批逐批核对 17/10/75/196/315/153/76/52/24/5/19/16/162 全部 = `records` = 实际归属（见 §4）。**但 `scope` 的分组口径与 `BATCH_PLAN.md` §2「构成」列在 3 个批次上互相矛盾，见 FR-01，故未闭合。** |
| S-01 seq 1060「2 处」混用位置数与出现次数 | **已闭合** | `artifacts/B01/rule-table.md:16` 与 `artifacts/B01/fill.json` 的 `rows["1060"].ev` 同文案：「该字符串实测 2 个文件、3 次出现且均为本条自述（02_现行规则原件_已修正/GENERAL_LOCKED.json:128 两次、04_开发执行与验收/非G规则完整索引.csv:98 一次）」。独立检索包内 102 个文件：命中 2 个文件、共 3 次，行号与次数与表内逐字相符。 |
| S-02 `BATCH_PLAN.csv` 12 条 RP 记录 `id` 写字面 `null` | **已闭合** | `tools/export-batch-plan.mjs:160` 用 `a.id ?? ''`；CSV 第 1110—1121 行（seq 1109—1120）`id` 列为空，其余 4 列未受影响：逐行与 JSON 比对 1120 行 `diffs=0`；JSON 侧 `id` 仍为 `null`（12 条，seq 1109—1120）。 |
| S-03 seq 1029「（18 份）」歧义 | **已闭合** | `artifacts/B01/rule-table.md:13` 与 `fill.json` 的 `rows["1029"].plan` 均为「…09_需求补全与用户裁决的 18 份 D 裁决（D001—D018；目录另有 README 与需求缺口表）三源…」。实测该目录 20 个文件 = 18 份 D + `README_按题追加裁决.md` + `当前仍待核实的需求缺口.md`，相符。 |
| S-04 seq 1065 的 B01→B05 验收移交无登记 | **已闭合（附注）** | `artifacts/B01/fill.json` 的 `notes` 第 3 条：「移交：seq 1065 —源 B01 → 验收证据在 B05（M01 瀑布流）—B01 不得当作已验」，同文案落 `artifacts/B01/rule-table.md:27`；`rows` 仍 10 条（`seq 536,1029,1037,1042,1060,1061,1062,1063,1064,1065`），1065 状态仍为「未实现」，与 notes 不矛盾。**附注**：该条未按 `BATCH_PLAN.md:216` 的「源 seq｜目标 seq｜最终验收证据所在批」三列写（缺目标 seq），且写在表尾而非行内——`BATCH_PLAN.md:216` 的三列格式针对「本批规则正文引用他批规则」，1065 属验收落点移交、无对应单条目标规则，故不阻断；另 1064 同样写「进入 UI 阶段落 artifacts/B05」但未登记移交，见 FR-04。 |

## 2. 本轮新发现问题

### FR-01（阻断，承 B-01 未闭合部分）`BATCH_SUMMARY.json` 的 `scope` 分组与 `BATCH_PLAN.md` §2「构成」在 B02/B03/B08 三批互相矛盾，且模块名条数与验收矩阵不符

- 位置与现状（本轮实测）：

| 批 | `BATCH_PLAN.md` §2「构成」 | `BATCH_SUMMARY.json` `scope` | 冲突 |
|---|---|---|---|
| B02 | `:36` M03 22 + GM_F03 20 + GM_F14 14 + DOMAIN 9 + S 8 + GENERAL 2 | `:37` M03 25 条 + GM_F03 20 条 + GM_F14 14 条 + DOMAIN 2 条 + S 8 条 + GENERAL 2 条 + decision_ref 引用 4 条 | M03 22≠25；DOMAIN 9≠2；多出「decision_ref 引用 4」 |
| B03 | `:37` M02 121 + GM_F01 28 + GM_F02 29 + UI 18 | `:51` M02 126 条 + GM_F01 28 条 + GM_F02 29 条 + decision_ref 引用 13 条 | M02 121≠126；UI 18≠13（整组改名，`UI` 字样消失） |
| B08 | `:42` M09 5 + GM_F13 1 + DOMAIN 1 + S 1 + GENERAL 16 | `:124` M09 6 条 + GM_F13 1 条 + S 1 条 + GENERAL 16 条 | M09 5≠6；`DOMAIN 1` 整组消失 |
| B04 | `:38` … UI 4 … | `:66` … decision_ref 引用 4 条 | 仅组名不同（数值同） |
| B05 | `:39` … UI 15 … | `:80` … decision_ref 引用 15 条 | 仅组名不同（数值同） |
| B00 | `:34` 效力顺序 12 + DOMAIN 3 + S10 + UI 待决 1 | `:11` RULE_PRECEDENCE 12 条 + DOMAIN 3 条 + S 1 条 + UI 1 条 | 仅组名不同（数值同） |

- 事实核（本次逐条统计 `ledger/BATCH_PLAN.json` 与原件）：B02 实际含 `DOMAIN_LOCKED.json` 记录 9 条（RUN-06、R09-CACHE-01、R09-DETAIL-BG-01、R09-FRESH-01、R09-PORT-01、R09-IMAGE-SHARED-03、G-CAND-108/109/110），`scope` 只把其中 2 条标 `DOMAIN`；另 3 条（G-CAND-108/109/110）与 5 条 UI 记录（G-CAND-126—130）按 `matrix:` 归入「M03 25 条」「M02 126 条」，B08 的 G-CAND-111 归入「M09 6 条」。而原件 `04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 的模块行数为 **M03 22 / M02 121 / M09 5**，即 `scope` 的「M03 25」「M02 126」「M09 6」不是矩阵内该模块的条数，§2 的 22/121/5 才是。
- 为什么阻断：派单 §1 第 2 项要求三个派生件「与 §2 计数一致」，§1 第 1 级的可核验方式是「拿编号去验收矩阵查第 2 列」。现在同一批同一件事有两组不同数字（DOMAIN 9 vs 2、M02 121 vs 126、M09 5+DOMAIN 1 vs 6），且 `BATCH_SUMMARY.json` 未声明分组口径，按它理解 B02 会得到「DOMAIN 只有 2 条」，按矩阵核对 B03 会得到 126≠121。这是本次返工引入的（R1 时 `scope` 列出的组与 §2 逐项同值，只是漏了 GENERAL），不是历史遗留；`tools/verify-batch-plan.mjs` 只校验 `records`（`:87-95`）从不读 `scope`，故 V1–V7 PASS 不能证明此项无误。两处必有一处需改，改前 `scope` 不能作为分批依据。（对应阶段条件 P2「整改项闭合」与 P5「方案、对应表无影响验收的矛盾」。）

### FR-02（非阻断）`UI` 组名在 `BATCH_SUMMARY.json` 中系统性消失
- B03/B04/B05 的 UI 记录全部走 `matrix:` 或 `ref:` 分支，`RECORD_LABEL['UI_CHOICES_EFFECTIVE.json']`（`tools/export-batch-plan.mjs:177`）实际只在 B00 生效；`scope` 里再无「UI」字样。§2 与 `:99-102` 的「B03 18 / B04 4 / B05 15 / B00 1」分布因此无法从 SUMMARY 复核。与 FR-01 同源，可一并处理。

### FR-03（非阻断）`scope` 丢失 §2 原有的逐条编号括注与 PF/FS 分布数字
- R1 版本 `scope` 含「DOMAIN 9（RUN-06、R09×5、G-108/109/110）」「S 8（S03/S06/S08…）」「UI 18（跟随 M02 的侧栏与来源弹窗决议）」「PF 121 条（LOCKED 96 / REMOVED 15 / NO_GRILL 10）」「FS 41 条（decision 28 种取值）」。现全部改为纯计数。
- 影响：可读性下降，且 B12 的 96/15/10 与「28 种取值」只在 `BATCH_PLAN.md:95-96`、`:222-226` 保留（未丢失，故不阻断）。各批原有 `[选择]` 说明均已保留：B00（`:11`）、B04（`:66`）、B12（`:186`）三段逐字在，格式为「…；[选择] …」，与 R1 版一致。

### FR-04（非阻断）1064 与 1065 同样把验收落在 B05，只登记了 1065
- `artifacts/B01/rule-table.md:20`（1064）实现位置仍写「进入 UI 阶段落 artifacts/B05（BATCH_PLAN.md:39…）」，表尾无对应移交条；`:21`（1065）有。R1 已认可 1064 可留 B01，且两条状态均为「未实现」，无「已验」误述，故不阻断；若按 `BATCH_PLAN.md:214-217` 口径统一，1064 亦属跨批验收。

## 3. 逐文件核对结果

| 文件 | 已核项 | 结果 |
|---|---|---|
| `ledger/BATCH_SUMMARY.json` | 13 批 `scope` 数字之和 = `records` = 实际归属（17/10/75/196/315/153/76/52/24/5/19/16/162，合计 1120）；`[选择]` 说明 3 处保留；无空批 | 计数通过；分组口径不通过（FR-01） |
| `ledger/BATCH_PLAN.md` | §2 逐批构成 = 实际文件归属（B02 22+20+14+9+8+2、B03 121+28+29+18、B08 5+1+1+1+16 均与 `BATCH_PLAN.json` 按文件统计全等）；B00 = 17（RP 12 + DOMAIN 3 + S 1 + UI 1）；§8 `:272` 审计行「2026-11-03 一审 R1 FAIL（B-01）→ 返工；待一审 R2。」与事实相符，无「已 PASS」类未发生陈述 | 通过（§2 与 SUMMARY 的取值冲突见 FR-01） |
| `ledger/BATCH_PLAN.csv` / `.json` | 1120 行；seq 唯一；CSV 与 JSON `seq/id/file/batch/basis` 逐行 `diffs=0`；12 条 RP 行 `id` 空、JSON 侧 `null`；B01 = 10 | 通过 |
| `tools/export-batch-plan.mjs` | 无手写计数（`scopeOf` `:203-213` 现算）；`basis` 分布 `{"matrix":545,"file":475,"ref":36,"record":64}` 与 §1 一致；副本复跑三份产物与仓库逐字节相同；反例见 §4.3 | 通过（`scope` 分组口径为 FR-01 的成因） |
| `tools/verify-batch-plan.mjs` | 未变（哈希同 R1）；末行 `PASS V1–V7`；只校验 `records`、不读 `scope`（`:87-95`） | 通过（对 `scope` 无覆盖） |
| `artifacts/B00/rule-table.md` + `fill.json` | 未变；`verify-batch-table.mjs B00` 末行 `PASS BATCH-TABLE B00`（不涉及 16 / 未实现 1）；`scope` 侧 B00 = 17 与 §2 一致 | 通过 |
| `artifacts/B01/rule-table.md` + `fill.json` | 10 行；`verify-batch-table.mjs B01` 末行 `PASS BATCH-TABLE B01`（未实现 9 / 不涉及 1）；`rows` 10 键；`notes` 3 条、与 `rows` 无矛盾；1060/1029 文案与 `fill.json` 逐字一致 | 通过 |
| `artifacts/B01/remap-proposal.md` | 未变；`GENERAL_RECORD_BATCH` 仍由 `:76-77` 从该文件 §2 读入 | 通过 |

## 4. 复跑命令与输出末行

### 4.1 仓库内（只读）
```
$ node tools/verify-batch-plan.mjs
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
...
PASS V1–V7
```
```
$ node tools/verify-batch-table.mjs B00
...
统计：不涉及 16 / 未实现 1
PASS BATCH-TABLE B00
```
```
$ node tools/verify-batch-table.mjs B01
...
统计：未实现 9 / 不涉及 1
PASS BATCH-TABLE B01
```

### 4.2 逐批 `scope` 之和 vs `records` vs 实际归属（自写脚本读 `BATCH_PLAN.json` + `BATCH_SUMMARY.json`）
```
B00 scopeSum=17 records=17 actual=17 OK      B07 scopeSum=52 records=52 actual=52 OK
B01 scopeSum=10 records=10 actual=10 OK      B08 scopeSum=24 records=24 actual=24 OK
B02 scopeSum=75 records=75 actual=75 OK      B09 scopeSum=5  records=5  actual=5  OK
B03 scopeSum=196 records=196 actual=196 OK   B10 scopeSum=19 records=19 actual=19 OK
B04 scopeSum=315 records=315 actual=315 OK   B11 scopeSum=16 records=16 actual=16 OK
B05 scopeSum=153 records=153 actual=153 OK   B12 scopeSum=162 records=162 actual=162 OK
B06 scopeSum=76 records=76 actual=76 OK      TOTAL assignments=1120 sumRecords=1120 mismatchBatches=0
```

### 4.3 导出器确定性与「现算」反例（临时副本 `D:\tmp\r275-r2-probe`，已删除）
- 复跑未改动副本：`records=1120 batches=13 unresolved=0`，`basis 分布 {"matrix":545,"file":475,"ref":36,"record":64}`；三份产物与仓库 `same=True`（`cbef51e…` / `eb7d997…` / `2344d9c…`）。
- 反例一：把 `artifacts/B01/remap-proposal.md` 中 seq 1045 的目标批 `B08` 改 `B05` → B05 `records=153→154`、`scope` 的 `GENERAL 3 条→4 条`；B08 `24→23`、`GENERAL 16 条→15 条`；两批 `scopeSum` 仍分别 = 154 / 23。**`scope` 跟随归属变化，确认现算而非硬编码。**
- 反例二：把 `tools/export-batch-plan.mjs` 的 `GM_F13.json` 由 `B08` 改 `B09` → B08 `M09 6 条 + S 1 条 + GENERAL 16 条`（23 条，`GM_F13` 消失）、B09 `M08 5 条 + GM_F13 1 条`（6 条）；两批 `scopeSum` = `records`。同副本 `node tools/verify-batch-plan.mjs` 仍 `PASS V1–V7`（整册未拆，V4 不拦），印证 `scope` 不在校验范围内。
- 副本清理：`probe removed: True`。

## 5. 复核方法说明（本轮实际做了什么）

- 13 批逐批独立统计 `BATCH_PLAN.json` 的 `file`/`basis`/`id` 三重分布，不用作者的 `records` 与 `scope` 自我比对，再回 `BATCH_PLAN.md` §2 与验收矩阵逐项对照（矩阵模块行数 121/22/5/271/13/18/17/10/5/1 为本次实测）。
- 原件侧：包内 102 个文件全量检索 `04_feature_records`（2 文件 3 次、行号 128/98），`09_需求补全与用户裁决` 目录 20 个文件名逐个列出。
- 导出器：读全文 + git `HEAD` 版对照（确认旧版 `:37/:41/…` 的静态串已被移除，且旧串中的逐条编号括注随静态串一起消失 → FR-03）。
- 反例全部在临时副本构造，仓库内仅读取；本轮唯一写入是本报告。

## 6. 未核验项（不影响本结论）

- `06_全局最终裁决与待核证据/00_G557_ARBITRATION_LOCKED.md` 正文：包内不存在（已被登记为排除项），只能核排除登记与重映射哈希；与 R1 相同。
- R255/R256/R254/V5 的运行外壳与真实截图：包内按文件名 0 命中，1064/1065 的视觉与阻断状态仍属不可核。
- 旧项目 947 份源码：包内 `old_implementation_files=0`，seq 1029 的「回旧源码核对」仍不可验（表内已声明未回源）。
- 本轮未重做 R1 已通过的两张表逐条原件核对（B00 17 条、B01 10 条原文与证据位置）：两文件哈希除 B01 文字两处外未变，R1 结论对未变部分继续有效；B01 变动处（1060/1029/notes）已逐字复核。
- 作者声称的「另：`BATCH_PLAN.md` §8 追加一审计行」只核了文字与事实相符，未核其撰写过程。

## 7. 结算

- 期初未闭合：1 阻断（B-01）+ 4 建议（S-01…S-04）
- 本轮独立确认闭合：S-01、S-02、S-03、S-04（4 项，S-04 附注）
- 未闭合：B-01 部分闭合（计数已修，分组口径未修 → FR-01）
- 新增：FR-01（阻断，承 B-01 未闭合部分）、FR-02/FR-03/FR-04（非阻断）
- 当前阶段（方案/计划）阻断数：1
