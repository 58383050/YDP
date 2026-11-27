# B05 M5 r11 修复报告：listReleased 去重键投影错位

日期：2026-11-21　范围：`src/server/waterfall/repository.js`（唯一改动文件）

## 0. 结论

- 根因确认：`gates.releaseSet()` 出料是 `crawl_work` **存储行（下划线列）**，`listReleased()`
  却按驼峰 `row.workId` 去重 → 键恒 `undefined` → 每批只留第一条。
- 同源错位共 4 处，全部在同一文件内按「存储行只能用下划线读、接口对象只能用驼峰读」修正：
  ① `listReleased()` 先投影再去重（并携带轮次身份）；② `cardsOf()` 去掉二次投影；
  ③ `cardOf()` 的标签读面 `meta.tagsJson` → `meta.tags_json`（否则标签恒空、黑名单谓词失效）；
  ④ `recoveryOf()` 的 `releasedRound.startedAt` → `started_at`（否则 SQL 绑 `undefined`，`?strict=strict` 恒 500）。
- 文件 14000 B（≤20000），SHA-256 `2B11B415A33B253DB4968330383AA94868168AC0ECE74314D712E72D0B7003E5`。
- 结果：`view.test.js` 15/15 绿；两个 683 用例 5/5、4/4；全量 1193 项 → 1190 pass / 2 fail / 1 skip，
  两条 fail 修前即红、与本单无关（证据见 §5）。

## ① 修前红清单（`view.test.js`）

命令：`node --test tests/integration/waterfall/view.test.js`
实测：`ℹ tests 15 / ℹ pass 5 / ℹ fail 10`。

> 派单写「22 条红」；本机实测该文件失败用例为 **10 条**（其余同症条目在
> `tests/integration/waterfall/routes.test.js` 的 696 等文件里，见 §5 备注）。

| # | 失败用例 | 错误首行 + actual/expected |
|---|---|---|
| 1 | `642 posted_at 写入链` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 1700000100000 ]` expected `[ 1700000100000, 1700000200000 ]` |
| 2 | `667 生产调用链` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 2 ]` expected `[ 1, 3, 2 ]` |
| 3 | `112 筛后逻辑分页边界` | `AssertionError: Expected values to be strictly equal:` actual `1` expected `40` |
| 4 | `114 超大页归末页原子提交` | `AssertionError: Expected values to be strictly deep-equal:` actual `{ ok: true, page: 1, count: 1 }` expected `{ ok: true, page: 2, count: 5 }` |
| 5 | `115 冻结与刷新替换` | `AssertionError: Expected values to be strictly equal:` actual `1` expected `2` |
| 6 | `4 黑名单经 ui_pref 生效（不删数据）` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 1 ]` expected `[ 2 ]` |
| 7 | `650 后台更新保位` | `AssertionError: Expected values to be strictly equal:` actual `1` expected `2` |
| 8 | `R02 展示来源取值消费可用来源行（失效行不污染日期/ID）` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 1 ]` expected `[ 1, 2 ]` |
| 9 | `672 普通批次更新保位（整轮重排例外随 688/M5）` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 1 ]` expected `[ 2, 1 ]` |
| 10 | `666 平台内ID序（入库顺序与平台ID序相反）` | `AssertionError: Expected values to be strictly deep-equal:` actual `[ 1 ]` expected `[ 2, 1 ]` |

附：`node --test tests/integration/waterfall/routes.test.js` 修前 0/2 pass，其中
`696 资源管理器定位` 报 `actual: 404, expected: 200`（同一「只剩一条」症状，本单已转绿）。

## ② 改动 diff

`src/server/waterfall/repository.js` 未入库（`src/server/waterfall/` 整目录 untracked），
故以「修前副本 vs 修后文件」出 diff；左侧路径为 `%TEMP%\repository-r11-before.js`。

```diff
@@ -15,11 +15,15 @@ export function createWaterfallRepository({ db, gates, roundIds, libraryRepo, pr
   const availabilityRepo = availability ?? createAvailability(db);
   const metadataRepo = metadata ?? createMetadata(db, { priority });
   // 已合法发布集合（跨轮去重；只读，不复制「已发布」标志——§4）。
+  // gates.releaseSet 出料＝crawl_work 存储行（下划线列），先去重键前投影成 camelCase，
+  // 否则 row.workId 恒为 undefined、跨轮去重退化为「只留第一条」（消费方读的是 camel 键）。
   function listReleased() {
     const seen = new Set();
     const rows = [];
     for (const roundId of roundIds()) {
-      for (const row of gates.releaseSet(roundId)) {
+      for (const raw of gates.releaseSet(roundId)) {
+        // 轮次身份即本层循环轮次（releaseSet(roundId) 已按 round_id 过滤），不另读存储列。
+        const row = { ...crawlRowOf(raw), roundId };
         if (seen.has(row.workId)) continue;
         seen.add(row.workId);
         rows.push(row);
       }
     }
@@ -83,7 +87,8 @@
     const meta = metadataRepo.getMeta(workId);
     // 缺失（该作品无标签记录）＝空集；已有值必为 JSON.stringify 产物（work_meta 唯一写者
     // = platform/works/metadata.js），读面不解析失败回空（第 4 项：不重复校验上游不变量）。
-    const tags = meta?.tagsJson ? JSON.parse(meta.tagsJson) : [];
+    // getMeta 出料＝work_meta 存储行（下划线列），键名不得按驼峰读。
+    const tags = meta?.tags_json ? JSON.parse(meta.tags_json) : [];
@@ -153,7 +158,6 @@
   function cardsOf(artistId) {
     const files = libraryRepo.listFiles(artistId);
     return listReleased()
-      .map(crawlRowOf)
       .filter((row) => row.artistId === artistId)
       .flatMap((row) => cardOf(row, new Map([[artistId, files]])));
   }
@@ -191,7 +195,8 @@
     const releasedRound = crawlRepo.getRound(row.roundId);
     if (!releasedRound || !['full-rescan', 'mixed'].includes(releasedRound.kind)) return false;
-    const earlier = crawlRepo.recoveryRoundsForArtist(row.artistId, { beforeStartedAt: releasedRound.startedAt });
+    // getRound 出料＝crawl_round 存储行（下划线列）。
+    const earlier = crawlRepo.recoveryRoundsForArtist(row.artistId, { beforeStartedAt: releasedRound.started_at });
```

第 3、4 处不是顺手改：`cardOf()` 与 `recoveryOf()` 都是 `listReleased()` 的消费方，且都按驼峰读存储行
（派单第 3 条要求的正是这一类）。实测证据：

- 只改 ①② 时 `4 黑名单经 ui_pref 生效` 由「actual `[ 1 ]`」变为「actual `[ 1, 2 ]` expected `[ 2 ]`」——
  标签恒空使 `applyBlacklist` 形同失效；
- 只改 ①② 时 `756` 返回 `500 !== 200`，响应体 `{"error":"Provided value cannot be bound to SQLite parameter 1."}`
  ——`started_at` 以 `undefined` 入 SQL。

## ③ 修后 `view.test.js`

命令：`node --test tests/integration/waterfall/view.test.js`

```
✔ 666 平台内ID序（入库顺序与平台ID序相反） (153.5481ms)
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6184.518
```

## ④ 两个 683 用例

`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js`

```
✔ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取 (154.7161ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js`

```
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found (151.2365ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

> 注：`683-admitted-pages-identity` 的「唯一解包点」用例会把 `crawlRowOf` 的下划线读取计数钉死为
> `{ artist_id: 1, work_id: 1 }`，因此轮次身份取自 `listReleased()` 的循环变量 `roundId`，
> 不读 `raw.round_id`、也不在 `crawlRowOf` 里加第四键——零下划线回读。

## ⑤ 全量 `node --test`

命令：`node --test`

```
ℹ tests 1193
ℹ suites 0
ℹ pass 1190
ℹ fail 2
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 36188.5568
```

剩余 2 条（逐条给归属判断）：

| 用例 | 错误首行 | 归属 |
|---|---|---|
| `tests/integration/waterfall/routes.test.js:55` `M1 端点：GET /api/waterfall、GET /page、POST /refresh` | `AssertionError: Expected values to be strictly deep-equal:` 实际键集多出 `strict`（`actual: [..., 'strict', ...]` / `expected: [...]`） | 载荷新增 `strict` 出自 `src/server/waterfall/snapshot.js:30`（seq 648 模式持久化），M1 端点的形状断言未同步；与 `listReleased()` 无关 |
| `tests/unit/platform/works-metadata.test.js:94` `613 (1)(2)(4) 标签侧永久失效…` | `AssertionError: Expected values to be strictly deep-equal:` 实际导出 `['applyTagsFromVisit','applyVisit','getMeta']` / 期望 `['applyTagsFromVisit','applyVisit']` | `getMeta` 由 `src/server/platform/works/metadata.js:12` 导出（且本单正需要它）；导出面断言未同步，与 `listReleased()` 无关 |

归属证据：把本文件临时退回修前版本后重跑同一对用例，**同样这 2 条红**（`routes.test.js` 当时还多一条
`696 资源管理器定位` 404，本单修好后转绿），随后按修后副本还原，SHA-256 复核为
`2B11B415A33B253DB4968330383AA94868168AC0ECE74314D712E72D0B7003E5`。

## ⑥ 两条 `rg` 结果

`rg -n "listReleased\(\)" src/server/waterfall/repository.js`

```
20:  function listReleased() {
125:    const row = listReleased().find((r) => r.workId === workId);
160:    return listReleased()
176:    const row = listReleased().find((entry) => entry.workId === workId);
194:    const row = listReleased().find((entry) => entry.workId === workId);
```

消费方逐个核对（全部 camel）：

- `:125` `previewFacts`：`r.workId` ✓，后续 `row.artistId` 传 `cardOf` ✓。
- `:160` `cardsOf`：`row.artistId` ✓，`cardOf(row, …)` 读 `row.workId/artistId` ✓。
- `:176` `postedAtOfWork`：`entry.workId` ✓。
- `:194` `recoveryOf`：`entry.workId` ✓，`row.roundId/artistId/source` ✓（`row.roundId` 现由 `listReleased()` 组装）。

`rg -n "\.map\(crawlRowOf\)" src/server/waterfall/repository.js`

```
227:        .map(crawlRowOf)
```

仅剩 `admittedPagesOf` 一处（`pendingSet` 出料仍为原始存储行，投影点保留原位）；`listReleased()` 内部
是原地投影（`crawlRowOf(raw)`），不计入 map 调用。

## ⑦ 逐条自证不违反最高要求 2—5

1. **最高要求 2（模块化）**
   - 依赖方向未变：仍只经 `gates.releaseSet`／`crawlRepo.*`／`libraryRepo` 导出面读取，未新增跨模块深引用、未读写对方内部字段。
   - 单一职责：本文件仍只承载「瀑布流读模型装配」；本次只修投影口径，未把标签判定、补回判定搬入本文件。
   - 组合优先：零 `extends`、零继承；仍是函数组合（`createWaterfallRepository(deps)`）。
   - 状态纪律：未新增任何全局/模块级可变状态（`seen`/`rows` 均为函数内局部）。
   - 单文件体积：14000 B ≤ 20000（修前 13458 B）。
2. **最高要求 3（禁止补丁套补丁）**：没有新增兼容层/旁路/覆写；`listReleased()` 仍是已发布集合的唯一入口，
   投影只此一处，`cardsOf` 的二次投影被删除而非绕过。
3. **最高要求 4（不给不存在的东西加判定）**：未新增公开面、未新增分支；`recoveryOf` 的 `started_at` 是既有字段，
   `roundId` 取自已存在的循环变量，未为「以后可能」加回退。
4. **最高要求 5（良好修改空间）**：同一事实只有一处表示——存储行→驼峰的唯一解包点仍是 `crawlRowOf`，
   `roundId` 只在 `listReleased()` 一处挂接；消费方读键口径统一为驼峰，后续新增消费方无需再判下划线。
5. **最高要求 1（功能完整）**：本单交付条目均有可运行证据——`view.test.js` 15/15、683 两文件 5/5 与 4/4、
   全量 1190 pass，剩余 2 条已点名文件、错误首行与归属；未改用例、未改其它产品文件。
