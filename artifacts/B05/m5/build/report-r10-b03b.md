# B05 M5 整改 r10-b03b — `artistOf` 抓取域读面收敛（同类违规：直查 `crawl_work`）

日期：2026-11-21　　交付单位：代码＋用例＋本报告
承接：r10-b03（`admittedPagesOf` 已收敛到 `crawlRepo.latestTaskRoundForArtist` + `gates.pendingSet`），
本轮修同一文件里**同一类**残余：`src/server/waterfall/repository.js` 的 `artistOf` 仍直查抓取域表。

改动文件（仅 4 个）：

- `src/server/crawl/artist-round-repository.js`（3318 B）
- `src/server/waterfall/repository.js`（13151 B）
- `tests/integration/waterfall/683-artist-of-crawl-work.test.js`（3723 B，+1 用例）
- `artifacts/B05/m5/build/report-r10-b03b.md`（本文件）

未触碰：`src/server/main.js`、`src/server/similarity/*`、`src/server/wiring/similarity.js`、
`src/server/waterfall/order.js`、`src/server/waterfall/view.js`（并行单在改）。

## 1. 现状（改前）

`src/server/waterfall/repository.js:145-148`（改前行号）：

```js
function artistOf(workId) {
  const row = one('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1', workId);
  return row?.artist_id ?? null;
}
```

两条违规同时成立：

1. 瀑布流层直接对抓取域表 `crawl_work` 写 SQL、读其字段 `artist_id`（最高要求 2「依赖接口不依赖实现」）。
2. 「同一作品跨轮取最早一行（id 序＝登记序）」这条归属口径在瀑布流层与抓取域各有一份实现
   （最高要求 3「同一业务规则只有一个权威实现」）。二审全量 r3 判 `admittedPagesOf` 用的就是这条判据，
   此处留着会在下一轮以同一条判据再判。

基线（改前，未改动任何文件时实跑）：

```
✔ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null） (122.0991ms)
✔ 683 artistOf 已发布行：仍返回原 artist_id，不回退 (156.4264ms)
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found (161.5537ms)
ℹ tests 3 / pass 3 / fail 0
```

基线只覆盖「候选可识别」「已发布不回退」「准入不抛 artist_not_found」三条中的两条半；
**跨轮多行同画师**没有被任何用例锁住（改前改后都绿，等于该语义无证据）。本轮补上。

## 2. 新增导出签名（抓取域导出面）

`src/server/crawl/artist-round-repository.js:6-11`：

```js
// 作品所属画师：crawl_work 行的登记归属，不限发布状态（候选阶段作品尚未进发布集合）。
// 同一作品跨轮各行同画师，取最早一行（id 序＝登记序）。
artistOfWork(workId) {
  const row = one('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1', workId);
  return row?.artist_id ?? null;
},
```

- 签名：`artistOfWork(workId: number) -> number | null`，与同文件既有 `one` 型只读查询同型
  （`latestTaskRoundForArtist` / `countUnsettledTasksForArtist` 等同一 `one` 注入）。
- 语义与改前 `artistOf` 逐字一致：不限 `release_state`；同 work 跨轮多行取 `id` 最小行；无行返回 `null`。
- 组合面不变：仍经 `src/server/crawl/repository.js:315` `...createArtistRoundRepository({ one, all })`
  合并进 `createCrawlRepository` 的返回对象，消费方拿到的是 `crawlRepo.artistOfWork`。
- 无别名、无第二入口：`rg -n "artistOfWork" src/ tests/` 命中 3 处——
  定义 `src/server/crawl/artist-round-repository.js:8`、调用 `src/server/waterfall/repository.js:147`、
  注释 `src/server/waterfall/repository.js:145`。唯一调用方就是 `artistOf`。

## 3. 改法（瀑布流层）

`src/server/waterfall/repository.js:143-148`：

```js
// 作品归属画师（crawl_work 既有事实唯一读面）：不限发布状态——候选阶段的作品尚未进发布集合，
// 但 crawl_work 行登记时已带 artist_id。本层不写抓取域表查询、不复刻「取最早一行」的排序，
// 归属与登记序口径只由抓取域导出面 crawlRepo.artistOfWork 承担。
function artistOf(workId) {
  return crawlRepo.artistOfWork(workId);
}
```

- 直接转调，**没有** `if (crawlRepo.artistOfWork) ... else <旧 SQL>` 之类的备用分支（要求 2）。
- 瀑布流层不再出现 `ORDER BY id LIMIT 1` 之类的「取最早一行」排序（要求 2 末句）。
- 本文件既有 `crawlRepo` 注入未新增参数；`createWaterfallRepository({ db, gates, roundIds, libraryRepo, priority, crawlRepo })`
  签名不变，组合根无需改。

## 4. 绿态（全量 `node --test`，末四行）

```
ℹ tests 1178
ℹ suites 0
ℹ pass 1177
ℹ fail 0
```

（第 5 行 `ℹ skipped 1`，仓内既有 skip，非本轮引入。）

## 5. 目标用例绿（`tests/integration/waterfall/683-artist-of-crawl-work.test.js`，实际输出）

```
✔ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null） (133.012ms)
✔ 683 artistOf 已发布行：仍返回原 artist_id，不回退 (166.0788ms)
✔ 683 artistOf 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变 (144.7433ms)
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found (179.065ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

新增用例 `tests/integration/waterfall/683-artist-of-crawl-work.test.js:38-53`：第 1 轮 `candidate` 登记、
第 2 轮 `released` 登记（同一 `workId`、同一 `artistId`），断言 `repository.artistOf(workId) === artistId`。
这条锁的是「跨轮多行 → 仍解析出该画师」，同时把「取最早一行」的排序留在抓取域内被真实覆盖。

三条语义的证据对位：

| 语义 | 用例 | 行 |
|---|---|---|
| 候选阶段作品可识别 | `683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）` | `683-artist-of-crawl-work.test.js:8` |
| 跨轮多行同画师 | `683 artistOf 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变` | `683-artist-of-crawl-work.test.js:38` |
| 未发布不报错（准入链路真实调用） | `683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found` | `683-artist-of-crawl-work.test.js:56` |

## 6. 变异红（`artistOf` 改返回 `null`）

变异体：`src/server/waterfall/repository.js` `function artistOf(workId) { return null; }`（其余不动）。

```
✖ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null） (139.2307ms)
✖ 683 artistOf 已发布行：仍返回原 artist_id，不回退 (171.3415ms)
✖ 683 artistOf 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变 (137.1863ms)
✖ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found (157.6103ms)
ℹ tests 4
ℹ pass 0
ℹ fail 4
```

红行（首条）：

```
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
null !== 1
    at TestContext.<anonymous> (tests/integration/waterfall/683-artist-of-crawl-work.test.js:53:10)
```

（`:53` 是新增跨轮用例的断言行；准入用例另抛 `Error: artist_not_found` at `similarity/admission.js:27`。）
变异已回滚，回滚后重跑为 §5 的 4/4 绿。

## 7. `rg -n "crawl_work" src/server/waterfall/` 结果

```
src/server/waterfall/repository.js:143:  // 作品归属画师（crawl_work 既有事实唯一读面）：不限发布状态——候选阶段的作品尚未进发布集合，
src/server/waterfall/repository.js:144:  // 但 crawl_work 行登记时已带 artist_id。本层不写抓取域表查询、不复刻「取最早一行」的排序，
src/server/waterfall/repository.js:182:  // true 的充要条件三条同时成立：①E 中至少一轮该作品确有被尝试（crawl_work 行）且无成功回执；
```

逐条解释：

- `:143`、`:144`——`artistOf` 上方注释，说明该事实的唯一读面是抓取域导出函数；无 SQL。
- `:182`——`recoveryOf` 的规则注释，解释「①E 中至少一轮该作品确有被尝试」中的「尝试」指 `crawl_work` 行；
  对应实现走 `crawlRepo.workAttemptedInRound` / `crawlRepo.workReleasedInRound`，同样无 SQL。

结论：`src/server/waterfall/` 内 `crawl_work` 查询 0 条，只剩注释 3 行。

## 8. gate

```
CODE_COUNT=0        # src/tests 内 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/... 超 20000 B 的计数
PASS V1–V7          # node tools/verify-batch-plan.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1095   # node tools/verify-readers.mjs，新增导出有真实读者
SNAPSHOT modules=227 seq=28/30 missing=2 state=0   # export-contract.mjs；missing=124,125（本批「不涉及」）
```

单文件体积：`src/server/waterfall/repository.js` 13151 B、`src/server/crawl/artist-round-repository.js` 3318 B、
用例 3723 B，均远低于 20000 B。全仓 `CODE_COUNT=0` 本轮成立（`WaterfallPage.vue` 20436 B 属并行单在改，
不在本轮 4 个文件内，也不是本轮引入）。

## 9. 五项自证

1. **功能完整**：seq 683 的三条语义（候选可识别／跨轮同画师／未发布不报错）各有具名用例与实跑输出（§5 表）；
   全量 `node --test` 1178/1177/0 fail（§4）；本批未交付项不在本轮范围内，归属不变。
2. **模块化**：
   - 依赖接口不依赖实现：瀑布流层只调 `crawlRepo.artistOfWork(workId)` 这一个导出签名，不再深引用抓取域表与字段；
     `rg` 证明该目录下 `crawl_work` 查询 0 条（§7）。依赖方向仍为 waterfall → crawl（单向），无反向 import。
   - 单一职责：`artist-round-repository.js` 的输出集合是「画师维度的只读查询」；新增 `artistOfWork` 与同文件
     `latestTaskRoundForArtist`、`workAttemptedInRound` 等共灭——移走「画师维度只读查询」这个职责，全部输出一起失效，
     不需要「还…还…顺手…」才说得完。`waterfall/repository.js` 侧 `artistOf` 只承担「把抓取域归属事实转给准入链路」，
     移走「瀑布流只读读面」即随整个返回对象共灭。
   - 组合优先于继承：未新增 `extends`；新逻辑是 `one` 注入后的纯查询函数，装配仍在 `createCrawlRepository` 组合处。
   - 状态纪律：`artistOfWork` 无模块级可变状态，闭包只捕获注入的 `one`；
     `export-contract.mjs` 快照 `state=0`（`stateHolders` 为空），与代码一致。
   - 单文件上限：三文件 13151 / 3318 / 3723 B，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：`crawl_work` 归属口径（含「取最早一行」）现在只有一处权威实现
   （`src/server/crawl/artist-round-repository.js:8-11`）；瀑布流层旧 SQL 是删除而非旁路保留，
   无覆写、无兼容层、无后置迁移。
4. **禁止给不存在的东西加判定**：`artistOfWork` 只有真实调用方 `artistOf`（`rg` 3 处命中，1 定义 1 调用 1 注释），
   无别名、无公开面复制；未对上游已保证的不变量重复校验（无 `if (!workId)` 之类前置判断，行为与改前逐字一致）；
   未写不可达分支与「以后可能」的回退。
5. **必须留下良好的修改空间**：同一事实（作品→画师）只有一处表示；将来归属口径变化只改
   `artist-round-repository.js` 一个函数，瀑布流层与准入链路零改动；本次改动只碰 1 个导出 + 1 个转调 + 1 条用例，
   未牵动组合根、路由或视图。

## 10. 观察（非阻断，供二审登记）

- 既有 `tests/integration/waterfall/683-admitted-pages-identity.test.js` 与 `tests/unit/similarity/*` 里的
  `artistOf: () => 7` 是桩，不覆盖本轮语义；真实覆盖在 §5 的 4 条集成用例。
- 改前基线里「跨轮多行同画师」无语例，属改前证据缺口；本轮补齐后该缺口关闭。
