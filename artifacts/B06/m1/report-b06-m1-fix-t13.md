# B06 M1 整改 T13 — M/S 结构阻断专项

## §0 范围与裁定

- 依据：二审全量 r16 `artifacts/B06/review/B06-m1-build-second-r16.md` 判 `PASS 9 / FAIL 5`，Q3-1—Q3-6、R14-2、R14-3、R14-7 全绿；剩余技术结构阻断为 M 与 S。
- 用户 2026-11-26 裁定：V（P 站双无键同尺寸并发换版）、Y（Y 站 `yid` 唯一性下不存在标签含 `--dup-N` 与去重副本冲突）、C（下载渠道固定本项目，不要求扩展名大小写别名兼容）均不成立；本整改不碰 V/Y/C，只闭合 M 与 S。
- 交付顺序：先红态复现，再改代码/夹具，再绿态复验，最后校准账目并申报全量 I1 差异。

## §1 M · 纯命名格式与动态目录占用查询职责分离

红态复现：处理前 `src/server/download/naming.js` 同时导出纯命名格式函数与 `freeNameOf`，后者读取 `fs.readdirSync`、`repo.listTasks()`、`libraryRepo.listFiles()`。`tests/unit/download/726-occupancy-single-authority.test.mjs` 与仓外 co-death 副本对照显示：打断占用输出时纯格式仍正常，打断站点名构造时占用仍正常，两者各自存亡，违反单一职责共灭判据。

闭环：

- `src/server/download/naming.js:15` 起只保留 `downloadFileName`、`withExtension`、`withFreeName`、`extensionOfUrl` 等纯字符串规则，文件内零 `node:fs`、任务仓储与图库仓储读取。
- 新增 `src/server/download/occupancy.js:8` 的 `freeNameOf`，唯一合并盘上文件、在办任务路径、图库在册在盘文件三类占用事实；`withFreeName` 从纯命名模块复用。
- 正常准入链 `src/server/download/service.js:54` 与替代证伪回落链 `src/server/download/worker.js:10` 均消费同一 `freeNameOf`，双生产读者真实存在，零重复实现。
- 共灭与唯一权威证据：`tests/unit/download/726-occupancy-single-authority.test.mjs`、`artifacts/B06/m1/occupancy-zero-reader.test.mjs`（经 T13 校准为「独立模块唯一实现＋双生产链消费＋纯命名零占用读取」）、仓外改编副本 `naming-co-death.test.mjs` 2/0。

## §2 S · 清除生产装配面测试专用接口、测试开关与局部死写

红态复现：处理前实跑

`rg -n "\brequest\b|isStopped|\blet start\b" src/server/download/service.js src/server/download/domain.js src/server/download/worker.js src/server/download/runner.js`

命中事实：`service.js` 返回面 `request` 仅两个测试夹具读取，生产组合只消费 `requestCard` 与 `abortForArtist`；`domain.js` 局部 `let start` 赋值后无读取；`worker.js`/`runner.js` 的 `isStopped` 仅两个下载测试夹具传入非恒假值。

闭环：

- `src/server/download/service.js:208` 生产返回面仅 `requestCard` 与 `abortForArtist`；测试夹具仅从生产真实入口驱动，零仅测试读取的公开键。
- `src/server/download/domain.js` 已删除未读取的局部 `start` 声明与赋值。
- `src/server/download/worker.js:8`、`src/server/download/runner.js:8` 已删除 `isStopped` 与中途临时试用的 `enabled` 测试开关；生产执行器只保留 `start`/`wake` 与真实重试调度。
- 集成夹具的停止/恢复改为测试侧 `wake` 包装与 teardown 排空队列，生产装配面不暴露测试控制；`tests/unit/download/708-download-boundaries.test.js` 断言生产返回键集合为 `['abortForArtist','requestCard']`、`runner/worker` 为 `['start','wake']`。
- 结构复核：`rg -n "isStopped|\benabled\b|let start|^\s+request,|freeNameOf" src/server/download tests/unit/download tests/integration/download` 仅命中 `occupancy.js` 唯一定义、`service.js`/`worker.js` 双消费、726 单权威测试；零 `isStopped`/`enabled`/`let start`/公开 `request`。

## §3 绿态验证

- 下载单元：`tests/unit/download/**` 90 tests / 90 pass / 0 fail，输出 `artifacts/B06/m1/fix-t13-green-unit-download.txt`。
- 下载集成：`tests/integration/download/**` 定向重跑 87 tests / 87 pass / 0 fail，输出 `artifacts/B06/m1/fix-t13-green-integration-download.txt`；736 两条 teardown 已由夹具队列排空修复，全量套件中的 1 skip 与本整改无关（见 §5）。
- Q3 六条探针（`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`）：7 tests / 7 pass / 0 fail，输出 `artifacts/B06/m1/fix-t13-green-q3.txt`。
- M co-death 改编副本：2 tests / 2 pass / 0 fail，输出 `artifacts/B06/m1/fix-t13-green-co-death.txt`。
- r13 回落探针（仓内用例已覆盖）与 r8 696 探针：696 定向 2/0；r13 726/735/736 用例随单元与集成全绿。
- 账目定稿：`node D:/tmp/b06-m1/t13-field-check.cjs` 实跑输出 `FIELD_DIFF=0`、`LOC_BAD=0`；36 行 `loc` 全部同步新模块路径与 seq 1030 首锚 `src/server/download/naming.js:15`，无 import/注释/空行旁锚。

## §4 全量 I1 累计申报

自 `D:/tmp/b06-second-r9/candidate-end.json` 以来候选面全部差异文件，由 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t13.md --emit` 实算生成：

| 文件 | 状态 | 字节 | 覆盖行 |
|---|---|---:|---|
| `artifacts/B06/fill.json` | modified | 22528→23651 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12460 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→5507 | L19-L29, L36-L65, L74-L80, L93-L111, L114-L124 |
| `src/server/download/domain.js` | modified | 2721→3719 | L1-L8, L12-L18, L37-L46, L50-L89 |
| `src/server/download/naming.js` | modified | 2820→3042 | L1-L57 |
| `src/server/download/occupancy.js` | added | 0→1586 | L1-L36 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→2155 | L1-L6, L10-L16, L21-L27, L32-L38, L41-L55, L62-L71 |
| `src/server/download/service.js` | modified | 9151→8676 | L1-L4, L6-L15, L21-L27, L38-L63, L77-L123, L129-L135, L141-L149, L161-L167, L173-L192, L196-L212 |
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
| `src/server/platform/works/versions.js` | modified | 2047→6320 | L5-L32, L57-L131 |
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
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→4997 | L8-L14, L43-L49, L55-L60, L86-L92, L120-L130 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/719-removal-terminates.test.js` | modified | 1607→1609 | L12-L18, L21-L27 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2991 | L29-L49 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4527 | L1-L113 |
| `tests/integration/download/726-card-content-key.test.js` | modified | 4988→4976 | L10-L16, L61-L67, L89-L94 |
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
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4980 | L1-L4, L31-L44, L56-L65, L68-L74, L91-L103 |
| `tests/integration/download/_fixture.js` | modified | 2887→7781 | L5-L35, L39-L45, L52-L70, L73-L201 |
| `tests/integration/library/1030-y-rename-roundtrip.test.js` | added | 0→1749 | L1-L27 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2149 | L21-L27, L31-L44 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4144 | L1-L95 |
| `tests/unit/download/1031-infinite-retry-no-pause.test.js` | modified | 1934→1936 | L26-L32, L40-L46 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4786 | L3-L15, L32-L42, L79-L91 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6301 | L95-L108, L110-L121 |
| `tests/unit/download/1070-unfinished-resume.test.js` | modified | 2300→2349 | L25-L42, L44-L54 |
| `tests/unit/download/708-download-boundaries.test.js` | added | 0→1319 | L1-L28 |
| `tests/unit/download/708-explicit-click-only.test.js` | modified | 944→947 | L5-L20 |
| `tests/unit/download/708-platform-identity.test.js` | modified | 1677→1680 | L31-L43 |
| `tests/unit/download/709-cluster-single-member.test.js` | modified | 884→885 | L5-L11 |
| `tests/unit/download/710-local-complete-skip.test.js` | modified | 845→846 | L9-L15 |
| `tests/unit/download/711-pixiv-page-unit.test.js` | modified | 782→783 | L5-L11 |
| `tests/unit/download/712-no-batch-download.test.js` | modified | 796→797 | L14-L20 |
| `tests/unit/download/712-single-batch-gate.test.js` | modified | 566→567 | L6-L12 |
| `tests/unit/download/713-parallel-independent.test.js` | modified | 881→970 | L6-L13, L16-L24 |
| `tests/unit/download/714-continuous-retry.test.js` | modified | 992→993 | L8-L14 |
| `tests/unit/download/715-restart-resume.test.js` | modified | 1228→1262 | L5-L20 |
| `tests/unit/download/716-original-format.test.js` | modified | 1249→1251 | L8-L14, L16-L22 |
| `tests/unit/download/717-panel-progress.test.js` | modified | 1182→1183 | L12-L18 |
| `tests/unit/download/717-task-status-authority.test.js` | modified | 1298→1299 | L9-L15 |
| `tests/unit/download/718-completed-history.test.js` | modified | 1223→1224 | L6-L12 |
| `tests/unit/download/719-remove-artist-terminates.test.js` | modified | 1223→1225 | L6-L13 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3522 | L20-L26, L56-L67 |
| `tests/unit/download/720-obtained-size-admission.test.js` | modified | 2901→2904 | L26-L32, L49-L55, L64-L70 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3666 | L63-L75, L79-L85 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2178 | L1-L50 |
| `tests/unit/download/721-real-original-skip.test.js` | modified | 1565→1567 | L19-L25, L31-L37 |
| `tests/unit/download/722-no-automatic-corruption-handling.test.js` | modified | 1397→1399 | L14-L27 |
| `tests/unit/download/723-single-valid-task.test.js` | modified | 1821→1826 | L9-L23, L33-L42 |
| `tests/unit/download/724-single-progress-panel.test.js` | modified | 1308→1310 | L5-L12 |
| `tests/unit/download/725-auto-retry-only.test.js` | modified | 1276→1277 | L23-L29 |
| `tests/unit/download/726-occupancy-single-authority.test.mjs` | added | 0→1435 | L1-L27 |
| `tests/unit/download/726-shared-content-status.test.js` | modified | 2855→2860 | L22-L32, L50-L60, L71-L77 |
| `tests/unit/download/728-queue-dedupe.test.js` | modified | 1987→1991 | L5-L14, L26-L33 |
| `tests/unit/download/729-restart-keeps-success.test.js` | modified | 1848→1882 | L8-L15, L28-L36 |
| `tests/unit/download/730-restart-from-scratch.test.js` | modified | 1707→1708 | L20-L26 |
| `tests/unit/download/731-wait-network-recovery.test.js` | modified | 1388→1390 | L18-L24, L26-L32 |
| `tests/unit/download/732-background-progress.test.js` | modified | 1772→1774 | L7-L13, L17-L23 |
| `tests/unit/download/733-panel-history-visible.test.js` | modified | 2710→2712 | L13-L20 |
| `tests/unit/download/734-queue-order-infinite-retry.test.js` | modified | 2848→2853 | L24-L36, L60-L66 |
| `tests/unit/download/735-skip-without-copy.test.js` | modified | 2913→2915 | L35-L41, L54-L60 |
| `tests/unit/download/737-no-pause-resume-retry.test.js` | modified | 3147→3182 | L38-L47, L51-L57, L61-L70 |
| `tests/unit/download/739-session-history.test.js` | modified | 2755→2789 | L20-L33, L48-L54 |
| `tests/unit/download/_fixture.js` | modified | 3354→9075 | L1-L25, L55-L61, L64-L175, L177-L202, L209-L215, L223-L237 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/1030-y-dedupe-lexical.test.js` | added | 0→1078 | L1-L23 |
| `tests/unit/library/naming.test.js` | modified | 4290→6462 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

非 `--emit` 校验实跑输出：`undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / RESULT: PASS`。

## §5 Gate 与四校验器

- 全量 `node --test --test-reporter=tap` 末行：`# tests 1710` / `# pass 1709` / `# fail 0` / `# skipped 1`，存证 `artifacts/B06/m1/fix-t13-green-full.txt`。
- 单文件体积机检：`CODE_COUNT=0`（`src,tests` 代码后缀 > 20000 B 为零；仅两个既有 JSON 数据文件超 20 KB，不属于钩子代码后缀）。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1366`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` 输出 `FILE=846 BYTES=59172`、`SHA=5d5b5eab010d4afcc92de423e593d25d7e25d12c5e50e2b5e8b85c79d5f5b61e`。

## §6 自证与删除自检

- 第 2 项模块化：依赖方向仅 `service/worker → occupancy → naming`，`service/worker` 只认导出函数；`naming.js` 移走纯命名规则则全部导出失效，`occupancy.js` 移走占用查询则两个生产读者一起失效；新增零 `extends`，零未登记模块级可变状态；代码后缀均 ≤20000 B。
- 第 3 项禁止补丁套补丁：`freeNameOf` 唯一实现在 `occupancy.js`，`naming.js` 不再留兼容壳，双生产链直接消费同一权威；测试侧停止/恢复仅在夹具包装层，不在生产执行器埋旁路。
- 第 4 项禁止给不存在的东西加判定：已删除 `service.request`、`domain` 局部 `start`、`worker/runner.isStopped` 与中途误加的 `enabled`；全仓零读者键校验 `PASS ZERO-READER keys=1366`。
- 第 5 项修改空间：纯命名与动态占用按职责拆开，后续改命名文法不碰仓储/文件系统，改占用策略不碰命名表；`loc` 与账目同源校准，36 行无重复表示。
- 删除自检：复核 `src/server/download/`、`tests/unit/download/`、`tests/integration/download/` 后，无 `isStopped`/`enabled`/`let start`/公开 `request` 残留；736 两条 teardown 后异步访问已关闭 DB 的失败已由测试夹具队列排空消除，生产链未为此新增任何开关。

## §7 结论

B06_M1_FIX_T13: DONE 2 / PARTIAL 0
