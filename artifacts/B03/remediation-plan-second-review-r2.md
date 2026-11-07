# B03 整改方案二审 r2

审核日期：2026-11-05。DECISION: **FAIL**。本轮是整改方案审核，不是整改实现验收；下文“方案通过”不表示尚未施工的代码已经通过。

本席按完整交接包独立复核；没有取得上一轮可核的会话 ID，不声称技术上 resume 了旧会话。旧二审只用于定位待复核事项，一审结论不作为本轮通过依据。未创建子代理，未运行旧工程或旧补丁链，未读取禁用 tag，未访问 `.data/`，未安装依赖，未启动常驻服务。测试内回环服务由用例创建和关闭，数据库及文件夹由既有测试在系统临时目录创建并清理。唯一持久写入为本报告。

位置缩写：R＝`artifacts/B03/remediation-plan-r3.md`；C＝`artifacts/B03/construction-plan.md`；F＝`artifacts/B03/fill.json`；T＝`artifacts/B03/rule-table.md`；FR4/FR5＝对应的一审 r4/r5 报告；所有行号为本席用 UTF-8 读取现行文件后重新编号。原件路径均在 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。

## 三对象哈希重算

先用 `Get-Item`、`Get-FileHash -Algorithm SHA256`、`[IO.File]::ReadAllLines(..., [Text.Encoding]::UTF8)` 重算，随后才进行实质审核。PowerShell 首行设置 `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8`。

| 对象 | 字节数 | SHA256 | 行数 | 绑定结果 |
|---|---:|---|---:|---|
| R | 107594 | C67C13AAD9F42DBBC3149792F8384CB08EF806D0A01CE2A98271F48368492730 | 857 | 与任务一致 |
| C | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 763 | 与任务一致 |
| F | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 1397 | 与任务一致；notes 实测 18 项 |

附带重算：FR5 为 `86815170BD83C0587C91B9D5BC3F629116F38AC015AEA0EDF58982AFD7299C05`；旧二审 r1 为 `5934654785ACEE5005F1EF7EF44D176709063A4E3CB5DA196EF4B841140BEC48`。对象绑定不触发 BLOCKED。

## 总裁定 FAIL

不能直接按该版本施工。两项已证实阻断：S02 只补了名称域中的账号改名，仍漏掉其他已有复合名称操作；S06 虽补齐 WAL/SHM 复制，但校验的文件并非所复制的主库。S05 已去掉入口事实耦合，却把替代证据写成没有定义操作对象的“删除封面”前后快照，尚不能判完整修复，登记局部 BLOCKED。

S01/N10、S03、S04、S07—S11 及 B1/B2 的方案缺口已收口。N09 不单独阻断方案，但施工交付必须执行下文存在性验收条件；本席不同意 FR5 关于“完整 G4 能抓住两个承接文件全缺”的说法。

## 五项最高要求逐条表态表

| # | 最高要求 | 本轮表态 | 依据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | **FAIL** | S02 的名称状态与审计可半完成；S06 校验错副本；S05 替代断言尚无可执行操作。32 seq 静态集合未减少，不能抵销这些缺口。 |
| 2 | 模块化：依赖单向 web → api → routes → 领域 → repository → db；职责分层；领域可脱离 UI 测试。 | **FAIL（原子职责未完整收口）** | R:341/655 把账号改名事务落回名称域，方向正确；但 `falsifyAlias`/`restoreAlias` 等仍无领域事务安排，见 E-S02。依赖图本身未见反向或环。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **PASS（方案结构）** | 005/006 并入 001；冲突不落第二份状态表；事务复用同一原语；重复解析器与公开面原地删除。没有要求新增兼容包装。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | **BLOCKED（S05 替代验证）** | R:428/692/718 的“删除封面”操作未定义，而 seq 56 是不存在性核验；缺具体合法操作及“身份管理仍存在”的观察面。其余新增原语、守卫、冲突查询均有实际或本轮明确调用方。 |
| 5 | 必须留下良好的修改空间：一个小改动不牵涉太多更改；同一事实不得在多处重复表示。修改半径只计已有代码中同一事实需同步修改的位置，新增文件/新增测试/正常分层三件套不计。 | **PASS（本轮已有位置）** | 两个人工入口的事实集中于 routes 与专属验收；冲突判定及分组边界集中于 repository；账号列投影收为 ACCOUNT_FIELDS。同一事实尚未发现必须同步的第二份产品实现，见结构三测。 |

五项并列。本轮没有以已有测试全绿替代第 1/2 项，也没有以结构方向正确覆盖功能缺口。

## S01—S11 + B1/B2 独立验收表

| 项 | 独立取证 | 判定 |
|---|---|---|
| S01 / N10 | R:324 白名单恰为 `{artistId, platform, accountUid, displayName}`，明确不读 body.origin、不透传 evidence；现 routes.js:64—70 的 body 属性提取恰四项。E-S01 的带 getter 探针实测 originReads=0、evidenceReads=0，落库 manual、画师 confirmed。R:326/713 有反例断言，内部 evidence 参数保留。 | **已修（方案）**；不把现行边界探针当成未来 normalizeBindingInput 已实现。 |
| S02 | R:341/655/659 确实为 renamePlatformAccount 在名称域内部使用同一 repo.transaction，并补直接调用回滚断言；但 R:340 对别名证伪/撤销只改错误构造，§6.2 没有它们，也没有 applyArtistNames/renameArtist。E-S02 复现状态与事件分裂及改名丢当前名。 | **部分修，阻断**。不是换位置后的完整修复。 |
| S03 | R:293/446/596/710/719 均改为撞 UNIQUE 回滚、迁往第三画师仍冲突、人工解绑才解除。旧错误短语定向搜索 0 命中。E-S03 在方案 schema 与事务原语上得到 UNIQUE 失败且原行不动、第三画师仍 1 条、解绑 0 条且再次读仍 0。 | **已修（方案）**。 |
| S04 | R:751—753 改为显式文件列表。本席原样运行 G2/G3/G4，分别 8/8、41/41、5/5，exit=0，无 MODULE_NOT_FOUND。G4 缺文件会假绿，另见 N09。 | **目录装载问题已修**；不把 5 例当成两个新增文件已跑。 |
| S05 | R:104 去掉 binding.js:68 的入口枚举；R:428/432 去掉 schema-negative 对任何 /api 路径身份的依赖，入口事实耦合已消除。但“删除封面”没有对应现有动作，快照相等也不能独立证明 seq 56 的管理能力仍在。 | **耦合已修；替代验证 BLOCKED**，见 R2-03。 |
| S06 | R:765 将主库/WAL/SHM 都列入 parts，备份范围方向已修；R:768—770 按原文件名复制为 evidence/r275.db，R:762/774 却检查 evidence/r275-v4-before-remediation.db。E-S06 纯路径求值为 False。 | **部分修，阻断**。未执行任何真实库操作。 |
| S07 | R:346 逐个列路径，本席在 PowerShell 原样执行，成功进入 rg，不再 ParserError；当前 exit=2 只因 errors.js/account-guard.js 尚未施工。预期 import 图无环，缺文件不冒认最终通过。 | **方案命令语法已修**；施工后实际图仍待跑。 |
| S08 | R:178/666 把实体编解码检查限定 identity，保留 config/http 正常 JSON；R:231 用 `DELETE FROM artist\b`。本席搜索该删除正则及 deleteArtist 在 src 为 0，不误中 artist_selection。 | **已修（方案范围及预期）**。 |
| S09 | 本席实际搜索：conflicts.test.js:4 导入、:40/44/59/61 四次调用，产品 conflicts.js:34 定义。R:371 已把迁移后定义/导入/四调用全部列为允许命中。 | **已修**，不要求删除合法快照消费者。 |
| S10 / N07 | 本席 rg first_full_done：13 行、3 文件（repository 8、binding 1、005 4）。R:153 改为整改后至少 5 行、2 文件，且明确不以固定行数判通过；schema 只删画师维度列，账号列/CHECK/重置均保留。 | **已修（说明）**。当前未施工，现有旧引用不能伪报已删。 |
| S11 / N08 | 本席 `rg --files src tests`：src=25，tests=12，共 37。R:3 与之相同，另四份根配置的范围解释清楚。 | **已修**。 |
| B1 | R:100/266/267/583 明确仓储返回已分组 `{platform, accountUid, members}`；conflicts 只映射。E-B1 对两键各两画师得到两个独立组。R:709 有双键断言。 | **方案契约已补齐**。R:709 的 members 是仓储组边界，最终 detectConflicts 输出仍是 artists/evidence，施工验收须分清这两层。 |
| B2 | `rg --files src tests` 未出现两 UI 组件。R:106/424 明示本批只核 HTTP 承接，不声称 UI 已对齐；C:579 保留 M5 的 UI/E2E 出口。 | **已修（范围诚实）**，完整 UI 修改半径仍待建面后审。 |

## N09 实测表、结论与交付验收句

环境 `node --version → v24.21.0`。本席 `Test-Path` 两个目标文件均为 False。以下均真实运行，未创建、重命名或删除测试文件。为满足只读边界，“两个都在”的 CLI 对照使用两份已有测试；没有假称两个未来目标已落盘。

| 组合 | 实际命令 | 实际输出摘要 | Node exit |
|---|---|---|---:|
| 单缺 transaction，另一路存在 | `node --test tests/integration/identity/transaction.test.js tests/unit/identity/names.test.js` | tests 2 / pass 2 / fail 0 / skipped 0；未报告缺失文件 | 0 |
| 单缺 import-graph，另一路存在 | `node --test tests/unit/identity/names.test.js tests/unit/identity/import-graph.test.js` | tests 2 / pass 2 / fail 0 / skipped 0；未报告缺失文件 | 0 |
| 两个路径全缺，命令仅含这两个路径 | `node --test tests/integration/identity/transaction.test.js tests/unit/identity/import-graph.test.js` | `Could not find 'tests/integration/identity/transaction.test.js, tests/unit/identity/import-graph.test.js'` | 1 |
| 两个路径都在的对照 | `node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js` | tests 5 / pass 5 / fail 0 | 0 |
| **两个目标全缺，但执行完整 G4** | `node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js tests/integration/identity/transaction.test.js tests/unit/identity/import-graph.test.js` | **tests 5 / pass 5 / fail 0 / skipped 0** | **0** |

**独立判定：N09 不单独阻断方案，但附强制交付条件。** 断言本体、落点、候选清单均已明确，缺的是执行时的装载保证；§10.2 R:815 的“新增四文件”清点必须实际核对，不能仅生成清单就声称清点通过。G5 的 glob 只会找到存在的文件，也不能发现漏建。FR5:63/65 把“只有两个缺失路径的缩减命令 exit=1”说成“完整 G4 抓得住两个目标全缺”，与本席完整 G4 的实测相反。

可直接派单的验收句：**G4 开始前，必须确认 `tests/integration/identity/transaction.test.js` 与 `tests/unit/identity/import-graph.test.js` 均为已落盘文件；任一缺失即终止该组，禁止记 PASS；随后执行 R:753 的完整命令并记录两文件各自用例确实被装载且通过，最终 m01-tree 同时包含这两条路径、字节数和 SHA256。**

存在性验收可直接使用：

```powershell
if (-not (Test-Path -LiteralPath 'tests/integration/identity/transaction.test.js' -PathType Leaf) -or -not (Test-Path -LiteralPath 'tests/unit/identity/import-graph.test.js' -PathType Leaf)) { throw 'G4 承接测试未落盘' }
```

不能以固定“5 例”或一个总用例计数代替上述按文件核验；当前 5 例恰是缺两文件时的输出。

## 全文未变动判定与证据上限

本席通读 R 的 857 行与 C 的 763 行；F 解析核对 196 键、18 notes，并逐条读取本次指定抽查行及裁定。`git log --format='%h %s' -- artifacts/B03/remediation-plan-r3.md` 无输出，`git status --short -- ...` 为 `??`；在 B03 证据目录内没有找到 106207 B 文件。按交接，旧 106207 B 正文不在盘上或 git，本席未尝试读取禁止的归档 tag。

| 方法 | 本席结果 | 能证明什么 |
|---|---|---|
| 字节/行数增量 | FR4:12 在案旧值 106207 B / 855 行；现值 107594 B / 857 行；差值 +1387 B / +2 行。现行文件 LF=857、CRLF=0。 | 与局部扩写量级相容；旧值仅有报告记录，不能据此重建旧正文。 |
| 行号漂移 | FR4 引用的 341、346、371、486、596、704、713、714、726、750、758、789/790、793/794、798，现行对应内容均可定位；FR4 的 S14:836→现 838，行文同步:852→854，K1:855→857。 | 与 N09 说明区新增两行相容；行内同长度替换不会被这种方法发现。 |
| 旧片段逐字比对 | 从 FR4 提取反引号片段，现行逐字命中：`repo.transaction`/`withTransaction`（341/655 等）、`DELETE FROM artist\b|deleteArtist`（231）、`bindingSnapshot(repo)`（371）、`EFFECTIVE_ACCOUNT`（266/271）。FR4:102 的整条 G2 命令与 R:789 字符串比较为 True。 | 仅覆盖报告保留的这些旧片段，不等于整个段落逐字一致。 |
| 两处有意变化 | FR4:74 的五项白名单含 evidence，R:324 四项且明示丢弃；FR4:110 G4 两文件，R:797 增加两个目标路径，R:801 补缺文件说明。 | 有意变化的位置与 N10/N09 相符。 |
| 未动段落抽样 | 状态模型、schema、事务原语、真假夹具、32 seq 基线、三支校验命令、末尾选择/风险均通读，未见与旧报告保留片段冲突的额外变化证据。C/F 当前哈希与 FR4 在案值分别相同。 | C/F 可做哈希绑定比较；R 的未知旧字节不可由抽样证明。 |

**结论：现有证据支持 N10/N09 是已知变化；“除此之外全文任何字节都未变”仍为 BLOCKED，缺 106207 B 原始文件或等价可信全量 diff。** 不把行号稳定、增量不大、若干旧片段一致升级成排他性证明。该上限不妨碍对当前完整候选作实质审核；本轮 FAIL 也不依赖旧版是否另有变化。

## 需求符合性抽查表

任务称“12 条”，但必含清单实际为 **13 条**，本席全部核对。原件直接读取：G-CAND-63 在 G_CURRENT_EFFECTIVE_CLEAN.json:393/396；其余 GM 项在 GM_F01.json:1 的相应 list 项。不是只以 rule-table 转引代替原件。

| seq / 原件 | F 的 plan、T 的 loc 锚点 | 对整改方案的独立判断与可观察面 |
|---|---|---|
| 58 / G-CAND-63 | F:53—58；T:19 | R:266/267/583/602 的派生结果仍列关联画师及 evidence；GET 是可观察读面，五个写分支响应是即时观察面。快照/事件数可验证不自动裁决；解绑后重复读 0 验不复活。UI 语义与 F13 展示仍按登记在 B08 验，不能用 M1 GET 冒充。 |
| 537 / GM-001 | F:851—856；T:133 | R:241 删除无产品调用的 resolveBinding，断言真实写路径只留人工行并有 auto_skipped_manual 事件，人工优先可观察；R:300/711 保留改判留痕。 |
| 538 / GM-002 | F:858—863；T:134 | R:324 的服务端 manual 边界阻止请求体选择 auto；自动命中人工的跳过分支不改绑定且留痕。跳过不返回 conflicts 合理，无须为未写入动作强加检测。 |
| 539 / GM-003 | F:865—870；T:135 | R:253 私有强弱策略与 R:175 单点证据编码可落地；强证据走真实 writeBinding，弱证据入候选。强弱集合属于已登记 [选择]，不当作原件规定的证据枚举。 |
| 542 / GM-009 | F:886—891；T:138 | R:227/569/650/706：解绑后同一重算、保留画师、scope 移除，重复解绑可观察；未引入文件操作。本地原图哈希/路径保护仍须保留现有用例，展示归属依登记后验。 |
| 543 / GM-010 | F:893—898；T:139 | R:199/227/705：afterBind 统一确认与纳管，取消勾选不改 scope；自动绑定到已确认画师也须入 scope。抓取执行面依 F notes[7] 留在 B04，不能把 scope 行冒充已发真实抓取。 |
| 547 / GM-073 | F:921—926；T:143 | R:215—234/555—577/706：待识别自动绑定不确认，普通出口剩余>0 保持原状态；人工确认与裁定七恢复才确认。状态与 scope 两个断言均可直接观察。 |
| 548 / GM-074 | F:928—933；T:144 | R:138/525 的候选三键非空、部分唯一索引与 R:648 外事务：确认前 account 为 0；确认后绑定、候选状态、事件一起提交。不会把“候选入库”误判为账号自动合并。 |
| 549 / GM-075 | F:935—940；T:145 | R:426/649：默认否认不建档；显式选独立建档才建画师，账号归本次新 ID，原候选画师账号数不变。该分支不算“绑定到已有画师”的第三入口。 |
| 551 / GM-130 | F:949—954；T:147 | R:473—487 的代理 id + 三元组 UNIQUE 允许同画师同平台不同 UID 并存，S03 约束实测一致。F 本就明确主键形态不作通过条件；应验账号集合与统一管理，执行侧依移交，不锁某个键形态。 |
| 554 / GM-168 | F:970—975；T:150 | R:201/227/575 保持“恢复来源继续识别，确认前不抓取”。C:579 的 M1 与 C:583 的 M5 分工仍在，现 binding.test 的 554 用例也明写识别流程待 M5，不能据其标题声称全部识别流程已验。 |
| 557 / GM-236 | F:991—996；T:153 | R:286/312/651/652：requestArchive 只置 pending_archive；人工确认才 archived；pending_archive 仍算有效账号。返回 account 包装的旧断言已在 R:290/695 承接。 |
| 561 / GM-240 | F:1019—1024；T:157 | R:228/572/653/706/707：保留账号 first_full_done=0，恢复按裁定七重算并纳 scope，名称/DPY/属性不改。B04 全量补扫、B05 DPY、B06 下载状态依 F 的登记验收，本轮不代验。 |

本表在本轮整改影响面内未发现把 551 的主键 [选择]、539 的阈值 [选择] 或检索实现形式冒充产品规则的情况。R:44 的运行门槛和 §9.2 的实现承接测试是工程验收；产品判据仍回原件及裁定。seq 56 的替代断言问题另列 R2-03，不因未列在指定 13 条中而略过。

## 结构三测

按用户当前口径，只计已有代码里同一事实的同步位置；不以 R:57 对“首次落地”的额外限制扩大计数，不把正常 schema/repository/测试分层本身当作重复实现。

| 结构测量 | 整改前已有位置 | 按方案整改后需同步的已有位置 | 判断 |
|---|---|---|---|
| (i) 改“绑定只允许两个人工入口” | routes.js:2—3/47—70；binding.js:68 的入口注释；routes.test.js:28—43；schema-negative.test.js:65 | 产品 `identity/routes.js`；该事实的专属验收 `routes.test.js`。R:104 去掉 binding 的入口清单；R:428 去掉 schema-negative 的路径身份。 | 产品事实单点；专属验收一处。S05 的证据对象缺口需补，但不要求恢复端点耦合。两 UI 文件尚未建，不计已有半径；C:696 是后续 UI 影响面，不能冒称已实测。 |
| (ii) 改“同 platform+uid 冲突判定” | conflicts.js:7—15 当前自行分桶/阈值；repository 账号读取；conflicts.test.js | 判定键、有效集、阈值、分组边界均在 `identity/repository.js`；已有 `conflicts.test.js` 维护行为断言。`conflicts.js` 只映射已分组成员，不同步实现键判定。 | B1 契约已足以消除原局部 BLOCKED。此结论针对保持当前返回契约的判定变化；若未来改变输出字段本身，输出契约变化的半径应另算，不能把“任意改键都只动一处”当无限保证。 |
| (iii) 给 account 表加普通列 | 001/005/006；repository.js:116/125/132/139 四份列清单 | 未发布基线在 `001_identity.sql` 定义；`repository.js` 的 ACCOUNT_FIELDS/toAccount 单一读投影，若可写则在同一仓储补访问面；正常往返验收。 | schema/repository/测试三件套不按事实重复计；四个读路径不再各维护一份列清单。没有要求领域或路由再维护全列映射。已发布后的新增迁移与本次合并 005/006 是不同阶段。 |

结论只覆盖当前已有代码及方案明确收口的职责。没有用新增文件数、正常分层文件数或尚未建成的 UI 去否决修改空间。

## 事务与一致性、schema、冲突及承接断言

### 事务与一致性

本席直接从 R:618—634 提取原语，在内存 SQLite 上执行，没有另写产品事务实现。结果：

```text
TX_INNER_ROLLBACK_OUTER_COMMIT [ 1, 3 ]
TX_OUTER_ROLLBACK [ 1, 3 ]
```

即内层失败只回滚本层、外层可继续提交；内层成功后外层失败会一起回滚。当前 db/repository 均同步，未发现必须增加异步事务分支的调用方。migrate 与 repository 复用这一个 withTransaction，方向正确。confirm/deny 的嵌套边界由 R:648/649 明确；恢复、改判重算及冲突读取也列于同一外事务。

**E-S02（本席 `node --input-type=module -` 内存直接调用现有名称域）**：导入 migrate、createIdentityRepository、falsifyAlias、restoreAlias、renameArtist；用 `new DatabaseSync(':memory:')` 建当前 schema，给 identity_event INSERT 加 ABORT 触发器，再直接调用；改名另对新名称 INSERT 加 ABORT。输出：

```text
falsifyAlias: event_failure persisted_is_falsified=1 events=0
restoreAlias: event_failure persisted_is_falsified=0 events=0
renameArtist: name_failure currentName=null names=[{"name":"alias","kind":"alias"},{"name":"old","kind":"former"}]
```

这不是假设的新调用方：names.test.js:16、:33、:43、:79 已直接调用这些公开领域动作；原二审 S02 也明确指出别名状态与事件等复合写入。G-CAND-78 原件:480 要求证伪操作可追溯，F:72 的 plan 同向。R:340 只给别名函数换错误构造，R:641—655 的“必须包事务”表仅新增 renamePlatformAccount，R:659 也只加这一个名称操作的回滚测试，不能覆盖上述剩余路径。applyArtistNames:14—20 同样跨多次写入，renameArtist 的底层 setCurrentName:65—74 也跨写入；应在已有名称职责中一次收尽。

### 迁移与 schema

本席从 R:456—511 提取 SQL 在内存执行，再执行现有 002/003/004；另在独立内存库执行当前 001—006 作对照：

```text
schema_tables 22 true
schema_delta artist_fetch_scope ["removed first_full_done"]
schema_delta binding_candidate 三列 notnull: 0 -> 1
```

除这些预期变化，列元数据只剩 identity_event.at 默认表达式空格差异，语义相同。005/006 的列已被收进方案 001，没有漏列；NOT NULL 三项逐个插 NULL，分别得到 `NOT NULL constraint failed: binding_candidate.artist_id/platform/account_uid`。表集仍为 22，未新增 identity_conflict。候选部分唯一索引与 account 三元组 UNIQUE 均在方案 SQL 中。

002—004 当前 SHA256 取证（供施工后逐字节比对，当前尚未发生整改，不能提前宣称施工后未动）：

| 文件 | SHA256 |
|---|---|
| 002_attribution.sql | A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7 |
| 003_account_health.sql | AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598 |
| 004_library.sql | 5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832 |

first_full_done 的“删净”只针对画师维度：R:150/153 删除 scope 列、读投影及两个成员、改 binding:50 注释；账号维度列、CHECK、单一投影、setAccountFirstFullDone 和恢复重置必须保留。当前代码未施工，实测仍 13 行，不能报告为运行产物已删净。

### 冲突、五触发点与跳过分支

R:589—593 的五点是：新建绑定、人工覆盖自动、人工改判、解绑、归档。均按本次键读取同一派生判定并随响应返回；新建的检测虽在 afterBind 之前，但该判定只取 account 有效行，且同事务返回，不依赖画师状态。三个未改绑定的跳过分支不返回 conflicts；requestArchive 不改变有效集；恢复是否另判定已标 S13，不擅自扩充裁定五。

seq 58 不落表后仍有 GET 与写响应的可观察面；没有缓存或 open/resolved 第二份事实。检测不写 account、不写冲突事件；人工改判事件改名 binding_reassigned 不等于冲突生命周期。五触发点与全量 GET 应复用同一查询，listArtistPanel 不调用检测；B08 展示只能消费现有结果。

**E-B1 / E-S03**：使用方案 SQL、方案原语，按 R:266 的 CTE/分组契约做内存探针（不替换产品代码）。实际输出：

```text
B1_TWO_KEYS [{"platform":"p","uid":"u","members":[1,2]},{"platform":"p","uid":"v","members":[4,5]}]
S03_TARGET_OCCUPIED UNIQUE constraint failed: account.artist_id, account.platform, account.account_uid original=1
S03_TARGET_THIRD [ 2, 3 ] conflicts_for_u=1
S03_UNBIND 0 repeat_read=0
```

旧错误断言搜索命令 `rg -n '改判后该键 0 条|→改判解除|改判解除|1 条→改判解除' artifacts/B03/remediation-plan-r3.md`：无输出，exit=1。R:293/596 对错误声称的否定陈述不是残留错误断言。真实同名不同 UID 夹具与同 UID 合成夹具分开，不再为真实样本造 UID；存量直写由裁定四授权，不意味着新增产品导入端点。

**E-S01**：现有 POST handler 在内存库执行，body.origin/body.evidence 用 getter 记录是否被读取；提取当前 POST 的 body 属性名后，输出：

```text
S01_CURRENT_BODY_FIELDS [ 'artistId', 'platform', 'accountUid', 'displayName' ]
S01_POST_PROBE {"origin":"manual","artistStatus":"confirmed","originReads":0,"evidenceReads":0,"evidence":[]}
```

### §9.2 承接断言核对

| 承接组 | 独立判断 |
|---|---|
| R01/R02/R03/R05（R:701—703） | 版本、22 表、三列非空、账号读路径形状、scope 去列均有明确可观察面；账号证据不能因去画师标记而删除。 |
| R06（704） | 新账号的状态/scope/事件回滚已补；直接账号改名回滚已补；其他名称域复合操作仍漏，S02。 |
| R07/R08（705—707） | 自动绑定两态、三个出口归零、归零恢复、多账号恢复、再次恢复 scope 不重复均可观察；不为 restored 的 0 分支人为制造不可能的正常恢复样本。 |
| R10（708） | 私有导出面与弱证据分流可验，不需要新产品配置入口。 |
| R11a/R11b/R11c（709—711） | 两键分组、只读性、响应检测、UNIQUE 回滚与解绑解除、改判事件都有承接；members 与最终输出分层说明见 B1。 |
| R12/R13a/R13b（712—714） | PATCH 混合/未知/未确认错误、manual 边界、两次 getAccount、静态 import 图均有对象；HTTP 外事务不代替名称域内事务。 |
| R14/R15/R17（715—717） | 删除真实无消费者面、目录型配置读取失败、静态父路径为文件、名称搜索范围均能以现有职责验证；不要求删合法 config/http JSON。 |
| R18（718） | 定向端点与 deny 行为断言合理；无封面快照替代操作未定义，局部 BLOCKED。 |
| R19（719） | 合成冲突的改判/解绑新断言与实际约束相符，E-S03 已验证其可成立。 |

## 问题清单

每条只给判定与一句话最小修法，不提供整改实现。

| 编号 | 位置 | 证据（≤3 行） | 违反判据 | 最小修法 |
|---|---|---|---|---|
| R2-01 / S02 残余，**阻断** | R:340—341、641—659；names.js:14—26、67—89；repository.js:65—74 | 事务表只补 renamePlatformAccount。<br>E-S02：falsifyAlias 失败后 flag=1/events=0；restoreAlias 失败后 flag=0/events=0。<br>renameArtist 插入失败后 currentName=null。 | 1、2；G78:480 的操作可追溯；Q10 的领域原子工作单元。 | 在现有名称域中把所有已有复合名称变更纳入同一 repo.transaction，并为这些直接调用补相应失败回滚验收。 |
| R2-02 / S06 残余，**阻断** | R:762、768—776 | `$dst` 为 evidence/r275-v4-before-remediation.db。<br>循环实际复制到 evidence/r275.db（及同名 sidecar）。<br>E-S06：TARGETS_EQUAL=False，故校验不能证明刚复制的三件备份。 | 1；方案声明的完整可恢复 G0 流程。 | 统一主库及 sidecar 的复制、校验和恢复命名，并确保只在这份副本校验确实成功后才进入删除步骤。 |
| R2-03 / S05 替代证据，**BLOCKED** | R:428、692、718；F rows[56]；原件 G61:384 | 方案要求“删除封面”前后快照并称“该操作只读”。<br>seq 56 是“不新增封面字段/入口，保留列表与身份管理”；没有运行时删除封面的授权操作。<br>缺具体可执行对象，快照不变也不证明管理能力存在。 | 1、4 的可验证性；不是判定已经有违规产品代码。 | 保留 G61 的结构不存在性核验，明确用哪项已有列表/身份管理能力证明其仍存在，删除没有对象的运行时“删除封面”断言。 |
| R2-N09，非阻断、**交付条件** | R:753、801、815；FR5:63—65 | 两个目标均缺时，完整 G4 仍 tests 5/pass 5/exit=0。<br>仅两个缺失路径的缩减命令才 exit=1。<br>glob/npm test 同样不会发现未落盘文件。 | 1 的装载证据；不升级为不存在功能的产品防御需求。 | 执行本报告 N09 段给出的存在性验收句，并核对树清单及两文件实际装载结果。 |

E-S06 的 PowerShell 纯路径求值命令为：设置方案 `$src/$dst/$dir`，仅运行 `$to=Join-Path $dir (Split-Path $src -Leaf)` 并比较 `$to.Replace('\','/') -eq $dst`，没有 Test-Path/打开/复制/删除 `.data/`。输出：

```text
COPY_TARGET=artifacts\B03\evidence\r275.db
CHECK_TARGET=artifacts/B03/evidence/r275-v4-before-remediation.db
TARGETS_EQUAL=False
```

即使副本路径已经有旧文件，也不能用旧文件的 ok/4 证明本次副本。按 PowerShell 原生程序默认行为，Node 非零退出本身也不是后续 Remove-Item 的条件判断；文本里的“仅当确认”在实际执行时必须被遵守。本席没有执行该破坏性块，现场闭库状态、三件内容、完整恢复性仍为 **BLOCKED**，缺施工前停写/备份/校验/恢复证据。

## 裁定四—七表

| 裁定 | F 登记及当前用户口径 | R 落点及独立判断 |
|---|---|---|
| 四 | notes[16] / F:1394：包括本地存量、导入灌入绑定状态。 | R:266 的查询直接读 account；443—446/609 的合成第二行允许仓储直写；无事件流前提、无新产品导入入口。**方案符合。** |
| 五 | notes[16]：绑定/改判/解绑/归档完成时即时判定，不做打开详情时检测。 | R:589—595 五触发点；601—604 写响应即时给出、GET 同一派生只读呈现；详情不调用。跳过分支不加 conflicts，恢复不擅自扩触发点。**方案符合；施工后须验证五个真实分支。** |
| 六 | notes[16]：归零保留画师、回待识别、不删除画师；待识别与账号待确认分开；三出口同规则。 | R:215—234/555—576 同一 rebalanceArtist；539—549 两列 CHECK/两文案；不共用状态。**方案符合。** 内存 schema 能建成，真实 UI 分开显示留 M5，不冒认已验。 |
| 七 | notes[17] / F:1395：恢复后按 status <> 'archived' 重算；>0 confirmed + scope，仍 0 pending_identity；561 只保护名称/DPY/身份属性。 | R:228/572/577/653/707/838 均同口径，恢复走同一 rebalance 的 restored 参数；账号首次全量位重置保留。有效集在 repository 共用 EFFECTIVE_ACCOUNT，pending_archive 计入。**方案符合。** |

“恢复后仍 0”的说明不是新增一条虚构恢复入口；正常恢复一个现有账号会先变 active，通常计数即 >0，不要求为覆盖该句而添加特殊回退或测试专用开关。用户裁定的其他语义逐项保留。

## §9.3 / G 组实测输出与中间态

本席按 R:733—736 原样运行两条 PowerShell 静态命令，结果集合 32 个、用例命名计数 50：

```text
11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553
554 555 556 557 558 559 56 561 562 563 564 58 67 72
50
```

排序是字符串排序，和 R:726 的数值顺序不同，但集合相同。此统计覆盖 tests 下所有 JS，包括 E2E；它不检查断言，也不证明产品功能通过。`npm test` 原样先被本机 PowerShell 的 npm.ps1 执行策略拒绝（PSSecurityException）；未更改执行策略，改用同一安装的 `npm.cmd test` 成功运行 scripts.test。实际结果如下：

```text
# G1
本轮未另行执行；其两份测试已分别包含在 G2/G3 的实际装载中。
# G2（R:751/789 完整显式命令）
tests 8 / pass 8 / fail 0 / exit=0
# G3（R:752/793 完整显式命令）
tests 41 / pass 41 / fail 0 / exit=0
# G4（R:753/797 完整四路径命令）
tests 5 / pass 5 / fail 0 / skipped 0 / exit=0
# G5 的当前基线：npm.cmd test
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
tests 49 / pass 49 / fail 0 / exit=0
```

静态 50 与运行 49 的差异来自统计范围包含 E2E，不能把前者说成 npm test 已执行 50，也不据此误报 seq 丢失。所有以上绿色只属于**当前整改前代码**；没有实际创建中间态，更没有施工后全绿证据。

三支校验器本席实际运行：

```text
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03    → PASS BATCH-TABLE B03；未实现 196
```

另解析 C:375—570 得 196 行/196 唯一 seq，与 F 196 键差集为空。这是结构覆盖检查，不是功能验收。未执行 `npm run build`，因为它会写 dist，超出本任务唯一持久写入边界；构建结果为 **BLOCKED（本轮缺获准执行的构建产物/输出）**，不伪报通过。

| 组 | 施工中间态独立推演 |
|---|---|
| G0 | 仅备份/删库；不该 migrate 或跑版本表清单。但 R2-02 路径错位必须先收口；现场停写及可恢复性本轮未验。 |
| G1 | 001—004 与版本推导同组落地，db 测试版本不再固定 6；R03 投影与 schema 同组。repository.test 的旧 scope 断言明确留 G3 改，因此不在 G1 声明命令内。 |
| G2 | 事务原语、统一投影/证据、配置/静态错误同组；所列 8 例能被装载。transaction.test 的领域改动尚待 G3/G4，G4 首跑点有明确理由。 |
| G3 | 夹具与冲突算法、R03 旧断言、R08 恢复断言、R11b 返回包装、事件改名同组改写；routes 的旧缺字段错误码尚在，直到 G4 才同步替换，未见已知必红错序。 |
| G4 | R12/R13a/R13b 与相应路由断言同组；两承接文件须先确认为文件再跑。S02 剩余名称动作未收口，不能用组内既有 5 例的绿色代替。 |
| G5 | web 无消费者公开面删除与 R18 测试结构收口；删除 api/routes 后当前 main/App 等未见产品引用。全量 glob 无法兜底缺失文件；S05 的替代观察面仍缺。 |

## 禁虚构复查

未发现新增 identity_conflict 表、open/resolved 状态、重建入口或导入产品端点；artist/account 值域均为已有职责，裁定六/七只修重算。withTransaction、transaction、errors、account-guard、applyAccountChange、listConflictRows 都有本轮明确调用点；afterBind/rebalance/normalize 和证据策略保持内部职责，不需要新的无消费者公开面。

R15 收窄的是现有读失败回退，R16 删除无人消费客户端，重建约束有首个消费者才实现；没有为“将来可能”新增运行时 fallback。候选三键 NOT NULL 是真实持久边界，不是再给上层已保证不变量套一层同义业务校验。

[选择] 的核验区分实现承接和产品裁定：不把部分唯一索引、主键形态、SSE、SAVEPOINT 或某个证据枚举当作 02 强制规定；551 可观察并存与统一管理才是产品判据。R:674 对 ASCII 的表述限普通英文字母语义，不扩展 Unicode 折叠要求。当前未决平台判定细则及旧界面缺件没有被自行锁定。唯一尚无法接受的“操作”前提是 S05 的无对象删除封面，已局部 BLOCKED，不以新增产品功能来填平它。

## 对一审 r5 PASS 的独立复核

| FR5 论点 | 本席意见及原因 |
|---|---|
| S01/N10 完整收口（39—47） | **同意。** 本席 body 属性提取、getter 探针、origin/evidence 搜索及现行 R:324 均与四字段边界吻合。 |
| S03 已修、S04 命令能跑（88—90） | **同意方案结论。** 本席额外在方案 schema/事务上复现 UNIQUE/第三画师/解绑结果，且亲跑三组命令；新增目标文件未装载的限制另列。 |
| S02 已修、五项第 2 项成立（30、抽查沿用） | **不同意完整收口。** renamePlatformAccount 内事务方向正确，但遗漏同一名称域已有其他复合操作，原二审已点名别名状态+事件，本席实际故障证明仍半完成。 |
| S06 完整一致备份保持已修（91、134） | **不同意。** 仅核“复制了三件”漏掉实际校验路径；本席 PowerShell 求值得到不同目标。没有访问现场也能确定这一文本缺陷。 |
| S05 已修（95、139） | **只同意入口耦合消除。** 替代证据没有可执行的删除封面操作，也不能由快照不变推出身份管理仍在，应保留局部 BLOCKED。 |
| N09 不阻断但需存在性条件（63—72） | **同意附交付条件的定性，不同意部分理由。** 完整 G4 在两个目标全缺时也 exit=0；FR5 把缩减命令的失败套给完整命令。m01-tree 必须实际按预期四新增清点，不能只说存在三层兜底。 |
| “只改 N10/N09”全文验证足够（76—82） | **仅同意样本与增量相容。** 旧全文缺失时无法确认排他性，三条抽样证据不能证明所有未知旧字节均未变；本席明确写 BLOCKED 上限。 |
| 裁定四—七已落方案（97—104） | **同意。** 本席分别对 F notes、现行 R 调用时机、值域、恢复分支核对，未用旧结论替代。 |
| §9.3 和 G 组当前输出（106—139） | **同意已测范围的数据。** 本席得到相同 G2/G3/G4 计数；补测 npm.cmd test 为 49，三支校验器 PASS，但均非整改后验收。 |

因此，本席**不同意 FR5 的总 PASS**。不同意的是有具体位置和实测输出的未收口事项，不是要求额外机制、产品扩展或重做已锁定裁定。

## 结论：能不能直接拿去施工

**不能。DECISION: FAIL。** 先收口 R2-01/S02、R2-02/S06，并澄清 R2-03/S05 的现有可执行观察面；按 N09 交付条件阻止缺承接文件的假绿，再依项目既定一审→候选一致→二审流程复核。

本报告没有修改整改方案、源码、测试、账本或任何已有证据；不提供整改实现，不授权生产或真实库操作。旧正文独占差异证明、现场 G0、未来 UI/新增测试及本轮构建等未取得的证据均已单列 BLOCKED，不能据此声称完成。

报告按 UTF-8 无 BOM 新建。报告自身字节数与完整 SHA256 在落盘后从实际文件重算，列于本次交付消息末尾；不在被哈希正文中嵌入其自身最终哈希。
