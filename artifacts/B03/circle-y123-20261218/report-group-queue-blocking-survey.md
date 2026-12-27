# Group 只读队列阻塞调研报告

## 任务目标

只读核对 `http://127.0.0.1:3001/api/dashboard/tasks` 与 `.data/r275.db` 中
`crawl_task`、`rescan_queue` 的真实分布，并对照
`src/server/crawl/{engine,scheduler,task-drain,queue,repository}.js`，
回答：

1. 为什么大量任务同时显示为 `running`，且长时间不更新；
2. 为什么 `tier:3` 的失败重试/卡死任务没有及时让位或受并发上限约束，
   导致后续 `queued` 任务（包括 `niliu_chahui` 的 `queueId:577`）长期无法推进。

## 实际范围

- 只读查询生产接口 `GET /api/dashboard/tasks`，未写入接口或数据库。
- 使用 Node.js 24 的 `node:sqlite` 以 `readOnly: true` 打开 `.data/r275.db`。
- 只读检查 `src/server/crawl/`、`src/server/wiring/`、`src/server/platform/` 相关源码。
- 未修改 `src/`、`tests/`、`.data/r275.db`，未启动、停止或重启生产服务。
- 未读取或写入凭据、真实私人数据；数据库查询均为聚合统计和任务状态字段。
- 本报告是只读事实调研，不是产品整改、验收或发布结论。

## 实际命令和退出码

以下命令均退出码 `0`；原始输出已在本报告内摘录，不另建覆盖性证据文件。

```text
git status --short --branch
git log -5 --oneline
git diff -- src/server/crawl artifacts/B03/circle-y123-20261218
git diff --cached -- src/server/crawl artifacts/B03/circle-y123-20261218

Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/dashboard/tasks'

@'
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('.data/r275.db', { readOnly: true });
// 只读 SELECT 聚合查询
'@ | node --input-type=module

Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 3001 -State Listen
Get-CimInstance Win32_Process -Filter "ProcessId=153368"
```

## 事实结果

### 1. 采样边界

- 主快照时间：`2026-12-22T13:52:50.858Z`（本地 `2026-12-22 21:52:50.858 +08:00`）。
- 生产监听进程：PID `153368`，启动时间为本地 `2026-12-22 21:01:02 +08:00`。
- 队列是活的：同一轮调研中 `rescan_queue` 的 `running/queued` 数量有数条级波动，
  因此下表是单次快照，不是固定终值。

### 2. 接口快照

`GET /api/dashboard/tasks` 返回：

| 字段 | 值 |
| --- | ---: |
| `tasks` | 3,102 |
| `allTasks` | 3,593 |
| `running` | 497 |
| `failed_retryable` | 1,434 |
| `queued` | 1,167 |
| `yielding` | 3 |
| `done` | 1 |

按状态和档位：

| 状态 | tier 1 | tier 2 | tier 3 |
| --- | ---: | ---: | ---: |
| `running` | 1 | 4 | 492 |
| `failed_retryable` | 1 | 0 | 1,433 |
| `queued` | 1 | 2 | 1,164 |
| `yielding` | 0 | 0 | 3 |
| `done` | 0 | 1 | 0 |

`running` 的更新时间年龄：

- 超过 10 分钟未更新：`471`
- 超过 40 分钟未更新：`432`

接口前排任务（`id` 顺序，与用户现象一致）：

| task id | 状态 | tier | failCount | 更新时间年龄 |
| ---: | --- | ---: | ---: | ---: |
| 24 | `running` | 3 | 16 | 51.1 分钟 |
| 29 | `failed_retryable` | 3 | 27 | 14.8 分钟 |
| 31 | `running` | 3 | 14 | 51.1 分钟 |
| 32 | `running` | 3 | 26 | 51.1 分钟 |
| 36 | `running` | 3 | 23 | 50.8 分钟 |
| 37 | `failed_retryable` | 3 | 33 | 48.0 分钟 |
| 40 | `failed_retryable` | 3 | 20 | 50.9 分钟 |
| 42 | `running` | 3 | 30 | 50.7 分钟 |
| 43 | `failed_retryable` | 3 | 29 | 50.9 分钟 |
| 44 | `failed_retryable` | 3 | 39 | 17.8 分钟 |

这些前排任务的 `round.kind` 均为 `incremental`（`round_id:1`），不是新创建的重扫任务；
它们带着历史 `fail_count` 被重新置为 `running` 或仍停在 `failed_retryable`。

### 3. 数据库快照

`crawl_task` 按状态和轮次类型：

| 状态 | `incremental` | `full-rescan` |
| --- | ---: | ---: |
| `running` | 95 | 402 |
| `failed_retryable` | 764 | 670 |
| `queued` | 951 | 216 |
| `yielding` | 3 | 0 |
| `done` | 491 | 1 |

`rescan_queue`：

| 状态 | 数量 | 超过 10 分钟 | 超过 40 分钟 |
| --- | ---: | ---: | ---: |
| `running` | 334 | 321 | 308 |
| `queued` | 580 | 580 | 580 |
| `done` | 1 | 1 | 1 |

`rescan_queue` 的 580 条 `queued` 全部被同一画师的活跃 `incremental` 任务阻塞：

```text
rescan_queue.status = queued 且
EXISTS(
  crawl_task.artist_id = rescan_queue.artist_id
  AND crawl_task.status IN ('queued','running','yielding')
  AND crawl_round.kind = 'incremental'
)
=> 580 / 580
```

`crawl_task` 中 `running` 的重扫来源拆分：

```text
full-rescan running = 402
其中 rescan_queue.status = running：334
其中 rescan_queue.status = queued：68
```

也就是说，除了 334 条 `rescan_queue.running` 对应的重扫任务外，另有 68 条
`full-rescan` 任务正在运行，但它们的 `rescan_queue` 行仍显示 `queued`。

`running` 任务的真实活动证据：

- 497 条 `running` 中，最后事件距快照超过 10 分钟：456 条。
- 最后事件距快照超过 40 分钟：383 条。
- 最后来源 `checkedAt` 距快照超过 10 分钟：452 条。
- 最后来源 `checkedAt` 距快照超过 40 分钟：168 条。
- 最后事件早于本次 `updated_at` 或不存在事件：167 条。

因此“40 分钟未更新”不只是前端时间字段没刷新；事件和来源进度也显示大量任务
在重新置为 `running` 后没有继续产生可观察进展。

### 4. `niliu_chahui` 事实

数据库只读查询得到：

| 对象 | 值 |
| --- | --- |
| `crawl_task id=786` | `done`，tier 2，round 1，failCount 1 |
| `crawl_task id=1211` | `queued`，tier 1，round 1，failCount 7 |
| `crawl_task id=1748` | `running`，tier 1，round 1，failCount 0 |
| `rescan_queue id=577` | `queued`，`created_at=updated_at=1797502054070` |

`rescan_queue id=577` 的创建和更新时间相同，距主快照约 5.15 天没有状态推进。
它当前被 `niliu_chahui` 的活跃 `incremental` 任务阻塞：

- `rescan_queue 577` 的认领条件要求该画师不存在活跃 `incremental` 任务
  （`repository.claimNextRescan`，`src/server/crawl/repository.js:359-373`）。
- `niliu_chahui` 仍有 `crawl_task id=1748` 处于 `running`，因此 577 不能被认领。
- `crawl_task id=1211` 是同一画师的另一个 tier 1 `queued` 任务；
  `task-drain` 的 `artists.has(row.artist_id)` 去重也会阻止它和 1748 并行启动
  （`src/server/crawl/task-drain.js:59-60`）。
- `crawl_task id=1748` 的最后事件是 `pair`，距主快照约 29.9 分钟；
  它不是从未启动，而是启动后已有一段时间没有新事件。

仅凭本次只读快照，不能确定 1748 当前具体等待在哪个 Promise、端口或外部请求上；
可以确认的是它仍在 `running`，并同时阻塞 577 和 1211 的后续推进。

## 源码事实链

### 5. 直接原因一：重扫泵没有并发上限

调用链：

1. `src/server/wiring/crawl-engine.js:63-65` 的 `pump()` 调用
   `engine.enqueueRescan()`，没有传 `artistId`。
2. `src/server/crawl/repository.js:359-373` 的 `claimNextRescan` 在 `artistId`
   为空时从全部 `queued` 行中按优先级取一条，并立即写为 `running`。
3. `src/server/crawl/engine.js:303-319` 的 `enqueueRescan` 用 `while` 循环不断
   `claimNextRescan`，每轮把 `runEntry` 推入 `jobs`，只 `await setImmediate`，
   没有并发上限、没有等待前一批完成后再认领下一批。
4. 每个 `runEntry` 经 `executeRescanEntry` 创建/取得任务后，直接把
   `crawl_task` 写成 `running` 并 `await executeTask`：
   `src/server/crawl/engine.js:321-350`。

结果是：重扫队列中的大量条目在真正开始取数前就被批量置为 `running`，
并与其余任务同时进入共享网络/端口链路。快照中 334 条 `rescan_queue.running`
和 402 条 `full-rescan crawl_task.running` 与此一致。

启动恢复会放大该行为：

- `src/server/crawl/queue.js:16-19` 的 `recover()` 把重启前所有
  `running`/`failed_retryable` 重扫条目写回 `queued`；
- `src/server/crawl/repository.js:41-42` 执行该恢复；
- `src/server/crawl/startup.js:43-46` 在启动登记时先 `scheduler.recover()`、
  `queue.recover()`，随后 `src/server/wiring/startup-jobs.js:106-107` 调用
  `crawlWiring.runTasks()`，而 `src/server/wiring/crawl-engine.js:83-86` 同时启动
  `engine.runTasks()` 和 `pump()`。

生产进程在 21:01 启动，主快照中大量 `running` 行的更新时间集中在启动后的
约 50 分钟窗口内；这与“重启恢复后重扫泵一次性拉起大量任务”的时间形态一致。

### 6. 直接原因二：重扫任务绕过了 task-drain 的容量和档位约束

`src/server/crawl/task-drain.js` 的容量控制只统计 `active` Map 中由
`task-drain` 自己启动的任务：

- `active` 定义在 `src/server/crawl/task-drain.js:21-23`；
- `canStart` 在 `src/server/crawl/task-drain.js:59-65` 计算站点 admitting 上限；
- 只有通过 `scheduler.claimNext` 的任务才会在
  `src/server/crawl/task-drain.js:96-100` 加入 `active`。

重扫泵在 `engine.enqueueRescan` 中直接启动 `runEntry`，不经过 `active` Map，
因此不占用该容量上限。其后果是：

- `queuedPerPort = 3` 的站点容量只约束普通 drain 路径，不约束重扫泵并发；
- `canStart` 中“不同档位不能在非 full-history 任务间并行”的条件
  （`src/server/crawl/task-drain.js:61-65`）对 `scope='full_history'` 明确关闭；
- 当前数据中所有相关任务都是 `full_history`，所以 tier 3 全历史任务可以持续占用
  站点 admitting 名额，而不会被 tier 1/2 的在跑任务挡住。

此外，重扫执行路径不调用 `scheduler.claimNext`，而是直接
`repository.updateTask(task.id, { status: 'running' })`
（`src/server/crawl/engine.js:345-350`）。因此它绕过
`scheduler.claimNext` 的 tier 1→2→3 顺序，也不受
`scheduler.atBoundary` 的让位判断约束。

### 7. 直接原因三：普通 drain 也会认领重扫任务

`src/server/crawl/repository.js:174-176` 的 `claimPage` 只按
`tier`、`id` 和 `status IN ('queued','yielding')` 取任务，没有排除
`full-rescan` 轮次：

```sql
SELECT id, artist_id, tier, scope, progress_json
FROM crawl_task
WHERE id > ? AND tier = ? AND status IN ('queued','yielding')
ORDER BY id LIMIT ?
```

`task-drain` 通过 `scheduler.claimNext` 调用该查询
（`src/server/crawl/task-drain.js:87-91`）。因此普通 drain 可以把
`full-rescan` 任务直接置为 `running`，即使它对应的 `rescan_queue` 行仍是
`queued`。

这与快照完全对应：

- `full-rescan running` 共 402；
- 其中 334 条的 `rescan_queue` 为 `running`；
- 其余 68 条的 `rescan_queue` 仍为 `queued`。

同一批重扫任务因此存在两条可执行入口：重扫泵的 `enqueueRescan/runEntry`
路径和普通 drain 的 `claimNext/claimPage` 路径。这会同时放大 `running`
数量、破坏重扫队列的 FIFO 语义，并使 `rescan_queue` 状态与 `crawl_task`
状态出现分叉。

### 8. 直接原因四：失败重试没有让位、退避或上限

`scheduler.failRetryable` 只做两件事：

- 写入失败事件；
- 把任务改为 `failed_retryable`，并把 `fail_count` 加一。

位置：`src/server/crawl/scheduler.js:144-160`。该写点没有设置
`updatedAt`，也没有检查 `fail_count` 上限、退避时间或失败类型。

普通 drain 的重试逻辑在 `src/server/crawl/task-drain.js:118-124`：

- 列出 `failed_retryable`，但明确带 `excludeRescans: true`；
- 对每个未在本次 `retried` Set 中的任务只写一次 `queued`；
- `retried` 定义在 `src/server/crawl/task-drain.js:29`；
- `run()` 只有在 `active.size` 归零时才退出（`src/server/crawl/task-drain.js:126-127`）。

在持续有任务处于 active 的情况下，`retried` Set 不会重置。某个普通任务在
本轮失败后，即使再次被认领并再次失败，也不会在同一轮 drain 中再次进入
重试列表。由于没有 `fail_count` 上限或退避，它会长期停留在
`failed_retryable`，并在下一次进程启动或 drain 重置时带着更高的
`fail_count` 再被拉起。

重扫失败任务还被 `excludeRescans: true` 排除在普通 drain 重试之外；
它们由 `runEntry` 自己最多立即重试一次，第二次失败后写回 `queued`
（`src/server/crawl/engine.js:321-329`）。旧的重扫任务行因此会保留为
`failed_retryable`，被任务接口继续统计，但不等于它们仍在占用当前执行槽。

本次接口快照中 `failed_retryable` 为 1,434，其中 `full-rescan` 670、
`incremental` 764；前排可见失败任务的 `failCount` 从 14 到 39，
`running` 任务中还存在 `failCount` 最高 42 的历史重试任务。

### 9. 直接原因五：running 没有租约、心跳或超时回收

- `scheduler.claimNext` 在认领时设置 `status='running'` 和
  `updatedAt=clock()`（`src/server/crawl/scheduler.js:90-93`）。
- `engine.persist` 只写 `progressJson`，不传 `updatedAt`
  （`src/server/crawl/engine.js:85-87`）。
- `repository.updateTask` 只有在调用方显式传 `updatedAt` 时才更新该列
  （`src/server/crawl/repository.js:208-219`）。

因此 `updated_at` 不是持续心跳，而主要是认领时刻；`running` 行长时间
不刷新时间并不一定单独证明卡死。但本次事件和 `checkedAt` 统计同时显示：
456 条 `running` 的最后事件已超过 10 分钟，383 条超过 40 分钟，452 条
最后来源进度超过 10 分钟，167 条在本次认领后没有新事件。这证明大量任务
确实没有继续产出进展。

代码中未见运行中任务的租约、心跳、超时回收或定期 stale reaper：

- `scheduler.recover` 只在启动时把 `running`/`yielding` 回队列
  （`src/server/crawl/scheduler.js:163-167`）；
- `repository.requeueInterrupted` 只做一次启动恢复
  （`src/server/crawl/repository.js:161-162`）；
- 任务等待共享网络/端口 Promise 时，`task-drain` 没有超时分支。

所以一旦某个执行 Promise 长时间不结束，任务会一直保持 `running` 到进程
重启或外部状态变更；在重扫泵已经拉起数百个任务的情况下，这会进一步扩大
长期 `running` 数量。

### 10. 直接原因六：档位没有传递到共享请求仲裁层

`scheduler` 的 tier 只影响 `claimNext` 和 `atBoundary` 的认领顺序；
一旦任务已经进入 `executeTask`，取数请求本身使用请求层 tier：

- P 目录取数构造 `{ tier: 'background' }`
  （`src/server/platform/works/record-fetcher.js:55-57`）；
- 端口仲裁按请求的 `task.tier` 排序
  （`src/server/platform/port-arbitration.js:1-12`）。

因此已经启动的 tier 1 `niliu_chahui` 任务和数百个 tier 3 `full-rescan`
任务，在共享请求队列中都属于 `background` 等级，不会因为 crawl task 的
`tier=1` 自动排在 tier 3 前面。`atBoundary` 也只能在作品边界让位，不能
抢占已经进入等待/执行的请求。

### 11. `niliu_chahui` 被阻塞的完整事实链

```text
rescan_queue id=577 (queued)
  -> claimNextRescan 要求同画师不存在活跃 incremental 任务
  -> niliu_chahui 的 crawl_task id=1748 处于 running (tier 1, round 1)
  -> 577 无法认领

crawl_task id=1211 (queued, tier 1, round 1)
  -> task-drain canStart 检查 artists.has(row.artist_id)
  -> 同画师 id=1748 已在 active/running
  -> 1211 无法启动

crawl_task id=1748 (running)
  -> 在共享请求层与数百个 full-rescan background 请求竞争
  -> 最后 pair 事件距快照约 29.9 分钟，未再推进
  -> 只有 1748 结清后，1211 和 577 才有机会继续
```

因此 `niliu_chahui` 不是单纯排在普通 `queued` 列表末尾，而是被“同画师
已有 running 任务”与“共享请求层被重扫洪峰占满”两层条件同时卡住。

## 变更文件

- 新增：`artifacts/B03/circle-y123-20261218/report-group-queue-blocking-survey.md`
- 未修改 `src/`、`tests/`、`.data/r275.db`。
- 未启动、停止或重启生产服务。

## 测试和负例

- 本轮为只读事实调研，没有代码变更，因此未新增或执行产品测试。
- 已执行只读接口查询、只读 SQLite 聚合查询、源码路径/行号核对和进程启动时间核对。
- 负例边界：未通过运行时堆栈确认 `niliu_chahui` 的 `id=1748` 当前具体等待的
  Promise/端口；未执行重启验证；未修改或验证任何修复方案。

## 未解决、缺测和 WARNING

- **未整改**：本报告只定位事实原因，没有修改代码或数据。
- **WARNING（运行时归因边界）**：只能确认 `id=1748` 长时间无新事件并被共享队列
  竞争包围，不能仅凭数据库快照断言它卡在具体某一次 HTTP 请求或某个 Promise。
- **WARNING（动态数据）**：生产队列在采样期间持续变化；报告中的数字是
  `2026-12-22T13:52:50.858Z` 的主快照，不能替代后续实时复核。
- **未验收**：没有启动、停止、重启或发布操作，也没有验证修复后的吞吐、公平性
  或 `niliu_chahui` 恢复情况。

## 下一步

1. 主控/Astra 如需整改，应另行授权；整改前先保留本报告作为只读事实基线。
2. 重点复核点（仅列核查方向，不在本轮实施）：
   - 重扫泵是否应受统一任务并发上限约束；
   - 重扫任务是否应只走一条认领路径，避免与普通 drain 重复认领；
   - tier/画师优先级是否能传递到共享请求仲裁；
   - 失败任务是否需要退避、重试上限和可观察状态；
   - `running` 是否需要租约/超时回收，以及 `updated_at` 是否应代表真实进展。

