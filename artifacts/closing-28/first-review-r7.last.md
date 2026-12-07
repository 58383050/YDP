Review complete. Report written to `artifacts/closing-28/first-review-r7.md` (9,453 B).

**结论**
`CLOSING28_FIRST_R7: PASS`

**关键证据**
- R4-01 修复在 `src/server/identity/startup-discovery.js:87`：先提级本轮 `only.evidence`，再用 `mergeEvidence` 合入旧候选证据；旧 `local_work_candidate` 保持原等级。
- 新用例 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs:9` 绿态通过；用内存 hook 还原 r5 顺序后，同一用例实测 `actual: local_work_author`、退出 1，红态可复现。
- `review-r4` 原复现脚本现在退出 0：`after=[homepage_link, local_work_candidate]`、`state=pending_identity`、`inFetchScope=false`、无抓取任务。
- 定向 `338/338`；洁净全量 `2807 tests / 2806 pass / 0 fail / 1 skipped`；`CODE_COUNT=0`；四支校验器与需求包核查全 PASS；候选指纹前后一致（`9124b0fc…`）。

**非阻断观察**
- W-01：同一作品本轮重新核实时，绑定证据会同时保留 `local_work_author` 与 `local_work_candidate` 两条同 url 记录；下游只按 kind 判强度，当前无行为影响。
- W-02：全量首跑 `restore/809` 出现与本轮模块无关的 `database is not open` 拆除竞态，内层用例实际通过，单文件复跑 1/1，洁净全量 0 fail。