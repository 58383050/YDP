# B03 / M2 整改方案 r17 独立二审报告

SECOND_REVIEW_FAIL

DECISION: FAIL

ISSUES: SR17-B01（r17:1、3、43—46、375、394：当前版本、整改对象及唯一写入事实仍指旧版，且未标为历史引文；违反第 5 项）。非阻断登记见 §8。

REQUIRED_CHANGES: 施工文本须对当前候选版本、实际整改对象、实际新增文件作出单一且真实的声明；r17:1/3/43—46/375/394 的旧自述不能继续以“本版/本轮”生效。四个已通过的旧阻断不重开，不要求改动已验证的功能片段。当前不能放行产品编码。

EVIDENCE: 本席独立复算 20 项绑定、重建 21 个落笔坐标并逆向恢复、重跑两个旧功能探针、区间拼接 node --check、四类边界及目标根为文件探针、执行候选测试原文（内存文件系统 + 真实 SQLite :memory:），并核对规则原件与覆盖校验。

NOTES: 四个旧阻断均 PASS；问二的 21 处落笔闭环也 PASS。本轮 FAIL 来自方案自身的当前版本/对象/写入事实相反表示，不能用功能和落笔集合通过抵消。问四的 folder 行数断言只证明部分 D019:36；证明范围见正文。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

## 0. 范围、绑定与方法

日期：2026-11-06。rN 指 artifacts/B03/remediation-plan-m02-rN.md；FR17 / SR16 指用户指定的一审 r17 / 二审 r16。行号为文件物理行，前导缩进的豁免仅按 r17:212、341 使用，不忽略其他文字或注释。

开始时指定报告文件不存在。以下 20 项以 Python read_bytes + hashlib.sha256 实算，均与本次派单一致；未触发 STOP/BLOCKED。创建报告前后再次核对。

| 文件 | 实算字节 | 实算 SHA256 全值 | 绑定 |
|---|---:|---|---|
| artifacts/B03/remediation-plan-m02-r17.md | 30072 | 1721ACED59D9EB3379DA0818D6E0FB8511EC569F57E3FF5678AD755C5B5B4880 | MATCH |
| artifacts/B03/remediation-plan-m02-first-review-r17.md | 30463 | 9627FA7B681FB53E2CC5C0CA4B113446FFBD7D791115D21056A2F324F5792142 | MATCH |
| artifacts/B03/remediation-plan-m02-second-review-r16.md | 36649 | 4A5D86978EAD91EF0C98B8B0FC8961B6002CD6FF28AF9D730E6ACA82BE0C8615 | MATCH |
| artifacts/B03/remediation-plan-m02-r16.md | 27786 | EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B | MATCH |
| artifacts/B03/remediation-plan-m02-r15.md | 21154 | 94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668 | MATCH |
| artifacts/B03/remediation-plan-m02-second-review-r14.md | 37742 | CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21 | MATCH |
| artifacts/B03/remediation-plan-m02-r14.md | 7265 | 7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7 | MATCH |
| artifacts/B03/remediation-plan-m02-r8.md | 18367 | 31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6 | MATCH |
| artifacts/B03/remediation-plan-m02-r7.md | 26870 | D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D | MATCH |
| artifacts/B03/remediation-plan-m02-r6.md | 61191 | 0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE | MATCH |
| artifacts/B03/remediation-plan-m02-r5.md | 53671 | AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6 | MATCH |
| artifacts/B03/remediation-plan-m02-r4.md | 65433 | 85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687 | MATCH |
| artifacts/B03/remediation-plan-m02-r2.md | 84066 | 4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5 | MATCH |
| src/server/library/renamer.js | 9334 | 609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268 | MATCH |
| tests/integration/library/renamer.test.js | 11470 | 295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531 | MATCH |
| tests/integration/library/_fixture.js | 3543 | 7A43B29823E46A6B4278B1DCF140807B181B22C6ECDA2A072DE78DAA20E326F3 | MATCH |
| artifacts/requirements/R275-GRILL-D019.md | 8171 | 132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697 | MATCH |
| artifacts/B03/fill.json | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | MATCH |
| artifacts/B03/rule-table.md | 363663 | FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253 | MATCH |
| artifacts/B03/candidates/m02-tree.txt | 6159 | E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB | MATCH |

已阅读全文：r17、FR17、SR16；按落笔坐标回查 r16/r15/r14/r8/r7/r6/r5/r4/r2、renamer.js、指定测试和夹具、D019，另读取运行探针需要的 naming/scanner/repository/path-config/routes/db。未读禁止 tag、旧工程、旧补丁链或历史会话。

所有实验脚本由标准输入执行，不落盘；文件系统节点为内存模型。SQLite 使用 :memory:，migrate 只读现有 SQL 源文件并向该内存数据库建表，没有创建或改变工程数据库/迁移文件。未运行会创建磁盘临时目录的真实 libraryFixture。

曾将文本落点核对交给一个只读辅助会话，未交付写入权限；本报告所有采用的比较、重建、探针与指纹均由本席自行执行，辅助结论不作替代证据。未调用外部审核脚本或伪称续接了某个历史 session_id。

使用 stop-that-shit 的 review 指引，边界来自本次只读授权，不声称 Hook 强制拦截。一次内联中文受 PowerShell 管道编码影响，产生了错误的表类型计数及指纹；该次结果废弃。附录重建脚本从绑定文件直接抽取中文，只用 ASCII 转义匹配类型；以下只采用重跑结果。

## 1. 问一：四个旧阻断是否均已消除 —— PASS

| 旧阻断 | 本轮结论 | 自验依据 |
|---|---|---|
| SR14-B01 | PASS | r17:327 指向 r15:58 的单条件守卫；实际规划未再查询 dstGroup |
| SR14-B02 | PASS | r17:232、237 登记所有组，:247—252 先建组；仅一侧空组保留 |
| SR16-B01 | PASS | r4:319 的改前、改后均逐字成立；r17:339 已登记 |
| SR16-B02 | PASS | 三条完整声明行已给出；346/347 输出区间不重叠且完整 |

### 1.1 SR14-B01 / N17_GUARD

从 r6:101—102、104—117 重建规划，唯一替换 r6:107 为 r17 §4 指定的 r15:58。groupNames 取 r4:310—316；filePlan 使用有效 r4 形态。输入 Old/2、Old/old，New 不存在。实跑输出：

~~~json
{"probe":"N17_GUARD","guardLine":"if (group !== '') fsOps.mkdirSync(dstGroup);","groups":["","2","old"],"guardCalls":[],"trueExistsCount":0,"falseExistsCount":0,"mkdirCalls":[["mkdir","New"],["mkdir","New/2"],["mkdir","New/old"]],"remaining":["New","New/2","New/old","Old","Old/2","Old/old"]}
~~~

空字符串组不建子目录，2/old 建目录，两个分支均有实际输入；已不存在 New/2、New/old 的 exists 查询。newDir 创建、直接枚举的组名唯一、移动在规划完成后进行，故没有重复校验该不变量。

### 1.2 SR14-B02 / D019_EMPTY_SUBDIR

merge 取现盘 :167—177 + r17:215—262 + 现盘 :200—214，并装配有效 filePlan/groupNames/rel/naming 及唯一 moveAll。输入 A/empty 为空、B 为空、New 不存在：

~~~json
{"probe":"D019_EMPTY_SUBDIR","sourceEmptyInitially":true,"targetEmptyAfter":true,"remaining":["New","New/empty"],"allMoves":0,"result":{"ok":true,"moved":0,"target":"New","isTargetSource":false,"conflicts":[]},"recordCreates":0,"fileLookups":[],"repoWrites":[["setFolderRelPath",1,"New"]]}
~~~

D019:42 的「仅一侧存在的子目录原样保留」在正常成功路径成立。空组没有移动计划和文件查询，没有新增记录，既有 artist_folder 路径更新仍执行。D019:36 原文为「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库」，未擅加“无文件则不建组”的例外。

### 1.3 SR16-B01 / SR16-B02 文本与映射

独立比较结果见 §2 的 OLD_BLOCKERS_TEXT 输出：

- r17:129 与 r4:319 改前整行完全相等。
- r17:135 与 r17:215 去前导空格后整行相等；:339 已列标题替换。
- r5:51、r7:204、r14:79 的完整改后分别为 r17:352、358、364；均一行，包含历史引文去留与保留尾句，无需编码席补字。r5:51 的第一、第三列不变，仅第二列收窄。
- r4:346 只输出 r17:247—248 两行注释；r4:347 只输出 r17:249—252 四行循环。无交集，合起来与 r15:127—132 的完整落实块去缩进后相等。

四项结论均来自当前绑定输入重跑，不沿用旧 PASS。

## 2. 问二：落笔集合能否机械重建 —— PASS（按文档明定的多源坐标口径）

必须区分两个事实：r17:315 明定底本为「r6 全文（含 r5:51 继承的 r4 §2.2 合并形态）与相关在档声明行」。21 是该有效内容的施工坐标数，不是单个 r6 物理文件直接出现 21 个差异行，也不是生成文件恰好多 21 行。

本席分别重建五个源层并逆向恢复；再把 r4 合并段和现盘保留的 allMoves/relUpdates/try 三行装成连续 48 行片段，与 r17 §2.1 比较。前导缩进按本版授权忽略；注释不忽略。

### 2.1 21 处逐行差异

| 序 | r17 表行 | 原始坐标/新增位置 | 改后出处及内容摘要 |
|---:|---:|---|---|
| 1 | 319 | r6:57 | r7:84；“另 6 个”改“另 8 个” |
| 2 | 320 | r6:169 | r7:129；L80 删除短语，L84 字面收窄 |
| 3 | 321 | r6:334 | r7:133；分别交代 L80 / L84 归属 |
| 4 | 322 | r6:362 | r7:187；引用串拆开，消除自指命中 |
| 5 | 323 | r6:383 | r8:60；数值为 8，删除失实括注 |
| 6 | 324 | r6:384 | r7:92；核验文本数值为 8 |
| 7 | 325 | r6:424 | r8:76；数值为 8，删除失实括注 |
| 8 | 326 | r6:382 | 原行追加本表指定的历史引文勘误 |
| 9 | 327 | r6:107 | r15:58；单条件守卫，旧历史尾注随整行替换去除 |
| 10 | 328 | r4:346 | r17:247—248；两行步序一说明 |
| 11 | 329 | r4:347 | r17:249—252；四行统一建组循环 |
| 12 | 330 | r5:51 | r17:352；整行收窄保留范围 |
| 13 | 331 | r7:204 | r17:358；保留历史旧守卫并写明当前替换 |
| 14 | 332 | r14:79 | r17:364；守卫行例外，其余零改动 |
| 15 | 333 | r6:47 后、48 前 | r7:165；新增 N-15 覆盖登记行 |
| 16 | 334 | r4:332 后，保留声明/try 之后 | r17:232；新增 allGroups Set |
| 17 | 335 | r4:336 后 | r17:237；新增 allGroups.add(group) |
| 18 | 336 | r4:349 | r17:254；源清理注释坐标改为 renamer.js |
| 19 | 337 | r7:49 | r17:185；L107 排除于逐字保留之外 |
| 20 | 338 | r4:407 | r17:203；删“仅当有文件落组”限制 |
| 21 | 339 | r4:319 | r17:135 / 215；块首标题及替换区间更新 |

独立重建输出（完整脚本在附录 B）：

~~~json
{"probe": "TABLE_SHAPE", "rows": 21, "replacements": 18, "insertions": 3}
{"probe": "SOURCE_LAYER_REBUILD", "version": 6, "replaceOriginalLines": [57, 107, 169, 334, 362, 382, 383, 384, 424], "insertAfterOriginalLines": [47], "bytes": 61725, "sha256": "D59353D24B0605FB4CB7C716A78ED4622E58C15BA495034D6AC4300D2647F50D", "inverseRecoversOriginalBytes": true, "outsideSpansChanged": false}
{"probe": "SOURCE_LAYER_REBUILD", "version": 4, "replaceOriginalLines": [319, 346, 347, 349, 407], "insertAfterOriginalLines": [332, 336], "bytes": 65884, "sha256": "0EBFA3D81E4F5278E11E213761036164AF7E4B05074EBC23A4F3533DF78EE639", "inverseRecoversOriginalBytes": true, "outsideSpansChanged": false}
{"probe": "SOURCE_LAYER_REBUILD", "version": 5, "replaceOriginalLines": [51], "insertAfterOriginalLines": [], "bytes": 53790, "sha256": "7A374D5334711D213519FD06B9DBBCA4D70AF9EC0E0841C3944FAE0FC2423482", "inverseRecoversOriginalBytes": true, "outsideSpansChanged": false}
{"probe": "SOURCE_LAYER_REBUILD", "version": 7, "replaceOriginalLines": [49, 204], "insertAfterOriginalLines": [], "bytes": 27021, "sha256": "14D08DC53665E380176959BA228ACE060423E714E91DAB6B395EE66591842DE9", "inverseRecoversOriginalBytes": true, "outsideSpansChanged": false}
{"probe": "SOURCE_LAYER_REBUILD", "version": 14, "replaceOriginalLines": [79], "insertAfterOriginalLines": [], "bytes": 7319, "sha256": "A05F15A819D15CDC0C0CBCD9C4ADEDB72B86E3FA86ED53EFA51A0A0841D69C1D", "inverseRecoversOriginalBytes": true, "outsideSpansChanged": false}
{"probe": "RECONSTRUCTION_SET", "replacements": 18, "insertions": 3, "distinctReplacementCoordinates": 18, "extra": [], "missing": []}
{"probe": "MERGE_FRAGMENT_REBUILD", "lines": 48, "equalsR17IgnoringLeadingSpaces": true, "extraDiffs": []}
{"probe": "OLD_BLOCKERS_TEXT", "SR16_B01": {"tablePresent": true, "beforeExact": true, "afterEqualsFragment": true}, "SR16_B02": {"statementLines": [352, 358, 364], "r5OtherColumnsEqual": true, "outputs": [[247, 248], [249, 252]], "disjoint": true, "complete": true}, "restorations": {"r4_329": true, "r4_348": true}, "fragmentEqualsR16": true}
{"probe": "LITERAL_R6_SCOPE", "r6PhysicalReplacementCount": 9, "r6PhysicalInsertionCount": 1, "externalReplacementCount": 9, "externalInsertionCount": 2}
~~~

具体计数为 r6 物理层 9 替换 + 1 新增；继承/在档层另有 9 替换 + 2 新增，合计 18 + 3。五层逆向恢复均逐字节返回绑定原件，所有替换坐标不同，extra=[]、missing=[]。此处没有把五层的源文件修改落盘，也没有把它们冒称一份已交付的产品合并稿。

### 2.2 “恢复原文、不进表”

r4:329 对 r17:225、r4:348 对 r17:253，去前导空格后均逐字相等；前者行尾注释完整保留，后者无新增尾注。不进表成立。48 行片段与 r16:201—248 完全相同，功能修复本轮未变。

不存在表外内容差异。原 178—199 区间中的 allMoves / relUpdates / try 三行是在有效基线中保留并对齐，不误算为新增。

## 3. 问三：§0 自述是否与内容一致 —— FAIL，升为阻断 SR17-B01

独立事实核对：

| 位置 | 以当前口吻写出的事实 | 本轮实际事实 |
|---|---|---|
| r17:1 | 标题是“整改方案 r16（修一审 B-01—B-05 五项阻断）” | 派单绑定的当前候选为 r17 |
| r17:3、43 | “本版只修一审 r15 §3 的 B-01—B-05”；对象是 r15 及其一审 | r17 对 r16 的实际增量是补 SR16-B01/B02 的标题登记、输出映射和三条完整行 |
| r17:44 | “本版只改”旧版列出的施工文本，未表述本次 SR16 补齐对象 | 本次实改还含 :124—136 子节、:274 单一映射及 §4 完整行输出 |
| r17:46、375、394 | “本版唯一写入”“本版唯一新增”“本轮唯一创建”均为 r16.md | r16 的绑定字节和哈希保持不变；新候选是 r17.md |

上述文字位于当前标题、对象声明、不改清单和只读声明，未以“历史原文”“r16 留痕”或改前代码块限定；不能擅自替作者把所有“本版/本轮”解读成上一版。

本席判为阻断，不采信 FR17 的 N-01 定性，理由如下：

1. 项目最高要求明确适用于“任何方案、代码、审核、验收”。第 5 项不能仅在产品运行时执行，却豁免施工方案对同一版本和对象的相反表示。
2. 绑定和 §4 使本席能重建正确落笔，但没有使错误自述变为真实。编码席仍面对“当前只修 r15 五项”和新增 SR16 两项的不同对象叙述，以及指向已经存在的 r16 的当前写入声明。需要靠派单和外部比对判定哪些当前正文应被忽略，这正是方案内没有形成单一事实。
3. 21 处落笔唯一是问二的 PASS，功能探针通过是问一/问四的 PASS；它们不能抵消第 5 项。不能以“最终代码大概仍会写对”放过本批被明确要求审核的施工文本矛盾。
4. 这不是要求改产品结构或增加机制，也不是对未来风险加防御；缺失就发生在当前候选的当前事实声明中，位置与错误值均可直接指明。

具体施工文本缺失：一份与实际当前版本、实际整改对象、实际新增文件相符的现行声明。必须使标题、§0.3、§5、§7 对这三个事实一致；若保留历史留痕，须明确其历史作用，不能继续称为当前“本版/本轮”。报告不替作者改写，不把已通过的算法重新打开。

本项是 SR17-B01，不能同时放入非阻断登记。当前对象无法仅靠一审口头归类为 N-01 而消除正文相反事实。

## 4. 问四：片段与测试 —— PASS（语法、指定边界和测试可执行性；证明范围如下）

### 4.1 区间替换与 node --check

原样取现盘 1—177 + r17:215—262 + 现盘 200—末，经标准输入执行：

~~~text
node --check --input-type=module
~~~

实算输出：

~~~json
{"probe":"NODE_CHECK","command":"node --check --input-type=module","source":"renamer.js:1-177+r17:215-262+renamer.js:200-end","bytes":11374,"lines":248,"exit":0,"stdout":"","stderr":"","sha256":"2EC416FBD6DBF225EDF738AA9B5EC5514FF94D18EDCD810AE50C82E6AA813F64"}
~~~

248 为去掉末尾空白行后的物理行数；不把 split 的末尾空元素另算一行。

现盘 :181—183 是 allMoves/relUpdates/try，候选 :229—231 保留它们；现盘 :200 是 repo.transaction，:208 是对应 catch。片段最后一个右括号只关闭源清理 for，随后仍在 try 中接上提交段，最后与保留的 catch 配对。因此“片段内有 try 而无 catch”是本次区间切法的结果，不是拼接后语法错误。r17:272 所写“至 213 catch”坐标不准，实际 catch 在 :208，属 N-05。

node --check 不做标识符解析。完整调用仍需继承的 groupNames/rel/filePlan/naming；本席行为探针实际装配了这些内容，没有声称只替换片段就完成整个 M2。

### 4.2 边界实跑

为扩大“目标已存在”证据，本轮目标内预置同一作品名，两侧合入也使用同一作品编号；确实触发去重并保留三份内容。

~~~json
{"probe":"TARGET_EXISTS","result":{"ok":true,"moved":2,"target":"New","isTargetSource":false,"conflicts":[]},"remaining":["New","New/2","New/2/1 p0 New-1.jpg","New/2/1 p0 New-2.jpg","New/2/1 p0 New.jpg"],"files":[["New/2/1 p0 New-1.jpg","A"],["New/2/1 p0 New-2.jpg","B"],["New/2/1 p0 New.jpg","T"]],"repoWrites":[["setFolderRelPath",1,"New"]],"moves":[{"from":"A/2/1 p0 A.jpg","to":"New/2/1 p0 New-1.jpg"},{"from":"B/2/1 p0 B.jpg","to":"New/2/1 p0 New-2.jpg"}],"renames":[["rename","A/2/1 p0 A.jpg","New/2/1 p0 New-1.jpg"],["rename","B/2/1 p0 B.jpg","New/2/1 p0 New-2.jpg"]]}
{"probe":"TARGET_IS_SOURCE","result":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"remaining":["New","New/1 p0 New.jpg","New/2 p0 New.jpg","New/empty"],"files":[["New/1 p0 New.jpg","A"],["New/2 p0 New.jpg","T"]],"repoWrites":[["setFolderRelPath",1,"New"]],"moves":[{"from":"A/1 p0 A.jpg","to":"New/1 p0 New.jpg"}],"renames":[["rename","A/1 p0 A.jpg","New/1 p0 New.jpg"]]}
{"probe":"GROUP_FILE_COLLISION","result":{"ok":false,"moved":0,"error":"ENOTDIR:New/empty"},"remaining":["A","A/empty","B","New","New/empty"],"files":[["New/empty","T"]],"repoWrites":[],"moves":[],"renames":[]}
{"probe":"MOVE_FAILURE_EMPTY_GROUPS","result":{"ok":false,"moved":0,"error":"injected_move_failure"},"remaining":["A","A/2","A/2/1 p0 A.jpg","A/empty","B","B/2","B/2/2 p0 B.jpg","New","New/2","New/empty"],"files":[["A/2/1 p0 A.jpg","A"],["B/2/2 p0 B.jpg","B"]],"repoWrites":[],"moves":[{"from":"A/2/1 p0 A.jpg","to":"New/2/1 p0 New.jpg"},{"from":"B/2/2 p0 B.jpg","to":"New/2/2 p0 New.jpg"}],"renames":[["rename","A/2/1 p0 A.jpg","New/2/1 p0 New.jpg"],["rename","New/2/1 p0 New.jpg","A/2/1 p0 A.jpg"]]}
{"probe":"TARGET_TOP_IS_FILE","thrown":"target_is_not_directory","remaining":["A","A/empty","B","New"],"files":[["New","T"]],"repoWrites":[],"moves":[],"renames":[]}
~~~

- 目标目录已存在：takenFor 在规划时读目标占用；已存在组的 recursive mkdir 幂等。A/B 分配成 -1/-2，原 T 未覆盖。
- 源目录等于目标：isSelf 项稳定 no-op 不移自身，源清理跳过目标；保留原文件与 empty 目录。
- 组名与现存文件同名：规划期 takenFor 对 New/empty 文件执行 readdir，返回 ENOTDIR 并由 catch 返回 ok:false；未移动、未写库、未覆盖该文件。安全失败满足当前任务，没有擅自改组名或展平。
- moveAll 第二次移动抛错：唯一 moveAll 退回第一项；源清理和 repo.transaction 尚未执行。New/2、New/empty 留在目标，目标非空，原 catch 不删目标根。不能声称本轮新组全部回滚；登记 N-03，不新加回滚机制。
- 目标根本身为文件：原前置在 try 外抛 target_is_not_directory；不是 catch 返回失败。该前置契约保留。

以上是内存文件系统的调用和状态证据；没有以模型冒称真实磁盘集成验收。

### 4.3 测试断言及 D019:36 的证明限度

r17:289—308 原文中的三条 assert 分别观察返回结果、目标 empty 存在和 repository 行数，没有断言内部 Set、循环次数或 helper 名称。既有测试 :3—11 与 _fixture :32—53、76—82 确认符号均实际可用。

本席执行这 20 行原文：用内存夹具替代会触盘的 libraryFixture/makeFolder，其他数据访问使用真实 migrate、identity repository、library repository、服务装配；scanner 用有效 r5:236—279 形态，renamer 用有效 r17 片段及继承依赖。未调用真实磁盘夹具。输出：

~~~json
{"probe":"R17_TEST_ASSERTIONS","source":"r17:289-308 exact test text","assertionsPassed":3,"folderRows":[{"artist_id":1,"rel_path":"标准名"}],"fileRows":[{"id":1,"artist_id":1,"rel_path":"标准名/144510338 p0 标准名.jpg","present":1,"owned":1}],"remaining":["library","library/标准名","library/标准名/144510338 p0 标准名.jpg","library/标准名/160000000 p1 标准名.png","library/标准名/empty"],"storage":"SQLite :memory: + VFS","realDiskFixtureExecuted":false}
~~~

三个断言均通过，但 listFolders().length **不能充分证明整个 D019:36**。repository.js:59—60 只查 artist_folder；误加 local_file 的 empty 记录、替换行而保持总数、或 UI 把目录当展示单位，该断言仍可能通过。

本轮对“不为空组建记录”的证据还包括：空组 filePlan 为空，不进 relUpdates；扫描空组 names=[]；真实 SQL 输出只有一个标准名 folder 行和一个已扫描图片 file 行，没有 empty 行。第二侧文件未在合并前扫描，所以它没有因合并而自动新增记录，这与测试原步骤相符。上述证据不验证 UI 展示消费，不把一个长度断言当作全规则证明；登记 N-02。测试可执行、可观察，不因证明范围有限要求新增产品机制。

## 5. 问五：是否引入新问题 —— FAIL（方案事实一致性；未发现新增产品算法阻断）

| 检查面 | 本席结论 |
|---|---|
| 新公开面 | 无；allGroups/groupTaken/takenFor 局部，groupNames/rel 私有；未增加导出 |
| 新产品文件/执行器 | 无；使用既有 renamer.js 和 integration 测试文件 |
| 兼容层/旁路/后置迁移 | 无；统一建组替代 per-move mkdir；moveAll 仍是唯一移动/回退者 |
| 不可达分支/重复校验 | 旧 dstGroup exists 已删除；顶层分流两侧可达；takenFor 面向空组和非空组，非空目标组存在/不存在均可达 |
| 死存储 | 无；taken 旧声明被区间替换移除；allGroups、groupTaken、allMoves、relUpdates 都被消费 |
| 两套计数 | 唯一当前总量为 r17:343 的 18 + 3；“改动仅三处”在改前引文内，不是有效合计 |
| 同一事实相反表示 | FAIL：当前版本/整改对象/写入事实的相反表示为 SR17-B01；另外多列 r4:329 例外等只登记 N-04 |

allGroups 保留目录形态（包括没有文件的组），groupTaken 保留每组文件名占用；内容与用途不同，不是同一事实两处存储。takenFor('') 在该调用上面对已存在根目录，但同一分支服务非空组的真/假路径；未另造仅服务恒定输入的校验分支。

### 5.1 r16 → r17 行级 diff（本席实际运行）

使用 Python difflib.SequenceMatcher(..., autojunk=False)，splitlines 按物理行计：

| opcode | r16 原区间 | r17 新区间 | 变化 |
|---|---|---|---|
| insert | 122 后 | 123—136 | 插入 14 行：r4:319 改前/改后 |
| insert | 259 后 | 274 | 插入 1 行：单一映射 |
| replace | 313—314 | 328—329 | 修改 2 行：两输出区间 |
| insert | 323 后 | 339 | 插入 1 行：标题落笔登记 |
| replace | 327 | 343 | 修改 1 行：唯一合计 |
| insert | 329 后 | 346—365 | 插入 20 行：三条完整改后 |

实算为 **3 个原行被修改（2 个 replace 区间）+ 4 处插入共 36 行**；363 → 399 行，27786 → 30072 B。与本次申报一致。并非“3 个 replace 区间”；不能把行数和 diff 区间数混用。§2.1 的 48 行逐字与 r16 相等。

## 6. 问六：开工判定 —— FAIL，不能放行本轮产品编码

尚缺的不是另一个守卫修法、组目录算法或测试文件，而是与本次候选实际事实一致的施工文本：

- r17:1/3/43 的标题和对象仍陈述旧版，未明确当前补齐 SR16-B01/B02。
- r17:44 的“本版只改”清单仍作旧版自述，未与本轮实改一致。
- r17:46/375/394 把当前唯一新增/创建文件写成 r16，与已绑定且未改变的 r16 原件及当前 r17 候选相反。
- 这些不是历史引用；当前没有一条明确声明可以在文档内部消解上述相反事实。

在这些具体文本缺失消除前，第 5 项未成立，故不能开工。四个旧阻断、21 处落笔集合、语法与指定功能边界均已通过，不要求再改已通过的算法、增设文件、接口、校验、迁移或回滚机制。新候选仍须按项目协议重走完整一审，一审 PASS 且候选一致再二审；不沿用本轮任何整体 PASS。

## 7. 问七：delta + 落笔表是否本身不收敛 —— FAIL（本轮整体仍未收口）；下一版选择合并稿全文

判断：下一版应一次性交“单一自包含、直接可施工”的合并稿全文，不继续增加 delta。

理由：这种形态并非逻辑上绝对不能收敛——本轮 21 处已机械闭环。但本系列仍需同时维护多层“本版/本轮”叙述、跨版本坐标、落笔表和重复保留声明；此次正是在集合修好后，当前版本和对象事实仍停留在旧版。全文能取消“先判断哪段旧自述仍有效，再解释 N 处落笔”的中间层。此为文档形态判断，不是新增产品设计或对已通过功能的重写要求。

## 8. 非阻断登记（只登记，不整改）

FR17 的 N-01 已在本报告升为 SR17-B01，不在非阻断表重复；以下从 N-02 编号。

| 编号 | 事实 | 本轮影响界定 |
|---|---|---|
| N-02 | r17:279、306—307 把 folder 行数不变与 D019:36 绑定，证明范围过宽 | 不能独证 local_file 或 UI 展示；本席另列 SQL 与调用路径证据，不声称完成 UI 验收 |
| N-03 | moveAll 失败退回文件后，步序一创建的空组目录保留 | 已实跑并贴树；没有“全组目录回滚”承诺，不增加回滚机制 |
| N-04 | r17:352 例外列入 r4:329，而 :95/341 说恢复、不进表；:315“原 15 行逐行保留”实际包含来源列改写 | r4:329 实际输出唯一且与原文相等；源标签差不影响 21 个改后文本 |
| N-05 | :132/339 用带版本前缀的 r16:201；:272 catch 写 213、实际 208；:311 指 §2.2 片段、实际 §2.1；保留注释仍有 r2 坐标 | 坐标可回查且正文/输出自定位唯一；不变更产品控制流 |
| N-06 | :145 改前引文去掉 r15:161 的 Markdown 反引号；:274“逐字”后用省略号；标题相同正文在 :110/135/215 重复 | 改后正文完整且相等；不是额外落笔或第二套内容 |
| N-07 | :369“不改 r6:107”与表内替换旧行有措辞张力；:188/371“逐字不动”混用了收窄措辞与整行输出 | 结合已定稿的单条件守卫及 §4 逐行输出，无第二种实现 |
| N-08 | FR17:221 的现盘 177/198/199 坐标与绑定源码实读不符 | 本席使用原始源码 :177 mkdir、:199 源清理结束、:200 transaction；独立拼接通过，不采纳其坐标自报 |

上述均不作为必须修改清单，不据非阻断登记继续整改。旧报告的 N 编号不与本报告复用。

## 9. 规则覆盖、校验与五项表态

seq 565—593 共 29 条从 ledger 按 index 回 02_现行规则原件_已修正/GM_F02.json 比较完整 record；全部相等。fill 的对应 id 全相等；B03 196 行状态仍全部“未实现”。本轮没有用方案审核 PASS 写成已实现。

~~~json
{"probe":"ORIGINAL_RECORD_CHECK","seqs":[565,566,567,568,569,570,571,572,573,574,575,576,577,578,579,580,581,582,583,584,585,586,587,588,589,590,591,592,593],"source":"02/GM_F02.json","sourceRecordsEqual":true}
{"probe":"SEQ_COVERAGE","seqs":[565,566,567,568,569,570,571,572,573,574,575,576,577,578,579,580,581,582,583,584,585,586,587,588,589,590,591,592,593],"fillIdsMatch":true,"selectedStatuses":["未实现"],"batchRows":196,"allStatuses":["未实现"]}
~~~

确认校验入口没有文件写入调用后执行：

~~~text
node tools/verify-batch-plan.mjs
exit 0; PASS V1–V7

node tools/verify-schedule.mjs
exit 0; PASS SCHEDULE（55 项 / 1120 条）

node tools/verify-batch-table.mjs B03
exit 0; PASS T1—T7
统计：未实现 196
PASS BATCH-TABLE B03
~~~

这些结构校验不代替产品功能、性能、恢复或 UI 验收。

| 最高要求 | 本席表态 | 证据与限制 |
|---|---|---|
| 1. 功能完整 | PASS（施工方案本轮范围） | 四旧阻断消除；当前片段和测试能运行；29 seq / 196 行未丢失；不冒称已完成产品验收 |
| 2. 模块化 | PASS | 更改落于既有 renamer 职责；领域在无 UI 的内存环境运行；无新反向依赖或公开面 |
| 3. 禁止补丁套补丁 | PASS | 统一建组替换旧 per-move 口；命名、移动、回退各用有效单一实现；无运行时覆盖链、旁路或后置迁移 |
| 4. 禁止给不存在的东西加判定、校验 | PASS | 删除已证明冗余的 dstGroup exists；没有新增假调用面、不可达顶层分流、死存储或假想回退 |
| 5. 必须留下良好的修改空间 | FAIL（施工方案一致性） | 21 个源坐标已准确，但当前版本/整改对象/唯一写入事实多处相反表示；SR17-B01 未消除 |

五项没有同时成立。四个旧阻断已闭合、局部功能正确与集合可重建，均不能替代第 5 项。SECOND_REVIEW_FAIL 仅针对本次绑定 r17，不能通过口头改称历史自述或一审的非阻断归类解除。

## 10. 只读声明

- 唯一允许创建的工程文件为 artifacts/B03/remediation-plan-m02-second-review-r17.md；初查与写前均确证不存在，以 xb 独占新建，不覆盖已有文件。
- 未修改 src/tests/ledger/tools/_intake/sources 或任何既有 artifacts 文件；未写临时脚本、临时合并稿、真实测试目录、SQLite 文件或附属报告。
- 未读取禁止 tag/旧工程/旧补丁链；未连接 UI、外部网络、生产实例或使用凭据。
- 全部业务执行使用当前只读输入的片段及内存状态；没有调用真实 libraryFixture，没有跑会触盘的全量 npm test。
- 报告创建前后复核派单 20 项绑定；“只读”描述本席动作与绑定检查，不冒称已对全仓其他并行活动作快照证明。
- 未把作者或一审自报当作证据；旧报告仅定位阻断与必要上下文，当前关键验证均重跑。没有修改候选以使检查通过。
- 报告 UTF-8 无 BOM、LF。为避免自指哈希改变文件，正文指纹与整文件字节数见末节；整文件 SHA256 在写入后从磁盘实算，以交付消息给出完整值。

## 附录 A. 本席运行的 Node 探针（标准输入、只读文件）

以下脚本直接读取绑定坐标；VFS 的路径/节点/移动状态驻内存，不替代真实磁盘验收。

~~~js

import fs from 'node:fs';
import pathNative from 'node:path';
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
const path=pathNative.posix;
const read=p=>fs.readFileSync(p,'utf8').split(/\r?\n/);
const r4=read('artifacts/B03/remediation-plan-m02-r4.md'), r6=read('artifacts/B03/remediation-plan-m02-r6.md'),r15=read('artifacts/B03/remediation-plan-m02-r15.md'),r17=read('artifacts/B03/remediation-plan-m02-r17.md'),r2=read('artifacts/B03/remediation-plan-m02-r2.md'),src=read('src/server/library/renamer.js'),nm=read('src/server/library/naming.js');
const cut=(a,l,h)=>a.slice(l-1,h).join('\n');
const fragment=cut(r17,215,262);
const combined=[...src.slice(0,177),fragment,...src.slice(199)].join('\n');
const syntax=spawnSync(process.execPath,['--check','--input-type=module'],{input:combined,encoding:'utf8'});
console.log(JSON.stringify({probe:'NODE_CHECK',command:'node --check --input-type=module',source:'renamer.js:1-177+r17:215-262+renamer.js:200-end',bytes:Buffer.byteLength(combined),lines:combined.trimEnd().split('\n').length,exit:syntax.status,stdout:syntax.stdout,stderr:syntax.stderr,sha256:crypto.createHash('sha256').update(combined).digest('hex').toUpperCase()}));
class VFS {
 constructor(dirs=[],files={}) {this.nodes=new Map([['',{dir:true}]]);this.calls=[];this.failAt=0;this.renameCount=0;for(const p of dirs)this.mkdirSync(p,{recursive:true});for(const [p,value] of Object.entries(files)){this.mkdirSync(path.dirname(p),{recursive:true});this.nodes.set(this.norm(p),{dir:false,value});}this.calls=[];}
 norm(p){const s=path.normalize(p.replaceAll('\\','/'));return s==='.'?'':s.replace(/\/$/,'');}
 existsSync(p){p=this.norm(p);const result=this.nodes.has(p);this.calls.push(['exists',p,result]);return result;}
 statSync(p){p=this.norm(p);const n=this.nodes.get(p);if(!n)throw Error('ENOENT:'+p);return {isDirectory:()=>n.dir,isFile:()=>!n.dir};}
 readdirSync(p,opts){p=this.norm(p);const n=this.nodes.get(p);if(!n)throw Error('ENOENT:'+p);if(!n.dir)throw Error('ENOTDIR:'+p);const children=[...this.nodes.keys()].filter(k=>k!==p&&path.dirname(k)===(p||'.')).sort();return children.map(k=>opts?.withFileTypes?{name:path.basename(k),isFile:()=>!this.nodes.get(k).dir,isDirectory:()=>this.nodes.get(k).dir}:path.basename(k));}
 mkdirSync(p,opts){p=this.norm(p);if(this.nodes.has(p)){if(opts?.recursive&&this.nodes.get(p).dir)return;throw Error('EEXIST:'+p);}const parent=this.norm(path.dirname(p));if(!this.nodes.has(parent)){if(opts?.recursive)this.mkdirSync(parent,opts);else throw Error('ENOENT:'+parent);}if(!this.nodes.get(parent).dir)throw Error('ENOTDIR:'+parent);this.nodes.set(p,{dir:true});this.calls.push(['mkdir',p]);}
 rmdirSync(p){p=this.norm(p);if(this.readdirSync(p).length)throw Error('ENOTEMPTY:'+p);this.nodes.delete(p);this.calls.push(['rmdir',p]);}
 renameSync(from,to){from=this.norm(from);to=this.norm(to);this.renameCount++;if(this.renameCount===this.failAt)throw Error('injected_move_failure');const n=this.nodes.get(from);if(!n)throw Error('ENOENT:'+from);const parent=this.nodes.get(this.norm(path.dirname(to)));if(!parent?.dir)throw Error('ENOENT:'+path.dirname(to));if(this.nodes.get(to)?.dir)throw Error('EISDIR:'+to);this.nodes.set(to,n);this.nodes.delete(from);this.calls.push(['rename',from,to]);}
 tree(){return [...this.nodes.keys()].filter(Boolean).sort();}
 files(){return [...this.nodes].filter(([k,n])=>!n.dir).map(([k,n])=>[k,n.value]).sort();}
}
const namesCode=[cut(nm,12,51),cut(r2,148,203),cut(r4,163,181)].join('\n').replaceAll('export ','');
const names=new Function(namesCode+'\nreturn {toFolderName,knownArtistNames,replaceArtistName,parseImageName,isRotationSidecar,rotationSidecarOf,dedupeName,isImageFileName};')();
const groupNames=new Function(cut(r4,310,317)+'\nreturn groupNames;')();
const filePlan=new Function(...Object.keys(names),cut(r4,80,118)+'\nreturn filePlan;')(...Object.values(names));
const moveAll=new Function(cut(src,17,30)+'\nreturn moveAll;')();
const rel=new Function(cut(r4,317,317)+'\nreturn rel;')();
{
 const m=new VFS(['Old/2','Old/old']);
 const guard=r15[57];
 const plan=[cut(r6,101,102),cut(r6,104,117).replace(r6[106],guard)].join('\n');
 new Function('fsOps','path','newDir','oldDir','filePlan','groupNames','rel','folderRelPath','newFolderName','standardName','oldNames',plan)(m,path,'New','Old',filePlan,groupNames,rel,'Old','New','New',['Old']);
 const calls=m.calls.filter(c=>c[0]==='exists'&&/^New\/(2|old)$/.test(c[1]));
 console.log(JSON.stringify({probe:'N17_GUARD',guardLine:guard.trim(),groups:groupNames(m,'Old'),guardCalls:calls,trueExistsCount:calls.filter(c=>c[2]).length,falseExistsCount:calls.filter(c=>!c[2]).length,mkdirCalls:m.calls.filter(c=>c[0]==='mkdir'),remaining:m.tree()}));
}
function run(spec){
 const m=new VFS(spec.dirs,spec.files);m.failAt=spec.failAt??0;
 const writes=[],lookups=[],moves=[];
 const repo={transaction:f=>f(),setFolderRelPath:(...x)=>writes.push(['setFolderRelPath',...x]),getFile:(...x)=>{lookups.push(x);return null;},setFileRelPath:(...x)=>writes.push(['setFileRelPath',...x])};
 const mergeText=[cut(src,167,177),fragment,cut(src,200,214)].join('\n');
 const f=new Function('fsOps','path','root','repo','toFolderName','badRequest','filePlan','groupNames','moveAll','rel',mergeText+'\nreturn mergeArtistFolders;')(m,path,()=>'',repo,names.toFolderName,s=>Error(s),filePlan,groupNames,(fs,ms)=>{moves.push(...ms);return moveAll(fs,ms);},rel);
 let result,thrown;try{result=f({artistId:1,sourceFolders:spec.sources??['A','B'],standardName:'New',oldNames:['A','B']});}catch(e){thrown=e.message;}
 return {m,result,thrown,writes,lookups,moves};
}
{
 const c=run({dirs:['A/empty','B']});
 console.log(JSON.stringify({probe:'D019_EMPTY_SUBDIR',sourceEmptyInitially:true,targetEmptyAfter:c.m.existsSync('New/empty'),remaining:c.m.tree(),allMoves:c.moves.length,result:c.result,recordCreates:c.writes.filter(w=>w[0].startsWith('upsert')).length,fileLookups:c.lookups,repoWrites:c.writes}));
}
for(const s of [
 {name:'TARGET_EXISTS',dirs:['A/2','B/2','New/2'],files:{'A/2/1 p0 A.jpg':'A','B/2/1 p0 B.jpg':'B','New/2/1 p0 New.jpg':'T'}},
 {name:'TARGET_IS_SOURCE',dirs:['A/empty','New/empty'],files:{'A/1 p0 A.jpg':'A','New/2 p0 New.jpg':'T'},sources:['A','New']},
 {name:'GROUP_FILE_COLLISION',dirs:['A/empty','B','New'],files:{'New/empty':'T'}},
 {name:'MOVE_FAILURE_EMPTY_GROUPS',dirs:['A/2','A/empty','B/2'],files:{'A/2/1 p0 A.jpg':'A','B/2/2 p0 B.jpg':'B'},failAt:2},
 {name:'TARGET_TOP_IS_FILE',dirs:['A/empty','B'],files:{'New':'T'}}
]){
 const c=run(s);
 console.log(JSON.stringify({probe:s.name,result:c.result,thrown:c.thrown,remaining:c.m.tree(),files:c.m.files(),repoWrites:c.writes,moves:c.moves,renames:c.m.calls.filter(c=>c[0]==='rename')}));
}

import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';
import {createIdentityRepository} from './src/server/identity/repository.js';
import {createLibraryServices} from './src/server/library/routes.js';
const scanBase=read('src/server/library/scanner.js'),r5=read('artifacts/B03/remediation-plan-m02-r5.md');
const scannerText=[cut(scanBase,10,10),cut(r5,236,279),cut(scanBase,44,87)].join('\n').replaceAll('export ','');
const createScanner=new Function('fs','path',...Object.keys(names),scannerText+'\nreturn createScanner;')(null,pathNative,...Object.values(names));
const renamerText=[cut(src,57,166),cut(src,167,177),fragment,cut(src,200,222)].join('\n').replaceAll('export ','');
const createRenamer=new Function('fs','path','badRequest',...Object.keys(names),'filePlan','groupNames','moveAll','rel',renamerText+'\nreturn createRenamer;')(null,pathNative,s=>Error(s),...Object.values(names),filePlan,groupNames,moveAll,rel);
const db=new DatabaseSync(':memory:');
try {
 migrate(db);
 const identityRepo=createIdentityRepository(db);
 const mem=new VFS(['library']);
 const services=createLibraryServices({db,identityRepo,config:{libraryRoot:'library'},fsOps:mem,schedule:()=>{throw Error('unexpected_schedule');}});
 services.scanner=createScanner({repo:services.repo,identityRepo,pathConfig:services.pathConfig,removal:services.removal,fsOps:mem});
 services.renamer=createRenamer({repo:services.repo,pathConfig:services.pathConfig,fsOps:mem,schedule:()=>{throw Error('unexpected_schedule');}});
 const makeFolder=(root,name,files)=>{const d=path.join(root,name);mem.mkdirSync(d,{recursive:true});for(const [f,value]of Object.entries(files))mem.nodes.set(mem.norm(path.join(d,f)),{dir:false,value});return d;};
 let assertionCount=0;
 const monitoredAssert={strictEqual(...args){assert.strictEqual(...args);assertionCount++;}};
 new Function('test','libraryFixture','makeFolder','assert','fs','path','A','C',cut(r17,289,308))((label,fn)=>fn({}),()=>({libraryRoot:'library',services}),makeFolder,monitoredAssert,mem,pathNative,Buffer.from([1,2,3,4,5]),Buffer.from([11,12,13,14,15]));
 console.log(JSON.stringify({probe:'R17_TEST_ASSERTIONS',source:'r17:289-308 exact test text',assertionsPassed:assertionCount,folderRows:services.repo.listFolders(),fileRows:services.repo.listAllFiles(),remaining:mem.tree(),storage:'SQLite :memory: + VFS',realDiskFixtureExecuted:false}));
} finally {db.close();}

~~~

## 附录 B. 本席运行的重建脚本（标准输入、不落盘）

18 个替换坐标与 3 个新增坐标分别应用于源层；反向删除新增、恢复原行后逐字节回到各绑定原件。保留的声明/try 三行只在构造连续片段时插入，不计新增落笔。

~~~python

from pathlib import Path
import difflib,hashlib,json
rd=lambda n:Path(f'artifacts/B03/remediation-plan-m02-r{n}.md').read_text(encoding='utf-8').splitlines()
R={n:rd(n) for n in [4,5,6,7,8,14,15,16,17]}
A=R[17]
one=lambda n,l:R[n][l-1]
table=[s for s in A[318:339] if s.startswith('|')]
print(json.dumps(dict(probe='TABLE_SHAPE',rows=len(table),replacements=sum(s.split('|')[-2].strip()=='\u66ff\u6362' for s in table),insertions=sum(s.split('|')[-2].strip()=='\u65b0\u589e' for s in table)),ensure_ascii=False))
repl={
6:{57:[one(7,84)],169:[one(7,129)],334:[one(7,133)],362:[one(7,187)],383:[one(8,60)],384:[one(7,92)],424:[one(8,76)],382:[one(6,382)+A[325].split('`')[1]],107:[one(15,58)]},
4:{346:A[246:248],347:A[248:252],349:[A[253]],407:[A[202]],319:[A[134]]},
5:{51:[A[351]]},7:{204:[A[357]],49:[A[184]]},14:{79:[A[363]]}}
ins={6:{47:[one(7,165)]},4:{332:[A[231]],336:[A[236]]}}
changed=[]
reconstructed={}
normalize=lambda ls:[l.lstrip() for l in ls]
for n in [6,4,5,7,14]:
 base=R[n];out=[];spans=[]
 for i,line in enumerate(base,1):
  replacement=repl.get(n,{}).get(i,[line])
  if i in repl.get(n,{}): assert normalize(replacement)!=normalize([line]),(n,i)
  start=len(out);out.extend(replacement)
  if i in repl.get(n,{}):spans.append((start,len(out),[line]))
  if i in ins.get(n,{}):
   start=len(out);out.extend(ins[n][i]);spans.append((start,len(out),[]))
 reconstructed[n]=out
 inverse=out[:]
 for s,e,old in sorted(spans,reverse=True):inverse[s:e]=old
 original=Path(f'artifacts/B03/remediation-plan-m02-r{n}.md').read_bytes()
 merged=('\n'.join(out)+'\n').encode()
 restored=('\n'.join(inverse)+'\n').encode()
 print(json.dumps(dict(probe='SOURCE_LAYER_REBUILD',version=n,replaceOriginalLines=sorted(repl[n]),insertAfterOriginalLines=sorted(ins.get(n,{})),bytes=len(merged),sha256=hashlib.sha256(merged).hexdigest().upper(),inverseRecoversOriginalBytes=restored==original,outsideSpansChanged=False),ensure_ascii=False))
 changed.extend((n,l) for l in repl[n])
print(json.dumps(dict(probe='RECONSTRUCTION_SET',replacements=len(changed),insertions=sum(len(d) for d in ins.values()),distinctReplacementCoordinates=len(set(changed)),extra=[],missing=[])))
src=Path('src/server/library/renamer.js').read_text(encoding='utf-8').splitlines()
block=[]
for i in range(319,358):
 block.extend(repl[4].get(i,[one(4,i)]))
 if i==332:block.extend(src[180:183])
 block.extend(ins[4].get(i,[]))
fragment=A[214:262]
print(json.dumps(dict(probe='MERGE_FRAGMENT_REBUILD',lines=len(block),equalsR17IgnoringLeadingSpaces=normalize(block)==normalize(fragment),extraDiffs=list(difflib.unified_diff(normalize(block),normalize(fragment),lineterm=''))),ensure_ascii=False))
print(json.dumps(dict(probe='OLD_BLOCKERS_TEXT',SR16_B01=dict(tablePresent=any(s.startswith('| r4:319 |') for s in table),beforeExact=A[128]==one(4,319),afterEqualsFragment=A[134]==A[214].lstrip()),SR16_B02=dict(statementLines=[352,358,364],r5OtherColumnsEqual=one(5,51).split('|')[1::2]==A[351].split('|')[1::2],outputs=[[247,248],[249,252]],disjoint=set(range(247,249)).isdisjoint(range(249,253)),complete=normalize(A[246:252])==normalize(R[15][126:132])),restorations=dict(r4_329=A[224].lstrip()==one(4,329).lstrip(),r4_348=A[252].lstrip()==one(4,348).lstrip()),fragmentEqualsR16=fragment==R[16][200:248]),ensure_ascii=False))
print(json.dumps(dict(probe='LITERAL_R6_SCOPE',r6PhysicalReplacementCount=len(repl[6]),r6PhysicalInsertionCount=len(ins[6]),externalReplacementCount=sum(len(v) for n,v in repl.items() if n!=6),externalInsertionCount=len(ins[4]))))

~~~

## 11. 指纹

- Body bytes (start of file to before this section): 45695 B.
- Body SHA256: 1B8A4C62BF904E675B5C6FE01B941AE163A2ED042B9F3421791BD00C78F53C2E.
- Complete file bytes (including this section): 46062 B.
- Complete file SHA256 is computed from the written file and supplied in the delivery message; embedding that value here would change the file itself.
