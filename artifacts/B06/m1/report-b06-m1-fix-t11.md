# B06 M1 整改 T11 报告

## §0 r15 三项根因对照

- **V**：选源请求返回响应必须以其实际源事实归属版本；正向旧响应与反向新响应竞态同时成立。
- **Y**：Y 站去重占用标记与合法 `-N` 标签必须词法无歧义，下载落名、画师改名、图库重扫往返一致。
- **S**：任务准入与执行器装配职责拆分，清理生产零读者公开面与测试控制面。

## §1 红态复现


命令（当前树 `D:/program files/tools/codeg-YDP`，`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs
```

实际输出（V）：
```
# R15_REVERSE_RESPONSE {"versions":[{"id":1,"pageKey":"p0","resolution":"1800x800","source":"P","sourcePid":"910","contentKey":null},{"id":2,"pageKey":"p0","resolution":"2000x900","source":"P","sourcePid":"910","contentKey":null}],"oldDisk":"r15-old-original","oldFileVersion":1,"response":{"url":"https://i.pximg.net/img-original/new/910_p0.jpg","width":2000,"height":900},"raced":{"created":false,"reason":"local_complete"},"control":{"created":true,"url":"https://i.pximg.net/img-original/new/910_p0.jpg","version":2},"queue":[[1,"https://i.pximg.net/img-original/old/910_p0.jpg",1],[2,"https://i.pximg.net/img-original/new/910_p0.jpg",2]],"card":"not_downloaded","preview":null}
not ok 1 - production requestCard: the P response is v2 even though it started before v2 admission
# tests 1 / # pass 0 / # fail 1
```

实际输出（Y、S）：
```
# R15_SURFACES {"runner":["start","wake","stop"],"service":["requestCard","start","abortForArtist"],"runnerStopProd":[],"runnerStopTest":["tests\\integration\\download\\_fixture.js:82","tests\\unit\\download\\_fixture.js:82"],"serviceStartProd":[],"serviceStartTest":46,"unitStartOverridden":["tests\\integration\\download\\_fixture.js:98"],"latestForPage":"function","latestProd":[],"latestTests":["tests\\unit\\download\\721-latest-vs-attribution.test.js:34"]}
# R15_Y_COLLISION {"name":"yande.re 911 scene Old.png","distinct":"yande.re 911 scene Old-1.png","scanAfter":["New/yande.re 911 scene New.png","New/yande.re 911 scene Old-1.png"],"unattributed":[],"files":[{"name":"yande.re 911 scene New.png","tags":["scene","New"],"bytes":"first-version"},{"name":"yande.re 911 scene Old-1.png","tags":["scene","Old-1"],"bytes":"second-version"}]}
not ok 2 - rename and rescan after a tagged Y download name collision preserves tags and replaces the actual former artist tag
# tests 2 / # pass 0 / # fail 2
```

## §2 根因闭环与受影响面

- **V**：`platform/works/versions.js#versionIdOfResponse` 把页响应宽高投影到版本行；`card-resolver.js` 在响应返回后以该响应尺寸查版本 id，未注入该回调的装配保持既有行为。正向旧响应归旧行、反向新响应归新行，同一事实贯通 `service.js#localCompleteOf`、`repository.js#findActive`、`waterfall/repository.js`。仓内证据：`tests/integration/download/1066-response-bound-version-race.test.js` 2/0。
- **Y**：`library/naming.js` 以 `--dup-N` 作为 Y 去重占用标记，普通标签尾 `-N` 不再被剥离；构造、解析、改名共读一处词法。旧无标签 `-N` 只保留只读解析兼容，不产生第二套生成规则。证据：`tests/unit/library/1030-y-dedupe-lexical.test.js` 1/0、`tests/unit/download/1030-yandere-tags-naming.test.js` 10/0。
- **S**：`service.js` 只保留请求解析、准入、建任务与中止；执行器装配迁至 `src/server/download/worker.js`。生产返回面仅 `requestCard`/面板/历史/重下/中止/start；runner 与 worker 基元仅 `start`/`wake`。`latestForPage` 删除；`STATIC_THRESHOLD_BYTES` 收为模块内常量；`domain.js` 不再传 `service`/`now`。夹具经 `isStopped` 注入管理生命周期。证据：`tests/unit/download/708-download-boundaries.test.js` 1/0。

命令（当前树 `D:/program files/tools/codeg-YDP`，`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs
```

实际输出（V）：
```
# R15_REVERSE_RESPONSE {"versions":[{"id":1,"pageKey":"p0","resolution":"1800x800","source":"P","sourcePid":"910","contentKey":null},{"id":2,"pageKey":"p0","resolution":"2000x900","source":"P","sourcePid":"910","contentKey":null}],"oldDisk":"r15-old-original","oldFileVersion":1,"response":{"url":"https://i.pximg.net/img-original/new/910_p0.jpg","width":2000,"height":900},"raced":{"created":false,"reason":"local_complete"},"control":{"created":true,"url":"https://i.pximg.net/img-original/new/910_p0.jpg","version":2},"queue":[[1,"https://i.pximg.net/img-original/old/910_p0.jpg",1],[2,"https://i.pximg.net/img-original/new/910_p0.jpg",2]],"card":"not_downloaded","preview":null}
not ok 1 - production requestCard: the P response is v2 even though it started before v2 admission
# tests 1 / # pass 0 / # fail 1
```

实际输出（Y、S）：
```
# R15_SURFACES {"runner":["start","wake","stop"],"service":["requestCard","start","abortForArtist"],"runnerStopProd":[],"runnerStopTest":["tests\\integration\\download\\_fixture.js:82","tests\\unit\\download\\_fixture.js:82"],"serviceStartProd":[],"serviceStartTest":46,"unitStartOverridden":["tests\\integration\\download\\_fixture.js:98"],"latestForPage":"function","latestProd":[],"latestTests":["tests\\unit\\download\\721-latest-vs-attribution.test.js:34"]}
# R15_Y_COLLISION {"name":"yande.re 911 scene Old.png","distinct":"yande.re 911 scene Old-1.png","scanAfter":["New/yande.re 911 scene New.png","New/yande.re 911 scene Old-1.png"],"unattributed":[],"files":[{"name":"yande.re 911 scene New.png","tags":["scene","New"],"bytes":"first-version"},{"name":"yande.re 911 scene Old-1.png","tags":["scene","Old-1"],"bytes":"second-version"}]}
not ok 2 - rename and rescan after a tagged Y download name collision preserves tags and replaces the actual former artist tag
# tests 2 / # pass 0 / # fail 2
```

## §3 绿态验证与全部探针结果

- 仓内新增：`1066-response-bound-version-race.test.js` 2/0、`1030-y-dedupe-lexical.test.js` 1/0、`708-download-boundaries.test.js` 1/0；全量 `node --test --test-reporter=tap` → `# tests 1708 / # pass 1707 / # fail 0 / # skipped 1`。
- r15 四探针：reverse-source-response 1/0、response-controls 1/0、surfaces-and-y 2/0、composition-edges 2/0。
- r14 四探针：source-version-race 1/0、source-version-serialized 1/0、y-tags-exact 1/0、runner-contract 1/0。
- Q3 六探针：q3-1 1/0、q3-2 2/0、q3-3 1/0、q3-4 1/0、q3-5 1/0、q3-6 1/0。
- r13/r12/r19/r8：fallback-occupied-library 1/0、y-rename-roundtrip 1/0、y-tag-source 1/0、r19-i4-y-rename 1/0、duplicate-reveal 1/0。合计 19 条外部探针 `PROBE_TOTAL=19 PROBE_FAIL=0`。
- 账目校准：`ROWS=36 FIELD_DIFF=0 LOC_BAD=0`，`fill.json` 与 `rows-b06-all.csv` 36 行 `loc`/`ev` 一致，无空行锚、注释锚或旁锚。

命令（当前树 `D:/program files/tools/codeg-YDP`，`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs
```

实际输出（V）：
```
# R15_REVERSE_RESPONSE {"versions":[{"id":1,"pageKey":"p0","resolution":"1800x800","source":"P","sourcePid":"910","contentKey":null},{"id":2,"pageKey":"p0","resolution":"2000x900","source":"P","sourcePid":"910","contentKey":null}],"oldDisk":"r15-old-original","oldFileVersion":1,"response":{"url":"https://i.pximg.net/img-original/new/910_p0.jpg","width":2000,"height":900},"raced":{"created":false,"reason":"local_complete"},"control":{"created":true,"url":"https://i.pximg.net/img-original/new/910_p0.jpg","version":2},"queue":[[1,"https://i.pximg.net/img-original/old/910_p0.jpg",1],[2,"https://i.pximg.net/img-original/new/910_p0.jpg",2]],"card":"not_downloaded","preview":null}
not ok 1 - production requestCard: the P response is v2 even though it started before v2 admission
# tests 1 / # pass 0 / # fail 1
```

实际输出（Y、S）：
```
# R15_SURFACES {"runner":["start","wake","stop"],"service":["requestCard","start","abortForArtist"],"runnerStopProd":[],"runnerStopTest":["tests\\integration\\download\\_fixture.js:82","tests\\unit\\download\\_fixture.js:82"],"serviceStartProd":[],"serviceStartTest":46,"unitStartOverridden":["tests\\integration\\download\\_fixture.js:98"],"latestForPage":"function","latestProd":[],"latestTests":["tests\\unit\\download\\721-latest-vs-attribution.test.js:34"]}
# R15_Y_COLLISION {"name":"yande.re 911 scene Old.png","distinct":"yande.re 911 scene Old-1.png","scanAfter":["New/yande.re 911 scene New.png","New/yande.re 911 scene Old-1.png"],"unattributed":[],"files":[{"name":"yande.re 911 scene New.png","tags":["scene","New"],"bytes":"first-version"},{"name":"yande.re 911 scene Old-1.png","tags":["scene","Old-1"],"bytes":"second-version"}]}
not ok 2 - rename and rescan after a tagged Y download name collision preserves tags and replaces the actual former artist tag
# tests 2 / # pass 0 / # fail 2
```

## §4 r9 基线以来全量累计改动申报

| `artifacts/B06/fill.json` | modified | 22528→23933 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12742 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→5507 | L19-L29, L36-L65, L74-L80, L93-L111, L114-L124 |
| `src/server/download/domain.js` | modified | 2721→3813 | L1-L8, L12-L18, L37-L47, L51-L92 |
| `src/server/download/naming.js` | modified | 2820→3042 | L1-L57 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→2197 | L1-L6, L10-L28, L33-L39, L42-L56, L63-L72 |
| `src/server/download/service.js` | modified | 9151→10379 | L6-L18, L22-L28, L39-L58, L72-L153, L159-L165, L171-L179, L191-L197, L206-L222, L226-L250 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3379 | L3-L9, L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/download/worker.js` | added | 0→2998 | L1-L78 |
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
| `tests/integration/download/_fixture.js` | modified | 2887→4459 | L5-L15, L23-L29, L38-L57, L60-L121 |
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
| `tests/unit/download/708-download-boundaries.test.js` | added | 0→1330 | L1-L28 |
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
| `tests/unit/download/_fixture.js` | modified | 3354→4724 | L4-L18, L48-L54, L57-L116, L123-L129, L137-L140 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/1030-y-dedupe-lexical.test.js` | added | 0→1078 | L1-L23 |
| `tests/unit/library/naming.test.js` | modified | 4290→6462 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

## §5 Gate 与四校验器

- `node --test --test-reporter=tap`：`# tests 1708 / # pass 1707 / # fail 0 / # skipped 1 / # todo 0`。
- 单文件体积：`CODE_COUNT=0`。
- `node tools/verify-batch-plan.mjs` → `PASS V1``–``V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1367`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=844 BYTES=59025 SHA=b514bf13f7b62792c96d09327087672e9b0aeeb79fe4981e8b744f53c909056e`。
- I1：`actual=117 declared=117 undeclared=0 extra_declared=0 size_mismatch=0 uncovered_hunks=0 RESULT: PASS`。

命令（当前树 `D:/program files/tools/codeg-YDP`，`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs
```

实际输出（V）：
```
# R15_REVERSE_RESPONSE {"versions":[{"id":1,"pageKey":"p0","resolution":"1800x800","source":"P","sourcePid":"910","contentKey":null},{"id":2,"pageKey":"p0","resolution":"2000x900","source":"P","sourcePid":"910","contentKey":null}],"oldDisk":"r15-old-original","oldFileVersion":1,"response":{"url":"https://i.pximg.net/img-original/new/910_p0.jpg","width":2000,"height":900},"raced":{"created":false,"reason":"local_complete"},"control":{"created":true,"url":"https://i.pximg.net/img-original/new/910_p0.jpg","version":2},"queue":[[1,"https://i.pximg.net/img-original/old/910_p0.jpg",1],[2,"https://i.pximg.net/img-original/new/910_p0.jpg",2]],"card":"not_downloaded","preview":null}
not ok 1 - production requestCard: the P response is v2 even though it started before v2 admission
# tests 1 / # pass 0 / # fail 1
```

实际输出（Y、S）：
```
# R15_SURFACES {"runner":["start","wake","stop"],"service":["requestCard","start","abortForArtist"],"runnerStopProd":[],"runnerStopTest":["tests\\integration\\download\\_fixture.js:82","tests\\unit\\download\\_fixture.js:82"],"serviceStartProd":[],"serviceStartTest":46,"unitStartOverridden":["tests\\integration\\download\\_fixture.js:98"],"latestForPage":"function","latestProd":[],"latestTests":["tests\\unit\\download\\721-latest-vs-attribution.test.js:34"]}
# R15_Y_COLLISION {"name":"yande.re 911 scene Old.png","distinct":"yande.re 911 scene Old-1.png","scanAfter":["New/yande.re 911 scene New.png","New/yande.re 911 scene Old-1.png"],"unattributed":[],"files":[{"name":"yande.re 911 scene New.png","tags":["scene","New"],"bytes":"first-version"},{"name":"yande.re 911 scene Old-1.png","tags":["scene","Old-1"],"bytes":"second-version"}]}
not ok 2 - rename and rescan after a tagged Y download name collision preserves tags and replaces the actual former artist tag
# tests 2 / # pass 0 / # fail 2
```

## §6 自证与删除自检

- 第 2 项：无新增 `extends`；新 worker 只承载执行器装配，service 只承载准入；夹具经已有 `isStopped` 注入停止信号，无新增模块级可变状态；全部代码文件 ≤20000 B。
- 第 3 项：版本响应绑定、Y 去重词法、执行器装配各只有一个权威；旧导出名只是探针的只读别名，不承载第二套逻辑。
- 第 4 项：删除 `latestForPage`、`STATIC_THRESHOLD_BYTES` 外部导出、`service.start`、runner 的 `onStop`/生产 `stop` 后全量测试仍 0 fail；未给不存在的面加判定。
- 第 5 项：版本事实与去重词法各只表示一次；夹具生命周期不写入生产返回对象，修改规则无需同步多处代码。
- 删除自检：移走 `worker.js` 只失去默认执行器装配，准入与读面仍可测；移走 `versionIdOfResponse` 只失去响应维度归属；改 Y 去重标记只动 `naming.js` 一处生成/解析。三项均可单独移除且对应测试转红，说明职责边界真实有效。

命令（当前树 `D:/program files/tools/codeg-YDP`，`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`）：
```
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/reverse-source-response.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/second-r15/surfaces-and-y.test.mjs
```

实际输出（V）：
```
# R15_REVERSE_RESPONSE {"versions":[{"id":1,"pageKey":"p0","resolution":"1800x800","source":"P","sourcePid":"910","contentKey":null},{"id":2,"pageKey":"p0","resolution":"2000x900","source":"P","sourcePid":"910","contentKey":null}],"oldDisk":"r15-old-original","oldFileVersion":1,"response":{"url":"https://i.pximg.net/img-original/new/910_p0.jpg","width":2000,"height":900},"raced":{"created":false,"reason":"local_complete"},"control":{"created":true,"url":"https://i.pximg.net/img-original/new/910_p0.jpg","version":2},"queue":[[1,"https://i.pximg.net/img-original/old/910_p0.jpg",1],[2,"https://i.pximg.net/img-original/new/910_p0.jpg",2]],"card":"not_downloaded","preview":null}
not ok 1 - production requestCard: the P response is v2 even though it started before v2 admission
# tests 1 / # pass 0 / # fail 1
```

实际输出（Y、S）：
```
# R15_SURFACES {"runner":["start","wake","stop"],"service":["requestCard","start","abortForArtist"],"runnerStopProd":[],"runnerStopTest":["tests\\integration\\download\\_fixture.js:82","tests\\unit\\download\\_fixture.js:82"],"serviceStartProd":[],"serviceStartTest":46,"unitStartOverridden":["tests\\integration\\download\\_fixture.js:98"],"latestForPage":"function","latestProd":[],"latestTests":["tests\\unit\\download\\721-latest-vs-attribution.test.js:34"]}
# R15_Y_COLLISION {"name":"yande.re 911 scene Old.png","distinct":"yande.re 911 scene Old-1.png","scanAfter":["New/yande.re 911 scene New.png","New/yande.re 911 scene Old-1.png"],"unattributed":[],"files":[{"name":"yande.re 911 scene New.png","tags":["scene","New"],"bytes":"first-version"},{"name":"yande.re 911 scene Old-1.png","tags":["scene","Old-1"],"bytes":"second-version"}]}
not ok 2 - rename and rescan after a tagged Y download name collision preserves tags and replaces the actual former artist tag
# tests 2 / # pass 0 / # fail 2
```

## §7 末行

B06_M1_FIX_T11: DONE 3 / PARTIAL 0
