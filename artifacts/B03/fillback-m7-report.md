# B03 记账收尾（M7）报告：32 行同步 + 31 行未实现复核 + 3 行后发判定

日期：2026-11-10 ｜ 执行：主控会话（记账任务，未改 `src/`、`tests/`、`ledger/BATCH_PLAN.json`、`ledger/SCHEDULE.md`）

## 一审 r1 整改（2026-11-10）

一审 `fillback-m7-first-review-r1.md` FINAL: FAIL/2，两条全部接受、无反驳项：

- **E01**：G-CAND-192 撤回升级，维持未实现。第三要素（人工处理状态）为 `src/web/artist-panel/SourceButtons.vue:179` 硬编码常量 `manual: '已进入人工处理'`，不读任何状态，无法表达「是否已进入需要人工处理的状态」；`review_item.status` 虽可经 `GET /api/review/items?subject=`（`src/server/attribution/routes.js:18`，生产装配 `src/server/main.js:205`）按 `subject_key` 精确查询（`src/server/attribution/repository.js:134`），但该链终止于 `ReviewWorkbench.locateByIssue`（`src/web/review/ReviewWorkbench.vue:161`）的详细记录定位，未接入悬停提示（`SourceButtons.vue:49` 只读 `hoverAccount.tooltip.manual`）；且账号故障 `subject_key=acct:…`（`src/server/account-health/faults.js:7` 仅生成字符串、纯函数域不触库）无写入 `review_item` 的投影（@B08 未建），按 subject 查询返回 notFound（`ReviewWorkbench.vue:163`）→ 第三义务段未交付，按 `ledger/BATCH_PLAN.md:245` 段级最严整行记未实现。悬停前两要素（故障类别、简要原因）确为数据派生且已交付，但按段级最严整行判未实现，不得拆开只记已实现。CSV／fill.json（seq 184）／本报告三处已同步；一审 r2 补精确口径见 `fillback-m7-remediation-r2.md`。
- **E02**：`UNIQUE (kind, subject_key)` 实际在 `002_attribution.sql:14`（008_attribution_columns.sql 全文无 UNIQUE，主控实跑确认）。SUP-06 判定结论本身成立，只改出处：CSV 行与本报告 §C 已更正。顺带把 CSV 中 G-CAND-494/503/507/513 四行与 fill.json 五处（一审 r2 补齐）的 008 列归属引用措辞精确化为 `008_attribution_columns.sql`（引用语义不变，满足整改单对该字样的清零）。
- **N05**：经复核一审成立——`ArtistPanel.vue` `entries()` 实为 223–235（235 为收尾 `},`，236 起是 `selectedTotal()`），原引 223-236 越界，CSV 495 行／fill.json seq 474／本报告均已更正为 223-235。

本节以下正文为整改后状态（§B 初判中 G-CAND-192 的升级结论已全部改写，不留旧结论）。

## 整改 r7（2026-11-10）

二审 r4（`fillback-m7-second-review-r4.md` FINAL: FAIL/3）三条全部接受；r6 的关键词式清账被判不成立后，本轮按派单对全部「已实现」行做了逐段重推（台账见 `fillback-m7-remediation-r7.md` 附录，61 行全覆盖、无模板句）：

- **E01（G-CAND-31，seq 26）**：撤销已实现，改判**未实现**。原件 `:204` 四分句：①别名收集（已交付，artist_name 表 + repository.js:111-118 旧 current 降 former）、②悬停展示已知其他名称（已交付，ArtistRow.vue:111-115 nameTitle；原文「不断言悬停展示每次改名的时间/证据」只豁免②的时间面）、③改名记录及名称历史状态（未覆盖：names.js:34-39 renameArtist 只调 setCurrentName，全 src repo.addEvent 调用点枚举无 rename 事件——binding.js 14 处绑定生命周期 + names.js:72/:82 别名证伪/恢复）、④确认的改名时间线（未覆盖：_name_history.md 语义无等价载体）。③④属本批内部缺段（§6.1(c) 不成立）。
- **E02（G-CAND-153 seq 146、G-CAND-170 seq 163）**：撤销已实现，改判**未实现**（同一断点合并计一条）。已交付局部如实保留（146 的 1→2→4→4 间隔序列生产接线、163 的人工清理链）；缺段＝探活运行/恢复自动显现（146②）与新可信 404 重新进入处理区（163②）无生产入口：createProbeRunner 仅 account-health/routes.js:12 构造，全 src 无 runProbe/deliverResult 生产调用（verify-readers 实跑 `createProbeRunner.runProbe src=0 tests=27` 独立佐证），recordTrusted404 唯一生产调用在 probe-runner.js:51——与 seq 166（G174 已判未实现）同一断点。缺段细节单处表示见 166/146。
- **E03（G-CAND-513 seq 492、G-CAND-514 seq 493）**：撤销已实现，改判**未实现**（同一备注保存缺段合并计一条）。已交付局部如实保留（492①选择即存＋结论侧可靠撤销/审计 undoDecision/review_decision；493①②复用规范与功能清单）。缺段＝备注保存链 routes.js:36 → review.js:459-465 editNote → repository.js:162-164 setItemNote 直接 UPDATE review_item SET note：无保存前值、无审计、无撤销入口（ReviewItem.vue:178 canUndo 依赖 latestDecision，备注保存不产生 decision）——原件 `:4462`「每次实际写入都需提供明确可发现的撤销路径」「撤销操作同样纳入审核日志」对备注写入不成立；493 第三段显式结合 G513 可靠撤销，同一缺段传导。结论侧撤销/审计交付不被本改判抹除。

**逐段重推（61 行全覆盖）**：其余 56 行逐行从原件取 rule 全文切义务段编号，每段给生产链满足点与判定，全部维持已实现（逐段台账见整改报告附录；三类专项复查——历史/时间线留存、生产入口可达、写入审计与撤销——各留清单，除上述五行外无新增命中）。

**终态（r7）**：B03 G 行四态＝**已实现 56 / 待依赖 21 / 未实现 44（合计 121）**；fill 全 196 行＝已实现 86 / 待依赖 36 / 未实现 74（待依赖行数＝depends 非空行数＝36）；rule-table 由导出器重生成（196 行 `[6]/[8]/[9]` 与 fill 逐字相等不等数=0）；CSV 121 主行状态列逐行相等 MISMATCH=0，r7 命中五行三列 ← fill 逐字拍平。B03 仍不能收口；SUP-11/13 未实现如旧。

## 整改 r6（2026-11-10）

二审 r3（`fillback-m7-second-review-r3.md` FINAL: FAIL/4）四条全部接受，并按派单要求对 B03 121 行做了三类偏差成类扫描清账（台账见 `fillback-m7-remediation-r6.md` 附录）：

- **E01（三账机械一致）**：`rule-table.md` 确认为 fill 的机械导出（`tools/export-batch-table.mjs:64`）；已执行 `node tools/export-batch-table.mjs B03` 重新生成，禁止手改；导出后全 196 行 `[6]`==fill.loc、`[8]`==fill.ev（`<br>`/`\|` 还原后逐字）、`[9]`==fill.status，不等数=0（脚本断言）。
- **E02（G-CAND-14，seq 10）**：撤销「单次输入→核验→候选→人工确认入库」不可达链表述，改判**未实现**。分层核：①否定型义务（不新增批量入口）扫描 0 命中成立；②保留型义务「识别→人工处理歧义→入库」：`identify.js:84-85` 无 artistId 不产 candidateId、UI 唯一调用方不带 → 「识别候选→人工确认」不可达；`SourceManagerModal.vue:195-218 → POST /api/accounts → routes.js:43-51 writeBinding(manual)` 真实可达但只承载「人工入库」、不经识别候选。缺「识别候选→确认」接通段属本批内部义务（§6.1(c)）。`depends:['B02']` 删除（未实现不挂他批依赖点；URL 结构事实仍行内可查）。
- **E03（G-CAND-128，seq 121 + 引用行 1006）**：撤销待依赖，改判**未实现**。原件 `:786`「状态并存的颜色仍遵G127……黑暗主题柔和适配」，`ArtistPanel.vue:275-276` 恒绑 Light，同 seq 120 缺段；ev 只写「同 seq 120 同型登记」不重复细节，三行（120/121/122）状态一致。
- **E04（G-CAND-497，seq 476）**：撤销已实现，改判**未实现**。`societies.js:66-72` leave 分支只调 `repo.setRelationEnded`，`repository.js:363-364` 只改 status/ended_at，evidence（:59 必填）退出时无持久化路径；现有测试（societies.test.js:65/:89、reception.test.js:96）用同一份 join 证据、未验「退出另交证据是否留存」。无 dupOf 引用行。
- **成类清账（互斥补刀）**：G-CAND-498（seq 477）义务②「该历史必须按G497保留」与 476 共享同一退出证据缺段 → 按互斥口径一并改判**未实现**。三类扫描其余候选均逐行核销（台账 121 行齐全），无新增改判。

**终态（r6 时点；r7 改判后终态见「整改 r7」节）**：B03 G 行四态＝**已实现 61 / 待依赖 21 / 未实现 39（合计 121）**；fill 全 196 行＝已实现 91 / 待依赖 36 / 未实现 69（待依赖行数＝depends 非空行数＝36）；三账状态原值逐行相等 `MISMATCH=0`（rule-table 由导出器生成，`[6]/[8]/[9]` 与 fill 逐字相等不等数=0）。

## 整改 r5（2026-11-10）

二审 r2（`fillback-m7-second-review-r2.md` FINAL: FAIL/3）三条全部接受、无反驳项（主控已独立复核成立，本人改前均先实读源码/原文复核同链）。处置与终态：

- **E01**：SUP-13 覆盖计数更正——`ledger/DECISION_LEDGER.md:119/:140` 五类＝画师勾选集／人工待办与审核历史／抓取任务与历史成果／下载任务与已下载文件／UI 偏好；`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:98-100` 断言的是「勾选集」「人工待办与审核历史」与账号绑定行（额外快照，不在五类清单内）。正确口径＝「五类中两类（画师勾选集、人工待办与审核历史）可验，另有账号绑定快照一项」。SUP-11 的「五类仅两类」表述本就正确，未动；SUP-11/13 未实现结论不变。改点：本报告 §C SUP-13 行、§末汇总 SUP 行；CSV SUP-13 行实现位置列与实际证据列。
- **E02**：G-CAND-526（seq 505）**撤销已实现，改判未实现**。改前独立复核全链：UI 唯一 `/api/identify` 调用方 `ArtistPanel.vue:370-374` 只提交 `{ url }`；`identify.js:84-85` 无 artistId 分支返回的 candidate 不带 candidateId（candidateId 仅 `:97` artistId 分支经 `binding.js:156-160` `autoAssociate` 弱证据产出，`addCandidate` 全仓唯一调用点 `binding.js:159`，无 GET 列表入口）；`SearchCandidates.vue:35` 仅 `v-if="c.candidateId"` 才渲染「确认绑定」→ 真实 UI 链路进不了人工确认。e2e `source-manager.spec.js:135-158` 系注入带 candidateId 的响应，只证明组件能消费该响应。缺「真实 UI 到人工确认」一步属本批内部义务（§6.1(c) 不成立，495 同型）；已交付组件侧部分不变。CSV／fill.json（seq 505）／rule-table 三处同步。
- **E03**：G-CAND-127（seq 120）、G-CAND-129（seq 122）**撤销待依赖，改判未实现**。暗色呈现缺段属本批内部义务：原文 `G_CURRENT_EFFECTIVE_CLEAN.json:780`（深色同语义红／低亮度去饱和蓝）与 `:792`（深色 #252525／#434B55／#697583），而 `ArtistPanel.vue:275-276` 恒绑 `RS.*BackgroundLight`、`FastScroll.vue:76-77` 恒绑 `FS.thumb.light`／`FS.thumb.lightHover`，全 src/web 检索暗色键仅 tokens.json:36/:38 定义、呈现面 0 消费方；B04 下发任务数据补不了暗色绑定（§6.1(c) 不成立）。引用登记行 seq 1005/1007 按其自身「构件与状态随锚行同步」职责随锚行同步（该镜像关系在 r4 时点已成立，非新增机制）。CSV／fill.json（seq 120/122/1005/1007）／rule-table（对应 5 行）同步。

**终态（r5 时点；r6 改判后终态见「整改 r6」节）**：B03 G 行四态＝**已实现 63 / 待依赖 23 / 未实现 35（合计 121）**；fill 全 196 行＝已实现 93 / 待依赖 39 / 未实现 64（待依赖行数＝depends 非空行数＝39）；三账 `MISMATCH=0`（独立复算脚本全过，见 `fillback-m7-remediation-r5.md`）。

## 整改 r4（2026-11-10）

二审 r1（`fillback-m7-second-review-r1.md` FINAL: FAIL/4）四条全部接受、无反驳项（主控已独立复核成立）。处置与终态：

- **E01**：G-CAND-495（seq 474）**撤回 r2b 升级，改判未实现**。原文第二段「社团仅在其身份与账号确有可信证据且满足既有实际接入/可用条件时出现」义务段未闭合：`societies.js:37` status 仅由 name 有无定 confirmed/pending_evidence、`:80-87` listForPanel 只按 confirmed 过滤，均不核账号证据与接入/可用条件；缺段属本批内部义务、不属他批（§6.1(c) 不成立），本批虽有可运行交付（列表混排与行内标识）但整行未闭合 → 未实现。「社团类型标识持续可见」子义务单独表述已交付（ArtistRow.vue:27 + row-state.spec.js:162-182 实跑绿）。CSV／fill.json（seq 474）／rule-table 三处同步。
- **E02**：G-CAND-174（seq 166）**撤销「待依赖 @B04、@B08」，改判未实现**。归并写入无生产调用链：`recordTrusted404`（faults.js:24）唯一调用点在 probe-runner.js:51，而 createProbeRunner 仅在 account-health/routes.js:12 构造、runProbe/deliverResult 无生产调用方（全 src/ grep 仅 probe-runner.js 内部）；routes.js:79 是只读 faultsForAccount，非归并写入。§6.1(b) 不成立。fill.json `depends` 一并删除。三处同步。
- **E03**：rule-table.md seq 184（G-CAND-192）「实际证据」列原含「局部已实现…是否需人工…」与源码冲突（SourceButtons.vue:179 manual 仍为硬编码常量）；已按 [6]/[8]＝fill.json seq 184 loc/ev 逐字改写，状态维持未实现。N01 相应收窄为仅 G-CAND-196（seq 188）。
- **E04**：CSV B03 121 行状态列批量精确化为四值（脚本处理，非手改）：65 行 `已实现/已验收`→`已实现`；26 行 `待依赖 @Bxx（…）`→`待依赖`（后缀迁实际证据列末尾、`；`连接，@Bxx 保留行内可查）；2 行 `未实现（提示卡归 @B08…）`→`未实现`（后缀同迁）；fill.json 与 rule-table 状态列同步，三账原值逐行相等。后缀剥离 91 行＋495/174 特例改写＝93 行。

**终态（r4 时点；r5 改判后终态见「整改 r5」节）**：B03 G 行四态＝**已实现 64 / 待依赖 25 / 未实现 32（合计 121）**；fill 全 196 行＝已实现 94 / 待依赖 43 / 未实现 59；三账 `MISMATCH=0`（A1—A9 全过，见 `fillback-m7-remediation-r4.md`）。

**历史节说明**：本文件 §A—§F、一审 r1 整改、r2b、r1 复跑、r3、整改 r4/r5 各节为对应轮次时点记录，其中数值（四态、分布、哈希）不代表终态；终态只以「整改 r6」节与文末「本轮终态候选哈希（权威·单处表示）」为准，受影响的 r2b/r3/r4/r5 时点数值已就地加标注。

## §判据与范围

判据＝项目最高要求五项（派单原文照抄，见派单；本报告 §E 逐条表态）。本单三任务边界：

- **任务 A（记录层）**：把 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（下称 CSV）中 32 行占位状态（`未设计/未实现/未验收`）按 `artifacts/B03/fill.json` 判定同步为三值状态，三列（实现位置／实际证据／状态）同时成立。
- **任务 B（内容层）**：31 行 `status=未实现` 的 B03 G 行（25 行本单同步 + 6 行已标）逐条按 `ledger/BATCH_PLAN.md` §6.1 三条件复核，判定只允许 维持未实现／改判待依赖（须依赖 seq）／改判已实现（须生产调用链）。
- **任务 C（内容层）**：SUP-06／SUP-11／SUP-13 按 `ledger/DECISION_LEDGER.md` §2 验收断言逐条回 `src/` 找实现、调用链与已存在测试，结论只允许 已实现/已验收（须实跑证据）／未实现；不得判待依赖。

范围外：不改其他批次行、不增删 CSV 行、不动表头、不动 assignments。

**B03 行集口径**：fill.json 含 196 条记录，其中 G-CAND 记录 126 条、唯一 id 121 个（seq 1004–1008 为「引用记录，落点跟随主记录」，去重后 121）——与派单 A4「121 个 G 行」一致。四态计数一律按唯一 id 计。

## §A 32 行同步清单

同步规则（派单 A1）：已实现→`已实现/已验收`；待依赖→`待依赖 @Bxx（已交付渲染/交互，完整功能待该批落地）`（多批顿号）；未实现→`未实现`。依赖点与 fill.json `depends` 逐行一致（A3 已核对：151→B02、B12；152→B04；174→B04、B08；180/181/499/520→B08）。

| G-CAND | 旧状态 | 新状态 | 实现位置锚点（摘） | 证据锚点（摘） | 备注 |
|---|---|---|---|---|---|
| 78 | 占位 | 未实现 | identity/names.js:68/:78 | fillback-fix-report-r7.md | 原文保留 |
| 155 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 156 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 157 | 占位 | 未实现 | probe-plan.js:59（:61 函数体） | r6 回退登记 | 原文保留（:59 为描述 seq 150/153 行为的注释行，可回查） |
| 158 | 占位 | 未实现 | probe-plan.js:74/:84 | r7 报告 | 原文保留 |
| 159 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 160 | 占位 | 未实现 | probe-plan.js:47（:49 stageForElapsed） | r6 回退登记（含不符细节） | 原文保留，§B 给唯一口径 |
| 162 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 163 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 164 | 占位 | 未实现 | probe-verdict.js:8 | r7 报告 | 原文保留 |
| 165 | 占位 | 未实现 | platform/profile.js:1（:13/:22） | r3 回退登记 | 原文保留，§B 复核 |
| 166 | 占位 | 未实现 | human-actions.js:54 | r7 报告 | 原文保留 |
| 167 | 占位 | 未实现 | human-actions.js:54 | r7 报告 | 原文保留 |
| 172 | 占位 | 未实现 | human-actions.js:54/:85 | r7 报告 | 原文保留 |
| 173 | 占位 | 未实现 | human-actions.js:85 | r7 报告 | 原文保留 |
| 175 | 占位 | 未实现 | human-actions.js:94 | r7 报告 | 原文保留 |
| 176 | 占位 | 未实现 | human-actions.js:54 | r7 报告 | 原文保留 |
| 177 | 占位 | **未实现（实现位置改写）** | probe-plan.js:8/:103、human-actions.js:94；生产调用方 0（routes.js:12 构造后丢弃） | human-actions.test.js:144（规格层用例保留） | **A2 矛盾消除**：原实现位置写「待依赖运行期 @B04」，与 fill 判定（未实现）矛盾，已按未实现口径改写，三列一致 |
| 179 | 占位 | 未实现 | human-actions.js:94 | r7 报告 | 原文保留 |
| 192 | 占位 | **未实现（维持；第三义务段未交付，见 §B 精确口径）** | SourceButtons.vue:46-49/:177-178（前两要素数据派生）＋:179（manual 常量缺陷）＋:61-66/:209-211（右键进工作台） | account-buttons-interaction.spec.js:171-185/:201-221；visual.spec.js:222-236 抓不住常量 | 一审 E01 撤回升级＋r2 精确口径（acct: 无 review_item 投影、查询链未接悬停提示），见 §B |
| 494 | 占位 | 未实现 | routes.js:30/:43 → review.js:185 → ownership.js:11 | m04-fillback-second-review.md §7 | 原文保留 |
| 495 | 占位 | ~~未实现~~ → 已实现/已验收（r2b 改判）→ **未实现（r4 撤回；出现条件段未闭合）** | main.js:202 → routes.js:18 → query.js:77-79 → ArtistPanel.vue:223-235 → ArtistRow.vue:27（子义务已交付）；整行缺「出现条件」段（societies.js:37/:80-87） | reception.test.js:75、row-state.spec.js:162-182（子义务）；societies.js:37/:80-87（缺段证据） | 见 §B；r4 终态未实现 |
| 500 | 占位 | 未实现 | ownership.js:112/:128 | ownership.test.js:38-87 | 原文保留 |
| 505 | 占位 | 未实现 | review.js:267-283 → binding.js | m04 整改 r1 | 原文保留 |
| 507 | 占位 | 未实现 | review.js:249-261 → 008_attribution_columns.sql:8（p_link_state） | m04 整改 r1 | 原文保留 |
| 151 | 占位 | 待依赖 @B02、@B12（…） | SourceButtons.vue 标色/右键链 | 回填整改 r2 登记 + e2e 6 例 | 依赖点＝fill depends |
| 152 | 占位 | 待依赖 @B04（…） | human-actions.js:8 ← routes.js:39；probe-plan.js:35 | 回填整改 r6 登记＋测试锚点 | 同上 |
| 174 | 占位 | 待依赖 @B04、@B08（…）→ **未实现（r4 撤销；写入链无生产调用方）** | faults.js:24/:69 纯函数＋单测；归并写入生产链不成立 | recordTrusted404 唯一调用点 probe-runner.js:51、runProbe/deliverResult 无生产调用方、routes.js:79 只读 faultsForAccount | r4 终态未实现 |
| 180 | 占位 | 待依赖 @B08（…） | faults.js ← routes.js:53/:79 | faults 用例 5 例 | 同上 |
| 181 | 占位 | 待依赖 @B08（…） | faults.js ← routes.js:79 | faults 用例 4 例 | 同上 |
| 499 | 占位 | 待依赖 @B08（…） | attribution/routes.js:30 → review.js:96-97；ownership.js:105 | reception.test.js:44 | 同上 |
| 520 | 占位 | 待依赖 @B08（…） | shell/routes.js:4 parseHash + ReviewWorkbench.vue | routes.test.js:7/:16、review-workbench.spec.js:109-125 | 同上 |

### A4 自检结果

- 32 行状态列不再出现 `未设计/未实现/未验收`：**PASS**（脚本逐行断言）；
- 32 行三列均非空：**PASS**；
- CSV 总行数不变：**PASS**（556 行 + 表头 + 末尾 CRLF，与改前一致；只改单元格）;
- 状态分布复核（本报告时点、§B 改判落地后）见 §D。

## §B 31 行未实现逐条定性复核

范围＝25 行（§A 同步组中 fill=未实现者，扣除改判后 24 行维持）+ 6 行已标未实现（G-CAND-194、199、202、203、528、534）。判定规则＝`ledger/BATCH_PLAN.md` §6.1：(a) 本批已交付部分有证据；(b) **有可运行交付与生产调用链**；(c) 原文至少一项须他批交付并写明 seq。(b) 不成立只能记未实现。

**探活簇公共调用链证据（2026-11-10 实测 grep `src/`）**：

- `runProbe`：仅 probe-runner.js:65（定义）、:125（工厂返回）——src/ 内无调用方；
- `createProbeRunner`：account-health/routes.js:12 构造，`createAccountHealthServices` 返回 `{repo, runner, …}`；`createAccountHealthRoutes` :22 只解构 `{repo, clock, publish}`；main.js:59 建服务、:202 只传 `health.repo`、:203 传整体 services 但 routes 体内不取 `runner`；`grep -rn "\.runner" src/`（除 probe-runner.js）0 命中；
- `classifyObservation`/`applyProbeResult`/`autoCheckPaused`/`recoverByProbe`/`parseRetryAfterMs`/`planAfterVerdict`：生产命中全部收敛于 probe-runner.js 内部（:31/:47/:68/:77/:78/:78）→ 唯一可达链是 runProbe，而 runProbe 无生产调用方。

| ID（seq） | 原文要点（回 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`，按 id 定位） | 现实现 | 生产调用链证据 | 结论 | 改动与否 |
|---|---|---|---|---|---|
| 78（72） | 别名「已证伪」后退出检索与身份辅助、可撤销、原始留存（FS003 增补） | names.js:68 falsifyAlias/:78 restoreAlias 纯函数＋单测 | grep 两符号仅定义命中；names.js 仅 renamePlatformAccount 被 binding.js:276 生产调用 | **维持未实现**（缺检索/身份辅助接线） | 无 |
| 155（148） | R02=B：探活成功须确认同一账号真实主页，非单次 200 | classifyObservation（probe-verdict.js:8）＋单测 | 见簇公共证据：唯一可达链 runProbe 无生产调用方 | **维持未实现** | 无 |
| 156（149） | R03=C：不确定观察不推进轮询阶段、保留观察与计划 | 同上 | 同上 | **维持未实现** | 无 |
| 157（150） | R04=A：离线错过节点恢复后仅一次合法受限补检 | planAfterCatchup（probe-plan.js:61） | grep 仅定义命中，连 runner 也不调用（src/ 0 调用方） | **维持未实现** | 无 |
| 158（151） | R05=A：不确定结果 7 天复检、优先 Retry-After | parseRetryAfterMs（probe-plan.js:74）＋planAfterVerdict（:84） | 仅 probe-runner.js:78/:44（applyProbeResult 内 :72）可达，全收敛于 runProbe | **维持未实现** | 无 |
| 159（152） | R06=A：可信 404/410 计本轮有效「仍未恢复」 | classifyObservation | 簇公共证据 | **维持未实现** | 无 |
| 160（153） | R07=B：长时间离线后按停用以来总时长选档（240 天→下一档 120 天→下次第 360 天） | stageForElapsed（probe-plan.js:49）→ 唯一调用方 planAfterCatchup:62 | 实跑验证（2026-11-10）：`planAfterCatchup` 输入 240 天停用样本输出 stage=3（下一档 120 天，**符合原件**）；但 planAfterCatchup 生产调用方 0，现行生产链 applyProbeResult→planAfterVerdict 按已完成检查次数推进、不含按总时长选档。**口径：选档算法在册且正确、未接入生产链＝未接线，属未实现（非「不符」表述问题）**；本单不改写 CSV 既有 r6 登记细节（其与本口径不矛盾） | **维持未实现** | 无 |
| 162（155） | H01=B：同官方域名内合法跳转可核验 | classifyObservation | 簇公共证据 | **维持未实现** | 无 |
| 163（156） | H02=A：最终 URL 账号标识＋正常主页结构共同核验 | classifyObservation | 簇公共证据 | **维持未实现** | 无 |
| 164（157） | H03=B：仅可复用既有合法授权会话，不自动登录 | classifyObservation（会话复用设施亦未建） | 簇公共证据 | **维持未实现** | 无 |
| 165（158） | H04=B：各平台用自身真实主页/官方 URL 结构独立核验，不得套用同一模板 | profile.js:13 通用路径模板＋:22 同构解析器；:1-12 注释自述「不臆造真实 URL 模板、真实平台规则待补」PENDING | 文件自证 [选择]（baseUrl 注入）；runner-core.test.js:140 仅证协议复用 | **维持未实现**（缺口＝各平台真实 URL 结构未核实，与本仓 [选择] 一致不越权填补） | 无 |
| 166（159） | M01=B：人工正常后旧停用探活未启动项失效、在途自然结束不影响账号 | applyProbeResult 作废/版本逻辑（human-actions.js:54，:33 注释 159/168） | 唯一调用方 probe-runner.js:31（runProbe 链） | **维持未实现** | 无 |
| 167（160） | M02=A：过期旧探活响应保留作废审计记录 | applyProbeResult audit 组装（:59-67） | 同上 | **维持未实现** | 无 |
| 172（164） | T02=A：人工停用优先于旧轮次自动恢复 | applyProbeResult/recoverByProbe 优先级 | probe-runner.js:31/:47（runProbe 链） | **维持未实现** | 无 |
| 173（165） | T03=A：自动恢复仅关闭被证明确已解决的主页故障 | recoverByProbe（human-actions.js:85） | probe-runner.js:47（runProbe 链） | **维持未实现** | 无 |
| 175（167） | 滚动 24 小时暂停自动可用性检测（覆盖 UTC+8 日期门控） | autoCheckPaused（human-actions.js:94） | probe-runner.js:68（runProbe 链） | **维持未实现** | 无 |
| 176（168） | K01=A：人工正常前在途非停用检测迟到结果作废审计 | applyProbeResult | probe-runner.js:31（runProbe 链） | **维持未实现** | 无 |
| 177（169） | K02=B：24 小时门控用已存确认时间与系统时间差，不做校时 | COOLDOWN_MS（probe-plan.js:8）、withinCooldown（:103）、autoCheckPaused（human-actions.js:94） | withinCooldown 唯一可达链 probe-runner.js:68 runProbe；runner 经 routes.js:12 构造后 :22 被丢弃 | **维持未实现**（规格层用例 human-actions.test.js:144 保留）；§A 已改写实现位置消除「待依赖 @B04」矛盾 | CSV 实现位置改写（§A） |
| 179（171） | K04=B：24 小时保护覆盖同账号全部专门自动核验，不阻断正常抓取下载 | autoCheckPaused | probe-runner.js:68（runProbe 链） | **维持未实现** | 无 |
| 192（184） | V11=B：悬停显示故障类型/简短原因/是否需人工处理；详细记录经右键进入既有处理入口 | 前两要素数据派生已交付（SourceButtons.vue:46-49 渲染 ← :177-178 TYPE_LABEL[primary]／faults.find 取 detail）；第三要素为常量缺陷——:179 `manual: '已进入人工处理'` 硬编码、不读任何状态；右键菜单「详细记录」真实控件（:61-66，openReview :209-211 → `#/review/?issue=<共享故障ID>` → shell/routes.js:4 parseHash → ReviewWorkbench.vue）已交付 | e2e account-buttons-interaction.spec.js:171-185/:201-221 真实导航断言实跑绿；account-buttons-visual.spec.js:222-236 只断言子串「人工处理」、不断言状态依赖，抓不住常量缺陷 | **维持未实现**（一审 E01＋整改 r2 精确口径：第三要素 `:179` 硬编码常量不读状态；`review_item.status` 查询链真实存在但止于 `ReviewWorkbench.locateByIssue` 详细记录定位、未接悬停提示；账号故障 `acct:` 无 review_item 投影（@B08 未建）按 subject 查得 notFound → 第三义务段未交付，按 `BATCH_PLAN.md:245` 段级最严整行记未实现；@B08 建成后可改判） | CSV＋fill.json（seq 184）已按整改 r1 撤回升级 |
| 194（186） | E02=B：最后待办解决即退出筛选并自动定位下一位（定位唯一） | 手动源路径（ArtistPanel.vue:305-313/:612-621/:587-593）；:307 `next.length === before.length` 同长度早退仍在 | 源码实读（本日）：早退未改；锚点错位反例（[1,2,3]→[1,3]）无对应处理代码 | **维持未实现**（两反例未解） | 无 |
| 199（191） | E07=B：「新增 N 位」提示按真实新进入画师数统计 | 无实现：`grep -E "新增[^\"]{0,4}位" src/web/...` 0 命中；ExceptionFilterBar.vue:4 注释自述归 B08 | 无生产链 | **维持未实现**（提示卡载体归 @B08） | 无 |
| 202（194） | E10=C：相邻锚点定位、末尾退前一位、不循环 | focusNextException（ArtistPanel.vue:612-621）已交付；定位唯一性两反例未解 | 同 194 | **维持未实现** | 无 |
| 203（195） | E11=B：点击「新增 N 位」提示定位最新新增画师 | 无提示控件、无 handler（grep 0 命中；D016/D017 归 @B08） | 无生产链 | **维持未实现** | 无 |
| 494（473） | SRC-05=B：合作作品归主作者作品视图、参与画师只有参与关联入口 | 写库链成立（routes.js:30/:43→review.js:185→ownership.js:11→008_attribution_columns.sql）；读面缺 | grep listAttributionsByMainArtist 仅 repository.js:72 定义；listParticipantWorks 仅 ownership.js:129 同域内部调用；societyWorksForArtist 自身 0 调用方 | **维持未实现** | 无 |
| 495（474） | 社团与个人画师共享 F17 列表混排、清楚持续可见的社团类型标识、**社团仅在有可信证据且满足接入/可用条件时出现**；不合并成员账号 | 混排与行内标识段已交付（ArtistRow.vue:27 行内常显「社团」标识）；**出现条件段未闭合**：societies.js:37 status 仅由 name 有无定 confirmed/pending_evidence、:80-87 listForPanel 只按 confirmed 过滤，均不核账号证据与接入/可用条件 | reception.test.js:75（读面＋不合并）；row-state.spec.js:162-182 实跑绿（子义务）；societies.js:37/:80-87（缺段，原文第二段 G_CURRENT_EFFECTIVE_CLEAN.json G-CAND-495） | **未实现（r4 终态；r2b 升级经二审 E01 撤回）**——缺段属本批内部义务、不属他批（§6.1(c) 不成立），整行未闭合 | **CSV＋fill.json（seq 474）＋rule-table 已按 r4 改判** |
| 500（479） | 可信社团标签决定唯一下载归档社团文件夹；参与画师视图仍可展示 | resolveArchiveTarget（ownership.js:112）、societyWorksForArtist（:128）规格函数 | grep 仅定义＋同域内部调用；落盘执行消费归 B06 | **维持未实现** | 无 |
| 505（484） | SRC-04=A：独立核实 UID 后才允许画师级关联与合法继承 | 写侧 review.js:267-283→writeBinding 已交付；读侧 effectiveOwnership（ownership.js:72）规格在册 | grep effectiveOwnership 仅定义 1 命中 | **维持未实现** | 无 |
| 507（486） | SRC-07=B：争议 P 错链前台不展示、保留原 Y 作品与证据 | 写链 dispute/restore（review.js:249-261）＋008_attribution_columns.sql p_link_state 已交付 | grep pLinkState：写库/状态链（repository.js、ownership.js 内部）＋src/web **0 命中** | **维持未实现**（前台消费链 0） | 无 |
| 528（512） | F17-LIST-02：长名单行省略、完整真实名字按需可查看 | 单行省略＋title/aria 完整名（ArtistRow.vue:28-37/:171-185）；名称点击 emit solo＝seq 511 焦点轮廓（:151-153 outline），**不展示全文** | 源码实读：无可操作全读路径 | **维持未实现** | 无 |
| 534（518） | F17-LIST-12：添加成功保持滚动位置＋轻量回执（两条添加路径都须有） | 手动源路径已交付（SourceManagerModal.vue:212-216 emit added → App.vue:37/:94 → ArtistPanel.vue:45-50 回执） | SearchCandidates.vue:82-100 `confirm` 仅 `$emit('confirmed')`，App.vue 未接（grep @confirmed 0 命中）→ 搜索候选路径无 added 反馈 | **维持未实现** | 无 |

**改判汇总（r4 终态）**：无净升级改判——r2b 对 G-CAND-495 的升级经二审 E01 撤回（出现条件段未闭合，终态未实现）；G-CAND-174 由待依赖经二审 E02 改判未实现（写入链无生产调用方）；G-CAND-192 维持未实现（一审 E01 撤回升级，r2 精确口径见 §B）。其余 29 行维持未实现。无改判待依赖。

## §C SUP-06／11／13 判定

判据＝`ledger/DECISION_LEDGER.md` §2 验收断言（本报告不复述原文，断言见派单）。三条专属测试 2026-11-10 实跑：`node --test tests/integration/attribution/sup-06-coop-review-unique.test.js tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js tests/integration/artist-panel/sup-13-restart-snapshot.test.js` → **4 pass / 0 fail**。

| ID | 断言要点（指向 DECISION_LEDGER §2） | 实现 | 测试 | 结论 |
|---|---|---|---|---|
| SUP-06 | 同一合作作品（≥2 可信参与画师）人工审核侧只有一条作品级待办与可定位记录；参与者变化不新增；异常筛选不膨胀；参与画师不写账号故障；**唯一性不得仅靠通知合并** | 受理并入唯一写链：main.js 装配 createAttributionRoutes → attribution/routes.js:30 → review.js 受理分支；SQLite `UNIQUE (kind, subject_key)`（`002_attribution.sql:14`；一审 E02 更正出处，008_attribution_columns.sql 全文无 UNIQUE）结构防线；归属域零写 account_fault | sup-06-coop-review-unique.test.js 两例实跑绿：受理两次仍一条（同一 item.id、merged=true）、participant_update 留痕、listItems 计 1、panel 计数不膨胀、faults 0 行、无 SSE 消费者下仍唯一（非通知合并）；SQLite RAISE 写失败如实反馈零半条 | **已实现/已验收** |
| SUP-11 | 真实清零自动退出前后**五类**持久快照完全相同；草稿恢复应用；3 秒提示不改持久数据 | 已验：勾选集、待办/审核历史两类快照零变更＋review 事件触发链＋读取面轮询零写入；草稿恢复与 3 秒提示由 e2e 承载 | sup-11-exception-exit-snapshot.test.js 实跑绿（本文件头自述：其余三类跨批登记 1092→B04、738→B06、282/128→B04/B05，不代验） | **未实现**——五类中仅两类可验；抓取任务与历史成果、下载任务与已下载文件、UI 偏好三类持久域未建成，快照比对段缺失（且 src/web 无 localStorage/偏好持久化，`grep` 0 命中） |
| SUP-13 | 重启后比对**同一五类**快照完全相同；搜索框为空、无草稿、不自动应用 | 已验：重启（关库重开同一文件）后五类中两类（画师勾选集、人工待办与审核历史）与账号绑定快照一项不变＋库内无草稿/会话/关键词持久表（结构前提） | sup-13-restart-snapshot.test.js 实跑绿；搜索互斥/草稿恢复 e2e（exception-filter.spec.js:81）为同次运行行为，**重启后 UI 断言无直接运行证据** | **未实现**——五类中两类（画师勾选集、人工待办与审核历史）可验，另有账号绑定快照一项；其余三类持久域未建；「重启后搜索框为空」仅有结构前提、无可运行 UI 断言 |

### B03 因此不能收口（如实上报）

派单 §C 要求：SUP 判未实现须单列说明。**SUP-11、SUP-13 判未实现，两条后发裁决行未勾满；按最高要求 1 与收口判据（勾选表勾满才收口），B03 仍不能整批收口。**这与 AGENTS.md「B03 整批未收口」现状一致：缺口＝SUP-11/13 的五类持久快照比对段，其承载域（抓取任务、下载任务、UI 偏好持久化）未建成。本结论不因收口诉求放宽；B03 后续收口方案（等待 B04/B05/B06 域建成后再补验，或另案）由主控裁定，本单不越权判定。

## §D 同步后 B03 状态汇总

B03 G 行（唯一 id 计 121，seq 1004–1008 引用记录跟随主记录去重）四态计数（本单全部改判落地后）：

| 状态 | 行数 |
|---|---:|
| 已实现（r7 终态；r6 时点 61——26/146/163/492/493 逐段重推改判 −5；初判时点为「已实现/已验收」） | **56** |
| 待依赖（r7 终态＝r6 终态不变；依赖批号已迁证据列：@B02、@B12 ×2；@B02 ×1；@B04 ×3；@B04、@B08 ×1；@B08 ×6；@B02、@B04 ×9；@B05 ×1） | **21** |
| 未实现（r7 终态；r6 时点 39——26/146/163/492/493 改判 +5；r6 时点原注：10/121/476/477 改判 +4，原 2 行「未实现（提示卡归 @B08…）」后缀已迁证据列） | **44** |
| **合计** | **121** |

**与主控口径的差异说明（r4 终态；r5 更新见末句）**：任务 A 完成时点分布恰为 64/26/31（与派单 A4 预期一致）；其后经一审 r1（192 撤回升级）、二审 r1（495 撤回升级、174 改判未实现）与本单 E04 后缀精确化，终态 **64/25/32**（合计 121，A4 脚本实跑）。另 SUP 行（后发裁决，不计入 121）：SUP-06 已实现/已验收，SUP-11/13 未实现。fill 全 196 行分布＝已实现 94 / 待依赖 43 / 未实现 59。整改 r5：526 已实现→未实现、127/129 待依赖→未实现（引用行 1005/1007 随锚行同步），终态 **63/23/35**；fill 全 196 行＝93/39/64。整改 r6：10/121 待依赖→未实现、476/477 已实现→未实现（含引用行 1006 随锚行同步），时点 **61/21/39**；fill 全 196 行＝91/36/69。整改 r7（逐段重推）：26/146/163/492/493 已实现→未实现（五条均无引用行），终态 **56/21/44**；fill 全 196 行＝86/36/74。

CSV 侧改动合计：36 行（任务 A 32 行 + 改判落账 1 行 + SUP 3 行），总行数不变。整改 r1 追加：G-CAND-192 三列改写（撤回升级）、SUP-06 锚点更正为 `002_attribution.sql:14`、G-CAND-495 行号更正（223-235）、G-CAND-494/503/507/513 四行与 fill.json 五处（r2 补齐）的 008 列归属引用措辞精确化为 `008_attribution_columns.sql`（列归属引用语义不变）。fill.json 改动：仅 seq 184（G-CAND-192，整改后 status=未实现）、seq 474（G-CAND-495）两条记录的 status/loc/ev（脚本对照验证：序列化格式稳定，其余记录字节未动；工作区该文件在此前 r7—r10 会话中已有未提交改动，与本单无关）；整改 r2 另改 seq 184 ev 精确口径、seq 191/195 ev 字面改写、五处 008 指名精确化（status/depends 零变化，见 `fillback-m7-remediation-r2.md`）。整改 r4 追加：B03 121 行状态列精确化（93 行：91 行后缀迁证据列＋495/174 三列改写）、fill seq 474/166 改判未实现（166 depends 删除）、rule-table seq 474/166/184 三行 [6]/[8]/[9] 同步（见 `fillback-m7-remediation-r4.md`）。整改 r5 追加：CSV 4 行（G-CAND-526/127/129 三列改写＋SUP-13 行实现位置/证据列计数更正）；fill.json seq 120/122/505 status/loc/ev 改写、seq 1005/1007 引用行随锚行同步（status/loc/ev，depends 删除）；rule-table seq 120/122/505/1005/1007 五行 [6]/[8]/[9] 同步（[5] 原文列、[7] 验收计划列一字未动，见 `fillback-m7-remediation-r5.md`）。整改 r6 追加：CSV 4 行（G-CAND-14/128/497/498 三列 ← fill 逐字拍平）；fill.json seq 10/121/476/477 改判未实现、seq 1006 引用行随锚行同步；rule-table 全表由 `node tools/export-batch-table.mjs B03` 机械重生成（E01，禁止手改），`[6]/[8]/[9]` 与 fill 逐字相等不等数=0（见 `fillback-m7-remediation-r6.md`）。整改 r7 追加：CSV 5 行（G-CAND-31/153/170/513/514 三列 ← fill 逐字拍平）；fill.json seq 26/146/163/492/493 改判未实现（五条无引用行）；rule-table 全表由 `node tools/export-batch-table.mjs B03` 机械重生成，`[6]/[8]/[9]` 与 fill 逐字相等不等数=0（见 `fillback-m7-remediation-r7.md`）。

## §E 五项自证（初判时点；r4 终态表态见「整改 r4」节与 `fillback-m7-remediation-r4.md`）

1. **功能完整**：本单只做记账判定，功能完整性仍受 §B/§C 结论约束——改判仅 G-CAND-495 一条，以可实跑测试与生产调用链为据；G-CAND-192 升级经一审 E01 撤回、维持未实现；SUP-11/13 未实现如实上报，B03 不因本单记账而收口。
2. **模块化**：未改任何代码与依赖方向；判定所引链路（UI→hash→工作台→API→仓储、装配→域→迁移）均为单向分层既有结构。
3. **禁止补丁套补丁**：未新增覆写/旁路/兼容层；G-CAND-177 的实现位置改写是消除一处「同一事实两处矛盾表示」，使 CSV 三列与 fill.json 判定回到单一权威口径。
4. **禁止给不存在的东西加判定、校验**：未给未建域（抓取/下载/偏好持久化）伪造证据；SUP-11/13 如实记「三类域未建成→不可验→未实现」，未用结构前提冒充完整断言。
5. **必须留下良好的修改空间**：只改单元格与两条 fill 记录，未动行集/表头/assignments；后续 B04/B05/B06 建成后补验 SUP-11/13 时，缺口段落已在 §C 写明，可直接增量回填。

## §F Gate

```
node tools/verify-batch-plan.mjs        → 末行 PASS V1–V7
node tools/verify-schedule.mjs          → 末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03   → 末行 PASS BATCH-TABLE B03
node tools/verify-readers.mjs           → 末行 PASS ZERO-READER keys=542
node --test                             → tests 641 / pass 640 / fail 0 / skipped 1（既有跳过），全绿
```

## 报告末尾汇总（派单 §7）

- **32 行是否全部消占位**：是（布尔 TRUE；A4 脚本逐行断言无 `未设计/未实现/未验收`）。
- **B03 G 行最终四态计数（r7 终态）**：已实现 56 / 待依赖 21 / 未实现 44（合计 121；r6 时点 61/21/39，r7 逐段重推改判 26/146/163/492/493 五行；演变过程见 §D、「整改 r5」「整改 r6」「整改 r7」节）。
- **改判条数与 ID（r4 终态；r5/r6 补记）**：无净升级——G-CAND-495 r2b 升级经二审 E01 撤回（终态未实现）；G-CAND-174 经二审 E02 由待依赖改判未实现；G-CAND-192 经一审 E01 撤回升级（r2 精确口径见 §B），维持未实现。整改 r5（二审 r2）：G-CAND-526 已实现→未实现（真实 UI 无 candidateId 产出链）、G-CAND-127/129 待依赖→未实现（暗色呈现缺段属本批内部义务）。整改 r6（二审 r3）：G-CAND-14/128 待依赖→未实现（确认入口不可达／暗色适配缺段）、G-CAND-497/498 已实现→未实现（退出证据无持久化路径，498 与 497 同段互斥）。整改 r7（二审 r4）：G-CAND-31 已实现→未实现（改名记录与时间线无写入链）、G-CAND-153/170 已实现→未实现（探活运行与新故障进入处理区无生产入口，与 G174 同一断点）、G-CAND-513/514 已实现→未实现（备注保存缺撤销与审计，514 第三段传导）。
- **一审 r1 两条 FAIL 闭合**：E01 闭合（G-CAND-192 撤回升级，CSV／fill.json seq 184／本报告 §A/§B/§D/§E 三处同步）；E02 闭合（SUP-06 锚点更正为 `002_attribution.sql:14`，判定结论已实现/已验收不动）。
- **SUP 三条结论**：SUP-06 已实现/已验收（专属测试实跑绿）；SUP-11 未实现（五类仅二类可验）；SUP-13 未实现（五类中两类可验＋账号绑定快照一项；重启 UI 断言缺运行证据）。**B03 因此仍不能整批收口**（§C 单列说明）。
- **四支校验器末行 + node --test**：见 §F，全部 PASS/全绿。
- **五项逐条表态**：见 §E。

## 观察项（m7 挂账，不阻断）

- **N01**：`artifacts/B03/rule-table.md` 与 CSV/fill.json 三账不同步（G-CAND-196——192 的 184 行已由整改 r4 按 fill loc/ev 逐字同步、495 已由 r2b/r4 同步；seq 188 行 `loc`/`ev` 文本仍为回填早期口径，状态列三账一致），收口案另修
- **N02**：32 行中 19 行 `实际证据` 仅引报告路径，未带直接 `文件:行`（`新工程实现位置` 恒带锚点故可回查）
- **N03**：e2e 不在 `node --test` 内；本轮 e2e 断言由 spec 源码核对，无 M7 期 e2e 实跑日志
- **N04**：CSV `验收计划` 列为全表统一模板，G-CAND-192/495 升级后未刷新（避免两行特例造成不一致）
- **N06**：裸 `node --test`（641）与 `npm test`（550）发现范围不同，两处 fail 0

## 三本账同步（seq 474）（整改 r2b，2026-11-10）

整改 r1 改判 495 时只同步 fill.json 与 CSV，`rule-table.md` 仍留 M4 口径「未实现」；本轮补齐该行 [6]/[8]/[9] 三列，使三本账状态一致。改动依据（主控已实读，原文贴出作改判依据）：

- `src/web/artist-panel/ArtistRow.vue:27`：`<span v-if="isSociety" class="artist-row__society">社团</span>`
- `tests/e2e/artist-panel/row-state.spec.js:168` `await expect(societyRow.locator('.artist-row__society')).toHaveText('社团');`；`:177` checkbox `toHaveCount(0)`；`:178` `.account-button` `toHaveCount(0)`；`:179` `manage-s*` `toHaveCount(0)`；`:182` 个人画师行 `.artist-row__society` `toHaveCount(0)`

即 M4 判「未实现」的理由（行内渲染留 M5）随 M5 交付闭合，改判已实现成立。**（r4 撤回：二审 E01 判定出现条件段未闭合，474 终态未实现；本节以下自核为 r2b 时点值。）**

改动内容（仅 `rule-table.md` seq 474 一行；[5] 原文列与 [7] 验收计划列一字未动）：[9] 状态 `未实现`→`已实现`；[6] 实现位置＝fill.json seq 474 `loc` 逐字原文；[8] 判定理由＝fill.json seq 474 `ev` 逐字原文（脚本断言逐字相等）。

### 自核实跑（r2b）

1. 三账比对（以 `ledger/BATCH_PLAN.json` B03 assignments 196 条为准，rule-table 状态列 ↔ fill.status 逐条比；转义感知解析——10 行单元格含转义 `\|`，与 `fillback-first-review-r10.md` 同口径）：本轮改动前 `MISMATCH=1`（仅 474），改动后 **`MISMATCH=0`**；三账 196 条状态集合 0 处不一致。
2. rule-table 状态分布 ＝ `{"待依赖":44,"已实现":95,"未实现":57}`，与 fill 完全一致。
3. `node tools/verify-batch-table.mjs B03`：`PASS T6 fill 键集合 — 196 键全部命中` ／ `PASS T7 fill 行对齐 — 已填行 id 全部对齐` ／ `统计：待依赖 44 / 已实现 95 / 未实现 57` ／ `PASS BATCH-TABLE B03`。
4. 另三支校验器末行不变：`PASS V1–V7` ／ `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` ／ `PASS ZERO-READER keys=542`。
5. CSV 与 fill.json 零改动（本轮 r2b 只改本报告与 rule-table.md），与整改 r2 交付值逐字节一致；当前候选字节与 sha256 见文末「本轮终态候选哈希（权威·单处表示）」节。
6. `git status --short -- src/ tests/` ＝ 96 行；`src/`、`tests/` 最新 mtime `2026-11-10 05:59:35`（与基线一致，本轮未触碰）。
7. `rule-table.md` 新哈希：`f5f6e327d3b4bddf30f0eb3775632485b6011fb0e39ffec6ad967c4f2f1b8288` ｜ 506528 B（改前 507273 B）——**r2b 时点值，r4 后已变，终态见文末权威节**。

N01 已相应收窄：495 移出清单；192/196 的 rule-table 行 `loc`/`ev` 文本仍为回填早期口径（状态列三账一致），本单仅授权改 474 行，两行留待收口案以导出器重生成统一。

### r2b 五项自证

1. **功能完整**：本轮只同步第三本账一行三列，不改任何判定与状态；B03 仍不能收口（G 行 r2b 时点 65/26/30；r4 终态 64/25/32；r5 终态 63/23/35；r6 时点 61/21/39；r7 终态 56/21/44），SUP-11/13 未实现如旧。
2. **模块化**：零代码改动，依赖方向不变。
3. **禁止补丁套补丁**：未新建文件、未加旁路；474 行三列逐字取自 fill.json 权威字段（单一权威表示），未自造第三份表述。`rule-table.md` 惯例由导出器派生，本单限定手改单行；192/196 两行的统一留待收口案重生成，不以手改扩散。
4. **禁止给不存在的东西加判定**：无新增判定或校验；改判依据为已实跑的 e2e 断言原文（§上引 :168/:177/:178/:179/:182）。
5. **必须留下良好的修改空间**：本次消除了同一事实（seq 474 状态与证据）在 fill.json／CSV／rule-table.md 三账表示不一致的具体实例；474 行三列此后随 fill 权威字段单一表示，改动空间收窄不扩宽。

## 整改 r1 复跑

整改 r1 复跑（2026-11-10）：四支校验器 `PASS V1–V7` ／ `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` ／ `PASS BATCH-TABLE B03` ／ `PASS ZERO-READER keys=542`（与 §F 初跑一致）；`node --test` tests 641 ／ pass 640 ／ fail 0 ／ skipped 1（既有跳过），全绿。自核：B03 G 行四态 65 / 26 / 30 ＝ 121（脚本遍历 `Object.values(fill.rows)` 按唯一 id 统计）；三候选 008 错锚字样 0 处（CSV 0 / 报告 0 / fill.json 0——fill.json 五处由整改 r2 补齐）、「002_attribution.sql:14」≥1 处；「已进入人工处理」仅出现于 E01 缺陷描述引用、不作为已交付证据；`git status --short -- src/ tests/` ＝ 96 行，`src/`、`tests/` 本单未触碰。

## 整改 r3：哈希块改净（2026-11-10）

一审 r3（`fillback-m7-first-review-r3.md` FINAL: FAIL/1）B03M7R3-E01 成立：本报告文末旧「候选哈希」块在整改 r2/r2b 更新候选后仍留 r2 期数值（与 r2b 自核实跑第 5 条的当前值矛盾，回查必失败——同一事实两处取值不一致）。本轮处置：删除该旧块；节标题「整改 r1 复跑与候选哈希」改为「整改 r1 复跑」（复跑结论保留）；r2b 自核实跑第 5 条改为指向权威节、不再重复数值；文末新增「本轮终态候选哈希（权威·单处表示）」节为唯一数值表示。CSV、fill.json、rule-table.md 三份候选本轮零改动（自核见下）。

### 自核实跑（r3）

（本节即自核输出所在；按本报告自核 3 约束，本节不含任何哈希字面——三份候选哈希只在文末权威节出现一次。）

1. 三份候选 sha256＋字节数与 §2-1 完全一致（实跑 `sha256sum`＋`wc -c`，逐值相等；数值只在文末权威节表示）。
2. 本报告内旧哈希两值命中数＝0、旧字节数两值命中数＝0（实跑 `grep -c`，输出 0）。
3. 当前值两哈希字面各命中 1 次、只出现在文末权威节（实跑 `grep -o … | wc -l`＝1/1；终态在回填自哈希后复跑，仍 0/0/1/1）。
4. 报告自哈希按文末权威节口径实算，与已填值一致（回填后复算第二次，两值相同即稳定；见权威节）。
5. 四支校验器末行：`PASS V1–V7` ／ `PASS BATCH-TABLE B03`（含 `PASS T6 fill 键集合 — 196 键全部命中`、`PASS T7 fill 行对齐 — 已填行 id 全部对齐`、`统计：待依赖 44 / 已实现 95 / 未实现 57`（r3 时点值；r4 终态 43/94/59；r5 终态 39/93/64；r6 终态 36/91/69））／ `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` ／ `PASS ZERO-READER keys=542`。
6. `node --test`：tests 641 ／ pass 640 ／ fail 0 ／ skipped 1（既有跳过），全绿。
7. B03 G 行四态＝已实现 65 ／ 待依赖 26 ／ 未实现 30 ／ 占位 0（合计 121，RFC 解析实跑；**r3 时点值，r4 终态 64/25/32；r5 终态 63/23/35；r6 时点 61/21/39；r7 终态 56/21/44**）；三本账 `MISMATCH=0`，rule-table 与 fill 分布均为 `{"待依赖":44,"已实现":95,"未实现":57}`（r3 时点值）。

## 本轮终态候选哈希（权威·单处表示）

以下四值即本轮候选的实际字节与 sha256，正文任何其他位置不得再重复数值（只可指向本节）。

- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：`c6a211ed0fd8066172a6a35d0054852609c9997bb5fa21b5bd51a7c453a5f347` · 298331 B
- `artifacts/B03/fill.json`：`7bf7b580658845a58566b6ef928936bcb71c03430c57991ba3b9be462da25983` · 345927 B
- `artifacts/B03/rule-table.md`：`bcb69de559358b69c8ab6db19ffc5dc39dffc34e5cc2037daaab6599e6a49319` · 515010 B

报告自哈希口径（与一审 r3 复核口径一致，此前两轮反复对不上，故写明）：取本文件删除末尾空行与末行哈希值行之后的全部内容，以 \n 连接，末尾补一个 \n，对得到的字节串求 sha256 与字节数。

- `artifacts/B03/fillback-m7-report.md`（本文件）：`b6bec369de70dc3690126af8709d9cd7166430f80e4fae589b448095d03309f8` · `53141` B（自哈希，口径见上；r8 重算）
