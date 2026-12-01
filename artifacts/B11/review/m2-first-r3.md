FIRST_REVIEW_R3: FAIL/3

# B11 M2 一审 r3（增量：F-01／F-02 覆盖 + 1107 归属）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的三条（F-01、F-02、F-03 归属）＋ Z4 纪律；不重判已放行项。
- 输入核对：`artifacts/B11/review/m2-second.md` 判 `SECOND_REVIEW_FULL: FAIL/3`；`artifacts/B11/m2-red-fix-r2.md` 首行 `B11_M2_RED_FIX_R2: PASS`、末行 `closed=2/2 missing=0`。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=6dc13d4fad7fbd51067e6ea3213e2e1c654a9dd42747c98c2b7e51b4de6757ad`（与整改报告一致）。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Z1 F-01 | **FAIL/1** | 1039／1080 的「标签写入」由用例自己调 `applyTagsFromVisit` 完成；删掉该行后同一用例变红（`null` vs `['after']`），生产抓取链并未写标签 |
| Z2 F-02 | **FAIL/1** | 新增断言只覆盖 `POST /api/crawl/rescan` 服务半区；`src/web` 无任何 rescan 发起方，用户入口仍缺席，1107 行也未登记 B04 625 这条去向 |
| Z3 F-03 归属 | **FAIL/1** | 缺口在 `backfill.js`，其规则属 B02（GM-012/209/309/310/311 未实现）与 B03（GM-010/130 待依赖 @B04/@B05）；B06 76 条全是下载与缓存，无账号范围规则 |
| Z4 纪律 | PASS | 仅 3 份用例变动、`src/` mtime 仍为 11-28 20:05；`missing=0`；三份 5045／4887／4382 B；`CODE_COUNT=0` |

## 1. Z1 F-01：标签写入断言是「用例自写自证」

整改新增的位置：

- `tests/unit/b11/1039-no-work-title.test.mjs:87`：`assert.equal(metadata.applyTagsFromVisit({...}).applied, true)` —— **用例自己执行写入**。
- `tests/unit/b11/1080-no-title-sync.test.mjs:86`：同一写法。
- 随后 `1039:91`／`1080:90` 断言 `work_meta.tags_json` 为 `['after']`。

决定性验证（副本落 `D:/tmp/b11-r3/1039-nomanual.mjs`，仅删 `:87` 一行，其余原样、导入改为绝对路径）：

```text
removing line 87 : assert.equal(metadata.applyTagsFromVisit({ workId, source: 'Y', tags: observed.works[0].tags }).applied, true);

$ node --test --test-concurrency=1 --test-reporter=tap D:/tmp/b11-r3/1039-nomanual.mjs
not ok 1 - B11-seq1039 作品面无标题字段与标题页面，标签经真实抓取链同步落库
  error: |-
    再次抓取把标签同步到 work_meta
    + actual - expected
    + null
    - [ 'after' ]
  stack: 1039-nomanual.mjs:90:10
# tests 1 / # pass 0 / # fail 1
```

即：第二次真实抓取任务跑完后 `work_meta` 仍为 `null`，标签是**用例自己**写进去的。生产侧同样无调用方：

```text
$ rg -n "applyTagsFromVisit|applyVisit" src
src/server/platform/works/metadata.js:26  function applyVisit(…)
src/server/platform/works/metadata.js:46  function applyTagsFromVisit(…)
src/server/platform/works/metadata.js:59  applyVisit(…)
src/server/platform/works/metadata.js:63  return { tagsOf, applyVisit, applyTagsFromVisit };
```

供方账目已明写同一结论：`artifacts/B02/fill.json` 的 `604/609/610/611` 四条均为 `未实现`，原文「`applyTagsFromVisit` 全仓 0 生产调用方……生产再访问链 refresh→fetchIllustRecords→admission 无标签更新调用」。

因此：

- 用例名与整改报告所称「经真实适配器、真实记录转换、真实抓取引擎、真库 `work_meta` 同步」不成立——真实链路只走到「取数→准入」，写入是夹具补的。
- 1039（G12「Q209 仅就标签和其他实际存在的元数据同步生效」）与 1080（RUN-14「标签及现有真实元数据正常更新」）的乙段（正向行为）没有生产调用链，按 `ledger/BATCH_PLAN.md:216-219` 不得判「已实现」。当前 `artifacts/B11/fill.json` 两行仍为「已实现」。

缺席断言（`1039:10-41`、`1080:11-39`）本身成立且与写入断言并存，这一点整改做到了；但「写入」这一半是假证据。**F-01 未闭合。**

## 2. Z2 F-02：只证明了服务半区，用户入口仍缺席

新增断言（`tests/unit/b11/1107-no-manual-supplement.test.mjs`）确实观测真实出面：`createCrawlRoutes` + `createHandler` 起真实 HTTP 服务、真库 `rescan_queue`，`:56` 断言 200、`:65` 断言未管理画师 400、`:71` 断言取消旁路 404。与「单画师补源已取消」的 `:10-14` 并存，互不替代。

但 F-02 的原义是**用户入口**（S13「手动历史全量重扫继续保留」；GM-219「画师列表右键菜单提供全量重扫入口，执行前确认」）：

```text
$ rg -n "全量重扫|重扫|rescan" src/web
src/web/artist-panel/RowStatus.vue:26-33   （仅状态文案映射：queued/scanning/retrying/failed/retry_failed）
```

`src/web` 无任何 rescan 发起方；`artifacts/B04/fill.json` 的 `625` 为 `未实现`，证据写明「Grep『rescan／右键／contextmenu』src/web → 无 rescan 发起方……本批欠账 未实现（右键菜单与确认 UI）」。所以 `:56` 的断言文案「用户可经 POST 入口触发历史全量重扫」是过度声明：用户在产品里没有可点的入口，POST 只是服务端接口。

同时 `artifacts/B11/fill.json` 的 `1107` 行 `depends` 只有 `["@B06"]`，未登记 B04 625 这条既有去向；按 `BATCH_PLAN.md:210-212`「待依赖须写明依赖批次与依赖点」，该行缺一个依赖点。并且账号范围段属正向行为（乙），本批无生产调用链，按 `BATCH_PLAN.md:219` 不满足「待依赖」的 (b) 条件，只能判「未实现」。

**F-02 未闭合**（服务半区已覆盖，用户入口与账目去向仍缺）。

## 3. Z3 F-03：`@B06` 归属不成立

缺口本身真实存在，先确认落点：

```text
src/server/platform/works/backfill.js:102-127
:102  async function fetchAccountRecords(platform, targetUid, authUid) {
:108/:111  P 分支使用 targetUid（fetchProfileAll / fetchIllustRecords）
:115  const res = await client.fetchPosts({});   // Y/D 分支丢弃 targetUid

src/server/crawl/engine.js:117,137
:117  const accounts = accountsOf(task.artist_id);
:137  const records = await stage('crawl', () => fetchRecordsFor(accounts[a]));
```

引擎已把账号逐个传入，供方 `backfill.js:115` 未用。问题在 `platform/works`。

批次归属：

```text
ledger/BATCH_PLAN.md:40  | 6 | B06 | 下载与缓存 | 76 | M04 13 + GM_F08 32 + GM_F12 15 + GM_F09 11 + DOMAIN 2 + GENERAL 3 |
$ node -e "…filter ',B06,' …"
B06 rows 76
(no account-scope rules in B06)

ledger/BATCH_PLAN.csv：
543,GM-010,…,B03      551,GM-130,…,B03
594,GM-012,…,B02      604,GM-209,…,B02   609/610/611 (GM-309/310/311),…,B02
```

- `GM-010`／`GM-130`（绑定账号纳入抓取范围）属 **B03**，B03 账目判「待依赖 @B04/@B05」；
- `GM-012`／`GM-209`／`GM-309`／`GM-310`／`GM-311` 属 **B02**，B02 账目四条均为「未实现」；
- B06 的 76 条是下载与缓存（M04／GM_F08／GM_F12／GM_F09），不含任何账号范围规则。

SCHEDULE 中唯一的 `@B06` 账号项是 `ledger/SCHEDULE.md:267` 的 `DPY-ACCOUNT-PROVIDER-01`（`dpy/computation.js#accountBoundaryOf` 逐账号 DPY 历史供方），属 DPY 历史子系统，不是 `backfill.js#fetchPosts` 的抓取取数范围。B06 交付账 76 行无任何账号条目（`account-mentions 0`）；`artifacts/B06/m2/contract-snapshot.json` 里出现的 `backfill.js` 只是归属索引，不是交付项。

`fill.json` 的依赖点也只写「@B06」，未指名任何 B06 规则或 seq。**归属不成立**：应指向 B02（GM-012/209/309/310/311）或 B12 全产品回扫，并按 §6.1 判「未实现」而非「待依赖」。

## 4. Z4 纪律

```text
$ node D:/tmp/b05-fp.cjs
FILE=1240 BYTES=88365 SHA=6dc13d4fad7fbd51067e6ea3213e2e1c654a9dd42747c98c2b7e51b4de6757ad

$ Get-ChildItem src,tests -Recurse -File | ? { $_.LastWriteTime -gt '2026-11-29 12:30' }
12:46:51  5045  tests/unit/b11/1039-no-work-title.test.mjs
12:46:37  4887  tests/unit/b11/1080-no-title-sync.test.mjs
12:45:30  4382  tests/unit/b11/1107-no-manual-supplement.test.mjs

$ node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-r3-contract.json
SNAPSHOT modules=434 seq=227/6 missing=0 state=19
```

- 仅三份 `tests/**` 变动；`src/` 最新 mtime 仍为 2026-11-28 20:05；文件总数 1240 未变。
- 三份用例均 ≤ 20000 B；`src,tests` 超限计数 `CODE_COUNT=0`。
- 定向复跑：三份 `# tests 3 / # pass 3 / # fail 0`；b11 全部 `# tests 17 / # pass 17 / # fail 0`。
- 未提交、未接生产、验证产物落 `D:/tmp`。**Z4 PASS。**

## 5. WARNING

- **W-01 断言命名与事实不符**：`1039` 用例名「标签经真实抓取链同步落库」、`1107:56` 文案「用户可经 POST 入口触发」均超出实际观测面，建议改名或改为「metadata 域可写入」／「服务端入队可用」。
- **W-02 账目转义残留**：`artifacts/B11/fill.json` 的 1107 `plan` 含 `\\backfill.js`、`\\fetchPosts({})`（解析后带反斜杠），属录入瑕疵。
- **W-03 依赖手工写入的断言**：F-01 若将来接线，`1039:87`／`1080:86` 的手工调用应删除，改为只跑引擎后读库；否则接线后也测不出回归。
- **W-04 404 断言偏弱**：`1107:71` 对未注册路径断言 404，只能证明该路径名未注册，不能覆盖其他命名（如 `/api/crawl/rescan/abort`）的取消旁路；如要拦「无取消入口」，宜对候选命名集合断言。
- **W-05 服务半区与 B04 625 重复**：B04 的 `tests/integration/crawl/rescan-queue.test.js` 已覆盖入队落账；本轮新增 HTTP 层断言是增量而非第二权威，建议在 1107 行注明二者关系，避免后续误判重复实现。

## 6. 结论

三处均未闭合：F-01 的标签写入是夹具自证，生产链仍无调用方（B02 已记 604/609/610/611 未实现）；F-02 只补了服务半区，用户入口仍缺席且 1107 行未登记 B04 625；F-03 归属的 `@B06` 与 B06 的 76 条下载缓存规则不符，缺口实属 B02／B03。纪律面（Z4）通过。建议：1039／1080／1107 三行按 §6.1 改判「未实现」并写明去向（B02 604/609/610/611、B04 625、B02 账号范围），再另起 r4 复核。

B11_M2_FIRST_R3: PASS 1 / FAIL 3
