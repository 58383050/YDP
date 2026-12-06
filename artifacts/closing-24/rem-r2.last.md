已修复 CLOSING-24 F-02。Y 站样图已成功取得、原图返回 HTTP 200 后正文超时时，封面会使用样图并写入缓存。动态原图仍判 `animatable_excluded`，样图 404 时仍回退原图。修复位于共享封面取图路径，本轮以 Y 站回环请求验证。

新增用例先复现失败，修复后与三条 F-01 用例全部通过。全仓串行测试 **2715 项，2714 通过、0 失败、1 跳过**。`CODE_COUNT=0`，四支校验器和需求包核查均通过。

红绿证据和第 2—5 项自证已写入 [整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-24/rem-r2.md>)。未提交 Git。