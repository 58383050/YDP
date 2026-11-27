# B04 M5 整改 r8 收口报告（一审 r8 FINAL: FAIL/3 的三项 out 全关闭）

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. 模块化：依赖单向、职责分层、领域可脱离 UI 测试；代码类单文件 ≤ 20 KB。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本单只关闭一审 r8 逐行判定的 3 个 `out`（E01 / E02 / E03），B01/B02/B03 旧阻断已闭、不重做、不重扫全仓。红态一律为 `tests/e2e/dashboard/` 下的行为级 Playwright 用例，未用 `D:/tmp` VNode/SFC 探针。

---

## E01 — 411-01 / 411-02 / 411-11：视图不可见即清除提示，返回不恢复、不续时

**现状（实测行号）**
- `src/web/dashboard/ResultsPage.vue:359-361`（整改前）`onVisibility()` 仅在 `document.visibilityState === 'visible'` 时 `load({ background: true })`；`hidden` 分支什么都不做。
- `src/web/dashboard/ResultsPage.vue:154-160`（整改前）`beforeDestroy()` 内联 `this.timers.clear(); this.toasts = [];`。清除只挂在「卸载」一条路径；切页签／切应用／最小化不清除、不终止计时，旧提示会随视图返回而复现。
- 红态用例 `tests/e2e/dashboard/results-toasts.spec.js:226`（上一续会话已落盘，本会话未改动）：建 2 条提示、其中 1 条 hover 暂停，`Object.defineProperty(document,'visibilityState',...)` 置 `hidden` 并派发 `visibilitychange`，断言 `toHaveCount(0)`。未用 `page.reload()`、未切页签、未 CSS 隐藏、未移除 `beforeDestroy`。

**改法**
- 抽出 `clearToasts()`（`ResultsPage.vue:270-273`）= `this.timers.clear(); this.toasts = [];`，作为「清除已显示提示与未到期计时」的唯一权威实现；不动 `knownArtists`（后台新增仍按既有口径判断，不补发历史、新事件仍可再生成）。
- `beforeDestroy()`（`ResultsPage.vue:154`）改调 `this.clearToasts()`（`:156`），不再内联重复。
- `onVisibility()`（`ResultsPage.vue:364-371`）新增 `hidden` 分支：`this.clearToasts(); return;`（`:365-368`）；`visible` 分支仍 `load({ background: true })`（`:370`）。
- 未改 `onToastHover` / `onToastScroll` / `onToastDragStart` / `onToastDragEnd` 的悬停·滚动·拖动暂停逻辑（r8b 明确不改）；`timers.clear()` 本身已清掉 timer 条目、滚动空闲 timer 与全局暂停原因，故 hidden 清除不被 hover 暂停挡住。

**红绿对照（同一 spec、同一命令；含 exit code）**
```
命令: npx playwright test tests/e2e/dashboard/results-toasts.spec.js --project=chromium --reporter=line --grep "视图 hidden 清除全部提示"
红:  1 failed  — expect(...).toHaveCount(0) Expected 0 / Received 2；PLAYWRIGHT_EXIT=1   [m5-r8-e01-before.txt]
绿:  1 passed (2.8s)；PLAYWRIGHT_EXIT=0                                                  [m5-r8-e01-after.txt]
```
注：本仓 e2e 的 webServer 吃的是构建产物（`dist/`），改源后须 `npm run build` 重建才生效。红态取整改前旧 bundle，绿态取重建后新 bundle；命令、spec、用例字节不变，仅应用状态（源 + bundle）随修复切换。重建输出 `artifacts/B04/evidence/m5-r8-build.txt`。

**是否违反第 2—5 项**
- 第 2 项：不违反。`clearToasts()` 落在既有组件的 `methods` 内，无新文件、无新层；`GT20000_COUNT=0`。
- 第 3 项：不违反。清除逻辑由「内联两处」收敛为「一个方法、两处调用」，单一权威实现；无覆写、旁路、兼容层、后置迁移。
- 第 4 项：不违反。`clearToasts()` 有 `beforeDestroy` 与 `onVisibility` 两个真实调用方；`hidden` 分支是真实 `visibilitychange` 处理、非不可达分支；未对上层已保证的不变量重复校验、未写投机回退。`verify-readers` PASS ZERO-READER keys=823。
- 第 5 项：不违反。清除口径一处定义、两处复用；改清除行为只需动 `clearToasts()`，不牵涉计时器模块与暂停逻辑；`toasts` 事实不在多处表示。

---

## E02 — 452-09 / 454-08：共享外框仅包围三 KPI，不包围「最近核实」行

**现状（实测行号）**
- `src/web/dashboard/BatchKpiCards.vue:7-19`：`<section class="bkc" data-testid="batch-kpi">` 内先 `.bkc__cards`（三卡）、后 `v-if="verifiedText"` 的 `.bkc__verified`（最近核实行，`:18`）。
- 整改前 CSS `:115-119` 把 `border` / `border-radius` / `overflow` 挂在 `.bkc` 上 → 一圈共享外框把三卡与辅助行**一起包围**。
- 红态用例 `tests/e2e/dashboard/results-kpi.spec.js:216`：默认载荷含可信 `verifiedAt` → 辅助行显示；断言 `.bkc__cards` `borderTopWidth === '1px'`、section `==='0px'`、`verified.top >= cards.bottom - 0.5`、`.bkc__verified borderTopWidth === '0px'`。改用 `getBoundingClientRect()` 实测，不靠负 margin / 绝对定位 / box-shadow 伪造。

**改法**
- 三条外框声明**逐字**从 `.bkc` 迁到 `.bkc__cards`（`BatchKpiCards.vue:116-119`）：`border: var(--kpi-line) solid var(--kpi-outer);`、`border-radius: var(--dash-radius);`、`overflow: hidden;`。
- `.bkc` 仅剩模板容器（无 CSS 规则），仍是组件根：`data-testid="batch-kpi"`、`:data-narrow`、`:style="cssVars"`（`--kpi-line`/`--kpi-outer` 由 section 继承给 `.bkc__cards`）、`__vue__` 均不变。
- `.bkc__verified` 未加 `border-top`、负 margin、绝对定位、`box-shadow` 假边框、分隔线；`KpiCard.vue`、`.bkc__cell + .bkc__cell` 内部分隔线、`.bkc[data-narrow='1'] .bkc__cards`（`:132`）窄屏纵排、宽屏 1:1:1、零间距全部未动。时间行留在 `.bkc` 正常流中，位于外框之外、下方。

**红绿对照（同一 spec、同一命令；含 exit code）**
```
命令: npx playwright test tests/e2e/dashboard/results-kpi.spec.js --project=chromium --reporter=line --grep "共享外框仅包围三 KPI"
红:  1 failed  — cardsBorderTop Expected "1px" / Received "0px"；PLAYWRIGHT_EXIT=1   [m5-r8-e02-before.txt]
绿:  1 passed (2.6s)；PLAYWRIGHT_EXIT=0                                                [m5-r8-e02-after.txt]
```

**「section 四边 1px」断言的等价改写（r8b 要求报告行号与等价理由）**
- 改动行：`tests/e2e/dashboard/results-kpi.spec.js:180`
  - 原 `const section = page.getByTestId('batch-kpi');`
  - 改 `const frame = page.getByTestId('batch-kpi').locator('.bkc__cards');`（变量名 `section`→`frame`，其下 `:181` `frame.evaluate` 同步）。`:179` 加一行注释。
- 为何等价：该用例（452/453/454/455）验的始终是「那一圈共享外框」——四边 1px、圆角 6px、外框色比内线深。实现按 452-09 把这圈外框从 `section.bkc` 迁到 `.bkc__cards` 后，外框**本体**成为 `.bkc__cards`；断言对象随之外迁到同一外框，验证的数值与语义（1px / 6px / 深色对比）完全不变，仅因外框位置纠正而换选择器。`style.*` 其余取值、453 内分隔线、455 深浅比较均未改。

**是否违反第 2—5 项**
- 第 2 项：不违反。三条声明按职责边界迁移（外框 = 三卡容器），未造新层、未造新选择器体系；组件根与 `__vue__` 保持，既有 VM 注入式测试仍可用。
- 第 3 项：不违反。外框仍只有一处声明；未用负 margin / 绝对定位 / box-shadow 伪装「看起来在框外」，是真把框移到三卡容器；无旁路、无兼容层。
- 第 4 项：不违反。`.bkc__verified` 未加任何新判定或新边框；未新增公开面；窄屏 / 宽屏 / 零间距既有规则一条未动。
- 第 5 项：不违反。「一圈外框」这一事实只在 `.bkc__cards` 表示一次；改外框只动这一个规则块，不牵涉 `KpiCard.vue` 与分隔线。

---

## E03 — seq 430 记账锚点（记账缺陷，非产品缺陷）

**现状**：`artifacts/B04/m5-seq-table.md` seq 430 原记 `ResultsPage.vue:16`；实测 `:16` 是根 div 的属性闭合 `>`，`rp__scroll` 滚动容器在 `ResultsPage.vue:17`。
**改法**（上一续会话已完成，本会话按 r8b「E03 已闭、不要重做」未再改动）：只把该行 loc `:16 → :17`；状态列仍 `in`；其余 120 行、状态列均不动。
**红绿对照**：记账锚点修正，无行为红绿；以 `git diff` 形式单行前后对照为凭——`artifacts/B04/evidence/m5-r8-e03-diff.txt`（`-`/`+` 单行 + 源文件逐行核对 `:16` `>` / `:17` `rp__scroll`）。该文件是 untracked，真实 `git diff` 为空，故按 r8 要求以 diff 形式单行对照留证。
**是否违反第 2—5 项**：不违反。单点改一处索引、不重复表示、不引入新判定、不改产品结构。

---

## 全量 gate（改源并 `npm run build` 重建后实测，原始输出 `artifacts/B04/evidence/m5-r8-gate.txt`）

```
node --test                          : ℹ tests 871 / ℹ pass 870 / ℹ fail 0 / ℹ skipped 1 / ℹ todo 0   NODE_TEST_EXIT=0
node tools/verify-batch-plan.mjs     : PASS V1–V7
node tools/verify-schedule.mjs       : PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04: PASS BATCH-TABLE B04
node tools/verify-readers.mjs        : PASS ZERO-READER keys=823
单文件 >20000 B（代码扩展名）        : GT20000_COUNT=0
npm run build                        : ✓ 580 modules transformed. / ✓ built in 14.85s   BUILD_EXIT=0
npx playwright test --project=chromium --reporter=line : 222 passed (1.2m)   PLAYWRIGHT_EXIT=0
```
（222 = r7b 的 220 + 本单新增 E01/E02 两条 e2e 用例；四支校验器 exit 均为 0。）

## 边界纪律
- 未读任何 `.jsonl` 会话文件、未读 `HANDOFF.md` / `PLAYBOOK.md`、未做全仓普查、未用 `D:/tmp` 探针；只读四个允许文件与本单自产的 `m5-r8-*` 证据。
- 本会话写入：`src/web/dashboard/ResultsPage.vue`、`src/web/dashboard/BatchKpiCards.vue`、`tests/e2e/dashboard/results-kpi.spec.js`；`results-toasts.spec.js` 的 E01 红态用例与 `m5-seq-table.md` 的 E03 为上一续会话已落盘，本会话未改、未重做。
- 未碰 `fill.json`、`rule-table.md`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`、历史报告、`evidence/m5-r7-*` 证据；未新建补丁/兼容层文件。

五项最高要求逐条自证：E01/E02 各有可运行 e2e 证据与 `文件:行`，E03 有 diff 单行对照（1）；单文件 ≤20 KB、职责内聚（2）；清除与外框各一权威实现、无旁路（3）；无零读者公开面、verify-readers PASS（4）；单点定义单点复用、无重复事实（5）。

FINAL: 3/3 已关闭
