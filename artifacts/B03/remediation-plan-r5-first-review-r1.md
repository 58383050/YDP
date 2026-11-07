# B03 整改方案增补 r5 独立一审 r1

## 1. 候选绑定

本席开工第一步实测（PowerShell `ReadAllBytes` + SHA256，2026-11-05）：

| 文件 | 字节 | SHA256 | 与派单比对 |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-r5.md` | 54,131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 一致 |
| `artifacts/B03/remediation-plan-r4.md` | 40,316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 一致 |
| `artifacts/B03/remediation-plan-r4-first-review-r1.md` | 18,299 | `5CEE8D6F35CF78823FC076C5ED994F24703DC8641B73F94852BF001EE7918FAD` | 一致 |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35,226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | 一致 |
| `artifacts/B03/candidates/m01-tree.txt` | 4,132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 一致 |

**审核绑定此哈希**，不适用于后续内容变更。只读文件（fill.json 194,675 B / `3163FAE6…`、rule-table.md 363,663 B / `FD68AC04…`、construction-plan.md 59,964 B / `F3410B02…`、r3 121,540 B / `12C17ABE…`、code-second-review-r1.md 31,737 B / `DD44B961…`）哈希均与在档值一致，本轮未改动其中任何字节；除本报告外本席未写任何文件，未 git 操作，未读 tag/旧工程/历史会话，内存仿真仅 `:memory:` 与进程内 overlay。

审核范围：r5 全文 649 行逐行通读；r4 全文、r4 一审、r4 二审全文；`src/server/identity/{binding,names,repository,account-guard,routes}.js`、`src/server/artist-panel/query.js`、`src/web/shell/{store.js,AppBar.vue}`、`tests/integration/identity/{names,schema-negative}.test.js`、`tests/unit/identity/import-graph.test.js`（按审核需要）；02 原件 `GM_F01.json`（GM-005/130/213/243/294/295）与 `G_CURRENT_EFFECTIVE_CLEAN.json`（G-CAND-78）。审核会话：本席独立会话，与作者（WB国际3 HY4）不同会话、无其上下文。

## 2. 结论

**FIRST_REVIEW_FAIL（DECISION: FAIL）**

r4 二审 5 项阻断中 **R4SR-02/03/04/05 整改到位**（判据回原件核对成立、5 份自跑脚本本席全部独立复放且输出逐字一致）；但 **R4SR-01 只收了大头**：r5 在 §4.2 新写入路径上又作出两处未被 02 原件唯一决定、未标 `[选择]` 的语义决定（账号离开画师时的来源事实生命周期、空 display_name 的登记语义），按 AGENTS.md §4.4「未标的 `[选择]` 视为越权」与 R4SR-01 判例（阻断的是未经规定方式裁定便施工，不预判选择本身对错），列 **FR5-01** 阻断。判 FAIL。

不得据本报告以外任何仿真、旧 PASS 或方案自洽进入编码；FR5-01 收口后按项目规定重走一审。

## 3. 必判项 A—D 逐条表

| 编号 | r5 落点 | 实测/复核 | 判定 | 证据 |
|---|---|---|---|---|
| R4SR-01 标签补标 | §3.2(:359—364) U1、§3.3(:366—377) U2、§0.3(:27—33) 指针 | U1/U2 均有理由＋替代＋行为后果；U1 依据 G-CAND-78「原始来源…留存」、U2 证伪排除依据 G-CAND-78「不再参与…自动身份辅助判断」均经本席回 02 原文核实（§1.7 核对结论正确）；§0.3 修正指针与 r4:13 字节相符（r4:13 确预告 §3.3 而该节无标签）；`repository.js:94` 现状含 `UPDATE … source = ?`、`names.test.js:39` 断言均实测核实 | **部分不符**：另发现 §4.2 两处该标未标 → FR5-01 | G_CURRENT_EFFECTIVE_CLEAN.json:477；GM_F01 list[4]；r5:415；本报告 §7 |
| R4SR-02 三入口贯通 | §4.1—§4.4(:395—447) | 三入口表对照 `binding.js` 实际分支核读：新账号 `:140`、人工改判 `:108`、人工覆盖自动 `:128` 三条写路径全部经 `writeBinding`，幂等分支 `:101—104` 与两个 skip 分支（`:96—99`、`:121—124`）无来源变更、不需登记——**无第四条漏登入口**（unbind/archive/restore 不建不改 display_name，`updateAccount` 仅 `renamePlatformAccount` 与状态分支调用）；`writeBinding` 现状（:85—152）确不调 `setCurrentName`，r5 §4.2 陈述属实；`recomputeStandardName` 收一处由 apply/rename 共用＝执行 R4SR-02「保持重算单一权威」的二审指令，非新选择；B01 回归（不先调 apply）R5 列实测 `Y_BOUND`；脚本 E 实测 `formerNames:["P_OLD","Y_OLD"]` 证明「bind 内也重算」破坏必须保留的 E02，该替代被否有据；无两套读入/读时纠偏/事后补数据 | **符合**（边界语句的未标选择另列 FR5-01） | r5:404—415；binding.js:85—152；脚本 A/E 复放 §6 |
| R4SR-03 静态断言 | §5(:461—505) | 4 条断言遵守 `scan()` 目录契约（schema-negative.test.js:28—40 实读确认 readdirSync 语义）；正向单权威＋排除消费方二合一；r4:207 两处错误（ENOTDIR、全目录零命中自证）被替换；r4:215 收窄为 9 处/3 文件 → 4 处/1 文件，本席 grep 实测 `if (!` 全 15 处、9 处守卫＋6 处非守卫（routes.js:17、repository.js:240、binding.js:195/213/240/280）与 r5 §1.2 逐字一致；守卫未删（account-guard.js + 4 码保留） | **符合** | 脚本 B 复放 §6；grep 记录 §6 |
| R4SR-04 tests 期望值 | §6(:509—548) | 期望 `['tests/integration/identity/schema-negative.test.js']` 实测返回一致；断言仍可证伪（任何其它测试文件出现五词即失败），非恒真、非自我豁免；保留 r4:233—235 三条 `src/web` 断言（检查文本不在扫描范围，脚本 C 实测 3 行一致）；未制造消费者、未提前建 M5 | **符合**（边缘情形列 NFR5-02） | 脚本 B/C 复放 §6 |
| R4SR-05 541 通过条件 | §7(:552—593) | GM-005 原件核对：该条仅「来源优先级选择；Y>D>P；别名仍保留」，**无 `kind` 字段/行形态枚举要求**——r5 核对结论属实；`names.test.js:19—21` 的 `kinds.filter…===3` 与 `listNames.length===3` 整段删除、无替代结构断言；保留 `currentName`＋三名 `searchArtists` deepEqual `[artistId]`——fresh 夹具单画师下等价覆盖「别名仍保留＋可检索」且能打红污染（多命中画师会使数组变长）；`schema-negative.test.js:111` 列存在断言保留合适（非 541 通过条件、非分类计数）；脚本 A 541 行复放一致 | **符合** | GM_F01.json list[4]；脚本 A 复放 §6 |
| B 五项自证 | §3.5/4.5/5.4/6.4/7.4 | 全部 grep 级证据本席独立实测核实：`repository.js:94`、`binding.js:140/108/128/254—255`、`names.js:46—53/7/21/53/73/84`、`store.js` 6 行命中、AppBar.vue:3/8/12、tests 五词 0 命中、`repository.js:103—113` 全 kind 排除证伪——无空话 | **符合** | 本报告 §1、§6 |
| C 断言可执行 | §1.3—1.6、§4.4 | 脚本 A/B/C/D/E 五份全部独立复放，输出与 r5 声称**逐字一致**（含 `Y?` 代码页口径），无「所说的期望值与实际返回值不符」 | **符合** | §6 复放记录 |
| D 保留项与不处理 | §8(:597—623) | §8.1 保留项与 r5 新改法自洽（U1 与 r4:134「setCurrentName 不再 UPDATE source」同源、仅补标签；E01a/b/E02 R5 列与 R4 列逐字一致）；§8.2 NFR4-02/03 未回流（无顺序防御、无人工名覆写层）；§8.3 NF4SR-01/02 与挂账守住、修改半径未扩散（§2 落点表与 r4 §2 比对无新增文件） | **符合** | r4/r5 比对；脚本 A |

## 4. 主控 6 疑点逐条复核

| # | 疑点 | 结论 | 证据 |
|---|---|---|---|
| 1 | 改判不回清旧画师来源是否功能缺陷/重复表示 | **功能缺陷不成立；但该决定未标 `[选择]`，成立为 FR5-01(a)** | 内存复现（r5 模型，`fix=true`，写路径含 reassign 分支场景）：S1 改判 p 账号到 B 后旧画师 A 保留 `{y:'Y_OLD',p:'P_OLD'}`、current `Y_OLD`；A 余下 y 账号改名 → 重算 `{y:'Y2',p:'P_OLD'}` → `Y2`，陈旧 p 未致错。S2 改判后解绑归零：A 保留来源事实与 `Y_OLD`、status `pending_identity`，与基线「名称行持久」一致。S4 改判后 d 来源改名 → 重算 `{d:'D2',p:'P_OLD'}` → `D2`。**结构论证**：p 是最低优先级；apply 走 REPLACE 必清陈旧键；p 来源事件必覆写该键；重算触发源非 p 即被 p 之上优先级压制——陈旧 p 键不存在可达的「决定标准名」路径。非「同一事实多处表示」（存 id 引用，不重复存名）。但「事实在账号离开后是否存续」是 02 未决定的可观察语义，r5:415 以「不做后置补数据」一词带过（该词错位引用 R4SR-02 对事后迁移的禁令——改判事务内写时清除并非事后补数据）、无替代方案，按 §4.4 须补标 |
| 2 | 三入口表是否漏第四入口 | **不成立** | binding.js 全文核读（§3 R4SR-02 行）；`unbindAccount`/`archiveAccount`/`restoreAccount`/`rebalanceArtist` 均不建立/变更 display_name；`updateAccount({displayName})` 唯一调用方是 `renamePlatformAccount`（names.js:40），已在表内 |
| 3 | recomputeStandardName 是否该标 `[选择]` | **不成立（无须标签）** | r4 两处内联重算（r4 §3.4 步骤 4—5、rename 步骤 5—6）收成一处函数：输入（`currentSourceNames()`）、计算（`resolveStandardName`）、落点（`setCurrentName`）、调用点（apply/rename）全部不变，是执行 R4SR-02「保持重算单一权威」二审指令的代码组织，未新决任何 02 未定事项 |
| 4 | R4SR-04 期望放宽是否恒真/自我豁免 | **不成立（断言有效）；边缘情形列 NFR5-02** | 断言可证伪：当前 tests/ 五词 0 命中（实测），加断言后恰 checker 自身 1 文件；任何其它测试文件出现五词即 FAIL——仍证明「未为收口制造测试消费者」。边缘：若真实消费者被塞进 checker 文件自身，数组无法区分正则文本与真实 import（NFR5-02，非阻断：该文件是服务器侧测试，import web store 属显眼异常，审核可见） |
| 5 | 删 `listNames.length===3` 后 GM-005「别名仍保留」是否仍被覆盖 | **成立覆盖（疑点不成立）** |三名 `searchArtists` deepEqual `[artistId]`：fresh 夹具仅一画师，命中 `[1]` 要求每个名字都是未证伪可检索行；行缺失则 `[]`、污染则数组变长，均 FAIL。脚本 A 541 行实测 `searches:[[1],[1],[1]]`。行数计数不是 GM-005 判据（原件核对，§3 R4SR-05 行） |
| 6 | 脚本 D 的 U1/U2 行为输出是否被当验收条件 | **不成立** | U1/U2 落盘断言为零：§4.3 B01 测试只断言 `currentName(a)==='Y_BOUND'`（可观察行为，且不唯一依赖 U1/U2——E01a 在 REPLACE/MERGE 两语义下均过）；脚本 D 定位是「所选语义后果的自证证据」（r5:382 明言「输出证明所选语义的后果，不是确定失败的断言」），未写入任何测试文件、未进 §6/§7 断言清单 |

## 5. `[选择]` 清单

| 位置 | 内容 | 理由 | 替代 | 裁定 |
|---|---|---|---|---|
| r4 §3.2（保留） | schema 001 一次成型、`source_names` JSON 列、kind 收窄、部分唯一索引 | 有 | a—d 四项 | 该标已标，保留有效 |
| r4 §4.1（保留） | 守卫收口含 `candidate_not_found`；文件名保留 | 有 | 各两项 | 该标已标，保留有效 |
| r4 §5.1（保留） | store 收窄改法；保留 `Vue.observable` | 有 | 各两项 | 该标已标，保留有效 |
| r5 §3.2 U1 | `source` INSERT-only、`setCurrentName` 去 `source=?` | G-CAND-78 留存（原件已核） | UPDATE 随写更新（现状 `repository.js:94`） | **该标已标**，齐备 |
| r5 §3.3 U2 | setSourceNames REPLACE 缺席清空；currentSourceNames 排除证伪不排除 former | 快照语义＋G-CAND-78 证伪排除（原件已核） | a′/b′/b″ 三项及后果 | **该标已标**，齐备 |
| r5 §4.2「writeBinding 只登记不重算」 | 绑定不产生标准名 | 三点理由＋脚本 E 证明替代破坏保留的 E02 → 该取舍被保留约束**强制**，非自由选择 | bind 内重算（被否有据） | 未贴标签但**不构成越权**；建议 r6 一并补标求体例一致（NFR5-03） |
| r5 §4.2 边界「不为改判分支回清旧画师来源；source_names 不由账号在否派生」 | 账号离开画师（改判/解绑/归档）后来源事实存续 | 仅「不做后置补数据」一词（错位引用），**无替代方案** | 改判/解绑时清除对应键（写时、同事务，不属禁止项） | **该标未标 → FR5-01(a)，越权** |
| r5 §4.2（未规定） | writeBinding 登记对空 `display_name` 的处理（`normalizeBindingInput` 允许 `''`，:79；apply 路径有「真值键」过滤而登记路径无） | — | 登记空名（产生空名别行）vs 跳过登记（与 apply 真值过滤一致） | **该标未标 → FR5-01(b)，越权**（后果轻微，见 §7） |

「该标未标」合计：2 处（同属 §4.2 新写入路径语义面，并入一项阻断）。

## 6. 新增断言独立复放记录

全部按 r5 原文逐字转写复放（根目录 PowerShell，`@'…'@ | node --input-type=module`，`:memory:`/进程内 overlay，未落盘）：

| 脚本 | 本席实测输出 | 与 r5 声称 |
|---|---|---|
| A（§1.3） | `R4 E01a WIKI_NEW`／`R4 E01b Y_NAME`／`R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}`／`R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}`／`R4 541 {"currentName":"Y?","searches":[[1],[1],[1]]}`／R5 五行：E01a `WIKI_NEW`、E01b `Y_NAME`、E02 同 R4、`B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{…,"y":"Y_BOUND",…,"p":"P_NEW"}}`、541 同 | **逐字一致**（10/10 行） |
| B（§1.4） | `R4SR-03 account/artist/name/candidate` 均 `["src/server/identity/account-guard.js"]`；`old-file-scope ENOTDIR`；`old-zero-selfproof ["src/server/identity/account-guard.js"]`；`R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]` | **逐字一致**（7/7 行） |
| C（§1.5） | `export-const-uiState []`／`dead-fields []`／`uiState-only ["src/web/shell/store.js"]` | **逐字一致**（3/3 行） |
| D（§1.6） | `U2-replace-before {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD`／`U2-replace-after {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW`／`U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}`／`U1-source-immutable {"source":"p","kind":"current"}` | **逐字一致**（4/4 行） |
| E（§4.4，按 r5 给出的改法自行组装） | `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}` | **逐字一致**，与 §1.3 期望 `["Y_OLD"]` 不符，被否替代成立 |

辅助 grep 复核（r5 §1.2 全部属实）：identity 域 `if (!` 15 处（9 守卫＋6 非守卫，位置逐一相符）；`_not_found` 9 处/3 文件；tests 五词 0 命中；src/web 五词 6 行全在 store.js；AppBar.vue togglePanel 3 处；`repository.js:94` 含 `source = ?`；import-graph.test.js 断言在（r5 称「4 断言」，实测 6 条 assert 分属 4 个用例，口径差异、不改判定）。

02 原件核对：GM-005（list[4]）无 `kind`/行形态要求 ✓；G-CAND-78 在 `G_CURRENT_EFFECTIVE_CLEAN.json:477` ✓，含「原始来源…留存」与「不再参与…搜索及自动身份辅助判断」两处依据 ✓；GM-243/213/130/294/295 与 r5 用法相符 ✓。**引用索引勘误**：r5:21 与 r5:330 写「GM-213=list[13]」，实测 GM-213=list[19]，list[13]=GM-090（r4 二审 §1 的索引是对的）→ NFR5-01。

## 7. 阻断项

### FR5-01 §4.2 新写入路径两处语义决定未标 `[选择]`（R4SR-01 残留）

- **现象**：r5 为 R4SR-02 补齐 `writeBinding` 登记来源事实时，在 r5:415（§4.2 边界）与 r5:408（§4.2 表 writeBinding 行）作出两个未被 02 原件唯一决定、也未贴 `[选择]` 标签的语义决定：
  - (a) 账号离开画师（`reassignAccount` 改判 `:108/:128`、`unbindAccount`、`archiveAccount`）后，来源画师的 `source_names` 对应键**不回清**，并宣称「source_names 是外部馈入的来源事实，不由账号在否派生」。理由栏仅「不做后置补数据」——此系对 R4SR-02 禁令的错位引用：改判事务内的写时清除不是事后补数据；真实替代方案（写时清除对应键）存在且未被比较。该决定可观察（本席 S1/S2 复现：改判后旧画师保留陈旧来源事实并入后续重算输入）。
  - (b) `normalizeBindingInput`（binding.js:79）允许 `displayName === ''`，登记路径「`setSourceName(artistId, platform, 该账号落定后的 display_name)`」未规定空名处理：按字面实现会对空名 `ensureName` 产生空名别行并使该来源键指向它；apply 路径有「真值键」过滤（r4 §3.4 步骤 2）而登记路径无，两条来源写入路径语义不一致。后果轻微（空串在 `resolveStandardName` 为 falsy，不污染标准名；空名行不被非空检索命中），但语义未规定即施工。
- **复现**：`Select-String -Path "artifacts/B03/remediation-plan-r5.md" -Pattern '\[选择\]'` → 命中仅 §0.3/§3.2/§3.3/§9.2，§4 无一命中；读 r5:404—415。行为后果复现见 §4 疑点 1（S1/S2 内存脚本，输出已列）。
- **期望**：每个未被 02 唯一决定的取舍在方案阶段以 `[选择]`＋理由＋替代＋行为后果标出（AGENTS.md §4.4；r4 二审 R4SR-01「不得将补标推迟到编码阶段」；r5:357 自认「标签在方案审时即可裁定」）。
- **实际**：两处均无标签、无替代方案；(a) 的理由为错位引用。
- **违反**：AGENTS.md §4.4「未标的 `[选择]` 视为越权」（R4SR-01 同款判据）；(a) 兼及最高要求第 5 项的可审核性（新权威事实的生命周期未声明即落盘）。
- **整改方向**（不预判选择对错，只要求走规定程序）：对 (a)(b) 各补 `[选择]` 标签（含真实替代比较），或给出 02/既有裁定依据证明其被唯一决定；不必扩大修改半径，登记/离开语义一次说明即可。

## 8. 非阻断项

- **NFR5-01**：r5:21、r5:330 判据出处表「GM-213=list[13]」索引错误（实测 list[19]，list[13]=GM-090）。规则以 ID 引用、实质可核，属记录层指针勘误；随 r6 修订一并更正即可，不改变任何判定。
- **NFR5-02**：R4SR-04 新断言无法区分「checker 文件内的正则文本」与「checker 文件内的真实 import」——若未来有人在 `schema-negative.test.js` 内真实 import `uiState`，断言仍过。非阻断：现状无此消费（实测 tests 0 命中），checker 是服务器侧测试文件、import Vue web 模块属显眼异常，人工审核可见；不为该假设加第二套扫描（第 4 项）。
- **NFR5-03**：「writeBinding 只登记不重算」未贴 `[选择]` 标签但被保留约束强制（脚本 E 实测 bind 内重算破坏 E02 的 `formerNames=['Y_OLD']`，而 E02 是二审实测保留的回归期望），不构成越权；建议 r6 补标签求体例统一。
- **NFR5-04**：r5 §8.1 称 import-graph「4 断言」，实测该文件 6 条 assert 分属 4 个 test 用例，计数口径差异；「均不改」的实质判定不受影响。

## 9. 五项逐条表态

| # | 最高要求 | 表态 | 理由 |
|---|---|---|---|
| 1 | 功能完整 | **PASS（设计层）** | R4SR-02 三入口贯通经 binding.js 实际分支核对无遗漏，B01 补齐真实入口（实测 `Y_BOUND`），E01a/E01b/E02 保留且输出与 R4 列一致，全部新增断言经独立复放可执行，无 seq 减少 |
| 2 | 模块化 | **PASS** | 改动限于 sql/repository/names/binding/store 既有分层＋两个既有测试文件；`names.js` 不 import `binding.js`（import-graph 既有断言保持）；领域内存库可测 |
| 3 | 禁止补丁套补丁 | **PASS** | 来源事实「一写（setSourceName/setSourceNames）一读（currentSourceNames）一算（recomputeStandardName）」，守卫收 4 码 1 文件，schema 001 一次成型；r4:207/215 的自相矛盾断言被替换为与权威实现一致的断言 |
| 4 | 禁止给不存在的东西加判定、校验 | **PASS** | 不制造消费者、不提前建 M5、不加前置条件、U1/U2 无空值回退；541 不验 kind；FR5-01(b) 是「未规定的后果」而非新增判定，整改走标签程序即可 |
| 5 | 必须留下良好的修改空间 | **PASS** | 同一事实（各来源当前名）收敛一处、重算一处；541 与 kind 取值脱耦；新增入口/实体/状态各只触一个点；FR5-01 的整改仅限 §4.2 文字补标，不牵动结构 |

**最终：FAIL。** 唯一阻断 FR5-01（§4.4 程序性越权，非五项结构性缺陷）。R4SR-01 须随 FR5-01 一并视为收口；R4SR-02—05 本轮整改有效，r6 若仅补标签而无结构改动，按 AGENTS.md §5 重审触发线仍属内容层（方案为待审候选本身），须重走一审。本报告未核验项：未执行全量测试套件与 build（保持只读边界）、未逐项复核 m01-tree 41 文件条目（仅核其登记文件哈希，r4 二审已逐项核对）、fill.json notes[13] 原文未重读（仅哈希绑定，本轮判定未引用其内容）。本席不宣布 B03 完成权，二审提交与否由主控裁定。
