# B04 M6 收口汇总（closeout）

本文件是 M6 收口载体，同时承担两份职责：① seq 256/257/265/266 四条登记型规则的**义务落盘**
（§5—§8 专节）；② B04-R1…R6、SUP 十项、315 行状态、阻断风险与 gate 的**汇总复核**（其余各节）。
seq 253 的登记在独立文件 `artifacts/B04/evidence/open-deferred.md`（保持 OPEN_DEFERRED）。

## 0. 本单范围与依据

- 本单只做任务 A—D 四件事：B04-R1…R6 汇总复核并补齐、SUP 十项汇总复核、5 seq 登记、汇总落盘。
- B04 `fill.json` 现为已实现 227 / 未实现 84 / 待依赖 4（315 行）。其中本单 M6 的 5 条＝
  seq 253/256/257/265/266；其余 79 行是 M1—M5 期登记的前向依赖/欠账，判定不在本单、**未触碰**
  （由主控另做归属重判）。
- 5 条登记**都以文档承担义务**，本单未改任何产品代码；`artifacts/B04/fill.json`、`rule-table.md`
  未改（由主控二审 PASS 后回填）。
- 判据回方案 `artifacts/B04/construction-plan.md`：§1.2（35—46 行）、§1.4（53—60 行）、
  §9 M6 行（668 行）、§10.2（688—696 行）、§10.3（698—711 行）；义务原文回
  `G_CURRENT_EFFECTIVE_CLEAN.json` 与 `artifacts/B04/fill.json` 键 `253/256/257/265/266` 的 plan 字段。

## 1. 315 行状态统计实跑（编号 D-1）

命令：`node tools/verify-batch-table.mjs B04`，末两行实际输出（原样）：

```
统计：已实现 227 / 未实现 84 / 待依赖 4
PASS BATCH-TABLE B04
```

227 + 84 + 4 = 315。本单 M6 的 5 条含在 84 未实现内，按批次收口口径由主控二审 PASS 后回填为
「已实现」并附证据指针；本单不改 fill.json。机器输出全文：`artifacts/B04/evidence/m6-gate-validators.txt`。

## 2. B04-R1…R6 汇总复核表（编号 A / D-2）

**先核**：`grep -rn "B04-R" tests` 改前仅 `tests/integration/crawl/engine-egress.test.js:1` 的注释，
`grep -rn "test(.*B04-R" tests` 0 命中（证据 `artifacts/B04/evidence/m6-b04-r-red.txt`）。方案 §1.2 与
§10.1 要求「B 块用例名含 `B04-R*`」，故六项改前**缺可运行证据，属功能缺漏**，本单已补齐。

| 项 | 用例文件:行 | 用例名 | 运行命令 | 实际输出（pass 行） |
|---|---|---|---|---|
| B04-R1 | `tests/e2e/dashboard/dashboard-shell.spec.js:189` | `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `npx playwright test tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R" --reporter=line` | `[1/2] … B04-R1 … ` → `2 passed (4.3s)`（`m6-b04-r-e2e.txt`） |
| B04-R2 | `tests/integration/crawl/b04-r2-seq90-gate.test.js:15` | `B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `node --test tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js` | `✔ B04-R2/B04-R3/B04-R6 …` → `pass 2 / fail 0`（`m6-b04-r-integration.txt`） |
| B04-R3 | 同上 `:15`（同一用例内加补扫前置） | 同上（同一用例名含 B04-R3） | 同上 | 同上（用例内 `B04-R3：补扫未过门槛样本不提前入流`／`补扫全程不产生未过门控入流` 断言通过） |
| B04-R4 | `tests/integration/crawl/pool-coexistence.test.js:17` | `B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | 同上 | `✔ B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` → `pass 2 / fail 0` |
| B04-R5 | `tests/e2e/dashboard/dashboard-shell.spec.js:208` | `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | 同 R1 | `[2/2] … B04-R5 …` → `2 passed (4.3s)` |
| B04-R6 | 随 R2 证据：`tests/integration/crawl/b04-r2-seq90-gate.test.js:15` | 只登记、不新建用例（以 R2 同一运行证据覆盖两行、不双计） | 同 R2 | 同 R2 的 `✔ … pass 2 / fail 0` |

**红→绿**：

- 改前（`m6-b04-r-red.txt`）：`grep -rn "test(.*B04-R" tests` → `(0 命中)`；六项无可运行证据。
- 改后（`m6-b04-r-integration.txt` / `m6-b04-r-e2e.txt`）：4 条新增命名用例（R2/R3/R6 合 1 条、R4 1 条、
  R1 1 条、R5 1 条）全部 pass；`node --test` 由 871/870/0/1 增至 873/872/0/1，e2e 由 222 增至 224 passed。

**逐项落点与约束落实**：

- R1：与 seq 1092 同一断言（入口可达＋四内页集中呈现可核信息）；现有 `dashboard-shell.spec.js`
  的 250/276、269/270/271 已覆盖同一目标，本单只加**命名的等价用例**，不复制实现、不建新页。
- R2：以 B02 既有启动查新链（`ensureStartupRound` 启动查新轮＋`fetchRecords` 注入样本）注入
  「未过门槛样本」（相似度回执 `ok:false`），断言 `releaseSet` 不含该样本、`pendingSet` 留 `gate_pending`；
  门控本体＝`src/server/crawl/gates.js`（单一实现）。
- R3：同一用例内先跑历史补扫轮（`openRescanRound` + `full_history` 前置），补扫样本同样经
  `crawl.gates.releaseSet/pendingSet` 判定；**未另建第二套门控判定**，与 R2 共用同一夹具与同一读面，不双计。
- R4：生产供给面（抓取请求一律 background tier 过池）已由 `engine-egress.test.js:11`（`1032 …`）覆盖；
  本单补池内仲裁面：3 个 background 任务共存、池满被压入队留置（wait 不兑现、不被拒绝/丢弃）、
  释放槽后经 `arbitrate()` 空档继续。前台两类（预览/下载）发起方在 B05/B06，本单**不代验**。
- R5：`page.reload()` 复核刷新调用链零写请求＋刷新前后任务列表逐项相等；复用既有只读出口与
  `installTaskRoutes` 夹具，**未为断言新开产品面**；与 seq 614/1100 同一判定、单一实现。
- R6：与 seq 90 同组用例互认，只登记于本表与 R2 用例注释，以 R2 同一运行证据覆盖两行，不新建用例、不双计。

## 3. SUP 十项汇总复核表（编号 B / D-3）

逐项独立复核：十项**均有命名用例**，断言覆盖 `ledger/DECISION_LEDGER.md` §2 要点，**未发现缺断言，
本单 0 补充**（只核不补）。"覆盖依据"列给 §2 验收断言要点 ↔ 实际断言行。

| 项 | 用例文件:行 | 用例名 | 覆盖 §2 要点？ | 覆盖依据 |
|---|---|---|---|---|
| SUP-03 | `tests/e2e/dashboard/task-sup.spec.js:24`；`tests/integration/crawl/task-routes.test.js:196` | `SUP-03 确证空历史：分组标题本身禁用/低强调＋「暂无记录」；点击键盘均不展开；无假轮次/空白卡/无数据页码` | 是 | §2 行 59：禁用/低强调＋「暂无记录」(`:28—33`)、点击与 Enter/Space 不展开(`:35—42`)、DOM 无假轮次/空白卡/无数据页码(`:44—46`)、零写请求(`:48`)；`:196` 补历史轮次倒序回归 |
| SUP-04 | `tests/e2e/dashboard/results-paging.spec.js:19`、`:55`；`tests/integration/crawl/results-routes.test.js:157` | `SUP-04 45 位画师分 3 页：点第 3 页一次直达…` | 是 | §2 行 66 本项独有缺口＝「任一有效页一次直达」：`:27` 只发一次 `page=3`、`:28—33` 末页真实剩余与页码；`:157/176—177` 集成侧直达；「来源筛选与名称搜索不清空」属 `G-CAND-380`(seq 366) 已承载义务（§2 行 65/67），由 `results-source-filter.spec.js:17/26`、`results-search.spec.js:37` 同族承载，非本项独有缺口 |
| SUP-05 | `tests/unit/crawl/scheduler.test.js:6`、`:30`、`:49`；`tests/unit/crawl/engine.test.js:165`、`:228`；`tests/integration/crawl/rounds.test.js:99` | `SUP-05 D019-1/2/3 …` | 是 | §2 行 71—78：三档(`:6`)、降档不取消不改内容(`:6/19—23`)、档3(`:6/25—27`)、优先级变化不重算(`:30/44—46`)、作品边界让位与立即接续(`:49/57—69`)、不重抓不重算(`:165/198—201`)、非零游标续跑(`:228`)、重启队列顺序(`:99` 628/631，GM-222 联动) |
| SUP-07 | `tests/e2e/dashboard/task-sup.spec.js:51`；`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:41` | `SUP-07 历史翻页/直达/返回往返10次：请求计数、任务状态、轮次成果、整轮汇总四不变` | 是 | §2 行 93：往返 10 次(`:56—59`)、零写请求与只读重取(`:62—63`)、载荷逐字节相等(`:65—70`)、不加旧轮次(`:72`)；集成 `:47—58` 四不变＋`snapshotSideEffects` 全表＋无写路由 |
| SUP-08 | `tests/e2e/dashboard/results-artist-groups.spec.js:138` | `SUP-08 翻页后返回原页，该页此前展开的画师组全部收起` | 是 | §2 行 100：第 1 页展开 A/B → 切第 2 页 → 返回第 1 页 A/B 收起(`:141—149`)；同页 G357/G358/G359 语义不变(`:150—154` 返回后仍可再次多开)。「返回不强制定位到顶部」为约束性回归注记，同族 `results-session.spec.js:73`（381 不跳顶）承载，本用例在收起态上就地重开、不引入跳顶动作 |
| SUP-09 | `tests/e2e/dashboard/results-restart.spec.js:8`；`tests/integration/crawl/task-routes.test.js:214` | `SUP-09 翻到第 3 页后重启回第 1 页，页码不落 ui_pref` | 是 | §2 行 107：停第 3 页 → 重载 → 第 1 页(`:13—15`、`:23—27`)、无页码残留(`/api/ui-prefs/results-page` 404，`:18—20`)；`:214` 页码类键不落 ui_pref |
| SUP-10 | `tests/e2e/dashboard/results-paging.spec.js:36`、`:55`；`tests/integration/crawl/results-routes.test.js:157` | `SUP-10 批次缩小后原第 3 页被钳到末页…` | 是 | §2 行 114：页号超范围钳到有效页(`:42—46`)、页号条只 1 页(`:49`)、无第 0 页/空页/假画师(`:47`、`:51—52`)；集成 `:178—182` 越界钳末页/第 0 页归一 |
| SUP-12 | `tests/e2e/dashboard/task-sup.spec.js:76`；`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:61` | `SUP-12 页码切换/开合重置重复5次：抓取/下载/探活计数、后台任务、身份、成果统计四组不变` | 是 | §2 行 131：重复 5 次(`:83—88`)、零写请求(`:90`)、身份/进度逐项不变(`:91—96`)、成果 KPI 卡位稳定(`:98—101`)；集成 `:67—81` 四组不变＋`port_observation`/`rescan_queue` 0 行 |
| SUP-14 | `tests/e2e/dashboard/task-sup.spec.js:104`；`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:84` | `SUP-14 切画师/任务：计数不增、任务快照逐项相等、旧轮次不因切换被改写` | 是 | §2 行 149：A→B→A→B 只绑真实任务 ID(`:107—110`)、零写请求(`:112`)、载荷一致(`:113—116`)、旧轮次 2 条倒序不变(`:117—120`)；集成 `:92—103` 快照＋轮次数/统计不变 |
| SUP-15 | `tests/e2e/dashboard/task-sup.spec.js:123`；`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:106` | `SUP-15 切页/切画师前后后台任务快照逐项不变（与 SUP-12/14 各自独立断言）` | 是 | §2 行 157：切页/切画师前后下发载荷逐字节相等(`:127—142`)、零写请求(`:144`)；集成 `:112—121` 逐列 taskSnapshot 相等、不新增任务、快照覆盖后台任务表 |

结论：十项断言各自独立、互不替代（DECISION_LEDGER §2 对 SUP-07/12/14/15 的四处独立登记要求成立），
本单无需补最小断言。

## 4. 5 seq 登记索引（编号 C / D-4）

| seq | 性质 | 登记文件 | 节名 |
|---|---|---|---|
| 253 | 截图不符区域保持 OPEN_DEFERRED，不得标完成态/终结态，不重设计/删字段 | `artifacts/B04/evidence/open-deferred.md` | 全文（§一 区域指向／§二 为什么推迟／§三 与哪些 Locked 不符／§四 复检条件／§五 本批边界） |
| 256 | S04 三阶段门控顺序 | 本文件 `m6-closeout.md` | §5 「门控顺序登记」 |
| 257 | Grill 完成前不产出整页 HTML/截图/UI 模拟 | 本文件 `m6-closeout.md` | §6 「交付物负向清单」 |
| 265 | 覆盖确认 A：53 项功能审计；定案≠47/53 已实施 | 本文件 `m6-closeout.md` | §7 「阶段确认登记」 |
| 266 | 分页方向 C：四内容组为框架 | 本文件 `m6-closeout.md` | §8 「分页方向登记」 |

5 条均以文档承担义务，**本单未改产品代码**；若某条要改产品代码，按硬约束应先停下写在报告里、不擅改——
本单复核结论：5 条都无需接线，无此情形。

## 5. 门控顺序登记（seq 256）

原文依据：`G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-269`（`S04_INTERVIEW_SEQUENCE_FUNCTION_AND_CONTENT_FIRST=LOCKED_BY_USER`）；
账目 `artifacts/B04/fill.json` 键 `256`（plan 三项＝登记断言／合法布局 Locked 回归／功能清单回归）。

**三阶段（严格按序，不得越级）**：

1. ① 功能与内容：按全量现行 Locked 和 947 份原始源码审计所有 S04 合法功能、真实字段、数据口径、业务边界、
   错误及恢复、任务/画师/来源信息，做去重功能清单，逐项深入 Grill，直到全部必要功能与内容已确认。
2. ② 分页/排布：完成第 ① 阶段后才开始提问 S04 内分页数量、页名、顺序、控件位置、端口卡片细节布局及跨页状态。
3. ③ 整体验收：最后进行完整设计对比和用户指出的不符区域整体验收（G266/seq 253 的第 ③ 阶段复检条件在此）。

**本轮所处阶段**：第 ① 阶段（功能与内容）。本批 B04 M1—M6 均为功能与内容施工与验收，
**现阶段不得就页签位置、页面排布、视觉像素细节向用户发问**；已存在的合法布局 Locked
（G262/G263/G264/G268/G283/G284/G285/PT24/PT27 等）保留为将来第 ② 阶段约束，不删除；
不得因未勾选或尚待决就取消原项目合法功能。本单未产出任何第 ②／③ 阶段的排布定案或发问材料。

## 6. 交付物负向清单（seq 257）

原文依据：`G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-270`
（`NO_MORE_COMPLETE_S04_HTML_UNTIL_FUNCTION_CONTENT_GRILL_DONE=LOCKED_BY_USER`）；账目键 `257`。

**本批明确不产出**（否定型验收）：

- 不生成新的整页 HTML（完整 S04 页面预览）。
- 不产出 PC 浏览器真实比例截图作为交付。
- 不产出可操作 UI 模拟作为交付、也不以上述任一项代替需求确认或验收。
- 不在本批制作布局阶段的 PC HTML 预览（该动作属第 ②／③ 阶段，按用户最新要求再启）。

**引用边界**：既有 v6.173—v6.175 HTML 及截图只作**历史参考**，含不符 Locked / 示例内容，
不视为已批准的设计或项目实现。本批交付物＝精简 Markdown/JSON/CSV、测试代码、证据文本与本汇总，
未改 947 份原始非 V5 源码、未以演示稿充当证据（与 seq 253 §二 同源）。

> 说明：`tests/e2e/fixtures/proof.js` 的 auto `shotAfterEach` 是全局固定落图设施，全量 e2e 按其既有机制
> 自动落图到 `artifacts/B03/screenshots/**`；这些落图是测试框架副产物，**不列为本单交付物、不作为
> B04-R 或任何 seq 的证据**（证据是 `m6-b04-r-e2e.txt` / `m6-gate-e2e.txt` 的 pass 输出文本）。

## 7. 阶段确认登记（seq 265）

原文依据：`G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-279`
（`S04_FUNCTION_AND_CONTENT_FINAL_COVERAGE=A; CONTENT_PHASE_CLOSED_NOT_IMPLEMENTATION_ACCEPTANCE`）；
账目键 `265`。

**53 项功能审计边界**（v6.177-R09 完整交接 ZIP 的 53 项去重功能审计＋全部现行有效 Locked）：

| 分类 | 项数 | 含义 |
|---|---:|---|
| Locked 禁重问 | 24 | 已锁定内容，D001—D018 与已 Locked G 不得重问 |
| 原源码合法继承 | 5 | 947 份原始源码中合法继承的功能 |
| 待实现或验证 | 17 | 17 项实现/验证风险，仍待处理 |
| 分页展示延期 | 4 | 分页/展示类延期项 |
| 撤销禁重问 | 3 | 已撤销条目，禁止恢复重问 |
| 合计 | **53** | 24+5+17+4+3 |

**状态标注（硬约束）**：**定案 = 需求覆盖确认，不是实现验收**。阶段定案仅表示用户确认需求覆盖完成，
**不表示 47/53 项都已实施或通过测试，也不表示 17 项技术风险已解决**。本条只关闭
「S04 功能与内容覆盖是否已全部确认」这道门控，不在本批提问分页/排布、不创建 HTML、不开发/运行/测试
或修改 947 份原始非 V5 源码。

**未决清单回归**：V08、G266 待整体界面验收、全局七按钮顺序、S04 分页数/页名/顺序/入口、
跨页状态/卡片排布/响应式细节及网络重构静态风险等 PENDING 全部保留不代选；G265 误读已撤销、
v6.178 支线 G272 未纳入且不得复用。本单未把本轮定案当作程序或 UI 验收结论。

## 8. 分页方向登记（seq 266）

原文依据：`G_CURRENT_EFFECTIVE_CLEAN.json` `G-CAND-280`
（`S04_PAGING_DIRECTION=C; FOUR_CONTENT_GROUPS_PROVISIONAL; FINAL_PAGE_COUNT_AND_COMBINATIONS_PENDING`）；
账目键 `266`。

- **方向 C**：认可「端口监控 / 抓取任务 / 抓取成果 / 运行状态」四个内容组作为**讨论框架**（先期框架）。
- **最终四内页与顺序依 G-CAND-283 / G-CAND-284 锁定**（账目 seq 269/270）：四内页正式名称由
  G283 锁定、固定顺序由 G284 锁定；本条的先期讨论**不构成现行未决**，四内容组只是规划框架，
  最终页名/数量/顺序不由本条代选。
- **结构回归**：端口监控独立默认页（seq 250 / G262）、任务与成果分开（seq 267 / G281）、
  运行状态独立（seq 268 / G282）成立；顶部紧凑横向内页签依 G285；全局七入口顺序依 G479。
- **禁止**：不得据此擅设第五页、不得删合法内容、不得把「四组」误读为排布已定案。
  本单未产出任何第五页或排布定案。

## 9. 阻断风险清单（编号 D-5）

1. **OPEN_DEFERRED（seq 253）— 未关闭、阻断风险**：截图不符区域（S04 壳上部呈现区）与现行
   Grill 决定严重不符，按 `G-CAND-266` 保持 OPEN_DEFERRED，推迟到第 ③ 阶段整体验收，复检条件见
   `artifacts/B04/evidence/open-deferred.md` §四（全量现行 Locked ＋ 原项目源码 ＋ 真实应用呈现逐项核查）。
   本批不重设计、不删字段、不改区域、不把该区域判为任何完成态。**该风险在本单不关闭**。
2. **B04-R1…R6 改前缺命名用例（本单发现的功能缺漏）— 已关闭**：改前 6 项无 `B04-R*` 用例名、
   无可运行证据；本单补齐 4 条命名用例（R2/R3/R6 合 1 条）并全部 pass（§2 红→绿）。6/6 关闭，
   不再阻断。
3. **79 行 M1—M5 前向依赖/欠账（观察项，非本单阻断）**：`depends=@M4` 22、`@B05/B06+@M4` 18、
   `@B05/B06` 8、`@M5` 1、`@B05/B06+@M5` 2、无 depends 28；按任务零声明**不在本单**，
   判定未触碰，由主控另做归属重判。
4. **无新增未关闭缺漏**：除第 1 条（按规则保持 OPEN_DEFERRED）外，本单 A—D 复核未发现其他功能缺漏。

## 10. gate 汇总（编号 D-6）

四校验器末行（`artifacts/B04/evidence/m6-gate-validators.txt`）：

```
node tools/verify-batch-plan.mjs     → PASS V1–V7
node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 → PASS BATCH-TABLE B04
node tools/verify-readers.mjs        → PASS ZERO-READER keys=823
```

`node --test` 汇总三行（+ 一行 skipped，全文 `artifacts/B04/evidence/m6-gate-node.txt`）：

```
ℹ tests 873
ℹ pass 872
ℹ fail 0
ℹ skipped 1
```

体积（PowerShell：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }`）：

```
count=0
```

e2e（`npm run build` 后 `npx playwright test --reporter=line`，全文 `artifacts/B04/evidence/m6-gate-e2e.txt`）：

```
224 passed (1.4m)     # 基线 222 + 本单 2 条（B04-R1/R5），预期 ≥222 成立
```

证据文件索引：`m6-b04-r-red.txt`（改前）、`m6-b04-r-integration.txt`（R2/R3/R4/R6 新增用例）、
`m6-b04-r-e2e.txt`（R1/R5 新增用例）、`m6-gate-node.txt`、`m6-gate-validators.txt`、
`m6-gate-e2e.txt`，均在 `artifacts/B04/evidence/`。
