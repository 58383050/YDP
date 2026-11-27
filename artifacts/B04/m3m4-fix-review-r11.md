# B04 · M3+M4 整改 r12 — 施工一审 r11（同一审核席续审，只读仓库）

## §0 判据与阻断口径

**判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）**

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：同一事实不得在多处重复表示。

**阻断口径（用户 2026-11-13 裁定，本轮起生效）**：只有**功能缺漏**才判阻断——① 功能未落地 ② 实测判错 ③ 数字失真 ④ 崩溃/不可达 ⑤ 缺可运行证据。**描述层一律降为观察项，不计数、不阻断、不要求重审**：报告措辞、散文归属、章节顺序、前后表述矛盾、旧报告未勘误、观察项未登记、台账描述与实现表述不一致。不因上一轮 `FAIL/1` 从紧，也不因 r12 自证充分从宽。

**对象**：`artifacts/B04/m3m4-srfix-r12.md`（6917 B，末行 `M3M4 SR-FIX R12 DONE closed=1/1`）；上一轮本席报告 `artifacts/B04/m3m4-fix-review-r10.md`（`FINAL: FAIL/1`，唯一阻断 `M3M4-FR10-E01`）。
**边界**：唯一可写文件为本报告；未改 `src/`、`tests/`、`fill.json`、旧报告及其它 artifacts；未 `git add/commit/stash/checkout`；未派 agent。探针／变异体／日志全在 `D:/tmp/`。

---

## §1 候选核对

`node D:/tmp/srfixhash3.cjs | tail -1`（83 件候选，主控基线 `TOTAL_BYTES=645394 FILES=83 MISSING=0`）：

```
审前实跑        TOTAL_BYTES=645394 FILES=83 MISSING=0
写报告前实跑    TOTAL_BYTES=645394 FILES=83 MISSING=0
```

前后一致、与基线一致。83 件**不含**的 4 件自行补核（`sha256sum` + `wc -c`，r12 报告 §5 声明值逐一核对）：

```
task-event-repository.js      4409 B  sha256=7dce804d596b699ee6a70f3b9b812d1c664ff86d2807a34870791af7c4e26b08
engine.js                    9648 B  sha256=55981d8f63f6f2e5f7e071a5fc96e93bbfe8df7e69874de6ac2a3881f0d0d18e
main.js                     19969 B  sha256=a2908129200b34d42c4076e5847306e3ceb3cd86c9e54d58fc3bb1d3836173ca
page-facts-backfill.test.js  17242 B  sha256=d5c45516f7998fd28d5cee1e90039f4520993d8185159c96cb1dc13f48e5256b
settlement.js                9942 B  sha256=1f1d78dd4870aab99b758a22a74403530d1b9c371fbd4df654a9fec8635689f9 （未改，与 r10 时字节一致）
fill.json                  316878 B  sha256=ed7c141fb268037bf08802646af270e318c6b8190346bcb50adb764a1f0647c5 （与 r12 §5 声明一致）
rule-table.md              868066 B  sha256=8d0dbe86e3b965a0f5013dc08e97d24c7144cd8adc0b136eb01aac168a132eea （与 r10 时逐字节相同）
```

`rule-table.md` 与导出器内存副本比对（`node D:/tmp/r10-ruletable-compare.mjs`，导出器会写盘故用内存副本，未改仓内文件）：
```
ROWS=315 FILLED=315
GENERATED_BYTES=868066 ACTUAL_BYTES=868066
GENERATED_SHA=8d0dbe86…  ACTUAL_SHA=8d0dbe86…  IDENTICAL=true
```
`git status --short -- src tests | wc -l` = 66（审前／写报告前一致）。主控已跑 gate 数字（836/835/0、count=0、四校验器 PASS、keys=801、main.js 19969 B）与本席实跑全部一致（§2 必判 6）。

---

## §2 必判 1—7 逐条判定

### 必判 1 · FR10-E01 是否真关闭 → **关闭**

**代码三点**（实读）：
- `src/server/crawl/task-event-repository.js:19-21` `recordPageFact({ taskId, workId, ts, kind })` → `return this.appendTaskEvent({ taskId, ts, kind, detail: { workId } });`：**目标显式、不查询、不猜、不遍历**（注释 `:16-18` 同口径）。
- `src/server/crawl/engine.js:54,56`：`repository.recordPageFact({ taskId: task.id, workId: result.workId, ts: clock(), kind: 'page_facts_pending' | 'page_facts_known' })` —— 真传 `taskId: task.id`。
- `src/server/main.js:107`：`createBackfill(db, { recordPageFacts: ({ workId, source }) => crawlRepo.recordPageFactForWork({ workId, source, kind: 'page_facts_known', ts: clock() }) })` —— 改走 `recordPageFactForWork`。

**自己构造双轮反例实测**（`node D:/tmp/r11-verify.mjs`，纯生产编排 `runTasks()` → `queue.submit(7)` → `enqueueRescan()`，不手工伪造结算结果）：
```
##### A: 双轮并存 + 补捞 #####
A WORK_ROWS= [{"id":1,"round_id":1,"work_id":1,"source":"P","settlement":"pending_settle"},
              {"id":2,"round_id":2,"work_id":1,"source":"P","settlement":"pending_settle"}]
A TWO_UNSETTLED_ROUNDS_SAME_WORK= true
A ROUNDS= [{"id":1,"kind":"incremental","status":"settling","started_at":1700000000000},
           {"id":2,"kind":"full-rescan","status":"settling","started_at":1700000000000}]
A EVENTS= [{"id":1,"task_id":1,"kind":"page_facts_pending"},{"id":2,"task_id":2,"kind":"page_facts_pending"},
           {"id":3,"task_id":1,"kind":"page_facts_known"},{"id":4,"task_id":2,"kind":"page_facts_known"}]
A KNOWN_TASK_IDS= [1,2] (两轮各一条)
A JUDGE= {"round":1,"totalKnown":true,"newPages":1,"unknown":0,"sourcesNewPages":{"P":1},"workRows":1}
A JUDGE= {"round":2,"totalKnown":true,"newPages":1,"unknown":0,"sourcesNewPages":{"P":1},"workRows":1}
```
两轮 `totalKnown=true`、`unknown=0`，r10 缺陷形态「R1 自身成功却 `totalKnown=false/newPages=null`、R2 凭写错的 known 算出 `newPages=1`」已消除；known 事件分落 T1/T2，各归己轮 task，无 `w.id DESC` 猜轮。

**「本轮 newPages 不外溢到他轮」实证**（同探针场景 B：engine R1 成功、R2 只有 pending、无补捞）：
```
B EVENTS= [{"id":1,"task_id":1,"kind":"page_facts_known"},{"id":3,"task_id":2,"kind":"page_facts_pending"}] (T1=1 T2=2)
B JUDGE= {"round":1,"totalKnown":true,"newPages":1,"unknown":0,"sourcesNewPages":{"P":1},"workRows":1}
B JUDGE= {"round":2,"totalKnown":false,"newPages":null,"unknown":1,"sourcesNewPages":{"P":null},"workRows":1}
```
R1 的 `page_facts_known` 只落在 T1，R2 扫本轮 task 只看得到自己的 pending → 仍 `unknown`。另 `page-facts-backfill.test.js:214-217` 直接断言 `recordPageFact({taskId:t1})` 后 t2 的 known 数不变。**事件不跨轮外溢成立**。

### 必判 2 · 新写面是否引入新的功能缺漏 → **无（不阻断）**

**(a) 跨轮核对（重点）**：
- `settlement.js:23-34` `latestPageFactEvent(repository, workId, roundIds)`：`:26` `if (!roundIds.has(task.round_id)) continue;` —— **只扫本轮 task 事件**。
- `roundIds` 来源：`settlement.js:117` `const roundIds = new Set(rows.map((r) => r.round_id));`，`rows` 由 `counters.js:94` `const facts = settlement.workFacts(rows, round);` 传入，而 `rows` = `counters.js:78-82` `byWork` 分组的**本轮 works**，源头 `counters.js:189` `const allWorks = repository.listWorksByRound(roundId);`、`:191` 按 artistId 过滤。→ `roundIds` 恒为本轮。
- `pagesBySource`：`counters.js:86` 定义、`:119` `(pagesBySource.get(p.source) ?? 0) + 1`、`:129` `ensureSource(source).newPages = n`，全部由 `facts.pages`（本轮 `workFacts` 结果）派生，不读他轮事件。批次汇总 `counters.js:85/:118/:148` 用 `pageKeys` Set（`${workId}:${p.page}`）去重，`newPageTotal = pageKeys.size` —— 跨轮同 work:page 只计一次，防双计。
- 实测佐证：场景 A 两轮 `workRows:1`（各只取本轮一行）；场景 B R2 `sourcesNewPages.P = null`、`totalKnown=false`（他轮 known 未被扫到）；场景 B R1 的 known 未让 R2 算出 newPages → **跨轮不串**。

**(b) 0 条未结算轮**：`task-event-repository.js:31-35` `SELECT DISTINCT ... WHERE ... settlement != 'settled'`，`rounds=[]` → `:36` `ids=[]`、`:41` `return ids`。实测（场景 D）：
```
D RETURNED_IDS= [] EVENTS= []
```
用例⑦ `page-facts-backfill.test.js:250-255` 断言 `ids deepEqual []`、known 事件数 0、事件/task/work 总数不变 → 不写、不建任务、不预填、不造行。

**(c) 某轮任务行缺失**：`task-event-repository.js:37-40` `const task = one('SELECT id FROM crawl_task ... LIMIT 1'); if (task) ids.push(...)` —— 查不到即跳过，不建任务。实测（场景 C：R1 有 task、R2 有 work 行但无 task）：
```
C RETURNED_IDS= [1] EVENTS= [{"id":1,"task_id":1,"kind":"page_facts_known"}]
C TASK_COUNT= 1 -> 1  WORK_COUNT= 2 -> 2
C ROUND_IDS_WITH_WORK= [1,2]
```
只写 R1、跳过 R2，不新建 task 也不新建 work 行。

**(d) 两处表示／第二份组装（第 3/5 项）**：`recordPageFact`（`:20`）与 `recordPageFactForWork`（`:39`）**都经 `appendTaskEvent`（`:9-15`）单一 INSERT 组装**，无第二份 INSERT；两者事件 kind 与 `detail:{workId}` 结构相同，结算只读 `crawl_task_event` 一个来源（`listTaskEvents`）。→ 不构成「同一事实两套表示」，也不构成第二份事件组装。

**如实登记（不阻断）**：`recordPageFactForWork` 对 N 个未结算轮写 N 条内容相同（`kind`/`detail.workId`/`ts`，仅 `task_id` 不同）的 known 事件，是「同一全局补捞事实按轮各登记一次」的设计选择；两轮窗口重叠（`started_at` 同为 T0）时两轮各得 `newPages=1`，源于 `settlement.js:112` `listVersions(workId)` 全表读 + `:89` `created_at >= windowStartedAt` 的**既有**窗口语义（settlement.js 本轮未改，sha `1f1d78dd…`／9942 B 与 r10 一致），而非 r12 写面跨轮串事实；批次 `pageKeys` Set 去重（`:148`）防跨轮双计。各轮快照如实反映本轮窗口、无实测判错/数字失真，按阻断口径「只有功能缺漏才阻断」**不阻断**，列 §4 观察项 2。

### 必判 3 · 旧猜轮分支是否彻底删除 → **删净**

```
$ grep -rnE "recordPageFact\(\{ *workId, *source" src tests tools
src/server/crawl/task-event-repository.js:29:    // 旧签名 recordPageFact({workId, source, ts, kind}) 的「按 work JOIN 猜最近一轮」分支不留兼容层。   ← 注释
$ grep -rn "ORDER BY w.id DESC" src tests
src/server/crawl/task-event-repository.js:27:    //   - ≥2 条未结算轮 → 全写，不得只挑一轮（旧 ORDER BY w.id DESC LIMIT 1 猜轮已整体删除）；   ← 注释
```
两处命中均为**注释**，可执行调用／可执行语句 0。`grep -rn "recordPageFact" src tests` 全量核对：可执行 `recordPageFact` 调用 3（`engine.js:54,56`、测试 `:215`），**全带 `taskId`**；`recordPageFactForWork` 调用 3（`main.js:107`、测试 `:29,:249`）；无旧签名可执行调用。按用户「剩注释可以，剩代码即阻断」→ **不阻断**（第 3 项「禁止兼容层」成立）。

### 必判 4 · 20 KB 机检 → **观察项，不阻断**

`wc -c src/server/main.js` = **19969 B**（余 31 B）；PowerShell 规范口径 `GT20000_COUNT=0`、Bash 辅口径 `find src tests -type f -size +20000c | wc -l` = 0。按本席 r10 §观察项 5 同一口径——**无「下一次改动必然超限」的具体证据即列观察项**——列 §4 观察项 1，不阻断。

### 必判 5 · 测试可证伪 → **能（不阻断）**

两条新增用例断言的是**行为结果**，非实现细节：
- 用例⑥ `page-facts-backfill.test.js:186`：`:209` `known.length === 2`、`:210-211` `known.task_id` 集合 `==[t1.id,t2.id]`、`:214-217` engine `recordPageFact({taskId:t1})` 后 t2 的 known 数不变、`:223-224` 两轮 `totalKnown===true`、`:227-228` 两轮 `newPages !== null`、`:229-230` `unknown=[]`。
- 用例⑦ `:234`：`:250` `ids deepEqual []`、`:251` known 事件数 0、`:253-255` 事件/task/work 总数不变。

**mutant 实测**（`node D:/tmp/r11-mutant.mjs`，把 `recordPageFactForWork` 改回「旧猜轮：只写 `ORDER BY w.id DESC LIMIT 1` 一轮」，同场景真实现对照）：
```
REAL   count= 2 ids= [1,2] (T1=1 T2=2)
REAL   R1.totalKnown= true  R2.totalKnown= true
REAL   用例⑥断言 known.length===2 → PASS | 两轮 totalKnown===true → PASS
MUTANT count= 1 ids= [2]
MUTANT R1.totalKnown= false  R2.totalKnown= true
MUTANT 用例⑥断言 known.length===2 → RED(可证伪) | 两轮 totalKnown===true → RED(可证伪)
```
改回旧实现即转红，非空转。用例⑦改回旧实现：旧 JOIN 0 轮返回 `null`（r11 版 `recordPageFact` 行为）→ `ids deepEqual []` 转红；若旧实现「建行预填」→ `:253-255` 计数断言转红。新增回归实跑：
```
$ node --test tests/integration/crawl/page-facts-backfill.test.js        ℹ tests 7  / pass 7  / fail 0
$ node --test <4 回归文件>                                             ℹ tests 19 / pass 19 / fail 0
```
→ 不属「缺可运行证据」，不阻断。

### 必判 6 · 是否回归 → **不回归；Playwright 按分级不跑**

**web 前提核实**（用户指定 `git status --short -- src tests` + mtime）：
```
$ git status --short -- src tests | grep -i web
 M src/web/App.vue / M src/web/main.js / M src/web/shell/AppBar.vue / M src/web/shell/routes.js / M src/web/shell/store.js
 M tests/unit/web/routes.test.js / ?? src/web/dashboard/ / ?? src/web/shell/error-report.js / ...   （共 12 条，均累计未提交）
$ ls -la --time-style=long-iso <web 五件>        → 2026-11-11 22:51 ~ 2026-11-12 10:20
$ ls -la --time-style=long-iso <r12 改动 4 文件>  → 2026-11-13 11:58（engine.js / task-event-repository.js / main.js）、12:00（page-facts-backfill.test.js）
$ git status --short -- src tests | wc -l          → 66
```
`git status` 里的 web 条目是**历史累计未提交改动**（mtime 11-11/12），r12 增量 4 文件全在 `src/server/crawl` + `src/server/main.js` + `tests/integration/crawl`（mtime 11-13 11:58/12:00），**无 `src/web`**。→ 「r12 增量未触 web、未触路由/UI 行为」前提**成立**，按本轮分级**不跑 Playwright**（与 r10 轮差异：r10 用户给的前提命令是 `git diff -- '*src/web/*'`，字面对累计 diff 非空而履行了 Playwright；本轮用户明确按增量核实并指定 `git status` + mtime，依本轮指令执行）。

**本席自跑全量 gate**：
```
$ node --test 2>&1 | grep -E "tests |pass |fail |cancelled |skipped "
ℹ tests 836 / ℹ pass 835 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1
$ node tools/verify-batch-plan.mjs      | tail -1   PASS V1–V7
$ node tools/verify-schedule.mjs        | tail -1   PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04 | tail -1   PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs         | tail -1   PASS ZERO-READER keys=801
$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000   GT20000_COUNT=0
$ node D:/tmp/srfixhash3.cjs | tail -1   TOTAL_BYTES=645394 FILES=83 MISSING=0
```
候选哈希、`git status --short -- src tests`=66 前后一致；`fill.json` sha `ed7c141f…`／316878 B、`rule-table.md` 与导出器逐字节一致、`settlement.js` 未改。→ 不回归。

### 必判 7 · 五项逐条表态

| 项 | 判定 | 理由 + 证据 |
|---|---|---|
| 1 功能完整 | **成立** | FR10-E01 已关闭：双轮反例 `TWO_UNSETTLED=true` → 两轮 `totalKnown=true/newPages=1/unknown=0`、known 分落 T1/T2（`D:/tmp/r11-verify.mjs` A）；engine 不外溢（B）；0 轮/任务行缺失分支（C/D）；全量 836/835/0、四校验器 PASS、回归 19/19、mutant 可证伪。唯一阻断 `closed=1/1`。 |
| 2 模块化 | **成立** | 依赖单向（`platform` 不 import crawl，`main.js:107` 注入）；领域脱离 UI 的 `node --test` 全绿；`GT20000_COUNT=0`；`settlement.js` 未改（9942 B / sha `1f1d78dd…`）；读路径 `listTaskEvents` 未动；0 新文件/0 新表/0 新事件类。 |
| 3 禁止补丁套补丁 | **成立** | 旧猜轮分支整体删除（grep 可执行 0，仅 `:27/:29` 注释）；两写面共用 `appendTaskEvent` 单一组装（`:20`、`:39`）；无覆写/旁路/兼容层。 |
| 4 禁止给不存在的东西加判定 | **成立** | 0 轮返回 `[]`（实测 D、`用例⑦`）、任务行缺失跳过（实测 C、`:38-39`）、不建任务不造行；`PASS ZERO-READER keys=801`（零读者键 0）。 |
| 5 良好修改空间 | **成立** | target task 由调用方显式给一次（`engine.js:54,56`）；结构性改动两文件 0 引用、无行平移（`fill.json` 判定字段 0 变动、`rule-table.md` 未变）；「同一全局事实按轮各写一条」按裁定不导致功能缺漏，列观察项。 |

任一项均未出现「功能未落地／实测判错／数字失真／崩溃不可达／缺可运行证据」。

---

## §3 新发现

**无功能阻断项**。本轮未发现新的功能缺漏；§2 必判 2 中「N 条内容相同的 known 事件」「两轮窗口重叠各 `newPages=1`」经核对属既有结算窗口语义 + 设计选择，实测无判错/失真，按阻断口径降入 §4 观察项。

---

## §4 未验证项／观察项分列

### 未验证项
- **无**。必判 1—7 均有 `文件:行` 或 `命令 + 实际输出` 支撑；web 前提按本轮指令用 `git status` + mtime 核实成立并据此分级不跑 Playwright。

### 观察项（描述层／设计选择；按裁定不计数、不阻断、不要求重审）
1. `main.js` 19969 B（余 31 B），无「下一次改动必然超限」的具体证据 —— 沿用 r10 §观察项 5 同口径。
2. `recordPageFactForWork` 对 N 个未结算轮写 N 条内容相同的 known 事件（按 `task_id` 分区）；两轮 `started_at` 重叠时两轮各 `newPages=1`。源于 `settlement.js:112` `listVersions` 全表读 + `:89` `created_at >= windowStartedAt` 的既有窗口语义（本轮未改），批次 `counters.js:148` `pageKeys` Set 去重防跨轮双计；事件层面不串轮（必判 1/2 实测）。属设计选择，非功能缺漏。
3. `task-event-repository.js:27`、`:29` 保留「已删除」注释 —— 用户裁定「剩注释可以」。
4. `page-facts-backfill.test.js:2/:25-26` 注释仍称「`repository.recordPageFact` 唯一写函数」，实际 `wireFacts`（`:29`）已改 `recordPageFactForWork` —— 台账描述与实现表述不一致，描述层。
5. 旧报告 `m3m4-fix-review-r10.md` 未勘误、观察项未登记、章节顺序、前后表述矛盾 —— 描述层。
6. r12 报告声称 `node --test` 836/835/0、四校验器 PASS、`main.js` 19969 B —— 与本席实跑一致，无出入。

---

## §5 环境噪音

- **Playwright 按分级不跑**：依本轮用户指令「本轮未触 `src/web/**`、未触路由/UI 行为 → Playwright 按分级不跑，但你要用 `git status --short -- src tests` 与 mtime 自行确认前提成立」。`git status --short -- src tests | grep -i web` 有 12 条累计未提交条目，mtime 全为 2026-11-11/12；r12 改动 4 文件 mtime 为 2026-11-13 11:58/12:00 且均不在 `src/web` → 增量未触 web，前提成立，不跑。与 r10 轮（用户给 `git diff -- '*src/web/*'` 字面前提非空而跑、遇并发 Chromium OOM 并隔离重跑 19 passed 证为环境噪音）口径不同，依本轮指令执行，不混用。
- **Windows/Git Bash**：体积规范口径由 PowerShell 工具单独调用（`GT20000_COUNT=0`），Bash `find` 辅口径 0；`grep`/`wc`/`sha256sum` 输出取自原始 stdout。
- 探针／变异体／日志全部在 `D:/tmp/`（`r11-verify.mjs`、`r11-mutant.mjs`、`r10-ruletable-compare.mjs` 等），未写入仓库；未 `git add/commit/stash/checkout`；未派 agent；唯一写入仓库的文件为本报告。

---

## §6 结论

`M3M4-FR10-E01` 已由「目标显式、不猜」的类级修法关闭：`recordPageFact({taskId})` 让 engine 侧直写当前任务，`recordPageFactForWork` 让补捞侧对全部未结算轮各写一条、各归己轮 task；旧 `ORDER BY w.id DESC … LIMIT 1` 猜轮分支整体删除（仅剩注释）。自己构造的纯生产编排双轮反例两轮 `totalKnown=true/newPages=1/unknown=0`，engine 成功不外溢、0 轮返回 `[]`、任务行缺失跳过，结算取数按本轮（`roundIds` 源自 `listWorksByRound`）、`pagesBySource` 由本轮 facts 派生、批次 `pageKeys` 去重，跨轮不串。新增用例经 mutant 实测可证伪，全量 836/835/0、四校验器 PASS、体积 count=0、候选哈希 645394/83/0 与账目前后一致。五项逐条成立，未发现新的功能缺漏；描述层／设计选择问题全部降入 §4 观察项，不计入 FINAL。

FINAL: PASS/0
