# B05 M5 整改 r10-b06：测试专用产品公开面（二审全量 r3 阻断 6）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」），见 §6 逐条自证。

> 状态摘要：本单范围内（`wiring/similarity.js`／删 `foundation.js`／689 测试）**全部绿**，
> 变异红两项已复现并还原。但 `node --test` 全量 **未达 fail 0**：1085 tests／1077 pass／**7 fail**，
> 7 红全在派单「只写四文件」之外的 4 个测试文件，已实测归因于本次删面（§7-A），**需主控另派整改单**。

## 1. 被删公开面清单（每项给「谁在读」的原证据）

| # | 公开面 | 原位置 | 谁在读（改前） | 处置 |
|---|---|---|---|---|
| 1 | `createWaterfallFoundation` | `src/server/waterfall/foundation.js:7`（整文件） | 唯一读者 `tests/integration/similarity/689-http-sse-contract.test.js:7,50`；`rg -n "createWaterfallFoundation" src` 改前命中 **0**（生产零读者） | **整文件删除** |
| 2 | `createSimilarityDomain(...)` 返回的 `repository` | `src/server/wiring/similarity.js`（原 `return { repository, read, runner, admission, executor, drive }`，含 `!coverProvider` 分支） | 生产：**零**（`main.js` 只取 `read`／`drive`，见 §1.1）。测试：689 + 681/683/684 四文件 | 从返回值删除 |
| 3 | 同上 `runner` | 同上 | 生产：**零**。测试：683/684 | 从返回值删除 |
| 4 | 同上 `admission` | 同上 | 生产：**零**。测试：683（仅断言 `null`） | 从返回值删除 |
| 5 | 同上 `executor` | 同上 | 生产：**零**。测试：681 | 从返回值删除 |

### 1.1 「生产零读者」的当前代码依据

`src/server/main.js`（未改）对相似域实例的全部取值只有两处面：

```
src/server/main.js:219:  similarityRead: () => similarityDomain.read,
src/server/main.js:239:  onRoundClosed: (roundId) => similarityDomain.drive.onRoundClosed(roundId),
src/server/main.js:322:  similarityDrive: similarityDomain.drive,
src/server/main.js:358:    .then(() => similarityDomain.drive.resume())
```

`rg -n "similarityDomain\.(read|drive|runner|admission|executor|repository)" src/server/main.js src/server/http/routes.js`
只回上述 4 行（全部是 `read`／`drive`），无 `runner`／`admission`／`executor`／`repository` 命中。

### 1.2 为什么「@B06 会读它」给不出当前代码依据 → 删

按派单「若某个成员确实会被 @B06 直接消费，必须给出当前代码依据；给不出就删」逐项查：

- `executor`／`runner`／`admission`：@B06 封面供货的真实接缝是**入参** `coverProvider`（`src/server/wiring/similarity.js:15`），
  不是返回对象成员。@B06 落封面只需往 `createSimilarityDomain({ coverProvider })` 注入，不读这三个实例。
- `repository`：@B06 需要的瀑布流只读面经**入参** `waterfallFoundation`（`src/server/main.js:227`
  `{ repository: waterfallDomain.repository, orderProjection: waterfallDomain.orderProjection }`）注入，
  即相似域**消费**瀑布流仓库，而非把相似域仓库交出去。
- 抓取链 `pairs.similarity` 接缝（`src/server/crawl/engine.js:93`）当前由 `src/server/wiring/crawl-engine.js:29`
  以 `{ ok:false, reason:'cover_provider_pending' }` 固定返回，未接相似域任何实例——现有代码没有读点。

结论：四项均无可指认的当前消费接缝，按第 4 项删除；@B06 就位时按其真实需求（`coverProvider` 注入）落码，
不预置「以后可能被读」的公开面。

## 2. 测试改接后的入口

`tests/integration/similarity/689-http-sse-contract.test.js` 改后只用两个生产面：

- 入口装配（与组合根同型）：`createWaterfallDomain({ …, similarityRead: () => similarity.read })`（延迟取值，两域构造序不敏感）
  → `createSimilarityDomain({ …, waterfallFoundation: { repository: waterfall.repository, orderProjection: waterfall.orderProjection } })`
  （`tests/integration/similarity/689-http-sse-contract.test.js:83`）。
- 驱动：`similarity.drive.onEntry()`（`:121`）——生产进页驱动同一入口（`GET /api/waterfall` 调用它），
  不再直调 `runner.startForSelection`／`runPending`。
- 读面断言：`GET /api/waterfall/similarity/round`（`:122`）与 `GET /api/waterfall`（`:153`）；
  簇身份取域读面自身（`latestFact.clusters[0].id`，`:151,156`），不再经 `repository.startRound/completeRound` 直写。
- 簇由**真实执行链**判出：两条已发布作品 + 同字节封面 → `metricsOfPair` → `comparePair` → `match` → 物化簇，
  不经仓库直写。

### 2.1 原证据链依赖哪个被删公开面（红态说明）

- 原 `foundation.js` 唯一作用是「`createWaterfallDomain` 的两个面投影」，被删后该 import 直接不可解析。
  `node -e "import('./src/server/waterfall/foundation.js')…"` → `ERR_CODE=ERR_MODULE_NOT_FOUND`。
- 原测试另用 `similarity.repository.startRound/completeRound` 直写一条假簇来断言 `clusterId`——
  这就是「为测试在产品里留导出」的路径；改后改由真实执行链产簇。

## 3. 红态（原证据链依赖哪个被删公开面）

交付顺序为「先改测试、再删面」；`foundation.js` 是测试专用模块，删它不会让**改后**的 689 红
（改后 689 不再 import 它），所以红态的证据取自「旧证据链的读法」——把旧断言原样套到改后的产品返回上：

```
$ node -e "…createSimilarityDomain({ coverProvider: null, … }) 后 Object.keys(d) 与 'runner' in d"
keys=read,drive
runner in d = false

$ node -e "…assert.strictEqual(d.runner, null)   # 683 原断言形态"
RED: Expected values to be strictly equal:
RED: actual=undefined expected=null
```

即：旧链依赖的是「域返回 `runner`／`admission`／`executor`／`repository`」这一产品公开面；
该面删除后，旧读法一律拿到 `undefined`（§7 的 4 个文件 7 条红即此形态）。
另一条旧链依赖 `createWaterfallFoundation`，删除后直接不可解析：

```
$ node -e "import('./src/server/waterfall/foundation.js')…"
ERR_CODE=ERR_MODULE_NOT_FOUND
ERR_MSG=Cannot find module '…\src\server\waterfall\foundation.js'
```

（改测试过程中的两处自查笔误见 §7-C，均未进入最终候选。）

## 4. 绿态（实际输出）

```
$ node --test tests/integration/similarity/689-http-sse-contract.test.js
✔ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情 (311.9484ms)
✔ 689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次 (0.7578ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

校验器：

```
$ node tools/verify-readers.mjs      → PASS ZERO-READER keys=1094
$ node tools/verify-batch-plan.mjs   → PASS V1–V7
$ node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
```

`rg -n "createWaterfallFoundation" src tests` → 命中 **0**（rc=1，无输出）。

单文件体积：`src/tests` 内 `>20000 B` 只剩两份登记数据 `pinyin-table.json`(266981)／`tag-cn.json`(388749)，
均非 `.js` 类；本次改动的 `similarity.js`=3017 B、`689-…test.js`=10529 B。

## 5. 变异红（两项，贴红行）

### 5.1 拆掉 `read` 装配

`src/server/wiring/similarity.js:26` 临时改为 `const read = null;`

```
$ node --test tests/integration/similarity/689-http-sse-contract.test.js
✖ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情 (5241.5889ms)
  AssertionError [ERR_ASSERTION]: 进页驱动必须把轮推进到完成，实得 [{"kind":"similarity-started",…},{"kind":"similarity-complete",…}]
    at TestContext.<anonymous> (…/689-http-sse-contract.test.js:126:10)
ℹ pass 1  fail 1
```

### 5.2 拆掉 `drive.onEntry` 的真实推进

`return { read, drive: { ...drive, onEntry() {} } };`

```
$ node --test tests/integration/similarity/689-http-sse-contract.test.js
✖ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情 (5227.0339ms)
  AssertionError [ERR_ASSERTION]: 进页驱动必须把轮推进到完成，实得 []
    at TestContext.<anonymous> (…/689-http-sse-contract.test.js:126:10)
ℹ pass 1  fail 1
```

两项变异均已还原，还原后 `node --check` 通过、§4 绿态复现。

## 6. 五项自证（逐条回答 2—5 项）

**第 2 项 模块化**
- 依赖单向：测试 → 组合根（`wiring/similarity.js`）→ 域内（`similarity/*`）；未新增反向 import，未新增 `extends`。
- 接口依赖：测试只用 `read`／`drive` 两个导出面，不深引用域内部实例；生产 `main.js` 同面（§1.1）。
- 单一职责：`similarity.js` 只做相似域装配并交出两个生产面；删掉 `repository`／`runner`／`admission`／`executor`
  后，移走「相似域装配」该文件全部输出一起失效（共灭），无「还…还…」。
- 状态纪律：`similarity.js` 无 `@state-holder`、无模块级可变状态；`inFlight` 在 `runner.js` 内为函数局部。
- 20 KB：改动文件 3017 B／10529 B，均 < 20000 B。

**第 3 项 禁止补丁套补丁**
- 没有新增旁路／兼容层／覆写。`foundation.js` 是「`createWaterfallDomain` 的面投影」这一第二套事实，
  直接删除而非包一层；`main.js` 早已内联同一投影（`:227`），不存在第二实现。
- 测试不再自建簇，改走唯一执行链（`metricsOfPair`→`comparePair`→物化），无第二套判定。

**第 4 项 禁止给不存在的东西加判定、校验**
- 本次正是删除零生产读者的公开面（§1）；`verify-readers` 由改前 `keys=1104` → 改后 `keys=1094`，
  说明产出面净减 10 个键。
- 未为测试在产品里新增任何导出或钩子；测试所需的封面字节走既有 `coverProvider` 注入接缝。
- 未写不可达分支、未加「以后可能」的回退。

**第 5 项 必须留下良好的修改空间**
- 删面后 `similarity.js` 的返回形状与 `main.js` 实际取值一一对应（`read`／`drive`），同一事实只有一处表示；
  @B06 就位只需注入 `coverProvider`，不必改返回形状。
- 小改动面：本次只动 3 个文件（1 删、1 收面、1 测试改接），`main.js`／`repository.js`／`runner.js` 未动。

## 7. 未完成项与阻断（必须由主控裁决）

**A. `node --test` 全量未达 fail 0 —— 7 条红，全部落在派单「只写四文件」之外的 4 个测试文件。**

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1085  pass 1077  fail 7  skipped 1
```

红点（改后实测）：

| 测试文件 | 失败用例 | 读的被删成员 |
|---|---|---|
| `tests/unit/similarity/681-comparator-production.test.js:19` | 681 生产注入… | `domain.executor`（:48）→ `undefined` |
| `tests/unit/similarity/683-runner-null.test.js:7` | 683 未就位不构造… | `domain.runner`／`domain.admission`（:19-20）→ `undefined` |
| `tests/unit/similarity/684-artist-settle.test.js:16` | 684/686 同轮他画师… | `domain.runner`（:49） |
| `tests/integration/similarity/684-round-complete-once.test.js:92,104,113` | 684/686 6/4/5 张卡、686 重启路径 | `domain.runner`／`domain.repository` |

**归因实验（已实测）**：临时把 `similarity.js` 返回值恢复成旧形状（6 成员）后，这 4 个文件 `8 tests / pass 8 / fail 0`；
再改回 `{ read, drive }` 即复现 7 红。故 7 红**完全由本次删面引起**，不是既有故障。

这 4 个文件不在本单可写范围（派单硬约束「只写 4 个文件」），且它们自身同样属「测试读产品内部实例」的同一缺陷
（`runner`／`executor`／`repository` 直读）。**需要主控另派一张同型整改单**把它们改接到
`read`／`drive`／真实 HTTP 入口（与 689 同法）：
- `681` 可改走 `coverProvider` 注入 + 真实 HTTP／`drive` 链落账；
- `683` 改断言 `read` 面在 `coverProvider=null` 时的可用性与 `drive` 空转（无 `runner` 字段可断言）；
- `684` 两文件改走 `drive.onEntry()` + `read.getLatestRound()`。

在本单范围内**不能**通过恢复旧返回值来「变绿」——那正是本单要删的公开面（第 4 项）。

**B. 一处已登记的存量注释失准（不在可写范围，未改）**：`src/server/waterfall/domain.js:4` 仍写
「`foundation.js` 只是本函数的面投影」，该文件已删。属事实性过时注释，建议并入下次 `domain.js` 改动一并更正
（本单未改 `domain.js`，以守写入范围）。

**C. 自查记录**：改测试初版有两处笔误已就地修正——`waterfall` 变量重名（与 `domain` 形参冲突）、
`'c1'` 硬编码簇 id（真实物化 id 会自增，改为取 `latestFact.clusters[0].id`）。二者均在提交前由测试实跑发现，
未进入最终候选。

## 8. 交付文件

- 删：`src/server/waterfall/foundation.js`
- 改：`src/server/wiring/similarity.js`（返回 `{ read, drive }`；`:29` 与 `:62`）
- 改：`tests/integration/similarity/689-http-sse-contract.test.js`（改接真实入口；`:83,121-126,151-157`）
- 本报告
