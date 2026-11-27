# r35 服务端逐组事件缺口（running 中 0→1 不发 similarity-group）

## 结论

**已修复，本单 gate 全绿。** 唯一权威 `artifacts/B05/m5-plan.md:287`：`before`＝上一次物化后的
`listClusters(roundId)` 投影（建轮后首次为空），`after`＝本次物化后的同一读面投影；两者不同才发一次
`similarity-group`，随后 after 整体物化成为下一次 before。

## 两个自答问题

1. **before 投影取自哪里，为什么 running 时它没变？** before 是 `similarity_cluster` 行在上一次物化
   之后的投影，唯一读面＝`repository.listClusters(roundId)`（GET running 的 `clusters` 同源）。原实现
   `runner.materialize` 只调 `repository.materializeRunningClusters` 覆写行，**从不读取、也不比较 before**，
   所以 running 中 0→1 时没有逐组事件；只有建轮时硬编码 `clusterCount:0` 的 `similarity-started`。
   另：持久层簇 id 每次整体替换都会重发，跨物化身份只能取成员页集合，不能用 id 判等。
2. **新增发布点与 `similarity-started` 是否同一条链？** 同一条。两者都走 runner 的同一 `notify(detail)`
   （`src/server/similarity/runner.js:26`）→ 组合根注入的同一 `publish`（`src/server/wiring/similarity.js:53`
   ← `src/server/main.js:233` 的 `publishWaterfall`）→ 既有单条 SSE `waterfall-changed`。没有第二条通道、
   第二个发布点或第二套簇计数；`clusterCount` 仍取 `listClusters` 当前集合大小。

## 用例（先红）

新增 `tests/unit/similarity/684-live-group-event.test.js`，5 条：

- `684 逐组事件：running 轮首个簇出现恰发一条 similarity-group`
- `684 逐组事件：同一投影重复物化不重复发`
- `684 逐组事件：同一次回调多对只发一条`
- `684 逐组事件：零分组轮只有 started，clusterCount=0 合法`
- `684 逐组事件：clusterCount 取当前簇集合大小，不累加配对或成员`

红态（实现前）：

```text
node --test tests/unit/similarity/684-live-group-event.test.js
tests 5 / pass 1 / fail 4 / EXIT=1
首个簇出现必须恰发一条逐组事件，实得 [{"kind":"similarity-started","artistId":7,"roundId":1,"clusterCount":0}]
```

零组基线用例本就通过（其义务是「不发 group」），其余四条精确复现 review G-01。

## 改动

1. `src/server/similarity/cluster.js:140` 新增纯函数 `changedClusterOf(before, after)`：按成员页
   集合签名比较两次投影，返回 after 中第一个新出现/成员集合变化的簇，无变化返回 `null`。
   不用持久层簇 id 判等——`replaceClusters` 每次整体替换都会重发 id；成员集合在域内单调
   （并簇/扩容），纯移除不在契约内。
2. `src/server/similarity/repository.js:125` `materializeRunningClusters` 在同一事务内返回
   `{ before, after }`：两者都取 `listClusters(roundId)` 同一读面（before＝替换前、after＝替换后），
   不新增第二套簇表示。
3. `src/server/similarity/runner.js:50` `materialize` 用 `changedClusterOf` 判差异；有变化时经
   既有唯一 `notify` 发一条 `{ kind:'similarity-group', artistId, roundId, clusterId: changed.id,
   clusterCount: after.length }`。`clusterId` 是 after 中可解析的持久簇 id，`clusterCount` 是同一次
   `listClusters` 的簇集合大小（不是成员数、不是事件累加）。

**范围边界**：逐组事件只在 running 物化点（`runRound` 的两处 `materialize`）发出；完成是另一个终局
事实（`similarity-complete`），其最终投影由完成事件触发的 GET 读取（§2.3 completed 分支），不另设
第二个发布点。§2.6 给 A01 逐组更新的条件即「任务仍在进行」，与完成事实分开。

**判据 4 自证**：没有新增簇计数，也没有第二个发布点。`clusterCount` 直接取本次
`materializeRunningClusters` 返回的 `after.length`，而 `after` 就是 `listClusters` 同一读面；
`before` 也取同一读面，不存在「物化簇 / live 簇」两套表示。事件发布仍只有 runner 的
`notify`→`publish` 一条链（与 `similarity-started` / `similarity-complete` 同一条）。

## gate

新用例绿态：

```text
node --test tests/unit/similarity/684-live-group-event.test.js
tests 5 / pass 5 / fail 0 / EXIT=0
```

评审 G-01 反例复演（同一 fixture，`publish` 换收集器）：

```json
{"status":"running","storedClusters":1,"liveClusters":1,"events":[{"kind":"similarity-started","artistId":7,"roundId":1,"clusterCount":0},{"kind":"similarity-group","artistId":7,"roundId":1,"clusterId":"c1","clusterCount":1}]}
```

running 中 0→1 现在恰发一条 `similarity-group`，`clusterCount` 与 `listClusters` 当前集合一致。

回归面：

```text
node --test "tests/unit/similarity/*.test.js"             tests 62 / pass 62 / fail 0
node --test "tests/integration/similarity/*.test.js"      tests 17 / pass 17 / fail 0
node --test <全部 import 本次改动模块的 33 个用例文件>       tests 76 / pass 76 / fail 0
```

机检：

```text
CODE_COUNT=0（十一种扩展名，src/tests）
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1097
```

体积：`cluster.js=6601 B`、`repository.js=13529 B`、`runner.js=7657 B`、
`684-live-group-event.test.js=5479 B`，均 < 20000 B。

**越界说明（不属本次改动）**：全量 `node --test` 在并行整改单的既有红上不绿，且本次全量进程出现
CPU 停滞挂起（已终止）。两处红与本改动无 import 关系，只测前端会话：
`tests/unit/waterfall/684-retry-slot.test.js`（review O-1 排序冗余）、
`tests/integration/waterfall/684-baseline-entry-points.test.js`（review D-01 跨画师基线），
按任务边界「前端会话与导出面另有单，不要动」保留给对应整改单。
