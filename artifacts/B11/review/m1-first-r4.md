FIRST_REVIEW_R4: FAIL/1

# B11 M1 一审 r4（增量：F-02 重设计、W-01 补覆盖、F-04 账目）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的三条（Z1 F-02、Z2 W-01、Z3 F-04）＋ Z4 纪律；不重判其他部分。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=97e286d064969b12fdf1abd9f6fe78d4778c32c10b7dec0cc7743d931c3e10aa`（exit 0）。
- 基线：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs` → `# tests 11`、`# pass 11`、`# fail 0`。
- 全量：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2236`、`# pass 2235`、`# fail 0`、`# skipped 1`。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 F-02 | **FAIL** | 硬编码 `/overview`／`/stats` 变异已变红；但 **DB 查询型** `/overview` 因测试库未迁移返回 500，仍 `# fail 0`；补 `migrate(db)` 后才变红 |
| Z2 W-01 | PASS | `copyright_type` 注入 → `# fail 1`；五项权利面均有对应组 |
| Z3 F-04 | PASS（2 WARNING） | 十条 `loc/ev` 全部存在且逐文件 1/1/0；seq8 `待依赖 @B12` 成立；7／16／28 措辞已对齐；`verify-batch-table B11` PASS |
| Z4 纪律 | PASS | `src` 与 B10 M3 候选 474/474 SHA-256 一致；`CODE_COUNT=0`；`missing=0` |

## Z1 F-02：真实路由表＋真实响应形状

### 已生效的部分

新守卫确实改为装配真实 `createRoutes()`、经 `createHandler()` 起真实 HTTP 服务、读取 GET JSON 响应并递归检查字段形状（`tests/integration/b11/16-no-library-scale.test.mjs:36-47`）。两条按题目要求的硬编码变异均变红：

```text
D:/tmp/b11-r4-f02-overview/src/server/http/routes.js:128
path: '/api/library/overview'，handler 返回 { works:120, bySource:[{source:'Y',count:80}], byArtist:[{artist:55,total:30}] }
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
# 失败字段：$.bySource[0].count、$.bySource[1].count、$.byArtist[0].artist、$.byArtist[0].total

D:/tmp/b11-r4-f02-stats/src/server/http/routes.js:128
path: '/api/library/stats'，同一响应形状
# tests 1 / # pass 0 / # fail 1
```

### 阻断缺口：测试库未迁移，真实 DB 统计端点仍全绿

`tests/integration/b11/16-no-library-scale.test.mjs:34` 直接 `new DatabaseSync(':memory:')`，未调用 `migrate(db)`；`:36` 把该空库交给 `jsonRouteBodies`。任何按真实 schema 聚合的统计端点都会在测试中抛错并返回 500，`scaleFields` 只看 JSON 数值字段，因此看不到规模统计：

```text
D:/tmp/b11-r4-f02-db/src/server/http/routes.js:128-131
path: '/api/library/overview'
handler: () => ({
  total: db.prepare('SELECT COUNT(*) AS n FROM work').get().n,
  bySource: db.prepare('SELECT source, COUNT(*) AS count FROM work_source GROUP BY source').all(),
})

cd D:/tmp/b11-r4-f02-db
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 1 / # fail 0

# 同一副本打印真实 seen：
[{"path":"/api/library/overview","status":500,"body":{"error":"no such table: work"}}]
```

这正是二审 F-02 点名的「以 SQLite 聚合的独立规模统计入口」；整改报告 `artifacts/B11/m1-red-fix-r3.md` 的变异用的是硬编码 `{bySource:[…],byArtist:[…]}`，所以没有暴露该缺口。

反证：在同一副本的测试里补 `migrate(db)`（仅两行）后，同一 DB 查询型端点立即变红：

```text
cd D:/tmp/b11-r4-f02-db   # 已在测试中补 migrate(db)
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 0 / # fail 1
# 失败字段：/api/library/overview $.total
```

### 次级缺口：整路径豁免 `/api/artist-panel`

`tests/integration/b11/16-no-library-scale.test.mjs:17-20` 的 `CRAWL_METRICS` 含 `/api/artist-panel`，`:41-42` 对该路径整条跳过形状检查。但该端点不是抓取进度／诊断端点，且正是「按画师作品数量」最自然的落点。副本在 `src/server/artist-panel/query.js:82-85` 加入 `counts.works: 120`、`counts.bySource: [{source:'Y',count:80}]` 后仍全绿：

```text
cd D:/tmp/b11-r4-panel
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1 / # pass 1 / # fail 0
```

整改报告称「`CRAWL_METRICS` 只豁免既有抓取进度/诊断端点」，与代码不符。**F-02 未闭合。**

## Z2 W-01：seq81 五项权利面

`tests/integration/b11/81-no-rights-fields.test.mjs:14-19` 已把四组正则扩为：

- `licenseType`：`creative commons|cc-by|licen[cs]e|copyright|版权|许可类型`
- `redistributionOrCommercial`：`redistribut|commercial|再分发|商用`
- `attributionRequired`：`credit_required|…|署名`
- `provenance`：`provenance|来源证明`

第五项「不重新加入 G-CAND-59 旁侧元数据」仍由 `SIDECAR_EXT`、`writeFileSync` 调用与 `.json/.txt` 拼装检查承载。独立副本注入：

```text
D:/tmp/b11-r4-w01/src/server/db/migrations/034_copyright.sql:1
ALTER TABLE work ADD COLUMN copyright_type TEXT;

cd D:/tmp/b11-r4-w01
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/81-no-rights-fields.test.mjs
# tests 1 / # pass 0 / # fail 1
# 失败点：rejectRightsText 命中 work.copyright_type
```

**W-01 闭合。**

## Z3 F-04：账目

### `loc`／`ev` 存在且能跑

`fill.json` 十条 `loc`／`ev` 均指向现行十份用例文件，逐条 `Test-Path=True`；逐文件定向跑均为 `# tests 1 / # pass 1 / # fail 0`：

```text
7  tests/unit/b11/7-no-source-write.test.mjs
8  tests/unit/b11/8-no-popular-pool.test.mjs
16 tests/integration/b11/16-no-library-scale.test.mjs
28 tests/unit/b11/28-no-auto-hibernate.test.mjs
33 tests/unit/b11/33-no-version-check.test.mjs
40 tests/unit/b11/40-no-sleep-prevention.test.mjs
44 tests/unit/b11/44-localhost-only.test.mjs
78 tests/unit/b11/78-no-tray-autostart.test.mjs
81 tests/integration/b11/81-no-rights-fields.test.mjs
82 tests/integration/b11/82-migration-rollback.test.mjs
```

旧的 `7-exclusion-surfaces.test.mjs`、`16-schema-and-upgrade.test.mjs` 已不再出现在 `fill.json`／`rule-table.md`。`rule-table.md` 已再生，`node tools/verify-batch-table.mjs B11` → `PASS BATCH-TABLE B11`（已实现 9 / 待依赖 1 / 待填 6）。

### `plan` 与原件

- **seq7**：与原件第 74–76 行一致；「不提供收藏/点赞/投票写入」＋「不改变本地单张下载、画师与作品管理、原图路径保护、已锁定外链」。
- **seq16**：核心一致；「不新增已入库总数、按图源、按画师作品的独立汇总入口」＋「保留抓取进度/状态/必要运行计数/错误诊断」。
- **seq28**：与原件第 216 行逐字同义；「不新增任务完成自动休眠；S12 与 Q316-A 不变」。
- **seq78**：已去掉上轮「无后台恢复守护进程」的反向表述；「『无托盘』不推导后端须随标签关闭或取消后台任务」与原件一致。
- **seq81**：核心一致；「不新增许可类型/再分发/商用/署名/来源证明字段、视图或索引」＋「保留既有资料」＋「不重新加入 G-CAND-59 旁侧元数据」。
- **seq82**：与原件第 540 行一致；「不新增版本检查/自动检测/官方提醒/自动升级」＋「GM-176 迁移前快照与整体回滚保持」。

**W-02（非阻断）**：seq16 `plan` 增写「与视图」，原件第 144 行只写「独立汇总入口」；属扩写，不缩窄义务。
**W-03（非阻断）**：seq78 `plan` 未显式保留「Q280 意外中断恢复与后台常驻规则仍有效」；seq81 `plan` 的免责声明由「再分发、转载或商业使用」缩为「再分发」，并省略「著作权和源站规定仍需遵守」。产品义务段未变，建议随下次回填收敛。

### seq8 待依赖

`fill.json:16` `status=待依赖`、`:17-19` `depends=["@B12"]`；`ledger/BATCH_PLAN.csv:831`＝`830,PF-002,…,B12`；`artifacts/B05/fill.json` 行 `464` 记「主页接入归 @B12-01（830 PF-002）」。**成立。**

## Z4 纪律

- `src` 与已收口 B10 M3 候选逐文件 SHA-256 对比 474→474，`srcTreeEqual=True`；`src` 最新 mtime `2026-11-28T20:05:16`，早于本轮。
- `node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82` → `SNAPSHOT modules=434 seq=221/10 missing=0 state=19`。
- 单文件体积：三个改动文件 `b11-surface-scan.mjs` 6129 B、`16-no-library-scale.test.mjs` 4466 B、`81-no-rights-fields.test.mjs` 3691 B；按 hook 后缀过滤 `CODE_COUNT=0`。
- 无新增产品公开面：`createRoutes`／`createHandler`／`listenFree` 均为既有导出；`tests/helper/b11-surface-scan.mjs` 只在 `tests/` 内消费。

## 阻断项

### F-02 · seq16 守卫在未迁移测试库上漏掉真实 DB 统计端点（类别：义务证据失真／只测到硬编码形状）

- 位置：`tests/integration/b11/16-no-library-scale.test.mjs:34`（空库）、`:36`（交给 `jsonRouteBodies`）、`:41-42`（`CRAWL_METRICS` 整路径豁免）。
- 事实：DB 查询型 `/api/library/overview` 在空库中返回 500 `{"error":"no such table: work"}`，`scaleFields` 看不到数值字段，测试仍 `# pass 1 / # fail 0`；补 `migrate(db)` 后同一端点 `# fail 1`（`$.total`）。`/api/artist-panel` 整路径豁免后，`counts.works`／`counts.bySource` 注入仍全绿。
- 复现：`Set-Location D:/tmp/b11-r4-f02-db; node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs`（未迁移 → pass 1；迁移 → fail 1）。
- 整改方向：在 `jsonRouteBodies` 前 `migrate(db)`（或注入已迁移/已种子的库），使真实 DB 统计端点返回 200 并进入形状检查；把 `CRAWL_METRICS` 的整路径豁免收窄为「仅既有字段」（如 `/api/artist-panel` 只放行 `counts.total`），不要按路径整条跳过。

## WARNING

- **W-01**：无（上轮 W-01 已闭合）。
- **W-02**：seq16 `plan` 的「与视图」为原件未写的扩写。
- **W-03**：seq78／seq81 `plan` 省略部分范围说明（Q280 常驻、转载/商业使用免责声明）。

## 结论

W-01 与 F-04 闭合；F-02 的硬编码路径变异已变红，但未迁移测试库使真实 SQLite 聚合端点仍全绿，且 `/api/artist-panel` 整路径豁免可藏新聚合字段。本轮增量不通过，需按 F-02 整改后另起 r5。

B11_M1_FIRST_R4: PASS 2 / FAIL 1
