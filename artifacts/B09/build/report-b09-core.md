# B09 杂图反向搜图 · 第一段（纯逻辑编排）

范围：seq 522—524 的编排、判定、分组。不含持久化、目录枚举、读面、前端、HTTP、DB。

## 1. 输入（只读三处）

- 规则：`ledger/rules.jsonl` 第 522/523/524 行＝`G-CAND-543`（来源顺序 321）、`G-CAND-544`（核实即停）、`G-CAND-545`（按已核实画师分组）。
- 组织参考：`src/server/similarity/cluster.js`（纯函数＋导出面）、`src/server/similarity/comparator.js`（判定纯函数）。
- 测试写法：`tests/unit/similarity/676-cluster-pages.test.js`。

## 2. 模块与导出（每个导出一个调用方）

| 文件 | 导出 | 调用方 |
|---|---|---|
| `src/server/misc-search/sources.js` | `SOURCE_ORDER` | `createUnconnectedSources()` 内部（`sources.js:12`）；`522-source-order.test.js:29` |
| | `createUnconnectedSources()` | `search-image.js:47`（默认参数）；`522-source-order.test.js:65` |
| `src/server/misc-search/verify.js` | `judgeSourceResult(result)` | `search-image.js:11`；`523-stop-on-verified.test.js:75` |
| `src/server/misc-search/search-image.js` | `searchImage({image, sources})` | `522/523` 用例（下一段读面接它） |
| `src/server/misc-search/group-results.js` | `groupByArtist(records)` | `524-group-by-artist.test.js`（下一段读面接它） |

依赖方向单向：`search-image.js` → `sources.js`、`verify.js`；`group-results.js`、`verify.js` 无内部依赖。无 `extends`，无模块级可变状态（无 `@state-holder` 需要登记），全部纯函数（`searchImage` 只 await 注入的边界）。

## 3. seq → 用例 → 红 → 绿

红态实测（把实现目录临时移出后运行，随后立即还原）：
```
ERR_MODULE_NOT_FOUND: ...\src\server\misc-search\sources.js   ✖ 522-source-order.test.js
ERR_MODULE_NOT_FOUND: ...\src\server\misc-search\verify.js    ✖ 523-stop-on-verified.test.js
ERR_MODULE_NOT_FOUND: ...\src\server\misc-search\group-results.js ✖ 524-group-by-artist.test.js
ℹ pass 0  ℹ fail 3
```

绿态实测：
```
$ node --test "tests/unit/misc-search/*.test.js"
ℹ tests 19  ℹ pass 19  ℹ fail 0
$ node --test
ℹ tests 1280  ℹ pass 1279  ℹ fail 0  ℹ skipped 1
```

| seq | 义务段 | 用例 | 绿 |
|---|---|---|---|
| 522 | 顺序固定 Y→I→S | `522 来源顺序固定为 Yande.re → IQDB → SauceNAO` | ✔ |
| 522 | 三站都必须有机会被调用 | `522 三站都必须有机会被调用，不得只跑一站` | ✔ |
| 522 | 顺序是数据不是分支 | `522 顺序是数据不是分支：换顺序只换调用次序，判定逻辑不变` | ✔ |
| 522 | 接入状态不得虚构 | `522 生产默认来源未接入：不传来源即零外连、如实回报` | ✔ |
| 522 | 零外连静态守卫 | `522 杂图搜图模块不含任何网络能力（静态守卫）` | ✔ |
| 523 | 核实即停 | `523 核实到原创发布链接＋作者即停止后续来源` | ✔ |
| 523 | 转载不算核实 | `523 只命中转载图继续下一站，命中即停` | ✔ |
| 523 | 相似/相同/无 source 不算 | `523 相似图／相同图不算核实：仍需原创链接与作者` | ✔ |
| 523 | 作者冲突不算核实 | `523 单来源内作者冲突不算核实，继续下一站` | ✔ |
| 523 | 耗尽如实 | `523 三站耗尽：无命中记为 no_match，逐项留痕` | ✔ |
| 523 | 受限/超时不冒充已查 | `523 受限／超时／无法调用：不冒充已查，状态 failed 并逐项记错误` | ✔ |
| 523 | 抛错逐项记录 | `523 抛错的来源按 error 记录，其余来源继续查` | ✔ |
| 524 | 按核实画师分组、数量真实 | `524 按已核实画师分组，数量只来自真实结果` | ✔ |
| 524 | unknown 与 failed 分开 | `524 证据不足进 unknown，与服务失败 failed 分开` | ✔ |
| 524 | 冲突单列 | `524 多候选冲突单列 conflict，不并入任何画师组` | ✔ |
| 524 | 不凭猜测归组 | `524 未核实记录不得凭猜测归组：无 verifiedArtist 一律不进画师组` | ✔ |
| 524 | 不合并原创网址 | `524 分组不合并原创网址：同一画师各图保留各自证据` | ✔ |
| 524 | 顺序稳定 | `524 分组顺序稳定：按首次出现，不依赖字典序` | ✔ |
| 524 | 空输入 | `524 空输入返回空分区` | ✔ |

## 4. 实现要点

- **顺序只表示一次**：`SOURCE_ORDER` 是唯一顺序事实；`searchImage` 按传入数组顺序遍历，不按 `sourceId` 分支。换顺序＝换数组，判定代码不动。
- **停止开关在编排层**：`verify.js` 只回答「这一站的结果算不算核实」，不知道还有没有下一站；`search-image.js` 持有 `stopped`，核实后把余下来源写进 `notQueried`（`reason: 'stopped_after_verified'`），不假装查过。
- **状态收敛**：`verified` ＞ `conflict` ＞ `failed`（任一站非 ok）＞ `no_match`。`failed` 与 `no_match` 严格分开，冲突不冒充画师归属。
- **单事实单处表示**：核实结果只在记录层出现一次（`verifiedArtist`／`verifiedSourceId`／`originalUrl`）；`attempts[]` 只存各站原始证据（`status`／`reason`／`error`／`candidates`／`verdict`）。分组数量＝`images.length`，不另存计数。
- **生产默认零外连**：`searchImage` 的 `sources` 默认参数就是 `createUnconnectedSources()`，不传来源即三站回报 `unavailable / not_connected`。模块内无 `fetch`／`undici`／`node:http(s)`／`net`／`dns`／`tls`，由静态守卫用例守住。

## 5. 三个自答

**① 停搜判定为什么必须在编排层而不在来源边界**

「停不停」是关于「还有哪些站没查」的决定，只有编排层知道剩余序列；单个来源只掌握自己这一次的返回。若把停搜写进来源边界，来源就得知道自己在第几位、后面是谁——顺序事实被复制到每个来源里，改顺序要改 N 处（违反第 3、5 项）。另外来源边界拿到的是「本站是否核实」，而 `notQueried` 的逐项原因、以及「未查」与「查了没中」的区分，本来就只能由编排层产出。用例 `523 核实到原创发布链接＋作者即停止后续来源` 直接断言 `sources[1].calls.length === 0`：来源根本没被调用，说明停止决定发生在调用之前，即在编排层。

**② 三站顺序如果只跑一站，哪条用例会红**

`522 三站都必须有机会被调用，不得只跑一站` 会红：它断言 `attempts` 的 `sourceId` 序列恰为 `['yande','iqdb','saucenao']`、`notQueried` 为空、且每个假源 `calls.length === 1`；只跑一站时 `attempts` 只有一项、后两源 `calls.length === 0`，三条断言同时失败。`523 三站耗尽：无命中记为 no_match，逐项留痕` 也会红（缺两站的 `attempts`）。

**③ 如何证明生产默认零外连**

三重证据：其一，`searchImage({image})` 不传来源时默认注入 `createUnconnectedSources()`，实跑输出 `failed [["yande","unavailable","not_connected"],["iqdb","unavailable","not_connected"],["saucenao","unavailable","not_connected"]] verified=null`，来源实现体只有一条 `return`，没有任何 I/O 语句；其二，用例 `522 生产默认来源未接入：不传来源即零外连、如实回报` 在**不传 `sources`** 的路径上断言三站 `unavailable`／`not_connected`／候选为空；其三，用例 `522 杂图搜图模块不含任何网络能力（静态守卫）` 扫 `src/server/misc-search/*.js` 全文，禁 `node:http|https|net|dns|tls`、`undici`、`fetch(`，命中即红——将来谁给这层加网络能力，这条先红。

## 6. 五项自证

1. **功能完整**：522—524 三条规则逐义务段落用例，19 条全绿，红态可复现（上 §3）。seq→用例名映射即证据。
2. **模块化**：依赖单向（编排→判定/来源），判定与分组是纯函数、可脱离 UI 测试；无 `extends`，无模块级可变状态；单文件最大 6345 B。
3. **禁止补丁套补丁**：每条规则一个权威实现——顺序只在 `SOURCE_ORDER`，核实判定只在 `judgeSourceResult`，停止只在 `searchImage` 的 `stopped`，分组只在 `groupByArtist`。无覆写、无旁路、无兼容层。
4. **禁止给不存在的东西加判定**：五个导出全部有用例调用方；无未使用参数（`sources` 有默认值且被用例覆盖两条路径）；无不可达分支（`judgeSourceResult` 三分支各有用例）；无「以后可能」回退。
5. **良好的修改空间**：新增来源＝往 `SOURCE_ORDER` 加一项＋注入实现，编排不改；改顺序＝换数组；改分组策略只动 `group-results.js`。同一事实单处表示（见 §4 末两条）。

## 7. 未做 / 边界

- 未写 DB、HTTP、目录枚举、前端；`groupByArtist` 与 `searchImage` 当前唯一调用方是用例，第二段读面接入（不在本单范围）。
- 生产三站均未接入：`createUnconnectedSources()` 是唯一生产默认，如实回报 `not_connected`。
