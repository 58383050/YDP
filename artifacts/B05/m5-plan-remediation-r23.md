# B05 M5 方案 · 整改 r23（事务写点、完成闸）

- 改前对象（r22）：**132391 B / 680 行 / SHA-256 `34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7`**。
- 改后对象：整文件 **134484 B / 680 行 / SHA-256 `b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33`**；正文 **134366 B / 678 行 / `166f698dabd063b7bd715a942f2b71bf90bfe8bd15e08b889c5c63465b39f451`**。

## 一、F8-01：任务与执行关联合并为单事务

采用路线 A。唯一写点为：

```text
crawl/repository.ensureTask({ roundId, artistId, scope, rescanId? })
-> { task, created }
```

- 事务边界：`BEGIN IMMEDIATE … COMMIT`；复用 active 任务或 INSERT 新任务，并在传入 `rescanId` 时以本事务内任务的实际 `task.round_id` 写 `rescan_execution_round(rescan_id, round_id)`（`INSERT OR IGNORE`）。
- 写入位置：任务行与执行关联只在本事务内写入；`COMMIT` 前任务/关联对 drain 不可见。
- 调用方：`executeRescanEntry` 只调用一次 `scheduler.ensureTask({..., rescanId: entry.id})`；`scheduler.ensureTask` 委托 `crawl/repository.ensureTask`。不传 `rescanId` 的既有调用方（`startup.js` 等）行为不变。
- 删除第二写路径：独立公开写导出 `bindRescanExecutionRound` **已删除**，全方案无残留引用（`rg 'bindRescanExecutionRound'` 0 命中）。原引用全部改为 `ensureTask({...,rescanId})`：
  - `:419` 执行轮事实与事务写入；
  - `:488` §3 状态持有者；
  - `:509` engine 调用顺序；
  - `:512` repository 写点；
  - `:558` 依赖接缝；
  - `:651` §7 [选择]；
  - `:617` F01/F02 验收链。

### 1.1 崩溃窗口断点表

| 断点 | 事务结果 | 重启后持久事实 | 判定 |
|---|---|---|---|
| 任务 INSERT 后、关联 INSERT 前退出 | 回滚 | 任务不存在、关联不存在 | 不产生「有任务无关联」；不执行 T，不发布 |
| 关联 INSERT 后、COMMIT 前退出 | 回滚 | 任务不存在、关联不存在 | 同上；重启同态 |
| COMMIT 后、`executeTask` 前退出 | 已提交 | 任务存在、关联存在 | 重启 startup/runTasks 看到同一对事实；按关联阻塞 |

`ensureTask` 复用 active T1 时 `task.round_id=H1`，关联写 `(E,H1)`；不写本次新开的 H3。无关旧重扫、其它画师和 origin=NULL 的既有隔离语义不变。

## 二、F8-02：完成闸消费同一关联事实

`roundSettledOf` 仍只有一个定义，三个条件为与关系：

1. 该画师在该相关轮的未定任务为零（`roundHasUnsettledTasksForArtist`）。
2. 该画师在该相关轮的 `candidate`／`gate_pending` 待发布残留为零（`countPendingWorksForArtist`）。
3. 该画师在该相关轮无未终态重扫（复用既有只读导出 `hasUnsettledRescanForArtistRound(artistId, roundId)`）。

落点与接线：

- `:97—99`：组合根把 `hasUnsettledRescanForArtistRound` 一并注入 `roundSettledOf`，不深引用 `crawl/gates` 内部。
- `:179—190`：三条条件并列；`closeIfIdle` 未改，仍只负责全轮关轮，不承担该画师完成输入。
- `:245`：具名重求值入口＝既有 SIM/RUN `runPending`／`resume`；跨域重扫终态入口 3（`:417`）把 `(roundId, artistId)` 交给该入口，组合根注入。无定时器、轮询、跨域 import 或第二触发器。
- `:552`：依赖表写明第三条件供给。

## 三、验收条目

### 3.1 F8-01（`:617`）

新增 `'683 ensureTask事务断点'`：真实 `queue.submit → ensureTask`；分别在三断点退出并重启 `startup.register`／普通 `runTasks`；取数 `[S,F,U]`（S 成功、F 抛错、U 未扫）；断言前两断点无任务/关联、第三断点两者同时存在；E 未 done 时 H/S 零 `candidate→gate_pending`、零发布；E done 后同一 `applySimilarity` 发布 S。

### 3.2 F8-02（`:618` 扩充）

在既有 `'684 任务先行零作品等待'` 的真实链内新增 `origin=C 零候选变体`：C 任务取数 `[]` done、E 为 `queued/running/failed_retryable` 且零候选 → `roundSettledOf(C,A)=false`（第三条件命中）→ 不 complete、不报完成、不回顶；重启同态；E 真正 done 后经入口 3 的 SIM/RUN 求值才允许一次完成。无关联 E 的真实零结果仍可完成；无关旧 E、异画师 E 不阻断。

## 四、措辞收敛（非阻断）

- O1 `:419`：改为「待发布集合包含 `candidate` 与 `gate_pending` 且其中存在成功回执」。
- O2 `:265`：`clusters` 改为必传、无缺省；`:662` §1 改为「分段归属」。
- F8-01/F8-02 相关段落不新增未登记状态持有者，不改 `closeIfIdle` 的任务计数语义。

## 五、改动面

- F8-01：`:419`、`:488`、`:509`、`:512`、`:558`、`:651`、`:617`。
- F8-02：`:97—99`、`:179—190`、`:245`、`:552`、`:618`。
- 措辞收敛：`:265`、`:419`、`:662`。
- 指纹：`:680` 末行重算。

除上述段落外，未改写 §2.1／§2.2／§5.2 既有契约本体；`bindRescanExecutionRound` 全方案 0 命中。

## 六、双口径指纹与形态

- 正文（末行及其前导 CRLF 均不计入）：**134366 B / 678 行 / SHA-256 `166f698dabd063b7bd715a942f2b71bf90bfe8bd15e08b889c5c63465b39f451`**；与方案 `M5_PLAN: PASS-READY` 三项一致。
- 整文件：**134484 B / 680 行 / SHA-256 `b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33`**；本报告末行记录同值。
- CRLF=680、孤立 LF=0、BEL／其它 C0=0、U+FFFD=0；`:617`／`:618` 均保持两列表格 3 个竖线。

REMEDIATION_R23: DONE bytes=134484 lines=680 sha256=b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33
