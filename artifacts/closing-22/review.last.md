**CLOSING22_AUDIT_R1: FAIL**。独立二审确认 5 项阻断，已写入 [review.md](<D:/program files/tools/codeg-YDP/artifacts/closing-22/review.md>)。

- D/Y 来源发现依赖 Pixiv 端口授权，并会占用 Pixiv 专用出口。
- 单个来源失败会挡住其他来源已取得的待确认候选。
- 启动发现会自动恢复用户已解除的绑定。
- 晚到的抓取任务完成后，已打开的 S04 任务页不会刷新，已在 Chrome 复现。
- HTTP 503 携带 `Retry-After: 300` 时，实际只等待 30 秒。

首次隔离串测因漏带 Windows 启动器失败。补齐后完整重跑，2697 通过、0 失败、1 跳过。文件体积、四支校验器、需求包核查均通过，隔离重建的 `dist/web` 与现有产物逐字节一致。