B11_M1_RED_FIX_R2: PASS

# B11 M1 用例整改 r2（F-02／F-03／F-05）

- 范围：只写 `tests/**` 与本文件；`src/`、`_intake/`、`sources/frozen/`、`ledger/`、`fill.json`、`rule-table.md` 未改。
- 开工指纹：`FILE=1225 BYTES=87283 SHA=86cf45a9e7f68a19832a0223a7e8ab2478cf65bc1f273da21ee993ce8be07e51`。
- 收工指纹：`FILE=1234 BYTES=87924 SHA=b7d95df0053f39e1e3b06781df346b2bfef35d270e7ce74336cad853abe421ac`。
- 隔离副本：`D:/tmp/b11-m1-red-fix-r2-mut`，仅复制 `src/`、`tests/`、`package.json`；两次变异后均从工作区原字节恢复。

## 交付

| seq | 用例文件 | 承载义务 |
|---|---|---|
| 7 | `tests/unit/b11/7-no-source-write.test.mjs` | 源站收藏写入缺席；本地下载与外链保留 |
| 8 | `tests/unit/b11/8-no-popular-pool.test.mjs` | 热门榜/作品池入口缺席；瀑布流与外链保留 |
| 16 | `tests/integration/b11/16-no-library-scale.test.mjs` | 图库规模统计单一出料面缺席；抓取计数保留 |
| 28 | `tests/unit/b11/28-no-auto-hibernate.test.mjs` | 任务完成自动休眠缺席；安全退出保留 |
| 33 | `tests/unit/b11/33-no-version-check.test.mjs` | 版本检查/提醒缺席；健康面保留 |
| 40 | `tests/unit/b11/40-no-sleep-prevention.test.mjs` | 下载唤醒锁缺席；恢复链保留 |
| 44 | `tests/unit/b11/44-localhost-only.test.mjs` | 局域网只读入口缺席；回环监听保留 |
| 78 | `tests/unit/b11/78-no-tray-autostart.test.mjs` | 托盘/自启缺席；显式退出与后台恢复保留 |
| 81 | `tests/integration/b11/81-no-rights-fields.test.mjs` | Creative Commons/版权许可、再分发/商用条件、署名要求、来源证明四类权利面缺席；来源与归属保留；原图旁侧 JSON/TXT 元数据缺席 |
| 82 | `tests/integration/b11/82-migration-rollback.test.mjs` | 版本检查/自动升级缺席；迁移快照与整体回滚保留 |

共用只读扫描器：`tests/helper/b11-surface-scan.mjs`。删除原混合文件 `tests/unit/b11/7-exclusion-surfaces.test.mjs`、`tests/integration/b11/16-schema-and-upgrade.test.mjs`；旧权利面与规模统计重复断言未带入。

## 反证与验收

| FAIL | 用例文件 | 断言点 | 变异点 | 变异后末行 | 结果 |
|---|---|---|---|---|---|
| F-02 | `tests/integration/b11/16-no-library-scale.test.mjs:14` | 只在真实路由与真实状态出料面表达一次：无 `stats/statistics/library-total/library-stats/work-total/artist-total` 路由，状态键集合不含统计族 | 在 `src/server/http/routes.js` 的既有 `createRoutes()` 返回数组加入 `GET /api/library/stats` 及聚合 handler | `# tests 1 / # pass 0 / # fail 1` | 如期变红 |
| F-03 | `tests/integration/b11/81-no-rights-fields.test.mjs:45` | seq 81 单独核对许可、再分发/商用、署名要求、来源证明、数据库对象、视图、路由、前端控件/JSON 键、原图旁侧元数据 | 在 `src/server/db.js` 的 `migrate()` 注入 `work_license(license_type, credit_required, provenance)` 表 | `# tests 1 / # pass 0 / # fail 1` | 如期变红 |

- 定向绿态：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs tests/helper/b11-surface-scan.mjs` → `# tests 11 / # pass 11 / # fail 0`。
- 全量绿态：`node --test --test-concurrency=1 --test-reporter=tap` → `# tests 2236 / # pass 2235 / # fail 0 / # skipped 1`。
- 归属快照复跑：`node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out artifacts/B11/m1-contract-snapshot-r2.json` → `SNAPSHOT modules=434 seq=221/10 missing=0 state=19 out=artifacts/B11/m1-contract-snapshot-r2.json`。
- 体积：`tests/helper/b11-surface-scan.mjs` 3659 B；B11 十份用例最大 3697 B；`Get-ChildItem src,tests -Recurse -File` 按 hook 后缀过滤 → `CODE_COUNT=0`。

## 最高要求表态

- **2 模块化**：拆分后每个文件只归属一个 seq 的义务；seq 16 与 seq 81 不再互相承担判据。共用扫描器只提供只读文件遍历与文本匹配，不含产品逻辑、不改产品签名；未新增 `extends`、模块级可变状态或深引用。
- **3 禁止补丁套补丁**：没有覆写、兼容层或后置迁移；原混合用例删除后由按 seq 的权威用例取代，仍以真实路由、真实 `createPathConfig()`、真实 `migrate()` 与真实 `bootstrapDatabase()` 取证。
- **4 禁止给不存在的东西加判定**：没有新增产品公开面或测试钩子；F-02 只断言组合根实际返回的路由集合与已登记的状态出料面，F-03 只断言原件逐项列举的权利面及旁侧元数据缺席。
- **5 必须留下良好的修改空间**：每条规则只有一个用例文件；共用机械扫描集中在一处，后续某个 seq 变更不必牵动其他 seq；文件均远低于 20 KB。

`F-01`／`F-04` 属账目侧，本单未碰 `fill.json`／`rule-table.md`。

B11_M1_RED_FIX_R2: closed=3/3 missing=0
