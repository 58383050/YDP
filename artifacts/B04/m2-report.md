# B04 · M2 施工交付报告（统计口径与日志，17 条 seq）

判据＝项目最高要求五项原文（照抄自派单）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定**：不放无调用方的公开面，不重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不得在多处重复表示。

> **r1 整改声明（2026-11-11）**：本版按一审 `m2-first-review-r1.md` FAIL/4（E1—E4）整改。11 条统计/结算 seq（197/198/199/200/205/207/210/248/259/320/435）改判「**未实现（欠账）**」（乙段生产调用链缺位：`createEngine` 无生产调用方、`rounds.closeIfIdle` 唯一调用点在 engine 内、`roundMetrics`/`batchMetrics` 全 src 零读者）。逐条改法与验证见 `m2-remediation-r1.md`。

> **r2 整改声明（2026-11-11）**：本版按二审 `m2-second-review-r1.md` FAIL/6（E1—E6）整改：脱敏器补全（E1）、前端异常生命周期与字段契约修通（E2）、查询/导出同保留窗口径（E3）、迁移号显式分配表（E4，方案内容层，已改）、`validDetailCount` 改本轮联网事实（E5）、未知作品时三 KPI 一并置 null（E6）。改后判定重填：**已实现 5**（825/826/827/828/1078）、**未实现（欠账） 12**（原 11 行＋1104——五类生产写者仅 ui，不得为凑数放宽）。逐条改法与验证见 `m2-remediation-r2.md`。

> **r3 整改声明（2026-11-11）**：本版按主控改判关闭 r2 三处被推翻结论（E4 号序、E5 计数单位、E6 单一表示）：`validDetailCount` 改 **PID 作品详情口径**（seq 199 原文：重试成功只计一个不同 PID 作品详情，不以 PID 所含图片页数代替；复用 `classifyPidPages` 唯一判定器）；「完整/部分作品数」可信性判断收敛到 `metricsFor` **单一表示**；真实 `send` 加 `keepalive`（1104）。判定计数不变：**已实现 5 ／ 未实现（欠账） 12 ／ 待依赖 0 ／ 不涉及 0**。逐条改法与验证见 `m2-remediation-r3.md`。

> **r4 整改声明（2026-11-11）**：本版按一审 `m2-first-review-r5.md` O1 整改——关闭唯一脱敏器列举集外两形态泄漏（多参数 Digest 的 nonce/response、引号含空格的 Cookie 值）。改法只在 `src/server/logs/journal.js` 的 `SENSITIVE_PATTERNS`：认证头 long 式＋generic 单值式合并为「到行尾整行遮蔽」一条（并补齐字面式丢掉的 `proxy_auth` 缩写覆盖与 §2 明文列出的 `WWW-Authenticate`），Cookie 值 token 认引号串；模式 6→5 条，Bearer 保留，`redact()` 签名/导出不变。新增 4 个 `826 O1` 单测＋既有集成 E1 用例内加两样本（落库＋导出两处 0 命中），既有 826 断言未放宽未删除、复跑全绿。逐条改法、前后实测输出与五项自证见 `m2-remediation-r4.md`。**判定计数不变：已实现 5 ／ 未实现（欠账） 12 ／ 待依赖 0 ／ 不涉及 0；826 仍「已实现」，本轮实测无残留泄漏、无需改判。**

> **r5 整改声明（2026-11-11）**：本版按二审 `m2-second-review-r2.md` **FAIL/3** 整改，关闭 R2-B1／R2-B2（R2-B3 方案源码证据失真由主控关闭，**本轮不改方案**）。**R2-B1**：唯一脱敏实现 `journal.js` 补 `api[-_]?key` 敏感键、键值值 token 改 `(?:"[^"]*"|[^\s;,]+)`（引号串在前），`SENSITIVE_PATTERNS` 仍 5 条不增；826 单测新增 `826 R2-B1` 用例、既有集成 826 反例用例内加两样本，落库＋`POST /api/logs/export` 两条真路径 0 命中，既有 13 类/E1/O1 断言未删未放宽。**R2-B2（路径 B）**：查证现行工程无「本轮联网取得」事实载体后，删除冒充产出及其 `pFacts`／`sources.P.validDetails` 赋值、删 4 个冒充口径用例与 259 用例内 `validDetails` 断言，`grep -rn "validDetails\|validDetailCount" src tests` 0 命中；199 仍判「未实现（欠账）」，理由改「缺本轮联网取得事实载体…需抓取侧写入本轮取得事实（去向 @B05/B06）」。**判定计数不变：已实现 5（825/826/827/828/1078）／ 未实现（欠账） 12 ／ 待依赖 0 ／ 不涉及 0**；826/828/1078 凭两条真路径 0 命中证据换新证据、维持已实现（判定由证据决定，不放宽凑数、不收紧避责），199 换新理由。逐条「事实｜改法落点（`文件:行`）｜验证（命令＋实际输出）」、(B) 查证输出与五项自证见 `m2-remediation-r5.md`；gate 原文见 `evidence/m2-node.txt`／`m2-e2e.txt`。不改 `fill.json`／`rule-table.md`／`ledger/`／`construction-plan.md`。

---

## 1. 新增 / 改动文件清单（含字节数）

### 新增（15）

| 文件 | 字节 | 内容 |
|---|---:|---|
| `src/server/crawl/counters.js` | 8700 | C：197/198/200/205 纯函数（checkedStat/retainedCount）+ roundMetrics/roundSnapshot/batchMetrics 聚合器；r5 R2-B2：删除冒充产出（199 缺本轮联网取得事实载体，判欠账）；r3 E6 可信性判断单一表示保留 |
| `src/server/crawl/settlement.js` | 5841 | ST：classifyPidPages 纯函数 + createSettlement（workFacts/settleRound）；listVersions 必填注入、无未接线回退分支 |
| `src/server/db/migrations/011_logs.sql` | 850 | `log_entry` 表（ts/category/level/message/detail_json + idx(ts)） |
| `src/server/db/migrations/012_crawl_settlement.sql` | 1550 | M2 增量独立迁移：`ALTER TABLE crawl_work ADD COLUMN settlement`（CHECK 三值）+ `crawl_round_stat` 表 + idx(round_id,taken_at)；**010 不回改**（E4 整改，原 010 追加已回退） |
| `src/server/logs/journal.js` | 4803 | 011 唯一写者：append + 30 天惰性清理（RETENTION_MS 唯一定义处，825/E3）+ 进程启动清理一次 + redact 唯一脱敏实现（r2 E1 补全：多 Cookie/Basic/Proxy-Auth/Bearer/键值形态；r4 O1：认证头到行尾整行遮蔽、Cookie 认引号串，模式 6→5 条；r5 R2-B1：SENSITIVE_KEY 补 `api[-_]?key`、键值值 token 支持引号串，模式仍 5 条） |
| `src/server/logs/query.js` | 1633 | 827 服务端唯一查询实现（LIKE 转义、ts DESC）；r2 E3：查询同 30 天保留窗口径（ts >= now-RETENTION_MS） |
| `src/server/logs/diagnostics.js` | 1326 | 828/1078/1104：**先按窗口清理（复用 journal.purge）再读**（r2 E3）+ 导出全量经 journal.redact 复核并落 ui 审计行 |
| `src/server/logs/routes.js` | 2353 | GET /api/logs、POST /api/logs/ui（r2 E2：与发送端同一字段契约 kind/message/location/at）、POST /api/logs/export |
| `src/web/shell/error-report.js` | 2343 | ERP：window.onerror + unhandledrejection + Vue.config.errorHandler，缓冲批量 POST；r2 E2：install 注册 pagehide 强制 flush（少量异常也有发出路径） |
| `src/web/dashboard/LogsModal.vue` | 6979 | 827 居中可搜索模态（非独立页面） |
| `tests/*` 新测试 **5 件** | 见下 | `tests/unit/crawl/counters.test.js` 7345（r5 删 4 个 199 冒充口径用例） / `tests/unit/logs/journal.test.js` 9386（r4 O1 四用例＋r5 `826 R2-B1` 一用例） / `tests/integration/logs/logs-domain.test.js` 13193（r4 O1＋r5 R2-B1 两样本） / `tests/e2e/dashboard/logs-modal.spec.js` 4599 / `tests/integration/crawl/counters-settlement.test.js` 18893（r5 删 259 用例内 validDetails 断言） |

### 改动（12）

| 文件 | 字节 | 改动 |
|---|---:|---|
| `src/server/crawl/repository.js` | 14286 | 增量：listRoundsByBatch / listWorksByBatch / listWorksByRound / listSettledWorks / listPriorRecordedKeys(±OutsideBatch) / settleRoundWorks / appendRoundStat / listRoundStats |
| `src/server/crawl/rounds.js` | 3559 | 增量：closeIfIdle 结算→appendRoundStat→closed（唯一「本轮处理结束」时刻）；listVersions 必填透传注释 |
| `src/server/main.js` | 16835 | 组合根：装配 journal（启动 purge 一次）/query（r2 E3：注入 clock 同保留窗）/diagnostics + `createPanelRoutes` 行后插 `...createLogRoutes(...)`；**E3 整改：`createVersions(db).listByWork` 注入 createRounds**（`main.js:210-211`） |
| `src/web/main.js` | 3059 | `new Vue({` 唯一锚点前装配 ERP 并 install；r3 E2：真实 send 的 fetch 加 `keepalive: true`（`main.js:21`，卸载中不发空枪） |
| `src/web/shell/AppBar.vue` | 704 | 并列新增「日志」按钮（模态宿主在 App.vue） |
| `src/web/App.vue` | 3900 | modal-host 内挂 `<LogsModal v-if="logsOpen">`（与 SourceManagerModal 同一挂载位） |
| `src/web/shell/store.js` | 4345 | uiState 增 `logsOpen` + setLogsOpen（不建第二套会话态） |
| `tests/integration/crawl/rounds.test.js` | 7467 | E3 整改：boot() 注入 `createVersions(db).listByWork`（注入必填） |
| `tests/unit/crawl/_crawl-fixture.js` | 2840 | E3 整改：setupCrawl 注入 `createVersions(db).listByWork`（注入必填） |
| `tests/integration/server/db.test.js` | 3259 | 表清单 +2（crawl_round_stat 注明属 012、log_entry） |
| `tests/unit/platform/m7-negatives.test.js` | 8107 | 前端请求出口白名单登记 `'/api/logs'`（B04 M2） |
| `tests/integration/identity/schema-negative.test.js` | 7622 | seq 56 词面扫描登记日志域 category 豁免（011_logs.sql、LogsModal.vue） |

`src/server/db/migrations/010_crawl.sql` 曾在本轮被追加 M2 增量，**已按 E4 回退为 M1 已入库原状**（`git checkout --`，不再出现在改动面）。改动面实数（`git status --porcelain -uall -- src/ tests/`）＝**27 件**：新增 15＋改动 12，与上两表逐件对应。改动面全部文件 ≤ 20000 B（面内最大 18893，`counters-settlement.test.js`）；r5 全仓复跑 `>20000 B` count=0。

## 2. 17 条 seq 落点表（后续记账出口的唯一输入）

**判定计数（段级最严口径，`BATCH_PLAN.md:247`；r2/r3/r5 整改后按改后事实重填；r5 计数不变）**：17 行＝**已实现 5**（825/826/827/828/1078，生产链：`src/server/main.js` 四个 logs import（`:41—44`）→ `:221—224` 装配（`logJournal` 构造＋启动 purge＋`logQuery`＋`logDiagnostics`）→ `:256` 唯一可 grep 字面 `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })` → `logs/routes.js` → `journal/query/diagnostics`）＋ **未实现（欠账）12**（197/198/199/200/205/207/210/248/259/320/435/1104，乙段无生产调用链；199 另缺「本轮联网取得」事实载体，见 §2 注／§5-1）＋ **待依赖 0** ＋ **不涉及 0**。1104 的 ui 类生产写者已通（ERP→routes→journal），但 crawl/task/port/platform 四类无生产写者，逐类义务缺段——按主控已核口径不判已实现（§5-1/§5-5）。其余 11 行（199 除外，见 §2 注）的规格函数/单测/持久化面为本 M 已交付半区，但生产入口缺位（engine 未接线、聚合器零读者、四类 writer 未落），按 `:218`/`:219` 不得判已实现、不得以「待依赖」替代「未实现」。

| seq | 判定 | 实现位置（本 M 已交付半区） | 本 M 验证用例名 | 证据文件 | 归属：目标 seq/批次 | 最终验收证据所在批 |
|---|---|---|---|---|---|---|
| 197 | 未实现（欠账） | `src/server/crawl/counters.js:14` checkedStat；聚合 `counters.js:43` | 197 Y 来源实际检查作品数按本轮不同 Y 作品 ID 去重…；197 跨重启续跑同批次不混计…；197 检查数与保留数两项统计独立（G143 Y02=C） | m2-node.txt | @B05/B06 组合根（engine 生产接线） | B05/B06 接线落地批 |
| 198 | 未实现（欠账） | `src/server/crawl/counters.js:22` retainedCount | 198 Y 筛选后保留数＝归并后本轮实际新增…；198 反例：初筛合格数/请求数/下载张数不得称最终保留 | m2-node.txt | @B05/B06 组合根 | B05/B06 接线落地批 |
| 199 | 未实现（欠账） | **缺本轮联网取得事实载体**：`work_version.created_at` 只在内容变化时出新行，`admission.js:141—143` 的 `revisited` 不落任何行，`work_meta.updated_at` 只由标签写入触发；需抓取侧写入本轮取得事实（去向 @B05/B06）。本 M 不承载该口径的纯函数或用例；查证输出与删除的冒充产出见 `m2-remediation-r5.md` | —（r5 删除该口径 4 个冒充用例；`m2-node.txt` 内存留全量 gate 与 `grep` 0 命中证据） | m2-node.txt | @B05/B06 抓取侧写入本轮取得事实 | B05/B06 接线落地批 |
| 200 | 未实现（欠账） | `src/server/crawl/counters.js:22`（work.id 去重基底 `counters.js:10`） | 200 P 最终合格数＝跨源归并后本轮实际新增作品，非候选 PID 总数或图片文件数 | m2-node.txt | @B05/B06 组合根 | B05/B06 接线落地批 |
| 205 | 未实现（欠账） | `src/server/crawl/settlement.js:24` classifyPidPages；counters workCounts | 205 完整判定…；205 旧有页绝不冒充本轮新增…；205 部分归类…；205 反例×2 | m2-node.txt | 服务段 @B05/B06；UI 段 TLR @M4 | 服务段 B05/B06；UI 段 B04（M4） |
| 207 | 未实现（欠账） | `src/server/crawl/rounds.js:48` closeIfIdle→appendRoundStat；`repository.js:237/245` | 207/259-3 各轮真实统计快照独立保留、不追溯改写…；E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true | m2-node.txt | 服务段 @B05/B06；UI 段 TH @M4 | 服务段 B05/B06；UI 段 B04（M4） |
| 210 | 未实现（欠账） | `src/server/crawl/counters.js:92` roundMetrics（只聚合 settled 行） | 210 P 来源单 PID 本轮处理结束后才把该 PID 成果计入本轮统计… | m2-node.txt | @B05/B06 组合根 | B05/B06 接线落地批 |
| 248 | 未实现（欠账） | `repository.js:214` listPriorRecordedKeysOutsideBatch；`counters.js:141` batchMetrics | 248 汇总按同一可靠身份抓取批次去重累计…；248 昨天已结束的其它真实批次不混入…；614/248 批次身份跨重启延续 | m2-node.txt | @B05/B06 组合根 | B05/B06 接线落地批 |
| 259 | 未实现（欠账） | `src/server/crawl/settlement.js:85` settleRound；唯一结算位 `rounds.js:47`（engine 内）；`012` settlement 列 | 259 可自动恢复重试期间该 PID 成果暂保持待结算…；259 有可信终止事实后按实际已收录页结算… | m2-node.txt | @B05/B06 组合根（含 reopen 翻转写者） | B05/B06 接线落地批 |
| 320 | 未实现（欠账） | `src/server/crawl/counters.js:117` roundSnapshot（r3 E6：workCounts/newPages 直读 metricsFor 单一来源，无第二处判空） | 320 整轮可信抓取汇总…未知不以 0 代 | m2-node.txt | 服务段 @B05/B06；UI 段 TRS @M5 | 服务段 B05/B06；UI 段 B04（M5） |
| 435 | 未实现（欠账） | `src/server/crawl/counters.js:141` batchMetrics（r3 E6：kpis 由 workCounts/newPageTotal 派生，可信性判断唯一在 metricsFor `:80`） | 435 批次三指标…不可信算出为 null 不代 0；435（E6）反例：含不可核实 PID→三指标全 null＋workCounts 同源同值（r3）… | m2-node.txt | 服务段 @B05/B06；UI 段 BKC @M5 | 服务段 B05/B06；UI 段 B04（M5） |
| 825 | 已实现 | `src/server/logs/journal.js:12` RETENTION_MS（窗口唯一定义处）、`:62` append、`:72` 惰性清理、`:78` purge；`query.js:12` 查询同窗；`diagnostics.js:12` 导出先清后读 | 825 后台日志仅保留最近 30 天…；825 边界…；825 purge 幂等…；825/828（E3）：31 天前行 GET 不含、首次导出不含、导出后行已删；825-2 日志清理不影响长期管理记录… | m2-node.txt | —（生产链已成立） | B04（本批已具） |
| 826 | 已实现 | `src/server/logs/journal.js:18—33` SENSITIVE_PATTERNS（r2 E1：多 Cookie 值段/Basic+Digest/Proxy-Auth/Bearer/键值形态；r4 O1：认证头到行尾整行遮蔽＝合并 long/generic 为一条、Cookie 认引号串，模式 6→5 条；r5 R2-B1：`:15` SENSITIVE_KEY 补 `api[-_]?key`、`:28—30` 键值值 token 支持引号串，模式仍 5 条）、`:43` redact（唯一脱敏实现） | 826 密码/Cookie/令牌/代理认证等敏感凭据 0 出现…；826 反例（E1）：多 Cookie 项+Basic+Proxy-Auth 落库与导出两处 0 命中（unit＋integration）；826 日志含足够具体的错误与任务信息…；redact 是唯一脱敏实现：可独立调用、幂等；**r4 O1**：826 O1 反例（多参数 Digest nonce/response 不残留）、826 O1 反例（引号含空格与分号 Cookie 四标记 0 残留）、826 O1 幂等（两形态连续脱敏两次不变）、826 O1 回归（E1＋O1 合并多行样本 0 残留）；integration `logs-domain.test.js:147` 同用例加两 O1 样本、落库＋导出两处 0 命中（逐条改法与前后实测见 `m2-remediation-r4.md`）；**r5 R2-B1**：`826 R2-B1` 单测（`journal.test.js:151`）＋ `826 反例（E1/R2-B1）` 集成用例（`logs-domain.test.js:147`）在落库＋`POST /api/logs/export` 两条真路径断言 14 标记 0 命中，既有 13 类/E1/O1 断言未删未放宽（实测见 `m2-remediation-r5.md`、`m2-node.txt:632`） | m2-node.txt | —（生产链已成立） | B04（本批已具） |
| 827 | 已实现 | `src/server/logs/query.js:11` search + `routes.js:11` GET /api/logs + `LogsModal.vue:17` logs-search 可搜索输入／`:72` load()（UI 半区本批交付） | 827 GET /api/logs 可搜索：q 对 message 与 detail 全文包含、category 精确过滤（integration）；827 顶栏「日志」按钮打开居中可搜索模态（e2e） | m2-node.txt / m2-e2e.txt | —（生产链已成立） | B04（本批已具） |
| 828 | 已实现 | `src/server/logs/diagnostics.js:8` exportPackage（`:12` 先按窗口清理再读，r2 E3）+ `routes.js:53` POST /api/logs/export + `LogsModal.vue:10` 导出钮（logs-export）／`:87` exportPackage() | 828 手动导出脱敏诊断包：30 天窗全量、脱敏复核、导出动作落审计记录（integration）；828 模态内手动导出脱敏诊断包可用（e2e）；**r5 R2-B1**：导出真路径结构化 `api_key`／带空格引号密码 0 残留（`logs-domain.test.js:147` 真路径 2、`m2-remediation-r5.md` 两真路径探针） | m2-node.txt / m2-e2e.txt | —（生产链已成立） | B04（本批已具） |
| 1078 | 已实现 | 跟随 828：导出本体即 `diagnostics.js:8` exportPackage，无单独实现（`rule-table.md` seq 1078 原文支撑） | 同 828（派单明确 1078 不单独实现，落点与证据与 828 共用）；**r5 R2-B1** 导出侧 0 命中证据随 828 同一证据链换新 | m2-node.txt / m2-e2e.txt | —（生产链已成立） | B04（本批已具） |
| 1104 | 未实现（欠账） | 已交付半区：`src/web/shell/error-report.js:12/19/28` ERP 三源捕获＋pagehide 强制 flush（r2 E2）、`src/web/main.js:21` 真实 send 的 fetch 带 `keepalive: true`（r3 E2：卸载中不被浏览器中止，证据＝源码字面可 grep）、`routes.js:44` 同字段契约落库（kind/location/at 入 detail_json）、journal 唯一写者同表载体；缺口：crawl/task/port/platform 四类生产写者缺位 | 1104（E2）装配后真实入口：install→onerror→pagehide flush→POST→落库，kind/location/at 可读回；1104 前端异常采集→传输→脱敏→持久化链…；1104 逐类持久化载体（唯一写者同表）；828/1104 无独立页面枚举 0 命中（e2e） | m2-node.txt / m2-e2e.txt | 四类写者 @B05/B06 组合根接线（随 engine/queue 落线经 journal.append 落账） | B05/B06 接线落地批 |

注：除 199 外，其余 11 条欠账行的「实现位置」与用例名描述的是**已交付半区**（规格函数/单测/持久化面）与验证该半区的用例；这些用例通过不改变整行「未实现（欠账）」判定（`BATCH_PLAN.md:218`「只有规格函数 + 单测而无生产调用方，不算乙成立」）。**199（r5 改判理由）**：该口径缺「本轮联网取得」事实载体，冒充产出与 4 个冒充口径用例已删除，本 M 不承载该口径的纯函数或用例（查证输出见 `m2-remediation-r5.md`）；需抓取侧写入本轮取得事实（去向 @B05/B06），判定仍为「未实现（欠账）」。判定计数不变（12 行）。

## 3. 测试输出原文摘录（全文见证据文件）

`node --test`（**全量发现口径**，`artifacts/B04/evidence/m2-node.txt` 内 `node --test` 段原文；r5 整改后覆盖重跑）：

```
ℹ tests 741
ℹ suites 0
ℹ pass 740
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 10972.3561
```

（r3 为 740/739/0/1，r4 新增 4 个 `826 O1` 单测故 744/743；r5 删 4 个 199 冒充口径用例、加 1 个 `826 R2-B1` 单测，净 −3 → **741/740/0/1**。二审 r2 复跑曾因沙箱禁止临时目录触发 `EPERM: mkdtemp` 致 428 fail，本轮在同一环境复跑 **0 fail、退出码 0、无 EPERM**，故采用本轮 741/740 实数。先前报告口径为 glob `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`＝643/642/0/1；差值系默认发现多扫 `tests/` 其余 `*.test.js`——一审 O2 已登记，本版统一用全量口径。）

`npx playwright test tests/e2e/dashboard/logs-modal.spec.js`（`artifacts/B04/evidence/m2-e2e.txt` 原文）：

```
  ok 1 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:31:1 › 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (602ms)
  ok 2 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:52:1 › 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (400ms)
  ok 3 [chromium] › tests\e2e\dashboard\logs-modal.spec.js:67:1 › 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (451ms)

  3 passed (3.7s)
```

（r5 复跑，3 passed 维持；本轮无 `src/web/*` 改动，dist/web 沿用现有构建。）

迁移证据（E4 整改，`artifacts/B04/evidence/m2-migrate.txt` 原文摘录）：既有库 `.data/r275.db` 迁移前 `user_version=11`、`crawl_work` 无 settlement 列 → `migrate()` 返回 12 → `crawl_work cols …,settlement`、表清单含 `crawl_round_stat` → `repository.listSettledWorks(1)`＝`[]`、`appendRoundStat` 成功落行（id=1）；全新库（临时目录）`user_version 0→12`，同样三组输出＋两条写路径成功。两条并列全文见该证据文件。

其余 gate 机器原文（r5 复跑，count / keys / PASS 数字与 r3 一致；新增 R2-B2 硬门一行）：

```
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 } → 0
grep -rn "validDetails\|validDetailCount" src tests → grep-exit=1（0 命中，R2-B2 硬门）
node tools/verify-readers.mjs      → PASS ZERO-READER keys=674
node tools/verify-batch-table.mjs B04 → PASS BATCH-TABLE B04（统计：未实现 312 / 已实现 2 / 待依赖 1）
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
```

skipped 1＝既有 `r5 B1 监听不过`（候选口全部被外部占用时环境不可构造的退化分支），非本 M 引入。

## 4. 五项逐条自证

**① 功能完整**：17 行按段级最严口径判定——已实现 5（825/826/827/828/1078，生产链 `main.js:41—44` import → `:221—224` 装配 → `:256` `...createLogRoutes({ journal: logJournal, query: logQuery, diagnostics: logDiagnostics })`（唯一命中）→`logs/*`→真库；r2 E1/E2/E3 修复后脱敏/保留窗/异常链均真通）、未实现（欠账）12（统计/结算域 11 行乙段生产调用链缺位＋1104 四类 writer 缺位），逐行落点/用例/归属三列见 §2 表；未交付项逐条有归属（`@B05/B06` 组合根、UI 段 `@M4/M5`）。gate 全绿（§3 原文）。**不声明**「主落点全部交付」；已交付半区与整行判定分账；不为凑「已实现」数放宽（1104 由 6 降至欠账）。r5 补充：199 除乙段生产链缺位外另缺「本轮联网取得」事实载体（冒充产出已删，查证见 `m2-remediation-r5.md`），仍判欠账、去向 @B05/B06；826/828/1078 凭落库＋导出两条真路径 0 命中证据换新证据、维持已实现（判定由证据决定，不放宽凑数、不收紧避责）。

**② 模块化**：改动面单文件最大 18893 B（`counters-settlement.test.js`）≤ 20000 B（§1 清单逐件字节，r5 整改后实测 `>20000 B` count=0）。依赖单向：`logs/*` 内 query/diagnostics 只依赖 db 与 journal 的常量/实例（不 import `crawl/*`）；crawl→platform 只读（`versions.listByWork`，组合根与测试夹具同源注入）；web→api→routes→服务/纯函数→repository→db。日志域可脱离 UI 测试（journal/query/diagnostics 均以 `{db}` 直注入 integration）。

**③ 禁止补丁套补丁**：统计口径唯一经 counters.js、结算唯一经 settlement.settleRound（唯一调用链 rounds.closeIfIdle）、脱敏唯一经 journal.redact（diagnostics 复用同一实现并有幂等用例；r2 E1 在该唯一实现内补全模式，未建第二套脱敏器）、保留窗唯一经 journal.RETENTION_MS（query/diagnostics 引用不复制数值；导出先清后读复用 journal.purge，无定时器）、日志查询唯一经 query.search（routes 与 diagnostics 共用）、011 唯一写者 journal.js、010 五表唯一写者 crawl/repository.js。r1 整改：E4 把 M2 增量从已应用的 010 迁出为独立 `012`（消除「后置修缮基线」），E3 删除 `typeof listVersions === 'function'` 兼容回退。r2 整改：E6 只改 KPI 可信性表示（E5 当时误以 validDetailCount 承载 199，r5 已删除）。无覆写、无旁路。r3 整改：完整性与本轮新增**复用 settlement.classifyPidPages 唯一判定器**（不复制完整性规则、不建第二个计数口径）；E6 可信性判断（unknown.length）收敛到 metricsFor 一处，roundSnapshot/batchMetrics 直读不再各写一遍判空；E2 只给既有 send 的 fetch 加 `keepalive` 属性（不建第二套发送路径、不改 error-report 契约）。r5 整改：删除以「新版本行／版本页存在」冒充「本轮联网取得」的产出及其 `pFacts`／`sources.P.validDetails` 赋值，`grep -rn "validDetails\|validDetailCount" src tests` 0 命中；826 两处泄漏仍只在 `journal.js` 唯一实现内收紧值边界、模式仍 5 条。无覆写、无旁路、无后置修缮基线。

**④ 禁止给不存在的东西加判定**：`countPendingSettleWorks` 零读者公开面已删除；E3 删除 `typeof…:null` 回退分支与 `measured:false`「未接线」语义（P 来源不得再有未接线分支），连带删除 `counters.js` 中因此不可达的 `'unwired'` unknown 分支（现恒 `'pending_or_unverified'`）；Y/D 无版本行保留为真实事实分支（单图帖页身份＝登记本身），非推算。r2：E6 未知作品时 KPI 置 null（不拿子集整数冒充总量，确证为零才给 0）。r3：E6 单一表示——未知时 workCounts/newPageTotal 在 metricsFor 一处置 null，roundSnapshot 与 batchMetrics 同源同值（integration 断言两者一致）；E2 keepalive 是真实浏览器卸载语义（fetch 规范），非虚构分支。ERP 载荷只四字段。`reopen` 为原件＋两审 PASS 方案要求的合法状态机声明（一审 Q1 已裁），其写者缺位在 §5⑤ 登记，不冒充已运行。r5：删除以「新版本行／版本页存在」冒充「本轮联网取得」的判定——查证确认现行工程无任何「本轮联网取得」事实载体（迁移列／`revisited`／`work_meta.updated_at` 四段查证见 `m2-remediation-r5.md`），不编造载体、不伪造新版本行、不改写旧行时间戳；`grep -rn "validDetails\|validDetailCount" src tests` 0 命中，199 如实登记欠账、去向 @B05/B06。826 结构化 `api_key` 与带空格引号密码两处泄漏只在唯一脱敏实现内收紧值边界，不新增模式条数。

**⑤ 必须留下良好的修改空间**：模态宿主放 App.vue 既有 modal-host（与 SourceManagerModal 同位）；会话态进既有 uiState（项目「不建第二套会话态」约束）；迁移编号归属按已修订方案 §4「编号硬约束」单一权威（引用不复述）：已落 `010/011/012`，预留 `013_port_observation`＝M3、`014_ui_pref`＝M4、`015_crawl_participation`＝M5（显式分配表；**号序必须与落地序一致且严格递增**，理由见方案 §4：`PRAGMA user_version` 只推进到已应用最大号，后落地的低号文件被 `version <= current` 静默跳过）；守卫测试登记项均为单行登记＋注明依据 seq。

### 施工中修复的三个真实缺陷（非补丁，均为根因修）

- e2e 828 超时：LogsModal 原嵌在 AppBar（v-toolbar 内容盒内）导致 fixed 模态几何失效（元素在视口外）。修法＝按既有同类构件（SourceManagerModal）结构移到 App.vue modal-host 宿主，AppBar 经 store 开合——不是给元素加坐标补丁。
- e2e 计数断言非确定：log_entry 持久化使种子跨轮累积。修法＝种子加每轮唯一 token，按 token 检索断言——不是清库（`.data/r275.db` 禁删）。
- 夹具句柄守卫：`db.open()` 是 node:sqlite 的打开方法而非状态查询。修法＝try/catch 收口已关闭句柄。

## 5. 未完成 / 缺口清单（不自判「已实现」）

1. **engine/组合根生产接线缺位（主导欠账，E1）**：`createEngine` 全 src 无生产调用方（仅 `engine.js:8` 定义）；`rounds.closeIfIdle` 唯一调用点在 `engine.js:114`（engine 内）；`counters.roundMetrics`/`batchMetrics` 全 src 零读者（仅 integration 消费）。受影响 11 行：197/198/199/200/205/207/210/248/259/320/435。**去向：@B05/B06 组合根接线**（先例＝`m1-report.md` §5-1 的 617 改判）；最终验收证据所在批＝B05/B06 接线落地批（见 §2 归属三列）。**r5 补充（199 独立缺段）**：**缺本轮联网取得事实载体**——`work_version.created_at` 只在内容变化时出新行，`admission.js:141—143` 的 `revisited` 不落任何行，`work_meta.updated_at` 只由标签写入触发；需抓取侧写入本轮取得事实（去向 @B05/B06）。冒充产出与 4 个冒充口径用例已删除，`grep -rn "validDetails\|validDetailCount" src tests` 0 命中；查证输出与改法见 `m2-remediation-r5.md`。**1104 另有独立缺段，见第 5 项。**
2. **`listVersions` 未注入（E3，已在本轮整改）**：`src/server/main.js:210-211` 已注入 `createVersions(db).listByWork`；`settlement.js:65` 改为直接调用注入函数，`typeof` 回退分支与 `measured:false` 未接线语义已删；测试夹具同源必填注入（`_crawl-fixture.js:24`、`rounds.test.js:23`、`counters-settlement.test.js:27/30`）；integration 新增装配路径用例「E3 组合根装配路径下 P 来源页事实实测全集：main.js 同源注入（createVersions.listByWork），P 页行在册即 totalKnown=true」（`counters-settlement.test.js:69-81`）。全量 `node --test` 复跑证据（当时 734 pass；当前全量 gate 741/740，见 §3）。**注**：end-to-end 生产链上 P 实测仍受第 1 项 engine 接线缺位约束，B05/B06 落线后按 `:248` 补两次扫描。
3. **迁移编号变动（E4，已在本轮整改；编号约束已并入方案并按二审 r1 E4 修订为显式分配）**：M2 增量实际落点＝`src/server/db/migrations/012_crawl_settlement.sql`（1550 B）；`010_crawl.sql` 已回退为 M1 已入库原状。编号归属以**已修订的 `construction-plan.md`** 为准：§4「编号硬约束」新增**迁移号显式分配表**（唯一权威表示）——`013_port_observation.sql`＝M3、`014_ui_pref.sql`＝M4、`015_crawl_participation.sql`＝M5；**号序必须与落地序一致且严格递增**（`PRAGMA user_version` 只推进到已应用最大号，后落地的低号被 `version <= current` 静默跳过，fail-fast 不触发）；原「新增迁移一律取当前最大号 + 1」规则**作废**；同一号只归一个里程碑，禁止插号、禁止回头补低号。§4 表同步把 `crawl_round_stat` 归到 `012_crawl_settlement.sql`，`port_observation`／`crawl_participation` 各自预留号独立迁移、不追加进 010。ui_pref 非本 M 范围，不自行实现。两条实跑证据（既有库 v11→12、全新库 v0→12，均含 `listSettledWorks`/`appendRoundStat` 写路径成功）＝`evidence/m2-migrate.txt`。
4. **010 追加问题（E4，已在本轮整改）**：一审实测 `.data/r275.db` 停在 `user_version=11`（011 已应用），追加进 010 的 M2 增量在该库永被跳过——已回退，改由 012 承载；迁移后该库实测 `PRAGMA user_version=12`、`crawl_work` 含 `settlement` 列、表清单含 `crawl_round_stat`（`m2-migrate.txt` 既有库段）。
5. **无写者的枚举值与类目（O4/O5；r2 后并入 1104 欠账）**：① `settlement='reopen'` 无 M2 写者（合法状态机声明，一审 Q1 已裁）——「后续补抓翻转」随 engine 生产接线落地，**去向 @B05/B06**；② `011_logs.category` 的 `crawl/task/port/platform` 四类无生产写者（生产写者仅 `ui`：ERP 链 `routes.js:21/44` 与导出审计 `diagnostics.js:14`）——这正是 1104 判「未实现（欠账）」的缺段（§2 表）；逐类载体经唯一写者 journal 同表已验（integration `1104 逐类持久化载体` 用例），**去向＝各域域内 writer 随 engine/queue 等接线批经 journal.append 落账（@B05/B06）**。
6. **205/207/320/435 的 UI 次落点**（205→TLR 轮次摘要、207→TH 顶栏、320→TRS 汇总卡、435→BKC 批次卡）属 M4/M5。本 M 只交付服务端半区，未为其建任何 UI 空壳（`web/dashboard/` 下本 M 只新增 LogsModal.vue 一件）。这四行**不得记整行已实现**（已并入 §2 判定列）。
7. **1078**：派单明确跟随 828 不单独实现；落点与证据与 828 共用（diagnostics.exportPackage），记账时按 828 同一证据链处理。
8. **`roundMetrics`/`batchMetrics` 全 src 零读者（TEST_ONLY）**：`verify-readers` 工具只扫模块级导出，不覆盖工厂返回对象方法——该缺位随第 1 项接线消除，接线后成为 src 读点（现 TEST_ONLY 不阻断）。
9. **前端端到端异常采集只在 integration 层验证**（error-report 缓冲→POST→脱敏→落库真链）；浏览器内 onerror/unhandledrejection/Vue errorHandler 的实际触发面无 e2e 用例（派单 e2e 范围仅 827/828/1104 页面枚举）。若二审认为需 e2e 补证，属新增范围，本 M 未做。
10. **`.data/r275.db` 已含历史 e2e 种子行与审计行、及本轮迁移证据写入的一条 `crawl_round_stat` probe 行**（id=1，`m2-migrate.txt` 既有库段，派单明确要求的写路径实跑）。按禁令未删除该库；这些行属真实日志/快照保留策略范围内，不构成缺口，仅如实报告。
11. **dist/web 已重建**（`npm run build`，e2e 依赖）；构建产物不入 src/tests 计量。仓库是否提交 dist 不由本 M 决定（禁 git 操作），留主控处置。
