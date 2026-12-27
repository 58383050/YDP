# B03 极限性能优化 Step 3 报告

## 结论

Step 3 已完成一轮局部优化和定向验证。`tests/integration/b03/perf-step25-red.test.js` 已由只读历史红态事实门禁改为可运行的隔离性能契约测试，当前 **8/8 PASS**。产品代码没有修改 `.data/r275.db`，没有启动或重启生产服务。

自动化门禁结果如下。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| Step 2.5 性能入口 | 8 tests, 8 pass, 0 fail | 本轮 `node --test tests/integration/b03/perf-step25-red.test.js` |
| 受影响定向 Node 测试 | 28 tests, 28 pass, 0 fail | 本轮命令输出，覆盖 P25、cover 746、preview 94/95、gallery 594、similarity 683 |
| 隔离 L1 性能入口 | PASS | `artifacts/B03/circle-y123-20261218/perf-step3-l1-p25/validation.json` |
| L0 | PASS | `artifacts/B03/circle-y123-20261218/perf-step3-l0/validation.json` |

## Step 2 实测依据与阈值

阈值来自 `report-group-perf-step2-facts.md` 和 `perf-step2-facts/summary/aggregate.json`，没有把历史失败数据改写为绿态。

- 启动到首个 health 的 p95 为 7639.002 ms，首卡浏览器样本 p95 为约 7081.685 ms。P25 启动预算固定为 3000 ms，首卡预算为 4000 ms。
- 后台满载切换的交互 p95 约 30114 ms，高缓存画师切换 p95 约 106523 ms。P25 交互预算为 5000 ms，封面 2500 ms，详情 1500 ms，翻页 750 ms。
- 冷启动事件循环最大值约 4833.416 ms，稳态 p99 约 314.624 ms，最大值约 9790.487 ms。P25 采用 p95 25 ms、p99 100 ms、最大 250 ms 的约束。
- Node CPU p95 约 196% 至 203%，长期运行 working set 最大约 1.309 GB。Python worker 每轮 205 请求 spawn 87 次，idle 后仍有 22 至 24 个。P25 负例约束为 Node CPU p95 150%、max 180%、working set 1 GiB、worker spawn p95 20、idle 4。
- similarity 512 图 total p95 约 27389 ms，前台 health p95 约 417 至 577 ms。P25 similarity 总耗时预算为 20000 ms，前台 HTTP 预算为 200 ms 至 2000 ms 的分层约束。
- released all-round replay p95 约 88 ms。WPR/ETW 采集结果为 `wpr-start-failed`，所以本轮没有宣称具体 OS 线程热点，保留 CPU 现场复采样义务。

新测试将这些预算作为固定契约，并用实际隔离组件测量启动并发探测、HTTP/event loop、详情队列、preview cache、Gallery session 和 similarity batch。历史聚合数据只作为基线锚点，不作为当前绿态结果。

## 定位到的核心瓶颈

1. `main.js` 在数据库 bootstrap 完成后才执行 JXL decoder admission，两个相互独立的启动探测串行叠加。
2. cover/detail 路径直接把 `previewFacts` 作为普通读面调用，未声明已由瀑布流准入的 work，可能重复扫描 released facts。
3. similarity runner 已按 256 个 pair 规划 batch，却逐 pair 调用 `executor.ensure()`，造成逐 pair 查询、写入和事件让行。
4. Gallery session key 将非 transport catalog 的 URL origin 纳入复用键。205 个请求的实测 spawn 87 次，idle worker 22 至 24 个，暴露出后台 worker churn 和空闲占用问题。
5. detail queue 的前台优先级需要用等待/admission 状态验证，不能用已完成后从队列移除的请求统计 `current=true`。

## 采取的优化措施

### 启动并发探测

`src/server/main.js` 将 `bootstrapDatabase` 与 `admitJxlDecoder` 放入同一 `Promise.all`。数据库恢复和 decoder admission 的判定语义保持不变，仍按 bootstrap mode、verified 和 decoder availability 进入正常或 recovery 路径。

### 准入读面复用

`src/server/http/routes.js` 增加窄包装 `admittedPreviewFacts`，供 HD preview、preview version、cover published-page 检查使用。`src/server/cover/routes.js` 也显式传递 `{ admitted: true }`。这样 cover/detail 消费瀑布流已经确认的 work 时不再默认执行全轮 released 查找，权威的 previewFacts 判定仍只有一处。

### similarity 批量落账与让行

`src/server/similarity/runner.js` 以已有的 256 pair 规划为批次，每次提交 32 个 pair，调用已有 `ensureBatch`，批次间让出 event loop 并重新读取 running round。`src/server/similarity/executor.js` 保留单 pair 失败语义，允许 runner 仅对 `cover_pending` 和 `cover_unavailable` 收集 skipped，其他错误继续抛出。完成事实使用 `savePairFacts` 一次批量写入。

### Gallery worker 空闲容量与复用键

`src/server/platform/gallery-process.js` 将 idle warm capacity 从 24 降到 4。非 transport catalog 不再使用 URL origin 作为 persistent transport 复用键的一部分，账号、代理、headers、auth、platform 和 transport 语义仍保留在 key 中。不同授权、代理、origin 的 transport 隔离没有合并。

### 红态测试转为真实隔离契约

`tests/integration/b03/perf-step25-red.test.js` 现在包含 8 个可运行测试。

- P25-01 测量 bootstrap 与 decoder 并发启动，并保留 7639 ms 历史 p95 作为基线锚点
- P25-02 验证 detail tier 优先于 background
- P25-03 验证 warm preview cache 的并发去重
- P25-04 测量本地 HTTP p95 与 event loop delay
- P25-05 验证 current detail 在 waiting 状态领先 abandoned work
- P25-06 验证 Gallery session 的重复请求复用和 worker churn 约束
- P25-07 验证 512 pair 的批量写入
- P25-08 保留 cover pending 负例，确保错误不能伪装成成功

## 改动文件清单

产品代码

- `src/server/main.js`
- `src/server/http/routes.js`
- `src/server/cover/routes.js`
- `src/server/platform/gallery-process.js`
- `src/server/similarity/executor.js`
- `src/server/similarity/runner.js`

测试和证据

- `tests/integration/b03/perf-step25-red.test.js`
- `artifacts/B03/circle-y123-20261218/report-astra-perf-step3-optimization.md`
- `artifacts/B03/circle-y123-20261218/perf-step3-l0/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-l1-p25/validation.json`

所有改动文件均小于 20 KB。最大产品文件为 `src/server/main.js`，约 18.9 KB。

## 验证说明与保留事项

本轮已完成 L0 和性能入口的隔离 L1。按变更路径自动扩展的完整受影响目录 L1 在当前环境中长时间无输出，已停止，未将其宣称为 PASS。对应测试已直接运行并得到 28/28 PASS，性能入口也单独通过隔离 L1。该环境没有重新执行真实桌面快捷方式、T+0/5/10/15 实机采样，因此不能把本轮自动化结果表述为已满足真实桌面 p95。WPR/ETW 仍不可用，具体 CPU native hotspot 需要后续具备采样条件后复测。

本轮没有修改历史 `aggregate.json`，没有修改 `.data/r275.db`，没有提交或推送，也没有启动生产服务。
