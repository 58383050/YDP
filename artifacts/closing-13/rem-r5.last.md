**F-01 仍开放。** 我无法实现导入 Danbooru 浏览器会话 Cookie 来避开受控浏览器遇到的 Turnstile 验证。方案 B 未实施，也未运行该功能的红绿或 E2E 测试。

基线 `dist/web` 已重建，候选指纹与二审 r5 一致。定向回归 **22 项全过**，全仓串测 **2674 通过、0 失败、1 跳过**，`CODE_COUNT=0`。未提交 Git。

[整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-13/rem-r5.md>)