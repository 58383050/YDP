# 一审 r7：B04 M1 整改 r6 复核（BSR3-E01 是否关闭）

> 派单：一审 r7（`--mode exec`，只读；除本报告外不改任何文件，不 `git add/commit`）。
> 范围收窄：只核 ①二审 r3 的 `BSR3-E01` 是否关闭、②二审观察项 3（报告旧数字）是否更正、③本轮是否引入新违反。
> **不重开**：E03/E04/N01 已被二审 r3 判关闭；E01/E02/E05 不重开；方案不重开。HANDOFF.md／PLAYBOOK.md／artifacts/B03/ 未读；未进 plan mode、未 `ExitPlanMode`、未 `AskUserQuestion`。
> 判据＝项目最高要求五项原文：①功能完整 ②模块化 ③禁止补丁套补丁 ④禁止给不存在的东西加判定 ⑤必须留下良好的修改空间。

---

## 结论

**PASS，阻断 0。BSR3-E01：关闭。**

整改 r6 把「轮能否关闭」收敛到 `rounds.closeIfIdle` 唯一一处：前置由 `countActiveTasks`（只数 `queued/running/yielding`，**不含** `failed_retryable`）改为复用既有 `repository.roundHasUnsettledTasks`（含 `failed_retryable`）；无调用方的 `countActiveTasks` 直接删除；`engine.afterTask` **未**加第二遍关闭前置（第 5 项「同一事实不多处重复表示」成立）。二审 r3 `:53—78` 的静态反例——「R1 失败残留 → R1 重试任务取数失败置 `failed_retryable` → R2 同作品重试成功 → R1 的 pending 被清空 → R1 被错关」——已被 `closeIfIdle` 新前置拦住，并由新增 `gates-flow.test.js:171—218` 四段断言实测：③ 段 R2 正常 closed 而 R1 仍 `notEqual 'closed'`，④ 段 t2 经 `runTasks` 重试合法完成后 R1 才 `closed`。失败由注入 `fetchRecords` 抛出 `Error('fetch_down')` 触发，全程无手工 `updateTask`/`setRoundStatus` 造状态。

二审观察项 3（报告 `:92` 残留旧数字「53 例、repository 10260 B」）已更正：旧数字 grep 0 命中，现为 57 例 / 10483 B / 166982 B / keys=634，锚点按 −5 位移改为 `REPO:185/200/209`、`R:30`。本轮未发现新违反；「含 `failed_retryable` 不关闭」属 GM-326（「旧轮残留继续合法重试，不谎报整轮完成」）的正确行为而非死锁（④ 段证明可最终关闭）。

30 行三态仍 **3 已实现 / 26 未实现 / 1 待依赖**，§4-1（`:91`）与 §2 逐行一致；`m1-report.md:73` 的 638 行判定仍为 **未实现（欠账）**，未因「刚修好」改记已实现。全部 gate 绿。

---

## 逐项判定

| # | 判定项 | 结论 | 依据（`file:line` ／ 实测） |
|---:|---|---|---|
| 1 | **BSR3-E01 是否关闭** | **PASS · 关闭** | 见下「判定 1」专表 |
| 2 | 删除面是否干净（`countActiveTasks` 已删、keys 635→634 是否这一处、无新孤儿） | **PASS** | 见下「判定 2」 |
| 3 | 有无新违反（「永不关闭」是否死锁、其它 `closeIfIdle` 调用方、`applySimilarity` 口径） | **PASS** | 见下「判定 3」 |
| 4 | 报告数字（57 例／10483 B／166982 B／§2 638 行与 close 表述）与实测一致 | **PASS** | 见下「判定 4」 |
| 5 | 判定三态仍 3/26/1、§4-1 与 §2 一致、G 行不因刚修好改记已实现 | **PASS** | 见下「判定 5」 |
| 6 | gate 复跑（四数／83／0／四校验器／22 行） | **PASS** | `## 复跑输出` 全为本次自算实测 |
| 7 | 五项逐条 | **5/5 PASS** | 见下「判定 7 · 五项逐条」 |

### 判定 1 · BSR3-E01 是否关闭（PASS）

| 子项 | 结论 | 依据 |
|---|---|---|
| `closeIfIdle` 关闭前置唯一为 `roundHasUnsettledTasks` ＋ `countPendingWorks` | PASS | `src/server/crawl/rounds.js:30—37`：`:31` `if (repository.roundHasUnsettledTasks(roundId)) return false;`、`:32` `if (repository.countPendingWorks(roundId) > 0) return false;`、`:34` `status === 'closed'` 幂等、`:35` 才 `setRoundStatus('closed')`。头注 `:26—28` 明写「含 `failed_retryable` 的轮不得关闭（不谎报整轮完成）」。 |
| `roundHasUnsettledTasks` 实含 `failed_retryable` | PASS | `src/server/crawl/repository.js:50—56` SQL `WHERE round_id = ? AND status IN ('queued','running','yielding','failed_retryable')`；`:49` 注释「638 轮次关闭前置复用同一判定——『轮能否关闭』只有一个口径」。 |
| `engine.afterTask` **没有**再加重复前置（第 5 项） | PASS | `engine.js:110—116` 与整改前字节一致：`:111` 仅对 `task.round_id` 做 `gates.markScanComplete`（扫描完毕→统一待发布，与「关闭」是不同业务动作）；`:112—115` 对所有 settling 轮 `applySimilarity(round.id)`＋`closeIfIdle(round.id)`，关闭判定**完全委托**给 `rounds.closeIfIdle`，无第二处口径。全仓 `closeIfIdle` 生产调用方仅 `engine.js:114` 一处。 |
| 三阶段用例按四段断言 | PASS | `tests/integration/crawl/gates-flow.test.js:171—218`，共 12 条断言：① `:188—191`（t1 done／R1 settling／作品 10 gate_pending 残留）4 条；② `:198—199`（t2 `failed_retryable`、R1 不得 closed）2 条；③ `:208—211`（R1 残留跨轮兑现入流、t2 仍未完成、R1 仍不得 closed、R2 正常 closed）4 条；④ `:216—217`（runTasks 重试后 t2 done、R1 才 closed）2 条。与派单四段描述逐段对齐。 |
| 全程无手工 `updateTask` 造状态；失败经注入 `fetchRecords` 抛出触发 | PASS | `:177—180` 注入 `fetchRecords` 在 `fetchShouldFail` 时 `throw new Error('fetch_down')`；`:196` 置 `fetchShouldFail = true` 后 `:197` `executeTask(t2)` 走真实失败隔离路径落 `failed_retryable`。grep `updateTask\|setRoundStatus\|setWorkReleaseState\|appendTaskEvent\|\.status\s*=` 于 `gates-flow.test.js` → **0 命中**；状态/轮次流转只走公开 API（ensureStartupRound／createRound／ensureTask／executeTask／runTasks）。 |
| 义务段对应 | PASS | `ledger/rules.jsonl:638` GM-326「旧轮残留继续合法重试，**不谎报整轮完成**」；`:637` GM-325「部分发布不算整轮检索完成」。`closeIfIdle` 含 `failed_retryable` 不关闭正是该义务段。 |

**判定：BSR3-E01 关闭。** 二审 r3 的错关路径（R1 的 pending 被 R2 成功回执清空后被 `countActiveTasks` 误判空闲）不再存在：③ 段实测 R1 仍持有 `failed_retryable` 任务即 `notEqual 'closed'`。

### 判定 2 · 删除面是否干净（PASS）

- `grep countActiveTasks`（`src`、`tests` 全部 `*.js`）→ **0 命中**（`m1-remediation-r6.md:14` 自述属实）。删除的是导出函数本身；`repository.js:6` 的 `ACTIVE_TASK_STATES` 常量保留，仍被 `countActiveIncrementalTasks`（`:57—62`，消费方 `engine.js:138`）与 `findActiveRoundForArtist`（`:38—47`）使用，无误删。
- `node tools/verify-readers.mjs` → **`PASS ZERO-READER keys=634`**（上轮 635）。键数 −1 恰对应这唯一一处导出删除；`PASS ZERO-READER` 本身即证明新 key 集合**无新孤儿**（否则会报 orphan / FAIL）。`roundHasUnsettledTasks` 是既有导出（消费方 `engine.js:111`＋`rounds.js:31`，均非本轮新增），未新增无调用方公开面。
- `countActiveIncrementalTasks` 保留（仍有 `engine.js:138` 消费方），`scheduler.resumeYielded` / `listPairReceipts` 仍 0 残留——与整改 r5 结论一致，未复活。

### 判定 3 · 有无新违反（PASS · 无）

- **「永不关闭」是否死锁 → 否，属 638 正确行为**：含 `failed_retryable` 的轮不关闭是 GM-326 义务（不谎报整轮完成）；`engine.js:122—132` 的 `runTasks` retry pass（`:128—131` 把 `failed_retryable → queued` 并 `runTasks({ retryPass: true })` 递归重跑）保证重试成功后 `closeIfIdle` 自然关闭——④ 段（`:215—217`）实测 t2 `done` 后 R1 `closed`，证明「最终可关闭」而非永久挂起。若失败持续不恢复，轮保持未关闭正是「失败残留不谎报完成」的应有态，不构成第 3/4 项违反。
- **其它 `closeIfIdle` 调用方未受影响**：全仓枚举＝`engine.js:114`、`rescan-queue.test.js:115`、`gates.test.js:79`（有残留→`false`，638 语义本就如此）、`gates.test.js:141`（新轮无残留→`true`）。四者全为公开 API 调用；`node --test` 698 pass/0 fail 证明语义收紧后既有用例不破。
- **`applySimilarity` 未改口径**：仍在 `engine.js:113` 同一 `afterTask` 的 settling 全轮循环内调用，定义 `gates.js:30—47`（`:32` 守卫 `round.status !== 'settling'` 对已 closed 轮短路），发布输入 `repository.js:127—137 listLatestPairReceipts` 跨轮最新回执去重未动。本轮只改 `closeIfIdle` 前置，未触碰 gates/engine 发布逻辑。

### 判定 4 · 报告数字（PASS）

| 项 | 报告值 | 本次实测 | 一致 |
|---|---|---|---|
| crawl 域用例数 | `:82` 57 例 | `^test(` 自数：unit 35（engine 10／gates 9／queue 7／scheduler 5／scope 4）＋ integration 22（engine-egress 3／gates-flow 8／rescan-queue 6／rounds 5）＝**57** | ✓ |
| `repository.js` 字节 | `:19`/`:39`/`:92` 10483 B | `Get-Item` **10483 B** | ✓ |
| 证据文件字节 | `:29` 166982 B | `artifacts/B04/evidence/m1-node.txt` **166982 B**；SHA `04B14D09…91B0`；文件内「GM-325/638 三阶段反例」命中 **4** 次（新用例确已重跑入机器原文） | ✓ |
| 638 行与 close 表述 | `:73` `R:30 closeIfIdle（关闭前置唯一＝roundHasUnsettledTasks，含 failed_retryable 不关闭；整改 r6/BSR3-E01）` | `rounds.js:30` 即 `closeIfIdle`；`:31` 前置即 `roundHasUnsettledTasks`（`repository.js:50—56` 含 `failed_retryable`）；`:93`/`:94`「轮次关闭前置唯一、`countActiveTasks` 无调用方已删除、不在 engine 重复判定」与 `engine.js:110—116` 一致 | ✓ |
| 锚点 −5 位移更正 | `:62`/`:66` `REPO:200`、`:67` `REPO:209`、`:69` `REPO:185—199` | `repository.js:185 enqueueRescan`／`:200 claimNextRescan`／`:209 promoteFailedRescan` 逐一对上 | ✓ |
| 观察项 3（旧数字） | 二审 r3 `:86` 指出 `:92` 残留「53 例／10260 B」 | 全表 grep `53.?例\|10260\|REPO:190\|REPO:205\|REPO:214\|R:28\|190.?204\|10551\|56.?例\|166378\|11152\|keys=635` → **0 命中**；`:85` keys=634、`:92` 10483 B、`:29` 166982 B 均为新值 | ✓ |

### 判定 5 · 判定三态（PASS）

- §2 逐行重数（`:49—78` 共 30 行）：**已实现 3**（614、617、619）／**未实现 26**／**待依赖 1**（625 @M4）。
- §4-1（`:91`）自述「已实现 3（614、617、619）、未实现（欠账）26、待依赖 1（625 @M4）」→ 与 §2 **逐行一致**。
- **G 行未因「刚修好」改记已实现**：`m1-report.md:73`（638／GM-326）判定仍为 **未实现（欠账）**——分派判定无生产调用方（随 M3 组合根接缝），开轮动作由调用方执行；BSR3-E01 只是关闭前置的正确性修复，不产生该行的生产调用链，按 §6.1 L218/L247 仍应判未实现。符合「本 M 不做勾选表判定、G 行终态随第二段统一执行」。

### 判定 7 · 五项逐条（5/5 PASS）

| 项 | 结论 | 一句依据 |
|---|---|---|
| ① 功能完整 | PASS | 30 行逐行有落点与证据、三态 3/26/1 与 §2/§4-1 一致；本批 gate 全绿（699/698/0/1、e2e 83、size 0、四校验器 PASS）；未交付项有归属（欠账清单/`@M4`），G 行终态随第二段，BSR3-E01 修复不改变三态。 |
| ② 模块化 | PASS | `>20000 B` 实测 count=0（最大 `repository.js` 10483 B）；依赖单向 `routes → crawl/* → repository → db`；关闭前置自 repository 单一导出取值、领域脱离 UI（57 例全 `node --test`）。 |
| ③ 禁止补丁套补丁 | PASS | 「轮能否关闭」唯一权威＝`rounds.closeIfIdle`，前置复用既有 `roundHasUnsettledTasks`（`engine.js:111` 已用同一导出），未新建状态列表／旁路／兼容层；`countActiveTasks` 直接删除而非留壳；`applySimilarity` 位置与口径未变。 |
| ④ 禁止给不存在的东西加判定 | PASS | 无调用方导出即删（`countActiveTasks`）、保留仍被消费的 `countActiveIncrementalTasks`；`PASS ZERO-READER keys=634` 证明无孤儿；`afterTask` 不加第二遍前置、不对上游已保证不变量重复校验；未新增不可达分支或回退。 |
| ⑤ 必须留下良好的修改空间 | PASS | 「轮能否关闭」单一表示＝`roundHasUnsettledTasks`（一处 SQL、两处消费）；修复只动 `rounds.js:31` 一行＋删一函数＋加一用例，未牵动 engine/gates/scheduler/main.js；报告锚点 −5 位移一次更正到位。 |

---

## 阻断明细

**无。** BSR3-E01 已关闭；观察项 3 已更正；本轮无新违反。E03/E04/N01、E01/E02/E05、方案均按派单不重开。

---

## 观察项

1. **观察项 3（二审 r3 `:86`）状态＝已更正，不升级为阻断**：旧数字「53 例／10260 B」及连带锚点全表 0 命中，现值与实测一致（判定 4）。与二审 r3 同口径。
2. **二审 r3 O1（`:84` 全轮扫描成本）携带、非本轮引入**：`engine.js:112` 每次 `afterTask` 扫全部 settling 轮并调 `applySimilarity`＋`closeIfIdle`，成本随 settling 轮数线性增长，源码未保证该集合小规模。r6 只改 `closeIfIdle` 前置，未动该循环结构；属既有设计观察，非功能违反、非本轮新引入，不升级阻断。
3. **二审 r3 O4（`:87` 正常重复调用不重复翻转已发布行）本轮复核仍成立**：`gates.js:32` 的 `status !== 'settling'` 守卫使已 closed 轮短路，重复 `afterTask` 不误关；`repository.js:127—137` 跨轮最新回执去重保证 `applySimilarity` 幂等。非阻断。
4. **锚点 `G:63—67 independent_new_round` 范围略松（本轮新注意，但不重开、不升级）**：`m1-report.md:73` 写 `G:63—67 independent_new_round`；实测 `gates.js:63—69` 为 `routeDiscovery`，`independent_new_round` 字面在 `:68`，`63—67` 未覆盖该字面。属既有锚点区间略宽，二审 r3 `:7` 已判 E/G/S/REPO 锚点对应当前源码（N01 关闭），**非整改 r6 引入、不在 r7 范围**，仅登记、不重开已关闭项。
5. **命名／计时的小差异（非阻断）**：`gates-flow.test.js:171` 用例名「三阶段反例」而断言分 ①②③④ 四段（④ 为重试成功后合法关闭的收敛段），派单判定项 1 即按「四段」描述，名实无冲突；e2e 本次 `83 passed (36.9s)` 与报告 `:83` 的 `(37.2s)` 为同数不同耗时，属运行波动，非数字矛盾。

---

## 复跑输出

本机自算（不引用主控实测表）。Windows PowerShell 5.1，`[Console]::OutputEncoding = UTF8`，均前台执行，无命令被拒（无「未执行」项）。除本报告外未改任何文件、未 `git add/commit`；`git status` 22 行与整改 r6 交付态一致（未新增改动）。

```
$ node --test
✔ …（698 passed）
ℹ tests 699
ℹ suites 0
ℹ pass 698
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9952.7985

$ npx.cmd playwright test --reporter=line
[83/83] [chromium] › … › 816 (1)(2)：断链时按钮不置灰仍可点；点击失败必须明示（非静默）
  83 passed (36.9s)

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }   → count = 0

$ node tools/verify-batch-plan.mjs         → PASS V1–V7
$ node tools/verify-schedule.mjs           → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04    → PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs            → PASS ZERO-READER keys=634

$ git status --porcelain -uall -- src/ tests/   → count = 22
 M src/server/main.js
 M tests/integration/server/db.test.js
 M tests/unit/platform/egress-whitelist.test.js
?? src/server/crawl/{engine,gates,queue,repository,rounds,routes,scheduler,scope}.js
?? src/server/db/migrations/010_crawl.sql
?? tests/integration/crawl/{engine-egress,gates-flow,rescan-queue,rounds}.test.js
?? tests/unit/crawl/{_crawl-fixture,engine,gates,queue,scheduler,scope}.js
$ git diff --numstat -- src/server/main.js  → 41  2  src/server/main.js
```

候选 6 文件 SHA256（前 8 … 后 4）／字节，全部与派单哈希表一致：

```
artifacts/B04/m1-report.md                 28436 B  E059503D…B169
artifacts/B04/m1-remediation-r6.md          8321 B  48A94606…E6F3
src/server/crawl/rounds.js                  2358 B  5592FC41…2595
src/server/crawl/repository.js             10483 B  C5C134F1…E308
tests/integration/crawl/gates-flow.test.js 14444 B  A4C54503…69BD
artifacts/B04/evidence/m1-node.txt        166982 B  04B14D09…91B0
```

结构核查（本次实跑）：

```
^test( 自数   = unit 35 + integration 22 = 57
  engine-egress 3 / gates-flow 8 / rescan-queue 6 / rounds 5
  engine 10 / gates 9 / queue 7 / scheduler 5 / scope 4
grep countActiveTasks（src+tests 全部 *.js）                          → 0
grep updateTask|setRoundStatus|setWorkReleaseState|appendTaskEvent|\.status\s*=（gates-flow.test.js） → 0
grep 53.?例|10260|REPO:190|REPO:205|REPO:214|R:28|190.?204|10551|56.?例|166378|11152|keys=635（m1-report.md） → 0
closeIfIdle 全仓调用方：engine.js:114 / rescan-queue.test.js:115 / gates.test.js:79 / gates.test.js:141
roundHasUnsettledTasks 消费方：engine.js:111 / rounds.js:31（定义 repository.js:50）
countActiveIncrementalTasks 消费方：engine.js:138（保留）
applySimilarity 生产调用：engine.js:113（同一 afterTask，未改）
```

FINAL: PASS/0
