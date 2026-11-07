SECOND_REVIEW_FAIL

# R275 分批修订与 B00/B01 规则对照表二审 R1

- 日期：2026-11-03。
- 结论：2 项阻断，2 项建议。计数、原文对齐、导出确定性和指定的三个 V4 反例通过；两张表的验收判据存在实质错误，因此不予 PASS。
- 范围：本次指定的全部候选，以及 AGENTS.md、ledger/README.md 和必要的包内证据。
- 判据顺序：本轮用户明确指令（包括两条 2026-11-03 指令）→ 02 原件；06/09 用于核对适用边界与引用。rules.jsonl、一审报告、作者自查均未代替原件。下文的 02/04/05/06/08/09 路径均相对 _intake/extracted/R275_D018/。
- 仅读取现有文件。导出器及反例仅在 D:\tmp\r275-sr-2ge1mc79 副本运行，该目录已删除。未读取旧工程或归档 tag。

## ② 阻断项

### SR-B01：seq 1115 将“失效条款退出当前规则集”扩大为“对应功能全部不存在”

- 位置：artifacts/B00/fill.json:72；artifacts/B00/rule-table.md:23。
- 当前验收计划逐字为：“B12 回扫时确认这 13 条对应功能无任何实现或入口”。
- 原件依据：
  - 02/RULE_PRECEDENCE_G557.json:8 的键为 fully_invalid_G_not_in_active_set，其数组包含 G-CAND-19（:12），约束对象是失效 G 条款进入当前规则集的资格。
  - 02/G_CURRENT_EFFECTIVE_CLEAN.json:4809，G-CAND-543，index=522、rule[0]：撤销 G19 的库外反查禁令，明确允许选取正式图库以外的杂图文件夹逐张搜图，“G19仅作为历史记录存档，不得继续阻止本专项”。
  - 同文件:4985、:4988、:4991（G557，index=536，rule[0]/[3]/[6]）要求执行仍有效条款、保护合法功能，并明确 G543 撤销 G19。
- 为什么阻断：原件能证明 13 个旧编号不在 active set，不能推出其涉及的所有功能都应没有实现或入口。现计划把规则效力检查变成了功能删除判据；对 G19 所涉库外搜图，这会否定 G543 明确保留的正规功能。检索 13 个编号命中 0，只证明编号集合正确，不能证明该负向功能断言正确。
- 必须整改：在既有这一行中，将验收对象限定为失效条款及其被覆盖的行为；仍有效的后发功能按对应现行原件验收。不能用这 13 个编号一揽子判其主题功能或入口不存在。不需要增加文件或机制。

### SR-B02：seq 1064/1065 的验收计划重新采用旧阶段阻断与被 G557 否定的 R256 视觉基线

- 位置：
  - artifacts/B01/fill.json:63、:64；artifacts/B01/rule-table.md:20（1064）。
  - artifacts/B01/fill.json:70、:71；artifacts/B01/rule-table.md:21（1065）。
- 当前判定：
  - 1064 将“R254 UI 静态验收未通过与缺失 V5 运行外壳均保持阻断”作为未来验收计划；证据列又称“包内无 R254/V5 产物，阻断无解除载体”。
  - 1065 将“R256 新预览才是现行视觉基线”直接写入验收计划。
- 原件依据：
  - 上述句子确实分别出自 02/GENERAL_LOCKED.json:144、:148，index=36/37；原文列保留这些句子没有错误。
  - 但 02/G_CURRENT_EFFECTIVE_CLEAN.json:4985（G557 rule[0]）禁止同时执行冲突的新旧方案；:4987（rule[2]）明确历史阶段文字、原 947 源码当轮只读等不能成为当前开发禁令；:4991（rule[6]）明确“不能把R255/R256/R260失败UI当作真实视觉基线”。
  - 06/R275_后发工程决定.md:7—10 进一步确认：不恢复被否定的 V5；旧源码路径、旧工程状态、保全 947 文件或必须运行旧工程等只是来源记录；建立新工程独立运行/测试基线。
  - B01 自身 seq 536 的验收计划（fill.json:7、rule-table.md:12）也已采纳 G557 的失败 UI 禁作基线要求。
- 为什么阻断：两行的状态“未实现”如实，但其后续断言仍有冲突。把 R254/V5 旧工程缺件继续列为新工程阻断，及把 R256 宣布为当前视觉基线，均不能通过“这些文件未提供、尚未核验”来获得执行效力。这是现有原件间可以定位的效力冲突，不需要取得旧项目后才能发现。
- 必须整改：在既有两行的判定列中区分有效产品/UI 要求与历史阶段记录，按 G557 和本工程当前边界确定验收；保留合法的原视觉继承、不得复活撤销功能、独立可运行副本及真实截图等要求，不将旧 R254/V5 状态或 R256 失败预览设为当前前提/基线。原文列保持逐字。表尾移交 B05 的登记不解决这一判据冲突，也不能据此将两行判为已验。

## ③ 建议项

| 编号 | 位置 | 事实与建议 | 是否阻断 |
|---|---|---|---|
| SR-N01 | AGENTS.md:84—86；ledger/BATCH_PLAN.md:235、:238 | AGENTS 所指 batch-plan-*-review-*.md 只对应旧计划审核，新修订报告实际名为 b00-b01-first-review-r*.md；“下一步出表”已落后于两张表现状，B04 仍写 312，而当前为 315。§7.1 的“36 条逐条判断”未含新增 GENERAL 28；排除 GENERAL 后的 18 整册合计是 466，:235 仍写 475。建议在既有文字内同步。§1/§2 和实际归属正确，故不升级。 | 否 |
| SR-N02 | artifacts/B01/fill.json:55；rule-table.md:19 | “正式规范文本以 AGENTS.md 顶替”应限定为采用本工程已明确的现行工程约束，不能成为缺失规范附件已完整覆盖的证明。列举的治理约束和交付模板可以落实，缺失路径也已如实标出，当前未声称已实现；建议收窄这一等价替代断言。 | 否 |

## ④ 必核五项逐项结论

### 1. 计数闭合：通过

独立读取 24 个原件 JSON，以 file + index 回取每条原件，逐条比较 record、全部字段渲染后的 text、textSha256：1120/1120 一致，空原文 0。DO_NOT_REASK 单独成账，不混入这 1120 条。计划 seq 集合与规则账完全相同，各出现一次；无重复、遗漏或多余 seq；JSON/CSV 的 1120 个五元组一致。

位置：ledger/rules.jsonl:1—1120；ledger/BATCH_PLAN.json 的 assignments[0..1119]；ledger/BATCH_PLAN.csv:2—1121。独立统计五级为 545 / 36 / 64 / 292 / 183，合计 1120；其中 file: 共 475，等于 292 + 183，与 BATCH_PLAN.md:18—24 一致。

以下“实际构成”按原件文件统计；Mxx 部分只统计 G_CURRENT_EFFECTIVE_CLEAN，由包内验收矩阵的需求模块列取模块。未把 UI 引用记录或 DOMAIN 内的 G 同号记录加进 Mxx，避免混用口径。逐项与 §2 比较，而非只比较分项之和。

| 批次 | §2 位置 | 实际构成（每项与 §2 相等） | records |
|---|---|---|---:|
| B00 | ledger/BATCH_PLAN.md:34 | 效力顺序 12 + DOMAIN 3 + S10 1 + UI 1 | 17 |
| B01 | :35 | M00 1 + GENERAL 9 | 10 |
| B02 | :36 | M03 22 + GM_F03 20 + GM_F14 14 + DOMAIN 9 + S 8 + GENERAL 2 | 75 |
| B03 | :37 | M02 121 + GM_F01 28 + GM_F02 29 + UI 18 | 196 |
| B04 | :38 | M05 271 + GM_F04 26 + GM_F15 4 + DOMAIN 2 + S 5 + UI 4 + GENERAL 3 | 315 |
| B05 | :39 | M01 53 + GM_F05 35 + GM_F07 18 + GM_F06 15 + GM_F10 11 + DOMAIN 3 + UI 15 + GENERAL 3 | 153 |
| B06 | :40 | M04 13 + GM_F08 32 + GM_F12 15 + GM_F09 11 + DOMAIN 2 + GENERAL 3 | 76 |
| B07 | :41 | M07 18 + GM_F11 33 + DOMAIN 1 | 52 |
| B08 | :42 | M09 5 + GM_F13 1 + DOMAIN 1 + S 1 + GENERAL 16 | 24 |
| B09 | :43 | M08 5 | 5 |
| B10 | :44 | M06 17 + DOMAIN 1 + S 1 | 19 |
| B11 | :45 | M10 10 + DOMAIN 2 + S 3 + GENERAL 1 | 16 |
| B12 | :46 | PF 121 + FS 41 | 162 |
| 合计 | :48 | 13 批 | 1120 |

ledger/BATCH_SUMMARY.json 的 batches[0..12].records 与上述每批相等，total=1120；全部批次无 scope 字段。§2 是现有构成说明的唯一权威。§4 的 64 个（批次、编号）与 plan 中 basis=record: 的 64 条全等。UI 分布为 B00 1 / B03 18 / B04 4 / B05 15，与 BATCH_PLAN.md:99—102 一致。

### 2. GENERAL 28 条归位：归属可成立，未发现无原件主题锚点的硬塞

已逐条打开 remap-proposal.md:17—44，对照规则账相应 seq，并回读 GENERAL_LOCKED.json 原件。下表给每条独立核对结果；“原件”列均指 02/GENERAL_LOCKED.json，索引从 1 起。模块/批次是本工程组织选择，原件本身没有 B 编号。

| seq / ID | 提案位置 | 原件位置 | 归批及原文锚点 | 判定 |
|---|---|---|---|---|
| 1030 G02 | remap-proposal.md:17 | index=2，:8 | B06：P/Y/D 原文件、目录命名；目录命名同时约束 B03，提案已注明引用 | 成立 |
| 1031 G03 | :18 | index=3，:12 | B06：正式下载失败无限重试、无暂停、成功不重复；GM_F08 index=30 GM-316 同题 | 成立 |
| 1032 G04 | :19 | index=4，:16 | B04：前台与后台任务优先级及后台持续处理；不是对某个 UI 控件的要求 | 成立，跨业务调度义务须完整保留 |
| 1033 G05 | :20 | index=5，:20 | B04：获取合格作品、封面与相似配对的处理链；GM_F04 index=7/23 的 GM-138/324 有同轮门控锚点 | 成立，不代表封面/来源全部改归 B04 |
| 1034 G06 | :21 | index=6，:24 | B05：同 PID 逐页卡片、页序归组；GM_F05 index=7/8 GM-029/030 同题；逐页下载状态仍须验 | 成立 |
| 1035 G07 | :22 | index=7，:28 | B06：无本地图片不得统一判缺失/强制补回；GM_F12 index=1/2 GM-263/264 约束标记与主动补回 | 成立 |
| 1036 G09 | :23 | index=8，:32 | B02：图片源与名称源优先级；S_CURRENT index=2 S03-2 同题 | 成立 |
| 1038 G11 | :24 | index=10，:40 | B04：真实尺寸及统一准入先于封面处理，属于候选进入处理链的门控 | 成立 |
| 1039 G12 | :25 | index=11，:44 | B11：作品标题伪前提及撤销范围；DOMAIN index=15 RUN-14 同题 | 成立 |
| 1040 G13 | :26 | index=12，:48 | B05：标签的真实展示位置，不新增展示位；GM_F03 index=19 GM-312 同题，来源优先级义务仍保留 | 成立 |
| 1041 G14 | :27 | index=13，:52 | B05：整轮检索后全流重排；GM_F05 index=11/33 有重排例外；原文同时含合并通知，提案明确 B08 引用 | 成立，不得遗漏通知子句 |
| 1043 G15 | :28 | index=15，:60 | B08：A01 右侧通知栏实时状态、完成内容及合并 | 成立 |
| 1044 G16 | :29 | index=16，:64 | B02：仅 P/D 软件内登录、失效直达既有登录；S08 系为同题，右栏提醒是跨批义务 | 成立 |
| 1045 G17 | :30 | index=17，:68 | B08：A03 注销账号归档待办的普通区汇总与处理入口 | 成立 |
| 1046 G19 | :31 | index=18，:72 | B08：A04 人工关联确认通知及点击入口；不自动合并 | 成立 |
| 1047 G22 | :32 | index=19，:76 | B08：A06 疑似错图集中人工审核提醒；点击不自动批准 | 成立 |
| 1048 G24 | :33 | index=20，:80 | B08：B01—B06 事件进入通知栏的范围 | 成立 |
| 1049 G25 | :34 | index=21，:84 | B08：B07—B12 事件进入通知栏的范围 | 成立 |
| 1050 G26 | :35 | index=22，:88 | B08：不加入右侧栏的真实含义，禁止推定旧 UI 存在 | 成立 |
| 1051 G27 | :36 | index=23，:92 | B08：C01—C04、D01—D03 的侧栏范围及业务边界 | 成立 |
| 1052 G28 | :37 | index=24，:96 | B08：34 项事件的 4/18/12 分区 | 成立 |
| 1053 G29 | :38 | index=25，:100 | B08：重要通知 A02>A01>A15>A09 固定顺序 | 成立 |
| 1054 G30 | :39 | index=26，:104 | B08：N01—N04 合并、完成、重启生命周期 | 成立 |
| 1055 G-N05-N08 | :40 | index=27，:108 | B08：通知未读、可见已读及清理边界 | 成立 |
| 1056 G-N09-N12 | :41 | index=28，:112 | B08：通知排序、折叠、真实入口、计数单位 | 成立 |
| 1057 G-N13-N16 | :42 | index=29，:116 | B08：状态改变未读、右侧浮层、分组与待办递减 | 成立 |
| 1058 G-N17-N19 | :43 | index=30，:120 | B08：可见已读、分组标题已读、原卡复发激活 | 成立 |
| 1059 G-SIDEBAR-SCROLL | :44 | index=31，:124 | B08：同流滚动、重要区不 sticky/fixed、浮层不挤压图库 | 成立 |

“主题唯一指向”可作为主要处理职责的归属说明，不能解释成每条的所有子句只涉及一批；以上已点出跨主题义务。当前没有因此新造产品规则或删掉原文，所以不以该措辞阻断。余下 9 条 GENERAL（index=1/9/14/32—37）确属基线、引用识别、流程、治理与全局 UI 约束；保留 B01 的归属成立，其验收判据问题单列 SR-B02。

### 3. V4：指定三个反例全部被拒绝

代码位置：tools/verify-batch-plan.mjs:71—84。

- :72—76 保留 GM15 + PF/FS/RULE_PRECEDENCE 共 18 个完整文件各自不跨批的检查；实际文件条数为 292 + 121 + 41 + 12 = 466。
- :78—80 从 remap-proposal.md 读取覆盖表并要求 28 个唯一 seq。
- :81—84 对全部 37 条 GENERAL 逐条检查；表外目标固定 B01，并检查目标批次存在。
- GENERAL 的原“整册一致”确已改为显式逐条约束，并非删除检查。这里证明的是本次指定约束和三个反例，不声称可机械证明每条主题归属。

在临时副本内逐个恢复基线后实际运行 node tools/verify-batch-plan.mjs：

| 反例 | 实际改动 | 退出码 | FAIL 与末行 |
|---|---|---:|---|
| 覆盖表漏一条 | 删除提案中 seq 1030 的整行，保留计划不动 | 1 | FAIL 2 项；含“V4 覆盖表条目 27 ≠ 28”；末行“V4 GENERAL 1030 G02 应为 B01，实为 B06” |
| 指向不存在的批 | 提案 seq 1030 的目标 B06 改为 B99 | 1 | FAIL 1 项；末行“V4 覆盖表 seq 1030 指向未定义批次 B99” |
| 表外 GENERAL 跨批 | 计划 seq 1029 改 B06，同时调整 SUMMARY 的 B01/B06 records，使 V5 计数仍闭合 | 1 | FAIL 1 项；末行“V4 GENERAL 1029 G01 应为 B01，实为 B06” |

第三例同步汇总数，是为了确认拒绝来自 V4。三个拒绝均实际发生，未仅靠阅读代码推断。

### 4. 两张表：原文/引用通过，验收语义未通过

表的原文、ID、file、index 已回到原件全量对齐；在副本重新导出后，两张 rule-table.md 与当前字节完全一致，四个判定列也确实由各自 fill.json 产生。B00 为 16 条“不涉及”+1 条“未实现”，B01 为 1 条“不涉及”+9 条“未实现”；没有空白或“待填”。

以下逐条核了证据位置及验收可断言性。表内将原件登记、效力/流程登记判为“不涉及”，不等于免除其约束；这些行未以“本批没做”为免责依据。未来文件、未来用例、B05 验收证据均未冒充已有证据。

#### B00 17 条

| seq / 对照表位置 | 已打开的原件与证据 | 独立结论 |
|---|---|---|
| 1011，rule-table.md:12；fill.json:4—8 | UI_CHOICES index=21 list[20] 为 DEFERRED；index=23 list[22] 为 CANCEL，ref=G136；G136 choice 与 supersedes、G117 rule[1] 均含取消左主导航的对应内容 | “不涉及”成立，且有本轮用户明确删除指令；可断言后续不复活左主导航 |
| 1075，:13；fill:10—14 | DOMAIN index=10 RUN-09；G01/02/03 choice=A；PF index=2/27/28/63/64 均 LOCKED | 结案登记成立；B12 按各自状态验功能，不重问 |
| 1076，:14；fill:16—20 | DOMAIN index=11 RUN-10；G01—04=A、05—08=B，逐个存在 | 结案登记成立；现行 choice 可逐个断言 |
| 1077，:15；fill:22—26 | DOMAIN index=12 RUN-11；G13/G68 在现行 G 中无记录，G66/G28 均 B | 不执行撤销条目、保留最终 B 的登记成立 |
| 1101，:16；fill:28—32 | S_CURRENT index=12 S10；计划 CSV:1103 对应 seq1102→B04，:1104 对应 seq1103→B08 | 拆分登记成立；未自行裁决被拆规则的产品结果 |
| 1109，:17；fill:34—38 | RULE_PRECEDENCE 第1键 authority；G557 choice；验收矩阵 G557→M00 | 效力指向登记成立 |
| 1110，:18；fill:40—44 | RULE_PRECEDENCE 第2键；06/G557_规则效力裁决.md:1、:3 | 单次选择与旧 A/B 失效登记成立 |
| 1111，:19；fill:46—50 | RULE_PRECEDENCE 第3键 release=R274；06/R275_后发工程决定.md:3、:8 | 历史发布标识登记成立，不倒退执行旧工程步骤 |
| 1112，:20；fill:52—56 | RULE_PRECEDENCE 第4键；G557 effective_date=2026-10-29 | 日期登记成立 |
| 1113，:21；fill:58—62 | RULE_PRECEDENCE 第5键四段 policy；06/G557 裁决:7/8/10/9 对应；BATCH_PLAN.md:222、AGENTS.md:33—34 确有引用内容 | 四段效力登记成立；失效剔除的具体验收不得采用 1115 的扩大解释 |
| 1114，:22；fill:64—68 | RULE_PRECEDENCE 第6键；08/排除条目 list[963]/[964]；08/保留来源 list[44..46] | 排除登记成立，详见下文；没有把缺失正文伪装为读过 |
| 1115，:23；fill:70—74 | RULE_PRECEDENCE 第7键13项与现行 G 集合逐个比较，全部不存在 | 编号证据真实、“不涉及”作为清单登记可用；“对应功能全部不存在”的验收计划错误，SR-B01 |
| 1116，:24；fill:76—80 | RULE_PRECEDENCE 第8键6项全部存在；矩阵115/117=M01、126=M02、428=M05、550/554=M06；计划各对应批一致 | 部分有效登记成立，兼容部分仍需承载批验收 |
| 1117，:25；fill:82—86 | RULE_PRECEDENCE 第9键21项逐名存在；02 共24个 JSON；账本 file 集合23册包含这21项 | 来源清单登记成立 |
| 1118，:26；fill:88—92 | RULE_PRECEDENCE 第10键；05/01_待取证队列_不重问全局政策.csv:2 R274-E01 的证据/状态/禁止动作逐格一致 | 待核登记成立，不按统计猜删 |
| 1119，:27；fill:94—98 | RULE_PRECEDENCE 第11键；同 CSV:3 R274-E02；AGENTS.md:33—34 | 历史阶段声明登记成立；也构成核对 B01 旧阶段门槛时的旁证 |
| 1120，:28；fill:100—104 | RULE_PRECEDENCE 第12键 NOT_VERIFIED_NOT_PASSED；CSV:3；G557 rule[2]（原件:4987） | “未实现”属全工程真实交付状态及留证义务，不是新增产品功能；可以据每批证据检查声明真实性，未冒报运行通过 |

seq 1114 的专项核验：

- 08/R274_排除条目.json 的第 964 条 list[963] 逐字为 06_全局最终裁决与待核证据/00_G557_ARBITRATION_LOCKED.md，第 965 条 list[964] 为同目录 04_R274_正式交接质量说明.md。
- 08/R274_保留来源.json 第45/46/47条 list[44..46] 分别将旧目录的 01/02/03 CSV 重映射到 05_规则效力证据_非工程施工指令/，mode 均 byte_preserved。
- 对目标三件实际字节计算，尺寸与 SHA256 均等于登记值：
  - 01：1193 bytes，b4735dd52b6c594601a04dcdbc90aa70829e8dd5aace30adb68d9ca757bb9478。
  - 02：2088 bytes，bc3efa77a43fad413502239ec1e94abb97a36899d7c5db066c81ee7e4a47dc28。
  - 03：130121 bytes，3a09c60f29b86063f8eacb60be265552b3884dd2969d88f59b32e02025283af6。
- 包内“全局最终裁决”实测 4 文件7次，“ARBITRATION”4文件4次，与证据列一致。06/G557 裁决:7—12 与 G557 前六段对应，第七段实施门控不在该六条原则中；没有补读或补写被排除正文。

#### B01 10 条

| seq / 对照表位置 | 已打开的原件与证据 | 独立结论 |
|---|---|---|
| 536，rule-table.md:12；fill.json:4—9 | G_CURRENT index=536，:4981—4996；RULE_PRECEDENCE:8—22；FORBIDDEN_LEDGER 124条CSV记录含表头；05队列CSV:2—4 | “未实现”成立。验收包含编号、具体冲突句、证据路径、风险、验证动作五字段、禁重问和实施门控。ledger/artifacts 中未发现可充当本仓该五字段待核队列的现成载体；原文派生、自查和表自身不是队列。可写字段/禁止行为/真实证据断言 |
| 1029，:13；fill:11—16 | GENERAL index=1，:3—4；08/打包边界.json:8；09缺口.md:9；PF121/FS41；唯一授权代码目录实际1文件 | 六类“保留/修改/移除/整合/新增/待核”全部覆盖，保护/依赖/撤销/不臆造等要求均保留。[选择] 三源基线有理由与替代方案；未声称回旧源码或完整性已验。应以待产出盘点的逐行分类和证据验收，不能凭本表先宣称旧功能已盘全 |
| 1037，:14；fill:18—23 | GENERAL index=9，:35—36；index=10 是 G11（:39—40）；账本 seq1037/index9 | “未实现”成立；四元组与同数字不同含义分别列项可形成断言 |
| 1042，:15；fill:25—30 | GENERAL index=14，:55—56；05队列CSV:4 R274-E03；06/R275 工程决定:8 | “未实现”成立；已比对/未比对与新改留分类可验。原件存在，R274-E03 存在，不能把自身行引用当完成证据；旧源码取证手段按当前禁止读取旧工程的边界执行 |
| 1060，:16；fill:32—37 | GENERAL index=32，:127—128；用户明确“不明确指导开发则不管”；04/非G规则完整索引.csv:98 | “不涉及”成立。原文确为功能记录归档、编号、MD/JSON/ZIP 与交接流程，无产品界面/数据/接口行为。本轮不要求恢复04_feature_records。字符串实测2文件3次，原件:128为2次、索引:98为1次 |
| 1061，:17；fill:39—44 | GENERAL index=33，:131—132；UI index21/23；BATCH_PLAN.md:244 | “未实现”记录的是未来确有新增功能 Grill 时的条件性流程约束；当前不触发新 Grill。逐题独立、详尽信息、未确认不 Locked 等均可检查，不据旧阶段文字停止当前工程 |
| 1062，:18；fill:46—51 | GENERAL index=34，:135—136；与1061相同的适用条件 | “未实现”作为条件性流程约束可接受；可验 Pending、独立编号、冲突不凑题。没有强行重问已 Locked |
| 1063，:19；fill:53—58 | GENERAL index=35，:139—140；AGENTS §4/§5；04质量模板:3—11逐行9字段 | 显式治理项有可执行内容，标“未实现”成立；两个旧规范路径均不存在，ENGINEERING_GOVERNANCE只在GENERAL:140自引1次。不得因AGENTS替代措辞推定缺失规范全文已核，见SR-N02 |
| 1064，:20；fill:60—65 | GENERAL index=36，:143—144；包内边界old_implementation_files=0；8个G引用逐个存在；BATCH_PLAN.md:39/:102 | “未实现”真实，UI契约/流程/预览/用例及现行产品要求可施工；验收计划中的旧阶段阻断存在效力错误，SR-B02 |
| 1065，:21；fill:67—72 | GENERAL index=37，:147—148；AGENTS:10—11；BATCH_PLAN.md:39；G557:4991 | “未实现”真实，原视觉继承与禁止复活有可施工内容；R256现行基线判据与G557冲突，SR-B02 |

补充核验：

- B01 引用的 G479/126/394/398/523/541/543/547 在原件中各唯一存在，index 分别为 458/119/377/381/502/520/522/526；没有靠邻近编号推定存在。
- 09 目录 D001—D018 共18份裁决；08/打包边界.json 的 old_implementation_files=0；原件目录仅有一份获授权 user.js。seq1029 的替代方案是取得可信旧版界面/功能清单，不是恢复禁读旧工程。
- 1064/1065 的移交确在 artifacts/B01/fill.json:78、rule-table.md:27；两行仍未实现，未改动 plan 归属，B01 未声称已验。该登记是规则本体的验收落点移交，不是把 B05 某一个既有 seq 当作两条 GENERAL 的全部替代。SR-B02 必须在移交的现有验收计划内解决。
- B00 的 E1-D012-01/02/03 登记（rule-table.md:36；fill.json:112；BATCH_PLAN.md:245—246）与09缺口.md:24—26三项逐个对应，均保留“尚无直接裁决”，没有混用邻近规则默认产品行为。

### 5. 文档自洽与真实性：未发现虚构 PASS，存在非阻断滞后文字

AGENTS.md:80—83、ledger/README.md:45—46 已区分“账本两审通过”“修订前计划两审通过但已失效”“本次修订一审 R3 PASS、待二审”，与实际报告文件一致。以下只是核实报告及其结论存在，不引用其 PASS 作为本轮正确性判据。

| 状态陈述位置 | 实际报告与可核位置 | 结论 |
|---|---|---|
| README:50—51 账本一审R1 FAIL | artifacts/rule-ledger/first-review-r1.md:5、:8—25 | 存在，3阻断相符 |
| README:52—53 账本一审R2 PASS | first-review-r2.md:5、:9—15 | 存在 |
| README:54—55 账本二审PASS | second-review-r1.md:5、:11 | 存在，且其自身写明当时未取得R2报告正文的核验边界；本轮不替其补证 |
| BATCH_PLAN:258—259；README:60—61 旧计划一审R1 PASS | batch-plan-first-review-r1.md:6、:13—26 | 存在，0阻断/10建议 |
| BATCH_PLAN:260—262；README:60—61 旧计划一审R2 PASS | batch-plan-first-review-r2.md:7、:15—22 | 存在，0阻断/4建议 |
| BATCH_PLAN:264—267；README:62—63 旧计划二审R1 FAIL | batch-plan-second-review-r1.md:6、:9—21 | 存在，1阻断/3建议 |
| BATCH_PLAN:268—269；README:62—63 旧计划二审R2 PASS | batch-plan-second-review-r2.md:6、:9—22 | 存在，原阻断及3建议关闭 |
| BATCH_PLAN:270—271 旧PASS随后因修订失去适用性 | 上述旧报告存在；:271明确作废其对修订版本的适用范围 | 作为按日期追加的历史记录可成立，不能单取:270冒称当前PASS |
| BATCH_PLAN:272 修订一审R1 FAIL B-01 | b00-b01-first-review-r1.md:28、:32—52 | 存在，阻断为scope旧构成 |
| BATCH_PLAN:273 修订一审R2 FAIL FR-01 | b00-b01-first-review-r2.md:43—57、:143 | 存在，阻断为构成分组冲突 |
| BATCH_PLAN:274 修订一审R3 PASS 0阻断/2非阻断 | b00-b01-first-review-r3.md:3、:14、:90—101 | 存在，N-01/N-02确有记录 |

BATCH_PLAN.md:263 的两次平台中断被明确写作无结论、不计轮次，没有作为 PASS 使用；本轮没有平台日志，不能独立证明中断经过。AGENTS 的旧计数/下一步/报告通配路径等滞后列 SR-N01，不当成虚构 PASS。

本轮候选的实际哈希与一审 R3 哈希表对照：逐条计划、汇总、四个工具、两张表及 fill、remap 均一致；BATCH_PLAN.md、README、AGENTS 是本轮实际读取的当前文件。报告结论绑定下表当前字节，不沿用旧 PASS 覆盖当前文件。

## ⑤ 复跑命令与末行

### 仓库内只读执行

| 命令 | 退出码 | 输出末行 |
|---|---:|---|
| node tools/verify-batch-plan.mjs | 0 | PASS V1–V7 |
| node tools/verify-batch-table.mjs B00 | 0 | PASS BATCH-TABLE B00 |
| node tools/verify-batch-table.mjs B01 | 0 | PASS BATCH-TABLE B01 |
| python -B -X utf8 _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | 0 | JSON：status=PASS_PACKAGE_CHECKS_ONLY，files=102，G=536，nonG=572，do_not_reask=123，old_implementation_payloads=0，zip_compared=true，functional_tests_executed=false |

包校验只是包校验；上述工具 PASS 不覆盖 SR-B01/SR-B02 的语义判据。

独立 Python 标准库脚本通过 PowerShell UTF-8 here-string 输入 python -B -X utf8 -，未落盘。直接读取原件、JSON、csv.DictReader 和 §2 表格，以 seq/file/index 对齐及逐项计数，关键输出：

~~~text
SOURCE_ALIGNMENT 1120 mismatch= [] original_files= 24
COVERAGE=1120 UNIQUE=1120 CSV_JSON=1120/1120
SUMMARY records sum= 1120 scope_keys= 0
BASIS {'matrix': 545, 'file': 475, 'ref': 36, 'record': 64} GM= 292 OTHER_FILE= 183
[13批分别输出各构成项 MATCH，结果见④.1]
SECTION4=64 MATCH 64
INDEPENDENT_COUNTS_PASS
~~~

### 导出器复跑与 V4 反例

以下命令只在复制必要文件后的临时副本 D:\tmp\r275-sr-2ge1mc79 内执行；在仓库直接跑导出器会写文件，本轮没有这样做。

~~~text
node tools/export-batch-plan.mjs
末行：basis 分布 {"matrix":545,"file":475,"ref":36,"record":64}

node tools/export-batch-table.mjs B00
末行：B00：17 条，已判定 17，未判定 0 → artifacts/B00/rule-table.md

node tools/export-batch-table.mjs B01
末行：B01：10 条，已判定 10，未判定 0 → artifacts/B01/rule-table.md
~~~

三个命令均 exit=0；重生的计划JSON/CSV/SUMMARY及两张表与仓库当前文件逐字节相同。

反例复跑方法：向独立临时目录复制 ledger/rules.jsonl、BATCH_PLAN.json、BATCH_SUMMARY.json、tools/verify-batch-plan.mjs、artifacts/B01/remap-proposal.md 及包内验收矩阵，保留相对路径；每例从这套基线恢复，再按④.3改动副本，运行 node tools/verify-batch-plan.mjs。实际三例 exit=1，FAIL 数分别2/1/1，错误末行见④.3。外层 Python 执行末两行：

~~~text
COUNTEREXAMPLES_PASS 3/3; WORKSPACE_OUTPUTS_UNCHANGED
TEMP_REMOVED True
~~~

### 当前候选指纹（SHA256）

| 文件 | SHA256 |
|---|---|
| AGENTS.md | 93223357862e7ac3fff288e7e1e02df8aa21f23633342273d4aedf7192c88e58 |
| ledger/README.md | f3012615d692a2c8c976dca852f15215d698263b92326d6d80f9e02ec80f6ca8 |
| ledger/BATCH_PLAN.md | 920a7b02b1070481faa6f44a9b997aea0cc9b7e207dfde11af539edce9165f18 |
| ledger/BATCH_PLAN.json | cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e |
| ledger/BATCH_PLAN.csv | eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9 |
| ledger/BATCH_SUMMARY.json | 453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92 |
| tools/export-batch-plan.mjs | 22bc37684c302db0a8ec4196b755a2a37128b13d19669352e73631de586ef16a |
| tools/verify-batch-plan.mjs | 750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0 |
| tools/export-batch-table.mjs | cc79f198d146bb524b1b27866989d7c79d8e7efe9a93021650c18c274cd05aee |
| tools/verify-batch-table.mjs | 8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf |
| artifacts/B00/rule-table.md | f811a51d713cd239ef1f86ea44089fa376a1a1de0ca91942b58588354ebb191c |
| artifacts/B00/fill.json | 446e966ec8ac536ce8e89412dc4ab841d0a474163a84811612364eddf202971d |
| artifacts/B01/rule-table.md | 3352c34604cb8d836a125cef6841be9e0b27eab141dd23840af041d6de8c9758 |
| artifacts/B01/fill.json | 34f693954c1ccca3e6155a6ab16fb53d70f70daf7be8a28068004d1804f28baf |
| artifacts/B01/remap-proposal.md | 8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134 |

## ⑥ 未核验项

- 产品功能、性能、故障恢复、真实 UI 截图及数据安全运行验收：当前没有产品代码，本轮只审计划与规则对照表，没有运行证据，也不作通过结论。
- 被排除的 00_G557_ARBITRATION_LOCKED.md 正文：未提供且不应补建；仅核排除登记、映射、目标字节及现行裁决。
- R254/V5/R255/R256 的历史工程、外壳、预览和截图：没有读取、恢复或运行；包内文件名未命中。SR-B02 由现行原件的明确效力冲突成立，不依赖猜测历史产物内容。
- 缺失 ENGINEERING_GOVERNANCE_LOCKED.json 等旧规范附件全文：只核已提供原件中的显式条款和当前工程指令，不推定其等价覆盖。
- E1-D012 三项最终产品行为及未发生的新功能 Grill：只验未决/条件性登记，未替用户裁决。
- 外部审核会话身份、实际模型档位、平台中断日志：不在本轮文件证据内，未声称已验证。一审结论文件存在不等于本轮认可其所有推理。

本轮唯一新增的仓库文件：artifacts/rule-ledger/b00-b01-second-review-r1.md。

