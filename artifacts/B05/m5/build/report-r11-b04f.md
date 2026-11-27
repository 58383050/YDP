# B05 M5 整改报告 r11-b04f：完成通知的「已重排」取本文档本次刷新结果（前端）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋20 KB）／禁止补丁套补丁／
禁止给不存在的东西加判定／必须留下良好的修改空间。来源：二审 r5 `artifacts/B05/review-m5/B05M5-build-second-r5.md:44–49`。

契约（服务端单 `r11-b04e` 已落地，本单只消费）：`GET /api/waterfall` 与 `POST /api/waterfall/refresh` 响应体带布尔
`reordered`＝该浏览文档本次重建前后可见序是否变化（首屏恒 `false`）；`page`／`seek` 与其它响应不带；轮级
`similarity_round.reordered` 保持原样、但不再是通知文案来源。

只写本单允许的文件（例外见 §7.1）；服务端零改动（只读核对 `snapshot.js:48–65` 已返回该字段，GET／refresh 同经
`view.buildView`）。

## ① 逐条改法

### 1.1 先腾位：视口锚点纯读函数拆出组件

- 新 `src/web/waterfall/view-anchor.js:4–13`：`export function visibleAnchorWorkId(rootEl)`，函数体＝原
  `WaterfallPage.vue` 方法体逐行不变，仅入参 `this.$el` → `rootEl`；文件 762 B，无状态、无 import。
- `src/web/waterfall/WaterfallPage.vue:84` 新增 `import { visibleAnchorWorkId } from './view-anchor.js';`。
- `WaterfallPage.vue:296–299` 方法缩为一行转调：

```js
    // seq 650/651：视口锚点求取见 view-anchor.js（纯 DOM 读），此处只转调。
    visibleAnchorWorkId() {
      return visibleAnchorWorkId(this.$el);
    },
```

- `:313` `refreshView` 的请求体仍是 `this.visibleAnchorWorkId()`，未改调用语义。

### 1.2 `src/web/shell/store.js`：会话态的文档级顺序事实

- `store.js:77–78`：`waterfallUi` 增 `orderChanged: false,`（注释：本文档最近一次重建前后可见序是否变化，
  仅由 `WaterfallPage` 写、完成通知读）。
- `store.js:327–330`：唯一写入口

```js
export function setWaterfallOrderChanged(flag) {
  uiState.waterfallUi.orderChanged = flag === true;
}
```

- 读口复用既有 `getWaterfallUi()`（`:313–315`），未新增第二个读口。

### 1.3 `WaterfallPage.vue`：两个会重建快照的入口写该值

- `init()` `:201`：`setWaterfallOrderChanged(payload.reordered === true);` 位于 `:200`
  `if (!this.applyView(payload)) return;` 之后（`applyView` 返回真才写）。
- `refreshView()` `:324`：同一行，位于 `:323` `if (!this.applyView(payload)) return false;` 之后；
  `:322` 的「版本已被更新刷新取代」早退不写（新视图会自己写）。
- 未写进 `applyView`：跳页／加载更多也走它，会把刚取到的值冲掉。

### 1.4 `src/web/waterfall/similarity-session.js`

- `:6–8` 注释改写：`reordered`＝**本文档**最近一次重建前后可见序是否变化（快照比较产出），只进通知载荷供
  GM-320 文案；轮级 `similarity_round.reordered` 是画师全流记录，不是任何单个文档的可见序。
- `:19` 形参表增 `reorderedOf,`。
- `:138` 唯一来源改为：

```js
const detail = { artistId, roundId, reordered: reorderedOf?.() === true, completedSeq: fact.completedSeq };
```

缺失注入即 `undefined !== true → false`（不猜、不回落到轮级事实）；其余字段与 `applyToViewers()` 无参调用不变。

### 1.5 `src/web/main.js`

- `:9` import 增 `getWaterfallUi`。
- `:58` 创建会话处注入 `reorderedOf: () => getWaterfallUi().orderChanged,`（`:57` 注释说明来源与理由）。

### 1.6 用例（红 → 绿）

- 新 `tests/unit/web/689-document-reorder.test.js`：
  - `:32` 「同一轮级事实、两个文档两个答案」：`fetchRound` 恒 `reordered:true`，甲注入 `() => false`、乙注入
    `() => true`；断言甲 `notified[0].reordered === false`、乙 `=== true`；两会话视图订阅者都收到零个参数（`:42–45`）。
  - `:48` 「未注入 → false」：无 `reorderedOf` 时 `notified[0].reordered === false`，`roundId`／`completedSeq` 不变。
- 改写 `tests/unit/waterfall/689-reorder-fact.test.js`：`:17` 注入 `reorderedOf: () => reordered`；`:14`
  `fetchRound` 删去 `reordered` 字段；保留「视图回调零参数」用例；`:34` 改名「…随本文档顺序事实：true/false/缺省→false」，
  三态断言值不变。
- 改写 `tests/unit/web/688-refresh-body.test.js:78–86`：断言「组件经同一导出入参＋组件内 3 处引用＋实现仍只有 1 处＋
  定义签名 `(rootEl)`＋组件内无 `getBoundingClientRect`」。改动理由见 §7.2。
- 收尾清理（只改数据来源，不改断言意图）：
  - `tests/integration/similarity/689-http-sse-contract.test.js:187`：`fact` 删 `reordered` 字段（该用例只断言
    status／completedSeq／roundId）。
  - `tests/e2e/waterfall/similarity-subscription.spec.js:53`：事件载荷删 `reordered` 字段（已非消费来源）。

## ② 红态 → 绿态实际输出

### 2.1 红态（先只落用例，`similarity-session.js` 仍读 `fact.reordered`）

```
$ node --test tests/unit/web/689-document-reorder.test.js
✖ 689 同一轮级事实、两个文档两个答案：通知只取本文档顺序事实 (2.8536ms)
  AssertionError [ERR_ASSERTION]: 本文档可见序未变 → 不报重排（轮级 true 不得顶替）
  true !== false
    at TestContext.<anonymous> (.../tests/unit/web/689-document-reorder.test.js:38:10)

✖ 689 未注入本文档顺序事实 → 通知 reordered=false（不猜、不回落到轮级事实） (0.4684ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  true !== false
    at TestContext.<anonymous> (.../tests/unit/web/689-document-reorder.test.js:51:10)

ℹ pass 0 / ℹ fail 2（EXIT=1）
```

失败点即缺陷本身：甲文档可见序未变，却因轮级 `true` 报了重排。

### 2.2 绿态

```
$ node --test tests/unit/web/689-document-reorder.test.js
ℹ pass 2 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0

$ node --test tests/unit/waterfall/689-reorder-fact.test.js
ℹ pass 2 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0

$ node --test tests/unit/web/688-refresh-body.test.js
ℹ pass 4 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0
```

### 2.3 判据 grep

```
$ rg -n "fact\.reordered" src/web tests
（无输出，RG_EXIT=1＝0 命中）

$ rg -n "reorderedOf" src/web
src/web/main.js:58:    reorderedOf: () => getWaterfallUi().orderChanged,
src/web/waterfall/similarity-session.js:19:  reorderedOf,
src/web/waterfall/similarity-session.js:138:    const detail = { artistId, roundId, reordered: reorderedOf?.() === true, completedSeq: fact.completedSeq };

$ rg -n "visibleAnchorWorkId" src/web tests/unit/web/688-refresh-body.test.js
src/web/waterfall/view-anchor.js:4:export function visibleAnchorWorkId(rootEl) {
src/web/waterfall/WaterfallPage.vue:84:import { visibleAnchorWorkId } from './view-anchor.js';
src/web/waterfall/WaterfallPage.vue:297:    visibleAnchorWorkId() {
src/web/waterfall/WaterfallPage.vue:298:      return visibleAnchorWorkId(this.$el);
src/web/waterfall/WaterfallPage.vue:313:            ...(keepPosition ? { anchorWorkId: this.visibleAnchorWorkId() } : {}),
（tests/unit/web/688…：`:80–85` 四条断言，见 §1.6）
```

## ③ 体积：先拆 `view-anchor.js` 的证据

| 文件 | 改前 | 改后 | 说明 |
|---|---:|---:|---|
| `src/web/waterfall/WaterfallPage.vue` | 19,886 B | **19,801 B** | −85 B；< 20,000 B 且比改前小 |
| `src/web/waterfall/view-anchor.js` | —（不存在） | 762 B | 原 `:295–304` 方法体整体移出；腾出的位置覆盖新增 import、store 解构与 2 处写入后仍净减 85 B |

拆分前后方法体逐行相同（仅 `this.$el`→`rootEl`）；`688` 断言从「组件内 2 次（定义＋body 引用）」改为
「组件 3 处引用（方法声明＋转调＋`refreshView` 调用）＋实现文件 1 处定义＋组件内无 `getBoundingClientRect`」，
原意图「锚点求取只有一处实现」保住且更强（实现文件唯一、签名唯一）。

## ④ 全量 gate

```
$ node --test
ℹ tests 1197
ℹ suites 0
ℹ pass 1196
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 39059.6676
```

末四行口径：`pass 1196`／`fail 0`／`skipped 1`／`todo 0`，首跑 `EXIT=0`。

## ⑤ 单文件体积

```
$ Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 }
266981  src/server/pinyin-table.json
388749  src/server/tag-cn.json

（按 pre-commit 钩子扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 复算）
CODE_COUNT=0
```

超 20 KB 的两件均为已登记的 `.json` 数据表，不在钩子扩展名内，非代码；代码文件 0 件超限。

## ⑥ 逐条自证不违反最高要求 1—5

1. **功能完整**：seq 689／GM-320 的「确实重排才提示」现在由文档级事实回答——同一轮级事实下两文档给出不同答案
   有可运行证据（`689-document-reorder.test.js:32`）；轮级事实照旧出料但不再进文案（`:48` 锁缺省 false）。
   `689-reorder-fact` 三态与零参数视图回调保留；688 锚点单一实现断言保留。全量 0 fail。无 seq 丢失。
2. **模块化**：`view-anchor.js` 单一职责（移走「视口顶部作品是谁」则其全部输出共灭），纯函数式 DOM 读、无状态、
   零 import；依赖单向（waterfall 组件 → 依赖更少的纯读模块）。无新增 `extends`；新增可变状态只有 `store.js` 内
   `waterfallUi.orderChanged`，属既有 `@state-holder`（`store.js`）持有，写入口唯一、读口复用既有 `getWaterfallUi`；
   `similarity-session` 仍全部状态在工厂闭包内。所有改动文件 < 20 KB。
3. **禁止补丁套补丁**：通知文案的「已重排」只剩一个权威来源（`store.orderChanged` → `reorderedOf`），旧来源
   `fact.reordered` 被删除而非并存；未加 `reorderedOf ?? fact.reordered` 之类兼容层。
4. **禁止给不存在的东西加判定**：`setWaterfallOrderChanged` 有真实调用方（组件两处），`orderChanged` 有真实读方
   （`main.js` 注入）；未加无调用方的公开面、未对服务端已保证的不变量重复校验、未加不可达分支或「以后可能」回退；
   `reorderedOf?.()` 是唯一缺省语义且被用例锁定。
5. **必须留下良好的修改空间**：同一事实（本文档是否重排）只存 `waterfallUi.orderChanged` 一处；组件只负责写、
   会话只负责读，文案判定无第二份副本；锚点逻辑移出后组件只留转调，后续改锚点算法不牵动组件结构。

## ⑦ 例外与偏差（如实登记，不隐藏）

### 7.1 超出派单允许清单的一处写入

`tests/unit/waterfall/similarity-session.test.js:21`（不在允许清单内）增 `reorderedOf: () => true`。
原因：该文件 `:35` 既有断言 `notified[0].reordered === true` 原本由 `fetchRound` 的轮级 `reordered` 驱动；
来源按本单删除后，不改数据源则全量必红（`true → false`）。本次只换数据来源、**断言与意图一字未改**；
属于派单「收尾清理：等仍把 reordered 塞进 fetchRound 假事实的用例」的同一类。若不改，绿态判据不可达。

### 7.2 `688` 断言计数与本单文字不符（按真实代码取数）

派单写「`WaterfallPage.vue` 内 `visibleAnchorWorkId(` 出现 2 次（import＋调用）」；实际 import 行不含 `( `，
且 `:313` `this.visibleAnchorWorkId()` 也是一个带括号引用，故组件内为 3 处。断言按真实事实写成 3，并加
「实现文件定义 1 处＋签名 `(rootEl)`＋组件内无 `getBoundingClientRect`」，比纯计数更能证明「只有一处实现」。

### 7.3 并行单在途导致的瞬时红（非本单缺陷）

13:05 一次全量出现 2 条失败（`689 两文档各自回答重排` 与 `M1 端点`），均为服务端单 `r11-b04e` 在途改动所致
（响应体新增 `reordered`、其精确键集断言尚在更新，文件 mtime 为当刻）。该单收口后复跑，全量 0 fail（§④）。
本单未改服务端任何文件，也未改其用例。

### 7.4 未跑 e2e、未提交

按派单要求不跑 e2e（只清理了 `similarity-subscription.spec.js:53` 的失效载荷字段）；未 `git commit`。
