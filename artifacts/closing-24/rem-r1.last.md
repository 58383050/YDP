CLOSING-24 整改 r1 已完成。Y 站动态原件即使配有静态样图，也会返回 `animatable_excluded`。样图 HTTP 404 时，同一作品的静态原图可用于生成封面。

两条反例均已验证红转绿。全量串行测试 **2713 通过、0 失败、1 跳过**，`CODE_COUNT=0`，四支校验器和需求包核查均通过。

有独立样图时仍会读取原图以确认动画状态，线上大图性能未复测。红绿证据和第 2—5 项自证已写入 [整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-24/rem-r1.md>)。未提交 Git。