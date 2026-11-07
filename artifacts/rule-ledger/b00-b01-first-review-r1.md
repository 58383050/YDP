# B00/B01 规则对照表与分批计划修订 一审报告（R1）

- 审核席位：一审（只读，独立会话；不改任何既有文件）
- 审核日期：2026-11-03
- 审核会话：codeg 本地会话，记录文件 `C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-cn2\projects\d-program files-tools-codeg-YDP\01a19ef7-6d6f-7734-8645-6112058aeaff.jsonl`
- 判据顺序：用户 2026-11-03 两条指令 → `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 原件 → `ledger/rules.jsonl`（仅对照） → `06_后发工程决定与裁决/`、`09_需求补全与用户裁决/`
- 不作为判据：`artifacts/B00/recheck*.md`、`artifacts/B01/recheck*.md`（作者自查）、`artifacts/B01/remap-proposal.md` 的结论段（只核映射来源）
- 范围：派单 §1 的 7 组、11 个文件；不评审产品实现，不评审旧审核结论

## 0. 候选清单与哈希（SHA256）

| 文件 | SHA256 |
|---|---|
| `ledger/BATCH_PLAN.md` | `f1816eebf4d45b531c9dff94a55e75cb818813f3836c779dfb7087ec6c83c3ad` |
| `ledger/BATCH_PLAN.json` | `cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e` |
| `ledger/BATCH_PLAN.csv` | `5e73c53be17f8dad359f238b868947ac7f02f9576051cbd2077422cfc90efc89` |
| `ledger/BATCH_SUMMARY.json` | `3f3f98fe7d9682872d163173793dc875c045ee6987489dadbf1a493fdd026e40` |
| `tools/export-batch-plan.mjs` | `38f854edf189c73778716d308b1dc7a53541be7b29265bc78da6dadf632909d5` |
| `tools/verify-batch-plan.mjs` | `750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0` |
| `artifacts/B00/rule-table.md` | `f811a51d713cd239ef1f86ea44089fa376a1a1de0ca91942b58588354ebb191c` |
| `artifacts/B00/fill.json` | `446e966ec8ac536ce8e89412dc4ab841d0a474163a84811612364eddf202971d` |
| `artifacts/B01/rule-table.md` | `ec82dc1de2f2840db29e56b65f4978f3e81d94f5c8c16e1c4c255568c7473453` |
| `artifacts/B01/fill.json` | `bf8c1c679188f3374196b8209d0595eccdc85102befbd35c3af7801163cbfba5` |
| `artifacts/B01/remap-proposal.md` | `8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134` |

## 1. 结论

FIRST_REVIEW_FAIL

## 2. 阻断项

### B-01 `BATCH_SUMMARY.json` 的 6 个批次 `scope` 仍是修订前的硬编码构成，与同文件 `records`、`BATCH_PLAN.md` §2 直接矛盾

- 位置：
  - `tools/export-batch-plan.mjs:37`（B02）、`:41`（B04）、`:43`（B05）、`:45`（B06）、`:49`（B08）、`:55`（B11）——`scope` 为静态字符串，未随 GENERAL 逐条归位更新；只有 B01（`:34-35`）用了 `tally()` 现算。
  - 生成物 `ledger/BATCH_SUMMARY.json:37`（B02）、`:66`（B04）、`:80`（B05）、`:95`（B06）、`:124`（B08）、`:165`（B11）。
- 原件依据：
  - `GENERAL_LOCKED.json` 中原 28 条已逐条归位：B02 2 条（seq 1036、1044）、B04 3 条（1032、1033、1038）、B05 3 条（1034、1040、1041）、B06 3 条（1030、1031、1035）、B08 16 条（1043、1045—1059）、B11 1 条（1039）。
  - `ledger/BATCH_PLAN.md:42` 明写 B08 为 24 条（含 `GENERAL 16`）；`:237` 明写 28 条逐条归位。
  - `ledger/BATCH_PLAN.json` 实测 B08 逐条 24 条、B02 75 条、B04 315 条、B05 153 条、B06 76 条、B11 16 条。
- 具体矛盾（`scope` 内数字相加 ≠ 同文件 `records`）：

| 批 | `scope` 相加 | `records` | 差额 | 漏写的 GENERAL |
|---|---:|---:|---:|---|
| B02 | 22+20+14+9+8=73 | 75 | 2 | 1036、1044 |
| B04 | 271+26+4+2+5+4=312 | 315 | 3 | 1032、1033、1038 |
| B05 | 53+35+18+15+11+3+15=150 | 153 | 3 | 1034、1040、1041 |
| B06 | 13+32+15+11+2=73 | 76 | 3 | 1030、1031、1035 |
| B08 | 5+1+1+1=8 | 24 | 16 | 1043、1045—1059 |
| B11 | 10+2+3=15 | 16 | 1 | 1039 |

- 为什么阻断：`BATCH_SUMMARY.json` 是派单指定必核的机器可读交付物，`scope` 明列「A 条 + B（n）+ …」的构成。B08 的 `scope` 仍写着 8 条，把本轮修订的核心——16 条侧栏/通知规则——全部漏掉；其余 5 批同样少计。`git show HEAD:ledger/BATCH_PLAN.json` 实测修订前 B08=8、B01=38，`scope` 与 `records` 自洽；本次 GENERAL 逐条归位后未回写这 6 个字符串，属于本次改动引入的不一致，不是历史遗留。任何按 `BATCH_SUMMARY.json` 的 `scope` 理解 B08 范围的人都会得到错误的批次构成，故必须整改后才能作为分批依据。

## 3. 建议项

### S-01 `04_feature_records` 的「2 处」混用了位置数与出现次数（要求整改，文字）

- 位置：`artifacts/B01/rule-table.md:16`（seq 1060 行）的「证据」列；同文案在 `artifacts/B01/fill.json` 的 `rows["1060"].ev`。
- 事实：按出现次数检索，`04_feature_records` 在包内共 **3 次、2 个文件**：`02_现行规则原件_已修正/GENERAL_LOCKED.json:128` 出现 2 次（同一条 rule 的「更新04_feature_records…」与「04_feature_records维护规范」），`04_开发执行与验收/非G规则完整索引.csv:98` 出现 1 次；按 `文件:行` 位置计则为 2 处。表内写「实测仅 2 处」，两种计法混用。
- 影响：不影响 seq 1060「不涉及」的结论——三处均是该条规则自身（原件与索引），没有第三份需求文件引用它；但「2 处」会被读成出现次数，建议写成「2 个文件、3 次出现（GENERAL_LOCKED.json:128 两次、索引 :98 一次）」。

### S-02 `BATCH_PLAN.csv` 的 12 条 RULE_PRECEDENCE 记录 id 写成字面 `null`（要求整改）

- 位置：`ledger/BATCH_PLAN.csv:1110-1121`（seq 1109—1120，共 12 行）。
- 事实：这 12 行 id 列为字符串 `null`，而 `ledger/BATCH_PLAN.json` 对应 `id` 为 JSON `null`；`artifacts/B00/rule-table.md` 的「规则ID」列写「（无编号）」。
- 影响：不影响归属与计数；但 CSV 是「便于人工查阅」的派生件，`null` 会被读成一个编号。建议导出时写空列或「（无编号）」，与表内表示一致。

### S-03 seq 1029 的「09_需求补全与用户裁决（18 份）」措辞有歧义（要求整改，文字）

- 位置：`artifacts/B01/rule-table.md:13`（seq 1029 行）的「验收计划」；同文案在 `artifacts/B01/fill.json` 的 `rows["1029"].plan`。
- 事实：该目录实测 **20 个文件**：D001—D018 共 18 份裁决、`README_按题追加裁决.md`、`当前仍待核实的需求缺口.md`。表内把三源之一简称成「09_需求补全与用户裁决（18 份）」，易被读成目录文件数。
- 影响：不影响「以 PF 121 + FS 41 + 09 裁决为盘点基线」的判定；建议写成「18 份 D 裁决（另 README、需求缺口表）」以免与目录文件数混淆。

### S-04 seq 1064/1065 的验收落点在 B05，B01 表内无移交登记（要求整改，择一）

- 位置：`artifacts/B01/rule-table.md:20`（seq 1064）、`:21`（seq 1065）；`ledger/BATCH_PLAN.md:39`（B05 构成）、`:214-217`（§6 跨批引用三列格式）。
- 事实：两条都判「未实现」，实现位置分别写「进入 UI 阶段落 artifacts/B05」「产品实现落 B05（BATCH_PLAN.md:39）」。1065 的正文是瀑布流视觉基线（「不得将瀑布流主界面重画为泛化后台仪表盘」），主题唯一指向 B05（M01）；1064 是 UI 预实现阶段治理，留 B01 可成立。
- 影响：B05 的规则表按 `BATCH_PLAN.json` 的 `batch` 过滤，不会包含这两条；B01 又只能给「未实现」。若 B01 先收口，1065 的视觉基线将没有批次内的验收落点。建议二选一：把 1065 归 B05（1064 可留 B01），或在 B01 表按 §6 的三列格式登记「源 seq｜目标 seq｜最终验收证据所在批」，把 B01→B05 的验收明确移交。

## 4. 逐文件核对表

| 文件 | 已核项 | 结果 |
|---|---|---|
| `ledger/BATCH_PLAN.md` | §1 五级计数：matrix 545 / ref 36 / record 64 / file-GM 292 / file-其他 183，581=51.9%，64=DOMAIN16+S19+UI1+GENERAL28；§2 13 批逐项相加=1120、B01=10、B08=24；§3 18 册条数与 `rules.jsonl` 逐册一致（GM 28/29/20/26/35/15/18/32/11/11/33/15/1/14/4，PF121、FS41、RP12），UI 38=B03 18/B04 4/B05 15/B00 1、B10 无 UI；9 条同编号额外记录=G-CAND-108/109/110/111/126/127/128/129/130 各 1 条；§4 64 行与计划 64 条 record-basis 逐条一致（缺 0、重 0、批错 0）；§7.1 的 28 条分类 16+3+3+3+2+1=28；§7.2 F17 已关闭、E1-D012-01/02/03 与 `需求缺口.md:24-26` 同义 | 通过（1065 的归类见 S-04） |
| `ledger/BATCH_PLAN.json`、`BATCH_PLAN.csv`、`BATCH_SUMMARY.json` | 1120 条、seq 唯一、各批计数与 §2 全等；B01=10；CSV 1120 数据行；SUMMARY `records` 逐批与逐条全等、合计 1120；CSV 与 JSON 的 `seq/id/file/batch/basis` 比对——除 12 条 RP 的 `null` 表示外全等 | 不通过（B-01：SUMMARY 6 处 `scope` 少计；S-02 为表示问题） |
| `tools/export-batch-plan.mjs` | GENERAL 28 条从 `artifacts/B01/remap-proposal.md` §2 逐条读入（`:85-86`），未在代码内另抄；未命中者走 `FILE_BATCH` 归 B01（`:75`）；`basis` 分布 545/36/64/475 与 §1 一致；在临时副本复跑，`BATCH_PLAN.json`/`BATCH_PLAN.csv`/`BATCH_SUMMARY.json` 三份与仓库文件逐字节相同；B01 的 `scope` 用 `tally()` 现算，其余 6 批 `scope` 仍为静态串 | 不通过（B-01 同源：`:37/:41/:43/:45/:49/:55` 未更新） |
| `tools/verify-batch-plan.mjs` | V4（`:71-85`）：GM_F01—F15/PF/FS/RP 18 册各 `set.size===1`；GENERAL 覆盖表 28 条从 md 现读，表外 `?? 'B01'`；三个反例均 FAIL（见 §5）；V1/V2/V3/V5/V6/V7 在仓库内 PASS | 通过（V4 未被放宽） |
| `artifacts/B00/rule-table.md` + `fill.json` | 17 行 seq 与计划 B00 全等；T4 原文逐字（含 `name: ` 尾空格）；状态 16「不涉及」+1「未实现」；逐条证据位置实核：1011 的 UI `list[20]`/`list[22]`、G136 `supersedes` 含 F17、G117 第 2 段；1075 的 PF-002/027/028/063/064=LOCKED；1076 的 01—04=A、05—08=B；1077 的 13/68 无记录、66/28=B；1101 的 `S[11]`、CSV 1102=B04、1103=B08；1109—1120 的 RP 12 键逐键存在；1115 的 13 个失效 G 在 536 条 G 中 0 命中；1116 的 6 个部分有效 G 均在且矩阵模块 M01/M02/M05/M06 对应；1117 的 21 项在 24 个 json 中全存在、未列 3 个为 DO_NOT_REASK/G_CURRENT/RP；1118 的 R274-E01、1119 的 R274-E02、1120 的 R274-E02「冒报测试成功」均逐字命中；1114 的排除 964、保留 45—47 重映射三件 byte_preserved 实测 sha256 与 byte 全同 | 通过 |
| `artifacts/B01/rule-table.md` + `fill.json` | 10 行 seq 与计划 B01 全等；T4 原文逐字；状态 9「未实现」+1「不涉及」；536 的七段原文、FORBIDDEN_LEDGER 124 行、R274-E01/E02/E03、无五字段载体（在 `ledger/`、`artifacts/` 仅规则文本自身命中「冲突句/验证动作」）；1029 的 `GENERAL_LOCKED.json:3-4`、`打包边界.json:8 old_implementation_files=0`、`需求缺口.md:9`、PF121/FS41、基底 1 个 user.js；1037 的 index=9 行 35-36、index=10 行 39-40；1042 的 R274-E03 原文；1060 的 `04_feature_records` 两处位置与「无该目录」；1061/1062/1063/1064/1065 的 `GENERAL_LOCKED.json` 行 131-132/135-136/139-140/143-144/147-148；1063 的质量模板 3—11 行 9 项、ENGINEERING 全包 1 处；1064 的 8 个 G 各 1 条；1065 的 AGENTS §0 仅继承项、R255/R256/R254/V5 文件名 0 命中、包内 102 个文件 | 通过（S-01、S-03、S-04） |
| `artifacts/B01/remap-proposal.md` | §2 28 行 seq=1030—1059 去掉 1037/1042；逐条目标批与 `BATCH_PLAN.json` 全等；28 条锚点均落在 GM 册/包内规则（通知 16、下载/缓存 3、调度 3、瀑布流 3、图源/登录 2、撤销 1）；未发现无锚点硬塞。跨主题但主句落在目标批的有 1032（前台优先/后台缓存→B04）、1033（准入/配对→B04）、1038（准入后封面→B04）、1041（重排为主/通知并入 B08）——均按主句归位，未单独阻断 | 通过 |

### 4.1 派单 §3.4 已知争点逐条结论

| 争点 | 结论 | 位置与事实 |
|---|---|---|
| seq 1114 判「不涉及」 | 成立 | `08_来源与校验/R274_排除条目.json` 第 964 条（`list[963]`）逐字为 `06_全局最终裁决与待核证据/00_G557_ARBITRATION_LOCKED.md`；第 965 条为同目录 `04_R274_正式交接质量说明.md`；`R274_保留来源.json` 第 45—47 条把 01/02/03 三个 CSV 映射到 `05_规则效力证据_非工程施工指令/`，三件实测 byte 与 sha256 与登记全同；内容检索「全局最终裁决」4 文件 7 处、「ARBITRATION」4 文件各 1 处，与表内计数一致 |
| seq 536 判「未实现」 | 成立 | 原件 G-CAND-557 第 5 段要求「独立待核队列」含编号、具体冲突句、证据路径、风险、验证动作五字段；`artifacts/B01/rule-table.md:12` 的验收计划五项齐全，并含「禁止重复问」「实施门控」；在 `ledger/`、`artifacts/` 检索「冲突句/验证动作」只命中规则原文的派生件（`ledger/rules.jsonl`、`ledger/RULE_LEDGER.csv`）与 B01 表/fill 自身，无该结构队列文件 |
| seq 1060 判「不涉及」 | 成立（计数措辞见 S-01） | 原件全文只约束 `04_feature_records` 的归档、FSxxx-DETAIL-nn 编号、MD/JSON/ZIP 与交接核查，无界面/数据/接口行为；用户 2026-11-03 指令把它列为「不明确指导开发就不管」的例子；包内无 `04_feature_records` 目录，字符串只在该规则与其索引行出现 |
| seq 1029 的六类与 `[选择]` | 成立 | 原件「保留、修改、移除、整合、新增或待核」六类；验收计划六类逐一对应；`[选择]` 写明「PF121+FS41+09 裁决」三源、理由（包内 `old_implementation_files=0`、仅 1 份 user.js）与替代方案（先取旧版界面/清单再补盘，代价是保持待核），未声称已回源码 |
| B00 的 E1-D012-01/02/03 | 一致 | `09_需求补全与用户裁决/当前仍待核实的需求缺口.md:24-26` 三项边界与 `artifacts/B00/rule-table.md:36` 的三项描述同义，均标「尚无直接裁决」；B00 未把它们写成已决 |

### 4.2 未核验项（不影响本轮结论，如实列出）

- `06_全局最终裁决与待核证据/00_G557_ARBITRATION_LOCKED.md` 的正文：该路径是排除项、包内不存在；只核了排除登记、保留来源重映射与三件 byte_preserved 的哈希。
- R255/R256/R254/V5 的运行外壳与真实截图：包内按文件名 0 命中；1064/1065 的视觉与阻断状态无法在包内实证，表中已写「属不可核，非已核通过」。
- 旧项目 947 份源码：包内 `old_implementation_files=0`；seq 1029 的「回旧源码核对」不可验，表中已声明未回源。
- E1-D012-01/02/03 的产品行为：原件明确「尚无直接裁决」，只能核登记一致性，不能核最终行为。

## 5. 复跑命令与输出末行

### 5.1 仓库内（只读）

```
$ node tools/verify-batch-plan.mjs
...
PASS V1–V7
```

```
$ node tools/verify-batch-table.mjs B00
...
PASS BATCH-TABLE B00
```

```
$ node tools/verify-batch-table.mjs B01
...
PASS BATCH-TABLE B01
```

### 5.2 导出器确定性（临时副本 `D:\tmp\r275-v4-probe`，只复制 `ledger/`、`tools/`、`artifacts/B01/remap-proposal.md`、验收矩阵）

```
$ node tools/export-batch-plan.mjs
records=1120 batches=13 unresolved=0
...
basis 分布 {"matrix":545,"file":475,"ref":36,"record":64}
```

复跑后 `BATCH_PLAN.json`、`BATCH_PLAN.csv`、`BATCH_SUMMARY.json` 三份与仓库文件 SHA256 相同（`SAME`/`SAME`/`SAME`）。

### 5.3 V4 三个反例（同副本，改副本后跑 `node tools/verify-batch-plan.mjs`；跑完删除副本）

反例一：从 `artifacts/B01/remap-proposal.md` §2 删除 seq 1059 行。

```
FAIL 2 项：
  V4 覆盖表条目 27 ≠ 28（漏项或多出）
  V4 GENERAL 1059 G-SIDEBAR-SCROLL 应为 B01，实为 B08
```

反例二：把 §2 中 seq 1045 的目标批 `B08` 改为 `B99`。

```
FAIL 1 项：
  V4 覆盖表 seq 1045 指向未定义批次 B99
```

反例三：把 `BATCH_PLAN.json` 中表外 GENERAL seq 1029 的批次改为 `B04`。

```
FAIL 3 项：
  V4 GENERAL 1029 G01 应为 B01，实为 B04
  V5 B01 汇总 10 ≠ 逐条 9
  V5 B04 汇总 315 ≠ 逐条 316
```

三个反例均 FAIL，V4 未被放宽：覆盖表漏项、指向未定义批、表外 GENERAL 被挪批都能被抓到。
