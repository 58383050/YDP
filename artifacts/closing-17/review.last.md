`CLOSING17_AUDIT_R1: FAIL`。B02 seq 1098 独立二审复现两项阻断。

- **F-01** 同一代理持续可用时，Cookie 导入成功，但账号刷新与启动恢复仍走直连，已保存的会话无法恢复。
- **F-02** HTTPS 代理返回 `407`（需要认证）和 `502`（上游故障）时，界面显示同一条「无法建立连接」，无法区分原因。

全仓串测 0 失败，`CODE_COUNT=0`，四支校验器和需求包核查均通过。`dist/web` 与独立构建逐字节一致。运行验证使用本地假站与合成 Cookie，现场网络未实测。

[查看独立二审报告](<D:/program files/tools/codeg-YDP/artifacts/closing-17/review.md>)