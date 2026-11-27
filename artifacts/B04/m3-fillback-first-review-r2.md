FINAL: PASS/0

# B04 · M3 记账出口 一审 r3（二审 SR1-E01 锚点修正复核）· 只读审核报告

> 任务标题为一审 r3；落盘文件名按 `m3-fillback-first-review-rN` 序列为 r2（前一报告 `m3-fillback-first-review-r1.md`）。

- **判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部；PASS 须五项同时成立）**：
  1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
  2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`LIMIT=20000`，超限即拒提交）。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
  3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
  4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
  5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
- **角色/范围**：一审（记账出口锚点修正，记录层），执行态 exec，只读审核。除本报告外未写任何文件；未重跑 `node tools/export-batch-table.mjs B04`（会改写 rule-table.md，违反只读）。
- **本轮对象**（派单口径）：仅两件——① `artifacts/B04/fill.json` 键 `"625"`（GM-219）的 `loc` 锚点刷新；② `artifacts/B04/rule-table.md` 由导出器机械再生成（315 行）。`status`／`plan`／`ev`／`depends` 一字未动，`src/`／`tests/` 零改动。
- **权威来源**：派单给出的 OLD/NEW `loc` 逐字文本；`artifacts/B04/m3-report.md` §2/§5（一审 r1 锁定）；`artifacts/B04/m1-fillback.md:22`、`artifacts/B04/m1-fillback-remediation-r1.md:31/34`（625 的 M1 期权威值与改后 OLD `loc` 原文）；`artifacts/B04/m1-fillback-first-review-r1.md`（625 四跳链与 `depends:["@M4"]` 已判 PASS）、`artifacts/B04/m1-fillback-second-review-r1.md` E02（notes 连带判例）；`artifacts/B04/m3-fillback-first-review-r1.md`（本会话上一轮一审 r2，PASS/0，记录 625 为 M1 期继承行、未动）；当前 `src/` 源码与 `tests/` 用例；`ledger/BATCH_PLAN.md` §6.1（L219(b)、L223—226 共享文件锚点）。
- **未读**：tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`HANDOFF.md`、`PLAYBOOK.md`（按派单禁止项）。

## SR1-E01 是否关闭

**关闭**（在派单所定义的 `loc` 锚点范围内）。逐条论据：

1. **旧 0 命中字面已从 `rows["625"].loc` 移除**。M3 把 `main.js` 的 `createCrawlRoutes` 装配由单行改为多行（并注入 `observer`，见 `main.js:295`），故旧单行字面 `createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })` 在当前源码已 0 命中；实跑 `grep -F -c` = `0`，而 `...createCrawlRoutes({` = `1`。这正是 SR1-E01 的根因，本轮已针对该字段根除。
2. **NEW `loc` 的 5 个锚点逐个读行核实、全部命中所述符号**（详见第 1 节表）：`main.js:292—294`、`routes.js:41`、`queue.js:13`、`repository.js:336`、`routes.js:36`。
3. **整条生产链可逐跳复现**（组合根装配 → 路由提交 → 队列 → 仓储），见第 1 节；`ev` 用例名在 `rescan-queue.test.js:31` 实存。
4. **判定未漂移**：`status=待依赖`、`depends=["@M4"]`、`ev`、`plan` 与 M1 期权威值逐字一致（第 2 节），统计与三账不变（253/59/3）。
5. **无新失真**：本轮字节级证明只改了 625 的 `loc` 一个字符串（−7 B）＋ 1 个机械再生成文件（−7 B），其余 314 行、23 条 notes、分布、字段 diff 分解全部不变（第 4 节）。

> **附带提示（O1，非阻断）**：同一旧字面仍残留在历史说明 `notes[19]`，其 `routes.js:23`／`repository.js:185` 亦为 M1 期行号。若二审 r2 沿用 M1-E02「notes 连带一并改」标准，存在 SR1-E01 被判「未改净」的复审风险，建议主控在送二审前主动裁定（详见观察项 O1）。该残留**非本轮引入**，`loc` 字段本身已关闭 SR1-E01。

## 阻断

无（0 项）。五项派单核查（1—5）全部 PASS；未发现：新锚点指向不存在的行号或符号、`status`/`depends`/`ev`/`plan` 被改动、rule-table.md 与 fill.json 不一致、别的行号被改错、JSON 结构破坏、统计数不符、`src/`／`tests/`／`tools/`／`ledger/` 本轮被改动、把欠账写成已实现。

## 观察项

- **O1（本轮新发现，重点，非阻断）· `notes[19]` 残留同类旧锚点**。`notes[19]`（M1 记账出口，569 字）逐字含 `625 服务半区生产链＝main.js ...createCrawlRoutes({ queue: crawlQueue, isManaged: … }) → routes.js:23 queue.submit → queue.js:12 → repository.js:185 enqueueRescan，右键菜单与确认 UI 半区随 M4`。其中：单行装配字面当前 0 命中；`routes.js:23` 现为 `];`（`queue.submit` 已移至 `:41`）；`repository.js:185` 非 `enqueueRescan`（已移至 `:336`）。
  - **为何不计阻断**：(a) 本轮未引入——notes 19→23、`old-notes-identical=true`、本轮 0 条新增，字节级证明本轮改动仅为 625 `loc` 字符串 −7 B（第 4 节）；(b) SR1-E01 派单原话为「seq 625 的 `loc` 锚点漂移」，其对象是规则行的 `loc` 字段，该字段已修正并逐跳核实；(c) `notes` 属 §4「证据只增不改」的逐批历史出口记录，`notes[19]` 描述的是 M1 期状态（当时为真），要求历史记录跟随当前行号改写会与 append-only 纪律冲突；(d) 当前权威证据 `rows["625"].loc`＋`ev` 均正确，无任何规则行的证据指向不存在的行号。
  - **为何单列提示**：`m1-fillback-second-review-r1.md` E02 与 `m1-fillback-remediation-r1.md:21` 曾要求「fill.json 上一轮追加的 notes 条内同一字面一并改完整（否则 §3 锚点清零证据不成立）」；若二审 r2 沿用该标准，残留字面可能被判 SR1-E01「未改净」。另与第 5 项「同一事实不得在多处重复表示」存在既存张力：625 链事实现同时表示于 `rows["625"].loc`（NEW）与 `notes[19]`（OLD）且已分歧。建议主控裁定处理口径（例如追加一条「625 锚点随 M3 装配形态刷新」的 notes 覆盖说明，或明确 `notes[19]` 为冻结历史记录），不要等到二审被动发现。
- **O2（本轮发现）· 派单引用的二审报告未落盘**。派单称 二审 r1 为 `artifacts/B04/m3-second-review-fillback-r1.md`（codex，FAIL/1，SR1-E01），但 `Glob **/*second-review-fillback*` 无结果、`grep -rln SR1-E01 artifacts/B04` 仅命中 `m1-first-review-r5.md`／`m1-second-review-r1.md`（M1 期的同名编号）。本轮的 SR1-E01 内容取自派单正文 + M1 期判例（`m1-fillback-remediation-r1.md:31/34`、`m1-fillback.md:22`、`m1-fillback-second-review-r1.md` E02）+ 当前源码实读，派单已给出 OLD/NEW `loc` 逐字文本，审核自足，故不计阻断；仅登记 evidence-chain 缺口（按 §4「每批证据放 artifacts/<批次>/」，二审报告应补落盘）。
- **O3（本轮方法论披露）· 无「二审 r1 候选」的落盘字节快照**。`git HEAD` 是 B04 记账开工前状态（HEAD 625 = 未实现、ev 为原件坐标），而候选是未提交的工作区状态，故「一字未动」无法用「存盘前态逐字节比对」直接证明。本轮以五重独立证据替代并全部成立：(a) 派单范围声明；(b) 四个字段与 M1 期权威值逐字相等（`m1-fillback-remediation-r1.md:31` 明写「status/depends/ev/plan 不变，仅 loc 锚点字面」）；(c) OLD→NEW 差异严格限于 `loc` 的锚点行号与装配形态注记，尾部 `；右键菜单与确认 UI 半区随 M4` 逐字保留（第 2 节）；(d) 字节级：OLD `loc` 393 B → NEW 386 B（−7），`fill.json` 273140→273133（−7），`rule-table.md` 825963→825956（−7），且 OLD/NEW 均不含需 JSON 转义的字符，故文件尺寸差＝该字符串差，证明本轮对 `fill.json` 的唯一改动就是这一处；(e) 相对 HEAD 的字段 diff 分解与上一轮一审 r2 记录逐项相同（103 = 56 M3 + 30 M1 + 17 M2，OTHER=0）。
- **O4（承 r1 O3）· `depends` 记法**：仍为 `@M4`（里程碑）而非 `BATCH_PLAN.md:211` 字面示例 `["B04","B05"]`。M1 起既有、上一轮一审 PASS、本轮一字未动，非本轮自创去向，非阻断。
- **O5（承 r1 O4）· T5 是弱校验器**：`tools/verify-batch-table.mjs:81—92` 只校验 status∈允许集、`ev` 非空、`loc` 含定位符；T3/T4 对的是 `rules.jsonl`（id/原件/条目/原文），**并不**把 rule-table.md 的 `loc`/`plan`/`ev`/`status` 与 `fill.json` 比对，也**不**校验锚点在源码是否实存。本轮实质强度来自人工逐行 Read 5 处源码 + 全 315 行四列逐字比对（0 mismatch），不因机器 PASS 免核。非阻断。
- **O6（本轮口径）· 未重跑 `node --test`**：派单第 5 项只要求 `verify-batch-table.mjs B04`；本轮为纯记录层改动，`git status` 证 `src/`／`tests/` 面与 r1 同为 56 行且本轮 0 新改动（mtime 0 命中），且只读纪律「除报告外不写任何文件」排除会创建临时库的测试运行。上一轮 r2 的完整 gate（770/769/0、`not ok 0`）作为继承结论，本轮不复跑、不据以宣称新绿跑。非阻断。
- **承前且与本轮无关**：r1 的 O1（`AppBar.vue:8` 残留「seq 137」注释）、O5（1100/1102 引用 614 既有用例）、O6（218 无页面级 e2e）、O7（235 条件式判据）、O8（1092 双批去向）均未被本轮触碰，不在 625 锚点修正范围，不重复展开。

## 逐项结论（1—5）

### 1. fill.json 键 `"625"` 的 `loc` 新锚点：逐个文件读行、确认行号与符号相符、整条生产链可逐跳复现 — **PASS**

NEW `loc` 全文（当前 `fill.json` 实读）：
```
src/server/main.js:292—294 ...createCrawlRoutes({（多行装配：queue: crawlQueue、isManaged: (artistId) => isManaged(repo.getFetchScope(artistId))）→ src/server/crawl/routes.js:41 queue.submit → src/server/crawl/queue.js:13 → src/server/crawl/repository.js:336 enqueueRescan（服务半区生产链；routes.js:36 为资格检查）；右键菜单与确认 UI 半区随 M4
```

| # | 锚点 | 实读行（Read 工具，逐字） | 判断 |
|---|---|---|---|
| ① | `src/server/main.js:292—294` | `292  ...createCrawlRoutes({`／`293    queue: crawlQueue,`／`294    isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)),`／`295    observer: portObserver,`／`296  }),` | ✔ 多行装配属实；`:295` 的 observer 注入正是 SR1-E01 根因（旧单行字面失效） |
| ② | `src/server/crawl/routes.js:36` 资格检查 | `36        if (!isManaged(artistId)) {`（`37` `artist_not_managed`／`38—39` `err.status = 400`） | ✔ 确为资格检查 |
| ③ | `src/server/crawl/routes.js:41` `queue.submit` | `41        const { entry, merged } = queue.submit(artistId);`（路由 `28 path: '/api/crawl/rescan'`） | ✔ 符号命中 |
| ④ | `src/server/crawl/queue.js:13` | `12    submit(artistId) {`／`13      return repository.enqueueRescan({ artistId, now: clock() });` | ✔ `:13` 为 `enqueueRescan` 调用点（OLD 用 `:12` 定义行，NEW 改指调用点，指向「→ repository.js」这一跳更精确，非失真） |
| ⑤ | `src/server/crawl/repository.js:336` `enqueueRescan` | `336    enqueueRescan({ artistId, now }) {`（`334 // ---- rescan_queue（624—634）----`） | ✔ 符号命中 |

**逐跳链复现（实读 `grep -n`）**：`main.js:38 import { createRescanQueue } ...`／`:39 import { createCrawlRoutes } ...`／`:237 const crawlQueue = createRescanQueue({ repository: crawlRepo, clock });` → `:292—296 ...createCrawlRoutes({ queue: crawlQueue, isManaged, observer })`（组合根装配）→ 路由 `28 '/api/crawl/rescan'` handler → `:36 isManaged(artistId)` 资格拒答 → `:41 queue.submit(artistId)` → `queue.js:12→:13 repository.enqueueRescan({ artistId, now })` → `repository.js:336 enqueueRescan({ artistId, now })`。链条闭合，无断跳、无悬空符号。

**OLD 字面失效实证（SR1-E01 根因）**：
```
grep -F -c "createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => isManaged(repo.getFetchScope(artistId)) })" src/server/main.js  → 0
grep -c "...createCrawlRoutes({" src/server/main.js                                                                        → 1
grep -n "625" tests/integration/crawl/rescan-queue.test.js → 31:test('625 画师全量重扫提交经 rescan_queue 落账（执行前确认在 UI 半区，M4）；624 未管理画师被拒', ...
```
`main.js:292—294` 用 `文件:行` 范围 + `...createCrawlRoutes({` 唯一可 grep 符号字面，符合 `BATCH_PLAN.md:223—226` 共享文件锚点要求（非裸行号）。

### 2. 该行 status／depends／ev／plan 是否确实一字未动 — **PASS**

当前 `rows["625"]` 实读：`status="待依赖"`、`depends=["@M4"]`、`plan` 与 `ev` 见下。

| 字段 | 当前值 | 权威基线 | 结论 |
|---|---|---|---|
| `status` | `待依赖` | `m1-fillback.md:22`「待依赖 @M4」、`m1-fillback-first-review-r1.md:5/20/52`（四跳链满足 L219(b)）、`m3-fillback-first-review-r1.md §B3`（M1 起继承、本轮前未动） | ✔ 逐字一致 |
| `depends` | `["@M4"]` | 同上，`m1-fillback-remediation-r1.md:31` 明写 status/depends/ev/plan 不变 | ✔ 逐字一致 |
| `plan` | `验：(1) 右键菜单含全量重扫入口且执行前有确认——e2e 断言菜单项与确认步骤；(2) 与图片右键设置 DPY 标记入口互不混淆——两类菜单项枚举断言。形态：e2e。判待依赖 @M4` | `HEAD.plan` 仅尾字为 `判未实现`；`m1-fillback.md:42` 明载「`plan` 字段保留原验收计划主干，仅末尾按状态改为…判待依赖 @M4，其余文字未动」 | ✔ 实跑 `plan == HEAD.plan.replace("判未实现","判待依赖 @M4")` → `true`；`plan head preserved` → `true` |
| `ev` | `tests/integration/crawl/rescan-queue.test.js「625 画师全量重扫提交经 rescan_queue 落账（执行前确认在 UI 半区，M4）；624 未管理画师被拒」；depends @M4（右键菜单与确认 UI）` | `m1-fillback.md:22` ev 摘要同源；用例名在 `rescan-queue.test.js:31` 实存 | ✔ `ev case name present in test file : true` |

OLD→NEW `loc` 差异严格限于锚点：`OLD`（`m1-fillback-remediation-r1.md:34` 原文）尾部 `…routes.js:23 queue.submit → queue.js:12 → repository.js:185 enqueueRescan（服务半区生产链；routes.js:18 为资格检查）；右键菜单与确认 UI 半区随 M4` → `NEW` 尾部 `…routes.js:41 … queue.js:13 … repository.js:336 …（服务半区生产链；routes.js:36 为资格检查）；右键菜单与确认 UI 半区随 M4`。实跑：
```
plan == HEAD.plan with 判未实现->判待依赖 @M4 : true
plan head preserved : true
ev case name present in test file : true
NEW has stale 唯一命中/当前在 :240 : false
NEW has 292—294 : true
OLD suffix 随 M4 preserved verbatim in NEW : true  [OLD tail=确认 UI 半区随 M4 NEW tail=确认 UI 半区随 M4]
OLD numbers 23/12/185/18 all absent in NEW : true
NEW numbers 41/13/336/36 all present : true
```
`loc` 差异 = 5 处行号刷新（240→292—294、23→41、12→13、185→336、18→36）＋ 首段由「单行完整字面（唯一命中/当前在 :240）」改「`文件:行` 范围 + 多行装配注记」；描述性结构、尾部归属文本逐字保留。四个判定字段零参与。字节级佐证见第 4 节（本轮 `fill.json` 唯一字节变化即此 −7 B 的 `loc` 字符串）。

### 3. rule-table.md 是否为导出器再生成产物、与 fill.json 一致 — **PASS**

- **结构标记（导出器机械产物）**：`rule-table.md:3` `- 记录数：315`；`:328` `## 表尾说明`；数据行 315 条（`candidate lines=315 data rows=315`，T1「表 315 / 计划 315」）。表头 10 列，每数据行 `slice(1,-1).split(/(?<!\\)\|/)` 得 10 格（c[6]=实现位置、c[7]=验收计划、c[8]=证据、c[9]=状态）。与 `tools/export-batch-table.mjs` 的 `esc`（`|`→`\|`、换行→`<br>`）逆向一致。
- **GM-219(625) 行四列对比**：`seq 625 cells=10 ruleID=GM-219 status=待依赖 4col=verbatim OK | loc head=src/server/main.js:292—294 ...createCrawlRoute` — 即 rule-table.md 的 625 行已随 fill.json 同步为 NEW 锚点。
- **另抽 3 行常规行**：`seq 134 ruleID=G-CAND-141 status=已实现 4col=verbatim OK`／`seq 277 ruleID=G-CAND-291 status=待依赖 4col=verbatim OK`／`seq 1092 ruleID=S04 status=待依赖 4col=verbatim OK`。
- **全量（强于派单要求的抽样）**：对全部 315 行四列逐字比对 `rule-table.md` ↔ `fill.json`：
```
candidate lines=315 data rows=315
FULL 315-row 4-col comparison: mismatches=0
```
- 说明（O5）：`verify-batch-table.mjs` T3/T4/T6/T7 并不做这四列的 fill 比对，故上述直接比对是必要证据，不是机器 PASS 的重复。

### 4. 修正是否引入新失真（别的行号改错、破坏 JSON 结构）— **PASS**

```
node -e JSON.parse(fill.json) → rows 315 notes 23 dist {"未实现":253,"已实现":59,"待依赖":3}
changed rows total=103 M3=56 M1=30 M2=17 OTHER=0
M3 changed-field counts={"loc":56,"plan":54,"ev":56,"status":54,"depends":4}
625 in changed set: YES fields=["loc","plan","ev","status","depends"]   （相对 HEAD 的 M1 期差异，预期内）
notes HEAD=19 CUR=23 old-notes-identical=true
OLD loc bytes=393  NEW loc bytes=386  delta=-7
fill.json size delta vs r1 recorded 273140 -> 273133 = -7
rule-table.md size delta vs r1 recorded 825963 -> 825956 = -7
OLD has quote/backslash: false   NEW has quote/backslash: false
```
- **JSON 结构完好**：`JSON.parse` 成功，315 行、23 条 notes（本轮 0 新增，`notes[0..18]` 与 HEAD 逐字节相同）、分布 253/59/3 与上一轮完全一致。
- **无别的行被改**：相对 HEAD 的字段级 diff 分解＝103 行，恰为 M3 集 56 ＋ M1 集 30 ＋ M2 集 17，`OTHER=0`，与 `m3-fillback-first-review-r1.md §A6` 记录逐项相同（103 = 56 + 47）；M3 56 行内变更字段计数 `{loc:56, plan:54, ev:56, status:54, depends:4}` 与上一轮逐字相同。625 属 M1 集，其 `loc` 相对 HEAD 变更属 M1 回填既有差异，本轮变化不可见于此分解，另由字节级证明约束。
- **字节级证明本轮改动面**：OLD `loc` 393 B → NEW 386 B（−7）；`fill.json` 与 `rule-table.md` 相对上一轮一审 r2 实测尺寸各 −7 B；且两字符串均不含 `"`／`\`，JSON 转义不变，故文件尺寸差恰等于该字符串差 —— 本轮对 `fill.json` 的唯一字节改动就是 625 的 `loc`；`rule-table.md` 的 −7 B 是其机械投影。
- **改动面**：`git status --porcelain -uall -- src/ tests/` → `56`（＝r1 记录的 M1—M3 累积快照，非本轮产生）；`SRC_TESTS_NEWER_THAN_FILLJSON=0`（`fill.json` 21:10:15、`rule-table.md` 21:10:18，其后无任何 `src/`／`tests/` 文件被写）；`tools/` → `0`、`ledger/ artifacts/acceptance/` → `0`；`GT20000_COUNT=0`；`git diff --numstat` → `433 373 artifacts/B04/fill.json`、`108 104 artifacts/B04/rule-table.md`（fill.json 与上一轮 r2 记录 `433 373` 一致，单行替换不改变增删行数）。
- 结论：未把别的行号改错、未破坏 JSON、未新增文件/字段/命名空间、未动 `src/`／`tests/`／`tools/`／`ledger/`。

### 5. 统计与校验器 — **PASS**

```
node tools/verify-batch-table.mjs B04
  PASS T1 行数 — 表 315 / 计划 315
  PASS T2 seq 序列 — 315 条顺序一致
  PASS T3 id/原件/条目
  PASS T4 原文逐字
  PASS T5 状态与证据
  PASS T6 fill 键集合 — 315 键全部命中
  PASS T7 fill 行对齐 — 已填行 id 全部对齐
  统计：未实现 253 / 已实现 59 / 待依赖 3
  PASS BATCH-TABLE B04
node tools/verify-schedule.mjs   → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs → PASS V1–V7
node tools/verify-readers.mjs    → PASS ZERO-READER keys=765
find src tests -type f -size +20000c → count=0
git status --porcelain -uall -- tools/ → 0 （校验器本身未被改）
```
末行 `PASS BATCH-TABLE B04`、统计行 `未实现 253 / 已实现 59 / 待依赖 3` 与派单要求、与上一轮一审 r2 记录、与三账分布逐字一致；统计未因本次 `loc` 修正变化（锚点修正不动 status）。

## 五项逐条表态

1. **功能完整 — 成立**：625 的 `loc` 5 个锚点全部指向当前源码真实 `文件:行`，生产链逐跳复现成立；`ev` 用例名在 `rescan-queue.test.js:31` 实存；315 行统计 253/59/3 不变、不丢 seq 覆盖；四器末行全绿、体积 count=0；未交付/待依赖归属（`depends:["@M4"]`）一字未动。按最高要求 1 第一段，本轮交付项（锚点修正）有可运行证据、未交付项有既有归属；G 行终态勾选留第二段（B00—B12 完成后）统一执行，本轮不越权判终态。
2. **模块化 — 成立**：零产品代码改动（`src/tests` 面 56 行＝r1 快照，本轮 mtime 0 命中、0 新改动）；单文件 ≤20 KB（`GT20000_COUNT=0`）；依赖单向、职责分层未被扰动；判定仍单一数据源——`fill.json` 唯一事实、`rule-table.md` 纯机械派生（全 315 行四列 0 mismatch）。
3. **禁止补丁套补丁 — 成立**：修正是对 625 `loc` 的原地锚点刷新（记录层），不是第二套判定、不是覆写/旁路/兼容层、不是后置修缮基线；`notes` 只增不改（19→23、旧条目 0 差异、本轮 0 新增）；`rule-table.md` 由导出器机械再生成（本审核未重跑导出器）；原件坐标（id/原件文件名/条目号/原文）由 T3/T4 对全部 315 行守住。
4. **禁止给不存在的东西加判定、校验 — 成立**：5 个新锚点逐一 Read 实存（含 `:36` 资格检查、`:13` 调用点、`:336` 定义）；旧 0 命中字面已从 `loc` 移除（O1 记录其历史说明残留，非规则行证据）；未给缺席功能写证据、未新增不可达分支或「以后可能」回退、未对上层不变量重复校验；`PASS ZERO-READER keys=765`。
5. **必须留下良好的修改空间 — 成立（附 O1 提示）**：改动面严格限于 1 个字符串（`fill.json` 625 `loc`，−7 B）＋ 1 个机械再生成文件（`rule-table.md`，−7 B），字节级证明本轮无其他改动；小改动不牵涉多处更改。`O1` 提示 625 链事实现同时表示于 `rows["625"].loc`（NEW）与 `notes[19]`（OLD）且分歧，属第 5 项「同一事实不得在多处重复表示」的既存张力——但该表示自 M1 起存在、本轮未新增、且 `notes` 受 §4 只增不改约束，故不计本轮阻断，仅提请主控在二审 r2 前裁定口径。

## 复核过的锚点清单

- **源码（逐行 Read / grep）**：`src/server/main.js:38/39/115/117/237/241/269/283—303`（`292—296` 多行装配、`295 observer: portObserver`、`237 const crawlQueue = createRescanQueue(...)`）、`src/server/crawl/routes.js:28—46`（`:36` 资格检查、`:41 queue.submit`）、`src/server/crawl/queue.js:9—14`（`:12 submit` 定义、`:13 repository.enqueueRescan(...)`）、`src/server/crawl/repository.js:328—346`（`:336 enqueueRescan`）、`tests/integration/crawl/rescan-queue.test.js:31`（625 用例名）。
- **OLD `loc` 原文**：`artifacts/B04/m1-fillback-remediation-r1.md:31/34`（「status/depends/ev/plan 不变，仅 loc 锚点字面」＋改后完整字面）、`artifacts/B04/m1-fillback.md:22`（625 判待依赖 @M4 的落点/ev/depends）、`artifacts/B04/m1-fillback-second-review-r1.md:20/45—76/105`（E02 省略号锚点不可 grep、链 `:23/:12—13/:185`、notes 连带判例）、`artifacts/B04/m1-fillback-first-review-r1.md:5/20/52/64`（625 四跳链满足 L219(b)、共享文件锚点用唯一可 grep 字面）。
- **上一轮判例**：`artifacts/B04/m3-fillback-first-review-r1.md`（PASS/0；§B3 记 625 为 M1 起继承待依赖行、本轮前未动；§A6 记 103 = 56 M3 + 47 非 M3、M3 字段计数；§C 记 253/59/3 与六项 gate；§D 记 `fill.json` 273140 B、`src/tests` 面 56 行）。
- **当前账目**：`artifacts/B04/fill.json`（315 行、notes 23、`rows["625"]` 全字段、OLD→NEW `loc` 差异、字节级尺寸差）、`artifacts/B04/rule-table.md`（`:3 记录数：315`、`:328 ## 表尾说明`、315 数据行、625/134/277/1092 四行四列、全 315 行四列 0 mismatch）。
- **工具/判据**：`tools/export-batch-table.mjs`（`esc`）、`tools/verify-batch-table.mjs:30—41`（`unesc`/`pad`/`slice(1,-1).split(/(?<!\\)\|/)`）、`:49—125`（T1—T7、统计、末行）、`ledger/BATCH_PLAN.md` §6.1（L219(b)、L223—226 共享文件锚点）。
- **校验命令末行**：`PASS BATCH-TABLE B04`／`统计：未实现 253 / 已实现 59 / 待依赖 3`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS V1–V7`／`PASS ZERO-READER keys=765`／`count=0`／`FULL 315-row 4-col comparison: mismatches=0`／`changed rows total=103 M3=56 M1=30 M2=17 OTHER=0`／`OLD loc bytes=393  NEW loc bytes=386  delta=-7`／`SRC_TESTS_NEWER_THAN_FILLJSON=0`／`GT20000_COUNT=0`／`git status ... tools/ → 0`。
- **未读/未做确认**：未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`HANDOFF.md`、`PLAYBOOK.md`；未运行 `node tools/export-batch-table.mjs B04`（会写 rule-table.md）；未运行 `node --test`（见 O6）；未 `git add/commit/tag`；除本报告外未写任何文件。

---
本报告为一审（记录层锚点修正复核）只读结论：**SR1-E01 关闭，PASS/0，0 新阻断**。按 `AGENTS.md` §5，记录层改动不触发重审，但候选是否进入二审、以及 O1 的 `notes[19]` 残留口径，由主控裁定；本报告不构成 B04 收口、不构成功能已实现，G 行终态随最高要求 1 第二段统一执行。
