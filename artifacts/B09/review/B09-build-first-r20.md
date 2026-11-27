# B09 施工一审增量 r20（N19／N22／N23／N24 复核）

## §0 对象与指纹

审核对象＝整改 r19（`artifacts/B09/build/report-b09-remediation-r19.md`，自述 DONE 4）后的当前工作树；
该自述只作定位。整改前基线取 r10 冻结副本，绿态取本轮快照（与当前工作树逐字节一致）。

| 文件 | 字节 | SHA-256 | mtime（+08） |
|---|---:|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 16259 | `0DA1D8BA71C0D5FACCF457A873FB7891715680E0069B8BDC6C0296AC4EB5B94E` | 11-24 06:12:15 |
| `src/web/misc-search/artist-search.js` | 6610 | `3B0D3CD0BA5ECB93E6C22421FA7E76D68978651D3ABE1D87BD1376860329C824` | 11-24 06:02:00 |
| `src/web/artist-panel/panel-selection.js` | 1641 | `3A934E238906B20035C38545D2C53484A84D78D49D9D790DBD8053997F43C420` | 11-24 06:12:14 |
| `artifacts/B09/build/entry-table-r19.mjs` | 5158 | `613D93468AF8233D0C52927AEE4DC975996D0B9E9EF0D331964078122126EDF0` | 11-24 06:16:44 |

- 绿态快照 `D:/tmp/b09-fx19/snapshot/` 的两件产品文件 SHA 与上表前两行逐字相同；`rig.mjs` 用完整 `<script>`
  装载真实 Vue 2.7 组件，不是行为替身。
- 红态 `D:/tmp/b09-fx19-red/snapshot/` 为 r10 冻结版：`ArtistPanel.vue` 15637 B / `91C23627E092A323…`、
  `artist-search.js` 6653 B / `23DF0E3D4166E9A5…`，与 r10 二审记录一致，可作整改前对照。
- 本轮自建探针与仓外变异副本均在 `D:/tmp/b09-r20/`；工作树只新增本报告，未改产品、用例或既有审核资产。

## §1 N19 · 初次挂载与异常清零

**代码口径。** 会话在 `data()` 内、`return` 之前装配（`ArtistPanel.vue:112-123`），返回的 `search` 就是
`session.state`（`:126`）；`created()` 只保留计时器、事件订阅与焦点订阅（`:238-243`），不再迟建 `search`。
异常集合 watcher 归零走 `leaveException(true)`（`:225-233`），`leaveException` 切回 `search` 并调用
`restoreSearch(false)`（`:325-330`）；`restore` 只在 `initial` 为真时检查挂载判重，异常清零是非初始路径，
不会被上一次点击拦住（`artist-search.js:164-171`），恢复执行体发同源 GET（`:87`）。

**红态**（r10 冻结副本，`node D:/tmp/b09-fx19-red/lifecycle.mjs`，exit 0）：

```text
mounted ... "errors":[
 {"info":"getter for watcher \"popoverRow\"","message":"Cannot read properties of null (reading 'hits')"},
 {"info":"getter for watcher \"entries.length\"",...},
 {"info":"getter for watcher \"exceptionOrder\"",...}]
actual-zero {"mode":"exception","openSubjects":[],"visible":[],"state":{...,"hits":null,...},
 "calls":[{"method":"GET","url":"/api/artist-panel?q=Y%3A777"}]}
```

**绿态**（`node D:/tmp/b09-fx19/lifecycle.mjs`，exit 0）：

```text
mounted ... "calls":[],"errors":[]
actual-zero {"mode":"search","openSubjects":[],"visible":[2],"state":{...,"hits":[2],...},
 "calls":[{"method":"GET","url":"/api/artist-panel?q=Y%3A777"},
           {"method":"GET","url":"/api/artist-panel?q=Y%3A777"}],"errors":[]}
```

初次挂载三个投影 getter 均不再读 `null`；异常集合真实归零后模式回到 `search`、拿到命中 `[2]`，并恰好多出一条
恢复 GET。绿态末段第三条 GET 出现在探针随后人工再调一次 `leaveException(true)` 之后；自动清零路径只有一条，
第三条不是 UI 可达路径。

**判定：PASS。** 525 套件另有两条 N19 会话用例（`tests/unit/web/525-search-session.test.js:66,80`），
覆盖清零恢复与关闭态点击只查一次；挂载顺序本身由上述真实 Vue 探针取证（见 §7 O-01）。

## §2 N22 · 入口表与脚本

**表与代码。** 重跑 `node artifacts/B09/build/entry-table-r19.mjs`，与报告 §一表格逐行比较：
`REPORT_ROWS=23 REGEN_ROWS=23 DIFF=0`（22 行数据＋表头/分隔）。抽查 11 行，逐行核对函数体：

| 入口 | 文件:行 | 代码事实 |
|---|---|---|
| 显式提交 | `ArtistPanel.vue:271` | `onSubmit` 体：`:272` 切模式、`:274` `session.submit` |
| 手动重试 | `ArtistPanel.vue:289` | `retry` 体：`:290` `session.retry` |
| 重开挂载恢复 | `ArtistPanel.vue:286` | `restoreSearch` 体：`:287` `session.restore` |
| 异常清零恢复 | `ArtistPanel.vue:325` | `leaveException` 体：`:326` 切 search、`:328` `restoreSearch(false)` |
| 相邻定位 | `ArtistPanel.vue:416` | `focusNextException` 体：`:417` 算目标、`:419` `scrollToArtist`；无请求 |
| 滚动 | `ArtistPanel.vue:402` | `onScrolled` 体：`:403-404` 头部显隐、`:405` `reanchor`；无请求 |
| 单项勾选 POST | `ArtistPanel.vue:337` | `onSelect` 体：`:338` `writeSelection`（`panel-selection.js:25` 发 POST）、`:340` 成功刷新 |
| 批量勾选 POST | `ArtistPanel.vue:347` | `onSelectBatch` 体：`:348` `writeSelection`、`:350` 成功刷新 |
| 确认后刷新 | `ArtistPanel.vue:296` | `onConfirmed` 体：`:297` 收候选、`:298` `refresh()` |
| 候选确认 POST | `SearchCandidates.vue:82` | `confirm` 体：`:85` `POST /api/binding-candidates/…/confirm` |
| 待办读取 | `ArtistPanel.vue:305` | `fetchOpenItems` 体：`:306` `GET /api/review/items?status=open` |

表内 `:87` / `:117` / `:199` / `:200` 与 `artist-search.js` 当前行实读一致；`:87` 为本地 GET、`:117` 为
identify POST、`:199`/`:200` 为重试两分支。8 行以上抽查无一处行号或请求结论与代码不符。

**脚本是否真枚举函数体。** 入口行号确实不是常量表：`bodyOf` 按入口名找定义、按花括号配平截取函数体
（`entry-table-r19.mjs:47-58`）；直接请求由 `requestOf` 在体内枚举 `fetch`／`writeSelection`
（`:60-72`）；入口顺序只是清单（`:10-32`），行号随代码走。但 `sessionHit` 把间接会话的请求行写成固定文本：
`artist-search.js:87`、`:117`、`local :200 / identify :199`（`:86-104`）。因此报告“行号全部由脚本产出、
无手写行号”并不成立——入口行号与直接请求行号是产出的，间接路径的四组行号是手写的。当前四组值经上表核对
全对，表本身未失真；这是证据生成器的可漂移点，记 §7 O-02。

**放置结论。** 它是本轮 B09 入口清单的一次性证据生成器，不是通用结构校验器：入口名、四个源文件及会话路径
都绑定 B09。放在 `artifacts/B09/build/` 合适，保留生成脚本、输出与可复跑性；不应放进 `tools/` 冒充长期工具，
也不应接入 gate。若后续要复用为常规检查，须先去掉固定入口清单与会话行号，再迁入 `tools/`。

**判定：PASS（表与代码一致）；脚本完全枚举性记观察 O-02，不阻断本轮。**

## §3 N23 · 出网守卫

**代码口径。** `artist-search.js:20-22` 明确出网口：`const fetch = deps.fetch ?? globalThis.fetch;`；
两处调用均以 `/api/…` 字面量发起——本地 `:87` `fetch(\`/api/artist-panel?q=…\`)`，
识别 `:117` `fetch('/api/identify', …)`。点号写法的默认出口不再是括号索引形态；真正被守卫约束的是这两处
调用实参。守卫计数 `\bfetch\s*\(` 与 `\bfetch\s*\(\s*['"\`]\/api\//`（`egress-whitelist.test.js:83-84`），
两者相等才通过（`:102-108`）。

**正向复跑**（exit 0）：

```text
node --test --test-timeout=60000 tests/unit/platform/egress-whitelist.test.js
ℹ tests 3 / pass 3 / fail 0 / skipped 0 / duration_ms 297.2176
```

**仓外变异。** 副本 `D:/tmp/b09-r20/mut-guard2/` 的测试文件 SHA 与工作树相同
（`4CDE7725…B75DAD`）；`artist-search.js` 与工作树逐行比较只有一处差异（203 行对 203 行）：
`:87` 改为 ``fetch(`https://evil.example/grab?q=…`)``。副本内跑同名守卫（exit 1）：

```text
ℹ tests 3 / pass 2 / fail 1
AssertionError [ERR_ASSERTION]: src/web/misc-search/artist-search.js
  不得含绝对外部 URL 或其他网络 API（外链只能是 a[href] 导航）
```

变异未落工作树：工作树 `artist-search.js` 仍为 6610 B / `3B0D3CD0…C824`，与 §0 一致；守卫复跑仍 3/3。

**判定：PASS。** 守卫能看见当前两条真实调用并对其字面量施加约束；换成站外绝对字面量即转红。
守卫是静态同源检查，不追踪 `deps.fetch` 替身或运行期重定向，这属既有静态口径，不作为本轮缺陷。

## §4 N24 · 勾选失败与重试

**代码口径。** 勾选失败反馈独立成字段：`ArtistPanel.vue:129` `selectionError`；两个勾选入口共用
`selectionFeedback`（`:333-335`），`onSelect`（`:337-344`）与 `onSelectBatch`（`:347-352`）只写该字段并回退控件；
`artist-search.js` 已无 `report`（`rg -n 'report\\(' src/web/artist-panel src/web/misc-search` 零命中）。
重试只读本次 `form` 与 `state.term`（`artist-search.js:196-200`），`state.error === ''` 时只 `refresh()`；
检索失败时 `form` 仍为 `identify` 或 `local`，按原形态重发。

**正向探针**（`node D:/tmp/b09-r20/n24-probe.mjs`，exit 0；断言失败即抛）：

```text
A {"selectionError":"勾选未保存","searchError":"","idAfterSelect":1,
   "idAfterRetry":1,"refreshesBefore":0,"refreshesAfter":1,"emptyState":"ready"}
B {"error":"识别失败（upstream_unreachable）","failCount":1,"retryCount":2}
ASSERTIONS_OK
```

A＝识别成功后勾选 503：`selectionError` 独立写入，检索错误仍为空；清空列表触发重试后 `POST /api/identify`
计数 1→1（不重发），`refresh` 0→1。B＝识别失败后重试：identify 计数 1→2，错误保持
`识别失败（upstream_unreachable）`；既有 `requests.mjs` 的 N24 行同口径（selection 一次、identify 一次、
`refreshes:1`）。**重试语义 PASS，反向用例 PASS。**

**勾选反馈的独立显示：FAIL。** 渲染消息仍是一个槽位：

```text
ArtistPanel.vue:18  :message="search.error || search.note || selectionError"
```

实测（`node D:/tmp/b09-r20/n24-visibility.mjs`，exit 0；检索命中 3 位后勾选 503）：

```text
note= "命中 3 位，无法唯一定位"   error= ""
selectionError= "勾选未保存"    shown= "命中 3 位，无法唯一定位"
```

即状态层已独立，但用户看到的仍是检索提示；只要 `search.note` 非空（多命中、UID 多命中、定位不可见等真实
检索态），或 `search.error` 非空，`selectionError` 就被压住。现有验收 `tests/e2e/artist-panel/selection.spec.js:119-128`
要求写回失败显示「勾选未保存」；该 e2e 在 `clearAll` 后干净状态执行，不覆盖“已有检索提示时勾选失败”这一真实状态。
多命中结果正是可勾选的状态，因此这是用户可见的功能缺口，不是纯观察。

**判定：FAIL 1（N24 部分闭合）。** 重试不重发识别、错误不串检索错误、反向用例均成立；但“勾选反馈独立”只在
状态层成立，显示层仍被检索提示/错误遮蔽。阻断见 §7 B-01。

## §5 回归与 gate

| 项 | 命令 | 实际输出 | exit |
|---|---|---|---|
| 525 单面 | 8 个 `tests/unit/web/525-*.test.js` | `tests 38 / pass 38 / fail 0 / skipped 0`，`duration_ms 583.917` | 0 |
| B09 定向 | `tests/unit/misc-search`＋`tests/integration/misc-search`＋`tests/unit/web 52[2-6]-*`，38 文件 | `tests 164 / pass 164 / fail 0 / skipped 0`，`duration_ms 2502.4181` | 0 |
| B03 侧栏 | `*artist*`／`*panel*`／`525-*`／`526-*`／`store.test.js`，18 文件 | `tests 62 / pass 62 / fail 0 / skipped 0`，`duration_ms 1156.4589` | 0 |
| 全量 | `node --test --test-timeout=60000` | `tests 1589 / pass 1588 / fail 0 / skipped 1`，`duration_ms 36528.5333` | 0 |
| 体积 | `src`＋`tests`，11 扩展名，`>20000` | `CODE_COUNT=0`；`ArtistPanel.vue 16259 B`、`artist-search.js 6610 B` | — |
| 校验器 | 四命令 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1321` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r20/contract.json --seqs 522-526` | `SNAPSHOT modules=286 seq=71/5 missing=0 state=1`；`stateHolders` 仅 `artist-focus.js:4` | 0 |
| 结构探针 | `node D:/tmp/b09-fx19/edges.mjs` | `hostFields:0,hostMethods:0,wholeInstanceArgs:0,publicExports:["asHttpUrl","createSearchSession"]`；两种宿主适配均 `uidHits:[7]` | 0 |
| 继承／状态 | `rg -n '\\bextends\\b'` 于四目录；`rg -n '@state-holder' src` | `extends` 零命中（exit 1）；`@state-holder` 仅 `src/web/misc-search/artist-focus.js:4`（exit 0） | 1／0 |

全量比 r19 自述的 1585 多 4 条，来自同期并发落盘的下载域用例（`tests/unit/download/1066-headers.test.js`、
`tests/integration/download/1066-pixiv-unknown-size.test.js` 等，mtime 06:14—06:26），不是 B09 本轮改动；
B09 定向仍 164/164。全量无下载域失败，无需单跑复验。`verify-batch-table B09` 仍 `SKIP T6 无 fill.json`、
`统计：（待填） 5`，末行 PASS；这是既有账目状态，非本轮功能失败。

## §6 结构四子条与五项表态

**依赖接口不依赖实现：PASS。** 组件只消费检索模块的两个导出（`ArtistPanel.vue:95-96` 分别 import
`onArtistFocus` 与 `* as search`）；检索模块无反向 import、无组件路径；`edges.mjs` 的宿主契约读数
`hostFields:0,hostMethods:0,wholeInstanceArgs:0`，模块不再持有组件实例或读写其字段。服务端与 HTTP 组合根
本轮未动，沿用既有单向装配。

**单一职责：PASS（模块层）。** `artist-search.js` 的全部导出——`state`、`submit`、`focus`、`restore`、
`cancel`、`clear`、`dismiss`、`closeCandidates`、`retry`、`asHttpUrl`——都随“检索会话”这个问题一起失效；
移走检索，这些输出无独立用途。勾选写失败的反馈已移到 `ArtistPanel.vue:129,333-335`，检索模块里不再有它的
消费者。显示槽位共用属 §4 的功能缺口（B-01），不构成检索模块的职责混装。`panel-model.js` 的行投影与
`artist-search.js` 的会话状态仍是两套问题，未合并。

**组合优先于继承：PASS。** 四个目录 `extends` 零命中；会话为工厂＋函数注入（`createSearchSession(deps)`），
组件以 `data()` 装配，无类继承、无原型改写。

**状态纪律：PASS。** `@state-holder` 唯一登记 `artist-focus.js:4`；快照 `state=1` 且仅该件。检索的
`seq`／`form`／`initialPending` 与 `state` 都是工厂闭包内每实例一份（`artist-search.js:35-37`），无模块级
可变量；`ERROR_*` 为常量。`edges.mjs` 两种宿主适配均命中同一会话状态，无跨实例共享。

**单文件 20 KB：PASS。** `CODE_COUNT=0`；`ArtistPanel.vue` 16259 B（余 3741 B），`artist-search.js` 6610 B。

**五项**

| 判据 | 结论 |
|---|---|
| 1 功能完整 | **FAIL。** N19／N22／N23 闭合，N24 的重试语义闭合；但勾选失败反馈在多命中/已有检索提示时被 `search.note` 遮蔽（§4）。 |
| 2 模块化 | **PASS。** 四子条通过；接口、单一职责、组合、状态纪律与体积均成立。 |
| 3 禁止补丁套补丁 | **PASS。** 形态只在 `submit` 产生一次并存入 `form`（`artist-search.js:147-156`），`retry` 只消费；取消/清空共用 `run`／`seq`；`report` 面已删；勾选反馈是独立字段，不是对检索错误的二次包装。 |
| 4 禁止给不存在的东西加判定 | **PASS。** 公开面仅 `asHttpUrl`／`createSearchSession`（`edges.mjs`），两者均有真实消费者；无 `report` 残留、无零调用委托。 |
| 5 良好的修改空间 | **PASS。** 一个“本次请求归属”来源（`seq`／`form`）覆盖响应、错误、忙态、重试、取消；勾选反馈一个字段；组件净增 622 B 仍在限额。证据脚本的固定行号是外部资产问题（O-02），不在产品结构内。 |

五项须同时成立；第 1 项未闭合，故本轮整体不判 PASS，尽管 N19／N22／N23 与 N24 的重试部分均成立。

## §7 阻断与观察

### 阻断

**B-01 · N24 勾选失败反馈被检索提示遮蔽。** 证据：`ArtistPanel.vue:18`
`message="search.error || search.note || selectionError"`；`node D:/tmp/b09-r20/n24-visibility.mjs` 输出
`note="命中 3 位，无法唯一定位"、selectionError="勾选未保存"、shown=note`。多命中结果可勾选，写回 503 时
用户看不到“勾选未保存”；`search.error` 非空时同样优先。状态已独立、重试未串识别（§4 A/B 探针均过），
但“反馈”作为用户可见结果未独立。修法须让勾选失败有自己的显示位或至少排在 `note` 之前（同时保留
`search.error` 的最高优先级），并在成功刷新/重试后清掉旧反馈；修后补一条“已有 note 时勾选失败仍显示”的
自动化用例。现有 `tests/e2e/artist-panel/selection.spec.js:119-128` 只覆盖干净状态，本轮按边界未跑 e2e。

### 观察（非阻断）

- **O-01 · N19 挂载顺序没有仓内回归用例。** 修复在组件 `data()`（`ArtistPanel.vue:112-123`），但 525 的两条
  N19 用例只测会话 `restore`（`525-search-session.test.js:66,80`），不建真实 watcher；本轮以
  `D:/tmp/b09-fx19/lifecycle.mjs` 真实 Vue 探针取证。建议把该探针的“初次挂载零 getter 报错”落成组件级用例，
  避免下一次 data/created 顺序调整无声回退。
- **O-02 · 入口表脚本的间接请求行号是手写的。** `entry-table-r19.mjs:86-104` 的 `sessionHit` 固定写入
  `artist-search.js:87/:117` 与 `local :200/identify :199`；入口行号与直接请求行号才由函数体枚举产出。
  当前四组值与代码一致（§2 抽查），表未失真；但报告“行号全部由脚本产出、无手写行号”表述过强。脚本作为
  一次性证据可留在 `artifacts/B09/build/`；若转长期工具，须改为扫描会话模块的 `fetch` 行与重试分支，不可
  继续手写。
- **O-03 · 全量条数漂移来自并发批次。** 本轮全量 1589 条，比 r19 的 1585 多 4 条；多出的下载域用例
  （mtime 06:14—06:26）不属 B09 改动面，全量 0 fail。B09 定向 164/164 未受影响。
- **O-04 · 勾选失败反馈不会因刷新成功自动消失。** `selectionError` 只在 `onInput`/`onSubmit` 或下一次
  勾选结果时清空（`ArtistPanel.vue:269,273,334`）；若经空态重试成功刷新，旧“勾选未保存”仍留在消息槽。
  与 B-01 同一显示面，建议一并处理。
- **O-05 · B09 `fill.json` 仍缺。** `verify-batch-table B09` 仍 `SKIP T6`、5 行待填；这是既有账目状态，
  按收口判据第一段不阻断本轮功能审核，但终局勾选前须补。

**本轮无产品代码、用例或账目写入；唯一落盘为本报告。**

B09_BUILD_REVIEW: PASS 3 / FAIL 1
