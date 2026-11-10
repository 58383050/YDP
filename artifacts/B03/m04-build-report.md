# M4 施工报告（会话截断后续航收尾轮）

- 依据方案：`artifacts/B03/candidates/m04-plan.3e99fd4f.1.md`+`.2.md`+`.3.md`（卷 1→2→3 原始字节拼接，44077 B，SHA256 `3e99fd4f…cf1900`，开工前实算一致；方案已两审 PASS `m04-second-review-r4.md`）。
- 本轮（收尾）完成：reception.test.js 缺陷修复、句柄泄漏自查与修复、全量回归、四条工程校验、零读者清零、本报告。
- 前两轮已落：attribution 域 5 文件、007/008 迁移、societies、library/artist-panel/main 接线、8+5 个测试文件。

## 0. 本轮修复明细

| 项 | 内容 | 性质 |
|---|---|---|
| reception.test.js:8 | 补 `createIdentityRepository` import（来源 `src/server/identity/repository.js`，未改名、未建包装） | 测试代码缺陷修复（原 ReferenceError 致用例 5 FAIL） |
| reception.test.js:121-131 | 第二连接 `openDatabase` → `migrate` → `membershipOf` 包进 `try/finally`，`finally` 内 `reopened.close()` | 句柄泄漏修复（原断言失败时第二连接不关，整套 `node --test` 挂死 17 分钟） |
| source-preference.test.js | 两处第二连接同样包 `try/finally`（:44-56、:79-92） | 同上，防同类泄漏 |
| attribution/_fixture.js `startServer` | `t.after` 内先 `server.closeAllConnections()` 再 `server.close()` | keep-alive 连接会令 `close()` 等待不退；fixture 级修复，无全局清理器 |
| attribution/_fixture.js:8 | 修复两条 import 挤在一行的格式 | 格式 |
| src/server 7 处零读者删除 | 见 §4 第 4 项 | 产品代码（最高要求第 4 项整改） |
| 仓库根 dbg-*.mjs 调试脚本 | 已删除（dbg-a/c/d/sup06 等） | 残留清理 |

## 1. 全量回归与工程校验（命令原始末行）

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 349
ℹ suites 0
ℹ pass 349
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5053
（进程自然退出，real ≈ 5.8s，未用 --test-force-exit；基线 276 → 现 349，新增 73 例全绿、零既有失败新增）

$ node tools/verify-readers.mjs        → PASS ZERO-READER keys=439
$ node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-plan.mjs      → PASS V1–V7
```

分文件实跑（主控同表口径）：ai-gate 2、decisions 13、records-io 2、reception 5、repair-flow 6、routes 4、source-preference 3、sup-06 1、unit attribution 17、unit societies 6、unit web 2 —— 全部 PASS。

## 2. seq → 落点 → 测试 对照（28 条 M4 seq）

| seq | 落点（文件:行） | 测试 |
|---|---|---|
| 63 | 负向断言：KINDS 无 `cross_source_suspect` 类（review.js:7-16 枚举不含） | unit/reminder-type-negative.test.js:13,20（全仓静态扫描 0 命中） |
| 472 | identity/societies.js:27 `createSociety`（证据门/未确认保留）；:44 `addSocietyAccount`；007 迁移 society 列+society_account 表 | unit/societies.test.js:14,38,54（五类单项线索反例）；integ/reception.test.js:12 |
| 473 | attribution/repository.js:55-67 upsert（main_artist_id 列）；ownership.js:11 `applyOwnerDecision`（唯一写入口） | integ/decisions.test.js:18；unit/ownership.test.js:117（四类反例不指定主作者） |
| 474 | identity/societies.js:80 `listForPanel`（type:'society' 标识）；artist-panel/query.js:77（组合根注入，不 import identity）；routes.js:18 | integ/reception.test.js:75（混排+类型标识+不合并成员账号）。行内标识渲染留 B04/B03-M5（方案卷 3 §13） |
| 475 | review.js:63 `receiveItem`（work_owner_pending，入口端点 routes.js:18/#1 列表） | integ/reception.test.js:25 |
| 476 | identity/societies.js:55 `createRelation`（join/leave/rejoin、ended_at 未知保 NULL） | integ/reception.test.js:96（经真实 API+重启读回）；unit/societies.test.js:65,89 |
| 477 | identity/societies.js:8 `RELATION_KINDS` 恰两类冻结 | unit/societies.test.js:102 |
| 478 | review.js 受理分支 `trusted_society_attribution` 400（可信社团归属不入待核） | integ/reception.test.js:44 |
| 479 | ownership.js:104 `resolveArchiveTarget`（naming 派生、不猜测）；:118 `societyWorksForArtist`（视图包含） | unit/ownership.test.js:38,48,57。落盘执行消费归 B06 |
| 481 | review.js:107 `applyDecision`（整 PID 范围限于已核实身份；一页依据入 evidence） | integ/decisions.test.js:35 |
| 482 | review.js source_link relink 分支（建新链解除旧链、缺证不猜 PID）；008 yid 列 | integ/decisions.test.js:50 |
| 483 | review.js block 分支（屏蔽保留待核、不解 resolved） | integ/decisions.test.js:76 |
| 484 | ownership.js:72 `effectiveOwnership`（读时按现行绑定派生，[选择] S4）；identity/binding.js 绑定唯一写路 | integ/decisions.test.js:99（继承+单件反例）；unit/ownership.test.js:96；integ/source-preference.test.js:98（542 端到端） |
| 485 | review.js verdict='other' 校验（空白 400、不转屏蔽/批准、不标完成） | unit/review.test.js:44；integ/decisions.test.js:120 |
| 486 | ownership.js setPLinkState（008 p_link_state CHECK none/linked/disputed）；review.js dispute 分支 | unit/ownership.test.js:87；integ/decisions.test.js:134。前台展示面归 B05 |
| 487 | review.js applyDecision（确认按同 PID 扩展、范围反例） | integ/decisions.test.js:153 |
| 488 | review.js source_link unlink-only 分支（无正确 PID 仅解除） | integ/decisions.test.js:171 |
| 489 | review.js applyDecision（确认即画师级账号绑定，经 writeBinding 唯一写路） | integ/decisions.test.js:191 |
| 490 | ai-proposals.js:8 `createTask`（pending_ai 行，任务原文即备注） | integ/ai-gate.test.js:7；unit/ai-proposals.test.js:17,26 |
| 491 | ai-proposals.js:15 `createAiGate`（闸门：批准才执行/拒绝回待核/已决 409） | integ/ai-gate.test.js:31；unit/ai-proposals.test.js:43,78；unit/dependency-direction.test.js:65（写入路径 0 命中静态断言） |
| 492 | review.js:279 `undoDecision`（快照真实恢复、二次撤销 409）；decision 表审计链（008 before/supersedes/status）；routes.js PATCH note 即存 | integ/decisions.test.js:209,243；unit/review.test.js:71；integ/records-io.test.js:7；integ/routes.test.js:49 |
| 493 | 域面判定已落（状态/证据/结论链均可脱离 UI 验证）；**web 审核工作台 UI 面未做**（见 §3） | （UI 断言缺） |
| 494 | review.js defer 分支（留待办计数、无授权副作用） | unit/review.test.js:61；integ/decisions.test.js:256 |
| 495 | ownership.js:65 `assertNotConflictPaused` + repository.js `hasOpenConflict`（唯一判定点，review.js:142 调用） | unit/review.test.js:24；integ/decisions.test.js:276 |
| 496 | ownership.js setArchiveSociety（人工指定唯一社团、解除争议后才可下载）；society_tag_conflict 受理 | integ/reception.test.js:44；unit/ownership.test.js:38 |
| 497 | library/repair.js:24 `buildRepairPlan`（清单含 expectedSize/expectedDigest/conflictRisk）；:55 `applyRepairPlan`（SHA256 核验、目标保护、回滚）；review.js:330 `repairApproval`（批准快照/封印/recordExecution）；library/routes.js:71 apply 端点只信批准记录（§9.2-5） | integ/repair-flow.test.js:50,79,93,123,148,171（6 例）；integ/library/routes.test.js（批准执行 2 例改造） |
| 498 | review.js:390 `importRecords`（新记录一律 open、旧结论只作证据引用、不无声覆盖） | unit/review.test.js:96,115；integ/records-io.test.js:25 |
| 499 | web/shell/routes.js（列表/itemId/sharedIssueId 三种精确形态解析、非精确回 home 不猜测） | unit/web/routes.test.js:7,16 |
| （方案内）552 | ownership.js:132 `sourceProjection` + :159 `resolveMainSource`（两判定唯一实现） | unit/ownership.test.js:16,27；integ/source-preference.test.js:27,66（持久读回协议） |
| （后发）SUP-06 | review.js:63 受理并入分支（同 subject 并入不建第二条；UNIQUE(kind,subject_key) 结构防线，008 迁移；非查询去重） | integ/sup-06-coop-review-unique.test.js:9 |

## 3. 未完成 / 未覆盖项（如实列出，不冒充完成）

1. **【已由补做轮完成，见文末「M4 UI 面补做轮」】web 审核工作台 UI 面（方案卷 3 §49-52，M4 范围内）上一轮未做：**`src/web/review/` 3 文件未建；`src/web/main.js` hashchange 路由＋review-changed 订阅、`App.vue` 内容槽切换、`shell/store.js` reviewFilter/reviewRevision、`SourceButtons.vue` 184 接线均未动（git status 证实零改动）。已落部分：`web/shell/routes.js` 解析面＋单测（499 前半，方案卷 3 §28 提前至 M4 的部分）。涉及 seq 493（渲染/交互断言无法成立）、499 的入口消费端（提醒点击接线，挂载区在 B08）。**移交对象：主控决定下一轮派单（方案原定 M5 建面提前部分 + M5 余量）。**
2. **e2e 未跑**：review-workbench e2e 与 184 改造依赖 §3.1 的 web 面未建，无法执行。
3. **反向注入 SUP-06（SQLite RAISE 注入写失败路径）未做**：UNIQUE 结构防线已有正向断言（sup-06 test），写失败反馈路径的注入验收未执行。移交下一轮。
4. **勾选表回填未做**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 与 fill.json 由主控/并行会话负责（本会话硬约束禁碰）。本报告 §2 对照表即回填素材。
5. **后发裁决落点**：SUP-06 已落（§2 末行）；其余 SUP/REQ-D019 各行落点未在本轮逐行登记，须主控在勾选表侧对照。
6. 474 行内标识渲染（B04/B03-M5）、479 落盘执行（B06）、486 前台展示（B05）、478 挂载区渲染（B08）：方案明文的批间移交，非遗漏。

## 4. 最高要求第 2—5 项逐条自证

**第 2 项（模块化）**：attribution 域对 identity/library 只经组合根注入（main.js:35-52；测试夹具同型），产品代码零跨域 import——unit/dependency-direction.test.js:38（仅 §3.3 登记两条边）、:56（无反向依赖）、:83（全服务端 import 图无环）静态断言；societies 不直写 SQL（:78）；归属域全部用例 `node --test` 跑通、不启浏览器、不连 UI。

**第 3 项（禁止补丁套补丁）**：同一规则单一权威实现——kind 枚举唯一在 review.js KINDS（007/008 迁移不加第二处 CHECK，dependency-direction:71 断言）；552 两判定唯一在 ownership.resolveMainSource；497 执行唯一依据＝批准记录（library/routes.js:71-87，无请求体清单旁路，repair-flow:171 静态断言）；绑定写入唯一经 writeBinding。迁移 007/008 只追加新编号文件、不改 001/002 既有行，无后置修缮。无覆写、旁路、兼容层。

**第 4 项（禁止给不存在的东西加判定）**：本轮删除 9 个零读者产出键——`effectiveOwnership.conflictPaused`、`resolveArchiveTarget.folderName`（与 target 重复表示，同时违反第 5 项）、`clearAttributionYid`、`listSocietyWorks`、`listProposals`、`listSocietyAccounts`、服务对象 `membershipOf` 方法（standalone 导出有消费方故保留）——`verify-readers` 由 FAIL hits=9 修至 PASS keys=439。无不可达分支（block/relink/unlink 的 yid 校验按动作语义需要）。未建无调用方公开面。

**第 5 项（修改空间）**：同一事实单点表示——归属列只在 work_attribution（008 一处）、审核证据只在 review_item.evidence（append-only）、绑定事实只在 identity account 表（[选择] S4，读时派生免双写）；跨域接缝只在组合根一处（main.js:47-52；removal.js:17 预留数组按 §3.3 登记制）；008 只追加列，后续加列不牵连既有行。folderName 删除即消除 target/folderName 双重表示。

**第 1 项（功能完整）**：仅陈述实现事实——§2 对照表 28 条 seq 均有落点与测试（除 493 UI 面与 §3 所列未完成项如实标注）；不声称验收或勾选，勾选表逐行勾满由主控回填后成立。

## 5. 禁区声明

本会话**未触碰**：`artifacts/B03/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`tools/`、`_intake/`、`artifacts/B03/candidates/`。
说明：`git status` 显示 `tools/verify-schedule.mjs`（+27 行，S6 后发需求守卫）、`ledger/README.md`、`ledger/SCHEDULE.md`、`AGENTS.md`、`fill.json` 存在改动——均为**主控/并行会话**所落（AGENTS.md 2026-11-08 裁定的 S6 守卫与账目回填），非本会话所为，本会话只读运行了这些工具。

## 6. 残留清理

仓库根 dbg-*.mjs 调试脚本已全部删除；测试进程自然退出（无句柄残留）；`test-results/`、`node_modules/` 等既有目录未动。

---

# M4 UI 面补做轮（2026-11-08，主控裁定「工作台就是 M4 交付物」后补做）

## A. 新增/修改文件清单（文件:行）

**新增**

| 文件 | 内容 |
|---|---|
| `src/web/review/ReviewWorkbench.vue`（276 行） | 列表＋筛选（status/kind/subject 精确透传 #1）＋未处理计数＋刷新＋JSON 导出/导入（#8/#9）＋路由定位（itemId/issue 精确）＋未找到态＋列表退路 |
| `src/web/review/ReviewItem.vue`（294 行） | 单事项卡片：kind 徽标、结论下拉**切换即 POST**（492(1)）、备注保存（PATCH #3）、撤销（#5）、file_repair 执行按钮（携批准 decision id，§9.2-5）、成败反馈原文透传 |
| `src/web/review/EvidencePanel.vue`（137 行） | 证据条目直陈（append-only evidence）、AI 任务原文/建议/范围/不确定性（491）、approve/reject 闸门（#7）、处理结果反馈 |
| `tests/e2e/review-workbench.spec.js`（7 用例） | 493 功能清单/主题复用与反例、499 深链×2/未找到退路、review-changed 无刷新重取、491 AI 闸门 UI |
| `tests/integration/_listen.js` | 测试服务器端口守卫（见 §D） |

**修改**

| 文件:行 | 内容 |
|---|---|
| `src/web/shell/store.js:4-34` | 增 `reviewFilter`/`reviewRevision` 会话态（§6.4）；uiState 保持私有（R2C-04），对外只暴露 `bumpReviewRevision`/`onReviewChanged`/`getReviewFilter` 函数 |
| `src/web/main.js:20-27` | hashchange → `parseHash`（唯一解析）→ route props；SSE `review-changed` 订阅 → `bumpReviewRevision`（唯一订阅入口） |
| `src/web/App.vue:8-9` | 内容槽按 page 切换组件（review→Workbench，home→SourceButtons），布局骨架零改动 |
| `src/web/artist-panel/SourceButtons.vue:52,157-159` | 184 收口：「详细记录」改 `location.hash='#/review/?issue='+encodeURIComponent(faults[0].issue)`；**删除**占位提示与 detailOpen 弹层及其死 CSS；配色面零触碰（B24 不变量） |
| `src/server/attribution/review.js:284` | 根因修复：undo 记录自身不可再撤销（`verdict==='undo'` → 409 not_undoable）。此前 undo-of-undo 会以 `restored:true` 假成功（undo 行无 before 可恢复），属真实语义洞，非为过测试而改 |
| `tests/e2e/account-buttons-interaction.spec.js:171-217` | 两条 184 用例改造：控件性断言保留，点击后断言 URL hash 携带同一 issue＋工作台挂载＋占位提示 0 命中＋未找到退路回列表 |
| `tests/e2e/account-buttons-visual.spec.js:222-230` | 同上接收改造（悬停/提示断言逐字未动） |
| `tests/e2e/fixtures/m3-env.js` | 组合根增量装配 attribution 域（与 main.js 同型：review/ai/societies/attributionRoutes）；`call` re-export |
| `tests/integration/attribution/sup-06-coop-review-unique.test.js:46-84` | SUP-06 RAISE 注入用例（见 §C） |
| `tests/integration/{identity/routes.test.js, server/http.test.js, account-health/_fixture.js, library/_fixture.js, attribution/_fixture.js}` | startServer 改经 `listenFree`（§D） |

**零改动声明**：`src/web/shell/theme.js`、`src/web/shell/tokens.json`、AppBar.vue——theme.js 为 493 落点但按方案卷 1 §143「三文件只读既有 theme/tokens、不新增 token」只读使用（第 4 项：不为改而改）；tokens.json 硬约束禁碰。

## B. seq 493 / 499 / 184 落点与验收断言

**493（G-CAND-514）**：落点＝`src/web/review/` 三文件（construction-plan 104 行）。
- (1) 复用现行通用规范：缓动、控件悬停/禁用态、8px 间距节奏——样式值逐条出处见 §E；e2e 断言卡片圆角 4px、按钮 `#c2e7ff`/`#001d35`/圆角 10px、列表底 `#e9eef6`（计算样式锁定）。
- (2) 反例：e2e 断言无 `.wf-layout`、无 `.nav_drawer`（不复用 S04/F17/G129 局部规则）；布局骨架未动（panel-toggle 仍唯一）。
- (3) 功能清单：列表/筛选/逐条卡片/结论/备注/刷新/导入导出——e2e 用例 1 逐项走通；证据、范围、结果与失败反馈在卡片与 EvidencePanel 常显（不以低频隐藏）。

**499（G-CAND-520）**：落点＝`web/shell/routes.js`（上一轮已建）＋`ReviewWorkbench.vue` 定位器。
- (1) 深链 `#/review/:itemId`、`#/review/?issue=<sharedIssueId>` 直接定位真实记录（e2e 断言选中态 `review-item--selected`），无二次摘要页。
- (2) 定位不猜测：非精确形态回 home（unit/web/routes.test.js 上一轮已断言）；工作台 subject 查询＝#1 精确过滤透传。
- (3) 未找到/不可用：`review-not-found` 徽标＋列表退路＋不默认作结论（e2e 断言 `acct:*` issue 未找到态→返回列表路由）。
- (4) 只导航定位：工作台与卡片无任何自动结论/身份修改/抓取路径。

**184**：入口仍携带同一 sharedIssueId（`data-issue`），点击→`#/review/?issue=<同一 id>`（三条 e2e 断言 URL 精确相等）；「处理入口随 M4 提供」占位从产品代码与全部断言中消失。

## C. SUP-06 SQLite RAISE 写失败路径（`tests/integration/attribution/sup-06-coop-review-unique.test.js:46-84`）

注入 `CREATE TRIGGER sup06_write_failure BEFORE INSERT ON review_item … RAISE(ABORT,'sup06_write_failure')` 后：
- 受理返回 500 `{error:'sup06_write_failure'}`——失败如实反馈，不静默、不伪成功；
- 零半条记录：事项总数不变、目标 subject 0 行、既有事项与证据原样（append-only 不被半写破坏）；
- 解除注入后同一请求重试 200 created——失败是注入所致，受理面无永久损坏。

## D. 偶发批量失败的根因修复（`tests/integration/_listen.js`）

回归中 4 个无关用例曾同时报 `fetch failed: bad port`：undici（及 Chromium ERR_UNSAFE_PORT）拒绝向保留端口发请求，其中 6000/6566/6665-6669/6697 落在 Windows 动态端口段，`listen(0)` 随机命中即整台服务器不可访问。修法＝`listenFree(server)`：命中即关服换口重听；6 处夹具服务器启动点（identity/http/account-health×2/library/attribution/m3-env）统一改经该守卫。这是测试基础设施缺陷，非产品代码改动。

## E. UI 继承核对表（每个新样式值 → 出处）

| 值 | 用途 | 出处 |
|---|---|---|
| `#e9eef6` | 工作台容器/列表底 | 原件 66 行 customStyle `.theme--light.v-list{background:#e9eef6}` |
| `#c2e7ff` / `#001d35` / 圆角 `10px` / `padding:2px 12px` | 全部动作按钮（刷新/导入导出/撤销/执行/AI 闸门） | 原件 66 行 `.theme--light .v-btn{padding-bottom:2px;border-radius:10px;color:#001d35;background-color:#c2e7ff}` |
| 圆角 `4px` | 事项卡片、kind 徽标、反馈条、AI 块 | 原件 66 行 `.posts-image-card`（`.virtual-waterfall .posts-image-card{border-radius:4px}`、`.img_detail_tag` 构件圆角） |
| 间距 `8px`（容器 padding、flex gap、卡片 margin-bottom） | 全部间距节奏 | 原件 66 行 `.posts-image-card{margin-bottom:8px}`、`.justified-container{gap:8px}`；行 2406 `gutter="8px"` |
| `rgba(0,0,0,.4)` + `backdrop-filter:blur(10px)` | 卡片底部结论动作层 | 原件 66 行 `.posts-image-actions{background:rgba(0,0,0,.4);backdrop-filter:blur(10px)}` |
| `transition:.4s`、hover `opacity:.8` | 动作层与按钮动效 | 原件 66 行 `.posts-image-actions{transition:.4s}`；64 行 ydStyle `#enter-masonry:hover{opacity:.8}` |
| tag 三色 `#ffdcb0/#c97000`、`#f9d5ff/#ae3fc1`、`#c4ffc7/#0c9312` | kind 徽标（归属类/来源类/其他类展示分组） | 原件 66 行 `.img_meta_tag_list .img_detail_tag.tag_type_artist/copyright/character` |
| `#232322` 2px 描边 | 选中卡片 outline | 原件 64 行 ydStyle `a.thumb{border-bottom:2px solid;border-color:#232322}` |
| `13px` / `14px` 字号 | 辅助文字/正文 | 原件 64 行 `#enter-masonry{font-size:13px}`；66 行 `.posts-image-wh{font-size:14px}` |
| `#eaf1fb` + 圆角 `24px`/`20px` | 筛选输入、备注框、subject 输入 | 原件 66 行 `.app-bar-tag-input .v-input input{background-color:#eaf1fb;border-radius:24px}`、`.v-text-field--outlined{border-radius:20px}` |
| `#ba68c833` / `#8e24aa` / `font-weight:600` | 「未找到／不可用」徽标 | 原件 66 行 `.sel_menu_btn{background-color:#ba68c833;color:#8e24aa;font-weight:600}` |
| `rgba(0,0,0,0.2)` 边框 | 输入框/下拉边框 | `tokens.json` 键 `colors.light.border`（既有键同值字面；Vue 2 options API render 作用域不可达模块 import，故不作 CSS v-bind） |
| `#ffffff` 卡片底 | 事项卡片底色 | `tokens.json` 键 `colors.light.surface`（既有键） |
| `#a54438` | 失败反馈文字色 | `tokens.json` 键 `accountButtons.fault.main`（M3 既有故障色，G-CAND-183） |

无一处新配色常量/新圆角间距刻度；未引入第三方样式框架；`#1976D2/#FFFFFF/#121212` 缺口未扩散（未新增 tokens 键）。

## F. 回归与校验原始末行

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 350 / ℹ pass 350 / ℹ fail 0 / ℹ duration_ms 5666（进程自然退出，real ≈ 6s）

$ npx playwright test（全部 4 个 spec）
28 passed (10.9s)
  其中 account-buttons-interaction 9、account-buttons-visual 7、review-workbench 7、smoke 5

$ node tools/verify-readers.mjs        → PASS ZERO-READER keys=439
$ node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-plan.mjs      → PASS V1–V7
```

## G. 仍未完成项

1. **勾选表回填**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 与 fill.json 由主控/并行会话负责（本会话硬约束禁碰），本报告 §B 与 §2 对照表即回填素材。
2. **F13 深链注册**（B08）：184 入口已进工作台路由并携带 issue；F13 卡片域的注册归 B08（方案明文批间移交）。
3. 474 行内标识渲染（B04/B03-M5）、486 前台展示（B05）、479 落盘执行消费（B06）、478 挂载区渲染（B08）：方案明文批间移交。

## H. 最高要求第 2—5 项逐条自证

**第 2 项（模块化）**：web 三组件只消费既有 HTTP 端点（#1—#9 与 497 执行面），界面层零归属判定、零证据合并（evidence 只直陈）；路由解析唯一在 `shell/routes.js`（499 单测锁定）；会话态唯一在 store.js；main.js 是唯一订阅/挂载入口。领域面（server）脱离 UI 全部可测（350 例无浏览器）。

**第 3 项（禁止补丁套补丁）**：撤销语义洞的修法落回唯一权威实现点 review.js `undoDecision`（284 行一条卫语句），未在 UI 层补偿性拦截、未建旁路端点；184 由「占位提示」改为「真实路由」，删除占位与 detailOpen 块（消费方消失即删，含死 CSS），不是叠加；UI 继承全部取既有构件与既有键，无第二套设计语言。

**第 4 项（禁止给不存在的东西加判定）**：本轮删除了两处中间产物死代码（Workbench 坏 watcher、SourceButtons 死 CSS）；`verify-readers` PASS keys=439（零零读者键）；theme.js 无调用方改动即零改动；undo 按钮 v-if 与服务端 409 是同一不变量（undo 行不可撤销）的界面呈现与权威判定，非重复校验（界面只隐藏入口，不自行判定语义）。

**第 5 项（修改空间）**：会话态三字段集中在 store.js 一处；App.vue 内容槽切换只加两个分支不动骨架；SourceButtons 改动局限在入口按钮与其 data 块（配色面零触碰，B24 不变量保持）；`_listen.js` 单一实现六处消费，替代六份复制；EvidencePanel 与 ReviewItem 职责分立（证据只读 / 动作写），后续加结论类型只动 verdict 选项与 KINDS 徽标映射各一处。

## I. 禁区声明

本会话**未触碰**：`artifacts/B03/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`tools/`、`_intake/`、`artifacts/B03/candidates/`、`src/web/shell/tokens.json`。
