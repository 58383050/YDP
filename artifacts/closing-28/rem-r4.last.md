三项阻断已整改并写入 `artifacts/closing-28/rem-r4.md`，未提交 git。

- R2-01：`artist-existence.js:57` 返回记录 `id`，`artist-rename.js:36,76,83-88,128-133` 要求 Y/D 的 `present` 记录 UID 必须属于本画师已绑定账号，否则判 `record_uid_mismatch`。
- R2-02：`artist-record-links.js:39,43,64-65,109-111` 为开始标签增加 `closed` 状态，EOF 未闭合的 `<a ...` 不再产出外链。
- R2-03：删除 `reconcileLinkCandidates`，`startup-discovery.js:210-214` 用空 P 批次把无本地样本的链接发现接入同一 `reconcileSource`；denied 行与 `hasBindingRemoval` 解绑记录均不再自动绑定。

回归用例新增 5 条（含人工解绑补充用例），并修正 `946-r17` 中已失效的 `exact.id` 死字段断言。

门禁实跑：
- 全量 `node --test --test-concurrency=1`：`2804 tests / 2803 pass / 0 fail / 1 skipped`
- `CODE_COUNT=0`（1440 文件，最大 19,926 B）
- 四支校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`（`G=536`）
- `export-contract --seqs 1098`：`modules=486 seq=274/1 missing=0 state=28`

报告结论：`REM_R4: PASS`。