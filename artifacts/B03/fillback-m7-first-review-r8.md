# B03 M7 记账收尾 · 一审 r8（核整改 r7 的 61 行逐段重推 + 整改 r8 的哈希口径）

判据＝项目最高要求五项（派单原文照抄，§八 逐条表态）。本审为只读审核：未改候选四件、`src/`、`tests/`、台账、`ledger/`、`.git/hooks/`、`tools/`。唯一写动作＝D3 按派单允许复跑 `export-batch-table.mjs B03`，写回 `rule-table.md` 后 PRE==POST 字节一致、未产生 diff（见 §五 D3）。未用 `git grep` 核未跟踪文件；未处理 7 个超限文件拆分；未把「一审 r7 PASS」「作者台账自证」「主控已自核」当免验。A/B/C/E 均回 `02_现行规则原件_已修正/` 原件与 `src/` 实码独立复证，不凭台账判过。

## 一、候选核对（字节 + SHA-256 + 自哈希 A 口径独立复算）

四件逐件 `readFileSync` + `sha256`，与派单表逐一比对：

| 文件 | 实测字节 | 派单字节 | 实测 SHA-256 | 派单 SHA-256 | 判定 |
|---|---:|---:|---|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 298331 | 298331 | `c6a211ed…5a7c453a5f347` | 同 | OK |
| `artifacts/B03/fill.json` | 345927 | 345927 | `7bf7b580…462da25983` | 同 | OK |
| `artifacts/B03/rule-table.md` | 515010 | 515010 | `bcb69de5…6599e6a49319` | 同 | OK |
| `artifacts/B03/fillback-m7-report.md` | 53320 | 53320 | `d40ec7f8…6f79519611006f79a16` | 同 | OK |

（四件全哈希见 §五 D3/D6，均为全值比对，非前缀。）

**报告行结构（独立读）：** 按 `\n` 切分得 293 行；L288 `rule-table.md` 哈希行、L289 空行、L290 口径说明行、L291 空行、L292 本文件自哈希行、L293 末尾空行。

**A 口径独立复算（L290 文本逐字）：** 「取本文件删除末尾空行与末行哈希值行之后的全部内容，以 `\n` 连接，末尾补一个 `\n`，对得到的字节串求 sha256 与字节数」。据此：去 L293 尾部空行 → 去 L292 哈希值行 → **保留 L291 内部空行** → `join('\n')` → 末尾补 1 个 `\n`：

- **A 口径（补 `\n`）：53141 B / `b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8`**
- B 口径（不补 `\n`，对照）：53140 B / `82663fbde54759e84bfaddccb106b2406190248cca2989d30eaa97663dac988f`（＝上一轮 r7 的旧值）

L290 文本写「…末尾补一个 \n…」，L292 填 `53141` / `b6bec369…`：`d40ec7f8…` 候选全文自哈希目标 53141 / b6bec369 与文本口径、数值三者一致。上一轮「文本说 A、给 B 值」的 1 字节口径错位已闭环。**结论：r8 哈希口径修正成立。**

**D6 反代（证明 r7→r8 只动 L292）：** 把 L292 整行换回 r7 行（`82663fb…` · `53140` B · `r7 重算`），其余字节不动 → 53320 B / `d1c46a35998b00d25f6e353d12be6f164ad23cc918659c602a1e6af643b0dc28`，与 r7 全文哈希逐字相等（见 §五 D6）。

## 二、A 五项：核 r7 五条改判（26 / 146 / 163 / 492 / 493）

五条均 `已实现 → 未实现`。逐项结论（五项对五条同时成立）：

**① 三账状态与 `depends`** — D1 实跑：121 主 G 行 fill↔CSV↔rule-table 状态 `MISMATCH = 0`（无后缀剥离，逐行原值比对）；5 行三账均 `未实现`，`depends` 均空（5 行原为「已实现」无 depends，r7 改判未加 depends，未误记「待依赖」）。D1 分布 `{"待依赖":21,"未实现":44,"已实现":56}` 与 `fill196={"待依赖":36,"未实现":74,"已实现":86}`、`depends非空=36 且全为待依赖` 与派单期望一致。✓

**② loc/ev 写明「缺哪一段 + 源码断点 + 原件行号」** — 逐条回原件与实码复证：

| seq | 缺段（原文分句） | 源码断点（我独立实读，非抄台账） | 原件行号 |
|---|---|---|---|
| 26 G31 | ③改名记录及名称历史状态／④确认的改名时间线 | `names.js:34-39` `renameArtist` 事务内只调 `repo.setCurrentName`；`repository.js:111-118` 仅翻转 `artist_name.kind` current/former 两行；`001_identity.sql` 只有 `artist/artist_name/account/binding_candidate/society/…`，**无名称历史表**；全 src `repo.addEvent` 调用点枚举（binding.js 14 处绑定生命周期 + names.js:72/:82 别名证伪/恢复）**无任何 rename/name_changed 事件** | `G_CURRENT_EFFECTIVE_CLEAN.json:204`（index=26，四分句；原文「悬停仅显示已知其他名称，不断言悬停展示每次改名的时间/证据」只豁免②时间面） |
| 146 G153 | ②探活运行／核实恢复成功后「自动重新显示、无额外提示」 | `account-health/routes.js:12` `createProbeRunner` 构造，`:13` 仅进 services 返回；全 src 无 `runProbe`/`deliverResult` 生产调用（我复证计数：runProbe src 命中仅 probe-runner.js 定义与 human-actions.js 注释，tests=33；deliverResult 同型 tests=20）；`recordTrusted404`（faults.js:24）唯一生产调用在 `probe-runner.js:51`，而 probe-runner 自身无生产上游 | `:970-973`（四段，index=146；EV 标 :972） |
| 163 G170 | ②「此账号以后再次出现新的、与其身份可靠绑定…404 故障时，仍须通过原 F13 路径重新进入处理区」 | 同上断点；人工 `POST /api/accounts/:id/action`（routes.js:39 → `commitAction`）只 `resolveIssue` 当次共享待办、不产生新故障记录；`verify-readers` 实跑 `createProbeRunner.runProbe src=0`、`deliverResult src=0` | `:1076`（index=163，DIRECT_LATER_OVERRIDE） |
| 492 G513 | ②③ 的**备注写入半边**（原文 :4462「每次实际写入都需提供明确可发现的撤销路径」「撤销操作同样纳入审核日志」） | 备注保存链 `routes.js:36 → review.js:459-465 editNote → repository.js:162-164 setItemNote` 直接 `UPDATE review_item SET note`；全 src `setItemNote` 仅 3 处：`:142`（other_note，带 decision）、`:384`（undoDecision 恢复）、`:462`（editNote 直写，无 before/审计/撤销）；`ReviewItem.vue:177-182` `canUndo` 依赖 `latestDecision`，备注保存不产生 decision | `:4460-4464`（index=492，4 段） |
| 493 G514 | ③「结合 G512 的 AI 建议人工确认、G513 的选择即存及**可靠撤销**」 | G513 备注缺段传导；暗色消费与功能清单（e2e :47/:87/:320/:174）只覆盖①②，不代验③ | `:4472-4475`（index=493，4 段） |

**③ 已交付局部如实保留（未整行抹除）** — 逐条 loc 均保留 C 段：26 保留①别名收集（`artist_name` 多行 + `repository.js:111-118`）与②悬停展示（`names.js:88-99 → query.js:32 → ArtistRow.vue:111-115`）；146 保留① 1→2→4→4 间隔序列；163 保留①人工清理链（`human-actions.js:25-34`）；492 保留①选择即存 + ②③**结论侧**（`undoDecision` review.js:341 before 恢复、:345-347 not_undoable、:395 undo 审计行；`review_decision` 表 before/supersedes/status）；493 保留①②④。✓

**④ 同一缺段只在一处细写、其余引用（第 5 项）** — runner 断点的**完整枚举与 §6.1(b) 推理**单处细写在 `seq 166` EV（「recordTrusted404 唯一调用点在 probe-runner.js:51…全 src grep 仅定义与内部调用；routes.js:79 是只读 faultsForAccount…§6.1(b) 不成立」）；146/163 只给短句 + 显式锚（「与 seq 166 为同一断点」「细节单处表示见 166/146，本行不重复展开」）。备注缺段**完整链**单处细写在 `seq 492`，493 引用（「细节单处表示见 seq 492」）。**观察（非阻断，见 §七 观察-1）**：146/163 短句仍复述了 `createProbeRunner`/`recordTrusted404` 两个符号，但完整调用点枚举与推理未重复，且与项目既有 476/477 同型惯例一致；判满足。

**⑤ 方向按 §6.1（判定分支 D）** — 5 条缺段均为（乙）正向行为义务且本批无生产调用链、`BATCH_PLAN §6.1(c)` 不成立（无他批登记承载运行时，`seq 166` 已于 2026-11-10 撤销「待依赖 @B04/@B08」）→ 必须为 `未实现` 而非 `待依赖`，且不得记「已实现」。方向正确，与二审 r4 `M7S4-E01/E02/E03` 三条点名一一对应。✓

## 三、B：61 行逐段重推台账核（含 8 行详查 + 模板句清零）

**结构核（r7 §二，`fillback-m7-remediation-r7.md:41-101`）：** 数据行 61、唯一 seq 61、0 缺 0 多；＝当前 56 已实现 + 5 改判，5 改判行（26/146/163/492/493）全在表内且标「未实现（改判）」；61/61 行带 `①…→满足点/判定` 分句与 C/P/N 判定，非整行一句。

**模板句清零：** 整行「一句结论」逐行扫：48 行仅「已实现」类短结论 + 13 行具体变体（如「否定+保留两段均有着落，已实现」「五段均有着落，已实现」「已实现（repair-flow.test.js 真 API 集成实跑）」）；**无**「已核」「0 命中」「机械扫描无偏差」作为整行结论。「0 命中 / grep / 保留型不改动」只出现在**①段满足点内**（甲段缺席证明），符合 §6.1 甲段判据，不是拿注释型证据冒充覆盖证明。→ **0 模板句**。

**8 行详查（排除 26/146/163/492/493），逐行回 `02` 原件切义务段、查满足点是否真生产调用链：**

| seq | 原件义务段 | 满足点核验（我独立实读） | 生产调用链？ |
|---|---|---|---|
| 11 G15 | 单句否定：不新增画师/作品私人备注业务能力 | `001_identity.sql:2` `artist` 字段清单无备注列；`schema-negative.test.js:43` 断言 `artist`/`work_attribution` 无 NOTE_FIELD 列 | 甲段缺席可证（schema 静态断言，非测试直驱域函数冒充生产链）✓ |
| 63 G69 | 否定（不新增跨来源风险提醒）+ 保留（相似簇/源记录/多版本规则不改动） | identity 七端点 + `review.js:17` KINDS 恰八类 0 命中；`reminder-type-negative.test.js:13/:20` 静态扫描；EV 明写「把相似簇展示列为他批必须提供的完整行为属给不存在的正向功能加依赖，违反第 4 项」 | 甲段；未把保留型当正向链 ✓ |
| 147 G154 | 单段：1→2→4→4 间隔按 30/60/120 天固定换算 | `probe-plan.js:18` `stageIntervalMs` ← `initialPlan:40` ← `decideAction human-actions.js:16` ← `commitAction:39` ← `routes.js:39`；我复证 src 计数：`commitAction src=3`、`decideAction src=2`、`initialPlan src=4`、`stageIntervalMs src=7`、`createAccountHealthRoutes src=3`（含 `main.js:2` 装配） | **真生产链**（POST /api/accounts/:id/action）✓；EV 注明「只记录需求，不实施调度器」为写作注记 |
| 189 G197 | ①原词非生效草稿保留 ②返回/清零恢复并应用 ③重启清空 | `store.js:40-49` `setPanelMode`（`panelDraft`/`panelSearch` 互换，我实读）＋ `leaveException:491-496 applySearch`；③「无持久化 grep 0 命中」仅用于甲段 | 乙段生产链 + 甲段缺席，未把「grep 0 命中」当乙段覆盖 ✓ |
| 472 G493 | 三段：独立身份建档（有证据才建）/ 单项线索不自动认定 / 不预先决定历史展示 | `main.js` `createAttributionRoutes({review,ai,societies})` → `routes.js:84 POST /api/societies` → `societies.js:27 createSociety`（`:10 requireEvidence` 证据门、`:37 pending_evidence`）；`007_society_columns.sql` society/society_relation.evidence 列；`societies.js:59` createRelation 亦 requireEvidence。③段原文「不预先决定…历史展示」无写入义务，未虚构 | 真生产链 + 证据载体（表+列+写路径）✓ |
| 485 G506 | ①备注非空、归待核不结案 ②不隐式转屏蔽/批准 ③依 G513 即存且**可撤销追溯** | `review.js:137-149 `other_note`：`:140 invalid_note 400`、`:141 before={note:item.note,taskId:null}`、`:142 setItemNote`、`:143 createTask`、`:145-147 addDecision({before,supersedes})`；`undoDecision review.js:384` 以 `decision.before.note` 恢复；`createTask` 唯一生产调用 `review.js:143` | 真生产链；③ 备注写入**确可撤销/审计**（与 `editNote:462` 直写是两条不同链）✓ |
| 491 G512 | 四段：AI 只分析不自动写入 / 人工批准后才执行 / 不覆盖手动结论 / 任务·建议·证据·确认者·结果可审计链 | `ai-proposals.js:20 submit`（建议持久化、归属/绑定零写入）＋ `routes.js:65 decide` → `applyDecision`；`dependency-direction.test.js:65` 静态断言写入路径 0 命中；008 迁移 `ai_proposal` 表 + `review_decision` + `ai_gate evidence` | 真生产链 + 审计载体 ✓ |
| 497 G518 | 四段：批准前生成清单且 0 文件操作 / 批准绑定所见摘要 / 执行只信批准记录+SHA256+回滚 / 回执登记 | `buildRepairPlan repair.js:24`、`review.js:320 plan_mismatch 409`、`applyRepairPlan :55`（:66 目标保护 / :68 SHA256 / :91 回滚）、`library/routes.js:76` 只信 `repairApproval.read`、`:77 recordExecution` 关联 decisionId；`repair-flow.test.js:88`（批准前 0 文件操作）、`:102`（回滚）为真 API 集成 | 真生产链，非 fixture/page.route 打桩 ✓ |

**结论：** 8 行均逐义务段核、满足点为生产调用链或甲段缺席证明；未发现「grep 0 命中 / 保留型不改动」被当作本应存在代码面的覆盖证明（该用法仅落于甲段否定/保留义务）。台账 61 行重推可信。

## 四、C：独立复扫三类（不只读台账）

**人口（独立构造，非抄 r7 §三）：** `ledger/BATCH_PLAN.json` B03 assignments ∩ `ledger/rules.jsonl` `file=G_CURRENT_EFFECTIVE_CLEAN.json` = 121 主 G 行；∩ `fill.status=已实现` = **56 行**（11,12,45,56,58,63,66,67,119,126,127,129,143,147,154,161,162,170,174—183,185,187,189,192,193,196,472,475,480,481,482,483,485,487,488,489,490,491,494—498,506,508,509,510,512）。原文取 `rules.jsonl.text`（`verify-batch-table` T4「原文逐字」已 PASS），非 G-CAND id 反查。

**C1 `/历史|时间线|记录|审计|可追溯|留存/` → 25 行：** 11,58,63,119,127,147,196,472,475,480,481,482,487,489,490,491,494,495,496,497,498,506,509,510,512
- **真写入载体（表+列+写路径）逐行核过：** 472（society/society_relation.evidence + `requireEvidence`）、481/482/487（`review_item.evidence` append-only + `review_decision.before/supersedes` + `008 yid` 快照）、489（`identity_event` ← `binding.js:146 addEvent('binding_confirmed')`，我实读）、490/491（`ai_proposal` 表 + decision + `ai_gate evidence`）、494/495/496/497/498（decision 行 + evidence append-only + `library_repair`/`recordExecution` 回执 + `repairApproval`）、58（冲突由绑定状态实时推导，无独立历史表需求）。
- **原文含关键词但为否定/保留/元指令/显示值义务、无新增写入义务：** 11（「已有审核记录」·不新增）、63（「源记录」·保留不改动）、119（「历史证据」·500px 显示值）、127（「历史实现某值」·元指令）、147（「只记录需求」·写作注记）、196（「审核历史」·甲段到期不改）、475（「作品记录」·读面）、480（「历史原始资料」·不删除·甲）、506（「历史专项动效」·形容词）、509（「真实画师记录」·读面）、510（「历史数量口径」·形容词）、512（展示位置）。
- **命中改判：** seq 26（已不在 56 人口；r7 改判未实现）——我复证 `001_identity.sql` 无名称历史表、`names.js` 改名路径不写 `identity_event`、`_name_history` 语义在 src 0 实现命中。
- → **与台账一致，0 偏差。**

**C2 `/探活|runner|后台|自动显现|自动重新|重新显示|定时器|轮询|自动触发|调度/` → 10 行：** 126,147,154,161,196,480,490,491,506,509
- **真生产上游：** 147/154/161（`POST /api/accounts/:id/action` → `commitAction` → `decideAction` → `initialPlan` → `stageIntervalMs`；我独立复证 `createAccountHealthRoutes` 在 `main.js` 装配、src 计数非 0）；196（`watch exceptionOrder:305-313` 归零 → `leaveException`，组件自身交付面 + `review-changed` SSE → `fetchOpenItems` 重取链）。
- **否定/交叉引用/元差异段（无运行依赖）：** 126（打开/编辑不触发自动查新·甲）、480（「后台/审计层语义」·范围限定）、490/491（「AI 任务调度」·「现有实现差距」元段）、506（「G521 后台更新」·交叉引用）、509（「后台加载中」·加载态区分）。
- **命中改判：** seq 146/163（已不在 56 人口；r7 改判未实现）——`createProbeRunner` 仅 `routes.js:12` 构造、`:13` 进 services 返回，全 src 无 `runProbe`/`deliverResult` 生产调用；`recordTrusted404` 唯一生产调用 `probe-runner.js:51` 而 runner 自身无生产上游；`verify-readers` 实跑 `src=0`（runProbe tests=27/33、deliverResult tests=18/20、recordTrusted404 tests=24）。
- **特别复核 seq 170（未命中 C2 字面词，避免漏改判）：** G178 ②「账号日后真正出现符合已有流程的新故障待办，仍可以按 G170/G151 重新进入人工处理」是**条件式放行**（`human-actions.js:25` `already_normal` 守卫 `!hasOpenFault`），非「生产新故障入口」义务；新故障入口缺段已按互斥口径归 146/163/166 单处表示，170 不重复 → 已实现成立，**非漏改判**。
- → **与台账一致，0 偏差。**

**C3 写端点（备注/结论/状态/绑定/关系）+ `/撤销|审计|写入|保存|留痕|日志|before|快照/` → 23 行：** 58,66,147,154,162,192,475,480,482,483,485,487,489,490,491,495,496,497,498,506,508,509,510
- **结论/绑定/关系写入满足原文撤销/审计段：** 482/483/485/487/489/490/491/495/496/497/498 —— 均经 `review_decision(before,supersedes,status)` + `undoDecision`（我实读 `review.js:341-395`、`:384 before.note` 恢复、`binding.js:146 identity_event`、`008_attribution_columns.sql:16-23`）。特别核 seq 485：G506 ③「依 G513 立即保存且可撤销追溯」由 `other_note` 的 `before` 快照 + decision + `undoDecision` 满足，与 `editNote` 直写是不同链。
- **只读/甲段、无写端点或原文无撤销/审计义务段：** 58（冲突只读）、66（无副作用 GET）、147/154/162（计划值经人工端点保存，原文边界为「自述待 Grill」，非本批缺段）、192（归零 UI watch 只读）、475（查看入口）、480（展示）、506/508/509/510（UI 显示/计数，原文 GRILL_ONLY 与「不改写状态」甲段）。
- **唯一不满足：** `editNote → setItemNote` 直写（无 before/审计/撤销）→ 归 seq 492/493（已改判未实现）。我复证全 src `setItemNote` 仅 3 处（`:142` other_note 带决策、`:384` undo 恢复、`:462` editNote 直写），无第二条漏网写入链。
- → **与台账一致，0 偏差。**

**与 r7 §三 清单的口径差异（逐行列出，非「台账不一致」）：** r7 §三 用**语义归类**（C1 列 58/119/175—183/154/481/482/483/487/488/489/490/491/494—498/472，含 175—183 显示色值行与 483/488），我用**字面关键词**扫 56 已实现，差集行为 11/63/127/147/196/475/480/506/509/510/512 等；这些行已逐行裁定为否定/保留/元/显示义务，无真实写入载体/生产上游/撤销面缺口，状态「已实现」成立。差异属归类口径不同，**不构成实质不一致**（见 §七 观察-2）。

## 五、D1—D6 结论（贴原始末行）

**D1 三账逐行一致（独立解析：标准 CSV 引号字段 + `\|` 哨兵）：**
```
mainG=121  dist={"待依赖":21,"未实现":44,"已实现":56}
三账状态 MISMATCH = 0
fill196 dist={"待依赖":36,"未实现":74,"已实现":86}  depends非空=36 (非待依赖=0)
```
121 行逐行原值比对，无后缀剥离。✓

**D2 非 B03 行零改动：**
```
5 改判行 file 均= G_CURRENT_EFFECTIVE_CLEAN.json
5 改判行 batch 均= B03
  CSV L27 id=G-CAND-31 状态=未实现
  CSV L147 id=G-CAND-153 状态=未实现
  CSV L164 id=G-CAND-170 状态=未实现
  CSV L493 id=G-CAND-513 状态=未实现
  CSV L494 id=G-CAND-514 状态=未实现
非B03 主G 行数=415（其中 intake 占位→已被早批回填 22 行，属 B02/SUP/REQ 既有交付，非 r7/r8 改动）
非B03 G-CAND 行数= 415   SUP/REQ 行数= 19
非B03 G-CAND 状态(归一)= {"未设计/未实现/未验收":393,"未实现":17,"已实现":3,"待依赖 @B04":2}
```
B02 22 行（3 已实现/2 待依赖/17 未实现）与二审 r4 记录一致；B04—B11 393 占位行与 intake 逐字段 0 差异；SUP/REQ 19 行（SUP-06 实产、SUP-11/13 未实现、REQ-D019-2/3 已验收、其余占位）如旧。r7 §五 所列 CSV/fill/rule-table 三件哈希与当前候选逐一相等 → r7→r8 三件零改动。✓

**D3 导出器单一生成路径（按派单允许复跑，只读校验）：**
```
B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
PRE =bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319
POST=bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319
IDENTICAL=true
```
复跑写回后字节一致，未产生 diff。✓

**D4 守恒：**
```
git status --short -- src/ tests/ | wc -l   → 96
latest mtime                              → 2026-11-10 05:59 src/web/main.js   （≤ 06:00 ✓）
>20000 B = 7 ： 28471 src/server/attribution/review.js
              28223 tests/integration/attribution/decisions.test.js
              26590 src/web/artist-panel/ArtistPanel.vue
              25027 tests/unit/platform/port-pool.test.js
              24699 tests/e2e/review-workbench.spec.js
              21050 src/web/review/ReviewItem.vue
              20060 tests/integration/platform/refresh.test.js
```
7 文件与登记名单逐字节一致，未新增、未触碰钩子/阈值。✓

**D5 回归（四支校验器末行 + `node --test`）：**
```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
统计：待依赖 36 / 未实现 74 / 已实现 86
PASS BATCH-TABLE B03
PASS ZERO-READER keys=542
ℹ tests 641
ℹ pass 640
ℹ fail 0
ℹ skipped 1
```
诚实说明（不写「无条件全绿」）：本审共 4 次全量 `node --test`，**第 1 次** `tests 641 / pass 639 / fail 1`（`row13-cross-source.test.js` §11 行 13「方向面 Y 先 P 后」，`posts_failed:connection` @ `src/server/platform/works/backfill.js:92`），单文件重跑 3/3；**第 2/3/4 次全量均 641/640/0/1**，终跑原始末行如上。该用例属 M3 期既有产物，r7/r8 零代码改动，为并发/端口偶发抖动；基线 2/3 与终跑均绿，不据 1 次偶发判 FAIL，也不掩盖（见 §七 观察-3）。`verify-batch-table B03` 统计与派单期望（待依赖 36 / 未实现 74 / 已实现 86）一致。✓

**D6 r8 作用域（仅主报告末行与引文变动）：**
```
53141: 1 hit(s)
b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8: 1 hit(s)
53140: 0 hit(s)
82663fb: 0 hit(s)
r8 重算: 1 hit(s)
r7 重算: 0 hit(s)
== D6 反代 r7 全文 ==
  bytes= 53320 sha= d1c46a35998b00d25f6e353d12be6f164ad23cc918659c602a1e6af643b0dc28
  匹配: true
```
L292 等长替换（53320 → 53320），`r7 重算`→`r8 重算`，正文其余字节不动；CSV/fill/rule-table 三件 r7→r8 零改动。✓

## 六、E：抽样回原件 ≥6 行（排除 26/146/163/492/493/505/120/121/122）

取 7 行，逐行回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 切义务段，核实现/证据：

| seq | 原件义务段（02 逐字要点） | 台账判定 | 我回原件 + 实码复核 |
|---|---|---|---|
| 11 G15 | 单句：不新增独立于已有来源标签、已有审核记录的画师/作品私人备注业务能力 | ①/ C 否定型缺席可证 | `001_identity.sql:2` artist 字段清单无备注列；`schema-negative.test.js:43` 断言 artist/work_attribution 无 NOTE_FIELD 列 → 甲段成立，无旁路写入 ✓ |
| 63 G69 | 不新增跨来源独立只读风险提醒；保留现有相似簇、源记录与多版本差异处理规则 | ①/ ② / C | 七端点 + KINDS 八类 0 命中；`reminder-type-negative.test.js:13/:20`；保留段未改动（`removal.js` 未动，B05/B06 登记不冒充本批交付）→ 否定+保留两段均有着落 ✓ |
| 170 G178 | ①已正常且无新待办不得重复提交正常、不刷新 24h 冷却；②日后真正出现符合已有流程的新故障待办仍可重新进入人工处理、允许重新裁决 | ①/ ② / C | `human-actions.js:25` `already_normal` noop（`!hasOpenFault`）＋冷却字段不更新；② 是条件式放行（有新 open fault 时 `!hasOpenFault` 为假，可重新裁决），非「生产新故障入口」义务；该入口缺段按互斥口径归 146/163/166 单处表示，本行不重复 → 已实现成立，非漏改判 ✓ |
| 189 G197 | ①原词作非生效草稿保留、不与异常筛选叠加 ②返回/清零恢复并应用（D002） ③重启清空（D003） | ①②③ / C | `store.js:40-49` `setPanelMode`（`panelDraft`↔`panelSearch` 互换，我实读）＋ `leaveException:491-496 applySearch`；③「无持久化 grep 0 命中」仅用于甲段，未当乙段覆盖 ✓ |
| 485 G506 | ①备注非空、归待核不结案 ②不隐式转屏蔽/批准 ③选项变化依 G513 即存且可撤销追溯、交 AI 依 G511/G512 未经批准不得执行 | ①②③ / C | `review.js:137-149` `other_note`：`:140 invalid_note`、`:141 before={note,…}`、`:142 setItemNote`、`:143 createTask`（唯一生产调用 `:143`）、`:145-147 addDecision(before,supersedes)`；`undoDecision:384` 以 `before.note` 恢复 → ③ 确可撤销/审计 ✓ |
| 506 G527 | ①下滑收起/上滑显露 ②输入中不收起不吞字符 ③只处理本列表滚动 ④不重置搜索/排序/勾选/滑块 ⑤150ms Ease-out | ①—⑤ / C | `PanelHeader.vue:94-96 protectedFocus`＋`:100-103 composing 守卫`＋`ArtistPanel.vue:566-580 onScroll` 方向判定＋`tokens.json:29 motionMs:150`；③ 事件源仅 `$refs.scroller`、④ 只改 `headerHidden`（甲段）✓ |
| 512 G533 | ①社团标签在名称左侧、个人不加标签 ②标签不被省略裁切、同主行 ③不增成员/归属/第二身份 ④未确认不按名字强加 | ①—④ / C | `ArtistRow.vue:27` `<span v-if="isSociety" class="artist-row__society">社团</span>` 位于 `:38` 名称按钮之前（我实读）＋`:189-195` 独立 span `nowrap`；`v-if="isArtist"` 个人无标签；`type` 由读面 societies 给出 ✓ |

7 行均回 02 原件切段、无漏段、证据为生产链或甲段缺席证明；未用「已核/0 命中」作整行结论。

## 七、问题清单

**阻断问题：0（无 M7R8-E 编号）。** 五项最高要求、A/B/C/D/E 全部成立，候选字节/哈希/自哈希 A 口径闭环。

非阻断观察（逐项列 `文件:行号` + 三列，不写成通过、也不隐瞒）：

| 编号 | 文件:行号 | 现象 | 判据 | 裁定 |
|---|---|---|---|---|
| 观察-1 | `artifacts/B03/fill.json` seq 146/163 `loc`；`fillback-m7-remediation-r7.md:26` | 146/163 短句仍复述 `createProbeRunner`/`recordTrusted404` 两符号 | 第 5 项「同一事实不得在多处重复表示」；完整枚举与 §6.1(b) 推理单处细写在 seq 166 EV，且两行显式锚「与 seq 166 为同一断点」 | 非阻断：短句为各自行缺段识别所需（A② 要求每行写明断点），与 476/477 既有惯例一致，不构成第二处「细写」 |
| 观察-2 | `fillback-m7-remediation-r7.md:105-115`（§三） | §三 三类清单为语义归类（含 175—183 显示色值行、483/488），与本审 56 行字面关键词命中集（25/10/23）有差集 | C 要求独立复扫，「与台账不一致即 FAIL」 | 非阻断：差集行（11/63/127/147/196/475/480/506/509/510/512 等）已逐行裁定为否定/保留/元/显示义务，无载体/上游/撤销面缺口，状态成立；属归类口径不同，非实质不一致 |
| 观察-3 | `tests/` `row13-cross-source.test.js` §11 行 13；`src/server/platform/works/backfill.js:92` | 全量 `node --test` 4 次中第 1 次 `fail 1`（`posts_failed:connection`），单文件重跑 3/3、第 2/3/4 次全量及终跑均 641/640/0/1 | D5 回归判据；r7/r8 零代码改动 | 非阻断：M3 期既有用例并发/端口偶发抖动，与本次候选无关；建议建主干后首轮统一处理（与 AGENTS §7.1 已挂账的「报告 L29 预置单 §2 P1—P4 应为 §1」同批挂账） |
| 观察-4 | `fillback-m7-remediation-r7.md:84`（§二 seq 485 行） | 台账写「备注文本撤销缺段归 seq 492 单处表示」，措辞易被误读为本行缺段 | C3 写端点核原文撤销/审计段 | 非阻断：实读 `review.js:137-149` 表明 `other_note` 备注写入带 `before`+decision+`undoDecision:384` 恢复，缺段仅指 `editNote:462` 另一条写入链（seq 492）；本行判 C 成立 |

## 八、五项自证（逐条表态）

1. **功能完整**：本批规则逐条落地且可验证、不丢 seq 覆盖；原始 grill 勾选表工作副本逐行勾满，后发 SUP/REQ 同为收口判据。表态：本审核 121 主 G 行三账 0 差异、61 行重推无模板句、5 改判均「缺哪一段+源码断点+原件行号」且已交付局部如实保留；A/B/C/E 回 02 原件与实码独立复证，未发现漏改判（特别复核 170/485/472 三处易漏点）。本审为**一审 PASS**，不构成 B03 批次收口（G 行仍 56/21/44，SUP-11/13 未实现如旧），不得被引作收口依据。✓
2. **模块化**：依赖单向、职责分层、领域可脱离 UI 测试；单文件 ≤20 KB。表态：零代码改动；D4 守恒 96 行、mtime ≤ 06:00、超限 7 文件与登记名单一致且未新增；未触碰 `pre-commit`/`LIMIT`/`--no-verify`。✓
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现。表态：5 改判落回既有三账职责，未新建旁路/覆写/兼容层/后置迁移；缺段细节单处表示（166/492）其余引用；`setItemNote` 3 处调用各司其职，未造第二写入链。✓
4. **禁止给不存在的东西加判定、校验**：表态：生产上游判据一律以路由 handler/装配点/`verify-readers` src 调用计数为准（`createAccountHealthRoutes` 在 main.js 装配、`createProbeRunner` src=0），未把测试直驱 runner、fixture 注入、`page.route` 打桩、schema 静态断言当生产链；保留型/否定型义务按甲段缺席可证，未给不存在的正向功能加依赖（seq 63/170 已复核）。✓
5. **必须留下良好的修改空间**：表态：r8 仅 L292 等长替换，r7 仅 5 条 fill + 5 行 CSV 三列 + 导出器重生成 + 两份报告；同一缺段（runner 入口、备注撤销）各只在一处写完整细节，其余行引用（观察-1 已如实登记）。✓

## 九、FINAL

FINAL: PASS/0
