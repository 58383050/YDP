# B03 整改方案 r3（对应代码质量二审 r1；一审 P01—P21 整改）

- 依据：`artifacts/B03/code-quality-second-review-r1.md`（Q01—Q15，四维全 FAIL）；`artifacts/B03/remediation-plan-first-review-r1.md`（一审 FAIL，P01—P21）；`artifacts/B03/evidence/rule-lookup-q06-q08.md`（判据 10 项 / 空白 7 项）；`artifacts/B03/construction-plan.md`、`fill.json`、`rule-table.md`；`src/`、`tests/` **37 个文件**（`rg --files src tests` 实测：`src` 25 + `tests` 12；先前「41」的另 4 份为根目录工程配置 `package.json`/`package-lock.json`/`vite.config.js`/`playwright.config.js`，不属于 `src`/`tests`，不计入本方案审核范围；S11/N08）。
- 性质：本文件是**方案**，不是证据、不是规则来源、不是审核结论。规则是什么、怎么判，一律回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`，本文件只引规则 ID，不复述原文。
- 底稿：以 `remediation-plan-r2.md`（62,354 B / `17AA3A98FBDEAB3DE1A4B2562C5EEAD0107E7253E36AADA04A0D116953B9302D`）为底稿，只改一审点名的段落；一审「可保留项」认可的方向（R01 合并方向、R02、R03 删除方向、R05/R06/R07/R09/R10/R15/R16、R08 统一意图、R12/R13 层次方向、R14/R17/R18/R19 方向、K2/K3 取值）不改。R01—R19 编号不变；被拆分的记作 `R11a/R11b/R11c`、`R13a/R13b`，不重排。
- 写入范围：新建本文件；`artifacts/B03/fill.json` 追加 `notes[16]`（K1，逐字登记裁定四/五/六）与 `notes[17]`（裁定七）。未改 `src/`、`tests/`、`migrations`、`.data`、`ledger/`、`tools/`、`rule-table.md`、`_intake/`；未改 r2（留作审稿史）。`construction-plan.md` 仅按主控 2026-11-04 指令改 §5.4 一段。
- 裁定编号：`fill.json` `notes[16]` 把三条裁定登记为**第 4/5/6 条**——裁定四＝冲突来源含本地存量/导入灌入；裁定五＝绑定/改判/解绑/归档完成时即时判定、不在打开画师详情时检测；裁定六＝账号数归零保留画师并回「待识别」、待识别与待归档在数据与显示上分开、解绑/改判/归档三出口同一规则。`notes[17]` 登记**第 7 条（裁定七）**：恢复账号时按有效账号数重算画师状态。r2 的 A/B/C 与之一一对应，本文件统一改用裁定四/五/六/七，避免与 `notes[13]` 的裁定一/二/三同号异义。
- 原六项整改单在本文件内按二审修正执行（同 r2）：(a) 只并 005/006，002—004 保留；(b) 不删 `binding.js:131` 的语义，改为收口；(c) 成立；(d) 成立且必须回领域、不止换映射表；(e) 只删真正无产品调用者，另补 web 三个公开面与快照助手；(f) 保留 `artist-panel/query.js` 与 names 五函数。

## 本轮修订对照

| P | 改了什么 | 落点行号 |
|---|---|---|
| P01 | R18 的入口断言限定为「人工绑定到已有画师的写入端点恰为 `POST /api/accounts` 与 `POST /api/binding-candidates/:id/confirm`」；`deny` 补「只绑定本次新建画师、不绑定到已有画师」负向断言；`POST /api/identify` 单列为自动路径不计入人工入口；§1.2.2(i) 删除「撤下 `POST /api/accounts`」的测量（该端点正是裁定一入口②） | L0424、L0427 |
| P02 | 删除 `reconcileConflicts` 与「B07/B10 导入」假设；冲突改为**读 `account` 行的派生**，无产品消费者问题随之消失（R04 改向、R11a） | L0163 |
| P03 | 真实样本 `P[MeioN] → meion \| niliu_chahui` 按「同平台同名、不同 UID」建夹具并断言 0 条冲突；同 UID 冲突另建**合成**夹具并注明「合成，不是用户样本」，不给真实样本编造 UID（R19、§5.3） | L0447、L0612 |
| P04 | `rebalanceArtist` 按原状态分支：原 `confirmed` 且剩余>0 保持 confirmed；原 `pending_identity` 且剩余>0 保持 pending、不入 scope；只有人工绑定/人工确认才 confirm（恢复分支由裁定七另定：有效账号数 >0 即 confirm，见 §4.2）；新增「自动绑定＋待识别＋解绑一个账号仍待识别」用例（R08、§4.2） | L0211、L0230 |
| P05 | §1.2 口径改为可逐条套用的五条规则，并按同一口径逐项重算 R01—R19（含 `R11a/b/c`、`R13a/b`）；>2 的项逐项写明构成与为何不是「同一事实两份表示」 | L0063 |
| P06 | G0—G5 重排：每组只含本组已完成且已改写的测试、可独立跑通；R18 的 `db.test.js` 版本改动前移到 G1；R19 夹具前移到 G3 | L0755 |
| P07 | G0 只做「备份 + 删库」；版本与表清单检查交给 G1 的 `db.test.js`，不再写一次性脚本；`identity_conflict` 检查项随 R04 改向取消 | L0759 |
| P08 | G0 补完整破坏性操作流程：停写后把主库 + `-wal`/`-shm` 三件复制到 `artifacts/B03/evidence/`（逐件记字节与 SHA256）、只读确认 `integrity_check` 与 `user_version`、确认后才删原件与 WAL/SHM，并给恢复步骤（S06 收敛，删除未备份 WAL 的写法已删） | L0778 |
| P09 | PATCH 读取次数断言改为与实现一致：成功路径 `getAccount` 恰 2 次（1 次存在性检查 + 1 次结果读取），路由层 0 次 | L0326 |
| P10 | 新增中性模块 `server/errors.js`（`badRequest`/`notFound`）与 `identity/account-guard.js`（`requireAccount`）；`names.js` 只 import 这两处，不 import `binding.js`，循环依赖消除（R13b） | L0336 |
| P11 | 补 `binding_reassigned` 承接断言：`binding.test.js:155` 改写为 `listEvents('binding_reassigned').length === 1`（R11c） | L0300 |
| P12 | 删除「侧栏筛选与搜索框候选命中同一集合」的验收断言；两侧各按 02 的字段范围分别断言，匹配语义共用一份实现（R17、§8） | L0410、L0411 |
| P13 | §2 映射改为 `Q04→R01+R02+R03`、`Q12→R14+R03`、`Q02→R13a+R13b` | L0119 |
| P14 | R08 改法与 §6.2 明写 `restoreAccount` 保留 561 的账号级 `setAccountFirstFullDone(accountId, 0)` | L0222 |
| P15 | 改写 `binding.js:50` 注释（去掉 `first_full_done` 字样），并在 R03 自证里写 `rg first_full_done src/server` 的真实预期（按实测重写为至少 5 行 / 2 文件，不再是「3 行 / 2 文件」；S10/N07） | L0150 |
| P16 | `schema-negative.test.js:65` 改为 seq 56（G-CAND-61）三子项可执行断言：静态枚举 0 命中（无固定代表作品/封面列与控件、不新增分类/重点标记/单图收藏）、已在 `routes.test.js` 的「列表与身份管理仍存在」清单式断言（用 `listArtistPanel(repo)` 读模型与已存在 `PATCH /api/accounts/:id`、`GET /api/identity/conflicts` 端点）；删除无对应操作的「删除封面前后快照」运行时断言，不再钉任何绑定端点身份；端点存在性交由 `routes.test.js` 单独负责（S05 收口，R2-03） | L0421 |
| P17 | 删除「写入即产生 open 行」的声称；产品侧只断言「写入响应携带本次键的判定结果」，正例来自裁定四允许的存量行（R11b、§5.1） | L0279 |
| P18 | 不建 `identity_conflict` 表、不设 `resolved` 状态、不定义重建不变式；冲突只由 `account` 行派生，`direct repository write` 后不误报由「无缓存、无第二份事实」直接成立（R04、§5.2） | L0162 |
| P19 | `writeBinding` 内把 `displayName` 归一化为字符串（`null`/`undefined → ''`，其余 `String()`），路由不再 `String()` 强转（R13a） | L0324 |
| P20 | seq 66 明确**不在本轮范围**（本轮只修 Q01—Q15 与一审 P 项）；删除「归 `artist-panel/query.js`」的既成表述，其落点由 `construction-plan.md` §4 第 10 行决定（R09、§8） | L0688 |
| P21 | 条件不成立：本方案不建 `identity_conflict`，`construction-plan.md` §4 表与 §2.5 文件清单**无需**加行，本轮未改该文件 | L0939、L0941 |

## 1. 目标与判据

### 1.1 PASS 的定义

整改后的候选必须同时成立五项，缺一不 PASS：

| # | 判据 | 判定方式 |
|---:|---|---|
| 1 | 功能完整 | `npm test` 全绿且 §9 的 32 个 seq 覆盖不减；`npm run build` 通过；三支校验器末行 PASS |
| 2 | 模块化 | 依赖单向 `web → routes → 领域 → repository → db`；身份域内 import 图为 `routes → {binding, names, conflicts, errors}`、`binding → {names, account-guard, errors, conflicts}`、`{binding, names} → account-guard → errors`，无环（可核命令见 R13b）；路由不含业务分派与业务校验；复合写入有原子边界；证据分类策略不可外改 |
| 3 | 禁补丁套补丁 | 身份域结构在 001 一次成型；不存在「为补上一版结构而新增的迁移/包装层」；同一业务规则只有一个实现点（§2 各项自证命令 0 命中为证） |
| 4 | 禁虚构判定 | 冲突正例的数据来源有裁定四授权；无「导入/历史」式的自造前提（产品不加导入入口）；无无消费者的可选公开面；回退只覆盖真实缺失 |
| 5 | 小改动半径 | 按下述口径，同一业务事实的同步点 ≤2；>2 的项须按 §1.2 第 5 条逐项说明其构成 |

### 1.2 修改半径口径（r3 定稿，逐条套用到每一项）

r2 的错在于「口径写着测试也计，实际只在三个代表测量里计」。r3 把口径拆成五条可机械套用的规则，并把它用到 R01—R19 全部项上。

1. **计量单位是文件**；同一文件内多处改动计 1。
2. **计入**：**已有文件**中，因该事实改变而必须同步改写的落点。产品文件与既有测试文件都计。
3. **不计**：新增文件（含新测试文件）、在既有测试文件里**新增**用例或断言、被删除的文件。
4. 「正常分层三件套（schema / repository / 对应测试各一份）不计」**只适用于新事实的首次落地**（从无到有）。对**既有事实的改写或删除**不适用该豁免，全部落点照计——这是 r2 与一审分歧的根源，r3 按此收窄。
5. 判据 5 要防的是「**同一事实在两处各自实现**」（改一处忘另一处就会不一致）。因此 >2 的项必须写明其构成，并判定属下列哪一种：
   - (甲) 同一事实的两份表示 → **必须拆提交或合并实现**；
   - (乙) 唯一实现 + 其数据访问面 + 既有验收面 → 不拆，登记构成；
   - (丙) 互不相关的多个事实被并入同一整改项 → 逐项点名，判据 5 不适用。

#### 1.2.1 逐项重算（r2 只给了三个代表测量，本表覆盖全部项）

| 项 | 产品（已有文件） | 既有测试 | 合计 | 构成 | 判定 |
|---|---|---|---:|---|---|
| R01 | `001_identity.sql` | `db.test.js` | 2 | 列清单定义 + 版本/表清单断言 | PASS |
| R02 | `001_identity.sql` | — | 1 | 同一 001 内的候选表定义 | PASS |
| R03 | `001_identity.sql`、`repository.js`、`binding.js` | `repository.test.js` | 4 | (乙) 列定义 / 唯一访问面 / 既有验收 | 4，见 R03「半径说明」 |
| R04 | — | — | 0 | 反向项：不建表、不改 schema | PASS |
| R05 | `repository.js`、`binding.js` | — | 2 | 唯一投影出口 + 领域不再编码 | PASS |
| R06 | `db.js`、`repository.js` | — | 2 | 事务原语 + 仓储暴露 | PASS |
| R07 | `binding.js` | — | 1 | 后置处理唯一函数 | PASS |
| R08 | `binding.js`、`repository.js` | `repository.test.js` | 3 | (乙) 策略 / 唯一数据访问面 / 既有验收 | 3，见 R08「半径说明」 |
| R09 | `binding.js` | `binding.test.js` | 2 | 删重复解析器 + 断言改落真实路径 | PASS |
| R10 | `binding.js` | — | 1 | 策略私有化 | PASS |
| R11a | `repository.js`、`conflicts.js` | `conflicts.test.js` | 3 | (乙) 判定 SQL / 组装 / 既有验收 | 3，见 R11a「半径说明」 |
| R11b | `binding.js` | `repository.test.js` | 2 | 触发点 + 返回形状 + 既有断言 | PASS |
| R11c | `binding.js` | `binding.test.js` | 2 | 事件名 + 断言 | PASS |
| R12 | `routes.js`、`binding.js` | — | 2 | 分派搬回领域 | PASS |
| R13a | `routes.js`、`binding.js` | `routes.test.js` | 3 | (乙) 删除点 / 唯一实现 / 验收 | 3，见 R13a「半径说明」 |
| R13b | `routes.js`、`binding.js`、`names.js` | — | 3 | (乙) 三处删除本地副本，改后各事实 1 处 | 3，见 R13b「半径说明」 |
| R14 | `conflicts.js`、`web/shell/theme.js` | `conflicts.test.js` | 3（+2 文件删除不计） | (丙) 三个互不相关的无消费者公开面 | 3，判据 5 不适用 |
| R15 | `config.js`、`http.js` | — | 2 | 两处 `catch` 收窄（两处独立失败面） | PASS |
| R16 | —（`web/shell/api.js` 删除不计） | — | 0 | 根因随文件删除消失 | PASS |
| R17 | `repository.js`、`artist-panel/query.js` | — | 2 | SQL 唯一实现 + 消费方改调用 | PASS |
| R18 | — | `routes.test.js`、`schema-negative.test.js` | 2 | (丙) 两个互不相关的测试耦合（`db.test.js` 归 R01） | 2，判据 5 不适用 |
| R19 | — | `_fixture.js`、`conflicts.test.js` | 2 | (乙) 夹具 + 使用方 | PASS |

净结论：**没有任何一项是 (甲)**——不存在同一事实在两处各自实现的整改项。合计 >2 的六项分别是 R03、R08、R11a、R13a、R13b（(乙)）与 R14（(丙)），逐项理由写在各 R 项内。

#### 1.2.2 三个代表测量（对照二审 §「修改半径实测」，口径同步更新）

| 测量 | 固定的小改动 | 同步点（产品） | 同步点（已有测试） | 合计 | 判定 |
|---|---|---|---:|---:|---|
| (i) 人工绑定入口集合变更 | 增/删一处人工入口 | `identity/routes.js` 1 | `routes.test.js` 入口断言 1 | **2** | PASS（S05 已解除 `schema-negative` 的端点耦合，`binding.js` 注释不列入入口集合；UI 锚点范围见下方 B2） |
| (ii) 冲突判定键变更 | 改「有效绑定」参与条件 | `repository.js` 的 `EFFECTIVE_ACCOUNT` 常量 1 | `conflicts.test.js` 1 | **2** | PASS |
| (iii) 身份域表加普通列 | 加 `label TEXT NOT NULL DEFAULT ''` | `001_identity.sql` + `repository.js` 投影 = 2 | 往返测试（新增，不计） | **2** | PASS（新事实首次落地，按 §1.2 第 4 条） |

**(ii) 的分组契约（B1，结构测量 (ii) 的局部 BLOCKED 收口）**：`repository.listConflictRows` 的**返回形状按 `(platform, account_uid)` 分组**——每组 `{ platform, accountUid, members: [...] }`，组内为该键下全部有效账号行，组按 `(platform, account_uid)` 排序（见 R11a 改法第 1 条）；`conflicts.js` 只逐组组装输出形状，**不重算分组键、不再自行分桶**。因此改判定键或分组键只动 `repository.js` 一个产品文件 + `conflicts.test.js` 验收面（= (ii) 的 2），不存在第 3 个产品文件需同步。两个冲突键同时存在时返回两条组，由 §9.2 R11a 断言覆盖。

r2 的测量 (i) 写作「撤下 `POST /api/accounts`」，与裁定一冲突：该端点正是入口②（来源管理弹窗），不是可撤下的平行入口。r3 把 (i) 改为「人工入口集合变更」这一中性动作，避免把裁定一的两处入口之一当成可删项。

**(i) 的范围说明（S05 / B2）**：施工时把 `binding.js:68` 的领域注释改写为**只描述「唯一绑定写入路径」这一写入职责**，**不列「入口①候选确认 / 入口②来源管理」等界面入口集合**（S05）；入口集合的唯一机械依据是 `routes.js` 注册的 HTTP 端点 + 裁定一，`routes.test.js` 单独负责其定向断言，`schema-negative.test.js` 不再出现任何路径常量。因此 (i) 的同步点只有 `routes.js` + `routes.test.js` 两处，不存在第三处领域注释需要同步。

**B2（UI 锚点，结构测量 (i) 的局部 BLOCKED 收口）**：两个界面文件 `SearchCandidates.vue` 与 `SourceManagerModal.vue` **本批未建**；本方案的人工入口枚举**仅以 HTTP 端点 + 裁定一为据**，不声称已与界面对齐，也不把未建文件当作现有事实。裁定一的两处入口在本批只表现为 `POST /api/binding-candidates/:id/confirm` 与 `POST /api/accounts` 两个端点；完整 UI 修改半径仍属后续方案，不计入本批已有代码半径。

### 1.3 与二审四维的对应

| 维度 | 二审证据 | 本方案整改项 |
|---|---|---|
| 1 模块化 | Q01/Q09/Q10/Q11 | R05/R06/R10/R12/R13b |
| 2 禁补丁套补丁 | Q03/Q04/Q05/Q07/Q08/Q09 | R01/R02/R03/R05/R07/R08/R09/R17 |
| 3 禁虚构判定 | Q02/Q05/Q06/Q12/Q13/Q14 | R04/R09/R11a/R11b/R13a/R14/R15/R16/R19 |
| 4 修改空间 | Q01/Q02/Q03/Q04/Q07/Q08/Q09/Q10/Q15 | R01—R19（逐项同步点见 §1.2.1） |

## 2. 整改项清单

编号 R01—R19 与 Q01—Q15 的映射：Q01→R12、Q02→R13a+R13b、Q03→R07、Q04→R01+R02+R03、Q05→R09、Q06→R19（检测侧由 R11a/R11b 承接）、Q07→R08、Q08→R17、Q09→R05、Q10→R06、Q11→R10、Q12→R14+R03、Q13→R15、Q14→R16、Q15→R18；裁定四/五→R11a+R11b；裁定六→R08；R04 是对一审 P18 的反向项（不建冲突表），不来自 Q 表。无合并、无遗漏。

### R01 身份域基线一次成型，005/006 并入 001

- **来源**：Q04；(a) 的修正部分。
- **根因**：001 只建键，005 用 15 次 `ADD COLUMN`、006 再补 1 列补齐同一张新表；本工程未发布任何数据，属「后置迁移修缮基线」，不是已发布模式的演进。
- **落点**：重写 `src/server/db/migrations/001_identity.sql`；删除 `005_identity_columns.sql`、`006_identity_evidence.sql`。
- **改法**：001 一次写全身份域 8 表 + `identity_event` + 2 个索引（完整清单见 §3.1）；005/006 删除；002—004 原字节不动（理由见 §3.2）。迁移期望版本不再写常量，测试从目录内最大编号推导（§3.4、R18）。
- **删除/新增符号**：删 2 个迁移文件；001 内新增列、CHECK、唯一索引、`account_platform_uid` 普通索引。**不新增 `identity_conflict` 表**（R04 改向）。
- **测试影响**：`db.test.js` 的表清单**不变**（整改前已含 `identity_event`，不增 `identity_conflict`）；四处版本字面量改为单点 `expectedVersion()`（与 R18 同一改动，落在 G1）。
- **自证**：`rg -n "ALTER TABLE" src/server/db/migrations` → 0 命中；`rg -n "005_identity_columns|006_identity_evidence" src tests` → 0 命中；`rg -n "CREATE TABLE (artist|account|binding_candidate|identity_event|artist_fetch_scope)\b" src/server/db/migrations` → 仅 001。
- **同步点**：2（001、`db.test.js`）。
- **[选择]**：开发期重写基线 + 删本地库重建。理由：本工程无已发布数据，D2「只追加」针对已发布模式；`.data/r275.db` 现为 v4 开发库（只读核对过），本就早于 005/006。替代：保留 005/006 增量链——Q04 不通过。

### R02 binding_candidate 三列恢复 NOT NULL

- **来源**：Q04；(a)。
- **根因**：005 为「给既有空表追加无默认值 NOT NULL 列」这一 SQLite 限制而放弃非空约束，把表结构责任推给 repository；候选行可出现三键全空的孤儿。
- **落点**：001 的 `binding_candidate` 定义。
- **改法**：`artist_id`、`platform`、`account_uid` 三列直接 `NOT NULL`（新表无追加限制）；`display_name`/`evidence`/`status` 保持带默认值；`binding_candidate_pending_unique` 部分唯一索引保留。
- **删除/新增符号**：无删除；三列约束由可空改非空。
- **测试影响**：新增 schema 负向用例（三列分别插 NULL 必须抛错，新增用例不计同步点）；`repository.addCandidate` 的正常路径不变。
- **自证**：`rg -n -A 8 "CREATE TABLE binding_candidate" src/server/db/migrations/001_identity.sql` → 三列均含 `NOT NULL`。
- **同步点**：1（001）。
- **[选择]**：无（Q04 与 (a) 已明确要求恢复）。

### R03 删除 artist_fetch_scope.first_full_done

- **来源**：Q04/Q12；(a)。
- **根因**：画师级「首次全量完成位」与 `account.first_full_done` 表示同一概念的两个粒度，前者无任何产品消费者，只被测试读写；545 要求的是「登记全量任务」，不是新增画师级完成位。
- **落点**：001（不建该列）、`identity/repository.js`、`tests/integration/identity/repository.test.js`。
- **改法**：001 的 `artist_fetch_scope` 只留 `artist_id`；`getFetchScope` 投影去掉该列；删除 `listFetchScope`、`setArtistFirstFullDone` 两个成员（r2 把这两个成员又重复记在 R14，r3 只记此处，避免同一改动两处计账）；545/561 的断言改为「收录即存在 scope 行」「恢复只清账号级标记」。同时改写 `binding.js:50` 的注释（P15）为「545：新画师首次收录即登记全量任务（登记在抓取集合行；完成位在账号维度，见 account 表）」，**不再出现 `first_full_done` 字样**。
- **删除/新增符号**：删 `listFetchScope`、`setArtistFirstFullDone`；`getFetchScope` 返回形状由 `{artist_id, first_full_done}` 变 `{artist_id}`。
- **测试影响**：`repository.test.js:50-52`（545）与 `:183,190`（561）改写，见 §9。
- **自证**：`rg -n "first_full_done" src/server`（整改后预期）→ 只保留**账号维度**引用：`001_identity.sql` 的 `account.first_full_done` 列定义行、`CHECK (first_full_done IN (0,1))` 行、`artist_fetch_scope` 定义行注释「无 first_full_done」共 3 行；`repository.js` 的 `ACCOUNT_FIELDS` 投影 1 行及 `setAccountFirstFullDone` 函数与 `UPDATE account SET first_full_done = ?` 语句若干行——**合计至少 5 行、分布在 2 个文件（001 与 `repository.js`），不是「3 行 / 2 文件」**（S10/N07：整改前实测 `rg -n "first_full_done" src/server` 命中 13 行 / 3 文件——`binding.js:50` 1、`repository.js` 8、`005` 4）。行数随 `ACCOUNT_FIELDS` 是否折行、SQL 写法而变，故**不以固定行数作通过条件**；验收按「画师维度引用 = 0（`listFetchScope`/`setArtistFirstFullDone`/`getFetchScope` 的读取全删、`binding.js:50` 注释不再出现该字样、005 已删）、账号维度引用存在且可读回」逐项核对。
- **同步点**：4（001、`repository.js`、`binding.js`、`repository.test.js`）。
- **半径说明**：构成是 (乙)——`001` 是列的唯一定义、`repository.js` 是唯一访问面、`repository.test.js` 是既有验收。binding.js:50 的注释是同一事实的过时文字引用，删列必须同步改写，故计入。删除后该事实为 0 处，不存在「两份实现可能不一致」。拆提交不可行：删列后既有测试立即红，测试改写必须与删列同批。
- **[选择]**：545 的「全量结束后按增量」由 B04 任务状态承载（`fill.json` notes[7] 已登记 543/544/545/553/561 抓取执行证据在 B04）。理由：本批只裁登记动作，不建抓取完成位。替代：保留画师级完成位——即现状，Q12 不通过。

### R04（改向）冲突状态不落表：检测为派生只读

- **来源**：Q06；裁定四/五；一审 P02/P17/P18。
- **根因（针对 r2 原方案）**：r2 建 `identity_conflict(platform, account_uid, status, detected_at, resolved_at)` 保存「当前是否冲突」。该表是 `account` 行的派生事实——同一事实两份表示，必须额外定义唯一写入口、重建时机与「直接仓储写入后不误报」的不变式；而它唯一可能的存量重建入口 `reconcileConflicts` 在产品里没有调用方（产品不加导入入口，用户已明确）。回查 seq 58 正文：只要求「检测结果只读呈现、不自动合并/拆分/改绑定」，**未要求留存提醒历史**（无已读/未读、无历史提醒语义）。
- **落点**：无 schema 变更（001 不建该表、不建 `resolved` 状态）；实现落 R11a/R11b。
- **改法**：撤销 r2 的 `identity_conflict` 表，以及 `openConflict`/`resolveConflict`/`listOpenConflicts`/`reconcileConflicts` 四个仓储成员/领域函数。冲突的当前态由 `account` 行直接派生（§5.1）。
- **删除/新增符号**：无新增；删除 r2 拟增的 1 表 + 4 个成员/函数。
- **测试影响**：`db.test.js` 的 `EXPECTED_TABLES` **不增行**；无「resolved 状态」用例。
- **自证**：`rg -n "identity_conflict|resolved_at|reconcileConflicts|listOpenConflicts" src tests` → 0 命中。
- **同步点**：0。
- **[选择]** S3：不落表，见 §5.2（含理由与替代）。

### R05 账号行投影与证据编解码收口到仓储单一出口

- **来源**：Q09。
- **根因**：`getAccount`/`listAccounts`/`listAllAccounts`/`listAccountsByPlatformUid` 四份 SELECT 各写一遍列清单，只有两份解码 `binding_evidence`；幂等人工绑定返回未解码行，新建/改判返回解码行，同一函数返回三种形状；账号证据在领域 `JSON.stringify`，候选证据在仓储编码。
- **落点**：`src/server/identity/repository.js`、`src/server/identity/binding.js`。
- **改法**：定义 `ACCOUNT_FIELDS` 常量与 `toAccount(row)` 单一映射（四份查询共用，全部解码）；`addAccount` 接收 `evidence` 数组并在仓储内编码，领域不再 `JSON.stringify`；`updateAccount`/`reassignAccount` 只做写，读一律经 `getAccount`。
- **删除/新增符号**：删 `binding.js` 里对 `bindingEvidence: JSON.stringify(evidence)` 的调用；新增仓储内部 `ACCOUNT_FIELDS`、`toAccount`（不导出）。
- **测试影响**：539 的「可按账号读回证据」扩展为四读一致（新增断言，不计同步点）；幂等分支形状断言新增。
- **自证**：`rg -n "binding_evidence" src/server/identity` → 仅 `repository.js`（006 已删）；`rg -n "JSON\.(parse|stringify)" src/server/identity` → 仅 `repository.js` 的 `addAccount`/`addCandidate`/`toAccount`/`getCandidate`（**身份实体编解码单点**）；`rg -n "bindingEvidence" src/server/identity` → `repository.js`（解码投影）+ `conflicts.js`（只读展示组装，合法消费者）；`rg -n "SELECT id, artist_id, platform" src/server` → 0（列清单只出现在 `ACCOUNT_FIELDS` 一处）。`config.js:16`/`http.js:34,98` 的必要 `JSON.parse`/`JSON.stringify` 属配置与 HTTP 职责、不在 `src/server/identity` 内，**不计入身份实体编解码检查，不得为凑「仅仓储」删除**（S08）。
- **同步点**：2（`repository.js`、`binding.js`）。
- **[选择]**：行键保持 snake_case（`artist_id`/`binding_origin`/`first_full_done`）并新增 `bindingEvidence` 解码字段。理由：现有调用方与测试口径已按列名消费，改驼峰会把同一事实的改名扩散到 UI 与测试，半径反而变大。替代：全量驼峰化——语义不变，改动面更大。

### R06 复合写入的原子边界

- **来源**：Q10。
- **根因**：一个领域动作跨多次自动提交 SQL，无工作单元；迁移用的 `BEGIN/ROLLBACK` 未被复用。
- **落点**：`src/server/db.js`（新增 `withTransaction`）、`src/server/identity/repository.js`（`transaction(fn)`）。
- **改法**：`db.js` 提供唯一实现 `withTransaction(db, fn)`：深度 0 用 `BEGIN IMMEDIATE/COMMIT/ROLLBACK`，嵌套用 `SAVEPOINT/RELEASE/ROLLBACK TO`；`migrate` 改用它（复用同一套，不另写）；仓储暴露 `transaction(fn)`。同处补 `current > maxVersion` 的 fail-fast（S10）。各领域动作的「包在事务内」落在各自的 R 项（R07/R08/R11b/R12/R13a），不在本项重复计账。
- **删除/新增符号**：删 `migrate` 内的内联 `BEGIN/ROLLBACK`；新增 `withTransaction`、`repository.transaction`。
- **测试影响**：新增故障注入用例（`identity_event` 触发器报错 → 账号、画师状态、事件全部回滚），见 §9。
- **自证**：`rg -n "BEGIN|COMMIT|ROLLBACK|SAVEPOINT|withTransaction" src/server` → 仅 `db.js`。
- **同步点**：2（`db.js`、`repository.js`）。
- **[选择]**：嵌套用 SAVEPOINT 而非「禁止嵌套」。理由：`confirmCandidate`/`denyCandidate` 内部调用 `writeBinding`，禁止嵌套会把事务责任推回调用方并留下两条路径。替代：只在最外层入口开事务——任一新增入口漏包即回到 Q10。

### R07 绑定后置处理收口为单一函数

- **来源**：Q03；(b) 的修正部分。
- **根因**：「确认 + 纳入抓取范围」在人工改判、人工覆盖自动、新建人工绑定、`confirmArtist`、`registerArtist` 五处各写一遍；`binding.js:131` 被当作冗余，但它承担「自动绑定且画师已确认时仍须入范围」这一真实分支。
- **落点**：`src/server/identity/binding.js`。
- **改法**：新增模块内 `afterBind(repo, artistId, { confirm })`：`confirm` 为真时置 `confirmed`；随后**仅当** `status === 'confirmed'` 时 `addFetchScope`。所有绑定后置与 `confirmArtist`/`registerArtist` 改为调用它；删除四处重复的 `setArtistStatus + addFetchScope` 组合。语义与 131 等价，不删分支。
- **删除/新增符号**：删 `binding.js:95-96、109-110、125-126、131` 的重复组合；新增 `afterBind`（模块内）。
- **测试影响**：539/543/547/548 现有断言不变；新增「自动绑定 + 已确认画师入范围」「自动绑定 + 待识别不入范围」两向断言（新增，不计同步点）。
- **自证**：调用点仅 `afterBind` 1 处；`rg -n "addFetchScope" src/server/identity` 另会命中 `repository.js:158` 的定义行（`rebalanceArtist` 的 confirmed 分支也经 `afterBind`，见 R08）。
- **同步点**：1（`binding.js`）。
- **[选择]**：函数名 `afterBind` 而非 `ensureFetchable`。理由：原单写的 `ensureFetchable` 在代码中不存在（二审已核），新名按实际语义取；不含「确认」二字的函数名会掩盖它会改状态。

### R08 账号离开画师后的重算统一，三出口同一规则

- **来源**：Q07；裁定六；一审 P04/P14。
- **根因**：解绑维护原画师，两个改判分支只维护目标画师，原画师账号归零后仍是 `confirmed` 且留在抓取集合；归档不动画师状态。r2 的 `rebalanceArtist` 用「剩余>0 就 `afterBind(confirm:true)`」，会把仅有自动绑定的待识别画师错误置为已确认（违反 547(3)/554(2)）。
- **落点**：`src/server/identity/binding.js`、`src/server/identity/repository.js`。
- **改法**：新增 `rebalanceArtist(repo, artistId)`，**按原状态分支，不按剩余数决定身份**：

  ```js
  // identity/binding.js（模块内）
  function rebalanceArtist(repo, artistId, { restored = false } = {}) {
    const remaining = repo.countEffectiveAccounts(artistId);
    if (remaining === 0) {
      repo.setArtistStatus(artistId, 'pending_identity');   // 裁定六：归零回待识别
      repo.removeFetchScope(artistId);                      // 547：待识别不进集合
      return 0;
    }
    afterBind(repo, artistId, { confirm: restored });       // 裁定七：恢复回 confirmed 并入集合；其余出口不置状态
    return remaining;                                       // 非恢复出口：原待识别保持待识别，不入 scope
  }
  ```

  三个出口统一调用：`unbindAccount`（删除后）、`writeBinding` 两个改判分支（对**改判前记录的 `fromArtistId`**）、`archiveAccount`（置 `archived` 后）；恢复出口 `restoreAccount`（归档清除后）调用同一函数的 `restored` 分支；**任何分支都不删画师行**。能置 `confirmed` 的只有人工绑定（`writeBinding` 的 manual 分支）、人工确认（`confirmArtist`）与裁定七的恢复（有效账号数 > 0）——三处都经 `afterBind(confirm:true)`。
- **restoreAccount（P14 + 裁定七）**：状态改 `active` → `setAccountFirstFullDone(accountId, 0)`（561 的账号级重置，**保留**）→ 归档清除完成后调用**同一个** `rebalanceArtist(repo, artistId, { restored: true })`（与解绑/改判/归档同一入口，不另写一套；差异只在调用参数）。裁定七：恢复即按现有有效账号数重算——有有效账号（`status <> 'archived'`）即回 `confirmed` 并纳入抓取集合，仍为 0 则保持 `pending_identity`。561 的「不改画师身份」指不改写名称/DPY/画师身份属性，不禁止按账号数重算状态。
- **删除/新增符号**：删 `unbindAccount` 内联三目；补上两处改判对原画师的重算；新增 `rebalanceArtist`（模块内）、`repository.removeFetchScope`、`repository.countEffectiveAccounts`。
- **测试影响**：542/543 扩展为「原画师归零」「画师行仍在」；新增归档出口用例与「自动绑定 + 待识别 + 解绑一个账号后仍待识别」用例；`repository.test.js` 的 559 改为「多账号画师归档其一后恢复」、561 改为「归零后恢复」，见 §9。
- **自证**：`rg -n "setArtistStatus" src/server/identity` → 仅 `afterBind`（置 `confirmed`）与 `rebalanceArtist`（置 `pending_identity`）各 1 处；`rg -n "DELETE FROM artist\b|deleteArtist" src` → 0（`\b` 把匹配限定到真正的 `artist` 表删除，不误命中 `repository.js:177` 的 `DELETE FROM artist_selection` 与 `artist_fetch_scope`；S08）。
- **同步点**：3（`binding.js`、`repository.js`、`repository.test.js`）。
- **半径说明**：构成是 (乙)——重算策略唯一在 `binding.js`，`repository.js` 是唯一数据访问面，`repository.test.js` 是既有验收；不存在第二份策略实现。判据 5 的未来半径：改归零规则 → 1 文件。
- **[选择]** S4：有效账号 = `status <> 'archived'`（`pending_archive` 计入）。理由：557(3) 明确未确认期间仍保留绑定关系；裁定六把「归档」而非「待确认」列为归零出口。替代：只计 `active`——`requestArchive` 会提前把画师打成待识别，与 557(3) 相反。

### R09 删除重复的人工优先解析器

- **来源**：Q05；(e) 的修正部分。
- **根因**：`resolveBinding` 是 `writeBinding` 内人工优先选择的第二份实现，产品路径不调用，只有测试消费；测试因此验证的是一个不存在的仲裁入口。
- **落点**：`src/server/identity/binding.js`、`tests/integration/identity/binding.test.js`。
- **改法**：删除 `resolveBinding`；537 的断言改为对真实写入路径取值：`repo.listAccountsByPlatformUid(platform, uid)` 唯一一行、`binding_origin === 'manual'`、自动路径留下 `auto_skipped_manual` 事件、`countAccounts(autoArtist) === 0`。
- **删除/新增符号**：删 `resolveBinding`。
- **测试影响**：`binding.test.js:14` 与 `:43-45` 删除并改写（同用例名保留 `537` 前缀）。
- **自证**：`rg -n "resolveBinding" src tests` → 0 命中。
- **同步点**：2（`binding.js`、`binding.test.js`）。
- **[选择]**：不把「按 platform+uid 取归属」做成领域读函数。理由：Q05 的根因是同一仲裁逻辑两份实现，`writeBinding` 已是唯一仲裁入口；仓储已有 `listAccountsByPlatformUid` 只读查询，保留不动。seq 66 的只读检索**不在本轮范围**（§8 末段），本方案不为其预置领域函数、也不指定落点。替代：新建领域解析器——把 Q05 换个位置重犯。

### R10 证据强弱策略改为模块私有且不可外改

- **来源**：Q11。
- **根因**：`const` 只固定 Set 引用，导入方可 `add/delete`，策略被进程内任意代码改写；当前也无外部消费者。
- **落点**：`src/server/identity/binding.js`。
- **改法**：改为模块内 `const STRONG_EVIDENCE_KINDS = Object.freeze(['homepage_link', 'cross_link'])` + `.includes`；`classifyEvidence` 去掉 `export`（仅模块内使用）。
- **删除/新增符号**：删 `export` 两个公开面；`Set` 改冻结数组。
- **测试影响**：新增「模块不导出该策略」「`probe_new` 不被判强」断言（新增，不计同步点）。
- **自证**：`rg -n "STRONG_EVIDENCE_KINDS|classifyEvidence" src` → 仅 `binding.js` 内、无 `export`。
- **同步点**：1（`binding.js`）。
- **[选择]**：冻结数组而非冻结 Set。理由：`Object.freeze(new Set())` 不阻止 `add/delete`，是假保护。替代：导出只读视图——仍多一层公开面。

### R11a 冲突判定改为 `account` 行的派生只读（读侧单一实现）

- **来源**：Q06 的检测侧；裁定四；一审 P02/P18。
- **根因**：当前 `detectConflicts` 全表分组，与写入事实脱节；r2 改为「写时开/解持久行」，引入第二份事实与无调用方的 `reconcileConflicts`。裁定四要求「检测读 `account` 行为事实源，不依赖写入事件流」——这正好由派生实现直接满足，不需要落表，也不需要「存量灌入收尾重建」。
- **落点**：`src/server/identity/repository.js`（判定 SQL）、`src/server/identity/conflicts.js`（组装）、`tests/integration/identity/conflicts.test.js`。
- **改法**：
  1. 仓储新增 `listConflictRows({ platform, accountUid } = {})`，**返回形状契约：按 `(platform, account_uid)` 分好组的组列表**——每组 `{ platform, accountUid, members: [account 行, ...] }`，`members` 是该键下的全部有效账号行（含 `artist_id`/`display_name`/`binding_origin`/`bindingEvidence` 展示字段），组按 `(platform, account_uid)` 排序、组内按 `artist_id` 排序。一条 SQL 用 CTE 让「有效集」条件只出现一次——`WITH effective AS (SELECT … FROM account WHERE ${EFFECTIVE_ACCOUNT}), dup AS (SELECT platform, account_uid FROM effective GROUP BY platform, account_uid HAVING COUNT(DISTINCT artist_id) > 1) SELECT … FROM effective JOIN dup USING (platform, account_uid) ORDER BY platform, account_uid, artist_id`；仓储按 `ORDER BY` 的键序把扁平行折成 `members` 组（只折行、不改判定条件），带键参数时在最终 `WHERE` 加 `platform = ? AND account_uid = ?`。**判定（判定键 + 有效集 + 阈值）与分组边界只在此一处**；有效集由模块常量 `const EFFECTIVE_ACCOUNT = "status <> 'archived'"` 给出，`countEffectiveAccounts`（R08）与 `listConflictRows` 共用同一常量，不各写一份条件。
  2. `conflicts.js#detectConflicts(repo, key)` 只消费 `listConflictRows` **已分好组**的形状，逐组组装成现有输出形状（`{platform, accountUid, artists, evidence}`）：`artists`/`evidence` 直接由该组 `members` 映射，**不重新计算分组键、不再 `GROUP BY`、不按 `platform+account_uid` 自行分桶**；判定条件与组边界都不在本文件；`key` 缺省即全量。
  3. 删除 `detectConflicts` 内的 JS 分组与 `listAllAccounts` 全表遍历。
- **删除/新增符号**：删 `detectConflicts` 内的分组逻辑；新增 `repository.listConflictRows`（唯一调用方 `conflicts.js`）。
- **测试影响**：58 的五个用例改写（含真实样本 0 条、合成样本 1 条，见 R19）。
- **自证**：`rg -n "listAllAccounts" src/server/identity/conflicts.js` → 0；`rg -n "listConflictRows" src/server` → `repository.js` 定义 1 处 + `conflicts.js` 调用 1 处；`rg -n "status <> 'archived'" src/server` → 仅 `repository.js` 的 `EFFECTIVE_ACCOUNT` 常量 1 行（`countEffectiveAccounts` 与 `listConflictRows` 都引用它）。
- **同步点**：3（`repository.js`、`conflicts.js`、`conflicts.test.js`）。
- **半径说明**：构成是 (乙)——判定 SQL **与分组边界** 1 处（仓储返回分好组的 `members`，B1）、输出组装 1 处（只映射、不重算键）、既有验收 1 处；组装不含判定条件也不含分组键，因此改判定规则或分组键都只动 1 个产品文件（`repository.js`），`conflicts.js` 不参与。
- **[选择]** S5：归档账号不参与冲突判定（`status <> 'archived'`）。理由：G-CAND-63 的判定键是「同时有效绑定」，557(3) 下 `pending_archive` 仍有效、`archived` 已退出（裁定六把归档列为归零出口）。替代：所有行一律参与——归档一个冲突账号后提醒仍在，与裁定六相反。

### R11b 写入完成即判定，并随响应返回

- **来源**：裁定五；一审 P09/P17。
- **根因**：r2 声称「写入即产生 open 行」，但产品 `writeBinding` 遇同 platform+uid 只做 reassign/跳过，不会新增第二画师行；只有测试直写仓储才能造出冲突。把「产品写入能产生冲突」写成事实是虚构。
- **落点**：`src/server/identity/binding.js`、`tests/integration/identity/repository.test.js`。
- **改法**：
  1. 四个写入动作在完成后按本次键调用 `detectConflicts(repo, { platform, accountUid })`，并把结果作为 `conflicts` 随响应返回（裁定五「完成即判定并随响应返回」）。触发点见 §5.1。
  2. 账号类写动作的返回统一把账号行嵌在 `account` 下（与 `renamePlatformAccount` 已有的 `{account, standardName}` 一致，Q09「同一函数同一形状」的同向收口）：
     - `writeBinding` → `{ skipped, account, created, conflicts }`（`conflicts` 字段仅出现在五个触发点分支的返回上；三个跳过分支不带该字段）
     - `unbindAccount` → `{ removed, artistId, remaining, conflicts }`
     - `requestArchive` → `{ account }`（不改有效集，不判定）
     - `archiveAccount` → `{ account, conflicts }`
     - `restoreAccount` → `{ account, artist }`（裁定五未列恢复，见 S13）
- **删除/新增符号**：无删除；新增 `conflicts` 返回字段与统一的 `account` 包装。
- **测试影响**：`repository.test.js:139,147` 的 `pending.status`/`archived.status` 改为 `pending.account.status`/`archived.account.status`；新增「绑定/改判/解绑/归档的响应携带本次键判定结果」断言（新增，不计）。
- **自证**：`rg -n "detectConflicts" src/server` → `conflicts.js` 定义 1 处 + `binding.js` 的调用（`writeBinding` 三个写分支、`unbindAccount`、`archiveAccount`）+ `routes.js` 的 GET 1 处；`rg -n "conflicts:" src/server/identity/binding.js` → 5 处（即上述五个返回对象的 `conflicts` 字段）。
- **同步点**：2（`binding.js`、`repository.test.js`）。
- **边界**：不声称「产品写入会产生冲突」，也**不声称「改判会解除冲突」**。`writeBinding` 的改判只调 `reassignAccount` 改账号归属、不减少重复键行：改判到已占有该键的第二画师会撞 `account` 的 `UNIQUE (artist_id, platform, account_uid)`、整事务回滚、原行不动；改判到尚未占有该键的第三画师则该键仍在两个画师下、冲突数仍为 1。只有**人工解绑**（删去该键下其中一行）或归档退出有效集才使冲突数下降。冲突正例来自裁定四允许的存量行（R19），不新增自动合并（S03）。

### R11c 改判事件改名并补承接断言

- **来源**：Q06 的留痕侧；一审 P11。
- **根因**：`binding_conflict` 事件记录的是「人工改判」，不是冲突；冲突判定改为派生后，该事件与冲突状态再无关系，名字会误导读者把事件流当冲突事实源。
- **落点**：`src/server/identity/binding.js`、`tests/integration/identity/binding.test.js`。
- **改法**：`writeBinding` 人工改判分支的 `addEvent('binding_conflict', ...)` 改为 `addEvent('binding_reassigned', ...)`；`binding.test.js:155` 的 `listEvents('binding_conflict')` 改为 `listEvents('binding_reassigned')`，断言仍为 1，保留 543「改判留痕」语义。
- **删除/新增符号**：事件 kind 改名 1 处。
- **测试影响**：`binding.test.js:155` 改写。
- **自证**：`rg -n "binding_conflict" src tests` → 0 命中；`rg -n "binding_reassigned" src tests` → `binding.js` 1 处 + `binding.test.js` 1 处。
- **同步点**：2（`binding.js`、`binding.test.js`）。
- **[选择]** S12：改名而非保留旧名。理由：事件名与它记录的事实不符会让后续读者把事件流当冲突来源（正是 r2 的错误）。替代：保留 `binding_conflict`——留一个与派生判定无关的「冲突」字样。

### R12 PATCH 分派收回身份领域

- **来源**：Q01；(d)。
- **根因**：路由用 `if` 链决定字段竞争顺序、状态到动作的映射与不支持变更的处理；同时传 `displayName` 与 `status` 时只改名，`status` 被静默吞掉，且该分派无法被领域调用复用。
- **落点**：`src/server/identity/routes.js`、`src/server/identity/binding.js`。
- **改法**：领域新增 `applyAccountChange(repo, accountId, body)`：先判定变更种类——`status` 与 `displayName` 同时出现 → `badRequest('ambiguous_account_change')`；只有 `status` → 按 `pending_archive`/`archived`（需 `confirmArchive === true`）/`active` 分派；只有 `displayName` → 改名；都没有或状态值不认识 → `badRequest('no_supported_change')`。分派用模块内映射表，路由只保留 `requireId` 后一行调用。整个调用包在 `repo.transaction` 内。
- **删除/新增符号**：删路由内的 `if` 链与 `requireAccount` 预检；新增 `applyAccountChange`、模块内 `ACCOUNT_CHANGES`。
- **测试影响**：新增「混合变更 400」「未知状态 400」「归档未确认 400」（新增，不计）；现有测试无 PATCH 用例，故没有既有断言需要改写。
- **自证**：`rg -n "body\?\.(status|displayName)" src/server/identity/routes.js` → 0 命中；`rg -n "ACCOUNT_CHANGES" src/server` → 仅 `binding.js`。
- **同步点**：2（`routes.js`、`binding.js`）。
- **[选择]** S6：混合变更返回 400 而非按固定顺序全部执行。理由：556/557/559 是三条独立动作，原件未定义组合语义；顺序执行会把「吞掉一个变更」换成「悄悄多做一个变更」。替代：按 `status` 优先执行并忽略 `displayName`——即现状缺陷的镜像。

### R13a 字段有效性只在领域判一次，并归一化显示名

- **来源**：Q02；(c) 的修正部分；一审 P09/P19。
- **根因**：POST 的三字段在路由 `requireFields` 与领域 `binding_fields_required` 各判一次且集合不等价（原值 vs 转换后）；路由的 `String()` 强转把类型错误推迟到查询返回空，`displayName: null` 还会进 `NOT NULL` 列。
- **落点**：`src/server/identity/routes.js`、`src/server/identity/binding.js`、`tests/integration/identity/routes.test.js`。
- **改法**：删除 `requireFields`；`writeBinding` 入口做唯一一次归一化 + 校验（`normalizeBindingInput`）：**只归一化用户可填的四个业务字段**——`artistId` 必须为整数且 >0、`platform`/`accountUid` 必须为非空字符串，否则 `binding_fields_required`；**不做隐式类型转换**（`Number()`/`String()` 都会把类型错误推迟）；`displayName` 是显示字段，`null`/`undefined → ''`，其余 `String()`。`evidence` 由领域路径（`autoAssociate` / `confirmCandidate`）在服务端内部产生，不经请求体透传；`writeBinding` 内部仍接受 `evidence` 参数（编解码在仓储，见 R05），不参与归一化/校验。**`normalizeBindingInput` 不读取、不归一化、不回写 `origin`**：`origin` 是 `writeBinding` 的**服务端参数**，与请求体无关——人工端点（`POST /api/accounts`、`confirmCandidate`、`denyCandidate` 独立建档）由服务端指定 `origin: 'manual'`，自动路径 `autoAssociate` 指定 `origin: 'auto'`。**保留「人工端点由服务端指定 `origin:'manual'`」这一边界**：路由只透传用户可填字段白名单 `{artistId, platform, accountUid, displayName}`，请求体中的 `evidence` 被丢弃，**不读 `body.origin`、不透传整包 `body ?? {}`**（现 `routes.js:69` 的 `origin: 'manual'` 不改；S01）。PATCH 删除 `requireAccount` 预检，四个动作各自保留一次存在性检查（`requireAccount` 仍是唯一实现，见 R13b）。
- **删除/新增符号**：删 `routes.js#requireFields` 与 POST 分支的三处 `Number()`/`String()`；新增 `writeBinding` 内 `normalizeBindingInput`。
- **测试影响**：`routes.test.js:82-84` 的错误码由 `artistId_required` 改为 `binding_fields_required`；新增 PATCH 读取次数断言：成功路径 `getAccount` **恰 2 次**（1 次存在性检查 + 1 次结果读取），路由层 0 次；404 路径 1 次（用计数仓储包装，新增用例不计同步点）；新增反例断言「`POST /api/accounts` 传 `origin:'auto'` 时，落库 `binding_origin` 仍为 `manual`、画师 `status === 'confirmed'`」——证明人工端点的 origin 由服务端指定、不受请求体左右（S01）。
- **自证**：`rg -n "requireFields" src` → 0；`rg -n "getAccount" src/server/identity/routes.js` → 0；`rg -n "Number\(body\.|String\(body\." src/server/identity/routes.js` → 0；`rg -n "body\??\.origin|body\.origin" src/server/identity/routes.js` → 0（路由不读 `body.origin`；S01）。
- **同步点**：3（`routes.js`、`binding.js`、`routes.test.js`）。
- **半径说明**：构成是 (乙)——删除点 / 唯一实现 / 验收面；改后字段有效性只有 1 处实现。
- **[选择]**：`platform` 只接受非空字符串、`artistId` 只接受数字。理由：平台标识在全部用例与规则里是字母代码；原 `String(body.platform)` 会把数字悄悄转成 `"1"`，`Number(true)` 会得到 1 并绑定到 1 号画师。替代：继续强转——把类型错误推迟到查询返回空。

### R13b 账号存在性守卫与错误构造收到中性模块（消除 binding ↔ names 循环）

- **来源**：Q02；(c)；一审 P10。
- **根因**：r2 让 `applyAccountChange`（binding）调用 `renamePlatformAccount`（names），又让 names 用 binding 的 `requireAccount`，形成 `binding → names → binding` 循环；`badRequest`/`notFound` 在 routes/binding/names 各有一份。
- **落点**：新增 `src/server/errors.js`、`src/server/identity/account-guard.js`；改 `routes.js`、`binding.js`、`names.js`。
- **改法**：
  - `errors.js`：`badRequest(message)`、`notFound(message)`（仍带 `err.status`，与 `http.js` 的 `err.status ?? 500` 对齐），无 import。
  - `account-guard.js`：`requireAccount(repo, accountId)`，唯一存在性检查实现，只 import `errors.js`。
  - `names.js`：`renamePlatformAccount` 改用 `requireAccount`；`falsifyAlias`/`restoreAlias` 用 `notFound('name_not_found')`；**不 import `binding.js`**。
  - **名称域五个复合写入函数的原子边界（S02 / R2-01 收口）**：`names.js` 中 `applyArtistNames`（多次 `upsertPlatformName` + `setCurrentName`）、`renameArtist`（`setCurrentName` 底层多写）、`renamePlatformAccount`（`updateAccount` 显示名 + `addName` 曾用名别名 + `upsertPlatformName` 平台别名 + `setCurrentName` 标准名重算 + 事件）、`falsifyAlias`（`setAliasFalsified` + `addEvent`）、`restoreAlias`（`setAliasFalsified` + `addEvent`）**全部在名称领域内部各自整体包进同一个 `repo.transaction(...)`**——复用 §6.1 唯一 `withTransaction`（R06），不新增第二套事务实现；不只靠 HTTP 层 `applyAccountChange`（R12）的外事务包裹，`names.test.js:16/33/43/79` 的直接领域调用也原子。HTTP 路径与该内层事务嵌套，由 §6.1 的 SAVEPOINT 处理。事务只落在名称域内部，不下放到测试或路由层。§6.2 事务表为这五个函数各列一行（不合并为「名称域操作」一行）、§6.3 / §9.2 R06 补「直接领域调用 + 事件写失败 → 状态与事件同步回滚」与「改名插名失败 → `currentName` 保持旧值」验收断言。
  - `binding.js`：把 `requireAccount` 移入 `account-guard.js`、删本地 `badRequest`/`notFound`，改 import 上述两模块；`applyAccountChange` 可 import `names.js`（单向）。路由侧的 `requireAccount` 预检已在 R13a 删除。
  - `routes.js`：删本地 `badRequest`，改 import `errors.js`。
- **删除/新增符号**：删 routes/binding 各自本地 `badRequest`、`notFound`、`requireAccount` 副本；新增 2 个中性模块（均有调用方：`errors.js` 被 3 个文件调用，`account-guard.js` 被 `binding.js` 与 `names.js` 调用）。
- **测试影响**：无既有断言改动（错误码与文案不变）。
- **自证**：`rg -n "new Error\('(account|artist|name)_not_found'\)" src` → 0；`rg -n "from './binding.js'" src/server/identity/names.js` → 0；`rg -n "^import" src/server/identity/names.js src/server/identity/binding.js src/server/identity/account-guard.js src/server/identity/conflicts.js src/server/identity/routes.js src/server/errors.js` 的预期图：`errors` 无 import；`account-guard → errors`；`names → {errors, account-guard}`；`binding → {errors, account-guard, names, conflicts}`；`conflicts` 无 import；`routes → {binding, names, conflicts, errors}`——无环。（路径逐一列全，不用 `{a,b}.js` 花括号展开：PowerShell 不展开该写法，原命令原样执行会 ParserError；S07。）
- **同步点**：3（`routes.js`、`binding.js`、`names.js`；两个新文件不计）。
- **半径说明**：构成是 (乙)——三处都是**删除本地重复实现**，改后错误构造 1 处、存在性判定 1 处；判据 5 的未来半径由 3 降为 1。拆提交无收益（两半各自仍触及 2—3 个文件，且错误构造必须先落地才能被三处引用）。

### R14 清理无产品消费者的公开面

- **来源**：Q12；(e) 的修正部分。
- **根因**：四个公开面与一个测试助手没有现实消费者，先替不存在的调用方定契约；其中 `bindingSnapshot` 是纯测试快照却放在产品域。
- **落点**：`conflicts.js`、`web/shell/api.js`、`web/shell/routes.js`、`web/shell/theme.js`、`tests/integration/identity/conflicts.test.js`。
- **改法**（逐个判定，不打包）：

  | 符号 | 处理 | 依据 |
  |---|---|---|
  | `repository.listFetchScope` | 删 | 无调用方；已由 R03 计账（本项不重复计） |
  | `repository.setArtistFirstFullDone` | 删 | 同 R03 |
  | `repository.listSelection` | **保留** | 12 的「多选」与 SUP-11/13 的勾选集合快照需整体读取 |
  | `repository.getFetchScope` | **保留** | 543/547/554/559/561 的状态断言对象；B04 调度侧将消费（跨批接缝） |
  | `repository.listEvents` | **保留** | 537/538/539/543 留痕断言与审计读取 |
  | `conflicts.bindingSnapshot` | 移出产品 | 纯测试助手，迁入 `tests/integration/identity/_fixture.js` |
  | `web/shell/api.js`（`api.get/post`） | 删文件 | 无消费者；M5 建首个消费者时按 R16 口径重建 |
  | `web/shell/routes.js`（`openTarget`） | 删文件 | 无消费者；121/123 深链在 M5 建面时按 §5.4 重建 |
  | `web/shell/theme.js#setDark` | 删函数 | 无消费者；明暗切换在 B05 建面时重建 |

- **删除/新增符号**：删 2 个文件、1 个函数、1 个领域导出；`bindingSnapshot` 落到测试夹具。
- **测试影响**：`conflicts.test.js` 改从夹具导入快照助手。
- **自证**：`rg -n "listFetchScope|setArtistFirstFullDone|bindingSnapshot|openTarget|setDark|export const api" src tests` → **允许命中**：`_fixture.js` 的 `bindingSnapshot` 定义、`conflicts.test.js` 的 `import` 行与 4 个 `bindingSnapshot(repo)` 调用行（`conflicts.test.js:40/44/59/61`，只读快照验收的合法消费者）；其余符号 0 命中，产品域 `conflicts.js` 不再导出 `bindingSnapshot`（S09）。
- **同步点**：3（`conflicts.js`、`web/shell/theme.js`、`conflicts.test.js`；两个文件删除不计）。
- **半径说明**：构成是 (丙)——三个**互不相关**的公开面（领域快照、主题函数、测试导入），不是同一事实；判据 5 不适用。每删一个都是 1 个文件。
- **[选择]** S8：删除而非保留到 M5。理由：Q12 要求移除无现实消费者的可选公开面；M5 建面时消费者与契约同时出现，重建成本 3 个小文件，低于长期维护一个无人验证的封装。替代：保留并在 M5 接上——Q12 不通过。**方案层同步**：`construction-plan.md` §2.5 的文件清单与 §5.4 的 `openTarget` 条目需主控改行（本文件不越权改，见 §11.3）。

### R15 收窄配置与静态文件的过宽回退

- **来源**：Q13。
- **根因**：`readFileSync` 的 `catch {}` 把权限、目录类型等读失败都变成「配置缺失 → 默认值」；`statSync` 的 `catch {}` 把非「不存在」的失败变成 404，掩盖真实故障。
- **落点**：`src/server/config.js`、`src/server/http.js`。
- **改法**：`config.js` 只在 `err.code === 'ENOENT'` 时返回 `{}`，其余抛出带文件路径与错误码的 `Error`；`http.js` 只在 `ENOENT`/`ENOTDIR` 时落到 404，其余交回外层错误通道（现有 `err.status ?? 500`）。
- **删除/新增符号**：删两处空 `catch`；无新增导出。
- **测试影响**：新增「配置路径是目录 → 抛错」用例；静态侧新增「父路径是文件 → ENOTDIR → 404」用例（新增，不计）。
- **自证**：`rg -n "catch \{" src/server` → 0 命中（所有 catch 都绑定 `err`）。
- **同步点**：2（`config.js`、`http.js`）。
- **[选择]**：`EACCES` 分支不做用例。理由：Windows 下无法可移植地构造权限失败；该分支由单一 `throw` 表达，不构造等价于不虚构测试。

### R16 成功响应解析失败保持失败

- **来源**：Q14。
- **根因**：通用客户端把 `res.json()` 的解析失败降级为 `null`，并在 `res.ok` 时当成功返回；服务端成功路径恒为 `sendJson`，不存在「成功空响应」契约。
- **落点**：`src/web/shell/api.js`（随 R14 删除）。
- **改法**：文件删除即根因消除；同时把重建约束写死为方案条款：**该客户端只在出现真实消费者时创建；成功路径的 JSON 解析失败必须抛出，不得回退为 `null`；错误路径才允许读 `{error}` 并回退到 `http_<status>`**。M5 重建时按此实现并附「200 + 非法 JSON → 抛错」用例。
- **删除/新增符号**：删 `api` 对象与 `request`。
- **测试影响**：删除期无测试引用；重建期新增上述用例（§9 记为待建）。
- **自证**：`rg -n "catch\(\(\) => null\)|\.catch\(\(\)" src/web` → 0 命中。
- **同步点**：0（删除文件不计）。
- **[选择]**：以删除代替就地修 `catch`。理由：无消费者的封装无法用真实调用验证契约，修好的 `catch` 仍是未被验证的代码；删除后由首个消费者带着用例重建。替代：保留并只改 `catch`——Q12 仍不过。

### R17 名称检索合并为一份实现（两侧字段范围分别按 02 断言）

- **来源**：Q08；(f) 的保留要求；一审 P12。
- **根因**：侧栏在 `artist-panel/query.js` 用 JS `includes` 过滤当前名/曾用名/平台名，身份域在 `repository.searchArtists` 用 SQL 搜名称表；两份匹配语义需同步。实测「只有 D 平台名、尚无账号」的画师：`searchArtists` 命中、`listArtistPanel` 不命中。
- **落点**：`src/server/identity/repository.js`（SQL）、`src/server/artist-panel/query.js`（消费方）。
- **改法**：`repository.searchArtists` 改为单条 SQL，只查 `artist_name`（`is_falsified = 0`，全部 kind），条件 `LIKE '%term%' ESCAPE '\'`，去掉冗余的 `n.name = ?`；`names.searchArtists` 保持现有返回形状；`query.js` 删除本地 JS 过滤，改为 `searchArtists(repo, needle)` 取命中 id 集合再筛行。
- **删除/新增符号**：删 `query.js` 的三段 `includes` 过滤；`repository.searchArtists` 的 SQL 重写。
- **测试影响**：550/563/564 的现有断言不受影响；新增「任意位置子串」「拉丁字母大小写不敏感」「已证伪 0 命中」用例（新增，不计）。
- **自证**：`rg -n "includes\(needle\)" src` → 0；`rg -n "LIKE" src/server` → 仅 `repository.js` 的 `searchArtists`；`rg -n "searchArtists" src/server` → repository（SQL）、names（整形）、query（消费）三处，语义只有一份。
- **同步点**：2（`repository.js`、`query.js`）。
- **验收口径（P12）**：02 没有「侧栏筛选结果与搜索框候选命中同一集合」的规则（`rule-lookup-q06-q08.md` C1 结论：未命中）。因此**不写「同集合」断言**，两侧分别按 02 的字段范围断言：
  - 侧栏普通筛选：字段范围为画师名称/列表名/有效别名，不含账号/UID（G-CAND-72、G-CAND-366）——断言「账号 UID 不命中」；
  - 身份检索：当前名、曾用名、有效别名，结果为当前名且不重复建档（GM-090、GM-243、GM-294）——断言「旧名命中同一画师、显示当前名」。
  两侧共用的只有**匹配语义**（任意位置连续子串、拉丁字母大小写不敏感、已证伪排除），这也是 Q08 要求消除的重复。
- **[选择]** S7：检索范围只取 `artist_name`（全部 kind，排除 `is_falsified = 1`），**不并入 `account.display_name`**。理由：G-CAND-72/366 明写侧栏字段为名称/列表名/别名且不含账号/UID，GM-090/243/294 同向；平台显示名在 541（`applyArtistNames`）与 556（`renamePlatformAccount`）写入时已作为 `kind='platform'` 进入 `artist_name`，不需要第二条通道。可观察后果：仅经 `POST /api/accounts` 直接添加、从未改名的账号显示名，侧栏不再命中（改前命中）。替代：`UNION account.display_name`——把账号字段带进侧栏筛选，超出 02 的字段范围，且同一显示名在 `artist_name` 与 `account` 两处各有一份。
- **[选择]**：`artist_name` 的全部 kind 参与、只排除 `is_falsified = 1`。理由：G-CAND-78 排除的是已证伪别名，不是 `former`/`platform`。

### R18 测试断言与产品事实解耦

- **来源**：Q15；一审 P01/P16。
- **根因**：绑定入口测试冻结整张路由表；seq 56（G-CAND-61）的「不新增封面/保留身份管理」测试硬绑账号创建端点（并曾写成无对应操作的「删除封面」快照）；迁移版号在 `db.test.js` 四处硬编码。
- **落点**：`tests/integration/identity/routes.test.js`、`tests/integration/identity/schema-negative.test.js`（`db.test.js` 的版本改动归 R01，落 G1）。
- **改法**：
  1. `routes.test.js` 删整表 `deepEqual`，改为定向断言：
     - **人工绑定到已有画师的写入端点恰为** `POST /api/accounts` 与 `POST /api/binding-candidates/:id/confirm`（裁定一的两处入口，**本批仅指这两个 HTTP 端点；对应界面文件本批未建，见 B2**）；该集合的机械依据是「两条路径存在」+「平行绑定路径 0 命中」+「`deny` 行为断言」三者合取，不按路径名猜语义；
     - 平行绑定路径正则 0 命中（`bindings|links|merges|identify-requests`）；`POST /api/artists` 0 命中；
     - `deny` 分支负向断言：`denyCandidate(id, { createIndependentArtist: true })` 后，`listAccountsByPlatformUid(platform, uid)` 唯一一行的 `artist_id === result.artistId` 且 `result.artistId !== candidate.artist_id`，候选原画师账号数不变——否认后的独立建档不是第三条人工绑定入口；
     - `POST /api/identify` 单列为**自动路径**（强证据自动关联），不计入人工入口集合。
  2. `schema-negative.test.js:65` 的 seq 56（G-CAND-61）测试**不再钉任何绑定端点身份**，并删除「删除封面前后快照」这类无对应可执行操作的运行时断言（本产品无「删除封面」动作）。按验收计划三子项改写为可执行断言（判据回 seq 56 原文，不在此复述）：
     - **(1) 静态枚举 0 命中**：schema 无固定代表作品/用户指定封面列、web 无指定封面入口控件——搜索式断言 `rg -n "cover|representative|代表作品|指定封面" src/server/db/migrations src/web` → 预期 0 命中；
     - **(2) 列表与身份管理仍存在（清单式断言，用已有能力、不新增端点）**：画师列表能力由 `src/server/artist-panel/query.js` 的 `listArtistPanel(repo)`（领域读模型，入口在 M5）提供——断言其返回的 `artists` 中存在该画师行（含 `name`/`status`/`accounts`）；身份管理由两类**已存在**端点提供——`PATCH /api/accounts/:id`（改名、`status:'pending_archive'` 待归档，各返回 2xx 且读回生效）与 `GET /api/identity/conflicts`（seq 58 只读呈现）；逐项断言。**本批无画师列表 HTTP 端点；列表能力属 `artist-panel/query.js`，本批不为此新增端点。** 该清单落在 `routes.test.js`（端点存在性由其单独负责，S05），`schema-negative.test.js` 仍保持 `/api/` 0 命中；
     - **(3) 不复用本条恢复分类/重点标记/单图收藏**：不新增分类/重点标记/单图收藏字段或端点——搜索式断言 `rg -n "category|featured|favorite|分类|重点标记|单图收藏" src/server/db/migrations src/server/identity src/web` → 预期 0 命中。
     (1)(3) 的 0 命中枚举落在 `schema-negative.test.js`，删去所有路径常量与「快照/事件计数前后相等」的运行时虚构；本文件不再出现 `POST /api/accounts` 或候选 confirm 端点（S05 / R2-03）。
  3. `db.test.js` 用一处 `expectedVersion()`（读迁移目录最大编号）替换四处 `6`（随 R01 落 G1）。
- **删除/新增符号**：删整表白名单、删端点耦合断言、删四处字面量。
- **测试影响**：见 §9；净 seq 覆盖不变。
- **自证**：`rg -n "assert\.deepEqual\(keys" tests` → 0；`rg -n "version, 6|equal\(version, 6|second, 6|third, 6" tests` → 0；`rg -n "r\.path === '/api/accounts'" tests/integration/identity/schema-negative.test.js` → 0；`rg -n "/api/" tests/integration/identity/schema-negative.test.js` → 0（seq 56 测试不再出现任何端点路径；(2) 的清单式断言在 `routes.test.js`，S05）；`rg -n "删除封面" tests` → 0（无任何运行时「删除封面」断言；R2-03）。
- **同步点**：2（`routes.test.js`、`schema-negative.test.js`）。
- **半径说明**：构成是 (丙)——两个互不相关的测试耦合点（路由表冻结 / 端点硬绑），判据 5 不适用；产品文件 0 改动。
- **[选择]** S2：版本期望从目录推导而非产品导出常量。理由：产品不应为测试新增公开面（Q12 同向）；目录即唯一事实源。

### R19 冲突夹具：真实样本与合成样本分开

- **来源**：Q06；裁定四；一审 P03。
- **根因**：原夹具以「该形态无法由 `writeBinding` 造出」为由自造「导入/历史」前提；r2 又把真实样本 `P[MeioN] → meion | niliu_chahui` 写成「同一 P 站账号同时挂在两条画师记录」并自造 UID `900001`——真实样本是**同平台同名、不同 UID**，按判定键根本不构成冲突。
- **落点**：`tests/integration/identity/_fixture.js`、`tests/integration/identity/conflicts.test.js`。
- **改法**：拆成两个夹具。
  1. `sameNameDifferentUidFixture`（真实样本等价）：平台 `p`、显示名 `MeioN`、两名画师 `meion` 与 `niliu_chahui`，两条账号 UID 用夹具本地标识 `uid-a` / `uid-b`，注释写明「样本未提供 UID，此值为夹具本地标识，不代表真实值」；两条都经 `seedBinding`（产品写入路径）。断言 `detectConflicts(repo).length === 0`。
  2. `syntheticSameUidFixture`（合成冲突）：同平台 + **同一** UID 挂在两个画师；第一条经 `seedBinding` 带强证据，第二条经 `repo.addAccount` 直写（代表裁定四允许的存量/导入形态）。注释写明「**合成，不是用户样本**；第二条按存量形态经仓储直写，不是绑定入口」。断言 1 条冲突、两名画师、证据含 `homepage_link`。
- **删除/新增符号**：`conflictFixture` 拆为上述两个；`CONFLICT_EVIDENCE` 保留并用于合成夹具；`bindingSnapshot` 由 R14 迁入本文件。
- **测试影响**：58 的五个用例改写为使用合成夹具；新增真实样本用例（0 条冲突）；合成样本断言 1 条冲突后，新增「改判到已占有该键的第二画师 → 撞 UNIQUE、事务回滚、原行不动」「改判到新第三画师 → 该键仍挂两画师、冲突数仍 1」「**人工解绑**其中一行 → 该键 0 条且不复活」三组断言，见 §9。夹具与 R19 断言同步：合成夹具另备双键变体以覆盖 B1 的「两键同时存在返回两条」。**不新增自动合并**（S03）。
- **自证**：`rg -n "导入/历史|无法由 writeBinding 造出" tests` → 0；`rg -n "MeioN|meion|niliu_chahui" tests` → 仅真实样本夹具；`rg -n "900001" tests` → 0；`rg -n "[A-Za-z]:\\\\" tests` → 0（无绝对路径）。
- **同步点**：2（`_fixture.js`、`conflicts.test.js`）。
- **[选择]**：正例取裁定四允许的存量形态。理由：在人工优先仲裁下，产品写入不会产生跨画师重复键；硬造产品侧正例就是重犯 Q06。替代：保留 r2 的「真实样本 + 占位 UID」——把不同 UID 写成同一账号，属虚构。

## 3. schema 专节

### 3.1 001 完整列清单（合并 005/006 后；不建 `identity_conflict`）

```sql
-- 身份域基线（B03 / M1）：一次建全，不再由后续迁移补列。
CREATE TABLE artist (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending_identity'
    CHECK (status IN ('pending_identity','confirmed'))            -- 547/554/裁定六
);
CREATE TABLE artist_name (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'alias'
    CHECK (kind IN ('current','former','platform','alias')),       -- 541/562/563/564
  source TEXT NOT NULL DEFAULT 'manual',                           -- 72
  is_falsified INTEGER NOT NULL DEFAULT 0
    CHECK (is_falsified IN (0,1)),                                 -- 72
  UNIQUE (artist_id, name)
);
CREATE TABLE account (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,                                       -- 556
  display_name TEXT NOT NULL DEFAULT '',                           -- 556
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','pending_archive','archived')),     -- 557/558/559
  binding_origin TEXT NOT NULL DEFAULT 'manual'
    CHECK (binding_origin IN ('manual','auto')),                   -- 537/538
  first_full_done INTEGER NOT NULL DEFAULT 0
    CHECK (first_full_done IN (0,1)),                              -- 544/553/561
  binding_evidence TEXT NOT NULL DEFAULT '[]',                     -- 58/539
  UNIQUE (artist_id, platform, account_uid)                        -- 551
);
CREATE INDEX account_platform_uid ON account (platform, account_uid);   -- 66/58 的按键读
CREATE TABLE binding_candidate (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,                                      -- 548（NOT NULL 恢复）
  platform TEXT NOT NULL,                                          -- 548
  account_uid TEXT NOT NULL,                                       -- 548
  display_name TEXT NOT NULL DEFAULT '',
  evidence TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','denied'))             -- 548/549
);
CREATE UNIQUE INDEX binding_candidate_pending_unique
  ON binding_candidate (artist_id, platform, account_uid) WHERE status = 'pending';  -- 540/548
CREATE TABLE artist_selection  (artist_id INTEGER PRIMARY KEY);    -- 12/568
CREATE TABLE artist_fetch_scope (artist_id INTEGER PRIMARY KEY);   -- 543/547/568（无 first_full_done）
CREATE TABLE society          (id INTEGER PRIMARY KEY);            -- 472/474/476/477
CREATE TABLE society_relation (id INTEGER PRIMARY KEY);            -- 476—478
CREATE TABLE identity_event (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
```

- **无 `identity_conflict` 表**：冲突是 `account` 行的派生事实，落表会产生第二份可能不一致的表示（R04）。
- `account_platform_uid` 索引的唯一用途是按键读 `account`（`writeBinding` 每次写都查 `listAccountsByPlatformUid`，R11a 的按键判定也走它），不是为冲突表服务。

### 3.2 002—004 保留的理由与不动边界

- 002 建归属/参与/审核/建议 5 表，003 建账号健康 4 表，004 建本地图库 4 表；三份是**不同域**的预建结构，不是同一身份表的连续修补，与 005/006 性质不同。
- 这 13 张表当前无业务读写者，由 `db.test.js` 的表清单冻结；它们服务 B04/B05/B06 的规则组（构造计划 §4 表归属列），删掉会把「域边界」并进身份域。
- **不动边界**：002—004 本次逐字节不改；不合并编号、不改表名、不加列。整改后迁移文件集为 `001_identity.sql`、`002_attribution.sql`、`003_account_health.sql`、`004_library.sql` 四份。

### 3.3 三列 NOT NULL 与既有唯一索引

- `binding_candidate(artist_id, platform, account_uid)` 三列 `NOT NULL`；`display_name`/`evidence`/`status` 保持默认值，使既有 `addCandidate` 调用不需要改签名。
- `binding_candidate_pending_unique` 是部分唯一索引（`WHERE status = 'pending'`），与非空约束共同保证「同一账号对不重复入队」（540/548），不新增第二条唯一性表达。

### 3.4 迁移版本与本地库

- 迁移文件集变为 001—004，`PRAGMA user_version` 最大值为 4；`db.test.js` 的期望值由 `expectedVersion()` 从目录推导（R18），产品侧不导出常量。
- `db.js` 在 `current > maxVersion` 时抛错（库比代码新），避免静默降级（[选择] S10）。
- **操作步骤**：整改后首次运行前删除 `.data/r275.db`（现为 v4 开发库，`.gitignore` 已排除）。该库早于 005/006，若不删，`user_version = 4` 会让新的 001 被跳过而缺列——这是本次唯一的破坏性操作，流程见 §10.1 G0。
- 测试全部使用 `mkdtemp` 临时库，不受影响。

## 4. 状态模型专节

### 4.1 两个值域（分开列出，不共用字符串）

| 载体 | 列 | 取值 | 语义 | 显示文案 |
|---|---|---|---|---|
| 画师 | `artist.status` | `pending_identity` | 身份未确认（547/554；裁定六的归零落点） | 「待识别」 |
| 画师 | `artist.status` | `confirmed` | 身份已确认（543/547(3)） | 无独立标签 |
| 账号 | `account.status` | `active` | 正常（559） | 正常色 |
| 账号 | `account.status` | `pending_archive` | 永久注销待人工决定归档（557/558） | 「账号待确认」 |
| 账号 | `account.status` | `archived` | 已归档（557/559） | 已归档态 |

- 两个值域**字符串不相交**，各自有 `CHECK` 约束；`artist.status` 写 `pending_archive` 必须被数据库拒绝，反之亦然（裁定六「在数据与显示上分开」）。
- 「账号待确认」**不落画师列**：它由 `account.status === 'pending_archive'` 派生，画师行只带布尔 `pendingArchive`（`artist-panel/query.js`）。
- 二者可同时为真（画师待识别 + 某账号待确认），此时是两个独立标签、两套文案，不得合并成一个状态或互相替代。

### 4.2 三出口与恢复统一到一个领域操作（单一函数，恢复走 `restored` 分支）

```js
// identity/binding.js（模块内）
function rebalanceArtist(repo, artistId, { restored = false } = {}) {
  const remaining = repo.countEffectiveAccounts(artistId);
  if (remaining === 0) {
    repo.setArtistStatus(artistId, 'pending_identity');   // 裁定六：归零回待识别
    repo.removeFetchScope(artistId);                      // 547：待识别不进集合
    return 0;
  }
  afterBind(repo, artistId, { confirm: restored });       // 裁定七：恢复回 confirmed 并入集合；其余出口不置状态
  return remaining;                                       // 非恢复出口：原待识别保持待识别，不入 scope
}
```

| 出口 | 调用点 | 调用时机 |
|---|---|---|
| 解绑最后一账号 | `unbindAccount` | `repo.deleteAccount(accountId)` 之后 |
| 改判迁走最后一条 | `writeBinding` 两个改判分支 | `repo.reassignAccount(...)` 之后，对**改判前记录的 `fromArtistId`** |
| 归档 | `archiveAccount` | `repo.updateAccount(id, {status:'archived'})` 之后 |
| （恢复） | `restoreAccount` | 归档清除（`repo.updateAccount(id, {status:'active'})`）与 `setAccountFirstFullDone(id, 0)` 之后，调用**同一** `rebalanceArtist(..., { restored: true })`，不另写一套 |

- 三出口与恢复**全部在 R06 事务内**；`rebalanceArtist` 不删画师行，全仓也不存在 `deleteArtist` 或 `DELETE FROM artist`。
- **状态只由两处改写**：`afterBind(confirm:true)` 置 `confirmed`（人工绑定、人工确认与裁定七的恢复调用）、`rebalanceArtist` 归零置 `pending_identity`。自动绑定（`origin:'auto'`）不置 `confirmed`（547(3)/554(2)）。
- 归零时同步移出 `artist_fetch_scope`：547 规定待识别不进抓取集合，状态回「待识别」后仍留在集合内即自相矛盾。该移除是 547 + 裁定六的推论，不新增状态位。
- **恢复的读法（已由用户裁定七定）**：恢复先清除归档（账号回 `active`）并保留 561 的账号级 `first_full_done` 重置与全量补扫，再按有效账号数重算画师状态——`countEffectiveAccounts > 0` 即回 `confirmed` 并纳入抓取集合（559(3) 的「纳入正常抓取集合」在归零恢复场景同样成立），仍为 0 则保持 `pending_identity`（547）。561 的「不改画师身份」指不改写名称/DPY/画师身份属性，不禁止按账号数重算状态；「待识别」由账号数派生，不另存一份状态。

## 5. 冲突检测专节

### 5.1 判定规则唯一实现与写入触发点

**判定规则**（只在 `repository.listConflictRows` 一处）：判定键 = `platform + account_uid`；参与集 = `status <> 'archived'`；阈值 = 该键下 `COUNT(DISTINCT artist_id) > 1`。仓储按该键返回**分好组的 `members` 形状**（B1）；`conflicts.js#detectConflicts(repo, key)` 只把仓储已分好组的 `members` 组装成输出形状，不含判定条件、不重算分组键。

**触发点**（裁定五：绑定/改判/解绑/归档完成即判定，结果随响应返回）：

| # | 动作 | 判定位置 | 判定键 |
|---:|---|---|---|
| 1 | `writeBinding` 新建（`origin` 为 `manual` 或 `auto`；由服务端调用方指定，不取自请求体，见 S01） | `repo.addAccount(...)` 返回后、`afterBind` 之前 | 本次 `platform + accountUid` |
| 2 | `writeBinding` 人工覆盖自动 | `reassignAccount`、`rebalanceArtist(fromArtistId)`、`afterBind` 之后 | 同上 |
| 3 | `writeBinding` 人工改判 | 同上 | 同上 |
| 4 | `unbindAccount` | `deleteAccount`、`rebalanceArtist` 之后 | 被删行的 `platform + account_uid` |
| 5 | `archiveAccount` | `updateAccount('archived')`、`rebalanceArtist` 之后 | 该行键（归档退出有效集，可能解除冲突） |

- **不触发**：跳过分支（自动命中人工、幂等重复绑定、自动命中已绑定）——不改状态；`requestArchive`——`pending_archive` 仍有效（557(3)），有效集不变；`restoreAccount`——裁定五只列绑定/改判/解绑/归档四个动作，恢复不单列触发点（[选择] S13）；`confirmArtist`/`registerArtist`——不涉及账号行。
- **不声称「产品写入会产生冲突」，也不声称「改判会解除冲突」**：`writeBinding` 的改判只调 `reassignAccount` 改归属、不减少重复键行——改判到已占有该键的画师撞 `UNIQUE (artist_id, platform, account_uid)` 并回滚、原行不动；改判到第三画师则该键仍在两画师下、冲突数仍 1。只有**人工解绑**（删行）与归档退出有效集能使冲突数下降；产品写入从不产生冲突。冲突正例来自裁定四允许的存量行（R19 的合成夹具），不新增自动合并（S03）。
- **不落表、不写事件**：冲突状态由 `account` 行直接派生，没有 `open/resolved` 状态，也就没有「撤销后复活」问题——键不再重复即不再返回（58(4)）。

### 5.2 为什么这不等于「打开画师详情时检测」

- 判定（发现）发生在写路径：四个动作完成即判定，结果随响应返回（裁定五）。
- `GET /api/identity/conflicts` 是 seq 58 要求的「只读呈现」：用同一实现返回当前全部冲突。它不承担发现职责——写路径已经给出提醒，读端只是同一派生的投影。
- **画师详情/侧栏不调用检测**：`listArtistPanel` 不 import `conflicts.js`，本批没有任何「打开画师详情 → 触发检测」的调用点；B08 展示冲突时消费 `GET` 的结果，不自行检测。
- **不落表的代价与替代（[选择] S3）**：读端每次重算一遍派生（一条 `GROUP BY`）。替代方案是落表 + 只在写路径维护 + 读端只读表——能完全避开读端计算，但必须承担：① 第二份事实与 `account` 行可能不一致；② 唯一写入口、重建时机、以及「直接仓储写入后不误报」的不变式；③ 存量/导入形态（裁定四）需要另设收尾重建入口，而该入口在产品里没有调用方（r2 的 `reconcileConflicts`，一审 P02）。seq 58 只要求只读呈现、未要求留存提醒历史，故不采落表。

### 5.3 真实样本与合成样本（P03）

- **真实样本**（用户 2026-11-04 提供）：`P[MeioN] → meion | niliu_chahui`——**同平台同名、不同账号（不同 UID）**。判定键是 `platform + 稳定账号ID`，两个不同 UID 是两个不同的键，**不构成冲突**（这是判定键的直接结果，不是新增的排除条款）。夹具断言 `detectConflicts === 0` 条。
- **合成样本**：同平台 + 同一 UID 跨两画师，注释「**合成，不是用户样本**」。它代表裁定四允许的「本地存量/导入灌入」形态，经仓储直写构造，不代表产品有导入入口。
- 两个夹具都**不出现任何绝对路径**；真实样本只以「平台 + 显示名 + 两名画师名」进入，UID 用夹具本地标识并注明「样本未提供 UID，此值不代表真实值」。

## 6. 事务专节

### 6.1 接口与复用

```js
// src/server/db.js —— 全仓唯一的事务实现
const depth = new WeakMap();
export function withTransaction(db, fn) {
  const d = depth.get(db) ?? 0;
  if (d === 0) db.exec('BEGIN IMMEDIATE');
  else db.exec(`SAVEPOINT sp_${d}`);
  depth.set(db, d + 1);
  try {
    const result = fn();
    if (d === 0) db.exec('COMMIT'); else db.exec(`RELEASE sp_${d}`);
    return result;
  } catch (err) {
    if (d === 0) db.exec('ROLLBACK'); else db.exec(`ROLLBACK TO sp_${d}; RELEASE sp_${d}`);
    throw err;
  } finally {
    depth.set(db, d);
  }
}
```

- `migrate` 改用它包裹「执行 SQL + 写 `user_version`」，删除原内联 `BEGIN/COMMIT/ROLLBACK`；迁移与业务共用同一套边界，不另写。
- `createIdentityRepository(db)` 增加 `transaction(fn) { return withTransaction(db, fn); }`。
- 嵌套（`confirmCandidate` → `writeBinding`、`denyCandidate` → `writeBinding`）由 SAVEPOINT 处理，调用方无需感知。

### 6.2 必须包在事务内的复合动作

| 函数 | 复合内容 |
|---|---|
| `registerArtist` | 建画师 + 入抓取集合 + 事件 |
| `confirmArtist` | 置确认 + 入集合 + 事件 |
| `writeBinding` | 账号写入/改判 + 后置 + 原画师重算 + 本次键判定 + 事件 |
| `confirmCandidate` | 写绑定 + 候选状态 + 事件 |
| `denyCandidate` | 候选状态 + 事件（+ 可选建画师与写绑定） |
| `unbindAccount` | 删账号 + 原画师重算 + 本次键判定 + 事件 |
| `requestArchive` | 状态变更 + 事件 |
| `archiveAccount` | 状态变更 + 重算 + 本次键判定 + 事件 |
| `restoreAccount` | 状态变更 + `setAccountFirstFullDone(id, 0)`（561 的账号级重置）+ 同一 `rebalanceArtist` 的 `restored` 分支（裁定七：有有效账号即回 `confirmed` 并入集合）+ 事件 |
| `applyAccountChange` | 分支动作（改名/待归档/归档/恢复）+ 各自的重算与判定 |
| `renamePlatformAccount` | 显示名更新 + 曾用名别名 + 平台别名 + 标准名重算 + 事件 |
| `applyArtistNames` | 多次 `upsertPlatformName` + `setCurrentName` 标准名重算 |
| `renameArtist` | `setCurrentName`（底层多写：旧当前名转 `former` + 新当前名落行） |
| `falsifyAlias` | `setAliasFalsified` + `addEvent`（`alias_falsified`） |
| `restoreAlias` | `setAliasFalsified` + `addEvent`（`alias_restored`） |

上表名称域 5 行（`renamePlatformAccount`、`applyArtistNames`、`renameArtist`、`falsifyAlias`、`restoreAlias`）**全部在名称领域内部各自包进同一个 `repo.transaction`，复用 §6.1 唯一 `withTransaction`**（R06 / S02 / R2-01）：不依赖 HTTP 层 `applyAccountChange`（R12）的外事务，`names.test.js:16/33/43/79` 的直接领域调用亦原子；其余动作由各自领域在外层事务内调用。事务只落在名称域内部，不下放到测试或路由层。

### 6.3 失败回滚的验证方式

新增 `tests/integration/identity/transaction.test.js`：在临时库上 `CREATE TRIGGER` 令 `identity_event` 插入报错 → ① 调用 `writeBinding` 必须抛错，且断言 `countAccounts === 0`、`getArtist().status` 与调用前一致、`getFetchScope(artistId) === null`（scope 零残留）、`listEvents().length === 0`、`detectConflicts().length === 0`；② **直接领域调用** `renamePlatformAccount(repo, accountId, newName)`（不经 HTTP、不经 `applyAccountChange` 外事务）同样令事件写失败 → 抛错，且断言 `account.display_name` 仍为旧名、`artist_name` 无本次新增的 `former`/`platform` 行（**名称/别名零残留**）、`listEvents().length === 0`（S02）；③ **直接领域调用 + 事件写失败 → 状态与事件同步回滚**：对 `falsifyAlias(repo, nameId)` 与 `restoreAlias(repo, nameId)` 分别注入 `identity_event` 插入失败 → 抛错后断言 `getName(nameId).is_falsified` 与调用前一致、`listEvents('alias_falsified'/'alias_restored').length === 0`（状态与审计不分裂，R2-01）；④ **改名插名失败 → `currentName` 保持旧值**：注入 `artist_name` 新名称 INSERT 失败，对 `renameArtist(repo, artistId, newName)` 与 `applyArtistNames(repo, artistId, sources)` 分别直接领域调用 → 抛错后断言 `currentName(artistId)` 仍为旧名、无半写入的 `former`/`platform` 行（R2-01）。②—④ 均为**直接领域调用**，不经 HTTP/路由层，证明事务边界在名称域内部；触发器是故障注入，不是产品结构；用例结束即 `DROP TRIGGER`（临时库随 `t.after` 删除）。

## 7. 行投影专节

- **单一映射**：`repository.js` 内 `ACCOUNT_FIELDS` + `toAccount(row)`；`getAccount`、`listAccounts`、`listAllAccounts`、`listAccountsByPlatformUid` 全部经由它，四份 SELECT 只差 `WHERE`/`ORDER BY`。
- **形状一致**：四条读路径返回同一键集（`id/artist_id/platform/account_uid/display_name/status/binding_origin/first_full_done/bindingEvidence`），`bindingEvidence` 恒为已解码数组；幂等人工绑定、新建、改判三种返回不再有形状差。
- **编解码单点**：账号证据的 `JSON.stringify` 在 `addAccount` 内、`JSON.parse` 在 `toAccount` 内；候选证据的编码在 `addCandidate`、解码在 `getCandidate`——两处各自成对，但同一实体的编解码只在仓储发生，领域不再接触字符串。
- **自证**：`rg -n "binding_evidence" src/server/identity` → 仅 `repository.js`；`rg -n "bindingEvidence" src/server/identity` → `repository.js`（解码投影）+ `conflicts.js`（只读展示组装）；`rg -n "JSON\.(parse|stringify)" src/server/identity` → 仅 `repository.js`（身份实体编解码单点）；`rg -n "SELECT id, artist_id, platform" src/server` → 0（列清单只出现在 `ACCOUNT_FIELDS` 一处）。`config.js`/`http.js` 的必要 JSON 解析不在 `src/server/identity` 内，不计入本检查（S08）。

## 8. 检索专节

- **唯一实现**：`repository.searchArtists(term)` 一条 SQL，只查 `artist_name`（`is_falsified = 0`，全部 kind），条件 `LIKE '%term%' ESCAPE '\'`；`names.searchArtists` 只做结果整形；`artist-panel/query.js` 只消费命中 id 集合。
- **匹配语义**（判据回 G-CAND-365/366/367、GM-090/243/294、G-CAND-78）：
  - 范围：画师名称（含当前名、曾用名、平台名、别名）；排除 `is_falsified = 1`；不含账号 UID（G-CAND-72、G-CAND-366）。
  - 位置：连续子串，任意位置，不要求前缀。
  - 大小写：拉丁字母不敏感（SQLite `LIKE` 默认行为，仅对 ASCII 生效，与规则只覆盖拉丁字母一致）。
  - 转义：`%`、`_`、`\` 按 `ESCAPE '\'` 处理，用户输入不改变匹配模式。
- **两侧共用语义、各自断言范围**：侧栏（`listArtistPanel({ q })`）与身份检索（`names.searchArtists`）都调用同一 SQL，故匹配语义只有一份；但 02 没有要求两侧命中集合相同（`rule-lookup-q06-q08.md` C1），验收分别按各自的字段范围断言（R17 的「验收口径」）。
- **不并入的路径**：按平台 + UID 的精确读是另一条路径（`listAccountsByPlatformUid`），不参与名称子串匹配，也不与名称搜索叠加。
- **seq 66 的边界（P20）**：seq 66 的「已入库画师按平台+UID 精确只读检索」**不在本轮范围**——本轮只整改 Q01—Q15 与一审 P 项，不新增功能。其落点由 `construction-plan.md` §4 第 10 行（`artist-panel/query.js` + `PanelHeader.vue`）决定，属 B03 后续施工项；本方案不为它预置实现条款、用例或领域函数。r2 中「归 `artist-panel/query.js` 用仓储查询实现」的既成表述已删除。

## 9. 测试调整清单

### 9.1 删除/改写的虚构夹具与断言

| 位置 | 处理 | 原因 |
|---|---|---|
| `_fixture.js:30-34` | 删「该形态无法由 `writeBinding` 造出……导入/历史数据形态」免责句 | Q06 的自造前提；裁定四已给出合法来源 |
| `_fixture.js:39-61` | 拆为 `sameNameDifferentUidFixture`（真实样本，0 冲突）与 `syntheticSameUidFixture`（合成，注释「合成，不是用户样本」） | P03：真实样本是同平台同名不同 UID |
| `binding.test.js:14,43-45` | 删 `resolveBinding` 导入与三行断言，改断言真实写入路径 | Q05：产品无此入口 |
| `binding.test.js:155` | `listEvents('binding_conflict')` → `listEvents('binding_reassigned')`，仍断言 1 | R11c：事件记录改判，不是冲突 |
| `conflicts.test.js:4,40,44,59,61` | 从夹具导入 `bindingSnapshot` | Q12：测试助手移入夹具 |
| `routes.test.js:31-40` | 删整张路由表 `deepEqual`，改定向断言 | Q15：加一条无关路由即误报 |
| `schema-negative.test.js:65` | 删对 `POST /api/accounts` 及任何绑定端点的路径断言，删「删除封面前后快照/事件计数」这一无对应操作的运行时断言；改写为 seq 56 三子项：(1) schema/web 无固定代表作品/封面列与控件、(3) 不新增分类/重点标记/单图收藏字段或端点（均为搜索式 0 命中枚举）；子项 (2)「列表与身份管理仍存在」清单式断言移到 `routes.test.js`，用 `listArtistPanel(repo)` 读模型与已存在 `PATCH /api/accounts/:id`、`GET /api/identity/conflicts` 能力证明（本批无画师列表 HTTP 端点，不为此新增端点） | S05 / R2-03：不再维护绑定入口身份、不虚构「删除封面」操作；端点存在性由 `routes.test.js` 单独负责 |
| `db.test.js:47,48,61,63` | 四处字面量 `6` → 一处 `expectedVersion()`（落 G1） | Q15：同一版号事实四处维护 |
| `repository.test.js:50-52,183,190` | 删画师级 `first_full_done` 读写 | R03：列删除 |
| `repository.test.js:139,147` | `pending.status`/`archived.status` → `pending.account.status`/`archived.account.status` | R11b：账号类写动作统一把行嵌在 `account` 下 |

### 9.2 新增的承接断言

| 对应 | 文件（新增或改写） | 断言 |
|---|---|---|
| R01/R02 | `db.test.js`、`schema-negative.test.js` | 迁移后 `user_version === expectedVersion()`（4）；表清单与 `EXPECTED_TABLES` 全等（22 张，多一张或少一张都红——不另写「不含某表」的负向断言）；候选三列 `NOT NULL`（插 NULL 抛错）；`artist.status` 拒收 `pending_archive` |
| R03 | `repository.test.js` | 545：收录即存在 scope 行；561：恢复只清账号级标记，画师级标记不存在 |
| R05 | `repository.test.js` | 四个读路径键集一致；幂等人工绑定返回含 `bindingEvidence` 且为数组 |
| R06 | `transaction.test.js`（新） | 故障注入后账号/状态/scope/事件/冲突全部回滚；直接领域调用 `renamePlatformAccount` 事件写失败后名称/别名零残留；**直接领域调用 `falsifyAlias`/`restoreAlias` + 事件写失败 → `is_falsified` 状态与事件同步回滚（不分裂）**；**改名插名失败 → `renameArtist`/`applyArtistNames` 直接领域调用后 `currentName` 保持旧值、无半写入别名**（R2-01） |
| R07 | `binding.test.js` | 自动绑定 + 已确认画师入范围；自动绑定 + 待识别不入范围 |
| R08 | `binding.test.js`、`repository.test.js` | 三出口归零后 `artist.status === 'pending_identity'`、`getFetchScope === null`、画师行仍在；「自动绑定 + 待识别 + 解绑一个账号后仍待识别」；559 用多账号画师（归档其一后恢复，仍在集合）；561 用归零后恢复（账号级重置、按裁定七回 `confirmed` 并入集合） |
| R08（裁定七） | `repository.test.js` | 归零→归档→恢复：画师回 `confirmed` 且入抓取集合；账号级 `first_full_done` 已重置为 0；再恢复一次不重复加 scope（`artist_fetch_scope` 仍 1 行） |
| R10 | `binding.test.js`（新用例） | 模块不导出 `STRONG_EVIDENCE_KINDS`；`probe_new` 仍判弱 |
| R11a | `conflicts.test.js` | 合成样本 1 条冲突（两名画师、证据含 `homepage_link`）；真实样本 0 条；`detectConflicts` 只读（快照与事件数不变）；**两个冲突键同时存在（各挂两画师）时返回 2 条、各带各自 `members`，不互相吞并**（B1） |
| R11b | `conflicts.test.js`、`repository.test.js` | 绑定/改判/解绑/归档的响应携带本次键判定结果；**改判不解除冲突**（到已占有该键的画师撞 UNIQUE 回滚、原行不动；到第三画师该键仍两画师、冲突数仍 1）；**人工解绑后该键 0 条且不复活**；`archiveAccount` 返回 `{account, conflicts}`（S03） |
| R11c | `binding.test.js` | 改判后 `listEvents('binding_reassigned').length === 1` |
| R12 | `routes.test.js` | 混合变更 400 `ambiguous_account_change`；未知状态 400 `no_supported_change`；归档未确认 400 |
| R13a | `routes.test.js` | 缺字段 400 `binding_fields_required`；成功 PATCH 的 `getAccount` 恰 2 次（1 次存在性检查 + 1 次结果读取）、路由层 0 次；404 路径 1 次；**POST /api/accounts 带 `origin:'auto'` 仍落 `manual` 且画师 `confirmed`**（S01） |
| R13b | `tests/unit/identity/import-graph.test.js`（新文件） | 身份域 import 图断言口径（静态扫描）：无环 + `names.js` 不 import `binding.js` + `binding → conflicts` 单向 |
| R14 | `schema-negative.test.js`（新用例） | `listFetchScope`/`setArtistFirstFullDone` 不在仓储键集；`bindingSnapshot` 不在产品导出 |
| R15 | `config.test.js`、`http.test.js` | 配置路径为目录 → 抛错；静态父路径为文件 → 404 |
| R17 | `names.test.js`、`repository.test.js` | 侧栏：任意位置子串、大小写不敏感、已证伪 0 命中、**账号 UID 不命中**；身份检索：旧名命中同一画师且显示当前名 |
| R18 | `routes.test.js`、`schema-negative.test.js` | `routes.test.js`：人工绑定端点集合恰为两项、`deny` 只绑定本次新建画师、`/identify` 不计入人工入口、删一个无关路由不再误报；**seq 56 子项 (2) 清单式断言**：`listArtistPanel(repo)` 返回的 `artists` 含该画师行（`name`/`status`/`accounts`）、`PATCH /api/accounts/:id` 改名/待归档与 `GET /api/identity/conflicts` 两类已存在端点仍可用（本批无画师列表 HTTP 端点、不新增）；`schema-negative.test.js`：**seq 56 子项 (1)(3)** schema/web 无固定代表作品/封面列与控件、不新增分类/重点标记/单图收藏字段或端点（均为搜索式 0 命中），不再钉端点身份、无「删除封面」运行时断言（S05 / R2-03） |
| R19 | `conflicts.test.js` | 真实样本 → 0 条；合成样本 → 1 条 → 改判（到已占有该键画师撞 UNIQUE 回滚 / 到第三画师仍 1 条）→ **人工解绑后 0 条** → 不复活（S03） |

### 9.3 净 seq 覆盖不减的证明方法

整改前基线（本次静态统计，50 个用例、32 个 seq）：

```
11 12 56 58 67 72 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 561 562 563 564
```

整改后按同一口径重算，要求：**集合为基线的超集，用例数 ≥ 50**。

```powershell
# seq 集合（去重）
(Get-ChildItem -Recurse tests -Filter *.js | Select-String -Pattern "test\('(\d{2,3})\b" -AllMatches).Matches |
  ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
# 用例总数
(Get-ChildItem -Recurse tests -Filter *.js | Select-String -Pattern "^test\(").Count
```

证明步骤：① 保存整改前两行输出（上表 + `50`）；② 整改后重跑，逐项比对集合差集为空、计数不减；③ 把两行输出原文存入 `artifacts/B03/evidence/remediation-test-coverage.txt`，与 `npm test` 输出同批归档。任何 seq 消失必须在 §9.2 找到替代用例，否则不得合入。

该命令是静态命名统计，不检查断言内容：`binding.test.js:155` 的改写不会被它发现（P11 由 §9.2 的 `binding_reassigned` 行承接）。故它只作「覆盖不减」的辅助证据。

## 10. 实施顺序与验证

### 10.1 分组提交顺序（每组只含本组已完成且已改写的测试）

| 组 | 内容 | 包含项 | 该组完成即跑 | 可独立跑通的理由 |
|---|---|---|---|---|
| G0 | 停写 + 完整一致备份（主库 + WAL/SHM）+ 删库（不含代码改动） | §3.4、§11.2 风险 1 | 无测试命令；按 G0 流程对副本做只读 `integrity_check`/`user_version`（不做 migrate、不跑 G1 的 `db.test.js` 版本/表清单断言） | 版本与表清单检查在 G1 之后才有意义：当前迁移集是 001—006，新库 migrate 得 6；本方案不建 `identity_conflict` |
| G1 | schema | R01、R02、R03（列与投影部分）、R04（无改动）、R18 的 `db.test.js` 部分 | `node --test tests/integration/server/db.test.js tests/integration/identity/schema-negative.test.js` | `db.test.js` 的版本断言必须与本组同批，否则迁移集改成 001—004 后该文件必红（r2 把它放在 G5 是错的）；本组**不含** `repository.test.js`——它的 R03 断言改写与 R08 同批落 G3，故 G1 的声明命令不含该文件 |
| G2 | 基座与仓储 | R05、R06、R15 | `node --test tests/integration/server/db.test.js tests/integration/server/http.test.js tests/unit/server/config.test.js` | 显式文件列表（不再用目录参数）；只动 `db.js`/`repository.js`/`binding.js` 的证据编码与 `config.js`/`http.js`，identity 断言未改写仍绿 |
| G3 | 领域 | R03（测试部分）、R07、R08、R09、R10、R11a、R11b、R11c、R14（`bindingSnapshot` 移出）、R17、R19 | `node --test tests/integration/identity/binding.test.js tests/integration/identity/conflicts.test.js tests/integration/identity/names.test.js tests/integration/identity/repository.test.js tests/integration/identity/routes.test.js tests/integration/identity/schema-negative.test.js tests/unit/identity/names.test.js` | 显式文件列表；冲突夹具（R19）必须与本组同批：R11a 的用例直接引用新夹具；路由表与错误码在 G4 才变，故 `routes.test.js` 此时仍绿；`_fixture.js` 是夹具不是测试文件，不列入 |
| G4 | 路由 | R12、R13a、R13b | `node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js tests/integration/identity/transaction.test.js tests/unit/identity/import-graph.test.js` | 显式文件列表；错误码由 `artistId_required` 改为 `binding_fields_required` 与本组同批；`names.js` 的错误构造收口由 `tests/unit/identity/names.test.js` 覆盖；补入 R06 承接测试 `tests/integration/identity/transaction.test.js`（§6.3）与 R13b 承接测试 `tests/unit/identity/import-graph.test.js`（§9.2）——二者为施工后新增，G4 是其首次可跑的组内首跑点（原推迟到 G5 `npm test`）；G5 `npm test` 会再次装载二者，属预期重复执行，不重排组顺序；**G4 开始前必须先执行下文「G4 前置存在性检查与交付验收」，任一承接文件未落盘即终止该组、禁止记 PASS（N09 / R2-N09）** |
| G5 | web 与测试结构 | R14（web 三处）、R16、R18（`routes.test.js` 与 `schema-negative.test.js`） | `npm test` | 只剩断言结构改写与 web 文件删除，产品行为已定 |

**G4 前置存在性检查与交付验收（N09 / R2-N09，采纳二审原句）**：G4 开始前，必须确认 `tests/integration/identity/transaction.test.js` 与 `tests/unit/identity/import-graph.test.js` 均为已落盘文件；任一缺失即终止该组，禁止记 PASS；随后执行完整命令并记录两文件各自用例确实被装载且通过，最终 m01-tree 同时包含这两条路径、字节数和 SHA256。

存在性检查（G4 完整命令之前先执行；任一缺失即 `throw`，不进入测试命令）：

```powershell
if (-not (Test-Path -LiteralPath 'tests/integration/identity/transaction.test.js' -PathType Leaf) -or -not (Test-Path -LiteralPath 'tests/unit/identity/import-graph.test.js' -PathType Leaf)) { throw 'G4 承接测试未落盘' }
```

- 「两文件各自用例确实被装载且通过」须按文件分别取证（各自用例名/计数出现在 `node --test` 输出中），不是只看一条总 `pass` 数；「完整命令」即 G4 行的四路径命令。
- m01-tree（§10.2）必须同时含 `tests/integration/identity/transaction.test.js` 与 `tests/unit/identity/import-graph.test.js` 两条路径，各带字节数和 SHA256。
- 当前 `tests 5 / pass 5` 是两承接文件全缺时的输出，只证明整改前命令可装载，**不是验证证据**；不得以固定 5 例或任一总用例计数代替上述按文件核验（见下方 G 组实测说明）。

**G0 的具体流程（P07/P08；S06 收敛为完整一致备份；R2-02 收口「复制目标 = 校验目标 = 恢复目标」）**：

前提 **停写**：关闭应用与所有对该库的连接，确认无在途写入/在途连接后再复制，不得在仍有连接写入时复制。以下为施工步骤；本轮修订只改方案文字，未执行、未访问 `.data/`。

**复制目标 = 校验目标 = 恢复目标**：主库落到 `$dst`，WAL/SHM 落到 `$dst` + 原后缀（`$dst-wal` / `$dst-shm`），三件共用同一目标基名；`integrity_check` / `user_version` 只针对主库副本 `$dst`；回退时把 `$dst` 这一基名反向映射回 `.data/` 三件原名——三处指的是同一份副本，不再出现「复制到 `evidence/r275.db`、却校验 `evidence/r275-v4-before-remediation.db`」的错位（S06 / R2-02）。

```powershell
$ErrorActionPreference = 'Stop'   # 复制/读取/哈希任一错误即终止，不用默认 Continue（R3-01）
$src = '.data/r275.db'
$dst = 'artifacts/B03/evidence/r275-v4-before-remediation.db'
# ① 停写后，把主库与 WAL/SHM 三件复制到同一目标基名 $dst；逐件复制后立即校验，成功件记入 $backedUp
$parts = @(
  @{ from = $src;       to = $dst },
  @{ from = "$src-wal"; to = "$dst-wal" },
  @{ from = "$src-shm"; to = "$dst-shm" }
)
$backedUp = @()
foreach ($p in $parts) {
  if (-not (Test-Path -LiteralPath $p.from -PathType Leaf)) { throw "G0 源部件缺失：$($p.from)，禁止删除原件" }
  Copy-Item -LiteralPath $p.from -Destination $p.to -ErrorAction Stop
  if (-not (Test-Path -LiteralPath $p.to -PathType Leaf)) { throw "G0 副本缺失：$($p.to)，禁止删除原件" }
  $hFrom = (Get-FileHash -LiteralPath $p.from -Algorithm SHA256 -ErrorAction Stop).Hash
  $hTo   = (Get-FileHash -LiteralPath $p.to   -Algorithm SHA256 -ErrorAction Stop).Hash
  if ($hFrom -ne $hTo) { throw "G0 副本哈希不一致：$($p.to)，禁止删除原件" }
  "$($p.to) $((Get-Item -LiteralPath $p.to -ErrorAction Stop).Length) $hTo"
  $backedUp += $p
}
# 只有三件全部复制成功且逐件哈希一致，才继续（$backedUp 即本轮实际备份清单）
if ($backedUp.Count -ne $parts.Count) { throw 'G0 三件备份不全，禁止删除原件' }
# ② 只对主库副本 $dst 做只读一致性检查；integrity_check 期望 ok、user_version 期望 4；不符即非零退出
node -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.argv[1],{readOnly:true});const ic=Object.values(d.prepare('PRAGMA integrity_check').get())[0];const uv=Object.values(d.prepare('PRAGMA user_version').get())[0];d.close();if(ic!=='ok'||uv!==4){console.error('G0_CHECK_FAIL',ic,uv);process.exit(1)}console.log('G0_CHECK_OK',ic,uv)" $dst
# Node 非零退出必须进入判断，不得默认顺序执行
if ($LASTEXITCODE -ne 0) { throw 'G0 副本一致性校验未通过，禁止删除原件' }
# ③ 全部前置成立（三件均存在 + 逐件哈希一致 + integrity_check=ok + user_version 读取成功），才按 $backedUp 删原件
foreach ($p in $backedUp) { Remove-Item -LiteralPath $p.from -ErrorAction Stop }
```

- 备份对象是**主库 + `r275.db-wal` + `r275.db-shm` 三者**（`$parts` 唯一清单），三者统一落到 `$dst` 基名（主库 `$dst`、WAL `$dst-wal`、SHM `$dst-shm`）：在 `$ErrorActionPreference='Stop'` 下逐件复制，复制后立即 `Test-Path -PathType Leaf` 校验目标存在、并比对**源与目标**的 SHA256，逐件记字节数与 SHA256；只有校验成功的件才记入 `$backedUp`（本轮实际备份清单，删除与恢复共用，不另列一份文件名）。三件源缺一、复制失败、目标缺失或哈希不一致，任一即 `throw`，原件保留、不进入删除。`integrity_check` 与 `user_version` 只读针对 `$dst`，校验目标与复制目标、恢复目标一致。**删除未备份 WAL 的写法已删除**（S06 / R2-02）。
- **删原件的前置判断（R3-01 收口）**：只有「`$backedUp.Count -eq $parts.Count`（三件均存在）+ 逐件源/目标哈希一致 + `$dst` 的 `integrity_check='ok'` + `user_version` 读取成功（Node 零退出经 `if ($LASTEXITCODE -ne 0) { throw }` 判断）」全部成立，才按 `$backedUp` 执行 `Remove-Item`；任一复制/取证错误在 `ErrorActionPreference='Stop'` 下直接终止，不出现 E-G0-FLOW 第三行 `terminated=False / originalsPresent=False / backupWalPresent=False` 的分支。不以「默认顺序执行」或「只对主库校验」代替三件成功判断。
- **checkpoint 路线（替代，与上二选一；停写后 SQLite 若已自动 checkpoint、无 `-wal`/`-shm` 文件，主路线的「三件源齐全」不成立，改走本路线）**：若选择先合并 WAL，则必须先执行 `PRAGMA wal_checkpoint(TRUNCATE)` 把已提交状态落回主库并截断 WAL，**再**把主库复制到同一 `$dst`；在 `$ErrorActionPreference='Stop'` 下同样经 `Test-Path -PathType Leaf` + 源/目标 SHA256 比对、对该副本做 `integrity_check`/`user_version` 验证，经同一 `if ($LASTEXITCODE -ne 0) { throw }`、且只有实际成功清单齐全后才删除主库与已截断的 WAL/SHM；不得在未 checkpoint、也未备份 WAL 的情况下只复制主库就删除 WAL。
- 上述输出（三件字节数/SHA256、`integrity_check`/`user_version`，以及任一失败时的 `throw` 记录）原文写入 `artifacts/B03/evidence/g0-backup.txt`，与备份文件同批归档。
- 恢复步骤：按**同一 `$backedUp` 实际备份清单**逐件反向映射（`foreach ($p in $backedUp) { Copy-Item -LiteralPath $p.to -Destination $p.from -ErrorAction Stop }`，即 `to → from`），把三件副本各自复制回 `$parts` 同一清单登记的 `.data/` 原名，**不另列一份文件名**；恢复目标与复制目标、校验目标同为 `$dst` 这一基名；该库是 v4 旧结构，仅在回退整改时使用。
- 该库为 M0 空壳库（`artist/account/artist_name/binding_candidate/artist_fetch_scope` 均 0 行）；即便现库无真实数据，G0 仍按完整一致备份执行，**不以「库为空」为由跳过 WAL/SHM 备份**（S06）。

**G0 复制失败前置验收（R3-01；copy-wal-fail 必须终止且原件保留）**：施工前在 `$env:TEMP` 沙箱复放 §10.1 G0 控制流，不触碰 `.data/`。把 G0 脚本的 `$src`/`$dst` 改指沙箱目录、构造主库/WAL/SHM 三件源文件，并令 WAL 件的 `Copy-Item` 目标落到一个不存在的子目录（在 `$ErrorActionPreference='Stop'` 下产生终止错误，模拟 `copy-wal-fail`）；用 `try/catch` 包住 G0 复制段执行：

```powershell
$ErrorActionPreference = 'Stop'
$sb = Join-Path $env:TEMP 'g0-copy-wal-fail'
Remove-Item -LiteralPath $sb -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $sb | Out-Null
$src = Join-Path $sb 'r275.db'
$dst = Join-Path $sb 'evidence/r275-v4-before-remediation.db'
New-Item -ItemType Directory -Path (Split-Path $dst) | Out-Null
'MAIN' | Set-Content -LiteralPath $src
'WAL'  | Set-Content -LiteralPath "$src-wal"
'SHM'  | Set-Content -LiteralPath "$src-shm"
$parts = @(
  @{ from = $src;       to = $dst },
  @{ from = "$src-wal"; to = "$dst-wal" },
  @{ from = "$src-shm"; to = "$dst-shm" }
)
$parts[1].to = Join-Path $sb 'no-such-dir/r275-v4-before-remediation.db-wal'   # 注入 copy-wal-fail
$backedUp = @(); $terminated = $false; $throw = ''
try {
  foreach ($p in $parts) {
    if (-not (Test-Path -LiteralPath $p.from -PathType Leaf)) { throw "G0 源部件缺失：$($p.from)，禁止删除原件" }
    Copy-Item -LiteralPath $p.from -Destination $p.to -ErrorAction Stop
    if (-not (Test-Path -LiteralPath $p.to -PathType Leaf)) { throw "G0 副本缺失：$($p.to)，禁止删除原件" }
    $hFrom = (Get-FileHash -LiteralPath $p.from -Algorithm SHA256 -ErrorAction Stop).Hash
    $hTo   = (Get-FileHash -LiteralPath $p.to   -Algorithm SHA256 -ErrorAction Stop).Hash
    if ($hFrom -ne $hTo) { throw "G0 副本哈希不一致：$($p.to)，禁止删除原件" }
    $backedUp += $p
  }
  if ($backedUp.Count -ne $parts.Count) { throw 'G0 三件备份不全，禁止删除原件' }
  foreach ($p in $backedUp) { Remove-Item -LiteralPath $p.from -ErrorAction Stop }
} catch { $terminated = $true; $throw = $_.Exception.Message }
"TERMINATED=$terminated"
"THROW=$throw"
"ORIGINALS_PRESENT=$((Get-ChildItem -LiteralPath $sb -Filter 'r275.db*' -File).Count -eq 3)"
"G0_DELETE_REACHED=$(-not $terminated -and $backedUp.Count -eq $parts.Count)"
```

预期输出（节选，实际值以施工重跑为准）：

```text
TERMINATED=True
THROW=<Copy-Item 终止错误，或「G0 副本缺失/哈希不一致，禁止删除原件」>
ORIGINALS_PRESENT=True
G0_DELETE_REACHED=False
```

判据：`TERMINATED=True`（任一复制/取证失败即终止）、`ORIGINALS_PRESENT=True`（三件原件保留）、`G0_DELETE_REACHED=False`（未执行 `Remove-Item`）。该断言复放 §10.1 G0 的同一份 `$parts`/`$backedUp` 控制流，不新增端点/表/字段/产品逻辑，只验证真实可达的复制失败路径。

**G2/G3/G4 命令可执行性实测（S04；Node v24.21.0，本轮修订亲自逐组跑）**：原 G2/G3/G4 把目录当位置参数，实测 Node 把目录当模块装载并报 `MODULE_NOT_FOUND`、`exit=1`（见二审 §「§9.3/G 组实测输出」），故改为上表的显式文件列表。以下为**当前（整改前）代码**上按修正命令跑出的真实输出摘录，证明装载可执行、不再 MODULE_NOT_FOUND；各组测试内的 `server.listen(0,'127.0.0.1')` 由用例进程内启停、`t.after` 关闭，临时库走 `mkdtemp`，**不触碰 `.data/`**。这不是整改后全绿的预测——各组断言随对应 R 项落地才成立。其中 G4 的 `5 / 5` 属两承接文件全缺时的当前输出，只证明命令可装载，不作验证证据（N09 / R2-N09，见下）。

```text
# G2
node --test tests/integration/server/db.test.js tests/integration/server/http.test.js tests/unit/server/config.test.js
tests 8 / pass 8 / fail 0 / exit_code=0

# G3
node --test tests/integration/identity/binding.test.js tests/integration/identity/conflicts.test.js tests/integration/identity/names.test.js tests/integration/identity/repository.test.js tests/integration/identity/routes.test.js tests/integration/identity/schema-negative.test.js tests/unit/identity/names.test.js
tests 41 / pass 41 / fail 0 / exit_code=0

# G4
node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js tests/integration/identity/transaction.test.js tests/unit/identity/import-graph.test.js
tests 5 / pass 5 / fail 0 / exit_code=0
```

- G4 命令按 N09 补入两个承接测试（均为施工后新增：`tests/integration/identity/transaction.test.js` §6.3、`tests/unit/identity/import-graph.test.js` §9.2）后，本轮亲自在工程根重跑该命令（Node v24.21.0），输出即上方 `tests 5 / pass 5 / fail 0 / exit_code=0`；当前二文件尚未落盘（`Get-ChildItem tests` 无此二名），Node 24 对不存在的显式路径静默跳过、不报 `MODULE_NOT_FOUND`，故该 `5 / 5` **恰是「两承接文件全缺」时的输出，只证明整改前命令可装载，不是整改后验收证据、更不是两承接测试已通过的证据**（N09 / R2-N09；二审实测两目标全缺但执行完整 G4 仍 `tests 5 / pass 5 / exit=0`）。施工验收必须先执行上文存在性检查，再由同一命令按文件分别取证两承接测试的装载与通过，并在 m01-tree 记录两条路径的字节数与 SHA256；不得以 `5 / 5` 或任何总用例计数代替。G5 `npm test` 会再次运行二者，属预期重复执行，已在 G4 行注明，不重排组顺序。

顺序理由：schema 先落，仓储投影与事务其次，领域依赖二者，路由只做一层薄壳，测试结构与 web 清理最后收口；每组的出口是下一组的输入，不并行改同一文件。

### 10.2 最终验证

```bash
npm test
npm run build
node tools/verify-batch-plan.mjs      # 末行 PASS V1–V7
node tools/verify-schedule.mjs        # 末行 PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03 # 末行 PASS BATCH-TABLE B03
```

- 重出 `artifacts/B03/candidates/m01-tree.txt`：整改后文件集变化（删 4 个：005、006、`web/shell/api.js`、`web/shell/routes.js`；增 4 个：`src/server/errors.js`、`src/server/identity/account-guard.js`、`tests/integration/identity/transaction.test.js`、`tests/unit/identity/import-graph.test.js`；其余为改写），必须按原格式重生成 `路径 字节数 SHA256`（按路径排序、正斜杠、小写十六进制），旧清单作废、不覆盖式追加。
- 证据落 `artifacts/B03/evidence/remediation-*.txt`：`remediation-test.txt`、`remediation-build.txt`、`remediation-verify.txt`、`remediation-test-coverage.txt`、`remediation-tree.txt`、`g0-backup.txt`。
- `fill.json` 判定字段本次不动（整改不改任何 seq 的「未实现」判定）；若施工中必须改，按内容层回一审。本轮对该文件的唯一改动是追加 `notes[16]`（K1）与 `notes[17]`（裁定七）两项。

## 11. 风险与 [选择] 汇总

### 11.1 [选择] 汇总

| # | 事项 | 取舍 | 理由 | 替代 | 影响文件 |
|---|---|---|---|---|---|
| S1 | 基线形态 | 001 一次建全，删 005/006，开发期删库重建 | 未发布数据；后置补列即 Q04 | 保留增量链（Q04 不过） | 001、005、006 |
| S2 | 迁移版本期望 | 测试从目录推导 | 产品不为测试加公开面 | 产品导出常量 | `db.test.js` |
| S3 | 冲突状态存放 | **不落表**，由 `account` 行派生；写路径判定并随响应返回 | 裁定四/五；seq 58 只要求只读呈现，未要求留存提醒历史；落表会产生第二份事实与无调用方的重建入口 | 落表 + 写路径维护 + 读端只读表（需不变式与存量重建入口） | repository、conflicts、binding |
| S4 | 有效绑定定义 | `status <> 'archived'`（`pending_archive` 计入） | 557(3) 保留绑定；裁定六以「归档」为归零出口 | 只计 `active` | repository |
| S5 | 归档账号与冲突 | 不参与判定（并入 S4） | G-CAND-63 的「同时有效绑定」 | 全部行参与 | repository |
| S6 | PATCH 混合变更 | 返回 400 `ambiguous_account_change` | 原件未定义组合语义，顺序执行=悄悄多做 | 按状态优先执行 | binding、routes |
| S7 | 检索范围 | 只取 `artist_name`（全 kind，排除已证伪），**不并入** `account.display_name` | G-CAND-72/366 的侧栏字段不含账号/UID；平台名已由 541/556 进 `artist_name` | `UNION account.display_name`（超范围、同一显示名两处） | repository、query |
| S8 | web 三个公开面 | 删除，M5 建消费者时重建 | Q12/Q14；无消费者即无契约可验 | 保留并只改 `catch` | `api.js`、`routes.js`、`theme.js` |
| S9 | 领域错误 | 仍携带 `status`，构造集中在 `errors.js`，存在性守卫在 `account-guard.js` | `http.js` 已按 `err.status` 映射；两模块消除 `binding ↔ names` 循环 | 领域返回结果对象 | errors、account-guard、routes、binding、names |
| S10 | 库比代码新 | `migrate` 抛错 | 防止静默跳过 | 静默忽略 | `db.js` |
| S11 | 归零移出抓取集合 | 归零即 `removeFetchScope` | 547：待识别不进集合 | 保留集合行 | binding、repository |
| S12 | 改判事件名 | `binding_conflict` → `binding_reassigned` | 该事件记录改判，不是冲突 | 保留旧名 | binding |
| S13 | 恢复与冲突判定 | 恢复不单列触发点 | 裁定五只列绑定/改判/解绑/归档；恢复的效果由 `GET` 同一派生覆盖 | 恢复也判定并返回（扩一档） | binding |
| S14 | 恢复与 559(3)/561 | **已由用户裁定七定**：恢复即按有效账号数重算——有有效账号（`status <> 'archived'`）回 `confirmed` 并入抓取集合，仍为 0 则保持「待识别」 | 561 的「不改画师身份」指不改写名称/DPY/画师身份属性，不禁止按账号数重算状态；恢复保留账号级 `first_full_done` 重置与全量补扫 | 恢复不改状态（r3 旧读法，已废止） | binding、`repository.test.js` |

### 11.2 风险

| # | 风险 | 影响 | 处置 |
|---|---|---|---|
| 1 | 删除 `.data/r275.db`（含 WAL/SHM）是破坏性操作 | 本地开发数据丢失 | 按 §10.1 G0：停写后把主库 + `-wal` + `-shm` 三件一并备份、逐件记字节/SHA256、对副本做 `integrity_check`/`user_version` 只读确认后才删；恢复步骤已写（S06） |
| 2 | 迁移编号回落到 4，外部若有 v5/v6 库会静默不升级 | 缺列 | §3.4 的 `current > maxVersion` fail-fast 覆盖「库更新」；「库更旧」仅本机开发库一例，用 G0 删除解决 |
| 3 | 删除 web 三文件属方案层变更 | `construction-plan.md` §2.5/§5.4 与实际不符 | 需主控改行（§11.3 第 1 条）；本文件不越权改 |
| 4 | 冲突判定改为读端派生 | `GET` 每次重算一遍 | 一条 `GROUP BY`，无缓存、无第二份事实；写路径已按键判定，读端只做投影 |
| 5 | `LIKE` 的大小写不敏感仅覆盖 ASCII | 非拉丁字符集无大小写折叠 | 与 G-CAND-367 只覆盖拉丁字母一致，不做额外折叠 |
| 6 | 删除 `api.js` 后 M5 重建 | 短期空窗 | M5 首个消费者与用例同批落地；R16 条款约束实现 |
| 7 | 侧栏不再按账号显示名命中 | 改前可命中的一类输入改后不命中 | 02 的侧栏字段范围不含账号（G-CAND-72/366）；见 S7，替代方案已写明 |

### 11.3 需主控处理（最多 2 条）

1. **`construction-plan.md` 的行文同步**：R14 删除 `web/shell/api.js` 与 `web/shell/routes.js` 后，构造计划 §2.5 的目录清单与 §5.4 的 `openTarget` 条目与实际不符；需主控在该文件改行（本方案不越权改）。
2. S14 的读法：**已由用户裁定七定**（见 §4.2 与 §11.1 S14），本项关闭，不再是待主控处理项。

K1 已执行：`fill.json` `notes` 末尾追加一项，逐字登记裁定四/五/六，`rows`、`status`、`ev` 与已有 notes 均未动。
