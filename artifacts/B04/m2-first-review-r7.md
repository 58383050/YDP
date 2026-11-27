FINAL: PASS/0

# B04 · M2 一审 r7（整改 r5 后复审：R2-B1／R2-B2／R2-B3）

对象＝当前未提交工作树（候选＝整改 r5 后的代码＋主控对方案的修订）。范围＝二审 `artifacts/B04/m2-second-review-r2.md`（**FINAL: FAIL/3**）三条阻断的整改复审，并按派单 §2 五项必核项全文重核。判据＝`AGENTS.md` 顶部「项目最高要求」五项原文与规则原件，**不是报告自洽**；不重问已 Locked 的 G；证据指向不存在的用例名／行号按阻断计。

**结论：`PASS/0`。** R2-B1／R2-B2／R2-B3 三条阻断全部关闭；未发现新增阻断；r5／r6 的 `PASS/0` 未回退；17 行判定维持 **5 已实现／12 未实现（欠账）／0 待依赖／0 不涉及**，判定表**未被放宽**。

**只读纪律**：本轮只新建本报告一个文件，未改动工作区任何其它文件。本报告所引具名用例／行号均经本轮实读或实跑命中日志，未发现指向不存在的用例名或行号。所有数字均为本轮命令实际输出，不以报告内数字冒充实跑。

---

## 1. 判据（五项原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 2. 派单 §2 必核项逐条（事实｜违反五项哪一项｜整改落点｜独立复核）

### 2.1 必核项 1 — R2-B1 两形态两真路径 0 命中、13 类未泄漏、断言未放宽

**事实与整改落点**（`文件:行`）：

| 落点 | 内容 |
|---|---|
| `src/server/logs/journal.js:15` | `SENSITIVE_KEY` 原枚举缺 `api_key`／`apiKey` → 补 `api[-_]?key`（覆盖 `api_key`／`apiKey`／`APIKEY`／`api-key`） |
| `src/server/logs/journal.js:28—30` | 键值值 token `[^\s;,]+` → `(?:"[^"]*"|[^\s;,]+)`，引号串在前（先长后短），带空格引号密码整段遮蔽；与同文件 `:27` Cookie 规则同款写法 |
| `src/server/logs/journal.js:43`/`:51`/`:62—70` | **未改**：`redact()`、对象键替换、`append` 脱敏入口 |
| `tests/unit/logs/journal.test.js:151—183` | 新增 `826 R2-B1` 用例（4 种 api-key 变体＋`P1`/`P2` 落库 0 残留，`redact()` 纯函数 deepEqual，既有短式仍遮蔽） |
| `tests/integration/logs/logs-domain.test.js:147—179` | `826 反例（E1/R2-B1）`：真路径 1 `rows(db)` 查库、真路径 2 `POST /api/logs/export`，14 标记逐条 0 命中 |

**独立复核（自构造样本，不只信整改报告）**。`node --input-type=module -e` 直接调 `redact()`，覆盖二审 r2 `:113—115` 列举的 **13 类形态**（multi-cookie／basic／digest／ntlm／bearer／proxy-header／proxy-auth／token／password／api-key／url／quoted-cookie／www-digest）＋ R2-B1 两形态＋结构化键，用不碰撞的特征标记（并按 r6 单字母假阳性教训：对 `P1`/`P2` 用「整段 `P1 P2` 缺席 + `password: [redacted]` 锚定 + 独立特征 `R7_QPA/R7_QPB`」三重判定，不用裸 `includes` 代替值语境）：

```
PROBE_A_direct: markers=24 FAIL=0
sample_out="task=42 抓取完成\nCookie: [redacted]\nAuthorization: [redacted]\nAuthorization: [redacted]\nAuthorization: [redacted]\nAuthorization: [redacted]\nProxy-Authorization: [redacted]\nproxy_auth: [redacted]\ntoken: [redacted]\npassword: [redacted]\napi_key: [redacted]\nhttps://[redacted]@host.example/x\nCookie: [redacted]\nWWW-Authenticate: [redacted]\ntask=42 password: [redacted]\ntask=43 password: [redacted]"
struct_out={"api_key":"[redacted]","apiKey":"[redacted]","APIKEY":"[redacted]","api-key":"[redacted]","keep":"R7_DETAIL_KEEP"}
```

（13 类形态 + 两形态共 24 标记 0 残留；`task=42 抓取完成`／`task=43` 826-1 非敏感上下文逐字保留；4 种 api-key 变体对象键整体 `[redacted]`；`redact(out)===out` 幂等；既有 `password=hunter2 token=eyJhbGci` 短式仍遮蔽。）

**两条真路径独立探针**（真 SQLite 文件库 `fs.mkdtempSync` + 真 HTTP 服务 + 真实装配 `createJournal/createLogQuery/createDiagnostics/createLogRoutes`，非 mock；带 `:memory:` 回退以防沙箱）：

```
DB_MODE=file
PROBE_B_two_real_paths: httpStatus=200 entries=1 markers=28 appendLeaks=[] exportLeaks=[] FAIL=0
```

`appendLeaks=[]`（落库）、`exportLeaks=[]`（`exportPackage` 导出）＝二审 r2 `:35—36` 复现的两处真实泄漏（`M2R2_STRUCT_APIKEY`、`M2R2_PASS_B`）在两条真路径同时归零。

**唯一实现与条数**（[8]/[9] 实际输出）：

```
=== [8] journal.js SENSITIVE_PATTERNS array entries (want 5) ===
20:  [/bearer\s+\S+/gi, 'bearer [redacted]'],
24:  [/((?:proxy[-_]?|www[-_]?)?authorization|proxy[-_]?auth|www[-_]?authenticate)\s*[:=][^\r\n]*/gi, '$1: [redacted]'],
27:  [/(cookie|set-cookie)\s*[:=]\s*(?:"[^"]*"|[^\s;])+(?:\s*;\s*(?:"[^"]*"|[^\s;])+)*/gi, '$1: [redacted]'],
30:  [/(password|passwd|secret|token|api[-_]?key|access[-_]?token)\s*[:=]\s*(?:"[^"]*"|[^\s;,]+)/gi, '$1: [redacted]'],
32:  [/\b(https?:\/\/)[^\s/@]+:[^\s/@]+@/gi, '$1[redacted]@'],
=== [9] redact single-source over src/server ===
src/server/logs/journal.js
```

`SENSITIVE_PATTERNS` 仍 **5 条**；全 `src/server` 仅 `journal.js` 持有 `SENSITIVE_PATTERNS/SENSITIVE_KEY/redactText`（`diagnostics.js:13` 复用 `journal.redact(row)`），无第二套脱敏、无覆写、无旁路。既有 13 类／E1／O1 断言未删未放宽（`:51`/`:90`/`:113`/`:120`/`:128`/`:135` 用例俱在，且 PROBE_A 复跑通过）。

**必核项 1 结论：成立，无阻断。**

### 2.2 必核项 2 — R2-B2 删除是否删净 + 关键判断（事实载体）+ 199 判定

**删净度**（[1]/[3]/[6] 实际输出）：

```
=== [1] R2-B2 deletion: validDetails/validDetailCount/pFacts/sources.P.valid in src+tests (want 0) ===
0
=== [3] counters.js: 199 / validDetail / pFacts residue ===
1:// 统计口径（seq 197/198/199/200/210/248/320/435 主落点 C、136/137/138 服务半区；方案 §8.5）。
12:// 197/199 去重口径：检查数按不同作品 ID 去重（同 ID 重试/恢复/再次遇到只计 1）。
```

`validDetails`／`validDetailCount`／`pFacts`／`sources.P.valid` 在 `src`+`tests` **0 命中**（[1]）。`counters.js` 全文 167 行实读：`checkedStat:14`／`retainedCount:22`／`createCounters:28`／`metricsFor:33`／`roundMetrics:92`／`roundSnapshot:117`／`batchMetrics:141` 全部保留且行为不变，**无空函数、无注释掉的代码、无空壳、无不可达分支**；`:1`/`:12` 两处仅注释措辞提及 199（见 §3.3 观察项 1，明确非阻断）。`tests/unit/crawl/counters.test.js:1—5` 头注释改「seq 197/198/200/205」并加 199 欠账去向说明、import 收窄为 `{ checkedStat, retainedCount }:11`；`tests/integration/crawl/counters-settlement.test.js:116—143` 259 用例保留全部断言（checked===2／newPages===null／sources.P.newPages===5／unknown 清单／workCounts null），仅删 `validDetails` 断言。`counters-settlement.test.js` 无 `validDetails` 残留。

**关键判断：是否存在「本轮联网取得」事实载体而施工方误删？→ 不存在，删除成立，不计阻断。** 四段独立查证：

- **[2] 迁移层 0 命中**：
  ```
  === [2] migrations: 本轮联网取得 fact columns (want 0) ===
  0
  ```
  `src/server/db/migrations/*` 实读：`009_platform.sql:36` `work_version.created_at` 是唯一时间列（只在内容变化时出新版本行）；`:44` `work_meta.updated_at`；`010_crawl.sql:57` `crawl_work.created_at` 是轮次登记时间；`012_crawl_settlement.sql:16—21` `crawl_round_stat` 仅 `taken_at`+`snapshot_json`。全无「本轮是否联网、何时取得」列。
- **[4] `admission.js` 两个 `revisited` 返回点都是纯 `return`，不落行**：
  ```
  142:          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
  147:        const versionIds = insertVersionRows(existing.work_id, existing.id, record, now, prior);
  149:          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
  220:  function insertVersionRows(workId, workSourceId, record, now, prior = []) {
  ```
  `:142`（内容未变）与 `:149`（`insertVersionRows` 零插行）两处 `revisited` 前无 INSERT、无版本行、无访问行；`insertVersionRows:220` 只在 `versioned`／`independent` 内容变化路径调用。
- **[5] `work_meta.updated_at` 只由标签写入触发，且元信息模块无生产读者**：
  ```
  src/server/platform/works/metadata.js:11:export function createMetadata(db, ...)
  src/server/platform/works/metadata.js:20:  function applyVisit({ workId, source, tags, now: at }) {
  src/server/platform/works/metadata.js:26:        updated_at: at ?? now(),
  src/server/platform/works/metadata.js:29:        `INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES ...
  src/server/platform/works/metadata.js:40:  function applyTagsFromVisit({ workId, source, tags }) {
  src/server/platform/works/metadata.js:53:    applyVisit({ workId, source, tags });
  src/server/platform/works/metadata.js:57:  return { applyVisit, applyTagsFromVisit };
  ```
  唯一写者 `applyVisit:20`（`:26/:29—32`），唯一调用方 `applyTagsFromVisit:53`（标签写入触发），非「联网取得详情」触发。`verify-readers.mjs` 本轮实跑另证 `createMetadata.applyVisit`／`createMetadata.applyTagsFromVisit` 为 **TEST_ONLY（src=0）**，`src/` 内无外部生产读者。
- **[F]/[G]/[H]/[I] 反候选（唯一可能被误认的替代事实，已排除）**：`gates.submitCandidate` → `repository.recordWork` 写 `crawl_work.created_at`（`repository.js:176`），`engine.js:33` 在一次成功 `fetchRecordsFor` 后调 `admitSourceRecord`，理论上「有没有本轮登记行」可作代理。但：
  ```
  === [F] submitCandidate callers (engine 是否唯一入口) ===
  src/server/crawl/engine.js:41:    gates.submitCandidate({
  src/server/crawl/gates.js:12:    submitCandidate(...)...
  tests/integration/crawl/counters-settlement.test.js:50/53/106 (测试)
  tests/unit/crawl/gates.test.js:7 (测试)
  === [I] backfill.js 是否写 crawl_work / 记录联网取得时间 ===
  9:export function createBackfill(db, { now = Date.now } = {}) {
  15:    const records = await fetchRecords(platform);
  16:    const results = records.map((record) => admission.admitSourceRecord(record, { now: now() }));
  57:  async function fetchIllustRecords(...)
  78:  async function fetchAccountRecords(...)
  ```
  `submitCandidate` 生产唯一入口是 `engine.js:41`；`createEngine.executeTask` 本轮 `verify-readers.mjs` 实跑为 **TEST_ONLY（src=0）**，engine 无生产调用方（`m2-report.md §5-1`）。`backfill.js` 虽是真实网络层（`fetchRecords`），但只调 `admitSourceRecord`、不写 `crawl_work`、不记任何「取得时间」。而 `crawl_work.created_at` 是 197/198/200/210/248 已在用的**轮次登记时间**——复用它作 199 的「本轮联网取得」会是同一事实的第二处表示（违反第 5 项），且重新依赖二审 r2 已否定的「是否出新行」代理。故它不是可用事实载体。

**结论**：现行工程无任何「本轮联网成功取得并验证有效」的事实载体（迁移列／`revisited`／`work_meta.updated_at`／`crawl_work.created_at` 四路皆不成立），按第 4 项与派单「不得伪造新版本行／改写旧行时间戳补数」，**不存在可按 (A) 实现的真实事实**，施工方走 (B) 删除冒充产出**正确**，不属于「误删」。按派单「若认定存在可用事实而施工方误删，按阻断计并给出 `文件:行`」——本轮认定**不存在**，故**不产生阻断**。

**199 行判定**：`m2-report.md:68` 仍为「**未实现（欠账）**」，理由改「**缺本轮联网取得事实载体**：`work_version.created_at` 只在内容变化时出新行，`admission.js:141—143` 的 `revisited` 不落任何行，`work_meta.updated_at` 只由标签写入触发；需抓取侧写入本轮取得事实（去向 @B05/B06）」；`:84` 注、`m2-report.md §5-1`、`:19` r5 声明、`tests/unit/crawl/counters.test.js:4—5` 四处一致登记，不在多处重复表示。理由指向「缺本轮联网取得事实载体 + @B05/B06」成立。

**必核项 2 结论：成立，无阻断。**

### 2.3 必核项 3 — R2-B3 三处修订与 `db.js:43—64`／§4 分配表逐字一致、无口径混同

**三处修订**（实读＋[7] 实际输出）：

| 位置 | 二审 r2 问题 | 当前内容 | 与源码/分配表比对 |
|---|---|---|---|
| `construction-plan.md:16` | 仍写「4 份迁移」 | 「＋ **6 份迁移（010—015，分配见 §4）**」 | 与 `:69`「010—015 六份迁移」、`:138`「已落 010/011/012；013/014/015 按 §4 显式分配表预留」、§4 表 `:146—148` 一致 ✓ |
| `construction-plan.md:150` | 伪造 `db.js:49 current = MAX(version)`，混淆 `current`／目录最大号／逐份写入版本 | 改为引用 `db.js:43—64` `migrate()` 四步：①`:44` `const current = getUserVersion(db)` 读库 `user_version`；②`:45—49` 扫目录、`:49` `maxVersion`＝**文件名最大号**；③`:51—53` `current > maxVersion` 才 fail-fast；④`:54—61` 逐份应用、`:56` `if (version <= current) continue`、`:60` 每份 `PRAGMA user_version = ${version}` → `user_version` 恒等于**已应用的最大号** | 与 [D] `src/server/db.js` 实际输出逐字对应：`44 const current = getUserVersion(db)`／`49 const maxVersion = files.length ? Number(files[files.length - 1].slice(0,3)) : 0`／`51 if (current > maxVersion)`／`56 if (version <= current) continue`／`60 db.exec(\`PRAGMA user_version = ${version}\`)` ✓ |
| `construction-plan.md:239` | 仍把参与表／端口观测等统一指向「sqlite 010/011」 | 「sqlite（**迁移归属见 §4 分配表**：010 轮次·任务·事件·候选·重扫队列、011 日志、012 结算状态·轮次快照、013 端口观测（M3）、015 参与表（M5）；不在此重复列举）」 | 指向 §4 权威分配表（`:140/:142—148/:160/:162/:165`），无「sqlite 010/011」✓ |

**伪造/旧口径残留**（[A]/[B]/[C] 实际输出）：

```
=== [A] forged / stale literals (want 0 hits) ===
0 hits
=== [B] 取当前最大号 appears only as repealed old rule ===
150:...原「新增迁移一律取当前最大号 + 1」规则作废——它与本表冲突时以本表为准...
=== [C] maxVersion / user_version / 目录最大号 / 逐份 表述分布 ===
140:...同一 `user_version` 只能有一份迁移文件...（`:51` 的 fail-fast 不触发，故障静默）...
150:（四步，current / maxVersion=文件名最大号 / 逐份 / 已应用的最大号 口径分明）
=== [E] §4 分配表 ===
146:| 013 | `013_port_observation.sql` | M3（端口观测表） |
147:| 014 | `014_ui_pref.sql` | M4（UI 偏好） |
148:| 015 | `015_crawl_participation.sql` | M5（成果页参与表） |
```

`MAX(version)`／`current = MAX`／`4 份迁移`／`sqlite 010/011`／`M12`／`014_crawl_participation`／`015_ui_pref`／`取届时最大号` **0 命中**（[A]）；伪造字面 `db.js:49 current = MAX(version)` 已删除。`取当前最大号` 只在 `:150` 出现且完整句为「原…规则**作废**」（被显式废止的旧规则引用，非现行口径，见 §3.3 观察项 2）。`[C]` 全仓仅 `:140`、`:150` 两处涉及这三个概念，且 `:150` 明确把 `current`（库内 `user_version`）、`maxVersion`（文件名最大号）、逐份 `PRAGMA user_version = version`（已应用的最大号）**三者区分**，无「混为一谈」表述。§4 分配表 013=M3／014=M4／015=M5 与 `m2-report.md:19/:140`、`:152` 一致，且与 `db.js:56` 静默跳过语义自洽（后落地低号被跳过）。

**必核项 3 结论：成立，无阻断。**

### 2.4 必核项 4 — 判定表是否被放宽（独立判 826／828／1078 与 5／12 计数）

**独立判：826／828／1078 为「已实现」，不是「未实现（欠账）」。** 理由（不依赖报告自述，以本轮证据链为准）：

1. **判定口径**：`ledger/BATCH_PLAN.md:218`（分支 D 乙）要求正向行为有「入口→…→承载符号」**生产调用链**，「只有规格函数 + 单测而无生产调用方，不算乙成立」；`:217`（甲）为否定/保留型；`:247` 段级最严。
2. **826/828/1078 的生产链真实存在**（[10] 实际输出）：
   ```
   41:import { createJournal } from './logs/journal.js';
   42:import { createLogQuery } from './logs/query.js';
   43:import { createDiagnostics } from './logs/diagnostics.js';
   44:import { createLogRoutes } from './logs/routes.js';
   221:const logJournal = createJournal({ db, clock });
   222:logJournal.purge({ now: clock() });
   223:const logQuery = createLogQuery({ db, clock });
   224:const logDiagnostics = createDiagnostics({ journal: logJournal, query: logQuery, clock });
   256:  ...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics }),
   ```
   → `logs/routes.js`（`:11` GET／`:21` POST ui／`:51—55` POST export）→ `journal.js`／`query.js`／`diagnostics.js`。这是乙段要求的真实装配链，且 `diagnostics.js:13` 导出复用 `journal.redact(row)`，1078 跟随 828 无单独实现（`m2-report.md:81`、rule-table 原文）。
3. **与 11 条统计欠账行的区别**：197/198/199/200/205/207/210/248/259/320/435 的缺位正是「engine 未接线、聚合器零读者」——本轮 `verify-readers.mjs` 实跑 `createEngine.executeTask`／`createCounters.roundMetrics`／`createCounters.batchMetrics` 均为 **TEST_ONLY（src=0）**，无生产链，故欠账。826/828/1078 **不在此列**，其装配链已落 `main.js:256`。1104 另因四类 writer 缺位保持欠账（`m2-report.md:82`），不与本项相混。
4. **二审 r2 `:200—205` 提议收紧的唯一理由是 R2-B1 泄漏**（826「R2-B1」、828/1078「导出仍可包含 R2-B1 的原始凭据」）。该理由现已被根因消除：PROBE_B 两反例在落库＋导出两条真路径 `appendLeaks=[]`/`exportLeaks=[]`；修法是 `journal.js:15` 补 `api[-_]?key`（结构化键经 `redact():51` 对象键整体替换）与 `:30` 值 token 改引号串优先（带空格引号密码整段遮蔽），**不是**把新样本加进白名单、**不是**新增第二套脱敏、**不是**新增测试旁路、`SENSITIVE_PATTERNS` 仍 5 条。
5. **正面回应二审原则「不能用已列举样本通过替代整条义务成立」**（r2 `:41`、`:205`）：本轮不是「样本扩充通过」，而是由①唯一实现内根因修正 ②13 类既有形态 PROBE_A 零回归 ③826-1 非敏感上下文逐字保留 ④幂等 ⑤[9] 单一实现 ⑥落库＋导出两条真路径 0 命中 ⑦`main.js` 真实生产链，共同支撑**整条义务**（826 message+detail 脱敏、828 导出脱敏、1078 跟随 828）成立；可运行证据是「生产链 + 唯一实现 + 命令实际输出」，非列举样本代偿。

**计数核验**：`m2-report.md:62` 与 `:66—82` 17 行逐行数——已实现 5（825／826／827／828／1078）、未实现欠账 12（197／198／199／200／205／207／210／248／259／320／435／1104）、待依赖 0、不涉及 0。r5/r6 已是 5/12/0/0；本轮**未把任何欠账行提升为已实现**（无凑数放宽），826/828/1078 维持原判并**换新证据**（`journal.test.js:151`、`logs-domain.test.js:147`、本轮 PROBE_B），199 换新理由。二审 r2 的 **2 已实现／15 欠账是「收紧」（下调）而非恢复更严基线**，其触发条件（R2-B1 泄漏）已消除，故**不采纳**。

**必核项 4 结论：判定表未被放宽；5 已实现／12 欠账计数仍成立；826/828/1078 独立判「已实现」。**

### 2.5 必核项 5 — 独立复跑（实际输出，见 §5 全文）

七门全部本轮实跑、退出码 0，无环境限制阻碍：`node --test` 741/740/0（`826 R2-B1` 用例在日志 `:628`）、`>20000 B` count=0、四校验器 PASS、Playwright 3 passed。详见 §5。

---

## 3. 单列

### 3.1 R2-B1／R2-B2／R2-B3 是否关闭

| 阻断 | 事实（二审 r2 原文） | 违反五项哪一项 | 整改落点（文件） | 独立复核 | 关闭 |
|---|---|---|---|---|---|
| **R2-B1** | `:23—41` 13 类全通过但两反例经真实 `append`／`exportPackage` 泄漏 `M2R2_STRUCT_APIKEY`、`M2R2_PASS_B` | 第 1 项（GM-165 禁止日志含敏感凭据） | `journal.js:15` 补 `api[-_]?key`、`:30` 值 token 引号串优先；`journal.test.js:151—183` 新增用例；`logs-domain.test.js:147—179` 两真路径 14 标记 0 命中 | PROBE_A 24 标记 0 残留、PROBE_B `appendLeaks=[]`/`exportLeaks=[]`、13 类零回归、5 模式不变、单一实现 | **已关闭** |
| **R2-B2** | `:43—66` `validDetailCount` 以「新版本行」冒充「本轮联网取得」，`revisited` 且内容未变时计 0 | 第 1 项（199 不能把错误计算当合格交付） | 删 `validDetailCount`／`pFacts`／`sources.P.validDetails`；删 4 个 199 冒充用例与 259 内 `validDetails` 断言；`counters.test.js:4—5`、`m2-report.md:68/:84/:150` 登记欠账＋`@B05/B06` | [1] 0 命中；无空函数/注释残骸；四段查证＋[F]/[I] 反候选排除 ⇒ 无可用事实载体，删除成立；199 仍欠账且理由指向缺载体＋@B05/B06 | **已关闭** |
| **R2-B3** | `:68—95` `:150` 伪造 `db.js:49 current = MAX(version)`；`:16`「4 份」vs 六份；`:239`「sqlite 010/011」 | 第 1 项证据准确性＋第 5 项事实一致性 | `construction-plan.md:16`（6 份）、`:150`（引用 `db.js:44/:45—49/:51—53/:54—61/:56/:60` 真实链，删伪造字面）、`:239`（指向 §4 分配表） | [7]/[D]/[E] 逐字一致；[A] 旧字面 0 命中；[C] 三概念口径分明无混同；§4 013/014/015 分配一致 | **已关闭** |

### 3.2 是否重新破坏 r5／r6 的 `PASS/0`

**未破坏。** 逐项：

- **r6 唯一残留 O1** 两形态（多参数 Digest 的 `nonce/response`、引号含空格 Cookie 值段）在 PROBE_A 以 `R7_NONCE`／`R7_RESP`／`R7_QC_A..D` 再验 **0 命中**，O1 未回退。
- **E1—E6 关闭状态**：13 类列举形态 PROBE_A 全 0 命中、断言未放宽；E2（`pagehide`／`keepalive`）、E3（查询/导出同窗）、E6（`metricsFor` 单一表示）在 `node --test` 741/740/0 全绿；`m2-report.md:17/:19` r4/r5 声明未回退。
- **17 行判定**：5/12/0/0 未变；无欠账行被提升、无已实现行被无据收紧。
- **gate**：`741/740/0/1` 与 r5 整改后基线一致；`>20000 B` count=0；四校验器 PASS；Playwright 3 passed；`verify-readers` ZERO_READER 0。
- **改动面**：`git status --porcelain -uall -- src tests` = **27 件**（12 M + 15 ??），与 r5/r6 一致；`ledger/` 状态为空；`src/server/db/migrations/010_crawl.sql` 与 HEAD 逐字节一致（本轮 `sha256sum` = `b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c`，同二审 r2 `:292`）；迁移目录仅 `001`—`012`，无新增迁移文件；无第二套脱敏、无覆写／旁路／兼容层、无后置修缮基线。

### 3.3 观察项（明确非阻断）

1. `src/server/crawl/counters.js:1`／`:12` 注释仍提及 seq 199（模块历史范围标注 + `checkedStat` 去重口径说明）。属措辞陈旧，**非**空函数、注释掉的代码、不可达分支或无调用方公开面；199 的权威欠账登记在 `m2-report.md:68`／`:84` 与 `tests/unit/crawl/counters.test.js:4—5`，二者一致。第 4 项射程是「判定／校验／公开面／回退」，注释措辞不落入其中；不改判定、不改计数、不重复表示事实。**非阻断。**
2. `construction-plan.md:150` 含「取当前最大号」字样，完整句为「原『新增迁移一律取当前最大号 + 1』规则**作废**」——是被显式废止的旧规则引用，非现行口径；伪造字面 `db.js:49 current = MAX(version)` 已删（[A] 0 命中）。**非阻断。**
3. 沿用二审 r2 观察项 1/2：`m2-report.md:80` 导出端点锚 `routes.js:51`（路由对象起始）与当前 `routes.js:53`（`path` 字面）／`:54`（handler）轻微行号漂移，具名路径与处理器真实存在（`routes.js:51—55` 实读），非虚构用例；共享文件行号与唯一字面混写留待 §6.1 回填统一。**非阻断。**

### 3.4 环境限制（单列，不计入产品阻断）

**本轮无需单列的环境限制**：`fs.mkdtempSync` 可用（PROBE_B `DB_MODE=file`），`node --test` 全量 **741/740/0 fail、退出码 0、无 `EPERM: mkdtemp`**，Playwright **实际执行 3 passed**。二审 r2 `:241—244` 的 `EPERM: operation not permitted, mkdtemp` 与 `:283`「Playwright 未执行」在本轮沙箱均不成立，故不计入产品阻断数（0），也未以报告内数字冒充实跑。若后续环境退化为只读沙箱，按派单仍须「未执行」如实登记、不计阻断。

---

## 4. 五项逐条表态

| 项 | 判定 | 依据（本轮实跑／实读） |
|---|---|---|
| **1 功能完整** | **PASS** | R2-B1 两反例在落库＋导出两条真路径 0 命中（PROBE_A/PROBE_B）、13 类零回归、826-1 上下文保留；R2-B2 删除冒充产出后 199 如实欠账且有归属 `@B05/B06`，未丢 seq 覆盖；R2-B3 三处修订与 `db.js:43—64`／§4 分配表逐字一致、伪造字面清除；`node --test` 741/740/0、Playwright 3 passed、四校验器 PASS |
| **2 模块化** | **PASS** | `(Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000).Count` = **0**；改动面 27 件全部 ≤ 20000 B（最大 `counters-settlement.test.js` 18893 B）；脱敏/统计可脱离 UI 单测（`journal.test.js:151`、`counters.test.js`）；依赖单向、领域可 `{db}` 直注入 |
| **3 禁止补丁套补丁** | **PASS** | R2-B1 修法落回 `journal.js` **唯一**实现（一条正则补枚举、一条模式改值 token，仍 5 条），`diagnostics.js:13` 复用 `journal.redact`；R2-B2 删除冒充产出而非叠加补丁；[9] 全 `src/server` 只 `journal.js` 持有脱敏实现；无新增迁移文件、无覆写/旁路/兼容层、无后置修缮基线（`010` 与 HEAD 逐字节一致） |
| **4 禁止给不存在的东西加判定、校验** | **PASS** | R2-B2 即此项清理：查证确认无「本轮联网取得」事实载体（迁移列／`revisited`／`work_meta.updated_at`／`crawl_work.created_at` 四路皆排除），删除以「新版本行」冒充的判定，`grep` 0 命中；`counters.js` 无空函数/注释残骸/不可达分支；未给不存在的抓取事实编造载体、未伪造新版本行、未改写旧行时间戳 |
| **5 必须留下良好的修改空间** | **PASS** | R2-B1 改动集中 1 产品文件 2 行＋2 测试文件；R2-B2 删除集中 1 产品文件＋2 测试文件，199 欠账理由单一登记（`m2-report.md:68`）不在多处重复；R2-B3 汇总处 `:239` 指向 §4 权威分配表「不在此重复列举」，消除错误计数与旧归属；`secrets` 单一数组、Cookie 与键值共用同一「引号串在前」写法，不新造第二套语法；改动面仍 27 件、净删除 |

---

## 5. 独立复跑实际输出（七门，本轮）

**① `node --test`（全量发现口径）**

```
node_exit=0
ℹ tests 741
ℹ suites 0
ℹ pass 740
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10951.0848
not_ok_count=0
628:✔ 826 R2-B1：结构化 api_key 键与带空格引号密码 0 残留（append 落库 + redact 纯函数两条路径） (33.9962ms)
```

（skipped 1＝既有「候选口全部被外部占用」退化分支，非本 M 引入；`826 R2-B1` 用例实跑通过。）

**② 单文件 20 KB 上限**

```
(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }).Count
0
```

**③ `node tools/verify-batch-plan.mjs`** → `PASS V1–V7`，`exit=0`

**④ `node tools/verify-schedule.mjs`**

```
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
exit=0
```

**⑤ `node tools/verify-batch-table.mjs B04`**

```
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04
exit=0
```

**⑥ `node tools/verify-readers.mjs`**

```
扫描 src .js 89 文件 / tests .js 132 文件
产出键路径 674 条 / 唯一属性名 405 个
消费读点 src 3905 / tests 16691
判定：ZERO_READER 0 / TEST_ONLY 100 / 通过 574
  TEST_ONLY  createEngine.executeTask  (src/server/crawl/engine.js:162)  src=0 tests=28
  TEST_ONLY  createCounters.roundMetrics  (src/server/crawl/counters.js:92)  src=0 tests=3
  TEST_ONLY  createCounters.batchMetrics  (src/server/crawl/counters.js:141)  src=0 tests=6
  TEST_ONLY  createMetadata.applyVisit  (src/server/platform/works/metadata.js:57)  src=0 tests=5
  TEST_ONLY  createMetadata.applyTagsFromVisit  (src/server/platform/works/metadata.js:57)  src=0 tests=8
PASS ZERO-READER keys=674
exit=0
```

（`createEngine.executeTask`／`createMetadata.applyVisit` 的 src=0 为 §2.2/§2.4 的独立佐证；TEST_ONLY 项非阻断，见 `m2-report.md §5-8`。）

**⑦ `npx playwright test tests/e2e/dashboard/logs-modal.spec.js`**

```
Running 3 tests using 1 worker

  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (587ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (404ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (461ms)

  3 passed (3.7s)
exit=0
```

**改动面 / 基线**

```
git status --porcelain -uall -- src tests | wc -l  → 27   （12 M + 15 ??）
git status --porcelain -uall -- ledger/  → （空）
git diff --stat -- src/server/db/migrations/010_crawl.sql  → （空）
sha256sum src/server/db/migrations/010_crawl.sql → b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c
ls src/server/db/migrations/ → 001…012（无新增文件）
```

---

**总判**：三条阻断全部关闭，无新增阻断，五项逐条 PASS，判定表未放宽，r5／r6 的 PASS 未回退，七门实跑全绿且本轮无环境限制阻碍。

FINAL: PASS/0
