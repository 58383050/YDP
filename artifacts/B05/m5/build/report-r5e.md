# B05 M5 整改 r5e：`artistOf` 改读 `crawl_work` 既有归属事实

依据：一审 r4 N-03。`src/server/similarity/admission.js:25` 在**候选阶段**调 `artistOf(ref.workId)`，
候选作品尚未进发布集合，旧实现只查已发布集合必得 `null` → 抛 `artist_not_found`。

## 1. 改前 / 改后

改前（`src/server/waterfall/repository.js:134-140`）：

```js
function artistOf(workId) {
  return repositoryListReleasedArtist(workId);
}
function repositoryListReleasedArtist(workId) {
  const row = listReleased().find((entry) => entry.work_id === workId);
  return row?.artist_id ?? null;
}
```

改后（`src/server/waterfall/repository.js:133-138`）：

```js
// 作品归属画师（crawl_work 既有事实唯一读面）：不限发布状态——候选阶段的作品尚未进发布集合，
// 但 crawl_work 行登记时已带 artist_id。同一作品跨轮各行同画师，取最早一行（id 序＝登记序）。
function artistOf(workId) {
  const row = one('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1', workId);
  return row?.artist_id ?? null;
}
```

## 2. 依据的表与列

- 表 `crawl_work`，列 `artist_id`（`NOT NULL`）与 `work_id`（`NOT NULL`），定义见
  `src/server/db/migrations/010_crawl.sql:49-56`；唯一约束 `UNIQUE (round_id, source, work_id)` 说明同一
  `work_id` 可跨轮多行，故 `ORDER BY id LIMIT 1` 取最早登记行（id 序＝登记序，`recordWork` 唯一写者
  `src/server/crawl/repository.js:157`）。
- 既有读法复用：本文件的 `one()` 助手（与 `sourcesOf`／`previewFacts` 同一读路径），不新写 SQL 方言；
  同表既有查询如 `src/server/crawl/repository.js:159`、`src/server/crawl/artist-round-repository.js:52`。
- `listReleased()` 未改一字，语义仍是「已合法发布集合、跨轮去重」，仅 `artistOf` 不再消费它。

## 3. 拆没拆函数

**没拆，删掉了一个。** 原 `repositoryListReleasedArtist` 是只被 `artistOf` 调用的单一实现（`rg` 全仓
仅 `:135` 一处调用），其口径与注释相反，且没有任何调用方需要「已发布归属」口径——发布集合的消费方
（`previewFacts`／`cardsOf`／`postedAtOfWork`／`recoveryOf`）各自直接查 `listReleased()`，不经过它。
因此不存在「两个语义各有调用方」的情形，按调用方拆函数属第 4 项禁止的加判定，故删除该函数、只留
一个口径。

## 4. 调用点语义核对（`rg -n "artistOf" src/`）

| 位置 | 语义 | 与新口径一致 |
|---|---|---|
| `src/server/waterfall/repository.js:135` | 定义：作品→画师归属 | — |
| `src/server/waterfall/repository.js:222` | 导出 `artistOf` | — |
| `src/server/wiring/similarity.js:46` | 注入 `waterfallFoundation.repository.artistOf` | 一致：只是装配 |
| `src/server/similarity/admission.js:6` | `createSimilarityAdmission` 形参 | 一致 |
| `src/server/similarity/admission.js:25` | 候选阶段按 `ref.workId` 解析画师 | **一致（本整改目标）**：ref 可为未发布作品 |

全仓只有 `admission.js:25` 一个业务消费点，且正是候选口径；无「已发布归属」调用方，故单一函数成立。

## 5. 用例与红绿证据

用例文件：`tests/integration/waterfall/683-artist-of-crawl-work.test.js`（seq 前缀 `683`）

1. `683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）`
2. `683 artistOf 已发布行：仍返回原 artist_id，不回退`
3. `683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found`

红（改前，`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js`）：

```
ℹ pass 1
ℹ fail 2
✖ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  null !== 1
✖ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found
  Error: artist_not_found
      at Object.similarity (file:///D:/.../src/server/similarity/admission.js:26:35)
```

绿（改后，同命令）：

```
✔ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null） (132.9755ms)
✔ 683 artistOf 已发布行：仍返回原 artist_id，不回退 (143.6674ms)
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found (147.3214ms)
ℹ tests 3 / pass 3 / fail 0 / skipped 0
```

第 3 条用例用真实 `createWaterfallEnv`（`tests/integration/waterfall/_waterfall-fixture.js`）+ 真实
`admittedPagesOf`／`artistOf` 接 `createSimilarityAdmission`，断言候选页与同画师已准入页的必要对
逐对落账（`ensured.length > 0` 且每对含候选页）——即 N-03 描述的断点已不复现。

## 6. 全量 gate

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  ℹ tests 1080 / pass 1079 / fail 0 / cancelled 0 / skipped 1 / todo 0

src,tests 中 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html 超 20000 B 的件数 = 0
repository.js 现 11870 B（改前 11745 B）

node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
node tools/verify-readers.mjs        → PASS ZERO-READER keys=1097
```

## 7. 五项自证

1. **功能完整**：`artistOf` 真按注释取 `crawl_work` 事实，候选与已发布两态均有用例（3 条，改前 2 红）。
2. **模块化**：仍只在 `waterfall/repository.js` 内经注入的 `db` 读，未新增跨模块深引用；依赖方向不变
   （SIM 经 wiring 注入消费 WF 导出）；单函数单一职责（作品→画师），无新增 `extends`、无新增状态持有者。
3. **禁止补丁套补丁**：删掉与注释矛盾的第二实现 `repositoryListReleasedArtist`，归属事实只剩这一个权威读面，
   未加兼容层、未加 flag 分支。
4. **禁止给不存在的东西加判定**：未加 `{ releasedOnly }` 分支，未保留无调用方的「已发布归属」函数，
   未写回退路径。
5. **必须留下良好的修改空间**：一处 4 行函数替换 6 行双函数；`listReleased()` 及其消费方零改动；
   后续若要「已发布归属」另立函数时无需再动本处。
