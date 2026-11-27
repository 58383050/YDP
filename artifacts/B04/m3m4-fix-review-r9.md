# B04 · M3+M4 整改 r10 —— 施工一审 r9（换席接手，只读仓库）

> 本席为「席位顺序消耗」接手席位。上一席 `workbuddy-intl4` 跑 r1—r8，r9 派单触发 `429 usage exceeds frequency limit`，未产 r9 报告、未改工作树。本席不依赖上一席会话记忆，全部结论以仓内文件 + 本席独立复跑为准；本文件沿用编号 `r9`，不另起编号。
> **只读边界**：本轮只写本文件。未改 `src/`、`tests/`、`tools/`、其它 `artifacts/`；未 `git add/commit/stash/checkout`；未派 agent。独立探针写在仓库外 `D:/tmp/`（`r9-e02-revisited.mjs` / `r9-e02-ordering.mjs` / `r9-e02-crossround.mjs` / `r9-anchor-verify.mjs`），非本仓文件。

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**判法**：按件判——不因二审 r4 `FAIL/4` 就从紧，也不因 r10 `closed=4/4` 声明充分就从宽。判据不是报告自洽：回 `G_CURRENT_EFFECTIVE_CLEAN.json:1322`（G-CAND-212）、`:1326`（G-CAND-213）、`:2396`（G-CAND-329）原件核。上一轮 `m3m4-fix-review-r8.md`（PASS/0）已被二审推翻，**不据它放行**。

---

## §0 候选一致性与 gate 总表

### §0.1 候选字节身份（前后各一次）
```
$ node D:/tmp/srfixhash3.cjs | tail -1     # 审前
TOTAL_BYTES=645385 FILES=83 MISSING=0
$ node D:/tmp/srfixhash3.cjs | tail -1     # 审后（写完本文件后复跑）
TOTAL_BYTES=645385 FILES=83 MISSING=0
```
与主控基线 `TOTAL_BYTES=645385 FILES=83 MISSING=0` 一致，前后未变（本报告在 `artifacts/` 下，不属 83 件集合）。

**补核两件新文件（不在 83 件内，本席单独核存在性 + 字节 + 哈希）**：
```
src/server/crawl/task-event-repository.js      2506 B  sha256=fab09bdd7843edfbe0ec4577845b2be7e20fe35a045f47992a841ba50789841a
tests/integration/crawl/page-facts-recovery.test.js  7422 B  sha256=c0c15b0951a9f5602ec9f88cc61a839b260d6093147a2ebc6479d237a41db3c4
```
两件真实存在、均 `?? ` 未跟踪（与 `git status` +2 行吻合）。r10 §0 已声明 83 件清单不覆盖这两件；本席补核如实登记，非缺陷。

### §0.2 `git status --short -- src tests`
审前 65 行、审后 65 行（复审后 `wc -l` 实测 65），逐项一致。二审 r4 记 63 行是 r9 候选；r10 新增上述 2 件未跟踪文件 → 65 行，增量可解释，非候选漂移。

### §0.3 全 gate（本席实跑）
| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量单测 | `node --test` | `tests 829 / pass 828 / fail 0 / skipped 1`，`NODE_TEST_EXIT=0` |
| 体积机检 | src,tests `>20000 B` | `COUNT_GT_20000=0` |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=799` |
| E01/E02 基线 | `node artifacts/B04/evidence/m3m4-srfix-r10-e01e02-baseline.mjs` | `RECOVERY_OBSERVED {"totalKnown":true,"newPages":1,...}`；`tests 2 / pass 2 / fail 0` |
| E02 回归 | `node --test tests/integration/crawl/page-facts-recovery.test.js` | `tests 4 / pass 4 / fail 0` |
| r9 N/D/U | `node --test tests/integration/crawl/page-facts-pending.test.js` | `tests 3 / pass 3 / fail 0`（与 `task-routes-round.test.js` 合跑 `8/8`） |
| E02 缺口 | `node --test artifacts/B04/evidence/m3m4-srfix-r10-e02-gap.mjs` | `WORKFACTS={"totalKnown":false,"newPages":null}`、`1 passed` |
| Playwright | `node .../@playwright/test/cli.js test --workers=1`（补 `PATH`） | **2/2 全量均 `152 passed` + `1 failed`（`task-scroll.spec.js:132` 30s 超时）；隔离跑该 spec `10 passed`** |

**E2E 未绿须如实登记**：r10 §5 报 `153 passed / E2E_EXIT=0`，本席 2 次全量复跑均命中 `:132` 超时（非绿），隔离该 spec 全绿。此为 r8 §6 / 二审 r4 `O02` 已登记的**已知抖动项**（非产品缺陷），但本席**无法复现 r10 声称的干净 153/0**——此为证据差异，列入 §观察项，不单计阻断。webServer 经 Git Bash 拉起时报 `'node' 不是内部或外部命令`（cmd.exe PATH 缺 node，mojibake），须 `PATH="/c/Program Files/nodejs:$PATH"` 才能跑，属环境噪音。

---

## §1 必判 1 — E01 `ensureSource` 是否真关闭且口径站得住 → **PASS（口径成立）**

**二审反例复跑**（`M3M4-SR4-E01: historical P + current Y must not crash`）：
```
$ node artifacts/B04/evidence/m3m4-srfix-r10-e01e02-baseline.mjs
✔ M3M4-SR4-E01: historical P + current Y must not crash
✔ M3M4-SR4-E02: successful backfill resolves pending facts in open round
ℹ tests 2 / pass 2 / fail 0
```
`TypeError: Cannot set properties of undefined (setting 'dupPages')` 已消失；真库用例 `page-facts-recovery.test.js:33-73` 断言 `snap.sources.P.dupPages===1`、Y 三项 0、三项合计 1、不崩。

**[选择](c) 判定 —— 是「真实事实」，不是「造了一个本轮不存在的来源卡」**：
- `dupPages=1` 来自 `facts.pages` 的真实页事实：`settlement.js:80-83` 以 `pages_response` 行定可信页属主 P，该页带 `md5_equal` 跨来源归同证据 → `duplicate`。G-CAND-212（`:1322`）「三项须互斥，**以可信页身份及现有去重证据为准**」要求该数归 P；G-CAND-329（`:2396`）「P来源原有真实…去重…指标…均须在适当详情中保留、可读、可核对，不能…丢弃或隐匿」要求数不丢。方案 (a) 记到 Y＝归属失真，(b) 丢弃＝违反 G-CAND-329，故 (c) 是唯一合规解。
- `checked/retained=0` 是「本轮该来源 0 登记行」的真实事实：`counters.js:12-16` `checkedStat`＝本轮登记行去重、`:22-26` `retainedCount`＝登记减先前登记。本轮 `bySource` 仅含 Y（P 无登记行），故 0 是可核实的确定值，**不是「未知/不可确认伪造为 0」**（G-CAND-329 前半禁的是后者）。
- **S04 per-source 卡片语义**：卡位是固定的（`task-view.js:120` `SOURCE_KEYS.map(... ?? null)` 对每个来源恒渲一张卡），`ensureSource` 只是把本会显示 `null` 的 P 卡 `dupPages` 填成实测 1，并非「新造一张本轮不存在的卡」。观察：该卡同时呈现「本轮 0 登记」(checked=0) 与「历史页属主的去重数」(dupPages=1) 两种口径，读感上需理解跨来源归同语义——这是 G-CAND-212/329 既有设计，**非本轮新缺陷**，列入观察项。

**`ensureSource` 只由真实页事实驱动、未变成「预填全部来源」**：`counters.js:125`（pending 页）、`:129`（`pagesBySource`，来自 `state==='new'` 的真实页）、`:130`（`dupPagesBySource`，来自 `state==='duplicate'` 的真实页）三处调用点全部迭代 `facts.pages` 实测页；登记来源初始化在 `:60-76` 只遍历 `bySource`。无任何「遍历全部可能来源」的预填路径。✓

**结论**：E01 真关闭，`[选择](c)` 口径站得住。

---

## §2 必判 2 — E02 是否真关闭、两把序是否第二套口径、会不会判错 → **FAIL（新发现缺陷 R9-E01）**

**先给 r10 修好的部分（如实）**：`M3M4-SR4-E02` 反例（versioned 补页）现 `RECOVERY_OBSERVED {"totalKnown":true,"newPages":1}`，`page-facts-recovery.test.js` 4 条、`page-facts-pending.test.js` N/D/U 3 条全绿。二审 r4 那条**具体反例**确已翻绿。

**但 E02 未真正关闭**。r10 把「本轮该 work 的 P 页事实」判据拆成两处、两套序：
- `settlement.js:23-34` `latestPageFactEvent`：按**事件 `id`** 定序取最新 `page_facts_pending`/`page_facts_known`，返回 `{kind, id, ts}`（`ts`＝engine 的 `clock()`）。
- `settlement.js:127-128` `successAfterPending = pendingIsLatest && pVersionRows.some(row => row.created_at > latest.ts)`：按**版本行 `created_at`**（admission 的 `now()`）与事件 `ts` 比大小定序。
- `pVersionRows` 来自 `settlement.js:112` `listVersions(workId)`，而 `versions.js:10-14` 是 `SELECT * FROM work_version WHERE work_id = ?` **无 round 过滤、无时间上界**。

r10 §2.3 自证「收敛为**一条**按 `id` 定序的事实流…**同一事实只一种表示**」、§2.9「把…两套不对齐表示**收敛成一条**…事实流」；但 §2.9 同句又写「一条按 `id` 定序的事实流 **+ 一个版本行时间比较**」——**§2.3 与 §2.9 自相矛盾**：实现里仍有两套表示、两把序（`id` 与 `created_at/ts`）。这正是二审 r4 E02 指认的根因「一次性事件 + 版本行两套互不对齐的表示」未被根除，只是换了形式。

**本席独立复跑证明两把序互相判错**（真 `:memory:` 库 + 真实 `engine.executeTask → admission` 链，仅注入时钟，不 Mock 产品逻辑）：

```
$ node --test D:/tmp/r9-e02-ordering.mjs
SAME_MS pendingTs=1700000000000 versionCreatedAt=[1699999995000,1700000000000] bf={"versioned":1}
SAME_MS_RESULT totalKnown=false（真实成功已发生却因 created_at==pending.ts 被严格>排除 → 已核实事实被压成未知）
SKEW   pendingTs=1700000000000 versionCreatedAt=[1700000005000] bf=null
SKEW_RESULT   totalKnown=true （仅历史行时间戳更晚即臆断成功 → 违反 G-CAND-329 不可确认不得伪造已完成）
```
```
$ node --test D:/tmp/r9-e02-revisited.mjs   （同一时钟 clock=now=NOW，无注入钟差）
B_BF={"revisited":0,"versioned":1}  B_ACTUAL totalKnown=true roundNewPages=1   ← r10 修好的 versioned
C_EVENTS=["page_facts_pending","page_facts_known"]  C_ACTUAL totalKnown=true roundNewPages=0  ← engine 同轮 U 型
A_BF={"revisited":1,"versioned":0} EVENTS=["page_facts_pending"]
A_ACTUAL totalKnown=false roundNewPages=null workCounts={completeWorks:null,partialWorks:null} unknown=1
A_DEFECT=true
```
```
$ node --test D:/tmp/r9-e02-crossround.mjs
CROSS_ROUND versions=[{"created_at":1700000010000},{"created_at":1700000010000}] events=[{"ts":1700000000000,"kind":"page_facts_pending"}]
CROSS_ROUND R1 totalKnown=true（R1 只有 pending，却因更晚写的 P 行被臆断成功）
```

判读（严格区分可达性，不从紧）：
- **SAME_MS（生产可达）**：`clock` 与 `now` 同为 `Date.now()`（`main.js:69`、backfill 默认 `now=Date.now`）。一次真实 `versioned` 成功（`bf.versioned:1`、新页 `h1` 已插行）落在与 pending 事件同一毫秒 → `created_at === pending.ts` → 严格 `>` 排除 → `totalKnown=false`。**已核实事实被压成未知**。r10 §2.4 自认该取舍（「同刻度内…不臆断成功，故取严格大于」），但既承认就不得以「已收敛」自证。
- **SKEW / CROSS_ROUND（结构证据，可达性受限，如实标注）**：均需注入 `now` 相对 `clock` 前移；生产两钟同源，纯钟差场景不可直接复现。但两者证明**同一结构性缺陷**：`pVersionRows.some(created_at > ts)` **无 round 限定、无上界、无 `page_facts_known` 对应**——只要一条 `created_at` 更晚的 P 版本行存在（`versions.js:10-14` 跨轮返回全部行，真实更晚轮的 `Date.now` 天然满足），即可在**事件流仍只显示 pending** 时把 `totalKnown` 翻成 `true`。这直接违反 G-CAND-329「不存在、未知、不可确认…不得伪造为…已完成」，并与 `settlement.js:105` 自身注释「历史 P 行不得冒充本轮可核实」相悖（此处是更晚行冒充本轮成功）。CROSS_ROUND 探针因 `clock` 固定、`ensureStartupRound()` 幂等（打印 `r1.started_at===r2.started_at===1700000000000`）未造成真正两个 round，本席**如实降级**为「更晚写入的版本行」证据，不冒充「跨轮实测」；但 `listVersions` 无 round 过滤是源码事实，跨轮行的效果同源。

**`page_facts_known` 本体判定**（必判 2 后半）：它是**同一事实流的第二个取值**、不是第二份台账——唯一写者 `engine.js:62-68`（`record.source==='P' && Array.isArray(record.pages)`）、唯一判读者 `settlement.js:29`、同一 `crawl_task_event` 表、`detail.workId` 同键，与 `page_facts_pending` 共处一条 `id` 序流。**进 `crawl_task_event` 不污染用户时间线**：`task-view.js:81-82` `.filter(e => e.kind !== 'pair' && e.kind !== 'page_facts_pending' && e.kind !== 'page_facts_known')` 三者同排除；二审 r4 §3 运行时投影 `visibleEvents=[]` 亦已证。此项本身合规。

**但是**：正因 `page_facts_known` 是权威事实流，r10 却在 backfill 成功路径上**不写它**（`backfill.js:16` 直调 `admission.admitSourceRecord`、无任务事件），转而在结算层加 `created_at > ts` 的**时间戳猜测**去补偿。r10 §2.7 自己写明根因修法是「须在 `admission`/`backfill` 这条生产路径上把『本轮该 work P 成功取得页全集』落进与 `engine.processRecord` 同一事实流（`page_facts_known`）」，并称「本轮**不为关闭阻断而在结算层加猜测/兼容分支**」——**实现与自证相反**：`successAfterPending` 正是结算层的猜测/旁路。这是第 3 项（旁路/后置补偿未做类级修法）与第 5 项（两套表示）问题。详见 §3 缺陷 R9-E01。

---

## §3 必判 3 — §2.7 `revisited` 缺口按件判 → **FAIL（新发现缺陷 R9-E02）**

**事实复跑**（r10 自带 `e02-gap.mjs` + 本席 `r9-e02-revisited.mjs` A/D）：
```
$ node --test artifacts/B04/evidence/m3m4-srfix-r10-e02-gap.mjs
WORKFACTS={"totalKnown":false,"newPages":null}   GAP_CONCLUSION=un-orderable-from-existing-facts
$ node --test D:/tmp/r9-e02-revisited.mjs
A_BF={"revisited":1,"versioned":0}  （页全集已成功取得、页集合与历史一致）
A_ACTUAL totalKnown=false roundNewPages=null  A_DEFECT=true
D_WORKCOUNT=2 PER_WORK_TOTALKNOWN=[false,true]
D_ROUND newPages=null workCounts={completeWorks:null,partialWorks:null} unknown=1
```

**判定：是「已核实事实被压成未知」，不是可放行的「诚实保守」**：
- `runBackfill` 返回 `revisited:1`（`backfill.js:20`）＝本轮**确已成功取得并核实**页全集（`admission.js:139-142` `provenByFacts` 逐页比对成立才返回 `revisited`）。这是一个已发生的、可核实的成功事实，不是「未知/不可确认」。把它永久报成 `totalKnown=false / newPages=null`，正是 G-CAND-329（`:2396`）「**所有数字必须真实且口径准确**」、P 来源「去重及其他已 Locked 抓取/收录指标…均须保留、可读、可核对，不能…隐匿」的**另一半**被违反；G-CAND-213（`:1326`）「完整状态按本轮处理结束时该 PID 所有应收录图片页是否齐全判定」在页全集已取齐时应可判 `complete/newPages=0`。
- r10 的「诚实保守、未知不以 0 代」只对**结算层只读视角**成立：该层确实没有持久化的成功事实可定序。但**缺的是生产写者**（r10 §2.7 自认「是记录层的生产写者缺口」），不是数据本身未知。以「读不到」为由把「已核实」压成「未知」，并把 §2.8 判「**已关闭**」、报告末行判 `closed=4/4`，是**声明与实现失真**（与二审 r4 E03 处罚的「整改报告一条等价性声明与实际行为不符」同类）。
- 影响面（如实、不过度上纲）：D 探针显示 1 个 revisited work + 1 个本轮真实新增 1 页的 work → 整轮 `newPages=null / workCounts=null`。本席核对 `counters.js:140-148`（r3 E6 单一表示）确认「任一 work 不可核实则整轮汇总 null」是**设计内的保守口径**，不单独计为独立缺陷；但它量化了该缺口的**严重度**：单个 work 的写者缺口把整轮已可核实的数字一并隐匿，非「仅一行如实未知」。

**归属（必判 3 明确要求，不许只写「如实登记」就放行）**：
- r10 §2.7 的归属是**散文**（「该缺口落在准入/回补链…生产写者缺口」、gap 脚本 `attribution=work-scoped page-fact fact on admission/backfill path`），**未落到账目机器可读的 `@Bxx`，且 r10 §6 明示「本轮未改动任何 seq 的判定字段」**——即该缺口**没有被登记为 E02 的未闭欠账/待依赖**，反而被判「已关闭」。
- 账目中**已有**该缺口的正确归属，本席据实指认：
  - `artifacts/B04/fill.json:145`（seq 138 `loc`）：「缺本轮联网取得事实载体：`work_version.created_at` 只在内容变化时出新行，`admission.js:141—143` 的 **revisited 不落任何行**…**需抓取侧写入本轮取得事实（去向 @B05/B06）**」——与 §2.7 根因逐字对应；
  - `fill.json` seq 259（`depends=["@B05/B06"]`）、seq 210（`depends=["@B05/B06"]`）：「PID…有可信终止事实后才按实际数量入本轮结果 / 后续合法补抓只计真正新增」；
  - `ledger/SCHEDULE.md:118`「B04-R3 seq 594（**归属 B02**）」、`:82`「B02-02 来源可用性、版本、标签与元数据更新〔seq 594-613〕」——生产写者 `admission`/`backfill`（GM-012 seq 594）属 **B02** 作业面。
- **结论**：该缺口应归属 **@B05/B06（seq 138 / 259 / 210 的「本轮联网取得事实载体 / 结算收敛」欠账）**，生产写者侧归 **B02（GM-012 seq 594 `admission`/`backfill`）**；须把「本轮 P 成功取得页全集」落进 `engine.processRecord` 同一 `page_facts_known` 事实流，之后 `settlement` 判据无需改动即收敛。按 AGENTS.md 第一段③「未交付项逐条有归属（depends 指向 @Bxx，或列入本批欠账清单并写去向）」——**有机器可读归属的待依赖不是阻断项**；但 r10 **既未登记该归属、又宣称 E02 已关闭**，两条都不成立，故本轮不得放行。

---

## §4 必判 4 — E03 证据锚点 → **PASS**

**独立全表 raw 扫描**（本席自写、不复用 r10 工具、不限字段，扫 `fill.json` 全文任意 `test|spec.js:NN`）：
```
$ node -e '<raw full-text scan>'   # D:/tmp 同逻辑见 r9-anchor-verify.mjs
RAW_TOTAL_HITS=113 RAW_DISTINCT=40 RAW_MISMATCH=0
$ node D:/tmp/r9-anchor-verify.mjs
ALL_TEST_POSITION_REFS=113 DISTINCT=40 MISMATCH=0
SPOT seq=131 task-routes.test.js:15 => test('131/260/132 GET /api/dashboard/tasks…
SPOT seq=132 task-routes.test.js:15 => test('131/260/132 …
SPOT seq=208 task-routes.test.js:244 => test('§5.3 S04 只读纪律…
SPOT seq=260 task-routes.test.js:15 => test('131/260/132 …
SPOT seq=260 task-routes.test.js:58 => test('260 完成时刻按真实 updated_at…
SPOT seq=326 task-routes.test.js:196 => test('326/SUP-03 历史轮次按真实开始时间倒序…
```
五处（131/132/208/260/326）+ 第 6 处（260:56→58）指向行**全部是真实 `test(` 声明**，无 `:13`(import) / `:56`(`});`) / `:133` / `:181`(断言) 旧锚点残留。

**`rule-table.md` 只经导出器生成**：本席复刻 `tools/export-batch-table.mjs` 的内存输出（不写盘）与现有表逐字节比：
```
EXPORT_GENERATED_BYTES=868066  EXPORT_ACTUAL_BYTES=868066
generatedSHA256=b3733c96…c4431b28  actualSHA256=b3733c96…c4431b28  identical=true
```
**观察（非缺陷）**：r10 gate.txt 报 `ALL_TEST_POSITION_REFS=116 DISTINCT=43`、另有 `QUOTED_TEST_POSITION_REFS=72 DISTINCT=28`；本席 raw 扫描得 113/40。差异来自计数口径（r10 工具另计引号内引用/不同字段覆盖），**两法均 `MISMATCH=0`**，且 6 处点名锚点逐一核真，故不影响 E03 关闭结论。

**结论**：E03 六处锚点改真、全表 0 失配、导出器字节一致 —— 关闭。

---

## §5 必判 5 — E04 与拆分 → **PASS**

```
$ grep -rn "TASK_STATUSES" src tests          -> (none)          # 删净，无残留
$ grep -rn "listAllTasks"  src tests
  repository.js:120(定义)  settlement.js:25  task-view.js:58    # 真 2 调用方
$ grep -rn "listTasksByStatus(\[" src/server
  engine.js:152 ['failed_retryable']  scheduler.js:57 ['queued','yielding']  :70 ['queued']  :111 ['running','yielding']   # 仅部分状态过滤，无六值全集
$ grep -n "CHECK (status IN" src/server/db/migrations/010_crawl.sql -> :28   # 六值唯一权威在 SQL
```
- **拆分性质**：`repository.js` 改前 19946 B，新增 `listAllTasks()` 后 20252 B 超 20000 → 按 `// ---- crawl_task_event ----` 既有功能边界拆出 `task-event-repository.js`（2506 B，含 `appendTaskEvent`/`listTaskEvents`/`listLatestPairReceipts`/`hasSuccessfulPairReceipt` 四方法＝单表读写 + 逐对回执聚合，方法体逐字沿用）。**是按功能边界拆分，非纯搬运命名空间 / 非造新层**：`repository.js:7` import、`:152-153` `...createTaskEventRepository({ one, all, run })` 组合回既有 `repository` 对象，**全部 `repository.<method>()` 调用面零改动**。依赖单向：`repository.js → task-event-repository.js`，后者零 import（纯 `{one,all,run}` 注入），无环。
- **verify-readers 798→799**：读 `tools/verify-readers.mjs:295-316` 确认 `keys=<n>`＝`produced.length`（扫描到的导出键总数），`PASS ZERO-READER` 的条件是 `zero.length===0`（无任何零读者导出）。+1 恰为新增导出 `createTaskEventRepository`，其读者为 `repository.js:7/:153`。**未引入新的无调用方面**（`zero.length=0` 即证）。

**结论**：E04 关闭；拆分合规、调用面零改动、依赖单向、读者齐备。

---

## §6 必判 6 — 不回归 → **PASS**

```
$ node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs
G_CAND_212 new=2 dup=2 pending=1  THREE_SUM=5  MUTEX_OK=true   （两次 S1/S2 均一致）
$ node --test tests/integration/crawl/task-routes-round.test.js tests/integration/crawl/page-facts-pending.test.js
✔ 259/E01 N：无历史行 + 本轮取页失败 → totalKnown=false、newPages=null
✔ 259/E01 D：有历史 P 行 + 本轮取页失败 → totalKnown=false（历史行不冒充可核实）
✔ 259/E01 U：有历史 P 行 + 本轮取页成功内容未变 → totalKnown=true、newPages=0
ℹ tests 8 / pass 8 / fail 0
```
G-CAND-212「新增 2 / 已重复 2 / 待确认 1、三项互斥」成立；两挂账（`newPages` 0/null 两情形、`pendingPages` 按属主，`task-routes-round.test.js:85/:124/:130/:132`）由 8/8 绿覆盖。E01 的 `ensureSource` 未改 `classifyPidPages`（`settlement.js:50-59`）与页态判据（`settlement.js:72-90`），三项互斥未被绕过。

---

## §7 必判 7 — 候选一致性与全 gate → **PASS（E2E 例外见 §0.3 / 观察项）**

§0 已列：前后哈希 `645385/83/0` 一致、两件新文件补核、`git status` 65=65、`node --test 829/828/0/1`、体积 `COUNT_GT_20000=0`、四校验器全 PASS、`verify-batch-table B04` PASS、E01/E02 基线 2/2、recovery 4/4、N/D/U 3/3、gap 1/1。唯一未绿为已知 E2E `:132` 抖动（如实登记，不计产品缺陷）。

---

## §8 必判 8 — 五项逐条表态

| 最高要求 | 判定 | 依据 |
|---|---|---|
| 1. 功能完整与可运行证据 | **不成立** | E02 未真正关闭：`successAfterPending` 两把序实测判错（§2 SAME_MS/SKEW/CROSS_ROUND）；§2.7 revisited 已核实事实被压成未知且宣称「已关闭」（§3）。G-CAND-212/213/329。 |
| 2. 模块化与 20 KB | **成立** | `COUNT_GT_20000=0`；`:memory:` 库可脱离 UI 跑通全链；`task-event-repository.js` 功能边界拆分、依赖单向、调用面零改动（§5）。 |
| 3. 禁止补丁套补丁 | **不成立** | r10 §2.7 自认根因修法（在生产写者落 `page_facts_known`）却未做，改在结算层加 `created_at > ts` 猜测/旁路补偿写者缺口；§2.9 自证「不为关闭阻断在结算层加猜测」与实现相反。E01 `ensureSource` / E04 删 `TASK_STATUSES` 本项为根因消除，合规。 |
| 4. 禁止给不存在的东西加判定 | **本轮所核面成立（存疑并入 R9-E01）** | `ensureSource` 仅由真实页事实驱动、`page_facts_known` 有写有读、`listAllTasks`/`createTaskEventRepository` 有真实读者（`verify-readers` 零读者=0）。但 `successAfterPending` 对「并非本轮成功、仅 `created_at` 更晚的版本行」加「已成功」判定，属无可靠依据的判定，并入 R9-E01，不单计阻断。 |
| 5. 良好修改空间 / 单一表示 | **不成立** | 「本轮该 work 的 P 页事实」仍有两套表示、两把序（事件 `id`/`ts` 与版本行 `created_at`），§2.3 称「只一种表示」与 §2.9 自认「事实流 + 一个版本行时间比较」自相矛盾；实测两序互相判错（§2）。 |

第 1/3/5 项不成立，**任一项即阻断** → FAIL。

---

## §9 新发现缺陷（编号、现象、复现、违反项、为何阻断）

### `M3M4-FR9-E01` — E02 未真正关闭：两把序混用构成第二套口径且实测判错（阻断）
- **现象**：`settlement.js:23-34` `latestPageFactEvent` 按事件 `id` 定序，`settlement.js:127-128` `successAfterPending` 按版本行 `created_at > latest.ts` 定序；版本行取 `versions.js:10-14` 无 round 过滤/无上界的全集。r10 §2.3 称「同一事实只一种表示」、§2.9 却自认「事实流 + 版本行时间比较」，自相矛盾；§2.8 判 E02「已关闭」与 §2.7 自认缺口冲突。
- **复现**（本席独立，真 `:memory:` 库 + 真实链）：`node --test D:/tmp/r9-e02-ordering.mjs` → `SAME_MS_RESULT totalKnown=false`（同钟真实 `versioned` 成功被压成未知）、`SKEW_RESULT totalKnown=true`（无成功却臆断已完成）；`node --test D:/tmp/r9-e02-crossround.mjs` → `R1 totalKnown=true`（仅 pending，更晚写入的 P 行即翻成已完成）。可达性：SAME_MS 生产可达（`clock`/`now` 同为 `Date.now`，同毫秒窄竞态）；SKEW/CROSS_ROUND 需注入钟差，作**结构证据**如实降级，不冒充生产实测。
- **违反项**：第 1 项（功能，判错）、第 5 项（同一事实两套表示/两把序）、第 3 项（结算层旁路补偿写者缺口，非类级修法）；G-CAND-329「不可确认不得伪造为已完成 / 数字必须真实且口径准确」。
- **为何阻断**：这是二审 r4 E02 指认的根因（一次性事件 + 版本行两套不对齐表示）换了形式仍在；且产生「伪造已完成」与「已核实压成未知」两类真实误判，非纯理论边角。r10 自认根因修法（在生产写者写 `page_facts_known`）却未做，反而新增结算层猜测——按项目「只接受类级修法、新增机制是屎山信号」的既定尺度，不得放行。

### `M3M4-FR9-E02` — §2.7 revisited 缺口是「已核实事实被压成未知」，仅散文「如实登记」且未按批次/seq 归属（阻断）
- **现象**：`backfill.runBackfill` 的 `revisited` 成功（`backfill.js:20`、`admission.js:139-142` 已核实页全集）不落新持久事实 → `workFacts` 永久 `totalKnown=false / newPages=null`；单 work 缺口使整轮 `newPages/workCounts` 隐匿为 `null`（D 探针，属设计内保守口径，作影响面不作为独立缺陷）。r10 §2.8 仍判 E02「已关闭」、报告末行 `closed=4/4`。
- **复现**：`node --test artifacts/B04/evidence/m3m4-srfix-r10-e02-gap.mjs` → `WORKFACTS={"totalKnown":false,"newPages":null}`；`node --test D:/tmp/r9-e02-revisited.mjs` → `A_BF={"revisited":1}`、`A_DEFECT=true`、`D_ROUND newPages=null`。
- **违反项**：第 1 项（功能完整，G-CAND-213 齐全判定 / G-CAND-329「数字必须真实且口径准确」「均须保留、可读、可核对，不能隐匿」另一半）；必判 3「不许只写如实登记就放行」；AGENTS.md 第一段③「未交付项逐条有归属（depends 指向 @Bxx 或欠账清单写去向）」。
- **归属（本席据实指认）**：**@B05/B06**（`fill.json:145` seq 138「revisited 不落任何行…去向 @B05/B06」；seq 259/210 `depends @B05/B06`），生产写者侧 **B02**（`SCHEDULE.md:118` seq 594、`backfill.js`/`admission.js`）。修法：在 admission/backfill 成功路径把「本轮该 work P 成功取得页全集」写进 `engine.processRecord` 同一 `page_facts_known` 事实流，`settlement` 判据无需改动即收敛。
- **为何阻断**：有机器可读归属的「待依赖」本不是阻断项；但 r10 **既未把该缺口登记进账目 `@Bxx`（§6 明示未改任何判定字段）、又宣称 E02 已关闭 / closed=4/4**，两条皆不成立。声明与实现失真与二审 r4 E03 同类。须在报告改判「E02 部分关闭（versioned）/ 待依赖 @B05/B06（revisited）」并把缺口落到账目指针后，再走完整一审→二审。

> 两缺陷同根（生产写者缺口 + 结算层时间戳猜测旁路），本席分列为两条独立可复现失效面（「判错」与「不收敛 + 误报关闭」），非凑数；整改可按同一类级修法一并关闭。

---

## §10 未验证项与观察项（分列）

**未验证项**
- **U01**：`dist/web` 重建（`npm.cmd run build`）本席未独立重跑；r10 §5 报 `559 modules / built in 14.75s / BUILD_EXIT=0`。派单必判 7 未要求 build，登记为未核，不计阻断。
- **U02**：本席无法复现 r10 §5 的干净 E2E `153 passed / E2E_EXIT=0`；2/2 全量均 `152 passed + 1 failed`。见下 O-E2E。
- **U03**：`srfixhash3.cjs` 83 件不覆盖 2 件新文件（本席已单独补核字节/哈希），覆盖边界沿用 r4 `O01` 口径登记，非缺陷。

**观察项**
- **O-E2E**：`task-scroll.spec.js:132` 30s 超时抖动，2/2 全量命中、隔离 `10 passed`、r8 §6 / r4 `O02` 已登记为非产品缺陷。本席保持观察，不另计阻断；但如实记录「r10 声明的 153/0 本席未复现」这一证据差异，供二审核。
- **O-锚点计数**：r10 `116/43`（另 `72/28` 引号内）vs 本席 raw `113/40`，计数口径不同，两法 `MISMATCH=0`；6 处点名锚点逐一核真。非缺陷。
- **O-两序可达性**：SKEW/CROSS_ROUND 依赖注入 `now` 相对 `clock` 前移；生产 `main.js:69` 与 backfill 默认 `now` 同为 `Date.now`，纯钟差不可直接复现。本席将其定位为「`pVersionRows.some(created_at>ts)` 无 round 限定/无上界」的**结构性证据**，与生产可达的 SAME_MS 分开陈述，不夸大。
- **O-E01 卡语义**：P 卡 `checked=0`（本轮 0 登记）与 `dupPages=1`（历史页属主去重数）同卡，需理解跨来源归同；G-CAND-212/329 既有设计，非本轮新缺陷。
- **O-整轮 null**：`counters.js:140-148`「任一 work 不可核实→整轮汇总 null」是设计内保守口径（r3 E6），本席不把 D 探针的整轮 null 单计为独立缺陷，仅作 §2.7 缺口影响面。

**环境噪音（如实登记，非产品缺陷）**
- **EPERM**：二审 r4 `node --test` 的 `825/391/433` 433 条 `mkdtemp EPERM` 属审核席只读沙箱临时目录权限；本席工作树全量复跑 `829/828/0/1`，未复现 EPERM。
- **mojibake**：Playwright webServer 经 Git Bash 拉起报 `'node' 不是内部或外部命令`（cmd.exe PATH 缺 node），须 `PATH="/c/Program Files/nodejs:$PATH"`；中文用例名在捕获文本呈乱码。属终端/控制台编码，不影响断言。
- **`--workers=1`**：按派单指定；2 次全量 + 1 次隔离如上述。

---

## §11 小结

E01（`ensureSource` `[选择](c)`）、E03（六处锚点 + 导出器字节一致）、E04（`TASK_STATUSES` 删净 + 功能边界拆分）、不回归、gate（除已知 E2E 抖动）**均经本席独立复跑关闭或成立**。但 E02 未真正关闭：r10 以结算层 `created_at > ts` 时间戳猜测旁路补偿生产写者缺口，留下「两把序/两套表示」并实测判错，且把 `revisited` 已核实事实压成永久未知后仍宣称 `closed=4/4`、未按 `@Bxx`/seq 登记归属。第 1/3/5 项不成立。

FINAL: FAIL/2
