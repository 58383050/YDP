
# B03 / M2 整改方案 r16 独立二审报告

SECOND_REVIEW_FAIL

DECISION: FAIL

ISSUES: SR16-B01（r16:201、304—329，唯一落笔表漏列 r4:319）；SR16-B02（r16:313—317，替换块及三条声明行不能唯一机械落笔）。

REQUIRED_CHANGES: 登记实际改变的标题注释；确定 r4:346—347 到新落实块的唯一映射；给 r5:51、r7:204、r14:79 各自完整的改后行，同步唯一落笔表和合计。不能只补“已闭合”声明。

EVIDENCE: 绑定复算、两个旧阻断探针、区间拼接语法检查、逐行差异、内存 SQLite 测试断言、原件和覆盖检查，均由本席独立执行。

NOTES: 两项旧功能阻断均 PASS；本次 FAIL 来自施工文本无法满足其“唯一权威、表外逐字不动”的机械重建约束。局部探针通过不等于产品编码或验收已经完成。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

## 0. 绑定与方法

日期：2026-11-06。rN 指 artifacts/B03/remediation-plan-m02-rN.md，FR16 为一审 r16，SR14 为二审 r14。行号均为绑定文件的物理行；内存合并坐标另标。

首先确认指定报告不存在。19 项文件字节/SHA256 全部匹配；fill.json 采用用户明确给出的更正值，实算与该更正值一致，未触发 BLOCKED。下表为本席实算全值：

| 文件 | 实算字节 | 实算 SHA256 全值 | 比对 |
|---|---:|---|---|
| artifacts/B03/remediation-plan-m02-r16.md | 27786 | EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B | MATCH |
| artifacts/B03/remediation-plan-m02-first-review-r16.md | 25921 | C3231B3BABFF0D7E11E01D11AA037C67E31D5F6CC458EAF693C36D155FF980E8 | MATCH |
| artifacts/B03/remediation-plan-m02-r15.md | 21154 | 94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668 | MATCH |
| artifacts/B03/remediation-plan-m02-first-review-r15.md | 34749 | D9507DB0FCAF2DD181C3F7F4D32937A8014154D002C10398EE273DB859DF62E4 | MATCH |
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

r16、FR16、SR14 全文读取；继承落点回查 r15/r14/r8/r7/r6/r5/r4/r2，读取指定源码、测试、夹具、D019，以及必要的 repository/scanner/装配/path-config/db 职责。FR16 的 PASS 只用于定位主张，不作通过依据。

脚本通过标准输入运行，未创建临时文件。文件系统模型驻内存；具体测试断言另配真实 SQLite :memory:。没有运行会创建真实临时目录的 libraryFixture。附录保留本席完整探针源码及提取坐标。

## 1. 问一：两个旧阻断是否消除 —— PASS

### SR14-B01：PASS

有效守卫取 r15:58，经 r16:44、333 保留。提取 r6:101—102、104—117，唯一替换 r6:107；groupNames 取 r4:310—316。输入 Old/2、Old/old，New 起初不存在。

~~~json
{"probe":"N17_GUARD","guardLine":"if (group !== '') fsOps.mkdirSync(dstGroup);","groups":["","2","old"],"guardCalls":[],"trueExistsCount":0,"falseExistsCount":0,"mkdirCalls":[["mkdir","New"],["mkdir","New/2"],["mkdir","New/old"]],"remaining":["New","New/2","New/old","Old","Old/2","Old/old"]}
~~~

守卫确为 if (group !== '') fsOps.mkdirSync(dstGroup);。顶层为空字符串时为假，2/old 时为真，两个方向均可达；已经没有 dstGroup 的 exists 查询。New 刚建、直接子目录名唯一、实际 moveAll 在规划后执行，故直接建立非空组符合既有保证。没有为已保证的不变量再加校验。

### SR14-B02：PASS

按 r16:201—248 重建 merge 段，与现盘前置/提交/catch 拼成可调用函数；filePlan 取 r4:80—118，groupNames 同上，moveAll 取现盘 :17—30。输入 A/empty 空、B 空、New 尚不存在。

~~~json
{"probe":"D019_EMPTY_SUBDIR","sourceEmptyInitially":true,"targetEmptyAfter":true,"remaining":["New","New/empty"],"allMoves":0,"result":{"ok":true,"moved":0,"target":"New","isTargetSource":false,"conflicts":[]},"recordCreates":0,"fileLookups":[],"repoWrites":[["setFolderRelPath",1,"New"]]}
~~~

allGroups 包含 empty；步序一建立 New/empty，随后源清理删除源空组。空组的 filePlan 无项，不进 allMoves/relUpdates，没有 empty 文件查询/更新，没有新增 folder/file 行。唯一 repo 写为既有画师目录行路径更新。D019:42 的目录保留与 :36 的目录不入库在此样例都成立；具体测试还用真实内存 SQL 复核，见问四。

以上结果由当前绑定片段自行重跑，不采信作者或一审自报，不沿用旧 PASS。

## 2. 问二：落笔集合能否机械重建 —— FAIL

r16:300 定义底本为“r6 全文（含 r5:51 继承的 r4 §2.2 合并形态）与相关在档声明行”；:325 明定注释内容也计入表，仅前导空格不单独登记；:329 又要求表外逐字相同。因此不能只数 20 个表行。

本席以 r6 为物理底本，先构造可确定部分；r4/r5/r7/r14 继承内容用各自原坐标比较，未把这些外部行冒称 r6 的物理行。

### 2.1 表内 20 行逐行差异核对

| 序 | r16 表行 | 原落点 | 改后内容摘要/实际取值 | 能否机械取值 |
|---:|---:|---|---|---|
| 1 | 304 | r6:57 | “另 6 个”改 8；取 r7:84 | 整行可取 |
| 2 | 305 | r6:169 | L80 删除短语、L84 字面收窄；r7:129 | 整行可取 |
| 3 | 306 | r6:334 | L80/L84 归属更正；r7:133 | 整行可取 |
| 4 | 307 | r6:362 | 断言引用串拆开，避免自指；r7:187 | 整行可取 |
| 5 | 308 | r6:383 | 数值改 8、删失实括注；r8:60 | 整行可取 |
| 6 | 309 | r6:384 | 核验行数值改 8；r7:92 | 整行可取 |
| 7 | 310 | r6:424 | 集合数值改 8、删失实括注；r8:76 | 整行可取 |
| 8 | 311 | r6:382 | 原行尾追加表内历史引文勘误 | 拼接唯一 |
| 9 | 312 | r6:107 | 单条件守卫；r15:58 | 整行可取 |
| 10 | 313 | r4:346 | 删除“无文件不建组”例外，指向 r15 §2.2 改后落实块 | 与下一行同指整块，输出区间未分配 |
| 11 | 314 | r4:347 | 删除 per-move mkdir，改统一建组 | 与上一行同指整块，输出区间未分配 |
| 12 | 315 | r5:51 | 限定“保留（逐字不动）”的范围 | 只有释义，无完整改后行 |
| 13 | 316 | r7:204 | N-17“不改 doRename”增加 r6:107 例外 | 旧守卫引文和“不碰”历史叙述的去留未逐字定 |
| 14 | 317 | r14:79 | “代码形态零改动”增加例外 | 只有释义，所引连续旧串并不存在 |
| 15 | 318 | r6 原 L48 之前 | 覆盖表新增版本头登记行；r7:165 | 整行可取 |
| 16 | 319 | r4:332 后、保留 try 之内 | 新增 allGroups 声明；r16:218 | 整行可取 |
| 17 | 320 | r4:336 后 | 新增 allGroups.add(group)；r16:223 | 整行可取 |
| 18 | 321 | r4:349 | 源清理注释改 renamer.js:195—199；r16:240/:85 | 整行可取 |
| 19 | 322 | r7:49 | 去掉 L107 的逐字保留、限定例外；r16:171 | 机械变换精确相等 |
| 20 | 323 | r4:407 | 删除“仅当有文件落组”括注；r16:189 | 机械变换精确相等 |

表数据行确为 20，性质栏为替换 17、新增 3；这只证明表内数量，不证明它覆盖实际变更。

可确定的 r6 物理部分独立重建：

~~~json
{"probe":"R6_PORTION_DIFF","replaced_original_lines":[57,107,169,334,362,382,383,384,424],"insert_before_original_line":48,"merged_bytes":61725,"merged_sha256":"D59353D24B0605FB4CB7C716A78ED4622E58C15BA495034D6AC4300D2647F50D","inverse_recovers_r6":true}
~~~

删除新增行、换回九个原行，精确恢复 r6 原字节。该哈希仅属于 r6 物理部分，不能冒称全部继承内容已形成唯一总稿。

### 2.2 表外漏项 SR16-B01

比较 r4:319—357 与 r16:201—248，去前导空格；把现盘 :181—183 的 allMoves/relUpdates/try 按 r16:254 识别为保留三行，不误算新增。实际差异分组如下：

| 原坐标 | 实际改后 | §4 覆盖 |
|---|---|---|
| r4:319 | 标题改“移动规划与合并段”，替换和保留区间全部更新 | **未列** |
| r4:332 后 | 新增 allGroups 声明 | 有 |
| r4:336 后 | 新增 allGroups.add | 有 |
| r4:346—347 | 两行变为 r16:233—238 六行：两行说明、四行落实循环 | 两行同指整块，映射未定 |
| r4:349 | 源清理注释坐标更新 | 有 |

关键逐字差异：

~~~text
r4:319（去前导空格）:
// mergeArtistFolders 移动规划段（替换 r2 :178—192；:166—177 前置与 :193 之后 moveAll/回退口径不变）

r16:201（去前导空格）:
// mergeArtistFolders 移动规划与合并段（替换 renamer.js:178—199；:178 之前前置与 :200 之后提交/回退口径不变）
~~~

这不是空格差异，也不是只留在改前引文里：r16:201 是承诺可直接落笔的片段首行，:110 也明确给它“标题整行”改后文本。§4 没有 r4:319，也没有覆盖它的范围条目。表外逐字不动被候选自身否证。按当前逐原行/新增落点口径，至少还缺这一个替换落点；本席不擅自为作者填写另一个最终总数。

特别核查：

~~~json
{"r4_329_equals_r16_211":true,"r4_348_equals_r16_239":true,"header_r4_319_equals_r16_201":false}
~~~

r4:329 的行尾注释已恢复；r4:348 也恢复为无新行尾注释的 moveAll 行。两处在排除前导空格后逐字相同，不进表成立。

### 2.3 非唯一替换 SR16-B02

r5:51 原行是合并完整形态的表行，第三列仍称 groupNames/groupTaken/takenFor/rel/源清理“形态不变”。r16:315 只限定保留范围，没有给完整表行。

r7:204 原行同时含：
- “N-17 明确不改”；
- 旧双条件守卫的代码引文；
- “属 r4 在档文本、一审 §7 N-17 列为后续清理项，本轮不碰”；
- “不得因它改动 doRename 形态”。

r16:316 及 r15:69 只给“除 r6:107 本行外”的限定说明，没有逐字确定这些部分的去留。把限定加在尾部、整行改写、保留历史代码引文，均会得到不同字节，不能产生唯一合并稿指纹。

r14:79 实际为：

~~~text
- 代码形态、5 处 `[选择]`、断言语义、seq 覆盖零改动。
~~~

r16:317 所引“代码形态零改动”在这条原行内作为连续串的命中数为 0；回读 r15:70 仍是描述性收窄，未给完整改后行。不能把语义可理解等同于可机械替换。

r16:313—314 又把两个原行分别指向同一“改后落实块”。直接使用 §2.1 整片段当然可以运行，但逐表项落笔时要明确两个原行各对应哪些输出，或合为一个精确范围替换，不能每行各插入一次整块。

FR15:181、228 已把三条整行缺失列为不能开工的原因；FR16:182 又列为 N-05，却没有出现消除该事实的新整行文本。本席按本次明确的机械重建要求判 FAIL，不以一审定性代替当前证据。

## 3. 问三：区间片段能否直接落笔 —— PASS（语法及所核边界）

取现盘 :1—177 + r16:201—248 + 现盘 :200 起，内存拼接后通过标准输入送 node --check --input-type=module：

~~~json
{"probe":"NODE_CHECK","source":"renamer.js:1-177+r16:201-248+renamer.js:200-end","bytes":11374,"lines":248,"exit":0,"stdout":"","stderr":"","sha256":"2EC416FBD6DBF225EDF738AA9B5EC5514FF94D18EDCD810AE50C82E6AA813F64"}
~~~

本席使用 LF 标准输入，不采用一审临时 CRLF 文件的字节数；没有创建 .mjs 文件。

try 位于替换区间，catch 位于现盘 :208 的保留段。r16:248 的右括号关闭源清理循环，随后接保留的 repo.transaction，最后由原 :208 的 catch 配对。片段自己不含 catch 是区间替换的必然结果，拼接后不存在 try 无 catch 的语法缺陷。

语法检查不证明符号已装配：完整运行还需有效继承链的 groupNames/rel、r4 filePlan、r2/r4 naming。行为探针已提取并装配这些依赖。仅将这一段落到未整改现盘不能冒称全部产品候选已可运行。

指定边角实跑：

~~~json
{"probe":"TARGET_EXISTS","result":{"ok":true,"moved":2,"target":"New","isTargetSource":false,"conflicts":[]},"remaining":["New","New/2","New/2/1 p0 New.jpg","New/2/2 p0 New.jpg","New/2/3 p0 New.jpg"],"contents":[["New/2/3 p0 New.jpg","T"],["New/2/1 p0 New.jpg","A"],["New/2/2 p0 New.jpg","B"]],"repoWrites":[["setFolderRelPath",1,"New"]],"moves":[{"from":"A/2/1 p0 A.jpg","to":"New/2/1 p0 New.jpg"},{"from":"B/2/2 p0 B.jpg","to":"New/2/2 p0 New.jpg"}]}
{"probe":"TARGET_IS_SOURCE","result":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"remaining":["New","New/1 p0 New.jpg","New/2 p0 New.jpg","New/empty"],"contents":[["New/2 p0 New.jpg","T"],["New/1 p0 New.jpg","A"]],"repoWrites":[["setFolderRelPath",1,"New"]],"moves":[{"from":"A/1 p0 A.jpg","to":"New/1 p0 New.jpg"}]}
{"probe":"GROUP_FILE_COLLISION","result":{"ok":false,"moved":0,"error":"ENOTDIR:New/empty"},"remaining":["A","A/empty","B","New","New/empty"],"contents":[["New/empty","T"]],"repoWrites":[],"moves":[]}
{"probe":"MOVE_FAILURE_EMPTY_GROUPS","result":{"ok":false,"moved":0,"error":"injected_move_failure"},"remaining":["A","A/2","A/2/1 p0 A.jpg","A/empty","B","B/2","B/2/2 p0 B.jpg","New","New/2","New/empty"],"contents":[["B/2/2 p0 B.jpg","B"],["A/2/1 p0 A.jpg","A"]],"repoWrites":[],"moves":[{"from":"A/2/1 p0 A.jpg","to":"New/2/1 p0 New.jpg"},{"from":"B/2/2 p0 B.jpg","to":"New/2/2 p0 New.jpg"}]}
{"probe":"TARGET_TOP_IS_FILE","thrown":"target_is_not_directory"}
~~~

- 目标目录已存在：takenFor 在规划期读原有文件名，递归 mkdir 对已有组幂等；保留 T 并合入 A/B。
- 源即目标：isSelf 为真实几何事实，已稳定 no-op 文件不移自身，源清理跳过目标，空组保留。
- 目标既有文件与组同名：takenFor 的 readdir 遇文件在规划期抛错，catch 返回失败，未移动、未改库、未覆盖。没有隐式改组名或展平。
- moveAll 第二次 rename 失败：唯一 moveAll 把第一项退回；源清理和 repo.transaction 不执行。New/2、New/empty **保留**，现盘 catch 只在目标根为空时删除根；有子目录则根非空。不能声称所有本轮组目录均回滚。该边界仅登记 N-03，不新增回滚要求。
- 目标根是文件：原 :173—174 前置在 try 之前抛 target_is_not_directory，行为不是 catch 返回 ok:false；这是保留前置的既有契约。

本问题的 PASS 不豁免问二的落笔集合缺口。

## 4. 问四：测试断言是否真实反映规则 —— PASS（有限覆盖）

r16:274—293 的三个 assert 检查返回值、路径存在和 DB 行数，都是可观察结果；没有断言内部 Set、循环次数、helper 名称或源码字符串。

renamer.test.js:3—7 已导入 test/assert/fs/path/libraryFixture/makeFolder，:9—11 定义 A/B/C；_fixture:32—53 返回 libraryRoot/services，:76—82 定义 makeFolder。assert.strictEqual 在 node:assert/strict 可用。未发现不可用符号。

本席执行该段测试原文，采用内存文件系统、真实 SQLite :memory:、真实 migrate/repository/identity repository/服务装配；scanner 使用 r5:236—279 的有效 scanFolderFiles，renamer/naming 使用与问一同源的有效片段。用内存适配替代真实夹具磁盘创建，未改源文件。

~~~json
{"probe":"R16_TEST_ASSERTIONS","assertions":"3 passed","folderRows":[{"artist_id":1,"rel_path":"标准名"}],"fileRows":[{"id":1,"artist_id":1,"rel_path":"标准名/144510338 p0 标准名.jpg","present":1,"owned":1}],"emptyExists":true,"storage":"real SQLite :memory: + MemFS","fixtureExecuted":false}
~~~

句柄推演：

1. _fixture:36—44 的 identityRepo 和 services.repo 由同一个 db 装配；routes:16 创建 repo；repository:7—9 每次查询 db.prepare，没有另一个连接快照。
2. 测试先只扫描“旧名”，得到 artistId=1、一个 folder 和一个 file；“旧名_副本”在扫描后创建，没有第二条已登记 folder。合并更新既有行，folder 行数仍 1。
3. 查询在同步测试回调中完成；_fixture:49—52 的 t.after 才关闭 db。断言不访问关闭句柄。
4. merge 不走 renameArtistFolder 的 pending/retry；fixture 未注入 scheduleRecurring，r2:269—275/:308 有效契约不注册周期任务。因此本测试不产生 db.close 后访问句柄的周期回调；不能把一次性 schedule 与周期句柄混为一谈。

没有发现这段断言因夹具/句柄而必错。但是 listFolders().length 不变只能证明 artist_folder 行数没变，不能独证 D019:36。误增 local_file 的 empty 行，或错误替换一条记录而保持总数，长度断言仍可能通过；它也不能证明目录不是展示单位。r16:264 如将该断言视为 D019:36 的完整证明，范围过宽。

本轮空目录存在主断言成立，另有真实 SQL 结果和调用路径证实该样例没有 empty 记录。完整产品验收仍须看文件记录与展示消费的可观察结果，不能由一个 folder 长度断言替代。此限制只登记 N-01，不增加产品机制。

## 5. 问五：是否引入新问题 —— FAIL（施工文本层）

| 检查面 | 独立结论 |
|---|---|
| 新公开面 | PASS：allGroups/groupTaken/takenFor 均局部；groupNames/rel 文件内私有；继承 knownArtistNames export 有 filePlan 实调用方 |
| 新产品文件/执行器 | PASS：既有 renamer.js、既有 integration 测试；文档 delta 不作为 runtime 补丁装载 |
| 兼容层/旁路/后置迁移 | PASS：步序一替代 per-move mkdir，没有叠加另一移动器；moveAll 仍唯一移动和回退实现 |
| 不可达分支/重复校验 | PASS：dstGroup exists 删除；真实顶层分流两个方向可达；takenFor 在规划期对非空组存在/不存在均可达 |
| 死存储 | PASS：旧 taken 声明由区间替换消除；allGroups/allMoves/relUpdates/groupTaken 均被消费 |
| 两套计数 | 字面 PASS：旧“改动仅三处”在有效替换文本删除，r16:327 为唯一总量；但唯一总量仍需与实际落点一致 |
| 同一事实相反表示 | FAIL：表外逐字不动与 r4:319 实际改变并存；三条声明只有释义，不能形成唯一字节候选（SR16-B01/B02） |

takenFor('') 的存在检查在该调用上恒真，但同一函数面向所有组，非空组可真可假；没有新增一个仅服务恒真输入的独立分支。allGroups 保存目录形态（含空组），groupTaken 保存每组文件名占用，两者用途与消费不同，不判重复事实存储。

r7:49、r4:407 改后行已独立做机械变换比较，精确相等；两处相反旧约束已明确限定。r6:70/:334 的历史不变措辞由 r16:329 限定效力；不因留档物理存在再开阻断。

## 6. 问六：能否放行产品编码 —— FAIL，不能

本轮具体缺失为：

1. SR16-B01：把 r4:319 → r16:201 的标题整行替换纳入 §4，或给出确实不改该行内容的最终片段。当前“整段可直接落笔”与“表外逐字不动”不能同时照做。同步唯一合计，不另起第二套计数。
2. SR16-B02：给 r5:51、r7:204、r14:79 各一条完整改后行；明确原行哪些部分保留/删除。r7 的历史守卫引文及“不碰”叙述须有唯一去留，r14 应针对真实原行施改，不能仅给一个原文不存在的连续替换串。
3. SR16-B02：确定 r4:346—347 到 r16:233—238 的单一映射，可用精确范围或分别给不重叠输出，避免两个表项各插入一次整块。

这些是施工文本缺失，不是要求另一句“已闭合”，不要求新模块、补丁文件、迁移、回滚代码或重写已正确的守卫/组形态算法。FR16 的 N-05 定性不能补出缺失整行。应形成明确新内容候选后按项目要求回一审、一审 PASS 且候选一致再二审。

## 7. 覆盖、校验与五项表态

从 ledger/rules.jsonl 选 seq 565—593，按 index-1 回只读 GM_F02.json 比较完整 record；另核 fill.json 的 id/状态：

~~~json
{"probe":"SEQ_COVERAGE","seqs":[565,566,567,568,569,570,571,572,573,574,575,576,577,578,579,580,581,582,583,584,585,586,587,588,589,590,591,592,593],"source_record_equal":true,"fill_ids_equal":true,"selected_statuses":["未实现"],"batch_rows":196,"all_statuses":["未实现"]}
~~~

D019:36/:42 按原件核对；没有改裁定或受保护判定。先检查指定脚本无文件写入调用，再实跑：

~~~text
node tools/verify-batch-plan.mjs
exit 0; PASS V1–V7

node tools/verify-schedule.mjs
exit 0; PASS SCHEDULE（55 项 / 1120 条）

node tools/verify-batch-table.mjs B03
exit 0; PASS T1—T7
统计：未实现 196
PASS BATCH-TABLE B03

node --test tests/unit/library/domain-boundary.test.js
tests 3; pass 3; fail 0
~~~

覆盖校验和现盘静态边界测试不替代未来产品验收。

| 最高要求 | 本席表态 | 证据和限制 |
|---|---|---|
| 1. 功能完整 | FAIL（施工候选可重建、可验证性尚未齐备） | 旧功能阻断均 PASS，seq 无丢失；唯一落笔集合尚不能产出完整确定候选 |
| 2. 模块化 | PASS（所核方案职责） | 领域片段脱离 UI 在内存执行，边界测试 3/3；未新增反向依赖 |
| 3. 禁止补丁套补丁 | PASS（所核产品形态） | 各职责保持单一实现，组落实替代旧建目录口；无 runtime 补丁叠加/旁路/迁移 |
| 4. 禁止给不存在的东西加判定、校验 | PASS（本轮所核改动） | 冗余守卫删除，无新增假公开面、死 taken、不可达顶层分流或假想回退 |
| 5. 必须留下良好的修改空间 | FAIL（施工文本一致性） | 实际变更不在唯一集合；释义仍需编码席补决定，表与内容不机械对应 |

五项没有同时成立。局部算法或覆盖 PASS 不能抵消施工文本缺口。

## 8. 非阻断登记（只登记）

| 编号 | 事实 | 本轮处理 |
|---|---|---|
| N-01 | folder 行数不变只覆盖部分 D019:36 | 已界定证明范围，不新增产品机制 |
| N-02 | r16:211 恢复注释仍用 r2 坐标，:296 把片段指到 §2.2，实际在 §2.1 | 坐标/可读性遗留 |
| N-03 | moveAll 失败后新建空组保留，文件已退回，未提交 repo | 已贴真实状态，不要求新回滚机制 |
| N-04 | 目标组同名文件会安全失败；目标根文件在 try 外抛错 | 已区分行为，不增加自动改名/展平/兼容层 |
| N-05 | r16:333“不改 r6:107”与表内替换原行措辞有张力 | 结合 r15 守卫定稿读取，不增加独立阻断 |
| N-06 | §2.1 是区间替换，完整运行仍依赖有效继承的命名和分组改法 | 语法通过不冒称全部候选已运行 |

本报告 N 编号与各前审分别编号。问二的实际漏项和非唯一替换已经列为阻断，不再按建议重复处置。

## 9. 只读声明与报告指纹

- 唯一创建文件为 artifacts/B03/remediation-plan-m02-second-review-r16.md；初查不存在，写前再查，并以独占新建方式打开。
- 未修改任何既有 src/tests/ledger/tools/_intake/sources/artifacts 文件；未写临时脚本、临时目录、合并稿、会话文件或附属报告。
- 内存文件系统不触盘；SQL 使用 :memory:。未运行真实 libraryFixture、全量 npm test、UI、网络或生产访问。
- 未读取旧工程、禁止 tag 或历史会话；未创建子代理或启动其他 GPT 会话，不伪称经外部 session_id 续接。
- 未采信作者或一审自报。初次文本重建因控制台编码使内联中文变问号，该次指纹废弃；之后明确 UTF-8 输入并从绑定文件抽取加注，重算和逆向恢复，报告只采用成功结果。
- 创建前后复核 19 项绑定；“未修改”说明本席动作和绑定检查，不声称对全仓外部并行活动作快照证明。
- 使用 stop-that-shit 的 review 指引；只读边界来自本任务，不声称 Hook 强制拦截。
- UTF-8 无 BOM、LF。报告完整字节数：36649 B。整文件 SHA256 落盘后实算，随交付消息给出完整 64 位值；不将含哈希字段的文件自身哈希嵌回自身而再次改变字节。

## 附录 A：完整探针源码

以下 Node 脚本经标准输入运行。只读绑定输入，文件系统节点和 SQL 均驻内存；业务片段由绑定文件坐标提取。模型覆盖直接子项枚举、文件移动与目录操作，不替代真实磁盘集成验收。

~~~js

import fs from 'node:fs';
import pathNative from 'node:path';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
const path=pathNative.posix;
const read=p=>fs.readFileSync(p,'utf8').split(/\r?\n/);
const r4=read('artifacts/B03/remediation-plan-m02-r4.md'),r6=read('artifacts/B03/remediation-plan-m02-r6.md'),r15=read('artifacts/B03/remediation-plan-m02-r15.md'),r16=read('artifacts/B03/remediation-plan-m02-r16.md'),src=read('src/server/library/renamer.js'),nm=read('src/server/library/naming.js'),r2=read('artifacts/B03/remediation-plan-m02-r2.md');
const cut=(a,start,end)=>a.slice(start-1,end).join('\n');
const fragment=cut(r16,201,248);
const combined=[...src.slice(0,177),fragment,...src.slice(199)].join('\n');
const checked=spawnSync(process.execPath,['--check','--input-type=module'],{input:combined,encoding:'utf8'});
console.log(JSON.stringify({probe:'NODE_CHECK',source:'renamer.js:1-177+r16:201-248+renamer.js:200-end',bytes:Buffer.byteLength(combined),lines:combined.trimEnd().split('\n').length,exit:checked.status,stdout:checked.stdout,stderr:checked.stderr,sha256:crypto.createHash('sha256').update(combined).digest('hex').toUpperCase()}));
class MemFS{
 constructor(dirs=[],files={}){
  this.nodes=new Map([['',{dir:true}]]);this.calls=[];this.failAt=0;this.renames=0;
  for(const d of dirs)this.mkdirSync(d,{recursive:true});
  for(const [f,c] of Object.entries(files)){this.mkdirSync(path.dirname(f),{recursive:true});this.nodes.set(this.n(f),{dir:false,content:c});}
  this.calls=[];
 }
 n(p){const v=path.normalize(p);return v==='.'?'':v.replace(/\/$/,'');}
 existsSync(p){p=this.n(p);const v=this.nodes.has(p);this.calls.push(['exists',p,v]);return v;}
 statSync(p){p=this.n(p);const v=this.nodes.get(p);if(!v)throw new Error('ENOENT:'+p);return {isDirectory:()=>v.dir,isFile:()=>!v.dir};}
 readdirSync(p,opt){
  p=this.n(p);const v=this.nodes.get(p);if(!v)throw new Error('ENOENT:'+p);if(!v.dir)throw new Error('ENOTDIR:'+p);
  const keys=[...this.nodes.keys()].filter(k=>k!==p&&path.dirname(k)===(p||'.')).sort();
  const names=keys.map(k=>({name:path.basename(k),isDirectory:()=>this.nodes.get(k).dir,isFile:()=>!this.nodes.get(k).dir}));
  return opt?.withFileTypes?names:names.map(e=>e.name);
 }
 mkdirSync(p,opt){
  p=this.n(p);if(this.nodes.has(p)){if(opt?.recursive&&this.nodes.get(p).dir)return;throw new Error('EEXIST:'+p);}
  const parent=this.n(path.dirname(p));
  if(!this.nodes.has(parent)){if(opt?.recursive)this.mkdirSync(parent,opt);else throw new Error('ENOENT:'+parent);}
  if(!this.nodes.get(parent).dir)throw new Error('ENOTDIR:'+parent);
  this.nodes.set(p,{dir:true});this.calls.push(['mkdir',p]);
 }
 rmdirSync(p){p=this.n(p);if(this.readdirSync(p).length)throw new Error('ENOTEMPTY:'+p);this.nodes.delete(p);this.calls.push(['rmdir',p]);}
 renameSync(from,to){
  from=this.n(from);to=this.n(to);this.renames++;
  if(this.renames===this.failAt)throw new Error('injected_move_failure');
  const v=this.nodes.get(from);if(!v)throw new Error('ENOENT:'+from);
  const parent=this.nodes.get(this.n(path.dirname(to)));if(!parent?.dir)throw new Error('ENOENT:'+path.dirname(to));
  if(this.nodes.get(to)?.dir)throw new Error('EISDIR:'+to);
  this.nodes.set(to,v);this.nodes.delete(from);this.calls.push(['rename',from,to]);
 }
 tree(){return [...this.nodes.keys()].filter(k=>k!=='').sort();}
 contents(){return [...this.nodes.entries()].filter(([k,v])=>!v.dir).map(([k,v])=>[k,v.content]);}
}
const namesCode=[cut(nm,12,51),cut(r2,148,203),cut(r4,163,181)].join('\n').replaceAll('export ','');
const names=new Function(namesCode+'\nreturn {toFolderName,knownArtistNames,replaceArtistName,parseImageName,isRotationSidecar,rotationSidecarOf,dedupeName};')();
const groupNames=new Function(cut(r4,310,316)+'\nreturn groupNames;')();
const filePlan=new Function(...Object.keys(names),cut(r4,80,118)+'\nreturn filePlan;')(...Object.values(names));
const moveAll=new Function(cut(src,17,30)+'\nreturn moveAll;')();
const rel=(folder,group,name)=>group===''?folder+'/'+name:folder+'/'+group+'/'+name;
const guardLine=r15[57];
const planning=[cut(r6,101,102),cut(r6,104,117).replace(r6[106],guardLine)].join('\n');
{
 const mem=new MemFS(['Old/2','Old/old']);
 const groups=groupNames(mem,'Old');
 new Function('fsOps','path','newDir','oldDir','filePlan','groupNames','rel','folderRelPath','newFolderName','standardName','oldNames',planning)(mem,path,'New','Old',filePlan,groupNames,rel,'Old','New','New',['Old']);
 const guardCalls=mem.calls.filter(c=>c[0]==='exists'&&/^New\/(2|old)$/.test(c[1]));
 console.log(JSON.stringify({probe:'N17_GUARD',guardLine:guardLine.trim(),groups,guardCalls,trueExistsCount:guardCalls.filter(c=>c[2]).length,falseExistsCount:guardCalls.filter(c=>!c[2]).length,mkdirCalls:mem.calls.filter(c=>c[0]==='mkdir'),remaining:mem.tree()}));
}
function mergeCase({dirs,files={},sources=['A','B'],failAt=0}){
 const mem=new MemFS(dirs,files);mem.failAt=failAt;
 const writes=[],updateCalls=[],moves=[];
 const repo={upsertFolder(...a){writes.push(['upsertFolder',...a]);},upsertFile(...a){writes.push(['upsertFile',...a]);},transaction(fn){fn();},setFolderRelPath(...a){writes.push(['setFolderRelPath',...a]);},getFile(...a){updateCalls.push(a);return null;},setFileRelPath(...a){writes.push(['setFileRelPath',...a]);}};
 const mergeSource=[cut(src,167,177),fragment,cut(src,200,214)].join('\n');
 const recordingMoveAll=(f,ms)=>{moves.push(...ms);return moveAll(f,ms);};
 const merge=new Function('fsOps','path','root','repo','toFolderName','badRequest','filePlan','groupNames','moveAll','rel',mergeSource+'\nreturn mergeArtistFolders;')(mem,path,()=>'',repo,names.toFolderName,s=>new Error(s),filePlan,groupNames,recordingMoveAll,rel);
 const result=merge({artistId:1,sourceFolders:sources,standardName:'New',oldNames:['A','B']});
 return {mem,result,writes,updateCalls,moves};
}
{
 const c=mergeCase({dirs:['A/empty','B']});
 console.log(JSON.stringify({probe:'D019_EMPTY_SUBDIR',sourceEmptyInitially:true,targetEmptyAfter:c.mem.existsSync('New/empty'),remaining:c.mem.tree(),allMoves:c.moves.length,result:c.result,recordCreates:c.writes.filter(w=>['upsertFolder','upsertFile'].includes(w[0])).length,fileLookups:c.updateCalls,repoWrites:c.writes}));
}
for(const spec of [
 {name:'TARGET_EXISTS',dirs:['A/2','B/2','New/2'],files:{'A/2/1 p0 A.jpg':'A','B/2/2 p0 B.jpg':'B','New/2/3 p0 New.jpg':'T'}},
 {name:'TARGET_IS_SOURCE',dirs:['A/empty','New/empty'],files:{'A/1 p0 A.jpg':'A','New/2 p0 New.jpg':'T'},sources:['A','New']},
 {name:'GROUP_FILE_COLLISION',dirs:['A/empty','B','New'],files:{'New/empty':'T'}},
 {name:'MOVE_FAILURE_EMPTY_GROUPS',dirs:['A/2','A/empty','B/2'],files:{'A/2/1 p0 A.jpg':'A','B/2/2 p0 B.jpg':'B'},failAt:2},
 {name:'TARGET_TOP_IS_FILE',dirs:['A/empty','B'],files:{'New':'T'}}
]){
 try{const c=mergeCase(spec);console.log(JSON.stringify({probe:spec.name,result:c.result,remaining:c.mem.tree(),contents:c.mem.contents(),repoWrites:c.writes,moves:c.moves}));}
 catch(e){console.log(JSON.stringify({probe:spec.name,thrown:e.message}));}
}

import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';
import {createIdentityRepository} from './src/server/identity/repository.js';
import {createLibraryServices} from './src/server/library/routes.js';
MemFS.prototype.n=function(p){const v=path.normalize(p.replaceAll('\\','/'));return v==='.'?'':v.replace(/\/$/,'');};
const r5=read('artifacts/B03/remediation-plan-m02-r5.md');
const scannerBase=read('src/server/library/scanner.js');
const scannerCode=[cut(scannerBase,10,10),cut(r5,236,279),cut(scannerBase,44,87)].join('\n').replaceAll('export ','');
const namingAll=new Function(namesCode+'\nreturn {toFolderName,knownArtistNames,replaceArtistName,parseImageName,isRotationSidecar,rotationSidecarOf,dedupeName,isImageFileName};')();
const createCandidateScanner=new Function('fs','path',...Object.keys(namingAll),scannerCode+'\nreturn createScanner;')(null,pathNative,...Object.values(namingAll));
const candidateFactory=[cut(src,57,166),cut(src,167,177),fragment,cut(src,200,222)].join('\n').replaceAll('export ','');
const createCandidateRenamer=new Function('fs','path','badRequest',...Object.keys(namingAll),'filePlan','groupNames','moveAll','rel',candidateFactory+'\nreturn createRenamer;')(null,pathNative,s=>new Error(s),...Object.values(namingAll),filePlan,groupNames,moveAll,rel);
const mem=new MemFS(['library']);const db=new DatabaseSync(':memory:');migrate(db);
const identityRepo=createIdentityRepository(db);
const services=createLibraryServices({db,identityRepo,config:{libraryRoot:'library'},fsOps:mem,schedule:()=>{throw Error('unexpected scheduled retry');}});
services.scanner=createCandidateScanner({repo:services.repo,identityRepo,pathConfig:services.pathConfig,removal:services.removal,fsOps:mem});
services.renamer=createCandidateRenamer({repo:services.repo,pathConfig:services.pathConfig,fsOps:mem,schedule:()=>{throw Error('unexpected scheduled retry');}});
const makeMemoryFolder=(root,name,files)=>{const d=path.join(root,name);mem.mkdirSync(d,{recursive:true});for(const [f,c]of Object.entries(files))mem.nodes.set(mem.n(path.join(d,f)),{dir:false,content:c});return d;};
const t={};const fakeTest=(label,fn)=>fn(t);
new Function('test','libraryFixture','makeFolder','assert','fs','path','A','C',cut(r16,274,293))(fakeTest,()=>({libraryRoot:'library',services}),makeMemoryFolder,assert,mem,pathNative,Buffer.from([1,2,3,4,5]),Buffer.from([11,12,13,14,15]));
console.log(JSON.stringify({probe:'R16_TEST_ASSERTIONS',assertions:'3 passed',folderRows:services.repo.listFolders(),fileRows:services.repo.listAllFiles(),emptyExists:mem.existsSync('library/'+String.fromCodePoint(0x6807,0x51c6,0x540d)+'/empty'),storage:'real SQLite :memory: + MemFS',fixtureExecuted:false}));
db.close();

~~~
