# B05 M5 整改报告 r11-b04e：B04 一个模式槽被多个浏览文档共享（服务端）

判定口径：GM-320 的「确实重排才提示」只能由**该浏览文档自己**回答，因此拆成两份互不替代的事实：

- 文档级：`freeze` 比较同一 `viewId` 本次重建前后的键序，`reordered` 随 GET／refresh 响应出料，只供通知文案。
- 轮级：`similarity_round.reordered` 仍是画师全流在持久偏好模式下的记录，随 HTTP／SSE 载荷出料，不再冒充任何文档的可见序。

改动文件（6 个受控文件 ＋ 1 处必要的既有断言更新）：

| 文件 | 性质 |
|---|---|
| `src/server/waterfall/snapshot.js` | 文档级顺序事实唯一计算点；删零读取方 `filter` |
| `src/server/waterfall/view.js` | 删实例级 `currentStrict` 槽与 `currentStrictOf` |
| `src/server/wiring/similarity.js` | `orderOf` 直取唯一排序投影，不再读视图模式槽 |
| `src/server/main.js` | 移除相似域注入中的 `view` |
| `tests/integration/waterfall/689-document-reorder.test.js` | 新增：两文档各自回答、同文档未变、首次加载 |
| `tests/unit/similarity/689-reordered-strict.test.js` | 删除两条断言已不存在实例槽的用例及无用辅助 |
| `tests/integration/waterfall/routes.test.js:70` | **例外（见 §6）**：M1 精确载荷键集补入 `reordered` |

未跑 e2e、未提交。其余目录未写。

## ① 逐条改法

### 1.1 `snapshot.js`：快照自己算文档级顺序变化

- `snapshot.js:9-10` 顶部补注释：`reordered`＝本文档可见序是否变化（GM-320 文案），与 `similarity_round.reordered`（画师全流记录）是两个事实。
- `snapshot.js:13` 引入纯函数：`import { clusterKey, orderChanged } from '../similarity/cluster.js';`（与 `view.js`／`order.js` 既有的 waterfall→similarity 纯函数依赖同向，未新增依赖类型）。
- `snapshot.js:42` 删除 `freeze` 的 `filter` 形参：`function freeze(sortedCards, initialPage = 1, { viewId = null } = {})`。
- `snapshot.js:48-50` 唯一判定点：

```js
const reordered = existing
  ? orderChanged(existing.items.map(clusterKey), sortedCards.map(clusterKey))
  : false;
```

同一 `viewId` 重建时比较旧快照与新序列的键序；首次加载没有前序，如实 `false`。
- `snapshot.js:51-61` 快照字段删除 `filter`（全仓零读取方，见 §5 第 4 项）；`head()` 未加任何字段。
- `snapshot.js:65` 返回体：`return { ...head(snapshot, initialPage), reordered };`

### 1.2 `view.js`：删除实例级模式槽

- 删除原 `:13` 的 `let currentStrict = null;`。
- 删除原 `:57` 的赋值、原 `:72` 的 `currentStrictOf`。
- `view.js:52-58`：

```js
function buildView({ strict, anchorWorkId, viewId = null } = {}) {
  const cards = sortedCards(strict ?? null);
  const anchor = store.anchorByCurrent(cards, anchorWorkId);
  // 过滤模式只作用于本次排序；是否重排由快照比较该文档自己的前后键序，不存在实例级模式槽。
  const result = store.freeze(cards, anchor?.page ?? 1, { viewId });
  return result && { ...result, anchor };
}
```

`freeze` 的调用去掉 `{ strict: ... }` 实参；`buildView` 不补任何模式字段（`anchor` 是本函数既有职责，原样保留）。
- `view.js:71` 导出面只剩 `{ buildView, seekPage, locateRevealTarget }`。

### 1.3 `wiring/similarity.js`：轮级判定只用持久偏好

- `wiring/similarity.js:55`：`orderOf: waterfallFoundation.orderProjection.orderKeys,`。
- `orderKeys` 是闭包内普通函数，不依赖 `this`；缺省 `strict` 在 `order.js:20` 回落 `prefs.get(WATERFALL_STRICT)`，即轮级事实按持久偏好记录。

### 1.4 `main.js`：移除唯一读者已删的注入

- `main.js:227-230` `waterfallFoundation` 只保留 `repository`／`orderProjection`，删除 `view: waterfallDomain.view`。
- `waterfallDomain.view` 的域工厂装配保持原样。

### 1.5 用例

- 新增 `tests/integration/waterfall/689-document-reorder.test.js`（7058 B）：真库 `createWaterfallEnv` ＋ 真 `createWaterfallDomain` ＋ 真 `createSimilarityDomain`，与组合根同型。
  - `:111` 二审 §4 复现：4 卡、卡 1 `owned=1,present=0`、持久 `strict`、仅 `1↔4` 配对。先建 lenient 文档 A（`[2,3,4]`）与 strict 文档 B（`[1,2,3,4]`），驱动整轮完成后按各自 `viewId` 重建：A `reordered=false` 且仍 `[2,3,4]`，B `reordered=true` 且为 `[2,3,1,4]`；同一用例断言轮级 `getLatestRound(artistId).reordered === true`。
  - `:138` 同一文档连续重建、中间无成簇变化 → 第二次 `reordered=false`，items 不变。
  - `:156` 首次加载（不带 `viewId`）→ `reordered=false`。
- 改写 `tests/unit/similarity/689-reordered-strict.test.js`：
  - 删除原 `:109-174`（`689 B04 remediation: persistent strict but actual lenient...`，断言 `view.currentStrictOf()`）与 `:234-313`（`689 wiring: view lenient overrides persisted strict...`，断言 runner 收到视图模式）。两条断言的实例槽已不存在，原断言在新语义下不成立：视图模式不再跨文档共享，轮级 `orderOf` 按持久偏好取数，文档级事实改由快照比较产出。
  - 删除随之无用的 `sharp`／`createWaterfallEnv`／`createWaterfallDomain`／`createSimilarityDomain` 导入、`noisePng`／`waitCompleted` 辅助，以及 `strictModeOf`（runner 不接受该形参）。
  - 保留 4 条有效用例：`:77` 隐藏作品参与成簇但可见序不变→false；`:91` 可见序真变化→true；`:107` `orderKeys` 缺省按浏览模式取数；`:117` 视图显式 strict 与 runner 缺省取数同一可见序。

## ② 六条命令的实际输出

### 2.1 红态（只写用例、未改实现）

`node --test tests/integration/waterfall/689-document-reorder.test.js`

```
✖ 689 两文档各自回答重排：lenient 文档 false／strict 文档 true，轮级事实仍 true (514.5753ms)
✖ 689 同一文档序未变 → false (145.2595ms)
✖ 689 首次加载 → false (134.6145ms)
ℹ tests 3
ℹ suites 0
ℹ pass 0
ℹ fail 3
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1227.2063

✖ failing tests:

test at tests\integration\waterfall\689-document-reorder.test.js:109:1
✖ 689 两文档各自回答重排：lenient 文档 false／strict 文档 true，轮级事实仍 true (514.5753ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected

  + undefined
  - false

      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/integration/waterfall/689-document-reorder.test.js:117:10)
```

### 2.2 `rg -n "currentStrictOf|currentStrict" src tests`

```
（无输出，EXIT=1）
```

### 2.3 `rg -n "filter" src/server/waterfall/snapshot.js`

```
（无输出，EXIT=1）
```

### 2.4 `node --test tests/integration/waterfall/689-document-reorder.test.js`

```
✔ 689 两文档各自回答重排：lenient 文档 false／strict 文档 true，轮级事实仍 true (583.6117ms)
✔ 689 同一文档序未变 → false (154.2225ms)
✔ 689 首次加载 → false (128.3164ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1677.6912
```

### 2.5 `node --test tests/unit/similarity/689-reordered-strict.test.js`

```
✔ 689 严格模式：隐藏作品参与成簇但可见序不变 → reordered=false (64.1287ms)
✔ 689 严格模式：可见序真变化 → reordered=true (78.9300ms)
✔ 689 orderKeys 缺省按浏览模式取数：严格模式排除已下载 (2.1612ms)
✔ 689 视图显式 strict 与 runner 缺省取数得到同一可见序 (1.8986ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 810.2305
```

### 2.6 `node --test tests/integration/waterfall/routes.test.js`

```
✔ 696 资源管理器定位 (221.3917ms)
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1336.2333ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2050.7826
```

### 2.7 `node --test`（全量）

```
ℹ tests 1197
ℹ suites 0
ℹ pass 1196
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 35138.0114
```

## ③ 两份事实分化的实测数字

独立探针（真夹具、真两域，与用例同型；脚本只放临时目录，不入仓）输出：

```
{
  "before": { "A": [2, 3, 4], "B": [1, 2, 3, 4] },
  "after": { "A": [2, 3, 4], "B": [2, 3, 1, 4] },
  "documentReordered": { "A": false, "B": true },
  "roundReordered": true,
  "roundStatus": "completed"
}
```

即：同一轮级事实 `roundReordered=true` 下，文档 A 的答案是 `false`、文档 B 的答案是 `true`。两份事实确实分化、互不替代。

## ④ 体积计数

```
COUNT=0
```

命令（按钩子扩展名）：

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object {
  $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000
} | Measure-Object
```

本次改动文件体积：`snapshot.js` 5767 B、`view.js` 4557 B、`wiring/similarity.js` 3243 B、`main.js` 18800 B、新增用例 7058 B、改写用例 5856 B、`routes.test.js` 5063 B。

## ⑤ 逐条自证不违反最高要求 1—5

1. **功能完整**：seq 689（GM-320）的文档级答案已有可运行证据＝新增用例 3 条（`689-document-reorder.test.js:111/138/156`）＋探针实测数字；轮级事实仍由 runner 与既有 `689` 用例覆盖，未丢 seq。红态先取证（`reordered` 实测 `undefined`），绿态 7/7。收口证据格式为用例名 ＋ 命令实际输出。
2. **模块化**：
   - 依赖接口不依赖实现：`view` 只把 `orderKeys` 输出交给快照；相似装配只取 `repository`／`orderProjection` 两个既有导出面。`snapshot` 只 import 纯函数 `clusterKey`／`orderChanged`，与既有 waterfall→similarity 纯函数边同向，无 UI 依赖。
   - 单一职责：`freeze` 是「建立/替换某文档快照」的唯一处；`reordered` 是同一比较的副产物，移走「该文档冻结视图」则快照与 `reordered` 一起失效（共灭），没有需要「还…还…」才说得完的输出。
   - 组合优先：无新增 `extends`；`createWaterfallDomain`／`createSimilarityDomain` 仍靠函数注入装配。
   - 状态纪律：删除的是实例闭包槽 `currentStrict`，未新增任何模块级/实例级可变状态；快照 Map 仍是 `@state-holder` 既有的 `createSnapshotStore` 持有者。
   - 单文件 ≤20 KB：count=0。
3. **禁止补丁套补丁**：修法是删除共享槽，而不是再加一层「按 viewId 抄一份模式」的映身或兼容分支；同一事实只有一个权威实现——文档级在 `snapshot.freeze`，轮级在 `runner.reorderedBy`。断言旧槽的两条单测被删除而非保留成旁路。
4. **禁止给不存在的东西加判定**：`filter` 形参/字段与 `currentStrict`／`currentStrictOf` 均零读取方后才删（两条 `rg` 均 0 命中、EXIT=1）；`reordered` 有真实消费方（前端 `WaterfallPage.vue` 读取 `payload.reordered` 写入文档顺序事实，`similarity-session.js` 经 `reorderedOf` 取用）与三条用例，不是无调用公开面。首次加载 `false` 是判定口径要求，非不可达分支。
5. **必须留下良好的修改空间**：可见序不再在「快照 items」和「实例模式槽」两处重复表示，只由各文档快照自身承载；`freeze` 形参从 4 个减到 3 个；删除槽只牵动 4 处调用/注入行；新增比较集中在快照替换的唯一落点，不再复制到 view／wiring。

## ⑥ 必须说明的例外：`routes.test.js:70`

原断言（`routes.test.js:68-71`）断言的是 M1 GET 载荷的**精确键集**：

```
['anchor','items','page','pageCount','pageCountConfirmed','pageCountKnown','pageSize','totalKnown','version','viewId']
```

`freeze` 的返回体就是 `buildView` 的返回体，也就是 GET／refresh 的响应载荷；本单要求 `reordered`「随 GET／refresh 响应出料」，所以新键集必然多出 `reordered`。前端消费面已按此接线（`src/web/waterfall/WaterfallPage.vue:206-207,330` 读取 `payload.reordered`）。因此旧断言在新语义下不成立，必须补入 `reordered`；这是把断言收紧到新契约（还要求该键存在），不是为凑绿而放宽。

该文件不在任务「只允许写」清单内；若不改则 gate 红（实测 `+ 'reordered'` 差异），且无法在不引入旁路（如对 HTTP 载荷做字段裁剪）的前提下同时满足「随 GET／refresh 出料」与「不得加兼容层」。按任务「确需改既有断言必须在报告写明」条款，在此登记；改动仅该一行键集，未改任何行为断言。

## ⑦ 其余 gate（本次复跑）

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1095
PASS_PACKAGE_CHECKS_ONLY（G=536 / nonG=572 / do_not_reask=123）
```
