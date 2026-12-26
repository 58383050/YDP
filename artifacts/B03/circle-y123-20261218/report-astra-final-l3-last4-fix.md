# Astra 最后 4 项修复与定向验收报告

- 批次：B03 / circle-y123-20261218
- 日期：2026-12-21 Asia/Shanghai
- 结论：**本轮定向修复通过**
- 主证据目录：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/`

## 修复内容

1. 461 SourceButtons 的 hover 继续由组件唯一处理函数 `onAccountEnter(item)` 负责。该函数保留 hover 状态更新，并在切换账号时关闭右键菜单。两个静态断言已对齐当前模板契约，同时保留了 hover 绑定、方法实现和 active/hover 样式检查。
2. Phase6 边界调度复用当前任务的排队快照与竞争集合。只有排队数量变化时才重新枚举队列。调度器接收稳定边界结果后跳过重复的全量扫描，测试替身仍可在每个作品边界接收调用，因此动态插队和冻结边界语义均保留。
3. `queuedPriorities` 返回 `progress_json`，竞争判断复用同一次查询结果，避免按作品重复读取排队任务进度。
4. 修复 `tests/e2e/settings/515-priority-save.spec.js` 中的两个字面量 `` `r`n ``，恢复正常 JavaScript 换行。

## 定向结果

### 受影响 Node 与关联影响闭包

隔离 L1 通过。

- 465 tests
- 465 pass
- 0 fail
- 0 skipped
- 隔离目录：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/l1-work`
- 验证器证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/l1-evidence/validation.json`
- 构建：exit 0，792 modules
- Node 定向映射包含 crawl 影响闭包。初次隔离运行发现 135 续跑冻结边界回归，已修复并重新运行，最终全绿。

直接受影响的 4 项原始失败已在工作树复跑通过，Phase6 观测值为：

- `queuedScans=1`
- `queuedRows=1703`
- `accountCalls=1705`
- `progressReads=1703`

### 515 单 spec E2E

隔离 E2E 通过。

- spec：`tests/e2e/settings/515-priority-save.spec.js`
- expected：1
- unexpected：0
- skipped：0
- flaky：0
- 证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/e2e-evidence/validation.json`

### 结构守卫

以下结构检查全部 exit 0，日志位于 `structure-gates/`：

- `verify-batch-plan.mjs`
- `verify-schedule.mjs`
- `verify-batch-table.mjs B03`
- `verify-batch-table.mjs B05`
- `verify-readers.mjs`
- `verify-decision-ledger.mjs`
- `scan-no-detail-shell.mjs`

目录：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/structure-gates/`

### L0

L0 通过。

- git diff check：exit 0
- git diff cached check：exit 0
- 20KB：checked 8，超限 0
- readers：exit 0
- 证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last4-fix/20261221-021649/l0-evidence/validation.json`

## 边界与披露

- 本轮未跑全仓 L3，也未重新执行全仓 Node 或全量 E2E。
- L1 验证耗时约 217.6 秒，超过 60 秒目标。该耗时来自 engine 变更映射出的 465 项关联 Node 测试，未被当作通过条件放宽。
- 仍需按发布流程另行完成 L3 全量门禁和人工验收。当前报告只证明本轮最后 4 项及其定向影响闭包已通过。
- 未提交、未推送、未启动或重启生产服务，未修改 `.data/r275.db`。
- 工作树原有并行修改和未跟踪文件均未批量暂存、清理或覆盖。本轮只新增本报告和证据目录，并修改最后 4 项所需的实现、断言与 E2E 文件。
