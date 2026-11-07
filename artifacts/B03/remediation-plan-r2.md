# B03 整改方案 r2（代码质量二审 r1 对应）

- 依据：`artifacts/B03/code-quality-second-review-r1.md`（Q01—Q15，四维全 FAIL）；`artifacts/B03/evidence/rule-lookup-q06-q08.md`（判据 10 项 / 空白 7 项）；`artifacts/B03/construction-plan.md`、`fill.json`、`rule-table.md`；`src/`、`tests/` 41 个文件全量通读。
- 性质：本文件是**方案**，不是证据、不是规则来源、不是审核结论。规则是什么、怎么判，一律回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`，本文件只引规则 ID，不复述原文。
- 写入范围：仅本文件。未改 `src/`、`tests/`、`ledger/`、`tools/`、`fill.json`、`rule-table.md`、`construction-plan.md`、`_intake/`。
- 裁定编号约定：用户 2026-11-04 本轮下达的三条功能裁定在本文件记作 **裁定A / 裁定B / 裁定C**（A＝冲突数据来源含存量与导入；B＝写入时即时检测；C＝账号数归零保留画师并回「待识别」）。`fill.json` `notes[13]` 已用「裁定一/二/三」登记过另一组三条（绑定入口锚定／两类裁决同界面／界面不驱动抓取），同号异义会造成引用歧义，故本文件不复用该编号；正式登记名待主控定（见 §11 K1）。
- 原六项整改单在本文件内按二审修正执行：(a) 只并 005/006，002—004 保留；(b) 不删 `binding.js:131` 的语义，改为收口；(c) 成立；(d) 成立且必须回领域、不止换映射表；(e) 只删真正无产品调用者，另补 web 三个公开面与快照助手；(f) 保留 `artist-panel/query.js` 与 names 五函数。

## 1. 目标与判据

### 1.1 PASS 的定义

整改后的候选必须同时成立五项，缺一不 PASS：

| # | 判据 | 判定方式 |
|---:|---|---|
| 1 | 功能完整 | `npm test` 全绿且 §9 的 32 个 seq 覆盖不减；`npm run build` 通过；三支校验器末行 PASS |
| 2 | 模块化 | 依赖单向 `web → routes → 领域 → repository → db`；路由不含业务分派与业务校验；复合写入有原子边界；证据分类策略不可外改 |
| 3 | 禁补丁套补丁 | 身份域结构在 001 一次成型；不存在「为补上一版结构而新增的迁移/包装层」；同一业务规则只有一个实现点（§2 各项自证命令 0 命中为证） |
| 4 | 禁虚构判定 | 冲突正例的数据来源有裁定A 授权；无「导入/历史」式的自造前提；无无消费者的可选公开面；回退只覆盖真实缺失 |
| 5 | 小改动半径 | 按下述口径，任一业务事实的同步点 ≤2（测试与正常分层不计） |

### 1.2 修改半径口径（本轮）

只计「**已有代码中同一事实需同步修改的位置**」。以下三类**不计**：新增文件（含 `errors.js`）、新增测试、正常分层三件套（schema / repository / 对应测试各一份）。同一文件内多处改动计 1。删除文件不计为同步点（无同步义务）。

整改后三个代表测量（对照二审 §「修改半径实测」）：

| 测量 | 固定的小改动 | 同步点（产品） | 同步点（已有测试） | 合计（按本轮口径） |
|---|---|---|---:|---:|
| (i) 绑定入口排他 | 撤下 `POST /api/accounts` | `identity/routes.js` 1 | `routes.test.js` 入口断言 1（R18 后与 `schema-negative` 解耦） | **2 → PASS** |
| (ii) 冲突判定键 | 改「有效绑定」参与条件 | `repository.js` 的 `EFFECTIVE_ACCOUNT` 常量 1 | `conflicts.test.js` 1 | **2 → PASS** |
| (iii) 身份表加普通列 | 加 `label TEXT NOT NULL DEFAULT ''` | `001_identity.sql` + `repository.js` 投影 = 2 | 往返测试（新增，不计） | **2 → PASS** |

二审 §「修改半径实测」按「产品/测试/合计 ≥3 即 FAIL」的字面口径判 (iii) FAIL；本轮口径明确「正常分层三件套不算」，故 (iii) 计 2。此口径差异不在本文件自裁，登记为 K3。

### 1.3 与二审四维的对应

| 维度 | 二审证据 | 本方案整改项 |
|---|---|---|
| 1 模块化 | Q01/Q09/Q10/Q11 | R05/R06/R10/R12 |
| 2 禁补丁套补丁 | Q03/Q04/Q05/Q07/Q08/Q09 | R01/R02/R03/R05/R07/R08/R09/R17 |
| 3 禁虚构判定 | Q02/Q05/Q06/Q12/Q13/Q14 | R09/R11/R13/R14/R15/R16/R19 |
| 4 修改空间 | Q01/Q02/Q03/Q04/Q07/Q08/Q09/Q10/Q15 | R01—R19（逐项给同步点） |

## 2. 整改项清单

编号 R01—R19 与 Q01—Q15 的映射：Q01→R12、Q02→R13、Q03→R07、Q04→R01+R02、Q05→R09、Q06→R19（检测侧由 R11 承接）、Q07→R08、Q08→R17、Q09→R05、Q10→R06、Q11→R10、Q12→R14、Q13→R15、Q14→R16、Q15→R18；裁定A/B→R11；裁定C→R08（结构侧 R03/R04 配合）。无合并、无遗漏。

### R01 身份域基线一次成型，005/006 并入 001

- **来源**：Q04；(a) 的修正部分。
- **根因**：001 只建键，005 用 15 次 `ADD COLUMN`、006 再补 1 列补齐同一张新表；本工程未发布任何数据，属「后置迁移修缮基线」，不是已发布模式的演进。
- **落点**：重写 `src/server/db/migrations/001_identity.sql`；删除 `005_identity_columns.sql`、`006_identity_evidence.sql`。
- **改法**：001 一次写全身份域 8 表 + `identity_event` + `identity_conflict` + 2 个索引（完整清单见 §3.1）；005/006 删除；002—004 原字节不动（理由见 §3.2）。迁移期望版本不再写常量，测试从目录内最大编号推导（§3.4）。
- **删除/新增符号**：删 2 个迁移文件；001 内新增列、CHECK、唯一索引、`account_platform_uid` 普通索引、`identity_conflict` 表。
- **测试影响**：`db.test.js` 的 `EXPECTED_TABLES` 增 `identity_conflict`；版本断言改单点（R18）；`schema-negative.test.js` 的列断言不变。
- **自证**：`rg -n "ALTER TABLE" src/server/db/migrations` → 0 命中；`rg -n "005_identity_columns|006_identity_evidence" src tests` → 0 命中；`rg -n "CREATE TABLE (artist|account|binding_candidate|identity_conflict)" src/server/db/migrations` → 仅 001。
- **同步点**：1（001）。
- **[选择]**：开发期重写基线 + 删本地库重建。理由：本工程无已发布数据，D2「只追加」针对已发布模式；`.data/r275.db` 现为 v4 开发库（本次只读核对），本就早于 005/006。替代：保留 005/006 增量链——Q04 不通过。

### R02 binding_candidate 三列恢复 NOT NULL

- **来源**：Q04；(a)。
- **根因**：005 为「给既有空表追加无默认值 NOT NULL 列」这一 SQLite 限制而放弃非空约束，把表结构责任推给 repository；候选行可出现三键全空的孤儿。
- **落点**：001 的 `binding_candidate` 定义。
- **改法**：`artist_id`、`platform`、`account_uid` 三列直接 `NOT NULL`（新表无追加限制）；`display_name`/`evidence`/`status` 保持带默认值；`binding_candidate_pending_unique` 部分唯一索引保留。
- **删除/新增符号**：无删除；三列约束由可空改非空。
- **测试影响**：新增 schema 负向用例（三列分别插 NULL 必须抛错）；`repository.addCandidate` 的正常路径不变。
- **自证**：`rg -n -A 8 "CREATE TABLE binding_candidate" src/server/db/migrations/001_identity.sql` → 三列均含 `NOT NULL`。
- **同步点**：1（001）。
- **[选择]**：无（Q04 与 (a) 已明确要求恢复）。

### R03 删除 artist_fetch_scope.first_full_done

- **来源**：Q04/Q12；(a)。
- **根因**：画师级「首次全量完成位」与 `account.first_full_done` 表示同一概念的两个粒度，前者无任何产品消费者，只被测试读写；545 要求的是「登记全量任务」，不是新增画师级完成位。
- **落点**：001（不建该列）、`identity/repository.js`、`tests/integration/identity/repository.test.js`。
- **改法**：001 的 `artist_fetch_scope` 只留 `artist_id`；`getFetchScope` 投影去掉该列；删除 `listFetchScope`、`setArtistFirstFullDone` 两个成员；545/561 的断言改为「收录即存在 scope 行」「恢复不改画师级标记」。
- **删除/新增符号**：删 `listFetchScope`、`setArtistFirstFullDone`；`getFetchScope` 返回形状由 `{artist_id, first_full_done}` 变 `{artist_id}`。
- **测试影响**：`repository.test.js:50-52`（545）与 `:183,190`（561）改写，见 §9。
- **自证**：`rg -n "first_full_done" src/server` → 仅 `account` 的列定义、`account` 投影与 `setAccountFirstFullDone` 三处（都在账号维度）。
- **同步点**：2（001、repository.js）。
- **[选择]**：545 的「全量结束后按增量」由 B04 任务状态承载（`fill.json` notes[7] 已登记 543/544/545/553/561 抓取执行证据在 B04）。理由：本批只裁登记动作，不建抓取完成位。替代：保留画师级完成位——即现状，Q12 不通过。

### R04 冲突状态持久化表与按键索引

- **来源**：裁定B（写入时检测、不在打开面板时检测）；裁定A（来源含存量/导入）；Q06。
- **根因**：冲突是 `account` 的派生事实，但若只在读路径 `GROUP BY` 全表重算，就等于「打开面板时检测」，与裁定B 相反；若只写事件，则「当前是否仍冲突」无法表达，且「已撤销不复活」需要当前态。
- **落点**：001 增 `identity_conflict` 表与 `account_platform_uid` 索引。
- **改法**：`identity_conflict(platform, account_uid, status, detected_at, resolved_at)`，主键 `(platform, account_uid)`，`status ∈ {open, resolved}`；**只存键与状态，不存画师列表、不存证据**（证据与画师仍只来自 `account` 行，避免第二份表示）。`account_platform_uid` 供按键判定与按键取行。
- **删除/新增符号**：新增表与索引。
- **测试影响**：`EXPECTED_TABLES` 增一行；冲突用例改为「写入/灌入后读持久态」。
- **自证**：`rg -n "CREATE TABLE identity_conflict|CREATE INDEX account_platform_uid" src/server/db/migrations/001_identity.sql` → 各 1 命中。
- **同步点**：1（001）。
- **[选择]**：持久化标记表 vs 读时派生。理由：裁定B 排除读时检测，且「不复活」需要当前态而非事件流。替代：读时 `GROUP BY` 全表（违反裁定B）；只写事件（无法表达当前态）。

### R05 账号行投影与证据编解码收口到仓储单一出口

- **来源**：Q09。
- **根因**：`getAccount`/`listAccounts`/`listAllAccounts`/`listAccountsByPlatformUid` 四份 SELECT 各写一遍列清单，只有两份解码 `binding_evidence`；幂等人工绑定返回未解码行，新建/改判返回解码行，同一函数返回三种形状；账号证据在领域 `JSON.stringify`，候选证据在仓储编码。
- **落点**：`src/server/identity/repository.js`。
- **改法**：定义 `ACCOUNT_FIELDS` 常量与 `toAccount(row)` 单一映射（四份查询共用，全部解码）；`addAccount` 接收 `evidence` 数组并在仓储内编码，领域不再 `JSON.stringify`；`updateAccount`/`reassignAccount` 只做写，读一律经 `getAccount`。
- **删除/新增符号**：删 `binding.js` 里对 `bindingEvidence: JSON.stringify(evidence)` 的调用；新增仓储内部 `ACCOUNT_FIELDS`、`toAccount`（不导出）。
- **测试影响**：539 的「可按账号读回证据」扩展为四读一致；幂等分支形状断言新增，见 §9。
- **自证**：`rg -n "binding_evidence|bindingEvidence|JSON\.parse" src/server` → 仅 `repository.js`；`rg -n "SELECT id, artist_id, platform" src/server` → 0（列清单只出现在 `ACCOUNT_FIELDS` 一处）。
- **同步点**：1（repository.js）。
- **[选择]**：行键保持 snake_case（`artist_id`/`binding_origin`/`first_full_done`）并新增 `bindingEvidence` 解码字段。理由：现有调用方与测试口径已按列名消费，改驼峰会把同一事实的改名扩散到 UI 与测试，半径反而变大。替代：全量驼峰化——语义不变，改动面更大。

### R06 复合写入的原子边界

- **来源**：Q10。
- **根因**：一个领域动作跨多次自动提交 SQL，无工作单元；迁移用的 `BEGIN/ROLLBACK` 未被复用。
- **落点**：`src/server/db.js`（新增 `withTransaction`）、`src/server/identity/repository.js`（`transaction(fn)`）、`src/server/identity/binding.js`（调用点）。
- **改法**：`db.js` 提供唯一实现 `withTransaction(db, fn)`：深度 0 用 `BEGIN IMMEDIATE/COMMIT/ROLLBACK`，嵌套用 `SAVEPOINT/RELEASE/ROLLBACK TO`；`migrate` 改用它（复用同一套，不另写）；仓储暴露 `transaction(fn)`；领域复合动作整体包在 `repo.transaction` 内（清单见 §6.2）。同处补 `current > maxVersion` 的 fail-fast（S10），防止库比代码新时静默跳过。
- **删除/新增符号**：删 `migrate` 内的内联 `BEGIN/ROLLBACK`；新增 `withTransaction`、`repository.transaction`。
- **测试影响**：新增故障注入用例（`identity_event` 触发器报错 → 账号、画师状态、事件全部回滚），见 §9。
- **自证**：`rg -n "BEGIN|COMMIT|ROLLBACK|SAVEPOINT|withTransaction" src/server` → 仅 `db.js`。
- **同步点**：2（db.js、repository.js）。
- **[选择]**：嵌套用 SAVEPOINT 而非「禁止嵌套」。理由：`confirmCandidate`/`denyCandidate` 内部调用 `writeBinding`，禁止嵌套会把事务责任推回调用方并留下两条路径。替代：只在最外层入口开事务——任一新增入口漏包即回到 Q10。

### R07 绑定后置处理收口为单一函数

- **来源**：Q03；(b) 的修正部分。
- **根因**：「确认 + 纳入抓取范围」在人工改判、人工覆盖自动、新建人工绑定、`confirmArtist`、`registerArtist` 五处各写一遍；`binding.js:131` 被当作冗余，但它承担「自动绑定且画师已确认时仍须入范围」这一真实分支。
- **落点**：`src/server/identity/binding.js`。
- **改法**：新增模块内 `afterBind(repo, artistId, { confirm })`：`confirm` 为真时置 `confirmed`；随后**仅当** `status === 'confirmed'` 时 `addFetchScope`。所有绑定后置与 `confirmArtist`/`registerArtist` 改为调用它；删除四处重复的 `setArtistStatus + addFetchScope` 组合。语义与 131 等价，不删分支。
- **删除/新增符号**：删 `binding.js:95-96、109-110、125-126、131` 的重复组合；新增 `afterBind`（模块内）。
- **测试影响**：539/543/547/548 现有断言不变；新增「自动绑定 + 已确认画师入范围」「自动绑定 + 待识别不入范围」两向断言。
- **自证**：`rg -n "addFetchScope" src/server/identity` → 仅 `afterBind` 内 1 处（`rebalanceArtist` 的正向分支也经 `afterBind`，见 R08）。
- **同步点**：1（binding.js）。
- **[选择]**：函数名 `afterBind` 而非 `ensureFetchable`。理由：原单写的 `ensureFetchable` 在代码中不存在（二审已核），新名按实际语义取；不含「确认」二字的函数名会掩盖它会改状态。

### R08 账号离开画师后的重算统一，三出口同一规则

- **来源**：Q07；裁定C。
- **根因**：解绑维护原画师，两个改判分支只维护目标画师，原画师账号归零后仍是 `confirmed` 且留在抓取集合；归档不动画师状态。
- **落点**：`src/server/identity/binding.js`、`src/server/identity/repository.js`。
- **改法**：新增 `rebalanceArtist(repo, artistId)`：按**有效账号数**重算——大于 0 经 `afterBind(confirm:true)` 置确认并入范围；等于 0 置 `pending_identity` 并 `removeFetchScope`；**任何分支都不删画师行**。三个出口统一调用：`unbindAccount`（删除后）、`writeBinding` 两个改判分支（人工改判、人工覆盖自动；对**改判前记录的 `fromArtistId`**）、`archiveAccount`（置 `archived` 后）。`restoreAccount` 复用同一函数（恢复后有效数 ≥1 → 确认并纳管）。
- **删除/新增符号**：删 `unbindAccount` 内联三目；补上两处改判对原画师的重算；新增 `rebalanceArtist`（模块内）、`repository.removeFetchScope`、`repository.countEffectiveAccounts`。
- **测试影响**：542/543 扩展为「原画师归零」「画师行仍在」；新增归档出口用例，见 §9。
- **自证**：`rg -n "setArtistStatus" src/server/identity` → 仅 `afterBind`（置 `confirmed`）与 `rebalanceArtist`（置 `pending_identity`）各 1 处；`rg -n "DELETE FROM artist|deleteArtist" src` → 0。
- **同步点**：2（binding.js、repository.js）。
- **[选择]**：有效账号 = `status <> 'archived'`（`pending_archive` 计入）。理由：557(3) 明确未确认期间仍保留绑定关系；裁定C 把「归档」而非「待确认」列为归零出口。替代：只计 `active`——`requestArchive` 会提前把画师打成待识别，与 557(3) 相反。

### R09 删除重复的人工优先解析器

- **来源**：Q05；(e) 的修正部分。
- **根因**：`resolveBinding` 是 `writeBinding` 内人工优先选择的第二份实现，产品路径不调用，只有测试消费；测试因此验证的是一个不存在的仲裁入口。
- **落点**：`src/server/identity/binding.js`、`tests/integration/identity/binding.test.js`。
- **改法**：删除 `resolveBinding`；537 的断言改为对真实写入路径取值：`repo.listAccountsByPlatformUid(platform, uid)` 唯一一行、`binding_origin === 'manual'`、自动路径留下 `auto_skipped_manual` 事件、`countAccounts(autoArtist) === 0`。
- **删除/新增符号**：删 `resolveBinding`。
- **测试影响**：`binding.test.js:14` 与 `:43-45` 删除并改写（同用例名保留 `537` 前缀）。
- **自证**：`rg -n "resolveBinding" src tests` → 0 命中。
- **同步点**：1（binding.js）。
- **[选择]**：不把「按 platform+uid 取归属」做成领域读函数。理由：唯一产品需求是 seq 66 的只读检索，归 `artist-panel/query.js` 用仓储查询实现；再造一个领域解析器就是把 Q05 换个位置重犯。

### R10 证据强弱策略改为模块私有且不可外改

- **来源**：Q11。
- **根因**：`const` 只固定 Set 引用，导入方可 `add/delete`，策略被进程内任意代码改写；当前也无外部消费者。
- **落点**：`src/server/identity/binding.js`。
- **改法**：改为模块内 `const STRONG_EVIDENCE_KINDS = Object.freeze(['homepage_link', 'cross_link'])` + `.includes`；`classifyEvidence` 去掉 `export`（仅模块内使用）。
- **删除/新增符号**：删 `export` 两个公开面；`Set` 改冻结数组。
- **测试影响**：新增「模块不导出该策略」「`probe_new` 不被判强」断言。
- **自证**：`rg -n "STRONG_EVIDENCE_KINDS|classifyEvidence" src` → 仅 binding.js 内、无 `export`。
- **同步点**：1（binding.js）。
- **[选择]**：冻结数组而非冻结 Set。理由：`Object.freeze(new Set())` 不阻止 `add/delete`，是假保护。替代：导出只读视图——仍多一层公开面。

### R11 冲突提醒改为写入时判定 + 存量灌入收尾重算

- **来源**：裁定A、裁定B；Q06 的检测侧。
- **根因**：当前只在 `GET /identity/conflicts` 现算；人工改判写 `binding_conflict` 事件后检测结果仍为空，提醒与真实仲裁事实脱节；「存量/导入」形态无检测入口。
- **落点**：`src/server/identity/binding.js`（写侧）、`src/server/identity/conflicts.js`（读侧）、`src/server/identity/repository.js`（查询）。
- **改法**：
  1. 仓储新增 `listConflictingAccountKeys({platform, accountUid})`（一条 `GROUP BY … HAVING COUNT(DISTINCT artist_id) > 1`，可带键过滤）、`openConflict`、`resolveConflict`、`listOpenConflicts`；「有效绑定」条件用单一常量 `EFFECTIVE_ACCOUNT = "status <> 'archived'"` 拼进 SQL。
  2. 写侧新增模块内 `refreshConflict(repo, platform, accountUid)`：按键判定 → 开/解冲突行；新增导出 `reconcileConflicts(repo)`：取全部重复键与全部 open 行做差集，供**存量/导入灌入的收尾**一次调用。
  3. 调用点（均在 R06 事务内）：`writeBinding` 新建分支 `addAccount` 返回后；两个改判分支 `reassignAccount` + 原画师 `rebalanceArtist` 之后；`unbindAccount` 删除并重算后；`archiveAccount`/`restoreAccount` 状态变更并重算后。跳过分支不改状态，不刷新。
  4. `conflicts.js#detectConflicts` 改为只读：取 `listOpenConflicts()`，按键取有效账号行，组装 `{platform, accountUid, artists, evidence}`（形状与现在一致，供 B08 直接消费）；不再全表分组。
  5. 改判事件的 kind 由 `binding_conflict` 改为 `binding_reassigned`（该事件记录的是改判，不是冲突；537(3) 的「冲突只记录不丢弃」由 `auto_skipped_manual` 承担）。
- **删除/新增符号**：删 `detectConflicts` 内的全表分组；新增 `refreshConflict`、`reconcileConflicts`、四个仓储成员；事件 kind 改名 1 处。
- **测试影响**：58 的五个用例改写；新增「写入即判定」「改判后原键解除」「存量灌入后重算」用例，见 §9 与 §5.3。
- **自证**：`rg -n "listAllAccounts" src/server/identity/conflicts.js` → 0；`rg -n "refreshConflict" src/server` → binding.js 定义 1 处 + 调用点；`rg -n "identity_conflict" src/server` → repository.js 与 001。
- **同步点**：2（binding.js、conflicts.js；repository 内的四个查询是新增代码，不是既有事实的同步点）。
- **[选择]**：冲突状态存 `identity_conflict`（键+状态），不存画师/证据副本。理由：证据唯一来源仍是 `account.binding_evidence`（R05），避免同一事实两处表示。替代：把画师与证据快照进冲突表——读路径更快，但会出现两份可能不一致的证据。
- **[选择]**：归档账号不参与冲突判定（并入 `EFFECTIVE_ACCOUNT`）。理由：G-CAND-63 的判定键是「同时有效绑定」，557(3) 下 `pending_archive` 仍有效、`archived` 已退出。替代：所有行一律参与——已归档账号会持续产生提醒。见 §11 K2。

### R12 PATCH 分派收回身份领域

- **来源**：Q01；(d)。
- **根因**：路由用 `if` 链决定字段竞争顺序、状态到动作的映射与不支持变更的处理；同时传 `displayName` 与 `status` 时只改名，`status` 被静默吞掉，且该分派无法被领域调用复用。
- **落点**：`src/server/identity/routes.js`、`src/server/identity/binding.js`。
- **改法**：领域新增 `applyAccountChange(repo, accountId, body)`：先判定变更种类——`status` 与 `displayName` 同时出现 → `badRequest('ambiguous_account_change')`；只有 `status` → 按 `pending_archive`/`archived`（需 `confirmArchive === true`）/`active` 分派；只有 `displayName` → 改名；都没有或状态值不认识 → `badRequest('no_supported_change')`。分派用模块内映射表，路由只保留 `requireId` 后一行调用。整个调用包在 `repo.transaction` 内。
- **删除/新增符号**：删路由内的 `if` 链与 `requireAccount` 预检；新增 `applyAccountChange`、模块内 `ACCOUNT_CHANGES`。
- **测试影响**：新增「混合变更 400」「未知状态 400」「归档未确认 400」；现有 PATCH 用例经路由仍走通。
- **自证**：`rg -n "body\?\.(status|displayName)" src/server/identity/routes.js` → 0 命中；`rg -n "ACCOUNT_CHANGES" src/server` → 仅 binding.js。
- **同步点**：2（routes.js、binding.js）。
- **[选择]**：混合变更返回 400 而非按固定顺序全部执行。理由：556/557/559 是三条独立动作，原件未定义组合语义；顺序执行会把「吞掉一个变更」换成「悄悄多做一个变更」。替代：按 `status` 优先执行并忽略 `displayName`——即现状缺陷的镜像。

### R13 字段与账号存在性校验只留一层

- **来源**：Q02；(c) 的修正部分。
- **根因**：POST 的三字段在路由 `requireFields` 与领域 `binding_fields_required` 各判一次且集合不等价（原值 vs 转换后）；PATCH 先 `requireAccount` 再在四个动作里各查一次，每个成功 PATCH 共 3 次 `getAccount`，其中 1 次是重复前置。
- **落点**：`src/server/identity/routes.js`、`src/server/identity/binding.js`、`src/server/identity/names.js`。
- **改法**：删除 `requireFields`；`writeBinding` 入口做唯一一次归一化+校验（`Number(artistId)` 为整数且 >0、`platform` 非空字符串、`accountUid` 非空字符串，否则 `binding_fields_required`），路由只透传 `body ?? {}`；PATCH 删除 `requireAccount` 预检，四个动作各自保留一次存在性检查（`requireAccount` 仍是唯一实现）。传输层只保留 body 对象形态与路径 ID 解析。错误构造集中到新建的 `src/server/errors.js`（`badRequest`/`notFound`），`routes.js`、`binding.js`、`names.js` 删除各自本地副本。
- **删除/新增符号**：删 `routes.js#requireFields` 与三处本地 `badRequest`/`notFound`；新增 `errors.js`（新文件）、`writeBinding` 内 `normalizeBindingInput`。
- **测试影响**：`routes.test.js:82-84` 的错误码由 `artistId_required` 改为 `binding_fields_required`；新增「PATCH 只查一次」的可观察断言（用计数仓储包装）。
- **自证**：`rg -n "requireFields" src` → 0；`rg -n "new Error\('(account|artist|name)_not_found'\)" src` → 0；`rg -n "getAccount" src/server/identity/routes.js` → 0。
- **同步点**：3（routes.js、binding.js、names.js）。该项属错误构造这一基础设施的收敛，不是业务事实，不计入 §1.2 判据 5；若主控按更严口径计入，则 R13 拆成「校验单层」（2）与「错误收敛」（3）两次提交。
- **[选择]**：`platform` 只接受非空字符串。理由：平台标识在全部用例与规则里是字母代码；原路由 `String(body.platform)` 会把数字悄悄转成 `"1"`。替代：继续 `String()` 强转——把类型错误推迟到查询返回空。

### R14 清理无产品消费者的公开面

- **来源**：Q12；(e) 的修正部分。
- **根因**：四个公开面与一个测试助手没有现实消费者，先替不存在的调用方定契约；其中 `bindingSnapshot` 是纯测试快照却放在产品域。
- **落点**：`repository.js`、`conflicts.js`、`web/shell/api.js`、`web/shell/routes.js`、`web/shell/theme.js`。
- **改法**（逐个判定，不打包）：

  | 符号 | 处理 | 依据 |
  |---|---|---|
  | `repository.listFetchScope` | 删 | 完全无调用方；且 R03 删列后只剩重复集合查询 |
  | `repository.setArtistFirstFullDone` | 删 | R03 |
  | `repository.listSelection` | **保留** | 12 的「多选」与 SUP-11/13 的勾选集合快照需整体读取；删掉会把集合读取责任移进测试 |
  | `repository.getFetchScope` | **保留** | 543/547/554/559/561 的状态断言对象；B04 调度侧将消费（跨批接缝） |
  | `repository.listEvents` | **保留** | 537/538/539 留痕断言与审计读取 |
  | `conflicts.bindingSnapshot` | 移出产品 | 纯测试助手，迁入 `tests/integration/identity/_fixture.js` |
  | `web/shell/api.js`（`api.get/post`） | 删文件 | 无消费者；M5 建首个消费者时按 R16 口径重建 |
  | `web/shell/routes.js`（`openTarget`） | 删文件 | 无消费者；121/123 深链在 M5 建面时按 §5.4 重建 |
  | `web/shell/theme.js#setDark` | 删函数 | 无消费者；明暗切换在 B05 建面时重建 |

- **删除/新增符号**：删 2 个文件、1 个函数、2 个仓储成员、1 个领域导出；`bindingSnapshot` 落到测试夹具。
- **测试影响**：`conflicts.test.js` 改从夹具导入快照助手；无其他测试引用。
- **自证**：`rg -n "listFetchScope|bindingSnapshot|openTarget|setDark|export const api" src tests` → 0 命中。
- **同步点**：3（repository.js、conflicts.js、web/theme.js；两个文件删除不计）。
- **[选择]**：删除而非保留到 M5。理由：Q12 要求移除无现实消费者的可选公开面；同批 M5 建面时消费者与契约同时出现，重建成本 3 个小文件，低于长期维护一个无人验证的封装。替代：保留并在 M5 接上——Q12 不通过。**方案层同步**：`construction-plan.md` §2.5 的文件清单与 §5.4 的 `openTarget` 条目需主控改行（本文件不越权改）。

### R15 收窄配置与静态文件的过宽回退

- **来源**：Q13。
- **根因**：`readFileSync` 的 `catch {}` 把权限、目录类型等读失败都变成「配置缺失 → 默认值」；`statSync` 的 `catch {}` 把非「不存在」的失败变成 404，掩盖真实故障。
- **落点**：`src/server/config.js`、`src/server/http.js`。
- **改法**：`config.js` 只在 `err.code === 'ENOENT'` 时返回 `{}`，其余抛出带文件路径与错误码的 `Error`；`http.js` 只在 `ENOENT`/`ENOTDIR` 时落到 404，其余交回外层错误通道（现有 `err.status ?? 500`）。
- **删除/新增符号**：删两处空 `catch`；无新增导出。
- **测试影响**：新增「配置路径是目录 → 抛错」用例（二审探针的等价形态）；静态侧新增「父路径是文件 → ENOTDIR → 404」用例。
- **自证**：`rg -n "catch \{" src/server` → 0 命中（所有 catch 都绑定 `err`）。
- **同步点**：2（config.js、http.js）。
- **[选择]**：`EACCES` 分支不做用例。理由：Windows 下无法可移植地构造权限失败；该分支由单一 `throw` 表达，不构造等价于不虚构测试。

### R16 成功响应解析失败保持失败

- **来源**：Q14。
- **根因**：通用客户端把 `res.json()` 的解析失败降级为 `null`，并在 `res.ok` 时当成功返回；服务端成功路径恒为 `sendJson`，不存在「成功空响应」契约。
- **落点**：`src/web/shell/api.js`（随 R14 删除）。
- **改法**：文件删除即根因消除；同时把重建约束写死为方案条款：**该客户端只在出现真实消费者时创建；成功路径的 JSON 解析失败必须抛出，不得回退为 `null`；错误路径才允许读 `{error}` 并回退到 `http_<status>`**。M5 重建时按此实现并附「200 + 非法 JSON → 抛错」用例。
- **删除/新增符号**：删 `api` 对象与 `request`。
- **测试影响**：删除期无测试引用；重建期新增上述用例（§9 记为待建）。
- **自证**：`rg -n "catch\(\(\) => null\)|\.catch\(\(\)" src/web` → 0 命中。
- **同步点**：1（api.js，删除）。
- **[选择]**：以删除代替就地修 `catch`。理由：无消费者的封装无法用真实调用验证契约，修好的 `catch` 仍是未被验证的代码；删除后由首个消费者带着用例重建。替代：保留并只改 `catch`——Q12 仍不过。

### R17 名称检索合并为一份实现

- **来源**：Q08；(f) 的保留要求。
- **根因**：侧栏在 `artist-panel/query.js` 用 JS `includes` 过滤当前名/曾用名/平台名，身份域在 `repository.searchArtists` 用 SQL 搜全部有效名称；两份范围与匹配语义需同步。实测「只有 D 平台名、尚无账号」的画师：`searchArtists` 命中、`listArtistPanel` 不命中。
- **落点**：`src/server/identity/repository.js`（SQL）、`src/server/identity/names.js`（唯一入口）、`src/server/artist-panel/query.js`（消费方）。
- **改法**：`repository.searchArtists` 改为单条 SQL：`artist_name`（`is_falsified = 0`，全部 kind）`UNION` `account.display_name`，条件统一为 `LIKE '%term%' ESCAPE '\'`（拉丁字母大小写不敏感由 SQLite 默认 `LIKE` 提供），去掉冗余的 `n.name = ?`；`names.searchArtists` 保持现有返回形状；`query.js` 删除本地 JS 过滤，改为先取命中 id 集合再筛行。侧栏与搜索框共用这一份命中集合，UI 不合并。
- **删除/新增符号**：删 `query.js` 的三段 `includes` 过滤；`repository.searchArtists` 的 SQL 重写。
- **测试影响**：550/563/564 的现有断言不受影响；新增「侧栏与身份检索同集合」「大小写不敏感」「任意位置子串」「已证伪排除」用例，见 §9。
- **自证**：`rg -n "includes\(needle\)" src` → 0；`rg -n "LIKE" src/server` → 仅 repository.js 的 `searchArtists`。
- **同步点**：2（repository.js、query.js）。
- **[选择]**：检索范围取「画师名（含曾用/平台/别名）+ 账号显示名」并集。理由：侧栏字段范围（G-CAND-366）与身份检索（GM-090）合并到一处实现时必须取并集，否则任一侧被收窄；`account.display_name` 即列表上显示的名字。替代：保留两个函数——Q08 不通过；或只搜 `artist_name`——侧栏现有「平台显示名可搜」行为被收窄。
- **[选择]**：`artist_name` 的全部 kind 参与、只排除 `is_falsified = 1`。理由：G-CAND-78 排除的是已证伪别名，不是 `former`/`platform`。

### R18 测试断言与产品事实解耦

- **来源**：Q15。
- **根因**：绑定入口测试冻结整张路由表；「无封面」测试硬绑账号创建端点；迁移版号在 `db.test.js` 四处硬编码；改一处产品事实要同步改两份测试。
- **落点**：`tests/integration/identity/routes.test.js`、`tests/integration/identity/schema-negative.test.js`、`tests/integration/server/db.test.js`。
- **改法**：
  1. `routes.test.js` 删整表 `deepEqual`，改为定向断言：绑定写入端点集合恰为 `POST /api/accounts` 与 `POST /api/binding-candidates/:id/confirm` 两项；并行绑定路径正则 0 命中；`POST /api/artists` 0 命中。
  2. `schema-negative.test.js:65` 删「必须存在 `POST /api/accounts`」，改为 `routes.length > 0`（身份管理仍在）与既有封面负向断言。
  3. `db.test.js` 用一处 `expectedVersion()`（读迁移目录最大编号）替换四处 `6`。
- **删除/新增符号**：删整表白名单、删端点耦合断言、删四处字面量。
- **测试影响**：见 §9；净 seq 覆盖不变。
- **自证**：`rg -n "assert\.deepEqual\(keys" tests` → 0；`rg -n "version, 6|equal\(version, 6|second, 6|third, 6" tests` → 0；`rg -n "POST' && r\.path === '/api/accounts'" tests/integration/identity/schema-negative.test.js` → 0。
- **同步点**：3（三个测试文件）。
- **[选择]**：版本期望从目录推导而非产品导出常量。理由：产品不应为测试新增公开面（Q12 同向）；目录即唯一事实源。

### R19 冲突夹具改为有出处的存量样本

- **来源**：Q06；裁定A。
- **根因**：原夹具以「该形态无法由 `writeBinding` 造出」为由自造「导入/历史」前提，而当时产品没有任何导入入口，正例因此不可达；同时检测结果与真实仲裁事实（改判/解绑）脱节。
- **落点**：`tests/integration/identity/_fixture.js`、`tests/integration/identity/conflicts.test.js`。
- **改法**：夹具改名 `legacyBindingConflictFixture`，构造**用户样本的最小等价数据**：平台 `p`、显示名 `MeioN`、账号 UID 用占位值、两名画师 `meion` 与 `niliu_chahui`；第一条经 `seedBinding`（产品路径）带强证据，第二条经 `repo.addAccount`（存量/导入灌入形态）后调用 `reconcileConflicts`（灌入收尾）。夹具注释写明样本出处与「灌入不是绑定入口」，不写任何绝对路径。删除「无法由 writeBinding 造出」的免责句。
- **删除/新增符号**：`conflictFixture` 改名并重写；`CONFLICT_EVIDENCE` 保留；新增 `bindingSnapshot`（从产品迁入）。
- **测试影响**：58 的五个用例改写；新增「改判后冲突解除」「解绑后冲突解除且不复活」，见 §9。
- **自证**：`rg -n "导入/历史|无法由 writeBinding 造出" tests` → 0；`rg -n "MeioN|meion|niliu_chahui" tests` → 仅夹具；`rg -n "[A-Za-z]:\\\\" tests` → 0（无绝对路径）。
- **同步点**：1（夹具）。
- **[选择]**：正例取存量/导入形态，产品写入只做「解除」。理由：在人工优先仲裁下，产品写入不会产生跨画师重复键，硬造产品侧正例就是重犯 Q06；裁定A 已明确该来源合法。替代：保留原夹具——Q06 不通过。

## 3. schema 专节

### 3.1 001 完整列清单（合并 005/006 后）

```sql
-- 身份域基线（B03 / M1）：一次建全，不再由后续迁移补列。
CREATE TABLE artist (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending_identity'
    CHECK (status IN ('pending_identity','confirmed'))            -- 547/554/裁定C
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
CREATE INDEX account_platform_uid ON account (platform, account_uid);   -- 58/66/裁定B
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
CREATE TABLE identity_conflict (                                   -- 58/裁定B
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  detected_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT,
  PRIMARY KEY (platform, account_uid)
);
```

### 3.2 002—004 保留的理由与不动边界

- 002 建归属/参与/审核/建议 5 表，003 建账号健康 4 表，004 建本地图库 4 表；三份是**不同域**的预建结构，不是同一身份表的连续修补，与 005/006 性质不同。
- 这 13 张表当前无业务读写者，由 `db.test.js` 的表清单冻结；它们服务 B04/B05/B06 的规则组（方案 §4 表归属列），删掉会把「域边界」并进身份域。
- **不动边界**：002—004 本次逐字节不改；不合并编号、不改表名、不加列。整改后迁移文件集为 `001_identity.sql`、`002_attribution.sql`、`003_account_health.sql`、`004_library.sql` 四份。

### 3.3 三列 NOT NULL 与既有唯一索引

- `binding_candidate(artist_id, platform, account_uid)` 三列 `NOT NULL`；`display_name`/`evidence`/`status` 保持默认值，使既有 `addCandidate` 调用不需要改签名。
- `binding_candidate_pending_unique` 是部分唯一索引（`WHERE status = 'pending'`），与非空约束共同保证「同一账号对不重复入队」（540/548），不新增第二条唯一性表达。

### 3.4 迁移版本与本地库

- 迁移文件集变为 001—004，`PRAGMA user_version` 最大值为 4；`db.test.js` 的期望值由 `expectedVersion()` 从目录推导（R18），产品侧不导出常量。
- `db.js` 在 `current > maxVersion` 时抛错（库比代码新），避免静默降级（[选择] 见 §11 S10）。
- **操作步骤**：整改后首次运行前删除 `.data/r275.db`（现为 v4 开发库，`.gitignore` 已排除、D2 允许删库重建）。该库早于 005/006，若不删，`user_version = 4` 会让新的 001 被跳过而缺列——这是本次唯一的破坏性操作，已列入 §10 步骤 G0。
- 测试全部使用 `mkdtemp` 临时库，不受影响。

## 4. 状态模型专节

### 4.1 两个值域（分开列出，不共用字符串）

| 载体 | 列 | 取值 | 语义 | 显示文案 |
|---|---|---|---|---|
| 画师 | `artist.status` | `pending_identity` | 身份未确认（547/554；裁定C 的归零落点） | 「待识别」 |
| 画师 | `artist.status` | `confirmed` | 身份已确认（543/547(3)） | 无独立标签 |
| 账号 | `account.status` | `active` | 正常（559） | 正常色 |
| 账号 | `account.status` | `pending_archive` | 永久注销待人工决定归档（557/558） | 「账号待确认」 |
| 账号 | `account.status` | `archived` | 已归档（557/559） | 已归档态 |

- 两个值域**字符串不相交**，各自有 `CHECK` 约束；`artist.status` 写 `pending_archive` 必须被数据库拒绝，反之亦然。
- 「账号待确认」**不落画师列**：它由 `account.status === 'pending_archive'` 派生，画师行只带布尔 `pendingArchive`（`artist-panel/query.js`）。
- 二者可同时为真（画师待识别 + 某账号待确认），此时是两个独立标签、两套文案，不得合并成一个状态或互相替代。

### 4.2 三出口统一到一个领域操作

```js
// identity/binding.js（模块内）
function rebalanceArtist(repo, artistId) {
  const remaining = repo.countEffectiveAccounts(artistId);
  if (remaining > 0) afterBind(repo, artistId, { confirm: true });   // 与绑定后置同一出口
  else { repo.setArtistStatus(artistId, 'pending_identity'); repo.removeFetchScope(artistId); }
  return remaining;
}
```

| 出口 | 调用点 | 调用时机 |
|---|---|---|
| 解绑最后一账号 | `unbindAccount` | `repo.deleteAccount(accountId)` 之后 |
| 改判迁走最后一条 | `writeBinding` 人工改判分支 | `repo.reassignAccount(...)` 之后，对**改判前记录的 `fromArtistId`** |
| 归档 | `archiveAccount` | `repo.updateAccount(id, {status:'archived'})` 之后 |
| （恢复） | `restoreAccount` | `repo.updateAccount(id, {status:'active'})` 之后，复用同一函数 |

- 三出口与恢复**全部在 R06 事务内**；`rebalanceArtist` 不删画师行，全仓也不存在 `deleteArtist` 或 `DELETE FROM artist`。
- 归零时同步移出 `artist_fetch_scope`：547 规定待识别不进抓取集合，状态回「待识别」后仍留在集合内即自相矛盾。该移除是 547 + 裁定C 的推论，不新增状态位。

## 5. 冲突检测专节

### 5.1 写入时检测的触发点（函数 + 语句之后）

| # | 函数 | 触发位置 | 判定键 |
|---:|---|---|---|
| 1 | `writeBinding`（新建分支） | `repo.addAccount({...})` 返回 `accountId` 之后、`afterBind` 之前 | 本次 `platform + accountUid` |
| 2 | `writeBinding`（人工覆盖自动分支） | `repo.reassignAccount(auto.id, ...)`、`rebalanceArtist(fromArtistId)`、`afterBind` 之后 | 同上 |
| 3 | `writeBinding`（人工改判分支） | `repo.reassignAccount(manual.id, ...)`、`rebalanceArtist(fromArtistId)`、`afterBind` 之后 | 同上 |
| 4 | `unbindAccount` | `repo.deleteAccount(accountId)` 与 `rebalanceArtist` 之后 | 被删行的 `platform + account_uid` |
| 5 | `archiveAccount` | `repo.updateAccount(...,'archived')` 与 `rebalanceArtist` 之后 | 该行键（归档退出有效集，可能解除冲突） |
| 6 | `restoreAccount` | `repo.updateAccount(...,'active')` 与 `rebalanceArtist` 之后 | 该行键（恢复可能重新构成冲突） |
| 7 | `reconcileConflicts`（存量/导入收尾） | 灌入事务末尾一次调用 | 全部重复键 |

- 跳过分支（自动命中人工、幂等重复绑定、自动命中已绑定）**不改状态，不触发**，避免无变更写入。
- `requestArchive` 不改有效集（557(3) 下 `pending_archive` 仍有效），不触发。

### 5.2 「来源含存量」不等于每次请求全表扫描

1. **写路径按键**：`listConflictingAccountKeys({platform, accountUid})` 带键过滤，走 `account_platform_uid` 索引，命中集为该键下的行（通常 1—2 行），无全表扫描。
2. **读路径只读**：`GET /api/identity/conflicts` → `detectConflicts` 只取 `identity_conflict` 中 `status = 'open'` 的行，再按键取账号行；没有 `GROUP BY`、没有全表遍历。打开面板不触发任何判定（裁定B）。
3. **存量/导入只在收尾算一次**：`reconcileConflicts` 做一次 `GROUP BY … HAVING COUNT(DISTINCT artist_id) > 1`，与 open 行做差集后开/解；只在灌入事务末尾调用，不在请求路径上。
4. **状态唯一**：`identity_conflict` 只存键与状态；画师列表与证据每次从 `account` 行读（R05 的唯一投影），不存在第二份证据副本。

### 5.3 真实样本如何进测试

- 样本出处：用户 2026-11-04 提供的真实数据 `P[MeioN] → meion | niliu_chahui`（同一 P 站账号同时挂在 `meion` 与 `niliu_chahui` 两条画师记录）。
- 等价最小夹具（`tests/integration/identity/_fixture.js#legacyBindingConflictFixture`）：

  | 项 | 取值 | 说明 |
  |---|---|---|
  | 平台 | `p` | 样本平台字母 |
  | 账号 UID | `900001` | **占位值**，不声称真实；样本只提供平台、显示名与两个画师名 |
  | 显示名 | `MeioN` | 样本原文 |
  | 画师 1 | `meion` | 经 `registerArtist` + `renameArtist`，账号经 `seedBinding`（产品写入路径）带强证据 |
  | 画师 2 | `niliu_chahui` | 经 `registerArtist` + `renameArtist`，账号经 `repo.addAccount`（存量/导入灌入形态） |

- 灌入后必须调用 `reconcileConflicts(repo)`，模拟导入收尾；夹具注释写明「灌入不是绑定入口，绑定入口仍只有两处」。
- 断言链：`detectConflicts` 返回 1 条、两名画师、证据含 `homepage_link`；随后 `writeBinding` 改判到 `meion` → 冲突解除；再 `detectConflicts` 仍为空（不复活）。
- 夹具内**不得出现任何绝对路径**；样本只以「平台 + 显示名 + 两名画师名」的形式进入。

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
| `writeBinding` | 账号写入/改判 + 后置 + 原画师重算 + 冲突刷新 + 事件 |
| `confirmCandidate` | 写绑定 + 候选状态 + 事件 |
| `denyCandidate` | 候选状态 + 事件（+ 可选建画师与写绑定） |
| `unbindAccount` | 删账号 + 原画师重算 + 冲突刷新 + 事件 |
| `requestArchive` / `archiveAccount` / `restoreAccount` | 状态变更 + 事件（后两者另加重算与冲突刷新） |
| `applyAccountChange` | 分支动作（改名/待归档/归档/恢复）+ 各自的重算与刷新 |
| `reconcileConflicts` | 批量开/解冲突 |

### 6.3 失败回滚的验证方式

新增 `tests/integration/identity/transaction.test.js`：在临时库上 `CREATE TRIGGER` 令 `identity_event` 插入报错 → 调用 `writeBinding` 必须抛错，且断言 `countAccounts === 0`、`getArtist().status` 与调用前一致、`listEvents().length === 0`、`listOpenConflicts().length === 0`。触发器是故障注入，不是产品结构；用例结束即 `DROP TRIGGER`（临时库随 `t.after` 删除）。

## 7. 行投影专节

- **单一映射**：`repository.js` 内 `ACCOUNT_FIELDS` + `toAccount(row)`；`getAccount`、`listAccounts`、`listAllAccounts`、`listAccountsByPlatformUid` 全部经由它，四份 SELECT 只差 `WHERE`/`ORDER BY`。
- **形状一致**：四条读路径返回同一键集（`id/artist_id/platform/account_uid/display_name/status/binding_origin/first_full_done/bindingEvidence`），`bindingEvidence` 恒为已解码数组；幂等人工绑定、新建、改判三种返回不再有形状差。
- **编解码单点**：账号证据的 `JSON.stringify` 在 `addAccount` 内、`JSON.parse` 在 `toAccount` 内；候选证据的编码在 `addCandidate`、解码在 `getCandidate`——两处各自成对，但同一实体的编解码只在仓储发生，领域不再接触字符串。
- **自证**：`rg -n "binding_evidence|bindingEvidence" src/server` → 仅 `repository.js`；`rg -n "JSON\.(parse|stringify)" src/server` → 仅 `repository.js`；`rg -n "SELECT id, artist_id, platform" src/server` → 0（列清单只出现在 `ACCOUNT_FIELDS` 一处）。

## 8. 检索专节

- **唯一实现**：`repository.searchArtists(term)` 一条 SQL，`artist_name`（`is_falsified = 0`，全部 kind）与 `account.display_name` 做 `UNION`，条件 `LIKE '%term%' ESCAPE '\'`；`names.searchArtists` 只做结果整形；`artist-panel/query.js` 只消费命中 id 集合。
- **匹配语义**（判据回 G-CAND-365/366/367、GM-090/243/294、G-CAND-78）：
  - 范围：当前名、曾用名、平台名、别名、账号显示名；排除 `is_falsified = 1`。
  - 位置：连续子串，任意位置，不要求前缀。
  - 大小写：拉丁字母不敏感（SQLite `LIKE` 默认行为，仅对 ASCII 生效，与规则只覆盖拉丁字母一致）。
  - 转义：`%`、`_`、`\` 按 `ESCAPE '\'` 处理，用户输入不改变匹配模式。
- **侧栏与搜索框共用、UI 不合并**：两者都调用 `listArtistPanel({ q })` / `names.searchArtists`，命中集合相同；`PanelHeader.vue`（搜索框）与 `ArtistRow.vue`（侧栏行）仍是各自组件，不改布局、不共用组件状态。
- **不并入的路径**：seq 66 的平台+UID 精确检索是另一条只读路径（`listAccountsByPlatformUid`），不参与名称子串匹配，也不与名称搜索叠加；UID 跨画师重复时返回全部命中并走冲突提醒，不择一。
- **自证**：`rg -n "includes\(needle\)" src` → 0；`rg -n "LIKE" src/server` → 仅 `repository.js`；`rg -n "searchArtists" src/server` → repository（SQL）、names（整形）、query（消费）三处，语义只有一份。

## 9. 测试调整清单

### 9.1 删除的虚构夹具/断言

| 位置 | 删除内容 | 原因 |
|---|---|---|
| `_fixture.js:30-34` | 「该形态无法由 `writeBinding` 造出……导入/历史数据形态」免责句 | Q06 的自造前提；裁定A 已给出合法来源，改为有出处的存量样本 |
| `_fixture.js:53-59` | 直接经仓储写入、无灌入收尾的 `repo.addAccount` | 改为「灌入 + `reconcileConflicts`」两步，形态可核 |
| `binding.test.js:14,43-45` | `resolveBinding` 导入与三行断言 | Q05：产品无此入口 |
| `binding.test.js:155` | `listEvents('binding_conflict')` | 事件改名 `binding_reassigned`（R11） |
| `conflicts.test.js:4,40,44,59,61` | 从产品导入 `bindingSnapshot` | Q12：测试助手移入夹具 |
| `routes.test.js:31-40` | 整张路由表 `deepEqual` | Q15：加一条无关路由即误报 |
| `schema-negative.test.js:65` | 「必须存在 `POST /api/accounts`」 | Q15：无封面测试绑死账号端点 |
| `db.test.js:47,48,61,63` | 四处字面量 `6` | Q15：同一版号事实四处维护 |
| `repository.test.js:50-52,183,190` | 画师级 `first_full_done` 读写 | R03：列删除 |

### 9.2 新增的承接断言

| 对应 | 文件（新增或改写） | 断言 |
|---|---|---|
| R01/R02/R04 | `db.test.js`、`schema-negative.test.js` | 表清单含 `identity_conflict`；候选三列 `NOT NULL`（插 NULL 抛错）；`artist.status` 拒收 `pending_archive` |
| R03 | `repository.test.js` | 545：收录即存在 scope 行；561：恢复只清账号级标记，画师级标记不存在 |
| R05 | `repository.test.js` | 四个读路径键集一致；幂等人工绑定返回含 `bindingEvidence` 且为数组 |
| R06 | `transaction.test.js`（新） | 故障注入后账号/状态/事件/冲突全回滚 |
| R07 | `binding.test.js` | 自动绑定 + 已确认画师入范围；自动绑定 + 待识别不入范围 |
| R08 | `binding.test.js`、`repository.test.js` | 三出口归零后 `artist.status === 'pending_identity'`、`getFetchScope === null`、画师行仍在 |
| R10 | `binding.test.js`（新用例） | 模块不导出 `STRONG_EVIDENCE_KINDS`；`probe_new` 仍判弱 |
| R11 | `conflicts.test.js` | 写入即产生 open 行；改判/解绑后 resolved；`detectConflicts` 只读 |
| R12 | `routes.test.js` | 混合变更 400 `ambiguous_account_change`；未知状态 400 |
| R13 | `routes.test.js` | 缺字段 400 `binding_fields_required`；PATCH 每次只 `getAccount` 一次（计数仓储） |
| R14 | `schema-negative.test.js`（新用例） | `listFetchScope`/`setArtistFirstFullDone` 不在仓储键集；`bindingSnapshot` 不在产品导出 |
| R15 | `config.test.js`、`http.test.js` | 配置路径为目录 → 抛错；静态父路径为文件 → 404 |
| R17 | `names.test.js`、`query` 用例 | 侧栏与身份检索命中集合相同；`ming`/`MING` 同命中；子串任意位置；已证伪 0 命中 |
| R18 | `db.test.js` | `expectedVersion()` 单点；增删迁移文件不需要改四处 |
| R19 | `conflicts.test.js` | 样本夹具 → 冲突 1 条 → 改判解除 → 不复活 |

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

证明步骤：① 保存整改前两行输出（上表 + `50`）；② 整改后重跑，逐项比对集合差集为空、计数不减；③ 把两行输出原文存入 `artifacts/B03/evidence/r2-test-coverage.txt`，与 `npm test` 输出同批归档。任何 seq 消失必须在 §9.2 找到替代用例，否则不得合入。

## 10. 实施顺序与验证

### 10.1 分组提交顺序

| 组 | 内容 | 包含项 | 该组完成即跑 |
|---|---|---|---|
| G0 | 删除 `.data/r275.db`（v4 开发库） | §3.4 | `node -e` 打开新库并 `migrate` 一次，确认 `user_version = 4` 且 `identity_event`/`identity_conflict` 存在 |
| G1 | schema | R01—R04 | `node --test tests/integration/server/db.test.js`、`node tools/verify-batch-table.mjs B03` |
| G2 | 基座与仓储 | R05、R06、R14（仓储部分）、R15 | `node --test tests/integration/server tests/unit/server` |
| G3 | 领域 | R07—R11、R17 | `node --test tests/integration/identity tests/unit/identity` |
| G4 | 路由 | R12、R13 | `node --test tests/integration/identity/routes.test.js` |
| G5 | web 与测试结构 | R14（web 部分）、R16、R18、R19 | `npm test` |

顺序理由：schema 先落，仓储投影与事务其次，领域依赖二者，路由只做一层薄壳，测试结构与 web 清理最后收口；每组的出口是下一组的输入，不并行改同一文件。

### 10.2 最终验证

```bash
npm test
npm run build
node tools/verify-batch-plan.mjs      # 末行 PASS V1–V7
node tools/verify-schedule.mjs        # 末行 PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03 # 末行 PASS BATCH-TABLE B03
```

- 重出 `artifacts/B03/candidates/m01-tree.txt`：整改后文件集变化（删 4 个：005、006、`web/shell/api.js`、`web/shell/routes.js`；增 2 个：`src/server/errors.js`、`tests/integration/identity/transaction.test.js`；其余为改写），必须按原格式重生成 `路径 字节数 SHA256`（按路径排序、正斜杠、小写十六进制），旧清单作废、不覆盖式追加。
- 证据落 `artifacts/B03/evidence/r2-*.txt`：`r2-test.txt`、`r2-build.txt`、`r2-verify.txt`、`r2-test-coverage.txt`、`r2-tree.txt`。
- `fill.json` 判定字段本次不动（整改不改任何 seq 的「未实现」判定）；若施工中必须改，按内容层回一审。

## 11. 风险与 [选择] 汇总

### 11.1 [选择] 汇总

| # | 事项 | 取舍 | 理由 | 替代 | 影响文件 |
|---|---|---|---|---|---|
| S1 | 基线形态 | 001 一次建全，删 005/006，开发期删库重建 | 未发布数据；后置补列即 Q04 | 保留增量链（Q04 不过） | 001、005、006 |
| S2 | 迁移版本期望 | 测试从目录推导 | 产品不为测试加公开面 | 产品导出常量 | db.test.js |
| S3 | 冲突状态存放 | `identity_conflict` 只存键+状态 | 裁定B 禁读时检测；「不复活」需当前态 | 读时 `GROUP BY`；只写事件 | 001、repository、binding、conflicts |
| S4 | 有效绑定定义 | `status <> 'archived'`（`pending_archive` 计入） | 557(3) 保留绑定；裁定C 以「归档」为归零出口 | 只计 `active` | repository、binding |
| S5 | 归档账号与冲突 | 不参与冲突判定（并入 S4） | G-CAND-63 的「有效绑定」 | 全部行参与 | repository |
| S6 | PATCH 混合变更 | 返回 400 `ambiguous_account_change` | 原件未定义组合语义，顺序执行=悄悄多做 | 按状态优先执行 | binding、routes |
| S7 | 检索范围 | 画师名（全 kind）+ 账号显示名并集 | 侧栏字段范围与身份检索合并必须取并集 | 只搜 `artist_name` | repository、query |
| S8 | web 三个公开面 | 删除，M5 建消费者时重建 | Q12/Q14；无消费者即无契约可验 | 保留并只改 `catch` | api.js、routes.js、theme.js |
| S9 | 领域错误 | 仍携带 `status`，构造集中在 `errors.js` | `http.js` 已按 `err.status` 映射，改动最小 | 领域返回结果对象 | errors.js、http.js |
| S10 | 库比代码新 | `migrate` 抛错 | 防止静默跳过 | 静默忽略 | db.js |
| S11 | 归零移出抓取集合 | 归零即 `removeFetchScope` | 547：待识别不进集合 | 保留集合行 | binding、repository |
| S12 | 改判事件名 | `binding_conflict` → `binding_reassigned` | 该事件记录改判，不是冲突 | 保留旧名 | binding |

### 11.2 风险

| # | 风险 | 影响 | 处置 |
|---|---|---|---|
| 1 | 删除 `.data/r275.db` 是破坏性操作 | 本地开发数据丢失 | 该库为 M0 空壳库（无业务表数据），`.gitignore` 已排除；执行前由主控确认 |
| 2 | 迁移编号回落到 4，外部若有 v5/v6 库会静默不升级 | 缺列 | §3.4 的 `current > maxVersion` fail-fast 覆盖「库更新」；「库更旧」仅本机开发库一例，用 G0 删除解决 |
| 3 | 删除 web 三文件属方案层变更 | `construction-plan.md` §2.5/§5.4 与实际不符 | 主控改行；本文件不越权 |
| 4 | 冲突持久化表是新增结构 | 多一张派生表 | 只存键+状态；证据/画师唯一来源仍是 `account` |
| 5 | `reconcileConflicts` 依赖导入方在收尾调用 | 漏调则存量冲突不显示 | 在 `construction-plan.md` §3.3 的跨域调用点表登记该接缝；B07/B10 施工时按该表加行 |
| 6 | `LIKE` 的大小写不敏感仅覆盖 ASCII | 非拉丁字符集无大小写折叠 | 与 G-CAND-367 只覆盖拉丁字母一致，不做额外折叠 |
| 7 | 删除 `api.js` 后 M5 重建 | 短期空窗 | M5 首个消费者与用例同批落地；R16 条款约束实现 |

### 11.3 需主控确认（最多 3 点）

- **K1 裁定编号**：本轮三条功能裁定与 `fill.json` `notes[13]` 的「裁定一/二/三」同号异义。本文件以 A/B/C 指代并保持内容不变；是否在 `fill.json` 新增 `notes[16]` 正式登记（内容层，需回一审）由主控定。
- **K2 有效绑定定义**（S4/S5）：`archived` 退出「有效绑定」、`pending_archive` 仍计入，直接决定「归档是否使画师归零」与「归档账号是否参与冲突」。原件与裁定均未逐字覆盖该边界，本方案按 557(3) 与裁定C 推定为上述取值。
- **K3 半径口径**：本文件按「正常分层三件套不算」计同步点（§1.2），与二审报告的「产品/测试合计 ≥3 即 FAIL」字面口径不同。若主控沿用二审口径，schema 类改动（001 + repository + 测试）仍会触线，需另行裁定。
