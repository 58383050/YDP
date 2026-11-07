# B03 整改方案增补 r6（针对 r5 一审唯一阻断 FR5-01 的最小 delta 补标）

> 本方案针对 `artifacts/B03/remediation-plan-r5-first-review-r1.md`（r5 一审，21,313 B / SHA256 `9F92C2B3…0D71`）的**唯一阻断 FR5-01**（AGENTS.md §4.4 程序性越权，非结构缺陷）及 NFR5-01/NFR5-03 的非阻断登记项。绑定方案原件 `artifacts/B03/remediation-plan-r5.md`（54,131 B / `77697CD0…BC307`）、`artifacts/B03/remediation-plan-r4.md`（40,316 B / `39F36485…F7CEB`）与代码候选 `artifacts/B03/candidates/m01-tree.txt`（4,132 B / `275392AA…5DE7`）。**r4、r5 原件保留不动、未改动一个字节**；`src/`、`tests/` 本轮零改动。本单只出方案、不写任何产品代码（AGENTS.md §7.3）；唯一落盘文件即本 `artifacts/B03/remediation-plan-r6.md`（UTF-8 无 BOM）。方案两审 PASS 后由主控另派编码席施工。

---

## 0. 绑定 + 当前有效口径合并指针 + 判据出处

### 0.0 判据（五项原文，PASS 需五项同时成立）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

### 0.1 本单性质与只读边界

- **最小 delta 修订**：只补三个 `[选择]` 标签（§2/§3/§4）与一处索引勘误（§5）。**不改任何已通过的改法、断言、脚本、实测输出或产品行为**；不动 r5 §3—§7 已通过的改法与 5 份脚本；不动 r4 保留项；不动 `001_identity.sql` 设计；不动任何 `src/`/`tests/` 文件。
- 不新增任何产品行为、新断言、新测试、新公开面；除本方案文件外不新增任何文件。
- **不把 FR5-01 的 (a)(b) 改成「推翻 r5 设计」**（如改成写时回清、改成跳过登记）——那会改变已复放通过的脚本语义、扩大半径；一审明确「不预判选择对错，只要求走规定程序」。
- 不重新塞进二审撤销的 NFR4-02/03、NF4SR-01/02 与已知挂账（r5 §8.2/§8.3 守住）。
- **标签在方案阶段即可裁定，不得推迟到编码阶段**（AGENTS.md §4.4；r4 二审 R4SR-01；r5:357）。三个 `[选择]` 均为**说明性标签**，不进任何断言、不作通过条件、不验存储拓扑；方案不作通过条件，不把裁定/原文写宽一档。
- 判据最终回 `02_现行规则原件_已修正/`；本方案不重述 02 规则原文。
- **只读清单**（一律不改）：`remediation-plan-r4.md`、`remediation-plan-r4-second-review-r1.md`、`code-second-review-r1.md`、`remediation-plan-r5.md`、`remediation-plan-r5-first-review-r1.md`、`fill.json`、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md`、`candidates/m01-tree.txt`、任何 `src/`/`tests/` 文件。

### 0.2 当前有效口径合并指针表（给编码席的单一入口，不是新的业务规则）

**当前有效方案 = r4 保留项（以 r5 §8.1 清单为准） + r5 §3—§7 修订 + r6 §2—§4 补标**。三层 delta 叠加；编码席按本表一处进入，不必读三份拼全貌。

| 层 | 文件 | 当前有效节 | 内容 | 编码席须读 |
|---|---|---|---|---|
| r4 保留项 | `remediation-plan-r4.md` | §0、§1、§2、§3.1—§3.6、§4.1—§4.4、§5.1—§5.3、§6.1、§7、§8（**剔除**下表作废段落） | R2C-01—04 保留改法；三处已标 `[选择]`（§3.2 schema / §4.1 守卫收口 / §5.1 store 收窄）；E01a/E01b/E02 回归；五项表态 | r4 原件 |
| r4 保留项清单 | `remediation-plan-r5.md` | **§8.1**（:599—608） | 「必须保留」逐项登记表（R2C-02/03/04、回归用例、`[选择]`、结构测试），回 r4 原件；**本方案不重述 SQL** | r5 §8.1 |
| r5 修订 | `remediation-plan-r5.md` | **§3—§7**（另 §0/§1/§2/§8/§9 为绑定、实测与自证） | 针对 r4 二审 R4SR-01—05 逐项修订：§3 U1/U2 补标、§4 三入口登记来源事实、§5 静态断言、§6 tests 期望、§7 541 通过条件 | r5 §3—§7 |
| r5 保留 / 不处理 | `remediation-plan-r5.md` | §8.2 / §8.3 | 二审撤销的 NFR4-02/03、NF4SR-01/02 与挂账守住，不回流 | 不回流 |
| r6 补标（本文件） | `remediation-plan-r6.md` | **§2 `[选择] A`、§3 `[选择] B`、§4 `[选择] C`、§5 勘误** | 仅补 FR5-01(a)(b) 与 NFR5-03 的 `[选择]` 标签 + 判据出处索引勘误 | 本文件 §2—§4 |

**作废与覆盖（明确清单）**：

| 类别 | 段落 | 处置 |
|---|---|---|
| r4 段落**已被 r5 作废** | `r4:206—207`（§4.3 正/负向断言）、`r4:236`（§5.2 `tests` 0 命中）、`r4:242`（§5.3 自证第 4 项）、`r4:309`（§6.2 R2C-04 期望）、`r4:215`（§4.4 全目录零命中自证）、`r4:164`（§3.5 541 `kind` 计数） | 由 r5 §5/§6/§7 对应改法替代；r4 原件只读保留、不改一字 |
| r5 段落**被 r6 覆盖** | 仅限 r5 **§4.2**：`r5:415` 边界「不为改判分支回清旧画师来源」（FR5-01(a)）、`r5:408` 表 `writeBinding` 行「`setSourceName(artistId, platform, 该账号落定后的 display_name)`」（FR5-01(b)）——即派单所指「§4.2 两处边界语义补标」；另 `r5:410`「`writeBinding` 只维护来源事实、不独立产生标准名」（NFR5-03 体例统一补标） | r6 §2/§3/§4 各补 `[选择]` 标签（理由＋替代＋行为后果）；**不改 r5 的改法文字**、断言代码、5 份脚本与实测输出 |
| 判据出处表引用文字 | `r5:21`（§0.2）、`r5:330`（§1.7） | 本文件 §0.3 重列用正确索引；r5 原件 :21/:330 **不动**；性质为索引勘误，登记见 §5 |

### 0.3 判据出处（重列，用正确索引；只回 02，不转述）

| 阻断 / 编号 | 判据（回 02 原件，编号核对用；索引已勘误） |
|---|---|
| R4SR-01 | AGENTS.md §4.4（`AGENTS.md:67`）；`GM_F01.json` **list[19] GM-213**、**list[14] GM-130**；`G_CURRENT_EFFECTIVE_CLEAN.json:477` G-CAND-78（seq 72）；`tests/integration/identity/names.test.js:39` 既有断言 |
| R4SR-02 | `GM_F01.json` **list[4] GM-005**、**list[25] GM-243**；改名重算落点见 `artifacts/B03/rule-table.md` seq 556（GM-213） |
| R4SR-03 | AGENTS.md 最高要求第 3、5 项与 r3 的 R13b 改法；`tests/integration/identity/schema-negative.test.js:27—40` 的 `scan()` 目录契约；非 02 单条规则；错误码文案不改 |
| R4SR-04 | AGENTS.md 最高要求第 1、4 项；`construction-plan.md` §12「不为将来可能要用预置」边界；非 02 单条规则 |
| R4SR-05 | `GM_F01.json` **list[4] GM-005**（核对结论：该条不含 `kind` 字段/`current` 行形态枚举要求）；`names.test.js:14—25`（541 原用例） |

本席自跑读 `GM_F01.json`（28 条）核对索引：`list[4]=GM-005`、`list[13]=GM-090`、`list[14]=GM-130`、`list[19]=GM-213`、`list[25]=GM-243`、`list[26]=GM-294`、`list[27]=GM-295`。r5:21 / r5:330 写「GM-213=list[13]」有误（list[13] 实为 GM-090）；本表用 `list[19]`。r5 §0.2 R4SR-02 的 `rule-table.md` seq 556（GM-213）按 ID 引用，不受索引勘误影响；规则原文不转述，审核回 02 逐字核对。

---

## 1. 本席自跑实测事实（哈希 + 关键 grep；数字全部来自本席命令，不照抄一审/二审/主控数字）

### 1.1 开工第一步：哈希 / 字节（PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`；两份审核报告另用 .NET `SHA256.ComputeHash` 双算一致）

```
remediation-plan-r5.md                     54131 B  77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307   FULL-MATCH
remediation-plan-r5-first-review-r1.md     21313 B  9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71   FULL-MATCH
remediation-plan-r4.md                     40316 B  39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB   PREFIX+SUFFIX-MATCH
remediation-plan-r4-second-review-r1.md    35226 B  D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C   与 r5 一审 §1 在档全哈希逐字一致
candidates/m01-tree.txt                     4132 B  275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7   FULL-MATCH
code-second-review-r1.md（只读）            31737 B  DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB   PREFIX-MATCH
```

- 行计数口径（本席按原始字节自跑）：r5 共 **649 个 LF**、末字节为 LF，按 `split('\n')` 计 650、按 `Get-Content -Encoding UTF8` 计 649（派单「649 行」即此口径）；`m01-tree.txt` 40 LF ＋ 末行无 LF ＝ 41 行。控制台中文乱码仅显示口径，文件按 UTF-8 读取无误。
- **派单缩写尾值核对**：派单对两份审核报告给缩写尾值 `…30B1`；本席枚举 `artifacts/B03/` 全部文件 SHA256，含子串 `30B1` 者 **0 个**；实测尾值为 `…F6AB`（code-second-review）与 `…2B1C`（r4 二审），且 r4 二审全哈希与 r5 一审 §1 在档值逐字一致 → **绑定成立、无 STOP**。性质为派单级缩写笔误，非文件不一致（登记见 §5）。
- 开工第一步点名的 5 份文件哈希与字节均与在档/派单值一致 → **开工第一步通过、无 STOP**。
- `src/`/`tests/` 零改动核验：本席逐条核对 `m01-tree.txt` 登记的 41 个文件（size ＋ SHA256），实测 **41 match / 0 mismatch**（自跑命令），证明本轮未写任何产品文件。

### 1.2 关键 grep（本席 Grep 工具 / `Select-String`，当前代码与方案原件）

```
AGENTS.md:67   → 4. **原件没写的才叫选择**：必须标 `[选择]` 并写明理由与替代方案；未标的 `[选择]` 视为越权。
binding.js:67  → function normalizeBindingInput({ artistId, platform, accountUid, displayName }) {
binding.js:79  →     displayName: displayName === null || displayName === undefined ? '' : String(displayName),
                 （允许 `''` 落定；:87 writeBinding 调用、:140 addAccount 落库）
binding.js     → Grep `setCurrentName|recomputeStandardName|setSourceName` = 0 命中（writeBinding 现状不调 setCurrentName）
r4:143         → 2. 按 `ywiki→y→d→p` 顺序取 `sources` 中真值键成 `snapshot`（apply 路径真值键过滤）
r5:404—408     → §4.2 三入口表：:404 表头、:406 applyArtistNames、:407 renamePlatformAccount、:408 writeBinding
r5:408         → `setSourceName(artistId, platform, 该账号落定后的 display_name)` **MERGE**
r5:410         → 「`writeBinding` **只维护来源事实、不独立产生标准名**」（重算单一权威，三点理由 :411—413）
r5:415         → 「不为改判分支回清旧画师来源（不做后置补数据）；`source_names` 是外部馈入的来源事实，不由账号在否派生。」
r5 Grep `\[选择\]` → 命中 §0.3(:27—33)、§1.6(:293)、§2(:338)、§3(:352/356/359/366/377/381/386)、§7(:562/593)、§8.1(:607)、§9(:639/643)；**§4(:393—455) 0 命中**（与 r5 一审 §7 复现一致）。
r5 Grep `displayName: ''` → 0 命中；脚本中 `bind(...)` 的 displayName 全为非空（'P_OLD'/'Y_OLD'/'Y_BOUND'，:150—165；§4.3 断言 :425—426 亦为 'Y_BOUND'/'P_OLD'）。
GM_F01.json    → 28 条，索引见 §0.3（本席 ConvertFrom-Json 自跑）。
```

### 1.3 五份脚本独立复放（本席从 r5 原文 ```powershell 代码块提取 → `node --input-type=module`，`SQLite :memory:`，未落盘）

```text
===== A（§1.3）10/10 行，与 r5 声称逐字一致 =====
R4 E01a WIKI_NEW
R4 E01b Y_NAME
R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R4 541 {"currentName":"Y?","searches":[[1],[1],[1]]}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 541 {"currentName":"Y?","searches":[[1],[1],[1]]}
===== B（§1.4）7/7 行 =====
R4SR-03 account ["src/server/identity/account-guard.js"]
R4SR-03 artist ["src/server/identity/account-guard.js"]
R4SR-03 name ["src/server/identity/account-guard.js"]
R4SR-03 candidate ["src/server/identity/account-guard.js"]
R4SR-03 old-file-scope ENOTDIR
R4SR-03 old-zero-selfproof ["src/server/identity/account-guard.js"]
R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]
===== C（§1.5）3/3 行 =====
export-const-uiState []
dead-fields []
uiState-only ["src/web/shell/store.js"]
===== D（§1.6）4/4 行（去掉 PowerShell 注释首行后复放） =====
U2-replace-before {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD
U2-replace-after {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW
U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}
U1-source-immutable {"source":"p","kind":"current"}
===== E（§4.4，bind 内也重算的被否替代）1/1 行 =====
E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
```

`Y名` 显示为 `Y?` 为 PowerShell 代码页口径（r5 §1.3 已说明），`searches:[[1],[1],[1]]` 三路均命中证明数据未变。脚本 E 的 `formerNames:["P_OLD","Y_OLD"]` 与 §1.3 期望 `["Y_OLD"]` 不符 → 被否替代成立。

### 1.4 两项补标所需的行为后果自跑（同一 `fresh()`，`:memory:`，未落盘）

```text
空 display_name 登记（writeBinding displayName:'' + setSourceName(a,'p','')）：
empty-register {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}

[选择] A 两取向对比（p 账号离开画师后 y 改名 Y2）：
A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}
A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}
```

---

## 2. `[选择] A`：账号离开画师后，来源画师 `source_names` 对应键是否回清（FR5-01(a)）

- **落点**：r5 §4.2 边界 `r5:415`「不为改判分支回清旧画师来源（不做后置补数据）；`source_names` 是外部馈入的来源事实，不由账号在否派生」。本标签只补授权说明，**不改该边界文字、不改任何改法**。
- **所选取**：**不回清**（保持 r5 既有行为）。账号因 `reassignAccount` 改判（`binding.js:108`/`:128`）、`unbindAccount`、`archiveAccount` 离开画师后，旧画师 `source_names` 中该账号对应来源键保持原状，直到下一次该来源的 MERGE（`setSourceName`）或完整快照 REPLACE（`setSourceNames`，U2）自然覆盖。
- **02 未决定的如实说明**：`GM_F01.json` 各条与 `G_CURRENT_EFFECTIVE_CLEAN.json:477`（G-CAND-78）只规定「原始来源留存」「已证伪不参与身份辅助判断」等，**未规定「账号离开画师后来源事实是否清除」**；这是 02 未决定的可观察语义选择，按 AGENTS.md §4.4（`AGENTS.md:67`）必须在方案阶段标 `[选择]`。**r5:415 原措辞「不做后置补数据」是对 R4SR-02 禁令的错位引用**（改判事务内的写时清除属写时行为，不属事后补数据），**不得作为本选择的理由**；本标签如实按「02 未决定 + 工程取舍」给出理由。
- **理由**：
  1. **单一事实模型**：`source_names` 存的是外部馈入来源名的 `artist_name.id` 引用（r4 §3.2、r5 §3.2 U1/U2），不是账号在否的派生状态；账号离开是绑定关系变更，不是来源事实的删除事件。r5 §4.2 三入口表（`r5:404—408`）登记的写入路径只由 `applyArtistNames` / `renamePlatformAccount` / `writeBinding` 三条经 `setSourceName` 落库；`reassignAccount`/`unbindAccount`/`archiveAccount` 现状不建立/不变更 display_name、不写 `source_names`（r5 一审 §3 R4SR-02 行核读「无第四条漏登入口」）。若在离开时清除，须在这三个事务里新增一次 `source_names` 写，等于给「来源事实」引入第二个写入动机（账号生命周期），扩大写入路径数量。
  2. **陈旧键不构成功能缺陷**（本席自跑 §1.4 `A-no-clear`）：`p` 是最低优先级；任何完整来源快照走 `setSourceNames` REPLACE 必清陈旧键；任何该来源的新事件走 `setSourceName` MERGE 必覆写该键；其余来源的重算触发源优先级均高于 p。自跑在账号离开后 y 改名仍得 `currentName:"Y2"`，陈旧 `p:"P_OLD"` 不参与决定标准名。r5 一审疑点 1 已判「功能缺陷不成立」，本席以自跑复核。
  3. **最小 delta 硬约束**：r5 现有边界与三入口表已按「不回清」落定，五份脚本 A/B/C/D/E 实测输出（本席 §1.3 逐字复放）已通过一审；本轮只补标签、不改行为。
- **替代方案（真实替代，不取）**：账号离开画师时，在**同一事务内、写时**清除旧画师 `source_names` 中该账号对应来源键（如 `setSourceNames` REPLACE 排除该键，或等价单键删除），使来源事实随账号在否派生。该替代即 r5 一审判定的「真实替代存在且未被比较」（一审判其为改判事务内写时清除、不属 R4SR-02 所禁的事后补数据）。
- **行为后果（本席自跑 §1.4）**：
  - 所选取：`A-no-clear` → 旧画师保留 `p:"P_OLD"` 陈旧键（`currentSourceNames()` 可观察到），`currentName` 仍 `Y2`，标准名不受影响。
  - 替代：`A-alt-clear` → `p:null`，`currentName` 同样 `Y2`。两取向在标准名行为上无差异，差异只在存储态。
  - 不取代价：三个离开入口各加一次 `source_names` 写且与绑定关系变更同事务；`source_names` 语义从「外部馈入的来源事实」变为「账号在否的派生状态」，与 `r5:415` 边界声明相反；新增一个写入动机与一条写入路径，扩大修改半径；且会改变 r5 既有行为，须重跑脚本、触发内容层重审，与本轮「不得改行为」硬约束冲突。
- **自证（逐条不违反第 2—5 项）**：
  - **第 2 项 模块化**：标签是方案文档层授权说明，产品职责仍落 `repository.js`（唯一写者）/`names.js`（领域），依赖方向不变，领域可脱离 UI 内存测试。
  - **第 3 项**（grep 事实）：写入路径仍只 `setSourceName`（MERGE）/`setSourceNames`（REPLACE）两处仓储方法、三入口共用（`r5:404—408` 三入口表无第四入口）；不新增旁路/覆写/兼容层/后置迁移。替代会新增第二写入动机，故不取。
  - **第 4 项**（grep 事实）：`reassignAccount`/`unbindAccount`/`archiveAccount` 不写 display_name（r5 一审 §3 核读）；所选取**不为「账号在否」新增派生判定**、不写不可达分支、不放无调用方公开面、不重复校验上层已保证的不变量。
  - **第 5 项**（grep 事实）：「各来源当前名」仍只在 `artist.source_names` 一处表示，不因账号离开而新增第二处状态；取舍只在方案层说明一次，将来若 02 补裁定，只改这一处标签与一个写动作，不牵动重算/断言。
- **裁定阶段**：方案阶段即可裁定（r5:357、r4 二审 R4SR-01），不推迟到编码；`[选择]` 不进任何断言、不作通过条件。

---

## 3. `[选择] B`：`writeBinding` 登记路径对空 `display_name` 的语义（FR5-01(b)）

- **落点**：r5 §4.2 三入口表 `writeBinding` 行 `r5:408`「`setSourceName(artistId, platform, 该账号落定后的 display_name)` **MERGE**」。本标签只补授权说明，**不改该表行文字、不改任何改法**。
- **事实（grep）**：`normalizeBindingInput`（`binding.js:67` 定义、`:79` `displayName === null || undefined ? '' : String(displayName)`、`:87` `writeBinding` 调用、`:140` `addAccount` 落库）允许 `displayName === ''` 落定；登记路径无真值过滤，而 apply 路径有「真值键」过滤（`r4:143`；r5 脚本 A `apply()` 的 `.filter(k => s[k])`）。两条来源写入路径对空值语义不一致，02 未规定登记路径空名处理。
- **所选取**：**登记空名**（保持 r5 既有字面行为）。`writeBinding` 对落定后的 `display_name` 一律 `setSourceName(artistId, platform, display_name)`，不增设真值过滤；空 `display_name` 也照常登记。
- **理由**：
  1. **最小 delta / 不得改行为**：`r5:408` 表行无真值过滤，字面语义即「登记空名」；本轮只补标签，不改 r5 改法、断言、脚本与产品行为。
  2. **与既有写入语义一致**：`setSourceName` 是单键 MERGE 的唯一权威方法（r5 §4.1/§4.2），对任一落定值一视同仁；不因空值另开分支，符合第 4 项「不写不可达分支、不为以后可能写回退」。
  3. **后果轻微且可自证**（本席自跑 §1.4）：`empty-register {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}` —— 空名行是 `alias`，`currentSourceNames()[p]` 得 `''`（falsy），`resolveStandardName` 跳过该键，不污染标准名；`currentName` 为 `null`；空名行不被任何非空检索命中。
- **替代方案（不取）**：**跳过登记** —— 登记路径增加真值过滤，`display_name === ''` 时不调用 `setSourceName`，与 apply 路径「真值键」过滤口径一致（`r4:143`）。
- **行为后果（替代 vs 所选取）**：
  - 所选取：空名时产生一行 `name=''` 的 `alias` 行并令该来源键指向它；该键在 `currentSourceNames()` 中解析为 `''`（falsy），不进入标准名决定；后续该账号显示名变为非空并走 `renamePlatformAccount`（`r5:407`）/再次 `writeBinding` 时，`setSourceName` MERGE 以真值名覆写该键，空名行自然让位（留作无害历史行，不被非空检索命中）。
  - 替代：空名时 `source_names` 该键保持缺省/原值，不产生空名行；但需在登记路径新增一次真值判定（一个此前不存在的判定面），且改变 r5 既有行为。
  - **五份脚本输出不变（硬要求）**：脚本 A/B/C/D/E 的全部 `writeBinding`/`bind` 调用均以非空 `displayName` 绑定（Grep 事实：`r5:143—165` 的 `bind(repo,a,'p','P_OLD'|'y','Y_OLD'|'y','Y_BOUND',…)`、`r5:425—426` 的 `displayName:'Y_BOUND'/'P_OLD'`；`displayName: ''` **0 命中**）。所选取与替代都只作用于「`display_name === ''`」这一五份脚本均未触达的分支，故**均不改变** r5 §1.3/§1.4/§1.5/§1.6/§4.4 五份脚本的实测输出；本席 §1.3 已按 r5 原文逐字复放 A/B/C/D/E，输出与 r5 声称一致，选择本身不进入脚本、不另给复放。断言亦不变：三个 `[选择]` 都不进断言，r5 §6/§7 断言只验可观察行为与结构。
- **自证（逐条不违反第 2—5 项）**：
  - **第 2 项 模块化**：标签属方案文档层；产品落点仍是 `binding.js`（绑定域）→ `repo.setSourceName`（仓储），依赖单向不变。
  - **第 3 项**（grep 事实）：登记路径唯一写者仍 `setSourceName`，apply 路径唯一写者仍 `setSourceNames`；所选取不新增第二套登记逻辑、不覆写、不加兼容层。
  - **第 4 项**（grep 事实）：`normalizeBindingInput`（`binding.js:79`）确实允许 `''`，故空名是**真实可达输入**，不是为不存在的东西加判定；所选取**不新增任何判定/过滤/回退/公开面**，替代方案反而会新增一个真值判定面，故不取。
  - **第 5 项**（grep 事实）：空名语义只在 `r5:408` 一处表行 + 本标签一次说明，不在断言、脚本、测试、产品代码多处重复表示；将来 02 若补裁定，只改这一处标签与一次写动作。
- **裁定阶段**：方案阶段即可裁定，不推迟到编码；`[选择]` 不进任何断言、不作通过条件。

---

## 4. `[选择] C`：`writeBinding` 只登记来源事实、不独立重算标准名（NFR5-03，体例统一补标）

- **落点**：r5 §4.2「重算单一权威」`r5:410`「`writeBinding` **只维护来源事实、不独立产生标准名**」及三点理由（`r5:411—413`）。本标签只补授权说明，**不改该段文字、不改任何改法**。
- **性质**：r5 一审 §5/§8 NFR5-03 判定该取舍「未贴标签但**不构成越权**：被必须保留的 E02 回归约束强制，非自由选择」，建议 r6 补标签求体例统一。故本标签为**体例统一补标**，不是新增越权裁定、不改变所选取。
- **所选取**：`writeBinding` 只经 `setSourceName` 登记来源事实；`resolveStandardName(currentSourceNames()) → setCurrentName` 的重算只由 `applyArtistNames` / `renamePlatformAccount` 两处经同一 `recomputeStandardName` 触发（r5 §4.1/`r5:410`）。
- **理由（被必须保留的 E02 回归约束强制）**：脚本 E 本席自跑（§1.3）得 `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}`，与 r5 §1.3 期望 `{"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}` 不符 —— bind 内也重算会把绑定瞬间的过渡标准名记为 `former`，破坏二审实测必须保留的 E02 回归。另 `r5:411` 核读当前基线 `writeBinding`（`binding.js:85—152`）从不调用 `setCurrentName`（本席 Grep `setCurrentName|recomputeStandardName|setSourceName` 于 `binding.js` = **0 命中**，现状属实）；`r5:413` 说明不构成「第二套读入/读时纠偏/事后补数据」。故该取舍由保留约束强制，非 02 未决的自由选择。
- **替代方案（不取，被否有据）**：bind 内也重算 —— 在 `writeBinding` 的 `setSourceName` 之后追加 `recomputeStandardName(repo, a)`（r5 §4.4 复放口径）。
- **行为后果**：
  - 所选取：B01 绑定后直接改名仍取已知 Y 名（脚本 A R5 列自跑 `{"expected":"Y_BOUND","actual":"Y_BOUND",…}`）；E01a/E01b/E02 与 R4 列逐字一致；标准名只在 apply/rename 两处经单一权威重算产生。
  - 替代：脚本 E 自跑 `formerNames:["P_OLD","Y_OLD"]`，把过渡标准名污染进 former 历史，破坏 E02，故被否。
- **自证（逐条不违反第 2—5 项）**：
  - **第 2 项 模块化**：`writeBinding`（绑定域）单向调 `repo.setSourceName`（仓储）；`names.js` 不 import `binding.js`（r5 §4.5 既有 import-graph 断言保持）；领域用例内存库脱离 UI。
  - **第 3 项**（grep 事实）：重算收敛为 `recomputeStandardName` 一处、由 apply/rename 共用（r5 §4.1/§4.2）；`writeBinding` 不产生第二套重算，无覆写/旁路/兼容层/后置迁移。
  - **第 4 项**（grep 事实）：`binding.js` 现状 `setCurrentName`/`recomputeStandardName`/`setSourceName` 0 命中（`r5:411` 核读属实）；只为**真实存在**的三条写路径登记来源事实，不新增判定、不写不可达分支、不放无调用方公开面。
  - **第 5 项**（grep 事实）：「各来源当前名」一写（`setSourceName`）一读（`currentSourceNames()`）一算（`recomputeStandardName`）；取舍只在 `r5:410` 与本标签各表述一次，不在断言/测试重复表示。
- **裁定阶段**：方案阶段即可裁定，不推迟到编码；`[选择]` 不进任何断言、不作通过条件。

---

## 5. 索引勘误与哈希勘误登记（记录层，不改任何判定）

| 项 | 来源 | 性质 | 处置 |
|---|---|---|---|
| **索引勘误 NFR5-01** | `r5:21`（§0.2 判据出处表 R4SR-01 行）、`r5:330`（§1.7 02 原件核对）写「GM-213=list[13]」 | 记录层引用文字勘误；规则以 ID 引用、实质可核 | 本席自跑 `GM_F01.json`（28 条）得 **list[19]=GM-213、list[13]=GM-090**；本文件 §0.3 判据出处表用正确索引 `list[19]`；**r5 原件 :21/:330 不动、不改一字**；不改任何判定、不改结论 |
| **哈希勘误（派单缩写尾值）** | 派单对 `code-second-review-r1.md` / `remediation-plan-r4-second-review-r1.md` 给缩写尾值 `…30B1` | 派单级缩写笔误，非文件不一致 | 本席 `Get-FileHash` + .NET SHA256 双算：实测全哈希 `DD44B961…F6AB` / `D81F6B31…2B1C`；r4 二审全哈希与 r5 一审 §1 在档值逐字一致；枚举 `artifacts/B03/` 全部文件 SHA256，含 `30B1` 子串者 **0 个**。本文件 §1.1 一律用实测全哈希；**r4/r5 及各报告原件未改动**；不改任何判定 |

- 两项均为**记录层**：改的是「新方案文件（r6）的引用文字」与「本席自跑哈希的登记」，不涉及 `fill.json` 任一判定字段、`ledger/rules.jsonl`、`BATCH_PLAN.json/.csv`、`BATCH_SUMMARY.json`、`tools/` 任一逻辑或表格原文列；按 AGENTS.md §5 重审触发线，这两项本身不构成独立重审触发。但 **r6 作为待审方案候选整体仍须按 §5 回一审**（方案为待审候选本身，属内容层），一审 PASS 且候选一致后才可二审。
- r4/r5 原件字节未变（§1.1 实测全哈希与在档一致）；本轮未写任何 `src/`/`tests/` 文件，未做任何写性 git 操作（仅执行只读 `git status` 核对工作树），未读 tag `pre-redo-2026-11-03`/旧工程/旧补丁链/历史会话，未连接生产实例、未碰生产库/Cookie/Token。内存仿真仅 `SQLite :memory:` 与进程内 overlay，未落盘。

---

## 6. 五项逐条表态（方案设计层）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | 三个 `[选择]` 仅补标签，不改 r5 任一改法/断言/脚本；A/B/C/D/E 五份脚本本席逐字复放通过，B01/E01a/E01b/E02/541 与 R4SR-03/04 静态断言输出不变，seq 集合不减少。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 补标全在方案文档层，产品分层（binding→repository→names）、import 图与领域内存库测试不变，未新增跨层 import/文件。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **PASS** | 三入口仍共用 `setSourceName` 一写、`currentSourceNames()` 一读、`recomputeStandardName` 一算；A 的替代（写时清除）会新增第二写入动机、B 的替代（真值过滤）会新增判定面，均不取；无覆写/旁路/兼容层/后置迁移。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **PASS** | 空 `display_name` 是 `binding.js:79` 真实可达输入，非虚构；所选取 A/B/C 均**不新增**任何判定/过滤/回退/公开面/断言，三个 `[选择]` 都不进断言。 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **PASS** | 三个取舍各在 r5 §4.2 单一落点补一次标签说明，不在断言/脚本/测试/产品代码重复表示；将来 02 若补裁定，只改对应一处标签与一次写动作，不牵动重算与断言。 |

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。本方案五项同时 PASS（设计层）。

**本表态为方案设计层，不宣布当前代码候选已 PASS**：当前代码候选仍绑定 `code-second-review-r1.md` 的 FAIL（`DD44B961…F6AB`，本轮零改动）；r4/r5 原件未改动；方案两审 PASS 后方可由主控另派编码席施工，施工后产出新候选、重算 `m01-tree.txt` 并重绑定，按 AGENTS.md §5 回一审、候选一致后二审；只有二审明确 PASS 且证据完整才算完成。本席不宣布 B03 完成权，二审提交与否由主控裁定。
