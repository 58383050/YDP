All verification complete. Here is the r10 一审 conclusion (read-only; 主控 请落盘为 `artifacts/B03/fillback-first-review-r10.md`).

---

**PASS**

判据 = 项目最高要求（五项原文照抄，缺一不可）：**1 功能完整／2 模块化／3 禁止补丁套补丁／4 禁止给不存在的东西加判定、校验／5 必须留下良好的修改空间**。全程只读，未改任何文件、未装依赖、未跑 Playwright；不采信 r10 报告自述，下列数字均为本轮实跑（四支校验 + `node --test` 自跑）。本轮重算哈希（12hex）：`fill.json 7209c09a040a` ｜ `rule-table.md 9e36fc2915e8` ｜ `归类表 f0d43250712b` ｜ `CSV 4b072ea2c16c` ｜ `r9 fix 报告 0f5d4f469185` ｜ `keyword-scan a490e9aa9ee4` ｜ `r10 报告 165cf1d43255`。

## 一、r9 四条阻断逐条闭合表

| # | 原文／判据条款（r9 阻断） | r10 修法 | 我的实核值 | 判定 |
|---|---|---|---|---|
| **1 · B7** | G-CAND-14 逐字「维持旧版单次输入一位画师的**主页/作品URL**或编号…入库的既有能力」；§6.1 (乙) 正向行为须本批有生产调用链；三列登记须与 `BATCH_PLAN.csv` 一致 | seq10 改判 `待依赖 @B02`；三列改「源 seq 10｜目标 seq 144（G-CAND-151，**归属批 B03**）｜最终验收证据所在批 B02」；CSV `G-CAND-14` 撤勾；`fillback-fix-report-r9.md:35` 单点更正 | seq10 `status=待依赖`、`depends=[B02]`、ev 含「源 seq 10｜目标 seq 144」「归属批 B03」「最终验收证据所在批 B02」；`BATCH_PLAN.csv`：seq3=B03、seq10=B03、seq144=B03 → **登记与归属一致**（r9 矛盾消除）；CSV 555 行中 `G-CAND-14` 状态 `未设计/未实现/未验收`、三列全非空、r9/B7 残留字样 **0**；`r9.md:35` 更正文本实际在册（含「r10 更正 per 一审 r9 阻断 1」） | **✓ 闭合** |
| **2 · B8/D（seq169）** | §6.1 (乙)「只有规格函数+单测而无生产调用方，不算 (乙) 成立」；L217 (b) 不成立时不得写「待依赖」、只能「未实现」；须与同族 167/168/171 同口径 | seq169 改判 `未实现`，ev 记 0 调用方证明 + 三列 源169｜目标614/616｜B04 | seq169 `status=未实现`、`depends=None`；167/168/171 全 `未实现`、同措辞 → **口径统一**（r9「同族两套适用」消除）；`src/` 内 `runProbe`/`deliverResult`/`checkArchivedAccounts`/`health.runner` 生产消费方 **0**（`main.js:79` 仅用 `health.repo`；`account-health/routes.js:12` 构造 runner、`:23` 仅解构 `{repo,clock,publish}` 丢弃） | **✓ 闭合** |
| **3 · B9** | 归类表 122/196 引文截断、196 行尾句 5 种模板无逐行差异、43 条已实现 carrier 23 注释行+2 空行+仅 6 符号行、146/147 ev 仍 r8 原文、537/556/577 误判甲（L75「D 已实现行 ev 必须能看出判据支」失效） | 归类表重写 10 列；89 处 loc/ev 修正；146/147 改 (乙) 生产链并删注记豁免句；537/556/577 → 乙 | 引文 **196/196 逐字**（`QUOTE_NONVERBATIM 0`）、`quote_sha256` **196/196 重算正确**、每行 `carrier`/`depends_or_target` 各异（模板化尾句消除）；196 行 loc `文件:行` 全量解析＝**符号行 126 + 其他代码行 52 + 注释行 0 + 空行 0 + 越界 0**（r9 注释/空行缺陷清零）；537/556/577 归类表全 `乙`/`chain`，carrier 指 `binding.js:84 writeBinding`、`binding.js:271 applyAccountChange`、`scanner.js:66 function scan` 实符号；146/147 ev 含 `(乙)`/`生产链`/`判据 D`，注记豁免句已删。**carrier 1:1**：56 chain 行 `carrier_expect` 共 121 个 token，全数在 `src/`（73 文件）命中真实源码符号、**0 伪造**、0 行 `—`；11 行反证抽查实测 `文件:行` 均落在这些符号行 | **✓ 闭合** |
| **4 · O4** | 报告 §2 的 21 个关键词命中数 16 个与所附命令实算不符；扫描范围声明「rules.jsonl 逐字」与 `_r6_exhaust.json` 不一致 | 重写 `fillback-keyword-scan.txt`：声明源为 `_r6_exhaust.json rows[].rule`、196 行、21 关键词、逐词列出完整 seq 集、附拼接 SHA256 | **21/21 命中数逐字复算一致**（不新增21、不增加7、不移动0、不猜测2、不改写2、不得82、维持9、保留83、继续有效12、不实施1、不修改11、不做2、不直接1、不允许11、仅记录0、只记录3、不启动2、禁止22、不执行2、不覆盖6、不写0）；trailer `fb25d7e3e7d68c8c…` = `"\n".join(rows[].rule)` SHA256 实测一致；扫描范围声明与实际相符 | **✓ 闭合** |

## 二、反证抽查表（11 行，含 4 甲 / 7 乙 / 2 行 loc 曾被 r9 点名为注释·空行）

| seq | id | 判据支 | loc 实核（`src/` 真实承载符号行） | ev 判据支可回查性 | 判定 |
|---|---|---|---|---|---|
| 11 | G-CAND-15 | 甲 | `migrations/001_identity.sql:2 CREATE TABLE artist (` ✅ | ⚠ 无字面分支词（schema-negative.test.js:43「均无…可写字段」可辨甲；归类表 `甲/absence`） | loc 成立／ev 见观察 1 |
| 45 | G-CAND-50 | 甲 | grep 0 命中 + `SourceButtons.vue:46-53` 三项菜单（r9「仅两项」已修）+ `library/routes.js:38` 非根目录入口 ✅ | ✅ 显式 `(甲)`/`缺席`/`判据 D` | **成立** |
| 63 | G-CAND-69 | 甲 | `library/removal.js:7 export function createRemoval({...})` ✅ | ⚠ 无 `(甲)` 标签（ev 正文「否定型义务＋保留条款」；归类表 `甲/absence`） | loc 成立／ev 见观察 1 |
| 573 | GM-064 | 甲 | `library/routes.js:49 handler: ... scanner.scan()` + `library/scanner.js:66 function scan()` ✅ | ⚠ 无 `(甲)` 标签（归类表 `甲`；`carrier` 链） | loc 成立／ev 见观察 1 |
| 174 | G-CAND-182 | 乙 | `SourceButtons.vue:64 const FAULT = AB.fault.main; // #A54438` + `tokens.json:24 "main": "#A54438"` ✅ | ⚠ 无字面分支词（归类表 `乙/chain`；e2e 用例） | loc 成立／ev 见观察 1 |
| 537 | GM-001 | 乙 | `identity/routes.js:45 writeBinding(` + `binding.js:84 export function writeBinding(repo,input){` + `conflicts.js:5 export function detectConflicts(repo,key){` ✅（**r9 点名的 `binding.js:103` 注释行定位已修**） | ⚠ 无字面分支词（归类表 `乙/chain`） | **loc 缺陷已修／ev 见观察 1** |
| 146 | G-CAND-153 | 乙 | `probe-plan.js:18 export function stageIntervalMs(stage){` ← `human-actions.js:16 plan: initialPlan(nowMs)` ← `account-health/routes.js:39 const result = commitAction(...)` ✅ 生产链实测存在 | ✅ 显式 `(乙)`/`生产链`/`判据 D` | **成立** |
| 147 | G-CAND-154 | 乙 | 同 146 ✅ | ✅ 显式 `(乙)`/`生产链`/`判据 D` | **成立** |
| 556 | GM-213 | 乙 | `identity/routes.js:56 handler: ... applyAccountChange(...)` + `binding.js:271 export function applyAccountChange(...)` + `names.js:42 export function renamePlatformAccount(...)` ✅ | ⚠ 无字面分支词（归类表 `乙/chain`） | loc 成立／ev 见观察 1 |
| 577 | GM-143 | 乙 | `library/routes.js:49 ...` + `library/scanner.js:66 function scan() {`（:67-76 `!pathAvailable → frozen`，不触发批量删除）✅ | ⚠ 无字面分支词（归类表 `乙/chain`） | loc 成立／ev 见观察 1 |
| 154 | G-CAND-161 | 乙 | `human-actions.js:16 plan: initialPlan(nowMs),` + `account-health/routes.js:39 const result = commitAction(...)` ✅ | ⚠ 无字面分支词（归类表 `乙/chain`） | loc 成立／ev 见观察 1 |

**结论**：11/11 的 `loc` `文件:行` 全部落在真实承载符号行，r9「23 注释行／2 空行」缺陷清零；`537/556/577` 更正为乙且 carrier 指实符号。判据支在 45/146/147 由 ev 字面显式给出，其余 8 行由 `归类表.obligation_type`（196 行齐全）＋`carrier_kind`＋`carrier` 链＋`loc` 符号行可机械回查（见观察项 1）。

## 三、派生一致性与哈希表

**统计三元组（缺一即阻断的口径）**：`fill.json`：已实现 **41** / 待依赖 **21** / 未实现 **134** = **196**（notes 28）。

| 派生处 | 实核 | 同值 |
|---|---|---|
| `rule-table.md` | escape-aware 解析得 196 数据行，状态分布 `{待依赖 21, 已实现 41, 未实现 134}`=196；与 fill 逐 seq 比对 **0 不符 / 0 缺行** | ✓ |
| `归类表` | 196 行，seq 集合与 fill 完全一致（`CLS_ONLY=[]`、`FILL_ONLY=[]`）；`status_now ≠ fill` **0** | ✓ |
| `CSV 勾选` | 555 行三列 **0 空缺**；勾选 **26** = 24 G-CAND 已实现 + 2 后发；双向 0 不符（已实现↔勾选各 24，待依赖勾选 0） | ✓ |
| depends 合法性 | 非待依赖带 `depends` **0**；待依赖缺 `depends` **0**；`depends` 含 `B03` **0**；21 条批次为 B02/B04/B05/B06/B07/B08/B12 | ✓ |

> **上版「rule-table 193/39/20/134」是我解析器的缺陷，非候选缺陷**：3 行（seq 10/45/63）单元格内含转义 `\|`，我旧版按裸 `|` 切分把它们当成 ≠10 列丢弃，恰好丢了 2 已实现 + 1 待依赖。用转义感知解析器重算后 196/41/21/134 与 fill 全等。本轮已更正，不计入候选。

**哈希表（本轮重算 12hex，与 r10 §6 比对）**

| 文件 | 重算 | r10 报告值 | 一致 |
|---|---|---|---|
| `artifacts/B03/fill.json` | `7209c09a040a` | `7209c09a040a2a5d…` | ✓ |
| `artifacts/B03/rule-table.md` | `9e36fc2915e8` | `9e36fc2915e8cf9a…` | ✓ |
| `artifacts/B03/fillback-196-classification.csv` | `f0d43250712b` | `f0d43250712bf987…` | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `4b072ea2c16c` | `4b072ea2c16cd917…` | ✓ |
| `artifacts/B03/fillback-fix-report-r9.md`（单点更正过） | `0f5d4f469185` | `0f5d4f469185e18e…` | ✓（`:35` 更正在册） |
| `artifacts/B03/fillback-keyword-scan.txt` | `a490e9aa9ee4` | `a490e9aa9ee4e9b5…` | ✓ |
| `artifacts/B03/fillback-fix-report-r10.md` | `165cf1d43255` | （报告未自列，作本轮基准） | — |

**6/6 与报告值一致，0 阻断。**

## 四、并发噪声清单（文件路径 + 归属 A/B）

按本轮特别要求，凡命中必写路径判归属；A/B = 并发噪声不计阻断，**落在账目四文件本身的才算阻断**。本轮 `verify-readers` / `node --test` 的所有失败/命中**无一落在** `artifacts/B03/*`、`artifacts/acceptance/*`、四份账目/派生文件——**账目域命中 0**。

| 组 | 归属 | 文件路径（`git status` 实测） |
|---|---|---|
| **A** = M4 归属/审核面（二审 r4 PASS） | 并发噪声 | `src/server/attribution/ownership.js`、`src/server/attribution/repository.js`、`src/web/review/`、`migrations/007_society_columns.sql`、`008_attribution_columns.sql`、`tests/{unit,integration}/attribution/`（均 `??` 未跟踪） |
| **B** = B02 施工进行中 | 并发噪声 | `src/server/platform/accounts/`、`src/server/platform/routes.js`、`src/server/platform/priority.js`、`src/server/platform/failure.js`、`src/server/platform/works/{availability,backfill,metadata,versions}.js`、`src/web/platform/`、`migrations/009_platform.sql`、`src/server/platform/{http-get,sessions}.js`（`M`）、`tests/{unit,integration}/platform/`、`tests/e2e/platform*`（均 `??`/`M`，`git ls-files` 确认 `priority.js`/`accounts/login.js`/`works/availability.js` 未跟踪） |
| 账目域 | — | **0 命中** |

- `verify-readers` 前段 FAIL 的 10–19 个 hit 全部落在 **B**（`platform/accounts/login.js:322 markInvalid` ZERO_READER、`verifyStored` TEST_ONLY；`platform/priority.js:92`；`platform/works/*.js`）与 **A**（`attribution/ownership.js:79/95/115/119/121/169/193`、`attribution/repository.js:72` TEST_ONLY）；账目四文件 0。
- **不稳定性本身证明是并发写入**：我 0 编辑，两次运行间隔数分钟，hit 从 17→10→本轮 `PASS keys=490`；`node --test` 396/396→432/432（B/A 边写边加测试）。按用户裁定逐路径判 A/B，均属并发噪声。

## 五、四支校验末行 + 测试末行（本轮自跑，贴原文末行）

```
node tools/verify-batch-plan.mjs      → PASS V1–V7                                       EXIT=0
node tools/verify-schedule.mjs        → PASS S5 批次表与项数 / PASS S6 后发需求对应 — 19 条
                                        PASS SCHEDULE（55 项 / 1120 条 / 后发 19）     EXIT=0
node tools/verify-batch-table.mjs B03 → PASS T7 fill 行对齐 — 已填行 id 全部对齐
                                        统计：待依赖 21 / 已实现 41 / 未实现 134
                                        PASS BATCH-TABLE B03                           EXIT=0
node tools/verify-readers.mjs         → 判定：ZERO_READER 0 / TEST_ONLY 66 / 通过 490
                                        PASS ZERO-READER keys=490                      EXIT=0
                                        （本轮前段另测 FAIL hits=10–19，全在 A/B，见 §四）
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
                                      → ℹ tests 432 / pass 432 / fail 0 / duration_ms 6455.7
                                                                                        EXIT=0
                                        （本轮前段另测 396 / 396 / 0）
```

## 六、观察项（不计阻断）

1. **37/41 已实现行 `ev` 无字面 D 分支标记**（`(甲)/(乙)/缺席可证/生产链/判据 D` 全无；仅 45/146/147 及 169 族显式）。L220「`ev` 必须能看出走的是哪一支」按字面严格读未逐行满足；但分支实际完整记在 `归类表.obligation_type`（196 行齐全）+ `carrier_kind` + `carrier` 链 + `loc` 符号行，可机械回查。该状态 r7–r9 已存在、非 r10 新引入，r9 阻断 3 的「ev 判据支失效」特指 537/556/577 甲/乙误分（现已修），且不在本轮 B9 四项判据内 → **建议后续批次统一补字面标记，不回退本轮**。
2. **归类表 `depends_or_target` 在 21 待依赖行把 `depends=[…]；三条件：…` 重复 2–3 次**并附 `§6.1 三条件：<原文>`（seq 3/10/587 等，属生成串接瑕疵，单格内同一事实多处表示，触最高要求 5 字面）。但属派生报表列，`fill.json` 单一权威 `depends` 数组干净、不影响判定与派生同值 → 整改建议，不阻断。
3. **`carrier_expect` 计数口径**：56 chain 行 121 个 token 全数解析到真实源码符号（本轮全量核，0 伪造）；5 `absence` + 45 `none` 行 carrier 仍含 `文件:行`（缺席证明／规格符号在册）而 `carrier_expect='—'`，按「token 数 = ref 数」机械口径得 51 行不等；seq 584 第 4 个 ref 是显式标注「用例 `removal.test.js:141`」的测试路径，正确不计入承载符号。报告「逐行 1:1 配对断言」应理解为「chain 行 token↔承载符号 1:1」，非全表计数相等——实际配对成立。
4. **7 行 quote 不以句末标点收尾**（563、588–593），为原文句中从属子句的逐字截取，是「逐字」要求下的正确形态，非 r9 那种截断。
5. **r10 报告 §6/§8 自验数字不可复现**：报 `verify-readers hits=1`、`node --test 396/394/fail 2`；本轮实测 hits 10–19→0、测试 432/432/0（前段 396/396/0）。两处均落在 A/B 并发域，按裁定属并发噪声、非账目缺陷，但报告自述宜与实测对齐。
6. **CSV 归账时段**：CSV hash 自 r10 §0（`4b072ea2c16c…`）到 §6 未变、mtime `09:01:56` 早于 §0 `09:28:39`，说明 `G-CAND-14/177` 撤勾在 r10 开工前已落字节；报告 §1 归给本轮，属时段归账偏差，字节本身正确、B7 闭合按现值实核成立。
7. **归类表 CSV 带 UTF-8 BOM**（表头 `\ufeffseq`），需 `utf-8-sig` 读取，不影响值。
8. **我上版解析缺陷**（§三注）已更正为 196/41/21/134，非候选缺陷，留痕以免后续会话误引。

## 七、五项表态（逐条）

| # | 最高要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | **功能完整** | **成立** | 四条阻断逐条闭合；勾选表 26 行三列齐全、24 G-CAND 双向 0 不符；派生四处同值（41/21/134）；O4 21/21 可复算 + trailer SHA 同源；carrier 121 token 全实符号 |
| 2 | **模块化** | **成立（本轮不受影响）** | 本轮为账目/派生文件审核，未改产品代码；领域可脱离 UI 的 `node --test` 432/432 绿（含 A/B 并发新增），依赖单向未被本轮改动触碰 |
| 3 | **禁止补丁套补丁** | **成立** | 无新建修补文件落产品职责；`r9.md:35` 为授权单点更正；seq10/169 为改判而非覆写旁路；146/147 ev 改回 (乙) 根因、非另起兼容层；151 族未被重复实现 |
| 4 | **禁止给不存在的东西加判定、校验** | **成立** | seq169 及 151 族按 §6.1 (b) 不成立维持 `未实现` 且未写 `depends`；`probe-runner` 0 生产消费方未被判已实现；`verify-readers` 账目四文件 0 hit、无无调用方公开面新增 |
| 5 | **必须留下良好的修改空间** | **基本成立** | `fill.json` 单一权威、状态/loc/ev 一处定义，一个小改动不牵涉多处；观察项 2 的归类表单格重复表示属派生报表生成瑕疵、不牵动产品结构，列为后续整改而非本轮阻断 |

**结论**：r9 的 4 条阻断全部实质闭合，派生一致性与 6 份哈希全数可复算、可回查，四支校验 3 PASS + `verify-readers` 本轮 PASS（前段 FAIL 全属 A/B 并发噪声、账目域 0 命中），`node --test` 全绿。残留问题均为证据注记／派生报表呈现／并发噪声层面的观察项，不动摇判定正确性与收口判据 → **一审 PASS**，交主控落盘并循 §5 进入二审（候选字节变更须回一审）。

*（本轮只读：未写任何文件；本结论由主控持久化到 `artifacts/B03/fillback-first-review-r10.md`。）*