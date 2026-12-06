**`CLOSING22_AUDIT_R5: FAIL`**

F-09 已通过。仍在库的画师人工解绑 P/777 后，后台发现保持 `pending_identity`，未恢复绑定或进入抓取范围。

F-07 出现回归。在没有 `artist_removed` 记录的存量库中，新画师复用 ID 后被旧画师的解绑记录拦截。相同夹具在 r4 自动绑定 P/888 并进入抓取，r5 只生成待确认候选。

全量串测 2,709 项，2,708 通过、0 失败、1 跳过。定向测试、四支校验器、需求包核查和体积门禁均通过。独立复现确认了全量用例已移除的 F-07 场景。

[独立二审报告](<D:/program files/tools/codeg-YDP/artifacts/closing-22/review-r5.md>)