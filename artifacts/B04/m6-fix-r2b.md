# B04 M6 施工整改 r2b（接续被终止的 r2）

判据 = 项目最高要求五项原文照抄（见 `D:/tmp/b04-m6-fix-r2.md` 零节）：功能完整／模块化（单文件 ≤20 KB 代码扩展名）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。

规格来源：`D:/tmp/b04-m6-fix-r2.md` 六条 SR-B01…SR-B06。本单只改三处：报告路径改本文件；A 项六文件先核后补缺口；B—F 五项从头做。

## 一、六条逐条

| 编号 | 改的文件:行 | 新用例名:行 | 改前输出 | 改后输出 | 关闭判据 |
|---|---|---|---|---|---|
| SR-B01（seq 307） | `src/web/dashboard/task-state.js:142`（timelineKey 仅合并条目按链）、`:158`（eventAfterNewEvent 承接迁移）；`src/web/dashboard/TaskFailureTimeline.vue:112`（watcher 传 ordered）；`tests/unit/web/task-state.test.js:213/234/246/261`；`:190`（上一轮 307-02 适配新签名） | `tests/unit/web/task-state.test.js:213`「307-09…点A只展开A、点B只展开B」、`:234`「307-07 未展开…不自动展开」、`:246`「307-08 展开链A…链A仍展开」、`:261`「307-10 合并条目再点一次收起」；DOM 侧 `tests/e2e/dashboard/task-page.spec.js:272`（上一轮 307-02 仍绿） | `node --test tests/unit/web/task-state.test.js` → EXIT=1，`ℹ fail 3`（307-09/07/08），`actual: 'chain:c9' / expected: 'event:3'`（见证据 `m6-r2b-B01-before.txt`） | `EXIT=0`，`ℹ tests 20 / pass 20 / fail 0`；DOM e2e `1 passed`（见 `m6-r2b-B01-after.txt`） | 307-09 同链两条未恢复失败各自独立键（点一条只展开一条）；307-02 展开失败→同链恢复合并→仍展开；307-07 未展开不自动展开；307-08 无关链合并不改写；307-10 合并条目再点收起。键只由 task-state.js 产生，组件不复制迁移判定 |
| SR-B02（seq 261） | `src/server/crawl/scheduler.js:94/105`（唯一写者落 `detail.type`）、`src/server/crawl/engine.js:112/180`（两调用点按真实阶段显式传 `'crawl'`）、`src/server/crawl/task-view.js:90`（投影到顶层 `type`）、`src/web/dashboard/labels.js:207/213`（唯一映射 `failureLabel`）、`src/web/dashboard/TaskFailureTimeline.vue:24/136`（失败条目走映射）、`tests/e2e/dashboard/_task-payload.js:49`（载荷补真实类型）、`tests/integration/crawl/task-routes.test.js:90`（键集断言同步） | `tests/e2e/dashboard/task-notes.spec.js:58`「261-09/261-10 四类失败按真实类型选标签：仅封面显示封面下载失败，写盘/原图/收录各显自身类型」 | `npx playwright test tests/e2e/dashboard/task-notes.spec.js` → EXIT=1，`Expected: "function" / Received: "undefined"`，`1 failed / 2 passed`（见 `m6-r2b-B02-before.txt`） | `EXIT=0`，`3 passed`；相关单测/集成 `node --test` 28/28/0（见 `m6-r2b-B02-after.txt`） | 四类失败事件各一条：仅 `cover` 显示「封面下载失败」；`save`/`original`/`crawl` 显示各自真实类型且互不串位；六词/四提示断言不回退；类型按真实失败阶段显式传入，不按 reason 字符串猜 |
| SR-B03（244/249 + SUP-07/12/15） | `src/web/dashboard/task-state.js:204-212`（HISTORY_PAGE_SIZE/historyPageCount/historyPageRounds/historyPageAfterTaskSwitch 纯函数）、`src/web/dashboard/TaskHistory.vue:10`（v-for 改 pageRounds）、`:68-77`（页码条，页数≤1 不渲染）、`:124-140`（pageCount/pageRounds/切任务回第1页）、`:156`（goPage 切页收起展开）、`tests/e2e/dashboard/_task-payload.js:60/170/199`（historyRoundCount 载荷）、`tests/e2e/dashboard/task-sup.spec.js:58/90/144`（SUP-07/12/15 真翻页）、`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:30/49`（seedMany 45 轮 + flipPages 真库翻页） | `tests/e2e/dashboard/task-sup.spec.js:176`「244/249 历史轮次分页：45轮→3页、第3页直达一次到位、切任务回第1页」、`:194`「244/249 页数≤1不渲染页码条」；`tests/unit/web/task-state.test.js:262`「244/249 历史轮次分页：每页20轮…」；SUP-07/12/15 用例名不变、改真翻页 | 改前（临时还原旧渲染路径实跑）：`Expected: 20 / Received: 45`（45 轮全渲染）、`task-history-pager Expected: 1 / Received: 0`（无页码条）、`4 failed / 3 passed`（见 `m6-r2b-B03-before.txt`） | `7 passed`；纯函数单测+集成 `node --test` 25/25/0；任务页/滚动/其他来源 e2e 回归 31/31（见 `m6-r2b-B03-after.txt`） | 45 轮→3 页、每页 20 轮、第 3 页直达一次到位、切任务回第 1 页、页数 1 不出现页码条；SUP-07/12/15 真翻历史页且零写请求/载荷逐字节相等/轮次不增不变；服务端不新增分页参数 |
| SR-B04（SUP-08） | `src/web/dashboard/ResultsPage.vue:147-148`（created 内 pageScrollTop/pendingPageScroll，会话内存、不落 ui_pref）、`:230-238`（load 的 $nextTick 在数据重渲染后才落滚动，避开 loading 塌陷）、`:344-356`（goPage 仅「未访问页」置顶、返回已访问页恢复离开位置）；`tests/e2e/dashboard/results-artist-groups.spec.js:144-157`（SUP-08 补滚动断言，页码改 DOM-click 绕过 Playwright 自动 scrollIntoView） | `tests/e2e/dashboard/results-artist-groups.spec.js:138`「SUP-08 翻页后返回原页，该页此前展开的画师组全部收起」（用例名保持原样，不改不冒充，仅补三段断言） | `npx playwright … -g "SUP-08"` → EXIT=1，`Expected: not 0`，`1 failed`（见 `m6-r2b-B04-before.txt`） | `npx playwright … 3 files --reporter=line` → EXIT=0，`14 passed (7.7s)`（含 SUP-08/09/10/04 回归，见 `m6-r2b-B04-after.txt`） | 只在前往未访问过的页置顶；返回已访问页恢复离开时 scrollTop（＝leftAt 且 ≠0）；G357/G358/G359 与「返回后展开组全部收起」语义不变；SUP-09 重启回第 1 页不变（会话内存、不落 ui_pref，不新建跨重启记忆） |
| SR-B05（E 表分类） | `artifacts/B04/m6-sweep.md:29`（199→未实现）、`:81`（622→未实现，按实际产物）、`:84`（625→未实现）、`:101`（1033→未实现，三段分判）；`:109`（分布统计 34/50/4）、`:115/:119/:123/:125/:129/:137/:143/:149`（差异说明/风险提示叙述同步）、`:172`（FINAL 34/50/4）；四行「建议终态/缺口/判定依据」三列同步 | 机检脚本 `/tmp/m6-r2b-b05-check.mjs`（逐行解析 88 行逐行判定表 + 比对改前快照 84 行不动 + FINAL/分布统计计数一致）；源码级点名证据：199 `rg validDetail src/tests`=0 命中、622 `Grep GM-145/适度失败/阻塞式弹窗/失败状态 src,tests`=0 命中、625 `src/web` 无 rescan 发起方、1033 `createEngine/createGates/routeDiscovery` 仅 3 处定义无生产调用方 | `node /tmp/m6-r2b-b05-check.mjs …` → EXIT=1，`seq 199/622/625/1033 仍为「待依赖 @B05/B06」`，`逐行终态 34/54/0`，`SR-B05-CHECK: FAIL`（见 `m6-r2b-B05-before.txt`） | `node /tmp/m6-r2b-b05-check.mjs …` → EXIT=0，`已实现 34 / 待依赖 50 / 未实现 4`、四行均 `建议终态="未实现"`、`其余 84 行分类不动：改动 0 行`、`SR-B05-CHECK: PASS`（见 `m6-r2b-B05-after.txt`） | 四行按方案 construction-plan.md:720/721 与二审 m6-second-review-r1.md:143-173 如实实判：199/625 本批欠账（去向抓取侧载体／GM-219 右键确认 UI，不写笼统 @B05/B06）；622 按实际产物判 未实现（两项义务无点名用例、TSP 失败状态 UI 未交付）；1033 三段分判均 未实现（B05 相似检索/B06 封面缓存本体未交付，编排落地不改判）。其余 84 行分类不动，FINAL 与逐行一致 |
| SR-B06（seq 243-05） | `src/server/crawl/results.js:12-14`（RESULTS_CALIBER 单一权威口径文字）、`:81`（empty 三项未知态）、`:86-104`（真实 scope 派生：batchId＋唯一真实轮次 roundId＋参与记录数 taskScopes；sources 取 orderSourceKeys(参与去重)，复用 participation 不二次查询）、`:138-147`（overview 落 scope/caliber/sources）；`src/web/dashboard/labels.js:365-375`（RESULTS_META 固定用词唯一出处）；`src/web/dashboard/BatchKpiCards.vue:18-25`（范围/口径/来源 与「最近核实」共占一条 bkc__aux 紧凑辅助行）、`:42-48`（props）、`:65-78`（metaText）、`:165-190`（同类构件样式，不新增整行高度）；`src/web/dashboard/ResultsPage.vue:18-24`（透传三字段）、`:107`（首屏空数据未知态）；`tests/e2e/dashboard/_results-payload.js:20-26`（OVERVIEW 与生产同形） | `tests/integration/crawl/results-routes.test.js:205`「243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值」；`tests/e2e/dashboard/results-kpi.spec.js:242`「243-05 …真实两来源显示三项、空数据显示未知而非 0 冒充」 | `node --test …results-routes.test.js` → EXIT=1、`243-05：overview 须给出真实任务范围 scope`、`actual: undefined`、`fail 1`；e2e `243-05：汇总须显示范围/口径/来源紧凑行`、`Expected: true / Received: false`、`1 failed / 10 passed`（见 `m6-r2b-B06-before.txt`） | 集成 `EXIT=0`、`tests 8 / pass 8 / fail 0`（含 243-05）；e2e `EXIT=0`、`11 passed (7.7s)`（含 243-05，444「不额外展示批次标识」/447 辅助行隐藏/452 外框仍绿）；全套回归 `node --test` 880/879/0、全量 e2e `232 passed`；代码扩展名 `>20000 B count=0`（见 `m6-r2b-B06-after.txt`、`m6-r2b-gate.txt`） | 真实两来源真库夹具：scope.batchId＝真实批次、scope.roundId＝该批次唯一真实轮次、scope.taskScopes＝真实参与记录数（均取自真库，非常量谎称）；sources＝真实参与来源 ['Y','P']；caliber 文案含「按批次可信去重的新增 PID／新增图片，不含原图下载量/请求次数/缓存使用数」。UI 紧凑一行显示三项，空数据显未知文案而非空白/0。scope.batchId 只在载荷不进可见文案，守 444/G465（G_CURRENT_EFFECTIVE_CLEAN.json:3974-3978）不额外展示批次标识；紧凑行与「最近核实」合用既有辅助行、不新增整行高度（实测 batch-kpi 高 97.39 B 与改前一致，画师组 offsetTop 不变），results-session 380 按身份定位与 447 行变矮语义均不回退 |

## 二、红→绿两段实际输出（原样）

### SR-B01 改前（`m6-r2b-B01-before.txt`，节选逐字）

```
ℹ tests 20
ℹ suites 0
ℹ pass 17
ℹ fail 3
✖ 307-09 同链两条未恢复失败各自独立键：点A只展开A、点B只展开B（同一时刻最多一条） (1.1358ms)
✖ 307-07 未展开(null)时同链恢复合并：不自动展开 (0.2331ms)
✖ 307-08 展开链A的失败 → 无关链B恢复合并 → 链A仍展开 (0.236ms)
  AssertionError [ERR_ASSERTION]: 改前未合并失败为 chain:c9 → 本用例红
  + actual - expected
  + 'chain:c9'
  - 'event:3'
```

### SR-B01 改后（`m6-r2b-B01-after.txt`，节选逐字）

```
✔ 307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开 (0.2402ms)
✔ 307-09 同链两条未恢复失败各自独立键：点A只展开A、点B只展开B（同一时刻最多一条） (0.1459ms)
✔ 307-07 未展开(null)时同链恢复合并：不自动展开 (0.1736ms)
✔ 307-08 展开链A的失败 → 无关链B恢复合并 → 链A仍展开 (0.1871ms)
✔ 307-10 合并条目再点一次收起（迁移后的链键可再点收起到零） (0.1254ms)
ℹ tests 20
ℹ pass 20
ℹ fail 0
===== 307-02 DOM e2e（task-page.spec.js:272，改后仍绿）=====
  1 passed (2.7s)
```

### SR-B02 改前（`m6-r2b-B02-before.txt`，节选逐字）

```
  1) [chromium] › tests\e2e\dashboard\task-notes.spec.js:58:1 › 261-09/261-10 四类失败按真实类型选标签…
    Error: 261-09/10：真实错误类型→标签唯一映射须存在
    expect(received).toBe(expected) // Object.is equality
    Expected: "function"
    Received: "undefined"
  1 failed
  2 passed (3.6s)
```

### SR-B02 改后（`m6-r2b-B02-after.txt`，节选逐字）

```
Running 3 tests using 1 worker
[3/3] [chromium] › tests\e2e\dashboard\task-notes.spec.js:58:1 › 261-09/261-10 四类失败按真实类型选标签…
  3 passed (3.8s)
===== 相关单测/集成回归（node --test，EXIT=0）=====
ℹ tests 28
ℹ pass 28
ℹ fail 0
```

### SR-B03 改前（`m6-r2b-B03-before.txt`，节选逐字）

```
Running 7 tests using 1 worker
  1) [chromium] › tests\e2e\dashboard\task-sup.spec.js:58:1 › SUP-07 历史翻页/直达/返回往返10次…
    Locator:  getByTestId('task-history-pager')
    Expected: 1
    Received: 0
  4 failed
  3 passed (1.3m)

===== 244/249 定向（旧渲染路径：45 轮全渲染）=====
    Locator:  getByTestId('task-history-round')
    Expected: 20
    Received: 45
  14 × locator resolved to 45 elements
  1 failed
```

### SR-B03 改后（`m6-r2b-B03-after.txt`，节选逐字）

```
Running 7 tests using 1 worker
[6/7] [chromium] › tests\e2e\dashboard\task-sup.spec.js:176:1 › 244/249 历史轮次分页：45轮→3页、第3页直达一次到位、切任务回第1页
[7/7] [chromium] › tests\e2e\dashboard\task-sup.spec.js:194:1 › 244/249 页数≤1不渲染页码条（不产生无数据页码）
  7 passed (7.1s)
===== 244/249 纯函数单测 + SUP-07/12/15 真库集成（node --test，EXIT=0）=====
ℹ tests 25
ℹ pass 25
ℹ fail 0
===== 任务页/滚动/其他来源 e2e 回归（EXIT=0）=====
  31 passed (12.3s)
```

### SR-B04 改前（`m6-r2b-B04-before.txt`，节选逐字）

```
BUILD_EXIT=0 / TEST_EXIT=1
[1/1] [chromium] › tests\e2e\dashboard\results-artist-groups.spec.js:138:1 › SUP-08 翻页后返回原页，该页此前展开的画师组全部收起
    Error: SUP-08：返回不强制定位到顶部
    expect(received).not.toBe(expected) // Object.is equality
    Expected: not 0
    > 156 |   expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
  1 failed
```

### SR-B04 改后（`m6-r2b-B04-after.txt`，节选逐字）

```
BUILD_EXIT=0 / TEST_EXIT=0
Running 14 tests using 3 workers
[13/14] [chromium] › tests\e2e\dashboard\results-artist-groups.spec.js:138:1 › SUP-08 翻页后返回原页，该页此前展开的画师组全部收起
  14 passed (7.7s)
```

### SR-B05 改前（`m6-r2b-B05-before.txt`，节选逐字）

```
逐行表行数: 88
逐行表终态分布: 已实现 34 / 待依赖 54 / 未实现 0
  seq 199: 建议终态="待依赖 @B05/B06"
  seq 622: 建议终态="待依赖 @B05/B06"
  seq 625: 建议终态="待依赖 @B05/B06"
  seq 1033: 建议终态="待依赖 @B05/B06"
FINAL 行: FINAL: 88/88 已判（已实现 34 / 待依赖 54 / 未实现 0）
  ✗ seq 199 仍为「待依赖 @B05/B06」，不得待依赖，应判 未实现
  ✗ seq 622 仍为「待依赖 @B05/B06」，不得待依赖，应判 未实现
  ✗ seq 625 仍为「待依赖 @B05/B06」，不得待依赖，应判 未实现
  ✗ seq 1033 仍为「待依赖 @B05/B06」，不得待依赖，应判 未实现
  ✗ 逐行终态应为 34/50/4，实为 34/54/0
SR-B05-CHECK: FAIL
```

### SR-B05 改后（`m6-r2b-B05-after.txt`，节选逐字）

```
逐行表行数: 88
逐行表终态分布: 已实现 34 / 待依赖 50 / 未实现 4
  seq 199: 建议终态="未实现"
  seq 622: 建议终态="未实现"
  seq 625: 建议终态="未实现"
  seq 1033: 建议终态="未实现"
FINAL 行: FINAL: 88/88 已判（已实现 34 / 待依赖 50 / 未实现 4）
分布统计行: - **已实现 34 / 待依赖 50 / 未实现 4**（合计 88；SR-B05 整改：199／622／625／1033 四行由「待依赖」如实改判「未实现」本批欠账，其余 84 行分类不动）。
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS
```

### SR-B06 改前（`m6-r2b-B06-before.txt`，节选逐字）

```
命令：node --test tests/integration/crawl/results-routes.test.js
EXIT=1
✖ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值 (22.5665ms)
ℹ tests 8
ℹ pass 7
ℹ fail 1
✖ failing tests:
  AssertionError [ERR_ASSERTION]: 243-05：overview 须给出真实任务范围 scope
    code: 'ERR_ASSERTION',
    actual: undefined,
    expected: true,

命令：npm.cmd run build && npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --reporter=line
BUILD_EXIT=0 / E2E_EXIT=1
[11/11] … 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充
    Error: 243-05：汇总须显示范围/口径/来源紧凑行
    Expected: true
    Received: false
  1 failed
  10 passed (7.7s)
SR-B06-BEFORE: FAIL（scope/sources/caliber 缺位；UI 无紧凑行；空数据无未知文案）
```

### SR-B06 改后（`m6-r2b-B06-after.txt`，节选逐字）

```
命令：node --test tests/integration/crawl/results-routes.test.js
EXIT=0
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值 (21.5129ms)
ℹ tests 8
ℹ pass 8
ℹ fail 0
scope.batchId === 'batch-243'（与真实批次一致）；scope.roundId === round.id；
scope.taskScopes === 2（真实参与记录数）；sources deepEqual ['Y','P']；
caliber 为字符串且含「新增/去重/不含原图下载量/请求次数/缓存使用数」。

命令：npm.cmd run build && npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --reporter=line
BUILD_EXIT=0 / E2E_EXIT=0
[6/11] … 444/445/446/448/451 …（444「不额外展示批次标识」仍绿）
[11/11] … 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充
  11 passed (7.7s)
代码扩展名 >20000 B count=0
SR-B06-AFTER: PASS（scope/caliber/sources 真实落地；UI 紧凑行显示；空数据未知；444/447/380 等既有用例不回退）
```

## 三、gate 实跑输出（原样，全见 `artifacts/B04/evidence/m6-r2b-gate.txt`）

```
[1] node --test                          → ℹ tests 880 / pass 879 / fail 0 / skipped 1   EXIT=0
[2] node tools/verify-batch-plan.mjs    → PASS V1–V7                                      EXIT=0
[3] node tools/verify-schedule.mjs      → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）      EXIT=0
[4] node tools/verify-batch-table.mjs B04 → PASS BATCH-TABLE B04                          EXIT=0
[5] node tools/verify-readers.mjs       → PASS ZERO-READER keys=823                       EXIT=0
[6] npm.cmd run build                   → ✓ built in 13.93s                               EXIT=0
[7] 体积：代码扩展名 >20000 B           → count=0
[8] 定向 e2e（task-scroll/task-page/task-sup/task-notes/results-artist-groups）
                                        → 44 passed (15.1s)                               EXIT=0
[9] npx.cmd playwright test --reporter=line（全量 232）
                                        → 232 passed (1.1m)                               EXIT=0
```

补记（只记不修）：全量 e2e 首跑曾出现 `results-session.spec.js:55`（380）失败——根因是 SR-B06 紧凑行未合用既有辅助行、把 batch-kpi 撑高 23.5px，令 `scrollTop=260` 锚点由 103 退到 102（被 slice(2) 移除）。改法落回 §一 SR-B06「合用既有辅助行、不新增整行高度」，诊断实测 batch-kpi 高 97.39 B 与改前一致、锚点回到 103；复跑全量 `232 passed`。另一次全量首跑的 `dashboard-shell.spec.js:43`（274，`port-monitor-page` 滚动记忆）为并发负载下的偶发失败，单跑 `9 passed`、全量复跑 `232 passed`，属已知「首跑偶发、复跑全绿」，未改动任何用例。

## 四、未改清单

- `artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`、`ledger/**`、`artifacts/B04/m6-obligations*.md`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`：均未写。
- `m6-fix-r2.md`：未创建（报告输出按本单改为 `m6-fix-r2b.md`）。
- `src/web/dashboard/labels.js` 的 `TASK_TERMS` 六词文案、`KPI_LABELS`、`RESULTS_UNKNOWN` 等既有常量：未改，仅在文末追加 `RESULTS_META`。
- 既有用例：未删除、未跳过、未弱化（`task-state.test.js` 的 307 五条、`task-notes.spec.js` 六词/四提示、`results-kpi.spec.js` 444/447/452、`results-session.spec.js` 380/381/382、`task-sup.spec.js` SUP-07/12/15 等全部保持，并新增 243-05 两条用例）。
- `dist`：仅由 `npm.cmd run build` 正常重建，无 `--no-verify`、无手改产物。

## 五、观察项（只记不修）

- SR-B02 观察：`labels.js` 的 `cover`/`original`/`save` 三类映射与 e2e 夹具均已验证，但生产 `engine.js` 现有失败调用点目前只显式传 `'crawl'`；四类真实失败阶段的完整分发属后续批次范围，本批不扩。
- SUP-06/11/13 三行记账滞后（CSV L543/548/550）随最高要求 1 第二段终局勾选一并处理；本批不倒推为单批收口条件。
- 全量 e2e 232 用例在满并发下偶发 1 例滚动记忆类首跑失败、复跑全绿（见 §三补记）；非本批改法引入，本批不改用例、不加等待。

## 六、逐条表态：本批改法不违反第 2—5 项

- **第 2 项 模块化（依赖单向、职责分层、单文件 ≤20 KB）**：范围/口径/来源的真实计算只在 `results.js`（领域层，可脱离 UI 由 `node --test` 直验），固定用词只在 `labels.js`，`BatchKpiCards.vue` 只做呈现、`ResultsPage.vue` 只透传；依赖方向 server→web 单向，无反向 import。七件改动文件最大 `labels.js` 18052 B、`ResultsPage.vue` 17667 B，全仓代码扩展名 `>20000 B count=0`（gate [7]）。
- **第 3 项 禁止补丁套补丁**：`scope/caliber/sources` 只在 `createResults.list` 一处权威产出，`overview` 只此一份；`failureLabel`、`timelineKey`、`historyPage*` 等本批全部改动均落回既有职责文件，未新建旁路/覆写/兼容层，未后置修缮基线。
- **第 4 项 禁止给不存在的东西加判定/校验**：`empty` 分支的未知态、`metaText` 的缺位判空对应真实可达的空数据/首屏状态，非「以后可能」回退；`scope` 取值全部来自真库既有读面（`listParticipation`/`listRoundsByBatch`），未新增无调用方公开面；`verify-readers` 仍 `PASS ZERO-READER keys=823`，无零读者导出。
- **第 5 项 必须留下良好的修改空间**：三项真实来源字段以单一结构下发、UI 以单一 `RESULTS_META` 取词，改口径只改 `results.js` 一个常量、改文案只改 `labels.js` 一个对象；紧凑行合用既有辅助行、不新增整行高度，故画师组 `offsetTop` 与滚动定位语义不变——小改动不牵动布局回归（results-session 380/381/382 全绿）。

FIX: 6/6 已关闭
