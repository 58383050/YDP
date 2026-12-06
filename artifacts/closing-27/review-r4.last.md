**`CLOSING27_AUDIT_R4: FAIL`**。报告已写入 [review-r4.md](<D:/program files/tools/codeg-YDP/artifacts/closing-27/review-r4.md>)。

- **F-04 已闭合**。独立重放确认，中断回队的任务在扫描完成前未发布候选。
- **F-05 已闭合**。启动补发与任务收尾共用同一个发布资格函数。
- **新增阻断 F-06**。`publishing.js:9` 新增的 `isImportPending` 默认值不可达。唯一调用方已经提供该参数，违反最高要求第 4、5 项。

定向 26 项、联动 215 项及全量测试均为 0 失败。`CODE_COUNT=0`，四支校验器和需求包核查均通过。