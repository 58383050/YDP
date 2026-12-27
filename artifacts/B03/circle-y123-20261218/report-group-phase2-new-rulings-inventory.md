# B03 · 第二阶段新增裁决补充前置调研（只读）

- 日期：2026-12-19（代码/测试快照对照工作树，HEAD=`7562eb7`）
- 范围：`pending-user-requirements-20261219.md` 第二阶段全部最新业务裁决（含 2026-12-19 补充裁决 1–4），以 `report-group-link-one-click-import.md`、`report-group-phase2-test-inventory.md`、`report-astra-phase2-product-remediation.md` 为输入，复用已有调查，不重复旧结论。
- 方式：只读核对当前工作树源码/组件/测试与账目；未启动服务、未跑回归/构建、未改产品/测试/配置/生产数据、未提交、未派子单、未查看并行定向验证任务的进度与日志。
- 唯一写入：本文件。工作树存在大量并行未提交改动，本报告只按当前可见状态陈述，不对未验收改动做通过/否决结论。

## 0. 判据（最高要求五项原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责（移走该问题则全部输出一起失效）；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许 `@state-holder` 登记在案，现存豁免 `store.js`、`panel-stream.js`）。**单文件上限 20 KB**，超限只能按功能边界拆分。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列。审核 PASS 需五项同时成立。

## 1. 大白话总体结论

第二阶段最新裁决里，**只有「已实现」的一部分落在「本地建表/混档/下载归属/启动发现」这条老链路上**；**用户这次新提的「搜索框链接一点击完整导入 + 合作作品多作者多选批量导入 + 主动关联算人工绑定 + 同名冲突弹确认 + 新账号立即首次全量并把完成状态写回」这几条，绝大多数还没有真实实现，或只在很窄条件下成立。**

逐条速览（详细见 §4）：

- **已实现（有代码位置）**：链接解析主干、弱/强证据分流、人工绑定保护、同站第二账号拒绝码、本地建表第一顺位个人作者归属、启动发现的两作品/唯一候选仲裁、候选证据弹窗（`BindingCandidateDialog.vue`）。
- **尚缺（明确缺口）**：① 全站主页/作品/直图 URL 覆盖不全（Y/D/G/R34/S 真实主页、多站直图不支持）；② 链接导入成功后**不立即建/复用画师文件夹**（URL-only 只写身份库）；③ 同名目录冲突**只抛错误码、无确认弹窗**；④ 已有画师可靠新账号关联**不触发首次全量**，且 `first_full_done` **生产代码无置 1 调用**；⑤ 「关联至画师」在服务端是 `auto` 而非人工绑定；⑥ 合作作品链接下方**没有**「全部个人作者+社团、首位排序、单选/多选/Ctrl+A/批量导入」交互；⑦ 链接作品识别路径**未接第一顺位个人作者过滤**；⑧ 弱/多候选**立即**进通知栏 A04，未等完整核查。
- **旧测试失效**：`1098-startup-source-discovery` 中「非首位参与作者也进候选」的断言、`25-local-work-name-consensus` 合绘旧预期等，需按最新首位裁定调整。
- **业务歧义（需用户裁决）**：哪些直图算「可反查」、同名目录冲突如何处理、主动关联的保护边界、新账号首次全量的范围/完成判据、社团是否独立导入、`catalog_tag` 是否作为可见证据。详见 §9。

一句话：**结构主干在，业务新交互基本没长出来；这一批真正要施工的是「链接导入闭环 + 合作作品多选批量导入 + 主动关联保护 + 同名冲突确认 + 首次全量完成回写」这五块。**

## 2. 输入与用户裁定

- 主输入：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`（第二阶段第 21–41 行）。
- 复用材料：`report-group-link-one-click-import.md`、`report-group-phase2-test-inventory.md`、`report-astra-phase2-product-remediation.md`。
- 关键用户裁定（台账原文摘要）：
  - 第 24 行：① 手动绑定遇自动拆分冲突时保留手动绑定，提示确认后才拆分（1B）；② 合作作品非第一顺位参与署名不能作为两份独立自动绑定证据；两张作品第一顺位个人相同则绑定该个人，不同则继续核查后续未归属作品与建表证据，直到确认无可建联证据才进通知栏，禁止过早生成待确认（2）；③ 同一文件夹未绑定该类 Yande 站时同时有两个足够证据账号，两者均待确认、用户选择（3A）。
  - 第 39 行：用户明确同意三项 —— ① 所有已接入站点均须支持画师主页、作品链接及可反查原图链接导入；② 链接导入成功后立即创建或复用对应画师文件夹；③ 已有画师新增可靠核实的新站点账号时立即启动该账号首次全量抓取；首次全量完成状态须与实际成功完成一致。
  - 第 40 行（补充裁决 1–4）：用户主动将可靠核实的新账号关联到已有画师，视为人工绑定并受保护；创建/复用目录遇同名目录已归属其他画师等归属冲突时弹确认提示；输入合作作品链接时，结果下方展示第一作者、第二作者、第三作者及其余作者、社团各自建表结果，排序第一作者最高、社团第二、其余按署名顺序；每项有勾选框，支持单选、多选、Ctrl+A 全选，点击导入一次性按现有完整导入流程分别处理；待确认界面展示真实查证证据；此交互与合作作品下载/本地归属的第一顺位个人作者规则分别适用。
  - 第 41 行：社团跨站保留社团语义；实际作品归属按第一位个人画师、跳过社团。

## 3. 既有第二阶段验证范围 vs 新增裁决测试范围（先划清边界）

**既有第二阶段范围（旧测试任务，已在 `report-group-phase2-test-inventory.md` 核对）**：06–09 远端社团、10–12 混档拆分与人工保护、13 多作者与两作品门槛、14 只读替身、16 冲突待判、17–18 同站第二 UID、05/第三阶段下载移动。对应文件：`472-site-circle`、`549-general-circle-identity`、`594-gallery-native`、`212-shared-image-routing`、`25-startup-throughput`、`835-compact-prefix-inputs`、`25-coop-first-author`、`1098-startup-source-discovery`、`25-local-work-name-consensus`、`1098-cross-source-discovery`、`25-startup-jobs-pending`、`472-coop-waterfall`、`551-multi-account`、`539-external-profiles`。

**新增裁决测试范围（本批要另立，尚未写）**：链接导入一点击闭环、逐站主页/作品/直图覆盖、目录立即建/复用与同名冲突确认、主动关联人工保护、首次全量触发与完成回写、合作作品多作者多选批量导入（单选/多选/Ctrl+A/排序/部分失败/幂等）、待确认证据 UI。两组**不重叠**：旧组验「身份/社团/拆分/归属仲裁」，新组验「导入交互与全量闭环」。两组的可执行入口命令见 §8，本轮均**未运行**。

## 4. 逐条核对（现状 / 目标 / 缺口 / 代码位置 / 调用方 / seq / 裁定 / 测试影响）

### 4.1 全站「画师主页 / 作品 / 可反查原图 URL」入口与覆盖

- **现状（解析层，已实现但覆盖不全）**：
  - 入口在画师侧栏 `src/web/artist-panel/PanelHeader.vue:33-51`（`data-testid="panel-search"`，占位「画师名称 / UID / 作品 ID / URL」），提交走 `src/web/misc-search/artist-search.js:159-177` → `POST /api/identify`。
  - 解析在 `src/server/identity/input-resolve.js`：`resolveIdentifyInput`（314-352）、`resolveReference`（63-77）、`resolveNamedWork`（269-299）、`resolveNames`（236-266）、`resolveGalleryArtist`（79-89）；一手站点定义 `src/server/platform/firstparty.js:1-97`。
  - 直图仅 Pixiv 有完整支持（`source-url.js` `i.pximg.net` 提取 PID/页号）；Yande 常规 `/image/<md5>.jpg` 仅局部 `lead`、`workLinkOf` 不返回 MD5。
- **目标**：所有已接入站点支持主页、作品、可反查原图 URL 导入（裁定第 39 行①）。
- **缺口**：Y/D/G/R34/S 真实画师主页不被识别；G/R34/S 无文本 ID 前缀；S 默认无 active 种子；D/G/R34/S 及 12 一手站点直图不识别；Y 直图不完整。逐站明细见 §7 矩阵。
- **代码位置**：`src/server/identity/input-resolve.js:63-352`、`src/server/platform/firstparty.js:1-97`、`src/server/platform/source-url.js`（Y/D 作品与 P 直图）。
- **直接调用方**：`src/server/identity/identify.js:22-63`（`/api/identify`）、`src/web/misc-search/artist-search.js:159-193`。
- **seq/裁定**：835、1098、594；裁定第 39 行①。
- **测试影响**：`tests/unit/b12/835-*`（input-kinds/homepage-evidence/unresolved/multi-candidate/compact-prefix）、`tests/unit/platform/835-firstparty`、`tests/integration/identity/1098-firstparty-multiple`。旧断言方向正确，需补「新支持的 URL 形态」用例；`119-all-sites` 里 S/X 是测试手工插 active，不代表默认可用，需保留该负例。

### 4.2 链接导入成功后「立即创建 / 复用画师文件夹」

- **现状（尚缺）**：URL-only 新画师只走 `createArtistFromIdentification`/`registerArtist`，**不 mkdir**。目录仅在本地文件迁移或下载写入时创建：`src/server/library/split-folder.js:16-27`（`assign` 负责 `mkdir`+`upsertFolder`）、`src/server/download/writer.js`（写文件时 mkdir）。无本地匹配时不按同名目录复用。
- **目标**：链接导入成功即建/复用对应画师文件夹（裁定第 39 行②）。
- **缺口**：无「导入即建目录」的权威实现；`importCredit`/`importCircle` 依赖本地匹配才走 `assign`。
- **代码位置**：`src/server/identity/binding.js:65-78`（registerArtist/createArtistFromIdentification 不建目录）、`src/server/identity/split-candidate.js`（importCredit/importCircle 才 assign）、`src/server/library/split-folder.js:16-27`。
- **直接调用方**：`/api/identify`（`identify.js`）、`/api/binding-candidates/:id/confirm`。
- **seq/裁定**：537/538/549；裁定第 39 行②。
- **测试影响**：现有 `835` 只验身份/绑定，未验目录创建；需新增「URL-only 导入后目录存在且 upsertFolder 有记录」用例；保留「无本地文件不误建/不误迁」负例。

### 4.3 同名目录 / 归属冲突「弹确认提示」

- **现状（尚缺确认 UI）**：`src/server/library/split-folder.js:16-27` 同名目录已归属他人或非空时 `throw conflict('artist_folder_conflict')`；`src/server/identity/binding.js:104-109` `CATALOG_LIMIT`+`catalogConflict` 对类 Danbooru 同站第二账号生效。前端 `BindingCandidateDialog.vue` 只处理 `manual_split`，**没有**同名目录冲突确认弹窗。
- **目标**：创建/复用目录遇同名归属冲突弹确认（补充裁决 2）。
- **缺口**：冲突仅以错误码返回，无「弹确认→用户选择→继续/中止」链路；前端未消费该错误做确认交互。
- **代码位置**：`src/server/library/split-folder.js:18-24`、`src/server/identity/binding.js:104-127`、`src/web/shell/BindingCandidateDialog.vue:67`（仅 manualSplit）。
- **直接调用方**：`writeBinding`、`assign`；前端候选确认。
- **seq/裁定**：537/538；补充裁决 2、3A。
- **测试影响**：`835-compact-prefix-inputs:96-98,150-152`（期望 409+中文提示，产品未实现该文案）、`split-candidate` 冲突；需新增「冲突→确认→复用/改名」交互用例，保留「自动路径遇冲突转候选、人工路径 409」负例。

### 4.4 已有画师「可靠新账号立即首次全量抓取 + 完成状态写回」

- **现状（尚缺闭环）**：
  - 触发：`afterBind`（`binding.js:44-49`）仅在证据含 `local_work_candidate`/`verifiedLocal`/split 时 `enrollStartup`；URL 证据（homepage_link/cross_link/catalog_tag）不触发。`/api/identify` 仅对 Y/D 直接 `discoverArtist`（`identify.js:53-63`）。
  - 启动取账号：`src/server/crawl/startup.js:13-16` `const [account] = identityRepo.listAccounts(artistId)`，**只取第一个账号**。
  - 模式：`src/server/crawl/scope.js:8` `firstFullDone ? 'incremental' : 'full_history'`。
  - 完成回写：`src/server/identity/repository.js:242-244` `setAccountFirstFullDone`；生产代码**只在** `binding.js:168,365` 置 0，**无置 1 调用**；`scheduler.complete`（`scheduler.js:127`）只置任务 done，不回写账号 `first_full_done`。
  - `record-fetcher.js` 抓取恒 `fullCatalog:true`。
- **目标**：可靠新账号立即首次全量，完成状态与实际成功一致（裁定第 39 行③）。
- **缺口**：URL 关联不触发全量；只取首账号；完成位无权威置 1 链路；多账号首次全量范围未定。
- **代码位置**：`binding.js:44-49,111-118,186-194,242`、`crawl/startup.js:11-20`、`crawl/scope.js:5-9`、`identity/repository.js:242-244`、`crawl/scheduler.js:127`、`crawl/engine.js:220-246`。
- **直接调用方**：`fetch-scope.js:19-22`、`main.js:126`（onFetchScopeAdded→crawlStartup.enroll）。
- **seq/裁定**：543、544、553、561；裁定第 39 行③。
- **测试影响**：`rounds.test.js:129-137`、`1098-per-artist-publish`（用 first_full_done 1/0）只验读取不验回写；需新增「全量完成后账号 first_full_done=1、下次 incremental」用例，保留「未完成不置 1」负例。

### 4.5 用户主动关联 = 人工绑定并受保护

- **现状（尚缺语义对齐）**：搜索框「关联至画师」（`SearchCandidates.vue:23`）→ `artist-search.js:190-193 associate()` → `/api/identify` → `identify.js resolve` → `binding.js:242 autoAssociate` → `writeBinding origin:'auto'`（`:249`）。真正人工入口只有 `confirmCandidate`（`:270`，origin manual `:282`）与 `POST /api/accounts`。
- **目标**：用户主动关联视为人工绑定并受保护（补充裁决 1）。
- **缺口**：主动选择目标画师当前写 `auto`，不享受「人工不被自动覆盖」保护。
- **代码位置**：`src/server/identity/binding.js:126-150`（人工保护）、`:242-249`（autoAssociate 走 auto）、`:270-306`（confirm/deny 走 manual）。
- **直接调用方**：`identify.js:22-40`、`routes.js:37-63`。
- **seq/裁定**：537、538；补充裁决 1。
- **测试影响**：`binding.test.js`/`routes.test.js`（人工优先、自动不改写）；需新增「主动关联后自动识别不得覆盖」用例；保留「弱证据仍进候选」负例。

### 4.6 合作作品链接：全部个人作者 + 社团、首位排序、单选/多选/Ctrl+A/批量导入

- **现状（基本未实现）**：
  - 服务端 `resolveNamedWork`（`input-resolve.js:269-299`）取全部 artist 标签，`resolveNames`（236-266）多作者时只留 `catalog_tag` 弱证据，**未接 `creditIndex` 首位过滤**，也未产出「社团+个人+排序」结构。
  - 前端 `SearchCandidates.vue` 只有逐候选「确认绑定」单按钮（`:52`）、目标下拉（`:15`）、「关联至画师」（`:23`）；**无勾选框、无 Ctrl+A、无批量导入、无首位/社团排序**。`artist-search.js` 无 batch/select 接口。
- **目标**：结果下方展示第一作者、第二、第三及其余作者、社团各自建表结果；第一作者最高、社团第二、其余按署名顺序；每项勾选，单选/多选/Ctrl+A，点击导入一次性逐项走完整导入（补充裁决 3）。
- **缺口**：服务端无多作者结构化产出与首位排序；前端无多选/快捷键/批量导入；批量导入无幂等与部分失败处理。
- **代码位置**：`input-resolve.js:236-299`、`coop-credits.js:2-54`（已有首位/社团分类可复用）、`SearchCandidates.vue:27-60`、`artist-search.js:190-193`。
- **直接调用方**：`/api/identify`、候选区渲染 `PanelList.vue:21-25`。
- **seq/裁定**：495、496、539、540；补充裁决 3、2。
- **测试影响**：`25-coop-first-author`（5 例首位 D/Y）、`1098-startup-source-discovery:353`（D 多标签首作者）方向正确；需新增「多作者结果排序+多选批量导入+Ctrl+A+部分失败+重复导入幂等」用例；保留「非首位参与署名不单独绑定」负例。

### 4.7 待确认界面展示真实查证证据

- **现状（部分已实现）**：`src/web/shell/BindingCandidateDialog.vue` 已展示 `evidenceRows`（`:80`）、`manual_split` 文案（`:24`）、接受/否认双按钮（`:30-31`）、独立建档勾选（`:26`）。候选区 `SearchCandidates.vue:37-45` 有「查看依据」展开。
- **目标**：待确认界面展示真实证据供用户判定（补充裁决 4）。
- **缺口**：候选区 `candidateView` 过滤 `catalog_tag` 后可能显示「未获得可核实的匹配依据」；证据展示依赖后端字段完整度。
- **代码位置**：`BindingCandidateDialog.vue:13-33,80`、`SearchCandidates.vue:37-45`、`shell/NotificationDialog.vue`（弹窗壳）。
- **seq/裁定**：1046、510；补充裁决 4。
- **测试影响**：`tests/unit/web`（525 系列）已覆盖证据可见性；需补「catalog_tag 作为真实依据展示」或明确不展示的用例。

### 4.8 第一顺位个人作者：链接识别 vs 下载/本地归属（分别核查）

- **现状（本地/下载已实现，链接未接）**：
  - 本地建表/下载：`coop-credits.js:41 first = people[0] ?? groups[0]`；`credit-import.js:72`（creditOwner）、`:156-158`（splitBatch）用首位；`download/card-resolver.js:140` 同口径取第一顺位个人、跳过社团。
  - 启动发现：`discovery-requests.js:52-58` 过滤候选到首位，其余作 participants；`startup-arbitration.js` 两作品/唯一候选/人工保护。
  - 链接识别：`input-resolve.js:269-299` **未调用 `creditIndex`**，仍取全部标签。
- **目标**：下载与本地归属跳过社团取第一个个人作者（已实现）；链接导入同样按首位（尚缺）；两规则分别适用（补充裁决 3 末句）。
- **缺口**：链接路径未统一到 `creditIndex` 权威实现。
- **代码位置**：`coop-credits.js:2-54`、`credit-import.js:45-83,156-158`、`download/card-resolver.js:140`、`input-resolve.js:269-299`。
- **直接调用方**：`record-pairs`/`publishing`（瀑布流归属）、`identify`（链接）。
- **seq/裁定**：472、479、539；补充裁决 3 末句。
- **测试影响**：`472-coop-waterfall`（下载目录首作者）、`25-coop-first-author`；需新增「链接作品识别按首位过滤」用例，与下载规则分开验证。

## 5. 与既有第二阶段裁定的交叉（同站/社团/两作品/通知/人工保护）

- **同站第二 UID**：`binding.js:104-127` 已实现拒绝码与转候选；中文提示文案未落地（`CATALOG_LIMIT` 常量已存在，但前端展示/错误体需对齐）。旧测试 `835-compact-prefix-inputs` 期望中文 409。
- **社团**：`societies.js`/`coop-credits.js` 已保留社团独立语义；`discovery-requests`/`startup-arbitration` 启动侧按首位个人仲裁；链接侧未接。
- **两份独立作品**：`startup-arbitration.js` 已实现「两有效不抢绑、不同首位继续核查」；`1098-cross-source-discovery:73` 合绘首位两份独立证据仍需核实（不能凭一次相似命中绑定）。
- **通知时机**：`wiring/notification-domain.js:44` + `notifications/cards.js:79` 对 pending 候选**立即**投影 A04；最新裁定要求「确认无可建联证据才进通知栏」，当前无延迟门槛。
- **人工保护**：`binding.js:126-150` 已实现自动不改写人工；但「主动关联」入口走 auto，见 §4.5。

## 6. UI / 原件完整提取（可复用入口）

- **搜索入口**：`src/web/artist-panel/PanelHeader.vue:33-51`。输入框 `data-testid="panel-search"`、`placeholder="画师名称 / UID / 作品 ID / URL"`、`@keydown.enter="submit"`；搜索按钮 `data-testid="panel-search-submit"`，类 `yd-action panel-header__action`；排序下拉 `panel-sort`（用户名/文件夹修改日期）；`panel-header__query-row` 布局（`.css` 136 起）。
- **候选区**：`src/web/artist-panel/SearchCandidates.vue`。根 `data-testid="search-candidates"`；标题 `candidates-title`；目标下拉 `candidate-target`（`v-model.number="targetId"`，选项：请选择/新建画师/各画师）；「关联至画师」`candidate-associate`（`:23`）；候选列表 `candidate-item`（`v-for="(c, i) in result.candidates"`，`:27`）；依据展开 `candidate-evidence-toggle`/`candidate-evidence`/`candidate-evidence-item`（`:37-45`）；确认绑定 `candidate-confirm`（`:52`）；已关联 `candidate-associated`；错误 `candidate-error`（`role="alert"`）。样式用 CSS 变量 `--sc-border/--sc-bg/--sc-radius`，值取自 `tokens.json`。
- **待确认弹窗**：`src/web/shell/BindingCandidateDialog.vue`。复用 `NotificationDialog`（标题「账号关联确认」，`:error`）；目标画师 `binding-candidate-target`；账号 `binding-candidate-account`；证据 `evidenceRows`（`:80`，labels 含 manual_split/folder_name/empty_folder_exact/catalog_tag/cross_link/homepage_link 等）；`manualSplit`（`:67`）；独立建档勾选 `binding-candidate-independent`（`:26`）；接受 `binding-candidate-accept`/否认 `binding-candidate-deny`（`:30-31`）。
- **按钮样式**：`src/web/shell/actions.css:2` `.yd-action`（含 dark/hover/disabled/aria 选中态）；弹窗按钮 `nf-btn`（`BindingCandidateDialog` 内）。
- **主题/布局**：`src/web/shell/tokens.json` —— `colors.light/dark`（primary `#1a73e8`、border `#dadada` 等）、`layout`（`panelWidthPx:500`、`gapPx:8`、`radiusPx:10`、`controlFontSizePx:14` 等）、`waterfall`（`cardGapPx:8`、`cardRadiusPx:4`、社团/标签色 `tagTypeCopyright*` 等）。
- **通知壳**：`src/web/shell/NotificationDialog.vue`（A04 复用）。
- **原件基线（0.39.2，复用点，不取 knStyle）**：`prepareStyle`（`sources/Yande.re 瀑布流浏览-0.39.2.user.js:128`）、`ydStyle`（`:129`，含 `.justified-container{gap:8px}`、标签类型前缀）、`customStyle`（`:131`，含 `.d-flex-col`、`export-tags-setting` 等）。新增页面复用同类构件与 8px 间距、约 10px 圆角，不扩散非原件配色。

## 7. 逐站覆盖矩阵（解析层事实，非端到端）

| 站点/组 | 主页 URL | 作品 URL | 直图 URL | 标签 | 文本 ID | 核实方式 | 目录 | 首次全量 | 瀑布流 |
|---|---|---|---|---|---|---|---|---|---|
| P | 支持 | 支持 | 支持(pximg) | 无 | pid/uid/裸数字 | fetchUser/fetchIllust | URL-only 不建 | 新画师可通知，已有 URL 关联不触发 | 仅静态链 |
| Y | 不支持真实主页 | 支持 | 仅局部 lead | 支持 | yid | fetchPostTags+fetchArtist | 同上 | 仅 Y/D discoverArtist | 仅静态链 |
| D | 不支持 | 支持 | 不支持 | 支持 | did | fetchPost+fetchArtist | 同上 | 同上 | 仅静态链 |
| G | 不支持 | 支持 | 不支持 | 支持 | 无前缀 | fetchArtist(标签搜) | 同上 | 无直接 discover | 仅静态链 |
| R34 | 不支持 | 支持 | 不支持 | 支持 | 无前缀 | 需 gallery 账号 | 同上 | 无直接 discover | 仅静态链 |
| S | 默认不支持 | 默认不支持 | 不支持 | 默认不支持 | 无前缀 | 无 active 种子 | 同上 | 未验证 | 未验证 |
| 12 一手站点 | 主页可解析 | 作品可解析 | 不支持 | 无专门形态 | 不支持 | fetchPosts 目录 | URL-only 不建 | 新画师可通知 | 仅静态链 |

（12 一手站点：TWITTER/BLUESKY/SKEB/MISSKEY/PAWOO/ARTSTATION/DEVIANTART/TUMBLR/NEWGROUNDS/BILIBILI/WEIBO/LOFTER，定义见 `src/server/platform/firstparty.js:1-14`。）

## 8. 受影响测试、原目标、新预期冲突、保留负例、建议新增（附可执行入口）

> 本轮**未运行**任何命令；下列命令仅为后续可执行入口示例，须在隔离数据目录与空闲端口执行，并先确认 `/api/health` 指向测试实例。

**旧测试：原目标 / 新预期冲突 / 处理建议**

| 测试文件 | 原目标 | 新裁定冲突 | 建议 |
|---|---|---|---|
| `tests/integration/identity/1098-startup-source-discovery.test.mjs`（:58/:150/:314 附近） | 非首位参与作者也进候选 | 首位个人证据规则：参与署名不作独立绑定证据 | 调整为「非首位不入候选」，保留真实独立作者候选与人工确认负例 |
| `tests/integration/identity/25-local-work-name-consensus.test.mjs`（:51-63 合绘） | 合绘旧预期 | 首位相同可绑定，不同继续核查 | 保留「真正不同首位/有效冲突」负例，更新首位相同正例 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs`（:96-98,:150-152） | 第二同站 UID 期望 200 | 应为 409 + 中文提示 | 断言 409 与 `CATALOG_LIMIT` 文案；保留自动转候选负例 |
| `tests/integration/identity/1098-cross-source-discovery.test.mjs`（:73） | 合绘首位两份独立证据 | 不得凭一次相似命中绑定 | 保留「单次命中不绑定」负例 |
| `tests/integration/identity/25-startup-jobs-pending.test.mjs`（:8,:59） | 严格清零后才发起其他请求 | 允许未全部结束提前发起，但最终全完成不漏 | 更新「提前发起」正例，保留「最终全完成/不漏/优先级」义务 |
| `tests/integration/identity/25-coop-first-author.test.mjs` | 首位 D/Y 两作品、不同首位继续核查 | 与最新首位裁定一致 | 保留；补链接识别路径用例 |
| `tests/integration/identity/472-coop-waterfall.test.mjs` | 下载目录首作者 | 与下载规则一致（已实现） | 保留为下载/本地归属回归 |

**建议新增用例（缺失场景）+ 可执行入口**

1. 逐站链接覆盖：`tests/integration/identity/<seq>-link-coverage.test.mjs` —— 主页/作品/直图逐站探针（P/Y/D/G/R34/S/一手）。入口：`node --test --test-concurrency=1 tests/integration/identity/<seq>-link-coverage.test.mjs`。
2. URL-only 建目录 + 同名冲突确认：`tests/integration/library/<seq>-import-folder.test.mjs`。入口同上替换路径。
3. 主动关联人工保护：`tests/integration/identity/<seq>-manual-associate.test.mjs`。
4. 首次全量触发 + 完成回写：`tests/integration/crawl/<seq>-first-full.test.mjs`（断言完成后 `first_full_done=1`、下次 incremental）。
5. 合作作品多作者多选批量导入：`tests/unit/web/<seq>-coop-batch-import.test.mjs` + `tests/integration/identity/<seq>-coop-batch.test.mjs`（单选/多选/Ctrl+A/排序/部分失败/幂等）。
6. 链接作品首位过滤：`tests/integration/identity/<seq>-link-first-author.test.mjs`。

**命名规范**：按 `<seq>-<语义>.test.mjs`；每个相关 seq 至少一例；记录红态/绿态。

## 9. 尚需用户裁决的问题（只列实际歧义，不预判）

1. **「可反查原图 URL」的边界**：哪些一手站直图（如 `pbs.twimg.com`、`cdn.donmai.us`、`img3.gelbooru.com`）算可反查并纳入导入？是否要求全部 12 站都支持直图？
2. **同名目录冲突处理**：同名目录已归属其他画师/目录非空时，确认弹窗的选项是「复用/改名/中止/独立建档」哪几种？冲突时是否一律先暂停导入？
3. **「用户主动关联」的保护边界**：搜索框「关联至画师」是否一律记为人工绑定？是否包括「新建画师」路径？与自动识别冲突时的优先级？
4. **新账号首次全量的范围与完成判据**：只对「新绑定账号」还是「画师全部账号」？完成判据是「该账号全历史抓取成功」还是「抓到本轮末页」？多账号是否逐个全量？
5. **社团是否独立导入**：合作作品结果里社团项被勾选后，是否单独为社团建表/建目录并首次抓取？还是仅作为归属标记？
6. **`catalog_tag` 是否作为可见证据**：候选/待确认界面是否展示 `catalog_tag` 作为真实依据，还是另建不泄漏内部字段的展示投影？
7. **通知栏时机分层**：弱/多候选在「两作品首位证据核查完成前」是否只在候选区保留、不进 A04？确认无可建联证据后才进通知栏的具体门槛？
8. **批量导入部分失败语义**：多选批量导入时，部分成功部分失败如何呈现与重试？是否整体回滚或逐项独立提交？

## 10. 第四阶段反向搜图：仅梳理接口与依赖（不扩范围）

- 本阶段只保留接口边界：已知平台链接/可识别链接的解析与建联（§4.1）与「未知出处图片内容反查」是两件事。反向搜图（Yande→IQDB→SauceNAO、杂图区、not found 移动、路径设置）落实留第四阶段，本报告不展开、不施工。
- 复用点提示：链接识别主干 `input-resolve.js`/`identify.js` 与反向搜图后续「确认后导入」可共用同一 `writeBinding`/候选确认链；`coop-credits` 首位规则同样适用。仅作依赖说明，不扩大本阶段范围。

## 11. 只读边界声明

- 本报告仅写入 `artifacts/B03/circle-y123-20261218/report-group-phase2-new-rulings-inventory.md`。
- 未修改 `src/`、`tests/`、`_intake/`、需求原件、验收矩阵、运行库或构建产物；未启动服务、未跑定向/全量/构建、未提交推送、未派子单、未定时轮询。
- 未查看并行定向验证任务的进度或日志；行号相对当前工作树 `src/`，并行任务后续改动需重新核对。
- 本报告不把静态代码链或未运行的测试标为通过；所有「已实现」均指代码位置存在，仍需后续测试与实机验收确认。
