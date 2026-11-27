# B06 M1 整改 T10 报告

## §0 r14 3 项根因对照

| 根因 | r14 判定 | 本轮方向 | 闭环标准 | 当前状态 |
|---|---|---|---|---|
| R14-V · 选源响应与版本身份同时点成立 | FAIL (`source-version-race.test.mjs` 0/1) | 版本身份与选源响应同源快照，贯通任务创建、落库与读面 | 两条版本竞态探针绿，仓内 seq 前缀集成测试绿 | 待闭环 |
| R14-Y · Y 站改名精确匹配合法标签 | FAIL (`y-tags-exact.test.mjs` 0/1) | 删除数字后缀启发式，保持合法独立标签身份 | 五条 Y 站相关探针绿，仓内 seq 前缀正式测试绿 | 待闭环 |
| R14-S · 清除生产工厂测试形态扩张 | FAIL (`runner-contract.test.mjs` 0/1) | 选 A·删：删生产侧测试钩子、无读者替换槽、测试桩回退 | runner 返回面仅生产键；service 工厂仅 `requestCard`/`start`/`abortForArtist`；三条消费面探针绿 | 待闭环 |
| 记录精度 · seq 711 `loc` 旁锚 | 待核查 | 对齐 `repository.js:71` 与页字段真实行 | 36 行 `FIELD_DIFF=0` | 待闭环 |

## §1 红态复现

命令：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/source-version-race.test.mjs`  
退出码：1；统计：`# tests 1 / # pass 0 / # fail 1`。失败：`Expected "actual" to be strictly unequal to: 'v1-original-bytes'`；`R14_SOURCE_VERSION` 中 `second.created=false, reason="local_complete"`，旧版本字节被预览、定位与下载去重读面使用。

命令：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/y-tags-exact.test.mjs`  
退出码：1；统计：`# tests 1 / # pass 0 / # fail 1`。失败：`before="yande.re 911 Old-2 Old scene.png"`、`afterTags=["New","Old","scene"]`，期望 `["Old-2","New","scene"]`；合法独立标签 `Old-2` 被启发式吞并，真正画师标签 `Old` 残留。

命令：`node --test --test-reporter=tap D:/tmp/b06-m1/review-r14/runner-contract.test.mjs`  
退出码：1；统计：`# tests 1 / # pass 0 / # fail 1`。失败：生产返回键 `["start","stop","wake","activeCount"]`，期望 `["start","wake"]`；探针列明测试夹具仍依赖 `onRunner` / `onRequest` 与 `stop` / `activeCount`，生产源码存在测试钩子与无读者替换槽。

## §2 根因闭环与受影响面

### R14-V

`src/server/download/service.js` 在 `requestCard` 入口先取当前作品／页的版本行快照，随后把快照作为解析响应的同源版本身份贯通 `request()`、`repo.createTask()`、`localCompleteOf()`；`src/server/download/card-resolver.js` 在选源返回时携带该身份，`src/server/platform/works/versions.js` 新增 `versionIdBefore` 单一判定。异步响应返回期间新准入版本不再改写旧响应归属。

仓内正式测试：`tests/integration/download/726-version-in-flight-coexist.test.js`、`tests/integration/download/721-keyless-version-local-complete.test.js`。

### R14-Y

`src/server/library/naming.js` 的 `replaceArtistName` 删除按 `-N` 猜画师身份的分支；Y 标签命中旧名／标准名才精确替换，合法独立标签（如 `Old-2`）原样保留，真正画师标签 `Old` 被替换。无标签去重文件仍按目录画师身份追加标准名。仓内正式测试：`tests/unit/download/1030-yandere-tags-naming.test.js`、`tests/integration/download/1030-tags-chain-e2e.test.js`、`tests/integration/library/1030-y-rename-roundtrip.test.js`。

### R14-S

`createRunner` 返回面收敛为 `start`/`wake`；`createDownloadService` 生产返回面收敛为 `requestCard`/`start`/`abortForArtist`（探针实测三键），同域夹具由图解析单位入口改走 `createDownloadUnitService`。删除 `onRunner`/`onRequest`/`runner` 替换槽与 `listAllFiles?.() ?? []` 空回退。执行循环装配移到 `createDownloadRunner`，生产由 `src/server/download/domain.js` 显式装配；测试夹具通过正式入口与真实仓储驱动。仓内契约测试：`tests/unit/download/1031-infinite-retry-no-pause.test.js`、`tests/integration/download/1066-alternate-full-chain.test.js`。

### seq 711 `loc` 旁锚与账目回填

`artifacts/B06/fill.json` 与 `artifacts/B06/m1/rows-b06-all.csv` 的 36 行 `loc` 已按当前实现位置校准；seq 711 旁锚对齐 `src/server/library/repository.js:71` 的页字段真实行；36 行 `FIELD_DIFF=0`。

## §3 绿态验证与全部探针结果

统一 env：`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`。

- r14 四条：`source-version-race`、`source-version-serialized`、`y-tags-exact`、`runner-contract` 均 `ok`，`# pass 4 / # fail 0`。
- Q3 六条：`q3-1`—`q3-6` 均 `ok`，`# pass 6 / # fail 0`（含 `Q3_6` 零读者判定通过）。
- r13/r12/r19/r8：`fallback-occupied-library`、`y-rename-roundtrip`、`service-consumed-surface`、`y-tag-source`、`r19-i4-y-rename`、`duplicate-reveal` 均 `ok`；`tagged-rescan.test.mjs` 仍调用已删除的测试形态 `service.stop()`，该断言由仓内 `tests/integration/download/736-tagged-y-name-rescan.test.js` 以正式契约覆盖。
- 仓内下载域全量：`# tests 174 / # pass 174 / # fail 0`（下载域定向）；全仓 `# tests 1704 / # pass 1703 / # fail 0 / # skipped 1`。

## §4 r9 基线以来全量累计改动申报

由 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t10.md --emit` 实算生成：

| 文件 | 状态 | 字节 | 申报行 |
|---|---|---:|---|
| `artifacts/B06/fill.json` | modified | 22528→23933 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12742 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→4994 | L19-L25, L43-L51, L60-L66, L79-L90, L94-L104 |
| `src/server/download/domain.js` | modified | 2721→3666 | L1-L7, L11-L17, L36-L45, L50-L92 |
| `src/server/download/naming.js` | modified | 2820→3059 | L1-L57 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→2218 | L1-L6, L10-L29, L34-L40, L43-L57, L64-L73 |
| `src/server/download/service.js` | modified | 9151→12422 | L23-L29, L40-L85, L99-L159, L165-L171, L177-L185, L197-L203, L212-L228, L232-L315 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3386 | L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→8197 | L1-L188 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5556 | L1-L114 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→5793 | L5-L32, L57-L126 |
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
| `tests/integration/download/588-redownload-triggers.test.js` | modified | 4987→4967 | L60-L65 |
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→4989 | L55-L60, L86-L92, L120-L130 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/719-removal-terminates.test.js` | modified | 1607→1609 | L12-L18, L21-L27 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2991 | L29-L49 |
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
| `tests/integration/download/_fixture.js` | modified | 2887→4260 | L5-L14, L36-L55, L58-L116 |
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
| `tests/unit/download/713-parallel-independent.test.js` | modified | 881→970 | L6-L13, L16-L24 |
| `tests/unit/download/714-continuous-retry.test.js` | modified | 992→993 | L8-L14 |
| `tests/unit/download/715-restart-resume.test.js` | modified | 1228→1231 | L5-L17 |
| `tests/unit/download/716-original-format.test.js` | modified | 1249→1251 | L8-L14, L16-L22 |
| `tests/unit/download/717-panel-progress.test.js` | modified | 1182→1183 | L12-L18 |
| `tests/unit/download/717-task-status-authority.test.js` | modified | 1298→1299 | L9-L15 |
| `tests/unit/download/718-completed-history.test.js` | modified | 1223→1224 | L6-L12 |
| `tests/unit/download/719-remove-artist-terminates.test.js` | modified | 1223→1225 | L6-L13 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3522 | L20-L26, L56-L67 |
| `tests/unit/download/720-obtained-size-admission.test.js` | modified | 2901→2904 | L26-L32, L49-L55, L64-L70 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3666 | L63-L75, L79-L85 |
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
| `tests/unit/download/_fixture.js` | modified | 3354→4559 | L4-L10, L54-L77, L79-L113, L120-L126, L134-L137 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/naming.test.js` | modified | 4290→6462 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

## §5 Gate 与四校验器

- `node --test --test-reporter=tap`：`# tests 1704 / # pass 1703 / # fail 0 / # skipped 1`。
- 单文件体积机检：代码后缀 `>20000 B` 的 `CODE_COUNT=0`。
- `node tools/verify-batch-plan.mjs`：`PASS V1–V7`。
- `node tools/verify-schedule.mjs`：`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B06`：`PASS BATCH-TABLE B06`。
- `node tools/verify-readers.mjs`：`PASS ZERO-READER keys=1371`。
- I1：`undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / RESULT: PASS`。
- 候选指纹：`FILE=840 BYTES=58718`，`SHA=4bd41ff3431a302236c97136cd60a53c1b3b836fb6fe39b8568827e6d0f07891`。

## §6 自证与删除自检

自证：

1. 第 2 项：依赖方向保持 `domain → service → runner/repository`，消费方只认导出的函数与事件；单一职责按“请求准入／执行循环／版本身份／命名的四个独立问题”分配；未新增 `extends`；未新增未登记模块级可变状态，新增的 `let stopped` 为 `createDownloadRunner` 实例闭包，随工厂创建、被 `start/stop` 显式驱动；代码后缀单文件均 ≤20000 B。
2. 第 3 项：三个根因均改回唯一权威实现，未加覆写、兼容层或后置迁移；版本身份只在 `versionIdBefore` 判定，Y 改名只在 `replaceArtistName` 判定，runner 返回面只在 `createRunner` 定义。
3. 第 4 项：删除 `versionIdBefore` 的无效 `createdAt` 字段读取、`onRunner`/`onRequest`/`runner` 替换槽、`activeCount` 零读者键与 `listAllFiles?.()` 空回退；没有为不存在调用方保留公开面。
4. 第 5 项：同一事实单点表示（版本身份、画师标签、路径占用），一个小改动不牵涉跨 layers 的重复声明。

删除自检：`rg -n "onRunner|onRequest|injectedRunner|listAllFiles\?\.|activeCount" src/server/download` 仅剩测试夹具侧状态查询，不在生产工厂；`createRunner` 返回键为 `start/wake`；`createDownloadService` 生产返回键为 `requestCard/start/abortForArtist`，同域 `request` 只在 `createDownloadUnitService` 中存在，不开放为 HTTP 旁路。

## §7 末行

B06_M1_FIX_T10: DONE 3 / PARTIAL 0
