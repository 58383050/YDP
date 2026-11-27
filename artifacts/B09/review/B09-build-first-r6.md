# B09 施工一审增量 r6

审核对象＝工作树当前 B09 面（522/523/524/525/526）；判据＝项目最高要求五项；本轮只判 r5 §2 判出的 F04 未闭合项及其回归、新缺陷、结构四条与 gate。探针在 `D:\tmp\b09-r6`（未写入工作树，供复核复跑）。

## §1 结论

```
B09_BUILD_REVIEW: PASS 1 / FAIL 2
```

| 项 | 判定 | 一句话 |
|---|---|---|
| F04 · 跨会话恢复与继续 | **闭合** | 真实 SQLite 跨对象重开后，从 closed 批次实际推进 2 项未决：`no_match`/`failed` 的 attempts 与检查点原样保留、G543 顺序 Y→I→S 与 G544 确认即停成立、页面 `canContinue` 使「继续反查」可点且只调 `advanceBatch`。 |
| 新缺陷 N1 · F05 回退 | **未闭合** | `openBatchForContinue` 把 closed 批次改回 `open` 后，关闭前已在途的推进其写回不再被拒：实测 `close → 用户点继续（批次回到 open）→ 在途查询返回 → 写回成功 verified=1`，F05「关闭后晚到结果不得写回」回退。 |
| 新缺陷 N2 · 可继续判定不收敛 | **未闭合** | `canContinue = 未决计数>0` 把 `no_match` 也算作待办，于是「继续反查」在只会 `skip` 的批次上永远可点、点了 `processed:0`，任务无法收尾。 |

五条最高要求：**功能完整 FAIL（F04 已闭合，但 526 的关闭保留被 N1 破坏、未决无法收尾被 N2 破坏）｜模块化 PASS（四子条＋20 KB）｜禁止补丁套补丁 PASS（观察 O1）｜禁止给不存在的东西加判定 PASS（观察 O2）｜留下修改空间 PASS（观察 O1/O2）**。

gate 全绿（无挂起）：定向 20 文件 **99/99/0/0**；全量 `npm.cmd test` **1303/1302/0/1**；体积 **COUNT=0**；四校验器末行全 PASS。本轮 FAIL 均为行为缺口，不是用例红——两条缺陷现有用例都没覆盖。

## §2 F04 逐项

### 2.1 判定：闭合

判据原文（G-CAND-547 第 3 段）：“…**下次打开只恢复未决待办和未完任务；继续查询时遵守 G543 顺序和 G544 可靠原创及作者确认即停。**”

自跑探针（`D:/tmp/b09-r6/probe.mjs`：真实 `migrate`＋真文件＋`new DatabaseSync(dbPath)` 新库对象＋`createMiscSearchDomain` 新域对象）：

```
F04 phase1 counts {"pending":1,"no_match":1,"conflict":0,"failed":1,"verified":1}
F04 phase1 failed checkpoint [{"relPath":"c.png","failureReason":"rate_limited","attempts":[["yande","limited","rate_limited"],["iqdb","ok",null],["saucenao","ok",null]]}]
F04 phase1 unknown checkpoint [{"relPath":"b.png","attempts":[["yande","ok"],["iqdb","ok"],["saucenao","ok"]],"notQueried":[]}]
F04 close {"batchId":1,"removed":1,"remaining":3,"batchKept":true}
F04 reopen list [{"batchId":1,"status":"closed","counts":{"pending":1,"no_match":1,"conflict":0,"failed":1,"verified":0},"canContinue":true}]
F04 ui {"restorePicked":1,"readStatus":"closed","readCanContinue":true,"advanceDisabled":false,"closeDisabled":true}
F04 advance {"batchId":1,"processed":2,"counts":{"pending":0,"no_match":1,"conflict":0,"failed":0,"verified":2}}
F04 query order ["d.png:yande","c.png:yande"]
F04 after status/counts {"status":"open","counts":{"pending":0,"no_match":1,"conflict":0,"failed":0,"verified":2},"canContinue":true}
F04 after unknown preserved [{"relPath":"b.png","failureReason":null,"attempts":[["yande","ok"],["iqdb","ok"],["saucenao","ok"]]}]
F04 after verified notQueried [{"relPath":"c.png","attempts":["yande"],"notQueried":[["iqdb","stopped_after_verified"],["saucenao","stopped_after_verified"]]},{"relPath":"d.png","attempts":["yande"],"notQueried":[["iqdb","stopped_after_verified"],["saucenao","stopped_after_verified"]]}]
```

三项逐条：

1. **既有证据与检查点未丢**：`b.png`（no_match）的 `attempts` 仍是三站、`c.png`（failed）的 `failureReason='rate_limited'` 与 `attempts[0].reason='rate_limited'` 原样可读；关批前后同 `batchId`，未新建批次。
2. **G543 顺序 / G544 即停**：`F04 query order` 为 `d.png:yande`、`c.png:yande`——`pending` 先于 `failed` 重试（`advance-plan.js:12-15`），且 yande 核实后 iqdb/saucenao 只落 `notQueried(stopped_after_verified)`、未再调用（`search-image.js:52-56`）。另用 `probe-close-then-continue.mjs` 验三站全无命中：`CTC order` 为 `b.png:yande,b.png:iqdb,b.png:saucenao,c.png:yande,c.png:iqdb,c.png:saucenao`，顺序严格 Y→I→S。
3. **UI 可达**：`F04 ui` 用真实 `list()` 载荷跑 `resumableBatchOf` 得 `restorePicked:1`，`read.canContinue:true` 时按页面表达式 `busy || data === null || !data.canContinue` 求得 `advanceDisabled:false`；`MiscSearchPage.vue:208-212` 的 `advance()` 只调 `advanceBatch(this.data.batchId, 20)`，不新建批次。

用例对照（自跑全绿）：`✔ 526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项，旧 no_match／failed 证据与检查点不丢`、`✔ 526 继续：重开后失败行的真实原因与检查点仍可读，且该批次被标为可继续`、`✔ 526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400`。

结论：r5 指出的「只定位＋展示、不能继续」已补，且三项均以真实件验证。**F04 闭合。**（但见 §3 N1/N2：该修法本身引入了两处新缺口。）

## §3 新缺陷（I1 改动完备性 / I3 消费端反证）

### N1 · F05 回退：关闭后晚到结果又写得回去（阻断）

机制：`advance.js:26` 先 `resumeBatch(batchId)`（= `repository.openBatchForContinue`，`repository.js:90-96`）把 closed 批次 `UPDATE … status='open'`，之后每次写回才走 `requireOpenBatch`（`repository.js:107-112`）。若用户在关闭后点了「继续反查」，批次已回到 open，关闭前已在途的查询返回时 `requireOpenBatch` 会放行——而 F05 的规则是「关闭后晚到结果不得写回」。

自跑探针（`D:/tmp/b09-r6/probe-f05.mjs`：真实 SQLite，来源 `query` 阻塞在 gate 上）：

```
F05 close {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
F05 after continue-call status "open"
F05 pre-close advance settled {"ok":{"batchId":1,"processed":1,"counts":{"pending":1,...,"verified":1}}}
F05 continue-call settled {"batchId":1,"processed":1,"counts":{"pending":1,...,"verified":1}}}
F05 final {"status":"open","counts":{"pending":1,"no_match":0,"conflict":0,"failed":0,"verified":1},"groups":[["a.png"]]}
```

对照 r5 已验证的既有用例 `526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）`——它只覆盖「关闭后不再有第二次推进」，因此仍是绿的；一旦插入「用户点继续」这一真实 UI 动作，写回就被放行。这不是理论分支：页面在 closed＋可继续时「继续反查」正是唯一鼓励用户点的按钮（`MiscSearchPage.vue:21`）。

与规则冲突点：G-CAND-547 第 2 段「关闭批次/会话后不额外保留其完整逐图结果、已核实画师分组」与 r3/r4 已判 PASS 的 F05「关闭后只留未决」。当前实现让关闭后新落一条 `verified` 并形成画师分组（`groups:[["a.png"]]`），即把已决结果补写回已关闭批次。

可运行反例：`node D:/tmp/b09-r6/probe-f05.mjs` → `F05 final` 的 `verified:1`、`groups:[["a.png"]]`；对照 `F05 close` 时 `removed:0,remaining:2`（关闭瞬间无已决行）。

最小隔离复现（`probe-n1-isolated.mjs`：只有一次在途推进，关闭后仅做状态翻转本身、不启动第二次查询，排除「第二次推进」干扰）：

```
N1 close while in flight {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
N1 bare openBatchForContinue "open"
N1 in-flight settled {"ok":{"batchId":1,"processed":1,"counts":{"pending":1,...,"verified":1}}}
N1 final {"status":"open","counts":{"pending":1,"no_match":0,"conflict":0,"failed":0,"verified":1},"groups":[["a.png"]]}
```

即：`close` 时 `removed:0`（无已决行），仅因 `openBatchForContinue` 把状态改回 `open`，关闭前那次在途查询的返回就落了 `verified:1` 并形成画师分组。根因是「关闭冻结」与「继续」共用 `status` 一个字段（见 §4.2、O1）。

修法方向（供整改参考，不在本报告施工）：推进开始时记下「本次调用进入时批次是否 open」，写回仍按该快照判定；或让 `openBatchForContinue` 只在「无在途推进」时改状态（例如批次行加 epoch/推进中标记），而不是仅凭「有未决」就无条件翻回 open。**不得**用「继续时不检查状态」这种更宽的旁路。

### N2 · 「可继续」把 `no_match` 算作待办，任务永不收尾（阻断）

`repository.js:100-103` 的 `canContinue = undecidedCount(counts) > 0`，而 `UNDECIDED` 含 `no_match`（`:9`）。`no_match` 在 `advance-plan.js:17-22` 恒返回 `skip`（不再查询），于是「可继续」的批次点「继续反查」只会 `processed:0`。

自跑探针（`probe-close-then-continue.mjs`，真实 SQLite）：

```
CTC continue {"batchId":1,"processed":2,"counts":{"pending":0,"no_match":2,...}}
CTC after {"status":"open","counts":{"pending":0,"no_match":2,...},"canContinue":true}
CTC close2 {"batchId":1,"removed":0,"remaining":2,"batchKept":true}
CTC list after close2 [{"status":"closed","canContinue":true,"counts":{"pending":0,"no_match":2,...}}]
CTC continue2 {"batchId":1,"processed":0,"counts":{"pending":0,"no_match":2,...}}
CTC order2 []
```

即：全部未决都是 `no_match` 时，批次永远 `canContinue:true`、「继续反查」永远可点、每次都 `processed:0`，而 `close` 只能把它关成 closed（未决行不许删），下一次打开 `resumableBatchOf` 又会把它选回来（`page-restore.js:6`）。规则 G547 第 1 段说未决范围是「原创或画师身份尚未核实、来源候选冲突、**无匹配待人工判断**、被限流/网络失败待重试、以及已启动但尚未完成的搜图进度」——`no_match` 确实要保留，但「保留」不等于「可被自动推进」；第 2 段还说「待处理项一旦被可靠解决并关闭，不再留在长期未决定列表」。当前实现没有「人工判断完成」的出口，`canContinue` 也无法区分「可自动重试」与「只能人工判断」。

这是 r4 修法引入的判定口径问题（r3/r5 的 `page-restore` 同样按未决计数选批，但当时 `advance` 不接受 closed，缺陷表现为「不可继续」；现在变成「可继续但无进展」）。

可运行反例：`node D:/tmp/b09-r6/probe-close-then-continue.mjs` → `CTC continue2` 的 `processed:0` 与 `CTC list after close2` 的 `canContinue:true` 同时成立。

### I1／I3 其余三项（要求 2 的重点）

| 项 | 结论 | 依据 |
|---|---|---|
| ① `openBatchForContinue` 是否破坏 F05 | **是** | 见 N1；`probe-f05.mjs` 实测 `verified:1` 写回。 |
| ② 是否产生第二份「可继续」判定 | **否（同源已收敛）** | `canContinue` 只在 `repository.progressOf` 产出（`repository.js:100-103`）；`listBatches:84` 与 `read`（`wiring:70`）都用它；`page-restore.js:6` 只读 `canContinue`；`advance` 用 `openBatchForContinue` 改状态。三处不再各算一份未决集合（r5 观察 O1 的双份 `UNDECIDED` 已删）。 |
| ③ `createBatch` 同根复用语义 | **未变，未波及既有用例** | `repository.js:44-68` 与 r5 逐字相同（仅复用 `status='open'` 且有未决的批次）；`✔ 526 同根复用：同根目录的 open 未完成任务仍复用同一批次（r3 语义不回退）`、`✔ 526 真实 SQLite 重开：批次列表、pending 未完区与同目录接管同一批次`、`✔ 526 开始反查：同根目录的 closed 批次不参与复用…` 全绿。 |
| ④ 已闭合九项是否被破坏 | **F01/F02/F03/F06/F07/F08/F09/F10 未破坏；F05 破坏（N1）** | 定向 99 条全绿（含 F01 缩略图字节、F02 候选摊平、F03 组键、F06 平台限定 term、F08 `enabled` 零命中、F09 单一来源目录、F10 视觉基线静态用例）。F05 的既有用例仍绿但覆盖不到新交错（见 N1）。 |

## §4 结构四条全量重判

### 4.1 依赖接口不依赖实现 — PASS

- `rg -n "from ['\"].*server/" src/web/misc-search` → 0；`rg -n "from ['\"].*web/" src/server/misc-search src/server/wiring/misc-search.js` → 0。前端只认 `misc-search-api.js` 的六个导出（`createBatch/listBatches/advanceBatch/readBatch/thumbUrlOf/closeBatch`）与 `page-restore/result-model/view-artist/open-artist/batch-close` 的导出函数；组件只收 props、只发事件。
- 服务端新增依赖 `resumeBatch` 是注入的函数签名（`advance.js:14`，`wiring/misc-search.js:31`），`advance.js` 不 import `repository.js`；`repository.js` 不 import 任何上层。`wiring` 仍是唯一装配点，六端点集合未变（`526 装配` 用例绿）。
- 共享来源目录仍单点：`shared/misc-search-sources.js` → `sources.js:7-9` 与 `result-model.js:15`。

### 4.2 单一职责（共灭问答）

| 模块 | 移走该问题后一起失效的输出 | 判定 |
|---|---|---|
| `repository.progressOf` | `listBatches` 的 `canContinue`、`read` 的 `canContinue`、`page-restore` 的选批、页面按钮禁用一起失效 | 单一（新增；回答「这批还剩什么」） |
| `repository.openBatchForContinue` | 继续查询的批次状态翻转失效；`advance` 无法从 closed 批次推进 | 单一（新增；回答「继续落在哪一批」）——但见 N1：它与「关闭即冻结写回」共享同一 `status` 字段，两个问题压在一个字段上，正是 N1 的结构根因 |
| `advance.js` | 一次推进的读/判/问/写回全部失效 | 单一（未变；`requireOpenBatch` 换成 `resumeBatch` 后仍只回答「这一次推进」） |
| `page-restore.js` | 恢复选批失效；已缩到只剩排序，不再兼任计数 | 单一（r5 的双份未决判定已删） |
| 其余 B09 模块（`image-bytes/group-results/view/verify/search-image/result-model/view-artist/open-artist/batch-close/wiring/MiscSearchPage`） | 与 r5 §4.2 相同，本轮未改动 | 单一 |

结论：新增两个方法各自单一，但 `status` 字段同时承载「用户是否关闭过」与「现在能不能写回」两个事实，N1 即由此产生——这是要求 3「同一事实只有一个权威实现」在状态字段层面的缺口，登记在 §5 第 3 项。本条按「模块输出归属」判 **PASS**（`openBatchForContinue` 本身只输出状态翻转），但 N1 作为行为阻断单独计。

### 4.3 组合优先于继承 — PASS

`rg "\bextends\b" src/server/misc-search src/web/misc-search src/server/wiring/misc-search.js` → 0。新增能力全是函数注入（`resumeBatch`）与既有组合根（`createMiscSearchDomain`）扩展，无继承、无覆写、无兼容层。

### 4.4 状态纪律 — PASS

`node tools/export-contract.mjs --out D:/tmp/b09-r6/contract.json --seqs 522-526` → `SNAPSHOT modules=264 seq=34/5 missing=0 state=0`，`stateHolders: []`。本轮改动无模块级可变状态：`progressOf` 是纯计算（读 `countByStatus`）；`openBatchForContinue` 的写只落在 `misc_search_batch` 既有行；前端 `page-restore.js` 是纯函数（543 B，只剩排序与 `canContinue` 过滤）。现存豁免 `store.js`/`panel-stream.js` 未新增读写方。

单文件上限：`src`+`tests` 全 11 扩展名 `>20000 B` **COUNT=0**；本轮最大件 `tests/integration/misc-search/526-batch-persist.test.js` 16939 B（未变），新增 `526-batch-continue.test.js` 8194 B，`repository.js` 8623 B，均未超。

## §5 五条最高要求逐条表态

| 最高要求 | 判定 | 依据 |
|---|---|---|
| 1 功能完整（522/523/524/525/526） | **FAIL** | 522/523/524/525 全落地；526 的「定位＋展示＋继续」已落地（§2），但 N1 使 G547 第 2 段「关闭后不保留已决结果」回退（关闭后仍能写回 `verified` 并成组），N2 使 G547 第 1/2 段的「未决待办」无收尾出口（`no_match` 永远可继续、`processed:0`）。按第一段收口，526 的交付项不能全部有正确可运行证据。 |
| 2 模块化（四子条＋20 KB） | **PASS** | 依赖单向（web 无 server 导入、server 无 web 导入）；共灭表 §4.2；零 `extends`、全函数注入；`stateHolders=[]`；COUNT=0。观察 O1：`status` 一个字段承载两个事实，是 N1 的结构根因，但不改变四子条的机械成立。 |
| 3 禁止补丁套补丁 | **PASS（观察 O1）** | 未决集合判定已从两份收成 `repository.UNDECIDED` 一处（r5 O1 已收）；`canContinue` 单点产出；`openBatchForContinue` 单点写。无覆写/旁路/兼容层。O1：`status` 同时表示「关闭过」与「可写回」，两个规则共用一个字段，属于「同一事实只有一个权威实现」的边界问题——它是 N1 的根因，按行为缺陷计在要求 1，不在本条重复计。 |
| 4 禁止给不存在的东西加判定 | **PASS（观察 O2）** | `verify-readers` ZERO_READER 0、TEST_ONLY 92（与 r5 同数）；keys 由 1208→1210 的 +2 是新增的 `repository.progressOf`、`repository.openBatchForContinue` 两个键，二者都有 `src` 生产读者（未出现在 TEST_ONLY 列表），非新增无调用方面。`canContinue` 有真实消费方（`page-restore.js:6`、`MiscSearchPage.vue:21`）；无新增端点；`openBatchForContinue` 的 `status==='open'` 早返回有真实路径（重复点击继续、`createBatch` 后立即推进）。O2：`advance.js:80` 的 `processed` 仍 TEST_ONLY（r5 O3 未收，不新增）。 |
| 5 必须留下良好的修改空间 | **PASS（观察 O1/O3）** | 前端双份 `UNDECIDED` 已删，`page-restore.js` 从 815 B 缩到 543 B；`canContinue` 只算一次；本次改 5 个源文件约 40 行，改动集中。O1 `status` 双语义需后续拆（epoch 或「推进中」标记），否则 N1 类问题会反复；O3 `526-batch-persist.test.js` 16939 B 仍逼近上限。 |

## §6 gate

### 6.1 定向 B09（20 文件，按文件列表）

```
$ files=$(find tests -name '52[2-6]-*.test.js' | sort); node --test --test-timeout=120000 $files
ℹ tests 99
ℹ pass 99
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
EXIT=0
```

较 r5 的 17 文件 87 条新增 3 文件 12 条：`526-continue-batch`（6）、`526-misc-search-continue`（3）、`526-batch-continue`（3）；`526-misc-search-page-restore` 改 1 条（改传 `canContinue`），条数不变。522—526 均有归属，`seqMissing=[]`。

### 6.2 全量（未挂起）

```
$ node --test --test-timeout=180000 --test-force-exit "tests/unit/**/*.test.js"
ℹ tests 770 / pass 769 / fail 0 / skipped 1   EXIT=0  (9.5 s)

$ node --test --test-timeout=180000 --test-force-exit "tests/integration/**/*.test.js"
ℹ tests 533 / pass 533 / fail 0 / skipped 0   EXIT=0  (20.7 s)

$ npm.cmd test        (同一 glob，串行一次)
ℹ tests 1303 / pass 1302 / fail 0 / cancelled 0 / skipped 1 / todo 0   EXIT=0  (32.4 s)
```

无挂起、无超时文件；`770+533=1303` 与 npm 口径一致。无 `similarity`/`waterfall` 失败，B05 并行面本轮无需登记失败归属。上轮 r5 记 1287，本轮 +16＝新增 12 条 B09 用例＋同期其他面 4 条。

### 6.3 体积

```
$ node -e "... 11 扩展名 >20000 ..."
COUNT 0
```

### 6.4 四校验器

```
$ node tools/verify-batch-plan.mjs      → PASS V1–V7                              EXIT=0
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
$ node tools/verify-batch-table.mjs B09 → 统计：（待填） 5 / PASS BATCH-TABLE B09   EXIT=0
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=1210               EXIT=0
```

`统计：（待填） 5` 仍是 B09 无 `fill.json`（`SKIP T6`），末行 PASS，不阻断。

### 6.5 归属快照

```
$ node tools/export-contract.mjs --out D:/tmp/b09-r6/contract.json --seqs 522-526
SNAPSHOT modules=264 seq=34/5 missing=0 state=0
seqTests["526"] = [526-batch-continue, 526-batch-persist, 526-batch-reopen, 526-create-routes-wiring,
                   526-continue-batch, 526-persist-undecided, 526-close-reload, 526-misc-search-continue,
                   526-misc-search-page-restore]
```

## §7 新问题与观察项

| 编号 | 类型 | 内容 | 是否阻断 |
|---|---|---|---|
| O1 | 结构根因（与 N1 同源） | `misc_search_batch.status` 同时表示「用户是否关闭过」与「现在是否可写回」；`openBatchForContinue` 用改 `status` 来实现「继续」，于是把关闭冻结一并解除。需拆成两个事实（如 `status` 保留关/开，另加 `epoch` 或「推进中」标记，写回按进入时 epoch 判定）。 | 是（N1 的根因） |
| O2 | 公开面 | `advance.js:80` 的 `processed` 仍 src=0 / tests 侧读取（r5 O3 未收）；`repository.transaction`（`repository.js:41`）仍无仓外生产调用方（r5 O2 未收）。 | 否 |
| O3 | 体积预警 | `tests/integration/misc-search/526-batch-persist.test.js` 16939 B 逼近上限；新增 `526-batch-continue.test.js` 8194 B 仍有余量。 | 否 |
| O4 | 用例缺口 | `526 集成：关闭后晚到的核实结果不得写回` 只覆盖「关闭后无第二次推进」；缺「关闭 → 用户点继续 → 在途返回」的交错用例（N1 因此漏网）。`no_match` 全未决时「继续」无进展也无用例（N2）。 | 是（N1/N2 的漏检原因） |
| O5 | 交互 | 全 `no_match` 批次每次打开都会被 `resumableBatchOf` 自动选回（`page-restore.js:6`），用户无法让页面停在空态；需与 N2 一并解决（人工判断完成后的收尾出口）。 | 是（并入 N2） |
| O6 | 机检假阳性 | `verify-readers` 的 `imageRowOf.statusLabel/trustedUrl` TEST_ONLY 仍为模板消费导致的假阳性（r5 O5 未变）。 | 否 |
| O7 | 记账 | B09 无 `fill.json`；终态勾选随最高要求 1 第二段统一执行，不作单批收口条件。 | 否 |

### 本轮操作披露

- 探针：`D:/tmp/b09-r6/probe.mjs`（F04 主路径）、`probe-f05.mjs`（N1 交错）、`probe-close-then-continue.mjs`（G543 顺序＋N2）、`contract.json`；未写入工作树。
- `export-contract` 显式 `--out D:/tmp/b09-r6/contract.json`，未使用默认 `artifacts/B05/...`。
- 未跑 Playwright／e2e、未跑 `npm run build`、未提交、未改产品代码；只写本报告。

### 结论边界

F04 本身已按 r5 要求闭合（继续可推进、证据与检查点保留、顺序与即停成立、UI 可达）。但同一修法引入两处阻断：N1 让「关闭后晚到结果不得写回」回退（`probe-f05.mjs` 实测 `verified:1`），N2 让「可继续」永远为真而 `no_match` 无法收尾（`probe-close-then-continue.mjs` 实测 `processed:0`）。整改须同时满足：① 继续不改写「关闭冻结」语义（写回按推进进入时的状态/epoch 判定）；② `canContinue` 只覆盖可自动重试的未决（`pending`/`failed`），`no_match`/`conflict` 保留但需人工判断出口，不得以「永远可点、点了不动」代替；③ 补「关闭→继续→在途返回」与「全 no_match 收尾」两条真实 SQLite 用例。不得用新批次重查冒充继续。
