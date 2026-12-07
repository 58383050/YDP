**CLOSING28_AUDIT_R5: FAIL**。[二审报告](<D:/program files/tools/codeg-YDP/artifacts/closing-28/review-r5.md>)

R4-01 已闭合。仅核实主页时，历史 `local_work_candidate` 保持原等级，画师仍待识别，未登记启动抓取。

新增阻断 R5-01。重新核实同一条作品回链时，当前候选将它以 `local_work_author` 和 `local_work_candidate` 两种等级写入同一绑定。r4 在相同输入下只写入一条。报告附有可运行复现。

定向 338 项全过。全量 2807 项，2806 通过、0 失败、1 项因端口占用跳过。体积检查、四支校验器和需求包核查均通过。