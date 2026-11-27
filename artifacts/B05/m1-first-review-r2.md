# B05 施工 · M1 一审增量 r2（闭环 F1／F2／F3）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**……勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**……超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮性质：增量审（整改 r1 闭环上一轮 `FIRST_REVIEW: FAIL/3` 的 F1／F2／F3）。

- 判据源不变：`D:/tmp/b05-m1-obligations.md`（`EXPECTED=39 EXTRACTED=39`，`MISSING=0`），未另起清单。
- 上一轮结论保留：`artifacts/B05/m1-first-review.md`（38575 B）**未被覆盖**，本文件为新增。
- 整改申报：`artifacts/B05/m1-fix-r1.md`（12720 B / `4a41b94a4f20c5b7…`），末行 `FIX: 3/3`。
- 审核方式：只读。临时脚本全部落 `D:/tmp/`（`b05-fp.cjs`／`b05-r2-f1.mjs`／`b05-r2-f2.mjs`）；未改 `src/`、`tests/`、账目、方案。

末行：`FIRST_REVIEW: PASS/0`

---

## ① 候选指纹复算（开工／收工）

口径同上一轮（`src`＋`tests` 全文件，路径升序，`sha256[:16] 空格 8 位右对齐字节数 两空格 相对路径`，`\n` 连接后末尾补 `\n`，整体 sha256）。

**开工（读任何整改代码之前）：**
```text
FILE=377 BYTES=24982
SHA=32203ae53482e5313715deaeb4cf62c94bca7005d6e89cfbc8ddc699e960fa7f
```

**收工（全部 I1—I4 与自建探针跑完之后）：**
```text
FILE=377 BYTES=24982
SHA=32203ae53482e5313715deaeb4cf62c94bca7005d6e89cfbc8ddc699e960fa7f
```

开工＝收工＝主控给定 `32203ae5…960fa7f`，文件数与总字节与整改前（`6f2c93cb…`／`FILE=377 BYTES=24982`）相同——本轮为**就地修改，未增删文件**，与 I4 的初判一致。

判据文件复核（与上一轮同值，未被整改触碰）：

```text
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195 *artifacts/B05/rule-table.md   (102100 B)
484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606 *artifacts/B05/construction-plan.md   (143224 B)
```

---

## ② I1 · 申报对照（申报 vs 字节）

### ②.1 整改窗口内被改动的全部文件（机械枚举）

以一审报告 mtime `2026-11-15 18:22:55` 为基准，`find . -type f -newer` 全仓枚举（排除 `.git`）：

```text
  ./HANDOFF.md                                          ← 18:25:58（主控交接文档，非作者产物，见 ②.3）
  ./artifacts/B05/evidence/m1-fix-r1-f3-probe.txt        ← 新增证据
  ./artifacts/B05/evidence/m1-fix-r1-full-node.txt       ← 新增证据
  ./artifacts/B05/evidence/m1-fix-r1-green.txt           ← 新增证据
  ./artifacts/B05/evidence/m1-fix-r1-red.txt             ← 新增证据
  ./artifacts/B05/m1-fix-r1.md                           ← 整改报告
  ./artifacts/B05/m1-report.md                           ← §5 改判（申报于 F3）
  ./src/server/waterfall/snapshot.js                     ← F1
  ./src/server/waterfall/sort-key.js                     ← F2
  ./src/server/waterfall/view.js                         ← F1＋F2＋O2
  ./tests/integration/waterfall/view.test.js             ← F1＋F2 用例
  ./tests/unit/waterfall/sort-key.test.js                ← F2 用例
```

`src/`＋`tests/` 恰 **5 个文件**，与申报表「共 5 文件」一致；无第 6 个代码文件、无新增代码文件。

### ②.2 逐条申报核对

| # | 申报（`m1-fix-r1.md`） | 字节实况（本席亲读） | 判定 |
|---|---|---|---|
| 1 | `snapshot.js`：`freeze(sortedCards, filter, initialPage = 1)`，首屏按传入页切片（`:30/:46`） | `:30` `function freeze(sortedCards, filter, initialPage = 1) {`；`:46` `return head(snapshot, initialPage);` | 一致 |
| 2 | `view.js`：锚点页直传 freeze（`:46-47`），删返回处 `page` 覆写 | `:46` `const anchor = store.anchorByCurrent(cards, anchorWorkId);`；`:47` `const result = store.freeze(cards, { strict: strict ?? null }, anchor?.page ?? 1);`；`:48` `return { ...result, anchor };` —— 已无 `page:` 覆写 | 一致 |
| 3 | `view.js`：排序键增 `sourcePid`（`:28`），`workId` 出键面 | `:28` `sourcePid: sourcePidOf(card.sources, displaySource),`；键对象仅剩 `postedAt`／`sourceRank`／`sourcePid`／`pageKey` 四字段 | 一致 |
| 4 | `sort-key.js`：新增 `sourcePidOf`（`:25`） | `:25` `export function sourcePidOf(sources, displaySource) {`，`:26-27` 取展示来源行的 `sourcePid`，缺展示来源回 `null` | 一致 |
| 5 | `sort-key.js`：并列键改平台作品 ID 数值序（`:59-63`） | `:61-63` `const av = Number(a.sourcePid); const bv = Number(b.sourcePid); if (av !== bv) return sign(av - bv);` | 一致（实测 `:57-63`） |
| 6 | `view.test.js`：`650` 补跨页 `items` 断言（`:221-231`）；新增 `666 平台内ID序（入库顺序与平台ID序相反）`（`:251`） | `650` 起始 `:211`，新增断言在 `:220`（`head.page`）／`:222`（`head.items` 深等 `[41..45]`）／`:223`（含 42）／`:229`（`rebuilt.page`）／`:231`（`rebuilt.items` 深等 `[40..45]`）；新用例起始行 **`:251`** | 一致 |
| 7 | `sort-key.test.js`：键面 `workId` → `sourcePid`；`666`／`667` 断言改平台 ID 序 | `:11-19` `keyOf(sources, sourcePid, pageKey)`；`:65-74` 666 断言 `cmp(yLate(900), yEarly(100)) === 1`；`:76-103` 667 全序断言含 `[20, 0, '3']`／`[20, 0, '9']` 数值序 | 一致 |
| 8 | 顺修 O2：`view.js:37` 键名字面量 → `WATERFALL_BLACKLIST` 常量 | `view.js:10` `import { parseBlacklistPref, WATERFALL_BLACKLIST } from './prefs.js';`；`:38` `parseBlacklistPref(prefs.get(WATERFALL_BLACKLIST))`；`prefs.js` **未改**（mtime 17:47:25，`:11` 早已导出该常量） | 一致 |
| 9 | F3：`m1-report.md` §5 第 1 条改判 | `m1-report.md` 19601 → **20772 B**，mtime 18:34:20；§5 顶部新增「r1 整改改判」引用块，第 1 条标题改为「＝待依赖 @B02（seq 604/609）（原「批内偏差」定性作废）」 | 一致 |
| 10 | 证据四件（red／green／f3-probe／full-node） | 四文件均存在，`red.txt` 5775 B（19 tests／pass 15／fail 4）、`green.txt` 1638 B（31 tests／pass 31／fail 0）、`f3-probe.txt` 148 B（`POSTED_AT_ALL_NULL = true`） | 一致 |

**申报有而字节无：0 项。字节有而申报无（代码面）：0 项。**

### ②.3 两处申报瑕疵（不计阻断，见 ⑧）

- `HANDOFF.md`（18:25:58）在窗口内被改，但内容是「M1 一审 FAIL/3，整改 r1 在跑」「派 M1 一审增量 r2（席位 intl4，会话 `r275-b05-m1-review1`）」——**是主控的交接记录**，且时间早于作者第一个代码改动（18:28:08），与整改无关。
- 申报表头写「涉及改动（全部在 `src/`、`tests/`，共 5 文件）」，实际还改了 `artifacts/B05/m1-report.md`。该改动已在 F3「改法 1」「影响面」两处明确申报，故属**表头措辞不严**，非漏报。
---

## ③ F1／F2／F3 逐条红→绿（自建夹具，不引用作者探针）

### ③.0 关于「红」的可重跑性（先说清限制）

旧字节（`6f2c93cb…`）未入任何提交、无 tag，仓库里没有它的副本，本席**无法把旧实现跑一遍**。因此「红」按两条独立证据成立：

1. **旧返回形状的等价复现**：旧 `buildView` 的最后一步就是 `store.freeze(cards, filter)` 再 `{ ...result, page: anchor.page }`。本席用**当前公开 API** 原样复刻这两步（缺省 `initialPage=1` ＋ 覆写 `page`），跑出与上一轮同一现象，证明该断言在旧形状下必红。
2. **作者红态证据**：`evidence/m1-fix-r1-red.txt`（19 tests／pass 15／fail 4）与上一轮本席实测的探针现象一致（`page= 2 items=[1,2,3,4,5…] contains42=false`）。

「绿」全部由本席自建夹具实跑，不采信作者贴的输出。

### ③.1 F1（seq 650／651／672）：页码与画面同源

**机制核对（读码）**

- `snapshot.js:30` `freeze(sortedCards, filter, initialPage = 1)`；`:46` `return head(snapshot, initialPage);` —— 首屏页与首屏切片出自**同一个 `head()` 调用**，`page` 与 `items` 在构造上不可能分叉。
- `view.js:46-48`：先 `anchorByCurrent(cards, anchorWorkId)` 求归属页，再 `freeze(cards, filter, anchor?.page ?? 1)`，返回 `{ ...result, anchor }` —— **不再覆写 `page`**。
- 锚点页上界：`anchorByCurrent`（`snapshot.js:71`）＝`Math.floor(index / PAGE_SIZE) + 1`，`index < cards.length` ⇒ `page ≤ pageCount`，无越界分支可写（第 4 项）。
- 刷新路径同源：`routes.js:44-48` `POST /api/waterfall/refresh` 把 `body.anchorWorkId` 传给同一个 `buildView`，与 `GET /api/waterfall`（`:20-24`）共用一条编排——后台更新保位不是「首次加载」专属。

**自建夹具输出**（`D:/tmp/b05-r2-f1.mjs`，45 张已发布作品，`postedAt = i*10`，走 `view.buildView` 生产入口；另起一个 40／41 张的库测边界）

```text
PASS  A anchor42 page=2  page=2 items=[41,42,43,44,45]
PASS  A2 items 含锚点 42
PASS  A3 items 恰为页2切片 [41..45]
PASS  B seek(页2) 与首屏同源  seek=[41,42,43,44,45]
PASS  C anchor3 page=1 items[0]=1 len=40  page=1 len=40
PASS  D anchor45 page=2 items=[41..45]  page=2
PASS  E 锚点不在视图 anchor=null page=1
PASS  F 无锚点 page=1 items[0]=1
PASS  G 页号与切片逐项自洽（5 个锚点）
PASS  H 40张 anchor40 page=1 len=40  page=1
PASS  I 41张 anchor41 page=2 len=1  page=2 len=1
```

- A／A3：锚点 42 在页 2，`items` 恰为 `[41,42,43,44,45]`，**含锚点**，且与 `page=2` 自洽。
- B：对同一 `viewId`／`version` 用 `seekPage(2)` 取页 2，`items` 与首屏逐项相同——首屏与翻页共用同一 `head()`，无第二套页码表示。
- G：对锚点 `1／40／41／42／45` 五个位置，逐项校验「页 p 的第 i 项＝全局第 `(p-1)*40+i+1` 张」，全对。
- H／I：40 张（1 页）时锚点 40 落页 1 满页 40；41 张时锚点 41 落页 2 且 `items` 只有 1 张——边界不越界、不空页。

**红态复现**（`D:/tmp/b05-r2-f2.mjs` 第一段，用公开 API 复刻旧形状）

```text
RED-SHAPE  page=2 items=[1,2,3,4,5…] contains42=false
PASS  R 旧形状断言「items 恰为页2切片」必失败
```

旧形状下 `page` 已是 2、`items` 仍是页 1（`contains42=false`），与上一轮探针同现象；该形状无法通过 A3 断言。

**F1 判定：绿（闭环）。**

### ③.2 F2（seq 666／667）：并列键改用平台作品 ID

**机制核对（读码）**

- `sort-key.js:25-28` `sourcePidOf(sources, displaySource)`：取**展示来源**那条 `work_source` 的 `source_pid`；`displaySource == null` 时回 `null`。
- `sort-key.js:56` 先比 `sourceRank`（P>Y>D），`:61-63` 再比 `Number(sourcePid)`——**跨平台不会进到 ID 比较**（不同展示来源秩不同），所以「平台内按 ID」语义成立，不是「全局按 ID」。
- 键面不再含 `workId`：`view.js:24-30` 只有 `postedAt`／`sourceRank`／`sourcePid`／`pageKey`；`grep -rn "compareWorks\|sourceRank:" src/ tests/` 显示键的生产者只有 `view.js:26-28` 与测试替身 `sort-key.test.js:15`，消费方只有 `view.js:33`——契约变更无遗漏消费者。
- 多来源唯一性：`work_source` 有 `UNIQUE (source, source_pid)`（`009_platform.sql:22`），同一 `(work, source)` 实际只有一行；`sourcesOf`（`repository.js:29-33`）带 `ORDER BY id`，`find` 结果与查询顺序无关；展示来源由 `priority.pick` 唯一给出。

**自建夹具输出**（`D:/tmp/b05-r2-f2.mjs`）

```text
PASS  a 平台ID序 100→900（入库序相反）  order=[100,900] workIds=[2,1]
PASS  e 数值序 9→100（字典序会得 100→9）  order=[9,100]
PASS  b 多来源取展示来源 P 的 pid（80→90）  order=[80,90]
PASS  c 连续 3 次重建同序（不抖动）
PASS  d 同时间 P>Y>D（ID 大小不参与跨平台）  order=[P,Y,D]
PASS  f 同 pid 多页 p0→p1  pages=[p0,p1]
```

- a：先入库 pid `900`（`work.id=1`）、后入库 pid `100`（`work.id=2`），输出 `[2,1]`＝`[100,900]`——**入库序与平台 ID 序相反时仍按平台 ID 排**，正是上一轮探针的失败场景。
- e：pid `9` 与 `100`，输出 `[9,100]`——数值序而非字典序（字典序会给 `100` 在前）。
- b／c：两张作品各带 P＋Y 两来源，且两作品的来源行插入顺序相反；输出按各自**展示来源 P** 的 pid（80→90），连续重建 3 次同序——不随行序、不随查询次数抖动。
- d：同时间下 P(pid 999) 仍先于 Y(pid 1) 再先于 D(pid 1)——ID 大小不越过来源秩。
- f：同 pid 多页仍 `p0→p1`（`pageRank` 未被 ID 键挤掉）。

**红态证据**：`evidence/m1-fix-r1-red.txt` 中 `✖ 666 平台内ID序（入库顺序与平台ID序相反）` 与 `✖ 666 平台内ID序与PYD并列`／`✖ 667 全局旧到新PYD稳定ID` 三条同批红（旧键 `workId` 下 a／e 必红）。

**F2 判定：绿（闭环）。**

### ③.3 F3（seq 642）：P 侧 `posted_at` 的处置

**代码实况（未改，与申报一致）**

```text
$ grep -n "postedAt" src/server/platform/works/backfill.js
  125:      postedAt: w.postedAt ?? null,

$ grep -c "postedAt" src/server/platform/works/backfill.js
  1

$ date -r src/server/platform/works/backfill.js
  2026-11-15 17:41:06      ← 整改窗口内未触碰
```

**赋值点 1 处（`:125`）且是「透传」不是「赋值」**：`w.postedAt` 由上游记录提供。P 记录由 `pRecord`（`backfill.js:53-65`）构造，其字段只有 `source`／`sourcePid`／`originUrl`／`pages`／`pagesPending`，**无 `postedAt`** ⇒ P 侧恒 `undefined` ⇒ `?? null` ⇒ 落库 null。Y／D 侧由适配器 `yandere.js:51`／`danbooru.js:43` 经 `toPostedAtMs` 赋值，链完整。**P 侧仍为空**。

**验收按「定性改判＋依赖登记」判，不以代码采集为绿**（这是本轮的判据，也是上一轮 F3 的整改要求）：

| 条件 | 证据 | 判定 |
|---|---|---|
| ① 整改报告登记为**待依赖 @B02 604/609**，而非「批内偏差」 | `m1-fix-r1.md` §F3 标题即「F3 · Pixiv 侧 `posted_at` 从不采集（覆盖 seq 642）」，正文「应为**待依赖（@B02，seq 604/609）**，本席接受该裁定」；§改法 1／2 写明「账上应记…P 侧待依赖 @B02（604/609）——**不得整行记「已实现」**」 | 成立 |
| ② 账上不得再算作 642 已实现 | `artifacts/B05/fill.json` **不存在**（`ls` 报 No such file）；`rule-table.md` 第 67 行（seq 642）状态列仍为 `（待填）`，哈希 `b43b7d96…` 未变；`m1-report.md` §2 的 642 行写「Y/D 已实现（写入链闭环）；P 侧缺口见 §5-1」，**未整行记已实现**，且 §5-1 已改判 | 成立 |
| ③ 定性改判落档 | `m1-report.md` §5 顶部新增改判引用块（「原「批内偏差」定性作废」），第 1 条标题改为「＝待依赖 @B02（seq 604/609）」 | 成立 |

**F3 判定：绿（按本轮判据闭环）**。附带一条非阻断瑕疵见 ⑧ O-r2-1：`m1-report.md` §2 的 642 行括号内仍留着「（偏差，非待依赖）」旧定性，与 §5 改判相矛盾——回填前须同步，否则主控照 §2 回填会把 642 落成「偏差」。

### ③.4 三处阻断项总判

| 项 | 上一轮结论 | 本轮实测 | 判定 |
|---|---|---|---|
| F1（650／651／672） | FAIL | 自建夹具 11 项全 PASS，含跨页锚点、边界 40／41 张、seek 同源、刷新路径同源 | **关闭** |
| F2（666／667） | FAIL | 自建夹具 6 项全 PASS，含入库序相反、数值序、多来源、抖动、跨平台秩 | **关闭** |
| F3（642） | FAIL | 代码仍空（申报一致）；整改报告登记 @B02 604/609；账上未记已实现；§5 改判落档 | **关闭** |
---

## ④ 受影响 6 条 seq 重判

判据仍是 `D:/tmp/b05-m1-obligations.md` 同一份 39 条，行文与上一轮同一行号口径。

| seq | 义务段（摘要） | 本轮承载（文件:行） | 用例／探针 | 本轮判定 |
|---:|---|---|---|---|
| 642 | 按原来源平台实际上传日期、旧图优先有链；不以创作/发现/入库日期替代 | Y/D：`adapters/posted-at.js` → `yandere.js:51`／`danbooru.js:43` → `backfill.js:125` → `admission.js:49` → `016` → `sort-key.js:17`；P：**无赋值点**（`pRecord:53-65`） | `642 上传日期非created_at`（U，pass）；`642 posted_at 写入链`（I，pass）；`evidence/m1-fix-r1-f3-probe.txt`（P 全 null） | **部分（不再是 FAIL）**：Y/D 段闭环；P 段登记为**待依赖 @B02（604/609）**，账上不得记已实现。定性已改判（§5 改判块＋整改报告 §F3） |
| 650 | 普通后台更新以当前浏览作品为锚点保位有链 | `snapshot.js:30/46`（`initialPage` 与 `head()` 同源）＋`view.js:46-48`（锚点页直传，删覆写） | `650 后台更新保位`（I，pass，含 `:222` 跨页 `items` 深等 `[41..45]`）；本席夹具 A／A2／A3／B／G | **已实现**：页码与画面同源，跨页与边界均实测成立 |
| 651 | 重启优先回到上次浏览作品附近有链（锚点键持久）；不新增强制定位 | `prefs.js:11` `waterfall_anchor`＋`:34` `validatePrefValue`；画面语义由 `buildView(anchorWorkId)` 承载 | `651 位置锚点`（I，pass：键持久＋校验＋导入导出）；本席夹具 A／D／E | **部分**：服务端链已成立（键持久＋锚点页画面）；方案指定的 e2e `tests/e2e/waterfall.spec.js::'651 重启回到上次附近'` **仍不存在**，UI 段归 @M2。**不得记已实现** |
| 666 | 平台内按作品 ID 旧到新、跨平台同时间 P>Y>D | `sort-key.js:25-28` `sourcePidOf`＋`:56-63` 秩先于 ID、ID 用数值序；`view.js:28` 键面换 `sourcePid` | `666 平台内ID序与PYD并列`（U，pass）；`666 平台内ID序（入库顺序与平台ID序相反）`（I，pass，新用例 `:251`）；本席夹具 a／e／d | **已实现**：平台 ID 序成立，且数值序、跨平台秩、入库序相反三种反例均实测 |
| 667 | **全局排序唯一权威**：发布时间旧→新、同时间 P>Y>D、作品 ID 稳定；有生产调用链 | `sort-key.js:48-65` `compareWorks`（唯一权威）＋`view.js:17-35`（GATES→REPO→VIEW） | `667 全局旧到新PYD稳定ID`（U，pass）；`667 生产调用链`（I，pass）；本席夹具 b／c／f | **已实现**：全序三段成立；「作品 ID 稳定」现取平台 ID（非自增），多来源规则唯一、三次重建同序 |
| 672 | 普通批次更新保位有链；GM-319 整轮重排例外随 688/M5 | 同 650（`snapshot.js:46`＋`view.js:47`） | `672 普通批次更新保位（整轮重排例外随 688/M5）`（I，pass，`:243` `items` 深等 `[w0,w1]`）；本席夹具 G（跨页逐项自洽） | **已实现**：用例的 `items` 断言在页 1 场景成立，跨页场景由夹具 G 补证 |

**6 条净变化**：FAIL 6 → **已实现 4（650／666／667／672）＋部分 2（642／651）**，FAIL 归零。642 的「部分」有明确归属 `@B02（604/609）`，651 的「部分」有明确归属 `@M2`——两者都不是「待依赖」之外的欠账，符合批次收口第一段③「未交付项有归属」。

### ④.1 六条实跑原文（逐条单跑，`node --test --test-name-pattern`）

```text
### tests/integration/waterfall/view.test.js :: 650 后台更新保位
    ✔ 650 后台更新保位 (1027.0493ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 672 普通批次更新保位
    ✔ 672 普通批次更新保位（整轮重排例外随 688/M5） (130.3471ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 666 平台内ID序（入库顺序与平台ID序相反）
    ✔ 666 平台内ID序（入库顺序与平台ID序相反） (129.5495ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 666 平台内ID序与PYD并列
    ✔ 666 平台内ID序与PYD并列 (1.108ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 667 全局旧到新PYD稳定ID
    ✔ 667 全局旧到新PYD稳定ID (1.8235ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 667 生产调用链
    ✔ 667 生产调用链 (210.1668ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/prefs-restart.test.js :: 651 位置锚点
    ✔ 651 位置锚点 (78.8237ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 642 上传日期非created_at
    ✔ 642 上传日期非created_at (1.1638ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 642 posted_at 写入链
    ✔ 642 posted_at 写入链 (181.438ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
```

9 条（6 seq 共 9 个用例）全部 `pass 1 / fail 0 / EXIT=0`。

---

## ⑤ 其余 33 条的核法（写清怎么核的，不是「沿用上轮」）

### ⑤.1 33 条的构成

39 条减去受影响 6 条（642／650／651／666／667／672）＝ **33 条**：

- 有证据 16 条：4、640、641、643、644、645、646、647、648、649、659、673、674、1034、1069、1073；
- 未实现 17 条：652—658、660—665、668—671。

### ⑤.2 四条核法（逐条落到机制上）

**核法 1 · 承载点是否在改动面内（决定「要不要重判」）**

`src/server/waterfall/` 十个文件的 mtime 全量列出：

```text
  17:46:15  filter.js
  17:46:16  paging.js
  17:47:25  prefs.js
  17:47:25  repository.js
  17:47:42  reveal.js
  17:47:53  routes.js
  17:57:43  services.js
  18:29:33  sort-key.js        ← 改
  18:29:46  view.js            ← 改
  18:29:53  snapshot.js        ← 改
```

33 条里有 15 条的承载点在**未改的 7 个文件**（`filter`／`paging`／`prefs`／`repository`／`routes`／`reveal`／`services`）或 `identity/`、`crawl/`（本轮窗口内均未触碰，`find -newer` 已证）。这 15 条的**代码字节未变**，行为不可能变——但仍按核法 2 跑过全量，不靠推理放行。

**核法 2 · 全量测试（覆盖有测试的全部行）**

```text
ℹ tests 925
ℹ suites 0
ℹ pass 924
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

925 条（较整改前 +1，即新增的 `666 平台内ID序（入库顺序与平台ID序相反）`）全绿。33 条中 16 条有证据的，其用例全部在这 924 pass 之内。

**核法 3 · 抽查 6 条单跑（覆盖四种不同承载面）**

不是随机抽，是按「承载面」各取一条，确保每种权威实现都被单独跑过一次：

| 抽查 | 承载面 | 为什么选它 |
|---|---|---|
| `640 首次收录默认勾选` | `identity/repository.js:245`（B03 写者） | 跨域只读消费，验证改动未波及 B03 侧 |
| `646 同PID各页独立卡片` | `repository.js:67-84`（未改文件） | 验证未改文件的行为未漂移 |
| `648 重启恢复筛选模式与白名单按键值校验` | `prefs.js`＋`crawl/task-routes.js`（未改） | 验证 ui_pref 白名单与按键校验未受 O2 改动影响（O2 改的是 `view.js` 取键处，不是键表） |
| `659 补扫不置顶` | `sort-key.js:48-65`（**改动的比较器**） | 验证改键后「无置顶」语义仍成立 |
| `674 不置顶` | 同上（与 659 同权威） | 验证 DPY 职责分离未被 ID 键侵蚀 |
| `115 冻结与刷新替换` | `snapshot.js`（**改动的 freeze**） | 验证 `initialPage` 扩展未破坏 version／原子替换／失败保留旧快照 |

**核法 4 · 间接受影响的两条（643／647）单跑**

`sort-key.js` 的 `compareWorks` 是 33 条里 643／647／659／674 的共同承载点，键契约变更属**间接受影响**，故 643、647 也单跑（不是只靠全量）。

### ⑤.3 抽查 8 条实跑原文

```text
### tests/integration/waterfall/view.test.js :: 640 首次收录默认勾选
    ✔ 640 首次收录默认勾选 (125.2655ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/integration/waterfall/view.test.js :: 646 同PID各页独立卡片
    ✔ 646 同PID各页独立卡片 (109.6749ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/integration/waterfall/prefs-restart.test.js :: 648 重启恢复筛选模式
    ✔ 648 重启恢复筛选模式与白名单按键值校验 (88.0206ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 659 补扫不置顶
    ✔ 659 补扫不置顶 (0.9833ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 674 不置顶
    ✔ 674 不置顶 (0.9308ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/integration/waterfall/view.test.js :: 115 冻结与刷新替换
    ✔ 115 冻结与刷新替换 (126.0359ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/integration/waterfall/sort-key.test.js :: 643 展示来源PYD
    ✔ 643 展示来源PYD（含 B05-R6） (138.1686ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 647 p0p1连续与簇优先
    ✔ 647 p0p1连续与簇优先 (1.2895ms)
    ℹ tests 1   ℹ pass 1   ℹ fail 0    EXIT=0
```

### ⑤.4 未实现 17 条的状态复核

17 条（652—658、660—665、668—671）的指定证据全是 e2e／前端单测文件。本轮逐文件复核，**仍全部不存在**：

```text
  ABSENT tests/e2e/waterfall.spec.js
  ABSENT tests/e2e/blacklist.spec.js
  ABSENT tests/e2e/panel-list.spec.js
  ABSENT tests/e2e/topbar.spec.js
  ABSENT tests/unit/layout-model.test.js
```

且本轮改动面不含任何 `src/web/` 文件（②.1 的全仓枚举无 `src/web/` 条目）。⇒ 17 条状态**与上一轮相同：未实现，归属 @M2（665 为 @M3）**，无一条因整改而变化，也无一条可因整改而改判。

### ⑤.5 33 条汇总

| 类别 | 条数 | 本轮状态 |
|---|---:|---|
| 有证据且全量＋抽查通过 | 16 | 维持上一轮判定（已实现 11／部分 5 中除去受影响的 642、651 后的分布：4、641、645、647、1073 为部分；640、643、644、646、648、649、659、673、674、1034、1069 为已实现） |
| 未实现（归属 @M2／@M3） | 17 | 维持「未实现」，归属不变 |

**33 条中无一因本轮整改发生判定变化，且每一类都有对应的实跑或字节证据（核法 1—4）。**
---

## ⑥ I3 · 消费端反证（实跑原文）

### ⑥.1 全量测试

```text
ℹ tests 925
ℹ suites 0
ℹ pass 924
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 16226.0558
```

与作者自报（925／924／0／1）一致；较整改前 924／923／0／1 **净增 1 条**，即新增用例 `666 平台内ID序（入库顺序与平台ID序相反）`，无既有用例被删或改名。

### ⑥.2 四支校验器（末行与 EXIT）

```text
### node tools/verify-batch-plan.mjs
  PASS V1–V7
  EXIT=0
### node tools/verify-schedule.mjs
  PASS S6 后发需求对应 — 19 条
  PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
  EXIT=0
### node tools/verify-batch-table.mjs B05
  PASS T1 行数 — 表 153 / 计划 153
  PASS T2 seq 序列 — 153 条顺序一致
  PASS T3 id/原件/条目
  PASS T4 原文逐字
  PASS T5 状态与证据
  SKIP T6 无 fill.json
  统计：（待填） 153
  PASS BATCH-TABLE B05
  EXIT=0
### node tools/verify-readers.mjs
  PASS ZERO-READER keys=858
  EXIT=0
```

四条末行全 `PASS`、`EXIT` 全 0。`T6 SKIP` 与 `（待填）153` 因 `fill.json` 尚未建立，属正常前置态。

### ⑥.3 体积机检（12 种代码扩展名）

```text
  CODE_FILES=359
  COUNT_GT20K=0
```

文件数与整改前相同（无新增文件）；三个改动文件 `sort-key.js` 4040 B／`view.js` 3603 B／`snapshot.js` 3890 B，均远低于 20000 B。

### ⑥.4 git status 指定路径

```text
 M ledger/README.md
 M ledger/SCHEDULE.md
?? artifacts/B05/construction-plan.md
?? artifacts/B05/rule-table.md
```

**原始输出非空，字面条件未成立。** 逐条溯源：

```text
  2026-11-15 10:05:42  ledger/README.md
  2026-11-15 09:58:14  ledger/SCHEDULE.md
  2026-11-15 10:42:39  artifacts/B05/rule-table.md        b43b7d961d16f093…（102100 B）
  2026-11-15 16:10:56  artifacts/B05/construction-plan.md  484d5c4b9a28d89a…（143224 B）
```

四条 mtime 全部早于整改窗口起点（18:22:55）**至少 2 小时 12 分**；`rule-table.md` 与方案的哈希与上一轮完全一致（`b43b7d96…`／`484d5c4b…`）。`ledger/` 两条是 B03/B04 收口期的既有未提交改动，`??` 两条是 B05 产物从未提交（HEAD 停在 `1f3a277 B04 M1`）。**四条均非本轮整改引入。**

```text
$ ls artifacts/B05/fill.json
ls: cannot access 'artifacts/B05/fill.json': No such file or directory
```

`fill.json` 未创建、未修改。

**本席判定**：该子项按**判据意图成立**（整改窗口内账目与方案零改动，哈希与 mtime 双重佐证），按**字面不成立**（仓库既有未提交状态所致，本轮无法也不应由作者消除）。若主控要求字面成立，需先把 B03/B04 既有产物提交——那是仓库管理动作，不属整改范围，也不属本席权限。此点单列 ⑧ O-r2-2，供主控裁。

### ⑥.5 I3 小结

| 子项 | 要求 | 实况 | 判定 |
|---|---|---|---|
| 全量 `node --test` | 0 fail | 925／924／0／1 | 成立 |
| `verify-batch-plan` | 末行 PASS | `PASS V1–V7`，EXIT=0 | 成立 |
| `verify-schedule` | 末行 PASS | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，EXIT=0 | 成立 |
| `verify-batch-table B05` | 末行 PASS | `PASS BATCH-TABLE B05`，EXIT=0 | 成立 |
| `verify-readers` | 末行 PASS | `PASS ZERO-READER keys=858`，EXIT=0 | 成立 |
| `COUNT_GT20K` | =0 | 359 文件／0 超限 | 成立 |
| `git status` 指定路径 | 无输出 | 4 条输出，均早于整改窗口，哈希未变 | **字面不成立／实质成立**（O-r2-2） |

---

## ⑦ I4 · 增量资格结论

| 问题 | 事实 | 结论 |
|---|---|---|
| 是否新增文件？ | 否。`src`＋`tests` 文件数 377 未变；`find -newer` 无新增代码文件 | 不触发全量重判 |
| 是否改公开接口？ | `freeze(sortedCards, filter, initialPage = 1)` 增加**可选**第三参——域内函数，唯一调用方 `view.js:47`，非 HTTP 接口；`buildView`／`seekPage`／`locateRevealTarget`／`currentHead` 签名未变；`routes.js` 四端点未变 | 属**域内契约扩展**，不构成对外接口变更 |
| 是否改数据结构？ | 否。无新迁移、无表结构改动、无字段增删（`016` 仍是唯一相关迁移，本轮未触碰）；快照仍为内存态 | 不触发数据结构重判 |
| 是否改内部键契约？ | 是。`compareWorks` 的输入键 `workId` → `sourcePid`。生产者只有 `view.js:26-28` 与测试替身 `sort-key.test.js:15`，消费者只有 `view.js:33`（`grep -rn` 全仓核过） | 属**间接受影响面**，已按全量标准重判：643／647／659／674／666／667 六行全部单跑（④.1、⑤.3） |

**I4 判定：具备增量资格**，无需对全部小节按全量重判；受键契约变更波及的 6 行已按全量标准逐条重跑。
---

## ⑧ 观察项（只列，不计阻断）

| # | 位置 | 观察 | 处置建议 |
|---|---|---|---|
| O-r2-1 | `m1-report.md` §2 的 642 行 | 该行末仍写「P 侧缺口见 §5-1（**偏差，非待依赖**）」，与 §5 已改判的「待依赖 @B02（604/609）」**自相矛盾**。§2 是主控回填的记账入口，若照抄会把 642 落成「偏差」，依赖链断掉。 | **回填前必修**（改括号内六个字）。本轮不判阻断：F3 的两条硬条件（整改报告登记 @B02／账上未记已实现）均已成立，且 §2 的指针指向已改判的 §5-1 |
| O-r2-2 | `git status` 指定路径 | 字面不成立（4 条输出），实质成立（哈希与 mtime 证明整改窗口零改动）。与上一轮同态，非本轮引入。 | 由主控决定是否先提交既有产物使该检查字面可过；本席按实质判 |
| O-r2-3 | `m1-fix-r1.md` 表头 | 「涉及改动（全部在 `src/`、`tests/`，共 5 文件）」与实况不符——还改了 `artifacts/B05/m1-report.md`。该改动在 F3「改法 1／影响面」两处已明确申报。 | 表头改为「代码 5 文件＋报告 1 处」；下次整改注意 |
| O-r2-4 | `HANDOFF.md` | 18:25:58 被改，内容是本轮派单记录（「派 M1 一审增量 r2（席位 intl4，会话 `r275-b05-m1-review1`）」），早于作者首个代码改动（18:28:08）。 | 主控产物，无需处置 |
| O-r2-5 | `snapshot.js:36` | 首轮 O5 未修：`filter` 仍写进快照对象，`head()`（`:13-24`）不返回它，全仓无读取点——死数据仍在。 | 同首轮建议：要么随载荷返回（严格/宽松回显需要），要么不存 |
| O-r2-6 | `evidence/receipts.md:10` | 首轮 O6 未修，且**因本轮增行更偏**：仍引用 `sort-key.js:51-56`，该文件现为 65 行；`51-56` 现在落在 `compareWorks` 的 `postedAt` 段，GM-020 排尾段实际在 `:52-53`。 | 改为 `:52-53`，一行改动 |
| O-r2-7 | `reveal.js:16` | 首轮 O9 未变：`spawn('explorer', ['/select,', path])` 的 argv 形态仍未真机验证；`696` 只断言入参。 | M2/M3 真机验一次 |
| O-r2-8 | `snapshot.js:67-72` | 首轮 O10 未变：`anchorByCurrent` 按 `workId` 找锚点，同 PID 多页会命中首个（p0），锚点页可能偏。 | 锚点键加 `pageKey` 前需先定 651 键值语义 |
| O-r2-9 | `filter.js:8,19,23,29,35` | 首轮 O1 未变：五个导出在 `src/` 内仍 0 生产调用方。 | M2 接线时核销，否则成第 4 项违规 |
| O-r2-10 | 全批归属 | 首轮 O11 未变：17 条未实现行的归属仍只有散文，`fill.json` 未建，`depends` 无机读载体。 | 回填时写 `@M2`／`@M3` 机读值 |
| O-r2-11 | `repository.js:7` | 首轮 O12 未变：`library/naming.js` 跨域 import 仍未在 §3.3 跨域登记表逐行落位。 | 回填时登记一行 |

**已修销的观察项**：首轮 O2（`view.js:37` 键名字面量）→ 本轮改为 `WATERFALL_BLACKLIST` 常量（`view.js:10,38`），**已闭环**。
---

## ⑨ 五项最高要求认定

### 1. 功能完整 —— **成立**

- 39 条逐条判：**已实现 15／部分 7／未实现（有归属）17／FAIL 0**。较上一轮（11／5／17／6）净变化：4 条 FAIL 转已实现（650／666／667／672），2 条 FAIL 转部分并各带明确归属（642 → `@B02（604/609）`、651 → `@M2`）。
- 三处阻断全部闭环，且**不是靠改用例断言凑绿**：
  - F1 改的是 `freeze` 与 `buildView` 的构造顺序（页码与画面同出一个 `head()`）；用例新增的是**跨页** `items` 断言，旧实现必红（本席已用公开 API 复刻旧形状验证）。
  - F2 改的是比较器的**数据源**（自增 id → 展示来源平台 ID）；新增用例构造「入库序与平台 ID 序相反」，旧实现必红。
  - F3 不改代码，改的是**定性**与**归属**（批内偏差 → 待依赖 @B02 604/609），并按「账上不得记已实现」落档。
- 未交付 17 条逐条有归属（@M2／@M3），符合批次收口第一段③。
- 证据全部可运行：全量 925／924／0，9 条受影响用例＋8 条抽查用例单跑全绿，自建夹具 17 项断言全 PASS。

### 2. 模块化 —— **成立**

- `CODE_FILES=359 / COUNT_GT20K=0`；改动三文件 4040／3603／3890 B。
- 依赖方向未变：`routes → view → 纯函数 → repository → db`；本轮未新增跨层 import（`view.js` 只多 import 同域 `sort-key.js#sourcePidOf` 与 `prefs.js#WATERFALL_BLACKLIST`）。
- 领域可脱离 UI 测：新增的 `sourcePidOf` 与既有 `postedAtOf` 同型，`node --test` 直接覆盖。
- 无新文件、无新层、无组合根变更。

### 3. 禁止补丁套补丁 —— **成立**

- F1 的修法是**删掉返回处的页码覆写**，让页码从同一 `head()` 出——这是消除补丁，不是叠加补丁。
- F2 的修法是**换数据源**（`workId` → 展示来源 `sourcePid`），不是「在比较器外再加一层修正」；`compareWorks` 仍是唯一权威（全仓仅 `view.js:33` 一个调用点）。
- F3 无兼容层、无第二实现：P 侧将来接线走既有 `toPostedAtMs` 符号与既有透传链，不改迁移。
- `work_source` 写入点仍唯一（`admission.js:49`）；016 迁移未动。

### 4. 禁止给不存在的东西加判定、校验 —— **成立（首轮 O1 仍需在 M2 核销）**

- 未加越界钳制：锚点页由索引推出、数学上必 ≤ pageCount，代码里确实没有 `Math.min` 一类防御分支。
- `sourcePid` 两侧为 null 时落页号秩：不是防御分支，是确定性排序的必需语义，且**实际不可达**——`displaySource` 非空时 `sourcePid` 必非空（`work_source.source_pid` 为 `NOT NULL`，且 `UNIQUE (source, source_pid)`），`displaySource` 为空时两侧同属 `MAX_SAFE_INTEGER` 秩、均为 null。比较器注释（`sort-key.js:57-60`）已写明该契约。
- 未新增公开面：无新端点；`sourcePidOf` 有生产调用方 `view.js:28`，不属「无调用方导出」。
- 首轮 O1（`filter.js` 五个导出 0 调用方）未变，仍须 M2 核销。

### 5. 必须留下良好的修改空间 —— **成立**

- 改排序只动 `sort-key.js` 的键取值与一段比较；改锚点切页只动 `freeze` 的可选第三参与 `buildView` 一行；改键名只动 `prefs.js`（O2 常量化后 `view.js` 不再有字面量）。
- 同一事实单一表示：页码只在 `head()` 一处产生（首轮 F1 正是「两处表示」的后果，本轮已消解）；并列键只在 `view.js:28` 一处产生。
- 键面注释（`sort-key.js:57-60`）写明数值序契约与多来源取展示来源的确定规则，后人可循。

### 总认定

五项**同时成立**。三处阻断闭环、无新增阻断；观察项 11 条均为非阻断且有明确处置。

---

## ⑩ 结论

- **F1 关闭**：`view.js:46-48` 页码与画面同源，自建夹具 11 项 PASS（含跨页锚点、40／41 张边界、seek 同源、refresh 同源）；旧形状复现 `page=2 items=[1..40] contains42=false` 必红。
- **F2 关闭**：`sort-key.js:25-28` 与 `:56-63` 并列键改平台作品 ID 数值序，自建夹具 6 项 PASS（含入库序相反、数值序、多来源、三次重建同序、跨平台秩、多页页序）。
- **F3 关闭**：代码仍无 P 侧采集（与申报一致；`backfill.js` 未触碰，`grep` 仅 1 处透传）；整改报告与 `m1-report.md` §5 均改判为**待依赖 @B02（604/609）**；`fill.json` 不存在、`rule-table.md` 642 行仍 `（待填）`、哈希未变——账上未记已实现。

整改后 39 条分布：**已实现 15／部分 7／未实现（有归属）17／FAIL 0**。

遗留（不阻断，但请在回填前处理）：O-r2-1（`m1-report.md` §2 的 642 行旧定性未同步，照抄回填会把 642 落成「偏差」）、O-r2-6（`receipts.md` 行号因本轮增行更偏，应为 `:52-53`）、O-r2-2（`git status` 字面项待主控裁定）。

FIRST_REVIEW: PASS/0
