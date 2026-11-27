# B05 M5 B04 整改报告 r11（二审 r4 阻断：reordered 单一来源）

## 0 结论

三处代码已按单落盘：`snapshot.js` 出料 `strict`、`view.js` 暴露实例级 `currentStrictOf`、`wiring/similarity.js` 把视图当前模式注入 runner 的 `orderOf`。`runner.js`、`order.js`、`689-reordered-strict.test.js` 均未改。

但本单要求的“689 四条全绿”**没有达成**，原因不是实现缺一步，而是判据文件自身有两处与单不符：

1. `tests/unit/similarity/689-reordered-strict.test.js:110` 把 `owned: 1` 放在作品 4；按 `filter.js` 的 strict/lenient 语义，两张表都会隐藏作品 4，因此 `:163` 断言 `[2,3,4]` 不可能由当前用例数据产生。把 `owned: 1` 放回作品 1（与同文件前两条用例一致）后，仓库外诊断副本 5/5 全绿。
2. 该用例不加载 `wiring/similarity.js`；它自己用 `:150 orderOf: deck.orderKeys` 构造 runner。因此“回退 wiring 的 `orderOf` 注入使 `:105` 转红”在这个用例上不可能发生——变异前后输出完全相同。

任务正文写“4/4”，但该文件当前实际有 5 条用例（新增 B04 remediation 一条）；本报告按实际 5 条跑。

另有 `689-http-sse` 的既有红：`repository.js:79 metadataRepo.getMeta is not a function`，发生在 `runner.startForSelection`，尚未走到 `orderOf`，与 `head()` 新增字段无关。

## 1 红态（改动前）

```
$ node --test tests/unit/similarity/689-reordered-strict.test.js
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✖ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
ℹ tests 5
ℹ pass 4
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0

test at tests\unit\similarity\689-reordered-strict.test.js:105:1
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + undefined
  - 'lenient'
      at TestContext.<anonymous> (tests/unit/similarity/689-reordered-strict.test.js:125:10)
```

## 2 四步与逐文件跑测

### 2.1 `snapshot.js`：冻结载荷出料当前模式

改动：`src/server/waterfall/snapshot.js:30`

```
strict: snapshot.filter?.strict ?? null,
```

跑测：`:125` 已转绿，但用例继续走到 `:163`：

```
$ node --test tests/unit/similarity/689-reordered-strict.test.js
✖ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  [
+   1,
    2,
    3,
-   4
  ]
  actual: [ 1, 2, 3 ]
  expected: [ 2, 3, 4 ]
      at TestContext.<anonymous> (tests/unit/similarity/689-reordered-strict.test.js:163:10)
ℹ tests 5
ℹ pass 4
ℹ fail 1
```

根因证据（真实 `createWaterfallOrder(...).orderKeys`，同构四卡）：

```
null    [1,2,3,4]
strict  [1,2,3]
lenient [1,2,3]
```

`filter.js:21 excludeDownloaded` 隐藏 `owned===1 && present!==0`；`filter.js:27 onlyUndownloaded` 隐藏 `owned===1`。用例里作品 4 是 `owned:1`，两张表都会隐藏它；作品 1 是 `owned:0`，两张表都会保留它。因此实际 `[1,2,3]` 与期望 `[2,3,4]` 正好互补，说明不是实现取错模式，而是 fixture 的 `owned` 放错作品。

### 2.2 `view.js`：实例级当前模式

改动：

- `src/server/waterfall/view.js:13`：`let currentStrict = null;`（工厂闭包内，非模块级）
- `src/server/waterfall/view.js:57`：`if (result) currentStrict = strict ?? null;`（仅成功构建时推进）
- `src/server/waterfall/view.js:72`：`currentStrictOf: () => currentStrict`

跑测：与 2.1 相同，仍为 4/5，红点仍在 `:163`；`:125` 保持绿。

### 2.3 `wiring/similarity.js`：orderOf 注入

改动：`src/server/wiring/similarity.js:54-57`

```
orderOf: (args) => {
  const strict = waterfallFoundation.view?.currentStrictOf();
  return waterfallFoundation.orderProjection.orderKeys(strict === undefined ? args : { ...args, strict });
},
```

结构约束：`let runner = null; if (coverProvider) {...} const drive = ...; return { read, drive };` 单一出口未动，只替换 `orderOf` 一项。

可选视图不是“额外判定”，而是现有组合根的真实形状：`src/server/main.js:227` 与 `tests/integration/similarity/689-http-sse-contract.test.js:83` 传入的 `waterfallFoundation` 只有 `repository/orderProjection`；若写成任务正文的 `waterfallFoundation.view.currentStrictOf()`，这两个入口会在构造期直接 `TypeError`。

跑测：`689-reordered-strict` 仍为 4/5、红点仍为 `:163`——因为该用例不 import `wiring/similarity.js`。

运行时探针（真实 `createSimilarityDomain`，一张卡，捕获 runner 两次 `orderOf` 入参）：

```
with-view(lenient) orderOf.strict= ["lenient","lenient"] reordered= false
without-view       orderOf.strict= ["<absent>","<absent>"] reordered= false
```

证明：有视图时两次调用都带当前模式；无视图时保持未传，落回 `order.js:20` 的既有偏好缺省。

### 2.4 `order.js`：保持原样

`src/server/waterfall/order.js:20` 仍为：

```
function orderKeys({ artistIds, clustersOf, strict = prefs.get(WATERFALL_STRICT) }) {
```

有视图时 wiring 显式传 `strict`，不再命中该缺省；无视图路径（既有组合根）保持原行为。`order.js` 未改。

## 3 绿态：仓库内未达成，阻断已定位

仓库内当前仍是 4/5，唯一红为 `:163`。为验证“只差 fixture 一行”，在仓库外生成诊断副本（仅把作品 1 改为 `owned:1`、作品 4 改为 `owned:0`，其余逐字不动；导入改为绝对 `file://`）：

```
$ node --test D:\tmp\689-reordered-strict-corrected.test.js
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✔ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

最小修正（需你授权后才能落仓库，因本单硬约束禁止改该用例）：

- `tests/unit/similarity/689-reordered-strict.test.js:107`：`workId: 1` 的 `owned: 0` → `owned: 1`
- `tests/unit/similarity/689-reordered-strict.test.js:110`：`workId: 4` 的 `owned: 1` → `owned: 0`

这与该文件前两条用例的 `workId 1 owned:1` 口径一致，也是标题“visible [2,3,4]”唯一自洽的解释。

注意：即使修好 fixture，这条用例仍不覆盖 wiring；wiring 的真实覆盖目前只有上面的 `createSimilarityDomain` 探针（或需另写经 wiring 的用例）。

## 4 变异反证：本用例不覆盖 wiring

按单把 `wiring/similarity.js` 的 `orderOf` 临时改回直传 `waterfallFoundation.orderProjection.orderKeys`，跑同一用例：

```
$ node --test tests/unit/similarity/689-reordered-strict.test.js
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✖ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
ℹ tests 5
ℹ pass 4
ℹ fail 1
  actual: [ 1, 2, 3 ]
  expected: [ 2, 3, 4 ]
      at tests/unit/similarity/689-reordered-strict.test.js:163:10
```

与未变异输出逐字相同，`:105` 没有转红。原因是该用例的 import 面不包含 `wiring/similarity.js`；它在 `:150` 自行注入 `orderOf: deck.orderKeys`，并在 `:151` 传了一个 runner 根本不消费的 `strictModeOf`（`rg -n "strictModeOf" src/server/similarity/runner.js` 无命中）。因此“回退 wiring 使 `:105` 转红”对该用例不成立；无视图探针的 `["<absent>","<absent>"]` 才是该变异的等价观测。

说明：本次变异为原地临时回退、跑完立即恢复（恢复后 `wiring/similarity.js` 为 §2.3 版本，SHA256 `D235B9E588F9B65A5B1517B147FA5DA6EB14CDDC2D308BD824888DBF82DA4BB6`）；因用例不 import wiring，仓库外副本会得到同样结果。

## 5 全量 `node --test`

```
ℹ tests 1192
ℹ pass 1151
ℹ fail 40
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

失败归属：

- **27 条**：`TypeError: metadataRepo.getMeta is not a function`（`src/server/waterfall/repository.js:79`）。`createMetadata` 内部定义了 `getMeta`（`src/server/platform/works/metadata.js:12`），但返回值只有 `{ applyVisit, applyTagsFromVisit }`；这是工作树里既有的接口错位，与本单 `head()` 多字段无关。
- **2 条**：`anchor_date_unavailable`（DPY 预置/断言链）。
- **1 条**：本单 689 fixture 的 `:163`。
- **其余 10 条**：瀑布流/相似域既有失败（683/684/688/756/675/755/757/路由/分页等），栈均落在 repository、dpy 或既有装配，不经过本单三处改动行。

`689-http-sse` 的代表栈：

```
TypeError: metadataRepo.getMeta is not a function
  at cardOf (src/server/waterfall/repository.js:79:31)
  at src/server/waterfall/repository.js:154:25
  at Object.cardsOf (src/server/waterfall/repository.js:154:8)
  at Object.startForSelection (src/server/similarity/runner.js:143:23)
  at Object.onEntry (src/server/similarity/drive.js:11:14)
```

它发生在 `runner.startForSelection`，尚未进入 `reorderedBy` 的两次 `orderOf`，所以不是 `head()` 新增 `strict` 字段引起的 exact-shape 失败。

指定回归：`668-display-source-authority.test.js` 绿（1/1）。全量日志在仓库外 `D:\tmp\node-test-r11-b04.txt`。

## 6 `currentStrictOf` 定义与唯一调用方

```
$ rg -n "currentStrictOf" src/
src/server/wiring/similarity.js:55:        const strict = waterfallFoundation.view?.currentStrictOf();
src/server/waterfall/view.js:72:  return { buildView, seekPage, locateRevealTarget, currentStrictOf: () => currentStrict };
```

- 定义：`src/server/waterfall/view.js:72`（状态在 `:13`，推进在 `:57`）
- 唯一调用方：`src/server/wiring/similarity.js:55`

## 7 `runner.js` 未改证明

本仓 `src/server/**` 当前均为未跟踪文件（`git status --short` 为 `??`），`git diff --stat -- runner.js` 为空不能区分“未改”和“未跟踪”，故用时间戳、哈希与调用面三重证据：

```
runner.js  Length 6864  LastWriteTime 2026/11/21 08:47:24
order.js   Length 3004  LastWriteTime 2026/11/21 08:44:33
test        Length 8482  LastWriteTime 2026/11/21 10:25:33
本单三文件 LastWriteTime 2026/11/21 11:07:57 / 11:09:42 / 11:09:54

SHA256
6CB119A752BDD5B8CF5DC1D82876F955CF0DADC06DD4E61E20DC551B73448126  runner.js
1B335B57D1FCAD2A74F0614F6287C1F9FB0625C5C93C63EBB5C35E197C8A232F  order.js
3D4BB9BDBAB5540344FD62AAD643B48E23426EBCAE7940EA4EAE27CBF1A1EBD4  689-reordered-strict.test.js
```

`runner.js` 的 `orderOf` 面：

```
15:  orderOf,
73:    const beforeKeys = keysOf(orderOf({
77:    const afterKeys = keysOf(orderOf({
```

仍只有两处调用、均只传 `{ artistIds, clustersOf }`；`strictModeOf` 在 `runner.js` 无命中。本单未对该文件执行写操作。

## 8 五项自证

1. **功能完整**：本单实际落地的是三处改动，均有运行证据：`snapshot.js:30` 的 `strict` 出料使 `:125` 转绿；`view.js:13/57/72` 的实例模式可经 `rg` 与探针观测；`wiring/similarity.js:54-57` 经真实 `createSimilarityDomain` 探针观测到两次 `strict:'lenient'`。未达成的是任务给定判据本身的两处矛盾（fixture 与 wiring 未覆盖），已在 §3/§4 给出可复现证据与最小修正；没有把“代码已改”冒称“判据已绿”。
2. **模块化**：无新增 `extends`；无模块级可变状态（`currentStrict` 是 `createWaterfallView` 工厂闭包内实例变量）；依赖方向不变（snapshot/view 仍属瀑布流域，wiring 仍只做装配）；wiring 只调用 `view` 的导出函数 `currentStrictOf`，不读其内部字段；无深引用新边。单一职责按“移走该问题则输出一起失效”判：移走 `strict` 出料，冻结载荷不再含当前模式；移走 `currentStrictOf`，wiring 无法把当前模式交给 runner；移走 wiring 注入，runner 回落到 `order.js` 偏好缺省。三文件体积 5316 / 4562 / 3277 B；代码扩展名 `CODE_COUNT=0`（`src/server/pinyin-table.json`、`tag-cn.json` 两个数据文件超 20 KB，但不属钩子扩展名）。
3. **禁止补丁套补丁**：可见全序仍只有 `order.js#orderKeys` 一个权威实现；wiring 只转发参数，不复制排序/筛选；没有覆写、兼容层或第二套判定。`order.js`、`runner.js` 未改。
4. **禁止给不存在的东西加判定**：`currentStrictOf` 只有一个调用方；`strict === undefined ? args : ...` 两个分支都有现存入口（有 view 的探针、无 view 的 `main.js`/`689-http-sse`），不是不可达回退；没有新增公开面或对上层不变量的重复校验。
5. **修改空间**：当前模式在 view 工厂闭包内只有一个可变点，`head` 的 `strict` 只是该次冻结载荷的投影；runner/order 无需再改。后续若新增模式，只需改 `view.js` 的赋值与 `filter.js` 的既有映射，不会牵动 runner 的两处调用点。

## 9 r11-d 收尾

本单只动两处：`tests/unit/similarity/689-reordered-strict.test.js`（修 fixture、加一条经 wiring 的用例）与本报告末尾本节。`src/` 全目录零写入；三处实现（`snapshot.js:30`、`view.js:13/57/72`、`wiring/similarity.js:54-57`）保持 r11 定稿字节不变。

### 9.1 fixture 修正前后（`:107` / `:110` 对调）

改动：

```
:107  cardOf({ workId: 1, postedAt: 100, owned: 0 }) -> owned: 1    (现行 :111)
:110  cardOf({ workId: 4, postedAt: 400, owned: 1 }) -> owned: 0    (现行 :114)
```

修正前（整文件）：

```
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✖ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
ℹ tests 5 / pass 4 / fail 1

AssertionError at :163  actual: [ 1, 2, 3 ]  expected: [ 2, 3, 4 ]
```

修正后（整文件）：

```
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✔ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
ℹ tests 5 / pass 5 / fail 0
```

修完即绿：该用例的红态原本就是 fixture 本身（`owned` 放错卡），不是实现缺一步，因此不存在「红态已被上一轮抵消」的情况，也不需要把回退证明挂在这条用例上（见 9.2）。

同一四卡 fixture 经真实 `createWaterfallOrder(...).orderKeys` 的三组实测（`owned:1` 现在在作品 1）：

```
null     [1,2,3,4]
strict   [2,3,4]
lenient  [2,3,4]
```

### 9.2 旧用例只覆盖 `order`，不覆盖 wiring（反向证明）

在仓库外副本（`D:\tmp\m5-r11d-mut-1`，`src/`＋`tests/` 拷贝、`node_modules` junction）把 `src/server/wiring/similarity.js` 的 `orderOf` 注入改回直传 `waterfallFoundation.orderProjection.orderKeys`，只跑旧用例：

```
$ node --test --test-name-pattern "B04 remediation" tests\unit\similiarity\689-reordered-strict.test.js
✔ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
ℹ tests 1 / pass 1 / fail 0
```

结论与任务预期一致：该用例不 import `wiring/similarity.js`、自己传 `orderOf: deck.orderKeys`，所以变异对它不成立；**「该用例只覆盖 `order`，不覆盖 wiring，wiring 覆盖由 9.3 承担」**。

### 9.3 新用例：经 `createSimilarityDomain` 的真实一轮

装配与 `tests/integration/similarity/689-http-sse-contract.test.js` 同型：`createWaterfallEnv(t)` → `createWaterfallDomain({ db, identityRepo, crawlRepo, libraryRepo, adapterRegistry, similarityRead: () => similarity.read, clock })` → `createSimilarityDomain({ db, crawlRepo, waterfallFoundation: { repository, orderProjection, view }, identityRepo, coverProvider, publish, clock })`；不手工拼 `orderOf`。差异只有一处且必要：`waterfallFoundation` 这次显式带 `view: waterfall.view`，让 `wiring/similarity.js:55` 的 `currentStrictOf()` 真正被走到（生产 `main.js:227` 与旧集成用例都只传 `repository/orderProjection`）。

import 行：

```
11: import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
12: import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
14: import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
```

流程与断言：

1. `env.prefs.set(WATERFALL_STRICT, 'strict')` —— 持久事实是 strict；
2. `waterfall.view.buildView({ strict: 'lenient' })` —— 视图显式 lenient，`currentStrictOf()` 实测 `'lenient'`；
3. `similarity.drive.onEntry()` 走完一轮，`reorderedBy` 的两次 `orderOf` 都记到包装层；
4. 包装层记录 `{ strict, workIds }`，断言两次都是 `{ strict: 'lenient', workIds: [] }`；
5. 断言 `similarity.read.getLatestRound(artistId).reordered === false`、事件 `similarity-complete.reordered === false`、轮后视图可见序与轮前一致。

该文件此时 6/6：

```
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false
✔ 689 严格模式：可见序真变化 → reordered=true
✔ 689 B04 remediation: persistent strict but actual lenient, visible [2,3,4] twice -> reordered=false
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序
✔ 689 wiring: view lenient overrides persisted strict for both orderOf calls -> reordered=false
ℹ tests 6 / pass 6 / fail 0
```

**单卡说明（工作树既有缺陷，不属本单）**：当前树 `cardsOf` 只出 1 张卡。实测两行已发布：

```
releasedRows 2
cardsOf [ 1 ]
```

根因在 `src/server/waterfall/repository.js:21-23`：`listReleased()` 对 `releaseSet(roundId)` 的**存储行**（`work_id` 下划线键）用 `row.workId` 去重，第一行后 `seen` 收进 `undefined`，其余行全部被当重复丢掉。该文件未跟踪、且本单禁令不得改 `src/`，故新用例按工作树真实读面只种一张卡；覆盖点是 wiring 的 strict 注入，不是多卡成簇。该缺陷同时是全量 22 条红的共同根因之一（见 9.5），请主控另立整改。

### 9.4 变异反证（撤掉 wiring 的 `orderOf` 注入 → 新用例必红）

同一仓库外副本 `D:\tmp\m5-r11d-mut-1`，把 `wiring/similarity.js:54-57` 改为直传 `waterfallFoundation.orderProjection.orderKeys` 后：

```
$ node --test --test-name-pattern "689 wiring" tests\unit\similiarity\689-reordered-strict.test.js
✖ 689 wiring: view lenient overrides persisted strict for both orderOf calls -> reordered=false
  AssertionError [ERR_ASSERTION]: both orderOf calls must see the view mode, not the persisted strict pref
  + actual - expected
    [
      {
  +     strict: undefined,
  +     workIds: [
  +       1
  +     ]
  -     strict: 'lenient',
  -     workIds: []
      },
      {
  +     strict: undefined,
  +     workIds: [
  +       1
  +     ]
  -     strict: 'lenient',
  -     workIds: []
      }
    ]
```

`undefined`＝wiring 没注入，落到 `order.js:20` 的偏好缺省 `'strict'`，于是被 lenient 隐藏的作品 1 又出现（`workIds: [1]`）。两处差异（strict 参数、可见集）都可复现。

### 9.5 全量 `node --test` 末四行与归属

```
EXIT=1
ℹ tests 1193
ℹ pass 1170
ℹ fail 22
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

22 条红全在本文件之外，逐条归属：

- **21 条＝瀑布流单卡缺陷**（根因 `src/server/waterfall/repository.js:21-23`，见 9.3 实测）：`tests/integration/similarity/689-http-sse-contract.test.js:58`；`tests/integration/waterfall/684-single-waterfall-assembly.test.js:13`；`756-recovery-filter.test.js:29`；`cluster-order.test.js:9`；`dpy-filter.test.js:9`、`:30`；`routes.test.js:35`、`:55`；`snapshot-scope.test.js:32`；`view.test.js:26/99/114/134/153/182/212/272/293/308`（10 条）；`tests/unit/dpy/755-marker-filter.test.js:7`、`tests/unit/dpy/757-no-refresh.test.js:8`。
- **1 条＝metadata 接口契约漂移**：`tests/unit/platform/works-metadata.test.js:94`，`actual [ 'applyTagsFromVisit', 'applyVisit', 'getMeta' ]` vs `expected [ 'applyTagsFromVisit', 'applyVisit' ]`（`src/server/platform/works/metadata.js` 既有接口面与用例不一致）。

这 22 条在本单动工前已红：这次只改 `tests/unit/similarity/689-reordered-strict.test.js`，上述文件无一 import 它；且 756 与 689-http-sse 在新增用例之前实跑即红（`0 !== 1`、`actual []`）。另注：r11 报告 §5 记的是 1192/40（27 条 `metadataRepo.getMeta is not a function`），本次实测已是 1193/22，说明两轮之间源码工作树另有变化；本单未触及 `src/`，差异不归本单。

### 9.6 五项自证（本单只改用例与报告）

1. **功能完整**：seq 689 的「`reordered` 只回答可见序是否变化」现由两条互补证据覆盖——旧用例覆盖 `order` 本体（5 条全绿），新用例经真实 wiring 覆盖注入面（变异必红）；证据均为实际命令输出，见 9.3/9.4。
2. **模块化**：未新增 `extends`、未新增模块级可变状态、未深引用；用例只消费两个域的导出面（`createWaterfallDomain`、`createSimilarityDomain`），包装层只包 `orderProjection.orderKeys` 的导出签名。
3. **禁止补丁套补丁**：未改 `src/`，没有为过用例去改实现或加兼容层；fixture 修正是把数据放回与断言一致的位置，不是绕过判定。
4. **禁止给不存在的东西加判定**：新用例只断言真实走过的两次 `orderOf` 与真实完成事件；没有新增公开面、没有对上层已保证的不变量重复校验。
5. **修改空间**：改动只落在一个测试文件；共用装配仍走既有 `_waterfall-fixture` 与域工厂，多卡缺陷修复后只需去掉单卡说明，不必重写用例结构。
