# B04 · M2 一审 r1（统计口径与日志，17 条 seq）

- **审核对象**：`artifacts/B04/m2-report.md`（实测 14316 B）；代码改动面 `git status --porcelain -uall -- src/ tests/`（25 件）；证据 `artifacts/B04/evidence/m2-node.txt`（72482 B）、`m2-e2e.txt`（532 B）。
- **依据**：`artifacts/B04/construction-plan.md` §3.1/§3.2/§4/§5.1/§5.4/§6.1/§7/§8.5/§8.7/§9 M2/§10/§11/§14.2；`artifacts/B04/rule-table.md` 17 行（seq 197、198、199、200、205、207、210、248、259、320、435、825、826、827、828、1078、1104）逐字回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`；`ledger/BATCH_PLAN.md` §6.1（`:216` 判定分支 D、`:217` 甲、`:218` 乙、`:219` 待依赖(b)、`:223—225` 跨批锚定、`:247` 段级最严、`:248` 回填扫描）；`artifacts/B04/m1-report.md` §5-1（engine/gates 欠账先例，617 改判）。
- **范围**：本轮只审「M2 交付与报告是否成立」。记账回填（`fill.json`/`rule-table.md`）由主控在本轮 PASS 后单独做，不在本轮范围。
- **方式**：只读审核，除本报告外未改动工作区任何文件；未进入 plan mode；判据是原件与实跑，不是报告自洽。

## 判据（项目最高要求五项原文照抄，AGENTS.md 顶部 2026-11-04 定；PASS 须五项同时成立）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 结论

**FAIL**，阻断 **4** 项（E1—E4）。gate 全绿（复跑见 §复跑输出），但「功能完整」与「禁止补丁套补丁」两项不成立；报告 §2/§4① 的「13 条主落点全部交付」为过度声明，§5 未登记主导缺口。PASS 须五项同时成立，故不予 PASS。

## 逐项判定

| # | 必判项 | 判定 | 依据（一行） |
|---|---|---|---|
| 1 | 17 行落点成立性（§6.1 甲/乙） | **FAIL** | 11 条统计/结算 seq（197/198/199/200/205/207/210/248/259/320/435）的乙段无生产调用链（`createEngine` 在 `src/` 仅 `engine.js:8` 定义、无调用方；`rounds.closeIfIdle` 仅 `engine.js:114` 调用；`roundMetrics`/`batchMetrics` 全 `src/` 零读者），按 `:218`/`:219`/`:247` 整行不得判已实现；仅 6 条日志 seq 有真生产链。§5 自述缺口不完整、漏登主导缺口（详见 E1/E2）。 |
| 2 | `loc` 可复现（≥8 `文件:行` 逐字命中；跨批文件用唯一 grep 字面） | **PASS** | 抽查 `counters.js:10/14/22/31/55/91-94/107/132/154`、`settlement.js:24/49/58/86`、`rounds.js:12/15/16/40/47`、`repository.js:197/232/237`、`main.js:206/217/251`、`journal.js:31/50/65` 全部逐字命中；§1 对跨批文件用唯一字面锚定（`createPanelRoutes` 行、`<LogsModal v-if="logsOpen">`、`new Vue({`），合 `:223—225`。 |
| 3 | `ev` 可运行（用例名真实存在且断言覆盖该 seq 义务） | **PASS** | §2 引用 14 条用例名在 `m2-node.txt` 各命中 1 次（确已跑）；实读 `logs-domain.test.js`（1104 逐类/链、828 导出+审计、827 q/category、825-2）、`counters-settlement.test.js`（210/259/207/248/320/435）、`counters.test.js`、`journal.test.js` 断言与义务段对应；e2e 3 例实跑通过。 |
| 4 | 报告/实体一致性（§1 字节、§2 表、§3 统计、五道 gate） | **PASS**（带观察） | `wc -c` 25 件逐件与 §1 吻合，`m2-report.md` 14316、`m2-node.txt` 72482、`m2-e2e.txt` 532 全对；§3 `643/642/0/1` 由报告所列命令复跑复现、e2e `3 passed` 复现；五道 gate 真 PASS。观察：§1 漏列 1 件新测试、§3 命令口径窄于全量 `node --test`（见 O1/O2）。 |
| 5 | 改动面（`git diff` 只 25 件、不越界、无无关重构） | **PASS**（带观察） | M2 自身 `src/tests` 恰 25 件（14 新增 + 11 改动），`git diff --name-only` 中 `src/tests` 无第 26 件；另 4 件 tracked 改动（HANDOFF.md、fill.json、m1-report.md、rule-table.md）经 diff 内容核为 M1 记账回填/主控交接状态（`m1-node.txt`、617 改判、`去向 @M2` 指针；无 M2 seq 状态翻转、无 `m2-*` 证据），不计 M2 越界；未见无关重构。 |
| 6 | 五项逐条 PASS/FAIL 表 | **FAIL** | ①功能完整 FAIL、③禁止补丁套补丁 FAIL（E1/E4）；②模块化 PASS（size count=0、max 17513、`logs/*`→`crawl/*` 逆向 import 0、日志域 `{db}` 注入可脱离 UI 测）、④禁止给不存在的东西加判定 PASS（Q1 为合法状态机声明；`countPendingSettleWorks` 已删；ERP 载荷四字段）、⑤良好修改空间 PASS（模态宿主/会话态复用既有位、单行守卫登记）。 |
| 7 | 复跑 gate 并抄录原始输出 | **PASS** | 8 道命令全部实跑、原始输出见 §复跑输出；无「未执行」项。 |

## 主控必判点裁决

**Q1 `reopen` 枚举无生产者 → PASS（合法状态机声明，不构 成第 4 项违规）**。依据：`construction-plan.md:586` 明写 `settlement ∈ pending_settle → settled | reopen`（seq 259 状态机）；`rule-table.md:86`（seq 259 原文）「之后若按原有自动恢复或合法补抓取得剩余页……」要求存在第三态「后续补抓」，`reopen` 即其落地名。故 `010_crawl.sql:63` 的 CHECK 第三值不是「给不存在的东西加判定」，而是原件＋两审 PASS 方案要求的状态机声明；`src/` 仅 3 处出现（`010_crawl.sql:63` CHECK、`010_crawl.sql:52` 与 `repository.js:231` 注释），无写者/读者。但其无生产者状态未在 §5 登记为归属（观察 O5），且「后续补抓翻转」这一乙段本身无生产链，已并入 E1 欠账，不构成独立的第 4 项阻断。

**Q2 `listVersions` 未注入 → FAIL**。依据：`src/server/main.js:206` `createRounds({ repository: crawlRepo, clock })` 未传 `listVersions`；`settlement.js:61` 走 `typeof listVersions === 'function' ? … : null` 空分支，`workFacts` 对含 P 的行恒返回 `{ pages: [], totalKnown: false, measured: false }`（`settlement.js:62`）；`counters.js:73` 据 `!facts.measured` 直接进 `unknown`，故生产链中 205 完整/部分归类、199 P 有效详情、259 按已收录页结算永不可产。`counters-settlement.test.js` 之所以通过，是 `setup(t)` 自行注入了 `createVersions(db).listByWork`——测试注入不等于生产链。§5 六项缺口**未登记此缺口**（仅 §2 表与 `settlement.js:55` 注释提及），且 `typeof … : null` 属为未接线依赖写兼容回退（第 3/4 项）。详见 E3。

**Q3 迁移版本机制 → FAIL**。依据：`src/server/db.js:54—57` `if (version <= current) continue`；M2 把 `crawl_work.settlement` 列（`010_crawl.sql:62—63`）与 `crawl_round_stat` 表（`010_crawl.sql:82—88`）追加进**已应用**的 `010_crawl.sql`，未新增独立编号迁移。只读实测 `.data/r275.db`：`user_version = 11`（**主控派单写 v10，实为 v11**）、`crawl_work` 列 `id,round_id,source,work_id,artist_id,release_state,created_at`（**无 settlement**）、**无 `crawl_round_stat`**、**有 `log_entry`**（011 已把版本推到 11）。即 010 被永久跳过、M2 的 010 增量在该库上从未生效 → `repository.listSettledWorks`（`WHERE settlement = 'settled'`）与 `appendRoundStat` 在既有库上必报 no such column/table。此为第 3 项「不用后置迁移修缮基线」＋最高要求 1 的功能断裂（见 E4）。与「同或反」：与第 3 项**相同方向**（正是其禁止的后置修缮基线），不是相反。

**Q4 两处守卫测试登记 → PASS（合法逐 seq 登记，非放宽既有负向断言）**。依据：`m7-negatives.test.js` 新增 `'/api/logs'` 到 `allowed`（注释「均非加载期触发」），实读 `routes.js` 三端点为 GET 只读检索（模态打开）、POST 导出/上报（用户动作），不含 `refresh|crawl|scan|查新|start` 触发词，`triggers` 断言未被削弱；`schema-negative.test.js` 的 `LOG_CATEGORY_FILES` 仅豁免 `011_logs.sql`/`LogsModal.vue`，实读两文件词面命中**只有 `category`（日志分类）一个同形异义词**（`011_logs.sql:2,3,10`、`LogsModal.vue:26,67`），无 `featured|favorite|分类|重点标记|单图收藏`，故「不复用画师分类」的负向意图完整保留。观察 O：豁免按整文件而非按词/作用域，机制偏粗，若日后这两文件被写入其它禁词会被一并放过（当前无禁词，故非阻断）。

**Q5 §5 三条自述是否完整、不回避 → FAIL（不完整）**。依据：三条自述**各自准确**——① 205/207/320/435 的 UI 次落点归 M4/M5、且明写「不得记整行已实现」，合 `:247` 段级最严；② 1078 跟随 828 有 `rule-table.md:321` 原文支撑（1078＝允许手动导出脱敏诊断包＋S11-B 拒绝独立技术日志页，导出本体即 `diagnostics.exportPackage`、无独立页由 e2e 枚举 0 命中验），派单亦明确不单独实现；③ ERP 触发面只在 integration 验、无 e2e，按派单 e2e 范围（仅 827/828/1104 页面枚举）属如实登记，1104 生产链另有 `web/main.js:21` 的 `文件:行` 证据。**但 §5 作为「未完成/缺口清单」不完整**：未登记本报告最主要的功能缺口——11 条统计/结算 seq 的 engine/组合根生产接线缺位（M1 `m1-report.md` §5-1 对同类缺位明确登记为「本 M 功能欠账」并列出 27 行受影响 seq、去向 B05/B06；M2 复用同一条 unwired `engine.js:114 → closeIfIdle` 却未登记），也未登记 Q2、Q3、`reopen`/category 无写者。§5 第 6 项仅以「M3+ 将成为 src 读点」轻描 `roundMetrics.pendingCounts`，未改判「未实现（欠账）」。故 §2:50「主落点 13 条全在本 M 交付」、§4①:109「13 条主落点全部有可运行证据／无一缺席」构成过度声明，Q5 判 FAIL（见 E2）。

## 阻断明细

**E1 · 11 条统计/结算 seq 的乙段无生产调用链，不得判已实现（功能完整）**
- **位置**：`src/server/crawl/engine.js:8`（`createEngine` 定义，全 `src/` 无第二处命中）；`src/server/crawl/engine.js:114`（`rounds.closeIfIdle(round.id)` 唯一调用点，在 `createEngine.afterTask` 内）；`src/server/crawl/rounds.js:40/47`（`closeIfIdle` → `counters.roundSnapshot` → `repository.appendRoundStat`）；`src/server/crawl/counters.js:107/132/154`（`roundMetrics`/`roundSnapshot`/`batchMetrics`，`roundMetrics`、`batchMetrics` 全 `src/` 零读者，仅 `counters-settlement.test.js` 消费）；`src/server/main.js:206`（组合根只装配 `createRounds`，未构造 engine）；`tests/integration/crawl/counters-settlement.test.js`（10 例均直接调 `c.rounds.closeIfIdle(...)`/`c.counters.*`，测试驱动而非生产入口）。
- **实质**：违反最高要求 1（乙段要「发生的动作」须有 `入口 → … → 承载符号` 生产链）＋ `BATCH_PLAN.md:218`（「只有规格函数 + 单测而无生产调用方，不算 (乙) 成立」）＋ `:219`（待依赖(b)「本批已有可运行交付（有生产调用链）」不成立时不得写待依赖，只能未实现并跨批登记）＋ `:247`（段级最严，部分段交付整行未实现）＋ `:248`（扫描 0 非定义命中且属乙类不得判已实现）。与 M1 `m1-report.md` 617 改判（「按 scope 的实际取数执行段在 engine、engine 无生产装配，按 L218/L247 整行未实现」）同一先例。`verify-readers.mjs` `PASS ZERO-READER keys=674` 不覆盖 `createCounters` 返回对象的方法（工具只扫模块级导出），不能反证有读者；且 `roundMetrics`/`batchMetrics` 为无生产调用方的公开面（第 4 项）。受影响 seq：197/198/199/200/205/207/210/248/259/320/435（其中 205/207/320/435 的 UI 半区另欠 M4/M5，服务半区同样无生产链）。
- **改法**（仅方向）：按 M1 §5-1 同口径把这 11 行改判「未实现（欠账）」，逐行给出三列归属（去向 `@B05/B06` 组合根接线、`@M3` 统计出口、`@M4/M5` UI 次落点），不得记「已实现」；`fill.json` 判定字段属内容层，改动须回一审。服务半区接线落地后再按 `:248` 两次扫描补证。日志 6 行（825/826/827/828/1078/1104）生产链成立，不在此列。

**E2 · §5 缺口登记不完整、§2/§4① 过度声明（功能完整第一段③／记账归属）**
- **位置**：`artifacts/B04/m2-report.md:50`（§2「主落点 13 条全在本 M 交付」）、`:109`（§4①「17 条 seq 逐条落点…无一缺席；13 条主落点全部有 integration/unit/e2e 可运行证据」）、`:125—132`（§5 六项缺口，无 engine 接线缺位、无 Q2、无 Q3）。
- **实质**：违反最高要求 1 第一段③「本批未交付的 seq 逐条有归属」＋ `BATCH_PLAN.md:219`（欠款三列登记）＋ `:247`（不得因「有一段落了代码」判整条已实现）＋ `AGENTS.md` §4「证据只增不改」（报告自证不得充当证据、`:249`「报告不得引用施工报告的完成声明」）。E1 的 11 行是本批**未交付**（无生产链），其归属目前全表缺失；§5 只登记了 4 行 UI 次落点与 1078/ERP/db/dist/pendingCounts 六项。
- **改法**（仅方向）：§5 增列「engine/组合根生产接线缺位」主导欠账（受影响 11 行、去向与 M1 §5-1 对齐），并把 Q2（`listVersions` 未注入）、Q3（010 追加）、`reopen`/category 无写者逐项登记；§2 首行与 §4① 由「全部交付」改为按段级最严的三态表述（已实现 / 待依赖 / 未实现（欠账）），未交付项逐条带归属指针。报告为记录层修订，不改产品代码。

**E3 · `listVersions` 未注入致 P 来源恒 `measured=false`，且缺口未登记（功能完整／第 3、4 项）**
- **位置**：`src/server/main.js:206`（`createRounds({ repository: crawlRepo, clock })`）；`src/server/crawl/settlement.js:61—62`（`typeof listVersions === 'function' ? … : null`；`sources.has('P')` 时返回 `{ pages: [], totalKnown: false, measured: false }`）；`src/server/crawl/counters.js:72—76`（`!facts.measured` → `unknown`）；`src/server/crawl/counters.js:87—94`（P `validDetails` 依赖 `pFacts`）；`artifacts/B04/m2-report.md:125—132`（§5 未列此项）。
- **实质**：最高要求 1——205/259 的「按已收录页结算/完整判定」、199 的「P 有效详情」在生产链上永不产生；`counters-settlement.test.js` 的注入不等于生产链（同 E1）。`typeof … : null` 为尚未接线的依赖写了兼容回退（第 3 项「兼容层」、第 4 项「为『以后可能』写回退」）；§5 漏登该缺口（Q2）。
- **改法**（仅方向）：组合根注入 `platform/works/versions.js` 的 `listByWork`（或明确登记为待依赖/欠账并删除 null 回退分支，不得留推算/兼容分支）；§5 补登该缺口；integration 注入与生产链分账陈述。

**E4 · 把 M2 增量追加进已应用的 `010_crawl.sql`（第 3 项／功能完整）**
- **位置**：`src/server/db.js:54—57`（`if (version <= current) continue`）；`src/server/db/migrations/010_crawl.sql:62—63`（`crawl_work.settlement` 列 CHECK 三值）、`:82—88`（`crawl_round_stat` 表＋索引）；只读实测 `.data/r275.db`：`PRAGMA user_version = 11`、`crawl_work` 无 `settlement`、无 `crawl_round_stat`、有 `log_entry`；`src/server/crawl/repository.js:197`（`WHERE settlement = 'settled'`）、`:237`（`appendRoundStat`）。
- **实质**：第 3 项「不用后置迁移修缮基线」——在已应用的基线迁移里追加列/表，正是被禁止的后置修缮；且使功能在既有库上断裂（最高要求 1）：011 已把版本推到 11，010 永远跳过，`listSettledWorks`/`appendRoundStat` 在该库上必报 no such column/table。同一 schema 事实在「全新库（有列/表）」与「既有库（无列/表）」两种表示，亦违第 5 项「同一事实不得在多处重复表示」。
- **改法**（仅方向）：新增独立编号迁移（如 `012_*.sql`）以 `ALTER TABLE … ADD COLUMN` / `CREATE TABLE …` 承载 M2 增量，不回改 `010_crawl.sql`；给出「既有库（`user_version=11`）＋全新库」两条实跑证据（迁移后 `PRAGMA table_info` / 表清单 / 两条写路径可用），不得用删库或 `--no-verify` 绕过。

## 观察项（非阻断，登记）

- **O1**：§1「`tests/*` 新测试 4 件」（`m2-report.md:28`）只列 `counters.test.js 8502 / journal.test.js 4223 / logs-domain.test.js 8022 / logs-modal.spec.js 4599`，漏列第 5 件 `tests/integration/crawl/counters-settlement.test.js 17513`；而 §1:46「全部 ≤20000 B（最大 17513）／改动共 25 件」聚合数正确（实 `git status -- src/tests` = 25 件、`wc -c` 逐件吻合、max 17513）。建议 §1 补列该件或把「4 件」改「5 件」并逐一给字节。
- **O2**：§3 `tests 643 / pass 642 / fail 0 / skipped 1` 对应报告所列命令 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（本次复跑复现）；主控 `HANDOFF.md` 自核与本次 plain `node --test` 均为 `734 / 733 / 0 / 1`，差 91 系默认发现多出 `tests/` 其余 `*.test.js`（全仓 102 个 `*.test.js`）。两者皆 0 fail，非伪造；建议报告注明 gate 命令口径，避免「两个总数」被引作不一致证据。
- **O3**：`verify-readers.mjs` 把 `createErrorReport.capture`/`.flush` 标 `TEST_ONLY src=0`；实读 `error-report.js:30/34/38`（`install` 内 onerror/unhandledrejection/Vue 处理器调 `capture`）、`:14`（`capture` 调 `flush`）、`web/main.js:21`（生产调 `install`），二者有同文件真实消费，非死公开面；工具不统计同文件调用，`keys=674 PASS` 既不构成「有读者」证据、也不构成第 4 项违规。
- **O4**：`011_logs.sql:10` 的 `category` CHECK 五值中，仅 `ui` 有生产写者（`diagnostics.js:11`、`routes.js:38`）；`crawl/task/port/platform` 无生产写者，`1104 逐类持久化`、`826 具体任务信息`目前仅由 integration 注入类目证明（`logs-domain.test.js:44`），`routes.js:36` 注释称「其他类目由域内经 journal.append 落账」但域内 writer 未落地。plan §8.7 把 1104 逐类定为 integration 层，故非本 M 施工缺陷；建议 §5 登记为待依赖（去向域内 writers），与 O5 一并随 E2 记账。
- **O5**：`reopen` 无写者/读者（Q1 已裁为合法状态机声明），但「后续补抓翻转」乙段未落地、未在 §5 登记归属；建议随 E1 欠账一并登记，避免把「声明了状态」误作「状态机已运行」。
- **O6**：全树另有 4 件 tracked 改动（`HANDOFF.md`、`artifacts/B04/fill.json`、`m1-report.md`、`rule-table.md`）经 diff 核为 M1 记账回填/主控交接状态（`m1-node.txt`、`617 改判`、`去向 @M2` 指针；无 M2 seq 状态翻转、无 `m2-*` 证据），非 M2 越界；但工作树非干净，主控在本轮 PASS 后做 M2 回填前须确认这 4 件归属，避免与 M2 回填叠加。
- **O7**：`rule-table.md` 17 行实现位置仍写「将来落 B04/M05 抓取轮次域」且状态全 `未实现`（M05 为模块 ID `B04-01`，`construction-plan.md:27`，非里程碑；§9 M2 行 `:650` 明确 17 行属 M2）。符合「记账回填由主控在 PASS 后做」的范围外状态，回填时须更新实现位置/状态，勿据本行旧文判 M2 越权。
- **O8**：§2 部分行（205/207/259/825/826/827/828/1078/1104）「实现位置」只给文件名未给 `文件:行`；按 `:225` 本批自有文件宜补行号或唯一可 grep 字面，便于逐行复现。
- **O9**：§3 `skipped 1` 已核 `m2-node.txt:614`「r5 B1 监听不过…# SKIP」、`:615` 环境诊断，非本 M 引入；`m2-report.md:86` 引用 L614 属实。

## 复跑输出（命令 + 实际原始输出）

```
$ node --version
v24.21.0

$ wc -c artifacts/B04/m2-report.md artifacts/B04/evidence/m2-node.txt artifacts/B04/evidence/m2-e2e.txt
14316 artifacts/B04/m2-report.md
72482 artifacts/B04/evidence/m2-node.txt
  532 artifacts/B04/evidence/m2-e2e.txt
87330 total

$ grep -nE '^ℹ (tests|pass|fail|skipped)' artifacts/B04/evidence/m2-node.txt
661:ℹ tests 643
663:ℹ pass 642
664:ℹ fail 0
666:ℹ skipped 1

$ git status --porcelain -uall -- src/ tests/ | wc -l
25
（14 新增 ?? ＋ 11 改动 M，与 §1 清单逐件对应；第 5 件新测试 counters-settlement.test.js 见 O1）

$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
EXIT=0
ℹ tests 643
ℹ suites 0
ℹ pass 642
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9540.3775
（'not ok' 计数 = 0）

$ node --test
EXIT=0
ℹ tests 734
ℹ suites 0
ℹ pass 733
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10529.6025
（'not ok' 计数 = 0）

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } | Measure-Object
=== size check: files >20000 B (count) ===
0

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:43)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush    (src/web/shell/error-report.js:43)  src=0 tests=5
PASS ZERO-READER keys=674

$ npx playwright test tests/e2e/dashboard/logs-modal.spec.js
EXIT=0
Running 3 tests using 1 worker
  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (582ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (382ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (429ms)
  3 passed (3.8s)

$ node -e '… readOnly PRAGMA probe on .data/r275.db …'
user_version= {"user_version":11}
crawl_work cols= id,round_id,source,work_id,artist_id,release_state,created_at
has settlement= false
has crawl_round_stat= false
has log_entry= true
log_entry cols= id,ts,category,level,message,detail_json

$ grep -rn "createEngine" src/
src/server/crawl/engine.js:8:export function createEngine({
$ grep -rn "closeIfIdle" src/   （生产调用点仅 1 处）
src/server/crawl/engine.js:114:      rounds.closeIfIdle(round.id);
$ grep -rn "roundMetrics\|roundSnapshot\|batchMetrics" src/   （生产读者仅 rounds.js:47 一处，且在 unwired closeIfIdle 内）
src/server/crawl/rounds.js:47:      repository.appendRoundStat({ roundId, snapshot: counters.roundSnapshot(roundId, { now }), now });
$ grep -n "createRounds" src/server/main.js
206:const crawlRounds = createRounds({ repository: crawlRepo, clock });
```

FINAL: FAIL/4
