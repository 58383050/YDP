# B04 · M1 记账出口报告（fill.json 三十行回填）

FINAL: 30/30 已回填

> 执行：主控本会话（记账单，非编码）。回填范围＝`artifacts/B04/fill.json` 30 键（seq 614—639、1032、1033、1038、1067）＋ `notes` 末尾追加 1 条；`artifacts/B04/rule-table.md` 由 `node tools/export-batch-table.mjs B04` 机械重生成，未手改。判定来源＝`artifacts/B04/m1-report.md` §2（二审 r4 PASS/0，`artifacts/B04/m1-second-review-r4.md`），逐行照抄，未自行改判任何一行。**记账整改 r1（2026-11-11）**：按二审 `m1-fillback-second-review-r1.md` E01/E02 更新 617（改判未实现）、625（锚点完整字面）两行，其余 28 行逐字未动，见 `m1-fillback-remediation-r1.md`。

## 1. 三十行回填表（与 fill.json 逐键一致）

| seq | 规则 | status | loc 摘要 | ev 摘要 |
|---:|---|---|---|---|
| 614 | GM-048 | 已实现 | `rounds.js:15 ensureStartupRound() ← main.js 启动链 .then(() => crawlStartup.register())`（两分支字面各 grep -c=1） | rounds.test.js「614 已收录画师的新作品自动检查仅在应用启动时按既有调度触发…」；node --test → tests 699 / pass 698 / fail 0 |
| 615 | GM-050 | 未实现（欠账） | 已交付：scheduler.js:71 failRetryable＋engine.js:88—91/122—131（createEngine 内）；缺口：组合根接线；去向 @B05/B06 | engine-egress「615 批量抓取…」、scheduler「615/632 失败任务独立自动重试…」；去向 @B05/B06 |
| 616 | GM-058 | 未实现（欠账） | 已交付：rounds.js:15＋scheduler.js:78 recover＋main.js register() 内双 recover（回队半区已接线）；缺口：「恢复后接续执行」drain 触发无生产调用链；去向 @B05/B06 | rounds.test.js「616/621 后台重启后恢复…」；去向 @B05/B06 |
| 617 | GM-059 | 未实现（欠账） | 已交付：scope.js:7 decideFetchMode 经 main.js 启动登记写入 task.scope；缺口：按 scope 的实际取数执行段（engine 无生产装配）；去向 @B05/B06 | scope.test.js 617×3 例＋rounds.test.js「619 启动登记重复执行…；617 范围判定…」；去向 @B05/B06 |
| 618 | GM-091 | 未实现（欠账） | 本 M 无代码（主落点 TP UI）；M1 侧证＝routes.js 仅 1 端点枚举 0 命中（甲类缺席可证）；去向 @M4 | rescan-queue「627 负向…路由枚举 0 命中…」（M1 侧证）；去向 @M4 |
| 619 | GM-126 | 已实现 | `scheduler.js:26 ensureTask()（进行中不重复建）← main.js 启动登记链` | scheduler.test.js「619 抓取任务正在进行时连续触发刷新不重复创建…」＋rounds.test.js「619 启动登记重复执行…」；node --test → tests 699 / pass 698 / fail 0 |
| 620 | GM-138 | 未实现（欠账） | 已交付：gates.js:30—47 applySimilarity（引用 636 单一实现）；缺口：createGates 组合根接线；去向 @B05/B06 | gates.test.js「620/636 未过 GM-324…」「620 同画师作品入流必经 GM-324 门槛…」；去向 @B05/B06 |
| 621 | GM-144 | 未实现（欠账） | 已交付：engine.js:94—99＋010_crawl.sql progress_json＋scheduler.js:78；缺口：engine 执行链生产调用链；去向 @B05/B06 | engine.test.js 621＋SUP-05/D019-3×2、rounds.test.js「616/621 …」；去向 @B05/B06 |
| 622 | GM-145 | 未实现（欠账） | 已交付：engine.js:88—91 失败不阻塞（引擎半区）；缺口：TSP UI 主落点＋引擎半区无生产调用方；去向 @M4 | engine-egress「615 批量抓取…」（引擎半区证）；去向 @M4 |
| 623 | GM-146 | 未实现（欠账） | 已交付：gates.js:63—67 routeDiscovery→merge_current；缺口：分派生产调用方（B02 链组合根接缝）；去向 @M3 | gates.test.js「623 同画师一轮正在处理时发现的同期新图并入该轮…」＋gates-flow「623 …并入该轮候选…」；去向 @M3 |
| 624 | GM-218 | 未实现（欠账） | 已交付：scope.js:14 isManaged（单一实现）＋routes.js:18 拒绝未管理（有生产链）；缺口：revisited 只补缺漏执行段（engine 执行链）；去向 @B05/B06 | scope.test.js「624 全量重扫限已管理画师…」、rescan-queue「625 …；624 未管理画师被拒」、gates-flow「639 …」（revisited 只补缺漏）；去向 @B05/B06 |
| 625 | GM-219 | 待依赖 @M4 | `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })`（main.js 唯一命中，当前在 :240）→ routes.js:23 queue.submit → queue.js:12 → repository.js:185 enqueueRescan（服务半区生产链；routes.js:18 为资格检查）；UI 半区随 M4；`depends: ["@M4"]` | rescan-queue「625 画师全量重扫提交经 rescan_queue 落账…；624 未管理画师被拒」；depends @M4（右键菜单与确认 UI） |
| 626 | GM-220 | 未实现（欠账） | 已交付：queue.js:12 submit＋repository.js:185 合并＋engine.js:138 增量进行中不启动；缺口：增量完成后 kick 触发半区；去向 @B05/B06 | queue.test.js「626/634 同画师重复提交合并…」、rescan-queue「626 增量进行中不启动重扫；完成后由调用方 kick…」；去向 @B05/B06 |
| 627 | GM-221 | 未实现（欠账） | 已交付：负向半区（无取消导出与端点，甲类）＋repository.js:200 claim 防重；缺口：claim 防重执行段在 engine 执行链；去向 @B05/B06 | queue.test.js「627 已确认排队与旧任务归并…」「627 负向…」、rescan-queue「627 负向…路由枚举 0 命中…」；去向 @B05/B06 |
| 628 | GM-222 | 未实现（欠账） | 已交付：queue.js:18 recover（main.js 已接线）＋010 rescan_queue 持久；缺口：「恢复排队执行」段；去向 @B05/B06 | queue.test.js「628 等待中的全量重扫在后端重启后…」、rounds.test.js「628/631 …」；去向 @B05/B06 |
| 629 | GM-223 | 未实现（欠账） | 本 M 无代码（主落点 ROWST UI）；去向 @M4 | M1 无本条用例（本 M 无该条义务段交付）；去向 @M4 |
| 630 | GM-232 | 未实现（欠账） | 已交付：engine.js:147—159 done 结算（队列半区）；缺口：结算半区无生产调用方＋LJ 日志半区未交付；去向 @B05/B06＋@M2 | queue.test.js「630 队列半区：全量重扫完成置 done…」；去向 @B05/B06＋@M2 |
| 631 | GM-233 | 未实现（欠账） | 已交付：repository.js:200 claimNextRescan（id 序＝确认先后）；缺口：FIFO 认领在 engine 重扫执行链；去向 @B05/B06 | queue.test.js「631 多画师按用户确认提交先后 FIFO 执行序」、rescan-queue「631 多画师乱序提交…」；去向 @B05/B06 |
| 632 | GM-234 | 未实现（欠账） | 已交付：repository.js:209 promoteFailedRescan＋engine.js:143—144 独立回队重试；缺口：持续重试触发源；去向 @B05/B06 | scheduler.test.js「615/632 …」、rescan-queue「632 重扫失败独立回队…」；去向 @B05/B06 |
| 633 | GM-241 | 未实现（欠账） | 已交付：queue.js:12 单一提交口＋结构核（rescan_queue 唯一队列表）；缺口：共用 FIFO 执行段；去向 @B05/B06 | queue.test.js「633 自动恢复账号补扫与用户手动全量重扫共用同一 FIFO 队列…」、rescan-queue「633/634 …」；去向 @B05/B06 |
| 634 | GM-242 | 未实现（欠账） | 已交付：repository.js:185—199 合并保留最早位（有生产链）；缺口：「不漏范围」执行承载段；去向 @B05/B06 | queue.test.js「626/634 …」、rescan-queue「633/634 …不漏范围」；去向 @B05/B06 |
| 635 | GM-315 | 未实现（欠账） | 已交付：engine.js:47—50 前置＋gates.js:30 失败不入流＋无排除/跳过写路径（甲类）；缺口：执行本体＝seq 747—749（B06）＋gates 无生产调用方；去向 @B06 | gates-flow「635 服务器半区：入流时机遵守 GM-324/325 单一门槛；无人工排除/跳过…」；去向 @B06 |
| 636 | GM-324 | 未实现（欠账） | 已交付：gates.js:12—47（候选→gate_pending→released 唯一权威）＋010 crawl_work；缺口：统一入流判定无生产调用方；去向 @B05/B06 | gates-flow「636 全链：…」、gates.test.js 636×2 例；去向 @B05/B06 |
| 637 | GM-325 | 未实现（欠账） | 已交付：gates.js:30—47 partial_released＋engine.js:34—40 revisited 重试（GM-325 重试语义三断言实测）；缺口：发布判定在 createGates 内无生产调用方；去向 @B05/B06 | engine.test.js「637/GM-325 …」×2、gates.test.js 637×2 例、gates-flow「637/GM-325 跨轮回执同口径…」；去向 @B05/B06 |
| 638 | GM-326 | 未实现（欠账） | 已交付：gates.js:63—67 independent_new_round＋rounds.js:30 closeIfIdle（关闭前置唯一＝roundHasUnsettledTasks）；缺口：分派判定无生产调用方（M3 接缝）＋开轮动作组合根；去向 @M3＋@B05/B06 | gates.test.js「638 旧轮存在失败残留时…」、gates-flow「638 旧轮失败残留时…」「GM-325/638 三阶段反例…」；去向 @M3＋@B05/B06 |
| 639 | GM-327 | 未实现（欠账） | 已交付：gates.js:63—65 merge_into_rescan＋engine 执行并入重扫轮；缺口：并入分派与执行均无生产调用方；去向 @B05/B06 | gates.test.js「639 手动历史重扫运行中…」、gates-flow「639 手动重扫运行中：…」；去向 @B05/B06 |
| 1032 | G04 | 未实现（欠账） | 已交付：engine 取数链 P 走池 tier background（注入 recordFetcher→池→adapter→http-get）；缺口：取数链无生产调用链；去向 @B05/B06 | engine-egress「1032 抓取任务的请求一律以 background tier 过池…」；去向 @B05/B06 |
| 1033 | G05 | 未实现（欠账） | 已交付：engine.js:30—74 逐对串行＋回执落账＋复用判定＝跨轮最新成功回执（注入替身）；缺口：B05 相似检索本体／B06 封面缓存本体＋组合根注入 pairs（方案 §10.4 L707）；去向 @B05/B06 | engine.test.js「1033 封面缓存与相似度匹配逐对进行…」「1033 旧作品已完成配对可复用…」、engine-egress「1033 复用（integration）…」；去向 @B05/B06 |
| 1038 | G11 | 未实现（欠账） | 已交付：engine.js:47—50（真实尺寸＋统一准入后才进配对）；缺口：前置判定在 engine 执行链无生产调用链；去向 @B05/B06 | engine.test.js「1038 确认作品真实尺寸并通过统一准入后才处理封面候选…」；去向 @B05/B06 |
| 1067 | RUN-01 | 未实现（欠账） | 跟随 seq 636—639 单一实现（同题双登记互认），不另建第二套判定；四行为观察有测试证据但全经 engine/gates 执行链无生产调用方；去向 @B05/B06 | gates.test.js「1067 运行口径汇总：…」、gates-flow「1067 运行口径汇总（跟随 636—639 同一实现）…」；去向 @B05/B06（跟随 636—639） |

注：`loc`/`ev` 全文以 fill.json 为准（本表为摘要）；`plan` 字段保留原验收计划主干，仅末尾「判未实现」按状态改为「判已实现／判未实现（欠账）／判待依赖 @M4」，其余文字未动。

## 2. 三账一致

- **fill.json 统计（自己数）**：M1 三十行＝**已实现 2（614/619）／未实现（欠账）27／待依赖 1（625，depends @M4）**（记账整改 r1/E01：617 由「已实现」改判未实现）；全表 315 键＝已实现 2／未实现 312／待依赖 1（312＝27＋其余 285 行 plan 期「未实现」，本单未动）。
- **rule-table.md 三十行状态列（自己数，表由导出器生成、无统计行）**：已实现 2／未实现 27／待依赖 1，与 fill 三十行同值。导出器 console 原文：`B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`。
- **verify-batch-table 统计行原文**：`统计：未实现 312 / 已实现 2 / 待依赖 1`（机检统计的是全表 315 行）。
- **一致性结论**：已实现 2、待依赖 1 三处同值；「未实现」机检行为 312＝M1 的 27＋其余 285 行 plan 期「未实现」（285 行按派单禁止事项原样未动）。派单预期「统计行应含 已实现 2 / 未实现 27（含待依赖 1 视实现而定）」中的 27 为 M1 三十行口径，机检行无法按 30 行拆分计数；本报告不为此改动工具或其余 285 行，差异如实登记，PASS/FAIL 留给审核席位。

## 3. 导出与校验命令原文（记账整改 r1 后重跑，实跑输出）

```
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md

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

$ node tools/verify-batch-plan.mjs
（判断性归属清单 64 条照常输出，略）
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S1—S6 各行照常输出，末行：
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-readers.mjs
（TEST_ONLY 清单照常输出，略）
判定：ZERO_READER 0 / TEST_ONLY 94 / 通过 540
PASS ZERO-READER keys=634

$ git status --porcelain -- src/ tests/
（空输出）

$ grep -F -c 'createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })' src/server/main.js
1

$ node -e "<固定字串计数，语义同 grep -F -c>" artifacts/B04/fill.json artifacts/B04/rule-table.md
artifacts/B04/fill.json:0
artifacts/B04/rule-table.md:0
```

注：本会话 shell 无 `grep`／`rg`，锚点计数用 `node` 固定字串计数执行；完整字面在 `src/server/main.js` 唯一命中（当前在 `:240`）。省略号形态只在 fill.json／rule-table.md 两处机械可读产物上判定，均为 0。**本报告自身不列入扫描对象**——报告里的命令原文含该省略号字面，自扫必得 1，属自指假阳性（2026-11-11 主控修正，原 `:87—90` 把本文件列入扫描并声称 0，与实跑不符）。

## 4. 未改动声明

- **其余 28 行零改动（记账整改 r1 后）**：整改脚本对 315 键逐键快照对比，除 617/625 两行外其余 28 行与上一轮逐字相同（脚本自检输出「其余 298 行逐键等值：OK」——含 M1 其余 28 行与其余 285 行）；617/625 之外本单仅动 `notes`（旧「M1 记账出口」条内 625 省略号锚点随 E02 一并改完整字面，另末尾追加 1 条「记账整改 r1（2026-11-11）」，notes 共 21 条，旧条目未删）。回填轮的基线声明仍成立：其余 285 行相对 plan 期逐键等值；`git diff --stat artifacts/B04/fill.json`＝`194 ++--`。
- **`src/`、`tests/` 零改动**：`git status --porcelain -- src/ tests/` 输出为空（代码已在 commit `1f3a277` 入库）。
- **本单动过的文件仅两份**：`artifacts/B04/fill.json`（M）、`artifacts/B04/rule-table.md`（M，导出器重生成）；另有未跟踪 `test-results/` 为会话前已存在状态（`artifacts/B04/m1-report.md` §5-7 已登记，本单未触碰）。未执行任何 `git add/commit/tag`。

## 5. 五项逐条表态（判据＝项目最高要求原文）

1. **功能完整**：30 键逐行判定与 m1-report.md §2（二审 r4 PASS；617 经记账整改 r1/E01 改判）及派单表逐条一致（617 按 E01 改未实现，其余 29 行未改判）；`ev` 均为可运行证据——已实现两行给用例名（含 seq 号，文件路径经 `grep '^test('` 实际定位）＋`node --test → tests 699 / pass 698 / fail 0` 实测数；未实现行给已交付半区用例名＋去向 @B05/B06／@M2／@M3／@M4（与 m1-report §5 逐条一致）；不丢 seq 覆盖（T1/T2 PASS）；四支校验器末行 PASS（§3）。G 行终态按最高要求 1 第二段统一执行，本单不做勾选表判定。
2. **模块化**：本单零代码改动，不产生新文件层级；单文件上限机检不受影响（本单未触碰 src/tests，回填前后该域无变化）。
3. **禁止补丁套补丁**：判定逐行照抄 m1-report §2，同一规则仍只有 m1-report §2 一处权威判定，fill.json/rule-table 是其登记面，未在本单另立第二套判定或覆写口径；rule-table 由导出器机械生成，未手改。
4. **禁止给不存在的东西加判定**：未实现行的 loc 只写「已交付半区（文件:行 符号）＋缺口＋去向」，未把已交付半区说成未写，也未为缺席功能虚构实现位置；`depends` 仅 625 一行（派单指定），未给其他行添加 depends。
5. **必须留下良好的修改空间**：改动仅 30 键＋1 条 notes，其余 285 行逐键等值；「625 同一事实」（服务半区链与 @M4 依赖）在 fill.json 与 rule-table 两处同字面（rule-table 由 fill 导出，单一数据源、无第二套表述）；notes 追加条完整登记来源、口径、计数，后续 M2—M6 记账可直接沿用同一形态。
