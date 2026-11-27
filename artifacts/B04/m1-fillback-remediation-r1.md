# B04 · M1 记账整改 r1 报告（关闭二审 r1 的 E01/E02）

FINAL: 2/2 已改

> 判据＝项目最高要求（五项原文，AGENTS.md 顶部）。阻断来源＝`artifacts/B04/m1-fillback-second-review-r1.md`（记账二审 r1，FINAL: FAIL/2）。本单只动：`fill.json` 617/625 两行＋notes（修正 1 条锚点字面＋追加 1 条）、`rule-table.md`（导出器重生成）、`m1-report.md` §2/§4-1/§5-1 三处、`m1-fillback.md` 就地更新；`src/`、`tests/` 零改动，其余 fill 行零改动。

## 1. 逐阻断：事实｜改法落点｜验证

### E01｜617 不能记「已实现」

- **事实**：GM-059 两段义务（①日常优先增量；②新增画师首次全量）当前生产链只到「判定 → 写 task.scope → 初始 queued」；按 scope 实际取数的执行段在 `engine.js`（fetchRecordsFor），engine 无生产装配（`m1-report.md` §5-1 已登记）；测试只断言返回字符串与持久化 scope，未断言增量/首次全量取数。按 `BATCH_PLAN.md` L218/L247，正向行为义务缺执行段 → 整行未实现。
- **改法落点**：
  - `fill.json` 617：status `已实现`→`未实现`；`loc` 改「已交付：`src/server/crawl/scope.js:7 decideFetchMode()` 经 main.js 启动登记写入 task.scope；缺口：按 scope 的实际取数执行段（engine 无生产装配）；去向 @B05/B06」；`ev` 保留现有用例名＋去向 @B05/B06；`plan` 末尾「判已实现」→「判未实现（欠账）」。
  - `m1-report.md` §2 第 617 行判定 cell 改「未实现（欠账）」并写明已交付半区/缺口/去向；§4-1 计数改 2/27/1；§5-1 欠账清单受影响 seq 补 `617（按 scope 取数执行段，记账整改 r1/E01 补登）`。
  - `m1-fillback.md` §1 表第 617 行、§2 统计同步。
- **验证**：fill 617 status=未实现（脚本回读断言）；全表统计 312/2/1、M1 三十行 27/2/1（§3 校验原文）；其余 29 行判值未动（二审只否 617）。

### E02｜625 的 main.js 锚点含省略号，不可 grep

- **事实**：原登记 `createCrawlRoutes({ queue: crawlQueue, isManaged: … })` 为省略号字面，`grep -F` 0 命中，不满足「可 grep 锚点」。
- **改法落点**：`fill.json` 625 `loc` 改完整源码字面 `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })`（main.js 唯一命中，当前在 `:240`），后接原链 `→ src/server/crawl/routes.js:23 queue.submit → src/server/crawl/queue.js:12 → src/server/crawl/repository.js:185 enqueueRescan`；`m1-fillback.md` §1 同处字面一并改完整。连带：`fill.json` 上一轮追加的 notes 条内同一省略号字面一并改完整（否则 §3 锚点清零证据不成立）；rule-table.md 由导出器同步。
- **验证**：`grep -F -c`（等价 `rg -F -c`，本会话无 rg）：完整字面在 `src/server/main.js`＝**1**；省略号形态在 `fill.json`／`rule-table.md`／`m1-fillback.md` 均＝**0**（§3 原文）。

## 2. 改前/改后对照（617、625 两行，摘自 fill.json）

### 617（GM-059）

- **改前**：status `已实现`；loc `src/server/crawl/scope.js:7 decideFetchMode()（依据 account.first_full_done）← src/server/main.js 启动登记链调用；任务 scope 由 scheduler/engine ensureTask 落账`；ev `…617 三 unit 用例＋rounds integration 用例；node --test → tests 699 / pass 698 / fail 0（…）`；plan 尾 `判已实现`。
- **改后**：status `未实现`；loc `已交付：src/server/crawl/scope.js:7 decideFetchMode() 经 main.js 启动登记写入 task.scope；缺口：按 scope 的实际取数执行段（engine 无生产装配）；去向 @B05/B06`；ev `…同一组用例名…；去向 @B05/B06（组合根接线）`（去掉 node --test 总计数，与其他未实现行同形态）；plan 尾 `判未实现（欠账）`。

### 625（GM-219，status/depends/ev/plan 不变，仅 loc 锚点字面）

- **改前**：loc `src/server/main.js createCrawlRoutes({ queue: crawlQueue, isManaged: … }) → src/server/crawl/routes.js:23 queue.submit → …`。
- **改后**：loc `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })（src/server/main.js 唯一命中，当前在 :240）→ src/server/crawl/routes.js:23 queue.submit → src/server/crawl/queue.js:12 → src/server/crawl/repository.js:185 enqueueRescan（服务半区生产链；routes.js:18 为资格检查）；右键菜单与确认 UI 半区随 M4`。

### 连带同步（非 30 行内）

- `fill.json` notes：上一轮「M1 记账出口（2026-11-11）」条内 625 省略号字面 → 完整字面（条目未删，仅该字面替换）；末尾追加 1 条「记账整改 r1（2026-11-11）：617 按二审 E01 改判未实现（执行段缺生产装配，L218/L247）；625 锚点改完整字面（E02）；计数 2/27/1」。notes 共 21 条。
- `m1-report.md`：§2 617 判定 cell、§4-1 计数（3/26/1→2/27/1）、§5-1 受影响 seq 补 617，共三处；其余未动。

## 3. 校验原文（整改后实跑）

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

$ node tools/verify-batch-plan.mjs（末行）
PASS V1–V7

$ node tools/verify-schedule.mjs（末行）
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-readers.mjs（末行）
PASS ZERO-READER keys=634

$ git status --porcelain -- src/ tests/
（空输出）

$ grep -F -c 'createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })' src/server/main.js
1

$ grep -F -c 'createCrawlRoutes({ queue: crawlQueue, isManaged: … })' artifacts/B04/fill.json artifacts/B04/rule-table.md artifacts/B04/m1-fillback.md
artifacts/B04/fill.json:0
artifacts/B04/rule-table.md:0
artifacts/B04/m1-fillback.md:0
```

三账统计同值：fill.json 三十行 2/27/1（自己数）＝rule-table 三十行状态列 2/27/1；`verify-batch-table` 统计行（全表口径）＝未实现 312 / 已实现 2 / 待依赖 1（312＝27＋其余 285 行 plan 期未实现）。

## 4. 五项逐条表态

1. **功能完整**：617 判值回落以二审 E01 为准，判据链完整（义务段缺执行段 → L218/L247 整行未实现），fill／m1-report §2／§4-1／§5-1／m1-fillback 四处一致，无两账打架；625 服务半区链锚点可 grep（main.js 唯一命中）。未丢 seq 覆盖（T1/T2 PASS），四支校验器末行 PASS。
2. **模块化**：零代码改动，无新文件层级；rule-table 仍由导出器机械生成，未手改。
3. **禁止补丁套补丁**：617 改判不是新判定，而是把登记面拉回二审权威判定（m1-report §2 为唯一权威判定处，fill/rule-table 是登记面）；未建旁路或兼容表述。
4. **禁止给不存在的东西加判定**：617 未实现行的 loc 只写已交付半区（decideFetchMode 生产接线）与缺口（engine 无生产装配），未虚构执行段位置；无新增 depends（625 仍唯一）。
5. **必须留下良好的修改空间**：改动面＝fill 2 行＋notes 2 处（1 修正 1 追加）＋m1-report 3 处＋m1-fillback 就地更新；其余 298 行（M1 其余 28 行＋其余 285 行）逐键等值（脚本自检）；「617 已交付半区」在 fill/rule-table/m1-fillback 三处同字面（后两者源自 fill 单一数据源）。

## 5. 未做/存疑

- 其余 29 行判值一律未动（二审只否 617）——含 614/619 两行「已实现」，其判定链（main.js 启动链 → rounds/scheduler 生产调用）未被二审质疑，本单不扩大改判范围。
- 本会话 shell 无 `rg`，派单要求的两条 grep 证据以等价 `grep -F -c`（固定字串匹配，语义同 `rg -F`）执行，结果一致（1／0/0/0）。
- `m1-fillback.md` §4 同步补「除 617/625 两行外其余 28 行与上一轮逐字相同」；`test-results/` 仍为会话前已存在的未跟踪目录，未触碰。未执行任何 `git add/commit/tag`。

## 收尾勘误（2026-11-11，同日追加）

- **改动 1 处**：`artifacts/B04/m1-report.md:99`（§5-1 标题句）。
  - 改前：`…（整改 r1/B2 定性，整改 r4/E01 据此重判 26 行）**：…`
  - 改后：`…（整改 r1/B2 定性，整改 r4/E01 据此重判 27 行（其中 617 为记账整改 r1/E01 补登））**：…`
- **全文件扫描结果**：对 `m1-report.md` 按「26 行／26 条／已实现 3／3（614／311／3/26」等旧计数形态全文件 grep，唯一命中即上述 L99；L91（§4-1 计数）已是 2/27/1，无其它与新计数（已实现 2 / 未实现 27 / 待依赖 1 ＝ 30）矛盾的残留，未再改动。
- **`m1-fillback.md` §2 确认**：三账统计已是 2/27/1（全表 2 / 312 / 1），无需更正。
- **复跑**：`node tools/export-batch-table.mjs B04` → `B04：315 条，已判定 315，未判定 0`（fill.json 本轮未变，导出器幂等复跑，rule-table.md 内容不变）；`node tools/verify-batch-table.mjs B04` 末两行：`统计：未实现 312 / 已实现 2 / 待依赖 1`、`PASS BATCH-TABLE B04`；`git status --porcelain -- src/ tests/` 为空。

## 主控勘误（2026-11-11，M1 记账出口定版）

- **§3 第 73—76 行那条省略号计数自指不成立**：该命令把 `artifacts/B04/m1-fillback.md` 列入扫描对象，而本报告写入的该文件正文里已含这条命令原文（含省略号字面），故实跑为 `m1-fillback.md:1`，不是 0。
- **成立部分**：`fill.json = 0`、`rule-table.md = 0`（两处机械可读产物上的省略号形态确实清零）；完整字面在 `src/server/main.js` 唯一命中 = 1。E02 的实质要求（登记锚点可 grep）已满足，本条只纠正验证记录的表述。
- **连带修正**：`artifacts/B04/m1-fillback.md` 的同一段已改为只扫描 `fill.json` / `rule-table.md`，并注明「本报告自身不列入扫描对象——命令原文含该字面，自扫必得 1」。
