# CLOSING-30 · B04 补缺执行报告

日期：2026-12-08　批次：B04　执行席：`codex/gpt-6.2-sol`（medium）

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

## 结论

- 对照 `artifacts/acceptance-final/gap-scan-report.md` §4.1.2／§4.3.1：B04 的 **20 行「未实现」** 已逐行核查；其中 **19 行补齐为真实产品功能并判已实现**，**1 行（CSV 254／seq 253／G-CAND-266）按 `artifacts/closing-3/s04-recheck.md:61` 的裁定继续保持 `OPEN_DEFERRED`，判未实现**——该行是用户明确的延期授权，不是本轮可补的产品功能。
- **15 行 B04 账目冲突已核销**：11 行「矩阵未实现／批次账已实现」中 10 行经复跑后矩阵升为已实现；seq 253（CSV 254）按 closing-3 保持 `OPEN_DEFERRED`，两账统一为未实现。4 行「矩阵不涉及／批次账已实现」统一为已实现（登记型义务，证据引 `artifacts/B04/evidence/m6-closeout.md` §5—§8，替换原先只引检索索引 JSON 的写法）。矩阵与 `fill.json` 对 24 行逐列逐字一致（脚本核对 mismatch=0）。
- 账目结果：`fill.json` **290 已实现 / 24 待依赖 / 1 未实现**（原 282/33/0）；验收矩阵 **470 已实现 / 83 未实现 / 2 不涉及**（原 447/102/6）。`rule-table.md` 由 `node tools/export-batch-table.mjs B04` 机械再生，未手改。

## 一、逐行交付表（20 行未实现 + 4 行登记型冲突）

| CSV 行 | 规则ID | seq | 义务要点 | 实现位置 | 可运行证据 | 状态 |
|---:|---|---:|---|---|---|---|
| 136 | G-CAND-142 | 135 | Y 遍历三态＋已保存游标＋本轮冻结边界同屏 | `src/server/crawl/source-progress.js:16`（`fetchedFact`）`:180`（`projectSourceProgress`）；`src/server/crawl/engine.js:149-221`；`src/web/dashboard/TaskSourceProgress.vue:31`；`src/web/dashboard/source-labels.js:36` | `tests/integration/crawl/135-source-progress-facts.test.mjs:44`「135/136/137/141/142 Y 游标与冻结边界…」；`tests/unit/crawl/135-source-progress.test.js:23`；`artifacts/closing-30/probe-b04-task-progress.log`（cursor 9001／boundary 9003／遍历结束，PROBE_PASS） | 已实现 |
| 137 | G-CAND-143 | 136 | 实际检查数／筛选后保留数分别统计 | `src/server/crawl/source-progress.js:140`；`src/server/crawl/counters.js:33`（`withValidDetail`）；`src/web/dashboard/source-labels.js:19` | `tests/integration/crawl/135-source-progress-facts.test.mjs:44`（检查/保留独立）；`tests/unit/crawl/135-source-progress.test.js:23`（取 counters，不拿游标差推算） | 已实现 |
| 138 | G-CAND-144 | 137 | P 已处理位置／候选总数／遍历三态＋候选进度 | `src/server/crawl/source-progress.js:134`（`candidatePercent`）`:140`；`src/web/dashboard/source-labels.js:79` | `tests/integration/crawl/135-source-progress-facts.test.mjs:44`；`tests/unit/crawl/135-source-progress.test.js:88`；`probe-b04-task-progress.log`（候选 10／已处理 4／40%／未结束，PROBE_PASS） | 已实现 |
| 140 | G-CAND-146 | 139 | P 聚合五态＋可证实原因／证据／核对时间 | `src/server/crawl/source-progress.js:96`（`pixivAggregate`）；`src/server/crawl/task-event-repository.js:20`（`pixivDetailFacts`）；`src/web/dashboard/source-labels.js:42/56/68/79` | `tests/integration/crawl/135-source-progress-facts.test.mjs:81`；`tests/unit/crawl/135-source-progress.test.js:50`；`probe-b04-task-progress.log`（all_404／列表接口返回 404／profile_all／2023-11-15 06:13，PROBE_PASS） | 已实现 |
| 141 | G-CAND-147 | 140 | P 影响范围说明＋Y 独立状态，不猜注销 | `src/web/dashboard/source-labels.js:70`（`PIXIV_IMPACT`）`:100`；`src/web/dashboard/TaskSourceProgress.vue:164` | `tests/integration/crawl/135-source-progress-facts.test.mjs:81`（Y 状态独立不串值）；`tests/unit/web/135-source-progress-labels.test.js:95`；`probe-b04-task-progress.log`（「列表接口 404 观察，不等于账号注销；如需处置经 F13 现有通知审核路径」，PROBE_PASS） | 已实现 |
| 142 | G-CAND-148 | 141 | 逐 UID 仅 active/dead/pending 三态 | `src/server/crawl/source-progress.js:117`（`uidStatesOf`）；`src/web/dashboard/source-labels.js:50/95` | `tests/integration/crawl/135-source-progress-facts.test.mjs:44`；`tests/unit/crawl/135-source-progress.test.js:88`；`probe-b04-task-progress.log`（「UID 42 · 列表 404 · UID 43 · 待确认」，PROBE_PASS） | 已实现 |
| 143 | G-CAND-149 | 142 | 逐 UID 不加候选数；画师聚合候选保留 | `src/server/crawl/source-progress.js:140`（逐 UID 只给 state；整体 `candidates/processed` 由 `sumOf` 保留） | `tests/unit/crawl/135-source-progress.test.js:88`「141/142 逐 UID 只三态、无候选数」；`probe-b04-task-progress.log`（UID 行仅状态；整体候选 10／已处理 4 保留，PROBE_PASS） | 已实现 |
| 204 | G-CAND-211 | 203 | 基本 PID 详情与逐页信息完成度分开（4/5≠5/5） | `src/server/platform/works/record-fetcher.js:12/29-34`；`src/server/crawl/task-event-repository.js:20`；`src/server/crawl/counters.js:33`；`src/web/dashboard/source-labels.js:8/79` | `tests/integration/crawl/135-source-progress-facts.test.mjs:109`「203 …5 页得 4 页显示 4/5 而非 5/5」；`tests/unit/crawl/135-source-progress.test.js:105`；`probe-b04-task-progress.log`（有效详情 1／基本详情 2／4:5，PROBE_PASS） | 已实现 |
| 212 | G-CAND-219 | 211 | P 成果首页主层突出新增 PID 合计与新收录图片 | `src/server/crawl/results.js:135-142`（`overview.pixiv`）；`src/web/dashboard/PixivKpiCards.vue:9-20`；`src/web/dashboard/ResultsPage.vue:19`；`src/web/dashboard/source-labels.js:105` | `tests/unit/crawl/211-pixiv-results.test.js:23/36/50`；`tests/unit/web/219-pixiv-kpi.test.js:32/53`；`artifacts/closing-30/probe-b04-pixiv-kpi.log`（P 层在批次总览前、主/次层级、未知不冒充，PROBE_PASS） | 已实现 |
| 253 | G-CAND-264 | 252 | 去除 S04 独立大标题／副说明／「独立预览」徽标 | `src/web/dashboard/DashboardPage.vue`（负向） | `tests/e2e/dashboard/dashboard-shell.spec.js:135`「252/254/258 壳负向…」；`probe-b04-shell.log`（h1Count=0、无「独立预览」/「全部数据为示例」，PROBE_PASS） | 已实现 |
| 254 | G-CAND-266 | 253 | 截图不符区域登记 OPEN_DEFERRED，整体验收再改 | `artifacts/B04/evidence/open-deferred.md:12-45`（登记型，无代码改动） | `artifacts/B04/evidence/open-deferred.md:4`（状态字串固定 OPEN_DEFERRED）；`artifacts/closing-3/s04-recheck.md:61`（保持 OPEN_DEFERRED） | 未实现（OPEN_DEFERRED） |
| 255 | G-CAND-267 | 254 | 页签不进全局顶栏；端口详情操作在本卡标题栏 | `src/web/shell/topbar-model.js:8`（`data-testid="dashboard-toggle"`）；`src/web/dashboard/PortCard.vue` | `tests/e2e/dashboard/dashboard-shell.spec.js:135`；`probe-b04-shell.log`（顶栏 7 项、无端口监控/抓取任务/运行状态/日志/统计/查新/队列，PROBE_PASS） | 已实现 |
| 257 | G-CAND-269 | 256 | S04 先功能内容、再分页排布、最后整体验收（门控顺序） | `artifacts/B04/evidence/m6-closeout.md:102`（§5 登记 seq 256） | `artifacts/B04/evidence/m6-closeout.md:102-118`（①功能与内容 Grill 完 →②才问分页/排布 →③整体验收对比） | 已实现 |
| 258 | G-CAND-270 | 257 | 功能内容 Grill 完成前不产出完整 HTML 预览 | `artifacts/B04/evidence/m6-closeout.md:119`（§6 登记 seq 257） | `artifacts/B04/evidence/m6-closeout.md:119-138`（交付物负向清单）；本批交付清单无整页 HTML/真实比例截图 | 已实现 |
| 259 | G-CAND-271 | 258 | 沿用自动重试，不新增手动重试按钮/流程 | `src/web/dashboard/DashboardPage.vue`；`src/web/dashboard/PortCard.vue`（负向） | `tests/e2e/dashboard/dashboard-shell.spec.js:135`；`probe-b04-shell.log`（`hasRetry=false`／`hasManualRefresh=false`，PROBE_PASS） | 已实现 |
| 266 | G-CAND-279 | 265 | S04 功能与内容覆盖定案（≠实现验收） | `artifacts/B04/evidence/m6-closeout.md:139`（§7 登记 seq 265） | `artifacts/B04/evidence/m6-closeout.md:139-164`（定案＝需求覆盖确认，不是实现验收） | 已实现 |
| 267 | G-CAND-280 | 266 | S04 四内容组框架，最终四内页依 G283/G284 | `artifacts/B04/evidence/m6-closeout.md:165`（§8 登记 seq 266） | `artifacts/B04/evidence/m6-closeout.md:165-179`（四内容组为框架，最终四内页与顺序依 G283/G284） | 已实现 |
| 399 | G-CAND-415 | 398 | 新增画师提示区限高、超出区内滚动 | `src/web/dashboard/NewArtistToasts.vue:15`（maxHeight） | `tests/e2e/dashboard/results-toast-region.spec.js:36`「398/399/406/416/417/418/419/429…」；`probe-b04-toasts.log`（clientHeight=128／scrollHeight=260，PROBE_PASS） | 已实现 |
| 400 | G-CAND-416 | 399 | 最多完整显示 3 条，第 4 条起区内滚动 | `src/web/dashboard/NewArtistToasts.vue:50`（`MAX_VISIBLE`） | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（6 条内容、128=3×40+2×4，PROBE_PASS） | 已实现 |
| 417 | G-CAND-433 | 416 | 通知区自定义细滚动条，仅复用 G129 视觉 | `src/web/dashboard/NewArtistToasts.vue:213-218`（scrollbar-width） | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（track 14／thumb 5→hover 8，PROBE_PASS） | 已实现 |
| 418 | G-CAND-434 | 417 | 滑块常态 5px／悬停 8px | `src/web/dashboard/NewArtistToasts.vue:230-242`；`src/web/shell/tokens.json:68-69` | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（thumbWidth=5／hoverWidth=8，PROBE_PASS） | 已实现 |
| 419 | G-CAND-435 | 418 | 滑块鼠标命中宽 14px | `src/web/dashboard/NewArtistToasts.vue:243-253`；`src/web/shell/tokens.json:70` | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（hitWidth=14px，PROBE_PASS） | 已实现 |
| 420 | G-CAND-436 | 419 | 滑块最短纵向 32px，不溢出轨道 | `src/web/dashboard/NewArtistToasts.vue:161`；`src/web/shell/tokens.json:71` | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（thumbHeight=63 ≥ 32，PROBE_PASS） | 已实现 |
| 430 | G-CAND-450 | 429 | 非空恒预留 14px 透明轨道空间 | `src/web/dashboard/NewArtistToasts.vue:209`（padding-right） | `results-toast-region.spec.js:36`；`probe-b04-toasts.log`（paddingRight=14px／trackVisible=true，PROBE_PASS） | 已实现 |

> 说明：CSV 行 254（seq 253）保留 `未实现` 是 closing-3 的明确裁定（`OPEN_DEFERRED` 不得标 PASS/RESOLVED）。本轮把 `fill.json` 的旧「已实现」同步改判为「未实现」，消除两账冲突；其余 23 行两账逐字一致。

## 二、代码与用例改动

### 2.1 新增

| 文件 | 职责 |
|---|---|
| `src/server/crawl/source-progress.js` | 来源进度投影与事实构造（纯函数）：`progressFactKey`／`fetchedFact`／`failedFact`／`processedFact`／`exhaustedFact`／`pixivDetailFact`／`candidatePercent`／`projectSourceProgress`；Y 游标与边界、P 五态聚合、逐 UID 三态、候选进度、基本详情与页信息。 |
| `src/web/dashboard/source-labels.js` | 来源进度与 P 成果的展示用词（键→用词、时间/比例格式化）：`SOURCE_FIELDS`／`SOURCE_TRAVERSAL`／`SOURCE_AGGREGATE`／`UID_STATE`／`SOURCE_REASON`／`SOURCE_EVIDENCE`／`PIXIV_IMPACT`／`sourceFieldText`／`uidStateText`／`pixivImpactText`／`PIXIV_KPI_LABELS`。 |
| `src/web/dashboard/PixivKpiCards.vue` | P 抓取成果主展示层：新增 PID 合计／新收录图片为主层，完整/部分新增 PID 为次级；复用 `KpiCard` 构件。 |
| `tests/integration/crawl/135-source-progress-facts.test.mjs` | 135/136/137/139/140/141/142/203 端到端事实投影（3 例）。 |
| `tests/unit/crawl/135-source-progress.test.js` | Y 游标/边界、遍历三态、P 五态、候选进度、逐 UID 无候选数、203 分列（5 例）。 |
| `tests/unit/web/135-source-progress-labels.test.js` | 枚举键→固定用词、P 字段同屏、Y 不显 P 专属字段（3 例）。 |
| `tests/unit/crawl/211-pixiv-results.test.js` | 219 P 主层取数／未知／未参与（3 例）。 |
| `tests/unit/web/219-pixiv-kpi.test.js` | 219 主层顺序／未知不冒充（2 例）。 |

测试先行：5 个新用例文件共 16 例先于实现落盘；红态可复现（回退 `source-progress.js`／`source-labels.js`／`PixivKpiCards.vue` 后，新用例因模块或导出缺失失败），绿态见 §四（定向 41 例通过、全量 2933/2932/0/1）。

### 2.2 修改

- `src/server/crawl/engine.js`：进度状态改为 `{account, record, facts}`，`persist()` 统一写 `progress_json`；每账号取数前后与每记录后写事实；取数失败先写 `outcome` 再按原路径抛错；`p_valid_detail` 事件改用 `pixivDetailFact`。
- `src/server/crawl/task-view.js`／`src/server/wiring/log-domain.js`：`createTaskView` 注入 `accountsOf`，组合根以 `identityRepo.listAccounts` 提供真实账号行；来源进度改用 `projectSourceProgress`。
- `src/server/platform/works/record-fetcher.js`：`pageComplete()` 单处判据；`pRecord` 增 `basicDetail/pagesComplete/pagesTotal`，`onlineValidDetail` 由这些派生。
- `src/server/crawl/task-event-repository.js`：新增 `pixivDetailFacts(roundIds, artistId)`（每 PID 取最新；validDetail＝有 sourcePid 的 PID 数；basicDetail；pageInfo 仅当全部 basic 且有 pagesTotal）；删除已无调用方的 `countValidPixivDetails`（`verify-readers` 由 FAIL hits=1 转 PASS）。
- `src/server/crawl/counters.js`：`withValidDetail` 改调 `pixivDetailFacts`，按非空项附加 `validDetail/basicDetail/pageInfo`。
- `src/server/crawl/results.js`：`overview.pixiv = {newPidTotal, completeWorks, partialWorks, newImages}`；P 未参与为 `null`，合计需两项可信。
- `src/web/dashboard/labels.js`：来源进度用词按功能边界拆出到 `source-labels.js`（17,736 B）；`TaskSourceProgress.vue`／`TaskLastRound.vue`／`PixivKpiCards.vue` 改为从新模块取词。
- `src/web/dashboard/TaskSourceProgress.vue`：字段经 `display(s,k)` 与 `uidStateText` 渲染；P 条件字段同屏。
- `src/web/dashboard/KpiCard.vue`：增 `kind`（testid 前缀）与 `size`（primary 28px）；`ResultsPage.vue` 将 `PixivKpiCards` 置于 `BatchKpiCards` 之前，空数据 `overview.pixiv = null`。
- `tests/e2e/dashboard/_task-payload.js`：uidState `'ok'`→`'active'`（与三态契约一致）。
- `tests/unit/crawl/engine.test.js`：两处 `progress_json` 全串比较改为只比较 `{account, record}`（facts 现与进度同条持久化）。

### 2.3 20 KB 拆分（最高要求 2 的机检落地）

施工后 `engine.js`（20,227 B）与 `labels.js`（22,571 B）超限。按功能边界拆分，未压缩、未改阈值：

- 进度事实的形状与转移从 `engine.js` 移入 `source-progress.js`（纯函数）；`engine.js` 19,352 B。
- 来源进度与 P 成果用词从 `labels.js` 移入 `source-labels.js`；`labels.js` 17,736 B，`source-labels.js` 5,185 B。
- 最终 `src/`、`tests/` 代码文件 `CODE_COUNT=0`。

## 三、账目同步

- 验收矩阵：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 仅改第 7—10 列，24 行；保持 UTF-8 BOM + CRLF，555 数据行 × 10 列不变（`git diff --numstat` 24 增 24 删）。
- 批次账：`artifacts/B04/fill.json` 同 24 行的 `loc/plan/ev/status` 与矩阵逐字一致；9 行由待依赖转已实现并移除 `depends`，seq 253 由已实现改判未实现；追加 CLOSING-30 记账说明。
- 规则对照表：`node tools/export-batch-table.mjs B04` 再生 `artifacts/B04/rule-table.md`；`node tools/verify-batch-table.mjs B04` 末行 `PASS BATCH-TABLE B04`，统计 290 已实现 / 24 待依赖 / 1 未实现。
- 交叉核对脚本：24 行矩阵与 `fill.json` 的 `loc/plan/ev/status` 四列 `mismatch 0`。
- 只读复扫（`scan_stage2.py` 输出重定向到临时目录，不改仓库）：B04 `conflicts 0 / empty_ev 0`，270 已实现 / 1 未实现（seq 253）；本单 24 行 `issues=[]`（seq 253 仅 `not_implemented_but_anchors_resolve`，属延期登记的预期形态）。全仓唯一坏锚点为既有 B02 行 50 `src/server/platform/network-health.js:15-41`（超出文件行数），不在本单范围。

## 四、Gate 实跑

以下均为本机实际命令与输出（日志在 `artifacts/closing-30/`）：

| Gate | 命令 | 实际结果 |
|---|---|---|
| 全量测试 | `node --test --test-concurrency=1` | `tests 2933 / pass 2932 / fail 0 / cancelled 0 / skipped 1`，`duration_ms 1023299.487`，EXIT=0（日志 `full-node-test-2.log`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File` + 代码扩展名过滤 | `CODE_COUNT=0`；最大代码文件 `tests/integration/waterfall/view.test.js` 19,926 B |
| 批次计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2071` |
| 批次表 | `node tools/verify-batch-table.mjs B04` | 末行 `PASS BATCH-TABLE B04` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `{"status":"PASS_PACKAGE_CHECKS_ONLY","files":102,"G":536,"nonG":572,...,"old_implementation_payloads":0,"zip_compared":true}` |
| 前端构建 | `node node_modules/vite/bin/vite.js build` | `✓ built in 39.86s`（EXIT=0；仅 chunk >500 kB 警告） |
| 浏览器探针 | 4 个 Puppeteer 探针（服务 15199，构建后重跑） | `probe-b04-shell.log` 17/17、`probe-b04-toasts.log` 9/9、`probe-b04-task-progress.log` 16/16、`probe-b04-pixiv-kpi.log` 10/10，均 `PROBE_PASS` |

## 五、五项自证

**1. 功能完整**：上表 24 行逐行给出实现位置与可运行证据（测试用例名、`文件:行`、探针日志）；20 行缺口全部有终态——19 行已实现、1 行 OPEN_DEFERRED 未实现（用户延期裁定）。未交付项仅 seq 253，归属 `artifacts/B04/evidence/open-deferred.md` 的第 ③ 阶段整体验收。其余 B04 待依赖 24 行未在本单范围内改判，`depends` 原样保留。

**2. 模块化**：
- 依赖接口：`engine.js` 只从 `source-progress.js` 取导出的纯函数；`TaskSourceProgress.vue`／`TaskLastRound.vue`／`PixivKpiCards.vue` 只从 `source-labels.js` 取导出的用词函数/常量；无深引用、无读写对方内部字段。
- 单一职责：`source-progress.js` 移走后，来源进度投影（游标/边界/五态/UID/候选/页信息）全部失效；`source-labels.js` 移走后，来源与 P 成果的全部固定用词失效；`PixivKpiCards.vue` 移走后，P 主层层级消失；各自共灭，无「还…还…」。
- 组合优先：未新增 `extends`；`createTaskView` 以 `accountsOf` 注入账号来源，组件以 props/组合复用 `KpiCard`。
- 状态纪律：未新增模块级可变状态；`state = {account, record, facts}` 是 `executeTask` 内每次调用的局部值，经 `repository.updateTask` 持久化，不属于全局/模块级持有者；未新增 `@state-holder`。
- 20 KB：`CODE_COUNT=0`，超限文件已按功能边界拆分（见 §2.3）。

**3. 禁止补丁套补丁**：来源进度事实只有一个权威实现（`source-progress.js`），P 详情事实只有一个权威实现（`task-event-repository.pixivDetailFacts`），计数只在 `counters.js`，展示用词只在 `source-labels.js`。未新增覆写、旁路或兼容层；删除 `countValidPixivDetails` 而非保留第二套有效详情口径。

**4. 禁止给不存在的东西加判定**：删除零读者导出 `countValidPixivDetails` 后 `verify-readers` 由 `FAIL hits=1` 转 `PASS keys=2071`；新增导出均有真实调用方；未写不可达分支或「以后可能」回退；不对上层已保证的不变量重复校验（`pageComplete` 单处判据，`onlineValidDetail` 由其派生）。

**5. 修改空间**：进度事实形状集中在 `source-progress.js` 一处；来源用词集中在 `source-labels.js` 一处；矩阵与 `fill.json` 对 24 行逐字一致，`rule-table.md` 机械再生，同一事实不在多处手写。拆分后单文件均有余量（`engine.js` 19,352 B、`labels.js` 17,736 B），小改动落回对应功能模块即可。

## 六、遗留与去向

- CSV 254／seq 253（G-CAND-266）：`OPEN_DEFERRED`，待第 ③ 阶段整体验收对比后整改；本轮未改产品区域，未标 PASS。
- B04 其余 24 行 `待依赖` 不在 CLOSING-30 范围，`depends` 与状态保持原样；其去向仍由 `@B05/B06` 等依赖指针承载。
