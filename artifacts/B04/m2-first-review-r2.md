# B04 · M2 一审 r2（复核整改 r1/r1b，全文重审）

- **审核对象**：`artifacts/B04/m2-report.md`（实测 21569 B）；整改 `artifacts/B04/m2-remediation-r1.md`（实测 17846 B，含 `## r1b 追加`）；代码改动面 `git status --porcelain -uall -- src/ tests/`（实测 **27 件**）；证据 `artifacts/B04/evidence/{m2-node.txt 80153 B, m2-e2e.txt 532 B, m2-migrate.txt 2903 B, m2-r1b-grep.txt 24 B}`；对照基线 `artifacts/B04/m2-first-review-r1.md`（实测 24900 B，FAIL/4）。
- **依据**：`artifacts/B04/construction-plan.md`（B04 方案，两审 PASS；迁移编号 `012_ui_pref.sql` 见 `:69/:117/:138/:151/:226/:237`）；`ledger/BATCH_PLAN.md` §6.1（`:217` 甲、`:218` 乙、`:219` 待依赖(b)、`:223—225` 跨批锚定、`:235` 三列、`:247` 段级最严、`:248` 两扫描、`:249` 报告不得引用施工声明）；`artifacts/B04/rule-table.md` 17 行逐字回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。
- **范围**：本轮只审「M2 交付与报告在 r1/r1b 整改后是否成立」。记账回填（`fill.json`/`rule-table.md`）由主控在 PASS 后单独做，不在本轮范围。
- **方式**：只读审核；除本报告外未改动工作区任何 `src/`/`tests/` 文件；未进入 plan mode；未改 `.data/r275.db`（Track C 用副本只读探测）；判据是原件与实跑，不是报告自洽。§复跑输出全部为本轮实跑原文，无「未执行」项、无引用报告数字冒充。

## 判据（项目最高要求五项原文照抄，AGENTS.md 顶部 2026-11-04 定；PASS 须五项同时成立）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 结论

**FAIL**，阻断 **3** 项。gate 全绿（本轮实跑 7 道，见 §复跑输出），E3/E4 实质关闭、E1 关闭、17 行重判成立、改动面恰 27 件无越界；但 **E2 未改净**（报告残留 1 处不存在的 `ev` 用例名、6 条「已实现」日志行的生产装配链 `loc` 指向空处），且 **P4 的 `012` 版本冲突隐患未收敛**（两审 PASS 的 plan 仍写 `012_ui_pref.sql`、报告未声明约束）。「功能完整」（本批交付项的证据在报告层不可逐行复现）与「必须留下良好的修改空间」（同一事实多处不一致、编号约定冲突）因此不成立；PASS 须五项同时成立，故不予 PASS。

## 上轮阻断关闭情况

**E1（11 条统计/结算 seq 乙段无生产调用链，不得判已实现）— 已关闭**。依据：`m2-report.md:11`/`:54`/`:58—68` 把 197/198/199/200/205/207/210/248/259/320/435 全部改判「未实现（欠账）」，逐行给出「归属：目标 seq/批次｜最终验收证据所在批」三列；`:119` 明写「**不声明**『主落点全部交付』」；`:137`（§5-1）登记 engine/组合根接线缺位为主导欠账、去向 `@B05/B06`。本轮重跑 `:248` 两扫描复证：`createEngine` 全 `src/` 仅 `engine.js:8` 定义；`closeIfIdle` 生产调用仅 `engine.js:114`；`roundMetrics`/`batchMetrics` 读者仅 `rounds.js:48`（在 unwired `closeIfIdle` 内）。11 行判「未实现」成立，且按 `:219` 不得写「待依赖」。E1 关闭。

**E2（§5 缺口登记不完整、§2/§4① 过度声明）— 未关闭（残留 2 处）**。§5 已补齐 11 项、§2 首行 `:54` 改三态计数（6＋11）、`:119` 去掉「全部交付」——主体已改；但派单 §1-1 明确要求的「全文扫描残留过度声明」未净，命中 2 处（详见 阻断 1／阻断 2）：(a) `:63`（§2 行 207）与 `:138`（§5-2）仍引 `E3 组合根装配路径下 P 来源页事实 measured=true` 这一不存在的用例名；(b) `:54` 与 `:119` 把 6 条「已实现」日志行的生产装配链标为 `main.js:216-219`，而该四处实为 `});`／`const crawlQueue = …`／空行／注释。二者都使「已交付项有可运行证据」在报告层不可逐行复现，故 E2 判未关闭。

**E3（`listVersions` 未注入致 P 恒 `measured=false`）— 已关闭**。依据：实读 `main.js:30` `import { createVersions }`、`:210` `const crawlVersions = createVersions(db);`、`:211` `createRounds({ repository: crawlRepo, clock, listVersions: crawlVersions.listByWork })` 注入真实；`settlement.js:65` `const versionRows = listVersions(workId);` 直接调用，全文件无 `typeof`、无 `measured`（`grep -rn measured src tests` 0 命中）；`counters.js:73` `if (!facts.totalKnown) {` 单一条件，无兼容回退。生产装配下 `totalKnown` 可判定：本轮 stub 实跑三分支（见 §复跑输出）`R1_P_no_rows → {"pages":[],"totalKnown":false}`、`R2_Y_no_rows → {…,totalKnown:true}`、`R3_P_with_rows → {p0,p1 均 new,totalKnown:true}`，均可达。新增用例 `counters-settlement.test.js:69` 经 `setup()` 内 `createVersions(db).listByWork`（`:26`）与生产同源必填注入，`:77` `assert.equal(facts.totalKnown, true, '…（无未接线回退）')`、`:78`/`:79` 页/态断言非空洞（若 `listVersions` 为 stub `[]` 则该断言必失败），断言的是真实装配路径而非手工注入。E3 关闭。

**E4（把 M2 增量追加进已应用的 `010_crawl.sql`）— 已关闭**。依据：`sha256sum 010_crawl.sql` 工作树＝`b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c`，`git show HEAD:…010_crawl.sql` 同值，`git diff -- 010_crawl.sql` 空，实测 3742 B；27 件改动面无 010。`012_crawl_settlement.sql`（1550 B）本轮三轨道自跑复现：Track A 全新库 `v0=0 → vAfter=12`、`crawl_work` 列末增 `settlement`、`crawl_round_stat` 表与 `idx_crawl_round_stat_round_taken` 俱在、`log_entry` 在；Track B 回放 001—011 置 v11、预置 2 行 → `migrate()=12`、既有行回填 `1:pending_settle,2:pending_settle`、CHECK 拒绝 `'bogus'`、`crawl_round_stat` 在；Track C `.data/r275.db` **副本**只读核对 `user_version=12`、列含 `settlement`、表含 `crawl_round_stat`、`settlement_groups=[]`，原库未改。派单「请自己复跑：临时目录建新库跑 `migrate()` 并核 `PRAGMA user_version` / `crawl_work` 列 / 表清单。既有库 `.data/r275.db` 已是 v12，不得再改它（只读核对即可）」满足。E4 关闭。

## 逐项判定

| # | 必判项（派单 §1） | 判定 | 依据（一行） |
|---|---|---|---|
| 1 | E1/E2 关闭；11 行义务段切分＋三列归属；全文残留过度声明；6 日志行生产链逐行可读 | **FAIL** | E1 已关闭（11 行三列归属＋§4① 去过度声明＋§5-1 主导欠账）；**E2 未关闭**：`:63`/`:138` 残留不存在 `ev`、`:54`/`:119` 6 行 `loc` 指向 `main.js:216-219` 空处，逐行不可读，两项均属 E2 残留。 |
| 2 | E3 关闭（`main.js` 注入链 `文件:行`／`settlement.js` 无回退／生产装配下 `totalKnown` 可判／新测断言真实装配非手工注入） | **PASS** | `main.js:30/:210/:211` 注入真实、`settlement.js:65` 直调无 `typeof`/`measured`、`counters.js:73` 单条件、三分支实跑可达、`counters-settlement.test.js:69—80` 断言非空洞且装配同源。 |
| 3 | E4 关闭（010 逐字节回 HEAD／012 自洽可跑／`m2-migrate.txt` 两轨道可复现且自跑） | **PASS** | 010 sha==HEAD、diff 空；012 三轨道（A 全新库／B 模拟 v11 回填／C 既有库副本只读）实跑复现列·表·版本·CHECK·回填；原库未改。 |
| 4 | r1b 彻底性（`measured` 0 命中／删除未削弱断言，逐项比断言数） | **PASS** | `grep -rn "measured" src`、`tests` 均 No matches；`counters.test.js:83/88/98` 三条 `assert.equal(…, 1)` 完整（r1b 仅删 fact 对象字段、不断言）；`counters-settlement.test.js:77—79` 保留 3 断言且 `totalKnown=true` 非空洞。报告层未同步属阻断 1，不计本项。 |
| 5 | 17 行从头重判（`:217` 甲／`:218` 乙／`:219`(b)／`:247` 段级最严）；`loc` 唯一可 grep（跨批文件禁裸行号 `:223—225`）；`ev` 用例名存在且断言覆盖义务 | **FAIL** | 判定本身成立：6 已实现（825/826/827/828/1078/1104）／11 未实现（欠账）／0 待依赖／0 不涉及，段级最严；但 6 行 `loc` 不命中事实、1 行（207）`ev` 用例名不存在（实测 `m2-node.txt:181` 为 `…实测全集：…totalKnown=true`），可逐行复现性不成立。 |
| 6 | 改动面恰 27；无越界（`fill.json`/`rule-table.md`/`ledger/`/001—009/`port-pool.js`/M1 已 PASS 的 engine/gates/scheduler/queue/crawl-routes/scope）；无第 28 件 | **PASS** | `git status --porcelain -uall -- src/ tests/`＝27（12 `M`＋15 `??`）；001—009、M1 已 PASS 文件、`ledger/`、`artifacts/acceptance/` 探测全空；4 件 tracked 非 src/tests 改动（HANDOFF.md、fill.json、m1-report.md、rule-table.md）diff 中 M2 17 seq 状态翻转＝0、`m2-*` 证据注入＝0，为 M1 回填/主控交接态（同 r1 O6/O7）。 |
| 7 | 五项逐条 PASS/FAIL ＋ 复跑 gate 并抄录原始输出 | **FAIL** | gate 全绿、原文见 §复跑输出；五项：①功能完整 **FAIL**、②模块化 **PASS**、③禁止补丁套补丁 **PASS**、④禁止给不存在的东西加判定、校验 **PASS**、⑤良好修改空间 **FAIL**。PASS 须五项同时成立。 |

五项逐条补充：② `size_gt_20000_count=0`、全树 max 19133 B、依赖单向（`logs/*` 只 import `db`；`crawl→platform` 只读 `versions.listByWork`；web→api→routes→服务/纯函数→repository→db）、日志域 `{db}` 直注入可脱离 UI 测；③ E4 已把 M2 增量从 010 迁出为独立 012、E3 已删 `typeof…:null` 兼容回退、脱敏/查询/结算/统计各单一权威实现，无覆写旁路；④ `totalKnown=false` 唯一且可达（P1）、无不可达分支、`reopen` 为原件＋两审 PASS 方案要求的合法状态机声明（r1 Q1 已裁），不触第 4 项。

## 主控必判点裁决

**P1「三种 `totalKnown=false` 来源是否仍可达／有无不可达分支」— 前提需更正，结论 PASS（第 4 项未违规）**。实读 `settlement.js`：`totalKnown=false` **只有 1 处**（`:69`），条件 `sources.has('P') && !ownRows.some(r => r.source === 'P')` 把「P 无 P 版本行」与「P 页待定」并为同一条件；「无行且非 P」走 `:71` 的 Y/D 单图帖真事实分支并返回 `totalKnown=true`（`:78`）。派单所列「三种来源」实为 1 个 false 点＋2 个 true 点，前提过强。本轮 stub 实跑（原文见 §复跑输出）：`R1_P_no_rows = {"pages":[],"totalKnown":false}`、`R2_Y_no_rows = {"pages":[{"page":"single","source":"Y","state":"new"}],"totalKnown":true}`、`R3_P_with_rows = {"pages":[{"page":"p0",…},{"page":"p1",…}],"totalKnown":true}`，三分支全部可达，无不可达分支，不触第 4 项。

**P2「`ALTER TABLE … ADD COLUMN … NOT NULL DEFAULT … CHECK(...)` 是否合法、默认回填是否合 259」— ALTER 合法；回填有潜在挂起风险，判观察项（不阻断）**。Track B 实跑：`cols_after` 末增 `settlement`、`check_rejects_bogus=true`（CHECK 生效）、既有 2 行回填 `1:pending_settle,2:pending_settle`，故 SQLite/`node:sqlite` 下该语句合法且回填生效，符合 259「可恢复期暂不结算」。但潜在挂起成立：已闭合轮次的历史行只能经 `repository.settleRoundWorks`（`repository.js:232`，`WHERE settlement='pending_settle'`）翻转，而它只由 `rounds.closeIfIdle`（`rounds.js:47`）调用、`closeIfIdle` 生产调用点仅 unwired `engine.js:114`；叠加 `listSettledWorks`（`repository.js:197`）过滤 `settlement='settled'`，这类行永不显 settled。影响潜在（`roundMetrics`/`batchMetrics` 同 unwired；259 状态机本属 11 行欠账半区、已登记 `@B05/B06`）→ 登记为观察 O2，不单独阻断。

**P3「§5 11 项自述逐项可核、有无把『已修』写成『不需要』」— PASS**。逐项核：`reopen` 全 `src/` 仅 3 处（`012_crawl_settlement.sql:11` CHECK、`:8` 与 `repository.js:231` 注释）无写者 ✓；`011 category` 生产写者仅 `ui`（`diagnostics.js:12`、`routes.js:39`）✓；`src/web/dashboard/` 仅 `LogsModal.vue` ✓；`dist/web` 已重建（assets/、index.html）✓；`measured` 0 命中 ✓；4 件 tracked 改动归属 ✓。§5-2/3/4 均写「**已在本轮整改**」并给 `main.js:210-211`／`012`／两条实跑证据，未见以「不需要」替代「已修」的规避。`m2-report.md:125` 的 `measured:false` 出现在「E3 删除 `typeof…:null` 回退分支与 `measured:false` 未接线语义」叙述中，是描述已删对象、不是 `ev` 引用，不判违规（O8）。

**P4「`012_ui_pref`→013 是登记还是隐患；M4 仍按原 plan 写 `012_ui_pref.sql` 会否冲突；报告是否把约束写清」— 隐患成立，登记不充分，判 FAIL（阻断 3）**。`db.js:44` `current = getUserVersion(db)` 一次性取值、`:47—49` 按文件名 3 位前缀发现迁移并以末位文件定 `maxVersion`、`:55—56` `version = Number(file.slice(0,3)); if (version <= current) continue`、`:60` `PRAGMA user_version = version`。两审 PASS 的 `construction-plan.md:69`（「增 010/011/012 三份迁移」）、`:117`、`:138`、`:151`（`| 012_ui_pref.sql | ui_pref | key PK |`）、`:226`、`:237` 仍把 012 定为 `012_ui_pref.sql`；M2 新增 `012_crawl_settlement.sql` 与之共用版本 12。现网 `.data/r275.db` 已 v12（Track C 实测），任何已到 v12 的库上，M4 若按 plan 建 `012_ui_pref.sql`，`12 <= 12` 将使其被 `:56` 静默跳过、永不生效（`maxVersion` 仍为 12，`:51` fail-fast 不触发），故障静默。报告 `:127`（§4⑤）与 `:139`（§5-3）仅散文「原计划 `012_ui_pref.sql` 编号顺延为 013（登记为已知编号变动；ui_pref 非本 M 范围，不自行实现）」，**未声明「同一 `user_version` 只允许一个迁移文件／`db.js:56` 会跳过同版本后续文件」这一约束，亦未回改两审 PASS 的 plan**；编号事实在 plan 与 report 两处冲突，违反第 5 项「同一事实不得在多处重复表示」，且把断裂风险带到 M4。顺延 013 方向本身正确，但须由主控裁定并回写 plan（plan 属内容层，改动须回一审），本轮不要求 M2 自行改 plan。

## 阻断明细

**阻断 1 · 报告残留不存在的 `ev` 用例名（含已删字段 `measured`）——E2 未改净／功能完整／第 5 项**
- **位置**：`artifacts/B04/m2-report.md:63`（§2 行 207「本 M 验证用例名」列）、`artifacts/B04/m2-report.md:138`（§5-2 自述），两处均写「E3 组合根装配路径下 P 来源页事实 measured=true」。
- **实质**：该用例名**不存在**。实测 `tests/integration/crawl/counters-settlement.test.js:69` 为 `E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true`；`artifacts/B04/evidence/m2-node.txt:181` 同此名；`grep -rn measured src tests` 0 命中。`measured` 字段已在 r1b 删除，报告仍以旧名（含已删字段）作 `ev`，违反 `:249`（证据须可读且与施工声明一致）、派单 §1-5（`ev` 用例名真实存在）、第 5 项（同一事实单一表示）。按报告给出的指针，207 行的证据不可逐行复现。
- **改法方向**：把 `:63`、`:138` 的用例名改为 `counters-settlement.test.js:69` 的真实全名（去 `measured=true`、改 `totalKnown=true`）；顺带核 §2 其余 16 行 `ev` 是否还有同类旧名。属记录层修订，不动产品代码。

**阻断 2 · 6 条「已实现」日志行的生产装配链 `loc` 指向空处——E2 未改净／功能完整／`loc` 唯一可 grep**
- **位置**：`artifacts/B04/m2-report.md:54`（§2 首行「生产链：`main.js:216-219` 装配 → `logs/routes.js` → `journal/query/diagnostics`」）、`artifacts/B04/m2-report.md:119`（§4①「生产链 `main.js:216-219`→`logs/*`→真库」）。
- **实质**：实读 `main.js:216`＝`});`、`:217`＝`const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });`、`:218`＝空行、`:219`＝注释，四处均非日志域装配；真实生产链为 `main.js:41—44`（4 个 logs import）→ `:221—224`（`logJournal`／启动 purge／`logQuery`／`logDiagnostics` 装配）→ `:256` `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })`。`loc` 不指向所引事实，派单 §1-1「6 日志行生产链逐行可读」与 `:223—225`（跨批文件须唯一可 grep 字面）不成立；825/826/827/828/1078/1104 六行的「已实现」证据在报告层不可复现。
- **改法方向**：把 `:54`/`:119` 的链改为 `main.js:41—44 → :221—224 → :256`（或等价唯一字面 `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })`），并核 §2 六行「实现位置」列是否各自给到 `logs/*.js` 的真实 `文件:行`。记录层修订。

**阻断 3 · `012` 版本冲突隐患未收敛（plan 仍写 `012_ui_pref.sql`、约束未声明）——第 5 项／功能完整（后续批次断裂）**
- **位置**：`src/server/db.js:44/:47—49/:55—56/:60`；`src/server/db/migrations/012_crawl_settlement.sql`；`artifacts/B04/construction-plan.md:69/:117/:138/:151/:226/:237`（两审 PASS）；`artifacts/B04/m2-report.md:127/:139`。
- **实质**：见 P4 裁决。M2 的 `012_crawl_settlement.sql` 与 plan 计划的 `012_ui_pref.sql` 共用版本 12；在所有已到 v12 的库上，后加的同版本迁移被 `if (version <= current) continue` 静默跳过，M4 的 ui_pref 表永不建立，且 `:51` fail-fast 不触发（maxVersion 仍 12），故障静默。报告仅散文登记「顺延为 013」，既未写出「同一 `user_version` 只允许一份迁移」约束，也未把该约定回写为 plan 中的单一权威表示；两处事实冲突违反第 5 项，且把断裂风险带到 M4。
- **改法方向**：由主控裁定编号口径，把 `construction-plan.md` 中 `012_ui_pref.sql`（及 `:69`「010/011/012 三份迁移」、`:117`、`:138`、`:226`）统一改为 `013_ui_pref.sql`，并写明「同一 `user_version` 只允许一个迁移文件；`db.js:56` 会跳过同版本后续文件」；或在报告中把该约束作为唯一事实来源明确固定并标注 plan 待改。plan 属内容层，改动须回一审；本轮不要求 M2 自行改 plan。

## 观察项（非阻断，登记）

- **O1（§1 字节数 4 件 stale、「最大 18582」失实）**：实测 `wc -c`：`counters.js` 9103（报 9122）、`settlement.js` 5841（报 5710）、`counters.test.js` 8422（报 8502）、`counters-settlement.test.js` 18518（报 18582）——4 件均为 r1b 前旧值；`m2-remediation-r1.md:148` 已写「最大 18518 B」，与报告 `:31`/`:50`/`:121` 的「最大 18582」自相矛盾。本 27 件实 max＝18518、全树 max＝19133（`src/server/library/renamer.js`），均 ≤20000，size gate `count=0` 成立。属记录层精度，不影响 ②模块化判定，随阻断 1/2 一并订正。
- **O2（P2 潜在挂起）**：全文见 P2 裁决。历史 `pending_settle` 行的翻转依赖 unwired `engine.js:114 → rounds.closeIfIdle → repository.settleRoundWorks`；随 B05/B06 接线落地，届时按 `:248` 补两次扫描。非本 M 阻断。
- **O3（`settlement.js` 行号微偏）**：报告 §5-2 `:138` 引 `settlement.js:63`（实为 `:65` 的 `listVersions(workId)`）、§2 行 259 `:66` 引 `settlement.js:84`（实为 `:85—87` 的 `settleRound`）。事实仍可经符号名 grep 到，属 `loc` 精度，不单独阻断；订正时一并对齐。
- **O4（4 件 tracked 非 src/tests 改动）**：`HANDOFF.md`、`artifacts/B04/fill.json`、`artifacts/B04/m1-report.md`、`artifacts/B04/rule-table.md` 的 diff 中，M2 17 seq 状态翻转＝0、`m2-*` 证据注入＝0（唯一 `m2` 命中为 `HANDOFF.md`「B04 M2 施工完成，一审 r1 在跑」主控交接状态行，且其字节数仍为 r1 期旧值），同 r1 O6/O7 定性，非 M2 越界。主控在 PASS 后回填前须确认这 4 件归属。
- **O5（`verify-readers` 工具局限）**：`PASS ZERO-READER keys=674` 只扫模块级导出，不覆盖工厂返回对象方法与同文件调用（同 r1 O3），既不构成「有读者」证据，也不构成第 4 项违规。
- **O6（无写者枚举/类目）**：`reopen`（`012_crawl_settlement.sql:11` CHECK＋2 注释）与 `011 category` 的 `crawl/task/port/platform`（生产写者仅 `ui`）已在 §5-5 登记为待依赖，合 r1 Q1／O4，非阻断。
- **O7（`.data/r275.db` 原库未改）**：Track C 用 `fs.copyFileSync` 副本只读探测，`user_version=12`、列含 `settlement`、表含 `crawl_round_stat`、`settlement_groups=[]`（`crawl_work` 空）；派单「不得再改它」满足。
- **O8（`:125` 的 `measured` 非残留证据）**：该处为「E3 删除 `typeof…:null` 回退分支与 `measured:false` 未接线语义」的叙述，描述已删对象，不是 `ev` 引用，不判违规；`grep -rn measured src tests` 0 命中已复证。
- **O9（派单 §0 与实测的整改报告字节差）**：派单 §0 记 `m2-remediation-r1.md` 14543 B，本轮实测 17846 B，差 3303 B ≈ `## r1b 追加`（`:122—152`）体量，判为派单数取于 r1b 追加前快照，非报告被事后改写；记录层，不阻断。

## 复跑输出（命令 + 实际输出原文，本轮实跑）

```
$ git status --porcelain -uall -- src/ tests/ | wc -l
27
（12 ` M` ＋ 15 `??`；`010_crawl.sql` 不在列）

$ git status --porcelain -uall -- src/ tests/
 M src/server/crawl/repository.js
 M src/server/crawl/rounds.js
 M src/server/main.js
 M src/web/App.vue
 M src/web/main.js
 M src/web/shell/AppBar.vue
 M src/web/shell/store.js
 M tests/integration/crawl/rounds.test.js
 M tests/integration/identity/schema-negative.test.js
 M tests/integration/server/db.test.js
 M tests/unit/crawl/_crawl-fixture.js
 M tests/unit/platform/m7-negatives.test.js
?? src/server/crawl/counters.js
?? src/server/crawl/settlement.js
?? src/server/db/migrations/011_logs.sql
?? src/server/db/migrations/012_crawl_settlement.sql
?? src/server/logs/diagnostics.js
?? src/server/logs/journal.js
?? src/server/logs/query.js
?? src/server/logs/routes.js
?? src/web/dashboard/LogsModal.vue
?? src/web/shell/error-report.js
?? tests/e2e/dashboard/logs-modal.spec.js
?? tests/integration/crawl/counters-settlement.test.js
?? tests/integration/logs/logs-domain.test.js
?? tests/unit/crawl/counters.test.js
?? tests/unit/logs/journal.test.js

$ sha256sum src/server/db/migrations/010_crawl.sql ; git show HEAD:src/server/db/migrations/010_crawl.sql | sha256sum ; git diff -- src/server/db/migrations/010_crawl.sql
b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c *src/server/db/migrations/010_crawl.sql
b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c *-
（git diff 输出为空）

$ wc -c src/server/crawl/counters.js src/server/crawl/settlement.js tests/unit/crawl/counters.test.js tests/integration/crawl/counters-settlement.test.js src/server/library/renamer.js src/server/db/migrations/010_crawl.sql src/server/db/migrations/012_crawl_settlement.sql
 9103 src/server/crawl/counters.js
 5841 src/server/crawl/settlement.js
 8422 tests/unit/crawl/counters.test.js
18518 tests/integration/crawl/counters-settlement.test.js
19133 src/server/library/renamer.js
 3742 src/server/db/migrations/010_crawl.sql
 1550 src/server/db/migrations/012_crawl_settlement.sql
97381 total

$ grep -rn "measured" src     → No matches found
$ grep -rn "measured" tests   → No matches found
$ grep -n "measured" artifacts/B04/m2-report.md
63:| 207 | … E3 组合根装配路径下 P 来源页事实 measured=true | …
125:[… E3 删除 typeof…:null 回退分支与 measured:false「未接线」语义 …]
138:[… 「E3 组合根装配路径下 P 来源页事实 measured=true」（counters-settlement.test.js:69-81）…]

$ grep -n "E3 组合根装配路径" tests/integration/crawl/counters-settlement.test.js artifacts/B04/evidence/m2-node.txt
tests/integration/crawl/counters-settlement.test.js:69:test('E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true', (t) => {
artifacts/B04/evidence/m2-node.txt:181:✔ E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true (46.2193ms)

$ grep -nE '^' src/server/main.js | grep -E '^(41|42|43|44|210|211|216|217|218|219|221|222|223|224|256):'
41:import { createJournal } from './logs/journal.js';
42:import { createLogQuery } from './logs/query.js';
43:import { createDiagnostics } from './logs/diagnostics.js';
44:import { createLogRoutes } from './logs/routes.js';
210:const crawlVersions = createVersions(db);
211:const crawlRounds = createRounds({ repository: crawlRepo, clock, listVersions: crawlVersions.listByWork });
216:});
217:const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });
218:
219:// B04 M2 日志域装配（方案 §2.4/§8.7）：011 唯一写者＝logs/journal.js；825 保留 30 天——
221:const logJournal = createJournal({ db, clock });
222:logJournal.purge({ now: clock() });
223:const logQuery = createLogQuery({ db });
224:const logDiagnostics = createDiagnostics({ journal: logJournal, query: logQuery, clock });
256:  ...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics }),

$ grep -n "012_ui_pref" artifacts/B04/construction-plan.md
151:| 012_ui_pref.sql | `ui_pref` | key PK | crawl（组合根注入读写器） | 282 分栏比例跨重启；SUP-11/13 五类之「UI 偏好」承载；B05 明暗主题（seq 128）届时加自身 key 行 |
237:[… 012_ui_pref.sql …]
（另 :69「增 010/011/012 三份迁移」、:117、:138、:226 均以 012 指 ui_pref）

$ node --input-type=module -e '… workFacts 三分支 stub（repository.listPriorRecordedKeys→[]）…'
R1_P_no_rows  {"pages":[],"totalKnown":false}
R2_Y_no_rows  {"pages":[{"page":"single","source":"Y","state":"new"}],"totalKnown":true}
R3_P_with_rows {"pages":[{"page":"p0","source":"P","state":"new"},{"page":"p1","source":"P","state":"new"}],"totalKnown":true}

$ node --input-type=module -e '… migrate() 三轨道自跑（临时目录；.data/r275.db 仅副本只读）…'
TRACK_A v0=0 vAfter=12
TRACK_A crawl_work_cols=id,round_id,source,work_id,artist_id,release_state,created_at,settlement
TRACK_A has_crawl_round_stat=true
TRACK_A idx=idx_crawl_round_stat_round_taken
TRACK_A has_log_entry=true
TRACK_B replay_files=11 vBefore=11 vAfter=12
TRACK_B cols_before=id,round_id,source,work_id,artist_id,release_state,created_at
TRACK_B cols_after=id,round_id,source,work_id,artist_id,release_state,created_at,settlement
TRACK_B existing_rows=1:pending_settle,2:pending_settle
TRACK_B check_rejects_bogus=true
TRACK_B has_crawl_round_stat=true
TRACK_C user_version=12
TRACK_C crawl_work_cols=id,round_id,source,work_id,artist_id,release_state,created_at,settlement
TRACK_C has_crawl_round_stat=true
TRACK_C settlement_groups=[]
TRACK_C original_untouched=true (probe ran on copy)

$ node --test
EXIT_node=0
ℹ tests 735
ℹ suites 0
ℹ pass 734
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10913.746

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } | Measure-Object
size_gt_20000_count=0
max_bytes=19133
19133 …\src\server\library\renamer.js
18700 …\src\web\artist-panel\ArtistPanel.vue
18545 …\src\web\review\ReviewItem.vue

$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT_vbp=0

$ node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT_vs=0

$ node tools/verify-batch-table.mjs B04
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04
EXIT_vbt=0

$ node tools/verify-readers.mjs
扫描 src .js 89 文件 / tests .js 132 文件
产出键路径 674 条 / 唯一属性名 405 个
消费读点 src 3914 / tests 16586（按属性名全局计数，不归因对象）
判定：ZERO_READER 0 / TEST_ONLY 100 / 通过 574
PASS ZERO-READER keys=674
EXIT_vr=0

$ npx playwright test tests/e2e/dashboard/logs-modal.spec.js
EXIT_pw=0
Running 3 tests using 1 worker
  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (564ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (388ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (478ms)
  3 passed (3.7s)

$ python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
EXIT_zip=0
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}

$ git status --porcelain -uall | grep -E '00[1-9]_|engine\.js|gates\.js|scheduler\.js|rescan-queue\.js|queue\.js|crawl-routes|scope|port-pool\.js|ledger/|artifacts/acceptance/'
（越界探测全空）

$ git diff -- HANDOFF.md artifacts/B04/fill.json artifacts/B04/m1-report.md artifacts/B04/rule-table.md | grep -E '^\+' | grep -oE '"(197|198|199|200|205|207|210|248|259|320|435|825|826|827|828|1078|1104)"' | sort -u
（空：4 件 diff 中无 M2 17 seq 状态翻转）
```

FINAL: FAIL/3
