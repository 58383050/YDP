# B08 M1 二审 r2 整改报告（F01、F02 ＋ CSV 同步）

执行席：CLI Claude Code Sonnet 5.5 High（续会话 `0f7a19e8-3549-4f62-a48c-bd77ef062faa`）。依据 `artifacts/B08/review/B08-m1-build-second-r2.md` §2。

**本轮未运行任何命令**（按派单不调用 Bash／PowerShell）：用例无红态记录、无绿态结果；体积、校验器、快照、指纹未复核。

## 1 根因与改法

### F01 取源阶段断网的等待项没有 C04

根因：解析器把所有临时失败合成一个 `{deferred:true}`，原因在受理时就丢了；聚合器又只读 `failed` 行。

| 环节 | 改动 |
|---|---|
| `download/card-resolver.js` | 连接失败与超时回 `{deferred:true, offline:true}`；其他临时失败、空响应、缺登录仍为 `{deferred:true}` |
| `download/service.js` | `offline` 随 `deferred.hold` 传下 |
| `download/repository.js` | 以 `@state-holder` 登记的本实例集合记断网等待项；`holdDeferred` 置位或清除、`dropDeferred` 清除、`listDeferred` 带出 |
| `download/panel.js` | 断网等待行带 `error: 'download_connection'`（与取件阶段同一错误码；界面只在 `failed` 行显示错误，故无界面变化） |
| `notifications/cards.js` | C04 取 `failed` 与 `waiting` 两态，仍经同一网络错误判定 |

`deferred-request.js` 未改。未新增迁移，故 `773`／`789` 降级夹具与备份／恢复契约不受影响。

`[选择]` 等待原因不落库：它是本次运行对来源的观测。重启后 `resume()` 排下续跑（约 3 秒），首次重试重新观测后 C04 重建；在此之前该等待项不出卡。取件任务在重启时同样先回 `pending`、再次失败后才出卡。替代方案：给 `download_deferred` 加列（034），重启即显示上次原因，但网络已恢复时会短暂显示过时结论，且需改 `773`／`789` 夹具（本轮未授权）。

`[选择]` 只认 `connection`、`timeout`；适配器的 `read_failed` 同时表示正文解析失败，不作为断网依据。

回归：`tests/integration/notifications/1051-offline-source-wait.test.js`（真实下载请求路由＋真实适配器＋关闭的回环端口；含恢复建单撤卡、重启重建、429／503、断网转限流、缺登录反例）；unit `1051` 增断网等待行用例；`ENOSPC` 反例仍在 `1051-download-waiting-provider`。

### F02 开放故障链在自动重试回队后丢卡

根因：以瞬时调度状态 `failed_retryable` 作为链是否开放的依据。

改法：`wiring/notification-domain.js` 读全部未终结任务（`queued`／`running`／`yielding`／`failed_retryable`）；`cards.js` 的开放链改为「最后一次 `recovery` 事件之后的失败」。次数、时间来自失败事件，`state` 为任务当下状态。`done` 与 `failed_terminal` 不读。

回归：integration `1048`「N04_OPEN_CRAWL_CHAIN」（生产 `createEngine().runTasks()` 连续失败回队，断言键、次数、时间、状态；写入 `recovery` 后撤卡）。

## 2 账目

- `m1/rows-b08-m1.csv` 的 1048 行已同步为「待依赖／B08 M2（F13 侧栏宿主展示）」。
- `fill.json`、`rule-table.md`、CSV 的行号锚点同步更新；1051 的计划与证据改写。计数：6 已实现／5 待依赖／13 待填。
- `card-resolver.js` 行数增加，`artifacts/B06/fill.json` 中指向该文件行号的锚点（如 seq 71 的 `:82`）随之偏移；他批账目本轮未改。
- `m1/baseline-delta.json` 未更新（二审 WARNING），需主控重生。

## 3 主控须实跑

全量测试（重点：`tests/unit/download/*`、`tests/integration/download/*`、`tests/unit/notifications/*`、`tests/integration/notifications/*`、773、789）、二审 §3 两条探针、四条校验器、归属快照（状态持有者预期由 15 变 16）、体积与指纹。

## 4 最高要求第 2—5 项

- **第 2 项**：`notifications/*` 仍只经装配层取公开读面；下载域内沿既有调用链传一个布尔事实；零 `extends`；新增状态为工厂实例内集合，已写 `@state-holder` 登记，读写仅本仓储三个方法。改动文件体积未实测。
- **第 3 项**：断网判定在取源阶段只在解析器一处、在取件错误码只在 `cards.js` 一处，两者对象不同；C04 与 B04 仍只在聚合器出卡；无覆写或旁路。
- **第 4 项**：`offline` 有完整生产写读链（解析器→服务→仓储→面板→聚合器）；无新增导出；无仅测试读取的公开面。零读者须由校验器复核。
- **第 5 项**：等待原因只存一处（仓储实例集合），不与持久行重复表示。

B08_M1_REMEDIATION_R2: CODE_WRITTEN 2/2 · NOT_RUN
