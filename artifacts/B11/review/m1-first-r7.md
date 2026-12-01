FIRST_REVIEW_R7: PASS

# B11 M1 一审 r7（增量：判据恒假修净后的 F-02）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的 F-02 单条；不重判 W-01、F-04 与其余 seq。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`（exit 0，与整改报告收工指纹一致）。
- 基线：seq16 `# tests 2 / # pass 2 / # fail 0`；B11 10 个用例文件 `# tests 11 / # pass 11 / # fail 0`；含 helper `12/12`。
- 全量：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2237 / # pass 2236 / # fail 0 / # skipped 1`。
- 归属快照：`SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 判据不再恒假 | PASS | 自检断言 3 个坏键为真、4 个保留/非数值为假；把 `SCALE_FIELD` 改成恒 `false`／恒 `true` 均使自检变红 |
| Z2 A/B/C 注入 | PASS | 三处独立复跑均 `# tests 2 / # pass 1 / # fail 1` |
| Z3 结构/纪律 | PASS | `paths=0`；白名单 52 条均有理由；`missing=0`；B11 11/11、全量 2237/2236/0/1；13471 B；`src` 474/474 `diff=0` |

## Z1 判据不再恒假

用例内新增独立自检 `B11-seq16 判据自检：坏键命中且保留字段不命中`（`:102-110`），直接调用主用例同一判据 `SCALE_FIELD`（`:97-100`）：

- 坏键 → `true`：`$.libraryTotal`、`$.byArtist`、`$.totalWorks`（`:103-105`）。
- 保留字段／非数值 → `false`：`$.total`（白名单）、`$.page`、`$.pageSize`（白名单）、`/api/health $.health`（字符串）（`:106-109`）。

### 自检非恒真的反证（隔离副本 `D:/tmp/b11-r7-d`）

把 `SCALE_FIELD` 改成恒 `false`：

```text
cd D:/tmp/b11-r7-d
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 1 / # fail 1
actual: false   expected: true
stack: 16-no-library-scale.test.mjs:101
```

把 `SCALE_FIELD` 改成恒 `true`：

```text
cd D:/tmp/b11-r7-d
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 1 / # fail 1
actual: true    expected: false
stack: 16-no-library-scale.test.mjs:103
```

（副本把 4 行 `SCALE_FIELD` 压成 1 行，行号前移 3；对应原文件 `:104`／`:106`。）

两个方向都变红，说明自检既不是「恒真写法」，也不是只测单边。**Z1 PASS。**

## Z2 A/B/C 注入

三个副本分别只注入一处；`src/`、`tests/`、`package.json` 复制，`node_modules` 用 junction 指回工作区，工作区无残留。

### A · `/api/dashboard/results` 新增 `libraryTotal: 120`

`D:/tmp/b11-r7-a/src/server/crawl/results.js`（`total` 之后）：

```text
cd D:/tmp/b11-r7-a
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 1 / # fail 1
actual: ['/api/dashboard/results $.libraryTotal [scale-name]']
stack: 16-no-library-scale.test.mjs:137
```

### B · `/api/library/status` 新增 `byArtist: 120`

`D:/tmp/b11-r7-b/src/server/library/routes.js:52`：

```text
cd D:/tmp/b11-r7-b
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 1 / # fail 1
actual: ['byArtist']
stack: 16-no-library-scale.test.mjs:130
```

### C · `pathConfig.status()` 新增 `libraryTotal: 120`

`D:/tmp/b11-r7-c/src/server/library/path-config.js`（`pathAvailable` 之后）：

```text
cd D:/tmp/b11-r7-c
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 2 / # pass 1 / # fail 1
actual: [... 'pathAvailable', 'libraryTotal']
stack: 16-no-library-scale.test.mjs:154
```

三处均为主用例（第 2 个 test）变红，自检（第 1 个 test）保持绿。**Z2 PASS。**

## Z3 结构与纪律

- 路径级豁免：`rg -n "CRAWL_METRICS" tests` → 无命中（`exit=1`）；全文件唯一 `continue` 在 `:90` 的 `retainedFor()` 通配展开循环里，不是按路径放行。
- 白名单：`keys=52 unique=52 noReason=0`；每条 key 形如 `<path> $.<field>`，value 为非空保留理由；无 `/api/library/*` 条目。
- 判断只在一处表达：主用例的 pass/fail 只由 `:135-137` 的 `numericFields(...).filter(({field}) => !retainedFor(...))` 决定；`SCALE_FIELD` 只在该 map 的消息里追加 `[scale-name]` 诊断后缀，不改变通过与否，且由 `:102-110` 自检单独覆盖。
- `missing=0`：`node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82` → `SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。
- B11：10 个用例文件 `# tests 11 / # pass 11 / # fail 0`；含 helper 为 `12/12`（helper 自带 1 个 test）。
- 全量：`# tests 2237 / # pass 2236 / # fail 0 / # skipped 1`。
- 体积：`tests/integration/b11/16-no-library-scale.test.mjs` 13471 B；`tests/` 下无 >20000 B 文件。
- `src` 与 B10 候选逐文件 SHA-256：`cand=474 cur=474 diff=0`。
- 账目未动：`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md` mtime 仍为 2026-11-29 02:03。

## 观察项

- `SCALE_FIELD` 内的 `!retainedFor(...)` 在主断言路径上冗余（外层已 filter），但自检需要它来证明「保留字段 → false」；两处调用的是同一函数、同一张白名单，不构成第二套判据（非阻断）。
- 整改报告表中自检行号写 `:103-108`，实际为 `:104-109`；仅行号标注偏差，不影响结论（非阻断）。

## 结论

`scaleFields` 恒假分支已删除；新判据 `SCALE_FIELD(routePath, field, value)` 与调用面一致，自检在恒 `false`／恒 `true` 两个方向都能变红；A/B/C 三处注入独立复现为红；`paths=0`、白名单 52 条均有理由、判断只在 `unlisted` 一处决定，`missing=0`，B11 与全量均未因本轮变红。F-02 闭合。

B11_M1_FIRST_R7: PASS 3 / FAIL 0
