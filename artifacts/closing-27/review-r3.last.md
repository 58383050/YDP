**`CLOSING27_AUDIT_R3: FAIL`**。独立二审报告已写入 [review-r3.md](<D:/program files/tools/codeg-YDP/artifacts/closing-27/review-r3.md>)。

- **F-04**：中断任务恢复为 `queued` 后，尚未完成扫描的候选在上游请求发出前就进入了瀑布流。独立重放已复现。
- **F-05**：启动补发和任务收尾各自用一份 SQL 实现同一发布资格规则，修改时仍需同步两处。

F-01、F-02 原场景及 F-03 的状态集合重复均已闭合。定向 25 项、联动 214 项全部通过。全量 2,764 项，0 失败、1 跳过。`CODE_COUNT=0`，四支校验器及需求包核查均通过。