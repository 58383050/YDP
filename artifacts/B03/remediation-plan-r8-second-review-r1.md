# B03 整改方案增补 r8 独立二审 r1

审核日期：2026-11-05。角色：唯一 Codex 独立只读二审；未参与方案编写或整改，未创建子代理或启动其他审核会话。行号为 UTF-8 文本按 LF 分行的一基行号。先完成哈希、grep、复放和自建探针，再编写本报告。

## 1. 候选绑定哈希表

开工第一轮先实算派单所列文件；全部一致后继续核 r8 §1.1 其余绑定项。下表为本席从磁盘实算的字节数、SHA256 与原始 LF 数，审核只绑定这些字节。r6/r5/r4 的派单缩写已用 r8 §1.1 全值核对，未以缩写替代全哈希。

| 文件（报告/方案相对 artifacts/B03/；源码保留根路径） | 字节 | SHA256 | LF 字节数 | 比对 |
|---|---:|---|---:|---|
| remediation-plan-r8.md | 47640 | C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475 | 393 | MATCH |
| remediation-plan-r8-first-review-r1.md | 32283 | 76FDA9696DF4802E3B9A77CEEE73EF56D562969C7A923B413B61796D25A96244 | 180 | MATCH |
| remediation-plan-r7.md | 58609 | 7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E | 545 | MATCH |
| remediation-plan-r7-second-review-r1.md | 25106 | B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0 | 282 | MATCH |
| remediation-plan-r7-first-review-r1.md | 29266 | 261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62 | 129 | MATCH |
| remediation-plan-r6.md | 32493 | DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275 | 238 | MATCH |
| remediation-plan-r6-first-review-r1.md | 21549 | 072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817 | 117 | MATCH |
| remediation-plan-r5.md | 54131 | 77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307 | 649 | MATCH |
| remediation-plan-r5-first-review-r1.md | 21313 | 9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71 | 112 | MATCH |
| remediation-plan-r4.md | 40316 | 39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB | 347 | MATCH |
| remediation-plan-r4-second-review-r1.md | 35226 | D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C | 405 | MATCH |
| code-second-review-r1.md | 31737 | DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB | 356 | MATCH |
| candidates/m01-tree.txt | 4132 | 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7 | 40 | MATCH |
| src/server/identity/binding.js | 13504 | DAE86A0885D29199CAA7720235FD8CFAEFD29472A699F1CFD159915AA594F7C7 | 283 | MATCH |
| src/server/identity/names.js | 4577 | 95A8FA1091BBF3489B402654BE98B4A55032554CCB38186CABABA9A9F56CAF56 | 104 | MATCH |
| src/server/identity/repository.js | 11251 | CDC38D96EA71665AF9A401C996765498E65ACFF73AA6B67842402E5713C90E73 | 260 | MATCH |
| src/server/db/migrations/001_identity.sql | 2801 | 269B8946C2F432D508A2EF7E3A19E298A7CB84CC6035EE42412C3E232B61FA38 | 56 | MATCH |

以上 17 份文件均经严格 UTF-8 解码，UTF-8 BOM=false、CR=0；有换行均为 LF。r8 为 393 行、末尾 LF；候选清单为 40 个 LF、41 个逻辑条目，末尾无 LF。清单中 41 项源码、测试、配置逐项重算：41 MATCH、0 mismatch；4 份 import 源文件不只是按尺寸核对。

运行环境：Node v24.21.0，node:sqlite DatabaseSync(':memory:') 可用。git status --porcelain 实测共 80 行；限制到 src/tests 为：
~~~text
?? src/
?? tests/
~~~
src/、tests/ 下以「 M 」开头的条目数为 0。因为整体未跟踪，不能单凭这个数字证明字节未变；本席同时核了候选清单全部 41 项。没有把全仓 80 行误报为只有两行。

本席只写本报告。未改 r4—r8、既有报告、清单、src/tests、ledger、02、_intake；未读取 .codebuddy-accounts、历史会话、旧工程或禁止的 tag；未连接生产实例、数据库或凭据。全部仿真脚本从 stdin 执行，只创建进程内 SQLite :memory:，未落盘脚本、数据库或修补文件。

## 2. 结论

**DECISION: PASS（方案层终审）。**

**ISSUES: none（阻断项）。REQUIRED_CHANGES: none。**

R7SR-01、R7SR-02 在当前 r8 全文中均已如实收口。r8 将“键保存着什么”“名称行是否证伪”“读取时解析结果”“下一次重算结果”区分清楚；也将第二次请求的 P_REAL 与账号实际保存的空显示名区分清楚。独立复放、独立插桩和原件核验支持此结论，一审 PASS 没有被用作这些事实的证明。

**PASS 只收口本单方案层。代码候选仍绑定 code-second-review-r1.md（31737 B / DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB）的 FAIL；其 R2C-01—04 不因本报告转 PASS。** 本报告不宣布 196 条实现通过或 B03 完成。之后施工产生新候选，仍须重新绑定并依项目规定完成代码一审、二审。

## 3. 必判项 A—E

| 项 | 本席独立核验 | 判定 |
|---|---|---|
| A：R7SR-01 消退路径及边界 | r8:304—311 补入 (c) 证伪排除，写明键存续不等于参与解析，并同步覆盖 r7:460/469。T1 键仍 1、行标记 1、解析 null；T2/T3/T4 分别由 p 改名、apply、d 改名触发重算，均排除陈旧 y。P3 与新 y 账号探针证明绑定只改来源、不立即改标准名。 | 符合 |
| B：R7SR-02 入参与落库现名 | r8:331—340 明确 P_REAL 为被忽略的入参；T6 幂等分支 setSourceName/updateAccount/addAccount/reassignAccount 均 0 次。返回行、账号行显示名及来源解析值均空，标准名 null；事件为 binding_confirmed/idempotent。全文 grep 未见肯定性残留。 | 符合 |
| C：复放、候选与证据一致 | r7 三块 js 三个独立 Node 进程均 exit 0；41 行三方两两相等；r8 own-probes 全部 10 行逐字相等；完整 57 行 stdout 亦相等。41 项候选哈希无变化、源文件无改动。 | 符合 |
| D：完整性、重算时点、覆盖指针 | (a) MERGE/REPLACE 覆写、缺席键清空；(b) 新建/改判入册登记；(c) 证伪排除，均有探针。restoreAlias 与 setCurrentName 清除证伪为逆路径。当前工程无画师合并/拆分、无删除名称行能力。r7:460/469/487 及继承的 r4—r6 作废行号均实读核对。 | 符合 |
| E：五项、三个选择及不处理边界 | A 不回清、B 登记空名、C 只登记不重算未改选；新增内容为既有行为取证和说明，没有新产品决定、公开面、断言、校验或通过条件。§5 的非阻断、撤销项及挂账均守住。五项逐条结论见 §7。 | 符合 |

判据回 02 原件，本席直接读取：
- _intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F01.json：list[4]=GM-005、[13]=GM-090、[14]=GM-130、[19]=GM-213、[25]=GM-243、[26]=GM-294、[27]=GM-295。名称优先级、最新 YWiki、旧名检索和悬停保留的有效要求均未被 r8 扩写或减损；r5 错索引仍由 r6 §0.3 勘误，不改原件。
- G_CURRENT_EFFECTIVE_CLEAN.json:477/480：G-CAND-78（seq 72）。逐字核对证伪状态、搜索/身份辅助排除、原始记录留存和可纠正边界。r5:370 的排除证伪是已有设计，r8 未发明“离场即删除来源”的新规则，也未借邻近规则锁定未决事项。
- AGENTS.md §4.4 的选择要求和顶部五项。方案说明本身不成为规则通过条件。

机械校验在报告落盘前独立运行，三命令均 exit 0：
~~~text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条）
PASS BATCH-TABLE B03
~~~
结构测试 node --test tests/unit/identity/import-graph.test.js：4 tests、4 pass、0 fail，exit 0。其作用仅是实际 import 关系的结构核查；不替代功能、性能、恢复或 196 条逐条验收。

## 4. 逐句核真表

### 4.1 r8 全文和新增行为说明

| 编号 | r8 位置／可核事实 | 本席证据及判定 |
|---|---|---|
| S01 | :3—61、§0 绑定、第五层 delta、只改三处、A/B/C 不改选 | §1 全哈希相符；将 §0.2 与 r7 §0.2 及 r4—r6 被引用原行逐项对照。三处替换确是行为说明，无新产品改法。符合。 |
| S02 | :69—111、§1 哈希与 grep 事实 | 表内 11 份绑定文件及 4 份 import 全值实算一致；binding.js 三方法 grep=0；真实空值、幂等分支、证伪写入和 r5:370 均逐行核。相关措辞限度见 §6。符合。 |
| S03 | :113—289、三段脚本和既有输出不变 | 三块各自 exit 0；独立复放 == r7 §1.4 == r8:222—262；own-probes 10 行及整体 stdout 57 行逐字相等。不是只抽对 FR6-01 两行。符合。 |
| S04 | :297—302、FR6-01 的陈旧高优先级名压制低优先级名 | clearOnLeave=false 得 Y_OLD，true 得 P_NEW；Y2 低优先级离场场景两边均 Y2，未将单场景推广成全部来源。符合。 |
| S05 | :304、“下一次既有重算时”解析态决定压制，键存续不等于参与解析 | T1 中 keyBefore=keyNow=1、rowIsFalsified=1、resolvedY=null，而 currentNameStill=Y_OLD。证伪使读取即时排除，物化标准名尚待重算。符合。 |
| S06 | :306、(a) MERGE/REPLACE 覆写或重建 | A-merge-truth→Y_MERGED；A-replace-truth→Y_FRESH；A-replace-absent 的 y:null→P_SNAP。A-merge-empty 也证明 falsy 被跳过；它属于相同 MERGE 路径，不是另一个新机制。符合，所引替代模型的证据语义限度见 §6。 |
| S07 | :307、(b) 新同来源账号登记且绑定不重算 | B-new-y-account 在绑定时来源已 Y_REAL、标准名仍 Y_OLD，下一次 p 改名后变 Y_REAL。P3 绑定时来源 P_REAL2、标准名 null，下一次重算才为 P_REAL2。符合。 |
| S08 | :307、“账号再次入册”的既有改判范围 | B-reassign-return：created=false、账号回到 A，登记落定后的 Y_OLD，而非请求中 IGNORED_RETURN_INPUT；下一次重算仍 Y_OLD。入册是登记机会，不保证输入与旧值不同或立即解除影响。r8 以总判据及 P3 边界限定，没有声称幂等分支也登记。符合。 |
| S09 | :308、(c) falsifyAlias 把名称行标记，读取返回 null | 调用真实 names.js:70—78，真实仓储 :99—101；T1 排除行为与 r5:370 一致。改的是名称行标记，非来源键。符合。 |
| S10 | :308—309、任意来源下一次既有重算解压制 | T2（p 改名）、T3（apply 中仍保留陈旧 y 同名引用）、T4（d 改名）都不再选 Y_OLD。T3 特别保持 y 原键 1 且证伪标记 1，未以删键掩盖排除路径。r8 的 A-falsify 五个关键值及完整 JSON 逐字复现。符合。 |
| S11 | :311、r7:460 非穷尽、r7:469 同步收口，不以 selfheal 证明穷尽 | 原行与覆盖表相符；r8 新增 (c) 和重算时点总判据，覆盖原错误概括；不再以键存在推出必然压制。符合。 |
| S12 | :326—331、同画师同 platform+accountUid 提前返回 | binding.js:101—104 原行实读；T6 created=false、事件详情 idempotent。该分支在 addAccount/reassignAccount 之前返回。符合。 |
| S13 | :333—335、P_REAL 被忽略；不 setSourceName，也不 updateAccount | T6 四方法计数均 0；返回行和数据库账号行显示名均空，来源仍空。两项后果同时成立，旧 R7SR-02 失实说法没有保留成肯定判断。符合。 |
| S14 | :336、来源解析为空、falsy 跳过、标准名 null | B-account-actual 和 T6 直接打印；resolveStandardName 的 names.js:8—11 原行支持。属于该具体空名场景，不是“所有无有效输入都会清空已存标准名”的新主张。符合。 |
| S15 | :338、“P_REAL 从未落库” | 限定到 §3.2 的这一次幂等请求，返回行/账号行均空，事实成立；之后另一次 rename 会写入 P_REAL 的场景在 :340 已明确区分。无肯定性残留；措辞范围登记为非阻断。 |
| S16 | :340、幂等不自愈；rename/apply 两条已展示的真值写入可自愈 | 两条 selfheal 复放分别为 P_REAL/P_APPLY；P3 新账号只登记，不能当作立即恢复标准名。未给幂等分支新增更新。符合，绝对化措辞按继承口径限定。 |
| S17 | :313—347、职责/单权威/不新增判定的自证 | 既定设计中写/读/重算仍各归既有职责；当前 baseline 与模型目标已区分，未把 binding.js 三方法 0 命中当成来源登记已实现的证据。无环测试及纯内存复放支持模块化。符合；简写依赖链见 §6。 |
| S18 | :351—377、§4 覆盖声明与 §5 本轮不处理 | r7:460/469/487 真正存在且对应失实原句；r4—r7 哈希未变，旧作废行号未增减。NF7SR-01…08、撤销项、挂账没有进入施工改法；新 P3 取证是说明既有边界。符合。 |
| S19 | :381—393、五项表态和代码 FAIL 限定 | 表态适用于本单方案；结尾明确保留代码二审 FAIL、重绑定和后续两审。没有把本单 PASS 写成 B03 完成。符合。 |

上述“任意来源”核验针对已经存在有效低优先级来源、且重算时该名称行仍被证伪的原场景；读取总判据并未承诺删除已存标准名或自动触发重算。restore 后再次参与解析亦由“重算时点”限定。没有据这些边界要求增加产品逻辑。

### 4.2 原样复放实测

本席从绑定 r7 的三个 js 块提取代码，分别通过 stdin 喂给三个 node --input-type=module 进程。A/D/E、r6 场景和 FR6 场景在第一个进程；B/C 各自进程，fs.readFileSync 内存模型不共享。三进程均 exit 0。

~~~text
block1 exit=0
block2 exit=0
block3 exit=0
{"blockCount": 3, "actualLines": 41, "r7Lines": 41, "r8Lines": 41, "actual_eq_r7": true, "actual_eq_r8": true, "r7_eq_r8": true}
ownExit=0 ownLines=10 ownExact=True
fullStdoutLines=57 fullStdoutExact=True
~~~

两条 541 输出的 Unicode 字符也核到 Y\u540d（Y名），不是控制台替换字符；三路 searches 均 [[1],[1],[1]]。逐字比较在 Python 中对 UTF-8 解码后的实际 stdout 完成，仅不计 Node 输出自带的末尾 LF；没有替换字段、空格、JSON 键序或姓名字符。

own-probes 的实际 10 行：
~~~text
A-falsify {"sourceYIdBefore":1,"sourceYIdAfter":1,"yAccountArtist":2,"oldArtist":1,"sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"currentName":"P_FINAL"}
B-account-actual {"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null}
P3-new-account {"before":{"sourceP":"","currentName":null},"skipped":false,"created":true,"after":{"sourceP":"P_REAL2","currentName":null}}
FR6-01 clearOnLeave=false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
FR6-01 clearOnLeave=true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}
FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}
FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}
A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}
A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}
~~~

### 4.3 自建探针实测与路径完整性

以下是本席自建的 14 个结果行，不是把一审的 S/T 探针结论当成测试结果。完整可复现脚本见附 B。
~~~text
T1-falsify-immediate {"keyBefore":1,"keyNow":1,"rowIsFalsified":1,"resolvedY":null,"currentNameStill":"Y_OLD"}
T2-next-rename {"keyNow":1,"resolvedY":null,"currentName":"P_RENAME"}
T3-next-apply {"keyNow":1,"rowIsFalsified":1,"resolvedY":null,"currentName":"P_VIA_APPLY"}
T4-next-third-source {"keyNow":1,"resolvedY":null,"sourceD":"D_NEW","currentName":"D_NEW"}
T5-restore-inverse {"before":{"resolvedY":null,"currentName":"P_AFTER"},"restoredBeforeRecompute":{"resolvedY":"Y_OLD","currentName":"P_AFTER"},"after":{"keyNow":1,"currentName":"Y_OLD"}}
A-replace-truth {"rawY":5,"resolvedY":"Y_FRESH","currentName":"Y_FRESH"}
A-replace-absent {"rawY":null,"resolvedY":null,"currentName":"P_SNAP"}
A-merge-truth {"rawY":5,"resolvedY":"Y_MERGED","currentName":"Y_MERGED"}
A-merge-empty {"rawY":5,"resolvedY":"","currentName":"P_STEP"}
B-new-y-account {"atBind":{"created":true,"resolvedY":"Y_REAL","currentName":"Y_OLD"},"after":"Y_REAL"}
B-reassign-return {"atBind":{"created":false,"accountArtist":1,"storedName":"Y_OLD","resolvedY":"Y_OLD","currentName":"Y_OLD"},"after":"Y_OLD"}
P3-next-recompute {"atBind":{"created":true,"resolvedP":"P_REAL2","currentName":null},"after":"P_REAL2"}
T6-idempotent-counts {"count":{"setSourceName":0,"updateAccount":0,"addAccount":0,"reassignAccount":0},"created":false,"returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null,"events":["manual","idempotent"]}
T7-setCurrent-inverse {"keyNow":1,"rowIsFalsified":0,"resolvedY":"Y_OLD","currentName":"Y_OLD"}
exit=0
~~~

(a)(b)(c) 完整性按当前能力核查，而非臆造未来路径：

| 可改变影响的事实 | 当前可达写点 | 与清单关系 |
|---|---|---|
| source_names 的键值改变或快照缺席 | 计划的 setSourceName MERGE、setSourceNames REPLACE；调用者为 apply、rename、writeBinding 的 addAccount/reassignAccount 后 | (a)/(b)，直接改值、空名 falsy、快照缺席均属这两种写入语义。 |
| 名称行从可用变证伪 | falsifyAlias→setAliasFalsified(true) | (c)。键不变但读取排除；随后任意既有重算读取同一权威。 |
| 名称行恢复可用 | restoreAlias→setAliasFalsified(false)，或既有 setCurrentName 将行恢复为 current/is_falsified=0 | 逆路径，不是消退遗漏；T5/T7 已复现再压制。 |
| kind/source 变化 | ensureName 命中不更新；setCurrentName 只改变生命周期/复原证伪；读取不排除 former | 本身不新增消退路径；若复原证伪属于上一行逆路径。 |
| 账号离场、归档、解绑 | 不回清 A；状态/归属变化不改旧画师来源引用 | 不单独造成消退；FR6-01 对照和候选源码支持。 |
| 删除名称行、改写名称行文本、迁移画师归属、合并/拆分画师 | 未发现当前产品能力：仓储/名称域/路由实读；全 src grep DELETE FROM artist_name、merge/split artist 函数均 0 命中。name 文本写入仅 INSERT，已有行不被重写为另一名字。 | 当前不可达，不为未来能力加第四路径、校验或回退。 |

“账号再次入册”可覆盖新建和改判，**入册不是必然产生不同值**。B-reassign-return 实测同值回册仍 Y_OLD；r8:304 和 :311 的解析态判据使这一点有明确边界。手动 renameArtist 直接设当前名是既有独立动作，不修改来源键；下一次既有来源重算仍由同一总判据决定。它不成为“证伪后仍会被 currentSourceNames 选中”的反例，也没有因本轮新增人工覆写层。

### 4.4 合并指针与不处理清单

| 指针 | 本席实读结果 |
|---|---|
| r7:460 | 理由 3 末句确为持续到 MERGE/REPLACE/再次入册；r8 §2.2 覆盖其持续条件，其前面 FR6-01 可观察差异仍成立。 |
| r7:469 | 确为“压制只在该来源下一次真值写入前存在”整条；r8 同步以 (a)(b)(c)+重算时点判据收口。 |
| r7:487 | 确含“账号现名 P_REAL 不进入标准名”；r8 §3.2 改为被忽略的请求入参和实际空显示名。 |
| r4:164、206—207、215、236、242、309 | 真实原行与 r7 §0.2 继承清单一致；由 r5 §5/§6/§7 替代，r8 未恢复这些失效断言。 |
| r5:408、410、415 | 分别对应落定值登记、只登记不重算、不回清；r6 A/B/C 标签仍对应原落点，r8 未改选。 |
| r6:156、161、183 | 随 A 标签收窄及两条旧行为后果由 r7 覆盖的关系仍在；r8 未重新授权旧失实陈述。 |
| r5:21、330 | GM-213 错索引由 r6 §0.3 指向 list[19]；r8 继承正确索引，没有修改原件。 |

NF7SR-01…08 逐项核查：
- 01：P3 仅用作既有“只登记、不重算”边界取证，未新增绑定重算或验收条件。
- 02：null 与删除键的存储态差异仍只登记，未改所选语义。
- 03：denyCandidate 显式独立建档经 writeBinding 的既有范围未删减或扩张。
- 04：r4 §6.1/§6.2 指针灰区未变，实际有效断言仍有 r5 入口，未因本轮遗漏。
- 05：来源留存/证伪短标签没有替代 02 原件或锁定离场清除。
- 06：证据只增不改的文档层数不等于增加产品权威实现；未加产品补丁层。
- 07：旧实测数字/措辞问题未要求回改既有报告或改变方案判据。
- 08：写入动机/真值过滤当然违法的过度论证仍只登记；本轮不据此改选或强加新行为。

NFR7-01…06、NFR6-01…03、撤销的 NFR4-02/03、NF4SR-01/02、r4 §7 的挂账均在 r8 §5 保留；未进入新增改法，未宣布锁定、已实现或验收通过。r8:369 引用 P3 的性质是本轮正文边界的取证，不是要求处理非阻断项。

## 5. 阻断项

**无。**

R7SR-01：已收口。名称行证伪与来源键保存态明确区分，(c) 及后续任意既有重算已由独立探针证实；r7:460/469 同步覆盖。

R7SR-02：已收口。P_REAL 是此次幂等请求入参，非账号现名；返回行/账号行显示名、来源键解析均空。不登记与不更新账号名两项后果均核真。

没有可由本席自跑脚本证伪的本轮实质行为错误、候选错配、未闭合旧阻断或新增未标工程决定。没有以一审 PASS、机械校验通过或“纯文字”性质豁免正文事实。

## 6. 非阻断项

以下按派单继承的措辞、指代、紧缩转述和引用语义口径登记，均不要求整改，不要求 r9。

| 编号 | 位置及事项 | 为什么不阻断 |
|---|---|---|
| NF8SR-01 | r8:338 “P_REAL 从未落库”、:340 “自愈仅经两条”属于强调性范围措辞；对应一审 NFR8-01 | 幂等这一具体请求的账号 display_name 确实未变；:340 另一次 rename 的真值写入已明确。P3 绑定本身仍不改标准名，r8:307 已写清后续重算边界。不是把入参再次肯定为落库现名。 |
| NF8SR-02 | 一审 NFR8-02：41 行块节号指代 | 实际逐字块是 r8 §1.3 的 :222—262；§1.4 是一致性确认表。实际块、r7 块和复放三方全等，定位明确，未造成缺证据或错绑定。 |
| NF8SR-03 | r8:30 的 git “仅两项”、:85 的计数紧缩；一审 :25 说“另 8 份”实际枚举 9 份；对应 NFR8-03/NF7SR-07 族 | r8:91 已限定 src/tests 相关，实际 80 行全仓状态不影响 src/tests 的 0 条 M；本席另核全部 41 项哈希。数字或短句不单独推翻已完整实算的候选绑定，也不采信其作为全仓零变更证据。 |
| NF8SR-04 | r8:306 用 clearOnLeave=true 替代模型佐“清掉键后取在册名”；对应 NFR8-04 | 输出真实，但它自身不能证明已选取 REPLACE 路径。本席 A-replace-absent 以所选模型得到 y:null/currentName=P_SNAP，独立补足行为核验；r8:311 已不把 selfheal 当穷尽证明。未改选。 |
| NF8SR-05 | restoreAlias/setCurrentName 复原证伪未列为“消退”路径；对应 NFR8-05 | T5/T7 证明是逆路径，恢复可用后可再压制。r8 的重算时点总判据覆盖，未承诺永久消退；无删除历史或绕过人工纠正的新行为。 |
| NF8SR-06 | r8:386、一审 :165 把依赖简写为 binding→repository→names | 字面箭头不等于实际 import 图；真实 binding→names、领域经 repo 对象访问仓储，repository→db，并不 import names。既有无环测试 4/4、本轮无依赖改变；此处按继承的说明措辞登记，不能用这条简写作为架构证据。 |

另外，r8:318/:347 等“同一事实不重复表述”的自证应理解为不增加产品事实权威，并非声称报告、摘要、探针输出不许重复引用。r8:358 说其余 r7 内容不变，其 §0 旧入口的效力由 r8:34/:56/:359 的更新入口限定；这类继承指代没有将 r7 三条被否定的陈述重新变成有效授权。NF7SR-08 的既有过度论证维持只登记，不扩大整改。

## 7. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| 项 | 本单方案层结论 | 独立依据 |
|---|---|---|
| 1 | PASS | 两项旧阻断完整收口，41 行、10 行和自建探针支持真实行为说明；继承的 seq/断言未减。机械覆盖仍为 1120 条全覆盖、B03 196 条一致。并未宣称 196 条实现通过。 |
| 2 | PASS | 来源登记/解析仍在仓储职责、重算在名称域、绑定经唯一登记路径；真实 import 图无环，领域在内存库脱离 UI 复放。本轮没有新增依赖或跨层职责。 |
| 3 | PASS | 同一来源事实仍以 id 引用一处表达，MERGE/REPLACE、读取、重算各在既定职责中；没有新增产品覆写链、旁路、兼容层或后置迁移。复放内存模型仅为方案验证，不作为交付产品实现。 |
| 4 | PASS | 空名、幂等返回、证伪排除均为真实输入/能力；没有为未来路径加守卫、回退、公开面或重复校验，也没有把新增探针落成产品断言。 |
| 5 | PASS | 本次修正限已有两个行为说明单元和三处锚点及其指针；A/B/C 不改选，产品模型不增加第二权威，未把挂账、撤销项或非阻断改法塞回施工。 |

五项同时成立才 PASS；不以“功能对”换“结构烂”，也不以“结构好”补“功能缺”。本表仅判本单方案层，代码候选继续 FAIL。

## 附 A：复放命令

在项目根目录执行。为避免 Windows 默认代码页影响，用 PowerShell 设置：
~~~powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
~~~
将以下 Python 块从 stdin 喂给 python -B -（PowerShell here-string 即可），不保存脚本文件。它只读绑定文件、启动三个内存复放进程和一个 own-probes 进程。

~~~python
from pathlib import Path
import re, subprocess, json, sys
sys.stdout.reconfigure(encoding='utf-8')
r7 = Path('artifacts/B03/remediation-plan-r7.md').read_text(encoding='utf-8')
r8 = Path('artifacts/B03/remediation-plan-r8.md').read_text(encoding='utf-8')
blocks = re.findall(r'\x60\x60\x60js\n(.*?)\n\x60\x60\x60', r7, re.S)
claim7 = re.findall(r'\x60\x60\x60text\n(.*?)\n\x60\x60\x60', r7, re.S)[0]
claim8 = re.findall(r'\x60\x60\x60text\n(.*?)\n\x60\x60\x60', r8, re.S)[0]
actual = []
for i, block in enumerate(blocks):
    if i:
        actual.append('===== SCRIPT ' + chr(65+i) + ' =====')
    p = subprocess.run(['node', '--input-type=module'], input=block,
                       encoding='utf-8', capture_output=True, check=True)
    print('block' + str(i+1) + ' exit=' + str(p.returncode))
    actual.extend(p.stdout.splitlines())
joined = '\n'.join(actual)
embed = claim8.split('----- 41 lines (verbatim) -----\n')[1].split('\n----- own probes -----')[0]
print(json.dumps(dict(blockCount=len(blocks), actualLines=len(actual),
    r7Lines=len(claim7.splitlines()), r8Lines=len(embed.splitlines()),
    actual_eq_r7=joined==claim7, actual_eq_r8=joined==embed, r7_eq_r8=claim7==embed)))
common = blocks[0].split("console.log('===== SCRIPT A =====');")[0]
ps = re.findall(r'\x60\x60\x60powershell\n(.*?)\n\x60\x60\x60', r8, re.S)[0]
probe = ps.split("$probe = @'\n")[1].split("\n'@")[0]
p = subprocess.run(['node', '--input-type=module'], input=common+probe,
                   encoding='utf-8', capture_output=True, check=True)
own = p.stdout.rstrip('\n')
print('ownExit=' + str(p.returncode), 'ownLines=' + str(len(own.splitlines())),
      'ownExact=' + str(own==claim8.split('----- own probes -----\n')[1]))
full = ['blockCount=3', 'actualLines=41', 'claimLines=41',
        'match41='+str(joined==claim7), '----- 41 lines (verbatim) -----'] + actual
full += ['----- own probes -----'] + own.splitlines()
print('fullStdoutLines='+str(len(full)), 'fullStdoutExact='+str('\n'.join(full)==claim8))
print('unicode541='+json.dumps([s for s in actual if ' 541 ' in s], ensure_ascii=True))
print(own)

~~~

## 附 B：本席自建探针完整脚本

同附 A 运行方式。公共模型按绑定 r7 从磁盘提取；新增部分为本席实际执行的探针。所有数据库仍为 :memory:；计数器仅包装当前进程内 repo 方法，未写入产品文件。

~~~python
from pathlib import Path
import re, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
raw = Path('artifacts/B03/remediation-plan-r7.md').read_text(encoding='utf-8')
common = re.findall(r'\x60\x60\x60js\n(.*?)\n\x60\x60\x60', raw, re.S)[0]
common = common.split("console.log('===== SCRIPT A =====');")[0]
probe = r"""import { falsifyAlias, restoreAlias, renameArtist } from './src/server/identity/names.js';
const out=(label,value)=>console.log(label,JSON.stringify(value));
function scenario(withD=false){
  const {db,repo}=freshReg(false),a=repo.createArtist(),b=repo.createArtist();
  const y=writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-1',displayName:'Y_OLD'}).account.id;
  const p=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_OLD'}).account.id;
  const d=withD?writeBinding(repo,{artistId:a,platform:'d',accountUid:'d-1',displayName:'D_OLD'}).account.id:null;
  writeBinding(repo,{artistId:b,platform:'y',accountUid:'y-1',displayName:'Y_OLD'});
  rename(repo,p,'P_NEW');
  const keys=()=>JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  return {db,repo,a,b,y,p,d,keys};
}
{
 const s=scenario();const {db,repo,a,p,keys}=s,id=keys().y;
 falsifyAlias(repo,id);
 out('T1-falsify-immediate',{keyBefore:id,keyNow:keys().y,rowIsFalsified:repo.getName(id).is_falsified,resolvedY:repo.currentSourceNames(a).y,currentNameStill:repo.currentName(a)});
 rename(repo,p,'P_RENAME');
 out('T2-next-rename',{keyNow:keys().y,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)});
 db.close();
}
{
 const {db,repo,a,keys}=scenario();falsifyAlias(repo,keys().y);
 apply(repo,a,{y:'Y_OLD',p:'P_VIA_APPLY'});
 out('T3-next-apply',{keyNow:keys().y,rowIsFalsified:repo.getName(keys().y).is_falsified,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)});
 db.close();
}
{
 const {db,repo,a,d,keys}=scenario(true);falsifyAlias(repo,keys().y);
 rename(repo,d,'D_NEW');
 out('T4-next-third-source',{keyNow:keys().y,resolvedY:repo.currentSourceNames(a).y,sourceD:repo.currentSourceNames(a).d,currentName:repo.currentName(a)});
 db.close();
}
{
 const {db,repo,a,p,keys}=scenario();const id=keys().y;
 falsifyAlias(repo,id);rename(repo,p,'P_AFTER');
 const before={resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)};
 restoreAlias(repo,id);
 const restoredBeforeRecompute={resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)};
 rename(repo,p,'P_AGAIN');
 out('T5-restore-inverse',{before,restoredBeforeRecompute,after:{keyNow:keys().y,currentName:repo.currentName(a)}});
 db.close();
}
for(const mode of ['replace-truth','replace-absent','merge-truth','merge-empty']){
 const {db,repo,a,p,keys}=scenario();
 if(mode==='replace-truth') apply(repo,a,{y:'Y_FRESH',p:'P_SNAP'});
 if(mode==='replace-absent') apply(repo,a,{p:'P_SNAP'});
 if(mode==='merge-truth'){repo.setSourceName(a,'y','Y_MERGED');rename(repo,p,'P_STEP');}
 if(mode==='merge-empty'){repo.setSourceName(a,'y','');rename(repo,p,'P_STEP');}
 out('A-'+mode,{rawY:keys().y??null,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)});
 db.close();
}
{
 const {db,repo,a,p}=scenario();
 const newY=writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-2',displayName:'Y_REAL'});
 const atBind={created:newY.created,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)};
 rename(repo,p,'P_STEP');
 out('B-new-y-account',{atBind,after:repo.currentName(a)});
 db.close();
}
{
 const {db,repo,a,y,p}=scenario();
 const back=writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-1',displayName:'IGNORED_RETURN_INPUT'});
 const atBind={created:back.created,accountArtist:repo.getAccount(y).artist_id,storedName:repo.getAccount(y).display_name,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)};
 rename(repo,p,'P_STEP');
 out('B-reassign-return',{atBind,after:repo.currentName(a)});
 db.close();
}
{
 const {db,repo}=freshReg(false),a=repo.createArtist();
 writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''});
 const r=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-2',displayName:'P_REAL2'});
 const atBind={created:r.created,resolvedP:repo.currentSourceNames(a).p,currentName:repo.currentName(a)};
 rename(repo,r.account.id,'P_REAL2');
 out('P3-next-recompute',{atBind,after:repo.currentName(a)});
 db.close();
}
{
 const {db,repo}=freshReg(false),a=repo.createArtist();
 const first=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''});
 const count={setSourceName:0,updateAccount:0,addAccount:0,reassignAccount:0};
 for(const key of Object.keys(count)){
  const fn=repo[key];repo[key]=(...args)=>{count[key]++;return fn(...args);};
 }
 const again=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_REAL'});
 out('T6-idempotent-counts',{count,created:again.created,returnedDisplayName:again.account.display_name,storedDisplayName:repo.getAccount(first.account.id).display_name,sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a),events:repo.listEvents('binding_confirmed').map(e=>e.detail)});
 db.close();
}
{
 const {db,repo,a,p,keys}=scenario();const id=keys().y;
 falsifyAlias(repo,id);rename(repo,p,'P_AFTER');
 renameArtist(repo,a,'Y_OLD');rename(repo,p,'P_AGAIN');
 out('T7-setCurrent-inverse',{keyNow:keys().y,rowIsFalsified:repo.getName(id).is_falsified,resolvedY:repo.currentSourceNames(a).y,currentName:repo.currentName(a)});
 db.close();
}
"""
p = subprocess.run(['node', '--input-type=module'], input=common+probe,
                   encoding='utf-8', capture_output=True)
print(p.stdout, end='')
print('exit='+str(p.returncode))
if p.returncode:
    print(p.stderr)
    raise SystemExit(p.returncode)

~~~

## 附 C：审核范围与未核验项

- 全文审核：r8 全 393 行、一审全 180 行、r7 全 545 行及其二审全 282 行。合读 r4 全文、r5 §3—§9（含有效改法、断言、保留/不处理和表态）、r6 §0.3/§2—§6、r7 合并指针与实际脚本；必要原件及源码逐行检查，不主动遍历无关项目资料。
- 已独立核验：17 份绑定文件的全值哈希/字节/编码；候选 41 项；三方 41 行、own 10 行、完整 stdout 57 行；自建 14 行探针；P_REAL/现名全文 grep；写点/消退/逆路径能力；覆盖指针；三个选择与不处理清单；02 相关规则；三机械入口和无环测试。
- 未重新逐条验收 196 条产品功能，未重读全部 1108 条 02 原文，未跑产品功能全套、性能、恢复或 UI/浏览器验收。fill.json、rule-table、construction-plan、r3 未逐字重读；本轮没有授权修改或改判这些基线，不能用本单 PASS 替代它们的施工验收。
- 未核实作者/一审过去会话的实际文件写入历史；只对本次可观测的绑定字节与复现行为负责。未读取任何历史会话来补这种历史主张。
- 本轮唯一新增产物为本报告。报告写入前后的三机械入口及候选哈希复核用于记录只读边界，不升级为产品通过条件。

**最终结论：PASS（方案层终审）；阻断项无。代码候选仍为绑定代码二审 FAIL。**

