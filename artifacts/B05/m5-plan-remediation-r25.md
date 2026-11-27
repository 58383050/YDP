# B05 M5 方案 · 整改 r25（过滤域、重扫执行权威）

- 改前对象（r24）：**136320 B / 681 行 / SHA-256 `7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d`**。
- 改后对象：整文件 **137837 B / 681 行 / SHA-256 `f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b`**；正文 **137719 B / 679 行 / `9133e39c605161d940f4508b53b3273ed9e2b7ee685feb7fc07bad498b81216e`**。

## 一、B24-01：过滤域写死为 crawlRoundId

- `artifacts/B05/m5-plan.md:203`：`runPending({ artistId, crawlRoundId }?) -> void`。
- `:204`：`crawlRoundId` 是 crawl 相关轮标识（同 `roundSettledOf` 的 `{artistId, crawlRoundId}`）；过滤谓词为：
  `similarity_round.related_round_id == crawlRoundId AND status = 'running'`。
  - `crawlRoundId=null` 或找不到该 related 轮下 `running` 相似轮 → 直接返回，不建轮、不写账。
  - 禁止因 crawl 轮 `closed` 早退；`closed + E done` 正是入口 3 需要完成的场景。
  - 不传参保持全量；同一 `(artistId, crawlRoundId)` 重复调用只允许一次 `completeRound`，沿用既有 `completed_seq`／`getLatestCompletedRound`，不新增去重表。
- `:416`：入口 3 调用 `onRescanSettled({ artistId: entry.artist_id, crawlRoundId: entry.origin_round_id })`；内部调用 `runPending({ artistId, crawlRoundId })`。
- `:245`：入口 3 指针为 `:416`；`resume()` 仍是无参、全量重启入口，不与过滤求值混用。
- `:522`：main 组合根装配 `onRescanSettled = ({artistId, crawlRoundId}) => runner.runPending({artistId, crawlRoundId})` 并注入 engine。
- 全文 `runPending({...,roundId})`／`onRescanSettled({...,roundId})` 旧参数写法 0 命中；`crawlRoundId` 在 `:203`、`:204`、`:245`、`:416`、`:522`、`:618`、`:619` 均为同一域。

## 二、B24-02：普通入口的结构守卫

`artifacts/B05/m5-plan.md:510` 的 `claimNext` 守卫：

```sql
EXISTS (
  SELECT 1 FROM rescan_execution_round x
  JOIN rescan_queue q ON q.id = x.rescan_id
  WHERE x.round_id = T.round_id AND q.status <> 'done'
)
```

- 命中即跳过该 queued T，交给 `executeRescanEntry` 唯一执行；`claimNext` 返回下一个可执行任务或 null，不空转轮询。
- 与 `queue.recover` 的关系：recover 只把 E 的 `running/failed_retryable` 回 `queued`，不删除执行关联；守卫仍命中。
- GM-326：仅同 `round_id` 且执行关联对应队列项未 done 时跳过；无关旧 E、异画师 E、无关联普通任务不受影响。
- 顺序无关：`runTasks` 先跑时跳过 T1；`enqueueRescan` 之后认领 E，复用 T1，只执行一次。两条先后都成立。

### 2.1 断点表行 3 改前→改后

改前：`COMMIT 后任务/关联同时存在→重启复用 T1 与已有关联，不重复执行 E、不重复写关联`；缺 `queue.recover`、普通 `runTasks` 守卫与 `enqueueRescan` 再执行顺序。

改后（`:419`）：`COMMIT` 后任务/关联同时存在 → `startup.register` 复用 T1 → `queue.recover` 将 E 回 queued → 普通 `runTasks` 的 `claimNext` 跳过 T1（守卫命中）→ `enqueueRescan` 认领 E 复用 T1 执行一次 → E done → `onRescanSettled`。断言 T1 只执行一次、E 只 done 一次、`rescan_execution_round` 不新增 `(E,H2)`、H1 在 E done 后才释放。断点 1/2 仍保持旧事务回滚后同事务重建任务/关联。

## 三、验收条目

- `artifacts/B05/m5-plan.md:619`（原 `:618`，§4 scheduler 行导致 +1）：`'684 任务先行零作品等待'` 的 origin=C 零候选变体，补 E 重启同态：E 三态中 running/failed_retryable 回 queued、done 不回置；`rescan_queue.status`／`origin_round_id` 同态；`roundSettledOf(C,A)=false`、不 complete／不报完成／不回顶；重启后 `runTasks` 跳过关联 T，`enqueueRescan` 执行至 done，再经 `onRescanSettled({artistId,crawlRoundId:C})` → `runPending({artistId,crawlRoundId:C})` 唯一完成；S(C) 必须由 `related_round_id=C` 查得而非按 similarity id；`crawlRoundId=null`／无 running 轮时零副作用。
- `:618`（原 `:617`）：三断点验收的 restart 步已改为 `startup.register → queue.recover → runTasks（跳过 T1）→ enqueueRescan（E done）→ onRescanSettled`，并保留 `[S,F,U]` 的 S 成功、F 抛错、U 未扫断言。

## 四、观察项与改动面

- O24-01：已改 `:522` main 职责行，装配 `onRescanSettled` 并注入 engine。
- O24-03：本报告行号均取改后实测：`:203`、`:204`、`:245`、`:416`、`:419`、`:510`、`:522`、`:618`、`:619`、`:663`。

## 五、自核与指纹

- `bindRescanExecutionRound` = **0**；`BEGIN IMMEDIATE` = **0**。
- `claimNext` 守卫、`runPending({artistId,crawlRoundId})`、`onRescanSettled` 均在方案中可定位；无关旧 E／异画师 E 隔离语义保留。
- U+FFFD=0；孤立 LF=0；BEL／其它 C0=0；CRLF=681；`:618`／`:619` 两列数据行各 3 个表格竖线。
- 正文（末行及前导 CRLF 均不计入）：**137719 B / 679 行 / SHA-256 `9133e39c605161d940f4508b53b3273ed9e2b7ee685feb7fc07bad498b81216e`**；与方案末行一致。
- 整文件：**137837 B / 681 行 / SHA-256 `f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b`**；本报告末行记录同值。

REMEDIATION_R25: DONE bytes=137837 lines=681 sha256=f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b
