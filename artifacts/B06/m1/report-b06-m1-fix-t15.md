# B06 M1 整改 T15 交付报告

## 0 依据与根因对照

- 依据：二审 r17（`artifacts/B06/review/B06-m1-build-second-r17.md` §5）及用户 2026-11-26 裁定：忽略 r17 根因 1，仅彻底整治根因 2（生产接口残留的测试专用入参 `explicitClick`、`convertTo`、`maxId`）。
- 清除前生产残余位置（均已删除）：
  1. `src/server/download/admission.js:19-23`：`if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` 与 `if (input.convertTo != null && ...) return { created: false, reason: 'format_conversion_not_allowed' };`。
  2. `src/server/download/service.js:149`：`resolveCardUnit` 返回体中的 `explicitClick: true`。
  3. `src/server/platform/works/versions.js:67-79,86-98`：`versionIdBefore` 与 `versionIdOfResponse` 的 `maxId` 参数及 `maxId == null || version.id <= maxId` 过滤分支。
  4. `tests/integration/download/_fixture.js:54,62,80`：`requestVersionId` 与 `maxId: requestVersionId` 传参。

## 1 红态复现（清除前）

- r17 §5 实测：`admitDownload` 的 `explicitClick`、`convertTo` 两条拒绝分支在生产中唯一调用方 `download/service.js:138-150,161-172` 始终生成 `explicitClick:true`、从不传 `convertTo`，无法由正式 HTTP/服务请求触发，仅由 `tests/unit/download/708-explicit-click-only.test.js:9,13` 与 `tests/unit/download/716-original-format.test.js:12-14` 直接调用触发。
- `createVersions` 返回方法 `versionIdBefore`、`versionIdOfResponse` 的 `maxId` 在生产三处调用 `download/domain.js:54,56,63` 均不传 cutoff，唯一实传位于 `tests/integration/download/_fixture.js:80` 的 `maxId: requestVersionId`。

## 2 闭环改动

- `src/server/download/admission.js`：移除 `explicitClick` 与 `convertTo` 两条测试专用入参判定，保留真实格式一致校验（`ext === '' || extOf(input.targetRelPath) !== ext` → `format_mismatch`）、站方命名校验与 `localComplete` 判定。
- `src/server/download/service.js`：移除 `resolveCardUnit` 中 `explicitClick: true`。
- `src/server/platform/works/versions.js`：移除 `versionIdBefore` 与 `versionIdOfResponse` 的 `maxId` 参数及过滤逻辑。
- `tests/integration/download/_fixture.js`：移除 `requestVersionId` 与 `maxId: requestVersionId`，`versionIdOf` 统一按生产 `domain.js` 口径调用 `versions.versionIdBefore({ workId, source, sourcePid, pageKey })`。
- `tests/unit/download/708-explicit-click-only.test.js`：改为通过真实生产路由 `GET /api/waterfall`（`createWaterfallRoutes` + `createWaterfallDomain`）与 `POST /api/download/request`（`createDownloadRoutes`）验证浏览瀑布流不落任何任务、仅显式单卡点击建立对应任务、未命中卡片返回 400 `card_source_unavailable`。
- `tests/unit/download/716-original-format.test.js`：改为通过真实生产 `POST /api/download/request` + worker 执行验证 PNG/WEBP 原格式字节原样落盘与历史读面 `ext` 保持，以及 `admitDownload` 对扩展名不符（`.webp` vs `ext: 'png'`）返回 `format_mismatch`。
- 其余受影响测试与夹具（`tests/unit/download/_fixture.js`、`708-platform-identity.test.js`、`1030-site-naming.test.js`、`712-single-batch-gate.test.js`、`712-no-batch-download.test.js`、`tests/integration/download/708-card-payload.test.js`、`712-batch-route.test.js`、`728-queue-content-identity.test.js`）：清理所有 `explicitClick: true`。
- `artifacts/B06/fill.json` 与 `artifacts/B06/m1/rows-b06-all.csv`：全部 36 行 `loc` 同步校准，`ROWS=36 FIELD_DIFF=0 LOC_BAD=0`。

## 3 绿态验证

- 708/716 定向复跑：
  ```
  node --test tests/unit/download/708-explicit-click-only.test.js tests/unit/download/716-original-format.test.js
  EXIT=0
  # tests 2 # pass 2 # fail 0
  ```
- 删除自检：
  ```
  rg -n "explicitClick|convertTo|maxId|explicit_click_required|format_conversion_not_allowed|requestVersionId" src tests
  RG_EXIT=1 (0 hits)
  ```

## 4 全量 I1 累计申报

以下为 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t15.md --emit` 实算生成的累计表（`D:/tmp/b06-second-r9/candidate-end.json` 以来全部差异文件，共 121 条）：

| path | status | bytes | covered |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→23649 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12421 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→1927 | L16-L22, L28-L34, L45-L51 |
| `src/server/download/card-resolver.js` | modified | 4575→5507 | L19-L29, L36-L65, L74-L80, L93-L111, L114-L124 |
| `src/server/download/domain.js` | modified | 2721→3719 | L1-L8, L12-L18, L37-L46, L50-L89 |
| `src/server/download/naming.js` | modified | 2820→3042 | L1-L57 |
| `src/server/download/occupancy.js` | added | 0→1586 | L1-L36 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→2155 | L1-L6, L10-L16, L21-L27, L32-L38, L41-L55, L62-L71 |
| `src/server/download/service.js` | modified | 9151→8649 | L1-L4, L6-L15, L21-L27, L38-L63, L77-L123, L129-L135, L141-L151, L160-L166, L172-L191, L195-L211 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3379 | L3-L9, L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/download/worker.js` | added | 0→1735 | L1-L53 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→8557 | L1-L196 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5556 | L1-L114 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→6155 | L5-L32, L57-L129 |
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
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5295 | L87-L93, L104-L119 |
| `tests/integration/download/1066-response-bound-version-race.test.js` | added | 0→4280 | L1-L87 |
| `tests/integration/download/588-redownload-triggers.test.js` | modified | 4987→4975 | L8-L14, L35-L41, L60-L65 |
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→4951 | L8-L14, L43-L49, L55-L60, L86-L92, L120-L129 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/712-batch-route.test.js` | modified | 1535→1514 | L22-L28 |
| `tests/integration/download/719-removal-terminates.test.js` | modified | 1607→1675 | L5-L28 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2951 | L23-L48 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4527 | L1-L113 |
| `tests/integration/download/726-card-content-key.test.js` | modified | 4988→4976 | L10-L16, L61-L67, L89-L94 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3942 | L1-L114 |
| `tests/integration/download/728-queue-content-identity.test.js` | modified | 2244→2220 | L28-L34, L36-L41 |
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
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4809 | L1-L9, L30-L41, L53-L60, L63-L69, L86-L98 |
| `tests/integration/download/_fixture.js` | modified | 2887→6557 | L5-L31, L35-L41, L48-L178 |
| `tests/integration/library/1030-y-rename-roundtrip.test.js` | added | 0→1749 | L1-L27 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2494 | L2-L12, L22-L28, L30-L58 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4144 | L1-L95 |
| `tests/unit/download/1031-infinite-retry-no-pause.test.js` | modified | 1934→1948 | L26-L32, L40-L46 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4792 | L3-L15, L32-L42, L79-L91 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6307 | L95-L108, L110-L121 |
| `tests/unit/download/1070-unfinished-resume.test.js` | modified | 2300→2367 | L25-L42, L44-L54 |
| `tests/unit/download/708-download-boundaries.test.js` | added | 0→1319 | L1-L28 |
| `tests/unit/download/708-explicit-click-only.test.js` | modified | 944→4093 | L1-L87 |
| `tests/unit/download/708-platform-identity.test.js` | modified | 1677→1872 | L2-L8, L17-L22, L29-L46 |
| `tests/unit/download/709-cluster-single-member.test.js` | modified | 884→897 | L3-L11 |
| `tests/unit/download/710-local-complete-skip.test.js` | modified | 845→858 | L3-L15 |
| `tests/unit/download/711-pixiv-page-unit.test.js` | modified | 782→810 | L3-L12 |
| `tests/unit/download/712-no-batch-download.test.js` | modified | 796→778 | L7-L19 |
| `tests/unit/download/712-single-batch-gate.test.js` | modified | 566→597 | L3-L12 |
| `tests/unit/download/713-parallel-independent.test.js` | modified | 881→982 | L6-L13, L16-L24 |
| `tests/unit/download/714-continuous-retry.test.js` | modified | 992→999 | L8-L14 |
| `tests/unit/download/715-restart-resume.test.js` | modified | 1228→1274 | L5-L20 |
| `tests/unit/download/716-original-format.test.js` | modified | 1249→3431 | L2-L84 |
| `tests/unit/download/717-panel-progress.test.js` | modified | 1182→1189 | L12-L18 |
| `tests/unit/download/717-task-status-authority.test.js` | modified | 1298→1311 | L4-L15 |
| `tests/unit/download/718-completed-history.test.js` | modified | 1223→1230 | L6-L12 |
| `tests/unit/download/719-remove-artist-terminates.test.js` | modified | 1223→1237 | L6-L13 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3528 | L20-L26, L56-L67 |
| `tests/unit/download/720-obtained-size-admission.test.js` | modified | 2901→2922 | L26-L32, L49-L55, L64-L70 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3672 | L63-L75, L79-L85 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2184 | L1-L50 |
| `tests/unit/download/721-real-original-skip.test.js` | modified | 1565→1591 | L12-L37 |
| `tests/unit/download/722-no-automatic-corruption-handling.test.js` | modified | 1397→1425 | L7-L30 |
| `tests/unit/download/723-single-valid-task.test.js` | modified | 1821→1877 | L7-L24, L33-L42 |
| `tests/unit/download/724-single-progress-panel.test.js` | modified | 1308→1328 | L3-L12 |
| `tests/unit/download/725-auto-retry-only.test.js` | modified | 1276→1283 | L23-L29 |
| `tests/unit/download/726-occupancy-single-authority.test.mjs` | added | 0→1435 | L1-L27 |
| `tests/unit/download/726-shared-content-status.test.js` | modified | 2855→2896 | L22-L32, L50-L60, L65-L77 |
| `tests/unit/download/727-no-single-image-ignore.test.js` | modified | 1922→1928 | L9-L15 |
| `tests/unit/download/728-queue-dedupe.test.js` | modified | 1987→2021 | L3-L14, L26-L33 |
| `tests/unit/download/729-restart-keeps-success.test.js` | modified | 1848→1894 | L8-L15, L28-L36 |
| `tests/unit/download/730-restart-from-scratch.test.js` | modified | 1707→1714 | L20-L26 |
| `tests/unit/download/731-wait-network-recovery.test.js` | modified | 1388→1402 | L18-L24, L26-L32 |
| `tests/unit/download/732-background-progress.test.js` | modified | 1772→1786 | L7-L13, L17-L23 |
| `tests/unit/download/733-panel-history-visible.test.js` | modified | 2710→2724 | L13-L20 |
| `tests/unit/download/734-queue-order-infinite-retry.test.js` | modified | 2848→2883 | L24-L36, L60-L66 |
| `tests/unit/download/735-skip-without-copy.test.js` | modified | 2913→2939 | L28-L41, L44-L50, L54-L60 |
| `tests/unit/download/737-no-pause-resume-retry.test.js` | modified | 3147→3093 | L11-L24, L39-L48, L50-L58, L60-L77 |
| `tests/unit/download/739-session-history.test.js` | modified | 2755→2801 | L20-L33, L48-L54 |
| `tests/unit/download/_fixture.js` | modified | 3354→6372 | L4-L22, L52-L58, L61-L85, L87-L114, L121-L127, L132-L181 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/1030-y-dedupe-lexical.test.js` | added | 0→1078 | L1-L23 |
| `tests/unit/library/naming.test.js` | modified | 4290→6462 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

## 5 Gate 验证

### 5.1 全量 `node --test`

```
node --test --test-reporter=dot
EXIT=0
DOT_COUNT=1711 (0 fail)
```

### 5.2 单文件体积

```
CODE_COUNT=0
```

### 5.3 四校验器

```
PASS V1–V7                                      (node tools/verify-batch-plan.mjs)
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）       (node tools/verify-schedule.mjs)
PASS BATCH-TABLE B06                             (node tools/verify-batch-table.mjs B06)
PASS ZERO-READER keys=1362                       (node tools/verify-readers.mjs)
```

### 5.4 Q3 探针、指纹与账目对账

- `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"` 运行 `D:/tmp/b06-m1/probes/*.mjs`（含 `q3-1`—`q3-6`、`c-page-dates-co-death`、`r19-1030-tags-e2e`、`r19-i4-y-rename`、`r19-y-rename-multitag`）全部 PASS，exit=0。
- `node D:/tmp/b05-fp.cjs`：`FILE=846 BYTES=59172`，`SHA=c1c347bc1674d898ea5a604ed194adcd704ae88b95005ffe3e9c8f0ff64db926`。
- `artifacts/B06/fill.json` 与 `artifacts/B06/m1/rows-b06-all.csv` 核对：`ROWS=36 FIELD_DIFF=0 LOC_BAD=0`。

## 6 自证（第 2—5 项）与删除自检

- **最高要求 2（模块化）**：删除 `admission.js`、`service.js`、`versions.js` 的测试专用参数后，模块只暴露真实生产契约；无深引用、无新增 `extends`、无新增全局／模块级可变状态，单文件体积 `CODE_COUNT=0`。
- **最高要求 3（禁止补丁套补丁）**：未新增任何兼容层或旁路，直接从生产接口与测试夹具移除 `explicitClick`、`convertTo`、`maxId` 假选项。
- **最高要求 4（禁止给不存在的东西加判定、校验）**：清除了生产中无法由正式请求触发的 `explicitClick` / `convertTo` 死分支以及无生产调用方传入的 `maxId` cutoff 分支，不再为测试假输入保留生产判定。
- **最高要求 5（良好的修改空间）**：708 与 716 测试改为直接经由真实 HTTP/服务/落盘与读面行为断言，与生产协议保持单一事实来源。
- **删除自检**：`rg -n "explicitClick|convertTo|maxId|explicit_click_required|format_conversion_not_allowed|requestVersionId" src tests` 零命中。

## 7 结论

B06_M1_FIX_T15: DONE 1 / PARTIAL 0
