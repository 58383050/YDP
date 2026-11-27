# B04 · M3+M4 整改 r11 —— 施工一审 r10（同一审核席续审，只读仓库）

## §0 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮判法（用户 2026-11-13 裁定，先于判读）**：只对**功能成立**阻断——功能未落地／实测判错／数字失真／崩溃／时序不收敛；同一事实两套表示、结算层猜测或旁路补偿；新增无调用方面、不可达分支、给不存在的东西加判定；缺可运行证据（测试空转、断言与实现同源、探针改写后不再能证伪）。报告措辞、散文归属、章节顺序、前后表述矛盾、账目描述与代码表述不一致、观察项未登记、旧报告未勘误**一律进 §观察项**，不计入 FINAL、不阻断、不要求重审。不因上一轮 `FAIL/2` 从紧，也不因 r11 自证充分从宽。

**对象**：`artifacts/B04/m3m4-srfix-r11.md`（末行 `M3M4 SR-FIX R11 DONE closed=2/2`，当前磁盘实测 11992 B）及其声明改动；上一轮 `artifacts/B04/m3m4-fix-review-r9.md`（`FINAL: FAIL/2`，`M3M4-FR9-E01/E02`）；二审 r4 `artifacts/B04/m3m4-second-review-r4.md`（`FAIL/4`）。
**边界**：只写本报告；未改 `src/`、`tests/`、`tools/`、`fill.json`、`rule-table.md`、其它 artifacts；未 `git add/commit/stash/checkout`；未派 agent。全部探针／变异体／日志写在 `D:/tmp/`。

---

## §1 候选哈希前后 + 83 件外两文件补核

`node D:/tmp/srfixhash3.cjs | tail -1`（83 件候选，主控基线 `TOTAL_BYTES=645399 FILES=83 MISSING=0`）：

```
改前（本席接手，审前实跑）                         TOTAL_BYTES=645399 FILES=83 MISSING=0
改后（全部检查含 Playwright 跑完后、写报告前实跑）   TOTAL_BYTES=645399 FILES=83 MISSING=0
```

前后一致，与基线一致。83 件外两件独立补核（`wc -c` + `sha256sum`）：

```
 3541 src/server/crawl/task-event-repository.js     sha256=b9b25bf5894a2911cd4ab00e3221d308fbb137752d96fd59a80a139df3eaf80d
11306 tests/integration/crawl/page-facts-backfill.test.js  sha256=b4c2375c109866a9943708d3e6650fccc738fbe7b917f781137a93cd5867d698
```

`git status --short -- src tests | wc -l` = 66（审前／写报告前两次一致）。pre-r11 探针归档 3 件在：`artifacts/B04/evidence/r9-e02-{ordering,crossround,revisited}-pre-r11.mjs`。

---

## §2 必判 1—8 逐条判定

### 必判 1 · FR9-E01 是否真关闭 → **关闭**

- **只剩事件 `id` 单一序**：`src/server/crawl/settlement.js:23-34` `latestPageFactEvent` 返回 `{ kind, id }`，`:30` `if (latest == null || e.id > latest.id)` 按事件 id 定序；`:26` `if (!roundIds.has(task.round_id)) continue;` 按轮过滤；`:29` 只认 `page_facts_pending/known` 两种 kind。无 ts 参与定序。
- **`successAfterPending` / `created_at > ts` 删净**：
  ```
  $ grep -rn "successAfterPending" src/server                 → 0 命中（C1_EXIT=1）
  $ grep -rnE "created_at *> *latest|latest\.ts|\.some\(.*created_at" src/server → 0 命中（C2_EXIT=1）
  ```
  用户原式 `grep -rn "created_at >" src/server` 唯一命中 `src/server/crawl/settlement.js:89`：
  `return { page, source: latest.source, state: latest.created_at >= windowStartedAt ? NEW : PREVIOUS };`
  —— 这是 `>=` 页态窗口比对（NEW/PREVIOUS，`:88` `group.at(-1)` 同口径），**不是**已删除的 `created_at > latest.ts` 成功事实猜测；grep 命中属 `>=` 子串，非缺陷。
- **N 分支仍成立**：`settlement.js:116` `if (pVersionRows.length === 0) return { pages: [], totalKnown: false };`（有 P 来源但无任何 P 版本行 → 不可核实）；`:117` `roundIds`、`:122-124` pending 守卫 `totalKnown=false`。有 P 版本行但本轮无成功事实时，不会误判已知。
- **r11 §2 三条改后输出抽验**（本席实跑改写版探针，`node --test`）：
  ```
  $ node --test D:/tmp/r9-e02-ordering.mjs
  SAME_MS_RESULT totalKnown=true（成功事实为准 → known；严格> 猜测已删，PASS）
  SKEW_RESULT   totalKnown=false（无成功事实绝不判已知；时间戳猜测已删，PASS）
  ℹ pass 2 / ℹ fail 0
  $ node --test D:/tmp/r9-e02-crossround.mjs
  CROSS_ROUND R1 totalKnown=false（结算只读事实流，不读 created_at；他轮行不冒充本轮，PASS）
  CROSS_ROUND_NEG R1 totalKnown=false（PASS）
  ℹ pass 2 / ℹ fail 0
  ```
  改前 `SAME_MS=false / SKEW=true / CROSS_ROUND R1=true`（r11 §2 引 r9 报告）已反转。

### 必判 2 · FR9-E02 是否真关闭 → **关闭**

- **回调只在确实成功取得页全集时触发**：`src/server/platform/works/backfill.js:22-27` `if (record.source === 'P' && Array.isArray(record.pages)) recordPageFacts?.(...)`；`backfill.js:59` `pRecord` 把 `pagesPending` 置 `pages: null` 并加 `record.pagesPending`（`:63`），故 `pagesPending`／`pages=null` 不触发。`backfill.js:19-21` 注释同口径。
- **组合根注入、`platform` 不 import `crawl`**：`src/server/main.js:107` `createBackfill(db, { recordPageFacts: ({ workId, source }) => crawlRepo.recordPageFact({ workId, source, kind: 'page_facts_known', ts: clock() }) })`；`grep -rn "from.*crawl" src/server/platform` → 0 命中（C4_EXIT=1）。
- **无真实行即 return null、不建行不预填**：`src/server/crawl/task-event-repository.js:29` `if (!task) return null;`（`:22-28` JOIN 无匹配 work/task 行时）。用例④ `tests/integration/crawl/page-facts-backfill.test.js` 断言 `known.length === 0 && 不预填`，`D:/tmp/r10-falsify.mjs` CASE④ real `returned=null knownCount=0 ASSERT_REAL=PASS`。回调形状实跑（`node D:/tmp/r10-callback-shapes.mjs`）：
  ```
  independent(P): fired= [{"workId":1,"source":"P"}]  (P 且 pages 为数组 → 触发)
  Y independent: fired= []  (source=Y → 不触发)
  Y merged_page/path: fired= []  (source=Y → 不触发)
  recordPageFact(no crawl_work row): returned= null works 0 -> 0 knownEvents 0 -> 0  NO_PREFILL= true
  ```
- **r11 §2 改后输出**：`A_BF={"revisited":1,...} EVENTS=["page_facts_pending","page_facts_known"]`、`A_DEFECT=false`、`D_ROUND newPages=1 ... unknown=0`；新增回归 `page-facts-backfill.test.js` 5/5 绿（用例③ `totalKnown=true/newPages=0/complete`、④ 不写事件仍 unknown）。

### 必判 3 · 是否引入新功能缺陷 → **发现 1 项阻断（见 §3）**

- **3a JOIN 跨轮**：`recordPageFact` 的 `ORDER BY w.id DESC, t.id DESC LIMIT 1` 在「同一 work 多个未结算轮」时把成功事实写到错误轮的任务上，造成跨轮事实污染、本轮实测判错。**成立、生产可达、阻断** → `M3M4-FR10-E01`（§3）。
- **3b 回调对 `independent`／`merged_page`**：`independent(P)` 触发回调，但 engine 未跑时该 work 无 `crawl_work` 行 → `recordPageFact` `return null` 不预填（`r10-callback-shapes.mjs` `NO_PREFILL=true`）；`merged_page` 是 Y/D 源准入结果（`src/server/platform/works/admission.js`），`record.source !== 'P'` 故 P 源回调不触发。且 `independent` 经 admission 落了 P 版本行、无 pending 事件 → `settlement.js:116` 不进 N 分支、`:122-124` 守卫不触发、`:136` `totalKnown=true`，**不永久 unknown**。→ 非功能缺漏：补捞本就无该 work 的待结算轮可归属，写不写 known 都不改变结算结论；「不预填」符合第 4 项。
- **3c `main.js` 19962 B（余 38 B）**：`wc -c src/server/main.js` = 19962。用户裁定「判阻断需给出后续必然超限的具体证据，否则列观察项」——本席未找到任何「下一次改动必然 >20000 B」的具体证据，`GT20000_COUNT=0` 仍成立。→ **§观察项**，不阻断。

### 必判 4 · 测试是否真能证伪 → **能**

- `node D:/tmp/r10-falsify.mjs`（变异体写 `D:/tmp/`，不触碰仓库）：
  ```
  CASE② assert(totalKnown===false): real=false ASSERT_REAL=PASS | mutant=true  ASSERT_MUTANT=RED(可证伪)   ← 把 settlement.js:122-124 改回旧 created_at > ts
  CASE⑤ assert(totalKnown===false): real=false ASSERT_REAL=PASS | mutant=true  ASSERT_MUTANT=RED(可证伪)
  CASE④ assert(known.length===0 && 不建行): real returned=null knownCount=0 ASSERT_REAL=PASS
  CASE④ mutant: returned=undefined threw=Cannot read properties of undefined (reading 'id') ASSERT_MUTANT=RED(可证伪)  ← 去掉 task-event-repository.js:29 return null
  ```
- **A-NEG 负断言非空转**：`node D:/tmp/r10-aneg.mjs` 自包含重建（生产路径 `engine.executeTask` 写 pending；真 `settlement.js` vs 删 `page_facts_pending` 守卫的变异模块）：
  ```
  EVENTS= [{"kind":"page_facts_pending","workId":1}] (有 pending、无 known)
  real   totalKnown= false
  mutant totalKnown= true (去 pending 守卫)
  A_NEG= RED(可证伪，非空转)
  ```
  （首次用「恢复 created_at>ts」变异体测 A-NEG 得「空转」——那不是 A-NEG 所防的回归；改用「去 pending 守卫」变异体后 RED，判定修正。变异模块 `D:/tmp/settlement-mutant3.mjs:122` 注释 `[MUTANT] 删除 pending 守卫：仅凭版本行存在即判已知` 佐证。）
- r9 三条探针改写版（`D:/tmp/r9-e02-ordering.mjs` / `r9-e02-crossround.mjs`，原件归档 `artifacts/B04/evidence/r9-e02-*-pre-r11.mjs`）注入组合根 `recordPageFacts` 并加「无成功事实绝不判已知」负断言；§2 抽验两探针均 `pass 2 / fail 0`，负断言经上 mutant 证实非空转。新增回归 `page-facts-backfill.test.js` 5/5 绿。

### 必判 5 · 账目指针 → **内容层无篡改（合规）；描述层偏差进 §观察项**

- `fill.json` 与 `artifacts/B04/evidence/m3m4-srfix-r11-fill-before.json` 递归扁平比对：
  ```
  TOTAL_DIFFS=6   —— 全为 rows.<seq>.loc，seq 615/621/622/626/630/632，全 engine.js，delta −12
  ```
  6 处均为行号机械平移（`engine.js:88—91→76—79`、`122—131→110—119`、`94—99→82—87`、`138→126`、`147—159→135—147`、`143—144→131—132`），判定字段 0 变动（`judge_field_diffs=0`）。
- `rule-table.md` 与导出器内存副本逐字节（`node D:/tmp/r10-ruletable-compare.mjs`，导出器会写盘故用内存副本比，未改仓内文件）：
  ```
  ROWS=315 FILLED=315
  GENERATED_BYTES=868066 ACTUAL_BYTES=868066
  GENERATED_SHA=8d0dbe86e3b965a0f5013dc08e97d24c7144cd8adc0b136eb01aac168a132eea
  ACTUAL_SHA  =8d0dbe86e3b965a0f5013dc08e97d24c7144cd8adc0b136eb01aac168a132eea
  IDENTICAL=true
  ```
  `node tools/verify-batch-table.mjs B04 | tail -1` → `PASS BATCH-TABLE B04`。
- **抽查落点**（读 `src/server/crawl/engine.js` 全文 175 行）：6 处改后行号文字与改前同段 −12 平移机械一致；但部分 loc 描述语义与落点文字存在历史漂移（例 seq 615 `engine.js:76—79` 现为 `crawl_task_event kind='pair'` 回执 detail 段 `:73-84`；seq 626 `engine.js:126` 为 `rounds.closeIfIdle(round.id)`，而「增量进行中不启动」实际在 `:149`）。按裁定「账目描述与代码表述不一致」→ **§观察项**，不阻断、不计入 FINAL、不要求重审。

### 必判 6 · 不回归 → **成立**

- G-CAND-212 三项互斥：`tests/integration/crawl/task-routes-round.test.js:124` `p.pendingPages===1`、`:125` `p.newPages+p.dupPages+p.pendingPages===5`（同一页不双计）、`:132` `y.pendingPages===0`（p4 待确认页属主是 P，不按 workSources 广播给 Y）；`:83` 未知集合 `pendingPages===null`。
  ```
  $ node --test tests/integration/crawl/task-routes-round.test.js
  ℹ tests 5 / ℹ pass 5 / ℹ fail 0
  ```
- `newPages` 0/null 两情形：r11 §2 用例③ `newPages=0`（revisited 成功）、用例④ `newPages=null`（无事实仍 unknown）；`node D:/tmp/r10-crossround.mjs` 亦见 `R1 ... newPages: null` / `R2 ... newPages: 0|1`。`counters.js` 未知→`newPageTotal: null`、`workCounts` null 的口径未变。
- pendingPages 按属主：`:132` 断言仍在且 5/5 绿。

### 必判 7 · 候选一致性与 gate → **全绿**

```
$ node --test 2>&1 | grep -E "tests |pass |fail |cancelled |skipped "
ℹ tests 834 / ℹ pass 833 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1
$ node tools/verify-batch-plan.mjs      | tail -1   PASS V1–V7
$ node tools/verify-schedule.mjs        | tail -1   PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04 | tail -1   PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs         | tail -1   PASS ZERO-READER keys=800
$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000   GT20000_COUNT=0   （PowerShell 规范口径）
$ find src tests -type f -size +20000c | wc -l                  FIND_GT20000: 0    （Bash 辅口径）
$ wc -c src/server/main.js                                      19962
$ git status --short -- src tests | wc -l                        66（审前／写报告前一致）
```
候选哈希见 §1（645399/83/0 前后一致）。

### 必判 8 · 五项逐条表态

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **不成立（阻断）** | FR9-E01/E02 已关闭且有可运行证据；但 §3 `M3M4-FR10-E01` 使「本轮成功取到页全集」仍被实测判为 `totalKnown=false/newPages=null`，且他轮凭该事实算出 `newPages=1` —— 实测判错／数字失真，落在裁定阻断项 |
| 2 模块化 | 成立 | `node --test` 834/833/0；依赖单向（`platform` 不 import crawl，`main.js:107` 注入）；`GT20000_COUNT=0`。main.js 38 B 余量按裁定列观察项 |
| 3 禁止补丁套补丁 | 成立（但写者侧猜轮触及边界） | `task-event-repository.js:21` 唯一写者＋`settlement.js:23-34/118-124` 唯一判读者；`successAfterPending` 0 命中；engine 与补捞共用同一写函数、无第二份 `appendTaskEvent` 组装。**JOIN `ORDER BY w.id DESC` 在多未结算轮下「猜最近一条」属写者侧猜测**，见 §3 |
| 4 禁止给不存在的东西加判定 | 成立 | `:29` `if(!task) return null` 不建任务/不预填；`PASS ZERO-READER keys=800`；A-NEG 负断言 `RED(可证伪，非空转)` |
| 5 良好修改空间 | 成立（描述层偏差观察项） | 5 源文件净 +8 行（r11 §3）、单一 `crawl_task_event` 事实流按 id 定序、指针只改 6 处 `loc`；loc 描述语义漂移按裁定进观察项 |

---

## §3 新发现缺陷

### M3M4-FR10-E01 · `recordPageFact` 跨轮写错 task，污染两轮结算（阻断）

- **现象**：`src/server/crawl/task-event-repository.js:21-31` `recordPageFact` 用 JOIN 解析写入目标：
  ```js
  const task = one(
    `SELECT t.* FROM crawl_work w
      JOIN crawl_task t ON t.round_id = w.round_id AND t.artist_id = w.artist_id
      WHERE w.work_id = ? AND w.source = ? AND w.settlement != 'settled'
      ORDER BY w.id DESC, t.id DESC LIMIT 1`, workId, source);
  if (!task) return null;
  return this.appendTaskEvent({ taskId: task.id, ts, kind, detail: { workId } });
  ```
  选的是「`w.id` 最大的未结算轮」的 task，**不是产生该事实的当前任务／当前轮**。而结算 `src/server/crawl/settlement.js:117` `roundIds = new Set(rows.map(r => r.round_id))`、`:23-34` `latestPageFactEvent` 只扫该轮 `roundIds` 内的 task 事件。于是当同一 work 在多个未结算轮都有 `crawl_work` 行时：
  - 产生成功的轮 R1 在自己 task 上看不到 `page_facts_known`，`settlement.js:122-124` 仍按最新 pending 判 → `totalKnown=false / newPages=null / unknown=1`（**本轮已成功取得页全集却被判不可核实**）；
  - 另一轮 R2「捡到」写到它 task 上的 known 事件 → `totalKnown=true / newPages=1`（**本轮无成功事实却判已知，并凭他轮版本行算出新增**）。
- **复现命令 + 实际输出**（3 个纯生产函数探针，均在 `D:/tmp`，不手工 `insert crawl_work`、不手工 `openRescanRound`）：
  ```
  $ node D:/tmp/r10-reachability.mjs     # runTasks() → queue.submit(7) → enqueueRescan()，纯生产编排
  after runTasks: R1 status= settling countActiveIncrementalTasks= 0 countPendingWorks(R1)= 1
  ROUNDS= [{"id":1,"kind":"incremental","status":"settling"},{"id":2,"kind":"full-rescan","status":"settling"}]
  WORK_ROWS= [{"id":1,"round_id":1,"work_id":1,"source":"P","settlement":"pending_settle"},
              {"id":2,"round_id":2,"work_id":1,"source":"P","settlement":"pending_settle"}]
  TWO_UNSETTLED_ROUNDS_SAME_WORK= true
  EVENTS_after_backfill= [{"id":1,"task_id":1,"kind":"page_facts_pending"},
                          {"id":2,"task_id":2,"kind":"page_facts_pending"},
                          {"id":3,"task_id":2,"kind":"page_facts_known"}]     ← known 落到 R2 的 task
  JUDGE= {"round":1,"totalKnown":false,"newPages":null,"unknown":1}
  JUDGE= {"round":2,"totalKnown":true,"newPages":1,"unknown":0}

  $ node D:/tmp/r10-crossround-d.mjs     # R1 可恢复重试自身成功（versioned，真实新增 h1）
  KNOWN_EVENT_TASK_IDS= [2] (T1=1 T2=2 T3=3)
  KNOWN_LANDED_ON= R2_TASK(HIS_ROUND)
  R1_FACTS= {"totalKnown":false,"newPages":null,"unknown":1,"workCounts":{"completeWorks":null,"partialWorks":null}}
  R1_STILL_UNKNOWN_AFTER_OWN_SUCCESS= true

  $ node D:/tmp/r10-crossround.mjs       # repository 级最小反例 + 生产链
  KNOWN_LANDED_ON= R2_TASK   R1_STILL_UNKNOWN= true   R2_RESOLVED= true
  ```
- **可达性（非虚构状态）**：`engine.runTasks()` 后 R1 为 `settling`（可恢复期暂不结算，结算唯一位 `rounds.closeIfIdle`，`settlement.js:140-142` 只把该轮 work 行标 settled）；`queue.submit(7)` + `engine.enqueueRescan()` 打开 R2。两轮 work 行均 `pending_settle`、同 `work_id` 是生产编排自然状态（`ROUNDS` 两行均 `settling`）。
- **为何是 r11 引入（修好 A 坏 B）**：r11 报告 §2 line 48 自认「`engine.js:53-56` pending/known 改走同一 `repository.recordPageFact`」；§3 净行数 `engine.js 187→175 / −12`、`task-event-repository.js 51→67 / +16`。改前 `engine.processRecord` 用 `appendTaskEvent({ taskId: task.id, ... })` 直写「当前任务＝当前轮」，无串轮；r11 为让补捞侧（无 taskId）复用同一写者，把 engine 侧也改成 JOIN 猜「w.id 最大」行——**丢弃了 engine 本已具备的 task 上下文**，补捞侧得利、engine 侧受损。
- **违反项**：第 1 项（功能完整：本轮实测判错、`newPages` 数字失真）；第 3 项（写者侧按 `w.id` 猜轮＝猜测／旁路补偿，同一成功事实被两轮各取所需）；并触及第 5 项（同一事实跨轮两套归属）。
- **为何阻断**：落在用户 2026-11-13 裁定「只对功能成立阻断」的「实测判错／数字失真」「同一事实两套表示、结算层猜测或旁路补偿」，且有 3 条 `命令 + 实际输出` 可运行证据、生产编排可达；**非描述层**，不得以「报告措辞／章节顺序」降格。

---

## §4 未验证项与观察项分列

### 未验证项
- **无**。必判 1—8 均有 `文件:行` 或 `命令 + 实际输出` 支撑；Playwright 前提已按字面核实并履行（见 §5 环境噪音）。

### 观察项（描述层；按裁定不计入 FINAL、不阻断、不要求重审）
1. r11 任务书称审核对象 `12722 B`，当前磁盘实测 `11992 B`；交接摘要称 `git status --short -- src tests` 65 行，实测 66 行 —— 一律以当前磁盘为准。
2. `task-event-repository.js:16-20` 注释称「不猜、不遍历全部轮」，与 `ORDER BY w.id DESC, t.id DESC LIMIT 1` 在多未结算轮下「猜最近一条」措辞矛盾 —— 描述层（真实阻断按行为判，见 §3）。
3. `fill.json` 6 处 loc 描述语义与落点文字的历史漂移（必判 5 抽查）——「账目描述与代码表述不一致」，描述层。
4. `grep -rn "created_at >" src/server` 命中 `settlement.js:89` 为 `>=` 页态窗口比对，非事实猜测 —— grep 期望解释，非缺陷。
5. `main.js` 19962 B / 余 38 B，无「下一次改动必然超限」具体证据 —— 按裁定列观察项。
6. r11 §6 自认「3 条 r9 探针按诚实语义改写、§2 命令同名但断言语义不同」；旧报告 `m3m4-srfix-r10.md`、`m3m4-fix-review-r9.md` 未勘误；观察项未登记、章节顺序、前后表述矛盾 —— 描述层。

---

## §5 环境噪音（如实登记，不影响 FINAL）

- **Playwright 前提核实**：用户要求 `git status --short -- src tests` + `git diff -- '*src/web/*'` 核实「r11 diff 未触及 `src/web/**`」。
  ```
  $ git diff --name-only -- '*src/web/*'
  src/web/App.vue / src/web/main.js / src/web/shell/AppBar.vue / src/web/shell/routes.js / src/web/shell/store.js
  ```
  这 5 件是**累计工作树 diff（相对 HEAD）**，mtime 均为 2026-11-11/12；r11 六件改动文件 mtime 均为 2026-11-13 07:41–07:45，即 **r11 增量本身未触及 web**。按字面「前提不成立才跑」，本席仍跑了 Playwright（宁多测不漏测），未把它当作不跑的借口。
- **Playwright 全量**：`E2E_EXIT=1`、`78 passed / 34 did not run (3.3m)`，日志 `D:/tmp/r10-e2e-final.txt` 多处 `FATAL ERROR: NewSpace::EnsureCurrentCapacity / Zone Allocation failed - process out of memory`、`Page crashed`、`worker process exited unexpectedly (code=134 / 3221226505 / 2147483651)`、`page.goto: Target page, context or browser has been closed` —— **并发 Chromium OOM，非断言失败、非产品缺陷**。
- **隔离重跑证实**：`npx playwright test <OOM 最严重的 3 spec> --workers=2` → `ISO_EXIT=0 / 19 passed (11.1s)`（`account-buttons-interaction.spec.js` / `artist-panel/fast-scroll.spec.js` / `artist-panel/exception-filter.spec.js`），全绿。按裁定环境噪音不计入 FINAL。
- **截图副产物**：Playwright 运行刷新了 `artifacts/B03/screenshots/` 下既有 untracked PNG（E2E auto fixture 固有落图，prove-it 阶段已登记 192 张）；`git status --short -- artifacts/B03/screenshots | wc -l` = 184 件，均既有 untracked 资产，**未新增需追踪文件**；`git status --short -- src tests` = 66、候选 83 件哈希 645399 前后一致 → src/tests/候选/账目未被触及。
- **Windows/Git Bash**：`PATH="/c/Program Files/nodejs:$PATH"` 供 Playwright `webServer` 找到 node；输出含 mojibake，断言与汇总取自原始日志 `D:/tmp/*.txt`。本席所有探针／变异体／日志写 `D:/tmp/`，未写入仓库；未 `git add/commit/stash/checkout`；未派 agent。

---

## §6 结论

FR9-E01、FR9-E02 两类级修法确已关闭，gate 全绿、账目内容层无篡改、测试可证伪、不回归成立。但 r11 把 `engine.processRecord` 的页事实写入从「当前 task 直写」改为经 `recordPageFact` JOIN 猜「w.id 最大未结算轮」，在两轮并存这一生产可达状态下写错 task，导致本轮实测判错与他轮数字失真（`M3M4-FR10-E01`）。按用户 2026-11-13「只对功能成立阻断」裁定，此项为功能缺陷、非描述层，须阻断；描述层问题全部降入 §观察项。五项中第 1 项（并触及第 3/5 项）不成立。

FINAL: FAIL/1
