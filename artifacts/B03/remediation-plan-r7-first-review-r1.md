# B03 整改方案增补 r7 独立一审 r1

审核对象：`artifacts/B03/remediation-plan-r7.md`（第四层最小 delta 文字修正）。**本单不审代码**。作者为另一会话（WB国际1 HY4 席），本席独立只读会话、无其上下文，一切以磁盘字节为准，不沿用任何旧 PASS。

## 0. 会话 / 范围 / 依据 / 只读边界

- 审核席：WB国际3 hy4 一审审核（独立只读会话，来源执行助手 ID 5；账号模型 custom:workbuddy-intl3 / hy4）。审核会话标识：`r7-first-review / 独立一审会话 / 2026-11-05`。
- 范围：r7 全文 **545 LF 行**逐行通读（§0—§6 全节）；并按 AGENTS.md §4.5「审核范围与二审对等（全文）」把 **r4 保留项（按 r7 §0.2 清单）+ r5 §3—§7 + r6 §2—§4 + r7 §2/§3** 合读；按需实读 r4/r5/r6 各报告、`binding.js`/`names.js`/`repository.js`/`001_identity.sql`、`m01-tree.txt` 41 文件、02 原件（`GM_F01.json` 28 条、`G_CURRENT_EFFECTIVE_CLEAN.json:477`、02 目录全域关键词 Grep）。
- 依据：AGENTS.md §0—§5 / §7，重点 §4.3 方案不重述规则、§4.4 未标 `[选择]` 视为越权、§4.5 审核对原件/全文对等、§4.6 证据只增不改；项目最高要求五项；§2 权威顺序判据最终回 `02_现行规则原件_已修正/`。
- 只读执行：除本报告外未写任何文件；未 `git add/commit/checkout/stash`（仅 `git status --porcelain` 只读）；内存仿真仅 `node --input-type=module` stdin + `SQLite :memory:` + 进程内 `fs.readFileSync` overlay，未落盘任何脚本或库；未读 tag `pre-redo-2026-11-03`/旧工程/旧补丁链/`.codebuddy-accounts` 历史会话；未连生产实例/生产库/Cookie/Token。
- 结论效力：仅代表本轮方案候选一审结论；**不宣布当前代码候选 PASS、不宣布 B03 完成**，二审提交与否由主控裁定（AGENTS.md §5）。

## 1. 候选绑定

开工第一步实测（PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`，2026-11-05），9 份绑定文件字节与 SHA256 与派单值逐字全匹配 → **开工第一步通过、无 STOP、不 BLOCKED**：

| 文件 | 字节 | 行数(LF) | SHA256（本席实测全值） | 派单值比对 |
|---|---:|---:|---|---|
| `artifacts/B03/remediation-plan-r7.md` | 58609 | 545 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | 238 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r6-first-review-r1.md` | 21549 | 90 | `072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | 649 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21313 | 89 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | 347 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | FULL-MATCH |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35226 | 333 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | FULL-MATCH |
| `artifacts/B03/code-second-review-r1.md` | 31737 | 291 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | FULL-MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | 41 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | FULL-MATCH |

**审核绑定此哈希**（上表 9 值，r7 = `7A8ECC…532E`），不适用于后续任何内容变更。

- 行计数口径裁定：5 份方案/候选文件均为 **LF-only（CR=0，末字节=LF）**。派单「r7 545 行 / r6 238 行 / m01-tree 41 行」= 原始 LF 字节数（本席 .NET `ReadAllBytes` 实测 r7 LF=545、r6 LF=238、r5 LF=649、r4 LF=347）。PowerShell 5.1 `Get-Content` 对裸 LF 少计（451/141/505/218），非文件不一致；派单行号按 LF 口径为准，本席复核行号时统一用 LF 口径，与 Read/Grep 的 `-n` 一致。
- **r4/r5/r6 及各审核报告原件哈希与派单一致 → 证据只增不改（§4.6）成立**，r4/r5/r6 未动一个字节。
- 源/测试完整性：`m01-tree.txt` 41 文件实测 **41 match / 0 mismatch / 0 missing**（`Get-FileHash` 逐文件）；`git status --porcelain` 无任何 ` M src/…`/` M tests/…` 条目，仅 `?? src/`、`?? tests/` 整体未跟踪基线 → `src/`/`tests/` 零改动。r7 §1.1:76—79 所列 4 份源文件哈希与 m01-tree 第 7/14/16/17 行逐字一致。`node --version` = `v24.21.0`。

## 2. 结论

**PASS（FIRST_REVIEW_PASS）**

FR6-01 / FR6-02 两处失实「行为后果」已按 r6 一审实测后果如实修正；两处 `[选择]` 所选取（A 不回清 / B 登记空名）与 `[选择] C`、改法、断言、5 份脚本与实测输出、产品行为全部不变；r7 §0.2 更新版合并指针表准确可用；无新增该标未标、无二审撤销项/挂账回流；五项最高要求同时成立（设计层）。5 个主控疑点经独立复核（含 3 组自建探针）**均不成立**；无阻断项。非阻断观察见 §8，均附第三人可复现证据。

## 3. 必判项 A—E 逐条表

| 编号 | r7 落点 | 本席实测/复核 | 判定 | 证据 |
|---|---|---|---|---|
| **A** FR6-01 真修正 | §2（:453—476），覆盖 `r6:161` | 代价如实写明「**陈旧高优先级键压制在册低优先级来源名**」（:460/:465）；两取向输出 `Y_OLD`/`P_NEW` 俱在（:465—467，复放逐字一致）；保留 r6 §1.4 `A-no-clear`/`A-alt-clear` 均 `Y2` 且明示「不得泛化为全部来源」（:468）；理由栏 :459 明确「不再引用『不做后置补数据』当挡箭牌」、:461「不否认第 3 点代价」，已摆脱 r5:415 错位引用；所选取「不回清」不变（:455—456/:470） | **符合** | r7:455—470；复放 §5 FR6-01；r6:153/156/161 |
| **B** FR6-02 真修正 | §3（:480—498），覆盖 `r6:183` | 如实写明 `binding.js:101—104` 幂等提前返回（:484/:487）、不覆写空键、空键以 `''` falsy 被 `names.js:8—11` 跳过并压制该来源参与标准名（:486—487）；「自愈仅经 `renamePlatformAccount`/`applyArtistNames` 真值写入、不经幂等重绑」（:488）；「重绑自愈」仅以被覆盖失实陈述引用出现（:102/:507）或显式禁止（:489），**未进标签/任何断言**；所选取「登记空名」不变（:482—483/:492） | **符合** | r7:482—498；binding.js:101—104、names.js:8—11 实读；复放 §5；Grep「重绑自愈/自然让位」命中均为引用或禁止 |
| **C** 最小 delta 边界 | r7 §0.1（:19—27）、§1（:58—449）、§4（:502—512）、§5 | r4/r5/r6/各报告哈希全匹配未动；src/tests 41/41 匹配、`git status` 无 ` M src|tests`；r7 未改改法/断言/5 份脚本/实测输出/产品行为（§1.5:437—449 比对表 + 本席 §5 全脚本复放逐字一致）；新场景（FR6-01/02、selfheal）为取证、不触既有脚本；`freshReg` 明示为 r5:408 写时行为的复放建模（:108），非新设计、非产品改法 | **符合** | §1 哈希表；§5 复放记录；r7:108/437—449；m01-tree 41/41 |
| **D** 新该标未标 / 回流 | §4（:502—512）、§0.2（:29—49 更新版指针表）、§5（:516—529） | §4 对 `r6:156`「伴随收窄、非第三个独立覆盖点」为文档层 delta 结构定性，非 02 未决的产品语义取舍，不属 §4.4 须标 `[选择]` 范畴；r6 一审 §7:87 与 §9:115 **确实并列点名 :156**（见 §4 疑点 3）；§0.2 作废/覆盖取舍属记录层指针（r4 作废段、r5 覆盖段均「同 r6 §0.2，不变」，仅新增 r7 本轮覆盖行，为 FR6-01/02 所命）；§5 明确 NFR4-02/03、NF4SR-01/02、挂账、改选、新断言一律「不处理」，未塞回 §2/§3 改法 | **符合** | r6 一审:87/115；r7:48/506—507/516—529；r5 §8.2/§8.3 实读 |
| **E** 五项自证 grep 级事实 / §6 表态 | §2 自证（:471—475）、§3 自证（:493—497）、§6（:533—543） | 逐条 grep 复核为真：`binding.js:101—104`（幂等返回，实读）、`names.js:8—11`（ywiki>y>d>p 真值判断，实读）、`binding.js:79`（`''` 可达）、`binding.js:140`（唯一 addAccount 调用点，全域 Grep 仅此 1 处）、`binding.js` 中 `setCurrentName\|recomputeStandardName\|setSourceName` **0 命中**（本席 Grep）、`repository.js:63—67`（`getName(id)`，`id=null` → `WHERE id=NULL` → 无行 → `null`）、`r6:161`/`r6:183`/`r6:156`/`r6:153` 原文位置、`r5:404—408`/`r5:410`/`r5:415`、`AGENTS.md:66/67/68`、GM_F01 七条索引 + `G_CURRENT_EFFECTIVE_CLEAN.json:477`（本席 ConvertFrom-Json 实跑一致）。§6 五项表态均给出可核事实，站得住 | **符合** | 各源文件实读；02 实跑；§5 复放；§9 表态 |

## 4. 主控 5 疑点逐条复核

> 均作为独立复核点处理，不默认成立、不回避。

| # | 疑点 | 结论 | 证据（第三人可复现） |
|---|---|---|---|
| 1 | `freshReg` 在 `reassignAccount` 用 `put(from,{...read(from),[platform]:null})`（r7:170）置 `null` 而非删除键；`getName(null)` 会怎样？`clearOnLeave=true` 是否真等价「清除」？FR6-01 对比是否仍可信？ | **不成立（建模对标准名行为等价，FR6-01 可信）** | P1 探针：真实 `repository.js` 的 `getName(null)`（`WHERE id = NULL`）返回 `null`、不抛错（`getName(undefined)` 才抛 `ERR_INVALID_ARG_TYPE`，而 `currentSourceNames`（r7:138—142）以 `id === undefined ? null : getName(id)` 守卫，故不会传 `undefined`）。键置 `null` 与键删除（缺席）在 `currentSourceNames` 下**同为 `null`**：`P1 getName(null)= null keyNull-> null keyAbsent-> null`。r7 §1.3.1 全脚本（含 `FR6-01 clearOnLeave=true`）用真实仓储跑通无异常，输出 `{"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}` 与 r7:413 逐字一致。唯一差异是 `source_names` **存储态**（键存 `null` vs 键缺席），但 FR6-01 只主张「标准名行为差异」，且三个 `[选择]` 明示「不验存储拓扑」（r7:25/:476/:498），故建模选择不污染结论。详见 NFR7-02 登记。 |
| 2 | `addAccount` overlay 是否对所有调用（含 `denyCandidate` 建档等非绑定路径）登记 `setSourceName`？`reassignAccount` overlay 在 `clearOnLeave=false` 时是否遗漏「旧画师重算」致输出被建模选择污染？ | **不成立（两子点均不成立）** | (a) 全域 Grep `addAccount\(` 仅 `binding.js:140`（`writeBinding` 内）1 处调用、`repository.js:117` 1 处定义。`denyCandidate` 默认分支（binding.js:188—195）**不建账号**；`createIndependentArtist=true` 分支（:196—204）经 `writeBinding` → `addAccount`，是 r5:408 三入口表**明列**的绑定路径（:408 原文含「`denyCandidate` 建档…均经此」）。故不存在「非绑定路径 addAccount」，overlay 登记口径与 r5:408 一致；FR6-01/02 场景从不调用 `denyCandidate`。(b) P2 探针：在 `reassignAccount` overlay 追加 `recomputeStandardName(repo, from)`（旧画师重算）后，FR6-01 两取向输出**不变**：`false → Y_OLD`、`true → P_NEW`，与 r7:412—413 逐字一致。且 r5:410（`[选择] C`）明定 `writeBinding` 只登记来源事实、不独立重算，故 overlay **不**在改判时重算是忠实于 r5 既定设计，非遗漏；最终标准名由后续 `rename`（脚本 A 同款、含重算）决定，与是否额外重算旧画师无关。 |
| 3 | r7 声称「`r6:156` 为标签内伴随收窄，非第三个独立覆盖点」——该定性本身是否该标 `[选择]`？r6 一审是否实际点名 `r6:156`？ | **不成立（点名属实；定性不属须标范畴）** | 读 r6 一审原文：**§7:87**「r6:161…断言『…无差异…』；**r6:156**（§2 理由 2）以『陈旧键不构成功能缺陷』作不加限定的小标题。**两者均由最低优先级 p 的单场景推出并泛化到全部来源**」——明确与 :161 并列点名；**§9:115**「修法预期为 **r6 §2:156/:161** 与 §3:183 两处文字按实测后果改写」。故 r7 §0.2:48 / §4:506「r6 一审 §7/§9 与 :161 并列点名」属实。该定性描述的是「第四层 delta 有几个覆盖锚点」这一**文档结构事实**（两锚点 :161/:183，:156 随 [选择] A 单元一并收窄），非 02 未决定的产品可观察语义取舍，不落入 §4.4「原件没写的才叫选择」；AGENTS.md §4.4 约束的是产品语义选择（如「是否回清」「是否登记空名」），不是 delta 文档计数。r7 §2:457 亦明文「替换 r6:156/理由 2 的泛化」，:156 确被修正，不存在借「非独立覆盖点」漏修。 |
| 4 | r7 §0.3「本轮未重读 02 原件」是否成立？r7 §2/§3 修正文字若含「来源事实/标准名」语义，是否构成对 r5 §4 语义再次解释、与 r5:408/:415 冲突？ | **不成立（§0.3 说法成立；无 r5 §4 冲突）** | FR6-01/02 的证伪依据是**可复现行为**（`binding.js:101—104`、`names.js:8—11`、r5 计划的写时登记模型），非 02 单条规则；r7 §0.3:54 把判据归为 AGENTS.md §4.4（`AGENTS.md:67`）与最高要求第 5 项（可审核性），成立。§2/§3 中「来源事实」「标准名」均为**设计层「怎么算」描述**：所选取「不回清」（:456）与 r5:415「不为改判分支回清旧画师来源」一致；「登记空名」（:483）与 r5:408「`setSourceName(artistId, platform, 该账号落定后的 display_name)`」一致；三入口表引用（:461/:484）与 r5:404—408 一致；「writeBinding 不独立重算」与 r5:410 一致。无一处推翻或再解释 r5 §4。唯一涉 02 内容的 r7:458 是**继承 r6:153** 的「02 未决定」归属声明（r6 一审 §3 A-1 已核），本席**独立回 02 核对**：`GM_F01.json` 28 条中仅 GM-236…240（:20—24）含「归档」，均为账号状态机规则，**无一条**规定「账号离开画师后来源事实是否清除」；`G_CURRENT_EFFECTIVE_CLEAN.json:477`（G-CAND-78，:480）只含「原始来源留存/已证伪不参与身份辅助判断」，无该规定。02 全域关键词 Grep（清除/离场/来源事实/source_names/账号在否）命中均为 UI 筛选/通知语义，无关身份来源名清除 → 「02 未决定」成立。故 §0.3「不重读 02」作为作者取证边界成立，而本席按 §4.5 仍独立回 02 逐编号核对（GM_F01 七索引实跑一致、G-CAND-78:477 实读）。详见 NFR7-05。 |
| 5 | r7 545 行 vs r6 238 行，一份「最小 delta 文字修正」为何长一倍多？多出体积是复放脚本与证据（合理）还是新增设计内容？ | **不成立（增量为复放脚本与取证，非新设计）** | 逐段判：§0（:7—55，49 行）＝绑定/判据/只读边界/**更新版合并指针表**（记录层索引）；§1（:58—449，392 行）＝自跑实测，其中 §1.3.1 脚本正文 195 行（:112—308）、§1.3.2 脚本 B 43 行、§1.3.3 脚本 C 25 行、§1.4 输出 43 行、§1.1/§1.2 哈希+grep、§1.5 一致性表——**全部为可复放脚本与证据**，且正是 r6 一审 NFR6-03（:103「自建场景宜随方案附最小复放脚本」）所要求的补齐；§2（:453—476，24 行）+ §3（:480—498，19 行）＝真正的 delta 文字修正；§4（11 行）覆盖声明、§5（14 行）不处理清单、§6（13 行）五项表态。本席逐段核：无新产品行为、无新断言、无新公开面、无新文件（除 r7 本身）、无新 `[选择]`；`freshReg(clearOnLeave)` 是 §1.3 明示的**复放建模**（对 r5:408 写时行为的 overlay），其 `clearOnLeave` 参数仅用于证伪 r6:161，不进入 §2/§3 改法、不进断言。§0.2 指针表「编码席须读」列明确指向 r4 原件/r5 §3—§7/r6 §2—§4/本文件 §2/§3，§1 取证不计入施工读取面。 |

## 5. 独立复放记录

运行方式：PowerShell `$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)`；按原始字节 `-split "`n"` 提取 r7 三处 ` ```js ` 代码块（起始 LF 行 112 / 312 / 359，代码行 195 / 43 / 25），以 `@'…'@ | node --input-type=module` 从 stdin 喂入；脚本 B/C 各以**独立 stdin 进程**运行（避免 `fs.readFileSync` overlay 互污）。全程 `SQLite :memory:` + 进程内 overlay，未落盘。`node v24.21.0`。

| 项 | 本席实测输出 | 与 r7 / 在档声称比对 |
|---|---|---|
| 脚本 A（r5 §1.3，10 行） | `R4 E01a WIKI_NEW`／`R4 E01b Y_NAME`／`R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}`／`R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW",…}`／`R4 541 {"currentName":"Y名","searches":[[1],[1],[1]]}`／`R5 E01a WIKI_NEW`／`R5 E01b Y_NAME`／`R5 E02` 同 R4／`R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND",…}`／`R5 541` 同 | **逐字一致**（r5:175—184 / r7 §1.4:390—399）。`Y名` vs r5 记 `Y?` 仅 PowerShell 代码页显示口径，三路 `searches:[[1],[1],[1]]` 一致，非功能差异 |
| 脚本 D（r5 §1.6，4 行） | `U2-replace-before … WIKI_OLD`／`U2-replace-after … P_NEW`／`U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}`／`U1-source-immutable {"source":"p","kind":"current"}` | **逐字一致**（r5:322—325 / r7:401—404） |
| 脚本 E（r5 §4.4，1 行） | `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}` | **逐字一致**（r5:445 / r7:406），与期望 `["Y_OLD"]` 不符、被否替代成立 |
| 脚本 B（r5 §1.4，7 行） | `R4SR-03 account/artist/name/candidate ["…account-guard.js"]`／`old-file-scope ENOTDIR`／`old-zero-selfproof ["…account-guard.js"]`／`R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]` | **逐字一致**（r5:243—249 / r7:419—425） |
| 脚本 C（r5 §1.5，3 行） | `export-const-uiState []`／`dead-fields []`／`uiState-only ["src/web/shell/store.js"]` | **逐字一致**（r5:288—290 / r7:427—429） |
| r6 §1.4 `empty-register` | `{"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}` | **逐字一致**（r6:140 / r7:408） |
| r6 §1.4 `A-no-clear` / `A-alt-clear` | `{"leaveClear":false,…,"p":"P_OLD"},"currentName":"Y2"` ／ `{"leaveClear":true,…,"p":null},"currentName":"Y2"` | **逐字一致**（r6:143—144 / r7:409—410），均 `Y2` |
| **FR6-01 两取向** | `false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}` ／ `true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}` | **逐字一致**（r7:412—413、:465—466）；两取向可观察不同，`Y_OLD` vs `P_NEW` 成立 |
| **FR6-02** | `{"skipped2":false,"created2":false,"sourceP":"","currentName":null}` | **逐字一致**（r7:415、:487）；幂等重绑不覆写空键成立 |
| `selfheal-rename` / `selfheal-apply` | `{"sourceP":"P_REAL","currentName":"P_REAL"}` ／ `{"sourceP":"P_APPLY","currentName":"P_APPLY"}` | **逐字一致**（r7:416—417、:488） |
| 探针 P1（`getName(null)` / key-null vs key-absent） | `P1 getName(null)= null keyNull-> null keyAbsent-> null` | 支持疑点 1 结论 |
| 探针 P2（改判后补旧画师重算） | `false → {"currentName":"Y_OLD",…}` ／ `true → {"currentName":"P_NEW",…}` | 与 r7:412—413 **不变**，支持疑点 2(b) |
| 探针 P3（新账号 p-2 真值名重绑后空键） | `{"before":{"sourceP":"","currentName":null},"after":{"skipped":false,"created":true,"sourceP":"P_REAL2","currentName":null}}` | 见 NFR7-01：空键可被非幂等 writeBinding 覆写，但**标准名不重算**（`currentName` 仍 null，r5:410），不构成 r7 §3「自愈」反例 |

**无「声称输出与实际返回不符」项**；必判项 C 的独立复放要求（脚本 A 全部行、FR6-01 两取向、FR6-02 + selfheal ×2、A-no-clear/A-alt-clear）全部满足，并额外复放脚本 B/C/D/E 与 empty-register。

## 6. `[选择]` 清单增量核查

- r7 全文 Grep `\[选择\]` 命中均为对**既有**标签的引用：`[选择] A`（r6 §2）、`[选择] B`（r6 §3）、`[选择] C`（r6 §4）、r4 三处（§3.2 schema / §4.1 守卫收口 / §5.1 store 收窄）。
- 三个 `[选择]` 的所选取（A 不回清 / B 登记空名 / C 只登记不重算）**全部不变**（r7:22/:510）；`freshReg(clearOnLeave)` 是复放模型参数，非产品语义选择，**不**新增 `[选择]`。
- r7 §2/§3「裁定阶段」均重申「方案阶段即可裁定、不进任何断言、不作通过条件」（:476/:498），§6:540 重申三个 `[选择]` 都不进断言 → **方案不作通过条件**保持。
- **增量：新增 `[选择]` 0 处、遗漏 0 处、改写所选取 0 处**（r6 一审 §5「该标未标新增 0 处」口径延续）。

## 7. 阻断项

**FR7-01…：无。**

两处 FR6 阻断已收口：FR6-01（r6:161「两取向无差异」）由 r7 §2 如实改写为「陈旧高优先级键压制在册低优先级来源名」+ 两取向 `Y_OLD`/`P_NEW`；FR6-02（r6:183「再次 writeBinding 覆写空键」）由 r7 §3 如实改写为 `binding.js:101—104` 幂等提前返回不覆写、自愈仅经 rename/apply。均经本席独立复放证实，未改所选取/改法/断言/脚本/产品行为，未扩大修改半径，未触发内容层以外的重审。无新增阻断项。

## 8. 非阻断项（每条附为何非阻断）

- **NFR7-01**（`自愈仅经两条` 的边界）：r7 §3:488 称「自愈仅经 `renamePlatformAccount`/`applyArtistNames` 真值写入」。本席 P3 探针显示：空名绑定后，若**新建另一账号**（同 platform、不同 `accountUid`、真值 `displayName`）走 `writeBinding`→`addAccount`→`setSourceName`，也会把空 `source_names` 键覆写为真值（`sourceP:"P_REAL2"`）。但 r7 §3 的「自愈」由 `selfheal-rename`/`selfheal-apply` 输出定义，二者均同时给出 `sourceP` 与 `currentName` 真值；P3 中 `currentName` 仍为 `null`（r5:410 明定 `writeBinding` 不独立重算），**标准名未恢复**，故未构成对 r7 §3 自愈口径的证伪；且该场景属 non-idempotent 新账号绑定，非 r6:183 / FR6-02 所涉「同 (platform,uid) 幂等重绑」范围。**为何非阻断**：r7 的陈述在其自定义口径下如实，P3 未推翻任何被审断言，且必判项 B 本身以「自愈仅经 rename/apply」为期望内容；此为口径边界说明，非缺陷。
- **NFR7-02**（`clearOnLeave` 建模用 `null` 而非删除键）：r7:170 把键置 `null`，与「写时清除（单键删除 / REPLACE 排除键）」在 `source_names` **存储态**不等价。**为何非阻断**：P1 证明两者在 `currentSourceNames` 下同为 `null`，FR6-01 只主张「标准名行为差异」、且 `[选择]` 明示「不验存储拓扑」（r7:25/:476/:498），故建模选择不污染 FR6-01 两取向对比的可信度；输出经全脚本复放逐字一致。
- **NFR7-03**（派单括注「`denyCandidate` 不走 `addAccount`」的字面精度）：实读 binding.js:196—204，`denyCandidate(createIndependentArtist=true)` 经 `writeBinding` → `binding.js:140 addAccount`。但该路径是 r5:408 三入口表**明列**的绑定路径，overlay 登记 `setSourceName` 与 r5:408 口径一致；全域 Grep 仅此 1 处 `addAccount` 调用，无「非绑定路径」越权登记；FR6-01/02 场景从不调用 `denyCandidate`。**为何非阻断**：括注字面略宽，但不改变任何复放输出、不产生新登记面、不影响结论。
- **NFR7-04**（r7 §0.2 更新版指针表继承 r6 §0.2 的 r4 §6.2 归类灰区，即 r6 一审 NFR6-01）：r7 §5:520 明确「本轮不处理」并给理由（不借文字修正改动记录层归类）；r4 §6.2 其余行（:307—308/:310—313）是验证命令表，:307 语义已由 r5 §5.2 目录契约断言替代、:313 机械校验为 AGENTS.md §7.2 常设、:308 import-graph 另有保留声明，无断言/行为因此丢失。**为何非阻断**：与 r6 一审 §8 判定一致，r7 未加重、未回流改法，编码席按「r4 原件」+ 本表施工不漏断言。
- **NFR7-05**（r7 §0.3「本方案不转述任何 02 规则原文」vs r7:458 的「原始来源留存/已证伪不参与身份辅助判断」短标签）：二者为归纳式**指针标签**（按 ID 回 02），非逐字原文；且系继承 r6:153（r6 一审 §3 A-1 已核）。本席独立回 02 核对 `G_CURRENT_EFFECTIVE_CLEAN.json:480` 与 `GM_F01.json` 全 28 条，标签所指实质为真、且 02 确未规定来源事实清除。**为何非阻断**：不构成 §4.3「重述规则原文」、不引入新规则判断、不与 02 冲突。
- **NFR7-06**（四层 delta 文档栈 r4→r5→r6→r7 的读取半径）：最高要求第 5 项「小改动不牵涉太多」。但此为 AGENTS.md §4.6「证据只增不改」强制的**证据文件链**（不在原件上追加改写），非产品代码覆写/旁路/兼容层；r7 §0.2 提供「单一入口」合并指针表，编码席须读列已收敛到 r4 原件 / r5 §3—§7 / r6 §2—§4 / r7 §2/§3。**为何非阻断**：产品侧仍是 `setSourceName` 一写、`currentSourceNames()` 一读、`recomputeStandardName` 一算的单一权威实现（§9 第 3 项），无补丁套补丁的代码形态；r7 本身未新增第五层设计内容。

## 9. 五项逐条表态

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | r7 仅改两处失实文字，脚本 A/B/C/D/E 与 r6 §1.4 三场景本席逐字复放输出全部不变（§5），FR6-01/02 新场景为证伪取证、不减 seq 覆盖、不引入缺口；r7 §6:537 表态属实 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 修正全在方案文档层；产品分层 binding→repository→names、import 图未动，§1.3 复放即脱离 UI 的内存库领域测试；无新跨层 import/文件 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现 | **PASS** | 三入口共用 `setSourceName`/`setSourceNames`、`currentSourceNames()` 一读、`recomputeStandardName` 一算（binding.js 三方法 Grep 0 命中，登记为 r5 计划写时行为）；r7 是覆盖 r6 两处文字的单一证据层、不覆写 r4/r5/r6 原件、无兼容层/后置迁移；A 替代（写时清除）会增第二写入动机、B 替代（真值过滤）会增判定面，均不取 |
| 4 | 禁止给不存在的东西加判定、校验 | **PASS** | 空 `display_name` 是 binding.js:79 真实可达输入；`binding.js:101—104` 幂等返回与 `names.js:8—11` falsy 跳过均为既有真实分支（实读）；所选取不新增判定/过滤/回退/公开面/断言，三个 `[选择]` 都不进断言（r5 §6/§7 断言清单未动） |
| 5 | 必须留下良好的修改空间 | **PASS** | 两处修正各在 r6 单一落点（:161/:183）由 r7 §2/§3 覆盖，r4/r5/r6 原件不动；同一事实（来源名/标准名/自愈）不在断言/脚本/测试/产品代码重复表示；r7 §0.2 更新版合并指针表给编码席单一入口，NFR7-04 灰区不丢断言 |

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。本轮 **五项同时 PASS（设计层）**。r7 §6:545 明定「本表态为方案设计层，不宣布当前代码候选已 PASS」——当前代码候选仍绑定 `code-second-review-r1.md`（`DD44B961…F6AB`）的 FAIL，本轮 `src/`/`tests/` 零改动、`m01-tree.txt` 未重算，符合事实。

## 10. 未核验项 / 边界声明

- `fill.json`（194,675 B）、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md`：**内容未重读**（哈希绑定，本轮判定未引用其内容；派单亦未给其哈希作开工绑定项）。
- r4 二审 / 代码二审 / r5 一审 / r6 一审 报告：按编号与所需结论抽读（R4SR-01/05、NFR4-02/03、NF4SR-01/02、FR6-01/02、§7/§9 点名），未逐字全文重读；其哈希已绑定、未改动。**r7 全文 545 行已逐行通读**，满足 §4.5 全文对等。
- 02 原件：按编号抽核 `GM_F01.json`（28 条全扫）、`G_CURRENT_EFFECTIVE_CLEAN.json:477`、02 目录关键词全域 Grep；未逐条通读 1108 条（本轮无新增规则转述，判据回 02 的编号已逐项核实）。
- `m01-tree.txt` 41 文件已逐项重算哈希（41/41 match）；脚本 B/C 已在本轮独立复放（r6 一审列为未核验项，本席已补）。
- 本席不调用 Codex 二审、不创建子代理、不集成、不修改任何候选；按 AGENTS.md §5，**只有一审 PASS 且候选一致才可由主控提交二审**，本席无权宣布最终交付 PASS。

---

**结论：FIRST_REVIEW_PASS（PASS）。无阻断项；非阻断项 NFR7-01…06 均已附可复现证据与理由；审核绑定 §1 所列 9 份文件实测 SHA256。**
