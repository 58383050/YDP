# B03 Step 2.5 红态性能测试报告

- 批次：B03
- 阶段：Step 2.5，先建红态测试
- 基线事实：`report-group-perf-step2-facts.md`
- 聚合事实：`perf-step2-facts/summary/aggregate.json`
- 测试文件：`tests/integration/b03/perf-step25-red.test.js`
- 当前结论：测试可运行，针对当前 Step 2 样本为红态。未修改 `src/`，未提交或推送，未重启生产服务，未修改 `.data/r275.db`。

## 本轮改动

新增一个独立 Node 测试文件，8 个测试项分别覆盖启动、后台满载让行、缓存画师切换、事件循环与 HTTP、队列优先级、CPU/内存/worker churn、similarity 前台让行和负例。文件大小为 5,532 bytes，低于 20 KB。测试只读取本轮聚合 JSON，不引入产品代码旁路，也不写数据。

## 阈值与实测样本依据

阈值是 Step 2.5 的目标预算。报告中的 p95、p99 和最大值均以实测样本分布为依据，阈值设置在用户交互可接受的预算边界，故当前基线保持红态。

| 约束 | Step 2 实测 | Step 2.5 预算 | 测试断言 |
| --- | ---: | ---: | --- |
| 快捷方式到首个 health | p95 7,639.002 ms | <= 3,000 ms | P25-01 |
| 浏览器首卡 | p95 7,081.685 ms | <= 4,000 ms | P25-01 |
| 满载切换可交互 | S3 p95 30,114.043 ms | <= 5,000 ms | P25-02 |
| 满载首封面 | S3 p95 31,387.597 ms | <= 2,500 ms | P25-02 |
| 高缓存画师切换 | S2 p95 106,523.197 ms | <= 5,000 ms | P25-03 |
| 高缓存 10 张封面 | S2 p95 4,328.124 ms | <= 2,500 ms | P25-03 |
| 冷启动事件循环 | p95 16.118 ms，p99 18.606 ms，最大 4,833.416 ms | p95 <= 25，p99 <= 100，最大 <= 250 ms | P25-04 |
| 稳态事件循环 | p95 26.941 ms，p99 314.624 ms，最大 9,790.487 ms | p95 <= 25，p99 <= 100，最大 <= 250 ms | P25-04 |
| S8 HTTP waterfall | static-background p95 2,828.014 ms | 每种状态 p95 <= 2,000 ms | P25-04 |
| 当前详情队列 | 100 次中 `current=true` 为 29 次，`waiting_current` 为 19 次 | 100/100 current，当前队列 p95 <= 1,000 ms | P25-05 |
| 快速详情请求 | p95 25,530.475 ms | <= 2,000 ms | P25-05 |
| Node CPU | 5 轮进程 CPU p95 196.070%–203.466% | p95 <= 150%，最大 <= 180% | P25-06 |
| Node working set | 第 5 轮最大 1,308,844,032 bytes | <= 1 GiB | P25-06 |
| Python worker spawn | 每轮 87 次，205 请求 | 每轮 <= 20 次 | P25-06 |
| similarity 512 图 | total p95 27,389.240 ms | <= 20,000 ms | P25-07 |
| similarity 前台 health | 32 图 p95 576.776 ms，512 图 p95 417.192 ms | <= 200 ms | P25-07 |
| 跨 round waterfall 重放 | p95 88.0392 ms | <= 50 ms | P25-07 |

## 负例设计

- P25-02、P25-03 直接拒绝切换失败、封面失败和详情失败。S3 首封面缺测 1 次，S2 高缓存封面失败 10 次、详情失败 50 次，因此这些断言会阻止误报绿态。
- P25-04 拒绝事件循环超过 100/250 ms 的长尾和 S8 health 超时样本。
- P25-05 要求旧详情保持 `waiting_background`，并拒绝当前请求被后台请求挤占。当前样本只有 29/100 请求保持 current，故为红态。
- P25-06 将 Python worker churn 和 idle worker 残留作为 CPU 热点约束。S7 每轮 87 次 spawn，idle capacity 后仍有 22–24 个进程。
- P25-07 将重复跨 round 扫描的可观测代理和 similarity 并发期间的前台 health 延迟纳入负例。
- P25-08 保留 schedule null、cover failure、cached page null 和 rapid detail failure 的显式拒绝。S5 cached cover failures 为 1,992，uncached cover failures 为 3,864，S1 60 秒后 schedule failure 为 1，均应继续保持红态。

## 实测验证

已运行：

```text
node --test --test-concurrency=1 tests/integration/b03/perf-step25-red.test.js
```

结果为 8 tests、0 pass、8 fail。失败均来自上述预算或负例断言，文件本身可加载和执行。

本轮只执行 L0。L0 仅做 diff 空白、暂存区 diff 空白和 20 KB 机械检查，不把红态测试改成通过。未执行 L1/L2/L3、完整 Node 回归或浏览器实机测试。

## 限制与剩余事项

- Step 2 未取得 WPR/ETW CPU 栈，`aggregate.json` 的 `wpr.outcome` 为 `wpr-start-failed`。P25-07 保留 CPU 证据存在性负例，不能把线程热点归因到具体 V8、libuv、sharp 或 Python 线程。
- Step 2 没有直接的重复解码计数器或扫描调用计数器。P25-07 使用 all-round waterfall replay 和 similarity 并发前台 health 作为可观测代理，并在测试失败信息中保留“重复扫描代理”的含义。产品整改阶段需要补充直接计数或事件证据。
- S2 使用 hash route 进行切换，事实报告明确说明它不是点击画师面板行的交互路径。该测试因此只固化已采集路径的红态预算，不能替代后续面板点击实机样本。
- 当前状态为进行中、未验收、未发布。下一步应由产品整改阶段使这些断言逐项转绿，再用隔离数据目录、独立端口和新的实测证据复测。
