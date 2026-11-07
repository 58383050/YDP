# B03 整改方案 r2 一审报告

- 审核对象：`artifacts/B03/remediation-plan-r2.md`
- 重算字节：**62,354 B**；SHA256：**17AA3A98FBDEAB3DE1A4B2562C5EEAD0107E7253E36AADA04A0D116953B9302D**；655 行。与任务给定值逐项一致，未触发 BLOCKED。
- 审核方式：独立只读一审，与方案作者不同会话；未创建子代理；未修改任何既有文件；未运行 `npm install`；未运行 `npm test` / `npm run build`；唯一写入为本报告。环境未暴露会话 UUID，故不伪造会话 ID，以本文件及下述哈希绑定本轮审核。
- 通读范围：`src/` 与 `tests/` 全部 41 个文件；`src/server/db/migrations/001—006` 实际内容；`artifacts/B03/code-quality-second-review-r1.md`（30,057 B / A8D1A4A9…C06，Q01—Q15）；`artifacts/B03/evidence/rule-lookup-q06-q08.md`（26,595 B / 3FC192F2…413）；`artifacts/B03/construction-plan.md`；`artifacts/B03/fill.json` 的 rows/notes；`artifacts/B03/rule-table.md` 的对应行。
- 只读核对补充：以 `DatabaseSync(..., { readOnly: true })` 读取 `.data/r275.db`，`user_version = 4`，`artist/account/artist_name/binding_candidate/artist_fetch_scope` 均为 0 行，`identity_event` 不存在。该读取未改库。
- 判据：`AGENTS.md` 顶部五项最高要求；用户 2026-11-04 三条裁定（A 冲突来源含存量/导入；B 写入时即时检测；C 归零保留画师、回待识别、绝不删画师、待识别与待归档分开、三出口同一规则）；`02` 判据以 `rule-lookup-q06-q08.md` 所引原文为准。

## 总裁定：FAIL

- 一审机器判定：**FIRST_REVIEW_FAIL**
- 候选绑定：`artifacts/B03/remediation-plan-r2.md`，62,354 B / SHA256 `17AA3A98FBDEAB3DE1A4B2562C5EEAD0107E7253E36AADA04A0D116953B9302D` / 655 行；本轮重算一致。

方案在结构方向上有多处正确收口（001 一次成型、`toAccount` 单映射、`withTransaction`、`afterBind`、`rebalanceArtist` 的统一意图、`detectConflicts` 只读化），但存在可定位的功能、事实、口径与顺序问题。**五项最高要求不能同时成立，故本轮不 PASS。** 主要阻断不是“文字不漂亮”，而是：绑定入口断言与 `deny` 实际写绑定冲突；冲突正例仍无产品可达路径；真实样本被写成同 UID 冲突；归零重算会把待识别画师错误置为已确认；修改半径计数与 §1.2 自身口径矛盾；G0—G5 的中间态按方案命令跑不通。

## 五项最高要求逐条表态

| # | 判据 | 结论 | 依据（问题编号 / 位置） |
|---:|---|---|---|
| 1 | 功能完整 | **FAIL** | P01 绑定端点集合断言假；P02 冲突正例无产品调用方；P03 样本语义被放大；P04 待识别画师在剩余账号>0 时被 `rebalanceArtist` 置 confirmed；P14 R08 文字未列 561 账号级重置（§9.2 的 R03 已承接，属文字对齐）；P17 “写入即 open”不成立 |
| 2 | 模块化 | **FAIL** | P10 `binding ↔ names` 循环依赖；P09 PATCH 读取次数断言与事实不符；R05/R06/R12 的局部收口方向正确，但循环依赖破坏“依赖单向” |
| 3 | 禁补丁套补丁 | **部分成立，不能判 PASS** | R01/R02/R03/R05/R06/R07/R08/R09/R10/R15/R16 基本落回既有职责，未见覆写/旁路/兼容层；但 P02 新增无产品消费者的公开面、P11 事件改名后无承接断言、P18 冲突状态存在第二份事实风险 |
| 4 | 禁虚构判定 | **FAIL** | P02 把“将来 B07/B10 导入”当消费者；P03 把“同平台同名”样本写成“同一 P 站账号”并自造 UID；P12 把无规则依据的“同集合”写成验收断言；P17 把测试专属路径写成“写入即产生”；P18 `resolved` 状态无规则判据 |
| 5 | 良好修改空间 | **FAIL** | P05 §1.2 说已有测试计同步点，但 R01/R03/R05/R08/R09/R11/R13/R14/R19 的“同步点”普遍只计产品文件；P09/P10 增加跨文件耦合；R13/R14/R18 实际均 >2 |

## R×Q 覆盖核对表

覆盖结论分三档：**覆盖**＝有对应整改项且落点可核；**覆盖但有阻断**＝有对应项但问题未解决；**覆盖但口径错**＝映射或自证不自洽。

| Q | 对应 R | 方案行号 | 核对结论 |
|---|---|---|---|
| Q01 PATCH 分派 | R12 | 188—198 | 覆盖；`applyAccountChange` 收回领域，方向正确；但与 R13 形成 P10 循环依赖 |
| Q02 重复校验 | R13 | 200—210 | 覆盖；单层校验方向正确；P09 的“只查一次”与事实不符，P10 的 `requireAccount` 归属造成循环 |
| Q03 绑定后置复制 | R07 | 122—132 | 覆盖；`afterBind` 收口 95-96/109-110/125-126/131，行号与语义均真；P04 的 `rebalanceArtist` 复用 `afterBind(confirm:true)` 引出 547 问题 |
| Q04 基线补丁/候选 NOT NULL/画师全量列 | R01+R02+R03 | 50—84 | **覆盖但口径错**；§2 第 48 行只写 Q04→R01+R02，漏 R03；R03 来源自己写 Q04/Q12（P13） |
| Q05 重复解析器 | R09 | 146—156 | 覆盖；删除 `resolveBinding` 有据；但 R09 把 seq 66 指向 `artist-panel/query.js`，本方案无对应 R 项（P20，次要） |
| Q06 冲突可达性/夹具 | R11+R19 | 170—186、289—299 | **覆盖但有阻断**；R19 的正例仍靠 `repo.addAccount` 直写 + `reconcileConflicts`，产品无导入入口；P02/P03/P17 |
| Q07 原画师维护 | R08 | 134—144 | 覆盖；三出口统一意图正确；P04 使“统一”尚未成立；P14 为文字对齐 |
| Q08 两套名称检索 | R17 | 261—272 | 覆盖；单条 SQL 方向正确；P12 把“同集合”写成判据 |
| Q09 账号投影/证据编解码 | R05 | 98—108 | 覆盖；四读经 `toAccount` 的方向正确；P05 的同步点少计现有测试 |
| Q10 复合写入原子性 | R06 | 110—120 | 覆盖；`withTransaction` 复用 `migrate`，方向正确；未见阻断 |
| Q11 可变证据策略 | R10 | 158—168 | 覆盖；冻结数组 + 去 `export` 正确；未见阻断 |
| Q12 无消费者公开面 | R14 | 212—235 | 覆盖；删除清单基本有据；但 R11 又新增 `reconcileConflicts` 无产品消费者（P02） |
| Q13 过宽回退 | R15 | 237—247 | 覆盖；`ENOENT` 收窄方向正确；未见阻断 |
| Q14 成功 JSON 解析失败 | R16 | 249—259 | 覆盖；删 `api.js` 根因消除；重建条款合理；未见阻断 |
| Q15 测试断言耦合 | R18 | 274—287 | 覆盖；定向断言方向正确；P01 的“恰为两项”假、P16 的 `routes.length > 0` 过弱 |

**总评**：Q01—Q15 都至少有一个 R 项，未发现整项漏映射；但 Q04 映射漏 R03，Q06 的 R19 是“测试可跑、产品不可达”，Q12 的整改又引入新的无消费者面。不能以“19 个 R 项数量够”判覆盖通过。

## 问题清单

> 证据每项不超过 3 行；行号均为当前文件实际行号。

| 编号 | 位置 | 证据 | 违反判据 | 最小修法 |
|---|---|---|---|---|
| P01 | `remediation-plan-r2.md:280-281`；`src/server/identity/routes.js:53-57`；`src/server/identity/binding.js:174-182` | R18 断言“绑定写入端点集合恰为 `POST /api/accounts` 与 `POST /api/binding-candidates/:id/confirm` 两项”；`POST /api/binding-candidates/:id/deny` 在 `createIndependentArtist` 时执行 `repo.createArtist` 后调用 `writeBinding`；故“恰为两项”为假。 | 1 功能完整；4 禁虚构；用户硬约束“绑定入口只两处” | 明确区分“绑定到已有画师的人工入口”与“否认后独立建档”；R18 断言改为前者两项，并为 `deny` 分支加“不得绑定到已有画师”的负向断言；同步修正 §1.2(i) 的“撤下 `POST /api/accounts`”——该端点正是裁定一所列入口②，不能作为“绑定入口排他”的固定小改动。 |
| P02 | `remediation-plan-r2.md:177-181, 647`；`tests/integration/identity/_fixture.js:53-59` | `reconcileConflicts` 被写成导出函数，唯一调用在测试夹具；风险表把它推给“B07/B10 施工时加行”；但用户已澄清“产品不加导入功能”，该消费者不会出现。 | 4 无调用方公开面；1 冲突正例不可达 | 在 `main.js` 打开库后对存量调用一次 `reconcileConflicts`（真实产品 caller，非打开面板检测），或把该函数收为模块内并让真实写入/重建路径调用；删除“B07/B10 导入”假设；若产品确实无导入，seq 58 只能按“启动重建存量”验收，不能写成“写入即产生”。 |
| P03 | `remediation-plan-r2.md:453-467, 294`；`reference_real_artist_data.md:22-25` | 真实样本是“同根重复 P 名称 2 组”，`P[MeioN] → meion \| niliu_chahui` 是“跨画师同平台同名”；方案把 UID 设为 `900001` 并称“同一 P 站账号同时挂在两条画师记录”，样本并未提供同 UID 证据。 | 1 功能完整；3 禁补丁；4 禁虚构（假映射） | 拆成两个夹具：(a) 真实同名样本，两个不同 UID，断言 0 条冲突（G-CAND-63 的排除项）；(b) 合成同 UID 冲突，注释“合成，不是用户样本”，不写“同一 P 站账号”。若要用真实样本证明冲突，须补真实同 UID 证据，不能以占位 UID 冒充。 |
| P04 | `remediation-plan-r2.md:410-414, 139`；`src/server/identity/binding.js:192`；`fill.json#rows["547"].plan` | `rebalanceArtist` 在剩余有效账号 >0 时调用 `afterBind(confirm:true)`，`afterBind` 置 `confirmed` 并 `addFetchScope`；547 要求“自动识别不改状态，人工确认后转正常”；一个仅有自动绑定的 `pending_identity` 画师，解绑/归档一个账号后会被错误确认为 `confirmed`。 | 1 功能完整 | `rebalanceArtist` 必须区分原状态：原 `confirmed` 且剩余>0 保持 confirmed；原 `pending_identity` 且剩余>0 保持 pending、不入 scope；只有人工绑定/人工确认才 confirm。新增“自动绑定 + 待识别 + 解绑一个账号仍待识别”用例。 |
| P05 | `remediation-plan-r2.md:21, 31-33, 59, 83, 143, 184, 298`；`remediation-plan-r2.md:539-549` | §1.2 明说“已有测试计同步点”，但 R01 自报 1（`db.test.js` 表清单/版本仍要改）；R03 自报 2（`repository.test.js:50-52,183,190` 仍要改）；R11 自报 2（`binding.test.js:155` 与 `conflicts.test.js` 五例仍要改）；R19 自报 1（`conflicts.test.js` 五例仍要改）。 | 5 修改空间口径自相矛盾 | 按 §1.2 同一口径逐项重算“产品 + 已有测试”；>2 的项要么拆分提交，要么明确写“这不是单一业务事实，故不计判据 5”。不能只在三个代表测量里计测试，在 R01—R19 里不計。 |
| P06 | `remediation-plan-r2.md:597-604, 282`；`tests/integration/server/db.test.js:47-48,61-63`；`tests/integration/identity/binding.test.js:155` | G1 跑 `db.test.js`，但 R18 在 G5 才把四处 `6` 换成 `expectedVersion()`；G1 迁移后版本为 4，`db.test` 仍断言 6，必失败。G3 跑 identity 测试，但 R19 夹具在 G5；R11 后 `detectConflicts` 读 `identity_conflict`，旧夹具未 `reconcileConflicts`，冲突数变 0，必失败。 | 1 功能完整；10 可行性 | 把 R18 的 `db.test.js` 版本改动前移到 G1（或 G1 不跑 `db.test.js` 直到 G5）；把 R19 夹具前移到 G3；每组命令只包含本组已完成且已改写的测试；按“可独立跑通”重排 G0—G5。 |
| P07 | `remediation-plan-r2.md:597, 383-388`；`src/server/db.js:27-29` | G0 在 R01 之前执行；当前迁移集是 001—006，新库 `migrate` 得版本 6，且没有 `identity_conflict`；G0 却要求“确认 `user_version = 4` 且 `identity_event`/`identity_conflict` 存在”。 | 10 可行性 | G0 只做“备份 + 删库”；把“版本 4 + `identity_conflict` 存在”的检查移到 G1 之后；或把 R01 并入 G0 并在同一组验证。 |
| P08 | `remediation-plan-r2.md:597, 643-644` | G0 只写“删除 `.data/r275.db`”，风险表只写“执行前由主控确认”；没有备份命令、备份路径、备份哈希或恢复步骤。 | 10 破坏性操作 | 删除前复制为 `.data/r275.db.bak-<timestamp>`，记录 SHA256，确认备份可读后再删；实测当前库 v4、相关表 0 行，但仍按破坏性操作流程备份。 |
| P09 | `remediation-plan-r2.md:203, 564`；`src/server/identity/binding.js:31/53, 199/203, 208/213, 218/224`；`src/server/identity/routes.js:79` | 当前每个成功 PATCH 为 3 次 `getAccount`（路由预检 + 动作读取 + 返回读取）；R13 删预检后仍有 2 次；§9.2 却要求“PATCH 每次只 `getAccount` 一次（计数仓储）”。 | 2 模块化；8 测试事实 | 把断言改为“≤2 次且仅一次存在性检查”，或让四个动作复用已取行返回（一次读取）；在方案中明确计数口径是否包含“返回结果读取”。 |
| P10 | `remediation-plan-r2.md:193-198, 205-209`；`src/server/identity/names.js:30-36`；`src/server/identity/binding.js:27-31` | R12 让 `applyAccountChange`（binding）调用 `renamePlatformAccount`（names）；R13 让 names 的改名动作使用 `requireAccount`（binding）；形成 `binding → names → binding` 循环。 | 2 依赖单向 | 把 `requireAccount`/`badRequest`/`notFound` 移到中性模块（如 `identity/account-guard.js` 或 `errors.js`），或由 repository 提供存在性查询；明确 names 不 import binding。 |
| P11 | `remediation-plan-r2.md:544, 180, 562-563`；`tests/integration/identity/binding.test.js:155` | §9.1 删除 `binding.test.js:155` 的 `listEvents('binding_conflict')`，理由是事件改名 `binding_reassigned`；§9.2 的 R11 新断言只有“open/resolved/只读”，没有 `binding_reassigned` 断言；543 的“改判留痕”失去承接。 | 1 功能完整；8 测试 | 把该断言改为 `listEvents('binding_reassigned').length === 1`，或移入 R11 新用例；保留 543 的“改判留痕”语义。 |
| P12 | `remediation-plan-r2.md:266-272, 567`；`rule-lookup-q06-q08.md:129-149` | rule-lookup 明确“无规则要求侧栏筛选结果与搜索框候选命中同一集合”；R17 仍把“侧栏与身份检索命中集合相同”写成 §9.2 的承接断言。 | 3 禁补丁；4 禁虚构（选择当验收） | 在 §9.2 明确标注“本方案 `[选择]` S7，不是 02 判据”；或改为分别断言两侧各自字段范围；若主控接受 S7，再作为工程验收，不写成规则要求。 |
| P13 | `remediation-plan-r2.md:48, 74-84` | §2 第 48 行写“Q04→R01+R02”，但 R03 来源写“Q04/Q12”；同段又称“无合并、无遗漏”。 | 1 覆盖表自洽 | 改为 `Q04→R01+R02+R03`，`Q12→R14+R03`；或明确 R03 只归 Q12。 |
| P14 | `remediation-plan-r2.md:139, 423, 508`；`src/server/identity/binding.js:221` | R08 改法只写“restoreAccount 复用同一函数”，§6.2 只写“状态变更 + 事件 + 重算/刷新”，未列 561 的账号级重置；但 §9.2 的 R03 行已写“561：恢复只清账号级标记”，故不是断言漏承接，而是 R08 文字需与 R03 对齐。 | 1 功能完整（文字一致性） | 在 R08 改法与 §6.2 明写保留 `setAccountFirstFullDone(accountId, 0)`，施工时以 §9.2 R03 断言为准；不新增第二套重置。 |
| P15 | `remediation-plan-r2.md:82`；`src/server/identity/binding.js:50` | R03 自证称 `first_full_done` 仅“account 列定义、account 投影、setAccountFirstFullDone”三处；`binding.js:50` 注释仍写“画师维度 first_full_done=0”；删列后注释失真。 | 5 同一事实多处；2 可维护性 | 删除/改写 `binding.js:50` 注释；把 `rg first_full_done src/server` 的真实预期写入自证。 |
| P16 | `remediation-plan-r2.md:281, 547`；`construction-plan.md:261` | R18 把 `schema-negative.test.js:65` 改为 `routes.length > 0`，这不能证明“身份管理仍在”；构造计划中 `POST /identify` 在强证据时也走 `writeBinding`，R18 的“绑定端点恰为两项”同样未覆盖。 | 8 测试质量；1 功能完整 | 改为断言具体保留的身份端点（如 `POST /api/binding-candidates/:id/confirm` 或 `PATCH /api/accounts/:id`）；R18 的集合限定为“人工绑定到已有画师”，单列 `/identify` 自动关联。 |
| P17 | `remediation-plan-r2.md:182, 562`；`src/server/identity/binding.js:115-132` | R11 说“写入即产生 open 行”；产品 `writeBinding` 遇到同 platform+uid 只做 reassign/跳过，不会新增第二画师行；只有测试直接 `repo.addAccount` + `reconcileConflicts` 才能 open。 | 1 功能完整；8 测试 | 把该断言改为“存量灌入 + `reconcileConflicts` 后 open”；产品写入侧只断言“改判/解绑后 resolved”；不要声称普通写入能产生冲突。 |
| P18 | `remediation-plan-r2.md:91-96, 450, 646` | `identity_conflict` 存 `open/resolved`；该状态可由 `account` 行重算；方案未定义“直接仓储写入/外部变更后如何重建”的不变式，且 `resolved` 不是 G-CAND-63 的字面要求。 | 3 禁补丁；5 第二份事实 | 明确唯一写入口与重建时机（启动/导入/写路径）；或只保留 `open`，读侧按 `account` 行复核后再展示；增加“直接仓储写入后 `detectConflicts` 不误报”的断言。 |

**次要观察（不单独作为本轮阻断，但修 P01—P17 时应一并处理）**

| 编号 | 位置 | 内容 | 建议 |
|---|---|---|---|
| P19 | `remediation-plan-r2.md:205`；`src/server/identity/routes.js:68` | R13 只归一化 `artistId/platform/accountUid`，未写 `displayName: null` 的处理；路由不再 `String()` 后，`null` 会进 `NOT NULL` 列。 | 在 `writeBinding` 内把 `displayName` 归一化为字符串（`null/undefined → ''`）。 |
| P20 | `remediation-plan-r2.md:156, 532` | R09 说 seq 66 的平台+UID 精确检索归 `artist-panel/query.js`，但本方案没有对应 R 项；`query.js` 只做名称过滤。 | 明确 seq 66 是否在本次整改范围；若在，补一个只读查询落点与用例；若不在，删除“归 query.js”的既成表述。 |
| P21 | `remediation-plan-r2.md:90-96`；`construction-plan.md:224-246` | 新增 `identity_conflict` 表未同步到构造计划的表归属表；构造计划仍列 001—004 的文件集。 | 主控在 `construction-plan.md` §4 表与 §2.5 文件清单各加一行；本方案不越权改。 |

## §9.3 seq 统计命令实测

按方案 `remediation-plan-r2.md:581-587` 原命令（PowerShell，工作目录为工程根）实际运行：

```text
=== seq set ===
11 12 56 58 67 72 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 561 562 563 564
=== count ===
50
```

结论：该正则**能**抓住当前 32 个 seq 与 50 个用例，方案 §9.3 的基线数字（32 / 50）与实测一致。两点限制：① 它只匹配 `test('` 后紧跟 2—3 位数字的命名，未来若改成 `test('GM-...` 或前缀其他字符会漏计；② 它是静态命名统计，不检查断言内容，P11 删除 `binding.test.js:155` 的断言不会被计数发现。故该命令可作“覆盖不减”的辅助，不足以单独证明测试质量。

## K1 / K2 / K3 意见

### K1 裁定编号与 fill.json 登记

- 方案把本轮三条裁定记作 A/B/C，并明确不复用 `fill.json` `notes[13]` 的“裁定一/二/三”，**这个区分正确**，避免同号异义。
- 但 K1 仍写成“是否新增 `notes[16]`……由主控定”，把用户已经决定的事留成开放问题；且把“只加 notes”写成“内容层，需回一审”，未说明 `rows/status/ev` 不动。建议改为可执行条款：在 `fill.json` **只追加** `notes[16]`，逐字登记 A/B/C；`rows`、`status`、`ev` 一律不动；若主控按项目惯例把 notes 视为记录层，则按记录层处理，若视为内容层则回一审，但两者都不改判定字段。
- 方案 §10.2 已写“`fill.json` 判定字段本次不动”，与 K1 方向一致；把 K1 从“问”改成“做”即可。

### K2 有效绑定定义（557(3)）

- 方案采 557(3)：`pending_archive` 仍计入“有效绑定”，`archived` 退出；并把它落入 `EFFECTIVE_ACCOUNT = "status <> 'archived'"`（§R08 [选择]、S4/S5）。核对 `fill.json#rows["557"].plan(3)`“未确认期间账号仍保留绑定关系”与 `rows["559"]`，**取值与 557(3) 一致**，K2 采纳正确。
- 保留 S4/S5 为 `[选择]`，不要写成 02 原文；补一条“`pending_archive` 计入、`archived` 退出”的正反例即可。注意 P04 是另一个问题：`rebalanceArtist` 不能用“剩余>0”替代“人工确认”，否则会把待识别画师错误确认。

### K3 半径口径

- 方案采“正常分层三件套不算”的口径，与用户本轮指示一致，K3 的方向正确；`R13` 已说明“若按更严口径则拆成两次提交”，这一点可保留。
- 但 K3 不能掩盖 P05：§1.2 自己说“已有测试计同步点”，R01/R03/R05/R08/R09/R11/R13/R14/R19 的“同步点”却只算产品文件；R13/R14/R18 实际均 >2。请先按同一口径重算，再谈“≤2”。否则 K3 的“正常分层不计”会变成“把已有测试也当不存在”的借口。

## 必改项（按优先级）

1. **P01**：修正绑定入口集合断言与 `deny` 分支；同步修正 §1.2(i) 对 `POST /api/accounts` 的处理。
2. **P02/P17**：给 `reconcileConflicts` 真实产品调用方（启动/存量重建）或收回模块内；删除“B07/B10 导入”假设；把“写入即 open”改为“存量 + reconcile 后 open”。
3. **P03**：把真实样本（同平台同名、不同 UID）与合成冲突（同 UID）拆开；不得把占位 UID 写成用户样本的同一账号。
4. **P04（P14 为文字对齐）**：`rebalanceArtist` 不得把 `pending_identity` 自动确认；`restoreAccount` 保留 561 账号级重置，并在 R08/§6.2 明写。
5. **P05/P09/P10**：按 §1.2 重算同步点；修正 PATCH 读取次数断言；消除 `binding ↔ names` 循环依赖。
6. **P06/P07/P08**：重排 G0—G5，使每组命令可独立跑通；G0 只做备份+删库，版本/`identity_conflict` 检查移到 G1 后；补备份步骤。
7. **P11/P12/P13/P15/P16**：补 `binding_reassigned` 承接断言；把 R17 同集合标为 `[选择]`；补 Q04→R03 映射；清理 `binding.js:50` 注释；修正 `schema-negative` 替代断言与 `/identify` 覆盖。

## 可保留项

- **R01 的方向**：001 一次成型、删除 005/006、002—004 不动；schema 合并本身核对无漏列（`artist_name.kind/source/is_falsified`、`account.display_name/status/binding_origin/first_full_done/binding_evidence`、`binding_candidate` 三列 + 部分唯一索引、`identity_event` 均在 §3.1 出现）；需修的是 P07/P15，不是推翻合并。
- **R02**：三列 `NOT NULL` 在新表可行，且与部分唯一索引不冲突。
- **R03 的删除方向**：`artist_fetch_scope.first_full_done` 无产品消费者，删除有据；需修 P15 注释与同步点计数。
- **R04 的表设计**：`identity_conflict` 只存键+状态、不存画师/证据副本，方向正确；需修 P18 的不变式与 P02 的调用方。
- **R05/R06/R07/R09/R10/R15/R16**：`toAccount` 单映射、`withTransaction` 复用、`afterBind` 收口、删 `resolveBinding`、冻结证据策略、收窄 `catch`、删 `api.js` 的方向均成立；按 P05/P09/P10/P11 修口径与依赖后保留。
- **R08 的统一意图**：三出口 + 恢复共用 `rebalanceArtist`、绝不删画师、归零回 `pending_identity`，方向正确；需修 P04，P14 只需文字对齐。
- **R11 的结构方向**：写入时刷新、读路径只读、状态表只存键，方向符合裁定 B；需修 P02/P17/P18。
- **R12/R13 的层次方向**：PATCH 分派回领域、校验留一层，方向正确；需修 P09/P10/P19。
- **R14/R17/R18/R19 的方向**：删除无消费者面、单条 SQL、测试解耦、真实样本替代免责句，方向正确；需修 P01/P03/P12/P16。
- **K2/K3 的取值**：K2 采 557(3)、K3 采正常分层不计，均与用户指示一致；K1 的编号区分正确，需从“问”改为“做”。

## 未核验项

- 未运行 `npm test`、`npm run build`、三支校验器；本报告不声称这些命令通过。
- 未运行 `npm install`；未启动 HTTP 服务；未改任何 `src/`、`tests/`、`ledger/`、`tools/`、`fill.json`、`construction-plan.md`、`rule-table.md`。
- 未读取旧工程、旧补丁链、`tag pre-redo-2026-11-03`；未把二审报告或旧 PASS 当成本轮结论。
- 未重算二审代码候选 `m01-tree.txt` 的 41 文件哈希；本报告的对象是整改方案，代码候选哈希沿用二审报告 9BDD…（不作为方案哈希）。
- 只读打开 `.data/r275.db` 核对 `user_version/表/行数`；未写库、未删除、未备份（备份是 P08 的整改要求，不是本轮动作）。

## 报告自身

- 报告字节数（完整 UTF-8，无 BOM）：**25268 B**。
- 报告自身 SHA256 采用与二审报告相同的自校验口径：仅将下一行 `SHA256-NORMALIZED:` 后的 64 位十六进制替换为 64 个 ASCII `0`，其余字节原样不动后计算 SHA256；这样回填哈希不会改变被校验的规范化字节。

报告字节数（完整 UTF-8，无 BOM）：**25268 B**

SHA256-NORMALIZED: 2CD84A53A484594DF638741C67DCF3EFD2BDADAAC2B5D0D810CE91B569F21723
