# B06 M1 整改 T14 交付报告

## 0 根因对照

- 一审 r29 §12／§15 的唯一根因：T13 摘除生产 `service.request` 公开面后，两份下载测试夹具把被摘除的准入编排与本地完成判定复制进测试侧，形成第二权威。
- 处理前重复实现位置（清除前读取、已按整改删除）：
  - `tests/unit/download/_fixture.js:101-168`：`completeUnit`／`validateUnit`，内联 `localComplete` 以 `crypto.createHash('md5')` 直算、`fs.existsSync` 判完成、未调用 `freeNameOf`、未规范化 `contentKey`／`versionId`。
  - `tests/integration/download/_fixture.js:119-142`：`completeUnit`／`validateUnit`，固定 `localComplete:false`，并在 `controls.request` 对带 `url`＋`targetRelPath` 的输入走副本。
- 生产唯一权威（本次未改）：`src/server/download/service.js:84-105` `localCompleteOf`、`src/server/download/service.js:153-191` `request` 编排、`src/server/download/service.js:196-207` `requestCard`、`src/server/download/admission.js:16` `admitDownload`。
- 当前 `src/server/download/` 公开面未新增测试专用键：`service.js` 仍仅返回 `requestCard`／`abortForArtist`；`worker.js`／`runner.js` 零 `isStopped`。生产 `service.js` SHA256 保持 `29EB43D24ED236B2AEB6950E017852C4DA1BA357323C8F7E6634B7F58EDC5ACC`。

## 1 红态复现

- r29 受控变异（一审原件）：复制工作树到 `D:/tmp/b06-m1/review-r29/co-death`，唯一差异是把 `src/server/download/service.js` 的 `localCompleteOf` 改为恒假；在该副本跑下载单元 88/88 全绿，证明单元证据链走夹具副本而非生产实现。
- 本次处理前实测位置：`tests/unit/download/_fixture.js` 的 `completeUnit`／`validateUnit` 与 `tests/integration/download/_fixture.js` 的 `completeUnit`／`validateUnit` 如上；`rg -n "completeUnit|validateUnit|localComplete|admitDownload"` 两份夹具均命中。

## 2 闭环说明

- `tests/unit/download/_fixture.js`：删除 `completeUnit`／`validateUnit` 及内联本地完成／选版／占用逻辑；`controls.request` 统一为 `service.requestCard(cardOf(normalizeUnit(input)))`。`cardOf` 只做「历史测试输入 → 卡片身份」映射，不判准入、不判本地完成、不改任务编排；`resolveCard` 对 `__unit` 返回原始单位，仍由生产 `resolveCardUnit` 统一生成 URL／命名／页索引。
- `tests/integration/download/_fixture.js`：删除 `completeUnit`／`validateUnit`；`controls.request` 统一调用 `service.requestCard(cardOf(input))`；`resolveCard` 对 `__unit` 直接返回单位，其余走真实默认解析器或注入解析器。
- 纯规则负例按闭环标准直接调生产纯函数 `admitDownload`／`pageIndexOf`：708 显式点击、716 显式转换、1030 错误命名、708 pageKey 解析；不再由夹具模拟准入。
- 删除自检：`rg -n "completeUnit|validateUnit|localComplete|admitDownload" tests/unit/download/_fixture.js tests/integration/download/_fixture.js` 输出零命中；两份夹具仅剩 `controls.request`／`requestCard` 三行调用边。
- 719/738 等原以旧单位形态调用 `controls.request` 的用例改为真实卡片载荷 `f.service.requestCard({ workId, pageKey })`，消费端全部回到生产入口。

## 3 绿态验证

### 3.1 下载单元与集成

```
node --test --test-reporter=tap tests/unit/download/*.test.js tests/unit/download/*.test.mjs
EXIT=0
# tests 91
# pass 91
# fail 0

node --test --test-reporter=tap tests/integration/download/*.test.js
EXIT=0
# tests 87
# pass 87
# fail 0
```

完整 TAP 留在 `artifacts/B06/m1/fix-t14-unit-probe7.tap.txt` 与 `artifacts/B06/m1/fix-t14-integration-probe5.tap.txt`。

### 3.2 受控变异反证（改后）

- 隔离副本：`D:/tmp/b06-m1/fix-t14-mutation-r1`，从当前工作树复制 `src`、`tests`、`package.json`；只改 `src/server/download/service.js`，在 `function localCompleteOf(unit) {` 后插入 `return false;`。
- 哈希：工作树 `src/server/download/service.js` SHA256=`29EB43D24ED236B2AEB6950E017852C4DA1BA357323C8F7E6634B7F58EDC5ACC`；变异副本 SHA256=`D7CBF0B615642CE01AE27ACC0B941894FFA1D2911963F93CC3C242963BFA909E`。
- 变异副本实跑（工作树 `service.js` 未改动）：

```
node --test --test-reporter=tap <mutation>/tests/unit/download/{710,721,722,735}*.test.js
MUT_EXIT=1
not ok 1 - 710 本地同作品同页完整文件存在则跳过建任务，已下载状态不变
not ok 2 - 721 目标路径已有真实原始文件（未登记索引）时跳过建任务
not ok 4 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留
not ok 6 - 735 目标路径已有完整文件时跳过，不重下、不复制、不替换
not ok 7 - 735 内容完全一致的本地文件在别处时跳过，不在目标路径复制一份
# tests 7
# pass 2
# fail 5
```

- 恢复后重跑工作树单元：91/91、fail=0；恢复后哈希与上列工作树哈希一致。
- 结论：本地完成相关用例现在真实消费生产 `localCompleteOf`；生产判定被打断时转红，恢复后转绿。

## 4 全量 I1 累计申报

以下为 
ode D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t14.md --emit 实算生成的累计表（D:/tmp/b06-second-r9/candidate-end.json 以来全部差异文件）：

| path | status | bytes | covered |
|---|---|---|---|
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
| `tests/integration/download/719-removal-terminates.test.js` | modified | 1607→1675 | L5-L28 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2951 | L23-L48 |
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
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4809 | L1-L9, L30-L41, L53-L60, L63-L69, L86-L98 |
| `tests/integration/download/_fixture.js` | modified | 2887→6819 | L5-L31, L35-L41, L48-L182 |
| `tests/integration/library/1030-y-rename-roundtrip.test.js` | added | 0→1749 | L1-L27 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2519 | L2-L12, L22-L28, L30-L59 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4144 | L1-L95 |
| `tests/unit/download/1031-infinite-retry-no-pause.test.js` | modified | 1934→1948 | L26-L32, L40-L46 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4792 | L3-L15, L32-L42, L79-L91 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6307 | L95-L108, L110-L121 |
| `tests/unit/download/1070-unfinished-resume.test.js` | modified | 2300→2367 | L25-L42, L44-L54 |
| `tests/unit/download/708-download-boundaries.test.js` | added | 0→1319 | L1-L28 |
| `tests/unit/download/708-explicit-click-only.test.js` | modified | 944→1052 | L2-L19 |
| `tests/unit/download/708-platform-identity.test.js` | modified | 1677→1897 | L2-L8, L30-L47 |
| `tests/unit/download/709-cluster-single-member.test.js` | modified | 884→897 | L3-L11 |
| `tests/unit/download/710-local-complete-skip.test.js` | modified | 845→858 | L3-L15 |
| `tests/unit/download/711-pixiv-page-unit.test.js` | modified | 782→810 | L3-L12 |
| `tests/unit/download/712-no-batch-download.test.js` | modified | 796→803 | L14-L20 |
| `tests/unit/download/712-single-batch-gate.test.js` | modified | 566→618 | L3-L12 |
| `tests/unit/download/713-parallel-independent.test.js` | modified | 881→982 | L6-L13, L16-L24 |
| `tests/unit/download/714-continuous-retry.test.js` | modified | 992→999 | L8-L14 |
| `tests/unit/download/715-restart-resume.test.js` | modified | 1228→1274 | L5-L20 |
| `tests/unit/download/716-original-format.test.js` | modified | 1249→1327 | L4-L15, L17-L23 |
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
| `tests/unit/download/_fixture.js` | modified | 3354→6397 | L4-L22, L52-L58, L61-L85, L87-L114, L121-L127, L135-L182 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/1030-y-dedupe-lexical.test.js` | added | 0→1078 | L1-L23 |
| `tests/unit/library/naming.test.js` | modified | 4290→6462 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

## 5 Gate 与四校验器

### 5.1 全量测试

```
node --test --test-reporter=tap
FULL_EXIT=0
# tests 1711
# pass 1710
# fail 0
# skipped 1
```

### 5.2 单文件体积

```
CODE_COUNT=0
```

命令：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') }`。

### 5.3 四校验器

```
PASS V1–V7                                      (verify-batch-plan.mjs)
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）       (verify-schedule.mjs)
PASS BATCH-TABLE B06                             (verify-batch-table.mjs B06)
PASS ZERO-READER keys=1366                       (verify-readers.mjs)
```

### 5.4 Q3 探针与指纹

- Q3 六条探针本次实跑，未修改 `D:/tmp/b06-m1-checklist.md` 或探针原件：

```
$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-*.test.mjs
Q3_EXIT=0
# tests 7
# pass 7
# fail 0
# skipped 0
```

- TAP 留在 `artifacts/B06/m1/fix-t14-q3-probes.tap.txt`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=846 BYTES=59172`，`SHA=5ca7f93733bf26ba124a49ae75d7fee4ce86f57b893f4094d09002020bc2ec67`。

## 6 自证与删除自检

- **最高要求 2（模块化）**：夹具只保留输入适配和手工调度；所有请求走生产 `service.requestCard` 的导出签名，无深引用、无内部字段读写。未新增 `extends`，未新增全局／模块级可变状态，未新增单文件超限。
- **最高要求 3（禁止补丁套补丁）**：删除两份夹具内的准入／本地完成副本，业务规则回到单一权威实现；没有新增覆写、旁路或兼容层。`src/**` 本次零修改。
- **最高要求 4（禁止给不存在的东西加判定、校验）**：只改已有测试夹具与已有用例；没有新增公开面、没有不可达分支、没有为未来情形加回退。
- **最高要求 5（良好的修改空间）**：夹具只承担「测试输入 → 卡片身份」一件事；准入、选版、去重、本地完成、占用命名均由生产模块一个事实一处表达，修改生产规则不会被测试副本吞掉。
- **删除自检**：`rg -n "completeUnit|validateUnit|localComplete|admitDownload" tests/unit/download/_fixture.js tests/integration/download/_fixture.js` 零命中；两份夹具的 `controls.request` 唯一请求边均指向 `service.requestCard`。受控变异反证见 §3.2。

B06_M1_FIX_T14: DONE 1 / PARTIAL 0
