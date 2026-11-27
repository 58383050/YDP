# B04 · M3+M4 整改 r9 —— 施工一审 r8（同一席续审，只读仓库）

## 判据 = 项目最高要求（五项，照抄 AGENTS.md，本席逐条判）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是原始 grill 勾选表；逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**：超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。**本轮判据不是 r9 报告自洽**：按规则号对原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-212（`:1319-1323`）、G-CAND-213（`:1325-1329`）、G-CAND-329（`:2396`）。

**按件判**：不因上一轮（r7）判过 `FAIL/1` 而从紧，也不因 r9 整改声明 `closed=3/3` 充分而从宽；每一件只凭自身证据与规则依据落判。

## 审核对象与边界

- 审核对象：`artifacts/B04/m3m4-srfix-r9.md`（末行 `M3M4 SR-FIX R9 DONE closed=3/3`）＋ §0.1 声明改动与证据。
- 上一轮本席报告：`artifacts/B04/m3m4-fix-review-r7.md`（末行 `FINAL: FAIL/1`；唯一阻断 `M3M4-FR7-E01`，另两条挂账 `Y.newPages=null`、`Y.pendingPages=1`）。
- 席位：`r275-b04-m3m4-review-l4`，同一任务一套一审会话，本轮 `--resume` 续审，未换席、未新开会话。
- 只读边界：**仅写本文件** `artifacts/B04/m3m4-fix-review-r8.md`；未改 `src/`、`tests/`、`tools/`、其他 `artifacts/`；未 `git add/commit/stash/checkout`；未委派任何 Agent。产品代码零改动。
- 环境噪声如实登记在 §7，一律不作产品缺陷。

---

## §0 候选身份（前后各跑一次 `srfixhash3.cjs`）

派单候选基线：`node D:/tmp/srfixhash3.cjs | tail -1` → `TOTAL_BYTES=644347 FILES=83 MISSING=0`（83 件集合含 settlement/admission/versions/engine 与两支 counters 测试；旧 75 件 `srfixhash2.cjs` 不再适用）。

| 时点 | 命令 | 实际输出 |
|---|---|---|
| 审前 | `node D:/tmp/srfixhash3.cjs \| tail -1` | `TOTAL_BYTES=644347 FILES=83 MISSING=0` |
| 审后 | `node D:/tmp/srfixhash3.cjs \| tail -1` | `TOTAL_BYTES=644347 FILES=83 MISSING=0` |

- **`FILE_HASH_MISMATCH=0`**：前后字节总数、件数、缺失数三者全等，逐文件身份未变。
- `git status --short -- src tests`：审前 63 行，`md5sum` 签名 `a8a370b17eff8934aff05632f76be751 *-`；审后 `diff` 为空 + `GIT_STATUS_UNCHANGED`。即审核期间 `src`/`tests` 零改动。
- 既往一审报告 r1—r7 末行未动：`r1 FAIL/3`、`r2 FAIL/2`、`r3 PASS/0`、`r4 FAIL/3`、`r5 PASS/0`、`r6 FAIL/1`、`r7 FAIL/1`。写本报告前 `artifacts/B04/m3m4-fix-review-r8.md` = `ABSENT`（本轮为首次写入）。
- 结论：候选字节身份与派单基线一致，本轮唯一新增文件是本报告。

---

## §1 自跑 gate 输出（实际输出，不引用证据文件）

全部为本席在本会话实跑，`Stderr: (empty)` / `Exit Code: 0`（Playwright 经 PowerShell，`ISOLATED_EXIT=0`）。

| gate | 命令 | 实际输出 |
|---|---|---|
| 单测 | `node --test` | `tests 825` / `pass 824` / **`fail 0`** / `skipped 1` / `duration_ms 11274.0347` |
| E2E 全量 | `node node_modules/@playwright/test/cli.js test --workers=1` | **`153 passed (2.0m)`**，`PLAYWRIGHT_EXIT=0`，**0 failed** |
| E2E 隔离（主控 flake 点） | `node .../cli.js test tests/e2e/dashboard/task-scroll.spec.js --workers=1` | **`10 passed (9.0s)`**，`:132` `ok 7 (1.0s)`，`ISOLATED_EXIT=0` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | **`SIZE_GT_20000_COUNT=0`** |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 3 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798` |
| 校验器 4 / 批次表 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| 构建 | `node node_modules/vite/bin/vite.js build` | `✓ built in 14.61s`（`index-CGZ8FMWC.js 272.41 kB`） |
| 候选哈希 | `node D:/tmp/srfixhash3.cjs \| tail -1` | 审前/审后均 `644347/83/0` |

补充：本席**未复跑报告自带** `artifacts/B04/evidence/m3m4-srfix-r9-ndu.mjs`，而是自建独立复现 `D:/tmp/m3m4-fr8-selfpro.mjs`（真实 `engine.executeTask → admission.admitSourceRecord` 链，见 §3 清单 1），比复跑报告脚本更强；r9 的 `-ndu.txt` 仅作文字对照。E01 探针 `artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs` 为本席实跑（§3 清单 3），S1/S2 均 `PROBE_EXIT=0`。

---

## §2 规则原件核对（判据不是报告自洽）

按规则号从 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 抽取（本席实跑 node 提取，非转述 r9）：

- **G-CAND-212**（`MP04=B`）：「S04 直接分项显示真实"新增图片张数""已重复图片张数""待确认/未知图片张数"…示例五页：p0/p1 经原规则已确认与 Y 来源收录图片重复，p2/p3 确实本轮新增，p4 尚未可靠确认 → 显示新增 2 张、已重复 2 张、待确认 1 张。**三项须互斥，以可信页身份及现有去重证据为准，未知不得计入新增或重复**…**此决定只是展示统计口径，不制定新的跨源相似度、图片匹配或自动合并算法**。」
- **G-CAND-213**（`MP05=B`）：「完整状态按本轮处理结束时该 PID 所有应收录图片页是否齐全判定；不要求全部本轮新下载…**旧有页绝不冒充本轮新增图片**…需至少一页/一项本轮真实新增才归本轮新增 PID…**无法核实全部应收录页齐全时不得宣称完整**。」
- **G-CAND-329**（`S04-PG50=A`）：「来源成果摘要不能替代合法完整详情…**不存在、未知、不可确认的来源数据不得伪造为 0、成功或已完成；所有数字必须真实且口径准确**。」

三条构成本轮三项判定轴：①「已重复」= admission 跨来源归同证据（`page_basis∈{md5_equal,pximg_p_url}`），非 `created_at` 时间轴（212）；② 旧/previous/duplicate 不冒充本轮新增、未知不宣称完整（213）；③ 未知不得落确定数 0／完成（329）。r7 阻断 `M3M4-FR7-E01` 的本质正是 ③：历史 P 行在册却判 `totalKnown=true` 并伪造确定 `newPages=0`。

---

## §3 清单 1—7 逐项判定（带 `文件:行` + 复现命令）

### 清单 1 · `M3M4-FR7-E01` 真闭合（N/D/U 必须自复现，不得只读 `-ndu.txt`）—— **PASS**

复现命令：`node D:/tmp/m3m4-fr8-selfpro.mjs`（真 `:memory:` 库 ＋ 真实 `engine.executeTask → admission.admitSourceRecord`；脚本 ① N/D/U 段 `:58-100`）。实际输出：

```
[N 无历史行+取页失败]   versionRows=0 events=[page_facts_pending] pendingEvents=1 taskStatus=done totalKnown=false states=[] snapNew=null kpiNew=null
[D 有历史P行+取页失败]   versionRows=3 events=[page_facts_pending] pendingEvents=1 taskStatus=done totalKnown=false states=[] snapNew=null kpiNew=null
[U 有历史P行+取页成功未变] versionRows=3 events=[pair]            pendingEvents=0 taskStatus=done totalKnown=true states=["previous","previous","previous"] snapNew=0 kpiNew=0
NDU_SELF_OK=true  (D.taskStatus=done 且 totalKnown=false → done 状态在 TASK_STATUSES 内被读到)
```

- **D（r7 阻断点）**：有 3 条更早轮 P 版本行 + 本轮取页失败 → `totalKnown=false`、`kpiNew=null`，不再是 r7 的 `true`／确定 `0`。改前红（`m3m4-fix-review-r7.md:148-149` D `totalKnown=true / newPages=0`）→ 改后绿（本席输出 D `false / null`）。
- **U**：取页成功且内容未变（不插新行）→ `totalKnown=true`、`newPages=0`、`states=[previous×3]`，符合 213「旧页冒充不了新增」且页全集可核实属真。
- 落点：`engine.js:53-60`（`record.pagesPending` → `appendTaskEvent(kind='page_facts_pending', detail.workId)`）、`settlement.js:118-122`（`pageFactsPending = pVersionRows && pendingPageFactsWorkIds(...).has(workId)`；真则与「无 P 版本行」共用同一 `totalKnown=false` 出口）。与「不为不存在分支加判定」一致：无独立第二套未知表示。
- 判定：**PASS**。`M3M4-FR7-E01` 功能性闭合（非表面闭合）：有历史事件即判未知，取页成功仍可核实。

### 清单 2 · 新持久表示合规性 —— **PASS**

**(a) 写者/读者唯一性**（`grep -rn page_facts_pending src`，本席实跑）：

```
engine.js:57      kind: 'page_facts_pending'          ← 唯一生产写者
settlement.js:29  if (e.kind === 'page_facts_pending') ids.add(e.detail.workId)  ← 唯一语义读者
task-view.js:80   // 注释
task-view.js:84   .filter(e => e.kind !== 'pair' && e.kind !== 'page_facts_pending')  ← 显示排除
```

- 生产写者唯一：`engine.js:53-60`，只在 `processRecord` 内、`gates.submitCandidate`（`engine.js:41-46`，经 `gates.js:12-13 → repository.js:191/:198` 唯一 `INSERT INTO crawl_work`）之后写；`engine.js:34-40` 的 `revisited` 早退命中不了 pending 记录——`admission.js:115-130` 的 `pagesPending` 分支在 `revisited`（`:132-152`）**之前**返回 `work_linked_page_pending`，故「有 crawl_work 行、无事件」在生产链不可达（这正是 §5 §4 的关键，见下）。
- 语义读者唯一：`settlement.js:24-33`。`task-view.js:84` 仅把该 kind 从用户时间线排除，不解释事件语义、不另立权威，不构成第二读者。
- 判定：r9「一个写者一个读者」成立（精确说法：一写者 + 一语义读者 + 一显示排除消费者）。

**(b) `backfill.runBackfill` 路径**（派单点名 `backfill.js:16`，真库证据，不能只看 engine 路径）——复现 `D:/tmp/m3m4-fr8-selfpro.mjs` ② 段（`:102-139`）：

```
[backfill] result=work_linked_page_pending pagePending=1 versionIds=[]
[backfill] crawl_work 1->1 | work_version(workId) 3->3 | crawl_task_event 1->1 | page_facts_pending 0->0 | kinds=[pair]
[backfill] workFacts(该成功轮) totalKnown=true states=["new","new","new"] → 非 D 假 0
BACKFILL_SELF_OK=true  (Δcrawl_work=0 / Δpage_facts_pending=0 → 不进 workFacts 读面)
```

- `backfill.js` 直调 `admission.admitSourceRecord`，确实会遇到 `pagesPending`（`pagePending=1`），但**不写** `crawl_task_event`／`crawl_work`（`grep` 生产调用仅 `main.js:196`、`refresh.js:87`，二者无事件写入）。`workFacts` 输入是 `listWorksByRound` 的 `crawl_work` 行（`counters.js:170`、`:143`），Δcrawl_work=0 ⇒ backfill 的 pending 作品**不进**任何轮次读面 ⇒ **D 不会在 backfill 路径变成假 0**。判定：PASS。

**(c) `listTasksByStatus(TASK_STATUSES)` + `listTaskEvents` 漏读/跨轮污染**（构造证据）——复现 `selfpro` ①/③/④ 段：

- 状态全集：`settlement.js:18` `TASK_STATUSES=['queued','running','yielding','failed_retryable','done','failed_terminal']`，与 `010_crawl.sql:28` 的 `crawl_task.status` CHECK **六值逐一相等**（`selfpro` ④ 断言 `:188`）。故无「状态不在集合」导致的漏读；D 任务 `taskStatus=done` 时其事件仍被读到（`selfpro` ① `pendingEvents=1`、`scannedHasThisTask=true`），**finished 任务不漏**。
- 删除漏读：本席 `grep -rnE "DELETE FROM crawl_task|DELETE FROM crawl_work|deleteTask|removeTask" src` → `(none)`；`src/` 无任务/作品删除路径，故无「已删任务事件读不到」的漏读。
- 跨轮/跨 work 污染：`settlement.js:27` `if (!roundIds.has(task.round_id)) continue`，`roundIds` 由本轮 `rows`（crawl_work）取出（`settlement.js:119`）。`selfpro` ③：轮 A（无事件）`totalKnown=true`，未被轮 B 的 `page_facts_pending` 污染；轮 B `workB1`（有事件）`totalKnown=false`、`workB2`（同轮无事件）`totalKnown=true`，事件按 `detail.workId` 隔离（`workIds=[2,3]`、事件 `detail=[{"workId":2}]`）。
- 判定：PASS（无状态漏读、无删除漏读、无跨轮/跨 work 串染）。

**(d) S04 时间线/事件计数、UI 语义**：`task-view.js:79-84` 把 `page_facts_pending` 与 `pair` 同列为后台事实排除；`selfpro` ③ `库内 kinds=[page_facts_pending,pair] | 投影可见 events kinds=[]`。`scheduler.js:27-28` `openChain` 只消费 `failure`/`recovery`（本席 grep：写 `kind:'recovery'` `:85`／`kind:'failure'` `:102`），新 kind 不改失败/恢复链、不灌入任何事件计数（`summary.rows` 的 `unknown` 取 `snapshot.unknown.length`，与事件条数无关）。判定：PASS，UI 语义未变。

### 清单 3 · E01 不回归（G-CAND-212 三项互斥）—— **PASS**

复现：`node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs`（本席实跑，S1/S2 两场景）：

```
S1 REGISTER_Y=true : P newPages=2 dupPages=2 pendingPages=1 | G_CAND_212 new=2 dup=2 pending=1 | THREE_SUM=5 | MUTEX_OK=true
S2 REGISTER_Y=false: P newPages=2 dupPages=2 pendingPages=1 | G_CAND_212 new=2 dup=2 pending=1 | THREE_SUM=5 | MUTEX_OK=true
PROBE_EXIT=0
```

- 「已重复 2」来自 `page_basis='md5_equal'` 的跨来源归同证据（`settlement.js:79-83`），5 页逐页归类、三项互斥；`R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0` 是探针里作为**对照**保留的旧（被否决的）时间轴口径，不是产出值，不构成回归。
- 独立测试断言：`task-routes-round.test.js:90` E09，`:122-125` `newPages=2`／`dupPages=2`／`pendingPages=1`／合计 `5`；`:127-128` 213 不回归（`completeWorks=0`／`partialWorks=1`）。r9 未改 `settlement.js:71-90` `pageStatesFromRows`、未改 `classifyPidPages`（`:50-60`）→ 跨源去重证据轴未被削弱。判定：PASS。

### 清单 4 · 两条挂账真修 + 无新错 —— **PASS**

**(挂账 1) `newPages` 已核实为 0 却显示 null**：
- 修法落回既有职责：`counters.js:55` 初始化补 `newPages: 0`（与 `:51-54` 四个同级计数一致），`:110` `for ([source,n] of pagesBySource) sources[source].newPages = n`；`:112-120` 对不可核实来源置 null，其中 `:119` `if (!pagesBySource.has(src)) sources[src].newPages = null` —— **仅**「无任何已核实新增页实测」才置未知，已有实测真实数字不抹平。
- 两条断言：`task-routes-round.test.js:85` `p.newPages === null`（E08 不可核实来源，`:81-84` 另四条 null 同口径）、`:130` `y.newPages === 0`（E09 已核实 0，注释明写「G-CAND-329 口径准确」）。E01 探针 S1 独立旁证 `Y_SOURCE newPages=0`（改前 r6 反例为 `null`）、S2 未登记来源 `newPages=null`。

**(挂账 2) `pendingPages` 归属失真（p4 属 P 却广播给 Y）**：
- `counters.js:103-106` 待确认页按 `p.source` 归属（`:104` 注释「p4 属主是 P，Y 不得记 1」），不再按 `workSources` 广播；`cls.pendingPages` 仍由 `classifyPidPages`（`settlement.js:58`）给出供完整度判定，未删。
- 断言：`task-routes-round.test.js:124` `p.pendingPages === 1`、`:132` `y.pendingPages === 0`。探针 S1 `Y_SOURCE pendingPages=0`。

**(不削弱完整性)**：`classifyPidPages`（`settlement.js:50-60`）`totalKnown` 三分支、`counters.js:77-81` `!facts.totalKnown → unverifiableSources + continue`、`:125-129` `unverifiable → workCounts/newPageTotal = null` 均未改。判定：PASS，两挂账各有可运行断言，且未以削弱完整/部分归类换取。

### 清单 5 · §3 `[选择]` 自证（`TASK_STATUSES` 从 task-view 移到 settlement 导出）—— **PASS（正面回答，不以「已登记选择」代替判定）**

派单问三件事，逐件答：

1. **是否必要**：必要。`settlement.pendingPageFactsWorkIds`（`settlement.js:26`）需按轮次扫全部任务事件，必须枚举 `crawl_task.status` 全集；该全集此前只以局部常量存在于 `task-view.js`。若 settlement 自己另写一份字面量，即产生两处重复表示（违第 5 项）。故需要一个共享单一来源。
2. **是否形成两个 crawl 文件的新耦合 / 第二套状态宇宙**：否。
   - 依赖方向本席 grep 实证：`counters.js:7`、`rounds.js:9`、`task-view.js:6`、`task-routes.js:7` **全部 → `settlement.js`**；而 `settlement.js:14` 自述「不 import crawl 其他模块」，本席读全文确认其顶部无 import。**settlement 本就是 crawl 域被多方依赖的叶子模块**，r9 只是让 `task-view` 沿既有方向多取一个常量，无环、无新增依赖边（view→domain 是正确方向，第 2 项）。
   - 不是第二宇宙：`TASK_STATUSES`（`settlement.js:18`）六值与 `010_crawl.sql:28` CHECK 六值逐一相等（`selfpro` ④ 断言）；`task-view.js:8` 的 `ATTENTION_STATUSES`（4 值）是「需关注任务」语义子集，用途不同、非状态全集重复。SQL DDL 的 CHECK 无法被 JS import，故「一份 JS 全集 + 一份 SQL 约束」是既有事实，r9 未新增宇宙，反而把原散在 view 的局部常量收敛为单一权威。
3. **为何替代方案更差**（按 AGENTS 3/5）：
   - 在 settlement 复制字面量 → 两处各写一份状态全集（违 5，且后续 CHECK 变更要改两处，修改空间差）。
   - 另建 `constants.js` 单一常量模块 → 为 1 个常量造新层/新文件（为拆而拆的纯搬运，第 2/3 项不取）。
   - 留在 task-view 由 settlement 反向 import → domain→view 倒挂（违第 2 项依赖单向）。
   - 判定：r9 选「settlement 导出、view 导入」是上述最小且方向正确的解；**判 PASS**。

### 清单 6 · 候选一致性（声明文件、srfixhash3 前后、账目指针逐行落断言）—— **PASS**

- 声明改动（r9 §0.1 `:20-21`）：产品 `engine.js`/`settlement.js`/`task-view.js`/`counters.js`；测试 `task-routes-round.test.js`、新增 `page-facts-pending.test.js`；记账 `fill.json`/`rule-table.md`。本席 `git status --short -- src tests`（§0，63 行）中这 6 件均在（`engine.js M`、`settlement.js`/`task-view.js`/`counters.js`/两支测试 `??`），`fill.json`/`rule-table.md` 在 `artifacts/` 不在该 status 范围内（已另行核对，见下）。审核期间 hash 前后恒等、status 签名不变 → **无未声明/半落地改动**。
- `fill.json` seq 315（`rows['315']`，`id=G-CAND-329`、`status=已实现`）的 `ev` 指针，本席逐行核对全部落在断言上：
  - `task-last-round.spec.js:17` test 名、`:27` `toHaveCount(7)`、`:28-30` 7 标签 `toContainText` 循环、`:32/:34` 两条 `not.toContainText` 反例；
  - `task-routes-round.test.js:62`（E08 名）、`:76-79`（8 键 deepEqual）、`:81-85`（5 条 null）、`:87`（`'unknownWorks' in p === false`）、`:90`（E09 名）、`:95-115`（五页夹具）、`:122-125`（2/2/1/5）、`:127-128`（213）、`:130-133`（挂账已修 4 条）；
  - `page-facts-pending.test.js:54/:62/:70`（N/D/U 三个 test 名，本席打印实证）；
  - `counters.test.js:120/:125/:127/:131/:136/:141/:147`（本席打印实证，均为 test 名或 `assert.equal`）。
- `rule-table.md` 的 G-CAND-329 行含 `page-facts-pending.test.js` 与 N/D/U 引用，与 `fill.json` 同文（机械重生成一致）；`verify-batch-table.mjs B04` `PASS`。
- 结论：账目指针逐行落断言、声明与实物一致、审前审后候选同一。

### 清单 7 · 五项逐条 —— **全部 PASS**

1. **功能完整**：清单 1（FR7-E01 真闭合）、清单 3（212 不回归）、清单 4（两挂账）均有可运行证据（selfpro N/D/U、E01 探针、6 条断言 + `node --test` 825/824/0）；§1 全 gate 绿。PASS。
2. **模块化**：领域可脱离 UI 测试 —— `page-facts-pending.test.js`（`:54/:62/:70`）用真实 `engine→admission` + `:memory:` 库，不启 UI；`settlement.js` 为叶子、依赖单向（清单 5 实证）；`SIZE_GT_20000_COUNT=0`。PASS。
3. **禁止补丁套补丁**：`page_facts_pending` 事件是「本轮 P 取页失败」这一**既有事实**的唯一持久表示（取页失败不插版本行，故版本行集无法承载该事实），一写者一读者，经既有 `crawl_task_event` 载体（无新表/新列/新迁移），无覆写/旁路/兼容层/后置修缮。PASS。
4. **禁止给不存在的东西加判定**：`verify-readers` `PASS ZERO-READER keys=798`（无零读者公开面）；`TASK_STATUSES` 导出有真实调用方（`task-view.js:6`、`settlement.js:26`）；`workFacts` 的 pending 分支与「无 P 版本行」共用同一未知出口（`settlement.js:120-122`），未加第二套未知判定；无不可达回退。PASS。
5. **良好修改空间**：改动收敛在 4 产品 + 2 测试 + 2 记账文件；「状态全集」「页事实待定」各单一表示；`classifyPidPages`/`pageStatesFromRows` 未动。PASS。

五项同时成立，任一不成立才升阻断；本轮无一不成立。

---

## §4 新缺陷

**无。** 本席按件核对清单 1—7 与 §2 三条原件，未发现 r9 引入的新产品缺陷、未发现 `M3M4-FR7-E01` 残留、未发现两挂账回潮、未发现 E01 回归。全 gate 绿（§1）。故无编号缺陷、无需「现象/复现/违反原则/为何阻断」条目。

---

## §5 r9 报告诚实性核查（重点：§4 陈旧附录声明）

r9 §4 主动披露：本席 r7 报告附录 A 的短链脚本 `D:/tmp/r8-fr7-repro.mjs`（仍在）在 r9 代码上**仍打印** D `totalKnown=true`／`newPages=0`，并声明其为「绕过 `engine.processRecord`、构造生产不可达的『有 crawl_work 行、无 page_facts_pending 事件』状态」的陈旧脚本，非产品回归。本席独立核验此声明为真：

- 该附录脚本经 `admission.admitSourceRecord` 直接造 pending 作品并用 `f.addWork` 播 `crawl_work` 行，**不经** `engine.processRecord`，故不写事件。
- 生产链上「pending 作品的 crawl_work 行」只由 `gates.submitCandidate`（`engine.js:41`）产生，而事件写入（`engine.js:53-60`）在同一函数、同一 `record.pagesPending` 条件下紧随其后；`admission.js:115-130` pending 分支先于 `revisited`，`engine.js:34-40` 早退命中不了它。故「有行无事件」在生产不可达（清单 2a）。
- 真实链复现（`selfpro` ①）N/D/U 的 pending 记录一律 `events=[page_facts_pending]`、`pendingEvents=1`，与 §4 声明一致。
- 结论：r9 §4 披露诚实，附录旧输出由「不可达输入」解释，**不构成 r9 产品回归**。此件不升缺陷、不升阻断，登记为 §7 O-3。

其余诚实性：r9 §0.1 声明改动与实物一致（清单 6）；§0.2 三段哈希（开工 640619/83 → 本会话复核 644347/83 → 收尾 644347/83）与派单基线/本席审前后一致，且据实登记 `srfixhash3.cjs` 不含新增 `page-facts-pending.test.js` 与 `artifacts/`（覆盖边界）；§1 gate 数（825/824/0、153 passed、size 0、四校验器 PASS）与本席实跑一致；§5 只动 seq 315 `ev` + 机械重生成 rule-table，本席实证 `rows['315']` 与 rule-table G-CAND-329 行同文。未发现虚报/漏登。

---

## §6 主控 flake 观察点的证据判定（不许只凭「理论上」）

主控自跑全量 `--workers=1` 曾 1 failed 于 `tests/e2e/dashboard/task-scroll.spec.js:132`（30s 超时），单跑/隔离即绿；r7 轮同 spec 亦曾超时一次、全量复跑绿。r9 改的是 `task-view.js` 时间线过滤与 `counters`（服务端/投影），理论上不触及滚动恢复（客户端）——**但本席不以「理论上」结案**，以实跑证据定：

- 本席全量 `--workers=1`：**`153 passed (2.0m)`，0 failed**（§1），全量内 `:132` 通过；
- 本席隔离 `task-scroll.spec.js`：**`10 passed (9.0s)`**，`:132` `ok 7 (1.0s)`（§1）；
- 主控的失败在本席全量、隔离两次均未复现；本会话更早的全量/隔离复跑亦为绿。

判定：**环境抖动（flaky timeout），非 r9 回归**。依据是三次独立绿跑（全量、隔离、`:132` 单条），而非改动范围推断。登记 §7 O-5。

---

## §7 未核项（U）／观察项（O）／环境噪声（分列，均非产品缺陷）

### 未核项 U
- **U-1**：整树未提交（`git status` 63 行为 B04 全量工作树），**无法仅由 `git diff` 隔离 r9 单点 delta**。替代验证：逐文件读内容（§3 各 `文件:行`）+ `srfixhash3` 审前审后字节身份（§0）+ r9 §0.1 声明与实物核对（清单 6）。沿本席 r7 §0.3/U-3 同口径登记，非缺陷。
- **U-2**：`srfixhash3.cjs` 83 件集合**不含**新增 `page-facts-pending.test.js` 与任何 `artifacts/`（r9 §0.2 已据实登记）。故哈希只保证这 83 件字节身份；新增测试由 `node --test`（825/824/0）覆盖、`fill.json`/`rule-table.md` 由本席逐行读 + `verify-batch-table B04 PASS` 覆盖，均不靠哈希。工具既有边界，非缺陷。
- **U-3**：r9 §1 记 `npm.cmd run build ✓ built in 14.54s`；本席因 PowerShell `npm.ps1` 执行策略改用等价的 `node node_modules/vite/bin/vite.js build`（`✓ built in 14.61s`）。构建产物成功一致，但调用入口不同，据实登记。

### 观察项 O（非阻断，按件判为可接受或留待下游）
- **O-1**（哈希覆盖边界，同 U-2）：非产品缺陷，工具边界。
- **O-2**（`newPages` 每源实测数 vs 未知四项的口径不对称，本席主动审到、判为可接受、非阻断、且为**既存**非 r9 引入）：`counters.js:110` 使含「不可核实作品」但**另有已核实新增页**的来源 `newPages` 保留真实实测数；而 `:113-116` 把同来源的 `completeWorks/partialWorks/pendingPages/dupPages` 一律置 null；同时 `:129` 轮级 `newPageTotal`／KPI 在任一 unknown 时仍为 null（`task-view.js:142`）。本席判：该数**是真实实测、非伪造 0**——G-CAND-329 禁的是「把未知伪造为 0／成功／完成」，不是「抹平已核实实测」；轮级 KPI 已如实 null，来源四项 null 已明确承载未知态，r9 在 `:117-119` 与 `task-routes-round.test.js:130` 注释均明示此选择。故不构成 329 违反，与 r7 阻断（伪造确定 `0`）性质不同；且 r8 已有同行为（本席 r7 §挂账 1 只要求「初始化补 `newPages:0`」，未含此不对称），r9 的 `:119` guard 是**恢复**「无实测不可核实来源仍为 null」而非新造。判：非本轮新缺陷、非阻断；仅登记供二审/终局勾选知悉，不凑缺陷。
- **O-3**（r7 附录 A 陈旧短链脚本仍打印 D 旧值）：见 §5，生产不可达输入所致，r9 §4 披露诚实。非缺陷。
- **O-4**（`crawl_round.batch_id NOT NULL UNIQUE`，`010_crawl.sql:9`）：本席另建 `D:/tmp/m3m4-fr8-batchprobe.mjs` 试图构造「同批次多轮」以测 `batchMetrics` 跨轮行为，触发 `UNIQUE constraint failed: crawl_round.batch_id`——即当前 schema 下 **一批次恰一轮**，`listRoundsByBatch`（`counters.js:209`）结构上单轮。`pendingPageFactsWorkIds` 用 `new Set(rows.map(r => r.round_id))`（`settlement.js:119`）即便将来多轮也正确。探针产物观察，非 r9 缺陷。
- **O-5**（主控 flake `task-scroll.spec.js:132`）：见 §6，环境抖动，非 r9 回归。
- **O-6**（`TASK_STATUSES` 常量落点在 settlement 而非 `repository`/constants 模块）：职责上略有可议，但按派单指定的 AGENTS 3/5 判为 PASS（清单 5）——单一表示、无环、view→domain 正确方向、与 010 CHECK 一致。登记为观察，不升缺陷。

### 环境噪声（一律不作产品缺陷）
- PowerShell 5.1 控制台中文用例名 mojibake（显示为 `?`）——编码，不影响判定；Playwright 实际 `153 passed`。
- `--workers=1`：规避默认 7 worker 的 V8 OOM；非产品缺陷。
- `npm.ps1` 执行策略（见 U-3）。
- Sass/Vuetify 弃用告警、`test-results/.last-run.json`（Playwright 生成，位于 `src`/`tests` 之外，不影响 §0 status 签名）。
- 历史只读沙箱 `EPERM`、上一会话 CLI `0xC0000409` 崩溃（发生在写报告前，本会话已续上并完成）。

---

候选身份恒等（`644347/83/0`，`FILE_HASH_MISMATCH=0`）；全 gate 自跑绿（825/824/0、153 passed、size 0、四校验器 PASS、build ✓）；清单 1—7 逐项 PASS、五项最高要求逐条 PASS；`M3M4-FR7-E01` 功能性闭合、E01 不回归、两挂账真修、`[选择]` 正面判定通过、r9 §4 披露诚实；无新缺陷。按件判，非从宽亦非从紧。

FINAL: PASS/0
