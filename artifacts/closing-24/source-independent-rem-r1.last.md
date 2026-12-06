**B02 / 1098 整改 r1 通过。** 启动查证复用 `artist_removed` 生命周期边界。画师删除后，即使 SQLite 把同一 ID 分给新画师，旧查证也会停止重试或后续查询，且不会写入候选、绑定或身份变更事件。同一画师仍可 Y 先绑定、P 恢复后继续。

- 3 条生命周期回归先红后绿，定向测试 47 通过。全仓首轮有一条 1066 下载用例超时，单独复验通过，最终全仓 2735 通过、0 失败、1 个端口环境跳过。需求包、四项校验、20 KB 门禁和归属快照均通过。
- 同一候选先通过单画师 Chrome 验证，控制台零错误，再通过 916 位隔离试验。881 位建立 1166 个自动绑定，881 条全量抓取任务完成。上游响应来自回环夹具。

[整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-24/source-independent-rem-r1.md>) · [浏览器截图](<D:/program files/tools/codeg-YDP/artifacts/closing-24/evidence/source-independent-rem-r1/prove-it-screenshots/single-01-artist.png>)