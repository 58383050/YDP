FIRST_REVIEW_PASS

# R275 B00/B01 规则对照表与分批计划 一审 R5

- 席位：一审（非 GPT，只读独立会话；R1 FAIL → R2 FAIL → R3 PASS → R4 PASS → 本轮 R5，同席位）。
- 会话：`01a19fcd-726e-7d25-9097-e469cb4969b2`（记录 `C:\Users\24964\.codebuddy-accounts\codeg-team\workbuddy-cn2\projects\d-program files-tools-codeg-YDP\01a19fcd-726e-7d25-9097-e469cb4969b2.jsonl`；与 R4 会话 `01a19fc2-…` 不同，按写入时间最新推定，见 ⑥）。
- 账号/模型：`custom:workbuddy-cn2` / `deepseek-v4.1-flash`；来源执行助手 ID 9。
- 日期：2026-11-03。
- 判据顺序：用户本次 R5 指令 → `_intake/extracted/R275_D018/06_后发工程决定与裁决/` → `02_现行规则原件_已修正/` → `04_开发执行与验收/` → `ledger/`（仅作对照）。
- 不作判据：作者自查（`artifacts/B00/recheck*.md`、`artifacts/B01/recheck*.md`、`remap-proposal.md` 结论段）、二审 R1/R2 结论、前几轮一审结论、作者在本轮指令中的改动自述；上列只用于定位复审事项。
- 结论：**FIRST_REVIEW_PASS**（阻断 0 项；N-03 闭合、N-04 闭合、回归 0 处；新增 3 项非阻断 N-06…N-08）。

## ② 候选哈希（本轮实际读到的字节，SHA-256）

| 文件 | 字节 | SHA-256 | 与 R4 表载 |
|---|---:|---|---|
| `AGENTS.md` | 6059 | `9fb625b212c658e99a4108e09bd9066151308111f7a66fa3031001f8732dbb71` | 变（R4 `fbcd3047…`） |
| `ledger/README.md` | 5086 | `eac94d711895aa259eb6fa1cfd6b3d13b806dc31846f65174bc33b642adb8345` | 变（R4 `f3012615…`） |
| `ledger/BATCH_PLAN.md` | 22000 | `8c7d43b1aa14821cc097e36794f52dfae9fe8dbd3abf6a5254426f271f28045f` | 变（R4 `f502cea6…`） |
| `artifacts/B00/fill.json` | 13670 | `cb7ec7890518ed61d5abb719e73637982c243b73afd98dcd1473ea8980658739` | 同 |
| `artifacts/B00/rule-table.md` | 16989 | `338d621eb9de925b44601ec9d43522724d16f5681b7ab1b4da507965b713abae` | 同 |
| `artifacts/B01/fill.json` | 15282 | `47fa1ca7f4ff3fc00b7e7dc76edfeaaf6d94918054da8d6ab16a017ecd1b2e8a` | 变（R4 `e5550108…`） |
| `artifacts/B01/rule-table.md` | 24546 | `13d2bf13548ab6bbb5f83c9c05554d5f6efe631ca6f6f2095c069511a4e8a173` | 变（R4 `ffbdd802…`） |

回归对照（不在候选 7 件内，用于证明未被本次整改波及）：

| 文件 | 字节 | SHA-256 | 与 R4 表载 / 已批准值 |
|---|---:|---|---|
| `ledger/BATCH_PLAN.json` | 146955 | `cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e` | 同 |
| `ledger/BATCH_PLAN.csv` | 62880 | `eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9` | 同 |
| `ledger/BATCH_SUMMARY.json` | 2734 | `453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92` | 同 |
| `tools/export-batch-plan.mjs` | 8839 | `22bc37684c302db0a8ec4196b755a2a37128b13d19669352e73631de586ef16a` | 同 |
| `tools/verify-batch-plan.mjs` | 6697 | `750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0` | 同 |
| `tools/export-batch-table.mjs` | 3331 | `cc79f198d146bb524b1b27866989d7c79d8e7efe9a93021650c18c274cd05aee` | 同 |
| `tools/verify-batch-table.mjs` | 4716 | `8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf` | 同 |
| `ledger/rules.jsonl` | 2296572 | `cccc08e2839aa17f45e8e4a169f4a1bb91b410fcb180e851d380447c64911538` | 同（`README.md:56` 载 `CCCC08E2…1538`） |
| `ledger/RULE_LEDGER.csv` | 1101471 | `26d00eb989d1261180520cb8b3c7e4d631736205551d726842e37ef471a6247b` | 同（`README.md:56` 载 `26D00EB9…247B`） |
| `ledger/FORBIDDEN_LEDGER.csv` | 28641 | `6fa3753b7f3dce03d522ed11b1136c8910236c25774323f5ff537e4b981f236f` | 同（`README.md:56` 载 `6FA3753B…236F`） |
| `artifacts/B01/remap-proposal.md` | 4192 | `8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134` | 同 |

结论：本轮相对 R4 实际变化仅 `AGENTS.md`、`ledger/README.md`、`ledger/BATCH_PLAN.md`、`artifacts/B01/fill.json` 四件；`artifacts/B01/rule-table.md` 的变化是 `artifacts/B01/fill.json` 变化的机械导出（见 ③-4）。`B00` 两文件与全部 `tools/`、`BATCH_PLAN.json/.csv`、`BATCH_SUMMARY.json` 字节未动。

## ③ 必核 6 项逐项结论

### 1）N-03 是否真闭合

**闭合。** 全仓检索 `待二审|一审 ?R|二审 ?R|FIRST_REVIEW|SECOND_REVIEW`，活文档（`AGENTS.md`、`ledger/*.md`）命中位置只有两处：

- `ledger/BATCH_PLAN.md:258—277`（§8，分批计划/本批链的全部轮次）；
- `ledger/README.md:50—54`（**规则账**链：一审 R1 FAIL / 一审 R2 PASS / 二审 SECOND_REVIEW_PASS）——这是另一条审核链（报告 `first-review-r1/r2.md`、`second-review-r1.md`），§8 不覆盖它，`AGENTS.md:80` 也把规则账两审指到 `ledger/README.md`。两链各自单点，不构成同一事实的三处表述。

`AGENTS.md` 中「一审 R / 二审 R / 待二审」**零命中**：`AGENTS.md:83—84` 只留「审核轮次与结论见 `ledger/BATCH_PLAN.md` §8，本处不复述」+ 报告通配符。

§8 与报告首行/结论行逐行对得上：

| §8 行 | 记录 | 实际报告 | 一致 |
|---|---|---|---|
| `:258—269` | 旧版：一审 R1 PASS（0/10）/ 一审 R2 PASS（0/4）/ 二审 R1 FAIL（SR-B01）/ 二审 R2 PASS | `batch-plan-first-review-r1.md:5` PASS 0/10、`batch-plan-first-review-r2.md:5` PASS 0/4、`batch-plan-second-review-r1.md:5` FAIL 1 阻断/3 建议、`batch-plan-second-review-r2.md:5` SECOND_REVIEW_PASS | 一致 |
| `:272` | 一审 R1 FAIL（B-01） | `b00-b01-first-review-r1.md` = `FIRST_REVIEW_FAIL` | 一致 |
| `:273` | 一审 R2 FAIL（FR-01） | `-r2.md:2` = `FIRST_REVIEW_FAIL`（阻断 1） | 一致 |
| `:274` | 一审 R3 PASS，0/2（N-01、N-02） | `-r3.md:2` PASS 0 阻断 / 2 非阻断 | 一致 |
| `:275` | 二审 R1 FAIL（SR-B01、SR-B02） | `b00-b01-second-review-r1.md:1` `SECOND_REVIEW_FAIL` | 一致 |
| `:276` | 二审 R2 FAIL（R2-B01） | `-r2.md:1` `SECOND_REVIEW_FAIL`，正文标 R2-B01 | 一致（FAIL 未被抹掉） |
| `:277` | 一审 R4 PASS，0/3（N-03、N-04、N-05） | `-r4.md:1` `FIRST_REVIEW_PASS`，0 阻断 / 3 非阻断 | 一致 |

注：`:258—269` 是**修订前版本**的旧计划两审（报告前缀 `batch-plan-`），`:272—277` 是 GENERAL 修订后的本批链（前缀 `b00-b01-`）；两段在 §8 内分区清楚，`:271` 明确「此前两审结论对 BATCH_PLAN 的适用范围作废」，没有把旧版 PASS 挪用到修订后版本。

未声称未发生的结论：§8 无「二审 R3」「一审 R5」字样，无任何未产出报告的 PASS。

### 2）N-03 的改法是否造成信息丢失

**未丢失。** 逐项对照 README 被删段落与 §8：

| README 删除项 | §8 承载处 |
|---|---|
| 「一审 R1：PASS（0 阻断 / 10 建议）→ R2：PASS（0 阻断 / 4 建议）」 | `BATCH_PLAN.md:258—262` |
| 「报告：`batch-plan-first-review-r1.md`、`-r2.md`」 | `:259`、`:262` |
| 「二审 R1 FAIL（B12 出口条件把 PF 的 REMOVED 15 条当正向验收）→ 整改 → R2 PASS」 | `:264—269` |
| 「报告：`batch-plan-second-review-r1.md`、`-r2.md`」 | `:267`、`:269` |

规则账两审（一审 R1 FAIL 3 阻断 / 一审 R2 PASS / 二审 SECOND_REVIEW_PASS + 3 个报告路径 + 3 个通过版本哈希）**未被删除**，仍在 `ledger/README.md:48—56`，我按其所述逐字复核了三个报告结论（`first-review-r1.md:5` FAIL、`first-review-r2.md:5` PASS、`second-review-r1.md:5` SECOND_REVIEW_PASS）与三个哈希（`rules.jsonl`/`RULE_LEDGER.csv`/`FORBIDDEN_LEDGER.csv` 全部相符）。

从两份文档能否找到每一轮报告：`AGENTS.md:84` 的通配符 `b00-b01-first-review-r*.md` 与 `b00-b01-second-review-r*.md` 覆盖本批 6 份（目录实测 r1—r4、sr1—sr2，无缺号）；§8 载旧计划 4 份文件名；README 载规则账 3 份文件名。三条指针均可落到实体文件，无悬空。

遗留两处（非阻断，见 ④）：§8 对修订后各轮只给结论不给文件名（N-07）；`README.md:45—46` 的指针主语含混（N-08）。

### 3）N-04 是否真闭合

**闭合。**

- **七段仍在、1→7 无错位**：`artifacts/B01/fill.json:7`（seq 536，`rows["536"]`）段标记位置 38 / 139 / 181 / 269 / 394 / 493 / 603，段号顺序 1→7，无 0 段、无跳号、无「第1段」异体；段落主题与原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-557 `rule[0..6]` 一一对应（后发优先 / 禁止猜测删除 / 阶段性旧文字 / 合法旧功能保护 / 不能判明时的处理 / 一次裁决 / 实施门控，实测 rule 数组长度 7）。
- **该句只出现 1 次且在第 3 段内**：全文计数 1；段内相对位置 68/88，即第 3 段最后一个句子，其后紧接「第 4 段」；第 7 段现以「…R255/R256/R260 失败 UI 不得作真实视觉基线」收尾，已无该句。
- **方向正确**：原件 `rule[2]` 末句为「真实软件尚未实现和运行验收的事实仍必须如实保留，禁止把静态ZIP/哈希校验冒充功能验收」，`rule[6]` 末句为「…失败UI当作真实视觉基线」——句子的原件归属确在第 3 段，移回后段位与原件一致。
- **未发现新造句子或改字的迹象**：段 3 接合处为「…如实写入本行 status 与 ev。静态 ZIP/哈希校验不得冒充功能验收。」，段 7 结尾无悬空标点、无双句号；对 B00/B01 两文件全部 `loc`/`plan`/`ev` 扫描双空格、「。。」「，，」「；；」、句级重复片段，命中 0。
- 硬限制：无 R4 时的 `B01/fill.json` 字节快照，逐字节 diff 不可执行；此项以结构等价 + 语义方向 + 异常模式扫描代替，列入 ⑥。

### 4）回归：候选其余字节是否被动过

**未动。** 以 ② 的哈希逐件比对 R4 表载值：

- `artifacts/B00/fill.json`、`artifacts/B00/rule-table.md`：字节全等，且 B00 表在临时副本重新导出后与仓库字节全等（`338d621e…`）。
- `ledger/rules.jsonl`：`cccc08e2…11538`，与 README 记录的已批准版本哈希一致；另按账本 `textSha256` 独立重算 27 条，27/27 自洽。
- `ledger/BATCH_PLAN.json` / `.csv` / `BATCH_SUMMARY.json`：三件字节全等；`verify-batch-plan.mjs` 打印的 `BATCH_PLAN.csv` 指纹 `eb7d997d…` 与当前文件哈希相同，说明 CSV 与 JSON 未脱钩。
- `tools/` 四个脚本（含本轮未涉及的 `export-batch-plan.mjs`、`verify-batch-plan.mjs`）：字节全等，本次整改没有改校验器。
- `artifacts/B01/rule-table.md` 虽有变化，但在临时副本用 `tools/export-batch-table.mjs` 对当前 `fill.json` 重导后得到相同字节（`13d2bf13…`），即该文件是导出产物，不是手改表绕过 fill。
- 行号引用未被 §8 追加打断：两文件引用的 `BATCH_PLAN.md:39`（§2 的 B05 行）、`:102`（UI 分布 B03 18/B04 4/B05 15/B00 1）、`:219`（B00 出口条件）、`:222`（PF LOCKED 96）、`:242—246`（B00 17 条与 E1 未决）现状逐条对得上；§8 的追加落在 256 行之后，未移动任何被引用行。

### 5）两张表

- **行数与状态**：B00 17 行，`{不涉及 16, 未实现 1}`；B01 10 行，`{未实现 9, 不涉及 1}`。与 `AGENTS.md:85`「各 17 / 10 条，未判定 0」一致。
- **原文列逐字节**：27 个单元格按导出器转义规则还原（`<br>`→换行、`\|`→`|`）后与 `ledger/rules.jsonl` 的 `text` 全等，**27/27**；`id`/`原件`/`条目` 三列同格核对 **27/27**（其中 12 条无编号记录按导出器规则渲染为「（无编号）」，与 `r.id === null` 对应，不是缺值）。
- **四列与 fill 逐格相等**：实现位置 / 验收计划 / 证据 / 状态 **27/27** 全等，0 处差异；两文件 fill 键集合与表行 seq 集合互为子集（`unknownFill=[]`，无多余键）。
- **账本侧未被改动**：27 条 `sha256(text)` 与 `textSha256` 全部相符。
- **计数三方一致**：`BATCH_PLAN.json` 逐批 17/10/75/196/315/153/76/52/24/5/19/16/162 合计 1120；`BATCH_SUMMARY.json` 同序同值；§2 表逐行相加同值。`basis` 分布 `matrix 545 / file 475 / ref 36 / record 64`，与 §1 的五级拆分相容。
- **未靠改状态凑 PASS**：无「已实现」；B01 唯一「不涉及」是 seq 1060，附用户指令依据；B00 的 16 条「不涉及」均附包内文件名 + 索引/键名/行号（含 1115 的 index522、1109—1119 的 `RULE_PRECEDENCE_G557.json` 键号、1117 的 21 项缺件 0）。

### 6）实跑结果

见 ⑤，三条命令 `exit=0`，末行 `PASS V1–V7`、`PASS BATCH-TABLE B00`、`PASS BATCH-TABLE B01`。运行后 `git status --porcelain` 与开审前完全一致（只有既有的 M/?? 项），校验器未写入任何差异。

## ④ 新发现问题（均为非阻断，不计入 FAIL）

### N-06（非阻断）§8 末行仍是「待二审 R3」，与当前候选状态不符

- 位置：`ledger/BATCH_PLAN.md:277`「…一审 R4：FIRST_REVIEW_PASS（0/3）→ 待二审 R3」。
- 事实：R4 PASS 之后作者又按 N-03/N-04 改了 4 个文件（② 哈希已证），本批候选已不是 R4 所 PASS 的那一份；按 `AGENTS.md:63`（二审仅在一审 PASS 且候选一致时调用）与 `first-review.md`「一审后发生实质修改需重新一审」，当前应处于「整改后待一审 R5」。
- 影响：不改变任何规则内容、表格判定或数字；方向也不是「虚报通过」（它只是把待办写旧了）。但 §8 是本轮确立的唯一轮次权威，末行是全文档唯一的当前状态陈述，外部读者会据此认为可直接进二审。
- 建议：写 R5 结论行时同时补一句「R4 PASS → 按 N-03/N-04 整改 → 待一审 R5」，一行内完成，不新增文档、不新增机制。

### N-07（非阻断）§8 对修订后各轮只记结论，不记报告文件名

- 位置：`ledger/BATCH_PLAN.md:272—277`（R1—R4、SR R1—R2）无 `报告：` 行；同节 `:259`、`:262`、`:267`、`:269` 对旧版两审均给了文件名。
- 影响：本批 6 份报告只能靠 `AGENTS.md:84` 的通配符定位，§8 单独阅读时不可追溯；不影响结论正确性。
- 建议：在已有两行内追加文件名，或一次性在 §8 增一条「本批报告统一前缀」的说明；不新增文件。

### N-08（非阻断）`README.md:45—46` 的指针主语含混

- 位置：`ledger/README.md:45—46`「账本（规则导出）已两审通过；分批计划因 GENERAL 逐条归属修订，此前两审结论对修订后的版本不适用；审核轮次与结论见 `BATCH_PLAN.md` §8，本处不复述。」
- 事实：该句前半讲规则账、后半讲分批计划，第三分句的指针实际只对分批计划成立——§8 不含规则账两审（规则账轮次仍在紧接的 `**规则账**` 小节，`:50—54`）。
- 影响：信息未丢（两链各在单点），只是顺着指针去找规则账轮次会落空；不构成互相矛盾。
- 建议：把指针主语写成「分批计划审核轮次见 §8」，或把规则账轮次一并纳入 §8 的覆盖范围说明。

### 关于 N-05（不重开）

`artifacts/B01/fill.json` 中「悬浮侧栏、G394-G398、G523-G541、G543-G547」仍为 1 处，与 `GENERAL_LOCKED.json` 逐字相同 34 字，属表头 30 字阈值对 Locked 编号枚举的误伤；本轮指令已声明不作阻断，我据此不重开，也不因该项判 FAIL。

## ⑤ 复跑命令与实际末行

环境：Windows 10 + PowerShell 5.1（本机 Bash 工具不可用，用 PowerShell 执行同一条 node 命令，命令与参数未改），工作目录 `D:\program files\tools\codeg-YDP`。

| 命令 | 退出码 | 实际输出（末两行） |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `  B04  S14 …` → **`PASS V1–V7`** |
| `node tools/verify-batch-table.mjs B00` | 0 | `统计：不涉及 16 / 未实现 1` → **`PASS BATCH-TABLE B00`** |
| `node tools/verify-batch-table.mjs B01` | 0 | `统计：未实现 9 / 不涉及 1` → **`PASS BATCH-TABLE B01`** |

补充只读核对（`node -e`，不写仓库）：27 条原文逐字 27/27、四列 27/27、`textSha256` 27/27、G-CAND-557 rule 数组长度 7、`fill.json` 中「只允许」0 次、BATCH_PLAN 逐批计数合计 1120、`BATCH_SUMMARY.json` 键集 `id,name,order,deps,modules,records,note`（无 `scope`）。导出器在 `D:\tmp\r275-r5-regen-694890735` 副本运行，比对后已删除；仓库内未新增任何文件。

## ⑥ 未核验项（不影响本结论）

- **B01/fill.json 的 R4 基线字节**：目录中无历史快照，也没有提交承载该版本，因此 N-04 只能核结构、段位、句子计数与异常模式，不能做「R4 → R5」逐字节 diff。同理 `AGENTS.md` / `ledger/README.md` / `ledger/BATCH_PLAN.md` 的 R5 改动范围以「哈希变化 + 内容逐段比对 + 引用行号未破」判定，不是行级 diff。
- **会话身份**：本报告所列会话 ID 按项目目录下最新写入的 `.jsonl` 推定，无法自证「只读、非作者会话」；席位与模型档位只能陈述，不能独立举证。
- 产品功能、性能、故障恢复、数据安全运行验收与真实 UI 截图：当前无产品代码，不作任何通过结论；`artifacts/B01/rule-table.md` 表尾已写「B01 不得当作已验」。
- `ledger/summary.json`（`3be59665…`）：不在本轮候选清单、无 R4 基线，只核了它与 `README.md:12` 的用途描述一致，未重算 24 个源文件的 SHA-256。
- `B00/fill.json` 中 seq 1114 的「按内容检索命中 4 个文件 7 处」等经验性计数：该文件本轮字节未变，沿用 R4 的核验范围，本轮未重算。
- 用户 2026-11-03 关于 seq 1060 的指令「若明确指导开发才管，找不到该要求则不管」：仓库内仍无独立原始记录，只见于 `artifacts/B01/fill.json` 表尾与既往报告转述；沿用既往「不涉及」判定，未据此新判。
- E1-D012-01/02/03 的产品行为：原件明确「尚无直接裁决」，未代作用户裁决。
- 旧工程、旧补丁链与 tag `pre-redo-2026-11-03`：未读取、未运行。
