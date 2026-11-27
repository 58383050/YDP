# B05 M5 整改 r5d1 — `similarityRead` 死接线

范围：只修一审 r4 的 N-02（`similarityRead` 在 `routes.js` 死接线）。不碰 engine、不做 `createEngine` 装配。

## 选甲（推荐改法）

读面从「两个入口」（`services.similarityRead` 直供 HTTP + `domain.similarity`）收敛为**一条**：`waterfallDomain.similarity`。

- `similarityRead` 归一为取值函数交给 view；domain 的 `similarity` 改成取值时才解析的 getter。
- `services.similarityRead` 与其在 `routes.js` 的解构一并删除。
- 乙案不需要：读面仍由瀑布流域承载（view 的簇判定要用它），只是不再另开一条 HTTP 直供线。

## 逐文件改动

| 文件:行 | 改动 |
|---|---|
| `src/server/waterfall/domain.js:19-21` | 新增归一：`const similarityOf = typeof similarityRead === 'function' ? similarityRead : () => similarityRead;`（组合根给取值函数，e2e／集成夹具直接给读面对象，同一形状） |
| `src/server/waterfall/domain.js:43` | `createWaterfallView({ ..., similarityOf, ... })`（原 `similarity: similarityRead`） |
| `src/server/waterfall/domain.js:51-54` | 返回值 `similarity` 改为 getter：`get similarity() { return similarityOf(); }`（原 `similarity: similarityRead` 一次性快照） |
| `src/server/waterfall/view.js:12` | 形参 `similarity` → `similarityOf` |
| `src/server/waterfall/view.js:21-26` | `sortedCards` 内先取值再判断：`const similarity = similarityOf?.() ?? null;`，`if (!similarity) return [];` 后用法不变 |
| `src/server/main.js:243` | `createWaterfallDomain({ ..., similarityRead: () => similarityDomain.read, ... })`（延迟取值；取值发生在两域都构造完之后，不受构造先后影响） |
| `src/server/main.js:315-316` | 删除 `services.similarityRead: similarityDomain.read`；保留 `similarityDrive`，注释改为「读面唯一通路是 `waterfallDomain.similarity`」 |
| `src/server/http/routes.js:52` | 删除 `similarityRead,` 解构项（死接线） |

`routes.js` 的两条相似端点（`/similarity/round`、`/similarity/rounds`）本来就只读 `domain.similarity`，未改。

### 施工期间的外部变化（如实记录）

本单施工中，另一并行任务把 `main.js` 的相似域构造提前到瀑布流域之前（`main.js:225-246`）。因此：

- 传值 `similarityDomain.read` 也能工作（不再是 TDZ），但仍是**构造时快照**；取值函数对两种构造顺序都成立，故保留取值函数形态。
- 已按当前顺序校正 `main.js:225-227`、`domain.js:51` 的注释，不再声称「相似域后构造」。

## `rg` 前后

改前（`src/`）：

```
src/server/http/routes.js:52:    similarityRead,
src/server/main.js:314:  similarityRead: similarityDomain.read,
src/server/waterfall/domain.js:15: ... similarityRead = null ...
src/server/waterfall/domain.js:40:    similarity: similarityRead,
src/server/waterfall/domain.js:44:  return { ..., similarity: similarityRead };
```

改后：

```
$ rg -n "similarityRead" src/
src/server\main.js:243:    similarityRead: () => similarityDomain.read,
src/server\waterfall\domain.js:15:export function createWaterfallDomain({ db, ..., similarityRead = null, markers = [], clock = Date.now }) {
src/server\waterfall\domain.js:21:  const similarityOf = typeof similarityRead === 'function' ? similarityRead : () => similarityRead;

$ rg -n "similarityRead" src/server/http/routes.js
（0 命中，exit=1）
```

三处命中都有真实使用点：`main.js:243` 是唯一生产注入；`domain.js:15` 是接收形参；`domain.js:21` 是归一后供 view 与 `similarity` getter 使用。

## 503 → 200 实测

探针 `artifacts/B05/m5/build/probe-r5d1.mjs`，可重复运行；每次新建临时数据目录与随机端口，跑完杀进程、删目录。

```
$ node artifacts/B05/m5/build/probe-r5d1.mjs --before
mode=before  in-process http on http://127.0.0.1:7655  dataDir=D:\tmp\r275-r5d1-WDuPjb

GET /api/waterfall/similarity/round?artistId=1 -> 503 Service Unavailable
body: {"error":"similarity_unavailable"}

GET /api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0 -> 503 Service Unavailable
body: {"error":"similarity_unavailable"}

PROBE RESULT (before): PASS
```

```
$ node artifacts/B05/m5/build/probe-r5d1.mjs
seeded completed round: {"id":1,"artist_id":1,"status":"completed","completed_seq":1}
mode=after  spawn: node src/server/main.js  port=9244  dataDir=D:\tmp\r275-r5d1-YNRJVm
[server] R275 访问地址: http://127.0.0.1:9244/

GET /api/waterfall/similarity/round?artistId=1 -> 200 OK
body: {"roundId":1,"artistId":1,"status":"completed","completedAt":1795197561720,"completedSeq":1,"reordered":false,"clusters":[]}

GET /api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0 -> 200 OK
body: {"rounds":[{"roundId":1,...,"completedSeq":1,...}],"nextCompletedSeq":1}

PROBE RESULT (after): PASS
```

说明：`--before` 复现的是改前**真实读面状态**——旧 `main.js` 从未把读面传进瀑布流域，`domain.similarity` 恒为 `null`；探针用同一 `createWaterfallRoutes` + 真实 `node:http` 服务复现该状态。改后走真实 `node src/server/main.js` 子进程。`/round` 需要该画师有一轮已完成相似轮才返回 200，探针用仓内迁移建表后插一条完成轮（不改产品代码）。

## gate

```
$ node --test
ℹ tests 1171
ℹ pass 1169
ℹ fail 1
ℹ skipped 1
ℹ duration_ms 24935.0923
✖ 689 组合根与 e2e 夹具都注入 read 面
```

唯一 fail 是 `tests/unit/waterfall/689-similarity-read-face.test.js:38` 的 `assert.match(routes, /similarityRead,/)`——它断言的正是本单要删的死接线（该文件不在本单可写范围）。同文件另一条用例 `689 相似域读面：域只收 read 面并原样交给视图` 通过（`domainOf(env, read).similarity === read`，`domainOf(env, null).similarity === null`，getter 语义不变）。**该测试需由有权改测试的单据同步更新为断言 `routes.js` 无 `similarityRead`、读面经 `domain.similarity`。**

单文件体积（钩子扩展名，`src`/`tests`）：`>20000 B` count = **0**；本单四个源文件 18666 / 6021 / 2512 / 4654 B。

## 五项自证

1. 功能完整：N-02 落地，`rg` 与 503→200 实测如上。
2. 模块化：依赖仍单向 `routes → domain.similarity`；读面只有一个出口；无新增 `extends`、无新增全局可变状态（getter 闭包捕获形参，非模块级可变）。
3. 禁止补丁套补丁：删掉的是死接线本身，未加兼容层／旁路；`domain.similarity` 是唯一权威读面。
4. 禁止给不存在的东西加判定：删除无消费方的 `services.similarityRead`；`similarityOf` 归一有两种真实注入形状（取值函数／读面对象），非「以后可能」回退。
5. 修改空间：`similarityRead` 归一在 domain 一处，view 只认取值函数；后续换注入形状不改 view／routes。
