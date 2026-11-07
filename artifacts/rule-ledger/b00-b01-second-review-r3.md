SECOND_REVIEW_PASS

# R275 B00/B01 二审 R3

## ① 结论

阻断项 0。SR-B01、SR-B02、R2-B01 均闭合；必核 9 项完成。结论仅覆盖本报告哈希绑定的分批计划、B00/B01 对照表及相关导出/校验工具，不表示产品功能已经实现或通过运行验收。

本轮首个工具动作读取 artifacts/rule-ledger/b00-b01-second-review-r2.md；随后直接核当前候选和需求原件。前轮报告仅用于定位意见、比较指纹及核实审核记录，不作为规则判据。三处历史效力处理以本轮用户 2026-11-03 明确裁定为判据，不重新裁决。未调用 MCP 或外部插件，未创建子代理，未读取旧工程、旧补丁链或归档 tag。除本报告外未修改仓库文件；导出与反例仅在 D:\tmp\r275-sr3 执行，该目录已删除。

下文“02/”“06/”“08/”“09/”均相对 _intake/extracted/R275_D018/，分别对应包内现行规则、后发工程决定、来源校验、需求补全与用户裁决目录。日期：2026-11-03。

## ② 候选哈希表

SHA-256 按实际文件字节计算；写报告前再次核对 15/15 未变。R2 列只与 R2 报告的“R2 SHA256”表比较，不混用其后附的 R1 指纹。

| 文件 | R3 SHA-256 | 与 R2 |
|---|---|---|
| AGENTS.md | 9fb625b212c658e99a4108e09bd9066151308111f7a66fa3031001f8732dbb71 | 变 |
| ledger/README.md | b0567f3cd3ef19c57377b3cf24e3e363ad5a255c5ccc438f31ee7e4956015a00 | 变 |
| ledger/BATCH_PLAN.md | 2cdd113c3ad7ba399cca97a72f8f62c88658023b9cdea50e832fb9ac8575ae97 | 变 |
| ledger/BATCH_PLAN.json | cbef51efbd8683aa6463ecde62d2c778aaae20be7082e8113da0d5a1bf4f371e | 同 |
| ledger/BATCH_PLAN.csv | eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9 | 同 |
| ledger/BATCH_SUMMARY.json | 453885b1a593c0a06cb6d2255d5601a331f275efb028c301bdf4752adad3ed92 | 同 |
| tools/export-batch-plan.mjs | 22bc37684c302db0a8ec4196b755a2a37128b13d19669352e73631de586ef16a | 同 |
| tools/verify-batch-plan.mjs | 750ae2d2021ce7573e7975b7c5ce28a56d5a7c0df2ecb764e33fb2df30b74ce0 | 同 |
| tools/export-batch-table.mjs | cc79f198d146bb524b1b27866989d7c79d8e7efe9a93021650c18c274cd05aee | 同 |
| tools/verify-batch-table.mjs | 8c13bf841e9769efe2a7bb548b01fcca108333bcdbe75662cb6700cab5e161cf | 同 |
| artifacts/B00/fill.json | cb7ec7890518ed61d5abb719e73637982c243b73afd98dcd1473ea8980658739 | 同 |
| artifacts/B00/rule-table.md | 338d621eb9de925b44601ec9d43522724d16f5681b7ab1b4da507965b713abae | 同 |
| artifacts/B01/fill.json | 47fa1ca7f4ff3fc00b7e7dc76edfeaaf6d94918054da8d6ab16a017ecd1b2e8a | 变 |
| artifacts/B01/rule-table.md | 13d2bf13548ab6bbb5f83c9c05554d5f6efe631ca6f6f2095c069511a4e8a173 | 变 |
| artifacts/B01/remap-proposal.md | 8f6b491dcb939fa7474be2ad6f420bbcccd45185b728c68957b54c1cd28f4134 | 同 |

相对 R2：5 件变化、10 件相同，变化为 AGENTS.md、ledger/README.md、ledger/BATCH_PLAN.md、B01/fill.json、B01/rule-table.md。R2 未保存这五件的完整历史字节，本轮不声称重建了其完整逐行差异。

另独立比较一审 R5 所载指纹（b00-b01-first-review-r5.md:17—39）：上述 15 件中 13 件相同，README 与 BATCH_PLAN 两件不同，不能声称整候选与 R5 逐字节相同。两件差异已在内存精确回构并以 R5 指纹确认：
- BATCH_PLAN 删除当前第 258、279、280、281 行后，SHA-256 为 8c7d43b1aa14821cc097e36794f52dfae9fe8dbd3abf6a5254426f271f28045f，与 R5 相同；差异仅为报告路径、R5 结论、追加 R5 的缘由和本轮已明确的用户裁定。
- README 仅把当前第 45—46 行还原为 R5 报告 :138 所引的两行，SHA-256 为 eac94d711895aa259eb6fa1cfd6b3d13b806dc31846f65174bc33b642adb8345，与 R5 相同；差异仅澄清规则账与分批计划各自的审核指针。

两表、归属数据、四工具、remap-proposal 与 R5 指纹相同；上述当前文档全文已直接核验，不借 R5 的 PASS 代替本轮判断。

## ③ SR-B01 / SR-B02 / R2-B01 逐条闭合

### SR-B01：闭合

位置：artifacts/B00/fill.json:72—74，rows["1115"].plan / ev / status；导出对应 artifacts/B00/rule-table.md:23。

plan 的对象明确是“13 个条款编号不再作为规则被引用或执行”，随后排除由此推导主题功能或入口不存在，并将 G19 对应功能交 G543—G547 各自原件验收。ev 将“命中 0”限定为编号集合证据，末尾再次排除功能删除。两列均无“条款失效所以功能应不存在”的残余。“不作禁重问来源”仅针对这 13 个失效编号，不取消现行 Locked、G557 或禁重问索引。

直接判据：
- 02/RULE_PRECEDENCE_G557.json:8—22，键 fully_invalid_G_not_in_active_set，确为 13 个编号，现行 G 集合命中 0。
- 02/G_CURRENT_EFFECTIVE_CLEAN.json:4805—4809，G-CAND-543，index=522 / list[521]，rule[0] 撤销 G19 库外图片禁令，允许正式图库以外的本地杂图文件夹逐张搜图。
- 同文件 G-CAND-557 rule[0]/[3]/[6]（:4985/:4988/:4991），要求执行仍有效部分、保护合法功能，并明确 G543 撤销 G19。

因此 G-CAND-19 的旧禁令不再执行，杂图反向搜图依 G543 验收；不是对该功能作负向存在性验收。

### SR-B02：闭合

原件：02/GENERAL_LOCKED.json:143—144（index=36，seq 1064）、:147—148（index=37，seq 1065）。本轮用户裁定优先；其指定对照位置为 G-CAND-557 第 3、7 段（02/G_CURRENT_EFFECTIVE_CLEAN.json:4987/:4991）及 06/R275_后发工程决定.md:7—9。

1064 当前逐句核验位置：artifacts/B01/fill.json:62—65，rows["1064"]；artifacts/B01/rule-table.md:20。

| 当前语义单元 | 结论 |
|---|---|
| 首句限定 UI 预实现阶段（R255 及后续），允许组件契约、只读页面流程、交互式预览页面、验收用例四类产物 | 四类齐备，许可未写成排他限制。 |
| 现行 Locked 清单 | G479、G126、G394—G398、G523—G541、G543—G547 全列；31 个被列编号均在现行 G 原件唯一存在。 |
| 未 Locked 视觉细节仅标原型建议，不自动登记新功能决定 | 保留，无擅自 Locked。 |
| 不声称原型即真实实现；不运行破坏性迁移 | 两项均保留。 |
| 新工程独立可运行副本、真实截图后最终 UI 验收 | 均保留。独立基线依据 06:9；真实截图义务直接来自 GENERAL:144，未因历史效力处理而免除。 |
| R254/V5 阻断与 947 字节保全 | plan 与 ev 均按用户三项裁定中的两项写为旧工程来源记录，不构成本工程当前阻断、施工禁令或解除义务；没有要求恢复旧外壳。未取消授权原版 JS 的独立冻结义务（AGENTS.md:18）。 |
| 状态与证据 | status=未实现；B01/fill.json:78 明确最终验收证据移交 B05，B01 不得当作已验。 |

1064 的 plan / ev 没有“保持阻断”“阻断无解除载体”或同义的当前阻断要求。rule-table 的原文列仍逐字保留历史原句，不能把该原文列误当作当前验收判定。

1065 当前逐句核验位置：artifacts/B01/fill.json:69—72，rows["1065"]；artifacts/B01/rule-table.md:21。

| 当前语义单元 | 结论 |
|---|---|
| 继承 Vue/Vuetify Material、多列原始比例瀑布流、紧凑图片卡片、约 8px 间距、原浏览/悬停/右键行为 | 五项完整；没有将“从零”解释为重画视觉。 |
| 不重画为泛化后台仪表盘或标题加大量信息卡片 | 明确保留。loc 如实说明 AGENTS §0 只写继承项，未据此取消额外约束。 |
| G479/G126/S04/设置等后发 Locked 的覆盖范围 | 仅限其明确规定范围，没有扩大覆盖。 |
| 已取消功能不得借保留风格恢复 | 明确保留。 |
| R255/R256 基线身份 | R255 可作历史材料且不作基线；R256 不作本工程基线，准确反映用户三项裁定的第三项。没有新增“R256 只能作历史材料”或恢复 R256 的要求。 |
| 预览与交接 | 预览页不放身份标签；交接注明后端未连接、源图未提供，不以演示数据冒充真实结果，全部保留。 |
| 实现与验收 | 以继承项重建新工程基线、用真实截图验收；status=未实现，未用文档存在代替运行证据。 |

三项用户裁定的处理范围准确，没有多判历史产物用途，也没有因此漏掉原件仍有效的功能保护、数据安全、真实截图、预览标签与交接义务。

### R2-B01：闭合

位置：artifacts/B01/fill.json:63，rows["1064"].plan 首句；artifacts/B01/rule-table.md:20。

当前为“UI 预实现阶段（R255 及后续）允许单独编制……四类产物”。与 GENERAL_LOCKED.json:144 的许可对应，已无“只允许”或四类以外一律禁止的排他禁令；没有以未标选择方式另设产物范围。

## ④ 必核 9 项逐项结论

| 项 | 结论与定位 |
|---|---|
| 1. SR-B01 / G19 | 通过。见③；B00/fill.json rows["1115"].plan / ev 与 G543 index=522 rule[0] 对齐。 |
| 2. SR-B02 两行逐句 | 通过。见③两张逐句表；B01 rows["1064"]/["1065"] 的有效义务齐备，三项用户裁定未多写少写。 |
| 3. R2-B01 排他禁令 | 通过。1064.plan 首句为“允许”，适用阶段明确。 |
| 4. 536 七段对位 | 通过，7/7；段号依次 1—7，无重号错位，静态 ZIP/哈希句在第 3 段。详见下表。 |
| 5. 计数与原文 | 通过。BATCH_PLAN.json assignments 的 1120 个 seq 与 rules.jsonl 一一相等、无重漏；13 批计数逐项匹配 SUMMARY。B00=16 不涉及+1 未实现，B01=1 不涉及+9 未实现；两表 27 个原文单元逆转展示转义后 UTF-8 字节全等，四判定列也逐格等于 fill.json。 |
| 6. V4 三反例 | 通过。D:\tmp\r275-sr3 每例恢复基线后实跑，三例均退出 1 且由 V4 报错；详见⑥。临时目录已删除。 |
| 7. 文档自洽 | 通过。AGENTS.md:81—85、README.md:45—46/:60 的分批审核均指向 §8，不另枚举本批轮次；§8 与报告逐行对应，见下表。用户裁定行 :281 与本轮用户原话相符，无虚构 PASS。 |
| 8. 导出确定性 | 通过。临时副本重跑 export-batch-plan 与 export-batch-table（B00/B01），5 个输出与仓库现件逐字节一致；输入及候选未变。 |
| 9. 三个规定命令 | 通过。退出码均 0，实际末行见⑥；本轮独立实跑。 |

独立计数向量（BATCH_SUMMARY.json batches[0…12].records，亦由 assignments 重算）：
B00—B12 = 17 / 10 / 75 / 196 / 315 / 153 / 76 / 52 / 24 / 5 / 19 / 16 / 162，总计 1120。

另从 02 的 24 个 JSON 回取原件对象，独立渲染全部 1120 条记录，record、fields、id、text、textSha256 全部一致；1108 条逐条规则、1099 个唯一编号、空原文 0。JSON/CSV 1120 个归属五元组全部一致。

### 536：七段逐段对位

候选定位：artifacts/B01/fill.json:7，rows["536"].plan；导出 artifacts/B01/rule-table.md:12。原件 G-CAND-557 rule 长度为 7，索引从 rule[0] 起，段号从 1 起。

| 段号 / 原件行 | 当前 plan 对应验收 | 结论 |
|---|---|---|
| 1 / :4985，rule[0] | 对冲突双方编号回原件，验新旧并行、完整覆盖引用、部分有效范围，禁止覆盖文字复活 | 对位完整。 |
| 2 / :4986，rule[1] | 验有无按数量/关键词猜删，每次剔除须有编号与后发证据 | 对位。 |
| 3 / :4987，rule[2] | 验旧阶段限制未变当前禁令，如实记录未实现/未验收；静态 ZIP/哈希不得冒充功能验收 | 对位；该句只落本段，没有留在第 7 段。 |
| 4 / :4988，rule[3] | 验未明确取消/替换/排除功能的保护、已取消功能禁复活、无说明不能擅删、证据空白不能新增 | 对位；原旧源码取证手段适用 06:8 的替换边界，未据此取消功能保护。 |
| 5 / :4989，rule[4] | 验含编号、具体冲突句、证据路径、风险、验证动作的队列；未验证不得报通过/破坏数据，无真实冲突不得全局阻塞 | 对位。禁止偷偷混用由第 1 段冲突新旧案检查共同承载；先取证再询问与第 6 段证据前置合读，无新增自主产品裁决授权。 |
| 6 / :4990，rule[5] | 禁重问 R273 A/B、未知旧编号和已列禁重问项；确需新问先集齐证据与互斥选项，一次提出 | 对位。 |
| 7 / :4991，rule[6] | 验独立分支/副本的提交、测试、截图及规则证据，逐项列 R176、R182、G543/G19、G551/G550、G548—G556、NET21/22 与现行 Locked，禁用失败 UI 为基线 | 对位；947 旧工程基线按用户裁定及 06:8—9 处理，没有旧工程恢复要求。 |

rows["536"].loc / ev / status（B01/fill.json:6/:8/:9）继续将独立待核队列载体缺失登记为未实现，没有以包内 R274-E01/E02/E03 证据队列冒充本仓已经实现。

### §8 与报告结论逐行核对

旧报告部分首行为标题，下表引用其实际结论行；不将标题伪写为结论首行。

| BATCH_PLAN.md 当前行 | 所记记录 | 实际报告结论位置 | 核对 |
|---|---|---|---|
| :259—260 | 旧计划一审 R1 PASS，0/10 | batch-plan-first-review-r1.md:6，FIRST_REVIEW_PASS | 一致 |
| :261—263 | 旧计划一审 R2 PASS，0/4 | batch-plan-first-review-r2.md:7，FIRST_REVIEW_PASS | 一致 |
| :265—268 | 旧计划二审 R1 FAIL，SR-B01，1/3 | batch-plan-second-review-r1.md:6，SECOND_REVIEW_FAIL | 一致 |
| :269—270 | 旧计划二审 R2 PASS | batch-plan-second-review-r2.md:6，SECOND_REVIEW_PASS | 一致 |
| :273 | 修订后一审 R1 FAIL，B-01 | b00-b01-first-review-r1.md:28，FIRST_REVIEW_FAIL；:32 定位 B-01 | 一致 |
| :274 | 修订后一审 R2 FAIL，FR-01 | b00-b01-first-review-r2.md:3，FIRST_REVIEW_FAIL | 一致 |
| :275 | 一审 R3 PASS，0/2 | b00-b01-first-review-r3.md:3/:14，FIRST_REVIEW_PASS | 一致 |
| :276 | 二审 R1 FAIL，SR-B01/SR-B02 | b00-b01-second-review-r1.md:1/:6，SECOND_REVIEW_FAIL，2 阻断 | 一致 |
| :277 | 二审 R2 FAIL，R2-B01 | b00-b01-second-review-r2.md:1/:5，SECOND_REVIEW_FAIL，1 阻断 | 一致 |
| :278 | 一审 R4 PASS，0/3，N-03—N-05 | b00-b01-first-review-r4.md:1/:11 | 一致 |
| :279 | 一审 R5 PASS，0/3，N-06—N-08 | b00-b01-first-review-r5.md:1/:11 | 一致 |

:271 的“旧计划两审通过”由 :272 明确限定为修订前历史，不冒充当前候选 PASS。:258 是修订后报告路径范围索引，不是提前宣称 R3 PASS。:280 的追加 R5 缘由与已核的候选变化及 R5 报告覆盖范围一致。:281 只记录用户认可的三处处理与“此后非阻断只登记、不整改”，没有扩写为用户认可全部规则表或产品验收通过。

README.md:50—55 保留的是另一条“规则账导出”审核历史，不是本批轮次重复枚举；其结论与 first-review-r1.md:5、first-review-r2.md:5、second-review-r1.md:5 对应。平台中断与会话身份不由这些文件独立证明，列入⑦。

## ⑤ 本轮新问题

新增阻断：无。没有提出新分类、批次、机制或文档层，也没有将文风、可读性或重复描述升级为阻断。

保留既有非阻断事实：B01/fill.json:63 的 Locked 清单中，“悬浮侧栏、G394-G398、G523-G541、G543-G547”仍有连续 34 字原文重合（对应 GENERAL_LOCKED.json:144）。这是编号清单重合；按用户现行裁定只登记，不要求整改。未将收窄复述后的文档宣称为“全部无重合”。

## ⑥ 复跑命令与实际末行

### 仓库内只读命令

| 命令 | 退出码 | 实际末行 |
|---|---:|---|
| node tools/verify-batch-plan.mjs | 0 | PASS V1–V7 |
| node tools/verify-batch-table.mjs B00 | 0 | PASS BATCH-TABLE B00 |
| node tools/verify-batch-table.mjs B01 | 0 | PASS BATCH-TABLE B01 |
| python -B -X utf8 _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | 0 | {"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false} |

独立 Python 内存核对（PowerShell UTF-8 here-string 管道至 python -B -X utf8 -）实际末行：
~~~text
PASS INDEPENDENT_COUNTS_ORIGINALS_AND_FIELDS
~~~

该核对从原件回取 1120 条并重建文本、比对 JSON/CSV 归属、重算批次与状态、逐格逆转 Markdown 展示转义后比较原文字节与 fill 四列，不调用本仓校验器作为自己的判据。

### 临时副本导出

在 D:\tmp\r275-sr3 复制四工具、规则账、分批 JSON/CSV/SUMMARY、B00/B01 填写与表、remap-proposal 及包内验收矩阵；依次运行：

| 命令（临时副本 cwd） | 退出码 | 实际末行 |
|---|---:|---|
| node tools/export-batch-plan.mjs | 0 | basis 分布 {"matrix":545,"file":475,"ref":36,"record":64} |
| node tools/export-batch-table.mjs B00 | 0 | B00：17 条，已判定 17，未判定 0 → artifacts/B00/rule-table.md |
| node tools/export-batch-table.mjs B01 | 0 | B01：10 条，已判定 10，未判定 0 → artifacts/B01/rule-table.md |

BATCH_PLAN.json、BATCH_PLAN.csv、BATCH_SUMMARY.json、B00/rule-table.md、B01/rule-table.md 均与仓库现件逐字节相同，5/5。

### V4 三个反例

每例先恢复上述副本基线，再执行同一命令 node tools/verify-batch-plan.mjs；没有把失败建立在前一例污染之上。

| 反例与精确改动 | 退出码 / FAIL 数 | 实际末行 |
|---|---|---|
| 覆盖表漏一条：remap-proposal.md 删除 seq 1030 行 | 1 / 2 | V4 GENERAL 1030 G02 应为 B01，实为 B06 |
| 指向不存在的批：覆盖表 seq 1030 目标 B06 改 B99 | 1 / 1 | V4 覆盖表 seq 1030 指向未定义批次 B99 |
| 表外 GENERAL 分到别批：计划 seq 1029 从 B01 改 B06，同步 CSV 及 SUMMARY 的两批计数，使其他计数检查保持一致 | 1 / 1 | V4 GENERAL 1029 G01 应为 B01，实为 B06 |

第一例还实际报出“V4 覆盖表条目 27 ≠ 28（漏项或多出）”；第三例唯一失败就是 V4 的默认 B01 约束，未靠 V5 计数错误凑失败。对应代码定位 tools/verify-batch-plan.mjs:78—85。

外层临时验证进程退出 0，实际末两行：

~~~text
DETERMINISM 5/5; COUNTEREXAMPLES_FAIL_AS_EXPECTED 3/3; WORKSPACE_INPUTS_OUTPUTS_UNCHANGED
TEMP_REMOVED True
~~~

上述执行前后候选、规则账、矩阵等输入/输出指纹相同。清理前核定删除目标为本轮创建的绝对路径 D:\tmp\r275-sr3；未删除仓库内文件。

## ⑦ 未核验项

- 产品功能、性能、故障恢复、数据安全运行验收及真实 UI 截图：无相应产品运行证据，本轮未作 PASS 判断。
- R254/V5/R255/R256/R260 历史工程、外壳、预览与截图、947 份旧源码及归档 tag：未读取、恢复或运行；仅核当前规则文字及本轮明确裁定的表述。
- 被排除的 00_G557_ARBITRATION_LOCKED.md 正文、包内缺失的 ENGINEERING_GOVERNANCE 等附件全文：未补建，也不以 AGENTS 推定全文已覆盖。已核来源登记的排除/重映射事实（08/R274_排除条目.json index=964/965、R274_保留来源.json index=45—47）。
- seq 1060 所引更早用户指令的原始消息：现有候选及报告只有转述，本轮未独立取得原始消息，不声称已认证其来源；不以此前一审结论代替该来源。当前 1 条“不涉及”的机械计数与该现存填写一致。
- E1-D012-01/02/03 和未来新功能 Grill 的产品决定：原件仍为未决，本轮未代用户作答。
- 审核外部会话的真实身份、模型档位、隔离状态及平台中断事实：未访问外部会话日志；只核本地报告的实际结论行及其所绑定指纹。
- R2 所审完整历史字节未从禁读历史来源取回；R2 增量仅按其明确的 R2 哈希表判断。R5 的两件文档增量则已完成内存回构及哈希确认，见②。

本报告由当前候选与有效原件直接核验所得；所有非阻断登记均未触发整改。

