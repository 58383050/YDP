# B04 · M3+M4 施工一审 r12（只读 · 对象＝seq324 容器查询补齐的代码增量）

## §0 判据与阻断口径

判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

阻断口径（用户 2026-11-13 裁定）：**只有功能缺漏判阻断**——功能未落地／实测判错／数字失真／崩溃不可达／缺可运行证据。描述层（措辞、注释与实现不一致但不影响行为、散文归属、章节顺序、旧报告未勘误）降观察项，不计数、不阻断。

本单范围：只审「seq324 容器查询补齐」增量，不重审 M3/M4 全量（已两审 PASS：`m3m4-fix-review-r11.md` PASS/0、`m3m4-second-review-r5.md` PASS/0）。只读；唯一可写本报告；未改 `src/`、`tests/`、`fill.json`、任何旧报告；未 `git add/commit/stash/checkout`；未派 agent；探针均落 `D:/tmp/`。

---

## §1 候选核对（自测字节，不看报告转述）

本轮所有字节均自取当前盘上内容，探针自建于 `D:/tmp/`。

| 对象 | 自测字节 | 关键事实 |
|---|---|---|
| `src/web/dashboard/TaskRoundSummary.vue` | 3934 B，136 行，全文已读 | `:72—78` `.trs { display:flex; flex-direction:column; gap…; container-type: inline-size; }`（`:77` 为 container-type）；`:94—96` 默认 `.trs__kpi + .trs__kpi { border-left:1px solid … }`；`:124—134` 注释＋`@container (max-width: 640px)`（`:126`），内含 `:127—129` `.trs__kpis{flex-direction:column}`、`:130—133` `border-left:0`／`border-top:1px solid`。机检：`@media` count=0、`container-type` count=1、`@container` count=1、无 `position:absolute/fixed`。 |
| `tests/e2e/dashboard/task-scroll.spec.js` | 14414 B，250 行，全文已读 | `:185` 原 600px 视口用例保留；`:199—249` 新增 324 用例（全文见 §2.2）；文件头 `:1` seq 列表含 `324`。 |
| `artifacts/B04/fill.json` | 328365 B，2422 行，315 行 | `rows["324"]` 的 `loc`/`plan`/`ev` 改、`status=已实现` 与 `id=G-CAND-338` 未改；`notes`/`batch` 未改。 |
| `artifacts/B04/rule-table.md` | 879713 B，seq324 行在 `:151` | 由 `node tools/export-batch-table.mjs B04` 机械重生成；`verify-batch-table.mjs B04` 在重生成前实跑 PASS。 |
| 原件 `G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-338` | 全文 6 段已读 | 对象起于 `:2514`；数组 1-based index=324／0-based=323；`choice=S04-PG59=A`。 |
| 改前基线 `D:/tmp/fill-before-r3.json` | 326884 B，19:55，rows=315 | 确为改前态：`loc` 含 `@media`、`plan` 含「媒体查询」、`ev` 无 `:199`；改后 `loc` 含 `@container`、`ev` 含 `:199`。 |
| 构建产物 `dist/web/assets/index-Z7LLTXeq.css` | 744897 B，mtime 20:03:28 ＞ `.vue` 20:03:00（新鲜） | `.trs[data-v-e7e68369]{…container-type:inline-size}`；`@container (max-width: 640px)` count=1；按花括号配平扫全部 52 个 `@media` 块，**触及 `.trs__kpis`/`.trs__kpi`/`container-type` 的 = 0**。 |

「其余文件零改动」自证（git 无法给 r3 基线：M3/M4 整体未跟踪，HEAD=`1f3a277 B04 M1`）：

- **fill.json 原始逐字节 diff**：`diff -u` 仅 1 个 hunk `@@ -1144,9 +1144,9 @@`，6 行变动＝`rows["324"]` 的 `loc`/`plan`/`ev`（3 删 3 增），`id`/`status` 行为上下文未动；总行数 2422→2422。另以 per-key `json.dumps(sort_keys=True)` 比对 315 行，`CHANGED ROWS=['324']`，其余 **314 行逐字节未变**。
- **其他 src/tests**：按 mtime 扫 `src/`、`tests/` 全树，r3 时间窗（19:55—20:27）内只有 2 件——`TaskRoundSummary.vue`(20:03)、`task-scroll.spec.js`(20:05)；下一件是 12:00（`page-facts-backfill.test.js`）。`node D:/tmp/srfixhash3.cjs`＝`TOTAL_BYTES=648624 FILES=83 MISSING=0`，与 r3 报告改前 645394 差 3230、与改后 648624 一致。
- `git status --short -- src tests | wc -l` = **66**（与 r3 §5(6) 一致；未 add/commit/stash/checkout）。

> 审计过程披露：核对 `rule-table.md` 时误跑了会写盘的 `node tools/export-batch-table.mjs B04`。已自证**无净改动**：重生成前后 `wc -c` 均 879713；`verify-batch-table.mjs B04`（读 `rule-table.md`）在重生成前已实跑 PASS；再把当前文件快照 `D:/tmp/r12-rule-table-snapshot.md` 与再次重生成结果 `cmp -s` ⇒ `RULE_TABLE_BYTE_IDENTICAL_AFTER_REGEN=true`（生成器为 3 个输入文件的纯函数，无时间戳/随机源）。当前 sha256 前缀 `a9c13885ab6648b4`。详见 §4。

---

## §2 必判 1—7

### 2.1 义务段逐段核（对 `G-CAND-338` 全文，非摘要）

原件 6 段中与 seq324 直接相关的义务段落，逐段对照：

| 义务段（原件原文要点） | 实现 | 实测证据 |
|---|---|---|
| ①「当**右侧可用区域变窄**…改为一张卡片占完整一行、依次上下排列」；触发＝可用宽度，不是视口 | `.trs` 设 `container-type: inline-size`（`:77`），`@container` 查 `.trs` 自身 inline-size；`.trs__kpis` 是其后代，符合「不能查自身」约束 | 自建探针 `D:/tmp/r12-own-probe.mjs`：视口全程 1280，拖分栏到 ratio=0.8 时 `.trs` 实测 **244.8px → column**；`r3-container-probe.mjs` 同。见 2.2 |
| ②「宽屏仍按现行并排展示」，不得无条件纵排 | `.trs__kpis` 默认 `flex-direction: row`（`:80—85`，无 column 覆盖）；仅 `@container` 命中才 column | 反例（`:211—218`）＋探针：默认 ratio=0.35 时 `.trs=813.6px → row`，三卡同 y、x 递增、`border-left=1px/top=0px` |
| ③「一张卡片占完整一行」 | `@container` 内 `flex-direction:column`；`.trs__kpi` 默认 `flex:1 1 0; min-width:0` | `:230—237` 断言 width≈容器宽（差<4）、x 相同（差<2）、y 递增；探针实测三卡 `w=242.8`、容器 `244.8`、x 全 `1028.2`、y `453.5/515/577.5` |
| ④「固定顺序①新收录图片页(页)②完整收录作品(个)③部分收录作品(个)始终不变，不是两并排一在下/打乱顺序」 | `task-state.js:169 kpiDisplay` 单一权威＋`labels.js:238 KPI_LABELS`；组件 `:47—50` computed 消费 | `:238—240` `[data-kpi]`＝`['newPages','completeWorks','partialWorks']`；`:241/242/244` 文案；单测 `task-state.test.js:142`（`:150` 固定顺序、`:151—152` 名称与单位）本次实跑 `✔`；`task-last-round.spec.js:17`（`:40—44`）全绿 |
| ⑤「指标名称、单位和可信状态完整可读，不因窄屏删卡、截断、把未知写成 0；缺数显示未知/待核实」 | `kpiDisplay`（`:174`）遇 `null` 输出 `'未知/待核实'`；组件 `:50 showUnit` 仅在已知时挂单位 `<small>`（`:16`）；payload `_task-payload.js:76` `completeWorks:null` | `:243` `kpis.nth(1)` 含「未知/待核实」；`:204`/`:190` 三卡 count=3（不删卡）；单测 `:149` `cards.length===3`；`task-last-round.spec.js:43—44` 断言「未知」且不含「0」。本次 `node --test` 835 pass 含该单测 |
| ⑥「分隔样式随布局切换」（本单 §3.1 单列） | 横排 `:94—96` `border-left:1px`；纵排 `:130—133` `border-left:0`＋`border-top:1px` | `:217—218`（横排）与 `:245—248`（纵排）；探针实测 row=`left:1px/top:0px`、column=`left:0px/top:1px` |
| ⑦「适用范围仅限本三卡，不改 YID/PID/DID 来源卡宽屏并排/窄屏纵排，不改任务页窄屏」 | 增量只落在 `TaskRoundSummary.vue` 的 `.trs` scoped 块；`TaskLastRound.vue:181` 的 `@media` 仍专管 `.tlr__cards`（来源卡，G328/G338 明确保留） | `:174`（316 通栏）本次实跑 `ok`；`:185`（600px 视口）`ok`；全量 154 passed。见 2.3/2.4 |

**结论**：7 段义务逐段落地，触发条件确由本组件可用宽度（右栏）决定、不再隐含视口；R2-E01 的根因（`@media` 视口查询）已消除。

### 2.2 e2e 是否真断言触发条件（核心）

打开 `task-scroll.spec.js:199` 全文（`:199—249`）逐项判：

- **真 UI 拖拽，不绕过 UI**：`:220—228` `page.mouse.move/down/move({steps:8})/up` 作用于 `task-split-handle`；`TasksPage.vue:27 @mousedown.prevent=startDrag` → `window.mousemove→onDrag`（`:149—154`）→ `clampRatio`（`task-state.js:16`，`MAX_RATIO=0.8`）→ `:228` 断言 `data-ratio='0.8000'`。未改样式、未直接写 ratio、未改 `_task-payload`。视口全程 `setViewportSize({width:1280,height:900})`（`:201`）。
- **宽视口下断言纵排**：`:230—237` width≈容器宽、x 相同、y 递增；`:232` 取 `task-round-summary` 实测宽。
- **反例断言**：`:211—218` 默认比例下三卡同 y、x 递增、`border-left=1px/top=0px`——证明不是无条件纵排。
- **是否会在旧实现下变红（自造旧实现副本，不只报「用例通过」）**：
  - 自建 `D:/tmp/r12-own-probe.mjs`：把 `dist/web` 真实构建 CSS 复制并改回字面旧实现（去 `container-type`、`@container→@media`），写到 **`D:/tmp/r12-old-impl.css`**（744867 B，delta 30 chars），两臂分别喂现 CSS／旧 CSS，同款鼠标拖拽到 ratio=0.8。结果：
    ```
    [现实现(容器查询)] .trs.w=244.8 wide-dir=row drag-dir=column borders=left:0px/top:1px
      5 断言 y递增/x相同/width≈容器/border-left=0/border-top=1px = PASS×5  => GREEN
    [旧实现副本(@media)] .trs.w=244.8 wide-dir=row drag-dir=row borders=left:1px/top:0px
      5 断言 = FAIL×5  => RED
    R12_OWN_PROBE_RESULT=PASS
    ```
  - 复核执行方三支探针（均我本轮实跑）：`r3-source-probe.cjs` → `SOURCE_PROBE_RESULT=PASS`（`OLD_MEDIA_GONE=true`／`CONTAINER_QUERY_PRESENT=true`／`CONTAINER_TYPE_ON_ANCESTOR=true`／`BUILT_CSS_CONSISTENT=true`）；`r3-container-probe.mjs` → `PROBE_RESULT=PASS`（WIDE `.trs=813.6` row／NEW IMPL `.trs=244.8` column／禁掉 container-type 后 `.trs=244.8` 仍 row 且每卡仅 ~80px 宽）；`r3-old-css-red.mjs` → `FAILED_ASSERTIONS=5`、`OLD_IMPL_NEW_TEST_VERDICT=RED`、`RED_PROBE_RESULT=PASS`。
  - 新用例本轮实跑：隔离 `11 passed (10.7s)`、全量 `154 passed (2.2m)` 中 `ok 124 …:199 (787ms)`。

**结论**：真断言触发条件，红绿证据完备，旧实现下必红。

### 2.3 补丁套补丁／双表示

- `TaskRoundSummary.vue` 样式块 `@media` count=**0**（机检），旧 `@media` 被**替换**而非并存；无第二条视口查询做「双保险」。`container-type` 仅 `:77` 一处、`@container` 仅 `:126` 一处，语义单一。
- script 段（`:35—69`）只有 `props` / `computed{kpis,rows}` / `methods{rowValue}`；**无** `data()`、`watch`、`ResizeObserver`、事件监听、`ref`、`emit`、公开面、兼容分支。未新增 JS 状态。
- 全仓 `grep -rnE "trs__kpis|trs__kpi|container-type|@container" src/`：`container-type` 另见 `PortMonitorPage.vue:117`（`@container (max-width:719px)`），属**另一组件另一业务规则**（端口卡），scoped `data-v` 不同、不作用于 `.trs`，非 seq324 事实的第二表示；`TaskLastRound.vue:181` 的 `@media (max-width:640px)` 专管来源卡 `.tlr__cards`（G328 Locked、G338 明文不改），**不是** `.trs__kpis` 的双保险。
- 未新建文件装修旧实现，注释与代码同源同块一次改净（`:76`／`:124—125`），`r3-source-probe.cjs` 的 `COMMENT_ALIGNED=true`／`不锁死视口断点` 已删。
- 640px 阈值沿用既有值、未新引入刻度；原件「不锁定未经核查的具体像素断点」为规则作用域限定（规则本身不规定值），适配由 `.trs` 实测 inline-size 驱动。此点列为观察项（§4），非功能缺漏。

**结论**：无补丁套补丁、无双表示、无兼容分支。

### 2.4 副作用（`container-type: inline-size`）

- 布局链：`.tp__pane--right`(flex `1 1 0`, `overflow:hidden`) → `.td__scroll`(`overflow-y:auto`, `display:flex;flex-direction:column`) → `.td__body` → `.tlr`(flex column) → `.trs`(flex column, `container-type:inline-size`)。`.trs` 宽度由父级 stretch 决定，与内容无关；`inline-size` 仅含 inline 轴、不含 block 轴，高度随 `.trs__kpis`+`.trs__rows` 正常增长 ⇒ **无宽/高塌陷**。探针实测 `.trs` 宽 813.6／244.8 均为实值，`:232` 用其 boundingBox 作容器基准成立。
- `contain: layout`（inline-size 蕴含）新建包含块／层叠上下文／独立格式化上下文，但 `TaskRoundSummary.vue` 全文**无** `position:absolute/fixed` 后代（机检 0），不引入裁切（无 `contain:paint`），不影响 `.trs__kpis` 的 `overflow:hidden` 与 `.trs__rows` 的下级行。
- 回归实跑（本轮自跑）：`:174`「316 通栏完整详情…再下才是整轮汇总」`ok (578/568ms)`（断言 `summary.y ≥ detail.y+height-1`，证明 `.trs` 块流位置/高度未变）；`:185`「432 窄栏三 KPI 纵排」`ok (676/629ms)`；`task-last-round.spec.js:17`（`:46` `task-summary-row` count=5）与 `task-state.test.js:142` 全绿。隔离 spec `11 passed`、全量 `154 passed` 无回归。

**结论**：无布局副作用，相关测试无回归。

### 2.5 记账同步准确性

- `rows["324"]` 的 `loc` 行号逐条开文件核：`DashboardPage.vue:25`＝`<TasksPage …>`、`TasksPage.vue:32`＝`<TaskDetail …>`、`TaskDetail.vue:57`＝`<TaskLastRound`、`TaskLastRound.vue:43`＝`<TaskRoundSummary …>`、`task-state.js:169`＝`export function kpiDisplay`、`TaskRoundSummary.vue:36`＝`import { kpiDisplay }`、`:47—50`＝kpis computed、`:76—77`＝注释＋`container-type`、`:124—134`／`:126`／`:127—129`／`:130—133`＝`@container` 块、`labels.js:238`＝`KPI_LABELS`——**全部指向真实语句**。
- `ev` 用例名与行号真实：`:2514`（对象起始，1-based index=324）、`task-state.test.js:142`（用例名 `321—325/336—339/432 整轮三固定 KPI…`，`:150` 固定顺序、`:151—152` 名称与单位）、`task-scroll.spec.js:185`/`:199`（两个 test 起始行，`:211—218`/`:220—228`/`:230—248` 与文件一致）、`task-last-round.spec.js:17`（`:40—44` KPI 卡位/未知不填 0）。`ev` 确指向新增 `:199` 用例。
- `status=已实现` 现有据：`:199` 本轮绿（全量 `ok 124`、隔离 `ok 11`）、四支探针红绿 PASS、`:185`/`:174` 回归绿、单测 `:142` 绿、`node --test` 835/0。
- 其余 **314 行逐字节未变**：原始 `diff -u` 单 hunk＋per-key JSON 比对双证；`notes`/`batch` 未变；`rule-table.md` 由唯一生成方式重生成，`verify-batch-table.mjs B04` 实跑 `PASS BATCH-TABLE B04`（`已实现 106 / 未实现 205 / 待依赖 4`）。

**结论**：记账同步准确，`已实现` 有据。

### 2.6 gate 自己实跑（本轮实际输出）

| 项 | 命令 | 实际输出 |
|---|---|---|
| 单测 | `node --test` | `NODE_TEST_EXIT=0`；`tests 836 / pass 835 / fail 0 / skipped 1`（`D:/tmp/r12-nodetest.txt`）；含 `:142` 单测 `✔` |
| e2e 全量 | `npx playwright test --workers=1 --retries=1` | `154 passed (2.2m)` / `PLAYWRIGHT_EXIT=0`（`D:/tmp/r12-pw-full.txt`）；无 failed/flaky/did-not-run；`:174` `ok 122`、`:185` `ok 123`、`:199` `ok 124` |
| e2e 隔离 | `npx playwright test tests/e2e/dashboard/task-scroll.spec.js --workers=1` | `TARGET_EXIT=0`；`11 passed (10.7s)`；`:199 ok 11 (726ms)`（`D:/tmp/r12-pw-target.txt`） |
| 体积门 | 全树 `os.path.getsize > 20000` | `SIZE_GT_20000_COUNT=0`；两件候选 3934 B／14414 B |
| 四校验器 | 见下 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B04`；`PASS ZERO-READER keys=801` |
| 候选字节身份 | `node D:/tmp/srfixhash3.cjs` | `TOTAL_BYTES=648624 FILES=83 MISSING=0`（新基线，代码已变；与 r3 改后一致） |
| 工作区 | `git status --short -- src tests \| wc -l` | `66` |

四支探针（本轮实跑）：`r3-source-probe.cjs` PASS、`r3-container-probe.mjs` `PROBE_RESULT=PASS`、`r3-old-css-red.mjs` `RED_PROBE_RESULT=PASS`、自建 `D:/tmp/r12-own-probe.mjs` `R12_OWN_PROBE_RESULT=PASS`。探针产物 `D:/tmp/r12-old-impl.css`、`D:/tmp/r12-nodetest.txt`、`D:/tmp/r12-pw-full.txt`、`D:/tmp/r12-pw-target.txt`、`D:/tmp/r12-rule-table-snapshot.md`。

### 2.7 五项逐条表态

1. **功能完整 — 成立**。seq324 七段义务（触发＝本组件可用宽度、宽屏并排、逐张占整行、固定顺序、单位/未知语义、分隔切换、作用域）均有实现＋可运行证据：`TaskRoundSummary.vue:76—77`/`:124—134`、`task-scroll.spec.js:199`（本轮 `ok 124`/`ok 11`）、`node --test` 835/0、全量 154 passed、四支红绿探针。覆盖不丢（其余 314 行未动）。
2. **模块化 — 成立**。改动落在组件既有 scoped 样式块与既有 spec 内，领域权威 `task-state.js:169 kpiDisplay` 未动、仍可脱离 UI 单测；两件 3934 B／14414 B，`SIZE_GT_20000_COUNT=0`。
3. **禁止补丁套补丁 — 成立**。`.trs` 容器＋`@container` 为纵排规则唯一权威实现，旧 `@media` 被替换非并存；无覆写链/兼容层/旁路/后置迁移/新文件装修；无第二处视口查询。
4. **禁止给不存在的东西加判定、校验 — 成立**。未新增 JS 状态／ref／事件／computed／watch／公开面；未写 `ResizeObserver` 回退或「以后可能」兜底；未保留双保险；`640px` 沿用既有值、未扩散新刻度。
5. **必须留下良好的修改空间 — 成立**。r3 仅触 2 件源/测文件＋2 件记账/生成文件＋1 份报告（mtime 扫描证其余 src/tests 未动）；「可用宽度变窄则纵排」在 CSS 中仅 `@container` 一处、`fill.json` 中仅 `rows["324"]` 一处，无多处重复表示。

---

## §3 新发现

**阻断项：0**（无功能未落地／实测判错／数字失真／崩溃不可达／缺可运行证据）。

**不阻断（观察项，逐条标「不阻断」）**：

1. 不阻断｜`fill.json` `rows["324"]` 的 `plan` 字段也改了（本单 §2 只描述 `loc`/`ev` 更新）。属描述层；改后 `plan` 行号/措辞与 `:199` 一致、无虚假断言、`status` 仍 `已实现`、其余 314 行未动。按阻断口径降观察项。
2. 不阻断｜`ev` 写「`index=324`」为 1-based（0-based 为 323），但同处附 `:2514` 且对象确起于该行，指向无歧义。散文/记法层。
3. 不阻断｜实现沿用 `640px` 作容器阈值；原件「不锁定未经核查的具体像素断点」系规则作用域限定，触发由 `.trs` 实测 inline-size 驱动，探针在 813.6px／244.8px 两种真实可用宽度下验证。非功能缺漏；M3/M4 全量两审已接受该常量。
4. 不阻断｜`PortMonitorPage.vue:117` 亦用 `container-type: inline-size`（719px），系另一组件/规则；`TaskLastRound.vue:181` 保留 `@media`（来源卡，G328 Locked）。均非 seq324 的第二表示或双保险，已核实不作用于 `.trs`。
5. 不阻断｜旧报告 `m3m4-fillback-r3.md` §5(2) 称「本单新用例在每一次跑法下均通过/未运行，无一次断言失败」；查 `D:/tmp/r3-pw-plain.txt`，默认 7-worker 跑里 `:199` 记为 `x 146`，失败原因是 `page.goto: net::ERR_CONNECTION_REFUSED`（WebServer `heap out of memory` 崩溃），**非断言失败**。措辞不精确，属旧报告未勘误。
6. 不阻断｜本审为核 `rule-table.md` 一致性误跑了会写盘的生成脚本（详见 §1 披露、§4）。已自证字节不变（`cmp -s` PASS、size 前后均 879713、校验器在重生成前已 PASS），未改变任何候选字节。

---

## §4 未验证项／观察项

- **环境性未实跑**：字面 `npx playwright test`（默认 7 workers）本轮未重跑——该跑法在本沙箱有据可查地 OOM（r3 报告 §5(2)、`D:/tmp/r3-pw-plain.txt`：`Running 154 tests using 7 workers` → `15 did not run`／`70 passed (3.4m)`／`[WebServer] FATAL ERROR… heap out of memory`），且 `:199` 在该跑法下是 `net::ERR_CONNECTION_REFUSED`（服务被 OOM 打死）而非断言红。本轮权威结果取 `--workers=1 --retries=1` 全绿 `154 passed` + 隔离 spec `11 passed`，不改变用例语义。
- **未做**：真实移动设备/非 Chromium 实机、像素级截图比对。功能层由几何断言（boundingBox / computedStyle）与红绿探针覆盖，非本单义务要求。
- **审计过程披露（已在 §1 记）**：`node tools/export-batch-table.mjs B04` 会写 `artifacts/B04/rule-table.md`，核对时误触。证据链证明无净改动：重生成前 `verify-batch-table.mjs B04`（该校验器第 30 行 `readFileSync(mdPath)` 实读 rule-table）已 PASS；`wc -c` 前后 879713；快照与再次重生成 `cmp -s` 相同（`a9c13885ab6648b4`）。除本报告外未写 `src/`、`tests/`、`fill.json`、旧报告；未 `git add/commit/stash/checkout`；探针全在 `D:/tmp/`。
- **git 基线局限**：M3/M4 整体未跟踪（HEAD=`1f3a277 B04 M1`），`git diff` 无法作为 r3 增量基线；故「其余 src/tests 零改动」用 mtime 全树扫描＋`srfixhash3.cjs` 总字节差（645394→648624，delta 3230）＋fill.json 原始 diff 三证联合自证，未仅凭 git 状态。

---

## §5 结论

seq324（G-CAND-338 / S04-PG59=A）容器查询补齐增量：触发条件已由「视口 `@media`」改为「本组件可用宽度 `@container`」，经自造旧实现副本与三支执行方探针独立复现红绿（旧实现 5 条断言全 FAIL、现实现 5 条全 PASS、宽屏反例横排、拖窄右栏纵排），宽屏并排／固定顺序／单位与未知语义／分隔切换／作用域七段义务逐段落地且有可运行证据；无补丁套补丁、无双表示、无新增 JS 状态、`container-type` 无布局副作用；记账 `rows["324"]` 行号/用例名真实、`status=已实现` 有据、其余 314 行逐字节未变；gate 全绿（`node --test` 835/0、playwright 154 passed、size count=0、四校验器 PASS、`srfixhash3` 648624、git status 66）。按 §0 阻断口径，阻断项 0，观察项 6 条均属描述层/环境层，不计数、不阻断。五项逐条成立（§2.7）。

FINAL: PASS/0
