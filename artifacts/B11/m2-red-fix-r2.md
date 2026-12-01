B11_M2_RED_FIX_R2: PASS

# B11 M2 用例整改 r2（F-01/F-02）

- 席位：codeg「编码+审核组」执行席；范围仅 `tests/**` 与本报告，未改 `src/`、`artifacts/B11/fill.json`、`artifacts/B11/rule-table.md`。
- 开工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=e75123e411ae98a34ad5eb2d97fae9385b1938489bd8ea997be76244d24b99f6`。
- 收工指纹：同命令 → `FILE=1240 BYTES=88365 SHA=6dc13d4fad7fbd51067e6ea3213e2e1c654a9dd42747c98c2b7e51b4de6757ad`（指纹脚本只扫 `src`；工作区 `src` 全程只读，哈希差异来自会话期间主合并树中已存在的旁支改动，本单未动产品代码）。

## 1 覆盖缺口闭合

| FAIL | 用例文件:行 | 新增断言 | 观测面 | 实测末行 |
|---|---|---|---|---|
| F-01 seq1039 | `tests/unit/b11/1039-no-work-title.test.mjs:43`、`:87`、`:90`、`:91`、`:92`、`:94` | 真 HTTP 上游 `before`→`after` 标签变化经真实适配器、真实记录转换、真实抓取引擎、真库 `work_meta` 同步；`meta_source='Y'`、当前值单行；标题缺席断言仍在 `:20`、`:25`、`:29`、`:34`、`:41` 独立保留 | 本地 HTTP `/post.json` 响应、适配器返回值、真 SQLite `work_meta`、抓取任务终态 | `# pass 1 / # fail 0`，`exit=0` |
| F-01 seq1080 | `tests/unit/b11/1080-no-title-sync.test.mjs:43`、`:86`、`:89`、`:90`、`:91`、`:93` | 同一真实标签写入链：标签数组入库、来源 `Y`、当前值单行；真库四列无标题、`schema` 无标题列、适配器无 `title` 与卡片无标题 tooltip 的缺席断言分别在 `:26`、`:27`、`:30`、`:34`、`:38` 独立保留 | 本地 HTTP `/post.json` 响应、适配器返回值、真 SQLite `sqlite_master`/`PRAGMA`/`work_meta` | `# pass 1 / # fail 0`，`exit=0` |
| F-02 seq1107 | `tests/unit/b11/1107-no-manual-supplement.test.mjs:35`、`:54`、`:56`、`:58`、`:59`、`:65`、`:71` | 历史全量重扫 POST 声明与真实请求均可用：已管理画师 200→`queued`→真库 `rescan_queue` 行；未管理 400；无取消旁路 404；单画师补源缺席断言仍在 `:19`、`:22`、`:28` 独立保留 | 真实 `createCrawlRoutes`+`createHandler` HTTP 服务、真库 `rescan_queue`、真实 web/server 源码 | `# pass 1 / # fail 0`，`exit=0` |

F-03（账号抓取范围）属产品侧，按 `待依赖 @B06` 记账，本单未碰。

## 2 实测末行与全量门

逐文件：

```text
$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1039-no-work-title.test.mjs
# tests 1 / # pass 1 / # fail 0 / # skipped 0   exit=0

$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1080-no-title-sync.test.mjs
# tests 1 / # pass 1 / # fail 0 / # skipped 0   exit=0

$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1107-no-manual-supplement.test.mjs
# tests 1 / # pass 1 / # fail 0 / # skipped 0   exit=0
```

B11 十六份用例（17 个 test，含 16 既有集成断言与 1039 乙段）：

```text
$ node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b11 与 tests/integration/b11 全部 16 份>
# tests 17 / # pass 17 / # fail 0 / # skipped 0   exit=0
```

全量：

```text
$ node --test --test-concurrency=1 --test-reporter=tap
# tests 2243 / # pass 2242 / # fail 0 / # skipped 1 / # todo 0   exit=0
```

归属快照与体积：

```text
$ node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract-r2.json
SNAPSHOT modules=434 seq=227/6 missing=0 state=19   exit=0

$ code = Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') -and $_.Length -gt 20000 }
CODE_COUNT=0
```

三份改动文件大小：1039 `5045 B`、1080 `4887 B`、1107 `4382 B`，均远低于 20 KB。四条校验器：

```text
$ node tools/verify-batch-plan.mjs                 # PASS V1–V7, exit=0
$ node tools/verify-schedule.mjs                   # PASS SCHEDULE（55 项 / 1120 条 / 后发 19）, exit=0
$ node tools/verify-batch-table.mjs B11            # PASS BATCH-TABLE B11, exit=0
$ node tools/verify-readers.mjs                    # PASS ZERO-READER keys=1743, exit=0
```

## 3 最高要求逐条表态

- **2 模块化**：新增依赖方向仍是测试 → 生产域导出面/真库/本地 HTTP，不深引用内部字段，不写生产私有状态；三份用例按三条问题边界各自闭合；无 `extends`；夹具变量、HTTP server 与 DB 均为用例局部资源，`t.after` 释放；三份文件均 ≤ 20 KB，`CODE_COUNT=0`。
- **3 禁止补丁套补丁**：断言直接调用既有适配器、记录转换、抓取引擎、元数据域与 crawl 路由，不新增产品公开面、兼容层、覆写链或第二套权威实现；缺席断言与保留断言各测各的义务，不互相替代。
- **4 禁止给不存在的东西加判定**：新断言只观测本仓确实存在的 `/post.json` 响应字段、`work_meta` 表和 `/api/crawl/rescan` POST 入口；未管理画师 400 与取消 404 都是现有真实半区行为；没有为假想状态新增分支。
- **5 良好修改空间**：标签写入断言只引用域导出面 `createMoebooruClient`、`createRecordFetcher`、`createCrawlEngineWiring`、`createMetadata`、`createPriorityResolver`；历史重扫断言只依赖 `createCrawlRoutes` 路由契约；变更集中在三份 seq 用例，没有复制生产逻辑进夹具，也没有把同一事实写进多个权威位置。

B11_M2_RED_FIX_R2: closed=2/2 missing=0
