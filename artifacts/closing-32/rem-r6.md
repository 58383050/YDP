# CLOSING-32 整改 r6（F-12）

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

对象：`artifacts/closing-32/review-r6.md` 的唯一阻断 **F-12**（F-01、F-05 已在该报告关闭，本轮未改其实现与测试）。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

顺序：先补/更新红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目（`fill.json`、`rule-table.md`、验收矩阵）与归属快照。红态均为「实现修改前实际运行新用例」，见 §2.1。

## 1. 整改

### F-12 — 标题首部文本不足以确认正常主页

**根因（按 REVIEW.md §4.1 熔断重设计，不再局部补丁）**：F-12 在 r4（正文子串/链接目标）、r5（标题句中提及）之后第三次以同一根因阻断，说明问题不在「再收紧哪一处文本」，而在证据模型本身——旧实现从原始 HTML 里取**任意一处**文本出现（`<title>` 首段 **或** `<h1>` 起始）就判正常主页，且用裸正则扫描原始 HTML。因此：可显示的错误标题（`db-3 - Service temporarily unavailable`）、不可显示的注释旧标题（`<!-- <h1>db-3</h1> -->`）、另一账号的标识前缀（`db-3-archive`）都能成为成功证据，`probe-verdict.js:94-105` 据它放行、`probe-runner.js:57-71` 随后解除停用。G-CAND-155、G-CAND-162–165 要求「可靠判明页面是正常的账号主页结构」。

**改法**（`src/server/account-health/page-identity.js`）：

1. **单一 HTML 词法**（`:33-215`）：把原先只服务 `meta` 的文档级扫描提升为唯一解析点 `documentElements(html, wanted)`（`:161-215`），按真实元素顺序越过注释、声明、结束标签与原始文本，产出每个真实元素的属性表与**文本内容**（`elementText`，`:113-159`）。`preloadData`（`:217-222`）与新结构证据都消费同一次解析，不再各写一套。
2. **身份证据改为两处独立结构位置共同确认**（`:245-269`）：文档标题与**首个可见**一级标题都必须以该账号名开头（`namesAccount`，`:251-255`）。单处提及只说明页面处理的是该地址，不证明当前页面就是该账号主页。
3. **账号名边界按账号名可继续字符判定**（`:249`）：`[A-Za-z0-9_.-]` 之后才算不同名——`db-3-archive` 不再被当作 `db-3`。
4. **惰性/外来内容不参与自报身份**（`:105-111`、`:202-207`、`:209-213`）：`template` 内容不渲染，`svg`/`math` 内的 `title` 不是文档标题，整段越过。注释/原始文本/属性引号区间内文本同理不作元素。
5. **登录表单判据改走同一词法**（`:257-260`）：`input` 元素的 `type=password` 属性，而非裸正则——注释里的伪输入框不再把真实主页误判成登录页（方向为 fail-closed，见 §1「同类排查」）。
6. 删除旧实现整段：`TITLE_TEXT`/`H1_TEXT`/`ID_CHAR`/`startsWithIdentity`/`hasIdentityStructure`/`PASSWORD_INPUT`/`isLoginFormPage`/`metaAttributes`/`skipRawText`；`/<body\b/i` 裸正则改为真实 `body` 元素；冗余的「非空 `<title>`」检查由身份判据涵盖，不再重复校验。

**`[选择]`**（原件未写死具体证据位置，按 AGENTS.md §4.4 标注）：

- **选择**：正常主页结构＝真实 `body` ＋ 非登录表单 ＋ 文档标题与首个可见一级标题**两处**独立位置都自报该账号名。
- **理由**：单处文本可被维护/错误页回显（r6 反例）；两处独立结构位置一致，才排除「页面只是提到该地址」。不依赖任何平台专有模板，符合 G-CAND-165「不把 Pixiv 模板套到 P/Y/D」。
- **替代方案**：① 只认标题（r5 实现，被 r6 反例推翻）；② 认平台专有容器（Danbooru/Moebooru 专有 class），但 G-CAND-165 明示「具体结构…细则尚 PENDING」，臆造即越权；③ 追加平台资料 API 二次核验，但 G-CAND-162 明示「不新增平台访问动作」，且 G-CAND-163 不要求从资料 API 读 UID。
- **代价**：真实页面若缺一级标题、或标题不以账号名开头，保持 `uncertain`。G-CAND-163 明确「不得以形式上的 HTTP200 推定通过，保持不确定」，故这是规则要求的方向；恢复能力未封死——两处自报身份的正常主页照常恢复（§2.1 正向控制）。
- **边界字符集选择**：`[A-Za-z0-9_.-]` 视为账号名可继续字符；替代方案是 r5 的「仅字母数字」，已被 `db-3-archive` 反例推翻。

**证据**：

- 新增 `tests/unit/account-health/155-normal-homepage-structure.test.mjs`（14 例）：r6 四类反例——`F-12 标题带账号标识但一级标题是维护文案不判恢复`、`F-12 注释中的旧一级标题不提供主页身份证据`、`F-12 另一账号的标识前缀不判为同一账号主页`、`F-12 仅标题自报账号标识、一级标题为通用文案时不判恢复`；同类——`F-12 惰性与外来内容不提供主页身份证据`（`template` / `svg` 内 title）；r4/r5 反例回归——回显 URL、UID 子串、重试链接、标题句提及、登录表单、200 错误页、空 HTML；正向控制——`F-12 标题与一级标题共同自报账号标识仍判恢复`（`<h1>db-3 (profile)</h1>`，证明判据是「以账号名开头」而非「完全相等」）。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（2 例，真实回环 HTTP ＋ 临时库 ＋ 真实 `/api/accounts/<id>/action` 停用 ＋ `runDueProbes()`）：新增 `155/F-12 标题带标识的维护页/注释旧标题/他人标识前缀都不判恢复`，同一停用账号连续三页实测 `verdict=uncertain`、`state=disabled`、`nextDueAt≠0`，随后两处自报身份的正常主页恢复为 `active`。
- 红态（实现修改前实跑，§2.1）：5 例 fail（`actual: 'success'`）；惰性/外来内容 1 例 fail（`actual: 'success'`）。

**同类排查**：全仓 `src/` 检索 `<title`、`<h1`、`type=…password`、`<body` 只命中本模块与 `src/web` 自身页面（`index.html`、`CookieImport.vue`），无第二处从被探活页面正文提取身份的实现。`src/server/platform/artist-record-links.js:80-119` 的链接词法本就按真实标签/注释/原始文本解析，无需改动。`PASSWORD_INPUT` 旧正则的失败方向是误拒（注释里的伪输入框使真实主页无法恢复），本轮一并改走同一词法，方向变为正确解析真实元素。

**取舍说明**：结构证据的强度上限受「单次 GET 响应正文」限制——正文里两处独立位置都自报该账号名的页面，与真实主页在内容上不可区分；再细分只能靠平台专有模板（原件 PENDING，禁止臆造）或追加请求（G-CAND-162 禁止）。此上限已写入 §1 `[选择]`。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`/`NO_PROXY`。

### 2.1 红态 → 绿态

实现修改**之前**运行 `tests/unit/account-health/probe-verdict.test.js` ＋ `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`：

```
ℹ tests 39 / pass 34 / fail 5
✖ 155/F-12 标题带标识的维护页/注释旧标题/他人标识前缀都不判恢复
✖ F-12 标题带账号标识但一级标题是维护文案不判恢复          actual: 'success'
✖ F-12 注释中的旧一级标题不提供主页身份证据                actual: 'success'
✖ F-12 另一账号的标识前缀不判为同一账号主页                actual: 'success'
✖ F-12 仅标题自报账号标识、一级标题为通用文案时不判恢复    actual: 'success'
```

第二轮（惰性/外来内容用例先于该判据落地）：`ℹ tests 38 / pass 37 / fail 1`，`✖ F-12 惰性与外来内容不提供主页身份证据 actual: 'success'`。

实现后同一命令（含拆分后的用例文件）：`ℹ tests 40 / pass 40 / fail 0`（本轮复跑一致）。正向控制两例均 `success`，证明修复未把整条恢复链判死。

红态与独立审核一致：`review-r6.md` §F-12 的实测表在修复前记录同一组页面为 `success`／账号转 `active`（`db-3 - Service temporarily unavailable`＋`<h1>Maintenance</h1>`、注释内旧标题、`db-3-archive` 前缀），与本轮红态同源；本轮红态是同一判定点在实现修改前的实际输出，非推断。

### 2.2 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health、
tests/integration/account-health 全部文件 ＋ 946⑤ 词法/生产 baseUrl、835 主页证据、831 member.php>
→ files=80，tests 383 / pass 383 / fail 0 / skipped 0，退出 0（36496.0498 ms）
```

文件清单由 `tests/unit/b03`、`tests/integration/b03`、`tests/unit/account-health`、`tests/integration/account-health` 递归取 `*.test.{js,mjs}`，加 `946-meta-attr-lexer`、`946-debt11-production-baseurl`、`835-homepage-evidence`、`831-member-php-p-api-verification` 四个直接消费方用例。

覆盖探活分类/计划/路由/runner、真实停用-恢复链、P 站画师接口二次核验与 `meta` 词法（`documentElements` 的唯一其他消费者）。

### 2.3 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r6-full-test.log`，Node v24.21.0）：

```
ℹ tests 3242 / pass 3241 / fail 0 / cancelled 0 / skipped 1
ℹ duration_ms 750179.7824
EXIT=0
```

`skipped 1` 为既有环境跳过用例：`r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`；`review-r6.md` 的全量同为 1 skipped，未因本轮改动新增跳过。

**环境前提（如实记录）**：仓库内 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 是 B06 历史证据用例，被 `node --test` 默认发现规则一并执行；它用 `execFileSync('rg', …)` 检索残留实现。本会话 PATH 初始无 `rg`，首轮全仓运行仅此 1 例以 `spawnSync rg ENOENT` 失败（单独复跑该文件可复现同一 ENOENT，与被改用例无关）；把 `C:\Users\24964\.cache\codeartsdoer\bin`（ripgrep 14.1.1）加入 PATH 后该用例通过，上表为加入后的完整实跑。`review-r6.md` 记录的环境同样带 `rg`（15.2.0），前提一致。

### 2.4 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`page-identity.js` 11552 B、`tests/unit/account-health/probe-verdict.test.js` 11874 B、`tests/unit/account-health/155-normal-homepage-structure.test.mjs` 8652 B、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 5440 B。

**按功能边界拆分**：F-12 的「保存主页结构证据」用例原在 `probe-verdict.test.js` 内，加入 r6 反例后该文件达 22066 B（超限）。按功能边界把结构证据整块移入 `155-normal-homepage-structure.test.mjs`（seq 155/163 前缀），原文件只留三态分类与 URL/查询串身份用例（24 例）。未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.5 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r5 相同（2141）：本轮未新增导出（`namesAccount`/`hasPasswordInput`/`documentElements`/`elementText` 均为模块内部函数），无 test-only 键。

### 2.6 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r6.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块数与状态持有者与 r5 相同（520 / 31）：本轮无新模块、无新增 `extends`、无模块级可变状态。

账目：`artifacts/closing-32/rows-update-r6.json` 记录 3 行（148/156/158），由 `build-rows-update-r6.py` 从现行 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`；独立解析比对 `match=true`（loc/plan/ev/status 逐字一致，3/3，矩阵 555 行）。改动内容：`loc` 的 `page-identity.js` 锚点改为 `:161-215`（文档级词法）与 `:245-269`（结构证据），`ev` 的 F-12 用例路径改为 `tests/unit/account-health/155-normal-homepage-structure.test.mjs` 并补 r6 反例，`plan` 增记两处独立位置判据。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `probe-verdict.js:8,98` 仍只调 `page-identity.js` 导出的 `isNormalHomepage(obs, accountUid)` 与 `confirmHomepageIdentity`；`page-identity.js` 不 import 上层模块（`parseHomepageUrl`/`sameAccount` 仍不在其中，`946⑤ 主页身份核验不重复解析…` 用例通过） | 无深引用内部路径、无读写对方内部字段；新增的 `documentElements`/`elementText`/`namesAccount`/`hasPasswordInput` 均未导出，不构成公开面 |
| **2 · 单一职责** | `page-identity.js` 承载「页面身份证据」一个问题：P 站 `preload-data` 结构（`hasProfileStructure`）与 Y/D 保存主页结构（`isNormalHomepage`）都属「这个响应是否是该账号主页」，移走该问题则两处输出一起失效（共灭）；`documentElements` 是二者共用的唯一 HTML 词法，不再有两套扫描 | 已读导出面（2 个导出）与全部调用方（`probe-verdict.js`）；无「顺手还做」的输出；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：`documentElements`/`elementText`/`namesAccount`/`hasPasswordInput` 输入→输出，不碰外部 | 快照 state=31 与 r5 一致，未新增模块级可变状态；无新增 `@state-holder` 需求 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` ＋ 3 个测试文件（其中 1 个为按功能边界新拆） | `CODE_COUNT=0`；最大 11874 B；拆分按功能边界，未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-12 | 删除整段旧证据实现（`TITLE_TEXT`/`H1_TEXT`/`ID_CHAR`/`startsWithIdentity`/`hasIdentityStructure`/`PASSWORD_INPUT`/`isLoginFormPage`/`metaAttributes`/`skipRawText`），由一套词法＋一处判据取代；未在旧判据上叠黑名单或兼容分支，正常主页结构只有一个权威实现 |
| **4 · 不给不存在的东西加判定** | F-12 | 删除裸正则 `<body`/`<title>`/`<h1>`/password 四处重复解析与冗余的「非空 title」校验；新增函数全部有生产调用方且未导出；未对上层已保证的「平台/UID 已核实」重复校验 |
| **5 · 修改空间** | F-12 | 同一事实只在一处：HTML 词法＝`documentElements`，账号名边界＝`IDENTITY_CONTINUATION`/`namesAccount`，结构证据＝`isNormalHomepage`；证据位置或边界字符变化只改一处，P/Y/D 两条路径与测试自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。F-01、F-05 的实现与用例未改动，其关闭结论沿用 `review-r6.md`。
