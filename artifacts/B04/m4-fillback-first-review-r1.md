FINAL: PASS/0

# B04 · M4 记账出口一审 r3（fill / rule-table 86 行回填复核）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部；PASS 须五项同时成立）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。
2. **模块化**：单文件 ≤20 KB。
3. **禁止补丁套补丁**：同一业务规则唯一权威实现。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面。
5. **必须留下良好的修改空间**：同一事实不得多处重复表示。

## 0. 执行态与判据范围

- **只读审核**：除本报告 `artifacts/B04/m4-fillback-first-review-r1.md` 外未写任何文件。核查手段全部为只读：`python - <<'PY'`（stdin 脚本，无落盘）、`git show` / `git diff` / `git status` / `git log`、四条只读校验器。`tools/export-batch-table.mjs` 会写 `rule-table.md`，本轮**未重跑**；`node --test` 因 43 个测试文件含文件系统写操作，本轮**未重跑**（其 r2 证据已在 `m4-node.txt` 锁定，回填未触碰 `src/`、`tests/`）。四校验器经 `grep` 确认无 `writeFileSync/appendFileSync/mkdirSync`。
- **判据基线**（按派单 §4）：`artifacts/B04/m4-report.md` §2（86 行落点表，L73—160）＋§5（47 行欠账去向，L263—270），已由施工一审 r2（`artifacts/B04/m4-first-review-r2.md`，PASS/0）锁定；以及 `ledger/BATCH_PLAN.md` §6.1（L206—231，含 L219(b)）、`artifacts/B04/construction-plan.md` §10.4、规则原件（02 现行规则原件）。**不以 `m4-fillback.md` 报告自洽为判据**，也不以派单自述数字为判据。
- **审核对象**：`artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`、`artifacts/B04/m4-fillback.md`（10349 B，六节）。
- **阻断项 0**。观察项 O1—O9 单列于 §8，均非阻断。

---

## 1. A 行齐 — PASS

| 核项 | 命令 / 方法 | 实际输出 |
|---|---|---|
| fill 结构 | `json.load` | `TOTAL_ROWS 315`、`BATCH B04`、`TOP_KEYS ['batch','notes','rows']`、`NOTES list 23` |
| §2 表解析 | 5 列切分 L73—160 | `SEC2_5COL_PARSED 86`、`DIST {'已实现':39,'未实现':47}` |
| 86 seq 与派单清单 | 集合比对 | `派单SEQ 86`、`SEC2_EQ_派单 True`、`SYMDIFF []` |
| 86 seq 在 fill 全在 | 键命中 | `MISSING_IN_FILL []` |
| rule-table 行数 | 数据行正则 | `HEADER '# B04 规则对照表'`、`DATA_ROWS 315` |
| 表/计划一致 | 校验器 T1/T2 | `PASS T1 行数 — 表 315 / 计划 315`、`PASS T2 seq 序列 — 315 条顺序一致` |

结论：86 个 M4 seq 全部存在、无遗漏无多出；`rule-table.md` 315 行与计划一致。

## 2. B 状态一致 — PASS

| 核项 | 实际输出 |
|---|---|
| 全表 status 分布 | `{'已实现':98,'未实现':214,'待依赖':3}` |
| 86 行逐行 status 与 §2 判定映射 | `STATUS_MISMATCH []`（39 已实现 / 47 未实现逐行全等） |
| 不得把「未实现」写成「待依赖」 | `M4_ROWS_STATUS_待依赖 []`；全表 `待依赖` 仅 277/625/1092 三行，均非 M4 行 |
| 不得把仅半区证据写成已实现 | 39 已实现行全部含「；本批证据：」且 0 行含「本批证据（半区）」；47 未实现行全部含「去向」且 0 行含纯「；本批证据：」；`已实现_缺本批证据子句 []` |
| loc 抄录忠实 | `LOC_TRANSCRIPTION_BAD 0`（39 已实现行 `loc` 与 §2 实现位置列逐字相等；47 未实现行以其为前缀再接缺口/去向） |
| plan 抄录忠实 | `未实现_plan误翻 0`；`已实现 39 / plan翻判 38 / 原无判语 1（299）且未动 1`；301 属未实现行、plan 实测未动且判定正确 |
| 39 已实现行 depends 未设 | `已实现带depends []` |
| id 守恒 | `ID_DIFFS 0`（全 315 行，与 HEAD 比对） |

结论：86 行状态、loc、plan、ev、depends 与 §2 逐行一致；无欠账冒写待依赖、无半区冒写已实现、无反向改判、无行丢失。§2 的 39/47 判定本就是 r2 PASS/0 锁定的施工结论，本轮回填只作抄录，未重新判定交付物。

## 3. C loc/ev 真实 — PASS

抽样 **23 行＝10 已实现（131/208/250/262/272/278/286/299/306/326）＋10 未实现（133/135/201/244/261/267/284/323/433/1015）＋3 待依赖（277/625/1092）**，满足「≥20 行、三态各若干」。

| 核项 | 实际输出 |
|---|---|
| `文件:行` token 机检 | `LOC_TOKENS_CHECKED 96`、`RESOLVED 72`、`FAIL 24` |
| 72 个 src/tests 落点 | 0 越界、0 指错文件；5 例实读源码行原文：`TaskGroups.vue:109 → return filterTasks({`、`task-view.js:19 → export function defaultTaskRows(...)`、`task-routes.js:23 → export function createTaskRoutes({ view, prefs })`、`task-page.spec.js:77 → test('131/260/132/286/208 左栏默认集合…'`、`task-routes.test.js:13 → test('131/260/132 GET /api/dashboard/tasks…'` |
| 64 个 loc 反引号符号 | `LOC_SYMBOLS_CHECKED 64`、`NOT_IN_SRC_TESTS 0 []` |
| 追加后缀用例名逐字回 §2 | `SUFFIX_CASE_NAMES_NOT_IN_§2 0 []` |
| §2 用例名列「…」逐字进后缀 | `§2用例名_NOT_IN_SUFFIX 0 []` |
| 47 未实现证据分类 | `未实现 47 / 半区 23 / 无独立用例 24 / OVERLAP set() / UNCLASSIFIED set()`；24 行清单与 §2 L162 注「24 条无独立用例」、`rule-table.md`「半区_lines 23」逐字一致 |

**24 个 NO_FILE token 逐条定性（非虚构落点）**：全部是 `ev` 内保留的**规则原件坐标锚**，不是产品 `文件:行`；文件实存且行号在范围内——`G_CURRENT_EFFECTIVE_CLEAN.json`（`_intake/extracted/R275_D018/02_现行规则原件_已修正/`，4998 行，覆盖 `:875…:3852`）、`S_CURRENT.json`（同目录，1 行，`:1`）、`UI_CHOICES_EFFECTIVE.json`（同目录，246 行，`:148`）、`BATCH_PLAN.md`（`ledger/BATCH_PLAN.md`，255 行，`:223`）。四者均来自 HEAD 原 `ev`（证据只增不改），不参与产品落点判定。

**3 处 `tests/**` 精确子串未命中，逐条定性（非虚构用例名）**：
- `MP07=C`（seq 208）：HEAD `ev` 原文「后发撤销登记：MP07 原题撤销，『MP07=C』不作为已锁定实现需求入账」——规则后发登记文字，非用例名。
- `失败/恢复各一顶层条目`（seq 299）：HEAD `ev` 原文「同批后发覆盖登记：本条『失败/恢复各一顶层条目』部分被 seq 306 局部覆盖」——规则后发登记文字，非用例名。
- `287/288/289/278 右侧主分组手风琴…真实任务身份`（seq 278）：§2 用例名列自带「…」缩略写法；真实用例名前缀 `287/288/289/278 右侧主分组手风琴` 在 tests 内 `IN_TESTS True`。
三者均非本轮回填新造；追加后缀中的用例名 100% 逐字回 §2。

结论：产品落点真实、符号相符、用例名可追，无越界/错文件/造名。

## 4. D depends — PASS

派单「3 行」与实际 `depends` 数字存在口径差（见 §8 O1），**两种口径均逐条核**：

**口径一 · `status="待依赖"` 的 3 行（277 / 625 / 1092）**

| seq | status | depends | 本轮是否被动 | §6.1 (a)(b)(c) |
|---|---|---|---|---|
| 277 | 待依赖 | `["@M4"]` | 否 | 已由 `m3-fillback-first-review-r1.md` B3 节（L63）逐跳核成立：STORE 会话态唯一持有者＋`store.js:26/:29/:126/:134` ← `DashboardPage.vue:33/:90/:92` ← `PortMonitorPage.vue:48/:102` 生产链，(c) 余下义务段归 @M4 |
| 625 | 待依赖 | `["@M4"]` | 否 | M1 起既有行，`m1-fillback-first-review-r1.md` 判四跳链满足 L219(b)；m3 复核 L62「本轮未动」 |
| 1092 | 待依赖 | `["@M4","@M5"]` | 否 | m3 报告 L64 逐跳核成立：`AppBar.vue:11/:24` → `routes.js:7/:13`（`web/main.js:4/:38/:42/:56` 驱动）→ `App.vue:11/:56` 生产链，S04 原文（`S_CURRENT.json` index=3）逐字列义务集 |

机检：三行 `M4_MARKERS` 无 `m4-node.txt/m4-e2e.txt/§5 第`；`229 非M4 行是否含 M4 后缀子句 COUNT 0`；`M4 专属证据文件名`仅落在 §2 的 62 行内、非 §2 行 `[]`；depends 数组与上述 PASS/0 报告记录逐字相同。`m3-fillback-first-review-r1.md` L66 结论「无『无生产调用链却写待依赖』的行，无需改判」在本轮仍成立。

**口径二 · 本轮 M4 新增 depends 的 43 行（全部 `status="未实现"`，仅作归属指针）**

| §5 组 | 行数 | depends | §5 逐字去向 |
|---|---:|---|---|
| 第 1 组 | 25 | `["@M4"]` | 「**@B04/M4 续办（补点名 e2e 用例）**」 |
| 第 2 组 | 16 | `["@B05/B06","@M4"]` | 「**@B04/M4 续办（成果事实载体）＋@B05/B06 组合根接线**」 |
| 第 3 组 | 2 | `["@M4"]` | 「**@B04/M4 续办**」 |
| 第 4 组 | 4 | 不设 | 「**跟随行（§7『跟随』）**：1015→131、1016→132、1017→133、1018→134，不建第二套判定、不独立记账」 |

机检：`SEC5_GROUP_SIZES {'1': 25, '2': 16, '3': 2, '4': 4}`、`SUM 47`；`DEPENDS_VS_SEC5_MISMATCH []`；`M4_未实现_无depends ['1015','1016','1017','1018']`（恰为 §5 第 4 组「不设」）；`M4_depends_arrays {('@M4',): 27, ('@B05/B06', '@M4'): 16}`（27＝第 1 组 25＋第 3 组 2）；`全表 depends 60`（43 M4 ＋ 17 M1/M2/M3 既有）；`SEC5_MARKERS_PRESENT` 五个标记全 True。

**关键判据「无生产链不得写待依赖」（`BATCH_PLAN.md:219(b)`）**：47 行 M4 欠账 **全部 `status="未实现"`、0 行待依赖**；`报告 §①` 亦自报「待依赖 0／47 行均不满足 (b)」。43 个 depends 挂在未实现行，只作跨批归属指针（沿 205/243/248/320 及 m2/m3 回填一审 PASS 先例），不触发 §6.1:211 的待依赖格式约束；跟随行按 §10.4 对 1067 的同款先例不独立登记依赖，去向只记在 `loc`/`ev` 文字。无自创去向、无猜依赖点。

结论：D 两种口径均通过；无「无生产调用链却写待依赖」的行。

## 5. E 统计与守恒 — PASS

| 核项 | 实际输出 |
|---|---|
| `verify-batch-table.mjs B04` | `PASS T1…T7`，`统计：已实现 98 / 未实现 214 / 待依赖 3`，`PASS BATCH-TABLE B04`（与派单预期逐字一致） |
| `verify-batch-plan.mjs` | `PASS V1–V7` |
| `verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（S1—S6 全绿） |
| `verify-readers.mjs` | `PASS ZERO-READER keys=788`（`ZERO_READER 0`） |
| 四校验器只读性 | `NO_WRITE_OPS_IN_VERIFIERS` |
| src/tests 自 r2 后零改动 | r2 报告 mtime `2026-11-12 07:14:56`；`SRC_TESTS_NEWER_THAN_R2_COUNT 0`；`git diff --stat HEAD -- src tests` 的 22 文件 / 556 insertions 为 B03 冻结→当前**累积**差，全部早于 r2（r2 已 PASS/0），非 r2→r3 增量；`git status --porcelain -- src tests` = `52`，与回填报告 §⑤「基线 52 文件不变」一致 |
| r2 后 artifacts 新增 | 恰好 3 件：`rule-table.md 07:24:46`、`fill.json 07:26:11`、`m4-fillback.md 07:27:43`，与派单 §1 声明的新增字节一致，无第四件 |
| 单文件体积 | `SIZE_GT_20000_COUNT 0` |
| 统计复算 | 非 M4 229 行 `{'已实现':59,'未实现':167,'待依赖':3}`；167＋47＝214、59＋39＝98、3＋0＝3，与回填前 253/59/3 → 回填后 214/98/3 精确对齐 |

## 6. 「双跑误追加的修复留痕」真实性 — 如实，无静默擦除

`m4-fillback.md` §⑤ 第 4 条自报：回填脚本误跑两遍 → 86 行 `ev` 后缀重复追加 → 修复脚本按 §2 重算预期后缀、剥离至原始值再追加恰好一次 → 剥离后断言无回填痕迹残留 → 全字段复核通过。

独立核验：

| 核项 | 实际输出 |
|---|---|
| HEAD 基线 | `git show HEAD:artifacts/B04/fill.json`：`HEAD_ROWS 315`、`HEAD_STATUS {'未实现':315}`、`HEAD_NOTES 19` |
| 原件坐标未抹除 | `EV_NOT_STARTS_WITH_HEAD []`（86 行 `ev` 全部以 HEAD 原 `ev` 为精确前缀） |
| 每行确有一次追加 | `EV_IDENTICAL_TO_HEAD []` |
| 无重复后缀 | `SUFFIX_CLAUSE_DIST {1: 86}`、`NOT_1 []` |
| notes 守恒 | `HEAD_NOTES_IS_PREFIX True`（19→23，M4 未新增 note） |
| 未污染其他行 | `NON_M4_ROWS_WITH_M4_MARKERS []`；`229 非M4 行含 M4 后缀子句 0`；M4 证据文件名只落在 §2 的 62 行 |
| 其余字段无误伤 | `ID_DIFFS 0`、`未实现_plan误翻 0`、`已实现带depends []`、`LOC_TRANSCRIPTION_BAD 0` |
| 过程脚本实存 | `/d/tmp/m4-fillback.cjs`(07:22)、`m4-fillback-fix.cjs`(07:24)、`m4-fillback-verify.cjs`(07:26)，mtime 与「回填→修复→复核」流水线顺序一致，三件均未入仓 |
| 无隐藏版本 | `git log --oneline -- artifacts/B04/fill.json` 仅 `3d4b107 B03 主干补录…` 一个提交，无「先提交一版再覆盖」 |

结论：错误写入（重复后缀）确曾发生、已在报告 §⑤ 如实披露、已被归一修正；被抹去的是**错误写入本身**，不是任何合法证据——原件坐标逐行保留、证据只增不改，`ev` 恰含一次后缀。不存在「把一次错误写入悄悄抹掉」。

## 7. 五项最高要求逐条表态

1. **功能完整 — 成立**。86 行逐行落账：39 已实现行带 §2 的真实 `文件:行`＋逐字用例名（可运行证据在 `m4-node.txt`/`m4-e2e.txt`，r2 PASS/0 锁定）；47 未实现行逐条带缺口与 §5 去向（43 行结构化 `depends`、4 跟随行文字去向），无行丢失、无行无归属，不丢 seq 覆盖。勾选表逐行判终态按最高要求 1 第二段留待 B00—B12 全部施工完成后一次性执行，本轮不提前判终态、不越权改判交付物。
2. **模块化 — 成立**。本轮只改 `artifacts/B04/fill.json` 与机械投影 `rule-table.md`；`src/`、`tests/` 一行未动（`SRC_TESTS_NEWER_THAN_R2_COUNT 0`）；`SIZE_GT_20000_COUNT 0`；`fill.json` 为 JSON 账目文件，不在 `pre-commit` 的 20 KB 代码扩展名清单内，且不在 `src`/`tests` 机检目录内。
3. **禁止补丁套补丁 — 成立**。判定只活在 `fill.json` 行级字段，`rule-table.md` 为其机械重生成投影，无第二处手工判定集；未新建任何修补文件入仓（scratch 在仓库外 `D:/tmp`）；双跑修复是账目自身归一到「原始＋一次后缀」，不是产品代码上的覆写链/旁路/兼容层/后置修缮基线。
4. **禁止给不存在的东西加判定、校验 — 成立**。47 行保持「未实现」而非「待依赖」（`(b)` 无生产调用链不得写待依赖）；`depends` 只收 §5 已给出的去向，未新增未猜；24 行无独立用例如实登记「本批无该行独立用例（§5 欠账登记，不造空测）」，未借邻近用例名冒充覆盖；39 已实现行不设 depends；3 待依赖行沿用既有 PASS 判例未新造。
5. **必须留下良好的修改空间 — 成立**。`ev` 只追加不删改（原件坐标 `G_CURRENT_EFFECTIVE_CLEAN.json:…` 逐行保留）、`id` 全 315 行守恒、`notes` 前缀守恒；同一事实单一表示——状态只在 `status`、依赖只在 `depends`（＋`ev` 去向短语）、半区落点只在 `loc`、判定投影只在 `rule-table.md`。后续 M4 续办补齐点名 e2e 后改判只需动对应行 `status`/`ev`，无其他处需同步。

## 8. 观察项（非阻断）

- **O1** 派单 §1/D 的「3 行新增 `depends`」与实际数字不符：实测 `status="待依赖"` 3 行（277/625/1092，M1/M3 既有、本轮未动），M4 回填新增 `depends` **43 行**（均 `status="未实现"`），全表 `depends` 60 行。两种口径均已逐条核且均符合 §5/§6.1（见 §4）。按派单 §4 判据为 §2/§5 ＋规则原件，不以派单自述数字为准，故非阻断；建议后续派单/报告统一「3 行待依赖（既有）」与「43 行归属 depends」的措辞，避免把两种口径混称。
- **O2** `m4-fillback.md:25` 自述「39 行中 37 行原 plan 以『判未实现』收尾已翻，299/301 两行 plan 本无判语后缀、未动」与实测不符：实测 **38 行翻判、299 一行原无判语且未动**；301 属 47 未实现行（§2 L126），本就不应翻判，其 plan 实测未动且判定正确。属报告散文笔误，账目数据无误，非阻断。
- **O3** `depends` 记法 `@M4` / `@B05/B06` 是 §5「@B04/M4 续办」「@B05/B06 组合根接线」的既有缩记，`loc`/`ev` 去向短语亦为缩记＋「§5 第 N 组」组号指回，非 §5 整句逐字复制。报告 §③ 已披露，`m3-fillback-first-review-r1.md` O3 已判非阻断，本轮沿用同一口径。
- **O4** D 节「指向是否在 §5 逐字出现」按字面严格解释不成立（`@M4` 非 §5 整句逐字）；但 43 行 depends 全部挂在 `status="未实现"` 行、仅作归属指针，不触发 §6.1:211 待依赖格式要求，去向本身无自创且全部可追到 §5 四组。按 §4 基线与既有判例判非阻断。
- **O5** `notes` 为 23 元素**列表**（派单称「23 键」），HEAD 19 条为当前前 19 条逐字前缀，M4 未新增 note。措辞差异，非阻断。
- **O6** `ev` 内 24 处规则原件坐标锚（`G_CURRENT_EFFECTIVE_CLEAN.json` / `S_CURRENT.json` / `UI_CHOICES_EFFECTIVE.json` / `BATCH_PLAN.md`）不是 src/tests 产品落点，数字为原件行号/index，不参与「`文件:行` 存在且符号相符」的产品落点判定；已逐一确认文件实存、行号在范围内、且全部来自 HEAD 原 `ev`（只增不改）。非阻断。
- **O7** 3 处 `tests/**` 精确子串未命中（`MP07=C` / `失败/恢复各一顶层条目` / 「…」缩略用例名）已逐条定性为 HEAD `ev` 后发登记原文或 §2 缩略写法，非回填新造；缩略用例名的真实用例名前缀在 tests 内命中。非阻断。
- **O8** `m4-report.md:272`「`historyAfterPageChange()` 仅在单测名中出现」与 `TaskHistory.vue:106` 生产调用不符（r2 O1 已登记）。本轮回填未改该陈述，属存量观察、不属本轮新增字节，不在本轮重开。
- **O9** r2 观察中的 SUP-07/12 翻页模拟、SUP-03 路径偏差、`36/39 passed` 与派单「46 passed」口径差等，均为施工侧存量观察，不属本轮记账出口审核对象，本轮未重开。

## 9. 本轮实跑命令与输出索引（只读）

```
python（stdin）：fill 结构 → TOTAL_ROWS 315 / STATUS_DIST {'已实现':98,'未实现':214,'待依赖':3} / NOTES list 23
python（stdin）：§2 解析 → SEC2_ROWS 86 / DIST {'已实现':39,'未实现':47} / MISSING_IN_FILL [] / 派单SEQ==SEC2 True SYMDIFF []
python（stdin）：A/B/D/E → STATUS_MISMATCH [] / M4_ROWS_STATUS_待依赖 [] / DEPENDS_TOTAL 60 BY_STATUS {'未实现':57,'待依赖':3}
                          SEC5_GROUP_SIZES {'1':25,'2':16,'3':2,'4':4} SUM 47 / DEPENDS_VS_SEC5_MISMATCH []
                          EV_NOT_STARTS_WITH_HEAD [] / EV_IDENTICAL_TO_HEAD [] / SUFFIX_CLAUSE_DIST {1:86} NOT_1 []
                          HEAD_NOTES_IS_PREFIX True / NON_M4_ROWS_WITH_M4_MARKERS [] / ID_DIFFS 0
python（stdin）：C 抽样 23 行 → LOC_TOKENS_CHECKED 96 RESOLVED 72 / LOC_SYMBOLS_CHECKED 64 NOT_IN_SRC_TESTS 0
                          SUFFIX_CASE_NAMES_NOT_IN_§2 0 / §2用例名_NOT_IN_SUFFIX 0 / LOC_TRANSCRIPTION_BAD 0
                          未实现 47 半区 23 无独立用例 24 OVERLAP set() UNCLASSIFIED set()
python（stdin）：锚点实存 → _intake/extracted/R275_D018/02_现行规则原件_已修正/{G_CURRENT_EFFECTIVE_CLEAN.json,S_CURRENT.json,UI_CHOICES_EFFECTIVE.json}
                          LINES 4998 / 1 / 246；ledger/BATCH_PLAN.md 存在（255 行）
python（stdin）：隔离 → 全表 ev 含 m4-node.txt/m4-e2e.txt 62 行，全部在 §2，非 §2 []；229 非 M4 行含 M4 后缀 0
python（stdin）：统计 → 非 M4 229 行 {'已实现':59,'未实现':167,'待依赖':3}
node tools/verify-batch-table.mjs B04 → PASS T1—T7 / 统计：已实现 98 / 未实现 214 / 待依赖 3 / PASS BATCH-TABLE B04
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=788（ZERO_READER 0）
grep -l writeFileSync|appendFileSync|mkdirSync tools/verify-*.mjs → NO_WRITE_OPS_IN_VERIFIERS
git diff --stat HEAD -- src tests → 22 文件累积差（早于 r2）；git status --porcelain -- src tests | wc -l → 52
git log --oneline -- artifacts/B04/fill.json → 3d4b107（唯一提交）
python（stdin）：mtime → R2_REPORT_MTIME 2026-11-12 07:14:56 / SRC_TESTS_NEWER_THAN_R2_COUNT 0
                  ARTIFACTS_NEWER_THAN_R2 → rule-table.md 07:24:46 / fill.json 07:26:11 / m4-fillback.md 07:27:43
python（stdin）：SIZE_GT_20000_COUNT 0
ls /d/tmp/m4-fillback*.cjs → m4-fillback.cjs(07:22) / -fix.cjs(07:24) / -verify.cjs(07:26)
```

## 10. 审核范围与已读文件

- 审核对象：`artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`、`artifacts/B04/m4-fillback.md`（全文六节）。
- 权威基线：`artifacts/B04/m4-report.md` §2（L69—162）／§5（L259—279）；`artifacts/B04/m4-first-review-r2.md`（PASS/0）；`ledger/BATCH_PLAN.md` §6.1（L200—255）；`artifacts/B04/construction-plan.md` §10.4；`artifacts/B04/rule-table.md:99`（seq 272 原文）。
- 先例：`artifacts/B04/m1-fillback-first-review-r1.md`、`m2-fillback-first-review-r1.md`、`m3-fillback-first-review-r1.md`（B3 节 L58—67、O3、L175—182）。
- 过程脚本（只读）：`/d/tmp/m4-fillback.cjs`、`m4-fillback-fix.cjs`、`m4-fillback-verify.cjs`。
- 规则原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/{G_CURRENT_EFFECTIVE_CLEAN.json,S_CURRENT.json,UI_CHOICES_EFFECTIVE.json}`（仅核存在与行数，未据以重判）。
- 未读取：tag `pre-redo-2026-11-03`、旧工程、旧补丁链（按 §3 禁止）。

---

阻断 0；A—E 五节均 PASS；「双跑误追加」自报如实、无静默擦除；五项最高要求逐条成立。**FINAL: PASS/0**。本报告只判记账出口回填，不构成 B04 收口、不构成功能已实现的终态判定。
