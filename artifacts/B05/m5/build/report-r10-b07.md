# B05 M5 整改 r10-b07：同一事实在相邻层重复表示（三处）

状态：施工与自证完成，待一审。
写域：`src/server/similarity/runner.js`、`src/server/similarity/repository.js`、`src/server/waterfall/view.js`、
`src/web/main.js`、两个新增用例、本报告。未触碰 `WaterfallPage.vue`、`similarity-session.js`、
`src/server/main.js`、`wiring/similarity.js`、`waterfall/repository.js`、`domain.js`。
前置：`artifacts/B05/m5/build/report-r10-b04b.md` 已存在（2026-11-21 08:44:48，10991 B），本单在其后启动
（只核了存在性，未读内容）。

## 1. 谁在读（改前证据）

### 1.1 running 范围选择（runner 复刻 repository）

| 面 | 读者 | 位置 |
|---|---|---|
| `repository.listRunningRounds({crawlRoundId})` | 结算驱动 | `src/server/similarity/runner.js:87` |
| 同上（无参） | 恢复 | `src/server/similarity/runner.js:160` |
| `repository.listRoundsByArtist(artistId)` | **仅** runner 的 runPending 画师分支，随后自行过滤 `status === 'running'` 与 `related_round_id` | `src/server/similarity/runner.js:88-90` |

`runPending` 的真实入口：`drive.js:12`（onEntry，`{artistId}`）、`drive.js:17`（onRoundClosed，`{crawlRoundId}`）、
`wiring/similarity.js:60`（页对落账，`{artistId}`）、`src/server/main.js:358`（resume → `runner.resume()`）。

判定：repository 已持有同一语义（`status='running'` ＋ 可选 `related_round_id IS ?`），runner 侧是复刻。
→ 删 runner 复刻与 `listRoundsByArtist`（无其他读者），范围读面只留 `repository.listRunningRounds`
并补齐 `artistId` 限定。

### 1.2 勾选分发（集合与单一变量并存）

| 面 | 写入 | 读取 |
|---|---|---|
| `selectionSubscribers` | `src/web/main.js:60`（订阅时赋值） | `src/web/main.js:70`（唯一分发点） |
| `selectionListeners`（Set） | `src/web/main.js:59`（add） | **无**；仅 `src/web/main.js:102` clear（生命周期清理，不是读路径） |
| `subscribeSelectionChanged` 的注销函数 | `src/web/main.js:61`（从 Set 删） | 唯一订阅方 `similarity-session.js:242` 直接丢弃返回值 |

判定：真正参与分发的是单一回调持有；集合与注销都没有运行期读路径。
→ 删集合与 Set 注销，只留单一持有；注销收敛为清同一持有（不再是第二份状态）。
行为不变：会话只有一个订阅者，分发仍走同一回调。

### 1.3 展示来源（order 已随卡片出料，view 再算一次）

| 面 | 位置 | 说明 |
|---|---|---|
| 提供方 | `src/server/waterfall/order.js:24-25` | `displaySourceOf(card.sources, priority.pick)` 后 `{...card, displaySource}`；同一函数内排序键也读 `card.displaySource`（`:36-38`） |
| 重复计算 | `src/server/waterfall/view.js:42-47`（改前） | 对同一 `card.sources`、同一 `priority.pick` 再算一次并覆盖同名字段 |
| 下游真实读者 | `src/web/waterfall/waterfall-model.js:35-37`、`PreviewToolbar.vue:10`、`external-links.js:18,23,31,40`、`repository.js:238-239` | 都读 `card.displaySource` |

判定：order 是权威提供面，view 的复算没有独有读路径。
→ 删 view 复算与 `displaySourceOf` import，view 只透传卡片字段。

## 2. 改法

| # | 文件 | 改法 |
|---|---|---|
| 1 | `src/server/similarity/repository.js:199-217` | `listRunningRounds({artistId, crawlRoundId})` 成为唯一范围读面（running ＋ 可选画师 ＋ 可选相关轮）；删除 `listRoundsByArtist` |
| 1 | `src/server/similarity/runner.js:84-90` | `runPending` 只调 `repository.listRunningRounds({artistId, crawlRoundId})`，不再取原始行复筛 |
| 2 | `src/web/main.js:54-63,70,102` | 单一持有 `selectionSubscribers`；订阅返回的注销函数清同一持有；分发读同一持有；destroy 清同一持有 |
| 3 | `src/server/waterfall/view.js:8,12,39-44` | 删 `displaySourceOf` import 与 `priority` 依赖；输出直接透传 `card.displaySource`（随 `...card` 出料） |

## 3. 红态（实现前，用例先红；下为关键行摘录）

命令：`node --test tests/unit/similarity/686-running-scope-single-source.test.js tests/unit/waterfall/668-display-source-authority.test.js`

```
✖ 686 running 范围查询在仓库内唯一：按画师＋抓取轮／抓取轮／画师各自只返回 running
  AssertionError: 已完成轮不再属于运行范围
  + [ 2 ]   - []
✖ 686 runPending 两种入口同读 repository.listRunningRounds：不存在第二套过滤
  Error: runner 不得自行选择 running 范围
    at Object.runPending (src/server/similarity/runner.js:88:20)
✖ 668 展示来源随卡片出料：view 只读 order 的判定，不复算第二套
  AssertionError: view 出的展示来源必须就是 order 卡片上的那一个
  'Y' !== 'P'
ℹ pass 0
ℹ fail 3
```

## 4. 绿态（实现后）

同一命令：

```
✔ 686 running 范围查询在仓库内唯一：按画师＋抓取轮／抓取轮／画师各自只返回 running
✔ 686 runPending 两种入口同读 repository.listRunningRounds：不存在第二套过滤
✔ 668 展示来源随卡片出料：view 只读 order 的判定，不复算第二套
ℹ tests 3
ℹ pass 3
ℹ fail 0
```

全量：`node --test`

```
ℹ tests 1185
ℹ pass 1184
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

`node tools/verify-readers.mjs` 末行：`PASS ZERO-READER keys=1094`（改前 1095，未上升）。
其余校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`。

## 5. 变异红与引用归零

| 处 | 变异（把收敛改回原重复形态） | 对应用例 | 红行 |
|---|---|---|---|
| 1a | runner 改回 `listRoundsByArtist` ＋ 自筛 status/related | 686 第二用例 | `Error: runner 不得自行选择 running 范围` at `runner.js:88:20` |
| 1b | `listRunningRounds` 忽略 `artistId` | 686 第一用例 | `已完成轮不再属于运行范围`：`actual [2]` vs `expected []` |
| 3 | view 恢复 `displaySourceOf(card.sources, priority.pick)` | 668 | `'Y' !== 'P'` |

处 2 无行为变异面（被删的集合与注销本来就没有读路径，改前改后行为相同），按派单许可用
「删前删后行为不变 ＋ 现有用例全绿 ＋ 引用计数归零」证明：

- 删前：`rg -n "selectionListeners" src/web/main.js` → 4 行（`54`/`59`/`61`/`102` 所在块）；
- 删后：`rg -n "selectionListeners" src tests` → 0 行；
- `selectionSubscribers` 改后 5 行全部是**同一持有**的声明／赋值／注销／分发／清理，不存在第二份状态；
- `node --test` 1184 pass / 0 fail（含 `1068` 勾选会话用例）。

删掉的重复面引用：

- `rg -n "listRoundsByArtist" src` → 0（tests 内仅 1 处同名测试桩，故意抛错，用于反证 runner 不再调用）；
- `rg -n "selectionListeners" src tests` → 0；
- `rg -n "displaySourceOf\(card\.sources" src` → 仅 `src/server/waterfall/order.js:24`（唯一提供面）。

## 6. 五项自证（2—5）

| 项 | 自证 |
|---|---|
| 2 模块化 | running 范围语义下沉到 repository（纯数据层，可脱离 UI 测试）；view 只透传卡片字段，不持第二套判定；依赖方向仍为 runner→repository、view→orderProjection。改动的 5 个源文件 6864/13255/4448/3004/6433 B，新增用例 2950/2359 B，全部 < 20000 B。**观察项（不阻断）**：`src/web/waterfall/WaterfallPage.vue` 20436 B（mtime 08:32，属并行单文件，本单禁改）仍在 20000 B 之上，全仓 code-size count≠0 不是本单引入。 |
| 3 禁止补丁套补丁 | 每处只保留一个权威实现：范围只在 repository、分发只在单一持有、展示来源只在 order；无覆写、无旁路、无兼容分支；被删的 `listRoundsByArtist` 无任何生产读者。 |
| 4 禁止给不存在的东西加判定 | 删掉无读路径的 Set／注销分支与 view 的第二套复算；`listRunningRounds` 的 `artistId` 限定有两处生产入口（onEntry `drive.js:12`／页对落账 `wiring/similarity.js:60`）在用，非「以后可能」。 |
| 5 修改空间 | 范围、分发、展示来源各只有一处表示；后续改其中任一事实只改一处，不牵动相邻层。**观察项（不阻断）**：`domain.js:38-46` 仍向 `createWaterfallView` 多传一个 `priority` 键（JS 忽略）；该文件不在本单写域，删除归组合根负责人。`tests/unit/similarity/689-reordered-strict.test.js:127-129` 同理为测试侧多传键。 |
