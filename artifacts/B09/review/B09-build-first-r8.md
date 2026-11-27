# B09 施工一审增量 r8

审核对象＝工作树当前 B09 面（522/523/524/525/526）；判据＝项目最高要求五项；本轮只判 r7 §1 判出的 N3 及其回归、新缺陷、结构四条与 gate。探针在 `D:\tmp\b09-r8`（工作树外，供复核复跑）。

## §1 结论

```
B09_BUILD_REVIEW: PASS 2 / FAIL 1
```

| 判定项 | 结果 | 依据 |
|---|---|---|
| N3 · 只剩 `no_match`／`conflict` 的批次可恢复、推进不发查询 | **PASS** | §2.1 `probe-n3.mjs` |
| r6a 事实表对 G547 第 1／2／3 段逐字准确 | **PASS** | §3 |
| 「要恢复」与「要再查」是否真分离、各自唯一权威 | **FAIL（N5）** | §2.2(b) `probe-drift.mjs`／`probe-n4.mjs` |
| 回退：N1 晚到不写回／N2 只剩 `no_match` 不可推进／F04 closed 可继续 | 未回退（回归项，不计入 PASS n） | §4 `probe-regress.mjs` |

即 `PASS 2 / FAIL 1`：N3 的症状已修好，但「再查」仍有两个权威（`needsQuery` 与 `planQuery`）且结论不同，`canContinue` 仍与实际推进不一致。

候选冻结核对（主控给出的四文件）：

```
978  D176E41F671394B4BEC69792C21F97C71AA16F928C7DA52C5965E750C23E62ED  src/server/misc-search/restore-plan.js
1899 EF6933FCE8DC5311FA33F3437DCD944887B0C2309EDD7602A3B3063B73012010  src/server/misc-search/advance-plan.js
9906 88F4C059E2A6E6220181F25DCA6D6C3CDA26A2DC4B5317DC53FD9167417FEAA0  src/server/misc-search/repository.js
528  E6AC855EDB4F311B83EDFA95BA8356881EE74AFAF12C1FFC1F593A61C8A03AAB  src/web/misc-search/page-restore.js
```

四行字节与 SHA-256 与派单表逐字相同，**无 I4 漂移**。

## §2 N3 逐项

### 2.1 N3 是否闭合：恢复侧闭合

自跑 `D:\tmp\b09-r8\probe-n3.mjs`（真实 SQLite 文件＋`new DatabaseSync` 新库对象＋`createMiscSearchDomain` 新域对象；`a.png`＝无命中、`b.png`＝同站两作者冲突）：

```
s1 counts before close {"pending":0,"verified":0,"no_match":1,"conflict":1,"failed":0}
s1 close {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
s1 reopen list [{"id":1,"status":"closed","counts":{"pending":0,"verified":0,"no_match":1,"conflict":1,"failed":0},"canContinue":false,"canRestore":true}]
s1 resumableBatchOf 1
s1 read canContinue/canRestore {"c":false,"r":true}
s1 advance processed 0
s1 queries issued []
s1 after counts {"pending":0,"verified":0,"no_match":1,"conflict":1,"failed":0}
s1 after zones {"unknown":["a.png"],"conflict":["b.png"]}
s2 before close {"pending":1,"verified":0,"no_match":1,"conflict":1,"failed":0}
s2 pick {"id":2,"canContinue":true,"canRestore":true}
s2 advance {"processed":1,"counts":{"pending":0,"verified":0,"no_match":2,"conflict":1,"failed":0}}
s2 queries ["c.png"]
```

- **红态**：r7 已实测的 `session2 restorePick null`（`remaining:2` 却恢复不到）在现行字节下不再复现——`canRestore:true`、`resumableBatchOf` 取到 batch 1。
- **绿态**：只剩 `no_match`／`conflict` 的批次进入恢复列表、页面能读到 4 条待人工判断项（`unknown:[a.png]`、`conflict:[b.png]`），且推进 `processed:0`、**零查询**（`queries issued []`）。
- **混合态**：恢复后仍有 `pending` 时只推进 pending（`processed:1`、`queries ["c.png"]`），既有 `no_match`／`conflict` 不被重查，计数原样保留。
- 用例对照（自跑全绿）：`✔ 526 恢复：只剩 no_match／conflict 的批次重开后进入可恢复列表，推进不再发查询`、`✔ 526 恢复：恢复后的批次能继续推进 pending，且不重查既有的 no_match／conflict`。

**结论：r7 N3 的症状（保留下来却恢复不到）已闭合。**

### 2.2 「要恢复」与「要再查」是否真的分离：判定拆分成立，但再查侧仍有两份且不一致

**（a）两个问题本身确实是两个**——这一层判成立：

| 状态 | G547 义务 | `needsRestore`（restore-plan.js:10-18） | `needsQuery`（advance-plan.js:14-17） |
|---|---|---|---|
| `pending` | 未完成搜图进度，要恢复也要再查 | `true` | `true` |
| `no_match` | 无匹配**待人工判断**，要恢复、不必再查 | `true` | `false` |
| `conflict` | 来源候选冲突，要恢复、不必再查 | `true` | `false` |
| `failed(rate_limited/not_connected/timeout)` | 限流/网络失败**待重试** | `true` | `true` |
| `failed(file_missing)` | 原文未覆盖 | `false` | `false` |
| `verified` | 第 2 段排除跨会话保留 | `false` | `false` |

两个纯函数互不 import、互不调用（`restore-plan.js` 零 import；`advance-plan.js` 零 import），`repository.progressOf` 只做接线（`repository.js:106-114`）同时输出两个派生值。r7 判的「同一事实两处判定」在**恢复/再查**这个维度上确已分开，且各自只有一处权威——这部分判**成立**。

**（b）但「再查」侧仍有两份判定且结论不同**——这使 `canContinue` 依旧不反映真实推进：

`needsQuery` 只看 `status/failureReason`，`planQuery` 还看指纹漂移（`advance-plan.js:28` `currentSha256 !== image.sha256 → query(reset:true)`）。自跑 `D:\tmp\b09-r8\probe-drift.mjs`（`a.png` 先判 `no_match`，关闭批次，用户把图换成 `v2` 再重开）：

```
v1 counts {"pending":0,"verified":0,"no_match":1,"conflict":0,"failed":0}
close {"batchId":1,"removed":0,"remaining":1,"batchKept":true}
reopen list [{"id":1,"status":"closed","counts":{"pending":0,"verified":0,"no_match":1,"conflict":0,"failed":0},"canContinue":false,"canRestore":true}]
page restore pick 1
advanceButtonDisabled {"busy":false,"dataNull":false,"canContinue":false,"disabled":true}
read shows (stale) {"unknown":[["a.png","no_match"]],"groups":[]}
advance processed 1
after advance {"counts":{"pending":0,"verified":1,"no_match":0,"conflict":0,"failed":0},"groups":[["Z9",["https://yande.re/post/show/9"]]],"canContinue":false,"canRestore":false}
```

`probe-n4.mjs` 同现象（内容变更后 `canContinue:false`，`advance processed:1`，`queries ["a.png"]`；`failed(file_missing)` 文件回来后亦为 `canContinue:false` + `processed:1`）。

后果是双向的，都在可达状态：
1. **页面说没活、服务端有活**：`canContinue=false` 使「继续反查」禁用（`MiscSearchPage.vue:21`），用户无法从 UI 让这张已换过内容的图重判；直接调 `advance` 却能得 `verified:1`。
2. **恢复目标又被排除**：重判完成后 `canRestore` 变 `false`（该行已 `verified` 且无其它未决），页面下次打开既不显示也不再恢复——用户看到的仍是旧 `no_match` 结论之前的状态。

按 I3（消费端反证）：`repository.js:102-105` 注释断言「`canContinue`＝G547 第 3 段『是否还有查询活』」且「两个问题各自只有一个来源」，但 `planQuery` 的指纹分支不在 `needsQuery` 里，同一问题（要不要再问）仍是两份实现、结论可不同——这正是最高要求 3／5 的形态，只是从「恢复 vs 再查」挪到了「状态 vs 状态＋指纹」。

**判定：N3 的恢复侧闭合（症状消失），但 §2.2 重点问判「未真正分离干净」——`needsQuery`／`planQuery` 仍是两处判同一问题。计 FAIL 1（记为 N5），可运行反例＝`node D:/tmp/b09-r8/probe-drift.mjs` 的 `advanceButtonDisabled.disabled:true` 与 `advance processed 1` 同屏。**

## §3 r6a 事实表逐状态核对：引文准确，口径表成立

逐字比对 `artifacts/B09/rules-522-526.txt` 的 G-CAND-547 原文（自跑 `rg`/逐行读）：

| r6a 主张 | 引文核对 | 判定 |
|---|---|---|
| `no_match` 属保留范围、不要再查 | 第 1 段「…**无匹配待人工判断**…」逐字在原文；第 3 段「**无结果**、多个候选…分别保留真实待处理原因」逐字在原文 | **成立** |
| `conflict` 属保留范围、不要再查 | 第 1 段「…**来源候选冲突**…」；第 3 段「**多个候选**…分别保留真实待处理原因」 | **成立** |
| `pending` 要恢复也要再查 | 第 1 段「**已启动但尚未完成的搜图进度**」；第 3 段「尚未搜完…**下次打开只恢复未决待办和未完任务**；继续查询时遵守 G543 顺序」 | **成立** |
| 可重试 `failed` 要恢复也要再查 | 第 1 段「**被限流/网络失败待重试**」；第 3 段「搜索服务限流、连接超时…**中断检查点**」 | **成立** |
| `verified` 不恢复 | 第 2 段「已通过可靠来源核实且当前搜图任务处理完成…**关闭批次/会话后不额外保留其完整逐图结果**」 | **成立** |
| `failed(file_missing)`「原文未覆盖」 | 第 1 段列举「原创或画师身份尚未核实、来源候选冲突、无匹配待人工判断、被限流/网络失败待重试、以及已启动但尚未完成的搜图进度」——「文件不存在」确不在列举内；第 2 段只说「不得为清除搜图历史而删除原始图片」，不判该行去留 | **成立**（保守口径：不推断新增保留义务） |

一处措辞瑕疵（不改变结论）：r6a §2.2 写 `failed(file_missing)` 在再查侧「算 query」，但同段的 `planQuery` 描述与实测（`probe-n3.mjs` 的 `planQueryMissingFile` 全为 `missing`）表明：文件仍不在时 `planQuery` 返回 `missing`、`advance` 只重记一次不写查询；文件回读后才 `query`。表格把「文件恢复后可补问」简写成「算 query」，属表述不精确，登记为观察 O1。

结论：**r6a 事实表对 G547 第 1／2／3 段的引用逐字准确；`no_match`／`conflict` 判「要恢复、不要再查」与 `failed(file_missing)` 判「原文未覆盖」均成立于原文。**

## §4 回退检查：N1／N2／F04 均未回退

自跑 `node D:\tmp\b09-r8\probe-regress.mjs`（真实 SQLite 文件＋两个 `DatabaseSync` 连接＋两个域对象；目录内 `a.png` 的 yande 查询被 Promise 阻塞）：

```
N1 close {"batchId":1,"removed":0,"remaining":3,"batchKept":true}
N1 continue processed 1
N1 late in-flight {"err":"400 batch_closed"}
N1 final {"status":"open","counts":{"pending":2,"verified":1,"no_match":0,"conflict":0,"failed":0},"groups":[["Live",["https://live.example/1"]]]}
N2 only-no-match {"canContinue":false,"canRestore":true,"processed":0,"firstAdvanceQueries":1,"secondAdvanceQueries":0}
F04 close {"batchId":3,"removed":0,"remaining":2,"batchKept":true}
F04 reopen-close {"picked":3,"status":"closed","canRestore":true,"advanceDisabled":false,"processed":1}
```

- **N1（F05 关闭后晚到不写回）**：A 域在途查询停在 `a.png`（按 `ordinal` 排第一，故关闭时 `verified:0`、`remaining:3`）；B 域 `close` 后 `advance` 把批次拉回 open 并写入 `Live`（`processed:1`）；释放 A 后晚到写回仍被 `400 batch_closed` 拒绝，最终分组只有 `Live`。世代比对（`repository.js:137-141`）与会话捕获（`advance.js:26-27`）均未改。
- **N2（只剩 no_match 不可推进）**：`canContinue:false`、`canRestore:true`；首次推进（正常处理）发出 1 次查询后落 `no_match`，再点继续 `processed:0`、新增查询 0 次——不再空转。
- **F04（closed 批次可继续）**：`resumableBatchOf` 取到该批次（`picked:3`）、`advanceDisabled:false`、`processed:1`。

对应既有用例（定向 115 条内）全绿：`✔ 526 集成：关闭后在途晚到结果不得写回，且点继续仍能推进未决项（真实 SQLite 跨对象）`、`✔ 526 收尾：重开后只剩 no_match 的批次不可继续…`、`✔ 526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400`。

## §5 新缺陷（I1／I3）

### N5 · 阻断 · `canContinue` 与 `advance` 在内容漂移/文件恢复时不一致（同 §2.2(b)）

已在 §2.2 给出可运行反例（`probe-drift.mjs`、`probe-n4.mjs`）。归纳：

- **I1（改动完备性）**：本轮把「恢复」从 `canContinue` 拆出（`canRestore`），但 `canContinue` 的语义仍宣称是「是否还有查询活」（`repository.js:102-105` 注释），而真实「还有没有查询活」由 `planQuery` 决定（含指纹漂移分支 `advance-plan.js:28`）。拆分只做了一半：恢复侧收敛了，再查侧没有。
- **I3（消费端反证）**：`MiscSearchPage.vue:21` 用 `!data.canContinue` 禁用「继续反查」，`probe-drift.mjs` 实测该按钮 `disabled:true` 时服务端 `advance` 仍 `processed:1`；且该次重判后 `canRestore` 转 `false`，页面下次打开不再显示该批次。同一断言的另一面：`read` 显示 `unknown:[a.png]`（旧结论），实际内容已变——`G547 第 3 段「不得…仅凭旧文件路径复用过期结果」`在 UI 上未被拦住。

### I1 附带：`hasAwaitingWork` 与 `decisionRows` 的新公开面

`repository.js:124-126` `hasAwaitingWork` 仍挂在仓库返回对象上，唯一生产调用方是 `createBatch:57`（仓内），测试另有直连；`decisionRows:116-122` 仅服务 `progressOf`/`hasAwaitingWork`。二者均无仓外生产调用方，与 r5 O2／r7 O7 同类，非新增阻断，登记观察 O2。

### 关于 `CODE_MAX=19992`

`19992` 是 `tests/e2e/waterfall/waterfall.spec.js`（mtime 2026-11-17，本轮未改），不是 B09 面文件；B09 面最大为 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B（mtime 19:23，本轮未改）。两者本轮均**零改动**，因此「后续任何加行都会破线」对本轮不构成新风险，但仍是 O3（下一次碰这两个文件必须先拆）。
## §6 gate（r8b 补跑，2026-11-22 21:2x）

### 6.1 B09 定向用例

命令：`$files = Get-ChildItem tests -Recurse -File -Filter "*.test.js" | Where-Object { $_.Name -match '^52[2-6]-' } | Sort-Object; node --test --test-timeout=60000 @files`

```
FILE_COUNT=24
ℹ tests 115
ℹ suites 0
ℹ pass 115
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1619.5494
EXIT=0
```

24 个文件＝r7 的 22 个＋本轮新增 `tests/unit/misc-search/526-restore-plan.test.js`、`tests/integration/misc-search/526-restore-undecided.test.js`（r7 记 108 条 → 本轮 115 条，+7＝新增 4＋2 条与既有文件扩 1 条）。

### 6.2 全量 `node --test`

命令：`node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（未挂起，33.5 s 完成；未跑 `npm test`／e2e／`npm run build`）

```
ℹ tests 1326
ℹ suites 0
ℹ pass 1325
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 33469.1346
EXIT=0
```

无 `similarity`／`waterfall` 面失败，无需按 B05 归属登记。

**件数口径（r7 记 1319／r6 记 1303／r4 记 1363 与施工报告 1287 的差异）**：本轮命令与 `package.json` 的 `test` 脚本 glob 完全相同（`tests/unit/**/*.test.js` ＋ `tests/integration/**/*.test.js`），得 **1326**；差异只来自新增用例（B09 +7、其余面并行会话新增），不是 glob 差异或丢测试。裸 `node --test`（不带 glob）会额外发现 `artifacts/B03/snapshots/m01-closed/tests` 下 12 个用例文件，本轮实得 **1417 / pass 1416 / fail 0 / skipped 1**，与 `1326` 的差 91 即该快照目录；`npm test` 与本节命令同 glob，**1287（整改报告 r3 时点，当时 B09 定向 87 条）→ 1326（本轮，B09 定向 115 条）** 的 39 条增量＝B09 侧 +28（526 恢复／收尾／继续与 ui-baseline 用例）＋其余面并行新增 +11，属时间差而非口径差（不是 glob 差异、也不是丢测试）。

### 6.3 单文件体积

命令：Node 脚本扫 `src`、`tests` 的 11 个扩展名（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）取 `> 20000`

```
COUNT=0
MAX=19992 tests\e2e\waterfall\waterfall.spec.js
```

B09 面最大仍是 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B（本轮未改，余 88 B）。

### 6.4 四校验器 ＋ 归属快照

| 校验器 | 末行原文 | 退出码 |
|---|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B09` | `统计：（待填） 5` / `PASS BATCH-TABLE B09` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1215` | 0 |
| `node tools/export-contract.mjs --out D:/tmp/b09-r8b/contract.json --seqs 522-526` | `SNAPSHOT modules=265 seq=34/5 missing=0 state=0` | 0 |

`verify-batch-table B09` 的 `SKIP T6 无 fill.json` 与 r3—r7 相同，属计划内待补（观察 O5）；末行仍 PASS。

**gate 结论：本域全绿（定向 115/115/0/0、全量 1326/1325/0/1、COUNT=0、四校验器与快照末行全 PASS、退出码全 0）。gate 不改变 §1 结论——本轮 FAIL 1（N5）是行为／结构缺口，现有 115 条用例未覆盖「内容漂移/文件恢复后 `canContinue=false` 但 `advance` 仍 `processed:1`」这一组合。**

## §7 收口

```
B09_BUILD_REVIEW: PASS 2 / FAIL 1
```

- 计数口径与 §1 一致：N3 恢复侧 PASS、r6a 事实表 PASS；「恢复／再查是否真的分离」FAIL（N5）；N1／N2／F04 回退检查为回归项，未回退，不计入 PASS 数。
- 唯一阻断＝N5：`canContinue`（`needsQuery`，`advance-plan.js:14-17`）与真实推进（`planQuery`，`:26-31`）在内容漂移与 `failed(file_missing)` 文件恢复后结论相反；可运行反例 `node D:/tmp/b09-r8/probe-drift.mjs` 与 `node D:/tmp/b09-r8/probe-n4.mjs`（`advanceButtonDisabled.disabled:true` 与 `advance processed 1` 同屏）。
- 五条最高要求：功能完整 **FAIL**（G547 第 3 段「不得仅凭旧文件路径复用过期结果」在 UI 上被 `canContinue=false` 挡住，服务端却能重判）｜模块化 **PASS**（§4 四条＋COUNT=0）｜禁止补丁套补丁 **FAIL**（同一「要不要再问」两份权威）｜禁止给不存在的东西加判定 **PASS（观察 O2）**｜留下修改空间 **FAIL**（同 N5）。
- 本轮操作披露：只写本报告（`artifacts/B09/review/B09-build-first-r8.md`）；探针与快照全部在 `D:\tmp\b09-r8`、`D:\tmp\b09-r8b`（工作树外，未建 junction，直接从工作树 import 源码）；未跑 Playwright／e2e／`npm run build`／`npm test`，未跑 `git status`／`git diff`／`git log` 全树，未提交。