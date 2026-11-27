# 存量整改施工索引（45 条登记账 · P0—P5）

依据：`ledger/legacy-remediation-plan.md` **v4**（终局二审全量 `PASS/13`，101040 B / 869 行 / SHA-256 `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa`），收口 `ledger/legacy-remediation-plan-closeout.md`。
**施工已收口**：`ledger/legacy-remediation-build-closeout.md`（终局二审全量 r2 `PASS/14`，45/45 `CLOSED`，阻断 0）。
本文件是**施工索引**：只记每档状态与证据指针，不改写方案原文、不改写已过审的 B05 §6.2／B03 M4 §3.3。G 行终态不在此判定。

## 1. 档位状态

| 档 | 条数 | 编号 | 状态 | 证据 |
|---|---|---|---|---|
| P0 纯登记 | 16 | 见 §2 | **DONE**（0 行代码） | 本文件 §2 指针表；`node tools/verify-schedule.mjs` PASS |
| P1 测试侧小改 | 2 | `1.2-9`、`1.2-13` | **DONE**（`1.2-9` 三轮收敛：结构断言→页面内定时器派发；`results-kpi.spec.js` 18223 B） | `artifacts/B05/legacy-p1p2-report.md`／`legacy-p1-fix.md`／`legacy-p1-fix-r2.md` |
| P2 单点小改 | 2 | `4-1`、`4-6` | **DONE**（独立探针实跑 13 键 LRU／500 条历史截 200） | `artifacts/B05/legacy-p1p2-report.md` |
| P3 前端契约＋toast 拆分 | 2 | `1.1-1`、`2-6` | **DONE**（17 写点→7 setter；toast 9 方法归 `useResultsToasts`） | `artifacts/B05/legacy-p3p4-report.md` |
| P4 测试可读契约 | 3 | `1.2-10`、`1.2-11`、`1.2-12` | **DONE**（13 读取点逐点覆盖；无 `__vue__` 回读） | 同上 |
| P5 服务端拆分 | 4（＋`3-1` 随迁） | `2-1`、`2-2`、`2-3`、`2-4` | **DONE**（4 新文件 1584—3920 B、4 改文件均降体、`undo.js` 不 import `review.js`、`renamer.js` 不再定义 `UndoFailure`） | `artifacts/B05/legacy-p5-report.md` |
| 不改 | 15 | `2-5`、`2-7`、`2-8`、`2-9`、`2-10`、`2-11`、`2-12`、`3-2`、`4-2`、`4-3`、`4-7`、`4-8`、`4-9`、`4-10`、`4-11` | 登记即终态 | 方案 §1.2 逐条理由 |

## 2. P0 十六条登记指针（0 行代码）

「登记增量」的**唯一新载体**是方案文本本身；本表只做索引，不改写原件。

| # | 编号 | 登记内容 | 载体 |
|---|---|---|---|
| 1 | `1.1-2` | panel 段读面契约（读＝本体、写＝setter） | 方案 §2.3 panel 键集（L164—178） |
| 2 | `1.1-3` | `DashboardPage` 只读下发 | 同上（L164—178） |
| 3 | `1.1-4` | task 段读面契约 | 方案 §2.3 task 键集（L180—189） |
| 4 | `1.1-5` | `TaskGroups` 只读下发 | 同上（L180—189） |
| 5 | `1.1-6` | `dashboardScroll` 挂 panel 段＝单一事实（四内页共用一本滚动位表） | 方案 §2.3（L178） |
| 6 | `1.1-7` | 四处只读（`portExpanded`／`panelOpen`／`logsOpen`／`historyOtherOpen`）读写配对 | 方案 §2.3（L168／L176／L177／L189） |
| 7 | `1.1-8` | `other-sources-state.js` 读写成对、全经导出面 | 方案 §2.3（L187—188） |
| 8 | `1.3-14` | `attribution/undo.js → identity/binding.js#unbindAccount`＋`#writeBinding`（P5 前在 `review.js:209/:214`） | 方案 §3.3（L431—432） |
| 9 | `1.3-15` | `attribution/confirm.js → identity/binding.js#writeBinding` | 方案 §3.3（L433） |
| 10 | `1.3-16` | `waterfall/repository.js → library/naming.js#parseImageName` | 方案 §3.3（L434） |
| 11 | `1.3-17` | `waterfall/domain.js → gates／priority／ui-prefs` 三行（R03 折回） | 方案 §3.3（L435—437） |
| 12 | `1.3-18` | 同族适配器共用 `yandere.js` 解析器（判不改） | 方案 §3.3（L438） |
| 13 | `4-4` | `refresh.js:42` `round` 单在途轮登记 | 方案 §2.1 S-04（L144） |
| 14 | `4-5` | `renamer.js:119` `pendingRename` 单槽上限＝1、无 HTTP 读面、读者＝5 个集成测试 15 处断言 | 方案 §2.1 S-05（L145） |
| 15 | `4-12` | `main.js` 组合根五槽构造序不变量（`portObserver` 赋值早于唯一调用点） | 方案 §2.1 S-13（L153） |
| 16 | `4-13` | `snapshot.js` `documents` 上限 8＋与前端 `viewId` 两端各持一份 | 方案 §2.1 S-14（L154） |

**P0 验收**：16 行指针均可 `grep` 命中载体行号（上表行号即实测）；`node tools/verify-schedule.mjs` 不受影响。G 行终态仍随最高要求 1 第二段统一执行，P0 不勾 G 行。

## 3. 施工顺序与并发边界（已执行完毕）

1. 已并行：P1＋P2（测试面＋两处单点）｜P5（服务端四拆）。文件集不相交。
2. P1 完成后开 P3＋P4：`1.2-9` 改 `results-kpi.spec.js`／`_results-payload.js`、`1.2-10` 改 `paging.spec.js`，与 P3 的 `ResultsPage.vue` 及 P4 的 `WaterfallPage.vue`／`WaterfallMasonry.vue`、`waterfall.spec.js` 同批内串行（同文件不并发）。
3. 每档产出新字节即触发重审：一审增量 → 二审增量；全档终局＝二审全量 PASS（已达成：`PASS/14`）。

## 4. 观察项

方案 13 条观察（`legacy-remediation-plan-review-second-r4.md` §观察）随施工核销；施工链新增观察在终局闸 §E.1 去重为 14 条（O-01—O-14），全部挂账不阻断，规则见 `ledger/legacy-remediation-build-closeout.md` §5。**观察不得用于以后豁免当轮失败。**
