# B05 M5 施工 · 一审增量 r30（r39 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；本次审核对象＝工作树当前状态。
判据锚点＝二审 r16 §7 的 R16-01、R16-02；施工记录 `artifacts/B05/m5/build/report-r39.md` 只作定位线索。

## §1 结论

B05M5_BUILD_REVIEW: PASS 4 / FAIL 0

R16-01 闭合（拆店＋双向反证实跑），R16-02 闭合（冗余回调判定已删，两路 GET 计数与真时钟时序实测成立）；
本轮未引入新缺陷（I1 消费方全部跟上、I3 无消费方按旧面使用）；结构四条全量重判通过；gate 全绿。

候选九件哈希与派单冻结表逐项一致（§2 表），审核全程未漂移。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256 前缀（实测） | 与冻结 |
|---|---:|---|---|
| `similarity/repository.js` | 1938 | `A76BA42B838D5704` | 一致 |
| `similarity/round-store.js` | 6910 | `6F322394BF17F5E1` | 一致 |
| `similarity/cluster-store.js` | 3789 | `D830587DCCA2E054` | 一致 |
| `similarity/pair-store.js` | 3117 | `7D211D9290641733` | 一致 |
| `similarity/commit.js` | 1810 | `A5CA704E0E089EB1` | 一致 |
| `similarity/round-view.js` | 1113 | `CBCA518CE565090A` | 一致 |
| `web/waterfall/similarity-session.js` | 19297 | `E9D72EA126826A34` | 一致 |
| `tests/unit/similarity/676-store-commutual.test.js` | 4004 | `9452F6107043A08D` | 一致 |
| `tests/unit/waterfall/688-s03-timer-guard-single.test.js` | 4168 | `1031BEDB15587B3C` | 一致 |

九件全量 SHA-256 与冻结表逐字符相等；收尾复量仍一致。I4 通过，无漂移搁置。

## §3 R16-01（含双向反证原始输出）

### 3.1 拆分事实（实读）

| 文件 | 唯一承担的表／问题 | 证据 |
|---|---|---|
| `round-store.js` | `similarity_round`＋`similarity_round_page`／轮身份与页成员 | `rg 'similarity_round' src/server/similarity` 只命中本文件 |
| `cluster-store.js` | `similarity_cluster`＋`similarity_cluster_member`／整轮替换与按轮读 | `rg 'similarity_cluster'` 只命中本文件 |
| `pair-store.js` | `similarity_pair`／页对事实落账与复用读 | `rg 'similarity_pair'` 只命中本文件 |
| `commit.js` | 无 SQL；唯一跨店事务（簇替换＋完成迁移） | `import` 只有 `../db.js`；注入两店 |
| `round-view.js` | 无 SQL；轮读面合并簇投影 | `rg '^import'` 无输出 |
| `repository.js` | 无 SQL；组合根与窄注入面 | `rg 'similarity_(round|pair|cluster)'` 无命中 |

事务归属：`materializeRunningClusters`／`completeRound` 各自在 `withTransaction` 内先条件读 running，
再 `replaceClusters`，`completeRound` 末步 `markCompleted`（`commit.js:11—31`）。单店写入
（`startRound`／`expandRunningRound`／`savePairFact`）各持自己的事务，不与另一店合并。

### 3.2 反向证一：删簇两表（本席探针 `D:\tmp\b05m5-r30\r1601.mjs`）

```text
{"case":"D1-drop-cluster-tables","facts":[
 ["startRound",1,"running"],["listRunningRounds",1],["ensure.pairResult","match"],
 ["listPairFacts",1],["reuse.reversed","match"],
 ["clusters.listClusters","no such table: similarity_cluster"],
 ["read.getLatestRound","no such table: similarity_cluster"],
 ["runner.runPending","no such table: similarity_cluster"]]}
EXIT=0
```

`startRound`＋`listRunningRounds` 仍有结果；生产 `executor.ensure` 经 `ports.executor`（页对店）算出 `match`
并落账；`listPairFacts`＝1；无序键反查复用 `match`。簇侧三处（簇读、带簇读面、runner 物化）
全部如实以 `no such table` 失败——移走簇持久化，簇的全部输出一起失效，页对输出不受影响。

### 3.3 反向证二：只删 `similarity_pair`

```text
{"case":"D2-drop-pair-table","readClusters":1,"readLatestMembers":2,"readCompletedAfter":0,
 "pairsListFacts":"no such table: similarity_pair","pairsSave":"no such table: similarity_pair"}
{"case":"cluster-write-without-pair","after":[{"id":"c1","anchor":2,"members":2}]}
EXIT=0
```

删页对表后：簇读面 1 簇、轮读面成员 2、完成轮批次 0，均可用；**簇写**（再次物化）仍成功并保号 `c1`；
页对读与页对写均以 `no such table` 失败。两问题各自共灭，双向成立。

### 3.4 与 r16 反例的差异

r16 反例的根因是「组合根把同一个仓库交给 runner、read 和 executor」：删簇表时 executor 仍经同一对象服务。
现 `wiring/similarity.js:25—65` 按消费方分别注入：`executor` 只拿 `ports.executor`（＝页对店），
`read` 只拿 `ports.read`（＝轮＋簇读面），`runner` 只拿推进所需面。r16 的同一探针语义已反向。
`src/server/similarity` 内无第二个 `similarity_cluster`／`similarity_pair` 引用点。

## §4 R16-02（含两路 GET 与真时钟实测）

### 4.1 该行已不存在

`similarity-session.js:159—164` 现为：

```js
const timer = setTimeout(() => {
  refreshRetryTimers.delete(artistId);
  // 定时器只作为该画师同一串行链的唤醒：重放后用同一游标走查推进（不另开第二条推进路径）。
  // 唤醒在链上执行时订阅者可能已注销，故按「需有人值守」入链，执行时再判一次。
  enqueueFlush(artistId, { baseline: false, requireViewer: true });
}, delay);
```

回调内无零订阅判定；全文件 `appliedSubscribers.size === 0` 只剩三处：

```text
50:  if (appliedSubscribers.size === 0) return 'unmounted';      // 视图应用结果分类
156: if (appliedSubscribers.size === 0) return;                  // 唯一建 timer 处
258: if (requireViewer && appliedSubscribers.size === 0) return; // 链上门槛（保留）
```

### 4.2 录制时钟两路（`D:\tmp\b05m5-r30\r1602b.mjs`）

```text
{"case":"A-unmount-before-expiry","mounted":{"gets":1,"timers":[5000]},"unmounted":{"gets":1,"timers":[]},
 "afterStaleCallback":{"gets":1,"timers":[]}}
{"case":"B-expiry-then-unmount","gets":2,"timers":[]}
EXIT=0
```

- **到期前注销**：首失败 1 次 GET、有订阅者才建 5000 ms timer；注销后 `timers=[]`；
  手动执行已排入事件队列的过期回调，GET 仍为 1，链上 `requireViewer` 拦住。
- **到期后注销**：首失败 1 次 → 正常 open 发起第 2 次 GET 在途 → timer 到期入链 → 注销 →
  放行在途 GET 返回未完成，GET 停在 **2**，无残留 timer。

（首版探针用裸 `fn()` 调回调，探针自身的 timer 登记未置 inactive，曾打印 `timers:[5000]`；
改为 `fire()` 先置 inactive 后复跑，输出如上，`timers=[]`。这是探针瑕疵，不是会话残留。）

### 4.3 真时钟时序（`r1602.mjs` case C，r15 原场景）

```text
{"case":"C-real-clock","untilUnmount":2,"afterInFlightGets":2}
EXIT=0
```

到期（5250 ms）后注销、再放行在途 GET，仍只有 2 次 GET，未复现 r15 的第 3 次。

### 4.4 判据依据（若需说明）

r16 的裁定是「回调内的零订阅判定为冗余」：建 timer 只在有订阅者时发生，最后一位注销同步清全部活跃 timer，
且 `Map.delete` 与判定之间无可调入用户代码的操作；行为等价性另由链上 `requireViewer` 承担。
本席认同该判据并以「该行不存在」为闭合条件，不以行为绿替代结构判据。

## §5 本轮是否引入新缺陷（I1／I3）

### 5.1 I1 改动完备性

本批改动面（16:00 后 `src/tests`，剔除 B09 的 `misc-search`／`web/misc-search`／`524—526` 用例）：

```text
新增  src/server/similarity/{round-store,cluster-store,pair-store,commit,round-view}.js
重写  src/server/similarity/repository.js
修改  src/server/wiring/similarity.js
修改  src/web/waterfall/similarity-session.js
新增  tests/unit/similarity/676-store-commutual.test.js
新增  tests/unit/waterfall/688-s03-timer-guard-single.test.js
```

消费方逐一对上（实读调用面 vs 注入面）：

| 消费方 | 调用的方法（`rg -o 'repository\.[a-z]+'`） | 注入面 | 结果 |
|---|---|---|---|
| `executor.js` | `getCompletedPairFact`／`recordPairFailure`／`savePairFact` | `ports.executor`＝pairs | 3/3 存在 |
| `read.js` | `getRoundById`／`getLatestRound`／`getLatestCompletedRound`／`listClusters`／`listCompletedRoundsAfter` | `ports.read`＝view | 5/5 存在 |
| `runner.js` | `startRound`／`readRunningRound`／`expandRunningRound`／`listRunningRounds`／`listPairFacts`／`listCompletedPairFacts`／`listClusters`／`materializeRunningClusters`／`completeRound`／`getLatestCompletedRound` | `ports.runner` | 10/10 存在 |
| `commit.js` | `rounds.runningRoundOf`／`rounds.listRoundPages`／`rounds.markCompleted`／`clusters.replaceClusters`／`clusters.listClusters` | 直接注入两店 | 5/5 存在 |
| `round-view.js` | `rounds.getRoundById`／`rounds.getLatestRound`／`rounds.getLatestCompletedRound`／`rounds.listCompletedRoundsAfter`／`clusters.listClusters` | 直接注入两店 | 5/5 存在 |

生产组合根 `wiring/similarity.js:28—64` 的装配与各店导出面逐项对应；`main.js:220/246/329/366`
只消费 `read`／`drive` 两个出口，接口未变（签名与 r16 前一致）。
被删的 `ensureRoundPages` 无任何调用方（`rg -n 'ensureRoundPages' src tests` 无输出）；
旧聚合 `createSimilarityRepository` 在 `src` 内无生产调用方，仅测试使用。

### 5.2 I3 消费端反证

- `executor` 拿到页对店后仍只调页对三法，不触簇表（D1：簇表删除后 `ensure` 仍 `match`）——不是「拿新面按旧面用」。
- `read` 拿到 view 后仍只调轮＋簇读面；D2 中页对表删除后读面照常。
- `runner` 拿到合成面后不调 `replaceClusters`，簇写只经 `commit`（`rg 'replaceClusters' src` 仅 `commit.js:16/29` 与店定义）。
- `wiring/similarity.js` 不再把 `stores` 整包交给任何消费方；`stores.ports.*` 是唯一分发点。
- 全量 `node --test` 0 fail（§6）证明没有遗留的旧面调用在运行时爆炸。

### 5.3 新缺陷判定

未发现新的阻断。两处非阻断观察（§8）：`ports.runner` 面偏宽、旧聚合仍留作测试夹具。


## §6 结构四条（全量重判）

### 6.1 依赖接口不依赖实现

本批七件（`repository／round-store／cluster-store／pair-store／commit／round-view／similarity-session`）的真实 `import` 面：

```text
round-store  -> ../db.js
cluster-store-> ./cluster.js
pair-store   -> ../db.js, ./pairing.js
commit       -> ../db.js
round-view   -> （零 import）
repository   -> round-store, cluster-store, pair-store, commit, round-view
session      -> （零 import）
pairing      -> ./cluster.js            cluster.js -> （零 import）
```

`rg -n "^import" src/server/similarity/cluster.js` 无输出、`round-view.js` 无输出；`pairing -> cluster` 单向，
`cluster` 不回收，无环。生产组合根 `wiring/similarity.js:28/34/54` 只把 `stores.ports.{read,executor,runner}`
交给对应消费方，`rg -n "stores\.[a-zA-Z]" src` 在 `repository.js` 之外只有这三行；没有任何消费方 import 对方
实现路径，也没有读写对方内部字段（`ports` 是显式函数袋）。`commit.js`／`round-view.js`／`repository.js`
`rg "similarity_(round|pair|cluster)"` 无命中——SQL 只在各店内部。

逐消费方实测（`rg -o "repository\.[a-zA-Z]+"` 去重 vs 注入面）：

| 消费方 | 注入面 | 使用／暴露 |
|---|---|---|
| `executor.js` | `pairs`（仅页对店对象） | 3／5 |
| `read.js` | `view`（仅轮读投影） | 5／5 |
| `runner.js` | `ports.runner`（rounds＋pairs 合成） | 10／16 |
| `commit.js` | `{rounds, clusters}` | 5／5 |
| `round-view.js` | `{rounds, clusters}` | 5／5 |

`runner` 暴露 16 命中 10，未用的 6 个（`getRoundById／getLatestRound／listCompletedRoundsAfter／
markCompleted／getCompletedPairFact／recordPairFailure`）在各自窄面上都有真实调用方（`round-view`／`commit`／
`executor`），不是新增的无调用公开面，只作观察（§8-a）。**判 PASS。**

### 6.2 单一职责（移走该问题，哪些输出一起失效）

| 模块 | 问题 | 全部输出 | 移走问题后 | 证据 |
|---|---|---|---|---|
| `round-store.js` | 轮身份与页成员 | 9 法（开轮／读 running／扩页／完成序／markCompleted…） | 9 法全灭；簇、页对侧不受影响 | D1／D2 两向均未波及轮侧 |
| `cluster-store.js` | 一轮的簇与成员 | `replaceClusters`、`listClusters` | 2 法全灭；页对侧仍 `match` | D1：删簇两表后 `listClusters` 报 `no such table`，`executor.ensure`＝`match` |
| `pair-store.js` | 页对事实 | `savePairFact`／`listPairFacts`／`listCompletedPairFacts`／`getCompletedPairFact`／`recordPairFailure` | 5 法全灭；簇读面仍可用 | D2：删页对表后 `read.listClusters=1`、`getLatestRound.clusters[0].members=2` |
| `commit.js` | 跨店原子提交 | `materializeRunningClusters`、`completeRound` | 2 法全灭，且无第二处提供联合提交 | `rg replaceClusters src` 仅 `commit.js:16/29`＋店定义 |
| `round-view.js` | 一轮对外长什么样 | 5 个读法 | 5 法全灭；无 SQL、不持事务，只合并两店读 | 文件 1,113 B，零 import |
| `repository.js` | 组合装配 | `createSimilarityStores`／`createSimilarityRepository` | 去掉即无装配来源；无 SQL、无判定 | 1,938 B，`rg SQL 关键字` 无命中 |

六个问题两两独立：簇问题移除不影响逐对事实与轮推进（D1），页对问题移除不影响簇读面（D2）。
`repository.js` 是组合根，非第二个业务规则，符合「组合根装配」条款。**判 PASS。**

### 6.3 组合优先于继承

`rg -n "extends " src/server/similarity src/server/wiring/similarity.js src/web/waterfall/similarity-session.js`
无输出（零命中）。复用全部为工厂注入与事件：`createSimilarityStores(db,{clock})`、
`createPairExecutor({repository,metricsOfPair,comparePair,factsOf})`、
`executor.subscribePairCompleted((event)=>runner.runPending(...))`（`wiring/similarity.js:64`）。
**判 PASS。**

### 6.4 状态纪律

`node tools/export-contract.mjs --out D:/tmp/b05m5-r30/contract-snapshot.json` 末行
`SNAPSHOT modules=262 seq=34/30 missing=2 state=0`，全仓 `stateHolders` 合计 0；`rg -n "@state-holder" src tests`
无输出——登记与代码一致（无新增未登记状态）。

新增六件模块顶层 `let/var`：`rg -n "^(let|var) " src/server/similarity --glob '*.js'` 无输出。
仅有的状态都在工厂闭包内：`wiring/similarity.js:31 let runner=null`、
`similarity-session.js:37—38 let appliedSubscribers/started`（缩进 2 格，属 `createSimilaritySession` 闭包）。
存量豁免 `store.js:84 noticeSeq`、`panel-stream.js:6 source` 本轮未改动（不在本批改动面），仍按豁免名单成立。
**判 PASS。**

结构四条全量重判：四项均 PASS，无新增 `extends`，无新增未登记可变状态，无跨层深引用。
## §7 gate（定向＋全量＋体积＋四校验器）

### 7.1 全量 `node --test`

```text
EXIT=0
ℹ tests 1363
ℹ pass 1362
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 33409.4128
```

### 7.2 定向（similarity＋waterfall，unit＋integration，92 个用例文件）

```text
FILES=92   EXIT=0
ℹ tests 268 / pass 268 / fail 0 / skipped 0 / duration_ms 11504.9723
```

两个新用例单独复跑（`node --test tests/unit/similarity/676-store-commutual.test.js
tests/unit/waterfall/688-s03-timer-guard-single.test.js`）：5 tests / 5 pass / 0 fail，
用例名见 §3.2—§3.3、§4.1—§4.2。

### 7.3 单文件体积（最高要求 2 机检）

```text
按钩子扩展名（.js .mjs .cjs .jsx .ts .tsx .vue .css .scss .sass .less .html）:
  Get-ChildItem src,tests -Recurse -File -Include <11 种> | Where Length -gt 20000  =>  Count 0
全文件（含数据 JSON）:
  COUNT=2 —— src/server/pinyin-table.json 266981 B, src/server/tag-cn.json 388749 B（不在钩子范围）
本批两件实测: pairing.js 3771 B, similarity-session.js 19297 B（< 20000）
```

### 7.4 四条校验器

```text
node tools/verify-batch-plan.mjs     EXIT=0  PASS V1–V7
node tools/verify-schedule.mjs       EXIT=0  PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 EXIT=0 PASS BATCH-TABLE B05
node tools/verify-readers.mjs        EXIT=0  PASS ZERO-READER keys=1207
```

### 7.5 本轮改动面与 B09 排除

16:00 后 `src/tests` 变更（`git status` ＋ mtime）＝本批六件＋两个用例，另有 B09 的 `misc-search`／
`web/misc-search`／`524—526` 用例在同窗口被改，按派单不计本单阻断；全量跑未出现这些文件的失败
（1362 pass / 0 fail），`verify-readers` 亦无 B09 键被报零读者。

### 7.6 收尾复量（I4）

九件候选收尾再量一次：字节与 SHA-256 仍与 §2 表逐字符相同，审核期间无漂移；无向工作树误写
（`export-contract` 输出定向 `D:/tmp/b05m5-r30/`，工作树只新增本报告）。

gate 全绿。**判 PASS。**
## §8 观察项（不阻断）

- **a · `ports.runner` 面偏宽**：16 暴露／10 使用（未用 6 个见 §6.1）。这 6 个在各自窄面上都有真实调用方
  （`markCompleted`←`commit.js:30`，`getRoundById/getLatestRound/listCompletedRoundsAfter`←`round-view`，
  `getCompletedPairFact/recordPairFailure`←`executor.js:11/22/33`），不是无调用公开面，也无新增死代码。
  `ports` 是组合根内部函数袋、非模块导出面，故不违最高要求 4；若要更窄，可另案把 runner 端口写成显式 10 键。
- **b · 旧聚合 `createSimilarityRepository`**：`src` 内无生产调用方（`wiring/similarity.js` 只用
  `createSimilarityStores`），消费方是 20＋ 个用例与 `tests/e2e/fixtures/waterfall-env.js`。属测试夹具面，
  非本轮新增；后续把夹具改到 `ports` 后可评估删除，不阻断。
- **c · `round-view.js` 五法为薄委托**（`rounds.*`／`clusters.listClusters` 直转，仅 `withClusters` 合并投影）。
  职责单一、无第二份判定逻辑；与最高要求 5 不冲突，记录备查。
- **d · B09 未复现**：施工记录 r39 提到 `misc-search` 偶发失败与 `verify-readers` 命中；本席全量跑 0 fail、
  `verify-readers` PASS keys=1207，二者均未复现。B09 文件同窗口变更按派单不计本单阻断。
- **e · 探针瑕疵已披露**：`D:\tmp` 首版假时钟探针直接调 `fn()` 绕过假 `setTimeout` 的 `fire()`，留下
  `active=true` 的伪残留；改为 `fire()` 先置 inactive 后复跑 `timers=[]`。是探针写法问题，不是会话残留（§4.2）。

本报告结论：R16-01、R16-02 均以自建探针实测闭合；本轮未引入新缺陷；结构四条全量重判通过；gate 全绿。
