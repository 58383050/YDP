# CLOSING-32 整改 r7（F-12）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 0. 范围

对象：`artifacts/closing-32/review-r7.md` 的唯一阻断 **F-12**（该报告未关闭其他 FAIL）。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮只改三处：`src/server/account-health/page-identity.js`、三个承载用例的文件（§1 证据）、三行账目（148/156/158）。`probe-verdict.js`、`probe-runner.js`、`routes.js` 未改。

顺序：先补红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目与归属快照。红态为「实现修改前实际运行新用例」，见 §2.1。

## 1. 整改

### F-12 — 词法没有文档结构模型：不可见标题与未配平的惰性内容被当作身份证据

**根因（按 `REVIEW.md` §4.1 熔断重设计）**：r4（正文子串/链接目标）、r5（标题句提及）、r6（标题前缀）三轮都改「证据选哪一处文本」，r7 的反例换了方向——证据位置没变，是**词法本身没有文档结构**：

1. `readTag` 对 `>` 与 `/>` 返回同一形状，`documentElements` 不区分「空元素」与「开标签」；
2. `template` 用 `rawTextEnd` 越过，遇到第一个 `</template>` 即停，无法识别嵌套模板的外层边界；
3. 没有元素栈，因而没有可见性概念——`<h1 hidden>db-3</h1>` 与真实 `<h1>db-3</h1>` 一样被当作「首个一级标题」。

同一词法同时服务 P 站 `preload-data` 与 Y/D 保存主页结构，所以第 1 条立刻把 P 站证据读面打穿：`<svg viewBox="0 0 1 1"/>` 被当作需要 `</svg>` 的块，跳到文末，其后的真实 `meta` 再也不会被读到。这不是两处独立缺陷，而是同一个「词法不自洽」根因的两个出口。

**改法**（`src/server/account-health/page-identity.js`，仍是纯函数、不新增导出）：

1. **标签词法区分自闭合**（`:34-86`）：`readTag` 返回 `selfClosing`；`>` 与 `/>` 不再同形。
2. **惰性/外来内容按同名标签配平**（`:119-167`）：`foreignEnd` 统计同名开标签深度，注释、声明、原始文本与属性引号区间不参与配平；`<svg/>`、`<math/>` 是空元素（外来内容自闭合成立），`<template/>` 的自闭合写法在 HTML 里被忽略，照常配平。找不到结束标签即到文末（fail-closed）。
3. **文档级扫描改为元素栈**（`:188-271`）：`documentElements` 维护打开中的元素帧，逐帧携带 `hidden`（自身 `hidden` 属性、内联 `display:none`/`visibility:hidden`，或继承自任一打开中的祖先），文本按帧累积。`hidden` 是布尔属性，出现即隐藏，与取值无关。
4. **结构证据取首个可见一级标题**（`:319-327`）：`isNormalHomepage` 用 `find((element) => !element.hidden)`；文档标题仍取首个真实 `<title>`（RCDATA 整段文本）。
5. 删除 `elementText` 与旧的扁平扫描；注释/惰性/外来内容/属性引号区间的排除仍只有一处（`documentElements`）。

**`[选择]`**（原件未写死具体证据位置与可见性判据，按 `AGENTS.md` §4.4 标注）：

- **选择**：可见性只按响应正文可判定的渲染信号——`hidden` 布尔属性、内联 `display:none`/`visibility:hidden`，并沿祖先继承。
- **理由**：这些信号直接决定浏览器是否渲染该元素，且不依赖外部样式表或平台模板；祖先继承是「首个可见」的必要条件（`<div hidden><h1>…` 同样不显示）。
- **替代方案**：① 只认 `hidden` 属性（r7 反例的最小修法），会漏掉内联隐藏样式与祖先隐藏；② 解析 `class` + 外部 CSS，需要样式表与选择器引擎，单次 GET 响应里没有这些事实；③ 把 `aria-hidden="true"` 也算隐藏——它只影响辅助技术，不改变视觉渲染，算进去会把真实可见标题判成不可见。
- **代价**：`class` 驱动的隐藏无法判定，保持 `uncertain`（fail-closed），符合 G-CAND-163「不得以形式上的 HTTP200 推定通过」。
- **剩余上限（沿用 r6 并再次明确）**：若错误页把原布局的标题与一级标题**都真实渲染**出来，单次 GET 正文与真实主页在内容上不可区分；G-CAND-162 禁止新增平台访问动作，G-CAND-165 的平台具体结构仍 PENDING，故不再叠加平台专有模板或追加请求。r7 表中三个误恢复都不是这种情形——它们的一级标题都在 template 内或带 `hidden`，属词法结构缺失，本轮已闭合。

**证据**：

- `tests/unit/account-health/155-normal-homepage-structure.test.mjs`（19 例）：新增 r7 四类反例——`F-12 隐藏的一级标题不提供主页身份证据`（`hidden` 属性、内联 `display:none`、`visibility:hidden` 三形态）、`F-12 祖先隐藏的一级标题不提供主页身份证据`、`F-12 嵌套模板内的一级标题不提供主页身份证据`、`F-12 模板内保留的账号标题与错误正文不判恢复`；正向控制 `F-12 隐藏的旧标题之后首个可见一级标题仍可确认身份`。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（3 例，真实回环 HTTP ＋ 临时库 ＋ 真实 `POST /api/accounts/<id>/action` 停用 ＋ `runDueProbes()`）：新增 `155/F-12 隐藏与模板内的账号标题都不判恢复，隐藏旧标题后的可见标题仍恢复`，同一停用账号连续三页实测 `verdict=uncertain`、`state=disabled`、`nextDueAt≠0`，随后隐藏旧标题 + 可见账号标题的正常页恢复为 `active`。
- `tests/unit/b12/946-meta-attr-lexer.test.mjs`（9 例）：新增 `946⑤ 自闭合 SVG 不得吞掉其后的真实 preload-data`——自闭合与显式 `</svg>` 两形态均 `success` 且各发起一次 `/ajax/user/18026?full=1`、真实归档复查 `restored=1`；未闭合 `<svg>` 内的 `meta` 仍为外来内容，不判主页、不发起核验。
- 红态（实现修改前实跑，§2.1）：6 例 fail。

**同类排查**：全仓 `src/` 检索 `<h1`、`<title`、`preload-data`、`documentElements` 只命中本模块与 `probe-verdict.js` 的调用，无第二处从被探活页面正文提取身份的实现。`src/server/platform/artist-record-links.js:80-119` 只收集 `<a href>`，其原始文本结束标签按 HTML 规范本就不配平（`script/style/textarea/title` 是 RAWTEXT/RCDATA），本轮不涉及；`src/web` 无正文身份提取。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`NO_PROXY`。

### 2.1 红态 → 绿态

实现修改**之前**运行三个承载用例文件：

```
node --test --test-concurrency=1 tests/unit/account-health/155-normal-homepage-structure.test.mjs \
  tests/integration/b03/155-saved-homepage-maintenance.test.mjs \
  tests/unit/b12/946-meta-attr-lexer.test.mjs
→ ℹ tests 31 / pass 25 / fail 6

✖ 155/F-12 隐藏与模板内的账号标题都不判恢复，隐藏旧标题后的可见标题仍恢复
✖ F-12 隐藏的一级标题不提供主页身份证据                    actual: 'success'
✖ F-12 祖先隐藏的一级标题不提供主页身份证据                actual: 'success'
✖ F-12 嵌套模板内的一级标题不提供主页身份证据              actual: 'success'
✖ F-12 隐藏的旧标题之后首个可见一级标题仍可确认身份        actual: 'uncertain'
✖ 946⑤ 自闭合 SVG 不得吞掉其后的真实 preload-data          actual: 'uncertain'
```

实现后同一命令：`ℹ tests 31 / pass 31 / fail 0`。正向控制（隐藏旧标题后的可见标题、标题与一级标题共同自报身份、真实停用链恢复）全部通过，证明修复未把整条恢复链判死。随后把「隐藏的一级标题」用例扩为 `hidden` 属性、内联 `display:none`、内联 `visibility:hidden` 三形态（覆盖 `isHiddenElement` 的两条样式分支），该文件单跑 `ℹ tests 19 / pass 19 / fail 0`；最终状态由 §2.3 全量覆盖。

红态与独立审核同源：`review-r7.md` §F-12 表中「`<h1 hidden>` 误恢复」「嵌套 template 误恢复」「模板内标题 + 错误正文误恢复」「正常页前有 `<h1 hidden>` 反而 uncertain」与本节前五条一一对应；`review-r7.md` §「共享扫描器…回归」的自闭合 SVG 与第六条对应。本节是同一判定点在实现修改前的实际输出，非推断。

### 2.2 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health、
tests/integration/account-health 全部文件 ＋ 946⑤ 词法/生产 baseUrl、835 主页证据、831 member.php>
→ files=80，tests 390 / pass 390 / fail 0 / skipped 0，退出 0（38s）
```

覆盖探活分类/计划/路由/runner、真实停用-恢复链、P 站画师接口二次核验与 `meta` 词法（`documentElements` 的唯一其他消费者）。

### 2.3 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r7-full-test.log`，Node v24.21.0，PATH 含 `rg` 15.x）：

```
ℹ tests 3249 / pass 3248 / fail 0 / cancelled 0 / skipped 1
ℹ duration_ms 747563.3651
EXIT=0
```

与 r6 的 3242 相比 +7：本轮新增 5 个单元用例、1 个集成用例、1 个 946⑤ 回归用例，均在日志中以 `✔` 出现（`F-12 隐藏的一级标题…`、`F-12 祖先隐藏…`、`F-12 嵌套模板内…`、`F-12 模板内保留的账号标题…`、`F-12 隐藏的旧标题之后…`、`155/F-12 隐藏与模板内的账号标题…`、`946⑤ 自闭合 SVG…`）。

`skipped 1` 为既有环境跳过用例：`r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`；`review-r7.md` 的全量同为 1 skipped，未因本轮改动新增跳过。运行环境带 `rg`（`C:\Users\24964\.cache\codeartsdoer\bin`），`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 正常通过。

### 2.4 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`page-identity.js` 13860 B、`tests/unit/account-health/155-normal-homepage-structure.test.mjs` 11922 B、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 7848 B、`tests/unit/b12/946-meta-attr-lexer.test.mjs` 11084 B。`src/`、`tests/` 无新增文件，未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.5 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r6 相同（2141）：本轮未新增导出（`foreignEnd`/`contentEnd`/`isHiddenElement` 均为模块内部函数），无 test-only 键。

### 2.6 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r7.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块数与状态持有者与 r6 相同（520 / 31）：本轮无新模块、无新增 `extends`、无模块级可变状态。

账目：`artifacts/closing-32/rows-update-r7.json` 记录 3 行（148/156/158），由 `build-rows-update-r7.py` 从现行 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`；独立解析比对 `match=true`（loc/plan/ev/status 逐字一致，3/3，矩阵 555 行）。改动内容：`loc` 的 `page-identity.js` 锚点改为 `:188-271`（文档级词法：可见性 + 惰性/外来内容配平）与 `:319-327`（结构证据：首个可见一级标题），`plan` 增记可见性判据，`ev` 增记 r7 四类反例与正向控制。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `probe-verdict.js:8,98` 仍只调 `page-identity.js` 导出的 `isNormalHomepage(obs, accountUid)` 与 `confirmHomepageIdentity`；`page-identity.js` 不 import 上层模块（`946⑤ 主页身份核验不重复解析上层已保证的 URL/平台/UID` 用例通过） | 无深引用内部路径、无读写对方内部字段；新增的 `foreignEnd`/`contentEnd`/`isHiddenElement`/`documentElements` 均未导出，不构成公开面 |
| **2 · 单一职责** | `page-identity.js` 承载「这个响应是否是该账号主页」一个问题：P 站 `preload-data` 结构（`hasProfileStructure`）与 Y/D 保存主页结构（`isNormalHomepage`）都属该问题，移走它则两处输出一起失效（共灭）；`documentElements` 是二者共用的唯一 HTML 词法 | 已读导出面（2 个导出）与全部调用方（`probe-verdict.js`）；无「顺手还做」的输出；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：`documentElements` 的元素栈是单次调用的局部变量，`foreignEnd`/`isHiddenElement` 输入→输出，不碰外部 | 快照 state=31 与 r6 一致，未新增模块级可变状态；无新增 `@state-holder` 需求 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` ＋ 3 个测试文件（均为既有文件内增补） | `CODE_COUNT=0`；最大 13860 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-12 与 P 站回归 | 删除 `elementText` 与旧扁平扫描，由「元素栈 + 配平 + 自闭合」一套词法取代；未在旧判据上叠黑名单/白名单或兼容分支，正常主页结构仍只有一个权威实现（`isNormalHomepage`），P 站结构仍只有一个权威实现（`hasProfileStructure`） |
| **4 · 不给不存在的东西加判定** | F-12 | 新增函数全部有生产调用方且未导出；可见性只判响应正文确实携带的渲染信号，不为「外部 CSS 可能隐藏」写回退分支；未对上层已保证的「平台/UID 已核实」重复校验 |
| **5 · 修改空间** | F-12 | 同一事实只在一处：HTML 词法＝`documentElements`，嵌套配平＝`foreignEnd`，可见性＝`isHiddenElement`，结构证据＝`isNormalHomepage`；将来调整可见性信号或结构位置只改一处，P/Y/D 两条路径与测试自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。`review-r7.md` 已关闭的项未改动其实现与用例；本轮写入限于实现、三个用例文件、三行账目、`rule-table.md`、验收矩阵、归属快照与本报告。
