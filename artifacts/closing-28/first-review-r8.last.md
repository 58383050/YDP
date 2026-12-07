审核完成，报告已写入 `artifacts/closing-28/first-review-r8.md`。

- R5-01 已关闭：`startup-discovery.js:26–34,103` 按 `source+workId+url` 过滤旧候选；`review-r5.md` 原复现转绿，Y/71 仅剩一条 `local_work_author`。
- 红态独立复现：内存还原 r6 行为后新用例在 `:121` 失败于重复 `local_work_candidate`，确认用例有效。
- R4-01 未回退：`review-r4.md` 原脚本退出 0，旧候选保持 `local_work_candidate`、画师仍 `pending_identity`。
- 门禁：定向 339/339；全量 2808（2807 pass / 0 fail / 1 环境跳过）；`CODE_COUNT=0`；四支校验器、需求包核查、派单校验均 PASS；快照仅 `startup-discovery.js` 的 `bytes` 变化，导出/import/状态持有者不变。
- 候选指纹审核前后一致：`9d926215…f442ce`。

CLOSING28_FIRST_R8: PASS