SECOND_REVIEW_FAIL

# R275 B00/B01 二审 R2

- 日期：2026-11-03。当前候选阻断 1 项：R2-B01。上轮 SR-B01、SR-B02 的原阻断均闭合，SR-N01、SR-N02 均闭合。
- 判据：本轮用户明确指令、需求包现行原件及 06 后发决定。R1 报告仅用于确定复审事项和比较哈希，一审报告仅用于核实历史结论文件存在，不代替原件。
- 范围：指定候选全文、相关原件和引用位置。以下 02、04、06、08、09 均相对 _intake/extracted/R275_D018/。
- 仅读取既有仓库文件；导出器和反例在临时副本执行，两个副本均已删除。仓库内仅新增本报告，未读取旧工程或归档 tag。

## ② 上轮四项闭合情况

| 上轮编号 | 当前位置 | 本轮判定 |
|---|---|---|
| SR-B01 | artifacts/B00/fill.json:70—74，rows["1115"].plan / ev / status；artifacts/B00/rule-table.md:23 | 闭合。plan、ev 均限定为失效条款的效力检查，未再由编号失效推出功能或入口不存在。status 仍为“不涉及”。 |
| SR-B02：1064 | artifacts/B01/fill.json:60—65，rows["1064"].plan / ev；artifacts/B01/rule-table.md:20 | 原阻断闭合。R254/V5 与 947 文件保全已按现行原件判为旧工程来源记录，未要求在新工程解除旧阻断；运行副本与真实截图义务仍保留。但同一行另有 R2-B01，故该行整体仍不能通过。 |
| SR-B02：1065 | artifacts/B01/fill.json:67—72，rows["1065"].plan / ev；artifacts/B01/rule-table.md:21 | 闭合。R256 不再作为现行视觉基线；继承项、禁止复活、预览标签与交接说明义务保留。未新增“R256 只能作历史材料”的断言。 |
| SR-N01 | AGENTS.md:81—86；ledger/BATCH_PLAN.md:234—238、250—251、258—275 | 闭合。报告名、两表已出、下一步、315/466/64 和二审 R1 状态均已同步；未把当前候选写成二审 PASS。 |
| SR-N02 | artifacts/B01/fill.json:55，rows["1063"].loc；artifacts/B01/rule-table.md:19 | 闭合。AGENTS 仅作本工程现行约束载体，明确不能证明缺失规范全文已覆盖；status 仍为“未实现”。 |

### SR-B01 独立重核

1. 02/RULE_PRECEDENCE_G557.json:8—22，第 7 键 fully_invalid_G_not_in_active_set，确为 13 个条款编号，含 :12 的 G-CAND-19。独立与现行 G 的 id 集合比较：13 项全部不存在，命中 0。这只能证明旧编号不在 active set。
2. 02/G_CURRENT_EFFECTIVE_CLEAN.json:4809，G-CAND-543（index=522），rule[0] 明确撤销 G19 的库外图片禁令，允许正式图库以外的本地杂图文件夹逐张搜图，并仅保留 G19 的历史记录身份。
3. 同文件:4991，G-CAND-557（index=536），rule[6] 明列 G543 撤销 G19；:4985、:4988 分别要求只执行仍有效条款和保护未撤销合法功能。
4. 当前 1115.plan 的验收对象是“这 13 个条款编号不再作为规则被引用或执行”，随后明确不得据此判主题功能或入口不存在，并将杂图搜图交回 G543—G547 各自原件验收。1115.ev 将“命中 0”限定为编号集合证据，结尾再次排除功能删除含义。两列均无上一轮负向功能断言的残余。

“不作禁重问来源”在此指失效旧条款不再作为执行权威，不会取消 G557、现行专项 Locked 或禁重问索引的效力；plan 对 G19 的显式转引也没有要求重问该功能。

### SR-B02 独立逐句核对

原件直接读取位置：02/GENERAL_LOCKED.json:143—144（index=36，seq 1064）、:147—148（index=37，seq 1065）；效力核对位置：G-CAND-557 rule[0]/[2]/[6]（:4985/:4987/:4991），06/R275_后发工程决定.md:5—11。

#### 1064

| 原件语义单元 | 应作处理及现行依据 | 当前判定结果 |
|---|---|---|
| R255 及后续 UI 预实现阶段允许单独编制组件契约、只读页面流程、交互式预览、验收用例 | 保留四类产物的许可，适用于 UI 预实现阶段；GENERAL:144 未给出排他产物清单 | 四类名称保留，但改成“本阶段只允许……四件产物”，额外加入排他限制，见 R2-B01。 |
| 本阶段不改旧 947 份源码字节 | 改判为旧工程来源记录；G557 rule[2] 与 06 决定第 4 项覆盖旧源码保全/旧阶段工程手段 | plan 后段明确按历史记录处理；未据此禁止新工程改码。授权冻结 JS 的独立冻结义务没有被此句取消。 |
| 不运行破坏性迁移、不声称原型即真实实现 | 保留；GENERAL:144 仍明确规定，06 决定第 4、6、7 项未取消数据安全和证据诚实要求 | 两项均显式保留，未遗漏。 |
| G479、G126、G394—G398、G523—G541、G543—G547 等现行 Locked | 保留；GENERAL:144、06 决定第 6 项 | 列表保留；独立检查这些编号全部唯一存在于现行 G 原件。 |
| 未 Locked 的视觉细节仅作原型建议，不自动登记新功能决定 | 保留；GENERAL:144 | plan 已保留，未将原型建议写成产品 Locked。 |
| R254 静态验收未过、V5 外壳缺失保持阻断 | 剔除其对新工程的阻断效力，保留来源事实；G557 rule[2]、06 决定第 3、4 项 | plan 与 ev 均按来源记录处理，没有“需在新工程解除旧阻断”的残余。 |
| 最终 UI 验收须有隔离可运行副本及真实截图 | 保留验收义务，运行对象改为新工程独立基线；GENERAL:144 加 06 决定第 5 项 | plan 明确在新工程独立可运行副本以真实截图验收。真实截图的直接依据是 GENERAL:144，不能仅凭 06 第 5 项推出；两者合用成立。 |

#### 1065

| 原件语义单元 | 应作处理及现行依据 | 当前判定结果 |
|---|---|---|
| 原瀑布流真实视觉语言和浏览行为为全局基线，继承 Material、多列原比例、紧凑卡片、约 8px、浏览/悬停/右键 | 保留；GENERAL:148、06 决定第 3 项 | plan 全部保留，以这些继承项重建新工程基线，没有用“从零”授权重画。 |
| 不得改成泛化后台仪表盘、标题与大量信息卡片排布 | 保留；GENERAL:148 | 显式保留。loc 如实指出 AGENTS §0 没有写入此句，未据此宣布该约束失效。 |
| 后发专项 Locked 仅在明确范围覆盖原视觉和行为 | 保留；GENERAL:148、06 决定第 3、6 项 | 显式保留，未扩大覆盖范围。 |
| 原代码已取消功能不得借风格恢复 | 保留；GENERAL:148、G557 rule[3]、06 决定第 3 项 | 显式保留。 |
| R255 独立 HTML 可作历史、不再作视觉基线；R256 新预览是现行基线 | R255 的历史身份许可保留；R256 的基线资格被 G557 rule[6] 的失败 UI 禁作基线覆盖 | 当前只称 R255 可作历史材料，R255/R256 均不作本工程验收基线；没有称 R256 只能作历史材料，也没有恢复、读取这些历史产物。 |
| 预览页面不放“非实现”等身份标签 | 保留；GENERAL:148 | plan 明确预览页面不放身份标签，未遗漏。 |
| 交接注明后端未连接、源图库图片未提供，不得以演示数据冒充真实结果 | 保留；GENERAL:148，且证据诚实要求未被 06 取消 | 三项均保留。“源图未提供”对应原件源图库图片未提供的交接说明，未变成免交真实验收证据的理由。 |

1064/1065 的 status 均保持“未实现”；fill.json:78 与 rule-table.md:27 仍将验收证据落在 B05，并明确 B01 不得当作已验。该移交不能消除 R2-B01，也没有被当作产品运行证据。

## ③ 本轮新发现问题

### R2-B01（阻断）：1064 把允许独立编制四类 UI 产物改成排他禁令

- 位置：artifacts/B01/fill.json:63，rows["1064"].plan 首句；导出对应 artifacts/B01/rule-table.md:20。
- 当前文字：“本阶段只允许单独编制 UI 组件契约、只读页面流程、交互式预览页面、验收用例四件产物”。
- 原件：02/GENERAL_LOCKED.json:144 写的是“R255及后续UI预实现阶段允许单独编制”这四类产物；没有“只允许”或“除此之外不得产出”的要求。后续限制分别针对旧源码字节、破坏性迁移、原型真实性及现行 Locked，不能从这些专项限制推出产物范围的全面排他性。
- 现行工程边界：G557 rule[2]（:4987）、06 决定第 4 项（:8）不允许把历史阶段限制扩成当前施工禁令。当前工程指令也未授权四类产物以外一律禁止；原件未写的选择须按 AGENTS.md:54 标明理由与替代方案，不能作为原件硬要求写进验收列。
- 实质影响：“只允许……四件产物”会将该 UI 阶段未列入四项的工作直接判为越界，而原件只授予单独编制的许可。即使把“本阶段”严格理解为 UI 预实现阶段，排他性仍无依据。这是验收边界改变，不是文风问题。
- 必须整改：在既有这一行中恢复原件的许可范围，明确其指 UI 预实现阶段，删除无依据的排他禁令；同步现有导出表即可，不增加机制或文档层。
- 这是本轮新发现的当前缺陷。R1 哈希只保存整文件指纹，不能重建首句的历史字节，因此不声称该词一定由本次整改新引入。

### 连续 ≥30 字逐字重合（非阻断）

确有命中，不能写成“未出现”。独立以 02 原件渲染全文建立 30 字窗口，扫描 B00/B01 全部 loc / plan / ev / status；不改写、不去空白、不以 15 字作阈值。共命中 11 个判定单元、16 个最长重合区间。以下按字符逐字计数，含英文、空格和标点：

| 判定单元 | 命中长度 | 对应原件 / 内容 |
|---|---|---|
| B00 rows["1011"].ev（fill:7；表:12） | 31 / 32 / 31 | G136 的专项 id 两次、choice 一次；来源编号/值引用 |
| B00 rows["1109"].ev（fill:37；表:17） | 73 | G557 的完整 choice 值 |
| B00 rows["1113"].ev（fill:61；表:21） | 30 / 36 / 41 | RULE_PRECEDENCE 第 5 键的 policy 值引用 |
| B00 rows["1114"].ev（fill:67；表:22） | 45 / 44 | RULE_PRECEDENCE 第 6 键的完整历史路径两次 |
| B00 rows["1119"].ev（fill:97；表:27） | 34 | RULE_PRECEDENCE 第 11 键的值 |
| B01 rows["536"].plan（fill:7；表:12） | 37 | G557 rule[0]：“执行最新仍有效的条款；已被完整覆盖的旧条款从当前编码规则中剔除，部分覆盖的” |
| B01 rows["1061"].ev（fill:43；表:17） | 31 | G136 中的专项 id 引用 |
| B01 rows["1062"].plan（fill:49；表:18） | 33 | GENERAL index=34：“题量可适度增加；每题仍按原详尽程度介绍场景、与旧代码/Locked” |
| B01 rows["1063"].loc（fill:55；表:19） | 47 | GENERAL index=35 的 ENGINEERING_GOVERNANCE 完整路径引用 |
| B01 rows["1063"].plan（fill:56；表:19） | 46 | GENERAL index=35：“、必须先设计再编码、根因修复与临时方案清理、数据安全、需求可追溯、自动质量门禁、独立代码审核” |
| B01 rows["1064"].plan（fill:63；表:20） | 34 | GENERAL index=36：“悬浮侧栏、G394-G398、G523-G541、G543-G547” |

多数是来源路径、id、枚举值或编号清单；536、1062、1063 的 plan 还存在正文复述。按本轮明确禁止将重复描述当阻断的指令，此项只登记为非阻断；可在既有 plan 中收窄为编号与验收动作，不要求新文档。本项不参与 FAIL 计数。

### 状态、原文与文档交叉检查

- B00：17 条，16“不涉及”+1“未实现”；B01：10 条，1“不涉及”+9“未实现”；全部判定非空，无状态越界。
- 独立回取 24 个 JSON 原件，1120 条 record、逐字段渲染 text、textSha256 全部一致。两张表的 27 个原文单元仅逆转管道符转义与 br 换行后，UTF-8 字节与 ledger/rules.jsonl 全等；四个判定列也逐格等于各自 fill.json。未发现原文列改动。
- 计划 JSON/CSV 的 1120 个五元组一致，SUMMARY 各批计数逐项一致；独立统计 B04=315，GM15+PF+FS+RULE_PRECEDENCE 的 18 册合计=466，basis=record 的逐条判断=64。与 AGENTS §7、BATCH_PLAN §7 的当前数字一致。
- BATCH_PLAN.md:237 的“B08 只有 8 条”处于“GENERAL 整册归 B01”的旧方案/反事实论证中，现行 §2 的 B08=24；没有把 8 当当前计划输出。:270 的两审通过属于随后 :271 明确撤销适用范围的历史记录；:272—275 继续记录修订后的 FAIL/PASS 进展，不构成当前二审 PASS。
- 独立打开所引账本审核、旧计划审核和当前修订一审 R1/R2/R3、二审 R1 文件，其结论分别与当前状态文字相符。AGENTS.md:83、BATCH_PLAN.md:275 均为待二审 R2；README.md:45—46 的“一审 R3 PASS、待二审”亦未冒称本轮通过。
- 除 R2-B01 外，未发现整改造成新的效力冲突、遗漏上述仍有效 UI 义务或数字不一致。

## ④ 候选哈希与 R1 变动清单

SHA256 均由本轮实际文件字节重算；本报告结论绑定本表候选，不沿用旧 PASS。指定的 15 项中，6 项变化、9 项相同。

| 文件 | R2 SHA256 | 与 R1 |
|---|---|---|
| AGENTS.md | fbcd3047e0efaf91ea2d1954db04c38837398c158fe37decf0ffc7f49b548fce | 变 |
| ledger/README.md | f3012615d692a2c8c976dca852f15215d698263b92326d6d80f9e02ec80f6ca8 | 同 |
| ledger/BATCH_PLAN.md | aef30598b9420e96cba503ba9be623f75be584b787879026050d56ba1f796e7f | 变 |
| ledger/BATCH_PLAN.json | cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e | 同 |
| ledger/BATCH_PLAN.csv | eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9 | 同 |
| ledger/BATCH_SUMMARY.json | 453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92 | 同 |
| tools/export-batch-plan.mjs | 22bc37684c302db0a8ec4196b755a2a37128b13d19669352e73631de586ef16a | 同 |
| tools/verify-batch-plan.mjs | 750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0 | 同 |
| tools/export-batch-table.mjs | cc79f198d146bb524b1b27866989d7c79d8e7efe9a93021650c18c274cd05aee | 同 |
| tools/verify-batch-table.mjs | 8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf | 同 |
| artifacts/B00/rule-table.md | 338d621eb9de925b44601ec9d43522724d16f5681b7ab1b4da507965b713abae | 变 |
| artifacts/B00/fill.json | cb7ec7890518ed61d5abb719e73637982c243b73afd98dcd1473ea8980658739 | 变 |
| artifacts/B01/rule-table.md | e53ec884b4231e89d1be790155104c1f15874c76628fbbd55ed23f77c72b448e | 变 |
| artifacts/B01/fill.json | 78cd8428b142a6fbec32deffcc3087fe4dd9a4f43c3aefd838597602dbdf5702 | 变 |
| artifacts/B01/remap-proposal.md | 8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134 | 同 |

六项变动对应的 R1 SHA256：

| 文件 | R1 SHA256 |
|---|---|
| AGENTS.md | 93223357862e7ac3fff288e7e1e02df8aa21f23633342273d4aedf7192c88e58 |
| ledger/BATCH_PLAN.md | 920a7b02b1070481faa6f44a9b997aea0cc9b7e207dfde11af539edce9165f18 |
| artifacts/B00/rule-table.md | f811a51d713cd239ef1f86ea44089fa376a1a1de0ca91942b58588354ebb191c |
| artifacts/B00/fill.json | 446e966ec8ac536ce8e89412dc4ab841d0a474163a84811612364eddf202971d |
| artifacts/B01/rule-table.md | 3352c34604cb8d836a125cef6841be9e0b27eab141dd23840af041d6de8c9758 |
| artifacts/B01/fill.json | 34f693954c1ccca3e6155a6ab16fb53d70f70daf7be8a28068004d1804f28baf |

工具数量说明：R1 表和本轮所指四个批次工具已逐项比较；当前 tools/*.mjs 实际还有 tools/export-rule-ledger.mjs，其本轮 SHA256 为 202d864b17166baa452c4802e2c604f14c2e5a670a06226ebe02fd418efca250。R1 哈希表未列该文件，故不能作 R1 字节变化比较，也不据此称其为新文件。

## ⑤ 复跑命令与输出末行

### 仓库只读命令

| 命令 | 退出码 | 实际末行 |
|---|---:|---|
| node tools/verify-batch-plan.mjs | 0 | PASS V1–V7 |
| node tools/verify-batch-table.mjs B00 | 0 | PASS BATCH-TABLE B00 |
| node tools/verify-batch-table.mjs B01 | 0 | PASS BATCH-TABLE B01 |
| python -B -X utf8 _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | 0 | {"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false} |

### 两个导出器的确定性

只向 D:\tmp\r275-sr2-kh1s47x0 复制必要输入、工具和相对目录；没有在仓库内执行写出命令。

| 临时副本内命令 | 退出码 | 实际末行 |
|---|---:|---|
| node tools/export-batch-plan.mjs | 0 | basis 分布 {"matrix":545,"file":475,"ref":36,"record":64} |
| node tools/export-batch-table.mjs B00 | 0 | B00：17 条，已判定 17，未判定 0 → artifacts/B00/rule-table.md |
| node tools/export-batch-table.mjs B01 | 0 | B01：10 条，已判定 10，未判定 0 → artifacts/B01/rule-table.md |

重导后的 BATCH_PLAN.json、BATCH_PLAN.csv、BATCH_SUMMARY.json、B00/rule-table.md、B01/rule-table.md 全部与仓库现有文件逐字节相同，5/5。执行前后仓库对应输入/输出哈希相同。外层独立 Python 校验输出末两行：

~~~text
DETERMINISM 5/5; WORKSPACE_INPUTS_OUTPUTS_UNCHANGED
TEMP_REMOVED True
~~~

### 派单指定的三个 V4 反例

另在 D:\tmp\r275-sr2-v4-a6f83v0d 每例恢复基线后运行 node tools/verify-batch-plan.mjs：

| 反例 | 实际改动 | 退出码 / FAIL 数 | 实际末行 |
|---|---|---|---|
| 覆盖表漏一条 | 从副本 remap-proposal.md 删除 seq 1030 行 | 1 / 2 项 | V4 GENERAL 1030 G02 应为 B01，实为 B06 |
| 覆盖表指向未定义批 | 副本覆盖表 seq 1030 的 B06 改 B99 | 1 / 1 项 | V4 覆盖表 seq 1030 指向未定义批次 B99 |
| 覆盖表外 GENERAL 跨批 | 副本计划 seq 1029 改 B06，同步 SUMMARY 的 B01/B06 计数以保持 V5 | 1 / 1 项 | V4 GENERAL 1029 G01 应为 B01，实为 B06 |

外层校验末两行：

~~~text
COUNTEREXAMPLES_PASS 3/3; WORKSPACE_UNCHANGED
TEMP_REMOVED True
~~~

上述结构检查与确定性通过，不覆盖 R2-B01 的原件语义问题。

## ⑥ 未核验项

- 产品功能、性能、故障恢复、数据安全运行验收和真实 UI 截图：当前无产品代码，本轮没有这些运行证据，不作通过结论。
- R254/V5/R255/R256 历史工程、预览、外壳与截图、947 份旧源码及归档 tag：未读取、恢复或运行；只核现行原件的效力关系，不猜其历史实现内容。
- 被排除的 00_G557_ARBITRATION_LOCKED.md 正文、缺失 ENGINEERING_GOVERNANCE 等附件全文：没有补建，也未以 AGENTS 推定等价覆盖。
- E1-D012 三项未决产品行为、尚未发生的未来功能 Grill：没有代作用户裁决。
- 外部审核会话实际身份、模型档位、平台中断日志：现有文件不能独立证明这些运行事实；只核报告文件及其结论陈述存在。
- R1 候选的完整历史文件字节：R1 报告只提供哈希和部分引用，本轮未从禁读历史来源取回，故哈希比较不等于已重建逐行增量。所有阻断和闭合判断均直接对当前候选及现行原件作出。
