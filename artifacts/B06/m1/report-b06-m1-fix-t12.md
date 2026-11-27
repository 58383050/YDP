# B06 M1 施工 — 整改 T12（F1 / F2 / F3 闭环）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审、二审每轮均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## §0 依据与范围

- 一审全量 r27：`PASS 11 / FAIL 3`（`artifacts/B06/review/B06-m1-build-first-r27.md`）。本单闭合 F1（36 行 loc 旁锚）、F2（零读者导出别名）、F3（占用名双实现），并清理 O-2（service 头注释）与 O-3（domain 死依赖 `schedule`）。
- BATCH=B06；SEQ=708-739,1030,1031,1066,1070；MUTATE=tests/unit/download/**、tests/integration/download/**、artifacts/B06/**；源码仅改 `src/server/download/{naming,service,worker,domain}.js`。
- 未改探针原件（`D:/tmp/b06-m1/**`）；未做 git 写操作；未读 `HANDOFF.md` / `PLAYBOOK.md`；未扩边到 B06 M2。

## §1 红 → 绿对照

| 项 | 红态（处理前实跑） | 绿态（定稿后实跑） |
|---|---|---|
| F2 | `rg -n "createDownloadRunner|createDownloadService" src tests` 仅命中 `service.js:248/249` 两个声明行；`service.js:15` 的 `createDownloadWorker` 导入只服务别名 | 两个别名与孤立导入均删；`rg` 零命中；`node --test tests/unit/download/726-occupancy-single-authority.test.mjs` 2/2 pass |
| F3 | `rg -n "function (targetPathForUnit|takenNamesOf)" src/server/download/service.js src/server/download/worker.js` 命中 `service.js:104` 与 `worker.js:10` 两处定义 | 唯一权威 `naming.js:50 freeNameOf`；service 准入与 worker 回落均消费；新用例 2/2 pass，r12/r13 回落探针 2/2 pass |
| F1 | `node D:/tmp/b06-m1/evidence-r27/loc-table.cjs` → `badRows=` 22 行 / 29 旁锚 | 36 行全部重锚定，100 锚点逐行回读 `LOC_BAD=0`，`FIELD_DIFF=0` |
| O-2 | `service.js:1` 头注释含「执行循环」 | 头注释改为「准入 → 有效任务去重 → 建任务 → 中止」，与导出面一致 |
| O-3 | `domain.js:59` 向 `createDownloadUnitService` 传入未接收的 `schedule` | 该死依赖删除；工厂签名与全部调用点一致 |

## §2 F2 闭环说明

- `service.js` 移除 `createDownloadRunner` / `createDownloadService` 两个零读者导出及只服务别名的 `createDownloadWorker` 导入；生产装配走 `domain.js#createDownloadUnitService`，执行器走 `worker.js#createDownloadWorker`，两者各自独立。
- 旧名兼容别名属兼容层（最高要求 3）且无调用方（最高要求 4），删除后全仓测试与运行不变；`verify-readers` 仍 `PASS ZERO-READER keys=1367`。
- O-2 / O-3 同步回收，未留第二份注释事实或死依赖。

## §3 F3 闭环说明

- 唯一权威：`naming.js#freeNameOf`（`src/server/download/naming.js:50`）合并盘上目录项、在办任务目标路径、图库在册且在盘文件三类事实，再调用同文件 `withFreeName` 得出空闲名；`exceptTaskId` 只用于替代版证伪回落时排除任务自身旧路径。
- 消费方：准入 `service.js:103-110`（正常目标与替代版原件回落路径）与执行回落 `worker.js:9-18`（失败任务重试路径），两处均只传参数，不再复制算法。
- 删除自检：`targetPathForUnit` / `takenNamesOf` 两份副本已删；`src/server/download/occupancy.js` 不存在；`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 改为精确守卫（无 `occupancy.js`、无双定义、两处消费唯一权威），1/1 pass。

## §4 全量 I1 累计申报（自 `D:/tmp/b06-second-r9/candidate-end.json`）

下表的 118 行由 `node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t12.md --emit` 实算结果替换 t11 申报表对应行后合并生成，尺寸与行段均来自当前树实测。

| `artifacts/B06/fill.json` | modified | 22528→23612 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→12384 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→5507 | L19-L29, L36-L65, L74-L80, L93-L111, L114-L124 |
| `src/server/download/domain.js` | modified | 2721→3767 | L1-L8, L12-L18, L37-L47, L51-L91 |
| `src/server/download/naming.js` | modified | 2820→4644 | L1-L91 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→6228 | L19-L31, L33-L42, L44-L56, L68-L82, L85-L91, L110-L137, L168-L175 |
| `src/server/download/runner.js` | modified | 1506→2197 | L1-L6, L10-L28, L33-L39, L42-L56, L63-L72 |
| `src/server/download/service.js` | modified | 9151→8700 | L1-L4, L6-L14, L20-L26, L37-L56, L70-L125, L131-L137, L143-L151, L163-L169, L178-L194, L198-L215 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3379 | L3-L9, L50-L67 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/download/worker.js` | added | 0→1772 | L1-L54 |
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
| `tests/unit/download/726-occupancy-single-authority.test.mjs` | added | 0→1420 | L1-L27 |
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

实跑：
```
$ node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t12.md
undeclared=0
extra_declared=0
size_mismatch=0
uncovered_hunks=0
RESULT: PASS
```

## §5 绿态验证

- 36 行 loc 逐锚点回读（脚本 `artifacts/B06/m1/fix-t12-loc-calibrate.cjs`；原始输出 `artifacts/B06/m1/fix-t12-loc-readback.txt`）：
```
708	src/server/download/admission.js:19	if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };
708	src/server/download/service.js:168	url: version.url,
708	src/server/download/routes.js:10	const result = await service.requestCard(body ?? {});
709	src/server/download/admission.js:19	if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };
709	src/server/download/service.js:175	if (!decision.created) return decision;
710	src/server/download/service.js:80	const candidates = [unit.targetRelPath];
710	src/server/download/admission.js:41	if (localComplete) return { created: false, reason: 'local_complete' };
711	src/server/download/service.js:158	const version = selectDownloadVersion({
711	src/server/download/repository.js:36	(artist_id, work_id, page_index, url, ext, target_rel_path, content_key, version_id,
711	src/server/download/repository.js:42	pageIndex,
711	src/server/download/repository.js:47	versionId ?? null,
712	src/server/download/service.js:211	request,
712	src/server/download/service.js:212	requestCard,
713	src/server/download/runner.js:22	while (active < concurrency) {
713	src/server/download/runner.js:28	run(task);
714	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
714	src/server/download/runner.js:56	}, retryDelayMs);
715	src/server/download/runner.js:65	start() {
715	src/server/download/runner.js:67	repo.resumeUnfinished(clock(), runEpoch);
716	src/server/download/admission.js:22	return { created: false, reason: 'format_conversion_not_allowed' };
716	src/server/download/writer.js:20	fs.writeFileSync(abs, bytes);
717	src/server/download/panel.js:20	const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);
717	src/server/download/panel.js:24	const badge = { running: 0, failed: 0, completed: history.length };
717	src/server/download/read-model.js:8	return buildPanel({ tasks: repo.listTasks(), runEpoch });
718	src/server/download/panel.js:22	.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)
718	src/server/download/panel.js:23	.map(view);
718	src/server/download/repository.js:168	listHistory() {
719	src/server/library/removal.js:20	if (download) cleanups.push((artistId) => download.abortForArtist(artistId));
719	src/server/download/repository.js:155	WHERE artist_id = ? AND status IN ${ACTIVE}`,
720	src/server/download/size-admission.js:14	if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1700 || height < 770) {
720	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
721	src/server/download/service.js:80	const candidates = [unit.targetRelPath];
721	src/server/download/service.js:97	return fileComplete(root, unit.targetRelPath);
721	src/server/download/service.js:202	workId: card.workId,
722	src/server/download/admission.js:41	if (localComplete) return { created: false, reason: 'local_complete' };
722	src/server/download/service.js:55	try {
723	src/server/download/repository.js:82	findActive(unit) {
723	src/server/download/service.js:200	if (Array.isArray(card.items)) return { created: false, reason: 'batch_not_supported' };
724	src/server/download/routes.js:17	path: '/api/download/panel',
724	src/server/download/panel.js:29	return { expandable: true, running, history, badge };
725	src/server/download/runner.js:48	schedule(() => {
725	src/server/download/runner.js:54	repo.retry(task.id, clock());
725	src/server/download/routes.js:5	return [
726	src/server/download/naming.js:50	export function freeNameOf({ root, relPath, repo, libraryRepo, fsOps = fs, exceptTaskId = null }) {
726	src/server/download/repository.js:84	all(`SELECT * FROM download_task WHERE status IN ${ACTIVE} ORDER BY id`).find((task) =>
726	src/server/download/writer.js:20	fs.writeFileSync(abs, bytes);
726	src/server/db/migrations/025_version_attribution.sql:3	ALTER TABLE download_task ADD COLUMN version_id INTEGER;
727	src/server/download/routes.js:5	return [
727	src/server/library/download-state.js:3	export function downloadStateOf(file) {
727	src/server/waterfall/filter.js:21	export function excludeDownloaded(card) {
728	src/server/download/repository.js:82	findActive(unit) {
728	src/server/download/version-identity.js:12	export function sameVersion(left, right) {
728	src/server/db/migrations/023_download_task_content_key.sql:2	ALTER TABLE download_task ADD COLUMN content_key TEXT;
729	src/server/download/runner.js:67	repo.resumeUnfinished(clock(), runEpoch);
729	src/server/download/repository.js:162	`UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?
729	src/server/download/repository.js:141	complete(id, { fileSize, now }) {
730	src/server/download/writer.js:20	fs.writeFileSync(abs, bytes);
730	src/server/download/repository.js:112	retry(id, now) {
731	src/server/download/runner.js:48	schedule(() => {
731	src/server/download/runner.js:56	}, retryDelayMs);
732	src/server/download/service.js:212	requestCard,
732	src/server/download/routes.js:10	const result = await service.requestCard(body ?? {});
732	src/server/download/read-model.js:8	return buildPanel({ tasks: repo.listTasks(), runEpoch });
733	src/server/download/panel.js:20	const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);
733	src/server/download/panel.js:22	.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)
733	src/server/download/repository.js:168	listHistory() {
734	src/server/download/repository.js:69	return one("SELECT * FROM download_task WHERE status = 'pending' ORDER BY id LIMIT 1") ?? null;
734	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
734	src/server/download/runner.js:56	}, retryDelayMs);
735	src/server/download/admission.js:41	if (localComplete) return { created: false, reason: 'local_complete' };
735	src/server/download/service.js:80	const candidates = [unit.targetRelPath];
736	src/server/library/download-state.js:3	export function downloadStateOf(file) {
736	src/server/waterfall/repository.js:111	downloadState: downloadStateOf(statusFile),
736	src/web/waterfall/download-badge.js:8	export function statusBadge(card) {
737	src/server/download/routes.js:5	return [
737	src/server/download/runner.js:67	repo.resumeUnfinished(clock(), runEpoch);
737	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
738	src/server/library/presence.js:27	repo.setFilePresent(f.id, present);
738	src/server/download/routes.js:23	handler: () => ({ items: service.history() }),
738	src/server/library/download-state.js:5	if (file.present === 0) return 'deleted';
738	src/server/download/redownload.js:6	const card = cardsOf(artistId).find((entry) => entry.relPath === relPath);
739	src/server/download/panel.js:22	.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)
739	src/server/download/runner.js:67	repo.resumeUnfinished(clock(), runEpoch);
739	src/server/download/repository.js:168	listHistory() {
1030	src/server/download/naming.js:15	import { isActiveStatus } from './task-status.js';
1030	src/server/library/naming.js:31	export function buildYandereFileName({ work, tags = [], ext }) {
1030	src/server/library/naming.js:139	export function dedupeName(name, taken) {
1031	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
1031	src/server/download/runner.js:56	}, retryDelayMs);
1031	src/server/download/repository.js:141	complete(id, { fileSize, now }) {
1066	src/server/download/source-selection.js:35	export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {
1066	src/server/download/source-selection.js:63	originalSize: originalBytes,
1066	src/server/download/transfer.js:21	if (task.stream) {
1066	src/server/download/writer.js:29	export function createOriginalSink({ root, relPath }) {
1066	src/server/download/size-admission.js:32	export async function assertOriginalAdmission(bytes, expected = null) {
1066	src/server/download/repository.js:117	if (current?.status !== 'failed' || current.lossy !== 1 || current.original_url == null || current.url === current.original_url) {
1066	src/server/db/migrations/026_download_task_expected_size.sql:3	ALTER TABLE download_task ADD COLUMN expected_width INTEGER;
1070	src/server/download/runner.js:67	repo.resumeUnfinished(clock(), runEpoch);
1070	src/server/download/runner.js:47	if (repo.recordFailure(task.id, clock())) {
1070	src/server/download/repository.js:162	`UPDATE download_task SET status = 'pending', run_epoch = ?, updated_at = ?
ANCHORS=100 LOC_BAD=0
```
- 36 行 `fill.json` 与 `rows-b06-all.csv` 对照：`FIELD_DIFF=0`；空行/注释/纯标点锚点 `LOC_BAD=0`。
- 19 件探针（15 件外部 `.mjs` ＋ 4 件当前树定向用例）：`node --test` 实测 `tests 25 / pass 25 / fail 0`，原始 TAP 见 `artifacts/B06/m1/fix-t12-probes19.tap.txt`。清单：Q3 六件、c-page-dates、r19-1030、second-r15 三件（composition-edges／response-controls／reverse-source-response）、review-r13 两件（fallback-occupied-library／y-rename-roundtrip）、review-r12 fallback-collision、review-r14 y-tags-exact，以及定向 `726-occupancy-single-authority`／`720-file-read-error-retry`／`1066-headers`／`726-badge-source-split`。
- 5 件历史快照探针（`service-surface`／`service-consumed-surface`／`dl01-actual-variant`／`dpy-co-death`／`surfaces-and-y`）早已引用 T8/T10/T13 删除的旧返回键或旧别名，r27 前即非当前树可运行面；本单不恢复旧公开面（最高要求 4），以同义务的当前有效探针与仓内用例替代，依据见 `report-b06-m1-fix-t8.md` §4 与 `report-b06-m1-fix-t11.md` §1。
- 36 行 ev：见 `artifacts/B06/m1/fix-t12-node-test.tap.txt` 与 `fix-t12-download-tests.tap.txt`（下载域 175/175 pass）；一审 r27 的 81 件行用例在定稿树上重跑仍全绿。

## §6 Gate 与四校验器

- `node --test`：`artifacts/B06/m1/fix-t12-node-test.tap.txt`，`tests 1710 / pass 1709 / fail 0 / skipped 1`。
- 单文件体积机检（`src,tests` 代码后缀 > 20000 B）：`CODE_COUNT=0`。
- 四校验器：`artifacts/B06/m1/fix-t12-validators.txt`，末行分别为 `PASS V1–V7` / `PASS SCHEDULE` / `PASS BATCH-TABLE B06` / `PASS ZERO-READER keys=1367`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `artifacts/B06/m1/fix-t12-fingerprint.txt`。

## §7 自证与删除自检

- 第 2 项（模块化）：唯一权威 `naming.js#freeNameOf` 只回答「目标目录空闲名」一个问题；service 只做准入，worker 只做执行装配；删除任一调用方不影响另一条链，删除权威两链同时失效（共灭）；无新增 `extends`、无模块级可变状态；代码文件均 ≤20 KB。
- 第 3 项（禁止补丁套补丁）：占用名规则只有一份实现；旧名别名删除，没有覆写、旁路或兼容层。
- 第 4 项（禁止给不存在的东西加判定）：删除两个零读者导出与 domain 死依赖；唯一权威有 2 个生产调用方；无不可达分支或预留回退。
- 第 5 项（修改空间）：行号是代码位置的第二表示，本次在源码定稿后最后一次校准两账；规则改动只动 `naming.js#freeNameOf`，调用方无需同步改算法。
- 删除自检：删 `freeNameOf` → 正常准入与替代回落同时红；删任一调用点 → 对应链路红而另一链路仍绿；删旧别名/死依赖 → 全量测试不变。

B06_M1_FIX_T12: DONE 3 / PARTIAL 0
