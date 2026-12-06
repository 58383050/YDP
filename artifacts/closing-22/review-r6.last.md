`CLOSING22_AUDIT_R6: FAIL`。[独立二审报告](<D:/program files/tools/codeg-YDP/artifacts/closing-22/review-r6.md>)

- **F-07 仍阻断**。存量库缺少 `artist_removed` 时，旧解绑记录仍会拦住复用 ID 的新画师。实测新画师停在 `pending_identity`，未进入抓取范围。
- **F-09 通过**。仍在库的画师手动解绑后，后台发现保持 `pending_identity`，未自动恢复绑定。

当前候选全量串测 2,619 项，2,617 通过、1 失败、1 跳过。唯一失败是 F-07。隔离串测排除了 B03 历史副本的 91 项。四支校验器、需求包核查与 20 KB 体积门禁均通过。