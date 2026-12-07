**整改完成**
- `src/server/identity/startup-discovery.js:167`：`reconcileLinkCandidates` 增加 `autoBind` 闸门；`:314` 在 `result.retry` 为真时只落候选、不自动绑定，下一轮回链恢复后再仲裁。
- `src/server/identity/binding.js:178`：新增 `queueCandidate` 作为候选入队唯一入口；`:187` 的 `autoAssociate` weak 分支改为委托它。
- `src/server/identity/startup-discovery.js:188`：冲突/被抑制兜底改为 `queueCandidate` 并携带真实 `only.evidence`，不再以空证据绕过强度契约。
- 回归用例：`tests/integration/identity/1098-artist-links.test.mjs:202`（回链 retry 延迟绑定）、`:234`（冲突候选保留外链证据）。

**红→绿**
- 红：`11 tests / 9 pass / 2 fail`（`artifacts/closing-28/rem-r1-red.log`）。
- 绿：`11 tests / 11 pass / 0 fail`（`artifacts/closing-28/rem-r1-green.log`）。
- 邻域：identity `61/61`、platform `29/29` 全过。

**门禁**
- 全量：`tests 2777 / pass 2776 / fail 0 / skipped 1`（`rem-r1-full-test-r2.log`）。
- 单文件体积：`CODE_COUNT=0`（`binding.js 15,564 B`、`startup-discovery.js 14,204 B`）。
- 四校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`；快照 `modules=486 seq=274/1 missing=0 state=28`。
- 首次全量在无关的 `port-observer.test.js`（seq 239）出现 2 条负载偶发失败，单独复跑 `8/8` 通过，复跑全量 0 fail；两次日志均已保留。

报告已写入 `artifacts/closing-28/rem-r1.md`，含第 2—5 项逐条表态；未提交 git。