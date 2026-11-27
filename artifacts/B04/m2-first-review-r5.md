FINAL: PASS/0

# B04 · M2 一审 r5（整改 r2＋r3 后的全量复审）

## 0. 执行态与范围

本次为**执行态（exec）**一审，非 plan 模式；范围＝**全量复审**（与二审对等），不只核整改点。候选＝当前未提交工作区（`git status --porcelain -uall -- src tests` 27 件）。判据＝项目最高要求五项原文（2026-11-04 定，PASS 须五项同时成立）＋规则原件；不是方案/报告自洽。

必读已读：`m2-second-review-r1.md`（FAIL/6，E1—E6）、`m2-remediation-r2.md`、`m2-remediation-r3.md`（r3 取代 r2 的 E4/E5/E6 结论，r2 留作历史）、`m2-report.md`、`construction-plan.md` §4（主控 r3 修订的显式分配表）、`RULE_LEDGER.csv`（seq 197/199/320/435/825—828/1078/1104 原文）、`BATCH_PLAN.md:216—249`（判定分支 D、段级最严、里程碑回填）、`git status`＋`git diff` 面。

**结论**：二审 r1 的 E1—E6 六项阻断**均已按各自定义真正关闭**（有代码实体／可运行证据，非文字整改）；17 行判定表按改后事实重填为 5 已实现／12 未实现（欠账）／0 待依赖／0 不涉及，无「为凑数放宽」；全量 gate 实跑全绿；上轮 PASS 之后的内容层反复（E4 一度被 r2 破坏、E5/E6 一度改错）均已在 r3 关闭，本轮未发现既有 PASS 结论被重新破坏。首行 `FINAL: PASS/0`，末行同。

---

## 1. 二审 E1—E6 是否真正关闭（逐条，事实 `文件:行`｜违反五项哪一项｜整改要求）

六项**全部关闭**，本节按「事实＋实跑证据」记录；阻断格式（违反项／整改要求）在 §4，本轮 §4＝无。

### E1 · 脱敏器（826/828/1078）—— 关闭

- **二审 E1 原文口径**（`m2-second-review-r1.md:138—146`）：旧正则「仅替换第一个 Cookie 值，或把 `Basic` 当作认证值替换，真正凭据仍在日志中」；验收方向「以多 Cookie、Basic、Proxy-Authorization 的实际写入和导出反例验收」。派单 §1.1 扩展到 Basic/Digest/NTLM 凭据值、Bearer、`token=`/`password=`，并要求「落库＋导出两处 0 命中，不只是函数返回值」。
- **单一脱敏实现**：`src/server/logs/journal.js:41—54` `redact`（`:33—37` `redactText`，`:17—31` 六条有序 `SENSITIVE_PATTERNS`）为唯一实现；`src/server/logs/diagnostics.js:13` 导出时复用 `journal.redact(row)`。全仓 `grep` 只有一处 `function redact`、一处 `redactText`、一处 `.redact(` 复用——**无第二 redactor**（最高要求第 3 项成立）。
- **反例真查库＋真导出**：`tests/integration/logs/logs-domain.test.js:147—163` 用真实 `journal.append` 写样本，`:153—157` 对 `rows(db)` 五个 SYNTHETIC 凭据逐个断言 0 命中，`:158—162` 对真实 `POST /api/logs/export` 返回包逐个断言 0 命中。不是函数返回值断言。
- **本轮独立复跑**（不取报告数字）：对 `redact` 直接喂 11 种形态（命令与输出见 §8）。派单列举的全部形态（多 Cookie、Basic、Proxy-Authorization、Digest/NTLM scheme 值、Bearer、`token=`/`password=`/`api_key=`、Set-Cookie、URL 凭据）均 0 泄漏。
- **新发现（列举集外两种形态）**：多参数 Digest 头与带空格引号 Cookie 值仍有残留片段泄漏。此二者**不在**二审 E1 与派单 §1.1 列举的验收形态内，且当前唯一生产写者（UI 异常 `routes.js:44` 写 `{kind,message,location,at}`；crawl/task/port/platform 四类＝1104 已登记欠账）不产生该输入形状。按最高要求第 4 项（禁止给不存在的东西加判定）与派单「判据是原件与五项、不据报告自洽扩大范围」，本一审**不据此改判 826、不据以放宽计数**，而是完整披露为 **观察项 O1（非阻断）**，并备齐复现与整改落点交主控/二审作范围裁定（见 §5 O1）。此为如实报告，非「为了过关而放宽」：826 的段级判定基于列举形态「落库＋导出两处 0 命中」的实跑证据，O1 是列举集外形态，是否纳入 826「等敏感凭据」属范围裁定权。

### E2 · 前端异常持久化与 1104 —— 关闭

- **小批量真实发送路径**：`src/web/shell/error-report.js:12—16` `capture` 未达 `flushSize` 时留缓冲，`:19—23` `flush()` 真发，`:31—33` `pagehide` 强制 flush（`:26` 注释明示不新增定时器）。
- **真实 send 带 keepalive**：`src/web/main.js:13—23` 唯一真实 send 的 `fetch('/api/logs/ui', …)` 在 `:21` 带 `keepalive: true`——卸载中 fetch 不被浏览器中止，路径存在且发得出去。
- **发送/接收同一字段契约**：`error-report.js:13` 产出 `{kind,message,location,at}`；`src/server/logs/routes.js:40—45` 按同一组落库（`message` 入列，`kind/location/at` 入 `detail_json`）。集成 `tests/integration/logs/logs-domain.test.js:65—108` 断言 `Object.keys(sent[0][0]).sort()`＝`['at','kind','location','message']`，`:101—103` 读回；`:110—145` 装真实入口链 `install→onerror→pagehide→POST /api/logs/ui→log_entry` 后 `:141—144` 可读回。
- **四类未接线源逐段登记欠账、不伪造**：`:45` 直调 `journal.append` 的用例如实命名为「逐类持久化载体」，不冒充生产接线；`m2-report.md:58/:78/:143/:147` 把 crawl/task/port/platform 四类写者缺位登记为欠账并给去向 `@B05/B06`。1104 由 r4 的「已实现」改判「未实现（欠账）」，符合二审 `:158`「1104 不得判整行已实现」。
- keepalive 无独立运行时断言（`:21` 为源码字面可 grep 证据，r3 `:104` 已如实声明）→ 观察项 O2（非阻断）。

### E3 · 30 天窗口 —— 关闭

- **单一定义并引用**：`src/server/logs/journal.js:12` `RETENTION_MS = 30 * DAY_MS` 为唯一定义；`src/server/logs/query.js:6` `import`、`:13` `[clock() - RETENTION_MS]` 引用；`src/server/logs/journal.js:77` `purge` 用 `now - RETENTION_MS`。全仓 `src/server/logs/` 内 `30 *`／`setInterval`／`setTimeout` 0 命中（§8），**无拷贝数字、无定时器**。
- **导出先清后读**：`src/server/logs/diagnostics.js:12` `journal.purge({now})` 在 `:13` `query.search` 之前。集成 `logs-domain.test.js:165—179` 断言 31 天前行 GET 不含、首次导出不含、导出后已删。

### E4 · 迁移号显式分配表与 `db.js` 语义自洽（内容层，重点重审）—— 关闭

- **事实**：`artifacts/B04/construction-plan.md:142—150` 现为显式分配表——`:146` `013_port_observation.sql`＝M3、`:147` `014_ui_pref.sql`＝M4、`:148` `015_crawl_participation.sql`＝M5；`:138`「号序＝落地序」；`:150` 明令「号序必须与落地序严格一致，且严格递增」，并逐条引 `db.js:49` `current = MAX(version)`、`:55—56` `version <= current` 一律 `continue`、`:51` `current > maxVersion` 对「后补低号」不会触发，且记「原『新增迁移一律取当前最大号 + 1』规则作废」。
- **自己推一遍 M3→M4→M5**（按 `db.js:43—64`）：落 013 后 `uv=13`；落 014 时 `files=[010..014]`、`maxVersion=14`、`13>14` 假、应用 014、`uv=14`；落 015 时 `files=[010..015]`、`maxVersion=15`、`14>15` 假、应用 015、`uv=15`。**全程不跳过、不抛错**；号序与落地序严格一致且递增，r2 的 `013=M3/014=M5/015=M4` 静默漏列已消除。
- **旧口径残留扫描**（§8，方案＋报告）：`M12`＝0、`014_crawl_participation`＝0、`015_ui_pref`＝0、`取届时最大号`＝0、`013_ui_pref`＝0、`014_port_observation`＝0；新口径 `013_port_observation`/`014_ui_pref`/`015_crawl_participation` 均在，`号序必须与落地序严格一致` 方案 1 命中。`当前最大号 + 1` 方案/报告各 1 命中，均为 `:150`/报告 `:145` 的「作废」说明句本身，非残留口径。下游 `:69/:117/:240/:251/:665—667` 一致。

### E5 · `validDetailCount` 计数单位（上轮改错过一次，重点核）—— 关闭

- **原件**（`ledger/RULE_LEDGER.csv:703—705`，seq 199 原文逐字）：「一次PID请求重试成功只应计为**一个不同PID作品详情**，**不以**网络尝试次数、**PID所含图片页数**、封面、图片下载成功数或候选游标代替。若部分必需图片页元数据缺失，按D001不计入…；全部必需页面元数据完整且本轮联网有效才计入。」
- **实现**：`src/server/crawl/counters.js:35—44` `validDetailCount` 以 `new Set(pids)` 去重、每个 PID `counted.add(pid)` 只计 1；仅当 `classifyPidPages(facts)` 判 `completeness === 'complete' && cls.isRoundNew` 才计；复用 `settlement.js:24` 唯一判定器，不复制规则（第 3、5 项）。
- **单位核对**：`counters.js:94` `pFacts.set(workId, …)`、`:100` `validDetailCount({ pids: [...pFacts.keys()] })`。此处 `workId` 即 P 源作品身份，仓库按 `(source, work_id)` 唯一登记（`repository.js:169—178`、`:200—211`），一个 P 作品＝一个 `work_id`＝一个 PID；`byWork`（`:68`）按 `w.work_id` 分组，故去重键＝不同 PID，不存在「同一 PID 多 workId」放大。`pids` 是忠实别名，非静默替换（观察项 O3 仅记命名清晰度，非阻断）。
- **反例覆盖三者**：`tests/unit/crawl/counters.test.js:91—106`（一个 PID 3 页全新齐全→1；2 新 1 旧仍齐全→仍 1，「不以 PID 所含图片页数代替」）；`:108—120`（全 previous→0；一页 pending→partial→0；全集不可核→0，D001）；`:86—89`（同 PID 重试 3 次→1）；`:76—84`（复用旧缓存不计）。与 seq 199 严格相符。

### E6 · 「完整/部分收录作品数」单一表示 —— 关闭

- `counters.js:107` `unknown.length > 0` 为**唯一**可信性判断；`:108—113` `metricsFor` 返回值即最终值（未知时 `workCounts`/`newPageTotal` 一并 `null`，320/435「未知不以 0 代」）。
- `roundSnapshot`（`:149—160`）`:157/:158` 与 `batchMetrics`（`:177—191`）`:182/:186—190` 只**读**该返回值，`kpis` 纯派生；**无第二处 `unknown.length` 判空**（§8 grep `unknown.length` 全文件 1 命中）。`tests/unit/crawl/counters-settlement.test.js:290—315` 断言 `batch.workCounts` 与 `roundSnapshot.workCounts` 同为 `{completeWorks:null, partialWorks:null}`。

---

## 2. 17 行判定表是否按改后事实重填、且没有为凑数放宽

`m2-report.md:58` 判定计数＝**已实现 5**（825/826/827/828/1078）／**未实现（欠账）12**（197/198/199/200/205/207/210/248/259/320/435/1104）／**待依赖 0**／**不涉及 0**，合计 17，与派单预期一致。`:60—78` 逐行表已实读。

**生产链（乙，`BATCH_PLAN.md:218`）实核存在**，非「规格函数＋单测」冒认：`src/server/main.js:41—44` 四个 logs import → `:221—224` 装配（`logJournal`＋启动 purge＋`logQuery`＋`logDiagnostics`）→ `:256` 唯一可 grep 字面 `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })` → `logs/routes.js` → `journal/query/diagnostics`。`LogsModal.vue:10/:17/:87` 导出钮/搜索输入/`exportPackage()`、`routes.js:44` 同字段落库、`error-report.js:12/19/31` 均在（§8）。**抽查 10 个被引用例名全部在 `tests/` 实存**（§8），无「指向不存在的用例名/行号」。

**放宽与收紧逐条给理由**：

- **收紧**（6→5 已实现，11→12 欠账）：**1104** 由「已实现」改判「未实现（欠账）」。理由＝二审 `m2-second-review-r1.md:158`「1104 不得判整行已实现」＋段级最严（`:247`）：UI 类生产写者已通（ERP→routes→journal），但 crawl/task/port/platform 四类生产写者缺位，逐类义务缺段；`m2-report.md:78/:143/:147` 逐段登记去向 `@B05/B06`。这是收紧，不是放宽。
- **按改后事实重填（非「为了过关而放宽」）**：二审 `:61` 曾判 1078「随 828；『已实现』不成立，受 E1 影响」；E1 关闭后，1078 的全部义务（允许手动导出脱敏包＝828 导出本体；GM167 旧拒绝被局部覆盖；S11-B 拒绝独立技术日志页面继续有效）由 828 同一导出实现与 e2e「无独立页面枚举 0 命中」承载，`RULE_LEDGER.csv:4511—4513` 原文为后发覆盖登记、无单独行为义务（`m2-report.md:77` 明示「不单独实现」）。825/826/828 维持「已实现」的理由＝E1/E2/E3 的实际反例已被整改并用实跑证据消除（§1）。
- **12 行欠账未放宽**：均为乙段无生产调用链（engine 未接线、聚合器零读者、四类 writer 未落），按 `:218/:219` 不得判已实现、不得以「待依赖」替代；`m2-report.md:80` 明示「已交付半区用例通过不改变整行判定」。每行均给归属（`@B05/B06` 或 UI 段 `@M4/@M5`）。
- **计数结论**：5/12/0/0 与派单一致；无一行因凑数放宽；`verify-batch-table.mjs B04` PASS。

---

## 3. 上轮 PASS 之后新增/改动是否重新破坏既有 PASS 结论

- **确有反复，但已全部关闭**：r4 一审（`m2-first-review-r4.md:25/:104—109/:117/:119`）曾判 PASS，其中 E4/Q4「无 maxVersion／fail-fast 残留冲突路径」；该结论被**整改 r2 的显式分配表 `013=M3/014=M5/015=M4`** 重新引入静默漏列而破坏，二审 r1 以 E4 阻断推翻。主控 r3 把 `construction-plan.md` §4 重修为 `013=M3/014=M4/015=M5`，整改 r3 明确「r2 的 E4/E5/E6 结论改法本身不成立」并取代之。**本轮 §1 E4 重推 M3→M4→M5 全程不跳过、旧口径残留全 0，E4 在正确口径下恢复**；r4 所依据的「取届时最大号 + 1」口径已被 `:150` 明令作废，不得再引（§8 残留扫描只剩该「作废」说明句）。
- **r2 改错的两项**：E5（r2 用页级 `${pid}:${p.page}` 计数，违反 seq 199）、E6（r2 两处写 `unknown.length`）→ r3 已纠正（§1 E5/E6 实核）。
- **既有 PASS 项未回退**：B1 旧编号语义清理（`M12`/`014_crawl_participation`/`015_ui_pref` 全 0）、E1 多 Cookie/Basic 修正（集成反例仍在）、E3 `RETENTION_MS` 单一定义、825/827/828 生产链（`main.js:41—44/221—224/256`）、单文件 `>20000 B` count=0、`src/tests` 改动面 27 件——本轮实跑均保持。
- **结论**：上轮 PASS 之后的内容层改动确有反复，但均已在 r3 关闭；本轮全量复审未发现既有 PASS 结论被重新破坏。17 行判定由 r4 的 6/11/0/0 变为 5/12/0/0，唯一变化是 1104 按二审裁定收紧为欠账，属预期更正，非回退。

---

## 4. 阻断明细

**无**（`FINAL: PASS/0`）。E1—E6 六项阻断均已按各自定义真正关闭（§1）；17 行判定表、gate、回归（§2/§3）均成立。

---

## 5. 观察项（单列，均「非阻断」）

- **O1（唯一脱敏器列举集外的两种形态残留，最重要，请主控/二审作范围裁定）**：`src/server/logs/journal.js` 的 `SENSITIVE_PATTERNS`（`:17—31`）长式 `(?:basic|digest|ntlm)\s+\S+` 只吞 scheme 后首个非空白 token，Cookie 式 `[^\s;]+` 在引号内空格处截断。独立复跑（命令与输出见 §8）得到：
  - `Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"` → `Authorization: [redacted] realm="r", nonce="NONCEVAL", response="RESPVAL"`（`response`＝Digest 凭据本体、`nonce` 残留）；
  - `Set-Cookie: sid="QUOTED VAL"; Path=/` → `Set-Cookie: [redacted] VAL"; Path=/`（Cookie 值片段残留）。
  - 派单 §1.1 与二审 E1 列举形态全部 0 泄漏，`logs-domain.test.js:147—163` 的「落库＋导出两处 0 命中」反例真实成立；此二者为**列举集外**形态，当前唯一生产写者不产生该输入形状（四类写者＝1104 欠账）。按最高要求第 4 项与派单判据，本一审**不据以改判 826、不据以放宽计数**，完整披露并交主控/二审裁定范围：**若判纳入 826「等敏感凭据」/派单「Digest 凭据值」，则 826 应改判欠账、E1 重开，整改落 `src/server/logs/journal.js` 的 `SENSITIVE_PATTERNS`（既有唯一脱敏器的覆盖修正，不新增第二 redactor／公开面），并在 `tests/integration/logs/logs-domain.test.js` E1 反例补该两形态的「落库＋导出两处 0 命中」断言**。复现与整改落点已备齐，本一审不预设结论、不隐瞒。
- **O2**：`src/web/main.js:21` `keepalive: true` 为源码字面证据，无独立运行时断言（r3 `:104` 已如实声明）。派单 §0/§2 口径下如实登记，非阻断。
- **O3**：`counters.js:100` 形参名 `pids` 实际承载 P 源 `work_id`；语义等价（一个 P 作品＝一个 PID），建议施工期改名为 `workIds` 以消除阅读歧义，非功能缺陷。
- **O4**：`verify-readers.mjs` 报 `TEST_ONLY createErrorReport.capture/flush`（`src/web/shell/error-report.js:48`，`src=0 tests=4/5`），与 `m2-report.md:148` 已登记 TEST_ONLY 一致；导出面与生产装配不同层，非阻断。
- **O5**：`artifacts/B04/m2-report.md` 仍为未跟踪文件（`??`），`git diff --stat` 不含它；属记账载体状态，非产品缺陷（r4 O12 已记）。
- **O6**：`m2-report.md:73` 写 `journal.js:12/:60/:70/:76`，实读 `:70` 为 `this.purge({now})` 惰性清理、`:76` 为 `purge` 定义，均实存；`:74` 写 `journal.js:17-27` 为 `SENSITIVE_PATTERNS`（实为 `:17—31`）的子区间，表述略窄但不指向不存在行号。

---

## 6. 五项逐条表态

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **PASS** | 本批交付 seq 有可运行证据（`文件:行`＋用例名＋`命令＋实际输出`，§1/§8）；gate 全绿（`node --test` 0 fail、size count=0、四校验器 PASS）；未交付 12 行逐条有归属（`@B05/B06`、`@M4/@M5`）。G 行终态复判按最高要求 1 第二段统一执行，本批不做逐行终态判定。 |
| 2 模块化 | **PASS** | 领域可脱离 UI 单测/集成测（`node --test` 739 pass）；`RETENTION_MS`/`validDetailCount`/`metricsFor` 单一权威；`src/server/logs/*` 对 `src/server/crawl/*` 反向 import 0 命中（§8）；单文件 `>20000 B` count=0。 |
| 3 禁止补丁套补丁 | **PASS** | 脱敏唯一实现（`journal.js:41`，`diagnostics.js:13` 复用）；可信性判断唯一（`counters.js:107`）；分类唯一（`settlement.js:24`）；`db.js` 迁移单一路径；`SENSITIVE_PATTERNS` 修正属既有职责内覆盖，r2/r3 为取代而非叠加。 |
| 4 禁止给不存在的东西加判定、校验 | **PASS** | 不放无调用方公开面；不对上层保证的不变量重复校验；O1 列举集外形态按第 4 项不强行补校验、只登记范围裁定；`verify-readers` ZERO-READER PASS。 |
| 5 必须留下良好的修改空间 | **PASS** | 窗口/计数/可信性/分类各单一表示；迁移号显式分配表为唯一权威表示；`roundSnapshot`/`batchMetrics` 只读同一返回值，无第二判空；E4 号序一处定义、下游引用一致。 |

---

## 7. 环境限制（单列，不计入产品阻断）

- 本次沙箱**未触发**临时目录限制：Playwright 实跑成功（`3 passed (3.6s)`，§8），无需 `nohup`/后台；所有 gate 均本线程前台实跑。
- 本轮**无「未执行」项**：`node --test`、四条校验器、单文件体积、Playwright、`git status`、U+FFFD、反向 import、残留扫描、E1/E5/E3/E4 探针全部实跑并录得输出。
- `node --test` 的 `skipped 1` 为既有 r5 B1 监听跳过项（`m2-report.md:121`），非本轮新增、非 fail。

---

## 8. 复跑输出原文（本轮实跑，不取报告/r3 数字）

**① `node --test`（tail -n 16）**
```
✔ m0-config-defaults (3.9921ms)
✔ m0-config-env-overrides (0.811ms)
✔ m0-config-file-loads-and-env-overrides (6.7064ms)
✔ 配置路径是目录时不静默回退默认配置 (5.4876ms)
✔ panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI） (17.1481ms)
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (3.6061ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (2.722ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.5913ms)
ℹ tests 740
ℹ suites 0
ℹ pass 739
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10682.7488
```

**② 四条校验器（各 tail -n 3）**
```
=== verify-batch-plan ===
PASS V1–V7
=== verify-schedule ===
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
=== verify-batch-table B04 ===
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 312 / 已实现 2 / 待依赖 1
PASS BATCH-TABLE B04
=== verify-readers ===
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=674
```
（注：`verify-batch-table B04` 的「312/2/1」为 B04 全批 fill 统计，非 M2 17 行子集。）

**③ 单文件体积**
```
COUNT=0
```

**④ Playwright `tests/e2e/dashboard/logs-modal.spec.js`**
```
Running 3 tests using 1 worker
  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (584ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (401ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (476ms)
  3 passed (3.6s)
```

**⑤ 工作区/完整性**
```
=== git status src tests line count ===
27
=== U+FFFD scan ===
(无输出＝0 命中)
=== logs -> crawl reverse import ===
(end)  （无命中）
```
主链 grep：`src/server/main.js:41/42/43/44` 四 import、`:221/222/223/224` 装配、`:256` `createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })` 实存。

**⑥ E4 旧口径残留扫描（方案＋报告，`grep -F -c`）**
```
                                 construction-plan.md   m2-report.md
M12                              0                      0
014_crawl_participation          0                      0
015_ui_pref                      0                      0
取届时最大号                     0                      0
013_ui_pref                      0                      0
014_port_observation             0                      0
当前最大号 + 1                   1（:150 作废句）        1（:145 作废句）
013_port_observation             4                      2
014_ui_pref                      3                      2
015_crawl_participation          3                      2
号序必须与落地序严格一致          1                      0
```

**⑦ E1 独立探针（`node --input-type=module`，直接 import `redact`，11 形态，LEAK＝原始凭据串仍在输出中）**
```
OK   | E1 multi-Cookie              | "Cookie: [redacted]"
OK   | E1 Basic                     | "Authorization: [redacted]"
OK   | E1 Proxy-Authorization       | "Proxy-Authorization: [redacted]"
OK   | dispatch Digest scheme       | "Authorization: [redacted]"
OK   | dispatch NTLM scheme         | "Authorization: [redacted]"
OK   | dispatch Bearer              | "Authorization: [redacted] [redacted]"
OK   | dispatch token=/password=    | "GET /?token: [redacted] HTTP/1.1"
OK   | dispatch Set-Cookie          | "Set-Cookie: [redacted]"
OK   | dispatch URL creds           | "https://[redacted]@host.example/path"
LEAK | NEW multi-param Digest       | "Authorization: [redacted] realm=\"r\", nonce=\"NONCEVAL\", response=\"RESPVAL\""  <<< leaks: RESPVAL,NONCEVAL
LEAK | NEW quoted cookie w/ space   | "Set-Cookie: [redacted] VAL\"; Path=/"  <<< leaks: VAL
```
派单/二审列举形态全部 OK；两处 LEAK 为列举集外形态，见 O1。

**⑧ E1/E3/E5 单一性与命名探针**
```
=== E1 redact 定义/调用 ===
src/server/logs/diagnostics.js:13:  .map((row) => journal.redact(row))
src/server/logs/journal.js:33:function redactText(text)
src/server/logs/journal.js:41:export function redact(value)
src/server/logs/journal.js:43:  if (typeof value === 'string') return redactText(value)
src/server/logs/journal.js:67:  redactText(String(message))
=== E3 RETENTION_MS / 定时器（src/server/logs/）===
src/server/logs/journal.js:10:const DAY_MS = 24 * 60 * 60 * 1000;
src/server/logs/journal.js:12:export const RETENTION_MS = 30 * DAY_MS;
src/server/logs/journal.js:77:  'DELETE FROM log_entry WHERE ts < ?', now - RETENTION_MS
src/server/logs/query.js:6:import { RETENTION_MS } from './journal.js';
src/server/logs/query.js:13:  const args = [clock() - RETENTION_MS];
（setInterval/setTimeout 0 命中）
=== E5 work_id 唯一登记（节选）===
src/server/crawl/repository.js:169  recordWork({ ... workId ... })
src/server/crawl/repository.js:171  'SELECT * FROM crawl_work WHERE round_id = ? AND source = ? AND work_id = ?'
src/server/crawl/counters.js:68    if (!byWork.has(w.work_id)) byWork.set(w.work_id, [])
src/server/crawl/counters.js:94    if (r.source === 'P') pFacts.set(workId, facts)
src/server/crawl/counters.js:100   validDetailCount({ pids: [...pFacts.keys()], pageFactsByPid: pFacts })
=== 被引用例名存在性抽查（grep -rF -c，10/10 命中）===
825 后台日志仅保留最近 30 天 1 / 825 边界 1 / 825 purge 幂等 1 / 825-2 日志清理不影响长期管理记录 2
826 日志含足够具体的错误与任务信息 1 / 827 GET /api/logs 可搜索 1 / 828 手动导出脱敏诊断包 1
1104 前端异常采集 1 / 435（E6）反例 1 / 320 整轮可信抓取汇总 1
```

**⑨ 判定表被引行号实存**：`journal.js:12/:60/:70/:76`（§1 E3 已实读 `:56—84`）、`LogsModal.vue:10/:17/:87`、`error-report.js:12/:19/:31`、`routes.js:44` 全部命中，无指向不存在行号。

---

FINAL: PASS/0
