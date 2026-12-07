`CLOSING29_FIRST_R1: FAIL` 已写入 `artifacts/closing-29/first-review-r1.md`。

**门禁（通过）**
- 定向 20 个 seq 用例：`39 pass / 0 fail`
- 全量串行：`2848 tests / 2847 pass / 0 fail / 1 skipped`（报告写 2849/2848，差 1 个计数）
- `CODE_COUNT=0`；四支校验器全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`
- 矩阵 19 行全部同步为 `已实现`，B01/B02 `fill.json` 与 `rule-table.md` 一致

**阻断问题（FAIL 依据）**
- **F-01（seq 9/88）**：`POST /api/sources/instances` 可提交 `source:"K"`，`runVerification('K', origin)` 会置 K 为 active 并写入任意 `target_domain`，而 `originOf('K')` 仍固定 `https://konachan.com`，形成两个 K 目标权威，违反 seq 9「K 仅 konachan.com」。
- **F-02（seq 88）**：`registry.js:129` 把 `http_429` 与 401/403 一并当作认证阶段通过；429 不能证明无效凭据被拒绝，实例仍被置 active。
- **F-03（seq 88）**：`registry.js:134` 在作品列表为空时跳过原图获取，却仍标记 `original_image: ok` 并 active；空实例从未取过原图即通过验收。

三项均有独立复现输出（报告 §4），现有测试只覆盖 P 基础源、200 认证响应和有作品但缺 `file_url`，未覆盖上述反例。

**次要观察**：无红态复现记录；seq 60/88 的 HTTP 入口无级联用例；`registry.js` 同时承载来源状态与实例验收两组输出（单一职责候选）；`full_pipeline` 未走真实适配器/下载链；全量计数与报告差 1。

整改建议见报告 §7；F-01/F-02/F-03 修复并补反例用例后可送 r2。