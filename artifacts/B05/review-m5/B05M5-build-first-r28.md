# B05 M5 施工 · 一审增量 r28（r36a／r36b 整改后）

## §1 结论

B05M5_BUILD_REVIEW: PASS 5 / FAIL 0

判据基线＝下列四份字节（审核中途候选被外部重写，旧探针数据全部作废并已在此字节上重跑）：

| 文件 | 字节 | sha256 前缀 | mtime |
|---|---:|---|---|
| `src/web/waterfall/similarity-session.js` | 19450 | `f91cab7bd2425110` | 15:23:40 |
| `src/server/similarity/repository.js` | 15424 | `b3ec4febeda6c99b` | 15:27:44 |
| `src/server/similarity/cluster.js` | 6501 | `807c48f187414db3` | 15:22:12 |
| `src/server/similarity/runner.js` | 7657 | `5f6a1a88bf725d98` | 10:04:09 |

- **稳定窗**：15:27:56—15:29:45 每 12 s 采样 10 次无变化，15:34:39 复核哈希相同；§2／§3／§4 的全部命令都在此字节上执行。
- **候选漂移事实**：15:22—15:27 期间会话文件由 18957 被重写为 19450（其间读到过本席误写造成的 19010），repository 出现 14420／15359／16292／15424 四种状态；基于旧字节的 `timers=[]`、`G01 c1` 等旧探针输出不再作为证据，本报告只引用重跑后的实得。
- **本席自身事故（保留）**：镜像反证时曾用相对路径调用 .NET 写入，误落到仓根并改写 `similarity-session.js`；已从逐字节备份恢复，恢复后哈希即上表（19450／`f91cab7b…`），全量 gate 复跑 1339 条 0 fail。镜像编辑一律绝对路径，已是本轮后续操作准则。

## §2 五条关闭表

原文均直读 `artifacts/B05/m5-plan.md`（UTF-8），下同。

| 条 | 原文句（UTF-8 直读） | 判定 | 自跑命令 | 实际输出 |
|---|---|---|---|---|
| S-03 | `:692④`「无挂载订阅者时定时器暂停、列表保留，下次 mount 的 flush 先在处理游标前调 `replayPending`」；`:689`「`ok=false` 即把 `{roundId, attempts:0, phase:'view'}` 按同一升序追加到 `pendingRefresh[artistId]`」 | 闭合 | `node D:/tmp/r28probe/s03.mjs`、`s03-real.mjs`、`node --test tests/unit/waterfall/688-s03-offpage-timer.test.js` | §2.1 |
| N-01 | `:692`「session 在应用会话内常驻，离开瀑布流页不退订、不停 flush」；`:692④` 游标按连续已解决前缀推进 | 闭合 | `node D:/tmp/r28probe/n01.mjs` | §2.2 |
| N-02 | `:689`／`:692④`「按 roundId 升序排队」 | 闭合 | `node D:/tmp/r28probe/n02.mjs`、`n02-block.mjs`；镜像删 `rows.sort` 复跑 | §2.3 |
| N-03 | `:689`「元素 `{roundId, attempts, phase}`，按 roundId 升序排队、同一 roundId 不重复入列」（完整原文见 §2.4）；要求 4／5 | 闭合 | `rg -n "fact" src/web/waterfall/similarity-session.js`；镜像注入 `fact:` | §2.4 |
| G-01 | `:685`「`clusterId` 可在本轮簇集合解析」；`:287`（:685 引用同一判据）「不回退、不拆分、不改写既有组身份」「无进展输入的纯重入/幂等复用时 before==after、不发」 | 闭合 | `node D:/tmp/r28probe/g01.mjs`、`D:/tmp/r28end/g01-expand.mjs`；镜像关闭成员保号 | §2.5 |

### §2.1 S-03

两种 r14 输入直接导入候选 `createSimilaritySession` 与生产 `createStreamHandlers`（计时器用录制的 `{ms, active}` 替身）：

```text
S03-first-offpage-verify {"trace":[["get",1,1]],"notices":[],"writes":[],"timers":[]}
S03-after-due            {"trace":[["get",1,1]],"notices":[],"writes":[],"timers":[]}
S03-after-remount        {"trace":[["get",1,1],["get",1,1]],"notices":[],"writes":[],"timers":[[10000,true]]}
S03-first-unmount-after-verify {"trace":[["get",1,1]],"notices":[],"writes":[],"timers":[[5000,true]]}
S03-unsubscribed         {"trace":[["get",1,1]],"notices":[],"writes":[],"timers":[[5000,false]]}
S03-after-due            {"trace":[["get",1,1]],"notices":[],"writes":[],"timers":[[5000,false]]}
offpage-verify        {"getsAfterFirst":1,"getsAfterWait":1}
unmount-after-verify  {"getsAfterFirst":1,"getsAfterWait":1}
```

- 零订阅者核证失败：`timers=[]`（r14 记录为 `[[5000,true]]`），槽保留、游标不动。
- 注销最后一位订阅者：同一 timer 转 `active=false`，无新 timer；手动触发到期仍只有一条 `get`（真实 5.6 s 计时器版两种输入均 `getsAfterWait=1`，无第二次 GET）。
- 回挂重放恰一次：`688` 前两条用例断言 `applied=1`、通知 `[1]`、游标 1、`timers=[]`，实跑 3 pass／0 fail；第三条 `S-03 到期回调先出队再注销` 构造「已入链唤醒＋离页」，断言 `gets.length` 停在 2。
- 实现落点：`similarity-session.js:156`（零订阅者不排）、`:162`（到期回调先出队再判）、`:165`（唤醒按 `requireViewer` 入链）、`:260`（链上执行时再判一次）、`:358-366`（最后一位注销清全部定时器，槽不动）。

`requireViewer` 必要性判定：`:162` 与 `:260` 覆盖两个不同时点——前者是回调被事件循环取出时，后者是唤醒排在同画师串行链尾、真正执行时；注销动作无法收回已入链的 Promise，故 `:260` 防的是 `:162` 管不到的在途窗口，`688` 第三条正是该窗口的用例。二者不是对上层不变量（订阅者数＞0）的重复校验：上层注销不保证在途链的状态。**不构成要求 4 违规。**

### §2.2 N-01

游标 4、补取面给 R5／R6、零订阅者，两次生产入口（`createStreamHandlers().open → session.flush()`）：

```text
N01-offpage-1 {"trace":[["since",1,4,20],["get",1,5],["notify",1,5],["get",1,6],["notify",1,6]],"notices":[[1,5,5],[1,6,6]],"writes":[["similarity_cursor_1","6"]]}
N01-offpage-2 {"trace":[["since",1,4,20],["get",1,5],["notify",1,5],["get",1,6],["notify",1,6],["since",1,6,20]],"notices":[[1,5,5],[1,6,6]],"writes":[["similarity_cursor_1","6"]]}
N01-R5ok-R6fail-1 {"trace":[["since",1,4,20],["get",1,5],["notify",1,5],["get",1,6]],"notices":[[1,5,5]],"writes":[["similarity_cursor_1","5"]]}
N01-R5ok-R6fail-2 {"trace":[["since",1,4,20],["get",1,5],["notify",1,5],["get",1,6],["since",1,5,20],["get",1,6]],"notices":[[1,5,5]],"writes":[["similarity_cursor_1","5"]]}
```

- 两次入口都交付 R5、R6，水位到 6，两条通知；第二次入口从 6 起取到空页，不重复交付。
- 自造「R5 成功、R6 核证失败」：水位停在 5，第二次入口从 5 重取并只重试 R6——未解决项未被越过。
- 代码核对：`paused` 仅 `:131` 一处，语义是「本批视图槽重放停止」，不是批次暂停；`consumeRound` 的 unmounted 分支 `:211-213` 只登记 view 槽后走 `:215 return 'consumed'`；返回值集合 `:174` 只有 `consumed／skipped／failed／aborted`。`flushForArtist` 仅在 `failed`／`aborted`（`:265`）、待办失败（`:268`）、游标未建立（`:271`）返回，没有因离页 return；`requireViewer` 只由定时唤醒携带（`:165`），生产入口不携带。
- 判定：**闭合**。离页既不退订也不停 flush，批次与游标照常推进；失败仍立即停。

### §2.3 N-02

游标 0，离页先 R2 后 R1，回挂后 `flush`；在 `drainRefresh` view 分支插入只读跟踪（`--import` 只读替换，不落盘）：

```text
== candidate (R28_SORT=1)
view-head 1 queue [ 1, 2 ]
view-head 1 queue [ 1, 2 ]
view-head 2 queue [ 2 ]
applied 2 notices [2,1] cursor 2
== ablate sort (R28_SORT=0)
view-head 2 queue [ 2, 1 ]
view-head 2 queue [ 2, 1 ]
view-head 1 queue [ 1 ]
applied 2 notices [2,1] cursor 2
```

- 候选队首 1→2；删排序后回到到达序 2→1，正是 r14 的反例形态。
- 行为侧再证：离页 R2 成功、R1 核证失败时，回挂首轮队首被 R1 挡住（`applied 0`），R1 恢复后第二轮才同时重放 2、1（`notices [2,1]`）；若升序失效，R2 的 view 槽会在首轮先出队。
- 删除反证（仓外镜像 `D:/tmp/r28end/m2` 实删 `rows.sort((a, b) => a.roundId - b.roundId)`）：`1041-slot-order` 2 条用例 1 pass／**1 fail**，红在 `多槽按 roundId 升序插入`。同文件第一条行为用例只断言「两条槽各重放一次」，删排序仍绿，故行为次序证据由上面的探针对照承担，源码断言承担「唯一权威在入槽排序」。恢复后 2/2 绿。
- 判定：**闭合**，附观察 O-2。

### §2.4 N-03

> `:689`：「`pendingRefresh[artistId]`（按 artistId 的有序待重放列表，元素 `{roundId, attempts, phase:'verify'|'view'}`，按 roundId 升序排队、同一 roundId 不重复入列（已存在则更新该元素）」。

```text
$ rg -n "fact" src/web/waterfall/similarity-session.js
136:      let fact = null;
138:        fact = await fetchRound(artistId, item.roundId);
140:        fact = null;
142:      if (fact?.status !== 'completed') {
147:      const outcome = await consumeRound(artistId, item.roundId, { fact, attempts: item.attempts });
177:  async function consumeRound(artistId, roundId, { fact = null, attempts = 0 } = {}) {
185:    let completed = fact;
```

命中全在 `drainRefresh` 局部变量与 `consumeRound` 入参／局部量；槽只有 `{ roundId, attempts, phase }`（`queueForRetry:90`），更新分支只改 `attempts`／`phase`（`:86-88`）。

候选态下同四文件实跑 `7 pass / 0 fail`；删除反证（镜像把入槽改回 `{ ..., fact: null }` 并让更新分支写 `existing.fact`）：

```text
✔ N-03 槽字段只有 roundId/attempts/phase：视图重放不重取完成事实
✔ S-03 离页… / ✔ S-03 已挂载… / ✔ S-03 到期回调…
✖ N-03 入槽与槽更新都不携带 fact 字段
  AssertionError: 槽元素只含三项
ℹ tests 7 / pass 6 / fail 1
```

注入后行为用例（`GET` 不重发、通知不重复）仍绿，说明它们验的是「不重取事实」；字段形状由第二条源码断言守。两者合起来完整，单条都不能替代。

### §2.5 G-01

真 SQLite `:memory:`、真 `createSimilarityRepository`／`createPairExecutor`／`createSimilarityRunner`，抓取轮保持未结算（`roundSettledOf: () => false`，轮停在 running），两次 `materializeRunningClusters` 后读同一 `listClusters` 读面：

```text
G01 {"n":2,"after":["c1"],"first":[{"id":"c1","count":1,"resolves":true}],"unchanged":["c1"],"resolvesAfterReentry":true,"changedClusterOf":null,"kinds":["similarity-started","similarity-group"]}
G01 {"n":4,"after":["c1","c2"],"first":[{"id":"c1","count":2,"resolves":true}],"unchanged":["c1","c2"],"resolvesAfterReentry":true,"changedClusterOf":null,"kinds":["similarity-started","similarity-group"]}
```

同一成员集合两次物化 id 逐一不变、先前事件 `clusterId` 仍可解析、`changedClusterOf` 为 null、纯重入不发第二条 group 事件。

扩员（r36b 的关键输入：1×2 并入既有 2×3，锚点由 2 变 1）：

```text
EXPAND {"before":{"id":"c1","anchor":{"workId":2,"pageKey":null},"members":[2,3]},"after":{"id":"c1","anchor":{"workId":1,"pageKey":null},"members":[1,2,3]},"sameId":true,"groups":["c1","c1"],"groupsResolve":true}
```

锚点换了、成员并了，旧 `c1` 仍复用；两条 group 事件的 `clusterId` 都在当前集合解析。

反证（镜像 `D:/tmp/r28end/g01-loader.mjs` 只删 `oldIdByMember.set(...)` 一行，产品文件零写入）：

```text
✖ G-01 重入：同一成员集合两次物化后 clusterId 不变且可解析
✖ G-01 增量：第三次物化只发新增簇，旧簇 id 不变
✖ G-01 扩员：1×2 并入既有 2×3 后旧 clusterId 仍可解析
ℹ tests 3 / pass 0 / fail 3
G01 n=2 {"unchanged":["c2"],"resolvesAfterReentry":false}
G01 n=4 {"unchanged":["c3","c4"],"resolvesAfterReentry":false}
EXPAND {"before":{"id":"c1",...},"after":{"id":"c2",...},"sameId":false,"groups":["c1","c2"],"groupsResolve":false}
```

并簇场景（先落 1×2、3×4 两簇，再落 2×3）：

```text
M2 {"before":["c1","c2"],"after":[{"id":"c1","members":[1,2,3,4]}],"oldResolve":[{"id":"c1","resolves":true},{"id":"c2","resolves":false}]}
```

一簇一行，被吸收方的 id 必然退役：`c1` 只增长、未改指另一成员集（`usedIds` 保证），事件 id 在发出时（`c1`）可在当前集合解析；`c2` 随并簇消失而非被复用。判为符合 `:287`「不改写既有组身份」的单向语义（详见 O-7）。

`cluster.js` 第二套身份核查：

- `rg -n 'c\$\{index\}' src tests` 退出 1、无命中；全仓唯一簇 id 生成是 `repository.js:269` 的 ``id: `c${row.id}` ``（持久层自增行 id）。
- `buildClusters` 产物只含 `{ artistId, anchor, members }`，不带 id；`orderWithClusters` 的块顺位用 `rank`（`cluster.js:87`＝成员在原全序中的最早位置），块内排序只用 `time`／`rank`（`:105`），不读 `cluster.id`、不依赖簇枚举顺序。
- 反证：镜像把 `:87` 的 `rank` 固定为常量 0（等价于顺位退化为枚举序），跑 680 两文件＋`676-cluster-pages`＋`cluster.test.js`，11 条中 1 条红（`680 同间隙同时间多簇按既定稳定顺位…`），恢复后全绿。故「稳定顺位由成员最早原序位决定、且不读持久 id」有可运行证据。
- 身份复用落点：`repository.js:47-89`——先按成员建 `oldIdByMember`，整体替换后按「成员命中数」降序认领旧 id，`usedIds` 防一旧 id 分给两簇；锚点只随簇内容更新，不再充当保号键。簇身份仍只由持久层 id 一处表达，成员键复用 `cluster.js:7` 的 `clusterKey`（导出函数、单向依赖），没有第二套簇身份实现。
- 判定：**闭合**。`changedClusterOf` 仍按成员签名判「投影是否变化」，这是事件判据而非第二身份；纯重入 null、扩员命中、新增只发新增簇三侧均有实跑证据。

## §3 回归（8 条断言＋两处口径）

### §3.1 8 条受保护断言：逆替换 8 红 → 恢复 8 绿

装置在仓外镜像 `D:/tmp/r28end/m2`（`src`／`tests` 从当前字节逐字节复制，`node_modules` 用 junction，产品模块保持候选字节）；`mk-red.mjs` 按 r14 §4 行号表逆替换 11 处文本、覆盖 8 条断言，跑完即还原：

```text
MISSED=none
--- RED (inverse expectations restored) ---
✖ 689 零订阅者仍交付通知、游标照常推进；挂上订阅者后恰应用一次         AssertionError: 零订阅者不得写游标
✖ 1041 视图应用返回 Promise<false>：完成事实仍交付一次，游标按批次走查推进  AssertionError: 刷新失败不得写游标
✖ 1041 视图应用抛错：完成事实仍交付一次                               AssertionError: Expected values to be strictly deep-equal
✖ 1041 单画师缺口：视图失败的那轮留在待重放槽，后轮不越过，重载后只补交后轮  AssertionError: 应用失败不得宣称完成
✖ 1041 补跑成功与同轮重放共用已消费判定：通知/游标各一次，视图按真实结果重放  AssertionError: Expected values to be strictly deep-equal
✖ 1041 S-03 首次视图失败即登记定时器，恢复后自动交付                    AssertionError: 视图未应用不得通知
✖ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2]   AssertionError: 未接视图时完成事实不提交
✖ 689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实    AssertionError: 未应用成功不得发完成通知
ℹ tests 23 / pass 15 / fail 8
--- GREEN (candidate expectations) ---
ℹ tests 23 / pass 23 / fail 0
```

8 红均为预期断言失败，恢复后同一文件列表全绿；镜像内改动只在 `D:/tmp`，工作树零写入（复核哈希仍为 §1 表）。

### §3.2 `689-http-sse-contract:218` 新口径

`:218` 用 `deepEqual(unwatchedStorage.writes, [['similarity_cursor_1','5']])`，`:219-223` 断言通知 roundId 恰为 `[77]`。判两点：

- **仍能发现重复通知／重复写**：两处都是整份列表 `deepEqual`；多写一次、多通知一条立即红。§3.1 红态第 1 条正是把这两处一起逆替换后红在写入口径，说明断言有判定力。
- **未放宽成「任何情况都写」**：同文件 `watched` 分支（`:225-236`）仍只断言「应用成功后写一次」，没有新增「失败也写」的断言；`1041-cursor-prefix` 各用例与 §2.2 的 R6 失败输入都证明核证未过时游标不动、无通知。离页写的前置仍是「本轮核证通过且范围仍真」，不是「离页即写」。

### §3.3 `1068-selection-wiring:59`／`:60`

`:59` 为 `[['similarity_cursor_1','10']]`，`:60` 保持 `notified=[10]`（未改），`:61` 保持 `applied=0`；后段 `:73` 断言接上视图后 `applied=3`（回挂重放 10＋11、21），`:76-80` 两画师最终游标 `11`／`21`，`:81` 通知集合 `[10,11,21]`。该改动只把「离页交付的轮照常推进游标」写实，没有把「视图未应用」变成可写任意值，与 N-01 口径一致。

## §4 gate

以下均在 §1 的四份字节上、从仓根执行。

```text
ℹ tests 1339
ℹ pass 1338
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 34503.8556
```

基线由 r14 的 1337／1336 变为 1339／1338，差额即 r36a／r36b 新增的两条用例（`688` 第三条、`684` 第三条）；0 fail 仍成立。

| 命令 | 末行 | 退出 |
|---|---|---:|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`（统计：未实现 41 / 已实现 66 / 待依赖 15 / 待填 30 / 不涉及 1） | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1193`（前一行 `TEST_ONLY createStreamHandlers.waterfall-changed`） | 0 |

单文件体积按 `.git/hooks/pre-commit` 实际扩展名集过滤 `src,tests`（派单写「十一种」，钩子实列 12 种：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`；本席按钩子全列过滤）实测 `CODE_COUNT=0`；无过滤 `>20000 B` 仅两份数据表 `pinyin-table.json=266981`、`tag-cn.json=388749`，不在钩子扩展名内。

| 文件 | 字节 | 上限 |
|---|---:|---:|
| `src/web/waterfall/similarity-session.js` | 19450 | 20000 |
| `src/server/similarity/cluster.js` | 6501 | 20000 |
| `src/server/similarity/repository.js` | 15424 | 20000 |

并行批次：`src/server/misc-search/**`、`src/web/misc-search/**`、`020_misc_search.sql`、`wiring/misc-search.js`、`App.vue`、`server/http/routes.js` 本轮有变更，属另一批次；全量 gate 未因其失败，无需登记失败归属。r14 记录过一次 `689-reorder-scope` 并发超时；本轮复跑全量 0 fail，未复现。

## §5 新问题与观察项

本轮无新增阻断。五条闭合、反证到位，五项最高要求逐条核过：

1. **功能完整**：S-03／N-01／N-02／N-03／G-01 各有命令与实得输出（§2）；seq 覆盖未减——`688`／`684`／`1041`／`689`／`1068` 用例文件均在，且 `688`、`684` 各增一条针对本轮整改的用例。未交付项不属本候选。
2. **模块化**：依赖单向——`repository.js` 只新增 `import { clusterKey } from './cluster.js'`（`cluster.js` 零 import 的纯函数模块，无环）；`similarity-session.js` 仍只依赖 `similarity-model.js`／`similarity-api.js`，未深引用 shell 或组件内部路径。单一职责与共灭问答见下表。无新增 `extends`。状态纪律：`similarity-session.js` 的 `pendingRefresh`／`refreshRetryTimers`／`appliedSubscribers` 等全部在 `createSimilaritySession` 闭包内，模块级只有不可变常量 `BATCH_LIMIT`；`repository` 无模块级可变状态；不需要也不会新增 `@state-holder`。20 KB：§4 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：升序只在 `queueForRetry:91` 一处；槽形状只在 `:90` 一处；簇身份只在 `repository.replaceClusters` 一处；游标只经 `advanceCursor`。无覆写、旁路、兼容层、第二张表。
4. **禁止给不存在的东西加判定**：删掉了 `consumeRound`／`drainPending` 中不可达的 `'paused'` 返回值；新增的 `requireViewer` 是内部入链选项、非公开面，防的是「已入链唤醒在离页后核证」，`688` 第三条给出该窗口的实跑证据（§2.1），判为必要而非重复校验。没有为「以后可能」写回退。
5. **修改空间**：同一事实单一表示——重放次序、槽字段、簇 id、稳定顺位各一处；改一条规则只动一个函数，跨文件变更仅「持久层认领旧 id」与「纯函数导出成员键」这一条单向边。

### 共灭问答

| 模块／函数 | 移走该问题后一起失效的输出 | 单一职责 |
|---|---|---|
| `queueForRetry`／`scheduleRetry`／`drainRefresh` | 失败重放的全部输出：槽登记、定时器、手动 flush 重放、verify／view 两相推进 | 是 |
| `consumeRound`／`drainPending` | 完成事实交付：通知出口、判重、待办出队、视图应用触发；游标推进不在此（`advanceCursor` 独立） | 是 |
| `subscribeApplied`／`applyToViewers` | 视图订阅生命周期：登记、注销、最后一位注销清定时器、应用三态；无其它输出 | 是 |
| `replaceClusters` | 本轮簇行的整体替换：删旧、成员认领旧 id、重插成员；事件 before/after 由调用方同一读面取得 | 是 |
| `buildClusters` | 由页与页对事实构建簇：并查集、成员、锚点；不输出身份（id） | 是 |
| `orderWithClusters` | 把簇块放回全序：时间落点、稳定顺位、簇内连续；不读 id | 是 |

### 观察项（不阻断）

- **O-1 候选在审核中被改写**：15:22—15:27 三个产品文件与两条用例出现多次中间态；本报告只对 §1 表的最终字节负责。若收口时字节再变（任一文件哈希不等），本 PASS 不覆盖新字节，需增量复审。
- **O-2 N-02 行为用例的判定力**：`1041-slot-order` 第一条只断言「两条槽各重放一次」，不区分 1→2 与 2→1；次序判别在第二条源码断言与本报告的删排序探针。建议后续把「重放次序」做成可观测接缝（如注入仅测试用的 applied 记录），但不属本批阻断。
- **O-3 `drainRefresh` 返回 `'paused'` 但调用方只把它当「非停止」**（`:131`／`:264-265`）。当前可达且语义用于「停止本轮槽重放」，不违要求 4；后续若继续演化，建议改名 `'stopped'` 或复用 `'empty'`，避免被读成批次暂停。
- **O-4 `:162` 前置判断无专属用例**：它覆盖「回调已被事件循环取出、随后注销」的窄窗，与 `:260` 同族；`688` 第三条实际打的是 `:260` 的在途窗口。两者并存不构成重复校验，但若以后简化，需保留 `:260`。
- **O-5 全量基线数字变化**：1337／1336 → 1339／1338 由新增两条用例引起，非回归；skip 仍为 1。
- **O-6 本派单 gate 不含 e2e**：浏览器侧证据仍以 r13 记录为准，本轮未新增；`playwright` 未跑，不在本单一审范围。
- **O-7 并簇会退役被吸收的旧 id**：实测 `c1` 保留并增长、`c2` 消失（一簇一行，二者不可同时保留）。当前契约只要求事件 id 在发出时可在当前集合解析、既有 id 不改指另一成员集，故不判违规；若后续 B08 需要追溯历史簇 id，应另立读面，不属本批需求。
