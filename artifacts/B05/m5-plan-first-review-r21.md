# B05 M5 方案 · 一审增量 r21

审核对象：`artifacts/B05/m5-plan.md`（终局闸 r7 FAIL/2 后的整改 r21）。整改报告＝`artifacts/B05/m5-plan-remediation-r21.md`（仅作指针核验对象，不作判据）。本轮只核 F01／F02 闭合、记录卫生与结构不变量；结论全部基于文件字节、现行源码行与独立复算。

## §指纹独立复算

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **131915 B / 680 行（CRLF=680）/ SHA-256 `3e6c0cca026b70d3e2dd8515a65b2e6261963b134df70da7ca37cbb398f98527`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r21.md` 末行 `REMEDIATION_R21: DONE bytes=131915 lines=680 sha256=3e6c0cca…` 逐字相等 |
| 正文（末行及其前导 CRLF 两字节均不计入） | **131797 B / 678 行（LF=678）/ SHA-256 `bb3a7fb95ecd7c0268cb90ab2ec825d0864a0851badca231a7923070a1d2de92`** | 与 `:680` 自报 `bytes=131797 lines=678 sha256=bb3a7fb9…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 131799 B / 679 行 / `829ce87de0ed6e351ea2042061e6ccfe13d9333c0cb7cd641db85fd73afa3d9e` | 仅对照，不成立 |

字节形态：首三字节 35,32,66（`#`、空格、`B`）——**无 BOM**；CRLF=680、孤立 LF=0、孤立 CR=0、C0 控制字符=0、U+FFFD=0。

## §Q1（F01）常规全轮发布路径已受同一前提约束 —— 通过

`partialReleaseEligible` 全部引用点（实测 5 行）：`:415`（1 次，入口 2 描述 `markScanComplete`／`applySimilarity` 内部按同一函数过滤）、`:419`（1 次，前提定义＋求值语义）、`:420`（2 次，mark 迁移与 apply 发布各求值一次）、`:510`（2 次，§4 gates 唯一权威职责）、`:617`（3 次，F01／F02 验收断言）。

1. **全轮形态经过前提**：`:420` 明写「现全轮 mark/apply 也逐 (roundId, artistId) 求同一 `partialReleaseEligible`」；过滤方式＝按候选行既有 `crawl_work.artist_id` 行级分组，不是整体短路；`:415` 对 guard 通过分支同样说明「调用点仍为既有全轮路径（engine.js:169—170 不变），但 `markScanComplete`／`applySimilarity` 内部按同一 `partialReleaseEligible` 逐画师组过滤」。
2. **无第二份前提判断**：`:420`「均只调用同一 `partialReleaseEligible`」；分工明写——`markScanComplete` 仅迁移 eligible 组的 candidate→gate_pending，blocked 组保持 candidate；`applySimilarity` 在发布每一 gate_pending 行前重求同一函数。两处共用同一函数，不是两份条件。
3. **r20 旧句已作废**：`:420` 明写「**r20 所述『不传参时与 B04 全轮契约逐字不变』作废**——B04 时代尚无重扫前提，现全轮 mark/apply 也逐 (roundId, artistId) 求同一 `partialReleaseEligible`，无前提的组保持旧行为、有未终态重扫的组停在 candidate/gate_pending 且不发布」。全文 `rg 逐字不变` 仅此一处（历史注记），无与现写法并存的旧承诺。
4. **既有契约保持**：`engine.js:169` 全轮 guard 调用点不变（`:415`／`:418`）；`closeIfIdle` 语义不变（`:420`／`:421`：其它画师 candidate 残留仍计入全轮计数、轮不关）；发布判定仍唯一归 `applySimilarity`（`:384`、`:420`「不建第二发布器」）；无第二发布器／第二触发器（`:413`「无定时器、无轮映射缓存、无第二触发器」）。
5. **可运行反例**：`:617`「'683 常规 guard 通过但 origin=C 重扫未完成'（单画师与共享轮各一条，真实 engine 常规 afterTask 支路，不手动 mark）」——C 全部任务 done、S 已取得成功回执、E 仍 queued/running 且 origin=C；`engine.js:169` guard 通过后进入常规 `markScanComplete(C)`，因 originPending=true，S 保持 candidate、零 candidate→gate_pending、`applySimilarity(C)` 零发布；共享轮另一画师不受牵连；E 真正 done 后入口 3/4 发布。F01 红→绿路径完整。

## §Q2（F02）实际执行轮绑定 —— 机制通过，唯一反例不可达（阻断见 Q3）

1. **取值来源**：`:419`「每次 `executeRescanEntry` 在 `scheduler.ensureTask()` 返回后、`executeTask()` 前，以返回任务的 `task.round_id`（复用既有 T1 时即 H1，不取刚开的 H）INSERT OR IGNORE 追加」；`:509` 同述「复用既有 T1 时必须绑 H1，不绑本次新开的 H」。对照现行源码：`src/server/crawl/engine.js:156` `const { task } = scheduler.ensureTask({ roundId: round.id, artistId: entry.artist_id, scope: 'full_history' })`，`:158` `await executeTask(task)`；绑定插入点即 156—158 之间，表达式 `task.round_id`，不再使用 `openRescanRound()` 返回值。**通过**。
2. **多轮并存**：`:419`「INSERT OR IGNORE 追加；同 entry 重试新开 H2 保留 H1/H2 全历史，不改不删」；`:508` `rescan_execution_round(rescan_id, round_id, PRIMARY KEY(rescan_id, round_id))`。只增不删、幂等，**通过**。
3. **查询语义**：`:419` 给出
   `EXISTS(rescan_queue q WHERE q.artist_id=? AND q.status IN ('queued','running','failed_retryable') AND (q.origin_round_id=? OR EXISTS(rescan_execution_round x WHERE x.rescan_id=q.id AND x.round_id=?)))`
   及真值表（成功回执 T、originPending F、executionPending F→allowed T；T/T/F、T/F/T、T/T/T→F；F/*/*→F）。`:488`／`:508`／`:512`／`:651` 同述：origin 保 queued 零登记对 C 的阻塞、execution 覆盖 H/H2 与失败重试、`done` 才解除、origin=NULL 只可经 execution 阻塞 H、无关旧 E 不命中。**文内一致，通过**。

## §Q3（反例进 §6 验收族）—— F01 通过；F02 阻断

**F01 半**：`:617` 的两条（单画师＋共享轮）均由真实 `engine` 常规 `afterTask` 支路进入，不手动 mark；断言零 candidate→gate_pending、零发布，共享轮另一画师不受牵连；E done 后同一 `applySimilarity` 正常发布。**通过**。

**F02 半（阻断 B21-01）**：`:617`「'683 执行轮绑定取 ensureTask 返回轮'（F02 反例）」原文为「E1 开 H1、T1 failed_retryable；E1 自动重试开 H2、T2 成功 E1 done，T1 仍留 H1；E2（origin=H2）开 H3 时 `ensureTask` 复用 T1（task.round_id=H1），`bindRescanExecutionRound(E2,H1)` 必须追加而非 H3；…断言 H1 被查询命中、H3 不被绑定」。该状态组合不可由真实链进入：

- 现行 `repository.findActiveTaskByArtist`（`src/server/crawl/repository.js:111—115`）只取 `status IN ACTIVE_TASK_STATES`，而 `ACTIVE_TASK_STATES = ('queued','running','yielding')`（同文件 `:10`）；`failed_retryable` **不在** active（方案 `:618` 亦自述「failed_retryable 不算 active」）。
- `scheduler.ensureTask`（`src/server/crawl/scheduler.js:42—44`）先 `findActiveTaskByArtist(artistId)`，命中才复用；T1 既为 `failed_retryable`，E2 调用时不会被复用，`ensureTask` 会在 H3 新建 T3，返回 `task.round_id=H3`。
- 因此修复后的正确行为是 `bindRescanExecutionRound(E2,H3)`；断言「H3 不被绑定、H1 被命中」在正确实现下为假。用例要么以真实失败重试进入时拿不到复用，要么必须预置／手工改 T1 状态（派单禁止的夹具／手动 mark）。
- 方案 `:618` 的「failed_retryable 不算 active」与 `:617` 的「ensureTask 复用 failed_retryable 的 T1」构成文内自相矛盾，且该断言描述的是不可达分支（第 4 项）。

**可达反例的正确构造**（F02 应保留的核法）：E1 开 H1、T1 首条记录失败置 `failed_retryable`；E1 自动重试开 H2、T2 成功并 E1 done；随后真实 `engine.runTasks()`（`src/server/crawl/engine.js:182—191`）把 `failed_retryable` 任务回置 `queued`（`:188—190`），并在 `retryPass` 判定（`:191`）前保留该 queued 状态——T1 仍在 H1、状态 `queued`；此时 E2（origin=H2）开 H3，`ensureTask` 命中 queued 的 T1 并返回 `task.round_id=H1`；断言 `bindRescanExecutionRound(E2,H1)`、H1 被前提命中、H3 不被绑定。该构造无夹具、无手动 mark、无并发，且与 `:419` 的「复用既有 T1 时即 H1」一致。

## §Q4（新权威／登记）—— 通过

- `rescan_execution_round` 在 **§3 状态持有者登记表**在册：`:488`「`019_rescan_origin.sql` → `rescan_queue.origin_round_id` + `rescan_execution_round(rescan_id, round_id)`」，写明提交轮／执行轮语义、唯一写方 `enqueueRescan`／`bindRescanExecutionRound`、生命周期「提交时 origin 一次写入、之后不改；每次 executeRescanEntry 以 ensureTask 返回的 task.round_id 追加 execution；queue.recover／失败重试回队不改两事实」。
- 唯一写方唯一：`:488`／`:512` 只列 `bindRescanExecutionRound`；`:509` 中 engine 只调用该 repository 写点，不自行写表。
- 不重复 `rescan_queue.status` 状态机：新表只有 `(rescan_id, round_id)` 关联列，无「进行中／完成」态；完成态仍只由 `rescan_queue.status` 表达（`:419` 查询只读该状态列；`:508` 表定义只有主键两列）。
- 两事实不可互替：`:651` 明写「origin 保留 queued 零登记对 C 的阻塞；execution 覆盖 H/H2 及失败重试」，替代项逐条否定（只存 origin→H 漏判；把 origin 改成 H→C 失去阻塞；只存 execution→queued 零登记漏判；created_at／登记交集→无权威关联）。§5 良好修改空间：`:666` 亦把部分发布推进单点归 `gates.advancePartialRelease`，发布判定仍唯一归 `applySimilarity`。

## §Q5（记录卫生）—— 除 `:675` 指针外通过

| 项 | 实测 | 结论 |
|---|---|---|
| 标题（`^#{1,3} `） | 17 | 通过（`:1`、`:5`、`:42`、`:44`、`:311`、`:374`、`:382`、`:427`、`:444`、`:480`、`:492`、`:546`、`:575`、`:592`、`:601`、`:637`、`:658`） |
| `M5_PLAN: PASS-READY` | 1（`:680`） | 通过 |
| `completeRound({ roundId, reordered })` | 1 | 通过 |
| 数字行（`| <seq> |`） | 70（§1 30＋§5.1 10＋§6 30） | 通过 |
| §7 `[选择]` 数据行 | 16 | 通过；`:672` 写「16 项」，一致 |
| §1 seq 连续 | 124、125、675—689、751—761、1041、1068 | 通过，无缺号 |
| U+FFFD | 0 | 通过 |
| C0 控制字符（除 TAB／CR／LF） | 0 | 通过 |
| 表格未转义竖线 | 0 处列数不一致（逐表 pipes 一致） | 通过 |
| 两口径指纹 | 正文 131797/678/`bb3a7fb9…`；整文件 131915/680/`3e6c0cca…` | 与 `:680` 及 r21 报告末行逐字相等 |

**B21-02（阻断）**：`:675`「整文件实测（含末行）另记于 `artifacts/B05/m5-plan-remediation-r19.md` 末行」指针失效。实测该文件末行为 `REMEDIATION_R19: DONE bytes=128111 lines=678 sha256=ee9ae2c6…13fd`（r19 候选）；本候选整文件为 `131915 / 680 / 3e6c0cca…`，r19 记录与之相差 3804 B。与本候选匹配的记载在 `artifacts/B05/m5-plan-remediation-r21.md` 末行 `REMEDIATION_R21: DONE bytes=131915 lines=680 sha256=3e6c0cca…`。按派单「指针与实际不符一律阻断」，该指针须改指 r21 报告末行；否则「两口径并列、防漂移」的闭环不成立。

## §结构项（`AGENTS.md` 原文逐条）

| 项 | 结论 | 依据 |
|---|---|---|
| 2① 依赖接口不依赖实现 | 通过 | §2.4 `:388—411`、`:413—423` 的接口面只认导出签名／组合根注入；runner／admission／DPY 均经注入，view 只读 `similarity`／`markers`；新增读面 `hasUnsettledRescanForArtistRound`／`bindRescanExecutionRound` 在 `crawl/repository.js` 既有职责内（§4 `:509—512`），无深引用对方内部路径／内部字段。 |
| 2② 单一职责 | 通过 | §4 `:496—545` 每文件一句职责；`rg '还.*还.*顺手'` 0 命中；`gates.js` 一行是「门槛与统一入流唯一权威」，新增 `advancePartialRelease` 编排既有两步，不并第二发布器。 |
| 2③ 组合优先于继承 | 通过 | `:663`「无 `extends`」；全文 `rg extends` 仅此声明 1 处，无继承实现；复用走 `createEngine({pairs})`／`createGates(deps)` 式组合根与函数注入（`:411`、`:413`）。 |
| 2④ 状态纪律 | 通过 | §3 `:484—489` 登记全部新状态（含 019 `rescan_execution_round` `:488`）；`:491`「除上表外，M5 不新增模块级可变状态」；豁免仅既有 `store.js`／`panel-stream.js`，方案未新增豁免；`partialReleaseEligible`／`recoverPartialRelease` 为纯函数／启动单次求值，无模块级可变缓存。 |
| 单文件 20 KB | 通过（方案层） | `:512` `crawl/repository.js` 实测 19819 B、余 181 B → 施工前同批按功能边界把 `port_observation` 段（`:263—345`，约 6 KB）拆至 `port-observation-repository.js`，各文件 ≤20000 B、不事后拆；`gates.js` 实测 4678 B、`engine.js` 14757 B，新增量远低于上限；019 迁移为新小文件。无压缩／生成绕过／`--no-verify`／上调阈值。 |
| 第 4 项 禁止给不存在的东西加判定 | 部分不通过 | 新增导出均有具名调用方（`bindRescanExecutionRound` ← engine `:509`；`hasUnsettledRescanForArtistRound` ← `partialReleaseEligible` `:419`；`advancePartialRelease` ← 三入口；`recoverPartialRelease` ← main 启动链）：无无调用方公开面。但 `:617` F02 断言在 `failed_retryable` 状态下要求 `ensureTask` 复用 T1，属不可达分支／与 `:618` 自述矛盾（B21-01），该项随 B21-01 一并整改。 |

## §增量四项

| 项 | 表态 |
|---|---|
| I1 改动完备性 | 不完整：F01 落点 `:415`／`:420`／`:421`／`:617` 齐；F02 机制落点 `:419`／`:488`／`:509`／`:512`／`:651` 齐；但唯一 F02 反例状态不可达（B21-01），`:675` 整文件指针仍指 r19（B21-02）。 |
| I2 红→绿复现 | F01 可复现（常规 guard 通过、origin=C 重扫未完成→零迁移／零发布；E done 后发布）；F02 按现文不可复现（T1 `failed_retryable` 不会被 `ensureTask` 复用，修复后实际绑 H3），需按 Q3 补 `runTasks` 回置步。 |
| I3 消费端反证 | F01 共享轮另一画师不受牵连的反证在 `:617`；F02 的 H1 零发布反证在 `:617`，但其状态构造成立性受 B21-01 阻断，不能作为消费端证明。 |
| I4 增量资格 | 候选由 r7 的 129132 B／`9ac815ae…` 变为 131915 B／`3e6c0cca…`，属内容层改动，具备增量资格；本轮判 FAIL 仅因上述两条阻断。 |

## §观察项（不占阻断）

- O21-01：派单 §2 Q5 写「与 `:662` 计数一致」；实测 `:662` 是 §8「1. 功能完整」行，真正的 §7 计数行是 `:672`（「16 项」）。方案自身 `:672` 与 §7 16 条一致，故不构成方案缺陷；仅记录派单指针滞后，后续派单可改用 `:672`。
- O21-02：`:617` F02 断言未像同族 F01 断言那样明写「真实 engine 链、不预填夹具、不手动 mark」；修 B21-01 时建议补上该限定，避免测试作者以预置状态绕过。
- O21-03：方案未在 `:419`／`:509` 打印 bind 插入点的具体源码行号（只写「ensureTask 返回后、executeTask 前」）；该锚点在实际源码 `engine.js:156—158` 可唯一落位，故不阻断，建议补行号便于施工。
- O21-04：`:617` GM-326 变体引「`scheduler.js:55—58` 不复用 failed_retryable 的 H」，实际 :55—58 是 `claimNext`（只取 queued/yielding）；真正决定复用的是 `ensureTask`（`scheduler.js:42—44`）＋`findActiveTaskByArtist`（`repository.js:111—115`）。该行为结论本身正确（failed_retryable 不在 `ACTIVE_TASK_STATES`），故不阻断；建议把引用改到 :42—44，与 B21-01 的同一语义对齐。

## §结论

- **B21-01（阻断）**：`:617` F02 反例以 `T1=failed_retryable` 进入，但 `failed_retryable` 不在 `ACTIVE_TASK_STATES`（`repository.js:10`、`:111—115`），`scheduler.ensureTask`（`scheduler.js:42—44`）不会复用 T1；E2 实际新建 H3 任务，修复后应绑 H3，断言「H1 命中、H3 不被绑定」在正确实现下为假，且与 `:618`「failed_retryable 不算 active」自相矛盾。须补真实 `engine.runTasks()` 回置步使 T1 以 `queued` 留在 H1，再断言 `bindRescanExecutionRound(E2,H1)`。
- **B21-02（阻断）**：`:675` 整文件指纹指针仍指 `m5-plan-remediation-r19.md`（末行 128111/678/`ee9ae2c6…`），与本候选 131915/680/`3e6c0cca…` 不符；应改指 `m5-plan-remediation-r21.md` 末行。

M5_PLAN_FIRST_REVIEW_R21_INCREMENTAL: FAIL/2
