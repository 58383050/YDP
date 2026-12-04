**`CLOSING11_AUDIT_R1: FAIL`**。独立二审确认 3 项阻断，复现步骤已写入 [审核报告](<D:/program files/tools/codeg-YDP/artifacts/closing-11/review.md>)。

1. **文件名排序**：Chrome 将 `artist-2` 排在 `artist2` 之前，本机 Windows Shell 的顺序相反。
2. **实时本地检查**：画师名以 `-数字` 结尾时，扫描会漏收合法命名的 Pixiv、Danbooru 文件。输入作品号时查不到画师，按回车会误走远端。
3. **端口账号栏**：首次读取遇到 HTTP 503 后，即使接口已恢复，折叠再展开也不会重新读取，登录按钮仍禁用。

全仓串测 **2,663 通过、0 失败、1 跳过**，Chrome **31 通过**。四支校验器及需求包核查均通过，`CODE_COUNT=0`，独立重建与现有 `dist/web` 逐字节一致。登录超时修复已在隔离代理上复验，实机 7911 线路未验证。仅写入审核报告，未提交。