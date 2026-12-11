# CLOSING-32 整改 r5（F-01、F-05、F-12）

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

对象：`artifacts/closing-32/review-r5.md` 的 3 项阻断（F-01、F-05、F-12）。F-06、F-13 已在该报告关闭，本轮未改其实现。`BATCH=B03`，`SEQ=25`，基线 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

顺序：先补/更新红态用例 → 修改实现转绿 → 同步账目（`fill.json`、`rule-table.md`、验收矩阵）与归属快照。红态实测见 §2.1，每项均为「实现修改前实际运行新用例」，不凭声明。

## 1. 逐项整改

### F-01 — 未知类型的真实报错在左侧失去入口；报错分组键三处各拼一次

**根因**：`artist-panel-read.js` 用 `type !== null` 决定 `errorEntry`，把「无开放失败」与「开放失败的未知类型」都当成不可定位。`detail.type=null` 是合法业务值（`engine.js:253-256` 对无阶段分类的意外错误显式传 `null`），`failure-target.js` 与 `notifications/cards.js` 都已为它保留真实任务目标，左侧却用同一 `null` 否决同一目标。另：`${artistId}:${type}` 键格式在目标解析、通知卡、行读面三处分别拼装。

**改法**：
- `src/server/crawl/failure-target.js:19-29`：`latestFailureType` 改为 `currentFailure(events)`——返回开放链里最后一条失败事件，无开放失败返回 `null`。未知类型（`detail.type=null`）与「无报错」由此区分，不再靠类型值本身。
- `src/server/crawl/failure-target.js:26-29`：新增 `failureKey(artistId, type)`，成为报错分组键的**唯一拼装点**；`currentFailureTargets` 内部也改用它（`:31-46`）。
- `src/server/crawl/artist-panel-read.js:76-93`：`errorEntry` 改为 `failure !== null && targets.get(failureKey(artistId, failure.detail.type)) === id`——只要目标解析落到该任务就可打开，不再看类型是否为 `null`。
- `src/server/notifications/cards.js:5,37-47`：卡片 target 与卡内 objectKey 都改读同一 `failureKey`，不再本地拼键。

**证据**：
- `tests/integration/b03/1006-error-entry-real-chain.test.mjs` 新增第 5 例「1006/F-01 未知类型（detail.type=null）的真实失败：左右同一目标，行内入口可打开」：`createTaskFixture` 建真实重扫队列与任务，经唯一失败写点 `createScheduler().failRetryable(task, 'unexpected', null)` 落事件；左侧 `row.tasks=[{id,queueId,state:'failed',errorEntry:true}]`，右侧 B04 卡 `target={kind:'crawl-failure',taskId}`；`RowStatus.open()` 实得 `notice=''` 且 `location.hash='#/dashboard/task/<id>'`。
- 红态：修改前该例 1 fail（`errorEntry=false`），见 §2.1。

**同类排查**：`rg '\$\{artistId\}:' src` 仅命中 `failure-target.js:28`；`latestFailureType` 已无任何引用（`rg` 0 命中）。无第三个键拼装点。

### F-05 — 同一批次并发读取：迟到的旧响应仍能把活跃批次标为已解决

**根因**：`NotificationSidebar.checkExceptionBatch()` 只比较「批次对象是否还是同一个」，没有请求代次。面板刷新与通知修订可对同一批次并发发起两次 `readOpenItems()`；后发请求确认待办仍开放时不改批次，先发的空结果到得更晚仍会执行 `batchResolved → setExceptionNewBatch(null)`，把卡转成已解决。保存/撤销审核结论即可让待办在两个响应之间关闭后重新开放。

**改法**：
- `src/web/shell/NotificationSidebar.vue:196-202`：`created()` 增加实例级代次 `this.exceptionCheckSeq = 0`（组件实例状态，不是模块级可变状态）。
- `src/web/shell/NotificationSidebar.vue:280-296`：每次进入 `checkExceptionBatch` 先取 `seq = ++exceptionCheckSeq`；读取成功后 `seq !== exceptionCheckSeq` 直接返回——**只认最新一次请求的结果**，先发响应即使更晚到达也不作结论。批次对象比对与 `batchResolved` 判定保持原样（单一判定不变）。

**证据**：
- `tests/unit/b03/191-sidebar-batch-resolve.test.mjs` 新增 2 例：①「同一批次响应倒序：迟到的旧空结果不清仍有开放待办的批次」——后发返回 `s2` 仍开放，先发空结果随后到达，批次保持 `{ids:[2],seq:1}`、`cleared=0`；②「旧读先返回：新读在途时不按旧结果清批次」——旧空结果先回、新读仍开放，批次同样保持。既有 7 例（未解决不清／全部解决置空／读失败不清／换批次不误清／无批次不读／review-changed／面板后刷新复核）全绿。
- 红态：修改前两例均 fail（旧实现把批次清成 `null`），见 §2.1。

**同类排查**：`readOpenItems` 只有两个消费者——`exception-feed.js`（左侧读面，已有 `seq !== readSeq` 丢弃迟到响应）与 `NotificationSidebar.vue`（本轮补上）；无第三个无序号读取点。

### F-12 — 带原页重试链接/标题句中 UID 的维护页仍被误判为账号已恢复

**根因**：`page-identity.js` 的 `isNormalHomepage` 把「标题任意位置出现完整 UID」与「任意 `<a href>` 指向该 UID」当作正常主页证据。维护页回显原请求地址（`<a href="/users/123">Try again</a>`）或标题写成 `Account 123 temporarily unavailable` 都能通过。这些线索最多标识**请求目标**，不证明返回的页面就是该账号主页。

**改法**（`src/server/account-health/page-identity.js:183-210`）：
- 页面自报身份只认两处结构位置：`<title>` 的**首段**是完整标识，或 `<h1>` 的**起始标识**是完整标识（`startsWithIdentity`：`db-3 - Danbooru` ✓；`Account 123 temporarily unavailable` ✗；`9123` 不含 `123`）。
- 删除 `hasToken` / `decodeSafe` / `hrefTargetsUid` / `ANCHOR_TAG` / `HREF_VALUE`：链接目标与正文任意子串不再作证据。`isNormalHomepage` 去掉不再使用的 `homepageUrl` 参数（`probe-verdict.js:98` 同步改传 `accountUid`）。
- `<body>`、非空 `<title>`、非登录表单三道门槛保留；无法可靠判明正常主页结构时保持 `uncertain`（G-CAND-163）。

**证据**：
- `tests/unit/account-health/probe-verdict.test.js` 新增 3 例：①维护页 `Service unavailable` + `<a href="/users/123">Try again</a>` → `uncertain/not_normal_homepage`；②标题 `Account 123 temporarily unavailable` + `<h1>Temporarily unavailable</h1>` → 同；③正向控制 `<title>Danbooru</title><h1>123</h1>` → `success`（新结构位置可达）。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（新文件）：真实停用动作 + `runDueProbes()`，账号保存主页为本地 `/users/123`，返回含重试链接的维护页 → `verdict=uncertain`、账号仍 `disabled`、`nextDueAt≠0`；同一地址改回自报身份的正常页面 → `active`（证明修复未把整条链判死）。
- 红态：修改前 3 个单元例全 fail（前两例 `success`，第三例 `uncertain`），集成例 fail，见 §2.1。

**取舍说明**：去掉链接证据会收窄召回——真实主页若只在导航链接里提到账号而标题/一级标题不自报身份，将保持 `uncertain`。这是 G-CAND-163「不能可靠判明正常主页结构即不放行」要求的方向；不以 200 或地址命中推定恢复。

**同类排查**：`rg 'includes\(.*uid|hasToken|hrefTargetsUid' src` 仅剩 `platform/refresh.js` 的账号集合过滤（与页面身份无关）。P 模板路径 `hasProfileStructure` / `confirmHomepageIdentity` 未动；404/410、challenge、contentType、requiresLogin 门槛未动。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`；全仓命令的 PATH 前置本机 ripgrep（`C:\Users\24964\AppData\Local\OpenAI\Codex\bin\01c8f4c53ff523b3`），与 r4 同一环境口径。

### 2.1 红态 → 绿态（逐项）

修改实现**之前**运行四个定向文件，实得 `tests 48 / pass 41 / fail 7`：

| 项 | 红态实际输出 | 还原/实现后 |
|---|---|---|
| F-01 | `1006/F-01 未知类型（detail.type=null）…` 1 fail（`errorEntry=false`） | 5/5 pass |
| F-05 | `191/F-05 同一批次响应倒序…`、`191/F-05 旧读先返回…` 2 fail（批次被旧空结果清成 `null`） | 9/9 pass |
| F-12 | `F-12 维护页的原页重试链接…`、`F-12 标题句中提及 UID…` 2 fail（实得 `success`）；`F-12 页面标题级元素自报账号标识…` 1 fail（实得 `uncertain`）；`155/F-12 已保存主页返回维护页…` 1 fail | 单元 33/33、集成 1/1 pass |

实现后同一命令：`tests 48 / pass 48 / fail 0`。

### 2.2 直接消费方

```
node --test --test-concurrency=1 <tests/unit|integration 的 b03、account-health、crawl、notifications、web 共 236 个文件>
→ tests 944 / pass 944 / fail 0 / skipped 0，退出 0，107057.9113 ms
```

覆盖本轮改动的全部直接消费方：抓取行读面、通知聚合、通知提供方、探活分类/计划/路由、侧栏 SFC。

### 2.3 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r5-full-test.log`）：

```
ℹ tests 3236
ℹ suites 0
ℹ pass 3235
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 753760.0357
```

退出码 0。用例数较 r4 的 3229 +7＝本轮新增（1006 未知类型 +1、191 代次约束 +2、probe-verdict F-12 +3、155 保存主页维护页 +1）。1 skipped 为既有条件跳过项。

### 2.4 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`。本轮触及文件最大为 `src/web/shell/NotificationSidebar.vue` 18332 B；其余：`page-identity.js` 9333 B、`cards.js` 5791 B、`artist-panel-read.js` 4534 B、`failure-target.js` 2441 B。未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.5 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r4 相同（2141）：`currentFailure` / `failureKey` 均有 src 消费方，未新增 test-only 键。

### 2.6 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r5.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块数与状态持有者与 r4 相同（520 / 31）；本轮无新模块、无新增 `extends`、无模块级可变状态。

账目：`artifacts/closing-32/rows-update-r5.json` 记录 7 行（1006/191/148/156/158/188/195），由 `build-rows-update-r5.py` 从现行 `fill.json` 生成，经 `apply-rows.py`（已支持传入更新文件路径）同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`；独立解析比对 `fill_vs_matrix=7/7`（loc/plan/ev/status 逐字一致）。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。188/195 仅校正因本轮插入而位移的 `NotificationSidebar.vue` 行号，判定内容未变。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | F-01 的 `cards.js` / `artist-panel-read.js` 只 import `crawl/failure-target.js` 的导出（`currentFailure`、`currentFailureTargets`、`failureKey`、`openFailures`、`OPEN_FAILURE_TASK_STATES`）；F-12 的 `probe-verdict.js` 只调 `page-identity.js` 导出 `isNormalHomepage(obs, accountUid)`；F-05 只在组件内部使用实例字段 | 无深引用内部路径、无读写对方内部字段；`failureKey` 是唯一键契约，消费方不再自行拼格式 |
| **2 · 单一职责** | `failure-target.js` 承载「报错对象的识别」：目标解析与分组键同属一个问题（移走它，B04 卡 target、行内 `errorEntry`、键格式一起失效）；`NotificationSidebar.checkExceptionBatch` 承载「提示批次完成判定」，代次约束是该判定的一部分（移走它，批次收口与并发正确性一起失效）；`page-identity.isNormalHomepage` 只承载「保存主页的结构证据」 | 已逐模块核对导出面与全部调用方；无「顺手还做」的输出；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；复用仍为函数注入与既有组合根装配 |
| **2 · 状态纪律** | `exceptionCheckSeq` 为组件实例字段（与既有 `requested`/`applied`/`locateSeq` 同层）；`failure-target` 仍为纯函数；`page-identity` 无状态 | 快照 state=31 与 r4 一致，未新增模块级可变状态；无新增 `@state-holder` 需求 |
| **2 · 单文件 ≤20 KB** | 触及的 5 个源码文件 + 4 个测试文件 | `CODE_COUNT=0`；最大 18332 B；按功能边界修改，未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-01/F-05/F-12 | F-01 删除 `latestFailureType` 的 null 语义并收口键格式，未保留兼容分支；F-05 只在唯一判定点加代次，未新增旁路或第二套完成规则；F-12 删除整段链接/子串证据实现（`hasToken`/`decodeSafe`/`hrefTargetsUid`），不是在其上叠黑名单 |
| **4 · 不给不存在的东西加判定** | F-01/F-05/F-12 | 删除无消费者的 `latestFailureType` 与 5 个失效辅助符号；`isNormalHomepage` 去掉不再使用的 `homepageUrl` 形参；新增 `currentFailure`/`failureKey` 均有 src 生产消费方；未对上层已保证的批次/账号不变量重复校验 |
| **5 · 修改空间** | 全部改动 | 同一事实只在一处：「报错分组键」＝`failureKey`；「当前报错」＝`currentFailure`；「批次读取代次」＝`exceptionCheckSeq`；「主页身份证据」＝`startsWithIdentity`（标题首段/一级标题）。键格式或证据位置变化只需改一处，两个消费方自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。F-06、F-13 未改实现，其关闭结论沿用 `review-r5.md`。
