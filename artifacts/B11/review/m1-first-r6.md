FIRST_REVIEW_R6: FAIL/1

# B11 M1 一审 r6（增量：熔断重设计后的 F-02）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的 F-02 单条；不重判 W-01、F-04 与其余 seq。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=4271c85c4db9ac57028f1c5cc326d4530a41eefbefc41863cd9a91c540c29d36`（exit 0，与整改报告收工指纹一致）。
- 基线：B11 `# tests 11 / # pass 11 / # fail 0`。
- 全量：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2236 / # pass 2235 / # fail 0 / # skipped 1`。
- 归属快照：`SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 结构（路径级豁免／白名单理由／单一表达） | **FAIL** | 路径级豁免已归零、52 条白名单均有理由；但 `scaleFields`／`scaleHits` 是不可达分支（恒真断言），同一守卫仍有两处表达 |
| Z2 覆盖（真实出面＋注入） | PASS | `libraryTotal:120` → `# fail 1`；`byArtist:120` → `# fail 1` |
| Z3 纪律 | PASS | `src` 与 B10 候选 474/474 `diff=0`；`missing=0`；B11 11/11；全量 2236/2235/0/1；最大测试文件 13152 B |

## Z1 结构

### 路径级豁免：已归零

- `rg -n "CRAWL_METRICS" tests` → 无命中（`exit=1`），旧的全路径放行集合已删除。
- 全文件唯一的 `continue` 在 `:103` 的 `retainedFor()` 通配展开循环里，不是按路径放行。
- `tests/helper/b11-surface-scan.mjs:141-150` 只跳过非 GET、`raw:true`、非 JSON 响应。现有 6 条 GET `raw:true` 路由均为二进制/流：`/api/artist-panel/stream`、`/api/cover/:workId`、`/api/backup/file/:name`、`/api/restore/pending/:id/content`、`/api/misc-search/batches/:id/images/:imageId/thumb`、`/api/preview/hd/:workId`，不承载 JSON 统计面。
- 实测 probe（`D:/tmp/b11-r6-a1/probe.mjs`）：`routes=89 seen=35`；`/api/dashboard/results` 返回 200 并进入字段检查。

### 白名单：52 条，逐条有理由

```text
keys=52 unique=52 malformed=0
entries=52 noReason=0
```

- 每条 key 形如 `<path> $.<field>`，value 为非空保留理由。
- 抽查：`/api/dashboard/results $.total`＝「当前批次画师参与记录数，属于抓取成果分页」；`/api/artist-panel $.counts.total`＝「侧栏已载入画师行数，属于当前列表长度」；白名单内无任何 `/api/library/*` 条目。

### 单一表达：不成立

白名单判定确实只在 `:131-133` 一处；但同一文件仍保留第二套「规模命名」判定（`:16-18`、`:87-95`、`:134-136`），且该判定不可达，形成恒真断言。详见阻断项。

## Z2 覆盖

隔离副本只复制 `src/`、`tests/`、`package.json`，`node_modules` 用 junction 指回工作区；工作区无注入残留。

### 注入 A：`/api/dashboard/results` 新增 `libraryTotal: 120`（数值）

副本 `D:/tmp/b11-r6-a1/src/server/crawl/results.js` 在 `return {` 的 `total` 之后加入 `libraryTotal: 120,`：

```text
cd D:/tmp/b11-r6-a1
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
error: 每个数值字段必须逐项登记在 (path, field) 白名单，禁止路径级放行
+ ['/api/dashboard/results $.libraryTotal']
```

### 注入 B：`/api/library/status` 新增 `byArtist: 120`（路由面）

副本 `D:/tmp/b11-r6-a2/src/server/library/routes.js:52` 改为 `handler: () => ({ status: pathConfig.status(), byArtist: 120 })`：

```text
cd D:/tmp/b11-r6-a2
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
error: /api/library/status 只允许现存状态字段
+ ['byArtist']
```

### 注入 C：`pathConfig.status()` 内新增 `libraryTotal: 120`（真实状态面）

副本 `D:/tmp/b11-r6-a3/src/server/library/path-config.js:104` 之后加入 `libraryTotal: 120,`：

```text
cd D:/tmp/b11-r6-a3
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
actual: [... 'pathAvailable', 'libraryTotal']
stack: 16-no-library-scale.test.mjs:153
```

### 真实出面说明

`/api/library/status` 在扫描器里由 `library` UNUSED 代理驱动，`pathConfig.status()` 返回 `undefined` 被 JSON 丢弃，故 probe 显示 `200 {}`；该端点的真实形状由 `:152-157` 对 `createPathConfig().status()` 的精确键集断言兜住（注入 C 已实测变红）。`/api/dashboard/results` 的真实响应为 `page,pageSize,pageCount,sourceOptions,overview`，注入 A 已实测变红。**Z2 PASS。**

## Z3 纪律

- `src` 与已收口 B10 M3 候选（`D:/tmp/b10-m3-second-9a196e48/candidate/src`）逐文件 SHA-256 对比：`cand=474 cur=474 diff=0`；本轮 `src` 无新改动。
- `node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out D:/tmp/b11-r6-contract.json` → `SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。
- B11 基线：`# tests 11 / # pass 11 / # fail 0`。
- 全量：`# tests 2236 / # pass 2235 / # fail 0 / # skipped 1`。
- 体积：`tests/integration/b11/16-no-library-scale.test.mjs` 13152 B、`tests/helper/b11-surface-scan.mjs` 6129 B；`tests/` 下无 >20000 B 文件。
- 无仅供测试的公开面：用例只 import 生产导出 `createRoutes`／`createHandler`／`migrate`／`checkedStat`／`retainedCount`／`createPathConfig`／`KPI_LABELS`，均有生产调用方（如 `src/server/crawl/counters.js:61,64`、`src/web/dashboard/BatchKpiCards.vue:32`）；扫描器在 `tests/helper/`，未进 `src/`。
- 账目未动：`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md` mtime 仍为 2026-11-29 02:03，早于本轮整改（11:15）。

## 阻断项

### F-02 残余 · seq16 规模命名检查不可达（类别：不可达校验分支／恒真断言）

- 位置：`tests/integration/b11/16-no-library-scale.test.mjs:18`（`SCALE_FIELD` 定义）、`:87-95`（`scaleFields`）、`:134-136`（`scaleHits` 断言）。
- 事实：`:91` 以 `SCALE_FIELD({ key, value: item })` 传入包装对象，而 `:18` 判断的是 `typeof value === 'number'`，`value` 恒为对象 → `SCALE_FIELD` 恒 `false` → `scaleFields()` 恒返回 `[]` → `:136` 的 `assert.deepEqual(scaleHits, [])` 永远成立。
- 复现（静态）：

```text
node -e "const SCALE_KEY=/(library|gallery|图库|作品|画师|图源|artist|source|works?|count|total|规模|数量|总量|总数)/i;
const SCALE_GROUP=/^(by|per)[_-]?(source|artist|work|图源|画师|作品)/i;
const SCALE_FIELD=(value)=>typeof value==='number'&&(SCALE_KEY.test(value.key)||SCALE_GROUP.test(value.key));
console.log(SCALE_FIELD({key:'libraryTotal',value:120}), SCALE_FIELD({key:'byArtist',value:120}));"
false false
```

- 复现（运行时）：同一副本 `D:/tmp/b11-r6-a1` 把 `libraryTotal` 改成字符串 `'120'`（`results.js`），测试仍绿：

```text
cd D:/tmp/b11-r6-a1
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 1 / # fail 0
```

  数值形态由 `numericFields` 白名单兜住（注入 A 已红），但字符串形态只能指望 `scaleFields`，而它从不产出任何字段。整改报告「命名 … 的字段同时进入规模命名检查」的表述因此不成立。
- 为何不能简单「修好」`SCALE_FIELD`：若让它真正按 `(key, value)` 判断，`/api/dashboard/results $.total`、`$.pageSize`、`/api/artist-panel $.counts.total` 等已登记字段会命中 `SCALE_KEY` 而误报，与 52 条白名单直接冲突。
- 整改方向：删除 `SCALE_KEY`／`SCALE_GROUP`／`SCALE_FIELD`／`scaleFields`／`scaleHits` 及 `:136` 断言，让 `numericFields` ＋ `retainedFor` 成为唯一权威（同时满足「判断只在一处表达」）。若确需覆盖非数值的规模命名字段，必须把命名判断并入 `retainedFor` 的同一处判定，不得保留第二套独立分支。

## 结论

路径级豁免已归零，52 条白名单逐条有理由；数值注入（`/api/dashboard/results $.libraryTotal`）、路由面注入（`byArtist`）、真实状态面注入（`status().libraryTotal`）均变红，F-02 的「漏掉真实端点」根因已闭合。但整改同时留下一个不可达的规模命名检查与恒真断言，违反最高要求 4（不写不可达分支）与 5（同一事实不得在多处重复表示），故本轮不能 PASS。删除该死分支即可闭合。

B11_M1_FIRST_R6: PASS 2 / FAIL 1
