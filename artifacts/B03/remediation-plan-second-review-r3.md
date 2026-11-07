# B03 整改方案二审 r3

审核日期：2026-11-05。审核身份：Codex 独立只读二审第 3 轮。**DECISION: FAIL。不能按当前候选直接施工。**

本轮审核的是整改方案，不是整改后的实现验收。按指定 r2 报告接续问题核对；本轮未取得可核的旧会话 ID，不声称技术上 resume 了旧会话。未创建子代理，未调度执行席，未改代码或任何已有文件，未安装依赖，未启动服务，未访问 `.data/`，未读取旧工程、旧补丁链或禁止的 tag。唯一文件写入为本报告。应用 stop-that-shit 的只读 review 指导，未声称有 Hook 强制拦截。

位置缩写：R＝`artifacts/B03/remediation-plan-r3.md`；C＝`artifacts/B03/construction-plan.md`；F＝`artifacts/B03/fill.json`；SR2＝`remediation-plan-second-review-r2.md`；FR6＝`remediation-plan-first-review-r6.md`。行号均对当前 UTF-8 文件重新编号。原件 G、GM 分别指 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`、同目录 `GM_F01.json`。

## 三对象哈希重算

先设置 `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8`，用 `Get-Item`、`Get-FileHash -Algorithm SHA256` 和 `[IO.File]::ReadAllLines(...,[Text.Encoding]::UTF8)` 绑定对象，再做实质审查。

| 对象 | 字节数 B | SHA256 | 行数 | 绑定 |
|---|---:|---|---:|---|
| R | 116094 | 7BF83CD4C3BA7CE0C3B3362070ED85875A420016BF7FBF759F6B6E0332F265B9 | 887 | 一致 |
| C | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 763 | 一致 |
| F | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 1397 | 一致 |

R 实测 LF＝887、CRLF＝0；末尾换行不另计一行。对象绑定未触发 BLOCKED。附核：FR6 为 18003 B / `C15AB9C9D904047847653CDBFF99545C709FE73F6864446B6D217726E0E2E3BA`；SR2 为 39075 B / `E78758190D1E4877C7A1FC34FECC7CF9A369BD4650BA7E541CE46363AA75CBDF`，均与派单一致。

## 总裁定 FAIL

本轮两个阻断：

1. **R3-01，G0 三件备份成功条件未闭合。** 复制、校验、恢复已经统一 `$dst` 基名，Node 校验非零也确实会 throw；但 R:795—796 的复制及取证错误默认非终止，R:805 删除前没有要求本轮所有应备份部件均成功。内存控制流复放得到：WAL 复制报错、主库校验成功，仍删除全部原件，备份却缺 WAL。
2. **R3-02，seq 56 子项 (2) 使用不存在的“已有”列表端点。** R:430/702/728 指定 `GET /api/artists`，当前 routes/main 均未注册；内存数据库直调真实 HTTP handler 返回 404。已有列表能力是 `listArtistPanel`，不能以新增端点来兑现本项“用已有能力、不新增端点”的承诺。

R2-01 的名称域事务设计通过独立故障注入；R2-N09 的存在性检查已实测拦住缺文件。R2-03 已删除运行时“删除封面”断言，但其替代观察面仍有上述缺口。FR-N01 导航行号错位不单独阻断。旧候选全量差异的排他证明仍缺原字节，单列证据上限，不代替上述已证实的 FAIL。

## 五项逐条表态表

| # | 本轮最高判据 | 表态 | 依据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | **FAIL** | 静态 32 seq / 50 用例基线与 196 条账表完整，但 seq 56 的正向保留观察面会 404，G0 不能保证完整可恢复备份。覆盖计数不能抵销这两项。 |
| 2 | 模块化：依赖单向 web → api → routes → 领域 → repository → db；职责分层；领域可脱离 UI 测试。 | **PASS（方案）** | C:203—205 的分层；R:336—346 的无环 import 设计；R:659—665 五个名称域动作内部事务。内存直接领域调用验证回滚，不依赖 UI/HTTP 外事务。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **PASS（方案）** | R:125—129 合并 005/006 回 001；R:163 不建第二份冲突状态；R:621—643 只有一套事务原语。内存探针的临时变换仅是设计验证，未落入工程。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为“以后可能”写回退。 | **FAIL** | R:430/728 为不存在的 GET 端点安排“已有能力”验收，违反本项。其余新增守卫/错误构造/查询有明确调用方；未要求为不可达恢复零账号正常路径伪造用例。 |
| 5 | 必须留下良好的修改空间：小改动不牵涉太多更改；同一事实不得在多处重复表示。修改半径只计已有代码中同一事实需同步修改的位置，新增文件/新增测试/正常分层三件套不计。 | **PASS（方案结构）** | 三测均未发现需要同步维护的第二份业务实现；入口事实已从领域注释及 schema-negative 解绑，判定/分组在仓储，账号投影单点。尚未建的 UI 不计现有半径。 |

五项并列。两个 FAIL 已足以否决当前候选；PASS 行只针对明确的方案结构，不表示未来实现已验收。

## R2-01 / R2-02 / R2-03 / R2-N09 独立验收表

| 项 | 独立核查 | 裁定 |
|---|---|---|
| R2-01 | R:659、660、661、662、663 各列一个名称域复合函数，覆盖 renamePlatformAccount / applyArtistNames / renameArtist / falsifyAlias / restoreAlias；R:341/665 明确领域内部整体包裹，复用 R:623—638 唯一 withTransaction。R:669 的②—④及 R:714 明确不经 HTTP 的失败回滚观察面。下方 E-S02 对照探针全部符合预期。 | **已收口（方案）** |
| R2-02 | E-S06 的 TARGETS_EQUAL=True，WAL/SHM 同基名；R:802 有真实的非零退出判断，R:804 有主库副本存在判断。停写前提见 R:780。**但复制错误未成为删除前置失败条件**，见 E-G0-FLOW、R3-01。 | **路径错位已修；完整 G0 仍阻断** |
| R2-03 | “删除封面”当前共 6 处命中（R:29/420/428/436/702/728），均为删除指令、旧根因说明或负向自证，无保留运行时动作。子项 (1)(3) 搜索可执行且当前 0 命中；子项 (2) 的 PATCH 能力存在，GET 列表端点不存在，见 E-SEQ56。 | **部分收口，仍阻断** |
| R2-N09 | R:766 的验收句去掉旧 `R:753 的` 行号引用，故不是字面全等；除此适配外文字一致。R:771 的可执行检查与 SR2:76 逐字相同。真实运行对两个缺失目标 throw，未进入测试命令。R:774—776/831 要求按文件装载取证与 m01-tree 双路径。 | **已收口，保留强制交付条件** |

### E-S02：本席重跑的真实输出

命令入口为工程根 `node --input-type=module -`，脚本经 stdin 输入；所有数据库均 `new DatabaseSync(':memory:')`，未写脚本文件。

方法：读取现行 names.js 与 repository，先跑未包事务对照；再仅在进程内将五个函数的整个原函数体置于 `repo.transaction`，仓储 transaction 直接引用从 R:622—638 提取的唯一原语。未用另写的极简名称模型替代现行函数。falsify/restore 在 identity_event INSERT 上注入 RAISE(ABORT)；renameArtist 在新名称 INSERT 上注入 ABORT；applyArtistNames 让第一平台名写入后第二平台名 INSERT 失败。账号改名另按 R:659 的计划补入事件故障点，核对全部名称行与显示名。该模型不表示尚未施工的代码已经具备事务。

```text
CONTROL falsifyAlias: persisted_is_falsified=1 events=0
CONTROL restoreAlias: persisted_is_falsified=0 events=0
CONTROL renameArtist: currentName=null names_restored=false
CONTROL applyArtistNames: currentName=old names_restored=false
PLAN_WRAPPED falsifyAlias: persisted_is_falsified=0 events=0
PLAN_WRAPPED restoreAlias: persisted_is_falsified=1 events=0
PLAN_WRAPPED renameArtist: currentName=old names_restored=true
PLAN_WRAPPED applyArtistNames: currentName=old names_restored=true
TX_INNER_ROLLBACK_OUTER_COMMIT [1,3]
TX_OUTER_ROLLBACK [1,3]
E-S02 ASSERTIONS_PASS
PLAN_WRAPPED renamePlatformAccount: display_name=old-y names_restored=true events=0
ADDITIONAL_MEMORY_ASSERTIONS_PASS
```

以上两次 Node 探针均 exit=0。状态/事件分裂、丢当前名及平台名半写入均在方案事务包裹下消失。内层失败可回滚而外层继续；内层成功后外层失败一并回滚，失败后的下一次事务也成功。§6.3 的直接调用观察面成立。

### E-S06：本席重跑的路径求值

只从 R:785—792 提取变量及 parts 声明求值；未对真实路径做复制、删除或数据库打开。

```text
COPY_MAIN=artifacts/B03/evidence/r275-v4-before-remediation.db
CHECK_MAIN=artifacts/B03/evidence/r275-v4-before-remediation.db
TARGETS_EQUAL=True
SIDECAR_BASE_EQUAL=True
ERROR_ACTION_DEFAULT=Continue
```

恢复文本 R:812 确实反向映射同一基名到原名，旧的 evidence/r275.db 与检查另一文件的错位不再存在。该结果只证明路径一致，不能证明备份三件均已复制成功。

### E-G0-FLOW：删除前置条件的独立复放

为遵守“唯一文件写入为报告”，未照一审使用 TEMP 文件沙箱。读取 R:785—805 原流程，经 ScriptBlock 执行；在隔离 PowerShell 子作用域将 Test-Path / Copy-Item / Get-Item / Get-FileHash / Remove-Item / node 替换为**仅操作内存字典的桩**。字典包含主库/WAL/SHM 三件。node 桩分别给成功或非零，WAL 复制失败桩使用 PowerShell 的非终止 Write-Error。这是控制流反例，不冒称实际库恢复实测。

```text
G0_FLOW mode=ok terminated=False copyErrors=0 originalsPresent=False backupWalPresent=True
THROW=G0 副本一致性校验未通过，禁止删除原件
G0_FLOW mode=check-fail terminated=True copyErrors=0 originalsPresent=True backupWalPresent=True
Copy-Item : SIMULATED_COPY_WAL_FAILURE
Get-Item : SIMULATED_MISSING_COPY
Get-FileHash : SIMULATED_MISSING_COPY_HASH
G0_FLOW mode=copy-wal-fail terminated=False copyErrors=1 originalsPresent=False backupWalPresent=False
```

第三行失败场景是本流程允许的路径：R:795 未设终止错误策略，复制/取证失败不改变后续 Node 的零退出；R:804 只核主库；R:805 按源存在性删除，而非按本轮备份成功集合删除。缺 WAL 时，主库自身仍可能结构完整且 user_version=4，故这两项检查不能证明 WAL 中的已提交状态已备份。没有必要假定源库已损坏才能触发。

停写要求已清楚，毋须重复增加“仍在写”的正常路径检查。恢复映射的命名成立，但在上述分支缺部件时无法完整恢复；不能给“恢复步骤可执行性”整体 PASS。现场停写、三件字节/哈希及真实恢复未在本轮执行。

### E-SEQ56：逐子项核查

| 子项 | 原件/候选位置 | 本席验证 | 判定 |
|---|---|---|---|
| (1) 字段/控件不存在 | G:384；F:49；R:429 | 原样 `rg -n "cover\|representative\|代表作品\|指定封面" src/server/db/migrations src/web` 无输出、exit=1（rg 的 0 命中状态）。核 schema/web，而非虚构删除动作。 | 可执行；当前结构 0 命中 |
| (2) 列表与身份管理保留 | F:49；R:430/702/728 | 真实 createIdentityRoutes + createHandler，数据库内存化，req/res 仅进程内对象，不监听端口；GET 返回 404。PATCH 改名及 pending_archive 均 200 且读回生效，listArtistPanel 直接调用能列出画师。 | **失败：指定 GET 不存在** |
| (3) 不恢复分类/重点标记/单图收藏 | G:384；F:49；R:431 | 原样 `rg -n "category\|featured\|favorite\|分类\|重点标记\|单图收藏" src/server/db/migrations src/server/identity src/web` 无输出、exit=1。跨批单图收藏最终证据仍按 F 的 B05 登记，不抢做。 | 可执行；当前结构 0 命中 |

E-SEQ56 真实输出：

```text
REGISTERED_GET_ROUTES ["/api/identity/conflicts"]
E_SEQ56_GET_ARTISTS {"status":404,"body":{"error":"not_found"}}
E_SEQ56_EXISTING_PANEL {"artistIds":[1]}
E_SEQ56_PATCH_RENAME {"status":200,"readBack":"renamed"}
E_SEQ56_PATCH_PENDING {"status":200,"readBack":"pending_archive"}
```

第一次探针将模拟请求体误用 string chunk，撞到真实 readBody 的 Buffer.concat 类型要求；改用 Buffer 后重跑，以上为修正后完整成功输出（exit=0）。该探针构造错误不归咎产品。pending_archive 的准确含义是“待人工决定归档”，不能将其成功读回冒称已完成 archived；但原件本子项只要求保留身份管理，并不要求用某一特定归档动作作唯一通过条件。

### N09 存在性验收实测

```text
CHECK_CODE_EXACT=True
SENTENCE_LITERAL_EQUAL=False
SENTENCE_ADAPTED_EQUAL=True
G4_GUARD_THROW=G4 承接测试未落盘
TRANSACTION_EXISTS=False
IMPORT_GRAPH_EXISTS=False
```

句子唯一适配是“随后执行 R:753 的完整命令”改成“随后执行完整命令”；R:774 明确完整命令为当前 G4 行的四路径命令，旧行号删除不削弱约束。R:771 两个 PathType Leaf 以 OR 合取缺失条件，任一缺失即 throw；两者全缺的真实场景已拦住。未创建目标文件来伪造双存在状态。

R:776/815/831 都否定“5/5 就是两承接测试通过”的说法；R:828 保留的是整改前命令输出，已明确标出局限，毋须删除真实历史输出。不存在仍以“5 例”为施工验收依据的正向表述。

## 全文回归表

已通读 R 当前 887 行，解析 F 的 196 个键、18 条 notes，读取 C 的有关层次、逐条落点与 M0—M6 出口。C/F 完整哈希与 SR2 在案值一致。以下超过要求的 10 项，判定均针对方案是否改坏。

| 已修项 | 当前取证位置/命令 | 结果 |
|---|---|---|
| S01 / N10 | R:324—327/723 的四字段白名单、服务端 origin、请求 evidence 丢弃；内存 POST getter 探针如下 | 未改坏 |
| S03 | R:293/450/600/720/729；内存 UNIQUE/第三画师/人工解绑探针如下；旧错误断言定向 rg 无输出 exit=1 | 未改坏 |
| S04 | R:760—763 全部显式文件列表；本轮仅装载探针见 G 组表，没有目录模块错误 | 未改坏 |
| S07 | R:346 六条路径逐一列出；PowerShell 原样进入 rg，当前 exit=2 仅因 errors.js、account-guard.js 尚未施工 | 语法正确；不伪报未来 import 图通过 |
| S08 | R:178/231/676；`rg -n "DELETE FROM artist\b\|deleteArtist" src` 无输出 exit=1；config/http 的 JSON 不纳入身份编解码单点 | 未改坏 |
| S09 | R:371；实读 conflicts.test.js:4 导入、:40/44/59/61 四调用；产品定义 conflicts.js:34 | 合法快照消费者仍在允许清单 |
| S10 / N07 | R:150—156；本席 rg first_full_done 当前 13 行/3 文件；整改后按画师维度为零、账号维度保留验，不锁固定行数 | 未改坏；不把未施工说成已删 |
| S11 / N08 | R:3；`rg --files src tests` 计 src=25、tests=12，共37，另4根配置不混计 | 未改坏 |
| B1 | R:100/266—273/587/719；两键内存输出为独立两组 | 分组边界仍在仓储 |
| B2 | R:104—106/424；C:171/173/579 的 UI 后续范围 | 未把尚未建的 SearchCandidates.vue / SourceManagerModal.vue 冒称已有或已验 |
| 裁定四 | F:1394；R:448/613 | 存量形态仍获授权，真实/合成样本分开 |
| 裁定五 | F:1394；R:589—608 | 五个写分支即时判定、GET只读、详情不触发的分工未改 |
| 裁定六/七 | F:1394—1395；R:215—234/545—581/716—717/868 | 三出口及恢复共用重算；保留账号完成位重置；状态显示分开 |

本席补跑的内存证据：

```text
SCHEMA_TABLES 22
CANDIDATE_NULL_REJECTED 3/3
S01_POST_PROBE {"origin":"manual","artistStatus":"confirmed","originReads":0,"evidenceReads":0,"evidence":[]}
B1_TWO_KEYS [{"platform":"p","uid":"u","members":[2,3]},{"platform":"p","uid":"v","members":[5,6]}]
S03_TARGET_OCCUPIED originalArtist=2
S03_TARGET_THIRD conflicts_for_u=1
S03_UNBIND conflicts_for_u=0 repeat_read=0
```

schema 使用 R:459—516 的完整 SQL，加现行 002—004 原文件；B1/S03 用 R:266 的 effective/dup CTE 与仓储分组契约实例化查询，在内存执行；没有把模型查询说成已施工代码。S03 到第二画师的 UNIQUE 失败由 assert.throws 核实，原归属保持2；第三画师仍一组；解绑后连续两次读为0。最终 detectConflicts 输出仍为 artists/evidence；R:719 的 members 应在仓储契约层核验，不能误改最终输出契约。

### 除四项外是否存在意外改动

| 检查 | 结果与界限 |
|---|---|
| C/F | 完整字节哈希与 SR2 在案值相等，可确认三对象中的这两份未改 |
| R 增量 | SR2 绑定旧值107594 B / 857行；本轮116094 B / 887行，+8500 B / +30行 |
| 前段回归 | SR2 保留的 R:324 四字段、R:346 显式路径、R:371 允许命中、R:266 分组契约、R:293 的 UNIQUE 边界在现行对应段落仍在 |
| 行号漂移 | SR2 的 G2/G3/G4 位于751/752/753，当前761/762/763；旧G0的 dst 在762，当前786；旧校验774，当前800；旧S14 838→868，末行857→887。与四项扩写所在区段相容 |
| 旧正文可得性 | B03 当前文件元数据未发现107594 B文件；`git log --format='%h %s' -- artifacts/B03/remediation-plan-r3.md` 无输出；该路径 git status 为 `??` |
| 独立结论 | 当前全文未见四项以外的新实质回退；**“除此之外任一字节绝无变化”的排他证明局部 BLOCKED**，缺旧全文或可信全量diff，不能用抽样或行号漂移顶替 |

该证据上限不阻碍审核当前完整候选，不是另加必须恢复旧产物的施工要求；本轮 FAIL 直接来自当前候选的可核缺陷。

## 需求符合性抽查表

派单“必含”实际列13条，本席全部核查，并加seq56，共14条。判据直接读取原件，F/T仅作落点索引。GM_F01.json为单行JSON，表中 list 为0基下标。均未将既有 status“未实现”改写为“已实现”。

| seq / 原件定位 | F位置 | 当前整改落点及独立结论 |
|---|---:|---|
| 56 / G-CAND-61，G:381/384 | 46—51 | R:428—432 三子项；(1)(3)成立，(2)不存在GET导致 FAIL，见R3-02。判据是否定型原文，不将本席旧建议升级为产品规则。 |
| 58 / G-CAND-63，G:393/396 | 53—58 | R:266/267/587/593—608/719—720 保留只读输出、关联画师及证据、反例、快照不变、解绑不复活；裁定四允许存量正例。F13实际展示仍由B08验，未冒称已通。方案符合。 |
| 537 / GM-001，GM:1 list[0] | 851—856 | R:241/243 删除重复解析器，断言真实写路径人工优先、auto_skipped_manual 留痕；R:300/721 改判仍有记录。方案符合。 |
| 538 / GM-002，GM:1 list[1] | 858—863 | R:324 由服务端指定 manual；自动命中人工不改绑定；S01 getter探针验证请求origin/evidence未读。方案符合。 |
| 539 / GM-003，GM:1 list[2] | 865—870 | R:175、253、255 的证据编解码、私有策略、强弱分流有落点；强弱枚举是已登记选择，不冒称原文枚举。方案符合。 |
| 542 / GM-009，GM:1 list[5] | 886—891 | R:227/231/573/654/716 同一重算、保留画师、移除scope；不引入原图写操作，现binding.test.js:110的文件保护断言须保留。展示归属及M4接缝不由scope替代。方案符合。 |
| 543 / GM-010，GM:1 list[6] | 893—898 | R:199/201/715 afterBind单点，自动绑定到已确认画师仍入范围；勾选独立。F:1385 已登记B04执行证据，scope行不冒充真实抓取。方案符合。 |
| 547 / GM-073，GM:1 list[10] | 921—926 | R:215—234/579 与R:715—717：普通出口剩余>0不自动确认，人工确认及裁定七恢复才确认；状态/scope均可观察。方案符合。 |
| 548 / GM-074，GM:1 list[11] | 928—933 | R:493—504 的候选三键非空、部分唯一；R:652/669 确认事务覆盖写绑定/候选/事件；弱证据候选不等于账号自动合并。方案符合。 |
| 549 / GM-075，GM:1 list[12] | 935—940 | R:426/653 默认否认不建档，显式选择才独立建档；归本次新ID且不写原画师。不是第三个绑定到已有画师的人工入口。方案符合。 |
| 551 / GM-130，GM:1 list[14] | 949—954 | R:477—490 代理id+三元组UNIQUE允许同画师同平台不同UID并存；F明示主键形态不是通过条件。统一抓取的执行证据仍按跨批登记。方案符合。 |
| 554 / GM-168，GM:1 list[17] | 970—975 | R:201/227/579 保持确认前不放开抓取；现binding.test.js:192明写识别流程移交M5，C:579/583保留后续出口。未把状态用例当完整识别流程已验。方案符合。 |
| 557 / GM-236，GM:1 list[20] | 991—996 | R:286/312/655—656：requestArchive仅pending_archive，人工确认才archived，前者仍有效；R:290/705承接account包装。方案符合。 |
| 561 / GM-240，GM:1 list[24] | 1019—1024 | R:228/576/581/657/716—717 保留账号first_full_done清零与全量补扫登记、裁定七重算，不重置名称/DPY/下载状态。B04/B05/B06执行证据仍按F登记验。方案符合。 |

## 结构三测

只计已有代码中同一事实必须同步改写的位置，不因新增文件/新增断言/正常分层三件套增加“重复事实”计数。

| 固定变更 | 当前基线风险位置 | 按方案收口后需改的已有位置 | 判定 |
|---|---|---|---|
| (i) 改“绑定只允许两个人工入口” | identity/routes.js:2—3/48/61、binding.js:68入口注释、routes.test.js:28—43、schema-negative.test.js:65端点耦合 | `identity/routes.js` 负责产品入口；`routes.test.js` 负责该事实专属验收。R:104明确删领域入口清单，R:432/436明确schema-negative无路径身份。两个UI文件未建，不计当前已有位置。 | 产品单点+专属验收1处，共2；未发现第三份入口实现。R3-02应换回已有列表能力，不能恢复绑定端点耦合。 |
| (ii) 改“同platform+uid冲突判定” | conflicts.js原分桶与阈值、仓储全行读取、conflicts.test.js | `identity/repository.js` 一处拥有有效集、键、阈值及分组边界；`conflicts.test.js` 行为验收。EFFECTIVE_ACCOUNT同时供countEffectiveAccounts/listConflictRows复用。conflicts.js仅映射组内成员。 | 2处；没有第二份判定或分组实现。此结论限保持现有输出契约的判定变更；若改变响应字段本身，须另算契约修改，不能无限宣称任意改键都只动一处。 |
| (iii) 给account加普通列 | 当前001/005/006散列，repository.js:116/125/132/139四读投影 | 未发布基线 `001_identity.sql` 一处列定义；`identity/repository.js` 一处ACCOUNT_FIELDS/toAccount及同文件写访问；正常往返验收。新增普通列不要求binding/routes重列全字段。 | 正常schema/repository/测试三件套不计重复事实。四条查询不再各维护列清单，修改空间成立。 |

不能用R:1.2自行设置的文件计数阈值替代用户本轮口径。以上按“同一事实的同步维护”判断，没有因正常层次或新增测试否决设计。

## 问题清单

| 编号 / 严重度 | 位置 | 可复核证据 | 违反判据 | 必须整改的最小范围 |
|---|---|---|---|---|
| **R3-01 / 阻断**（R2-02完整性残余） | R:793—805、808—812 | E-G0-FLOW：copy-wal-fail，copyErrors=1，terminated=False，originalsPresent=False，backupWalPresent=False。默认ErrorAction=Continue；只对node的LASTEXITCODE判断不能覆盖Copy-Item错误。 | 1；方案承诺的完整一致备份与恢复不成立 | 在现有G0流程内使本轮应备份部件的任一复制/取证失败终止，只有本轮完整副本及其校验成功才可删；恢复依同一实际部件清单。无需新建备份包装层，不需重新设计事务或产品模块。 |
| **R3-02 / 阻断**（R2-03替代观察面） | R:29/430/702/728；src/server/identity/routes.js:39—101；src/server/main.js:14—21 | E-SEQ56：GET /api/artists=404；REGISTERED_GET_ROUTES仅identity/conflicts；listArtistPanel已有画师，PATCH改名/待归档200。 | 1、4；G:384/F:49要求保留能力，不能虚构已有端点 | 将列表验收落回已存在的列表读模型/能力，保留已有身份管理行为断言，删除“已有GET /api/artists”的错误事实。不得为满足这条否定型测试新增端点。 |
| **FR-N01 / 非阻断** | R:14—34的P表落点行号 | 下文13项复核9处错位；正文正确落点仍能直接定位 | 导航记录瑕疵；单独不足以违反五项 | 随合法后续候选修订校正导航引用；不要求仅为此再改产品或恢复旧证据。 |

两项阻断均是当前可核路径或不存在对象，不是为假设未来扩展增加防御。本席只给整改边界，未执行整改。

## 裁定四—七表

| 裁定 | 权威登记 | 当前落点 | 独立结论 |
|---|---|---|---|
| 四：冲突来源包括本地存量/导入灌入 | F notes[16]，1394 | R:263/448/613；B1/S03内存存量形态 | 来源未被收窄为产品写入；真实同名不同UID与同UID合成夹具分开；不新增导入产品入口。符合。 |
| 五：绑定/改判/解绑/归档完成时即时判定，不在打开详情时检测 | F notes[16]，1394 | R:593—597五分支；R:599跳过；R:605—608读投影 | 新建判定虽在afterBind前，但同事务且只取account有效集，响应仍在完成后返回。requestArchive/恢复的边界有明确S13，不擅自扩张；listArtistPanel不导入检测。符合。 |
| 六：归零保留画师回待识别，三出口同规则，待识别/账号待确认分开 | F notes[16]，1394 | R:215—234/545—579/716 | unbind/reassign/archive共用rebalance；归零移scope；artist/account值域与标签分开；`DELETE FROM artist\b\|deleteArtist`在src为0命中。符合。 |
| 七：恢复按有效账号数重算，有有效账号回confirmed并入集合，保留账号补扫重置 | F notes[17]，1395 | R:228/576/581/657/717/868 | 同一rebalance的restored参数，非另写策略；setAccountFirstFullDone保留；不重置名称/DPY/下载。符合。 |

裁定七优先解释561与547的衔接。没有重问Locked条目，也没有将“恢复后有效数仍为0”的描述人为变成正常restore调用必须构造的新场景。

## §9.3 / G组实测与中间态推演

### §9.3真实静态输出

原样执行R:743—746，未改测试：

```text
NODE_VERSION=v24.21.0
SEQ_COUNT=32
SEQ_SET=11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 56 561 562 563 564 58 67 72
TEST_COUNT=50
FILES_SRC=25
FILES_TESTS=12
```

PowerShell Sort-Object按字符串排序，故56/58的位置不同于R:736的数字展示顺序；规范化为集合后全等。该工具只检查命名，不证明断言内容有效；R:751已明确此限。R:749要求整改后留原输出与差集，不能仅凭计数不减声称本批功能已验。

### 本轮G组执行边界与真实装载输出

原样G1—G4业务测试会调用mkdtemp/writeFile（如tests/integration/identity/_fixture.js:10、binding.test.js:112—115、server/db.test.js:35、http.test.js:69—73、unit/server/config.test.js:30—33）。为严格遵守本轮唯一写入边界，**未执行这些会创建临时文件的完整业务命令**；未执行npm test或会写dist的build。SR2/FR6里的8/8、41/41、5/5只作已有报告记录，不冒充本轮新实测。

本轮实际给R:760—763的每份显式文件列表加：
`node --test --test-name-pattern=^__r3_readonly_discovery_only__$ <该组文件列表>`
使所有业务用例都不匹配，只核模块装载；未触发fixture、服务或临时文件创建。输出的pass是Node的文件装载项，不是业务断言通过：

| 组 | 本轮装载输出 | exit | 能证明什么 |
|---|---|---:|---|
| G1 | tests2 / pass2 / fail0 | 0 | 两已有测试文件能装载 |
| G2 | tests3 / pass3 / fail0 | 0 | 三已有测试文件能装载，无目录MODULE_NOT_FOUND |
| G3 | tests7 / pass7 / fail0 | 0 | 七已有测试文件能装载 |
| G4 | tests2 / pass2 / fail0 | 0 | 两已有文件能装载；两个缺文件仍被CLI忽略，不能当承接测试通过 |

R:771的真正前置检查另已原样实跑，输出throw，因此按方案操作时当前G4应停下，不能把上述“装载2项”记为G4 PASS。

### G0—G5推演

| 组 | 中间态是否会红 / 独立判断 |
|---|---|
| G0 | 无测试组出口，但备份失败本应红；E-G0-FLOW证明当前WAL复制失败仍可继续删，R3-01阻断。停写文字已写，未在真实库验证。 |
| G1 | 001/005/006与db四处版本断言同批；schema-negative旧列表核验只调已有读模型，没有读被删scope列。按所列命令未见必红依赖；repository.test的旧列断言明确不在本组。此为推演，不是未来版本实跑。 |
| G2 | 事务原语/仓储/证据编码/config/http同批；db版本helper已在G1处理。所列server/config测试不依赖尚未改写的identity返回包装，未见必红。 |
| G3 | R03旧测试、R08状态预期、R11返回包装/冲突夹具、bindingSnapshot迁移及R17检索同组；路由注册与缺字段错误码到G4才改，旧routes测试此时仍可成立。未见新必红顺序缺口。 |
| G4 | 依赖G2的transaction；名称域五动作在R13b收口，新增transaction/import-graph必须先落盘。前置检查现在真实会红，属正确拦截；落盘后需完整跑并逐文件取证。 |
| G5 | **按当前R18文字新增GET /api/artists验收，必红404**，见R3-02；不能靠新建端点或跳过断言修绿。其余web删除与定向断言改写同组，未见新的装载依赖。 |

§10.2三支只读校验器本轮亲跑：

```text
node tools/verify-batch-plan.mjs        -> PASS V1–V7; exit=0
node tools/verify-schedule.mjs          -> PASS SCHEDULE（55 项 / 1120 条）; exit=0
node tools/verify-batch-table.mjs B03   -> PASS BATCH-TABLE B03; exit=0
统计：未实现 196
```

校验器不读取产品行为，不替代业务测试、构建或恢复证据。

## 对一审r6 PASS的逐条复核

| FR6结论/位置 | 二审独立复核 |
|---|---|
| FR6:12—14 三对象一致 | 同意，重算字节/全哈希一致。 |
| FR6:24—28 五项均成立 | 不同意第1/4项；R3-01及R3-02有当前位置和输出。第2/3/5项在方案层可保留。 |
| FR6:34 R2-01已收口 | 同意；本席用现行名称函数进程内包事务独立复跑，非照抄14项ALL_PASS。 |
| FR6:35 R2-02已收口 | 同意目标基名与非零Node退出判断已修；**不同意G0整体收口**。一审列uv=4/uv=3正反例未覆盖复制错误，不能证明三件备份成功后才删。 |
| FR6:36 R2-03已收口 | 同意删除运行时封面动作、(1)(3)0命中；**不同意“已有GET /api/artists”**。一审没有给出该端点存在性实测，当前真实handler为404。 |
| FR6:37 R2-N09已收口 | 同意实质约束。验收正文非全字面一致，只有旧行号适配；代码句完全一致。本席原样guard真实throw。 |
| FR6:41—61 内存事务复现 | 设计方向成立；本席另有对照与五函数证据。两者都是方案模型，不是整改实现已落盘。 |
| FR6:67—81/123 行号错位非阻断 | 同意导航瑕疵不单独阻断；见下文对记录层边界的限定。 |
| FR6:87—97 回归11项 | 本席独立核13组，S01/N10、S03、S04、S07—S11、B1/B2及裁定四—七未改坏；不因此忽略新替代端点事实错误。 |
| FR6:102—106 32seq/50用例 | 同意，原样重算相同；不是语义覆盖证明。 |
| FR6:113 G4当前5/5 | 与已有报告所记现象相容；本轮未运行会写临时库的业务命令。只读装载探针也实证缺两目标仍exit0，guard另实证拦截。 |
| FR6:124 无排他全文diff | 同意证据上限；当前候选仍须全文实质审核。 |
| FR6:125 现场G0/完整测试留施工层 | 同意，不把未执行事项写成已验证；但方案本身已发现的可达失效路径应先修。 |
| FR6:129—132 总PASS | **不同意。** R2-01/N09可保留关闭；R2-02完整性及R2-03已有能力事实仍未闭合。 |

另：FR6:36将全文“删除封面”列为5处，实际还含R:29的P16记录，共6处；六处均为删除/历史说明，不产生新的运行时违规，此计数遗漏不阻断。

## FR-N01判定

本席重新读取以下13个被引用行：

| P引用 | 实际内容/正确范围 | 定性 |
|---|---|---|
| P01→410 | R17验收口径；入口内容在424—427 | 错位 |
| P01→417 | R18标题 | 节级可接受 |
| P02→152 | R03测试影响；R04改向在161—163 | 错位 |
| P03→599 | 不触发清单；真假样本在610—614 | 错位 |
| P03→430 | seq56子项(2)；夹具在446—450 | 错位 |
| P05→63 | §1.2.1标题 | 准确 |
| P06→736 | seq基线；G表在757—764 | 错位 |
| P09→320 | 空行；读取次数在326 | 错位 |
| P10→326 | R13a测试影响；R13b在336—346 | 错位 |
| P11→289 | 返回形状符号清单；事件改名在300 | 错位 |
| P14→222 | afterBind restored分支 | 准确 |
| P16→421 | R18落点行 | 准确 |
| P21→817 | G组输出围栏；§11.3在882—887 | 错位 |

结果同为9错位、3准确、1节级可接受。**错误行号本身属于导航/记录瑕疵，不改变正文中的规则、算法、断言或已发生的事实，因此不单独阻断施工。** R:430中不存在GET的错误则是正文事实错误，不能借FR-N01归为纯记录。

FR6把校正此表笼统称为“纯记录层改动”，须限定：AGENTS.md §5明列的免重审记录范围并未直接列入本方案P表。不能由本报告擅自扩大免重审文件范围；若改动当前哈希锁定候选，仍须更新对象绑定，按项目适用流程处理。这个程序限定不把9处导航错位升级为产品阻断，也不要求为其单独整改一轮。

## 结论：能否直接施工

**不能。DECISION: FAIL。ISSUES：R3-01、R3-02为阻断；FR-N01非阻断。**

REQUIRED_CHANGES：在现有G0中补齐复制/取证失败即停与完整副本成功才删的条件；将seq56列表保留验收改用当前已有能力，移除虚构GET端点事实。修订后按既定一审PASS→候选一致→二审复核，不执行代码整改来绕过方案缺口。

本轮已关闭的R2-01与R2-N09无需扩大改法。后续施工交付仍须落实R:669/714的直接领域故障回滚、R:771的双文件存在性前置、R:774—775逐文件装载及m01-tree取证、§9.3覆盖差集与真实测试/构建/校验输出、G0现场备份证据。它们是方案中既定的交付条件，本轮没有授予施工PASS或宣布整批功能完成。

EVIDENCE：三对象哈希重算、当前方案全文、原件14条、名称域内存故障探针、路径求值、G0纯内存流程反例、真实HTTP handler内存调用、N09原样存在检查、只读模块装载、32seq/50用例静态统计及三支校验器。

NOTES：未取得旧107594 B全文，不能证明本轮四项之外绝无任何字节变化；未执行真实库G0、完整业务测试与构建。上述边界已分别标注，不用一审自述替代独立核查。

本报告按UTF-8无BOM新建。全文实际字节数与SHA256在落盘后重算，置于本次交付消息末尾，避免在被哈希正文内嵌入自身最终哈希。

