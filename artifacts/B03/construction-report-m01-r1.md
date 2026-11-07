# B03 整改施工报告 m01-r1

> 判据 = 项目最高要求（五项原文照抄）：
> 1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

- 施工唯一入口：`artifacts/B03/remediation-plan-r8.md` §0.2 合并指针表。开工先读 §0.2 全表与「作废与覆盖」清单，再按「编码席须读」列逐节读方案原件（r4 原件、r5 §8.1、r5 §3—§7、r6 §2—§4、r7 §2/§3 叠加 r8 §2/§3、r8 §2/§3），未只凭派单推断改法。
- 当前有效方案 = r4 保留项（以 r5 §8.1 清单为准）+ r5 §3—§7 修订 + r6 §2—§4 补标 + r7 §2/§3 文字修正（剔除被 r8 覆盖的 r7:460/469/487）+ r8 §2/§3 文字修正。
- 角色：编码执行代理。不改方案、不改判据，只落代码与测试。工作目录 `d:/program files/tools/codeg-YDP/`。
- 方案原件一律只读：r4—r8 及其全部审核报告、`fill.json`、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md` 一字未改（§6 逐个报哈希）。
- 三个 `[选择]` 所选取不变：A 账号离开画师不回清来源键；B 空 display_name 登记空名；C writeBinding 只登记不重算。不新增 `[选择]` 标签。r6 §2—§4 补标、r7 §2/§3、r8 §2/§3 均属方案文档层（标签与文字修正），本席不改方案原件，仅按「编码席须读」核对三个所选取不变、不落代码。
- 挂账不回流：seq 552、seq 539、`identity_event` 未登 §4、`/api/health` 未登 §5.1、用例名宽于实现，全部不在本次施工范围，未顺手修。
- 未读取 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接生产实例。
- 产出编码：全部 UTF-8 无 BOM、LF 行尾；`m01-tree.txt` 按旧版格式（40 LF、末行无 LF）。

## 0. 施工范围与产出

- 施工范围：**8 个既有文件**（`src/` 6 个、`tests/` 2 个），零新增产品文件、零删除产品文件；`src/`+`tests/` 仍为 37 文件，`m01-tree.txt` 仍为 41 项。
- 施工项数：18 项（R2C-01—04 及方案所列各整改项，见 §2）。
- 产出：
  1. 改后的 `src/` 与 `tests/`（8 文件，无施工范围外改动）；
  2. 重出的 `artifacts/B03/candidates/m01-tree.txt`（41 项，`4132 B / AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980`）；
  3. 本报告 `artifacts/B03/construction-report-m01-r1.md`。

## 1. 开工第一步：哈希绑定表（实算 vs 派单）

### 1.1 派单点名 7 份文件（实算 `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`）

| 文件 | 派单字节 | 派单 SHA256 | 实算字节 | 实算 SHA256 | 比对 |
|---|---:|---|---:|---|---|
| `artifacts/B03/remediation-plan-r8.md` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | **FULL-MATCH** |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | **FULL-MATCH** |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 4132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | **FULL-MATCH** |

### 1.2 4 份 import 源文件（哈希见 r8 §1.1，派单仅给字节）

| 文件 | r8 §1.1 字节 | r8 §1.1 SHA256 | 实算字节 | 实算 SHA256 | 比对 |
|---|---:|---|---:|---|---|
| `src/server/identity/binding.js` | 13504 | `DAE86A0885D29199CAA7720235FD8CFAEFD29472A699F1CFD159915AA594F7C7` | 13504 | `DAE86A0885D29199CAA7720235FD8CFAEFD29472A699F1CFD159915AA594F7C7` | **FULL-MATCH** |
| `src/server/identity/names.js` | 4577 | `95A8FA1091BBF3489B402654BE98B4A55032554CCB38186CABABA9A9F56CAF56` | 4577 | `95A8FA1091BBF3489B402654BE98B4A55032554CCB38186CABABA9A9F56CAF56` | **FULL-MATCH** |
| `src/server/identity/repository.js` | 11251 | `CDC38D96EA71665AF9A401C996765498E65ACFF73AA6B67842402E5713C90E73` | 11251 | `CDC38D96EA71665AF9A401C996765498E65ACFF73AA6B67842402E5713C90E73` | **FULL-MATCH** |
| `src/server/db/migrations/001_identity.sql` | 2801 | `269B8946C2F432D508A2EF7E3A19E298A7CB84CC6035EE42412C3E232B61FA38` | 2801 | `269B8946C2F432D508A2EF7E3A19E298A7CB84CC6035EE42412C3E232B61FA38` | **FULL-MATCH** |

### 1.3 结论

11/11 FULL-MATCH（7 份点名 + 4 份 import 源），字节与 SHA256 全值一致 → **开工第一步通过、无 STOP**。运行时 `node --version` = `v24.21.0`。

## 2. 逐项施工清单（方案出处 → 实际改动）

「方案出处」行号取方案原件（r4/r5/r6/r7/r8）；「实际改动」行号取改后文件。方案原件只读、未改。

| # | 施工项 | 方案出处（文件:行） | 实际改动（文件:行） |
|---|---|---|---|
| 1 | `001_identity.sql` 一次成型：`artist.source_names TEXT NOT NULL DEFAULT '{}'` JSON 列；`artist_name.kind` CHECK 收窄删 `platform`；部分唯一索引 `WHERE kind='current'` | r4 §3.2（r4:106—120，具体 :110/:111/:112）；r5 §8.1（r5:603 保留）；派单硬约束 4 | `src/server/db/migrations/001_identity.sql:4`（source_names）、`:13`（CHECK）、`:19`（部分唯一索引） |
| 2 | `upsertPlatformName` → `ensureName`：命中既有行原样返回 id、绝不 UPDATE（不改 kind/source/is_falsified）；未命中 INSERT `kind='alias'` | r4 §3.3（r4:126—127）；r5 §8.1（r5:603 保留）；r5 §3.2 U1（r5:359—364） | `src/server/identity/repository.js:79—84` |
| 3 | 新增 `setSourceNames`（REPLACE 四键、缺席键清空）、`setSourceName`（单键 MERGE）、`currentSourceNames`（唯一权威读取：排除证伪、不排除 former、缺失/证伪为 null） | r4 §3.3（r4:128—133）；r5 §3.3 U2（r5:366—377） | `src/server/identity/repository.js:86—109` |
| 4 | `setCurrentName`：目标经 `ensureName` 保证存在、demote 旧 current→former 后再 promote、去掉 `UPDATE ... source=?`（U1 不可变出处） | r4 §3.3（r4:134）；r5 §3.2 U1（r5:359—364） | `src/server/identity/repository.js:111—117` |
| 5 | `names.js` 新增私有 `recomputeStandardName`（`resolveStandardName(currentSourceNames())` → `setCurrentName`），apply/rename 共用一处 | r5 §4.1（r5:399）、§4.2（r5:410—413） | `src/server/identity/names.js:15—19` |
| 6 | `applyArtistNames`：按 ywiki→y→d→p 取真值键成 snapshot → `setSourceNames` REPLACE → 单一权威重算；不再用临时 `sources` 定标准名 | r4 §3.4（r4:141—147）；r5 §4.1（r5:399） | `src/server/identity/names.js:22—31` |
| 7 | `renamePlatformAccount`：删「第一条 ywiki 行＋账号行 byPlatform」两套重建，改 `setSourceName`（MERGE 单键）＋ 单一权威重算；历史别名守卫原样保留 | r4 §3.4（r4:149—157、:158、:160）；r5 §4.1（r5:399） | `src/server/identity/names.js:42—55` |
| 8 | `binding.js` `writeBinding` 三入口登记来源事实（`addAccount` 后、两处 `reassignAccount` 后各一次 `setSourceName`），只登记不重算（[选择] C） | r5 §4.2 三入口表（r5:404—408，writeBinding 行 :408）、重算单一权威（r5:410）、边界（r5:415）；r5 §4.5（r5:449—454，点名 :108/:128/:140）；r6 §4（r6:195—210） | `src/server/identity/binding.js:107`（manual 改判）、`:128`（auto 覆盖改判）、`:141`（新账号） |
| 9 | 三个 `[选择]` 落地核对：A 不回清（离开入口不写旧画师 source_names）；B 登记空名（登记路径无真值过滤，传落定后 display_name 原值）；C 只登记不重算；`binding.js:101—104` 幂等提前返回保持现状语义（既不 setSourceName 也不 updateAccount） | r6 §2（r6:149—168）、§3（r6:172—191）、§4（r6:195—210）；r7 §2/§3（r7:453—498）；r8 §2/§3（r8:293—347）；r8 §1.2（r8:97）；派单硬约束 1、4 | `src/server/identity/binding.js:99—101`（幂等分支原样未动）、`:141`（displayName 原值，不过滤 `''`）、`:211—223`/`:236—248`（unbind/archive 不回清）、`binding.js` 全文 `setCurrentName|recomputeStandardName` 0 命中、三处 `setSourceName` 仅写目标 artist |
| 10 | R2C-03 `account-guard.js` 增 `requireArtist`/`requireName`/`requireCandidate`（与既有 `requireAccount` 并列，四码各一次），注释改「身份域存在性守卫」 | r4 §4.1（r4:180—187）、§4.2（r4:191—202）；r5 §5.1（r5:460—465 保留） | `src/server/identity/account-guard.js:1`、`:4`、`:10`、`:16`、`:22` |
| 11 | R2C-03 `binding.js` 6 处重复存在性判定改指 `require*`；`restoreAccount` 复用 `requireAccount`；`notFound` import 移除 | r4 §4.2（r4:193—202、:254—255）；r5 §5.1 保留 | `src/server/identity/binding.js:4—5`、`:20`、`:57`、`:88`、`:171`、`:190`、`:253` |
| 12 | R2C-03 `names.js` `falsifyAlias`/`restoreAlias` 的 `getName+notFound('name_not_found')` 改指 `requireName`；`notFound` import 移除 | r4 §4.2（r4:197）、§3.4（r4:160）；r5 §5.1 保留 | `src/server/identity/names.js:3`、`:70`、`:80` |
| 13 | R2C-04 `store.js` 撤 `uiState` 的 `export`、删 4 个零消费者字段 `filterMode`/`searchDraft`/`scroll`/`overlay`；保留 `panelOpen`+`export togglePanel()`+`Vue.observable` | r4 §5.1（r4:221—229）；r5 §6.1（r5:511—514 保留） | `src/web/shell/store.js:3—5`（注释与 `const uiState` 仅 `panelOpen`）、`:8—10` |
| 14 | 回归用例 E01a/E01b/E02（连续操作序列，断言 `currentName`/`formerNames`/`platformNames`/`searchArtists`，不验存储拓扑） | r4 §6.1（r4:252—301）；r5 §8.1（r5:606 保留） | `tests/integration/identity/names.test.js:135—146`、`:148—157`、`:159—174` |
| 15 | 回归用例 B01-bind-only（不先调 `applyArtistNames`，绑定后直接改名仍取 Y_BOUND） | r5 §4.3（r5:417—430） | `tests/integration/identity/names.test.js:176—183` |
| 16 | 541 用例删 `kind` 分类计数与行形态计数，只留 `currentName` + 三名 `searchArtists`；新增 binding 域 import | r5 §7.1/§7.2（r5:552—578）；r4 §6.1（r4:254） | `tests/integration/identity/names.test.js:13`、`:15—20` |
| 17 | R4SR-03 静态断言：四码各 1 处、全在 `account-guard.js`（`scan()` 目录契约，不传文件路径） | r5 §5.2（r5:466—485）；r4 §4.3（r4:204—208） | `tests/integration/identity/schema-negative.test.js:136—147` |
| 18 | R4SR-04 静态断言：`src/web` 三条（`export const uiState` 0、4 字段 0、`uiState` 仅 store.js）+ `tests` 区分检查文本与真实使用（恰只有 checker 命中） | r5 §6.2（r5:516—530）；r4 §5.2（r4:231—236） | `tests/integration/identity/schema-negative.test.js:148—158` |
| — | 重出 `m01-tree.txt`（41 项逐行：路径 ｜ 字节 ｜ SHA256 全值，LF 无 BOM、末行无 LF） | 派单产出 2；AGENTS.md §5 内容层重算重绑定 | `artifacts/B03/candidates/m01-tree.txt`（41 项 / 4132 B / `AF1F00FE…CBF980`） |

`src/server/artist-panel/query.js`、`conflicts.js`、`routes.js`、`errors.js`、`db.js`、`002/003/004_*.sql`、`_fixture.js`、`repository.test.js`、`routes.test.js`、`binding.test.js`、`conflicts.test.js`、`transaction.test.js`、`tests/unit/identity/import-graph.test.js`、`tests/unit/identity/names.test.js`、根配置 4 文件：均零改动（§6 哈希/清单比对）。

## 3. 每项改法自证不违反最高要求第 2—5 项（逐条表态）

| # | 第 2 项 模块化 | 第 3 项 禁补丁套补丁 | 第 4 项 不给不存在的东西加判定 | 第 5 项 修改空间/同一事实不重复 |
|---|---|---|---|---|
| 1 | schema 列/CHECK/索引全在数据层 `001`，依赖方向不变；领域可脱离 UI 用内存库测 | 只在 001 一次成型，无 005/006、无 ALTER、无后置迁移；`kind` 单一列表达标准名生命周期 | 不建迁移兼容分支；`source_names` DEFAULT `'{}'` 由 `createArtist()` 既有 INSERT 生效，不新增写点 | 「各来源当前名」一处（`artist.source_names`）、「至多一个 current」一处索引；改动只落 001 |
| 2 | `ensureName` 属仓储唯一写者，`names.js`/`binding.js` 单向调用 | 命中不 UPDATE，消除 `UPDATE SET kind='platform',source=?` 覆写链；无旁路/兼容层 | 不为既有行新增判定或回退；返回 id 即真实调用方所需 | `source` 只在 INSERT 写一次（U1），不再在 :82/:94 多处重复表示 |
| 3 | 三个方法均在仓储，`currentSourceNames` 是唯一权威读，领域内存库可测 | `setSourceName` 一写 / `setSourceNames` 一写 / `currentSourceNames` 一读，三入口共用，无第二套登记逻辑 | 只对真实存在的快照键/来源键操作；缺失/证伪返回 null 沿用 `resolveStandardName` 既有空值语义，非新回退 | 「各来源当前名」只在 `artist.source_names` 一处；新增来源只改键集合 |
| 4 | `setCurrentName` 仍在仓储，`ensureName` 复用同一职责 | demote→promote 顺序由部分唯一索引保证，无覆写链；去掉 `source=?` 改写出处 | 不新增判定；目标行由 `ensureName` 真实保证存在 | `source` 写入点收敛为 1 处；旧 current 降级后不再被改回 |
| 5 | `recomputeStandardName` 为 `names.js` 私有函数，不新增公开面、不新增 import 边 | 重算收成一处，apply/rename 共用，bind 不产生第二套重算 | 不导出、不放无调用方公开面；只对真实存在的 artist 重算 | 重算逻辑一处，新增入口只调 `setSourceName` 不动重算 |
| 6 | `applyArtistNames`（领域）→ `setSourceNames`（仓储），依赖单向 | 与改名路径同读 `currentSourceNames()`，不再各自重建事实；无旁路 | 真值键过滤沿用既有循环，不新增判定/前置条件 | 临时 `sources` 不再参与定标准名；来源事实单一表示 |
| 7 | `renamePlatformAccount`（领域）→ `setSourceName`（仓储）→ 单一重算；`requireAccount` 复用守卫 | 删两套读入（ywiki 行＋账号行），统一读一处，无读时纠偏/事后补数据 | 历史别名守卫原样保留，不新增判定；`updateAccount` 只改真实账号显示名 | 各来源当前名一处；平台显示名只在绑定表，不重复进 `artist_name.kind` |
| 8 | `writeBinding`（绑定域）单向调 `repo.setSourceName`；`names.js` 不 import `binding.js`（import-graph 4 断言保持） | 三入口共用唯一 `setSourceName` 写；`binding.js` 内 `setCurrentName|recomputeStandardName` 0 命中，无第二套重算 | 只为真实写分支（addAccount / 两处 reassignAccount）补登记；幂等提前返回、auto-skip 分支不登记，不写不可达分支 | 「各来源当前名」一写一读一算；新增入口只调 `setSourceName` |
| 9 | `[选择]` 取舍仅改产品行为落点，分层不变 | A 替代（写时清除）会新增第二写入动机，不取；B 替代（真值过滤）会新增判定面，不取；C 替代（bind 内重算）破坏 E02，不取 | 空 `display_name` 是 `binding.js:78` 真实可达输入；幂等提前返回是既有真实分支，不为其新增 `updateAccount`/`setSourceName`；不新增 `[选择]` 标签 | 三取舍各在单一落点，不进断言/脚本/测试多处重复；不为账号在否派生状态新增第二处表示 |
| 10 | `account-guard.js` 仍只 import `errors.js`，`binding`/`names` 单向指它，图无环 | 4 个 `require*` 并列一处，四码各 1 处，删 9 处重复判定；无补丁文件/错误框架 | 返回行均被真实调用方消费（`account.artist_id`/`row.name`/`candidate.evidence`），非无调用方公开面 | 新增实体只加一个并列守卫，不动 `errors.js` 与各调用方 |
| 11 | import 边不变（仍 `account-guard.js`），图无环 | `restoreAccount` 不再复制 `getAccount+notFound`；无覆写/旁路 | 整段替换为 `require*` 调用，不新增前置校验 | 错误码字面量只 1 处（account-guard.js），不同步多点 |
| 12 | `names.js` 仍只 import `account-guard.js`/无新增边 | 与 #10/#11 同一守卫单一权威，无第二套判定 | `requireName` 返回行被 `row.name` 消费 | 守卫一处，调用方零重复 |
| 13 | 只改 `src/web/shell/store.js`，web 仍不 import server | 删冗余状态，不新增覆盖层/兼容分支；`togglePanel` 仍是唯一开合实现点 | 撤公开导出、删 4 个零消费者字段；不造假消费者、不提前建 M5、不写不可达分支 | 公开导出 2→1、字段 5→1；M5 加状态只改此一处 |
| 14 | 用例只在既有测试文件，走真实内存库领域函数，脱离 UI | 断言只验可观察行为，不补事后纠偏脚本 | 不验 `source_names`/`kind` 存储拓扑，不写不可达断言 | 三条连续操作用例集中一处，不重复表示同一事实 |
| 15 | 同上，复用 `identityFixture` | 断言不验拓扑 | 不先调 `applyArtistNames` 即成立，不加前置 | 与 #14 并列同一文件 |
| 16 | 只删/改一处用例，`resolveStandardName` 纯函数单测保留 | 删 `kind='platform'` 不删名称/出处行，无覆写 | 不为「可观察行为正确的其它表示」加 `kind` 兜底校验 | 541 不再与 `artist_name.kind` 取值/行形态耦合 |
| 17 | 断言只在既有测试文件、复用既有 `scan()`，不新增产品 import | 断言与唯一权威实现一致，不靠删守卫过关，不冲突 | 用「目录 + 精确错误码字面量」，不针对文件、不放无调用方公开面 | 新增实体只加一个 `code` 字符串，不动 `errors.js` |
| 18 | 只改测试断言，产品分层不变 | 无覆写/兼容层 | 区分检查文本与真实使用，不造假消费者、不建 M5 | M5 加状态只改 store.js 一处 + 一条断言 |

逐条表态结论：18 项改法均不违反第 2—5 项；无覆写链、无旁路、无兼容层、无后置迁移、无无调用方公开面、无不可达分支、无「以后可能」回退，同一事实均单一表示。

## 4. 自跑测试与校验证据（照抄 stdout，不照抄方案声称值）

### 4.1 `node tools/verify-batch-plan.mjs`

```text
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
判断性归属清单（需人工核对每条主题与批次是否匹配）：
  B00  F17-UI01-NAVIGATION-REGRILL-01     用户未选第3项，原版左主导航混乱，先分组专项Grill，再决定两侧栏层叠
  B06  G02                                Pixiv、Yande.re、Danbooru 的原文件/目录命名必须从旧代码或配置核实，不
  B06  G03                                正式发出下载任务后，失败持续自动无限重试；旧软件无单图或整队手动暂停，不新增暂停UI（Q31
  B04  G04                                所有前台加载、下载、排列、检索最高优先；抓取资料后封面缓存与相似检索后台持续进行。
  B04  G05                                按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用。
  B05  G06                                同PID不同页独立展示和下载、下载状态逐页独立、同PID页序归组；保存图片不等同瀑布流新增作
  B06  G07                                无本地图片可能是从未下载、主动删除或意外丢失，不能自行统一判定缺失并强制补回。
  B02  G09                                图片瀑布流来源优先级P>Y>D；画师名称来源优先级以更晚用户修订为Y>D>P。两套优先级适用
  B04  G11                                在确认作品真实尺寸并通过统一准入后才处理其封面候选及封面缓存，不为封面重复维护不同阈值。
  B11  G12                                用户明确旧项目没有作品标题内容。Q312原题已取消；Q297标题功能不适用；Q209仅就标签
  B05  G13                                标签在软件界面上的展示方式完整沿用旧项目实际已有的行为：旧版哪里显示就继续在哪里显示；如果旧
  B05  G14                                同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片
  B08  G15                                A01 已二次筛选选择A，按用户连续补充进一步Locked：同一画师相似度检索任务自开始起，
  B02  G16                                A02最终补充（覆盖先前P/Y/D均有登录的错误假设）：只有Pixiv(P)及Danboor
  B08  G17                                A03用户明确选择“普通区”，Locked：所有画师关联的平台账号被可靠确认永久注销、尚待人
  B08  G19                                A04 选择B（Locked），追加明确可点击进入处理：疑似同一画师的不同平台账号关联证据较
  B08  G22                                A06选择B，Locked：对主动补回原图时发现的疑似下载错图，遵守Q266人工判断、Q26
  B08  G24                                B01/B02/B03/B05/B06不额外进入侧栏；不是承诺有一个旧界面，必须核对旧版实况
  B08  G25                                B07不进入侧栏，不能由此推断旧项目存在专用本地缺失界面；B08—B12右侧普通区，业务安全
  B08  G26                                不额外加入右侧通知栏。此前用户明确Locked要求的任务处理、下载标记、占位、来源失效或必要
  B08  G27                                C01常规抓取完成、C02历史重扫完成、C03日常自动备份失败、D01设置历史标记点前确认、
  B08  G28                                34项中A01/A02/A09/A15置重要区，其余入普通区18项，不加入侧栏12项。重要区
  B08  G29                                重要提醒区自上而下固定按A02（仅Pixiv/Danbooru登录失效）>A01（相似度检索
  B08  G30                                N01-A同一对象同一错误类型合并更新次数/时间/真实状态（A03全体注销待办统一汇总为既有
  B08  G-N05-N08                          N05-A收起时显示未读数字、展开后未读标记；N06-B展开时仅当前真正可见条目标记为已读；
  B08  G-N09-N12                          N09-A新通知排普通区顶部，旧卡片状态更新不跳动；N10-B同类多对象折叠分组，具体对象状
  B08  G-N13-N16                          N13-A重要的状态改变重新变未读（进度百分比不算）；N14-A右侧浮层覆盖而不挤压瀑布流；
  B08  G-N17-N19                          N17=A 可见区域内的重要更新直接已读；N18=A 分组标题可见即整组已读；N19=A 未
  B08  G-SIDEBAR-SCROLL                   重要提醒只是在同一右侧通知内容流中排列在普通通知之前；重要区自身按A02＞A01＞A15＞A
  B06  DL-01                              安全下载大静态原图与32MiB版本选择
  B04  RUN-01                             新图/历史重扫入流批次
  B05  RUN-02                             相似结果全流重排及通知
  B05  RUN-03                             漏抓补录临时置顶
  B06  RUN-04                             手动暂停与自动任务恢复
  B07  RUN-05                             重启前待确认管理导入
  B02  RUN-06                             原图源与名称/标签源
  B05  RUN-07                             流加载与位置
  B11  RUN-08                             撤销旧错误前提
  B00  RUN-09                             旧审计Pending结案
  B00  RUN-10                             原脚本八组候选结案
  B00  RUN-11                             重复与撤销
  B04  RUN-12                             脱敏诊断包导出与日志页面
  B10  RUN-13                             个人自用与设置/快捷键
  B11  RUN-14                             作品标题伪概念
  B02  R09-CACHE-01                       Pixiv网络响应缓存安全回收
  B02  S03-1                              新版所有已实现且通过站点级实际验收的来源适配器默认处于启用状态，包括P/Y/D、K在验收通过
  B02  S03-2                              为图片展示来源、画师名称来源、标签来源维护三个彼此独立的可配置图源优先级。P/Y/D已有Lo
  B04  S04                                保留原项目独立抓取仪表盘和专属入口，用于集中查看画师抓取整体统计、当前抓取、等待/队列、失败
  B11  S05                                新版移除原项目独立的、可选的完整图片版本对照工具与用户入口，不再保留其叠图、左右并排对比模式
  B02  S06                                保留程序级网络健康监测、故障分类、可供本应用使用的代理线路验证与自动切换、失败安全回退功能，
  B02  S08                                不得将一次 D 选择解释为三个子功能都保留、取消或整合，也不得因页面拆分而覆盖现有登录/账号
  B02  S08-1                              不允许用户添加、修改登录账号的本地显示备注和人工改名；对应设置、按钮、编辑入口从新版移除。账
  B02  S08-2                              允许用户选择特定登录平台账号，经明确二次确认后停用该账号并安全移除本地有效登录凭据/会话配置
  B02  S08-3/Pixiv                        保留旧Pixiv专用浏览器辅助登录的用户体验：按平台选择登录时启动可控浏览器窗口，用户登录后
  B02  S08-3                              登录/重新授权入口整合到相应平台账号管理；取消多余的独立“登录浏览器”导航/管理入口。Pix
  B04  S09                                取消旧每日北京时间06:00可选新作品检查调度；取消用户手动触发新一轮增量查新及重新计算轮次
  B00  S10                                将“多来源核对进度/覆盖统计展示”和“必要人工核对、确认操作入口”分成 S10-1、S10-
  B04  S10-1                              撤销原来源核对页面中面向用户的独立进度/覆盖统计展示与单独统计导航；多来源检查与覆盖判定继续
  B08  S10-2                              将系统检测到、需要用户人工审核/裁决的待办统一汇入已有F13右侧通知边栏；通知为集中入口，点
  B04  S11                                不保留独立运行错误日志/技术诊断页面。完整错误日志、结构化抓取结果与排除原因、请求诊断、前端
  B10  S12                                新版须提供明确的「退出 Grill-me」操作。用户确认主动退出后，安全停止属于该应用的前端
  B11  S12-A                              新版取消旧“重启当前瀑布流”的手动重启按钮和独立操作入口。保留已Locked的「退出 Gri
  B11  S13                                取消“检查此画师的补充源”单画师手动触发按钮及其手动排队入口；不再通过旧web/ui.js的
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
```

### 4.2 `node tools/verify-schedule.mjs`

```text
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS SCHEDULE（55 项 / 1120 条）
```

### 4.3 `node tools/verify-batch-table.mjs B03`

```text
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 196
PASS BATCH-TABLE B03
```

### 4.4 单测命令与通过数

命令：`npm test`（`package.json` 的 `test` = `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`），EXIT 0。

```text
> r275-browse@0.1.0 test
> node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"

✔ 537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃 (60.0805ms)
✔ 538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限 (52.9888ms)
✔ 539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库 (55.3682ms)
✔ 539 强证据自动落库后可按账号读回当时的证据 (53.3702ms)
✔ 540 强弱两路分流互斥，同一账号对不重复处理 (61.0386ms)
✔ 542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4） (81.4647ms)
✔ 543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取 (70.5311ms)
✔ 548 弱证据只入候选不写绑定，人工确认后写绑定并留痕 (79.2103ms)
✔ 549 否认只清候选不自动建档，独立建档由用户选择触发 (90.323ms)
✔ 554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5） (47.6789ms)
✔ 自动绑定到已确认画师仍纳入抓取范围 (47.1581ms)
✔ 自动绑定到待识别画师不置确认也不纳入抓取范围 (40.0087ms)
✔ 证据强弱策略不导出且未知证据判弱 (42.4226ms)
✔ 58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒 (70.0939ms)
✔ 58 不同平台同名与同画师同平台多账号不产生提醒 (75.1088ms)
✔ 58 冲突提醒只读：检测前后绑定快照与事件数不变 (75.3512ms)
✔ 58 已撤销的跨画师错误关联不复活 (86.505ms)
✔ 58 重复绑定同一账号不改变既有绑定快照 (93.6749ms)
✔ 58 真实样本同平台同名不同 UID 不产生冲突 (99.867ms)
✔ 58 两个冲突键同时存在时返回两条且各带 members (125.2474ms)
✔ 58 改判到已占有该键的画师撞 UNIQUE 回滚且原行不动 (67.9433ms)
✔ 58 改判到第三画师该键仍两画师且冲突数仍 1 (77.4288ms)
✔ 58 人工解绑后该键零条且不复活，响应携判定结果 (54.8964ms)
✔ 58 绑定与归档响应携带本次键判定结果 (38.2742ms)
✔ 58 归档退出有效集后该键冲突解除 (53.1475ms)
✔ 541 各平台名全部作为别名保留且可检索 (51.3968ms)
✔ 72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存 (69.06ms)
✔ 550 当前名、曾用名与模糊三路检索，且检索不写绑定 (61.8886ms)
✔ 563 旧名命中同一画师并显示当前名，不重复建档 (56.3682ms)
✔ 564 悬停显示全部曾用名与其他平台名，无值时不显示空占位 (102.4503ms)
✔ 550 侧栏筛选任意位置子串且拉丁字母大小写不敏感 (97.4504ms)
✔ 550 侧栏筛选不按账号 UID 命中 (81.8919ms)
✔ 550 已证伪别名不命中侧栏筛选 (68.6315ms)
✔ R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW (63.337ms)
✔ R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME (59.8233ms)
✔ R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉 (62.7256ms)
✔ R4SR-02 B01 绑定后直接改名仍取已知 Y 名 (40.724ms)
✔ 543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立 (56.9138ms)
✔ 544 首次全量标记按账号维度建立，互不覆盖 (58.2758ms)
✔ 545 新画师首次收录即登记全量任务 (43.1069ms)
✔ 546 重新添加生成新画师记录，不复活旧记录 (62.3788ms)
✔ 547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常 (67.2841ms)
✔ 551 同一画师同一平台多账号并存且统一管理 (70.0975ms)
✔ 553 新增同平台账号补扫该账号全部历史，不受画师边界截断 (71.4156ms)
✔ 556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留 (69.5592ms)
✔ 557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定 (63.2773ms)
✔ 558 账号待确认状态随画师行显示，不落独立页面 (48.4141ms)
✔ 559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份 (63.8998ms)
✔ 561 恢复按有效账号数重算画师状态并重置账号级全量标记 (53.7885ms)
✔ 账号四读路径键集一致且证据恒为数组 (34.8136ms)
✔ 解绑归零后回待识别且画师行保留 (39.6333ms)
✔ 自动绑定待识别画师解绑其一后仍待识别 (39.9462ms)
✔ 555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中 (42.8951ms)
✔ 555 deny 独立建档不是第三条人工绑定入口 (59.3182ms)
✔ 555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径 (242.337ms)
✔ 555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库 (82.433ms)
✔ 555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed (56.1893ms)
✔ 555 成功 PATCH 的 getAccount 恰 2 次、404 路径 1 次（路由层 0 次） (73.3464ms)
✔ 56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力 (72.6525ms)
✔ 555 PATCH 无支持变更与归档未确认均按 400 返回 (47.9702ms)
✔ R12 PATCH 分派：混合变更/未知状态/归档未确认均按 400 返回 (48.5656ms)
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (39.7446ms)
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (96.8241ms)
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏 (59.458ms)
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (52.6479ms)
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错 (43.7791ms)
✔ artist.status 值域拒收 pending_archive (39.6821ms)
✔ R2C-03 四个存在性错误码权威实现各一处 (13.5487ms)
✔ R2C-04 src/web 公开面与死字段收窄 (24.5097ms)
✔ R06 事件写失败：writeBinding 的账号/状态/scope/事件/冲突全部回滚 (66.9256ms)
✔ R06 插名失败：直接领域调用 renamePlatformAccount 名称/别名零残留 (69.4121ms)
✔ R06 事件写失败：直接领域调用 falsifyAlias 状态与审计同步回滚（不分裂） (95.9587ms)
✔ R06 事件写失败：直接领域调用 restoreAlias 状态与审计同步回滚（不分裂） (77.498ms)
✔ R06 插名失败：直接领域调用 renameArtist 后 currentName 保持旧值、无半写入别名 (72.0589ms)
✔ R06 插名失败：直接领域调用 applyArtistNames 后 currentName 保持旧值、无半写入别名 (59.463ms)
✔ m0-db-migrate-applies-all-and-sets-user_version (40.5602ms)
✔ m0-db-migrate-is-repeatable (43.2458ms)
✔ m0-db-unique-constraints-enforced (48.4655ms)
✔ m0-http-json-route-404-and-csp (140.4397ms)
✔ m0-http-static-serves-index-and-404s-unknown (77.2542ms)
✔ m0-http-static-parent-is-file-returns-404 (21.2045ms)
✔ R13b 身份域关键模块均已落盘 (1.7841ms)
✔ R13b 身份域 import 图无环 (0.6021ms)
✔ R13b names.js 不 import binding.js (0.2911ms)
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding） (0.3907ms)
✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效 (2.452ms)
✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P (0.3975ms)
✔ m0-config-defaults (4.687ms)
✔ m0-config-env-overrides (1.0113ms)
✔ m0-config-file-loads-and-env-overrides (16.5613ms)
✔ 配置路径是目录时不静默回退默认配置 (4.5141ms)
ℹ tests 91
ℹ suites 0
ℹ pass 91
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1164.6738
```

通过数：`tests 91 / pass 91 / fail 0`（既有 85 + 新增 4 个领域回归 + 新增 2 个静态断言 = 91）；`EXIT 0`。

### 4.5 结构 grep 复核（改后现状）

- `notFound\('(account|artist|name|candidate)_not_found'\)` 在 `src/server/identity/` = **4 命中，全在 `account-guard.js`**（改前 9 命中 / 3 文件）→ R2C-03 断言成立。
- `\b(uiState|filterMode|searchDraft|scroll|overlay)\b` 在 `src/web/` = 仅 `store.js` 的 `uiState`（2 行）；`export const uiState` = 0、4 死字段 = 0；`tests/` = 仅 `schema-negative.test.js`（检查文本）→ R2C-04 断言成立。
- `upsertPlatformName` 在 `src/`/`tests/` = 0 命中；`binding.js` 内 `setCurrentName|recomputeStandardName` = 0 命中。
- `import-graph.test.js` 既有 4 断言全绿（无环、names 不 import binding、binding→conflicts 单向）。

## 5. 五项逐条表态

| # | 最高要求 | 表态 | 理由（本批施工范围） |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS（施工交付范围）** | R2C-01/02 以 E01a/E01b/E02/B01 四个连续操作回归用例覆盖 GM-005/243/294/295 跨操作行为，`npm test` 91/91 全绿；R2C-03/04 给静态与负向断言；`verify-batch-plan`/`verify-schedule`/`verify-batch-table B03` 三命令末行分别 `PASS V1–V7`/`PASS SCHEDULE`/`PASS BATCH-TABLE B03`（统计未实现 196，与 B03 判定一致，`fill.json` 未动）；既有用例与纯函数用例全部保留，seq 集合不减少。本表态为施工交付层，不宣布 B03 全批完成；按 AGENTS.md §5 施工后须回一审、候选一致后二审，只有二审明确 PASS 且证据完整才算完成。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 改动限于 sql/repository/names/account-guard/binding/store 既有分层 + 2 个测试文件；import 图 4 断言保持通过（web 不依赖 server、names 不 import binding、图无环）；领域用例直接内存库运行、脱离 UI。 |
| 3 | 禁止补丁套补丁：同一规则单一权威，不覆写/旁路/兼容层/后置迁移 | **PASS** | 「各来源当前名」收成 `artist.source_names` 一处、读 `currentSourceNames()` 一处、算 `recomputeStandardName` 一处、写 `setSourceName`/`setSourceNames` 两处（三入口共用）；`ensureName` 0 处 UPDATE 既有行；4 个错误码各 1 处在 `account-guard.js`；schema 只在 001 一次成型，无迁移/覆盖层/兼容分支。 |
| 4 | 禁止给不存在的东西加判定、校验：无无调用方公开面、不重复校验、不写不可达分支/回退 | **PASS** | 撤 `uiState` 公开导出、删 4 个零消费者字段、不造假消费者/不提前建 M5；守卫返回行均被真实消费；幂等提前返回保持现状语义（不新增 setSourceName/updateAccount）；`currentSourceNames` 空值沿用 `resolveStandardName` 既有语义；三个 `[选择]` 不进断言、不新增标签。 |
| 5 | 留下良好修改空间：小改动不牵连太多，同一事实不重复表示 | **PASS** | 三事实各归一处（来源名 / 平台显示名 / 曾用标准名），541 不再与 `kind` 取值/行形态耦合；新增来源只改键集合、新增实体只加一个并列守卫、M5 加状态只改 store.js 一处；8 文件改动、41 项树中仅 8 项哈希变化，其余 33 项与旧版逐字一致。 |

功能完整与第 2—5 项并列：五项同时 PASS（施工交付层），不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

## 6. 施工范围外未动清单（受保护文件逐个报哈希证未改）

下列为施工完成后实算的当前哈希，与派单绑定值 / 方案在档值逐字一致 → 证未改。

| 文件 | 字节 | 当前 SHA256 | 比对依据 | 结论 |
|---|---:|---|---|---|
| `artifacts/B03/remediation-plan-r8.md` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 派单绑定值 | 未改 |
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 派单绑定值 | 未改 |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 派单绑定值 | 未改 |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 派单绑定值 | 未改 |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 派单绑定值 | 未改 |
| `artifacts/B03/remediation-plan-r8-first-review-r1.md` | 32283 | `76FDA9696DF4802E3B9A77CEEE73EF56D562969C7A923B413B61796D25A96244` | 本轮开工/收尾两次实算一致 | 未改 |
| `artifacts/B03/remediation-plan-r8-second-review-r1.md` | 36072 | `2075D6FCE4C0156FC649B325D7261B9E5694E5780DA055D601B60E62C4A946F8` | 本轮开工/收尾两次实算一致 | 未改 |
| `artifacts/B03/remediation-plan-r7-first-review-r1.md` | 29266 | `261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62` | r8 §1.1 在档值 | 未改 |
| `artifacts/B03/remediation-plan-r7-second-review-r1.md` | 25106 | `B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0` | r8 抬头在档值 | 未改 |
| `artifacts/B03/remediation-plan-r6-first-review-r1.md` | 21549 | `072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817` | r8 §1.1 在档值 | 未改 |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21313 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | r6 §1.1 在档值 | 未改 |
| `artifacts/B03/remediation-plan-r4-first-review-r1.md` | 18299 | `5CEE8D6F35CF78823FC076C5ED994F24703DC8641B73F94852BF001EE7918FAD` | r5 §1.1 在档值 | 未改 |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | r5 §1.1 在档值 | 未改 |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 派单绑定值 | 未改 |
| `artifacts/B03/code-first-review-r1.md` | 23872 | `67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70` | code-second-review-r1.md §1 在档值 | 未改 |
| `artifacts/B03/remediation-plan-r3.md` | 121540 | `12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C` | r4 §1.1 在档值 | 未改 |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | r4 §1.1 在档值 | 未改 |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | r4 §1.1 在档值 | 未改 |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 本轮开工/收尾两次实算一致 | 未改 |

补充：

- 旧 `artifacts/B03/candidates/m01-tree.txt`（`275392AA…5DE7`）为**本次施工的绑定候选**，按派单产出 2 重出为 `4132 B / AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980`；重出后 41 项中仅 8 项（本次改动的 8 文件）字节/哈希变化，其余 33 项与旧版逐字一致，根配置 4 文件与未改 src/tests 文件哈希均未变。
- 未改动 `ledger/`、`tools/`、`AGENTS.md`、`package.json`、`package-lock.json`、`vite.config.js`、`playwright.config.js`、根级其它文件；`git status` 未出现由本席新建的施工范围外文件。
- 其它 `artifacts/B03/` 下历史方案与审核报告（r2、plan-first/second-review-*、remediation-plan-first/second-review-*、code-quality-second-review-r1.md 等）本席全程只读、未写入。
- 挂账不回流：seq 552、seq 539、`identity_event` 未登 §4、`/api/health` 未登 §5.1、用例名宽于实现，均未触碰；未宣布其锁定或已实现。
- 未执行任何写性 git 操作；未调用 GPT、未创建子代理；未连接生产实例、未碰生产库/Cookie/Token。

## 7. 产出与一行摘要

- 改后的 `src/`、`tests/`：8 文件（6 src + 2 tests），UTF-8 无 BOM、LF。
- 重出的 `artifacts/B03/candidates/m01-tree.txt`：41 项 / `4132 B` / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980`。
- 本报告：`artifacts/B03/construction-report-m01-r1.md`（UTF-8 无 BOM、LF）。

**一行摘要**：施工项 18；修改 8 文件（新增 0 / 删除 0）；新 m01-tree `4132 B / AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980`；三校验末行 `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条）` / `PASS BATCH-TABLE B03`；测试 `tests 91 / pass 91 / fail 0`（EXIT 0）。
