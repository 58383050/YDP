SECOND_REVIEW_FAIL

# B03 规则对照表二审 R1

- 日期：2026-11-04。独立 Codex 只读审核；未创建子代理，未调用 MCP，未读取旧工程、旧补丁链或归档 tag，未连接生产。
- 对象：本任务书指定的 fill.json / rule-table.md；审核范围为全部 196 条及其判定列、notes、对应 02 正文，与一审对等。
- 结论：4 个阻断组 SR-B01—SR-B04，7 个非阻断登记 SR-N01—SR-N07。不得交付为“两审通过”的候选。
- 本报告是唯一写入文件。未整改候选，未回填账本、计划或排期，未执行导出器。
- 阅读顺序：AGENTS.md §2/3/4/5 → BATCH_PLAN.md §2/6（并读 §8）→ SCHEDULE.md §2 → rules.jsonl 与 02 原件；另核对 06 工程决定/G557 裁决及 09 当前缺口。产品判据均回 02 正文，工程门槛回上述工程文件。
- 本报告中的“02/”统一指 _intake/extracted/R275_D018/02_现行规则原件_已修正/。index 为一基数组条目；GM 两册为单行 JSON，行号均为 1，必须同时使用 index 或零基 list 下标定位。

文件简称：G_CURRENT = G_CURRENT_EFFECTIVE_CLEAN.json；其余表格中省略 .json 的册名均指 02 下同名 JSON 文件。

## 1. 候选门槛与哈希复核

| 文件 | 实测字节 | SHA256 | 结果 |
|---|---:|---|---|
| artifacts/B03/fill.json | 167547 | 9BEDF9DDF77904D6319C9D2E5D1F2377BE9957475CA8BD7AE0B4F5B274CAC6B7 | 与任务书一致 |
| artifacts/B03/rule-table.md | 338220 | 1E7FE0DEFC5D41CB070475794011B44412876D0DADE25D814F4D230C77E699D6 | 与任务书一致 |
| artifacts/rule-ledger/b03-first-review-r1.md | 24433 | 95B41EC1F6294DB99F13A374968DD7D7B8A9927B31655D3343F7C57BC326BDC2 | 首行 FIRST_REVIEW_PASS |

开始审核和报告写入前再次实测候选，均一致，未触发 BLOCKED。一审 PASS 只用于准入，其语义、统计及七项非阻断均独立复核。

| 依据 | 实测字节 | SHA256 |
|---|---:|---|
| AGENTS.md | 8883 | EE78FB48B3B9351EE0F8516B309EC4C3E567A681CFFE1DB713965CA9CFD22F08 |
| ledger/BATCH_PLAN.md | 27714 | 16ADF31B698E1360F61E3869000C8A61F08844B3EDA9ABD3434044F5919B2595 |
| ledger/BATCH_PLAN.json | 146955 | CBEF51EFBD8683AA6463ECDE62D2C778AAAE20BE7082E8113DA0D5A1BF4F371E |
| ledger/SCHEDULE.md | 13095 | 592358CBD4E9D75F970470B857D024EF98D913C208C36C634751AF24895D66DF |
| ledger/rules.jsonl | 2296572 | CCCC08E2839AA17F45E8E4A169F4A1BB91B410FCB180E851D380447C64911538 |
| 02/G_CURRENT_EFFECTIVE_CLEAN.json | 925505 | 3ACA24F7FCCC50694F05921B86E4103FDACE6B9AECEE3EC3E95D8D429FDF8908 |
| 02/GM_F01.json | 4252 | 1729A039BECE3C8416C8CDF841708B77F55022784A70ED0D7F767866420222F9 |
| 02/GM_F02.json | 4435 | 23964EAF74C63F8BAC6252053E9CA623EB81FAB41E85DEA9368EF767AF9A064F |
| 02/UI_CHOICES_EFFECTIVE.json | 9318 | C3343E1929033F4B6516562211A674419B67A4F7814E1EF69DC3FE884097807C |
| 02/RULE_PRECEDENCE_G557.json | 2008 | 17B38210AAFA64A2B8888C65BD1EE0EBDC50B56FE319D7AFA5D3DC475974CB19 |

## 2. 独立全量复核

### 2.1 结构与逐字原文

先阅读三个校验器，确认仅读取；独立执行均 exit 0：

- node tools/verify-batch-plan.mjs：PASS V1–V7。
- node tools/verify-schedule.mjs：PASS SCHEDULE（55 项 / 1120 条）。
- node tools/verify-batch-table.mjs B03：PASS BATCH-TABLE B03，T1—T7 全通过。

另用内存 Node 校验，不调用导出器、不写脚本文件：

1. 由 02 对应文件数组的 index 读取真实记录，与账本 record 做 deepStrictEqual：196/196。
2. 直接从 02 字段序列重建文本（id 在独立编号列；null 不生成正文行；数组按逐项行展开），不 trim、不去内部空格，与账本 text 比较：196/196。两个 null decision_ref 在 seq 1004/1005 的 record 内保留，正文不含空值行；这属于表示约定，不是原文变造。676 个非 id、非 null 字段值/数组元素均逐字保留。
3. 表格原文列仅还原 Markdown 转义与 <br>，与上述 text 比较：196/196。表格 id/文件/index、fill 的 id/loc/plan/ev/status 五列一致；fill 键集与 BATCH_PLAN 的 B03 分配完全一致。
4. 每行 ev 的首个文件:行号及 index 独立回 02 核对：196/196。被引行确实含对应 id，数组 index 的记录也一致。此项通过只证明定位真实，不证明附加解释与交叉引用语义必然正确。
5. 状态全为“未实现”；无空状态、已实现、不符或不涉及。src、tests、node_modules 均不存在；package.json 仅 name/version/private/type。未把无代码误当成否定型规则已实现或不涉及。
6. 构成为 G/M02 121、GM_F01 28、GM_F02 29、UI 18。SCHEDULE B03 的 A 项 4 项仍未勾选，覆盖同一 196 条；B03-R1 seq 88 仍未勾选。

语义上已阅读全部 196 条的原文、loc、plan、ev 和全部 notes；不是仅以机械通过替代审核。附录列出全量定位，以下列出独立发现与重点抽验。

### 2.2 G557 与局部效力

独立读取 02/RULE_PRECEDENCE_G557.json 第 7 键 fully_invalid_G_not_in_active_set：
G-CAND-10、11、12、19、112、171、391、392、393、442、443、444、445，共 13 项。与本批 196 条 id 的交集为 0。

第 8 键中本批命中 G-CAND-126，seq 119 及 UI 重复登记 seq 1004。seq 119 对应 02/G_CURRENT_EFFECTIVE_CLEAN.json:770，index=119，effectiveness=PARTIAL_G136_CORRECTED；保留 500px 画师覆盖侧栏，不恢复旧主导航。seq 129（同文件:831，G136）和 seq 1013（UI:137，index=23）仍验主导航不存在，均判未实现，处置正确。

同批 G502→G508（seq 481/487）、G505→G510（484/489）、G151→G182（144/174）已在 notes 或行内声明后发覆盖；G171 的日界规则被 G175（167）滚动 24 小时取代亦有证据。不能因此推定全部后发覆盖都已处理，G500 的漏项见 SR-B01。

## 3. 阻断清单与必须整改

### SR-B01：G500 的社团作品例外未进入较早条目的验收范围

位置：fill.json seq 473 plan(1)（该行起于 :585）、seq 475 plan(2)(3)（:599）；rule-table.md :95、:97。对照 seq 479（fill :627；表 :101）。

02 正文依据：
- G-CAND-494，G_CURRENT_EFFECTIVE_CLEAN.json:4266，index=473，普通合作作品按可信主作者归入视图，其他参与者只给关联。
- G-CAND-496，同文件:4286，index=475，主作者待核时不擅自归入个人视图。
- G-CAND-500，同文件:4326，index=479，rule 第 2 段明确规定：可信社团作品、有证据的参与画师，其个人作品视图也应显示；并明说这是对 G494 的“严格限定于可信社团作品、且参与画师有证据的局部后发覆盖”。第 1 段只允许下载到唯一社团目录。
- G-CAND-499，同文件:4317，index=478，第 2 段进一步规定，可信社团归属作品不因个人主作者未知强行进入社团归属待核实。

候选 seq 473 仍无条件验“其他已核实参与画师只提供参与关联入口，不重复归入各参与画师列表”；seq 475 无条件验“待核作品不归入任何个人画师作品列表”。同一候选的 seq 479 又要求在参与画师视图显示可信社团作品，形成对同一真实样本的互斥验收。notes 的后发覆盖三组未包含该例外。完整原文被抄入表格，不能消除判定列中仍作为强制断言的过期范围。

必须整改：按 G500 正文限定 seq 473/475 的普通合作作品适用范围，明确可信社团作品的例外与 seq 479 的唯一实现/验收关系；不得删除仍有效的普通合作作品要求，不得改 02 原件。

### SR-B02：未标 [选择] 的存储、主键和文件操作方案被写成必须通过的验收条件

工程判据：AGENTS.md §4.4 要求原件未写的选择标 [选择]、说明理由与替代方案；未标者视为越权。本组不是否定这些技术路线，而是它们尚无原件指定、却被写成唯一正确路线。一审仅检查带单位数字，不能排除无数值的架构或算法选择。

| seq / 候选位置 | 已写死的选择 | 02 原件能支持的边界 |
|---|---|---|
| 550，fill :942，loc/plan(2) | 检索与绑定证据表“物理隔离”；检索相似度“不写入绑定证据表” | GM_F01.json:1 index=14，GM-090 只禁止搜索相似直接成为自动合并证据，未禁止记录观察，也未指定物理存储隔离 |
| 551，fill :949，loc/plan(1) | 绑定“主键为（画师、平台、账号）三元组”，并验主键形态 | GM_F01.json:1 index=15，GM-130 要求同一画师同平台多真实账号并存和统一管理抓取，未指定主键；使用代理键加约束亦可满足 |
| 568，fill :1068，loc | 两集合“各自独立存储” | GM_F02.json:1 index=4，GM-014 只规定勾选不决定抓取，未要求两份独立持久存储 |
| 565，fill :1047，loc/plan(1)(4)；593 plan(4)继承 | 逐文件移动；冲突按“原始编号＋页码＋格式保留唯一名”；“失败可回退，不留半合并目录” | GM_F02.json:1 index=1，GM-006 要求安全合并并保留不同图片、编号、页码、格式；index=29 的 GM-293 要求内容不变与同步路径，均未指定冲突命名算法及唯一恢复策略 |
| 567，fill :1061，plan(2) | 安全流程被限定为“先建新名再切换，失败保留原名” | GM_F02.json:1 index=3，GM-008 要求安全重命名；index=25 的 GM-289 要求原文件夹改名、沿用新目录，未规定这套执行算法 |

全量检索 02 未找到上述主键/物理隔离/先建新名策略的授权正文；notes 已标的 6 项选择也不覆盖这些行。尤其冲突处理关系到原图保留，不能把一个尚未说明碰撞与恢复边界的命名方案当成原文保证。

必须整改：保留原件约束，将确需采用的工程路线按 §4.4 明确标为 [选择]，补理由与可行替代路线；或把判定改回原件要求的可观察结果，具体算法留给有标记的方案。不得借整改补造业务裁决。seq 565 的 N-07 在“安全目标”层面有依据，但其确定的回退策略仍属本组未标选择，故不能继续全部按非阻断豁免。

### SR-B03：seq 555 在已登记旧界面缺件后，仍以邻近规则替代不可核的基线

位置：fill.json :977，seq 555 loc/plan(1)/ev；rule-table.md :151；notes[8]。

02/GM_F01.json:1 index=19，GM-170 原文：“人工画师身份绑定沿用现有操作界面，不新增复杂的平行绑定入口。”它没有把“现有界面”等同于画师行内操作及 G133 模态。
候选 ev 却写“‘现有操作界面’在 B03 内指 seq 126 … 与 seq 119”，plan(1)据此要求“绑定/解绑落在画师侧栏既有行内操作与来源管理模态内”，同时承认旧界面细节包内不可核。

独立回核 02/G_CURRENT_EFFECTIVE_CLEAN.json：
- index=126，:813，G133 规定来源管理＋的居中模态及其合法添加、修改、标无效、删除；未证明 GM-170 的人工绑定/解绑旧入口就是该模态。
- index=119，:770，G126 规定侧栏与来源快捷按钮，也未完成该等同证明。
- index=505，:4601，G526 第 3 段另要求保留候选搜索、多账号勾选、人工确认与原有入库反馈，不能用“邻近来源管理模态”代替所有未核的旧绑定操作。

这是缺件登记之后仍补写基线关系；不是已取得证据的还原结论。违反 AGENTS.md §1“缺件只能报告，不得补写”与 §2 不得借邻近规则类推的边界。

必须整改：去掉未经证实的等同关系，把可直接核验的“不新增复杂平行绑定入口”和已锁定 G133 模态职责分别保留；旧绑定操作基线继续标缺件。若提出新工程承载位置，应标明工程选择及依据，不能把它宣称为已核实的旧界面对应关系，不要求读取被禁止的旧代码。

### SR-B04：把 B02 对照表审核完成写成了目标规则已收口，所指证据实际仍为未实现

位置：fill.json notes[5]、notes[6]，以及 seq 465/472/500/501 的 ev；rule-table.md 的对应行和尾注。一审也未识别此差异。

候选明确写“B02（已收口，证据见 artifacts/B02/fill.json）”，上述四行均把 G82/seq 76 标成“已收口 B02”；notes[5] 又把 B02 的 seq 1036/1091 当作已收口优先级依据。
独立打开所指 B02 fill.json，seq 76 status 实为“未实现”，loc 写“将来实现”，ev 写“src/ 未建”；SCHEDULE.md :82—88 的 B02 A 项全部仍为未勾选。AGENTS.md §7.1 所称完成的是“规则对照表”，并非实际功能验收完成。

02/G_CURRENT_EFFECTIVE_CLEAN.json:501 index=76（G82）明确要求新图源正式接入、合规并完成实机验收，未验收不得当作已支持。BATCH_PLAN.md §6 :214—217 又要求未收口的跨批规则登记“引用未收口”，已收口时指向具体验收证据；SCHEDULE §2 规定运行断言和勾选条件。一个仍标未实现的对照表不构成该规则已收口证据。

这不是普通统计或文字缩写：在固定跨批登记的状态位置写“已收口”，会让后续执行把未取得的验收前提视为已满足。notes[6] 末句“以上目标批均未收口”与其前文自相矛盾，也不能自动撤销四个逐行已收口标记。本项按无事实支持的验收证据声明阻断，不推定作者故意造假。

必须整改：清楚区分“B02 对照表审核通过”和“B02 功能/目标规则收口”；这些引用按真实未实现状态继续登记未收口及目标验收批。不得为修正文案把目标状态或排期勾选伪改为已实现/已收口。

## 4. 一审 N-01—N-07 逐条裁定

| 一审项 | 二审裁定 | 原件与原因 |
|---|---|---|
| N-01 | 部分成立；维持非阻断，记 SR-N01 | 539/540、560、591、592 的选择已经显式披露且未伪称用户选定。notes[3] 对理由多仅隐含于替代方案，尤其 591 缺说明；依据是 GM_F01 index=3/4/24、GM_F02 index=27/28。此裁定不豁免 SR-B02 新发现的完全未标选择 |
| N-02 | 格式部分成立；维持非阻断，记 SR-N02 | 551→760/761、568→640/649 均可追到 B05 原件，但未用固定三列。120→105 已指向完整 G111 正文；1089 为同题重复登记，不必重复建立独立实现，未单列该重复记录不造成丢失 |
| N-03 | 漏显式三列登记事实成立；维持非阻断，记 SR-N03 | 467/470→76，470/508→411，497→208。回核 G82、G428、G216，均为保持现有范围/作用域的保留引用；没有用这些引用豁免源行或宣称通过，目标各自有归属。不能用“目标有批次”推导所有漏登都无害，本次仅就这些具体引用裁定 |
| N-04 | 不认定为候选缺陷，不升级也不要求整改 | 02/G_CURRENT index=174 原文自身就是“G183—G191”；192 是悬停说明，seq 184/1028 已独立完整登记。候选没有少抄一条应执行的色值规则。一审把整个配色及提示系列与本句范围混为一谈 |
| N-05 | 不认定为实质缺陷，不要求整改 | UI index=29—38 确为 V01—V07、V09—V11 共 10 条，无 V08；notes 的“V01—V11”是起止范围称呼，并未增加第 11 条记录，10↔10 映射均正确 |
| N-06 | 成立；维持非阻断，记 SR-N04 | SCHEDULE :103 的 B03-R1 seq 88 尚未勾选；B02 fill seq 88 确实移交画师人工确认/禁错关联。当前只审施工前对照表，不能要求不存在的运行接收证据；也不能把本轮通过当成 B 块完成 |
| N-07 | 不接受其全部非阻断结论；纳入 SR-B02 | GM-006 的“安全合并”支持安全目标，却未锁定失败必须回退且不留半合并目录这一具体恢复路线。可回退策略应作为工程选择披露；同一 seq 565 还存在未标冲突命名路线，见 SR-B02 |

## 5. 非阻断清单（只登记，不要求在本轮整改）

- SR-N01：已标选择的理由表达不完整，涉及 539/540、560、591、592；对应一审 N-01。已披露的选择不等于原件指定的业务规则。
- SR-N02：551/568 的跨批引用格式未统一；目标内容真实。120 未另列 1089 的重复 G111 不构成漏实现。对应 N-02。
- SR-N03：467/470/497/508 的保留性跨批引用未显式登记三列，具体对应关系见 §4；本次未形成实际悬空断言。对应 N-03。
- SR-N04：B03-R1 seq 88 接收项未在本批候选登记；源 B02 与 SCHEDULE 已有指向，收口前必须按原排期完成真实验收，本轮没有伪勾选。对应 N-06。
- SR-N05：候选 notes[6] 与一审的“119 条/51 目标、222 个展开目标、96 个唯一 seq”统计不能独立复现。实读 ev 中“源 seq｜目标 seq｜批”登记组为 122，53 个源行，展开为 231 个目标 seq 出现、100 个不同目标 seq。多目标登记 509→356/377、513→108/114、513→640/649/654/660/669 共 3 组、9 个展开目标，不能被扫描器漏掉。带原注释的目标字符串去重为 54，去除注释后的目标集合表达式为 50；均不是“51 个目标”。另外一审依据表 AGENTS.md 7220 字节、BATCH_PLAN.md 23805 字节，与实测 8883、27714 不符，但 SHA256 相同。本次候选门槛字节与哈希无误，这些统计瑕疵不改变状态判定。
- SR-N06：seq 576 ev 称“缓存实现与淘汰见 … GM-120”，其目标 seq 740 的 02/GM_F09.json:1 index=1 实为断网且封面未缓存时显示占位、不清空卡片，不能作为删除/淘汰普通封面缓存的证据。seq 576 的实际义务有自身 GM-142（GM_F02 index=12）正文，notes[7] 也明确其缓存实现交 B06，故目前属错误辅助引用，尚未被用来声称删除功能已验过；接收时必须以源条正文验，不得拿 GM-120 的占位用例替代。
- SR-N07：seq 558 plan(3) 把“账号待确认状态可点击”简写为与 seq 121 同一路由。02/G_CURRENT index=121（G128）明确只有存在对应可深链的 F13 待办才复用合法入口，GM_F01 index=22 本身只要求状态显示。该行已引用 seq 121，故本轮按完整条件引用理解，不另判越权；不能把简写执行成所有待确认状态均有无条件可点击路由，或补造处理入口。

SR-N 项只登记。不得用非阻断项自动扩大本轮整改范围；SR-B 项才是本候选必须处理的阻断。

## 6. 缺件、悬空与未决边界

| 对象 | 02 位置 | 独立裁定 |
|---|---|---|
| seq 505 旧搜索行为 | G_CURRENT :4601，index=505，G526 第 3 段 | 缺件已登记；候选主要验证摘要/展开和只读安全，不声称旧搜索链已还原 |
| seq 555 旧绑定界面 | GM_F01 :1，index=19 | 缺件有登记但仍作了确定替代，未满足“只登记不补写”，见 SR-B03 |
| seq 556 旧改名识别/保存 | GM_F01 :1，index=20 | 原旧逻辑继续缺件；候选的身份稳定与命名优先级可回同批 GM-002/005，不能将两点验证当完整旧逻辑已还原 |
| seq 564 旧悬停名展示 | GM_F01 :1，index=28 | 显示全部曾用名/其他平台名本身已有正文；旧具体界面不可核的登记保留 |
| seq 584 预览移除行为 | GM_F02 :1，index=20 | 只验不新增强制关闭，不替未提供基线指定关闭时机，成立 |
| seq 562 YWiki | GM_F01 :1，index=26 | 未下载或编造包外数据，只登记首选名来源；缺失回退引用 GM-005，未声称取得 YWiki 实测数据 |
| seq 186/188/191/193/194/195 L02 | G_CURRENT :1211/1223/1241/1253/1259/1265，对应同 seq index | 6 条正文均实际含 L02，账本 id 无 L02；notes[8] 完整登记 6 个源 seq，未生成新 L02 条目 |

L02 无独立记录，不等于这些 02 正文写明的“最近新建人工待办优先”也无效。188/193 的排序断言可由本条正文直接支持；194 的动态重排相邻锚点算法继续未定。候选没有补造该算法。186 的“只验真实集合内下一位”也不能据此免除将来原文已写定的排序约束。

09 的 E1-D012-01/02/03 仅在 notes 保持未决、归 B00/B04，未纳入本批自定实现；不是本次遗漏。旧包确实声明不含旧项目；本次没有为了证明缺件去读取任何禁止来源。

## 7. 跨批独立核查

对 122 个三列登记组中的所有可展开目标，逐一回 BATCH_PLAN 查存在性和批次：231 个目标出现均存在，批次全部吻合（含两组 B03 同批互指）。分布 B04=52、B05=35、B06=7、B08=10、B10=3、B12=9、B02=4、B03=2。未恢复/新增中文散文机器校验层；以上是本次只读审核的内存统计，B 块完整性仍按工程约定人工核，不声称结构校验已覆盖它。

以下 27 个引用关系另回 02 目标正文做语义抽验。源条正文及原件位置在附录；“保持/区分”引用不等于目标承担源条全部断言：

| 源→目标 | 目标 02 文件与 index | 批 | 核验结果 |
|---|---|---|---|
| 45→696 | GM_F07 #7 GM-114 | B05 | 已下载原图资源管理器定位保留 |
| 56→14 | G_CURRENT #14 G18 | B05 | 单图收藏否定范围保持 |
| 66→952 | FS_CURRENT_EFFECTIVE #3 FS004 | B12 | 旧查找/入库能力保留；只读 UID 增量由源 G72 明文规定 |
| 72→951 | FS_CURRENT_EFFECTIVE #2 FS003 | B12 | 画师筛选基础能力关联；证伪细则由源 G78 承载 |
| 119→85 | G_CURRENT #85 G91 | B05 | 侧栏多选及瀑布流不得多选边界 |
| 119→1105 | S_CURRENT #16 S12 | B10 | 安全退出保留，不由侧栏代实现 |
| 120→629 | GM_F04 #16 GM-223 | B04 | 全量重扫状态同一来源 |
| 121→653 | GM_F05 #14 GM-071 | B05 | 筛选回顶边界不应由错误按钮冒泡触发 |
| 121→1103 | S_CURRENT #14 S10-2 | B08 | 已有 F13 集中入口与相同审核对象 |
| 122→660 | GM_F05 #21 GM-137 | B05 | 列表排序保持 |
| 122→944 | PF_CURRENT #116 PF-116 | B12 | 自然名称顺序，不被首字母浮窗重排 |
| 123→744 | GM_F09 #5 GM-211 | B06 | 虚拟滚动稳定位置保护 |
| 146→1 | G_CURRENT #1 G01 | B08 | 提醒延期与停用账号探活不能混同 |
| 166→1054 | GENERAL_LOCKED #26 G30 | B08 | 同对象同类型主待办归并 |
| 465→76 | G_CURRENT #76 G82 | B02 | 未验收新源不得当作已有来源 |
| 467→416 | G_CURRENT #416 G433 | B04 | S04 提示滚动条专属几何不可强套到 F17 |
| 478→1052 | GENERAL_LOCKED #24 G28 | B08 | 既有右侧分区；具体归属入口位置由源 G499 指定 |
| 499→458 | G_CURRENT #458 G479 | B05 | 七入口保持，审核导航不另加全局入口 |
| 509→356 | G_CURRENT #356 G370 | B04 | S04 空态与 F17 普通搜索空态作用域分开 |
| 509→377 | G_CURRENT #377 G394 | B04 | S04 匹配数量禁显不扩到 F17 |
| 513→640 | GM_F05 #1 GM-016 | B05 | 新画师默认勾选保持 |
| 513→649 | GM_F05 #10 GM-047 | B05 | 既有勾选跨重启保持 |
| 513→654 | GM_F05 #15 GM-081 | B05 | 用户手动改勾选时回顶，与添加回执区别 |
| 513→669 | GM_F05 #30 GM-224 | B05 | 名称搜索仅筛画师列表 |
| 553→755 | GM_F10 #5 GM-092 | B05 | 补扫旧作品不能被 DPY 边界漏掉 |
| 576→740 | GM_F09 #1 GM-120 | B06 | 存在且批次正确，但不支持“淘汰”说明，记 SR-N06 |
| 587→796 | GM_F12 #2 GM-264 | B06 | 缺失只标记/人工补回，不自动重下 |

其中 26 项目标语义与所登记的保留、引用或区分用途相容；576→740 的辅助说明不相符。未把“批次存在”当作已验收证明，未宣称复核了他批实际功能。

## 8. 审核边界与收口

未进行产品运行、UI/性能/恢复或真实平台账号测试：本次没有产品代码，所有 plan 仍是未来验收设计。这不是额外阻断原因；本次阻断来自候选判定本身。

候选修订若涉及 fill 判定或表格内容，按 AGENTS.md §5 必须回一审；一审明确 PASS 且新候选一致后才进入二审。本报告不代主控修改任何判定，不调用额外审核会话。

## 9. 全文审核定位附录（196 条）

此表是实际阅读与全量逐字、定位核验的覆盖记录，不表示每行判定均获通过；具体阻断与非阻断以上文为准。GM 的 :1 必须结合 index 定位。

| seq | ID | 02 原件 | 行 | index | 关联发现 |
|---:|---|---|---:|---:|---|
| 3 | G-CAND-03 | G_CURRENT_EFFECTIVE_CLEAN.json | 21 | 3 | 已读；原文与主定位通过 |
| 10 | G-CAND-14 | G_CURRENT_EFFECTIVE_CLEAN.json | 105 | 10 | 已读；原文与主定位通过 |
| 11 | G-CAND-15 | G_CURRENT_EFFECTIVE_CLEAN.json | 111 | 11 | 已读；原文与主定位通过 |
| 12 | G-CAND-16 | G_CURRENT_EFFECTIVE_CLEAN.json | 117 | 12 | 已读；原文与主定位通过 |
| 26 | G-CAND-31 | G_CURRENT_EFFECTIVE_CLEAN.json | 201 | 26 | 已读；原文与主定位通过 |
| 45 | G-CAND-50 | G_CURRENT_EFFECTIVE_CLEAN.json | 315 | 45 | 已读；原文与主定位通过 |
| 56 | G-CAND-61 | G_CURRENT_EFFECTIVE_CLEAN.json | 381 | 56 | 已读；原文与主定位通过 |
| 58 | G-CAND-63 | G_CURRENT_EFFECTIVE_CLEAN.json | 393 | 58 | 已读；原文与主定位通过 |
| 63 | G-CAND-69 | G_CURRENT_EFFECTIVE_CLEAN.json | 423 | 63 | 已读；原文与主定位通过 |
| 66 | G-CAND-72 | G_CURRENT_EFFECTIVE_CLEAN.json | 441 | 66 | 已读；原文与主定位通过 |
| 67 | G-CAND-73 | G_CURRENT_EFFECTIVE_CLEAN.json | 447 | 67 | 已读；原文与主定位通过 |
| 72 | G-CAND-78 | G_CURRENT_EFFECTIVE_CLEAN.json | 477 | 72 | 已读；原文与主定位通过 |
| 74 | G-CAND-80 | G_CURRENT_EFFECTIVE_CLEAN.json | 489 | 74 | 已读；原文与主定位通过 |
| 119 | G-CAND-126 | G_CURRENT_EFFECTIVE_CLEAN.json | 770 | 119 | 已读；原文与主定位通过 |
| 120 | G-CAND-127 | G_CURRENT_EFFECTIVE_CLEAN.json | 777 | 120 | N-02 部分不成立 |
| 121 | G-CAND-128 | G_CURRENT_EFFECTIVE_CLEAN.json | 783 | 121 | 已读；原文与主定位通过 |
| 122 | G-CAND-129 | G_CURRENT_EFFECTIVE_CLEAN.json | 789 | 122 | 已读；原文与主定位通过 |
| 123 | G-CAND-130 | G_CURRENT_EFFECTIVE_CLEAN.json | 795 | 123 | 已读；原文与主定位通过 |
| 126 | G-CAND-133 | G_CURRENT_EFFECTIVE_CLEAN.json | 813 | 126 | 已读；原文与主定位通过 |
| 127 | G-CAND-134 | G_CURRENT_EFFECTIVE_CLEAN.json | 819 | 127 | 已读；原文与主定位通过 |
| 129 | G-CAND-136 | G_CURRENT_EFFECTIVE_CLEAN.json | 831 | 129 | 已读；原文与主定位通过 |
| 143 | G-CAND-150 | G_CURRENT_EFFECTIVE_CLEAN.json | 948 | 143 | 已读；原文与主定位通过 |
| 144 | G-CAND-151 | G_CURRENT_EFFECTIVE_CLEAN.json | 954 | 144 | 已读；原文与主定位通过 |
| 145 | G-CAND-152 | G_CURRENT_EFFECTIVE_CLEAN.json | 960 | 145 | 已读；原文与主定位通过 |
| 146 | G-CAND-153 | G_CURRENT_EFFECTIVE_CLEAN.json | 966 | 146 | 已读；原文与主定位通过 |
| 147 | G-CAND-154 | G_CURRENT_EFFECTIVE_CLEAN.json | 977 | 147 | 已读；原文与主定位通过 |
| 148 | G-CAND-155 | G_CURRENT_EFFECTIVE_CLEAN.json | 983 | 148 | 已读；原文与主定位通过 |
| 149 | G-CAND-156 | G_CURRENT_EFFECTIVE_CLEAN.json | 989 | 149 | 已读；原文与主定位通过 |
| 150 | G-CAND-157 | G_CURRENT_EFFECTIVE_CLEAN.json | 995 | 150 | 已读；原文与主定位通过 |
| 151 | G-CAND-158 | G_CURRENT_EFFECTIVE_CLEAN.json | 1001 | 151 | 已读；原文与主定位通过 |
| 152 | G-CAND-159 | G_CURRENT_EFFECTIVE_CLEAN.json | 1007 | 152 | 已读；原文与主定位通过 |
| 153 | G-CAND-160 | G_CURRENT_EFFECTIVE_CLEAN.json | 1013 | 153 | 已读；原文与主定位通过 |
| 154 | G-CAND-161 | G_CURRENT_EFFECTIVE_CLEAN.json | 1019 | 154 | 已读；原文与主定位通过 |
| 155 | G-CAND-162 | G_CURRENT_EFFECTIVE_CLEAN.json | 1025 | 155 | 已读；原文与主定位通过 |
| 156 | G-CAND-163 | G_CURRENT_EFFECTIVE_CLEAN.json | 1031 | 156 | 已读；原文与主定位通过 |
| 157 | G-CAND-164 | G_CURRENT_EFFECTIVE_CLEAN.json | 1037 | 157 | 已读；原文与主定位通过 |
| 158 | G-CAND-165 | G_CURRENT_EFFECTIVE_CLEAN.json | 1043 | 158 | 已读；原文与主定位通过 |
| 159 | G-CAND-166 | G_CURRENT_EFFECTIVE_CLEAN.json | 1049 | 159 | 已读；原文与主定位通过 |
| 160 | G-CAND-167 | G_CURRENT_EFFECTIVE_CLEAN.json | 1055 | 160 | 已读；原文与主定位通过 |
| 161 | G-CAND-168 | G_CURRENT_EFFECTIVE_CLEAN.json | 1061 | 161 | 已读；原文与主定位通过 |
| 162 | G-CAND-169 | G_CURRENT_EFFECTIVE_CLEAN.json | 1067 | 162 | 已读；原文与主定位通过 |
| 163 | G-CAND-170 | G_CURRENT_EFFECTIVE_CLEAN.json | 1073 | 163 | 已读；原文与主定位通过 |
| 164 | G-CAND-172 | G_CURRENT_EFFECTIVE_CLEAN.json | 1079 | 164 | 已读；原文与主定位通过 |
| 165 | G-CAND-173 | G_CURRENT_EFFECTIVE_CLEAN.json | 1085 | 165 | 已读；原文与主定位通过 |
| 166 | G-CAND-174 | G_CURRENT_EFFECTIVE_CLEAN.json | 1091 | 166 | 已读；原文与主定位通过 |
| 167 | G-CAND-175 | G_CURRENT_EFFECTIVE_CLEAN.json | 1097 | 167 | 已读；原文与主定位通过 |
| 168 | G-CAND-176 | G_CURRENT_EFFECTIVE_CLEAN.json | 1103 | 168 | 已读；原文与主定位通过 |
| 169 | G-CAND-177 | G_CURRENT_EFFECTIVE_CLEAN.json | 1109 | 169 | 已读；原文与主定位通过 |
| 170 | G-CAND-178 | G_CURRENT_EFFECTIVE_CLEAN.json | 1115 | 170 | 已读；原文与主定位通过 |
| 171 | G-CAND-179 | G_CURRENT_EFFECTIVE_CLEAN.json | 1121 | 171 | 已读；原文与主定位通过 |
| 172 | G-CAND-180 | G_CURRENT_EFFECTIVE_CLEAN.json | 1127 | 172 | 已读；原文与主定位通过 |
| 173 | G-CAND-181 | G_CURRENT_EFFECTIVE_CLEAN.json | 1133 | 173 | 已读；原文与主定位通过 |
| 174 | G-CAND-182 | G_CURRENT_EFFECTIVE_CLEAN.json | 1139 | 174 | N-04 不成立 |
| 175 | G-CAND-183 | G_CURRENT_EFFECTIVE_CLEAN.json | 1145 | 175 | 已读；原文与主定位通过 |
| 176 | G-CAND-184 | G_CURRENT_EFFECTIVE_CLEAN.json | 1151 | 176 | 已读；原文与主定位通过 |
| 177 | G-CAND-185 | G_CURRENT_EFFECTIVE_CLEAN.json | 1157 | 177 | 已读；原文与主定位通过 |
| 178 | G-CAND-186 | G_CURRENT_EFFECTIVE_CLEAN.json | 1163 | 178 | 已读；原文与主定位通过 |
| 179 | G-CAND-187 | G_CURRENT_EFFECTIVE_CLEAN.json | 1169 | 179 | 已读；原文与主定位通过 |
| 180 | G-CAND-188 | G_CURRENT_EFFECTIVE_CLEAN.json | 1175 | 180 | 已读；原文与主定位通过 |
| 181 | G-CAND-189 | G_CURRENT_EFFECTIVE_CLEAN.json | 1181 | 181 | 已读；原文与主定位通过 |
| 182 | G-CAND-190 | G_CURRENT_EFFECTIVE_CLEAN.json | 1187 | 182 | 已读；原文与主定位通过 |
| 183 | G-CAND-191 | G_CURRENT_EFFECTIVE_CLEAN.json | 1193 | 183 | 已读；原文与主定位通过 |
| 184 | G-CAND-192 | G_CURRENT_EFFECTIVE_CLEAN.json | 1199 | 184 | 已读；原文与主定位通过 |
| 185 | G-CAND-193 | G_CURRENT_EFFECTIVE_CLEAN.json | 1205 | 185 | 已读；原文与主定位通过 |
| 186 | G-CAND-194 | G_CURRENT_EFFECTIVE_CLEAN.json | 1211 | 186 | 已读；原文与主定位通过 |
| 187 | G-CAND-195 | G_CURRENT_EFFECTIVE_CLEAN.json | 1217 | 187 | 已读；原文与主定位通过 |
| 188 | G-CAND-196 | G_CURRENT_EFFECTIVE_CLEAN.json | 1223 | 188 | 已读；原文与主定位通过 |
| 189 | G-CAND-197 | G_CURRENT_EFFECTIVE_CLEAN.json | 1229 | 189 | 已读；原文与主定位通过 |
| 190 | G-CAND-198 | G_CURRENT_EFFECTIVE_CLEAN.json | 1235 | 190 | 已读；原文与主定位通过 |
| 191 | G-CAND-199 | G_CURRENT_EFFECTIVE_CLEAN.json | 1241 | 191 | 已读；原文与主定位通过 |
| 192 | G-CAND-200 | G_CURRENT_EFFECTIVE_CLEAN.json | 1247 | 192 | 已读；原文与主定位通过 |
| 193 | G-CAND-201 | G_CURRENT_EFFECTIVE_CLEAN.json | 1253 | 193 | 已读；原文与主定位通过 |
| 194 | G-CAND-202 | G_CURRENT_EFFECTIVE_CLEAN.json | 1259 | 194 | 已读；原文与主定位通过 |
| 195 | G-CAND-203 | G_CURRENT_EFFECTIVE_CLEAN.json | 1265 | 195 | 已读；原文与主定位通过 |
| 196 | G-CAND-204 | G_CURRENT_EFFECTIVE_CLEAN.json | 1271 | 196 | 已读；原文与主定位通过 |
| 465 | G-CAND-486 | G_CURRENT_EFFECTIVE_CLEAN.json | 4184 | 465 | SR-B04 |
| 466 | G-CAND-487 | G_CURRENT_EFFECTIVE_CLEAN.json | 4195 | 466 | 已读；原文与主定位通过 |
| 467 | G-CAND-488 | G_CURRENT_EFFECTIVE_CLEAN.json | 4205 | 467 | SR-N03 |
| 468 | G-CAND-489 | G_CURRENT_EFFECTIVE_CLEAN.json | 4215 | 468 | 已读；原文与主定位通过 |
| 469 | G-CAND-490 | G_CURRENT_EFFECTIVE_CLEAN.json | 4225 | 469 | 已读；原文与主定位通过 |
| 470 | G-CAND-491 | G_CURRENT_EFFECTIVE_CLEAN.json | 4235 | 470 | SR-N03 |
| 471 | G-CAND-492 | G_CURRENT_EFFECTIVE_CLEAN.json | 4245 | 471 | 已读；原文与主定位通过 |
| 472 | G-CAND-493 | G_CURRENT_EFFECTIVE_CLEAN.json | 4256 | 472 | SR-B04 |
| 473 | G-CAND-494 | G_CURRENT_EFFECTIVE_CLEAN.json | 4266 | 473 | SR-B01 |
| 474 | G-CAND-495 | G_CURRENT_EFFECTIVE_CLEAN.json | 4276 | 474 | 已读；原文与主定位通过 |
| 475 | G-CAND-496 | G_CURRENT_EFFECTIVE_CLEAN.json | 4286 | 475 | SR-B01 |
| 476 | G-CAND-497 | G_CURRENT_EFFECTIVE_CLEAN.json | 4296 | 476 | 已读；原文与主定位通过 |
| 477 | G-CAND-498 | G_CURRENT_EFFECTIVE_CLEAN.json | 4306 | 477 | 已读；原文与主定位通过 |
| 478 | G-CAND-499 | G_CURRENT_EFFECTIVE_CLEAN.json | 4317 | 478 | 已读；原文与主定位通过 |
| 479 | G-CAND-500 | G_CURRENT_EFFECTIVE_CLEAN.json | 4326 | 479 | SR-B01 后发依据 |
| 480 | G-CAND-501 | G_CURRENT_EFFECTIVE_CLEAN.json | 4336 | 480 | 已读；原文与主定位通过 |
| 481 | G-CAND-502 | G_CURRENT_EFFECTIVE_CLEAN.json | 4346 | 481 | 已读；原文与主定位通过 |
| 482 | G-CAND-503 | G_CURRENT_EFFECTIVE_CLEAN.json | 4356 | 482 | 已读；原文与主定位通过 |
| 483 | G-CAND-504 | G_CURRENT_EFFECTIVE_CLEAN.json | 4366 | 483 | 已读；原文与主定位通过 |
| 484 | G-CAND-505 | G_CURRENT_EFFECTIVE_CLEAN.json | 4376 | 484 | 已读；原文与主定位通过 |
| 485 | G-CAND-506 | G_CURRENT_EFFECTIVE_CLEAN.json | 4386 | 485 | 已读；原文与主定位通过 |
| 486 | G-CAND-507 | G_CURRENT_EFFECTIVE_CLEAN.json | 4396 | 486 | 已读；原文与主定位通过 |
| 487 | G-CAND-508 | G_CURRENT_EFFECTIVE_CLEAN.json | 4406 | 487 | 已读；原文与主定位通过 |
| 488 | G-CAND-509 | G_CURRENT_EFFECTIVE_CLEAN.json | 4416 | 488 | 已读；原文与主定位通过 |
| 489 | G-CAND-510 | G_CURRENT_EFFECTIVE_CLEAN.json | 4426 | 489 | 已读；原文与主定位通过 |
| 490 | G-CAND-511 | G_CURRENT_EFFECTIVE_CLEAN.json | 4436 | 490 | 已读；原文与主定位通过 |
| 491 | G-CAND-512 | G_CURRENT_EFFECTIVE_CLEAN.json | 4446 | 491 | 已读；原文与主定位通过 |
| 492 | G-CAND-513 | G_CURRENT_EFFECTIVE_CLEAN.json | 4457 | 492 | 已读；原文与主定位通过 |
| 493 | G-CAND-514 | G_CURRENT_EFFECTIVE_CLEAN.json | 4468 | 493 | 已读；原文与主定位通过 |
| 494 | G-CAND-515 | G_CURRENT_EFFECTIVE_CLEAN.json | 4479 | 494 | 已读；原文与主定位通过 |
| 495 | G-CAND-516 | G_CURRENT_EFFECTIVE_CLEAN.json | 4489 | 495 | 已读；原文与主定位通过 |
| 496 | G-CAND-517 | G_CURRENT_EFFECTIVE_CLEAN.json | 4500 | 496 | 已读；原文与主定位通过 |
| 497 | G-CAND-518 | G_CURRENT_EFFECTIVE_CLEAN.json | 4511 | 497 | SR-N03 |
| 498 | G-CAND-519 | G_CURRENT_EFFECTIVE_CLEAN.json | 4522 | 498 | 已读；原文与主定位通过 |
| 499 | G-CAND-520 | G_CURRENT_EFFECTIVE_CLEAN.json | 4533 | 499 | 已读；原文与主定位通过 |
| 500 | G-CAND-521 | G_CURRENT_EFFECTIVE_CLEAN.json | 4544 | 500 | SR-B04 |
| 501 | G-CAND-522 | G_CURRENT_EFFECTIVE_CLEAN.json | 4555 | 501 | SR-B04 |
| 505 | G-CAND-526 | G_CURRENT_EFFECTIVE_CLEAN.json | 4601 | 505 | 已读；原文与主定位通过 |
| 506 | G-CAND-527 | G_CURRENT_EFFECTIVE_CLEAN.json | 4613 | 506 | 已读；原文与主定位通过 |
| 507 | G-CAND-528 | G_CURRENT_EFFECTIVE_CLEAN.json | 4625 | 507 | 已读；原文与主定位通过 |
| 508 | G-CAND-529 | G_CURRENT_EFFECTIVE_CLEAN.json | 4637 | 508 | SR-N03 |
| 509 | G-CAND-530 | G_CURRENT_EFFECTIVE_CLEAN.json | 4649 | 509 | 已读；原文与主定位通过 |
| 510 | G-CAND-531 | G_CURRENT_EFFECTIVE_CLEAN.json | 4661 | 510 | 已读；原文与主定位通过 |
| 511 | G-CAND-532 | G_CURRENT_EFFECTIVE_CLEAN.json | 4672 | 511 | 已读；原文与主定位通过 |
| 512 | G-CAND-533 | G_CURRENT_EFFECTIVE_CLEAN.json | 4684 | 512 | 已读；原文与主定位通过 |
| 513 | G-CAND-534 | G_CURRENT_EFFECTIVE_CLEAN.json | 4696 | 513 | 已读；原文与主定位通过 |
| 537 | GM-001 | GM_F01.json | 1 | 1 | 已读；原文与主定位通过 |
| 538 | GM-002 | GM_F01.json | 1 | 2 | 已读；原文与主定位通过 |
| 539 | GM-003 | GM_F01.json | 1 | 3 | SR-N01 |
| 540 | GM-004 | GM_F01.json | 1 | 4 | SR-N01 |
| 541 | GM-005 | GM_F01.json | 1 | 5 | 已读；原文与主定位通过 |
| 542 | GM-009 | GM_F01.json | 1 | 6 | 已读；原文与主定位通过 |
| 543 | GM-010 | GM_F01.json | 1 | 7 | 已读；原文与主定位通过 |
| 544 | GM-011 | GM_F01.json | 1 | 8 | 已读；原文与主定位通过 |
| 545 | GM-027 | GM_F01.json | 1 | 9 | 已读；原文与主定位通过 |
| 546 | GM-065 | GM_F01.json | 1 | 10 | 已读；原文与主定位通过 |
| 547 | GM-073 | GM_F01.json | 1 | 11 | 已读；原文与主定位通过 |
| 548 | GM-074 | GM_F01.json | 1 | 12 | 已读；原文与主定位通过 |
| 549 | GM-075 | GM_F01.json | 1 | 13 | 已读；原文与主定位通过 |
| 550 | GM-090 | GM_F01.json | 1 | 14 | SR-B02 |
| 551 | GM-130 | GM_F01.json | 1 | 15 | SR-B02 / SR-N02 |
| 552 | GM-131 | GM_F01.json | 1 | 16 | 已读；原文与主定位通过 |
| 553 | GM-132 | GM_F01.json | 1 | 17 | 已读；原文与主定位通过 |
| 554 | GM-168 | GM_F01.json | 1 | 18 | 已读；原文与主定位通过 |
| 555 | GM-170 | GM_F01.json | 1 | 19 | SR-B03 |
| 556 | GM-213 | GM_F01.json | 1 | 20 | 已读；原文与主定位通过 |
| 557 | GM-236 | GM_F01.json | 1 | 21 | 已读；原文与主定位通过 |
| 558 | GM-237 | GM_F01.json | 1 | 22 | SR-N07 |
| 559 | GM-238 | GM_F01.json | 1 | 23 | 已读；原文与主定位通过 |
| 560 | GM-239 | GM_F01.json | 1 | 24 | SR-N01 |
| 561 | GM-240 | GM_F01.json | 1 | 25 | 已读；原文与主定位通过 |
| 562 | GM-243 | GM_F01.json | 1 | 26 | 已读；原文与主定位通过 |
| 563 | GM-294 | GM_F01.json | 1 | 27 | 已读；原文与主定位通过 |
| 564 | GM-295 | GM_F01.json | 1 | 28 | 已读；原文与主定位通过 |
| 565 | GM-006 | GM_F02.json | 1 | 1 | SR-B02 / 一审 N-07 |
| 566 | GM-007 | GM_F02.json | 1 | 2 | 已读；原文与主定位通过 |
| 567 | GM-008 | GM_F02.json | 1 | 3 | SR-B02 |
| 568 | GM-014 | GM_F02.json | 1 | 4 | SR-B02 / SR-N02 |
| 569 | GM-025 | GM_F02.json | 1 | 5 | 已读；原文与主定位通过 |
| 570 | GM-061 | GM_F02.json | 1 | 6 | 已读；原文与主定位通过 |
| 571 | GM-062 | GM_F02.json | 1 | 7 | 已读；原文与主定位通过 |
| 572 | GM-063 | GM_F02.json | 1 | 8 | 已读；原文与主定位通过 |
| 573 | GM-064 | GM_F02.json | 1 | 9 | 已读；原文与主定位通过 |
| 574 | GM-079 | GM_F02.json | 1 | 10 | 已读；原文与主定位通过 |
| 575 | GM-080 | GM_F02.json | 1 | 11 | 已读；原文与主定位通过 |
| 576 | GM-142 | GM_F02.json | 1 | 12 | SR-N06 |
| 577 | GM-143 | GM_F02.json | 1 | 13 | 已读；原文与主定位通过 |
| 578 | GM-171 | GM_F02.json | 1 | 14 | 已读；原文与主定位通过 |
| 579 | GM-172 | GM_F02.json | 1 | 15 | 已读；原文与主定位通过 |
| 580 | GM-173 | GM_F02.json | 1 | 16 | 已读；原文与主定位通过 |
| 581 | GM-175 | GM_F02.json | 1 | 17 | 已读；原文与主定位通过 |
| 582 | GM-226 | GM_F02.json | 1 | 18 | 已读；原文与主定位通过 |
| 583 | GM-227 | GM_F02.json | 1 | 19 | 已读；原文与主定位通过 |
| 584 | GM-228 | GM_F02.json | 1 | 20 | 已读；原文与主定位通过 |
| 585 | GM-251 | GM_F02.json | 1 | 21 | 已读；原文与主定位通过 |
| 586 | GM-252 | GM_F02.json | 1 | 22 | 已读；原文与主定位通过 |
| 587 | GM-272 | GM_F02.json | 1 | 23 | 已读；原文与主定位通过 |
| 588 | GM-288 | GM_F02.json | 1 | 24 | 已读；原文与主定位通过 |
| 589 | GM-289 | GM_F02.json | 1 | 25 | 已读；原文与主定位通过 |
| 590 | GM-290 | GM_F02.json | 1 | 26 | 已读；原文与主定位通过 |
| 591 | GM-291 | GM_F02.json | 1 | 27 | SR-N01 |
| 592 | GM-292 | GM_F02.json | 1 | 28 | SR-N01 |
| 593 | GM-293 | GM_F02.json | 1 | 29 | SR-B02 引用565 |
| 1004 | G-CAND-126 | UI_CHOICES_EFFECTIVE.json | 83 | 14 | 已读；原文与主定位通过 |
| 1005 | G-CAND-127 | UI_CHOICES_EFFECTIVE.json | 89 | 15 | 已读；原文与主定位通过 |
| 1006 | G-CAND-128 | UI_CHOICES_EFFECTIVE.json | 95 | 16 | 已读；原文与主定位通过 |
| 1007 | G-CAND-129 | UI_CHOICES_EFFECTIVE.json | 101 | 17 | 已读；原文与主定位通过 |
| 1008 | G-CAND-130 | UI_CHOICES_EFFECTIVE.json | 107 | 18 | 已读；原文与主定位通过 |
| 1009 | F17-UI04-SOURCE-UI01 | UI_CHOICES_EFFECTIVE.json | 113 | 19 | 已读；原文与主定位通过 |
| 1010 | F17-UI04-CLOSE-01 | UI_CHOICES_EFFECTIVE.json | 119 | 20 | 已读；原文与主定位通过 |
| 1013 | F17-UI01-MAINNAV-CANCEL | UI_CHOICES_EFFECTIVE.json | 137 | 23 | 已读；原文与主定位通过 |
| 1019 | F17-UI04-ACCOUNT-COLOR-V01 | UI_CHOICES_EFFECTIVE.json | 177 | 29 | 已读；原文与主定位通过 |
| 1020 | F17-UI04-ACCOUNT-COLOR-V02 | UI_CHOICES_EFFECTIVE.json | 184 | 30 | 已读；原文与主定位通过 |
| 1021 | F17-UI04-ACCOUNT-COLOR-V03 | UI_CHOICES_EFFECTIVE.json | 191 | 31 | 已读；原文与主定位通过 |
| 1022 | F17-UI04-ACCOUNT-COLOR-V04 | UI_CHOICES_EFFECTIVE.json | 198 | 32 | 已读；原文与主定位通过 |
| 1023 | F17-UI04-ACCOUNT-COLOR-V05 | UI_CHOICES_EFFECTIVE.json | 205 | 33 | 已读；原文与主定位通过 |
| 1024 | F17-UI04-ACCOUNT-COLOR-V06 | UI_CHOICES_EFFECTIVE.json | 212 | 34 | 已读；原文与主定位通过 |
| 1025 | F17-UI04-ACCOUNT-COLOR-V07 | UI_CHOICES_EFFECTIVE.json | 219 | 35 | 已读；原文与主定位通过 |
| 1026 | F17-UI04-ACCOUNT-COLOR-V09 | UI_CHOICES_EFFECTIVE.json | 226 | 36 | 已读；原文与主定位通过 |
| 1027 | F17-UI04-ACCOUNT-COLOR-V10 | UI_CHOICES_EFFECTIVE.json | 233 | 37 | 已读；原文与主定位通过 |
| 1028 | F17-UI04-ACCOUNT-COLOR-V11 | UI_CHOICES_EFFECTIVE.json | 240 | 38 | 已读；原文与主定位通过 |

## 最终交付判定

- 候选是否一致：是。两份候选起止 SHA256 与任务书、一审绑定一致。
- 证据是否完整：本次只读审核的全文覆盖、原件定位、结构检查与 27 项跨批语义抽验已完成；候选尚不具备交付所需的完整有效证据，尤其不得把未实现的 B02 引用称为已收口。
- 可否交付：否。SECOND_REVIEW_FAIL；SR-B01—SR-B04 尚未关闭。SR-N01—SR-N07 仅登记。
