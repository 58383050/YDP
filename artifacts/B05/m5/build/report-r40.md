# B05 M5 施工整改 r40a（收口补单：验证＋报告）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

## 结论

B05_M5_FIX_F: DONE 3 / PARTIAL 0

三条缺陷均由 r40 的代码改动闭合，本单只做验证与取证，未再改产品代码。

## R17-01 · 新轮次读投影把独立的直转输出留在合并模块

### 改动后形状

`src/server/similarity/round-view.js:5-24` 只剩合并投影一个问题：`getRoundById`／`getLatestRound`／
`listCompletedRoundsAfter` 三个出口全部经 `withClusters`，输出即「一轮对外长什么样（轮＋簇）」。
两类直转输出回到各自问题的读面：`getLatestCompletedRound` 直取轮店、`listClusters` 直取簇店，
在 `src/server/similarity/read.js:8-9` 各一行，不寄生合并投影。

### 共灭证据（探针，`artifacts/B05/m5/build/evidence/r40a-probe-after.txt`）

先写两个成员并完成一轮，再分别删表（后者关外键以观察已有簇）：

```
{"mode":"drop-clusters","viewKeys":["getLatestRound","getRoundById","listCompletedRoundsAfter"],
 "mergedLatestRound":{"err":"no such table: similarity_cluster"},
 "mergedByArtist":{"err":"no such table: similarity_cluster"},
 "readLatestCompleted":{"ok":{"roundId":1,"completedAt":1000,"completedSeq":1}},
 "readListClusters":{"err":"no such table: similarity_cluster"}}
{"mode":"drop-rounds","viewKeys":["getLatestRound","getRoundById","listCompletedRoundsAfter"],
 "mergedLatestRound":{"err":"no such table: similarity_round"},
 "mergedByArtist":{"err":"no such table: similarity_round"},
 "readLatestCompleted":{"err":"no such table: similarity_round"},
 "readListClusters":{"ok":["c1"]}}
```

对照 r40 红态（`evidence/r40-probe-before.txt`，同探针改动前）：`merged` 返回
`{"roundId":1,"completedAt":1000,"completedSeq":1}` 而 `metadata` 报错、`listClusters` 返回 `["c1"]`——
同一模块里有两类不随合并问题失效的输出。改动后 `view` 的键集合只有合并三函数，两类直转输出
各自只随自己的问题失效（删簇时 `getLatestCompletedRound` 仍可用，删轮时 `listClusters` 仍可用）。

### 用例

- `tests/unit/similarity/676-round-view-commutual.test.js:32`（删簇两表，投影三出口全失效）
- `tests/unit/similarity/676-round-view-commutual.test.js:43`（删轮两表，投影三出口全失效）
- `tests/unit/similarity/676-round-view-commutual.test.js:54`（导出面：投影无两类直转输出）
- `tests/unit/similarity/676-round-view-commutual.test.js:65`（投影三函数／读面五函数）

### 生产消费面

两类直转输出在生产确有消费方，故归读面而非删除：
`src/server/waterfall/view.js:23-24`（`getLatestCompletedRound`＋`listClusters`）、
`src/server/waterfall/routes.js:98/102/122`（`getRoundById`／`getLatestRound`／`listCompletedRoundsAfter`），
读面由 `src/server/wiring/similarity.js:27` 交出、`src/server/main.js:220` 注入瀑布流域。

## R17-02 · 生产模块新保留旧形状兼容层

### 改动后形状

`src/server/similarity/repository.js` 的导出面只剩 `createSimilarityStores`（`:13`），
旧扁平接口 `createSimilarityRepository` 已整体删除，无同名别名、无兼容分支。

### 证据（`evidence/r40a-probe-after.txt`）

```
{"mode":"repository-export","keys":["createSimilarityStores"]}
{"mode":"wired-entry","completion":"completed","completedSeq":1,"clusters":1}
```

第二条用真实 `createSimilarityDomain`（`src/server/wiring/similarity.js`）经 `drive.onEntry()` 进页，
断言的是生产链 `wiring → runner → 持久层完成`，不经过任何旧接口；删除旧导出后该链仍走到
`status=completed`／`completedSeq=1`／簇 1 个。

### 用例

- `tests/unit/similarity/676-repository-surface.test.js:15`（导出键集合恰为 `createSimilarityStores`）
- `tests/unit/similarity/676-repository-surface.test.js:20`（`src/` 全树无 `createSimilarityRepository` 消费方）
- `tests/unit/similarity/676-repository-surface.test.js:59`（裁剪端口仍完成真实一轮）

### 反证（`evidence/r40a-mutant-red.txt` / `evidence/r40a-iso-green.txt`）

隔离副本同一批用例：原样 `pass 8 / fail 0`；把旧平面导出加回 `repository.js` 后
`676/R17-02 组合根不再导出旧平面仓库` 与 `676/R17-02 src 内无旧平面仓库的消费方` 双双失败。

## R17-03 · 新端口额外分发给无调用方的 11 个键

### 改动后形状

端口键＝消费方真实调用面，逐键取自 `runner.js`／`executor.js` 的调用点：

| 端口 | 键数 | 键 |
|---|---|---|
| `executor`（`repository.js:22-26`） | 3 | `getCompletedPairFact`／`recordPairFailure`／`savePairFact` |
| `runner`（`repository.js:28-39`） | 10 | `startRound`／`listRunningRounds`／`readRunningRound`／`expandRunningRound`／`getLatestCompletedRound`／`listClusters`／`listPairFacts`／`listCompletedPairFacts`／`materializeRunningClusters`／`completeRound` |

11 个无调用方键（runner 的 `getCompletedPairFact,getLatestRound,getRoundById,listCompletedRoundsAfter,listRoundPages,markCompleted,recordPairFailure,runningRoundOf,savePairFact`；
executor 的 `listCompletedPairFacts,listPairFacts`）已不再分发。对照：
`rg -n "repository\.[A-Za-z]+" src/server/similarity/runner.js src/server/similarity/executor.js`
命中 18 处，去重后恰为上表 10＋3 键，无多余键。

### 证据（`evidence/r40a-probe-after.txt`）

```
{"mode":"ports","runner":10,"executor":3,
 "runnerKeys":["completeRound","expandRunningRound","getLatestCompletedRound","listClusters",
 "listCompletedPairFacts","listPairFacts","listRunningRounds","materializeRunningClusters",
 "readRunningRound","startRound"],
 "executorKeys":["getCompletedPairFact","recordPairFailure","savePairFact"]}
```

红态同探针对照（`evidence/r40-probe-before.txt`）：`runner:19, executor:5`。

### 用例

- `tests/unit/similarity/676-repository-surface.test.js:35`（两端口键集合逐键相等）
- `tests/unit/similarity/676-repository-surface.test.js:59`（裁剪后端口仍完成真实一轮：`completed`／`completedSeq=1`）

### 反证（`evidence/r40a-mutant-red.txt`）

隔离副本把端口退回「`executor: pairs` ＋ runner 展开两店」后，`676/R17-03 端口键集合＝消费方真实调用面`
失败（19→10／5→3 的键集合断言不再成立）。

## Gate

全部按本单第 4 条只跑允许项，未跑 Playwright／e2e／`npm run build`／`npm test`。

| 项 | 命令 | 结果 |
|---|---|---|
| 定向 | `node --test` 42 个 similarity 用例文件 | `tests 92 / pass 92 / fail 0` |
| 邻域 | `node --test` similarity＋waterfall 94 文件 | `tests 275 / pass 275 / fail 0` |
| 全量 | `node --test` | `tests 1378 / pass 1377 / fail 0 / skipped 1`（`evidence/r40a-gate-node.txt`） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05` |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1208` |
| 体积 | `Get-ChildItem src,tests -Recurse -File` 过滤代码后缀 | `CODE_COUNT=0`（`ALL_COUNT=2` 为 `pinyin-table.json` 266981／`tag-cn.json` 388749 登记数据，不在钩子后缀内，按 `PLAYBOOK.md:373` 不计） |
| 归属快照 | `node tools/export-contract.mjs` | `SNAPSHOT modules=264 seq=34/30 missing=2 state=0`，`missing seq: 124,125` 为不涉及项 |

改动文件体积（均远低于 20 KB）：`round-view.js` 929 B、`read.js` 642 B、`repository.js` 2110 B、
`wiring/similarity.js` 3579 B；新增用例 3977 B／3474 B。

## 五项表态

1. **功能完整**：R17-01/02/03 三条各给出改动后命令＋原始输出（上节探针与用例），并有隔离副本反证；
   未改动的 seq 覆盖面由 `node --test` 1378 项与四校验器守住。本单不新增 seq，不丢覆盖。
2. **模块化**：三店（轮／簇／页对）各答一问，跨店事务只在 `commit.js`，合并投影只在 `round-view.js`，
   组合根只做装配（`repository.js` 无 SQL、无判定）；端口按消费方窄面注入，键集合由调用点反推而非声明。
   未新增 `extends`；无新增模块级可变状态（`runner.js` 的 `inFlight` 为既有、本轮未动）；
   四个改动文件均 < 4 KB，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：删除旧平面导出而非加别名／兼容层；直转输出移回其归属模块而非在合并模块加分支；
   端口裁剪是删键，不是加「忽略多余键」的旁路。同一规则（一轮对外形状）只有一个权威实现
   ＝`round-view.js`，读面只转发不重复判定。
4. **禁止给不存在的东西加判定**：删掉的正是无调用方的 11 个键与无生产消费者的旧导出；
   `getLatestCompletedRound`／`listClusters` 有真实调用方（`waterfall/view.js:23-24`）故保留在读面；
   未新增回退分支或不可达分支，未加「以后可能」的兼容入口。
5. **必须留下良好的修改空间**：轮读形状的改动只落在 `round-view.js` 一个文件（929 B），
   端口增减只改 `repository.js` 一处对象字面量；「一轮对外长什么样」只由 `round-view.js` 表示一次，
   轮店／簇店不再各自重复投影，读面只做转发。
