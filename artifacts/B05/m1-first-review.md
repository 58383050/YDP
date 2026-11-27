# B05 施工 · M1 一审报告（读模型与排序筛选，服务端）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**……勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**……超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象与依据：

- 候选字节：`FILE=377 BYTES=24982` / `SHA=6f2c93cb60a60fe4481bbc10f9e696e70c0bbbb74b8c775b04a53457c4fd1835`（主控给定，本席复算一致，见 §1）。
- 义务表：`D:/tmp/b05-m1-obligations.md`（`EXPECTED=39 EXTRACTED=39`，`MISSING=0`），本席只读不改，判据只认此表。
- 作者自证：`artifacts/B05/m1-report.md`（19601 B / 218 行）**只作线索**，其每一条结论均由本席独立复跑或探针复核；作者未提供证据的结论一律不作证据。
- 审核方式：只读。临时脚本全部落 `D:/tmp/`；未改 `src/`、`tests/`、`artifacts/B05/construction-plan.md`、`artifacts/B05/rule-table.md`、`ledger/`。

末行：`FIRST_REVIEW: FAIL/3`

---

## 1. 候选指纹复算（开工／收工两次）

指纹口径：`src`＋`tests` 全文件，路径升序，每行 `sha256[:16] 空格 8 位右对齐字节数 两空格 相对路径`，以 `\n` 连接后末尾再补一个 `\n`，整体取 sha256。脚本 `D:/tmp/b05-fp.cjs`。

**开工（读任何代码之前）：**
```text
FILE=377 BYTES=24982
SHA=6f2c93cb60a60fe4481bbc10f9e696e70c0bbbb74b8c775b04a53457c4fd1835
```

**收工（全部 E01—E08 与探针跑完之后）：**
```text
FILE=377 BYTES=24982
SHA=6f2c93cb60a60fe4481bbc10f9e696e70c0bbbb74b8c775b04a53457c4fd1835
```

两次一致，且与主控给定值一致 → 本席未改动仓库任何被指纹覆盖的字节。

同时复核判据文件未被改动：

```text
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195 *artifacts/B05/rule-table.md   (102100 B)
484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606 *artifacts/B05/construction-plan.md   (143224 B)
```

---

## 2. E01 · 39 条 seq 逐条对照表（记账入口）

口径：一行一 seq，不抽样、不合并、不跳过。`承载 文件:行` 为本席亲自打开文件核对到的行号；`用例名或命令` 为本席亲自 `node --test --test-name-pattern` 跑过的名字；`自跑结论` 只写本席实跑结果，不引作者自证。

汇总：**已实现 11 ／ 部分 5 ／ FAIL 6 ／ 未实现（有归属）17 ＝ 39**。

| seq | 承载（文件:行） | 用例名／命令 | 自跑结论 |
|---:|---|---|---|
| 4 | `src/server/waterfall/filter.js:12` `applyBlacklist`；`src/server/waterfall/prefs.js:76` `exportBlacklist`／`:81` `importBlacklist`；`src/server/crawl/task-routes.js:9,23,64` 白名单 | `4 黑名单只隐藏不删数据`（U/filter）；`4 黑名单经 ui_pref 生效（不删数据）`（I/view:181）；`651 位置锚点`（I/prefs-restart:55-57 导入导出断言） | **部分**：隐藏、不删数据、导入导出纯函数有证据；`WW/BL` 名单 UI 与 e2e `tests/e2e/blacklist.spec.js::'4 复制导入导出'` —— 该文件**不存在**，归 @M2 |
| 640 | `src/server/identity/repository.js:245`（`ensureArtistFromFolder` 内 `setSelection`）；`src/server/identity/binding.js:206` | `640 首次收录默认勾选`（I/view:12）；`640 否认后独立建档默认勾选`（I/binding） | **已实现**：两入口各一断言；未新建表/写者，`registerArtist` 未被塞默认勾选 |
| 641 | `src/server/waterfall/filter.js:29` `excludeDownloaded`／`:35` `onlyUndownloaded` | `641 两谓词互不等价`（U/filter） | **部分**：两谓词语义分别成立；但全仓 `src/` 对其**0 处生产调用**（O1），义务「有链」只到单测 |
| 642 | `src/server/platform/adapters/posted-at.js`；`adapters/yandere.js:51`；`adapters/danbooru.js:43`；`works/backfill.js:125`；`works/admission.js:49`；`db/migrations/016_waterfall_meta.sql`；`waterfall/sort-key.js:17` | `642 上传日期非created_at`（U/sort-key）；`642 posted_at 写入链`（I/view:26） | **FAIL（F3）**：Y/D 写入链闭环；**P（Pixiv）侧 `pRecord`（`backfill.js:53-65`）从不产出 `postedAt`，`posted_at` 恒写 null** |
| 643 | `src/server/waterfall/sort-key.js:9` `displaySourceOf`（消费 `platform/priority.js#pick`） | `643 展示来源PYD（含 B05-R6）`（I/sort-key） | **已实现**（image 维）；名称/标签维随 @M2，作者已在报告 §2 声明 |
| 644 | `artifacts/B05/evidence/receipts.md:7-12`（登记，无代码） | 登记文本本身 | **已实现（登记成立）**；引用 `sort-key.js:51-56` 越界（该文件仅 51 行）见 O6 |
| 645 | `src/server/waterfall/filter.js:8,19,23`；`src/server/waterfall/repository.js:81`（`present` 装配） | `645 已删除态`（I/view:198）；`645 已删除态可辨识标签`（U/filter） | **部分**：数据前提（不丢历史、`present` 可辨）有证据；`DELETED_LABEL`／`deletedLabelOf` **0 生产调用方**，角标渲染归 @M2 |
| 646 | `src/server/waterfall/repository.js:67-84`（distinct `page_key` → 一页一卡） | `646 同PID各页独立卡片`（I/view:69） | **已实现**：`owned`／`relPath` 各页独立成立 |
| 647 | `src/server/waterfall/sort-key.js:30` `pageRank` | `647 p0p1连续与簇优先`（U/sort-key，仅前半） | **部分**：p0→pN 连续已实现；簇优先 `SIM/CLUS:clusterPriority` 归 @M5 |
| 648 | `src/server/waterfall/prefs.js:7-14,34`；`src/server/crawl/task-routes.js:9,23,64` | `648 重启恢复筛选模式与白名单按键值校验`（I/prefs-restart:13） | **已实现**：新开库连接重读值原样；按键分派 400/404 成立 |
| 649 | `src/server/waterfall/repository.js:88-98`（只读 `artist_selection`） | `649 勾选名单持久`（I/view:85） | **已实现**：消费不复制 |
| 650 | `src/server/waterfall/snapshot.js:65` `anchorByCurrent`；`src/server/waterfall/view.js:42-47` | `650 后台更新保位`（I/view:211） | **FAIL（F1）**：`page` 被覆写为锚点页、`items` 仍是第 1 页；用例只断言 `page`／`anchor`，**从不断言 `items`** |
| 651 | `src/server/waterfall/prefs.js:11` `waterfall_anchor`；`prefs.js:34` `validatePrefValue` | `651 位置锚点`（I/prefs-restart:46） | **FAIL（F1）**：只验键值持久＋校验，无「回到上次浏览作品附近」的画面语义；e2e `tests/e2e/waterfall.spec.js` **不存在** |
| 652 | 无（`WW/WC:statusBadge` 前端面） | 无；`tests/e2e/waterfall.spec.js` 不存在 | **未实现**（归 @M2，作者 §2 声明「服务端契约已定型」） |
| 653 | 无（`WW/VFC`＋`WW/WP` 前端面） | 无；同上文件不存在 | **未实现**（归 @M2/M3） |
| 654 | 无（`WW/WP:onSelectionChange` 前端面） | 无；同上文件不存在 | **未实现**（归 @M2） |
| 655 | 无（`WW/WC:coverStyle` 前端面） | 无；同上文件不存在 | **未实现**（归 @M2） |
| 656 | 无（`WW/LAYOUT:rowSpan` 前端面） | `tests/unit/layout-model.test.js` 不存在 | **未实现**（归 @M2） |
| 657 | 无（负向枚举，e2e 面） | 无；同上文件不存在 | **未实现**（归 @M2） |
| 658 | 无（负向枚举，e2e 面） | 无；同上文件不存在 | **未实现**（归 @M2） |
| 659 | `src/server/waterfall/sort-key.js:40-51`（比较器无置顶分支） | `659 补扫不置顶`（U/sort-key） | **已实现** |
| 660 | 无（`B03/AP` 既有排序，M1 未触碰） | `tests/e2e/panel-list.spec.js` 不存在 | **未实现**（归 @M2） |
| 661 | `src/server/waterfall/routes.js:12-30`（GET 快返，无全量阻塞） | `M1 端点：GET /api/waterfall、GET /page、POST /refresh`（I/routes）只证端点存在 | **未实现**（归 @M2）：阻塞「0 命中」无 e2e 反证 |
| 662 | 无（`B03/AP` 既有多选，未改） | `tests/e2e/panel-list.spec.js` 不存在 | **未实现**（归 @M2） |
| 663 | 无（M1 无前端滚动代码） | 无 | **未实现**（归 @M2） |
| 664 | 无（`WW/WM:virtualWindow` 前端面） | `tests/unit/layout-model.test.js` 不存在 | **未实现**（归 @M2） |
| 665 | 无（负向枚举，topbar 面） | `tests/e2e/topbar.spec.js` 不存在 | **未实现**（归 @M3） |
| 666 | `src/server/waterfall/sort-key.js:49` `a.workId - b.workId` | `666 平台内ID序与PYD并列`（U/sort-key） | **FAIL（F2）**：`workId` 来自 `repository.js:74` `row.work_id`＝内部自增 `work.id`，**不是平台作品 ID** |
| 667 | `sort-key.js:40`＋`view.js:17-34`＋`repository.js:14`（GATES→REPO→VIEW） | `667 全局旧到新PYD稳定ID`（U/sort-key）；`667 生产调用链`（I/view:99） | **FAIL（F2）**：全局旧→新成立；「作品 ID 稳定」不成立 |
| 668 | 无（`WW/WC:sourceIdDisplay` 前端面） | 无；`waterfall.spec.js` 不存在 | **未实现**（归 @M2） |
| 669 | 无（`B03/AP` 画师搜索未改） | `panel-list.spec.js` 不存在 | **未实现**（归 @M2） |
| 670 | `src/server/waterfall/filter.js:12`（黑名单是隐藏、非正向筛选） | 无 e2e | **未实现**（归 @M2） |
| 671 | `src/server/waterfall/sort-key.js:40-51`（无平台过滤分支） | 无 e2e | **未实现**（归 @M2） |
| 672 | `src/server/waterfall/snapshot.js:65`＋`view.js:42-47` | `672 普通批次更新保位（整轮重排例外随 688/M5）`（I/view:231） | **FAIL（F1）**：用例只有 2 张（锚点必落第 1 页），`items` 断言恰好成立；跨页同缺陷未被暴露 |
| 673 | 跟随 646／647 | 随 646/647 证据 | **已实现（跟随）**；647 簇优先段随 @M5 |
| 674 | `src/server/waterfall/sort-key.js:40-51`；DPY 标记点本批未接线 | `674 不置顶`（U/sort-key） | **已实现**：比较器无置顶分支；DPY 标记点随 751—761 |
| 1034 | `artifacts/B05/evidence/receipts.md` §seq 1034；跟随 646/647 | 随 646/647 证据＋登记 | **已实现（跟随＋登记成立）** |
| 1069 | 跟随 674／659 | 随 `659`／`674` 用例 | **已实现（跟随）** |
| 1073 | 跟随 648/651/650/672/664/683 | 随 648/651/650/672 证据 | **部分**：648 成立；651/650/672 受 F1 阻断；664/683 随 @M2/@M5 |

**计数校验**：已实现 11（640、643、644、646、648、649、659、673、674、1034、1069）＋部分 5（4、641、645、647、1073）＋FAIL 6（642、650、651、666、667、672）＋未实现 17（652—658、660—665、668—671）＝ **39**，与 `EXPECTED=39` 相等，无漏行、无重行。

### 2.1 阻断项根因与复现（3 项）

#### F1（阻断 · 覆盖 seq 650／651／672）：锚点页只改了页码，没改画面

`src/server/waterfall/view.js:42-47`：

```js
  function buildView({ strict, anchorWorkId } = {}) {
    const cards = sortedCards(currentBlacklist());
    const result = store.freeze(cards, { strict: strict ?? null });
    const anchor = store.anchorByCurrent(cards, anchorWorkId);
    return { ...result, page: anchor?.page ?? result.page, anchor };
  }
```

`result` 是第 1 页的冻结结果（`items` 来自 `snapshot.freeze` 的首屏切片）；第 46 行只把 `page` 覆写成锚点所属页，`items` 原样返回。于是返回载荷自称「第 2 页」而内容仍是第 1 页。

探针 `D:/tmp/b05-anchor-probe.mjs`（播种 45 张，`anchorWorkId: 42`，走 `view.buildView` 生产入口）：

```text
page= 2 items.length= 40
first workId= 1 last workId= 40
contains 42? false
```

`page` 声称 2，`items` 却是 workId 1—40（第 1 页），锚点作品 42 **不在返回内容里**。这直接违反 seq 650「以当前浏览作品为锚点保位」与 seq 651「重启优先回到上次浏览作品附近」的义务语义，且 `anchor` 与 `items` 在同一载荷内自相矛盾。

用例为何没抓到：`tests/integration/waterfall/view.test.js:219-228` 的 `650 后台更新保位` 只断言 `head.page === 2`、`rebuilt.page === 2`、`rebuilt.anchor`，**全文无一条 `items` 断言**；`672`（:242）虽有 `items` 断言，但视图只有 2 张，锚点必落第 1 页，`items` 与 `page` 恰好一致，缺陷不可见。

这不是「措辞问题」而是可复现的功能错位：客户端拿到的页码与画面不一致，翻页、滚动定位、恢复都会落在错的内容上。

#### F2（阻断 · 覆盖 seq 666／667）：并列打破用的是内部自增 id，不是平台作品 ID

`src/server/waterfall/sort-key.js:49`：

```js
  if (a.workId !== b.workId) return sign(a.workId - b.workId);
```

`a.workId` 的来源：`view.js:27` `workId: card.workId` ← `repository.js:74` `workId` ← `repository.js:52` `const workId = row.work_id;`，即本地 `work.id` 自增主键。平台作品 ID 在 `card.sources[].sourcePid`（`repository.js:30`）。

seq 666 的义务原文是「平台内按**作品 ID** 旧到新」，GM-199 的口径是平台作品 ID 序。自增 id 与平台 ID 序不一致：补扫、跨账号合并、乱序入库都会让两者分叉。

探针 `D:/tmp/b05-tie-probe.mjs`（两张 Y 作品同 `postedAt: 100`，先入库 `sourcePid '900'`、后入库 `sourcePid '100'`）：

```text
order= [ { workId: 1, sourcePid: '900' }, { workId: 2, sourcePid: '100' } ]
```

平台 ID 序应为 `100` → `900`，实际输出 `900` → `100`，按入库顺序排列。用例 `666 平台内ID序与PYD并列` 之所以绿，是因为夹具恰好按平台 ID 升序播种，自增 id 与平台 ID 同序，无法区分。

#### F3（阻断 · 覆盖 seq 642）：Pixiv 侧 `posted_at` 从不采集，恒为 null

`src/server/platform/works/backfill.js:53-65` 的 `pRecord` 只产出 `source`／`sourcePid`／`originUrl`／`pages`，**无 `postedAt` 字段**；`:125` `postedAt: w.postedAt ?? null` 对 P 记录恒取到 `undefined`，落库为 null。`admission.js:49` 是唯一写点，写的就是这个 null。

`grep -rn "postedAt" src/server/platform/works/backfill.js` 的全部命中只有 `:125` 一处（透传）——P 路径没有任何赋值点。

seq 642 的义务是「按**原来源平台**实际上传日期、旧图优先有链」，P 是三个原来源平台之一。P 侧全部作品 `posted_at = null` → `compareWorks`（`sort-key.js:44-45`）把它们一律排到全局末尾（GM-020 技术异常路径）。即：**只要作品主要来自 Pixiv，整个瀑布流的顺序就不是「旧→新」，而是「有日期的旧→新，然后全部 Pixiv 堆尾」**。这不是「缺一个可选字段」，是把一个平台的排序整体打散。

作者报告 §5-1 把此点定性为「批内偏差，非待依赖」。本席不认同这个定性：义务段要求「按原来源平台实际上传日期」有链，P 侧**根本没有这条链**；且报告同一段自陈「要取得上传日期须对每个 illust 加一次 `/ajax/illust/:id` 详情请求」——这是 B02 的采集面（604/609），属**跨批依赖**，不是本批可自行消化的偏差。定性错误会影响记账（偏差 vs 待依赖 在账上走不同字段），故单列为阻断项，要求作者改判并登记依赖。

三处 F1／F2／F3 均为**功能缺漏**（可运行证据与义务段不符），按派单规则「功能缺漏必阻断」，不得降级为观察项。
---

## 3. E02 · 抽跑用例的实际输出（12 条，逐条单跑）

命令形态：`node --test --test-name-pattern="<用例名>" <文件>`，每条单独起进程，`EXIT` 为该进程真实退出码。以下为原样输出（`✔` 行为 node 自带 TAP 摘要，`EXIT` 行为本席附加）。

```text
### tests/unit/waterfall/sort-key.test.js :: 642 上传日期非created_at
    ✔ 642 上传日期非created_at (2.5084ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 666 平台内ID序与PYD并列
    ✔ 666 平台内ID序与PYD并列 (1.0484ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/sort-key.test.js :: 667 全局旧到新PYD稳定ID
    ✔ 667 全局旧到新PYD稳定ID (1.6336ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/filter.test.js :: 641 两谓词互不等价
    ✔ 641 两谓词互不等价 (1.0634ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/unit/waterfall/paging.test.js :: 114 超大页归末页（确证后）与未确证如实报
    ✔ 114 超大页归末页（确证后）与未确证如实报 (1.3728ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 650 后台更新保位
    ✔ 650 后台更新保位 (1008.4844ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 642 posted_at 写入链
    ✔ 642 posted_at 写入链 (186.3081ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/view.test.js :: 645 已删除态
    ✔ 645 已删除态 (118.5012ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/prefs-restart.test.js :: 651 位置锚点
    ✔ 651 位置锚点 (81.2637ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/routes.test.js :: M1 端点
    ✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (1028.9723ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/binding.test.js :: 640 否认后独立建档默认勾选
    ✔ 640 否认后独立建档默认勾选 (98.2677ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
### tests/integration/waterfall/sort-key.test.js :: 643 展示来源PYD
    ✔ 643 展示来源PYD（含 B05-R6） (136.0534ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0
    EXIT=0
```

**E02 结论**：12/12 全部 `pass 1 / fail 0 / EXIT=0`，报告里的用例名与实跑名**逐字一致**，无「报告有、跑不出」的用例。本批 8 个 M1 测试文件共 30 条用例，其余 18 条本席在前轮已逐条单跑通过，本轮抽跑 12 条未发现退化。

**但 E02 通过不等于义务成立**：`650 后台更新保位`、`666 平台内ID序与PYD并列`、`667 全局旧到新PYD稳定ID`、`642 上传日期非created_at`、`642 posted_at 写入链` 这 5 条恰恰是绿的，而它们承载的义务段在探针下不成立（§2.1）。用例绿只说明**用例本身断言到位的那部分**成立，说明不了义务段成立——这正是 F1/F2/F3 必须由探针而非用例判定的原因。
---

## 4. E03—E08 逐项实跑输出原文

### E03 · 迁移连跑两次 + 表结构

脚本 `D:/tmp/b05-mig.cjs`：在临时库上调用生产 `src/server/db.js#migrate` 两次，再读 `user_version` 与 `PRAGMA table_info(work_source)`、`PRAGMA index_list`。

```text
MIGRATE_RUN1 user_version = 16
MIGRATE_RUN2 user_version = 16
WORK_SOURCE_COLS = id:INTEGER:notnull=0:pk=1 | work_id:INTEGER:notnull=1:pk=0 | source:TEXT:notnull=1:pk=0 | source_pid:TEXT:notnull=1:pk=0 | status:TEXT:notnull=1:pk=0 | origin_url:TEXT:notnull=0:pk=0 | posted_at:INTEGER:notnull=0:pk=0
INDEXES = idx_work_source_posted_at(nonunique), sqlite_autoindex_work_source_1(unique)
IDX_COLS = posted_at
```

对方案 §4 的 016 行（`ALTER TABLE work_source ADD COLUMN posted_at INTEGER` ＋ `CREATE INDEX idx_work_source_posted_at ON work_source (posted_at)`）：

| 方案要求 | 实测 | 判定 |
|---|---|---|
| 新列 `posted_at` 存在 | `posted_at:INTEGER:notnull=0` | 一致 |
| 类型 INTEGER（毫秒 epoch） | `INTEGER` | 一致 |
| 可空（GM-020 缺失即 null） | `notnull=0` | 一致 |
| 索引名 `idx_work_source_posted_at` | 存在 | 一致 |
| 索引列仅 `posted_at` | `IDX_COLS = posted_at` | 一致 |
| 二次执行幂等 | 两次均 `user_version = 16`，无报错 | 一致 |

E03 **通过**。迁移只追加不改旧表，符合第 3 项。

### E04 · `posted_at` 采集链与排序/筛选/分页/冻结的单一权威

`posted_at` 全仓写入点（唯一）：

```text
$ grep -rn "INSERT INTO work_source" src/
  src/server/platform/works/admission.js:49:        'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
```

`src/` 内 `posted_at` 的全部出现（除该 INSERT）：

```text
  src/server/platform/adapters/posted-at.js:6       (注释：统一归一为毫秒 epoch 写入 work_source.posted_at)
  src/server/waterfall/repository.js:30             (SELECT ... posted_at AS postedAt)
  src/server/waterfall/sort-key.js:15               (注释)
  src/server/waterfall/view.js:16                   (注释)
```

无 `UPDATE work_source SET posted_at`、无第二处 INSERT → **写入点单一**，链为 `adapter（toPostedAtMs）→ backfill（透传）→ admission.insertWorkSource（唯一写）→ repository.sourcesOf（唯一读）→ sort-key.postedAtOf（唯一取值）`。

其余四类权威：

| 语义 | 唯一权威 | 复核 |
|---|---|---|
| 排序 | `waterfall/sort-key.js:40` `compareWorks` | `grep` 全仓无第二处比较器；`view.js:32` 只调用 |
| 筛选 | `waterfall/filter.js:12` `applyBlacklist` | `view.js:19` 唯一调用点 |
| 分页 | `waterfall/paging.js` `PAGE_SIZE` | `snapshot.js:7` 唯一 import；无字面量 40 散落（见 O5） |
| 冻结 | `waterfall/snapshot.js` | `view.js:9` 唯一 import；`snapshot` 无外部复制 |

E04 **通过（结构性单一权威成立）**。注意：单一权威成立不代表权威实现正确——F2 就是「唯一权威写错了键」。

### E05 · 分层与调用方向

```text
$ grep -rn "from '.*web/" src/server/
  （0 命中）

$ grep -rn "from '.*server/" src/web/
  （0 命中）
```

`waterfall/` 的全部 import：

```text
  repository.js:7   import { parseImageName } from '../library/naming.js';
  reveal.js:5       import { spawn as nodeSpawn } from 'node:child_process';
  reveal.js:6       import path from 'node:path';
  services.js:5-10  gates / priority / ui-prefs / repository / view / reveal（组合根装配）
  snapshot.js:7     './paging.js'
  view.js:7-10      './sort-key.js' './filter.js' './snapshot.js' './prefs.js'
```

- 领域内只向下依赖（`view → 纯函数 → repository`），无反向 import，无环。
- `waterfall/` 不 import `src/web/`；`src/web/` 不 import `src/server/`。
- 跨域只有 `library/naming.js`（`parseImageName`，只读纯函数）与组合根 `services.js` 的四个装配 import，方向均为「瀑布流域 → 被依赖域」，无被依赖域反向 import 瀑布流。
- 纯函数（`sort-key`／`filter`／`paging`）不 import db、不 import 任何 `src/web/`，可脱离 UI 单测（30 条 M1 用例中 12 条为纯函数单测）。

E05 **通过**。

### E06 · 体积机检与新增文件核对

体积（12 类代码扩展名，与 `pre-commit` 钩子同口径）：

```text
  CODE_FILES=359
  COUNT_GT20K=0
```

`src/server/waterfall/` 实际文件（**10 个**，方案 §6.1 预拆清单为 9 个）：

```text
  2154 filter.js
  1564 paging.js
  4732 prefs.js
  4935 repository.js
  1189 reveal.js
  2485 routes.js
  1292 services.js
  3612 snapshot.js
  3018 sort-key.js
  3337 view.js
```

`git status --porcelain -- src tests` 中本批新增（`??`）且属 B05 M1 的条目：

```text
  ?? src/server/waterfall/            （10 文件）
  ?? src/server/crawl/startup.js
  ?? src/server/platform/adapters/posted-at.js
  ?? src/server/db/migrations/016_waterfall_meta.sql
  ?? tests/unit/waterfall/            （3 文件）
  ?? tests/integration/waterfall/     （5 文件，含 _waterfall-fixture.js）
```

核对方案 §6.1 的 9 件预拆清单 → 实际 10 件，多出 `services.js`（1292 B）；另有 `crawl/startup.js`（1317 B）、`posted-at.js`（1109 B）、`_waterfall-fixture.js`（4631 B）三件不在 §6.1 清单内。四件均已在报告 §5-3／§5-4 声明，除 `posted-at.js` 未列入报告 §3 新增表（见 O3）。

E06 **通过**（`COUNT_GT20K=0`）；计划外新增已声明，计入观察项。

### E07 · 四支校验器

```text
### node tools/verify-batch-plan.mjs
  PASS V1–V7
  EXIT=0
### node tools/verify-schedule.mjs
  PASS S5 批次表与项数
  PASS S6 后发需求对应 — 19 条
  PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
  EXIT=0
### node tools/verify-batch-table.mjs B05
  SKIP T6 无 fill.json
  统计：（待填） 153
  PASS BATCH-TABLE B05
  EXIT=0
### node tools/verify-readers.mjs
  PASS ZERO-READER keys=858
  EXIT=0
```

四条末行均 `PASS`，`EXIT` 均 0，与报告 §4 一致。`verify-batch-table.mjs B05` 输出 `SKIP T6 无 fill.json` 与 `（待填）153`——B05 尚无 `fill.json`，T6 未执行，属正常前置状态（见 E08）。

### E08 · 账目／方案未被改动 + `fill.json` 未创建

```text
$ git status --porcelain -- artifacts/B05/rule-table.md ledger/ artifacts/B05/construction-plan.md
 M ledger/README.md
 M ledger/SCHEDULE.md
?? artifacts/B05/construction-plan.md
?? artifacts/B05/rule-table.md
```

原始输出**非空**。逐条溯源（mtime 与哈希）：

```text
  2026-11-15 10:05:42  ledger/README.md
  2026-11-15 09:58:14  ledger/SCHEDULE.md
  2026-11-15 10:42:39  artifacts/B05/rule-table.md      b43b7d961d16f093…  (102100 B)
  2026-11-15 16:10:56  artifacts/B05/construction-plan.md  484d5c4b9a28d89a…  (143224 B)
```

本批施工窗口（`src/server/waterfall/view.js` 17:46:39 至 `src/server/main.js` 18:00:25，报告 18:04:44 落盘）**晚于**上述全部 mtime 至少 1 小时 42 分。`rule-table.md` 与方案的哈希与方案收口时记录一致，`ledger/` 两条为 B04 收口期的既有未提交改动（HEAD 尚停在 B03 期之前，全仓未提交属既有状态）。`??` 两条是 B05 产物从未提交，不是 M1 期间新建。

```text
$ ls artifacts/B05/fill.json
ls: cannot access 'artifacts/B05/fill.json': No such file or directory
```

`fill.json` 未创建、未修改。`artifacts/B05/` 下无任何 `fill.json` 变体。

E08 **实质通过**：账目与方案在 M1 施工窗口内**零改动**；`fill.json` 不存在。原始输出非空是仓库既有未提交状态所致，已列入 O4，不构成本批违规。
---

## 5. 观察项（只列，不计阻断）

| # | 位置 | 观察 | 建议处置 |
|---|---|---|---|
| O1 | `filter.js:8,19,23,29,35` | `DELETED_LABEL`／`isDeleted`／`deletedLabelOf`／`excludeDownloaded`／`onlyUndownloaded` 五个导出在 `src/` 内**0 生产调用方**（`grep -rn` 仅命中定义处）。seq 641「两谓词有链」、seq 645「显示与筛选有链」的「链」目前只到单测。 | 方案 §7 把 641/645 的验法定为单测，作者是执行方案，不单独判违规；但 M2 接线时必须核销，否则这五个面即成第 4 项所指的「无调用方公开面」。 |
| O2 | `view.js:37` | `prefs.get('waterfall_blacklist')` 用了**字面量**，而 `prefs.js:14` `WATERFALL_PREF_KEYS` 已导出同一键名。同一事实两处表示，键名改名会漏改。 | 改 import 常量，一行改动。 |
| O3 | 报告 §3 | `src/server/platform/adapters/posted-at.js`（1109 B）是新增文件，但报告 §3「新增」表**未列**该行（只在 §2 的 642 承载点里出现）。账目载体缺一行。 | 补一行，不改代码。 |
| O4 | 仓库状态 | E08 的 `git status` 原始输出非空（`M ledger/README.md`、`M ledger/SCHEDULE.md`、`?? rule-table.md`、`?? construction-plan.md`）。mtime 与哈希证明均早于 M1 施工窗口，属既有未提交状态。 | 建主干后统一提交；不影响本批判定。 |
| O5 | `snapshot.js:34` | `filter`（`{ strict }`）被写进快照对象，但 `head()`（:15-26）不返回它，全仓无读取点 → 存了不用。 | 要么随载荷返回给前端（严格/宽松模式回显需要），要么不存。当前是死数据。 |
| O6 | `evidence/receipts.md:10` | 引用 `src/server/waterfall/sort-key.js:51-56`，但该文件**只有 51 行**（第 51 行是 `}`）。GM-020 排尾逻辑实际在 `:44-45`。 | 改行号，不改语义。 |
| O7 | `routes.js:16-25` | `GET /api/waterfall` 只接 `strict`／`anchorWorkId` 两参；报告 §5-5 只对 `scope=` 作了「方案未定义语义故不实现」的交代，若方案 §5.1 还列了别的参数（如 `blacklist`），报告未逐条交代。 | 补一句逐参处置说明。 |
| O8 | 报告 §4 末行 | 称「HEAD 停留在 B03 期 tag 之前」，实际 `git log -1` 为 `1f3a277 B04 M1: 抓取引擎与重扫队列（30 seq 两审 PASS）`，HEAD 已在 B04 之后。 | 改为事实描述。 |
| O9 | `reveal.js:16` | `spawn('explorer', ['/select,', absolutePath], …)`：`/select,` 作为独立 argv 传入，Windows 的 `explorer` 对 `/select,` 与路径是否必须同 argv 存在实现差异。用例 `696 资源管理器定位` 只断言 spawn 的入参，未在真机点开。 | M2/M3 真机验一次；若需合并为 `/select,<path>` 单参数，属一行改动。 |
| O10 | `snapshot.js:65` `anchorByCurrent` | 按 `workId` 找锚点，同 PID 多页（`pageKey` p0/p1）会命中**首个**匹配卡，锚点页可能落在 p0 而用户实际在看 p1。 | 锚点键宜含 `pageKey`；当前 651 的键值只有数字串，扩展前需先定语义。 |
| O11 | 全批 | 17 条未实现行在报告里只有散文归属（「随 M2」「随 M5」），`fill.json` 尚未建立，`depends` 字段无机器可读载体。 | 按批次收口第一段③，回填时把 `depends` 写成 `@M2`／`@M5` 机读值。 |
| O12 | `repository.js:7` | 跨域 import `library/naming.js#parseImageName`。方向正确（瀑布流→library），但报告 §6-2 只在散文里列举，未在 §3.3 跨域登记表中逐行落位。 | 回填时登记一行。 |
| O13 | `view.test.js:219-228` | `650 后台更新保位` 只断言 `page`／`anchor`，无 `items` 断言——这正是 F1 逃过用例的原因。属**用例本身不充分**，与 F1 同源但可独立修。 | 修 F1 时同步补 `items` 断言（含跨页场景）。 |
| O14 | 报告 §4 | 引 `evidence/m1-gate.txt` 尾段「本批相关条目」说明 `git status` 104 条，但未按「本批 / 非本批」分列，读者无法据此复核。 | 分列，或直接给 `git status --porcelain -- src/server/waterfall tests/*/waterfall`。 |

---

## 6. 五项最高要求逐项认定

### 1. 功能完整 —— **不成立**

- 39 条 seq 逐条判：已实现 11 ／ 部分 5 ／ FAIL 6 ／ 未实现 17（§2）。即便把「未实现 17」全部按作者声明的 @M2/@M3/@M5 归属放行（这批确实不在服务端交付面），仍有 **6 行 FAIL**，其中 3 个是功能缺漏：
  - F1：`buildView` 返回的 `page` 与 `items` 不同页，锚点保位（650/651/672）实际不成立；
  - F2：并列打破用内部自增 id 而非平台作品 ID，平台内 ID 序（666/667）不成立；
  - F3：Pixiv 侧 `posted_at` 恒 null，seq 642「按原来源平台实际上传日期」在 P 平台整段缺失。
- 这三条都不是「证据表述问题」，而是**可复现的行为错误**（§2.1 三个探针输出为证）。按派单规则「功能缺漏必阻断」，不能降级。
- 技术出口本身（30 用例绿、四校验器 PASS、count=0）成立，但技术出口成立 ≠ 义务段成立：F1/F2/F3 全部发生在「用例绿」的前提下。
- 另有一项**定性错误**需一并整改：报告 §5-1 把 P 侧 `posted_at` 缺失写成「批内偏差，非待依赖」。P 侧补日期须改 B02 的采集面（每 illust 加一次详情请求），属跨批依赖，应记 `待依赖 @B02（604/609）`。定性错误会污染记账。

**结论：不成立（3 项阻断）。**

### 2. 模块化 —— **成立**

- `CODE_FILES=359 / COUNT_GT20K=0`；`waterfall/` 最大文件 `repository.js` 4935 B，远低于 20000 B。
- 依赖单向：`routes → view → 纯函数（sort-key/filter/paging/snapshot）→ repository → db`，实测 `src/server → src/web` 与 `src/web → src/server` 双向 0 命中；`waterfall/` 内无反向 import、无环。
- 领域可脱离 UI 测：30 条 M1 用例中 12 条为纯函数单测，不碰 db、不碰 web。
- 组合根超限按功能边界拆成 `waterfall/services.js` ＋ `crawl/startup.js`（报告 §5-3），拆后 `main.js` 19747 B，拆法沿既有职责边界，未造新层，未压缩、未绕过钩子。

**结论：成立。**

### 3. 禁止补丁套补丁 —— **成立**

- 排序唯一权威 `compareWorks`、筛选唯一 `applyBlacklist`、分页唯一 `PAGE_SIZE`、冻结唯一 `snapshot`、键表唯一 `prefs.js`、`toPostedAtMs` 唯一（适配器输出侧单点）、`work_source` INSERT 唯一（`admission.js:49`）。实测无第二处实现、无覆写、无兼容层。
- 016 迁移只 `ADD COLUMN` ＋ `CREATE INDEX`，不改旧表、不迁数据、不做后置修缮。
- `denyCandidate` 只增一行 `repo.setSelection(artistId, true)`，复用既有写者，未改其判定。
- 说明：F2 是**唯一权威实现写错了键**，不是「多处实现」，故不构成本项违规；但它仍是功能缺陷（见第 1 项）。

**结论：成立。**

### 4. 禁止给不存在的东西加判定、校验 —— **基本成立，一处擦边**

- 未预置无承载公开面：只建方案 §5.1 的 4 个端点，`tag-cn`／`similarity`／`round` 明示随 M2/M5 不建；`scope=` 无语义故不实现；严格/宽松枚举不预置（只校验类型）。
- 未对上层已保证的不变量重复校验；未写不可达分支；`resolveTargetPage` 对未确证末页如实报 `last_page_unconfirmed`，`parseBlacklistPref` 对坏值如实回空名单。
- **擦边一处**：`filter.js` 五个导出（O1）在 `src/` 内 0 生产调用方，字面上属「无调用方的公开面」。作者按方案 §7 的验法（单测）执行，且 M2 会消费，故本席不单独判违规；但 M2 若不接线，这五个面就变成第 4 项所指的典型违规。

**结论：基本成立（O1 需在 M2 核销）。**

### 5. 必须留下良好的修改空间 —— **基本成立，一处瑕疵**

- 改排序只动 `sort-key.js`；改页尺寸只动 `paging.js`；改白名单键只动 `prefs.js` 键表；新增簇排序只在比较链扩一段——扩展点单一。
- 同一事实单一表示基本成立：`posted_at` 只在 `work_source`、下载状态只读 `local_file`、勾选只读 `artist_selection`、无 per-work downloaded 列。
- **瑕疵**：`view.js:37` 用字面量 `'waterfall_blacklist'`，与 `prefs.js` 的常量表重复表示同一键名（O2）。

**结论：基本成立（O2 一行可修）。**

### 总认定

五项中 **第 2、3 项成立，第 4、5 项基本成立，第 1 项不成立**。按「五项同时成立才算完成」，本次一审 **FAIL**。

---

## 7. 本席「没验证到的」

以下项目本席**没有**验证，不得被引作已验：

1. **全部前端 e2e 语义**：`tests/e2e/waterfall.spec.js`、`blacklist.spec.js`、`panel-list.spec.js`、`topbar.spec.js`、`tests/unit/layout-model.test.js` 均不存在，17 条未实现行的 UI 义务段（角标、回顶、无模糊、比例跨度、虚拟窗口、负向枚举 0 命中……）本席一条都没跑过，只核了「文件不存在」这一事实。
2. **真 Windows 资源管理器行为**：`explorer /select,` 的实际弹窗与选中效果未在真机验证（O9），只验了 `spawn` 入参。
3. **真实站点响应字段**：本席未连外网、未连生产实例，`pRecord` 无 `postedAt` 是**读代码**得出的结论；P 站详情接口是否真的返回上传日期、字段名与单位如何，未验证。
4. **P 侧补日期的副作用**：每 illust 加一次详情请求对 B02 池计数契约、限流、耗时的影响，本席未评估。
5. **方案 §5.1 的逐参数对齐**：本席只核了 `routes.js` 实际接受的两参，未把方案 §5.1 全文与路由逐参比对（O7 因此写成「若方案还列了别的参数」的条件句）。
6. **大规模数据下的性能与内存**：`listCards` 全量装配＋全量排序的成本只在 45 张量级跑过，未压测。
7. **B04 依赖点 636—639 的实际状态**：seq 674 按义务表「跟随」判已实现，本席未读 B04 产物核对其收口情况。
8. **后发 SUP/REQ 19 条与 M1 的关系**：只跑了 `verify-schedule.mjs` 的 S6（19 条对应），未逐条核语义。
9. **`verify-batch-table.mjs B05` 的 T6**：因无 `fill.json` 被 `SKIP`，该项本席无从验证。

---

## 8. 结论

三处阻断项均可复现、均属功能缺漏：

- **F1**（650／651／672）：`view.js:42-47` 只覆写 `page` 不换 `items`，锚点页与画面不一致 —— 探针 `page= 2` 但 `items` 是 workId 1—40。
- **F2**（666／667）：`sort-key.js:49` 用内部自增 `work.id` 破并列，非平台作品 ID —— 探针同时间下 `sourcePid 900` 排在 `100` 前。
- **F3**（642）：`backfill.js:53-65` `pRecord` 无 `postedAt`，Pixiv 侧 `posted_at` 恒 null，且被误定性为「批内偏差」而非「待依赖 @B02」。

整改要求：F1 改 `buildView` 使 `page` 与 `items` 同源，并给 `650` 补跨页 `items` 断言；F2 把并列键换成展示来源的平台作品 ID（`card.sources` 中展示来源那条的 `sourcePid`），并补一条「入库序与平台 ID 序相反」的用例；F3 改判为 `待依赖 @B02（604/609）` 并在账上如实登记，或在 M1 内补齐 P 侧采集（须先裁定是否动 B02 池计数契约）。三项整改后回本席重审。

观察项 O1—O14 不阻断，但 O1（五个无调用方导出）、O2（键名字面量）、O3（`posted-at.js` 未入新增表）、O6（引用行号越界）、O8（HEAD 描述与事实不符）建议同轮一并修掉，成本均为一行级。

FIRST_REVIEW: FAIL/3
