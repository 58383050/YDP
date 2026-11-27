B05M5_BUILD_REVIEW_FIRST: PASS 6

# B05 M5 施工一审增量 r14（二审 r7 四条整改后）

## §1 结论

四条全部闭合，未引入阻断。R7-01／R7-02／R7-03 是同一根因（前端「文档可见序」第二套事实）的三个侧面，本轮把该机制整体删除、通知改取轮级事实，三面同时消失；R7-04 的 `errors` 确实进入同一个判红表达式。我另跑 8 组变异，全部按预期变红或按预期变绿，全部还原（`RESTORED=True`）。

候选 `src/`＋`tests/` 共 571 文件；相对二审 r7 候选（572 文件，清单 SHA-256 `c60ab4876fde53c9a75c5fed0f0c447a09e56fcf744c228d6a1b136c3c67a00b`，由 14:52 只读快照重建、剔两个注入文件后复算命中）为**新增 1、修改 8、删除 2**：

```
ADDED    tests/integration/waterfall/689-reorder-ignore-page.test.js
DELETED  src/web/waterfall/card-sequence.js
DELETED  tests/unit/web/689-card-sequence.test.js
MODIFIED src/server/waterfall/snapshot.js
MODIFIED src/server/waterfall/view.js
MODIFIED src/server/wiring/similarity.js
MODIFIED src/web/waterfall/similarity-session.js
MODIFIED src/web/waterfall/WaterfallPage.vue
MODIFIED tests/unit/waterfall/689-reorder-fact.test.js
MODIFIED tests/unit/waterfall/similarity-session.test.js
MODIFIED tests/unit/web/689-document-reorder.test.js
```

与 `report-r14-b04.md` §1.1—1.5 申报集逐项一致；派单列出的另外 10 个路径（`src/web/main.js`、`src/web/shell/store.js`、`tests/integration/waterfall/routes.test.js`、`src/server/waterfall/{domain,repository}.js`、`src/server/platform/works/metadata.js` 等）经 `Get-FileHash` 与 r7 快照逐个比对 `SAME=True`，属 r11／r13 已入 r7 的字节，无未申报改动。门禁脚本另计（见 §2.4）。

## §2 四条逐条

### 2.1 R7-01 · 页面不再把卡片对象喂比较函数 → **闭合**

比较机制已不存在，不是搬到了别处：

```
PS> rg -n "card-sequence|cardKey|provideSequence|sequenceProvider" src
(no output, exit 1)
PS> Test-Path src/web/waterfall/card-sequence.js
False
PS> Test-Path tests/unit/web/689-card-sequence.test.js
False
```

通知载荷只有一个取值点、且在本轮事实读出、在 `await applyToViewers()` 之后：

- `src/web/waterfall/similarity-session.js:12–19` 构造形参只剩 `fetchRound／fetchSince／storage／selectedArtists／subscribeSelectionChanged／notify`（无 `sequenceOf`）。
- `:137` `const applied = await applyToViewers();` → `:139` 范围复核 → `:140` 失败即回槽返回 → `:150` `consumed.add(roundId)` → `:152` `const reordered = fact.reordered === true;` → `:153` 组装 `detail`。取值位于 await 成功之后，r12 的「落后一拍」缺陷不回流。
- `:208–216` `handleWaterfallEvent` 只剩 `similarity-complete` 分支，其余 kind `return flushChain`；`:242–261` 导出面只剩 `start／stop／handleWaterfallEvent／subscribeApplied`。
- `src/web/waterfall/WaterfallPage.vue:167–177` `mounted／beforeDestroy` 只剩 `onColumnsChanged` 与 `subscribeApplied` 两处注册，`rg -n "provideSequence" src` 0 命中。

红态反证（我在仓外副本 `D:\tmp\b05m5-r14-20261121` 内做，产品仓只读）：

| 变异 | 实际输出 |
|---|---|
| `:152` 改 `const reordered = false;` | `689 通知载荷 reordered 取本轮事实`／`689 轮级 reordered=true`／`689 两轮并发`／`689 丢响应` 共 4 红，`ℹ tests 7 / pass 3 / fail 4`，`EXIT=1` |
| `:152` 改 `const reordered = true;` | 同上 4 红（`689 轮级 reordered=false`／`缺 reordered(null)`／`689-reorder-fact` 两例），`EXIT=1` |
| 导出面加回 `provideSequence() {}` | `✖ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02）` `AssertionError: 前端不得再持有可见序比较入口`，`EXIT=1` |
| `:43` 改 `await cb(1)` | `✖ 689 视图回调收到零个参数（重排旗标不下发视图）` `actual: 1 / expected: 0`，`EXIT=1` |

即「恒真／恒假」「把旗标塞回视图」「把比较入口加回来」三类退化都被钉住，不是恒真断言。绿态：4 个聚焦文件 `ℹ tests 12 / pass 12 / fail 0`，`EXIT=0`。

### 2.2 R7-02 · 翻页／回顶不影响通知值 → **闭合**

`tests/integration/waterfall/689-reorder-ignore-page.test.js` 自跑通过（真库、真 `createWaterfallRoutes`、真 `GET /api/waterfall` → `/page` → `POST /refresh`，41 卡全序不变）：

```
✔ 689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false (959.0568ms)
ℹ tests 12 / pass 12 / fail 0   EXIT=0
```

三条自建反例把「该用例确实钉得住」与「钉在哪里」分开验证：

1. **恢复 r13 旧接线**（`baselines` + `sequenceOf` + `similarity-started` 基线分支，按 r7 §5 的缺陷形状复原）→

```
✖ 689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false
  AssertionError [ERR_ASSERTION]: 页片从第 2 页回第 1 页不是重排：必须取本轮事实 false
  true !== false
EXIT=1
```

2. **保留旧接线但删掉测试里的 `sequenceOf` 注入** → 用例转绿。说明 `:107` 那个键正是旧接线的唯一入口，回顶与重排的分化不靠别的路径偶然暴露。
3. **当前代码 + `sequenceOf: () => { throw ... }`** → 绿（`EXIT=0`）。当前代码从不读该键，见 §6 O-1。

### 2.3 R7-03 · 两轮并发各取本轮事实、无共享基线 → **闭合**

```
✔ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现）
```

「无基线」语义随机制删除而消失：`rg -n "baselines|sequenceProvider" src` 0 命中，`similarity-session.js` 内不存在「缺基线→false」分支，也不存在按 `artistId` 的序列槽（实例态只剩 `cursors／consumedRounds／pendingCompletions／pendingRefresh／refreshRetryTimers／flushChain／appliedSubscribers／started`，`:20–27`）。

共享槽反证：把取值改为跨轮共享槽（`sharedFact = sharedFact ?? fact`）后，该用例立刻变红——

```
actual:   [ [ 1, true ], [ 2, true ] ]
expected: [ [ 1, true ], [ 2, false ] ]
EXIT=1
```

### 2.4 R7-04 · JSON 运行级 `errors` 进判红 → **闭合**

读判定段（`artifacts/B05/m5/build/run-e2e-1068.ps1`，11652 B，SHA-256 `e7137b8a…5cfee210`）：

- `:210` `$errorCount = @($report.errors | Where-Object { $null -ne $_ }).Count`
- `:223` summary 行带 `errors=$errorCount`
- `:225` **同一个** `if` 表达式追加 `-or $errorCount -ne 0`，未新建第二判据
- `:178` `=== runner exit: N ===` 仍只打印；`rg -n "runner.ExitCode" ` 只此一处且不在任何条件里
- 判定唯一来源仍是 `$jsonPath`（`:129` `PLAYWRIGHT_JSON_OUTPUT_NAME`、`:130` `--reporter=list,json`）；`Get-ResultLineCount`（`:78–88`）仍只作释放端口的调度

与 r7 候选脚本（11183 B，SHA-256 `9ea0d302…e73b1a9`）逐行 `Compare-Object` 恰为 **8 增 4 删**，全部落在注释、`$errorCount`、summary、判红条件四处，reporter／env／teardown 调度／vite 段／CIM 降级／deadline／`Get-SuiteFiles` 零改动。

实跑（副本 `D:\tmp\b05m5-r14-20261121`，`node_modules` 为指向产品仓的 junction）：

| 场景 | 实际输出 |
|---|---|
| 正常路径 | `=== vite exit: 0 ===`／`=== expected tests: 3 ===`／`=== teardown: released port 15199 after 3/3 result lines ===`／`=== runner exit: 0 ===`／`=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===`／`SCRIPT_EXIT=0` |
| 副本 `playwright.config.js` 加 `globalTeardown` 抛 `independent audit teardown failed after tests`（新脚本） | `=== runner exit: 1 ===`／`=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=1 (spec tests=3) ===`／`exit 1`／`SCRIPT_EXIT=1`；JSON `errors_count=1`、`stats={expected:3,unexpected:0,skipped:0,flaky:0}` |
| **同一注入 + 改前脚本**（从 r7 副本取原字节，SHA 与 r7 §1 一致） | `=== runner exit: 1 ===`／`=== summary: expected=3 unexpected=0 skipped=0 flaky=0 (spec tests=3) ===`／`exit 0`／`SCRIPT_EXIT=0` |

第三行是 R7-04 的原始缺陷复现，第一、二行是同一注入下的红绿对照：判据确实从「用例统计全绿」扩到「整轮无运行级错误」，且没有出现「不落盘即绿」的新通道（缺 JSON 仍走 `:194–202` `JSON report missing/unparsable` → `exit 1`）。副本注入已删除、`playwright.config.js` 与产品仓 `Get-FileHash` 相同（`PW_RESTORED=True`），副本 `src/tests` 复算 `COPY_DIFFS=0`。

## §3 第二套事实检查（PLAYBOOK §3.9 固定项）

权威链只剩一条，逐层 `rg` 命中如下（生产代码，不含测试与注释）：

| 层 | 位置 | 内容 |
|---|---|---|
| 判定实现 | `src/server/similarity/cluster.js:128` | `export function orderChanged(beforeKeys, afterKeys)` —— 全仓唯一实现 |
| 唯一生产调用方 | `src/server/similarity/runner.js:8,81` | import ＋ `return orderChanged(beforeKeys, afterKeys)` |
| 算出并发布 | `src/server/similarity/runner.js:70,131,135` | `reorderedBy(...)` → `decide` → `notify({kind:'similarity-complete',…,reordered: done.reordered})` |
| 落库 | `src/server/similarity/repository.js:301,305,307,309` | `decide(clusters)` → `UPDATE similarity_round SET … reordered = ?` |
| 读面 | `src/server/similarity/repository.js:142,156,188` | `reordered: row.reordered === 1`（三条读面同源同形） |
| HTTP | `src/server/waterfall/routes.js:90–105,110–123` | `/similarity/round`、`/similarity/rounds` 直接透传读面 |
| 会话透传 | `src/web/waterfall/similarity-session.js:152–153` | `fact.reordered === true` → `detail.reordered` |

```
PS> rg -n "orderChanged" src
src\server\similarity\cluster.js:128:export function orderChanged(beforeKeys, afterKeys) {
src\server\similarity\runner.js:3 / :8 / :81
PS> rg -n "orderChanged" src/web
(no output, exit 1)
PS> rg -n "reorderedOf|setWaterfallOrderChanged|waterfallUi\.orderChanged|payload\.reordered" src
(no output, exit 1)
PS> rg -n "reordered" src
… similarity-session.js:6–8,151–153（注释＋唯一取值点）／WaterfallPage.vue:286（注释）
… server 侧 runner:70,131,135／repository:142,156,188,301,305,307,309／migrations/017_similarity.sql:14
```

`src/server/waterfall` 内已无任何 `reordered` 出料（`snapshot.js:10`、`order.js:19`、`view.js:55` 均为指向该唯一来源的注释），与 `tests/integration/waterfall/routes.test.js:70` 的精确键集（无 `reordered`）一致。r13 的 `store.waterfallUi.orderChanged`／`setWaterfallOrderChanged`／`main.js` 的 `reorderedOf` 注入随本轮一并删除，`src/web/shell/store.js` 与 `src/web/main.js` 的哈希与 r7 快照相同（`SAME=True`），即回退发生在 r13 而非本轮，本轮不再持有第二套事实。

## §4 是否引入新问题

| 检查项 | 结论 | 依据 |
|---|---|---|
| 第二套事实 | 无 | §3：`orderChanged` 一处实现一处调用；前端零命中；web 层无 `reordered` 计算 |
| 兼容层／旁路／「可选旧参数」 | 无 | `card-sequence.js` 整文件删除、`provideSequence` 从导出面移除（非留空实现）；`consumeCompletion` 只有 `:152` 一条取值路径；无 `reorderedOf ?? fact.reordered` 之类并存分支 |
| 新增公开面／死面 | 无 | 本轮只删不加（`card-sequence.js` 3 个导出随文件消失）；`verify-readers` 由 1096 → `keys=1095`，无新增零读者键 |
| 接口依赖 | 成立 | `snapshot.js:12` 只剩 `./paging.js`（删掉 `../similarity/cluster.js` 的跨域深引用），冻结视图不再读相似域；`view.js:9` 的 `clusterKey` 保留但 `:32/:43` 有真实用途（簇成员身份随卡片出料），非残留 |
| 单一职责（移走该问题哪些输出一起失效） | 成立 | 移走「本轮是否重排」→ 会话不再有 `reordered` 与通知载荷、`similarity-session.js:242–261` 导出面不塌（其余职责仍成立）；移走「冻结视图」→ `snapshot.js` 的 `freeze／seek／anchorByCurrent` 全失效，与重排无关。两侧无「还…还…顺手…」 |
| 组合优先 | 成立 | 增量无新增 `extends`（`rg -n "extends " src` 仅 `library/rename-undo.js:6` 存量 `extends Error`）；会话仍纯注入（`createSimilaritySession(deps)`） |
| 状态纪律 | 成立 | 5 个改动 src 文件顶层 `^(let|var)` 计数均 0；`export-contract` `state=0`；本轮未新增 `@state-holder`（存量豁免见 §6 O-6） |
| 体积／无压缩 | 成立 | `CODE_COUNT=0`；`WaterfallPage.vue` 19472 B／401 行／最长行 117（r7 为 19693 B／404 行／117），删 3 行、无合并长行；`similarity-session.js` 11878 B／262 行／最长行 123（r7 为 13277 B／283 行／123） |
| 未申报改动 | 无 | §1 增量集与 `report-r14-b04.md` 申报集逐项相等；其余 10 个点名路径与 r7 快照 `SAME=True` |

## §5 gate 全量实跑

产品仓 `node --test` 与副本各跑一次，计数一致：

```
ℹ tests 1198 / suites 0 / pass 1197 / fail 0 / cancelled 0 / skipped 1 / todo 0
EXIT=0                      （产品仓，duration_ms 64568.43）
ℹ tests 1198 / pass 1197 / fail 0 / skipped 1   EXIT=0   （副本 D:\tmp\b05m5-r14-20261121）
```

（口径说明：仓根 `node --test` 会把归档 `artifacts/B03/snapshots/m01-closed/tests/**` 一并发现，故本数与 r7 的 1199 不可直接相减——r7 那次多出的 1 条是当时存在的 `tests/unit/web/689-card-sequence.test.js`，本轮随被测文件删除。）

| 检查 | 实际输出 |
|---|---|
| 体积（钩子扩展名 `>20000 B`） | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，`EXIT=0` |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` ／ 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`EXIT=0` |
| `node tools/verify-batch-table.mjs B05` | `统计：未实现 41 / 已实现 66 / 待依赖 15 / （待填） 30 / 不涉及 1` ／ 末行 `PASS BATCH-TABLE B05`，`EXIT=0` |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1095`，`EXIT=0` |
| `node tools/export-contract.mjs --out …` | 末行 `SNAPSHOT modules=228 seq=29/30 missing=2 state=0`，`missing seq: 124,125`（模块数 229 → 228，差额恰为删除的 `card-sequence.js`） |
| `run-e2e-1068.ps1`（副本，正常路径） | `vite exit: 0`／`expected tests: 3`／`teardown: … 3/3 result lines`／`runner exit: 0`／`summary: … errors=0 (spec tests=3)`／`SCRIPT_EXIT=0` |

副本内 `=== stale cleanup: skipped (拒绝访问 ) ===` 出现两次：本沙箱 `Get-CimInstance` 被拒（0x80041003），脚本按 `:58–66` 的降级设计只记一行并继续，端口清理走 `netstat` 路径（`:48–54`），不影响判定。

## §6 观察项（非阻断）

- **O-1** `tests/integration/waterfall/689-reorder-ignore-page.test.js:107` 的 `sequenceOf: () => pageSlice` 在当前代码下是**惰性键**：会话构造形参已无此项（`similarity-session.js:12–19`），我把它换成 `() => { throw ... }` 后用例仍绿（`EXIT=0`），证明生产代码从不调用。它的价值只在反向护栏——恢复 r13 接线时由它把回顶送进比较（§2.2 第 1、2 条）。若后续要收紧，建议改为断言导出面无 `provideSequence`（现有 `689-document-reorder.test.js:49` 已覆盖）并删除该键；保留亦不构成死公开面（仅在测试内、不进产品 API）。
- **O-2** 生产未注入 `notify`：`src/web/main.js:55–60` 只交 `selectedArtists`／`subscribeSelectionChanged`，`rg -n "notify" src/web/main.js src/web/waterfall/WaterfallPage.vue` 0 命中。即 GM-320 的用户可见文案出口按 R2-B11 归 @B08（`main.js:51` 注释「无消费者即不注入」）。本轮能证明的是「载荷值单源且正确」，不能证明「文案已展示」；后者随 @B08 收口。
- **O-3** `similarity-started` 在前端已无消费者（会话分支随基线机制删除，`similarity-session.js:208–216` 只剩 complete），服务端仍发布（`runner.js:147`，含 `clusterCount: 0`），`rg -n "clusterCount" src` 仅此一处且无读取方。该事件在 M5 计划里的消费者是 @B08 A01 状态条目（`artifacts/B05/m5/r8-before.md`：建轮即发、A01 建条目、渲染待依赖 @B08），属已登记依赖而非本轮新增死面；`tests/integration/similarity/689-http-sse-contract.test.js:127,136` 仍断言其发布。`689-reorder-ignore-page.test.js:110` 发送该事件已无效果（会话忽略），保留无碍。
- **O-4** `src/web/waterfall/WaterfallPage.vue` 19472 B，距 20000 B 上限余 528 B（约 2.6%）。本轮已净减 221 B，但后续若再往该文件加逻辑，应按功能边界外移（`view-anchor.js` 已是先例）。
- **O-5** e2e 脚本在受限环境下必打印一行 `stale cleanup: skipped (拒绝访问 )`：`Get-CimInstance` 不可用是沙箱事实，脚本按设计降级；若在无 CIM 限制的机器上跑，该行不会出现，判定逻辑不受影响。
- **O-6** `rg -n "@state-holder" src` 0 命中，但代码内仍有 2 处模块级 `let`：`src/web/shell/store.js:84` `let noticeSeq = 0;`、`src/web/shell/panel-stream.js:6` `let source = null;`（`panel-stream.js:5` 有「本文件为方案 §2 登记在案的持有者」注释）。两者属 AGENTS.md 现行豁免名单，本轮未新增任何模块级可变状态，故不阻断；但 `export-contract` 的 `state=0` 并不枚举它们，快照不能当作模块级可变状态的完整清单——与 r9／r12 同一条存量观察，建议另案统一登记格式。
