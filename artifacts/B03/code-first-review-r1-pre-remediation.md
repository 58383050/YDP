# B03 代码候选一审报告 r1

- 审核席：WB国内2 GLM 5.3F 独立一审（与作者 WB国际3 HY4 席不同会话，无其上下文，一切以磁盘字节为准）
- 审核对象：`artifacts/B03/candidates/m01-tree.txt`（41 文件候选）＋ `artifacts/B03/remediation-plan-r3.md`（R01—R19）
- 判据：项目最高要求五项（AGENTS.md 顶部原文照抄，优先于任何流程条款）＋ `02_现行规则原件_已修正/` 原件 + 用户裁定（fill.json notes[13]/[16]/[17]）
- 审核日期：2026-11-05

## 1. 候选绑定

| 项 | 实测 |
|---|---|
| 清单文件 | `artifacts/B03/candidates/m01-tree.txt` |
| 清单字节数 | 4,132（实测一致） |
| 清单 SHA256 | **275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7**（实测一致，大写形式；文件内容为小写 hex） |
| 末行无换行 | 实测 True |
| 逐文件核对 | **TREE_VERIFY_OK=41 / TREE_VERIFY_BAD=0**（41 行全部存在，字节数与 SHA256 逐行一致，0 差异） |
| 漏登检查 | `src/`+`tests/` 实际 37 文件，与清单 37 条一一对应；**UNLISTED_NONE / STALE_NONE** |
| 方案绑定 | `remediation-plan-r3.md` 实测 SHA256 **12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C**、121,540 B，与派单一致 |

**审核绑定此哈希**：本报告仅对 SHA256 275392AA…5DE7 的 41 文件清单及其中各文件（哈希逐行核过）有效。

## 2. 结论

**FIRST_REVIEW_PASS**

41 文件全文读毕，A 线 R01—R19 逐项落地，B 线优先组规则语义与 `02` 原件及裁定一致，C 线四项结构约束有 grep 级证据，D 线重跑全部复现。无阻断项；4 项非阻断登记（§8）、5 项已知挂账沿用登记（§9）。

## 3. A 线逐项表（R01—R19）

| 编号 | 落点文件:行 | 实测行为 | 判定 | 证据 |
|---|---|---|---|---|
| R01 | `001_identity.sql` 全文；迁移目录 | 001 一次建全 8 表+`identity_event`+2 索引；`005/006` 已删；002—004 字节未变 | 符合 | grep `005_identity\|006_identity` src+tests = 0；grep `ALTER TABLE` migrations = 0；remediation-verify.txt：002/003/004 pre=now 哈希一致 |
| R02 | 001:34-45 | `binding_candidate` 三列 `NOT NULL`，pending 部分唯一索引保留 | 符合 | 001:36-38 逐列 NOT NULL；schema-negative.test.js:117-128 三键插 NULL 均抛 |
| R03 | 001:47；repository.js:7-8,192-198；binding.js:44 | `artist_fetch_scope` 仅 `artist_id`；`listFetchScope`/`setArtistFirstFullDone` 已删；`binding.js:50` 注释无 `first_full_done` 字样 | 符合 | grep `listFetchScope\|setArtistFirstFullDone` src+tests = 0；grep `first_full_done` src/server 仅 001 三行 + repository.js 两行（账号维度）；repository.test.js:47-58 断言 scope 形状恰 `['artist_id']` |
| R04 | （反向项） | 无 `identity_conflict` 表、无 resolved 状态、无 reconcileConflicts | 符合 | grep `identity_conflict\|resolved_at\|reconcileConflicts\|listOpenConflicts\|openConflict\|resolveConflict` src+tests = 0；db.test.js `EXPECTED_TABLES` 22 张无该表 |
| R05 | repository.js:7-14,117-145；binding.js | `ACCOUNT_FIELDS`+`toAccount` 单一映射，四读共用；证据编解码只在仓储；领域无 `JSON.stringify(evidence)` | 符合 | grep `binding_evidence` src/server 仅 001+repository；grep `JSON.(parse\|stringify)` src/server/identity 仅 repository.js 4 行（账号 addAccount/toAccount + 候选 addCandidate/getCandidate）；grep `SELECT id, artist_id, platform` src = 0；repository.test.js:208-227 四读键集一致 |
| R06 | db.js:21-41,58；repository.js:22-25 | `withTransaction` 全仓唯一（深度 0 BEGIN IMMEDIATE / 嵌套 SAVEPOINT）；migrate 复用；`current > maxVersion` fail-fast | 符合 | grep `BEGIN\|COMMIT\|ROLLBACK\|SAVEPOINT\|withTransaction` src/server 仅 db.js + repository.js 的 import/转发；transaction.test.js 6 例故障注入全绿（另见 §6 有效性） |
| R07 | binding.js:26-30,48,59,110,130,144,147 | `afterBind` 唯一后置；`addFetchScope` 调用仅 afterBind 一处；五处重复组合已删 | 符合 | grep `addFetchScope` src/server 仅 binding.js:29 + repository.js:189（定义）；binding.test.js:207-222 双向断言（已确认入范围/待识别不入） |
| R08 | binding.js:32-42,109,129,215,242,258；repository.js:45-50,196-198 | `rebalanceArtist` 按原状态分支（归零回待识别+移出集合；恢复走 `restored` 分支）；三出口+恢复统一调用；全仓无 deleteArtist | 符合 | grep `setArtistStatus` 仅 afterBind(:28 置 confirmed) 与 rebalanceArtist(:36 置 pending_identity)；grep `deleteArtist\|DELETE FROM artist\b` = 0；repository.test.js:230-251（归零保留画师行/自动绑定待识别解绑其一仍待识别）、:169-205（559 多账号、561 归零恢复+scope 不重复） |
| R09 | binding.js（无 resolveBinding）；binding.test.js:22-49 | `resolveBinding` 已删；537 断言改打真实写入路径（唯一行/manual/`auto_skipped_manual` 事件/auto 画师 0 账号） | 符合 | grep `resolveBinding` src+tests = 0；binding.test.js:44-48 |
| R10 | binding.js:12-16 | `STRONG_EVIDENCE_KINDS = Object.freeze([...])` 模块私有；`classifyEvidence` 无 export | 符合 | binding.test.js:225-239 断言两符号不在模块导出面、`probe_new` 判弱入候选 |
| R11a | repository.js:9-10,148-175；conflicts.js:5-22 | `listConflictRows` CTE 单条 SQL：判定键/有效集/阈值一处；按 (platform, account_uid) 分组返回 members；conflicts.js 只组装不重算键 | 符合 | grep `archived` src/server：有效集常量仅 repository.js:10，countEffectiveAccounts(:47) 与 listConflictRows(:153) 共用；conflicts.test.js:80-95 双键两组；:15-33 合成 1 条 |
| R11b | binding.js:115,136,142,150,221,246 | 五个触发点返回携带 `conflicts`（新建/两改判/解绑/归档）；跳过分支与 requestArchive/restoreAccount 不带 | 符合 | conflicts.test.js:117-142（解绑/绑定/归档响应形状）；:98-114（改判撞 UNIQUE 回滚原行不动/第三画师仍 1 条）；grep `conflicts:` binding.js 恰 5 处 |
| R11c | binding.js:107；binding.test.js:157 | 事件改名 `binding_reassigned`，断言 length===1 | 符合 | grep `binding_conflict\|binding_reassigned` src+tests：前者 0 命中，后者恰 binding.js:107 + binding.test.js:157 |
| R12 | binding.js:266-283；routes.js:56 | `applyAccountChange`+`ACCOUNT_CHANGES` Map 在领域；PATCH 路由 requireId 后一行调用；混合变更 400 `ambiguous_account_change` | 符合 | routes.js:54-57；routes.test.js:233-254（混合/未知/未确认三 400）；grep `ACCOUNT_CHANGES` 仅 binding.js |
| R13a | routes.js:43-51；binding.js:67-81 | POST `/api/accounts` 白名单恰四字段（artistId/platform/accountUid/displayName），不透传 evidence/origin，服务端 `origin:'manual'`；`normalizeBindingInput` 无隐式类型转换；`requireFields` 已删 | 符合 | grep `requireFields` src+tests = 0；grep `body\.origin\|Number\(body\|String\(body` src/server/identity = 0；routes.test.js:130-144（origin:auto 仍落 manual 且画师 confirmed）、:112-128（缺字段 400） |
| R13b | errors.js；account-guard.js；routes/binding/names import 图 | 错误构造与存在性守卫收到中性模块；names 不 import binding；无环 | 符合 | import-graph.test.js 4 例全绿（含无环/names↛binding/binding→conflicts 单向）；§6 反向构造证明可失败；routes.test.js:146-177 getAccount 计数（成功 2 次/404 1 次） |
| R14 | conflicts.js（无 bindingSnapshot）；web/shell（api.js、routes.js 已删，theme.js 无 setDark） | 三处无消费者公开面删除；`bindingSnapshot` 迁入 `_fixture.js:31`；`listSelection`/`getFetchScope`/`listEvents` 按方案保留 | 符合 | grep `setDark\|openTarget\|shell/api\|shell/routes` src+tests = 0；npm run build 退出码 0；方案 (f) 保留项均在。§9.2 承接断言未写入 → NF-02 |
| R15 | config.js:12-15；http.js:50-55 | 配置读失败仅 ENOENT 回退默认，其余抛 `cannot read config file`；静态仅 ENOENT/ENOTDIR 落 404，其余上抛 | 符合 | grep 空 `catch {` src/server = 0；config.test.js:58-62（目录→抛）；http.test.js:97-106（父路径文件→404） |
| R16 | web/shell/api.js 已删 | 文件删除即根因消除；重建条款在方案 | 符合 | m01-tree 无该文件；grep `fetch(\|XMLHttpRequest\|http\.` src/web = 0 |
| R17 | repository.js:103-113；query.js:27-34 | `searchArtists` 单条 SQL（全 kind、`is_falsified=0`、`LIKE %..% ESCAPE '\'`）；query.js 删本地 JS 过滤改消费命中 id 集 | 符合 | grep `includes(needle)` src = 0（query.js 无本地过滤）；names.test.js:108-135（任意位置子串/大小写不敏感/UID 不命中/已证伪 0）；:76-87（旧名命中同一画师显示当前名） |
| R18 | routes.test.js:40-78；schema-negative.test.js:78-104；db.test.js:21-28 | 删整表 deepEqual 改定向断言（两入口+平行路径 0+deny 负向+identify 不计）；seq 56 三子项静态枚举+清单断言；版本从目录推导 | 符合 | grep `/api/` schema-negative.test.js = 0；grep `删除封面` tests = 0；db.test.js `expectedVersion()` 单点；routes.test.js:56-60 删无关路由不误报 |
| R19 | _fixture.js:41-101；conflicts.test.js | 真实样本（同平台同名不同 UID，uid-a/uid-b 本地标识注明非真实值）断言 0 条；合成样本注明「合成，不是用户样本」经仓储直写；无双键吞并 | 符合 | grep `900001\|无法由 writeBinding 造出\|[A-Za-z]:\\` tests = 0；conflicts.test.js:72-77（真实 0 条）；:80-95（双键 2 条） |

**R12/R13a/R14 三个重点项复核**（派单点名）：
- R12：routes.js PATCH = `requireId` + 一行 `applyAccountChange`（routes.js:56）；`ACCOUNT_CHANGES` 仅 binding.js:266-271；`status`+`displayName` 同现 → 400（binding.js:277，routes.test.js:240-245）。
- R13a：白名单恰四项（routes.js:46-49），evidence/origin 不透传（routes.test.js:130-144 实证 origin 不可被请求体左右）。
- R14：`src/web/shell/api.js`、`src/web/shell/routes.js` 不存在；`theme.js` 无 `setDark`（全文 27 行，仅 `createVuetify`）。

## 4. B 线规则抽验表

判据回 `02_现行规则原件_已修正/` 原件与用户裁定（fill.json notes 逐字核对）。rule-table 状态列按方案 §10.2 本轮不动（全部「未实现」，判定字段属内容层，整改不改），故本表判的是**代码语义对原件**，不是对状态列。

| 规则 | 原件出处 | 实现落点 | 判定 | 证据 |
|---|---|---|---|---|
| seq 555 / GM-170 + 裁定一（绑定入口恰两处） | GM_F01.json:1 list[18]（index=19）；notes[13] 第 1 条逐字核对 | routes.js:29-31（入口①候选确认）、:42-52（入口②来源管理 POST /api/accounts）；全路由无第三条人工绑定写入 | 符合 | routes.test.js:40-61（恰两处+平行路径正则 0+`POST /api/artists` 0+identify 不计入）；:63-78 deny 独立建档非第三入口 |
| 裁定三（界面操作不触发网络请求） | notes[13] 第 3 条逐字核对 | src/web 全部 7 文件无任何 fetch/XHR/http 调用；store.js 纯本地 Vue.observable；api.js 已删 | 符合 | grep `fetch(\|XMLHttpRequest\|http\.` src/web = 0 |
| seq 58 / G-CAND-63（冲突键 = platform+稳定账号ID） | G_CURRENT_EFFECTIVE_CLEAN.json（含该句原文，已核文件存在）；GM-130 同向 | repository.js:148-175 `GROUP BY platform, account_uid HAVING COUNT(DISTINCT artist_id) > 1`；`display_name` 不在键 | 符合 | conflicts.test.js:15-33（同 UID 两画师 1 条）；:35-43（不同平台同名/同画师多账号 0 新增）；:72-77（同名不同 UID = 0 条） |
| seq 551 / GM-130（同画师同平台多账号） | GM_F01.json list[14]（index=15） | 001:31 `UNIQUE (artist_id, platform, account_uid)`；无 (artist_id, platform) 级限制 | 符合 | repository.test.js:90-101（两账号并存+重复键抛） |
| 裁定七 / S4（有效账号集 `status <> 'archived'`，pending_archive 计入；恢复按有效账号数重算） | notes[17] 逐字核对；557(3) | repository.js:10 `EFFECTIVE_ACCOUNT` 常量唯一；binding.js:252-262 restoreAccount→`rebalanceArtist(restored:true)`；归档即退出有效集 | 符合 | conflicts.test.js:145-152（归档退出后 0 条）；repository.test.js:187-205（归零→恢复回 confirmed+入集合+first_full_done 重置+scope 不重复） |
| seq 542/547/543/546 + 裁定六（归零回待识别、绝不删画师、两状态分开） | GM_F01.json list[5]/[10]；notes[16] 第 6 条 | binding.js:33-42 归零置 `pending_identity`+`removeFetchScope`；不删画师行；artist/account 两值域 CHECK 不相交 | 符合 | grep `DELETE FROM artist\b` = 0；schema-negative.test.js:131-134（artist.status 拒收 pending_archive）；repository.test.js:230-238 |
| seq 550/563/564 / GM-090/294/295（三路检索、旧名同画师、悬停） | GM_F01.json list[13]/[26] | repository.js:103-113 单条 SQL；names.js:60-67 整形；query.js:27-34 消费 | 符合 | names.test.js:51-87（当前/曾用/子串命中且显示当前名、不重复建档、检索不写绑定快照）；unit names.test.js:5-20（541/562 优先级） |
| seq 72 / G-CAND-78（证伪排除、可撤销、留痕） | G_CURRENT_EFFECTIVE_CLEAN.json list[71] | SQL `is_falsified = 0`；falsify/restoreAlias 事件留痕不删行 | 符合 | names.test.js:27-49（证伪 0 命中、撤销恢复、记录留存、绑定快照不变） |
| seq 66 / G-CAND-72（UID 精确只读检索） | G_CURRENT_EFFECTIVE_CLEAN.json list[65] | 本轮未实现（P20 明示不在本轮，落点按 construction-plan §4 第 10 行） | 符合（范围一致） | 侧栏 UID 不命中负向断言在位（names.test.js:117-123）；rule-table 状态「未实现」与本轮范围一致 |
| seq 561 / GM-240（恢复后补扫登记、不改身份属性） | GM_F01.json list[24]（index=25） | restoreAccount 保留 `setAccountFirstFullDone(id, 0)`（binding.js:257）；画师身份按裁定七重算 | 符合 | repository.test.js:187-205；抓取执行证据按 [选择] 归 B04（方案 P15/S14 登记在案） |

## 5. C 线结构约束（五项之 2—5）

**第 2 项 模块化 — PASS**
- 依赖单向：grep `src/server|\.\./server` 于 `src/web` = **0 命中**（web 不 import server）；身份域 import 图由 tests/unit/identity/import-graph.test.js 静态扫描（无环、names↛binding、binding→conflicts 单向），4/4 绿。
- 领域可脱离 UI 测试：identityFixture 直接建临时库 + repo 领域调用（_fixture.js:20-23），85 例中 76 例不经 HTTP。
- 路由薄壳：routes.js 69 行，仅解包+requireId+一行调用，无业务 if 链（grep `body\?(status|displayName)` 于 PATCH 分支 = 0）。

**第 3 项 禁止补丁套补丁 — PASS（有 NF-01 登记）**
- 事务原语唯一：grep `BEGIN|COMMIT|ROLLBACK|SAVEPOINT|withTransaction` src/server → 仅 db.js（定义+migrate）+ repository.js（转发），无第二套。
- 001 一次成型：`ALTER TABLE` 在 migrations = 0；005/006 = 0；`identity_conflict` 全仓 = 0。
- 同一业务规则单点：绑定写入唯一路径 `writeBinding`（537 仲裁、R09 删第二解析器）；`EFFECTIVE_ACCOUNT`/`ACCOUNT_FIELDS`/`afterBind`/`rebalanceArtist`/`classifyEvidence`/`searchArtists` 各恰一处（grep 证据见 §3 各行）。
- NF-01（见 §8）：restoreAccount 内联存在性检查与 `requireAccount` 重复，2 行同语义。

**第 4 项 禁止给不存在的东西加判定、校验 — PASS**
- 无消费者公开面已删：api.js/routes.js/setDark/bindingSnapshot 产品导出（grep = 0）；保留项（listSelection/getFetchScope/listEvents/names 五函数/listArtistPanel）均有方案登记的既有或跨批消费者（(f) 条与 R14 保留表）。
- 无重复校验：字段有效性唯一在 `normalizeBindingInput`（routes `requireFields` 已删）；PATCH 存在性由各动作一次检查（routes.test.js:146-177 计数断言锁死：成功恰 2、404 恰 1、路由层 0）。
- 无不可达分支/虚构前提：`resolveBinding`、「导入/历史」免责句、`identity_conflict` 重建入口均 0 命中；冲突正例来源仅裁定四授权的仓储直写合成夹具（_fixture.js:66-67 注释在位）。

**第 5 项 必须留下良好的修改空间 — PASS（有 NF-01 登记）**
- 同一事实单点表示：错误构造 1 处（errors.js，全部经 badRequest/notFound，grep 证据 §3 R13b 行）；有效集 1 处（repository.js:10）；列清单 1 处（repository.js:7-8，grep `SELECT id, artist_id, platform` = 0）；冲突判定 1 处（listConflictRows CTE，conflicts.js 零判定条件）。
- 方案 §1.2.1 逐项半径重算与代码一致：改冲突键 → repository.js 1 产品文件 + conflicts.test.js 验收面（B1 契约实测：conflicts.js 无分组逻辑）；改归零规则 → binding.js 1 文件。
- NF-01 为该项目的唯一可见重复（2 行），收口半径 1 文件。

## 6. D 线测试与证据

### 6.1 本席重跑（Node v24.21.0，2026-11-05）

| 命令 | 本席实测末行 | 退出码 |
|---|---|---|
| `npm test` | `tests 85 / pass 85 / fail 0 / cancelled 0 / skipped 0` | 0 |
| `npm run build` | `✓ built in 3.31s`（dist/web/index.html 0.40 kB / index-oEHSyXTx.css 702.08 kB / index-JT8V-47K.js 97.68 kB，与证据文件同名同尺寸） | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条）` | 0 |
| `node tools/verify-batch-table.mjs B03` | `PASS BATCH-TABLE B03`（统计：未实现 196） | 0 |
| §9.3 覆盖统计（自跑） | seq 集合 32 个（与证据文件逐项一致，含 `56` `58`），静态 `^test\(` 计数 86 | — |

### 6.2 四份证据一致性比对

| 证据文件 | 与本席重跑比对 | 结论 |
|---|---|---|
| remediation-test.txt | 85 用例名逐一吻合、`tests 85 / pass 85 / fail 0`、TEST_EXIT=0、G4 存在性检查 EXISTS=True×2、G4 完整命令 21/21、按文件取证 transaction 6/6 与 import-graph 4/4 | 一致 |
| remediation-build.txt | 三产物文件名/尺寸逐项一致（index-oEHSyXTx.css 等），BUILD_EXIT=0 | 一致 |
| remediation-verify.txt | 三校验器末行一致；R12/R14 自证段与我的 grep 结果一致（含 routes.js:49 的合法命中说明）；002—004 pre/now 哈希一致；m01-tree 指标 4132/41/275392AA… 一致 | 一致 |
| remediation-test-coverage.txt | seq 集合 32 个与我的输出逐项相同；CASE_COUNT 86 与我的静态计数相同；基线 32/50 → 现 32/86 超集成立 | 一致 |

### 6.3 两个新测试的有效性（反向构造，仅临时沙箱 `%TEMP%\b03-audit-reverse`，被审文件零改动）

| 测试 | 反向构造 | 结果 | 还原后 |
|---|---|---|---|
| tests/unit/identity/import-graph.test.js | 沙箱 conflicts.js 顶部注入 `import { writeBinding } from './binding.js'`（制造 binding↔conflicts 环） | **2 例失败**（`身份域 import 图无环` + `binding → conflicts 单向`），tests 4 / pass 2 / fail 2 | 4/4 绿 |
| tests/integration/identity/transaction.test.js | 沙箱 names.js 的 `falsifyAlias` 注入 `repo.transaction = (fn) => fn();`（拆除事务边界） | **2 例失败**（falsify/restore 的「状态与审计同步回滚（不分裂）」），tests 6 / pass 4 / fail 2 | 6/6 绿 |

结论：两文件均非恒真断言，被测约束真实可失败。沙箱用毕已删除。

## 7. 阻断项

无（BFR 表为空）。

## 8. 非阻断项

- **NF-01** `restoreAccount` 内联存在性检查与 `requireAccount` 重复：binding.js:254-255（`getAccount` + `throw notFound('account_not_found')`）与 account-guard.js:4-8 同语义。R13b 的「存在性判定 1 处」声明与代码有出入。非阻断理由：两处错误码与文案逐字一致、构造单点在 errors.js，无行为分叉可能；不属覆写/旁路/兼容层；收口为 1 文件 2 行改动。建议下轮代码质量整改时并入 requireAccount（unbindAccount:212-213 的软检查语义不同——返回 `removed:false` 而非抛错——不属此列）。
- **NF-02** 方案 §9.2 R14 行承诺的 schema-negative 承接断言（`listFetchScope`/`setArtistFirstFullDone` 不在仓储键集、`bindingSnapshot` 不在产品导出）未写入测试文件。非阻断理由：R14 删除本体已由 grep 0 命中独立证实（§3 R14 行）；该断言是负向存在性枚举，不承载任何 seq 覆盖（§9.3 集合不受影响）；且其对「不存在的东西加判定」的取向与最高要求第 4 项同向，缺它不产生结构风险。
- **NF-03** 方案两条自证命令与实际代码有字面出入：(a) R12 自证 `rg "body\?\.(status|displayName)" routes.js → 0`，实测 1 命中（routes.js:49，POST 白名单的 displayName，R13a 明示保留）；(b) R18 自证 `rg "assert\.deepEqual\(keys" tests → 0`，实测 3 命中（repository.test.js:218-220，R05 四读键集断言，属方案自己要求的新增用例）。非阻断理由：(a) 已由 evidence/remediation-verify.txt:107-119 逐行说明；(b) 命中均为新增合法断言、不属 R18 的删除对象。两者均为方案自证命令写宽，不是代码缺陷。
- **NF-04** 名称域与面板读模型暂无产品调用方：`applyArtistNames`/`renameArtist`/`falsifyAlias`/`restoreAlias`（当前仅测试消费）、`listArtistPanel`（入口在 M5）、`uiState`（读方随 B05 面板落地）。非阻断理由：remediation-plan-r3 (f) 明示「保留 artist-panel/query.js 与 names 五函数」，属已过一审二审的方案登记的跨批接缝，非本轮新增违规；后续批次消费者落地时受 R16 同类条款约束。

## 9. 已知挂账登记（沿用，不计阻断）

1. seq 552 三处归属不一致（BATCH_PLAN 层，M6 回填）。
2. `identity_event` 未登入施工方案 §4（001:50-56 已建表、db.test.js 已冻结清单，文档层回填）。
3. `/api/health` 未登入施工方案 §5.1（main.js:15-19 实测存在，文档层回填）。
4. seq 539 触发面（`writeBinding` 跳过分支的 `auto_skipped_bound` 事件已实证，bound.test.js 覆盖 skipped；登记面回填）。
5. 个别用例名宽于实现（如 542 名称含「作品归属重算移交 M4」，实现只测绑定重算与文件不动，跨批范围在名称中预告）。

以上本轮均复认存在，维持 M6 回填登记，不稀释任何本轮判定。

## 10. 五项逐条表态

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整 | **PASS** | R01—R19 全部行为落地，npm test 85/85、build 0、三校验器 PASS，seq 覆盖 32=32 超集、用例 50→86 不减，判定字段未被擅改（fill.json 仍 196 未实现，与方案 §10.2 一致）。 |
| 2 | 模块化 | **PASS** | import 图无环且 web→server 0 依赖（grep 级证据），领域 76/85 用例脱离 UI 可测，路由薄壳一行分派。 |
| 3 | 禁止补丁套补丁 | **PASS** | 001 一次成型无 ALTER、无 identity_conflict、事务原语/有效集/列清单/检索语义各恰一处；NF-01 为 2 行同语义重复，无权威实现分叉。 |
| 4 | 禁止给不存在的东西加判定、校验 | **PASS** | 无消费者公开面（api.js/routes.js/setDark/bindingSnapshot/resolveBinding）全部移除，无虚构「导入」前提，PATCH 存在性检查次数被计数断言锁死，无不可达分支。 |
| 5 | 必须留下良好的修改空间 | **PASS** | 同一事实单点表示实测成立（改冲突键/归零规则/列清单均 1 产品文件半径），NF-01/NF-03 为 2 行级收口项，不构成大半径牵连。 |

**一审结论：FIRST_REVIEW_PASS**（绑定 m01-tree SHA256 275392AA…5DE7；本报告不含任何整改后重判软化条款，NF/挂账只登记不整改）。
