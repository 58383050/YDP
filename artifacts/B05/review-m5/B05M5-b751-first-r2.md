# B05 M5 b751 一审 r2（增量）· F1—F4 整改复核

## §0 审核对象与指纹

- 上轮：`B05M5-b751-first-r1.md`（PASS/0）；二审 r1 `B05M5-b751-second-r1.md`（FAIL/4：F1 生产依赖误计、F2 无边界目标中断全批、F3 RUN-02 正式事件未交付、F4 跨画师重排误报）。
- 本轮对象：整改 fix1／接线 fix1b。10 件交付面逐件实算 sha256 与字节，全部与派单 §1 表一致（`repository.js` 6562／`computation.js` 6202／`runner.js` 7859／`wiring/similarity.js` 3778／3 件新用例 1652／1507／3237／rows csv 2239／fix1 2075／fix1b 1138）。
- 候选树指纹本人实跑：`FILE=669 BYTES=45405 SHA=649b5fe8…48d934`，与派单一致；`BYTES` 为 manifest 文本字节（`PLAYBOOK.md:370` 口径），+3 文件＝3 件新用例，自洽。
- 四校验器本人实跑末行：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=1214`；钩子扩展名 >20000 count=0。

## §1 Y1 · F2 修复真实性（目标级结算隔离）

- 实读 `src/server/dpy/repository.js:97`：marker 写入条件改为 `status === 'completed' && boundaryWorkId != null`（`:95-96` 注释说明 018 表 `NOT NULL`）；`settleTarget` 仍在 `:88` 的独立事务内，无边界目标照常结算 target（`:104`）但跳过 marker。
- 红态实录 `b751-fix1-red.txt`：753／758 两件均以 `NOT NULL constraint failed: dpy_marker.boundary_work_id` 失败，栈指 `repository.js:96`（修复前 INSERT 行）——红态与缺陷一一对应，非夹具巧合。
- 新用例覆盖两态且断言后继目标：`753-no-boundary-target-isolation`（A 无边界不中断 B，B 照常落 `boundaryWorkId=10`、A 无 marker）／`758-resume-no-boundary-isolation`（resume 同一路径，A 无 marker、B 结算）。`computation.js:106-108` 循环与 `:121` resume 均已实读。
- 判定：F2 真实修复，首次执行与恢复两态均有可运行证据。✓

## §2 Y2 · F4 修复真实性（跨画师全流重排）

- 实读 `src/server/similarity/runner.js:86-92`：`reorderedBy` 取 `visibleArtistIdsOf()`，`scope＝勾选全流 ∪ 本轮画师`；前后两次均以同一 `scope` 调用 `orderOf`。`order.js:20-51` 的 `orderKeys` 按 `artistIds` 逐画师取卡、`:43` 按画师取簇。
- `after` 传入 `() => finalClusters` 对所有画师返回同一簇集：`cluster.js:84` 以 `entryByKey.has(...)` 过滤非本画师成员，非本轮画师不会因此错位——实读确认无害。
- 接线：`src/server/wiring/similarity.js:61` `visibleArtistIdsOf: listSelection`，`listSelection` 定义在 `:25` 为 `identityRepo.listSelection()`，与 760/761 消费同源；`:57-58` 注释同步。除该参数外装配结构未变。
- 消费端反证（实读 ≥2 件＋集合计数）：`684-round-complete-once`（3 条）、`689-reorder-scope`（3 条）、`681-comparator-production`（1 条）、`683-runner-null`（2 条）均经 `createSimilarityDomain` 构造（coverProvider 真实/为 null 两分支都有覆盖），加 `683-extension-settle`（2 条）、`689-reordered-strict`（4 条）合计 15 条，与 fix1b 的 15/15 自证口径一致；全量 `1453/1452/0 fail/1 skip`（主控实跑）无回归。
- `1068` 状态保持 `待依赖 @B06+@B08`（`main.js:233` `coverProvider: null` 实况），与 rows csv 一致；F4 修复只在供货到位后进入生产路径。
- 判定：F4 决策层修复真实，接线同源；新用例红态实录 `false !== true`、绿态 `reordered=true`。✓（挂账 G9—G11）

## §3 Y3 · F1/F3 登记正确性（rows-b751-fix1.csv）

- 表头 `seq,loc,test,status,depends`，数据实读 12 行（751—761、1068），逐行状态与派单要求一致：752/753/758/759/760/761＝`待依赖 @B06`；1068＝`待依赖 @B06+@B08`；751/754/755/756/757＝`已实现`。
- 依据实读：`ledger/SCHEDULE.md:267` `DPY-ACCOUNT-PROVIDER-01 @B06`（逐账号 DPY 历史提供方、B05 保留注入接缝与真实无供方 503）；`src/server/main.js:210` `accountBoundaryOf: null`；`main.js:233` `coverProvider: null`。F1/F3 的误计已消除。
- loc/test 指针抽查 ≥6 处实读相符：751 `marker.js:7`＋`filter.js:55`；753 `computation.js:18,49`；754 `routes.js:15`（G1 已改）＋`computation.js:79`；758 `computation.js:112` `resume`；760 `computation.js:64` `expandTargets`；1068 `runner.js:86-90`＋`similarity-session.js:203`。
- 已实现 5 行的断言确不依赖未交付供货：751 纯 `applyBoundary` 注入；754 路由确认门槛＋编排导出面；755/756 纯筛选谓词（注入 `recoveryOf`）；757 `mark` 无视图调用（注入桩）。✓
- 判定：F1/F3 登记正确。✓（G1 维持：`report-b751.md` 指纹未变、759 loc 未列 `repository.js:19`）

## §4 Y4 · 增量判定 I1—I4

- **I1 改动完备性**：F1→rows 12 行；F2→`repository.js`＋`computation.js`（仅 `:48` 注释）＋2 件新用例；F3→rows 1068 待依赖；F4→`runner.js:86-92`＋`wiring/similarity.js:61`＋1 件新用例。候选 +3 文件恰为 3 件新用例，无漏改、无额外面。✓
- **I2 红→绿复现**：3/3 红（`NOT NULL`×2＋owner-only `false!==true`）→ 3/3 绿；全量 1450→1453（+3）与新增用例数一致。✓
- **I3 消费端反证**：683/684/689 线 15 条集合经全量 suite 通过；`wiring` 的 coverProvider 真/空两分支均有现存用例构造。修复未破坏既有消费面。✓
- **I4 增量资格**：同任务（b751）、同判据（①＋② 放宽口径）续审；上轮 r1 PASS 后经二审 FAIL 整改，资格成立。✓

## §5 Y5 · 挂账清单（不阻断）

G1—G8 维持（二审 r1 已接受，`report-b751.md` 本轮指纹 `5fb2e672…` 未变，故 G1/G8 的文字更正仍欠）。

| # | 位置 | 事实 | 建议 |
|---|---|---|---|
| G9 | `src/server/similarity/runner.js:4` | 文件头仍写「比较范围＝本轮所属画师……勾选不参与本轮事实」，与 `:86-92` 新语义（勾选全流∪本轮）矛盾——同一事实两处不一致（第 5 项） | 同步头注释 |
| G10 | `src/server/similarity/runner.js:87` | `visibleArtistIdsOf?.() ?? []` 可选回退：未注入时静默退回 owner-only，即 F4 原缺陷形态；生产已注入，但公开工厂允许省略 | 改为必需参数或构造期断言 |
| G11 | `tests/integration/similarity/689-reorder-scope.test.js:86-95` | 该集成用例未注入 `visibleArtistIdsOf`，走回退分支，不覆盖生产注入路径；头注释仍表述「范围＝本轮所属画师」 | 补一条经 wiring 的注入路径用例并更新注释 |
| G12 | `report-b751-fix1.md` 第 1 点 | 称 `computation.js:49 目标级独立事务`；实读本轮该文件仅增 `:48` 注释，事务隔离在 `repository.js:88` 既有 `this.transaction` | 表述改为「沿用 settleTarget 既有目标级事务」 |
| G13 | `src/server/dpy/repository.js:97` | 无边界目标以 `completed` 结算但不落 marker；若结果面按 completed 展示，可能被读作「标记已更新」 | 结果面区分「无边界事实」 |
| G14 | `report-b751-fix1b.md` 第 2 点 | 「681/683/684/689 用例 15/15」括号只列 5 个文件（合计 13 条），未说明含 `683-extension-settle`（2 条） | 列全集合或注明口径 |

## §6 结论

F1—F4 全部有真实落点与可运行证据：F2 约束缺陷已消除且首次/恢复两态覆盖，F4 全流投影语义与生产接线一致，F1/F3 12 行归属依据可查，I1—I4 成立，未破坏 683/684/689 消费面。阻断数＝0；G1—G14 均属第 3—5 项或记录层，按 2026-11-23 放宽裁定挂账。

B751_FIRST_REVIEW_R2: PASS/0
