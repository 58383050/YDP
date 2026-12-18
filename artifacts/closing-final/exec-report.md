# 终局第二段执行报告（CLOSING-FINAL · BATCH=B03 · SEQ=25）

## §0 判据（五项原文照抄，源 `AGENTS.md`「最高要求」）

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

---

## §1 范围与结论

- 本会话链：`SEQ=25`（与 CLOSING-32 同链），批次 `B03`。
- 本会话**零产品代码改动**；交付物为：跨批缺口扫描、B03 剩余 45 行逐行复核与账目回填、4 处失效锚点修正、B02/B12 两处跨批账目不一致修正、三载体同步与门禁取证。
- 结论：B03 账目 196 行全部具备可运行证据；验收矩阵 555 行中 552 已实现 / 2 不涉及 / 1 未实现（OPEN_DEFERRED，单列不关闭）。

### 1.1 为什么 B03 剩余行可以「无新代码」闭合

B03 剩余 45 行的旧判定全部写于 2026-11-09（回填整改 r7—r10）：「承载符号生产调用方 0，按 r7 口径改判未实现」。此后 B04—B12 交付了调用面：

| 旧缺段 | 交付批次 | 现生产链 |
|---|---|---|
| 抓取范围/全量标记消费 | B04 | `crawl/startup.js:15 decideFetchMode(firstFullDone)`、`crawl/scope.js` |
| 任务详情目标 | B04 | `shell/routes.js:43 TARGETS.task`、`#/dashboard/task/:id` |
| 暗色状态底色/滑块配色 | B03 后续 | `ArtistPanel.vue:219-234`、`FastScroll.vue:55-59,77-87`、`tokens.json rowState/fastScroll` |
| 移除画师终止任务 | B06/B04 | `library/removal.js:20-21` → `download.abortForArtist`、`crawl.abortForArtist`（`main.js:215-216`） |
| 备份记录/目录派生 | B07 | `backup/list.js:34 listBackups`、`path-config.js:66/133/183` |
| 缓存淘汰 | B06 | `preview/cache.js:35 evict`、`cover/cache.js:140 purgeArtist` |
| 详情预览/主页外链 | B05-03/B02 | `preview/detail-*.js`、`identity/account-homepage.js`、`artist-panel/query.js:59` |

本轮逐行核对 import/调用面并实跑 seq 命名用例，确认义务段已有可运行证据，故按实际证据改判；未新增实现、未新增第二套逻辑。

---

## §2 缺口扫描（脚本结果）

- 脚本：`artifacts/closing-final/gap_scan.py`；机读结果：`artifacts/closing-final/gap-scan-final.json`；报告：`artifacts/closing-final/gap-scan-final.md`。
- 扫描对象：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（555 行）。

| 指标 | 修前 | 修后 |
|---|---:|---:|
| 证据路径缺失 | 0 | 0 |
| 实现位置路径缺失 | 0（正则误报 24，已修扫描器） | 0 |
| 实现位置行号越界 | 4 | 0 |
| 已实现但无可运行证据 | 0 | 0 |
| 未实现 | 1 | 1（G-CAND-266，OPEN_DEFERRED） |
| 待依赖 | 0 | 0 |

修正的 4 处越界锚点（仅「实现位置」列）：

- `G-CAND-05`：`external-links.js:22-60` → `:22-58`
- `G-CAND-194/198/202`：`panel-model.js:202-220` → `:202-217`

> 首轮扫描报的 24 条 `tokens.js`/`tag-cn.js`/`pinyin-table.js` 缺失为扫描器正则前缀误报（`.js` 命中 `.json` 前缀）；已改最长优先＋词边界，复扫 0，未对 CSV 做路径改写。

---

## §3 B03 剩余 45 行逐行对照

证据总日志：`artifacts/closing-final/b03-evidence.log` → **174 tests / 174 pass / 0 fail / 0 skip**（31 个用例文件，`node --test --test-concurrency=1`）。

状态语义：只回答「该行义务段现在是否已有可运行证据」。

| seq | 规则ID | 状态 | 实现位置（真实文件:行） | 实际证据（用例/命令） |
|---|---|---|---|---|
﻿| 120 | G-CAND-127 | 已实现 | src/web/artist-panel/ArtistRow.vue:153-157（exception/scanning 派生：pendingArchive===true 或 tasks 含 ERROR_STATES；异常优先、扫描中排除异常、排队中不计扫描）＋:8-9 类名绑定＋:234-238 CSS；src/web/artist-panel/ArtistPanel.vue:219-234（暗色冷启动/运行时切换同一读取点 $vuetify.theme.dark，:233-234 绑 exceptionBackgroundDark/scanningBackgroundDark）；src/web/shell/tokens.json:34-39（rowState 明暗四键）；RowStatus.vue:7-20 在名称主行渲染 | tests/unit/b03/1005-row-state.test.mjs（含暗色键消费断言）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 121 | G-CAND-128 | 已实现 | src/web/artist-panel/RowStatus.vue:7-20（v-for 全部真实状态主行直显，无 +N/第二行）＋:55-77 open（错误→entryActionOf('crawl-failure')，非错误→openTarget('task', id)，未注册返回 null 并如实提示）；src/web/shell/routes.js:43（TARGETS.task 已注册：#/dashboard/task/:id）＋:49-52 openTarget | tests/unit/b03/1006-error-button-f13.test.mjs；tests/integration/b03/1006-error-entry-real-chain.test.mjs；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 122 | G-CAND-129 | 已实现 | src/web/artist-panel/FastScroll.vue:55-59（dark 取 $vuetify.theme.dark）＋:77-87（track/thumb 明暗键按 dark 取值）；src/web/shell/tokens.json fastScroll.thumb 明暗四键 | tests/unit/b03/1007-fast-scroll-dark.test.mjs；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 123 | G-CAND-130 | 已实现 | src/web/artist-panel/RowStatus.vue:55-77 open（非错误 state→openTarget('task', task.id)；未注册/排队无 id 返回 null，不假跳转）；src/web/shell/routes.js:43 TARGETS.task（B04 M4 已注册） | tests/unit/b03/1008-task-target.test.mjs（4 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 539 | GM-003 | 已实现 | src/server/identity/binding.js:213 autoAssociate（强证据落库、弱证据入候选）；生产链：identify.js:33（createIdentifyRoutes 经 src/server/http/routes.js:10 挂载）、startup-discovery.js:103（wiring/startup-identity.js 启动调用） | tests/integration/identity/binding.test.js:65（2 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 540 | GM-004 | 已实现 | src/server/identity/binding.js:213 autoAssociate；强弱两路分流互斥（弱证据只入候选队列，不写绑定）；生产链同 539 | tests/integration/identity/binding.test.js:94；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 541 | GM-005 | 已实现 | src/server/identity/binding.js:129/:150/:163 setSourceName（绑定唯一写路径把各平台显示名写入 artist_name）→ repository.js:114-117 ensureName；names.js:102 searchArtists ← artist-panel/query.js:104；标准名重算 names.js:12 resolveStandardName | tests/integration/identity/names.test.js:15（各平台名全部作为别名保留且可检索）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 542 | GM-009 | 已实现 | src/server/identity/binding.js:281 unbindAccount ← identity/routes.js:76（DELETE /api/accounts/:id）；解除后 rebalanceArtist 重算，原始图片不动 | tests/integration/identity/binding.test.js:112；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 543 | GM-010 | 已实现 | src/server/identity/binding.js:46 addFetchScope（writeBinding:84 ← identity/routes.js:45）；抓取侧消费：src/server/crawl/startup.js:15 decideFetchMode(firstFullDone) | tests/integration/identity/binding.test.js:140；tests/integration/identity/repository.test.js:20；tests/unit/crawl/scope.test.js:23；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 544 | GM-011 | 已实现 | src/server/identity/repository.js:252 setFirstFullDone（账号维度 first_full_done，互不覆盖）；抓取侧消费：src/server/crawl/startup.js:15 decideFetchMode | tests/integration/identity/repository.test.js:33；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 545 | GM-027 | 已实现 | src/server/identity/repository.js:209 addFetchScope＋binding.js:66 first_full_pending 事件；抓取侧消费：src/server/crawl/startup.js:15 | tests/integration/identity/repository.test.js:47；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 548 | GM-074 | 已实现 | src/server/identity/binding.js:241 confirmCandidate ← identity/routes.js:38（POST /api/binding-candidates/:id/confirm）；弱证据只入候选，确认后写绑定并留痕 | tests/integration/identity/binding.test.js:159；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 550 | GM-090 | 已实现 | src/server/identity/names.js:102 searchArtists ← artist-panel/query.js:104（当前名/曾用名/模糊三路，只读不写绑定） | tests/integration/identity/names.test.js:49（4 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 551 | GM-130 | 已实现 | src/server/db/migrations/001_identity.sql:33 UNIQUE (artist_id, platform, account_uid)；repository.listAccounts 统一管理入口 | tests/integration/identity/repository.test.js:90；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 552 | GM-131 | 已实现 | src/server/attribution/ownership.js:221-247（552 主来源判定唯一实现：同平台重复同图取 uploadedAt 较早者；跨平台 P>Y>D；其余关联保留）；优先级常量 :212-214；读回投影 :139-219；调用面 attribution/review.js 结论应用 | tests/integration/attribution/source-preference.test.js:27,66；tests/unit/attribution/ownership.test.js:16,27；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 553 | GM-132 | 已实现 | src/server/identity/binding.js:84（新增同平台账号登记并触发该账号全部历史补扫）；抓取侧按账号范围：src/server/crawl/startup.js:15 | tests/integration/identity/repository.test.js:103；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 554 | GM-168 | 已实现 | src/server/identity/binding.js:213 autoAssociate / repository 待识别保持；来源恢复未确认前不放开抓取（addFetchScope 只在确认绑定后触发，binding.js:46） | tests/integration/identity/binding.test.js:193；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 555 | GM-170 | 已实现 | src/server/identity/routes.js:52（POST /api/accounts 人工绑定）＋:36（POST /api/binding-candidates/:id/confirm）；恰两处人工绑定入口，无平行路径 | tests/integration/identity/routes.test.js:182 及其余 555 用例（6 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 558 | GM-237 | 已实现 | src/server/identity/repository.js:16 createIdentityRepository（账号待确认读模型）；UI：src/web/artist-panel/RowStatus.vue:7-20（名称主行显示，不落独立页面）；artist-panel/query.js:93 pendingArchive | tests/integration/identity/repository.test.js:156；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 559 | GM-238 | 已实现 | src/server/identity/repository.js（恢复后取消归档/回原画师/纳入抓取/不新建身份）；生产链：account-health/probe-runner.js recoverByProbe ← human-actions.js，经 account-health/routes.js 调用 | tests/integration/identity/repository.test.js:169；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 560 | GM-239 | 已实现 | src/server/account-health/probe-plan.js:13 ARCHIVED_CHECK_INTERVAL_MS（内置低频常量）；probe-runner.js:156 checkArchivedAccounts ← account-health/routes.js:55/:72 | tests/integration/account-health/runner-core.test.js:159（2 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 561 | GM-240 | 已实现 | src/server/identity/binding.js:50 rebalanceArtist（恢复按有效账号数重算并重置账号级全量标记）；调用面：unbindAccount:286、绑定/恢复路径 :130/:151/:313/:328 | tests/integration/identity/repository.test.js:187；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 562 | GM-243 | 已实现 | src/server/identity/names.js:12 resolveStandardName（YWiki 第一优先，缺失回退 Y>D>P）；生产链：src/server/wiring/artist-rename.js:147 | tests/unit/identity/names.test.js:13；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 563 | GM-294 | 已实现 | src/server/identity/names.js:74 renameArtist（旧标准名转 former 并落改名审计）；repository.js:159 searchArtists 检索全部 kind、排除已证伪；生产改名路径：applyNameOrder/renamePlatformAccount 同走 setCurrentName | tests/integration/identity/names.test.js:74；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 564 | GM-295 | 已实现 | src/server/identity/names.js:132 hoverNames（formerNames＋platformNames，空值不入）；生产链：artist-panel/query.js:52 → ArtistRow.vue 悬停 | tests/integration/identity/names.test.js:87；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 565 | GM-006 | 已实现 | src/server/library/renamer.js:22 createRenamer ← library/routes.js:21；renameArtistFolder:127 ← wiring/artist-rename.js:202、http/routes.js:112 | tests/integration/library/renamer-core.test.js:9（3 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 566 | GM-007 | 已实现 | src/server/library/naming.js:168 replaceArtistName ← rename-plan.js:32、package-link.js:48；旋转边车同步由 rename-plan 统一处理 | tests/unit/library/naming.test.js:31（2 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 567 | GM-008 | 已实现 | src/server/library/rename-plan.js:23/:50 filePlan ← renamer.js:296（安全重命名，允许覆盖人工名）；入口 renamer.js:22 createRenamer | tests/integration/library/renamer-core.test.js:85；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 568 | GM-014 | 已实现 | src/server/identity/binding.js:23 setArtistSelection ← identity/routes.js:33（POST /api/artists/:id/selection）；只写 artist_selection，不触碰抓取范围 | tests/integration/library/routes.test.js:13；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 575 | GM-080 | 已实现 | src/server/library/scanner.js:21 createScanner ← library/routes.js:25；启动/手动刷新扫描，不注册监听 | tests/integration/library/scanner.test.js:88（2 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 576 | GM-142 | 已实现 | src/server/library/removal.js:10-16 cleanups（identityRepo.clearForArtist＋repo.deleteFilesForArtist/deleteFolder，不删本地原图）；缓存淘汰：cover/cache.js:140 purgeArtist ← cover/generator.js:280 ← cover/routes.js:65；preview/cache.js:35 evict | tests/integration/library/removal.test.js:54；tests/integration/cover/741-cover-long-term-cache.test.js；743-purge-artist-only.test.js；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 579 | GM-172 | 已实现 | src/server/library/backup-dir.js:5 deriveBackupDir ← path-config.js:66/:133/:183；备份记录读面 backup/list.js:34 listBackups ← backup/routes.js:19 | tests/integration/library/path-config.test.js:53；tests/integration/backup/53-daily-retention-config.test.js；766-import-snapshot-retention.test.js；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 580 | GM-173 | 已实现 | src/server/library/path-config.js:70-84 gate（pause/resume/assertNotMigrating）；保存侧消费：src/server/http/routes.js:268 assertSaveOpen、library/routes.js:134 | tests/integration/library/path-config.test.js:73；tests/integration/migration/519-controlled-copy-and-manual-switch.test.js；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 581 | GM-175 | 已实现 | src/server/library/removal.js:20-21（download.abortForArtist＋crawl.abortForArtist，各走本域唯一入口）；组合根注入 src/server/main.js:215-216；只作用于该画师 | tests/integration/library/removal.test.js:74；tests/integration/download/719-crawl-terminates.test.js；719-crawl-abort-inflight.test.js；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 582 | GM-226 | 已实现 | src/server/library/removal.js:13 deleteFilesForArtist＋:17 attributionRepo.clearForArtist（作品元数据/参与/待核清理）；下载登记随库内文件记录清除；清理可重入 :28 | tests/integration/library/removal.test.js:97；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 583 | GM-227 | 已实现 | src/server/library/removal.js:23-35（未确认不移除；确认后当前会话读模型即消失）；读面 artist-panel/query.js listArtistPanel | tests/integration/library/removal.test.js:123；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 586 | GM-252 | 已实现 | src/server/library/presence.js:19 createPresence ← library/routes.js:33；确认丢失后更新 present=0，不改作品记录与下载历史 | tests/integration/library/presence.test.js:56；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 587 | GM-272 | 已实现 | src/server/library/presence.js:19 verifyPresence（统一存在性核查）；library/routes.js:50；软件内无删除原图路由（缺席型） | tests/integration/library/routes.test.js:32；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 588 | GM-288 | 已实现 | src/server/library/routes.js:50（缺失状态重下入口，无二次确认）；下载执行 download/redownload.js ← download/domain.js | tests/integration/library/routes.test.js:59；tests/integration/download/588-redownload-triggers.test.js；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 589 | GM-289 | 已实现 | src/server/library/renamer.js:127 renameArtistFolder ← wiring/artist-rename.js:202、http/routes.js:112（标准名变化时目录改名、图片随之改名） | tests/integration/library/renamer-core.test.js:110；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 590 | GM-290 | 已实现 | src/server/library/renamer.js:163 renameArtistFolderWithIdentity（改名期间保存闸门 pause/resume，成功后恢复） | tests/integration/library/renamer-core.test.js:131；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 591 | GM-291 | 已实现 | src/server/library/renamer.js:163/:203（失败继续旧目录、后台有界重试、成功后切新目录并迁移） | tests/integration/library/renamer-core.test.js:150,175（2 例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 592 | GM-292 | 已实现 | src/server/library/naming.js:44 toFolderName（本地目录名非法字符替换，映射可追溯）← download/naming.js:18、library/rename-plan.js | tests/unit/library/naming.test.js:15；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 593 | GM-293 | 已实现 | src/server/library/renamer.js:127/:205（目录名与已有图片名同步替换，保留编号/格式/内容并同步路径） | tests/integration/library/renamer-core.test.js:190；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |
| 1028 | F17-UI04-ACCOUNT-COLOR-V11 | 已实现 | 跟随锚行 seq 184（已实现）：src/web/artist-panel/SourceButtons.vue:40-44 悬停三行＋:179-189 视图模型；ReviewWorkbench.vue:190-200 按 issue 取 GET /api/accounts/faults/:issue；src/server/account-health/routes.js:156 | tests/unit/b03/184-account-fault-tooltip.test.mjs（锚行用例）；本轮实跑通过（artifacts/closing-final/b03-evidence.log） |

补充说明（逐行判定依据）：

- `120/121/123`：暗色键与任务目标已由后续交付闭合；`ArtistPanel.vue:219-234` 按 `$vuetify.theme.dark` 取 `rowState.*Dark`，`routes.js:43` 注册 `task` 目标。
- `122`：`FastScroll.vue:55-59` 读同一主题点，`:86-87` 按 dark 取 `FS.thumb.dark/darkHover`。
- `541`：生产写路径为 `binding.js:129/150/163 setSourceName → repository.ensureName:114-117`；`searchArtists:159` 检索全部 kind。`applyArtistNames` 仅测试夹具在用（见 §6 观察项）。
- `552`：`ownership.js:221-247 resolveMainSource` 是「较早来源为主＋其余关联保留」唯一实现。
- `576/579/580/581/582/583/586/587`：本地义务由本域用例覆盖，跨域执行面分别由 B06/B07/B04 交付（§1.1 表）。
- `1028`：F17 引用行跟随锚行 `184`（已实现，`tests/unit/b03/184-account-fault-tooltip.test.mjs`）。

---

## §4 最终分布

### 4.1 验收矩阵（`G_需求到新实现_验收矩阵.csv`，555 行）

| 状态 | 行数 | 说明 |
|---|---:|---|
| 已实现 | 552 | 含 536 G-CAND 与 19 后发行的全部可运行证据 |
| 不涉及 | 2 | G-CAND-131/132（V5 从新核心基线剔除，后发裁决） |
| 未实现 | 1 | G-CAND-266（OPEN_DEFERRED，用户明确推迟至整体验收） |
| 待依赖 | 0 | — |

### 4.2 批次账目（本轮触及）

| 批次 | 已实现 | 未实现 | 待依赖 | 不涉及 | 合计 |
|---|---:|---:|---:|---:|---:|
| B03 | 196 | 0 | 0 | 0 | 196 |
| B02 | 48 | 16 | 7 | 4 | 75 |
| B12 | 159 | 0 | 2 | 1 | 162 |

> B02/B12 的非已实现行是既有账面（非本会话引入）；本会话只修正了两处「CSV 已实现 vs fill 未实现/待依赖」的不一致（B02 seq 103/104、B12 seq 830），并再生对应 `rule-table.md`。
>
> 其余批次（B04—B11 等）的非已实现行同样为既有账面，**不在本会话 `BATCH=B03` 范围**，未做改判；其分布与去向以各自 `artifacts/B*/rule-table.md` 与 `ledger/SCHEDULE.md` 为准。

### 4.3 三载体一致性

- `fill.json` ↔ `G_需求到新实现_验收矩阵.csv`：跨全部 13 个批次机检 **mismatch=0**。
- `rule-table.md`：`export-batch-table.mjs` 已再生 B03（196 条）、B02（75 条）、B12（162 条）；`verify-batch-table.mjs` 三批均 `PASS`。

---

## §5 门禁结果

| 门禁 | 命令 | 结果 |
|---|---|---|
| 全仓串行 | `node --test --test-concurrency=1` | **3302 tests / 3272 pass / 29 fail / 1 skipped**（789.8 s，`full-test.log`）——失败组见 §5.1 |
| 单文件体积 | 代码扩展名 `>20000 B` | **CODE_COUNT=0** |
| 批次计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 调度表 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 B03 | `node tools/verify-batch-table.mjs B03` | 末行 `PASS BATCH-TABLE B03`（已实现 196） |
| 批次表 B02 | `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（48/16/7/4） |
| 批次表 B12 | `node tools/verify-batch-table.mjs B12` | 末行 `PASS BATCH-TABLE B12`（159/0/2/1） |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2141` |
| 需求包核查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY（files=102 / G=536 / nonG=572 / zip_compared=true / functional_tests_executed=false） |

### 5.1 全仓 29 条失败的归属（如实列出，不谎报全绿）

本会话对 `src/`、`tests/` **零改动**（`git status` 仅 `artifacts/*`），因此全仓结果与干净 HEAD 等价，失败不是本会话引入。失败组：

| 失败组 | 条数 | 文件 |
|---|---:|---|
| B12 Pixiv 主页/短链识别（831） | 12 | `tests/integration/b12/831-*.test.mjs` |
| B12 作品页/UID 冲突（835） | 8 | `tests/integration/b12/835-*.test.mjs` |
| B12 生产 baseUrl 探活（946⑤） | 1 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs` |
| 平台 refresh challenge | 1 | `tests/integration/platform/refresh-challenge.test.js` |
| 下载 1066 未知尺寸/流式 | 6 | `tests/integration/download/1066-*`、`tests/unit/download/1066-*` |
| 下载 r1-r7 缓冲错误分类 | 1 | `tests/unit/download/r1-r7-fixes.test.js` |
| B06 历史产物用例 | 1 | `artifacts/B06/m1/occupancy-zero-reader.test.mjs` |

以上与 CLOSING-32 记录的既有失败集一致（身份/出网、真实 Pixiv 探活、下载传输层、历史产物），均落在本会话文件面之外。

定向证据：

- B03 45 行证据集：**174 / 174 pass**（`artifacts/closing-final/b03-evidence.log`）
- B02 详情预览：**12 / 12 pass**（`artifacts/closing-final/b02-evidence.log`）
- B12 主页外链/适配器：**28 pass / 1 skip / 0 fail**（`artifacts/closing-final/b12-evidence.log`）

---

## §6 待用户裁决 / 保留事项（不自行锁定）

| 项 | 规则ID | 现状 | 依据与去向 |
|---|---|---|---|
| S04 截图不符区域 | G-CAND-266 | `未实现`（OPEN_DEFERRED） | 用户明确「等后续整体验收再改」；登记 `artifacts/B04/evidence/open-deferred.md`（固定状态串＋复检三条件）。复检时机＝第 ③ 阶段整体验收；本报告不宣布关闭。 |
| K 源 403 可用性 | B12 seq 842（PF-014）/ 958（FS010） | `待依赖` | 依赖不是批次，而是 K 站真实 403 可用性验收（外部条件）；按 §6.1 不属「依赖批次已交付」，保留待用户裁决是否以实机验收或改判。 |
| B02 既有未实现 16 行 / 待依赖 7 行 | — | 账面既有 | 非本会话范围；去向见 `artifacts/B02/rule-table.md` 与 `ledger/SCHEDULE.md`。 |
| B12 seq 896（PF-068） | PF-068 | 不涉及（已裁决） | 用户 2026-12-03 裁决 R-12「不会有这个问题，忽略」；已按裁决登记，不再挂待裁决。 |

观察项（WARNING，不阻断）：

1. `src/server/identity/names.js:60 applyArtistNames` 与 `:74 renameArtist` 目前只有测试夹具/同域组合在调用；生产写路径为 `binding.js setSourceName` 与 `setCurrentName`。两者行为一致、未形成第二套规则，但属「无产品调用方的导出面」候选信号，建议在存量重审两段制的整改审中处理（本会话不改代码，避免把记账变成结构改动）。
2. `verify-readers` 的 `TEST_ONLY` 行（`createStreamHandlers.cover-ready/waterfall-changed/identity-changed/notifications-changed`）为既有状态，不在本会话文件面内。
3. 本会话未跑浏览器 e2e；45 行中涉及界面的断言用 SFC 装载＋依赖注入覆盖（与既有 B03 用例同法）。

---

## §7 第 2—5 项逐条表态

**第 2 项 模块化（四子条＋20 KB）**

- **依赖接口不依赖实现**：本会话零产品代码改动，未新增 import/调用边；逐行核对的生产链只引用已导出面（`addFetchScope`、`openTarget`、`abortForArtist`、`listBackups`、`purgeArtist` 等）。
- **单一职责**：未新增模块，未改变任何模块输出归属；45 行各自指向单一权威实现（如 552→`resolveMainSource`、581→`removal.js` 的两个 `abortForArtist`）。
- **组合优先于继承**：零新增 `extends`。
- **状态纪律**：未新增 `@state-holder`；未改任何可变状态读写方。
- **20 KB**：`CODE_COUNT=0`；未压缩、未生成绕过、未上调阈值。

**第 3 项 禁止补丁套补丁**

- 未新增覆写、旁路或兼容层；改判只把账目指回既有唯一实现，没有为闭合账目新建第二套逻辑。
- 两处跨批不一致（B02 103/104、B12 830）以「既有实现＋实跑用例」修正，不是新增实现。

**第 4 项 禁止给不存在的东西加判定、校验**

- 未新增公开面、未新增校验分支、未写不可达回退。
- 反向自查：本轮没有为了「让状态变绿」添加任何运行时判定；状态只由既有用例与生产链支撑。

**第 5 项 必须留下良好的修改空间**

- 一处事实一处表示：每行 loc 指向单一权威实现；证据只引用 seq 命名用例，不复制规则文本。
- 小改动不牵动多处：本会话只改账目与 4 处锚点，产品代码零改动；后续复核只需重跑 `gap_scan.py` 与对应批次用例。

---

## §8 产物与复现

产物：

- `artifacts/closing-final/gap_scan.py`、`gap-scan-final.json`、`gap-scan-final.md`
- `artifacts/closing-final/fill_b03.py`、`fix_csv_anchors.py`、`b03-rows-table.md`
- `artifacts/closing-final/b03-evidence.log`、`b02-evidence.log`、`b12-evidence.log`、`full-test.log`
- `artifacts/B03/fill.json`、`rule-table.md`；`artifacts/B02/fill.json`、`rule-table.md`；`artifacts/B12/fill.json`、`rule-table.md`
- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（仅 4 处锚点修正）

复现：

```powershell
python -B artifacts/closing-final/gap_scan.py
node tools/export-batch-table.mjs B03
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
node --test --test-concurrency=1
```

不执行 git 提交。
