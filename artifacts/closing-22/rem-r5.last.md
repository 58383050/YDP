CLOSING-22 r5 已复现 F-07，修复阻塞于存量库缺少画师创建时间。报告已写入 [rem-r5.md](<D:/program files/tools/codeg-YDP/artifacts/closing-22/rem-r5.md>)。

新增回归用例确认，缺少 `artist_removed` 时，复用 ID 的新画师仍停在 `pending_identity`。F-09 和两个有移除边界的 F-07 用例均通过。定向测试 15 通过、1 失败，体积检查 `CODE_COUNT=0`，四校验器通过。

实际架构只有 `identity_event.at`。实测原画师留库与删除后复用 ID 可以留下完全相同的 8 张身份相关表，因此现有数据无法可靠区分这两种历史。本轮保留红态用例，未修改产品查询、运行全量串测或提交 Git。

继续整改需要可信的存量创建时间来源。如果没有这个来源，请裁定缺少创建时间与移除事件的画师应继续待确认，还是允许凭强证据自动确认。