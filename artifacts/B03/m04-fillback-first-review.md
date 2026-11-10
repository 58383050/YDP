All实核 complete. Here is the full first-round review report (read-only — 主控落盘, full text in reply only).

---

# B03 账目 · M4 的 28 行回填 · 一审（锁定会话续办）

**PASS ／ 0 阻断（11 项必做实核全部通过，0/11 阻断）**

判据 = 项目最高要求（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定、校验／必须留下良好的修改空间），五项并列缺一不可；审核对原件与代码，PASS 需五项同时成立。本轮只读，未改任何文件。

## §0 哈希 + 三元组 + CSV 勾数复核

四文件本会话重算字节/SHA256 与派单门槛逐项相等：

| 文件 | 字节 | SHA256 | 结果 |
|---:|---:|---|---|
| `artifacts/B03/fill.json` | 284312 | `5A80C6F1…D255A8ABAD` | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 240976 | `C4F8C255…ACB3AD68` | ✓ |
| `artifacts/B03/rule-table.md` | 453911 | `97E30F91…0BE9891F` | ✓ |
| `artifacts/B03/fillback-196-classification.csv` | 95812 | `AE20C004…FC099AAD` | ✓ |

- `fill.json` `JSON.parse` 成功；`rows` 196 键；状态三元组实算 `{已实现:64, 待依赖:24, 未实现:108}` = 196 ✓（41/21/134 → 64/24/108 迁移成立）。
- 带 `depends` 键 24 行 = 待依赖 24 行 ✓；四文件四哈希门槛成立 = 候选字节未漂移。
- 验收 CSV 勾数（状态列「已实现/已验收」）**49** ✓（26→49，新勾 23）。

## §1 28 行判定总表

从 `loc`+`ev` 抽出全部 **156 个 `文件:行`/符号锚**，逐个打开目标行的实际内容（仓外脚本 `D:/tmp/m04_anchors.cjs`→`.txt`），确认每个锚指向**该 seq 自身义务承载**、非注释/空行/相邻符号，且乙类有 `入口→…→承载符号` 生产链。甲=否定/保留型（缺席可证，不要求链）；乙=正向行为（须生产链）。

| seq | 义务 | 状态 | 生产链 / 缺席证明（锚实测） | 用例（锚实测） | 判定 |
|---:|---|---|---|---|---|
| 63 | 甲 | 已实现 | 缺席：`review.js:17` KINDS 恰 8 类不含跨来源风险提醒；`identity/routes.js` 七端点、`societies.js` 四方法无风险提醒入口 | `reminder-type-negative.test.js:13/:20` | ✓ |
| 472 | 甲+乙 | 已实现 | `main.js:166`装配→`attribution/routes.js:84`→`societies.js:27 createSociety`（:10 证据门、:37 pending_evidence、:44 addSocietyAccount）；007 迁移 | `societies.test.js:14`、`:38`、`:54`；`reception.test.js:12` | ✓ |
| 473 | 乙 | 已实现 | `routes.js:30/:43`→`review.js:185`→`ownership.js:11 applyOwnerDecision`→repository upsert `main_artist_id`(008:6)+work_participant | `decisions.test.js:18`；`ownership.test.js:149` | ✓ |
| 474 | 乙 | 待依赖[B04] | `main.js:163`装配→`query.js:77`混排读面←`societies.js:80`（`type:'society'`）；行内渲染归 B04 | `reception.test.js:75` | ✓（§3） |
| 475 | 乙 | 已实现 | `routes.js:20`(#1)+`:30`(#2)→`review.js:73 receiveItem`（work_owner_pending）；工作台列表消费 | `reception.test.js:25`；`routes.test.js:60` | ✓ |
| 476 | 乙 | 已实现 | `routes.js:90`(#11)→`societies.js:55 createRelation`（:59 证据必填、:71 setRelationEnded、时间未知保持 NULL） | `societies.test.js:65/:89`；`reception.test.js:96` | ✓ |
| 477 | 乙 | 已实现 | `societies.js:8` RELATION_KINDS 恰两类冻结→`:58` 清单外 400→`routes.js:90`(#11 生产入口) | `societies.test.js:102` | ✓ |
| 478 | 乙 | 待依赖[B08] | `routes.js:30`→`review.js:96-97`（400 trusted_society_attribution，谓词 `ownership.js:105` 唯一实现）+`routes.js:20`(#1)；右侧重要区挂载归 B08 | `reception.test.js:44` | ✓（§3） |
| 479 | 乙 | 未实现 | 两落点 `ownership.js:112/:128` 规格函数，`src/` 内 **0 生产调用方**（仅测试调用）→(b)不成立 | `ownership.test.js:38/:48/:57/:87` | ✓（§4） |
| 481 | 乙 | 已实现 | `routes.js:43`→`review.js:170-191` work_coop（:175 missing_main_artist、:181 同一 PID、:176 page 留痕）→:185 | `decisions.test.js:35` | ✓ |
| 482 | 乙 | 已实现 | `routes.js:43`→`review.js:232-242` relink（:235 correctPid 必填、:240 解旧链、:241 建新链）→ownership；008:5 yid 列 | `decisions.test.js:50/:268` | ✓ |
| 483 | 甲+乙 | 已实现 | 甲：`review.js:217` block 只清错属、无自动认定路径；乙：`routes.js:43`→`review.js:193-225` | `decisions.test.js:76` | ✓ |
| 484 | 甲+乙 | 已实现 | 甲：`review.js:271-274` 缺对象 400 不写绑定；乙：`review.js:279`→`binding.js:84 writeBinding`（唯一写路径，origin=manual）；继承=`ownership.js:72 effectiveOwnership` | `decisions.test.js:99`；`ownership.test.js:128`；`source-preference.test.js:98` | ✓ |
| 485 | 乙 | 已实现 | `routes.js:43`→`review.js:137-149` other_note（:140 invalid_note、:142 setItemNote、status 保持 open） | `review.test.js:56`；`decisions.test.js:120` | ✓ |
| 486 | 乙 | 已实现 | `routes.js:43`→`review.js:249-261` dispute/restore（:253 disputed、:260 linked）→ownership；008:8 p_link_state CHECK 三值 | `decisions.test.js:134`；`ownership.test.js:119` | ✓ |
| 487 | 乙 | 已实现 | `routes.js:43`→`review.js:170-191` work_coop（:174 page、:181 同一 PID 全 PID 生效） | `decisions.test.js:153` | ✓ |
| 488 | 乙 | 已实现 | `routes.js:43`→`review.js:243-248` unlink-only（:247 仅解除、:248 结项）；`review.js:53` 注记不阻断 | `decisions.test.js:171/:322` | ✓ |
| 489 | 乙 | 已实现 | `routes.js:43`→`review.js:267-283` account_ownership confirm（:275 unknown_artist、:279 writeBinding） | `decisions.test.js:191` | ✓ |
| 490 | 乙 | 已实现 | `routes.js:43`→`review.js:143`→`ai-proposals.js:8 createTask`（:11 pending_ai 行、任务原文即备注） | `ai-gate.test.js:7`；`ai-proposals.test.js:17` | ✓ |
| 491 | 乙 | 已实现 | `routes.js:59`(#6)/`:65`(#7)→`ai-proposals.js:20 submit`(零写入)/`:43 decide`(approve 经 :54 applyDecision、reject、409)/`:61 ai_gate` 审计条目 | `ai-gate.test.js:31`；`ai-proposals.test.js:43/:78`；`dependency-direction.test.js:65`；`review-workbench.spec.js:151` | ✓ |
| 492 | 乙 | 已实现 | `ReviewItem.vue:246` 切换即 POST→`routes.js:43` 选择即存；`routes.js:53`→`review.js:341 undoDecision`（:395 undo 审计行）；`routes.js:36` PATCH 即存 | `decisions.test.js:209/:243`；`review.test.js:83`；`routes.test.js:49`；`records-io.test.js:7` | ✓ |
| 493 | 甲+乙 | 已实现 | 甲：e2e 反例断言无 `.wf-layout/.nav_drawer`（不强套 S04/F17/G129）；乙：`web/main.js:23/:26`+`App.vue:8`+`ReviewWorkbench.vue:29`+`ReviewItem.vue:43`+EvidencePanel.vue | `review-workbench.spec.js:47/:87/:320/:174`；运行记录 §F:193 | ✓ |
| 494 | 乙 | 已实现 | `routes.js:43`→`review.js:125-131` pause（status 保持 open、无授权副作用）→`:455 countItems`；UI `ReviewItem.vue:43`「暂不处理」+`ReviewWorkbench.vue:29` | `review.test.js:73`；`decisions.test.js:398` | ✓ |
| 495 | 乙 | 已实现 | `review.js:89-92`（:91 evidence_required）→`ownership.js:65 assertNotConflictPaused`←`review.js:56-60`；人工裁决 `review.js:306-313` | `review.test.js:24`；`decisions.test.js:343/:418/:303` | ✓ |
| 496 | 乙 | 已实现 | `routes.js:30/:43`→`review.js:284-305` society_tag_conflict（:289 missing_society、:301 setArchiveSociety、:303 解除 open 冲突）→`ownership.js:17` | `decisions.test.js:369`；`reception.test.js:44` | ✓ |
| 497 | 甲+乙 | 已实现 | 甲：批准前 0 文件操作（执行只信批准记录、请求体不作依据）；乙：`review.js:105`→`repair.js:24 buildRepairPlan`、`review.js:320 plan_mismatch`、`library/routes.js:75/:76/:77`→`repair.js:55 applyRepairPlan`（:66 目标保护、:68 SHA256、:91 回滚） | `repair-flow.test.js:88/:102/:132/:177/:212/:235`；`library/routes.test.js` | ✓ |
| 498 | 甲+乙 | 已实现 | 甲：新记录独立取证、导入只作参考不复活旧状态；乙：`routes.js:30/:78`→`review.js:483 importRecords`（:506 一律 open、:511 import_reference 只作追溯） | `review.test.js:108`；`records-io.test.js:25/:71/:119` | ✓ |
| 499 | 乙 | 待依赖[B08] | `shell/routes.js:4 parseHash`（:10 itemId 精确、:16/:19 回 home 不猜测）+`web/main.js:23`+`App.vue:8`+`ReviewWorkbench.vue`（review-not-found+退路）；F13 提醒卡片归 B08 | `web/routes.test.js:7/:16`；`review-workbench.spec.js:109/:118/:125` | ✓（§3） |

**锚定口径实核**：§6.1 两个共享文件符号锚在文件内**各唯一命中 1 次**（自跑 Grep，不信报告）：`main.js:163 createPanelRoutes({ repo, health: health.repo, stream, societies })`、`:166 createAttributionRoutes({ review, ai, societies })`；`App.vue:8 <ReviewWorkbench v-if="route.page === 'review'" :route="route" />` 与 `:10 <SourceButtons v-else :accounts="accounts" />` 各唯一。`review.js` 约 40 锚、`attribution/routes.js` 11 端点行号全部吻合；`societies.js`/`ai-proposals.js`/`ownership.js`/`query.js`/`library/routes.js`/`repair.js`/`shell/routes.js`/`web/main.js`/三个 .vue/007/008 逐锚核对通过。`G_CURRENT_EFFECTIVE_CLEAN.json:NNNN` 为 `ev` 的原件引用，抽查 :423/:4256/:4317/:4326/:4533 均命中对应 `G-CAND-69/493/499/500/520`。

## §2 23 条「已实现」深核（10 条 + 其余方法）

抽查 10 条逐条走通 `入口→承载符号`，覆盖 甲+乙/乙、server/UI/library、§6.1 共享文件：

1. **472(甲+乙)** 甲缺席=`societies.js:10` 证据门 + 五类线索无自动建档；乙链 `main.js:166`装配→`routes.js:84 POST /api/societies`→`societies.js:27`（实测 :28 `requireEvidence`、:37 `pending_evidence`、:44 社团账号 007:26 UNIQUE）。乙成立。
2. **473(乙)** `routes.js:30/:43`→`review.js:185`→`ownership.js:11`（实测 :15 `patch.mainArtistId`、:19 upsert、:20 addParticipant）→008:6/008:13。生产链成立。
3. **475(乙)** `routes.js:20 listView`/`:30 receiveItem`→`review.js:73`（实测 kind 判定）→工作台列表。生产链成立。
4. **481(乙)** `routes.js:43`→`review.js:170`（实测 :175 `missing_main_artist`、:181 `numericSubjectPid`、:185 `applyOwnerDecision`）。生产链成立。
5. **484(甲+乙)** 甲=`review.js:271-274` 缺对象 400；乙链 `review.js:279 writeBinding`→`binding.js:84`（Grep 实测 `review.js:279`/`:372`、`identity/routes.js:45` 均为生产调用方，非仅测试）；`ownership.js:72 effectiveOwnership` 读时派生。乙成立。
6. **487(乙)** `routes.js:43`→`review.js:170-191`（:174 page、:181 同一 PID 全 PID 生效、:185）。生产链成立。
7. **491(乙)** `routes.js:59 ai.submit`/`:65 ai.decide`→`ai-proposals.js:20 零写入`/`:43 decide`（:47 already_decided、:54 applyDecision、:61 ai_gate 审计）。生产链成立。
8. **493(甲+乙)** 甲=e2e 反例断言；乙链 `web/main.js:23 hashchange`/`:26 review-changed`→`App.vue:8` 内容槽→`ReviewWorkbench.vue:29`/`ReviewItem.vue:43`/EvidencePanel.vue。生产链成立。
9. **497(甲+乙)** 甲=批准前 0 文件操作；乙链 `review.js:105 buildRepairPlan`→`repair.js:24`、`review.js:320 plan_mismatch`、`library/routes.js:75 repairApproval.read`/`:76 applyRepairPlan`/`:77 recordExecution`→`repair.js:55`（:66/:68/:91 实测）。生产链成立。
10. **498(甲+乙)** 甲=不扩大旧结论；乙链 `routes.js:30/:78`→`review.js:483`（:506 `createItem`、:511 `import_reference`）。生产链成立。

**其余 13 条（476/477/482/483/485/486/488/489/490/492/494/495/496）核验方法与结论**：同法——对每个 `loc` 的每个 `文件:行` 打开目标行实际内容（§1 锚表已逐条列出实测文本），确认非注释/空行/相邻符号、为该 seq 义务承载，再顺 `main.js` 装配→`attribution/routes.js` 端点→`review.js`/`societies.js`/`ai-proposals.js` 分支→`ownership.js`/reppository/迁移 的调用链；用例名+行号均实测存在。结论：全部乙类有生产调用方、甲+乙两类两支齐备，**无「只有单测无生产调用方」被误记已实现者**；479 为反例已被正确隔离（§4）。

## §3 3 条「待依赖」三条件逐条核

| seq | (a) 归属本批 | (b) 本批已有可运行交付（生产链） | (c) 完整功能须他批（原文条款+他批范围） | depends 不含 B03 | 有 loc |
|---|---|---|---|---|---|
| 474 | `BATCH_PLAN.csv` seq474=`B03` ✓ | `main.js:163` 唯一命中→`query.js:77`（实测 `societies ? societies.listForPanel() : []`）←`societies.js:80` 实测带 `type:'society'` ✓ | 原文条款 S04 侧栏视图＝seq1092（`BATCH_PLAN.csv` 1092=`B04`）；B04 范围＝画师侧栏视图渲染（行内类型标识随行）✓ | `[B04]` ✓ | ✓ |
| 478 | seq478=`B03` ✓ | `main.js:166`→`routes.js:30`→`review.js:96-97`（400 trusted_society_attribution，谓词 `ownership.js:105` 唯一）+`routes.js:20` ✓ | 原文条款 G28 右侧分区＝seq1052（`BATCH_PLAN.csv` 1052=`B08`）；B08 范围＝右侧重要区挂载区渲染 ✓ | `[B08]` ✓ | ✓ |
| 499 | seq499=`B03` ✓ | `web/main.js:23`→`shell/routes.js:4`（:10/:16/:19 实测）→`App.vue:8`→工作台定位器 ✓ | 原文条款 G520 后发裁决「点击提醒进入已有审核页定位」＋G28 右侧分区＝seq1052（`B08`）；另跨批登记 seq458(`B05` 顶栏七入口)、seq1092(`B04`)；B08 范围＝F13 提醒卡片域注册 ✓ | `[B08]` ✓ | ✓ |

三行三条件**全部成立**，无一行应改「未实现」；`depends` 均不含 B03，均带 `loc`。`verify-batch-table` T5 状态与证据 PASS 亦覆盖。

## §4 seq 479 与 seq 63

**479（维持未实现）** 主控结论复核属实：
- 自跑 `rg -n "resolveArchiveTarget|societyWorksForArtist" src/`（Grep 工具）→ 仅 `ownership.js:112`（`export function resolveArchiveTarget` 定义）、`:124`（注释）、`:128`（`export function societyWorksForArtist` 定义），**src/ 内 0 生产调用方**，仅 `ownership.test.js:38` 等测试调用。
- 全文读 `ownership.js:110-137` 确认两函数为规格函数（naming.js 派生、不猜测、同一谓词 `:105`）。按判定分支 D 与待依赖 (b)，(b)不成立→不得写待依赖，维持「未实现」并做跨批登记（B06 落盘消费／B03 后续里程碑渲染）。
- `m04-plan-report-r5.md:39` 原文实测：「**G-CAND-500 在 M4 收口不勾满**：fill 状态保持「未实现」…渲染验收随 M5 完成后该行才勾满」——**明文属实**。
- 早期施工报告 `:104/:118` 为行号漂移：当前文件 `:104` 是注释、`:118` 是 `resolveArchiveTarget` 内语句，真正定义在 `:112/:128`；`fill` 用的是正确的当前行号（§7(ii)）。

**63（维持已实现，追加 M4 复核证据）** 追加证据与缺席结论一致：
- `review.js:17` `KINDS` 冻结 8 类（work_owner_pending/work_coop/source_link/artist_label/account_ownership/source_conflict/society_tag_conflict/file_repair），**不含跨来源风险提醒类**。
- `reminder-type-negative.test.js:13`（KINDS 枚举 0 命中）、`:20`（全仓 `src/` 静态扫描 `cross_source_suspect` 0 命中，测试面仅负向断言引用）全文读，语义一致。甲（缺席可证）成立，不要求生产链，正确。

## §5 CSV 49 勾逐条核 + 结构完整性

- 28 行对应物理行 64/473–500（id 定位 G-CAND-69/493…520），23 个新勾「已实现」G 行**三列（新工程实现位置／实际证据／状态）齐全**、验收计划列亦非空，状态与 fill 同 seq 一致（全 28 行 `OK`）。
- 反向核：474/478/479/499 对应 G 行（物理行 475/479/480/500）状态均 `未设计/未实现/未验收`——**未勾满** ✓（与 fill 的待依赖/未实现一致）。
- 勾数实算 49（26→49）✓。
- 结构完整性（Python `csv.reader` 引号感知全表）：556 记录全部 **10 列**（`width dist {10:556}`、列数不等 0），**CRLF 556 / bare LF 0**（本轮 ASCII 逗号事故已自修复、CRLF 保留），字节 240976 / SHA 一致。

## §6 归类表 + 派生表 + 四支机检原始末行 + TEST_ONLY 归属

- **归类表**：28 行 `obligation_type`/`status_now` 与 fill 逐行一致（`PASS`），`depends` 与 fill 完全相同（474=[B04]、478=[B08]、499=[B08]），`depends_or_target` 单遍不重复 `PASS`。`carrier`/`carrier_expect` 1:1 由 `r10_check.mjs` 全表校验。
- **派生表**：内存复刻 `tools/export-batch-table.mjs B03`（逐字复用 `esc`/`cell`、表头、表尾 notes）与磁盘 `rule-table.md` **逐字节相等**——computed 453911 B / `97E30F91…0BE9891F` = disk 453911 B / 同 SHA，`BYTE-EQUAL: true`，`DISK-WRITTEN: NO`（未覆盖磁盘）。
- **四支机检原始末行**（本会话自跑，rc 均 0）：
  - `node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`（统计 24/64/108）
  - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
  - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
  - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=531`（判定：ZERO_READER **0** / TEST_ONLY 85 / 通过 446）
  - 附加 `node D:/tmp/r10_check.mjs` → `PASS CLASSIFICATION 196`（`PASS 196 / FAIL 0`）
- **TEST_ONLY 85 逐路径归属**（与 git status 并发噪声对照）：`src/server/platform` 32 = B02 在建；`src/server/attribution` 12 + `src/server/artist-panel` 3 = 15 = M4 已 PASS；`src/server/account-health` 18 + `src/server/identity` 12 + `src/server/library` 8 = 38 = B03 既有。**85 全在 `src/*.js`，无一落在 B03 账目四文件**；ZERO_READER=0，无失败项→按口径不触发阻断。

## §7 §2.11 两处差异的性质判定（不改写）

**(i) `m04-build-report.md` §A:119/§F:194「review-workbench 7 用例」vs 实测 17 个 `test(` → 判「历史报告计数陈旧」，非「账目证据错引」，不阻断。** 依据：build-report 是施工期快照（§F:194 分解 9+7+7+5=28 与 §F:193 `28 passed` 自洽），e2e 文件其后扩增至 17 用例（自跑 Grep 全 17 个 `test(` 行号齐全）。账目侧：seq493 `fill.ev` 引用的是 **4 个具体用例名/行号** `review-workbench.spec.js:47/:87/:320/:174`（逐条实测存在），并把 `28 passed` 明确标为「运行记录＝§F:193 … e2e 本轮不重跑，出处已注明」的**历史运行记录引用**，未把陈旧计数当作本轮证据、未以计数冒充用例。符合派单「若账目 ev 只引用用例名而非计数则不作阻断」口径 → 仅 §9 观察项写明。附带同类：CSV 实际证据多处引 `node --test 370/370（m04-build-report.md §1）`，而 §1 记 349/349、§F 记 350/350；同属「历史计数陈旧」（`370` 为主控后续全量实跑，`(§1)` 是回归方法出处指针），非权威错引，一并列观察项，**不作阻断**。

**(ii) seq479 两落点 `ownership.js:112/:128` vs 早期施工报告 `:104/:118` → 判「早期报告行号漂移」，当前账目正确，不阻断。** 当前文件实测定义在 `:112`/`:128`（`:104` 是注释、`:118` 是函数内语句），`fill.loc` 采用当前正确行号；早期报告系文件演变前的旧锚。已按当前文件核（§4）。

## §8 阻断清单

**无**（0 阻断）。§0 门禁、§1 逐锚、§2 生产链、§3 三条件、§4 479/63、§5 CSV、§6 派生/机检、§7 两差异性质均通过；落在 B03 账目四文件本身的失败项 0。

## §9 观察项（不阻断，供主控记账）

1. 勾选表 **49/536** G 行，B03 远未收口（结论边界见 §10）。
2. 归类表 `fillback-196-classification.csv` 与验收 CSV 未纳入 git（`??`，`git ls-files` 不命中）；`fill.json`/`rule-table.md` 已跟踪但本轮为 `M`，无本轮候选字节的 diff 基线。
3. seq479 的 B06 目标 seq 未编（暂以「接缝登记见 `m04-plan.3e99fd4f.1/2/3.md` 卷 3 §9.1」代替）。
4. `membershipOf`（`societies.js:91`）生产调用方 0，已在 TEST_ONLY 85 内归属 B03 既有（信息项，非失败）。
5. e2e 用例数 7→17 与 §F:194 分解、node --test 349/350/370 计数差异（§7(i)），均历史报告计数陈旧。
6. 执行插曲两处（验收矩阵 ASCII 逗号未加引号破坏 10 列、归类表三处 `carrier_expect` 配对错）整改者已自修复，本轮引号感知全表复核 10 列 0 违例、`r10_check` PASS 196。
7. seq486 `ev` 措辞「原文未含前台展示义务」与原件 G-CAND-507 第 1 段「瀑布流前台不能…展示为已确认正确图源」有字面张力；但该句为**否定型（甲）**义务，履行方式=缺席可证（本批无把争议 P 关联展示为可信来源的前台路径）＋`p_link_state` 生效值 `disputed`（008:8 CHECK），乙链亦成立；不影响「已实现」判定，建议主控核对措辞，不作阻断。
8. seq493 `ev` 的 `28 passed` 运行记录引用已注明「e2e 本轮不重跑」；e2e 本轮未重跑，符合账目层证据只增不改。

## §10 结论边界

本 PASS **只代表账目层**（四文件字节一致、28 行判定可回查、三元组/勾数/归类/派生一致、四支机检末行 PASS、原件抽查一致）。它**不代表**功能、性能或恢复通过；文档一致性不得替代运行证据。勾选表 **49/536** 远未勾满、B03 未收口，19 行后发裁决（SUP-01…15、REQ-D019-1…4）同属收口判据未纳入本轮 28 行。按最高要求五项并列，账目层本轮无违反项，但「功能完整」的全批勾满仍待后续批次与依赖批收口后判定。

---

主控可据上落盘 `artifacts/B03/m04-fillback-first-review.md`。本会话只读，未写仓内任何文件。