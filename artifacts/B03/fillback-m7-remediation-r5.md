# B03 M7 记账收尾 · 整改 r5 报告（回应二审 r2 FINAL: FAIL/3）

日期：2026-11-10 ｜ 执行：作者会话（记账与报告文字修正，零代码改动；未改 `src/`、`tests/`、`ledger/`、`_intake/`、`tools/`、`.git/hooks/`、`package.json`）

判据＝项目最高要求五项（派单原文照抄）；本报告「五项自证」逐条表态。三条问题全部接受、无反驳项；每条在动手前均先按派单要求**自行实读源码/原文复核一遍链路**，复核结果与主控一致（E02/E03 依据见各条）。

## 一、三条逐项处置

### E01 — SUP-13 覆盖计数更正（阻断）

- **依据回读**：`ledger/DECISION_LEDGER.md:119/:140` 五类＝画师勾选集／人工待办与审核历史／抓取任务与历史成果／下载任务与已下载文件／UI 偏好；`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:98-100` 断言的是「勾选集」「人工待办与审核历史」与账号绑定行——账号绑定是五类清单之外的额外快照。正确口径＝「五类中两类（画师勾选集、人工待办与审核历史）可验，另有账号绑定快照一项」。
- **改在哪**：①`artifacts/B03/fillback-m7-report.md` §C 表 SUP-13 行（实现列「…账号绑定行三类快照不变」→「…五类中两类（画师勾选集、人工待办与审核历史）与账号绑定快照一项不变」；结论列「五类中仅三类可验；三类持久域未建」→「五类中两类（画师勾选集、人工待办与审核历史）可验，另有账号绑定快照一项；其余三类持久域未建」）；②同报告 §末汇总 SUP 行（「五类仅三类可验＋重启 UI 断言缺运行证据」→「五类中两类可验＋账号绑定快照一项；重启 UI 断言缺运行证据」）；③CSV SUP-13 行（L550）实现位置列与实际证据列同口径更正；④新增「整改 r5」节登记本轮处置与 r5 终态。
- **改前/改后（CSV L550 两处，其余为整列内子串替换）**：
  - 改前：「…后勾选集、待办/审核历史、账号绑定行三类快照不变＋…」／「…五类中仅三类可验＋结构前提…」
  - 改后：「…后五类中两类（画师勾选集、人工待办与审核历史）与账号绑定快照一项不变＋…」／「…五类中两类（画师勾选集、人工待办与审核历史）可验＋账号绑定快照一项＋结构前提…」
- **状态列**：SUP-13 `未实现` 不变；SUP-11 行零改动（其「五类仅两类」表述本就正确；`git diff` 中 SUP-11 行变化数＝0，见自核块）；SUP-11/13 未实现结论均不变，B03 仍不能收口。

### E02 — G-CAND-526（seq 505）人工确认无可达真实 UI 链路（阻断）

- **改前自核（按派单要求先复核链路，未只凭派单断言照抄）**：
  - 全 `src/web/` 检索 `/api/identify`：唯一 UI 调用方 `ArtistPanel.vue:370`；
  - `ArtistPanel.vue:370-374`：`body: JSON.stringify({ url })`，不带 artistId；
  - `src/server/identity/identify.js:84-85`：artistId 空时 `return { outcome:'ok', candidates:[candidate] }`，candidate 无 candidateId；candidateId 仅 `:97` artistId 分支产出；
  - candidateId 全仓产出点：`binding.js:156-160` `autoAssociate`（弱证据）→ `repository.js:262 addCandidate`，`addCandidate` 全仓唯一调用点 `binding.js:159`；`/api/binding-candidates` 只有 confirm/deny 两个 POST 端点（`routes.js:30/:35`），无 GET 列表入口；
  - `SearchCandidates.vue:35`：`v-if="c.candidateId"` 才渲染「确认绑定」，否则渲染「未产生待确认候选」。
  - 结论：真实 UI 链路无法进入人工确认；e2e `tests/e2e/source-manager.spec.js:135-158` 系注入带 candidateId 的响应，只证明组件能消费。**未发现其他真实入口**，与主控检索一致 → 改判成立。
- **判据方向**：缺「真实 UI 到人工确认」一步属本批内部义务（不是他批交付），按 `ledger/BATCH_PLAN.md` §6.1(c) 只能是 `未实现`——与 495 同型先例（二审 r1 E01 口径）。
- **改在哪/改成什么**：
  - `artifacts/B03/fill.json` seq 505：`status` `已实现`→`未实现`；`loc` 追加改判段（保留已交付组件侧表述，写明全链证据 `ArtistPanel.vue:370-374`／`identify.js:84-85`／`:97`／`binding.js:156-160`／`binding.js:159`／`SearchCandidates.vue:35`）；`ev` 追加「整改 r5(2026-11-10)：撤销已实现——e2e 系注入响应…M5 回填③『继承人工确认』表述作废（组件侧交付仍真实）」。
  - `artifacts/B03/rule-table.md` seq 505 行：`[6]`＝fill loc 逐字、`[8]`＝fill ev 逐字、`[9]`＝`未实现`（`[5]` 原文列、`[7]` 验收计划列一字未动；脚本断言逐字相等）。
  - CSV `G-CAND-526` 行（L506）：实现位置/实际证据/状态三列同步（同口径，另保留「已交付组件侧部分不变」表述）。
- **改前原文（状态列）**：`已实现` → **改后**：`未实现`。

### E03 — G-CAND-127（seq 120）、G-CAND-129（seq 122）漏记本批暗色缺段（阻断）

- **改前自核（原文回读 + 源码实读）**：
  - `G_CURRENT_EFFECTIVE_CLEAN.json:780`（G-CAND-127）：「异常状态的画师整行使用柔和淡红底色（浅色方案样本#FCE8E6，**深色主题使用降低亮度且保持文字对比的同语义红色背景**）；正常『扫描中』整行使用…**柔和浅蓝底色**（浅色方案样本#E8F0FE，**深色主题使用低亮度去饱和蓝色背景**）」；
  - `G_CURRENT_EFFECTIVE_CLEAN.json:792`（G-CAND-129）：「浅色 V5 侧栏背景#E9EEF6、常态滑块#D0D9E6、悬停#A6B7CD；**深色背景#252525、常态#434B55、悬停#697583**」；
  - `ArtistPanel.vue:275-276`：恒绑 `--ap-exception-bg: RS.exceptionBackgroundLight`、`--ap-scanning-bg: RS.scanningBackgroundLight`；
  - `FastScroll.vue:76-77`：恒绑 `--fs-thumb-bg: FS.thumb.light`、`--fs-thumb-hover-bg: FS.thumb.lightHover`；
  - 全 `src/web/` 检索暗色键（`exceptionBackgroundDark|scanningBackgroundDark|thumb.dark|thumbDark`）：仅 `shell/tokens.json:36/:38` 定义，无呈现面消费方。
- **判据方向**：暗色呈现缺段属本批内部义务——B04 下发的是行级任务数据（`entry.tasks`），补不了呈现面对暗色 token 的绑定消费；按 §6.1「待依赖仅用于本批已交付、完整功能仅依赖 @Bxx」，本批自己还缺一段时**不能留在待依赖** → 两行改判 `未实现`（495 先例同型）。127/129 行的 tasks 数据依赖事实（GM-223→seq 629/@B04）仍如实保留在行内，只是不再作为整行状态判定依据。
- **改在哪/改成什么**：
  - `fill.json` seq 120/122：`status` `待依赖`→`未实现`，`depends:["B04"]` 删除；`loc` 把「待依赖 @B04：…」尾句改为「tasks 数据仍归 B04：…」／「LABELS 的状态值仍由行级任务字段下发（数据归 B04）。」并追加改判段（引原文行号与恒绑证据）；`ev` 追加「整改 r5(2026-11-10)：撤销待依赖——暗色底色呈现缺段（原文 :780/:792）属本批内部义务（495 同型先例）…」。
  - `fill.json` seq 1005/1007（引用登记行）：按其自身「构件与状态随锚行同步」既有职责随锚行同步——`status`→`未实现`、`depends` 删除、`loc` 尾句「待依赖 @B04：同 seq 120/122 的产出侧字段。」→「未实现：同 seq 120/122 的暗色主题底色/滑块配色缺段（本批内部义务，随锚行改判）。」、`ev` 追加同步说明。（该镜像关系在 r4 时点已成立，非新增机制；若不同步，fill 内部将出现「主行未实现、引用行待依赖」的自相矛盾，三账等值断言失去良定义。）
  - `rule-table.md` seq 120/122/1005/1007 四行：`[6]/[8]/[9]` 同步（`[5]`/`[7]` 一字未动；脚本断言逐字相等）。
  - CSV L121（G-CAND-127）、L123（G-CAND-129）：实现位置/实际证据/状态三列同步（实现位置列保留「（同 G 行另见 seq 1005/1007 引用登记…）」尾注）。
- **改前原文（状态列）**：两行均 `待依赖` → **改后**：`未实现`。

## 二、自核输出块（实际命令与原始输出摘录）

### 1. 独立复算脚本（26 项断言，全 PASS）

```
PASS A1 fill 键集 196 — 196
PASS A2 状态取值 ⊆ 四值
PASS A3 fill 分布 = 93/39/64 — {"已实现":93,"待依赖":39,"未实现":64,"不涉及":0}
PASS A4 待依赖行数 = depends 非空行数 — dep=39 待依赖=39
PASS A5 待依赖行均有 depends
PASS B1 引用行与主行状态一致
PASS C1 CSV G 行无重复 id
PASS C2 fill 唯一 G-CAND id = 121 — 121
PASS C3 三账状态逐行相等 MISMATCH=0
PASS D1 B03 四态 = 63/23/35 — {"已实现":63,"待依赖":23,"未实现":35,"不涉及":0} 合计=121
PASS E1 seq 120/122/505/1005/1007 status=未实现（5 行，depends 均已删除）
PASS E2 seq120 loc 含暗色原文锚点（:780 + ArtistPanel.vue:275-276）
PASS E3 seq122 loc 含 #434B55/#697583 + FastScroll.vue:76-77
PASS E4 seq505 loc 含链路证据（identify.js:84-85 / binding.js:159 / SearchCandidates.vue:35）
PASS E5 SUP-11 表述未被波及
PASS F1 CSV L121 未实现+含整改依据（G_CURRENT_EFFECTIVE_CLEAN.json:780）
PASS F2 CSV L123 未实现+含 #434B55
PASS F3 CSV L506 未实现+含链路（binding.js:159）
PASS F4 SUP-13 行两处更正（实现位置列+证据列）
PASS F5 SUP-13 行旧措辞清零（「三类快照不变」「五类中仅三类可验」0 命中）
PASS F6 SUP-11 行未动（证据列仍含五类仅两类措辞、状态未实现）
```

改写脚本内置守卫（apply/patch 阶段实跑）：fill 写前后 round-trip 恒等、仅 5 条记录变化（120/122/505/1005/1007）；rule-table 仅 5 行变化（seq 120/122/505/1005/1007）、写后 `[6]==fill.loc`／`[8]==fill.ev` 逐字相等；CSV 仅 4 行变化（L121/123/506/550）、BOM/CRLF 保留、逐行 RFC 解析回读一致。**改前状态断言**：`{"120":"待依赖","122":"待依赖","505":"已实现","1005":"待依赖","1007":"待依赖"}`。

如实登记两处执行期自纠（均由自核断言当场抓出、未污染账面）：①apply 首轮 seq 505 只改了 `ev` 漏加 `loc` 改判段（E4 断言 FAIL）→ 补丁脚本补齐 loc 并同步 rule-table seq 505 行，写后逐字断言 PASS；②复算脚本两处期望口径写错（fill 未实现期望 63 应为 64：59+5；SUP-11 断言列过严——其实现位置列本就不含「五类仅两类」短语）→ 修正的是**断言**而非数据。另 apply 脚本一处「列数 12」期望本身写错（`slice(1,-1)` 后应为 10 列），无数据影响（写后逐字断言 R4/R5/R6 全过）。

### 2. 四支校验器 + node --test + 体积 + 守恒

```
node tools/verify-batch-plan.mjs        → 末行 PASS V1–V7
node tools/verify-schedule.mjs          → 末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03   → PASS T7 fill 行对齐 / 统计：待依赖 39 / 已实现 93 / 未实现 64 / PASS BATCH-TABLE B03
node tools/verify-readers.mjs           → 末行 PASS ZERO-READER keys=542
node --test                             → tests 641 / suites 0 / pass 640 / fail 0 / skipped 1（既有跳过）/ todo 0
find src tests -type f -size +20000c | wc -l → 7
  28471 src/server/attribution/review.js   26590 src/web/artist-panel/ArtistPanel.vue
  21050 src/web/review/ReviewItem.vue      24699 tests/e2e/review-workbench.spec.js
  28223 tests/integration/attribution/decisions.test.js
  20060 tests/integration/platform/refresh.test.js
  25027 tests/unit/platform/port-pool.test.js
git status --short -- src/ tests/ | wc -l → 96（32 M + 64 ??，与开工前一致）
find src tests -type f -newermt "2026-11-10 06:00:01" | wc -l → 0（mtime 无一晚于 06:00，零代码改动守恒）
git diff -- CSV | grep -cE '^[-+]SUP-11' → 0（SUP-11 行零改动实证）
```

### 3. 四态计数改前 → 改后与差值

- **B03 G 行（唯一 id 121）**：已实现 64 / 待依赖 25 / 未实现 32 → **63 / 23 / 35**（已实现 −1＝526；待依赖 −2＝127/129；未实现 +3＝526/127/129）。**变动恰 3 行，其余 118 行未动**（独立复算逐 id 断言）。
- **fill 全 196 行**：已实现 94 / 待依赖 43 / 未实现 59 → **93 / 39 / 64**（记录级变动 5 条：seq 505 一条 + seq 120/122 主行两条 + seq 1005/1007 引用行两条随锚行同步；引用行同步理由见 E03）。
- **depends 非空行数**：43 → 39（−4，与待依赖行数恒等关系保持：39=39）。

## 三、四件候选终态字节与 SHA-256

（终态值同时登记于 `fillback-m7-report.md` 文末「本轮终态候选哈希（权威·单处表示）」节，两处一致。）

- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：`a81e060050b2922dd0c6d23659ee02dd3a63cbe16e1279b0688edb1777e1db0d` · 285797 B
- `artifacts/B03/fill.json`：`bf3d779935921576d4ec47b9ba8c40f4d1355fa33d47d8ee55d37ba6004bef2b` · 340827 B
- `artifacts/B03/rule-table.md`：`0cd36de70de0a33c631819e1f4a0b4851ce3cf7c59d49f20c139e48a4b71e121` · 509640 B
- `artifacts/B03/fillback-m7-report.md`（自哈希口径：全文删除末尾空行与末行哈希值行后，`\n` 连接、末尾补一个 `\n`，对所得字节串求 sha256 与字节数）：载荷 `45101` B · `ad1b2c8f53b90d046f81377e0136696e7bb897ee8aa2e21870288f66fa927b14`（写回后复算闭环断言 SELF-HASH-OK；文件总字节 45238 含被剔除的末行与结尾换行）。

## 四、五项自证

1. **功能完整**：三条二审问题全部改净——E01 计数口径在报告与 CSV 两处载体更正；E02/E03 改判各有可回查依据（全仓 grep 命中数与 `文件:行号` 实读），未发现其他真实入口后才落笔；三账 121 个唯一 G id 状态逐行相等 `MISMATCH=0`，勾选表 SUP-13 行同步更正。B03 仍不能收口（SUP-11/13 未实现如旧），未以任何形式放宽。
2. **模块化**：零代码改动（`git status -- src/ tests/` 96 行不变、mtime 守恒、size count=7 不变），依赖方向不变；fill 删除两处 `depends` 与改判一致（未实现无他批依赖点），引用行 1005/1007 的同步是其既有「随锚行」职责，不产生新耦合。
3. **禁止补丁套补丁**：改判文字落回三本账既有字段（CSV 三列、fill 三字段、rule-table 三列），未新建旁路文件装修补（四个临时脚本实跑后已删除，产物只在四件既有文件）；同一状态事实仍单处权威（fill）+ 两处逐字镜像（rule-table/CSV），无第三种表述。
4. **禁止给不存在的东西加判定、校验**：E02 在全仓 grep 确认 `addCandidate` 唯一调用点、无 GET 列表入口、UI 唯一调用方只发 `{ url }` 之后才改判，未给「可能存在的入口」留假设；E03 以「呈现面 0 消费方」为据如实记未实现，未把 tokens 定义冒充消费。
5. **必须留下良好的修改空间**：改动严格限于派单列出的四件文件与目标行/记录（脚本守卫断言：fill 仅 5 记录、rule-table 仅 5 行、CSV 仅 4 行）；127/129 的 tasks 数据依赖事实保留行内（B04 落地后只需把该缺段闭合再按 §6.1 重核，无需重建行）；SUP-11 行与 118 个未涉 G 行零触碰（diff 实证）。

## FINAL

FINAL: 3/3 已改，自核全通过
