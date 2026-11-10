> 本文件为一审只读会话输出正文，由主控原样落盘（审核会话不写项目文件），未修改任何判定内容。

复核完毕，所有数字已重新落地。以下为一审结论全文（只读，未改任何文件；请主控落盘为 `artifacts/B03/m04-code-first-review-r1.md`）。

---

# M4 施工代码 · 一审结论（只读，逐条回原件与冻结样式块）

**FAIL / 2 阻断**

复算 SHA256 前 12 位（本人重算，与报告自述无关）：
`m04-build-report.md c462f066b5f1` ｜ `plan 合并 3e99fd4fe7d1…cf1900`（全文 `3e99fd4fe7d15ff…a810943c3cf1900`，与报告 §0 声明一致）｜ `ReviewWorkbench.vue 3e17d1449de1` ｜ `ReviewItem.vue a7d91d232c13` ｜ `EvidencePanel.vue 8cea8f36f3d2` ｜ `tokens.json e0ec7276a73b` ｜ `shell/routes.js 058647d4dad6` ｜ `web/main.js 8af7008b8d3c` ｜ `App.vue 5bbf0fcd9fb5` ｜ `SourceButtons.vue 6028c007c7af` ｜ `review.js f26e36df2763` ｜ `ownership.js e50decf138b6` ｜ `attribution/routes.js 0de44493768c` ｜ `societies.js bf0a8a380798` ｜ `_listen.js 42eb41f7d051` ｜ `review-workbench.spec.js 6390ac03d12e`。

**实际改动面（git status/diff，不采信报告清单）**：`ownership.js / review.js / routes.js / societies.js / review/*.vue` 均为 `??` 新增；`tokens.json`、`theme.js` `git diff` 为空（判据要求"本批禁改"成立）；迁移仅追加 `007/008`，`001–006` 未动；`SourceButtons.vue` 等 M3 既有文件为改造。

---

## 必核 1 — 功能完整（28 seq，逐条回 `G_CURRENT_EFFECTIVE_CLEAN.json`）

映射经施工方案 §7 核对：seq→`G-CAND-(seq+21)`（472→493，493→514，499→520，逐行可回查）。`seq 493 = G-CAND-514`、`seq 499 = G-CAND-520`。「成立」= 实现位置 + 证据测试名双全且可回查。

| seq | G-CAND | 原件义务要点 | 实现位置 文件:行 | 证据测试名 | 判定 |
|---|---|---|---|---|---|
| 63 | 084 | 提醒类型枚举不含 `cross_source_suspect`，全仓无创建路径 | `review.js` KINDS | `63 提醒类型枚举 0 命中` / `63 全仓无创建该类事项的代码路径` | 成立 |
| 472 | 493 | 社团独立身份建档、成员画师身份独立、证据门 | `societies.js` createSociety | `472 社团独立建档` / `472 五类单项线索反例` / `472 证据门` | 成立 |
| 473 | 494 | 主作者归入、参与关联保留、不重复归入 | `ownership.js:11` applyOwnerDecision | `473 待核确认后归入` / `473 主作者归入与参与关联…` | 成立 |
| 474 | 495 | 混排读面＋类型标识、不合并成员账号 | `societies.js` listForPanel | `474 混排与类型标识读面＋不合并成员账号` | 成立 |
| 475 | 496 | 待核入口、主作者待核实呈现、不猜归属 | `review.js` receiveItem | `475 待核入口与主作者待核实呈现` | 成立 |
| 476 | 497 | 社团—成员关系多对多、退出重加入历史 | `societies.js` createRelation | `476 退出重加入历史` / `476 多对多与历史留存` / `476 无可信时间不补造` | 成立 |
| 477 | 498 | 关系两类枚举、无第三/四类、ended 不判在任 | `societies.js` RELATION_KINDS | `477 两类枚举与历史状态` | 成立 |
| 478 | 499 | 可信社团作品不入待核集合、不虚构确认状态 | `review.js` receiveItem（400 trusted_society_attribution） | `478 可信社团作品不入待核集合` | 成立 |
| 479 | 500 | 归档目标唯一社团文件夹名、不猜测 | `ownership.js:104/118` | `479 归档目标` / `479 反例不猜测归档` / `479 参与画师视图包含` | 成立 |
| 481 | 502 | 整 PID 范围与一页依据留痕 | `review.js` applyDecision | `481 整 PID 范围与一页依据留痕` | 成立 |
| 482 | 503 | 纠错建新链解除旧链、缺证不猜 PID | `review.js:208` | `482 纠错建新链解除旧链` | 成立 |
| 483 | 504 | 正确关联取消错属、证据不足仅屏蔽 | `review.js:214` | `483 正确关联取消错属` | 成立 |
| 484 | 505 | 确认即绑定与账号级继承 | `identity/binding.js` writeBinding | `484 确认即绑定与账号级继承` / `542/484 生效归属读时派生` | 成立 |
| 485 | 506 | 空白备注 400、不转屏蔽批准 | `review.js` applyDecision | `485 空白备注 400` / `485 其他备注` | 成立 |
| 486 | 507 | 争议关联不作可信来源判定面 | `review.js:219` setPLinkState | `486 争议关联不作可信来源判定面` | 成立 |
| 487 | 508 | 单页确认扩展全 PID、范围反例 | `review.js` applyDecision | `487 单页确认扩展全 PID` | 成立 |
| 488 | 509 | 无正确 PID 仅解除、不自动推断 | `review.js:214` | `488 无正确 PID 仅解除` | 成立 |
| 489 | 510 | 确认即账号级绑定、对象反例不误绑 | `binding.js` | `489 确认即账号级绑定` | 成立 |
| 490 | 511 | 备注转 AI 待处理任务、不虚构反例 | `ai-proposals.js` submit | `490 备注转 AI 待处理任务` / `490/491 AI 只做建议` | 成立 |
| 491 | 512 | 批准后才执行、拒绝回待核、人工闸门 | `ai-proposals.js` decide + `EvidencePanel.vue` | `491 批准后才执行` / `491 闸门` / `491 AI 闸门 UI`(e2e) | 成立 |
| 492 | 513 | 选择即存/撤销真实恢复/审计只追加/导入导出/备注分离 | `review.js` + `ReviewItem.vue` | `492 选择即存／撤销真实恢复…` / `492 结论链` / `492 导出` / `492 plan(1) 备注编辑` | 成立 |
| **493** | **514** | **复用现行 UI；保持筛选/逐条卡片/Y/P 来源链接/作者 UID/结论下拉/备注/刷新/JSON 导入导出** | `ReviewWorkbench.vue` / `ReviewItem.vue` / `EvidencePanel.vue` | `493 工作台功能清单` / `493 主题复用` / `493 review-changed 重取`(e2e) | **部分成立（见下）** |
| 494 | 515 | 暂不处理留待办并计数、无授权副作用 | `review.js` applyDecision | `494 暂不处理留待办并计数` | 成立 |
| 495 | 516 | open 冲突暂停新归属、无冲突不受累 | `ownership.js:65` assertNotConflictPaused | `495 冲突暂停新归属` / `495 冲突闸门（单元面）` | 成立 |
| 496 | 517 | 结论应用归属写入 | `ownership.js:11`（decisions 夹具 §7 覆盖 494—496） | `decisions.test.js`「481—489、492、494—496」 | 成立 |
| 497 | 518 | 纠错清单字段/批准前 0 操作/批准后执行与回滚 | `library/repair.js` buildRepairPlan | `497 清单字段` / `497 批准前操作计数 0` / `497 执行闭合` / `497 批准后源内容变化 409` | 成立 |
| 498 | 519 | 新记录重新核实、导入不无声覆盖 | `review.js` importRecords | `498 新记录重新核实` / `498 导入语义` | 成立 |
| 499 | 520 | 路由 `#/review`、`#/review/:itemId`、`#/review/?issue=`、未匹配回 home、不猜测 | `shell/routes.js` parseHash + `ReviewWorkbench.vue` locate | `499 三种精确形态解析` / `499 定位器不猜测匹配` / `499 深链定位`×2 / `499 未找到退路` | 成立 |

- **184（另点名）**：成立。`SourceButtons.vue` `openReview()` 改为 `location.hash = #/review/?issue=…`，`detailOpen` 数据域、占位 `<div data-testid="account-menu-entry-note">处理入口随审核工作台（M4）提供</div>`、`account-menu__detail` 块与死 CSS 全部删除，`faultRecordLine` 删除；e2e 三条（`:171`、`:201`、反例 `:189`）断言真实路由 + 占位 `toHaveCount(0)` + 回列表。故障色未扩散，仍 `tokens.accountButtons.fault.main`。
- **seq 493 部分成立 / 待主控裁定（不单独判 FAIL）**：`G-CAND-514 §3` 逐字要求「保持旧审核工作流已存在的筛选、逐条卡片、**Y/P 来源链接、作者 UID**、结论下拉、备注、刷新及 JSON 导入/导出」。实读：`EvidencePanel.vue:53` 把来源渲染为纯文本 `来源 ${e.platform}:${e.sourceWorkId}（上传…）`，**全 `src/web/review/` 无来源 `href`**（唯一 `<a href>` 是导出按钮 `ReviewWorkbench.vue:24`）；`作者 UID` 仅以 `EvidencePanel.vue:52` 的 `合作线索 authorUid=${e.authorUid}` 文本出现，非逐条作者 UID 字段；e2e `review-workbench.spec.js` 无任何链接/UID 展示断言。名单其余 7 项（筛选/卡片/结论下拉/备注/刷新/导入导出）成立。该条 §3 同时写「**未来实施时应**明确展示」「G499 右侧重要区联动按 **SRC-13 待定**」，是否属本批落点需主控对原件裁定，故不列为硬阻断，仅登记缺口。
- **收口前置（主控回填，非本次代码阻断）**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 共 555 行（536 G-CAND + 19 后发），状态分布 `已实现/已验收 43` / `未设计/未实现/未验收 512`；`新工程实现位置` 含 `待新E1设计` 共 **506** 行；M4 全部 G-CAND 行（496/499/501/504/510/513/514/520…）仍 `impl=待新E1设计 / ev=未执行 / st=未设计/未实现/未验收`，仅 `G-CAND-184` 已勾满。报告 §3/§G 自述回填交主控。按判据 1 与「勾选表勾完才是验收通过」收口判据，本批在逐行勾满「实现位置／实际证据／状态」并含 19 行后发裁决前**不得宣布验收/收口通过**；此项整改动作属主控，非施工 Agent 代码改动，故不计入阻断数，但须登记。

---

## 必核 2 — UI 继承 → **阻断 1**

授权基线逐行实读：`第 64 行 = ydStyle`（含 `a.thumb{…#232322}`、`.posts-image-card` 等），`第 66 行 = customStyle`（含 `.theme--light.v-list{background:#e9eef6}`、`.theme--light .v-btn{…#c2e7ff/#001d35/border-radius:10px}`、`.posts-image-actions{…rgba(0,0,0,.4)/blur(10px)/transition:.4s}`、`.img_detail_tag*`、`.sel_menu_btn{…#ba68c833/#8e24aa/600}`、`.v-text-field…20px`、`.app-bar-tag-input…24px/#eaf1fb`、`14px` 等）。`第 63 行 = prepareStyle`，**不在授权基线**，`第 65 行 = knStyle`。`第 2406 行` 确有 `"gutter":"8px"`。`tokens.json` 未改、`theme.js` 未改（`git diff` 空）。

正面：颜色/圆角/间距绝大多数可回溯第 66 行；`#232322` 回第 64 行；`#ffffff`/`#a54438`/`rgba(0,0,0,0.2)` 回 `tokens.json`（`colors.light.surface=#FFFFFF`、`accountButtons.fault.main=#A54438`、`colors.light.border=rgba(0, 0, 0, 0.2)`，大小写/空格变体同值）；无第三方框架、无独立配色体系。

以下值**无出处 / 出处错误**，逐值列文件行（判据明文「发现任一值无出处 → FAIL」）：

**(a) 误标第 64 行、实出自第 63 行 `prepareStyle`（基线外）** — 原件第 64 行 `ydStyle` 不含 `#enter-masonry`（实测 `line64 has #enter-masonry? false`）；`13px`、`opacity:.8` 在冻结全文仅出现于第 63 行：
- `ReviewWorkbench.vue:239` `opacity: 0.8` — 注释「原件 64 行 ydStyle `#enter-masonry:hover{opacity:.8}`」
- `ReviewWorkbench.vue:246` `font-size: 13px` — 注释「原件 64 行 ydStyle `#enter-masonry{font-size:13px}`」
- `ReviewItem.vue:230` `font-size: 13px` — 同上
- `EvidencePanel.vue:82` `font-size: 13px` — 同上

**(b) 裸 opacity 阶梯，冻结第 64/66 行与 `tokens.json` 均无、且文件内无任何出处注释**（冻结全文命中的 `0.5/0.6/0.7` 全在 `mdiAccount/mdiBrightness6/…` 的 SVG path 坐标与 `5469` 的 svg 模板，非 CSS；`0.85` 全文 0 命中）：
- `0.85`：`ReviewWorkbench.vue:247`、`ReviewItem.vue:231`、`EvidencePanel.vue:96`、`EvidencePanel.vue:114`
- `0.7`：`ReviewWorkbench.vue:274`
- `0.6`：`ReviewItem.vue:236`、`EvidencePanel.vue:85`
- `0.5`：`ReviewItem.vue:274`

判据 2 不成立：报告 §E「UI 继承核对表」把 `13px`/`opacity:.8` 归到第 64 行系对原件的错误引用；8 处裸 `opacity` 无出处，属自造刻度。

---

## 必核 3 — 模块化与单向依赖 → 成立

- `src/server/attribution/` 全目录 0 处 `vue`/`.vue`/`document`/`window`/`dom` import；`src/server/` 0 处 `web/` 反向 import。
- `src/web/review/*.vue` 仅 import 同级组件 + `../shell/store.js`（`onReviewChanged` / `getReviewFilter` / `bumpReviewRevision`），消费面全是 HTTP 端点（`/api/review/*`、`/api/ai-proposals/*`、`/api/library/repair/*`），0 处直接 DB 读、0 处内联判定。
- 归属写入唯一经 `ownership.js` 的 `applyOwnerDecision/restoreOwnershipSnapshot`，生产调用方仅 `review.js` 一处（§3.2 单一写入口）；组合根 `main.js` 注入仓储，依赖方向 server→domain 单向。
- 领域可脱离 UI 测试：`tests/integration/attribution/*`、`tests/unit/*` 直接 import 域函数，无 DOM。

---

## 必核 4 — 禁止补丁套补丁 / 禁止给不存在的东西加判定 → 成立（含登记项）

- 迁移：仅新增 `007_society_columns.sql` / `008_attribution_columns.sql`，`001–006` 未改，无后置迁移修缮基线；`git diff` 无 `tokens.json`/`theme.js` 改动。
- 删除断言逐条复核（无 skip/only/todo）：`library/removal.test.js` cleanupCount 2→3（归因仓储注入所致）、`library/routes.test.js` 两条 repair 用例改为新 approval-id 契约（原 `listTree` 字节级断言保留，状态由 200/`applied:0` 改 404 `decision_not_found`）、`account-buttons-*.spec.js` 184 用例迁真实路由并新增占位 `toHaveCount(0)`。无放宽/删除有效断言。
- `checkArchivedAccounts`（`probe-runner.js:100`，返回对象 `:125`）有真实测试调用方 `tests/integration/account-health/runner-core.test.js:163`，非 0 调用方。
- **零生产调用方但属 TEST_ONLY、非阻断**：`ownership.js` 导出 10 个函数，`review.js`（唯一生产 importer）实际只调 `assertNotConflictPaused / captureOwnershipSnapshot / applyOwnerDecision / restoreOwnershipSnapshot` 4 个；`effectiveOwnership`、`resolveArchiveTarget`、`societyWorksForArtist`、`sourceProjection`、`resolveMainSource` 及 `societies.js:91 membershipOf` 在 `src/` 内 0 处调用，仅测试引用（test files 2/1/1/1/2/2）。按 `tools/verify-readers.mjs` 三档语义，`ZERO_READER`（0 调用方）才阻断，`TEST_ONLY` 为已登记不阻断类；本仓 `PASS ZERO-READER keys=439` 为真通过。这些是方案 §3.2 单一定义点、供后续批次消费的领域原语，非「为以后可能写回退」；未发现不可达分支。故不计阻断，登记备查。

---

## 必核 5 — 测试可信 → **阻断 2**（含其余各项结论）

**两条命令实测**：
- `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → 本次 `tests 350 / pass 350 / fail 0 / skipped 0 / todo 0 / duration_ms 4754.4319`；进程自然退出（exit 0）。
- `npx playwright test tests/e2e/review-workbench.spec.js tests/e2e/account-buttons-interaction.spec.js` → `16 passed (7.9s)`（review-workbench 7 + account-buttons-interaction 9）；进程自然退出。报告 §F「28 passed」为四 spec 口径（7+9+7+5），本次按派单只复跑两 spec，16 与之相符，数字未失实。
- 无 `.skip/.only/.todo` 新增；删除断言见必核 4，均属契约迁移，非掩盖失败。

**阻断 2 — `_listen.js` bad-port 守卫不完整、依据错误、失败可复现**：
- `tests/integration/_listen.js:3` 注释称「Windows 动态端口段（49152—65535）」，`netsh int ipv4 show dynamicport tcp` 实测本机 **start 1024 / num 13977 = 1024–15000**，注释与事实不符。
- `BAD_PORTS = [6000, 6566, 6665, 6666, 6667, 6668, 6669, 6697]`（`:7`）遗漏至少 9 个落入 1024–15000 且被 `fetch` 拒绝的端口：`1719, 1720, 1723, 2049, 3659, 4045, 5060, 5061, 10080`。
- 可复现：全量首跑即 `tests 350 / pass 349 / fail 1`，`tests/integration/attribution/repair-flow.test.js:123` `497 执行闭合` 经 `_fixture.js:69` 抛 `[TypeError: fetch failed] [cause]: Error: bad port`；确定性复现：绑定真实 server 于 `5060` 注入 `listenFree` → `listenFree resolved port = 5060 (guard BAD_PORTS.has(5060) = false)` → `fetch FAILED: bad port`。此后连续 5 次全量均 350/350，属间歇性。
- 结论：该改动**属基础设施修正、非掩盖失败**（不隐藏断言、不放宽用例），但修复不完整且 §D 依据错误，报告 §1/§F 的「350/350 全绿」不可稳定复现，首跑即复现其所称已修复的失败模式。测试可信性不成立。

---

## 必核 6 — 四支结构校验（自跑，末行原文）

```
PASS ZERO-READER keys=439
PASS BATCH-TABLE B03
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS V1–V7
```

---

## 阻断汇总（可复现，文件:行 + 原件 + 缺哪条）

**阻断 1（判据 2 UI 继承）**：`ReviewWorkbench.vue:239/246/247/274`、`ReviewItem.vue:230/231/236/274`、`EvidencePanel.vue:82/85/96/114` 对 `原件 sources/frozen/…user.js 第 64 行 ydStyle / 第 66 行 customStyle + tokens.json`。缺：(a) `13px`、`opacity:0.8` 被注释与报告 §E 错标第 64 行，实出自第 63 行 `prepareStyle`（基线外），在授权基线内无出处；(b) `opacity 0.85/0.7/0.6/0.5` 共 8 处在第 64/66 行与 `tokens.json` 均无出处、无注释，属自造刻度。按判据明文「任一值无出处 → FAIL」。

**阻断 2（判据 5 测试可信）**：`tests/integration/_listen.js:3/7/14`、`tests/integration/attribution/repair-flow.test.js:123`、`_fixture.js:69` 对 `报告 §D/§F 的 350/350 全绿声明 + 本机 netsh 动态端口实测`。缺：守卫遗漏 9 个 bad port、注释「49152—65535」与实测「1024–15000」不符、首跑复现 349/350 `bad port` 且 5060 可确定性复现；「已修复」不成立。

（非阻断登记：① 收口前置——验收矩阵 M4 行 512/555 未勾满，主控逐行回填后方可宣布收口；② seq 493 的 `G-CAND-514 §3` Y/P 来源链接与作者 UID 未落地为链接/字段，是否属 SRC-13 待定由主控对原件裁定。）

---

## 第 2—5 项逐条表态（判据原文五项之 2、3、4、5）

- **第 2 项 模块化**：**成立**。依赖单向（server→domain、web 仅消费 HTTP）、职责分层、领域可脱离 UI 用 `node --test` 测试；0 反向依赖、0 内联判定。见必核 3。
- **第 3 项 禁止补丁套补丁**：**成立**。同一业务规则单一权威实现（归属写入只经 `ownership.js`、来源判定只经 `resolveMainSource`）；无覆写链/旁路/兼容层；迁移只追加 007/008，未对 001–006 做后置修缮；`tokens.json`/`theme.js` 本批未改。见必核 4。
- **第 4 项 禁止给不存在的东西加判定、校验**：**成立**（附登记）。`verify-readers.mjs` 三档中 `ZERO_READER` 为 0、`PASS ZERO-READER keys=439`；6 个函数零生产调用方但为 `TEST_ONLY` 已登记不阻断类且系方案 §3.2 定义点，非「为以后可能写回退」；`checkArchivedAccounts` 有真实测试调用方；未发现不可达分支或对上层不变量的重复校验。见必核 4。
- **第 5 项 必须留下良好的修改空间**：**成立**。组合根单点注入、`shell/store.js` 私有 uiState、`routes.js` 单一 `parseHash`、`ownership.js` 单一写入口；同一事实（如故障色、有效归属、路由形态）未在多处重复表示；M4 以新增文件为主，M3 既有面改造集中在 `SourceButtons.vue`（删占位改真实路由），牵涉面可控。见必核 3/4。

**总判**：判据 2、判据 5 不成立 → **FAIL / 2 阻断**；判据 1 代码面成立但收口勾选表未勾满（主控回填前置）、seq 493 部分缺口待裁定；判据 3、4 成立。整改须回一审（候选内容层变更），一审 PASS 且候选一致后方可二审。