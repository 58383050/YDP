# B05 M5 施工 · 一审增量 r3（只审 R1-B02／N-01 并发重入整改）

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r2.md` §4 N-01 的关闭情况；不做全量重审。
- 变更面（mtime ≥ 2026-11-20 19:00）：`src/server/similarity/repository.js`（19:01）、
  `tests/integration/similarity/684-round-complete-once.test.js`（19:12）、
  `src/server/similarity/runner.js`（19:20）、`artifacts/B05/m5/build/report.md`（19:27）。
  `git status --short` 显示全仓长期未入库（既有结构），本次整改只触及上述四个文件；
  19:00 之后无其它源码写入。审核未改源码：本审核只写本文件；`node tools/export-contract.mjs`
  按其固有行为把快照写到 `artifacts/B05/m5/build/contract-snapshot.json`（工具唯一输出面，
  内容由当前代码生成，见 §3），不涉及产品代码。
- 审核方式：只读取证；自行复跑原复现（真实组合根 + 真实 executor + 生产监听 + `:memory:`）、
  重启路径、条件迁移反证、全量 gate、三条 M5 e2e。

## §1 结论

**PASS 0。** N-01（同 R1-B02）关闭：同一相似轮在并发重入下只完成一次，
`completedSeq` 与 `similarity-complete` 不再随卡数增长，且该结论由持久层的单条条件更新
（`repository.js:252-262`，`WHERE id = ? AND status = 'running'`，返回 `changes > 0`）承担，
事件只在迁移成功时发（`runner.js:67-68`）；`runPending`／`resume` 共用同一条 `runRoundOnce`，
在飞去重按 `round.id`（`runner.js:81-89`、`77`、`134`）。不是「先查再写」，也不是时序巧合：
把条件迁移短路成恒 `true` 后，可达的双轮场景立刻复现重复完成事件（§2.4）。

  **但另有一处残留，须主控立即定级（§5 O-01，本审核判其非阻断于 N-01 的两项指标，但它是真实缺陷）**：
  同画师存在两个 `running` 轮时，`runPending` 的入口快照会在某轮已完成后再把它整轮重算一次，
  `saveClusters` 在 `status = 'completed'` 下重写簇表；实测中**该轮正是「最新完成轮」**，
  其冻结成员被静默扩写（`members 1,2 → 1,2,3`，`pages` 同步增加），`completedSeq` 与
  完成事件均不变。这与 `runner.js:4` 自述的「已完成轮不再重算」及 GM-319「建轮冻结成员」相悖。
  按派单范围（只判 N-01 的 `completedSeq`／事件数／status）不计入本项 FAIL，但不应仅作观察挂账。

## §2 N-01 关闭判定（自行实测，非引用施工报告）

### 2.1 复现口径

真实组合根 `createSimilarityDomain`（`wiring/similarity.js:20-60`）＋真实
`createPairExecutor`＋生产监听 `executor.subscribePairCompleted → runner.runPending`
（`wiring/similarity.js:59`）＋`:memory:` 真库＋真实 sharp 解码；`publish` 收集事件。
每档新建库、`startForSelection([7])` 后`await runPending({ artistId: 7 })`，再结算微任务链。

| 卡数 | completedSeq | similarity-complete 事件数 | similarity_round.status | 同轮最大在飞链 | 同页对重复求值 |
|---|---|---|---|---|---|
| 4 | 1 | 1 | completed | 1 | 0 |
| 5 | 1 | 1 | completed | 1 | 0 |
| 6 | 1 | 1 | completed | 1 | 0 |

对照 r2 §4 N-01 记录的同口径爆炸值：4 卡 28 / 5 卡 219 / 6 卡 2439。
整改声称「6 卡 2439 → 1」，**实测成立**（1 / 1 条事件 / `completed`）。

### 2.2 重启路径

封面未就位（`factsOf` 返回 `coverState: 'pending'`）先跑一轮：轮留 `running`、`completedSeq = null`；
置 ready 后 `runner.resume()` 补跑，再结算：

| 阶段 | status | completedSeq | 事件数 | 最大在飞链 | 重复求值 |
|---|---|---|---|---|---|
| resume 前 | running | null | 0 | — | — |
| resume 后 | completed | 1 | 1 | 1 | 0 |

`completedSeq` 不再增长，补跑链同样只完成一次。

### 2.3 结构保证（读码 + 实测）

| 判据 | 位置 | 实测 |
|---|---|---|
| 完成＝单条条件迁移 | `repository.js:252-262`：`UPDATE similarity_round SET status='completed', completed_at=?, completed_seq=?, reordered=? WHERE id = ? AND status = 'running'`，`return Number(info.changes) > 0` | 首次 `true`、二次 `false`；`completedSeq` 不变、`reordered` 不被后到者覆写（独立脚本，非用例） |
| 发事件以迁移结果为唯一闸门 | `runner.js:66-68`：`if (!repository.completeRound(...)) return; notify({ kind: 'similarity-complete', ... })` | `src/` 内 `similarity-complete` 唯一发射点＝`runner.js:68`；`completeRound` 唯一产品调用点＝`runner.js:113`（其余为测试／e2e 播种） |
| 进推入口共用一条链 | `runner.js:71-79`（`runPending`）、`runner.js:131-137`（`resume`）均调用 `runRoundOnce` | `runner.js:81-89`：`inFlight.has(round.id)` 直接返回，`finally` 释放；在飞去重键＝`round.id` |

### 2.4 闸门是否真承担判定（反证）

在内存中把 `repository.completeRound` 包一层「恒返回 `true`」（模拟去掉 `AND status='running'`），
其余代码不动，跑可达的双 `running` 轮场景：

- 原样：完成事件 `[2, 1]`，两轮各 1 次；
- 闸门恒真：完成事件 `[2, 1, 2]` —— 同一轮出现第二次完成通知。

同一反证在单轮 6 卡场景下不复现（在飞标记先挡住了重入），说明单轮绿不能证明闸门有效；
但上式证明闸门在真实可达路径上不是摆设。改法 2（在飞去重）与改法 1（条件迁移）各有独立作用面，
与施工报告的变异反证 A／B 结论一致，且此处是审核席自行复跑。

## §3 gate 实测（自行复跑）

| 检查 | 命令 | 末行／结果原文 |
|---|---|---|
| 全量用例 | `node --test` | `ℹ tests 1118` / `ℹ pass 1117` / `ℹ fail 0` / `ℹ skipped 1` |
| N-01 用例单独 | `node --test tests/integration/similarity/684-round-complete-once.test.js` | `ℹ tests 5` / `ℹ pass 5` / `ℹ fail 0`（2.6 s） |
| 单文件体积（钩子口径，代码扩展名） | 脚本按 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000` 统计 | `CODE_COUNT=0`（最大 `waterfall.spec.js` 19992 B、`WaterfallPage.vue` 19864 B） |
| 单文件体积（AGENTS §6 原文口径，全部文件） | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 2 件，均为登记数据文件：`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B；代码类 0 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填）30 / 不涉及 1` → `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1074` |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=221 seq=28/30 missing=2 state=0`（missing＝124／125，不涉及） |
| M5 e2e `cluster` | `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/cluster.spec.js … --workers=1` | `ok 2 … 677/682 簇默认展开（400ms）` |
| M5 e2e `dpy` | 同上 | `ok 3 … 752/754 右键设置 DPY 历史标记点（518ms）` |
| M5 e2e `admission` | 同上 | `ok 1 … 683 封面未就位：瀑布流照常渲染，不发起相似轮请求（475ms）` |

三条 e2e 合计 `3 passed`；进程墙钟 `31.9m` 是本机 Playwright teardown 耗时（用例体各 400—518 ms，
与施工报告「本沙箱 teardown 极慢」一致），不是用例耗时，也不构成失败。

## §4 新问题（本次改动引入面）

| 检查 | 结论 | 证据 |
|---|---|---|
| 是否新增模块级可变状态 | 否。`inFlight` 是 `createSimilarityRunner` 工厂闭包内的 `Set`（`runner.js:24`），随实例创建、不跨实例共享；不是模块级状态 | 代码内 `@state-holder` 命中 0；`export-contract` `state=0`，两者一致 |
| 是否新增第二套完成路径 | 否。`src/` 内 `completeRound` 唯一调用点 `runner.js:113`；写 `status='completed'` 的唯一 SQL `repository.js:256` | `rg "completeRound" src` 仅 `runner.js:54,67,113` 与 `repository.js:252`；`rg "status = 'completed'" src` 仅查询（115）与上述更新（256） |
| 是否留下无调用方导出 | 否。`completeRound` 的布尔返回值唯一消费方＝`runner.js:67`；runner／repository 导出面未变 | `verify-readers` `PASS ZERO-READER keys=1074`；两文件 `export` 仅 `createSimilarityRunner`／`createSimilarityRepository` |
| 是否新增无调用方断言／空用例 | 否 | `rg "assert\.ok\(true\)|assert\(true\)"` 命中 0；684 用例 5 条均有行为断言 |
| 是否新增 `extends` | 否 | `rg "class .* extends"` 仅测试替身 `CountingSource extends FakeEventSource`、既有 `UndoFailure extends Error` |

## §5 观察项

- **O-01（对 N-01 的两项指标非阻断；但属真实缺陷，建议主控立阻断项另账，不宜只作观察挂起）｜多轮并存时已完成轮被陈旧入口快照重算，冻结成员被静默扩写。**
  位置：`runner.js:71-79` 在入口一次性取 `rounds` 快照，循环体不再复核状态；`runner.js:81-89` 的
  `inFlight` 只挡「同时」，不挡「已完成后的下一次」。
  实测（`:memory:`，同画师两轮 `related_round_id` 不同，生产入口 `startForSelection` 可达——
  `GET /api/waterfall`（`waterfall/routes.js:30`）每次加载都按 `latestTaskRoundForArtist`
  建轮，新抓取轮完成而旧相似轮仍 `running` 时会建出第二个 `running` 轮）：
  ① `saveClusters` 在 `statusBefore = 'completed'` 下再被调用两次，簇行被整轮替换
  （`similarity_cluster.id` 3 → 5 → 6 变动）；② 若在该窗口有新卡发布，
  `expandRound`（`runner.js:109`）会把新页补进已完成轮，最终 `pages 1,2 → 1,2,3`、
  `members 1,2 → 1,2,3`，而 `completedSeq` 仍为 1、完成事件仍为 1 条（静默改写完成事实）。
  ③ 更严重的一档已实测：当外层轮因封面 pending 无法完成时，被重算的轮**就是最新完成轮**
  （`getLatestCompletedRound` 返回它，`repository.js:101-108`），其 `listClusters` 成员由
  `[1,2]` 变为 `[1,2,3]` —— 即 GM-319「建轮冻结成员」与 `runner.js:4` 自述的
  「已完成轮不再重算」同时被打破，而视图正读这一轮的簇（`waterfall/view.js:30-34`）。
  影响面：上述两档都不改变 `completedSeq`、不发完成事件，故对 N-01 的关闭指标非阻断；
  但同一已完成轮在不同时刻经 API 返回不同簇（`getRoundById`／`listCompletedRoundsAfter`），
  重算重复解码封面；且新补进成员会拿到新 `cluster.id`，经 `view.js:59`
  落到卡片的 `clusterId`（前端只判空，`WaterfallMasonry.vue:15`），属无事件的分组标记变化。
  **成因归属**：入口快照 + 循环体不复核状态的写法在本轮整改前即存在（r2 §2 已记录
  `runner.js` 的 running 过滤只在入口求值一次）；本次改法把它的后果从「重复完成、`completedSeq` 递增」
  降为「重复重算、完成事实不变」，是改进而非引入。故不并入 N-01 的 FAIL 计数。
  建议：在 `runRound` 入口按 `round.id` 复核当前状态（或循环体每轮重取 `status === 'running'` 行），
  使「已完成轮不再重算」与代码自述一致。本审核不改源码；此项的阻断归属由主控裁定。
- **O-02（非阻断）｜`inFlight` 仅在进程内。** 多实例部署时「同轮同时只有一条链」不成立，
  但完成幂等仍由持久层条件迁移兜住（§2.4 反证），故不是补丁套补丁；若后续引入多进程，
  应把在飞去重一并落到持久层（当前单进程组合根下无此路径）。
- **O-03（非阻断，观察）｜`completed_seq` 为全库 `MAX(...)+1`（`repository.js:254`），非按画师连续。**
  `listCompletedRoundsAfter` 以 `completed_seq > cursor` 比较（`repository.js:115`），值单调即可，
  游标语义成立；仅记录该事实，不作判定。
- **O-04（非阻断）｜`684-round-complete-once.test.js` 的 `settle()` 用 20 次 `setTimeout(0)` 结算微任务链。**
  实测绿；但属时间窗等待而非事件驱动，若后续在该窗口内新增异步阶段需同步提高轮数。
- **O-05（非阻断）｜`resume()` 的 `runRoundOnce(round).catch(() => {})`（`runner.js:134`）吞掉推进异常。**
  启动补跑不可 await，吞错本身不产生假完成（状态仍 `running`），但失败不可见；与本次整改无关，仅记录。

## §6 五项判据

1. **功能完整**：N-01 的两项义务（`completedSeq` 不增长、完成事件不重复）有可运行证据（§2.1／2.2 表）；
   结构保证逐条落到 `文件:行`（§2.3），并有闸门反证（§2.4）。多轮残留见 O-01，不影响本项关闭判定。
2. **模块化**：改动限于 `similarity/repository.js` 一条条件 UPDATE 与 `similarity/runner.js` 一处返回值判断；
   无新增导出、无新增 import 边、无 `extends`、无新增 `@state-holder`（与快照 `state=0` 一致）。
3. **禁止补丁套补丁**：完成只有一个权威实现（`repository.js:252-262`）；runner 不自判「是否已完成」，
   只消费迁移结果；没有兼容分支或第二套去重层。
4. **禁止给不存在的东西加判定**：未新增独立「重复完成」分支（条件即写语句自身）；`completeRound`
   布尔返回值有唯一消费方；`inFlight` 随 `finally` 释放。
5. **修改空间**：一处 SQL 条件 ＋ 一处 `if (!…) return;`；`runRound` 的完成判定、`saveClusters` 写面、
   监听装配均未动，后续调完成条件仍只改一处。

B05M5_BUILD_REVIEW: PASS 0
