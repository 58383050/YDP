已完成 CLOSING-29：B01 1 行 + B02 18 行矩阵缺口全部补齐，1086 的账目不一致同步修正。

**结果**
- 19/19 行状态改为 `已实现`，矩阵 B01/B02 已无 `未实现`；每行均有 `文件:行` + `test:...` 证据。
- 新增实现：待核队列（536）、图源状态/实例验收（60/76/88）、网络自愈（49）、K 固定域名（9）、启动查新（90）、端口池四类消费方（92—94）、详情直通/LIFO/多页（95—100）、详情缓存 TTL/退出/作用域（101、1086—1088）。
- 关键校正：seq 76 的来源默认序按 `G-CAND-82`/`GM-019`/`RUN-06` 等原文改为 image `P>Y>D`、name/tag `Y>D>P`，只改 `src/server/platform/source-priority-defaults.js` 单一权威，相关夹具同步校正。

**Gate（最终态）**
- `node --test --test-concurrency=1`：2849 tests / 2848 pass / **0 fail** / 1 skipped。
- 代码文件 >20000 B：`CODE_COUNT=0`。
- `verify-batch-plan`、`verify-schedule`、`verify-batch-table B01/B02`、`verify-readers` 全 PASS。
- 需求包核查：`PASS_PACKAGE_CHECKS_ONLY`（G=536、nonG=572、old payloads=0）。

报告：`artifacts/closing-29/exec-report.md`。未提交 git。

说明：B01/B02 批次账中仍有与本单 19 行无关的流程/GM 残项（含 103/104 的 G_CURRENT 平行记录），已在报告 §7 单独列明，未冒充为已实现。一次与其它 node 进程并行的全量运行在 `799-pending-nonblocking` 出现时序抖动，该用例单独连续 5 次全过，最终无并行负载串行复跑 0 fail。