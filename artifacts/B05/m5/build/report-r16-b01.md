# B05 M5 整改 r16-b01 报告（二审 r9 F-01 / B01）

范围：整轮完成刷新被并发的保位刷新抢先时，完成路径重发无锚刷新直到本次完成提交。
未改 `similarity-session.js`、`src/server/**`、e2e 脚本、`dist/`；未提交；未新增 `extends`、
模块级可变状态、兼容分支、定时器轮询。

## ① 根因与改法

根因（改动前 `src/web/waterfall/WaterfallPage.vue`，快照 `.tmp-src/web/waterfall/WaterfallPage.vue`）：

- `WaterfallPage.vue:326`（改前）`if (payload.version < this.wf.version) return true;`——把「已被更新的刷新取代」
  当成「已应用」。
- `WaterfallPage.vue:287-292`（改前）`applySimilarityCompletion` 拿到 `true` 就 `window.scrollTo(0, 0)` 并返回已应用。
- 交错时序：完成请求在服务端按无锚 `v2/page=1` 出料（响应延迟）→ 保位刷新以作品 41 为锚提交 `v3/page=2` →
  完成响应 `v2` 到达被丢弃，但返回 `true`；页面停在 `page=2 first=41`，违反 GM-319「整轮完成回第 1 页」。

改法（行号均为改后，`rg -n` 复核）：

- `src/web/waterfall/refresh-channel.js:6` `createRefreshChannel`：刷新通道的唯一实现——请求体构造
  （`:32` 无锚＝第 1 页，带锚＝保位）、版本归属、提交结果。返回值改为三态：
  `'superseded'`（`:36` 本份已被更新刷新取代）／`'failed'`（`:37`、`:48`）／`'applied'`（`:44`）。
  按功能边界从组件移出（改后组件一度 20,068 B，超 20 KB 硬限，属我这次改出来的，必须预拆而非事后压缩）。
- `src/web/waterfall/completion-refresh.js:6` `runCompletionRefresh({ refresh, stillOurs })`：
  只有 `'applied'` 才算完成（`:9`）；`'superseded'` 且仍属本视图时重发（`:11`）；失败不重取，交正常入口重试。
- `src/web/waterfall/WaterfallPage.vue:306-314` `applySimilarityCompletion`：装配重取驱动，
  `refresh` 恒为 `{ keepPosition: false }`（`:309`，无锚），`stillOurs`＝未销毁且 `wf.viewId` 未变（`:310`）；
  提交成功后才 `scrollTo(0, 0)`，且只此一处。
- `src/web/waterfall/WaterfallPage.vue:169` 装配刷新通道；保位刷新（`onBlacklistChanged` `:323`）与主动筛选
  （`onStrictChange` `:295`）语义不变：被取代仍按既有早退，不进入重取。

单一权威：「是否已应用」只由 `applyView` 的提交结果判定（`refresh-channel.js:37` 的 `applyView(payload)`），
未新增第二个已应用标记。退出条件只有两条：组件销毁、`wf.viewId` 变化。

## ② 红态实跑输出

用例：`tests/unit/web/688-completion-refresh-race.test.js`（夹具按派单钉死：可控 Promise 假函数、
假 `applyView` 记录每次提交、`scrollTo` 计数器；不起 SQLite／HTTP，不加载整份组件依赖图）。

先按「用例（红）→ 实现（绿）」落盘：用例写成后、实现改动前跑同一文件——

```
✖ 688 完成响应晚于保位刷新到达：重发无锚刷新并回第 1 页，回顶只一次
✔ 688 完成刷新一次即成功（无交错）：行为不变，第 1 页且回顶一次
✖ 688 被取代后组件销毁：停止重取，返回未应用，不回顶
✖ 688 被取代后浏览范围变化：停止重取，返回未应用，不回顶
✖ 688 保位刷新被取代仍按既有早退：不重取、不回顶
✖ 688 完成入口只有一个提交点与一处回顶
ℹ tests 6
ℹ pass 1
ℹ fail 5
```

其中第 1 条失败即本单缺陷（`applySimilarityCompletion` 未重取）。第 2—6 条此时的失败是
「旧组件方法 + 新模块」混用造成的：旧 `refreshView` 还在组件内（直接 `fetch`），新 `refresh-channel.js`
已落盘但无人装配，夹具把两者拼在一起后响应形状对不上。这批失败不计入缺陷证据。

缺陷本身用改动前组件原文直接复现（旧式响应对象、真实交错顺序：先 `v3/page=2`、后 `v2/page=1`）：

```
完成入口返回= true
刷新请求数= 2
已提交= [{"v":3,"page":2}]
最终 page= 2 （GM-319 要求 1）
scrollTo 次数= 1
```

即：完成响应被丢弃却返回「已应用」，页面停在 `page=2`，且照旧回顶一次。

## ③ 绿态

逐文件：

```
node --test tests/unit/web/688-completion-refresh-race.test.js
ℹ tests 6  ℹ pass 6  ℹ fail 0  ℹ skipped 0

node --test tests/unit/web/688-refresh-body.test.js
ℹ tests 4  ℹ pass 4  ℹ fail 0  ℹ skipped 0

node --test tests/unit/waterfall/689-page-navigation.test.js
✔ 5/5 pass

node --test tests/unit/platform/egress-whitelist.test.js
✔ 3/3 pass
```

全量（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，末四行）：

```
ℹ tests 1125
ℹ pass 1124
ℹ fail 0
ℹ skipped 1
```

另：`node node_modules/vite/bin/vite.js build --outDir .tmp-src/vite-check-b01` 退出码 0（635 modules，
组件可编译）；产物已删除，`dist/` 未动。

三条必测断言（派单原文）逐条对应：

1. 完成 `v2` 晚于保位 `v3` 到达 → 第 3 次请求无锚、`page === 1`、`scrollTo === 1`：
   `688 完成响应晚于保位刷新到达：重发无锚刷新并回第 1 页，回顶只一次`。
2. 无交错 → 请求数仍为 1、`page === 1`、`scrollTo === 1`：
   `688 完成刷新一次即成功（无交错）：行为不变，第 1 页且回顶一次`。
3. 销毁／范围变化 → 不再发请求、返回 `false`、`scrollTo === 0`：
   `688 被取代后组件销毁：停止重取，返回未应用，不回顶`、
   `688 被取代后浏览范围变化：停止重取，返回未应用，不回顶`。

## ④ 体积

| 文件 | 字节 | 20 KB |
|---|---|---|
| `src/web/waterfall/WaterfallPage.vue` | 18,536（改前 19,472） | 通过 |
| `src/web/waterfall/refresh-channel.js`（新增） | 2,523 | 通过 |
| `src/web/waterfall/completion-refresh.js`（新增） | 977 | 通过 |
| `tests/unit/web/688-completion-refresh-race.test.js` | 7,866 | 通过 |
| `tests/unit/web/688-refresh-body.test.js` | 3,661 | 通过 |

```
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }   → 仅 pinyin-table.json、tag-cn.json
CODE_COUNT=0
```

四条校验器末行：

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1095
```

## ⑤ 五项逐条自证

1. **功能完整**：本单义务段（完成路径被取代后重取、提交后才回顶且一次、退出条件两条、保位与筛选语义不变）
   由 6 条用例覆盖并有实跑输出；未交付项无（本单 seq 688 的全部断言已落地）。红态与绿态输出见 ②③。
2. **模块化**：依赖单向 `WaterfallPage.vue → refresh-channel.js / completion-refresh.js`（函数注入，
   不反向 import 组件）；刷新通道为单一职责（请求体＋版本归属＋提交结果），移走它则刷新与完成两条路径一起失效；
   无 `extends`（新增均为函数）；无新增全局/模块级可变状态——两个新模块只有函数内的 `const`（局部变量），
   无模块级 `let`／`Map`／缓存；`tools/export-contract.mjs` 本次快照 `stateHolders=[]`（登记由代码内
   `@state-holder` 承载，本轮未新增）；单文件均 ≤20 KB。
3. **禁止补丁套补丁**：刷新请求体与版本判定仍只有一处权威实现（`refresh-channel.js`），旧的组件内实现整段删除而非旁路；
   完成路径复用同一刷新通道，未新增第二个已应用标记。
4. **禁止给不存在的东西加判定**：`runCompletionRefresh` 只处理 `'superseded'`（实际发生）与 `'applied'`／`'failed'`
   三态，没有回退分支、没有「以后可能」的开关；未对上层已保证的不变量重复校验。
5. **必须留下良好的修改空间**：新增能力是「一个入口＋一个策略」，不触碰翻页、预览、黑名单；三态返回值取代布尔
   使「已应用／被取代／失败」不再由同一真值兼职；同一事实（是否已应用）只有一处表示。

## 遗留说明

- 既有 `688-refresh-body.test.js` 的取源位置随刷新通道迁移，改为直接调 `createRefreshChannel` 断言**实际请求体**
  （原为源码文本断言），覆盖不减、判据更硬。
- e2e 未重跑：`dist/web` 由派单冻结、e2e 脚本禁改；`688-completion-rescroll`／`1068-keep-position` 断言的
  外部行为（完成回顶一次、保位不滚动）未变，且已由本单单元用例在方法级复现同一时序。
