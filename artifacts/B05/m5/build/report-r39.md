## 结论

B05_M5_FIX_E: DONE 2 / PARTIAL 0

## R16-01（拆分图＋双向反证实跑输出＋事务归属）

### 拆分图

```
similarity/round-store.js    similarity_round + similarity_round_page   开轮／补页／running 读／扩页／完成序
similarity/cluster-store.js  similarity_cluster + similarity_cluster_member  整轮替换（含保号）／按轮读
similarity/pair-store.js     similarity_pair                            无序键规范化／落账／复用读
similarity/commit.js         （无 SQL）唯一跨店事务：簇替换＋running→completed
similarity/round-view.js     （无 SQL）轮读面合并簇投影
similarity/repository.js     （无 SQL）组合根：createSimilarityStores → {rounds,clusters,pairs,commit,view,ports}
```

`ports` 是组合根给出的窄注入面，各消费方只拿自己问题的店：

| 消费方 | 注入面 | 内容 |
|---|---|---|
| `executor` | `ports.executor` = `pairs` | `getCompletedPairFact`／`savePairFact`／`recordPairFailure` |
| `read` | `ports.read` = `view` | 轮读面＋`listClusters` |
| `runner` | `ports.runner` | `rounds` ＋ `pairs` ＋ `clusters.listClusters` ＋ `commit.*` |

生产组合根 `src/server/wiring/similarity.js:24-62` 按上表分别注入，不再把同一个大仓库交给三方。
`executor` 不再持有簇面，`read` 不再持有页对写面，runner 也不直接持簇表写面（只经 `commit`）。

### 事务归属

唯一跨两店的事务是「最终联合提交」：`completeRound` 在一个 `withTransaction` 内
先 `build` 出最终簇、再 `clusters.replaceClusters`、最后 `rounds.markCompleted`（`src/server/similarity/commit.js:20-33`）。
`materializeRunningClusters` 同理（同文件 `:11-19`）。SQL 只在各店内一份，`commit.js` 只定边界，不复制 SQL。
单店写入（`savePairFact`、`startRound`、`expandRunningRound`）各自持自己的事务，不与另一店合并。

### 反向证一：只删簇两表

用例 `tests/unit/similarity/676-store-commutual.test.js`（node:test，真实 `migrate` 内存库）：
`DROP TABLE similarity_cluster_member; DROP TABLE similarity_cluster;` 之后走生产调用面。

```
✔ 676/R16-01 删簇两表：页对生产调用仍可用，簇相关调用如实报错 (45.855ms)
✔ 676/R16-01 反向只删页对表：簇读面仍可用，页对相关调用如实报错 (30.1136ms)
ℹ pass 2
ℹ fail 0
```

第一条断言的实际内容：`startRound`＋`listRunningRounds` 仍返回 1 轮；生产 `executor.ensure` 仍算出
`match` 并落账；`listPairFacts`＝1；无序键反查 `getCompletedPairFact` 仍复用 `match`；
`clusters.listClusters` 抛 `no such table: similarity_cluster`；`runner.runPending` 同样以该错误 reject
（簇物化是簇问题的输出，表没了不得假装成功）。

### 反向证二：只删 `similarity_pair`

同一文件第二条：先物化一个 2 成员簇，再 `DROP TABLE similarity_pair`。簇读面
`createSimilarityRead(ports.read).listClusters` 仍返回 1 簇、`getLatestRound(...).clusters[0].members.length`＝2；
`pairs.listPairFacts` 抛 `no such table: similarity_pair`。两个问题各自共灭。

### 红态（变异反证）

在 `pair-store.savePairFact` 事务内临时插入 `SELECT COUNT(*) FROM similarity_cluster`（把簇表拉进页对店）：

```
✖ 676/R16-01 删簇两表：页对生产调用仍可用，簇相关调用如实报错 (92.9308ms)
  Error: no such table: similarity_cluster
ℹ pass 1 / fail 1
```

变异已撤销，复跑 2/2 绿。此红态说明该用例确实能抓到「同一入口替两个问题服务」。

### rg 边界

```
$ rg -n 'similarity_cluster' src/server/similarity
cluster-store.js:1,17,23,24,47,51,57,65,72
```

只在 `cluster-store.js`（同目录测试 `676-store-commutual.test.js` 用 DROP 语句引用表名，不在 `src`）。
`rg -n 'similarity_pair' src/server/similarity` 只在 `pair-store.js`。

### 顺带清掉的零读者面

拆分后 `verify-readers.mjs` 抓到 `createRoundStore.ensureRoundPages` src=0 tests=0（原 repository 上的同名方法
本就无调用方，属最高要求 4 禁止的「无调用方公开面」），已删除，不留在新店上。

## R16-02（删除位置＋两路 GET 计数＋rg 证明）

### 删除位置

`src/web/waterfall/similarity-session.js` 的 `scheduleRetry` 定时器回调内，原第 162 行：

```js
const timer = setTimeout(() => {
  refreshRetryTimers.delete(artistId);
  if (appliedSubscribers.size === 0) return;   // ← 删除
  enqueueFlush(artistId, { baseline: false, requireViewer: true });
}, delay);
```

保留链上 `flushForArtist` 的 `if (requireViewer && appliedSubscribers.size === 0) return;`（现 `:258`）。
没有新增旁路：回调仍只做「出队＋入同一串行链」两件事。

### rg 证明

```
$ rg -n 'appliedSubscribers.size === 0' src/web/waterfall/similarity-session.js
50:    if (appliedSubscribers.size === 0) return 'unmounted';        # 视图应用结果，不是注销判定
156:    if (appliedSubscribers.size === 0) return;                    # 建 timer 前（唯一建 timer 处）
258:    if (requireViewer && appliedSubscribers.size === 0) return;   # 链上门槛（保留）
```

删后 `rg -n 'if \(appliedSubscribers\.size === 0\) return;' src/web/waterfall/similarity-session.js` 只剩 `:156`，
定时器回调内已无该行。

### 两路 GET 计数（删后）

用例 `tests/unit/waterfall/688-s03-timer-guard-single.test.js`，录制时钟桩：

```
✔ R16-02 到期前注销：定时器被清、回调即使被调用也不再发 GET（共 2 次）
✔ R16-02 到期后注销：timer 到期先入链、链上判零订阅者，仍停在 2 次 GET
✔ R16-02 回调入口已无零订阅判定：只剩建 timer 与链上两处
ℹ pass 3 / fail 0
```

- 到期前注销：首次核证 1 次 GET → 注销清 timer → 手动调用已排队的过期回调 → 链上 `requireViewer` 拦住，`gets=1`（全程 2 次 GET 上限里的第二次留给正常重放，离页后不再发生）。
- 到期后注销：首次 1 次 GET → 正常 open 发起第 2 次并在途 → timer 到期入链 → 注销 → `gets=2` 停住。

### 删前／删后对照

| 状态 | 688-s03-offpage-timer | 1041-slot-*／verify-retry／cursor-prefix | 源码结构断言 |
|---|---|---|---|
| 删前（原候选） | 3/3 绿 | 16/16 绿 | — |
| 删后 | 3/3 绿 | 16/16 绿 | 新增用例 3/3 绿 |

定向复跑（删后）：

```
$ node --test tests/unit/waterfall/688-s03-offpage-timer.test.js tests/unit/waterfall/1041-*.test.js
ℹ tests 19 / pass 19 / fail 0
```

### 为什么两条 GET 路径本身不构成判据

把该行临时加回（变异），两路 GET 用例仍 3/3 里的前两条绿，只有源码结构断言变红：

```
✔ R16-02 到期前注销…（共 2 次）
✔ R16-02 到期后注销…仍停在 2 次 GET
✖ R16-02 回调入口已无零订阅判定：只剩建 timer 与链上两处
  AssertionError: 回调内不得再判定零订阅者
```

这与二审 r16 §7 的判断一致：该判定对可观察行为无影响，是冗余分支（最高要求 4），
故判据必须是「该行已不存在」而非「行为仍对」。变异已撤销。

## gate

### 定向

```
$ node --test $(rg --files tests/unit/similarity tests/unit/waterfall tests/integration/similarity tests/integration/waterfall -g '*.test.js')
ℹ tests 268 / pass 268 / fail 0 / cancelled 0 / skipped 0 / todo 0
EXIT=0
```

### 全量

```
$ node --test
ℹ tests 1363 / pass 1362 / fail 0 / skipped 1
EXIT=0
```

先前一次全量的 `56 无画师固定代表作品…`（`tests/integration/identity/schema-negative.test.js:95`）
因工作区里未跟踪的 `src/web/misc-search/` 命中 `cover` 扫描而红，属 B09 在改的范围，非本单；
该目录状态变化后复跑已 0 fail（1358→1363 的增量含本单新增 5 条用例），仍按归属记 B09。

### 单文件体积

```
$ Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and $_.Extension -match '\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' } | Measure-Object | % Count
0
```

### 四校验器

```
PASS V1–V7
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1207
```

`verify-readers.mjs` 现 `ZERO_READER 0 / TEST_ONLY 91 / 通过 1116`。本单首次扫描抓到
`createRoundStore.ensureRoundPages`（src=0 tests=0，原 `repository.js` 上的同名方法本就无调用方），已删除；
其后一度剩 `resultZones.stableId (src/web/misc-search/result-model.js:115)` 属 B09，随该目录改动消失。

## 结构自证（无环、无 extends、@state-holder、20 KB）

| 项 | 证据 |
|---|---|
| 无环 | `round-store`→`db`；`cluster-store`→`cluster`（纯函数）；`pair-store`→`db`＋`pairing`；`commit`→`db`＋注入两店；`round-view`→无 import；`repository`→四店＋`commit`＋`view`。无回边。 |
| 无 `extends` | `rg -n '\bextends\b' src/server/similarity src/web/waterfall/similarity-session.js` 无命中。 |
| `@state-holder` | 新增文件均为 `create*(db, {clock})` 工厂，无可变模块级状态；无新登记，也无未登记全局可变状态。会话文件的 `appliedSubscribers`／timer 表／槽仍是工厂闭包，未新增模块级状态。 |
| 20 KB | 最大新增文件 `round-store.js` 6910 B；`similarity-session.js` 19297 B（较原 19450 B 减少 153 B）；全仓 count=0。 |

### 字节与 SHA-256

| 文件 | 字节 | SHA-256 |
|---|---|---|
| `src/server/similarity/repository.js` | 1938 | `A76BA42B838D5704B8F8F690E8C5EA237C6E2D3E8369981246B0D321A51FC3B7` |
| `src/server/similarity/round-store.js` | 6910 | `6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F` |
| `src/server/similarity/cluster-store.js` | 3789 | `D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2` |
| `src/server/similarity/pair-store.js` | 3117 | `7D211D9290641733B75685AA8600B57F61686F55D764DD130B2049364F37E98D` |
| `src/server/similarity/commit.js` | 1810 | `A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9` |
| `src/server/similarity/round-view.js` | 1113 | `CBCA518CE565090A47BA47455595B1EAAF839F2D2CBC80B08F90E5DD8BA9824C` |
| `src/web/waterfall/similarity-session.js` | 19297 | `E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F` |

## 未闭合项

- `tests/unit/waterfall/688-s03-timer-guard-single.test.js:91` 用源码文本断言「回调内无该行」，
  属结构断言而非行为断言；这是二审 r16 指定的判据（行为两路本就等价），已在 §R16-02 说明。
- 全量曾出现一次 `56 无画师固定代表作品…` 失败，归 B09（`src/web/misc-search/` 未跟踪目录），
  当前工作区状态下已不失败；若 B09 改动回退，该失败会重现，不计本单。
- `verify-readers.mjs` 的 `resultZones.stableId` 曾在本单扫描时为零读者、归 B09；当前已随该目录改动消失。
