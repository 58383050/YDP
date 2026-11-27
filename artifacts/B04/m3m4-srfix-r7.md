# B04 · M3+M4 整改 r7 —— 关闭施工二审 r3 的 2 条阻断

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**，超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

每项改法在 §4 逐条自证不违反第 2—5 项，§5 末尾逐条表态。

---

## §0 记录层更正与开工基线（本轮实读，只增不改审核报告）

### §0.1 历史计数更正（前序报告「前四轮均 FAIL/3、这是第一次 PASS」与实档不符）

实读 `artifacts/B04/m3m4-fix-review-r{1..5}.md` 正文末行 `FINAL:`（只读取，未改一字）：

| 轮次 | 文件:行 | FINAL |
|---|---|---|
| r1 | `artifacts/B04/m3m4-fix-review-r1.md:160` | `FINAL: FAIL/3` |
| r2 | `artifacts/B04/m3m4-fix-review-r2.md:246` | `FINAL: FAIL/2` |
| r3 | `artifacts/B04/m3m4-fix-review-r3.md:280` | `FINAL: PASS/0` |
| r4 | `artifacts/B04/m3m4-fix-review-r4.md:348` | `FINAL: FAIL/3` |
| r5 | `artifacts/B04/m3m4-fix-review-r5.md:278` | `FINAL: PASS/0` |

- 「前四轮均 FAIL/3」不成立：r2 为 FAIL/2，且 **r3 曾 PASS/0**；「这是第一次 PASS」亦不成立。
- **如实差异**：本轮派单括号写「实为 r1 FAIL/3、r2 FAIL/3、r3 PASS/0、r4 FAIL/3」，其中 **r2 实为 FAIL/2**（与 `m3m4-fix-review-r2.md:246` 一致，亦与施工二审 r3 报告 `:172`「r1 FAIL/3、r2 FAIL/2、r3 PASS/0、r4 FAIL/3」一致）。本轮一律以审核报告原件为准；`*-review-r*.md` 只增不改，本更正仅落本报告。
- `HANDOFF.md:64/:68` 的同类表述本轮未动（派单禁止改 HANDOFF）。

### §0.2 「SR2-E01 方案 A」无出处（已改）

`artifacts/B04/m3m4-srfix-r5.md:122/:345` 及旧 `fill.json` seq 315 `plan` 曾写「审核给的两个方案中选 A / SR2-E01 方案 A」。实读 `artifacts/B04/m3m4-second-review-r3.md:204`：「**r2 原报告没有提供两个方案，也没有该方案 A 裁决**」。已在 `artifacts/B04/fill.json` seq 315 `plan` 改为派单给定表述（按 SR2-E01 结论删除无测量事实的「去重」行，另按 G-CAND-212/329 以页级 `previous` 事实补「已重复图片页」）；`fill.json` 全表「方案 A」命中数 = 0。r5 报告本身按「只增不改」未动。

### §0.3 开工基线

派单基线写 `TOTAL_BYTES=569244 FILES=75 MISSING=0`。**本轮开工实测 `TOTAL_BYTES=569398 FILES=75 MISSING=0`**，差 +154 B，来源清楚：会话被压缩前我已在 `src/server/crawl/counters.js` 落下两笔 r7 自身半成品（`dupPages: 0` 初始化及注释、`const dupPagesBySource = new Map();` 声明），属**续办同一在途工作树**，不是他人残留、不是回退点偏差。差异如实登记，不回退、不 `git stash`，继续从该处补齐实现。收尾哈希见 §6。

### §0.4 本轮约束遵守

未 `git add/commit`；未改任何 `*-review-r*.md`；未改 `HANDOFF.md`；`rule-table.md` 仅经 `node tools/export-batch-table.mjs B04` 重生成（未手改）；未用 `--no-verify`/压缩/代码生成/上调阈值。

---

## §1 M3M4-SR3-E01 —— 完整来源详情缺「已重复图片页」义务（功能，第 1 项）

### 1.1 阻断要点

`artifacts/B04/m3m4-second-review-r3.md:176—204`：删掉伪造的「去重」数字后，来源完整详情只剩 6 项（`labels.js`／`task-view.js`），已重复图片页「既无对应值，也无未知状态承载」。原件：

- `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:1319`（G-CAND-212，MP04=B）`:1322` 原文：「S04直接分项显示真实"新增图片张数""已重复图片张数""待确认/未知图片张数"，不只显示新增、不将其余分类藏在二次展开里。示例五页：p0/p1经原规则已确认与Y来源收录图片重复，p2/p3确实本轮新增，p4尚未可靠确认→显示新增2张、已重复2张、待确认1张。三项须互斥，以可信页身份及现有去重证据为…」。
- 同文件 `:2391`（G-CAND-329）原文第 2 段：「P来源原有真实新收录图片页数、完整/部分收录、去重及其他已Locked抓取/收录指标…均须在适当详情中保留、可读、可核对，不能为"紧凑"而丢弃或隐匿。不存在、未知、不可确认的来源数据不得伪造为0、成功或已完成」。

**二审用真内存库 + 真实投影 + 编译真实 `TaskLastRound.vue` 复现（`m3m4-second-review-r3.md:189—198`）**：`P_DETAIL_ROWS=6`，6 行文案无「已重复图片页」，且未知集合 `newPages`/完整/部分/待确认页全为 `null`。删除伪造数字不能关闭已 Locked 指标的展示义务。

### 1.2 改法（逐处，禁止第二套口径）

页状态事实**已存在**：`src/server/crawl/settlement.js:14—18` 定义 `new`／`previous`／`pending`，`pageStatesFromRows`（`:39—47`）以 `row.created_at >= windowStartedAt ? NEW : PREVIOUS` 按轮次窗口切分，`workFacts`（`:62—82`）产出 `{ pages:[{page,source,state}], totalKnown }`。「已重复图片页」＝该来源在 `facts.pages` 里 `state==='previous'` 的页数（此前已收录、本轮重复命中），与 `newPages` 同一页级事实、同一 `p.source` 归属、同一 `byWork` 去重基底，不需新抓取、不建第二套判定。

| # | 文件:行 | 改法 |
|---|---|---|
| 1 | `src/server/crawl/counters.js:52`／`:65`／`:93—103`／`:104—109` | `metricsFor` per-source 增 `dupPages`：初始化 `0`（累加种子），`for (const p of facts.pages)` 中 `p.state==='previous'` 时按 `p.source` 计入 `dupPagesBySource`（`:97—99`），`:103` 回写 `sources[source].dupPages = n`；`unverifiableSources` 与 `completeWorks/partialWorks/pendingPages` 同口径置 `null`（`:108`）。计数只来自 `facts.pages`，**无** `checked - newPages`（`:92` 注释明确禁止该推算），**无**恒定 0/null 占位。 |
| 2 | `src/server/crawl/task-view.js:131` | `lastRoundSources` 投影 `dupPages: metSource(key)?.dupPages ?? null`（与其余指标同一投影面）。 |
| 3 | `src/web/dashboard/labels.js:302—311` | `LAST_ROUND_DETAIL_FIELDS` 在「新收录图片页」之后加 `dupPages: '已重复图片页'`（`:311`），顺序＝新增／已重复／待确认；`:302—308` 注释写明口径、与 G-CAND-212 示例对应关系及局限（见 §1.4）。 |
| 4 | `src/web/dashboard/TaskLastRound.vue:36`／`:81—82` | 详情行 `v-for="k in detailKeys"`，`detailKeys = Object.keys(LAST_ROUND_DETAIL_FIELDS)`——**无硬编码 6**，字段加一项即自动 7 行；`:31—33` 注释改为「字段以该对象为唯一出处，行数随之自动变化」。 |
| 5 | `tests/e2e/dashboard/task-last-round.spec.js:27—30` | 详情行 `toHaveCount(7)`；7 个标签（6 旧＋「已重复图片页」）逐个 `toContainText`；保留 `:32` `not.toContainText('去重')`、`:34` `not.toContainText('待核实作品')` 两条反例。 |
| 5 | `tests/e2e/dashboard/_task-payload.js:67—69` | 确定性载荷按新投影同形补 `dupPages`（Y=2／P=1／D=null），不改夹具形状。 |
| 5 | `tests/integration/crawl/task-routes-round.test.js:62—87`（E08）／`:89—115`（E09） | E08 键集 7→8 键 `deepEqual` 含 `dupPages`（`:78`）、未知集合 `p.dupPages===null`（`:84`）；新增 E09 真库夹具：`:94—104` 插入真实 `work` 行 + 两条 `work_version`（`p0.created_at=NOW-5000 < round.started_at` → `previous`；`p1=NOW` → `new`），`:110—111` 断言 `newPages=1` 且 `dupPages=1`（真实非 0），`:114` 无登记行来源 `dupPages===null`。 |
| 6 | `artifacts/B04/fill.json` seq 315 `plan`/`ev`；`artifacts/B04/rule-table.md` | `plan`/`ev` 按新断言逐字回填（8 键、7 行、E08/E09 真实行号 `:62/:76—79/:81—84/:86/:89/:94—104/:110—111/:114`）；`node tools/export-batch-table.mjs B04` 重生成 `rule-table.md`。 |

### 1.3 反例实跑（改前／改后，真库真实投影，非 mock）

同一脚本 `artifacts/B04/evidence/m3m4-srfix-r7-probe.mjs`（真 `:memory:` 库 + `createTaskFixture` + `createVersions` 真实插入 + `f.view.taskDetail()` 真实投影），整改前/后各跑一次。

**改前**（`artifacts/B04/evidence/m3m4-srfix-r7-probe-before.txt`，未动任何源码时运行）：

```
WINDOW_STARTED_AT=1699999999000
PREVIOUS_VERSION_ROWS=[{"page_key":"p0","source":"P","created_at":1699999995000}]
P_SOURCE_KEYS=["checked","completeWorks","key","newCount","newPages","partialWorks","pendingPages"]   ← 7 键
P_DETAIL_FIELD_COUNT=6
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":1,"completeWorks":1,"partialWorks":0,"pendingPages":0}
HAS_DUP_PAGES=false
P_DUP_PAGES=ABSENT
```

即：库里已有真实 `previous` 页 `p0`（`created_at` 早于窗口），但详情**无** `dupPages`、6 字段——与二审 `:189—198` 一致，证实删除伪造数字后义务未落地。

**改后**（`artifacts/B04/evidence/m3m4-srfix-r7-probe-after.txt`）：

```
WINDOW_STARTED_AT=1699999999000
PREVIOUS_VERSION_ROWS=[{"page_key":"p0","source":"P","created_at":1699999995000}]
P_SOURCE_KEYS=["checked","completeWorks","dupPages","key","newCount","newPages","partialWorks","pendingPages"]   ← 8 键
P_DETAIL_FIELD_COUNT=7
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":1,"dupPages":1,"completeWorks":1,"partialWorks":0,"pendingPages":0}
HAS_DUP_PAGES=true
P_DUP_PAGES=1
EXIT=0
```

`dupPages=1` 是 `previous` 页 `p0` 的真实计数（`newPages=1` 是 `new` 页 `p1`），非 `checked - newPages` 推算（此处 `checked=1`、`newPages=1`，相减恒 0，若用推算则拿不到 1）、非恒定 0/null、非注释声明。

**断言实跑**：目标集成 `m3m4-srfix-r7-integration.txt` = `5 pass / 0 fail`（含 E09 `previous` 夹具）；目标浏览器 `m3m4-srfix-r7-e2e-target.txt` = `1 passed (3.1s)`（`task-last-round.spec.js:17` 7 行 + 7 标签 + 两条反例）；全量 `node --test` = `818 pass / 0 fail / 1 skip`；全量 Playwright 复跑 = `153 passed`。

### 1.4 口径差异（按派单要求如实说明，不退占位）

实测 `previous` **无法区分**「本来源此前收录」与「他来源先收录／跨来源重复」：`pageStatesFromRows`（`settlement.js:39—47`）只按 `created_at` 对轮次窗口取态，`p.source` 是该页**版本行**的来源，窗口之前收录即 `previous`，并不编码「与谁重复」。而 G-CAND-212 示例 `:1322` 的「已重复 2 张」描述的是「p0/p1 经原规则已确认与 Y 来源收录图片重复」这种跨来源匹配结果。

按派单裁定取 **「此前已收录页＝重复收录页」**：本工程唯一可测的页身份事实就是 `work_version.created_at` 与轮次窗口的关系，取该事实的 `previous` 态作为已重复图片页的真实计数，不因口径不完美退回 0/null 占位，也不虚构一个当前事实模型不存在的「跨来源重复判定器」。该口径及其与 G-CAND-212 示例的对应关系已写入 `src/web/dashboard/labels.js:302—308` 注释。凡页全集不可核实（`totalKnown=false`）时 `dupPages=null` 承载未知态，不以 0 冒充确证零。

### 1.5 状态：**关闭**

E01 的两类证据（有测量事实时的真实非 0 值、不可核实/无登记行时的 `null`）均有真库夹具与断言，完整来源详情 7 行含「已重复图片页」，二审 `:189—198` 的 `P_DETAIL_ROWS=6` 已被改后 8 键/7 字段取代。

---

## §2 M3M4-SR3-E02 —— 三行已交付证据指向不存在的行（第 1 项）

### 2.1 阻断要点

`artifacts/B04/m3m4-second-review-r3.md:206—220`：`tests/e2e/dashboard/task-last-round.spec.js` 只有 **47 行**，下列 `fill.json` 已交付（status=已实现）`ev` 指向 EOF 之后：

| 位置 | 现写 | 实测 |
|---|---|---|
| `fill.json:1065` seq 313 | `:180` 三来源卡 | `RESOLVES=EOF` |
| `fill.json:1168` seq 325 | `:195` 5 行统一纵向列表 | `RESOLVES=EOF` |
| `fill.json:1917` seq 432 | `:191` 三 KPI 连续布局 | `RESOLVES=EOF` |

另有派单要求「顺带全表扫一遍同一文件的其它引用，凡指向 `>47` 的行一律改真」：全表扫描另发现 **seq 321**（`fill.json` seq321 `ev`）也有 `:191`/`:195` 两处 EOF 指针（二审未列，属同一缺陷面），一并纳入整改。

### 2.2 改法（逐行真实行号 + 真实断言描述）

| seq | 改前 | 改后（`fill.json` 对应 `ev`） |
|---|---|---|
| 313 | `:180` 三来源卡 | `:21` `task-last-round-source` `toHaveCount(3)` 三来源卡 |
| 325 | `:195` 5 行统一纵向列表 | `:46` `task-summary-row` `toHaveCount(5)` 五行统一纵向列表 |
| 432 | `:191` 三 KPI 卡连续布局 | `:41—44` 三 KPI 卡连续布局：`task-round-summary` 可见、`task-kpi` 3 个、completeWorks 显示「未知」且不含 0 |
| 321（扫描新发现） | `:191` 三 KPI 卡、`:195` 5 行纵向列表 | `:41—44` 三 KPI 卡（task-round-summary 可见、task-kpi 3 个、completeWorks 显示未知不含 0）、`:46` `task-summary-row` `toHaveCount(5)` 五行纵向列表 |

seq 315 的 `ev` 同步按 E01 新断言全量重写（真实行号见 §1.2 第 6 行）。改后 `node tools/export-batch-table.mjs B04` 重生成 `rule-table.md`，`node tools/verify-batch-table.mjs B04` 校验 PASS。

### 2.3 反例实跑（改前／改后）

`artifacts/B04/evidence/m3m4-srfix-r7-e02-pointers.txt`（node 逐段解析 `ev`，把每个 `:N` 对到 47 行文件的实际行）：

```
--- 改前（施工二审 r3 判定 RESOLVES=EOF）---
seq 313 ev :180 「三来源卡」 → :180=EOF(>47)
seq 325 ev :195 「5 行统一纵向列表」 → :195=EOF(>47)
seq 432 ev :191 「三 KPI 卡连续布局」 → :191=EOF(>47)
seq 321 ev :191/:195 「三 KPI 卡 + 5 行纵向列表（二审未列、全表扫描另发现）」 → :191=EOF(>47) , :195=EOF(>47)

--- 改后（真实行号 + 该行实际内容）---
seq 313 :21 → :21 = await expect(page.getByTestId('task-last-round-source')).toHaveCount(3);
seq 315 :27/:28—30/:32/:34 → :27 = await expect(page.getByTestId('task-last-round-detail-row')).toHaveCount(7);
seq 321 :41—44/:46 → :41 = await expect(page.getByTestId('task-round-summary')).toBeVisible();
seq 325 :46 → :46 = await expect(page.getByTestId('task-summary-row')).toHaveCount(5);
seq 432 :41—44 → :41 = await expect(page.getByTestId('task-round-summary')).toBeVisible();

--- 全表复扫：fill.json 与 rule-table.md 中 task-last-round.spec.js 分段指针 >47 = ? ---
artifacts/B04/fill.json: 分段=8  >47 指针=0  PASS
artifacts/B04/rule-table.md: 分段=8  >47 指针=0  PASS
```

另用逐字扫描器核对 5 行所有 `:N`/`:N—M` 指针均落到真实文件真实行（含 integration 115 行文件的 `:76—79/:81—84/:86/:94—104/:110—111/:114`）：`TOTAL_BAD=0`。`rule-table.md` 中残留的 `:1801/:1911/:1951`（`G_CURRENT_EFFECTIVE_CLEAN.json` 行号）与 `task-page.spec.js:180`（另一较长文件）经 `:28329` 上下文核对为**不同文件**的合法行号，非本缺陷。

### 2.4 状态：**关闭**

`closed` 计 1 条阻断（E02），其 3 行 + 全表扫描发现的 seq 321 全部改成真实行号与真实断言描述；`fill.json`／`rule-table.md` 中该 spec 的分段 `>47` 指针 = 0。

---

## §3 全量复跑（贴实际输出，均为本轮实跑，不引用旧文件）

采集器 `D:/tmp/r7-evidence.cjs`（spawnSync 捕获 stdout/stderr 为 UTF-8 落盘，避免 PS 5.1 重定向 UTF-16/OEM 乱码），由 **PowerShell 工具**启动（Playwright webServer `node src/server/main.js` 需 Windows PATH）。

| gate | 命令 | 实际输出 | 证据文件 |
|---|---|---|---|
| 全量单测/集成 | `node --test` | `ℹ tests 819` / `ℹ pass 818` / `ℹ fail 0` / `ℹ skipped 1` | `m3m4-srfix-r7-node.txt` |
| 目标集成 | `node --test tests/integration/crawl/task-routes-round.test.js` | `ℹ pass 5` / `ℹ fail 0`（含新增 E09） | `m3m4-srfix-r7-integration.txt` |
| 构建 | `npm.cmd run build`（PowerShell） | `✓ 559 modules transformed.` / `✓ built in 14.34s` / `EXIT=0` | `m3m4-srfix-r7-e2e-target.txt`／`m3m4-srfix-r7-e2e-full-rerun.txt` |
| 目标 spec | `node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/task-last-round.spec.js --workers=1` | `1 passed (3.1s)` / `EXIT=0` | `m3m4-srfix-r7-e2e-target.txt` |
| 全量 Playwright（首跑） | `node .../@playwright/test/cli.js test --workers=1` | `152 passed` / `1 failed`（`task-scroll.spec.js:132` 30s 超时，见 §3.1） | `m3m4-srfix-r7-e2e-full.txt` |
| 全量 Playwright（复跑） | 同上 | `153 passed (2.0m)` / `EXIT=0` | `m3m4-srfix-r7-e2e-full-rerun.txt` |
| 体积机检 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_OVER_20000=0` | `m3m4-srfix-r7-size.txt` |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | `m3m4-srfix-r7-verifiers.txt` |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 同上 |
| 校验器 3 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798`（`dupPages` 无 ZERO-READER/TEST_ONLY 行，有真实 src 读者） | 同上 |
| 校验器 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`；统计 `已实现 98 / 未实现 214 / 待依赖 3` | 同上 |
| 批次表导出 | `node tools/export-batch-table.mjs B04` | `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md` | `m3m4-srfix-r7-batch-table.txt` |
| 批次表校验 | `node tools/verify-batch-table.mjs B04` | `PASS T4 原文逐字`／`PASS T5 状态与证据`／`PASS T6 fill 键集合 — 315 键全部命中`／`PASS T7 fill 行对齐`／`PASS BATCH-TABLE B04` | 同上 |
| 收尾候选哈希 | `node D:/tmp/srfixhash2.cjs \| tail -1` | `TOTAL_BYTES=573298 FILES=75 MISSING=0` | `m3m4-srfix-r7-candidate.txt` |

证据文件全部落 `artifacts/B04/evidence/m3m4-srfix-r7-*.txt`：
`probe-before.txt`、`probe-after.txt`、`e02-pointers.txt`、`integration.txt`、`e2e-target.txt`、`node.txt`、`e2e-full.txt`、`e2e-full-rerun.txt`、`size.txt`、`verifiers.txt`、`batch-table.txt`、`candidate.txt`。
`m3m4-srfix-r7-probe.mjs` 按 r3/r5 探针 `.mjs` 先例保留为可复现证据（改前/改后两份 `.txt` 均引用同一脚本）；两个采集器脚本在 `D:/tmp`（仓库外，非候选、非残留）。`tests/e2e/dashboard/` 内 `PROBE|zz-r7|_tmp|tmp-fixptr` 残留扫描 `RESIDUE_HITS=0`。

### §3.1 环境噪音如实登记（不作产品缺陷）

- **Sass deprecation**：`npm.cmd run build` 输出 `WARNING: 194/197/256 repetitive deprecation warnings omitted`（Vuetify `@import`/legacy JS API），`EXIT=0`、`✓ built in`；属构建期第三方提示，非产品缺陷。
- **Playwright 全量首跑 1 条偶发超时**：`task-scroll.spec.js:132` `274/E09 仅浏览左栏、未选任务` 报 `Test timeout of 30000ms exceeded`（`m3m4-srfix-r7-e2e-full.txt:28365—28374`）。该用例**不选任务**（`:138` `toHaveCount(0)`），根本到不了我改的 `lastRound.sources`；`_task-payload.js` 本轮只在详情 `sources` 增字段。隔离重跑 `-g "274/E09 仅浏览左栏" --workers=1` = `1 passed (1.2s)`；全量复跑 = `153 passed / EXIT=0`。判定为串行 152→153 用例的资源抖动，非回归、非产品缺陷，保留首跑证据 + 隔离重跑 + 全量复跑三重记录。
- **`node` DEP0190**：采集器 `spawnSync(..., {shell:true})` 触发 `DeprecationWarning: Passing args to a child process with shell option true`（npm.cmd 构建所需），属采集器告警，非产品代码。
- **运行形态**：构建/Playwright 走 PowerShell（规避 Git Bash 下 webServer PATH 问题）；Playwright `--workers=1`（规避默认 7 worker 的 V8 OOM）；本轮 Bash 工具对带空格路径/heredoc/`git show` 均正常（会话级差异，与旧记忆条目不同）。
- **`EPERM` 只读沙箱**：本轮未复现（写入 `artifacts/B04/evidence/` 正常）。

---

## §4 每项改法对第 2—5 项的自证

| 改法 | 第 2 项 模块化 | 第 3 项 禁补丁套补丁 | 第 4 项 禁给不存在的东西加判定 | 第 5 项 良好修改空间 / 单一事实 |
|---|---|---|---|---|
| `counters.js` `dupPages` 计数 | 领域逻辑仍在 `metricsFor`，真库集成 `E08/E09` 可脱离 UI 测；改动后 `counters.js` 11980 B，全仓 `>20000` = 0 | 落在既有统计口径唯一权威实现 `metricsFor`，未覆写/旁路/兼容层/后置迁移 | 读既有 `facts.pages` 的 `previous` 态（`settlement.js` 已产），不新增判定器、不新增抓取；`checked - newPages` 仅在 `:92` 禁止性注释中出现，非代码 | 「此前已收录页数」只在 `metricsFor` 一处累加，与 `newPages` 同循环同基底，无第二处表示 |
| `task-view.js` 投影 | 只读投影面，依赖单向（counters→view） | 在既有 `lastRoundSources` map 加一项，无新层 | 投影既有 `metSource(key)?.dupPages`，`?? null` 与相邻 6 项同形，非新分支 | 「来源详情字段集」由 `labels.js` 单一对象定义，view 只搬运数值 |
| `labels.js` 标签 + 口径注释 | UI 用词唯一出处（既有职责） | 在 `LAST_ROUND_DETAIL_FIELDS` 追加一项，非重建 | 标签有真实消费者（Vue `Object.keys`/`toContainText`），`verify-readers` 无该键的 ZERO-READER 行 | 字段名/用词/顺序单点定义；Vue 由对象键渲染，无硬编码行数 |
| `TaskLastRound.vue` 注释 | 未改结构，仅注释 | 无覆写 | 无新判定 | 注释改为「以对象为唯一出处」，消除「枚举字段」这种重复表示 |
| `task-last-round.spec.js` / `_task-payload.js` 断言与载荷 | e2e 只验结构/终态，载荷仍单一来源 `_task-payload.js`，未建第二套夹具 | 改既有断言（6→7 行、7 标签），载荷按新投影同形补字段 | 两条 `not.toContainText` 反例保留且真实可达；无不可达分支 | 载荷形状对齐 `task-view.js` 投影，无第二处数值定义 |
| `task-routes-round.test.js` E08/E09 | 真库集成，领域可脱离 UI 测 | 扩既有 E08 键集 + 新增 E09（同文件同夹具族），非新测试框架 | E09 插真实 `work`/`work_version` 行使 `previous` 分支真实可达；`null` 断言对应不可核实真实场景 | 夹具仍 `_task-fixture.js` 唯一来源，`createVersions` 走真实写入器 |
| `fill.json` seq 313/315/321/325/432 `plan`/`ev` | 记录层，与产品逻辑分离 | 改既有行，不新增记账面 | 行号逐段对到真实文件真实行（`TOTAL_BAD=0`），不写没做的断言 | 「方案 A」无出处措辞删除；同一事实（断言位置）单处表示 |
| `rule-table.md` | — | 仅 `export-batch-table.mjs` 重生成 | — | 机械导出，与 `fill.json` 同源 |

---

## §5 五项逐条表态（特别说明三条）

| 最高要求 | 结论 |
|---|---|
| **1 功能完整** | **满足**。E01 以真库 `previous` 页事实补「已重复图片页」（改前 6 字段→改后 8 键/7 字段、`dupPages=1` 真实非 0、不可核实/无登记行 `null`），E02 4 行（含全表扫描发现的 seq 321）死指针全部改真；每条落地有可运行证据（探针改前/改后、E08/E09、目标 spec、`node --test`、全量 Playwright），不丢 seq 覆盖。 |
| **2 模块化** | **满足**。依赖单向（settlement→counters→task-view→labels→Vue）；统计口径可脱离 UI 由真库集成测试；全仓单文件 `>20000 B` = 0；未压缩/未代码生成/未 `--no-verify`/未上调阈值。 |
| **3 禁止补丁套补丁** | **满足**。`dupPages` 落在既有唯一权威 `metricsFor`，无覆写/旁路/兼容层/后置迁移；投影、标签、断言均改既有面。 |
| **4 禁止给不存在的东西加判定、校验** | **满足**，详见下方三条特别说明。 |
| **5 必须留下良好的修改空间** | **满足**。「此前已收录页数」单一累加处、字段集单一对象、载荷单一夹具、Vue 对象键渲染无硬编码 6；一个小改动（加一项指标）只牵动统计→投影→标签→断言一条竖切，未横扫无关模块。 |

**特别说明一：`dupPages` 为何不是「给不存在的东西加判定」。**
页状态事实在整改前**已存在**：`settlement.js:14—18` 定义 `new/previous/pending`，`:39—47` `pageStatesFromRows` 按轮次窗口产出，`classifyPidPages`（`:24—34`）已消费 `previous` 判完整度，`workFacts`（`:62—82`）已产出 `facts.pages`。`dupPages` 只是**读取**这份既有事实中 `state==='previous'` 的页并按 `p.source` 计数，没有新增判定器、没有新增公开面（唯一读者是 `task-view.js:131` + 组件 + 测试，`verify-readers` PASS 无该键的 ZERO-READER/TEST_ONLY 行）、没有不可达分支（E09 真库夹具令分支真实可达并断言 `1`）、没有为「以后可能」写回退。它表达的是原件 G-CAND-212/329 已 Locked 的「已重复图片张数」义务，不是凭空造的指标。

**特别说明二：`dupPages` 为何不是第二套口径。**
它与 `newPages` **同源**：同一个 `for (const p of facts.pages)` 循环（`counters.js:93—100`）、同一份 `facts.pages`、同一 `p.source` 归属、同一 `byWork`/`byPage` 去重基底、同一个 `metricsFor` 权威实现。`newPages` 数 `state==='new'`，`dupPages` 数 `state==='previous'`，两者互斥且合起来就是该来源可核实的页事实，与 G-CAND-212「三项须互斥」一致。没有另起一次抓取、没有第二套完整度/页计数判定、没有用 `checked`（作品级）与 `newPages`（页级）相减这种错口径推算（`:92` 注释明确禁止，代码无该表达式）。口径不完美之处（无法区分跨来源重复，§1.4）如实登记并取既有事实，不因此另造判定器。

**特别说明三：未知时置 `null` 而非 `0`。**
`0` 是「确证零」——一个需要有完整页事实才能下的肯定结论。当 `totalKnown=false`（页全集不可核实，如 P 来源无 `work_version` 行）或来源无登记行时，工程**没有测量依据**声称「已重复 0 页」，写 0 就是把未知伪造为已确认数据，直接违反 G-CAND-329「不存在、未知、不可确认的来源数据不得伪造为 0、成功或已完成」及 seq 320/435「未知不以 0 代」。因此 `unverifiableSources` 与 `completeWorks/partialWorks/pendingPages` 同口径置 `null`（`counters.js:104—109`），`task-view.js:131` 对缺来源亦 `?? null`，前端 `metricText` 渲染「未知」——**行仍存在（承载未知态），值如实为 null**。E08（`:84`）、E09（`:114`）、payload D（`:69`）三处断言钉死该行为。反之，凡页全集可核实且确实无 `previous` 页，`dupPages` 才给确定数（含真实 0），与「不以已核实子集整数冒充」不冲突。

---

## §6 收尾

- 收尾候选哈希（`node D:/tmp/srfixhash2.cjs | tail -1`，75 文件清单含 `task-last-round.spec.js`）：
  ```
  TOTAL_BYTES=573298 FILES=75 MISSING=0
  ```
  （开工 `569398` → 收尾 `573298`，差 +3900 B = 本轮 7 个文件的功能性改动，无缺失文件；证据 `m3m4-srfix-r7-candidate.txt`。开工与派单基线 569244 的 +154 B 差异已在 §0.3 说明为续办半成品。）
- 两条阻断均关闭：E01（功能，真数据补指标）／E02（证据，死指针改真 + 全表扫描 seq 321）。
- 记录层：历史计数更正（§0.1）、「方案 A」无出处措辞删除（§0.2）齐备；审核报告、HANDOFF 未改；`rule-table.md` 仅经导出工具重生成。
- 本轮为整改执行报告，**不构成 B04 收口、不构成功能已实现终局判定**；G 行终态随最高要求 1 第二段（B00—B12 全部施工完成后一次性执行）统一处理。

M3M4 SR-FIX R7 DONE closed=2/2
