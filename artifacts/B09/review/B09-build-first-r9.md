# B09 施工一审增量 r9（一审会话续轮）

只判 r8 的唯一阻断 N5（「要不要再问」两份权威）及其回归、结构四条、五项最高要求与 gate。

## §0 审核对象与指纹

审核对象＝工作树当前 B09 面（seq 522—526），只判 r8 §1 的唯一阻断 N5 及本轮回归。

被测改动＝`report-b09-remediation-r7b.md` §六「冻结表」所列 4 件。实测字节＋SHA-256 四行逐字一致：

| 文件 | 字节 | SHA-256（实测） | 与 r7b 表 |
|---|---:|---|---|
| `src/server/misc-search/advance-plan.js` | 1554 | `F260F386D2205ECD4045FE2FFFB1947F8751A8EAC56CE3D8DEDDE7366B6F8600` | 一致 |
| `src/server/misc-search/repository.js` | 10427 | `C0070DDE81B9B83D6CC482AC817CD7DC56D8B20BE0CF5B21890078A0E79451EE` | 一致 |
| `src/server/wiring/misc-search.js` | 4762 | `09D4D951A5BFE840B72862E72ED53094605AC176C0F26229980917ACBB485A15` | 一致 |
| `tests/integration/misc-search/526-query-authority.test.js` | 6026 | `B939FDC63D18C8CB0524E8D7BC4BC9E36274D7295725630A949B18380484F266` | 一致 |

未改 6 件实测字节与 r7b「未改」清单一致；其中两件的 SHA 同时等于 r8 §0 冻结值，可排除代偿改动：

```text
advance.js 3440 BA9C690A..CD0CF1 | restore-plan.js 978 D176E41F..3E62ED
view.js 2687 DB22BF6B..C34DB9B  | routes.js 1858 B642CCDB..2AFD04DC7
page-restore.js 528 E6AC855E..8A03AAB | MiscSearchPage.vue 9683 8576EEF7..96C0B83
```

（`restore-plan.js`／`page-restore.js` 的 SHA 与 r8 §0 冻结表逐字相同，说明恢复侧未被顺手改。）

## §1 判定点逐条实测

### 1.1 N5 闭合性：`needsQuery` 是否已从 src／tests 消失

```text
$ rg -n "needsQuery" src tests
（无输出）  exit=1
$ rg -n "hasAwaitingWork" src tests
（无输出）  exit=1
```

`planQuery` 全树命中只有三处生产代码，其余全是用例：

```text
src/server/misc-search/advance-plan.js:18  export function planQuery({ image, currentSha256 })
src/server/misc-search/advance.js:33       推进四路分流
src/server/misc-search/repository.js:112   canContinue 投影
tests/...（526-restore-plan / 526-persist-undecided / 526-query-authority）
```

旧判定未以别名或转发形式保留（`needsQuery` 在 `src` 与 `tests` 均零命中），`hasAwaitingWork` 亦已删除。
**判定：闭合。**

### 1.2 UI 与服务端同源

取值链路（逐跳，均为实测行号）：

```text
MiscSearchPage.vue:21   :disabled="busy || data === null || !data.canContinue"
  → misc-search-api.js:35  readBatch(batchId)  GET /api/misc-search/batches/:id
  → routes.js:26-28        handler → miscSearch.read({ batchId })
  → wiring/misc-search.js:66-76  read() 交 ...repository.progressOf(batch.id)
  → repository.js:107-118  canContinue = rows.some(row => planQuery({...}).action === 'query')
```

「继续反查」点击走 `misc-search-api.js:27 advanceBatch` → `routes.js:18-23` → `wiring:61-63` → `advance.js:33`，
与上面读面调用同一个 `planQuery`。前端没有第二套判定：`rg -n "canContinue" src/web` 只命中
`MiscSearchPage.vue:21`（绑定）与 `page-restore.js:3`（注释），`page-restore.js:6` 只消费 `canRestore`。

探针同屏对照（§1.4）：`drift.uiDisabled=false` ↔ `processed=1`；`missing.absentUiDisabled=true` ↔ `processed=0`；
18 格矩阵中 `uiDisabled` 与 `processed>0` 全部互补。**判定：同源，闭合。**

### 1.3 注入面无回退

`currentSha256Of` 全树只有一个消费点 `repository.js:114`（`rg -n "currentSha256Of" src` 的 `src` 侧命中仅
`repository.js:33` 形参解构与 `:114` 调用）；构造签名为 `{ clock = Date.now, currentSha256Of }`，没有默认实现。

漏注入实测（`D:/tmp/b09-r9/probe.mjs`，只传 `clock`）：

```text
inject.progressOfWithoutHasher {"name":"TypeError","message":"currentSha256Of is not a function"}
inject.createBatchReuseWithoutHasher {"name":"TypeError","message":"currentSha256Of is not a function"}
```

两条入口（读面 `progressOf`、同根复用 `createBatch` 的既有 open 分支）都当场抛错，没有「漏注入给默认答案」的分支。
**判定：闭合。**

### 1.4 反例复现（内容漂移／`failed(file_missing)` 恢复）

探针用真实 SQLite 文件：`srcdb.close()` 后换 `new DatabaseSync(dbPath)` 与新域对象；目录里 `a.png` 由 `v1` 覆写为 `v2`。

```text
drift.firstAdvance   {"processed":1,"counts":{"no_match":1,...}}          ← 先推进成 no_match
drift.close          {"removed":0,"remaining":1,"batchKept":true}
drift.beforeClose    canContinue=false                                    ← 关闭前：没活
drift.readAfterReopen{"status":"closed","canContinue":true,"canRestore":true,"counts":{"no_match":1,...}}
drift.uiDisabled     false
drift.advance        {"processed":1,"counts":{"verified":1,"no_match":0,...}}
drift.after          canContinue=false canRestore=false
drift.SAME_CONCLUSION true   listEq true
```

`failed(file_missing)` 场景（删文件推进 → 关批 → 恢复同字节 → 换新库对象）：

```text
missing.absentAdvance {"processed":0,"counts":{"failed":1,...}}   absentRead canContinue=false
missing.absentUiDisabled true
missing.backRead     {"status":"closed","canContinue":true,"canRestore":false}
missing.backUiDisabled false
missing.advance      {"processed":1,"counts":{"verified":1,...}}
missing.SAME_CONCLUSION true true
```

再做 6 状态 × 3 条件（`pending`／`verified`／`no_match`／`conflict`／`failed(重试)`／`failed(file_missing)`；
文件「同字节／改字节／缺失」）共 18 格，逐格断言 `read().canContinue === (advance().processed > 0)`：

```text
matrix.ALL_CONSISTENT true cells 18
  仅列关键格：
  no_match + changed        canContinue=true  processed=1
  conflict + same           canContinue=false processed=0
  failed_retry + same       canContinue=true  processed=1（原文「待重试」）
  failed_missing + same     canContinue=true  processed=1（文件回来即可重判）
  verified + absent         canContinue=false processed=0（如实落 failed(file_missing)）
```

**删除反证**（I3）：在 `D:/tmp/b09-r9/mut` 副本里把 `progressOf` 的投影改回旧的按状态判定
（`rows.some(row => row.status==='pending' || row.status==='failed')`），不动其他任何文件：

```text
node --test ... 526-query-authority.test.js   →  ℹ tests 4 / pass 1 / fail 3   exit=1
probe（同口径，ROOT 指向副本）               →  drift.SAME_CONCLUSION false
                                              matrix {"state":"no_match","condition":"changed",
                                                     canContinue":false,"processed":1,"consistent":false}
                                              matrix.ALL_CONSISTENT false cells 18
```

即：新用例与新探针对「读面／推进面分家」是敏感的，红→绿可复现。**判定：闭合。**

### 1.5 回归面

```text
$ node --test --test-timeout=60000 "tests/unit/misc-search/*.test.js" "tests/integration/misc-search/*.test.js"
ℹ tests 84 / pass 84 / fail 0 / cancelled 0 / skipped 0      exit=0

$ node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1347 / pass 1346 / fail 0 / cancelled 0 / skipped 1 / todo 0   exit=0（33.0s）
```

全量无 `similarity`／`waterfall` 面失败，无需按 B05 归属登记。体积机检（11 扩展名，`src`＋`tests`）：

```text
CODE_COUNT=0
CODE_MAX=19992 tests/e2e/waterfall/waterfall.spec.js   （非 B09，本轮未改）
B09 最大：19912 tests/integration/misc-search/526-batch-persist.test.js（见 §3 O6）
```

### 1.6 五项最高要求逐条表态

1. **功能完整**：522—526 均有可运行证据——84 条 misc-search 用例全绿（§1.5），另有 18 格状态矩阵与两条跨对象
   重开探针（§1.4）。本轮针对的是 seq 526 的 G-CAND-547 第 3 段「继续查询时遵守 G543 顺序和 G544 确认即停」：
   `advance` 仍按 `orderForAdvance` 顺序、由 `planQuery` 决定问不问，确认即停由 `search-image.js` 保持，未被本轮触碰。
   **PASS。**
2. **模块化**：
   - *依赖接口不依赖实现*：`repository.js` 只 import `../db.js`、`../errors.js`、`./advance-plan.js`、`./restore-plan.js`，
     不 import `fs`、不 import wiring／HTTP／web；`planQuery` 只认 `{image, currentSha256}` 签名，指纹由组合根
     `wiring/misc-search.js:28` 注入。`rg -n "from '.*web/" src/server/misc-search src/server/wiring/misc-search.js` 零命中。
     **PASS。**
   - *单一职责（派单指定问句）*：移走 `planQuery` 后一起失效的是——`advance.js:33-51` 的 `skip`／`missing`／
     `query(reset)` 四路分流、`repository.js:112` 的 `canContinue`、由其派生的 `listBatches` 的 `canContinue` 字段
     （`repository.js:89`）与同根复用（`repository.js:49`）。**不受影响**的是 `restore-plan.js` 的 `canRestore`
     （另一个问题）与 `advance-plan.js:12-15` 的 `orderForAdvance`（排序问题）。即：`planQuery` 是「此刻要不要再问」
     的唯一权威，四个消费点共灭。**PASS**（两处候选信号见 §3 O1／O2，按存量两段制登记，不阻断本轮）。
   - *组合优先于继承*：本轮新增的是函数注入（`currentSha256Of`），无新 `extends`；`rg -n "\bextends\b" src` 唯一命中
     `src/server/library/rename-undo.js:6`（存量，非 B09）。**PASS。**
   - *状态纪律*：`@state-holder` 零命中；归属快照 `stateHolders: []`；`AWAITING_QUERY`（`advance-plan.js:9`）是只读
     `Set` 常量，非状态持有者；新逻辑仍为纯函数（`planQuery` 不碰外部）。**PASS。**
   - *20 KB*：`CODE_COUNT=0`（§1.5）。**PASS。**
3. **禁止补丁套补丁**：`needsQuery` 是删除而非保留转发／别名，`hasAwaitingWork` 一并删除；「要不要再问」只剩
   `advance-plan.js:18` 一份实现，无覆写、无兼容层、无后置迁移。**PASS。**
4. **禁止给不存在的东西加判定**：本轮净删两个导出，未新增公开面；`currentSha256Of` 唯一消费点且无默认回退
   （§1.3 实测 TypeError）；未发现不可达分支。`failed` 一律重试是原文「被限流/网络失败待重试」的义务，非「以后可能」。
   **PASS。**
5. **必须留下良好的修改空间**：「此刻要不要再问」现在只改一处（`advance-plan.js:18-23`），「当前内容」只有一处来源
   （`wiring:28`）；读面、推进面、同根复用不再各表一次。**唯一残余**是 `closed_at` 一列两语义与 `sessionGeneration`
   缺省参数（§3 O3／O4），均为 r8 已登记的存量观察，本轮未新增、不影响可运行结论。**PASS（带存量观察）。**

## §2 缺陷

无阻断缺陷。r8 的 N5（「要不要再问」两份权威、读面与推进面结论相反）已闭合：单一权威 `planQuery`、
读面／推进面／同根复用同源（§1.1—1.4），红→绿与删除反证均可复现（§1.4）。

## §3 观察

非阻断，按存量两段制登记；均非本轮改动新增（O5 除外，属既有恢复侧设计）。

- **O1 · 单一职责候选（`advance-plan.js`）**：该文件同时导出 `orderForAdvance`（访问顺序）与 `planQuery`（问不问）。
  共灭问答：移走「问不问」→ `orderForAdvance` 仍被 `advance.js:32` 使用而存活；移走「顺序」→ `planQuery` 存活。
  严格口径下是两个问句同文件。1554 B 纯函数、无状态，拆分收益小；交整改审逐项判。
- **O2 · 单一职责候选（`repository.js`）**：文件承载「批次/逐图持久化」＋「进度读面投影（`progressOf`）」。
  共灭问答：移走持久化 → `progressOf` 一起失效（需行数据）；移走进度投影 → 持久化存活（不对称）。
  另：`progressOf` 现在逐图读全文件算 sha256，`read()` 与 `listBatches()` 每次调用都重算。实测 200×100 KB（20 MB）
  热缓存 `read()` 2.6 ms、`list()` 1.6 ms（≈7.6 GB/s，页缓存命中）；冷盘或数千张原图的批次会明显变慢，需在
  恢复入口观察实际耗时。
- **O3 · 一列两语义（`closed_at`）**：`closeBatch` 把它写成「单调世代」（`repository.js:209-211`），`getBatch`／
  `listBatches` 又把它当「关闭时刻」对外（open 时给 `null`，`repository.js:77,88`），`openBatchForContinue` 拿原始行值
  当 `sessionGeneration`（`repository.js:99`）。同一事实两处表示，r8 O4 未收。
- **O4 · 缺省参数 `sessionGeneration = null`**：`requireWritable`／`resetForNewContent`／`saveVerified`／`saveUndecided`
  都留了缺省（`repository.js:142,165,177,188`）。生产路径恒由 `advance` 显式提供，缺省只服务直连用例，属公开面候选
  （r8 O2 未收）。
- **O5 · 多批次未决只恢复最新一条**：`page-restore.js:6` 取「最近且 `canRestore`」的单个批次；若同目录先有一批
  `closed` 留未决、用户再「开始反查」开出新批次，旧批次在新批次仍有待恢复行期间不出现在页面上（新批次收尾删除后
  会重新可见，非永久丢失）。非本轮引入，登记备查。
- **O6 · 两个贴近上限的文件**：`tests/integration/misc-search/526-batch-persist.test.js` 19912 B（距 20 KB 仅 88 B）、
  `tests/e2e/waterfall/waterfall.spec.js` 19992 B（非 B09）。此后任何加行都会破线，须按功能边界先拆。
- **O7 · B09 无 `fill.json`**：`verify-batch-table B09` → `SKIP T6 无 fill.json`、`统计：（待填） 5`，末行仍 PASS；
  按 2026-11-17 裁定随 M 收口用施工报告对照表回填。

## §4 操作披露

- 探针：`D:/tmp/b09-r9/probe.mjs`、`probe-mut.mjs`；变异副本 `D:/tmp/b09-r9/mut`（内含指向工作树 `node_modules` 的
  Junction，结束已删除）。工作树除本报告外零写入。
- 归属快照写到 `D:/tmp/b09-r9/contract.json`（未使用默认 `artifacts/B05/...` 输出）。
- 未跑 e2e／`npm test`／`npm run build`／`git status`／`git diff`。

B09_BUILD_REVIEW: PASS 6 / FAIL 0
