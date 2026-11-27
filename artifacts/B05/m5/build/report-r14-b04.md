# B05 M5 整改报告 r14-b04：重排事实回归「轮级全流」单一权威，删除文档级比较机制

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，本单派单原文同）。
来源：二审 r7 `artifacts/B05/review-m5/B05M5-build-second-r7.md` 的 R7-01／R7-02／R7-03（同一根因）。

## ① 改法逐文件

### 1.1 `src/web/waterfall/similarity-session.js`（11878 B）

| 位置 | 改法 |
|---|---|
| `:6–8` | 头注释改为「`reordered`＝本轮整条画师瀑布流是否真的重排，由服务端完成时唯一算出（runner 的 `reorderedBy`，落 `similarity_round.reordered`）；前端只透传本轮事实，不自行比较任何可见序」。 |
| `:9–10` | 删 `import { orderChanged } from './card-sequence.js';`（现 `:9–10` 是 model/api 两个 import）。 |
| `:12–19` | 构造形参删 `sequenceOf`，现只剩 `fetchRound／fetchSince／storage／selectedArtists／subscribeSelectionChanged／notify`。 |
| `:20–25` | 删 `const baselines = new Map()`、`let sequenceProvider = sequenceOf` 两行；会话实例态只剩游标、已消费轮、待办完成、重试槽与重试定时器。 |
| `:151–153` | `consumeCompletion` 的四行前后比较（`before/after/reordered/baselines.delete`）换成 `const reordered = fact.reordered === true;`（`:152`），`detail` 其余字段不变（`:153`），位置仍在 `await applyToViewers()` 成功与范围复核之后。 |
| `:208–216` | `handleWaterfallEvent` 删 `similarity-started` 基线分支，未知事件直接 `return flushChain`（`similarity-complete` 分支未动）。 |
| `:242–261` | 导出面删 `provideSequence(read)`，现只余 `start／stop／handleWaterfallEvent／subscribeApplied`。 |

`rg -n "baselines|sequenceProvider|orderChanged|provideSequence" src/web/waterfall/similarity-session.js` → 0 命中。

### 1.2 `src/web/waterfall/WaterfallPage.vue`（19472 B，≤ 20000）

- `:167–173` `mounted()`：删 `:169` 的 `this.$similarity?.provideSequence?.(() => this.items)` 及其上方注释；
  `onColumnsChanged` 与 `subscribeApplied` 两处注册保持原样（现 `:168–172`）。
- `:174–177` `beforeDestroy()`：删 `:179` 的 `this.$similarity?.provideSequence?.(null)`；两处 `off*` 注销保持原样。
- `:288–292` `applySimilarityCompletion()` 未动（完成一律回顶、返回刷新真实结果）。

### 1.3 注释指向（只改注释，无行为）

| 文件:行 | 原表述 | 现表述 |
|---|---|---|
| `src/server/waterfall/snapshot.js:9–10` | 「该文档是否重排」由页面在 `similarity-started` 取基线、完成后比较，见 `web/waterfall/card-sequence.js` | 「是否重排」不属于冻结视图，是画师整条瀑布流的轮级事实，由 runner 完成时唯一算出并落 `similarity_round.reordered`，读面见 `similarity/repository.js`；本文件不持、不比较任何序列 |
| `src/server/wiring/similarity.js:54` | 「文档级可见序由各快照自己比较」 | 「唯一事实；前端只透传，不自行比较可见序」 |
| `src/server/waterfall/view.js:55` | 「是否重排由快照比较该文档自己的前后键序」 | 「是否重排不是本视图的事实（轮级归 runner）」 |

后两处是 `rg -n "文档级|该文档.*重排|前后键序"` 扫出的同批残留（同一被删机制的其他表述点），
只改注释，不改代码；不改则报告与代码不符，属同一事实两处表示（最高要求 5）。

### 1.4 删除 `src/web/waterfall/card-sequence.js`

删除前 `rg -n "card-sequence|cardKey|sequenceOf|orderChanged" src` 的命中只剩本文件自身、会话 import、
`snapshot.js` 注释与 `src/server/similarity/{cluster,runner}.js`（服务端权威实现，不同模块）。
删除后：

```
PS> rg -n "card-sequence|cardKey|sequenceOf|provideSequence" src
(no output, exit 1)
PS> rg -n "orderChanged" src/web
(no output, exit 1)
PS> rg -n "orderChanged" src
src\server\similarity\runner.js:3 / :8 / :81
src\server\similarity\cluster.js:128
```

`orderChanged` 只剩服务端 `similarity/cluster.js` 的单一实现与唯一生产调用方 `runner.js`（本单禁改）。

### 1.5 用例（红 → 绿，seq 前缀文件名）

| 文件 | 处理 | 覆盖 |
|---|---|---|
| `tests/unit/web/689-card-sequence.test.js` | 删除 | 被测文件已删 |
| `tests/unit/web/689-document-reorder.test.js` | 重写（5 例） | 轮级 true／轮级 false＋「会话无 `provideSequence`」／两轮并发（轮 1 核证挂起、轮 2 先完成）／丢响应重试只发一次／事实缺 `reordered` → false |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 重写（2 例） | 视图回调零参数；载荷取本轮事实 true／false／`null`／`undefined` → false |
| `tests/unit/waterfall/similarity-session.test.js` | 改注入（4 例） | 去掉 `sequenceOf`，`fetchRound` 返回带 `reordered` 的事实；断言意图不变 |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | 新增（1 例） | R7-02 原始复现：真库真 HTTP 播种 41 卡全序不变，`GET /api/waterfall` 第 1 页 → `/page` 第 2 页 `[41]` → `/refresh` 回第 1 页 `[1…40]`，会话（连旧接线形状的 `sequenceOf` 读面也一并注入）通知 `reordered=false` |

`689-reorder-ignore-page` 的取舍：没有起浏览器，但**没有**退化成「只断言 `provideSequence` 不存在」——
页片用的是真 `GET /api/waterfall`／`/page`／`/refresh` 三份真实响应，轮事实用生产写面
`repository.startRound`＋`completeRound`（`decide` 判 false，与 runner 无簇无换序时同源）落库。
为证明该用例真的钉住 R7-02，在仓外副本把会话恢复成 r13 接线（`baselines`＋`sequenceOf` 前后比较）复跑：

```
✖ 689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false
  AssertionError [ERR_ASSERTION]: 页片从第 2 页回第 1 页不是重排：必须取本轮事实 false
  true !== false        ← 旧接线把回顶当成重排
```

runner → 事实这一段的红绿由既有 `tests/unit/similarity/688-order-change.test.js`（全序变化 true／未变 false／
派生键变化不算重排）与 `689-reordered-strict.test.js` 承担，本单未改服务端。

## ② 红态实跑（改产品代码之前）

```
PS> node --test tests/unit/web/689-document-reorder.test.js tests/unit/waterfall/689-reorder-fact.test.js tests/unit/waterfall/similarity-session.test.js
✔ 689 视图回调收到零个参数（重排旗标不下发视图）
✖ 689 通知载荷 reordered 取本轮事实：true/false/缺省→false
✖ 688 同一轮只消费一次（SSE 与补取两路同过一登记）
✔ 689/1041 reordered 只影响通知文本语义（payload 载荷一致）
✔ 1068 无关画师完成不消费（范围判据）
✔ 688 零订阅者不推进游标：完成事实留在待重放队列，不写游标、不发通知（R2-B06/N-04）
✖ 689 轮级 reordered=true → 通知一次、载荷 true
✖ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02）
✖ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现）
✖ 689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实
✔ 689 轮事实缺 reordered（null）→ false，不猜
ℹ tests 11 / pass 5 / fail 6
```

六条失败的实际断言消息（逐字摘录，去掉 Node 的堆栈行）：

```
✖ 689 通知载荷 reordered 取本轮事实：true/false/缺省→false
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: false,
    expected: true,

✖ 688 同一轮只消费一次（SSE 与补取两路同过一登记）
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: false,
    expected: true,

✖ 689 轮级 reordered=true → 通知一次、载荷 true
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: false,
    expected: true,

✖ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02）
  AssertionError [ERR_ASSERTION]: 前端不得再持有可见序比较入口
    actual: 'function',
    expected: 'undefined',

✖ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现）
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
    actual: [ [ 1, false ], [ 2, false ] ],
    expected: [ [ 1, true ], [ 2, false ] ],

✖ 689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: false,
    expected: true,
```

即派单预期的两类：值不来自 fact（第 1、2、3、6 条）、两轮互相覆盖（第 5 条）；第 4 条是旧会话仍暴露比较入口。

## ③ 绿态取证

逐文件（`node --test <file>`）：

| 文件 | tests / pass / fail |
|---|---|
| `tests/unit/web/689-document-reorder.test.js` | 5 / 5 / 0 |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 2 / 2 / 0 |
| `tests/unit/waterfall/similarity-session.test.js` | 4 / 4 / 0 |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | 1 / 1 / 0 |

全量 `node --test`：

```
ℹ tests 1198
ℹ suites 0
ℹ pass 1197
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 35573.3074
EXIT=0
```

（同一轮 gate 复跑两次：`37269.7198ms` / `35573.3074ms`，计数四项不变。）

## ④ 删除证据

```
PS> Test-Path src/web/waterfall/card-sequence.js
False
PS> rg -n "card-sequence|cardKey|sequenceOf|provideSequence" src
(no output, exit 1)
PS> rg -n "orderChanged" src/web
(no output, exit 1)
PS> rg -n "baselines|sequenceProvider" src tests
(no output, exit 1)
PS> rg -n "provideSequence" src tests
tests\unit\web\689-document-reorder.test.js:49:  assert.equal(typeof session.provideSequence, 'undefined', '前端不得再持有可见序比较入口');
```

唯一剩余命中是断言「该入口不存在」的反向断言，不是读者。

## ⑤ 体积与校验器

```
PS> Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }   # 钩子扩展名
OVER_COUNT=0
WaterfallPage.vue=19472 B
similarity-session.js=11878 B
```

四支校验器与归属快照：

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1095` |
| `node tools/export-contract.mjs` | `SNAPSHOT modules=228 seq=29/30 missing=2 state=0`（`missing seq: 124,125` 不变） |

模块数 229 → 228，与改前快照逐路径比对只差一条：

```
removed: [ 'src/web/waterfall/card-sequence.js' ]
added: []
```

`verify-readers` 现报 `keys=1095`（r7 报告为 1096，差 1）；本单未新增任何导出，
`card-sequence.js` 的三个导出随文件删除，无新增零读者键。

## ⑥ 最高要求五项自证

1. **功能完整**：GM-319／GM-320 的「确实重排才提示已重排」由本轮唯一事实承载——
   `src/server/similarity/runner.js:70–82` 算出、`:135` 随事件发出、`017_similarity.sql:14` 落库、
   `src/server/similarity/repository.js:142/156/188` 三个读面带出；前端只透传
   `src/web/waterfall/similarity-session.js:151–153`。可运行证据：`689 轮级 reordered=true`、
   `689 轮级 reordered=false`、`689 页片回顶不算重排`、`689 两轮并发`、`689 丢响应`（5 条用例名）。
   本轮负责 seq 689 的「重排事实」义务段全绿；1041／1068 既有断言未回退（`similarity-session.test.js` 4/4）。
2. **模块化**：删掉的 `card-sequence.js` 是 web 层对服务端事实的第二套实现，删除后同一规则只剩
   `src/server/similarity/cluster.js:128` 一处实现、`runner.js:81` 一处调用（`rg -n "orderChanged" src` 仅此四行）。
   依赖方向仍是 web → 读面（`similarity-api.js`）→ HTTP，未新增 import 边；会话不再接收任何序列输入，
   领域（runner/repository）可脱离 UI 用 `node --test tests/unit/similarity` 测试。
   未新增 `extends`、未新增模块级可变状态（`export-contract` `state=0`）、`@state-holder` 登记未变。
3. **禁止补丁套补丁**：不新建兼容层、不保留 `sequenceOf` 的「可选旧参数」分支；旧入口按删除处理
   （`card-sequence.js` 整个删除、`provideSequence` 从导出面移除），`consumeCompletion` 只有一条取值路径。
4. **禁止给不存在的东西加判定**：`provideSequence`、`baselines`、`sequenceProvider` 三个公开面/槽位
   全部删除而非留空实现；`verify-readers` 仍 `PASS`，无新增零读者导出；`handleWaterfallEvent` 删掉
   `similarity-started` 分支后无不可达分支（未知 kind 一律 `return flushChain`）。
5. **必须留下良好的修改空间**：重排事实只有一处表示（`similarity_round.reordered` → 轮次读面 → 会话透传），
   `snapshot.js:9–10`、`wiring/similarity.js:54`、`view.js:55` 三处注释同步指向该唯一来源，不再描述已删机制；
   后续若要改重排语义只改 runner 的 `reorderedBy`，前端零改动。
