CLOSING-20 r4 已补回归用例，生产修复等待写入授权。

- **红态**：7912 保留 `accountUid='777'` 且 `cookies=null` 时，7911 实得 `completed=0, pending=1`。[回归用例](<D:/program files/tools/codeg-YDP/tests/integration/crawl/1098-catalog-start.test.mjs:250>)
- **候选验证**：在测试进程内收紧授权接口后，6 项启动集成测试全部通过。7911 恢复为 `completed=1, pending=0`，发出 2 次目录请求。两口凭据均可读时，共享节点仍会阻断查新。
- **门禁**：`src/` 和 `tests/` 的 `CODE_COUNT` 均为 0，四项校验器通过。生产修复落盘后的全量串测待执行。未提交 Git。[整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-20/rem-r4.md>)

观察器只收到账号 UID，无法区分可读凭据和解密失败。需要将 `src/server/platform/authorization.js` 加入 `MUTATE`，才能把修复落在现有凭据读取边界。