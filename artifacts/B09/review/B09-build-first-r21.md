# B09 施工一审增量 r21（N24 残留复核）

## §0 对象与指纹

审核对象＝整改 r20（`artifacts/B09/build/report-b09-remediation-r20.md`，自述 DONE 1）后的当前工作树；
上一轮一审为 `artifacts/B09/review/B09-build-first-r20.md`（PASS 3 / FAIL 1，残留为勾选提示被检索 note 掩盖）。

| 文件 | 字节 | SHA-256 | mtime（+08） |
|---|---:|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 16492 | `64D51CCFB32C989C84B396FB8FA590B55A9E4E9230C960F4FD470BE784C4341B` | 11-24 06:42:27 |
| `tests/unit/web/525-selection-message-visible.test.js` | 3611 | `6D4A7A6823CB7035BC6777B3C5C67895AFFAC07B476D2C7A3F4984199EA69340` | 11-24 06:42:47 |
| `src/web/misc-search/artist-search.js` | 6610 | `3B0D3CD0BA5ECB93E6C22421FA7E76D68978651D3ABE1D87BD1376860329C824` | 11-24 06:02:00 |
| `src/web/artist-panel/panel-selection.js` | 1641 | `3A934E238906B20035C38545D2C53484A84D78D49D9D790DBD8053997F43C420` | 11-24 06:12:14 |

产品改动面只有 `ArtistPanel.vue`（16259 → 16492，+233）；新增一条 525 用例。06:40 之后 `src`＋`tests`
没有其他改动。`D:/tmp/b09-r21/snapshot/` 为当前 `src` 的只读副本，`ArtistPanel.vue` 哈希与上表相同；
`rig-r21.mjs` 按该副本装载真实 Vue 2.7 组件和真实 `messageText`。

本轮自建探针：`D:/tmp/b09-r21/probe-message.mjs`（四类文本＋PanelHeader vnode）、
`probe-error-real.mjs`（真实检索失败＋勾选失败＋重试）、`full-r21.txt`（全量复跑记录）。
产品、用例、账目、既有审核资产均未改写；唯一落盘为本报告。

## §1 提示位组合

**代码口径。** 模板只绑定 `:message="messageText"`（`ArtistPanel.vue:18`）；组合点唯一：
`messageText()` 把 `search.error`、`search.note`、`selectionError` 三段非空文本用全角 `；` 连接
（`:177-180`）。`PanelHeader.vue:65` 将该值原样渲染为 `data-testid="panel-search-message"` 的状态行。

**note＋勾选 503**（`node D:/tmp/b09-r21/probe-message.mjs`，exit 0；真实多命中和真实 selection 503）：

```text
A {"note":"命中 3 位，无法唯一定位","selectionError":"勾选未保存",
   "messageText":"命中 3 位，无法唯一定位；勾选未保存"}
```

两类事实同处一条提示；`split('；').length === 2`，没有谁压掉谁。

**检索 error＋勾选失败**（`node D:/tmp/b09-r21/probe-error-real.mjs`，exit 0；真实检索失败＋真实 selection 503）：

```text
A {"error":"识别失败（upstream_unreachable）","selectionError":"勾选未保存",
   "messageText":"识别失败（upstream_unreachable）；勾选未保存","identifyBefore":1}
A-retry {"before":1,"after":2,"error":"识别失败（upstream_unreachable）"}
B {"error":"检索失败，请重试","selectionError":"勾选未保存",
   "messageText":"检索失败，请重试；勾选未保存","getBefore":1}
B-retry {"before":1,"after":2}
```

识别失败与本地检索失败两种形态都与勾选失败同时可见；重试仍按原 `form` 重发（identify `1→2`，本地 GET
`1→2`），错误文本不被勾选失败替换。

**渲染断言**（同一探针）：用真实 `PanelHeader` 模板编译并渲染
`message="命中 3 位，无法唯一确定；勾选未保存"`，vnode 中 `panel-search-message` 恰有 1 个节点，文本与该串逐字相同：

```text
F {"nodes":1,"text":"命中 3 位，无法唯一确定；勾选未保存"}
```

**判定：PASS。** note＋勾选、error＋勾选两类组合均同时可见；重试语义未回退。

## §2 单事实与唯一组合点

**单事实保持原文**（`probe-message.mjs`，exit 0）：

```text
C1 {"note":"命中 3 位，无法唯一定位","messageText":"命中 3 位，无法唯一定位"}
C2 {"selectionError":"勾选未保存","messageText":"勾选未保存"}
C3 {"messageText":"检索失败，请重试"}
```

三种单事实均与输入原文逐字相同，没有前后分隔符、空段或占位文案；空集合的组合结果为空串
（同探针 E：成功勾选后 `selectionError:""`、`messageText:""`）。

**组合点唯一。** 同探针静态计数：

```text
G {"bindings":1,"oldPriority":false,"messageDefs":1}
```

`rg -n ':message=|messageText|selectionError|search\\.error\\s*\\|\\||search\\.note\\s*\\|\\|'`
在 `src/web/artist-panel`＋`src/web/misc-search` 只命中：
`ArtistPanel.vue:18` 一处 `:message="messageText"`、`:178` 一处 `messageText()` 定义、
`:179` 的三段组合，以及 `selectionError` 的读写点。旧优先级表达式
`search.error || search.note || selectionError` 已不存在；模板没有第二处 `message` 绑定，也没有第二套把
note／selection 分派的组合。

`EmptyState` 仍用 `emptyErrorText`（`ArtistPanel.vue:170-176`）在列表为空时展示 `search.error`；这是既有
空态文案通道，只消费 error，不参与 note／selection 组合，也未新增分派分支。按最严口径记为 §6 O-03。

**判定：PASS。** 单事实无多余分隔；组合只有 `messageText` 一处，旧优先级表达式清除。

## §3 selectionError 写入面

**代码口径。** `selectionError` 初值为空串（`ArtistPanel.vue:129`）；唯一失败写入点是
`selectionFeedback(result)`：`result.failed.length === 0 ? '' : '勾选未保存'`（`:337-339`）。
两个调用方都把它接在真实 `writeSelection` 结果之后：单项 `onSelect`（`:341-348`，调用 `:343`）、
批量 `onSelectBatch`（`:351-356`，调用 `:353`）。`writeSelection` 仍返回 `{ok, failed}`，失败项来自
真实 POST 的 `!res.ok` 或异常（`panel-selection.js:21-36`）。

其他写入只有清除：输入（`ArtistPanel.vue:273`）与显式提交（`:277`）。`rg -n 'selectionError\\s*=' src/web`
的全部命中即为 `:273`、`:277`、`:338`，没有第三处赋值、没有占位文案、没有回退分支。

**行为取证。** `probe-message.mjs` 中：

```text
E {"selectionError":"","messageText":""}          // selection 返回 ok:true
A {"selectionError":"勾选未保存",...}              // selection 返回 503
```

成功勾选不产生失败文案；真实 503 才产生。没有把检索错误、空结果或“以后可能失败”的预判写进该字段。

**判定：PASS。**

## §4 回归与 gate

| 项 | 命令 | 实际输出 | exit |
|---|---|---|---|
| 新用例 | `node --test --test-timeout=60000 tests/unit/web/525-selection-message-visible.test.js` | `tests 4 / pass 4 / fail 0`，`duration_ms 213.3076` | 0 |
| 525 单面 | 9 个 `tests/unit/web/525-*.test.js` | `tests 42 / pass 42 / fail 0 / skipped 0`，`duration_ms 730.3058` | 0 |
| B09 定向 | 39 文件（`tests/unit/misc-search`＋`tests/unit/web 52[2-6]-*`＋`tests/integration/misc-search`） | `tests 168 / pass 168 / fail 0 / skipped 0`，`duration_ms 2716.5744` | 0 |
| B03 侧栏 | 19 文件（`*artist*`／`*panel*`／`525-*`／`526-*`／`store.test.js`） | `tests 66 / pass 66 / fail 0 / skipped 0`，`duration_ms 3238.0316` | 0 |
| 全量（复跑） | `node --test --test-timeout=60000` | `tests 1593 / pass 1592 / fail 0 / skipped 1`，`duration_ms 36898.8312`（记录 `D:/tmp/b09-r21/full-r21.txt`） | 0 |
| 下载域单跑 | `tests/unit/download`＋`tests/integration/download`，51 文件 | `tests 84 / pass 84 / fail 0`，`duration_ms 6556.4402` | 0 |
| 体积 | `src`＋`tests`，11 扩展名，`>20000` | `CODE_COUNT=0`；`ArtistPanel.vue 16492 B`、新用例 3611 B | — |
| 校验器 | 四命令末行 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1321` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r21/contract.json --seqs 522-526` | `SNAPSHOT modules=286 seq=71/5 missing=0 state=1` | 0 |
| 结构探针 | `node D:/tmp/b09-r21/edges.mjs` | `hostFields:0,hostMethods:0,wholeInstanceArgs:0,publicExports:["asHttpUrl","createSearchSession"]`；两种宿主适配均 `uidHits:[7]` | 0 |
| 继承／状态 | `rg` 四目录 `extends`；`rg '@state-holder' src` | `extends` 零命中（exit 1）；唯一 `artist-focus.js:4`（exit 0） | 1／0 |

**全量首跑有一次未复现失败。** 首次全量在 tail 只留下断言
`actual: 0, expected: 200, operator: 'strictEqual'` 后退出 1，用例名未保留；立即全量复跑为
`1593/1592/0/1`，下载域 51 文件单跑 `84/84` 通过。该次失败与 06:14—06:26 并行落盘的下载域改动时间相邻，
按并发批次偶发处理并记 §6 O-01；gate 取复跑结果，不把一次未复现失败计作 B09 回归。

`verify-batch-table B09` 仍 `SKIP T6 无 fill.json`、`统计：（待填） 5`，为既有账目状态，本轮不加新欠账。

## §5 结构四子条与五项表态

**增量范围。** 本轮产品改动只有 `ArtistPanel.vue` 的提示位组合（16259 → 16492 B）与一条新用例；`artist-search.js`、
`panel-selection.js` 字节与 r20 一致（§0 指纹），未新增模块、未改导出面。

| 子条 | 判定 | 证据 |
|---|---|---|
| 依赖接口不依赖实现 | PASS | 未新增 import（`import` 面仍为 `ArtistPanel.vue:68-96`，其中 `writeSelection` 来自 `panel-selection.js:21` 的导出、检索会话来自 `artist-search.js:19` 的 `createSearchSession`）；组合只读 `this.search`（`ArtistPanel.vue:126`，`session.state`）既有的 `error`／`note` 两字段，旧优先级表达式本就消费同样三字段，本轮未扩大读面。 |
| 单一职责 | PASS | `messageText` 是纯派生视图（`:178-180`）：输入＝`search.error`／`search.note`／`selectionError`，输出＝一行提示文本；移走「提示位组合」这一问题，失效的只有 `:18` 的绑定与 `:178`，检索会话（`artist-search.js`）、勾选写面（`panel-selection.js`）与列表渲染均不受影响；不承担检索、勾选或布局职责。 |
| 组合优先于继承 | PASS | `rg -n '\bextends\b' src/web/misc-search src/server/misc-search src/web/artist-panel` 零命中（exit 1）；新逻辑为 computed 组合既有字段，无继承、无覆写。 |
| 状态纪律 | PASS | 模块级可变状态登记唯一仍为 `artist-focus.js:4`（`rg -n '@state-holder' src` 仅此一条）；`selectionError` 是组件实例 data（`ArtistPanel.vue:129`），非模块级全局；无新增未登记持有者。 |
| 单文件 ≤20 KB | PASS | 钩子扩展名过滤后 `Get-ChildItem src,tests ... >20000` → `CODE_COUNT=0`；`ArtistPanel.vue 16492 B`、新用例 3611 B；`.git/hooks/pre-commit` 仍 `LIMIT=20000` 且保留原文 `Split by feature before committing...`。未过滤计数为 2，均为既有 JSON 数据文件 `src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B），不在钩子扩展名清单内。 |

**五项表态（按当前文件，覆盖本轮改动面）**

1. **功能完整 —— PASS。** note＋勾选 503：`probe-message.mjs` A 行 `messageText:"命中 3 位，无法唯一确定；勾选未保存"`，
   同探针 F 行 vnode `{"nodes":1,"text":"命中 3 位，无法唯一确定；勾选未保存"}`；检索 error＋勾选失败：`probe-error-real.mjs`
   A 行 `"识别失败（upstream_unreachable）；勾选未保存"`、B 行 `"检索失败，请重试；勾选未保存"`；单事实原文：C1／C2／C3；
   真实重试未回退：A-retry `identify 1→2`、B-retry `GET 1→2`。用例
   `tests/unit/web/525-selection-message-visible.test.js` 4 条（`525 检索 note 与勾选失败同时出现时，提示位两者都可见` 等）
   `tests 4 / pass 4 / fail 0`；seq 525 无遗漏。
2. **模块化 —— PASS。** 四子条见上表全 PASS；领域可脱离 UI 测试：新用例仅在 node 内编译 `PanelHeader` 模板并求值 computed
   （`525-selection-message-visible.test.js:60-76`），不依赖浏览器或 e2e；525 套件 9 文件 `42/42` 全过。
3. **禁止补丁套补丁 —— PASS。** 组合只有一个权威实现 `ArtistPanel.vue:178-180`；旧优先级表达式
   `search.error || search.note || selectionError` 全 `src` 零命中（`oldPriority-hits=0`）；`messageText()` 定义 1 处、
   `:message=` 绑定 1 处（`:18`）；`selectionError` 仅此组件写读、无第二套显示分派，无兼容分支或旁路实现。
4. **禁止给不存在的东西加判定 —— PASS。** `filter(text !== '')` 是组合本身必需的「空段不产生分隔」处理，非对上层不变量的重复校验
   （三段均可合法为空）；无占位文案、无回退分支、无不可达分支；`selectionError` 初值 `''`（`:129`），唯一失败写入来自真实
   `writeSelection` 结果的 `result.failed.length > 0`（`:337-339`），调用方只有 `onSelect`（`:341-348`）与
   `onSelectBatch`（`:351-356`），其余写入仅为清除（`:273`／`:277`）。
5. **必须留下良好的修改空间 —— PASS。** 调整顺序／分隔符只改 `:179` 一行；新增一类事实只向同一数组追加一项；三类事实的生产方仍各自独立
   （检索 error／note 由 `artist-search.js` 会话写，勾选失败由 `selectionFeedback` 写）；提示文本单一表示，`PanelHeader.vue:65`
   只负责渲染，不重复判断优先级。

## §6 观察

- **O-01（回归观察，非阻断）** 全量首跑一次未复现失败（tail 仅 `actual: 0, expected: 200`，用例名未保留，exit 1）；立即复跑
  `tests 1593 / pass 1592 / fail 0 / skipped 1`，下载域 51 文件单跑 `84/84`，按并行批次偶发处理，不判 B09 回归。
- **O-02（测试技法，非阻断）** 新用例以源码切片提取 `messageText` 函数体
  （`525-selection-message-visible.test.js:27-33`）并用 `with(scope)` 求值模板表达式（`:35-39`），与组件源文本的缩进与闭合位置耦合；
  当前可用且覆盖真实表达式，日后若改写 computed 布局需同步调整，不属产品缺陷。
- **O-03（既有通道，非阻断）** 列表为空时 `EmptyState` 走 `emptyState()`／`emptyErrorText()`（`ArtistPanel.vue:170-176`），只展示
  `search.error`；它回答「空列表原因」而非「状态行」，不参与 note／selection 组合，也不是第二套组合分派。
- **O-04（既有清理口径，非阻断）** `selectionError` 仅在输入（`:273`）、显式提交（`:277`）与下一次勾选结果（`:338`）被清除；
  `retry()`（`:293-295`）与确认后刷新（`:300-303`）不清除，失败文案会保留到下一次输入／提交／勾选。文案仍对应真实历史失败，不构成虚假提示。
- **O-05（账目，非阻断）** `verify-batch-table B09` 仍 `SKIP T6 无 fill.json`、统计 `（待填） 5`，为既有账目状态，不影响本轮代码判定。

B09_BUILD_REVIEW: PASS 7 / FAIL 0
