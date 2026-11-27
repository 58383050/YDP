FINAL: PASS/0

# B04 · M3 一审 r2（记账出口回填，内容层）· 只读审核报告

- 判据＝项目最高要求五项（AGENTS.md 顶部原文，缺一不可）：① 功能完整（本批交付 seq 有可运行证据＋gate 全绿＋未交付项有归属；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作单批收口条件）；② 模块化（依赖单向、分层、领域可脱离 UI 测试、单文件 ≤20 KB，超限只能按功能边界拆分，禁压缩/代码生成绕过/`--no-verify`/上调阈值）；③ 禁止补丁套补丁（同一业务规则只有一个权威实现，不覆写、不旁路、不兼容层、不后置修缮基线）；④ 禁止给不存在的东西加判定、校验（不放无调用方公开面、不重复校验上层已保证的不变量、不写不可达分支、不为「以后可能」写回退）；⑤ 必须留下良好的修改空间（小改动不牵涉太多更改、同一事实不多处重复表示）。
- 角色＝一审 r2（记账出口，内容层），执行态只读；除本报告外未修改任何既有文件。
- 审核对象（本轮新增字节）：`artifacts/B04/fill.json`（56 行判定字段＋`notes` 追加 1 条）、`artifacts/B04/rule-table.md`（`node tools/export-batch-table.mjs B04` 机械再生成）、`artifacts/B04/m3-fillback.md`（22710 B）。
- 权威来源＝`artifacts/B04/m3-report.md` §2（56 行落点表 L56—L111）＋§5（缺口与去向 L167—L172），已由一审 r1（`artifacts/B04/m3-first-review-r1.md`，PASS/0）锁定；本轮为抄录＋按分支判，不重新判定交付物。
- 判定口径＝`artifacts/B04/construction-plan.md` §10.4 ＋ `ledger/BATCH_PLAN.md` §6.1 判定分支 D（甲＝否定型/保留型，缺席可证，不要求生产调用链；乙＝正向行为，须本批生产调用链）＋(a)(b)(c) 待依赖三条件（L219(b)：已交付半区无生产调用链者不得写待依赖）。
- 未读：tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`HANDOFF.md`、`PLAYBOOK.md`（按派单禁止项）。
- 同类判例已读：`artifacts/B04/m2-second-review-r4.md`、`artifacts/B04/m1-fillback-first-review-r1.md`、`artifacts/B04/m3-first-review-r1.md`。

## 阻断

无（0 项）。A/B/C/D/E 五节均 PASS，未发现：状态与报告不符、`loc` 行号越界/符号不存在/指错文件、用例名不存在、`depends` 自创去向、待依赖三条件不成立、统计数不符、`src/`／`tests/` 被动过、把欠账写成已实现。

## 观察项

- **O1**（承 r1 O1）`src/web/shell/AppBar.vue:8` 注释仍写「seq 137 顶栏 S04 入口（B04 M3）」，实际该 `dashboard-toggle` 入口服务 seq 1092/254。1092 本轮判待依赖且 `loc` 引此文件，注释序号与实现不符。注释层，不改功能与判定，非阻断；随后续精修处理。
- **O2** `node --test` 一次未复现抖动：首次 `node --test 2>&1 | tail -n 12` 末尾出现 `tests/integration/account-health/runner-core.test.js:35` 的 `ERR_ASSERTION`（actual 1700604800000 / expected 0）。该用例属 B02/M1 期账号健康域（真实 socket＋临时库），非本轮改动面（D 证 `src/tests` 自 r1 起零字节改动）。其后 3 次连跑、末次完整捕获（`exit=0`、770/769/0、`not ok 0`）、该单文件隔离 5/5 全绿，抖动未复现。按派单 C 口径以完整捕获的绿跑判 gate；如实登记，不计阻断。
- **O3** `depends` 记法为 `@M4`/`@M5`（里程碑）而非 `BATCH_PLAN.md:211` 字面示例 `["B04","B05"]`，也未写成 `construction-plan.md` §10.4「每条依赖点写到具体目标 seq」。但 4 行 `depends` 的批次指针全部取自 m3-report §5 逐字给出的 `@M4`/`@M5`，625 的 `@M4` 为 M1 起既有一审 PASS 状态，属继承记法、非本轮自创。非阻断。
- **O4** `tools/verify-batch-table.mjs` T5 为弱校验（仅状态∈允许集、证据非空、`loc` 含定位符；M1 一审 O1 已登记）。56 行的实质判定依赖本轮人工逐行复核（B/E 节已完成），不因 T5 全绿而免核。非阻断。
- **O5** 1100/1102 的保留型/乙支证据引用 B02 既有 614 用例（`m3-report.md` §5-4 已披露：本批引用 B02 既有用例作证据，本 M 无新增服务端改动）。按 §6.1 D(甲)「缺席可证」＋「单一实现不重复登记」成立。非阻断。
- **O6** 218 无页面级可见性 e2e 断言（§2 L63 只列 unit 订阅链＋unit 服务端发布半区）。但乙支生产链已逐跳接通（`web/main.js:48` → `shell/store.js:147` → `PortMonitorPage.vue:70`），符合 §6.1 D(乙)。非阻断。
- **O7** 235 以 PT18=A 条件式义务判已实现（当前系统无可信映射证据 ⇒ 规则要求形态＝「当前节点未知」，e2e 断言不含端口号 791），`m3-fillback.md` §6 已自列存疑；节点映射事实源在 @M4/M5 落地后该段形态自然升级，本批判定不冻结上游（§5-6 同口径）。非阻断。
- **O8** 1092 的 `depends=["@M4","@M5"]` 由 §5-1(@M5)＋§5-2(@M4) 合并推导，§5 无 1092 的逐字单列去向。但两个批次指针均在 §5 逐字出现，且 S04 原文（`S_CURRENT.json` index=3）逐字列有「整体统计、当前抓取、等待/队列、失败、恢复、任务进展」义务段，去向非自创。非阻断。

## A/B/C/D/E 逐项结论

### A. 56 行与报告一致 — **PASS**

- **A1 行齐**：M3 56 seq（construction-plan §9：`134、212—243、245—247、251、252、254、255、258、263、268—271、273—277、434、1092、1100、1102、1108`）在 `fill.json.rows` 全部存在；`rule-table.md` 数据行 315 条与计划一致。
  末行原文：`PASS T1 行数 — 表 315 / 计划 315`／`PASS T2 seq 序列 — 315 条顺序一致`
- **A2 `loc` 与报告一致且真实存在**：56 行 `loc` 全部与 `m3-report.md` §2「实现位置」同源（E2 另证 `fill`↔`rule-table` 四列逐字相等）。实扫 24 个 `src/…` 文件路径 + 17 个 `data-testid` 字面 + 全部反引号唯一 grep 字面，4 处工具化 MISS 均为检查器/缩写假象，逐一 grep 复核：
  - seq 215 `port-card-section-network/requests/errors` 是 §2 L60 的逐字缩写，实际三个 testid 在 `PortCard.vue:26/32/54`（`port-card-section-network`／`-requests`／`-errors`）；
  - seq 213 `` data-testid="port-card-status-${port}" `` 为模板字面，实际 `:data-testid="`port-card-status-${port}`"` 在 `PortCard.vue:18`；
  - seq 243 `src/server/crawl/results.js` **ABSENT 是正确的**：该行 未实现、`loc` 是「未交付…未改 results.js」的否定引用；
  - seq 258 `DashboardPage.vue/PortCard.vue` 为两文件斜杠缩写，两文件均存在。
  末行原文：`=== 215 real testids === … 26/32/54`、`=== 243 results.js existence (expect absent) === ABSENT`、`grep -n "port-card-section-network/requests/errors" artifacts/B04/m3-report.md → 60:| 215 | …`
- **A3 `ev` 用例名全部命中**：56 行 `ev` 内 97 个用例名字面逐条 `grep -F` 在所指 `tests/` 文件内命中（0 miss，含文件归属纠错：unit observer 6 例在 `port-observer.test.js`、e2e 273 例在 `port-monitor.spec.js`）；证据引用专指 `evidence/m3-node.txt`（31 行）/ `evidence/m3-e2e.txt`（24 行），无第三文件（107846 B / 3943 B，均存在）。
  末行原文：`A6 ev refs: m3-node=31 m3-e2e=24 other-evidence=0`
- **A4 原件坐标未被改写**：全 315 行 `id` 与 `git show HEAD:artifacts/B04/fill.json` 比对 0 差异；56 行 `ev` 全部以 HEAD 的 `ev` 为前缀（0 违反），即原件坐标保留、M3 文本只追加；T3/T4 对全部 315 行核 `id`/原件文件名/条目号/原文逐字；抽核 5 行（134/243/277/1092/1108）四坐标逐字一致。
  末行原文：`A1 id diffs over 315 rows = 0`／`A4 ev prefix violations = 0`／`PASS T3 id/原件/条目 — `／`PASS T4 原文逐字 — `／`seq 1092 | id S04 = S04 | file S_CURRENT.json = S_CURRENT.json | index 3 = 3 | 原文 逐字一致`
- **A5 `notes` 只追加不改旧**：HEAD 19 → 现 23；`notes[0..18]` 逐字节 0 差异；新增 4 条分别为 M1 出口 / 记账整改 r1 / M2 出口 / **M3 出口**（仅 `notes[22]` 属本轮，派单「+1」口径成立）。
  末行原文：`A2 notes[0..18] diffs = 0 ; appended = 4`／`22: M3 记账出口（2026-11-11）：本单回填 56 行（seq 134、212—243…`
- **A6 其他 259 行未动**：`fill.json` 字段级 diff 共 103 行 = **56 个 M3 行** + **47 个非 M3 行**；47 行恰为 M1 集（30：614—639、1032、1033、1038、1067）∪ M2 集（17：197/198/199/200/205/207/210/248/259/320/435/825/826/827/828/1078/1104），系前两轮回填累积，非本轮产生。56 个 M3 行内变更字段：`loc` 56 / `plan` 54 / `ev` 56 / `status` 54 / `depends` 4（52 已实现＋2 待依赖＝54 行得 `status`；4 个非已实现行得 `depends`），与抄录动作完全吻合。
  末行原文：`A3 changed rows total = 103 ; M3 = 56 ; non-M3 = 47`／`A3 field counts within M3 56 = {"loc":56,"plan":54,"ev":56,"status":54,"depends":4}`

### B. 状态判定是否站得住（本轮重点）— **PASS**

判据：`construction-plan.md` §10.4 ＋ `BATCH_PLAN.md` §6.1 判定分支 D（L216—222）＋(a)(b)(c)（L210—219）。

- **B1 已实现 52 行 · 义务段可观察点全被本 M 证据覆盖**：`m3-fillback.md` §2 对每行按 (1)(2)(3) 义务段逐段标 甲/乙 支与证据，无「只做了负向／只做服务端半区／只做 UI 半区」却整行判已实现者：
  - 纯甲型（否定/保留型，缺席可证，L217 明确「此类不要求生产调用链」）：252/258/255/238/1102，及 1100 的甲段；
  - 甲+乙混合（乙段均给出生产链或 B02 单一实现链路）：1100（乙＝`rounds.js ensureStartupRound ← src/server/main.js:261`，与 M1 已实现行 614 同一链，§5-4 已披露不重复登记）、218（乙＝`web/main.js:48`→`store.js:147`→`PortMonitorPage.vue:70`）、134/263（乙＝POQ `buildRuntimeView` ← `port-observer.js:237` ← `main.js:241` 组合根）、239（乙＝`port-observer.js decideExitRegistration/probeOneExit` → 池 `setExitMapping`）、277 已交付半区（见 B3）；
  - 反查「半区」嫌疑：243 的 web 半区＋RS 出口未交付 → 判 未实现（未混入 已实现）；1108 的负向半区虽已证、正向本体未交付 → 判 未实现（未混入 已实现）。
  - `ev` 能看出走哪一支（L222 How to apply）：52 行 `ev` 均带 unit/int/e2e 用例名与负向枚举，无一为空。
- **B2 未实现 2 行 · 确有本 M 外义务段、`depends` 与 §5 逐字一致**：
  - **243**：§2 L88「**未交付**（派单 §缺口 (a)：web 半区＋RS 出口归 @M5）」、§5-1「未交付——web 半区＋RS 出口归 **@M5**」→ `fill.status=未实现`、`depends=["@M5"]`；`src/server/crawl/results.js` 实为 ABSENT，无半成品。✔
  - **1108**：§2 L111「任务状态并入 S04 页签，任务页本体 @M4」、§5-2「任务页本体（运行/排队/失败/重试状态呈现）随 **@M4**」→ `depends=["@M4"]`；已交付半区纯负向（缺席可证、无生产调用链），按 L219(b) **不得**写待依赖，判 未实现 正确。✔
  - 两行均无自创去向；`depends` 与 §5 逐字同。
- **B3 待依赖 · (a)(b)(c) 三条件逐跳核（L219(b) 重点）**：本轮新增 2 行（277、1092）；625 为 M1 起既有行（`m1-fillback-first-review-r1.md` 已判四跳链满足 L219(b)、`depends:["@M4"]`），本轮未动，不属本轮但一并复核。
  - **277** `depends=["@M4"]`：(a) 本批该做的已交付且有可运行证据＝STORE 会话态唯一持有者（`e2e 273`/`274`＋unit store「273/231」「274 各内页滚动记忆独立保存」）；(b) **生产调用链逐跳在案**：`src/web/shell/store.js:26 dashboardScroll`／`:29 portExpanded`／`:126 setDashboardScroll`（`:127` 键限四内页 guard）／`:134 togglePortExpanded`（`:141 list.shift()`）← `src/web/dashboard/DashboardPage.vue:33 import`／`:90 setDashboardScroll(key, this.$refs.body.scrollTop)`／`:92 restoreScroll`；`src/web/dashboard/PortMonitorPage.vue:48 import`／`:102 togglePortExpanded(port)`；(c) 余下义务段＝任务选中/搜索筛选记忆，归任务页本体，去向 m3-report §5-3「筛选域随 **@M4** 验收」逐字同。三条件成立。
  - **1092** `depends=["@M4","@M5"]`：(a) 已交付且有可运行证据＝顶栏专属入口＋四内页签就位（`e2e 252/254/258` 可达＋unit routes「M3 #/dashboard 精确形态解析」）；(b) **生产调用链逐跳在案**：`src/web/shell/AppBar.vue:11 <v-btn data-testid="dashboard-toggle" @click="openDashboard">` → `:23—24 openDashboard() { location.hash = '#/dashboard' }` → `src/web/shell/routes.js:7 parseHash`／`:13 if (h === '/dashboard') return { page: 'dashboard' }`（由 `src/web/main.js:4 import parseHash`／`:38 parseHash(location.hash)`／`:42 window.addEventListener('hashchange', this.onHash)`／`:56 this.route = parseHash(location.hash)` 驱动）→ `src/web/App.vue:11 <DashboardPage v-else-if="route.page === 'dashboard'" />`／`:56 import`；(c) 余下义务段＝「集中查看整体统计、当前抓取、等待/队列、失败、恢复、任务进展」的内容本体，S04 原文（`S_CURRENT.json` index=3）逐字列有该义务集；去向 §5-1(@M5 成果汇总)／§5-2(@M4 任务页)，两指针均在 §5 逐字出现（见 O8）。三条件成立。
  - **1108 的对照**：已交付半区为纯负向（e2e 顶栏无「队列」枚举＋路由枚举），无正向生产调用链 → 按 L219(b) 只能 未实现。277/1092（有链→待依赖）与 1108（纯负向→未实现）的区分内部一致，且与 M1 判例同口径。
  - 结论：无「无生产调用链却写待依赖」的行，无需改判。
- **B4 分布复算**：56 = 已实现 52 + 未实现 2 + 待依赖 2；非 M3 259 行 = 已实现 7 / 未实现 251 / 待依赖 1（HEAD 期 M1/M2 判定），合计 = 253 / 59 / 3；与 `verify-batch-table` delta 307/7/1 → 253/59/3 完全对齐（307−52−2＝253；7＋52＝59；1＋2＝3；315）。
  末行原文：`A5 M3 56 dist = {"已实现":52,"未实现":2,"待依赖":2,"不符":0,"不涉及":0}`／`A5 full 315 dist = {"已实现":59,"未实现":253,"待依赖":3,"不符":0,"不涉及":0}`／`统计：未实现 253 / 已实现 59 / 待依赖 3`

### C. 机检复算（自己跑）— **PASS**

六项全绿，校验器本身未改（`git status --porcelain -uall -- tools/` 空，见 D）。

```
node tools/verify-batch-table.mjs B04  → 统计：未实现 253 / 已实现 59 / 待依赖 3
                                      → PASS BATCH-TABLE B04
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-readers.mjs         → PASS ZERO-READER keys=765
find src tests -type f -size +20000c  → >20000 B count=0
node --test                           → exit=0 / ℹ tests 770 / ℹ pass 769 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ todo 0 / not ok 0
```

末行原文逐条：`PASS BATCH-TABLE B04`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS V1–V7`／`PASS ZERO-READER keys=765`／`>20000 B count=0`／`ℹ fail 0`。
统计行 253/59/3 与派单要求完全一致；`node --test` 以完整捕获的末次运行为准（一次性未复现抖动见 O2，5 次复跑＋隔离 5/5 全绿，`not ok 0`）。

### D. 改动面 — **PASS**

```
git status --porcelain -uall -- src/ tests/                    → 56 lines（＝r1 记录面，13 M src + 9 M tests + M1/M2/M3 新增 ?? 文件）
Get-ChildItem src,tests -Recurse -File | ? LastWriteTime -gt 2026-11-11T19:02:00 → MTIME_GT_1902_COUNT=0
Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000   → GT20000_COUNT=0
git status --porcelain -uall -- tools/ ledger/ artifacts/acceptance/ → 0
git status --porcelain -uall -- tools/                        → 0（校验器本身不许改）
git diff --numstat -- artifacts/B04/fill.json                 → 433 373 artifacts/B04/fill.json
git show HEAD:artifacts/B04/fill.json                        → HEAD rows 315 notes 19
```

末行原文：`56`／`MTIME_GT_1902_COUNT=0`／`GT20000_COUNT=0`／`0`／`0`／`433	373	artifacts/B04/fill.json`／`HEAD rows 315 notes 19`。
本轮未产生任何 `src/`、`tests/`、`tools/`、`ledger/` 的新增或修改：`src/tests` 面与 r1 逐字同为 56 行，19:02 后 mtime 0 命中，超 20 KB 0 件。`m3-fillback.md` §5 自述派单假设「27 行」与实际 42/56 行不符，本轮实测 D1=56 与 r1 面一致，差额为 M1—M3 累积快照（A6 的 47 非 M3 行即其来源），非本轮产生。

### E. 五项逐条判定（针对本轮记账改动）— **PASS**

- **E1（功能完整）**：56 行逐条有判定＋实现位置＋可运行证据（97/97 用例名命中、证据专指 m3-node/m3-e2e 两文件），无丢 seq 覆盖；未交付 2 行有归属（243→@M5、1108→@M4），2 行待依赖有归属（277→@M4、1092→@M4+@M5）；gate 六项全绿。按最高要求 1 第一段，本批交付项有证据、未交付项有归属成立；G 行终态留第二段统一执行，本轮未越权判终态。
- **E2（模块化 / 单一数据源）**：`rule-table.md` 为 `fill.json` 的纯机械派生。用 `verify-batch-table.mjs:33—41` 的 `unesc`/`pad`/`slice(1,-1).split(/(?<!\\)\|/)` 原样解析，对 56 行四列（c[6]=实现位置、c[7]=验收计划、c[8]=证据、c[9]=状态）与 `fill.rows[seq]` 逐字比对：**56/56 mismatches 0**。末行原文：`E2: checked 56 rows, mismatches 0`。
  （说明：先前一轮临时检查器因 Bash 层反斜杠被吞导致 `/(?<!\)\|/` 解析失败而误报 56/56 mismatch，属检查器缺陷；改用 Write 工具落脚本、`tools/export-batch-table.mjs:33—36` 的 `esc` 逆向后复算为 0，且 `verify-batch-table.mjs` T3/T4/T7 全 PASS 同向印证。）
- **E3（禁止补丁套补丁 / 无第二套判定）**：`m3-fillback.md` §2 的 56 行逐行判定与 `fill.json` 的 `status`/`depends` 全等（0 diff），§1 分布 253/59/3 与校验器统计行逐字对齐；无第二套判定集、无覆写/旁路/兼容层、无后置修缮基线。末行原文：`E3: fillback §2 rows parsed = 56`／`E3: checked 56 rows, diffs 0`。
- **E4（禁止给不存在的东西加判定、校验）**：无「给不存在的实现写证据」——243 的 `results.js` ABSENT 只作否定引用且整行判 未实现；52 个已实现行的 `loc` 末跳符号均在 `src/` 有非定义消费（m3-fillback §3 机械扫描 0 反例；本轮 A2 复核 24 路径/17 testid/全部反引号字面）；`verify-readers` `PASS ZERO-READER keys=765` 无零读者公开面。
- **E5（必须留下良好的修改空间）**：同一事实只表示一次——判定事实只在 `fill.json`，`rule-table.md` 纯派生（E2 逐字相等），`m3-fillback.md` 为说明性复述且与 fill 全等（E3）；`notes` 追加不改旧；本轮未触碰不应触碰的文件（D：tools/ledger/acceptance 空、src/tests 零改动）。小改动不牵涉多处更改：`fill.json` 56 行字段原地回填，未新增文件/字段/命名空间。

## 五项逐条表态

1. **功能完整 — 成立**：56 行逐行判定＋落点＋可运行证据齐备（97/97 用例名命中、两证据文件专指），未交付 4 行逐条有归属（243/1108 欠账、277/1092 待依赖），gate 六项全绿（统计 253/59/3 与 delta 精确对齐），未丢 seq 覆盖；未把欠账写成已实现（243/1108 均 未实现）。终态勾选按第二段留全工程完成后统一执行，本轮不越权。
2. **模块化 — 成立**：判定单一数据源未破（`fill.json` 唯一事实、`rule-table.md` 纯派生 56/56 逐字相等）；单文件 ≤20 KB（count=0）；`src/tests` 零改动、依赖面未被记账动作扰动。
3. **禁止补丁套补丁 — 成立**：无第二套判定集、无覆写/旁路/兼容层、无后置修缮基线；`notes` 只追加，`ev` 只追加在 HEAD 前缀之后（A4 0 违反），原件坐标逐字未改。
4. **禁止给不存在的东西加判定、校验 — 成立**：243 未交付不写实装证据；52 个已实现行的 `loc` 末跳符号实扫有非定义消费；`verify-readers` ZERO-READER PASS；无为空实现背书。
5. **必须留下良好的修改空间 — 成立**：同一事实不多处重复表示（E2/E3 双证）；本轮改动面严格限于 `artifacts/B04/fill.json`（56 行字段＋1 条 note）、`rule-table.md`（机械再生成）、`m3-fillback.md`（本报告审核对象）；`tools/`、`ledger/`、`src/`、`tests/`、`artifacts/acceptance/` 全部零改动。

## 逐行状态复核表（56 行）

报告判定＝`m3-report.md` §2（L56—L111）的落点/用例所给交付结论＋§5（L167—L172）缺口与去向；fill 判定＝`artifacts/B04/fill.json` 的 `status`（＋`depends`）。生产链证据列：52 个已实现行的统一基线＝「§2 用例名（97/97 `grep -F` 命中）＋ `loc` 末跳符号在 `src/` 非定义消费（m3-fillback §3 机械扫描 0 反例，本轮 A2 复核）＋ 组件经 `web/main.js`/路由装配」；仅对 B 节重点核验的 5 行（277/1092/1100/1102/1108）给出逐跳链或负向枚举。

| seq | 报告判定 | fill 判定 | 一致? | 生产链证据 |
|---:|---|---|:---:|---|
| 134 | §2 L56 交付（乙＋甲） | 已实现 | ✔ | `RuntimePage.vue` `runtime-requests-note`；POQ `buildRuntimeView` ← `port-observer.js:237` ← `main.js:241`；unit「134 runtimeView…」＋e2e「134 请求计数与调度状态…」 |
| 212 | §2 L57 交付 | 已实现 | ✔ | `PortMonitorPage.vue` `port-monitor-page`；`routes.js` GET `/api/dashboard/ports`；int「212/215/213…」 |
| 213 | §2 L58 交付 | 已实现 | ✔ | `PortCard.vue:18` `:data-testid="`port-card-status-${port}`"`；POQ `deriveStatus`；unit「213 端口状态推导…」 |
| 214 | §2 L59 交付 | 已实现 | ✔ | `PortCard.vue` `.pc`＋`PortMonitorPage.vue` `.pm__grid` `repeat(2, minmax(0, 1fr))`；e2e「213/216/240…」 |
| 215 | §2 L60 交付 | 已实现 | ✔ | `PortCard.vue:26/32/54` 三 testid（报告缩写逐字）；POQ `buildPortView`；unit「215（PT03=C）…」 |
| 216 | §2 L61 交付 | 已实现 | ✔ | `PortMonitorPage.vue` `load()` 服务端唯一排序直出、组件不重排；e2e data-port 升序 |
| 217 | §2 L62 交付 | 已实现 | ✔ | `PortCard.vue` `.pc__head`＋`aria-expanded`；e2e「217/223/231/255…」 |
| 218 | §2 L63 交付（乙＋甲） | 已实现 | ✔ | 逐跳：`web/main.js:48` `crawl-changed`→`bumpCrawlRevision()` → `store.js:147` → `PortMonitorPage.vue:70` `onCrawlChanged`；unit 订阅链＋服务端发布半区（O6） |
| 219 | §2 L64 交付 | 已实现 | ✔ | `PortCard.vue` `port-card-stale`＋`LAST_UPDATE`；unit「215（PT03=C）…stale」 |
| 220 | §2 L65 交付 | 已实现 | ✔ | POQ `summarizeWindow`（covered/分类计数/inFlight/lastError）；unit「220/232…」两例 |
| 221 | §2 L66 交付 | 已实现 | ✔ | `PortCardDetail.vue` `port-card-detail-run`；POQ `summarizeRun`；unit「221/222…」＋e2e「221/233…」 |
| 222 | §2 L67 交付 | 已实现 | ✔ | POQ `deriveCooldown`；unit「222（PT08）冷却窗…」 |
| 223 | §2 L68 交付 | 已实现 | ✔ | `store.js:134 togglePortExpanded`／`:141 list.shift()`；e2e「217/223/231/255…」 |
| 224 | §2 L69 交付 | 已实现 | ✔ | `PortCard.vue` `staleVisible`／`port-card-last-update`；unit stale 唯一口径（PT12=C） |
| 225 | §2 L70 交付 | 已实现 | ✔ | `PortCard.vue` `<PortCardDetail v-if="expanded" :view="view" />`；e2e「221/233…」 |
| 226 | §2 L71 交付 | 已实现 | ✔ | POQ `deriveFrequency`（1.8s＋hasActiveWork）；unit「226/229/230…」 |
| 227 | §2 L72 交付 | 已实现 | ✔ | POQ `deriveStates`＋`PortCardStatus.vue` `port-card-status-dual`＋`labels.js` NODE_STATE/PIXIV_STATE |
| 228 | §2 L73 交付 | 已实现 | ✔ | `PortCardStatus.vue` `joinDualState`；e2e「241/215…」 |
| 229 | §2 L74 交付 | 已实现 | ✔ | `PortCard.vue` `frequencyVisible`；unit「226/229/230…」 |
| 230 | §2 L75 交付 | 已实现 | ✔ | `PortCard.vue` `recoveredVisible`＋POQ `deriveFrequency.cleared`；unit 合同读点断言 |
| 231 | §2 L76 交付 | 已实现 | ✔ | `store.js:134 togglePortExpanded` 第三张收最早；e2e＋unit store「273/231…」 |
| 232 | §2 L77 交付 | 已实现 | ✔ | `PortCard.vue` `zeroVisible`／`port-card-zero-request`／`port-card-no-sample`；e2e「232 窗口口径三态直示…」 |
| 233 | §2 L78 交付 | 已实现 | ✔ | `PortCardDetail.vue` `filteredEvents`＋POQ `portEvents`；unit「221/233…」 |
| 234 | §2 L79 交付 | 已实现 | ✔ | POQ `deriveLast429`＋`PortCard.vue` `port-card-last-429`；unit「234（PT17=B）…四态」 |
| 235 | §2 L80 交付（PT18=A 条件式，§5-6） | 已实现 | ✔ | `PortCardStatus.vue` `nodeText2` 三态门控；e2e「241/215…」当前节点未知、不含 791（O7） |
| 236 | §2 L81 交付 | 已实现 | ✔ | POQ `classifySwitch`＋`port-observer.js` `record` 翻转保 chainId；unit「236（PT19=C）…」 |
| 237 | §2 L82 交付 | 已实现 | ✔ | `PortCard.vue` `switchText`（L0 空串/L2 需节点证据）；unit 反例甲 |
| 238 | §2 L83 交付（甲） | 已实现 | ✔ | `PortCard.vue` 负向（无重试/探活/切换/清理控件）＋`port-observer.js` `errorSummary`；e2e「246/238…」 |
| 239 | §2 L84 交付（乙） | 已实现 | ✔ | `port-observer.js` `decideExitRegistration`/`probeOneExit`/`observeExits` → 池 `setExitMapping`；REPO `latestVerifiedExitPerPort`/`latestConflictPerPort`；int「239 登记链①②③」 |
| 240 | §2 L85 交付 | 已实现 | ✔ | `PortMonitorPage.vue` 固定序直出、状态变更不移位；e2e「213/216/240…」 |
| 241 | §2 L86 交付 | 已实现 | ✔ | `PortCard.vue` `pc__section` 三信息区；e2e「241/215…」 |
| 242 | §2 L87 交付 | 已实现 | ✔ | `PortMonitorPage.vue` `port-monitor-other` 默认展开直显；e2e「247 其他来源分组…」 |
| 243 | §2 L88 **未交付**；§5-1 @M5 | 未实现 `["@M5"]` | ✔ | 无半成品：`src/server/crawl/results.js` **ABSENT**（否定引用）；无 web 半区/RS 出口 |
| 245 | §2 L89 交付 | 已实现 | ✔ | `PortMonitorPage.vue` `@container (max-width: 719px)`；e2e 600px 视口单列断言 |
| 246 | §2 L90 交付 | 已实现 | ✔ | `PortCard.vue` `.pc__error` ellipsis＋`errorSummary`＋REPO 脱敏；unit「246 脱敏收口…」 |
| 247 | §2 L91 交付 | 已实现 | ✔ | `PortMonitorPage.vue` `port-monitor-other-empty` 一行紧凑空态；e2e「247…」 |
| 251 | §2 L92 交付 | 已实现 | ✔ | `DashboardPage.vue` `cssVars` ← `tokens.json` 唯一来源；e2e「251 S04 视觉走 tokens…」 |
| 252 | §2 L93 交付（甲） | 已实现 | ✔ | `DashboardPage.vue` 负向（无 h1/副说明/徽标）；e2e「252/254/258 壳负向…」枚举 0 命中 |
| 254 | §2 L94 交付 | 已实现 | ✔ | `AppBar.vue:11` `dashboard-toggle`（页签不进顶栏）；e2e「252/254/258…」 |
| 255 | §2 L95 交付（甲） | 已实现 | ✔ | `PortCard.vue` 负向（无底部整行展开按钮）；e2e「217/223/231/255…」 |
| 258 | §2 L96 交付（甲） | 已实现 | ✔ | `DashboardPage.vue`/`PortCard.vue` 负向（无重试/手动刷新）；e2e 文案枚举 0 命中 |
| 263 | §2 L97 交付 | 已实现 | ✔ | `RuntimePage.vue` `runtime-cache-cover`/`runtime-cache-response`＋`cache-governor.js stats()`＋POQ `buildRuntimeView` cache；unit/int/e2e 263 三例 |
| 268 | §2 L98 交付 | 已实现 | ✔ | `RuntimePage.vue` 独立内页（缓存/调度健康归本页）；e2e「268 内容归属…」 |
| 269 | §2 L99 交付 | 已实现 | ✔ | `labels.js` `TABS` 四内页正式名称唯一来源；e2e「269/270/271…」 |
| 270 | §2 L100 交付 | 已实现 | ✔ | `DashboardTabs.vue` 固定序（端口监控→抓取任务→抓取成果→运行状态）；e2e「269/270/271…」 |
| 271 | §2 L101 交付 | 已实现 | ✔ | `DashboardTabs.vue` `dashboard-tabs`（内容区顶部紧凑页签）；e2e「269/270/271…」 |
| 273 | §2 L102 交付 | 已实现 | ✔ | `store.js:29 portExpanded` 跨内页记忆唯一持有者；e2e「273…」＋unit store「273/231…」 |
| 274 | §2 L103 交付 | 已实现 | ✔ | `DashboardPage.vue:90/92 saveScroll/restoreScroll` ← `store.js:26/:126/:127 dashboardScroll/setDashboardScroll`；e2e「274…」 |
| 275 | §2 L104 交付 | 已实现 | ✔ | `shell/scroll-visibility.js` `scrollVisibility`＋`DashboardTabs.vue` `.sv-hidden`；e2e「275 页签滚动显隐…」 |
| 276 | §2 L105 交付 | 已实现 | ✔ | `DashboardPage.vue` `DEFAULT_TAB = 'ports'`；e2e「250/276 首次进入与每次重开默认…」 |
| 277 | §2 L106 半区交付；§5-3 筛选域 @M4 | 待依赖 `["@M4"]` | ✔ | 逐跳：`store.js:26/:29/:126/:134` ← `DashboardPage.vue:33/:90/:92`、`PortMonitorPage.vue:48/:102`；(a)(b)(c) 成立 |
| 434 | §2 L107 交付 | 已实现 | ✔ | `PortCard.vue` `.pc` 独立边框＋`var(--dash-gap)`；e2e「434 端口卡保留各自独立边框…」 |
| 1092 | §2 L108 入口链交付；§5-1/§5-2 内容本体 @M4/@M5 | 待依赖 `["@M4","@M5"]` | ✔ | 逐跳：`AppBar.vue:11/:24` → `routes.js:7/:13`（`web/main.js:4/:38/:42/:56` 驱动）→ `App.vue:11/:56`；(a)(b)(c) 成立（O8） |
| 1100 | §2 L109 负向＋启动触发；§5-4 引用 614 | 已实现 | ✔ | 甲：e2e 顶栏无「查新」枚举；乙：`src/server/crawl/rounds.js` `ensureStartupRound` ← `src/server/main.js:261`（614 同一链，O5） |
| 1102 | §2 L110 负向（无统计导航/展示） | 已实现 | ✔ | 甲：`AppBar.vue` 无统计控件＋e2e 顶栏枚举；int「§5.1 observer 缺席＝两 GET 不存在；§5.3 dashboard 面只读（无非 GET 路由）」 |
| 1108 | §2 L111 负向半区已证；§5-2 任务页本体 @M4 | 未实现 `["@M4"]` | ✔ | 甲：`AppBar.vue` 无队列导航、`routes.js` 仅 `'#/dashboard'`；正向本体无生产调用链 → L219(b) 不得写待依赖 |

复核结果：56/56 一致（✔）；已实现 52 / 未实现 241、1108 共 2 / 待依赖 277、1092 共 2。

## 复核过的锚点清单

- `artifacts/B04/m3-report.md`：§2 L50—L113（56 行落点表、L88 243 未交付、覆盖核对 56/56）、§3 L138—L146（gate 摘录）、§5 L165—L172（6 条缺口与去向：243→@M5、1108→@M4、277→@M4、1100 引用 614、真机出口、deriveLast429 L2）。
- `artifacts/B04/m3-fillback.md`：§1（分布 253/59/3）、§2 L19—L74（56 行逐行判据/甲支乙支/depends/依据）、§3 L76—L92（校验器末行＋回填专项机械扫描）、§4（五项自证）、§5（改动面自述）、§6（存疑行 235/218/1092 与 1108 区分、1100/1102、134/263）。
- `artifacts/B04/fill.json`：315 行、notes 19→23、`notes[22]` M3 出口（935 字）、56 行 `status`/`loc`/`plan`/`ev`/`depends` 全量 dump 与 HEAD 字段级 diff。
- `artifacts/B04/rule-table.md`：表头 10 列、56 行四列逐字比对（E2 0 mismatch）、表尾说明。
- `tools/export-batch-table.mjs:33—36`（`esc`）、`tools/verify-batch-table.mjs:29—41`（`unesc`/`pad`/`split`）、`:49—107`（T1—T7）、`git status --porcelain -uall -- tools/`（空）。
- `ledger/BATCH_PLAN.md`：§6.1 L206—L231（L210—215 待依赖定义/格式、L216—222 判定分支 D 甲乙、L219(b)、L223—226 跨批锚定、L227—229 不涉及、L231 证据只增不改）。
- `ledger/README.md:90—119`：L101 改动层（fill.json 判定字段＝内容层须回一审）、L105—114 同一任务一套审核会话。
- `artifacts/B04/construction-plan.md`：§7 落点行（243/277/625/1092/1100/1102/1108）、§9 M3 56 seq 清单、§10.4 L713—L723（回填三条件、(a)(b)(c)、预期待依赖 636—639/1067/635，622/1033 不得写待依赖）、§13 负向清单。
- `_intake/extracted/R275_D018/02_现行规则原件_已修正/S_CURRENT.json`：index=3 `S04`（seq 1092，逐字含「整体统计、当前抓取、等待/队列、失败、恢复、任务进展」）、`S09`（1100）、`S10-1`（1102）、`S14`（1108，逐字含「将逐任务运行、排队、失败、重试、恢复的真实状态和详情并入…独立抓取仪表盘」）。
- 生产链逐跳文件：`src/web/shell/store.js:26/29/126/127/134/141/147`、`src/web/dashboard/DashboardPage.vue:33/48/71/86/90/92`、`src/web/dashboard/PortMonitorPage.vue:48/64/70/102`、`src/web/shell/AppBar.vue:8(O1)/11/23/24`、`src/web/shell/routes.js:7/13/29/34`、`src/web/main.js:4/5/31/38/42/46/48/51/56`、`src/web/App.vue:11/56/68`、`src/server/main.js:39/261/292`、`src/web/dashboard/PortCard.vue:18/26/32/54`。
- 判例：`artifacts/B04/m1-fillback-first-review-r1.md`（625 四跳链满足 L219(b)、`depends:["@M4"]`、T5 弱校验 O1）、`artifacts/B04/m2-second-review-r4.md`（PASS/0、17 行、沙箱 EPERM 不宣称全绿）、`artifacts/B04/m3-first-review-r1.md`（PASS/0、统计 307/7/1、`src/tests` 面 56 行）。
- 六项 gate 命令末行：`PASS BATCH-TABLE B04`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS V1–V7`／`PASS ZERO-READER keys=765`／`>20000 B count=0`／`ℹ fail 0`（`node --test` 完整捕获 exit=0、770/769/0、`not ok 0`）。
- D 面：`git status --porcelain -uall -- src/ tests/`＝56 行、`MTIME_GT_1902_COUNT=0`、`GT20000_COUNT=0`、`tools/ ledger/ artifacts/acceptance/`＝0、`tools/`＝0。

---
本报告为一审 r2 只读审核结论；按 `AGENTS.md` §5，内容层改动需一审 PASS 且候选一致后进入二审（单一 `gpt-6.1-sol / ultra` 只读会话），本报告不构成 B04 收口、不构成功能已实现。
