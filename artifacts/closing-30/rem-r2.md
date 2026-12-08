# CLOSING-30 · B04 整改 r2

派单标记 `BATCH=B04 / SEQ=239`。本轮只处理 `artifacts/closing-30/review-r2.md` 的
F-01、F-02、F-03、F-04、F-09、F-10；F-05 至 F-08 未改动。未提交 git。

## F-01 · seq 135 · Y 目录分页与完成证据

根因两条，均在候选代码：

- 冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:6044-6052` 的 `searchURI`
  对未声明 `paginate` 的站点使用 `page`（默认值见 `:6623`，第 1 页起）；候选按 `pid=0,1`
  请求，假站/真站都只回第一页，整页重复后被判 `read_failed`。
- 后续页 HTTP 200 但正文非 `{posts}`/数组时，候选返回 `ok:true, shape:'invalid', works:[]`；
  记录获取器只查 `ok`，前一页被丢弃，引擎把空数组记成遍历结束。

改法：

- `src/server/platform/adapters/yandere.js:68` 参数改为 `page: startPage`；`:78` 从第 1 页起；
  `:83` 发 `page` 参数（`pid` 不再用于 Moebooru 分页）。
- `src/server/platform/adapters/yandere.js:92-95` 整账号目录任一页协议不兼容即
  `ok:false, outcome:'read_failed'`，不再返回成功空页；单页查询保持原有 `shape:'invalid'` 结果。

证据：

- `tests/integration/crawl/135-y-resume-boundary.test.mjs:39` 同轮续跑冻结边界/游标用例保持通过。
- `tests/integration/crawl/135-y-resume-boundary.test.mjs:79` 假站按 `page=1,2` 分页，21 条记录
  两页取全，断言请求序列 `['1','2']`。
- `tests/integration/crawl/135-y-resume-boundary.test.mjs:117` 第一页 20 条、第二页 200
  `{"error":"no_valid_catalog"}`：取数必须失败；经真引擎与任务视图后任务
  `failed_retryable`、来源 `done='unfinished'`、`checked=null`，不写成完成。

## F-02 · seq 137/139/140/142 · 未发请求不得标列表证据

根因：`src/server/crawl/fetch-facts.js` 以 `err.outcome != null` 判定证据，端口分配失败
`no_eligible_port` 也被当作列表观测。端口分配失败时 `request-chain` 的 `tried` 为空，
本次没有发出任何请求。

改法：

- `src/server/platform/works/record-fetcher.js:89-94` 取数层按本次真实尝试记录
  `listReached = tried.length > 0`；端口分配失败为 `false`。
- `src/server/crawl/fetch-facts.js:32` 证据只认 `catalogSeen` 或 `err.listReached === true`，
  不再按 outcome 字符串推断。
- 直接注入取数结果的既有用例同步声明 `listReached: true`（它们模拟的是已到达列表接口的
  HTTP 失败）：`tests/integration/crawl/135-source-progress-facts.test.mjs:88`、
  `tests/integration/crawl/137-pixiv-partial-observation.test.mjs:67`。

证据：

- `tests/integration/crawl/137-pixiv-partial-observation.test.mjs:109` 使用真
  `createPortPool()`（无任何合格端口）与真记录获取器：`fetchProfileAll` 调用数 0，
  `reason='no_eligible_port'`、`evidence=null`、`aggregateState='pending'`、
  `uidStates=[{uid:'42',state:'pending'}]`。
- 部分 UID 与整来源结论的既有用例 `:59`、`:86`、`:144`、`:175` 全部保持通过。

## F-03 · seq 203 · 未知总页数不得用响应条数充作分母

根因：`src/server/platform/works/record-fetcher.js` 的
`pagesTotal = declaredPages ?? pages.length` 把本次返回条数补成总页数；基本详情缺
`pageCount` 时页面显示 4/4。

改法：

- `src/server/platform/works/record-fetcher.js:37` `pagesTotal` 只取基本详情给出的
  `pageCount`，缺失即 `null`。
- `:38-40` `onlineValidDetail` 要求 `declaredPages != null` 且与响应条数相等；缺总页数时
  有效详情为 0。

证据：

- `tests/integration/crawl/203-page-info-fetcher.test.mjs:16` 已知 5 页回 4 条仍为 4/5。
- `tests/integration/crawl/203-page-info-fetcher.test.mjs:66` 基本详情成功但缺 `pageCount`：
  `pagesTotal=null`、`pageInfo=null`（未知）、`basicDetail=1`、`validDetail=0`，不再显示 4/4。
  夹具以 `tests/integration/platform/_fixture.js` 的 `omitIllustPageCount` 复现缺字段。

## F-04 · seq 136 · 检查事实与发布候选解耦

根因：`gates.submitCandidate` 位于复查早退之前，已成功配对的旧作在第二轮被重新登记为
候选，随后进入待发布/发布集合；检查数与发布候选共用同一写入口。

改法：

- `src/server/db/migrations/037_crawl_work_checked.sql`（22 行，按 036 先例重建表）：
  `release_state` 增加 `checked`＝本轮已检查、不参与发布；逐列搬移既有数据。
- `src/server/crawl/gates.js:17-20` 新增 `recordChecked`（唯一写入口仍是
  `repository.recordWork`）。
- `src/server/crawl/engine.js:86-95` 先判定 `revisited && hasSuccessfulPairReceipt`：
  成立走 `recordChecked` 并早退（不配对、不发布）；不成立仍走 `submitCandidate`。
  检查数仍来自本轮登记行（`counters.js:72-76`），旧作不会消失于检查数。

证据：

- `tests/integration/crawl/136-y-recheck-count.test.mjs:12` 第二轮 `checked=1`、`retained=0`、
  `done='finished'`，且 `releaseSet(second.round_id)` 为空。
- `tests/integration/crawl/136-y-recheck-count.test.mjs:58` 同一作品两轮：首轮发布 1 件，
  第二轮发布集合为空、登记行 `release_state='checked'`。
- `tests/integration/crawl/199-valid-detail.test.mjs:40` 第二轮仍计 `checked=1`、
  `retained=0`、`validDetail=0`，登记行为 `checked`。
- `tests/integration/crawl/gates-flow.test.js:31` 重扫轮仍把旧作与新作都计入检查事实，
  但只发布本轮新作；跨轮已发布集合去重后两件作品均可见。

## F-09 · PF-116/GM-137 · 宿主助手恢复后不得沿用替代排序

根因：`name-order.js` 把“宿主失败后的进程内替代序”与“宿主成功序”缓存在同一个
`last` 快照里，宿主恢复后同实例同名称仍返回故障时的排序。

改法：

- `src/server/artist-panel/name-order.js:77-101` 只有宿主成功结果保留缓存；替代序解析后
  清除该快照，下一次同名读取重新尝试宿主助手。降级排序仍返回给当前请求，读取面不会 500。

证据：

- `tests/unit/b12/832-name-order-host-fallback.test.mjs:6` 宿主不可用时排名仍完整唯一。
- `tests/unit/b12/832-name-order-host-fallback.test.mjs:22` 空 `PATH` 首读降级；恢复 `PATH`
  后同一实例对 `['A2','A02','A10']` 返回 `[1,0,2]`，与新实例同口径，不再沿用 `[0,1,2]`。

## F-10 · seq 211 · 成果词汇迁移后的验收锚点

`PIXIV_KPI_LABELS` 已迁至 `src/web/dashboard/pixiv-kpi-labels.js:3`，仅由
`PixivKpiCards.vue:30,100` 消费；原锚点 `source-labels.js:105` 已不存在。三个载体同步为：

- `artifacts/B04/fill.json:188`（seq 211）
- `artifacts/B04/rule-table.md:38`（由 `node tools/export-batch-table.mjs B04` 再生）
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:212`

同时修正 F-04 指出的 seq 136 旧锚点：`counters.js:33（withValidDetail）` 改为
`counters.js:72-76（metricsFor checked/retained）`，并补 `engine.js:86-95`、
`gates.js:17-20`。三处载体对 seq 135/136/137/139/140/142/203/211 八行的
`loc/plan/ev/status` 逐字段一致（脚本比对 8/8 全等）。

## 红 → 绿

红态复现（把本轮五处代码修复临时回退，测试文件保持当前版本）：

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/135-y-resume-boundary.test.mjs tests/integration/crawl/136-y-recheck-count.test.mjs tests/integration/crawl/137-pixiv-partial-observation.test.mjs tests/integration/crawl/203-page-info-fetcher.test.mjs tests/integration/platform/adapters.test.js tests/unit/b12/832-name-order-host-fallback.test.mjs
# tests 23 / pass 16 / fail 7
not ok 2  135 Y 整账号目录按原件 page 分页取全
not ok 4  136 Y 第二轮复查同一作品
not ok 5  136 第二轮复查经发布候选写入口会改变发布集合
not ok 8  137 端口分配失败未发请求
not ok 12 203 基本详情缺页总数
not ok 13 §11 行 7：Y 正向协议
not ok 23 832 宿主助手恢复后同一实例不得沿用替代排序
```

全文：`artifacts/closing-30/rem-r2-red.log`。
改动的 `tests/integration/crawl/135-source-progress-facts.test.mjs` 是直注失败事实的既有
用例（本轮补 `listReached: true`），其前后两态均通过，随 crawl 域批次复核（见门禁表）。
F-01 的“后续页协议不兼容”在合并回退时被第一页重复掩盖，单独保留 `page` 修复、只回退
成功空页分支后复现：

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/135-y-resume-boundary.test.mjs
# tests 3 / pass 2 / fail 1
not ok 3 135 Y 目录后续页协议不兼容：不得把部分页写成遍历结束
```

全文：`artifacts/closing-30/rem-r2-red-f01b.log`。恢复修复后同一组：

```text
# tests 23 / pass 23 / fail 0
```

全文：`artifacts/closing-30/rem-r2-green.log`。
该绿态日志在最终代码上重跑（23/23，`duration_ms 19857.3926`）。

## 门禁实测

| 门禁 | 实际输出 |
| --- | --- |
| 全量串行 `node --test --test-concurrency=1 --test-reporter=tap` | `tests 2952 / pass 2951 / fail 0 / skipped 1`，`duration_ms 958729.5252`，退出 0；全文 `artifacts/closing-30/rem-r2-full-tap.log`（在最终代码上重跑：日志写入 11:38，`src/`、`tests/` 最后一次改动为 11:17:36） |
| crawl 域（unit+integration 显式枚举） | `tests 234 / pass 234 / fail 0` |
| backup/waterfall/import/similarity/artist-panel/platform/b12/web/import/db | `tests 876 / pass 876 / fail 0` |
| 单文件体积（受限代码后缀） | `CODE_COUNT=0 MAX=19926 CODE_FILES=1523` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0，290 已实现 / 24 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2079`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0，102 文件 / 536 G / 572 nonG，ZIP 已对照 |

`tools/export-contract.mjs --seqs 135-142,203,211`：`modules=506 state=29`，
`missing seq: 138,140,141,142`（与首轮相同：这些 seq 无独立文件名前缀，由 137/139
组合用例承载）。本次运行按工具默认输出重生成
`artifacts/B05/m5/build/contract-snapshot.json`；未手改该文件。

## 未做与注意

- F-05 至 F-08 未改动；其首轮浏览器证据仍见 `artifacts/closing-30/review-r2.md`。
- 未提交 git（按派单）。
- `artifacts/B05/m5/build/contract-snapshot.json` 为 `export-contract.mjs` 的默认输出，
  本轮运行已按当前代码重生成；若审核要求最小候选，可按工具重跑覆盖。

## 五项表态（逐条）

| 最高要求 | 本轮结论 |
| --- | --- |
| 1 功能完整 | 成立。F-01、F-02、F-03、F-04、F-09 均有可运行用例（红态可复现、绿态通过）；F-10 三个载体锚点已同步。seq 135/136/137/139/140/142/203/211 的落点与证据见上。 |
| 2 模块化 | 成立。改动落在既有职责：适配器（分页协议）、记录获取器（页事实/观测事实）、事实写入、引擎编排、门槛登记、排序器；依赖仍经导出函数与注入参数。未新增 `extends`，未新增未登记状态持有者；`panel-name-order` 仍为原登记持有者。单文件 0 件超限。 |
| 3 禁止补丁套补丁 | 成立。分页协议回到原件唯一口径 `page`；`checked` 与 `candidate` 是同一 `release_state` 状态机的两个互斥事实态，未加旁路或兼容层；发布集合仍只经 `applySimilarity` 唯一入口。 |
| 4 禁止给不存在的东西加判定、校验 | 成立。`listReached` 只由真实 `tried` 记录产生；缺 `pageCount` 时总页数为 `null`，不补数；`recordChecked` 有真实调用方（engine 复查早退）。未新增无调用方导出、不可达分支或未来回退。 |
| 5 良好修改空间 | 成立。检查事实与发布候选各用一个状态表示；页总数只有一个来源（基本详情）；名称顺序只有宿主成功结果可缓存，替代序不落盘、不长期保留。 |
