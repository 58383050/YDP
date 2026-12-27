# CLOSING-32 整改 r10（F-12）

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

对象：`artifacts/closing-32/review-r10.md` 的唯一阻断 **F-12**。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮只改 `src/server/account-health/page-identity.js`、新增 1 个单元用例文件、在既有集成用例文件内增补 1 例、三行账目（148/156/158）。`probe-verdict.js`、`probe-runner.js`、`routes.js` 未改：分类与恢复仍只有一条权威链（`probe-verdict.js:98` → `probe-runner.js`）。

顺序：先补红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目与归属快照。红态见 §2.1。

## 1. 整改

### F-12 — 四个反例的根因

`review-r10.md` §「同一功能链仍有误恢复及正常页回归」的 8 个样本里，4 个与期望相反，逐条对应：

1. **无主语告示漏拦**（`standaloneMaintenance`：`<p>Temporarily unavailable. Please try again later.</p>` 实际 `success/active/0`）。r9 把 `unavailable` 族收窄成「必须带页面主语」（`PAGE_SUBJECT\s+...unavailable`），无主语的独立告示没有主语 → 不命中 → 判恢复。**判据落在了「句子有没有主语」，而不是「用户看到的是错误页」。**
2. **同一词表越界到账号主人的接稿页**（`commissionPageStatus`：`My commission page is temporarily unavailable while I update prices.` 实际 `uncertain/disabled`）。旧正则是整页裸子串匹配，`page is temporarily unavailable` 出现在 `My commission page …` 里就命中；主语其实是账号主人的另一个页面，不是当前文档。
3. **字符引用未解码**（`renderedAccessDenied`：`<p>Access&nbsp;denied</p>` 实际 `success/active/0`）。`FAILURE_NOTICE` 直接吃源码文本；渲染后是 `Access denied`，源码里 `&nbsp;` 不含 `\s`。同一页面只把实体改成普通空格（`literalAccessDeniedControl`）就命中，证明判据落在源码写法上。
4. **隐藏空元素仍产生换行**（`hiddenBreakInIdentity`：`<h1><span>db-</span><br hidden><span>3</span></h1>` 实际 `uncertain/disabled`）。`documentElements` 在开标签处**先** `appendText('\n')`、**后**判可见性；`br` 是空元素、不入元素栈，祖先隐藏检查拦不住它自己的 `hidden`，可见名 `db-3` 被切成 `db-\n3`，随后账号名校验失败。

### 改法（`src/server/account-health/page-identity.js`，仍是纯函数、不新增导出）

1. **字符引用按渲染结果解码**（`:9-23` `ENTITIES` + `decodeEntities`）：数字引用（`&#160;`/`&#xA0;`/`&#32;`）按码点解码，命名引用登记会改变正文词边界的几个（`quot/apos/lt/gt/amp` 与空白族 `nbsp/ensp/emsp/thinsp`）；非法码点（0、代理区、超界）原样保留。单次扫描，`&amp;nbsp;` 不会被二次解码。
2. **失败告示分两族**（`:327-352` `FAILURE_NOTICE`、`:354-368` `PAGE_UNAVAILABLE`）：
   - 明确错误文案（`access denied`、`just a moment`、加载失败、维护短语）在可见正文任意位置都算；
   - `unavailable` 族只在**子句起点**成立：① 主语是当前文档（限定词与名词必须相邻，`this page` / `the service` / `our site`，子句起点的裸名词如 `Service temporarily unavailable` 也算），② 或无主语的独立告示（`Temporarily unavailable.`），且后面不接目的/原因补语（`for commissions`、`while I update prices`）。
3. **文本累积点先判可见性再断行**（`:262-267`、`:280-285`）：开标签先算 `hidden = hiddenNow() || isHiddenElement(attrs)`，不可见元素既不并入文本也不产生换行；空元素分支复用同一 `hidden`。隐藏的 `br` 不再切开可见名，隐藏的 `<p>`/`<div>` 同样不再断行。
4. **判定入口只解码一次**（`:381-392`）：标题与正文各解码一次后拼成同一段文本，两个正则共用；不再出现「标题解码、正文不解码」的不一致。

### `[选择]`（原件未写死失败文案的识别方式与字符引用处理，按 `AGENTS.md` §4.4 标注）

- **选择 A**：字符引用按**渲染结果**解码（数字引用 + 常见命名引用），而不是只把 `&nbsp;` 换成一个空格。**理由**：用户看到的是解码结果；只补一个实体就是下一轮同类反例的入口（`&#160;`/`&#32;`/`&ensp;` 与 `&nbsp;` 是同一类）。**替代方案**：只替换 `&nbsp;`——r9 实现上实测 6 个字符引用形态（`&nbsp;`/`&#160;`/`&#xA0;`/`&#32;`/`&ensp;`/`&emsp;`）全部 `success`，只补一个仍留 5 个（日志 `rem-r10-r9-charrefs.log`）。
- **选择 B**：`unavailable` 族按「子句起点 + 当前文档主语 / 无主语告示」判定，不用整页裸子串。**理由**：这是「页面级 vs 资料内容」的语言事实——`I am currently unavailable` 的主语是人，`my commission page is temporarily unavailable` 的主语是另一个页面。**替代方案**：① 保留整页 `page … unavailable`——`commissionPageStatus` 误判；② 整族删除——`standaloneMaintenance` 误恢复，r8/r9 的「Service temporarily unavailable」反例一起回退。
- **选择 C**：无主语告示后接目的/原因补语（`for/to/while/as/because/…`）时不算页面失败。**理由**：`Temporarily unavailable for commissions` 是账号主人的服务状态；页面告示是 `Temporarily unavailable. Please try again later.`。**替代方案**：不看补语——正常资料页的裸状态行会被判成维护页，与 r10 的误判同类。
- **选择 D**：在唯一的文本累积点先判可见性再断行，而不是给 `br` 单独加例外。**理由**：HTML 渲染事实是「不可见元素不渲染」，`<p hidden>` 同样不应断行；只给 `br` 加例外会把同一事实写成两处。**替代方案**：`br` 专用判断——与 `isHiddenElement` 重复，且漏掉 `<p hidden>`。
- **代价与剩余上限**：非英文错误页、正文不写任何失败文案的错误页仍不可区分（与 r8/r9 相同，平台专有错误结构 PENDING 前不叠加模板、不追加请求）。无主语且无补语的裸「Currently unavailable」会被当作页面告示（fail-closed：证据不足按 G-CAND-155/163 保持不确定）。正文以代码/引文形式展示的错误文案（含转义写法）同样会被当作页面告示——方向为 fail-closed，与 r9 相同。

### 证据

- `tests/unit/account-health/155-page-failure-notice.test.mjs`（6 例，新建）：`155/F-12 无主语的页面维护告示不判恢复`（带重试句 / 紧凑 / currently / 重试链接）、`155/F-12 当前文档作主语的失败告示不判恢复`（this page / the service / our site / 带相对从句的 requested page）、`155/F-12 资料正文的接稿页状态不当作页面失败`（接稿页状态 + 对照 / 无主语 for commissions / for requests / the artist）、`155/F-12 字符引用渲染的拦截文案不判恢复`（nbsp / 十进制 / 十六进制 / `&#32;` / ensp / emsp / 普通空格 / 挑战页）、`155/F-12 隐藏的换行元素不切开可见账号名`（hidden / hidden="hidden" / 行内对照 / 隐藏块内的 br）、`155/F-12 隐藏的维护告示不参与页面判定`。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（6 例）：新增 `155/F-12 无主语维护告示与字符引用拦截页不误恢复，接稿页状态与隐藏换行不误判`——每例独立夹具，真实回环 HTTP ＋ 临时库 ＋ 真实 `POST /api/accounts/<id>/action` 停用 ＋ `runDueProbes()`，断言 `verdict`、账号状态与 `nextDueAt` 三者一致。
- 红态见 §2.1；审核原复跑脚本实测见 §2.2。

### 同类排查

- **其他字符引用形态**：`&#160;`、`&#xA0;`、`&#32;`、`&ensp;`、`&emsp;` 与 `&nbsp;` 并列进同一用例，同一解码器覆盖；`&amp;nbsp;` 单次扫描不二次解码。
- **其他不可见边界元素**：`<p hidden>`/`<div hidden>` 同样不再产生换行（改动在唯一的文本累积点，不在 `br` 上）；隐藏的维护告示用例证明不可见文本仍不参与判定。
- **其他当前文档主语**：带相对从句的 `The page you requested is temporarily unavailable` 与 `the service`/`our site` 并列覆盖。
- **`decodeEntities` 的另一消费点**：`hasProfileStructure` 的 `meta-preload-data` 随同一解码器变化（数字引用现在也解码）；`946⑤` 词法/生产 baseUrl 用例与 `946 资料页` 集成用例全绿（§2.3）。
- **已观察、本轮不改**：`hasPasswordInput` 仍把任意 `password` 输入当登录页信号（fail-closed，属登录页证据而非 F-12），与本轮范围无关。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0 / ripgrep 14.1.1（PATH 含 `C:\Users\24964\.cache\codeartsdoer\bin`）。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`。

### 2.1 红态 → 绿态

红态复现方式：`artifacts/closing-32/scratch/revert-r10.mjs` 把 r10 实现按五处替换退回 r9 形态（每处替换都断言命中），量完立即还原；还原后 `page-identity.js` 的 SHA-256 为 `CFB89BC8C1814969F91A74D7A44053105194B032F7C64E0D497BBF175A068708`，与退回前一致。

退回后直接走分类入口的 8 样本复跑（`artifacts/closing-32/scratch/repro-r10.mjs`）：

```
FAIL standaloneMaintenance      want=uncertain got=success/same_account_homepage
PASS explicitPageErrorControl   want=uncertain got=uncertain/not_normal_homepage
FAIL renderedAccessDenied       want=uncertain got=success/same_account_homepage
PASS literalAccessDeniedControl want=uncertain got=uncertain/not_normal_homepage
FAIL commissionPageStatus       want=success   got=uncertain/not_normal_homepage
PASS commissionPageControl      want=success   got=success/same_account_homepage
FAIL hiddenBreakInIdentity      want=success   got=uncertain/not_normal_homepage
PASS inlineIdentityControl      want=success   got=success/same_account_homepage
bad=4/8
```

与 `review-r10.md` 表格的 4 个不符样本逐一对应。同一退回实现上，字符引用族的 6 个形态（`&nbsp;`/十进制/十六进制/`&#32;`/`&ensp;`/`&emsp;`）全部被判 `success`（`leaked=6/6`，日志 `rem-r10-r9-charrefs.log`）——证明只补 `&nbsp;` 不够。同一退回实现上跑本轮用例（日志 `rem-r10-red-unit.log`、`rem-r10-red-integration.log`）：

```
node --test --test-concurrency=1 tests/unit/account-health/155-page-failure-notice.test.mjs
→ ℹ tests 6 / pass 1 / fail 5
✖ 无主语的页面维护告示不判恢复        actual 'success'    expected 'uncertain'
✖ 当前文档作主语的失败告示不判恢复    actual 'success'    expected 'uncertain'  (requestedPage)
✖ 资料正文的接稿页状态不当作页面失败  actual 'uncertain'  expected 'success'    (commissionPage)
✖ 字符引用渲染的拦截文案不判恢复      actual 'success'    expected 'uncertain'  (nbsp)
✖ 隐藏的换行元素不切开可见账号名      actual 'uncertain'  expected 'success'    (hiddenBr)

node --test --test-concurrency=1 tests/integration/b03/155-saved-homepage-maintenance.test.mjs
→ ℹ tests 6 / pass 5 / fail 1
✖ 155/F-12 无主语维护告示与字符引用拦截页不误恢复…  actual 'success' expected 'uncertain'
```

实现后同一命令：单元 `ℹ tests 6 / pass 6 / fail 0`、集成 `ℹ tests 6 / pass 6 / fail 0`；四文件合并复跑（含既有 `155-normal-homepage-structure` 30 例与 `probe-verdict` 24 例）`ℹ tests 66 / pass 66 / fail 0`，退出 0（日志 `rem-r10-targeted.log`）。正向控制（当前文档主语、接稿页状态、行内拼名、隐藏/模板/失败声明等既有 60 例）全部通过，证明修复未把恢复链判死，也未放松 r4—r9 已关闭的反例。

### 2.2 审核原复跑脚本（`review-r10.md` §「独立复跑」）

按报告原文执行同一脚本（回环 HTTP ＋ 临时库 ＋ 真实停用 ＋ `runDueProbes()`），`<title>` 统一为 `db-3 - Danbooru`（脚本落盘 `artifacts/closing-32/scratch/review-r10-repro.ps1`，日志 `rem-r10-review-script.log`）：

```
standaloneMaintenance       uncertain disabled 1703196800000
explicitPageErrorControl    uncertain disabled 1703196800000
renderedAccessDenied        uncertain disabled 1703196800000
literalAccessDeniedControl  uncertain disabled 1703196800000
commissionPageStatus        success   active   0
commissionPageControl       success   active   0
hiddenBreakInIdentity       success   active   0
inlineIdentityControl       success   active   0
ℹ tests 8 / pass 8 / fail 0
```

四个错误/维护页保持停用且 `nextDueAt≠0`；四个正常资料页恢复 `active` 且复检清零。

### 2.3 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health、
  tests/integration/account-health 全部文件 ＋ 946⑤ 词法/生产 baseUrl、946 资料页、835 主页证据、
  831 member.php 平台核验>
→ 82 个文件，tests 411 / pass 411 / fail 0 / cancelled 0 / skipped 0，退出 0（37.7s，日志 rem-r10-consumers.log）
```

覆盖探活分类/计划/路由/runner、真实停用-恢复链、P 站画师接口二次核验与 `meta` 词法（`documentElements` 的唯一其他消费者）。

### 2.4 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r10-full-test.log`，Node v24.21.0，PATH 含 `C:\Users\24964\.cache\codeartsdoer\bin`，rg 14.1.1）：

```
ℹ tests 3269 / pass 3268 / fail 0 / cancelled 0 / skipped 1 / todo 0
ℹ duration_ms 745997.388
EXIT=0
```

与 r9 的 3262 相比 +7：本轮新增 6 个单元用例与 1 个集成用例。`skipped 1` 为既有环境跳过用例「r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）」（日志 L2775–2776），与 r9 同因，未因本轮改动新增跳过。本轮环境比 r9 干净：JXL 恢复模式用例 1471.5 ms 正常结束（日志 L960），未出现 r9 记录的 `taskkill /T /F` 拒绝访问停顿，也未另起子进程干预。

### 2.5 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`page-identity.js` 19650 B、`tests/unit/account-health/155-page-failure-notice.test.mjs` 6747 B（新建）、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 14889 B（既有文件内增补 1 例，12382 B → 14889 B）。三者均未超限；未压缩、未代码生成、未 `--no-verify`、未上调阈值。新建用例文件是因为既有 `155-normal-homepage-structure.test.mjs` 已 19901 B，按功能边界（「页面级失败告示判定」独立成文件）拆分，而不是继续堆在同一文件。

### 2.6 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r9 相同（2141）：本轮未新增导出（`ENTITIES`、`CLAUSE_EDGE`、`DOCUMENT_SUBJECT`、`PAGE_UNAVAILABLE` 均为模块内部符号），无 test-only 键。

### 2.7 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r10.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31（日志 rem-r10-snapshot.log）
```

模块数与状态持有者与 r9 相同（520 / 31）：本轮无新模块、无新增 `extends`、无模块级可变状态（新增的都是只读常量与无 `g` 正则）。快照中 `page-identity.js` 仍只有两个导出（`isNormalHomepage`、`confirmHomepageIdentity`），唯一 import 为 `pixiv-user-verdict.js`，生产消费方仍是 `probe-verdict.js:8`；新用例文件按 seq 前缀归到 155（`seqTests['155']` 四文件之一，`unattributedTests` 无本文件）。

账目：`artifacts/closing-32/rows-update-r10.json` 记录 3 行（148/156/158），由 `build-rows-update-r10.py` 从 r9 状态的 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（`OK fill=3 csv=3`）。改动内容：`loc` 的 `page-identity.js` 锚点改为 `:115-138`（唯一 HTML 记号扫描）、`:224-288`（文档级词法：可见性、隐藏后代文本、块级分行、不可见元素不换行、布局按分段内容判定）、`:381-392`（结构证据：两处自报身份 + 页面级失败/维护声明，明确错误文案任意位置算、`unavailable` 族按子句起点、字符引用按渲染结果解码）；`plan` 增记不可见元素不换行与 `unavailable` 族判据；`ev` 增记 r10 反例与正向控制，并新增 `tests/unit/account-health/155-page-failure-notice.test.mjs` 与集成用例 `F-12 r10` 两处证据指针。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

三载体核对：`fill.json` / 验收矩阵 CSV / `rule-table.md` 对 148、156、158 的 `loc`、`plan`、`ev`、`status` 逐字一致（3/3 × 3 行）；验收矩阵 556 行（含表头）、原件 537 行（含表头）前六列逐行一致（0 差异）。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `probe-verdict.js:8,98` 仍只调 `page-identity.js` 导出的 `isNormalHomepage(obs, accountUid)` 与 `confirmHomepageIdentity`；本模块仍只 import `../platform/pixiv-user-verdict.js` | 无深引用内部路径、无读写对方内部字段；新增的 `CLAUSE_EDGE`/`DOCUMENT_SUBJECT`/`PAGE_UNAVAILABLE` 与 `ENTITIES` 全部未导出，不构成公开面 |
| **2 · 单一职责** | `page-identity.js` 仍只回答「这个响应是否是该账号主页」：P 站 `preload-data` 结构（`hasProfileStructure`）与 Y/D 保存主页结构（`isNormalHomepage`）都属该问题，移走它则两处输出一起失效（共灭）；`documentElements` 是二者共用的唯一文档词法，`decodeEntities` 是二者共用的唯一字符引用解码 | 已读导出面（2 个导出）与全部调用方（`probe-verdict.js`）；本轮没有新增输出种类；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：元素栈、`hidden`/`chrome` 帧标记都是单次调用的局部变量；解码只改局部字符串 | 快照 state=31 与 r9 一致，未新增模块级可变状态；新增集合与正则均为只读常量，正则不带 `g`，无跨调用状态 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` ＋ 新建 1 个用例文件 ＋ 1 个既有测试文件内增补 | `CODE_COUNT=0`；最大 19926 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值；新文件是按功能边界拆分（既有用例文件已 19901 B） |
| **3 · 禁止补丁套补丁** | F-12 四个反例 | 没有在旧判据上叠白名单或旁路：`FAILURE_NOTICE` 拆族与 `PAGE_UNAVAILABLE` 是**替换**旧的 `${PAGE_SUBJECT}…unavailable` 行，不是在其后追加例外；解码改在唯一的 `decodeEntities`；断行改在唯一的文本累积点；`probe-verdict.js`/`probe-runner.js` 一行未动，恢复仍只有一条权威链 |
| **4 · 不给不存在的东西加判定** | F-12 四个反例 | 新增符号全部有生产调用方且未导出；`CLAUSE_EDGE`/`DOCUMENT_SUBJECT` 只用于 `PAGE_UNAVAILABLE`；`ENTITIES` 只用于 `decodeEntities`；没有对上层已保证的「平台/UID 已核实」重复校验；没有为「以后可能」写回退分支（非法码点原样保留是解码器自身的输入边界，不是产品回退） |
| **5 · 修改空间** | F-12 四个反例 | 同一事实只在一处：HTML 记号＝`nextToken`，内容越过＝`contentEnd`，可见性＝`isHiddenElement`＋帧标记，文本边界＝`TEXT_BOUNDARY_ELEMENTS`，布局＝`isChromeElement`，字符引用＝`decodeEntities`，明确错误文案＝`FAILURE_NOTICE`，`unavailable` 族＝`PAGE_UNAVAILABLE`，结构证据＝`isNormalHomepage`；调整任一规则只改一处，P/Y/D 两条路径与测试自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。本轮写入限于实现、1 个新建用例文件、1 个既有用例文件内增补、三行账目、`rule-table.md`、验收矩阵、归属快照 `contract-snapshot-rem-r10.json`、`rows-update-r10.json`、`build-rows-update-r10.py`、红态复现脚本 `scratch/revert-r10.mjs`、`scratch/repro-r10.mjs` 与 `scratch/repro-charrefs.mjs`、审核原脚本 `scratch/review-r10-repro.ps1`、测试日志（`rem-r10-red.log`、`rem-r10-red-unit.log`、`rem-r10-red-integration.log`、`rem-r10-r9-charrefs.log`、`rem-r10-green-unit.log`、`rem-r10-unit-existing.log`、`rem-r10-targeted.log`、`rem-r10-review-script.log`、`rem-r10-consumers.log`、`rem-r10-snapshot.log`、`rem-r10-full-test.log`）与本报告。
