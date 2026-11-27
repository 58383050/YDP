# B05 M5 施工 · 一审增量 r31（r40a 整改后）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）；审核对象＝工作树当前状态。
判据锚点＝二审 r17 §4 的 R17-01／R17-02／R17-03；施工记录 `artifacts/B05/m5/build/report-r40.md` 只作定位线索。

## §1 结论

B05M5_BUILD_REVIEW: PASS 3 / FAIL 1

- **R17-01 闭合**、**R17-02 闭合**、**R17-03 闭合**（三条均以自建探针实测，见 §3）。
- **FAIL-1（新增阻断，非 r17 三件）**：`pair-store.js:73—75` 的 `recordPairFailure` 未传 `pairOrigin`，
  在真实迁移库上确定性抛 `Provided value cannot be bound to SQLite parameter 9.`，确定性失败落账整条不可用
  （§4，探针 `D:\tmp\b05m5-r31\rpairfail.mjs`）。该路径正是 m5-plan `:98`／`:167` 定义的
  「failed 仅由 SIM/EXEC 在确定性终点落账」唯一写点，且 `listPairFailures`（m5-plan `:95`，gates (c)② 形态 2
  唯一读面）在 `src`／`tests` 均零命中——单一职责与最高要求 1 同时不成立。现行 275 条定向用例全绿，
  说明该路径**零测试覆盖**（§4.3），属「功能未长齐而 gate 仍绿」的漏检。

## §2 候选冻结复核（I4）

| 文件 | 字节（实测） | SHA-256（实测，全量） | 与冻结 |
|---|---:|---|---|
| `similarity/admission.js` | 1616 | `84E130A146E0C29EA3720EB99C47ACACE1A641013383D9F6E0D7A97107F2F93D` | 一致 |
| `similarity/cluster.js` | 6501 | `807C48F187414DB315295F0EB574173CAF702B8B98786EBAD616FA2778349481` | 一致 |
| `similarity/cluster-store.js` | 3789 | `D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2` | 一致 |
| `similarity/commit.js` | 1810 | `A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9` | 一致 |
| `similarity/comparator.js` | 7268 | `FB152E6C6078E47E39188CD4CD6425AF8F1744F1FCCC120C4A663DC1F0617164` | 一致 |
| `similarity/drive.js` | 1142 | `6F63ED2DA9B56692A95076EE1DB2108FC39497A1C568A364C66FC52E914A4304` | 一致 |
| `similarity/executor.js` | 1993 | `ABC8CCE7CBBE2353DB4F2D93E1421AA3A21DAE0DD00984EC8A8534C2C8B977CA` | 一致 |
| `similarity/pairing.js` | 3771 | `433FDCEC487384EA62854DF1BD4B18AA1327ED5CC5CC6CFACA3712B5F832FB43` | 一致 |
| `similarity/pair-store.js` | 3117 | `7D211D9290641733B75685AA8600B57F61686F55D764DD130B2049364F37E98D` | 一致 |
| `similarity/read.js` | 642 | `AC831A9D797C1BBE343F202364B739D8A3DD162BD73FAE849B196C8A9EB7A495` | 一致 |
| `similarity/repository.js` | 2110 | `361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF` | 一致 |
| `similarity/round-store.js` | 6910 | `6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F` | 一致 |
| `similarity/round-view.js` | 929 | `25CE4F3E818238E8525873DBCF59CCAAD9C1CE37B1FDD25B628B8A3F12126C22` | 一致 |
| `similarity/runner.js` | 7657 | `5F6A1A88BF725D982222FDBE8858D6E025620BFF08EE3851067925CFCE33B01A` | 一致 |
| `wiring/similarity.js` | 3579 | `3244B25261B7F2F712D058FC67E96242F6BB4AEB6F248B05386AFB9142B23040` | 一致 |

十五件全量 SHA-256 与冻结表逐字符相等；收尾复量仍一致（§7.5）。I4 通过，无漂移搁置。

## §3 三条闭合判定

### 3.1 R17-01 闭合

`round-view.js` 现在只剩合并一个问题，三个出口全部经 `withClusters`（`:11—22`）：

```text
view  : ["getLatestRound","getRoundById","listCompletedRoundsAfter"]
read  : ["getLatestCompletedRound","getLatestRound","getRoundById","listClusters","listCompletedRoundsAfter"]
```

探针 `D:\tmp\b05m5-r31\r1701.mjs`（真库迁移，先完成一轮再删表），原始输出：

```text
{"case":"D1-drop-clusters","view":[["getRoundById","ERR no such table: similarity_cluster"],
 ["getLatestRound","ERR no such table: similarity_cluster"],
 ["listCompletedRoundsAfter","ERR no such table: similarity_cluster"]],
 "read":[["getLatestCompletedRound","{\"roundId\":1,\"completedAt\":1000,\"completedSeq\":1}"],
 ["listClusters","ERR no such table: similarity_cluster"],
 ["getLatestRound","ERR no such table: similarity_cluster"]]}
{"case":"D2-drop-rounds","view":[["getRoundById","ERR no such table: similarity_round"],
 ["getLatestRound","ERR no such table: similarity_round"],
 ["listCompletedRoundsAfter","ERR no such table: similarity_round"]],
 "read":[["listClusters","len=1"],["getLatestCompletedRound","ERR no such table: similarity_round"]]}
EXIT=0
```

两向都成立：删簇时合并三出口一起失效、`getLatestCompletedRound` 仍可用；删轮时合并三出口一起失效、
`listClusters` 仍可用。r17 判的「移走合并问题后仍有两类可用输出」已不存在——那两类直转输出已各归
自己的问题（`read.js:8—9`）。**判闭合。**
### 3.2 R17-02 闭合

旧平面形状已从生产模块移除，`repository.js` 只剩一个导出：

```text
tests/unit/similarity/676-repository-surface.test.js:16
  assert.deepEqual(Object.keys(repositoryModule).sort(), ['createSimilarityStores']);
:17  assert.equal(repositoryModule.createSimilarityRepository, undefined, ...);
```

全树实测（`rg -n createSimilarityRepository --glob '!node_modules' --glob '!.git' .`）除该用例自身两行断言外，
命中只剩 `artifacts/` 下的历史方案与快照，`src` 与 `tests` 的业务代码零命中：

```text
src   : 0
tests : 2（均为断言「它不存在」本身）
```

`tests/e2e/fixtures/waterfall-env.js:23/75` 已改接 `createSimilarityStores`，`:82` 用 `ports.read`、
`:162—179` 用 `rounds/pairs/commit` 三个店面——不再有测试依赖旧展平形状。生产 `wiring/similarity.js:24`
只调 `createSimilarityStores`。**判闭合。**

### 3.3 R17-03 闭合

端口键集合与真实调用面交叉核对（`repository.js:21—40` 定义，`rg -o 'repository\.[a-z]+'` 取真实调用）：

```text
executor 暴露 3 : getCompletedPairFact, recordPairFailure, savePairFact
executor 静态 3 : 同上（executor.js:11/22/33）
runner   暴露 10: startRound, listRunningRounds, readRunningRound, expandRunningRound,
                  getLatestCompletedRound, listClusters, listPairFacts, listCompletedPairFacts,
                  materializeRunningClusters, completeRound
runner   静态 10: 同上（runner.js 去重后逐项命中，无一多无一缺）
```

**动态反证**（`D:\tmp\b05m5-r31\r1703.mjs`，用 `Proxy` 记录真实一轮里端口被访问的键，`orderOf` 桩按
生产 `order.js` 同型调用注入的 `clustersOf`）：

```text
{"case":"real-round-port-usage","status":"completed","completedSeq":1,"clusters":1,
 "executor":{"exposed":[3],"used":["getCompletedPairFact","savePairFact"]},
 "runner":{"exposed":[10],"used":["completeRound","expandRunningRound","getLatestCompletedRound",
   "listCompletedPairFacts","listPairFacts","listRunningRounds","materializeRunningClusters",
   "readRunningRound","startRound"]}}
EXIT=0
```

跑完两轮（`r1703b.mjs` case A）补齐上一完成轮投影路径，runner 10/10 全部被访问、
`runnerMissing=[]`：

```text
{"case":"A-two-rounds","roundId":2,"status":"completed","runnerUsed":[10 项全含],"runnerMissing":[]}
```

`executor` 的 `recordPairFailure` 在正常路径不被访问是正确形状（只在确定性终点走），其可达性见 §4——
本轮 FAIL-1 正落在该键上。键集合本身无「多分发无人读的键」（r17 的 19→10／5→3 已落地）。
**判闭合**（端口裁剪本身），但该端口的实现在 §4 判不通过。

## §4 新缺陷（FAIL-1）

### 4.1 现象

`src/server/similarity/pair-store.js:73—75`：

```js
recordPairFailure(pair) {
  savePairFact({ ...pair, pairResult: null, pairState: 'failed' });
},
```

`savePairFact`（`:33—45`）的 INSERT 显式列出 11 列，第 9 个绑定值是 `pair.pairOrigin`；
`017_similarity.sql` 对该列声明 `pair_origin TEXT NOT NULL CHECK (pair_origin IN ('new','reused','admission'))`。
生产调用方 `executor.js:22` 与 `:33` 传的是 `{ artistId, roundId, ...pair, reason }`——**没有 `pairOrigin`**。
于是 `undefined` 绑到 NOT NULL 列，SQLite 直接拒绝。

### 4.2 探针（`D:\tmp\b05m5-r31\rpairfail.mjs`，真实迁移库）

```text
{"noOrigin":["recordPairFailure-no-origin","ERR Provided value cannot be bound to SQLite parameter 9."],
 "withOrigin":["recordPairFailure-with-origin","ok"],
 "rows":[{"work_id":1,"peer_work_id":2,"pair_state":"failed","pair_origin":"new","reason":"undecodable"}]}
EXIT=0
```

同一次调用补上 `pairOrigin:'new'` 即落账成功——根因就是缺这一个字段，不是库不可写。

### 4.3 为什么 gate 没拦住

```text
rg -n "cover_unavailable|recordPairFailure|undecodable" tests --glob '*.js'
  -> 仅 2 处：675-artist-scope 的替身（recordPairFailure: () => {}，不落库）
             676-repository-surface 的键名断言（只看 Object.keys，不调用）
rg -n "pair_state.*failed|reason.*undecodable" tests --glob '*.js'  -> 0
rg -n "listPairFailures" src tests --glob '*.js'                    -> 0
```

即：确定性失败落账这条唯一写点**没有任何一条用例真正调用过**，所以 275 条定向用例全绿而缺陷存在。
同时 m5-plan `:95` 规定的唯一读面 `listPairFailures` 在 `src` 与 `tests` 均未实现——写点坏、读点缺，
构成最高要求 1（功能不完整，无运行证据）与要求 2（单一职责：该问题的写与读两端都不成立）的双重不达标。

### 4.4 生产可达性说明

`main.js:233` 当前 `coverProvider: null`，`wiring/crawl-engine.js:27—30` 的 `pairs.similarity` 是
「未就位」桩，所以本缺陷今日不在线上触发；但 `wiring/similarity.js:32—37` 在 `coverProvider` 就位时
立即构造 `createPairExecutor` 并注入 `stores.ports.executor`，`executor.js:20—26`／`:31—35` 的两条
确定性终点分支随即成为活路径。按最高要求 1「本批负责的每条规则都落地」，`675`（GM-015 执行侧）与
`683` 的失败分支义务段现在没有可运行证据，不能以「@B06 未就位」把写点缺陷推给下一批——落账是
SIM/EXEC 自身的职责，不是封面供货方的职责。

### 4.5 修法方向（供整改单参考，本席不改码）

`recordPairFailure` 应自带失败行的 `pairOrigin` 语义（`executor` 已持有 `origin`，`ensure` 的第三参
默认 `'new'`），或由 `executor.js:22/33` 显式传入；并补一条真库用例断言
`recordPairFailure` 后 `similarity_pair` 出现 `pair_state='failed'`＋`reason` 行。二者取其一即可，
但必须**一处**承载该事实（最高要求 5），不得两处各写一份默认值。
