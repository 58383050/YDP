# B04 · M2 一审 r3（复核整改 r2 ＋ 主控对方案的编号修订）

## 首部

- **对象**：`artifacts/B04/m2-report.md`（整改 r2 后全文）＋ `artifacts/B04/m2-remediation-r1.md` 末尾 `## r2 追加（2026-11-11）` ＋ `artifacts/B04/construction-plan.md`（主控 2026-11-11 编号修订，**内容层改动**）；旁核实产 `src/`、`tests/`、`artifacts/B04/evidence/`。
- **身份**：独立一审。只读审核；除本报告 `artifacts/B04/m2-first-review-r3.md` 外未改动工作区任何文件。**未进入 plan mode，未 ExitPlanMode**，核法为 Read/Grep/Bash 实跑。
- **上轮**：`artifacts/B04/m2-first-review-r2.md` `FINAL: FAIL/3`（E1/E3/E4 关闭，阻断 1／2／3 未关闭）。
- **输入**：r1/r2 一审报告、`m2-remediation-r1.md:148—205`、`m2-report.md` 全文（148 行）、`construction-plan.md` 修订 diff（`12 insertions(+), 10 deletions(-)`）＋ `:16/:69/:117/:138—153/:227—239/:267/:336—348/:645—664` 相关段、`src/server/db.js:43—64`、`src/server/db/migrations/010_crawl.sql`／`011_logs.sql`／`012_crawl_settlement.sql` 全文、`src/server/logs/{journal,query,diagnostics,routes}.js`、`src/server/main.js:256` 字面、`src/web/dashboard/LogsModal.vue`、`src/web/shell/error-report.js`、`artifacts/B04/evidence/m2-node.txt`／`m2-e2e.txt`、全部 gate 实跑。

**判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；PASS 须五项同时成立；「任何方案、代码、审核、验收都必须同时满足以下五项」）：**

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 结论

**FAIL/1**。

- 阻断 1（不存在的用例名 `measured=true`）：**已关闭**。
- 阻断 2（6 行日志生产链 `main.js:216-219`）：**已关闭**。
- 阻断 3（`012` 版本碰撞）：在主控指定的五个扫描串口径下**已关闭**，新增编号硬约束与 `db.js:43—64` 实读一致，§4 表与三份迁移逐表对齐；**但主控的方案编号修订未全量传播**——`012` 重分配给结算增量、`013` 给 ui_pref、`M12` 缩写改义后，方案 §9/§7/§4 与报告 §4⑤ 残留 5 处旧编号语义与自相矛盾，其中 `construction-plan.md:653`「M10 观测表接线」与 `:150`「不追加进 010」**直接冲突**。按「plan revision self-consistent」严格口径判**未完全关闭**，残留转本轮唯一阻断 B1（第 5 项不成立）。

五项逐项：1 PASS／2 PASS／3 PASS／4 PASS／**5 FAIL** → 整体 FAIL。gate 全绿不改变第 5 项结论。

---

## 上轮阻断关闭情况

### 阻断 1 · 不存在的用例名（`measured=true`）—— 已关闭

- 依据（实跑）：`grep -n measured artifacts/B04/m2-report.md` 仅 2 处命中——`:125`（§4④「删除 `measured:false` 未接线语义」）、`:138`（§5-2「`measured:false` 未接线语义已删」），均为**描述已删对象**的叙述，按 r2 O8 判不违规；合并扫描 `main.js:216|measured=true|18582|9122|5710|8502|三份迁移|（012）` → `No matches found`，即 `measured=true` 0 命中、4 处 stale 字节数与 `18582` 均已订正。
- `m2-report.md:63`（§2 seq 207 用例名）与 `:138`（§5-2）现均为真实全名 `E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true`，与 `tests/integration/crawl/counters-settlement.test.js:69` 及 `m2-node.txt` 同名。整改 doc `m2-remediation-r1.md:157—166` 两处改法与实产一致。全仓 `src`/`tests` 无 `measured` 字段（r1b 已清除）。

### 阻断 2 · 6 行日志生产链 `main.js:216-219` —— 已关闭

- 依据（实跑）：`m2-report.md:54`（§2 首段判定计数）与 `:119`（§4①）现均为 `src/server/main.js` 四个 logs import（`:41—44`）→ `:221—224` 装配（`logJournal` 构造＋启动 purge＋`logQuery`＋`logDiagnostics`）→ `:256` 唯一可 grep 字面 → `logs/routes.js` → `journal/query/diagnostics`。`grep -n "createLogRoutes({ journal: logJournal" src/server/main.js` → **仅 `src/server/main.js:256` 一处命中**，字面唯一成立；`grep "main.js:216" m2-report.md` → 0。`main.js:216` 实为 `});`，`:217` `const crawlQueue …`、`:218` 空行、`:219` 注释，旧引用确属错指，现已根除。
- §2 六行 `实现位置` 逐条 Read 命中：

| seq | 报告所标 `文件:行` | 实读命中 |
|---|---|---|
| 825 | `logs/journal.js:11/:50/:60/:65` | `:11` `RETENTION_MS`／`:50` `append({…})`／`:60` `this.purge({now})`／`:65` `purge({now})` ✓ |
| 826 | `logs/journal.js:31` | `:31` `export function redact(value)` ✓ |
| 827 | `logs/query.js:9`＋`logs/routes.js:11`＋`LogsModal.vue:17`／`:72` | `:9` `search({q,category,limit})`／`:11` `path: '/api/logs'`／`:17` `data-testid="logs-search"`／`:72` `return fetch('/api/logs'…)`（在 `load()` 内）✓ |
| 828 | `logs/diagnostics.js:8`＋`logs/routes.js:51`＋`LogsModal.vue:10`／`:87` | `:8` `exportPackage()`／`:51` `path: '/api/logs/export'`／`:10` `data-testid="logs-export"` 导出钮／`:87` `exportPackage()` ✓ |
| 1078 | 跟随 828：`diagnostics.js:8` | 同 828，派单明确不单独实现 ✓ |
| 1104 | `error-report.js:7/:12/:19/:26`＋`routes.js:21` | `:7` `createErrorReport`／`:12` `capture`／`:19` `flush`／`:26` `install`／`:21` `path: '/api/logs/ui'` ✓ |

- r2 O3 对齐：`m2-report.md:66` seq 259 `settlement.js:85` = `settleRound(roundId) {` ✓；`:138` §5-2 `settlement.js:65` = `const versionRows = listVersions(workId);` ✓；`:125` §5-5 `diagnostics.js:12` = `category: 'ui'` ✓。整改 doc `:168—180` 自述与实产一致。
- 残留小偏（不阻断，见观察项 O1）：`m2-report.md:71` 把 `load()` 标为 `LogsModal.vue:72`，`load()` 定义在 `LogsModal.vue:68`，`:72` 为其内 GET 调用行，命名符号与行号相差 4 行。

### 阻断 3 · `012` 版本碰撞 —— 实质已关闭，但修订传播不全（残留转 B1）

- **主控指定五扫描串全文实跑**：`012_ui_pref` 仅 `construction-plan.md:140` 的刻意括注「（M4，原 `012_ui_pref.sql` 顺延）」；`010/011/012` 仅 `:69`/`:138`，均已改为 `010/011/012/013`；`（012）` 无命中；`M10/11/12` 仅 `:239`，已改为 `M10/11/12/13`；`三份迁移` 无命中（`:16` 已改「4 份迁移」）。该口径下五项全清。
- **编号硬约束与 `db.js` 实读一致**：`construction-plan.md:140` 引 `src/server/db.js:55—56` 为 `if (version <= current) continue`——实读 `:55` `const version = Number(file.slice(0, 3));`、`:56` `if (version <= current) continue;`，准确；`:49` `maxVersion = Number(files[files.length-1].slice(0,3))`；`:51` `if (current > maxVersion) throw new Error(...)`。故「后加同号文件在已到该版本的库上被 `:56` 静默跳过，且 `maxVersion` 不变使 `:51` fail-fast 不触发、故障静默」判断成立。
- **§4 表与三份迁移逐表对齐**：PASS（详见 Q2）。
- **但**：修订把 `012` 重分配给 `012_crawl_settlement.sql`、`013` 给 `013_ui_pref.sql`，并把 `:239` 的 `M12` 缩写义由 `012_ui_pref.sql` 改为 `012_crawl_settlement.sql`，却在 `construction-plan.md:342/:653/:655/:138` 与 `m2-report.md:127` 留下旧语义/封闭集表述。按「plan revision self-consistent、no residual old numbers（语义口径）」判**未完全关闭**，另立 B1。

---

## 方案修订复核

### Q1 · §5-3 是否引用方案编号硬约束？是否仍有同一事实多处表示（第 5 项）？

- `m2-report.md:139`（§5-3）现以「编号归属以**已修订的 `construction-plan.md`** 为准」开头，并逐点引用方案三处（`012_ui_pref.sql`→`013_ui_pref.sql`；§4 编号硬约束 `db.js:55—56`；§4 表把 `crawl_round_stat` 归 `012_crawl_settlement.sql`、`port_observation`/`crawl_participation` 各自新迁移）→ **已由自由散述改为引用**（整改 doc `:182—185` 一致）。
- 但同一事实仍多处表示且互相冲突：`construction-plan.md:140`（权威）、`:239`（缩写）、`:138`（封闭集）、`:342`/`:653`/`:655`（下游旧语义）、`m2-report.md:139`（复述）、`m2-report.md:127`（旧名残句）、`010_crawl.sql:2`（「随其里程碑追加」）。**Q1 答：引用已补；重复/冲突表示未消除，第 5 项不成立。**

### Q2 · `012_crawl_settlement.sql` 是否与 §4 表行描述一致？—— PASS

- §4 行 `construction-plan.md:152`：`012_crawl_settlement.sql | crawl_round_stat | id；idx(round_id,taken_at) | crawl | 轮次快照 207/244/249（只追加不改写）；同迁移 ALTER TABLE crawl_work ADD COLUMN settlement（259 结算状态机） |`。
- 实产 `012_crawl_settlement.sql`：`:16—22` `crawl_round_stat`（`id`/`round_id`/`taken_at`/`snapshot_json TEXT NOT NULL`）、`:22` `CREATE INDEX idx_crawl_round_stat_round_taken ON crawl_round_stat (round_id, taken_at)`；`:10—11` `ALTER TABLE crawl_work ADD COLUMN settlement TEXT NOT NULL DEFAULT 'pending_settle' CHECK (settlement IN ('pending_settle', 'settled', 'reopen'))` —— **`crawl_work.settlement` CHECK 恰三值**，列名、索引列、只追加不改写的快照表全部吻合。
- 旁证逐表：`010_crawl.sql` 五表（`crawl_round`/`crawl_task`/`crawl_task_event`/`crawl_work`/`rescan_queue`），`crawl_work` **无** settlement 列、**无** `crawl_round_stat`（E4 回退为 M1 原状，sha256 与 HEAD 一致）；`011_logs.sql` `log_entry` + `idx_log_entry_ts`。与 `:144—151` 逐行对齐。

### Q3 · `013_ui_pref.sql` 尚未建（M4 建），写成既定事实会否误导？应否标「未建」？—— 不致误导机检；建议加标，列观察项 O2

- 方案已多处标未来时态：`:140`「→ `013_ui_pref.sql`（**M4**，原 `012_ui_pref.sql` 顺延）」、`:153`「B05 明暗主题（seq 128）**届时**加自身 key 行」、`:228`「sqlite `ui_pref`（013）」、`:69`「013＝ui_pref」。
- 机检不解析中文散文（AGENTS.md §7.1）；四校验器与 `tests/integration/server/db.test.js`（`m2-report.md:46` 表清单 +2＝`crawl_round_stat`/`log_entry`，**不含** `ui_pref`）均不读 §4 表；本轮四校验器 PASS、`node --test` 0 fail，无机器面被误导。
- 但 §4 表 `:153` 把 `013_ui_pref.sql` 与已落地的 010/011/012 并列成行、`:16` 计「4 份迁移」，行内无「未建」标记 → 人读/M4 施工有歧义。建议 `:153` 加「（M4 建，本批未落）」、`:16` 改「已落 3 份＋M4 待落 1 份（共 4 份）」。**不阻断**。

### Q4 · 6 行「已实现」除 loc 外，`ev` 能否在 `m2-node.txt` 命中？—— PASS

| seq | `ev` 命中（实跑 grep） |
|---|---|
| 825 | `m2-node.txt:617/:618/:619/:348`（含 `825-2 日志清理不影响长期管理记录`）✓ |
| 826 | `m2-node.txt:620/:621/:622`（含 `redact 是唯一脱敏实现：可独立调用、幂等`）✓ |
| 827 | `m2-node.txt:347`（`827 GET /api/logs 可搜索…` integration）；e2e 名 `m2-e2e.txt:4` ✓ |
| 828 | `m2-node.txt:346`（`828 手动导出脱敏诊断包…` integration）；e2e 名 `m2-e2e.txt:5` ✓ |
| 1078 | 跟随 828，与 828 共用证据链（派单明确不单独实现）✓ |
| 1104 | `m2-node.txt:344/:345`（`1104 逐类持久化…`、`1104 前端异常采集→…→持久化链…`）；e2e 名 `m2-e2e.txt:6` ✓ |

`m2-node.txt` 末行 `ℹ tests 735 / pass 734 / fail 0 / skipped 1`；`m2-e2e.txt` 末行 `3 passed (3.7s)`。6 行 ev 全部实命中，非仅核 loc。

### 是否引入新矛盾（逐条给 `文件:行`）

| 子问 | 结论 | 依据 |
|---|---|---|
| (a) §4 首句 vs「各自新迁移」 | **有新矛盾** | `construction-plan.md:138`「迁移**只追加** `010/011/012/013`」为封闭集 ↔ `:140`「新增迁移一律取当前最大号 + 1」＋`:148`/`:150`「M5/M3 各自新迁移、不追加进 010」为开放编号；封闭集与开放规则张力。 |
| (b) M3/M5 里程碑产物描述 | **有直接冲突** | `construction-plan.md:653` M3 产物「**M10 观测表接线**」↔ `construction-plan.md:150`「port_observation …（**M3 建表，取届时最大号 + 1，不追加进 010**）」。若 M3 施工照 `:653` 执行，即把观测表接回 010，正是 E4 已判为缺陷的「向已应用迁移追加」。`construction-plan.md:655` M5 产物「FMT、**M12**」——按 `:239` 新义 `M12`＝`012_crawl_settlement.sql`（M2 文件），M5 并不建它，语义错指/歧义。 |
| (c) §2.4 接线表 | **无冲突** | `:85—134` 全文扫描无 `010/012/013` 号引用；`:90` 仅 store 分栏会话值、`:128` port-observer→port-pool 既有 API、`:133` logs/journal 被调，均不涉及迁移编号。 |
| (d) `maxVersion` vs `:51` fail-fast | **无冲突** | `db.js:49` `maxVersion` 取代码目录排序末文件名前 3 位，`:44` `current` 取库。M3/M5 加 014/015 后 `maxVersion=15`，任何 v≤12 库 `current < maxVersion`，`:51` `if (current > maxVersion)` 不触发；循环 `:56` 仅跳 `version <= current`，013/014/015 正常应用。fail-fast 只在「库比代码新」时触发，本修订不制造该场景；落地顺序非单调时「取届时最大号 + 1」仍唯一且递增。 |
| (e) §7 逐条落点表 / 报告 | **有残留** | `construction-plan.md:342` `| 282 | G-CAND-296 | TP | M12/CR | UI/DB |`——seq 282 分栏比例＝ui_pref，按 `:239`/`:153` 应为 `M13`（现 `M12`＝`012_crawl_settlement.sql` 轮次快照，与 282 无关）；`m2-report.md:127`（§4⑤）「`012_ui_pref` 编号顺延已在 §5 登记」仍用旧名、与 `:139`「顺延为 `013_ui_pref.sql`」不一致。 |

---

## 逐项判定（§1 七项）

1. **阻断 1 是否关闭** → **PASS**（依据见上）。
2. **阻断 2 是否关闭** → **PASS**（依据见上）。
3. **阻断 3 是否关闭** → **FAIL（未完全关闭）**：主控五扫描串、编号硬约束对 `db.js`、§4 逐表对齐三项过；但修订传播不全残留 5 处冲突（B1）。
4. **方案修订有无引入新问题** → **FAIL（有）**：(a)(b)(e) 三处新矛盾/残留；(c)(d) 无。
5. **报告与实体一致性** → **PASS**：§1 字节数实测 `9103/5841/8422/18518/1550/850` 与报告吻合（4 处 stale 9122/5710/8502/18582 已订正，最大 18518）；§2 17 行（11 欠账＋6 已实现）；§3 `735/734/0/1` 与 `3 passed` 与本次实跑一致；三态计数仍 **6 已实现／11 未实现（欠账）／0 待依赖／0 不涉及**（`:54` 未因本修订变动）。观察项 O3：`:103`「迁移前 `user_version=11`」为该证据记录历史值，活库现 v12，叙述未同步（非矛盾，历史记录）。
6. **改动面** → **PASS**：`git status --porcelain -uall -- src/ tests/` 实跑 **27**（gate 前、gate 后各一次，均 27）；本轮零代码改动；方案 diff `12 insertions(+), 10 deletions(-)`；`m2-report.md` 与本报告仅 `artifacts/` 内改动，未越界。
7. **五项逐项 ＋ 复跑 gate** → gate 全绿，但第 5 项 FAIL，整体 FAIL。逐项：

| 项 | 判定 | 依据 |
|---|---|---|
| 1 功能完整 | PASS | 6 已实现行 loc＋ev＋gate 可运行证据齐；11 欠账行逐条有归属（`@B05/B06`、UI 段 `@M4/M5`）；勾选表逐行终态随第二段统一执行，不作单批收口。 |
| 2 模块化 | PASS | `>20000 B` count=0、最大 18518 B；依赖单向、领域脱离 UI 可测（journal/query/diagnostics 以 `{db}` 直注入）。 |
| 3 禁止补丁套补丁 | PASS | 单一实现；E3 删 `typeof` 兼容回退、E4 把 M2 增量迁出 010 为独立 012；无覆写/旁路/后置修缮。 |
| 4 禁止给不存在的东西加判定 | PASS | `measured` 字段全链清除、无不可达分支、`PASS ZERO-READER keys=674`（`createErrorReport.capture/flush` 两条 TEST_ONLY 为已登记观察，非阻断）。 |
| 5 必须留下良好的修改空间 | **FAIL** | 编号事实在 ≥6 处冲突表示（B1）；一处编号改动牵连 ≥6 处；`:653` 与 `:150` 互斥指令；违反「同一事实不得在多处重复表示」。 |

---

## 阻断明细

**B1 · 编号修订未全量传播：方案/报告残留旧编号语义与自相矛盾（违反第 5 项；`:653` 兼与 `:150` 直接冲突）**

| # | 文件:行 | 现状 | 应改（一处传播，非新增实现） |
|---|---|---|---|
| 1 | `construction-plan.md:653` | M3 产物「**M10 观测表接线**」（等于把 `port_observation` 接回 010） | 与 `:150` 一致：改为「M3 观测表**独立新迁移**（取届时最大号 + 1）」，删「M10」字样 |
| 2 | `construction-plan.md:342` | `282 … 次落点 M12/CR`（按 `:239` 新义 `M12`＝`012_crawl_settlement.sql`） | `M12/CR` → **`M13/CR`**（`013_ui_pref.sql`） |
| 3 | `construction-plan.md:655` | M5 产物「FMT、**M12**」 | 按 `:148` 改为「M5 参与表独立新迁移（取届时最大号 + 1）」或相应新号缩写，去 `M12` |
| 4 | `construction-plan.md:138` | 「迁移**只追加** `010/011/012/013`」封闭集 | 改为开放表述：「不改 001—009；已落 010/011/012，M4 落 013，M3/M5 各取届时最大号 + 1（§4 编号硬约束）」 |
| 5 | `m2-report.md:127` | 「`012_ui_pref` 编号顺延已在 §5 登记」旧名残句 | 补 `013_ui_pref.sql` 全名，或直接改为引用 `:139`／方案 `:140` |

一处根因：`012` 重分配 ＋ `M12` 缩写改义后，下游 §7/§9/§4 首句与报告 §4⑤ 未同步。修法为**把单一编号事实收敛到方案 `:140` 一处、其余全部改为引用或同步新号**，不新增实现、不新建文件、不改 `src`/`tests`。修完按「内容层改动须回一审」重审（候选字节变化 → 回一审、一审 PASS 且候选一致才可二审；同一任务续同一审核会话 `--resume`，不新开）。

---

## 观察项

- **O1** `m2-report.md:71` 把 `load()` 标为 `LogsModal.vue:72`；`load()` 定义在 `src/web/dashboard/LogsModal.vue:68`，`:72` 为其内 `return fetch('/api/logs'…)` GET 调用行。命名符号与行号相差 4 行；建议订正为 `:68` 或改标「GET /api/logs 调用」。不阻断（该行仍在 `load()` 内且为取数实线，生产链引用已收敛为唯一 grep 字面）。
- **O2** Q3：`:153`/`:16` 建议对 `013_ui_pref.sql` 标「未建（M4）」，避免人读歧义。不阻断。
- **O3** `m2-report.md:103` 迁移叙述「迁移前 `user_version=11`」为 `m2-migrate.txt` 证据记录的历史值；活库 `.data/r275.db` 现 v12。属历史叙述未同步，非矛盾。
- **O4** `construction-plan.md:227` §6.2 聚合行「轮次/任务/事件/候选/参与/重扫队列/端口观测/日志 | sqlite 010/011」为 M1 期遗留的聚合简化（参与/端口观测按新规在各自新迁移、轮次快照在 012），**非本轮修订引入**；建议随 B1 一并改为「010/011/012 ＋ 各里程碑新迁移」。
- **O5** `construction-plan.md:267` `| 207 | … | R(M10) | TH |`：`crawl_round_stat` 现归 `:152` 的 012，括号 `M10` 是否指 `crawl_round` 表依赖待明确；低置信，不阻断。
- **O6** `src/server/db/migrations/010_crawl.sql:2` 表头「crawl_round_stat 属 M2、port_observation 属 M3、crawl_participation 属 M5，随其里程碑追加」：可读为「于各自里程碑加入 schema」而非「追加进 010」，与 `:148`/`:150` 不必然冲突；若求零歧义可改「各自独立迁移」。该文件与 HEAD 字节一致，不在本轮改动面。
- **O7** `m2-report.md:141` §5-5 标题含「待依赖登记」，与 §2 判定列「待依赖 0」属不同层（叙述枚举值去向，非 seq 判定），三态计数 6/11/0/0 未变。
- **O8** 全仓 7 件历史超 20 KB 文件（AGENTS.md §7.2，M4/M5/M6 期新增、HEAD 中不存在）不在本 M2 改动面内；本轮 `src`/`tests` `>20000 B` count=0 仅针对当前 M2 改动面，主干拆分仍待裁定后由主控另行推进，本审不越界判。

---

## 复跑输出

命令均在 `d:/program files/tools/codeg-YDP` 执行；以下为实际输出原文（只读审核，未改 `src`/`tests`）。

**① `git status --porcelain -uall -- src/ tests/ | wc -l`（gate 前／后各一次）**
```
27
```
```
27
```

**② `wc -c src/server/crawl/counters.js src/server/crawl/settlement.js tests/unit/crawl/counters.test.js tests/integration/crawl/counters-settlement.test.js src/server/db/migrations/012_crawl_settlement.sql src/server/db/migrations/011_logs.sql`**
```
 9103 src/server/crawl/counters.js
 5841 src/server/crawl/settlement.js
 8422 tests/unit/crawl/counters.test.js
18518 tests/integration/crawl/counters-settlement.test.js
 1550 src/server/db/migrations/012_crawl_settlement.sql
  850 src/server/db/migrations/011_logs.sql
44284 total
```

**③ `find src tests -type f -size +20000c | wc -l`（单文件体积机检）**
```
0
```

**④ `node --test 2>&1 | tail -n 14`（全量）**
```
✔ m0-config-file-loads-and-env-overrides (7.867ms)
✔ 配置路径是目录时不静默回退默认配置 (3.9861ms)
✔ panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI） (16.8145ms)
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (5.077ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (2.2823ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.7016ms)
ℹ tests 735
ℹ suites 0
ℹ pass 734
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10695.273
```

**⑤ 四条校验器**
```
=== verify-readers ===
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:43)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:43)  src=0 tests=5
PASS ZERO-READER keys=674
=== verify-batch-table B04 ===
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04
=== verify-batch-plan ===
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
=== verify-schedule ===
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

**⑥ `npx playwright test tests/e2e/dashboard/logs-modal.spec.js`**
```
Running 3 tests using 1 worker

  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (578ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (369ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (447ms)

  3 passed (3.6s)
```

**⑦ `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`（附加，需求包完整性）**
```
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}
```

**⑧ 关键 grep 原文**
```
grep -n "createLogRoutes({ journal: logJournal" src/server/main.js
  → src/server/main.js:256:  ...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics }),   （唯一命中）

grep -n "main\.js:216|measured=true|18582|9122|5710|8502|三份迁移|（012）" artifacts/B04/m2-report.md
  → No matches found

grep -n "measured" artifacts/B04/m2-report.md
  → :125（§4④「删除 measured:false 未接线语义」叙述）、:138（§5-2「measured:false 未接线语义已删」叙述）   （仅描述已删对象）

grep -n "012_ui_pref|010/011/012|M10/11/12|三份迁移|4 份迁移|013_ui_pref" artifacts/B04/construction-plan.md
  → :16「4 份迁移」、:69「010/011/012/013 四份迁移（012＝M2 结算增量，013＝ui_pref）」、:138「迁移只追加 010/011/012/013」、:140「（M4，原 012_ui_pref.sql 顺延）」、:153「013_ui_pref.sql」、:239「M10/11/12/13」
```

判据是原件与实跑，不是报告自洽。查不到的不推断成成立；上述各 gate 均已实跑，无「未执行」项。

FINAL: FAIL/1
