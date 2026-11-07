# B03 整改方案二审 r4

审核日期：2026-11-05。身份：Codex 独立只读二审第 4 轮。**DECISION: PASS（方案）。当前三对象可以作为本轮整改的施工依据。**

本轮按指定上一轮报告接续核查，不采信一审结论替代独立验证；未取得旧会话的可信 session_id，不声称技术上 resume 了旧会话。未创建子代理、未调度执行席、未改代码或任何已有文件、未安装依赖、未启动应用、未访问 `.data/`、未读旧工程或禁止的 tag。唯一文件写入为本报告。按 stop-that-shit 的 review 指导执行，不声称存在 Hook 强制拦截。

位置缩写：R＝`artifacts/B03/remediation-plan-r3.md`；C＝`artifacts/B03/construction-plan.md`；F＝`artifacts/B03/fill.json`；SR3＝`artifacts/B03/remediation-plan-second-review-r3.md`；FR7＝`artifacts/B03/remediation-plan-first-review-r7.md`。G、GM 分别指 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`、同目录 `GM_F01.json`；GM 单行 JSON 以 `:1 / 零基数组下标` 定位。行号均针对当前字节重算。

## 三对象哈希

先执行 `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8`，再以 UTF-8 读取；使用 Get-Item、Get-FileHash -Algorithm SHA256 与 Get-Content 逐项重算。

| 对象 | 字节数 B | SHA256 | 行数 | 与派单 |
|---|---:|---|---:|---|
| R | 121540 | 12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C | 944 | 一致 |
| C | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 763 | 一致 |
| F | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 1397 | 一致 |

未触发对象不符 BLOCKED。FR7 实测 SHA256 为 `19B767E162F6773EE743FC981632BA3404F30661EECEE37FDF0697FE4E1BC7B8`，报告绑定同一候选。SR3 实测 35313 B / `0957B874842759DCB2B9FDBEE46B9F6A1DF16F1782FED188F1299FDC695E4C74`，与派单一致。

## 总裁定

**DECISION: PASS。ISSUES: none（本轮未发现阻断）。REQUIRED_CHANGES: none（方案无需再整改）。**

R3-01 已独立关闭：重放当前原代码块时，copy-wal-fail 会在复制 WAL 处终止，三件原件全保留，删除调用为 0；正常路径能完成三件删除，并能按原清单恢复。R3-02 已独立关闭：全文不存在虚构的 GET 列表端点，替代能力由当前真实读模型和注册路由提供。FR-N01 抽取的 8 行均指向相应正文。

EVIDENCE：本轮原代码块内存控制流复放、真实 SQLite 内存库执行、当前源码和原件核读、§9.3 静态统计、三支校验器。PASS 的对象是整改方案，不是尚未落盘的整改代码，也不是 B03 全批功能验收。

NOTES：未取得 SR3 所绑定的 116094 B 旧方案全文，无法提供该旧版本与当前 R 的完整字节差分；当前 944 行已通读并回归。此证据上限不妨碍判断当前完整候选是否可施工，不将它虚构成新增产品缺陷。

## 五项逐条表态

五项并列；以下均为方案层判断，施工交付还须取得相应运行证据。

| # | 判据原文 | 表态及依据 |
|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | **PASS（方案）**。R:121—453 的 R01—R19 对应原缺陷，R:707—751 给出承接断言和差集验收；本轮 §9.3 得 32 seq / 50 用例，基线缺集、增集均空。G0 失败前置和 seq 56 已闭合。本项不宣称 F 中 196 条“未实现”已经实现。 |
| 2 | 模块化：依赖单向 web → api → routes → 领域 → repository → db；职责分层；领域可脱离 UI 测试。 | **PASS（方案）**。C:203—205 给出完整依赖链；R:312/324 将分派和字段语义收回领域，R:336—346 消除 binding/names 循环，R:659—665 分列五个名称动作内部事务。内存探针可直接调用领域和真实仓储。web 完整接入及新增 import 图测试仍须施工验收。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **PASS（方案）**。R:125—129/457—525 将身份结构收回 001、只删 005/006；冲突不落第二份状态；投影、重算、事务、检索均各有权威点。G0 修法留在既有流程，无新增备份脚本文件或包装模块。审查探针仅存在于进程内，不是产品旁路。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | **PASS（方案）**。R:430/702/728 使用真实已有能力，不为 seq 56 新增端点；R:324/339 收口校验，R:355—398 删除无消费者公开面并收窄回退。G0 处理的是本轮复现的复制/哈希/校验失败。R19 合成冲突有 F:1394 裁定四授权，不冒充真实样本或产品导入入口。 |
| 5 | 必须留下良好的修改空间：小改动不牵涉太多更改；同一事实不得在多处重复表示。修改半径只计「已有代码中同一事实需同步修改的位置」，新增文件/新增测试/正常分层三件套不计。 | **PASS（方案）**。结构三测见下：人工入口为注册表及专属验收两处；冲突条件与分组边界归 repository，conflicts 只整形；普通账号列由基线与唯一投影承接。G0 文件名仅由 `$parts` 定义，成功件 `$backedUp` 引用同一条目，删除与恢复不再重列文件名。未把正常分层误判为重复业务事实。 |

## R3-01 / R3-02 / FR-N01 独立验收

### R3-01：G0 删除前置与单清单

| 检查点 | 本轮独立依据 | 结果 |
|---|---|---|
| 复制失败确实终止 | R:785 设置 Stop，R:797 Copy-Item 显式 ErrorAction Stop；本轮 WAL 复制桩发出非终止 Write-Error，由这段流程转换成终止错误 | 终止；三件原件保留；未进入删除 |
| 逐件比对而非只检查主库 | R:796/798 检查源、副本存在；R:799—801 对每件源/目标分别取 SHA256 并比对；R:802 取字节数，之后才追加成功件 | 正常三件取哈希 6 次；WAL 哈希不一致时删除调用 0 |
| 成功清单闭合 | R:789—794 唯一来源映射 `$parts` 与初始空 `$backedUp`；R:803 仅在本件复制及取证成功后追加；R:806 要求成功数齐全 | 不会以失败前已有副本或部分成功冒充本轮完整成功 |
| 副本一致性失败停止 | R:808 检查 integrity_check 与 uv=4，R:810 检查 LASTEXITCODE | 非零校验后 0 次删除；原件三件仍在 |
| 删除/恢复同源 | R:812 按 `$backedUp` 删除；R:819 原循环按同一集合 to→from 恢复 | 正常删除 3 件，随后同清单恢复 3 件 |
| “单清单三用”的准确含义 | 复制遍历 `$parts` 并形成经校验成功的 `$backedUp`；删除和恢复消费 `$backedUp`。这里有一份文件名映射及一份运行中成功子集，没有三套分别维护的路径表 | 成立；不把 `$backedUp` 误说成复制前已经齐全的清单 |
| 未增加包装层或脚本文件 | 修订在 R:778—870；R:902 的新增产品/测试文件清单无备份包装器；当前文件集与 m01-tree 的 41 项完全一致 | 成立；R:824—859 是文档内验收示例，不是新产品脚本 |
| 正常路径仍可完成 | 下方 E-G0-FLOW mode=ok、恢复复放，以及原 Node 校验正文的 nul 参数内存探针 | 可达正常删除与恢复，未因加严变成永不删除 |

E-G0-FLOW 本轮复放方法：读取 R:785—812 原代码块，仅将源/目标根换为虚拟 `X:/g0-memory`；在 PowerShell 子作用域替换 Test-Path / Copy-Item / Get-FileHash / Get-Item / Remove-Item / node，所有“文件”是内存字典。SHA256 用 .NET 对字典中的字节计算。copy-wal-fail 桩使用 Write-Error；删除桩实际计数。没有创建 TEMP 文件、没有访问真实源库。恢复另以 dot-source 保留正文的 `$backedUp`，执行 R:819 提取的原反向循环。

原输出摘录：

```text
X:/g0-memory/backup/r275.db 28 3D35E86F441A56E27D651A058DA77E24EFE71FCC23892F2DE093F07DFB1B7FB4
X:/g0-memory/backup/r275.db-wal 32 43E176784DD4CBE8AF21DB1569B58C33D7631E8C5E316BF4E5EB0A64482B40ED
X:/g0-memory/backup/r275.db-shm 32 16B5A11C7789117FCF104F61E8A480B29893624FE0DAE433C85934470A48C1B8
E-G0-FLOW mode=ok terminated=False copyErrors=0 originalsPresent=False originalsLeft=0 deleteCalls=3 nodeCalls=1 hashCalls=6 backupWalPresent=True
E-G0-FLOW mode=check-fail terminated=True copyErrors=0 originalsPresent=True originalsLeft=3 deleteCalls=0 nodeCalls=1 hashCalls=6 backupWalPresent=True
THROW=G0 副本一致性校验未通过，禁止删除原件
E-G0-FLOW mode=copy-wal-fail terminated=True copyErrors=1 originalsPresent=True originalsLeft=3 deleteCalls=0 nodeCalls=0 hashCalls=2 backupWalPresent=False
THROW=injected copy-wal-fail
E-G0-FLOW mode=hash-wal-fail terminated=True copyErrors=0 originalsPresent=True originalsLeft=3 deleteCalls=0 nodeCalls=0 hashCalls=4 backupWalPresent=True
THROW=G0 副本哈希不一致：X:/g0-memory/backup/r275.db-wal，禁止删除原件
E-G0-FLOW mode=missing-shm terminated=True copyErrors=0 originalsPresent=False originalsLeft=2 deleteCalls=0 nodeCalls=0 hashCalls=4 backupWalPresent=True
THROW=G0 源部件缺失：X:/g0-memory/r275.db-shm，禁止删除原件
E-G0-RESTORE backedUp=3 deleteCalls=3 restored=3 sameList=True
```

missing-shm 的 originalsPresent=False 表示注入前就只有两件，不是流程删掉了一件；deleteCalls=0、originalsLeft=2 证明现存原件全部保留。

另从 R:808 原样提取 Node 校验正文，以 VM 注入真实 SQLite `:memory:` 库，分别设置 user_version=4/3；argv 目标使用 `nul`，构造器只映射到内存库并核对 readOnly 参数，未打开磁盘上的 nul 或任何库文件。用于独立确认该正文的零/非零退出条件，不冒称文件备份实测：

```text
E-G0-CHECK target=nul(memory) uv=4 exit=0 output=G0_CHECK_OK ok 4
E-G0-CHECK target=nul(memory) uv=3 exit=1 output=G0_CHECK_FAIL ok 3
```

结论：**R3-01 关闭（方案）**。真实文件复制、SQLite WAL 一致性与现场恢复证据留到已授权施工 G0；本轮不以桩测试替代它们。

### R3-02：seq 56 使用真实已有能力

本轮命令 `rg -n -F 'GET /api/artists' artifacts/B03/remediation-plan-r3.md` 无输出；计数为 0。`/api/artists` 仅 R:425 一处，是 POST 根路径的负向断言。

自行打开源码确认：

- `src/server/artist-panel/query.js:5—37` 导出 listArtistPanel(repo, {q})，返回 `{artists, counts}`；画师行包含 name/status/accounts（:17/18/22）。
- `src/server/identity/routes.js:75—76` 注册 PATCH `/api/accounts/:id`，:80—87 承接改名及待归档等动作；:97—99 注册 GET `/api/identity/conflicts`。
- R:430/702/728 明写无画师列表 HTTP 端点、不为本项新增；R:432/436 把端点存在性交给 routes.test，schema-negative 不再维护路径事实。R:902 无新增路由模块。

本轮直接导入真实 migrate/repository/routes/query，在 `new DatabaseSync(':memory:')` 上创建本地画师及账号，调用注册 handler 改名、转 pending_archive，再读面板及冲突；未开监听、未写测试文件：

```text
E-SEQ56 REGISTERED_ROUTES=POST /api/artists/:id/selection | POST /api/binding-candidates/:id/confirm | POST /api/binding-candidates/:id/deny | POST /api/accounts | PATCH /api/accounts/:id | DELETE /api/accounts/:id | GET /api/identity/conflicts
E-SEQ56 LIST={"artists":[{"artistId":1,"name":"after","status":"confirmed","selected":false,"formerNames":["r4-local","before"],"platformNames":["after"],"accounts":[{"id":1,"platform":"p","accountUid":"uid-r4","displayName":"after","status":"pending_archive"}],"pendingArchive":true}],"counts":{"total":1,"shown":1}}
E-SEQ56 PATCH_READBACK={"id":1,"artist_id":1,"platform":"p","account_uid":"uid-r4","display_name":"after","status":"pending_archive","binding_origin":"manual","first_full_done":0,"bindingEvidence":[]}
E-SEQ56 CONFLICTS={"conflicts":[]}
```

这是当前能力及 handler 的实测，不把它写成 HTTP 2xx 网络测试。R:430 所要求的 2xx 与读回生效须由施工后的 routes.test 执行。**R3-02 关闭（方案）**；不新增任何端点来满足这条否定型规则。

### FR-N01：P 表 21 行中抽 8 行打开正文

抽 P02/P06/P09/P10/P13/P18/P20/P21，按表内 Lxxxx 转为真实行号读取，8/8 可定位。

| P 行 | 表内锚点 | 实际正文 | 判定 |
|---|---|---|---|
| P02，R:15 | L0163 | 撤销冲突表及四个拟增成员/函数 | 命中 |
| P06，R:19 | L0755 | §10.1 分组提交顺序，随后为 G0—G5 表 | 命中节级入口 |
| P09，R:22 | L0326 | PATCH 成功 getAccount 恰 2 次、404 为 1 次 | 命中 |
| P10，R:23 | L0336 | errors.js / account-guard.js 落点 | 命中 |
| P13，R:26 | L0119 | Q04/Q12/Q02 的修正映射 | 命中 |
| P18，R:31 | L0162 | 无 schema 变更、不建冲突表及 resolved | 命中 |
| P20，R:33 | L0688 | seq 66 不在本轮整改范围，仍属 B03 后续施工 | 命中 |
| P21，R:34 | L0939/L0941 | §11.3 及 construction-plan 行文同步条目 | 节级可定位；不把这一锚点当作新建冲突表授权 |

**FR-N01 本轮抽查通过。** 这支持导航可用；不冒称本轮重做了一审 21/21 的逐项操作。

## 全文回归

已通读 R 全部 944 行，核读 C 的架构、接口、里程碑、选择和交付边界，解析 F 的 196 行与 18 条 notes。F 状态集合仍只有“未实现”。当前 m01-tree 中 41 个文件逐件重算字节数/SHA256 全等，覆盖 37 个 src/tests 文件和 4 个根配置：

```text
M01_TREE_CURRENT count=41 mismatches=[]
F_ROWS 196 NOTES 18 STATUS ['未实现']
```

下表超过要求的 10 项，结论均指当前方案保留了正确改法，不冒称代码已施工。

| 回归项 | 当前行号/独立依据 | 结果 |
|---|---|---|
| S01 / N10 | R:324—327/723 四字段白名单；当前 routes.js:64—69。getter 探针见下 | 保留服务端 manual；请求 origin/evidence 不读取、不透传 |
| S03 | R:293/450/600/720/729。计划 schema 内存探针验证占有目标 UNIQUE 拒绝、第三画师仍冲突、解绑不复活 | 未恢复“改判自动消解”或自动合并 |
| S04 | R:760—763 四组都是显式文件路径，非目录参数；实读相关测试的导入和夹具 | 保留修正；完整业务运行仍是施工出口 |
| S07 | R:346 六个路径逐一列出，无 PowerShell 不支持的花括号展开 | 命令语法未退回；两个新模块未建，不能宣称当前 import 图已通过 |
| S08 | R:178/231/676 的 JSON 职责豁免与 artist 单表删除正则；当前 `rg -n 'DELETE FROM artist\b|deleteArtist' src` 无输出、exit=1 | 不误删 config/http JSON，不误判 artist_selection 的 DELETE |
| S09 | R:371；当前 conflicts.test.js:4/40/44/59/61 | 快照助手迁入夹具后允许导入和四次合法调用，未错误要求全局 0 命中 |
| S10 / N07 | R:150—156；本轮 first_full_done 实测仍 13 行/3 文件（待整改） | 不锁虚假的固定行数；施工验画师粒度归零、账号粒度保留 |
| S11 / N08 | R:3；rg --files src tests 与 m01-tree | src 25 + tests 12 =37；四个根配置不混入 src/tests 计数 |
| B1 | R:100/266—273/587/719；本轮两键 CTE 内存输出 | 分组边界归仓储，conflicts 不重新分桶；最终输出仍按现有 artists/evidence 形状 |
| B2 | R:104—106/424；C:171/173/579 | UI 文件本批未建，未假称两 UI 锚点已集成通过 |
| R2-01 五事务 | R:341/659—665/669/714；本轮五函数进程内整体事务包裹探针见下 | 五个直接领域动作的原子边界与故障观察面均保留 |
| R2-N09 | R:766—776；本轮原前置检查实际 throw | 缺任一承接文件即停止，不能拿 5/5 总数记 G4 PASS |
| R11c / P11 | R:300/303/699/721 | binding_reassigned 事件及既有 543 承接断言仍配对 |
| 裁定四 | F:1394；R:447—450/612—614 | 存量/导入形态获授权，真实样本与合成样本不混同 |
| 裁定五 | F:1394；R:589—608 | 五个写分支即时判定；GET 只读；详情/侧栏不调用检测 |
| 裁定六、七 | F:1394—1395；R:215—234/545—581/716—717/925 | 三出口与恢复共用重算；保留账号标记重置；两种状态与文案分开 |

本轮内存证据摘录（均 exit=0）：

```text
E-S01 {"origin":"manual","status":"confirmed","originReads":0,"evidenceReads":0,"evidence":[]}
E-SCHEMA TABLES=22 CANDIDATE_NULL_REJECTED=3/3
E-R2-01 PLAN_WRAPPED falsifyAlias namesRestored=True accountRestored=True events=0
E-R2-01 PLAN_WRAPPED restoreAlias namesRestored=True accountRestored=True events=0
E-R2-01 PLAN_WRAPPED renameArtist namesRestored=True accountRestored=True events=0
E-R2-01 PLAN_WRAPPED applyArtistNames namesRestored=True accountRestored=True events=0
E-R2-01 PLAN_WRAPPED renamePlatformAccount namesRestored=True accountRestored=True events=0
E-R2-01 NESTED_ROLLBACK=[1,3]
E-B1 GROUPS=[{"platform":"p","accountUid":"u","members":[1,2]},{"platform":"p","accountUid":"v","members":[3,4]}]
E-S03 occupiedRejected=True thirdArtistStillConflict=True unboundNotRevived=True
```

E-SCHEMA 使用 R:459—516 原 SQL 加现行 002—004。E-R2-01 从 R:622—638 提取唯一事务原语；对现行真实名称函数整个调用在进程内包事务，账号改名依 R:659 增加计划中的事件故障点。falsify/restore/账号改名注入事件 INSERT 失败，renameArtist 注入新名 INSERT 失败，applyArtistNames 注入第二个平台名 INSERT 失败；断言名称全行、账号、事件恢复。它是方案组合的运行验证，不是已修改实际 names.js 的证据；施工必须把事务落实到函数内部。嵌套测试验证内层失败可回滚而外层继续、外层失败回滚内层成功写入。

E-B1/S03 用 R:266 的 effective/dup CTE 及顺序折组契约在内存实例化；不把实例化的 SQL 模型说成现行 repository 已实现。账号已占有目标时 UNIQUE 拒绝、迁到第三画师仍冲突、删除该行连续读取不复活均用 assert 核实。

### 是否存在三项以外的意外改动

| 对象 | 可核事实 | 结论及上限 |
|---|---|---|
| C/F | 当前完整哈希与 SR3:16—17 完全相等 | 可以确认两份字节未改 |
| R | SR3:15 绑定 116094 B / 887 行；当前 121540 B / 944 行 | 增加 5446 B / 57 行；可见修订集中在 P 导航、seq 56 的三处替代说明及 G0 流程/验收扩写 |
| 关键前段 | R:100/104/266/293/324/341/346/371/669/714 与 SR3 的定位及引述逐项核对 | 未发现已关闭项的实质回退 |
| 增量排他性 | 三个对象均为未跟踪文件（本轮 git status 指定路径返回 ??）；本轮输入未提供旧 R 原字节 | 无法证明“三项以外任一字节绝无变化”；不以完整差分已完成的口吻报告 |
| 当前完整候选 | 全文重新审读、相关真实源码和原件核验、本轮独立探针 | 未发现三项之外新的阻断；按当前版本给 PASS |

## 需求符合性抽查

用户列出的必含集合实际为 13 条，本轮全部核查，并另加 seq 56，共 14 条。判据直接打开 02 原件取值，未仅对照 fill 的改写。G:381/384 为 G-CAND-61 记录/正文，G:393/396 为 G-CAND-63；GM 均为物理第 1 行数组项。

| seq / 原件位置 | 方案与验收落点 | 本轮判断 |
|---|---|---|
| 56 / G-CAND-61，G:381—384 / 数组[55] | F:46—51；R:428—436/702/728；E-SEQ56 | 否定型三子项有实际观察面，保留能力用现有读模型/端点，不新增列表端点。符合 |
| 58 / G-CAND-63，G:393—396 / 数组[57] | F:53—58/1394；R:266—274/587—608/719—720 | 同平台同稳定 ID 跨画师的有效组，含客观证据；不自动改身份；解绑后不复活。界面展示留 B08。符合 |
| 537 / GM-001，GM:1 / [0] | R:241—246/324/723 | 删除无产品消费的重复解析器，真实写分支仍人工优先；伪造 origin 不得降级人工身份。符合 |
| 538 / GM-002，GM:1 / [1] | R:199—201/227/241/715 | 自动命中人工只跳过留痕，不改已有人工归属；人工改判仍走唯一写入口。符合 |
| 539 / GM-003，GM:1 / [2] | R:175—178/253/324/447—448 | 未绑定强证据走自动路径；证据随账号存储并统一解码。强弱阈值是已登记选择，不伪装原件阈值。符合 |
| 542 / GM-009，GM:1 / [5] | R:211—234/573/596/716 | 解除后重算原画师、不删除画师、不触碰原图；归属展示侧仍按 F 既有移交。符合 |
| 543 / GM-010，GM:1 / [6] | R:199/227/574/649—654/715—716；F 对应 ev | 绑定后置与原画师维护收口，选择集独立于抓取集；调度侧 B04、展示侧 B05 不冒称已验。符合 |
| 547 / GM-073，GM:1 / [10] | R:215—234/545—553/579/715—716 | 待识别不入 scope，自动绑定不直接确认；零账号回待识别按后发裁定六。符合 |
| 548 / GM-074，GM:1 / [11] | R:493—504/652/719；现 binding.js:136—163 | 弱证据进候选，不未经人工确认写绑定；候选非空/部分唯一仍保留。符合 |
| 549 / GM-075，GM:1 / [12] | R:426/653/728；现 binding.js:166—183 | 否认后默认不建新画师，显式选择才独立建档；不新增向既有画师绑定的第三入口。符合 |
| 551 / GM-130，GM:1 / [14] | R:477—492；F 对应 ev | 唯一键含 artist/platform/account_uid，允许同画师同平台不同 UID；冲突按跨画师键分组，不以同名误报。符合 |
| 554 / GM-168，GM:1 / [17] | R:227—234/579/715 | 继续识别与人工确认相分离，自动绑定待识别不入 scope；恢复按裁定七处理既有账号归档状态。符合 |
| 557 / GM-236，GM:1 / [20] | R:312/541—553/599/655—656/722 | 待确认不等于归档；归档须确认，pending_archive 仍计有效绑定；显示与待识别分开。符合 |
| 561 / GM-240，GM:1 / [24]，F:1395 后发裁定七 | R:228/576/581/657/717/925 | 保留账号级 first_full_done 重置和补扫移交，不改名称/DPY/身份属性；归零恢复按有效账号数回 confirmed/scope。符合 |

以上是整改范围的方案符合性判断。F 的 DPY、下载、调度与 B08 展示移交登记继续有效；未通过本次抽查把后续施工项改成“已实现”或“不涉及”。

## 结构三测

计数采用用户指定口径：只计已有代码里同一事实需同步改写的位置；新增文件/新增断言及正常分层本身不作重复事实。分别核对当前缺陷落点和拟整改后的权威点，不把尚未落盘的结构说成现成代码。

| 小改动 | 当前真实重复落点 | 按 R 实施后的落点 | 结论 |
|---|---|---|---|
| 改人工入口集合 | routes.js:2—3/48/61；binding.js:68 入口清单注释；routes.test.js:28—43；schema-negative.test.js:65 | R:104 删除领域注释中的 UI 入口枚举，R:432/436 删除 schema-negative 的路径身份；产品注册只在 routes.js，专属断言在 routes.test.js | 两处已有文件需同步；UI 两文件未建（R:106），不计当前半径。不把删除合法入口当成现在的施工授权 |
| 改冲突判定键/有效参与条件 | conflicts.js:7—15 原 JS 分组；未来若仓储判定、领域再次分桶会形成双事实 | R:100/266—273 明确有效集、键、阈值、分组边界均在 repository；countEffectiveAccounts 复用 EFFECTIVE_ACCOUNT；conflicts 只映射 members，不重算键 | 产品1处＋专属验收1处。E-B1 两键独立返回支持分组契约。若修改输出契约则另评影响，不能假称任何接口变更都只改一处 |
| account 加一列普通 label | 当前 repository.js:116/125/132/139 四份列清单，证据解码还分散 | R:173—178/673—676 的 ACCOUNT_FIELDS/toAccount 单投影，加列落 001 与 repository，新增往返断言 | 这两个职责各一份，无多份投影；新增测试不计。此测量是普通存储/投影列，不外推成新增用户可写字段也无需改领域/路由 |

三测均 **PASS（方案）**。R:63—90 的初次整改文件总数与未来修改半径不是同一个量；R03/R08 等同时删除旧定义、旧访问和旧验收，不据总文件数直接认定重复业务实现。

## 问题清单

| 编号 | 本轮状态 | 可复核证据 | 必须整改 |
|---|---|---|---|
| R3-01 | 关闭 | R:785—812/819；E-G0-FLOW copy-wal-fail 终止、原件3/3、deleteCalls=0；ok 删除3/恢复3 | 无 |
| R3-02 | 关闭 | R:430/702/728；全文精确串 0 命中；query.js:5—37、routes.js:75—99；E-SEQ56 | 无 |
| FR-N01 | 本轮抽查通过 | P02/P06/P09/P10/P13/P18/P20/P21 的真实正文行号见前表 | 无 |
| 新增阻断 | none | 全文回归、14 条原件抽查、结构三测及独立实测未发现新阻断 | 无 |

旧 R2-01、R2-N09 的关闭继续有效；未重新打开已关闭项或扩大整改范围。旧版本不可完整差分为证据限制，不单独列成产品整改义务。

## 裁定四—七

| 裁定 / 权威位置 | 当前落实 | 边界复核 |
|---|---|---|
| 四，F:1394 notes[16] 第4条 | R:448/613 合成同 UID 存量形态，account 为事实源；无需产品导入入口 | 不能再因 writeBinding 不生成跨画师重复行就否定合法存量输入；也不能将真实同名不同 UID 样本伪造为冲突 |
| 五，F:1394 notes[16] 第5条 | R:593—597 五个写分支即时按本次键检测并随响应返回；R:607 详情/侧栏不调用 | GET 用同一派生只读呈现；S13 恢复未另列触发点，未扩成新裁定 |
| 六，F:1394 notes[16] 第6条 | R:215—234/559—578 三出口共用 rebalanceArtist，归零保留画师并移出 scope；R:545—553 状态与显示分开 | pending_archive 在账号维度仍有效；非恢复分支保留已有 pending 状态，不用“剩余>0”擅自确认自动识别画师 |
| 七，F:1395 notes[17] | R:228/576/581/657/717/925 恢复回 active、清账号完成位，再以 restored 参数走同一重算 | 名称/DPY/画师身份属性不改，抓取和下载的执行证据仍按原跨批登记取得；不要求本轮新增调度器 |

四项 **均符合当前后发裁定（方案）**。这些裁定不反推旧输入已获验收，也不替代 02 原件其余仍有效部分。

## §9.3 / G 组

### §9.3 本轮实测

按 R:743—746 同口径在工程根执行（第一次审查辅助组合命令因 PowerShell 子表达式语法未完成执行，随后拆成独立变量重跑成功；以下为成功输出）：

```text
SEQ_COUNT=32
SEQ_SET=11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 56 561 562 563 564 58 67 72
MISSING=
EXTRA=
TEST_COUNT=50
```

与 R:736 按集合比较全等；字符串排序导致 56/58 的展示位置不同。它只统计用例命名，不证明断言内容；R:751 已明确这一限制。整改后须重跑，保留原文及基线差集。

本轮三支校验器均 exit=0，末行分别为：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条）
PASS BATCH-TABLE B03
```

B03 校验完整输出还含 T1—T7 全通过、196 条顺序/键集合一致、原文逐字一致、统计“未实现196”。这些是结构校验，不代替运行验收。

### G0—G5 中间态推演

| 组 | 中间态与出口核查 | 本轮结论 |
|---|---|---|
| G0，R:759/778—870 | 无代码变更；真实流程先停写、统一基名备份、逐件哈希、副本一致性验证，之后才删；失败不能进入 G1 的删库后施工。无 WAL/SHM 时按 R:817 checkpoint 替代，不把缺件硬说成三件已齐 | 控制流正反例已实测；真实库备份/恢复未执行，必须现场留证 |
| G1，R:760 | 001 完整基线、删005/006、画师 scope 列/投影同步；db.test 四处版本期望必须本组改为目录推导。声明命令只跑 db.test + schema-negative，不提前跑尚未改写的 repository.test | 依赖与出口自洽；E-SCHEMA22表/候选NULL3拒绝支持计划 SQL |
| G2，R:761 | 唯一事务原语、投影/证据编解码、config/http 回退；binding 的证据参数须同批换成数组输入，不能只改仓储签名。声明命令显式3文件，尚不要求 G3/G4 的新行为 | 未发现新的中间态装载或已知断言矛盾 |
| G3，R:762 | 后置/归零/派生冲突/检索/事件名及返回包装一起落地；R19新夹具和 bindingSnapshot 迁移必须同组，否则旧导入/夹具会红；repository.test 的旧scope断言/账号包装改写同组 | 承接位置明确；路线可独立验证，不把 G4 错误码提前带入 |
| G4，R:763/766—776 | errors/account-guard、新分派与校验及五个名称事务落地；先检查 transaction.test 和 import-graph.test 两文件，再跑四路径完整命令，分别取证两文件装载与通过 | 原前置检查本轮实际 throw，当前应停止；不是当前 G4 PASS |
| G5，R:764/892—904 | web 无消费者公开面删除；R18定向断言和seq56清单式断言落地；完整 npm test/build/三校验器；重出候选树与覆盖证据 | seq56 的旧404阻断已消除；仍须完成施工后的完整运行 |

G4 原检查独立输出：

```text
G4_CHECK_THROW=G4 承接测试未落盘
```

当前两文件确未落盘；R:776/888 明确 5/5 只是缺文件时的旧装载结果，不能代表两承接测试通过。不得跳过前置检查后沿用该数字。

本轮没有运行会写临时文件的完整 G1—G4 业务命令、npm test 或写 dist 的 build：`tests/integration/identity/_fixture.js:10—15`、`tests/integration/server/db.test.js:35—39`、`http.test.js:69—73` 明确会建文件。本轮唯一文件写入边界优先；所需方案行为验证使用内存完成，不借 TEMP 放宽边界。前轮与一审的业务测试数字只作在案记录，不转述成我本轮跑过。

## 对一审 r7 的逐条复核

| 一审断言 | 本轮独立复核 | 结论 |
|---|---|---|
| FR7:11—15 三对象相符 | 本轮从字节重算，三哈希一致 | 同意 |
| FR7:19 总 PASS | R3两阻断已各自复现修复效果，当前全文无新阻断 | 同意，但仅方案 PASS |
| FR7:25 第1项完整性 | E-G0-FLOW、E-SEQ56、§9.3缺集空支持；F仍196未实现 | 同意其方案层结论，不提升为功能施工完成 |
| FR7:26 第2项分层 | 核读现行源码与 R:336—346/659—665，内存直接领域调用 | 同意 |
| FR7:27 第3项无包装层 | 仅既有G0段落修正，无新备份模块/脚本；源文件集与m01-tree全等 | 同意 |
| FR7:28 第4项真实能力 | 精确串0命中，真实query/routes及handler读回实测 | 同意 |
| FR7:29 第5项半径/清单 | 三测成立；路径映射parts一处、成功子集backedUp不重复列名 | 同意；复制枚举parts这一事实已精确说明 |
| FR7:39—43 复制/哈希/前置/恢复 | 当前R逐行核对加失败/正常复放 | 同意 |
| FR7:44—45 TEMP沙箱输出 | 本轮没有重复创建TEMP文件；采用独立内存控制流及真实SQLite内存检查 | 结果方向一致；不冒称独立复现了其磁盘沙箱 |
| FR7:47 checkpoint替代 | R:817仍须checkpoint落盘、实际副本哈希及同一非零检查后才删 | 同意方案路径；真实checkpoint仍须现场执行取证 |
| FR7:53—57 seq56四点 | 查询函数、注册表、禁止新增端点均自行核实 | 同意 |
| FR7:61—85 P表21/21 | 本轮按要求抽8行，8/8可定位，P21为节级导航 | 未发现反例；不将抽8冒称独立21/21 |
| FR7:89 示例脚本可执行 | 本轮未逐字执行会写TEMP的示例；重放主流程原代码块覆盖复制失败和正常删除/恢复 | 接受其在案输出为一审证据，本轮另有独立控制流依据 |
| FR7:95—109 回归项 | 本报告回归表覆盖S01/N10、S03、S04、S07—S11、B1/B2、R2-01、R2-N09、裁定四—七 | 同意未改坏 |
| FR7:116—121 覆盖统计 | 本轮32 seq、50用例、缺/增集均空 | 同意 |
| FR7:125—132 命令结果 | 哈希、grep、源码、P抽查、G0内存、覆盖、三校验器本轮各自实测；其TEMP沙箱未冒称我执行 | 同意可比部分，区分执行方法及证据归属 |
| FR7:136—138 边界 | 本轮同样未执行真实库G0/完整测试/build，且本轮也未写TEMP；UTF-8无BOM新报告 | 同意；交付条件继续有效 |

一审 PASS 不构成本轮 PASS 的前提证明；本轮结论由以上独立依据给出。

## 施工交付条件

以下是当前方案已规定的施工出口，不是为通过本审新增的产品要求。

1. **候选绑定及整改落点**：只按本报告绑定的 R/C/F 执行。R01—R19 在既有职责内完成；001 一次建全，002—004 保持原字节，删005/006；不另建冲突状态表、备份包装层、兼容入口或并行策略。裁定与原件的通过条件优先于方案文字；按既定层次落实，不仅改文档。
2. **G0真实库流程**：确认应用及所有库连接停写/关闭；按 R:785—819 在真实施工现场逐件复制、记字节/SHA256并比对源目标，统一目标基名；核对副本 integrity_check=ok、user_version=4 和 Node退出码，全部前置成功才按本轮成功清单删除。缺件/复制失败/哈希不一致/取证失败全部停止、保留现存原件。停写后已自动checkpoint无WAL/SHM时，按R:817替代路线明确checkpoint结果及实际成功清单，不伪造三件备份。恢复沿同一成功清单反向复制；现场原文归档 g0-backup.txt。本审不代执行、不宣称真实库为空或已备份。
3. **复合动作与五名称事务**：复用唯一withTransaction；五个名称函数内部整体包事务。按R:669/714直接领域调用注入事件/插名失败，验账号、画师状态、scope、名称/别名、当前名、审计同步回滚；不能仅靠HTTP外事务或测试包装修绿。
4. **冲突与状态验收**：真实样本0冲突、合成同UID存量样本1冲突、双键不吞组；占有目标改判UNIQUE回滚、第三画师仍冲突、人工解绑后不复活。members断言放仓储分组契约层，最终detectConflicts继续现有artists/evidence形状。三出口与恢复使用同一重算；账号完成位重置保留，不删画师、不自动合并。
5. **G4存在性硬前置**：原样执行R:771检查，两文件缺一即终止，禁止记PASS。随后跑R:763的四路径完整命令，逐文件证明transaction.test.js与import-graph.test.js的用例确实被装载且通过；不拿5/5或任一总数替代。
6. **seq56与入口断言**：按R:430/702/728用listArtistPanel读模型及现有PATCH/GET能力，在routes.test执行实际2xx及读回断言，不新增列表端点。schema-negative负责(1)(3)静态枚举，去掉路径身份与虚构删除封面操作。人工入口专属验收不冻结整张路由表，UI建面后仍按裁定一补齐真实界面证据。
7. **完整验证与覆盖**：施工后运行G1—G5各组声明命令、npm test、npm run build、三支校验器；§9.3同口径重跑，基线seq差集为空、用例数不减，并核承接断言内容，不能只看计数。输出按R:903归档remediation-test/build/verify/test-coverage/tree等证据。
8. **m01-tree重出**：按R:902从整改后实际文件集重生成有序路径、字节数和小写SHA256，落实删4增4及其余改写；transaction.test.js与import-graph.test.js两路径必须同时存在并带真实字节/哈希。旧41项树仍是整改前树，不能充作新候选。
9. **状态与后续范围**：本次方案PASS不把F判定字段改成已实现；若施工回填判定字段或改变其他内容层事实，按项目协议重新一审，候选一致且一审PASS后再二审。seq66/M2—M6、B03-R1、SUP及跨批执行面继续依原计划取得各自证据，不能用本轮32seq统计代替196条全批验收。已有C行文同步事项按当前实际内容处理，不借本审扩写新要求。

## 结论

**这份方案可以直接用于本轮整改施工。DECISION: PASS（方案）；ISSUES: none；REQUIRED_CHANGES: none。**

R3-01、R3-02 已独立关闭，FR-N01 抽8行通过，五项最高要求在方案层均成立。施工必须满足上列既定交付条件，之后再审核真实整改候选；本报告不授予尚未施工代码或B03全批验收PASS。

报告以UTF-8无BOM新建；最终字节数与SHA256在落盘后实测，列于本次交付消息末尾。
