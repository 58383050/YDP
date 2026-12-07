一审 r6 完成，结论为 **PASS**，报告写入 `artifacts/closing-28/first-review-r6.md`。

**核心结论**
- **R3-01 已关闭**：`startup-discovery.js:87–94` 将同 UID 待审候选的旧证据经 `mergeEvidence` 合入绑定。C28-08 用例断言绑定证据同时含 `cross_link` 与 `homepage_link`；独立复现实得 `[["610",["cross_link","homepage_link"]]]`、候选 `confirmed`。
- **R3-02 已关闭**：`startup-discovery.js:76–86` 只让活跃 `pending` 参与冲突判定，`denied` 仅阻止同 UID。C28-09 下 P/611 被否认时 P/610 正常自动绑定；独立复现同时验证「同 UID 否认仍阻断」和「异账号 pending 仍阻断」。
- **红态敏感性**：在进程内把仲裁段替换为 r4 逻辑后，C28-08 丢失 `cross_link`、C28-09 无 P 绑定，两条断言均失败，证明新用例确实覆盖原缺陷。

**门禁**
- 定向 `337/337` 通过；洁净全量 `2806 tests / 2805 pass / 0 fail / 1 skipped`，退出 0。
- `CODE_COUNT=0`（1440 文件，最大 19,926 B）；四支校验器全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`（G=536）。
- 18 个候选文件指纹 `fb9c4afe…158cf9` 验证前后一致；`startup-discovery.js` 的 exports/imports/stateHolders 与 r4 快照一致，仅字节数 15,458→16,227。

**如实记录**：首次全量与 `verify-readers` 并行时出现 1 条无关的下载测试拆除竞态（`736-tagged-y-name-rescan.test.js:31`，`Download did not complete`）；单文件复跑 1/1 通过，无并发洁净全量复跑 0 fail，报告已记录该过程。另列 3 条非阻断观察（W-01 内联去重、W-02 `known` Map 顺序依赖、W-03 1098 行记账待收口同步）。