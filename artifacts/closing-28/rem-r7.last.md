R5-01 已整改并通过全部门禁。

**根因与改法**
- 根因：`startup-discovery.js:91–95`（r6）先提级本轮证据，再用 `mergeEvidence` 合并旧候选；去重键是 `kind + url`，同一作品以 `local_work_author` 与 `local_work_candidate` 两条一起写入 `binding_evidence`。
- 改法：新增模块私有 `promoteEvidence`（`src/server/identity/startup-discovery.js:24–34`，调用点 `:103`），以 `source + workId + url` 认定同一作品回链，旧 `local_work_candidate` 若与本轮已提升项同一标识则不再合入；其余旧证据（含本轮未再核实的候选）原样保留。

**红→绿证据**
- 新增用例 `tests/integration/identity/1098-c28-local-work-promotion.test.mjs:74–137`（R5-01）。
- 红态：实际得到 `[local_work_author, /artworks/61] + [local_work_candidate, /artworks/61]`，1 fail。
- 绿态：2/2 pass；既有 C28-10（未再核实的候选保持原等级）仍通过。
- 定向回归（review-r5 同口径）：339/339 pass。

**门禁**
- 全量 `node --test --test-concurrency=1`：2808 tests / 2807 pass / 0 fail / 1 skipped（跳过项为既有 B1 环境用例）。
- 体积：`CODE_COUNT=0`（1441 个代码文件）。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1980`。
- 需求包：`PASS_PACKAGE_CHECKS_ONLY`（G=536 files=102 zip_compared=true）；`git diff --check` 退出 0。

报告已写入 `artifacts/closing-28/rem-r7.md`（含第 2—5 项逐条自证与红绿实际输出），未提交 git。