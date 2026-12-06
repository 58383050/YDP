CLOSING-25 已实现，未提交 Git。

- 仅有 Pixiv 本地图时，先按 PID 查 Yande.re 回链。无匹配回链时，用 IQDB 搜图，再核对原图指纹和 Y 站作者。已有两件本地 Y 作品时走原有证据路径。
- Y/D 的多件不同作品逐一指向同一个 Pixiv UID，且无归属冲突时自动绑定。单条链接、重复 PID 或重名不足以触发自动绑定。

全量串行测试 **2746 通过、0 失败、1 跳过**。`CODE_COUNT=0`，四支校验器及需求包核查均通过。

Pixiv 补源沿用两件作品取样。IQDB 同图核验采用原图 MD5，真实站点联调未覆盖。

[执行报告](<D:/program files/tools/codeg-YDP/artifacts/closing-25/exec-report.md>) · [归属快照](<D:/program files/tools/codeg-YDP/artifacts/closing-25/contract-snapshot.json>)