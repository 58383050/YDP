**整改结果**
R4-01 已修复，红→绿用例已锁定，未提交 git。

- `src/server/identity/startup-discovery.js:87`：只把本轮 `only.evidence` 的 `local_work_candidate` 转为 `local_work_author`，随后才用既有 `mergeEvidence` 合入旧 `pending` 证据；旧候选的历史作品证据保持原 `kind`，不再被主页外链核验连带提级。
- `tests/integration/identity/1098-c28-local-work-promotion.test.mjs:9`：新增 `C28-10`，复现“首轮产生候选、次轮仅主页外链核验”的两轮启动，断言绑定证据为 `homepage_link`＋`local_work_candidate`，画师保持 `pending_identity`、无抓取集合与任务。
- 同类排查：`local_work_candidate → local_work_author` 转换点全仓仅此一处；`binding.js:105–108` 只读取 `kind`，无第二处需改。

**验证**
- 红态：`expected ['homepage_link','local_work_candidate']` / `actual [...,'local_work_author']`，1 fail（`rem-r6-red.log`）。
- 绿态：单用例 1/1；定向回归 338/338。
- 全量：`tests=2807 pass=2806 fail=0 skipped=1`。
- `CODE_COUNT=0`（1441 个代码文件）；四支校验器 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- 归属快照：`modules=486 seq=274/1 missing=0 state=28`；相对 r5 仅 `startup-discovery.js` 字节 16,227→16,323，`exports`/`imports`/`stateHolders` 完全一致。

完整报告与第 2—5 项逐条自证见 `artifacts/closing-28/rem-r6.md`。