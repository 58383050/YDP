# B05 M5 施工 · 一审增量 r32（r41 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝一审 r31 §4 FAIL-1；施工记录 `artifacts/B05/m5/build/report-r41.md` 只作定位线索。

## §1 结论

B05M5_BUILD_REVIEW: PASS 4 / FAIL 1

计数口径＝派单五问：①FAIL-1 闭合＝PASS；②`listPairFailures` 处置＝**FAIL**；③新缺陷＝PASS；
④结构四条＝PASS；⑤gate＝PASS。按五项最高要求折算为 3／2：第 1、5 项同因 FAIL-2 不成立（§7）。

- **FAIL-1 闭合**（红→绿两态独立复现；两条终点都真实落库、可读回，`pairOrigin` 取调用方真实值，§3）。
- **`listPairFailures` 的处置：本席判不成立**（FAIL-2，§4）。不是因为它「必须在 M5 实现」——归属确实
  在两份账之间不一致（`m5-plan.md:740` 说 gates 由 M5 追加，`:567` 与 `BATCH_PLAN.csv:637—638` 又记
  GM-325 为 B04）。FAIL 落在**登记本身没有发生**：`m5-plan.md:857` 指定的唯一载体
  `artifacts/B05/evidence/receipts.md`「M5 缺口」节**不存在**，`report-r41.md` 只有 `@Bxx` 占位字面、
  无具体批次指针；且结论行 `DONE 3 / PARTIAL 0`（`:8`）与 `:144`「未交付项仅 `listPairFailures`」
  **互相矛盾**。未交付项无归属 ⇒ 收口判据第一段③不成立；同一事实两处冲突 ⇒ 要求 5 不成立。
- **新缺陷 I1／I3：无新增阻断**（§5）。`origin` 三条来源全落在 017 CHECK 的三值内，无第四条路径。
- **结构四条全量重判通过**（§6）；gate 全绿（§8）；五项最高要求逐条表态见 §7（1、5 不成立）。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测，全量） | 与冻结 |
|---|---:|---|---|
| `similarity/admission.js` | 1616 | `84E130A146E0C29EA3720EB99C47ACACE1A641013383D9F6E0D7A97107F2F93D` | 一致 |
| `similarity/cluster.js` | 6501 | `807C48F187414DB315295F0EB574173CAF702B8B98786EBAD616FA2778349481` | 一致 |
| `similarity/cluster-store.js` | 3789 | `D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2` | 一致 |
| `similarity/commit.js` | 1810 | `A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9` | 一致 |
| `similarity/comparator.js` | 7268 | `FB152E6C6078E47E39188CD4CD6425AF8F1744F1FCCC120C4A663DC1F0617164` | 一致 |
| `similarity/drive.js` | 1142 | `6F63ED2DA9B56692A95076EE1DB2108FC39497A1C568A364C66FC52E914A4304` | 一致 |
| `similarity/executor.js` | 2033 | `0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591` | 一致 |
| `similarity/pairing.js` | 3771 | `433FDCEC487384EA62854DF1BD4B18AA1327ED5CC5CC6CFACA3712B5F832FB43` | 一致 |
| `similarity/pair-store.js` | 3117 | `7D211D9290641733B75685AA8600B57F61686F55D764DD130B2049364F37E98D` | 一致 |
| `similarity/read.js` | 642 | `AC831A9D797C1BBE343F202364B739D8A3DD162BD73FAE849B196C8A9EB7A495` | 一致 |
| `similarity/repository.js` | 2110 | `361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF` | 一致 |
| `similarity/round-store.js` | 6910 | `6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F` | 一致 |
| `similarity/round-view.js` | 929 | `25CE4F3E818238E8525873DBCF59CCAAD9C1CE37B1FDD25B628B8A3F12126C22` | 一致 |
| `similarity/runner.js` | 7657 | `5F6A1A88BF725D982222FDBE8858D6E025620BFF08EE3851067925CFCE33B01A` | 一致 |
| `wiring/similarity.js` | 3579 | `3244B25261B7F2F712D058FC67E96242F6BB4AEB6F248B05386AFB9142B23040` | 一致 |
| `tests/unit/similarity/683-pair-failure.test.js` | 4738 | `A689AABBF9A4733F0A3CEF418CD226D212E910ABA94445FB474645108A0A03F9` | 一致 |

十六件全量 SHA-256 与冻结表逐字符相等；审核期间无漂移。I4 通过。

## §3 FAIL-1 闭合（红→绿）

### 3.1 改动面（实读）

`executor.js:22` 与 `:33` 两处 `recordPairFailure` 调用各补 `pairOrigin: origin`；`pair-store.js:73—75`
仍是纯转发，未改（3117 B 与冻结一致）。`origin` 的默认值仍只在 `ensure` 签名（`:10`），单一表示。

### 3.2 红态独立复现（`D:\tmp\b05m5-r32\redstate.mjs`）

把 `executor.js` 复制成变异副本并删掉两处 `pairOrigin: origin, `（与 r31 候选逐字一致），
同一探针跑「变异副本 vs 当前 HEAD」：

```text
{"label":"r31-candidate(no pairOrigin)",
 "coverUnavailable":{"thrown":"ERR_INVALID_ARG_TYPE: Provided value cannot be bound to SQLite parameter 9.","rows":[]},
 "undecodable":{"thrown":"ERR_INVALID_ARG_TYPE: Provided value cannot be bound to SQLite parameter 9.","rows":[]}}
{"label":"current(HEAD)",
 "coverUnavailable":{"thrown":"cover_unavailable: cover_unavailable","rows":["failed/new"]},
 "undecodable":{"thrown":"undecodable: decode failed","rows":["failed/new"]}}
EXIT=0
```

变异态两条终点都抛 SQLite 绑定错误且零行落库；当前态两条终点都抛**各自的分类错误**并各落一行
`failed/new`。红→绿成立，且红态失败点与 r31 原文一致（不是换了别的错）。

### 3.3 绿态：真实迁移库上的落库与读回

`node --test --test-timeout=30000 tests/unit/similarity/683-pair-failure.test.js` → `tests 4 / pass 4 / fail 0`，`EXIT=0`：

```text
✔ 683 cover_unavailable 终点：失败行落库（state failed／origin new／reason）并能读回
✔ 683 undecodable 终点：失败行按调用方 origin 落库，原错误原样重抛
✔ 683 cover_pending：在途不落事实、不改写旧行
✔ 683 失败行不阻塞重试：同键成功后退回 completed
ℹ pass 4  ℹ fail 0
```

四个用例、七条关键断言逐条对上本单要求：

| 要求 | 证据（用例断言） |
|---|---|
| `pair_state='failed'` | `683-pair-failure.test.js:53` `rows[0].pairState === 'failed'`（经 `stores.pairs.listPairFacts(roundId)` 读回） |
| `pair_origin` 取调用方真实值、非硬编码 | `:54` 默认路径读回 `'new'`；`:74` 传 `origin: 'admission'` 读回 `'admission'`——同一条 INSERT 两种来源各验一次，排除写死 |
| `cover_unavailable` 终点 | `:49` 抛 `code='cover_unavailable'`；`:57—58` 直查 `similarity_pair.reason` 得 `'cover_unavailable'` |
| `undecodable` 终点 | `:69` 原错误对象原样重抛（`error === boom`，未被落账替换）；`:75—76` 直查 `reason='undecodable'` |
| 失败行不算 completed | `:59` `getCompletedPairFact(PAIR) === null` |
| 在途不落账 | `:84` `listPairFacts(roundId)` 深等于 `[]` |
| 失败不阻塞重试 | `:87` 同键成功后退回 `completed` |

我另外用 `D:\tmp\b05m5-r32\redstate.mjs` 独立复跑过（不依赖本用例）：变异态零行、当前态两终点各一行 `failed/new`（§3.2）。
即用例与探针两条独立路径同结论，`pairOrigin` 确由调用方传入而非写死。

FAIL-1 **闭合**。

## §4 FAIL-2：`listPairFailures` 的欠账登记**实际未发生**

施工方处置（`report-r41.md:113—117`）：唯一消费方在 gates、gates 属 `src/server/crawl/**`，
故不新增导出、登记欠账。本席**不否认「登记欠账」这条路线**（AGENTS.md 收口判据第一段③原文：
未交付项「列入本批欠账清单并写去向」，且「未交付项清零不是收口条件」）。
FAIL 落在**登记本身没有发生**，以及结论行与自述互相矛盾。

### 4.1 归属事实：两份账不一致，我不据此要求「必须在 M5 实现」

| 出处 | 原文要点 | 指向 |
|---|---|---|
| `m5-plan.md:95` | `listPairFailures(...)` 定义在 **SIM/REPO** 接口段（`src/server/similarity/`） | 函数定义方＝M5 目录 |
| `m5-plan.md:740` | 「`src/server/crawl/gates.js` … **M5 追加** `advancePartialRelease`」 | gates 追加方＝M5 |
| `m5-plan.md:567` | 「部分发布推进（**GM-325 协作点，B04 生命周期接缝**）」 | GM-325＝B04 |
| `ledger/BATCH_PLAN.csv:637—638` | `636,GM-324,…,B04`／`637,GM-325,…,B04` | 批归属＝B04 |

计划自己一处分给 M5、一处分给 B04；批次表两行都记 B04。**归属未定，但这不影响本单结论**——
因为无论归 M5 还是 B04，「未交付项必须有归属」都要落实；施工方既没实现，也没把归属写实。

### 4.2 「登记欠账」方向可接受，但本单的登记不成立

`m5-plan.md:857` 原文：唯一写入路径＝`artifacts/B05/evidence/receipts.md` **新增「M5 缺口」节**（唯一载体）。
实读该文件标题层级：

```text
$ rg -n "^#" artifacts/B05/evidence/receipts.md
1:# B05 evidence/receipts.md — 登记与跨批三列（M1 段）
5:## seq 644（登记：来源缺上传日期不建新排序机制）
14:## seq 1034（跟随 646/647/673 ＋「保存图片≠瀑布流新增作品」登记核对）
23:## 跨批登记（M1 段无新增三列项）
```

**没有「M5 缺口」节**，唯一指定载体未被写入。`report-r41.md` 里 `@B` 只命中两处，且都是占位字面：

```text
117:该依赖作为本单唯一未交付项登记在 §1 与 §5，供批次表写 `@Bxx` 归属…
144:   未交付项仅 `listPairFailures`（§3.3，消费方 gates 未实现，需写 `@Bxx` 归属）…
```

`@Bxx` 是模板字面，不是指向 `@B04`／`@B06` 的实值；`ledger/SCHEDULE.md` 侧也没有该行的登记。
施工报告也不是 `:857` 指定的载体。**结论：未交付项的归属＝零**，第一段③不成立。

### 4.3 结论行与自述矛盾（最高要求 5：同一事实不得两处冲突）

- `report-r41.md:8` 结论行：`B05_M5_FIX_G: DONE 3 / PARTIAL 0`；
- `report-r41.md:144` 同一文件：`未交付项仅 listPairFailures`。

有未交付项就不可能是 `PARTIAL 0`。同一事实（本单是否全部完成）在同一个文件里出现两个互斥表示，
施工自述因此不能作为「已闭合」的依据，也不能支撑 `PARTIAL 0`。

### 4.4 `verify-readers` PASS 不能担保该问题

`tools/verify-readers.mjs:145`（`topLevelReturns`）＋`:202`（`collectFromExpr`）统计的是
**导出函数返回值对象字面量的键**（哪些键无人读），末行在 `:316` 打印 `keys=<n>`。
`listPairFailures` 的问题是**函数名本身零读者**，该工具对它天然无感。
`PASS ZERO-READER keys=1210` 与「`listPairFailures` 的去向是否登记」是两条不相交的判据，不能互相担保。

### 4.5 闭合所需（二者择一，均需真实写盘）

1. **真登记**：在 `artifacts/B05/evidence/receipts.md` 建「M5 缺口」节，写明 `listPairFailures` 未交付＋
   `depends=@B04`（或 `@B06`，按主控裁定）＋去向＝gates `(c)②条件③`；同时把 `report-r41.md:8` 改为 `PARTIAL 1`。
2. **本批落地**：`pair-store.js` 增 `listPairFailures({ workIds, necessaryPairs })`＋`ports` 增键＋真库用例
   （红→绿：落 `undecodable` 行后，仅在 `workIds` 内且页对键 ∈ `necessaryPairs` 的行被返回）。

当前状态（未实现、未登记、且自报 `PARTIAL 0`）两条都不满足 → **FAIL-2 成立**。

## §5 新缺陷 I1／I3

### 5.1 I1 改动完备性：`origin` 的全部来源都在 017 CHECK 三值内

`017_similarity.sql:36` 原文 `pair_origin TEXT NOT NULL CHECK (pair_origin IN ('new','reused','admission'))`。
`ensure` 的 `origin` 注入点全树只有三处调用（`rg -n "\.ensure\(" src --glob '!**/executor.js'` → 2 命中）：

| 来源 | 位置 | 值 | 在 CHECK 内 |
|---|---|---|---|
| `ensure` 默认参数 | `executor.js:10` | `'new'` | 是 |
| runner 推进 | `runner.js:73` | `'new'` | 是 |
| admission 相似 | `admission.js:32` | `'admission'` | 是 |
| `admission.js:12` 转发 | 转发 `context`，不自造值 | 由上游三值之一 | 是（无新值） |

`'reused'` 三值之一当前无写入方，但它是 017 表**已存在的**合法枚举，不是本批新增路径——本批没有引入
第四条来源，也没有把非法值送进 CHECK。I1 通过（消费方 `pair-store` 的 11 列 INSERT 已跟上，
`executor.js:22`／`:33`／`:37` 三处 `pairOrigin: origin` 齐）。

### 5.2 I3 消费端反证：端口键与真实调用面 3/3 对齐

`repository.js:22—26` 的 `ports.executor` 只有三键。反查 executor 全部 `repository.` 调用：

```text
$ rg -n "repository\." src/server/similarity/executor.js
11:  const existing = repository.getCompletedPairFact(pair);
22:  repository.recordPairFailure({...});
33:  repository.recordPairFailure({...});
38:  repository.savePairFact(fact);
```

四个调用点、三个不同函数名，**全部在端口内**；没有「拿到窄端口却按旧宽面调用」的残留。
`pair-store.js` 仍是唯一写者（`rg -n "recordPairFailure" src` → 定义 `pair-store.js:73`、端口转发 `repository.js:24`、
调用 `executor.js:22`／`:33`），无第二实现、无旁路。I3 通过。

### 5.3 本轮是否引入新阻断

无。相对 r31 只多了 `pairOrigin: origin` 三处与 `683` 用例；`executor.js` 的导出面、注入面、事件面均未变
（仍 `createPairExecutor({ repository, metricsOfPair, comparePair, factsOf })`，仍 `ensure`＋`subscribePairCompleted`）。
`wiring/similarity.js` 未改（3579 B 冻结一致），`ports` 形状未变，故不存在装配错位。

唯一「新」问题是 §4 的 FAIL-2，但它是 **r31 已存在的义务段缺口被本轮自述掩盖**，不是本轮代码引入的回归。

## §6 结构四条（全量重判）

### 6.1 依赖接口不依赖实现

| 模块 | 拿到什么 | 是否只用导出签名 |
|---|---|---|
| `executor.js` | 注入的 `{ repository, metricsOfPair, comparePair, factsOf }` | 零 `import`（文件内无 import 行），只调注入函数 |
| `runner.js` | `ports.runner` 十键 | 只调十键，无深引用 |
| `read.js` | `{ rounds, clusters, view }` | 只调各自导出函数 |
| `commit.js` | `{ db, rounds, clusters }` | 只调导出函数，SQL 只碰自己两张表 |
| `pair-store.js` | `db` ＋ `pairing.js` 导出 | 无跨域内部路径 |

`rg -n "from '\.\./" src/server/similarity` 只命中三处，且全部指向**下层公共设施**而非兄弟模块内部：
`round-store.js:5`、`pair-store.js:4`、`commit.js:5` 各一行 `import { withTransaction } from '../db.js'`。
`../db.js` 是持久化底座导出的签名（与 `wiring` 同层被所有店共用），不是「深引用对方内部路径」；
没有任何模块 import 兄弟店文件。`cluster.js` 仍零 import。
**通过**。

### 6.2 单一职责（逐个回答「移走该问题，哪些输出一起失效」）

| 模块 | 归属问题 | 移走后一起失效的输出 |
|---|---|---|
| `round-store.js` | 相似轮的持久化 | `startRound`／`readRunningRound`／`expandRunningRound`／`getRoundById`／`getLatestRound`／`getLatestCompletedRound`／`listCompletedRoundsAfter`／`listRunningRounds`／`markCompleted` 九函数全灭；页对/簇/提交不受影响（r30 §3.2 双向反证已实测） |
| `cluster-store.js` | 簇持久化 | `replaceClusters`／`listClusters` 两函数全灭；删簇两表后轮与页对侧照常（r30 §3.2 D1） |
| `pair-store.js` | 页对事实持久化 | 五个页对函数全灭；删 `similarity_pair` 后簇读面照常（r30 §3.2 D2） |
| `commit.js` | 轮/簇联合提交 | `materializeRunningClusters`／`completeRound` 全灭；无 SQL 直写 |
| `round-view.js` | 对外读的轮事实必须携带簇投影（一个问题） | `getRoundById`／`getLatestRound`／`listCompletedRoundsAfter` 三函数全灭——三者共用唯一 `withClusters`（`:6—8`），没有绕开投影的直转输出 |
| `read.js` | 读面装配 | 五函数；不含判定，只转发 |
| `executor.js` | 单页对比较与失败落账 | `ensure`／`subscribePairCompleted`；无轮/簇职责 |

`recordPairFailure` 落在 `pair-store`（页对事实的终态行），与 `savePairFact` 同属「一个页对只有一份事实」这一个问题，
不构成「还…还…顺手…」。**通过**。

### 6.3 组合优先于继承

`rg -n "extends " src/server/similarity src/server/wiring/similarity.js` → 0 命中。全部为 `create*(deps)` 工厂＋
对象字面量装配（`repository.js:13—42`、`wiring/similarity.js`）。**通过**。

### 6.4 状态纪律

- `rg -n "^(let|var) " src/server/similarity` → 0 命中（无模块级可变状态）。
- `node tools/export-contract.mjs --out D:/tmp/b05m5-r32/contract.json` → `SNAPSHOT modules=264 seq=34/30 missing=2 state=0`；
  全仓 `stateHolders=0`，即本域无 `@state-holder` 持有者，登记清单与代码一致（不是「有状态未登记」）。
- `executor.js:5` 的 `listeners` 是工厂闭包内的每实例状态，随实例生灭，不是模块级全局；且唯一写方就是同文件的
  `subscribePairCompleted`，无外部读写。**通过**。

四项全量重判：**接口依赖 PASS／单一职责 PASS／组合优先 PASS／状态纪律 PASS**。

## §7 五条最高要求逐条表态（M5 30 seq；124／125 不涉及）

| # | 要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整 | **FAIL** | 683 的失败分类义务段本轮只落了**写点**（§3 红→绿，4/4）；读面 `listPairFailures`（`m5-plan.md:95`）未交付且**未按 `:857` 登记**，`report-r41.md:8` 却报 `PARTIAL 0` → 未交付项无归属，第一段③不成立（§4） |
| 2 | 模块化 | PASS | 四子条全量重判通过（§6）；`pair-store`／`round-store`／`cluster-store` 三店边界由删表反证（r30 §3.2）；文件体积全在 20 KB 内（§8） |
| 3 | 禁止补丁套补丁 | PASS | `recordPairFailure` 仍只有一条权威实现（`pair-store.js:73`），修法是「补齐调用方入参」而非新增旁路层；无覆写、无迁移修补（§5.1 三处 `pairOrigin: origin`） |
| 4 | 禁止给不存在的东西加判定 | PASS | 本轮未新增无调用方公开面（`listPairFailures` 仍缺席）；`ports.executor` 三键与真实调用面 3/3（§5.2）；无不可达分支新增 |
| 5 | 必须留下良好的修改空间 | **FAIL** | ①同一事实两种互斥表示：`report-r41.md:8` `PARTIAL 0` vs `:144`「未交付项仅 `listPairFailures`」；②失败分类的写点（`pair-store.js:73`）与读面（`m5-plan.md:95`）的归属分散在两份账、且未在唯一载体登记（§4.2／§4.3） |

第 2、3、4 项通过；第 1、5 项因 §4 的同一原因不成立。**审核结论按「五项同时成立」为 FAIL。**

## §8 gate

全部命令今日实跑（工作树未改；`D:\tmp\b05m5-r32\` 存放日志与探针，收官自清）。

| 项 | 命令 | 末行／结果 | 退出码 |
|---|---|---|---|
| 全量 | `node --test --test-timeout=30000` | `tests 1394 / pass 1393 / fail 0 / skipped 1 / duration_ms 33513.4` | `0` |
| 定向 | `node --test` 95 文件（`tests/{unit,integration}/{similarity,waterfall}`） | `tests 279 / pass 279 / fail 0 / skipped 0` | `0` |
| 定向（单文件） | `node --test tests/unit/similarity/683-pair-failure.test.js` | `pass 4 / fail 0` | `0` |
| 体积（钩子口径 11 后缀） | `Get-ChildItem src,tests -Recurse -File` 过滤 `>20000` | `COUNT=0` | — |
| 体积（全文件） | 同上不过滤后缀 | 2 件，均 JSON：`pinyin-table.json` 266981、`tag-cn.json` 388749（不在钩子范围） | — |
| 关键文件 | — | `pairing=3771`／`executor=2033`／`similarity-session=19297` | — |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | `0` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | `0` |
| 校验器 3 | `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`（未实现 41／已实现 66／待依赖 15／待填 30／不涉及 1） | `0` |
| 校验器 4 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1210` | `0` |

**关于 `--test-timeout`**：本席此前一次**不带** timeout 的全量运行在 exec 会话中长时间无返回（约 25 分钟），
未定位到具体测试文件；加 `--test-timeout=30000` 后 33.7 s 正常完成、0 fail、无任何 timeout 命中。
本次带 timeout 的运行可复现为绿，故「无 timeout 时长挂」**不列 FAIL**，但如实登记在此备查。

全量中未出现 `misc-search`／`src/web/misc-search` 相关失败（该目录 17:30—18:33 被 B09 改动，按派单不计本单阻断）。

## §9 观察项（不阻断，供主控登记）

1. **`listPairFailures` 的批归属需主控裁定**：`m5-plan.md:740`（M5 追加 gates）与 `BATCH_PLAN.csv:637—638`（GM-325→B04）
   互相矛盾。本席只报信号，不改归属——但无论归谁，§4 的登记缺口都必须补。
2. **`advancePartialRelease`／`partialReleaseEligible`／`cover-state.js` 三项均不存在**
   （`rg` 0 命中；`m5-plan.md:722` 列的 `src/server/similarity/cover-state.js` 未建）。若主控认定这些属 B05 M5，
   则 §4 的缺口比单个读面更大；若属 B04，请在批次表写明并向 B04 收口记录挂账。
3. **`verify-readers` 的覆盖盲区**：只查返回对象键，查不到「函数名零读者」。建议后续在工具侧登记为已知边界，
   不要再用它的 PASS 代替「零读者公开面」判定（本轮已按此口径处理，未据此给结论）。
4. **`verify-readers` 输出含一行 `TEST_ONLY createStreamHandlers.waterfall-changed … src=0 tests=1`**：
   仅测试在读的键，工具仍判 PASS。属既有状况、非本轮引入，记录备查。
5. **`executor.js` 的 `listeners` 是闭包内每实例集合**（`:5`），随 `createPairExecutor` 实例生灭；
   不算模块级可变状态，`stateHolders=0` 与代码一致。若后续有人把它提到模块顶层，需补 `@state-holder` 登记。

---

**审核范围声明**：本单只判 r41 增量（`executor.js`＋`683-pair-failure.test.js`）及其对既有行为的反向影响；
r31 之前的 PASS 结论沿用，但 §6 四子条为全量重判、§7 五项为逐条重判，不是沿用旧结论。
