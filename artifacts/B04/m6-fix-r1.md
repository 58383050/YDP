# B04 M6 施工整改 r1 报告（一审 FAIL/4 关闭）

- 续单：`r275-b04-m6-build` 同一执行会话；整改对象 `artifacts/B04/m6-first-review-r1.md`（`FIRST_REVIEW: FAIL/4`）。
- 本轮范围：**只关 M6F-B01（307）/B02（261）/B03（264）/B04（285）**。观察项 O-01…O-10 不处理，仅 O-06 要求的「邻号覆盖」证据列标注随 §五 一并做。
- 已确认成立、本轮未动：852 行逐句判定的 `in` 行、R1—R6 六用例、SUP 十项、5 seq 登记（253 保持 OPEN_DEFERRED）、`m6-sweep.md` 其余终态、`m6-obligations*.md` 两段表。

## 0. 判据（项目最高要求，五项原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名，`pre-commit` 硬拒）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 1. 四条逐条关闭表

| 编号 | 改的文件:行 | 新用例名:行 | 改前输出 | 改后输出 | 关闭判据 |
|---|---|---|---|---|---|
| M6F-B01 seq 307 | `src/web/dashboard/task-state.js:142`（新增唯一权威 `timelineKey(e)`，chainId 优先、否则 id）；`src/web/dashboard/TaskFailureTimeline.vue:18/19/25/34`（4 处展开键统一改用 `timelineKey(e)`）、`:68` import、`:90` data()、`:116` toggle(key)。**合并条目 `id` 仍取真实恢复事件 id（`...chain.recovery` 未改），未新增第二套合并逻辑、组件未再判 `merged`** | `tests/unit/web/task-state.test.js:190`「307 故障链展开状态继承…」；`tests/e2e/dashboard/task-page.spec.js:272`「307 故障链展开状态继承…合并条目 aria-expanded=true 且 body 可见」 | unit `TypeError: timelineKey is not a function`（1 fail）；e2e `aria-expanded` Expected `"true"` / Received `"false"`（1 failed）——见 §2 原样粘贴 | unit `1 pass / 0 fail`；e2e `1 passed (2.6s)` | 展开失败事件→同链恢复合并（恢复事件 id 由 3→6）→合并条目仍按链身份展开；反例（改前失败→改后通过）两段输出齐备，功能缺漏与无据终态同时关闭 |
| M6F-B02 seq 261 | `tests/e2e/dashboard/task-notes.spec.js:25`（新建文件，按功能边界独立于 task-page/scroll/sup） | `task-notes.spec.js:25`「261 用户可读短标签：TASK_TERMS 六词在 notes 内真实渲染、四类失败标签互斥不串位」 | 改前 0 命名断言：`grep -rn "服务器无响应" tests`＝0；一审 §9 M6F-B02 `grep "TASK_TERMS\|…\|task-detail-notes" tests`＝0 命中 | `3 passed (3.4s)` 内该用例通过；全量 228 passed 内含 `[145/228] task-notes.spec.js:25` | 五/六条 `TASK_TERMS` 真实常量逐条比对 `task-detail-notes` 渲染文本；四类失败标签互斥（`Set.size===4`）、非封面三类不得与 `coverDownloadFailed` 串位；`TECH_TERM_NOTE` 入口在场。取 `labels.js` 真实常量，未在测试内复制文案 |
| M6F-B03 seq 264 | `tests/e2e/dashboard/task-notes.spec.js:40`（与 261 同文件、**独立命名用例**，未合并） | `task-notes.spec.js:40`「264 防误读四提示：TASK_SHORT_NOTE 四条与 TASK_TERMS 六词原样均在 notes 渲染」 | 改前 0 命名断言（同 §9 M6F-B03）；`task-detail-notes` testid 已存在、未重复添加 | `3 passed (3.4s)` 内该用例通过；全量 228 passed 内含 `[148/228] task-notes.spec.js:40` | 四条 `TASK_SHORT_NOTE` 防误读提示逐条比对渲染文本；`TASK_TERMS` 六词原样在场；`TECH_TERM_NOTE` 在场。取 `labels.js` 真实常量；`labels.js` 文案一字未改 |
| M6F-B04 seq 285 | `tests/e2e/dashboard/task-scroll.spec.js:255`（既有文件内追加，未新建同类 spec） | `task-scroll.spec.js:255`「285 两栏高度占用：各栏 ≥0.9×S04 可用高度、底部留白 ≤0.1×视口高（比例抗抖动）」 | 改前 `task-scroll.spec.js:73` 只断 `scrollTop` 互不影响；`:34` 仅注释「两栏高度＝视口可用高度」（一审 §9 M6F-B04） | `29 passed (12.2s)`（targeted）含 `:255`；全量 228 passed 内含 `[219/228] task-scroll.spec.js:255` | 两栏 `getBoundingClientRect().height` 各 ≥0.9×S04 可用高度（可用高度＝`innerHeight − dashboard-body.top`，视口相对量）；底部留白 ≤0.1×视口高；比例为阈值、不写死某次运行像素、无 `waitForTimeout`；失败信息带两栏高/可用高/占比/留白实际值 |

---

## 2. B01 改前失败 / 改后通过（两段实际输出，原样粘贴，不转述）

### 2.1 改前 · unit（`node --test --test-name-pattern="307 故障链展开状态继承" tests/unit/web/task-state.test.js`，`EXIT=1`）

```
✖ 307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开 (1.1028ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 124.6523

✖ failing tests:

test at tests\unit\web\task-state.test.js:190:1
✖ 307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开 (1.1028ms)
  TypeError: timelineKey is not a function
      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/unit/web/task-state.test.js:198:32)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.start (node:internal/test_runner/test:1262:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:387:17)
```

### 2.2 改前 · e2e（`npx playwright test tests/e2e/dashboard/task-page.spec.js -g "307 故障链展开状态继承" --reporter=line`，`EXIT=1`；跑的是改前 `dist/`，组件仍以 `e.id` 作展开键）

```
Running 1 test using 1 worker

[1/1] [chromium] › tests\e2e\dashboard\task-page.spec.js:272:1 › 307 故障链展开状态继承：展开失败→同链恢复合并→合并条目 aria-expanded=true 且 body 可见
  1) [chromium] › tests\e2e\dashboard\task-page.spec.js:272:1 › 307 故障链展开状态继承：展开失败→同链恢复合并→合并条目 aria-expanded=true 且 body 可见 

    Error: expect(locator).toHaveAttribute(expected) failed

    Locator:  getByTestId('task-timeline-head-6')
    Expected: "true"
    Received: "false"
    Timeout:  5000ms

    Call log:
      - Expect "toHaveAttribute" getByTestId('task-timeline-head-6') with timeout 5000ms
      - waiting for getByTestId('task-timeline-head-6')
        14 × locator resolved to <button type="button" class="tft__head" data-v-4eb1fc6f="" aria-expanded="false" data-testid="task-timeline-head-6">…</button>
           - unexpected value "false"


      289 |   await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      290 |   await expect(page.getByTestId('task-timeline-head-6')).toBeVisible();
    > 291 |   await expect(page.getByTestId('task-timeline-head-6')).toHaveAttribute('aria-expanded', 'true');
          |                                                          ^
      292 |   await expect(page.getByTestId('task-timeline-body-6')).toBeVisible();
      293 | });
      294 |
        at D:\program files\tools\codeg-YDP\tests\e2e\dashboard\task-page.spec.js:291:58

    Error Context: test-results\dashboard-task-page-307-故障-cc527-ria-expanded-true-且-body-可见-chromium\error-context.md


  1 failed
    [chromium] › tests\e2e\dashboard\task-page.spec.js:272:1 › 307 故障链展开状态继承：展开失败→同链恢复合并→合并条目 aria-expanded=true 且 body 可见 
```

### 2.3 改后 · unit（同命令，`EXIT=0`；单测直读 `src/`，`src/web/dashboard/task-state.js:142` 已落地 `timelineKey`）

```
✔ 307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开 (1.104ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 127.4703
```

### 2.4 改后 · e2e（同命令，`EXIT=0`）

```
Running 1 test using 1 worker

[1/1] [chromium] › tests\e2e\dashboard\task-page.spec.js:272:1 › 307 故障链展开状态继承：展开失败→同链恢复合并→合并条目 aria-expanded=true 且 body 可见
  1 passed (2.6s)
```

> 说明：unit 侧改前为「权威函数不存在」的 `TypeError`（`taskState.timelineKey` 取到 undefined，其余 15 条既有用例不受牵连，以命名空间导入而非静态具名导入实现）；e2e 侧改前为「断言不符」的行为反例（`aria-expanded` 实为 `"false"`，证明合并后按 `e.id` 作键丢展开态）。两段合起来满足 §一.4「反例义务」。

### 2.5 B02/B03/B04 改前 / 改后证据

改前机检（本会话自跑，三条义务实现本在场、缺的是「点名可运行断言」，故改前为 0 命名断言而非用例失败）：

```
=== [改前-1] src 无 timelineKey 权威函数 ===
(0 命中)                                        # grep -rn "timelineKey" src
=== [改前-2] 既有 spec 无 notes/标签命名断言（排除本轮新增 task-notes.spec.js） ===
(0 命中)                                        # grep -rln "task-detail-notes|TASK_TERMS|TASK_SHORT_NOTE" tests/e2e/dashboard --include=*.spec.js
=== [改前-3] 标签字面量未复制进测试（单一事实源核对） ===
(0 命中)                                        # grep -rn "服务器无响应|访问频繁|封面下载失败|缓存命中≠新联网请求" tests
=== 一审记录的 285 反例 ===
artifacts/B04/m6-first-review-r1.md:86 …「task-scroll.spec.js 只断言独立滚动（:73）与纵向分组（:38-56），**无高度占用断言**…仅注释不构成证据」
```

改后（新增 3 条命名用例的实跑，`npx playwright test task-notes.spec.js task-scroll.spec.js -g "261 …|264 …|285 …"`，`EXIT=0`）：

```
Running 3 tests using 2 workers

[1/3] [chromium] › tests\e2e\dashboard\task-scroll.spec.js:255:1 › 285 两栏高度占用：各栏 ≥0.9×S04 可用高度、底部留白 ≤0.1×视口高（比例抗抖动）
[2/3] [chromium] › tests\e2e\dashboard\task-notes.spec.js:25:1 › 261 用户可读短标签：TASK_TERMS 六词在 notes 内真实渲染、四类失败标签互斥不串位
[3/3] [chromium] › tests\e2e\dashboard\task-notes.spec.js:40:1 › 264 防误读四提示：TASK_SHORT_NOTE 四条与 TASK_TERMS 六词原样均在 notes 渲染
  3 passed (3.4s)
```

---

## 3. E 表改动 diff（`artifacts/B04/m6-sweep.md`，仅 §五 允许的「判定依据」第 6 列）

机检（`D:/tmp/verify-sweep-r1.cjs`，基线 `D:/tmp/m6-sweep-before-r1.md`）：

```
改动行数=15（应为 15）
改动行号=[18,42,44,50,51,54,57,66,78,81,82,84,88,99,103]
改动 seq=[133,244,249,261,264,267,285,307,618,622,623,625,629,1017,1067]
每次改动仅第6列(判定依据)、前5列逐字节不变: 通过
主表区间数据行数=88（应为 88）
主表 seq 升序=true
FINAL 行=FINAL: 88/88 已判（已实现 34 / 待依赖 54 / 未实现 0）
diff D:/tmp/m6-sweep-before-r1.md artifacts/B04/m6-sweep.md | grep -c "^[<>]" → 30（15 行 × 2）
```

**4 处证据重指（改前 → 改后，仅第 6 列）：**

| seq | 改前判定依据 | 改后判定依据 |
|---|---|---|
| 261 | `labels.js:186/194/201 …；task-page.spec.js 文案面覆盖。弱点：无点名 261 的独立用例` | `tests/e2e/dashboard/task-notes.spec.js:25「261 用户可读短标签：TASK_TERMS 六词在 notes 内真实渲染、四类失败标签互斥不串位」（取 labels.js TASK_TERMS 真实常量与 task-detail-notes 渲染文本比对，四类失败标签互斥不串位）` |
| 264 | `labels.js:186/194/201＋TaskDetail.vue；四提示…弱点：无点名 264 的独立用例` | `tests/e2e/dashboard/task-notes.spec.js:40「264 防误读四提示：TASK_SHORT_NOTE 四条与 TASK_TERMS 六词原样均在 notes 渲染」（取 labels.js 真实常量比对渲染文本，与 261 独立命名用例）` |
| 285 | `task-scroll.spec.js:73「280 两栏独立滚动」＋TasksPage.vue 双栏滚动区；弱点：无点名 285 的独立用例` | `tests/e2e/dashboard/task-scroll.spec.js:255「285 两栏高度占用：各栏 ≥0.9×S04 可用高度、底部留白 ≤0.1×视口高」（比例/视口相对、抗抖动，失败带实际值）＋TasksPage.vue:284 双栏滚动区` |
| 307 | `tests/unit/web/task-state.test.js:72「292/293/306/307/308 来源次级单开」`（引错义务面） | `tests/unit/web/task-state.test.js:190「307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开」（orderTimeline＋timelineKey＋toggleEvent）＋tests/e2e/dashboard/task-page.spec.js:272「307 故障链展开状态继承…合并条目 aria-expanded=true 且 body 可见」；timelineKey 唯一权威＝task-state.js:142，组件 4 处统一改用` |

**11 处 O-06「邻号覆盖」标注（仅在原判定依据末尾追加 `｜邻号覆盖`，逐行 diff 见 `D:/tmp/r1-sweep-diff.txt`）：**
`133 / 244 / 249 / 267 / 618 / 629 / 1017 / 1067 / 622 / 623 / 625`。

**其余未动：** 88 行中除上述 15 行外 73 行逐字节不变；全部 88 行「建议终态」列（第 5 列：`已实现 34 / 待依赖 54 / 未实现 0`）不变；「风险提示」「与主控预分对照」「分布统计」「gate」「边界」各章节、FINAL 行均未改；行数不增不减。scoped 机检（`D:/tmp/check-sweep.mjs`）复核：`主表数据行数 88 / seq 升序 true / 与 fill.json 88 行集合一致 / 列数异常行 0 / 非法终态行 0`。

---

## 4. gate 全部实跑输出（`artifacts/B04/m6-fix-r1.md` 数据来自本会话自跑）

> 命令形态：§六 给的 `npm.cmd` / `npx.cmd` 为 Windows 批处理包装，在 Git Bash 下因 `C:\Program Files\nodejs` 空格路径报 `'C:\Program' 不是内部或外部命令`；改用同目录等价的 `npm` / `npx` shell 脚本（同一 node/npx 二进制，`node`/`npx` 已在 PATH），实际执行对象与断言完全一致。`node --test`、校验器、build、playwright 全为本会话实跑。

### 4.1 `node --test`（`EXIT=0`）

```
ℹ tests 874
ℹ suites 0
ℹ pass 873
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 12892.7771
```

（基线 873/872/0/1 → 新增 1 条 unit 307 用例 → 874/873/0/1，0 fail。）

### 4.2 四校验器（`EXIT=0`）

```
node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 → 统计：已实现 227 / 未实现 84 / 待依赖 4 / PASS BATCH-TABLE B04
node tools/verify-readers.mjs        → PASS ZERO-READER keys=823
```

（`timelineKey` 新增导出有真实读者（组件 + 单测），`ZERO-READER` 不增、仍 PASS。）

### 4.3 `npm run build`（`EXIT=0`）

```
> r275-browse@0.1.0 build
> vite build
✓ 580 modules transformed.
../../dist/web/index.html                   0.44 kB │ gzip:  0.32 kB
../../dist/web/assets/index-CzcMdwOk.css  752.45 kB │ gzip:  91.18 kB
../../dist/web/assets/index-BRvs2yKO.js   300.26 kB │ gzip:  90.38 kB
✓ built in 14.20s
```

（Sass `@import`/legacy-js-api 为 Vuetify 依赖的既有 DEPRECATION WARNING，非错误；`dist/web/index.html` 20:42:47 刷新，晚于全部 `src/web` 修改；产物内 `chain:` 即 `timelineKey` 已入包。）

### 4.4 targeted Playwright（§六 三 spec，`EXIT=0`）

```
npx playwright test tests/e2e/dashboard/task-scroll.spec.js tests/e2e/dashboard/task-page.spec.js tests/e2e/dashboard/task-sup.spec.js --reporter=line
→ 29 passed (12.2s)
  含 [26/29] task-page.spec.js:272 307 故障链展开状态继承…
  含 [29/29] task-scroll.spec.js:255 285 两栏高度占用…
```

### 4.5 全量 Playwright（`EXIT=0`）

```
npx playwright test --reporter=line
→ 228 passed (1.1m)
  [145/228] task-notes.spec.js:25  261 用户可读短标签…
  [148/228] task-notes.spec.js:40  264 防误读四提示…
  [210/228] task-page.spec.js:272  307 故障链展开状态继承…
  [219/228] task-scroll.spec.js:255 285 两栏高度占用…
```

（基线 224 passed → +4 条新增 e2e → 228 passed ≥ 227。）

### 4.6 单文件体积（PowerShell，钩子口径）

```
Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
→ count=0
```

本会话涉及文件终态体积：`task-state.js 9760` / `TaskFailureTimeline.vue 6919` / `task-state.test.js 13491` / `task-page.spec.js 18677` / `task-scroll.spec.js 16141` / `task-notes.spec.js 3064` B，均 ≤20000 B；未用压缩、未 `--no-verify`、未上调阈值。

---

## 5. 未改清单（mtime 全部为本会话之前的既有时间；本会话改动集中在 20:4x）

| 文件/面 | mtime（既有） | 说明 |
|---|---|---|
| `artifacts/B04/fill.json` | 2026-11-14T17:34:32 | 未回写（仍是 227/84/4） |
| `artifacts/B04/rule-table.md` | 2026-11-14T17:34:32 | 未改 |
| `ledger/SCHEDULE.md`（含 `ledger/**`） | 2026-11-10T22:44:15 | 未改 |
| `artifacts/B04/m6-obligations.md` / `m6-obligations-nong.md` / `m6-obligation-verdict-r1.md` | 19:12 / 19:13 / 19:31 | 852 行判定表两段未改 |
| `src/web/dashboard/labels.js` | 2026-11-14T00:39:34 | 文案一字未改（261/264 断言取真实常量） |
| R1—R6 用例：`tests/integration/crawl/b04-r2-seq90-gate.test.js`(18:06)、`pool-coexistence.test.js`(17:52)、`tests/e2e/dashboard/dashboard-shell.spec.js`(17:52) | — | 未改 |
| SUP 十项用例（`task-sup.spec.js` / `results-*.spec.js` / `scheduler.test.js` 等） | — | 未改 |
| 5 seq 登记：`artifacts/B04/evidence/open-deferred.md`(18:00)、`m6-closeout.md`(18:08) | — | 未改（253 仍 OPEN_DEFERRED） |
| `AGENTS.md` | 2026-11-10T22:44:41 | 未改 |
| `HANDOFF.md` / `PLAYBOOK.md` | 既有 M | 本会话未触碰 |

- 本会话实际改动仅：`src/web/dashboard/task-state.js`、`src/web/dashboard/TaskFailureTimeline.vue`、`tests/unit/web/task-state.test.js`、`tests/e2e/dashboard/task-page.spec.js`、`tests/e2e/dashboard/task-scroll.spec.js`、`tests/e2e/dashboard/task-notes.spec.js`（新建）、`artifacts/B04/m6-sweep.md`、`artifacts/B04/m6-fix-r1.md`（本报告）、`dist/web/**`（build 产物）。
- `artifacts/B03/screenshots/**` 的变动为 `proof.js` 全局 auto fixture（`shotAfterEach`）跑 e2e 的副作用，非交付物、非产品改动（与一审 §5 同一口径）。
- 未删除、跳过、弱化任何既有用例；未把测试改成「只断存在、不断行为」；未 `--no-verify`。

---

## 6. 观察项（本轮只记不修）与第 2—5 项逐条表态

**观察项：** O-01（199 两账口径）、O-02（体积机检命令扩展名口径）、O-03（pinyin-table.json 未入 git）、O-04（625 depends 同步）、O-05（261/264 提示加 testid，本轮已用既有 `task-detail-notes` 且未重复加）、O-07（SUP-04 承接指针）、O-08（53 项审计「4/3」定义）、O-09（全量 e2e——本轮已补跑 228 passed）、O-10（5 seq 索引两处维护）——均不在本轮范围，未修。O-06 已按 §五 做证据列标注。
顺手发现：`m6-sweep.md` §风险提示表仍写「261、264、285、307 … 点名证据偏弱」，本轮已补点名用例但该历史章节按 §五「其余行不得改动」未动，建议回填时一并更新（不属本轮阻断）。

**第 2—5 项逐条表态（每项改法自证不违反）：**

- **第 2 项（模块化／≤20 KB）**：`timelineKey` 落在纯状态机 `task-state.js`（领域可脱离 UI，unit 直跑），组件只消费键结果，依赖单向；新建 `task-notes.spec.js` 按「标签义务」功能边界独立成文件（与既有 `task-*.spec.js` 按功能拆分同构），非同类重复面；全部涉及文件 ≤20000 B、钩子 `count=0`。
- **第 3 项（禁止补丁套补丁）**：展开键只有 `timelineKey(e)` 一个权威实现，组件 4 处统一调用；未改 `orderTimeline`、未给合并条目改 `id`、未新增第二套合并逻辑、未在组件再判 `merged`、未用覆写/旁路/兼容层；`toggleEvent`/`eventAfterNewEvent` 语义不变，只换键的产生方式。
- **第 4 项（不给不存在的东西加判定）**：`timelineKey` 有真实调用方（组件 4 处 + unit 307 + e2e 307）；261/264/285 均断真实渲染文本/几何量，非「只断存在」；未写不可达分支、未加无调用方公开面、未重复校验上层已保证的不变量。
- **第 5 项（良好修改空间／单一表示）**：`timelineKey` 单点定义、多处消费，改法只动 2 个源文件 + 4 个测试文件 + 1 张表，无牵连扩散；标签事实唯一权威仍是 `labels.js`（测试取 `Object.values(TASK_TERMS)`/`TASK_SHORT_NOTE` 常量比对，`grep` 字面量 0 命中），未复制第二份文案；展开键格式不在组件内另存一份。

---

FIX: 4/4 已关闭
