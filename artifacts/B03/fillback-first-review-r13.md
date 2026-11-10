全部实核完成，证据链闭合。以下为 r13 一审全文（只读复核，未改动任何工程文件；请主控落盘为 `artifacts/B03/fillback-first-review-r13.md`）。

---

PASS / 0 阻断

判据 = 项目最高要求（五项原文照抄，缺一不可）：**1 功能完整**（本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满——`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）；**2 模块化**（依赖单向，职责分层，领域可脱离 UI 测试）；**3 禁止补丁套补丁**（同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线）；**4 禁止给不存在的东西加判定、校验**（不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退）；**5 必须留下良好的修改空间**（一个小改动不能牵涉太多更改；同一事实不得在多处重复表示）。审核对原件与代码；不采信整改报告自述；不以「上轮已 PASS」替代本轮复核；只读，不改任何工程文件、不跑写操作到工程产物。

**本轮口径（主控已裁定，写入 `ledger/BATCH_PLAN.md` §6.1 L221–224，本轮先读后判）**：被他批在建改动的共享文件（`src/server/main.js`、`src/web/App.vue`）不得以裸行号作唯一锚点，改写「`文件` ＋ 唯一可 grep 的符号或断言字面」，不写行号；**可回查判据 ＝ 该字面在该文件内唯一命中**；本批自有、他批不改文件仍按 `文件:行`；一处事实只留一种表示，不得 `loc` 写符号而 `ev` 仍留旧行号。按派单：**若把字面复制进 grep 后命中 ≠1，即阻断**；不接受「文件级正确」，也不接受「报告说唯一」而未自跑。

---

## §0 候选字节与状态三元组（门禁）

四文件实算 SHA256 + 字节数，与派单 §0 逐项比对：

| 文件 | 实算字节 | 实算 SHA256 | 派单 | 结果 |
|---|---:|---|---|---|
| `artifacts/B03/fill.json` | 261931 | `1715A3D35663DE5EB6E996B13DF63EA1A510F755EE45EDE64AE5931BD4AFEAA6` | 同 | ✓ |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 229270 | `8A9EED42112D880F39FEFFCA1C185F08B1F1FEE5BECF9A6A43F75B538A0F5508` | 同 | ✓ |
| `artifacts/B03/rule-table.md` | 431656 | `B83B08AD4F35DA11613281436FBF0E9F3890589A4DBD128E428F791748B2B3E9` | 同 | ✓ |
| `artifacts/B03/fillback-196-classification.csv` | 88385 | `F5958C22D729512FD5BEA47699A6157BB4847849998F582931D62EBC0DC73850` | 同 | ✓ |

`JSON.parse(fill.json)` 成功；状态三元组 **41 已实现 / 21 待依赖 / 134 未实现 = 196 行**（实算 `{"待依赖":21,"已实现":41,"未实现":134}`）；带 `depends` 键 **21** 行，与「待依赖」行数相等。**四文件哈希与三元组均未因整改变动越界 → 门禁通过**。r12 基线四哈希（`87EC9BF8…`／`729B0710…`／`CAA7CF9A…`／`8437E967…`）已整体更替为本轮派单值，属 r13 内容层改动的预期结果。

---

## §1 符号锚唯一性实核表（必做实核 1，本会话自跑固定串 `includes` 计数，非正则、非采信报告）

| 字面 | 文件 | 命中数 | 命中行 | 该行实际内容 | 判定 |
|---|---|---:|---|---|---|
| `createIdentityRoutes({ repo })` | `src/server/main.js` | **1** | :158 | `...createIdentityRoutes({ repo }),` | ✓ 唯一，即装配行 |
| `createPanelRoutes({ repo, health: health.repo, stream, societies })` | `src/server/main.js` | **1** | :162 | `...createPanelRoutes({ repo, health: health.repo, stream, societies }),` | ✓ 唯一，即装配行 |
| `library.presence.verifyPresence()` | `src/server/main.js` | **1** | :181 | `library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));` | ✓ 唯一，即启动调用行 |
| `144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin` | `src/server/main.js` | **1** | :161 | `// 144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin。` | ✓ 唯一，即移交注释 |
| `<SourceButtons v-else :accounts="accounts" />` | `src/web/App.vue` | **1** | :10 | `<SourceButtons v-else :accounts="accounts" />` | ✓ 唯一，即挂载行 |

**5/5 命中数 = 1**，且命中行即账目声称那件事（装配／启动调用／挂载／移交注释），无一处落到 import、空行、别的页面或时钟函数。按派单「命中 ≠1 即阻断」→ **0 阻断**。

补充实测：`App.vue:9` = `<AccountPanel v-else-if="route.page === 'platform'" />`（平台面），`:10` 才是 SourceButtons 挂载 —— r12 阻断 1 的前提成立，且账目已不引用 `:9`。`createPanelRoutes` 在本文件另有 import 出现，故 r13 取**完整调用字面**而非裸函数名，本轮自跑证实该选择必要（完整字面命中 1）。

**行号不作锚**：本会话内两次自跑出现 `:158/:162/:181` ↔ `:159/:163/:182`、`App.vue:10` ↔ `:11` 的 1 行漂移（B02 在建持续改写 main.js／App.vue）；r12 基线为 `:78/:79`、HEAD 49 行为 `:38/:39`。行号漂移恰印证 §6.1 新口径；本轮判定只用字面唯一性，不用行号。

---

## §2 B-1-r12-1 六处逐处判定（必做实核 2）

| # | 落点 | 本轮实读内容 | 判定 |
|---:|---|---|---|
| 1 | `fill.json:6`（seq3 `loc`） | `已交付：画师行来源按钮渲染与挂载（SourceButtons.vue:76 ← src/web/App.vue 的 <SourceButtons v-else :accounts="accounts" /> 挂载）；待依赖 @B02：…` | ✓ 已改，`App.vue:9`／`SourceButtons.vue:75` 均已清除 |
| 2 | `fillback-196-classification.csv` seq3 `carrier` | 与 fill seq3 `loc` 同文（含 `SourceButtons.vue:76` 与挂载字面） | ✓ 已改 |
| 2′ | 同表 seq3 `carrier_expect` | `export default \| 左键（B12 已登记移交）`（3→2 项）；含 `<AccountPanel` = **false**，含 `SourceButtons` = **false** | ✓ 错锚字面已删，`r10_check` 现 PASS 196/FAIL 0 |
| 3 | `G_需求到新实现_验收矩阵.csv` 行 4（G-CAND-03） | `已交付：来源按钮渲染与挂载（SourceButtons.vue:76 ← src/web/App.vue 的 <SourceButtons v-else :accounts="accounts" /> 挂载）；…`；状态列 `未设计/未实现/未验收` 未动 | ✓ 已改，状态列未动 |
| 4 | 同 CSV 行 175（G-CAND-182） | `src/web/artist-panel/SourceButtons.vue:64（const FAULT = AB.fault.main）、:132（mainColor）、:139（return AB.dark.faultBackground）；src/web/shell/tokens.json:20`；状态 `已实现/已验收` 未动 | ✓ 已改，指向真实承载行 |
| 5 | 同 CSV 行 176（G-CAND-183） | `src/web/shell/tokens.json:24；src/web/artist-panel/SourceButtons.vue:64（const FAULT = AB.fault.main）`；状态 `已实现/已验收` 未动 | ✓ 已改 |
| 6 | `rule-table.md:12`（seq3 派生行） | 实现位置列随 fill 载入符号锚 `<SourceButtons v-else :accounts="accounts" />` | ✓ 派生一致（另见 §6 逐字节比对） |

**`SourceButtons.vue:64/:132/:139/:76` 逐字实测**（本批自有文件，按 §6.1 L223 保留 `文件:行`）：`:64` = `const FAULT = AB.fault.main;`、`:75` = **空行**、`:76` = `export default {`、`:132` = `mainColor(item) {`、`:139` = `if (item.kind === 'homepage_fault') return AB.dark.faultBackground;` —— 与 CSV 行 175/176 引用的字面逐字吻合。

**同类 token 全表扫净**（四文件）：`App.vue:9` = **0/0/0/0**；`SourceButtons.vue:75` 仅 **2** 处 —— `fill.json:1473`（r9 判定计数历史注记「loc 修复：3/144 `SourceButtons.vue:75→:76`」）与 `rule-table.md:237`（其机械派生），CSV／归类表 **0**；均属「证据只增不改」的合法历史叙述，非事实位。`SourceButtons.vue:76` 已在 fill/CSV/rule-table/归类表 各 1–2 处出现于事实位。

→ **B-1-r12-1 闭合**（同类未扫净问题已一次扫净）。

---

## §3 B-1-r12-2 逐 seq 判定 + 全表扫描（必做实核 3）

逐 seq 检测 `loc`／`ev` 中是否残留 `main.js:[0-9]`／`App.vue:[0-9]`，以及符号锚出现位置：

| seq | loc 含行号 | ev 含行号 | loc 含符号锚 | ev 含符号锚 | loc↔ev 同口径 | 判定 |
|---:|---|---|---|---|---|---|
| 144 | false | false | true | true | ✓ 二者均含整句注释字面 | ✓ |
| 557 | false | false | true | false | ✓（ev 无需引用 main.js） | ✓ |
| 569 | false | false | true | false | ✓ | ✓ |
| 575 | false | false | false | true | ✓（ev 用 `library.presence.verifyPresence() 启动调用`） | ✓ |
| 585 | false | false | true | false | ✓ | ✓ |
| 586 | false | false | true | false | ✓ | ✓ |
| 587 | false | false | false | true | ✓ | ✓ |

seq144 关键核验：`loc` 含整句注释 = **true**，`ev` 含整句注释 = **true** —— 原 r12 的「loc `:78 注释 / :79 装配` ↔ ev `main.js:55-56 已登记移交`」一行两值已收敛为**同一符号锚口径**，满足 §6.1 L224「不得 loc 写符号而 ev 仍留旧行号」。

**四文件全表扫描**（本会话自跑）：

| 文件 | `main\.js:[0-9]` | `App\.vue:[0-9]` | `SourceButtons\.vue:75` |
|---|---:|---:|---:|
| `fill.json` | 0 | 0 | 1（:1473 历史注记） |
| `G_…csv` | 0 | 0 | 0 |
| `rule-table.md` | 0 | 0 | 1（:237 历史注记派生） |
| `fillback-196-classification.csv` | 0 | 0 | 0 |

→ **B-1-r12-2 闭合**：7 个 seq 的 `loc`／`ev` 全部改符号锚，裸行号 0，两处 `SourceButtons.vue:75` 均为合法历史注记。

---

## §4 21 行 `depends_or_target` 去重核查（必做实核 4，附解析方法）

**解析方法**：自写引号感知 CSV parser（逐字符状态机：`"` 成对、`""` 转义、`\r` 跳过、`\n` 断行，BOM `utf-8-sig` 剥离），解析 `fillback-196-classification.csv` → 表头 10 列 `seq | id | obligation_type | status_now | quote | quote_sha256 | carrier_kind | carrier | carrier_expect | depends_or_target`，`seq`=列0、`depends_or_target`=列9；196 数据行列数全 = 10。对每个「待依赖」行统计 `depends=[` 出现次数、取 `[…]` 内值与 `fill.json` 的 `rows[seq].depends` 归一化（去空白）比对；对非待依赖行统计 `depends=[` 出现次数。**未采信 r13 §3 自述清单，逐行重算**。

**结果**：待依赖行 **21**（`depends=[` 恰一遍 **21**、多遍 **0**）；非待依赖 175 行含 `depends=[` = **0**；与 fill 逐行一致 = **True**，异常行 **无**。

| seq | 一遍 | dot | fill | 一致 | seq | 一遍 | dot | fill | 一致 |
|---:|---:|---|---|---|---:|---:|---|---|---|
| 3 | 1 | B02,B12 | B02,B12 | ✓ | 553 | 1 | B04,B05 | B04,B05 | ✓ |
| 10 | 1 | B02 | B02 | ✓ | 568 | 1 | B05 | B05 | ✓ |
| 144 | 1 | B02,B12 | B02,B12 | ✓ | 576 | 1 | B06 | B06 | ✓ |
| 145 | 1 | B04 | B04 | ✓ | 579 | 1 | B07 | B07 | ✓ |
| 166 | 1 | B04,B08 | B04,B08 | ✓ | 580 | 1 | B06 | B06 | ✓ |
| 172 | 1 | B08 | B08 | ✓ | 581 | 1 | B04 | B04 | ✓ |
| 173 | 1 | B08 | B08 | ✓ | 582 | 1 | B05,B06 | B05,B06 | ✓ |
| 543 | 1 | B04,B05 | B04,B05 | ✓ | 583 | 1 | B05 | B05 | ✓ |
| 544 | 1 | B04 | B04 | ✓ | 586 | 1 | B06 | B06 | ✓ |
| 545 | 1 | B04 | B04 | ✓ | 587 | 1 | B06 | B06 | ✓ |
| 551 | 1 | B04 | B04 | ✓ | | | | | |

**「若某行原本有两个不同目标被压成一条、信息丢失 → 阻断」判读**：本轮**无法用 git diff 直接证明**——`git status --short` 显示该归类表为 `??`（未跟踪），`git cat-file -e HEAD:artifacts/B03/fillback-196-classification.csv` 返回 rc=128（HEAD 未收录），旧版不可复原。改以三重现状证据判读：① 每行 `depends=[` 恰 1 遍，无重复拼接残留；② 21 行目标集合逐一等于 fill 的 `depends`（覆盖 B02/B04/B05/B06/B07/B08/B12 及 6 种组合），无缺项、无第三个目标被吞；③ r13 自述「各行 depends 值保持原值」与实读一致。**结论：无信息丢失证据，不阻断**；但「缺可 diff 证据链」如实登记为 §9(a)。

---

## §5 JSON 转义与机检（必做实核 5、7）

**(a) JSON 转义**：`fill.json` 原文中 `\"accounts\"` 转义序列 = **2**（位于 seq3 `loc` 与 seq144 `loc`，由本会话逐字段定位）；`JSON.parse` 后全部字符串值中残留「反斜杠+引号」的字段数 = **0**；解析后含 `"accounts"` 的字段数 = **2**。→ 引号仅为 JSON 语法层转义，**无 `\"` 残留进入展示文本**，字面 `<SourceButtons v-else :accounts="accounts" />` 在解析后完整可 grep。CSV 行 4/145 亦含英文双引号字段（r13 §7.2 已登记）：本会话用 **Python `csv.reader`**（本工程机检链所用解析器）复跑 —— 555 数据行全 10 列、列数不等行 0、物理行 4/145 的 `:accounts="accounts"` **保留**、状态分布 `529 未设计/未实现/未验收 + 26 已实现/已验收` 未动；原始文件字节层面 `:accounts="accounts"` 命中 2、`:accounts=accounts` 命中 0。→ 引号形态在本工程解析链下正确、可回查成立（严格 RFC4180 解析器的差异见 §9(d)）。

**(b) 机检原始末行**（本会话自跑，EXIT 全 = 0）：

```
node tools/verify-batch-table.mjs B03 → PASS T1…T7 / 统计：待依赖 21 / 已实现 41 / 未实现 134 / PASS BATCH-TABLE B03
node tools/verify-schedule.mjs        → PASS S1…S6 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-readers.mjs         → 判定：ZERO_READER 0 / TEST_ONLY 85 / 通过 445 ; PASS ZERO-READER keys=530
node D:/tmp/r10_check.mjs             → PASS 196 / FAIL 0 ; PASS CLASSIFICATION 196
```

`verify-batch-table B03` **PASS** ✓；`r10_check` 由 r12 的 `FAIL 5`（全落 `src/server/main.js` 行号漂移）恢复 **PASS 196** —— 因归类表已符号化，不再引用 main.js 裸行号。

**(c) TEST_ONLY 逐路径归属**（85 条逐条解析，不许一句带过；合计 **85 = 32 + 15 + 38**，与 r12 同）：

| 归属 | 条数 | 文件:条数 |
|---|---:|---|
| **B02 在建**（`src/server/platform/**`） | **32** | `adapters/registry.js`6、`works/availability.js`6、`port-pool.js`4、`priority.js`4、`network-health.js`3、`adapters/yandere.js`2、`works/metadata.js`2、`works/versions.js`2、`accounts/login.js`1、`adapters/danbooru.js`1、`adapters/pixiv.js`1 |
| **M4 已两审 PASS**（370/370） | **15** | `attribution/ownership.js`11、`identity/societies.js`3、`attribution/repository.js`1 |
| **B03 既有** | **38** | `account-health/probe-plan.js`8、`identity/repository.js`5、`account-health/human-actions.js`4、`identity/binding.js`4、`account-health/probe-runner.js`3、`library/renamer.js`3、`account-health/repository.js`2、`artist-panel/query.js`2、`library/naming.js`2、`account-health/routes.js`1、`artist-panel/stream.js`1、`library/removal.js`1、`library/repair.js`1、`library/repository.js`1 |

**85/85 全部给出文件路径与批次归属，无一条落在 B03 账目四文件本身**；ZERO_READER **0** → 最高要求第 4 项无阻断。

**并发噪声归属**：`git status --short` = **302 改动（68 M / 234 ??）**；`src/server/main.js`、`src/web/App.vue`、`src/web/artist-panel/SourceButtons.vue` 均 `M`（B02 在建并发重写）；HEAD = `dacec4e 2026-11-08 08:04:12 +0800 B03 移交登记补录：144→158→B02、184→M4→B03 三列登记入 fill.json notes`。四账目文件中 `fill.json`／`rule-table.md` = `M`、归类表 = `??`、验收 CSV = clean。按派单「落在 B03 账目四文件本身的，一律阻断」：本轮无此类失败落点；M4 已 PASS 与账目本身均无失败项。

---

## §6 派生表机械一致性（必做实核 6）

按 `tools/export-batch-table.mjs` 算法在**内存**复刻：读入其源码，剥离 shebang 与 import，把 `writeFileSync` stub 为「捕获到内存变量」、`mkdirSync` 去活，`process.argv[2]='B03'`，**未运行会写盘的导出器、未覆盖磁盘**；随后与磁盘 `rule-table.md` 逐字节比对：

```
rows=196  gen bytes=431656  disk bytes=431656  逐字节相等 = true
gen  sha=B83B08AD4F35DA11613281436FBF0E9F3890589A4DBD128E428F791748B2B3E9
disk sha=B83B08AD4F35DA11613281436FBF0E9F3890589A4DBD128E428F791748B2B3E9
```

→ `rule-table.md` 为**当前 fill 的机械产物** ✓。另核 L12（seq3）与 L34（seq144）派生行均载入符号锚，`L34` 的 `ev` 尾句亦为整句注释字面（无 `main.js:55-56`）。

---

## §7 O3 区间复核（必做实核 8）

打开 `src/web/artist-panel/SourceButtons.vue:36-58` 逐行核 r13 所称「seq45 `SourceButtons.vue:46-53`／`:48-53` 区间零改动、实测准确」：

| 行 | 实际内容 | 是否动作项 | 落在 `:46-53` | 落在 `:48-53` |
|---:|---|---|---|---|
| 39 | `<div v-if="menu" class="account-menu" …>` | 容器 | ✗ | ✗ |
| 40–45 | `v-for="issue in menu.issues"` 的 `account-menu__item` | 问题枚举（展示态，非动作按钮） | ✗ | ✗ |
| **46** | `<button … data-testid="account-menu-normal" @click="act('normal')">正常</button>` | **动作项 1「正常」** | ✓ | ✗ |
| **47** | `<button … data-testid="account-menu-disable" @click="act('disable')">停用</button>` | **动作项 2「停用」** | ✓ | ✗ |
| 48 | `<button`（详细记录按钮起） | **动作项 3 起** | ✓ | ✓ |
| 49–51 | `class` / `data-testid` / `:data-issue` | 同按钮属性 | ✓ | ✓ |
| **52** | `@click="openReview"` | openReview 绑定 | ✓ | ✓ |
| **53** | `>详细记录</button>` | 动作项 3 收 | ✓ | ✓ |
| 54 | `<div v-if="actionError" …>` | 错误提示（展示态） | ✗ | ✗ |
| 55 | `</div>` 收 account-menu | — | ✗ | ✗ |

**三个动作项（正常 :46 ／ 停用 :47 ／ 详细记录 :48-53）全部落在 `:46-53` 内**；`:48-53` 精确覆盖详细记录按钮（含 :52 `@click="openReview"`）。`openReview()` 定义于 `:157`（`location.hash = '#/review/?issue=…'`，即打开审核工作台，**非画师根目录入口**），与 seq45 `loc` 的叙述一致；`:54` 错误提示属展示态，不计为动作项，不构成漏计。`:75` 空行、`:76` `export default {` 亦复核无误。→ **r13 所称区间准确成立，O3 闭合**。

---

## §8 阻断清单

| 编号 | 文件:行/字面 | 问题 | 必须怎么改 | 可复跑命令 |
|---|---|---|---|---|

**无**（0 阻断）。r12 的 B-1-r12-1、B-1-r12-2 两项均闭合，闭合证据与复跑命令见 §2／§3／§5；本轮自跑各机检末行无 FAIL。

---

## §9 观察项（不阻断，交主控排期／裁示）

- **(a) 归类表未纳入版本控制**：`fillback-196-classification.csv` 为 `??`、HEAD 无此文件，`git cat-file -e` rc=128，旧版不可复原 → §4「去重是否丢信息」缺可 diff 证据链，本轮只能以现状一致性 + fill 一一对应判读。建议主控将该派生表纳入版本控制后再补一次 diff 复核。
- **(b) 行号持续漂移，印证 §6.1 必要性**：HEAD 49 行 `:38/:39` → r12 基线 `:78/:79` → r13 报告 `:158/:162/:181` → 本会话内两次自跑 `:158/:162/:181` ↔ `:159/:163/:182`、`App.vue:10` ↔ `:11`。B02 在建期间 main.js／App.vue 仍在改，故**任何残留裸行号都会再次失效**；本轮报告一律以字面唯一性判可回查。
- **(c) 符号锚唯一性目前无自动断言**：`r10_check`（`D:/tmp/r10_check.mjs`）对无行号的符号锚完全不校验，本轮 5 个字面唯一性由本会话自跑 `includes` 固定串计数取得，未纳入机检；r13 §7.3 已提请裁示。建议主控决定是否把「符号锚在该文件内唯一命中」做成机读断言（否则后续审核仍须人工自跑）。
- **(d) CSV 英文双引号字段**：行 4/145 的 `:accounts="accounts"` 未按 RFC4180 以 `""` 包裹转义。本工程机检链（Python `csv.reader`）保留字面、10 列齐全、状态未动，原始文件字节层面字面完整 → 不阻断；但严格 RFC4180 解析器会剥掉引号。建议主控决定是否规范化（属人工层表述，不涉及状态列）。
- **(e) 历史注记行号**：`fill.json:1473`／`rule-table.md:237` 的 r9 注记仍含 `SourceButtons.vue:75→:76`，属「证据只增不改」合法（本轮 Grep 工具确认行号为 1473／237；此前部分叙述作 1474／238 为 off-by-one，以本轮为准）。
- **(f) `carrier_expect` 收敛**：归类表 seq3 由 3 项减为 2 项（`export default \| 左键（B12 已登记移交）`），`<AccountPanel` 错锚字面已删；seq144 由 8 项减为 6 项（不再含 main.js 裸行号 ref），`r10_check` 随之恢复 PASS 196。
- **(g) 勾选表状态**：验收 CSV 555 数据行中 `已实现/已验收` 26、`未设计/未实现/未验收` 529，本轮状态列一律未动；**逐行勾满与 19 行后发裁决另按收口判据核验，不在本轮账目层范围**。

---

## §10 结论边界与五项表态

**结论边界**：本判定只针对 **§0 固定哈希的 B03 账目四文件**的账目层一致性（两项 r12 阻断闭合、符号锚唯一、21 行 depends 去重无信息丢失、派生机械一致、机检全绿、O3 区间准确），**不代表 B03 功能收口**。勾选表是否勾满另计（§9(g)）。本轮未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未跑功能测试／Playwright，未装依赖；**未改动任何工程文件**（`export-batch-table.mjs` 会写盘，故未运行，改用内存复刻；四支一次性分析脚本落在仓外 `D:/tmp/`，不属工程产物、不入仓）。本轮不因「已是多次审核」倾向放行，不以 `r10_check` 前轮 PASS 替代本轮实跑，五个符号锚唯一性均本会话自跑取得、未采信 r13 报告自述。

**五项逐条表态**：
1. **功能完整**：三元组 41/21/134=196 未动、`verify-batch-table` T1–T7 全 PASS（196 键全命中、seq 覆盖未丢）、CSV 状态列 529/26 未动；两项阻断均为定位／说明改动，不涉状态列；勾选表逐行勾满与 19 行后发裁决另计。
2. **模块化**：本轮为账目／派生层审核，未改产品代码；领域可脱离 UI 的 `node --test` 证据不在本轮范围，不作背书。
3. **禁止补丁套补丁**：未发现新增覆写／旁路／兼容层；r12 阻断 2 的「同一事实 loc/ev 两值」已收敛为单一符号锚口径，被证伪的 `main.js:55-56` 已从账目清除。
4. **禁止给不存在的东西加判定、校验**：`verify-readers` ZERO_READER **0**（keys=530），TEST_ONLY 85 逐路径归属（B02 32／M4 15／B03 既有 38），均为信息项；未引入无调用方的公开面。
5. **必须留下良好的修改空间**：§6.1 新口径把跨批可变文件由裸行号改为唯一符号锚，消除「同一事实多处重复表示」；六处同类一次扫净；21 行 `depends` 单一表示；O3 区间与承载行一一对应。

**收口建议**：本轮一审 **PASS / 0 阻断**，两项 r12 阻断闭合、候选哈希与三元组与派单一致、候选字节未变 → 按协作细则「一审 PASS 且候选一致」可送**二审**（同一任务固定二审会话 `--resume`，单一 `gpt-6.1-sol / ultra` 只读）；同时请主控就 §9(a)（归类表纳入版本控制）与 §9(c)（符号锚唯一性机读断言）裁示，以免后续审核重复人工自跑。

---

证据要点一句话：四哈希／三元组全匹配，5 个符号锚各唯一命中 1 次且指向正确承载，6 处 B-1-r12-1 与 7 个 seq 的 B-1-r12-2 全闭合，21 行 depends 各一遍且与 fill 全一致，派生表逐字节相等，五支机检末行全 PASS，O3 `:46-53`／`:48-53` 区间实测准确 → **PASS / 0 阻断**。