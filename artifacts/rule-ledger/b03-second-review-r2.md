SECOND_REVIEW_FAIL

# B03 规则对照表二审 R2

- 日期：2026-11-04。独立 Codex 只读审核，依据本轮完整任务书进行全文终审；不冒称续接了 R1 会话。
- DECISION: FAIL。阻断 3 组（SR2-B01—SR2-B03），非阻断 6 项（SR2-N01—SR2-N06）。
- 范围：当前候选全部 196 条的 02 正文、loc/plan/ev/status，以及全部 14 条 notes；独立复核三份前置报告，不以一审 PASS 代替判定。
- 唯一写入：本报告。未改候选、原件、账本、计划、排期或校验器；未运行导出器。未调用 MCP、创建子代理、启动其他审核会话、读取旧工程/旧补丁链/禁止归档 tag，未连接生产。
- 已读依据：AGENTS.md §2/§3/§4/§5；BATCH_PLAN.md §2/§6（并核 §8）；SCHEDULE.md §2 及 B02/B03 清单；rules.jsonl；对应 02 原件；三份前置审核报告全文。另针对裁定载体核 DECISION_LEDGER.md §3。
- 本文“02/”统一指 _intake/extracted/R275_D018/02_现行规则原件_已修正/。G_CURRENT 简称 G_CURRENT_EFFECTIVE_CLEAN.json；index 为一基条目。GM 两册是单行 JSON，必须以 :1 + index 定位。
- 判据：业务事实回 02 正文；本轮登记的用户裁定按更高顺位单列；工程选择要求回 AGENTS.md §4.4。没有用 03 索引或验收矩阵当业务规则来源。

## 1. 准入与候选哈希

| 文件 | 实测字节 | SHA256 | 准入结果 |
|---|---:|---|---|
| artifacts/B03/fill.json | 184243 | 5718694A75EDEECCC6947BA247004D0414E2BAED725C0B321CDCCE280B92D35E | 与任务书、一审 R2 一致 |
| artifacts/B03/rule-table.md | 354911 | 95ACF1A8F5F9437AFC419CB401F6619AAD7E6F2E98AB99218A5835A3B8070381 | 与任务书、一审 R2 一致 |
| artifacts/rule-ledger/b03-first-review-r2.md | 29418 | 92061BB2E4FCB77C04D5199684999B7B4BE8BB7412BAF4E9B4FCA2C152283337 | 文件存在，首行 FIRST_REVIEW_PASS |

准入通过，未触发 BLOCKED。候选在开始审核和写报告前复测一致。本轮 FAIL 来自判定内容，非哈希不符。

前置报告全文已读并实测绑定：

| 报告 | 字节 | SHA256 | 首行 |
|---|---:|---|---|
| b03-first-review-r1.md | 24433 | 95B41EC1F6294DB99F13A374968DD7D7B8A9927B31655D3343F7C57BC326BDC2 | FIRST_REVIEW_PASS |
| b03-second-review-r1.md | 42617 | F56471872354D82577903AD111A5891498CE81C248D351D25CDDEE211832D296 | SECOND_REVIEW_FAIL |
| b03-first-review-r2.md | 29418 | 92061BB2E4FCB77C04D5199684999B7B4BE8BB7412BAF4E9B4FCA2C152283337 | FIRST_REVIEW_PASS |

## 2. 四项阻断闭合复核

### SR-B01：闭合

独立回 02/G_CURRENT :4266 index=473（G494）、:4286 index=475（G496）、:4317 index=478（G499）、:4326 index=479（G500）。

G500 第 2 段明确：可信社团作品且参与画师有证据时，在其作品视图显示；它是对 G494 参与者仅关联入口的局部后发覆盖，普通不带可信社团归属的多人合作继续按 G494。G499 第 2 段明确：可信社团归属不因个人主作者未知强行进入社团归属待核实。

候选 seq 473 plan(1) 已限“普通合作作品（不带可信社团归属证据的多人合作作品）”；plan 末保留社团例外并交 seq 479 单一验收。seq 475 plan(2) 同样限普通待核合作作品；末段对 (1)(2) 明确 G499 的待核集合边界并交 seq 479 验视图。普通合作的主作者归属、其他参与关联、待核不猜归属、单一作品身份与不重复落盘要求仍在。notes[2](4) 与同批互指一致。

位置：fill.json:588/602；rule-table.md:95/97；479 plan 位于 fill.json:630。未删普通合作原要求，未把例外扩成所有合作作品；02 原件哈希与 R1 登记一致。闭合。

### SR-B02：未真闭合，见 SR2-B01

550、551、568 的存储组织/主键路线已标 [选择]、补理由及替代，并明说不验存储拓扑或主键形态。567 的执行路线也标 [选择]；593 对 565 的冲突命名只验不覆盖、不丢图及编号/格式/内容等可观察结果。这些整改成立。

但 seq 565 plan(4) 仍要求失败或中断后不得出现中间态、不存在只完成一半的目录。把回退路线移入 [选择]，同时在编号断言保留同样的全有全无恢复门槛，不能关闭 R1 明确指出的“失败回退、不留半合并目录”越权。安全目标有原件依据，不等于所有安全策略必须具有该原子性。详见 SR2-B01。

逐行结果：

| seq | 标记/理由/替代 | 路线是否退出强制门槛 | 裁定 |
|---:|---|---|---|
| 550 | 均有 | 是；只验检索与绑定行为，不验存储拓扑 | 本项闭合 |
| 551 | 均有 | 是；复合主键形态不作通过条件 | 本项闭合 |
| 568 | 均有 | 是；不验独立存储拓扑 | 本项闭合 |
| 565 | 形式上均有 | 否；plan(4) 仍强制无中间态/无半完成目录 | 未闭合 |
| 567 | 均有 | 路线本身已退出；保留清单/哈希与路径安全目标 | 本项闭合 |
| 593 | 引用 565 已披露路线 | 本行只验不覆盖、不丢图及内容/路径结果 | 本行闭合，不能替 565 豁免 |

### SR-B03：旧等同声明已闭合；seq 555 整行仍有新阻断

seq 555 loc 明说旧“现有操作界面”具体形态缺件，不等同任何条目；plan(3)、ev、notes[8] 均保留缺件，也不宣称 seq 126 模态或 seq 119 侧栏已还原旧界面。新工程承载位置以登记的裁定一锚定 seq 505 候选确认＋seq 126 来源管理弹窗，未伪装为旧基线证据。

独立回 02/GM_F01:1 index=19（GM-170）、G_CURRENT:813 index=126（G133）、:4601 index=505（G526），三者职责仍分列。前轮“以邻近条目替代不可核旧基线”的根因已消除。

但 plan(1) 把裁定一“绑定入口仅两处”扩大为“绑定与解绑入口仅两处”。此为一审 R2-N01 所发现事实，本轮升级为 SR2-B02；因此不能给 seq 555 整行通过。

### SR-B04：闭合

逐行核 seq 465/472/500/501 的 ev，均改“引用未收口”，说明 B02 完成的是对照表两审，未取得功能及实机验收证据。notes[5] 对 1036/1091 同样改未收口，notes[6] 无残留的正向“已收口”声明。

独立读取 artifacts/B02/fill.json：seq 76、1036、1091 的 status 均为未实现；SCHEDULE.md:82—88 的 B02 七个 A 项仍全部未勾选。G_CURRENT:501 index=76（G82）要求正式接入、合规、实机验收，不能由对照表 PASS 代替；候选已如实区分。

“已收口”字面在两候选各 1 处，仅出现在“此前误写为已收口”的勘误历史，不是当前完成声明。闭合。

## 3. 阻断清单与必须整改

### SR2-B01：恢复路线仍被写成强制规则；同族漏项 seq 578

位置：

- seq 565：fill.json:1050 plan(4) 及末尾 [选择]；rule-table.md:161。
- seq 578：fill.json:1140 loc、:1141 plan(3)；rule-table.md:174。
- 工程依据：AGENTS.md §4.4；业务依据：02/GM_F02.json:1 index=1（GM-006）、index=14（GM-171）。

GM-006 原文：
“同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。”

当前 565 plan(4)：
“合并失败或中断后不得出现‘既不属于合并前也不属于合并后’的中间态……且不存在只完成一半的目录”。

其末尾虽说冲突算法/回退路线不作通过条件，却又把上述 (4) 当作所有路线必达的安全断言。一个中断后图片均可取得、内容无损、状态可追踪且可继续完成的分步合并方案，会仅因处在可恢复的部分合并目录状态被判失败。GM-006 没有排除这类安全方案。这里保留的是全有全无的恢复策略，不是“保留不同图片/编号/页码/格式”本身。替代方案还写会长期留双目录、失败态更难界定，不能证明它满足当前硬性 (4)。

本轮全文另发现同族漏项 seq 578。GM-171 原文：
“将整个1an图库迁移到新目录后，管理系统应安全更新图库关联路径并保留配置和画师数据。”

578 loc 加入“失败回退”，plan(3) 强制“迁移失败回退到旧路径，不留半迁移状态”，全行无 [选择]。安全更新/保留数据没有指定必须回旧路径的策略；用户已经搬走整个图库时，旧路径也未必仍可用。原件未规定的恢复方向不能无标记成为唯一通过条件。

必须整改：保留原件的安全、保图、编号/页码/格式、配置/画师数据要求；把原子完成、回退旧路径等具体恢复策略完整留在有理由/替代方案的 [选择] 中，移除未获原件指定的唯一恢复门槛，或提供已存在的明确权威依据。565 不能只换“不留半合并目录”的说法；578 同族问题须一并回到既有职责处理。不得改 02、不得新增补丁链。此报告不替实现者选定新恢复算法。

SR-B02 因此未真闭合；578 是前两轮均未指出的新阻断。

### SR2-B02：seq 555 把绑定位置裁决扩大为解绑排他限制

位置：fill.json:980 plan(1)；rule-table.md:151；对照 notes[13] 第 1 条及本行 ev 引录。

候选登记的裁定一原话是“绑定入口只出现在这两处”，而 plan(1) 强制“人工画师身份绑定与解绑的操作入口只出现在裁定一所列两处”。

02/GM_F01:1 index=19 的对象是“人工画师身份绑定”；G_CURRENT:813 index=126（G133）保留来源管理的添加/修改/标无效/删除，未说所有人工解绑只能在该模态或添加候选区；:393 index=58（G63）保留按既有人工绑定优先/解除规则操作，亦未写该排他位置。两条允许解除/删除，不能证明全系统解绑入口的唯一位置。

这不是只少写一个出处：plan 的“只”直接增加入口枚举的排除条件，会把原件未禁止的合法解绑承载判成不符。候选没有把这一额外取舍标 [选择]。即使暂按候选引录的裁定一完全可信理解，仍找不到“解绑也仅两处”的授权。

必须整改：绑定排他范围按裁定一原对象执行；解绑按其自身 02 正文验，不借该裁定增加位置唯一性。如确有工程组织取舍，应按 §4.4 披露，不得继续把“解绑仅两处”归为用户已裁定事实。缺件登记和已删除的旧等同声明应保留原有真实状态。

一审 R2-N01 的事实成立，非阻断分级不成立，本轮升级。

### SR2-B03：seq 58 把不得冒充扩大为处理入口之间不得到达

位置：fill.json:56 plan(5)；rule-table.md:19；对照 notes[13] 第 2 条及本行 ev 引录。

候选登记的裁定二允许冲突提醒和 A04 弱关联人工确认共用界面，要求语义分清、入口不得互相冒充，尤其不能拿 A03 注销归档入口冒充 A04。plan(5) 却在“可区分”之外加了：
“且从任一侧都不能到达对方的处理入口”。

独立回 02：

- G_CURRENT:393 index=58（G63）：只读冲突提醒，显示关联画师与证据，保留人工绑定优先/解除规则，不自动合并/拆分/改身份。
- GENERAL_LOCKED.json:71 index=18（G19/A04）：点击进入对应人工关联确认入口；不得把 A03 归档入口冒充 A04。
- 同文件:67 index=17（G17/A03）：注销归档待办进入其对应的统一处理入口。

这些正文约束的是正确对象、处理语义和副作用，不是任意两种处理入口之间的可达图。允许在共用界面明确区分两个对象/操作、由用户显式切换到合法的另一处理流程，与“不冒充”并不冲突；当前“从任一侧都不能到达”却会排除该方案。候选没有将其限为“本次入口不得错路由到另一类处理对象”，也没有 [选择] 的理由/替代披露。不能由“界面枚举与文案比对”自动缩掉文字中的强制不可达要求。

必须整改：将可观察判据落回语义可区分、触发项准确指向对应合法对象/流程、不得冒充、不得自动裁决；不得把跨界面可达性隔离当作裁定二已锁定的要求。如只想表达“本次点击不得错路由”，应准确写出该作用范围，避免以 一概不可达的条件验收。

此项是一审 R2 与前轮均未指出的判定范围扩张。

## 4. 用户裁定登记与 G4

### 4.1 可独立实测的逐字关系

从 notes[13] 提取三条被标为裁定原文的句子，逐字检查行内 ev，不 normalize、不替换空白：

| 裁定 | 实际落行 | 内部逐字结果 | 落行/执行范围裁定 |
|---|---|---|---|
| 一 | seq 555 ev，loc 指向 505/126 | 与 notes[13] 引录相同 | 承载位置正确；plan 对解绑扩张见 SR2-B02 |
| 二 | seq 58 ev | 与 notes[13] 引录相同 | 冲突/A04/A03 分工及 B08 移交登记在；不可达扩张见 SR2-B03 |
| 三 | seq 126、505 ev | 两行均与 notes[13] 引录相同 | 口径登记在相应行；不把 G04 自身解释为零网络规范 |

裁定一的两处施工锚定不等于旧界面证据；候选已作区分。裁定二的 58→1046、58→1045 都指 B08，目标身份与正文匹配。裁定三未改写 02 原文列，仍保持各行未实现。

### 4.2 G4 标注

实测 rules.jsonl、BATCH_PLAN.json 与 02/GENERAL_LOCKED.json:15 index=4：
seq 1032 = G04，归 B04；原文为“所有前台加载、下载、排列、检索最高优先；抓取资料后封面缓存与相似检索后台持续进行。”

notes[13] 对 G4=seq 1032/B04 的标注正确；并非 G-CAND-04（seq 4，B05）。但编号正确不能证明该条独立写了“所有界面操作不触发网络请求”。这项出处边界维持非阻断 SR2-N01，不因 G4 误作更广的业务推导。

### 4.3 未能独立核验的逐字性

本轮任务书没有给出这三条用户原话的独立逐字载体。DECISION_LEDGER.md §3 只登记 D019/D020，未载这三条。当前可直接比较的是 notes[13]↔行内 ev↔rule-table 的内部一致性，不能据此证明与用户原话逐字一致；一审已明示同一限制。

本报告不声称三条引录已被改写，也不把缺少对照载体等同于改写证据。可证范围和不可证范围分开登记为 SR2-N04。本轮三个阻断均由当前判定列相对原件/候选自身引录的超出范围直接成立，不靠推测用户原话。

## 5. 对一审 R2-N01—N06 逐条裁定

| 一审编号 | 独立裁定 | 本轮编号/理由 |
|---|---|---|
| R2-N01 | 事实成立；升级阻断 | SR2-B02。555 强制“解绑也仅两处”无 02 排他位置依据，不能由 G133 的合法删除能力推导唯一入口 |
| R2-N02 | 成立，维持非阻断 | SR2-N01。G04 编号无误但正文只讲前后台优先级；不得把其当零网络请求的独立原文依据。用户口径登记本身不在此被撤销 |
| R2-N03 | 仅集合表达不清成立；总数不判错 | SR2-N02。notes 11 项确涉及 12 个责任行；行内有 [选择] 字面的 12 行包含仅引用的 593、未包含由 notes 覆盖的 540。这两种统计集合不同，不应混称 |
| R2-N04 | 成立，维持非阻断 | SR2-N03。509 的 356/377 未入汇总；475 同一目标列并列 478/479。逐行登记仍能追到，notes 已指定 ev 为权威 |
| R2-N05 | 成立，维持非阻断并明确未核验 | SR2-N04。没有独立原话可比，不能签“已证明逐字未改写”；内部一致性实测通过 |
| R2-N06 | 成立，维持只登记 | SR2-N05。旧选择理由、576 错误辅助引用、558 条件简写和 B03-R1 接收登记问题仍在；无事实支持把它们写成已整改或已验收 |

不采信一审 R2“所有新增可观察判据均可由原件推出”的总判断；565、555、58 的具体反例已分别列出。原文逐字/定位真实不自动使判定附加条件获得效力。

## 6. 非阻断清单（只登记，不要求本轮整改）

1. SR2-N01：G4 出处范围，见 §4.2，对应 R2-N02。
2. SR2-N02：[选择] 项数与字面标记集合的展示口径，见 §5，对应 R2-N03。11 个选择项/12 个责任行本身可成立；593 是依赖引用。
3. SR2-N03：notes[6] 与逐行 ev 汇总不齐、并列目标的表达不统一，见 §5，对应 R2-N04。以逐行 ev 为准，不把机械扫描漏识别当作目标不存在。
4. SR2-N04：三条裁定的用户原话外部逐字对照不可核，见 §4.3，对应 R2-N05。只确认内部逐字及落行；未观察到引录被改写的证据。
5. SR2-N05：历史只登记项继续存在，对应 R2-N06，并延续 R1 的适用边界：539/540、560、591、592 理由不够显式；551/568 等跨批格式与 467/470/497/508 的保留性引用登记未全统一；576→740 只能证明断网占位，不能证明缓存淘汰，删除义务应验源 GM-142；558 的点击性必须按 seq 121 原文“相应已有 F13 待办可深链”条件，不执行成无条件入口；B03-R1 seq 88 仍未在本候选登记接收记录且未勾选，本轮不替其运行验收。上述均不以本轮 PASS/FAIL 改写原处理边界。
6. SR2-N06：任务书及一审 R2 的“128 组/237 个目标”少计 1 个目标出现；完整展开应为 238，少计的是 475 并列列出的第二目标 479。属于统计缺陷，实际登记存在且批次正确，不作为原文/证据造假阻断。

## 7. 独立全量复跑

### 7.1 逐字、状态与定位

另以 Node 内存脚本从 02 直接读对应数组 index，独立于导出器/项目校验器进行以下比对。未写脚本文件，未恢复 S6/S6b 或新增中文散文校验层。

| 检查 | 方法 | 实测 |
|---|---|---|
| 02 记录→账本 record | deepStrictEqual，全字段含 null | 196/196 |
| 02 记录→账本 text | 按原字段顺序重建正文；id 为独立列、null 不生成正文；不 trim、不 normalize | 196/196 |
| 表格原文列 | 仅还原 Markdown 转义和 br 换行，与上述 text 比较 | 196/196 |
| 表格与 fill | id/file/index 及 loc/plan/ev/status 对齐 | 196/196 |
| 批次集合 | fill 键集=计划 B03 分配，顺序和条数一致 | 196，缺/多均 0 |
| 主证据定位 | 每行首个文件:行/index 回 02；被引行含 id，GM list 下标=index-1 | 196/196 |
| 状态 | 当前逐行统计 | 未实现 196；其余 0；不涉及 0，无新增不涉及 |
| 尾注 | 14 条 notes 与表尾逐字比对 | 14/14 |
| 构成 | 按 02 文件统计 | G_CURRENT 121、GM_F01 28、GM_F02 29、UI 18 |
| 零代码 | 存在性/配置读取 | src/tests/node_modules 均不存在；package.json 仅 name/version/private/type |

196 条已全文阅读正文、loc、plan、ev，表内重复内容则以全量逐字一致验证；末附逐条定位记录。证据主定位 196/196 仅证明“找得到”，不豁免 576 等辅助引用的语义错误。

G557 全失效清单 13 个 ID 与本批交集 0；部分有效仅命中 G-CAND-126（119/1004），500px 侧栏保留、已取消主导航不恢复。487/481、489/484、174/144 及 167 对 G171 的后发处理已核；本轮重点的 479/473、478/475 亦核，见 §2。

### 7.2 三条指定命令

已先读三个校验器确认仅只读，再独立执行，均 exit 0：

- node tools/verify-batch-plan.mjs → PASS V1–V7，1120 条、13 批。
- node tools/verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条），S1—S5 全 PASS。
- node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03，T1—T7 全 PASS，未实现 196。

这些结构检查不会发现本轮三个语义阻断，不以 PASS 掩盖其边界。未运行无授权的产品、UI、网络或文件迁移测试。

### 7.3 跨批登记全量计数与核对

完整读取每行 ev 的三列登记，人工确认并列目标和区间后在内存展开：

- 128 个登记组，55 个源行。
- 238 个目标出现，106 个不同目标 seq。
- 全部目标在 BATCH_PLAN.json 存在，声明批次错误 0。
- 展开分布：B04 130、B05 52、B08 26、B12 9、B06 7、B03 7、B02 4、B10 3，共 238。
- B03 的 7 个出现：473→479；475→478/479；555→505/126；587→585/586。将 475 的并列第二目标漏掉恰得 237，不应据此认定实际移交少一条。

本次统计是只读审核的证据，不是新增持久校验逻辑，也不宣称 S1—S5 覆盖了 B 块完整性。

### 7.4 跨批语义抽验（26 条，均直接读目标 02 正文）

下表“成立”仅指引用用途与目标正文相容，不表示目标功能已实现/已收口。源正文已在全文范围读过。

| 源→目标 | 目标 02 文件/index | 批 | 实际核验 |
|---|---|---|---|
| 45→696 | GM_F07 #7 GM-114 | B05 | 单张原图资源管理器定位保留，成立 |
| 56→14 | G_CURRENT #14 G18 | B05 | 单图收藏否定范围，成立 |
| 58→1046 | GENERAL_LOCKED #18 G19/A04 | B08 | 弱关联确认及不得冒充，成立；不支持 SR2-B03 的不可达扩张 |
| 58→1045 | GENERAL_LOCKED #17 G17/A03 | B08 | 注销归档待办与 A04 分工，成立 |
| 66→952 | FS_CURRENT_EFFECTIVE #3 FS004 | B12 | 旧查找/入库能力引用，成立；只读增量由源 G72 承载 |
| 72→951 | FS_CURRENT_EFFECTIVE #2 FS003 | B12 | 筛选能力关联，证伪细则由源 G78 承载，成立 |
| 120→629 | GM_F04 #16 GM-223 | B04 | 真实重扫状态直显，成立 |
| 121→653 | GM_F05 #14 GM-071 | B05 | 筛选回顶的作用域隔离，成立 |
| 122→660 | GM_F05 #21 GM-137 | B05 | 列表既有排序保持，成立 |
| 123→744 | GM_F09 #5 GM-211 | B06 | 虚拟滚动视觉位置保持，成立 |
| 129→1105 | S_CURRENT #16 S12 | B10 | 取消容器不取消安全退出，成立 |
| 145→855 | PF_CURRENT #27 PF-027 | B12 | 提醒延期与账号探活分开，成立 |
| 145→856 | PF_CURRENT #28 PF-028 | B12 | 提醒延期周期与账号探活对象分开，成立 |
| 166→1054 | GENERAL_LOCKED #26 G30 | B08 | 同对象同类型主待办归并，成立 |
| 465→76 | G_CURRENT #76 G82 | B02 | 正式接入/实机验收门槛，成立；状态仍未实现 |
| 478→1052 | GENERAL_LOCKED #24 G28 | B08 | 既有通知分区，入口具体位置由源 G499 承载，成立 |
| 509→356 | G_CURRENT #356 G370 | B04 | S04 搜索空态不得外推到 F17，成立 |
| 509→377 | G_CURRENT #377 G394 | B04 | S04 匹配数量禁显作用域，成立 |
| 513→640 | GM_F05 #1 GM-016 | B05 | 新画师默认勾选，成立 |
| 513→649 | GM_F05 #10 GM-047 | B05 | 既有勾选跨重启保持，成立 |
| 513→654 | GM_F05 #15 GM-081 | B05 | 用户手动变更勾选回顶，不由入库回执触发，成立 |
| 513→669 | GM_F05 #30 GM-224 | B05 | 名称搜索仅筛画师列表，成立 |
| 553→755 | GM_F10 #5 GM-092 | B05 | 补扫旧作品不因原 DPY 边界漏掉，成立 |
| 576→740 | GM_F09 #1 GM-120 | B06 | 真实存在且批次正确，但只讲断网占位，不证明淘汰；维持只登记 |
| 587→796 | GM_F12 #2 GM-264 | B06 | 缺失只标记/手动补回，不擅自下载，成立 |
| 505→405 | G_CURRENT #405 G422 | B04 | 后发全局新增动画 150ms Ease-out，成立 |

26 条中 25 条用途相容；576→740 为既有错误辅助说明，源 GM-142 自有删除义务，维持 SR2-N05。该抽验覆盖 7 个他批（B02/B04/B05/B06/B08/B10/B12），超过任务要求不少于 15 条；另已核同批的 473/475/555 互指。

### 7.5 证据行号抽验明细

虽然已全量核 196 个主定位，另列重点可复核点：

| seq | ID | 02 主定位 | fill plan 行 | 表行 |
|---:|---|---|---:|---:|
| 58 | G-CAND-63 | G_CURRENT:393 index=58 | 56 | 19 |
| 126 | G-CAND-133 | G_CURRENT:813 index=126 | 133 | 30 |
| 473 | G-CAND-494 | G_CURRENT:4266 index=473 | 588 | 95 |
| 475 | G-CAND-496 | G_CURRENT:4286 index=475 | 602 | 97 |
| 478 | G-CAND-499 | G_CURRENT:4317 index=478 | 623 | 100 |
| 479 | G-CAND-500 | G_CURRENT:4326 index=479 | 630 | 101 |
| 505 | G-CAND-526 | G_CURRENT:4601 index=505 | 791 | 124 |
| 550 | GM-090 | GM_F01:1 index=14/list[13] | 945 | 146 |
| 551 | GM-130 | GM_F01:1 index=15/list[14] | 952 | 147 |
| 555 | GM-170 | GM_F01:1 index=19/list[18] | 980 | 151 |
| 565 | GM-006 | GM_F02:1 index=1/list[0] | 1050 | 161 |
| 567 | GM-008 | GM_F02:1 index=3/list[2] | 1064 | 163 |
| 568 | GM-014 | GM_F02:1 index=4/list[3] | 1071 | 164 |
| 578 | GM-171 | GM_F02:1 index=14/list[13] | 1141 | 174 |
| 593 | GM-293 | GM_F02:1 index=29/list[28] | 1246 | 189 |

## 8. 底稿一致性与审核限制

以下哈希独立实测，均与二审 R1/一审 R2 所绑定相同。尤其 02 未被本轮整改改写，账本、归批和排期未被改成有利于候选的值。

| 文件 | 字节 | SHA256 |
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
| artifacts/B02/fill.json | 128429 | C076DB9F50155F2FA7786C24FF9FB23618429D04CF5DE0D9EB9200B13C0A862B |

限制：

- 本轮没有 R1 候选的独立原始字节，未做 R1→R2 字节 diff，不用行号不变或报告自述证明“只动过指定行”。本轮对当前完整候选直接审核，已发现 578 的既存同族漏项。
- 裁定用户原话外部逐字性未核，见 SR2-N04；不能把内部副本互证当独立原话证据。
- 尚无产品代码，所有 plan 均为未来验收设计。本轮未做功能/性能/恢复/真实 UI 或平台账号运行验收；这不另生阻断，也不能由结构 PASS 宣称运行通过。
- B03 四个 A 项和 B03-R1 seq 88 仍全未勾选；本轮只审对照表，不替本批功能收口。
- 他批只核所引正文、实际归批与必要状态，未审核其全部实现或替其运行验收。

## 9. 全文审核覆盖附录

以下逐条已读当前 02 正文和 fill 判定；原文/主定位全量核通过。此表是覆盖记录，不是将每行判定签成 PASS；阻断/非阻断仍按正文。G_CURRENT、GM_F01、GM_F02、UI_CHOICES 均是 02 下同名原件。GM :1 必须结合 index。

| seq | ID | 02 文件 | 行 | index | 本轮关联 |
|---:|---|---|---:|---:|---|
| 3 | G-CAND-03 | G_CURRENT_EFFECTIVE_CLEAN.json | 21 | 3 | 全文已读 |
| 10 | G-CAND-14 | G_CURRENT_EFFECTIVE_CLEAN.json | 105 | 10 | 全文已读 |
| 11 | G-CAND-15 | G_CURRENT_EFFECTIVE_CLEAN.json | 111 | 11 | 全文已读 |
| 12 | G-CAND-16 | G_CURRENT_EFFECTIVE_CLEAN.json | 117 | 12 | 全文已读 |
| 26 | G-CAND-31 | G_CURRENT_EFFECTIVE_CLEAN.json | 201 | 26 | 全文已读 |
| 45 | G-CAND-50 | G_CURRENT_EFFECTIVE_CLEAN.json | 315 | 45 | 全文已读 |
| 56 | G-CAND-61 | G_CURRENT_EFFECTIVE_CLEAN.json | 381 | 56 | 全文已读 |
| 58 | G-CAND-63 | G_CURRENT_EFFECTIVE_CLEAN.json | 393 | 58 | SR2-B03 |
| 63 | G-CAND-69 | G_CURRENT_EFFECTIVE_CLEAN.json | 423 | 63 | 全文已读 |
| 66 | G-CAND-72 | G_CURRENT_EFFECTIVE_CLEAN.json | 441 | 66 | 全文已读 |
| 67 | G-CAND-73 | G_CURRENT_EFFECTIVE_CLEAN.json | 447 | 67 | 全文已读 |
| 72 | G-CAND-78 | G_CURRENT_EFFECTIVE_CLEAN.json | 477 | 72 | 全文已读 |
| 74 | G-CAND-80 | G_CURRENT_EFFECTIVE_CLEAN.json | 489 | 74 | 全文已读 |
| 119 | G-CAND-126 | G_CURRENT_EFFECTIVE_CLEAN.json | 770 | 119 | 全文已读 |
| 120 | G-CAND-127 | G_CURRENT_EFFECTIVE_CLEAN.json | 777 | 120 | 全文已读 |
| 121 | G-CAND-128 | G_CURRENT_EFFECTIVE_CLEAN.json | 783 | 121 | 全文已读 |
| 122 | G-CAND-129 | G_CURRENT_EFFECTIVE_CLEAN.json | 789 | 122 | 全文已读 |
| 123 | G-CAND-130 | G_CURRENT_EFFECTIVE_CLEAN.json | 795 | 123 | 全文已读 |
| 126 | G-CAND-133 | G_CURRENT_EFFECTIVE_CLEAN.json | 813 | 126 | 裁定三 / SR2-N01 |
| 127 | G-CAND-134 | G_CURRENT_EFFECTIVE_CLEAN.json | 819 | 127 | 全文已读 |
| 129 | G-CAND-136 | G_CURRENT_EFFECTIVE_CLEAN.json | 831 | 129 | 全文已读 |
| 143 | G-CAND-150 | G_CURRENT_EFFECTIVE_CLEAN.json | 948 | 143 | 全文已读 |
| 144 | G-CAND-151 | G_CURRENT_EFFECTIVE_CLEAN.json | 954 | 144 | 全文已读 |
| 145 | G-CAND-152 | G_CURRENT_EFFECTIVE_CLEAN.json | 960 | 145 | 全文已读 |
| 146 | G-CAND-153 | G_CURRENT_EFFECTIVE_CLEAN.json | 966 | 146 | 全文已读 |
| 147 | G-CAND-154 | G_CURRENT_EFFECTIVE_CLEAN.json | 977 | 147 | 全文已读 |
| 148 | G-CAND-155 | G_CURRENT_EFFECTIVE_CLEAN.json | 983 | 148 | 全文已读 |
| 149 | G-CAND-156 | G_CURRENT_EFFECTIVE_CLEAN.json | 989 | 149 | 全文已读 |
| 150 | G-CAND-157 | G_CURRENT_EFFECTIVE_CLEAN.json | 995 | 150 | 全文已读 |
| 151 | G-CAND-158 | G_CURRENT_EFFECTIVE_CLEAN.json | 1001 | 151 | 全文已读 |
| 152 | G-CAND-159 | G_CURRENT_EFFECTIVE_CLEAN.json | 1007 | 152 | 全文已读 |
| 153 | G-CAND-160 | G_CURRENT_EFFECTIVE_CLEAN.json | 1013 | 153 | 全文已读 |
| 154 | G-CAND-161 | G_CURRENT_EFFECTIVE_CLEAN.json | 1019 | 154 | 全文已读 |
| 155 | G-CAND-162 | G_CURRENT_EFFECTIVE_CLEAN.json | 1025 | 155 | 全文已读 |
| 156 | G-CAND-163 | G_CURRENT_EFFECTIVE_CLEAN.json | 1031 | 156 | 全文已读 |
| 157 | G-CAND-164 | G_CURRENT_EFFECTIVE_CLEAN.json | 1037 | 157 | 全文已读 |
| 158 | G-CAND-165 | G_CURRENT_EFFECTIVE_CLEAN.json | 1043 | 158 | 全文已读 |
| 159 | G-CAND-166 | G_CURRENT_EFFECTIVE_CLEAN.json | 1049 | 159 | 全文已读 |
| 160 | G-CAND-167 | G_CURRENT_EFFECTIVE_CLEAN.json | 1055 | 160 | 全文已读 |
| 161 | G-CAND-168 | G_CURRENT_EFFECTIVE_CLEAN.json | 1061 | 161 | 全文已读 |
| 162 | G-CAND-169 | G_CURRENT_EFFECTIVE_CLEAN.json | 1067 | 162 | 全文已读 |
| 163 | G-CAND-170 | G_CURRENT_EFFECTIVE_CLEAN.json | 1073 | 163 | 全文已读 |
| 164 | G-CAND-172 | G_CURRENT_EFFECTIVE_CLEAN.json | 1079 | 164 | 全文已读 |
| 165 | G-CAND-173 | G_CURRENT_EFFECTIVE_CLEAN.json | 1085 | 165 | 全文已读 |
| 166 | G-CAND-174 | G_CURRENT_EFFECTIVE_CLEAN.json | 1091 | 166 | 全文已读 |
| 167 | G-CAND-175 | G_CURRENT_EFFECTIVE_CLEAN.json | 1097 | 167 | 全文已读 |
| 168 | G-CAND-176 | G_CURRENT_EFFECTIVE_CLEAN.json | 1103 | 168 | 全文已读 |
| 169 | G-CAND-177 | G_CURRENT_EFFECTIVE_CLEAN.json | 1109 | 169 | 全文已读 |
| 170 | G-CAND-178 | G_CURRENT_EFFECTIVE_CLEAN.json | 1115 | 170 | 全文已读 |
| 171 | G-CAND-179 | G_CURRENT_EFFECTIVE_CLEAN.json | 1121 | 171 | 全文已读 |
| 172 | G-CAND-180 | G_CURRENT_EFFECTIVE_CLEAN.json | 1127 | 172 | 全文已读 |
| 173 | G-CAND-181 | G_CURRENT_EFFECTIVE_CLEAN.json | 1133 | 173 | 全文已读 |
| 174 | G-CAND-182 | G_CURRENT_EFFECTIVE_CLEAN.json | 1139 | 174 | 全文已读 |
| 175 | G-CAND-183 | G_CURRENT_EFFECTIVE_CLEAN.json | 1145 | 175 | 全文已读 |
| 176 | G-CAND-184 | G_CURRENT_EFFECTIVE_CLEAN.json | 1151 | 176 | 全文已读 |
| 177 | G-CAND-185 | G_CURRENT_EFFECTIVE_CLEAN.json | 1157 | 177 | 全文已读 |
| 178 | G-CAND-186 | G_CURRENT_EFFECTIVE_CLEAN.json | 1163 | 178 | 全文已读 |
| 179 | G-CAND-187 | G_CURRENT_EFFECTIVE_CLEAN.json | 1169 | 179 | 全文已读 |
| 180 | G-CAND-188 | G_CURRENT_EFFECTIVE_CLEAN.json | 1175 | 180 | 全文已读 |
| 181 | G-CAND-189 | G_CURRENT_EFFECTIVE_CLEAN.json | 1181 | 181 | 全文已读 |
| 182 | G-CAND-190 | G_CURRENT_EFFECTIVE_CLEAN.json | 1187 | 182 | 全文已读 |
| 183 | G-CAND-191 | G_CURRENT_EFFECTIVE_CLEAN.json | 1193 | 183 | 全文已读 |
| 184 | G-CAND-192 | G_CURRENT_EFFECTIVE_CLEAN.json | 1199 | 184 | 全文已读 |
| 185 | G-CAND-193 | G_CURRENT_EFFECTIVE_CLEAN.json | 1205 | 185 | 全文已读 |
| 186 | G-CAND-194 | G_CURRENT_EFFECTIVE_CLEAN.json | 1211 | 186 | 全文已读 |
| 187 | G-CAND-195 | G_CURRENT_EFFECTIVE_CLEAN.json | 1217 | 187 | 全文已读 |
| 188 | G-CAND-196 | G_CURRENT_EFFECTIVE_CLEAN.json | 1223 | 188 | 全文已读 |
| 189 | G-CAND-197 | G_CURRENT_EFFECTIVE_CLEAN.json | 1229 | 189 | 全文已读 |
| 190 | G-CAND-198 | G_CURRENT_EFFECTIVE_CLEAN.json | 1235 | 190 | 全文已读 |
| 191 | G-CAND-199 | G_CURRENT_EFFECTIVE_CLEAN.json | 1241 | 191 | 全文已读 |
| 192 | G-CAND-200 | G_CURRENT_EFFECTIVE_CLEAN.json | 1247 | 192 | 全文已读 |
| 193 | G-CAND-201 | G_CURRENT_EFFECTIVE_CLEAN.json | 1253 | 193 | 全文已读 |
| 194 | G-CAND-202 | G_CURRENT_EFFECTIVE_CLEAN.json | 1259 | 194 | 全文已读 |
| 195 | G-CAND-203 | G_CURRENT_EFFECTIVE_CLEAN.json | 1265 | 195 | 全文已读 |
| 196 | G-CAND-204 | G_CURRENT_EFFECTIVE_CLEAN.json | 1271 | 196 | 全文已读 |
| 465 | G-CAND-486 | G_CURRENT_EFFECTIVE_CLEAN.json | 4184 | 465 | SR-B04 闭合 |
| 466 | G-CAND-487 | G_CURRENT_EFFECTIVE_CLEAN.json | 4195 | 466 | 全文已读 |
| 467 | G-CAND-488 | G_CURRENT_EFFECTIVE_CLEAN.json | 4205 | 467 | SR2-N05（只登记） |
| 468 | G-CAND-489 | G_CURRENT_EFFECTIVE_CLEAN.json | 4215 | 468 | 全文已读 |
| 469 | G-CAND-490 | G_CURRENT_EFFECTIVE_CLEAN.json | 4225 | 469 | 全文已读 |
| 470 | G-CAND-491 | G_CURRENT_EFFECTIVE_CLEAN.json | 4235 | 470 | SR2-N05（只登记） |
| 471 | G-CAND-492 | G_CURRENT_EFFECTIVE_CLEAN.json | 4245 | 471 | 全文已读 |
| 472 | G-CAND-493 | G_CURRENT_EFFECTIVE_CLEAN.json | 4256 | 472 | SR-B04 闭合 |
| 473 | G-CAND-494 | G_CURRENT_EFFECTIVE_CLEAN.json | 4266 | 473 | SR-B01 闭合 |
| 474 | G-CAND-495 | G_CURRENT_EFFECTIVE_CLEAN.json | 4276 | 474 | 全文已读 |
| 475 | G-CAND-496 | G_CURRENT_EFFECTIVE_CLEAN.json | 4286 | 475 | SR-B01 闭合 |
| 476 | G-CAND-497 | G_CURRENT_EFFECTIVE_CLEAN.json | 4296 | 476 | 全文已读 |
| 477 | G-CAND-498 | G_CURRENT_EFFECTIVE_CLEAN.json | 4306 | 477 | 全文已读 |
| 478 | G-CAND-499 | G_CURRENT_EFFECTIVE_CLEAN.json | 4317 | 478 | SR-B01 闭合 |
| 479 | G-CAND-500 | G_CURRENT_EFFECTIVE_CLEAN.json | 4326 | 479 | SR-B01 闭合 |
| 480 | G-CAND-501 | G_CURRENT_EFFECTIVE_CLEAN.json | 4336 | 480 | 全文已读 |
| 481 | G-CAND-502 | G_CURRENT_EFFECTIVE_CLEAN.json | 4346 | 481 | 全文已读 |
| 482 | G-CAND-503 | G_CURRENT_EFFECTIVE_CLEAN.json | 4356 | 482 | 全文已读 |
| 483 | G-CAND-504 | G_CURRENT_EFFECTIVE_CLEAN.json | 4366 | 483 | 全文已读 |
| 484 | G-CAND-505 | G_CURRENT_EFFECTIVE_CLEAN.json | 4376 | 484 | 全文已读 |
| 485 | G-CAND-506 | G_CURRENT_EFFECTIVE_CLEAN.json | 4386 | 485 | 全文已读 |
| 486 | G-CAND-507 | G_CURRENT_EFFECTIVE_CLEAN.json | 4396 | 486 | 全文已读 |
| 487 | G-CAND-508 | G_CURRENT_EFFECTIVE_CLEAN.json | 4406 | 487 | 全文已读 |
| 488 | G-CAND-509 | G_CURRENT_EFFECTIVE_CLEAN.json | 4416 | 488 | 全文已读 |
| 489 | G-CAND-510 | G_CURRENT_EFFECTIVE_CLEAN.json | 4426 | 489 | 全文已读 |
| 490 | G-CAND-511 | G_CURRENT_EFFECTIVE_CLEAN.json | 4436 | 490 | 全文已读 |
| 491 | G-CAND-512 | G_CURRENT_EFFECTIVE_CLEAN.json | 4446 | 491 | 全文已读 |
| 492 | G-CAND-513 | G_CURRENT_EFFECTIVE_CLEAN.json | 4457 | 492 | 全文已读 |
| 493 | G-CAND-514 | G_CURRENT_EFFECTIVE_CLEAN.json | 4468 | 493 | 全文已读 |
| 494 | G-CAND-515 | G_CURRENT_EFFECTIVE_CLEAN.json | 4479 | 494 | 全文已读 |
| 495 | G-CAND-516 | G_CURRENT_EFFECTIVE_CLEAN.json | 4489 | 495 | 全文已读 |
| 496 | G-CAND-517 | G_CURRENT_EFFECTIVE_CLEAN.json | 4500 | 496 | 全文已读 |
| 497 | G-CAND-518 | G_CURRENT_EFFECTIVE_CLEAN.json | 4511 | 497 | SR2-N05（只登记） |
| 498 | G-CAND-519 | G_CURRENT_EFFECTIVE_CLEAN.json | 4522 | 498 | 全文已读 |
| 499 | G-CAND-520 | G_CURRENT_EFFECTIVE_CLEAN.json | 4533 | 499 | 全文已读 |
| 500 | G-CAND-521 | G_CURRENT_EFFECTIVE_CLEAN.json | 4544 | 500 | SR-B04 闭合 |
| 501 | G-CAND-522 | G_CURRENT_EFFECTIVE_CLEAN.json | 4555 | 501 | SR-B04 闭合 |
| 505 | G-CAND-526 | G_CURRENT_EFFECTIVE_CLEAN.json | 4601 | 505 | 裁定一、三 / SR2-N01 |
| 506 | G-CAND-527 | G_CURRENT_EFFECTIVE_CLEAN.json | 4613 | 506 | 全文已读 |
| 507 | G-CAND-528 | G_CURRENT_EFFECTIVE_CLEAN.json | 4625 | 507 | 全文已读 |
| 508 | G-CAND-529 | G_CURRENT_EFFECTIVE_CLEAN.json | 4637 | 508 | SR2-N05（只登记） |
| 509 | G-CAND-530 | G_CURRENT_EFFECTIVE_CLEAN.json | 4649 | 509 | 全文已读 |
| 510 | G-CAND-531 | G_CURRENT_EFFECTIVE_CLEAN.json | 4661 | 510 | 全文已读 |
| 511 | G-CAND-532 | G_CURRENT_EFFECTIVE_CLEAN.json | 4672 | 511 | 全文已读 |
| 512 | G-CAND-533 | G_CURRENT_EFFECTIVE_CLEAN.json | 4684 | 512 | 全文已读 |
| 513 | G-CAND-534 | G_CURRENT_EFFECTIVE_CLEAN.json | 4696 | 513 | 全文已读 |
| 537 | GM-001 | GM_F01.json | 1 | 1 | 全文已读 |
| 538 | GM-002 | GM_F01.json | 1 | 2 | 全文已读 |
| 539 | GM-003 | GM_F01.json | 1 | 3 | SR2-N05（只登记） |
| 540 | GM-004 | GM_F01.json | 1 | 4 | SR2-N05（只登记） |
| 541 | GM-005 | GM_F01.json | 1 | 5 | 全文已读 |
| 542 | GM-009 | GM_F01.json | 1 | 6 | 全文已读 |
| 543 | GM-010 | GM_F01.json | 1 | 7 | 全文已读 |
| 544 | GM-011 | GM_F01.json | 1 | 8 | 全文已读 |
| 545 | GM-027 | GM_F01.json | 1 | 9 | 全文已读 |
| 546 | GM-065 | GM_F01.json | 1 | 10 | 全文已读 |
| 547 | GM-073 | GM_F01.json | 1 | 11 | 全文已读 |
| 548 | GM-074 | GM_F01.json | 1 | 12 | 全文已读 |
| 549 | GM-075 | GM_F01.json | 1 | 13 | 全文已读 |
| 550 | GM-090 | GM_F01.json | 1 | 14 | 全文已读 |
| 551 | GM-130 | GM_F01.json | 1 | 15 | SR2-N05（只登记） |
| 552 | GM-131 | GM_F01.json | 1 | 16 | 全文已读 |
| 553 | GM-132 | GM_F01.json | 1 | 17 | 全文已读 |
| 554 | GM-168 | GM_F01.json | 1 | 18 | 全文已读 |
| 555 | GM-170 | GM_F01.json | 1 | 19 | SR2-B02 |
| 556 | GM-213 | GM_F01.json | 1 | 20 | 全文已读 |
| 557 | GM-236 | GM_F01.json | 1 | 21 | 全文已读 |
| 558 | GM-237 | GM_F01.json | 1 | 22 | SR2-N05（只登记） |
| 559 | GM-238 | GM_F01.json | 1 | 23 | 全文已读 |
| 560 | GM-239 | GM_F01.json | 1 | 24 | SR2-N05（只登记） |
| 561 | GM-240 | GM_F01.json | 1 | 25 | 全文已读 |
| 562 | GM-243 | GM_F01.json | 1 | 26 | 全文已读 |
| 563 | GM-294 | GM_F01.json | 1 | 27 | 全文已读 |
| 564 | GM-295 | GM_F01.json | 1 | 28 | 全文已读 |
| 565 | GM-006 | GM_F02.json | 1 | 1 | SR2-B01 |
| 566 | GM-007 | GM_F02.json | 1 | 2 | 全文已读 |
| 567 | GM-008 | GM_F02.json | 1 | 3 | 全文已读 |
| 568 | GM-014 | GM_F02.json | 1 | 4 | SR2-N05（只登记） |
| 569 | GM-025 | GM_F02.json | 1 | 5 | 全文已读 |
| 570 | GM-061 | GM_F02.json | 1 | 6 | 全文已读 |
| 571 | GM-062 | GM_F02.json | 1 | 7 | 全文已读 |
| 572 | GM-063 | GM_F02.json | 1 | 8 | 全文已读 |
| 573 | GM-064 | GM_F02.json | 1 | 9 | 全文已读 |
| 574 | GM-079 | GM_F02.json | 1 | 10 | 全文已读 |
| 575 | GM-080 | GM_F02.json | 1 | 11 | 全文已读 |
| 576 | GM-142 | GM_F02.json | 1 | 12 | SR2-N05（只登记） |
| 577 | GM-143 | GM_F02.json | 1 | 13 | 全文已读 |
| 578 | GM-171 | GM_F02.json | 1 | 14 | SR2-B01 |
| 579 | GM-172 | GM_F02.json | 1 | 15 | 全文已读 |
| 580 | GM-173 | GM_F02.json | 1 | 16 | 全文已读 |
| 581 | GM-175 | GM_F02.json | 1 | 17 | 全文已读 |
| 582 | GM-226 | GM_F02.json | 1 | 18 | 全文已读 |
| 583 | GM-227 | GM_F02.json | 1 | 19 | 全文已读 |
| 584 | GM-228 | GM_F02.json | 1 | 20 | 全文已读 |
| 585 | GM-251 | GM_F02.json | 1 | 21 | 全文已读 |
| 586 | GM-252 | GM_F02.json | 1 | 22 | 全文已读 |
| 587 | GM-272 | GM_F02.json | 1 | 23 | 全文已读 |
| 588 | GM-288 | GM_F02.json | 1 | 24 | 全文已读 |
| 589 | GM-289 | GM_F02.json | 1 | 25 | 全文已读 |
| 590 | GM-290 | GM_F02.json | 1 | 26 | 全文已读 |
| 591 | GM-291 | GM_F02.json | 1 | 27 | SR2-N05（只登记） |
| 592 | GM-292 | GM_F02.json | 1 | 28 | SR2-N05（只登记） |
| 593 | GM-293 | GM_F02.json | 1 | 29 | 全文已读 |
| 1004 | G-CAND-126 | UI_CHOICES_EFFECTIVE.json | 83 | 14 | 全文已读 |
| 1005 | G-CAND-127 | UI_CHOICES_EFFECTIVE.json | 89 | 15 | 全文已读 |
| 1006 | G-CAND-128 | UI_CHOICES_EFFECTIVE.json | 95 | 16 | 全文已读 |
| 1007 | G-CAND-129 | UI_CHOICES_EFFECTIVE.json | 101 | 17 | 全文已读 |
| 1008 | G-CAND-130 | UI_CHOICES_EFFECTIVE.json | 107 | 18 | 全文已读 |
| 1009 | F17-UI04-SOURCE-UI01 | UI_CHOICES_EFFECTIVE.json | 113 | 19 | 全文已读 |
| 1010 | F17-UI04-CLOSE-01 | UI_CHOICES_EFFECTIVE.json | 119 | 20 | 全文已读 |
| 1013 | F17-UI01-MAINNAV-CANCEL | UI_CHOICES_EFFECTIVE.json | 137 | 23 | 全文已读 |
| 1019 | F17-UI04-ACCOUNT-COLOR-V01 | UI_CHOICES_EFFECTIVE.json | 177 | 29 | 全文已读 |
| 1020 | F17-UI04-ACCOUNT-COLOR-V02 | UI_CHOICES_EFFECTIVE.json | 184 | 30 | 全文已读 |
| 1021 | F17-UI04-ACCOUNT-COLOR-V03 | UI_CHOICES_EFFECTIVE.json | 191 | 31 | 全文已读 |
| 1022 | F17-UI04-ACCOUNT-COLOR-V04 | UI_CHOICES_EFFECTIVE.json | 198 | 32 | 全文已读 |
| 1023 | F17-UI04-ACCOUNT-COLOR-V05 | UI_CHOICES_EFFECTIVE.json | 205 | 33 | 全文已读 |
| 1024 | F17-UI04-ACCOUNT-COLOR-V06 | UI_CHOICES_EFFECTIVE.json | 212 | 34 | 全文已读 |
| 1025 | F17-UI04-ACCOUNT-COLOR-V07 | UI_CHOICES_EFFECTIVE.json | 219 | 35 | 全文已读 |
| 1026 | F17-UI04-ACCOUNT-COLOR-V09 | UI_CHOICES_EFFECTIVE.json | 226 | 36 | 全文已读 |
| 1027 | F17-UI04-ACCOUNT-COLOR-V10 | UI_CHOICES_EFFECTIVE.json | 233 | 37 | 全文已读 |
| 1028 | F17-UI04-ACCOUNT-COLOR-V11 | UI_CHOICES_EFFECTIVE.json | 240 | 38 | 全文已读 |

## 10. 最终交付判定

- 候选是否一致：是。两候选实测字节数、SHA256 与任务书及一审 R2 绑定一致；本轮开始、正文核验后及写报告前复核未变。
- 证据是否完整：本轮全文审核、196 条逐字/状态/主定位核对、26 条跨批语义抽验和三条校验记录完整；候选尚有 3 组阻断未闭合，不能据此签交付证据完整。三条用户裁定的独立原话载体未提供，外部逐字性未核，限制见 SR2-N04。
- 可否交付：否，SECOND_REVIEW_FAIL。内容层整改后须回一审；一审明确 PASS 且候选字节一致，才可再作二审。非阻断项仅登记，本报告未执行任何整改。
