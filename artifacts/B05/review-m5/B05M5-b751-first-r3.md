# B05 M5 b751 一审 r3（全量）· fix1／fix1b／fix2 三轮合并复核

## §0 审核对象与指纹

- 上轮：一审 r2 PASS/0；二审 r2 FAIL/1（F4 未关闭：1068 全流重排布尔值可能误报）且判 I4 增量资格不成立；fix2 为簇投影闭合。
- 本轮为全量：21 件交付面逐件实算 sha256 与字节，全部与派单 §1 表一致（含 `runner.js` 8162／`560136f7…`、两件 fix2 新用例 5080／5103）。
- 候选树本人实跑 `D:/tmp/b05-fp.cjs`：`FILE=671 BYTES=45585 SHA=48fc854e…77b7fb1e`，与派单一致（BYTES 为 manifest 文本字节，`PLAYBOOK.md:370`）。
- 四校验器本人实跑末行：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=1214`；钩子扩展名 >20000 count=0。`node --test` 按派单「不跑测试」未由本席复跑，数字与主控实跑及 fix2 报告三方一致（1456／1455／0／1）。

## §1 Z1 逐 seq 对照原文（12 条，回 GM_F10.json／DOMAIN_LOCKED.json）

11 条 GM 与 RUN-02 原文逐字核对（同上轮），本轮重点复核 fix2 后的 1068 投影链，其余 11 条实现未见回归（`filter.js`／`routes.js`／`similarity-session.js` 哈希与本轮派单/上轮基线一致）。

| seq | 义务段→断言承载 | 实现位置（本轮实读） | 判定 |
|---|---|---|---|
| 751 | 新平台无 marker ⇒ 全部保留且不写 marker（`751-new-platform-no-auto-mark` 2 断言）＋对照 | `marker.js:7` `boundaryOf`、`filter.js:55` `applyBoundary`（`:58` 无 marker 即保留） | ✓ |
| 752 | 写面普查：唯一路由＋`repository.js` 唯一 INSERT＋`filter.js` 零写（`752-scroll-never-marks`）；右键链路 `CardContextMenu.vue:18/75`→`WaterfallPage.vue:53`→`DpyAction`→`dpy-api.js:4` | `routes.js:13`、`repository.js:97`（fix1 后仍唯一写点） | ✓ |
| 753 | 逐 target 独立、部分成功不回滚、重试只补失败；新增无边界目标不中断后继（`753-no-boundary-target-isolation`） | `computation.js:18` `executeTarget`、`:49` `settleTarget` | ✓ |
| 754 | 未确认 400 零写＋无撤销面（路由与编排仅 `{mark,resume}`） | `routes.js:15` 确认门槛（CSV 已更正）、`computation.js:79` 不复判 | ✓ |
| 755 | 补回进入候选且不因 DPY 边界漏掉（`755-marker-filter`／`crawl/755-rescan-origin`／`boundary-filter`） | `filter.js:55` `applyBoundary`＋`:63` recovery 突破 | ✓ |
| 756 | 合格补回突破下载/历史边界、硬准入不突破（`756-recovery-filter` 实跑 HTTP 断言） | `filter.js:35/42/47` | ✓ |
| 757 | mark 期间 viewCalls=0（`757-no-refresh`） | `computation.js:79` `mark` | ✓ |
| 758 | resume 仲裁／续跑／启动链（`758-resume-arbitration` 5 断言）＋新增恢复态隔离（`758-resume-no-boundary-isolation`） | `computation.js:112` `resume`、`repository.js:82` `arbitrate` | ✓ |
| 759 | 决定序更大才应用、重试继承源序、旧重试不覆盖（`759-newer-wins`／`759-retry-newer-wins`） | `marker.js:19`、`repository.js:19` | ✓ |
| 760 | 边界次数与账号数无关、marker 一行（`760-shared-marker`） | `computation.js:64` `expandTargets`、`repository.js:97` 主键 | ✓ |
| 761 | 全账号成功才算完成（`761-all-accounts-complete` 正反例） | `computation.js:46` `allAccountsSucceeded` | ✓ |
| 1068 | RUN-02 四句：②合并/仅完成（`1068-merge-notify`）＋④部分成功不宣称完成（`1068-partial-not-complete`）已证；①③ e2e 过闸未证（G4）。F4 闭合后新增：`runner.js:92` `afterClustersOf` 仅本轮画师换最终簇、他画师取当前生效簇；`1068-cross-artist-reorder`（真重排＝true）＋`1068-scope-cluster-projection`（2 反例 false）＋`1068-domain-scope-projection`（生产装配 false）三条同锚 | `runner.js:88-96`（`:92` afterClustersOf、`:128` 结算门槛、`:149` 单条通知）；`similarity-session.js:203` | ✓（①③ 过闸未证→G4） |

关键核验：生产视图 `waterfall/view.js:21-24` 的 `clustersOf` 正是 `getLatestCompletedRound`＋`listClusters`，与 `runner.js:92` 他画师分支 `clustersOfProjection` 同源，fix2 语义与真实可见序一致；`cluster.js:84` 以 `entryByKey.has` 过滤成员，避免他画师套用本轮簇的重复展开。

## §2 Z2 CSV 12 行终核

- `rows-b751-fix1.csv`（指纹 `fcabd9d4…` 未变）数据 12 行、表头 5 列；状态：751/754/755/756/757＝已实现；752/753/758/759/760/761＝待依赖 `@B06`；1068＝待依赖 `@B06+@B08`。依据实读：`ledger/SCHEDULE.md:267` `DPY-ACCOUNT-PROVIDER-01 @B06`；`src/server/main.js:210` `accountBoundaryOf: null`、`:233` `coverProvider: null`。
- loc/test 抽查 ≥4 处实读相符：751 `marker.js:7`＋`filter.js:55`；754 `routes.js:15`；758 `computation.js:112`；760 `computation.js:64`＋`repository.js:97`；1068 `similarity-session.js:203`。已实现 5 行的断言均不依赖未交付供货（纯函数/路由/桩注入）。
- 缺口（记录层，G16）：1068 行 test 列未含 fix2 两件新用例；loc 仍写 `runner.js:86-90`（现实际 `:88-96`＋`:128/149`）。

## §3 Z3 模块化四子条（新增/改动面与消费面）

- **依赖接口不依赖实现**：fix2 仅新增本地纯函数 `afterClustersOf`，消费既有注入 `visibleArtistIdsOf`／`orderOf`／`clustersOfProjection`；新用例只 import 公开工厂（`createSimilarityRunner`／`createSimilarityStores`／`createWaterfallOrder`／`createSimilarityDomain`）；集成用例经 `createSimilarityDomain` 生产装配，未深引用内部路径。✓
- **单一职责**：`reorderedBy` 仍只回答「本轮完成是否改变可见全流」，`afterClustersOf` 是同一问题的投影规则；移走该问题则 `reordered` 事件与轮事实同失。新用例各只针对一条义务段。✓
- **组合优先于继承**：无 `extends`／类；一律函数注入。✓
- **状态纪律**：`afterClustersOf` 为纯函数；新用例状态全在调用内；`runner` 的 `inFlight` 为既有闭包态，`visibleArtistIdsOf` 为注入函数引用，无新增模块级可变状态；本轮 `wiring/similarity.js` 未改（哈希 `eac6d35c…`）。✓
- **20 KB**：`runner.js` 8162 B、新用例 5080／5103 B，钩子扩展名 count=0。✓

## §4 Z4 红态真实性（两轮抽查）

1. **fix2 变异→恢复**：实读 `D:/tmp/b751-fix2-red.cjs`——将 `:92` 还原为 `() => finalClusters`，跑两件新用例，`finally` 按原字节恢复并 SHA 比对；`b751-fix2-red.txt` 实录 3 条 `actual:true / expected:false`（重复簇块误报），恢复行 `src/server/similarity/runner.js SAME 560136F7A3B5A04C`，与当前文件哈希一致。✓
2. **fix1 用例先行红**：实读 `D:/tmp/b751fix1.err:1319-1374`——先跑 3 件新用例得 `pass 0 / fail 3`（`NOT NULL` ×2＋owner-only false，栈指修复前 `repository.js:96`），随后才应用 fix diff（`:1366-1369` 的 `boundaryWorkId != null`）。红态早于修复，属用例先行，非变异恢复；当前 `repository.js` 哈希 `34e3ee29…` 为修复后基线。✓（口径偏差见 G18）

## §5 Z5 出口复核

- `node --test`：fix2 报告与主控实跑均 1456／1455／0 fail／1 skip（较 fix1b +3＝本表 2 单元＋1 集成）。
- 四校验器 PASS（本人实跑）；`CODE_COUNT=0`（本人复跑钩子扩展名）；候选树指纹一致。
- `b751-fix2-green.txt` 3/3 pass；`b751-fix1-green.txt` 3/3 pass；fix1 全量与 fix1b 全量 1453／1452／0（历史档）。

## §6 Z6 I4 资格重判

本轮为全量：覆盖 21 件交付面（含三轮整改全部产物）、12 条 seq、CSV 12 行、四子条与出口。上轮判「增量资格不成立」的直接原因（新增文件/公开接口却走增量）已消除——本报告即全量结果，可承接二审全量的对照基准。✓

## §7 Z7 挂账清单（不阻断）

G1—G15 维持（二审 r2 已接受）。本轮新发现：

| # | 位置 | 事实 | 建议 |
|---|---|---|---|
| G16 | `rows-b751-fix1.csv` 1068 行 | test 列缺 fix2 两件新用例；loc 仍 `runner.js:86-90`（现 `:88-96`） | 回填前补两件用例并更新 loc |
| G17 | `report-b751-fix2.md` 第 2 点 | 称 `1068-scope-cluster-projection.test.js`（3 条），实读该文件 2 条；3 条＝2 单元＋1 集成 | 更正件数口径 |
| G18 | `b751-fix2-red.txt`／`b751fix1.err` | fix2 有变异恢复 SAME 1 点；fix1 为「用例先行红」而无变异恢复实录，Z4「两轮变异恢复 SAME ≥2 点」仅 1 点满足 | 后续对已修复代码补一次变异复核，或明确 fix1 采用用例先行口径 |
| G19 | `report-b751.md` §2.4 1068 行 | 仍写 `runner.js:84/121/142`，fix1＋fix2 后实际 `:88-96/:128/:149` | 与 G1/G8 一并更正 |

## §8 结论

F4 已由 fix2 闭合：`afterClustersOf` 与生产视图簇来源同源，真重排仍报 true（`1068-cross-artist-reorder`）、两类误报反例与生产装配用例报 false；F1—F3 上轮已关闭且未见回归；12 条 seq 义务段均有断言承载；四子条无新违例；20 KB 与四校验器/指纹均一致；I4 由本轮全量解决。阻断数＝0；G1—G19 均为第 3—5 项或记录层，按 2026-11-23 放宽裁定挂账。

B751_FIRST_REVIEW_R3: PASS/0
