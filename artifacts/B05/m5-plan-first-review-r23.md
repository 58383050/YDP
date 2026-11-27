# B05 M5 方案 · 一审增量 r23

审核对象：`artifacts/B05/m5-plan.md`（二审全量 r8 FAIL/2 后的整改 r23）。整改报告＝`artifacts/B05/m5-plan-remediation-r23.md`（仅作指针核验对象，不作判据）。本轮只核 r23 改动的段落与其直接后果；结论全部基于文件字节、现行源码行与独立复算。未改动段落的既有缺陷不重判，除非被 r23 新引入或放大。

## §一、指纹复核

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **134484 B / 680 行（CRLF=680）/ SHA-256 `b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r23.md` 末行 `REMEDIATION_R23: DONE bytes=134484 lines=680 sha256=b6892392…` 逐字相等 |
| 正文（末行及其前导 CRLF、文件末尾 CRLF 均不计入） | **134366 B / 678 行（LF=678）/ SHA-256 `166f698dabd063b7bd715a942f2b71bf90bfe8bd15e08b889c5c63465b39f451`** | 与 `:680` 自报 `bytes=134366 lines=678 sha256=166f698d…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 134368 B / 679 行 / `4bcd2c2162954944d97d2335be6cabc0ce3f1444f6a759d00d4f5d6ff7d5c09f` | 仅对照，不成立 |

字节形态：首三字节 35,32,66（`#`、空格、`B`）——**无 BOM**；CRLF=680、孤立 LF=0、孤立 CR=0、C0 控制字符=0、U+FFFD=0。

## §二、逐项判定

| # | 必核项 | 位置＋证据 | 判定 |
|---|---|---|---|
| 1 | F8-01 事务／写点／零残留 | `:419` 定义 `crawl/repository.ensureTask({roundId, artistId, scope, rescanId})` 在 `BEGIN IMMEDIATE` 单事务内复用/新建任务并按 `task.round_id` 写 `rescan_execution_round`；`:488`／`:509`／`:512`／`:558`／`:651` 均改为 `ensureTask({...,rescanId})`；全文 `bindRescanExecutionRound` **0 命中**；`startup.js:16` 不传 `rescanId` 的调用面未改。 | **PASS（机制）**；崩溃表另见第 2 项 B23-03 |
| 2 | 崩溃断点表可判 | `:419` 表：断点 1/2 回滚→任务/关联不存在；断点 3 COMMIT→两者同时存在；“重启 startup.register／runTasks 同态”。缺 `queue.recover`（`queue.js:18—22`）对 E 的处理与 runTasks 后的事实。 | **FAIL（B23-03）** |
| 3 | F8-02 三条件／唯一供货／注入 | `:179—190` 明写三条件为与关系，第三条件复用 `hasUnsettledRescanForArtistRound(artistId, roundId)` 只读导出；`:97—99` 组合根把同一导出注入 `roundSettledOf`；`:552` 三条件与之一致；`:179` 是唯一 `roundSettledOf` 定义。 | **PASS** |
| 4 | 具名重求值入口可执行 | `:245` 写“入口 3 提交后把 `(roundId, artistId)` 交给同一 SIM/RUN 求值（runPending/resume）”，但 `:199` `resume() -> void`、`:203` `runPending() -> void` 均为无参；`:416` 入口 3 实际只调 `advancePartialRelease({ artistId })`；`:245` 还把入口 3 指向 `:417`（实为入口 4·启动恢复）。无函数接收该对、无落点、无调用面。 | **FAIL（B23-01）** |
| 5 | 验收覆盖反例 | `:617` `'683 ensureTask事务断点'` 有三断点与重启叙事，但未说明如何在进程内真实停在三处；`:618` `origin=C 零候选变体` 覆盖 E 三态、终态后一次完成、无关联/无关旧/异画师三项负向，**未覆盖 E 的重启同态**（`:618` 的 ④ 重启是 T 变体，不是 E）。 | **FAIL（B23-02；`:617` 机制见 O23-01）** |
| 6 | 措辞收敛 | `:265` `clusters 必传（无缺省…）` 与 `:264` 签名 `orderKeys({ artistId, clusters })` 一致；`:662` 改“§1 分段归属”；`:419` 已写“待发布集合包含 candidate 与 gate_pending 且其中存在成功回执”。 | **PASS**；`:419` 建议见 O23-03 |
| 7 | I1—I4 | 见 §五。I1 的 plan 行面与 r23 报告 §五一致，但 `scheduler.js` 的 delegate 变更未在 §4/§5 登记（O23-02）；I2 F8-01 可复现、F8-02 因 B23-01 不可复现；I3 第三条件的消费点（`roundSettledOf`）已改，但入口 3 的触发未落点；I4 见 §五。 | **I1 部分／I2 部分／I3 部分／I4 作废** |

## §三、阻断

### B23-01 · 入口 3 的“具名重求值”没有落点

**方案位置**：`artifacts/B05/m5-plan.md:245`（并见 `:618` 的“入口 3 的具名 SIM/RUN 求值”）。

**违反项**：最高要求 1（可运行证据）／第 4 项（无落点的公开面、不可达调用）。

**独立可达反例**：

1. C 为 running 相似轮，全部页对终态、零 pending；`roundSettledOf(C,A)=false` 仅因第三条件（E 的 `origin_round_id=C` 仍 queued）。
2. E 真正 done → `:416` 入口 3 只调 `advancePartialRelease({ artistId: A })`；按 `:245` 还应把 `(C, A)` 交给 `runPending()`／`resume()`。二者在 `:199`／`:203` 是 `() -> void`，JavaScript 会丢弃实参；计划没有定义任何接收 `{ roundId, artistId }` 的函数、签名、查询范围或注入名。
3. 若组合根只把无参 `runPending` 注入 engine，engine 调它时 C 的 `(roundId, artistId)` 被丢弃；C 是否完成取决于 `runPending` 的全量扫描是否恰好覆盖 C——计划没有定义这种定向语义。若组合根不注入，入口 3 没有 SIM/RUN 调用，C 永不完成。两种都不满足 `:245` 所写的“把 `(roundId, artistId)` 交给同一求值”。
4. `:245` 还把“入口 3”指向 `:417`，而 `:417` 实为“入口 4 · 启动恢复”；真正的入口 3 是 `:416`。指针本身也错。

**闭合要求**：给出一个具名入口，例如 `recomputeRound({ artistId, roundId }) -> void`（或把 `runPending` 扩为 `runPending({ artistId, roundId })`），明确：①只重求该 `(roundId, artistId)` 的页对终态与 `roundSettledOf`；②复用既有扩员→物化→`completeRound`，幂等、只发一次完成；③由组合根注入给 `:416` 入口 3 的调用方（engine/gates 不直接 import SIM/RUN）；④把 `:245` 的指针改为 `:416`，并让 `:618` 引用同一具名入口。

### B23-02 · `:618` 的 origin=C 零候选变体缺重启同态

**方案位置**：`artifacts/B05/m5-plan.md:618`（`'684 任务先行零作品等待'` 的 ③ 新增变体）。

**违反项**：最高要求 1（验收覆盖）／本轮必核项 5。

**独立可达反例**：

1. C 任务 done、零候选；E 为 `running`（`origin_round_id=C`）→ GET 建 S(C)；`roundSettledOf(C,A)=false`（第三条件）→ 不 complete、不报完成、不回顶。此段覆盖成立。
2. 在该状态杀进程并重启：`startup.register()` 调 `queue.recover()`（`queue.js:18—22`），E 从 `running` 回 `queued`；`roundSettledOf(C,A)` 仍 false。计划没有对这一步断言；`:618` 的 ④ 重启写的是“T 经 B04 恢复仍在，相似轮按 017 冻结 C2 恢复”，指 T 变体，不是 E 变体。
3. 因此，若第三条件在重启后的读面丢失（例如 `queue.recover` 未接、E 状态被误判 done），该变体仍能通过；F8-02 的持久性未被证明。

**闭合要求**：在 `:618` 的 origin=C 变体内补一条重启子例：E 为 `queued/running/failed_retryable` → 重启 `startup.register`＋`queue.recover` → E 回 `queued`（done 不回置）；`roundSettledOf(C,A)` 仍 false、不发 complete／不回顶／不报完成；E 在重启后真正 done → 同一具名重求值入口 → 唯一一次完成。并断言 `rescan_queue.status` 与 `origin_round_id` 在重启后同态。

### B23-03 · 崩溃断点表遗漏 E 的 queue.recover 与重启后 re-execution

**方案位置**：`artifacts/B05/m5-plan.md:419`（“崩溃窗口断点表”）。

**违反项**：最高要求 1（可运行证据）／本轮必核项 2。

**独立可达反例**：

1. E 已被 `claimNextRescan()` 置 `running`；`ensureTask` 在事务内 INSERT 任务后、关联 INSERT 前进程退出 → 回滚，任务/关联不存在（表行 1）。
2. 重启 `startup.register()` → `queue.recover()` 把 E 从 `running` 回 `queued`（`queue.js:18—22`）；随后 `runTasks`/`enqueueRescan` 重新认领 E，`ensureTask` 新建任务并同事务写关联。**runTasks 之后任务与关联都存在，且会执行新 T**。表行 1 的“任务/关联皆不存在；不执行 T”只对“重启瞬间”成立，对完整重启序列不成立。
3. 表行 3 同样只写“任务/关联同时存在；按关联阻塞”，未写 E 的 `running→queued` 回置与是否复用/重复执行；与 `engine.js:182—191`、`queue.js:18—22` 的事实不齐。

**闭合要求**：三行各补 E 的状态与两个时点：①崩溃时 E=`running`；②重启 `queue.recover` 后 E=`queued`（done 不回置）；③`runTasks`/`enqueueRescan` 后新任务与关联同事务出现（断点 1/2）或已提交任务/关联被复用（断点 3）；明确“旧任务被回滚、重启后新任务重新建立关联”，不变式仍是“不存在有任务无关联”；不要用“一律不执行 T”概括。

## §四、非阻断观察

- **O23-01**：`:617` `'683 ensureTask事务断点'` 写“进程断点”，但未给出台架机制。建议明确用子进程＋可注入的 `db` 代理/测试专用 hook（在 task INSERT 后、association INSERT 后、COMMIT 后各退出一次），或用 SQLite 触发器模拟回滚；否则三断点不可重复执行。不得在生产代码里留测试专用分支。
- **O23-02**：`crawl/scheduler.js` 的 `ensureTask` 从“自持 find/create”改为“委托 `crawl/repository.ensureTask`”，但 §4／§5 无 `scheduler.js` 行。建议补一句职责（纯 pass-through，不再 find/create，唯一写点为 repository）并说明旧体已删；事务实现建议用既有 `withTransaction`／`repository.transaction`（`db.js:21`，深度 0 为 BEGIN IMMEDIATE、嵌套为 SAVEPOINT），不要写裸 `BEGIN IMMEDIATE` 以免嵌套失败。
- **O23-03**：`:419` “待发布集合包含 `candidate` 与 `gate_pending` 且其中存在成功回执”中的“与”易被读成“两类都必须非空”。建议写成“`candidate ∪ gate_pending`（待发布集合）中存在成功回执”；否则仅 candidate 的组可能在 `markScanComplete` 前被判 not eligible，候选永不过闸。

## §五、I4 判定

**增量资格作废，下一轮须全量。** 理由：r23 在 `roundSettledOf` 新增了第三条件（完成判据新增一项 AND 条件），并把 `rescan_execution_round` 的唯一写点从独立 `bindRescanExecutionRound` 迁到任务事务内的 `ensureTask`；这属于“新增判据＋改条目结构”，不是记录层措辞修订。下一轮（二审）须按全量审，不得沿用本轮增量结论。

## §六、结论

- **B23-01**：`:245`／`:618` 的入口 3 重求值把 `(roundId, artistId)` 交给无参 `runPending()`/`resume()`，无接收函数、无落点，且 `:245` 指向 `:417`（入口 4）而非 `:416`（入口 3）。
- **B23-02**：`:618` 的 origin=C 零候选变体未覆盖 E 的重启同态；`:618` 的 ④ 重启只覆盖 T 变体。
- **B23-03**：`:419` 崩溃断点表未写 E 的 `running→queued`（`queue.recover`）与重启后新任务/关联再建立，表行 1/3 的“持久事实与判定”不完整。

M5_PLAN_FIRST_REVIEW_R23_INCREMENTAL: FAIL/3
