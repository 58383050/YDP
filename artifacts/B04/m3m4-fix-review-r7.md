# B04 · M3+M4 整改 r8 —— 施工一审 r7（固定席位 `r275-b04-m3m4-review-l4`）

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮判法**：按件判——不因上一轮（r5）被判「过宽」而从宽，也不因 r6 判过阻断就从紧；**判据不是报告自洽**，按规则编号对原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-212（`:1319-1323`）、G-CAND-213（`:1325-1329`）、G-CAND-329（`:2396`）核。

---

## §0 边界、基线与候选一致性

### §0.1 只读边界（本席位本轮）
- 本轮**只写** `artifacts/B04/m3m4-fix-review-r7.md`。未改 `src/`、`tests/`、`tools/`、其它 `artifacts/`；未 `git add/commit/stash/checkout`；未派单；未改任何 `*-review-r*.md`。
- 上一轮：`artifacts/B04/m3m4-fix-review-r6.md:247 FINAL: FAIL/1`（`M3M4-FR6-E01`）。
- 被审对象：`artifacts/B04/m3m4-srfix-r8.md`（自称 `M3M4 SR-FIX R8 DONE closed=1/1`）。
- 前序报告 r1—r5 只读未触碰；本轮复核其 FINAL 分别为 `FAIL/3`、`FAIL/2`、`PASS/0`、`FAIL/3`、`PASS/0`（沿用 r7 §0.1 更正后的史实，不再复述「前四轮均 FAIL/3」的旧误）。

### §0.2 候选字节身份（前后各一次；派单基线 `575485 / 75 / 0`）
```
$ node D:/tmp/srfixhash2.cjs | tail -1          # 前（本轮开工，写报告前）
TOTAL_BYTES=575485 FILES=75 MISSING=0
$ node D:/tmp/srfixhash2.cjs | tail -1          # 后（写完本报告后复跑）
TOTAL_BYTES=575485 FILES=75 MISSING=0
```
`FILE_HASH_MISMATCH=0`：候选 75 文件字节身份前后未变。本报告落在 `artifacts/B04/`，不在该 75 文件集合内，故写入不改变候选字节。

**身份校验的覆盖边界（据实登记，见 §5 U-6）**：`D:/tmp/srfixhash2.cjs:4-80` 的固定 75 文件集合里**不含** `src/server/crawl/settlement.js`、`src/server/platform/works/versions.js`、`src/server/platform/works/admission.js`、`tests/integration/crawl/counters-settlement.test.js`、`tests/unit/crawl/counters.test.js`。即 r8 声明的 7 个改动产品文件中，有 3 个（含 E01 主落点 `settlement.js`）不在哈希集合内。因此 `FILE_HASH_MISMATCH=0` 只证明这 75 文件字节一致，**不等价于「全候选产品字节一致」**；本轮以逐文件读内容（§2 清单 1/2/7）补足该覆盖。此为派单指定工具的既有边界，非 r8 缺陷，登记为观察项。

### §0.3 `git status --short -- src tests` 前后一致
起始态（本轮开工实测，写报告后复跑逐行一致；本报告在 `artifacts/` 下，不在该 status 范围内）：
```
 M src/server/artist-panel/stream.js
 M src/server/crawl/repository.js
 M src/server/crawl/rounds.js
 M src/server/crawl/routes.js
 M src/server/crawl/scheduler.js
 M src/server/main.js
 M src/server/platform/cache-governor.js
 M src/server/platform/port-pool.js
 M src/server/platform/port-qualification.js
 M src/server/platform/refresh.js
 M src/server/platform/works/backfill.js
 M src/web/App.vue
 M src/web/main.js
 M src/web/shell/AppBar.vue
 M src/web/shell/routes.js
 M src/web/shell/store.js
 M tests/e2e/artist-panel/row-state.spec.js
 M tests/integration/crawl/rounds.test.js
 M tests/integration/identity/schema-negative.test.js
 M tests/integration/platform/port-qualification.test.js
 M tests/integration/server/db.test.js
 M tests/unit/crawl/_crawl-fixture.js
 M tests/unit/platform/cache-governor.test.js
 M tests/unit/platform/egress-whitelist.test.js
 M tests/unit/platform/m7-negatives.test.js
 M tests/unit/platform/port-pool-helpers.js
 M tests/unit/platform/port-qualification.test.js
 M tests/unit/web/routes.test.js
?? src/server/crawl/counters.js
?? src/server/crawl/port-observer-query.js
?? src/server/crawl/port-observer.js
?? src/server/crawl/settlement.js
?? src/server/crawl/task-routes.js
?? src/server/crawl/task-view.js
?? src/server/crawl/ui-prefs.js
?? src/server/db/migrations/011_logs.sql
?? src/server/db/migrations/012_crawl_settlement.sql
?? src/server/db/migrations/013_port_observation.sql
?? src/server/db/migrations/014_ui_pref.sql
?? src/server/logs/
?? src/web/dashboard/
?? src/web/shell/error-report.js
?? src/web/shell/scroll-visibility.js
?? tests/e2e/dashboard/
?? tests/integration/crawl/_task-fixture.js
?? tests/integration/crawl/counters-settlement.test.js
?? tests/integration/crawl/dashboard-routes.test.js
?? tests/integration/crawl/port-observer.test.js
?? tests/integration/crawl/sup-07-paging-no-side-effect.test.js
?? tests/integration/crawl/task-routes-round.test.js
?? tests/integration/crawl/task-routes.test.js
?? tests/integration/crawl/ui-prefs-restart.test.js
?? tests/integration/logs/
?? tests/unit/crawl/counters.test.js
?? tests/unit/crawl/port-observer-query.test.js
?? tests/unit/crawl/port-observer.test.js
?? tests/unit/logs/
?? tests/unit/web/routes-m4.test.js
?? tests/unit/web/scroll-visibility.test.js
?? tests/unit/web/store.test.js
?? tests/unit/web/task-state.test.js
```
该态是**整个未提交的 B04 工作树**（28 件 `M` + 33 个 `??`），与 §7.2「主干未建成、被 20 KB 钩子拦下待裁定」一致，不是 r8 单独 delta。

---

## §1 本轮自跑 gate 输出（实测，非引用证据文件）

```
$ node --test 2>&1 | tail -8
ℹ tests 822
ℹ suites 0
ℹ pass 821
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 11802.1102

$ node tools/verify-batch-plan.mjs   | tail -1      PASS V1–V7
$ node tools/verify-schedule.mjs     | tail -1      PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-readers.mjs      | tail -1      PASS ZERO-READER keys=798
$ node tools/verify-batch-table.mjs B04 | tail -1    PASS BATCH-TABLE B04

$ powershell: Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000 → count
SIZE_GT_20000_COUNT=0
```

**Playwright（本轮未跑，据实登记）**：r8 §3 自述 `153 passed`，本席位**本轮未自跑** Playwright，不写成已跑。理由：本轮派单已把任务收窄为「只把判定与报告写完」，并明确「不必再跑全量 Playwright，如需可只跑目标 spec」；本轮自跑已覆盖 `node --test`（含 E08/E09 集成与 counters 单测）、四条校验器、size、真库探针与独立反例；E01/E02 的 UI 规格 `task-last-round.spec.js` 在本席位 r5/r6 轮已逐行核过、本轮又逐行复核行号与断言内容（§2 清单 7），未见字节变化。UI 规格非本轮阻断所在（阻断在后端口径，见 §3），故不补跑。

**r8 真库探针复跑**（`node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs`，本轮实测）：
```
R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":2,"dupPages":2,"completeWorks":0,"partialWorks":1,"pendingPages":1}
Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":null,"dupPages":0,"completeWorks":0,"partialWorks":1,"pendingPages":1}
D_SOURCE={"key":"D",...,"newPages":null,...,"pendingPages":null}
G_CAND_212 new=2 dup=2 pending=1
THREE_SUM=5
MUTEX_OK=true
--- S2 仅 P 本轮登记（Y 为更早轮次收录） ---
REGISTER_Y=false
P_SOURCE={...,"newPages":2,"dupPages":2,...,"pendingPages":1}
Y_SOURCE={...,"newPages":null,...,"dupPages":null,...,"pendingPages":null}
G_CAND_212 new=2 dup=2 pending=1 / THREE_SUM=5 / MUTEX_OK=true
PROBE_EXIT=0
```

**独立反例复跑**（`node D:/tmp/r8-fr7-repro.mjs`，经真实 `admitSourceRecord` 链；全文见附录 A）：
```
[N 无历史行（259 基准）] pend.result=work_linked_page_pending versionRows=0 totalKnown=false states=[]
[N 无历史行（259 基准）] summary.kpis.newPages=null  (259 应为 null=未知)
[D 有历史 P 行（读面扩开副作用）] pend.result=work_linked_page_pending versionRows=3 totalKnown=true states=["previous","previous","previous"]
[D 有历史 P 行（读面扩开副作用）] summary.kpis.newPages=0  (259 应为 null=未知)
```

---

## §2 清单 1—8 逐项判定

### 清单 1 · E01 真实闭合（G-CAND-212 五页示例经真库 + 真实投影）
- 复跑探针产出 `新增2／已重复2／待确认1`、`THREE_SUM=5`、`MUTEX_OK=true`（§1），与 `G_CURRENT_EFFECTIVE_CLEAN.json:1322` 五页示例一致，且是 `createTaskFixture`（`tests/integration/crawl/_task-fixture.js`，真 `:memory:` 库 + 真实 `taskDetail` 投影）产出，非手写常量。
- 独立反例四要素逐项：
  - **(a) 同 `page_key` 跨源 `page_basis='md5_equal'`**：探针 `p0/p1` 的 P `pages_response` + Y `md5_equal` 行 → `P.dupPages=2`；判态 `src/server/crawl/settlement.js:60`。✓
  - **(b) `'pximg_p_url'`**：与 `md5_equal` **共用 `settlement.js:60` 同一个 `find` 判定**（`r.page_basis === 'md5_equal' || r.page_basis === 'pximg_p_url'`），**无独立分支**；`admission.js` 对 pximg originUrl 真实写入该值（`tests/unit/platform/works-admission.test.js:59` 断言 `yRow.page_basis === 'pximg_p_url'`），`tests/integration/platform/row13-cross-source.test.js:202` 有真实库行。按件判：该分支无独立实现，md5_equal 已实证同源路径，不构成单独缺口。未另造「纯 pximg 行经 workFacts」反例，登记 §5 U-2。
  - **(c) 页行在册但 `content_key`/`resolution` 皆缺 → `pending`**：探针 `p4`，`P.pendingPages=1`；`settlement.js:65-66`。✓
  - **(d) 同源旧页 `previous`**：附录 A 场景 D 产出 `states=["previous","previous","previous"]`；`tests/unit/crawl/counters.test.js:141-148` 纯旧 PID 用例钉死。✓
- **判定**：E01 的「展示口径换轴」**表面闭合成立**（真库实证，非装饰）；但**功能闭合被 §3 `M3M4-FR7-E01` 阻断**，故清单 1 不判「已闭合」。

### 清单 2 · 口径确为「跨来源去重证据轴」，非示例专用分支
- `src/server/crawl/settlement.js:52-71` `pageStatesFromRows` 三分支逐一对照 `admission.js` 既有事实：
  - ① `:60` `crossSource = group.find(page_basis∈{md5_equal,pximg_p_url})` = admission (2)b 的 `merged_page` 归同载体 → `duplicate`；页属主取本源 `pages_response` 行（`:62`），P 多页源定权威页号。
  - ② `:65-66` 组内皆 `content_key==null && resolution==null` → `pending`（页身份不可核实，259 不计新增）。
  - ③ `:68-69` 其余按最新行 `created_at` 与轮次窗口比分 → `new`／`previous`（G-CAND-213 旧页不冒充新增）。
- **无示例专用分支**：全部按 `page_key` 归组、对任意行集通用；`created_at` 只在 ③ 作 new/previous 之分，**不再充当「已重复」判据**（r7 的错轴已废）。
- 对照 `R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0`（探针输出）：r7 时间轴把五页全记为 new，r8 证据轴产出 2/2/1——换轴真实、方向相反、非装饰。
- `grep -n ownRows src/` **0 命中**：旧 `ownRows` 读路径已修净，无双实现/旁路（第 3 项）。
- **判定**：PASS（口径轴正确，E01 的表面缺陷已改正）。

### 清单 3 · §1.5 `[选择]` 正面判定（本轮最可能分歧点，不以「已登记选择」代替判定）
**判定：选择成立，`previous` 保留为第四态、不进三项展示，符合 G-CAND-212/213/329；不是口径缺陷。** 逐条正面回答：

1. **「三项须互斥」是否要求穷尽（exhaustive）？——不要求。** `G_CURRENT_EFFECTIVE_CLEAN.json:1322`「三项须互斥，以可信页身份及现有去重证据为准」约束的是**三个展示类别之间两两不交**（互斥性），并未要求三集合之并覆盖全部历史页状态。互斥 ≠ 穷尽：三个集合两两不交即可成立，原件没有「每项页必落三者之一」的义务段。
2. **原件自身保留了「三项之外」的页状态。** `G-CAND-213`（`:1328`）明写「p0/p1 **以前已收录**」为独立一类，并「旧有页绝不冒充本轮新增图片」；且「此项仅澄清完整/部分归类……**不改变筛选、下载、去重或页面状态**」。既然原件把「以前已收录」当作与新增/重复/待确认并列的独立事实，三项就不可能穷尽全部页状态。
3. **S04 三项合计 ≠ 总页数，是口径缺陷还是误导？——本身都不是。** 三字段标为「新收录图片页／已重复图片页／待确认图片页」（`src/web/dashboard/labels.js:302-307`），是 G-CAND-212 的**展示计数**，不是「总页数分解」；完整度另由「完整/部分收录作品」两字段承载（`classifyPidPages` 把 `previous` 计入 `completeness`，`settlement.js:37`）。只有当 UI 把三项宣称为「总页数、合计应等于总页数」时才转为误导——本实现未如此宣称（`TaskLastRound.vue` 按 `Object.keys(LAST_ROUND_DETAIL_FIELDS)` 逐字段渲染）。r8 §1.5 也明写 G-CAND-213 示例合计 `=3` 而 `completeness=complete`（`counters.test.js:131-139` 钉死），口径自洽。按件判：不是口径缺陷，是有原件依据的设计选择；登记观察项 O-1（三项非穷尽，UI 不得改称总页数分解）。
4. **替代方案为什么更差**：
   - **并入「已重复」**：把同源旧页塞进带跨来源限定的「已重复」（`:1322`「与 Y 来源收录图片重复」），同一页被两种互不相干的重复理由占用 → 破坏三项互斥、与示例冲突、违反 G-CAND-329 `:2396`「口径准确」；`m3m4-fix-review-r6.md:78-108` 真库反例已证两个方向都不等价。
   - **并入「待确认」或丢弃**：把已可靠收录的页标成未知/伪造未知态，违反 G-CAND-329「不得伪造为 0、成功或已完成」；并入「待确认」还会丢掉 G-CAND-213「旧页齐全也算完整」的判定能力（`settlement.js:37` 若不含 `PREVIOUS`，纯旧 PID 全页齐全会误判 `partial`，与 `counters.test.js:141-148` 冲突）。并入「新增」直接违反「旧有页绝不冒充本轮新增」。

**结论**：§1.5 `[选择]` 判 **PASS**，正面回答完毕，不以「已登记选择」代替判定。

### 清单 4 · `workFacts` 读面扩开的副作用（真库证据）
- 复现 `node D:/tmp/r8-fr7-repro.mjs`（附录 A，经真实 `admitSourceRecord` 链，**非裸 `insertVersion` 造不可达行形**——r6 轮曾用 `page_basis='pages_response'` 的 Y 行造过不可达反例，本轮已避免）：
  - **N（259 基准，无历史行）**：`pend.result=work_linked_page_pending` / `versionRows=0` / `totalKnown=false` / `summary.kpis.newPages=null` ✓
  - **D（本轮 P `pagesPending`，但更早轮已有 3 条 P `pages_response` 行在册）**：`pend.result=work_linked_page_pending` / `versionRows=3` / `totalKnown=true` / `states=["previous","previous","previous"]` / `summary.kpis.newPages=0` ✗
- **判据**：派单 §4 明定「本轮 P 取页失败但历史行在册，仍应按 259『无法核实齐全不得宣称完整』如实标未知，不得由历史行推出 `complete`/确定 0」。`src/server/crawl/settlement.js:91` 的守卫只在「P **无任何** P 版本行」时才 `totalKnown=false`；历史 P 行令 `versionRows.some(row.source === 'P')` 为真 → `:105` 返回 `totalKnown=true`，把更早轮页事实冒充本轮可核实页事实，并产出确定 KPI `newPages=0`。违反 G-CAND-329（`:2396`）「未知、不可确认的来源数据不得伪造为 0、成功或已完成；所有数字必须真实且口径准确」与 259/205「无法核实全部应收录页齐全时不得宣称完整」。
- **场景可达**：`admission.js` 的 `pagesPending` 分支对既有 `(source,sourcePid)` 返回 `work_linked_page_pending` 并复用 `workId`（复现脚本 `pend.result` 实测即此值），非臆造 DB 形。`tests/integration/crawl/counters-settlement.test.js:116-131` 的 259 用例**只覆盖「无历史行」一侧**，未覆盖本侧 → 无测试拦住该回归。
- **判定**：**FAIL → §3 `M3M4-FR7-E01`（阻断）**。
- **第二侧（本轮未登记来源的历史行）**：探针 S2（`REGISTER_Y=false`，Y 为更早轮）产出 `Y_SOURCE` 全 `null`、`P_SOURCE` 仍 2/2/1、`MUTEX_OK=true` → 未把旧页记为 `new`、未把待确认误归属未登记来源。PASS。但 S2 未覆盖「未登记来源的 `previous` 历史行被计入 `completeness`」，登记 §5 U-4。

### 清单 5 · G-CAND-213 不回归
- **已重复页参与完整/部分**：`classifyPidPages`（`settlement.js:37`）把 `DUPLICATE`/`PREVIOUS` 与 `NEW` 同视为已收录；`tests/unit/crawl/counters.test.js:131-139`（全页已收录含已重复 → `complete`）、`:141-148`（纯旧/纯已重复 PID 齐全 → `complete` 但 `isRoundNew=false`、`newPages=0`）；`tests/integration/crawl/task-routes-round.test.js:126-127` `completeWorks=0`／`partialWorks=1`（p4 未完成不得宣称完整）。✓
- **已重复页不冒充本轮新增**：`newPages` 只数 `state==='new'`（`settlement.js:33`、`counters.js:95-102`）；`task-routes-round.test.js:121-124`、`counters.test.js:125`。✓
- **判定**：PASS。

### 清单 6 · 两处被点名的「可能既存缺陷」按件判（不凑缺陷、不因既存放过）
判据：G-CAND-329（`:2396`，seq 315 的 `id` 即此规则）「所有数字必须真实且口径准确」。两处都是 **per-source 详情字段**、都在**非页属主来源 Y** 上显现，且都由 r8 的四态新状态**显现**（结构既存）。

**(1) `newPages` 已核实为 0 却显示 `null`**（r8 探针 S1 `Y.newPages=null`；`task-routes-round.test.js:129` 断言 `y.newPages === null`）
- **性质：真实存在的口径不一致，不是「无缺陷」**。`src/server/crawl/counters.js:43-53` 的 `sources` 初始化给了 `checked`/`retained`/`completeWorks`/`partialWorks`/`pendingPages`/`dupPages` 六个字段（4 个数值计数初值 0），**唯独 `newPages` 没有初值**；`:104` 只在「该来源至少一页 `new`」时赋值。于是「已测量、确证为 0」的来源显示为 `null（未知/不适用）`（`task-view.js` 的 `?? null`），而同一行的 `dupPages=0`、`pendingPages=1` 却是确定数——同一来源行里两种口径并存。r8 把 Y 的 p0/p1 由 `new` 重判为 `duplicate` 后，Y 无 `new` 页，这个「未初始化」的潜在模式被新状态暴露。
- **按件判不升为阻断**：① `null` 是保守「未给数」，**不是 G-CAND-329 禁止的「伪造为 0/成功/已完成」**（恰是其反面）；② 交付义务段 G-CAND-212 五页示例的三项计数在属主来源 P 上真实（2/2/1），整轮核心 KPI `newPages`（`pageKeys.size`）不受影响；③ 属 per-source 详情展示字段、落在非属主来源 Y，E08/E09 已把该行为显式钉为断言，是「已登记的实现选择」，不是本轮 E01/E02 关闭范围内新出现的**假数**。
- **归属 seq**：315（`fill.json:1078-1083` / `rule-table.md:142` 同文）。**挂账**：修法应落回既有职责——`counters.js` sources 初始化补 `newPages: 0`（与四个同级计数一致），并把 `task-routes-round.test.js:129` 由 `null` 改 `0`；属内容层，回一审。**不放过**（已登记真实缺陷 + 复现 + 落点），**不凑缺陷**（不升阻断）。见 §5 O-2、U-5。

**(2) `pendingPages` 按 `workSources` 全量累加**（S1 `Y.pendingPages=1` 而 p4 是 P 页）
- **性质：真实的归属失真（false number）**。`src/server/crawl/counters.js:80` `for (const src of workSources) sources[src].pendingPages += cls.pendingPages.length;` 把该 work 的待确认页数对**每个**登记来源各加一次；p4 事实属主是 P（页行 `source=P`），Y 被记 1 无事实依据。`cls.pendingPages.length`（=1，作品真实待确认页数）本身没错，错在归属基底（`workSources` 而非 `p.source`）。r8 新增 `PENDING` 态后 p4 才产生待确认页，故该失真由新状态显现（循环结构既存）。
- **按件判不升为阻断**：① 作品级待确认页总数正确，整轮 KPI 与 G-CAND-212 三项义务段（P 的 2/2/1）不受影响；② 失真同样只在非属主来源 Y 的 per-source 详情字段；③ 与 (1) 同源——同一「按 `workSources` 广播」模式（`:80`/`:84`/`:87` 对 `completeWorks`/`partialWorks`/`pendingPages` 皆然），属既存聚合口径的相邻显现，不是 r8 E01 换轴引入的新口径。
- **归属 seq**：315（同 G-CAND-329 统计口径落点）。**挂账**：修法应落回 `counters.js` 既有职责——按 `cls.pendingPages` 的页属主（`p.source`）归属，而非 `workSources` 广播；属内容层，回一审。**不放过、不凑缺陷**，理由同 (1)。

### 清单 7 · 候选一致性、账目指针逐行落断言
- **声明改动核对**：r8 §0.1 声明 7 个产品文件 + `fill.json` seq 315 + `rule-table.md` + evidence。逐件读内容核对：`settlement.js`（四态/读面）、`counters.js`（newPages/dupPages 计数）、`labels.js`（7 字段 + 跨源限定语）、`_task-payload.js`、`task-routes-round.test.js`（E08/E09）、`counters-settlement.test.js`、`counters.test.js` 均与声明一致，无半截改动；`ownRows` grep 0 命中（旧读面修净）；`artifacts/B04/evidence/m3m4-srfix-r8-*` 8 件齐；`fill.json:1082` ev 与 `rule-table.md:142` ev 同文。
- **无法仅由 git status 隔离 r8 delta**（§0.3 整树未提交）；本轮以逐文件读内容代替，未做 `git diff`（只读边界），登记 §5 U-3。
- **`fill.json` seq 315 ev 逐行落断言，不是只 `over_eof=0`**（本轮 `Read` 实证）：
  - `tests/e2e/dashboard/task-last-round.spec.js:17` 用例名 / `:27` `toHaveCount(7)` / `:28-30` 七标签 / `:32,:34` 两条 `not.toContainText`（r5/r6 轮已核、本轮复核行号）。
  - `tests/integration/crawl/task-routes-round.test.js:62` E08 用例名 / `:76-79` 8 键 `deepEqual`（含 `dupPages`）/ `:81-84` 四条 `null` 断言 / `:86` `'unknownWorks' in p === false`（本轮读 `:62-87` 实证）。
  - `task-routes-round.test.js:89` E09 用例名 / `:94-114` 五页真库夹具 / `:121-124` `newPages=2`／`dupPages=2`／`pendingPages=1`／合计 `5` / `:126-127` 213 不回归 / `:129-131` r7 反例不现（本轮读 `:89-132` 实证）。
  - `tests/unit/crawl/counters.test.js:120` / `:125` `newPages=2` / `:127` `partial` / `:131` / `:136` `complete` / `:141` / `:147` `isRoundNew=false`（本轮读 `:120-149` 实证）。
  - 探针 `-after.txt` 与 fill.json 所述 2/2/1、`THREE_SUM=5` 一致（本轮复跑实证 §1）。
- **判定**：PASS（账目指针逐行落断言；候选 75 文件字节身份前后一致；无未声明的产品代码改动可见）。

### 清单 8 · 五项最高要求逐条（任一失败即阻断）
1. **功能完整：不成立**。`M3M4-FR7-E01`（§3）在可达状态下把「本轮取页失败/页全集未知」伪造成确定数 `0` 与 `totalKnown=true`，259/205「无法核实齐全不得宣称完整」与 G-CAND-329「不得伪造为 0、数字口径准确」的交付义务段**缺正确的可运行证据** → 阻断。
2. **模块化：成立**。依赖单向（crawl 只注入 `repository`/`listVersions`，`settlement.js:13-14`）、领域可脱离 UI 测试（`node --test` 822 全绿）、单文件 ≤20 KB（`SIZE_GT_20000_COUNT=0`）。
3. **禁止补丁套补丁：成立**。页状态唯一权威 `settlement.pageStatesFromRows`；`ownRows` 旧读面已删净（grep 0）；四态在本文件族内收敛、非对外覆写；无兼容层/后置迁移。
4. **禁止给不存在的东西加判定：成立（就本轮 E01 换轴而言）**。判态只读 `versions.js:30-34` 既有三列，不新建匹配算法；`DUPLICATE` 不对外导出；`verify-readers` `PASS ZERO-READER keys=798`。读面扩到「本轮未登记来源的历史行」对本项的完整影响未逐场景穷举，登记 §5 U-4。
5. **必须留下良好修改空间：成立**。新增/已重复/待确认同取 `facts.pages` 一份事实、同一循环单一累加处（`counters.js:95-105`）；字段集由 `labels.js` 单一对象定义、Vue `Object.keys` 渲染无硬编码；换轴只动判态一处 + 计数一处 + 断言，未扩散到投影/UI 结构。

**第 1 项失败 → FINAL 非 PASS。**

---

## §3 新缺陷（编号 · 现象 · 复现 · 违反原则 · 为何阻断）

### `M3M4-FR7-E01`（阻断，1 条）
- **现象**：`workFacts` 读面由 `ownRows` 扩为 `listVersions(workId)` 全部行后，「本轮 P 来源 `pagesPending`（取页失败、页全集未知）但更早轮已有 P 版本行在册」被判为 `totalKnown=true`，把历史行状态（`previous`）当作本轮可核实页事实，产出确定 KPI `newPages=0` 与 `completeness=complete`，而非 259 要求的「未知如实标注」（`null`）。
- **文件:行**：`src/server/crawl/settlement.js:91`（守卫只挡「无任何 P 版本行」）、`:105`（否则一律 `totalKnown=true`）；`src/server/crawl/counters.js:74-78`（`totalKnown=false` 才进 `unknown`，否则 `:120` `newPageTotal=pageKeys.size=0`）；`src/server/crawl/task-view.js` `summary.kpis.newPages = snapshot?.newPages ?? null`（此处 0 被当确定数呈现）。
- **复现**（真实 admission 链，命令 + 实际输出，全文附录 A）：`node D:/tmp/r8-fr7-repro.mjs`
  - N：`pend.result=work_linked_page_pending` / `versionRows=0` / `totalKnown=false` / `summary.kpis.newPages=null` ✓
  - D：`pend.result=work_linked_page_pending` / `versionRows=3` / `totalKnown=true` / `states=["previous","previous","previous"]` / `summary.kpis.newPages=0` ✗
  - 两场景同 `(source,sourcePid)`、同 work，唯一差异＝是否有更早轮 P 行；D 的 `0` 与 `true` 由历史行推出。
- **违反**：最高要求 **1（功能完整）**——259/205 义务段在可达状态无正确可运行证据；`G-CAND-329`（`:2396`）「未知、不可确认的来源数据不得伪造为 0、成功或已完成；所有数字必须真实且口径准确」；`G-CAND-213`（`:1328`）「无法核实全部应收录页齐全时不得宣称完整」。
- **为何是阻断（不是观察项）**：① r8 自称 `closed=1/1`，判据要求「改后绿」，此处**改后仍红**；② 这是**由本轮读面扩开新引入的回归**——r7 的 `ownRows` 读面下该场景正确地 `totalKnown=false`（更早轮页行不进本轮读面），r8 为拿跨源证据把读面放宽却未对「本轮取页失败」重设守卫；③ 经真实 `admitSourceRecord` 链**可达**，非臆造状态；④ **无测试覆盖**（`counters-settlement.test.js:116-131` 只测无历史行一侧）；⑤ 直接落在 seq 315/259 交付义务上，且是「伪造确定数冒充未知」——正是 G-CAND-329 核心禁止项。按件判：与清单 6 两处「保守 null / per-source 归属」不同，此处是**整轮核心 KPI 的假数**，必须阻断。
- **触发线**：修法属**内容层**（`settlement.js` 判 `totalKnown` 的守卫 / `counters.js` 未知传播），按协作细则须回一审、一审 PASS 且候选一致后才可二审。

---

## §4 r8 报告诚实性
- §0.1 自述基线 `573298/75/0`、本轮末 `575485/75/0`：与 `m3m4-fix-review-r6.md:15` 及本轮前后实测一致（`FILE_HASH_MISMATCH=0` 指本轮前后；跨轮 `+2187 B` 属 r8 自身改动，账实相符）。
- §3 gate 数字（`822/821/0/1`、`153 passed`、size `0`、四校验器 PASS）与本轮自跑 `node --test`/校验器/size **一致**；`153 passed` 本轮未自跑，据实登记「未跑」，不冒充已跑（§1）。
- §1.4 探针 S1/S2 输出与本轮复跑**逐行一致**，含 `Y.newPages=null`、`Y.pendingPages=1`、D 全 `null` 这些「不好看」的数字——报告**未隐匿**这两处瑕疵（清单 6 据此判）。
- §1.5 对「三项非穷尽」的说明与原件 G-CAND-212/213 一致（清单 3 正面判定）。
- **交接诚实性**：本轮不涉及 `intl4 → cn2 HY4` 再交接；r6 报告对 r7 交接的核结论沿用，未发现 r8 谎报。
- **卫生**：`ownRows` grep 0、无 `--no-verify`/压缩/代码生成、无 `git add/commit/stash/checkout`、证据全落 `artifacts/B04/evidence/`、`D:/tmp/srfixhash2.cjs` 仅作候选字节身份工具。未发现残留。

---

## §5 未逐条核实 / 观察项（分列，不做判定）

### 未逐条核实（据实登记，不影响本轮判定）
- **U-1**：未自跑全量 Playwright；仅逐行读 `task-last-round.spec.js` 与 E08/E09 集成断言。理由见 §1。
- **U-2**：未另造「纯 `pximg_p_url` 行经 `workFacts`」的独立反例；依 `settlement.js:60` 同一 `find` 判定 + admission 真写入（`works-admission.test.js:59`）+ 真实库行（`row13-cross-source.test.js:202`）判该分支无独立实现（清单 1(b)）。
- **U-3**：未跑 `git diff` 隔离 r8 声明文件集（只读边界 + 工作树为整个未提交 B04）；以逐文件读内容代替（清单 7）。
- **U-4**：`workFacts` 读面扩到「本轮未登记来源的历史行」对最高要求 4 的完整影响未逐场景穷举；探针 S2 只覆盖「Y 为更早轮、本轮未登记」且产出正确（全 `null`），未覆盖「未登记来源有 `previous` 历史行被计入 `completeness`」。登记为未核实，**不判缺陷**。
- **U-5**：`task-routes-round.test.js:129` 把 `Y.newPages=null` 钉为断言；清单 6(1) 挂账修法会改该断言，属内容层，须回一审。本轮只读未动。
- **U-6**：候选哈希 75 文件集合不含 `settlement.js` 等 3 个 r8 改动文件（§0.2）；`FILE_HASH_MISMATCH=0` 是**部分**字节身份保证，本轮以逐文件读补足。登记为工具覆盖边界，非 r8 缺陷。

### 观察项（非缺陷）
- **O-1**：§1.5 `[选择]` 判 PASS；「三项非穷尽」是设计选择，UI 不得把三项改称「总页数分解/合计应等于总页数」，否则转为误导（当前 `TaskLastRound.vue` 未如此宣称）。
- **O-2**：清单 6 (1)(2) 两处口径瑕疵按件判为「**真实缺陷、挂账、非阻断**」，归属 seq 315，修法均落回 `counters.js` 既有职责，属内容层、回一审。**不放过**（登记真实缺陷 + 复现 + 落点）、**不凑缺陷**（不升阻断）。
- **O-3 环境噪声（非缺陷）**：历史只读沙箱 `EPERM` 本轮未复现；Playwright 默认 7 worker 曾触发 V8 OOM，r8 用 `--workers=1`；Git Bash PATH / PowerShell 5.1 编码；`test-results/.last-run.json` 由 Playwright 生成；`task-scroll.spec.js:132` 偶发 30s 超时抖动（r5 轮已单跑复绿）；Sass deprecation 警告。
- **O-4**：本轮 CLI 曾以 `0xC0000409` 崩溃于写报告前，派单据此收窄为「只写报告」；本报告内容以本轮自跑 gate + 逐文件读为准，未沿用崩溃前未落盘结论。
- **O-5**：r8 §0.1 称 28 `M`（`+703/−65`）为 B04 M3+M4 累积改动；与 §7.2「主干未建成」一致，非本轮新增异常。

---

## §6 最终
- **E01**（r6 阻断 `M3M4-FR6-E01` 的展示口径换轴）：**表面闭合成立**（真库实证 2/2/1、跨源证据轴、§1.5 `[选择]` PASS），但**功能闭合被本轮新回归 `M3M4-FR7-E01` 阻断**。
- **E02**（seq 313/325/432 指针闭合）：r7 已闭、r8 未触碰，沿用 r6 PASS 结论；本轮核对 `fill.json:1082` 与 `rule-table.md:142` ev 同文、逐行落断言。
- **按件判**：不因 r5「过宽」从宽、不因 r6「判过阻断」从紧；**1 条新回归阻断**、**2 处挂账观察**、若干未核实据实登记。gate 全绿不等于功能闭合（规则与哈希校验通过不等于功能通过）。
- 阻断修复属内容层，须回一审、一审 PASS 且候选一致后才可二审；本报告不构成 B04 收口、不构成功能已实现。

---

## 附录 A · `M3M4-FR7-E01` 自包含复现（二审可直接 `node` 跑，不依赖 `D:/tmp` 既有文件）

在仓库根执行：`node <本附录另存 .mjs>`。只依赖仓库内模块，经真实 `createAdmission.admitSourceRecord` 链构造，不裸写不可达行形。

```js
import { pathToFileURL } from 'node:url';
const base = pathToFileURL(process.cwd() + '/').href;
const { createTaskFixture, NOW } = await import(base + 'tests/integration/crawl/_task-fixture.js');
const { createAdmission } = await import(base + 'src/server/platform/works/admission.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');
const { createSettlement } = await import(base + 'src/server/crawl/settlement.js');

const noopT = { after() {} };
const WINDOW = NOW - 1000;
const OLD = NOW - 5000;

function run(label, { withHistory }) {
  const f = createTaskFixture(noopT, { now: NOW });
  f.addArtist(1, '甲');
  const admission = createAdmission(f.db);
  const originUrl = 'https://www.pixiv.net/artworks/777';
  if (withHistory) {
    // 更早轮：P 三页真实准入，写 3 条 pages_response 版本行（created_at=OLD < 本轮窗口）
    admission.admitSourceRecord({
      source: 'P', sourcePid: '777', originUrl,
      pages: [
        { contentKey: 'h0', resolution: '800x600' },
        { contentKey: 'h1', resolution: '800x600' },
        { contentKey: 'h2', resolution: '800x600' },
      ],
    }, { now: OLD });
  }
  // 本轮：同 (source,sourcePid) 以 pagesPending 重准入 → work_linked_page_pending，不插新版本行
  const pend = admission.admitSourceRecord({ source: 'P', sourcePid: '777', originUrl, pagesPending: true }, { now: NOW });
  const round = f.addRound({ batchId: 'b-' + label, startedAt: WINDOW });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'P', workId: pend.workId });
  f.repository.settleRoundWorks(round.id);
  const listVersions = createVersions(f.db).listByWork;
  const settlement = createSettlement({ repository: f.repository, listVersions });
  const wf = settlement.workFacts([{ work_id: pend.workId, source: 'P', round_id: round.id }], round);
  const kpis = f.view.taskDetail(task.id).lastRound.summary.kpis;
  const newPagesKpi = kpis.find((k) => k.key === 'newPages').value;
  console.log(`[${label}] pend.result=${pend.result} versionRows=${listVersions(pend.workId).length} totalKnown=${wf.totalKnown} states=${JSON.stringify(wf.pages.map((p) => p.state))}`);
  console.log(`[${label}] summary.kpis.newPages=${JSON.stringify(newPagesKpi)}  (259 应为 null=未知)`);
}
run('N 无历史行（259 基准）', { withHistory: false });
run('D 有历史 P 行（读面扩开副作用）', { withHistory: true });
```

本轮实测输出：
```
[N 无历史行（259 基准）] pend.result=work_linked_page_pending versionRows=0 totalKnown=false states=[]
[N 无历史行（259 基准）] summary.kpis.newPages=null  (259 应为 null=未知)
[D 有历史 P 行（读面扩开副作用）] pend.result=work_linked_page_pending versionRows=3 totalKnown=true states=["previous","previous","previous"]
[D 有历史 P 行（读面扩开副作用）] summary.kpis.newPages=0  (259 应为 null=未知)
```

FINAL: FAIL/1
