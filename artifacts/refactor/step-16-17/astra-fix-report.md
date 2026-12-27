# Step 16–17 独立 L2 失败整改

2026-12-26 · Astra Medium · 基线 `5a95e28` 上已有 Step 16–17 工作树 · Node v24.21.0 · SQLite 3.53.4

**定向串行 55/55、L0 PASS。** [Group 原 L2 FAIL](group-l2-report.md) 保留，待 Group 在新候选上复跑。未执行 L1、全量 L2 或 L3，未验收、未发布、未提交。

## 根因与修复

1. **跨站推进与重扫（615、619、626、628、631、637）**。原微批队列在每次 drain 开头等待 setImmediate。一次取数串行等待事实、事件、游标和完成回执，即使没有竞争也要跨多轮才能放行下一 UID、登记端口等待或写回 done。现在 `src/server/db.js` 通过微任务收集同轮提交。每个连接的连续写入共享 64 项或约 4 ms 的预算，即使 FIFO 在相邻回执间清空也继续计数，耗尽后让出事件循环。保留 FIFO、单项回滚、外层提交后兑现、忙锁异步退避和维护独占。单次同步操作仍不可抢占。
2. **插队与接续（SUP-05/D019-3、621、1033）**。释放目录后，首条作品保存游标时还没有登记优先级边界。其他档可提前领取，导致高档从排队集合消失或低档抢在接续之前。`src/server/crawl/engine.js` 统一保护首条及后续作品的边界保存，作品之间提交后主动让出一轮，finally 释放登记。封面 I/O 期间不占用该边界。两项用例核对了重新取数顺序、非零游标和配对顺序。
3. **桌面检查失败（640、773/774、780）**。独立 WAL 库插入违反 CHECK 的 -1，固定快照后在另一连接改为 1。两种检查连接都看到 -1，但当前 SQLite 的只读句柄返回 ok，普通连接启用 query_only 后报告 CHECK 失败。误判使桌面没有切入恢复模式，测试等待失败通知直至超时。`src/server/db-bootstrap.js` 的检查线程改用独立普通连接，启用 query_only 后在原 withReadSnapshot 内固定版本并检查。前台查询继续用只读句柄。两项失败路径分别用时 2.96 s、3.30 s，验证原端口返回 db_corrupt、业务路由下线及暂缓下载未落盘。

## 实测与证据

使用临时数据目录、内存或独立文件库及动态端口 0。没有修改测试、超时、构建物、生产库或生产服务。

| 串行文件 | 通过 |
| --- | ---: |
| tests/integration/crawl/independent-sites.test.mjs | 11/11 |
| tests/unit/crawl/615-independent-queues.test.mjs | 8/8 |
| tests/unit/crawl/631-rescan-queues.test.mjs | 1/1 |
| tests/unit/crawl/engine.test.js | 10/10 |
| tests/integration/library/640-fast-start.test.mjs | 9/9 |
| tests/integration/library/phase6-checking-period-execution.test.mjs | 3/3 |
| tests/integration/db/step16-17.test.mjs | 11/11 |
| tests/unit/crawl/615-priority-capacity.test.mjs | 2/2 |

- [最终串行日志](astra-fix/targeted.log) 使用 `node --test --test-concurrency=1` 传入表中八个文件，退出 0，失败、取消和跳过均为 0。原六文件共 42/42。
- [独立 SQLite 对照与让位采样](astra-fix/probes.log) 同时验证两连接均拒绝 DML。连续逐项等待 130 次写回时，另一连接在第 45 项后获得前台读取机会，最终 130 项全部提交。单次采样不代表尾延迟上界。
- [L0](astra-fix/l0/validation.json) 按 [原清单](scope.txt) 首列逐项传入 `node tools/validate.mjs l0 --path … --evidence artifacts/refactor/step-16-17/astra-fix/l0`。工作树与暂存区 diff 检查、代码大小、verify-readers 和 scan-no-detail-shell 均通过。工具检查 20 项，[含 SQL 的 21 项](astra-fix/sizes.txt) 最大 19881 字节。

全核并发计时 WARNING 及原报告其余失败待 Group 复核。本轮没有发布候选结论。
