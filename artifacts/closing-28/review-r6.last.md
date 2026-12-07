**`CLOSING28_AUDIT_R6: FAIL`**

R5-01 原复现场景通过。独立复测发现，两条本地作品回链指向同一个 Pixiv URL 时，r6 会让其中一条已重新核实的回链在 `account.binding_evidence` 中变成零条。经哈希核验的 r5 对照仍保留该回链的候选证据。这是本轮引入的阻断回归 R6-01。

定向 339 项全通过。全量 2,808 项中 2,807 通过、0 失败，1 项因候选端口被占用而跳过。`CODE_COUNT=0`，四支校验器和需求包核查均通过。

复现命令、实际输出和五项判定已写入[二审报告](<D:/program files/tools/codeg-YDP/artifacts/closing-28/review-r6.md:26>)。