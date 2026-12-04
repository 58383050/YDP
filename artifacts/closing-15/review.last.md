**`CLOSING15_AUDIT_R1: FAIL`**。独立二审复现两项阻断，证据已写入 [review.md](<D:/program files/tools/codeg-YDP/artifacts/closing-15/review.md>)。

- **F-01**：Danbooru 返回匿名身份时，启动复核将账号标为「暂无可信状态」，没有记录会话失效，也没有触发重新登录提醒。
- **F-02**：7907 端口为同一账号重新导入 Cookie 后，已验证的邮箱被清空。

全仓串测退出码为 0，本轮仅采集退出码。定向测试 25/25 通过，需求包、四支校验器和 `CODE_COUNT=0` 均通过。`dist/web` 三份产物与独立重建逐字节一致。浏览器与代理验证使用本机夹具。