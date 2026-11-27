# B06 M1 工作流整改 Q 报告（按漏检诊断修判据面）

- 依据：`artifacts/B06/review/B06-m1-miss-diagnosis-r1.md`（Q1 归属／Q2 漏检原因／Q3 交付物落点；末行 `MISSED 6 / INTRODUCED 0 / UNDECIDABLE 0`）。
- 范围：只修工作流交付物（共用清单、派单模板、探针、判定记录步骤）。`src/**`、`tests/**` 未改。
- 结论：**DONE 6 / PARTIAL 0**（Q3 六行各一条可判条目、各一条探针、红绿两侧实跑）。

## §0 取证锚点与红／绿口径

- 诊断取证时点为二审 r9 的候选锚点 `D:/tmp/b06-second-r9/isolated`。该候选是六条 FAIL 的未修态。
- 探针默认根＝该 r9 候选，故默认命令必须为红——这对应任务「跑起来必须能造出 r9 对应 FAIL 的反例」。
- 同一探针加 `B06_PROBE_ROOT=D:/program files/tools/codeg-YDP` 跑当前工作树。工作树含 2026-11-24 23:52 的 P 整改（`service.js` 无键版本归属等），六条应全绿；只红不绿＝探针写死，只绿不红＝没有造出反例，两种都不算补齐。
- 本报告所有红／绿输出均来自本机实跑，原始 TAP 存于 `D:/tmp/b06-m1/probes/out-r9-q3-*.tap.txt`（红）与 `out-green-*.tap.txt`（绿）。

## §1 逐条落点（诊断行 → 清单条目 → 探针路径:行 → 实跑输出摘录）

| 诊断行 | 清单条目 | 探针路径:行 | 实跑输出摘录（红＝默认 r9；绿＝工作树） |
|---|---|---|---|
| Q3 行 1 · 721 | `Q3-1` | `D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs:68` | 红：`Q3_1 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}`；`# pass 0 / # fail 1`。绿：`second:{"created":true,"id":2}`、`taskCount:2`、`secondBytes:"q3-1-p-original-v2"`；`# pass 1 / # fail 0`。 |
| Q3 行 2 · 726 | `Q3-2` | `D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs:63` | 红：`Q3_2A {"card":{"downloadState":"downloaded","present":1,"owned":1},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}`；前段 `Q3_2B` 绿；`# pass 1 / # fail 1`。绿：`Q3_2A {"card":{"downloadState":"not_downloaded","present":null},"preview":null,"reveal":null}`、`Q3_2B {"downloadState":"downloaded","relPath":null,"preview":"画师甲/302 画师甲.jpg"}`；`# pass 2 / # fail 0`。 |
| Q3 行 3 · 728 | `Q3-3` | `D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs:62` | 红：`Q3_3 {"first":1,"second":{"created":false,"reason":"task_exists","id":1}}`；`# pass 0 / # fail 1`。绿：`Q3_3 {"first":1,"second":{"created":true,"id":2}}`、`Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]}`；`# pass 1 / # fail 0`。 |
| Q3 行 4 · 735 | `Q3-4` | `D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs:75` | 红：`Q3_4_ADMIT {"result":"versioned","versionIds":[2]}`；`Q3_4 {"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"]}`；`# pass 0 / # fail 1`。绿：`second:{"created":true,"id":2}`、`taskCount:2`、`onDisk` 两项；`# pass 1 / # fail 0`。 |
| Q3 行 5 · 736 | `Q3-5` | `D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs:92` | 红：`Q3_5 {"card":{"downloadState":"downloaded","present":1,"owned":1},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":"画师甲/910 p0 画师甲.jpg","revealBytes":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`；`# pass 0 / # fail 1`。绿：`card":{"downloadState":"not_downloaded"}`、`preview:null`、`reveal:null`；`# pass 1 / # fail 0`。 |
| Q3 行 6 · 公开面 | `Q3-6` | `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:70` | 红：`Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}],"prodHits":[]}`；`# pass 0 / # fail 1`。绿：两键 `present:false`、`verdict:"ABSENT"`；`# pass 1 / # fail 0`。 |

逐条命令与断言位置：

- `Q3-1`：断言 `second.created===true`、独立任务、`taskCount===2`、`onDisk.length===2`、第二任务字节＝v2（`:68`—`:72`）。
- `Q3-2`：后段断言卡片非 downloaded／present≠1、预览与定位为空（`:63`—`:66`）；前段断言等键共享仍 downloaded、`relPath===null`、预览／定位＝共享路径（`:102`—`:105`）。
- `Q3-3`：断言 `second.created===true`、任务 id 不同（`:62`—`:63`）；两任务完成后断言任务数／文件数各 2、字节为 v1／v2（`:85`—`:87`）。
- `Q3-4`：断言第二次准入 `result==='versioned'`（`:58`）；`second.created===true`、`taskCount===2`、`onDisk.length===2`（`:75`—`:77`）。
- `Q3-5`：断言卡片非 downloaded、预览／定位为空（`:92`—`:94`）；红输出同时打印预览／定位实际字节，证明其指向 v1。
- `Q3-6`：断言两个返回键 `present===false`（`:70`）；红输出逐键给 `prodReaders`／`testReaders`／`verdict`，不按 `verify-readers` 同名属性汇总。

## §2 覆盖对照（Q3 每行有落点、无遗漏、无多余）

| Q3 行 | 缺口原文要点（诊断 Q3） | 清单落点 | 探针 | 判据形态 |
|---|---|---|---|---|
| 1 · 721 | 派单判据面／探针；缺反例断言与逐 seq 判定交接 | `Q3-1` | `q3-1-...test.mjs` | 第二次请求非 `local_complete`；任务数、文件数、字节三重断言 |
| 2 · 726 | 共用清单承载 GM-207 义务拆分；后段未连到 P 双无键旧档 | `Q3-2` | `q3-2-...test.mjs` | 前段共享与后段分别管理各一组断言 |
| 3 · 728 | 在办探针／证据归并步骤；双无键队列回执缺判定记录 | `Q3-3` | `q3-3-...test.mjs` | 在办时新版独立任务＋完成后两文件字节 |
| 4 · 735 | 本地完成探针／功能报告；缺任务数与在盘文件数断言 | `Q3-4` | `q3-4-...test.mjs` | 准入新版后 `taskCount===2` 且 `onDisk.length===2` |
| 5 · 736 | I3/I4 联动步骤／读端探针；版本事实到文件字节的对账 | `Q3-5` | `q3-5-...test.mjs` | 卡片、预览、定位三消费者对同一当前版字节 |
| 6 · 公开面 | 派单结构段／模块消费复核／机检覆盖边界 | `Q3-6` | `q3-6-...test.mjs` | 逐键对象级生产读者；TEST_ONLY／ZERO_READER 即红 |

无遗漏、无多余的机检计数：

```text
checklist Q3 items: 6
probe files: 6
Q3 diagnosis rows: 6
r14 retained items: 8
```

- 清单 §2 恰六条 `Q3-1`—`Q3-6`，与诊断 Q3 六行一一对应；没有 Q3 未要求的第七格。
- 清单 §3 的八条是原 r14 派单 §2 原文照抄，按任务要求「照抄保留，不删」；它们是既有判据，不是 Q3 新增格，也不改变「§2 恰六条」的结论。
- 清单中 Q3 条目只出现一次（§2）；派单模板只引用清单路径与节号，未复制条目正文。

## §3 探针红／绿实跑

| 条目 | 红（默认根＝r9 候选） | 绿（`B06_PROBE_ROOT`＝工作树） |
|---|---|---|
| Q3-1 | `# pass 0 / # fail 1` | `# pass 1 / # fail 0` |
| Q3-2 | `# pass 1 / # fail 1`（后段红、前段绿） | `# pass 2 / # fail 0` |
| Q3-3 | `# pass 0 / # fail 1` | `# pass 1 / # fail 0` |
| Q3-4 | `# pass 0 / # fail 1` | `# pass 1 / # fail 0` |
| Q3-5 | `# pass 0 / # fail 1` | `# pass 1 / # fail 0` |
| Q3-6 | `# pass 0 / # fail 1` | `# pass 1 / # fail 0` |

命令：

```text
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs
```

绿侧在每条命令前加 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP";`。原始输出文件：`D:/tmp/b06-m1/probes/out-r9-q3-{1..6}.tap.txt`、`D:/tmp/b06-m1/probes/out-green-q3-{1..6}-*.tap.txt`。

六条一次聚合（同一探针集合、两个根）：

```text
RED   : # tests 7 / # pass 1 / # fail 6   (out-r9-all.tap.txt)
GREEN : # tests 7 / # pass 7 / # fail 0   (out-green-all.tap.txt)
```

## §4 共用清单与派单模板

- 共用清单：`D:/tmp/b06-m1-checklist.md`。§2 为 Q3 六条，§3 为 r14 §2 八条原文照抄，§4 只给探针目录（命令在各条目内），§5 为覆盖声明。
- 单一正文模板：`D:/tmp/b06-m1/dispatch-body.template.md`；渲染脚本：`D:/tmp/b06-m1/render-dispatch.mjs`。
- 派生单：`D:/tmp/b06-m1/dispatch-first.md`、`D:/tmp/b06-m1/dispatch-second.md`。
- 对称性实跑：

```text
PASS PAIR first=D:/tmp/b06-m1/dispatch-first.md second=D:/tmp/b06-m1/dispatch-second.md
only-diff-sections=## 0 席位 | ## 4.1 免验前置 | ## 5 上轮 FAIL 清单
```

- 五项原文机检：

```text
OK D:/tmp/b06-m1/dispatch-first.md (11 lines)
OK D:/tmp/b06-m1/dispatch-second.md (11 lines)
PASS D:/tmp/b06-m1/dispatch-first.md five-lines=11 / scope BATCH=B06 / method-words=0
PASS D:/tmp/b06-m1/dispatch-second.md five-lines=11 / scope BATCH=B06 / method-words=0
```

两单差异只落在 `## 0 席位`（席别与模型、轮次、唯一交付物路径、首末行）、`## 4.1 免验前置`、`## 5 上轮 FAIL 清单`；其余节逐字相同。判据节只写「唯一判据载体：`D:/tmp/b06-m1-checklist.md`」，不复制条目正文。

## §5 说明

- 不新建第二份清单，不保留旧模板副本。清单、模板、探针均在 `D:/tmp/b06-m1/**`；报告在 `artifacts/B06/m1/**`；`src/**`、`tests/**` 未写。
- 当前工作树的六条绿只说明 P 整改已覆盖这些反例；r9 候选的六条红才是本次要补的判据面证据。两侧都留在同一探针里，后续换候选时同一命令即可判定。

B06_M1_FIX_Q: DONE 6 / PARTIAL 0
