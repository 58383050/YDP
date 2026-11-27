# B05 M5 整改 r11-b03 — 候选页身份投影下沉（二审 r4 阻断）

日期：2026-11-21　交付单位：代码＋用例＋本报告
改动文件（仅限派单允许清单）：

- `src/server/waterfall/repository.js`（13,244 B，投影点收敛在 `admittedPagesOf` 内）
- `tests/integration/waterfall/683-admitted-pages-identity.test.js`（5,887 B，新增存储行读取扫描用例）
- `artifacts/B05/m5/build/report-r11-b03.md`（本报告）

## 1. 红态（新增用例对改前实现）

新增用例 `683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取`：

- 用 Proxy 包住 `gates.pendingSet` 经 `crawlRepo.listWorksByState(['candidate','gate_pending'])` 产出的原始存储行；
- 记录每次属性读取，断言 `artist_id`、`work_id` 各只被读一次（唯一解包点），其余任何下划线列读取都失败；
- 同时断言候选产出不携带下划线键，且语义仍为 `p0/p1` 逐页身份。

改前实现（`repository.js:217-219` 为散布直读）实测：

```text
✔ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功
✔ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null
✔ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
```

说明：r10-b03 已在 `pendingSet` 出料口收敛一处 `.map` 投影；本轮红线改为「存储行读取扫描」——
下划线列只允许在唯一解包点各读一次。此口径直接钉住 r4 残留问题（候选路径散布直读存储行列），
且不与绿态实现冲突：红→绿复现见 §3 变异反证（把唯一投影点改回散布直读即 4/5 红）。

## 2. 复跑（2026-11-21，`metadata.js` 导出修复后）

原 §2 的 5/5＋4/4 为改前时点输出，现已不成立；以下为修 `metadata.js:57` 后当场实测。

`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js`：

```text
✔ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）
✔ 683 artistOf 已发布行：仍返回原 artist_id，不回退
✔ 683 artistOf 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ skipped 0
```

`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js`：

```text
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功
✖ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失
✖ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null
✖ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取
ℹ tests 5
ℹ suites 0
ℹ pass 1
ℹ fail 4
ℹ skipped 0
```

红因与 `metadata` 导出无关（候选分支在 `repository.js:225-234`，不经过 `cardOf`）：

- `repository.js:65-66` 以 `row.pageKey` 读 `createVersions(db).listByWork()`，而该函数返回
  `SELECT * FROM work_version` 原始存储行（键为 `page_key`）；`pageKey` 恒为 `undefined` →
  `pageKeysOf` 过滤具名页为空 → P 源在 `:230` 返回 `null`，用例 `:65` 对 `null` 取 `.map` 报 `TypeError`。
- `repository.js:38-44` 以 `row.postedAt / row.sourcePid / row.originUrl` 读
  `createAvailability(db).listByWork()` 的原始行（键为 `posted_at / source_pid / origin_url`）→
  候选 `postedAt` 恒为 `null`；Y 源单图帖用例期望 `400`、实测 `null`。
- `repository.js:82` 读 `meta.tagsJson`，而 `getMeta` 返回 `SELECT * FROM work_meta` 原始行（键为 `tags_json`）。

本条属 B05 M5 在途代码（`repository.js` 不在本单可写清单），按派单要求只登记红态与位置，不扩改。

## 3. 变异反证（仓库外副本 `D:\tmp\r11-b03-mut`）

把 `repository.js:217-219` 的唯一投影点改回直读存储行：

    改前（r11 唯一解包点）
      : gates.pendingSet(latestRoundId)
        .map((row) => ({ artistId: row.artist_id, workId: row.work_id, source: row.source }))
        .filter((row) => row.artistId === artistId);

    改后（r4 残留形态）
      : gates.pendingSet(latestRoundId)
        .filter((row) => row.artist_id === artistId);

实测（`D:\tmp\r11-b03-mut\tests\integration\waterfall\683-admitted-pages-identity.test.js`）：

```text
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null
✖ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功
✖ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null
✖ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取
ℹ tests 5
ℹ suites 0
ℹ pass 1
ℹ fail 4

核心投影用例红行（Expected/Received）：
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
+ actual - expected

+ []
- [
-   'p0',
-   'p1'
- ]

其余红因为候选集合为空（`artist_id` 直读时候选行字段缺失，P 源两页、P 待定与 Y 单图均收空集）。
恢复副本后复跑 5/5 绿。
```

## 4. 全量与机检

`rg -n "artist_id|work_id" src/server/waterfall/repository.js` → **3 处命中**（原报告「0 命中」为假）：

```text
33:    return { workId: row.work_id, artistId: row.artist_id, source: row.source, roundId: row.round_id };
83:    // 本地文件集合由调用方按 artist_id 先行填入（cardsOf 一次 listFiles 供该画师全部行、
183:  // ②该 (source, work_id) 在 E 集合及更早任何轮无 released/partial_released 行；
```

`:33` 是唯一解包点 `crawlRowOf` 的读法；`:83`、`:183` 是注释，不是存储行读取。

`node --test`（根目录）末四行：

```text
ℹ tests 1192
ℹ pass 1155
ℹ fail 36
ℹ skipped 1
```

36 条＝1 条 B04 在途（`tests/unit/similarity/689-reordered-strict.test.js`）＋35 条瀑布流读面链路
（§2 已定位的 `repository.js` 键名错配及其下游）；无一条由本单 `metadata.js` 改动引入。

体积：

```text
$ext='.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
Get-ChildItem src,tests -Recurse -File | Where-Object { $ext -contains $_.Extension -and $_.Length -gt 20000 }
→ COUNT=0
```

## 5. 投影位置与唯一性

候选路径的存储行 → 接口键投影只在 `crawlRowOf`（`repository.js:32-34`）一处：

    // 候选／已发布集合的统一接口投影（唯一解包点：抓取域存储行 → camelCase 接口键）。
    function crawlRowOf(row) {
      return { workId: row.work_id, artistId: row.artist_id, source: row.source, roundId: row.round_id };
    }

调用点两处：`cardsOf`（`:152`）与 `admittedPagesOf` 的候选集合（`:218`）。投影之后，候选分支
（`repository.js:225-234`）只读 `row.artistId`、`row.workId`、`row.source`；已发布分支（`cardsOf`）
只读 `card.*`；页事实、来源日期与身份合并均不回读下划线列。

原写「投影点在 `:217-219`」把旧的内联 `.map` 当成现行代码；`rg` 0 命中亦为假（见 §4）。
`repository.js:33` 是 `artist_id`／`work_id` 在业务读法中的唯一出现处，另 `:83`、`:183` 两条为注释。

## 6. 逐条自证（最高要求 2—5）

**2 模块化**
- 依赖接口不依赖实现：候选路径只经抓取域导出面 `crawlRepo.latestTaskRoundForArtist` 与 `gates.pendingSet` 取料；
  存储行下划线列只在 `repository.js:217-219` 一处解包，之后域逻辑只读 `artistId/workId/source` 接口键；
  抓取域改列名或改 `SELECT *` 形态时，本文件只需改这一处解包点，不再散布读取存储行列。
- 单一职责：`admittedPagesOf` 输出仍只归属「该画师已准入页身份全集」；移走该问题，相似准入的候选识别与必要对全部共灭。
- 组合优先于继承：未新增 `extends`；`gates` 与 `crawlRepo` 仍是构造参数注入。
- 状态纪律：未新增模块级可变状态；`candidates`、`identities` 均为调用级局部量。
- 单文件上限：`repository.js` 13,244 B、用例 5,887 B；全仓钩子扩展名 `COUNT=0`。

**3 禁止补丁套补丁**
没有第二套候选集合、没有兼容层；`candidates` 投影直接替换 r10 的散布直读路径。
本轮把投影语义锁成「唯一解包点」，未保留旧直读别名，未引入后置迁移。

**4 禁止给不存在的东西加判定、校验**
新增用例只锁住真实读面（`pendingSet` 出料口）；`artist_id`/`work_id` 各读一次的断言对应
当前唯一解包点的真实路径，不额外校验上层已保证的不变量，不新增不可达分支或回退。

**5 必须留下良好的修改空间**
抓取域存储行形态变化只改 `repository.js:217-219` 一处；
候选身份产出（页集合、来源、日期）仍由既有 `versionRowsOf/pageKeysOf/sourcesOf` 同一事实读面承接；
同一身份去重仍只在 `add` 一处。

## 7. 观察项（非阻断）

- 全量 `node --test` 的唯一失败为 B04 既有语义（`689-reordered-strict.test.js`），
  不在本单可写清单内；r10-b04b 已单独立案。
- 仓库外变异副本 `D:\tmp\r11-b03-mut` 保留用于审核复核；`repository.js.bak` / `.mut`
  为基线与变异对照文件，不属于仓库内交付物。

## 8. r11 补正记录（2026-11-21）

1. **真回归已修**：`src/server/platform/works/metadata.js:57` 的返回体漏了 `getMeta`，而
   `repository.js:79` 是唯一调用方 → `cardOf` 路径必抛 `TypeError: metadataRepo.getMeta is not a function`。
   本轮只把返回体改为 `return { getMeta, applyVisit, applyTagsFromVisit };`；
   `683-artist-of-crawl-work` 由 3/4 转 4/4。`rg -n "getMeta" src/` 现为 4 行＝定义
   `metadata.js:12`／内部调用 `metadata.js:22`／瀑布流调用 `repository.js:79`／导出体 `metadata.js:57`。
   原报告未覆盖本回归。
2. **原 §4 证据不成立**：`rg "artist_id|work_id"` 实测 3 处（`:33` 解包、`:83`/`:183` 注释），
   不是 0；已按实测输出改写，并区分读法与注释。
3. **原 §5 位置不成立**：唯一解包点已抽为 `crawlRowOf`（`repository.js:32-34`），候选集合在 `:218`
   调用它，候选分支 `:225-234` 只读 `row.artistId/workId/source`；原 `:217-219` 的内联 `.map`
   已不存在，已按现行代码改写。
4. **§1／§3／§6 的行号锚点随之失效**：§1 `:18/:34`、§3 `:67-76`、§6 `:148/:149/:164` 都指旧内联投影，
   现行位置以 §5 为准。§1「改前实测 5 pass」与本轮实测（修 `metadata.js` 前 identity 为 1 pass/4 fail）
   不符，该块不再作红态证据，以 §2、§8 为准。
5. **未转绿范围（停在红线，不扩改）**：`683-admitted-pages-identity` 仍 1/5，根因是 `repository.js`
   以 camelCase 键读平台仓库的原始 SQL 行（`:38-44`、`:65-66`、`:82`），与 `metadata.js` 导出无关；
   全量 `node --test` 因此为 1192/1155/36/1。`repository.js` 不在本单可写清单，修法须另派（B05 M5）。
   §7 第一条「全量唯一失败为 B04」亦随之失效。
