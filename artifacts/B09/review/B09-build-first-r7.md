# B09 施工一审增量 r7

审核对象＝工作树当前 B09 面（522/523/524/525/526）；判据＝项目最高要求五项；本轮只判 r6 §1 判出的 N1／N2 两条新缺陷及其回归、新缺陷、结构四条与 gate。探针在 `D:\tmp\b09-r7`（工作树外，供复核复跑），未写入工作树。

## §1 结论

```
B09_BUILD_REVIEW: PASS 2 / FAIL 1
```

计数对象＝N1／N2／N3（N4 是 N3 的行为反证）；N1、N2 窄义 PASS，新缺陷 N3 FAIL，整单 FAIL。

| 项 | 判定 | 一句话 |
|---|---|---|
| N1 · F05 回退 | **闭合** | 真实 SQLite 双连接复跑：`close → 继续（批次回 open）→ 关闭前在途查询晚到` 被 `400 batch_closed` 拒绝，继续后写回的是「Live」而非在途的「Late」；二次关闭把世代从 1000 推到 1001，前一世代在途同样被拒。F04「继续可推进」未回退（`processed:1`）。 |
| N2 · 可继续判定 | **窄义闭合，但引入阻断 N3** | 只剩 `no_match`／`conflict`／`failed(file_missing)`／空批次时 `canContinue=false` 且 `advance.processed:0`；有 `pending` 或待重试 `failed` 时 `true` 且 `processed>0`。但同一个 `canContinue` 同时被 `page-restore.js:6` 当作「下次打开要恢复哪些未决」的选择器：只剩「无结果／多个候选」的批次被保留（`batchKept:true, remaining:2`）却恢复不出来，违反 G547 第 1／3 段「无匹配待人工判断、来源候选冲突……下次打开只恢复未决待办」。见 §3 N3。 |
| 施工方三条边界 | **两条成立，一条前提错误** | 只剩 `conflict` 判不可继续成立（`planQuery` 对它 `skip`）；空 open 批次判不可继续成立（`advance` 必 `processed:0`）。只剩 `failed(file_missing)` 判不可继续**仅在文件仍不在时**成立：文件回来后 `planQuery` 返回 `query`、`advance.processed:1`，而 `canContinue` 仍为 `false`（§2.3 实测）。 |

五条最高要求：**功能完整 FAIL（N3：G547 第 1／3 段的「无结果／多个候选」跨会话恢复被本轮 N2 修法切断）｜模块化 PASS（四子条＋20 KB）｜禁止补丁套补丁 FAIL（N3：同一「还有没有活」由 `awaitingWork` 与 `planQuery` 两处判定且结论不同）｜禁止给不存在的东西加判定 PASS（观察 O1—O3）｜留下修改空间 FAIL（同一事实「还要不要再问」两处表示，见 N3）**。

gate 全绿（本域）：定向 22 文件 **108/108/0/0**；体积 `COUNT=0`；四校验器末行全 PASS；全量结果见 §6。

## §2 N1／N2 逐项

### 2.1 N1 · F05 回退：闭合

自跑探针 `D:\tmp\b09-r7\probe-n1.mjs`（真实 SQLite 文件 `state.db`＋`dbA`/`dbB` 两个 `DatabaseSync`＋两个 `createMiscSearchDomain`；A 的 yande 查询阻塞在 gate 上）：

```
created {"batchId":1,"total":3}
closed(B) {"batchId":1,"removed":0,"remaining":3,"batchKept":true}
row after close {"id":1,"status":"closed","g":1000}
continue(B) processed {"batchId":1,"processed":1,"counts":{"pending":2,"verified":1,"no_match":0,"conflict":0,"failed":0}}
row after continue {"id":1,"status":"open","g":1000}
late in-flight A {"err":"400 batch_closed"}
final read {"status":"open","counts":{"pending":2,"verified":1,"no_match":0,"conflict":0,"failed":0},"canContinue":true,"groups":[["Live",["https://yande.re/post/show/live"]]],"noMatch":[]}
raw rows [{"p":"a.png","status":"verified","a":"Live","u":"https://yande.re/post/show/live"},{"p":"b.png","status":"pending","a":null,"u":null},{"p":"c.png","status":"pending","a":null,"u":null}]
closed2(B) {"batchId":1,"removed":1,"remaining":2,"batchKept":true}
row after close2 {"status":"closed","g":1001}
late2 in-flight C {"err":"400 batch_closed"}
raw rows after close2 [{"p":"b.png","status":"pending","a":null},{"p":"c.png","status":"pending","a":null}]
```

- 晚到被拒＋继续可推进：`late in-flight A = 400 batch_closed`，而成核实内容是继续后写入的 `Live`；`groups` 只有 `Live`，无 `Late`。r6 的 `verified:1 + groups:[["a.png"]]` 反例不再复现。
- 世代单调：`close` 写 `closed_at=1000`；继续后 `status=open` 但 `closed_at` 保留 1000（`repository.js:103-108` 不再清零）；二次关闭 `generation=Math.max(clock(),1001)=1001`（`repository.js:201-203`），前一世代（1000）的在途写回被拒。
- 机制位置：`advance.js:26-27` 在推进开始时固定 `{batchId, sessionGeneration}`；`repository.js:134-138` 先 `requireOpenBatch`（status）再比对 `batch.closedAt !== sessionGeneration`（世代）。
- F04 未回退：真实跨对象重开后 `continue(B) processed:1`、`canContinue:true`；定向用例 `✔ 526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项…`、`✔ 526 集成：关闭后在途晚到结果不得写回，且点继续仍能推进未决项（真实 SQLite 跨对象）` 均绿。

### 2.2 N2 · 可继续判定：窄义闭合

自跑探针 `D:\tmp\b09-r7\probe-n2.mjs`（真实 SQLite 文件；每种状态各建独立目录；关闭后读 `read()`／`list()`）：

```
all-no-match: counts {"pending":0,"verified":0,"no_match":2,"conflict":0,"failed":0}
all-no-match: canContinue(read) false
all-no-match: list.canContinue false
all-no-match: advanceAgain {"batchId":1,"processed":0,...}
all-conflict: canContinue(read) false
all-conflict: advanceAgain {"batchId":2,"processed":0,...}
all-failed-retry: canContinue(read) true
all-failed-retry: advanceAgain {"batchId":3,"processed":1,...}
all-pending: canContinue true
all-pending: advance {"batchId":4,"processed":2,...}
all-missing: counts {"pending":0,"verified":0,"no_match":0,"conflict":0,"failed":1}
all-missing: canContinue false
empty-dir: create#1 {"batchId":6,"total":0,"reused":false}
empty-dir: create#2 {"batchId":7,"total":0,"reused":false}
```

- 只剩 `no_match`：`canContinue=false`，`advance` 重跑 `processed:0`——r6 的「按钮永远可点、永远 0」不再复现。
- 有真实待办：`pending` → `true` 且 `processed:2`；`failed(rate_limited)` → `true` 且 `processed:1`。
- 判定唯一入口：`repository.js:16-19 awaitingWork` → `:112-123 progressOf/hasAwaitingWork`；`page-restore.js:6` 与 `MiscSearchPage.vue:21` 都只消费服务端交出的 `canContinue`，前端未另算未决集合（`rg canContinue src/web` 仅 `page-restore.js:6`、`MiscSearchPage.vue:21` 两处消费）。

### 2.3 施工方三条边界：逐条核

1. **只剩 `conflict` 判不可继续**——成立。`advance-plan.js:8,20-21` 的 `AWAITING_QUERY={pending,failed}` 对 `conflict` 返回 `skip`，`advance` 必 `processed:0`（上探针 `all-conflict: advanceAgain processed:0`）。人工核实走结果页冲突区的 `verifyAction`（`result-model.js:110`（`verifyEntryOf` 定义在 `:53`）），不是「继续」。
2. **只剩 `failed(file_missing)` 判不可继续**——**前提只对「文件仍不在」成立**。求证：`c.png` 先存在→删掉→`advance` 落 `failed(file_missing)`（`processed:0`，`canContinue=false`）；再把文件放回，`planQuery({status:'failed',currentSha256:<非空>})` 返回 `{"action":"query","reset":false}`，`advance` 返回 `processed:1` 且行从 `failed` 转为 `no_match`，而 `canContinue` 仍是 `false`：

```
B missing: counts/canContinue {"counts":{...,"failed":1},"canContinue":false}
B plan after restore {"action":"query","reset":false}
B after restore: canContinue false
B after restore: advance {"batchId":2,"processed":1,"counts":{...,"no_match":1,...}}
```

   后果：文件恢复后，服务端 `advance` 会做活，但页面「继续反查」被 `canContinue=false` 禁用（`MiscSearchPage.vue:21`），且该批次不会被 `resumableBatchOf` 选中（`page-restore.js:6`）——恢复文件在 UI 上不可达。同时 `repository.js:13-15` 注释「与 advance-plan.js 的重试集合一致」在此状态不成立，登记为 N3 的证据之一。
3. **空 open 批次不算待办**——成立。0 图批次 `hasAwaitingWork=false`（`repository.js:118-123` 的 `.some()` 对空集合为 `false`），`advance` 必 `processed:0`。后果（观察 O1）：空目录重复「开始反查」会不断新建 open 批次（探针 `empty-dir` 得 batch 6/7 两条），旧批次既不被恢复也不可关闭。

## §3 新缺陷（I1／I3）
### N3 · 阻断 · `canContinue` 一个字段答两个问题：未决恢复被切断（I1／I3）

**规则原文**（G-CAND-547 第 1 段）：“跨会话持久保存范围限制为‘仍有待办判断或未完成处理’的图片：原创或画师身份尚未核实、**来源候选冲突、无匹配待人工判断**、被限流/网络失败待重试、以及已启动但尚未完成的搜图进度。”同条第 3 段：“**无结果、多个候选**、作者或出处证据不足、搜索服务限流、连接超时、尚未搜完等分别保留真实待处理原因……**下次打开只恢复未决待办和未完任务**。”

**事实**：本轮 r5b 把 `canContinue` 收窄为「还能不能再自动问」（`repository.js:16-19`：`pending` 或 `failed` 非 `file_missing`）。这个字段同时是页面跨会话恢复的唯一选择器：`page-restore.js:6` `ordered.find((batch) => batch.canContinue === true)`，`MiscSearchPage.vue:153-160` 的 `restore()` 是挂载时唯一的数据入口（全页仅一处 `listBatches()`、一处 `resumableBatchOf()`，无批次列表/选择器）。

**自跑探针** `D:\tmp\b09-r7\probe-restore.mjs`（真实 SQLite 文件；会话 1 建两个目录批次并关闭，关库；会话 2 新 `DatabaseSync`＋新 domain）：

```
session1 A close {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
session1 B close {"batchId":2,"removed":0,"remaining":2,"batchKept":true}
session2 list [{"id":2,"status":"closed","counts":{"pending":0,"verified":0,"no_match":0,"conflict":2,"failed":0},"canContinue":false},{"id":1,"status":"closed","counts":{"pending":0,"verified":0,"no_match":2,"conflict":0,"failed":0},"canContinue":false}]
session2 restorePick null
session2 read A {"status":"closed","unknown":["a1.png","a2.png"],"attempts":["yande","iqdb","saucenao"]}
session2 read B {"status":"closed","conflict":["b1.png","b2.png"]}
session2 raw row count [{"b":1,"status":"no_match","n":2},{"b":2,"status":"conflict","n":2}]
page entry count {"listBatchesCalls":1,"resumableBatchOfCalls":1,"batchPickerTestid":false}
```

- 数据确实被保留：`closeBatch` 只删 `verified`（`repository.js:195`），`no_match`/`conflict` 各 2 行仍在，`attempts` 三站检查点可读。
- 但 `canContinue=false` → `restorePick null` → 页面 `data` 保持 `null`（`MiscSearchPage.vue:104`），渲染 `EMPTY_ZONES`（`:96,118`），用户看不到这两批 4 条「无结果／多个候选」的待人工判断项。
- 与 r6 已闭合的 F04 对照：pending/failed 批次仍可恢复（探针 `all-pending/all-failed-retry` 的 `restorePick` 命中）；被切断的恰好是 G547 第 1 段明列的 `no_match`（无匹配待人工判断）与 `conflict`（来源候选冲突）。

**I1（改动完备性）**：r5b 只改了 `canContinue` 的生产端，没有改消费端对它的承诺——`page-restore.js:2-4` 注释仍写「「还能不能继续」由服务端交出的 `canContinue` 回答」，而它真正回答的是「是否还有可自动推进的查询」。同一字段从「未决集合」改成「可推进集合」，`restore()` 的语义随之改变，报告 `report-b09-remediation-r5b.md` 却记「前端 `page-restore.js` 与 `MiscSearchPage.vue` 未改」为无影响。

**I3（消费端反证）**：现有用例把不可达状态写成正常态——`tests/unit/web/526-misc-search-page-restore.test.js:31` `batch(5, 'closed', { no_match: 1 }, true)` 断言「关闭后保留下来的未决待办仍恢复可见」，但服务端对 `no_match:1` 只会给 `canContinue:false`（§2.2 实测），该 fixture 用假 `canContinue` 让用例保持绿，实际路径已断。

### N4 · 同一根因的行为反证：`canContinue=false` 而 `advance` 仍做活

`repository.js:16-19 awaitingWork` 与 `advance-plan.js:8,17-22 planQuery` 是两处对「还要不要再问」的判定，二者在内容变化与文件恢复时不相等。自跑 `D:\tmp\b09-r7\probe-consistency.mjs`：

```
A plan[a.png] {"dbStatus":"no_match","plan":{"action":"query","reset":true}}
A after edit: canContinue false
A after edit: advance {"batchId":1,"processed":1,...}
B plan after restore {"action":"query","reset":false}
B after restore: canContinue false
B after restore: advance {"batchId":2,"processed":1,...}
C after edit: canContinue false
C after edit: advance {"batchId":3,"processed":1,...}
```

三个可达状态（A＝`no_match` 行内容被替换、B＝`failed(file_missing)` 文件恢复、C＝`conflict` 行内容被替换）都出现「读面说没活、推进面做 1 件」。`repository.js:13-15` 注释「与 advance-plan.js 的重试集合一致」在 A/B/C 均不成立：`AWAITING_QUERY` 含全部 `failed`、`planQuery` 另含「指纹变了→query(reset)」，`awaitingWork` 两者都不含。

**判定**：N3/N4 是同一根因（一个布尔字段承载「可自动推进」与「有未决待恢复」两个事实，且与 `planQuery` 不同源），按最高要求 3（同一业务规则只有一个权威实现）与第 5 项（同一事实不得多处表示）计为阻断。可运行反例：`node D:/tmp/b09-r7/probe-restore.mjs` → `session2 restorePick null`（而 `read A/B` 有 4 行未决）；`node D:/tmp/b09-r7/probe-consistency.mjs` → `canContinue false` 与 `processed:1` 同屏。
## §4 结构四条全量重判

### 4.1 依赖接口不依赖实现 — PASS

自跑 `rg -n '^import' src/web/misc-search --glob '*.js' --glob '*.vue'` 与同法扫 `src/server/misc-search`、`src/server/wiring/misc-search.js`，逐条读 import 面：

- 前端只 import 本目录、`../shell/tokens.json`、`../shell/store.js`（`open-artist.js:4` 取 `getPanelUi/setPanelMode/setPanelOpen/setPanelSearch/setViewingArtist` 五个导出）、`../../shared/misc-search-sources.js`；**零** `server/` 深引用。
- 服务端只 import 本目录、`../db.js`、`../errors.js`、`../../shared/misc-search-sources.js`；**零** `web/` 引用。
- 消费方不读写对方内部字段：`page-restore.js` 只读 HTTP 载荷的 `batchId/canContinue`；`result-model.js` 只读 `read()` 交出的 `groups/pending/unknown/conflict/failed/counts`；`advance.js` 通过注入的 8 个函数（`createAdvance({resumeBatch,listImages,hashOf,search,saveVerified,saveUndecided,resetForNewContent,countsOf})`）与仓库对话，不 import repository。
- 观察 O6：`open-artist.js:3` 直接 `import Vue from 'vue'` 只为 `nextTick`，该模块不能脱离框架实例测试；不是跨层深引用，记为观察。

### 4.2 单一职责 — PASS（模块层），字段层问题归 N3

逐个回答「移走这个问题，哪些输出一起失效」：

| 模块 | 问题 | 移走后一起失效的输出 |
|---|---|---|
| `misc-search/repository.js` | 批次与逐图结果的持久化（含由同批行派生的计数/可继续投影） | `createBatch/getBatch/listBatches/listImages/findImage/countByStatus/progressOf/closeBatch/saveVerified/saveUndecided/resetForNewContent` 全部 |
| `misc-search/advance.js` | 一次推进的编排 | 仅 `advance` 的 `processed/counts` |
| `misc-search/advance-plan.js` | 单行「问不问/先问谁」 | 仅 `orderForAdvance/planQuery`（但与 `awaitingWork` 重叠，见 N4） |
| `misc-search/group-results.js`／`view.js` | 分组／结果视图三态 | 仅 `groups/unknown/conflict/failed/pending` 与 `viewArtist` |
| `misc-search/image-bytes.js` | 单图字节定位与读取 | 仅 `thumb` 与 `absoluteImagePath` |
| `misc-search/routes.js` | HTTP 解包 | 六个端点 |
| `wiring/misc-search.js` | 组合根装配 | 整个域面；无第二份推进实现（`advanceBatch` 只在 `:26` 创建一次） |
| `web/misc-search/page-restore.js` | 从发现列表选恢复目标 | 仅 `resumableBatchOf`（输入的 `canContinue` 语义错，见 N3） |
| `web/misc-search/result-model.js` | 载荷→分区渲染模型 | 仅 `resultZones/zoneTotals/imageRowOf` |
| `web/misc-search/MiscSearchPage.vue` | 页面装配与页面态 | 仅本页（不判身份、不拼 URL、不建批次） |
| `web/misc-search/MiscPendingZone.vue` | 未处理区展示 | 仅该区；无核实入口（与 `MiscUndecidedZone` 分工） |

需「还…还…顺手…」才算完的模块未发现；`repository.js` 同时持「写」与「进度投影」，但两者读同一批行、移走持久化即共灭，判为同一问题。字段级问题（`canContinue` 一值两义）不在本条计入，归 N3/N4。

### 4.3 组合优先于继承 — PASS

`rg -n '\bextends\b' src --glob '*.js' --glob '*.vue'` 全仓唯一命中 `src/server/library/rename-undo.js:6`（`class UndoFailure extends Error`，存量、非 B09、非复用）。B09 新增/改动零 `extends`；复用全部走注入与组合根：`createMiscSearchDomain({db,identityRepo,sources,fsOps,clock})`、`createAdvance(deps)`、`createRoutes({miscSearch})`、`createResultView({identityRepo})`、`createImageReader({fsOps})`。

### 4.4 状态纪律 ＋ 20 KB — PASS

- `tools/export-contract.mjs --out D:/tmp/b09-r7/contract.json --seqs 522-526` → `SNAPSHOT modules=264 seq=34/5 missing=0 state=0`；快照 `stateHolders: []`，B09 31 个模块条目 `stateHolders` 全为空数组。
- `rg -n '@state-holder' src --glob '*.js' --glob '*.vue'` → 0 命中；B09 无模块级可变状态。`advance-plan.js`/`group-results.js`/`page-restore.js`/`result-model.js` 均为纯函数。
- 体积：11 个扩展名扫 `src`+`tests`，`>20000` **COUNT=0**（唯一近限 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B，余 88 B → 观察 O2）。

### 4.5 新增公开面

- 新增导出均有生产消费方：`listBatches`（`wiring:49`→`routes:10`→`misc-search-api:22`→`MiscSearchPage:154`）、`openBatchForContinue`（`wiring:31`）、`resumableBatchOf`（`MiscSearchPage:87,156`）、`MiscPendingZone`（`MiscSearchPage:93`）、`closeAndReload`（`MiscSearchPage:89`）。
- 无 TEST_ONLY 新增；`verify-readers` 末行 `PASS ZERO-READER keys=1214`（r6 记 1210，增量 4 个键全部有读者）。
- 观察 O3/O4（无生产消费方的数据字段与默认参数）见 §7。

## §5 五条最高要求逐条表态

| # | 要求 | 判定 | 依据 |
|---|---|---|---|
| 1 | 功能完整（522/523/524/525/526） | **FAIL** | 522/523/524/525 用例全绿（定向 108/108）；526 的推进、关闭保留、继续均以真实 SQLite 验证。但 G547 第 1／3 段「无匹配待人工判断、来源候选冲突……下次打开只恢复未决待办」在 `no_match`/`conflict` 批次上不成立（N3 探针 `restorePick null`，页面无其他入口）。 |
| 2 | 模块化（四子条＋20 KB） | **PASS** | 依赖单向（§4.1）、单模块共灭成立（§4.2）、零新增 `extends`（§4.3）、`state=0`＋`COUNT=0`（§4.4）。字段级「一值两义」计入第 3／5 项，不重复计。 |
| 3 | 禁止补丁套补丁 | **FAIL** | 「还要不要再问」有两个权威实现：`repository.js:16-19 awaitingWork` 与 `advance-plan.js:8,17-22 planQuery`，在内容变更与文件恢复时结论相反（§3 N4）；r5b 只换掉 `canContinue` 的生产端、未收敛 `planQuery`，也未改消费端承诺（`page-restore.js:2-4`），属表层换义而非根因统一。 |
| 4 | 禁止给不存在的东西加判定 | **PASS（观察 O3/O4）** | 未发现新增不可达分支或为「以后可能」写的回退：`page-restore.js:6` 的 `null` 分支可达；`requireWritable` 为 fail-closed。仅存无消费方的数据字段与默认参数（O3/O4），非阻断。 |
| 5 | 必须留下良好的修改空间 | **FAIL** | 同一事实「还有没有未决/可推进的活」分散在 `awaitingWork`（仓库）与 `planQuery`（推进计划），且被 `page-restore.js` 复用为恢复选择器——改一处必牵动三处，正是 N3/N4 的根因。 |
## §6 gate

| 项 | 命令 | 末行／实际输出 | 退出码 |
|---|---|---|---|
| 定向（glob 形态） | `node --test --test-timeout=60000` ＋ 22 个 `52[2-6]-*.test.js`（按 `rg --files` 实取，不按目录） | `ℹ tests 108 / ℹ pass 108 / ℹ fail 0 / ℹ skipped 0` | 0 |
| 全量 | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（未挂起，35.1 s 完成；未跑 `npm test`/e2e/build） | `ℹ tests 1319 / pass 1318 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 35067.6919` | 0 |
| 体积 | 11 扩展名扫 `src`、`tests`，`Length -gt 20000` | `COUNT=0` | 0 |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| 校验器 3 | `node tools/verify-batch-table.mjs B09` | `统计：（待填） 5` / `PASS BATCH-TABLE B09` | 0 |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1214` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r7/contract.json --seqs 522-526` | `SNAPSHOT modules=264 seq=34/5 missing=0 state=0` | 0 |

全量无 `similarity`／`waterfall` 面失败，无需按 B05 归属登记。本域 gate 全绿；本条不改变 §1 的 FAIL——本单 FAIL（N3）属行为/结构缺口，现有用例未覆盖（N3 的恢复路径、N4 的 `canContinue`/`processed` 反向组合均无用例）。

## §7 观察项

| 编号 | 观察 | 阻断 |
|---|---|---|
| O1 | 空目录重复「开始反查」会不断新建 open 空批次（探针 `empty-dir`：batch 6/7 均 `status:open,canContinue:false,total:0`），旧批次既不被恢复也不可从 UI 关闭。根因同 N3：恢复选择器只认 `canContinue`。 | 否（并入 N3） |
| O2 | `tests/integration/misc-search/526-batch-persist.test.js` 19912 B，距 20 KB 上限仅 88 B；下一次追加极易越线，需按功能边界预拆。 | 否 |
| O3 | `closed_at` 一列两语义：`closeBatch` 写 `generation = Math.max(clock(), (previous??0)+1)`（`repository.js:201-203`），`getBatch/listBatches` 在 open 时把它掩成 `closedAt:null`（`:85,:96`），`openBatchForContinue` 又把原始值当 `sessionGeneration` 透传（`:107`）；迁移 `020_misc_search.sql:11` 对该列无任何注释。当前无 `closedAt` 生产消费方（`rg closedAt src` 仅 repository 自身），未造成行为错误，但列名与语义已分离——属最高要求 5 的候选，下一次「显示关闭时间」会直接踩雷。 | 否（N1 判定不受影响） |
| O4 | `requireWritable/resetForNewContent/saveVerified/saveUndecided` 的 `sessionGeneration = null` 默认只有直连测试使用；生产路径恒由 `advance.js:27` 显式传入。缺省值对「曾关闭过的批次」是 fail-closed（比对不为 null → 400），无安全洞，但把「是否带世代」变成可选承诺。 | 否 |
| O5 | 已全部判定的 open 批次跨会话不可恢复（探针 `open-unclosed`：batch 8 `open/canContinue:false` 不被 `resumableBatchOf` 选中），同根再扫新建 batch 9。旧批次从此既不可见也不可关闭，批次表会随重扫累积。 | 否（并入 N3） |
| O6 | `open-artist.js:3` 直接 `import Vue from 'vue'`（`nextTick`），该模块无法脱离 Vue 运行；组合优先未破，但「领域可脱离 UI 测试」在 UI 侧多了一处硬依赖。 | 否 |
| O7 | `verify-readers` 键数 1210（r6）→ 1214（本轮），新增 4 个键均有读者；`repository.js` 的 `transaction/batchRow/requireOpenBatch/requireWritable/hasAwaitingWork` 仍只服务仓内与测试（r5 O2 未收）。 | 否 |
| O8 | `advance-plan.js` mtime 19:36 晚于 r6 报告（18:50），但内容与 r6 记述一致（`AWAITING_QUERY={pending,failed}`、`planQuery` 四分支未变），判为同内容重存；r5b 报告称「未改 advance-plan.js」与 mtime 不符，登记为记录差异。 | 否 |
| O9 | B09 仍无 `fill.json`，`verify-batch-table B09` 输出 `统计：（待填） 5` 但末行 PASS（与 r3—r6 相同，属计划内待补）。 | 否 |
| O10 | 全量条数 1303（r6）→ 1319（本轮），定向 99→108；B09 侧 +9（`526-can-continue` 6、`526-can-continue-closeout` 2、`526-batch-persist` 1），余下 +7 来自并行 B05 面新增用例，全绿。 | 否 |

本轮操作披露：只写了 `artifacts/B09/review/B09-build-first-r7.md`；探针与快照全部在 `D:\tmp\b09-r7`（未在副本内建 `node_modules`，直接从工作树 import 源码；探针脚本保留供复跑）。未跑 Playwright／e2e／`npm run build`／`npm test`，未跑 `git status`／`git diff` 全树，未提交。