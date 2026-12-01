FIRST_REVIEW_R2: PASS

# B11 M1 一审 r2（增量：F-01…F-04 闭合）

- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1225 BYTES=87283 SHA=86cf45a9e7f68a19832a0223a7e8ab2478cf65bc1f273da21ee993ce8be07e51`，与整改报告收工指纹一致。
- 范围：按 `REVIEW.md` §4.2 只判 F-01…F-04；Y1/Y3/Y4/Y5 不重判。
- 定向绿态：两份文件合并跑 `# tests 11 / # pass 11 / # fail 0`。
- 结论：4/4 闭合；Z1—Z4 通过。

## Z1 四条闭合

### F-01 · seq81 权利表/视图/索引/前端控件 — PASS

- 新断言：`tests/integration/b11/16-schema-and-upgrade.test.mjs:90-98` 对 `sqlite_master` 全部对象名、SQL 定义及表/视图逐列扫 `RIGHTS_NAME`；`:114-121` 对 seq81 做同一扫描；`:131-138` 扫 `src/web` 全量 `data-testid`；`:140-143` 扫权利 JSON 键。
- 变异：`D:/tmp/b11-r2-f01` 新增 `src/server/db/migrations/034_work_license.sql`（`work_license` 表＋`idx_work_license_type` 索引）并新增 `src/web/review/LicenseEdit.vue`（`data-testid="license-edit"`）；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs`
  → `# tests 3 / # pass 1 / # fail 2`，seq16 与 seq81 均报 `idx_work_license_type 不得是权利管理对象`。
- 前端单独变异：`D:/tmp/b11-r2-f05` 只加 `LicenseEdit.vue`；→ `# tests 3 / # pass 2 / # fail 1`，报 `src/web/review/LicenseEdit.vue 不得有权利/作品标题控件 license-edit`。
- 判定：表、视图、索引、字段、审核工作台控件均能转红；不再只枚举五表或只扫瀑布流。闭合。

### F-02 · seq16 `/api/library/status` 统计键 — PASS

- 新断言：`tests/unit/b11/7-exclusion-surfaces.test.mjs:168-176` 调用真实 `createPathConfig().status()`，逐键拒 `count|total|works|artists`，并断言键集合恰为本机路径/闸门十项。
- 变异：`D:/tmp/b11-r2-f02` 在 `src/server/library/path-config.js` 的 `status()` 加 `works: 12345, artists: 678`；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs`
  → `# tests 8 / # pass 7 / # fail 1`，报 `/api/library/status 不得含统计键 works`。
- 判定：统计键加回即红；闭合。

### F-03 · seq82 迁移失败整体回滚 — PASS

- 新断言：`tests/integration/b11/16-schema-and-upgrade.test.mjs:179-201` 用临时库、真实 `bootstrapDatabase()` 注入迁移失败：断言生成 migration 快照、主库 schema 逐项回退、`canary` 数据保留、`partial_upgrade` 不残留。
- 变异：`D:/tmp/b11-r2-f03` 把 `src/server/db-bootstrap.js:94` 的 `rollbackDbFileFromSnapshot(config.dbFile, snap.file, fsOps);` 改为 `void snap;`（定义保留）；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs`
  → `# tests 3 / # pass 2 / # fail 1`，报 `整体回滚后主库结构必须逐项回到迁移前`。
- 判定：函数定义保留、调用删除仍红；闭合。

### F-04 · seq16 抓取计数行为 — PASS

- 新断言：`tests/unit/b11/7-exclusion-surfaces.test.mjs:178-183` 调用真实 `checkedStat()`（去重/未知口径）与 `retainedCount()`（先前登记扣除口径）。
- 变异：`D:/tmp/b11-r2-f04` 把 `checkedStat` 改为 `ids.length`、`retainedCount` 改为 `recorded.length`；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs`
  → `# tests 8 / # pass 7 / # fail 1`，报 `count: 3` 与期望 `count: 2` 不等。
- 判定：不再只断言文件存在，计数语义被真实调用；闭合。

## Z2 独立复跑

四条均在隔离副本 `D:/tmp/b11-r2-f01…f04` 独立注入，未改工作区；末行与整改报告自报一致：

| FAIL | 变异点 | 复跑末行 |
|---|---|---|
| F-01 | 新权利表＋索引＋审核工作台控件 | `# tests 3 / # pass 1 / # fail 2` |
| F-02 | `status()` 加 `works/artists` | `# tests 8 / # pass 7 / # fail 1` |
| F-03 | 删除 `rollbackDbFileFromSnapshot` 调用 | `# tests 3 / # pass 2 / # fail 1` |
| F-04 | `checkedStat`/`retainedCount` 改按次数 | `# tests 8 / # pass 7 / # fail 1` |

另加 F-01 前端单独变异 `D:/tmp/b11-r2-f05`：`# tests 3 / # pass 2 / # fail 1`。四条均如期转红，无“复跑不变红”项。

## Z3 结构纪律

- 写入面：本轮仅两份 `tests/unit|integration/b11/*.mjs` 与报告变化；`git status --short -- src` 仍为 B10 遗留基线，`src/**` 在 00:30 后无 mtime 变更。
- 体积：`7-exclusion-surfaces.test.mjs` 12901 B、`16-schema-and-upgrade.test.mjs` 9385 B，均 ≤ 20000 B；`src,tests` 超限扫描 count=0。
- 公开面：新增断言只 import 既有导出 `createPathConfig`、`bootstrapDatabase`、`checkedStat`、`retainedCount`，未新增产品导出或测试专用钩子。
- 夹具：F-03 用真实 `bootstrapDatabase()` 注入迁移失败；F-02 的 `repo` 是 `createPathConfig` 的测试替身；未复制生产实现。
- 备注：F-04 的两条纯函数断言与既有 `tests/unit/crawl/counters.test.js:11,23-70` 语义重复，属 W-05 同类，不构成 Z3 结构违规。

## Z4 WARNING 状态

W-01/W-03/W-06 未变；W-02 同类精确快照新增 `status` 键集合一处；W-04 整改报告已补收工指纹，但 `npm test` 仍只跑 `.test.js`；W-05 新增 counters 语义重复。未发现阻断性恶化。

## 结论

F-01…F-04 四条均以真实变异复现转红，整改落在原 seq 用例内，未触碰 `src/`、未新增公开面、未超 20 KB。按增量口径通过。

B11_M1_FIRST_R2: PASS 4 / FAIL 0
