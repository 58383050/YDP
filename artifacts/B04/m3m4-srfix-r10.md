# B04 · M3+M4 整改 r10 —— 关闭施工二审 r4 的 4 条阻断

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

每项改法在 §1—§4 各节末「§改法自证」逐条自证不违反第 2—5 项，§8 末尾再逐条表态。

---

## §0 基线、对象、边界、候选一致性

- **唯一对象**：`artifacts/B04/m3m4-second-review-r4.md`，`FINAL: FAIL/4`（`M3M4-SR4-E01…E04`）。四条阻断的现象、行号、实测全部以该报告为准。
- **上两轮**：`artifacts/B04/m3m4-srfix-r9.md`（本轮被审）；`artifacts/B04/m3m4-fix-review-r8.md`（一审 PASS/0 但二审推翻，**未以它为准**）。
- **候选基线**：`node D:/tmp/srfixhash3.cjs | tail -1` → 开工 `TOTAL_BYTES=644347 FILES=83 MISSING=0`（派单登记、r10 开工复跑一致）；收尾见 §9。工具为派单指定的 `srfixhash3.cjs`，旧 `srfixhash2.cjs` 未用。
- **边界遵守**（逐条）：未回退、未 `git stash`、未动任何 `*-review-r*.md`、未改 `m3m4-srfix-r9.md`（只增不改，更正写在本报告 §3.2 记录层）、未 `git add/commit`、未动 `HANDOFF.md`。`rule-table.md` 仅经 `node tools/export-batch-table.mjs B04` 重生成，未手改。`src/tests` 起始的 `M HANDOFF.md` 与大量 B03 截图 `M`/`??` 属既有工作树噪音，本轮未触碰。
- **候选字节覆盖边界（据实登记）**：`srfixhash3.cjs` 是固定 83 文件清单。本轮新增 `src/server/crawl/task-event-repository.js`、`tests/integration/crawl/page-facts-recovery.test.js`、本报告与 `evidence/` 证据**不在该 83 文件集合内**，故 `FILES=83 MISSING=0` 只证明这 83 文件字节身份一致，**不等价于「全仓字节一致」**；新增/未入清单文件以本报告 §4.4 的体积实测与 §5 gate 补足。此为派单指定工具的既有边界，非本轮缺陷。

---

## §1 M3M4-SR4-E01 —— 本轮登记来源不含页属主时聚合直接崩

### 1.1 现象（二审 r4 `:223-258`）

历史 P 已有 p0；本轮仅 Y 经真实 `admission` 的 `md5_equal` 证据归入该 work。二审实测 `registeredSources=["Y"]`、版本事实 `P/pages_response + Y/md5_equal`、`facts.pages=[{page:p0,source:P,state:duplicate}]` → 抛：

```
TypeError: Cannot set properties of undefined (setting 'dupPages')
at metricsFor (.../counters.js:111:74)
at Object.roundSnapshot (.../counters.js:173:62)
at Object.closeIfIdle (.../rounds.js:48:64)
```

本轮 r10 开工基线复现（改前，见 `evidence/m3m4-srfix-r10-e01e02-before-after.txt`）：`✖ M3M4-SR4-E01 ... Got unwanted rejection. Actual message: "Cannot set properties of undefined (setting 'dupPages')"`。

### 1.2 根因

`settlement.js:80-83` `pageStatesFromRows` 对跨来源归同证据按 `pages_response` 行取可信页属主（`source=P`），该来源可能未出现在本轮 `crawl_work` 登记来源中；`counters.js:40` 的 `sources` 键集合却只来自本轮登记来源（`bySource`），`counters.js` 旧 `:111` 无条件 `sources[p.source].dupPages += 1`。r9 把 `pendingPages` 改成按 `p.source` 归属后，`newPages`/`dupPages`/`pendingPages` 三条都走进「按页属主写 `sources[...]`」，而键集合仍是「本轮登记来源」，两者不必同集 → 合法跨来源归并输入即崩。

### 1.3 `[选择]` E01 归属口径（页属主不是本轮登记来源时，这个数怎么记）

三方案（派单列出的 (a)(b)(c)）：

| 方案 | 做法 | 对「新增+已重复+待确认」合计 | 对 per-source 卡片 | 判 |
|---|---|---|---|---|
| (a) 记到 work 本轮登记来源名下 | 把 `P` 属主的 `dupPages=1` 记到 `Y` | 合计仍 1，但**归属失真**：页属主是 P、卡却显示 Y 已重复 1 张 | Y 出现无事实依据的 `dupPages` | 否 |
| (b) 跳过不显示 | 丢弃该数 | **合计丢数**（1→0），违反 G-CAND-329「数字必须真实且口径准确」 | P 无条目，Y 也无，事实消失 | 否（派单明禁「为不崩把数丢掉却不说明」） |
| **(c) 给属主按事实建条目** | 仅为**确有页事实**的属主 P 补一条来源条目，`dupPages=1` 归 P | 合计保持 1，三项互斥不重叠 | P 卡 `dupPages=1`；P 的 `checked/retained=0` 是「本轮该来源 0 登记行」的真实事实；Y 三项均 0，不广播 | **选 (c)** |

依据（回原件，权威顺序 #4，已 Locked）：
- **G-CAND-212**（`G_CURRENT_EFFECTIVE_CLEAN.json:1322`）：「三项须互斥，**以可信页身份及现有去重证据为准**」。该页的可信身份由 `pages_response` 行确定，属主是 P；数应归 P，不得挪到 Y、不得抹掉。
- **G-CAND-329**（`:2396`）：「未知、不可确认不得伪造为 0/成功/已完成；**数字必须真实且口径准确**」。`P.checked=0/retained=0` 不是伪造（本轮 P 确无登记行），而 `P.dupPages=1` 是实测事实；不丢数、不广播。

`[选择](c)` 落在既有职责内：`sources` 本就是「本轮有事实的来源 → 指标」映射，属主有页事实即应有一条，取值全部来自 `facts.pages` 这一份页级事实，**不预填全部可能来源**（派单禁止：无事实来源的空条目）。替代方案 (a)/(b) 已如上否决。

### 1.4 改法（`文件:行`）

- `src/server/crawl/counters.js:41-59`：新增 `ensureSource(source)`，仅当 `sources[source]==null` 时按同一份 8 字段结构建条目（与 `:62-75` 登记来源初始化同形，含 `newPages:0`）；不改任何计数语义。
- `src/server/crawl/counters.js:125 / :129 / :130`：`pendingPages` 累加、`newPages`/`dupPages` 回填三条「按页属主写 `sources[...]`」统一改走 `ensureSource(p.source)`。崩溃点 `sources[p.source].dupPages` 消失。
- 新增真库用例 `tests/integration/crawl/page-facts-recovery.test.js:33`：本轮仅 Y 登记、历史 P 属主，`assert.doesNotReject(engine.executeTask)`，断言 `snap.sources.P.dupPages===1`、`P.newPages===0`、`P.pendingPages===0`、Y 三项 0、`snap.newPages===0`、三项合计 1。

### 1.5 改前 / 改后实跑输出

改前（r10 开工，r9 候选）：见 §1.1 —— `TypeError` 抛出，`2 tests / 0 passed / 2 failed`（baseline 脚本两条之一）。
改后（收尾复跑）：

```
$ node artifacts/B04/evidence/m3m4-srfix-r10-e01e02-baseline.mjs
✔ M3M4-SR4-E01: historical P + current Y must not crash (23.7185ms)
ℹ tests 2 / pass 2 / fail 0
$ node --test tests/integration/crawl/page-facts-recovery.test.js
✔ M3M4-SR4-E01 本轮仅 Y 登记 + 历史 P 页属主：结束处理不崩，三项数字按页属主归属
ℹ tests 4 / pass 4 / fail 0
```

### 1.6 状态：**已关闭**

### 1.7 §改法自证（不违反第 2—5 项）
- **第 2 项（模块化）**：改法落在 `counters.js` 既有聚合职责内，`ensureSource` 是该文件内私有闭包，依赖不改、UI 不感知；`counters.js` 现 ~7 KB，远低 20 KB。
- **第 3 项（禁止补丁套补丁）**：`ensureSource` 不是覆写/旁路/兼容层，而是把「按页属主写 `sources[...]`」三条路径收敛到同一个键初始化动作——**减少**了原先散落的隐式假设，同一业务规则仍只有一个权威实现（`metricsFor`）。
- **第 4 项（禁止给不存在的东西加判定）**：`ensureSource` 只在 `facts.pages` 确有该 `p.source` 的页时被调用（三处调用点都由真实页事实驱动），不是无调用方公开面；不预填全部来源，不写不可达分支，不为「以后可能」留回退。
- **第 5 项（良好修改空间）**：新增 ~19 行局部闭包、三处调用点各一词替换；`P.checked/retained=0` 与 `dupPages=1` 都只由 `facts.pages` 一处事实推出，无第二套口径。

---

## §2 M3M4-SR4-E02 —— 成功补页不能解除本轮 pending

### 2.1 现象（二审 r4 `:260-302`）

`settlement.js:24` `pendingPageFactsWorkIds` 收集「本轮**曾经出现过** `page_facts_pending`」的 work，后续成功补页（`backfill.runBackfill` 拿到页全集、`versioned`）不清除该状态。二审实测：

```
E02_BEFORE totalKnown=false / round.ended_at=null
E02_AFTER  result="versioned" / versions p0,p1 俱在 / pendingEvents=1 / totalKnown=false / newPages=null
RECOVERY_OBSERVED {"totalKnown":false,"newPages":null,"expectedTotalKnown":true,"expectedNewPages":1}
FAIL ... false !== true
```

「原轮尚未结束，不能用『不得追改已结束轮快照』解释」。本轮 baseline 改前复跑同样 `false !== true`（`evidence/m3m4-srfix-r10-e01e02-before-after.txt`）。

### 2.2 根因

r9 把「本轮 P 取页失败」持久化为单个 `page_facts_pending` 事件，但 `workFacts` 只读「是否存在过该事件」，把**一次历史失败**当成**当前仍待定**；而「之后成功取得页全集」这一事实在同一轮内没有被表示/没有被定序，结算状态无法收敛。暴露第 5 项：同一「本轮该 work 的 P 页事实」被拆成「一次性事件 + 版本行」两套互不对齐的表示。

### 2.3 `[选择]` E02 时序口径（同一事实的时序收敛）

**选择**：把「本轮该 work 的 P 页事实」收敛为**一条按 `crawl_task_event.id` 单调定序的事实流**，取值二态、同一事实只一种表示：

- `page_facts_pending`：本轮 P 取页失败，页全集待定；
- `page_facts_known`：本轮 P 成功取得页全集（含 `revisited` 内容未变）。

判「最新页事实」**只在 `settlement.js` 一处**（`latestPageFactEvent` + `workFacts`），按事件 `id`（非 `ts`）定序——同一时钟刻度内 `clock()` 返回值相同（`main.js` 的 `clock`/`now` 都是 `Date.now`，测试夹具 `clock:()=>NOW` 更把 `ts` 压成常量），用 `ts` 会无法判 pending→成功先后；`id` 由 SQLite 自增严格单调，不受 `ts` 精度影响。

**两条生产路径如何进入同一事实流**（据实，不臆造）：
- `engine.processRecord` 是 `crawl_task_event` 的唯一生产写者（r9 已证）：`record.pagesPending` → 写 `page_facts_pending`；`record.source==='P' && Array.isArray(record.pages)`（成功取得页全集）→ 写 `page_facts_known`。同轮同 work 的多条记录按事件 `id` 自然定序，最新一条即「本轮最新页事实」。
- `backfill.runBackfill` **直调 `admission.admitSourceRecord`、不写任务事件**（`backfill.js` 既有职责，不新造写者）：其成功补页的唯一可观测持久事实是 `admission` 插入的 `created_at` 更晚的 P 版本行。`workFacts` 以 `pVersionRows.some(row => row.created_at > latest.ts)` 识别「pending 之后又有成功」；**严格大于**——`created_at === pending.ts` 时先后不可判，不臆断成功（见 §2.7 缺口）。

**口径结论**：最新为 `page_facts_known`（或无页事实事件）→ `totalKnown=true`；最新为 `page_facts_pending` 且其后无更晚成功 P 版本行 → `totalKnown=false` / `newPages=null`；pending 后成功 → `totalKnown=true`，`newPages` 按 `classifyPidPages` 真实新增数（U 型内容未变 → 0）。`counters.js`/UI 一律不重判「是否曾 pending」，只读 `workFacts` 返回的 `{pages,totalKnown}`（派单要求 2）。

替代方案与否决：① 让 `counters`/UI 再判一次「是否曾 pending」——违反要求 2 与第 5 项；② 成功时删除/改写 pending 事件——「只追加不改写」的事件模型被破坏，且是后置修缮；③ 以 `ts` 定序——同刻度不可判；④ 为过 E02 把 `page_facts_pending` 改成只在结算时写——会让 r9 的 D 场景失效（派单明禁）。

### 2.4 改法（`文件:行`）

- `src/server/crawl/engine.js:47-69`：`processRecord` 在既有 `appendTaskEvent` 写入点按取数结果如实记录该事实——`pagesPending`→`page_facts_pending`；P 成功取得页全集→`page_facts_known`。仍同一写者、同一 `detail.workId`、同属后台事件，不在结果对象另造第二份表示。
- `src/server/crawl/settlement.js:16-34`：删 `pendingPageFactsWorkIds`，新增 `latestPageFactEvent(repository, workId, roundIds)`——遍历本轮任务（`repository.listAllTasks()`，见 §4）的 `listTaskEvents`，按 `e.id` 取该 work 的最新页事实（`roundIds` 过滤，更早轮事件不污染本轮）。
- `src/server/crawl/settlement.js:113-131`：`workFacts` 在「来源含 P 且有 P 版本行」分支以最新页事实判定；`pendingIsLatest && !successAfterPending` 才 `totalKnown=false`。判据只此一处。
- `src/server/crawl/task-view.js:78-82`：时间线过滤同步排除 `page_facts_known`（与 `pair`/`page_facts_pending` 同为后台事实，不是用户可点的失败/恢复），不新增可见面。
- 新增真库用例 `tests/integration/crawl/page-facts-recovery.test.js:99/106/117`（E02 三时序，见 §2.6）；缺口诊断 `evidence/m3m4-srfix-r10-e02-gap.mjs`（见 §2.7）。

### 2.5 改前 / 改后实跑输出

改前：`pendingEvents=1 / totalKnown=false / newPages=null`，baseline `false !== true`（`evidence/m3m4-srfix-r10-e01e02-before-after.txt`）。
改后：

```
$ node artifacts/B04/evidence/m3m4-srfix-r10-e01e02-baseline.mjs
RECOVERY_OBSERVED {"totalKnown":true,"newPages":1,"expectedTotalKnown":true,"expectedNewPages":1}
✔ M3M4-SR4-E02: successful backfill resolves pending facts in open round
ℹ tests 2 / pass 2 / fail 0
```

### 2.6 三条用例（派单要求 3，真 `:memory:` 库 + 真实 `engine.executeTask → admission` 链）

```
$ node --test tests/integration/crawl/page-facts-recovery.test.js
✔ ① 只 pending：最新页事实＝取页失败 → totalKnown=false、newPages=null
✔ ② pending 后同轮成功补页（versioned）：known、newPages 按真实新增(=1)
✔ ③ pending 后 U 型成功（页集合与历史一致）：known、newPages=0
ℹ tests 4 / pass 4 / fail 0   （第 4 条为 §1 的 E01）
```

时序诊断三场景的持久事实见 `evidence/m3m4-srfix-r10-e02-timelines.txt`：① 只 pending 仅 1 条 `page_facts_pending`；② pending+versioned 新增 `created_at=1700000000100` 的 p1 行（> pending 的 `1700000000000`）；③ pending+revisited 无新版本行、无新事件。

### 2.7 缺口与归属（派单要求 4，如实登记，不用「反正会结算」糊过去）

**缺口**：`backfill.runBackfill` 的 `revisited` 成功（页集合与历史一致）——**不插版本行、不写任务事件**（`backfill.js` 直调 `admission`，`admission` 对 provenByFacts 成立的页不重现，见 `versions.js`/`admission.js` 既有逻辑）。`runBackfill` 返回 `revisited=1`，但既有持久事实里只剩旧的 `page_facts_pending` 事件与旧版本行，**没有任何事实能证明「成功发生在 pending 之后」**。此时无法从既有事实定序。

**当前实现不臆断**：`successAfterPending` 取严格 `created_at > pending.ts`，`revisited` 无更晚成功事实 → 保持 `totalKnown=false` / `newPages=null`（G-CAND-329 未知不以 0 代），**不伪造 known**。可运行证据 `evidence/m3m4-srfix-r10-e02-gap.mjs`：

```
WORKFACTS={"totalKnown":false,"newPages":null}
GAP_CONCLUSION=un-orderable-from-existing-facts; attribution=work-scoped page-fact fact on admission/backfill path
✔ E02-GAP backfill revisited 成功不落新持久事实 → 无法定序 → totalKnown=false（缺口如实登记）
```

**归属**：该缺口落在**准入/回补链**（`src/server/platform/works/backfill.js` → `admission.admitSourceRecord`）的「成功取得页全集」未持久化为 work 级页事实，是记录层的**生产写者缺口**，不是结算判定层可凭空推断的事实。去向：若要让 `revisited` 成功也可定序，须在 `admission`/`backfill` 这条生产路径上把「本轮该 work P 成功取得页全集」落进与 `engine.processRecord` 同一事实流（`page_facts_known`），之后 `settlement` 判据无需改动即收敛。本轮**不为关闭阻断而在结算层加猜测/兼容分支**，如实在本报告登记该归属；`workFacts` 在缺口下的保守行为（未知标未知）本身符合 G-CAND-329。注：E02 三条用例的 ③（U 型）走的是 `engine.processRecord` 同轮多记录路径——该路径确实写 `page_facts_known`，故 ③ 的 `known/newPages=0` 是真实可核实结论，与此处 `backfill` 路径的缺口是两条不同的生产路径，不是同一场景的自相矛盾。

### 2.8 状态：**已关闭**（3 条用例 + 二审 E02 基线反例全绿；残余 `revisited` 缺口按 §2.7 如实登记归属，非本轮阻断未闭）

### 2.9 §改法自证（不违反第 2—5 项）
- **第 2 项**：判据只在 `settlement.js`，`engine` 只写事实、`counters`/UI 只读结论，依赖单向；改动文件均远低 20 KB。
- **第 3 项**：删除 `pendingPageFactsWorkIds`（旧「一次性事件」判定）而非叠加新判定；`page_facts_known` 是**同一事实流的新取值**，不是第二条规则、不是旁路、不是兼容层；backfill 路径不新造任务事件写者。
- **第 4 项**：`latestPageFactEvent` 唯一调用方 `workFacts`；`page_facts_known` 由真实 P 成功记录驱动、有写入方与读取方；不写不可达分支，`successAfterPending` 的严格大于是为「同刻度不可判」的诚实保守，不是为未来回退。
- **第 5 项**：把「一次性 pending 事件 + 版本行」两套不对齐表示收敛成一条按 `id` 定序的事实流 + 一个版本行时间比较，同一事实一处判定；新增 `page_facts_known` 是给同一事实补一个取值，不是第二份台账。

---

## §3 M3M4-SR4-E03 —— 账目锚点失真 ＋ 报告一条等价性声明不成立

### 3.1 E03.1 五处旧锚点 + 全表核对（逐行改真）

二审 ③ 表列 5 处；本轮「逐行核对全表」另发现第 6 处（seq 260 的 `task-routes.test.js:56` 实际是 `});`，真实用例 `:58`）：

| seq | 声称（改前） | 该位置实际内容 | 改为（真实用例） |
|---|---|---|---|
| 131 | `task-routes.test.js:13` | `import` | `:15` |
| 132 | `task-routes.test.js:13` | `import` | `:15` |
| 260 | `task-routes.test.js:13` | `import` | `:15` |
| 208 | `task-routes.test.js:181`（S04 只读纪律） | `assert.equal(d.lastRound.sources[0].newPages, 1);` | `:244` |
| 326 | `task-routes.test.js:133`（历史轮次倒序） | 另一用例夹具初始化 | `:196` |
| 260 | `task-routes.test.js:56` | `});` | `:58` |

**全表核对**：对 `fill.json` 中任意 `<file>.(test|spec).js:NN` 引用逐行核对实际内容是否为 `test(`/`it(`/`describe(` 声明：

```
ALL_TEST_POSITION_REFS=116 DISTINCT=43 MISMATCH=0
QUOTED_TEST_POSITION_REFS=72 DISTINCT=28 MISMATCH=0
NO STALE ANCHORS   # 旧 :13/:56/:133/:181 复查，命中 6 条均为 `:132` 前缀误匹配（真实用例），无残留失真
```

**改完重跑导出器与校验器**：

```
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
$ node tools/verify-batch-table.mjs B04
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 98 / 未实现 214 / 待依赖 3
PASS BATCH-TABLE B04
```

`fill.json` 只改这 6 处行号（记录层索引），`rule-table.md` 仅经导出器重生成，未手改。

### 3.2 §记录层更正（E03.2，不改 r9 报告，只在本报告更正）

**r9 报告 `:193` 该句作废**：原文「二者等价：`admission.js:115` **当且仅当** `record.pagesPending` 为真才返回 `work_linked_page_pending`（两分支 `:117`/`:129` 皆如此）……替代方案 `result.result === 'work_linked_page_pending'` 功能等价（……换此条件不改变任何行为与用例结论）」——**「当且仅当」「功能等价」「不改变任何行为」三处均不成立**。派单明确**不许改 r9 报告**，故该句在 r9 报告里保留原样，本更正只写在本报告，作为记录层更正。

**正确表述**：`work_linked_page_pending` 在 `admission.js` 有**两个合法来源**：
1. `admission.js:115` 的 `record.pagesPending` 分支（P 取页失败 → 页全集待定，`:117`/`:129` 两处返回）；
2. `admission.js:211` 的 `pageBasis == null` 分支（来源已归同、但**页号未确认** → `const result = pageBasis == null ? 'work_linked_page_pending' : 'merged_page'`）。

二审反例即第 2 类：`pagesPending:false` 仍 `result=work_linked_page_pending`（版本行 `P/p0/pages_response` + `Y/null/null`）。因此 `result.result === 'work_linked_page_pending'` 与 `record.pagesPending` **不等价**：前者会把「页号未确认」也纳入，后者只标「P 取页失败」。

**为什么当前实现以 `record.pagesPending` 作 `page_facts_pending` 写入门禁仍成立**：
- `page_facts_pending` 这一持久事实的语义是「**本轮该 work 的 P 页全集待定**」（r9 §3.3 与本报告 §2.3）——它的地面真相就是 `backfill.js:83`（`!r.ok → record.pagesPending`）的「P 取页失败」。
- `admission.js:211` 的「页号未确认」是**单页身份未定**（某一页 `content_key/resolution` 皆缺），发生在 `merged_page` 路径附近，**不是**「本轮 P 页全集未知」；把它误记为 `page_facts_pending` 会把「某页号未确认」夸大成「整轮页全集待定」，进而误把 `newPages` 压成 `null`。
- 因此以 `record.pagesPending`（而非 `result.result` 字面值）作门禁**恰恰是必要的**：它只把「P 取页失败」这一地面真相持久化，不把 `pageBasis == null` 的合法分支误记。二审 r4 `:339` 亦已判「当前选择输入标志作门禁与上述反例不冲突；报告声称的等价关系则不成立」——实现正确，错的只是 r9 报告的等价性论证。
- r10 延续该门禁：`engine.js:55` 仍以 `record.pagesPending` 写 `page_facts_pending`；`page_facts_known` 以 `record.source==='P' && Array.isArray(record.pages)`（成功取得页全集）写入，两者都不依赖 `result.result` 字面值。

### 3.3 状态：**已关闭**（6 处锚点改真、全表 MISMATCH=0、导出器/校验器 PASS、记录层更正写足）

### 3.4 §改法自证（不违反第 2—5 项）
- **第 2/3 项**：记录层索引更正，不动产品结构；不新增实现、不覆写。
- **第 4 项**：不新增任何判定/校验；`rule-table.md` 经既有导出器重生成，忠实反映 `fill.json`，不手改制造伪证据。
- **第 5 项**：锚点只指向真实 `test(` 声明行，单一表示；更正写在 r10 报告而非回改 r9（只增不改）。

---

## §4 M3M4-SR4-E04 —— 状态全集仍有两处手工权威表示（第 5 项）

### 4.1 先给证据：`TASK_STATUSES` 到底被谁需要（派单要求 1）

r9 候选 `settlement.js:18` 定义 `export const TASK_STATUSES = ['queued','running','yielding','failed_retryable','done','failed_terminal']`；全仓 `grep` 的**每个调用点及目的**：

| 调用点（r9 行号） | 目的 | 是否「必须枚举全部状态」 |
|---|---|---|
| `settlement.js:26` `pendingPageFactsWorkIds` → `repository.listTasksByStatus(TASK_STATUSES)` | 遍历**全部任务**以扫本轮 `page_facts_pending` 事件 | 否——只是「枚举出全部任务」 |
| `task-view.js:60` `listTasks` → `repository.listTasksByStatus(TASK_STATUSES)` | 取**全部任务**做默认清单投影 | 否——只是「枚举出全部任务」 |

两处的目的都是「枚举全部任务」，**没有任何调用点需要「枚举全部状态」本身做领域判断**；把六值全集传进 `listTasksByStatus` 只是借它当「不过滤」的枚举手段。因此按派单要求 1：**改用按任务列举能力、删掉靠状态全集枚举的做法——E04 自然消失**。派单要求 2 的情形（存在「必须枚举全部状态」调用方）**不存在**，无需以「当前相等」当理由，也不必构造两面论证；下面仍正面说明为何不构成第 5 项重复表示。

### 4.2 改法（`文件:行`）

- `src/server/crawl/settlement.js:18`：`export const TASK_STATUSES = [...]` **删除**（六值 JS 字面量净除）。
- `src/server/crawl/repository.js:118-122`：新增按任务列举读面 `listAllTasks()`（`SELECT * FROM crawl_task ORDER BY id`），**不含任何状态字面量**。
- `src/server/crawl/settlement.js:25` 与 `src/server/crawl/task-view.js:58`：两处 `listTasksByStatus(TASK_STATUSES)` → `listAllTasks()`。
- `src/server/crawl/task-view.js`：删 r9 候选 `:6` 的 `import { TASK_STATUSES } from './settlement.js'`（现文件已无该 import，无跨模块状态常量依赖；`:6` 现为既有领域子集 `ATTENTION_STATUSES` 4 值，有 `:20` 真实读者，非六值全集）。
- `src/server/db/migrations/010_crawl.sql:28`：`CHECK (status IN (...六值...))` **保留不动**——这是 schema 约束唯一权威。
- `src/server/crawl/repository.js:114-117` `listTasksByStatus(statuses)` **保留**，但仅服务于真实的部分状态过滤调用方（`engine.js:152 ['failed_retryable']`、`scheduler.js:57 ['queued','yielding']`、`:70 ['queued']`、`:111 ['running','yielding']`），**不再接收六值全集**。

**无新增无调用方常量、无两份 JS 字面量、无新造层**：`listAllTasks()` 是既有 `createCrawlRepository` 读面里的一个方法（与 `getTask`/`listTasksByStatus` 同层同职责），依赖方向不变。

### 4.3 为什么不构成第 5 项重复表示（不以「当前相等」为理由）

- 六值全集的**唯一权威**是 `010_crawl.sql:28` 的 SQL `CHECK`：它是 **schema 约束**，职责是「数据库自校验，任何写入的 `status` 必须落在合法域」——这是 DDL 层的完整性约束，不能、也不应被 JS 领域代码「合并」或「派生」（SQLite 的 CHECK 不接受参数化，JS 无法从中读取）。
- JS 侧**不再有第二份全集**：两个调用点要从 `crawl_task` 取的是**行（任务）**，不是「状态值」。`listAllTasks()` 用 `SELECT *` 列举全部任务行，根本不需要知道合法状态有哪些；`listTasksByStatus` 只接收调用方显式给出的**部分状态子集**做过滤（调度器的「排队/让位/可重试」，是领域行为，不是全量域声明）。
- 因此这是「**schema 约束**（DDL 自校验）」与「**领域查询**（按任务列举 / 按部分状态过滤）」两种**性质不同、不可合并**的面向：前者约束写入，后者读取行；二者职责不同、生命周期不同（DDL 随迁移固定，查询随调用点变化），不构成「同一事实多处表示」。二审 r4 `:342-351` 的阻断根因是 `repository.js:113-115` 把 JS 全集再传进 SQL 制造了「两份手写六值」——本轮删掉 JS 全集后，这条链消失，仅剩 SQL 一处。**不靠 `identical=true` 证明一致性，而靠「JS 侧已无全集、两侧职责不可合并」证明单一表示。**

### 4.4 体积 gate：按功能边界拆分（必须，最高要求 2 的机检落地）

`repository.js` 改前 19946 B（距 20000 仅余 54 B）；新增 `listAllTasks()` 后 20252 B，**超限 252 B**。按最高要求 2「超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值」，本轮**不压缩、不绕过**，按 `repository.js` 既有的 `// ---- crawl_task_event ----` 功能边界（一张表 `crawl_task_event` 的 4 个读/写方法，且与 r10 的 `page_facts_*` 页事实流同属该表）拆出：

- 新文件 `src/server/crawl/task-event-repository.js`（2506 B）：`createTaskEventRepository({ one, all, run })` 导出 `appendTaskEvent` / `listTaskEvents` / `listLatestPairReceipts` / `hasSuccessfulPairReceipt`，逐字沿用原方法体，未改语义。
- `src/server/crawl/repository.js:7` import、`src/server/crawl/repository.js:152-153` 以 `...createTaskEventRepository({ one, all, run })` 组合进既有 `repository` 对象——**调用面完全不变**（全部 `repository.<method>(...)` 调用点零改动，见 `evidence/m3m4-srfix-r10-gate.txt` [6]），不是纯搬运命名空间搬运层（有真实功能边界：单表读写 + 逐对回执聚合），也不是造新层（仍是同一 `createCrawlRepository` 读面，依赖注入方向 `repository.js → task-event-repository.js` 单向）。

```
改前 19946 B  →  +listAllTasks = 20252 B（超限）
拆分后 repository.js = 18592 B / task-event-repository.js = 2506 B
COUNT_GT_20000=0
```

### 4.5 改前 / 改后结构实跑输出

```
$ grep -rn "TASK_STATUSES" src tests          -> (none)      # JS 六值全集已删净
$ grep -rn "listAllTasks" src tests            -> repository.js:120(定义), settlement.js:25, task-view.js:58（2 调用方）
$ grep -rn "listTasksByStatus(\[" src/server   -> 4 处部分状态过滤，无六值全集
$ grep -n "CHECK (status IN" 010_crawl.sql     -> :28（六值唯一权威）
$ node tools/verify-readers.mjs                -> PASS ZERO-READER keys=799   # 新导出有读者、无零读者键
```

### 4.6 状态：**已关闭**

### 4.7 §改法自证（不违反第 2—5 项）
- **第 2 项**：`listAllTasks()` 是既有 `repository` 读面方法；`task-event-repository.js` 是按单表功能边界拆分、依赖单向、领域可脱离 UI 测试；全仓 `COUNT_GT_20000=0`。
- **第 3 项**：删 `TASK_STATUSES`（根因消除），不是加兼容层/覆写；拆分是功能边界切分而非「补丁套补丁」，方法体逐字沿用。
- **第 4 项**：`listAllTasks()` 有 2 个真实调用方；`createTaskEventRepository` 有 1 个真实读者（`repository.js:7/153`）；不新增无调用方常量、不写不可达分支、不为兼容旧产物留回退。
- **第 5 项**：六值全集由「SQL + JS 两份」收敛为「SQL 一处」；`TASK_STATUSES` 删除后一个小改动（默认清单/页事实遍历）只牵涉两处调用点替换；拆分按既有功能边界、调用面零改动。

---

## §5 全量 gate 实跑输出（收尾复跑，实际输出照录）

| 检查 | 命令 | 实际输出 |
|---|---|---|
| 全量单测 | `node --test` | `tests 829 / pass 828 / fail 0 / skipped 1`，`NODE_TEST_EXIT=0`；含本轮新增 4 条 `M3M4-SR4-E0*` |
| 体积机检 | src,tests 扫描 `>20000 B` | `COUNT_GT_20000=0`；`repository.js=18592`、`task-event-repository.js=2506` |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`（已实现 98 / 未实现 214 / 待依赖 3） |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=799` |
| 导出器 | `node tools/export-batch-table.mjs B04` | `B04：315 条，已判定 315，未判定 0` |
| build | `npm.cmd run build`（PowerShell 先跑） | `559 modules transformed`、`built in 14.75s`、`BUILD_EXIT=0` |
| E2E | `node node_modules/@playwright/test/cli.js test --workers=1` | `153 passed (2.0m)`、`E2E_EXIT=0` |
| E01/E02 基线 | `node .../m3m4-srfix-r10-e01e02-baseline.mjs` | `RECOVERY_OBSERVED {totalKnown:true,newPages:1}`、`tests 2 / pass 2 / fail 0` |
| E01/E02 回归 | `node --test .../page-facts-recovery.test.js` | `4 passed / 0 failed` |
| r9 N/D/U 防回归 | `node --test .../page-facts-pending.test.js` | `3 passed / 0 failed` |
| E02 缺口 | `node --test .../m3m4-srfix-r10-e02-gap.mjs` | `1 passed`、`GAP_CONCLUSION=...` |

完整逐字输出：`artifacts/B04/evidence/m3m4-srfix-r10-gate.txt`、`m3m4-srfix-r10-e01e02-before-after.txt`、`m3m4-srfix-r10-e02-timelines.txt`。

---

## §6 记账回填

`fill.json` 仅改 E03.1 的 6 处测试锚点行号（记录层索引）；`rule-table.md` 经 `node tools/export-batch-table.mjs B04` 重生成（315 条 / 已判定 315 / 未判定 0），未手改。本轮**未**改动任何 seq 的「已实现/未实现/待依赖」判定字段（派单未要求，且按协作细则判定字段改动属内容层须回一审）。`verify-batch-table.mjs B04` PASS。

---

## §7 环境噪音（如实登记，非产品缺陷）

- **PowerShell build**：`npm.cmd run build` 输出含 Sass/Vuetify 弃用告警（`WARNING: 256 repetitive deprecation warnings omitted.`）、ANSI 颜色码在 PowerShell 5.1 下呈 mojibake（`âœ?`/`â?`），属终端编码与第三方依赖告警；`BUILD_EXIT=0`、产物 `index.html`/`assets/*.css`/`*.js` 均生成。
- **Playwright**：153 passed，`E2E_EXIT=0`；用例名中文在捕获文本里呈 mojibake，属控制台编码，不影响断言。
- **node --test**：`skipped 1` 为既有跳过用例，非本轮引入；`fail 0`。
- **二审 r4 的 `node --test` 825/391/433（433 条 `mkdtemp EPERM`）**：属审核席只读沙箱的临时目录权限限制，二审 `:37` 已注明「未计产品缺陷」；本轮在本工作树全量复跑为 `829/828/0/1`，`mkdtemp EPERM` 未复现，非产品问题。
- 起始 `git status` 的 `M HANDOFF.md` 与大量 B03 截图 `M`/`??` 为既有工作树噪音，本轮未触碰（见 §0）。

---

## §8 五项最高要求逐条表态（报告末尾）

1. **功能完整**：四条阻断 E01—E04 全部关闭，每条有可运行证据（用例名 + `命令 + 实际输出` + `文件:行`）；不丢 seq 覆盖，`node --test` 829/828/0，本轮定向用例（baseline 2 + recovery 4 + r9 N/D/U 3 + gap 1）全绿、二审两条反例经同一基线脚本由「2 failed」翻为「2 passed」，导出器 315 条齐、四校验器 PASS。**成立**。
2. **模块化**：依赖单向（判据只在 `settlement.js`、写者只在 `engine.js`、聚合只在 `counters.js`、读面只在 `repository.js`）；按功能边界拆分 `crawl_task_event` 使 `COUNT_GT_20000=0`；`node --test` 与 Playwright 可脱离 UI 运行。**成立**。
3. **禁止补丁套补丁**：删 `pendingPageFactsWorkIds`/`TASK_STATUSES` 为根因消除，`ensureSource`/事实流/按任务列举均收敛既有职责，无覆写、旁路、兼容层、后置迁移修缮基线。**成立**。
4. **禁止给不存在的东西加判定、校验**：`ensureSource` 仅由真实页事实驱动、`listAllTasks`/`createTaskEventRepository` 均有真实读者且 `verify-readers` PASS；无不可达分支、无「以后可能」回退（E02 严格大于是诚实保守非回退）。**成立**。
5. **必须留下良好的修改空间**：六值全集由两份收敛为一份；「本轮 P 页事实」由事件+版本行两套不对齐表示收敛为一条按 `id` 定序的事实流；拆分按既有功能边界、调用面零改动；锚点改真、记录层更正不牵动产品结构。**成立**。

每项改法在 §1.7 / §2.9 / §3.4 / §4.7 已分别自证不违反第 2—5 项。

---

M3M4 SR-FIX R10 DONE closed=4/4
收尾哈希（srfixhash3.cjs）：TOTAL_BYTES=645385 FILES=83 MISSING=0
