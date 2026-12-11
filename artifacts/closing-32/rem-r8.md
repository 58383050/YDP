# CLOSING-32 整改 r8（F-12）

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

对象：`artifacts/closing-32/review-r8.md` 的阻断 **F-12**，以及同一报告 §「账目与结构」的结论「`:173` 的兜底不可达，`:172` 重复核验调用面已保证的条件」与「同一套 HTML 注释、声明、标签起点处理在 `:127–158` 与 `:222–250` 重复」。该报告未关闭其他 FAIL。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮只改 `src/server/account-health/page-identity.js`、两个承载用例的文件（§1 证据）、三行账目（148/156/158）。`probe-verdict.js`、`probe-runner.js`、`routes.js` 未改。

顺序：先补红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目与归属快照。红态为「实现修改前实际运行新用例」，见 §2.1。

## 1. 整改

### F-12 — 证据只核两处标题前缀，未要求正文是正常资料页；隐藏后代的文本被并入可见祖先

**根因**（按 `REVIEW.md` §4.1 熔断重设计）：review r8 的两个 HTTP 200 错误页指向 r6/r7 证据模型缺的两件事：

1. **证据只看「标题 + 首个可见一级标题的账号名前缀」，没要求页面正文本身是资料页。** 错误页复用站点布局时，布局里的 `h1` 与文档标题都能自报账号名，正文却已明说资料加载失败；两处标题共同确认的只是「这次请求处理的是该账号」，不是「返回的是该账号的正常资料页」。r7 报告把这一情形登记为「单次 GET 不可区分」的剩余上限，r8 的两例证明该上限可以、也必须用页面自报的失败状态收窄。
2. **可见性只按元素自身判定，文本却并入所有打开中的祖先记录。** `<h1><span hidden>db-3 - </span>Scheduled maintenance</h1>` 的可见标题实际是维护文案，被隐藏后代的账号名拼成「db-3 - Scheduled maintenance」后通过前缀核验。

**改法**（`src/server/account-health/page-identity.js`，仍是纯函数、不新增导出）：

1. **词法统一为记号流**（`:106-132` `nextToken`）：文本与标签边界、注释、声明、`</` 与 `<` 后非字母的跳过规则只实现一次；`foreignEnd`（`:147-172`）与 `documentElements`（`:195-259`）消费同一份记号。删除两处重复的注释/声明/标签起点处理。
2. **删除不可达分支与重复核验**（`:174-181` `contentEnd`）：两个调用点都只对「原始文本元素」或「应跳过的元素」调用（title 的 RCDATA 在调用点单独处理），故只剩三种情形——原始文本整段越过、外来内容自闭合只越过标签、其余惰性与外来内容按同名标签配平。`:172` 的 `SKIPPED_ELEMENTS.has` 重复核验与 `:173` 的 `return tag.end` 兜底删除（均为 r7 行号，即 review-r8 所指两行）；保留的两处判断都是调用点未保证的事实（原始文本 / 外来内容自闭合）。
3. **文本按位置判可见**（`:210-214`）：当前打开的元素链任一帧隐藏时，该段文本不并入任何记录——隐藏后代的文本不再进入可见祖先，`<h1>` 只保留用户真正看见的「Scheduled maintenance」。
4. **身份标题须是内容标题**（`:191-193`、`:255-256`）：元素帧记录是否处于站点布局（`header`/`nav`/`footer`）；`isNormalHomepage` 取首个「可见且不在布局内」的一级标题。布局在每个页面都渲染，布局里的账号名只说明会话/站点属于谁。
5. **页面不得自报失败/维护状态**（`:297-299`、`:312-322`）：对文档标题与可见正文文本匹配页面级失败/维护声明，命中即不判正常主页。脚本、样式、模板与隐藏元素的文本已由第 1、3 条排除，不会误触发。

**`[选择]`**（原件未写死证据位置与失败声明词表，按 `AGENTS.md` §4.4 标注）：

- **选择**：正常资料页证据＝真实 `body` ＋ 非登录表单 ＋ 文档标题与首个可见非布局一级标题两处独立位置都自报账号 ＋ 页面可见文本无页面级失败/维护声明。
- **理由**：G-CAND-163 要求「可靠判明页面是正常的账号主页结构而非登录/错误/验证码/拦截页」。单次 GET 能拿到的只有响应正文：错误/维护页在 200 下会自报该状态，而站点布局是各页面共用的，布局里的账号名不构成资料页证据。
- **替代方案**：① 继续换证据位置（只加更多标题/链接位置）——r4—r7 四轮已实测不收敛；② 依赖平台专有资料区模板（Danbooru/Yande 的具体结构）——G-CAND-165 明确平台细则 PENDING，且会把平台模板写死进通用判定；③ 追加平台请求核对——G-CAND-162 禁止新增平台访问动作。
- **代价与剩余上限**：失败声明是页面级英文措辞集合，非英文错误页或「不声明失败」的错误页仍可能通过——这类页面与真实资料页在单次 GET 正文里不可区分，平台专有结构 PENDING 前不叠加模板、不追加请求。站点布局按元素名判定，`<article>` 内的 `<header>` 也算布局，方向为 fail-closed（宁可保持不确定，不以 200 推定恢复）。

**证据**：

- `tests/unit/account-health/155-normal-homepage-structure.test.mjs`（26 例）：新增 r8 两反例——`F-12 站点布局回显账号名不判恢复`（`header`/`nav`/`footer` × 正文为空/正文报加载失败六形态）、`F-12 隐藏子元素的账号名不并入可见一级标题`；同类补充 `F-12 正文自报账号但页面声明加载失败不判恢复`、`F-12 标题自报失败状态时不判恢复`；正向控制 `F-12 页眉回显账号名的正常资料页仍可确认身份`、`F-12 可见子元素的账号名仍构成一级标题证据`、`F-12 不可见区域里的失败文案不参与页面判定`（`script`/`template`/`hidden` 三形态）。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（4 例）：新增 `155/F-12 页眉回显账号名的错误页与隐藏子元素账号名都不判恢复`——真实回环 HTTP ＋ 临时库 ＋ 真实 `POST /api/accounts/<id>/action` 停用 ＋ `runDueProbes()`，两页实测 `uncertain`、`disabled`、`nextDueAt≠0`，随后同一保存主页返回正常资料页恢复 `active`。
- 红态见 §2.1；审核原复跑脚本实测见 §2.2。

**同类排查**：

- 全仓 `src/` 只有本模块从被探活页面正文提取身份与文本：`documentElements` 是唯一文本累积点（`:211`），`preloadData` 只读属性。
- `src/server/platform/artist-record-links.js:80-119` 有独立的 `<a href>` 扫描（注释/CDATA 跳过）。它只取属性、不累积文本、无元素栈，且属 platform 域；把 `nextToken` 复用到那里会让 platform 反向依赖 account-health，故不合并，也不在那边新增同类可见性判定。
- 已观察、本轮不改：`hasPasswordInput`（`:307-310`）仍把隐藏的 `password` 输入当作登录页信号。方向为 fail-closed，Y/D 真实资料页不含该结构；改动它会扩大本轮范围，且属另一条证据（登录页）而非 F-12 的两个反例。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`。

### 2.1 红态 → 绿态

实现修改**之前**运行两个承载用例文件（r7 工作树）：

```
node --test --test-concurrency=1 tests/unit/account-health/155-normal-homepage-structure.test.mjs \
  tests/integration/b03/155-saved-homepage-maintenance.test.mjs
→ ℹ tests 28 / pass 24 / fail 4

✖ 155/F-12 页眉回显账号名的错误页与隐藏子元素账号名都不判恢复
✖ F-12 页眉回显账号名、正文报加载失败不判恢复        actual: 'success', expected: 'uncertain'
✖ F-12 隐藏子元素的账号名不并入可见一级标题          actual: 'success', expected: 'uncertain'
✖ F-12 正文自报账号但页面声明加载失败不判恢复        actual: 'success', expected: 'uncertain'
```

随后为「失败声明 + 站点布局」这条证据单独量红态：把 `isNormalHomepage` 临时退回 r7 形态（保留隐藏后代文本修复），同一单元文件实测 `ℹ tests 26 / pass 23 / fail 3`：

```
✖ F-12 站点布局回显账号名不判恢复
✖ F-12 正文自报账号但页面声明加载失败不判恢复
✖ F-12 标题自报失败状态时不判恢复
```

站点布局用例同时覆盖「正文为空（资料未渲染）」与「正文报加载失败」两种错误页形态，前者只有布局里的账号名、后者两个证据都缺；该用例在 r7 证据规则下同样实测 `actual: 'success'`。（首轮红态的用例名为 `F-12 页眉回显账号名、正文报加载失败不判恢复`，当时只覆盖 `header`；定稿后改名为 `F-12 站点布局回显账号名不判恢复` 并扩为 `header`/`nav`/`footer` × 两种正文。）

实现后同一命令：`ℹ tests 30 / pass 30 / fail 0`。正向控制（页眉回显账号名的正常资料页、可见子元素账号名、不可见区域失败文案、隐藏旧标题后的可见标题、两处共同自报身份、真实停用链恢复）全部通过，证明修复未把整条恢复链判死。

### 2.2 审核原复跑脚本（`review-r8.md` §阻断复跑）

按报告原文执行同一脚本（回环 HTTP ＋ 临时库 ＋ 真实停用 ＋ `runDueProbes()`），两例页面的 `<title>` 均为 `db-3 - Danbooru`，正文统一为加载失败文案：

```
visibleIdentity uncertain disabled 1703196800000
hiddenDescendant uncertain disabled 1703196800000
ℹ tests 2 / pass 2 / fail 0
```

`visibleIdentity`（`<header><h1>db-3</h1></header>`）与 `hiddenDescendant`（`<h1><span hidden>db-3 - </span>Scheduled maintenance</h1>`）都保持停用且 `nextDueAt≠0`，不再清空复检计划。

### 2.3 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health、
tests/integration/account-health 全部 79 个文件 ＋ 946⑤ 词法/生产 baseUrl、835 主页证据、831 member.php>
→ FILES=83，tests 401 / pass 401 / fail 0 / skipped 0，退出 0（36.5s）
```

覆盖探活分类/计划/路由/runner、真实停用-恢复链、P 站画师接口二次核验与 `meta` 词法（`documentElements` 的唯一其他消费者）。

### 2.4 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r8-full-test2.log`，Node v24.21.0，PATH 含 `rg` 15.x）：

```
ℹ tests 3257 / pass 3256 / fail 0 / cancelled 0 / skipped 1
ℹ duration_ms 746396.8106
EXIT=0
```

与 r7 的 3249 相比 +8：本轮新增 7 个单元用例（站点布局六形态、隐藏子元素、正文失败声明、标题失败声明、不可见区域失败文案、页眉回显正向控制、可见子元素正向控制）与 1 个集成用例。`skipped 1` 为既有环境跳过用例（端口池全部候选被占用），与 r7 相同，未因本轮改动新增跳过。

首轮全仓（`artifacts/closing-32/rem-r8-full-test.log`）实得 `tests 3257 / pass 3255 / fail 1 / skipped 1`，唯一失败是 `artifacts/B06/m1/occupancy-zero-reader.test.mjs:16` 的 `spawnSync rg ENOENT`——本机 PATH 未含 `rg`，与本轮改动无关；把 `C:\Users\24964\.cache\codeartsdoer\bin` 加回 PATH 后同一命令复跑见上。

### 2.5 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`page-identity.js` 15586 B、`tests/unit/account-health/155-normal-homepage-structure.test.mjs` 16523 B、`tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 10108 B。`src/`、`tests/` 无新增文件，未压缩、未代码生成、未 `--no-verify`、未上调阈值。

### 2.6 四校验器

```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=2141
```

`keys` 与 r7 相同（2141）：本轮未新增导出（`nextToken`、`contentEnd`、`CHROME_ELEMENTS`、`FAILURE_NOTICE` 均为模块内部符号），无 test-only 键。

### 2.7 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r8.json --seqs <B03 196 seq>
→ SNAPSHOT modules=520 seq=373/196 missing=132 state=31
```

模块数与状态持有者与 r7 相同（520 / 31）：本轮无新模块、无新增 `extends`、无模块级可变状态。快照中 `page-identity.js` 仍只有两个导出（`isNormalHomepage`、`confirmHomepageIdentity`）、唯一 import 为 `pixiv-user-verdict.js`，生产消费方仍是 `probe-verdict.js:8`。

账目：`artifacts/closing-32/rows-update-r8.json` 记录 3 行（148/156/158），由 `build-rows-update-r8.py` 从现行 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（`OK fill=3 csv=3`）。改动内容：`loc` 的 `page-identity.js` 锚点改为 `:106-132`（唯一 HTML 记号扫描）、`:195-259`（文档级词法：可见性、隐藏后代文本、站点布局标记）、`:312-322`（结构证据：两处自报身份 + 页面不得自报失败/维护状态）；`plan` 增记站点布局与失败声明两条；`ev` 增记 r8 反例与正向控制。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `probe-verdict.js:8,98` 仍只调 `page-identity.js` 导出的 `isNormalHomepage(obs, accountUid)` 与 `confirmHomepageIdentity`；本模块仍只 import `../platform/pixiv-user-verdict.js` | 无深引用内部路径、无读写对方内部字段；新增的 `nextToken`/`contentEnd`/`CHROME_ELEMENTS`/`FAILURE_NOTICE` 均未导出，不构成公开面 |
| **2 · 单一职责** | `page-identity.js` 承载「这个响应是否是该账号主页」一个问题：P 站 `preload-data` 结构（`hasProfileStructure`）与 Y/D 保存主页结构（`isNormalHomepage`）都属该问题，移走它则两处输出一起失效（共灭）；`nextToken` 是二者共用的唯一 HTML 词法 | 已读导出面（2 个导出）与全部调用方（`probe-verdict.js`）；无「顺手还做」的输出；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：元素栈、`hidden`/`chrome` 帧标记都是单次调用的局部变量；`nextToken`/`contentEnd` 输入→输出，不碰外部 | 快照 state=31 与 r7 一致，未新增模块级可变状态；`FAILURE_NOTICE` 是不带 `g` 的只读正则，无跨调用状态 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` ＋ 2 个测试文件（均为既有文件内增补） | `CODE_COUNT=0`；最大 19926 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值 |
| **3 · 禁止补丁套补丁** | F-12 与不可达分支 | 没有在旧证据上叠白名单/旁路：删除两处重复词法与不可达兜底，由 `nextToken` 一套记号流取代；「正常资料页」仍只有 `isNormalHomepage` 一个权威实现，新增的两条（布局外标题、无失败声明）是该实现的证据组成，不是覆写或兼容层 |
| **4 · 不给不存在的东西加判定** | F-12 | 新增符号全部有生产调用方且未导出；`contentEnd` 只保留调用面未保证的事实，删除不可达分支与重复核验；可见性只判响应正文确实携带的渲染信号；未对上层已保证的「平台/UID 已核实」重复校验 |
| **5 · 修改空间** | F-12 | 同一事实只在一处：HTML 记号＝`nextToken`，惰性/外来配平＝`foreignEnd`，内容越过＝`contentEnd`，可见性＝`isHiddenElement`＋帧标记，布局＝`CHROME_ELEMENTS`，失败声明＝`FAILURE_NOTICE`，结构证据＝`isNormalHomepage`；调整任一规则只改一处，P/Y/D 两条路径与测试自动跟随 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。`review-r8.md` 已关闭的 P 站自闭合 SVG 回归未改动其实现与用例；本轮写入限于实现、两个用例文件、三行账目、`rule-table.md`、验收矩阵、归属快照、`rows-update-r8.json`、`build-rows-update-r8.py`、测试日志与本报告。
