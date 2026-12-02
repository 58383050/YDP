# CLOSING-1 r5 增量复核

基线为 `artifacts/closing-1/review-r4.md`，候选 HEAD 为 `764d28003993ad89378434962b83891b2ab23121`。按 `REVIEW.md` §4.2 核 F-01、本轮 Diff 的直接消费方及派单门禁。

## F-01 已闭合

| 独立验证 | Y 实测 | D 实测 |
| --- | --- | --- |
| `Get-Content -Raw -Encoding utf8 D:/tmp/closing1-audit-r3-rename.mjs \| node --input-type=module` | PATCH 200，UID `41`，显示名 `artist_b`，请求 `/post.json?tags=artist_a`，SQLite 仅写入画师 1 的 PID `141` | PATCH 200，UID `41`，显示名 `artist_b`，请求 `/posts.json?tags=artist_a`，SQLite 仅写入画师 1 的 PID `141` |
| `review-r4.md:13` 的人工 `POST /api/accounts` 探针，另显式打印空标签与绑定证据 | POST 200，UID `41`，显示名 `artist_b`，`catalogTag:null`、`bindingEvidence:[]`，请求 `/post.json?tags=41`，SQLite 无作品归属 | POST 200，UID `41`，显示名 `artist_b`，`catalogTag:null`、`bindingEvidence:[]`，请求 `/posts.json?tags=41`，SQLite 无作品归属 |

两探针均退出 0。`src/server/identity/input-resolve.js:217` 从 Artist API 结果记录站点标签。`src/server/identity/routes.js:50` 的人工绑定入口单独接收 UID 和显示名。`src/server/identity/repository.js:13` 为账户读面和绑定事件共用标签提取，正常抓取和绑定补捞均由 `src/server/platform/works/record-fetcher.js:83` 生成查询。611 集成用例同时覆盖两种绑定的抓取与补捞。835 与 1046 用例验证多画师候选仍需人工确认，三个候选读面场景共用 `src/server/identity/candidate-reads.js:2` 的证据投影。

指定五个文件用同一次 `node --test --test-concurrency=1 --test-reporter=spec` 复跑，**18 通过、0 失败、0 跳过**。文件为 `tests/integration/crawl/611-normal-visit-tags.test.mjs`、`tests/unit/b12/835-input-kinds.test.mjs`、`tests/unit/b12/835-multi-candidate.test.mjs`、`tests/integration/notifications/1046-binding-candidate-view.test.js`、`tests/integration/identity/routes.test.js`。

## 结构与门禁

- 本轮五个产品模块的 Diff 仅新增 `identify.js` → `candidate-reads.js` 一条模块依赖边。对照 r4 审核快照核实没有返回路径。`candidateView` 的调用方是识别端点和通知候选装配，两者通过导出函数读取候选投影。本轮新增逻辑均为函数内处理，状态登记仍为 21 项，未见新增未登记状态持有者或 `extends`。
- `src/`、`tests/`、`tools/` 按钩子代码后缀扫描，`ACTIVE_CODE_FILES=1368 CODE_COUNT=0 MAIN_BYTES=19869`。更宽的跟踪及未忽略文件扫描仍为 `REPO_CODE_COUNT=7`，路径与整改报告一致，均在本轮门禁统计范围外。`git diff --check` 退出 0，暂存区为空。
- `verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B04`、`verify-readers.mjs` 均退出 0，末行依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1857`。
- `export-contract.mjs --seqs 74,199,611,629,1033,1053-1054` 在内存接收快照，输出 `modules=454 seq=261/7 missing=0 state=21`。SHA-256 `3524f0758436088a0f6c042aadd7729d9414e62e663dab1994cc6deb3f2d1fdc`，与 r4 整改快照逐字节一致。
- 读取派单提供的 `D:/tmp/r275-closing1-rem-r4-full.log`，末尾为 **2620 项、2619 通过、0 失败、1 跳过**。本轮独立试跑范围为上述五个文件。

`closed=1/1 fail=0`

CLOSING1_AUDIT_R5: PASS
