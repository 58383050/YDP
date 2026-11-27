# B05 M5 施工整改 r41（FAIL-1 ＋ 补 gate）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。
派单：B05 M5 施工整改 r41；缺陷来源 `artifacts/B05/review-m5/B05M5-build-first-r31.md` §4。

## §1 结论

B05_M5_FIX_G: 本批交付状态不在此行赋值——现行值与归属的唯一赋值点＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节。

- R41-01 失败写入路径：红态复现 `Provided value cannot be bound to SQLite parameter 9.`，绿态 4/4 用例通过，失败行真实落库并可经生产读面读回。
- R41-02 `listPairFailures`：交付状态不在本行赋值，见 `artifacts/B05/evidence/receipts.md`「M5 缺口」节（原文与反证见 §3）；`verify-readers.mjs` PASS。
- 补 gate：定向 279/279、全量 1393 pass / 0 fail / 1 skip、`CODE_COUNT=0`、四校验器全 PASS。

## §2 R41-01 确定性终点失败写入路径（红→绿）

### 2.1 红态（先于任何产品代码改动）

命令：`node --test tests/unit/similarity/683-pair-failure.test.js`

```text
✖ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
  AssertionError [ERR_ASSERTION]: 实际抛出：Provided value cannot be bound to SQLite parameter 9.
  + 'ERR_INVALID_ARG_TYPE' - 'cover_unavailable'
✖ 683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛
  + TypeError: Provided value cannot be bound to SQLite parameter 9.
  +     at run (src/server/similarity/pair-store.js:22:49)
  +     at savePairFact (src/server/similarity/pair-store.js:26:5)
  +     at Object.recordPairFailure (src/server/similarity/pair-store.js:74:7)
  +     at Object.ensure (src/server/similarity/executor.js:33:22)
ℹ tests 4 / pass 2 / fail 2
```

两条失败用例分别命中 `executor.js:22`（`cover_unavailable`）与 `executor.js:33`（`undecodable`）两个终点；
错误在 `recordPairFailure` 内部、`ensure` 抛出分类错误之前发生，所以调用方拿到的是 SQLite 绑定错误而不是
`cover_unavailable`／原解码错误——与一审 r31 §4.2 探针逐字一致。

### 2.2 根因

`pair-store.js:24—45` 的 INSERT 显式 11 列，第 9 列为 `pair_origin`，绑定值是 `pair.pairOrigin`（`:44`）；
`017_similarity.sql:36` 声明 `pair_origin TEXT NOT NULL CHECK (pair_origin IN ('new','reused','admission'))`。
`executor.js:22`／`:33` 构造的失败事实是 `{ artistId, roundId, ...pair, reason }`，不含 `pairOrigin`，
于是 `undefined` 绑定到 NOT NULL 列被拒。写点本身只有一处（`recordPairFailure`），坏的是调用方漏传必填列。

### 2.3 口径核对（`m5-plan.md` 原文）

- `:96`：`savePairFact({ artistId, roundId, workId, pageKey, peerWorkId, peerPageKey, pairResult, pairState, pairOrigin })`
- `:98`：「`pairOrigin ∈ {'new','reused','admission'}`；`pairState ∈ {'completed','failed'}`；……failed 仅由 SIM/EXEC 在确定性终点落账（`recordPairFailure({ artistId, roundId, 页对键, reason })`，`:115`）」
- `:167`：「确定性终点失败（`'unavailable'`／解码失败）→ `repository.recordPairFailure`（同一 017 相似对行的 `state='failed'`＋`reason`……）后原样重抛」

`:98` 的简写签名只列页对身份＋`reason`，但同一段与 `:96` 都要求该行 `pairOrigin` 取三值之一，`:167` 又明确
失败行是「同一 017 相似对行」。即：失败行必须带 `pairOrigin`，其唯一来源是 `ensure` 已持有的 `origin`
（`executor.js:10`，默认 `'new'`；`admission.js:32` 传 `'admission'`，`runner.js:73` 传 `'new'`）。
不是口径冲突，是行契约的必填列在简写签名里被省略。

### 2.4 改法（一处承载）

`src/server/similarity/executor.js` 两处终点把既有 `origin` 作为 `pairOrigin` 传入：

- `:22` `repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' });`
- `:33` `repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'undecodable' });`

`recordPairFailure` 保持纯转发（`pair-store.js:73—75`），不新增第二份 `'new'` 默认值——默认值只存在于
`ensure` 签名一处（最高要求 5：同一事实只一处表示）。未新增代码内校验：NOT NULL／CHECK 由 017 承担（最高要求 4）。

### 2.5 绿态

命令：`node --test tests/unit/similarity/683-pair-failure.test.js`

```text
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
✔ 683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛
✔ 683 cover_pending：在途不落事实、不改写旧行
✔ 683 失败行不阻塞重试：同键成功后退回 completed
ℹ tests 4 / pass 4 / fail 0
```

读回证据（用例名＋断言位置）：

- `tests/unit/similarity/683-pair-failure.test.js:41`：`ensure` 拒以 `cover_unavailable`；`listPairFacts(roundId)`
  返回 1 行 `pairState='failed'`／`pairOrigin='new'`／`pairResult=null`；`similarity_pair.reason='cover_unavailable'`；
  `getCompletedPairFact` 返回 `null`（failed 不算 completed 命中）。
- `tests/unit/similarity/683-pair-failure.test.js:60`：`undecodable` 原错误对象原样重抛（`assert.equal(error, boom)`），
  行 `pairOrigin='admission'`（证 `origin` 由调用方决定、未硬编码 `'new'`）、`reason='undecodable'`。
- `tests/unit/similarity/683-pair-failure.test.js:77`：`cover_pending` 不落任何行（计划 `:167`「`'pending'`／未分类抛错不落事实」）。
- `tests/unit/similarity/683-pair-failure.test.js:85`：同键后续成功更新为 `completed`，行数仍 1（计划 `:98`「后续成功同键更新为 completed」）。

## §3 R41-02 `listPairFailures` 交付状态（只引用账目，不在此节赋值）

### 3.1 原文

`m5-plan.md:95`：

> `listPairFailures({ workIds, necessaryPairs }) -> [{ workId, pageKey, peerWorkId, peerPageKey, reason }]`＝给定作品集合内的终态失败行（仅 `state='failed'`，且同一次查询内联过滤：页对键 ∈ `necessaryPairs`＝本次传入的该组当前必要页对集合——无临时映射、不二次查询；**唯一消费方＝gates 的【例外资格】(c)②形态 2**——解码确定性的在案表示……经组合根注入，不深引用本模块……）

### 3.2 反证（实测）

```text
$ rg -c "listPairFailures" src tests      -> 0 命中（exit=1，r41 时点；r42-2 落地后见 §3.3）
$ rg -c "partialReleaseEligible" src tests -> 0 命中（exit=1）
$ node -e "import('./src/server/crawl/gates.js').then(m=>console.log(Object.keys(m)))"
  -> gates exports: createGates
$ Select-String src/server/crawl/gates.js -Pattern "^export"
  -> 9:export function createGates({ repository, clock }) {      （仅此一个导出）
```

`gates.js` 现有六个方法 `submitCandidate`／`markScanComplete`／`applySimilarity`／`releaseSet`／`pendingSet`／
`routeDiscovery`，没有 `partialReleaseEligible`，也没有注入任何页对失败读面。M5 seq 表（`m5-plan.md:11—40`）
的 30 行＝124、125、675—689、751—761、1041、1068，不含 gates／636／637；`src/server/crawl/**` 也不在本单
可写范围（派单 §4 允许写仅 similarity 域、wiring、similarity 测试与本报告）。

### 3.3 处置：交付状态与归属只在账目登记，本节不重述

本批 `listPairFailures` 的现行交付状态、未交付段与 `@B04` 归属，唯一赋值点是
`artifacts/B05/evidence/receipts.md`「M5 缺口」节；本节只保留 r41 时点的判断依据，不再陈述现行值。

r41 时点的事实：`m5-plan.md:95` 指定的唯一消费方（gates 例外资格 (c)② 形态 2）不存在，因此判「不新增」——
用一个测试当消费者只是把「无人读」装饰成「有人读」，不构成生产消费方。判据单点仍为 `m5-plan.md:566`，
签名与 `necessaryPairs` 内联过滤按 `:95`，不在代码里留第二套失败事实源。

本批失败落账没有读能力缺口：生产读面 `listPairFacts(roundId)`（`repository.js:35` 注入
`ports.runner.listPairFacts`，消费方 `runner.js:37`）能读回 `pair_state='failed'` 行、`pairOrigin`
与 `reason`（§2.5 在真实表上读回；r45 起 `COLUMNS` 含 `reason`）。`listPairFailures` 特有的
「`necessaryPairs` 同查询内联过滤」只在 gates 资格判定时才有意义，随消费方同批接入才不会形成第二套失败事实源。

`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1210`（末行原文）。

## §4 gate 数据

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向（similarity＋waterfall 的 unit／integration） | `node --test "tests/unit/similarity/**/*.test.js" "tests/integration/similarity/**/*.test.js" "tests/unit/waterfall/**/*.test.js" "tests/integration/waterfall/**/*.test.js"` | `tests 279 / pass 279 / fail 0 / skipped 0`，`duration_ms 10599.88` |
| 全量 | `node --test --test-timeout=60000` | `tests 1394 / pass 1393 / fail 0 / skipped 1`，`duration_ms 35543.20`（无挂起，未触发超时） |
| 体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000`，代码后缀过滤 | `CODE_COUNT=0`；`ALL_COUNT=2`＝`pinyin-table.json` 266981／`tag-cn.json` 388749（登记数据，不在 pre-commit 后缀内，`PLAYBOOK.md:373`） |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05`（未实现 41／已实现 66／待依赖 15／待填 30／不涉及 1） |
| 校验器 4 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1210` |

本单未跑 Playwright／e2e、未跑 `npm run build`／`npm test`（派单明令禁止）。

## §5 五项自证（逐条）

1. **功能完整**：本单负责的失败写入路径有红→绿可运行证据（§2.1／§2.5，用例 `683-pair-failure.test.js:41/60/77/85`），
   覆盖 `cover_unavailable`／`undecodable`／`cover_pending`／失败后成功四个分支；写点与读回均在真实迁移库上实测。
   本批 `listPairFailures` 的未交付段与归属不在本节赋值，见 `artifacts/B05/evidence/receipts.md`
   「M5 缺口」节；本单不是静默跳过（相关用例与红→绿证据见 §2）。
2. **模块化**：改动只在 SIM/EXEC 内，`executor` 仍只依赖注入的 `repository` 三函数（不深引用 pair-store 内部、
   不读内部字段）；失败事实的持久化仍唯一归 `pair-store.savePairFact`（单一职责，移走页对事实则写读一起失效）；
   无 `extends`；无新增模块级可变状态（`origin` 是参数，`recordPairFailure` 仍是纯转发）。
3. **禁止补丁套补丁**：失败行的 `pairOrigin` 来源唯一＝`ensure` 的 `origin`；未新增覆写、旁路或兼容层，
   `recordPairFailure`／`savePairFact` 仍是唯一权威写点。
4. **禁止给不存在的东西加判定**：未新增校验、不可达分支或回退；`pair_origin` 的 NOT NULL／CHECK 只由 017 承担；
   `listPairFailures` 店侧函数（r42-2）已落地，但其唯一生产消费方（gates 例外资格 (c)② 条件③）随 `@B04` 接入；
   真库用例只把「无人读」装饰成「有人读」，不构成生产消费方，故该读面的生产消费路径仍挂 `@B04`（见 §1）。
5. **必须留下良好的修改空间**：同一事实只一处表示——`origin` 默认值只在 `ensure` 签名，失败行形状只经既有
   `savePairFact` 列式写入；后续改失败分类只动 `executor.js:22/33` 的 `reason` 与计划 `:98` 登记，
   不需要在两个模块各改一份默认值。新文件 4738 B，`executor.js` 1993→2033 B，均 < 20 KB。

## §6 改动清单

| 文件 | 改动 | 字节 |
|---|---|---|
| `src/server/similarity/executor.js` | `:22`／`:33` 两处 `recordPairFailure` 调用补 `pairOrigin: origin` | 1993→2033 |
| `tests/unit/similarity/683-pair-failure.test.js` | 新增 4 条用例（失败落账＋读回／原样重抛＋origin／pending 不落账／失败后成功更新） | 4738（新增） |
| `artifacts/B05/m5/build/report-r41.md` | 本报告 | 新增 |

未触碰 `src/server/misc-search/**`、`src/web/misc-search/**`、`tests/**/misc-search/**`；未触碰 `src/server/crawl/**`。

> r47 追加（2026-11-23）：§2.4 与 §3.3 中「店侧函数已落地／唯一生产消费方随 @B04 接入／真库用例装饰」诸句为 r41 时点的历史记录；r45 后现行交付状态唯一赋值点＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节。
> r48 追加（2026-11-23，S20-1 扩面；r49 更正章号）：本文件 §5「五项自证」第 4 条（`:152—154`）中「`listPairFailures` 店侧函数（r42-2）已落地／唯一生产消费方随 `@B04` 接入／真库用例只把『无人读』装饰成『有人读』／生产消费路径仍挂 `@B04`」为 r41 时点的历史记录，r45 起已被取代（店侧不再公开该键）；现行交付状态唯一赋值点＝`artifacts/B05/evidence/receipts.md`「M5 缺口」节（`:34`、`:38`）。本文件其余仍以现在时描述该键的句子按实测章号列于下，同按 r41 时点读取，一律以该节为准：§2.1（标题 `:16`）`:24`、`:33`、`:35`；§2.3（标题 `:44`）`:48`；§2.4（标题 `:55`）`:60`；§2.5（标题 `:65`）`:71`、`:82—83`；§3.1（标题 `:89`）`:93`；§3.3（标题 `:111`）`:117`、`:122—123`；§5（标题 `:141`）`:156`。
> r48 追加（2026-11-23，r46 事实；r49 更正章号）：§2.1（`:33`、`:35`）、§2.3（`:48`）、§2.4（`:60`）、§2.5（`:71`、`:82—83`）、§5（`:156`）把「解码失败」当作落账终点或写点的表述已被 r46 撤销（`comparator.js` 不再造 `undecodable`；`executor.js` 只保留 `cover_unavailable` 一个确定性终点，写点 `executor.js:23`，比对抛错属在途、不落账）。原文保留作历史，不作现行依据。
> r49 追加（2026-11-23）：§5 `:156—157` 的维护指引「后续改失败分类只动 `executor.js:22/33` 的 `reason` 与计划 `:98` 登记」所指写点已随 r46 收敛为唯一一处——现行 `executor.js:23` 的 `reason: 'cover_unavailable'`；`executor.js:33` 仍在（内容为 `return fact;`，与 `reason` 无关），`reason` 无第二处取值。该指引按 r41 时点读取，不得据其定位现行代码。
