FIRST_REVIEW_PASS

## 一、身份与对象（commit、文件、改动量）

- **commit**：`fe85da8 G3 新建主干：根提交（R275 新工程 B03 收口态）`；`git rev-list --parents -n 1 HEAD` → `fe85da84aeada7ab2cfcadd7198a8d96bfd6c5ef`（无父，根提交）。当前分支 `main`；`archive/pre-trunk` → `aaf9a3b762e199619dba238e039ed76bc0e56f9d`；`git tag -l` 含 `g3-trunk-2026-11-08`、`m02-2026-11-06`、`m03-2026-11-07`、`pre-redo-2026-11-03`、`pre-trunk-2026-11-08`（后者仅确认存在，未读其内容）。
- **文件 / 改动量**：`git diff --name-only` → `artifacts/B03/fill.json`（唯一）；`git diff --numstat` → `2	1	artifacts/B03/fill.json`；`git diff` 显示仅「前一 note 行尾补逗号」+「notes 数组末尾 +1 条」。notes 18→19。
- **深度复核（node -e 自跑原文）**：
  `keys batch,rows,notes` / `top_keys_eq true` / `batch_eq true batch "B03"` / `rows_type object isArray false key_count_base 196 key_count_cur 196` / `rows_same_key_order true` / `rows_changed_keys 0` / `notes_len 18 19` / `notes_changed_indices 0` / `deep_eq_after_drop true` / `extra_note_index18_chars 546`。
- **必跑命令末行原文（7 条，逐条亲自跑）**：
```
git status --porcelain                  →  M artifacts/B03/fill.json
git diff --numstat                      →  2	1	artifacts/B03/fill.json
git log --oneline -1                    →  fe85da8 G3 新建主干：根提交（R275 新工程 B03 收口态）
node tools/verify-batch-table.mjs B03   →  PASS BATCH-TABLE B03
node tools/verify-schedule.mjs          →  PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-readers.mjs           →  PASS ZERO-READER keys=308
node tools/verify-batch-plan.mjs        →  PASS V1–V7
```
结束前复跑 `git status --porcelain` 与首轮逐字一致（详见四、N-07）。

## 二、四条逐条结论

**1. 格式与位置 —— PASS（成立）**

`ledger/BATCH_PLAN.md:216-217` 原文：
> 登记格式固定三列：**源 `seq`｜目标 `seq`｜最终验收证据所在批**（判「已收口」时应指向该批 `artifacts/<批次>/` 的具体文件），
> 使「引用是否真的被验过」可被机械追到行。

`ledger/SCHEDULE.md:38-40` 原文：
> 3. **已登记移交**：该条已在 `BATCH_PLAN.md` §6 规定的三列格式下，登记于本批 `fill.json` 的 notes 或各行 ev（写明验收批次）
>    （登记里有验收 seq 的一并写明；只写到批次也算，以登记原文为准）；本批实现并自验该条中**未**登记移交的部分，
>    移交部分只核「登记在、不判不涉及、不重复实现」，不要求本批取得后置证据。

新增 note（`git diff` 原文，节选三列）：
> 移交登记（SCHEDULE.md §2 A-3 三列格式：源 seq｜目标 seq｜最终验收证据所在批）：（1）144（G-CAND-151「左键打开该账号真正的原平台主页」）｜158（G-CAND-165 平台主页/稳定标识细则）｜B02（平台主页路径核实与真实平台主页接缝落地；账号记录现无 profile_url/homepage 列，权威主页字段落点与写入时机归 B02）……（2）184（G-CAND-192「详细记录继续右键进入既有 F13 处理入口」）｜184（接收里程碑 M4：审核工作台宿主与入口路由）｜B03（M4 施工收口时随 B03 证据落验收）……

node 复核 `notes_len 18 19` + `notes_changed_indices 0` + `deep_eq_after_drop true`：新增条目确为 `notes[18]`，落在本批 `fill.json` 的 `notes`。两条登记各按「源 seq｜目标 seq｜验收批」三列书写，符合 216 行定义与 38 行登记面要求。

**2. 事实一致 —— PASS（成立）**

`m03-plan.8419ba14.md:5730-5751` 原文（亲自读）：
> ### 6.4 移交登记表（格式 = BATCH_PLAN.md §6 跨批引用三列：源 seq｜目标 seq｜最终验收证据所在批）
> #### 6.4-1 裁定一：seq 144 左键真实主页 → 平台主页路径核实（B02）
> | 144（G-CAND-151「左键打开该账号真正的原平台主页」；…） | 158（G-CAND-165 末句自述「…判定细则尚PENDING」；…G162—G165 行「平台实际UID、主页路径、官方跳转、限流/会话取证——待验证事实」） | B02（平台主页路径核实 + 真实平台 baseUrl/sessions/主页接缝落地；账号记录现无 profile_url/homepage 列——`001_identity.sql`，权威主页字段落点与写入时机由 B02 裁定） |
> 移交时点现状（r6 已完成部分）：UI 停止伪造（无 href、不渲染为链接、title 提示「主页地址待平台核实」、
> 无 /profile/ 伪造 URL，§2.1）；seq 144 其余判据（单账号粒度、右键两项枚举、正常恢复原色、操作前后快照）
> 在册已验（§5.3）。**本移交不写成「已实现」；左键主页验收随 B02 平台主页路径核实闭环。**
> #### 6.4-2 裁定二：seq 184 详细记录进 F13 → 批内移交 M4（B03 审核工作台）
> | 184（G-CAND-192「详细记录继续右键进入既有 F13 处理入口」） | 184（接收里程碑 M4：审核工作台宿主 ReviewWorkbench + 入口路由 `#/review/:itemId?`，construction-plan §6.3/§8；F13 深链注册归 B08） | B03（M4 里程碑施工收口时随 B03 证据落验收，验收 seq 184） |
> 移交时点现状（r6 已完成部分）：不提前建 F13 宿主；M3 保留面在册已验——悬停提示三要素、原因不编造、
> 入口真实可点、入口携带同一故障对象标识（sharedIssueId，query.js issue 投影 → data-issue）、点击后诚实提示
> 「处理入口随审核工作台（M4）提供」、不冒充已进 F13（…）。**本移交不写成「已实现」…**

逐项对照：移交对象（144→158/B02、184→184-M4/B03）、现状四项/六项、未移交部分边界、「该移交部分不写成已实现」全部对应。`SCHEDULE.md:42-44` 原文「登记没指向本批的断言仍归源批自验，不得因「已登记移交」整条豁免」—— note 明写「本批只实现并自验未移交部分（单账号粒度标色、右键仅「正常」「停用」两项、正常恢复原色、操作前后快照）」与「本批只验悬停提示三要素、原因不编造、入口真实可点、携带同一故障对象标识、点击诚实提示…」，未把左键真实主页 / 进 F13 写成已验、未判不涉及、未整条豁免。

「单账号粒度标色」的「标色」核到 `fill.json` rows[144].plan(1)：「其对应来源按钮单独标色，不染同画师其他账号——单账号粒度断言」，非新造范围。结论：实质一致，无新增范围、无改写事实、无「移交→已实现」、无「未移交部分也验过」。

**3. 改动面 —— PASS（成立）**

```
git status --porcelain   →  M artifacts/B03/fill.json      （首轮与结束前复跑一致，无 ?? / 无暂存 / 无其它条目）
git diff --name-only     →  artifacts/B03/fill.json
git diff --numstat       →  2	1	artifacts/B03/fill.json
git diff                 →  仅 notes 前一元素补逗号 + 末尾 +1 条
```
node 自跑：`top_keys_eq true` / `batch_eq true batch "B03"` / `rows_same_key_order true` / `rows_changed_keys 0`（196 键逐键）/ `notes_changed_indices 0`（前 18 条逐条）/ `deep_eq_after_drop true`（删掉新增 note 后与 `git show HEAD:artifacts/B03/fill.json` 深度相等）。`rows` 全字段、`batch`、其它 notes 零改动；`ledger/`、`src/`、`tests/`、其它 `artifacts/` 零改动。四条校验全 PASS。

**4. 可验证性 —— PASS（成立）**

```
ledger/BATCH_PLAN.csv:145  → 144,G-CAND-151,G_CURRENT_EFFECTIVE_CLEAN.json,B03,matrix:M02
ledger/BATCH_PLAN.csv:159  → 158,G-CAND-165,G_CURRENT_EFFECTIVE_CLEAN.json,B03,matrix:M02
ledger/BATCH_PLAN.csv:185  → 184,G-CAND-192,G_CURRENT_EFFECTIVE_CLEAN.json,B03,matrix:M02
ledger/SCHEDULE.md:16      → | 3 | B03 | 画师身份与本地目录 | 4 | 196 | B00,B02 |
ledger/SCHEDULE.md:15      → | 2 | B02 | 来源适配与网络 | 7 | 75 | B00 |
ledger/SCHEDULE.md:82-88   → B02 七项勾选全部 [ ]（未施工）
ledger/SCHEDULE.md:96      → B03-01 …〔seq …143-196…〕（144/158/184 在内）
construction-plan.md:720   → | B02 → B03 | … | B02 未施工 |
construction-plan.md:582   → | M4 归属与审核 | 63、472—479、481—499（28 条） | attribution 域、审核工作台 | … |
construction-plan.md:586   → M1—M6 并集 33+29+42+28+51+13 = 196 条（= B03 全部）
construction-plan.md:348-350 → ### 6.3 审核工作台（3 个文件）/ `ReviewWorkbench.vue`（列表与路由定位）…入口路由 `#/review/:itemId?`；F13 深链由 B08 注册到该路由。
```
158 确属 B03；B02 确为 B03 前置批且勾选全 `[ ]`、`construction-plan.md:720` 明载「B02 未施工」；M4 确在 B03 §8 里程碑范围且 §6.3 有宿主与入口路由。144→158→B02、184→M4→B03 的 seq 与批次均可机械追到。

## 三、阻断

0

## 四、非阻断

- **N-01**（`artifacts/B03/fill.json` rows 全 196 行）：`verify-batch-table.mjs B03` 输出「统计：未实现 196」，rows[144]/[158]/[184] 的 `status` 均为「未实现」，与 note「本批只实现并自验未移交部分」字面有张力。依据：本轮 `rows_changed_keys 0`，该状态是 G3 收口态既有骨架，M3 实际证据在 `artifacts/B03/` 其它文件，`SCHEDULE.md:38` 允许靠 notes 登记满足「已登记移交」出口。不属本轮改动面；后续若按 §33 回填 status，属内容层须回一审。
- **N-02**（note 第(1)条第三列 / `BATCH_PLAN.md:214-217`）：目标 seq 158 归属 B03（`BATCH_PLAN.csv:159`），而「最终验收证据所在批」写 B02，第三列不等于目标 seq 归属批，与 §6 跨批引用举例（B04 引用 B08、验收批=B08）字面不同。依据：`SCHEDULE.md:39`「只写到批次也算，以登记原文为准」；§6.4-1 原表（候选 5736 行，已过审、逐字未动）即如此，本轮为忠实补录、未新造；B02 未施工，按 §40 不要求本批取得后置证据。登记备查以免后续误读。
- **N-03**（`BATCH_PLAN.md:216` 括号要求）：「判「已收口」时应指向该批 `artifacts/<批次>/` 的具体文件」，note 只写批次。依据：现为登记阶段非「判已收口」，`SCHEDULE.md:40` 明写「不要求本批取得后置证据」，且 B02 未施工、无 `artifacts/B02/` 文件可指（不为不存在的东西预置判定）。待 B02 / M4 收口回填具体文件时属内容层，须回一审。
- **N-04**（`fill.json notes[18]` 与候选 §6.4）：两处内容高度重叠。依据：note 末句「登记原文见 artifacts/B03/candidates/m03-plan.8419ba14.md §6.4-1 / §6.4-2」已把权威原文归到单一出处，notes 是 `SCHEDULE.md:38` 强制的登记面（此前缺失正是补录由来）。后续 §6.4 若变，须按 §46「新增移交登记属内容层，须回一审」同步，避免两份演化。
- **N-05**（note 第(2)条 B03 列）：原表写「…，验收 seq 184」，note 省略该字样。依据：`SCHEDULE.md:39` 允许只写批次，三列核心（184｜184-M4｜B03）与原表一致，实质未变。
- **N-06**（git 标签实测）：`git tag -l` 除背景列举四标签外另有 `g3-trunk-2026-11-08`；`pre-redo-2026-11-03` 仅确认存在、未读取内容（AGENTS.md §3 只写不读）。多出的标签不影响身份判定。
- **N-07**（结束前 `status --porcelain`）：末次输出 ` M artifacts/B03/fill.json`，非字面空。依据：该条即派单背景第 2 点的被审改动，审核者禁止 checkout/stash/add 且全程零写入；首末两次 status 完全一致，无 `??` 报告文件、无暂存、无其它条目，审核者自身写入面为空。

## 五、五项最高要求逐条表态

1. **功能完整 —— 成立**：四条校验全 PASS（1120 条覆盖、196 行对齐、零读者键 308），本轮只补 144/184 的移交登记面，不动 rows、不丢任何 seq 覆盖。
2. **模块化 —— 成立**：改动只在登记面 `artifacts/B03/fill.json` 的 notes，未碰 `src/`、`tests/` 任何职责层，既有单向依赖不受影响。
3. **禁止补丁套补丁 —— 成立**：144/184 的移交只有一处权威实现（候选 §6.4 原文 + 本批 notes 登记面），无覆写、旁路、兼容层；`deep_eq_after_drop true` 证明除该 note 外无任何隐性修补。
4. **禁止给不存在的东西加判定、校验 —— 成立**：note 只登记既有裁定事实，未新增判定列、校验、不可达分支或回退；B02 未施工不预置证据文件（`SCHEDULE.md:40` 明示不要求后置证据）。
5. **必须留下良好的修改空间 —— 成立**：改动面 1 文件 2 行（+1 note、+1 逗号），未牵涉其它文件；note 明确指向单一原文出处，避免同一移交事实在两处独立演化。