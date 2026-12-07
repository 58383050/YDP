R3-01 与 R3-02 已整改并锁定红→绿证据，报告写入 `artifacts/closing-28/rem-r5.md`，未提交 git。

**改动**
- `src/server/identity/startup-discovery.js:87–94`（R3-01）：自动绑定前把该 UID 旧 `pending` 候选的证据经 `mergeEvidence` 合入绑定证据，统一转换 `local_work_candidate→local_work_author`，随后置 `confirmed`。
- `src/server/identity/startup-discovery.js:76–86`（R3-02）：冲突判定只取活跃 `pending`；`denied` 异账号不再阻断，`denied` 本账号仍阻断；同 UID 的 `pending` 行改从同一 `active` 列表取，不再用 `existing[0]`。
- `tests/integration/identity/1098-c28-link-arbitration.test.mjs:306`（C28-08）、`:337`（C28-09）新增两条回归用例。

**证据**
- 红态：`rem-r5-red.log` 两条 `not ok`，退出 1（绑定证据缺 `cross_link`；P/610 未绑定）。
- 绿态：定向 337/337 pass；全量 `2806 tests / 2805 pass / 0 fail / 1 skipped`，退出 0。
- 门禁：`CODE_COUNT=0`（1440 文件，最大 19,926 B）；四支校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` 退出 0。
- 归属快照：`modules=486 seq=274/1 missing=0 state=28`，仅 `startup-discovery.js` 字节数变化，导出/import/状态持有者不变。

报告已按最高要求第 2—5 项逐条自证。