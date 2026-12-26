# CLOSING-32 整改 r11（F-12）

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

对象：`artifacts/closing-32/review-r11.md` 的唯一阻断 **F-12**，含其指出的共享解码器大小写回归。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮写入面：

| 文件 | 性质 | SHA-256 / 字节 |
|---|---|---|
| `src/server/account-health/page-identity.js` | 重写为「身份判定」（原 423 行 → 157 行） | `98A64C56…A2AFA9E8` / 8308 B |
| `src/server/account-health/html-document.js` | 新增：HTML 文档模型（字符引用、标签词法、可见性） | `3FDD298F…A8DB2E6` / 13372 B |
| `tests/unit/account-health/155-page-failure-notice.test.mjs` | 增补 r11 反例与接稿范围控制 | `DC1FB7BB…D46A2C5` / 10001 B |
| `tests/unit/account-health/155-preload-data-entity-decoding.test.mjs` | 新增：共享解码器的 P 站消费路径 | `91C66918…9C009BD21` / 3277 B |
| `tests/integration/b03/155-saved-homepage-maintenance.test.mjs` | 增补 r11 六例真实停用链 | `28833B54…EA35870C` / 17667 B |
| 账目三行（148/156/158）＋ `rule-table.md` ＋ 验收矩阵 | loc/plan/ev 回填 | 见 §2.8 |

`probe-verdict.js`、`probe-runner.js`、`routes.js` 一行未改：分类与恢复仍只有一条权威链（`probe-verdict.js:98` → `probe-runner.js`）。

顺序：先补红态用例 → 修改实现转绿 → 同类问题一并处理 → 同步账目与归属快照。红态见 §2.1。

## 1. 整改

### F-12 三处根因

`review-r11.md` §「保存主页的 HTTP 200 仍有误恢复与漏恢复」的 6 个样本里，3 个与期望相反，逐条对应：

1. **无主语分支把原因补语当成资料补语**（`causeNotice`：`Temporarily unavailable due to high traffic.` 实际 `success/active/0`）。r10 的无主语分支用一张排除表 `(?:for|to|with|at|on|in|from|until|due|while|as|because|since|during|by|after|before)` 判断「后面接补语就不是页面告示」，`due to high traffic` 正在表内 → 不命中 → 判恢复。**判据落在了「补语词表」而不是「这句话在说谁」。**
2. **主语—状态跨度跨过分号**（`profileSecondClause`：`This page shows my work; requests are unavailable until January.` 实际 `uncertain/disabled`）。`[^.!?\n]{0,32}?` 允许跨过 `;`，把后一子句的主语 `requests` 吞进前一子句，`requests are unavailable` 被算成 `This page` 的状态。**子句边界没有参与匹配。**
3. **命名引用只认小写起点**（`accessSpaceAlias`：`Access&NonBreakingSpace;denied` 实际 `success/active/0`；P 站 `&QUOT;` 实际 `not_normal_homepage`）。`page-identity.js:16-23` 的名字模式是 `([a-z][a-z0-9]*)`，`&NonBreakingSpace;`、`&QUOT;` 不进替换；`&nbsp;` 能解码而 `&NonBreakingSpace;` 不能，两个等价写法给出相反判定。同一解码器又被 `hasProfileStructure` 消费，于是 P 站主页证据在 `JSON.parse` 处断掉、一次 `/ajax/user/<uid>` 都没发。

### 改法

1. **命名引用按小写名字查表**（`html-document.js:9-24`）：名字模式改为 `([a-zA-Z][a-zA-Z0-9]*)`，查表前 `name.toLowerCase()`；登记同一字符的等价命名写法（`&nbsp;`/`&NonBreakingSpace;`、`&thinsp;`/`&ThinSpace;`、`&hairsp;`/`&VeryThinSpace;`、`&MediumSpace;` 与 `&emsp13;`/`&emsp14;`/`&numsp;`/`&puncsp;`）。数字引用仍按码点解码，非法码点原样保留；单次扫描，`&amp;nbsp;` 不二次解码。
2. **子句边界只有一份定义**（`page-identity.js:75-82`）：`CLAUSE_BREAK` 同时派生「子句起点」`CLAUSE_EDGE` 与「主语—状态之间可跨跨度」`CLAUSE_GAP`；跨度不得跨过句末标点、分号/冒号、竖线、破折号与换行。r11 的跨分号吞主语由此关闭，且起点与跨度不会再各写一套标点表。
3. **无主语告示改为正列举「账号主人自己的服务范围」**（`page-identity.js:84-100`）：`ARTIST_SCOPE` 只认 `for commissions/requests/work/hire/orders/trades`、`to (new) clients`、`while I …`。原因与时段补语（`due to high traffic`、`because of …`、`until January`、`during …`、`for maintenance`）说的是当前页面；**辨认不出的补语按证据不足保持不确定**（G-CAND-155「证据不足时保持不确定」），不按资料内容放行。站点方自称 `we`（`while we upgrade our servers`）是页面告示，不在表内。
4. **按功能边界拆分文件**（`page-identity.js` → `html-document.js` ＋ `page-identity.js`）：原文件 19650 B，20 KB 上限下只剩 350 B；本轮要新增大小写表与子句边界常量，必然超限。拆分边界是「HTML 文档模型（字符引用、标签词法、可见性、文本边界）」与「身份判定（这个文档是不是该账号主页）」，不是压缩、不是代码生成，也未上调阈值。

### `[选择]`（原件未写死失败文案的识别方式与字符引用处理，按 `AGENTS.md` §4.4 标注）

- **选择 A**：命名引用按**小写名字查表**（大小写不敏感），并登记同一字符的等价命名写法。**理由**：HTML5 同一字符有多种命名写法，用户所见一致；判据落在渲染结果上，不落在源码大小写或某一种写法上。**替代方案**：① 只登记 HTML5 的精确大小写名字——表更大，且仍是「已知写法」枚举；② 只补 `&NonBreakingSpace;` 与 `&QUOT;`——下一个等价写法（`&ThinSpace;`、`&hairsp;`）就是下一轮同类反例。**代价**：HTML 本不接受的混合大小写写法（`&Nbsp;`）也会被解码，方向为 fail-closed（更易识别失败告示），不改变正常页判定。
- **选择 B**：无主语告示用**正列举**判定「资料内容」，不用反向排除表。**理由**：G-CAND-155 要求证据不足时保持不确定；r10 的反向排除把「页面为何不可用」的原因补语当成了资料补语，是误恢复的直接根因。**替代方案**：① 保留 r10 排除表只删 `due`——`for maintenance` 仍误恢复；② 整族删除——r8/r9 的「Service temporarily unavailable」反例一起回退。**代价**：表外的接稿写法（如 `unavailable for a few slots`）会被当作页面告示，方向为 fail-closed。
- **选择 C**：子句边界取标点中的**强边界**（句末、分号、冒号、竖线、破折号、换行），逗号不切分。**理由**：一处事实一处定义，起点与跨度共用同一份边界；审核 r11 指出的根因正是跨度跨过分号。逗号单独出现时仍可能是同一子句内的插入语（`This page, due to high traffic, is temporarily unavailable`），切分它会放过这类错误页。**替代方案**：① 只排除 `;`——冒号同类漏；② 以「跨度内不含第二个系动词」作语法判据——会漏掉 `The service is down and unavailable`（fail-open，方向更坏）。**代价**：逗号连接的独立分句（comma splice）仍可能把后一分句归到前一主语，方向为 fail-closed（保持不确定）。
- **代价与剩余上限**：非英文错误页、正文不写任何失败文案的错误页仍不可区分（与 r8—r10 相同，平台专有错误结构 PENDING 前不叠加模板、不追加请求）；`This page is not available` 一类未含 `unavailable` 的否定写法不在本族（`FAILURE_NOTICE` 的加载失败文案另有覆盖）。

### 证据

- `tests/unit/account-health/155-page-failure-notice.test.mjs`（8 例）：新增 `155/F-12 原因与时段补语的维护告示不判恢复`（`due to high traffic` 无主语/有主语、`because of scheduled upgrades`、`until January`、`for maintenance`、`during the data migration`、`while we upgrade our servers`）、`155/F-12 后一子句的不可用状态不归到当前页面`（分号、冒号、分号+另一页面主语，以及 `requests are open` 对照）；`155/F-12 字符引用渲染的拦截文案不判恢复` 增补 `&NonBreakingSpace;`、`&ThinSpace;`、`&MediumSpace;`；`155/F-12 资料正文的接稿页状态不当作页面失败` 增补 `to new clients`、`while I update my price list` 两个正列举控制。
- `tests/unit/account-health/155-preload-data-entity-decoding.test.mjs`（3 例，新建）：`155/F-12 大写命名引号的 meta-preload-data 仍进入同 UID 核实`（`&QUOT;` 按 UID 索引/扁平两种形态，及小写、十进制、十六进制对照，均确认 UID 并恰好调用一次 `/ajax/user/18026?full=1`）、`155/F-12 二次转义的引号不构成主页结构证据`（`&amp;QUOT;`）、`155/F-12 大写命名引号不改变 UID 归属判定`（另一 UID）。
- `tests/integration/b03/155-saved-homepage-maintenance.test.mjs`（7 例）：新增 `155/F-12 原因补语与命名空白引用不误恢复，后一子句状态不误停用`——review-r11 的 6 个样本逐例独立夹具，真实回环 HTTP ＋ 临时库 ＋ 真实 `POST /api/accounts/<id>/action` 停用 ＋ `runDueProbes()`，断言 `verdict`、账号状态与 `nextDueAt` 三者一致。

### 同类排查

- **其他命名引用写法**：`&NonBreakingSpace;`、`&ThinSpace;`、`&MediumSpace;`、`&QUOT;` 与 `&nbsp;`、`&thinsp;`、`&quot;`、`&#34;`、`&#x22;` 并列进同一用例；同一解码器覆盖两条消费路径（`isNormalHomepage` 的正文、`hasProfileStructure` 的 `meta-preload-data`）。
- **其他子句边界**：分号与冒号并列；`CLAUSE_BREAK` 同时供起点与跨度使用，句末、破折号、竖线、换行不会再各写一处。
- **其他原因/时段补语**：`because of`、`until`、`during`、`for maintenance`、`while we`（站点方）与 `due to` 并列。
- **其他接稿范围写法**：`for commissions`、`for requests`、`to new clients`、`while I …` 正列举覆盖；表外写法按 fail-closed 保持不确定。
- **`decodeEntities` 的另一消费点**：`hasProfileStructure` 随同一解码器变化（`&QUOT;` 现在解码）；`946⑤` 词法/生产 baseUrl、`946 资料页`、`831 member.php`、`835 主页证据` 全绿（§2.4）。
- **已观察、本轮不改**：`hasPasswordInput` 仍把任意 `password` 输入当登录页信号（fail-closed，属登录页证据而非 F-12），与本轮范围无关。

## 2. 门禁实测

环境：Windows / PowerShell 5.1 / Node v24.21.0。运行前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`。

### 2.1 红态 → 绿态

红态 = 本轮用例先落盘、实现未改（日志 `rem-r11-red-unit.log`、`rem-r11-red-integration.log`）：

```
node --test --test-concurrency=1 tests/unit/account-health/155-page-failure-notice.test.mjs \
  tests/unit/account-health/155-preload-data-entity-decoding.test.mjs
→ ℹ tests 11 / pass 7 / fail 4
✖ 155/F-12 字符引用渲染的拦截文案不判恢复        actual 'success'    expected 'uncertain'  (thinSpace)
✖ 155/F-12 原因与时段补语的维护告示不判恢复      actual 'success'    expected 'uncertain'
✖ 155/F-12 后一子句的不可用状态不归到当前页面    actual 'uncertain'  expected 'success'
✖ 155/F-12 大写命名引号的 meta-preload-data…   actual {urlConfirmed:false,…} expected {urlConfirmed:true}

node --test --test-concurrency=1 tests/integration/b03/155-saved-homepage-maintenance.test.mjs
→ ℹ tests 7 / pass 6 / fail 1（causeNotice actual 'success' expected 'uncertain'）
```

实现后同一命令：单元 `ℹ tests 11 / pass 11 / fail 0`（`rem-r11-green-unit.log`）、集成 `ℹ tests 7 / pass 7 / fail 0`（`rem-r11-green-integration.log`）；五文件合并复跑（含既有 `155-normal-homepage-structure` 30 例与 `probe-verdict` 24 例）`ℹ tests 72 / pass 72 / fail 0`，退出 0（`rem-r11-targeted.log`）。

### 2.2 审核 r11 的 6 个样本（分类入口直跑）

`artifacts/closing-32/scratch/repro-r11.mjs`（D 站已保存主页、无平台身份头、HTTP 200）：

| 样本 | 预期 | r11 实测（整改前） | 本轮实测 |
|---|---|---|---|
| `causeNotice` | 保持停用 | `success/active/0` | `uncertain/not_normal_homepage` |
| `causeNoticeControl` | 保持停用 | `uncertain/disabled` | `uncertain/not_normal_homepage` |
| `profileSecondClause` | 恢复 | `uncertain/disabled` | `success/same_account_homepage` |
| `profileSecondClauseControl` | 恢复 | `success/active/0` | `success/same_account_homepage` |
| `accessSpaceAlias` | 保持停用 | `success/active/0` | `uncertain/not_normal_homepage` |
| `accessSpaceControl` | 保持停用 | `uncertain/disabled` | `uncertain/not_normal_homepage` |

日志 `rem-r11-repro-before.log`（`bad=3/6`）与 `rem-r11-repro-after.log`（`bad=0/6`）。

### 2.3 P 站直接消费链（`&QUOT;`）

`review-r11.md` 的对照脚本把 `decodeEntities` 当作 `page-identity.js` 内的函数替换；本轮该函数已随文档模型移到 `html-document.js`，原脚本会在 `assert.notEqual(old, original)` 处中止。等价对照脚本 `artifacts/closing-32/scratch/repro-r11-pixiv-decoder.mjs` 把对照点改到 `html-document.js:17-24`，其余手法不变：候选（当前实现）与上一版（r10 的有限解码表达式）都调用真实导出的 `confirmHomepageIdentity`，只注入本地回执（日志 `rem-r11-pixiv-decoder.log`）：

```
PASS upperNamedQuot   candidate       confirmed=true lookup=1
PASS upperNamedQuot   previousDecoder confirmed=true lookup=1
PASS lowerNamedQuot   candidate       confirmed=true lookup=1
PASS numericQuot      candidate       confirmed=true lookup=1
PASS unclosedSvg      candidate       confirmed=false lookup=0
bad=0/8
```

即：`&QUOT;` 已与上一版解码器同判（确认 UID 并恰好一次 `/ajax/user/18026?full=1`），未闭合 SVG 仍不确认且 0 次调用。

### 2.4 直接消费方

```
node --test --test-concurrency=1 <tests/unit/b03、tests/integration/b03、tests/unit/account-health、
  tests/integration/account-health 全部文件 ＋ 946⑤ 词法/生产 baseUrl、946 资料页、835 主页证据、
  831 member.php 平台核验>
→ 83 个文件，tests 417 / pass 417 / fail 0 / cancelled 0 / skipped 0，退出 0（38.0s，日志 rem-r11-consumers.log）
```

比 r10（82 文件 / 411 例）多 1 个文件与 6 例，正是本轮新增的 `155-preload-data-entity-decoding.test.mjs` 与集成 6 例。

### 2.5 全仓串行

`node --test --test-concurrency=1`（日志 `artifacts/closing-32/rem-r11-full-test.log`，Node v24.21.0，PATH 含 `C:\Users\24964\.cache\codeartsdoer\bin`，rg 14.1.1）：

```
ℹ tests 3275 / pass 3274 / fail 0 / cancelled 0 / skipped 1 / todo 0
ℹ duration_ms 744358.1792
EXIT=0
```

与 r10 的 3269 相比 +6：本轮新增 2 个单元用例（原因与时段补语、后一子句状态）＋ 3 个 `meta-preload-data` 解码用例 ＋ 1 个集成用例。`skipped 1` 为既有环境跳过项「r5 B1 监听不过」（固定端口 7911—7918 被占用，与 r10 同因）。环境项：`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 会 `spawnSync rg`，PATH 未含 rg 时报 `ENOENT`（与代码无关）；最终运行与 r11 审核同环境（rg 14.1.1），该例通过。

### 2.6 单文件体积（`>20000 B` count 必须为 0）

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
```

→ `CODE_COUNT=0`；全仓最大代码文件仍为 `tests/integration/waterfall/view.test.js` 19926 B。本轮触及文件：`html-document.js` 13372 B、`page-identity.js` 8308 B、`155-page-failure-notice.test.mjs` 10001 B、`155-preload-data-entity-decoding.test.mjs` 3277 B、`155-saved-homepage-maintenance.test.mjs` 17667 B。未压缩、未代码生成、未 `--no-verify`、未上调阈值；`page-identity.js` 由 19650 B 拆为 13372 ＋ 8308 B，是按功能边界拆分（原文件在 20 KB 下只剩 350 B）。

### 2.7 四校验器

```
node tools/verify-batch-plan.mjs      → 退出 0，PASS V1–V7
node tools/verify-schedule.mjs        → 退出 0，PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → 退出 0，PASS BATCH-TABLE B03（196 条，151 已实现 / 30 未实现 / 15 待依赖）
node tools/verify-readers.mjs         → 退出 0，PASS ZERO-READER keys=2141
```

`keys` 与 r10 相同（2141）：`html-document.js` 只把既有函数移出并导出（`decodeEntities`、`documentElements`，两者都有生产读者），未新增产出面对象键。

### 2.8 归属快照与账目

```
node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot-rem-r11.json --seqs <B03 196 seq>
→ SNAPSHOT modules=521 seq=373/196 missing=132 state=31（日志 rem-r11-snapshot.log）
```

模块数 520 → 521（新增 `html-document.js`），状态持有者仍 31，seq 覆盖与缺失集与 r10 逐项相同。`html-document.js` 无 import、无 `@state-holder`；`page-identity.js` 只 import `../platform/pixiv-user-verdict.js` 与 `./html-document.js`，导出仍只有 `isNormalHomepage`、`confirmHomepageIdentity`；新用例文件按 seq 前缀归到 155（`seqTests['155']` 五文件之一）。

账目：`artifacts/closing-32/rows-update-r11.json` 记录 3 行（148/156/158），由 `build-rows-update-r11.py` 从 r10 状态的 `fill.json` 生成，经 `apply-rows.py` 同时写回 `fill.json` 与验收矩阵（`OK fill=3 csv=3`）。改动：`loc` 的 `page-identity.js` 锚点改为 `html-document.js:9-24`（字符引用解码）、`html-document.js:116-139`（唯一 HTML 记号扫描）、`html-document.js:225-289`（文档级词法）、`page-identity.js:114-125`（结构证据）；`loc`/`plan` 的判据表述改为「同一子句内成立 + 接稿范围正列举 + 命名引用大小写不敏感」；`ev` 追加 r11 的单元与集成证据指针。`node tools/export-batch-table.mjs B03` 再生 `rule-table.md`（196 条），`verify-batch-table` PASS。

三载体核对（`artifacts/closing-32/scratch/check-r11-ledger.py`）：`fill.json` / 验收矩阵 CSV / `rule-table.md` 对 148、156、158 的 `loc`、`plan`、`ev`、`status` 逐字一致（`PASS THREE-CARRIER seq=3 bad=0`）；验收矩阵 556 行（含表头）、原件 537 行（含表头）前六列逐行一致（0 差异）。

## 3. 第 2—5 项逐条表态

| 项 | 整改涉及 | 自证 |
|---|---|---|
| **2 · 依赖接口不依赖实现** | `page-identity.js` 只 import `html-document.js` 导出的 `decodeEntities`、`documentElements`，只 import `pixiv-user-verdict.js` 导出的 `pixivUserVerdict`；`probe-verdict.js` 仍只调 `page-identity.js` 的两个导出 | 无深引用内部路径、无读写对方内部字段；`ENTITIES`、`CLAUSE_BREAK`/`EDGE`/`GAP`、`ARTIST_SCOPE`、`PAGE_UNAVAILABLE` 全部未导出，不构成公开面；依赖方向单向：`html-document`（无 import）← `page-identity` ← `probe-verdict` |
| **2 · 单一职责** | 拆为两个模块：`html-document.js` 只回答「这段 HTML 渲染成什么文档」（移走它，P 站与 D 站两条证据路径同时失效＝共灭）；`page-identity.js` 只回答「这个文档是不是该账号主页」（移走它，两条页面证据输出一起失效） | 已读导出面（2＋2 个导出）与全部调用方（`probe-verdict.js:8,87,98`）；本轮没有新增输出种类；未以导出个数或句式作判据 |
| **2 · 组合优先于继承** | 全部改动 | 无新增 `extends`；仍为纯函数与注入（`fetchGet`）组合 |
| **2 · 状态纪律** | 全部改动为纯函数：元素栈、`hidden`/`chrome` 帧标记都是单次调用的局部变量；解码只改局部字符串 | 快照 state=31 与 r10 一致，未新增模块级可变状态；新增集合、查表与正则均为只读常量，正则不带 `g`，无跨调用状态 |
| **2 · 单文件 ≤20 KB** | `page-identity.js` 拆分 ＋ 新增 `html-document.js` ＋ 3 个用例文件 | `CODE_COUNT=0`；最大代码文件 19926 B；未压缩、未代码生成、未 `--no-verify`、未上调阈值；拆分按功能边界（文档模型 / 身份判定），不是事后补救 |
| **3 · 禁止补丁套补丁** | F-12 三处根因 | 没有在旧判据上叠白名单或旁路：无主语分支是**替换**旧的补语排除表（不是在其后追加 `due` 例外）；跨度改为共用子句边界常量（不是给 `;` 单独加例外）；解码改在唯一的 `decodeEntities`（不是给 `&QUOT;` 单独加一行）；`probe-verdict.js`/`probe-runner.js` 一行未动，恢复仍只有一条权威链 |
| **4 · 不给不存在的东西加判定** | F-12 三处根因 | 新增符号全部有生产调用方且未导出；`ARTIST_SCOPE` 的每个分支都有用例（`for commissions`/`for requests`/`to new clients`/`while I`）；`CLAUSE_GAP` 只用于 `PAGE_UNAVAILABLE`；没有对上层已保证的「平台/UID 已核实」重复校验；没有为「以后可能」写回退分支（非法码点原样保留是解码器自身的输入边界，不是产品回退） |
| **5 · 修改空间** | F-12 三处根因 | 同一事实只在一处：HTML 记号＝`nextToken`，内容越过＝`contentEnd`，可见性＝`isHiddenElement`＋帧标记，文本边界＝`TEXT_BOUNDARY_ELEMENTS`，布局＝`isChromeElement`，字符引用＝`ENTITIES`＋`decodeEntities`，子句边界＝`CLAUSE_BREAK`（起点与跨度共用），接稿范围＝`ARTIST_SCOPE`，明确错误文案＝`FAILURE_NOTICE`，结构证据＝`isNormalHomepage`；调整任一规则只改一处，P/Y/D 两条路径与测试自动跟随；拆分后两个文件各留 6.6 KB／11.8 KB 余量，后续改动不再逼近上限 |

## 4. 未执行事项

未执行 git 提交（按派单要求）。本轮写入限于两个实现文件、3 个用例文件、三行账目、`rule-table.md`、验收矩阵、归属快照 `contract-snapshot-rem-r11.json`、`rows-update-r11.json`、`build-rows-update-r11.py`、红态/对照脚本（`scratch/repro-r11.mjs`、`scratch/repro-r11-pixiv-decoder.mjs`、`scratch/check-r11-ledger.py`）、测试日志（`rem-r11-red-unit.log`、`rem-r11-red-integration.log`、`rem-r11-green-unit.log`、`rem-r11-green-integration.log`、`rem-r11-targeted.log`、`rem-r11-repro-before.log`、`rem-r11-repro-after.log`、`rem-r11-pixiv-decoder.log`、`rem-r11-consumers.log`、`rem-r11-snapshot.log`、`rem-r11-full-test.log`）与本报告。
