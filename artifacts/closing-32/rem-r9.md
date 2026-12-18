# CLOSING-32 整改 r9（F-12）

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

对象：`artifacts/closing-32/review-r9.md` 的唯一阻断 **F-12**。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮只改 `src/server/account-health/page-identity.js`、两个承载用例的文件（§1 证据）、三行账目（148/156/158）。`probe-verdict.js`、`probe-runner.js`、`routes.js` 未改：分类与恢复仍只有一条权威链（`probe-verdict.js:98` → `probe-runner.js`）。

顺序：先补红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目与归属快照。红态见 §2.1。

## 1. 整改

### F-12 — 紧凑页正文无块级边界、失败词表越界、内容区 header 被当成站点布局

**根因**（`review-r9.md` §F-12 三条，逐一对应）：

1. **正文拼接丢失块级边界。** `documentElements` 的 `appendText` 把每个文本段原样追加到所有打开中的记录，`<h1>db-3</h1><p>Access denied</p>` 的 `body.text` 是 `db-3Access denied`。`FAILURE_NOTICE` 以 `\b` 起头，`3` 与 `A` 之间没有词边界，真正的拦截文案被漏掉；仅补一个源码换行就改变判定，说明判据落在「源码排版」而不是「用户看到的页面」。
2. **失败词表越界到账号主人的个人状态。** 同一正则应用到整页可见文字，且含裸 `currently unavailable` / `temporarily unavailable`。正常资料页写「I am currently unavailable for commissions」是资料内容，不是页面自报失败，却被判成维护/错误页，账号继续停用并进入复检。
3. **站点布局按元素名无条件继承。** `CHROME_ELEMENTS` 对 `header`/`nav`/`footer` 的**所有后代**生效，资料区 `article > header > h1` 被当成站点页眉排除，正常资料页找不到可见一级标题，同样继续停用。

**改法**（`src/server/account-health/page-identity.js`，仍是纯函数、不新增导出）：

1. **正文按渲染边界分行**（`:147-153` `TEXT_BOUNDARY_ELEMENTS`，`:252`、`:258` 在块级元素的开/闭标签处追加换行）：块级元素与 `br` 是文本边界，行内元素不是。`<h1>db-3</h1><p>Access denied</p>` 的 `body.text` 变为 `db-3\nAccess denied`，失败声明重新命中；`<span>db-</span><span>3</span>` 仍是 `db-3`。
2. **失败声明只收页面级表述**（`:324-342` `PAGE_SUBJECT` + `FAILURE_NOTICE`）：主语必须是 `service|site|website|page|server|profile|content|account` 本身（`the service is temporarily unavailable`），或本身只可能是错误页的文案（`access denied`、`just a moment`、`checking your browser`、`bad gateway`、`internal server error`、维护与加载失败短语）。账号主人的接稿状态不再命中。
3. **banner/contentinfo 按 HTML 语义判定**（`:205-212` `isChromeElement`，`:276` 使用）：`header`/`footer` 只有在不属于 `article`/`aside`/`main`/`nav`/`section` 时才是站点布局；`nav` 恒为布局。资料区自己的 `header` 回到正文证据里，站点页眉/页脚仍被排除。

**`[选择]`**（原件未写死证据位置、失败词表与布局边界，按 `AGENTS.md` §4.4 标注）：

- **选择 A**：只在**块级**元素与 `br` 处断行，不在所有元素边界断行。**理由**：这与用户看到的换行一致，且不会把行内元素拼出的标识切开。**替代方案**：在每个元素开闭处一律插空白——会把 `<span>db-</span><span>3</span>` 切成 `db- 3`，把真实账号名判成不匹配。
- **选择 B**：保留「页面不得自报失败」这条证据，但把词表收窄为页面级主语 + 明确错误文案。**理由**：G-CAND-163 要求「可靠判明页面是正常的账号主页结构而非登录/错误/验证码/拦截页」；r8 已用这条关掉两个错误页反例，删掉会回退。**替代方案**：① 整条删除——回退 r8 两个已关闭反例；② 保留裸 `currently unavailable`——就是本轮被否的误判。
- **选择 C**：`header`/`footer` 用 HTML 的 banner/contentinfo 规则判定。**理由**：这是「站点布局」在 HTML 里的定义，不引入平台专有模板。**替代方案**：① 维持「所有 header 后代都算布局」——本轮 `normalArticleHeader` 误判；② 只把 `body` 直接子级的 `header` 算布局——`<div><header>` 包裹的真实页眉会被当正文，方向更危险。
- **修正 r8 的 `[选择]` 记录**：r8 报告写「`<article>` 内的 `<header>` 也算布局，方向为 fail-closed」。本轮实测该方向会把正常资料页判成不确定（`review-r9.md` 第 3 行表格 `normalArticleHeader`），已按选择 C 改正，旧表述作废。
- **代价与剩余上限**：非英文错误页、或「不声明失败」的错误页仍可能通过——这类页面与真实资料页在单次 GET 正文里不可区分（与 r8 相同的剩余上限，平台专有结构 PENDING 前不叠加模板、不追加请求）。反向误判收窄到「资料正文里出现页面级主语 + unavailable」的句子，正常资料页不写这种句子。

**证据**：

- `tests/unit/account-health/155-normal-homepage-structure.test.mjs`（30 例）：新增 `F-12 紧凑拒绝访问页的块级边界不吞掉拦截文案`（紧凑 / 源码换行 / 嵌套块 / `br` 四形态）、`F-12 正常资料页的个人接稿状态不当作服务失败`（`currently` / `temporarily` / 对照三形态）、`F-12 资料区 article/section 内的一级标题仍可确认身份`、`F-12 行内元素拼出的账号名不被块级边界切开`。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（5 例）：新增 `155/F-12 紧凑拒绝访问页不误恢复，正常资料页不被误判`——每例独立夹具，真实回环 HTTP ＋ 临时库 ＋ 真实 `POST /api/accounts/<id>/action` 停用 ＋ `runDueProbes()`，断言 `verdict`、账号状态与 `nextDueAt` 三者一致。
- 红态见 §2.1；审核原复跑脚本实测见 §2.2。

**同类排查**：

- 全仓 `src/` 只有本模块从被探活页面正文提取文本：`documentElements` 是唯一文本累积点，`preloadData` 只读属性（`<meta>` 属性不受断行影响，946⑤ 词法用例全绿）。
- 断行同样作用于一级标题文本：`<h1><span>db-3</span> (profile)</h1>` 仍以 `db-3` 开头（用例 `F-12 行内元素拼出的账号名不被块级边界切开`）；`<h1><div>db-3</div></h1>` 的记录是 `\ndb-3\n`，由 `namesAccount` 的 `trim()` 归一（独立核对 `isNormalHomepage=true`）。
- 站点布局的既有反例（`header`/`nav`/`footer` × 正文为空/正文报加载失败）与正向控制（页眉回显账号名的正常资料页）仍全绿；`main` 内的 `nav` 仍是布局（独立核对 `navInsideMain=false`）。
- 已观察、本轮不改：`hasPasswordInput` 仍把 `password` 输入当登录页信号（fail-closed，属登录页证据而非 F-12 三条），与本轮范围无关。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`。

### 2.1 红态 → 绿态

实现修改**之前**运行单元用例文件（r8 工作树 ＋ 本轮新增用例，日志 `artifacts/closing-32/rem-r9-red.log`）：

```
node --test --test-concurrency=1 tests/unit/account-health/155-normal-homepage-structure.test.mjs
→ ℹ tests 30 / pass 27 / fail 3

✖ F-12 紧凑拒绝访问页的块级边界不吞掉拦截文案     actual: 'success', expected: 'uncertain'  (compact)
✖ F-12 正常资料页的个人接稿状态不当作服务失败     actual: 'uncertain', expected: 'success'  (currentlyUnavailable)
✖ F-12 资料区 article/section 内的一级标题仍可确认身份  actual: 'uncertain', expected: 'success'  (articleHeader)
```

三例正好对应 `review-r9.md` 表格里三个不符样本（`compactError`、`normalCommissionStatus`、`normalArticleHeader`）。同一实现上集成文件实测（日志 `artifacts/closing-32/rem-r9-red-integration.log`）：

```
node --test --test-concurrency=1 tests/integration/b03/155-saved-homepage-maintenance.test.mjs
→ ℹ tests 5 / pass 4 / fail 1
✖ 155/F-12 紧凑拒绝访问页不误恢复，正常资料页不被误判  actual: 'success', expected: 'uncertain'
```

红态复现方式：`artifacts/closing-32/scratch/revert-r8.mjs` 把 r9 实现按六处替换退回 r8 形态（每处替换都断言命中），量完立即还原；还原后 `page-identity.js` 的 SHA-256 为 `A7A8CA29A06CBB375039C3EEEB8629689016F6C2645520F5BF09FEF7B68EE2E4`，与退回前一致。

实现后同一命令：单元 `ℹ tests 30 / pass 30 / fail 0`；集成 `ℹ tests 5 / pass 5 / fail 0`；两文件合并复跑 `ℹ tests 35 / pass 35 / fail 0`。正向控制（个人接稿状态、`article`/`section` 标题、行内拼名、站点页眉排除、隐藏/模板/失败声明等既有 26 例）全部通过，证明修复未把恢复链判死，也未放松 r4—r8 已关闭的反例。

### 2.2 审核原复跑脚本（`review-r9.md` §F-12 独立复跑）

按报告原文执行同一脚本（回环 HTTP ＋ 临时库 ＋ 真实停用 ＋ `runDueProbes()`），`<title>` 统一为 `db-3 - Danbooru`：

```
compactError          uncertain disabled 1703196800000
sameErrorWithNewline  uncertain disabled 1703196800000
normalCommissionStatus success  active   0
normalProfileControl   success  active   0
normalArticleHeader    success  active   0
ℹ tests 5 / pass 5 / fail 0
```

两例拒绝访问页保持停用且 `nextDueAt≠0`；三个正常资料页恢复 `active` 且复检清零。

### 2.3 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health
  全部 78 个文件 ＋ 946⑤ 词法/生产 baseUrl、878 登录故障、835 主页证据、946 资料页、945 settle>
→ tests 363 / pass 363 / fail 0 / cancelled 0 / skipped 0，退出 0（37.8s）
```

覆盖探活分类/计划/路由/runner、真实停用-恢复链、P 站画师接口二次核验与 `meta` 词法（`documentElements` 的唯一其他消费者）。

### 2.4 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r9-full-test.log`，Node v24.21.0，PATH 含 `C:\Users\24964\.cache\codeartsdoer\bin`，rg 14.1.1）：

```
ℹ tests 3262 / pass 3261 / fail 0 / cancelled 0 / skipped 1
ℹ duration_ms 751240.6416
EXIT=0
```

与 r8 的 3257 相比 +5：本轮新增 4 个单元用例与 1 个集成用例。`skipped 1` 为既有环境跳过用例（端口池候选全被占用），与 r8 相同，未因本轮改动新增跳过。

首轮全仓（未把 `rg` 加回 PATH）实得 `fail 1`，唯一失败是 `artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 的 `spawnSync rg ENOENT`——本机 PATH 未含 `rg`，与 r8 首轮同因、与本轮改动无关；把 rg 目录加回 PATH 后同一命令复跑见上。

### 2.5 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`page-identity.js` 17669 B、`tests/unit/account-health/155-normal-homepage-structure.test.mjs` 19901 B、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 12382 B。三者均未超限；单元用例文件为既有文件内增补（+4 例，16523 B → 19901 B），未压缩、未代码生成、未 `--no-verify`、未上调阈值。本轮未新建文件：两个用例文件在 r8 工作树中已存在（CLOSING-32 系列尚未提交，`git status` 显示为 `??`），本轮只在其中增补用例；`src/`、`tests/` 无新增路径。

### 2.6 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r8 相同（2141）：本轮未新增导出（`TEXT_BOUNDARY_ELEMENTS`、`SECTIONING_ELEMENTS`、`isChromeElement`、`PAGE_SUBJECT`、`FAILURE_NOTICE` 均为模块内部符号），无 test-only 键。

### 2.7 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r9.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块数与状态持有者与 r8 相同（520 / 31）：本轮无新模块、无新增 `extends`、无模块级可变状态（`TEXT_BOUNDARY_ELEMENTS` 等为只读常量集合）。快照中 `page-identity.js` 仍只有两个导出（`isNormalHomepage`、`confirmHomepageIdentity`），唯一 import 为 `pixiv-user-verdict.js`，生产消费方仍是 `probe-verdict.js:8`。

账目：`artifacts/closing-32/rows-update-r9.json` 记录 3 行（148/156/158），由 `build-rows-update-r9.py` 从现行 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（`OK fill=3 csv=3`）。改动内容：`loc` 的 `page-identity.js` 锚点改为 `:109-132`（唯一 HTML 记号扫描）、`:218-280`（文档级词法：可见性、隐藏后代文本、块级分行、布局按分段内容判定）、`:356-365`（结构证据：两处自报身份 + 页面级失败/维护声明）；`plan` 增记块级分行与页面级失败声明；`ev` 增记 r9 反例与正向控制。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

三载体核对：`fill.json` / 验收矩阵 CSV / `rule-table.md` 对 148、156、158 的 `loc`、`plan`、`ev`、`status` 逐字一致（3/3 × 3 行）；验收矩阵 555 行、原件 536 行的前六列逐行一致（0 差异）。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `probe-verdict.js:8,98` 仍只调 `page-identity.js` 导出的 `isNormalHomepage(obs, accountUid)` 与 `confirmHomepageIdentity`；本模块仍只 import `../platform/pixiv-user-verdict.js` | 无深引用内部路径、无读写对方内部字段；新增的 `TEXT_BOUNDARY_ELEMENTS`/`SECTIONING_ELEMENTS`/`isChromeElement`/`PAGE_SUBJECT`/`FAILURE_NOTICE` 全部未导出，不构成公开面 |
| **2 · 单一职责** | `page-identity.js` 仍只回答「这个响应是否是该账号主页」：P 站 `preload-data` 结构（`hasProfileStructure`）与 Y/D 保存主页结构（`isNormalHomepage`）都属该问题，移走它则两处输出一起失效（共灭）；`documentElements` 是二者共用的唯一文档词法 | 已读导出面（2 个导出）与全部调用方（`probe-verdict.js`）；本轮没有新增输出种类；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：元素栈、`hidden`/`chrome` 帧标记都是单次调用的局部变量；断行只改局部记录字符串 | 快照 state=31 与 r8 一致，未新增模块级可变状态；新增集合与正则均为只读常量，正则不带 `g`，无跨调用状态 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` ＋ 2 个既有测试文件内增补 | `CODE_COUNT=0`；最大 19926 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-12 三条 | 没有在旧判据上叠白名单或旁路：`FAILURE_NOTICE` 与 `isChromeElement` 是**替换**原实现，不是在其后追加例外；块级分行改在唯一的文本累积点，`probe-verdict.js`/`probe-runner.js` 一行未动，恢复仍只有一条权威链 |
| **4 · 不给不存在的东西加判定** | F-12 三条 | 新增符号全部有生产调用方且未导出；`PAGE_SUBJECT` 只用于本正则，`SECTIONING_ELEMENTS` 只用于 `isChromeElement`；没有对上层已保证的「平台/UID 已核实」重复校验；没有为「以后可能」写回退分支 |
| **5 · 修改空间** | F-12 三条 | 同一事实只在一处：HTML 记号＝`nextToken`，内容越过＝`contentEnd`，可见性＝`isHiddenElement`＋帧标记，文本边界＝`TEXT_BOUNDARY_ELEMENTS`，布局＝`isChromeElement`，失败声明＝`FAILURE_NOTICE`，结构证据＝`isNormalHomepage`；调整任一规则只改一处，P/Y/D 两条路径与测试自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。本轮写入限于实现、两个用例文件、三行账目、`rule-table.md`、验收矩阵、归属快照 `contract-snapshot-rem-r9.json`、`rows-update-r9.json`、`build-rows-update-r9.py`、红态/全仓测试日志（`rem-r9-red.log`、`rem-r9-red-integration.log`、`rem-r9-full-test.log`）与本报告。
