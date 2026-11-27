# B05 M5 整改报告 r13-b04：重排事实改为「本文档在整轮窗口内的可见序变化」

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，本单派单原文同）。
来源：二审 r6 `artifacts/B05/review-m5/B05M5-build-second-r6.md:66–71`（阻断 1）。

根因按派单固定为：**该文档是否重排＝该文档在「本轮检索开始」到「本轮完成被应用」之间，
自己显示的可见序是否变化**。服务器只能拿自己的版本当基线（丢响应/抢先提交即错），
页面单次刷新的前后比较也不够（重排可能已由更早的普通刷新应用）。服务端文档级 `reordered`
已删除，判定只在页面侧完成：会话在 `similarity-started` 取基线，完成应用后再取一次比较。

## ① 逐条改法

### 1.1 新 `src/web/waterfall/card-sequence.js`（纯函数，唯一判定点）

`card-sequence.js:1–15`：

```js
export function cardKey(card) { return `${card.workId}|${card.pageKey ?? ''}`; }
export function sequenceOf(cards) { return cards.map(cardKey); }
export function orderChanged(beforeKeys, afterKeys) {
  if (beforeKeys.length !== afterKeys.length) return true;
  return beforeKeys.some((key, index) => key !== afterKeys[index]);
}
```

卡片身份＝作品＋图片页（同 workId 不同页是两张卡）；无基线由调用方给 `[]`。

### 1.2 `src/server/waterfall/snapshot.js`：撤回文档级 `reordered`

- 删除 `clusterKey`／`orderChanged` import 与顶部相关注释；注释改为指向页面侧判定
  （`snapshot.js:6–8`）。
- 删除 `freeze` 内的 `reordered` 计算与返回字段，回到 `:60`
  `return head(snapshot, initialPage);`。`head()` 未加任何字段。

### 1.3 `tests/integration/waterfall/routes.test.js`：M1 精确键集删回 `'reordered'`

`:70` 精确键集恢复为不含该字段的 10 键（`anchor/items/page/pageCount/pageCountConfirmed/
pageCountKnown/pageSize/totalKnown/version/viewId`）。

### 1.4 删除 `tests/integration/waterfall/689-document-reorder.test.js`

该文件断言 `buildView(...).reordered`，服务端字段删除后不再成立；其 4 卡性质已搬到会话层
（`tests/unit/web/689-document-reorder.test.js`，用两个不同序列表达）。删除证据：

```
PS> Test-Path tests/integration/waterfall/689-document-reorder.test.js
False
PS> rg -n "reordered" tests/integration/waterfall
(no output, exit 1)
PS> rg -n "reordered" src/server/waterfall
src/server/waterfall\order.js:19:  // 解释成「无筛选」——那会让完成事件的 reordered 与实际可见序分叉（GM-320）。
```

唯一命中是 `order.js` 注释（该文件属本单禁改范围，且只是对 GM-320 的注释引用，不是字段）；
`snapshot.js` 无命中，响应键集由 routes 用例反证。

### 1.5 `src/web/waterfall/similarity-session.js`：基线捕获与完成时比较

- `:22` 形参 `reorderedOf` → `sequenceOf`；`:29` 新增 `const baselines = new Map();`
  （artistId → 轮开始时键数组）。
- **注入方式只保留一种**：`:30–31` 单一槽 `let sequenceProvider = sequenceOf;`，
  `:273–275` `provideSequence(read)` 覆盖同一槽（`null` 即撤销）。没有「构造注入失败再回落」
  的第二源链；构造参数只是初值，页面注册是生产写者。
- `handleWaterfallEvent` `:220–224`：`similarity-started` 时
  `baselines.set(artistId, sequenceProvider?.(artistId) ?? [])`，仍返回 `flushChain`；
  `similarity-complete` 分支不变。
- `consumeCompletion` `:160–164`：在 `await applyToViewers()` 成功并复核范围之后，

```js
const before = baselines.get(artistId);
const after = sequenceProvider?.(artistId) ?? [];
const reordered = before ? orderChanged(before, after) : false;
baselines.delete(artistId);
const detail = { artistId, roundId, reordered, completedSeq: fact.completedSeq };
```

没有基线（未收到 started，如页面在轮开始后才打开）＝`false`，不猜、不回落到轮级事实；
应用失败路径不取也不删基线，重试成功后仍按同一基线比较。
- 顶部注释 `:6–11` 改写为新语义：轮窗口内本文档可见序是否变化，只进通知载荷供 GM-320 文案。

### 1.6 `WaterfallPage.vue` / `store.js` / `web/main.js`

- `WaterfallPage.vue:169` 注册序列源：`this.$similarity?.provideSequence?.(() => this.items);`；
  `:179` 销毁时撤销同一槽（不留退役组件的闭包）。
- 删除 `:201`、`:324` 两处 `setWaterfallOrderChanged(payload.reordered === true)` 及 import
  （现 `:81` import 不再含该名）。
- `store.js`：删除 `waterfallUi.orderChanged` 字段与 `setWaterfallOrderChanged` setter
  （`:327–330` 原位置现为跳页清点注释）；`getWaterfallUi` 未动。
- `main.js:9` 不再 import `getWaterfallUi`，`:55–61` 创建会话不再注入 `reorderedOf`。

### 1.7 用例（红 → 绿）

- 新 `tests/unit/web/689-card-sequence.test.js:7/14/22`：cardKey（含 `pageKey=null`）、
  sequenceOf、orderChanged（等长换位／长度变化／完全相同／空基线）。
- 改写 `tests/unit/web/689-document-reorder.test.js`：正常 `:49`、丢响应 `:69`、
  抢先刷新 `:96`、无基线 `:110`。
- `tests/unit/waterfall/689-reorder-fact.test.js:31/37`：按新注入（`sequenceOf`＋started）改数据来源，
  断言意图不变（视图零参数、通知随文档可见序）。
- `tests/unit/waterfall/similarity-session.test.js`：同一轮只消费一次用例改注入 `sequenceOf`
  并补 `similarity-started`（`:22`、`:36`），`reordered=true` 断言保留。

## ② 三条场景红/绿实际输出

### 红态（改前实现，`node --test tests/unit/web/689-document-reorder.test.js`）

```
ℹ pass 1
ℹ fail 3
✖ 689 正常完成：轮开始 [1,2,3,4] → 应用后 [2,3,1,4] → reordered=true
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  false !== true
✖ 689 丢响应：第一次应用失败不通知，重试成功仍只发一次 true
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  false !== true
✖ 689 抢先刷新：轮开始后普通刷新先应用 [2,3,1,4] → 完成仍报 reordered=true
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  false !== true
```

同一时刻新纯函数文件尚不存在：

```
✖ tests\unit\web\689-card-sequence.test.js
code: 'ERR_MODULE_NOT_FOUND'
url: 'file:///D:/program%20files/tools/codeg-YDP/src/web/waterfall/card-sequence.js'
```

### 绿态（逐文件，实际输出）

```
=== node --test tests/unit/web/689-card-sequence.test.js ===
ℹ tests 3 / pass 3 / fail 0 / skipped 0
=== node --test tests/unit/web/689-document-reorder.test.js ===
ℹ tests 4 / pass 4 / fail 0 / skipped 0
=== node --test tests/unit/waterfall/689-reorder-fact.test.js ===
ℹ tests 2 / pass 2 / fail 0 / skipped 0
=== node --test tests/unit/waterfall/similarity-session.test.js ===
ℹ tests 4 / pass 4 / fail 0 / skipped 0
=== node --test tests/integration/waterfall/routes.test.js ===
ℹ tests 2 / pass 2 / fail 0 / skipped 0
```

三场景（正常/丢响应/抢先刷新）全部 `reordered=true`；无基线 `false`；丢响应只在重试成功后发一次通知。

## ③ 服务端字段删除证据（`rg`）

```
PS> rg -n "setWaterfallOrderChanged" src/web
(no output, exit 1)                     # store 字段与 setter 已删

PS> rg -n "orderChanged" src/web
src/web\waterfall\card-sequence.js:12:export function orderChanged(beforeKeys, afterKeys) {
src/web\waterfall\similarity-session.js:13:import { orderChanged } from './card-sequence.js';
src/web\waterfall\similarity-session.js:162:    const reordered = before ? orderChanged(before, after) : false;

PS> rg -n "provideSequence|sequenceOf" src/web
src/web\waterfall\card-sequence.js:7:export function sequenceOf(cards) {
src/web\waterfall\similarity-session.js:22:  sequenceOf,
src/web\waterfall\similarity-session.js:30:  // 可见序的单一注入槽…
src/web\waterfall\similarity-session.js:31:  let sequenceProvider = sequenceOf;
src/web\waterfall\similarity-session.js:273:    provideSequence(read) {
src/web\waterfall\WaterfallPage.vue:169:    this.$similarity?.provideSequence?.(() => this.items);
src/web\waterfall\WaterfallPage.vue:179:    this.$similarity?.provideSequence?.(null);

PS> rg -n "reordered" src/server/waterfall
src/server/waterfall\order.js:19:  // 解释成「无筛选」——那会让完成事件的 reordered 与实际可见序分叉（GM-320）。
```

**判据口径说明（非阻断）**：派单 §判据 的合并命令
`rg -n "setWaterfallOrderChanged|orderChanged" src/web` 写「期望 0 命中」，但 §1 同时要求新增
导出名 `orderChanged` 的判定模块，两者不可能同时成立。按语义拆分核验：setter／store 字段
**0 命中**；`orderChanged` 仅 3 处，全部是单一判定点的定义、import 与唯一调用，无第二处判定。
`src/server/waterfall` 的 `reordered` 仅剩 `order.js` 一条注释（禁改文件，且不是字段）。

## ④ `WaterfallPage.vue` 改前/改后字节

```
改前：19801 B
改后：19693 B        # -108 B（净减两处 setWaterfallOrderChanged，加注册/撤销各一行）
```

## ⑤ 全量 `node --test` 末段

```
ℹ tests 1199
ℹ suites 0
ℹ pass 1198
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 36223.0344
```

四条校验器同批复跑：

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1096
```

## ⑥ 体积计数

```
Get-ChildItem src,tests -Recurse -File | Where-Object { 钩子扩展名 -and $_.Length -gt 20000 }
COUNT=0
```

## ⑦ 逐条自证不违反最高要求 1—5

1. **功能完整**：二审 r6 阻断 1 的三条实测场景均有可运行用例（正常 `689-document-reorder.test.js:49`、
   丢响应 `:69`、抢先刷新 `:96`）与无基线反例 `:110`；红态三条 `false !== true` 已贴，绿态全绿。
   服务端字段删除后 M1 键集精确断言与集成用例同步收口，无 seq 覆盖丢失。
2. **模块化**：新增 `card-sequence.js` 为纯函数、无 import、无状态，单一职责＝可见序判定；
   依赖单向 `similarity-session → card-sequence`，领域（session）不依赖 Vue/DOM；
   注入采用单一槽（构造初值＋页面覆盖），未新增 `extends`、未新增模块级可变状态；
   删除了 store 的 `orderChanged` 可变字段与 setter；`WaterfallPage.vue` 19,693 B < 20,000 B。
3. **禁止补丁套补丁**：删除服务端文档级判定这一第二权威，只保留页面侧一个判定点；
   无覆写、无兼容层、无迁移修缮。
4. **禁止给不存在的东西加判定**：`head()` 未加字段；无基线不推测、不回落到轮级事实；
   未新增无调用方的公开面（`provideSequence` 有页面注册与销毁两处真实调用）。
5. **必须留下良好的修改空间**：同一事实（可见序）只在一处比较，服务端与页面不再各判一次；
   删除 store 字段后通知载荷直接由会话产出，改动面集中在 3 个产品文件＋1 个新纯函数文件。
