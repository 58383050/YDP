# B05 M5 整改 r10-b03 — 准入候选页身份与抓取读面（二审全量 r3 阻断 3）

日期：2026-11-21　　交付单位：代码＋用例＋本报告
改动文件（仅这 4 个）：

- `src/server/waterfall/repository.js`（13151 B）
- `src/server/similarity/admission.js`（1616 B）
- `tests/integration/waterfall/683-admitted-pages-identity.test.js`（4798 B，新建）
- `artifacts/B05/m5/build/report-r10-b03.md`（本文件）

未触碰：`src/server/main.js`、`src/server/similarity/runner.js`、`src/server/wiring/similarity.js`、`src/server/waterfall/foundation.js`。

## 1. 现状证据（改前）

改前 `src/server/waterfall/repository.js:200-219`（行号为改前文件）：

```js
function admittedPagesOf(artistId) {
  const latestRoundId = db.prepare(
    'SELECT r.id FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id WHERE t.artist_id = ? ORDER BY t.id DESC LIMIT 1',
  ).get(artistId)?.id ?? null;
  const candidateRows = latestRoundId == null ? [] : all(
    "SELECT source, work_id AS workId FROM crawl_work WHERE round_id = ? AND artist_id = ? AND release_state IN ('candidate','gate_pending')",
    latestRoundId, artistId,
  );
  ...
  return candidateRows.map((row) => ({
    workId: row.workId,
    pageKey: null,            // ← 候选行一律 null 页身份
    ...
```

两条缺陷：

1. 瀑布流仓库自写 `crawl_task JOIN crawl_round` 与 `crawl_work` 查询，并自己复刻「最新任务即当前抓取轮」的判定——抓取域 `src/server/crawl/artist-round-repository.js:13` 的 `latestTaskRoundForArtist` 已是等价导出，`src/server/crawl/gates.js:54` 的 `pendingSet` 已是「candidate＋gate_pending」的等价导出。
2. 候选行页身份恒 `null`：P 源 `p0`／`p1` 两页被压成**一个** null 身份。

实测（改前代码 + 本单新增用例，真库夹具 `_waterfall-fixture.js` 播种 P 源两页）：

```
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null
    actual: [ null ]
    expected: [ 'p0', 'p1' ]
✖ 683 候选作品无页事实：身份不可得 → 准入 ok:false，不回落单页 null 成功
    actual: [ { workId: 1, pageKey: null, postedAt: null, source: 'P' } ]
    expected: null
✖ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null
    actual: [ null, 'p0', 'p1' ]
    expected: [ 'p0', 'p1' ]
ℹ tests 3 / pass 0 / fail 3
```

即：必要对只剩 `peerPageKey: null`，而准入仍返回 `{"ok":true}`——身份已丢，@B06 封面门控无法恢复必要对。

## 2. 改法

### 2.1 当前抓取轮与候选行只走抓取域导出接口

`src/server/waterfall/repository.js:213-217`：

```js
function admittedPagesOf(artistId) {
  const latestRoundId = crawlRepo.latestTaskRoundForArtist(artistId);
  const candidateRows = latestRoundId == null
    ? []
    : gates.pendingSet(latestRoundId).filter((row) => row.artist_id === artistId);
```

- 「最新任务即当前轮」= `crawlRepo.latestTaskRoundForArtist`（抓取域导出，唯一判定点）。
- 「待发布＝candidate＋gate_pending」= `gates.pendingSet`（抓取域导出，唯一判定点）。
- 瀑布流层不再出现抓取域表名与状态字面量：本文件的 `admittedPagesOf` 内 0 条抓取域 SQL。

### 2.2 页身份按真实读面逐页产出，并与已发布卡片共用同一推导点

`src/server/waterfall/repository.js:52-63`（抽出既有逻辑，不新增第二套算法）：

```js
function versionRowsOf(workId) {
  return all(
    'SELECT resolution, page_key AS pageKey FROM work_version WHERE work_id = ? ORDER BY id',
    workId,
  );
}

function pageKeysOf(versionRows) {
  return [...new Set(versionRows.map((v) => v.pageKey))];
}
```

`cardOf`（已发布卡片）改调同一对函数（`repository.js:68`、`:78`），候选分支也调它们（`repository.js:227`）——页身份算法全文件只有一份。

候选分支（`repository.js:223-233`）：

```js
for (const row of candidateRows) {
  const named = pageKeysOf(versionRowsOf(row.work_id)).filter((pageKey) => pageKey != null);
  if (row.source === 'P' && named.length === 0) return null;
  const postedAt = sourcesOf(row.work_id).find((s) => s.source === row.source)?.postedAt ?? null;
  for (const pageKey of named.length > 0 ? named : [null]) {
    add({ workId: row.work_id, pageKey, postedAt, source: row.source });
  }
}
```

语义逐条：

- 同一作品一页内 → 一个身份（`pageKeysOf` 已 distinct）。
- 跨多页 → 每页各自身份（P 源 `p0`／`p1` → 两条）。
- 已发布卡片与候选行同作品同页 → 同一 `workId|pageKey` 键合并，不重复也不压成 null（`identities` Map，`repository.js:218-222`）。
- Y/D 单图帖本就 `page_key=NULL`，其单页身份就是 null（一页一卡，不压缩成「无身份」）。
- P 源无任何具名页（取页失败、页事实待定）→ 身份不可得，`return null`；不拿待定行冒充单页。

### 2.3 身份不可得时报失败，不报成功

`src/server/similarity/admission.js:28-30`（`similarity()` 内；`warmAdmitted` 同口径见 `:21-22`）：

```js
const pages = admittedPagesOf(artistId);
// 页身份不可得（读面未就绪）不得当成「空页集」跑出成功：沿用既有失败语义返回 false。
if (pages == null) return { ok: false };
```

`warmAdmitted`（`admission.js:20-24`）在 `pages == null` 时早退，不遍历 null。失败语义沿用既有 `{ ok: false }`，未新增状态值、未新增错误类型。

## 3. 红态（先写用例，跑出红）

用例文件 `tests/integration/waterfall/683-admitted-pages-identity.test.js`，真库夹具（`migrate` 全量到 016）播种 P 源两页：

- `env.seed.work({ source: 'P', sourcePid: '7001', postedAt: 100, pages: 2 })` → `work_version` 两行 `p0`／`p1`
- `env.crawlRepo.createTask(...)` + `env.crawlRepo.recordWork({ releaseState: 'candidate' })` → 候选行
- 断言：`admittedPagesOf` 的 `pageKey` 集合 ＝ `['p0','p1']`；`similarity({workId})` 的必要对 ＝ `[['p0','p1']]`（两端具名）

在改前实现上实测（命令 + 实际输出；当时用例文件是 3 条，随后补上「Y 源单图帖」第 4 条）：

```
PS> node --test tests/integration/waterfall/683-admitted-pages-identity.test.js
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null (147.4673ms)
✖ 683 候选作品无页事实：身份不可得 → 准入 ok:false，不回落单页 null 成功 (117.7615ms)
✖ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (142.1336ms)
ℹ tests 3
ℹ pass 0
ℹ fail 3
    actual: [ null ]
    expected: [ 'p0', 'p1' ]
    actual: [ { workId: 1, pageKey: null, postedAt: null, source: 'P' } ]
    expected: null
    actual: [ null, 'p0', 'p1' ]
    expected: [ 'p0', 'p1' ]
```

红态可复现，且红因就是本单两条缺陷（页身份被压成 null、身份不可得仍报成功）。

## 4. 绿态

```
PS> node --test tests/integration/waterfall/683-admitted-pages-identity.test.js
✔ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null (143.0506ms)
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功 (126.9411ms)
✔ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失 (139.9064ms)
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (141.7859ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

全量（末四行口径：`fail 0`）：

```
PS> node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1094
ℹ suites 0
ℹ pass 1093
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

gate：

```
PS> node tools/verify-batch-plan.mjs   → PASS V1–V7
PS> node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PS> node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
PS> node tools/verify-readers.mjs      → PASS ZERO-READER keys=1094
PS> Get-ChildItem src,tests -Recurse -File -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html | Where-Object { $_.Length -gt 20000 } | Measure-Object
→ count=0
```

**本单 4 个文件体积**：`repository.js` 13151 B、`admission.js` 1616 B、`683-admitted-pages-identity.test.js` 4798 B、本报告——全部 < 20000 B。

**全仓 size 机检（08:52:10 实测 `count=0`）**：本单施工期间并行单曾产出 `src/web/waterfall/WaterfallPage.vue`（08:32:50 为 20436 B），当时全仓 count=1。该文件不在本单可写范围，本单未越界修改；并行单随后自行按功能边界拆分，08:52:10 复测该文件已不在超限集合内，全仓 `count=0` 成立。

## 5. 变异红（页身份改回 null / 删接线 → 同用例红）

**变异 M1**：把 `repository.js:231` 的 `pageKey` 改成字面量 `null`（其余不变），实测：

```
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null (244.8824ms)
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功 (218.1763ms)
✔ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失 (205.6227ms)
✖ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (225.3313ms)
ℹ tests 4
ℹ pass 2
ℹ fail 2
    actual: [ null ]
    expected: [ 'p0', 'p1' ]
    actual: [ null, 'p0', 'p1' ]
    expected: [ 'p0', 'p1' ]
```

**变异 M2**：删掉真实读面接线——把 `repository.js:214` 的 `crawlRepo.latestTaskRoundForArtist(artistId)` 换成字面量 `null`，实测：

```
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null (155.1351ms)
✖ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功 (142.8539ms)
✖ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失 (137.7285ms)
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (161.4526ms)
ℹ tests 4
ℹ pass 1
ℹ fail 3
    actual: [],
    expected: [ 'p0', 'p1' ]
    actual: [],
    expected: null
```

两次变异各自单独跑、跑完立即还原（`repository.js` 复原后复跑 `tests 4 / pass 4 / fail 0`）。M1 未翻红的 2 条分别是「身份不可得→false」与「Y 源单图帖」——它们断言的是**别的事实**（失败语义、单页身份合法性），页身份被压成 null 时这两条本就该绿；M2 未翻红的 1 条只断言已发布卡片，不依赖候选接线，故仍绿。这正是四条用例各管一件事的独立断言。

## 6. `rg -n "crawl_task|crawl_round|crawl_work" src/server/waterfall/` 逐条解释

```
src/server/waterfall/repository.js:143:  // 作品归属画师（crawl_work 既有事实唯一读面）：不限发布状态——候选阶段的作品尚未进发布集合，
src/server/waterfall/repository.js:144:  // 但 crawl_work 行登记时已带 artist_id。本层不写抓取域表查询、不复刻「取最早一行」的排序，
src/server/waterfall/repository.js:181:  // 有 crawl_task 登记、started_at 早于 R.started_at 的全部更早轮次集合。
src/server/waterfall/repository.js:182:  // true 的充要条件三条同时成立：①E 中至少一轮该作品确有被尝试（crawl_work 行）且无成功回执；
src/server/waterfall/snapshot.js:2:// 冻结视图是会话内存态（viewId＋version），不落表（§4），与 crawl_round_stat.snapshot_json
```

逐条：

| 行 | 性质 | 说明 |
|---|---|---|
| `repository.js:143-144` | **注释** | `artistOf` 的说明文字。`artistOf` 已改走抓取域导出 `crawlRepo.artistOfWork`（`repository.js:146-148`，`crawl/artist-round-repository.js:20`），查询本体已搬入抓取域，瀑布流层不再持 SQL。 |
| `repository.js:181-182` | **注释** | `recoveryOf` 的判据说明文字，非查询。`recoveryOf` 的抓取域读取已全部经 `crawlRepo.*` 导出（`getRound`／`recoveryRoundsForArtist`／`workAttemptedInRound`／`workReleasedInRound`／`hasSuccessfulPairReceiptInRounds`），无自写表查询。 |
| `snapshot.js:2` | **注释** | 说明冻结视图不落 `crawl_round_stat`，非查询。 |

结论：`src/server/waterfall/` 内 `crawl_task`／`crawl_round`／`crawl_work` 的**查询 0 命中**——5 处命中全部是注释文字（3 行说明 + 2 行判据描述），无一处是 SQL 或表访问。本单交付面 `admittedPagesOf` 内全部改走抓取域导出接口。

## 7. 五项自证

**第 1 项 · 功能完整**：本单 3 条阻断逐条落地并带可运行证据——

1. 当前抓取轮只从抓取域导出接口取：`repository.js:214`（`latestTaskRoundForArtist`）、`:217`（`gates.pendingSet`），`rg` 在该函数内 0 命中抓取域表名。
2. 页身份逐页产出：`repository.js:223-233`，证据＝用例 `683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null`（`actual ['p0','p1']`、必要对 `[['p0','p1']]`）；跨页不压缩、同作品同页不重复由 `683 已发布与候选同作品同页` 覆盖；Y/D 单图帖不被误判由 `683 候选 Y 源单图帖` 覆盖。
3. 取不到身份不冒充成功：`admission.js:30` 返回 `{ ok: false }`，证据＝用例 `683 候选 P 源页事实待定：身份不可得 → 准入 ok:false`（`ensured.length === 0`）。
4. 反证：§5 变异红两态实测。

**第 2 项 · 模块化（重点：如何不再深引用抓取域内部表）**

- **依赖接口不依赖实现**：`admittedPagesOf` 只调两个抓取域**导出函数**——`crawlRepo.latestTaskRoundForArtist(artistId)`（`crawl/artist-round-repository.js:13`）与 `gates.pendingSet(roundId)`（`crawl/gates.js:54`，内部走 `repository.listWorksByState`）。不 import 抓取域内部路径、不读写抓取域内部字段；`crawlRepo`／`gates` 都是构造参数注入（`repository.js:10`），不是模块级单例。抓取域换表结构或换判定口径，本文件不用改。
- **单一职责**：`admittedPagesOf` 全部输出只归属「该画师已准入页身份全集」这一个问题；移走该问题，`admittedPagesOf` 整体失效，`similarity`／`warmAdmitted` 的候选识别一起失效（共灭）。新增的 `versionRowsOf`／`pageKeysOf` 只服务「页身份」这一个事实，且已发布卡片与候选行共用，未派生第二职责。
- **组合优先于继承**：未新增 `extends`；新增能力仍是函数注入。
- **状态纪律**：未新增任何模块级／全局可变状态；`identities` Map 是函数内局部量，随调用结束消失。未新增 `@state-holder` 登记需求。
- **单文件上限**：`repository.js` 13151 B、`admission.js` 1616 B、用例 4798 B，均 < 20000 B（未压缩、未生成绕过）。全仓机检 `count=0`（08:52:10 实测），详见 §4。

**第 3 项 · 禁止补丁套补丁**：没有第二套「最新轮」判定、没有第二套「待发布集合」判定、没有第二套「页身份」算法——分别复用 `latestTaskRoundForArtist`、`gates.pendingSet`、`versionRowsOf`＋`pageKeysOf`（已发布卡片同用）。原自写 SQL 被**替换**而非旁路保留；没有新增兼容层或后置迁移。

**第 4 项 · 禁止给不存在的东西加判定**：`pages == null` 分支有真实可达路径（P 源取页失败 → 页事实待定，`GM-028 seq 711`／`PF-119` 已规定该行 `page_key=NULL`），用例 `683 候选 P 源页事实待定` 实测可达；不是「为以后可能」写的回退。未新增无调用方的公开面：`versionRowsOf`／`pageKeysOf` 均为文件内函数，未导出。未对上游不变量重复校验：`page_key` 取值合法性仍由 `platform/works/admission.js` 唯一保证，本文件只读。

**第 5 项 · 必须留下良好的修改空间**：页身份算法从 `cardOf` 内联抽成 `versionRowsOf`／`pageKeysOf` 两个纯函数，候选与已发布共用——改页身份口径只改一处。「最新轮」「待发布集合」两个事实各有唯一表示（抓取域导出），本文件不再各存一份字面量。身份去重集中在 `add` 一处，后续加页级事实（如封面键）只改 `add` 的键构造，不牵动调用方。

## 8. 残留与去向（不阻断本单）

1. `recoveryOf`（`repository.js:185` 起）已全走 `crawlRepo` 导出，无自写表查询；`rg` 命中的两行是注释，不需整改。
2. **`artistOf` 已由并行单同型收口**：本单施工期间另一单把「作品→画师」搬进抓取域（`crawl/artist-round-repository.js:20` 的 `artistOfWork`），瀑布流层 `repository.js:146-148` 只剩一行转调。这与本单第 1 条缺陷是同一修法（依赖接口不依赖实现），两单在文件内已自然合并，无重复实现、无兼容层。
3. 本单期间 `src/server/wiring/similarity.js`、`src/server/waterfall/order.js` 等由并行单改写。本单未触碰这些文件；合并后全量复跑 `1094 / 1093 pass / 0 fail / 1 skipped`。
4. 全仓 size 机检已归零（08:52:10 `count=0`）；施工中一度超限的 `src/web/waterfall/WaterfallPage.vue` 由并行单自行拆分，本单未越界修改。
