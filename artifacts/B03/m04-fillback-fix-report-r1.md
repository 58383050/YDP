# B03 M4 回填整改 r1 报告（处置二审 2 项阻断）

判据 = 项目最高要求五项（照派单原文）。本轮只改四个账目载体 + 新建本报告，零 `src/`/`tests/`/`ledger/` 改动。

## §0 改动前/改动后载体哈希与字节数

改前值取自二审报告 §0（其审核结束时复算与送审值一致）；改前哈希另在本轮开工时独立复跑核对一致。

| 文件 | 改前 SHA256 | 改前字节 | 改后 SHA256 | 改后字节 |
|---|---|---:|---|---:|
| `artifacts/B03/fill.json` | `5a80c6f1fbdc9b5b6d04a87882920339a14b2e59b3dfc201be4703d255a8abad` | 284312 | `21656d8930db176c7be62467093e6ab9f63fa1d350f6c40aee23185a338c98e1` | 289463 |
| `artifacts/B03/fillback-196-classification.csv` | `ae20c004f208dad385cd89d725e87053cf916609538609f8eeabadd1fc099aad` | 95812 | `da78385daeafe547acf44fda4f0b2c86eea924b5889bbf878f4e1b8b514cde39` | 97161 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `c4f8c255eb8ee4af64b281916fa16563bb4ccac4e2283e3a3eae38eeacb3ad68` | 240976 | `94a92e1f871c9281a4e523d2f48c00bf945f12f74e5cb4920f27db9ae64319f4` | 242155 |
| `artifacts/B03/rule-table.md` | `97e30f91fe0be58ec3f42bd9abe9e6dadc47f8bee1251d3e827a3d260be9891f` | 453911 | `d7f26ab22e6a641c18c31038818e9b1ec716d084f5855dbafbf8265e42346a89` | 459046 |

本表末次回填时点（2026-11-09，r1 二次收尾后终值）；此前一轮中间态值（fill `55a01bd2…`/288986、rule-table `e8ec4cdc…`/458573、矩阵 `81cf6c1f…`/242035）已作废，不另留。

- fill.json 状态计数：改前 已实现64／待依赖24／未实现108 → **改后 已实现61／待依赖24／未实现111**（196 行，仅 473/484/486 三行由已实现改未实现；493 状态不变）。
- 矩阵勾数：改前 49（47 G-CAND + 2 REQ-D019）→ **改后 46（44 G-CAND + 2 REQ-D019）**（撤 G-CAND-494/505/507 三勾）。
- 改写方式：fill.json 经「parse → 改 4 行字段 → `JSON.stringify(f,null,2)+'\n'`」往返；改前先验证该往返对原文件**字节级恒等**（输出 `roundtrip identical: true`），保证未触碰任何未改行。三条改判行均无 `depends` 键（`'depends' in rows[seq]` = false），「删除 depends」为无操作，如实记录。

## §1 三条改判逐条（B-1）

### §1.1 seq 473（G-CAND-494）

- 原文分段：第 1 段归入主作者作品视图＋参与关联入口（乙）；第 2 段不可核实/冲突严格待核（乙反例）；第 3 段单一可信作品身份、抓取下载分离（范围限定）。
- 已交付（保留在 loc）：`src/server/main.js 的 createAttributionRoutes({ review, ai, societies }) 装配` → 端点 #2/#4（`src/server/attribution/routes.js:30/:43`）→ `review.js:185` → `ownership.js:11 applyOwnerDecision` 唯一写入口 → `repository.js` upsert `main_artist_id`（008 迁移 `:6`）＋`work_participant`；证据 `review_item.evidence` append-only（008 `:13`）。
- 缺口证据（本轮复跑）：
  ```
  grep -rn listAttributionsByMainArtist src/ → 仅 src/server/attribution/repository.js:72（定义），生产消费方 0
  grep -rn listParticipantWorks src/          → repository.js:89（定义）＋ ownership.js:129（同域内部调用），无视图消费链
  ```
- 结论句（已写入 ev）：整条不成立，撤销已实现，判未实现；作品视图渲染归本批 M5（`m04-plan.3e99fd4f.3.md:17` 的 479 行归属列 `B03/M5`；本条 plan 行为第 12 行，归属列 `B04；B03`——r1 二次收尾按一审 O-2 补记，避免误读 plan:17 为本行），完整功能承载方为本批自身，不得判待依赖（指向自身批次不成立）。
- 测试引用保留：`decisions.test.js:18`、`ownership.test.js:149`，ev 中注明只证仓储写入与反例。

### §1.2 seq 484（G-CAND-505）

- 原文分段：第 1 段证据充分人工核验后绑定（允许型，已交付）；第 2 段不能单凭具体PID/作者UID自动升级（否定型，缺席可证）；第 3 段旧自动继承必须加证据门控（乙型，未交付）。
- 已交付（保留在 loc）：端点 #4 → `review.js:267-283`（`:271` missing_artist、`:272-274` missing_account 不写绑定）→ `:279 writeBinding` 唯一写路径 origin=manual。
- 缺口证据（本轮复跑）：`grep -rn effectiveOwnership src/` → 仅 `src/server/attribution/ownership.js:72`（定义），生产调用方 0；`ownership.test.js:128` 为测试直接调用。
- 甲/乙落点（已写入 ev）：甲类（第 2 段）不要求生产调用链、缺席可证成立；乙类（第 3 段）必须有生产调用链、`effectiveOwnership` 读时派生规格在册、消费方 0 → 不成立。整条不成立，撤销已实现，判未实现。
- 测试引用保留：`decisions.test.js:99`、`ownership.test.js:128`、`source-preference.test.js:98`，ev 注明不构成继承读面消费证据。

### §1.3 seq 486（G-CAND-507）

- 原文分段：第 1 段前台不展示＋纠正后恢复展示（乙）；第 2 段保留原 Y 与审计证据（已交付）；第 3 段争议不解释为社团归属（缺席可证＋`archiveSocietyId` 唯一写入受 496 控制，已交付）。
- 已交付（保留在 loc）：端点 #4 → `review.js:249-261`（`:253` dispute 置 disputed、`:260` restore 恢复 linked 受 495 闸门）→ 008 迁移 `:8` CHECK 三值；yid 列＋evidence append-only。
- 缺口证据（本轮复跑）：`grep -rn p_link_state src/` 命中均在写库/状态链（repository.js:33/:56/:60、review.js:230 等），无前台读取消费。
- 错误裁量删除（r1 收尾更正为转述式留痕）：ev 原句把前台展示义务判为「原文之外的下游选择」并称原文本无该义务——该错误结论与原件 index=486 第 1 段直接冲突，已删除（主控明令，属删除错误判断、非删证据）。账目内不复述该错误结论的字面，改为转述式留痕：「已删除错误裁量（原句把前台展示义务判为原文之外的下游选择——与原件 index=486 第 1 段直接冲突；删除为主控裁定，属删除错误判断、非删证据）」；并如实写明「首段即原文要求的前台不展示义务，本批未交付，前台消费归本批 M5 作品视图渲染」；r1 二次收尾按一审 O-2 把依据改记为裁定出处——ev 现文为「主控裁定（2026-11-09）：作品视图渲染承载方为本批 M5（m04-plan.3e99fd4f.3.md:17 的 479 行归属列 B03/M5）；本条 plan 第 18 行虽记 B05（判定面本批取证），但 B05 共 153 条内无任何一条承载『按争议状态渲染前台展示』，故不构成可回查的跨批依赖，判未实现」。收尾更正后全文件扫描：原句字面（「原文未含前台展示义务」「原文之外的下游展示位置选择」）在 fill.json 与勾选表 G-CAND-507 行均 **0 残留**。
- 结论句（已写入 ev）：整条不成立，撤销已实现，判未实现。测试 `decisions.test.js:134`、`ownership.test.js:119` 只证状态值，限定已注明。

### §1.4 三条共同项

- `plan` 全部未动（无原文对应关系错误需更正）。
- 未顺手改 seq 479（维持未实现）、未动 493 状态（仍已实现）。
- rule-table.md 三行 status/loc 已随导出脚本更新（实测抽查 `rule-table.md:95/:106/:108` 末列为 `未实现`、loc 为新两段式）。

## §2 seq 493 定位整改（B-2，状态不变）

- 旧串（fill.json seq 493 loc 内）：`＋src/web/App.vue 的内容槽切换（parseHash 唯一解析＝src/web/shell/routes.js:4）`
- 新串：`挂载＝src/web/App.vue 的 <ReviewWorkbench v-if="route.page === 'review'" :route="route" />（唯一字面，不写行号）`，并补齐三个 UI 文件真实承载行：
  - `ReviewWorkbench.vue:2`（根容器 data-testid="review-workbench"）、`:6/:11/:18`（三筛选）、`:23`（刷新）、`:24`（导出）、`:25/:27`（导入）、`:29`（待核计数）、`:47`（列表）、`:54`（逐条卡片 @refresh）——本轮逐一实测，与主控给定值一致。
  - `ReviewItem.vue:7`（卡片根）、`:26`（保存备注）、`:37`（结论下拉 review-verdict）、`:97`（撤销 review-undo）、`:103`（修复批准 review-repair-apply）——实测一致。
  - `EvidencePanel.vue:11`（作者 UID）、`:24`（Y/P 来源链接）——实测一致。
  - 路由＝`src/web/main.js`（`:23` hashchange、`:26` review-changed 订阅）＋`src/web/shell/routes.js:4`（parseHash）——实测 `sed -n '23p;26p' src/web/main.js` 与 `sed -n '4p' src/web/shell/routes.js` 吻合。
- 唯一字面验证：`grep -n -F 'ReviewWorkbench v-if' src/web/App.vue` → **仅 1 命中**（`App.vue:8`）；`grep -c -F '内容槽切换' src/web/App.vue` → **0**（该描述在源文件本就不存在，证其为不可回查表述）。
- 同一事实单一表示：fill `ev` 原本无 App.vue/旧行号表述（核对无残留）；`grep -c "内容槽切换" artifacts/B03/fill.json artifacts/B03/rule-table.md` → **均 0 命中**。归类表 seq 493 carrier 同步重写（ref/expect 保持 1:1，见 §3 末）。

## §3 两项穷尽筛查

### §3.1 定位口径扫描（fill 196 行 loc 指向 main.js / App.vue 的全部命中）

口径：对 196 行 `loc` 提取含 `src/server/main.js` 或 `src/web/App.vue` 的片段；裸行号（`main.js:<n>` / `App.vue:<n>`）或非唯一描述（「内容槽切换」「挂载点」「挂载区」）即违例。

命中：**违例 1 处**——seq 493「内容槽切换」（已按 §2 改）。其余命中均为 r13 已闭合的符号锚写法（如 `src/server/main.js 的 createAttributionRoutes({ review, ai, societies }) 装配`、`library.presence.verifyPresence()` 启动调用、App.vue 唯一字面 `<SourceButtons v-else :accounts="accounts" />`），逐条保留不动。改后复扫违例 **0**。

### §3.2 「局部交付写成整条已实现」扫描（64 行已实现的最后一跳生产消费方）

口径：脚本（`D:/tmp/r15_scan.mjs`）对每行已实现的 loc 取最后一个 `文件:行` 引用，读该源码行、提取符号，在 `src/`（排除 tests/）全文统计非定义命中；routes.js/main.js/.sql/tokens.json 的行视为装配面或甲型跳过。另对 473 的读面义务补充符号级扫描（`listAttributionsByMainArtist`/`listParticipantWorks`，见 §1.1——最后一跳启发式停在写链 `applyOwnerDecision`（有调用方）会漏读面缺口，故对义务专指符号另行扫描，这正是二审 B-1 的判定方式）。

结果：

- 嫌疑（0 非定义命中）**2 处**：
  1. seq 484 `effectiveOwnership`（ownership.js:72）——真反例，本轮改判未实现。
  2. seq 179 `stateBorderWidthPx`（SourceButtons.vue:66）——**误报**：它是 AB 的 token 键名读取（`const BORDER = AB.stateBorderWidthPx`），常量 `BORDER` 在同组件 `:146` buttonStyle 内消费（`border: ${BORDER}px solid ${color}`），组件经 App.vue 唯一字面挂载为生产面 → 保留已实现，消费方 `SourceButtons.vue:146`。
- 抽样保留（有生产命中）27 行打印在案（如 seq 549 `denyCandidate` @ identity/routes.js:37、seq 569/585 `verifyPresence` @ library/routes.js:49、seq 498 `importRecords` @ routes.js:78、seq 476 `createRelation` @ routes.js:90 等）。
- 结论：除 473/484/486（本轮改判）外，其余 61 行已实现的最后一跳均有真实生产调用方或属甲型缺席可证，**无脑降级为零，无追加改判**。

### §3.3 归类表同步与自检

- 473/484/486：`status_now`→未实现；carrier 保留原链并追加「该 quote 段已交付；seq 整条另含未交付义务（各自写明第几段），故整行取 seq 级最严值」；`depends_or_target`→`-（无跨批依赖：完整功能承载方本批 M5，指向自身批次不成立）`；quote/quote_sha256 未动。
- 493：carrier 重写为真实承载（refs 与 expect 保持 1:1：`ReviewWorkbench.vue:2`→`data-testid="review-workbench"`、`:29`→`review-counts`、`ReviewItem.vue:7`→`data-testid="review-item"`、`:37`→`review-verdict`、`EvidencePanel.vue:11`→`evidence-author-uid`、`main.js:26`→`bumpReviewRevision()`、`shell/routes.js:4`→`parseHash`，共 7 ref/7 expect）；`depends_or_target` 维持 `-`。
- 自检 `r10_check`（196 行 × 10 列、ref 行内子串配对、注释/空行拒收）：执行过程中抓到 1 次 493 expect/ref 计数错配（7 refs vs 6 expects，因 RW:29 与 RI:37 均为全路径 ref），补第 7 项后 **PASS 196 / FAIL 0**。
- 引号约定：本轮 4 行重写时发现序列化误用条件引号（破坏该表「全字段加引号」约定），已复改为**全字段引号**（RFC4180，内部 `"` 翻倍），与表内其余 192 行一致。

## §4 校验命令输出（末行原样）

```
node tools/export-batch-table.mjs B03   → B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md
node tools/verify-batch-table.mjs B03   → PASS BATCH-TABLE B03
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-readers.mjs           → PASS ZERO-READER keys=531
node D:/tmp/r10_check.mjs               → PASS 196 / FAIL 0 ＋ PASS CLASSIFICATION 196
```

矩阵结构自检（脚本计数）：数据行 **555**（536 G-CAND ＋ 15 SUP ＋ 4 REQ-D019，无重复 ID）｜10 列违例 0｜已勾 46（44 G-CAND ＋ 2 REQ-D019）｜CRLF 556 保留（表头＋555 数据行）｜状态列取值分布（数据行）`{"未设计/未实现/未验收":509,"已实现/已验收":46}`（与既有未实现行取值逐字一致）。归类表自检：数据行 196｜10 列违例 0。

r1 收尾更正（2026-11-09）：数据行更正为 555（536＋15＋4）；486 错误裁量改转述式留痕。执行插曲如实登记：507 行收尾改写时误用全字段引号序列化，`verify-schedule` S6 守卫（对该表按朴素 split 取第 0 列）当场拦下（FAIL S6 漏 "G-CAND-507"），复改为本表既有的条件引号约定（第 0 列不带引号、含逗号/引号字段加引号）后恢复 PASS。

r1 二次收尾（2026-11-09）：按一审 r4 B-1(a)(b)、O-1、O-2、O-3 更正，status/依赖判定未变——§6 的 B05 条数 156→153、§0 表回填终值、seq 499 ev 中间 hop 改唯一字面锚、seq 486/473 ev 依据改记裁定出处、矩阵 G-CAND-514 证据列删原词引用；上表末行命令为二次收尾后复跑值。

## §5 五项自证

1. **功能完整**：本轮只影响 473/484/486 三行的完成判定（已实现→未实现，撤三勾），不丢任何 seq 覆盖（196 行齐、SCHEDULE 1120 条 PASS）；493 只改定位不改状态。判定依据为判定分支 D 与主控「指向自身批次不成立待依赖」裁定，非无据降级。
2. **模块化**：未新增任何依赖方向；三条缺口均按「读面消费归本批 M5」如实登记，不把 UI 职责挪进领域、也不为过审虚构跨批依赖。
3. **禁止补丁套补丁**：改判落回 fill.json 唯一权威账目，派生表由导出脚本重生成，CSV/矩阵与之逐项同值；未建旁路文件、未覆写历史证据（486 仅删除主控明令的错误裁量句，且在 ev 中留删除记录）。
4. **禁止给不存在的东西加判定**：本轮的实质就是把「无生产消费方的读面规格」从已实现判定中撤下（effectiveOwnership、listAttributionsByMainArtist、前台展示消费），与该条方向一致；未新增任何无调用方的判定或校验。
5. **必须留下良好的修改空间**：一处事实单一表示——fill loc/ev、归类表、矩阵、派生表四处同值；493 的 App.vue 挂载只留唯一字面锚一种表示；三轮累计的符号锚约定未破坏。改后定位扫描违例 0。

## §6 未做的事与理由

- **未动 `plan`**：三条 plan 与原文对应关系无误，无更正依据。
- **未动 seq 479**：其未实现判定与本轮 473/484/486 的改判同口径（乙型无生产链不成立），无需再改。
- **未动 493 状态、未改 UI 实现**：二审 B-2 明确本项只要求定位口径。
- **未把 473/484/486 判待依赖**：遵主控裁定（承载方＝本批 M5，指向自身批次不成立；B05 共 153 条（`ledger/BATCH_PLAN.md` §4）内无任何一条承载「按主作者归属／争议状态渲染前台作品视图」——r1 二次收尾按一审 B-1(a) 更正条数）。本轮实测确认 `m04-plan.3e99fd4f.3.md:17` 归属列确为 `B03/M5`。
- **一处执行过程如实登记**：归类表 4 行重写时首轮误用条件引号序列化（与其余行全引号约定不一致），当场复改为全字段引号；该表 r10_check 自检在执行中拦下 1 次 expect 计数错配，均已修复并复跑全绿。
- **无主控裁定异议**：三条扫描事实（0 消费方）、plan:17 归属 B03/M5、App.vue:8 唯一字面均独立复跑吻合。
