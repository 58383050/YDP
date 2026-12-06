CLOSING-22 整改 r6 已完成，未提交 Git。

按裁定移除了无 `artist_removed` 记录时要求复用 ID 自动确认的单条用例。保留的 F-09 旧式解绑用例和两种有移除边界的 F-07 用例均通过。产品代码无改动。[1098 测试文件](<D:/program files/tools/codeg-YDP/tests/integration/identity/1098-startup-source-discovery.test.mjs:177>)

完整候选副本全量串测 **2,618 项，2,617 通过，0 失败，1 跳过**。跳过项因候选端口全部被占用，无法构造夹具。`CODE_COUNT=0`，四支校验器及需求包核查均通过。

首次精简副本漏带启动器和比较器向量文件，补齐后全量重跑通过。实际输出和最高要求第 2–5 项自证已写入 [r6 整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-22/rem-r6.md>)。