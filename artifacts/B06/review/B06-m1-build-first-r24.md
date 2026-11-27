FIRST_REVIEW_FULL: PASS/14

# B06 M1 施工一审 r24（全量）

## 0 范围与取证口径

- 被审对象：当前工作树 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`；基线 `D:/tmp/b06-second-r9/candidate-end.json`；申报 `artifacts/B06/m1/report-b06-m1-fix-t9.md`。
- 判据：`D:/tmp/b06-m1-checklist.md` 全文，Q3-1—Q3-6 六条 + R14-1—R14-8 八条，共 14 条，全部独立取证。
- 本席临时输出：`D:/tmp/b06-m1/first-r24/`；未修改共用清单，未跑构建/产品全量测试/e2e，未做 git 写操作。

## 1 Q3 六条逐条取证

六条均按清单要求：隔离根 `D:/tmp/b06-second-r9/isolated` 跑红，当前工作树（`B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`）跑绿；红/绿原始 TAP 均落 `D:/tmp/b06-m1/first-r24/`。

| 条 | 判 | 红证据（退出码/TAP） | 绿证据（退出码/TAP） | 本席独立结论 |
|---|---|---|---|---|
| Q3-1 seq 721 | PASS | `node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → exit=1，`not ok 1` | `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'; node --test ...` → exit=0，`ok 1`，`# pass 1 / # fail 0` | 隔离旧实现把同路径旧文件当完成，当前实现第二次请求建独立任务、写独立字节 |
| Q3-2 seq 726 | PASS | 同上 q3-2 → exit=1，`not ok 1` | 同上 q3-2 → exit=0，`ok 1`，前段共享与后段分别管理两子断言均通过 | GM-207 两义务分别取证，非一条「共享」覆盖 |
| Q3-3 seq 728 | PASS | 同上 q3-3 → exit=1，`not ok 1` | 同上 q3-3 → exit=0，`ok 1`，在办新版独立任务、两任务各一份字节 | 队列去重未把新版并进旧任务 |
| Q3-4 seq 735 | PASS | 同上 q3-4 → exit=1，`not ok 1` | 同上 q3-4 → exit=0，`ok 1`，`taskCount=2`、`onDisk=2` | 可数交付结果成立 |
| Q3-5 seq 736 | PASS | 同上 q3-5 → exit=1，`not ok 1` | 同上 q3-5 → exit=0，`ok 1`，卡片/预览/定位三消费者字节对账通过 | 三读面未把 v1 字节当当前版 |
| Q3-6 公开面 | PASS | 同上 q3-6 → exit=1，`not ok 1` | 同上 q3-6 → exit=0，`ok 1`，`recovery`／`stop` 对象级读者计数通过 | 无 TEST_ONLY/ZERO_READER 返回键 |

原始 TAP 摘录（本席实跑；完整文件见同目录）：

```text### q3-1-721-same-path-keyless.red
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":false,"reason":"local_complete"},"firstVersionId":1,"secondVersionId":2,"taskCount":1,"files":["画师甲/910 p0 画师甲.jpg|present=1"],"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}
not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete
# tests 1
# pass 0
# fail 1
### q3-1-721-same-path-keyless.green
# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2,"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}
ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete
# tests 1
# pass 1
# fail 0
### q3-2-726-gm207-version-obligations.red
# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}
# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}
not ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版
ok 2 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态
# tests 2
# pass 1
# fail 1
### q3-2-726-gm207-version-obligations.green
# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}
# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}
ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版
ok 2 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态
# tests 2
# pass 2
# fail 0
### q3-3-728-inflight-keyless.red
# Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}
not ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务
# tests 1
# pass 0
# fail 1
### q3-3-728-inflight-keyless.green
# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}
# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}
ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务
# tests 1
# pass 1
# fail 0
### q3-4-735-local-complete-counts.red
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1"]}
not ok 1 - Q3-4 / 735 / 已准入双无键新版：任务数与在盘文件数各 2
# tests 1
# pass 0
# fail 1
### q3-4-735-local-complete-counts.green
# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}
ok 1 - Q3-4 / 735 / 已准入双无键新版：任务数与在盘文件数各 2
# tests 1
# pass 1
# fail 0
### q3-5-736-read-end-bytes.red
# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":"画师甲/910 p0 画师甲.jpg","revealBytes":"q3-5-p-original-1800x800","v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
not ok 1 - Q3-5 / 736 / 已准入新版而本地只有旧原图：三消费者字节对账
# tests 1
# pass 0
# fail 1
### q3-5-736-read-end-bytes.green
# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}
ok 1 - Q3-5 / 736 / 已准入新版而本地只有旧原图：三消费者字节对账
# tests 1
# pass 1
# fail 0
### q3-6-public-surface-recovery-stop.red
# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[],"testHits":[{"file":"D:\\\\tmp\\\\b06-second-r9\\\\isolated\\\\tests\\\\integration\\\\download\\\\1066-pixiv-unknown-size.test.js","line":107,"object":"downloadDomain","key":"stop"},{"file":"D:\\\\tmp\\\\b06-second-r9\\\\isolated\\\\tests\\\\integration\\\\waterfall\\\\_waterfall-fixture.js","line":102,"object":"waterfallDomain","key":"recovery"},{"file":"D:\\\\tmp\\\\b06-second-r9\\\\isolated\\\\tests\\\\unit\\\\waterfall\\\\756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}
not ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费
# tests 1
# pass 0
# fail 1
### q3-6-public-surface-recovery-stop.green
# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],"testHits":[{"file":"D:\\\\program files\\\\tools\\\\codeg-YDP\\\\tests\\\\unit\\\\waterfall\\\\756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}
ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费
# tests 1
# pass 1
# fail 0```

## 2 R14 八条逐条取证

### R14-1 功能完整（36 行逐行）— PASS

本席实跑：

```text
$ node D:/tmp/b06-m1/r19-rows.cjs
HEADER=seq|id|loc|test|status|depends|note
ROWS=36
ROWS_WITH_PROBLEMS=0
STATUS {"待依赖":8,"已实现":28}
UNIQUE_TEST_FILES=69
# tests 120
# pass 120
# fail 0
```

该脚本逐行回读 `loc` 文件/行号、检查 `ev` 文件存在、核 `待依赖` 的 `@B06-M2` 归属与 `已实现` 无 depends；36 行明细见 `D:/tmp/b06-m1/first-r24/rows-r24.txt`。逐行表（首 loc + pass/fail；每行全部 loc/ev 在明细文件）：

| seq | 状态 | depends | loc（首锚） | 回读片段 | ev 文件 | pass/fail |
|---|---|---|---|---|---|---|
| 708 | 待依赖 | @B06-M2 | `src/server/download/admission.js:19` | `if (input.explicitClick !== true) return { created: false,` | 2 | 5/0 |
| 709 | 已实现 | - | `src/server/download/admission.js:19` | 同上显式点击门禁 | 1 | 1/0 |
| 710 | 已实现 | - | `src/server/download/service.js:87` | `function localCompleteOf(unit) {` | 2 | 6/0 |
| 711 | 已实现 | - | `src/server/download/service.js:191` | `const source = downloadSourceOf(resolved.url);` | 1 | 1/0 |
| 712 | 已实现 | - | `src/server/download/service.js:274` | 批量载荷拒绝 | 2 | 2/0 |
| 713 | 已实现 | - | `src/server/download/runner.js:22` | `const task = repo.nextPending();` | 1 | 1/0 |
| 714 | 已实现 | - | `src/server/download/runner.js:43` | 失败记录与无限重试 | 1 | 1/0 |
| 715 | 已实现 | - | `src/server/download/runner.js:64` | `repo.resumeUnfinished(clock(), runEpoch);` | 1 | 1/0 |
| 716 | 已实现 | - | `src/server/download/writer.js:17` | `export function writeOriginal({ root, relPath, bytes }) {` | 2 | 3/0 |
| 717 | 待依赖 | @B06-M2 | `src/server/download/panel.js:20` | running 角标读取 | 1 | 1/0 |
| 718 | 待依赖 | @B06-M2 | `src/server/download/panel.js:21` | history 读取 | 1 | 1/0 |
| 719 | 已实现 | - | `src/server/library/removal.js:20` | 画师移除接线 | 3 | 4/0 |
| 720 | 已实现 | - | `src/server/download/size-admission.js:32` | `assertOriginalAdmission` | 1 | 3/0 |
| 721 | 已实现 | - | `src/server/download/service.js:87` | `localCompleteOf` | 4 | 9/0 |
| 722 | 已实现 | - | `src/server/download/service.js:87` | 同上完成语义 | 1 | 2/0 |
| 723 | 已实现 | - | `src/server/download/repository.js:82` | `findActive(unit) {` | 2 | 3/0 |
| 724 | 待依赖 | @B06-M2 | `src/server/download/panel.js:29` | `return { expandable: true, running, history, badge };` | 1 | 1/0 |
| 725 | 已实现 | - | `src/server/download/runner.js:43` | 失败留队重试 | 1 | 1/0 |
| 726 | 已实现 | - | `src/server/download/service.js:139` | `function targetPathFor(unit) {` | 8 | 16/0 |
| 727 | 已实现 | - | `src/server/download/routes.js:10` | `service.requestCard` | 1 | 1/0 |
| 728 | 已实现 | - | `src/server/download/repository.js:82` | `findActive(unit) {` | 3 | 5/0 |
| 729 | 已实现 | - | `src/server/download/repository.js:160` | `resumeUnfinished(now, runEpoch) {` | 1 | 1/0 |
| 730 | 已实现 | - | `src/server/download/writer.js:17` | 原始字节写入 | 1 | 1/0 |
| 731 | 已实现 | - | `src/server/download/repository.js:112` | `retry(id, now) {` | 1 | 1/0 |
| 732 | 待依赖 | @B06-M2 | `src/server/download/routes.js:10` | 同步请求入口 | 1 | 1/0 |
| 733 | 待依赖 | @B06-M2 | `src/server/download/panel.js:21` | 面板历史读面 | 1 | 1/0 |
| 734 | 已实现 | - | `src/server/download/repository.js:71` | `ensurePath(id, relPath, now) {` | 1 | 2/0 |
| 735 | 已实现 | - | `src/server/download/service.js:87` | `localCompleteOf` | 3 | 8/0 |
| 736 | 已实现 | - | `src/server/waterfall/repository.js:111` | `downloadState: downloadStateOf(statusFile),` | 11 | 21/0 |
| 737 | 已实现 | - | `src/server/download/routes.js:10` | 请求入口 | 1 | 1/0 |
| 738 | 待依赖 | @B06-M2 | `src/server/library/presence.js:22` | `repo.listAllFiles()` | 5 | 15/0 |
| 739 | 待依赖 | @B06-M2 | `src/server/download/repository.js:160` | `resumeUnfinished` | 1 | 1/0 |
| 1030 | 已实现 | - | `src/server/download/naming.js:15` | `export function downloadFileName({` | 5 | 16/0 |
| 1031 | 已实现 | - | `src/server/download/runner.js:43` | 失败重试 | 1 | 1/0 |
| 1066 | 已实现 | - | `src/server/download/source-selection.js:35` | `export function selectDownloadVersion({` | 7 | 19/0 |
| 1070 | 已实现 | - | `src/server/download/repository.js:160` | `resumeUnfinished` | 1 | 1/0 |

36 行状态/依赖/证据三者自洽，8 行 `待依赖` 均指 `@B06-M2`，无散文代替证据。

逐行证据命令实跑汇总（每行独立 
ode --test --test-reporter=tap <该行 ev 文件列表>，原始输出 D:/tmp/b06-m1/first-r24/rows-r24-per-seq.txt）：

` `	ext
708	GM-022	待依赖	tests=5	pass=5	fail=0	exit=0
709	GM-023	已实现	tests=1	pass=1	fail=0	exit=0
710	GM-024	已实现	tests=6	pass=6	fail=0	exit=0
711	GM-028	已实现	tests=1	pass=1	fail=0	exit=0
712	GM-054	已实现	tests=2	pass=2	fail=0	exit=0
713	GM-055	已实现	tests=1	pass=1	fail=0	exit=0
714	GM-056	已实现	tests=1	pass=1	fail=0	exit=0
715	GM-057	已实现	tests=1	pass=1	fail=0	exit=0
716	GM-066	已实现	tests=3	pass=3	fail=0	exit=0
717	GM-077	待依赖	tests=1	pass=1	fail=0	exit=0
718	GM-078	待依赖	tests=1	pass=1	fail=0	exit=0
719	GM-088	已实现	tests=4	pass=4	fail=0	exit=0
720	GM-089	已实现	tests=3	pass=3	fail=0	exit=0
721	GM-141	已实现	tests=9	pass=9	fail=0	exit=0
722	GM-163	已实现	tests=2	pass=2	fail=0	exit=0
723	GM-201	已实现	tests=3	pass=3	fail=0	exit=0
724	GM-202	待依赖	tests=1	pass=1	fail=0	exit=0
725	GM-206	已实现	tests=1	pass=1	fail=0	exit=0
726	GM-207	已实现	tests=16	pass=16	fail=0	exit=0
727	GM-235	已实现	tests=1	pass=1	fail=0	exit=0
728	GM-279	已实现	tests=5	pass=5	fail=0	exit=0
729	GM-280	已实现	tests=1	pass=1	fail=0	exit=0
730	GM-281	已实现	tests=1	pass=1	fail=0	exit=0
731	GM-282	已实现	tests=1	pass=1	fail=0	exit=0
732	GM-284	待依赖	tests=1	pass=1	fail=0	exit=0
733	GM-285	待依赖	tests=1	pass=1	fail=0	exit=0
734	GM-286	已实现	tests=2	pass=2	fail=0	exit=0
735	GM-287	已实现	tests=8	pass=8	fail=0	exit=0
736	GM-299	已实现	tests=21	pass=21	fail=0	exit=0
737	GM-316	已实现	tests=1	pass=1	fail=0	exit=0
738	GM-317	待依赖	tests=15	pass=15	fail=0	exit=0
739	GM-318	待依赖	tests=1	pass=1	fail=0	exit=0
1030	G02	已实现	tests=16	pass=16	fail=0	exit=0
1031	G03	已实现	tests=1	pass=1	fail=0	exit=0
1066	DL-01	已实现	tests=19	pass=19	fail=0	exit=0
1070	RUN-04	已实现	tests=1	pass=1	fail=0	exit=0
` 


### R14-2 I1 改动完备性 — PASS

```text
$ node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t9.md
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

原始输出 `D:/tmp/b06-m1/first-r24/i1-r24.txt`；申报字节差异集与实测一致，两个账目文件无隔离副本属工具明示例外。

### R14-3 I2 原 FAIL 红→绿复现 — PASS

本席按清单逐项复现：

- A1—A5、R4-1/2/3、N1/2/3、K1—K5 对应的全部已标识断言标题本席在当前工作树按标题映射重跑：`node --test --test-reporter=tap` 19 个文件 → `# tests 46 / # pass 46 / # fail 0 / # skipped 0`，exit=0（`D:/tmp/b06-m1/first-r24/i2-mapped-current.tap.txt`），覆盖 720/A1、1066/A2、726/A3、711/A5、726/R4-1、668/R4-2、696/N1、683/N2N3、710/K1、1041/K2、726/K3、696/K4、K5 注册表。A4 同型由 Q3-4 当前绿覆盖；R4-3 由本席实读 `D:/tmp/b06-m1/review-r17/i2-r4-3.txt` 的 `src\\server\\platform\\ui-pref-catalog.js:16-21` 唯一键列表与 `:37/42/55/59` 唯一 case 映射确认，不冒充独立标签 TAP。
- 696 定位关联：`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'; node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `# DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`；`ok 1`，`# fail 0`，exit=0（`i2-696-duplicate-reveal.tap.txt`）。
- 仓储共灭：`node --test --test-reporter=tap D:/tmp/b06-second-r8/boundaries.mjs` → `select/recovery/angle/navigation` 四组各目标 `EXIT=0`、`RESTORED=true`，`ok 1`，`# fail 0`，exit=0（`i2-boundaries.tap.txt`）。

### R14-4 I3 消费端反证 — PASS

直接 import/调用面实扫（当轮输出落盘 `D:/tmp/b06-m1/first-r24/module-structure-current.txt`；上一轮遗留的 `module-structure.js` 因引用已删 `occupancy.js` 不能作为本轮证据）：

```text
$ rg -n "from '.../<module>.js'|require('.../<module>.js')" src tests
$ rg -n '^export ' <changed production module>
```

输出落 `D:/tmp/b06-m1/first-r24/module-structure-current.txt`。关键消费边：`download/service.js` 由 `download/domain.js`、两集成夹具和两单测夹具直接消费；`download/runner.js` 由 `service.js` 注入并调用；`library/naming.js` 出口由 `download/naming.js`、`scanner.js`、`renamer.js`、`waterfall/repository.js` 逐名消费；`page-dates.js` 由 `waterfall/domain.js` 装配；`platform/works/versions.js` 由 `download/domain.js`、`waterfall/page-identity.js`、`waterfall/repository.js` 消费。36 行 120/120 与 Q3 六绿证明直接读者断言不破。跨层对账：算点 `versions.js`、落库 `download/repository.js`、面板/读面 `panel.js` 与 `waterfall/repository.js` 在 736/710/738/1030 用例中同向。

### R14-5 I4 联动反证 — PASS

Q3-1/Q3-3 同事实分别核新任务创建与两文件字节；Q3-2 分列等键跨站共享与无键版本分别管理；Q3-4 给出任务数/文件数；Q3-5 同时核卡片态、预览路径字节、定位路径字节。36 行定向用例覆盖未改动路径的内容键算法、展示行选择、下载态、本地定位（预览/重下）。未发现改动处与未改动处两套判定。

### R14-6 模块化四子条逐模块 — PASS

- 依赖接口不依赖实现：上述 import/export 实扫显示消费方按具名导出与注入装配；未发现深引用内部路径或读写内部字段。
- 单一职责：逐模块回答「移走该问题哪些输出一起失效」——`download/service.js` 移走「单卡下载准入与目标路径」则 `requestCard/localCompleteOf/targetPathFor` 一起失效，恰为一个问题；`download/repository.js` 移走「任务行状态机」则 `findActive/ensurePath/retry/resumeUnfinished` 一起失效；`library/naming.js` 移走「盘上文件名解析与生成」则 P/Y/D 命名、重命名、扫描识别一起失效；`waterfall/repository.js` 移走「卡片当前版读面」则卡片/预览/定位一起失效（共灭）；`page-dates.js` 移走「页面日期归集」只影响展示日期；各模块输出归属单一，未发现「还…还…顺手…」屎山信号。
- 组合优先于继承：`rg -n '\bextends\b' src tests` 仅存量 `src/server/library/rename-undo.js:6`（`UndoFailure extends Error`）与 `tests/unit/web/exit-flow.test.js:51`（测试桩），新增代码无 `extends`（`D:/tmp/b06-m1/first-r24/extends.txt`）。
- 状态纪律：`rg` 实扫 `@state-holder` 登记（`main.js:52`、`artist-focus.js:4`、`rotation-model.js:15`、`tag-cn.js:8`）与 K5 登记/读写方用例通过；本轮改动的生产模块未新增模块级可变状态；`verify-readers` 的 PASS 输出见申报但本席不以它替代对象级逐键 Q3-6。

### R14-7 根因归并（每轮固定项） — PASS

本轮 14 条无 FAIL，故无 FAIL 根因可归并。删除自检：上一轮唯一阻断 `src/server/download/occupancy.js` 已删除；本席 `rg -n 'freeNameOf|occupancy' src tests` → 0 命中，`service.js#targetPathFor` 仍由 `runner.js` 消费（Q3 与 36 行全绿）。拿掉新增的零读者回归断言，功能探针仍全绿，说明删除的是症状重复表示而非承载功能的新机件。

### R14-8 禁止补丁套补丁／禁止无主判定 — PASS

`occupancy.js` 零读者公开面已删除，目标路径占用事实只保留 `service.js#takenNamesOf`/`targetPathFor` 一份权威；未发现覆写、兼容层、不可达分支或为以后可能的回退。

## 3 派单越界检查

逐项核对派单：未发现施工步骤、预下合规结论、把引用当要求或错误范围块。派单越界检查：无。

## 4 结论

共用清单 14 条逐条独立取证全部通过；本轮上一阻断 B06-01 已净删除且未引入新阻断。按派单规则判一审全量 PASS/14。

B06_M1_BUILD_REVIEW_FIRST_R24: PASS 14 / FAIL 0



