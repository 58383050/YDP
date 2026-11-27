# B05 evidence/receipts.md — 登记与跨批三列（M1 段）

按方案 §7/§10.2：登记型 seq 与跨批登记只落本文件，不建代码、不改账（账由主控回填）。

## seq 644（登记：来源缺上传日期不建新排序机制）

- 判据原文落点：§7 644（甲/登记）——「来源缺上传日期」假设不成立（GM-020 已取消该题），
  不实现新排序机制；获取日期失败归既有异常机制，不锁 A/B/C。
- M1 实况：`posted_at` 缺失时 `WF/SK:compareWorks` 按 GM-020 技术异常路径处理——不给伪位置、
  不用 created_at/发现/入库日期替代（GM-018），确定性排尾（`src/server/waterfall/sort-key.js:51-56`）。
  这是比较器对异常输入的确定性兜底，不是新排序机制；P 侧日期采集缺口见 `m1-report.md` §5-1。
- 结论：登记成立，无 A/B/C 机制被建立。

## seq 1034（跟随 646/647/673 ＋「保存图片≠瀑布流新增作品」登记核对）

- 跟随段：证据随 646（`tests/integration/waterfall/view.test.js::'646 同PID各页独立卡片'`）、
  647（`tests/unit/waterfall/sort-key.test.js::'647 p0p1连续与簇优先'`）。
- 登记核对段：本批读模型的作品来源只有 `gates.releaseSet` → `admission` 准入链
  （`src/server/waterfall/repository.js#listReleased`，唯一入口）；不存在任何
  「本地文件/保存动作 → work/work_source 写入」的路径——`waterfall/` 域对 009/004 表全部只读
  （§4），保存图片不产生瀑布流新作品，登记核对成立。

## 跨批登记（M1 段无新增三列项）

- seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
  原「批内偏差」定性作废）——Y/D 完整生产链已闭环、排序链乙段成立；P 侧取日期须对每个 illust
  加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，接入时走同一
  `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
  账上 642 不得整行记「已实现」。
- §10.4 预期待依赖各项（689/704—706/REQ-D019-1 等）均属 M2—M5 范围，M1 不涉。

## M5 缺口

`depends=@B04`；去向＝gates 例外资格 `(c)②` 条件③（`m5-plan.md:95`／`:566`）。

**本批 `listPairFailures` 的现行交付状态只在本节赋值一次；报告与机读结论只引用本节，不重述。**

- **缺口项**：失败行的 gates 生产消费路径。店侧不再公开 `listPairFailures`（r45 撤除：无生产读者，
  违反最高要求 4），因此本批交付的「失败可查回」由唯一生产读面 `pairs.listPairFacts(roundId)`
  （`src/server/similarity/pair-store.js` 的 `COLUMNS` 含 `reason`；端口 `runner.listPairFacts`，
  消费方 `runner.js`）承担，真库用例 `tests/unit/similarity/683-list-pair-failures.test.js` 与
  `683-pair-key-single-source.test.js` 覆盖。
- **未交付段**：gates 的【例外资格】`(c)②` 形态 2（解码确定性在案表示）对上述读面的消费，以及
  `m5-plan.md:95` 的「页对键 ∈ `necessaryPairs`」同查询内联过滤。`src/server/crawl/gates.js` 现只有
  `createGates` 一个导出、六个方法，无 `partialReleaseEligible`，也未注入任何页对失败读面；
  M5 的 30 seq（124、125、675—689、751—761、1041、1068）不含 gates／636／637。
- **依赖点**：消费方落地时经组合根注入该读面（不深引用 `pair-store.js`），签名与内联过滤按
  `m5-plan.md:95`；届时才构成真实读者，无需在本批造第二套失败事实源。
- **记账**：本行不判 `已实现`，按 `待依赖 @B04` 登记；生产消费路径补齐后由主控回填。
