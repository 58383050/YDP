FIRST_REVIEW: FAIL/4

# B11 M1 一审（红单成果核对）

- 候选：`tests/unit/b11/7-exclusion-surfaces.test.mjs`（11224 B）、`tests/integration/b11/16-schema-and-upgrade.test.mjs`（5968 B）；报告 `artifacts/B11/m1-red.md`。
- 指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1225 BYTES=87283 SHA=d31a2ddd70d3fb841add1e46f49f45e596ac4ee34d279dac1f2b2721b47ec76d`。报告开工值 `FILE=1223 BYTES=87131 SHA=9a196e48…` 与 B10 收口基线一致；差 2 文件 / 152 B，正好是两份新增测试的 manifest 行，`src` 无增量。
- 范围：10 seq（7,8,16,28,33,40,44,78,81,82）；只判 Y1—Y5。
- 结论：Y1/Y3/Y4/Y5 通过；Y2 有 4 条 FAIL（seq16×2、seq81、seq82）。

## Y1 覆盖 — PASS

10/10 seq 均有具名用例，且用例名可直接反查 seq：

| seq | 用例名 | 文件 |
|---:|---|---|
| 7 | `B11-seq7 无源站收藏写入且保留本地下载与外链` | `tests/unit/b11/7-exclusion-surfaces.test.mjs` |
| 8 | `B11-seq8 无热门榜/作品池浏览入口且保留瀑布流外链` | 同上 |
| 16 | `B11-seq16 无图库规模统计入口且保留抓取计数`；`B11-seq16 真库 schema 无规模统计列…` | 两份文件双覆盖 |
| 28 | `B11-seq28 无任务完成自动休眠且保留安全退出` | 同上 |
| 33 | `B11-seq33 无正式版检查/提醒且保留健康面` | 同上 |
| 40 | `B11-seq40 下载期间不阻止闲置睡眠且保留恢复链` | 同上 |
| 44 | `B11-seq44 仅回环监听且无手机只读入口` | 同上 |
| 78 | `B11-seq78 无托盘/自启且退出不绑标签关闭` | 同上 |
| 81 | `B11-seq81 作品面无权利管理列/路由/卡片键，保留来源与归属` | `tests/integration/b11/16-schema-and-upgrade.test.mjs` |
| 82 | `B11-seq82 无版本检查/自动升级，保留迁移前快照与回滚` | 同上 |

seq81/82 的测试名可反查，Y1 通过；但文件名为 `16-…`，与派单 §1「文件名以 seq 开头」不完全一致，记 W-06。

## Y2 义务不反 — FAIL

### F-01 · seq81 新权利表/视图不被枚举（类别：义务证据缺口／固定枚举；REVIEW §1.1）

- 义务（G-CAND-87）：「不新增为每张作品另设 Creative Commons/版权许可类型、再分发/商用条件、署名要求及来源证明等独立权利管理字段、视图或索引」。
- 断言：`tests/integration/b11/16-schema-and-upgrade.test.mjs:16` 固定 `EXPECTED_TABLES = ['work','work_source','work_version','work_meta','work_attribution']`；`:86-90` 只遍历这五表；`:100` 的 `data-testid` 扫描只覆盖 `src/web/waterfall`。
- 变异：在 `D:/tmp/b11-mut-1` 新增 `src/server/db/migrations/034_work_license.sql`（`CREATE TABLE work_license(work_id, license_type, commercial_allowed)` ＋ `CREATE INDEX idx_work_license_type`）；`migrate()` 后 `PRAGMA table_info(work_license)` 实测返回 `work_id/license_type/commercial_allowed`。跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs`
  仍 `# tests 3 / # pass 3 / # fail 0`。
- 同型：在 `D:/tmp/b11-mut-5` 给 `src/web/review/ReviewWorkbench.vue` 加 `data-testid="license-edit"`，seq81 仍 `# pass 3 / # fail 0`（`:100` 只扫 waterfall）。
- 结论：新表、新视图、新索引、审核工作台权利控件均不被抓；断言只覆盖当前五表，属现状镜像。修复：枚举全部 `work*` 表（或 `sqlite_master` 的表/视图/索引）并对非 B03 归属表做列名族扫描；`data-testid` 扫描面扩到 `src/web` 全量。

### F-02 · seq16 `/api/library/status` 统计键未断言（类别：计划断言遗漏；REVIEW §1.1）

- 义务（G-CAND-21）：「不新增统计已入库作品总数、按图源作品数量、按画师作品数量的独立汇总入口」。
- 计划：`artifacts/B11/plan.md:179` §6-16 ③ 明确要求「`GET /api/library/status` 返回键集合无 `count|total|works|artists` 统计键」。
- 断言：`tests/unit/b11/7-exclusion-surfaces.test.mjs:138-152` 只有路由族、KPI、`/api/dashboard/tasks`、`/api/dashboard/results`、`counters.js` 文件存在；未读 `pathConfig.status()` 的返回键。
- 变异：在 `D:/tmp/b11-mut-5` 给 `src/server/library/path-config.js:93` 的 `status()` 返回对象加 `works: 12345, artists: 678`；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs`
  仍 `# tests 8 / # pass 8 / # fail 0`。
- 结论：`/api/library/status` 是合法近邻路由，但加统计键即命中禁止项；测试抓不住。修复：按计划 ③ 断言 `status()` 的键集合。

### F-03 · seq82 回滚断言匹配函数定义而非调用（类别：恒真断言／定义≠调用；REVIEW §1.1）

- 义务（G-CAND-88）：「GM-176 数据升级/旧管理数据迁移前强制安全快照与整体回滚仍保持」。
- 断言：`tests/integration/b11/16-schema-and-upgrade.test.mjs:131` 的 `/rollbackDbFileFromSnapshot\(/` 命中 `src/server/db-bootstrap.js:35` 的 `function rollbackDbFileFromSnapshot(...)` 定义，不要求 `:94` 的调用存在。
- 变异：在 `D:/tmp/b11-mut-3` 把 `db-bootstrap.js:94` 的 `rollbackDbFileFromSnapshot(config.dbFile, snap.file, fsOps);` 改为 `void snap;`（定义保留）；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs`
  仍 `# tests 3 / # pass 3 / # fail 0`。
- 结论：整体回滚被删仍绿；`:132` 的 774 证据断言也只是文件存在。修复：断言调用点（如 `rollbackDbFileFromSnapshot(config.dbFile, snap.file`）或在本用例内跑 774 的行为断言。全量 gate 的 774 用例可兜底，但 seq82 自身断言仍是恒真。

### F-04 · seq16 `counters.js` 只断言文件存在（类别：只断言文件存在；REVIEW §1.1）

- 义务（G-CAND-21）：「保留旧版原有抓取任务进度、状态、必要运行计数及错误诊断」。
- 断言：`tests/unit/b11/7-exclusion-surfaces.test.mjs:152` 为 `assert.equal(exists('src/server/crawl/counters.js'), true, '保留轮次计数与错误诊断')`；计划 `artifacts/B11/plan.md:179` ④ 要求「`counters.js` 的轮次计数与错误诊断字段仍在」。
- 变异：在 `D:/tmp/b11-mut-5` 把 `src/server/crawl/counters.js` 的 `sources[source]` 从七字段对象改为 `{}`（`checked/retained/completeWorks/partialWorks/pendingPages/dupPages/newPages` 全删）；跑
  `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs`
  仍 `# tests 8 / # pass 8 / # fail 0`。将整文件覆写为 `export {};` 亦同。
- 结论：文件存在不等于计数/诊断仍在；属派单明令 FAIL 的「只断言文件存在」。修复：断言 `checkedStat/retainedCount/createCounters` 导出及 `sources` 的 `checked/retained/newPages/completeWorks/partialWorks` 字段，或直接跑既有 counters 用例。

## Y3 实测 — PASS

逐文件定向跑（本仓当前候选）：

```text
$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/7-exclusion-surfaces.test.mjs
# tests 8 / # pass 8 / # fail 0

$ node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-schema-and-upgrade.test.mjs
# tests 3 / # pass 3 / # fail 0
```

`covered=10` 可复现：8＋3＝11 条具名用例，seq16 单元＋集成双覆盖，去重后 10 个 seq。

变异抽样（正向证明断言不是恒真）：

- `D:/tmp/b11-mut-4`：`src/server/http/routes.js` 加 `POST /api/favorite`，同时 `topbar-model.js` 加第八项；seq7/seq8 均 `not ok`，`# tests 8 / # pass 6 / # fail 2`。
- `D:/tmp/b11-mut-1`：加 `ALTER TABLE work ADD COLUMN title TEXT;`；seq81 `not ok`，报 `work.title 不得是权利/标题字段`，`# fail 1`。

反向变异即 F-01—F-04：新权利表、status 统计键、删除回滚调用、删 counters 字段均保持全绿，说明上述 FAIL 不是噪声。

## Y4 纪律 — PASS（含 WARNING）

- 写入面：本轮新增仅两份测试与 `artifacts/B11/m1-red.md`；`git status --short -- src` 的修改是 B10 遗留基线，`src/**` 在 00:30 后无 mtime 变更；指纹差 2 文件 / 152 B 与两份测试一致。
- 体积：11224 B / 5968 B，均 ≤ 20000 B。
- 夹具：未复制生产逻辑；但两份测试各自实现路由扫描（W-05）。
- 报告只记开工指纹（`m1-red.md:8`），未记收工；全量回归命令 `m1-red.md:52` 只含 `.test.js`，不含 37 个 `.test.mjs`（含本轮两份），记 W-04。

## Y5 最高要求 2—5 — PASS（含 WARNING）

- **2 模块化**：测试只读，无 `src` 增量、无新依赖、无 `extends`、无模块级可变状态；两文件按「宿主/服务端缺席」与「schema/升级保留」分工。重复扫描记 W-05。
- **3 禁止补丁套补丁**：无生产代码、无兼容层/开关。
- **4 禁止给不存在的东西加判定**：无测试专用产品钩子；但精确快照对合法演进加判定（W-02）。
- **5 修改空间**：文件 11 KB/6 KB，新增 seq 只改对应段；重复扫描与精确快照是耦合信号（W-02/W-05）。

## WARNING

- **W-01 · seq7 适配器扫描只含三文件**：`tests/unit/b11/7-exclusion-surfaces.test.mjs:87-90` 只扫 `yandere/danbooru/pixiv.js`；`konachan.js`（source K，`src/server/db/migrations/009_platform.sql:71`，`pending_verification`）不在面内。`D:/tmp/b11-mut-2` 给 konachan 加 `addFavorite` 后 seq7 仍 `# pass 8 / # fail 0`。K 非主源，降 WARNING；建议按 `source_adapter` 表全量枚举。
- **W-02 · seq8 精确快照的误伤面**：`MAIN_SOURCE_KEYS` 精确等于 `['Y','P','D']`、`clients.length === 3`、`actionIds` 精确七项（`:87-90`、`:105-130`）会把后续合法新增来源/顶栏项判红；建议改成「禁族 0 命中＋保留项在」，不比对完整快照（要求 5）。
- **W-03 · seq33 目录存在断言**：`tests/unit/b11/7-exclusion-surfaces.test.mjs:176` 的 `exists('src/web/dashboard')` 只证目录存在；目录清空仍绿。`/api/health` 已断言，降 WARNING。
- **W-04 · 报告与 gate 证据缺口**：`m1-red.md:8` 只有开工指纹；`m1-red.md:52` 的全量回归 glob 只含 `.test.js`，`package.json` 的 `test` 脚本同样只跑 `.test.js`，本轮两份 `.test.mjs` 不会被默认 gate 收录。建议 gate 显式加两份 `.mjs` 或统一 glob，并补收工指纹。
- **W-05 · 同一事实两处表示**：路由枚举在 unit `pathHits`（`:34-44`）与 integration `routePaths`（`:36-46`）各写一份；seq16 的 KPI 断言在 unit `:143-149` 与 integration `:71-76` 重复。属要求 5 的测试面信号。
- **W-06 · seq81/82 文件命名**：两 seq 落在 `16-schema-and-upgrade.test.mjs`，文件名前缀是 16；测试名可反查，Y1 通过，但派单 §1 的文件名规则未完全遵守。

## 结论

Y1/Y3/Y4/Y5 通过；Y2 四条 FAIL（F-01—F-04）。红单的覆盖与可运行性成立，但 seq16/81/82 的证据面不足以抓住原件禁止项，不能以 PASS 收口。修复后按增量重审：只核 F-01—F-04 的根因、Diff 及直接消费方联动。

B11_M1_FIRST: PASS 4 / FAIL 4
