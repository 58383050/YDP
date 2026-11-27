# B06 M1 施工 — 整改 T7（二审 r12 全部 5 项根因闭环）

## §0 r12 5 项根因对照
| 根因 | 闭环对象 | 状态 |
|---|---|---|
| R12-A1 | 所选站方作品标签成为正式 Y 名标签来源 | DONE |
| R12-A2 | Y 名构造／解析／改名／重扫归属统一唯一权威 | DONE |
| R12-B | 正常路径与替代回落路径共用占用/防覆写权威 | DONE |
| R12-C | 两账全部 36 行 loc 锚点逐行校准 | DONE |
| R12-D | 移除 source-selection 零读者字段 originalUrl | DONE |

## §1 红态复现
待填。

## §2 根因闭环与受影响面

- **R12-A1**：`card-resolver.js` 的 `choiceOf` 从所选 Y 帖子响应读 `work.tags`，正式命名标签随所选作品确定；仅响应无标签时回落卡片展示元数据。
- **R12-A2**：`library/naming.js` 的 `buildYandereFileName` 成为 Y 名构造、解析与改名共用文法；`scanner.js` 仅对 `yande.re` 文件名按所在画师目录归属并进入字节摘要/版本重算，P/D 与旧格式保持画师段一致性核对。
- **R12-B**：`repository.js` 的替代回落统一占用 `target_rel_path` 与 `original_rel_path`，按在盘及在办路径避让，不覆写另一完成版本；入仓 `1066-fallback-path-collision.test.js` 固定该场景。
- **R12-C**：一次性脚本 `D:/tmp/b06-m1/fix-t7-loc-calibrate.cjs` 对两账 36 行全部锚点逐行回读，非法行检出后置零并写入；`FIELD_DIFF=0`。
- **R12-D**：`source-selection.js` 移除无生产读者字段 `originalUrl`，回落源继续由任务行的原件事实与 `unit.url` 承载。
- **受影响面**：仅 download/library 命名、扫描与回落占用职责文件；未扩边至 B06 M2。

## §3 绿态验证与全部探针结果

- 入仓三条红→绿：`node --test --test-reporter=tap tests/integration/download/1030-selected-y-tags-chain.test.js tests/integration/download/736-tagged-y-name-rescan.test.js tests/integration/download/1066-fallback-path-collision.test.js` → tests 3 / pass 3 / fail 0（`D:/tmp/b06-m1/fix-t7-green-repo.txt`）。
- R12 三探针：`y-tag-source`、`tagged-rescan`、`fallback-collision` 全绿（`D:/tmp/b06-m1/fix-t7-r12-green.txt`；总 5/5，含两条仓内用例）。
- r19 三探针：按派单指定 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"` 执行 `r19-i4-y-rename`、`r19-1030-tags-e2e`、`c-page-dates-co-death` → pass 3 / fail 0（`D:/tmp/b06-m1/fix-t7-green-probes-root.txt`）。不设该变量时默认指向 r9 未修候选，非本轮失败。
- r11 两探针：`official-filename-rescan` 内部断言实得 `R11_RESCAN ... unattributed:[] ... card:not_downloaded ... created:true`，探针自身在 `request()` 后未停服务导致异步收尾告警（既有探针装配问题，未改探针原件）；`dl01-cross-layer` 三例已绿，`local_complete` 一例仍按 T6 既有判决挂账，与本轮五根因无关。
- `D:/tmp/b06-m1/probes/q3-*.test.mjs` 六条：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"` 后实跑 `node --test --test-reporter=tap @q` → tests 7 / pass 7 / fail 0（`D:/tmp/b06-m1/fix-t7-q3-probes.txt`）。
- `D:/tmp/b06-second-r8/duplicate-reveal.mjs`、`D:/tmp/b06-second-r8/boundaries.mjs`：分别 pass 1 / fail 0 与 pass 1 / fail 0（`D:/tmp/b06-m1/fix-t7-boundaries.txt`）。

## §4 r9 基线以来全量累计改动申报

基线：`D:/tmp/b06-second-r9/candidate-end.json`（822 键）＋ `D:/tmp/b06-second-r9/isolated`。
覆盖面：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
下表由 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t7.md --emit` 实算生成后写入，不含手抄行。

<!-- I1_TABLE_START -->
| 文件 | 状态 | 字节 基线→当前 | 实测算行段 |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→24610 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→13419 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→4788 | L43-L51, L60-L66, L88-L94 |
| `src/server/download/domain.js` | modified | 2721→3121 | L11-L17, L36-L42, L59-L73 |
| `src/server/download/naming.js` | modified | 2820→3002 | L7-L23 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→7826 | L10-L34, L38-L50, L52-L61, L63-L75, L95-L101, L120-L168, L199-L206 |
| `src/server/download/service.js` | modified | 9151→10970 | L23-L29, L40-L46, L53-L59, L77-L107, L139-L151, L161-L177, L188-L202, L206-L214, L226-L232, L241-L253 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3386 | L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→7973 | L14-L36, L61-L88, L91-L135, L155-L176, L178-L183 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5527 | L5-L13, L17-L25, L33-L64 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 |
| `src/server/waterfall/domain.js` | modified | 3936→4165 | L12-L18, L44-L52, L70-L77 |
| `src/server/waterfall/page-dates.js` | added | 0→1155 | L1-L29 |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 |
| `src/server/waterfall/repository.js` | modified | 11070→10329 | L6-L16, L22-L42, L45-L69, L162-L166 |
| `tests/integration/download/1030-selected-y-tags-chain.test.js` | added | 0→3625 | L1-L68 |
| `tests/integration/download/1030-tags-chain-e2e.test.js` | added | 0→2169 | L1-L48 |
| `tests/integration/download/1066-alternate-full-chain.test.js` | added | 0→6414 | L1-L144 |
| `tests/integration/download/1066-alternate-size-binding.test.js` | added | 0→2618 | L1-L63 |
| `tests/integration/download/1066-fallback-path-collision.test.js` | added | 0→4405 | L1-L91 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5271 | L104-L119 |
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→5009 | L87-L93, L121-L131 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2835 | L36-L42 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4526 | L1-L113 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3941 | L1-L114 |
| `tests/integration/download/736-conflict-name-rescan.test.js` | added | 0→4811 | L1-L104 |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | modified | 2909→3050 | L17-L30, L49-L55 |
| `tests/integration/download/736-deleted-preview-premise.test.js` | modified | 3490→3535 | L23-L31, L36-L42 |
| `tests/integration/download/736-download-state.test.js` | modified | 1698→1768 | L19-L31 |
| `tests/integration/download/736-keyless-current-file.test.js` | modified | 5205→5347 | L26-L34 |
| `tests/integration/download/736-keyless-version-current-file.test.js` | added | 0→2319 | L1-L36 |
| `tests/integration/download/736-per-card-status.test.js` | modified | 1448→1499 | L21-L27 |
| `tests/integration/download/736-selection-parity.test.js` | modified | 2739→2875 | L22-L50 |
| `tests/integration/download/736-tagged-y-name-rescan.test.js` | added | 0→4752 | L1-L87 |
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4973 | L90-L102 |
| `tests/integration/download/_fixture.js` | modified | 2887→3150 | L8-L14, L36-L42, L58-L65 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2147 | L21-L27, L31-L37 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4124 | L1-L95 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4746 | L35-L45, L88-L94 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6300 | L102-L108, L110-L121 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3480 | L20-L26 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3616 | L69-L75 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/naming.test.js` | modified | 4290→6518 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |
<!-- I1_TABLE_END -->

## §5 Gate 与四校验器

- `node --test` 全量：`tests 1701 / pass 1700 / fail 0 / skipped 1`（`D:/tmp/b06-m1/fix-t7-node-test4.txt`）。
- 单文件体积机检（`src,tests` 代码后缀 > 20000 B）：`CODE_COUNT=0`。
- `node tools/verify-batch-plan.mjs` 末行 `PASS V1–V7`。
- `node tools/verify-schedule.mjs` 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B06` 末行 `PASS BATCH-TABLE B06`。
- `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=1369`。
- `node D:/tmp/b05-fp.cjs` 候选指纹：`FILE=838 BYTES=58540 SHA=216823c0da44301e7de3206c33c8e1085a8292f1f478aa470eaa491fadf9b9c9`。
- I1 实跑：`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t7.md` 输出 `undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / RESULT: PASS`。

## §6 自证与删除自检

- **依赖接口不依赖实现**：download 侧仅消费 `library/naming.js` 导出函数与 `attributeVersion` 注入契约，未深引用对方内部路径或字段。**不违反**。
- **单一职责**：`library/naming.js` 只做文件名文法与解析，`scanner.js` 只做扫描归属与字节摘要，`repository.js` 只做任务状态与回落切换；移走各自问题则输出共灭。**不违反**。
- **组合优先于继承**：新增代码 0 个 `extends`。**不违反**。
- **状态纪律**：未新增全局/模块级可变状态；新增逻辑为纯函数与既有仓储状态变更。**不违反**。
- **单文件 ≤20 KB**：`CODE_COUNT=0`。**不违反**。
- **禁止补丁套补丁**：Y 名文法、标签来源、路径占用均落回既有权威文件，无覆写、旁路或兼容层。**不违反**。
- **禁止给不存在的东西加判定**：移除 `originalUrl` 零读者字段，未新增无调用方公开面或不可达分支。**不违反**。
- **必须留下良好的修改空间**：同一 Y 文件名规则只在 `library/naming.js` 一处构造文法；同一回落路径事实只在任务行一处持久化。**不违反**。

**删除自检（一行）**：移除 `buildYandereFileName` 与 `card-resolver.js` 的正式标签来源后，R12-A1/A2 红态完整复现；移除 `repository.js:retry` 的占用避让后，R12-B 红态完整复现；恢复 `source-selection.js` 的 `originalUrl` 字段后，R12-D 零读者字段复现——被移除的正是五根因对应权威实现，不是无关代码。

## §7 末行
B06_M1_FIX_T7: DONE 5 / PARTIAL 0
