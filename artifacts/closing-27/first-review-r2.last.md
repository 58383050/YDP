复核完成，报告已写入 `artifacts/closing-27/first-review-r2.md`，末行结论为 `CLOSING27_FIRST_R2: PASS`。

**复核结果**
- **F-01 闭合**：`engine.js:217–220` 的 `whenPublishingAllowed` 同时包住 `promoteArtist`（`:222–229`）与 `settlePublishing`（`:248–255`）。复跑 review 附录 A 得 `HEAD/candidate` 均为 `running/candidate`；`784` 用例通过，导入完成后可补发。
- **F-02 闭合**：`repository.js:81–91` 以 `done` 且无 `running/yielding/failed_retryable` 判定；`queued` 不撤销完成事实。复跑附录 B 得两种上游结果均为 `afterRegistration 22 / hongVisible 20`；状态矩阵探针确认 `done+failed_retryable`、`done+running`、`done+yielding`、`queued-only` 均不发布。
- **F-03 按派单范围闭合**：`repository.js:16–23` 单一四态声明，`:72–107` 三处判定共用派生 SQL；旧 `artistHasUnsettledTasks` 已删除。
- **门禁**：定向 `25/25`、全量 `2764 tests / 2763 pass / 0 fail / 1 skipped`、`CODE_COUNT=0`、四支校验器 PASS、需求包 `PASS_PACKAGE_CHECKS_ONLY`、E2E `9 passed`。

**需登记的一条告警**
- `rem-r1.md` §3 的「四态字面量只出现在 `repository.js:16`」不成立：`round-read-repository.js:21–26`、`engine.js:341`、`task-view.js:7`、`notification-domain.js:32`、`port-observer.js:328` 仍有独立四态字面量。F-03 点名的 `repository.js` 三处已收敛，故不判本轮 FAIL；建议更正该句，并把跨模块收敛另立结构项（报告 W-01）。

未提交 git；`src/`、`tests/` 工作区改动仍为整改单声明的 10 个文件。