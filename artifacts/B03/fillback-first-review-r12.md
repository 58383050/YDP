验证全部完成。以下为 r12 一审全文（只读复核，未改动任何文件；请主控落盘为 `artifacts/B03/fillback-first-review-r12.md`）。

---

FAIL / 2 阻断

判据 = 项目最高要求（五项原文照抄，缺一不可）：**1 功能完整**（本批规则逐条落地且可验证，不丢 seq 覆盖；原始 grill 勾选表工作副本 G 行逐行勾满，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4 与 G 行同为收口判据）；**2 模块化**（依赖单向，职责分层，领域可脱离 UI 测试）；**3 禁止补丁套补丁**（同一业务规则只有一个权威实现，不用覆写、旁路、兼容层）；**4 禁止给不存在的东西加判定、校验**；**5 必须留下良好的修改空间**（一个小改动不能牵涉太多更改，同一事实不得在多处重复表示）。审核对原件与代码；不采信整改报告自述；不以「上轮已 PASS」替代本轮复核；只读，不改任何文件、不跑写操作。

---

## §0 候选字节与状态三元组（门禁）

四文件实算 SHA256 + 字节数，与派单逐项比对：

| 文件 | 实算字节 | 实算 SHA256 | 派单 | 结果 |
|---|---:|---|---|---|
| `artifacts/B03/fill.json` | 261272 | `87EC9BF88A5B98DD1AFB6C6CD67C8A9AABFF0E345EC1403B9C0BE42D531674EF` | 同 | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 229014 | `729B07102B4143FA68557083765E9F47E37F5301835199301313C5A82D6A5EC8` | 同 | ✓ |
| `artifacts/B03/rule-table.md` | 431001 | `CAA7CF9AED618DCA3D5496B8237198476C22C1F89EE6F37F411B53A229F100B3` | 同 | ✓ |
| `artifacts/B03/fillback-196-classification.csv` | 95078 | `8437E96785937BFF56DA8127BC374DCD33A13387E9A0A85624A8EFEC89F55A21` | 同 | ✓ |

状态三元组 **41 已实现 / 21 待依赖 / 134 未实现 = 196 行**（`collections.Counter` 实算）；归类表 `status_now` 与 fill 逐行差异 **0**；带 `depends` 键 **21** 行且集合与「待依赖」完全相等，待依赖缺 depends `[]`、非待依赖误带 `[]`、depends 含 B03 `[]`。**状态未因整改变动 → 越界检测通过**。

**新增环境事实（影响 §2/§4/§6，须主控知悉）**：`git status --short` 显示工作区 **300 个改动文件（68 M / 232 ??）**，其中 `M src/server/main.js`、`M src/web/App.vue`、`M src/web/artist-panel/SourceButtons.vue`；`HEAD` 为 `fe85da8 2026-11-08 06:16:41 "G3 新建主干：根提交（R275 新工程 B03 收口态）"`。`src/server/main.js` 存在**三个版本**：HEAD 49 行（144 注释 `:38`、装配 `:39`）→ r12 基线约 99 行（`:78` 注释 / `:79` 装配，前轮实核态）→ 当前工作区 200 行（`:161` 注释 / `:162` 装配）。此为 B02 在建并发重写（下文 §6 归属）。四文件哈希未变，故本轮候选字节仍是 §0 固定对象。

---

## §1 seq144 的 loc 全链逐行实核（必核 1，上一轮阻断核心）

按派单 14 处锚点，`fill.json:167`（seq144 loc）逐行打开当前工作区源文件：

| # | 锚点 | 当前实际内容 | 账目声称 | 判定 |
|---:|---|---|---|---|
| 1 | `SourceButtons.vue:64` | `const FAULT = AB.fault.main;` | 标色 FAULT | ✓ |
| 2 | `SourceButtons.vue:132` | `mainColor(item) {` | mainColor 返回 | ✓ |
| 3 | `SourceButtons.vue:139` | `if (item.kind === 'homepage_fault') return AB.dark.faultBackground;` | 故障底色 | ✓ |
| 4 | `SourceButtons.vue:17` | `@contextmenu.prevent="openMenu(item)"` | 右键入口 | ✓ |
| 5 | `SourceButtons.vue:151` | `openMenu(item) {` | openMenu 定义 | ✓ |
| 6 | `SourceButtons.vue:46` | `…data-testid="account-menu-normal" …>正常</button>` | 菜单项「正常」 | ✓ |
| 7 | `SourceButtons.vue:47` | `…data-testid="account-menu-disable" …>停用</button>` | 菜单项「停用」 | ✓ |
| 8 | `SourceButtons.vue:164` | ``fetch(`/api/accounts/${this.menu.id}/action`, {`` | 提交 fetch | ✓ |
| 9 | `account-health/routes.js:28` | `method: 'POST',` | method | ✓ |
| 10 | `account-health/routes.js:29` | `path: '/api/accounts/:id/action',` | 端点 | ✓ |
| 11 | `account-health/routes.js:30` | `handler: ({ params, body }) => {` | handler | ✓ |
| 12 | `account-health/routes.js:39` | `const result = commitAction(record, action, {` | commitAction 调用 | ✓ |
| 13 | `account-health/human-actions.js:39` | `export function commitAction(record, action, { nowMs, hasOpenFault, save }) {` | 领域实现 | ✓ |
| 14 | `App.vue:10` | `<SourceButtons v-else :accounts="accounts" />` | 挂载 | ✓ |

**14/14 全部为真实承载符号，无一处空行／注释／时钟函数／别的页面挂载**。`account-health/routes.js:24`（`const now = () => (clock ? clock() : Date.now());` 时钟函数）与 `App.vue:9`（`<AccountPanel …>` 平台面）均已从 seq144 loc 清除。**必核 1 成立**。

---

## §2 B-1 其余项（必核 2 / 3 / 4）

**必核 2 — 归类表 seq144 与自检。** `fillback-196-classification.csv` seq144：`carrier_kind=chain`，`carrier_expect = AB.fault.main | openMenu | fetch( | /api/accounts/:id/action | commitAction(record | export function commitAction | <SourceButtons | createPanelRoutes`，refs 8 / expects 8，1:1 = True，`Date.now(` 与 `const now` 在 carrier/expect 中均为 **0**（已不再用时钟函数当处置入口）。逐项语义复算 **7/8 命中**：前 7 项全部命中；第 8 项 `src/server/main.js:79 expect=<createPanelRoutes>` 当前命中 **False**（当前 `:79` 为空行）——**该 1 项失配系 §0 所述 main.js 行号漂移，非归类表内容缺陷**（详见 §6 归属）。

归类表自检 `node D:/tmp/r10_check.mjs` 本轮实跑原始末行：

```
PASS 191 / FAIL 5
FAIL seq 144 [G-CAND-151] comment/empty line: src/server/main.js:79
FAIL seq 557 [GM-236]      comment/empty line: src/server/main.js:61
FAIL seq 569 [GM-025]      expect miss: src/server/main.js:75 lacks [createIdentityRoutes(] got: platformClients.set(source, client);
FAIL seq 585 [GM-251]      expect miss: src/server/main.js:75 lacks [createIdentityRoutes(] got: platformClients.set(source, client);
FAIL seq 586 [GM-252]      expect miss: src/server/main.js:75 lacks [createIdentityRoutes(] got: platformClients.set(source, client);
FAIL CLASSIFICATION (rows=196)
```
（EXIT=0，脚本末行报 FAIL）

**5 项 FAIL 全部指向 `src/server/main.js` 单一文件**。关键判据：归类表哈希 `8437E967…` 本轮未变，而同一哈希在前轮实跑为 `PASS 196 / FAIL 0` → 差异 100% 来自源文件被 B02 在建重写，**非账目四文件内容变化**。按 §3 并发噪声归属规则判为噪声，不计入 §7 阻断（归属表见 §6）；但「必核 2 须 PASS」在当前工作区字面未满足，特此如实登记，请主控在重基线后复跑。`verify-batch-table B03` 本轮 **PASS BATCH-TABLE B03**（见 §6）。

**必核 3 — CSV 四处定点（按 G-CAND 编号定位，状态列不得变动）：**

| G-CAND | 物理行 | 实现位置（已按当前判定改写） | 证据尾 | 状态列 |
|---|---:|---|---|---|
| G-CAND-14 | 11 | `identity/routes.js:31/:44-45 ← binding.js:169/:84` + 待依赖 @B02 | 甲型缺席可证 / 三列登记 | `未设计/未实现/未验收`（未动）✓ |
| G-CAND-151 | 145 | `SourceButtons.vue:64/:132-133/:17/:46-47/:164 ← App.vue:10；routes.js:28-30 → human-actions.js:39` | `fill.json 对应 seq status=待依赖（r7 改判）` | `未设计/未实现/未验收`（未动）✓ |
| G-CAND-153 | 147 | `probe-plan.js:18 ← initialPlan:40 ← decideAction:16 ← commitAction:39 ← routes.js:39` + 用例 3 例；末句「不修改或启动任何原始源码」为写作状态注记 | `覆盖 seq 146 已实现` | `已实现/已验收`（未动）✓ |
| G-CAND-154 | 148 | `stageIntervalMs …probe-plan.js:18 …` + 用例；末句「只记录需求，不实施调度器」为写作状态注记 | `覆盖 seq 147 已实现` | `已实现/已验收`（未动）✓ |

全表状态列分布实算：`未设计/未实现/未验收` **529** + `已实现/已验收` **26** = 555 数据行。**四处实现位置／证据已改、状态列一律未动 → 必核 3 成立**。

**必核 4 — 七端点更正。** 四账目文件内 `24-56` / `24–56` / `:42/:45/:53/:56` 命中均为 **0**；现存为 `identity/routes.js:24-66`（fill ×2、CSV ×1、rule-table ×2、归类表 ×1）与实测七行号 `:24/:29/:34/:42/:54/:59/:64`（fill/rule-table/归类表 各 ×1）。`identity/routes.js` 七端点当前逐行实测与账目一致（`:24/:25`、`:29/:30/:31`、`:34/:35`、`:42/:43/:44/:45`、`:54/:55`、`:59/:60/:61`、`:64/:65/:66`，`:68 ];`、`:69 }`）。广扫 `artifacts/B03` + `artifacts/acceptance` 命中 `24-56`/`:42/:45/:53/:56` **16 处，全部落在历史报告，逐条归属**：

| 文件 | 命中 | 性质 |
|---|---|---|
| `fillback-second-review-r7.md` | `24–56` ×3 | 二审 §9 观察 1（区间应至 :66 的原始叙述） |
| `fillback-fix-report-r8.md` / `-r9.md` / `-r11.md` | `24-56` 各 ×1 | 整改报告改前值引用 |
| `fillback-fix-report-r12.md` | `24-56` ×6、`:42/:45/:53/:56` ×3 | r12 自述改前值 + 扫描命令 |
| `fillback-first-review-r11.md` | `24-56` ×1 | 一审对照表改前值引用 |

均属「证据只增不改」的合法历史叙述，**无一处落在账目四文件本身 → 必核 4 成立**。

---

## §3 B-2 穷尽逐行（必核 5）

全 CSV 四句式独立扫描（本轮实跑）：

| 句式 | 命中行 | 判定 |
|---|---:|---|
| `调度器为原文显式排除` | **0** | 已清零 ✓（正向行为误用豁免句已改） |
| `按原文不做即满足` | **0** | 已清零 ✓ |
| `只记录需求，不实施调度器` | **1**（行 148 / G-CAND-154） | 「原文末句『只记录需求，不实施调度器』为写作状态注记，不豁免亦不阻断」=**引用式否定**，合法 ✓ |
| `fill.json 对应 seq status=未实现` | **4**（行 151/154/159/185） | **保留 4 行**，逐行核 fill 现状：`G-CAND-157→seq150`、`G-CAND-160→seq153`、`G-CAND-165→seq158`、`G-CAND-192→seq184` 全部 `status=未实现` → 与 fill 一致，**保留理由成立** ✓ |
| `fill.json 对应 seq status=待依赖` | **5**（行 145/146/167/173/174） | 改后值，与 r7 改判一致 ✓ |

「改 7 行」= 待依赖 5 行（145/146/167/173/174）+ 注记句式 2 行（147/148），证据尾均已为 `status=待依赖（r7 改判）` 或「注记不豁免亦不阻断」；「保留 4 行」如上逐行一致。**7 改 / 4 保留与 r12 自报一致，且 4 行保留均为否定型义务（甲）缺席可证表述，按必核 5「不得强改」→ 必核 5 成立**。

---

## §4 两处实测偏差（必核 6）

**偏差 1（CSV 行号错位 1）属实。** 按 G-CAND 编号定位：物理行 145 = G-CAND-151、147 = **G-CAND-153**、148 = **G-CAND-154**（行 146 = G-CAND-152）。派单所述「146=153、147=154」确有 1 行错位，r12 §0 更正正确。

**偏差 2（main.js:55-56 证伪）成立，但当前工作区行号已漂移。** 按派单打开 `src/server/main.js:74-82`：当前为 `platformClient` 函数体（`:74` `else client = createMoebooruClient(...)`、`:75` `platformClients.set(...)`、`:78` `}`、`:79` 空行），**不是** 144 注释／装配；144 注释现位于 `:161`，`...createPanelRoutes(...)` 装配现位于 `:162`（`:158` `...createIdentityRoutes(...)`）。r12 §0 的「注释 `:78` + 装配 `:79`」与 **r12 基线（约 99 行）一致**（前轮实核），与**当前工作区不一致**。三个版本里 `:55/:56` 均非「登记移交」（HEAD 无此行；r12 基线为 `publish: publishLoginFact,` / `dataDir: config.dataDir,`；当前为 `});` / `const ai = createAiGate(...)`）→ **r12 对「main.js:55-56 登记移交」的证伪结论本身成立**。

但证伪后 r12 **只改 loc、未改 ev**：`fill.json:169` 尾句仍为 `@B12 功能清单回扫（main.js:55-56 已登记移交）`，与同行 `:167` loc 的 `:78 注释 / :79 装配` 直接冲突 → 列为 §7 阻断 2。

---

## §5 派生表机械一致（必核 7）

按 `tools/export-batch-table.mjs` 算法（`esc`：`|`→`\|`、`\r?\n`→`<br>`；`cell` 空值→`（待填）`；表头／表尾 notes 逐字）在**内存**复刻，**未覆盖磁盘**：

```
rows=196  gen bytes=431001  disk bytes=431001  逐字节相等 = True
gen  sha= CAA7CF9AED618DCA3D5496B8237198476C22C1F89EE6F37F411B53A229F100B3
disk sha= CAA7CF9AED618DCA3D5496B8237198476C22C1F89EE6F37F411B53A229F100B3
```
→ **必核 7 成立**（本轮实算，非引用前轮结论）。

---

## §6 四支机检 + TEST_ONLY 逐路径归属（必核 8）

四支只读机检本轮实跑原始末行（EXIT 全 = 0）：

```
node tools/verify-batch-table.mjs B03 → PASS T6 fill 键集合 — 196 键全部命中 / PASS T7 fill 行对齐 / 统计：待依赖 21 / 已实现 41 / 未实现 134 / PASS BATCH-TABLE B03
node tools/verify-schedule.mjs        → PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-readers.mjs         → 判定：ZERO_READER 0 / TEST_ONLY 85 / 通过 445 ; PASS ZERO-READER keys=530
```

**ZERO_READER 0**（无零读者键，阻断项无）。TEST_ONLY 85 逐路径归属（本轮实跑，按 `src/` 路径分三批，合计 85 = 32+15+38）：

| 归属 | 条数 | 文件:条数 |
|---|---:|---|
| **B02 在建**（`src/server/platform/**`） | **32** | `adapters/registry.js`6、`works/availability.js`6、`port-pool.js`4、`priority.js`4、`network-health.js`3、`adapters/yandere.js`2、`works/metadata.js`2、`works/versions.js`2、`accounts/login.js`1、`adapters/danbooru.js`1、`adapters/pixiv.js`1 |
| **M4 已两审 PASS** | **15** | `attribution/ownership.js`11、`identity/societies.js`3、`attribution/repository.js`1 |
| **B03 既有** | **38** | `account-health/probe-plan.js`8、`identity/repository.js`5、`account-health/human-actions.js`4、`identity/binding.js`4、`account-health/probe-runner.js`3、`library/renamer.js`3、`account-health/repository.js`2、`artist-panel/query.js`2、`library/naming.js`2、`account-health/routes.js`1、`artist-panel/stream.js`1、`library/removal.js`1、`library/repair.js`1、`library/repository.js`1 |

**85/85 全部给出文件路径与批次归属，无一句「并发噪声」带过；无一条落在 B03 账目四文件本身。**

**并发噪声归属（§3 规则）**：`r10_check` 的 5 项 FAIL、归类表 seq144 第 8 ref 失配、`fill.json:167` loc 的 `:78/:79` 陈旧，三者**同源**，全部落在单一源文件 `src/server/main.js`（`git status` 标 `M`，含 `createAccountLogin`／`createPortPool`／`createCacheGovernor`／`createBackfill`／`platformClient` 等 B02 平台域在建代码，与 `artifacts/B02/build-progress.md` cn2 在建一致）。判据：归类表哈希 `8437E967…` 未变、前轮同哈希下 `r10_check` 为 `PASS 196/FAIL 0` → **账目内容未变，变的只是被 B02 重写的源行号**。故按 §3 判为 **B02 在建并发噪声，归属明确，不计入 §7 阻断**；但「必核 2 须 PASS」在当前工作区字面未满足、`main.js` 行号在账目多处重复表示的风险，须主控处理（§8 O1）。M4（370/370 已两审 PASS）与 B03 账目本身均无失败落点。

---

## §7 阻断清单

| 编号 | 文件:行 | 问题 | 必须怎么改 | 可复跑命令 |
|---|---|---|---|---|
| **B-1-r12-1** | `fill.json:6`（seq3 loc）、`fillback-196-classification.csv:2`（seq3 carrier/`carrier_expect`）、`rule-table.md:12`（派生）、`G_需求到新实现_验收矩阵.csv:4`（G-CAND-03）；另 CSV `:175`/`:176` | **同类承载定位漏改、B-1 未穷尽**：`App.vue:9` 实为 `<AccountPanel v-else-if="route.page === 'platform'" />`（平台面，非 SourceButtons 挂载；挂载在 `App.vue:10`），`SourceButtons.vue:75` 实为空行（`export default {` 在 `:76`）。r7 已就 seq144 判定这两个 token 为错锚，r12 修了 seq144 却漏改 seq3 四文件；归类表 seq3 以 `expect=<AccountPanel` **字面命中** `App.vue:9` 而自检 PASS，属「机械一致不豁免语义错误」（r7 §4/§8）。r12 §3 自报「扫描 1 命中 12 处→保留 0」的扫描面仅 `routes.js:24` 系列，未含 `App.vue:9`／`SourceButtons.vue:75` 系列，**自述穷尽不成立**；CSV `:175`/`:176`（G-CAND-182/183）仍指向空行 `:75` | fill seq3 loc → `SourceButtons.vue:76 export default ← App.vue:10 <SourceButtons`；归类表 seq3 carrier 同改、`carrier_expect` 第 2 项 `<AccountPanel` → `<SourceButtons`（复核 1:1）；CSV 行 4 `:75→:76`、`App.vue:9→:10`；CSV 行 175/176 的 `SourceButtons.vue:75` 逐一改为真实承载行；**全表扫该 token 系列一次扫净**；重生成 `rule-table.md`（只内存比对后由主控落盘） | `rg -n "App.vue:9\|SourceButtons.vue:75" artifacts/B03/fill.json artifacts/B03/rule-table.md artifacts/B03/fillback-196-classification.csv artifacts/acceptance/G_需求到新实现_验收矩阵.csv` → 0（仅可留 `fill.json:1473`／`rule-table.md:237` 的 r9 历史注记并逐条说明）；`node D:/tmp/r10_check.mjs` → 归类表 seq3 3/3 且语义正确；§5 内存复刻 → rule-table 逐字节相等 |
| **B-1-r12-2** | `fill.json:169`（seq144 ev 尾句）↔ 同行 `:167`（loc）；派生 `rule-table.md:34` | **同一事实一行两值、整改不彻底**：loc 为「装配 `src/server/main.js:79 createPanelRoutes`，登记 `:78` 注释移交 B12」，ev 尾句仍「@B12 功能清单回扫（`main.js:55-56 已登记移交`）」。r12 §0 已自证 `:55/:56` 被证伪（三版本均非登记移交）却只改 loc、未改 ev，留下被证伪锚点与自相矛盾 → 触最高要求 5「同一事实不得在多处重复表示」 | ev 尾句删去 `main.js:55-56`，改为与 loc **同一行号口径**；行号随主控对 `src/server/main.js` 的重基线统一（r12 基线 `:78/:79`；当前工作区 `:161` 注释 / `:162` 装配），不得一行两个值；重生成 `rule-table.md` | `rg -n "main.js:55-56\|55-56 已登记移交" artifacts/B03/fill.json artifacts/B03/rule-table.md artifacts/acceptance/G_需求到新实现_验收矩阵.csv` → 0；§5 内存复刻 → rule-table 逐字节相等 |

两项均落在 **B03 账目四文件本身**（fill.json／归类表／rule-table.md／验收 CSV），按 §3「落在 B03 账目四文件本身的，一律阻断」→ 阻断。两项均属「改定位与说明」，不涉状态列，**不构成越界**。

---

## §8 观察项（不阻断，交主控排期）

- **O1（须优先处置）：`src/server/main.js` 行号漂移 / 并发噪声。** 三版本：HEAD 49 行（`:38` 注释／`:39` 装配）→ r12 基线 ~99 行（`:78/:79`）→ 当前 200 行（`:161/:162`），`git status` 标 `M`，属 B02 在建。后果：`r10_check` 由 `PASS 196` 变 `FAIL 5`（全落 `src/server/main.js`）、归类表 seq144 第 8 ref 由 8/8 变 7/8、`fill.json:167` loc `:78/:79` 陈旧、派单「打开 `:74-82` 核」在当前工作区不再复现。**归类表哈希未变且前轮同哈希 PASS，证明非账目缺陷**，故不计阻断。建议 B02 稳定／提交后由主控统一对 `main.js` 行号重基线，并复跑 `r10_check`；这也暴露「行号在账目多处重复表示」的结构风险（触最高要求 5 的修改空间）。
- **O2**：归类表 seq144 `depends_or_target` 仍为 `depends=[B02,B12]` 三次重复拼接（r10 期缺陷，r12 §7 声明未授权未动）。
- **O3**：`fill.json` seq45 的 `SourceButtons.vue:46-53` 区间未逐行核（r12 §7 未决）。
- **O4**：CSV 行 145/146 含「r7 改判」等历史叙述（r12 §7 未决，属「证据只增不改」，合法）。
- **O5**：`fill.json:1473` / `rule-table.md:237` r9 注记「loc 修复：3/144 `SourceButtons.vue:75→:76`」与 CSV 行 4 仍 `:75` 不同步——与阻断 1 同源，整改时一并扫净。
- **O6**：r12 §3 自报「扫描 1 命中 12 处→改写 11、派生闭合 1、保留 0」与其扫描面（仅 `routes.js:24` 系列）不符，未覆盖 `App.vue:9`／`SourceButtons.vue:75` token 系列；「穷尽」结论不成立（已计入阻断 1）。

---

## §9 结论边界与五项表态

**结论边界**：本判定只针对 **§0 固定哈希的 B03 账目四文件**的账目层一致性，**不代表 B03 功能收口**。勾选表是否勾满另计：验收 CSV 本轮实算 555 数据行中 `已实现/已验收` **26**、`未设计/未实现/未验收` **529**，仅作参照，逐行勾满与 19 行后发裁决另按收口判据核验。本轮未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未跑功能测试／Playwright，未装依赖；未改动任何文件（`export-batch-table.mjs` 会写盘，故未运行，改用内存复刻）。本轮不因「已是多次审核」倾向放行，也不以 `r10_check` 前轮 PASS 替代本轮实跑；`r10_check` 本轮 `FAIL 5` 已逐路径归属为 B02 在建并发噪声并给出文件，不隐藏、不阻断。

**五项逐条表态**：
1. **功能完整**：状态三元组 41/21/134=196 未动、CSV 状态列 26/529 未动、seq 覆盖未丢；两项阻断均不涉状态列，勾选表逐行勾满另计。
2. **模块化**：本轮为账目／派生层审核，未改产品代码；领域可脱离 UI 的 `node --test` 证据不在本轮范围，不作背书。
3. **禁止补丁套补丁**：阻断 2 正是因「同一事实 loc/ev 两值」而阻断，不允许保留被证伪锚点或旁路；未发现新增覆写／兼容层。
4. **禁止给不存在的东西加判定、校验**：`verify-readers` ZERO_READER **0**（keys=530），TEST_ONLY 85 逐路径归属（B02 32 / M4 15 / B03 既有 38），均为信息项非失败项；未引入无调用方的公开面。
5. **必须留下良好的修改空间**：两项阻断分别要求「同类 token 一次扫净」与「同一事实单一表示」，避免一处改动牵动多处；O1 的 `main.js` 行号漂移恰暴露「同一事实多处重复表示」的既有风险，已提请主控重基线。

**收口建议**：整改 B-1-r12-1 / B-1-r12-2 → 内容层改动，按协作细则回本锁定会话一审、一审 PASS 且候选一致后再送二审；同时请主控先裁定 O1 的 `src/server/main.js` 基线口径，否则 `r10_check` 的「须 PASS」无法在当前工作区稳定复现。