**整改结果**
- F-01：K 的固定目标域收敛为唯一映射 `fixedOriginFor`（`src/server/platform/adapters/konachan.js:13`），`runVerification` 在探测前拒绝非 `KONACHAN_ORIGIN` 的 K 登记（`src/server/platform/adapters/registry.js:101`），HTTP 入口同步返回 400。
- F-02：认证阶段仅接受 401/403；429 失败为 `expected_rejection_got_http_429`（`registry.js:136`）。
- F-03：空作品列表返回 `original_image / no_verifiable_post`，不再跳过原图阶段（`registry.js:142`）。
- F-04：新增 `88-source-routes-http.test.mjs` 与 `60-source-toggle-http.test.mjs`，覆盖 `POST /api/sources/instances` 及 `disable|enable`；516 用例由 K 改为未登记来源 Z，矩阵锚点未移动。

**证据与门禁**
- 红态复现：3 条 registry 反例失败、K HTTP 入口 `200 !== 400`；日志 `artifacts/closing-29/rem-r1-red-*.log`。
- 绿态：定向 19/19 pass；全量 `2854 tests / 2853 pass / 0 fail / 1 skipped`（exit 0）。
- 四支校验器全 PASS、需求包 `PASS_PACKAGE_CHECKS_ONLY`、`SCANNED=1473 CODE_COUNT=0`。
- 报告：`artifacts/closing-29/rem-r1.md`，末尾已逐条自证第 2—5 项；未提交 git。

O-03（registry 单一职责拆分）仍作为候选留主控分诊；O-04 计数差已解释为本单新增 6 条用例。