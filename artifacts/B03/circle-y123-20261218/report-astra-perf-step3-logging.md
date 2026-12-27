# B03 Step 3 性能与调度诊断日志系统报告

## 结论

已新增一套独立的轻量级性能诊断日志系统。系统默认常驻低采样运行，不提供运行期开关，避免因为忘记打开开关而丢失卡顿现场。它不写 `.data/r275.db`，不复用同步 `log_entry` 写入路径，诊断数据写入隔离目录 `dataDir/perf-diagnostics/`。

本轮结果如下。

| 验证 | 结果 |
| --- | --- |
| 新增诊断测试 | 2/2 PASS |
| Step 3 P25 测试 | 8/8 PASS |
| Step 3 既有定向回归 | 30/30 PASS，包含新增诊断测试 |
| 既有日志域回归 | 11/11 PASS |
| 日志模块隔离 L1 | PASS，证据见 `perf-step3-logging-l1/validation.json` |
| 本轮直接测试闭环 L1 | PASS，证据见 `perf-step3-logging-l1-direct/validation.json` |
| L0 | PASS，证据见 `perf-step3-logging-l0/validation.json`，最终复核见 `perf-step3-logging-l0-final/validation.json` |

## 设计取舍

### 默认常驻与低开销

系统默认记录以下信息。

- 每 10 秒记录一次 event loop mean、p99 和 max
- HTTP 请求按 1/16 采样记录，耗时达到 100 ms 或返回错误时强制记录
- detail queue 记录 start 与 leave 调度事件
- 事件循环 max 达到 250 ms 或 p99 达到 100 ms 时自动生成 `stall.snapshot`
- snapshot 记录内存使用、队列深度、丢弃数量和卡顿原因

`record()` 只向有界内存队列追加对象并触发异步写入，不执行同步文件操作。写入器按最多 64 条批量调用 `fs.promises.appendFile`。队列上限为 2048 条，满载时丢弃新诊断记录并累计 dropped 计数，避免诊断系统反过来拖慢交互。

### 文件轮转与保留

- 当前文件为 `runtime.ndjson`
- 单文件达到 4 MiB 后轮转为 `runtime-<timestamp>-<sequence>.ndjson`
- 保留最近 5 个轮转文件
- 启动时和轮转后异步清理旧文件
- 进程关闭时停止 event loop 采样并等待已排队写入

该策略把默认诊断磁盘上限控制在约 24 MiB，清理只作用于 `perf-diagnostics` 目录，不触碰业务数据库、平台事实日志或缓存文件。

### 脱敏

诊断模块对敏感键统一替换，包括 password、secret、token、cookie、authorization、credential、proxy auth 和 api key。字符串中的 Bearer 或 token 形式也会替换。HTTP 只记录方法、路径、状态和耗时，不记录 query、请求头或请求体。

## 核心实现

新增 `src/server/perf/diagnostics.js`，提供以下能力。

- `record(event, detail, level)` 记录结构化事件
- `requestStart(method, pathname)` 生成低开销 HTTP 计时闭包
- `scheduleEvent(queue, action, detail)` 记录调度边界
- `snapshot(reason, detail)` 记录卡顿现场
- `flush()` 等待当前异步写入
- `close()` 停止采样并完成收尾

接入点如下。

- `src/server/main.js` 创建诊断实例，使用独立 `dataDir/perf-diagnostics`
- `src/server/http.js` 记录 HTTP 采样和慢请求
- `src/server/http/routes.js` 将诊断实例传给详情队列
- `src/server/preview/detail-queue.js` 记录详情任务 start 与 leave 调度事件

已有 `src/server/logs/journal.js` 保持原职责，继续负责用户主动导出的业务日志和 30 天窗口。新诊断流没有把高频性能写入挤进 SQLite。

## 测试覆盖

新增 `tests/unit/perf/diagnostics.test.mjs`，覆盖以下场景。

1. 5000 次快速记录不会等待磁盘，队列保持有界，NDJSON 可轮转并限制文件数量。
2. HTTP、详情调度和 stall snapshot 写入同一诊断流，敏感 token 不落盘。

既有 `tests/integration/b03/perf-step25-red.test.js` 保持 8/8 PASS。cover、preview、Gallery worker、similarity 和日志域回归继续通过。

## 改动文件

产品代码

- `src/server/perf/diagnostics.js`
- `src/server/main.js`
- `src/server/http.js`
- `src/server/http/routes.js`
- `src/server/preview/detail-queue.js`

测试与证据

- `tests/unit/perf/diagnostics.test.mjs`
- `artifacts/B03/circle-y123-20261218/perf-step3-logging-l1/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-logging-l1-direct/validation.json`
- `artifacts/B03/circle-y123-20261218/perf-step3-logging-l0/validation.json`
- `artifacts/B03/circle-y123-20261218/report-astra-perf-step3-logging.md`

所有新增或修改的代码文件均小于 20 KB，`src/server/main.js` 当前约 19.2 KB。

## 验证边界与披露

L0 已针对本轮日志系统、HTTP、详情队列、P25 测试和本报告通过。日志模块完成了隔离 L1，本轮直接测试闭环也完成了隔离 L1。验证工具按产品源码路径自动扩展到较大的历史测试集合，连续 60 秒无输出后已停止，未将该次扩展运行宣称为 PASS。相关 HTTP 日志回归已直接运行 11/11 PASS，Step 3 相关定向测试已直接运行 30/30 PASS。

本轮没有执行真实桌面长时采样，也没有修改生产服务、`.data/r275.db`、历史 Step 2 聚合数据或生产日志。诊断文件的实际现场内容需要在后续隔离或桌面运行期间产生，当前测试使用独立临时目录验证写入、轮转、脱敏和清理语义。
