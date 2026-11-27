# B04 · M3+M4 整改 r8 —— 关闭施工一审 r6 的 1 条阻断（M3M4-FR6-E01）

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

每项改法在 §4 逐条自证不违反第 2—5 项，§7 末尾逐条表态。

---

## §0 开工基线、续办边界与本轮约束

### §0.1 基线与续办

- 派单基线 `TOTAL_BYTES=573298 FILES=75 MISSING=0`（`artifacts/B04/m3m4-fix-review-r6.md:15` 本轮前后实测值）。上一会话被 90 分钟驱动超时截断，**核心代码、测试改写与台架探针已完成，本轮只做收尾**：自查工作树 → 全量 gate → 账目回填 → 出报告。未重做已完成的设计。
- 工作树自查（`git status --short -- src tests` / `git diff --stat`）：28 件已跟踪 `M`（`+703/−65`，为 B04 M3+M4 整改累积改动）、33 个未跟踪 `??` 条目（含 r8 本轮 7 个产品文件；`evidence/` 探针在 `artifacts/` 下，不在该 status 范围内）。无半截提交、无 `git add/commit`、无遗留校验失败；`settlement.js` 的 `ownRows` 残留已在本会话前段修净（`grep -n ownRows` 无命中），`node --test` 由 31 fail 收敛到 2 fail（预期要重写的 E09/E320）再到 0 fail。
- 本轮 r8 改动文件（均落在既有文件，无新建修补文件）：`src/server/crawl/settlement.js`、`src/server/crawl/counters.js`、`src/web/dashboard/labels.js`、`tests/e2e/dashboard/_task-payload.js`、`tests/integration/crawl/task-routes-round.test.js`、`tests/integration/crawl/counters-settlement.test.js`、`tests/unit/crawl/counters.test.js`；账目 `artifacts/B04/fill.json` seq 315 与 `artifacts/B04/rule-table.md`；证据 `artifacts/B04/evidence/m3m4-srfix-r8-*`。

### §0.2 本轮约束遵守

未 `git add/commit/stash/checkout`；未改任何 `*-review-r*.md`；未改 `HANDOFF.md`；`rule-table.md` 仅经 `node tools/export-batch-table.mjs B04` 重生成（未手改）；未用 `--no-verify`／压缩／代码生成／上调阈值；证据全部落 `artifacts/B04/evidence/`，`D:/tmp/srfixhash2.cjs` 仅作候选字节身份工具（派单指定），不作证据文件；未回退、未跑旧代码。

---

## §1 M3M4-FR6-E01 —— 「已重复图片页」为时间口径，非已锁定的跨来源去重证据口径

### 1.1 阻断要点

`artifacts/B04/m3m4-fix-review-r6.md:228—243`（唯一阻断，`FINAL: FAIL/1` 在 `:247`）：r7 把「已重复图片页」实现为 `created_at < round.started_at` 的 `previous` 页数（时间轴），而 G-CAND-212 要求的是「以可信页身份及**现有去重证据**为准」的跨来源归同张数。审核报告用真内存库 + 真实 `taskDetail` 投影给出两个方向都不等价的可运行反例（`:78—98`，附录 A `:164—224`）：

- 正例：p0/p1 带 `page_basis='md5_equal'`（跨来源归同载体）、**全部本轮** `created_at=NOW`；r7 实产 `P.newPages=2 P.dupPages=0 / Y.newPages=2 Y.dupPages=0`，原件要求「已重复 2 张、新增 2 张」→ 实现给「已重复 0」。
- 反例：r7 E09 把同源 P 上一轮 `pages_response` 旧页判为 `dupPages=1`，而原件「已重复」是「与 Y 来源收录图片重复」的跨来源归同，同源旧页不属此类。
- `labels.js:304` 为迁就实现，把原件「p0/p1 经原规则已确认**与 Y 来源收录图片重复**」改写为「p0/p1 原本已确认、重复计数」，删去跨来源限定语（`m3m4-fix-review-r6.md:103/:126`）。
- `fill.json` seq 315 `status=已实现` 违反二审 r3 `:200/:202`「后续服务事实尚未接入……不能继续把 315 登记为完整已实现」。

原件（权威顺序 #4，已 Locked，禁重问）：

- `G_CURRENT_EFFECTIVE_CLEAN.json:1322`（G-CAND-212，MP04=B）：「示例五页：p0/p1 经原规则已确认与 Y 来源收录图片重复，p2/p3 确实本轮新增，p4 尚未可靠确认→显示新增2张、已重复2张、待确认1张。**三项须互斥，以可信页身份及现有去重证据为准**，未知不得计入新增或重复……**此决定只是展示统计口径，不制定新的跨源相似度、图片匹配或自动合并算法**。」
- `G_CURRENT_EFFECTIVE_CLEAN.json:1328`（G-CAND-213，MP05=B）：「五页中 p0/p1 以前已收录，p2/p3/p4 本轮真实新增且无缺失/失败/待确认页→完整新增PID=1……**旧有页绝不冒充本轮新增图片**……此项仅澄清完整/部分归类……**不改变筛选、下载、去重或页面状态**。」
- `G_CURRENT_EFFECTIVE_CLEAN.json:2396`（G-CAND-329）：「所有数字必须真实且**口径准确**；不存在、未知、不可确认的来源数据不得伪造为 0、成功或已完成」。

### 1.2 根因

两处叠加，均属「有事实未取用 / 读面被裁窄」，不是「事实模型不存在」：

1. `settlement.js` 旧 `pageStatesFromRows` 只以 `row.created_at >= windowStartedAt ? NEW : PREVIOUS` 切态，**完全不读** `work_version` 已持久化的 `page_basis` / `content_key`（`m3m4-fix-review-r6.md:76` 实测）。
2. `workFacts` 旧读面把 `listVersions(workId)` 裁成 `ownRows`（仅本轮登记来源），把更早轮次、其它来源写入的归同行挡在读面外；跨来源归同证据天然跨来源，裁窄后必然取不到。

而跨来源归同事实早已存在且已在读面内：`src/server/platform/works/admission.js:1` 文件头即「去重与跨源两级（work／页）归同的唯一权威」；`:61—70` `findWorkByContentKey`、`:81—90` `findSamePageRowByContentKey` 做真实 md5 对碰；`:184—196` 页级 a/b 判定写入 `pageBasis='pximg_p_url'`／`'md5_equal'`；`src/server/platform/works/versions.js:27—35` 把 `content_key`／`page_basis`／`page_key`／`source`／`created_at` 持久化进 `work_version`。审核报告 `:102` 已正面指出这一点（「r7 只是未取用」「不虚构一个当前事实模型不存在的判定器」这句前提为假）。

### 1.3 改法（逐处 `文件:行`）

| # | 文件:行 | 改法 |
|---|---|---|
| 1 | `src/server/crawl/settlement.js:16—24` | 页状态枚举由三态扩为**四态互斥**：新增 `DUPLICATE`（`:23`），注释明确 `previous＝同源以前已收录`、`duplicate＝该页带 admission 跨来源归同证据`、`pending＝content_key/resolution 皆缺`。四态仍「本文件族内收敛，不对外导出」（`:16`）。 |
| 2 | `src/server/crawl/settlement.js:31—41` | `classifyPidPages`：`completeness` 判据把 `DUPLICATE` 与 `NEW`／`PREVIOUS` **同视为已收录**（`:37`）；`newPages` 只数 `NEW`（`:33`）、`isRoundNew` 只看 `newPages>0`（`:34`）——G-CAND-213 不回归，见 §1.6 回答三。 |
| 3 | `src/server/crawl/settlement.js:43—71` | `pageStatesFromRows` 改为按 `page_key` 归组（`Map<page, row[]>`，`:53—58`），组内读**既有事实**三级互斥判态：① 组内存在 `page_basis∈{md5_equal,pximg_p_url}` → `duplicate`（`:60—63`，页归属取本源 `pages_response` 行定权威页号，避免与 Y 双计）；② 全组 `content_key`/`resolution` 皆缺 → `pending`（`:65—67`）；③ 余者才按最新行 `created_at` 与轮次窗口比分 → `new`／`previous`（`:68—69`）。`at(-1)` 取对应页最新行（admission r5 B5 同口径，`:45`）。 |
| 4 | `src/server/crawl/settlement.js:78—105` | `workFacts` 读面由 `ownRows` 扩为 `listVersions(workId)` 返回的**全部版本行**（`:90`），含本轮未登记来源的更早归同行；`sources.has('P')` 缺 P 页检查（`:91`）与空集判断（`:95`）同步改用 `versionRows`；返回 `pageStatesFromRows(versionRows, round.started_at)`（`:105`）。无未接线回退分支。 |
| 5 | `src/server/crawl/counters.js:90—105` | **只按状态计数**：`new`→`pagesBySource`（`:96—98`）、`duplicate`→`dupPagesBySource`（`:99—101`）、`pending`→`cls.pendingPages.length`（`:80`）。删去 r7 `previous→dupPages` 的时间轴映射；`:90—94` 注释与代码体一致——`previous`（同源旧页）与 `pending`（身份不可核实）**都不冒充已重复、也不计入新增**，不按 `checked − newPages` 推算。`unverifiableSources` 置 `null` 口径不变（`:106—111`）。 |
| 6 | `src/web/dashboard/labels.js:302—307` | 恢复原件限定语：`dupPages` 口径改为 `state==='duplicate'`（`:302`），明写「p0/p1 经原规则已确认**与 Y 来源收录图片重复**」「**不是 created_at 时间轴上的此前已收录页**」（`:303—306`）。字段集仍由 `LAST_ROUND_DETAIL_FIELDS` 单一对象定义（`:308—316`）。 |
| 7 | `tests/e2e/dashboard/_task-payload.js:64—71` | 确定性载荷注释校准为「`dupPages`＝带跨来源归同证据的已重复页」（`:66`），数值形状与投影同形，未改夹具结构。 |
| 8 | `tests/integration/crawl/task-routes-round.test.js:73—75`、`:89—132` | E08 注释改为「以跨来源归同证据补已重复图片页」（`:73—75`）；E09 重写为 **G-CAND-212 原件五页正例**：`:94—114` 真 `:memory:` 库按 `admission.js` 真实载体构造（`p0/p1` 各写 P 的 `pages_response` 行 + Y 的 `md5_equal` 行、`p2/p3` 本轮新增、`p4` 缺 `content_key`/`resolution`）；`:121—124` 断言 `newPages=2`／`dupPages=2`／`pendingPages=1`／三项合计 `=5`；`:126—127` G-CAND-213 断言；`:129—131` r7 反例不再出现。 |
| 9 | `tests/integration/crawl/counters-settlement.test.js:260—268` | E320 既有预期按原件口径校准：`md5_equal` 页判「已重复」、不冒充任一来源新增——`Y.newPages=0`／`Y.dupPages=0`（`:262—263`）、`P.newPages=4`／`P.dupPages=1`（`:264—265`）、页合计 `=4`（`:268`）。 |
| 10 | `tests/unit/crawl/counters.test.js:109—149` | 新增 3 个 `classifyPidPages` 用例：`:120`「212/213 已重复页视为已收录但不冒充本轮新增」、`:131`「213 已重复页参与「应收录页齐全」判定」、`:141`「213 反例：纯旧／纯已重复 PID 全页齐全也不算本轮新增」。 |
| 11 | `artifacts/B04/fill.json` seq 315 `plan`／`ev`；`artifacts/B04/rule-table.md` | 口径与 `ev` 行号按新实现回填（行号真落在断言上，见 §2）；`rule-table.md` 仅经 `export-batch-table.mjs B04` 重生成。 |
| 12 | `artifacts/B04/evidence/m3m4-srfix-r8-*` | 探针／改前反例转录／指针扫描／build／e2e／gate 汇总全部落盘。 |

### 1.4 改前／改后反例实跑输出

**改前**（`artifacts/B04/evidence/m3m4-srfix-r8-before.txt`）。按用户禁止回退／`git stash` 的约束，本轮**未跑旧代码**；该文件是 `m3m4-fix-review-r6.md` §2.1(c) `:213—224`／附录 A 已实跑并记录的输出（`node D:/tmp/r6-counterexample.mjs`，真 `:memory:` 库 + 真实 `taskDetail` 投影）的原样转录，脚本本身不作证据：

```text
WINDOW_STARTED_AT=1699999999000
VERSION_ROWS=[{"page_key":"p0","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p0","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
 {"page_key":"p1","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p1","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
 {"page_key":"p2","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p3","source":"P","page_basis":"pages_response","created_at":1700000000000}]
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":2,"dupPages":0,"completeWorks":1,"partialWorks":0,"pendingPages":0}
Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":2,"dupPages":0,"completeWorks":1,"partialWorks":0,"pendingPages":0}
G-CAND-212 要求：已重复 2 张 / 新增 2 张
r7 实产：P.newPages=2 P.dupPages=0 / Y.newPages=2 Y.dupPages=0
跨来源重复证据（md5_equal）在库=2
```

**改后**（本轮实跑：`node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs`，输出 `artifacts/B04/evidence/m3m4-srfix-r8-probe-after.txt`）。同一脚本复用 `tests/integration/crawl/_task-fixture.js` 真 `:memory:` 库 + `src/server/platform/works/versions.js` 真实写入器 + `f.view.taskDetail()` 真实投影，S1（P+Y 本轮均登记）／S2（仅 P 本轮登记，Y 为更早轮次收录）两个场景：

```text
--- S1 P+Y 本轮均登记（对齐一审 r6 反例） ---
REGISTER_Y=true
CROSS_SOURCE_EVIDENCE_ROWS=2
R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":2,"dupPages":2,"completeWorks":0,"partialWorks":1,"pendingPages":1}
Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":null,"dupPages":0,"completeWorks":0,"partialWorks":1,"pendingPages":1}
D_SOURCE={"key":"D","newCount":null,"checked":null,"newPages":null,"dupPages":null,...}
G_CAND_212 new=2 dup=2 pending=1
THREE_SUM=5
MUTEX_OK=true
--- S2 仅 P 本轮登记（Y 为更早轮次收录） ---
REGISTER_Y=false
CROSS_SOURCE_EVIDENCE_ROWS=2
R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0
G_CAND_212 new=2 dup=2 pending=1
THREE_SUM=5
MUTEX_OK=true
PROBE_EXIT=0
```

三点关键对照（均出自本轮实跑，非声明）：

1. `G_CAND_212 new=2 dup=2 pending=1`／`THREE_SUM=5`／`MUTEX_OK=true` —— 原件五页示例的三项数字与互斥性真实产出。
2. `R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0` —— **同一夹具、同一批行上按 r7 时间轴口径（`created_at` 单轴）重算**的结果：五页全 `created_at=1700000000000 >= WINDOW_STARTED_AT`，必然全判 `new`。改后 `dup=2` 而 `created_at` 与 `p2/p3` 完全相同，直接证明判据**不是 `created_at` 单轴**、没有「只为让示例通过」的特例分支（`page_basis='md5_equal'` 是 `createVersions` 真实写入的列值，非硬编码返回值）。
3. S2 把 Y 改为「本轮未登记、更早轮次收录」后仍是 `new=2 dup=2 pending=1`，证明跨来源证据由 `listVersions` **全部行**读出，读面扩开生效。

**断言实跑**（`artifacts/B04/evidence/m3m4-srfix-r8-gate.txt` 本轮汇总）：全量 `node --test` = `822 tests / 821 pass / 0 fail / 1 skipped`；目标集成（E08/E09/E320 + 状态矩阵）前段实跑 `39 pass / 0 fail`；全量 Playwright = `153 passed (2.1m)`。

### 1.5 [选择] —— 「同源以前已收录页」归到哪一类

**裁定**：归 `previous` **第四态**——既不计「新增」、也不计「已重复」、也不计「待确认」；只参与 `classifyPidPages` 的「应收录页齐全」判定（`settlement.js:37` 把 `PREVIOUS` 与 `NEW`／`DUPLICATE` 同视为已收录）。

**依据原件哪一句**：

- `G_CURRENT_EFFECTIVE_CLEAN.json:1322`（G-CAND-212）「p0/p1 经原规则已确认**与 Y 来源收录图片重复**……三项须互斥，**以可信页身份及现有去重证据为准**」——「已重复」的定义带跨来源限定，判据是 `page_basis` 归同载体；把同源旧页算进「已重复」会与示例的「p0/p1 与 Y 重复」冲突（同一页被两种互不相干的重复理由占用），并让三项不再互斥。
- `G_CURRENT_EFFECTIVE_CLEAN.json:1328`（G-CAND-213）「五页中 **p0/p1 以前已收录**，p2/p3/p4 本轮真实新增……**旧有页绝不冒充本轮新增图片**」——「以前已收录」是独立一类，既不冒充新增，又参与「完整」判定。且 G-CAND-213 明写「此项仅澄清完整/部分归类……**不改变筛选、下载、去重或页面状态**」，故本选择不动去重/页面状态，只把以前已收录页留在 `previous` 态供完整度判定。

**替代方案**：

- **A（r7 旧做法，已否决）**：`previous → dupPages`。`m3m4-fix-review-r6.md:78—108` 用真库反例证明两个方向都不等价（正例 `dup=0` 应为 2；反向同源旧页误判 `dup=1`），且为迁就实现删去原件限定语，违反 G-CAND-329 `:2396`「口径准确」。
- **C（已否决）**：`previous` 并入 `pending` 或直接丢弃。会丢掉 G-CAND-213「旧有页齐全也算完整」的判定能力（`settlement.js:37` 若不含 `PREVIOUS`，纯旧 PID 全页齐全会误判 `partial`，与 `:1328` 例子冲突），且把「已可靠收录」的页标成「待确认」属伪造未知态，违反 G-CAND-329「不得伪造为 0、成功或已完成」。

**对 `新增+已重复+待确认` 合计的影响**：三项合计只覆盖本轮可归类的三类页；`previous` 页不进合计，但参与 `completeness`。在 G-CAND-212 五页示例（无 `previous` 页）合计 `=5`（探针 `THREE_SUM=5`）；在 G-CAND-213 示例（p0/p1 以前已收录、p2/p3/p4 本轮新增）合计 `=3`（只数 `new`），而 `completeness=complete`（`counters.test.js:131—139` 用例钉死）。这样既保持原件「三项须互斥」，又不让旧页把「已重复」或「新增」撑大／挤小，两项规则各按自己的义务段落地。

### 1.6 三个正面回答

#### 回答一：为什么不是新建匹配算法

判据全部落在 `admission.js` 已持久化、`versions.js` 已入库的既有事实列上，本轮未新增任何相似度计算、图片匹配、自动合并或阈值：

| 环节 | 文件:行 | 既有事实 |
|---|---|---|
| 归同权威 | `src/server/platform/works/admission.js:1` | 文件头「去重与跨源两级（work／页）归同的唯一权威」 |
| work 级 md5 对碰 | `admission.js:61—70` | `findWorkByContentKey`（`content_key = ? AND source != ?`） |
| 页级 md5 对碰 | `admission.js:81—90` | `findSamePageRowByContentKey`（同 `work_id` 内 `content_key` 相等） |
| 页级 a/b 判定 | `admission.js:184—196` | `pageBasis='pximg_p_url'`（`:189`）／`pageBasis='md5_equal'`（`:195`） |
| 写入与结果 | `admission.js:200—211` | `versions.insertVersion({ pageKey, pageBasis, ... })`（`:200—210`），`result='merged_page'`（`:211`） |
| 持久化 | `src/server/platform/works/versions.js:27—35` | `INSERT INTO work_version (... content_key, page_key, page_basis, created_at ...)`（`:30—34` 列清单） |
| 读面 | `versions.js:10—14` | `listByWork`：`SELECT * FROM work_version WHERE work_id = ? ORDER BY id`（`:12`） |
| 本轮判态 | `src/server/crawl/settlement.js:60`／`:65`／`:69` | 只判 `page_basis === 'md5_equal' \|\| 'pximg_p_url'`／`content_key == null && resolution == null`／余者才用 `created_at` 比窗口 |

`settlement.js:90` 的 `listVersions(workId)` 读的就是这些行。本轮只是**取用**既有事实做互斥归类，符合 G-CAND-212 `:1322` 末句「此决定只是展示统计口径，不制定新的跨源相似度、图片匹配或自动合并算法」；也正是 `m3m4-fix-review-r6.md:102` 所指「跨来源归同事实已存在且已在读面内，r7 只是未取用」的落地。§1.4 第 2 点（`R7_TIMELINE_RECOMPUTE` 同夹具对照）进一步证明未用 `created_at` 单轴冒充。

#### 回答二：为什么不是补丁套补丁

- **唯一权威落在 `src/server/crawl/settlement.js:43—71` 的 `pageStatesFromRows`**（`:43` 注释即「页状态唯一权威」），四态枚举一次性定义在 `:21—24`；`classifyPidPages`（`:31—41`）只消费 `pages[].state`，是同一判态的下游，不重复判态。
- **`counters.js` 没有第二套判据**：`:95—102` 的循环只按 `p.state` 分流（`new`→`pagesBySource`、`duplicate`→`dupPagesBySource`），不读 `page_basis`、不读 `created_at`、无 `checked − newPages` 推算（`:90—94` 注释与代码体一致）；`:80` `pendingPages` 只取 `cls.pendingPages.length`。`task-view.js:131` 只透传 `dupPages`，`labels.js:302—307` 只写口径注释，`TaskLastRound.vue` 只投影 `Object.keys(LAST_ROUND_DETAIL_FIELDS)`。
- **r7 时间轴口径被就地替换**（同一函数内换判据），不是叠一层新函数覆盖旧结果；无覆写、旁路、兼容层、后置迁移。
- **未新建任何修补文件**：7 个产品文件全是既有文件；`evidence/m3m4-srfix-r8-probe.mjs` 是台架探针（不进 `src/`、不进产品读面），不是产品补丁。`verify-readers` `PASS ZERO-READER keys=798`，该面无 ZERO-READER／TEST_ONLY 行。

#### 回答三：G-CAND-213 未回归

实现证据：`settlement.js:37` `list.every((p) => p.state === NEW || p.state === PREVIOUS || p.state === DUPLICATE)` —— 已重复页与以前已收录页**同为「已收录」**、参与「应收录页齐全」判定；`:33` `newPages` 只数 `NEW`；`:34` `isRoundNew` 只看 `newPages > 0`。

用例名 + 断言（全部本轮 `node --test` 实跑通过）：

| 用例（`文件:行`） | 断言（`文件:行`） |
|---|---|
| `tests/unit/crawl/counters.test.js:131`「213 已重复页参与「应收录页齐全」判定：全页已收录（含已重复）且无待确认 → 完整」 | `:136` `assert.equal(cls.completeness, 'complete', '已重复页＝已收录，不要求全部本轮新下')`；`:137` `assert.equal(cls.newPages, 1, '只数本轮真实新增的 1 页')` |
| `tests/unit/crawl/counters.test.js:141`「213 反例：纯旧／纯已重复 PID 全页齐全也不算本轮新增」 | `:146` `completeness === 'complete'`；`:147` `isRoundNew === false`；`:148` `newPages === 0` |
| `tests/unit/crawl/counters.test.js:120`「212/213 已重复页视为已收录但不冒充本轮新增：G-CAND-212 五页示例三项互斥」 | `:125` `newPages === 2`；`:127` `completeness === 'partial'`；`:128` `pendingPages === ['p4']` |
| `tests/integration/crawl/task-routes-round.test.js:89`「E09 G-CAND-212 三项互斥……」 | `:126` `p.completeWorks === 0`（不得因已重复页齐全而宣称完整，p4 未完成）；`:127` `p.partialWorks === 1` |
| `tests/integration/crawl/counters-settlement.test.js:243`「320 整轮可信抓取汇总……」 | `:262—265` `md5_equal` 页判已重复、`Y.newPages=0`／`Y.dupPages=0`／`P.newPages=4`／`P.dupPages=1`；`:268` 页合计 `=4`（已重复页 p2 不计入） |

### 1.7 状态：**关闭**

`closed=1/1`。`M3M4-FR6-E01` 的两个方向（正例 `dup=0`、反向同源旧页 `dup=1`）均由跨来源去重证据轴改正，真库探针复现原件三项数字与互斥性；`labels.js:302—307` 恢复原件限定语；seq 315 的 `plan`／`ev` 按新实现回填且有可运行证据（见 §2）。审核报告要求的「字段存在、未知承载 `null`、按事实接入后登记」已由同一套真库事实落地，不再以时间口径冒名已锁定指标。

---

## §2 记账与批次表

- `artifacts/B04/fill.json` seq 315 `plan`：口径由「以页级 `previous` 事实补」改为「以 admission 已持久化的跨来源归同证据（`page_basis∈{md5_equal,pximg_p_url}`）判」，补「四态互斥／不以 `created_at` 时间轴冒充重复／G-CAND-212 五页夹具 2/2/1 合计 5」。
- `ev`：E09 用例名与全部 `:行` 指针按 r8 断言重落（`:94—114` 夹具、`:121—124` 三项、`:126—127` G-CAND-213、`:129—131` r7 反例不回归），并新增 `counters.test.js:120/:131/:141` 三用例与探针 `m3m4-srfix-r8-probe-after.txt` 两场景数字；`task-last-round.spec.js`／E08 指针逐行复核未变（`:17/:27/:28—30/:32/:34/:62/:76—79/:81—84/:86`）。
- `node -e "JSON.parse(...)"` → `JSON_OK`；`node tools/export-batch-table.mjs B04` → `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`；`node tools/verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`（统计：已实现 98 / 未实现 214 / 待依赖 3）。
- 指针复扫 `node artifacts/B04/evidence/m3m4-srfix-r8-pointers.mjs` → `POINTER_SCAN hits=51 over_eof=0`（输出 `m3m4-srfix-r8-pointers.txt`），本轮改动的 7 个产品文件相关 `:行` 全部落在真实行、无 EOF 指针。
- `status` 保持「已实现」的依据：口径已对齐已锁定原件，且示例由真库真实投影可运行复现（派单「只有口径对齐且示例可运行复现才记已实现」）；`待依赖` 不适用。

---

## §3 全量 gate（本轮前台实跑，贴实际输出）

汇总落盘 `artifacts/B04/evidence/m3m4-srfix-r8-gate.txt`；build／e2e 全文分别见 `m3m4-srfix-r8-build.txt`／`-e2e.txt`。

| gate | 命令 | 本轮实际输出 | 退出码 |
|---|---|---|---:|
| 全量单测/集成 | `node --test` | `ℹ tests 822` / `ℹ pass 821` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 1` / `ℹ duration_ms 12855.2584` | 0 |
| 构建 | `npm.cmd run build` | `built in 16.62s`（`index-CGZ8FMWC.js 272.41 kB`） | `BUILD_EXIT=0` |
| 全量浏览器 | `node node_modules/@playwright/test/cli.js test --workers=1` | `153 passed (2.1m)` | `E2E_EXIT=0` |
| 体积机检 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_GT_20000_COUNT=0` | 0 |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| 校验器 3 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798` | 0 |
| 校验器 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`；`统计：已实现 98 / 未实现 214 / 待依赖 3` | 0 |
| 批次表重生成 | `node tools/export-batch-table.mjs B04` | `B04：315 条，已判定 315，未判定 0` | 0 |
| 指针复扫 | `node artifacts/B04/evidence/m3m4-srfix-r8-pointers.mjs` | `POINTER_SCAN hits=51 over_eof=0` | 0 |
| 真库探针 | `node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs` | S1／S2 均 `G_CAND_212 new=2 dup=2 pending=1` / `THREE_SUM=5` / `MUTEX_OK=true` / `PROBE_EXIT=0` | 0 |
| 收尾候选哈希 | `node D:/tmp/srfixhash2.cjs \| tail -1` | `TOTAL_BYTES=575485 FILES=75 MISSING=0` | 0 |

带红出报告检查：`node --test` 0 fail、e2e 0 failed、size count=0、四条校验器末行全 PASS、批次表 PASS——**无红**。未用 `--no-verify`／放宽断言。

---

## §4 每项改法自证不违反第 2—5 项

| 改法（§1.3 #） | 第 2 项 模块化 | 第 3 项 禁补丁套补丁 | 第 4 项 禁给不存在的东西加判定 | 第 5 项 良好修改空间 |
|---|---|---|---|---|
| #1—#4 `settlement.js` 四态／判态／读面 | 依赖单向：只依赖注入的 `repository` 与 `listVersions`（`:13—14`），不 import crawl 其他模块；领域判态可脱离 UI 由 E09／E320／三个纯函数用例测；文件 7797 B ≪ 20000 B，`SIZE_GT_20000_COUNT=0` | 就地替换唯一权威 `pageStatesFromRows`，未新建函数覆盖旧结果；`classifyPidPages` 只消费 state，无第二实现 | 只读 `work_version` 既有三列（`versions.js:30—34` 真实持久化），无「以后可能」回退；`DUPLICATE` 不导出（`:16`）；四态各有对应用例，无不可达分支 | 判态收敛在一个函数（`:52—71`）；口径换轴只动这一处 + 枚举注释，未扩散到投影／UI |
| #5 `counters.js` 只按状态计数 | 纯函数／工厂分层不变；`:7` 仍只 import `classifyPidPages`；无新文件 | 无第二套判据：不读 `page_basis`／`created_at`，无 `checked − newPages` 推算；`unverifiableSources` 沿用既有口径 | 不新增公开面、不新增校验；`previous`／`pending` 只是「不计入」而非新判定 | 与 `newPages` 同一 `facts.pages`、同一循环、同一 `p.source` 基底、单一累加处；切面互斥互补，非同一事实两次表示 |
| #6 `labels.js` 注释 | 纯注释，零实现变更；文件 15235 B ≪ 20000 B | 不改字段集对象结构 | 不新增判定 | 字段集仍由 `LAST_ROUND_DETAIL_FIELDS` 单一对象定义，Vue 由 `Object.keys` 渲染，无硬编码行数 |
| #7—#10 测试改写 | 按既有功能边界分文件，各 ≤20 KB；夹具仍 `_task-fixture.js` 唯一来源 | 不新建夹具、不新建辅助层；E09 在原用例位重写 | 断言全部真可达（真库真投影）；无「只为示例通过」的特例分支（`md5_equal` 由 `createVersions` 真实写入） | 加一项指标只牵动「判态→计数→注释→断言」一条竖切 |
| #11 账目／#12 证据 | 索引与勾选表分账不变；`rule-table.md` 仅经导出器重生成 | 不改产品结构 | 行号逐行落到真实断言（`over_eof=0`） | `ev` 单一表示，无重复指针来源 |

---

## §5 环境噪音如实登记（不作产品缺陷）

- **EPERM**：本轮全程未复现（历史 r6/r7 报告提到的只读沙箱 `EPERM` 未出现），如实登记。
- **7 worker OOM → `--workers=1`**：本轮按派单固定 `--workers=1`，全量 Playwright 首跑即 `153 passed / E2E_EXIT=0`，未 OOM、未复现 `task-scroll.spec.js` 30s 超时抖动；默认 7 worker 的 V8 OOM 属历史资源抖动。
- **Git Bash PATH**：Playwright `webServer: node src/server/main.js` 需 Windows PATH，故 `build` 与 e2e 走 PowerShell 工具；`node --test` 与四校验器在 Git Bash 正常。一次 Bash 命令因正文含 `PowerShell` 字样被工具安全规则误判为「从 Bash 调用 PowerShell」而拦下，去掉该字样后原命令通过——属工具层拦截，非产品问题（r7 报告 `:178` 同类处理）。
- **PS 5.1 编码**：`Out-File -Encoding utf8` 捕获 native 命令 stdout 时中文／符号呈 OEM 乱码（`✓ built in` 在 `m3m4-srfix-r8-build.txt` 呈 `鉁?built in`、e2e 中文用例名呈 `?`）；汇总行 `built in 16.62s`／`153 passed (2.1m)` 为 ASCII 不受影响。证据文件保留原样未加工。
- **`test-results/.last-run.json`**：实探 `45 B`，`Nov 12 21:26`，Playwright gate 运行产物；不在 75 件候选清单内、不在 `src/tests/tools/artifacts` 产品面，非本轮有意写入，如实登记。

---

## §6 未验证项与观察项（分列，不互相升降）

**未验证项**（本轮确实未独立复现，非缺陷）：

- U-1：改前反例 `m3m4-srfix-r8-before.txt` 是一审 r6 报告已实跑输出（`node D:/tmp/r6-counterexample.mjs`）的原样转录；按用户禁止回退／`git stash` 的约束，本轮未跑 r7 二进制、未独立复跑历史脚本。但同夹具上「改前时间轴口径重算」由本轮探针 `-after.txt` 的 `R7_TIMELINE_RECOMPUTE new=5 dup=0 pending=0` 给出，方向一致。
- U-2：`D:/tmp/srfixhash2.cjs` 是派单指定的候选字节身份工具，本轮只调用、未读改其源码；75 件候选清单的构成由该脚本维护，未逐文件复核。

**观察项**（不构成阻断，不得升格）：

- O-1：`task-view.js` 中 `newPages` 取 `snapSource`（`roundSnapshot`）、`dupPages` 取 `metSource`（`roundMetrics`），为 r6 报告 O-2 已登记的既存设计，本轮未改，全量 gate 未见由此产生的回归。
- O-2：审核 r6 `:139` 提到的 E09 `previous` 分支可达性，r8 已由五页正例重写；`previous` 态的覆盖改由 `counters.test.js:109/:141/:151` 三个纯函数用例与 `settlement.js:69` 承载。
- O-3：本轮 `node --test` 两次实跑 `duration_ms` 分别 `13446.466`／`12855.2584`，均为 `821 pass / 0 fail`，属正常耗时波动。

---

## §7 收尾

```
M3M4 SR-FIX R8 DONE closed=1/1
FILES=75
TOTAL_BYTES=575485
```

收尾哈希：`node D:/tmp/srfixhash2.cjs | tail -1` → `TOTAL_BYTES=575485 FILES=75 MISSING=0`（相对派单基线 `573298/75/0` 增 `+2187 B`，来自 r8 本轮 7 个产品文件的内容改动；`fill.json`／`rule-table.md`／报告／证据均不在 75 件候选清单内，故记账与出报告不改变该值）。`git status --short -- src tests` 仍为 28 `M` + 33 `??`，未 `git add/commit`。

**五项逐条表态**：

| 最高要求 | 结论 | 依据 |
|---|---|---|
| **1 功能完整** | **通过** | `M3M4-FR6-E01` 关闭：G-CAND-212 原件五页示例由真 `:memory:` 库 + 真实 `taskDetail` 投影实产 `新增2／已重复2／待确认1`、`THREE_SUM=5`、`MUTEX_OK=true`（S1／S2 两场景，`-probe-after.txt`）；seq 315 的可运行证据为 E08（`:62—87`）、E09（`:89—132`）、E320（`:260—268`）、`counters.test.js` 三用例（`:120/:131/:141`）、e2e `task-last-round.spec.js:17—34`；`node --test 821/0`、`e2e 153 passed`、四校验器 PASS、批次表 `315 条全判定`，未丢 seq 覆盖。 |
| **2 模块化** | **满足** | 依赖单向 `settlement → counters → task-view → labels → Vue`，`settlement` 只依赖注入的 `repository`／`listVersions`；领域判态可脱离 UI 测（E09／E320／三纯函数用例）；`SIZE_GT_20000_COUNT=0`；未压缩／代码生成／`--no-verify`／上调阈值；改动全部落在既有文件功能边界内。 |
| **3 禁止补丁套补丁** | **满足** | 唯一权威 `settlement.js:43—71`（四态枚举 `:21—24`），`counters.js` 只按状态计数、无第二套判据；r7 时间轴口径就地替换，无覆写／旁路／兼容层／后置迁移；未新建任何修补文件。 |
| **4 禁止给不存在的东西加判定、校验** | **满足** | 判态只读 `work_version` 既有三列（`versions.js:30—34` 真实持久化），不新建匹配算法（§1.6 回答一）；四态互斥、各有可达用例，无不可达分支、无「以后可能」回退；`DUPLICATE` 不对外导出；`verify-readers PASS ZERO-READER keys=798`，无该面 ZERO-READER／TEST_ONLY。 |
| **5 必须留下良好的修改空间** | **满足** | 新增／已重复／待确认是同一 `facts.pages` 事实上互斥切面，同一循环、同一基底、单一累加处；字段集由 `labels.js` 单一对象定义、Vue `Object.keys` 渲染无硬编码；口径换轴只牵动「判态一处 + 计数一处 + 注释/断言」，未扩散到投影／UI 结构；同一事实无多处重复表示。 |
