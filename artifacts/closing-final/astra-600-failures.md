# B04 · seq 221 · 646 张抓取失败通知核查

2026-12-14 北京时间，工作树基线 `2ce83e67113d436aa0cf860a6688ca18269931f6`。生产库只经 SQLite `file:.data/r275.db?mode=ro`、`PRAGMA query_only=ON`、读事务查询，包含实时 WAL。未读取凭据内容、改库、重启服务或清理通知。修复仅在工作树和隔离测试中生效。

## 通知与失败次数

17:07:21 数据库快照，17:07:23 前复核 `GET http://127.0.0.1:3001/api/notifications`。B04 共 646 张，644 queued、2 running，count 合计 1,010。全库 1,015 条 failure，另有 5 条 recovery，已完成任务涉及 5 条失败。最近三次为任务 65 的 D 超时（15:54:02、15:53:10）和任务 62 的 Y 超时（14:38:06）。

| 站点 | 错误 | 未恢复次数 | 按最近错误归属的卡数 |
|---|---|---:|---:|
| P | profile_all_failed:no_eligible_port | 773 | 470 |
| P | profile_all_failed:timeout | 7 | 6 |
| P | profile_all_failed:connection | 1 | 1 |
| Y | posts_failed:timeout | 113 | 84 |
| Y | posts_failed:read_failed | 3 | 3 |
| D | posts_failed:timeout | 89 | 80 |
| 来源缺失 | posts_failed:timeout | 19 | 2 |
| 来源缺失 | posts_failed:connection | 5 | 0 |
| 合计 | | 1,010 | 646 |

`src/server/notifications/cards.js:35` 和 `src/server/crawl/failure-target.js:9` 按画师与错误类型合并，保留最后一次恢复后的事件。单张卡可跨站。统计用 `crawl_task_event` 联 `crawl_task`，限定开放状态，排除同任务后续有 recovery 的事件，按 `artist_id, detail.type` 分组取 `ts DESC, task_id DESC, id DESC` 第一条分配卡片。24 条旧事件缺少 source，未推定站点。无口的 773 次涉及 562 个任务、555 位画师，占开放次数 76.5%。回队仍有卡，`src/server/crawl/scheduler.js:94` 在真实完成时才确认恢复。

## 实机网络证据

`Get-Process node` 与 `netstat -ano` 确认 PID 32476 自 16:42:16 监听 127.0.0.1:3001，17:07 连接 7911、7907、8377 均为 ESTABLISHED。CIM 命令行查询被系统拒绝。`GET /api/dashboard/ports` 显示 7911 与 7915 本次有成功请求，7916–7918 pending，八口 isolation 均为 unique。出口唯一不代表凭据或全部资格通过。

按 `src/server/platform/egress-ports.js:3` 映射，在 `port_observation.id <= 37308` 只统计 kind=request，按 outcome 计数。括号内为本进程启动时间起的记录（`ts >= 1797237736000`）。

| 站点 | ok | network_error | 429 | pending | 403 |
|---|---:|---:|---:|---:|---:|
| P | 6358 (1392) | 853 (2) | 35 (35) | 1 (0) | 0 |
| Y | 12759 (80) | 202 (1) | 0 | 3 (0) | 0 |
| D | 15791 (96) | 262 (2) | 0 | 2 (0) | 0 |

P 有 825 条 status 为空且 error 为 unknown error，不能改算超时。Y、D 分别有 195、261 条 network timeout。HTTP 200 后仍可能读正文失败。35 条 429 全在 7915 的 detail 请求，时间 16:47:55–16:48:09，晚于最后一次任务失败。当前进程至快照新增任务 failure 为 0。请求事件与任务事件粒度不同，不能相加或按时间强行配对。

10:38:54 的 exit-check 仅 7911 verified=1，其余七口均为 `network no_unique_candidate`。10:39–10:50 期间 P 业务请求 0 条，170 个任务报无口 276 次，同期 D 成功 322、Y 成功 359。10:51 八口出口检查成功。无口事件覆盖 10:39:37–13:56:13。`src/server/platform/port-pool.js:143` 和 `src/server/platform/request-chain.js:15` 表明无合资格、未冷却且账号匹配的出口时 tried 为空，槽满会排队。未保存每次分配的完整资格快照，无法将每次失败细分为登录、隔离或冷却。七口无独立候选能解释首段出口不足，不能证明 7911 具体哪项未过。

## 缺陷、修复与复验

`src/server/platform/works/record-fetcher.js:91` 已传递 listReached。原执行器把未发出请求的分配失败和真实网络失败同样写入 failure，再由 drain 重试一次。多站并发时靠前的 P 还会遮住 Y 的真实错误。通知聚合与真实事件数一致。

[选择] 对普通抓取任务只在 `no_eligible_port` 且 `listReached === false` 时保留来源事实并回队，同一轮跳过，下一次外部调度或定时核验取得合格口时重试。这样既能继续其他站点，又能避免空转。未采用直接隐藏通知或把所有失败改成无限等待。独立进页重扫仍按原有队列重试规则运行。既有卡片继续等真实恢复，不承诺清零时间。

- `src/server/crawl/engine.js:110`、`:128`、`:194` 处理无口、真实错误优先和让位条件。`src/server/crawl/task-drain.js:22`、`:60` 控制本轮跳过与再次调度。
- `src/server/platform/authorization.js:32`、`:93` 汇总资格核验结果。`src/server/wiring/startup-jobs.js:66` 仅在存在等待任务时唤醒。复用现有 10 分钟周期，不额外发探测流量。
- `node --test tests/integration/crawl/221-port-wait.test.mjs` 首次 0/2，两例实际均落 `[P,P]`，预期分别为空和 `[Y,Y]`。新增定时唤醒用例后红态 2/3，修复后 3/3。联合 137-pixiv-partial-observation、221-pixiv-http-observation、239-pixiv-refresh 共 18/18 通过。派单 seq 221 对应 HTTP 观测，未补造请求或变更历史口径。
- `node --test --test-concurrency=1 tests/integration/crawl/*.test.* tests/unit/crawl/*.test.* tests/integration/platform/*.test.* tests/unit/platform/*.test.* tests/unit/notifications/*.test.* tests/integration/notifications/*.test.*` 实测 660 tests / 659 pass / 0 fail / 1 skipped。
- 扩展到 identity 启动场景的并发运行共 716 项，712 通过、3 失败、1 跳过。`node --test --test-name-pattern='normal|busy|cross' tests/integration/identity/25-real-startup.test.mjs` 在本工作树和 `git archive HEAD` 隔离基线各自复跑均为 3 失败，30 秒时均剩 5 个待处理画师，转发数依次 1287、1287、1290。未修改该既有问题，不声明全仓通过。
- 改动前后需求包 PASS_PACKAGE_CHECKS_ONLY，`verify-batch-plan` 为 PASS V1–V7，`verify-schedule` 为 PASS SCHEDULE（55 项 / 1120 条 / 后发 19），`verify-batch-table B04` 为 PASS BATCH-TABLE B04，`verify-readers` 为 PASS ZERO-READER（2227 → 2228）。`git diff --check -- src tests` 无输出。`node tools/export-contract.mjs --out D:/tmp/astra-600-51600.json --seqs 221` 输出 modules=541 missing=0 state=33。

## 第 2–5 项自证

2. 模块化。资格层只报告资格结果，启动编排连接唤醒，执行器保留本实例的等待集合，调度器按集合跳过任务。未引入继承、模块级可变状态或跨域内部字段访问。按钩子代码扩展名扫描 `src,tests` 得 `CODE_COUNT=0`。不限扩展名时另有既存 101 张 PNG 和 2 份 JSON 超过 20 KB。
3. 单一实现。继续使用请求链的 outcome 和真实出口尝试事实、原有失败写者和恢复链。未在通知层过滤、覆写或迁移历史记录。
4. 可达性。真实空端口池、混合站点超时、定时资格恢复分别由三个新增用例覆盖。等待查询由启动编排调用，未新增备用传输或重复核验。
5. 修改空间。等待集合按任务 ID 索引，不另存失败计数、冷却时长或端口资格表。复用现有资格轮询及任务进度，未修改数据库结构、界面或通知契约。
