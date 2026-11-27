FIRST_REVIEW_FULL: FAIL/4

# B06 M1 施工一审全量 r19

- 判据：`D:/tmp/b06-m1-checklist.md`（§2 Q3-1—Q3-6 ＋ §3 R14-1—R14-8，共 14 条）。每条均由本席自跑命令、自留 TAP，未沿用任何历史 PASS。
- 被审对象：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；差异基线 `D:/tmp/b06-second-r9/candidate-end.json`（822 键）＋ `D:/tmp/b06-second-r9/isolated`（844 文件）。
- 证据目录：`D:/tmp/b06-m1/evidence-r19/`（red/green TAP、I1/I2/I3、36 行逐行）。
- 环境：Windows / PowerShell、Node v24.21.0；仓根 `D:/program files/tools/codeg-YDP`。

## §0 派单越界检查

**派单越界检查：无。**

- 未给施工步骤、未预下合规结论；§1 只给被审面与基线，§4 明确禁止以免验代替取证。
- 对共用清单是「路径引用」而非「引用当要求」：14 条判据正文只在 `D:/tmp/b06-m1-checklist.md` 出现一次；本单不复制、不改写。
- 范围块自洽：`BATCH=B06`、`SEQ=708-739,1030,1031,1066,1070`（36 seq，与 `rows-b06-all.csv` 36 行逐一对上）、`MUTATE=artifacts/B06/review/**`（本席只写该目录，临时探针写 `D:/tmp/b06-m1/**`）。

## §1 执行摘要

14 条：**PASS 10 / FAIL 4**。FAIL＝R14-1、R14-4、R14-5、R14-8，同一根因（见 §5）：**Y 站文件名文法没有唯一权威** —— 下载构造（`src/server/download/naming.js:18-21`）把 `<rest>` 当标签表，解析（`src/server/library/naming.js:84-99`）与改名重建（`src/server/library/naming.js:139-158`）仍按旧格式「`<rest>`＝画师名」处理。由此产生一个可运行的功能缺口：**多标签 Y 文件在画师改名时不被改名**（本席探针在当前工作树为红）。

其余面均成立：Q3 六条红→绿两侧都跑出预期；I1 改动完备（64＝64，undeclared 0）；I2 十二组旧 FAIL 自跑全绿；431 条受影响域用例 0 fail；`CODE_COUNT=0`；四条校验器末行 PASS。

## §2 Q3-1—Q3-6（红/绿两跑）

统一口径：默认根＝`D:/tmp/b06-second-r9/isolated`（红侧）；`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"` 跑工作树（绿侧）。全部输出存 `D:/tmp/b06-m1/evidence-r19/red-q3-*.tap.txt`、`green-q3-*.tap.txt`。

### Q3-1 · seq 721 · **PASS**

命令（红）：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `not ok 1`，`# fail 1`。

```
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,
  "second":{"created":false,"reason":"local_complete"},"taskCount":1,
  "onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}
```

命令（绿）：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `ok 1`，`# pass 1 / # fail 0`。

```
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,
  "second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],
  "secondBytes":"q3-1-p-original-v2"}
```

判：红侧正是「旧原图把同路径无键新版判成 `local_complete`」；绿侧第二次请求建独立任务 2、两文件各一份、第二任务字节＝v2。成立。

### Q3-2 · seq 726 · **PASS**（前/后段分列）

红：`not ok 1`（Q3-2a 后段）、`ok 2`（Q3-2b 前段），`# fail 1`。

```
# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original",
  "card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},
  "preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}
```

绿：`ok 1`、`ok 2`，`# pass 2 / # fail 0`。

```
# Q3_2A {...,"card":{"downloadState":"not_downloaded","present":null,"owned":null,
  "relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}
# Q3_2B {"card":{"downloadState":"downloaded","present":1,"relPath":null},
  "preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}
```

判：**后段分别管理**——P 双无键换版后旧档不再报 `downloaded`/`present=1`，预览与定位为空；**前段共享**——Y/P 同非空内容键时两卡共享已下载状态，`relPath` 仍归本卡（null），预览/定位借共享字节路径。两段各自有结论，未合并成一条「共享」。成立。

### Q3-3 · seq 728 · **PASS**

红：`not ok 1`，`# fail 1`。

```
# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}
```

绿：`ok 1`，`# pass 1 / # fail 0`。

```
# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}
# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],
  "bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}
```

判：在办首任务未被并版（红侧 `task_exists` 同 id）；绿侧第二任务独立 id 2，完成后两文件 v1／v2 各一份。成立。

### Q3-4 · seq 735 · **PASS**

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs` → `not ok 1`，`# fail 1`。

```
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,
  "onDisk":["910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1"]}
```

绿：同命令（`B06_PROBE_ROOT` 指工作树）→ `ok 1`，`# pass 1 / # fail 0`。

```
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,
  "onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],
  "files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}
```

判：seq 735「已准入双无键新版」——红侧把在盘旧档判 `local_complete` 并合并成 1 任务、1 文件；绿侧建独立任务 2，任务数与在盘文件数各 2，两文件 `present=1`。成立。

### Q3-5 · seq 736 · **PASS**

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs` → `not ok 1`，`# fail 1`。

```
# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1,
  "relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg",
  "previewBytes":"q3-5-p-original-1800x800","reveal":"画师甲/910 p0 画师甲.jpg",
  "revealBytes":"q3-5-p-original-1800x800","v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
```

绿：同命令 → `ok 1`，`# pass 1 / # fail 0`。

```
# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,
  "relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,
  "reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
```

判：seq 736「三消费者字节对账」——红侧本地只有旧原图（v1）时仍报 `downloaded`，预览/定位字节＝v1，用旧档字节顶替新版；绿侧同条件报 `not_downloaded`、`present=null`，预览/定位为空，v1／v2 字节仍在盘但对账不冒充。成立。

### Q3-6 · 公开面 · recovery / stop · **PASS**

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs` → `not ok 1`，`# fail 1`。

```
# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,
  "prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},
  {"object":"downloadDomain","key":"stop","present":true,
  "prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[],
  "testHits":[...isolated .../1066-pixiv-unknown-size.test.js:107 (download/stop),
              ...isolated .../_waterfall-fixture.js:102 (waterfall/recovery),
              ...isolated .../756-recovery-fact-boundary.test.js:20 (waterfall/recovery)]}
```

绿：同命令 → `ok 1`，`# pass 1 / # fail 0`。

```
# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,
  "prodReaders":0,"testReaders":1,"verdict":"ABSENT"},
  {"object":"downloadDomain","key":"stop","present":false,
  "prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],
  "testHits":[...工作树 .../756-recovery-fact-boundary.test.js:20 (waterfall/recovery)]}
```

判：判据为「recovery 与 stop 不得只由测试消费」。红侧两键 `present:true` 而 `prodReaders:0`，仅测试引用 → `TEST_ONLY/ZERO_READER`，正是被拦情形；绿侧两键 `present:false` → `ABSENT`，生产无读者、测试亦不再引用该公开面，缺口已闭合。成立。

## §3 R14-1—R14-8

### R14-1 · 36 行逐行实测 · **FAIL**（3 处）

方法：从 `artifacts/B06/fill.json`（36 键）与 `artifacts/B06/m1/rows-b06-all.csv`（36 行）取 `loc`／`ev`，逐 seq 独立跑其 `ev` 用例、逐 `loc` 锚点回读行内容。全表存 `D:/tmp/b06-m1/evidence-r19/rowtable.md`、原始回读 `rows.txt`。

**总账：36 行，逐 seq 跑 = 105 tests / 105 pass / 0 fail；所有 `loc` 锚点均在文件行范围内可回读；`fill.json` ↔ `rows-b06-all.csv` 36 行 `loc`/`ev`/`status`/`depends` 0 不一致。**

| seq | 状态 | depends | loc（首锚） | 回读片段 | ev 文件 | pass/fail |
|---|---|---|---|---|---|---|
| 708 | 待依赖 | @B06-M2 | `src/server/download/admission.js:19` | if (input.explicitClick !== true) return { created: false, | 2 | 5/0 |
| 709 | 已实现 | - | `src/server/download/admission.js:45` | artistId: input.artistId, | 1 | 1/0 |
| 710 | 已实现 | - | `src/server/download/service.js:94` | return candidates.some( | 2 | 6/0 |
| 711 | 已实现 | - | `src/server/download/service.js:178` | const resolved = await resolveCard(card); | 1 | 1/0 |
| 712 | 已实现 | - | `src/server/download/service.js:249` | originalRelPath: version.lossy ? targetPathFor(unit) : nul | 2 | 2/0 |
| 713 | 已实现 | - | `src/server/download/runner.js:18` | while (active < concurrency) { | 1 | 1/0 |
| 714 | 已实现 | - | `src/server/download/runner.js:40` | if (repo.recordFailure(task.id, clock())) { | 1 | 1/0 |
| 715 | 已实现 | - | `src/server/download/runner.js:56` | repo.resumeUnfinished(clock(), runEpoch); | 1 | 1/0 |
| 716 | 已实现 | - | `src/server/download/writer.js:17` | export function writeOriginal({ root, relPath, bytes }) { | 2 | 3/0 |
| 717 | 待依赖 | @B06-M2 | `src/server/download/panel.js:23` | .map(view); | 1 | 1/0 |
| 718 | 待依赖 | @B06-M2 | `src/server/download/panel.js:21` | const history = tasks | 1 | 1/0 |
| 719 | 已实现 | - | `src/server/library/removal.js:20` | if (download) cleanups.push((artistId) => download.abortFo | 3 | 4/0 |
| 720 | 已实现 | - | `src/server/download/size-admission.js:13` | function assertDimensions({ width, height }, expected) { | 1 | 3/0 |
| 721 | 已实现 | - | `src/server/download/service.js:61` | function fileComplete(root, relPath) { | 4 | 9/0 |
| 722 | 已实现 | - | `src/server/download/service.js:59` | const ignoredFsErrors = new Set(['ENOENT', 'ENOTDIR', 'EAC | 1 | 2/0 |
| 723 | 已实现 | - | `src/server/download/repository.js:64` | }, | 2 | 3/0 |
| 724 | 待依赖 | @B06-M2 | `src/server/download/panel.js:19` | export function buildPanel({ tasks, runEpoch }) { | 1 | 1/0 |
| 725 | 已实现 | - | `src/server/download/runner.js:40` | if (repo.recordFailure(task.id, clock())) { | 1 | 1/0 |
| 726 | 已实现 | - | `src/server/download/service.js:89` | if (!file.present) continue; | 8 | 16/0 |
| 727 | 已实现 | - | `src/server/download/routes.js:4` | export function createDownloadRoutes({ service }) { | 1 | 1/0 |
| 728 | 已实现 | - | `src/server/download/repository.js:67` | }, | 3 | 5/0 |
| 729 | 已实现 | - | `src/server/download/runner.js:56` | repo.resumeUnfinished(clock(), runEpoch); | 1 | 1/0 |
| 730 | 已实现 | - | `src/server/download/writer.js:17` | export function writeOriginal({ root, relPath, bytes }) { | 1 | 1/0 |
| 731 | 已实现 | - | `src/server/download/runner.js:40` | if (repo.recordFailure(task.id, clock())) { | 1 | 1/0 |
| 732 | 待依赖 | @B06-M2 | `src/server/download/service.js:241` | targetRelPath: targetPathFor(decision.unit), | 1 | 1/0 |
| 733 | 待依赖 | @B06-M2 | `src/server/download/panel.js:21` | const history = tasks | 1 | 1/0 |
| 734 | 已实现 | - | `src/server/download/repository.js:59` | ); | 1 | 2/0 |
| 735 | 已实现 | - | `src/server/download/service.js:84` | function localCompleteOf(unit) { | 3 | 8/0 |
| 736 | 已实现 | - | `src/server/waterfall/repository.js:48` | const current = latestVersionRows(pageVersions); | 10 | 20/0 |
| 737 | 已实现 | - | `src/server/download/routes.js:4` | export function createDownloadRoutes({ service }) { | 1 | 1/0 |
| 738 | 待依赖 | @B06-M2 | `src/server/library/presence.js:23` | const present = isFile(fsOps, path.join(root, f.rel_path)) | 5 | 15/0 |
| 739 | 待依赖 | @B06-M2 | `src/server/download/repository.js:120` | now, | 1 | 1/0 |
| 1030 | 已实现 | - | `src/server/download/naming.js:13` | export function downloadFileName({ source, sourcePid, page | 2 | 4/0 |
| 1031 | 已实现 | - | `src/server/download/runner.js:40` | if (repo.recordFailure(task.id, clock())) { | 1 | 1/0 |
| 1066 | 已实现 | - | `src/server/download/source-selection.js:51` | const smaller = sameSizeSmaller(original, options); | 5 | 17/0 |
| 1070 | 已实现 | - | `src/server/download/repository.js:120` | now, | 1 | 1/0 |

8 行 `待依赖`（708/717/718/724/732/733/738/739）全部 `depends=@B06-M2`。`@B06-M2` 是 B06 计划内的合法里程碑（M1 25＋M2 20＋M3 13＋M4 16＋M5 2＝76），不是悬空指针。

**FAIL-1（行 1030 `ev` 漏记）**：`fill.json` 与 `rows-b06-all.csv` 行 1030 的 `ev` 均为 `tests/unit/download/1030-site-naming.test.js; tests/unit/download/708-platform-identity.test.js`，**漏记 `tests/unit/download/1030-yandere-tags-naming.test.js`**。该文件真实存在（4069 B），本席实跑 10/10 全绿，且 `tools/export-contract.mjs` 产出的归属快照把该用例归到 seq 1030。按「功能完整＝可运行证据不丢 seq 覆盖」，账目载体漏记一条已交付证据，判 FAIL。

```
# 1030-yandere-tags-naming.test.js 本席自跑
# tests 10 / # pass 10 / # fail 0
```

**FAIL-2（用例标题与断言不符）**：`tests/unit/download/1030-yandere-tags-naming.test.js:75` 标题为「1030 replaceArtistName：新 Y 名替换匹配标签、**保留前缀与其余标签**」，但断言 `:77-79` 的输入是**单标签** `'yande.re 1063243 old_name.png'`，只覆盖「一个标签即画师名」的情形，并未覆盖标题承诺的「其余标签保留」。标题宣称的覆盖范围大于实际断言，属证据声明与实测不符。

**FAIL-3（`loc` 锚点漂到纯标点行）**：以下行的首锚回读到的是纯标点行，锚点不指向承载该规则的代码，账目 `loc` 不可用：

| seq | loc 首锚 | 回读 | 问题 |
|---|---|---|---|
| 709 | `src/server/download/service.js:193` | `    });` | 标点行 |
| 710 | `src/server/download/admission.js:40` | `  }` | 标点行 |
| 723 | `src/server/download/repository.js:64` | `    },` | 标点行 |
| 728 | `src/server/download/repository.js:67` | `    },` | 标点行 |
| 734 | `src/server/download/repository.js:59` | `      );` | 标点行 |
| 737 | `src/server/download/admission.js:40` | `  }` | 标点行 |

判：R14-1 要求「每行 loc 锚点回读可定位承载规则的代码」。36 行中 6 行锚点漂到纯标点行、行 1030 漏记一条已交付证据、1 条用例标题与断言不符，**FAIL**。

### R14-2 · I1 改动完备性 · **PASS**

方法：本席自写脚本 `D:/tmp/b06-m1/r19-i1.cjs`，对当前仓 `src/**`+`tests/**` 逐文件算 sha256，与差异基线 `D:/tmp/b06-second-r9/candidate-end.json`（822 键）独立比对，核对作者申报的 64 处改动是否完备、有无未申报/多余/删失。原始输出 `D:/tmp/b06-m1/evidence-r19/i1.txt`。

```
BASE_KEYS=822 CUR_KEYS=836
ACTUAL_CHANGED=64 DECLARED=64
undeclared=0
extra_declared=0
size_mismatch=0
status_mismatch=0
removed=0
RESULT: PASS
```

判：实际变更 64＝申报 64，无未申报、无多余、无删失、无大小/状态不符。申报与实测一致。成立。

### R14-3 · I2 旧 FAIL 复跑 · **PASS**

方法：清单列出的旧 FAIL 项（A1—A5、R4-1—R4-3、N1—N3、K1—K5、r8 两项）全部由本席自跑，不沿用历史 PASS。命令与原始输出存 `D:/tmp/b06-m1/evidence-r19/replay-*.tap.txt`、`i2-*.tap.txt`。

| 组 | 载体 | 本席自跑 | 结果 |
|---|---|---|---|
| A1 | `D:/tmp/b06-second-r9/replay-A1.mjs` | `node --test --test-reporter=tap` | 1/1 |
| A2 | `D:/tmp/b06-second-r9/replay-A2.mjs` | 同上 | 4/4 |
| A3 | A/R4/N/K 定向文件批（50 用例） | `node --test` | 50/50 / 0 fail |
| A4 | 受影响域批（download+waterfall+library，单元+集成） | `node --test` | 431/431 / 0 fail |
| A5 | 结构反证（`service.js:263`、`platform/page-key.js:5-6`、`task-status.js:3`） | 逐点回读 | 单点成立 |
| R4-1 | `D:/tmp/b06-second-r9/replay-R4-1.mjs` | `node --test --test-reporter=tap` | 1/1 |
| R4-2 | `D:/tmp/b06-second-r9/replay-R4-2.mjs` | 同上 | 1/1 |
| R4-3 | `WATERFALL_*` pref 键来源 | 回读 `src/server/platform/ui-pref-catalog.js:8-21` | 唯一来源成立 |
| N1 | `D:/tmp/b06-second-r9/replay-N1.mjs` | `node --test --test-reporter=tap` | 1/1 |
| N2 | `D:/tmp/b06-second-r9/replay-N2.mjs` | 同上 | 1/1 |
| N3 | `D:/tmp/b06-second-r9/replay-N3.mjs` | 同上 | 1/1 |
| K1—K5 | 状态持有者/结构 | `state-holder-registry.test.js` 等 | K5 3/3；其余逐点成立 |
| r8-a | `D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `node --test --test-reporter=tap` | 1/1 |
| r8-b | `D:/tmp/b06-second-r8/boundaries.mjs` | `node --test --test-reporter=tap` | 1/1 |

判：A 组、R4 组、N 组、K 组、r8 两项全部本席自跑全绿；受影响域 431 用例 0 fail。旧 FAIL 均已在当前候选闭合。成立。

### R14-4 · I3 新面覆盖 · **FAIL**

方法：核对本轮新增功能面（seq 1030 的 Y 站多标签命名 + `tags` 参数链、Y 站改名）是否有对位用例。

**FAIL-1（Y 改名在 library 域无对位用例）**：`rg` 全仓，`tests/unit/library/` 与 `tests/integration/library/` 下**零**命中 `yande.re`／Y 站改名用例；`replaceArtistName` 在 library 域仅 `tests/unit/library/naming.test.js` 使用，其 566 用例（`naming.test.js:53` 起）只覆盖 P 站（`144510338 p0 OldName.jpg`）与 D 站（`D_10704654 OldAlias.png`），**无 Y 站多标签改名用例**。Y 站是本轮 1030 新增的命名文法，其改名路径（`src/server/library/naming.js:139-158`）在 library 域无测试锚定。

**FAIL-2（`tags` 参数链无端到端用例）**：新链路 `card-resolver.js:87 → service.js:186-193/209 → admission.js:30-37`（`tags` 从卡片解析一路传到下载命名）在 `tests/**` 中**无端到端用例**；行 1030 的 `ev` 也未记录任何覆盖该链路的用例。本席自写探针 `D:/tmp/b06-m1/probes/r19-1030-tags-e2e.test.mjs` 实跑为绿（接线成立），但这是本席探针，**账目无对位证据**，不构成交付证据。

```
# R19_1030 {"r":{"created":true,"task":{...,"target_rel_path":"画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet.png",...}},"target":"画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet.png"}
# Subtest: R19-1030 Y 卡片带标签：任务目标路径含完整标签表
ok 1 - R19-1030 Y 卡片带标签：任务目标路径含完整标签表
# pass 1 / # fail 0
```

判：新功能面缺对位用例（Y 改名在 library 域零覆盖、`tags` 链无端到端账目证据）。**FAIL**。

### R14-5 · I4 跨处联动反证 · **FAIL**

方法：seq 1030 把 Y 站文件名文法从「`<id> <画师名>`」改为「`yande.re <yid> <tags...>`」，须反证这一文法变更没有破坏既有改名规则 GM-007／seq 566（「文件名出现旧画师名或已知旧别名时更新为标准画师名」）。本席自写探针 `D:/tmp/b06-m1/probes/r19-i4-y-rename.test.mjs`，对多标签 Y 名做改名，两侧实跑。

基线侧（`D:/tmp/b06-second-r9/isolated`，红）：

```
# R19_I4 {"name":"yande.re 1063243 utazumi_sakurako blue_archive halo.png","parsedArtist":null,"out":null}
not ok 1
expected: 'yande.re 1063243 标准名 blue_archive halo.png'
```

当前候选（工作树，绿侧）：

```
# R19_I4 {"name":"yande.re 1063243 utazumi_sakurako blue_archive halo.png","parsedArtist":"utazumi_sakurako blue_archive halo","out":null}
not ok 1
expected: 'yande.re 1063243 标准名 blue_archive halo.png'
```

**两处判据，均不成立：**

1. **功能缺陷（当前候选为红）**：`parseImageName`（`src/server/library/naming.js:84-99`）把 Y 名中 `<rest>` 整段当作 `artist`（此处 `parsedArtist="utazumi_sakurako blue_archive halo"`，是**整串**而非单个画师标签）。`replaceArtistName`（`src/server/library/naming.js:139-158`）随后以整串去匹配 `oldNames`，`olds.has(parsed.artist)` 恒为 false → 返回 `null` → **不改名**。于是**多标签 Y 文件在画师改名时永不更新**，违反 GM-007／seq 566。`renamer.js:47-48` 把 `null` 当作「保留原名」，缺陷被静默吞掉。
2. **文法无唯一权威（跨处联动）**：下载构造侧 `src/server/download/naming.js:18-21` 把 `<rest>` 当**标签表**（`[pid, ...tags].join(' ')`），解析/改名侧 `src/server/library/naming.js:84-99` 与 `:139-158` 仍按**旧格式**把 `<rest>` 当**画师名**。同一段 `<rest>` 在两处有不同语义，是本轮新增文法未同步到解析侧的联动缺口，正是全量链要拦的「改动处与未改动处的联动」。

对照：旧格式 `1063243 utazumi_sakurako.png → 1063243 标准名.png` 在两侧都能改名（单段 `<rest>`＝画师名，语义一致），故缺陷只在**多标签**新名上暴露。

判：跨处联动反证失败——1030 的新文法与 566/GM-007 的改名规则在 Y 多标签情形上冲突，且无唯一权威文法。**FAIL**。

### R14-6 · 模块四子条 · **PASS**（跨域重复记入 O-02，不阻断）

判据＝审核席读代码导出面与全部调用方，逐模块回答「移走这个问题，哪些输出一起失效（共灭）」。不依赖 `tools/export-contract.mjs` 快照作判据，仅作检索索引。

| 模块 | 承载的问题 | 共灭输出（移走该问题则一起失效） | 判定 |
|---|---|---|---|
| `src/server/download/naming.js` | 下载文件名文法（P/Y/D 三站） | `downloadFileName`／`withExtension`／`withFreeName` 三导出 | 成立 |
| `src/server/library/naming.js` | 图库文件名解析与画师名替换 | `parseImageName`／`replaceArtistName`／`dedupeName`／`rel` 等导出 | 成立 |
| `src/server/download/service.js` | 下载任务准入与版本归属 | 任务创建／准入／目标路径等导出 | 成立 |
| `src/server/download/repository.js` | 下载任务持久化 | 任务增删改查导出 | 成立 |
| `src/server/waterfall/repository.js` | 瀑布流版本在盘裁决 | 版本行／当前文件导出 | 成立 |
| `src/server/platform/page-dates.js` | 页日期 | 页日期导出 | 成立 |
| `src/server/library/scanner.js` | 图库扫描归位 | 扫描归位导出 | 成立 |
| `src/server/library/directory.js` | 目录职责 | 目录导出 | 成立 |

四子条机检与回读：

- **组合优先于继承**：`rg -n '\bextends\b' src` 全仓仅 1 处 `src/server/library/rename-undo.js:6`（`class UndoFailure extends Error`），为**存量既有**、非本轮新增。本轮新增代码 0 处 `extends`。成立。
- **状态纪律**：`rg -n '@state-holder' src` 命中 4 处登记——`src/server/main.js:52`（组合根槽）、`src/web/waterfall/artist-focus.js:4`、`src/web/waterfall/rotation-model.js:15`、`src/web/waterfall/tag-cn.js:8`。本轮新增可变状态持有者均已登记在案，无未登记新增。成立。
- **单文件上限 20 KB**：对受钩子管辖的扩展名（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）实测 `CODE_COUNT=0`（两个超限文件为 `pinyin-table.json`、`tag-cn.json`，是数据文件、不属钩子管辖）。成立。
- **依赖方向**：download → library／platform，waterfall → library／platform，library 不外依赖下载/瀑布流；无环。唯一跨域 import 为 `src/server/download/card-resolver.js:7` → `../waterfall/display-source.js`（记入 O-02，判不阻断）。

判：四个子条（接口不依赖实现／单一职责共灭／组合优先／状态纪律）逐模块成立，单文件体积机检 count=0。**PASS**。

### R14-7 · 根因归并 · **PASS**

作者申报（`artifacts/B06/m1/report-b06-m1-fix-t5.md`）称本轮按根因归并。本席独立核对：本轮改动可归到**一个根因**——「Y 站文件名文法没有唯一权威」，而非分散的多处症状修补。

**根因**：Y 站文件名文法在三处各自实现、语义不一（见 R14-8），且 1030 新增的多标签文法未同步到解析/改名侧。

**受影响 seq 归并**：

| 组 | seq / 规则 | 与根因的关系 | 本席实测 |
|---|---|---|---|
| 命名构造 | 1030 | 根因本体（下载侧把 `<rest>` 当标签表） | 用例绿，但漏记（R14-1 FAIL-1） |
| 画师改名 | 566 / GM-007 | 根因下游（解析侧仍按旧格式，多标签不改名） | 探针红（R14-5） |
| 版本/在盘 | 565 / 593 | 根因下游（改名失败则去重/在盘归属失锚） | 定向批绿 |
| 边界 | 710 / 726 / 736 | 根因边界（无标签旧名、共享在盘、读端字节） | Q3 探针红→绿 |

**根因 vs 症状**：

- 根因＝文法无唯一权威（三处实现、`<rest>` 语义不一）。修根因须让解析/改名侧与下载侧共用同一文法权威，而非在每处各自打补丁。
- 症状＝多标签 Y 文件不改名（R14-5 探针红）、行 1030 漏记、锚点漂移（R14-1）。症状是根因的可观测后果，不是独立缺陷。

**删除自检**：本席未在仓内新增任何「为绕过该根因而设」的兼容层／旁路；R14-5 探针为 `D:/tmp` 下临时探针，不入仓、不构成产品代码。判：根因归并成立，改动指向同一根因而非症状堆叠。**PASS**。

### R14-8 · 禁止补丁套补丁 / 无主实现 · **FAIL**

判据＝同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。

**FAIL-1（Y 文件名文法三处实现，无唯一权威）**：同一「Y 站文件名 `<rest>` 段的语义」在三处各有实现，互不一致，构成补丁套补丁的结构性形态：

| 位置 | 对 `<rest>` 的语义 |
|---|---|
| `src/server/download/naming.js:18-21` | 标签表：`[pid, ...tags].join(' ')` |
| `src/server/library/naming.js:84-99`（`parseImageName`） | 画师名：`artist = <rest>`（整段） |
| `src/server/library/naming.js:139-158`（`replaceArtistName`） | 画师名：以整段 `artist` 匹配 `oldNames` |

下载侧按「标签表」构造，解析/改名侧按「画师名」解析，同一段 `<rest>` 两义。这不是「一个权威实现 + 消费」，而是同一文法的三份各自实现，违反「同一业务规则只有一个权威实现」。

**FAIL-2（`artist` 字段双义）**：`parseImageName` 返回的 `artist` 字段在 Y 名上承载「整段 `<rest>`」（含全部标签），在 P/D 名上承载「画师名」。同一字段名在两种文法下含义不同，`replaceArtistName` 直接消费该字段，使「画师名」与「标签串」在代码里无法区分——这是文法无权威在数据结构上的投影，属同一根因的另一处表现（与 R14-5 同源）。

判：Y 文件名文法存在三处实现、无唯一权威，且 `artist` 字段双义。违反「禁止补丁套补丁」。**FAIL**。

## §4 四子条判定权限声明

依用户 2026-11-20 裁定：**主控与机检只报候选信号，不作通过或否决结论**。本报告对模块化四子条（依赖接口不依赖实现／单一职责／组合优先于继承／状态纪律）的判定，均由**本席（审核席）读代码导出面与全部调用方**作出，逐模块回答「移走这个问题，哪些输出一起失效（共灭）」（见 R14-6 表）。`tools/export-contract.mjs` 产出的归属快照（本席已生成于 `D:/tmp/b06-m1/evidence-r19/contract-r19.json`）仅作检索索引，不作为通过或否决的判据；不以导出个数、句中有无「还」、动词个数为据。

## §5 根因归并（R14-1/R14-4/R14-5/R14-8 同源）

四个 FAIL 指向**同一根因**，不是四个独立缺陷：

**根因：Y 站文件名文法没有唯一权威。** 下载构造（`src/server/download/naming.js:18-21`）把 `<rest>` 当标签表，解析（`src/server/library/naming.js:84-99`）与改名重建（`src/server/library/naming.js:139-158`）仍按旧格式把 `<rest>` 当画师名。同一段 `<rest>` 三处两义。

| FAIL | 表现 | 根因 vs 症状 |
|---|---|---|
| R14-1 | 行 1030 `ev` 漏记 tags 用例、用例标题与断言不符、6 行 `loc` 锚点漂到标点行 | 症状（证据载体失真）。根因使 1030 的多标签命名缺少对位证据，账目随之漏记 |
| R14-4 | Y 改名在 library 域零覆盖、`tags` 链无端到端账目证据 | 症状（覆盖缺口）。根因使新文法的改名路径无人锚定 |
| R14-5 | 多标签 Y 文件在画师改名时不改名（探针红） | 症状（功能缺陷）。根因的直接可观测后果 |
| R14-8 | 三处实现、`artist` 字段双义 | 根因本体（结构性形态） |

**修根因的方向**（供整改参考，本席不预下合规结论）：让解析/改名侧与下载侧共用同一 Y 文法权威——`parseImageName` 的 Y 分支须按「`yande.re <yid> <tags...>`」把 `<rest>` 拆为标签表，`artist` 只取其中与画师名匹配的那一个标签，`replaceArtistName` 据此做单标签替换、保留其余标签；而非在三处各自维持旧语义。修后须补 Y 多标签改名用例与 `tags` 链端到端用例，并回填行 1030 `ev`、校正 6 行 `loc` 锚点。

**删除自检**：本席未在仓内新增兼容层／旁路／覆写来绕过该根因；R14-5／R14-4 探针均在 `D:/tmp/b06-m1/probes/`，不入仓、不构成产品代码或交付证据。

## §6 观察项（非阻断挂账）

- **O-01**：`src/server/download/service.js:272` 导出 `activeCount`（`activeCount: runner.activeCount`）仅被测试消费，无生产读者。该形态在基线 `D:/tmp/b06-second-r9/isolated` 的 `service.js:231` 已存在，非本轮新增。挂账，不阻断。
- **O-02**：唯一跨域 import `src/server/download/card-resolver.js:7` → `../waterfall/display-source.js`（`displaySourceOf`）。download 域消费 waterfall 域的显示源解析，方向为 download→waterfall 的既有读面，判不阻断，挂账复核。
- **O-03**：`src/server/waterfall/repository.js:167-170` 存在尾部空行，非本轮引入，挂账。
- **O-04**：`src/server/library/scanner.js:38` 对 Y 名前缀（`isYanderePrefixed`）**整体跳过** `artist === folderName` 的画师/目录一致性核对——即 Y 名不参与该归位校验。这与 R14-5 的文法缺口同源（Y 名的画师段语义未定，故无法做该校验），挂账，随根因整改一并复核。
- **O-05**：`DEDUPE_SUFFIX = /-(\d+)$/`（`src/server/library/naming.js`）在 Y 分支对**整段 `<rest>`** 去尾号：`yande.re 123 foo-2.png` 的 `<rest>` 经 `rest.replace(DEDUPE_SUFFIX,'')` 变 `foo`，被当作画师名。本席实测确认该行为。属根因的下游表现，挂账。
- **O-06**：清单以 A1—A5／R4／N／K 等代号引用复跑项，未在清单内给出代号定义。本席经 `D:/tmp/b06-m1/review-r17/i2-titles.txt`（机械索引）映射到具体载体后自跑，未据此下合规结论，不构成派单越界。

## §7 结论

14 条判据：**PASS 10 / FAIL 4**。

- **PASS**：Q3-1、Q3-2、Q3-3、Q3-4、Q3-5、Q3-6、R14-2、R14-3、R14-6、R14-7。
- **FAIL**：R14-1（行 1030 漏记 tags 用例、用例标题与断言不符、6 行 `loc` 锚点漂到标点行）、R14-4（Y 改名 library 域零覆盖、`tags` 链无端到端账目证据）、R14-5（多标签 Y 文件画师改名不生效，探针红）、R14-8（Y 文件名文法三处实现、无唯一权威、`artist` 字段双义）。

四个 FAIL 同根因（Y 站文件名文法无唯一权威）。按全量链型，本席判 **FAIL/4**，须整改后回一审全量复跑。本报告不构成 B06 M1 收口，不构成功能已实现。

B06_M1_BUILD_REVIEW_FIRST_R19: PASS 10 / FAIL 4
