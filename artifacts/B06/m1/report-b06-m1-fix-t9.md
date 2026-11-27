# B06 M1 施工 — 整改 T9 报告

## 0 B06-01 对照

一审全量 r23（`artifacts/B06/review/B06-m1-build-first-r23.md`）判 `PASS 14 / FAIL 1`，唯一阻断为 B06-01：原 `src/server/download/occupancy.js:5` 导出 `freeNameOf`，实扫 `rg -n 'freeNameOf|occupancy' src tests` 仅命中该文件自身 1 行，`IMPORTERS=0`；而目标路径占用事实的权威实现在 `src/server/download/service.js` 的 `takenNamesOf` + `targetPathFor`，由 `src/server/download/runner.js:13,48` 消费。原模块既无生产读者也无测试读者，是同一事实的第二份纯函数表示。

本轮闭环目标：删除零读者模块，使目标路径占用在仓内只有一份权威实现；既有 36 行账目与 `loc`、六条 Q3 探针、r13 回落探针保持绿态。

## 1 红态复现

处理前实跑（原文件尚在）：

```text
$ rg -n 'freeNameOf|occupancy' src tests
src\server\download\occupancy.js:5:export function freeNameOf({ relPath, diskNames = [], taskPaths = [], libraryPaths = [] }) {
```

新增回归用例 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 的红态：

```text
$ node --test --test-reporter=tap artifacts/B06/m1/occupancy-zero-reader.test.mjs
not ok 1 - B06-01 / occupancy / 目标路径占用只有 service.js 一份权威，无零调用公开面
# tests 1 / # pass 0 / # fail 1
error: 残留重复表示或零读者模块：
src\server\download\occupancy.js:5:export function freeNameOf(...)
```

## 2 闭环说明

删除 `src/server/download/occupancy.js`，只保留服务层已有真实读者的 `takenNamesOf` + `targetPathFor` 作为唯一权威。没有覆写、兼容层或迁移补丁，不改服务层与执行层调用关系，不新增任何公开面或校验分支。

回归用例先红后绿：保留原模块时断言失败，删除后断言通过；用例同时断言 `service.js` 保留两个权威函数、`runner.js` 仍消费 `targetPathFor`，避免「为过测试而删掉功能」。

## 3 绿态验证

```text
$ rg -n 'freeNameOf|occupancy' src tests
(no output; exit 1 = no match)

$ node --test --test-reporter=tap artifacts/B06/m1/occupancy-zero-reader.test.mjs
ok 1 - B06-01 / occupancy / 目标路径占用只有 service.js 一份权威，无零调用公开面
# tests 1 / # pass 1 / # fail 0
```

六条 Q3 探针 + r13 回落/命名/消费面探针（`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：

```text
ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete
ok 2 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版
ok 3 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态
ok 4 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务
ok 5 - Q3-4 / 735 / 已准入双无键新版：任务数与在盘文件数各 2
ok 6 - Q3-5 / 736 / 已准入新版而本地只有旧原图：三消费者字节对账
ok 7 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费
ok 8 - R12: disproved download alternative cannot overwrite another version
ok 9 - consumed service entry points work without the three test-facing return keys
ok 10 - rename followed by rescan must retain Y identity for deduplicated no-tag files and preserve genuine numeric-suffix tags
# tests 10 / # pass 10 / # fail 0 / # skipped 0
```

36 行账目与 `loc` 未改：删除对象在 r23 的 36 行 `loc` 中无引用，`artifacts/B06/fill.json` 与 `artifacts/B06/m1/rows-b06-all.csv` 保持原样，全量测试覆盖其全部证据文件。

## 4 全量 I1 累计申报

自 `D:/tmp/b06-second-r9/candidate-end.json` 起，经 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t9.md --emit` 实算生成；下表为候选面全部差异文件的完整累计表。`occupancy.js` 为 r9 以来新增后被本轮删除，删除后不再是候选差异文件，故不在表中。

| 文件 | 状态 | 字节 | 覆盖行 |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→23933 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12742 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→4788 | L43-L51, L60-L66, L88-L94 |
| `src/server/download/domain.js` | modified | 2721→3121 | L11-L17, L36-L42, L59-L73 |
| `src/server/download/naming.js` | modified | 2820→3059 | L1-L57 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→1979 | L1-L6, L10-L16, L42-L52 |
| `src/server/download/service.js` | modified | 9151→11319 | L23-L29, L40-L46, L53-L63, L80-L110, L125-L135, L137-L160, L163-L169, L171-L187, L199-L213, L217-L225, L237-L243, L252-L264, L274-L284 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3386 | L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→8231 | L1-L187 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5556 | L1-L114 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 |
| `src/server/waterfall/domain.js` | modified | 3936→4165 | L12-L18, L44-L52, L70-L77 |
| `src/server/waterfall/page-dates.js` | added | 0→1155 | L1-L29 |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 |
| `src/server/waterfall/repository.js` | modified | 11070→10329 | L6-L16, L22-L42, L45-L69, L162-L166 |
| `tests/integration/download/1030-selected-y-tags-chain.test.js` | added | 0→3625 | L1-L68 |
| `tests/integration/download/1030-tags-chain-e2e.test.js` | added | 0→2169 | L1-L48 |
| `tests/integration/download/1066-alternate-full-chain.test.js` | added | 0→6398 | L1-L144 |
| `tests/integration/download/1066-alternate-size-binding.test.js` | added | 0→2610 | L1-L63 |
| `tests/integration/download/1066-fallback-occupied-library.test.js` | added | 0→6911 | L1-L124 |
| `tests/integration/download/1066-fallback-path-collision.test.js` | added | 0→4405 | L1-L91 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5271 | L104-L119 |
| `tests/integration/download/588-redownload-triggers.test.js` | modified | 4987→4967 | L60-L65 |
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→4989 | L55-L60, L86-L92, L120-L130 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/719-removal-terminates.test.js` | modified | 1607→1609 | L12-L18, L21-L27 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2853 | L29-L46 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4527 | L1-L113 |
| `tests/integration/download/726-card-content-key.test.js` | modified | 4988→4968 | L89-L94 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3942 | L1-L114 |
| `tests/integration/download/728-queue-content-identity.test.js` | modified | 2244→2245 | L28-L34 |
| `tests/integration/download/736-conflict-name-rescan.test.js` | added | 0→4812 | L1-L104 |
| `tests/integration/download/736-current-version-preview-only.test.js` | modified | 4039→4040 | L47-L53 |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | modified | 2909→3050 | L17-L30, L49-L55 |
| `tests/integration/download/736-deleted-preview-premise.test.js` | modified | 3490→3535 | L23-L31, L36-L42 |
| `tests/integration/download/736-download-state.test.js` | modified | 1698→1768 | L19-L31 |
| `tests/integration/download/736-keyless-current-file.test.js` | modified | 5205→5348 | L26-L34, L73-L79 |
| `tests/integration/download/736-keyless-version-current-file.test.js` | added | 0→2319 | L1-L36 |
| `tests/integration/download/736-per-card-status.test.js` | modified | 1448→1499 | L21-L27 |
| `tests/integration/download/736-selection-parity.test.js` | modified | 2739→2875 | L22-L50 |
| `tests/integration/download/736-tagged-y-name-rescan.test.js` | added | 0→4753 | L1-L87 |
| `tests/integration/download/736-versioned-current-file.test.js` | modified | 6368→6369 | L55-L61 |
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4957 | L1-L4, L31-L42, L54-L60, L67-L73, L90-L102 |
| `tests/integration/download/_fixture.js` | modified | 2887→3609 | L8-L14, L36-L44, L60-L95 |
| `tests/integration/library/1030-y-rename-roundtrip.test.js` | added | 0→1744 | L1-L27 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2149 | L21-L27, L31-L44 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4124 | L1-L95 |
| `tests/unit/download/1031-infinite-retry-no-pause.test.js` | modified | 1934→1936 | L26-L32, L40-L46 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4747 | L35-L45, L82-L94 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6301 | L95-L108, L110-L121 |
| `tests/unit/download/1070-unfinished-resume.test.js` | modified | 2300→2304 | L25-L42 |
| `tests/unit/download/708-explicit-click-only.test.js` | modified | 944→947 | L5-L20 |
| `tests/unit/download/708-platform-identity.test.js` | modified | 1677→1680 | L31-L43 |
| `tests/unit/download/709-cluster-single-member.test.js` | modified | 884→885 | L5-L11 |
| `tests/unit/download/710-local-complete-skip.test.js` | modified | 845→846 | L9-L15 |
| `tests/unit/download/711-pixiv-page-unit.test.js` | modified | 782→783 | L5-L11 |
| `tests/unit/download/712-no-batch-download.test.js` | modified | 796→797 | L14-L20 |
| `tests/unit/download/712-single-batch-gate.test.js` | modified | 566→567 | L6-L12 |
| `tests/unit/download/713-parallel-independent.test.js` | modified | 881→884 | L6-L13, L16-L20 |
| `tests/unit/download/714-continuous-retry.test.js` | modified | 992→993 | L8-L14 |
| `tests/unit/download/715-restart-resume.test.js` | modified | 1228→1231 | L5-L17 |
| `tests/unit/download/716-original-format.test.js` | modified | 1249→1251 | L8-L14, L16-L22 |
| `tests/unit/download/717-panel-progress.test.js` | modified | 1182→1183 | L12-L18 |
| `tests/unit/download/717-task-status-authority.test.js` | modified | 1298→1299 | L9-L15 |
| `tests/unit/download/718-completed-history.test.js` | modified | 1223→1224 | L6-L12 |
| `tests/unit/download/719-remove-artist-terminates.test.js` | modified | 1223→1225 | L6-L13 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3482 | L20-L26, L56-L67 |
| `tests/unit/download/720-obtained-size-admission.test.js` | modified | 2901→2904 | L26-L32, L49-L55, L64-L70 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3634 | L63-L75, L79-L85 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 |
| `tests/unit/download/721-real-original-skip.test.js` | modified | 1565→1567 | L19-L25, L31-L37 |
| `tests/unit/download/722-no-automatic-corruption-handling.test.js` | modified | 1397→1399 | L14-L27 |
| `tests/unit/download/723-single-valid-task.test.js` | modified | 1821→1826 | L9-L23, L33-L42 |
| `tests/unit/download/724-single-progress-panel.test.js` | modified | 1308→1310 | L5-L12 |
| `tests/unit/download/725-auto-retry-only.test.js` | modified | 1276→1277 | L23-L29 |
| `tests/unit/download/726-shared-content-status.test.js` | modified | 2855→2860 | L22-L32, L50-L60, L71-L77 |
| `tests/unit/download/728-queue-dedupe.test.js` | modified | 1987→1991 | L5-L14, L26-L33 |
| `tests/unit/download/729-restart-keeps-success.test.js` | modified | 1848→1851 | L8-L15, L28-L34 |
| `tests/unit/download/730-restart-from-scratch.test.js` | modified | 1707→1708 | L20-L26 |
| `tests/unit/download/731-wait-network-recovery.test.js` | modified | 1388→1390 | L18-L24, L26-L32 |
| `tests/unit/download/732-background-progress.test.js` | modified | 1772→1774 | L7-L13, L17-L23 |
| `tests/unit/download/733-panel-history-visible.test.js` | modified | 2710→2712 | L13-L20 |
| `tests/unit/download/734-queue-order-infinite-retry.test.js` | modified | 2848→2853 | L24-L36, L60-L66 |
| `tests/unit/download/735-skip-without-copy.test.js` | modified | 2913→2915 | L35-L41, L54-L60 |
| `tests/unit/download/737-no-pause-resume-retry.test.js` | modified | 3147→3151 | L38-L47, L51-L57, L61-L67 |
| `tests/unit/download/739-session-history.test.js` | modified | 2755→2758 | L20-L33 |
| `tests/unit/download/_fixture.js` | modified | 3354→3742 | L54-L61, L67-L91, L98-L104, L113-L117 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/naming.test.js` | modified | 4290→6518 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

## 5 Gate 与四校验器

```text
$ node --test --test-reporter=tap
# tests 1704
# pass 1703
# fail 0
# skipped 1

$CODE_COUNT=0   # Get-ChildItem src,tests -Recurse -File -Include <pre-commit 扩展名> | Where-Object { $_.Length -gt 20000 }

$ node tools/verify-batch-plan.mjs     → PASS V1–V7
$ node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B06 → PASS BATCH-TABLE B06
$ node tools/verify-readers.mjs        → PASS ZERO-READER keys=1367

$ node D:/tmp/b05-fp.cjs
FILE=840 BYTES=58718
SHA=7751f0c7562f7769d269a386e0b43e9e168a95c540c8c86b2b5a4d0daba47ac2
```

I1 累计一致性（§4 表经 `--emit` 实算生成，原样回读）：

```text
actual=113
declared=113
undeclared=0
extra_declared=0
size_mismatch=0
uncovered_hunks=0
no_iso=2
NO_ISO artifacts/B06/fill.json
NO_ISO artifacts/B06/m1/rows-b06-all.csv
RESULT: PASS
```

## 6 自证与删除自检

- 第 2 项（模块化）：本轮只删除零读者纯函数模块，没有新增 `extends`、没有新增跨模块依赖或状态；唯一权威 `service.js#targetPathFor` 仍由 `runner.js` 按注入边界消费，领域逻辑可脱离 UI 测试。无超限代码文件。
- 第 3 项（禁止补丁套补丁）：删除重复表示，没有新增覆写、旁路或兼容层；原有单一权威未被改写。
- 第 4 项（禁止给不存在的东西加判定、校验）：删除的是无调用方公开面；新增回归用例只做静态读者/权威存在性断言，不向产品注入任何新公开面或不可达分支。
- 第 5 项（良好修改空间）：目标路径占用只保留一处代码事实，修改占用规则只需改 `service.js`；账目与证据未重复写入多份。
- 删除自检：删除 `occupancy.js` 后，其自身零读者、36 行 `loc` 未引用、六条 Q3 探针与 r13 回落探针 10/10 全绿、全量 1704 条 0 fail，证明它既非功能根因也不可修复任何症状；`service.js#targetPathFor` 保留且被 `runner.js` 消费，权威共灭关系成立。

## 7 末行

B06_M1_FIX_T9: DONE 1 / PARTIAL 0
