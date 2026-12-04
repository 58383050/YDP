**CLOSING16_AUDIT_R4: PASS**

- **F-07 已关闭。** 7912 撤销旧出口后，7913 可登记释放的 IP。复测覆盖了出口冲突和探测失败。
- **F-09 已关闭。** 7911 的独立 Cookie 被拒后，该端口资格撤销，同 UID 的设置页会话仍为 `valid`。旧请求迟到也未影响新凭据。

全仓串测 2672 项，2671 通过、0 失败、1 跳过。跳过项需构造未监听的候选端口，本机候选端口均被占用。定向测试 64 项、Chromium 12 项均通过。`CODE_COUNT=0`，四支校验器与需求包核查通过，重建产物与 `dist/web` 逐文件哈希一致。

已写入 [r4 审核报告](<D:/program files/tools/codeg-YDP/artifacts/closing-16/review-r4.md>)，未提交 Git。