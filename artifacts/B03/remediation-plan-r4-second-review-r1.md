# B03 整改方案增补 r4 独立二审 r1

## 1. 候选绑定

本席开工第一步实测：r4 为 **40,316 B / SHA256 39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB**；r4 一审报告为 **18,299 B / 5CEE8D6F35CF78823FC076C5ED994F24703DC8641B73F94852BF001EE7918FAD**；代码二审报告为 **31,737 B / DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB**；r3 为 **121,540 B / 12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C**；m01-tree 为 **4,132 B / 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7**。五份均与派单一致。**审核绑定此哈希**，不适用于后续内容变更。

| 简称 | 实际文件 | 实测行数（PowerShell Get-Content） |
|---|---|---:|
| r4 | artifacts/B03/remediation-plan-r4.md | 347 |
| r4 一审 | artifacts/B03/remediation-plan-r4-first-review-r1.md | 133 |
| 代码二审 | artifacts/B03/code-second-review-r1.md | 356 |
| r3 | artifacts/B03/remediation-plan-r3.md | 944 |
| m01-tree | artifacts/B03/candidates/m01-tree.txt | 41 |

r4 末尾有换行，按 `text.split('\n').length` 计为 348；派单和一审的 348 与上述 347 是计数口径差异，不是候选变化。本报告的 `r4:行号` 采用 PowerShell 的物理行号。

补充核验：m01-tree 登记的 **41/41 文件字节与哈希全部一致**；fill.json 为 194,675 B / `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB`；rule-table.md 为 363,663 B / `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253`；construction-plan.md 为 59,964 B / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD`。代码一审报告也核对为 23,872 B / `67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70`。

审核日期：2026-11-05。独立只读二审，未创建子代理、未参与实现；除本报告外未写文件。通读 r4 全文、一审全文、代码二审全文；按需要读取当前绑定代码、测试、r3/施工方案相关职责及规则落点。没有读取禁止的 tag、旧工程、历史会话或生产凭据，没有启动服务。

权威核查包括 AGENTS.md §0—§5/§7、06 两份工程决定与效力裁决、09 中相关裁决检索、fill.json notes[13]、02 原件。规则定位：`GM_F01.json:1` 的 GM-005=list[4]、GM-090=list[13]、GM-130=list[14]、GM-213=list[19]、GM-243=list[25]、GM-294=list[26]、GM-295=list[27]；`G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-78 为零基 list[71]（seq 72）。rule-table.md 对应行为位置为 :23、137、146、147、152、158—160；表不是规则来源。

## 2. 结论

**DECISION: FAIL**

确认 **5 项阻断 R4SR-01—R4SR-05**，另登记 **2 项非阻断 NF4SR-01—02**。一审的 FIRST_REVIEW_PASS 不成立。

指定的 E01a/E01b/E02 在按方案构造的内存模型中均能通过，但这只证明三个给定输入序列可解。方案遗漏了现有绑定写入对新来源事实的维护；另有三处静态断言确定失败，且仍将 `kind` 的工程表示写入规则验收条件。不得依据一审仿真通过进入编码。

本结论针对方案及一审论证，不宣布当前代码已按 r4 实现。当前代码仍绑定原代码二审的 FAIL；本报告不把阶段审转换为 B03 的 196 条全批完成。

## 3. 阻断项

### R4SR-01 工程决定漏标并缺少对应替代方案，不能降格为记录层

- **位置**：r4:111、128—134；一审:100—107、117。r4:13 预告 §3.3 有 `[选择]`，但该节实际没有。
- **现象**：U1 决定 `source` 只在 INSERT 写、`setCurrentName` 不再更新；U2 决定来源快照使用 REPLACE（缺席键清空），并明确读取时如何处理证伪和 former。这些更新/缺席语义没有在原件中指定为唯一实现。文中给了部分规则关联，但未将这些决定明确列入带理由和替代方案的选择说明。一审承认“该标未标”，却让编码阶段补标。
- **复现命令**：在工程根目录执行：

```powershell
$p = "artifacts/B03/remediation-plan-r4.md"
$x = Get-Content -LiteralPath "$p" -Encoding UTF8
111,128,129,130,131,132,133,134 | ForEach-Object { '{0}: {1}' -f $_,$x[$_-1] }
$x[121..134] | Select-String -SimpleMatch '[选择]'
Select-String -LiteralPath "AGENTS.md" -SimpleMatch '未标的 `[选择]` 视为越权'
```

- **期望**：能将每个未被原件唯一决定的取舍定位到明确覆盖它的 `[选择]`、理由、替代方案；方案审时即可裁定。
- **实际**：§3.3 标签命中 0；§3.2 虽有 schema 选择总标题，但所列替代主要比较 schema 表达，没有比较上述快照替换/合并、出处更新及过滤的行为取舍。不能由一个泛化 schema 标题替代缺失的语义选择说明。
- **违反**：**AGENTS.md §4.4 的明确禁令**，以及本单第 4 项独立判定要求。这是施工语义的授权与可审核性缺口，不属于 §5 列举的审核指针、审核记录行、哈希勘误等记录层变动。不能因“更保守”“没有旧测试钉住”豁免。
- **必须整改**：在下一方案候选明确覆盖 U1/U2 的选择、理由、替代及行为后果，保持原件约束；不得将补标推迟到编码阶段。本项不预判这些选择必然错误，阻断的是未经规定方式裁定便施工。

### R4SR-02 新权威来源事实没有覆盖已有绑定写入口，P 改名会漏掉已知 Y 名

- **位置**：r4:85—88、128—155、166；现有 `src/server/identity/binding.js:85—150`、`routes.js:43—56`、`repository.js:117—128`。r4 对 binding 的改动仅为守卫替换，没有为绑定名称维护 `source_names`。
- **现象**：新画师 `source_names` 默认 `{}`；`writeBinding` 可直接建立带显示名的 Y/P 账号。P 改名只 merge P 一键，然后完全改读 `currentSourceNames`，不再读取已有 Y 账号。因此有效 Y 名已在本地绑定事实中，仍被当作缺失。
- **复现命令**：执行 §6.2 全段，观察 `B01-bind-only`；该段使用当前真实 `writeBinding`，只在当前进程实现 r4:126—155 写出的新名称算法。对照 §6.3 的未改装基线命令。
- **期望**：无 YWiki，Y、P 都有已知名称时，P 改名后仍按 GM-005 取 `Y_BOUND`；不能给现有绑定入口暗加“先调用 applyArtistNames”的前置条件。
- **实际**：基线输出 `BASELINE-bind-only Y_BOUND`；方案模型输出 `B01-bind-only expected=Y_BOUND actual=P_NEW`，输入变成 `{ywiki:null,y:null,d:null,p:'P_NEW'}`。E01a/E01b/E02 都先调用 `applyArtistNames`，所以没有暴露缺口。
- **违反**：最高要求 **1、5**；02/GM_F01.json 的 **GM-005**，及 seq 556 已登记的改名重算面。`POST /api/accounts` 后直接 PATCH 是当前真实调用链，未见上层保证先写快照；这不是未来来源适配器或旧数据兼容问题。
- **必须整改**：在既有绑定、名称域、仓储职责内，明确并贯通当前所有合法入口对来源事实的维护；保持重算单一权威，不能恢复两套读入、添加读时纠偏或事后补数据。补上述可观察回归断言。这里只要求补齐真实入口，不替实现席指定存储方案。

### R4SR-03 守卫负向断言与保留的权威实现矛盾，且复用 scan 的参数类型错误

- **位置**：r4:191—207、215、307；`tests/integration/identity/schema-negative.test.js:27—40`；`src/server/identity/account-guard.js:4—8`。
- **现象 A**：r4:207 第一条把 `binding.js` 文件传入只接受目录的既有 `scan()`。它会先 `readdirSync(file)`，不会返回 `[]`。
- **现象 B**：同一行第二条要求身份域全目录的 `getAccount ... notFound('account_not_found')` 为 0；但 r4:191/202 明确保留的 `requireAccount` 正是这一实现。收口后正确答案仍含 `account-guard.js`。r4:215 的全目录 `!x` 为 0 自证也与四个真实守卫矛盾。
- **复现命令**：执行 §6.4。该脚本直接提取现有 `scan()` 原函数；仅在内存读取副本中去掉 binding 的复制抛错，模拟本轮收口。
- **期望**：消费方没有第二套存在性规则，权威守卫恰一处；所给测试命令能通过正确实现。
- **实际**：`A-file-scope ENOTDIR`；`B-after-binding-cleanup ["src/server/identity/account-guard.js"]`，均与方案的 `[]` 不符。删除正确守卫才追求全域 0，会破坏 R2C-03 的改法。
- **违反**：最高要求 **1**（验收不可执行/无法取得真实全绿）、**3、5** 所要求的单一权威结构与其验收不得互相冲突。不是仅有诊断 grep 写宽：该断言被明确要求落进全量测试。
- **必须整改**：下一候选使断言遵守现有 scan 的目录契约，并只排除消费方的重复实现、保留对唯一权威实现的正向断言；同步收窄错误的全目录零命中自证。不得为通过断言删掉真实存在性守卫。

### R4SR-04 全 tests 零命中会命中断言自身，正确的 UI 收窄也无法通过

- **位置**：r4:231—236、242、309；`schema-negative.test.js:28—40`。
- **现象**：要求在 schema-negative.test.js 中新增 `scan(/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/, ['tests']) → []`。scan 读全文件文本，该 regex 字面量本身就含五个待查词；它所在的测试文件属于扫描范围。
- **复现命令**：执行 §6.4 的 C 部分；只把拟新增断言拼入该测试的内存读取文本，没有向磁盘写入。
- **期望**：验证没有制造真实消费者，同时允许验收断言描述被验对象。
- **实际**：`C-test-self ["tests/integration/identity/schema-negative.test.js"]`。即使所有产品改法已正确完成，该测试仍确定失败；原始 tests 里零消费者不能推出新增断言后的零文本命中。
- **违反**：最高要求 **1**；本单要求方案给出可执行、可复现的验法。不能用一审仅仿真名称域的通过结果覆盖 UI 静态验法失败。
- **必须整改**：下一候选让扫描对象和匹配语义能区分真实使用与检查文本，消除自命中；不制造消费者、不扩建 M5、不写新的产品公开面来满足测试。

### R4SR-05 修订的 541 验收仍把 kind 存储选择写成通过条件

- **位置**：r4:164，对照 :13、301、315；一审:51、84、121；原用例 `tests/integration/identity/names.test.js:14—25`。
- **现象**：方案删除旧 `platform` 断言，却新增 `kind==='current'` 恰 1 行的硬条件，并将它描述为“不验 kind 枚举”。这仍要求实现采用选定的互斥分类表示。GM-005 没有要求这个字段及行形态。
- **复现命令**：

```powershell
$x = Get-Content -LiteralPath "artifacts/B03/remediation-plan-r4.md" -Encoding UTF8
13,164,301,315 | ForEach-Object { '{0}: {1}' -f $_,$x[$_-1] }
$gm = Get-Content -LiteralPath "_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F01.json" -Encoding UTF8 | ConvertFrom-Json
$gm | Where-Object { $_.id -eq 'GM-005' } | Format-List id,rule
```

- **期望**：541 的通过条件是优先级、标准名结果、别名保留与检索行为；不因可观察行为正确的其他表示未提供 `kind='current'` 而失败。
- **实际**：r4:164 仍明确要求该内部表示与计数；既有 :18 的当前名值断言、:22—24 的三名检索断言不能消除这个额外条件。`listNames` 返回 kind、hover 的现行实现使用 kind，只能证明当前实现依赖它，不能使其成为原件指定的验收条件。
- **违反**：**本单第 1/5 项明确约束**、AGENTS.md §4.3/§7.3 的“方案不作通过条件”口径；最高要求 **5**，把无规则依据的内部表示增加为必须同步的验收事实。
- **必须整改**：下一候选删除作为 541 通过条件的 kind 分类计数，保留标准名优先级与三名检索等行为断言；确需结构验证时，必须说明它直接验证哪项结构要求，不能继续将 schema 选择冒充 GM-005 判据。

## 4. 非阻断项（只登记，不要求整改）

### NF4SR-01 来源快照与账号显示名可分歧，尚不能据此判同一事实重复

对应一审 NFR4-04。位置 r4:110、128—133、151—158；一审:120。§6.2 实测：`apply({p:'P_NEW'})` 后来源快照 P_NEW、账号显示名 P_OLD，悬停平台名仍为 P_OLD，搜索 P_NEW 命中。

**非阻断理由**：按当前接口，来源快照是画师级的来源选名，账号显示名是具体账号属性；GM-130 允许同平台多个真实账号，一个来源键不能等同于所有账号的显示名。02 没有要求给定快照时改写全部账号，也没有规定这两次独立输入必须同步。用 id 引用名称实体可以避免再存一份名称字符串；“有引用”本身不等于“重复保存名称事实”。不能仅凭值分歧判最高要求第 5 项失败。

一审所谓“暂态”没有自动消解的已交付调用链证据，本报告不承诺它会自行消失，也不借“旧代码也这样”或“后续抓取会接入”豁免当前职责。**真实绑定事实未进入新选名输入的确定缺口已单独按 R4SR-02 阻断**，不能以本条反向豁免。

### NF4SR-02 §6.2 的 PowerShell UI 诊断命令不能给出所称计数

位置 r4:311。原命令使用 `-Pattern "uiState\|filterMode\|searchDraft\|scroll\|overlay"`，在 PowerShell/.NET regex 中 `\|` 匹配字面管道符；`"tests/**/*"` 还会把中间目录传给 Select-String，并非可靠的递归文件枚举。

复现原命令实测有目录访问错误且 0 命中；用 `Get-ChildItem -LiteralPath "src/web" -Recurse -File | Select-String -Pattern '\b(uiState|filterMode|searchDraft|scroll|overlay)\b'` 对未改候选实测 6 行命中。

**非阻断理由**：这是一条辅助诊断命令的取证范围/表达错误，本身不证明产品仍有无消费者状态；它不在拟落盘测试的执行逻辑内。真正无法通过的拟落盘断言已按 R4SR-03/04 列为阻断。本条不要求整改，不要求重做原 NF2-02 的路由 grep。

## 5. 对一审 NFR4-01—05 与 U1/U2 的裁定

| 一审编号 | 二审裁定 | 依据 |
|---|---|---|
| NFR4-01 | **升为阻断 R4SR-01** | 已承认的语义选择漏标受 AGENTS.md §4.4 约束；不是可延后到编码阶段的记录文字。§0:13 的指针缺标签并入同项，不重复计数。 |
| U1 | **升为阻断 R4SR-01 的 U1 部分** | G-CAND-78 支持原始来源留存，但未指定唯一的出处字段更新模型；仅凭更保守或旧测试未断言，不能豁免选择声明与替代比较。此处不判“不覆盖 source”违反 72。 |
| U2 | **升为阻断 R4SR-01 的 U2 部分** | REPLACE/缺席清空是工程语义选择；证伪排除有原件依据，former 可仍是某来源当前名也合理，但不能据此把整组快照/过滤决定当作已完整声明。 |
| NFR4-02 | **撤销，不构成缺陷** | r4:134 的“旧 current→former、目标行→current”及保留现有 :92→94 已给出安全顺序。§6.5 实测先 demote 正常，反向才违反唯一约束；不能要求为错误实现再添防御。 |
| NFR4-03 | **撤销，不构成缺陷** | §6.2 实测人工设 MANUAL 后 P 改名选回仍有效的 Y_NAME；基线该组合取 P_NEW。GM-005/243 没有授予人工标准名永久压过来源优先级的规则；GM-001/002 的人工绑定优先不能移用于标准名。此变化与已登记的改名重算一致，无须为保留错误的低优先级结果加覆写层。 |
| NFR4-04 | **维持非阻断 NF4SR-01** | 画师来源选名与具体账号显示属性可以是不同事实；没有足以认定必须同值的原件规则。明确不承诺其为自动消失的暂态。 |
| NFR4-05 | **升为阻断 R4SR-05** | 返回形状是现行实现，不是 GM-005 指定的存储形状；附加 kind 计数仍是通过条件。不能因同时有行为断言而豁免。 |

一审:26 的“六处齐备、两处轻量缺口”与 :117 的非阻断裁定，无法满足 §4.4。一审:51 把修订断言解释为已完全替代 kind 枚举，与 r4:164 的字节不符。

## 6. 必查疑点与独立证据

### 6.1 逐项复核结论

| 复核点 | 成立/不成立 | 证据与结论 |
|---|---|---|
| 001 一次成型是否属于后置迁移 | **不成立** | r4:106—120 明确改既有 001，不加 005/006/ALTER 或旧库兼容；与当前 001:1、r3 R01 的新基线口径一致。§6.2/6.5 都直接用内存中新建 schema，不对已有盘库修缮。不推导旧开发库会自动升级。 |
| 删除 platform 是否删了原始来源/历史 | **不成立** | 删除的是 kind 值；source 和名称行仍保留，ensureName 命中不改出处，E02 仍检索旧名并保持 former。G-CAND-78 不要求存在 platform 这个分类值。 |
| source_names 指 artist_name.id 是否重复保存 name | **不成立（仅就引用设计）** | :110 保存来源到名称实体的关系，不再保存第二份名称字符串；同名可供多来源引用。账号显示属性和来源选名的边界见 NF4SR-01；未覆盖绑定写入见 R4SR-02。不能从“使用 id”自动推导整个生命周期已满足第 5 项。 |
| currentSourceNames 不排除 former 是否冲突 | **不成立** | former 表示曾为标准名，仍可恰为某来源当前采用的名字；E02 中 P 当前取 Y_OLD、Y 当前取 Y_NEW 可以并存。证伪行被排除；不会因 source 字段保留初始出处而把它错认成最新 YWiki。 |
| 扩大到 candidate_not_found 是否越权 | **不成立** | 代码二审:76 已授权“其余重复错误码/同语义存在性规则”在既有职责收口。现有 binding:170—172/190—192 确有两个同语义守卫；r4:186 另带选择及替代。改后仍有真实调用方，没有新增产品能力或错误框架。 |
| §3.4 步骤 3 与 E02 formerNames=['Y_OLD'] 矛盾 | **不成立** | §6.2 实测该精确结果。P_OLD 已由 apply 的 ensureName 入表，Y_OLD 已因 Y 改名 demote，守卫使 P 两次改名都不另插 former；没有按字符串硬拼悬停结果。 |
| 部分唯一索引需要方案另加顺序防御 | **不成立** | §6.5 反向先 promote 抛唯一约束，按 :134 的 demote→promote 得 NEW。保留现有顺序足够；一审 NFR4-02 撤销。 |
| §3.5 漏列现有 CHECK 枚举断言 | **不成立** | schema-negative.test.js 全 134 行核读，:111 仅查 kind 列存在，无 platform 枚举断言；身份测试搜索 kind/platform 仅 names.test.js:21 命中。别表 kind 不受影响。现有测试影响清单对删除 platform 的影响完整，但拟新增断言仍有 R4SR-03—05。 |
| NFR4-03 的组合变化是功能缺陷 | **不成立** | 取回仍有效 Y_NAME 符合 GM-005；不虚构人工标准名永久锁定策略。输出见 §6.2/6.3。 |
| 一审名称仿真能证明整个方案无歧义且验法可落地 | **不成立** | 一审:30 没有给出仿真源码或可复放命令；独立模型能重现其三个正向输出，说明这些数字可行，但不能核实其未提供的实现字节。它没有覆盖 §4/§5 的扫描，也没有覆盖 B01 真实入口。 |
| 一审内存 ALTER 证明 schema 负向约束已验证 | **不成立** | 一审:30 披露内存 ADD COLUMN 与建索引，未提供删 platform CHECK 的可核证据；内存 ALTER 本身未违反只读或产品禁迁移，但不能当作 001 最终 schema 的验收。§6.5 另用直接新建 schema 验证实际约束。 |
| §7 的 NF2 与挂账被塞入本轮改法 | **不成立** | r4 §2—§6 没有新增改名审计事件、R14 删除符号承接断言、路由 grep、seq 552/539 判定或新 UI。binding:83 注释不在改法；identity_event、health 仅在 §7 挂账。原四项 NF2 的实质边界保持。 |

**仿真与文面的具体界线**：E01a/E01b/E02 算法能自洽，不能据此认定 r4:207/236 能返回空数组；一审:51/84 所谓 541 已改为纯行为，实际仍有 :164 的 kind 条件。另，一审:48 用“三次序列没有覆盖 former”证明“0 UPDATE 既有行”，最多说明该序列的最终历史身份未丢，不能证明所有更新路径不存在。r4:134 的 setCurrentName 本就要 UPDATE kind；本报告只把 ensureName 不 UPDATE 作为限定命题，不混为全仓零更新。

### 6.2 可复放的方案模型（全部数据库和函数替换仅在当前进程）

下面不是被审实现，不是代码通过证据。它按 r4:110—155 的明确步骤构造解释，复用当前绑定写入、仓储、事务、优先级、悬停及检索；没有替绑定入口补写方案未要求的来源登记。它既复核一审正例，也展示按同一文字执行仍然失败的真实入口。根目录 PowerShell 执行，不创建文件：

```powershell
@'
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding } from './src/server/identity/binding.js';
import { resolveStandardName, hoverNames, renameArtist, searchArtists } from './src/server/identity/names.js';
function fresh() {
  const db = new DatabaseSync(':memory:');
  for (const file of fs.readdirSync('src/server/db/migrations').sort()) {
    let sql = fs.readFileSync('src/server/db/migrations/' + file, 'utf8');
    if (file === '001_identity.sql') {
      sql = sql.replace('id INTEGER PRIMARY KEY,',
        "id INTEGER PRIMARY KEY, source_names TEXT NOT NULL DEFAULT '{}',");
      sql = sql.replace("('current','former','platform','alias')",
        "('current','former','alias')");
      sql += "\nCREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind='current';";
    }
    db.exec(sql);
  }
  const repo = createIdentityRepository(db);
  const read = a => JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  const put = (a, s) => db.prepare('UPDATE artist SET source_names=? WHERE id=?').run(JSON.stringify(s), a);
  repo.ensureName = (a, name, source) => repo.listNames(a).find(n => n.name === name)?.id
    ?? repo.addName({ artistId: a, name, source, kind: 'alias' });
  repo.setSourceNames = (a, s) => put(a, Object.fromEntries(Object.entries(s)
    .map(([key, name]) => [key, repo.ensureName(a, name, key)])));
  repo.setSourceName = (a, key, name) => put(a, { ...read(a), [key]: repo.ensureName(a, name, key) });
  repo.currentSourceNames = a => Object.fromEntries(['ywiki', 'y', 'd', 'p'].map(key => {
    const id = read(a)[key];
    const row = id === undefined ? null : repo.getName(id);
    return [key, row && !row.is_falsified ? row.name : null];
  }));
  repo.setCurrentName = (a, name, source) => {
    const old = repo.listNames(a).find(n => n.kind === 'current');
    if (old?.name === name) return old.id;
    const id = repo.ensureName(a, name, source);
    if (old) db.prepare("UPDATE artist_name SET kind='former' WHERE id=?").run(old.id);
    db.prepare("UPDATE artist_name SET kind='current',is_falsified=0 WHERE id=?").run(id);
    return id;
  };
  return { db, repo };
}
function apply(repo, a, s) {
  return repo.transaction(() => {
    const snapshot = Object.fromEntries(['ywiki', 'y', 'd', 'p'].filter(k => s[k]).map(k => [k, s[k]]));
    repo.setSourceNames(a, snapshot);
    const standard = resolveStandardName(repo.currentSourceNames(a));
    if (standard.name) repo.setCurrentName(a, standard.name, standard.source);
    return standard;
  });
}
function rename(repo, id, newName) {
  return repo.transaction(() => {
    const account = repo.getAccount(id);
    const a = account.artist_id;
    const oldName = account.display_name;
    repo.updateAccount(id, { displayName: newName });
    if (oldName && oldName !== newName && !repo.listNames(a).some(n => n.name === oldName)) {
      repo.addName({ artistId: a, name: oldName, kind: 'former', source: account.platform });
    }
    repo.setSourceName(a, account.platform, newName);
    const standard = resolveStandardName(repo.currentSourceNames(a));
    if (standard.name) repo.setCurrentName(a, standard.name, standard.source);
    return repo.currentName(a);
  });
}
const bind = (repo, a, platform, name) => writeBinding(repo,
  { artistId: a, platform, accountUid: platform + '-1', displayName: name }).account.id;
{
  const { db, repo } = fresh(); const a = repo.createArtist(); const p = bind(repo,a,'p','P_OLD');
  apply(repo,a,{ywiki:'WIKI_OLD',p:'P_OLD'}); apply(repo,a,{ywiki:'WIKI_NEW',p:'P_OLD'});
  console.log('E01a',rename(repo,p,'P_NEW')); db.close();
}
{
  const { db, repo } = fresh(); const a = repo.createArtist(); const p = bind(repo,a,'p','P_OLD');
  apply(repo,a,{y:'Y_NAME',p:'P_OLD'});
  console.log('E01b',rename(repo,p,'P_NEW')); db.close();
}
{
  const { db, repo } = fresh(); const a = repo.createArtist();
  const p = bind(repo,a,'p','P_OLD'); const y = bind(repo,a,'y','Y_OLD');
  apply(repo,a,{y:'Y_OLD',p:'P_OLD'}); rename(repo,y,'Y_NEW'); rename(repo,p,'Y_OLD'); rename(repo,p,'P_NEW');
  console.log('E02',JSON.stringify(hoverNames(repo,a))); db.close();
}
{
  const { db, repo } = fresh(); const a = repo.createArtist();
  bind(repo,a,'y','Y_BOUND'); const p = bind(repo,a,'p','P_OLD');
  console.log('B01-bind-only',JSON.stringify({expected:'Y_BOUND',actual:rename(repo,p,'P_NEW'),
    sourceNames:repo.currentSourceNames(a)})); db.close();
}
{
  const { db, repo } = fresh(); const a = repo.createArtist(); const p = bind(repo,a,'p','P_OLD');
  apply(repo,a,{y:'Y_NAME',p:'P_OLD'}); renameArtist(repo,a,'MANUAL');
  console.log('NFR4-03',JSON.stringify({afterManual:'MANUAL',afterP:rename(repo,p,'P_NEW')})); db.close();
}
{
  const { db, repo } = fresh(); const a = repo.createArtist(); const p = bind(repo,a,'p','P_OLD');
  apply(repo,a,{p:'P_NEW'});
  console.log('NFR4-04',JSON.stringify({snapshot:repo.currentSourceNames(a),account:repo.getAccount(p).display_name,
    hover:hoverNames(repo,a),searchNew:searchArtists(repo,'P_NEW').length})); db.close();
}
'@ | node --input-type=module
```

本席实测关键输出：

```text
E01a WIKI_NEW
E01b Y_NAME
E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
NFR4-03 {"afterManual":"MANUAL","afterP":"Y_NAME"}
NFR4-04 {"snapshot":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"},"account":"P_OLD","hover":{"formerNames":[],"platformNames":["P_OLD"]},"searchNew":1}
```

这里 rename 使用有效账号直接读取，未仿真不存在账号的错误分支；其返回仅保留本次所需的 standardName 值。真实分派 `applyAccountChange→renamePlatformAccount` 已由当前 binding.js:278 核实。未执行未来 r4 代码，也未将上述模型输出记作原始测试命令通过。

### 6.3 当前绑定代码的对照（未改装模块，SQLite :memory:）

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding, applyAccountChange } from './src/server/identity/binding.js';
import { applyArtistNames, renameArtist } from './src/server/identity/names.js';
const db = new DatabaseSync(':memory:'); migrate(db); const repo = createIdentityRepository(db);
const a = repo.createArtist();
writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-1',displayName:'Y_BOUND'});
const p = writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_OLD'}).account.id;
applyAccountChange(repo,p,{displayName:'P_NEW'});
console.log('BASELINE-bind-only',repo.currentName(a));
const b = repo.createArtist();
const q = writeBinding(repo,{artistId:b,platform:'p',accountUid:'p-2',displayName:'P_OLD'}).account.id;
applyArtistNames(repo,b,{y:'Y_NAME',p:'P_OLD'}); renameArtist(repo,b,'MANUAL');
applyAccountChange(repo,q,{displayName:'P_NEW'});
console.log('BASELINE-NFR4-03',repo.currentName(b)); db.close();
'@ | node --input-type=module
```

实测输出：`BASELINE-bind-only Y_BOUND`；`BASELINE-NFR4-03 P_NEW`。

### 6.4 静态断言的独立复现（不导入测试夹具，不落盘）

```powershell
@'
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const original = fs.readFileSync;
const source = original('tests/integration/identity/schema-negative.test.js','utf8');
const at = source.indexOf('function scan(');
const body = source.slice(at,source.indexOf("\ntest('",at));
const scan = new Function('fs','path','ROOT',body+';return scan;')(fs,path,root);
try {
  console.log('A-file-scope',scan(/notFound\('account_not_found'\)/,['src/server/identity/binding.js']));
} catch (e) { console.log('A-file-scope',e.code); }
fs.readFileSync = function(p,...args) {
  let data = original.call(this,p,...args);
  if (path.resolve(String(p)) === path.resolve('src/server/identity/binding.js')) {
    data = data.replace("if (!account) throw notFound('account_not_found');",'');
  }
  return data;
};
console.log('B-after-binding-cleanup',JSON.stringify(
  scan(/getAccount\([\s\S]*?notFound\('account_not_found'\)/,['src/server/identity'])));
const addition = "assert.deepEqual(scan(/\\b(uiState|filterMode|searchDraft|scroll|overlay)\\b/, ['tests']), []);";
fs.readFileSync = function(p,...args) {
  const data = original.call(this,p,...args);
  return path.resolve(String(p)) === path.resolve('tests/integration/identity/schema-negative.test.js')
    ? data+'\n'+addition : data;
};
console.log('C-test-self',JSON.stringify(scan(/\b(uiState|filterMode|searchDraft|scroll|overlay)\b/,['tests'])));
'@ | node --input-type=module
```

实测：

```text
A-file-scope ENOTDIR
B-after-binding-cleanup ["src/server/identity/account-guard.js"]
C-test-self ["tests/integration/identity/schema-negative.test.js"]
```

文档里的正则使用双反斜杠展示；以上按其意图还原为正常 JavaScript regex，仍失败。没有靠字面转义差异制造缺陷。

### 6.5 部分唯一索引与收窄 CHECK 的独立复现

```powershell
@'
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
let sql = fs.readFileSync('src/server/db/migrations/001_identity.sql','utf8')
  .replace('id INTEGER PRIMARY KEY,',"id INTEGER PRIMARY KEY, source_names TEXT NOT NULL DEFAULT '{}',")
  .replace("('current','former','platform','alias')","('current','former','alias')");
db.exec(sql+"CREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind='current';");
db.exec("INSERT INTO artist DEFAULT VALUES; INSERT INTO artist_name(artist_id,name,kind) VALUES(1,'OLD','current'),(1,'NEW','alias');");
db.exec('BEGIN');
try { db.exec("UPDATE artist_name SET kind='current' WHERE name='NEW'"); }
catch(e) { console.log('PROMOTE-FIRST',e.message); }
db.exec('ROLLBACK');
db.exec("BEGIN; UPDATE artist_name SET kind='former' WHERE name='OLD'; UPDATE artist_name SET kind='current' WHERE name='NEW'; COMMIT;");
console.log('DEMOTE-FIRST',db.prepare("SELECT name FROM artist_name WHERE kind='current'").get().name);
try { db.exec("INSERT INTO artist_name(artist_id,name,kind) VALUES(1,'P','platform')"); }
catch(e) { console.log('REMOVED-KIND',e.message); }
db.close();
'@ | node --input-type=module
```

实测：`PROMOTE-FIRST UNIQUE constraint failed: artist_name.artist_id`；`DEMOTE-FIRST NEW`；`REMOVED-KIND CHECK constraint failed: kind IN ('current','former','alias')`。

### 6.6 验证边界与机械检查

| 命令/检查 | 本席结果 | 能证明的范围 |
|---|---|---|
| node tools/verify-batch-plan.mjs | PASS V1–V7，exit 0 | 分批结构/覆盖，不证明名称功能 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条），exit 0 | 排期覆盖，不证明每条行为完成 |
| node tools/verify-batch-table.mjs B03 | PASS BATCH-TABLE B03；未实现 196，exit 0 | 表格对齐，不改判定 |
| m01-tree 逐项 Get-Item/Get-FileHash | 41/41 匹配，差异 0 | 本次读取的当前代码/测试与候选登记一致 |
| §6.2—6.5 Node 脚本 | 均完成，数据库仅 :memory: | 分别验证模型、基线对照、scanner、索引/CHECK；不等于未来编码测试通过 |
| 原始全量 unit/integration 测试与 build | 未执行 | 现有夹具会创建临时磁盘库，build 会落产物；本轮不越过只读边界，也不需要用旧代码全绿替方案正确性背书 |

未把一审仿真实现当作被审代码，没有声称已验证其未提供的源码、未来实现或完整 B03 seq 行为。测试影响清单的确认也只限当前候选实际测试，不包含被本报告指出必失败的拟新增断言。

## 7. R2C-01—R2C-04 复核表

| 编号 | r4 落点 | 实测 | 符合/不符 | 证据 |
|---|---|---|---|---|
| R2C-01 | §3.2(1)、§3.3、§3.4；:110、128—155 | E01a/E01b 都保持高优先级最新名；但现有 Y/P 绑定未写快照时，P 改名错取 P_NEW | **不符** | R4SR-02；§6.2 B01 与 §6.3 基线；GM-005；新事实缺真实写入口维护 |
| R2C-02 | §3.2(2)、§3.3 ensureName、§3.4 hover；:111、126—134、158 | E02 保持 Y_OLD 为 former，悬停和旧名检索不丢；删 platform CHECK 不删名称/出处 | **符合（设计层改法）** | §6.2 E02、§6.5 CHECK；GM-294/295、G-CAND-78。U1/U2 授权说明与额外拓扑验收另有 R4SR-01/05，不能因此判整案 PASS |
| R2C-03 | §4；:182—215 | 9 处到 4 处、candidate 收口在授权内，方向正确；拟复用 scanner 却 ENOTDIR，且全域 0 与权威守卫矛盾 | **不符** | R4SR-03；§6.4 A/B；代码二审:76；最高要求 3/5 |
| R2C-04 | §5；:221—243 | 撤 export/删 4 字段、保留真实 toggle 消费链的产品改法合适；tests 零命中断言确定自命中 | **不符** | R4SR-04；§6.4 C；store.js 与 AppBar.vue 的当前消费关系；不是要求提前实现 M5 |

## 8. 五项逐条表态

| # | 最高要求 | 表态 | 理由 |
|---|---|---|---|
| 1 | 功能完整 | **FAIL** | 真实绑定后改名路径遗漏已知 Y 来源；拟新增验收有确定失败项。三个给定正例通过不能抵消。 |
| 2 | 模块化 | **PASS（设计层）** | 改法位于现有 sql/repository/names/guard/binding/store 分层；没有新增环或 UI 依赖，领域可以内存测试。 |
| 3 | 禁止补丁套补丁 | **PASS（设计方向）** | 修改既有 001 定义新基线，未加后置修缮；ensureName 不覆盖历史，守卫拟收为单一权威。验收与权威实现冲突已另阻断，不能靠删权威实现过关。 |
| 4 | 禁止给不存在的东西加判定、校验 | **PASS（设计方向）** | 四守卫均对应现有真实入口；UI 收窄不制造消费者、不提前建 M5，没有为未发生情形增设产品回退。 |
| 5 | 必须留下良好的修改空间 | **FAIL** | 新权威事实缺现有入口维护，不能兑现同一事实贯通；541 又把可替换的内部分类固定成验收同步点。 |

另，AGENTS.md §4.4 的工程选择授权要求未满足，独立构成 R4SR-01。**最终结论：FAIL。必须整改项为 R4SR-01—05；NF4SR-01—02 仅登记、不要求整改。** 本报告不改候选、不执行整改；下一内容候选应重新绑定，依项目规定先一审、候选一致后再二审。
