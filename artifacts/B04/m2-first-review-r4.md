# B04 · M2 一审 r4（复核 B1 关闭，最终全文判定）

## 首部

- **对象**：B04 · M2「统计口径与日志」17 条 seq 的施工交付（报告 `artifacts/B04/m2-report.md`、整改 `artifacts/B04/m2-remediation-r1.md` 末尾 `## r3 追加`、方案 `artifacts/B04/construction-plan.md` 本轮修订、`src/`、`tests/`）。
- **本轮变化（派单 §0）**：上一轮 r3 判 FAIL/1（`artifacts/B04/m2-first-review-r3.md`），唯一阻断 B1＝「方案编号修订未全量传播，5 处旧编号语义／自相矛盾」。本轮两方整改：
  - **主控改方案**（内容层）：`:138` 封闭集改「本批已落 `010/011/012`，`013`（ui_pref）属 M4；此后新增迁移一律取当前最大号 + 1」；`:344` `M12/CR`→`M13/CR`；`:655` M3 行「M10 观测表接线」→「端口观测表（M3 建，取届时最大号 +1 的独立迁移，不追加进 010）接线」；`:657` M5 行 `FMT、M12`→`FMT、M13`；§4 新增「**取代效力**」段。
  - **施工方改报告**：`m2-report.md:127` 旧编号残句改净（`:139` 同步改顿号写法避开禁串字面），登记于 `m2-remediation-r1.md:206—241`。
- **输入**：`AGENTS.md`（最高要求五项、收口判据、权威顺序）、`ledger/BATCH_PLAN.md` §6.1/§8、`ledger/SCHEDULE.md`、冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`、`02_现行规则原件_已修正/`、本批方案与规则账、`artifacts/B04/m2-first-review-r3.md`（上轮判定）、`artifacts/B04/m2-remediation-r1.md`、实跑输出。
- **身份与边界**：独立一审，**只读审核**；除本报告外未改动工作区任何文件。未进入 plan mode、未 ExitPlanMode。判据是原件与实跑，不是报告自洽；复跑不了的写「未执行」，不以报告数字冒充。
- **判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；PASS 须五项同时成立）**：

> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 结论

**PASS ／ 阻断数 0。**

B1 五处旧编号语义已全量改为新语义并经 `git show HEAD:` 反证旧值真实存在；`012_ui_pref` 仅存一处刻意括注（判为必要且不致混淆），其余五禁串在 `m2-report.md` 全 0、在 `construction-plan.md` 除两处派单指定／合法枚举外全 0。「取代效力」段充分化解 `010_crawl.sql:2` 头注冲突且 010 与 HEAD 逐字节一致（实跑 `git diff` 空 ＋ sha256 相等）。未发现 `maxVersion`／fail-fast 残留冲突路径；前两轮已关闭项（阻断 1 `measured=true`、阻断 2 六行日志生产链 `main.js:216`、E3 注入、E4 010 回改／012 迁移）均未回退；17 行判定仍 6 已实现／11 未实现（欠账）／0 待依赖／0 不涉及；`src`/`tests` 改动面仍 27、单文件 `>20000 B` count=0；全量 gate 复跑全绿。五项逐条 PASS。

---

## B1 关闭情况

### 1. 六禁串全文扫描（实跑输出见「复跑输出」①）

| 禁串 | `m2-report.md` | `construction-plan.md` | 判定 |
|---|---:|---:|---|
| `012_ui_pref` | 0 | **1** | 仅 `:140` 刻意括注，派单明确允许 |
| `M12` | 0 | 0 | 0 ✅ |
| `（012）` | 0 | 0 | 0 ✅ |
| `三份迁移` | 0 | 0 | 0 ✅ |
| `010/011/012` | 0 | **2** | 见下「字面口径」 |
| `M10 观测表` | 0 | 0 | 0 ✅ |

**字面口径说明（必须明示，不隐瞒）**：派单 §1 要求 `010/011/012`「必须 0 命中」，但派单 §0 同时指定 `:138` 的新文本为「本批已落 `010/011/012`，`013`（ui_pref）属 M4」——该串本身即含 `010/011/012`。故「0 命中」不能按字面机械执行，须按 B1 立义（**旧编号语义残留**）判。两处命中逐条核对，均非残留：

- `construction-plan.md:138`：本轮新写的封闭集句，正是派单 §0 指定的修法；相对 HEAD `:138`「迁移只追加 `010/011/012`」已改净（`git diff` 见「复跑输出」②）。
- `construction-plan.md:69`：`010/011/012/013 四份迁移（012＝M2 结算增量，013＝ui_pref）`，是四份迁移的合法枚举，子串 `010/011/012` 为前缀，不表示旧三份集合。HEAD 该行为「增 `010/011/012` 三份迁移」，本轮已改为四份。

`m2-report.md` 施工方已用顿号写法「已落 010、011、012」（`:139`）避开该字面，实测 0 命中，与整改 doc `:215` 自纠一致。

### 2. 四处旧值逐处给 `文件:行`（工作区现行行号；HEAD 旧值见「复跑输出」②③）

| 派单点 | HEAD 旧值（`git show HEAD:`） | 工作区新值 | 新语义核验 | 结论 |
|---|---|---|---|---|
| `:342`→`M13/CR` | HEAD `:340` `\| 282 \| G-CAND-296 \| TP \| M12/CR \|` | `construction-plan.md:344` `\| 282 \| G-CAND-296 \| TP \| M13/CR \| UI/DB \|` | `M13` 由 `:241` 缩写表映射为 `013_ui_pref.sql`，与 `:155` ui_pref 行、`:230`「分栏比例 sqlite `ui_pref`（013）」一致 | 已关闭 |
| `:653`→独立迁移 | HEAD `:651` M3 产物「M10 观测表接线」 | `construction-plan.md:655` M3 产物「端口观测表（M3 建，取届时最大号 +1 的独立迁移，**不追加进 010**）接线」 | 与 `:152` `port_observation` 行「**M3 建表，取届时最大号 + 1，不追加进 010**」逐字对应；与 `:142` 取代效力「010 此后不再追加任何新表」一致 | 已关闭 |
| `:655`→`FMT、M13` | HEAD `:653` M5 产物「FMT、M12」 | `construction-plan.md:657` M5 产物「FMT、M13」 | `M13` 与 `:241` 缩写表一致；原 `M12` 在 HEAD 缩写表指 `012_ui_pref.sql`，改后不再指向已废弃文件名 | 已关闭 |
| `:138`→封闭集 | HEAD `:138`「迁移只追加 `010/011/012`，不改 001—009」 | `construction-plan.md:138`「本批已落 `010/011/012`，`013`（ui_pref）属 M4；此后新增迁移一律取当前最大号 + 1，不改 001—009（D2 沿用）」 | 由「追加进既有迁移」语义改为「已落集合＋M4 预留 013＋此后 max+1」，与 `:140` 编号硬约束同一事实单一表示 | 已关闭 |

### 3. 第五处：`m2-report.md:127` 旧编号残句

`m2-report.md:127`（§4⑤）现为「迁移编号归属按已修订方案 §4『编号硬约束』单一权威（引用不复述）：`012_crawl_settlement.sql`＝M2 结算增量（010 保持 M1 原状，schema 事实单一表示）；`013_ui_pref.sql`＝M4（本批未落）」；`:139`（§5-3）同步改为「ui_pref 顺延为 `013_ui_pref.sql`（M4，本批未落）…已落 010、011、012；013 属 M4；此后取最大号 +1」。六禁串扫描该文件全 0。**已关闭**。

### 4. `012_ui_pref` 唯一括注的必要性与致混淆判定

- 唯一命中：`construction-plan.md:140`「…→ `013_ui_pref.sql`（M4，原 `012_ui_pref.sql` 顺延）」。
- **必要**：该括注记录编号顺延的来历（为何 ui_pref 是 013 而非 012）。若无它，后续读者依据 `:140`「新增迁移取当前最大号 + 1」与 M2 已占 012 的事实，可能重新引入 `012_ui_pref.sql`，与 `012_crawl_settlement.sql` 同号——这正是 `:140` 自身禁止的「同一 `user_version` 两份文件、在已到 12 的库上被 `:56` 静默跳过」故障。括注是防复发锚点。
- **不致混淆**：它紧跟在新名 `013_ui_pref.sql` 之后，用「原…顺延」明确标注为被取代的旧名；全文仅此 1 处，`m2-report.md` 0 处；§4 表 `:154`/`:155`、缩写表 `:241`、§6.2 `:230`、§7 `:344` 一律用 `013_ui_pref.sql`／`M13`，不存在把旧名当现行文件名的读法。
- 结论：**必要且不致混淆**，符合派单允许条件。

### 5. 派单未列、但本轮实际一并传播的修订（更完整，非残留）

`git diff` 实显另 8 处同步改净，均朝向同一新编号体系，未发现漏改：`:16`「3 份迁移」→「4 份迁移」；`:69`「三份迁移」→「四份迁移」；`:114` §3.2「012 只由…prefs 读写器写」→「013 …」；`:150` `crawl_participation` 行加「M5 建表…不追加进 010」；`:152` `port_observation` 行加「M3 建表…不追加进 010」；`:154` 新增 `012_crawl_settlement.sql` 行（原 012 行被替换）；`:155` 新增 `013_ui_pref.sql` 行；`:230` §6.2「`ui_pref`（012）」→「（013）」；`:241` 缩写表 `M10/11/12`→`M10/11/12/13` 且映射改为 `012_crawl_settlement.sql/013_ui_pref.sql`。

**B1 判定：已关闭。**

---

## 方案自洽复核

### Q1 各处是否互相一致（工作区现行行号）

| 行 | 内容 | 一致性 |
|---|---|---|
| `:138` | 已落 010/011/012；013 属 M4；此后 max+1 | 与 `:140` 的落地顺序 010→011→012→013 互不矛盾：`:138` 的「已落」指 M2 施工完成时点，`:140` 的「013」是本批 B04 内 M4 的预分配 |
| `:140` | 编号硬约束：按落地顺序唯一分配 010→011→012→013；同一 `user_version` 只允许一份文件；新增取 max+1 | 与 `src/server/db.js:47`（`/^\d{3}_[a-z_]+\.sql$/`）、`:48`（`.sort()`）、`:49`（`maxVersion`＝最后文件名）、`:51`（`current > maxVersion` 抛错）、`:55—56`（`if (version <= current) continue`）逐条对齐，引用准确 |
| `:144—155` | §4 表：010 六行（其中 `crawl_participation`/`port_observation` 标「各自新迁移、不追加进 010」）、011 `log_entry`、012 `crawl_round_stat`＋`ALTER … settlement`、013 `ui_pref` | 与 `012_crawl_settlement.sql:10`（`ALTER TABLE crawl_work ADD COLUMN settlement`）、`:16`（`CREATE TABLE crawl_round_stat`）、`:22`（索引）逐字对应；与 `010_crawl.sql` 实读 5 表（无 settlement 列、无 crawl_round_stat）一致 |
| `:241` | 缩写表 `M10/11/12/13`＝010_crawl/011_logs/012_crawl_settlement/013_ui_pref | 与 `:344` `M13/CR`、`:657` `FMT、M13`、`:653` M1「M10 迁移」、`:654` M2「logs 域（M11）」一致 |
| `:344` | seq 282 → `M13/CR` | 与 `:230`「分栏比例 sqlite `ui_pref`（013）」、`:155` ui_pref 承载 282 一致 |
| `:655` | M3 端口观测表独立迁移、不追加进 010 | 与 `:152` 逐字对应 |
| `:657` | M5 `FMT、M13` | 与 `:241` 缩写表一致 |
| `:16`/`:69` | 4 份迁移 | B04 含 M1—M6，013 于 M4 落，全批 4 份计数成立 |

结论：**互相一致**，未发现自相矛盾。

### Q2 「取代效力」是否充分化解 `010_crawl.sql:2` 头注冲突

- `src/server/db/migrations/010_crawl.sql:2` 头注原文（实读，见「复跑输出」④）：`-- crawl_round_stat 属 M2、port_observation 属 M3、crawl_participation 属 M5，随其里程碑追加；`——字面可读为「追加进 010」，与 `:150`/`:152`「不追加进 010」表面冲突。
- `construction-plan.md:142` 明确：该头注是「M1 期的历史记录，已被本节取代——该迁移此后**不再追加任何新表**；原文保留不改，以保证已应用迁移的字节不变（改注释会让「010 与 HEAD 逐字节一致」的证据失效）」。
- 判定：**充分**。它给出三要素——(a) 定性（历史记录、被取代）、(b) 现行规则（010 不再追加任何表）、(c) 不改的理由（保护字节一致证据）。r3 观察项 O6（头注可读歧义）由此**关闭**。

### Q3 010 字节不变（头注不得改）

实跑：`git diff -- src/server/db/migrations/010_crawl.sql` → **空**；`git show HEAD:… | sha256sum` ＝ `b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c`，工作区同值。**逐字节一致，头注未改**，「010 与 HEAD 一致」证据未被本轮修订破坏。

### Q4 是否引入新矛盾（必判项 3）

- **maxVersion／fail-fast 路径**：`db.js:49` `maxVersion` 取**代码内**最高编号文件；`:51` 仅在 `current > maxVersion`（库比代码新）时抛错；`:56` 只应用 `version > current`。M3/M5 在 `013` 已为 M4 预留的前提下按「此后 max+1」落 014/015，`maxVersion` 单调上升到 15，任何 `current ≤ 15` 的库都有 `current ≤ maxVersion` → 不抛错，且 `:56` 只 skip 已应用版本，无静默漏列。
- **派单举例「老库已到 013 而代码只有 012」**：该状态要求「较新 checkout 已应用 013，随后代码回退到只含 012」。本批无任何步骤回退迁移文件；`:140` 明令「不得占已用号」且编号单调，`:138` 把 013 预留给 M4 固定下来，故不存在产生该状态的施工路径。即便人为制造，`:51` 也是 **fail-fast 抛错**（非静默跳过），符合「禁止静默故障」意图。
- **残留歧义（列观察项，不阻断）**：`:150`/`:152` 的「取届时最大号 + 1」若脱离 `:138`/`:140` 孤立地在 M3 落地时点字面计算，而当时 013 尚未建文件，可能误取 013 与 M4 预留撞号。但 `:140` 的「同一 `user_version` 只能有一份迁移文件」硬约束已明确禁止该结果，且 `:138` 已声明 013 属 M4；派单 §1 亦按 014/015 设问，口径一致。建议 M3/M5 施工时显式写定 014/015（见观察项 O9）。
- 结论：**无残留冲突路径，未引入新矛盾。**

---

## 逐项判定

| # | 必判项 | 判定 | 依据（实跑／`文件:行`） |
|---|---|---|---|
| 1 | B1 是否关闭 | **PASS** | 五处旧值全改净（HEAD 反证见「复跑输出」②）；六禁串扫描 `m2-report.md` 全 0；`construction-plan.md` 仅 `012_ui_pref` 1（`:140` 允许括注，判必要且不致混淆）＋ `010/011/012` 2（`:138` 派单指定封闭集、`:69` 四份枚举），按 B1 立义非残留；`:127`/`:139` 残句改净 |
| 2 | 方案自洽 | **PASS** | `:138`/`:140`/`:144—155`/`:241`/`:344`/`:655`/`:657`/`:16`/`:69` 一致（Q1 表）；取代效力 `:142` 充分化解 `010_crawl.sql:2` 冲突（Q2）；`git diff` 空＋sha256 相等证明 010 ≡ HEAD（Q3／「复跑输出」④） |
| 3 | 是否引入新矛盾 | **PASS** | `db.js:44/47/48/49/51/55/56/60` 实读；maxVersion 单调、`:51` 仅库新于代码时抛错；「老库 013／代码 012」无施工路径且抛错非静默（Q4） |
| 4 | 前两轮已关闭项是否回退 | **PASS** | `measured=true` 0、`main.js:216` 0、全仓 `measured` 字段 0；`createLogRoutes({ journal: logJournal` 唯一命中 `main.js:256`；`routes.js:11/21/51` 三条 `/api` 路径在册；`settlement.js` `typeof` 0；`main.js:210—211`＋`settlement.js:65`＋夹具 `:26/27/30`＋用例 `:69` 注入链完整；012 `:2/:10/:16` 增量在册（「复跑输出」⑤⑨） |
| 5 | 17 行判定重新核 | **PASS** | `m2-report.md:54` 仍 **6 已实现／11 未实现（欠账）／0 待依赖／0 不涉及**；抽样 ≥8 行 loc／ev 逐条复现（下表） |
| 6 | 改动面 | **PASS** | `git status --porcelain -uall -- src/ tests/ \| wc -l` ＝ **27**；`find src tests -type f -size +20000c \| wc -l` ＝ **0**；六件关键字节数 9103/5841/8422/18518/1550/850 与 `m2-report.md:21/22/31/24/23` 相符（「复跑输出」⑥⑦） |
| 7 | 五项逐项 PASS/FAIL ＋ 复跑 gate | **PASS** | 见下表「五项逐项判定」；全量 gate 复跑输出见「复跑输出」⑥⑦⑧ |

### 17 行判定抽样复核（`文件:行` 与证据可见性，≥8 行）

| seq | 判定 | 报告所标 `文件:行` | 实读／证据命中 |
|---|---|---|---|
| 825 | 已实现 | `journal.js:11/:50/:60/:65` | `src/server/logs/journal.js:11` `RETENTION_MS`、`:50` `append({…})`、`:60` `this.purge({now})`、`:65` `purge({now})` ✓；`m2-node.txt:617—619/:348` 三条 825 用例 + `:348`「825-2 日志清理不影响长期管理记录」 |
| 826 | 已实现 | `journal.js:31` `redact` | `:31` `export function redact(value) {` ✓；`m2-node.txt:620/:621` 两条 826 + `:622`「redact 是唯一脱敏实现…幂等」 |
| 827 | 已实现 | `query.js:9`／`routes.js:11`／`LogsModal.vue:17`/`:72` | `query.js:9` `search({…})`、`routes.js:11` `path: '/api/logs'`、`LogsModal.vue:17` `data-testid="logs-search"`、`:72` `return fetch('/api/logs'…)` ✓；`m2-e2e.txt:4` + `m2-node.txt:347` |
| 828 | 已实现 | `diagnostics.js:8`／`routes.js:51`／`LogsModal.vue:10`/`:87` | `diagnostics.js:8` `exportPackage()`、`routes.js:51` `path: '/api/logs/export'`、`LogsModal.vue:10` `logs-export`、`:87` `exportPackage()` ✓；`m2-e2e.txt:5` + `m2-node.txt:346` |
| 1104 | 已实现 | `error-report.js:7/12/19/26`＋`routes.js:21` | `error-report.js:7` `createErrorReport({…})`、`:12` `capture`、`:19` `flush`、`:26` `install`、`routes.js:21` `path: '/api/logs/ui'` ✓；`m2-node.txt:344/:345`；`verify-readers` 报 `TEST_ONLY createErrorReport.capture/flush` 属登记型公开面，非无调用方公开面 |
| 1078 | 已实现 | 跟随 828 `diagnostics.js:8` | 派单明确不单独实现，`rule-table.md` seq 1078 支撑；与 828 共用落点与证据 ✓ |
| 259 | 未实现（欠账） | `settlement.js:85` `settleRound`、`:012` settlement 列 | `settlement.js:85—87` `settleRound(roundId) { repository.settleRoundWorks(roundId); }` ✓；`012:10` `ADD COLUMN settlement` ✓；乙段无生产调用链（engine 未接线），按 `:218`/`:219` 判欠账，`:223—225` 归属 `@B05/B06` ✓ |
| 207 | 未实现（欠账） | `rounds.js:48`、`repository.js:237/245` | 报告 `m2-report.md:63` ev 为真实全名「E3 组合根装配路径下 P 来源页事实实测全集…」与 `counters-settlement.test.js:69` 同名 ✓；服务段 `@B05/B06`、UI 段 `@M4` 有归属 ✓ |
| 199 / 210 / 248 / 320 / 435 | 未实现（欠账） | `counters.js:31/:107/:132/:154`、`repository.js:214` | 规格函数＋单测在册但生产入口缺位，按 `:218` 不判已实现、不以「待依赖」替代「未实现」；归属列逐行有 `@B05/B06` 或 `@M4/@M5` ✓ |

**功能完整（第一段口径）**：本批交付的 6 个已实现 seq 均有生产链＋`m2-node.txt`/`m2-e2e.txt` 可运行证据；11 个未交付 seq 逐条有归属（`@B05/B06` 组合根、`@M4`/`@M5` UI 段）＋欠账登记；gate 全绿；勾选表逐行终态按最高要求 1 第二段（B00—B12 全部施工完成后）统一执行，本审不越界判终态。符合收口判据第一段。

### 五项逐项判定

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | 17 行判定 6/11/0/0，每条已实现有 `文件:行`＋用例名／实跑输出；`node --test` 735/734/0/1、Playwright 3 passed、四条校验器 PASS、`核查R275.py` PASS；未交付项有归属；勾选表终态不在本审范围（第二段） |
| 2 模块化 | **PASS** | `find src tests -type f -size +20000c \| wc -l`＝0；依赖单向（`web → /api → routes → 服务/纯函数 → repository → db`）；`counters.js`/`settlement.js` 纯函数可在无 DOM 加载（`m2-node.txt` 首部用例「panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI）」实跑绿）；无压缩／codegen／`--no-verify`／调阈值 |
| 3 禁止补丁套补丁 | **PASS** | 编号归属单一权威集中 `construction-plan.md §4`（`:138`/`:140`/`:142`/`:144—155`），报告 `:127`/`:139` 只引用不复述；`010_crawl.sql` ≡ HEAD 未回改，`012_crawl_settlement.sql` 以独立编号承载增量（`:2`「不回改已应用的 010_crawl.sql」）；无覆写／旁路／兼容层 |
| 4 禁止给不存在的东西加判定 | **PASS** | `verify-readers.mjs` → `PASS ZERO-READER keys=674`（两条 `TEST_ONLY createErrorReport.capture/flush` 为登记表已声明，非无调用方公开面）；`measured` 全仓 0；`settlement.js` `typeof` 回退 0；`:125`/`:138` 两处 `measured` 仅描述已删对象；无 `reopen` 伪造写者（`:125` 明确「写者缺位在 §5⑤ 登记，不冒充已运行」） |
| 5 必须留下良好的修改空间 | **PASS** | 编号事实只在 §4 一处权威表示，报告改为引用；`取代效力` 段以「不改 010」避免为消歧去改已应用迁移；改动面收敛为 2 个文档（` M construction-plan.md`／`?? m2-report.md`），`src`/`tests` 27 件未动；`m2-remediation-r1.md:215` 自纠避开禁串字面，未新增第二处表示 |

---

## 阻断明细

**无。** 上轮唯一阻断 B1 已关闭，本轮未产生新阻断。

---

## 观察项

以下均为**不阻断**项，供主控在后续里程碑／提交时择优处理；r3 的 O1—O8 在此给出状态。

- **O1（r3 沿用，仍开）**：`m2-report.md:71` 把 `load()` 标为 `LogsModal.vue:72`；`load()` 定义在 `src/web/dashboard/LogsModal.vue:68`，`:72` 为其内 `return fetch('/api/logs'…)` GET 调用行。实跑 `grep -n 'load()'`：`LogsModal.vue:61` `this.load();`、`:68` `load() {`；报告 `:72` 落在 `load()` 体内、为取数实线，证据可复现。建议订正为 `:68` 或改标「GET /api/logs 调用」。
- **O2（r3 沿用，本轮已实质覆盖）**：建议对 `013_ui_pref.sql` 标「未建（M4）」。现 `:138`「`013`（ui_pref）属 M4」、`m2-report.md:139`「（M4，本批未落）」已明确，该项可视为关闭。
- **O3（r3 沿用，仍开）**：`m2-report.md:103` 迁移叙述「迁移前 `user_version=11`」为 `m2-migrate.txt` 证据记录的历史值；活库 `.data/r275.db` 现 v12。历史叙述未同步，非矛盾。
- **O4（r3 沿用，仍开；本轮 diff 实证未改）**：`construction-plan.md:229` §6.2 聚合行「轮次/任务/事件/候选/参与/重扫队列/端口观测/日志 \| sqlite 010/011 \| 持久」为 M1 期聚合简化（`crawl_participation` 属 M5、`port_observation` 属 M3 各自新迁移、`crawl_round_stat` 在 012）。`git diff` 显示本轮只把相邻 `:230`「（012）」改为「（013）」，`:229` 未动。属**非本轮引入**的既有聚合简写，且 `010/011` 不在派单六禁串内、§4 `:144—155` 才是逐表权威映射，故不阻断；建议随 M3/M5 落地一并改为「010/011/012 ＋ 各里程碑新迁移」。
- **O5（r3 沿用，仍开，低置信）**：`construction-plan.md:267`（现行行号随插入偏移，需按内容定位）`\| 207 \| … \| R(M10) \| TH \|`：`crawl_round_stat` 现归 `:154` 的 012，括号 `M10` 是否指 `crawl_round` 表依赖待明确。低置信，不阻断。
- **O6（r3 沿用，本轮**关闭**）**：`010_crawl.sql:2` 头注歧义，已由 `:142` 取代效力段明确「M1 期历史记录、已被本节取代、010 此后不再追加任何新表」，并实证 010 ≡ HEAD 未改。见「方案自洽复核 Q2/Q3」。
- **O7（r3 沿用，仍开）**：`m2-report.md:141` §5-5 标题含「待依赖登记」，与 §2 判定列「待依赖 0」属不同层（叙述枚举值去向，非 seq 判定），三态计数 6/11/0/0 未变。
- **O8（r3 沿用，仍开，范围声明）**：全仓 7 件历史超 20 KB 文件（`AGENTS.md §7.2`，M4/M5/M6 期新增、HEAD 中不存在）不在本 M2 改动面内；本轮 `find src tests -type f -size +20000c` count=0 仅针对当前 `src`/`tests` 全树实测（本轮确为 0），主干拆分仍待主控另行推进，本审不越界判。
- **O9（本轮新增）**：`:150`/`:152`「取届时最大号 + 1」在 M3／M5 落地时点若孤立字面计算（彼时 `013_ui_pref.sql` 尚未建文件）可能误取 013，与 `:138` 为 M4 预留的 013 撞号；`:140`「同一 `user_version` 只能有一份迁移文件」已禁止该结果，故不构成现存矛盾。建议 M3/M5 施工时把编号显式写定为 014/015（或在 §4 补一句「013 已为 M4 预留，M3/M5 自 014 起」），使「届时最大号」不与预留号产生读法分歧。
- **O10（本轮新增，低）**：`construction-plan.md:114` §3.2 硬纪律本轮把「012 只由…prefs 读写器写」改为「013 …」，但未把新增的 `012_crawl_settlement.sql` 纳入「表只有一个写者」的枚举。012 的 `crawl_round_stat`／`crawl_work.settlement` 实际写者仍是 `crawl/repository.js`（`appendRoundStat`／`settleRoundWorks`），与规则实质不冲突，属枚举不完整而非矛盾；建议 M3 前补一句「012 亦只由 `crawl/repository.js` 写」。
- **O11（本轮新增，低）**：`construction-plan.md:657` M5 产物列「FMT、M13」。M13＝`013_ui_pref.sql` 为 M4 交付（`:138`/`:155`），M5 行列出它是**跨里程碑引用**（沿用 HEAD「FMT、M12」的原语义，仅把废弃缩写改为现行缩写），非声明 M5 新建 013；§4 `:155` 亦注明 B05 明暗主题「届时加自身 key 行」而非新建迁移。建议在 M5 施工时确认不重复建表。
- **O12（本轮新增，记账说明）**：`git status --porcelain -uall -- artifacts/B04/m2-report.md` ＝ `??`（未跟踪新文件），`artifacts/B04/construction-plan.md` ＝ ` M`（已跟踪、工作区修改，`17 insertions(+), 13 deletions(-)`）。这解释了本轮 `git diff --stat -- 两文件` 只显示方案的原因；两者均为本批 artifacts，按 §4「证据只增不改」与「证据放 `artifacts/<批次>/`」属正常状态，不要求本审提交，不阻断。

---

## 复跑输出

命令均在 `d:/program files/tools/codeg-YDP` 执行；以下为**实际输出原文**（只读审核，未改 `src`/`tests`／方案／报告，仅写本报告）。

**① B1 六禁串全文扫描**
```
$ for f in artifacts/B04/m2-report.md artifacts/B04/construction-plan.md; do echo "=== $f ==="; for s in '012_ui_pref' 'M12' '（012）' '三份迁移' '010/011/012' 'M10 观测表'; do n=$(grep -F -c "$s" "$f" || true); printf '  %-14s %s\n' "$s" "$n"; done; done
=== artifacts/B04/m2-report.md ===
  012_ui_pref    0
  M12            0
  （012）      0
  三份迁移   0
  010/011/012    0
  M10 观测表  0
=== artifacts/B04/construction-plan.md ===
  012_ui_pref    1
  M12            0
  （012）      0
  三份迁移   0
  010/011/012    2
  M10 观测表  0
```

**② 方案 diff stat 与关键 hunk（`git diff -- artifacts/B04/construction-plan.md`）**
```
$ git diff --stat -- artifacts/B04/construction-plan.md
 artifacts/B04/construction-plan.md | 30 +++++++++++++++++-------------
 1 file changed, 17 insertions(+), 13 deletions(-)
```
```
-| 模块数 | … + 3 份迁移；…
+| 模块数 | … + 4 份迁移；…
-    └─ node:sqlite 增 010/011/012 三份迁移
+    └─ node:sqlite 增 010/011/012/013 四份迁移（012＝M2 结算增量，013＝ui_pref）
-1. **表只有一个写者**：010 三域表只由 `crawl/repository.js` 写、011 只由 `logs/journal.js` 写、012 只由组合根注入的 prefs 读写器写；跨域只读走查询函数。
+1. **表只有一个写者**：010 三域表只由 `crawl/repository.js` 写、011 只由 `logs/journal.js` 写、013 只由组合根注入的 prefs 读写器写；跨域只读走查询函数。
-只列表、键、归属；非键列由具体 seq 推出，**不预置没有 seq 支撑的列**。迁移只追加 `010/011/012`，不改 001—009（D2 沿用）。
+只列表、键、归属；非键列由具体 seq 推出，**不预置没有 seq 支撑的列**。本批已落 `010/011/012`，`013`（ui_pref）属 M4；此后新增迁移一律取当前最大号 + 1，不改 001—009（D2 沿用）。
+
+**编号硬约束（2026-11-11 主控裁定，M2 一审 r2 P4 触发）**：`src/server/db.js:55—56` 为 `if (version <= current) continue`，**同一 `user_version` 只能有一份迁移文件**——后加的同号文件在任何已到该版本的库上被静默跳过（`:51` 的 fail-fast 不触发，故障静默）。故本批编号按落地顺序唯一分配：`010_crawl.sql`（M1 五表）→ `011_logs.sql`（M2 日志域）→ `012_crawl_settlement.sql`（M2 结算增量：`crawl_work.settlement` 列 ＋ `crawl_round_stat` 表）→ `013_ui_pref.sql`（M4，原 `012_ui_pref.sql` 顺延）。新增迁移一律取**当前最大号 + 1**，不得占已用号。
+
+本节的**取代效力**：`010_crawl.sql` 头注「`crawl_round_stat` 属 M2、`port_observation` 属 M3、`crawl_participation` 属 M5，随其里程碑追加」是 M1 期的历史记录，已被本节取代——该迁移此后**不再追加任何新表**；原文保留不改，以保证已应用迁移的字节不变（改注释会让「010 与 HEAD 逐字节一致」的证据失效）。
-| | `crawl_round_stat` | id；idx(round_id,taken_at) | crawl | 轮次快照 207/244/249（不追溯改写） |
-| | `crawl_participation` | PK(batch_id,artist_id,source) | crawl | 成果页参与 341—347、362—364、383 |
+| | `crawl_participation` | PK(batch_id,artist_id,source) | crawl | 成果页参与 341—347、362—364、383（**M5 建表，按编号硬约束取届时最大号 + 1，不追加进 010**） |
-| | `port_observation` | id；idx(port,ts) | crawl | 端口监控 215—247、seq 239 出口登记与冲突证据（exit_ip/verified 列支撑可验证出口互异） |
+| | `port_observation` | id；idx(port,ts) | crawl | 端口监控 215—247、seq 239 出口登记与冲突证据（exit_ip/verified 列支撑可验证出口互异）（**M3 建表，取届时最大号 + 1，不追加进 010**） |
-| 012_ui_pref.sql | `ui_pref` | key PK | crawl（组合根注入读写器） | 282 分栏比例跨重启；SUP-11/13 五类之「UI 偏好」承载；B05 明暗主题（seq 128）届时加自身 key 行 |
+| 012_crawl_settlement.sql | `crawl_round_stat` | id；idx(round_id,taken_at) | crawl | 轮次快照 207/244/249（只追加不改写）；同迁移 `ALTER TABLE crawl_work ADD COLUMN settlement`（259 结算状态机） |
+| 013_ui_pref.sql | `ui_pref` | key PK | crawl（组合根注入读写器） | 282 分栏比例跨重启；SUP-11/13 五类之「UI 偏好」承载；B05 明暗主题（seq 128）届时加自身 key 行 |
-| 分栏比例 | sqlite `ui_pref`（012） | 跨刷新/重启（282） |
+| 分栏比例 | sqlite `ui_pref`（013） | 跨刷新/重启（282） |
-缩写（前缀 `src/server/`）：…、`M10/11/12`=db/migrations/010_crawl.sql/011_logs.sql/012_ui_pref.sql。
+缩写（前缀 `src/server/`）：…、`M10/11/12/13`=db/migrations/010_crawl.sql/011_logs.sql/012_crawl_settlement.sql/013_ui_pref.sql。
-| 282 | G-CAND-296 | TP | M12/CR | UI/DB |
+| 282 | G-CAND-296 | TP | M13/CR | UI/DB |
-| M3 S04 壳＋端口监控＋运行状态 | … | RuntimePage、M10 观测表接线、PO、…
+| M3 S04 壳＋端口监控＋运行状态 | … | RuntimePage、端口观测表（M3 建，取届时最大号 +1 的独立迁移，**不追加进 010**）接线、PO、…
-| M5 S04 抓取成果内页 | … | SM（+拼音表，服务端）、FMT、M12 | …
+| M5 S04 抓取成果内页 | … | SM（+拼音表，服务端）、FMT、M13 | …
```

**③ HEAD 旧值反证（`git show HEAD:artifacts/B04/construction-plan.md`）**
```
$ git show HEAD:artifacts/B04/construction-plan.md | grep -n -E 'M12/CR|M10 观测表|FMT、M12|迁移只追加|M10/11/12'
138:只列表、键、归属；非键列由具体 seq 推出，**不预置没有 seq 支撑的列**。迁移只追加 `010/011/012`，不改 001—009（D2 沿用）。
237:缩写（前缀 `src/server/`）：…、`M10/11/12`=db/migrations/010_crawl.sql/011_logs.sql/012_ui_pref.sql。
340:| 282 | G-CAND-296 | TP | M12/CR | UI/DB |
651:| M3 S04 壳＋端口监控＋运行状态 | … | RuntimePage、M10 观测表接线、PO、SSE `crawl-changed`、…
653:| M5 S04 抓取成果内页 | … | SM（+拼音表，服务端）、FMT、M12 | …
```
（HEAD 行号 340/651/653 ＋ 本轮净 +4 行 → 工作区 344/655/657，与「B1 关闭情况」逐处对应。）

**④ 010 字节一致与头注**
```
$ git diff -- src/server/db/migrations/010_crawl.sql
(diff 空即一致)
$ git show HEAD:src/server/db/migrations/010_crawl.sql | sha256sum
b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c *-
$ sha256sum src/server/db/migrations/010_crawl.sql
b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c *src/server/db/migrations/010_crawl.sql
$ sed -n '2p' src/server/db/migrations/010_crawl.sql
-- crawl_round_stat 属 M2、port_observation 属 M3、crawl_participation 属 M5，随其里程碑追加；
```

**⑤ 前两轮已关闭项回退复核**
```
$ printf 'measured=true: '; grep -F -c 'measured=true' artifacts/B04/m2-report.md
measured=true: 0
$ printf 'main.js:216: '; grep -F -c 'main.js:216' artifacts/B04/m2-report.md
main.js:216: 0
$ grep -n 'measured' artifacts/B04/m2-report.md
125:**④ 禁止给不存在的东西加判定**：…与 `measured:false`「未接线」语义…
138:2. **`listVersions` 未注入（E3，已在本轮整改）**：…`typeof` 回退分支与 `measured:false` 未接线语义已删；…
$ grep -rn 'createLogRoutes({ journal: logJournal' src/server/main.js
256:  ...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics }),
$ grep -rn 'measured' src/server/crawl/ tests/ 2>/dev/null | wc -l
0
$ grep -n "path: '/api" src/server/logs/routes.js
11:      path: '/api/logs',
21:      path: '/api/logs/ui',
51:      path: '/api/logs/export',
$ grep -c 'typeof' src/server/crawl/settlement.js
0
$ grep -n -E 'listVersions|createVersions|settleRound' src/server/main.js tests/integration/crawl/counters-settlement.test.js src/server/crawl/settlement.js | head -n 16
src/server/main.js:30:import { createVersions } from './platform/works/versions.js';
src/server/main.js:210:const crawlVersions = createVersions(db);
src/server/main.js:211:const crawlRounds = createRounds({ repository: crawlRepo, clock, listVersions: crawlVersions.listByWork });
tests/integration/crawl/counters-settlement.test.js:26:  const listVersions = createVersions(db).listByWork;
tests/integration/crawl/counters-settlement.test.js:27:  const rounds = createRounds({ repository, clock, listVersions });
tests/integration/crawl/counters-settlement.test.js:30:  const settlement = createSettlement({ repository, listVersions });
tests/integration/crawl/counters-settlement.test.js:69:test('E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true', (t) => {
src/server/crawl/settlement.js:49:export function createSettlement({ repository, listVersions }) {
src/server/crawl/settlement.js:65:    const versionRows = listVersions(workId);
$ grep -n -E 'ADD COLUMN settlement|CREATE TABLE crawl_round_stat|不回改' src/server/db/migrations/012_crawl_settlement.sql
2:-- 独立编号迁移：不回改已应用的 010_crawl.sql（不用后置迁移修缮基线；010 停留在 M1
10:ALTER TABLE crawl_work ADD COLUMN settlement TEXT NOT NULL DEFAULT 'pending_settle'
16:CREATE TABLE crawl_round_stat (
```

**⑥ 改动面与单文件体积**
```
$ git status --porcelain -uall -- src/ tests/ | wc -l
27
$ git status --porcelain -uall -- artifacts/B04/construction-plan.md artifacts/B04/m2-report.md
 M artifacts/B04/construction-plan.md
?? artifacts/B04/m2-report.md
$ find src tests -type f -size +20000c -printf "%s %p\n" | sort -rn
$ find src tests -type f -size +20000c | wc -l
0
$ wc -c src/server/crawl/counters.js src/server/crawl/settlement.js tests/unit/crawl/counters.test.js tests/integration/crawl/counters-settlement.test.js src/server/db/migrations/012_crawl_settlement.sql src/server/db/migrations/011_logs.sql
 9103 src/server/crawl/counters.js
 5841 src/server/crawl/settlement.js
 8422 tests/unit/crawl/counters.test.js
18518 tests/integration/crawl/counters-settlement.test.js
 1550 src/server/db/migrations/012_crawl_settlement.sql
  850 src/server/db/migrations/011_logs.sql
```

**⑦ 全量 gate：`node --test`**
```
$ node --test 2>&1 | tail -n 14
✔ m0-config-file-loads-and-env-overrides (11.1227ms)
✔ 配置路径是目录时不静默回退默认配置 (4.4428ms)
✔ panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI） (19.2236ms)
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (7.5626ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (4.3696ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.6203ms)
ℹ tests 735
ℹ suites 0
ℹ pass 734
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14229.2625
```

**⑧ 四条校验器 ＋ Playwright ＋ 需求包**
```
$ node tools/verify-readers.mjs 2>&1 | tail -n 3
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:43)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:43)  src=0 tests=5
PASS ZERO-READER keys=674
$ node tools/verify-batch-table.mjs B04 2>&1 | tail -n 3
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04
$ node tools/verify-batch-plan.mjs 2>&1 | tail -n 3
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
$ node tools/verify-schedule.mjs 2>&1 | tail -n 3
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```
```
$ npx playwright test tests/e2e/dashboard/logs-modal.spec.js 2>&1 | tail -n 12

Running 3 tests using 1 worker

  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (679ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (447ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (558ms)

  3 passed (4.7s)
```
```
$ python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip 2>&1 | tail -n 8
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}
```

**⑨ 17 行判定三态与抽样原文**
```
$ sed -n '54p' artifacts/B04/m2-report.md
**判定计数（段级最严口径，`BATCH_PLAN.md:247`）**：17 行＝**已实现 6**（825/826/827/828/1078/1104，生产链：`src/server/main.js` 四个 logs import（`:41—44`）→ `:221—224` 装配（`logJournal` 构造＋启动 purge＋`logQuery`＋`logDiagnostics`）→ `:256` 唯一可 grep 字面 `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })` → `logs/routes.js` → `journal/query/diagnostics`）＋ **未实现（欠账）11**（197/198/199/200/205/207/210/248/259/320/435，乙段无生产调用链）＋ **待依赖 0** ＋ **不涉及 0**。11 行的规格函数/单测/持久化面为本 M 已交付半区，但生产入口缺位（engine 未接线、聚合器零读者），按 `:218`/`:219` 不得判已实现、不得以「待依赖」替代「未实现」。
```
（`:63—74` 逐行 loc／ev 表见「逐项判定」抽样复核；`m2-node.txt:344—348/:617—622`、`m2-e2e.txt:4—6` 用例名与报告逐条对应。）

**⑩ 未执行项**：无。派单要求的七项复跑（全量 `node --test`、size、四条校验器、Playwright、以及本审附加的 `核查R275.py`／`git show HEAD:`／sha256／串扫描）均已实际执行并转录原文。

---

FINAL: PASS/0
