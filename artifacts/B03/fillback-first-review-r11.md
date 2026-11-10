All six 必核 items are now substantiated with fresh programmatic evidence. Writing the final r11 一审结论 below (read-only — 主控 落盘为 `artifacts/B03/fillback-first-review-r11.md`).

---

# B03 账目 r11 · 一审结论（锁定会话续办）

**判据 = 项目最高要求（五项原文照抄，缺一不可）**：① 功能完整（本批规则逐条落地且可验证、原始 grill 勾选表逐行勾满、实际证据三项齐全且可回查）；② 模块化（依赖单向、职责分层、领域可脱离 UI 测试）；③ 禁止补丁套补丁（同一业务规则只有一个权威实现，不覆写/旁路/兼容层/后置修缮）；④ 禁止给不存在的东西加判定、校验（不放无调用方公开面、不重复校验上层不变量、不写不可达分支、不为「以后可能」写回退）；⑤ 必须留下良好的修改空间（小改动不牵涉太多更改、同一事实不多处重复表示）。

本轮对象：二审 r6 唯一阻断（`fillback-second-review-r6.md`，FAIL/1 阻断 B9-r6-1）的定点整改 r11。候选：`fill.json`、`rule-table.md`、`fillback-196-classification.csv`；报告：`fillback-fix-report-r11.md`。**全程只读**：未改文件、未装依赖、未跑 Playwright。结论限于本轮账目回填，不代表 B03 全批功能收口。

## PASS

二审 r6 唯一阻断已完整、最小、可回查地闭合；四支校验本轮全 PASS；所有测试/校验异常均归因于并发 B 组，账目四文件 0 失败。下列观察项不构成阻断。

---

## §1 两处 loc 实核表（自开源码逐行核）

| 项 | 旧值（r10） | 新值（r11） | 源码实际行内容 | 判定 |
|---|---|---|---|---|
| seq 10 主定位 | `identity/routes.js:24` | `identity/routes.js:31` | `:24` = `      method: 'POST',`、`:25` = `path: '/api/artists/:id/selection',` → **selection 端点**（二审阻断成立）；`:30` = `path: '/api/binding-candidates/:id/confirm',`；**`:31` = `handler: ({ params }) => confirmCandidate(repo, requireId(params)),`** | **改对**：`:31` 是 confirm handler 的语义承载符号行，非同文件任意行 |
| seq 10 同串入口枚举 | `人工入口仅 :24/:45 两条` | `人工入口仅 :31/:45 两条` | 同上行链；`:45` = `writeBinding(repo, {` | 改对（同一语义串同步） |
| seq 161 主定位 | `human-actions.js:12` | `human-actions.js:10` | `:7` = `export function decideAction(...)`；`:9` = `// 161 M03=C：…`（注释）；**`:10` = `if (record.state === 'disabled') return { noop: 'already_disabled' };`**（拦截分支本体）；`:12` = `      ...record,`（展开行） | **改对**：`:10` 是提前返回的拦截分支，重复停用时根本不执行 `:12` |
| `confirmCandidate` 定义行 | 执行方称 `binding.js:169` | — | **`src/server/identity/binding.js:169` = `export function confirmCandidate(repo, candidateId) {`**；`:168` 为注释 | **正确** |

两处新值与二审 r6 修正建议逐字一致（「`identity/routes.js:31 → binding.js:169`」「主定位改为 `human-actions.js:10`」）。seq161 的 `decideAction :7` 附注保留，双行号齐全。

## §2 最小改动 diff 证据（命令 + 结果）

**命令**（`python -B`，回退 §1 声明的 3 个唯一串 → 重算 SHA256 → 与 r10 基准比 → JSON 逐字段 diff）：
```
把 fill.json 当前字节的 3 个新串各替换为旧串；sha256(回退字节) 对比 r10；
再 json.loads 当前/回退，逐 (seq, field) 比较。
```
**结果**：
```
每个新串命中数：1 / 1 / 1（各唯一）
回退后 SHA256 = 7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558
r10  基准     = 7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558
MATCH = True（字节级完全复现 r10）
逐字段差异 = [('10','loc'), ('161','loc')]   n_diff = 2
seq10  非 loc 字段 depends/ev/id/plan/status 全等 = True（status=待依赖, depends=['B02']）
seq161 非 loc 字段 ev/id/plan/status        全等 = True（status=已实现, 无 depends 键）
notes equal = True
```
**归类表同法**（回退 5 个唯一串、各命中 1，文件为 UTF-8-BOM 需在回退字节前补 `\xEF\xBB\xBF`）：
```
reverted(+BOM) = f0d43250712bf98770d54d1a03f37c15d494fb50f542a94ccfa0e1d160cc9c6f
r10 基准       = f0d43250712bf98770d54d1a03f37c15d494fb50f542a94ccfa0e1d160cc9c6f
MATCH = True   （无 BOM 对照 = a1a62c280e41fdef…，证实 BOM 处理正确）
```
**结论**：`fill.json` 与归类表相对 r10 的唯一变化就是两处 `loc`（及同串枚举、carrier/carrier_expect 对应串）；`status`、`depends`、`plan`、`ev`、判据支标记、`notes` 零漂移。`rule-table.md` 由 `export-batch-table.mjs B03` 从新 fill 重生成、未手改。符合「改动范围最小」，不违反最高要求 ③（无覆写/旁路/兼容层）与 ⑤（单一权威表示）。

## §3 同类扫描 9 处逐条判定表

报告 §2 的 `grep -n "routes.js:24\|human-actions.js:12"` 命中 9 处是**改前计数**（在重建的 r10 字节上实跑恰为 9：fill L17/48/71/167/293 = 5、归类表 L3/7/24/41 = 4；当前字节仅剩 5 处保留），数值正确。逐条判定：

| # | 文件:行 | seq | 引用语义 | 判定 |
|---|---|---|---|---|
| 1 | fill.json:17 | 10 | confirm handler 定位 + 人工入口枚举 | **改** → `:31` / `:31/:45` ✓ |
| 2 | fill.json:48 | 45 | `identity/routes.js:24-56` 七端点枚举**区间** | **保留正当**：路由数组 `:23–:67` 共 7 端点，`:24` 是区间起点（首个端点 method 行），非承载点；同句已给 `:38 POST /api/library/root` 等具体端点，且带「缺席证明」「入口枚举」限定，不会被误读为承载定位 ✓ |
| 3 | fill.json:71 | 63 | 同上区间（ev 内，前置「identity 七端点枚举见」） | **保留正当**（同 #2，显式限定语）✓ |
| 4 | fill.json:167 | 144 | `account-health/routes.js:24` 处置端点 | **保留可接受**：实为 `const now = () => (clock ? clock() : Date.now());`，指「处置端点域」而非精确 handler；不同文件不同域，不属本阻断（见 O3） |
| 5 | fill.json:293 | 161 | 拦截分支定位 | **改** → `:10` ✓ |
| 6 | 归类表 seq10 | 10 | 同 #1 | **改** ✓ |
| 7 | 归类表 seq45 | 45 | 同 #2 区间 | **保留正当** ✓ |
| 8 | 归类表 seq144 | 144 | 同 #4 他文件 | **保留**（同 #4） |
| 9 | 归类表 seq161 | 161 | 同 #5 | **改** ✓ |

独立加强扫描（4 文件 regex `routes\.js:24|human-actions\.js:12`，并核 `confirmCandidate`/`already_disabled` 是否仍绑到 `:24`/`:12`）：**WRONG BIND 合计 = 0**。无任何语义载体仍指向错误行。

**「七端点枚举区间起点」是否会被误读成承载定位**：不会。三条区间引用（#2/#3/#7）均带「七端点枚举」「缺席证明/入口枚举」限定语，指向的是路由数组的**范围**，不是某个分支符号；与 seq10（把 `:24` 当作 `confirmCandidate` 的承载点，且错挂了 confirm 路径）性质不同。故保留正当，二审 r6 的阻断语义未被扩大适用。

## §4 carrier_expect 语义核对（独有性 + 拦阻能力）

归类表两行 `carrier_expect` 已改为语义字面量：`method` → `confirmCandidate(`（弃通用词）；`record` → `already_disabled`（弃通用词；执行方首改 `export function decideAction` 被 1:1 自检当场拦下并在报告 §1 如实登记，属自检按设计工作的证据，非掩盖）。

**独有性（`grep -rnc` 全 `src/`）**：
- `confirmCandidate(` = 恰 2 处：`identity/routes.js:31`（调用）+ `identity/binding.js:169`（定义）——两处都是该行载体，且作为两个独立 expect token 1:1 配对，无第三方误配。
- `already_disabled` = 2 处：`account-health/human-actions.js:10`（唯一代码承载）+ `src/web/artist-panel/SourceButtons.vue`（注释，非 carrier ref）。

**反证（旧通用口径放过、新语义口径拦住）**：

| 目标行 | 旧通用 token 是否命中 | 新语义 token 是否命中 |
|---|---|---|
| 错误行 `:24`（`method: 'POST'`） | 含 `method` = **True（放过）** | 含 `confirmCandidate(` = **False（拦住）** |
| 正确行 `:31` | — | 含 `confirmCandidate(` = True |
| 错误行 `:12`（`...record,`） | 含 `record` = **True（放过）** | 含 `already_disabled` = **False（拦住）** |
| 正确行 `:10` | — | 含 `already_disabled` = True |

**1:1 配对**（第 i 个 expect token 对第 i 个 `文件:行` 的实际源码行）：seq10 **6/6 OK**、seq161 **2/2 OK**；全量 **35/35 已实现 chain 行 0 miss**。新 expect 确为该行独有、能真正拦住「指错分支」。

## §5 派生一致性与哈希表

**派生一致（本轮实算）**：`fill`/`rule-table`/归类表 三份状态计数均为 **已实现 41 / 待依赖 21 / 未实现 134（=196）**；rule-table 用转义感知分隔器解析 196 数据行，id/status 行级 mismatch **0**；seq10 行（G-CAND-14，待依赖）loc 起首 `…identity/routes.js:31 POST /api/binding-candidates/:id/confirm ← binding.js:…`，seq161 行（G-CAND-168，已实现）loc 起首 `src/server/account-health/human-actions.js:10 already_disabled noop…`，与 fill 同值。

| 文件 | 本轮实算 SHA256 | r11 报告值 | 一致 |
|---|---|---|---|
| `fill.json` | `8ba5d6019b1f0c97126ebc1810a2032a1bf6b4c991711703d3e3d246521d378f` | 同 | ✓ |
| `rule-table.md` | `96bc788c1e4a986a2cfa3e38d1ebfe9aaef35a6793a400b54f6eab3a759d338c` | 同 | ✓ |
| `fillback-196-classification.csv` | `39a0b75794c278b208995f02e1ea8699c28c6ac35b9a84c1b1da7c78d72bd866` | 同 | ✓ |
| `G_需求到新实现_验收矩阵.csv` | `4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e` | 同改前（本轮未动） | ✓ |
| `fillback-keyword-scan.txt` | `a490e9aa9ee4e9b51c4d69c8fd2883401e7996ef03f9a3cb0be5b473f8a76bf1` | 未动 | ✓ |
| `fillback-fix-report-r11.md` | `c4371b42432af12feac19d40d7130d141c02c8f8ef55c40fa5146468399bfd8c` | — | 基准 |

拼接摘要 `fb25d7e3e7d68…` 可复算（`"\n".join(rows[].rule)`）；**`artifacts/acceptance/` CSV 本轮未改动**（哈希同 r10），符合派单必核 5 的授权范围。

## §6 四支校验末行（本轮实跑，只读）

```
node tools/verify-batch-plan.mjs       PASS V1–V7                                  exit=0
node tools/verify-schedule.mjs         PASS SCHEDULE（55 项 / 1120 条 / 后发 19）  exit=0
node tools/verify-batch-table.mjs B03  统计：待依赖 21 / 已实现 41 / 未实现 134
                                      PASS BATCH-TABLE B03                        exit=0
node tools/verify-readers.mjs         PASS ZERO-READER keys=519                   exit=0
```

**并发噪声归因**（按派单规则：给文件路径并判 A/B/账目，只有账目四文件本身才算阻断）：

| 现象 | 文件路径 | 归属 |
|---|---|---|
| `verify-readers` 本会话 6 次测量非确定：FAIL hits=17 → 10 → PASS keys=490 → FAIL hits=5 → **PASS keys=519** | TEST_ONLY 全在 `src/server/platform/works/{availability,backfill,metadata,versions}.js` | **B**（B02 施工中） |
| `node --test` 3 次运行均在 **437 行被环境硬截断**（无 summary、进程终止），✖ 集合非确定（3→2→3） | `tests/unit/platform/limits.test.js:68`（821(1)）、`tests/unit/platform/port-pool.test.js:49`（92(1)）、`:264`（93(1)） | **B** |
| 组 A（attribution）测试 | `tests/{unit,integration}/attribution/**` | 无失败 |
| 账目四文件 | 0 命中 | **账目 = 0 失败** |

引用账目文件的测试仅注释级（「判据回 02 原件与 fill.json 各行 plan」），非断言读账目内容。结论：无账目四文件引起的失败，不构成阻断。

## §7 观察项 + 五项表态

**观察项（均非阻断）**

- **O1（高优先级，交主控决断）— acceptance CSV 派生未同步**：CSV 本轮哈希不变（符合派单「确认未被改动」），但 `G-CAND-14` 实现位置仍为 `identity/routes.js:24/:45`（二审已定 `:24` 错）、`G-CAND-168` 为 `human-actions.js:9`（**注释行**，既非 `:10` 亦非 `:12`）、`G-CAND-151` 为 `routes.js:24` + `SourceButtons.vue:75`。这使 fill（`:31`/`:10`）与 CSV（`:24`/`:9`）在两处出现 r10 时不存在的新派生不一致；CSV 是最高要求 ① 的收口判据（三项齐全且可回查），最高要求 ⑤ 亦忌同一事实多处不同值。**但**：派单必核 5 明确把 CSV 范围限定为「确认未被本轮改动」；二审 r6 已按哈希/G 行（24/24）核过 CSV 且未列阻断；`G-CAND-14` 为「未设计/未实现/未验收」撤勾行、待依赖 @B02，属 B02 落地时再定稿的草稿值。故**不计 r11 阻断**，建议主控另发一笔 CSV 同步小任务（勿在本轮中途扩面，遵循 ③/⑤），于批次收口前清掉 `:24`/`:9`/`:75`。
- **O2 — 报告 §2 计数自述错误**：§2 结论写「其余 **4 处**保留（区间枚举 ×2、他文件端点 ×2）」，但其自身 9 行表实为 **5 保留**（区间 ×3：#2/#3/#7；他文件 ×2：#4/#8）+ 4 改（#1/#5/#6/#9），5+4=9。属自述算术/记账笔误；5 条保留的实质判定我已独立复核全部正当（§3），非内容缺陷。
- **O3 — seq 144 `account-health/routes.js:24`** 实际指向 `const now = () => …`，非 handler，定位不精确；他文件他域、r10 既有内容、不在本阻断范围，按派单未动。
- **O4 — 二审 r6 观察 1**（41 条已实现中 37 条 ev 缺字面分支标记）按派单未动；二审已裁定「非阻断、不要求为此回 r11 逐行补标签」，本轮沿用。
- **O5 — 并发噪声非确定性**（verify-readers 6 态、node --test 437 行截断）如实记录，不冒记为 A/B 代码缺陷、不伪称测试通过。

**五项表态**

1. **功能完整**：本轮账目回填验收**通过**——二审 r6 唯一阻断（seq10/seq161 承载定位）已逐行对源码闭合，两处 loc 指向语义承载符号，`carrier_expect` 换为可拦阻的语义字面量，派生表同步，统计 41/21/134 不变。O1 的 CSV 派生未同步属收口阶段须清的观察，不改变本轮 r11 判定。
2. **模块化**：本轮未动 `src/`、`tests/`、`ledger/`；未新增依赖倒置，领域承载分层不变；账目修订与产品实现解耦。
3. **禁止补丁套补丁**：3 个唯一串替换 + 派生表由工具重生成，无覆写、旁路、兼容层、后置修缮；程序化 diff 证明仅 2 处 `loc` 字段变化、字节级复现 r10 基准。
4. **禁止给不存在的东西加判定、校验**：`carrier_expect` 改的是**真实存在**的语义符号（`confirmCandidate(`/`already_disabled`），反证证明旧通用词放过错误行、新字面量拦住；未新增无调用方公开面、未对上层不变量重复校验、未写不可达分支或「以后可能」回退。报告 §1 如实登记 `export function decideAction` 被自检拦下的失败→修正过程。
5. **必须留下良好的修改空间**：承载定位这一事实只在 `fill.json` 一处权威表示、派生表由工具重生成；未复制 37 条分支标签（遵循二审 r6 观察 1 裁定、不制造同步维护点）；小改动未牵涉产品代码，改动面 = 2 行 loc + 同串枚举 + 对应派生字段。

**结论：PASS / 0 阻断。** 二审 r6 的 B9-r6-1 已闭合；一审观察 O1—O5 保留但不阻断，O1 建议主控另发 CSV 同步任务于批次收口前清理。

---

主控请将以上正文落盘为 `artifacts/B03/fillback-first-review-r11.md`（本会话只读，未写任何文件）。