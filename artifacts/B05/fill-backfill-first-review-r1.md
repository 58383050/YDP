FILL_BACKFILL_REVIEW: FAIL/3

# B05 记账回填一审 r1（M2＋M3，只读）

## 1. 审核对象与材料

- 候选 1：`artifacts/B05/fill.json`，66788 B，SHA256 `0be622ec685ae836a195b9edd8125ed8eb980041dc9912c0b9ce027db18d39b3`。
- 候选 2：`artifacts/B05/rule-table.md`，151233 B，SHA256 `1725d0b767ec9aef00ca7fecf55f736fb5f84e69f2a30f123d19cbeaf9ecbc6a`（用导出器逻辑在内存复现，与文件逐字节相同，确认系机械导出、未手改）。
- 判定源：`artifacts/B05/m2-seq-table.md`（M2 25 行）、`artifacts/B05/m3-build-second-review-r1.md` §3（M3 41 行）、`artifacts/B05/m3-closeout.md`。
- 权威账本：`ledger/rules.jsonl`（1120 行）、`ledger/BATCH_PLAN.md` §6.1、`artifacts/B05/construction-plan.md` §9/§10.4、`artifacts/B05/m3-plan.md` §7.1。
- 本轮只读：未改 `fill.json`／`rule-table.md`／`src/`／`tests/`；唯一新增产物为本报告。

## 2. 结论摘要

- 行集正确：新增键恰 66＝M2 25＋M3 41；连同 M1 39 行共 105 行。M1 39 行 ev 全部仍指 `m1-second-review-r4.md`，未被本次回填覆盖；无漏行、无私行。
- 键→id 对齐：66 个键逐一对 `ledger/rules.jsonl` 第 N 行解析，`seq==键`、`id` 与账本一致，0 错行（等价 `verify-batch-table` T3/T7）。
- 状态逐行与源一致：M2 `in 13／partial 12` → `已实现 13／未实现 12`，25/25 命中；M3 `通过`（含带观察/提示豁免）→ `已实现`、`依赖子段`→`待依赖`，41/41 命中，唯一声明偏差为 seq 128（见 §6.2）。
- gate：`node tools/verify-batch-table.mjs B05` T1—T7 全 PASS（153 行；105 键全命中；已填行 id 全对齐）；`node tools/verify-schedule.mjs` S1—S6 PASS。
- 阻断 3：B-01 seq 2 loc 符号名错；B-02 M2 ev 用例名系统性不符（21/25 行）；B-03 M3 汇总计数与实际行、总账自相矛盾。
- 两点裁定：seq 663 归 `@B05/M4`（与 700 同面，M1 主落点不变）；seq 128 维持 `待依赖 [@B08]`（ev 足为凭＋M4 方案承接指针）。

## 3. 逐行核对

### 3.1 键集与行数

- `fill.json` 现有 105 键：M1 39（4、640—674、1034、1069、1073）＋M2 25＋M3 41。
- 新增 66 键与派单所列完全一致：M2＝2、5、6、14、15、17—22、24、25、32、36、38、41—43、47、48、51、57、75、1040；M3＝85、106—118、128、130、456—464、521、991—1003、1012、1014。
- 状态分布（实测）：M1＝已实现 8／待依赖 1／未实现 30；M2＝已实现 13／未实现 12；M3＝已实现 32／待依赖 9／未实现 0。合计 53／10／42，与 `verify-batch-table` 统计行一致。

### 3.2 M2 25 行状态

逐行比对 `m2-seq-table.md`「判定」列：`in`→`已实现`、`partial`→`未实现`，25/25 一致，无改判。`partial` 的 12 行（2、5、6、36、41、43、47、48、51、57、75、1040）均保留「缺段＋去向」。

### 3.3 M3 41 行状态

逐行比对 `m3-build-second-review-r1.md` §3「状态」列：

- `通过（依赖子段…）` 8 行（85、108、109、115、456、458、461、463）→ `待依赖`，`depends` 分别为 `@B05/M4`、`@B06`、`@B12`，与 §7.1／§3.1 一致。
- 其余 `通过／带观察／提示豁免` → `已实现`（含索引行 991—1003、1012、1014）。
- seq 128 源表标 `通过（带 O-07）`，fill 记 `待依赖 [@B08]`；属派单已声明的偏差，不按「私行改判」计，裁定见 §6.2。

### 3.4 键→id 对齐

66 键逐一回 `rules.jsonl`：`key==seq` 且 `id` 与账本解析值相同，0 错行。M2 例：2→G-CAND-02、1040→GENERAL-013；M3 例：85→GM-004、128→G-CAND-135、1014→G-CAND-137。

## 4. 阻断项

### B-01（loc 符号名错，1 行）

`fill.json` seq 2 的 `loc` 写 `external-links.js:13#sourceWorkHover`，但该文件第 13 行导出的是 `sourceWorkHref`（`src/web/waterfall/external-links.js:13 export function sourceWorkHref(card)`）；`grep sourceWorkHover src/` 命中 0。判定源 `m2-seq-table.md` seq 2 亦写 `sourceWorkHref`。故 fill 与源表不一致，且按 §6.1 回填 #2「取 loc 最后一跳符号在 src/ 统计」会得到假反例。
**整改**：`sourceWorkHover` → `sourceWorkHref`。

### B-02（M2 ev 用例名系统性不符，21/25 行）

`fill.json` M2 行的 `ev` 用「…」重写用例名，但多数与 `m2-seq-table.md` 及仓库实际用例不符；21 行至少一处错，且全部在 `tests/` 内 0 命中，等于引用不存在的用例名（状态判定本身仍正确，问题在证据不可 grep 复核）。

| seq | fill 引用（错） | 源表／实际用例名 | 实际位置 |
|---:|---|---|---|
| 2 | 2 已知来源模式 | 2 无新增搜索模块 | `tests/e2e/waterfall/waterfall.spec.js:45` |
| 5 | 5 无定图URL | 5 无多图URL导出 | `waterfall.spec.js:101` |
| 6 | 6 无标签文本框 | 6 无标签文本导出 | `waterfall.spec.js:106` |
| 14 | 14 无收藏部标 | 14 无收藏星标 | `waterfall.spec.js:115` |
| 15 | 15 无重复部 | 15 无随机入口 | `waterfall.spec.js:120` |
| 17 | 656 不得拉伸比例 | 656 固有比例跨度… | `tests/unit/waterfall/layout-model.test.js:10` |
| 18 | 18 时间倒序部筛选；667 全局旧新序 | 18 无时间区间筛选；667 全局旧到新PYD稳定ID | `waterfall.spec.js:130`；`tests/unit/waterfall/sort-key.test.js:76` |
| 22 | 22 无类型筛选 | 22 无评分筛选 | `waterfall.spec.js:153` |
| 24 | 24 页卡定位；696 已来源发数定位 | 24 多页卡片定位…；696 资源管理器定位 | `tests/e2e/waterfall/paging.spec.js:97`；`tests/integration/waterfall/routes.test.js:46` |
| 32 | 32 无来源URL部 | 32 无来源URL复制 | `waterfall.spec.js:163` |
| 36 | 36 无外部部外跳 | 36 无外部程序打开 | `waterfall.spec.js:172` |
| 38 | 38 无路径部外跳 | 38 无路径复制 | `waterfall.spec.js:181` |
| 41 | 41 从译原件 | 41 保留原文 | `tests/e2e/waterfall/tag-display.spec.js:23` |
| 42 | 42 无单一源模式；664 可视窗口；664 视口外不发渲染 | 42 无低资源模式；664 可见窗口；664 长图跨屏仍渲染… | `waterfall.spec.js:186`；`layout-model.test.js:39`；`paging.spec.js` |
| 43 | 43 无键盘翻页模式 | 43 无独立多页模式 | `tests/e2e/waterfall/preview.spec.js:33` |
| 47 | 47 锚点部写入 | 47 无最近浏览历史 | `waterfall.spec.js:191` |
| 48 | 48 无手动播放 | 48 无自动轮播 | `preview.spec.js:45` |
| 51 | 51 无静默实体 | 51 无纠错词典 | `tag-display.spec.js:46` |
| 57 | 57 无图板 | 57 无图像复制 | `preview.spec.js:56` |
| 75 | 75 亮暗启动恢复未关预览 | 75 重启不恢复未关闭预览 | `preview.spec.js:64` |
| 1040 | 1040 无标签展示位 | 1040 标签展示位 | `tag-display.spec.js:67` |

（19、20、21、25 四行引用与实际一致，不计入。）
**整改**：以 `m2-seq-table.md` 证据列原文回填上述用例名；不改状态。

### B-03（M3 汇总计数自相矛盾）

派单与本单 notes 均写「M3 已实现 27／待依赖 14」，但 `fill.json` 实际行是 **已实现 32／待依赖 9**（85、108、109、115、128、456、458、461、463 共 9 行待依赖）。且同单「回填后 B05 账面 53／10／42」只有 M3＝32／9 才成立：M1 8／1／30 ＋ M2 13／0／12 ＋ M3 32／9／0 ＝ 53／10／42；若 M3＝27／14 则为 48／15／42，与总账矛盾。
**整改**：把 notes 与派单的 M3 子计数改为「已实现 32／待依赖 9」；**不得为凑 14 把 106／116／118／462 或索引行改判待依赖**（其观察项非跨批依赖，按源判已实现正确）。

## 5. 抽核证据（5 行回源核对）

| seq | 抽核点 | 回源结果 |
|---:|---|---|
| 14（M2 已实现） | 用例名与断言 | 实际用例 `14 无收藏星标` 存在（`waterfall.spec.js:115`）；fill 引用名错（B-02），但状态 `已实现` 与源 `in` 一致。 |
| 24（M2 已实现） | 多页定位生产链 | `paging.spec.js:97`「24 多页卡片定位…」、`routes.test.js:46`「696 资源管理器定位」均存在；`locateRevealTarget`（`view.js:62`）、`revealTarget`（`repository.js:103`）、`revealByRelPath`（`reveal.js:12`）均在；fill 引用名有错（B-02），`loc` 行号见 O-04。 |
| 85（M3 待依赖） | 预览键仅登记未激活 | `hotkeys.js:13` 注释「预览项本批只在默认键位表登记…不开 resolveKey 的 preview 分支」；`main.js:40 await initBindings()`；`depends=@B05/M4` 与 §7.1 一致。 |
| 461（M3 待依赖） | 悬停态＋主页链接去向 | `account-buttons-states.spec.js:51`「461 正常按钮悬停轻高亮…」存在；`SourceButtons.vue` 的 `.account-button--normal:hover/:active` 在位；`depends=@B12` 与 §7.1 一致。 |
| 115（M3 待依赖＋122-b 豁免） | 冻结/刷新链与豁免 | `routes.test.js:96`（旧版 seek 409）、`view.test.js:166`（version+1）、`waterfall.spec.js:287`（刷新失败保旧页）均在；122-b 豁免见 `m3-plan.md` §5.2（「有内容更新」提示已豁免，2026-11-16）；`depends=@B06` 与 §7.1 一致。 |

结论：抽核 5 行的状态与证据实体均真实存在；B-02 只损用例名可检索性，不改判定。

## 6. 两点裁定

### 6.1 seq 663（GM-194，F5 回位子句）→ 归 `@B05/M4`

- 事实链：seq 663 主落点属 M1（`construction-plan.md` §9 M1＝4、640—674…，663 在 640—674 内）；M1 回填记 `未实现`、ev 写「本批欠账 @B05/M2」；M2 seq 47/75 的 F5 段写 `@B05/M3`；M3 41 条不含 663，`m3-plan §7.1` 亦未列。M2、M3 均未交付，663 悬空。
- 裁定：663 归 **`@B05/M4`**，与 seq 700（关闭预览后滚动恢复，M4 690—707）同面交付——二者同属 `construction-plan.md` §8.4「位置恢复（重启／F5／后台更新／关闭预览）」。
- 记账口径：663 主落点仍计 M1，M4 作「M1 欠账补做」交付；不把 663 重复计入 M4 的 18 条主落点，维持 §9「39+25+41+18+28+2＝153」覆盖自检。
- 须回写：`fill.json` 中 seq **47、75、663 三行** ev 去向统一改为「`@B05/M4`（与 700 同面）」；seq 663 现写「本批欠账 @B05/M2」为陈旧指针（M2 未交付），一并改。M4 方案 §7.1 登记「663（M1 欠账补做）→ 与 700 同面」。

### 6.2 seq 128（G-CAND-135，F13 提醒子句）→ 维持 `待依赖 [@B08]`

- 义务原文可核：`rules.jsonl` 第 128 行明写「遵循所有合法界面（顶栏、500px画师侧栏、来源管理弹窗、F13提醒及S04）的一致主题样式」。
- F13 宿主确属 @B08：`construction-plan.md` §14.1「B08（F13 通知渲染）」、§10.4 seq 689「渲染待依赖 @B08（F13 栏）」同口径。
- 裁定：按 §6.1 判定分支 D「义务段最严」，整行不判已实现，`待依赖 [@B08]` 正确；M3 二审「通过（带 O-07）」是施工面判定，不替代账目 §6.1 判定。
- 登记：采用派单给出的「回填 ev 足为凭」选项——ev 已写明子句与 `@B08` 依赖点，不回改已 PASS 的 `m3-plan §7.1`（回改会触发方案重审）。另要求 M4 方案 §7.1 承接一行「seq 128 F13 主题一致子句 → @B08」，使依赖点不只活在 ev 里。

## 7. 观察项（不阻断）

- O-01 M2／M3 对 `@B05/M4` 的状态口径不一致：M2 的 `partial`（缺段去 `@B05/M4`）判 `未实现`，M3 的「依赖子段」（缺段去 `@B05/M4`）判 `待依赖`。二者分别忠于各自 M 的判定源，非本单改判；建议 M6 收口时统一口径并写进 `BATCH_PLAN §6.1`（里程碑级 depends 是否等同批次级）。
- O-02 索引行随主 seq 状态：993（→108/458）、994（→109）、1000（→115）、1012（→128/521）指向的主 seq 为 `待依赖`，但索引行记 `已实现`。此随 M3 二审「通过」口径，非本单新增；终局勾选时须随主 seq 一并复核，避免索引行先于主 seq 判已实现。
- O-03 `depends` 用 `@B05/M4`（同批里程碑）：§6.1 字面为 `@Bxx`（批次）。全批既有写法（M2 表、§7.1）同此，不阻断；建议 M6 明确「里程碑级 depends」写法。
- O-04 M2 loc 行号随 M3 改动漂移（源表时效）：fill 与 `m2-seq-table.md` 一致，但源表行号已漂：`writeAnchor` 138→实际 190、`reveal` 215→327、`rowSpanOf`→实际 `cardSpan`(33)、`placeColumns` 41→48、`visibleFlags` 59→65、`locateRevealTarget` 60→62、`spaces` 72→75、`layout` 75→78。§6.1 回填 #3 要求「本轮实读源码核出」，建议随 B-01/B-02 整改一并按当前源码重核行号（不改状态）。
- O-05 `plan` 字段为判定源指针：M2/M3 行的 `plan` 多为「判定由…二审复核」的溯源句，非逐行验收法（M1 行为「验：…」）。信息量偏低，不阻断。

## 8. 整改要求（下一轮增量审核范围）

1. B-01：seq 2 `loc` 的 `sourceWorkHover` 改 `sourceWorkHref`。
2. B-02：按 §4 表把 21 行 M2 `ev` 的用例名改回 `m2-seq-table.md` 原文（状态不动）。
3. B-03：notes／派单的 M3 子计数改「32／9」（行不动）。
4. §6.1：回写 seq 47、75、663 三行 ev 去向为 `@B05/M4`。
5. §6.2：M4 方案 §7.1 增一行 seq 128 → `@B08` 承接。
6. O-04：按当前源码重核 M2 行 loc 行号（可选，与 1/2 同批做）。
7. 改完 `node tools/export-batch-table.mjs B05` 重导 `rule-table.md`，复跑 `verify-batch-table B05`／`verify-schedule`。
8. `fill.json` 判定字段改动属内容层，整改后回本会话增量一审。

## 9. 五项逐条表态（对本次回填）

| 最高要求 | 结论 |
|---|---|
| 1. 功能完整 | 状态判定与行集完整、无漏 seq；但 B-01/B-02 使部分行的 `loc/ev` 证据不可 grep 复核，须整改后才满足「落地有可运行证据」。 |
| 2. 模块化 | 本单只改账目，不涉代码结构；`depends` 口径见 O-01/O-03。 |
| 3. 禁止补丁套补丁 | 回填未新增旁路实现；seq 663 的裁定要求落回 M4 既有位置恢复面，不另建实现。 |
| 4. 禁止给不存在的东西加判定 | 未新增无调用方公开面；B-02 的反面（引用不存在用例名）须整改。 |
| 5. 必须留下良好的修改空间 | 663 归 M4、128 指针进 M4 §7.1，均保持单一表示；B-03 计数须与实际行一致，避免两处表示。 |

## 10. 终局结论

`FILL_BACKFILL_REVIEW: FAIL/3`

- 行集、状态映射、键→id 对齐、gate 均成立；两点裁定见 §6。
- 阻断 3：B-01（seq 2 loc 符号）、B-02（M2 ev 用例名 21 行）、B-03（M3 计数 27/14 应为 32/9）。
- 本结论只判回填单，不构成 B05 批次收口，也不替代终局 536＋19 行勾选。
