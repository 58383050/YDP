FIRST_REVIEW_FULL: FAIL/1

# B06 M1 施工全量一审 r26

## 0 派单越界检查

派单越界检查：无。

- 0.1 席位/路径/首末行/报告体积：本席 r26 唯一交付 `artifacts/B06/review/B06-m1-build-first-r26.md`，首末行按模板，不读上轮审核结论（§5 无），报告 ≤60 KB。
- 0.2 对象与边界：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`、差异基线 `D:/tmp/b06-second-r9/candidate-end.json`、申报 `artifacts/B06/m1/report-b06-m1-fix-t11.md`；全文执行 `D:/tmp/b06-m1-checklist.md`。
- 0.3 派单没有给施工步骤、没有预下合规结论、没有把引用当要求；范围块 `BATCH=B06 / SEQ=708-739,1030,1031,1066,1070 / MUTATE=artifacts/B06/review/**` 与本席写入一致。

共用取证：本席临时根 `D:/tmp/b06-m1/r26/`；红态根 `D:/tmp/b06-second-r9/isolated`；绿态根 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`。所有结论均为本席实跑，不采信施工报告自报。

## 1 Q3-1 seq 721

- **判**：成立（绿）。红态造出对应缺陷，绿态全部断言成立。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs`（默认隔离根）→ `not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete`；`# tests 1 / # pass 0 / # fail 1`，`EXIT=1`。输出：`D:/tmp/b06-m1/r26/red-q3-1-...tap.txt`。
- **命令/绿**：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `ok 1 ...`；`# tests 1 / # pass 1 / # fail 0`，`EXIT=0`。
- **原始输出摘录**：`# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2,"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}`。第二次请求独立任务、两文件、第二任务字节为 v2。

## 2 Q3-2 seq 726

- **判**：成立（绿），且前后段分别判，未合并。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs` → `not ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版`；前段 `ok 2 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态`；`# tests 2 / # pass 1 / # fail 1`，`EXIT=1`。反例确实命中后段。
- **命令/绿**：同命令加 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'` → `ok 1` 与 `ok 2`；`# tests 2 / # pass 2 / # fail 0`，`EXIT=0`。
- **后段原始输出**：`# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}`；旧档在盘但下载态不是 downloaded、预览/定位为空。
- **前段原始输出**：`# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`；等键跨站共享状态，借 Y 字节不借本卡路径。

## 3 Q3-3 seq 728

- **判**：成立（绿）。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs` → `not ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务`；`# fail 1`，`EXIT=1`。
- **命令/绿**：同命令加当前树根 → `ok 1 ...`；`# tests 1 / # pass 1 / # fail 0`，`EXIT=0`。
- **队列回执与字节**：`# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}`；`# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}`。无 `task_exists`，两任务两字节各一份。

## 4 Q3-4 seq 735

- **判**：成立（绿），计数证据已入行。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs` → `not ok 1 - Q3-4 / 735 / 已准入双无键新版：任务数与在盘文件数各 2`；`# fail 1`，`EXIT=1`。
- **命令/绿**：同命令加当前树根 → `ok 1 ...`；`# tests 1 / # pass 1 / # fail 0`，`EXIT=0`。
- **原始输出**：`# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`；`# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}`。`taskCount=2`、`onDisk.length=2`。

## 5 Q3-5 seq 736

- **判**：成立（绿），三消费者逐项对账且核对未改动处。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs` → `not ok 1 - Q3-5 / 736 / 已准入新版而本地只有旧原图：三消费者字节对账`；`# fail 1`，`EXIT=1`。
- **命令/绿**：同命令加当前树根 → `ok 1 ...`；`# tests 1 / # pass 1 / # fail 0`，`EXIT=0`。
- **原始输出**：`# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`；`# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`。卡片态、预览路径/字节、定位路径/字节同判：当前版未下载即三者不认旧版，算点/落库/读面一致。

## 6 Q3-6 公开面

- **判**：成立（绿），逐键核对象级读者，不按同名属性跨对象汇总。
- **命令/红**：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs` → `not ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费`；`# fail 1`，`EXIT=1`。
- **命令/绿**：同命令加当前树根 → `ok 1 ...`；`# tests 1 / # pass 1 / # fail 0`，`EXIT=0`。
- **逐键原始输出**：`# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],"testHits":[{"file":"...tests\\unit\\waterfall\\756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}`。两键均不在返回对象上，红态命中「仍在返回对象且无生产读者」，绿态闭合。

## 7 R14-1 功能完整（36 行逐行）

- **判**：36 行状态/`depends`/证据命令三者自洽；全部 69 件证据文件本席实跑 `0 fail`；唯一阻断不在此条，见 §13/§14。
- **独立命令**：按 `artifacts/B06/fill.json` 36 行 `rows.<seq>.ev` 去重逐件跑 `node --test --test-reporter=tap <evfile>`；输出落 `D:/tmp/b06-m1/r26/evidence-runs.txt`。汇总：`EVIDENCE_FILES=69`、`EVIDENCE_FAIL_FILES=0`。
- **loc 回读**：36 行每个 `loc` 锚点均存在且行号未越界：`LOC_BAD=0`。账目一致用本席脚本复算：`ROWS=36 FILL=36 ISSUES=0 EXTRA=0`、`field diffs: 0`（`D:/tmp/b06-m1/review-r20/fillcmp.cjs` 与本席重跑同结论）。

| seq | 状态 | loc 回读片段（首锚点） | ev 实跑输出摘录 |
|---|---|---|---|
| 708 | 待依赖 @B06-M2 | `admission.js:19 if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' }` | `708-explicit-click-only.test.js`: `tests 1/pass 1/fail 0`；`708-card-payload.test.js`: `tests 4/pass 4/fail 0` |
| 709 | 已实现 | `admission.js:19` 同显式点击入口，簇成员不展开 | `709-cluster-single-member.test.js`: `1/1/0` |
| 710 | 已实现 | `service.js:87` 本地完成读面 | `710-local-complete-skip.test.js`: `1/1/0`；`710-local-complete-library-scan.test.js`: `5/5/0` |
| 711 | 已实现 | `service.js:191` 请求入口 | `711-pixiv-page-unit.test.js`: `1/1/0` |
| 712 | 已实现 | `service.js:241` 请求入口后段 | `712-no-batch-download.test.js`: `1/1/0`；`712-batch-route.test.js`: `1/1/0` |
| 713 | 已实现 | `runner.js:22` runner 装配 | `713-parallel-independent.test.js`: `1/1/0` |
| 714 | 已实现 | `runner.js:43` 重试原子 | `714-continuous-retry.test.js`: `1/1/0` |
| 715 | 已实现 | `runner.js:64` resume 原子 | `715-restart-resume.test.js`: `1/1/0` |
| 716 | 已实现 | `writer.js:17` 原始字节落盘 | `716-original-format.test.js`: `1/1/0`；`728-content-key-algorithm.test.js`: `2/2/0` |
| 717 | 待依赖 @B06-M2 | `panel.js:20/29` 服务端状态角标/读面 | `717-panel-progress.test.js`: `1/1/0` |
| 718 | 待依赖 @B06-M2 | `panel.js:21` 历史读面 | `718-completed-history.test.js`: `1/1/0` |
| 719 | 已实现 | `removal.js:20` 删除侧接线 | 三件：`719-remove-artist-terminates` `1/1/0`、`719-removal-terminates` `1/1/0`、`719-crawl-terminates` `2/2/0` |
| 720 | 已实现 | `size-admission.js:32 assertOriginalAdmission` | `720-obtained-size-admission.test.js`: `3/3/0` |
| 721 | 已实现 | `service.js:87` 本地完成；`library/scanner.js:54` 扫描 | 四件：`721-real-original-skip` `2/2/0`、`721-keyless-version-local-complete` `1/1/0`、`710-local-complete-library-scan` `5/5/0`、`721-latest-vs-attribution` `1/1/0` |
| 722 | 已实现 | `service.js:87` 无损坏自动处理分支 | `722-no-automatic-corruption-handling.test.js`: `2/2/0` |
| 723 | 已实现 | `repository.js:82` 有效任务单数 | `723-single-valid-task` `2/2/0`、`723-duplicate-request-route` `1/1/0` |
| 724 | 待依赖 @B06-M2 | `panel.js:29` 进度读取面 | `724-single-progress-panel.test.js`: `1/1/0` |
| 725 | 已实现 | `runner.js:43` 无限重试/无暂停 | `725-auto-retry-only.test.js`: `1/1/0` |
| 726 | 已实现 | `service.js:136`；`migrations/025_version_attribution.sql:3` | 八件全绿，含 `726-shared-content-status` `3/3/0`、`726-keyless-share-status` `1/1/0`、`736-versioned-current-file` `3/3/0` |
| 727 | 已实现 | `routes.js:10` 无单图忽略面 | `727-no-single-image-ignore.test.js`: `1/1/0` |
| 728 | 已实现 | `repository.js:82`；`migrations/023...:2` | `728-queue-dedupe` `2/2/0`、`728-content-key-algorithm` `2/2/0`、`728-keyless-version-queue` `1/1/0` |
| 729 | 已实现 | `repository.js:160` resume | `729-restart-keeps-success.test.js`: `1/1/0` |
| 730 | 已实现 | `writer.js:17` 整份覆盖 | `730-restart-from-scratch.test.js`: `1/1/0` |
| 731 | 已实现 | `repository.js:112` 失败留队 | `731-wait-network-recovery.test.js`: `1/1/0` |
| 732 | 待依赖 @B06-M2 | `service.js:226` 后台取件 | `732-background-progress.test.js`: `1/1/0` |
| 733 | 待依赖 @B06-M2 | `repository.js:168` 持久历史 | `733-panel-history-visible.test.js`: `1/1/0` |
| 734 | 已实现 | `runner.js:22/43` 先入先出与重试 | `734-queue-order-infinite-retry.test.js`: `2/2/0` |
| 735 | 已实现 | `service.js:87/136` 目标路径判定 | `735-skip-without-copy` `2/2/0`；`710-local-complete-library-scan` `5/5/0`；`721-latest-vs-attribution` `1/1/0` |
| 736 | 已实现 | `waterfall/repository.js:111/123/145` 同点选择 | 十一件全绿，含 `736-current-version-preview-only` `1/1/0`、`736-selection-parity` `1/1/0`、`736-tagged-y-name-rescan` `1/1/0` |
| 737 | 已实现 | `routes.js:10` 只请求/面板/历史 | `737-no-pause-resume-retry.test.js`: `1/1/0` |
| 738 | 待依赖 @B06-M2 | `presence.js:22` / `redownload.js:4` | 五件全绿（点击段归 @B06-M2） |
| 739 | 待依赖 @B06-M2 | `repository.js:160` run_epoch 过滤 | `739-session-history.test.js`: `1/1/0` |
| 1030 | 已实现 | `download/naming.js:15`；`library/naming.js:21/93/149` | 五件全绿：`1030-site-naming` `1/1/0`、`1030-yandere-tags-naming` `10/10/0`、`1030-tags-chain-e2e` `1/1/0`、`708-platform-identity` `3/3/0`、`1030-selected-y-tags-chain` `1/1/0` |
| 1031 | 已实现 | `runner.js:43` 无限重试 | `1031-infinite-retry-no-pause.test.js`: `1/1/0` |
| 1066 | 已实现 | `source-selection.js:35/59`；`026...sql:3` | 七件全绿：`1066-static-version-selection` `4/4/0`、`1066-unknown-version-size` `3/3/0`、`1066-streaming-transfer` `6/6/0`、四件 integration 各 `1/1/0` 或 `2/2/0` |
| 1070 | 已实现 | `repository.js:160` / `runner.js:64` | `1070-unfinished-resume.test.js`: `1/1/0` |

36 行中 27 已实现、9 待依赖（708/717/718/724/732/733/738/739 均 @B06-M2；上表 9 行），依赖批次与依赖点均在 `depends` 与 note 中逐行写明，符合最高要求 1 第一段。

## 8 R14-2 I1 改动完备性

- **判**：成立。以派单 §1 面（当前 `src/**`、`tests/**`、`fill.json`、`rows-b06-all.csv`）对比 `D:/tmp/b06-second-r9/candidate-end.json`，申报清单 == 实际字节差异集。
- **独立命令/输出**：本席重算 `SCOPE_COUNT=846 DECLARED_COUNT=117 UNDECLARED=0 EXTRA=0 SIZE_MISMATCH=0`；申报表 117 行均可在当前树找到且字节数相符。
- 注：`artifacts/B06/m1/` 下的历史证据/报告是派单 §1 共用清单 §4 点名的证据目录，不属申报字节面；按路径白名单排除后（仅 `fill.json` 与 `rows-b06-all.csv` 两件账目）复核仍为 0 差异。

## 9 R14-3 I2 原 FAIL 项红→绿复现

- **判**：成立。本席独立复跑 A1—A5、R4-1/2/3、N1/2/3、K1—K5 与 r8 两项阻断；红态用隔离基线/历史 TAP 自证，绿态当前树全过。
- **命令要点**：旧 replay 脚本读 `B06_AUDIT_TMP`（夹具临时根），首次未设时得到 `ENOENT mkdtemp 'undefined\r275-b06-XXXXXX'`；这不是产品红，重设 `$env:B06_AUDIT_TMP='D:/tmp/b06-m1/r26/audit-tmp'` 后同脚本全绿。原始输出：`D:/tmp/b06-m1/r26/i2b-*.out.txt`。
- **A 组**：`replay-A1.mjs` → `✔ A1 file open fault settles and retries on original task`、`tests 1/pass 1/fail 0`；`replay-A2.mjs` → 4/4/0；A3/A4/A5 在 `review-r14/A3.tap|A4.tap|A5.tap` 与当前全量 gate 中逐件 0 fail。
- **R 组**：`replay-R4-1.mjs` → `✔ 726 requesting current content with older local content at that work path`、`1/1/0`；R4-2/K2 当前 `i2-R4-2.tap` `tests 11/pass 11/fail 0`（`726 徽标只读服务端 downloadState`、来源行不重判）；R4-3 由 Q3-6 公开面 1/0 闭合。
- **N 组**：`replay-N1.mjs`、`replay-N2.mjs`、`replay-N3.mjs` 均 `✔`、`1/1/0`。
- **K 组**：`i2-K1.tap` `8/8/0`（本地完成/共享状态/队列/不复制）；`i2-K2.tap` `135/135/0`（跨层联动全表）；`i2-K3.tap` `14/14/0`；`i2-K4.tap` `8/8/0`；`i2-K5.tap` `3/3/0`（`@state-holder` 登记与快照一致）。
- **r8 两项**：`node D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `EXIT=0`，当前卡路径/删除/重下三态一致；`node D:/tmp/b06-second-r8/boundaries.mjs` → `EXIT=0`，旧树边界注入转红、当前树 6/6/0、3/3/0、5/5/0、6/6/0 等全部按预期闭合，`CO_DEATH` 逐组成立。
- **T11 申报自证不采信部分**：`report-b06-m1-fix-t11.md` §1/§3/§5/§6 复制的 `R15_REVERSE_RESPONSE` 红输出写进「绿态验证」段，但本席独立在当前树跑 `reverse-source-response.test.mjs` 得 `raced.created=true`、`control.reason=task_exists`、`ok 1`、`1/1/0`；结论按本席实跑，不按申报复制块。此为记录层瑕疵，非功能阻断。

## 10 R14-4 I3 消费端反证

- **判**：成立（对本轮申报改动而言）；唯一 FAIL 属 R14-5 跨路径同事实，不在此重复计。
- **直接 import/调用方**：`review-r20/importers.cjs` 与 `importers2.cjs` 实跑输出 `download/size-admission.js <= src/server/download/domain.js`、`library/routes.js <= ...main.js/http/routes.js/...`、`platform/works/admission.js <= domain.js/service.js/backfill.js/...`，逐条对应断言不破；`composition-edges.test.mjs` 当前树 `tests 2/pass 2/fail 0`，`# R15_MAIN_CONSUMERS 182 192 205 226 357 scanner=versionIdOfContent startup=runner.start`、`# R15_WIRING_CONSUMERS admission=works.createAdmission preview=waterfall.repository.previewFacts`。
- **跨层对账**：`tests/integration/download/726-version-in-flight-coexist.test.js` `2/2/0`（在办旧任务+新版本各自任务/文件）；`tests/integration/download/726-shared-status-consumers.test.js` `5/5/0`（两卡徽标与两筛选同消费共享状态）；Q3-5 三消费者（算点/落库/读面）字节对账见 §5。
- **命名联动**：`r19-1030-tags-e2e.test.mjs` 当前树 `EXIT=0`，目标路径 `画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet.png`；`r19-i4-y-rename.test.mjs` `1/1/0`（改名保留其余标签、替换旧画师标签）。

## 11 R14-5 I4 联动反证

- **判**：**FAIL/1（唯一阻断）**。本轮改动生效后，扫描入库路径与下载入库路径对同一「当前版是否已下载/是否可预览定位」给出两套判定；这直接命中清单 R14-5「两套判定即 FAIL」，也命中最高要求 3（同一业务事实两份权威）与 5（同一事实多处表示）。
- **红/绿反证实测**：四个 r15 联动探针固定 `ROOT='D:/program files/tools/codeg-YDP'`，在本席当前工作树执行：
  - `node --test --test-reporter=tap D:/tmp/b06-m1/probes/r15-scan-attribution.test.mjs` → `not ok 1`；`# R15_LINK={"versions":[{"id":1,"content_key":null}],"file":{"relPath":"画师甲/910 p0 画师甲.jpg","present":1,"owned":1,"contentKey":"57908fc83b203bcbd7fa4b2a74a08089","versionId":null},"card":{"downloadState":"not_downloaded","present":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null,"diskBytes":"scan-imported-original"}`。
  - `node --test --test-reporter=tap D:/tmp/b06-m1/probes/r15-scan-attribution-download.test.mjs` → `not ok 1`，`# tests 1/pass 0/fail 1`。
  - `node --test --test-reporter=tap D:/tmp/b06-m1/probes/r15-scan-share.test.mjs` → `not ok 1`；`# R15_SCAN_SHARE={"versions":[{"work_id":1,"content_key":"718080c2275fde53a56af8bbc315eb95"},{"work_id":2,"content_key":null}],"files":[{...,"contentKey":"718080c2...","versionId":null},{...,"contentKey":"718080c2...","versionId":null}],"card":{"downloadState":"not_downloaded","present":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"onDisk":"scan-shared-bytes"}`。
  - `node --test --test-reporter=tap D:/tmp/b06-m1/probes/r15-scan-deleted.test.mjs` → `not ok 1`；`# R15_SCAN_DELETED={"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"}}`。
- **对照（证明探针不是恒假）**：同一四探针把 `ROOT` 指向旧候选 `D:/tmp/b06-second-r9/isolated`（BASELINE 副本）：LINK `ok 1` `1/1/0`、DOWNLOAD `ok 1` `1/1/0`、DELETED `ok 1` `1/1/0`；SHARE 在旧树命中另一断言（`preview` 指本卡而非等键 Y 路径，见 `# R15_SCAN_SHARE ... card.downloadState='downloaded', preview='画师甲/910 p0 画师甲.jpg'`）。当前树把「无版本归属的扫描行」一律判 `not_downloaded` 且预览/定位空，旧树对同形事实判 `downloaded`/有预览。两边判据不同，且当前树自身与 `fill.json` 710/721/736 声明的「扫描实测摘要与版本行内容键全等才认当前版」不一致。
- **受影响 seq**：710、721、726、735、736、738（同一内容键/本地文件归属事实）；不扩算 708/717/718/724/732/733/739（M2 面板段）或 1030/1031/1066/1070。
- **修法边界（事实层，不指定改法）**：扫描入库与下载入库必须共用同一「版本归属 + 本地完成 + 三读面」事实源；不能靠新增第三张适配表或在卡片读面再判一次来绕开。

## 12 R14-6 模块化四子条逐模块

- **判**：四子条均无新增阻断；20 KB 机检按钩子扩展名 `CODE_COUNT=0`。
- **依赖接口不依赖实现**：`src/server/download/domain.js:17—87` 组合根只注入 `service/repo/readModel/transfer/runner/cardResolver/redownload` 的导出函数；`releasedCardOf` 只消费 `waterfallOf().cardsOf` 与 `identityRepo.listArtists` 公开读面；`src/server/waterfall/domain.js:21—77` 只把 `cards/admittedPages` 组合成 `repository`，`recovery` 只留 `recoveryOf` 一项。消费端实跑见 §10。
- **单一职责（逐模块回答「移走该问题，哪些输出一起失效」）**：
  - `src/server/download/service.js`（请求解析/准入/建任务/中止）：移走它，`requestCard`/`abortForArtist` 与本地完成判定一起失效；面板/历史/执行器仍可独立构造。
  - `src/server/download/worker.js`（执行器装配）：移走它，生产 `start`/`wake` 与自动重试失效；准入与读面仍可测。删除自检：`runnerStopProd=[]`、`runner=["start","wake"]` 由 `surfaces-and-y.test.mjs` 当前树 2/2/0 实证。
  - `src/server/download/naming.js` + `src/server/library/naming.js`（Y/P/D 命名与去重词法）：移走命名问题，`1030-site-naming`/`1030-yandere-tags-naming`/`1030-y-rename-roundtrip` 一并失效；下载队列与读面不受影响。
  - `src/server/waterfall/page-dates.js`（已准入页日期）：移走它日期出料失效，`recovery`/卡片选档照常；集成用例 `756-pages-date-single-problem` 在 gate 中 0 fail。
  - `src/server/waterfall/recovery.js`（补回事实）：移走它 `recoveryOf` 失效，`postedAt`/卡片选档照常；K5 与 boundary co-death 实跑通过。
  - `src/server/download/admission.js`（显式点击/同图准入）：移走它 708/710/723/735 的准入判定一起失效；执行器/命名仍成立。
- **组合优先于继承**：本轮申报 117 文件无新增 `extends`（新增 `worker.js`、`directory.js`、`page-dates.js` 与 3 个 migration 均为函数/事件/组合装配），审核席逐文件读导出面确认。
- **状态纪律**：`src/web/shell/store.js`、`src/web/shell/panel-stream.js` 为既有 `@state-holder` 豁免；本轮新逻辑未新增模块级可变状态，`domain.js` 内 `let wake/start` 是组合根装配闭包变量，由注入函数回填，非对外可读写的全局状态；K5 `tests/unit/waterfall/state-holder-registry.test.js` 当前 `3/3/0`，`stateHolders` 快照与代码登记逐条对上。
- **20 KB**：按钩子扩展名 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' }` → 空集，`CODE_COUNT=0`。派单给出的宽口径 PowerShell 命令会命中两件数据文件 `src/server/pinyin-table.json` (266981 B) 与 `src/server/tag-cn.json` (388749 B)，二者不在 `.git/hooks/pre-commit` 的 `LIMIT=20000` 扩展名集合内（钩子第 18 行仅列 js/mjs/cjs/jsx/ts/tsx/vue/css/scss/sass/less/html），且不属本轮申报改动，记观察不阻断。

## 13 R14-7 根因归并

- **判**：本轮 1 个 FAIL 归并到 1 个唯一权威缺口；以下只给事实层与删除自检，不含改法指令。
- **F-01（唯一阻断）·「扫描入库文件的版本归属/本地完成」没有唯一权威**：
  - 同事实两条判定：当前树上，`src/server/library/scanner.js` 把盘上字节按摘要写入 `library_file`，但无版本行内容键可比对时 `versionId=null`；`src/server/waterfall/repository.js` 的卡片/预览/定位读面据此判 `downloadState=not_downloaded`、`previewFacts=null`、`revealTarget=null`（r15 三探针红）。另一条路径——`createAdmission` 准入 + `download/service.js` 下载写入 + `migrations/025_version_attribution.sql`——对同一「盘上有该卡完整字节」事实判 `downloaded` 并给预览/定位（Q3-1/Q3-4/Q3-5 绿，36 行 710/721/726/735/736 的证据全绿）。
  - 受影响 seq：710、721、726、735、736、738；跨层同事实的算点/落库/读面判定不一致，按 R14-5 判阻断。
  - 根因不是症状：证据是 `fill.json` 710/721/736 的 note 明写「扫描实测摘要与版本行内容键全等才认当前版」，而当前实现只对「有内容键的版本行」做到这一点；对 P 无键版本行与「扫描行无 versionId」的组合缺少同一权威判定。改一处读面或补一个回退分支只会把三消费者之一变绿，另两处仍红。
  - 删除自检：把新增的 `migrations/025_version_attribution.sql`、`versionIdOfResponse`、`worker.js` 拿掉，Q3 六条会转红（已用隔离根红态复现），说明它们确实是当前权威实现的一部分；但把「扫描行无 versionId」这条输入拿掉，F-01 消失——说明本轮只补了下载写入侧权威，没把扫描入库侧收归到同一权威。这是根因未被闭合的直接证据。
- 非阻断观察（不计入 FAIL）：O-1 申报 T11 报告 §3/§5/§6 绿态段复制了红态输出，但本席实跑当前树对应探针全绿；记录层问题，不另开阻断。O-2 宽口径体积命令命中两件既有 JSON 数据表，钩子不覆盖，不另开阻断。
- **审核链归因（本级）**：上一轮 FAIL 的「V 反向响应归版 / Y 去重词法 / S 公开面」三项本轮均独立复现红→绿（§9），但修复 V 时把版本归属判定只接到响应返回路径，未接到扫描入库路径，导致 F-01 的跨路径分裂。这是 2026-11-26 全量审核新发现的联动缺口，不是对单批变更的抽样误判。

## 14 R14-8 禁止补丁套补丁／禁止无主判定

- **判**：**FAIL/1（与 §11/§13 同一根因，不重复计数）**；除此之外无零读者公开面、不可达分支或为「以后可能」的回退。
- **同一业务事实两份权威**：即 §13 F-01。扫描入库路径与下载写入路径各自决定「当前版是否已在盘」，卡片下载态/预览/定位三个消费者只能看到其中一条路径的结果；违反最高要求 3（同一业务规则只有一个权威实现）与 5（同一事实不得多处表示）。
- **零调用公开面**：Q3-6 当前树逐键 `recovery`/`stop` 均 `present=false`（`ABSENT`）；`verify-readers.mjs` 末行 `PASS ZERO-READER keys=1367`；未发现新公开面无人调用。
- **不可达分支/未来回退**：本轮新增 `migrations/025/026/027` 都是既有下载任务的字段补充，有真实写入方（下载写入与 size admission）；`worker.js` 的 `start`/`wake` 有生产装配调用（`main.js:182/192/205/226/357` 由 `composition-edges.test.mjs` 实读）；`library/directory.js` 被 `library/scanner.js` 与命名链调用。未发现「以后可能」的兼容层。

## 15 结论

14 条判据逐条独立取证：Q3-1—Q3-6 六条红绿齐备；R14-1—R14-4、R14-6 成立；R14-5 与 R14-8 命中同一根因 F-01；R14-7 归并完毕。

Gate（本席实跑）：`node --test --test-reporter=tap` → `# tests 1708 / # pass 1707 / # fail 0 / # skipped 1 / # todo 0`、`EXIT=0`；四校验器 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1367`；钩子扩展名 `CODE_COUNT=0`。

阻断数按唯一根因计 1（F-01），不是按重复条目计 2。

建议整改范围（事实层）：把扫描入库的「实测摘要 → 版本归属 → 本地完成 → 三读面」与下载写入路径收归到同一权威判定，并补跨路径同事实断言（扫描入库/下载入库同卡同字节必须同判）；不得另建适配表或读面回退。

B06_M1_BUILD_REVIEW_FIRST_R26: PASS 13 / FAIL 1
