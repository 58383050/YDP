# B09 施工 · 整改 r4（F04 未闭合）

## 结论

B09_REMEDIATION_R4: DONE 5 / PARTIAL 0

判据：项目最高要求五项原文；缺陷原文见 `artifacts/B09/review/B09-build-first-r5.md` §2「F04」。

## 1 缺陷复述（不改写）

G-CAND-547 第 3 段要求「下次打开只恢复未决待办和未完任务；继续查询时遵守 G543 顺序和 G544
可靠原创及作者确认即停」。r5 判：定位（`listBatches`）、展示（pending 区）已补，「继续」未补——
`page-restore` 会恢复 closed 且仍有未决的批次，但页面「继续反查」在 `status!=='open'` 时禁用，
`advance` 对 closed 批次返回 400 `batch_closed`；同根目录再开只新建第二批，旧批次的
`no_match`／`failed` 证据与检查点被留在旧批次。

## 2 设计：一条规则，一个权威实现

规则只有一条：**关批只删已决行，所以「批次里还有未决行」就是「任务没做完」；继续＝在原批次上
把未决行推进，批次回到进行中。** 据此三处收敛到同一份判定：

| 事实 | 唯一权威 | 消费者 |
|---|---|---|
| 还能不能继续 | `repository.progressOf()` → `canContinue` | `listBatches()`、域 `read()`、页面 |
| 继续在哪一批 | `repository.openBatchForContinue()` | `advance.js`（经 wiring 注入 `resumeBatch`） |
| 恢复选哪一批 | `resumableBatchOf()` 只读 `canContinue` | 页面 `restore()` |

要点：

- **不再有第二份未决集合判定**。r3 的 `page-restore.js` 自带 `UNDECIDED` 数组自己数计数，与
  `repository.js` 的 `UNDECIDED` 是两份同源事实（r5 观察 O1）。r4 删掉前端那份，前端只读服务端
  交出的 `canContinue`；服务端 `progressOf()` 是唯一计数点。
- **写入侧不放松**。`saveVerified`／`saveUndecided`／`resetForNewContent` 仍各自 `requireOpenBatch`，
  关批后晚到的结果照样被 400 拒绝（F05 不回退，见 §5）。
- **`createBatch` 语义不变**。r5 把「同根目录再开新建第二批」列为症状，但直接把 closed 批次拿来
  复用会踩到关批已删已决行这个事实：复用一个「只有未决行」的旧批次会把用户刚扫到的目录图丢掉，
  而复用一个「还有已决行」的批次又等于把已交付结论重问一遍。故 r4 不改 `createBatch`，
  「继续」走 `advance` 的 `openBatchForContinue` 一条路径；两条路径职责互斥、各有唯一归属。
  （本条即要求 3 要的影响清单与论证，见 §5.1。）

## 3 红 → 绿（可复现两态）

用例先落、后改码；红态日志 `D:\tmp\b09-r4\red.log`（定向 3 文件 12 条：9 pass / 3 fail）。

### 3.1 红态（改前，复现 r5 判定的两条反例）

```
$ node --test --test-force-exit --test-reporter=spec \
    tests/unit/misc-search/526-continue-batch.test.js \
    tests/unit/web/526-misc-search-continue.test.js \
    tests/integration/misc-search/526-batch-continue.test.js
EXIT=1
✖ 526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项，旧 no_match／failed 证据与检查点不丢
✖ 526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400
✖ 526 继续按钮：可继续即可推进，只有 data 为空才禁用；不再按 status !== open 禁用
ℹ tests 12 / pass 9 / fail 3
```

红态原因原文：

```
  Error: batch_closed
  AssertionError [ERR_ASSERTION]: 关闭批次继续查询不得再被 400 batch_closed 拒绝
    actual: 400, expected: 200
  AssertionError [ERR_ASSERTION]: 继续反查按服务端 canContinue 判定，closed 但未决仍在时可点
    actual: `:disabled="busy || data === null || data.status !== 'open'"`
```

这正是 r5 §2 反例链的 ②③：页面按 `status!=='open'` 禁用，服务端 `advance` 先 `requireOpenBatch`
抛 400 `batch_closed`。（反例链 ④「同根再开新建第二批」的探针输出见 r5 原文
`F04 createBatch same root after close {"batchId":2,...,"reused":false}`；r4 对该行为的处置见 §2、§5.1。）

### 3.2 绿态（改后，同一命令同一用例）

```
$ node --test --test-force-exit --test-reporter=spec \
    tests/unit/misc-search/526-continue-batch.test.js \
    tests/unit/web/526-misc-search-continue.test.js \
    tests/integration/misc-search/526-batch-continue.test.js
ℹ tests 12 / pass 12 / fail 0
```

## 4 要求 1：真实 SQLite 跨对象重开后「实际推进一项未决」

用例：`526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项，旧 no_match／failed 证据与检查点不丢`
（`tests/integration/misc-search/526-batch-continue.test.js:82`）。

步骤全是真实件，无桩：

1. `fs.mkdtempSync` 真目录 + 4 张真文件；`new DatabaseSync(dbPath)` + `migrate(db)` 真库。
2. 推进成 `verified 1 / no_match 1 / failed(rate_limited) 1 / pending 1`，`close()` →
   `{removed:1, remaining:3, batchKept:true}`（关批删已决行，剩三行未决）。
3. `db.close()` → `new DatabaseSync(dbPath)` **新库对象** + `createMiscSearchDomain` **新域对象**。
4. `advance({batchId, limit:10})` → `{processed:2, counts:{pending:0, verified:2, no_match:1, conflict:0, failed:0}}`。
5. `read()` → `status:'open'`；`unknown=['b.png']` 且其 `attempts` 仍是 `['yande','iqdb','saucenao']`。

断言原文（节选）：

```js
assert.equal(advanced.batchId, batchId, '继续的是被恢复的同一批次，不是新建第二批');
assert.equal(advanced.processed, 2, '未处理项与失败待重试项各推进一次；no_match 不静默重问');
assert.deepEqual(after.unknown.map((image) => image.relPath), ['b.png'], '既有无命中结论原样留在本批次');
assert.deepEqual(after.unknown[0].attempts.map((a) => a.sourceId), ['yande', 'iqdb', 'saucenao']);
```

证据对照（要求 1 的三项）：

- **实际推进未决**：`processed:2`，`pending` 2→0，`verified` 0→2。
- **`no_match` 证据未丢**：`unknown` 仍是 `b.png`，逐站 `attempts` 三条原样；`advance` 的
  `planQuery` 对 `no_match` 仍返回 `skip`（不静默重问，见 `526 推进判定` 用例）。
- **`failed` 检查点未丢**：`read.failed[0].failureReason === 'rate_limited'`、
  `read.failed[0].attempts[0].reason === 'rate_limited'`（用例 `526 继续：重开后失败行的真实原因与
  检查点仍可读…`）。
- **跨会话可定位**：同一 `batchId`；`list()` 返回 1 条、`status:'closed'`、`canContinue:true`。

HTTP 面同一事实：`526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400`
（`tests/integration/misc-search/526-batch-continue.test.js:145`）——真 `http.createServer` +
`createHandler` + `createMiscSearchRoutes`，`POST .../advance` 得 200 且 `processed:2`。

## 5 要求 3：`createBatch` 语义与既有用例影响

### 5.1 结论：不改 `createBatch`

要求 3 说「若你选择的设计会改变 `createBatch` 的同根复用语义」。r4 **选择不改**，理由是被规则本身
约束住的：

- `closeBatch` 只 `DELETE ... WHERE status='verified'`，留下未决行（G547 第 1 段：关批保留未决）。
  于是 closed 批次里**不可能**还有已决行可复用。
- 若让 `createBatch` 复用一个 closed 批次，它只能复用「未决行集合」。而用户点「开始反查」的语义是
  「按当前目录扫一遍」，当前目录可能有新增图；复用未决集合会让新图无行可落（`UNIQUE(batch_id,
  rel_path)` 也拦不住新增，只会让 `total` 与实际目录不符）。
- 若改成「复用并补插缺失行」，等于让 `createBatch` 兼任「续批 + 补扫」两件事，且与
  `openBatchForContinue` 形成同一事实的两个写入口——违反最高要求 3（同一规则只有一个权威实现）
  与第 5 项（同一事实不得多处表示）。

因此 r4 的边界是：**`createBatch`＝按当前目录开新扫描（closed 不复用）；`advance`＝在原批次上继续
未决（closed 可续）**。r5 反例链 ④ 的症状（「开始反查」另起第二批）在 r4 下依然存在，但它不再是
「唯一能点的路」——「继续反查」在 closed 且仍有未决时可用（§2、§4），旧批次的证据与检查点由该
路径保住，不再被新批次挤掉。

### 5.2 影响清单（改 `createBatch` 之外的既有用例）

| 用例文件 | 改动 | 原因 |
|---|---|---|
| `tests/unit/web/526-misc-search-page-restore.test.js` | 改 1 条（`526 恢复：优先最近 open 且仍有未决项…`） | 该用例原先给 `batch()` 只传 `counts`、由 `page-restore` 自己数未决；r4 把这份判定收归服务端，用例改为传 `canContinue`。断言意图（最近可继续优先、closed 待办仍可见）不变。 |

其余 `52[2-6]-*` 用例**零改动**，全绿（§6.2）。特别是：

| 用例 | 结论 |
|---|---|
| `526 集成：关闭后晚到的核实结果不得写回（写回入口自带批次开放判定）` | 未改，仍 PASS —— F05 不回退 |
| `526 集成：关闭批次只删本批已决逐图结果，未决项与批次进度保留` | 未改，仍 PASS |
| `526 集成 HTTP：建批次 → 推进 → 读四区 → 关闭` | 未改，仍 PASS |
| `526 真实 SQLite 重开：批次列表、pending 未完成区与同目录接管同一批次` | 未改，仍 PASS（open 同根复用语义原样） |
| `526 创建路由装配` | 未改，仍 PASS（六端点集合不变，无新增路由） |

`createBatch` 语义未动，所以「同根复用」相关用例一条都不用改：r4 新增的
`526 开始反查：同根目录的 closed 批次不参与复用，新扫描是新批次；旧批次未决行原样保留` 只是把这条
既有语义显式钉住，防止后续「顺手」改成复用。

## 6 gate

### 6.1 定向 B09

```
$ node --test --test-force-exit --test-reporter=spec \
    tests/unit/misc-search/526-continue-batch.test.js \
    tests/unit/web/526-misc-search-continue.test.js \
    tests/integration/misc-search/526-batch-continue.test.js
ℹ tests 12 / pass 12 / fail 0
```

B09 全量（`tests/unit/misc-search/*` + `tests/integration/misc-search/*` + `tests/unit/web/52[2-6]-*.test.js`）：

```
$ node --test --test-force-exit (Get-ChildItem tests -Recurse -File -Filter '52[2-6]-*.test.js')
ℹ tests 1390 / pass 1389 / fail 0 / skipped 1
```

（该 glob 连带跑同名前缀的其它域用例，故条数大于 B09 自身。）

### 6.2 全量

```
$ npm.cmd test
ℹ tests 1299 / pass 1298 / fail 0 / cancelled 0 / skipped 1 / todo 0
```

### 6.3 四校验器与体积

```
$ node tools/verify-batch-plan.mjs   → PASS V1–V7
$ node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B09 → PASS BATCH-TABLE B09
$ node tools/verify-readers.mjs      → PASS ZERO-READER keys=1210
$ Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and 扩展名匹配 }
COUNT=0
```

最大件：`tests/integration/misc-search/526-batch-persist.test.js` 16939 B、
`MiscSearchPage.vue` 9567 B、`repository.js` 8623 B、r4 新增最大件
`526-batch-continue.test.js` 8194 B。均未超限，无压缩/生成绕过。

## 7 改动清单（文件:行）

| 文件 | 改动 |
|---|---|
| `src/server/misc-search/repository.js:88-103` | 新增 `openBatchForContinue()`（closed→open，未决行不动）与 `progressOf()`（`counts` + `canContinue`，唯一计数点）；`listBatches():84` 改用它 |
| `src/server/misc-search/advance.js:13-27` | 依赖由 `requireOpenBatch` 换 `resumeBatch`；`limit` 校验前移，非法 limit 不会先改批次状态 |
| `src/server/wiring/misc-search.js:29-31,70` | 注入 `resumeBatch`；`read()` 交出 `progressOf()` 的 `canContinue` |
| `src/web/misc-search/page-restore.js:1-7` | 删掉前端自带的 `UNDECIDED` 计数，只按 `canContinue` 选最近可继续批次 |
| `src/web/misc-search/MiscSearchPage.vue:21` | 「继续反查」禁用条件改为 `!data.canContinue`；「关闭批次」仍按 `status!=='open'` |

新增用例：

| 文件 | 条数 | 覆盖 |
|---|---|---|
| `tests/unit/misc-search/526-continue-batch.test.js` | 6 | 仓库层续批、可继续判定、未决证据不动、不存在批次、同根复用/新建边界 |
| `tests/unit/web/526-misc-search-continue.test.js` | 3 | 恢复目标只读 `canContinue`、按钮禁用条件、继续只调 `advanceBatch` |
| `tests/integration/misc-search/526-batch-continue.test.js` | 3 | 真实 SQLite 跨对象重开推进、失败原因/检查点保留、真实 HTTP 200 |

## 8 要求 4：逐条自证不违反最高要求第 2—5 项

**第 2 项 模块化（四子条 + 20 KB）**

- 依赖接口：页面→`page-restore`/`misc-search-api` 只认导出函数；`advance.js` 只认注入的
  `resumeBatch` 等函数签名，不 import `repository.js`；`repository.js` 不 import 任何上层。
  `wiring/misc-search.js` 是唯一装配点，仍只有六个端点面。
- 单一职责：`repository.js` 仍只回答「020 两张表怎么读写」；新增的 `progressOf` 回答的是
  「这批还剩什么」——移走它，`listBatches`／`read`／页面恢复选择一起失效，共灭。`advance.js` 仍只
  回答「这一次推进问不问、问谁、怎么回写」；`page-restore.js` 缩到只剩排序，不再兼任计数。
- 组合优先：零新增 `extends`；`resumeBatch` 是函数注入，不是继承或覆写。
- 状态纪律：`progressOf` 是纯计算，无模块级可变状态；`openBatchForContinue` 的写只落在既有表行上。
  `node tools/export-contract.mjs` 快照（`artifacts/B05/m5/build/contract-snapshot.json`）
  `stateHolders: []`，未新增 `@state-holder`；seq 526 归属已含 r4 三个新用例文件：

```
$ node -e "JSON.parse(fs.readFileSync('artifacts/B05/m5/build/contract-snapshot.json'))['seqTests']['526']"
["tests/integration/misc-search/526-batch-continue.test.js",
 "tests/integration/misc-search/526-batch-persist.test.js",
 "tests/integration/misc-search/526-batch-reopen.test.js",
 "tests/integration/misc-search/526-create-routes-wiring.test.js",
 "tests/unit/misc-search/526-continue-batch.test.js",
 "tests/unit/misc-search/526-persist-undecided.test.js",
 "tests/unit/web/526-close-reload.test.js",
 "tests/unit/web/526-misc-search-continue.test.js",
 "tests/unit/web/526-misc-search-page-restore.test.js"]
```
- 20 KB：`COUNT=0`（§6.3）；新增最大件 8194 B。

**第 3 项 禁止补丁套补丁**

- 「还能不能继续」只有 `repository.progressOf()` 一处产出；页面不再自带 `UNDECIDED` 数组（r3 遗留的
  第二份判定已删除，不是叠一层）。「继续在哪一批」只有 `openBatchForContinue()` 一处写。
- 没有兼容层／旁路：`requireOpenBatch` 原样保留给三个写回入口，`advance` 换成 `resumeBatch` 是
  入口语义的正名，不是在新层里绕过旧层。

**第 4 项 禁止给不存在的东西加判定**

- `canContinue` 有真实消费者：`page-restore.js:6`（恢复选择）与 `MiscSearchPage.vue:21`（按钮禁用），
  两处都在生产路径上；`verify-readers` 无新增 TEST_ONLY／ZERO_READER。
- 没有新增公开端点、没有「以后可能」的回退分支；`openBatchForContinue` 的 `status==='open'` 早返回
  是幂等保护，不是不可达分支（`createBatch` 复用与页面重复点击都会走到）。
- 没有对上层已保证的不变量重复校验：页面不再校验「未决计数>0」，`limit` 校验只留在 `advance.js`。

**第 5 项 留下良好的修改空间**

- 同一事实单点：未决集合只在 `repository.js:9` 定义一次（前端那份已删）；`canContinue` 只算一次。
- 小改动不扩散：本次只动 5 个源文件、共约 40 行；新增能力集中在 `openBatchForContinue` +
  `progressOf` 两个方法，后续要改「什么算未决」只需改 `UNDECIDED` 一处。
