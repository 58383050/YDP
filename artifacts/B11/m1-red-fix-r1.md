B11_M1_RED_FIX: PASS

# B11 M1 红单整改 r1（四条断言加固）

- 范围：仅 `tests/unit/b11/7-exclusion-surfaces.test.mjs` 与 `tests/integration/b11/16-schema-and-upgrade.test.mjs`；未改 `src/`、`_intake/`、`sources/frozen/`、`ledger/`、`fill.json`、`rule-table.md`。
- 开工指纹：`FILE=1225 BYTES=87283 SHA=d31a2ddd70d3fb841add1e46f49f45e596ac4ee34d279dac1f2b2721b47ec76d`。
- 收工指纹：`FILE=1225 BYTES=87283 SHA=86cf45a9e7f68a19832a0223a7e8ab2478cf65bc1f273da21ee993ce8be07e51`。
- 定向绿态：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs tests/integration/b11/16-schema-and-upgrade.test.mjs` → `# tests 11 / # pass 11 / # fail 0`。
- 体积：`tests/unit/b11/7-exclusion-surfaces.test.mjs` 12901 B、`tests/integration/b11/16-schema-and-upgrade.test.mjs` 9385 B；`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') -and $_.Length -gt 20000 } | Measure-Object` → `Count 0`（两个 JSON 词典属既有数据文件豁免）。
- 反证实测约定：全部在 `D:/tmp/b11-m1-red-fix-r1-clone` 独立副本中注入；每轮结束 `cmd /c rmdir /s /q "D:\tmp\b11-m1-red-fix-r1-clone"` 删除副本；工作区未被变异。

| FAIL 编号 | 用例文件:行 | 新增断言 | 变异点 | 变异后末行 | 是否如期变红 |
|---|---|---|---|---|---|
| F-01 | `tests/integration/b11/16-schema-and-upgrade.test.mjs:83`、`:115`、`:132` | 迁移后 `sqlite_master` 的表/视图/索引名与 SQL 定义逐项扫权利族；表和视图列名再逐列扫；`src/web` 全量 `data-testid` 与权利 JSON 键扫 | 副本新增 `src/server/db/migrations/034_work_license.sql`（`work_license` 表与 `idx_work_license_type` 索引）并新增 `src/web/review/LicenseEdit.vue`（`data-testid="license-edit"`） | `# tests 3 / # pass 1 / # fail 2` | 是；seq81 报 `数据库对象 idx_work_license_type 不得是权利管理对象`，seq16 同因变红 |
| F-02 | `tests/unit/b11/7-exclusion-surfaces.test.mjs:168`、`:173` | `createPathConfig().status()` 的真实返回逐键拒统计族，并断言键集合恰为路径/闸门十项 | 副本 `src/server/library/path-config.js` 的 `status()` 加回 `works: 12345, artists: 678` | `# tests 8 / # pass 7 / # fail 1` | 是；seq16 报 `/api/library/status 不得含统计键 works` |
| F-03 | `tests/integration/b11/16-schema-and-upgrade.test.mjs:154`、`:195` | 注入迁移失败的 `bootstrapDatabase()`：断言真实 migration 快照生成、主库 schema 逐项回退、业务数据保留、部分迁移表不残留 | 副本 `src/server/db-bootstrap.js:94` 把 `rollbackDbFileFromSnapshot(config.dbFile, snap.file, fsOps);` 改为 `void snap;`，函数定义仍保留 | `# tests 3 / # pass 2 / # fail 1` | 是；seq82 报 `整体回滚后主库结构必须逐项回到迁移前`，`partial_upgrade` 残留 |
| F-04 | `tests/unit/b11/7-exclusion-surfaces.test.mjs:178`、`:180` | `checkedStat()` 的去重/未知口径与 `retainedCount()` 的先前登记扣除口径做真实函数调用 | 副本 `src/server/crawl/counters.js` 将 `checkedStat` 改为 `ids.length`，`retainedCount` 改为 `recorded.length` | `# tests 8 / # pass 7 / # fail 1` | 是；seq16 报 `count: 3` 与期望 `count: 2` 不等 |

## 四条闭合说明

- F-01：权利能力若以表、视图、索引、字段、前端控件或 JSON 键加回，`tests/integration/b11/16-schema-and-upgrade.test.mjs:83`/`:115`/`:132` 对应断言立即转红；不再只枚举五个既有表或只扫瀑布流目录。
- F-02：`/api/library/status` 的统计能力由 `pathConfig.status()` 实际返回承载，加回任一 `count|total|works|artists` 键会在 `tests/unit/b11/7-exclusion-surfaces.test.mjs:168` 转红，新增其他键会在 `:173` 的键集合断言转红。
- F-03：回滚能力以迁移失败时的真实副作用取证；即使回滚函数保留、调用被删，`tests/integration/b11/16-schema-and-upgrade.test.mjs:195` 的 schema/数据快照仍转红。
- F-04：计数行为通过真实导出的纯函数断言；把去重或扣除逻辑改成按调用次数/登记次数填充会在 `tests/unit/b11/7-exclusion-surfaces.test.mjs:178`/`:180` 转红。

## 最高要求逐条表态

- **2 模块化**：本轮仅改两份既有测试，未新增产品模块、导入边、`extends` 或模块级可变状态；seq16 抓取计数断言直接调用既有纯函数，统计返回断言走既有 `createPathConfig`，回滚断言走既有 `bootstrapDatabase`，未复制生产实现。
- **3 禁止补丁套补丁**：没有兼容层、覆写链或后置迁移；四条整改都落在原 seq 用例的对应义务段。
- **4 禁止给不存在的东西加判定**：未新增产品公开面或测试钩子；断言对象均为既有真实迁移、`status()`、`bootstrapDatabase()` 与 counters 导出。
- **5 必须留下良好的修改空间**：每个 FAIL 只改一项对应事实；若以后合法增加路由/来源/页面，权利面与状态键集合仍按明确义务边界维护，不牵动其他 seq。

B11_M1_RED_FIX_REPORT: closed=4/4
