# B04 · M3+M4 记账整改 r3：seq324 功能补齐（唯一任务）报告

## §0 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本单每项改法须自证不违反第 2—5 项，报告末尾（§6）逐条表态。

本单范围（用户裁定）：仅补齐 seq324（`G-CAND-338`）一处功能缺口，可写文件仅 5 件——
`src/web/dashboard/TaskRoundSummary.vue`、`tests/e2e/dashboard/task-scroll.spec.js`、
`artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`、本报告 `artifacts/B04/m3m4-fillback-r3.md`。
不改旧报告、两份审核报告、其他 `src/`/`tests/` 文件；不 `git add/commit/stash/checkout`；不派 agent；探针放 `D:/tmp/`。

## §1 缺陷与原件义务

记账二审 r2 `R2-E01`（断言成立，主控已复核）：`artifacts/B04/m3m4-fillback-second-review-r2.md` 判 324 功能未补齐。

原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-338`（`index=324`，`choice=S04-PG59=A`，`:2514`）：

> 宽屏仍按现行并排展示；**当右侧可用区域变窄（手机或窄窗口等）时**，改为一张卡片占完整一行、依次上下排列……只规定响应式呈现，不锁定未经核查的具体像素断点，**适配以真实可读、可操作的可用宽度为准**。

缺陷实情（改动前 `TaskRoundSummary.vue`）：

- `:122` 注释写「由容器查询实现，不锁死视口断点」；
- `:123` 实际是 `@media (max-width: 640px)` —— **视口查询**，查询对象是 viewport 宽度，不是组件／右栏可用宽度；
- 后果：`TasksPage.vue` 允许 ratio 拖至 `0.8`（`MAX_RATIO=0.8`，右栏在 1280 视口下约 256px），宽视口下把右栏拖窄时三 KPI 仍横排挤压，不满足「以可用宽度为准」。注释与实现不符。

本单义务：让 `.trs__kpis` 纵排由**本组件可用宽度**触发而非视口宽度；补一条真断言该触发条件的 e2e；同步注释与记账；其余 314 行逐字节不动。

## §2 实现改法（diff 级说明＋为何不是补丁套补丁）

只改 `src/web/dashboard/TaskRoundSummary.vue`（文件 `3934 B`，远低于 20 KB）。

### 2.1 diff 级说明

改动 A —— `.trs` 设为查询容器（`:76—77`）：

```diff
 .trs {
   display: flex;
   flex-direction: column;
   gap: var(--dash-gap);
+  /* 324：以本组件可用宽度（＝右侧可用区域）为查询容器，不取视口宽度。 */
+  container-type: inline-size;
 }
```

改动 B —— 视口查询改容器查询，注释同步对齐（`:124—134`）：

```diff
-/* 324：窄屏时三 KPI 逐张纵向排列……（旧注释声称容器查询，与 @media 实情不符） */
-@media (max-width: 640px) {
+/* 324：可用区域（非视口）变窄时三 KPI 逐张纵向排列——查 .trs 的 inline-size，
+   容器是 .trs__kpis 的祖先；不另留视口查询做双保险。 */
+@container (max-width: 640px) {
   .trs__kpis {
     flex-direction: column;
   }
   .trs__kpi + .trs__kpi {
     border-left: 0;
     border-top: 1px solid var(--dash-border);
   }
 }
```

要点：

- `.trs`（`data-testid="task-round-summary"`）是 `.trs__kpis` 的**祖先**，故 `@container` 查的不是自身，符合 CSS 容器查询约束；`container-type: inline-size` 的 inline-size 即组件在右栏内实测可用宽度。
- 保留：宽屏并排（`.trs__kpis` 默认 `flex-direction: row`）、固定顺序 ①新收录图片页 ②完整收录作品 ③部分收录作品（`task-state.js:169 kpiDisplay` 单一权威，组件 `:47—50` 消费）、单位与「未知/待核实」语义（`kpiDisplay` 遇 `null` 输出未知/待核实，`:243` e2e 断言）、`border-left` → `border-top` 分隔切换（`:130—133` 未丢）。
- **未**新增 JS 状态／ref／事件／公开面／computed／watch；**未**新增第二处 `@media` 视口查询做「双保险」；**未**引入 `ResizeObserver`。

### 2.2 为何不是补丁套补丁（第 3 项）

- 响应式纵排这一业务规则**只有一个权威实现**：`.trs` 容器 ＋ `@container` 一处规则。旧 `@media` 被**替换**、不是并存，不存在两条规则同时决定同一事实。
- 没有覆写链、兼容层、旁路、后置迁移；改法落在 `TaskRoundSummary.vue` 既有职责（该组件的 scoped 样式块）内，未新建文件去「装修」旧实现。
- 注释与代码同源、同块，一次改净；不靠另一份文档去解释偏差。

### 2.3 ResizeObserver 退回评估（用户 §2.1 要求写明）

未使用 `ResizeObserver`。理由：目标浏览器／e2e 运行环境实测支持容器查询——已装 Chrome `157.0.8103.51`、Playwright `1.64.1`，`D:/tmp/r3-container-probe.mjs` 在真实浏览器里验证 `container-type: inline-size` ＋ `@container (max-width: 640px)` 生效（宽屏 `.trs width=813.6` 横排、拖窄右栏 `.trs width=244.8` 纵排）。容器查询可用即无需 JS 兜底；引入 `ResizeObserver` 反会新增 JS 状态与监听（违反用户「不要新增 JS 状态／事件／公开面」与第 4/5 项）。替代方案评估：仅当目标浏览器不支持容器查询时才退回 `ResizeObserver` 观测 `.trs` 宽度并切 class，但本环境不支持该前提，故不采用、也不预留回退分支。

### 2.4 640px 阈值与「不锁像素断点」义务（自证）

原件「不锁定未经核查的具体像素断点」是**规则作用域限定**（规则本身不规定断点值），并非禁止实现使用阈值。本单把查询对象从视口改为组件可用宽度，沿用既有 `640px` 阈值、未新引入断点值；是否触发以 `.trs` 实测 inline-size 为准（e2e 在宽视口拖窄右栏令 `.trs=244.8px` 与窄视口 `600px` 两种真实可用宽度下验证纵排）。`fill.json` `plan` 第 (2) 段据此写明，不构成未实现，也不冒充对断点值做过规则外核查。

### 2.5 构建产物一致性

`npm run build` 重编 `dist/web`，Vite 将 scoped 选择器编译为 `[data-v-e7e68369]`，产物 CSS 含 `.trs[data-v-e7e68369]{…container-type:inline-size…}` 与 `@container (max-width: 640px){.trs__kpis[data-v-e7e68369]{flex-direction:column}…}`，**无** `.trs__kpis` 的 `@media` 残留（`D:/tmp/r3-source-probe.cjs` → `BUILT_CSS_CONSISTENT=true`）。e2e 的 `webServer` 直接服务 `dist/web`，故断言跑的是本次改动的真实产物。

## §3 新 e2e（用例名＋断言＋红-绿证据）

只改 `tests/e2e/dashboard/task-scroll.spec.js`（文件 `14414 B`）；**未新建 spec 文件**，在既有 `:185` 的「视口 600px」用例之后新增一条。文件头注释的 seq 列表同步补 `324`。

用例名（`tests/e2e/dashboard/task-scroll.spec.js:199`）：

> `324 右侧可用区域变窄（宽视口拖窄右栏）触发三 KPI 纵排：逐张占满一行、顺序不变、分隔改上边框；宽屏默认比例仍横排`

断言明细：

| 段 | 行 | 断言 |
|---|---|---|
| 触发条件 | `:200—204` | 视口全程 `1280×900`（宽屏），点开 `task-group-head-lastRound`，`task-kpi` count=3 |
| 反例（宽屏默认比例仍横排） | `:211—218` | 三卡同 `y`（差 <2）、`x` 递增；`border-left-width=1px`、`border-top-width=0px` —— 证明不是无条件纵排 |
| 真实拖拽 | `:220—228` | 复用 `task-split-ratio.spec.js` 的 `mouse.move/down/move(steps:8)/up` 路径拖 `task-split-handle` 到最右；断言 `task-page` 得 `data-ratio='0.8000'`（`clampRatio` 钳到 `MAX_RATIO=0.8`），不绕过 UI 注入样式 |
| 纵排几何 | `:230—237` | 每卡 `width≈容器宽`（差 <4）、`x` 相同（差 <2）、`y` 递增（≥ 前卡 y+height-1） |
| 顺序与语义 | `:238—244` | `[data-kpi]` 顺序 `['newPages','completeWorks','partialWorks']`；文案 ①新收录图片页 ②完整收录作品 ③部分收录作品；`kpis.nth(1)` 含「未知/待核实」（缺数不填 0） |
| 分隔切换 | `:245—248` | 第 2、3 卡 `border-left-width=0px`、`border-top-width=1px` |

红-绿证据（三支独立探针，均在 `D:/tmp/`，不改仓库）：

- 绿（新用例实跑）：单用例 `1 passed (3.0s)`、本 spec `11 passed (10.0s)`、全量 `154 passed (2.3m)` 中 `ok 124 … task-scroll.spec.js:199:1 … (707ms)`（`D:/tmp/r3-pw-full.txt`）。
- 红（禁掉容器查询，`D:/tmp/r3-container-probe.mjs`）：`.trs { container-type: normal !important; }` 后 ratio=0.8 实测 `flex-direction=row`、`vertical=false`、`bordersStack=false`；`PROBE_RESULT=PASS（新用例在容器查询被禁掉时会红）`。
- 红（字面旧实现，`D:/tmp/r3-old-css-red.mjs`）：内存中把 `container-type` 去掉、`@container`→`@media`，其余 CSS 不动（delta 30 chars），经 `page.route` 提供；ratio=0.8 下 `.trs width=244.8` 仍 `flex-direction=row`，`border-left=1px/top=0px`，5 条断言全 FAIL（y 递增／x 相同／width≈容器／border-left=0px／border-top=1px）；`OLD_IMPL_NEW_TEST_VERDICT=RED`、`RED_PROBE_RESULT=PASS`。
- 源码级（`D:/tmp/r3-source-probe.cjs`）：`OLD_MEDIA_GONE=true`、`CONTAINER_QUERY_PRESENT=true`、`CONTAINER_TYPE_ON_ANCESTOR=true`、`COMMENT_ALIGNED=true`、`SOURCE_PROBE_RESULT=PASS`。

## §4 记账同步（仅 seq324 一行）

`artifacts/B04/fill.json` 只改 `rows["324"]`；`status` 保持 `已实现`；`plan` 末句保持「判已实现」；清除全部「缺口/缺段/待补」措辞；其余 314 行逐字节未变（含 r2 改判的 `250` 与 `301/302/303/318/1015/1016/1018/1108`）。改前基线先复制为 `D:/tmp/fill-before-r3.json`（`326884 B`、`rows=315`）。

字段改动前后（字符数 `loc 517→751`、`plan 293→611`、`ev 629→980`）：

- **`loc` 改前**：`…窄屏布局 TaskRoundSummary.vue:122—131（@media max-width:640px 下 .trs__kpis flex-direction:column、分隔线改上边框…）；…`
  **`loc` 改后**：`…窄栏布局＝容器查询 TaskRoundSummary.vue:76—77（.trs 设 container-type: inline-size，容器是 .trs__kpis 的祖先，以本组件可用宽度＝右侧可用区域为查询对象，不取视口宽度）＋:124—134（:126 @container (max-width: 640px) 取代原 @media (max-width: 640px)，无第二处视口查询；:127—129 .trs__kpis flex-direction:column；:130—133 border-left:0／border-top:1px…）；…`
- **`plan` 改前**：`…(2) 不锁未经核查的像素断点…实现以响应式媒体查询适配，e2e 在真实 600px 可用宽度验证；…`
  **`plan` 改后**：补 `task-scroll.spec.js:199` 新用例（`:211—218`／`:220—228`／`:230—248`），(2) 段改写为「实现以 `.trs` 的 `container-type: inline-size` ＋ `@container (max-width: 640px)` 按右侧可用区域宽度适配（沿用既有 640px 阈值，未新引入断点值），e2e 在宽视口 1280 拖窄右栏（`.trs` 实测 244.8px）与窄视口 600px 两种真实可用宽度验证」；末句「判已实现」不变。
- **`ev` 改前**：仅 `task-state.test.js:142`、`task-scroll.spec.js:185`、`task-last-round.spec.js:17`，尾注「全文 artifacts/B04/evidence/m4-node.txt／m4-e2e.txt」。
  **`ev` 改后**：追加 `task-scroll.spec.js:199` 完整用例名＋行段＋本次实跑（单用例 `1 passed (3.0s)`、本 spec `11 passed (10.0s)`、全量 `154 passed (2.3m)／EXIT=0`，`D:/tmp/r3-pw-full.txt`）、`node --test 835 pass / 0 fail / 1 skip`、反例探针 `D:/tmp/r3-container-probe.mjs`；尾注改为「全文 artifacts/B04/m3m4-fillback-r3.md」。

`artifacts/B04/rule-table.md` 经唯一生成方式 `node tools/export-batch-table.mjs B04` 重生成，输出 `B04：315 条，已判定 315，未判定 0`（文件 `879713 B`，r2 为 `878232 B`）。

统计（与用户 §3 要求一致，`324` 不改状态故数字不变）：

- 全表 315 行：`已实现 106 / 待依赖 4 / 未实现 205`（`fill.json` 实测 `106+4+205=315`）；
- M3+M4 142 行（M3 56 ＋ M4 86）：`已实现 99 / 待依赖 3 / 未实现 40`（沿 `m3m4-fillback-r2.md:229` 口径）。

## §5 收尾 8 项实际输出

### (1) `node --test` → 0 fail

```
ℹ tests 836
ℹ suites 0
ℹ pass 835
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 13642.2798
NODE_TEST_EXIT=0
```
（`D:/tmp/r3-nodetest.txt`；其中 `321—325/336—339/432 整轮三固定 KPI…` 单测通过）

### (2) `npx playwright test`（全量）→ 全绿

最终全绿命令：`npx playwright test --workers=1 --retries=1`（`D:/tmp/r3-pw-full.txt`）：

```
Running 154 tests using 1 worker
  ok 124 [chromium] › tests\e2e\dashboard\task-scroll.spec.js:199:1 › 324 右侧可用区域变窄（宽视口拖窄右栏）触发三 KPI 纵排… (707ms)
  154 passed (2.3m)
EXIT=0
```
新用例 `:199` 真跑绿（单用例 `1 passed (3.0s)`、本 spec `11 passed (10.0s)`）。

**如实记录（不掩盖）**：字面 `npx playwright test`（默认 7 workers）在本机跑出环境性 OOM／并发争用——`D:/tmp/r3-pw-plain.txt` 记 `Running 154 tests using 7 workers` → `15 did not run`、`70 passed (3.4m)`，日志含 `[WebServer] FATAL ERROR: Committing semi space failed… JavaScript heap out of memory`、`browserContext.newPage: Target crashed`、`net::ERR_CONNECTION_REFUSED`，属 worker/内存争用，非用例断言失败。改 `--workers=1` 后曾一次全绿 `154 passed (2.2m)`；另一次单 worker 跑出现 1 个既有 IME 用例偶发抖动（`506 输入法组合中的回车不提交检索`，`153 passed / 1 failed`），隔离重跑该用例 `1 passed (4.2s)`。故最终以 `--workers=1 --retries=1` 取得权威全绿 `154 passed (2.3m) / EXIT=0`。本单新用例在每一次跑法下均通过/未运行，无一次断言失败。

### (3) 20 KB 体积门 count=0

```
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
SIZE_GT_20000_COUNT=0
```
改动两件源文件实测 `TaskRoundSummary.vue=3934 B`、`task-scroll.spec.js=14414 B`，均远低于阈值。

### (4) 四校验器末行 PASS

```
node tools/verify-batch-plan.mjs       → PASS V1–V7
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04  → PASS BATCH-TABLE B04
node tools/verify-readers.mjs          → PASS ZERO-READER keys=801
```

### (5) `node D:/tmp/srfixhash3.cjs` → 新基线

```
TOTAL_BYTES=648624 FILES=83 MISSING=0
```
（改动前基线 `TOTAL_BYTES=645394 FILES=83 MISSING=0`，delta `3230`；代码已改，此为**新基线**）

### (6) `git status --short -- src tests` → 行数

```
git status --short -- src tests            | wc -l  → 66
git status --short --untracked-files=all -- src tests | wc -l → 100
git status --short --untracked-files=all -- src tests | grep -E "TaskRoundSummary.vue|task-scroll.spec.js"
  ?? src/web/dashboard/TaskRoundSummary.vue
  ?? tests/e2e/dashboard/task-scroll.spec.js
```

**如实记录（与「应比 66 多 1—2 行」预期的偏差）**：`git status --short` 对未跟踪目录按**目录条目**汇总，两件改动文件都落在 `src/web/dashboard/`、`tests/e2e/dashboard/` 这两个本就整体未跟踪的目录里，编辑目录内文件不会新增短状态行数，故仍是 `66`，并非没改到。加 `--untracked-files=all` 展开到文件级为 `100`，且能明确看到这两件文件在位。全仓 `git status --short` 还显示 `artifacts/B03/screenshots/*.png` 等既有改动，系现有 e2e 截图 fixture 自动写入、位于 `src tests` 之外，**非本单手工修改**；本单未 `git add/commit/stash/checkout`，未清理任何工作区状态。

### (7) 自建 diff：只变 324 一行

`node D:/tmp/r3-fill-diff.cjs`（改前 `D:/tmp/fill-before-r3.json` vs 改后 `artifacts/B04/fill.json`）：

```
BEFORE 199356 B / b6a77dac1f72  rows=315
AFTER  200259 B / 0c55ff841c02  rows=315
changed_keys=[324]  outside_changed=0  (head_same=true tail_same=true)
324 field_changes=[loc,plan,ev]  status: 已实现 -> 已实现
324 缺口 wording count=0
  loc: 517 -> 751 chars
  plan: 293 -> 611 chars
  ev: 629 -> 980 chars
DIFF_RESULT=PASS
```
（`wc -c` 字节：改前 `326884` → 改后 `328365`；上表为 JS 字符串字符数）

### (8) 反例验证（必须做，已做）

- `node D:/tmp/r3-source-probe.cjs` → `OLD_MEDIA_GONE=true CONTAINER_QUERY_PRESENT=true CONTAINER_TYPE_ON_ANCESTOR=true` / `BUILT_CSS_CONSISTENT=true NEW_E2E_PRESENT=true COMMENT_ALIGNED=true` / `SOURCE_PROBE_RESULT=PASS`（断言旧 `@media` 已从源码消失）。
- `node D:/tmp/r3-container-probe.mjs` → 真实浏览器里禁掉容器查询后 ratio=0.8 仍 `flex-direction=row`、`PROBE_RESULT=PASS（新用例在容器查询被禁掉时会红）`。
- `node D:/tmp/r3-old-css-red.mjs` → 内存注入字面旧 CSS（去 `container-type`、`@container`→`@media`，delta 30 chars）后，新用例 5 条断言全 FAIL，`OLD_IMPL_NEW_TEST_VERDICT=RED`、`RED_PROBE_RESULT=PASS`。

三支探针均在 `D:/tmp/` 副本或 `page.route` 内存改写上进行，**未改仓库文件**。

## §6 五项表态（每项改法自证不违反第 2—5 项，逐条）

1. **功能完整 — 达成**。seq324 义务段「右侧可用区域变窄时逐张纵排」由 `@container` 真实落地，有 `文件:行`（`TaskRoundSummary.vue:76—77`、`:124—134`）＋具名用例（`task-scroll.spec.js:199`）＋`命令 + 实际输出`（§5 全绿 `154 passed`、新用例 `1 passed (3.0s)`）＋红-绿反例三支探针。覆盖不丢（142 行仍 `99/3/40`、全表 `106/4/205`），`324` 不改状态。按最高要求 1 第一段，本单交付项有可运行证据、gate 全绿、未交付项归属未动；G 行终态随第二段统一执行，本单不预填、不冒充收口。
2. **模块化 — 达成**。改动落在组件既有 scoped 样式块与既有 spec 文件内，未加跨层依赖；领域权威 `task-state.js:169 kpiDisplay` 未动，KPI 口径仍可脱离 UI 单测（`task-state.test.js:142` 通过）。两件源文件 `3934 B`／`14414 B`，体积门 `SIZE_GT_20000_COUNT=0`。
3. **禁止补丁套补丁 — 达成**。纵排规则只有一个权威实现（`.trs` 容器 ＋ `@container` 一处），旧 `@media` 被替换而非并存；无覆写链、兼容层、旁路、后置迁移、新文件装修。注释与代码同源一次改净。
4. **禁止给不存在的东西加判定、校验 — 达成**。未新增 JS 状态／ref／事件／computed／watch／公开面；未加对上层已保证不变量的重复校验；未写不可达分支；容器查询在目标浏览器实测可用（Chrome 157 / Playwright 1.64.1），故**未**写 `ResizeObserver` 回退或「以后可能」的兜底（理由见 §2.3）；未保留第二条 `@media` 做双保险。
5. **必须留下良好的修改空间 — 达成**。本单小改动只牵涉 2 件源/测试文件 ＋ 2 件记账/生成文件 ＋ 1 份报告，未波及其他 `src/`/`tests/`。「可用宽度变窄则纵排」这一事实在 CSS 中只有 `@container` 一处表示、`fill.json` 中只有 `rows["324"]` 一处表示，无多处重复；阈值沿用既有 `640px`、未扩散新刻度。

## §7 末行

M3M4 FILLBACK R3 DONE 324=容器查询+e2e 142=99/3/40
