# B05 M5 方案 · 整改 r24（过滤求值、E 重启、断点表）

- 改前对象（r23）：**134484 B / 680 行 / SHA-256 `b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33`**。
- 改后对象：整文件 **136320 B / 681 行 / SHA-256 `7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d`**；正文 **136202 B / 679 行 / `85ad9fd3d19ae73cd940a2434d0243bf2ee243e53000c5e5732b99a50e0d897e`**。
- 行数增加 1：仅 §4 新增 `src/server/crawl/scheduler.js` 归属行。

## 一、B23-01：可达的定向求值面

- `artifacts/B05/m5-plan.md:203`：`runPending({ artistId, roundId }?) -> void`。
- `:204`：传参时只处理该 `(artistId, roundId)` 的既有 `planPairs→executor.ensure→簇物化→roundSettledOf→扩员→completeRound` 链；`roundId=null`／轮已关闭或不存在直接返回、不写；不传参保持全量；同一对重复调用只允许一次 `completeRound`，沿用既有 `completed_seq`／去重，不新增去重表。
- `:416`：入口 3 队列项 done 后调用组合根注入的 `onRescanSettled({ artistId: entry.artist_id, roundId: entry.origin_round_id })`；其内部调用 `runner.runPending({ artistId, roundId })`，engine／gates 不 import SIM/RUN。
- `:245`：指针改为入口 3 `:416`；明确 `runPending({artistId,roundId})` 是过滤求值，`resume()` 仍是无参、全量重启入口。
- `:509`／`:510`：engine 注入说明与 scheduler pass-through 归属。

## 二、B23-02：origin=C 零候选变体的重启同态

`artifacts/B05/m5-plan.md:619`（原 `:618`，因新增 scheduler 行顺延）在 `'684 任务先行零作品等待'` 内补：

1. E 为 `queued`／`running`／`failed_retryable` → 执行 `startup.register()`＋`queue.recover()`；
2. `running`／`failed_retryable` 回 `queued`，`done` 不回置；`rescan_queue.status` 与 `origin_round_id` 重启后同态；
3. `roundSettledOf(C,A)=false` → 不 complete、不报完成、不回顶；
4. E 重启后真正 done → 经入口 3 的 `onRescanSettled` → `runPending({artistId,roundId})` 唯一一次完成；
5. 保留无关联 E 可完成、无关旧 E 与异画师 E 不阻断。

## 三、B23-03：崩溃窗口断点表

改前表只写「回滚→任务/关联不存在；不执行 T」和「COMMIT→两者存在」，没有 E 的 `queue.recover` 与重启后重新执行。

改后 `artifacts/B05/m5-plan.md:419` 每行补 E 生命期：

| 断点 | 崩溃瞬间 E | 重启 `queue.recover` 后 E | 重启 `runTasks`／`enqueueRescan` 后任务/关联 |
|---|---|---|---|
| 任务 INSERT 后、关联 INSERT 前 | `running` | `queued`（done 不回置） | 旧事务回滚，随后重新认领 E、新建任务并在同一事务重建关联 |
| 关联 INSERT 后、COMMIT 前 | `running` | `queued`（done 不回置） | 同上：旧事务回滚，重建任务与关联 |
| COMMIT 后、`executeTask` 前 | `running` | `queued`（done 不回置） | 已提交任务/关联被复用，不重复执行 E、不重复写关联（`INSERT OR IGNORE`） |

不变式统一为「任一时刻都不存在『有任务、无关联』」；不再用「一律不执行 T」概括。

## 四、观察项

- O23-01：`:618`（原 `:617`）的 F8-01 验收补可重复台架：子进程＋可注入 db 代理／测试 hook，在 task INSERT 后、association INSERT 后、COMMIT 后各退出一次；或用 SQLite trigger 模拟回滚；生产代码不留测试专用分支。
- O23-02：`:510` 新增 `scheduler.js` 职责行；`ensureTask` 纯 pass-through，旧 find/create 体删除。`:419` 事务实现改为 `withTransaction／repository.transaction`（`db.js:21`；深度 0 统一事务边界、嵌套 SAVEPOINT），无裸写 `BEGIN IMMEDIATE`。
- O23-03：`:419` 改为「待发布集合＝`candidate ∪ gate_pending`，且其中存在成功回执」。
- 既有 `:265` clusters 必传与 `:662`「§1 分段归属」保持。

## 五、改动面与自核

- F8-01／B23-01：`:203`、`:204`、`:245`、`:416`、`:419`、`:509`、`:510`、`:512`、`:558`、`:651`、`:618`。
- B23-02：`:619`。
- B23-03／观察：`:419`、`:618`（原 `:617`）、`:265`、`:662`；§4 新增 `:510`。
- 全文件 `bindRescanExecutionRound` = **0**；`BEGIN IMMEDIATE` = **0**；F8-01 台架机制、`runPending` 定向签名、`onRescanSettled` 调用均在方案内可定位。
- U+FFFD=0；孤立 LF=0；BEL／其它 C0=0；CRLF=681；`:618`／`:619` 两列数据行均为 3 个表格竖线。

## 六、双口径指纹

- 正文（末行及前导 CRLF 均不计入）：**136202 B / 679 行 / SHA-256 `85ad9fd3d19ae73cd940a2434d0243bf2ee243e53000c5e5732b99a50e0d897e`**；与方案末行一致。
- 整文件：**136320 B / 681 行 / SHA-256 `7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d`**；本报告末行记录同值。

REMEDIATION_R24: DONE bytes=136320 lines=681 sha256=7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d
