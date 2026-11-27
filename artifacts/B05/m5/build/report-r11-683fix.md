# B05 M5 施工报告 r11-683fix：平台读面出料形状（存储行 → 驼峰只在一处解包）

改动文件（唯一）：`src/server/waterfall/repository.js`（13458 B）
改动前：`683-admitted-pages-identity` 5 tests / 1 pass / **4 fail**；`683-artist-of-crawl-work` 4/4 绿。
改动后：两个 683 文件 **5/5、4/4 全绿**；瀑布流目录 18 红、全量 22 红，**均为基线既有红（零回归）**。

## ① 修前 4 红的原始输出

命令：`node --test tests/integration/waterfall/683-admitted-pages-identity.test.js`

```
✖ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null (130.9963ms)
  TypeError: Cannot read properties of null (reading 'map')
      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/integration/waterfall/683-admitted-pages-identity.test.js:65:26)
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功 (128.0766ms)
✖ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失 (132.557ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
    [
      {
        pageKey: null,
  +     postedAt: null,
  -     postedAt: 400,
        source: 'Y',
        workId: 1
      }
    ]
      at TestContext.<anonymous> (...683-admitted-pages-identity.test.js:92:10)
✖ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null (190.6304ms)
  TypeError: Cannot read properties of null (reading 'map')
      at TestContext.<anonymous> (...683-admitted-pages-identity.test.js:121:26)
✖ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取 (155.1036ms)
  TypeError: Cannot read properties of null (reading 'map')
      at TestContext.<anonymous> (...683-admitted-pages-identity.test.js:131:26)
ℹ tests 5
ℹ pass 1
ℹ fail 4
```

同批对照：`node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js` 修前即 4/4 绿（`ℹ tests 4 / pass 4 / fail 0`）。

## ② 逐处改动与各自的跑测结果

### 改动 1 · `sourcesOf` 读存储列（`repository.js:37-47`）

`availability.js:15-19` 的 `listByWork` 出料是 `SELECT * FROM work_source` 存储行，键为
`source_pid` / `origin_url` / `posted_at`。改为在一处解包：

```js
sourcePid: row.source_pid,
originUrl: row.origin_url,
postedAt: row.posted_at,
```

跑测（683-admitted-pages-identity）：`✖ P 源两页` / `✔ P 源页事实待定` / `✔ Y 源单图帖` / `✖ 已发布与候选同页` / `✖ 唯一解包点`
→ `ℹ tests 5 / pass 2 / fail 3`（postedAt 一路转绿）。

### 改动 2 · `versionRowsOf` 读存储列并补全预览字段（`repository.js:65-73`）

`versions.js:listByWork` 同为 `SELECT * FROM work_version` 存储行。改为：

```js
pageKey: row.page_key,
resolution: row.resolution,
source: row.source,
sourcePid: row.source_pid,
contentKey: row.content_key,
```

跑测：`ℹ tests 5 / pass 4 / fail 1`（`P 源两页`、`已发布与候选同页` 转绿，只剩「唯一解包点」一条）。

### 改动 3 · `previewFacts` 复用 `versionRowsOf`（`repository.js:125`）

`const versionRows = versionsRepo.listByWork(workId);` → `const versionRows = versionRowsOf(workId);`
对外契约 `page_key` / `content_key` 仍为 snake（`:128-129` 不变），版本行解包因此只有 `versionRowsOf` 一处。

跑测：两个 683 文件 `5 / 4 pass`、`4 / 4 pass`；单条红仍在（见改动 4）。

### 改动 4 · `crawlRowOf` 去掉无消费方的 `roundId`（`repository.js:32-34`）

用例 5 以 Proxy 钉住候选存储行的下划线读：期望 `{ artist_id: 1, work_id: 1 }`，实测 `{ artist_id: 1, round_id: 1, work_id: 1 }`。
`crawlRowOf` 的两个调用点（`cardsOf` `:156`、`admittedPagesOf` `:222`）下游只用 `workId` / `artistId` / `source`；
`recoveryOf` 走 `listReleased()` 原行、不经该投影。`roundId` 属无调用方的投影字段（最高要求 4），删除。

```js
return { workId: row.work_id, artistId: row.artist_id, source: row.source };
```

跑测：`ℹ tests 5 / pass 5 / fail 0`。

## ③ 修后全绿输出

```
$ node --test tests/integration/waterfall/683-admitted-pages-identity.test.js
✔ 683 候选 P 源两页：页身份逐页为 p0/p1，必要对 peerPageKey 非 null
✔ 683 候选 P 源页事实待定：身份不可得 → 准入 ok:false，不回落单页 null 成功
✔ 683 候选 Y 源单图帖：单页身份即 null，不被当成身份缺失
✔ 683 已发布与候选同作品同页：每页一个身份，不重复也不压成 null
✔ 683 候选路径消费接口投影：存储行下划线列只在唯一解包点读取
ℹ tests 5 / pass 5 / fail 0 / skipped 0

$ node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js
✔ 683 artistOf 未发布行：返回 crawl_work 登记的 artist_id（改前为 null）
✔ 683 artistOf 已发布行：仍返回原 artist_id，不回退
✔ 683 artistOf 跨轮多行同画师：仍返回该画师，不因后一轮登记行改变
✔ 683 候选阶段准入：未发布作品经真实 repository.artistOf 解析画师，不再抛 artist_not_found
ℹ tests 4 / pass 4 / fail 0 / skipped 0
```

## ④ 瀑布流目录与全量

说明：`node --test tests/integration/waterfall`（无 glob）在本机 Node v24.21.0 + 含空格路径下报
`Error: Cannot find module 'D:\...\tests\integration\waterfall'`（MODULE_NOT_FOUND），因此用等价 glob 形式跑该目录。

```
$ node --test "tests/integration/waterfall/*.test.js"
ℹ tests 44 / pass 26 / fail 18 / skipped 0

$ node --test            # 末四行（全量）
ℹ tests 1193
ℹ pass 1170
ℹ fail 22
ℹ skipped 1
（同块另含：suites 0 / cancelled 0 / todo 0 / duration_ms 40198.1536）
```

### 18 条瀑布流红（逐条点名 + 栈首行）

| 用例 | 栈首行 |
|---|---|
| 684 瀑布流域只装配一次：marker 经组合根注入同一投影 | `684-single-waterfall-assembly.test.js:47:10` |
| 756 严格模式：合格补回突破下载与 DPY 边界，已成功/硬准入未过不突破 | `756-recovery-filter.test.js:95:10` |
| 675/676 簇块优先于非簇条目（服务端全序消费簇投影） | `cluster-order.test.js:42:10` |
| 755 marker 生效：边界之前的卡片隐藏，之后保留 | `dpy-filter.test.js:27:10` |
| 757 DPY 成功后不触发瀑布流刷新（路由返回前无刷新副作用） | `src/server/dpy/computation.js:87:55`（`Error: anchor_date_unavailable`） |
| 696 资源管理器定位 | `routes.test.js:47:10` |
| M1 端点：GET /api/waterfall、GET /page、POST /refresh | `routes.test.js:68:10` |
| 118/119 两浏览文档各自冻结：后建的文档不撤销前一文档仍合法的分页 | `snapshot-scope.test.js:43:10` |
| 642 posted_at 写入链 | `view.test.js:66:10` |
| 667 生产调用链 | `view.test.js:111:10` |
| 112 筛后逻辑分页边界 | `view.test.js:123:10` |
| 114 超大页归末页原子提交 | `view.test.js:145:10` |
| 115 冻结与刷新替换 | `view.test.js:167:10` |
| 4 黑名单经 ui_pref 生效（不删数据） | `view.test.js:192:10` |
| 650 后台更新保位 | `view.test.js:221:10` |
| R02 展示来源取值消费可用来源行（失效行不污染日期/ID） | `view.test.js:288:10` |
| 672 普通批次更新保位（整轮重排例外随 688/M5） | `view.test.js:304:10` |
| 666 平台内ID序（入库顺序与平台ID序相反） | `view.test.js:319:10` |

### 全量 22 条红的归属（18 + 4）

| 用例 | 文件:行 | 归属 |
|---|---|---|
| 上表 18 条 | `tests/integration/waterfall/*` | 瀑布流域既有红（本单未触碰） |
| 755 marker 生效：与边界同日视为已看隐藏，边界作品本身保留 | `tests/unit/dpy/755-marker-filter.test.js:7:1` | DPY 既有红（本单未触碰） |
| 757 DPY 成功后不触发瀑布流刷新：mark 期间不重建视图 | `tests/unit/dpy/757-no-refresh.test.js:8:1` | DPY 既有红 |
| 613 (1)(2)(4) 标签侧永久失效… | `tests/unit/platform/works-metadata.test.js:94:1` | metadata 导出面既有红（实际多出 `getMeta`） |
| 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情 | `tests/integration/similarity/689-http-sse-contract.test.js:58:1` | SSE 契约既有红 |

### 「既有红」的反证方法（零回归证明）

在临时副本 `D:\tmp\r11-683-base`（`src`/`tests`/`tools`/`package.json` 复制 ＋ `node_modules` 联接）中把本单 4 处改动逐条还原，
跑同一批命令：

```
基线 : ℹ tests 44 / pass 14 / fail 30   （其中含 683 的 4 红）
改后 : ℹ tests 44 / pass 26 / fail 18
新增红（改后有、基线无）: 无
修复（基线有、改后无）  : 643 展示来源PYD / 645 已删除态 / 646 同PID各页独立卡片 /
                          683 ×4 / 外链 5 条（Y 行、Y 行空回链、D 行空串、P 行、多来源卡）
共有红的栈首行          : 基线 vs 改后逐条比对，无差异
```

`tests/unit/dpy/755`、`tests/unit/dpy/757`、`works-metadata`、`689-http-sse-contract` 四处在副本与工作区跑出**同一组红**（2/2、2/2、红/红），非本单引入。

## ⑤ `listByWork` 调用面

```
$ rg -n "listByWork" src/server/waterfall/repository.js
37:  // 平台读面 listByWork 出料是 work_source 存储行（下划线列），解包只在此处做一次。
39:    return availabilityRepo.listByWork(workId).map((row) => ({
66:    return versionsRepo.listByWork(workId).map((row) => ({
```

仅 `sourcesOf`（39）与 `versionRowsOf`（66）两处调用；`previewFacts` 已改为 `versionRowsOf(workId)`（125），不再直调。

## ⑥ 体积

```
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src/server/pinyin-table.json  266981
src/server/tag-cn.json        388749
```

超 20 KB 文件 2 件，均为 `.json` 数据表，不在 pre-commit 钩子的
`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 范围内；受钩子约束的代码文件超限 **count=0**。
本单改动文件 `src/server/waterfall/repository.js` = 13458 B。

## ⑦ 逐条自证不违反最高要求 2—5

- **2 模块化**：解包点只在瀑布流域（`sourcesOf` / `versionRowsOf` / `crawlRowOf`），平台读面未改、未新增导出；
  依赖方向仍为 waterfall → platform（单向）；新增无用 `extends`，无新增模块级可变状态（本文件无 `@state-holder` 声明，新增代码全为纯投影）。
  单一职责：本文件的读面装配仍只归属瀑布流读模型一个问题。
- **3 禁止补丁套补丁**：同一业务事实（`page_key` / `posted_at` / `source_pid` / `content_key`）的存储列解包现在各只有一处权威实现
  （版本行＝`versionRowsOf`，来源行＝`sourcesOf`，crawl 行＝`crawlRowOf`）；未加兼容层、未加分支回退、未保留旧键名旁路。
- **4 禁止给不存在的东西加判定**：删除 `crawlRowOf` 的 `roundId`（无消费方）；未新增公开面、未新增校验、未写不可达分支。
- **5 良好的修改空间**：对外契约（`page_key` / `content_key` / `previewFacts` 返回体）未变，调用方零改动；
  同一事实不再在两处表示（`previewFacts` 不再自带第二套版本行解包）。

## ⑧ 观察（非阻断，未改，不属本单）

- `repository.js:192` `recoveryOf` 用 `row.roundId`，而 `row` 来自 `gates.releaseSet` 的存储行（键为 `round_id`）——
  与 756 既有红同源，属本单未触碰路径。
- `repository.js:244-245` `admittedPagesOf` 读 `card.displaySource`，但 `cardOf` 返回体无该字段（已发布卡来源恒为 null）——
  与 R02 既有红同源。
  两处如需处理，应另立单（本单硬约束为只改 683 相关读取形状）。
