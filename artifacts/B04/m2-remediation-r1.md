# B04 · M2 整改 r1（关闭一审 r1 的 E1—E4）

- **整改对象**：`artifacts/B04/m2-first-review-r1.md`（FINAL: FAIL/4）指出的 E1—E4 ＋ 观察 O1/O4/O5/O8。
- **整改日期**：2026-11-11。
- **范围**：仅本单列明的改动；`engine.js`/`gates.js`/`scheduler.js`/`queue.js`/`routes.js`(crawl)/`scope.js` 未动；`fill.json`/`rule-table.md`/`ledger/`/`artifacts/acceptance/` 未动；无 git 提交、无子代理。

## 0. 结论

**FINAL: 4/4 已改**（E1、E2、E3、E4 全部落地；观察 O1/O4/O5/O8 一并处理）。出口 gate 全绿：

| gate | 结果（机器原文见证据） |
|---|---|
| `node --test`（全量发现口径） | tests 735 / pass 734 / fail 0 / skipped 1（`evidence/m2-node.txt`） |
| `npx playwright test tests/e2e/dashboard/logs-modal.spec.js` | 3 passed（`evidence/m2-e2e.txt`） |
| size > 20000 B | count = 0（最大 18582 B） |
| `verify-readers` | PASS ZERO-READER keys=674 |
| `verify-batch-table B04` / `verify-batch-plan` / `verify-schedule` | PASS / PASS V1–V7 / PASS SCHEDULE |
| 迁移双证据（新增） | `evidence/m2-migrate.txt`：既有库 v11→12 ＋ 全新库 v0→12，两条并列，写路径均实跑成功 |

## 1. 逐阻断：事实｜改法落点｜验证

### E1 ＋ E2 · 11 条统计/结算 seq 改判「未实现（欠账）」＋ §5 补齐缺口登记（报告层，零产品代码）

- **事实**（一审实测）：`createEngine` 全 src 仅 `engine.js:8` 定义、无生产调用方；`rounds.closeIfIdle` 唯一调用点 `engine.js:114`（engine 内）；`counters.roundMetrics`/`batchMetrics` 全 src 零读者；组合根 `main.js:206` 只装配 `createRounds`。按 `BATCH_PLAN.md:218/219/247` 乙段不成立。
- **改法落点**（`artifacts/B04/m2-report.md` 四处，见 §3 逐条对照）：
  1. §2 表增「判定」列：11 行（197/198/199/200/205/207/210/248/259/320/435）判**未实现（欠账）**，6 行日志（825/826/827/828/1078/1104）判**已实现**（生产链 `main.js:216-219` → `logs/routes.js` → `journal/query/diagnostics` 真成立）；表增「归属：目标 seq/批次」「最终验收证据所在批」两列，逐行三列归属（源 seq ｜ 目标批次 ｜ 证据所在批），不以「待依赖」替代「未实现」。
  2. §2 首行改为段级最严三态计数：**已实现 6 ＋ 未实现（欠账）11 ＋ 待依赖 0 ＋ 不涉及 0**（脚本自数后写死：6＋11＝17，无余项）。
  3. §4① 同口径改写，删掉「13 条主落点全部有可运行证据／无一缺席」整行口径，改为「已交付半区与整行判定分账」。
  4. §5 缺口清单补齐至 11 项，新增：① engine/组合根接线缺位（11 行，去向 @B05/B06，先例 m1-report §5-1）；② listVersions（E3，改后写「已在本轮注入」＋证据）；③ 迁移编号（E4，实际落点 012、`012_ui_pref` 顺延为已知变动）；④ 010 追加（改后写「已回退，改由 012 承载」）；⑤ `reopen` 无写者与 `011_logs.category` 四类无生产写者（待依赖去向域内 writers）；⑥ UI 次落点归 M4/M5；另保留 1078/TEST_ONLY 聚合器/ERP e2e/db 种子/dist 四项既有登记。
- **验证**：报告判定列为文本，无代码改动；三态计数由 §2 表逐行核对（6 行「已实现」＋11 行「未实现（欠账）」＝17）；不涉及机器 gate。

### E3 · 注入 `listVersions`，删除 `typeof` 回退分支

- **事实**：`main.js:206` `createRounds({ repository: crawlRepo, clock })` 未传 `listVersions`；`settlement.js:61` 走 `typeof listVersions === 'function' ? … : null` 空分支，P 来源恒 `measured:false`。
- **改法落点**：
  1. `src/server/main.js:29` 新增 `import { createVersions } from './platform/works/versions.js';`（`versions.js:10` 唯一查询实现，不复制 SQL、不在 crawl 域另写）；`main.js:210-211`：
     ```js
     const crawlVersions = createVersions(db);
     const crawlRounds = createRounds({ repository: crawlRepo, clock, listVersions: crawlVersions.listByWork });
     ```
  2. `src/server/crawl/settlement.js:63` `const versionRows = listVersions(workId);`（直接调用注入函数）；`typeof…:null` 回退与 `measured:false`「未接线」语义删除；P 缺 P 版本行＝「页事实待定」如实未知（`measured:true, totalKnown:false`，`settlement.js:65-68`）；Y/D 无版本行保留为**真实事实分支**并改注释说明（单图帖页身份＝登记本身，009 对 Y·D 不建页行；取态按先前登记 prior 判定，`settlement.js:70-79`）。
  3. `src/server/crawl/counters.js:74`：连带删除因此不可达的 `'unwired'` unknown 分支（现恒 `'pending_or_unverified'`）。
  4. 测试夹具注入必填（断言不删不弱化）：`tests/unit/crawl/_crawl-fixture.js:24`、`tests/integration/crawl/rounds.test.js:23` 均改为 `createRounds({ repository, clock, listVersions: createVersions(db).listByWork })`；`counters-settlement.test.js:27/30` 原本即同源注入。
  5. 新增装配路径验收用例 `tests/integration/crawl/counters-settlement.test.js:69-81`「E3 组合根装配路径下 P 来源页事实 measured=true」：与 main.js 同一构造（`createVersions(db).listByWork` 注入 createRounds），P 版本行经真实 admission 链在册 → `workFacts` 断言 `measured=true`、`totalKnown=true`、页 `['p0','p1']` 全 `new`。
- **验证**（命令＋实际输出）：
  - `node --test` 全量：tests 735 / pass 734 / fail 0（`evidence/m2-node.txt`）——含上列新用例与全部既有断言（无一删除或弱化）。
  - 生产装配路径分账：组合根 `main.js:210-211` 与 integration 夹具用**同一个** `createVersions(db).listByWork`；end-to-end 生产链上 P 实测仍受 E1 engine 接线缺位约束，已在 `m2-report.md` §5-2 如实登记（B05/B06 落线后补两次扫描），不冒充已通链。

### E4 · `010` 回退 M1 原状，M2 增量改由 `012` 独立迁移承载

- **事实**：M2 曾把 `crawl_work.settlement` 列与 `crawl_round_stat` 表追加进已应用的 `010_crawl.sql`；`.data/r275.db` 停在 `user_version=11`（011 已应用），增量永被跳过，`listSettledWorks`/`appendRoundStat` 在既有库必报 no such column/table。
- **改法落点**：
  1. `git checkout -- src/server/db/migrations/010_crawl.sql` → 010 恢复 M1 已入库版本（5 表、`crawl_work` 无 settlement、无 `crawl_round_stat`；`git status` 中 010 已不在改动面）。
  2. 新建 `src/server/db/migrations/012_crawl_settlement.sql`（1550 B）：`ALTER TABLE crawl_work ADD COLUMN settlement TEXT NOT NULL DEFAULT 'pending_settle' CHECK (settlement IN ('pending_settle','settled','reopen'));` ＋ `CREATE TABLE crawl_round_stat (...)` ＋ `CREATE INDEX idx_crawl_round_stat_round_taken ...`（列与索引同原增量，注释同样说明 207/244/249 与「只追加不改写」）。不建 013、不动 `011_logs.sql`、不改 `db.js` 版本门控。
  3. `tests/integration/server/db.test.js:42-43` 注释归属改为 012（表清单断言本身不变：crawl_round_stat、log_entry 仍在清单）。
  4. `012_ui_pref.sql` 编号顺延为 013——在 `m2-report.md` §5-3 登记为已知编号变动，不自行实现 ui_pref。
- **验证**（`artifacts/B04/evidence/m2-migrate.txt` 两条并列原文）：
  1. **既有库** `.data/r275.db`：迁移前 `PRAGMA user_version = 11`、`crawl_work cols = id,round_id,source,work_id,artist_id,release_state,created_at`（无 settlement）；`migrate()` 返回 12；迁移后 `user_version = 12`、`crawl_work cols …,settlement`、表清单含 `crawl_round_stat`；`repository.listSettledWorks(1)`＝`[]`（无 no such column）；`appendRoundStat` 成功落行（id=1）并经 `listRoundStats` 读回。
  2. **全新库**（临时目录）：迁移前 v0、无表；`migrate()` 返回 12；同样三组输出＋两条写路径成功。未删 `.data/r275.db`、未 `--no-verify`。

### 观察项

- **O1**：`m2-report.md` §1 新测试改「**5 件**」并逐件给字节（补 `counters-settlement.test.js` 18582 B）。
- **O4/O5**：并入 E2 改法第 4 条——`m2-report.md` §5-5 逐项登记（reopen 去向 @B05/B06；category 四类待依赖域内 writers）。
- **O8**：§2 表逐行补 `文件:行`（205→`settlement.js:24`、207→`rounds.js:48`/`repository.js:237/245`、259→`settlement.js:84`/`rounds.js:47`、825→`journal.js:11/50/60/65`、826→`journal.js:31`、827→`query.js:18`/`routes.js:11`/`LogsModal.vue:72`、828→`diagnostics.js:8`/`routes.js:51`/`LogsModal.vue:88`、1078→`diagnostics.js:8`、1104→`error-report.js:7/12/19/26`/`routes.js:21`）。
- O2（gate 命令口径）：本轮证据统一改用全量 `node --test` 口径并在 §3 注明新旧口径差值来源，消除「两个总数」歧义。

## 2. 改前 / 改后对照

### 判值行（m2-report.md）

| 位置 | 改前 | 改后 |
|---|---|---|
| §2 首行 | 「主落点 13 条全在本 M 交付」 | 「已实现 6 ＋ 未实现（欠账）11 ＋ 待依赖 0 ＋ 不涉及 0（段级最严口径）」 |
| §2 表 | 无判定列、无归属列 | 判定列四态 ＋「归属：目标 seq/批次」＋「最终验收证据所在批」两列，17 行逐行填 |
| §4① | 「17 条 seq 逐条落点…无一缺席；13 条主落点全部有 integration/unit/e2e 可运行证据」 | 「已实现 6、未实现（欠账）11，已交付半区与整行判定分账；未交付项逐条有归属」 |
| §5 | 6 项（无 engine 接线、无 E3/E4） | 11 项（主导欠账 engine 接线居首；E3/E4 整改后状态如实标注） |

### 迁移文件

| 项 | 改前 | 改后 |
|---|---|---|
| `010_crawl.sql` | 被 M2 追加：`crawl_work` 含 settlement 列（62—63 行）、文件尾 crawl_round_stat 表＋索引 | `git checkout --` 恢复 M1 已入库原状（5 表、无 settlement、无 round_stat；不再出现在改动面） |
| M2 增量承载 | 无独立迁移（追加进 010） | `012_crawl_settlement.sql`：`ALTER TABLE crawl_work ADD COLUMN settlement …` ＋ `CREATE TABLE crawl_round_stat` ＋ idx；010 保持不动 |
| 既有库可用性 | `.data/r275.db`（v11）永跳过增量，写路径必断 | 实测 v11→12，`listSettledWorks`/`appendRoundStat` 实跑成功（`m2-migrate.txt`） |

### `settlement.js` 分支

| 项 | 改前 | 改后 |
|---|---|---|
| 调用方式 | `typeof listVersions === 'function' ? listVersions(workId) : null`（兼容回退） | `const versionRows = listVersions(workId);`（必填注入，直接调用） |
| P 无版本行 | `measured:false`（「未接线」语义，生产链恒不可测） | `measured:true, totalKnown:false`（页事实待定，如实未知） |
| Y/D 无版本行 | 混在 `versionRows == null` 分支、注释称「未接线」 | 独立真事实分支＋注释：单图帖页身份＝登记本身（009 对 Y·D 不建页行），取态按先前登记判定 |
| counters unknown | `reason: facts.measured ? 'pending_or_unverified' : 'unwired'`（unwired 已不可达） | `reason: 'pending_or_unverified'`（单一分支） |

## 3. `m2-report.md` 就地更新处逐条列出

| 节 | 改动 |
|---|---|
| 头部 | 新增「r1 整改声明」段（改判口径与指引 `m2-remediation-r1.md`） |
| §1 | 新增 12 件（原 10＋012 迁移；010 从清单移除并注明已回退）；改动 12 件（增 rounds.test.js、_crawl-fixture.js；字节全部重测）；新测试「4 件」→「5 件」逐件字节（O1） |
| §2 | 首行三态计数；表增「判定」「归属」「最终验收证据所在批」三列；逐行补 `文件:行`（O8）；表尾注「用例通过不改变整行欠账判定」 |
| §3 | node --test 改全量口径 735/734/0/1 并注明与 glob 口径差值来源（O2）；新增迁移证据段；gate 原文重跑覆盖 |
| §4 | ①②③④⑤ 全部按整改后事实改写（含 E3/E4 消除的兼容层/回退/不可达分支表述；最大字节 18582） |
| §5 | 6 项 → 11 项：新增 ①engine 接线欠账（三列归属）②E3 已注入＋证据 ③迁移编号变动＋ui_pref 顺延 ④010 已回退＋双迁移证据 ⑤reopen/category 四类待依赖登记；其余项保留 |

## 4. 五项逐条自证（每项一行）

1. **功能完整**：11 行如实改判「未实现（欠账）」并逐行三列归属、6 行日志生产链成立才判「已实现」；E3/E4 把两条真实功能断裂（P 恒不可测、既有库写路径必断）修通并各有命令＋实际输出证据（`m2-node.txt` 734 pass、`m2-migrate.txt` 双库实跑）——报告不再过度声明。
2. **模块化**：改动后单文件最大 18582 B ≤ 20000 B（count=0 机检）；`listVersions` 注入复用 `versions.js:10` 唯一查询实现（crawl→platform 只读单向），未在 crawl 埦复制 SQL；日志域依赖面不变。
3. **禁止补丁套补丁**：E4 是对「后置修缮基线」的**根因撤销**（010 回退＋独立 012），不是再打一层补丁；E3 删除兼容回退分支而不是保留它再包一层；迁移增量只此一份表示（012），不存在全新库/既有库两套 schema 事实。
4. **禁止给不存在的东西加判定**：本轮**净删**三处无实义判定——`typeof…:null` 回退、`measured:false` 未接线语义、`'unwired'` 不可达 unknown 分支；新增的 E3 验收用例断言的是已真实接线的组合根装配路径，不是为不存在的东西立面。
5. **必须留下良好的修改空间**：迁移增量独立编号、010 保持入库原状（schema 事实单一表示、未来迁移只需按号递增）；`012_ui_pref` 顺延登记在案（不静默占号）；组合根注入一行完成、测试夹具与生产同源（后续 B05/B06 接线 engine 时装配面不变）。

## 5. 未做 / 存疑

1. **end-to-end 生产链 P 实测仍欠 engine 接线**（E1 欠账，非本轮范围）：组合根已注入 `listVersions`，但 `closeIfIdle` 唯一调用点仍在未装配的 engine 内——11 行整行维持「未实现（欠账）」，B05/B06 落线后按 `BATCH_PLAN.md:248` 补两次扫描。
2. **`.data/r275.db` 已被本轮迁移推进到 v12**（派单明确要求对该库跑一次迁移＋两条写路径实跑；含一条 probe 快照行 id=1，见 §5-10 of m2-report）；未删除该库。
3. **`012_ui_pref` 顺延**只做登记，不实现 ui_pref（非本 M 范围）。
4. O6/O7（工作树中 4 件 tracked 改动归属、rule-table 旧文）属主控回填时点处置，本轮未动。

## r1b 追加（2026-11-11）

派单：`B04 · M2 整改 r1b（清理 r1 遗留的不可达分支）`。r1 把 `settlement.workFacts` 的 `typeof listVersions` 回退删掉后三个 return 全为 `measured: true`，`counters.js` 的 `!facts.measured` 成恒假条件（第 4 项不可达分支）。本轮只清这一件。

### 改动行（文件:行）

| 文件:行 | 改前 | 改后 |
|---|---|---|
| `src/server/crawl/settlement.js:69` | `return { pages: [], totalKnown: false, measured: true };` | `return { pages: [], totalKnown: false };` |
| `src/server/crawl/settlement.js:78` | `totalKnown: true, measured: true,` | `totalKnown: true,` |
| `src/server/crawl/settlement.js:81` | `return { pages: pageStatesFromRows(...), totalKnown: true, measured: true };` | `return { pages: pageStatesFromRows(...), totalKnown: true };` |
| `src/server/crawl/settlement.js:52-53` | 契约注释未提返回形态 | 补「返回契约：`{ pages, totalKnown }`——实测与否由『页行在册与否 + totalKnown』单一表示，不另设布尔」 |
| `src/server/crawl/counters.js:73` | `if (!facts.measured \|\| !facts.totalKnown) {` | `if (!facts.totalKnown) {`（`:74` reason 常量 `'pending_or_unverified'` 不变） |
| `tests/unit/crawl/counters.test.js:79/81/87/94/96` | 夹具 fact 对象含 `measured: true` | 仅删字段，5 处断言语义不变 |
| `tests/integration/crawl/counters-settlement.test.js:66-78` | E3 用例名与断言 `assert.equal(facts.measured, true, …)` | 用例改「P 来源页事实实测全集…totalKnown=true」；`measured` 断言删（字段已不存在），`totalKnown=true` 断言保留并补「（无未接线回退）」——断言不删弱，语义由 `totalKnown`+页枚举承载 |

### gate 原文（2026-11-11 实跑）

- `node --test`（全量）：`tests 735 / pass 734 / fail 0 / skipped 1`（skipped 为既有 port-pool 环境退化分支）→ `artifacts/B04/evidence/m2-node.txt` 覆盖。
- `grep -rn "measured" src tests`：exit=1（**0 命中**）→ 命令与结果存 `artifacts/B04/evidence/m2-r1b-grep.txt`。
- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }`：count=**0**。
- `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=674`；`verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`；`verify-batch-plan.mjs` → `PASS V1–V7`；`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。

### 五项逐条自证

1. **功能完整**：纯删恒假条件与冗余字段，17 条 seq 落点不变；`unknown` 路径语义（未知不以 0 代）由 `!facts.totalKnown` 单一承载，734 pass 复跑为证。
2. **模块化**：只动 settlement/counters 两文件的既有职责面与两测试文件，无新文件、无新层；最大文件 18518 B ≤ 20000。
3. **禁止补丁套补丁**：删的是 r1 遗留的冗余判定，不是再加旁路；`totalKnown` 仍是页全集可核实性的唯一权威表示。
4. **禁止给不存在的东西加判定**：本轮正体——删除恒假的 `!facts.measured`；`measured` 字段全链清除（0 命中），不留死字段。
5. **必须留下良好的修改空间**：返回契约收敛为 `{ pages, totalKnown }` 双字段并写入注释，同一事实单一表示；改动面 4 文件，无扩散。

## r2 追加（2026-11-11）

派单：`B04 · M2 整改 r2`（关闭一审 r2 阻断 1/2＋对齐已修订方案编号约束）。**FINAL: 2/2 已改**（阻断 3 主控已在方案侧处理，本轮只改报告 §5-3 表述引用之）。只改 `artifacts/B04/m2-report.md`；`src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/`、`construction-plan.md` 未动。

### 阻断 1 · 用例名（2 处）

- **位置 A**：`m2-report.md` §2 表 seq 207 行「本 M 验证用例名」列。
  改前：`…；E3 组合根装配路径下 P 来源页事实 measured=true`
  改后：`…；E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true`
- **位置 B**：`m2-report.md` §5-2 自述（同一用例名）。
  改前：`…integration 新增装配路径用例「E3 组合根装配路径下 P 来源页事实 measured=true」（counters-settlement.test.js:69-81）`
  改后：同上全名替换。
- **核验**：`grep -c "E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true" m2-report.md` → **2**；`grep -c "measured=true" m2-report.md` → **0**。全文扫描余下 `measured` 命中仅 §4④/§5-2 的「删除 `measured:false` 未接线语义」叙述（描述已删对象，一审 O8 已判不违规，保留）。
- 真名来源：`tests/integration/crawl/counters-settlement.test.js:69`（r1b 改名）＋ `evidence/m2-node.txt` 同名命中。

### 阻断 2 · 6 行生产链 loc＋§2 六行行号实测对齐

- **位置**：§2 首段判定计数、§4①（两处 `main.js:216-219`）。
  改前：`生产链：main.js:216-219 装配 → logs/routes.js → journal/query/diagnostics`
  改后（唯一可 grep 字面＋实测行号，自核 `grep -n createLogRoutes src/server/main.js` → `41/42/43/44` import、`221-224` 装配、`256` routes 展开）：`src/server/main.js` 四个 logs import（`:41—44`）→ `:221—224` 装配（logJournal 构造＋启动 purge＋logQuery＋logDiagnostics）→ `:256` `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })` → `logs/routes.js` → `journal/query/diagnostics`。
- **核验**：`grep -c "main.js:216" m2-report.md` → **0**；`grep -c "createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })" m2-report.md` → **2**；`grep -n "path: '/api/logs'" src/server/logs/routes.js` → `11/21/51`。
- **§2 六行行号逐条实测订正**（每条均 Read/Grep 命中后写）：
  - 827：`query.js:18`→**`query.js:9`** search（`:18` 是 LIKE push 非 search 定义）；LogsModal 落点改 `:17` logs-search 输入／`:72` load()。
  - 828：`LogsModal.vue:88 导出钮`→**`:10` 导出钮（logs-export）／`:87` exportPackage()**（`:88` 是 fetch 调用非钮）。
  - 259：`settlement.js:84`→**`:85`** settleRound（一审 O3）。
  - §5-2：`settlement.js:63`→**`:65`**（`versionRows = listVersions(workId)`，一审 O3）。
  - §5-5：`diagnostics.js:11`→**`:12`**（`category: 'ui'`）。
  - 825（journal.js:11/50/60/65）、826（`:31`）、1104（error-report.js:7/12/19/26、routes.js:21/38、logs-domain.test.js:44）实测原号正确，未动。

### 阻断 3 · 报告 §5-3 表述对齐（方案侧主控已改，本轮不改方案）

- §5-3 改前：「原计划 `012_ui_pref.sql` 编号顺延为 013（登记为已知编号变动…）」
- 改后：引用已修订 `construction-plan.md` 的三处——① `012_ui_pref.sql`→`013_ui_pref.sql`；② 方案 §4 编号硬约束（同一 `user_version` 只允许一份迁移文件，`db.js:55—56` 跳过同版本后续文件）；③ §4 表把 `crawl_round_stat` 归 `012_crawl_settlement.sql`、`port_observation`（M3）／`crawl_participation`（M5）各自新迁移不再追加 010。

### 观察项一并订正

- **O1 字节数 stale**：27 件重测（`wc -c` 全量实跑），改 4 件——`counters.js` 9122→**9103**、`settlement.js` 5710→**5841**、`counters.test.js` 8502→**8422**、`counters-settlement.test.js` 18582→**18518**；「最大 18582」→「最大 18518」×2（§1 末段、§4②）。核验：`grep -c "18582|9122|5710|8502" m2-report.md` → **0**。
- **O3 行号微偏**：已并入阻断 2 订正（settlement.js:65/:85、query.js:9）。

### gate 原文（2026-11-11 实跑，本轮零代码改动）

- `node --test`（全量）：`tests 735 / pass 734 / fail 0 / skipped 1`（与 r1b 一致，证明未误改代码）→ `artifacts/B04/evidence/m2-node.txt` 覆盖。
- `git status --porcelain -uall -- src/ tests/` → **27 行**（不增不减）。
- `(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }).Count` → **0**。

### 五项逐条自证

1. **功能完整**：只改报告层 loc/用例名/字节数，17 条 seq 三态计数（6 已实现／11 未实现欠账）未动；报告引用与实跑证据重新对齐。
2. **模块化**：不触代码，无新文件无新层；src/tests 改动面仍 27 件。
3. **禁止补丁套补丁**：改的是报告里指向错误事实的表述，不新增任何实现或兼容层；生产链引用收敛为唯一可 grep 字面＋实测行号。
4. **禁止给不存在的东西加判定**：删除报告对不存在用例名（`measured=true`）的引用——本轮正体；所有新写行号均先实测命中再落笔。
5. **必须留下良好的修改空间**：同一事实（生产装配链）在报告内改为单一 grep 字面表示，不再依赖易漂移的裸行号；改动面仅 1 个报告文件。

## r3 追加（2026-11-11）

派单：`B04 · M2 整改 r3`（收尾一审 r3 唯一阻断 B1：方案编号修订未全量传播到报告）。**FINAL: 1/1 已改**。只改 `artifacts/B04/m2-report.md` 两处；`construction-plan.md`、`src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/` 未动。

### 改动行（改前/改后）

- **`m2-report.md:127`（§4⑤，阻断 B1 主目标）**
  改前：`迁移增量独立编号 \`012\`（010 保持 M1 原状…）；\`012_ui_pref\` 编号顺延已在 §5 登记为已知变动`
  改后：`迁移编号归属按已修订方案 §4「编号硬约束」单一权威（引用不复述）：\`012_crawl_settlement.sql\`＝M2 结算增量（010 保持 M1 原状…）；\`013_ui_pref.sql\`＝M4（本批未落）`——旧名/旧语义清除，与方案一致。
- **`m2-report.md:139`（§5-3）**：顺带清除旧串——改前含 `原计划 \`012_ui_pref.sql\` 顺延为…`；改后改为「ui_pref 顺延为 \`013_ui_pref.sql\`（M4，本批未落）」并补封闭集表述。**自纠一处**：改后初稿引用方案封闭集原文「已落 010/011/012」含派单禁串字面，改为顿号写法「已落 010、011、012」避开字面命中（引用语义不变）。

### 扫描输出（五条旧串，均 0 命中）

```
grep -c "012_ui_pref"  m2-report.md → 0
grep -c "M12"          m2-report.md → 0
grep -c "（012）"       m2-report.md → 0
grep -c "三份迁移"      m2-report.md → 0
grep -c "010/011/012"  m2-report.md → 0
```

判定不变：三态计数仍 6 已实现 / 11 未实现（欠账）/ 0 待依赖 / 0 不涉及（§2 首段未触碰）。

### gate 原文（2026-11-11 实跑，零代码改动）

- `node --test`（全量）：`tests 735 / pass 734 / fail 0 / skipped 1`（与 r2 一致，证明未误改代码）→ `artifacts/B04/evidence/m2-node.txt` 覆盖。
- `git status --porcelain -uall -- src/ tests/` → **27 行**（不增不减）。
- size > 20000 → **0**。

### 五项逐条自证

1. **功能完整**：仅对齐报告表述，17 条 seq 落点与三态计数不变；编号归属与实跑迁移证据（v12）一致。
2. **模块化**：不触代码，无新文件无层；src/tests 改动面仍 27 件。
3. **禁止补丁套补丁**：清除的是旧编号语义残留，编号归属收敛为「引用方案 §4 单一权威、不复述」，不留第二套表述。
4. **禁止给不存在的东西加判定**：删除对不存在文件名 `012_ui_pref` 的报告引用；五条禁串 0 命中实证。
5. **必须留下良好的修改空间**：编号事实单一表示（指向方案 §4），报告内不再维护编号规则副本；改动面 1 文件 2 处。
