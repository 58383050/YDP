`CLOSING28_AUDIT_R3: FAIL`

上轮三项阻断均已关闭。本轮独立复现两项回归：

- 待审候选自动转为绑定时，绑定记录漏写候选已有的外链证据。
- 否认 P/611 后，唯一核实的 P/610 仍停在待审，未自动绑定。

定向测试 335 项全部通过。全量 2804 项，2803 通过、0 失败、1 跳过。`CODE_COUNT=0`，四支校验器和需求包核查均通过。

复现命令、实际输出和判据已写入 [review-r3.md](<D:/program files/tools/codeg-YDP/artifacts/closing-28/review-r3.md>)。