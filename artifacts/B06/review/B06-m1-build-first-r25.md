# B06 M1 施工全量一审 r25

FIRST_REVIEW_FULL: PASS/7

被审对象＝当前工作树 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；
差异基线＝`D:/tmp/b06-second-r9/candidate-end.json`（822 文件）；判据＝`D:/tmp/b06-m1-checklist.md` 全文（Q3-1—Q3-6 ＋ R14-1—R14-8）。
红侧根＝`D:/tmp/b06-second-r9/isolated`，实测其 820 个 `src/`＋`tests/` 文件与基线 sha256 逐个全等（`same=820 diff=0 miss=0`），可作未修候选。

## 派单越界检查

派单越界检查：无

逐项核对：① 无施工步骤（只给被审对象、输出纪律、边界、免验前置、范围块）；② 无预下合规结论（§4 只写"不得以主控自核/作者自证/任一级审核 PASS 免验"，§5 写"无"）；③ 未把引用当要求——判据本体在清单内逐条给出，派单只引用路径与节号，且五项原文照抄在正文首段；④ 范围块 `BATCH=B06`／`SEQ=708-739,1030,1031,1066,1070`（36 行）／`MUTATE=artifacts/B06/review/**` 与 §0 报告路径、§1 被审面一致，无越界面。

## §1 Q3-1—Q3-6（红→绿，本席自跑）

红侧命令统一为 `node --test --test-reporter=tap D:/tmp/b06-m1/probes/<probe>`；绿侧前缀 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`。两侧均留原始 TAP 事实行。

| 条 | seq | 红侧（isolated）实测 | 绿侧（工作树）实测 | 判 |
|---|---|---|---|---|
| Q3-1 | 721 | `fail 1`；`second={"created":false,"reason":"local_complete"} taskCount=1 onDisk=["910 p0 画师甲.jpg"] secondBytes=null` | `pass 1`；`second={"created":true,"id":2} taskCount=2 onDisk=["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"] secondBytes="q3-1-p-original-v2"` | 成立 |
| Q3-2 | 726 | `fail 1`（后段红）；`Q3_2A card.downloadState="downloaded" present=1 relPath="画师甲/910 p0 画师甲.jpg" preview=同路径 reveal=同路径`；前段 `Q3_2B pass`（共享已成立） | `pass 2`；后段 `Q3_2A downloadState="not_downloaded" present=null preview=null reveal=null`；前段 `Q3_2B downloadState="downloaded" relPath=null preview=reveal="画师甲/302 画师甲.jpg"` | 成立（前段共享／后段分别管理分列判） |
| Q3-3 | 728 | `fail 1`；`second={"created":false,"reason":"task_exists","id":1}` | `pass 1`；`second={"created":true,"id":2}`；`Q3_3_AFTER taskCount=2 bytesByPath={…-1.jpg:"v2", …jpg:"v1"}` | 成立 |
| Q3-4 | 735 | `fail 1`；`Q3_4 second={"created":false,"reason":"local_complete"} taskCount=1 onDisk=["910 p0 画师甲.jpg"]` | `pass 1`；`Q3_4 second={"created":true,"id":2} taskCount=2 onDisk=["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]` | 成立（taskCount=2／onDisk=2 有实际数字） |
| Q3-5 | 736 | `fail 1`；`Q3_5 card.downloadState="downloaded" preview="画师甲/910 p0 画师甲.jpg" previewBytes="q3-5-p-original-1800x800" revealBytes="…-1800x800"` | `pass 1`；`Q3_5 card.downloadState="not_downloaded" preview=null previewBytes=null reveal=null revealBytes=null` | 成立（字节对账：红侧预览／定位读到 v1 字节） |
| Q3-6 | 公开面 | `fail 1`；`waterfallDomain.recovery present=true prodReaders=0 testReaders=2 TEST_ONLY/ZERO_READER`；`downloadDomain.stop present=true prodReaders=0 testReaders=1 TEST_ONLY/ZERO_READER` | `pass 1`；两键均 `present=false verdict=ABSENT`，`prodHits=[]` | 成立 |

探针有效性反证（防"写死"）：Q3-1 红侧事实行 `versions:[{id:1,content_key:null},{id:2,content_key:null}]` 与判据场景（双无键）逐字相符；Q3-2 前段在红侧已绿、后段红，说明探针区分两段义务而非整条写死；Q3-6 红侧 `testHits` 列出 `tests/integration/download/1066-pixiv-unknown-size.test.js:107`、`tests/integration/waterfall/_waterfall-fixture.js:102`、`tests/unit/waterfall/756-recovery-fact-boundary.test.js:20` 三处真实读者，绿侧仅余 756 一处（键已不存在）。

## §2 R14-1 · 36 行逐行（状态／loc 回读／ev 实跑）

每行 ev＝该行 `test` 列全部文件，本席逐个 `node --test` 实跑（脚本 `D:/tmp/b06-m1/r25-rows-run.cjs`，原始汇总 `D:/tmp/b06-m1/r25-rows-run.tsv`）。loc 列给出首锚 `文件:行` 与回读片段；备注列标出记录层问题（见 §10 O-01/O-02）。

| seq | id | 状态 | loc 回读（首锚） | ev 实跑 | depends | 备注 |
|---|---|---|---|---|---|---|
| 708 | GM-022 | 待依赖 | `download/admission.js:19` if (input.explicitClick !== true) return { created: false, reaso | files=2 pass=5 fail=0 | @B06-M2 | |
| 709 | GM-023 | 已实现 | `download/admission.js:19` if (input.explicitClick !== true) return { created: false, reaso | files=1 pass=1 fail=0 | — | 首锚＝显式点击闸，不指向 validate() |
| 710 | GM-024 | 已实现 | `download/service.js:87` } catch (err) { | files=2 pass=6 fail=0 | — | |
| 711 | GM-028 | 已实现 | `download/service.js:191` const unit = validate(input); | files=1 pass=1 fail=0 | — | |
| 712 | GM-054 | 已实现 | `download/service.js:274` repo, | files=2 pass=2 fail=0 | — | 首锚＝装配参数，批量闸在 service.js:234 |
| 713 | GM-055 | 已实现 | `download/runner.js:22` if (!started \|\| isStopped()) return; | files=1 pass=1 fail=0 | — | 含注释锚 service.js:139 |
| 714 | GM-056 | 已实现 | `download/runner.js:43` onWritten?.(task, written); | files=1 pass=1 fail=0 | — | |
| 715 | GM-057 | 已实现 | `download/runner.js:64` (空行) | files=1 pass=1 fail=0 | — | 含空行锚 runner.js:64 |
| 716 | GM-066 | 已实现 | `download/writer.js:17` export function writeOriginal({ root, relPath, bytes }) { | files=2 pass=3 fail=0 | — | |
| 717 | GM-077 | 待依赖 | `download/panel.js:20` const running = tasks.filter((task) => isActiveStatus(task.statu | files=1 pass=1 fail=0 | @B06-M2 | |
| 718 | GM-078 | 待依赖 | `download/panel.js:21` const history = tasks | files=1 pass=1 fail=0 | @B06-M2 | |
| 719 | GM-088 | 已实现 | `library/removal.js:20` if (download) cleanups.push((artistId) => download.abortForArtis | files=3 pass=4 fail=0 | — | |
| 720 | GM-089 | 已实现 | `download/size-admission.js:32` export async function assertOriginalAdmission(bytes, expected = | files=1 pass=3 fail=0 | — | 含注释锚 service.js:139 |
| 721 | GM-141 | 已实现 | `download/service.js:87` } catch (err) { | files=4 pass=9 fail=0 | — | |
| 722 | GM-163 | 已实现 | `download/service.js:87` } catch (err) { | files=1 pass=2 fail=0 | — | |
| 723 | GM-201 | 已实现 | `download/repository.js:82` findActive(unit) { | files=2 pass=3 fail=0 | — | |
| 724 | GM-202 | 待依赖 | `download/panel.js:29` return { expandable: true, running, history, badge }; | files=1 pass=1 fail=0 | @B06-M2 | |
| 725 | GM-206 | 已实现 | `download/runner.js:43` onWritten?.(task, written); | files=1 pass=1 fail=0 | — | |
| 726 | GM-207 | 已实现 | `download/service.js:139` // 726/GM-207：目标路径的归属在准入后一次定下… | files=8 pass=16 fail=0 | — | 含注释锚（同规则） |
| 727 | GM-235 | 已实现 | `download/routes.js:10` const result = await service.requestCard(body ?? {}); | files=1 pass=1 fail=0 | — | |
| 728 | GM-279 | 已实现 | `download/repository.js:82` findActive(unit) { | files=3 pass=5 fail=0 | — | |
| 729 | GM-280 | 已实现 | `download/repository.js:160` resumeUnfinished(now, runEpoch) { | files=1 pass=1 fail=0 | — | 含空行锚 runner.js:64 |
| 730 | GM-281 | 已实现 | `download/writer.js:17` export function writeOriginal({ root, relPath, bytes }) { | files=1 pass=1 fail=0 | — | |
| 731 | GM-282 | 已实现 | `download/repository.js:112` retry(id, now) { | files=1 pass=1 fail=0 | — | |
| 732 | GM-284 | 待依赖 | `download/routes.js:10` const result = await service.requestCard(body ?? {}); | files=1 pass=1 fail=0 | @B06-M2 | |
| 733 | GM-285 | 待依赖 | `download/panel.js:21` const history = tasks | files=1 pass=1 fail=0 | @B06-M2 | |
| 734 | GM-286 | 已实现 | `download/repository.js:71` ensurePath(id, relPath, now) { | files=1 pass=2 fail=0 | — | |
| 735 | GM-287 | 已实现 | `download/service.js:87` } catch (err) { | files=3 pass=8 fail=0 | — | 含注释锚（同规则） |
| 736 | GM-299 | 已实现 | `waterfall/repository.js:111` downloadState: downloadStateOf(statusFile), | files=11 pass=21 fail=0 | — | |
| 737 | GM-316 | 已实现 | `download/routes.js:10` const result = await service.requestCard(body ?? {}); | files=1 pass=1 fail=0 | — | 含空行锚 runner.js:64 |
| 738 | GM-317 | 待依赖 | `library/presence.js:22` for (const f of repo.listAllFiles()) { | files=5 pass=15 fail=0 | @B06-M2 | |
| 739 | GM-318 | 待依赖 | `download/repository.js:160` resumeUnfinished(now, runEpoch) { | files=1 pass=1 fail=0 | @B06-M2 | |
| 1030 | G02 | 已实现 | `download/naming.js:15` export function downloadFileName({ source, sourcePid, pageIndex, | files=5 pass=16 fail=0 | — | |
| 1031 | G03 | 已实现 | `download/runner.js:43` onWritten?.(task, written); | files=1 pass=1 fail=0 | — | 含注释锚 service.js:139 |
| 1066 | DL-01 | 已实现 | `download/source-selection.js:35` export function selectDownloadVersion({ candidates = [], url, ex | files=7 pass=19 fail=0 | — | 含注释锚 service.js:139 |
| 1070 | RUN-04 | 已实现 | `download/repository.js:160` resumeUnfinished(now, runEpoch) { | files=1 pass=1 fail=0 | — | 含空行锚 runner.js:64 |

小结：36/36 行 ev 实跑 0 fail（逐行 pass 相加＝158 fail=0），`fill.json` 与 `rows-b06-all.csv` 逐字段 `FIELD_DIFF=0`（自写比对 `D:/tmp/b06-m1/r25-field-diff.cjs`），状态分布 `已实现 28／待依赖 8`。

`待依赖` 8 行（708/717/718/724/732/733/738/739）依赖点核验（本席独立取证）：

- 前端下载接线确实不存在：`src/web/api.js` 全文只有 `fetchAccounts/requestDisable/requestLogin/requestLoginStatus/fetchConnection`，无下载请求函数；`src/web/waterfall/WaterfallPage.vue:362` 为 `download() {},` 空实现 → 708、738 的"点击段归 @B06-M2"成立。
- 面板 UI 确实不存在：`src/web/**` 无下载面板组件；`src/web/shell/TopBar.vue:148` 明写"下载任务与进度页尚未建立（@B06）"→ 717/718/724/732/733/739 的"面板 UI 归 @B06-M2"成立；服务端分账（`panel.js`／`read-model.js`／`listHistory`）已在位并有绿测。

## §3 R14-2 · I1 改动完备性

自写比对（`D:/tmp/b06-m1/r25-i1.cjs` 与 `r25-i1-hunks2.cjs`，基线内容取自 isolated 全等副本）：

| 项 | 实测 | 判 |
|---|---|---|
| 文件集 | 基线 822 → 当前 842；added 20、modified 93、deleted 0；申报 113＝added 20＋modified 93 | 一致 |
| 未申报文件 | `UNDECLARED 0`；`EXTRA_DECLARED 0` | 一致 |
| 申报状态 | 113 条状态与实算类型全等（`STATUS_MISMATCH 0`） | 一致 |
| 行段覆盖 | 93 个 modified 文件共 269 个 hunk（`git diff --no-index -U0`），逐 hunk 落在申报 `Lx-Ly` 内：`UNCOVERED_HUNK 0`；20 个 added 文件申报 `L1-L<行数>` 全数覆盖 | 一致 |
| 申报多余行段 | 仅 `fill.json L1-L293`（实际 292 行）、`rows-b06-all.csv L1-L38`（实际 37 行）各多 1 行 → 见 O-03 | 观察 |

## §4 R14-3 · I2 原 FAIL 项红→绿（本席自跑）

条目→测试文件映射取自探针驱动 `D:/tmp/b06-m1/review-r14/history.py` 的 `test_names` 表（驱动代码，非结论），文件按名在 `tests/` 内解析后逐个实跑；R4-3 为静态项，其判法取自探针目录内的标签映射记录，命令与结论均由本席重跑得出。

| 项 | 实跑文件 | 实测 | 判 |
|---|---|---|---|
| A1 | `720-file-read-error-retry`、`720-reject-release-retry` | pass=2 fail=0 | 绿 |
| A2 | `1066-absent-session-stop-at-source`、`1066-headers` | pass=5 fail=0 | 绿 |
| A3 | `726-cross-site-shared-status`、`726-shared-status-consumers`、`726-keyless-share-status` | pass=9 fail=0 | 绿 |
| A4 | `738-deleted-redownload`、`588-redownload-triggers` | pass=5 fail=0 | 绿 |
| A5 | `712-no-batch-download`、`712-batch-route` | pass=2 fail=0 | 绿 |
| R4-1 | `726-same-path-version-boundary` | pass=1 fail=0 | 绿 |
| R4-2 | `726-badge-source-split`、`external-links`（unit＋integration） | pass=15 fail=0 | 绿 |
| R4-3 | `rg 'WATERFALL_(THEME\|COLUMNS\|ANCHOR\|HOTKEYS)' src tests` | 全部命中 `src/server/platform/ui-pref-catalog.js`（:8,10,12,13 私有、:16-21 导出、:37-59 switch），无第二处 | 绿 |
| N1 | `726-version-in-flight-coexist`、`728-queue-dedupe`、`728-content-key-algorithm` | pass=6 fail=0 | 绿 |
| N2 | `710-local-complete-skip`、`735-skip-without-copy` | pass=3 fail=0 | 绿 |
| N3 | `736-versioned-current-file` | pass=3 fail=0 | 绿 |
| K1 | `728-queue-content-identity`、`710-local-complete-skip`、`735-skip-without-copy` | pass=4 fail=0 | 绿 |
| K2 | 同 R4-2（`726-badge-source-split`＋`external-links`） | pass=15 fail=0 | 绿 |
| K3 | `668-display-source-authority`、`726-display-row-single-point` | pass=5 fail=0 | 绿 |
| K4 | `696-own-original-reveal`、`736-current-version-preview-only`、`736-deleted-preview-premise`、`736-versioned-current-file` | pass=8 fail=0 | 绿 |
| K5 | `state-holder-registry` | pass=3 fail=0 | 绿 |

二审 r8 两项阻断（本席自跑两侧）：

- 696 定位关联：`B06_PROBE_ROOT=D:/tmp/b06-second-r8/isolated node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `fail 1`，事实行 `DUPLICATE_REVEAL={"relPath":"X/910 X.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X.png","exists":false,"spawn":["explorer","/select,",false]}`；当前工作树 → `pass 1`，`{"relPath":"X/910 X-1.png","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":[…,true]}`。红→绿成立。
- 仓储共灭：`D:/tmp/b06-second-r8/boundaries.mjs` 按树各跑一次（当前树用 `src`＋`tests`＋`package.json` 副本＋`node_modules` junction，脚本仅在副本内改写并 `RESTORED=true`）。对照：

| 变异点 | 组 | r8 isolated | 当前工作树 |
|---|---|---|---|
| `selectCardFile` | identity | tests 6 pass 1 fail 5 | tests 6 pass 1 fail 5 |
| `selectCardFile` | recovery | tests 3 pass 2 fail 1 | tests 3 pass 2 fail 1 |
| `selectCardFile` | candidate(683 准入页) | tests 5 pass 5 | tests 5 pass 5 |
| `recoveryOf` | identity | tests 6 pass 6 | tests 6 pass 6 |
| `recoveryOf` | recovery | tests 3 pass 0 fail 3 | tests 3 pass 0 fail 3 |
| `rotate90` | angle／navigation | 2 fail／6 pass | 2 fail／6 pass |
| `buildSequence` | angle | tests 2 fail 0 pass | **tests 2 pass 0 fail** |
| `buildSequence` | navigation | tests 6 pass 5 fail 1 | tests 6 pass 5 fail 1 |

`selectCardFile` 变异后仍绿的 3 条逐条核对为本意控制项，不是第二套权威：`738 外部删除→已删除；主动重下成功…`（走 redownload/路由，不经选择点）、`756 补回只依赖公开轮次投影：抽掉存储行读面不影响`（该条显式断言恢复不依赖存储读面）、`756 补回与来源日期独立出料`（无本地文件也成立）。`recoveryOf` 变异使 3/3 恢复测试全灭＝共灭成立。`buildSequence→angle` 由"红"变"绿"是解耦改善（旋转模型不再被预览排序连带），非回归。

## §5 R14-4 · I3 消费端反证

自建 import 图（`D:/tmp/b06-m1/r25-consumers.cjs`，解析 `src`＋`tests` 全部 `.js/.vue` 的静态 import/require），对 24 个改动 src 模块求"直接生产消费者＋传递测试文件"，共 170 个测试文件，按 18 个一批 `--test-concurrency=3` 实跑：

```
batch 0-17: pass=88 fail=0      batch 90-107: pass=79 fail=0
batch 18-35: pass=72 fail=0     batch 108-125: pass=60 fail=0
batch 36-53: pass=41 fail=0     batch 126-143: pass=23 fail=0
batch 54-71: pass=36 fail=0     batch 144-161: pass=51 fail=0
batch 72-89: pass=72 fail=0     batch 162-169: pass=26 fail=0
TOTAL pass=548 fail=0
```

- 生产消费者为 0 的改动模块仅 `src/server/main.js`（组合根，无静态 import 方，进程入口直接运行）。其唯一改动为 `pagesOf: waterfallDomain.repository.pagesOf` → `waterfallDomain.pageDates.pagesOf`；全仓 `pagesOf` 读取面已核：`repository` 不再导出（`tests/integration/waterfall/756-pages-date-single-problem.test.js:15` 断言 `hasOwn(env.repository,'pagesOf')===false`），`page-dates.js:12` 提供唯一实现，`wiring/dpy.js` 与 `main.js:220` 均经注入消费，无残留旧路径调用。
- 每个改动模块至少有一个直接测试文件覆盖（`modules with 0 targeted tests: none`）。

## §6 R14-5 · I4 联动反证

| 业务事实 | 改动处 | 未改动处 | 同源取证 | 判 |
|---|---|---|---|---|
| 版本身份（无键版＝版本行 id） | `download/service.js:121-125 localCompleteOf`、`platform/works/versions.js versionIdBefore` | `waterfall/repository.js:47-80 selectCardFile`（`latestVersionRows`＋`currentIds`） | Q3-1／Q3-4／Q3-5 三探针绿；`721-latest-vs-attribution` 绿 | 一致 |
| 内容键／等键跨站共享 | `service.js:106-119`（按实际摘要核验） | `selectCardFile:50-68`（`currentKeys`＋他卡等键文件） | Q3-2 前段 `downloadState=downloaded relPath=null preview=reveal=共享路径`；后段三者皆空 | 一致 |
| 下载态／展示行选择 | `waterfall/repository.js:111 downloadStateOf(statusFile)` | `src/web/waterfall/download-badge.js:9-10`（只读 `card.downloadState`）、`736-selection-parity` | K3 pass=5、K4 pass=8、N3 pass=3 | 一致 |
| 本地文件定位（预览／定位／重下） | `selectCardFile.localPath` | `previewFacts:140`、`revealTarget:154` 同取 `selection.localPath`；`738` 重下走 `present=0` 行 | Q3-5 字节对账（绿侧 preview/reveal 皆 null）；`696-own-original-reveal`、`736-current-version-preview-only` 绿 | 一致 |
| 扫描写入归属 | `library/scanner.js:48-61`（实测摘要→`attributeVersion`） | `library/repository.js:70 upsertFile`（`versionId` 默认 null） | 生产写入方仅 `scanner.js:54` 与 `service.js:298`，两处均带归属；`710-local-complete-library-scan`（11 条）绿 | 一致 |
| 命名（P/Y/D 与旧名兼容） | `download/naming.js:15-23`、`library/naming.js:21-33` | `parseFileIdentity`／`identityOf` 同一文法 | 见下 | 一致 |

2026-11-25 用户确认的文件名格式逐站核对：P＝`${pid} p${pageIndex} ${artist}.${ext}`（`download/naming.js:19`）；Y＝`yande.re <yid> <tags...>.<ext>`（`library/naming.js:30-33`，标签空则不产生尾随空格）；D＝`D_${pid} ${artist}.${ext}`（`:21`）。旧命名兼容：`IMAGE_NAME`（`<id>[ p<n>] <画师名>.<ext>`）与 `YANDERE_ID_DEDUPE`（`yande.re <id>[-n].<ext>`）并存解析，`identityOf` 统一还原站点身份；`1030` 五文件 pass=16、`736-tagged-y-name-rescan`／`736-conflict-name-rescan` 绿。

## §7 R14-6 · 模块化四子条（逐模块）

**依赖接口不依赖实现**：改动模块间只经导出的工厂／函数交互。逐条核对 import 面：`domain.js:4` 取 `createDownloadService`／`createDownloadRunner`（导出名），`service.js` 不读 `repo` 内部字段而只调 `findActive/createTask/ensurePath/listTasks/listFiles/upsertFile` 等导出方法；`waterfall/repository.js:16` 只用 `pageIdentity.versionRowsOf/pageKeysOf` 与 `released.listReleased/sourcesOf`；`main.js:220` 用 `waterfallDomain.pageDates.pagesOf` 而非深取 `repository` 内部。无跨模块直接读写内部字段。判：成立。

**组合优先于继承**：本批 113 个文件无新增 `extends`；全仓 `extends` 仅 `tests/unit/web/exit-flow.test.js:51`（既有测试假件）与 `src/server/library/rename-undo.js:6`（`UndoFailure extends Error`，既有、未改动）。装配一律 `createX(deps)`。判：成立。

**状态纪律**：`node tools/export-contract.mjs --seqs 708-739,1030,1031,1066,1070` → `state=4`，持有者 `main.js:52`（组合根槽）、`artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8`，与本批改动文件逐个对照：改动模块内无未登记模块级可变状态（`service.js`／`runner.js` 的 `started/active/stopped` 均为工厂实例闭包；`source-selection.js:8` 为 `Object.freeze` 式只读 Set）。判：成立。

**单一职责**（逐模块回答"移走该问题，哪些输出一起失效"）：

| 模块 | 该模块承载的唯一问题 | 移走后一起失效的输出 | 判 |
|---|---|---|---|
| `download/admission.js` | 显式点击／格式／本地完成的准入决定 | `admitDownload` 及其三个拒绝原因 | 单一 |
| `download/card-resolver.js` | 卡片身份→可下载单位（选源、候选、标签） | `createCardResolver` 唯一输出 | 单一 |
| `download/naming.js` | 目标文件名／扩展名／占用名 | 4 个导出全灭 | 单一 |
| `download/version-identity.js` | "是否同一版本"的唯一判定 | `sameContent`／`sameVersion` | 单一 |
| `download/source-selection.js` | 选版（原件 vs 同尺寸小版） | `selectDownloadVersion`＋阈值常量 | 单一 |
| `download/size-admission.js` | 实得尺寸／完整性准入 | 两个断言函数 | 单一 |
| `download/repository.js` | 任务表事实（身份、状态、恢复） | 仓储全部方法 | 单一 |
| `download/runner.js` | 执行循环（并行、重试、恢复） | `createRunner` 的 `start/wake` | 单一 |
| `download/panel.js` | 面板投影（运行／历史／角标） | `buildPanel` | 单一 |
| `download/service.js` | 请求准入＋执行装配 | 请求准入（`createDownloadUnitService`／`createDownloadService`）与装配（`createDownloadRunner`）同一流水线、同一依赖集；`createDownloadRunner` 唯一生产消费者是组合根 `domain.js:73` | 单一（附 O-06 候选信号） |
| `download/domain.js` | 下载域生产装配 | 全部默认装配 | 单一 |
| `library/naming.js` | 本地命名文法（构造／解析／改名） | 全部导出 | 单一 |
| `library/scanner.js` | 目录扫描与归属写入 | `createScanner` | 单一 |
| `library/repository.js` | 图库表事实 | 仓储方法 | 单一 |
| `library/directory.js` | 子目录枚举 | `listSubdirs` | 单一 |
| `library/routes.js` | 图库 HTTP 面 | `createLibraryServices`／`createLibraryRoutes` | 单一 |
| `library/renamer.js` | 改名执行（1 字节改动） | `createRenamer` | 单一 |
| `platform/works/admission.js` | 作品准入（新作品／新版本） | `createAdmission` | 单一 |
| `platform/works/versions.js` | 版本事实（最新行、版本身份） | `latestVersionRows`／`versionFacts`／`createVersions` | 单一 |
| `waterfall/repository.js` | "这张卡当前的本地文件是哪一份"及其派生读面 | `cardsOf`／`previewFacts`／`revealTarget` 同灭（同取 `selectCardFile`） | 单一 |
| `waterfall/page-dates.js` | 页日期投影 | `pagesOf` | 单一 |
| `waterfall/page-identity.js` | 页身份推导 | `versionRowsOf`／`pageKeysOf` | 单一 |
| `waterfall/domain.js` | 瀑布流域装配 | 全部默认装配 | 单一 |
| `main.js` | 全应用组合根 | 进程装配 | 单一 |

## §8 R14-7 · 根因归并（每轮固定项）

本轮 FAIL＝0，无"缺哪一个唯一权威"的归并对象；仍对三项 T10 整改做删除自检（把新加机件拿掉，问题是否仍在），证明修的是根因不是症状。全部在 `D:/tmp/b06-m1/r25-boundary` 副本内改后还原（`RESTORED=true`）：

| 根因 | 删除自检 | 实测 | 结论 |
|---|---|---|---|
| R14-V 版本身份与选源响应同源 | 删 `localCompleteOf` 的 `unit.versionId` 分支（退回"目标路径非空即完成"） | Q3-1 由 `pass 1` 变 `fail 1`，事实行回到 `second={"created":false,"reason":"local_complete"} taskCount=1` | 修的是根因：完成判据改挂在版本身份上 |
| R14-Y Y 站改名精确匹配 | 把 `-N` 后缀启发式加回 `replaceArtistName`（`olds.has(tag) \|\| DEDUPE_SUFFIX.test(tag) && olds.has(tag.replace(DEDUPE_SUFFIX,''))`） | `y-tags-exact` 由 `pass 1` 变 `fail 1`：`afterTags=["New","Old","scene"]`（合法标签 `Old-2` 被吞） | 修的是根因：画师身份只按精确标签判定 |
| R14-S 生产工厂测试形态 | 把 `stop` 加回 `createDownloadDomain` 返回面 | Q3-6 由 `pass 1` 变 `fail 1`：`downloadDomain.stop present=true prodReaders=0 TEST_ONLY/ZERO_READER` | 修的是根因：返回面收敛，测试走正式入口 |

## §9 R14-8 · 补丁套补丁／无主判定

- 同一业务事实无两份权威：版本身份只在 `version-identity.js`（`sameContent`／`sameVersion`）＋`versions.js#versionIdBefore`；完成判据只在 `service.js#localCompleteOf`；本地文件选择只在 `selectCardFile`；Y 文件名文法只在 `library/naming.js`（`download/naming.js:20` 复用 `buildYandereFileName`）；页日期只在 `page-dates.js`（`repository` 已不导出 `pagesOf`，测试断言在案）。
- 零调用公开面：本批新增导出逐个查读者（`listSubdirs` 8、`createPageDates` 5、`latestVersionRows` 12、`versionFacts` 5、`sameContent` 9、`sameVersion` 3、`assertOriginalFileAdmission` 14、`STATIC_THRESHOLD_BYTES` 4、`buildYandereFileName` 4），无一为 0；`createRunner` 返回面仅 `start/wake`（Q3-6 实证 `recovery`／`stop` 已不在返回对象上）。
- 不可达分支／回退：`localCompleteOf` 末段 `fileComplete(targetRelPath)` 仅用于无版本行、无内容键的低层 `request()` 形态（`requestCard` 必经 `versionIdBefore`），属既有请求形态而非"以后可能"；`repository.retry` 的原件切换分支有 `:117` 前置判定，删除自检未发现双重实现。另发现 `runner.pump` 的 `run_epoch` 不匹配分支为同步 `continue`，见 O-04（产品路径不可达，但形态是死循环）。
- 未发现覆写／旁路／兼容层／后置迁移修缮：三个新迁移（025/026/027）都是新增列，无数据回填脚本、无"修缮基线"步骤。

## §10 观察项（不阻断，随 M 收口处理）

| 编号 | 事实 | 取证 |
|---|---|---|
| O-01 | 4 行 loc 含空行锚：715/729/737/1070 的 `src/server/download/runner.js:64` 现为空行（实现行应为 `:66 start()`／`:68 repo.resumeUnfinished`） | `D:/tmp/b06-m1/r25-anchor-kind.cjs` 输出 `BLANK@src/server/download/runner.js:64 «»` |
| O-02 | 2 行首锚不指向实现语句：709 首锚＝`admission.js:19` 显式点击闸（实现在 `validate()`／单卡解析）；712 首锚＝`service.js:274 repo,`（批量闸在 `service.js:234`）；另 4 行含跨规则注释锚（713/720/1031/1066 指向 `service.js:139` 的 726 注释） | 同上脚本 `COMMENT@…` 行与 §2 表备注列 |
| O-03 | 申报行段比文件多 1 行：`fill.json L1-L293`（实际 292 行）、`rows-b06-all.csv L1-L38`（实际 37 行） | `(Get-Content artifacts/B06/fill.json).Count`＝292；`rows-b06-all.csv`＝37 |
| O-04 | `runner.js:21-31 pump()` 对 `run_epoch` 不匹配用 `continue`，若队列头存在陈旧 epoch 的 `pending` 行会同步死循环（事件循环被占死）；本席以直接改行复现 `TIMEOUT_4S`（改行后 `WOKE` 未打印）。产品路径不可达：`start()` 先 `resumeUnfinished` 重置全部 active 行，`createTask` 只用本进程 epoch | `D:/tmp/b06-m1/r25-stale-epoch2.test.mjs` ＋ `r25-stale-epoch-run2.mjs`（`TIMEOUT_4S`）；对照 `r25-stale-epoch.test.mjs`（start 后改行→`resumeUnfinished` 复位，`AFTER={"status":"running","epoch":1}`） |
| O-05 | `src/server/download/naming.js:5-6` 注释仍写 Y 本地名＝`<id> <画师名>.<ext>`，与 `:14`／`:20` 的 `yande.re <yid> <tags...>` 矛盾（同一事实两处表示，且旧处已过时） | 文件内两处原文对照 |
| O-06 | `service.js` 同时承载请求准入与 `createDownloadRunner` 装配；`createDownloadRunner` 的唯一生产消费者是组合根 `domain.js:73`，其注释自陈"移走本函数只失去默认执行装配，service.js 的事务与准入逻辑仍可独立测试"——共灭判据下属候选信号，本席判为同一流水线的装配面，不阻断 | `service.js:263-315`、`domain.js:73-84` |
| O-07 | `artifacts/B06/m1/report-b06-m1-fix-t10.md` §2 称"36 行 loc 已按当前实现位置校准；36 行 FIELD_DIFF=0"，与 O-01/O-02 不符：FIELD_DIFF=0 只证明两份账目自洽，不证明 loc 指向实现 | 本报告 §2／§3 实算 |

## 结论

五项判据逐项：① 功能完整——36/36 行 ev 实跑 0 fail、8 行待依赖依赖点实证缺失、Q3 六条红→绿；② 模块化——依赖面只认导出、无新增 `extends`、状态持有者 4 个与代码登记一致、逐模块共灭判定成立、`CODE_COUNT=0`；③ 无补丁套补丁——三项根因删除自检均回红；④ 无无主判定——新增导出无零读者、返回面已收敛；⑤ 修改空间——同一事实单点表示（版本身份／本地文件选择／命名文法／页日期）。未发现阻断项；7 条观察不阻断，建议随 M1 收口并入 fill 一并修正 O-01—O-03、O-05。

B06_M1_BUILD_REVIEW_FIRST_R25: PASS 7 / FAIL 0
