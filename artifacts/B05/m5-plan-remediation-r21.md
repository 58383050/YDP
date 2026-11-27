# B05 M5 方案 · 整改 r21（F01 发布旁路、F02 执行轮绑定）

- 改前对象（r20）：**129132 B / 680 行 / SHA-256 `9ac815aef4f4c45a0b03a33200de3ed800893be1384356d61c6f49484ac7b5fc`**。
- 改后对象：整文件 **131915 B / 680 行 / SHA-256 `3e6c0cca026b70d3e2dd8515a65b2e6261963b134df70da7ca37cbb398f98527`**；正文 **131797 B / 678 行 / `bb3a7fb95ecd7c0268cb90ab2ec825d0864a0851badca231a7923070a1d2de92`**。

## 一、F01：前提下沉与分工

### 1.1 下沉层级

- **发布点**：`gates.applySimilarity` 是唯一发布权威。无论全轮形态还是 `{roundId, artistId}`／`{artistId}` 画师形态，发布每一 `gate_pending` 行前都对该行所属 `(roundId, artistId)` 调用 `partialReleaseEligible({roundId, artistId})`；未满足行保持 `gate_pending`，零发布。
- **迁移点**：`gates.markScanComplete` 的 `candidate→gate_pending` 迁移同样按同一 `partialReleaseEligible` 过滤；未满足画师组保持 `candidate`，不迁。这样不会产生「已迁 gate_pending 但永不发布」的悬空态。
- **两处分工**：迁移点负责不发生产生不可发布行的状态迁移；发布点负责在迁移后再次校验，覆盖「mark 之后才提交/变为未终态重扫」的窗口。两处都只调用同一个 `partialReleaseEligible`，没有第二套判断或第二前提函数。
- **状态语义**：`markScanComplete` 仍可把轮置 `settling`（发布尝试开始）；未满足组留在 `candidate`／`gate_pending`，由既有 `closeIfIdle` 全量计数使轮不关。`roundHasUnsettledTasks`／`closeIfIdle` 的任务计数语义未改。

### 1.2 既有契约作废理由

r20 的「`applySimilarity` 不传参时行为与 B04 全轮契约逐字不变」在 r21 **明确作废**。B04 时代没有重扫前提；F01 反例正是全轮 guard 通过后直接迁移/发布了 `origin=C` 的 queued 重扫尚未开始的 S。r21 保留的是：

- `engine.js:169—170` 的全轮 guard 调用点不变；它仍只回答 `crawl_task` 是否未定。
- `markScanComplete`／`applySimilarity` 内部新增逐画师组前提过滤；无重扫前提的组保持既有行为，有未终态重扫的组停在 `candidate`／`gate_pending` 且不发布。
- `closeIfIdle` 语义不变；发布判定仍唯一归 `applySimilarity`；不新增第二发布器。

## 二、F02：绑定实际执行轮

- 计划调用顺序（`src/server/crawl/engine.js:213—217` 的真实编排）：
  1. `rounds.openRescanRound()` 得到候选轮 H3；
  2. `scheduler.ensureTask({ roundId: round.id, artistId, scope: 'full_history' })` 返回任务；
  3. `repository.bindRescanExecutionRound(entry.id, task.round_id)`；
  4. `executeTask(task)`。
- **取值来源**：只用 `ensureTask()` 返回任务的 `round_id`。若 `scheduler` 复用既有 T1，`task.round_id=H1`，绑定 `(E2,H1)`；若新建任务，绑定新建任务所属轮。不得绑定刚开的 H3。
- 多轮并存：`rescan_execution_round(rescan_id, round_id)` 主键 `(rescan_id, round_id)`，`bindRescanExecutionRound` 以 `INSERT OR IGNORE` 每次尝试追加；H1、H2、H1 复用均保留，不更新、不删除。前提查询对任一执行轮生效。
- 重试／重启：队列状态仍由既有 queued/running/done/failed_retryable 状态机管理；`promoteFailedRescan` 只改 status，不删 execution 行；重启后同一查询继续命中旧 H 与新 H，直到对应 entry done。

### 2.1 前提函数与真值表

```text
partialReleaseEligible({ roundId, artistId }) -> boolean
= hasSuccessfulCandidateReceipt(roundId, artistId)
  && !hasUnsettledRescanForArtistRound(artistId, roundId)

hasUnsettledRescanForArtistRound(artistId, roundId)
= EXISTS (
    rescan_queue q
    WHERE q.artist_id = artistId
      AND q.status IN ('queued','running','failed_retryable')
      AND ( q.origin_round_id = roundId
            OR EXISTS (rescan_execution_round x
                       WHERE x.rescan_id = q.id AND x.round_id = roundId) )
  )
```

| 成功回执 | origin 命中未终态 | execution 命中未终态 | allowed |
|---|---|---|---|
| F | * | * | F |
| T | F | F | T |
| T | T | F | F |
| T | F | T | F |
| T | T | T | F |

`done` 是唯一终态排除；`origin=C, execution=H` 同时命中同一队列行时，C 与 H 都受阻。`origin=NULL` 只可经 execution 命中 H，不会伪阻塞其它轮。无关旧项不命中。

## 三、共用调用点

| 调用点 | 落点 | 共用事实 |
|---|---|---|
| 入口 1 任务失败 | `artifacts/B05/m5-plan.md:414`；`engine.js:149—156` | `advancePartialRelease` → 同一 `partialReleaseEligible` |
| 入口 2 afterTask guard 失败 | `artifacts/B05/m5-plan.md:415`；`engine.js:168—175` | 同一 `advancePartialRelease` |
| 入口 3 重扫队列 done | `artifacts/B05/m5-plan.md:416`；`engine.js:198—219` | `advancePartialRelease({artistId})` 逐组重判 |
| 入口 4 启动恢复 | `artifacts/B05/m5-plan.md:417`、`:419` | `recoverPartialRelease` 逐组重判 |
| 常规迁移 | `artifacts/B05/m5-plan.md:420`、`:510` | `markScanComplete` 逐画师组过滤 |
| 常规发布 | `artifacts/B05/m5-plan.md:419—420`、`:510` | `applySimilarity` 发布每行前重判 |

H 的常规 afterTask 仍只走 `engine.js:169` 的全轮 `roundHasUnsettledTasks`；`repository.js:61—67` 将 T_H 的 queued/running/yielding/failed_retryable 计为未定，故 H 扫描未完不会 `markScanComplete(H)`。失败入口在 afterTask 之前，因此由同一 `partialReleaseEligible` 的 execution 关联补齐。

## 四、反例验收

### F01：常规 guard 通过但 origin=C 重扫未完成

`artifacts/B05/m5-plan.md:617` 的真实 engine 常规 afterTask 条目：

- C 全部任务 done、S 已取得成功回执，E（`origin_round_id=C`）仍 queued（或 running）。
- `engine.js:169` 的 `roundHasUnsettledTasks(C)=false`，进入常规 `markScanComplete(C)`。
- 因 `partialReleaseEligible` 的 originPending=true：S/C 组保持 candidate，零 `candidate→gate_pending`；`applySimilarity(C)` 零发布；轮不关、不发 complete。
- 共享轮中无重扫前提的另一画师组仍正常迁移/发布，不受牵连。
- E 真正 done 后，入口 3/4 的 `advancePartialRelease` 先以同一 `partialReleaseEligible` 调 `markScanComplete` 将 S 迁 gate_pending，再由 `applySimilarity` 正常发布 S；不预填 released、不手动 mark。

### F02：E1 重试开 H2、T1 留 H1、E2 复用 T1

`artifacts/B05/m5-plan.md:617` 的绑定取实际任务轮条目：

- E1 开 H1、T1 failed_retryable；E1 自动重试开 H2、T2 成功并使 E1 done，T1 仍在 H1。
- E2（origin=H2）开 H3，但 `ensureTask` 复用 T1，`task.round_id=H1`；绑定必须追加 `(E2,H1)`，不得记 `(E2,H3)`。
- H1 的候选在 E2（以及 E1 若仍未终态）期间零发布、零 candidate→gate_pending；直到 E2 真正 done。
- 断言 H1 被查询命中、H3 不被绑定；测试不作 `ensureTask` 结果替身、不手动 mark。

## 五、改动面摘要

本轮只改 F01／F02 相关行与末行指纹：

- `artifacts/B05/m5-plan.md:415`：入口 2 的「全轮调用点不变、内部按同一前提过滤」说明。
- `artifacts/B05/m5-plan.md:419`：执行轮绑定取 `task.round_id`、双关联事实与真值表。
- `artifacts/B05/m5-plan.md:420`：`markScanComplete`／`applySimilarity` 两处分工、B04「逐字不变」契约作废。
- `artifacts/B05/m5-plan.md:488`、`:509`、`:510`：状态登记、engine 调用顺序、gates 前提职责。
- `artifacts/B05/m5-plan.md:617`：F01 常规 guard 反例与 F02 绑定反例。
- `artifacts/B05/m5-plan.md:651`：重扫关联取法的 F02 取值来源。
- `artifacts/B05/m5-plan.md:680`：末行指纹重算。

未改 O1／O2 的 `:556`—`:558`、`:614`—`:615`：U+FFFD=0，O1 三行各 5 个表格竖线、O2 两行各 3 个表格竖线；本轮无新增竖向列错切。

## 六、双口径指纹与形态

- 正文（末行及其前导 CRLF 均不计入）：**131797 B / 678 行 / SHA-256 `bb3a7fb95ecd7c0268cb90ab2ec825d0864a0851badca231a7923070a1d2de92`**；与方案 `M5_PLAN: PASS-READY` 三项逐项一致。
- 整文件：**131915 B / 680 行 / SHA-256 `3e6c0cca026b70d3e2dd8515a65b2e6261963b134df70da7ca37cbb398f98527`**；本报告末行记录同值。
- CRLF=680、孤立 LF=0、BEL／其它 C0=0、U+FFFD=0；无 BOM。

REMEDIATION_R21: DONE bytes=131915 lines=680 sha256=3e6c0cca026b70d3e2dd8515a65b2e6261963b134df70da7ca37cbb398f98527
