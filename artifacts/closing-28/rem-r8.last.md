R6-01 已整改完成，红→绿用例锁定，全部门禁通过，未提交 git。

**根因与改法**
- 根因：`startup-discovery.js` 按 `source/workId/url` 清理旧候选，而 `binding.js` 的 `mergeEvidence` 按 `kind/url` 去重；Y/71 与 Y/72 共用 P/61 时，Y/72 的 `local_work_author` 被同 `kind+url` 的 Y/71 顶掉，旧候选又已被删除。
- 改法：`src/server/identity/binding.js:177` 新增私有 `evidenceIdentity`（作品回链＝`source+workId+url`，其余＝`kind+url`），`mergeEvidence` 统一按它去重；`src/server/identity/startup-discovery.js:27` 的 `promoteEvidence` 改为“提升后放前 + `mergeEvidence`”，删掉第二套身份键。

**回归用例**
- 新增 `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs`：第一轮 Y/72→P/61 留待审；第二轮 Y/71、Y/72 同指 P/61、Y/73 指 P/62 自动绑定后，`binding_evidence` 同时保留三条 `local_work_author`（Y/71、Y/72、Y/73），`local_work_candidate` 为零，且 P/61 只请求一次。
- 红态（进程内还原旧 `mergeEvidence`）`fail 1`，绿态 3/3 通过；R5-01、C28-10 行为不变。

**门禁**
- 定向回归 340/340；全量 `node --test --test-concurrency=1`：2809 tests / 2808 pass / **0 fail** / 1 skipped（与 r6 同一端口环境跳过项）。
- `CODE_TOTAL=1442 CODE_COUNT=0`；`binding.js` 17,071 B、`startup-discovery.js` 16,710 B、新用例 3,189 B。
- 四支校验器 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` 退出 0；归属快照 `modules=486 seq=274/1 missing=0 state=28`。

报告写在 `artifacts/closing-28/rem-r8.md`，含五项逐条自证与 `CLOSING28_REMEDIATION_R8: READY_FOR_REVIEW`。