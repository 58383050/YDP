# B04 · M3+M4 整改 r11 —— 交付报告（收尾专用：只验收 + 出报告）

> 一审 r9 `m3m4-fix-review-r9.md` FAIL/2（E01 两把序、E02 revisited 被压成未知）。本轮只核 + 跑一遍 gate + 出报告。边界：未改既有报告/`ledger/`/`_intake/`/`sources/`；未 `git add/commit`、派 agent、读旧链/tag。

## §1 候选哈希前后（`node D:/tmp/srfixhash3.cjs | tail -1`，83 件）

```
改前（r9 审前/审后、r10 收尾基线 fix-review-r9.md:23-25 / srfix-r10.md:357）  TOTAL_BYTES=645385 FILES=83 MISSING=0
改后（本轮实跑）                                                                TOTAL_BYTES=645399 FILES=83 MISSING=0
```
差 `+14 B`＝83 件内 4 源文件编辑净字节（§5）；`FILES/MISSING` 不变。83 件外补核：`task-event-repository.js` 3541 B、`page-facts-backfill.test.js` 11306 B、探针归档 3 件。

## §2 两条缺陷：改前复现 → 根因 → 改法 → 改后

### FR9-E01（两把序 / 结算层时间戳猜测）
- **改前复现**（`fix-review-r9.md:94-99,109-111`）：
```
$ node --test D:/tmp/r9-e02-ordering.mjs
SAME_MS_RESULT totalKnown=false（真实 versioned 成功被压成未知）
SKEW_RESULT   totalKnown=true （仅历史行时间戳更晚即臆断已完成）
$ node --test D:/tmp/r9-e02-crossround.mjs
CROSS_ROUND R1 totalKnown=true（R1 只有 pending，更晚 P 行翻成已完成）
```
- **根因 文件:行**（r10）：`settlement.js:23-34` `latestPageFactEvent` 按事件 `id` 定序；`settlement.js:126-131`（改前）`successAfterPending = pendingIsLatest && pVersionRows.some(row => row.created_at > latest.ts)` 按版本行 `created_at` 定序；`settlement.js:112` `listVersions(workId)` 全表读（无 round 过滤、无上界）＝两把序。
- **改法 文件:行**（r11）：`settlement.js:23-34` 只剩 `{kind,id}` 按 `e.id` 单序；`settlement.js:118-124` 删净 `successAfterPending`/`created_at > ts`，只留 `latest.kind==='page_facts_pending' → totalKnown=false`；`:116` 的 `pVersionRows.length===0` N 分支保留。
- **改后命令+输出**（改写探针，见 §6）：
```
$ node --test D:/tmp/r9-e02-ordering.mjs
SAME_MS_RESULT totalKnown=true（成功事实为准 → known；严格> 猜测已删，PASS）
SKEW_RESULT   totalKnown=false（无成功事实绝不判已知；时间戳猜测已删，PASS）
$ node --test D:/tmp/r9-e02-crossround.mjs
CROSS_ROUND R1 totalKnown=false（结算只读事实流，不读 created_at；他轮行不冒充本轮，PASS）
CROSS_ROUND_NEG R1 totalKnown=false（PASS）
$ node --test tests/integration/crawl/page-facts-backfill.test.js → ℹ pass 5 / fail 0（用例①②⑤）
```

### FR9-E02（`revisited` 已核实事实被压成永久未知）
- **改前复现**（`fix-review-r9.md:101-107,130-135`）：
```
$ node --test D:/tmp/r9-e02-revisited.mjs
A_BF={"revisited":1,"versioned":0} EVENTS=["page_facts_pending"]
A_ACTUAL totalKnown=false roundNewPages=null   A_DEFECT=true
D_ROUND newPages=null workCounts={completeWorks:null,partialWorks:null} unknown=1
$ node --test artifacts/B04/evidence/m3m4-srfix-r10-e02-gap.mjs
WORKFACTS={"totalKnown":false,"newPages":null}
```
- **根因 文件:行**：`backfill.js:16`（改前）直调 `admission.admitSourceRecord`、成功 P 页全集不写任务事件；`admission.js:141-151` `revisited` 已核实成功但无持久事实供结算层读 → `totalKnown=false/newPages=null` 永久。
- **改法 文件:行**（r11）：`backfill.js:9` 构造注入 `recordPageFacts`；`backfill.js:22-27` 成功（`record.source==='P' && Array.isArray(record.pages)`，含 versioned/revisited/independent，排除 pagesPending/pages=null）逐条回调；`main.js:107` 组合根 `recordPageFacts → crawlRepo.recordPageFact({...,kind:'page_facts_known',ts:clock()})`；`task-event-repository.js:21-31` 唯一写者，按 `crawl_work` 真实行 JOIN 解析 round/artist/task，无行 `return null`；`engine.js:53-56` pending/known 改走同一 `repository.recordPageFact`；`platform` 未 import `crawl`。
- **改后命令+输出**：
```
$ node --test D:/tmp/r9-e02-revisited.mjs
A_BF={"revisited":1,"versioned":0} EVENTS=["page_facts_pending","page_facts_known"]
A_DEFECT=false（false＝PASS）   A_NEG_RESULT PASS（无成功事实绝不判已知）
B_ACTUAL totalKnown=true roundNewPages=1（PASS）  C_ACTUAL totalKnown=true roundNewPages=0（PASS）
D_ROUND newPages=1 workCounts={"completeWorks":1,"partialWorks":0} unknown=0
$ node --test tests/integration/crawl/page-facts-backfill.test.js → ℹ pass 5 / fail 0（用例③ totalKnown=true/newPages=0/complete；④不写事件仍 unknown）
```

## §3 类级修法自证（换名测试 / 净行数 / 层数）

- **换名测试**：薄包装（换名后逻辑仍成立＝装饰）即不合格。`recordPageFact` 承载三项真实逻辑：`task-event-repository.js:22-28` 按 `crawl_work` JOIN 解析 `crawl_task`、`:29` `if(!task) return null`（不建任务/不预填，第 4 项）、`detail.workId` 同源组装。engine(`engine.js:54/56`)与回调(`main.js:107`)只传 `{workId,source,...}`、**不含 taskId**——换薄包装则补捞侧无 taskId、E02 复发；用例④为可运行证据。→ 换名/去层后逻辑不成立＝**不是装饰**。
- **净行数**（LCS 对齐改前 v1 备份，`D:/tmp/r11-lines.cjs`）：

| 文件 | pre→cur | net | add/del |
|---|---|---|---|
| settlement.js | 153→146 | −7 | +14/−21 |
| task-event-repository.js | 51→67 | +16 | +16/−0 |
| engine.js | 187→175 | −12 | +6/−18 |
| backfill.js | 118→129 | +11 | +12/−1 |
| main.js | 363→363 | 0 | +2/−2 |
| **合计（5 源文件）** | **872→880** | **+8** | **+50/−42** |

  新增回归 `page-facts-backfill.test.js` +182 行（§5 单列）。settlement/engine 只减（删两把序/猜测/第二份自组装）；净增写者(+16)＋回调(+11)有等价删除（engine 删组装 18 ↔ 写者 16＋两调用 6），非叠加补偿层。
- **层数**：无新增分层/台账/表。`recordPageFact` 落在既有 `createTaskEventRepository`（r10 按 20 KB 功能边界拆出的 `task-event-repository.js`），调用面仍 `repository.<method>`（单向 `repository.js → task-event-repository.js`，后者零 import、纯 `{one,all,run}` 注入）；事件仍写既有 `crawl_task_event` 表/`page_facts_pending/known` kind/`detail.workId`，**无第三份表示**。`platform` 不 import crawl、回调经组合根注入不改判定分支。`verify-readers keys=800`（r10=799）＋1 恰为 `createTaskEventRepository.recordPageFact`，`ZERO_READER 0` 证无无调用方面。补捞侧无 taskId＝承载力不足，新增写者是最小职责、非新增机制层。

## §4 gate 实际输出（本轮一次跑，`D:/tmp/r11-gate.cjs`）

```
node --test                                  ℹ tests 834 / pass 833 / fail 0 / skipped 1
src,tests >20000 B                           GT20000_COUNT=0
node tools/verify-batch-plan.mjs             PASS V1–V7
node tools/verify-schedule.mjs               PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04        PASS BATCH-TABLE B04（已实现 98 / 未实现 214 / 待依赖 3）
node tools/verify-readers.mjs                PASS ZERO-READER keys=800
node D:/tmp/srfixhash3.cjs | tail -1         TOTAL_BYTES=645399 FILES=83 MISSING=0
node --test .../page-facts-backfill.test.js   ℹ pass 5 / fail 0
node --test .../page-facts-recovery.test.js  ℹ pass 4 / fail 0
node --test .../page-facts-pending.test.js   ℹ pass 3 / fail 0
node --test .../task-routes-round.test.js    ℹ pass 5 / fail 0
GATE_ANY_RED=false
```
Playwright **本轮不跑**（diff 未触及 `src/web/**`），见 §6。各校验器/用例各跑一次，无红、无重跑。

## §5 改动文件与净行数清单 + `fill.json` 指针

6 文件（改前→改后字节 / 净行）：`settlement.js` 10599→9942 / −7；`task-event-repository.js` 2506→3541 / +16；`engine.js` 9937→9660 / −12；`backfill.js` 6597→7439 / +11；`main.js` 19856→19962 / 0；`page-facts-backfill.test.js` 新增 11306 B / +182。最大 `main.js 19962 B < 20000`。

`fill.json` 指针改动 **7 处 / 6 行**（`POINTER_EDITS_DONE tokens=7 rows=6`，seq 615/621/622/626/630/632），全 `loc`、全 `engine.js`、delta −12。逐条前后值（摘自 `evidence/m3m4-srfix-r11-apply-pointers.txt`）：

| 改前 | 改后 |
|---|---|
| `src/server/crawl/engine.js:88—91`（×2，seq 615/622） | `src/server/crawl/engine.js:76—79` |
| `engine.js:122—131`（seq 615） | `engine.js:110—119` |
| `src/server/crawl/engine.js:94—99`（seq 621） | `src/server/crawl/engine.js:82—87` |
| `src/server/crawl/engine.js:138`（seq 626） | `src/server/crawl/engine.js:126` |
| `src/server/crawl/engine.js:147—159`（seq 630） | `src/server/crawl/engine.js:135—147` |
| `src/server/crawl/engine.js:143—144`（seq 632） | `src/server/crawl/engine.js:131—132` |

自核：`BYTE_SELFCHECK reverse==before OK tokens_changed=7`；`judge_field_diffs=0 notes_equal=true`；`IN_RANGE_CHECK checked=17 over_eof=0`；`POINTER_FINAL PASS`（7/7 落点行文字一致）。3 个 SPAN 指针（seq 635/1033/1038）起点仍有效、未改。`rule-table.md` 只经 `node tools/export-batch-table.mjs B04` 重生成（315 条、已判定 315），`verify-batch-table B04` PASS。

## §6 勘误 + 未验证项/观察项 + 五项逐条表态

**勘误**：`m3m4-srfix-r10.md` 的 `M3M4 SR-FIX R10 DONE closed=4/4` 与「E02 已关闭」结论**以本报告为准**（旧文件不改）；r9 两条阻断由 r11 类级修法关闭。

**未验证项 / 观察项**：
- 未验证：Playwright 本轮不跑（diff 未触及 `src/web/**`）；同会话上一轮已跑 `153 passed (1.9m)`、`E2E_EXIT=0`、`BUILD_EXIT=0`（`evidence/m3m4-srfix-r11-{build,e2e,e2e-exit}.txt`），已知 `task-scroll.spec.js:132` 抖动为非产品 flake，本轮不冒充绿灯。
- 观察：3 条 r9 探针按诚实语义改写（原件归档 `evidence/r9-e02-*-pre-r11.mjs`，改写版注入组合根 `recordPageFacts`、新增「无成功事实绝不判已知」负断言）；§2 命令同名但断言语义不同，未删探针绕过。
- 观察：`task-event-repository.js:25` JOIN 已保证「无任务行即无结果」，任务行缺失（该轮已收口）非可达独立分支，无需另建分支。
- 观察：按 AGENTS.md 第一段，本批 ① 已交付 seq 有证据 ② gate 全绿 ③ 未交付 seq 有归属三项齐；G 行终态随第二段统一执行，本报告不逐行复判。
- `git status --short -- src tests`：无 TODO、无注释掉的旧代码、无临时半成品；六处代码事实均仍在（settlement `:23-34/:118-124`、task-event-repository `:21-31`、engine `:53-56`、backfill `:9/:22-27`、main `:107`、新增回归测试）。

**五项逐条表态**（文件:行 + 命令 + 实际输出）：
1. **功能完整**：两条阻断改前/改后命令+输出（§2）；新增回归 `pass 5/fail 0`；gate 全绿 `GATE_ANY_RED=false`。
2. **模块化**：领域脱离 UI 的 `node --test` 全绿 `834/833/0/skipped 1`（§4）；依赖单向（`platform` 不 import crawl，`main.js:107` 注入）；`GT20000_COUNT=0`。
3. **禁止补丁套补丁**：唯一写者 `task-event-repository.js:21` ＋ 唯一判读者 `settlement.js:23-34/118-124`；删净时间戳猜测（本轮 grep `successAfterPending|created_at >` 在 `src/server` 0 命中）；engine 与补捞共用同一写函数、无第二份 `appendTaskEvent` 组装。
4. **禁止给不存在的东西加判定**：`recordPageFact` 无真实行 `return null`（`:29`）、不建任务/不预填；`verify-readers ZERO_READER 0`；负断言 `A_NEG_RESULT PASS`。
5. **必须留下良好的修改空间**：净 +8 行（5 源文件）＋新增回归单列；同一事实单一表示（一条 `crawl_task_event` 事实流按 `id` 定序）；指针只改 7 处 `loc`、`judge_field_diffs=0`。

M3M4 SR-FIX R11 DONE closed=2/2
