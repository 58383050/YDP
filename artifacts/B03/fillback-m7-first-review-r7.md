# B03 M7 记账收尾 · 一审 r7（核整改 r6：四条 + 121 行系统清账）

审查日期：2026-11-10。对象：整改 r6 后四件候选。

**本报告未采用「一审 r6 已 PASS」「二审 r3 已定性」「作者台账自证」作为通过依据。** 台账是作者的产物：本轮独立复跑了三类扫描（类 1 暗色呈现、类 2 注入证据、类 3 义务段覆盖），并把二审点名的源码断点、原件义务段、四候选哈希与自哈希、五支回归、守恒指标全部重新实执行/实读。上一轮二审靠独立抽样抓出 3 条漏判，本轮以同等强度复核同型行。

判据 = 项目最高要求（五项原文照抄）：① 功能完整；② 模块化（单文件 ≤ 20 KB）；③ 禁止补丁套补丁；④ 禁止给不存在的东西加判定、校验；⑤ 必须留下良好的修改空间。不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

---

## 1. 候选核对（四件字节＋SHA-256；报告自哈希独立复算）

实读四件字节数并复算 SHA-256（非引用派单声明值）：

| 文件 | 实际字节 | 复算 SHA-256 | 派单声明 | 结果 |
|---|---:|---|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 293628 | `a144b169f4be6cba582a4ef031c35464d771de813109298ea3f85b8e15cf2b6a` | 同 | 字节＋哈希相符 |
| `artifacts/B03/fill.json` | 344879 | `3e293bb1892bc281b5bfbc42309ab713bbb382f89989d0dc7bb7e7b978b12bdd` | 同 | 相符 |
| `artifacts/B03/rule-table.md` | 513954 | `561045174a197530daf6700070893f63bd2fdb1cd0f75db5c009c030483a1e67` | 同 | 相符 |
| `artifacts/B03/fillback-m7-report.md` | 48824 | `d422dc13e380f4e689647395744b47a6f65e5d357fd98892063b4cdef05c5cd0d` | 同 | 相符 |

四件哈希门 **4/4 通过**。

**报告自哈希独立复算**：按声明口径（删末尾空行 → 删末行哈希值行 → 此前正文及空行以 `\n` 连接 → 补一个 `\n`）重建载荷，独立计算 UTF-8 字节与 SHA-256：

```
载荷字节 = 48687
载荷 SHA-256 = 88536547b930f5fd1437e299538d8483bc5b3d383712e13d7f8618bb53cda47e
```

末行声明（`fillback-m7-report.md:280`）＝ `` `88536547…cda47e` · `48687` B ``，主控实测载荷同为 `48687 B / 88536547…cda47e`。三处一致，**自哈希复算通过**（不似 r3 因守卫拒绝而记为未验证）。

形状实读：fill.json `rows` = 196；CSV 物理数据行 = 555；rule-table.md 数据行 = 196（物理 239 行）；`BATCH_PLAN.json` 顶层 `assignments` 中 `batch=="B03"` = 196。

---

## 2. A：四条是否改净（逐项核法／实读证据／判定）

### A1（M7S3-E01）rule-table 必须等于导出器产物 — **改净**

**核法**：① 在隔离沙箱 `C:/Users/24964/r7_sandbox/`（拷贝 `BATCH_PLAN.json`、`rules.jsonl`、`fill.json`、`export-batch-table.mjs`）实跑**真实** `node tools/export-batch-table.mjs B03`，绝不触碰候选；② 全 196 行按 `<br>`→`\n`、`\|`→`|` 还原后逐列比对 `[6]==loc`、`[8]==ev`、`[9]==status`；③ 二审点名七格给改前/改后。

**实读证据**：
- ① 导出器 stdout：`B03：196 条，已判定 196，未判定 0 → artifacts/B03/rule-table.md`。`cmp -s` 沙箱产物 vs 候选 → `BYTE_IDENTICAL=YES`，两件 SHA-256 均 = `56104517…a1e67`；候选在导出器运行后重新哈希未变。**候选即导出器产物。**
- ② 全 196 行：`[6]!=loc : 0`、`[8]!=ev : 0`、`[9]!=stat: 0`（`r7_core.out:2-4`）。七格 `cur==fill -> True ×7`。
- ③ 七格改前/改后（改前据 `fillback-m7-second-review-r3.md:226-238` 定位表与实读；改后＝当前候选）：

| seq | 字段 | 改前（二审 r3 候选） | 改后（当前候选，= fill 逐字） |
|---|---|---|---|
| 473 | [6] | table 旧值含「008 迁移」占位，fill 已写 `008_attribution_columns.sql` 实证链 → 不等 | `已交付（局部）：src/server/main.js 的 createAttributionRoutes({ review, ai, societies }) 装配 → 端点 #2/#4（routes.js:30/:43）→ review.js:185 → ownership.js:11 applyOwnerDecision（唯一写入口）→ …` |
| 482 | [6] | 同上（旧占位／008 迁移 vs 实证链）→ 不等 | `端点 #4（routes.js:43）→ review.js:232-242 source_link relink 分支（:235 correctPid 必填不自动填、:240 解除旧链 setYid:null、:241 建新链）→ ownership.applyOwnerDecision；原 Y 保留＝008_attribution_columns.sql:5 yid 列…` |
| 486 | [6] | 同上 → 不等 | `已交付（局部）：端点 #4 → review.js:249-261 source_link dispute/restore 分支（:253 dispute 置 p_link_state=disputed、:260 restore 受 495 闸门）→ …` |
| 492 | [6] | 同上 → 不等 | `UI 切换即提交（ReviewItem.vue:246 verdict 变更即 POST）→ 端点 #4（routes.js:43 applyDecision）；撤销＝端点 #5 → review.js:341 undoDecision（before 快照真实恢复、:345-347 not_undoable 真实反馈）；审核日志＝review_decision 表…` |
| 191 | [8] | table 写「§6.1 (b)」，fill 写「§6.1 条件 (b)」→ 不等 | `G_CURRENT_EFFECTIVE_CLEAN.json:1241（index=191）choice=E07=B` ＋ M5 回填四义务段（现与 fill 逐字一致） |
| 195 | [8] | 同上 → 不等 | `G_CURRENT_EFFECTIVE_CLEAN.json:1265（index=195）choice=E11=B；D016=B 见 …；D017 见 …；跨批引用登记 …` |
| 491 | [8] | 同类不等 | `G_CURRENT_EFFECTIVE_CLEAN.json:4446（index=491）choice=B / AI_ONLY_ANALYSIS_PROPOSAL__HUMAN_CONFIRM_BEFORE_WRITE，rule 4 段；M4 回填 … ai_proposal 表 008_attribution_columns.sql＋ai_gate evidence 条目…` |

补充旁证：`git show HEAD:artifacts/B03/rule-table.md` 中 473/482/486/492 的 [6] 仍是「—（无代码；将来落 B03/M02 …）」占位，佐证 r3 候选的 rule-table 是**未随 fill 重生成的陈旧导出物**；git HEAD 是更早提交基线、非 r3 候选本身，故改前值以 r3 报告实读为准，git HEAD 仅作旁证。修法（重跑机械导出器，禁止手改）落回 `tools/export-batch-table.mjs:64` 唯一权威，未手改任一格。

**判定**：A1 三小项全部满足，E01 关闭。

### A2（M7S3-E02）G-CAND-14（seq 10） — **改净**

**核法**：核三账状态/depends；实读 loc/ev 全文；回 `SourceManagerModal.vue:195-218`、`identity/routes.js:43-51` 与 `SearchCandidates.vue:35`；比对 seq 505 口径。

**实读证据**：
- ① 三账状态：`fill.json` seq10 `未实现`、`depends=None`；`rule-table` seq10 `[9]=未实现`；CSV `G-CAND-14` @L11 `未实现`（`r7_core.out:32,75`）。`depends:['B02']` 已删。
- ② 不可达链表述已删：loc 末句「整改 r6：原 loc『已交付：单次输入 → 核验 → 候选 → 人工确认入库』的不可达链表述删除」；ev 末段「原 M5 回填③『单次输入链已生产运行』的整链表述随之作废」。四候选中该类旧表述不再作为有效结论。
- ③ 真实可达但不等价的人工入库链如实登记：loc「人工入库另由 `SourceManagerModal.vue:195-218 add` → `POST /api/accounts`（`routes.js:43-51` writeBinding manual）真实承载，但该链不经识别候选」；ev「SourceManagerModal 人工绑定链…真实可达但只承载『人工入库』，不承载『识别候选 → 确认』」。实读 `SourceManagerModal.vue:195-218` 的 `add()` 确实只 `POST /api/accounts` 带 `artistId/platform/accountUid/displayName`，`identity/routes.js:43-51` 确为 `writeBinding(..., origin:'manual')`；`ArtistPanel.vue:367-389` 的 `/api/identify` 只提交 `{ url }`，`identify.js:84-85` 无 artistId 不产 `candidateId`，`SearchCandidates.vue:35` 需 `candidateId` 才显确认按钮——该链**真实可达但不补齐「识别候选→确认」段**，登记属实。
- ④ 方向：本批内部缺段 → `未实现`（§6.1(c) 不成立），与 seq 505（`G-CAND-526`，同因「真实 UI 到人工确认」不可达、`depends` 删除、同判 `未实现`、同披露 `source-manager.spec.js:135-158` 注入只证组件消费）口径一致；seq 474 亦 `未实现`。

**判定**：A2 四小项全部满足，E02 关闭。

### A3（M7S3-E03）G-CAND-128（seq 121）+ 引用行 1006 — **改净**

**核法**：核三账/depends；实读 loc/ev 全文与引用行同步；全 4 候选扫「已交付+暗色」残留；比对 seq 120/122 口径。

**实读证据**：
- ① 三账：seq121 `未实现`/`depends=None`（`r7_core.out:36`）；引用行 1006 `未实现`/`depends=None`（`:47`）；CSV `G-CAND-128` @L122 `未实现`（`:78`）；`rt[9]=未实现` 两行齐。
- ② 单一表示：seq121 loc 写「…缺段属本批内部义务」，并注「**细节与同型登记见 seq 120**」；ev 写「暗色适配缺段（原件 :786）属本批内部义务（**与 seq 120 同型登记，不另立细节**）」；引用行 1006 loc「同 seq 121 的暗色适配缺段（本批内部义务，随锚行改判；与 seq 120 同型登记）」。锚行/引用行不重复铺陈暗色细节。
- ③ 与 seq 120/122 口径一致：三者均 `未实现`/`depends=None`，均把「暗色呈现缺段」判为本批内部义务；引用行 1005/1007 亦随锚行 `未实现`。实读 `ArtistPanel.vue:270-280` 恒绑 `C.light.*` 与 `RS.exceptionBackgroundLight`/`RS.scanningBackgroundLight`，无暗色消费方，与账一致。
- ④ 残留扫描：对四件候选全文正则 `已交付[^。；\n]{0,12}(暗色|深色|黑暗)|…` → **CSV 0 / fill 0 / rule-table 0 / report 0 命中**（`r7_last.out:40-43`）。无「已交付暗色」表述。

**判定**：A3 四小项全部满足，E03 关闭。

### A4（M7S3-E04）G-CAND-497（seq 476）与互斥补刀 G-CAND-498（seq 477） — **改净**

**核法**：核两行三账/depends；**自己读** `societies.js:55-75` 与 `repository.js:328-364` 确认 leave 分支 evidence 无持久化路径；回 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 核 G498 义务②是否确与 G497 同缺段。

**实读证据**：
- ① 两行均改判并写明断点：seq476、seq477 三账均 `未实现`/`depends=None`（`r7_core.out:40,43`；CSV @L477/L478 `未实现`，`:81,84`）。seq476 loc「societies.js:66-72 leave 分支只调 `repo.setRelationEnded(active.id, startedAt)`，evidence 参数（:59 必填）在退出时无任何持久化路径；`repository.js:363-364` setRelationEnded 只改 status/ended_at 两列」；seq477 loc 同写 `societies.js:66-72`＋`repository.js:363-364`「与 seq 476 同一缺段」。
- ② 改判依据**独立成立**：实读 `societies.js:55-75` —— `createRelation` 在 `:59 requireEvidence(evidence)`；`join/rejoin`（:62-65）调 `repo.addSocietyRelation({... evidence ...})`；`leave`（:66-72）只 `repo.setRelationEnded(active.id, startedAt)`，**evidence 不再传入任何写路径**。实读 `repository.js:328-338`（addSocietyRelation 把 `JSON.stringify(evidence)` 写入 `society_relation.evidence`）与 `:363-364`（`setRelationEnded` 仅 `UPDATE ... SET status='ended', ended_at=?`，不含 evidence 列）。退出半边确无证据持久化路径；`societies.test.js:65/:89`、`reception.test.js:96` 共用同一份 join 证据，未验退出证据留存。断点成立。
- ③ 477 的互斥口径确属同一缺段、非扩大化：回原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4308-4311`，G-CAND-498（seq477）义务②逐字含「『曾经成员』…是成员关系的历史状态…**该历史必须按G497保留**，不因本条简化顶层类别而丢失。时间未知不得虚构加入/退出日期」；而 G497（:4300）义务段逐字要求「必须保留**有证据的历史变化**，包括证据能够证明的**加入与退出事实**…没有可信时间则明确未知，不补造日期」。G498 义务②明确把「已退出」历史的保留挂靠 G497，二者共享同一「退出 evidence 无持久化路径 →『确证的已退出』不能成立」断点。477 的两类枚举与 active/ended 状态位半边仍判真实交付（`societies.test.js:102`），改判只落义务②退出半边。互斥口径成立。
- ④ 两行 `depends`：均 `None`——`未实现` 不挂他批依赖点，符合规则；跨批事实（477→G216/B04）仍在行内可查。

**判定**：A4 四小项全部满足，E04 关闭。

---

## 3. B：清账是否覆盖全表、口径互斥（本轮重点）

### B1 台账完整性 — **通过**

独立正则解析 `fillback-m7-remediation-r6.md` §二 表格（`| seq | ID | 改前状态 | 命中类别 | 改后状态 | 一句依据 |`）：`ledger data rows = 121`；`seq dup = []`；`rows with empty 依据 = []`；`BATCH_PLAN B03 assignments = 196`、`unique G ids = 121`；`ledger unique ids = 121 == BATCH_PLAN uniq -> True`；双向集合差 `ids in ledger not in plan = []`、`ids in plan not in ledger = []`（`r7_core.out:95-100`）。121 行逐行有一句依据，无空话、无重复、无缺漏，与 121 个唯一 G id 对齐。

### B2 独立复跑三类扫描 — **通过**（以下为我本轮自己扫描的输出/命中清单，非作者台账转述）

**类 1（暗色呈现）：全 196 行原文扫 `暗色|深色|黑暗|明暗|亮暗|深浅` → 命中 12 行**（`r7_scan.out:6-43`），逐条核呈现面是否有真暗色消费方：

| seq | id | 账上状态 | 命中词 | 呈现面独立核查 | 判定 |
|---|---|---|---|---|---|
| 120 | G-CAND-127 | 未实现 | 深色 | `ArtistPanel.vue:270-280` 恒绑 Light，无暗色键消费方 | 与账一致 |
| 121 | G-CAND-128 | 未实现 | 黑暗 | 同 seq120（本轮改判） | 与账一致 |
| 122 | G-CAND-129 | 未实现 | 暗色/深色 | `FastScroll.vue:76-77` 恒绑 `FS.thumb.light`，无暗色消费方 | 与账一致 |
| 123 | G-CAND-130 | 待依赖 | 深色 | 原文为「深色主题和原 P/Y/D…**不受影响**」保留性交叉引用，非独立暗色呈现义务；`depends=['B04']` 指向 S04 任务目标 | 与账一致（r3 B6 亦清） |
| 174 | G-CAND-182 | 已实现 | 亮暗 | `SourceButtons.vue` 有真消费方，见下 | 与账一致 |
| 180 | G-CAND-188 | 已实现 | 暗色/深色 | 同上 | 与账一致 |
| 183 | G-CAND-191 | 已实现 | 深色 | 同上 | 与账一致 |
| 493 | G-CAND-514 | 已实现 | 暗色 | `ReviewWorkbench.vue:255-339`、`ReviewItem.vue:329-375`、`AccountPanel.vue:142-256` 有实际 `.theme--dark` 样式；`theme.js:27-30` 装配 dark 主题；`review-workbench.spec.js:320-332` 实切 Vuetify dark | 与账一致 |
| 505 | G-CAND-526 | 未实现 | 明暗 | 「通用明暗主题可读性」为复用既有规范，非本行独立暗色义务；本行 `未实现` 另因识别链断点 | 与账一致 |
| 511 | G-CAND-532 | 待依赖 | 深浅 | 「边框与深浅主题保持可读」为中性轮廓通用约束，非「已交付暗色」；`depends=['B05']` | 与账一致 |
| 1024 | F17-…V06 | 已实现 | 暗色 | 引用记录，跟随锚行 180，明写「不另判」；原文 `effective_status: LOCKED_REQUIREMENT_ONLY_NOT_IMPLEMENTED` 为源登记状态非账上判定 | 与账一致 |
| 1027 | F17-…V10 | 已实现 | 深色 | 引用记录，跟随锚行 183 | 与账一致 |

真暗色消费方独立实读：`SourceButtons.vue:4`（`:class="{'source-buttons--dark': dark}"`）、`:41`（`@click="dark = !dark"` 真开关）、`:43`（暗/亮主题文案）、`:191-193`（`btnBackground` 取 `AB.dark.faultBackground`/`AB.dark.identityBackground`）、`:246-248/:281-283`（`.source-buttons--dark` CSS 消费 `--sb-dark-bg`/`--sb-dark-text`）。这组构件与 G127/128/129 的「只有 token 定义、无呈现面消费方」形成明确分界。**类 1 我未扫出与台账不一致的漏判行**：G182/188/191 有真消费方故 `已实现` 成立，G127/128/129 无消费方故 `未实现` 成立，同型行未被只改一行放过。

**类 2（注入证据）：全 `已实现` 行（91 行，rule-table 196 行子集）扫 `spec.js|e2e|注入|fixture|page.route|route.fulfill|route.abort|inject` → 命中 27 行**（`r7_scan.out:45-101`）。我另用内容检索全仓枚举 `page.route`  injecting 点（11 处，非 `git grep`）：

| 位置 | 类型 | 是否伪造成功链 |
|---|---|---|
| `source-manager.spec.js:155-158` | `route.fulfill` 注入 `/api/identify` 带 `candidateId:42` | 注入成功响应；但同测试 `:191-198` 实际验证**确认失败路径**（本环境无该候选 → `确认(未生效\|失败)`），仅证组件消费能力 |
| `source-manager.spec.js:208-210` | 注入 `outcome=uncertain/unreachable` | 失败/不确定注入，非成功链 |
| `fixtures/m5-env.js:63-75` `seamPanel` | `route.fetch`＋`Object.assign` 改真实响应行 | 源码注释明写「读取面接缝注入：只改真实响应里的行，不新增行、不改账号集合」＝跨批数据接缝（r3 B6 已清） |
| `review-workbench.spec.js:305-308` / `:357-360` | `route.fetch()` 后 `fulfill` 坏响应体 | 请求真实送达服务端、响应不可解析 → 断言「结果未知」，非成功链 |
| `review-workbench.spec.js:286`、`platform-connection.spec.js:23/:40/:41`、`account-buttons-interaction.spec.js:111`、`panel-shell.spec.js:191` | `route.abort(...)` | 断网/失败注入 |

27 命中行逐条核：seq154（单测名含「注入延迟写入」，且 ev 明记「待 Grill 项」）、seq162/174-183（`account-buttons-*.spec.js` 真实 UI 断言）、seq193（e2e 反例 0 命中）、seq491/492/493（`review-workbench.spec.js` 真实 UI、`route` 仅坏响应/失败）、seq1009/1010/1019-1027（引用记录，随锚行 e2e 用例）——**均不以注入成功响应冒充真实 UI 可达链**。我另对全部 91 个 `已实现` 行的 loc+ev 扫 `/api/identify|candidateId|识别候选|SearchCandidates` → **0 命中**；含「人工确认」的 7 行（58/143/187/489/537/547/549）均为跨批引用或他域文案，非 G14/G526 的断裂链（`r7_last.out:22-37`）。seq 474/484/486 均 `未实现`、seq 505/10 `未实现`（`:16-21`）。**类 2 我未扫出与台账不一致的漏判行。**

**类 3（义务段 vs 证据覆盖）：全 `已实现` 行原文扫 `历史|证据|时间|不补造|保留|有证据|不可变` → 命中 53 行**（`r7_scan.out:103-263`）。重点核「保留有证据的历史/证据/时间不补造」类：
- seq26（G31）：3 义务段全覆，含甲段「悬停不显示改名时间/证据」（`grep 改名时间|renamedAt|nameChangedAt` 0 命中，仅注释）。
- seq492（G513）：原文【保存/撤销审计】要求「操作者、目标、原/新结论、时间、证据与处理结果」。独立实读 `008_attribution_columns.sql:16-23`：`review_decision` 具 `verdict`/`payload`/`before`/`supersedes`/`status`/`at`；`decisions.test.js:218-224` 逐字断言「审计字段：操作者、目标、原/新结论、时间在 decision 行」（`payload.operator='local'`、`decision.at`、`before` 快照）；`review_item.evidence`（:13）append-only。**义务段有真实覆盖，无 G497 式断点。**
- seq497（G518）：`repair-flow.test.js:88-100` 断言受理/批准 0 文件操作、`:102-128` 断言目标冲突回滚、按批准清单执行、回执 append-only；义务「批准前不得移动/覆盖/重命名/删除」有真实覆盖。
- seq154（G161）：ev 明记「正文列出的持久一致性边界为原件自述待 Grill 项」，未把待决段判已交付；seq147（G154）明记「只记录需求，不实施调度器」为写作状态注记，不豁免亦不阻断，生产链 `probe-plan.js:18` 真交付 30/60/120 换算。
- seq472/475/481/482/483/485/487/488/490/491/494/495/496/498：证据门（`societies.js:10-13 requireEvidence`）、append-only 证据列、`before` 快照、`ai_gate evidence` 均在 ev 与对应 `decisions.test.js`/`review.test.js`/`ai-gate.test.js` 落点；seq546/569/578（GM 历史/下载历史保留）引 `repository.test.js`/`presence.test.js`/`path-config.test.js` 命名用例。
- 唯一「有证据的历史/时间不补造」类断点即 G497/G498 退出半边，本轮已由 A4 改判 `未实现`；其余 53 命中行我未发现同型未闭合段。**类 3 我未扫出与台账不一致的漏判行。**

三类扫描结论：**我的独立命中清单与作者台账一致，未发现 r3 式同型漏判行**（这是 r3 抓出 3 条漏判的同一方法，本轮以全 196/91 行而非抽样覆盖）。

### B3 口径互斥 — **通过**

- 锚行/引用行：120↔1005、121↔1006、122↔1007 均同状态 `未实现`、同缺段，引用行明写「不另立第二套实现／不另立细节」，无相反结论。
- 同型行：G127/128/129 三行同判 `未实现`、同因暗色呈现缺段；G182/188/191/514 因有真暗色消费方判 `已实现`，与前者可区分、不矛盾。
- 互斥补刀：476↔477 同判 `未实现`、共享同一「退出 evidence 无持久化」断点，477 义务②逐字挂靠 G497（原件 :4311），不另立相反结论、不扩大化。
- 10↔505↔474 同判 `未实现`、同因「真实 UI → 人工确认」不可达，同引注入测试局限。
- 123/511（`待依赖`）为保留性/通用约束，未声称「已交付暗色」，不与 120/121/122 冲突。
- 引用记录 1024/1027 原文含 `LOCKED_REQUIREMENT_ONLY_NOT_IMPLEMENTED` 源登记元数据，账上 `已实现` 随锚行且明写「不另判」，属源状态而非判定，不构成相反结论（见 §6 观察项 O1）。

---

## 4. C：有没有误伤（计数与回归贴原始末行）

**C1 改动范围** — 独立解析整改 r6 §二 台账 121 行（`r7_final.out:74-84`）：`状态 changed = 4`、`unchanged = 117`；四行恰为 `10 待依赖→未实现（改判）`、`121 待依赖→未实现（改判）`、`476 已实现→未实现（改判）`、`477 已实现→未实现（改判）`，与派单「只动 4 个唯一 G 行（10/121/476/477）」一致；引用行 1006 属 fill 196 记录级同步（`r7_scan.out:280`），对应 CSV 行同步。改前分布 `{'待依赖':23,'已实现':63,'未实现':35}`＝我上一轮 r6 报告基线 `63/23/35`；改后 `{'待依赖':21,'已实现':61,'未实现':35+4=39}`＝`61/21/39`。"整改 r6"/"撤销" 标记在 CSV 命中 13 行（含历史 r5 遗留标记行，如 120/122/505/494/507 等），但其状态改前/改后未变，非本轮新增改动。**117 行状态零变化，方向相符。**

**C2 三账原值** — `THREE-LEDGER RAW STATUS MISMATCH = 0`（`r7_core.out:106`），B03 121 行 CSV↔fill↔rule-table 状态原值逐行相等、未剥后缀。

**C3 计数**（`r7_core.out:103-107`）：
```
fill 196 dist = {'待依赖': 36, '未实现': 69, '已实现': 91}
depends nonempty = 36  待依赖 = 36  -> MATCH
B03 121 CSV dist = {'待依赖': 21, '已实现': 61, '未实现': 39}
THREE-LEDGER RAW STATUS MISMATCH = 0
待依赖 rows without @Bxx in CSV = []
```
`91/36/69`＝派单；`61/21/39`＝派单；`36=36`；每行 `@Bxx` 行内可查。

**C4 非 B03 行零改动** — SUP/REQ 19 行快照（`r7_core.out:110-129`）：`SUP-06 已实现/已验收`、`SUP-11 未实现`、`SUP-13 未实现`、`REQ-D019-2/3 已实现/已验收`，其余 14 行 `未设计/未实现/未验收` 占位——与我 r6 报告（`:97`）及 r3 报告（`:135`）登记的改前值一致。B02 22 行、B04—B11 占位（CSV 全表 407 行 `未设计/未实现/未验收`）、19 行 SUP/REQ 状态未变；未发现非 B03 状态被统一改写。

**C5 守恒**（PowerShell 实跑）：
```
git status --short -- src/ tests/ 行数 = 96
>20000 B 文件数 = 7   （review.js 28471 / ArtistPanel.vue 26590 / ReviewItem.vue 21050 /
                        review-workbench.spec.js 24699 / decisions.test.js 28223 /
                        refresh.test.js 20060 / port-pool.test.js 25027 = 既有清单，未增）
全树最新 mtime = 2026/11/10 5:59:35  src/web/main.js  （≤ 06:00）
```
七件超限文件的名称与字节与 r3 `:158-166` 基线逐件一致；本单不处理该 7 件拆分任务（派单禁止）。

**C6 回归**（本轮实执行，非引用作者报告；原始末行）：
```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
统计：待依赖 36 / 未实现 69 / 已实现 91
PASS BATCH-TABLE B03
PASS ZERO-READER keys=542
ℹ tests 641
ℹ pass 640
ℹ fail 0
ℹ skipped 1
NODE_EXIT=0
```
四支校验器末行 PASS、`verify-batch-table B03` 统计 `待依赖 36 / 未实现 69 / 已实现 91` 与派单相等；`node --test` 641/640 pass/1 skip/0 fail。

**C7 报告自洽** — 全文 64-hex 串共 5 个（`r7_final.out:87-92`）：`f5f6e327…`（历史，1 次）、`a144b169…`（CSV）、`3e293bb1…`（fill）、`561045174a…`（rule-table）、`88536547…`（自哈希）。上下文实读（`r7_last.out:56-60`）：`fillback-m7-report.md:238` 明标 `f5f6e327…` / `506528 B（改前 507273 B）` 为「**r2b 时点值，r4 后已变，终态见文末权威节**」；文末权威块 `:274-276` 三件终态哈希＋字节与派单表逐字一致，`:280` 自哈希声明与 §1 独立复算一致。无第二组相反的终态数值块，历史块带时点标注且明示让位终态。**无互相矛盾的哈希块。**

---

## 5. D：抽样回原件（≥6 行，排除 10/121/476/477/505/120/122）

固定抽 7 行，覆盖三态；原文均回 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 逐字核（topic 命中行号如下，证明 rule-table 原文列即原件逐字）：

| seq／ID／状态 | 原件行 | 义务段 vs 账上证据 | 判定 |
|---|---|---|---|
| 26／G-CAND-31／已实现 | `:23/:204`（「保留原项目各平台画师已知名/历史别名收集…」） | 3 段：多平台别名多行＋`setCurrentName` 降 former（`repository.js:111-118`）；悬停 `nameTitle`（`ArtistRow.vue:111-115`）；「悬停不显示改名时间/证据、不建专页」grep 0 命中，仅注释 | 已实现覆盖全段 |
| 489／G-CAND-510／已实现 | `:4428`（「人工确认账号归属即直接执行画师级UID绑定」） | 3 段：人工确认即账号级绑定（`review.js:267-283` 经唯一 `writeBinding`）；只绑所核对账号、不自动合并（`:275 unknown_artist` 反例）；继承范围受来源真实性/已撤销限制。`decisions.test.js:191` | 已实现覆盖全段 |
| 492／G-CAND-513／已实现 | `:4459`（「审核结论下拉选择即保存，但必须可可靠撤销及追溯」） | 4 段：选择即存（`ReviewItem.vue:246`）、可靠撤销（`review.js:341` before 快照＋409 反馈）、审计字段（`008:16-23`＋`decisions.test.js:218-224` 实断言操作者/时间/原新结论）、局部后发界限。见 B2 类3 | 已实现覆盖全段 |
| 3／G-CAND-03／待依赖 | `:23`（「画师列表中已核实来源主页的快捷外链」） | §6.1 三条件齐备：(a) P/Y/D 按钮＋`sourceLabels` 已交付；(b) 生产链 `App.vue`→`ArtistPanel.vue:58-69`→`ArtistRow.vue:48`；(c) `@B02` 权威主页 URL＋`@B12` 清单回扫（目标 seq 3/144） | 待依赖成立 |
| 467／G-CAND-488／待依赖 | `:4207`（「F17未来其他来源浮层整体超高时…内部纵向滚动」） | 3 段：限高 `available`＋`overflow-y`、受视口约束不凭空固定 px、滚到底可达末条且滚动只作用浮层；§6.1 (a)(b)(c) 齐：`OtherSourcesPopover.vue:68-94/:134-140`＋`@B04/@B02` | 待依赖成立 |
| 166／G-CAND-174／未实现 | `:1093`（「同账号同类未解决404故障归并为一个主待办…」） | 写入链无生产调用方：`recordTrusted404`（`faults.js:24`）唯一调用在 `probe-runner.js:51`，`createProbeRunner` 仅 `routes.js:12` 构造、无外部生产调用；`routes.js:79` 为只读 `faultsForAccount`。§6.1(b) 不成立 → 未实现，局部纯函数保留 | 未实现成立 |
| 191／G-CAND-199／未实现 | `:1243`（「异常筛选新增提示按新进入列表的画师数量统计」） | 4 义务段计数口径，本批 0 代码/0 生产调用链（`grep 新增N位` 0 命中），计数归 `@B08` 右侧通知区；§6.1(b) 不成立 → 未实现 | 未实现成立 |

7 行 `已实现` 覆盖全部义务段、`待依赖` §6.1 三条件齐备、`未实现` 确无生产调用链，无一条相反事实。另 A4③ 已直接回原件 `:4300/:4308-4311` 核 G497/G498 义务段逐字（见 A4）。

---

## 6. 问题清单

**本轮未发现需计入 FAIL 的问题，`M7R7-E…` 序列为空。** 即：无「原文要求／方案声称／实际」三栏可填的缺陷行。A1—A4 四条、B1—B3 清账、C1—C7 误伤与回归、D 抽样均闭合。

非阻断观察项（不计入 FAIL、不改变本轮判定，供后续统一措辞时参考）：

- **O1**：引用记录 seq1024/1027 的**原文**含 `effective_status=LOCKED_REQUIREMENT_ONLY_NOT_IMPLEMENTED`（源 `UI_CHOICES_EFFECTIVE.json` 登记态），而账上状态 `已实现` 随锚行 180/183。二者对象不同（源登记态 vs 实现态），且两行 ev 明写「同题 G 登记…判据一致；引用记录，不另判」，不构成 B3 相反结论；建议后续在引用行 ev 首句统一加「本行状态随锚行」措辞以消除阅读歧义。
- **O2**：`fillback-m7-report.md:238` 的历史哈希 `f5f6e327…`／字节 `506528 B（改前 507273 B）` 已带 r2b 时点标注且明示「终态见文末权威节」，C7 判为无矛盾；建主干后首轮可统一清理历史块。

---

## 7. 五项自证逐条表态

1. **功能完整**：本单为记账判定复核，不新增/不改功能。以四候选实读＋`BATCH_PLAN` B03 196 条 / 121 唯一 G id 与台账对齐＋196 行三账 `MISMATCH=0`＋`verify-schedule`/`verify-batch-table`/`verify-readers` 计数＋导出器「已判定 196，未判定 0」证明 seq 覆盖不丢、本批 G 行实现位置／实际证据／状态三列无空缺；SUP-11/13 仍 `未实现`、B03 整批未收口如实保持，未以记账或 prove-it 冒充收口。**PASS**。
2. **模块化**：本单只读，未改任何 `src/`、`tests/` 源码；单文件体积机检 `>20000 B = 7` 为 r3 基线同清单、未增未减，本轮不处理该 7 件拆分（派单禁止）。**PASS**。
3. **禁止补丁套补丁**：A1 修法落回 `tools/export-batch-table.mjs` 机械重生成（唯一权威），未手改任一格；A2/A3/A4 改判落回既有 `fill.json`/CSV/rule-table 同一记录，未新建装修补文件、未加覆写/旁路/兼容层；A4 依据为既有 `societies.js`/`repository.js` 实读，非为迁就账目改产品结构。**PASS**。
4. **禁止给不存在的东西加判定、校验**：本轮核的是既有账目判定，未新增无调用方公开面、未对上层已保证不变量重复校验、未写不可达分支；`PASS ZERO-READER keys=542` 实证无零读者键扩散。**PASS**。
5. **必须留下良好的修改空间**：同一缺段在锚行/引用行单一表示（「与 seq 120 同型登记，不另立细节」）、476/477 共享同一断点登记、七格同步差异合并为一个问题；改前/改后仅 4 个唯一 G 行状态变化、117 行零改动，一个小改动不牵涉多处。**PASS**。

功能完整与第 2—5 项并列，五项同时成立；审核 PASS 不以「一审 r6 已 PASS」「二审已定性」「作者台账自证」为依据，全部结论来自本轮独立重跑三类扫描、源码实读、原件逐字回核、哈希复算、守恒与五支回归实执行。

---

FINAL: PASS/0
