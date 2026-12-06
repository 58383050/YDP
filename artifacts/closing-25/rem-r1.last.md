CLOSING-25 整改 r1 已完成，F-01 至 F-04 都已转为通过状态。

**修复位置**
- F-01：`src/server/identity/startup-discovery.js:127` — Y/D 回链未完成（链接为空但 `retry`）时，P 批被标记为不足，本轮不确认绑定，而是进入重试。
- F-02：`src/server/identity/cross-source-evidence.js:97` — 证据按内容指纹/PID 并查集归组，独立作品组 ≥2 才判充分；同图转载不再降级整组。
- F-03：`src/server/identity/cross-source-evidence.js:37` — MD5 不同后读取远端字节与本地文件，Sharp 解码为原始像素逐字节比对；动画仍排除。
- F-04：`src/server/identity/cross-source-evidence.js:5` — `/i/<PID>` 经 `pixivShortLinkOf` 取待核 PID，跟随跳转后要求最终作品 PID 一致；读取器在 `src/server/wiring/startup-identity.js:100` 接线。

**红 → 绿**
- 逐项临时撤掉改法后，对应用例分别复现审核中的失败（F-01 提前绑定 `P 610`、F-02 `bound:[]`、F-03 未取图、F-04 短链零读取），恢复后 18/18 通过。
- 全仓 `node --test --test-concurrency=1`：2754 tests / 2753 pass / 0 fail / 1 skipped，退出码 0（`artifacts/closing-25/rem-r1-full-test.log`）。
- 审核定向五文件：36/36 通过。
- `CODE_COUNT=0`；四支校验器末行均 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。

**说明**
- 唯一测试侧登记变更：`tests/unit/platform/egress-whitelist.test.js` 增登 `src/server/wiring/startup-identity.js`（短链/候选图经唯一出网点）。
- 完整整改报告：`artifacts/closing-25/rem-r1.md`，末尾已按最高要求第 2—5 项逐条自证。
- 未提交 git。