# 一审 r1（记账任务）：B04 M1 三十行回填复核

- 任务类型：记账（账目）复核，非代码复核。只读审核；除本报告外未改任何文件。
- 对象：`artifacts/B04/fill.json` 三十行回填，对照已两审 PASS 的交付事实 `artifacts/B04/m1-report.md` §2（二审 r4 PASS）与 `artifacts/B04/m1-fillback.md`。
- 上游结论（唯一输入）：已实现 3（614/617/619）／未实现（欠账）26／待依赖 1（625，depends @M4）。
- 主控实测：`node tools/verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`，统计 未实现 311 / 已实现 3 / 待依赖 1（全表 315 行）。
- 判据 = 项目最高要求（五项原文照抄）：①功能完整（每条规则落地且有可运行证据 `文件:行`／用例名／命令+实际输出，不丢 seq 覆盖）；②模块化（依赖单向、职责分层、领域可脱离 UI 测试，单文件 ≤20 KB）；③禁止补丁套补丁（同一业务规则只有一个权威实现）；④禁止给不存在的东西加判定、校验；⑤必须留下良好的修改空间（一个小改动不牵涉太多更改，同一事实不得在多处重复表示）。
- 记账判据（`ledger/BATCH_PLAN.md` §6.1）：L217 甲（负向义务＝可证之无，不需生产链）／L218 乙（正向行为义务须 `入口→…→承载符号` `文件:行` 生产链，只有规格函数＋单测不算成立）／L219(b) 无生产链不得写「待依赖」／L223—225 共享文件锚点须用唯一可 grep 的符号字面（非裸行号）／L247 段级最严（部分义务段未交付→整行未实现）。

## 结论

**PASS，阻断数 0。**

三十行判定逐条按 §6.1 成立，三账一致（3/26/1），改动面仅三十行＋一条 notes，`src/`/`tests/` 零改动，四项校验器与 `node --test` 口径全绿。未发现虚报已实现、漏登记欠账、同事实多处表示或越权改动。

## 逐项判定

| # | 判项 | 结论 | 依据（一行） |
|---|---|---|---|
| 1 | 30 行按 §6.1 判定是否成立；抽读 8 行代码（614/617/619 真实生产链；620/623/631/636 无生产调用方→未实现；624/627/628/633/634/637 段级缺口→整行未实现；625 四跳链＋depends 一致） | PASS | 3 个已实现均为 `main.js` 启动链实链（乙成立）；6 个段级行按 L247 整行未实现且 loc 写明已交付/缺口；625 服务半区四跳生产链成立、depends=["@M4"] 与 §2 一致，满足 L219(b) |
| 2 | `loc` 可复现：抽核 ≥6 个 `文件:行`；所有已实现/待依赖行 loc 含 `文件:行`（T5 仅弱校验） | PASS | 抽核 main.js/rounds.js/scope.js/scheduler.js/routes.js/queue.js/repository.js/gates.js/engine.js 共 20+ 锚点全部与当前源码逐字吻合；T5（`verify-batch-table.mjs:81—92`）仅 `/[.:：]\|用例/`＋状态集合，强度由本次人工 Read/Grep 补足 |
| 3 | `ev` 可运行：每条有用例名（含 seq）或命令+输出；抽核 ≥8 用例名在 `tests/` 存在；26 行去向与 m1-report §5 一致、非臆造 | PASS | 枚举 `tests/{unit,integration}/crawl/*.test.js` 全部 57 个 `^test(` 名，ev 引用的用例名均存在且 seq 号吻合；去向（@B05/B06、M2/M3/M4、B06 747—749）逐项对上 m1-report §5 |
| 4 | 三账一致：fill 30 行统计、rule-table 同名行、m1-fillback §2 统计均 3/26/1；rule-table 仅由导出器产出（格式／表尾说明／表头 315 记录） | PASS | 三处均 3/26/1；rule-table 30 行四列逐格比对 **MISMATCH-COUNT: 0**；表头 `记录数：315`／315 行；两处 diff 段由 `export-batch-table.mjs:46`（表头状态取值）与 `:68—73`（`## 表尾说明`＋全部 notes）机械产出；表尾末条与 `fill.notes[-1]` 完全一致 |
| 5 | 改动面：`git diff --stat` 仅涉 30 行＋notes；其余 285 行 status 未变；`src/`、`tests/` 零改动 | PASS | HEAD↔工作区逐键比对 OLD-ROWS 315 / NEW-ROWS 315 / **CHANGED-COUNT: 30**（seq 614—639、1032、1033、1038、1067）；STATUS-CHANGES 仅 4（614/617/619 未实现→已实现、625 未实现→待依赖）；其余 285 行仍 未实现；notes 19→20、前 19 条未变；`git status --porcelain -- src/ tests/` 为空 |
| 6 | 五项最高要求逐项 PASS/FAIL（详表见下） | PASS | 五项全 PASS，重点第 1 项与第 5 项均无违规 |
| 7 | 复跑 gate，抄录原始输出 | PASS | 四器末行全 PASS，原文见 `## 复跑输出` |

### 第 6 项详表：五项最高要求

| 要求 | 结论 | 一行依据 |
|---|---|---|
| ①功能完整 | PASS | 本批交付 seq（614/617/619 已实现、625 待依赖）均附可运行证据（`文件:行` 生产链／用例名）；26 未交付行逐条登记去向/归属，不丢 seq 覆盖；四器与统计全绿 |
| ②模块化 | PASS | 本次改动只在 `artifacts/B04/fill.json` 与 `rule-table.md`，`src/`、`tests/` 零改动；crawl 领域仍可脱离 UI 由 `node --test` 单测/集成验证；未新增产品层或新层 |
| ③禁止补丁套补丁 | PASS | 30 行判定回落同一权威事实源（m1-report §2 二审 PASS 结论）；`rule-table.md` 仅由 `tools/export-batch-table.mjs` 从 `fill.json` 机械导出（MISMATCH-COUNT 0），无第二实现、无覆写/旁路/兼容层 |
| ④禁止给不存在的东西加判定、校验 | PASS | 未对上层已保证的不变量重复校验；`verify-readers` ZERO_READER 0（无零读者公开面）；未新增不可达分支或「以后可能」回退 |
| ⑤必须留下良好的修改空间 | PASS | 同一事实单一表示：625 服务半区生产链在 fill 与 rule-table 用同一字面（fill 为源、rule-table 机械导出），无第二处重复表示；改动面仅 30 行＋1 条 notes，其余 285 行未动 |

**重点复核（按派单指定）：**

- **第 1 项 · 虚报已实现／漏登记欠账**：无。614/617/619 的「已实现」均对应 `main.js:269/:270 → crawlStartup.register() :212 → :213/:218` 真实装配链，非空规格函数＋单测；625「待依赖」服务半区四跳链实存、`depends:["@M4"]` 结构化登记，符合 L219(b)（有生产链才允许待依赖）。26 行「未实现」逐条写明 `已交付：…；缺口：…；去向 @…`，无一处欠账漏登或隐匿。
- **第 5 项 · 625 同一事实单一表示**：无第二处表示。fill.json 中 625 的 `loc`/`ev`/`status`/`depends` 为唯一数据源；rule-table.md 对应四列由导出器机械复制（MISMATCH-COUNT 0），表尾末条说明亦导出自 `fill.notes[-1]`，不存在手工在两处各写一份字面。

## 30 行抽核

抽读 14 行（覆盖派单指定的 8 行全组），seq｜status｜实读结论：

| seq | status | 实读结论 |
|---|---|---|
| 614 | 已实现 | `main.js:269/:270` → `crawlStartup.register()` `:212` → `ensureStartupRound()` `:213` → `src/server/crawl/rounds.js:15` 实链（乙成立），非空规格函数 |
| 617 | 已实现 | `main.js:218` `decideFetchMode(accounts[0])` → `src/server/crawl/scope.js:7` 实链，装配于启动 register 内 |
| 619 | 已实现 | `main.js:218` `crawlScheduler.ensureTask({ roundId, artistId, scope })` → `src/server/crawl/scheduler.js:26` 实链 |
| 625 | 待依赖 | 四跳链逐字核对：`main.js:240` `createCrawlRoutes({ queue: crawlQueue, isManaged: … })` → `routes.js:23 queue.submit(artistId)` → `queue.js:12 submit()` → `repository.js:185 enqueueRescan`；`routes.js:18` 为资格 400 拒答；`depends:["@M4"]` 与 m1-report §2 一致；服务半区有生产链故允许待依赖（L219(b)） |
| 620 | 未实现 | `gates.js:30—48 applySimilarity` 符号存在，但 `createGates`（gates.js:9）在 `src/` 无生产构造（`main.js` 未装配）；verify-readers `createGates.releaseSet` src=0、`createGates.pendingSet` src=0 佐证 |
| 623 | 未实现 | `gates.js:63—69 routeDiscovery`（merge_into_rescan/merge_current/independent_new_round）无生产调用方；verify-readers `createGates.routeDiscovery` src=0 tests=7 |
| 631 | 未实现 | `repository.js:200 claimNextRescan` 仅 `engine.js` 内调用，而 `createEngine`（engine.js:8）无生产装配；`runTasks`/`enqueueRescan` 不出 engine.js |
| 636 | 未实现 | 对应行为在 engine/gates 链内，无生产调用方（`createEngine.executeTask` src=0 tests=28、无 main.js 装配） |
| 624 | 未实现 | 段级：正向半区 `isManaged`（scope.js:14）＋`routes.js:18` 有生产链，revisited 判定（engine.js:34—40）无装配；按 L247 整行未实现，loc 如实写「已交付：isManaged/资格拒答；缺口：revisited 执行段；去向 @B05/B06」 |
| 627 | 未实现 | 段级：负向半区（甲，可证之无）成立，`claim` 段在 engine 链未装配；整行未实现，loc 写明已交付/缺口 |
| 628 | 未实现 | 段级：`queue.js:18 recover()` 已在 `crawlStartup.register()` `:221` 接线，但 drain/execute 段未交付；整行未实现 |
| 633 | 未实现 | 段级：结构与 submit 链（routes.js:23、queue.js:12）实存，execution 段未交付；整行未实现 |
| 634 | 未实现 | 段级：`repository.js:185 enqueueRescan` 链实存，execution/配额段未交付；整行未实现 |
| 637 | 未实现 | 段级：GM-325 重试语义已交付，publish 判定落在 `createGates` 内、无生产调用方；整行未实现 |

补充抽读（生产链与共享文件锚点，均逐字吻合）：`main.js:201/202/203/208`（createCrawlRepository/createRounds/createScheduler/createRescanQueue）、`main.js:220/221`（scheduler.recover()/queue.recover()）、`scheduler.js:71 failRetryable`、`scheduler.js:78 recover`、`rounds.js:30 closeIfIdle`、`engine.js:88—91 失败隔离`、`:94—99 进度持久化`、`:147—159 done 结算`、`repository.js:209 promoteFailedRescan`、`gates.js:9 createGates`、`engine.js:8 createEngine`。共享文件 `src/server/main.js` 锚点一律用唯一可 grep 符号字面（`createCrawlRoutes`、`crawlStartup.register` 等，`grep -c`=1），未用裸行号，符合 L223—225。

统计复核：30 行 = 已实现 3（614/617/619）／待依赖 1（625）／未实现 26；seq 集合 = 614—639（26 行）＋1032、1033、1038、1067（4 行）。

## 阻断明细

无。

## 观察项

1. **T5 为弱判定器**：`tools/verify-batch-table.mjs:81—92` 仅校验 status∈允许集合、ev 非空、`/[.:：]|用例/` 正则；「已实现/待依赖是否有生产链」「段级是否应整行未实现」不由机器判定。本次结论的实质强度来自人工 Read/Grep 逐链核对，机器 PASS 仅作覆盖性佐证。非阻断。
2. **统计行口径**：`verify-batch-table` 末行「统计：未实现 311 / 已实现 3 / 待依赖 1」为全表 315 行口径，不能分解为 30 行；此点 m1-fillback.md §2 已披露，本次以逐键比对独立确认 30 行 = 3/26/1。非阻断。
3. **`verify-readers` 独立佐证**：TEST_ONLY 列表含 `createEngine.runTasks`（src=0 tests=4）、`createEngine.executeTask`（src=0 tests=28）、`createGates.routeDiscovery`（src=0 tests=7）、`createGates.releaseSet`（src=0 tests=21）、`createGates.pendingSet`（src=0 tests=15）、`createCrawlRepository.listTaskEvents`（src=0 tests=2），与 26 行「未实现/段级缺口」判定方向一致。ZERO_READER 0。
4. **工作区既有状态**：`git status --porcelain` 显示 `M fill.json`、`M rule-table.md`（本单产品）、`?? m1-fillback.md`（上游交付）、`?? test-results/`（m1-report §5-7 已登记的预置产物）。以上均非本审核新建；本审核只读，未 `git add/commit`，未运行 `tools/export-batch-table.mjs`，未读 `HANDOFF.md`/`PLAYBOOK.md`/`artifacts/B03/`。
5. 本报告仅判记账与两审 PASS 的交付事实是否相符，不重开 `m1-report.md` 与产品代码（按派单约束）；M 出口终态勾选随最高要求 1 第二段统一执行，不在本单范围。

## 复跑输出

```
$ node tools/verify-batch-table.mjs B04
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 311 / 已实现 3 / 待依赖 1
PASS BATCH-TABLE B04
```

```
$ node tools/verify-batch-plan.mjs
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
（判断性归属清单 64 条，略）
PASS V1–V7
```

```
$ node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

```
$ node tools/verify-readers.mjs
扫描 src .js 82 文件 / tests .js 127 文件
产出键路径 634 条 / 唯一属性名 379 个
消费读点 src 3663 / tests 15885（按属性名全局计数，不归因对象）
判定：ZERO_READER 0 / TEST_ONLY 94 / 通过 540
（TEST_ONLY 明细 94 行，略；含 createEngine.runTasks src=0 tests=4、createGates.routeDiscovery src=0 tests=7）
PASS ZERO-READER keys=634
```

```
$ git diff --stat -- artifacts/B04/fill.json artifacts/B04/rule-table.md
 artifacts/B04/fill.json     | 194 ++++++++++++++++++++++----------------------
 artifacts/B04/rule-table.md |  63 +++++++-------
 2 files changed, 131 insertions(+), 126 deletions(-)

$ git status --porcelain -- src/ tests/
（空，零改动）
```

FINAL: PASS/0
