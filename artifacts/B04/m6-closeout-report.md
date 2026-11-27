# B04 M6 收口施工报告（5 seq ＋ 汇总复核）

判据 = 项目最高要求（五项原文照抄，照抄自本单派单）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名，`pre-commit` 硬拒）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

另：**审核阻断只对功能缺漏**；措辞/散文归属/表述矛盾为观察项。

## 0. 交付物与边界

本单只做 A—D 四件事。首版按派单顺序落盘：B04-R 补齐 → 5 份登记 → `m6-closeout.md` → gate 汇总。

实际改动（全部在允许范围内）：

| 文件 | 性质 |
|---|---|
| `tests/integration/crawl/b04-r2-seq90-gate.test.js` | 新增（B04-R2/R3/R6，4045 B） |
| `tests/integration/crawl/pool-coexistence.test.js` | 新增（B04-R4，2729 B） |
| `tests/e2e/dashboard/dashboard-shell.spec.js` | 新增 2 条命名用例（B04-R1/R5，改后 13963 B）＋ 1 行 import |
| `artifacts/B04/evidence/open-deferred.md` | 新增（seq 253 登记，OPEN_DEFERRED） |
| `artifacts/B04/evidence/m6-closeout.md` | 新增（seq 256/257/265/266 四专节 ＋ 汇总 6 部件） |
| `artifacts/B04/evidence/m6-b04-r-red.txt` / `m6-b04-r-integration.txt` / `m6-b04-r-e2e.txt` / `m6-gate-node.txt` / `m6-gate-validators.txt` / `m6-gate-e2e.txt` | 新增（机器输出原文） |
| `artifacts/B04/m6-closeout-report.md` | 本文件 |

**未改**：`src/**`、`artifacts/B04/fill.json`、`rule-table.md`、`m5-*.md`、`ledger/**`、`AGENTS.md`、
`HANDOFF.md`、`PLAYBOOK.md`。5 条登记**都以文档承担义务**，未改产品代码；复核未发现任何一条需要
改产品代码，故无「必须接线」申请（硬约束要求先停下写在报告里、不擅改，本单无此情形）。

**前置残留（会话前已存在，非本单所为，如实登记）**：`HANDOFF.md`、`PLAYBOOK.md` 在工作树已为 `M`；
`artifacts/B03/screenshots/**` 已有大量 `M`/`??`（M1—M5 e2e 自动落图）；`dist/web` 因本单 `npm run build`
重建。本单未 `git add/commit/tag`。

**会话期间出现的外部文件（非本单创建/修改/删除）**：`artifacts/B04/evidence/m6-gate-main.txt`
（`# main gate M6 … FINAL: GATE PASS`，主控并行 main gate 记录）。本单证据索引只列本单自产的
6 个 `m6-*.txt`，不引用该文件、未对其改写。

## 1. 任务 A：B04-R1…R6 汇总复核（先核后补）

**独立复核（不采信主控预核）**：

- `grep -rn "B04-R" tests` → 仅 `tests/integration/crawl/engine-egress.test.js:1` 一条注释（且该注释中的
  `818-B04-R4 供给面` 指向 `engine-egress.test.js:11` 的生产供给面用例，不是 B04-R 命名用例）。
- `grep -rn "test(.*B04-R" tests` → **0 命中**。
- 方案 §1.2（41—46 行）与 §10.1（686 行）要求「B 块用例名含 `B04-R*`」，故六项改前**无可运行证据，
  属功能缺漏**，必须补齐（审核阻断只对功能缺漏，此项为阻断项）。

**补齐结果（6/6 有命名用例与 pass 输出，表见 `m6-closeout.md` §2）**：

| 项 | 用例文件:行 | 用例名 | 运行命令 | 实际输出（pass 行） |
|---|---|---|---|---|
| B04-R1 | `tests/e2e/dashboard/dashboard-shell.spec.js:189` | `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `npx playwright test tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R" --reporter=line` | `[1/2] …B04-R1…` → `2 passed (4.3s)` |
| B04-R2 | `tests/integration/crawl/b04-r2-seq90-gate.test.js:15` | `B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `node --test tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js` | `✔ B04-R2/B04-R3/B04-R6 …` → `pass 2 / fail 0`（`m6-b04-r-integration.txt`） |
| B04-R3 | 同上 `:15`（同一用例内加补扫前置） | 同上（用例名含 B04-R3） | 同上 | 同上（用例内 `B04-R3：补扫未过门槛样本不提前入流`／`补扫全程不产生未过门控入流` 断言通过） |
| B04-R4 | `tests/integration/crawl/pool-coexistence.test.js:17` | `B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | 同上 | `✔ B04-R4 …` → `pass 2 / fail 0` |
| B04-R5 | `tests/e2e/dashboard/dashboard-shell.spec.js:208` | `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | 同 R1 | `[2/2] …B04-R5…` → `2 passed (4.3s)` |
| B04-R6 | 随 R2 证据 `:15` | 只登记、不新建用例（R2 同一证据覆盖两行、不双计） | 同 R2 | 同 R2 的 `pass 2 / fail 0` |

**红→绿（两段实际输出）**：

改前（`artifacts/B04/evidence/m6-b04-r-red.txt`）：

```
=== 改前：grep -rn "test(.*B04-R" tests ===
(0 命中)
=== 改前结论：B04-R1..R6 无可运行证据（功能缺漏），需补齐 ===
```

改后（`artifacts/B04/evidence/m6-b04-r-integration.txt` ＋ `m6-b04-r-e2e.txt`）：

```
✔ B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流
✔ B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失
ℹ tests 2 / ℹ pass 2 / ℹ fail 0
---
[1/2] … B04-R1 … / [2/2] … B04-R5 …
  2 passed (4.3s)
```

**约束落实**：R1 只加命名等价用例、不复制实现、不建新页；R2 门控本体＝`src/server/crawl/gates.js`
（唯一实现），以 B02 既有启动查新链注入「未过门槛样本」（相似度回执 ok:false）断言不提前入流；
R3 同一用例内加补扫前置、与 R2 共用同一 `crawl.gates` 读面，**未另建第二套门控判定、不双计**；
R4 前台两类（预览/下载）发起方在 B05/B06，**本批不代验**，生产供给面引用既有 `engine-egress.test.js:11`；
R5 复用既有只读出口与 `installTaskRoutes` 夹具，**未为断言新开产品面**，与 seq 614/1100 同一判定、单一实现；
R6 只登记、不新建用例。

## 2. 任务 B：SUP 十项汇总复核（只核不补）

十项（SUP-03/04/05/07/08/09/10/12/14/15）**均有命名用例**，逐项给 `用例文件:行` 与覆盖判断的表见
`m6-closeout.md` §3。独立复核结论：**断言覆盖 `ledger/DECISION_LEDGER.md` §2 要点，未发现缺断言，
本单 0 补充**。要点与落位摘要：

- SUP-03 `task-sup.spec.js:24`（禁用/低强调＋「暂无记录」＋点击键盘不展开＋DOM 0 命中）＋`task-routes.test.js:196`。
- SUP-04 `results-paging.spec.js:19/55` ＋ `results-routes.test.js:157`（一次直达、末页真实剩余；
  「筛选不清空」属 G-CAND-380 已承载义务，由同族 `results-source-filter.spec.js:17/26`、`results-search.spec.js:37` 承载）。
- SUP-05 `scheduler.test.js:6/30/49` ＋ `engine.test.js:165/228` ＋ `rounds.test.js:99`（三档、降档、插队接续、
  不重抓不重算、重启队列 GM-222 联动）。
- SUP-07 `task-sup.spec.js:51` ＋ `sup-07-paging-no-side-effect.test.js:41`（往返 10 次四不变）。
- SUP-08 `results-artist-groups.spec.js:138`（返回原页 A/B 收起＋同页语义回归；「不强制定位到顶部」为约束性注记，
  同族 `results-session.spec.js:73` 承载）。
- SUP-09 `results-restart.spec.js:8` ＋ `task-routes.test.js:214`（重启回第 1 页、页码不落 ui_pref）。
- SUP-10 `results-paging.spec.js:36/55` ＋ `results-routes.test.js:157`（越界钳末页、无空页/假画师/第 0 页）。
- SUP-12 `task-sup.spec.js:76` ＋ `sup-07-paging-no-side-effect.test.js:61`（重复 5 次四组不变）。
- SUP-14 `task-sup.spec.js:104` ＋ `...:84`（切画师/任务快照相等、计数不增）。
- SUP-15 `task-sup.spec.js:123` ＋ `...:106`（切页/切画师后台任务快照逐项不变，与 12/14 各自独立断言）。

## 3. 任务 C：5 seq 登记

| seq | 登记文件 | 节名 | 关键义务 |
|---|---|---|---|
| 253 | `artifacts/B04/evidence/open-deferred.md` | 全文（区域指向／为什么推迟／与哪些 Locked 不符／复检条件／本批边界） | 保持 **OPEN_DEFERRED**；不重设计/删字段/改区域；复检＝全量现行 Locked ＋ 原项目源码 ＋ 真实应用呈现逐项核查 |
| 256 | `artifacts/B04/evidence/m6-closeout.md` | §5 「门控顺序登记」 | 三阶段（① 功能与内容 Grill → ② 分页/排布 → ③ 整体验收对比）＋本轮处第 ① 阶段；现阶段不得就页签位置/排布/像素细节发问 |
| 257 | 同上 | §6 「交付物负向清单」 | 本批**不产出**整页 HTML／真实比例截图／可操作 UI 模拟作为交付；v6.173—v6.175 仅历史参考 |
| 265 | 同上 | §7 「阶段确认登记」 | 53 项审计＝24 Locked 禁重问 / 5 原源码合法继承 / 17 待实现或验证 / 4 分页展示延期 / 3 撤销禁重问；**定案=需求覆盖确认，不是实现验收** |
| 266 | 同上 | §8 「分页方向登记」 | 方向 C：四内容组为框架；最终四内页与顺序依 G283/G284（账目 seq 269/270）锁定；先期讨论不构成现行未决 |

**硬约束逐条核**：

- `open-deferred.md` 全文 `grep` 禁用词（`已达标/已通过/RESOLVED/PASS`）→ **0 命中**；状态字串 OPEN_DEFERRED
  出现 5 次，未把该区域判为任何完成态/终结态。
- `m6-closeout.md` §9「阻断风险」第 1 条即 OPEN_DEFERRED（seq 253），按规则**在本单不关闭**。
- 未新建整页 HTML 预览、截图或可操作 UI 模拟作为交付（seq 257）；`proof.js` auto `shotAfterEach` 的落图是
  测试框架既有副产物，不列交付物、不作证据（已在 `m6-closeout.md` §6 注明）。
- 5 条均以文档承担义务，**未改任何产品代码**；无需接线，无申请。

## 4. 任务 D：`m6-closeout.md` 汇总

六个必需部件逐条给编号引用（全文 `artifacts/B04/evidence/m6-closeout.md`）：

1. **315 行状态统计实跑** → §1：`node tools/verify-batch-table.mjs B04` 末两行原样
   `统计：已实现 227 / 未实现 84 / 待依赖 4` ／ `PASS BATCH-TABLE B04`（227+84+4=315）。
2. **B04-R1…R6 表** → §2（6 行，含用例文件:行／用例名／运行命令／pass 行）。
3. **SUP 十项表** → §3（10 行，含覆盖 §2 要点判断与依据）。
4. **5 seq 登记索引** → §4（seq → 文件 → 节名）。
5. **阻断风险清单** → §9（① OPEN_DEFERRED 253 未关闭；② B04-R 改前缺证据已关闭；③ 79 行欠账观察项；④ 无新增未关闭缺漏）。
6. **四校验器末行 ＋ node --test 汇总三行 ＋ 体积 count=0** → §10。

## 5. 第 2—5 项逐条表态（每项改法自证不违反）

**第 2 项 · 模块化**：4 条新增命名用例按层就位——R2/R3/R4/R6 在 integration（`node --test`，
领域可脱离 UI 测试），R1/R5 在 e2e（真实前端复核），未把 UI 判定塞进领域测试、未把领域判定塞进 e2e。
依赖单向：测试只 import 既有夹具（`_crawl-fixture.js`、`port-pool-helpers.js`、`_task-payload.js`）与
`src/` 既有导出，未新增反向依赖、未新建产品层。单文件体积：新增 2 文件 4045 B / 2729 B、
改后 `dashboard-shell.spec.js` 13963 B，均 ≤20000 B；PowerShell 体积检查 **count=0**。未压缩、未生成绕过、
未用 `--no-verify`、未上调阈值。

**第 3 项 · 禁止补丁套补丁**：门控唯一权威＝`src/server/crawl/gates.js`，R2 与 R3 共用同一
`crawl.gates.releaseSet/pendingSet` 读面，未建第二套门控判定、未加覆写/旁路/兼容层；R5 与 seq 614/1100
共用「刷新调用链不触达轮次创建」单一判定，未另建刷新钩子或轮询；R1 只加命名等价用例，未复制实现；
5 seq 全为文档登记，未以「补丁文件装修补」；本单**未新增任何机制**（新增机制是屎山信号），
只新增命名用例与登记文档。

**第 4 项 · 禁止给不存在的东西加判定、校验**：未新增任何公开面/导出、未加不可达分支、未为「以后可能」
写回退；R5 复用既有只读出口（`/api/dashboard/tasks`）与既有 `installTaskRoutes`，未为断言新开产品面；
R4 复用既有 `createPortPool` ＋ `FULL`/`fakeClock` 夹具，未造新池实现或测试专用替身；未对上层已保证的
不变量重复校验。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=823`（零读者键阻断）。

**第 5 项 · 必须留下良好的修改空间**：同一事实单处表示——B04-R 表只在 `m6-closeout.md` §2、
SUP 表只在 §3、5 seq 索引只在 §4、gate 只在 §10，本报告只引用不复刻全文；`open-deferred.md` 是
seq 253 的唯一登记处。改动面小：2 个新测试文件 ＋ 1 个既有 spec 追加 2 条用例；改某条断言只牵涉
该用例文件，不牵涉产品代码、不牵涉 `fill.json`/`rule-table.md`。未改 `src/**`。

（第 1 项 · 功能完整：见 §1 红→绿、§2 十项覆盖、§3 五条登记、§6 gate 全绿；本单交付的每条
都有 `文件:行` 或 `命令 + 实际输出`，不丢 seq 覆盖。）

## 6. gate 汇总（自跑，实际输出）

```
node --test                              → ℹ tests 873 / ℹ pass 872 / ℹ fail 0 / ℹ skipped 1（EXIT=0）
node tools/verify-batch-plan.mjs          → PASS V1–V7
node tools/verify-schedule.mjs            → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04     → 统计：已实现 227 / 未实现 84 / 待依赖 4
                                          → PASS BATCH-TABLE B04
node tools/verify-readers.mjs             → PASS ZERO-READER keys=823
体积 count=0（Get-ChildItem src,tests -Recurse -File，代码扩展名 >20000 B）
```

因**新增/改变 e2e**（追加 B04-R1/R5 两条），已按派单跑 `npm run build`（`✓ built in 19.65s`）后
`npx playwright test --reporter=line` 全量：

```
224 passed (1.4m)     # 基线 222 ＋ 本单 2 条，预期 ≥222 成立
```

e2e **已跑、无「未跑」项**。全文：`m6-gate-node.txt` / `m6-gate-validators.txt` / `m6-gate-e2e.txt`，
新增用例的 targeted 输出在 `m6-b04-r-integration.txt` / `m6-b04-r-e2e.txt`。

## 7. 关闭项清单（22 项，逐项核）

| # | 项 | 关闭依据 |
|---|---|---|
| 1—6 | B04-R1 / R2 / R3 / R4 / R5 / R6 | §1 红→绿，4 条新增命名用例全 pass（R6 登记随 R2 证据） |
| 7—16 | SUP-03 / 04 / 05 / 07 / 08 / 09 / 10 / 12 / 14 / 15 | §2，十项覆盖 §2 要点，0 补充 |
| 17—21 | seq 253 / 256 / 257 / 265 / 266 | §3，5 份登记落盘（253 保持 OPEN_DEFERRED 为其登记内容） |
| 22 | `m6-closeout.md` 汇总（6 部件） | §4，6 部件齐、阻断风险列 OPEN_DEFERRED |

22/22 关闭。说明：**OPEN_DEFERRED（seq 253）按 `G-CAND-266` 规则保持开放**，它是登记内容／阻断风险
（差异本体待第 ③ 阶段整体验收），**不是本单任务项**；本单任务项「seq 253 登记」已关闭并如实列入
`m6-closeout.md` §9 第 1 条。79 行 M1—M5 前向依赖/欠账按派单零声明不在本单，判定未触碰。

## 8. 边界声明

- 未改 `src/**`、`artifacts/B04/fill.json`、`rule-table.md`、`m5-*.md`、`ledger/**`、`AGENTS.md`、
  `HANDOFF.md`、`PLAYBOOK.md`。
- 未 `git add/commit/tag`；工作区前置 `M HANDOFF.md`、`M PLAYBOOK.md`、`artifacts/B03/screenshots/**`
  与重建的 `dist/web` 均为会话前既有状态或 e2e 固定设施副产物，已在 §0 如实登记，未触碰其判定。
- 本单未做 G 行终态复判（按最高要求 1 第二段，终态随 B00—B12 全部施工完成后一次性执行）。
- 审核阻断只对功能缺漏：本单发现的唯一功能缺漏（B04-R1…R6 改前缺可运行证据）已补齐关闭；
  措辞/散文归属/表述矛盾未作阻断项。

FINAL: 22/22 已关闭
