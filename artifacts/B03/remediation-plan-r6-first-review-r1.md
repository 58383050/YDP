# B03 整改方案增补 r6 独立一审 r1

审核对象：`artifacts/B03/remediation-plan-r6.md`（最小 delta 补标）。作者为另一会话（WB国际4 HY4 席），本席独立会话、无其上下文，一切以磁盘字节为准。本席除本报告外未写任何文件；未 git 写操作（仅 `git status --porcelain` 只读）；未读 tag `pre-redo-2026-11-03`、旧工程、历史会话；内存仿真仅 `SQLite :memory:`。

## 1. 候选绑定

本席开工第一步实测（PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`，2026-11-05）：

| 文件 | 字节 | SHA256 | 与派单值 |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-r6.md` | 32,493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 一致 |
| `artifacts/B03/remediation-plan-r5.md` | 54,131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 一致 |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21,313 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | 一致 |
| `artifacts/B03/remediation-plan-r4.md` | 40,316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 一致 |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35,226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | 一致（派单缩写 `…30B1` 为笔误，实际尾值 `…2B1C`） |
| `artifacts/B03/code-second-review-r1.md` | 31,737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 一致 |
| `artifacts/B03/candidates/m01-tree.txt` | 4,132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 一致 |

**审核绑定此哈希**，不适用于后续内容变更。r6 全文 238 行逐行通读；r4/r5 全文重读；`binding.js`/`names.js`/`repository.js`/`001_identity.sql` 按需实读；02 原件 `GM_F01.json`（28 条，`_intake/extracted/R275_D018/02_…/`）与 `G_CURRENT_EFFECTIVE_CLEAN.json:477` 自跑核对。`git status --porcelain` 实测无任何 `src/`、`tests/` 改动条目，佐证本轮零产品文件改动。

## 2. 结论

**FIRST_REVIEW_FAIL（DECISION: FAIL）**

FR5-01 的程序外壳已补齐：三个 `[选择]` A/B/C 均在方案阶段标出、有落点、有所选取、保持 r5 既有行为、不进断言；5 份脚本中与本轮直接相关的 A（B01/E02 行）、D、E 本席逐字复放逐字一致，r6 §1.4 两场景复现成立，GM_F01 索引勘误（list[19]=GM-213、list[13]=GM-090）经 02 原件自跑核实为真，r4/r5 原件未动一字。**但两个 `[选择]` 标签的「行为后果」陈述包含经本席自跑证伪的概括**：

- FR6-01：`[选择] A` 断言「两取向在标准名行为上无差异，差异只在存储态」（r6:161）——本席构造「最高优先级来源账号离开、低优先级账号改名」的可达场景实测：不回清取向标准名为陈旧的 `Y_OLD`、回清取向为 `P_NEW`，两取向标准名行为**有差异**。
- FR6-02：`[选择] B` 断言空名键「再次 writeBinding 时，setSourceName MERGE 以真值名覆写该键」（r6:183）——实测同画师幂等重绑走 `binding.js:101—104` 提前返回、不登记（r5 一审 §3 已核读、本轮复跑证实），空键存续且压制该来源参与标准名。

r6 本轮的唯一交付物就是这两个标签；FR5-01 要求的「含真实替代比较」的比较建立在被证伪的后果陈述上，授权材料不实，FR5-01 不算收口。判 FAIL。

## 3. 必判项 A—E 逐条表

| 编号 | r6 落点 | 实测/复核 | 判定 | 证据 |
|---|---|---|---|---|
| A-1 `[选择] A` 补标（不回清） | §2（:149—168） | 落点 `r5:415` 属实；理由如实承认「02 未决定」（r6:153），并主动指出 r5:415「不做后置补数据」系错位引用（与 r5 一审 §4 疑点 1 判定一致）；替代方案已改为真实替代「同事务写时清除」并给比较；所选取保持 r5 行为未推翻；三标签均在方案阶段裁定（r6:168）。**但行为后果含虚假概括** → FR6-01 | **部分不符** | r6:152—162；r5:415；本报告 §6 复放 A2 |
| A-2 `[选择] B` 补标（登记空名） | §3（:172—191） | 事实链核实：`binding.js:67/:79` 允许 `''`、`:87/:140` 落库、apply 真值过滤在 `r4:143` 而登记路径无——均实读相符；r5 全文 `displayName: ''` 0 命中、五份脚本 displayName 全非空（Grep 实测）；替代（跳过登记）已给；所选取保持 r5 字面行为。**但自愈路径陈述有假** → FR6-02 | **部分不符** | r6:175—184；binding.js:79/101—104；本报告 §6 复放 B2 |
| A-3 `[选择] C` 补标（只登记不重算） | §4（:195—210） | 理由引用脚本 E 实测 `formerNames:["P_OLD","Y_OLD"]` 与期望 `["Y_OLD"]` 不符——本席逐字复放一致（§6）；替代（bind 内也重算）已给且被否有据；`binding.js` Grep `setCurrentName|recomputeStandardName|setSourceName` 0 命中实测属实（r6:88 声称复核一致）；定性「被保留约束强制、体例统一补标」与 r5 一审 NFR5-03 判定相符 | **符合** | r6:198—204；本报告 §6 脚本 E；binding.js 全文实读 |
| B 是否还有该标未标 | §0.2/§5/§6 全部新增内容 | §0.2 合并指针表＝对 r5 已审替代关系的登记（r5:345、§5.1/§6.1/§7.1 均已declare 作废关系），非新工程取舍，不属「该标未标」；§5 勘误不改判定；§6 为结论性表态。未发现新的 02 未决定语义被无标裁定 | **符合**（标签内容缺陷另列 FR6-01/02） | r5:345/463/513/556；r6 全文 |
| C 最小 delta 边界 | r6:21—27 | r4/r5/各报告哈希实测与在档一致（未动一字）；r6 未改 r5 改法文字/断言/脚本/实测输出（逐节比对）；未新增产品行为/断言/测试/公开面/文件（除 r6 本身）；NFR4-02/03、NF4SR-01/02 与挂账未回流（r6 仅在 §0.1 声明守住）；三个 `[选择]` 均未进断言、未验存储拓扑、未作通过条件（r5 §6/§7 断言清单无变化） | **符合** | §1 哈希表；r4/r5/r6 比对 |
| D 五项自证 grep 级事实 | §2/§3/§4 自证、§6 | 引用事实逐条实核为真：`AGENTS.md:67`、`binding.js:67/79/140`、`repository.js:94`（现含 `UPDATE … source = ?`）、`r4:143`、`r5:404—408/410—415`、`r5:357`、GM_F01 七条索引、`001_identity.sql` name 无非空 CHECK（空名行可落库）。自证的 grep 层无空话；缺陷在后果概括层（FR6-01/02），不在事实引用层 | **符合** | 各处实读；§6 复放 |
| E 合并指针可用性 | §0.2（:29—47） | 作废清单六处行号逐一定位核实（r4:143 例外——它非作废项而是 §3 事实引用）：r4:164（541 kind 计数）、r4:206—207（正/负向断言）、r4:215（全目录零命中自证）、r4:236（tests 0 命中）、r4:242（自证第 4 项）、r4:309（§6.2 R2C-04 期望）全部与实际字节相符，且均为 r5 已审替代（r5:345/463/513/556）；覆盖段 r5:408/410/415 与实际字节相符；「r5 §8.1 = :599—608」「r5 修订 §3—§7」定位准确；`[选择]` 分布清单（r6:94）17 处行号逐一 grep 相符、§4 0 命中属实。**但保留清单写「§6.1」而作废清单只点名 :309，r4 §6.2 其余行（:307—308/:310—313）既不在保留也不在作废 → NFR6-01** | **部分不符（NFR）** | r4 各行实读；Grep 记录 §6 |

## 4. 主控 5 疑点逐条复核

| # | 疑点 | 结论 | 证据 |
|---|---|---|---|
| 1 | `[选择] B` 空名行是否违反第 4 项反面（无意义数据）；`''` 能否安全通过 `resolveStandardName` 与 `hoverNames` | **前半不成立，后半成立（空串安全通过）**。空名行是真实可达输入（`binding.js:79` 允许 `''`）的落库结果，非新增判定/校验，第 4 项不论证它。实测：`resolveStandardName` 各键真值判断（names.js:8—11）跳过 `''`；`hoverNames` 平台名取自账号表且 `account.display_name &&` 真值过滤（names.js:99），空 alias 行（artist_name 表）根本不进悬停输入——复放 `empty-register` 得 `currentName:null`、`hoverNames {"formerNames":[],"platformNames":[]}`、非空检索 `'P'` 命中 0 | §6 复放 empty-register；names.js:8—11/99 |
| 2 | `[选择] A` 改判后两画师是否共享来源名 id、`getName(id)` 跨画师误读、同一事实多处表示 | **id 共享不成立**：`artist_name` 按 `UNIQUE(artist_id,name)` 各画师各存一行（001_identity.sql:16），A/B 各有独立 `Y_OLD` 行、id 不同，`getName(id)` 不跨画师。**但疑点的实质方向成立**：本席构造「y（高优先级）账号改判离场、p 改名」场景，不回清取向 `currentName:'Y_OLD'`（陈旧键决定标准名）、回清取向 `'P_NEW'`——两取向标准名行为有差异，r6:161「无差异」被证伪 → FR6-01 | 001_identity.sql:16；§6 复放 A2 |
| 3 | 合并指针表把 r4 段落判「作废」本身是否属 02 未决定工程选择未标 | **不成立**。作废关系是 r5 已审内容的登记（r5:345 明言「r4:206—207/236/242/309 改法作废」；r4:215/164 由 r5 §5.1/§7.1 明文替代），r6 只是指针汇总，非新语义裁定。指针表自身的 §6.2 归类含糊列 NFR6-01，非 `[选择]` 缺口 | r5:345/463/513/556 |
| 4 | r6 §5 对「派单缩写尾值 …30B1 不存在」的登记是否合规、会否借来改判定 | **合规，不成立为违规**。该登记针对的是派单文字笔误（实测 `…F6AB`/`…2B1C`，r4 二审全哈希与 r5 一审 §1 在档值逐字一致），不是对任何既有文件的改动——r4/r5/各报告哈希实测未变，无「旧哈希→新哈希」可借；未触碰任何判定字段，无改判定通道。措辞称「哈希勘误」略不精确（实为派单笔误备注），列 NFR6-02 | §1 哈希表；r5 一审 §1:12 |
| 5 | r6 §1.3 称 5 份脚本逐字复放——独立复放三处以上 | **属实**（就本席复放范围）。脚本 A 全 10 行逐字一致（含 `R4 B01 actual P_NEW`/`R5 B01 actual Y_BOUND`、E02 两列同 `["Y_OLD"]`）；脚本 D 全 4 行逐字一致；脚本 E `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],…}` 逐字一致。脚本 B/C 本轮未重放（r6 未触碰其内容，r5 一审 §6 已复放 7/7、3/3），列未核验项 | §6 复放记录 |

## 5. `[选择]` 清单与「该标未标」

| 位置 | 内容 | 理由 | 替代 | 行为后果 | 该标/越权 |
|---|---|---|---|---|---|
| r4 §3.2（保留） | schema 一次成型、source_names JSON 列、kind 收窄、部分唯一索引 | 有 | a—d 四项 | 有 | 该标已标，保留有效 |
| r4 §4.1（保留） | 守卫收口含 `candidate_not_found`；文件名保留 | 有 | 各两项 | 有 | 该标已标，保留有效 |
| r4 §5.1（保留） | store 收窄；保留 `Vue.observable` | 有 | 各两项 | 有 | 该标已标，保留有效 |
| r5 §3.2 U1 | `source` INSERT-only、`setCurrentName` 去 `source=?` | G-CAND-78 留存（本席核 `G_CURRENT_EFFECTIVE_CLEAN.json:477` 确在） | UPDATE 随写（现状 `repository.js:94` 实读含 `source=?`） | 脚本 D `U1-source-immutable` 复放一致 | 该标已标，齐备 |
| r5 §3.3 U2 | setSourceNames REPLACE；排除证伪不排除 former | 快照语义＋证伪排除 | a′/b′/b″ | 脚本 D 三行复放一致 | 该标已标，齐备 |
| r6 §2 `[选择] A` | 账号离开后 `source_names` 键**不回清** | 02 未决定如实声明＋错位引用自纠＋单一写入动机 | 写时同事务清除（真实替代，已比较） | 场景内输出属实；**「两取向标准名行为无差异」为虚假概括 → FR6-01** | 标已补，**后果陈述不实** |
| r6 §3 `[选择] B` | 空 `display_name` **登记空名** | 最小 delta＋与 MERGE 语义一致＋真实可达输入 | 跳过登记（真值过滤，已比较） | 空串不污染标准名属实；**「再次 writeBinding 覆写」为假 → FR6-02** | 标已补，**后果陈述不实** |
| r6 §4 `[选择] C` | `writeBinding` 只登记不重算（体例统一） | 被必须保留的 E02 强制（脚本 E 本席复放证实） | bind 内也重算（被否有据） | 输出逐字一致 | 该标已补，齐备 |

「该标未标」新增：**0 处**。本轮阻断为已补标签的**后果陈述不实**（FR6-01/02），同属 §4.4 授权材料范畴。

## 6. 独立复放记录

根目录 PowerShell `@'…'@ | node --input-type=module`，`SQLite :memory:`，未落盘。脚本 A/D 按 r5 原文逐字转写；脚本 E 按 r5 §4.4 给出的改法组装；以下「构造场景」为本席自建（r6 §1.4 未附脚本，按其文字描述以脚本 A 同款 `fresh()`/`rename()` 构造）。

| 项 | 本席实测输出 | 与声称比对 |
|---|---|---|
| 脚本 A（r5 §1.3 全 10 行） | `R4 E01a WIKI_NEW`／`R4 E01b Y_NAME`／`R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}`／`R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW",…}`／`R4 541 {"currentName":"Y?","searches":[[1],[1],[1]]}`／R5 五行 E01a `WIKI_NEW`、E01b `Y_NAME`、E02 同 R4、`B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}`、541 同 | **逐字一致** |
| 脚本 D（r5 §1.6 全 4 行） | `U2-replace-before {"ywiki":"WIKI_OLD",…,"p":"P_OLD"} WIKI_OLD`／`U2-replace-after {"ywiki":null,…,"p":"P_NEW"} P_NEW`／`U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}`／`U1-source-immutable {"source":"p","kind":"current"}` | **逐字一致** |
| 脚本 E（r5 §4.4 被否替代） | `E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}` | **逐字一致**，与期望 `["Y_OLD"]` 不符，`[选择] C` 被否替代成立 |
| 构造：empty-register（r6 §1.4） | `{"settledNameIsEmpty":true,"rowKind":"alias","rowName":"","currentSourceP":"","isFalsy":true,"currentName":null,"hoverNames":{"formerNames":[],"platformNames":[]}}`＋非空检索 `'P'` 命中 0 | 与 r6:140 五字段一致；本席追加字段证实空行不进悬停、不被非空检索命中 |
| 构造：A-no-clear / A-alt-clear（r6 §1.4，p 离开、y 改名 Y2） | no-clear `p:"P_OLD"`、alt-clear `p:null`，两取向 `currentName:"Y2"` | 与 r6:143—144 一致（r6 输出 y:"Y2" 为改名后快照，本席为改名前快照，y 字段呈现时点差异、结论相同） |
| **构造：A2 陈旧高优先级键（y 账号改判离场、p 改名 P_NEW）** | no-clear `{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}` → `currentName:"Y_OLD"`；alt-clear（清 y 键）→ `currentName:"P_NEW"` | **两取向标准名不同**——证伪 r6:161「两取向在标准名行为上无差异」→ FR6-01 |
| **构造：B2 幂等重绑（空名绑定后，同 platform+uid、同画师、displayName:'P_REAL' 再绑）** | `{"skipped":false,"created":false,"sourceP":"","currentName":null}` | 空键未被覆写、标准名仍 null——证伪 r6:183「再次 writeBinding 时…以真值名覆写该键」→ FR6-02 |

## 7. 阻断项

### FR6-01 `[选择] A` 行为后果含被证伪的概括：「两取向在标准名行为上无差异」

- **现象**：r6:161（§2 行为后果）断言「两取向在标准名行为上无差异，差异只在存储态」；r6:156（§2 理由 2）以「陈旧键不构成功能缺陷」作不加限定的小标题。两者均由最低优先级 p 的单场景推出并泛化到全部来源。
- **复现**：§6 构造 A2——`fresh()`；A 画师 `bind y 'Y_OLD'(fix)`、`bind p 'P_OLD'(fix)`；`writeBinding(repo,{artistId:B,platform:'y',accountUid:'y-1',displayName:'Y_OLD'})`（人工改判，真 binding.js 走 `:108` reassign）＋按 r5:408 口径 `setSourceName(B,'y','Y_OLD')`；对 A 的 p 账号执行脚本 A 同款 `rename(p,'P_NEW')`。期望（按 r6:161）：两取向标准名相同。实际：不回清 `currentName:'Y_OLD'`（陈旧 y 键经 `resolveStandardName` 最高优先级胜出）、回清 `currentName:'P_NEW'`。场景各步骤均在 r5/r6 已定改法内（改判入 B 登记、旧画师键存续是所选取语义、p 改名触发 recompute），无一步是外加行为。
- **期望**：`[选择]` 的行为后果须如实（FR5-01 整改方向「含真实替代比较」的前提是比较材料为真；AGENTS.md §4.4 授权材料完整性）。
- **实际**：可达场景下两取向标准名可观察地不同；「不回清」的真实代价（最高优先级来源账号离场后，其陈旧名持续压制在册低优先级来源名，直到该来源下一事件或 apply 快照）被标签明文否认。
- **违反**：AGENTS.md §4.4（同 FR5-01 款：授权材料不实的补标不构成收口）；兼及最高要求第 5 项可审核性（新权威事实的生命周期代价未如实声明）。

### FR6-02 `[选择] B` 自愈路径陈述有假：「再次 writeBinding 时…以真值名覆写该键」

- **现象**：r6:183（§3 行为后果）称空名键在「再次 writeBinding」时被 `setSourceName` MERGE 以真值名覆写、空名行自然让位。按 r5:408，`writeBinding` 仅在 addAccount 与 reassign 两时刻登记；同画师同 (platform,uid) 重绑走幂等分支 `binding.js:101—104` 提前返回、无登记（r5 一审 §3「无第四条漏登入口」核读结论即含此），该路径不覆写。
- **复现**：§6 构造 B2——`fresh()`；`bind(repo,a,'p','',true)`（登记空键）；再 `writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_REAL'})`。实际输出 `{"skipped":false,"created":false,"sourceP":"","currentName":null}`：空键存续、该来源以 `''`（falsy）继续被 `resolveStandardName` 跳过，账号现名 `'P_REAL'` 不参与标准名，直到 renamePlatformAccount 或 applyArtistNames。对比无空名历史的首绑（addAccount 即登记 `'P_REAL'`），所选语义在此路径留下**压制来源参与**的存续态，而非「无害历史行」。
- **期望 / 实际 / 违反**：同 FR6-01（§4.4 授权材料如实；第 5 项可审核性）。

## 8. 非阻断项

- **NFR6-01**：r6 §0.2 保留清单列「§6.1」而未含 r4 §6.2，作废清单又只点名其中的 :309——r4 §6.2 其余行（:307—308 R2C-03 期望、:310—311 复现核对、:312 全量回归、:313 机械校验）处于「既不保留也未作废」灰区，编码席按表行事可能漏读。非阻断：这些行是验证命令表而非断言/业务规则，:307 的「binding.js 内 0 命中」语义已被 r5 §5.2 目录契约断言替代，:313 机械校验入口在 AGENTS.md §7.2 常设、:308 import-graph 在 r4:208/r5 §2 另有保留声明；无断言或行为因此丢失。修法一处文字（保留清单改「§6.1—§6.2（剔除 :309）」或作废清单补「§6.2 其余验证命令行由 r5 §5—§7 怎么验替代」）。
- **NFR6-02**：r6 §5 将派单缩写笔误登记称「哈希勘误」，但 r6 是新文件、r4/r5/各报告哈希实测未变，不存在「新旧哈希」改动对——性质是派单文字勘误备注。实质合规（无判定字段触碰、无借道改判定通道），措辞不精确而已。
- **NFR6-03**：r6 §1.4 复现场景未附脚本正文，仅给输出——本轮本席按文字描述可完整重构并复现，未构成不可核验；但作为惯例，自建场景宜随方案附最小复放脚本（同 r5 脚本 A—E 体例），否则每轮审核需反向猜测构造，重复成本高。

## 9. 五项逐条表态

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整 | **PASS（设计层）** | 三个 `[选择]` 仅补标签不改任何改法/断言/脚本；A/D/E 复放逐字一致，r6 §1.4 场景复现，无 seq 减少。 |
| 2 | 模块化 | **PASS** | 补标全在方案文档层，binding→repository→names 分层与 import 图不变，领域内存库测试不受影响。 |
| 3 | 禁止补丁套补丁 | **PASS** | 三入口仍共用 `setSourceName` 一写、`currentSourceNames()` 一读、`recomputeStandardName` 一算；两替代（写时清除/真值过滤）如被采纳反而各增一条写动机/判定面，不取的论证成立。 |
| 4 | 禁止给不存在的东西加判定、校验 | **PASS** | 空 `display_name` 是 `binding.js:79` 真实可达输入；所选取不新增判定/过滤/回退/公开面，三 `[选择]` 均不进断言。 |
| 5 | 必须留下良好的修改空间 | **PASS** | 三个取舍各单一落点、不在断言/脚本/产品代码重复表示；但标签内容可审核性缺陷另按 §4.4 列阻断（FR6-01/02），不在本项字面范围。 |

**最终：FAIL。** 阻断仅 FR6-01、FR6-02，均为 §2/§3 标签内「行为后果」文字的如实性修正，无需改任何改法、断言、脚本或行为；修法预期为 r6 §2:156/:161 与 §3:183 两处文字按实测后果改写（并把 A2 高优先级陈旧键、B2 幂等重绑两个可达后果补进行为后果栏），不扩大修改半径、不触发内容层以外的重审。R4SR-02—05 整改与 r6 最小 delta 边界、GM_F01 索引勘误、合并指针主体经本轮独立复核成立。

本报告未核验项：脚本 B/C 未重放（r6 未触碰，r5 一审已复放）；m01-tree 41 文件未逐项重算哈希（树哈希与派单一致、`git status` 无 src/tests 改动佐证）；`fill.json`/`rule-table.md` 内容未重读（哈希绑定，本轮判定未引用其内容）。本席不宣布 B03 完成权，二审提交与否由主控裁定。
