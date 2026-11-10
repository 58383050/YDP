# B04 M1 一审 r5 — 整改 r4 复核（二审 r1 的 E01—E05 是否关闭）

- 被审候选：`artifacts/B04/m1-remediation-r4.md`（14655 B / `FC6AAA4A…2A15`，`FINAL: 5/5 已改`）及其 5 个代码文件落点、30 行判值、`m1-report.md` 重写段。
- 对照判据：`artifacts/B04/m1-second-review-r1.md`（17666 B，`FINAL: FAIL/5`，BSR1-E01…E05）与 `ledger/BATCH_PLAN.md` §6.1（L216—226、L245—252）、`AGENTS.md` 五项最高要求。
- 本轮范围：核 E01—E05 是否关闭 ＋ P1/P2 精度 ＋ 本轮改动是否引入新违反。**未重开已 PASS 的 B04 方案；未重开 r1—r4 已接受、未被二审推翻的口径**（一审 r4 对 `:220`/`:221` 括注的接受见 `m1-first-review-r4.md:36`）。
- 执行方式：`--mode exec` 只读。未读 `HANDOFF.md`、`PLAYBOOK.md`、`artifacts/B03/`；未进 plan mode / `ExitPlanMode`；未 `AskUserQuestion`；未以提问收尾。除本报告外未写任何文件，未 `git add/commit/tag`，未触碰 fill.json / rule-table / CSV / ledger / 001—009。
- 候选一致性：8 件候选 SHA256 前 8／后 4 与派单逐一相符（见「复跑输出」第 9 段），候选字节集合法。

## 结论

**PASS，阻断 0。**

| 阻断 | 二审 r1 | 本轮判值 | 一句话依据 |
|---|---|---|---|
| **E01** | FAIL | **关闭** | `m1-report.md:45` 豁免口径整段删除（派单三个同义词全文 0 命中），改为「任一段无生产链→整行未实现」；30 行按 L218/217/247 独立重判＝**已实现 3（614/617/619）、未实现 26、待依赖 1（625 @M4）**，与二审独立判值表 `:27—56` 逐行一致；§4-1（`:91`）计数＝§2 逐行计数（3/26/1）；§5 覆盖全部 26 行且各有可追去向 |
| **E02** | FAIL | **关闭** | `src/server/` 内 `getFetchScope(artistId) != null` **0 命中**；`isManaged` 单处实现于 `scope.js:14`，`main.js:39` 导入、`main.js:240` 只消费；`routes.js:18` 为消费注入参数（非第二实现）；625 的 400 分支实跑 pass（0 fail） |
| **E03** | FAIL | **关闭** | `engine.js:35—40` revisited 仅在「已有成功相似度回执」才整条跳过；`repository.js:143—154` 只读、与 `listPairReceipts`（`:127—139`）同取最新 `kind='pair'` 回执的 `similarityOk`，无第二套判定集；新用例 `637/GM-325 …` 以**内容完全不变**证「失败→重试→成功入流」并含「已成功不再调用 similarity」反例 |
| **E04** | FAIL | **关闭** | `engine.js:118—127` `for(;;)` 把 `resumeYielded()` 移入取空分支，一次 `runTasks()` 内完成「让位→高档→同调用接续至 done」；`scheduler.js` 对外面未扩（7 方法均有消费方）；新用例以「唯一一次调用返回时 low.status=done」区分同一调用接续 |
| **E05** | FAIL | **关闭** | 三条字面在 `main.js` `grep -c` ＝ **1/1/1**；`:51` 主锚改 `register() {` 方法体（非调用位）；`:43` 缩写表无「同址除外」逃逸（0 命中）；报告 `MJ:[0-9]+`／`main.js:[0-9]+` 严格 **0 命中** |

## 逐项判定

| # | 判定项 | 结论 | 依据（file:line／命令＋实际输出） |
|---:|---|---|---|
| 1 | **E01 关闭？**（豁免措辞、30 行独立重判、§4-1＝§2、§5 覆盖 26 行） | **PASS** | ① `:45` 全文实读为「凡本行义务段含任一段无生产调用链→整行未实现（L219/L247）；仅当义务段全部为否定型（L217 甲）或全部段均有生产链才可已实现」；派单词面 `机制类|不含触发语义|不要求生产链|义务段不含触发|机制函数|机制／判定|豁免口径` **0 命中**，`:43` `同址|除外` **0 命中**。② 独立重判拿编号回 `ledger/rules.jsonl`：614＝GM-048「启动时按既有调度触发」（`main.js:269/270`→`:212`→`rounds.js:15` 启动链；刷新不触发／手动重扫保留＝甲，缺席可证），617＝GM-059（`main.js:218 decideFetchMode(accounts[0])`→`scope.js:7`→落 task.scope），619＝GM-126（`main.js:218`→`scheduler.js:26 ensureTask` 去重）——**三段均有生产链**；624 GM-218「历史全量重扫／只补缺漏」、627 GM-221「防重复执行」、628 GM-222「恢复排队执行」、633 GM-241「按进入顺序执行」、634 GM-242「不漏处理任务范围」、637 GM-325「成功项先行发布」——**均含 engine/gates 执行段且 `createEngine`/`createGates` 在 src 无生产调用方**，按 L247 整行未实现。与 `m1-second-review-r1.md:27—56` 独立判值表 30 行逐行相符（3 已实现 / 26 未实现 / 1 待依赖）。③ §4-1（`:91`）3/26/1 ＝ §2 grep 实测 `yishixian=3 weishixian=26 dailai=1`，合计 30。④ §5-1（`:99`）列 21 行、§5-3（`:101`）补 618/622/629/635、§5-4（`:102`）补 638，26 行各有去向（组合根接线／@M2／@M3／@M4／B06／欠账清单第 1—4 条），逐行可追 |
| 2 | **E02 关闭？**（单处实现、routes.js:18 理由、行为不变） | **PASS** | `Select-String src/server -Recurse 'getFetchScope\(artistId\)\s*!=\s*null'` → **0**；`isManaged` 命中恰 5 处：`scope.js:14`（唯一定义）、`main.js:39`（import）、`main.js:240`（生产装配消费）、`routes.js:6`（注入形参）、`routes.js:18`（`if (!isManaged(artistId))` 调用注入函数）——`routes.js:18` 是「消费注入参数」而非重算 `fetchScopeRow != null`，理由成立。`scope.js:11—13` 注释「组合根消费它注入路由层，由路由以 400 拒绝」与真实调用方一致。行为未变：`rescan-queue.test.js` 6 例（含 625 的 400 分支）在 `node --test` 0 fail 下通过；`scope.js:14 isManaged(row) = row != null` 与原闭包语义等价 |
| 3 | **E03 关闭？**（跳过条件、只读同语义、新用例含反例、无伪造重试） | **PASS** | `engine.js:35` `if (result.result === 'revisited')` → `:39` `if (repository.hasSuccessfulPairReceipt({source,sourcePid})) return;`，失败/缺失回执照常落 `submitCandidate`→尺寸确认→`pairs.cover`→`pairs.similarity`→`appendTaskEvent(kind:'pair')`（`:41—73`）。`repository.js:143—154` 仅 `one(SELECT … ORDER BY e.id DESC LIMIT 1)`，无写路径；与 `listPairReceipts`（`:127—139`，同表 `kind='pair'`、同字段 `similarityOk`、`ORDER BY e.id` + Map 末写＝最新一条）**同一「最新一条」语义**，未建第二套判定集或新表/列。新用例 `tests/unit/crawl/engine.test.js:134—163`：`fetchRecords: async () => [yRecord(10)]`（`:147` 注释「内容完全不变（同一 contentKey → revisited）」），首轮 `ok:false`→`simCalls=1`、`releaseSet=0`（`:151—152`）；第二轮设 `failSim=false`→`simCalls=2`、`releaseSet=1`（`:157—158`）；第三轮反例 `simCalls=2`（`:162`，「已成功配对的记录 revisited 不重算」）。未改 contentKey、未造新记录。消费方 `engine.js:39` 唯一，`verify-readers` PASS `keys=635` |
| 4 | **E04 关闭？**（同调用接续、无死循环、无调度面扩张、断言可区分） | **PASS** | `engine.js:118—127`：`for(;;){ let task=scheduler.claimNext(); if(!task){ scheduler.resumeYielded(); task=scheduler.claimNext(); if(!task) break; } await executeTask(task); }`——queued 取空即归队 yielding 并立即再认领，不等下一次触发。`scheduler.js:41—50` `claimNext` 只取 `queued`、按 tier 升序；`:54—61` `atBoundary` 仅在存在更高档 queued 时置 yielding；`:64—68` `resumeYielded` 把 yielding→queued；高档先被取完、低档归队后无更高档→`executeTask` 正常收尾 `complete(task.id)`，下一轮取空→break，**无 yielded/claimNext 无限交替**；实测 `node --test` 未挂起。scheduler 仅导出 `createScheduler`，7 方法均有消费方，r4 未新增对外方法（r4 §1 E04 自述「scheduler 未改」，`git diff --name-only -- src/ tests/` 不含 scheduler.js）。新用例 `engine.test.js:165—200`：`await engine.runTasks(); // 唯一一次调用`（`:191`），断言 `low.status==='done'` 且明写「同一 runTasks 调用返回时为 done（而非 queued/yielding）」（`:194`）、`high.status==='done'`（`:195`）、`fetched=['u2','u1','u2']`（`:196`）、`paired=['90','10','11','12']`（`:197`）、`paired.filter(p=>p==='10').length===1`（`:198`）、`progress_json={account:0,record:3}`（`:199`）——可区分「同一调用接续」与「下一次触发接续」；与 `DECISION_LEDGER.md:73` D019-3「高优先级任务结束后立即接续被暂停的任务，按已持久化进度继续」一致 |
| 5 | **E05 关闭？**（三字面唯一命中、`:51` 方法体、`:43` 无逃逸、零裸行号） | **PASS** | `main.js` 实测 `grep -c`：`qualifyPixivPorts(auth.accountUid).then(`＝**1**（`:269`）、`register() {`＝**1**（`:212`）、`createCrawlRoutes({ queue: crawlQueue`＝**1**（`:240`）；614 两分支全字面各＝1（`:269`/`:270`）；`crawlScheduler.recover()`／`crawlQueue.recover()` 各＝1（`:220`/`:221`）。`m1-report.md:51` 主锚为「MJ `register() {` 方法体」，括注两个 recover 符号各 1 命中，确指方法体（`:212—223`）而非调用位。`:43` 缩写表声明「不以裸行号作锚，凡引 main.js 一律给唯一可 grep 的符号字面，该文件内 grep -c = 1」，无「同址除外」类逃逸（0 命中）。报告严格 `MJ:[0-9]+|main.js:[0-9]+` ＝**0 命中**；残留一处 `（MJ :221）` 括注见观察项 O1，非唯一锚点、不使 E05 未关闭。二审 r1 E05「无需为了锚点修改产品控制流」得到遵守（`git diff main.js` 仅为 M1 装配＋E02 改装配，锚点改动全在报告） |
| 6 | **P1/P2 精度** | **PASS** | P1：`grep -c "^test("` 逐文件实测 `engine 8 / gates 9 / queue 7 / scheduler 5 / scope 4`（unit **33**）＋ `engine-egress 3 / gates-flow 6 / rescan-queue 6 / rounds 5`（integration **20**）＝**53**，与 `m1-report.md:82` 逐字一致（二审 r1 `:122` 的 31＋20 已因新增 E03/E04 两用例更正为 33＋20）。P2：`engine-egress.test.js:18` 确为 `const pool = stubPool();`（替身定义 `_refresh-helpers.js:20`，只记录 calls 并 `fn(null,0)`，无真实端口仲裁）；`m1-report.md:75` 现表述「验证以注入替身承载请求 tier 参数传递，不证明真实池仲裁在本用例运行」，如实 |
| 7 | **本轮改动无新违反？**（最小改动、单处职责、新导出有消费方、断言未弱化、依赖方向） | **PASS** | r4 自报 5 文件字节 `engine.js 7717→8215`、`repository.js 9606→10260`、`main.js 15497→15511`、`scope.js 917→1029`、`engine.test.js 7516→11612`（r4 `:91`）；`git diff --name-only -- src/ tests/` 仅 3 个已跟踪文件（main.js、db.test.js、egress-whitelist.test.js），后两者为 M1 建工期既有改动（新增 010 五表期望、登记 engine 出网白名单），非 r4 新增；19 个 untracked 为 M1 自建模块。无新文件／新层／开关／回退／`--no-verify`。`hasSuccessfulPairReceipt` 消费方＝`engine.js:39`，`verify-readers` PASS `keys=635`。新两用例未弱化既有用例：`rescan-queue.test.js` 未在 diff 中，626 段（L99—121）**5 断言**、632 段（L145—171）**5 断言**，全文件 `await engine.enqueueRescan()` **6 次**（两段各 2 次仍在位）；既有用例 0 fail 佐证 E03 语义变更未破坏「1033 复用」「639 只补缺漏」「1033 复用（integration）」。依赖方向：`src/server/crawl/*.js` 的上层 import 仅 `repository.js:4 → ../db.js`（向下）与 `rounds.js:7 → node:crypto`（标准库），`routes.js` 无反向 import，`routes → crawl/* → repository → db` 成立 |
| 8 | **gate 复跑**（抄实际输出） | **PASS** | `node --test`：**tests 695 / pass 694 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 10131.1037**；`npx playwright test --reporter=line`：**83 passed (38.5s)**；`>20000 B`：**count=0**；四校验器末行 `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B04` / `PASS ZERO-READER keys=635`；`git status --porcelain -uall -- src/ tests/` **22 行**（3 M ＋19 ??）；`git diff --numstat -- src/server/main.js` ＝ `41  2`（与主控实测相符）。详见「复跑输出」 |
| 9 | **五项最高要求逐条** | **PASS（5/5）** | ①功能完整：30 行逐行有落点＋证据＋判值，gate 全绿，26 未实现／1 待依赖逐条有归属（§5 与欠账清单），G 行终态按第二段统一执行、本 M 未做勾选表判定，符合第一段收口。②模块化：依赖单向、53 例 `node --test` 领域脱离 UI 可测、单文件 ≤20000 B（count=0，`pre-commit` 钩子未被绕过）。③禁止补丁套补丁：E02 消除「已管理」双实现、E03 复用既有 `findRecord`/`listPairReceipts`/`crawl_task_event` 单一存储、E04 落回 `runTasks` 既有循环，无覆写/旁路/兼容层。④禁止给不存在的东西加判定：新导出 `hasSuccessfulPairReceipt` 有真实消费方（`verify-readers` PASS）；`createEngine`/`createGates` 生产接线缺位在 §5-1 登记为**功能欠账**，§4 第 4 项明写「不以第 4 项自证覆盖」，未借第 4 项为缺口辩护。⑤良好修改空间：E02 后「已管理」单处表示（`scope.isManaged`）、E04 未扩 scheduler 对外面、报告锚点改唯一符号字面使 main.js 注释增删不再联动、r4 仅 5 文件就地最小改动 |

## 阻断明细

无。

## 观察项

- **O1（非阻断，精度）**：`m1-report.md:63`（628 行）保留一处 `（MJ :221）` 括注；严格 `MJ:[0-9]+|main.js:[0-9]+` 扫描＝0 命中，宽松 `MJ\s*:\s*[0-9]+` 扫描＝1 命中即此行。该行主锚为唯一符号字面 `crawlQueue.recover()`（在 `main.js` `grep -c`＝1，`:51` 已声明「各 grep -c=1」），`:221` 仅为括注，未使裸行号成为唯一锚点，不违反 `BATCH_PLAN.md:223`；`:51` 同型 `:220`/`:221` 括注已由一审 r4（`:36`）接受、二审 r1 O2（`:114`）明确不要求删除旧行号。但 `:43` 自述「不写行号」，下次内容层修订时可把该括注也换成符号字面以消歧。**不构成 E05 未关闭**。
- **O2（非阻断，测试注入面）**：`tests/integration/crawl/rescan-queue.test.js:39` 仍以 `isManaged: (artistId) => identity.getFetchScope(artistId) != null` 自行注入谓词，未直接消费 `scope.isManaged`。因 `isManaged(row) ≡ row != null`，625 的 400 分支仍通过，且 E02 关注的是生产面 `src/server/`（0 命中重复实现）；但测试断言未直接覆盖权威函数本身，建议后续在测试装配处改为消费 `scope.isManaged` 以闭合证据链。
- **O3（非阻断，E03 口径自述）**：r4 §5-3（`:105`）自陈 `hasSuccessfulPairReceipt` 采「任意轮最新回执」（跨轮成功即不重算），而 `listPairReceipts` 为轮内最新。二者派生自同一 `crawl_task_event(kind='pair')` 单一存储、同一 `similarityOk` 字段、同一「最大 e.id＝最新」规则，仅查询范围因决策对象不同（engine 重试 vs gates 本轮发布）而不同；且「跨轮成功不再重算」正是 SUP-05 D019-2（`DECISION_LEDGER.md:72`）所需语义。派单第 3 项「同语义（最新一条）」成立，无第二套判定集。此口径自述可随下次内容层修订并入 `m1-report.md` §5。
- **O4（非阻断，出网白名单前向登记）**：`tests/unit/platform/egress-whitelist.test.js:28` 登记 `src/server/crawl/engine.js`（`git diff` ＋2 行，M1 建工期既有改动，非 r4 新增），而 `engine.js` 当前无直接 `import http-get.js`。守卫（`:52—59`）只约束「实际 import 者须在白名单」，不约束「白名单条目须已 import」；同表已有 `identity/identify.js`（M5 未落盘）、`crawl/port-observer.js`（M3）等前向条目，属 `方案 §2.4/§3.3` 既定登记。`m1-report.md` §5-6（`:104`）已如实自陈并请审核裁定；按「不重开已 PASS 方案」维持，不构成第 4 项「给不存在的东西加判定」的产品判定。
- **O5（非阻断，范围外残留）**：`m1-report.md` §5-7（`:105`）登记工作区 `M HANDOFF.md` 与未跟踪 `test-results/`；本轮 `git status --porcelain -uall -- src/ tests/` 22 行不含此二者，属范围外残留，未触碰、未升级。二审 r1 O5（`:117`）同判。

## 复跑输出

**1）`node --test`（裸全仓自发现，PowerShell 实跑，`Select-Object -Last 12`）**

```text
ℹ tests 695
ℹ suites 0
ℹ pass 694
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10131.1037
```

**2）`npx.cmd playwright test --reporter=line`（实跑，末 6 行）**

```text
[82/83] [chromium] › tests\e2e\artist-panel\panel-shell.spec.js:270:1 › 66 平台+稳定账号 UID 精确检索并定位…
[83/83] [chromium] › tests\e2e\platform-connection.spec.js:36:1 › 816 (1)(2)：断链时按钮不置灰仍可点…
  83 passed (38.5s)
```

**3）单文件体积机检**

```text
Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000  →  Count = 0
```

**4）四条校验器（末行）**

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B04
PASS ZERO-READER keys=635
```

**5）git 状态与改动**

```text
git status --porcelain -uall -- src/ tests/  →  22 行
 M src/server/main.js
 M tests/integration/server/db.test.js
 M tests/unit/platform/egress-whitelist.test.js
?? src/server/crawl/engine.js
?? src/server/crawl/gates.js
?? src/server/crawl/queue.js
?? src/server/crawl/repository.js
?? src/server/crawl/rounds.js
?? src/server/crawl/routes.js
?? src/server/crawl/scheduler.js
?? src/server/crawl/scope.js
?? src/server/db/migrations/010_crawl.sql
?? tests/integration/crawl/engine-egress.test.js
?? tests/integration/crawl/gates-flow.test.js
?? tests/integration/crawl/rescan-queue.test.js
?? tests/integration/crawl/rounds.test.js
?? tests/unit/crawl/_crawl-fixture.js
?? tests/unit/crawl/engine.test.js
?? tests/unit/crawl/gates.test.js
?? tests/unit/crawl/queue.test.js
?? tests/unit/crawl/scheduler.test.js
?? tests/unit/crawl/scope.test.js

git diff --numstat -- src/server/main.js  →  41  2  src/server/main.js
git diff --numstat -- tests/             →  6  0  tests/integration/server/db.test.js
                                           2  0  tests/unit/platform/egress-whitelist.test.js
```

**6）E02／E05 锚点与豁免措辞扫描**

```text
src/server/ 'getFetchScope(artistId) != null'                 → 0 命中
src/server/ 'isManaged' 命中  → main.js:39, main.js:240, routes.js:6, routes.js:18, scope.js:14
main.js grep -c：qualifyPixivPorts(auth.accountUid).then( → 1
                 register() {                             → 1
                 createCrawlRoutes({ queue: crawlQueue     → 1
                 crawlScheduler.recover()                  → 1
                 crawlQueue.recover()                      → 1
                 614 授权分支全字面                          → 1
                 614 无授权分支全字面                        → 1
                 crawlStartup.register()                   → 2（两分支；报告不再以其为锚）
m1-report.md '机制类|不含触发语义|不要求生产链|义务段不含触发|机制函数|机制／判定|豁免口径' → 0
m1-report.md '同址|除外'                                   → 0
m1-report.md 'MJ:[0-9]+|main\.js:[0-9]+'                  → 0
m1-report.md 判值计数  → **已实现** 3 / **未实现（欠账）** 26 / **待依赖** 1
```

**7）crawl 用例数（`grep -c "^test("`）与断言未弱化**

```text
unit      : engine 8 / gates 9 / queue 7 / scheduler 5 / scope 4      = 33
integration: engine-egress 3 / gates-flow 6 / rescan-queue 6 / rounds 5 = 20
total     = 53（与 m1-report.md:82 一致）
rescan-queue.test.js 626 段 L99—121 断言数 = 5；632 段 L145—171 断言数 = 5
'await engine.enqueueRescan()' 全文件 = 6（626/632 两段各 2 次仍在位）
```

**8）`engine-egress.test.js` 的 `stubPool`**

```text
:18  const pool = stubPool();        // 替身定义 _refresh-helpers.js:20，仅记录 calls 并 fn(null,0)
m1-report.md:75  「验证以注入替身承载请求 tier 参数传递，不证明真实池仲裁在本用例运行」→ 如实
```

**9）候选哈希（Get-FileHash SHA256，前 8／后 4）与派单逐一相符**

```text
m1-report.md          25041  E5AE7FE3...7D26
m1-remediation-r4.md  14655  FC6AAA4A...2A15
main.js               15511  68C6E712...1083
engine.js              8215  C0AE1735...A2E9
repository.js         10260  7FEC0D30...2E85
scope.js               1029  11FFB338...C791
engine.test.js        11612  833C91A2...F254
m1-node.txt          164604  BA3F9798...A339
```

FINAL: PASS/0
