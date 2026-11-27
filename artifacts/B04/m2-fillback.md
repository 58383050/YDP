# B04 · M2 记账出口（fill.json ＋ rule-table.md 的 17 行回填）

派单判据＝项目最高要求五项原文（`AGENTS.md` 顶部照抄，PASS 须五项同时成立）。

唯一输入＝`artifacts/B04/m2-report.md` §2 的 17 行判定表（**以一审 r7 PASS/0、二审 r4 PASS/0 时点的现行版为准**）。判定分布照抄不改：**已实现 5**（825/826/827/828/1078）、**未实现（欠账） 12**、待依赖 0、不涉及 0。

## 0. 回填过程如实记录（一处偏差及其纠正）

- 回填开篇误以 r3 时点的旧版报告 §2 为底稿；写完 17 行后核对现行文件时发现 `m2-report.md` 已随 r4—r7 轮演进（199 纯函数与 4 个冒充用例已删、journal/routes 行号变更、826/828 增 O1/R2-B1 证据）。**随即以现行报告 §2 重核全部 17 行并改正 11 处引用**（197 聚合行号 `counters.js:43`、199 整行重写、210 `:92`、248/435 `:141`、320 `:117`、435 metricsFor `:80`、825 journal `:62/:72/:78`、826 `:18—33/:43`＋O1/R2-B1 用例、828 `routes.js:53`＋r5 真路径证据、1078 随 828 换新）；每处引用都经 `grep -n` 对现行 `src/`／`tests/` 实证（checkedStat `counters.js:14`、roundMetrics `:92`、roundSnapshot `:117`、batchMetrics `:141`、RETENTION_MS `journal.js:12`、SENSITIVE_PATTERNS `:18—33`、redact `:43`、`routes.js:11/:53`、全部被引用例名逐条在案）。
- 引用的 4 个已删 199 用例（E5·r3 系列）在送审稿之前已全部剔除；交付稿 199 行只写「本 M 不承载该口径的纯函数或用例」＋ r5 查证证据（`m2-remediation-r5.md`、`grep validDetail src tests`＝0 命中）。
- 本轮未改 `m2-report.md`（其 §3 已与 `m2-node.txt` 一致：tests 741 / pass 740 / fail 0 / skipped 1）。

## 1. 17 行回填对照表（与报告 §2 逐行一致）

| seq | 状态 | loc 摘要 | ev 用例名（全名见 fill.json） | depends |
|---|---|---|---|---|
| 197 | 未实现 | 已交付：counters.js:14 checkedStat＋聚合 :43；缺口：聚合器无生产调用方（engine 未接线）；去向 @B05/B06 | 197 Y 来源实际检查作品数按本轮不同 Y 作品 ID 去重…／197 跨重启续跑同批次不混计…／197 检查数与保留数两项统计独立（G143 Y02=C 两项不混算） | @B05/B06 |
| 198 | 未实现 | 已交付：counters.js:22 retainedCount（work.id 去重基底）；缺口：同上 | 198 Y 筛选后保留数＝归并后本轮实际新增…／198 反例：Y 初筛合格数/请求数/下载张数不得称最终保留… | @B05/B06 |
| 199 | 未实现 | 缺本轮联网取得事实载体（work_version.created_at 只在内容变化时出新行、admission.js:141—143 revisited 不落行）；本 M 不承载该口径的纯函数或用例（m2-remediation-r5.md） | —（r5 删除该口径 4 个冒充用例；m2-node.txt 内存留全量 gate 与 grep 0 命中证据） | @B05/B06 |
| 200 | 未实现 | 已交付：counters.js:22 retainedCount（work.id 去重基底 :10）；缺口：同 197 | 200 P 最终合格数＝跨源归并后本轮实际新增作品，非候选 PID 总数或图片文件数 | @B05/B06 |
| 205 | 未实现 | 已交付：settlement.js:24 classifyPidPages＋counters workCounts（r3 E6 单一表示）；缺口：服务段 engine 未接线＋UI 段 TLR 未交付 | 205 完整判定…／205 旧有页绝不冒充本轮新增…／205 部分归类…／205 反例×2 | @B05/B06、@M4 |
| 207 | 未实现 | 已交付：rounds.js:48 closeIfIdle→appendRoundStat＋repository.js:237/245；缺口：closeIfIdle 唯一调用点在 engine 内＋UI 段 TH 未交付 | 207/259-3 各轮真实统计快照独立保留…／E3 组合根装配路径下 P 来源页事实实测全集… | @B05/B06、@M4 |
| 210 | 未实现 | 已交付：counters.js:92 roundMetrics（只聚合 settled 行）；缺口：聚合器无生产调用方 | 210 P 来源单 PID 本轮处理结束后才把该 PID 成果计入本轮统计… | @B05/B06 |
| 248 | 未实现 | 已交付：repository.js:214 listPriorRecordedKeysOutsideBatch＋counters.js:141 batchMetrics；缺口：聚合器无生产调用方 | 248 汇总按同一可靠身份抓取批次去重累计…／248 昨天已结束的其它真实批次不混入…／614/248 批次身份跨重启延续…（rounds.test.js） | @B05/B06 |
| 259 | 未实现 | 已交付：settlement.js:85 settleRound＋唯一结算位 rounds.js:47 closeIfIdle＋012 settlement 列；缺口：engine 无生产装配（reopen 翻转写者同随） | 259 可自动恢复重试期间该 PID 成果暂保持待结算…／259 有可信终止事实后按实际已收录页结算… | @B05/B06 |
| 320 | 未实现 | 已交付：counters.js:117 roundSnapshot（r3 E6 直读单一来源）＋repository.js:245 listRoundStats；缺口：服务段 engine 未接线＋UI 段 TRS 未交付 | 320 整轮可信抓取汇总…未知不以 0 代 | @B05/B06、@M5 |
| 435 | 未实现 | 已交付：counters.js:141 batchMetrics（r3 E6 kpis 派生，可信性唯一在 metricsFor :80）；缺口：服务段 engine 未接线＋UI 段 BKC 未交付 | 435 批次三指标…／435（E6）反例：含不可核实 PID→三指标全 null… | @B05/B06、@M5 |
| 825 | 已实现 | journal.js:12 RETENTION_MS（唯一窗口定义）、:62 append、:72 惰性清理、:78 purge；query.js:12 查询同窗；diagnostics.js:12 导出先清后读；生产链 main.js:41—44→:221—224→:256 唯一 createLogRoutes 字面 | 825 后台日志仅保留最近 30 天…／825 边界…／825 purge 幂等…／825/828（E3）…／825-2 日志清理不影响长期管理记录…（journal.test.js＋logs-domain.test.js） | — |
| 826 | 已实现 | journal.js:18—33 SENSITIVE_PATTERNS（r2 E1＋r4 O1＋r5 R2-B1）＋:43 redact（唯一脱敏实现、幂等） | 826 密码/Cookie/令牌…0 出现…／826 反例（E1）…／826 日志含足够具体的错误与任务信息…／826 O1 反例×2／826 O1 幂等／826 O1 回归／826 R2-B1…／826 反例（E1/R2-B1）integration（logs-domain.test.js:147） | — |
| 827 | 已实现 | query.js:11 search＋routes.js:11 GET /api/logs＋LogsModal.vue:17 logs-search／:72 load() | 827 GET /api/logs 可搜索…（integration）／827 顶栏「日志」按钮打开居中可搜索模态…（e2e） | — |
| 828 | 已实现 | diagnostics.js:8 exportPackage（:12 先清后读）＋routes.js:53 POST /api/logs/export＋LogsModal.vue:10 logs-export／:87 | 828 手动导出脱敏诊断包…（integration）／r5 R2-B1 导出真路径 0 残留（logs-domain.test.js:147）／828 模态内手动导出脱敏诊断包可用…（e2e） | — |
| 1078 | 已实现 | 跟随 828：导出本体即 diagnostics.js:8 exportPackage，无单独实现 | 同 828（r5 R2-B1 导出侧证据随 828 同一证据链换新） | — |
| 1104 | 未实现 | 已交付：error-report.js:12/19/28 ERP 三源＋pagehide 强制 flush＋main.js:21 keepalive: true（r3 E2）＋routes.js:44 同字段契约＋journal 唯一写者同表；缺口：crawl/task/port/platform 四类生产写者缺位 | 1104（E2）装配后真实入口…／1104 逐类持久化载体…／1104 前端异常采集→传输→脱敏→持久化链…／828/1104 无独立页面枚举 0 命中（e2e） | @B05/B06 |

depends 数组只写报告「归属」列已有去向：197/198/199/200/210/248/259/1104→`["@B05/B06"]`；205/207→`["@B05/B06","@M4"]`（UI 段 TLR/TH）；320/435→`["@B05/B06","@M5"]`（UI 段 TRS/BKC）。status 一律不写「待依赖」（`BATCH_PLAN.md:219(b)`）。5 行已实现的 plan 末句改「判已实现」，其余 12 行保持「判未实现」；原件坐标（G_CURRENT_EFFECTIVE_CLEAN.json:1276 等）逐行保留，本批证据只追加不删改。

## 2. 校验器末行原文（2026-11-11 实跑）

```
node tools/verify-batch-table.mjs B04
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 307 / 已实现 7 / 待依赖 1
PASS BATCH-TABLE B04

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-plan.mjs
PASS V1–V7
```

统计行＝**已实现 7 / 未实现 307 / 待依赖 1**，与派单预期一致（原 2/312/1，17 行中 5 行转已实现）。

回归（证明没碰坏产品代码）：

```
node --test        → ℹ tests 741 / ℹ pass 740 / ℹ fail 0 / ℹ skipped 1（skipped＝既有 r5 B1 环境退化分支）
Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000 → 0
```

## 3. 改动面证据

- `git diff --stat -- artifacts/B04/fill.json artifacts/B04/rule-table.md`：`fill.json 346 ±`、`rule-table.md 99 ±`（对 HEAD 的累计差，含此前 M1 记账与 M2 各整改轮的同一两文件改动；本轮增量＝17 行回填＋1 条 notes）。
- 本轮实际写入仅三份：`fill.json`（17 行＋notes 1 条）、`rule-table.md`（`node tools/export-batch-table.mjs B04` 机械再生成，未手改）、`m2-fillback.md`（本报告）。mtime 排序：`rule-table.md`、`fill.json` 最新，其后为 r4/r5 轮文件。
- `git status --porcelain -uall -- src/ tests/`＝**27 行**，与 r7 送审候选一致（派单 §0 已核自一审 r7 起 0 变动）；`src/server/crawl/counters.js`、`tests/unit/crawl/counters.test.js` 等 27 件本轮零触碰（被引用行号/用例名均经 grep 对当前文件实证）。
- 未改：`src/`、`tests/`、迁移、`construction-plan.md`、`ledger/`、`m2-report.md`、校验器。

## 4. 五项逐条自证

1. **功能完整**：17 行逐行有判定＋实现位置＋全名用例＋证据文件，与报告 §2 逐行对照一致（§1 表）；判定分布原样照抄（5 已实现／12 欠账），不丢 seq 覆盖（T2 315 条顺序一致）；每条引用经现行文件 grep 实证（§0）。
2. **模块化**：只动两份记账文件＋本报告，机械生成 rule-table 保证单一数据源（fill.json 唯一事实，导出器唯一生成路径）；`node --test` 0 fail、size count=0 复跑证明产品代码零扰动。
3. **禁止补丁套补丁**：回填不建第二套判定——判定、loc、ev 全部取自两审 PASS 的报告 §2，未自行改判、未新增口径；发现引用过时（r4—r7 演进）是**对齐权威来源**而非另立表示。
4. **禁止给不存在的东西加判定**：已删除的 199 纯函数与 4 个用例不再被引用为证据（grep 0 命中后改记「不承载＋查证输出」）；不写不存在的生产链为已实现（12 行仍欠账）；`待依赖` 0（无生产链不写待依赖，`:219(b)`）。
5. **必须留下良好的修改空间**：同一事实单一表示——判定只活在 fill.json，rule-table 由导出器机械派生；depends 只收报告已有去向不新猜；notes 一条汇总本轮口径，后续批次回填可循同一形态（「已交付：…；缺口：…；去向 …」同 M1 行）。

## 5. 未做 / 存疑

1. `fill.json` 对 HEAD 的 diff 含 M1 记账与 M2 各轮的累计改动（文件自入库后未提交过）；本轮增量无法用 `git diff` 单独切出，以 mtime＋改动清单（§3）如实呈现。
2. rule-table.md 由导出器再生后对 HEAD 亦为累计差；与 fill.json 逐字一致由 T4/T5/T7 机检保证。
