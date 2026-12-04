CLOSING-17 整改 r1 已完成，F-01 和 F-02 的回归用例均已由红转绿。

- **F-01** Pixiv 和 Danbooru 的导入、刷新与重启恢复共用自动代理策略。两个独立进程打开同一测试库后，两站账号均恢复有效。六次校验全部经过代理。
- **F-02** HTTPS CONNECT 的 `407` 显示「代理需要认证」，`502` 显示「代理上游故障」。Chrome 实测确认界面显示代理端点、目标与状态码，且未暴露凭据。

全仓串测 **2678 通过、0 失败、1 跳过**，35 项定向测试通过。四支校验器、需求包核查和 `CODE_COUNT=0` 均通过。`dist/web` 与独立构建逐字节一致。验证使用本地假站和合成 Cookie，现场代理未实测。

[整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-17/rem-r1.md>) · [407 截图](<D:/program files/tools/codeg-YDP/artifacts/closing-17/rem-r1-connect-407.png>) · [502 截图](<D:/program files/tools/codeg-YDP/artifacts/closing-17/rem-r1-connect-502.png>)