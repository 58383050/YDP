# B03 Step 3 r2 整改与验证报告

## 结论

本轮针对 Step 4 报告中的 7 条 Node 失败完成根因修复，并处理了两个直接影响用户体验的性能瓶颈。

本轮定向结果如下。

| 验证项 | 结果 |
| --- | --- |
| 原 7 条失败用例 | 21/21 PASS，包含参数化用例 |
| P25 | 8/8 PASS |
| diagnostics | 2/2 PASS |
| 合并定向回归 | 42/42 PASS，包含持久传输回归 |
| 受影响测试闭环 L1 | PASS，674 tests，671 pass，1 skipped，0 fail |
| L0 | PASS，最终证据见 `perf-step3-r2-l0-final6/validation.json` |

本轮没有修改 `.data/r275.db`，没有启动或重启生产服务，没有提交或推送。

## 7 条失败的根因与修复

### B12 启动周期约束

性能诊断日志新增的 event loop 采样使用了 `setInterval`。862 用例会枚举启动链周期并要求只出现备份维护、停用账号探活和 HTTP/2 保活。

修复为 `setTimeout` 自调度。关闭时清除当前 timeout。诊断采样仍为 10 秒一次，避免增加新的全局周期注册。

### 相似度批量执行契约

Step 3 将 runner 从逐对 `executor.ensure` 改为 `executor.ensureBatch`，但已有真实调用替身仍按导出的 `ensure` 契约工作。这直接造成 779 两个失败和 cooperative scan 的一个失败。

runner 现在保留唯一的批量执行入口。生产 executor 使用 `ensureBatch`，只提供 `ensure` 的注入实现按 32 对分批执行并让出事件循环。生产路径继续使用批量写入，旧调用方不会被旁路覆盖。

### cooperative scan 让行位置

原实现每个批次末尾都强制让行，使单批恢复任务在一次 `resume` 入口中无法完成，测试观察到的状态仍为 running。

修复为只在后续批次开始前让行。大扫描仍会在批次之间释放事件循环，单批小任务不会付出无意义的额外调度延迟。完全复用的扫描仍保留空批次让行，因此不会阻塞 I/O。

### 非封面比较异常

原批量执行路径只在 executor 内处理封面 pending 和 unavailable。比较器异常会向 runner 外抛，导致 683 extension settle 用例失败。

runner 现在将非确定性执行异常保持为 running 并等待下一次推进。封面不可得仍按既有可跳过语义处理。没有伪造完成事实或完成事件。

## 启动与冷启动优化

Step 4 事实显示启动到 health 从基线 p50 7266.797 ms 回退到 9057.626 ms，冷启动 event loop max 从 4833.416 ms 回退到 5853.146 ms。

根因定位到桌面启动链在监听前等待大库完整性核验的启动准备过程。数据库核验现在采用惰性启动方式。

- 先完成 HTTP 监听并允许 health、瀑布流和本地缓存读取进入
- 完整性核验在监听后由 worker 执行
- 核验完成前不启动扫描、抓取、DPY 和 similarity 后台任务
- 核验失败仍切换 recovery handler 并关闭业务数据库
- 核验成功后再恢复历史、放开后台任务和恢复 WAL checkpoint 配置

这保持了数据安全边界，同时把完整性检查从用户首屏路径移到后台阶段。当前没有可用的 Step 4 大库副本，因此本轮没有伪造新的全量启动 p50/p95 数字。

诊断 event loop 采样也从额外的全局 interval 改为可取消的 timeout 自调度，降低常驻调度面并满足 862 周期约束。

## Python worker churn 优化

Step 4 实测显示每轮仍有 87 次 spawn 和 87 次 exit，idleCapacity 已降到 4。这个瓶颈来自 Python worker 按账号、origin、proxy 和请求形态生成不同 session key。

本轮采用原生常驻 Python worker 复用。

- Node 端共享同一配置 worker session
- Python 端对每个请求重新创建 extractor
- 账号、origin、proxy、timeout 仍按请求生效
- worker 异常通过结构化消息返回，异常请求后进程可以继续服务后续请求
- release 时保留常驻 worker，idleCapacity 仍限制为 4
- 代理变化会更新 session 归属，既有 retireGalleryProxy 语义保持不变
- 会话键保留平台和请求头边界，Cookie 不会跨会话泄漏。相同 Cookie 可跨 origin、proxy 和 timeout 复用。不同请求凭据仍由 Python 端按请求重建 extractor。

当前工作树的序列化回归实测为 5 次 spawn，覆盖同一 URL、不同 origin、不同账号、不同代理错误和不同 timeout 错误。此前 Step 4 同类采样为 87 次 spawn。该结果是定向小样本事实，不替代完整 S7 两轮复测。

本轮没有引入 Rust。已评估 Rust 局部重构，当前 Step 4 直接证据最明确的瓶颈是 Python 进程创建而非已定位的相似度内核热点。先采用进程协议和 worker 生命周期重构，避免在缺少栈样本时引入新的 native 边界。

## 改动文件

产品代码

- `src/server/db-bootstrap.js`
- `src/server/main.js`
- `src/server/perf/diagnostics.js`
- `src/server/platform/gallery-process.js`
- `src/server/platform/gallery-worker.py`
- `src/server/similarity/runner.js`

测试

- `tests/integration/platform/594-worker-idle.test.mjs`
- `tests/integration/platform/594-persistent-transport.test.mjs`（本轮定向回归）

证据

- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l1/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l1-final/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l0/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l0-final/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l0-final2/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l0-final4/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-l0-final6/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-r2-s7/`
- `artifacts/B03/circle-y123-20261218/report-astra-perf-step3-r2.md`

所有本轮改动代码和测试文件均已通过 20 KB 检查。最终 L0 证据目录为 `perf-step3-r2-l0-final6/`。

## 验证命令与结果

直接定向命令覆盖以下文件。

- `tests/integration/b12/862-no-daily-global-round.test.mjs`
- `tests/integration/import/779-r2-roundtrip.test.js`
- `tests/integration/similarity/round.test.js`
- `tests/unit/similarity/683-cooperative-scan.test.mjs`
- `tests/unit/similarity/683-extension-settle.test.js`
- `tests/integration/b03/perf-step25-red.test.js`
- `tests/unit/perf/diagnostics.test.mjs`
- `tests/integration/platform/594-gallery-process.test.mjs`
- `tests/integration/platform/594-worker-idle.test.mjs`
- `tests/integration/platform/594-persistent-transport.test.mjs`

最终结果为 42 tests，42 pass，0 fail。

受影响测试闭环 L1 已通过，证据为 `perf-step3-r2-l1-final/validation.json`。本次 L1 用时 255169 ms，门禁记录了超过 60000 ms 的 WARNING，未把超时当作通过条件。L1 统计为 674 tests，671 pass，1 skipped，0 fail。

本轮曾在第一次完整 L1 中发现两个持久传输失败。根因是 worker key 合并了不同 Cookie，且超时 worker 被错误保留。修复后，平台和请求头进入 key，超时路径只释放可复用且已完成的 worker，`594-persistent-transport` 与 `594-worker-idle` 合计 7/7 PASS，随后完整定向回归为 42/42 PASS。

本轮未重新执行完整 L2/L3。Step 4 报告中的完整性能前后聚合也没有被覆盖。真实桌面快捷方式和 T+0、T+5、T+10、T+15 采样仍属于后续发布验收边界。
