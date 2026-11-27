本轮增量二审 **PASS，阻断 0 项**。E01 四点通过，S01—S13 均闭合。本结论限于方案增量审核；按 `AGENTS.md` §5，之后仍须全量二审。

以下 `P:行` 指 [construction-plan.md](</D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md>)。审核未写仓库；自写脚本及输出仅落 `D:/tmp/`。

**1．候选指纹复算**

开工、收工分别复算，结果一致：

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| construction-plan.md | 143224 | `484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606` |
| rule-table.md | 102100 | `b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195` |
| plan-remediation-r4.md | 35732 | `a8f79abe1cc3c0cd60cb3c8b5487c2b9c188c1b2300e7dd2020ab85216b44e0c` |
| plan-remediation-r5.md | 16101 | `cbaf1f9b7357ec3410c42ea1f1b0c0cf0d97a125c37a3e3da013627b09420640` |

历史文本也自行验得：

```text
126613 1e3f31c89ff06254ada9d33b8f0f5db8ad48fd93a7fec73f49e4cc2a8ef97c64
142109 89236ba20be76f62bf3ccaf977dcc8db5e70f2071c0cea664e6812bbfd58165e
143224 484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606
```

前两份临时历史文本仅在指纹匹配后用于实际差异计算。

**2．I1 两段申报对照：PASS**

使用自写 [核查脚本](</D:/tmp/b05_second_r2_check.py>)，按完整文本计算差异，没有使用整改报告中的输出代替计算。

| 阶段 | 申报 | 实物差异 | 判定 |
|---|---|---|---|
| r4 | S01—S13，共 13 项；S11 增加 56 行，其余行内修改 | 126613→142109 B，增加 15496 B、56 个换行；42 个差异块，旧侧涉及 59 行、新侧涉及 115 行 | 13 项均有实际修改，全部变化均有申报承载 |
| r5 | E01，共 1 项、4 处替换 | 142109→143224 B，增加 1115 B、换行数不变；仅修改 154、178、191、414 四行 | 与申报一致 |

实跑原文：

```text
r4 BYTES 126613 -> 142109 DELTA 15496 LF_DELTA 56 BLOCKS 42 OLD_CHANGED_LINES 59 NEW_CHANGED_LINES 115
UNDECLARED_CHANGED_LINES [] DECLARED_NO_CHANGE []
r5 BYTES 142109 -> 143224 DELTA 1115 LF_DELTA 0 BLOCKS 4 OLD_CHANGED_LINES 4 NEW_CHANGED_LINES 4
CHANGED_LINES [154, 178, 191, 414]
```

这里认定的是“申报与实物相符”。r4 当时的 S06 承载缺口，由下述 E01 连同 r5 独立重判。

**3．I2 红→绿复现：PASS**

E01 四点全判如下。

| 检查点 | 独立证据及判定 |
|---|---|
| 017 能否承载逐对事实 | **通过。** [P:191](</D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md:191>) 实列 `similarity_cluster_member(cluster_id, work_id, peer_work_id, pair_result, pair_state)`，给出成员行与配对行区分；两端身份、结果、完成状态均有列承载。 |
| 唯一读面、无第二张表 | **通过。** P:162 指定对应域 repository 为唯一写者；P:191、414 指定 `SIM/REPO#listPairFacts(roundId)` 为恢复查询唯一读面。全文四处 `similarity_pair` 均为禁止或被否决的方案，没有第二张表的施工安排。 |
| §3.3 登记指针是否实指 | **通过。** [P:178](</D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md:178>) 明确列名、§4 017 行、查询函数和 §7 685；P:154 的迁移摘要同样指向 §4，指针不再空转。 |
| 685 两条用例是否对齐 schema | **通过。** [P:414](</D:/program files/tools/codeg-YDP/artifacts/B05/construction-plan.md:414>) 保留 `685 配对复用与全配对`，并要求 `685 逐对完成事实与恢复查询` 查询上述四字段及唯一读面，断言身份、结果、状态、续跑复用；明确按 `pair_state` 区分已完成与部分完成／重启续跑未完成。 |

对应实跑：

```text
017_COLUMNS cluster_id,pair_result,pair_state,peer_work_id,work_id REQUIRED_MINUS_SCHEMA []
RECOVERY_READ_FACE_LINES [154, 178, 191, 414]
OLD_TWO_COLUMN_SCHEMA_COUNT 0
SIMILARITY_PAIR_MENTIONS [178, 191, 414, 605]
E01_POINTER 154 FIELDS_AND_UNIQUE_FACE=OK
E01_POINTER 178 FIELDS_AND_UNIQUE_FACE=OK
E01_POINTER 191 FIELDS_AND_UNIQUE_FACE=OK
E01_POINTER 414 FIELDS_AND_UNIQUE_FACE=OK
E01_TESTS=2 SCHEMA_FIELDS=4 QUERY_FACE_MATCH=YES
```

自行回读 [ledger/rules.jsonl:685](</D:/program files/tools/codeg-YDP/ledger/rules.jsonl:685>)，并与 `02_现行规则原件_已修正/GM_F06.json` 第 11 条完整记录比对。GM-302 原文为：

> 复用已完成旧旧配对；新图须与每张旧图逐一配对，新图之间也要互相配对

```text
RULE685_RECORD_EQUALS_LEDGER=True
RULE685_TABLE_TEXT_EQUALS_LEDGER True
```

P:414 以判法承接这三段义务，没有另立改写后的规则引文。

同时自行调用当前 `createTaskEventRepository().listLatestPairReceipts()`，再次复现旧承载的局限：

```text
PAIR_EVENT_INPUT=2 LATEST_OUTPUT=1
OUTPUT_FIELDS=workId,source,sourcePid,coverOk,similarityOk
PAIR_FACT_FIELDS=
```

因此，此次消红来自新增明确的逐对承载与查询设计，没有把当前逐作品布尔回执重新命名后冒充逐对事实。

S01—S13 逐条复核：

| 原阻断 | 结论 | 本轮读取的实际依据 |
|---|---|---|
| S01 翻译前置复现遗漏 | **仍闭合** | P:333 补齐施工前冻结原件运行复现及真实输入、映射、触发、缓存、异常提示；P:524 将 `old-translation-repro.md` 纳入 M2 证据。 |
| S02 猜测三态枚举 | **仍闭合** | P:267、598、728、743、761 均撤去预置枚举；保留单控件、独立谓词，并登记未落实义务及去向。P:382 仍保留切换回顶验法。 |
| S03 日期上游丢字段 | **仍闭合** | P:119、123、371 登记适配器→`createRecordFetcher`→backfill→admission→唯一 INSERT 的完整增量，验法从来源响应进入。真实适配器路径均存在；路径笔误保留为 N1。 |
| S04 假定已有侧栏多选 | **仍闭合** | P:121、341 明确补齐全选／范围／单项切换及真实 UI 三种断言；P:117、139、219 补入 `waterfall_hotkeys` 白名单和按键值校验。 |
| S05 缺生产装配责任 | **仍闭合** | P:107、177、502、646 将既有工厂实例化、注入、生产触发责任归组合根；明确 B06 cover 缺席段及未成链义务的去向。当前 `main.js:228—244` 尚未构造 engine 的事实没有被隐去。 |
| S06 逐作品回执冒充逐对事实 | **仍闭合，r5 补完承载** | P:145、162、178、191、204、414、605 区分两类事实；四字段、唯一写者与恢复读面齐备，见 E01 全判。 |
| S07 算法只有名称 | **仍闭合** | P:410、501 明确允许来源及输入输出要求；取得不了则登记缺口与去向，不以 `qualityGate` 名称或“无用户阈值”测试冒充算法交付。 |
| S08 待依赖颗粒度与 S12 归属 | **仍闭合** | P:582—589 增加本批链、用例、目标批次、seq；未成契约者不得预列待依赖，须登记未实现及去向。706 关闭不终止独立验收；S12 指向 `@B10/1105`，实读 `BATCH_PLAN.csv:1106` 相符。 |
| S09 未来消费者公开端点 | **仍闭合** | P:223 明示额外 HD 路由“登记（本批不建）”；P:601、647 维持预览链内唯一缓存，随 B06 实际消费接线再建额外路由。 |
| S10 常量权威冲突、互调 | **仍闭合** | P:163、271、278 明确 `topbar-model.js` 唯一定义、组件消费；P:146—151、164 明确预览及 DPY 两条单向链。N3 的调用列表述未恶化。 |
| S11 字节预算缺项 | **仍闭合** | P:262—283、656—662、669—715 覆盖全部 76 个新增代码／测试／fixture 文件，逐文件核查均≤20000 B，预算缺项为空。 |
| S12 扩大视觉取值来源 | **仍闭合** | P:114、300、303 将新增令牌来源限定为 L63／64／66，L1348—1365 仅记录；P:302 保留 8px 单一权威与不采纳 24px 的理由。 |
| S13 收藏复活 | **仍闭合** | P:266 实为“DPY 标记／下载／新标签打开”，已无收藏；与 P:320、631 负向约束一致。 |

S12 另行自扫冻结原件，实产：

```text
S12 #BA68C8 STYLE_BLOCK_LINES []
S12 #FF80AB STYLE_BLOCK_LINES []
S12 #ba68c833 STYLE_BLOCK_LINES [66]
S12 #ba68c8b3 STYLE_BLOCK_LINES [66]
S12 #1a73e8 STYLE_BLOCK_LINES [66]
S12 #c2e7ff STYLE_BLOCK_LINES [66]
```

**4．I3 消费端反证与实跑：PASS**

命令：

```powershell
python -B D:/tmp/b05_second_r2_check.py
```

完整逐文件输出见 [本次实跑原文](</D:/tmp/b05_second_r2_output.txt>)。覆盖、账目、manifest 输出原文：

```text
S7_ROWS 153 UNIQUE 153 RULE_ROWS 153 UNIQUE 153
PLAN_MINUS_RULE [] RULE_MINUS_PLAN []
DUPLICATES [] SHORT_ROWS []
B05-01 DECLARED 53 ACTUAL 53
B05-02 DECLARED 35 ACTUAL 35
B05-03 DECLARED 18 ACTUAL 18
B05-04 DECLARED 15 ACTUAL 15
B05-05 DECLARED 15 ACTUAL 15
B05-06 DECLARED 11 ACTUAL 11
B05-07 DECLARED 3 ACTUAL 3
B05-08 DECLARED 3 ACTUAL 3
SUBITEM_UNION 153 OVERLAP 0
M1 DECLARED 39 ACTUAL 39
M2 DECLARED 25 ACTUAL 25
M3 DECLARED 41 ACTUAL 41
M4 DECLARED 18 ACTUAL 18
M5 DECLARED 28 ACTUAL 28
M6 DECLARED 2 ACTUAL 2
MILESTONE_UNION 153 SUM 153 PAIRWISE_OVERLAPS [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
M_MINUS_S7 [] S7_MINUS_M []
RULE_TABLE_BYTES 102100 SHA256 b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195
JUDGEMENT_CELLS 612 NON_PENDING [] FILL_EXISTS False
RULE685_TABLE_TEXT_EQUALS_LEDGER True
MANIFEST FILE 355 BYTES 23570 SHA256 de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
BUDGET_FILES 76 EXPECTED 76 MISSING [] EXTRA [] OVER_20000 []
BUDGET_GROUP frontend FILES 22 SUM 132200 MAX 9200
BUDGET_GROUP server FILES 20 SUM 111800 MAX 9000
BUDGET_GROUP tests_fixture FILES 34 SUM 345400 MAX 11000
```

预算核查覆盖全部 76 件，未抽验。SQL、JSON 按当前钩子后缀范围单独识别，没有混入代码预算。当前体积扫描原文：

```text
CURRENT_CODE_OVER_20000 []
CURRENT_ALL_FILES_OVER_20000 [('src/server/pinyin-table.json', 266981)]
CHECK_RESULT PASS
```

所以本轮不能被表述为“全文件体积 gate 已清零”；该既有 JSON 与本次方案增量、代码 manifest 均无变化。

**5．I4 增量资格：成立**

实跑：

```text
I4 ENDPOINT_ROWS_SAME True ROWS 13
I4 MIGRATION_IDS ['016', '017', '018'] -> ['016', '017', '018']
I4 SIM_TABLES_BEFORE ['similarity_cluster', 'similarity_cluster_member', 'similarity_round']
I4 SIM_TABLES_AFTER ['similarity_cluster', 'similarity_cluster_member', 'similarity_round']
I4 ADD_TABLES []
I4 SOLE_WRITER_DECLARATION_UNCHANGED True
I4 ROUTING_WIRING_UNCHANGED True
I4 S7_SEQ_COLUMNS_UNCHANGED True
```

r5 仅扩展既有 017 表描述及其三处索引。没有新增公开端点、迁移号、新表或第二种写路径。`listPairFacts(roundId)` 是有 `reuseAndPair` 消费用途的仓库内部读面。S06 相关 schema、写者、读面、消费及验法已全部重判，无须扩大本轮范围。

**6．观察项**

逐项与 142109 B 基线比较；不计入阻断数。

| 编号 | 是否恶化 | 核对结果 |
|---|---|---|
| B05-N1 | 否 | P:119 适配器路径笔误仍在，文本未变。 |
| B05-N2 | 否 | P:391“无新增全选”用例名未变。 |
| B05-N3 | 否 | P:148 repository 调用列表述未变。 |
| B05-N4 | 否 | P:18 缓存共享归属概述未变。 |
| B05-N5 | 否 | P:728 概述未补“切换回顶”；P:382 的具体义务及用例仍在。 |
| B05-N6 | 否 | P:555—563 证据目录未变；翻译复现文件仍见 P:333、524。 |
| B05-N7 | 否 | P:119 日期转换单点载体表述未变。 |
| B05-N8 | 否 | 实际残留位于 P:201，“不新增实现”字面张力未变。 |
| B05-N9 | 已消解 | P:178 指向 P:191 的实际列及唯一读面，P:414 验法同步。 |

**7．五项最高要求逐项认定**

| 最高要求 | 本轮认定 |
|---|---|
| **功能完整** | **成立（方案层面）**。153 条覆盖未丢；E01 承载及两条验法补齐；未落实义务保留缺口与去向，没有冒充已交付或提前写账。 |
| **模块化** | **成立**。新增逐对事实仍属既有 similarity repository；领域职责与 UI 分开，全部新增代码文件均有≤20000 B 预算及功能拆分边界。 |
| **禁止补丁套补丁** | **成立**。017 单一承载、SIM/REPO 单一写者，无第二张配对表、第二缓存或旁路；640 继续复用既有 `setSelection`。 |
| **禁止给不存在的东西加判定、校验** | **成立**。撤去猜测枚举、未来消费者公开端点及收藏；算法缺证明确登记；新增内部查询有具体消费用途。 |
| **必须留下良好的修改空间** | **成立**。schema 权威位于 §4，其余三处为摘要、调用登记、验收索引；七入口常量与调用方向已收束，没有新增事实副本。 |

本轮未执行尚未施工的 B05 用例、迁移或界面，也未进行批次收口、终局勾选及后续全量二审；本次 PASS 只认定所审方案增量能推出相应实现与验收证据。

SECOND_REVIEW: PASS/0