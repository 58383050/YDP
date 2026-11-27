# B05 M5 整改 r36b（G-01 簇身份跨物化稳定）

范围：`src/server/similarity/{repository,cluster,runner}.js` 与 G-01 用例。
未改 `similarity-session.js`、`misc-search/**`、017 迁移、`changedClusterOf`、事件载荷字段。

## §1 改法

1. `src/server/similarity/repository.js:46-69`：`replaceClusters` 删旧行前先按本轮读旧簇
   `SELECT id, anchor_work_id, anchor_page_key FROM similarity_cluster WHERE round_id = ?`，
   键＝`${anchor_work_id}|${anchor_page_key ?? ''}`。重插时锚点命中旧键 → 显式带旧 `id`
   （`:63-66`）；未命中才走自增（`:58-62`）。同一事务内删除→重插，无第二张簇表、无旁路写口。
2. `src/server/similarity/cluster.js:50-51`：`buildClusters` 不再生成 `c${index}-${artistId}`
   序号 id；构建结果的身份只由 `artistId`＋`anchor`＋`members` 表达，持久层 id 是唯一权威。
   `orderWithClusters` 的块（`:88`）与排序（`:105`）改用成员最早顺位 `rank` 作稳定顺位；
   该顺位在互斥簇间唯一，原 id 比较是不可达分支，删除后无行为变化（既有 676/680 用例全绿）。
3. `src/server/similarity/runner.js:50-62`：核对无改动。事件 `clusterId` 取
   `materialized.after`（同事务内 `listClusters`，`repository.js:144`）里的簇 id，不取 build 结果；
   因此事件 id 与 POST 后读面同源。

## §2 用例与证据

- `tests/unit/similarity/684-group-identity.test.js`
  - `G-01 重入：同一成员集合两次物化后 clusterId 不变且可解析`
  - `G-01 增量：第三次物化只发新增簇，旧簇 id 不变`
- 真 SQLite `:memory:`、真 `createSimilarityRepository`／`createPairExecutor`／
  `createSimilarityRunner`；相关抓取轮保持未结算，轮停在 running。
- 断言：两次物化 id 逐一相同；首次事件 id 在重入后仍可解析；`changedClusterOf(before, after)`
  为 `null`（纯重入不发事件）；新增一对后只发一条新簇事件且旧簇 id 不变。

红→绿（先写用例、后改代码）：

```text
改前 node --test tests/unit/similarity/684-group-identity.test.js
✖ 重入 ... actual ['c3','c4'] expected ['c1','c2']
✖ 增量 ... actual ['c2']     expected ['c1']
改后同命令
✔ G-01 重入 ... (33.3329ms)
✔ G-01 增量 ... (27.5003ms)
ℹ tests 2 / pass 2 / fail 0
```

反证（仓外临时 loader 把锚点复用改回自增，同一用例必须红）：

```text
node --import $env:TEMP/b05-g01-legacy-id.mjs --test tests/unit/similarity/684-group-identity.test.js
✖ 重入 ... actual ['c3','c4'] expected ['c1','c2']
✖ 增量 ... actual ['c2']     expected ['c1']
EXIT=1
```

原 r14 探针（同命令、真运行）改后：

```text
G01 {"n":2,"after":["c1"],"first":[{"id":"c1","count":1,"resolves":true}],"unchanged":["c1"]}
G01 {"n":4,"after":["c1","c2"],"first":[{"id":"c1","count":2,"resolves":true}],"unchanged":["c1","c2"]}
```

## §3 Gate

- `node --test`：`tests 1331 / pass 1330 / fail 0 / skipped 1`；相似域单测 64/64、
  集成 17/17。
- 四校验器末行：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；
  `PASS BATCH-TABLE B05`；`PASS ZERO-READER keys=1193`。
- 体积：代码后缀 `CODE_COUNT=0`（数据 JSON 不计，PLAYBOOK §13）；本单文件
  `repository.js 14420 B`、`cluster.js 6501 B`、新用例 `4950 B`，均 < 20000 B。

## §4 五项表态

1. 功能完整：G-01 两项义务（当前集合可解析、纯重入不重写身份）落在上述两个具名用例，
   红态可复现、绿态实跑通过；无 seq 遗漏。
2. 模块化：仅持久层写口与纯构建函数内改；无新 import 边、无 `extends`、无新增模块级
   可变状态（`preservedIds` 为事务内局部量）；依赖方向不变，领域用例脱离 UI。
3. 禁止补丁套补丁：`replaceClusters` 仍是簇写入唯一实现，本改法落在该实现内；无覆写、
   旁路、兼容层或第二张簇表。
4. 禁止给不存在的东西加判定：删除 `orderWithClusters` 不可达的 id 比较；未新增公开面、
   未重复校验上层不变量、未写回退分支。
5. 修改空间：身份事实只在持久层 id 一处表示；构建结果不再私造第二套 id；小改动仅触及
   替换写口与两处纯函数。

B05_M5_FIX_B: DONE 1 / PARTIAL 0
