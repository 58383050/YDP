# B05 M5 方案 · 整改 r20

- 改前对象：`artifacts/B05/m5-plan.md`，整文件 **128111 B / 678 行 / SHA-256 `ee9ae2c6b3c718b162be2c378b728387453b9cbc1bf8d108ec0d255114ef13fd`**。
- 改后对象：整文件 **129132 B / 680 行 / SHA-256 `9ac815aef4f4c45a0b03a33200de3ed800893be1384356d61c6f49484ac7b5fc`**；正文 **129014 B / 678 行 / `c6a96f3e639903a376b5b8f08f44148613c4d9f72804c04f0b3cd87843293ac7`**。
- 行数增加 2 行：仅来自 O1 把 `:556` 一行拆成三条独立依赖行（`:556`、`:557`、`:558`）。

## 一、F01 字段、写点与判定

### 1.1 关联事实

| 事实 | 字段／结构 | 唯一写方 | 何时写 | 何时不得改 |
|---|---|---|---|---|
| 提交轮（重扫属于哪一轮） | `rescan_queue.origin_round_id`（019） | `crawl/repository.enqueueRescan` | 队列项提交时写该画师 `latestTaskRoundForArtist`；无任务行写 NULL | 认领、执行、失败重试、done、queue.recover、重启均不得改写 |
| 实际执行轮（每次由谁执行） | `rescan_execution_round(rescan_id, round_id)`（019，主键两列） | `crawl/repository.bindRescanExecutionRound` | `executeRescanEntry` 在 `rounds.openRescanRound()` 后、`scheduler.ensureTask()` 前 `INSERT OR IGNORE` 追加本 H | 只追加、不更新、不删除；同 entry 重试新开 H2 时保留 H1 与 H2 |
| 队列生命周期 | `rescan_queue.status` | 既有 `claimNextRescan`／`updateRescan`／`promoteFailedRescan` | 既有 queued/running/done/failed_retryable 状态机 | 执行关联表不复制状态；队列状态仍是唯一生命周期权威 |

`rescan_execution_round` 不是第二状态机：它只记录「某队列项曾由哪些 H 轮执行」这一关联事实，不持 queued/running/done 状态。

### 1.2 前提函数最终签名

```text
partialReleaseEligible({ roundId, artistId }) -> boolean
= hasSuccessfulCandidateReceipt(roundId, artistId)
  && !hasUnsettledRescanForArtistRound(artistId, roundId)
```

消费查询：

```text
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

### 1.3 判定真值表

| 成功回执 | origin 命中未终态重扫 | execution 命中未终态重扫 | allowed |
|---|---|---|---|
| F | * | * | F |
| T | F | F | T |
| T | T | F | F |
| T | F | T | F |
| T | T | T | F |

`done` 是唯一终态排除；`queued`／`running`／`failed_retryable` 三态均算未完成。`origin=NULL` 只可经 execution 关联阻塞 H，不会伪阻塞其它轮。

### 1.4 四入口共用同一前提

| 入口 | 方案落点 | 生产时点 | 共用证据 |
|---|---|---|---|
| 1 任务失败 | `artifacts/B05/m5-plan.md:414` | `src/server/crawl/engine.js:149-156` 失败重试后 | 调 `advancePartialRelease({roundId: task.round_id, artistId})`，内部只走 `partialReleaseEligible` |
| 2 afterTask guard 失败 | `artifacts/B05/m5-plan.md:415` | `engine.js:168-175` | 同一 `advancePartialRelease` |
| 3 重扫队列终态 | `artifacts/B05/m5-plan.md:416` | `engine.js:198-219` | 同一 `advancePartialRelease({artistId})`，按候选分组逐组求值 |
| 4 启动恢复 | `artifacts/B05/m5-plan.md:417`、`:419` | 组合根启动链 `recoverPartialRelease` | 同一 `partialReleaseEligible` |

门槛实现行在 `artifacts/B05/m5-plan.md:510`；`gates.advancePartialRelease` 是唯一编排，发布仍只归 `applySimilarity`。

## 二、九条约束逐条表态

1. **不新建第二套权威**：没有定时器、轮映射缓存、第二发布器或第二状态机；新增的只是「执行轮关联」事实，队列状态仍唯一。
2. **单一写点**：`origin_round_id` 只由 `enqueueRescan` 写；`rescan_execution_round` 只由 `bindRescanExecutionRound` 追加；两写点均在既有 repository 职责内。
3. **不改既有语义**：`origin_round_id` 仍是提交时范围；`origin=C` 的 queued 项仍阻塞 C；禁止把 origin 改写为 H。
4. **同一前提四处共用**：入口 1—4 均调用 `gates.advancePartialRelease`，其内部只调用 `partialReleaseEligible`；没有第二份判断。
5. **H 常规路径不放宽**：H 的 afterTask 仍走 `engine.js:169` 的 `roundHasUnsettledTasks(H)`；`repository.js:61-67` 把 T_H 的 queued/running/yielding/failed_retryable 计为未定，故扫描未完不会 `markScanComplete(H)`。失败入口发生在 afterTask 之前，所以由 execution 关联补齐。
6. **无关旧轮不阻塞**：查询按 `(artist_id, roundId)` 与两关联过滤；其它画师或已终态旧队列不进入。
7. **重试／重启同态**：`promoteFailedRescan` 只把状态回 queued；旧 execution 关联保留，下一次执行追加 H2；重启恢复不改 origin／execution，判定输入同态。
8. **真实链验收**：`artifacts/B05/m5-plan.md:617`（原 :615，因 O1 增 2 行顺延）新增 `'683 H执行轮历史重扫未完不发布'`：C 提交 E → H 开 → S 成功／F 失败／U 未扫 → 断言 H/S 零发布、零 candidate→gate_pending，E done 后才由同一 `applySimilarity` 发布 S；并保留 origin=C queued 阻塞 C、无关旧 E、失败重试与重启断言。
9. **签名与真值表**：见 §1.2／§1.3，施工可按列名与状态逐字实现。

## 三、O1：损坏依赖行

改前 `:556` 是一行混装主题，含 1 个 U+FFFD；主题「比较算法允许来源」的提供方格混入了资源让位（「按对让出事件循环」）、engine 三入口、gates 与 repository 导出。

改后拆成三行：

- `:556`：比较算法允许来源＝无具名实现（缺口登记 §5.2，不称 B04／B06）。
- `:557`：资源让位（事件循环让出）＝`crawl/engine.js`（§2.5、686），B04 既有。
- `:558`：GM-325 部分发布推进接缝＝`crawl/engine.js` 三入口＋`crawl/gates.js`（`applySimilarity`／`advancePartialRelease`／`recoverPartialRelease`）＋`crawl/repository.js`（`hasUnsettledRescanForArtistRound`／`enqueueRescan`／`bindRescanExecutionRound`）。

实测：U+FFFD **改前 1，改后 0**；三条均为四列表格行。

## 四、O2：表格内未转义竖线

- 改前 `:614`（原 `:612`）：`` `POST/GET /…split|merge` 类路由不存在 ``；改后：`` `POST/GET /…split` 或 `POST/GET /…merge` 类路由不存在 ``。
- 改前 `:615`（原 `:613`）：`` `rg -n "threshold|阈值" …` 0 命中 ``；改后：`` `rg -n "threshold" …` 与 `rg -n "阈值" …` 均 0 命中 ``。
- 同一 `680` 行内的 `` `rg "拆簇|合簇"` `` 也改为两条独立命令，避免残留竖线。
- 实测：`:614`、`:615` 及其他本表数字行均为 3 个表格竖线（两列）；`rg 'split\|merge|threshold\|阈值|拆簇\|合簇'` 退出码 1（无匹配）。

## 五、改动面摘要

- **F01 协议／基础设施**：`:414`、`:418`、`:419`、`:421`、`:488`、`:508`、`:509`、`:510`、`:512`、`:552`、`:617`、`:651`、`:662`。
- **O1**：`:556` 拆为 `:556`—`:558`（+2 行）。
- **O2**：`:614`、`:615`。
- **指纹**：`:680` 末行重算。

除上述 F01 段落、O1/O2 三行及其顺延后的最终指纹行外，未改写其它业务段落；差异不涉及产品代码、账目、旧报告或测试。

## 六、双口径指纹与形态

- 正文（末行及其前导 CRLF 均不计入）：**129014 B / 678 行 / SHA-256 `c6a96f3e639903a376b5b8f08f44148613c4d9f72804c04f0b3cd87843293ac7`**；与方案末行 `M5_PLAN: PASS-READY` 三项逐项一致。
- 整文件：**129132 B / 680 行 / SHA-256 `9ac815aef4f4c45a0b03a33200de3ed800893be1384356d61c6f49484ac7b5fc`**；与本报告末行一致。
- CRLF=680、孤立 LF=0、BEL 及其它 C0=0、U+FFFD=0；无 BOM。

REMEDIATION_R20: DONE bytes=129132 lines=680 sha256=9ac815aef4f4c45a0b03a33200de3ed800893be1384356d61c6f49484ac7b5fc
