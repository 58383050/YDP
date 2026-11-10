B03_M4_FIRST_REVIEW_FAIL
B03_M4_REVIEW_DONE

# B03 / M4 施工方案 一审报告 r1（只读，对原件核 28 条）

判据＝项目最高要求五项原文（AGENTS.md 顶部，缺一不可）。结论口径：0 阻断＝PASS；≥1 阻断＝FAIL；非阻断不构成 FAIL。本报告存在 1 个阻断项（B-01），故判 **FAIL**。

## 1. 审核范围与实算

### 1.1 审核对象实算（已核）

| 项 | 实算值 | 复现命令 |
|---|---|---|
| 卷 1 字节 | 16762 B | `wc -c artifacts/B03/candidates/m04-plan.0b8bbceb.1.md` |
| 卷 2 字节 | 14612 B | `wc -c artifacts/B03/candidates/m04-plan.0b8bbceb.2.md` |
| 卷 1 sha256 | `965a44768d162ad003d54531b996970a2986d8ef60f69c6f6b8ab300da39b00a` | `sha256sum ...1.md` |
| 卷 2 sha256 | `57e3aeebfb85d1d3b8c91d31df991c5e584070fad1f1249a129555ee15f1aab3` | `sha256sum ...2.md` |
| 1→2 拼接 sha256 | `0b8bbceb5541e6cddf6a4d16373459c7381ae85b60c9dab63f909d41abbc9175` | `cat ...1.md ...2.md \| sha256sum` |
| 前 8 位 | `0b8bbceb` | 与派单给值、两卷文件名一致 |
| HEAD | `dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`，分支 `main` | `git rev-parse HEAD` / `git branch --show-current` |
| 工作区 | `git status --porcelain` 仅 4 项未跟踪（两候选卷、`m04-plan-report-r1.md`、既有 `artifacts/B04/`）；审核期间未新增/改动任何文件 | `git status --porcelain` |

### 1.2 实际读取的文件清单（已读，均为只读）

- 候选两卷全文：`artifacts/B03/candidates/m04-plan.0b8bbceb.1.md`（§0—§5）、`...2.md`（§6—§11）
- 作者自述（登记，不作为判据）：`artifacts/B03/m04-plan-report-r1.md`
- 基线：`artifacts/B03/construction-plan.md`（§1.1/§1.4、§3 模块表与三纪律与跨域调用点、§4 数据所有权、§5.1—§5.5、§6.1—§6.5、§7 落点表 M4 的 28 行、§8、§9.1—§9.5、§10/§10.1、§11、§12、§13、§14、§15）
- 规则账：`artifacts/B03/rule-table.md`（28 行全列：原文/实现位置/验收计划/证据/状态）、`artifacts/B03/fill.json`（对应 28 行判定 + 全部 19 条 notes）
- 权威件：`AGENTS.md`（全文，重点 §2/§3/§4/§5）、`ledger/SCHEDULE.md`（全文，重点 §2）、`ledger/DECISION_LEDGER.md`（SUP-06 原句）、`artifacts/B03/HANDOFF-2026-11-07.md`（§7/§9/§10）
- 规则原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（按 28 个 G-CAND id 检索逐字比对）
- 既有 `src/`（落点真实性抽样）：`server/library/removal.js`、`server/artist-panel/query.js`、`server/artist-panel/stream.js`、`server/library/repair.js`、`server/library/naming.js`、`server/identity/binding.js`、`server/library/routes.js`、`server/main.js`、`web/main.js`、`web/App.vue`、`web/shell/store.js`、`web/artist-panel/SourceButtons.vue`、`server/db/migrations/001_identity.sql`、`002_attribution.sql`，及 `src/` 全量文件树

### 1.3 已核 / 未核（如实标注）

**已核**
- 28 条原文回溯原件：以 id 查 `G_CURRENT_EFFECTIVE_CLEAN.json`，与 `rule-table.md`「原文」列 normalize 空白后逐字比对，**28/28 MATCH，0 DIFF**（复现：`python -B -c "import json;d=json.load(open('_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json',encoding='utf-8'))..."` 按 id 取 `choice/topic/rule` 比对）
- `rule-table.md` 28 行「验收计划」列逐条读出（本轮定向提取 19 条决定性行 + 通读覆盖 28 条）
- ev 行号锚点抽样 6 条逐条核验正确：423→G-CAND-69、4256→G-CAND-493、4286→G-CAND-496、4457→G-CAND-513、4511→G-CAND-518、4533→G-CAND-520
- `fill.json` 全部 19 条 notes（含 notes[18] 184 移交登记原文、notes[3] `[选择]` 12 项、notes[6] 跨批/同批互指登记）
- `002_attribution.sql` 的 `review_item` 定义：`kind TEXT NOT NULL` + `UNIQUE (kind, subject_key)`，**无 CHECK**（`grep -n -i "review_item\|CHECK\|kind" src/server/db/migrations/002_attribution.sql`）
- 候选两卷内 `source_conflict` / `society_tag_conflict` / `KINDS` / `invalid_kind` 出现位置（`grep -n` 结果见 B-01）
- 11 个端点逐条回对应 seq 的 plan 列核支撑
- 既有 `src/` 落点抽样：`removal.js` cleanups 数组、`query.js:25-27`、`stream.js` 单常量与头注、`repair.js` 头注、`library/routes.js` 既有 `POST /library/repair/:id/apply`、`main.js` 组合根、`SourceButtons.vue`「详细记录」块与 B24 配色面

**未核**（不虚构完成度）
- 未跑 `npm test`、未跑构建、未跑三支校验器、未跑 Playwright（硬约束：只读审核，不跑测试/构建；故本报告不含任何运行证据，不代替 prove-it）
- 28 条 `ev` 行号锚点**未逐条**核验（仅抽样 6 条；其余 22 条以「按 id 全等」覆盖，行号本身未逐条核）
- 未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`（禁读）
- 未读 `06_后发工程决定与裁决/`、`09_需求补全与用户裁决/` 全文、`03_按模块检索当前规则/` 检索本（派单依据未列为本次审核对象；权威顺序以 `02` 原件为准，28 条原文已与 `G_CURRENT_EFFECTIVE_CLEAN.json` 全等）
- 未核 `construction-plan.md` §7 全部 196 行（只提取 M4 的 28 行）
- 施工产物（`src/`、`tests/`）未产生；本报告只审方案层，不含功能/性能/恢复的运行结论

## 2. 阻断项（B-01…）

### B-01　kind 统一枚举自相矛盾，导致 seq 495 闸门不可受理、seq 63 枚举断言锚点不自洽

- **位置**：卷 2 §8 S1（第 69 行）｜卷 1 §2.1（第 66 行）、§2.2（第 68 行）、§3.2（第 90 行）、§4 #2（第 113 行）｜卷 2 §6 第 11 行（seq 63）、第 34 行（seq 495）
- **问题**（三处互不一致，且「唯一权威」落点不存在）：
  1. `[选择]` S1 声明「`review_item` 的 kind **统一枚举（七类）**」＝ `work_owner_pending / work_coop / source_link / artist_label / account_ownership / society_tag_conflict / file_repair`，**不含 `source_conflict`**；但 §2.1「由『存在 open 的 `kind='source_conflict'` 事项』派生」、§3.2「存在 open 的 source_conflict 事项即拒绝新归属结论（409 conflict_paused）」、§6 495「冲突闸门（open source_conflict 派生）」三处都用 `source_conflict`。即 495 需要的事项类型不在 `[选择]` 定的唯一清单里。
  2. §4 #2 `POST /review/items` 明写 `400 invalid_kind`，受理只接受清单内 kind。若 KINDS 如 S1 为唯一清单且无 `source_conflict`，则**无法经真实 API 建立 open 的 source_conflict 事项**（construction-plan §9.1「夹具一律经真实 API 建立」），495 冲突闸门前提不可构造，`495 冲突暂停新归属`、`495 原始证据可回查`、`495 无冲突不受累` 三条用例不可执行。
  3. §2.2 声明「**列枚举的唯一权威＝迁移 CHECK**；`review.js` 的 KINDS/VERDICTS 常量与迁移枚举的一致性由同型用例固定」；但 `002_attribution.sql` 的 `review_item.kind` 只有 `TEXT NOT NULL` 与 `UNIQUE(kind,subject_key)`，卷 1 §2.1 给 `review_item` 加的列只有 `status/evidence/note`，**008 未给 `kind` 任何 CHECK**。对 kind 而言「迁移 CHECK 唯一权威」不成立，「与迁移枚举的一致性」无从对齐。
  4. 连带 §6 63「负向核验：`attribution/review.js` 事项类型枚举（**KINDS 唯一清单**）」与「`63 提醒类型枚举 0 命中`（枚举与代码路径双 0 命中）」——枚举锚点本身不完整，63 的否定型断言落点不自洽。
- **原件依据**：
  - `rule-table.md:117`（seq 495 / G-CAND-516）plan(1)：「同一作品的来源 ID、原始标签、作者 UID、历史人工结论出现实质矛盾且影响归属时，**暂停据此作出新归属决定并转入人工冲突核查**，不静默覆盖旧结论——冲突用例」；plan(3)：「无冲突的独立记录不被无差别全局停止——反例断言」。候选把该「冲突」实现为「存在 open 的 source_conflict 事项」，该事项类型必须由受理面可建。
  - `rule-table.md:20`（seq 63 / G-CAND-69）验收计划 (1)：「无『跨来源已关联同作品但内容疑似不同』的独立只读风险提醒——**提醒类型枚举 0 命中**」。
  - `AGENTS.md` §4.4：「原件没写的才叫选择：必须标 `[选择]` 并写明理由与替代方案」——S1 作为 `[选择]` 给出的取值必须与方案正文一致，否则不是可用的权威取舍。
  - 五项之 1「功能完整：本批规则逐条落地且可验证」、之 5「同一事实不得在多处重复表示」。
- **必须怎么改**：
  1. 给出**唯一一份** kind 清单，同时覆盖 S1、§3.2/§6 495 的 `source_conflict`、§6 63 的枚举断言锚点；S1 的 `society_tag_conflict` 与 §6 496 的用法一并对齐（现为「枚举里有 `society_tag_conflict`、正文不用；正文用 `source_conflict`、枚举里没有」两处错配）。
  2. 兑现 §2.2 的「唯一权威」：二选一——在 `008_attribution_columns.sql` 给 `review_item.kind` 加 CHECK 并让 KINDS 只作对齐常量；**或**明确改由 `review.js` KINDS 为唯一权威并删去 §2.2「迁移 CHECK 唯一」的声明。不得两处并存、不得无落点。
  3. 在 §4 #2 受理与 §3.2 闸门之间写明 495「open source_conflict 事项」经真实 API 的可构造路径，并在 §6 495 用例里写明该前提如何建立，使三条 495 用例可执行；同步修 §6 63 的「0 命中」断言锚点。
  4. 上述为内容层改动，按 `AGENTS.md` §5 与 `construction-plan.md` §13.2 回一审；候选字节变化后须重新实算 sha8，回一审 PASS 且候选一致才可二审。

## 3. 非阻断项（N-01…，只登记，不构成 FAIL）

- **N-01（疑点 a，`web/shell/routes.js` 提前至 M4）**：`construction-plan.md` §5.4（第 315 行）原文「本批不保留文件；**M5 建面时只注册 `review` 目标**（`#/review/:itemId?`）」；候选 §5（第 134 行）、§9.2-1 提前至 M4。核对：`fill.json` notes[18](2) 三列登记原文「184（G-CAND-192…）｜184（**接收里程碑 M4：审核工作台宿主与入口路由**）｜B03（M4 施工收口时随 B03 证据落验收）」，`HANDOFF-2026-11-07.md` §7「M4 审核工作台…接收 seq 184 移交（来自 M3）」，`construction-plan.md` §6.3「入口路由 `#/review/:itemId?`」、§8 M4 行产物「审核工作台」。动因成立、已登记（§1.2 接收面 + §9.1 184 行 + §9.2-1）、标注「内容层，须回一审」；M5 在同一文件补 `openTarget`、不建第二套路由，符合五项之 3/5（单一实现、小改动只动一处）。判差异成立、非阻断；但该差异属 `construction-plan.md` 内容层，应在 M6 回填时按 `AGENTS.md` §5 回一审收口，不因本报告 PASS/FAIL 自动生效。
- **N-02（疑点 b，`POST /attribution/:pid/owner` 不建）**：`construction-plan.md` §5.1 第 274 行在列；候选 §4「不建」段、§9.2-2 宣布不建。核对：28 条原件（含 473/475/478/486/495/496）无一条要求独立 owner 写端点；归属写入唯一路径是 §3.2「受理→结论应用」（#4 `POST /review/items/:id/decision`），保留独立端点将构成「同一事实两处写入面」（五项之 3/5）。候选援引五项之 4「不放无调用方的公开面」成立；`construction-plan.md` §12「不为『将来可能要用』加字段、加表、加参数开关」同向。判差异登记成立、非阻断；同为 `construction-plan.md` 内容层，M6 回填时回一审收口。
- **N-03（疑点 c，§6 与 `construction-plan.md` §7 主落点差异）**：`construction-plan.md` §7 表头（第 367—371 行）已写明「本表只给落点与层，不重复判定」「一条规则只认定第一个文件为主落点；第二个文件是同一条规则的另一侧面，不构成第二实现」。逐条核对：473/475/478/486/495/496 由 `ownership.js` 细化为 `review.js`（结论语义）＋`ownership.js`（归属判定），484/489 由 `identity/binding.js` 细化为 `review.js → binding.js#writeBinding`（§3.3 跨域登记第 1 行，§5.5 绑定唯一写路径不变），497 由 `library/repair.js` 细化为 `review.js` 清单/批准 + 既有执行器（`library/routes.js` 既有 `POST /library/repair/:id/apply` 注释「清单与批准标记由 M4 的审核工作流提供」），499 由 `review.js + ReviewWorkbench.vue` 细化为 `shell/routes.js`（parseHash）+ `ReviewWorkbench.vue`（定位呈现）。均属施工层分层细化，一个规则一个权威实现，非第二实现。判成立、非阻断。
- **N-04（疑点 f，`society_account` 与 472）**：472 原文「『社团／创作团体』作为独立身份对象建档，可具有自己的可核实社团名称、来源主页、合法账号和属于社团本身的作品记录…**本条只锁定业务身份模型和可信关系原则，不预先决定数据库表结构**」；`rule-table.md:94` plan(1) 明写「有真实可靠证据时可建立独立社团身份（名称、来源主页、**账号**、属于社团自身的作品记录）——**数据模型断言**」。故 `society.name/source_url/status`、`society_account` 是两审定稿 plan 明确要求的数据模型断言落地，**非越权**（表结构决策在 `construction-plan.md` §4 + `001_identity.sql` 骨架已定，非 M4 新裁）。**但**：plan(1) 四要素中的「属于社团本身的作品记录」在候选 §2.2/§3.1/§6 无独立落点与用例；候选只在 `work_attribution.archive_society_id`（479/496）给出作品→社团关联。登记为待补断言（非阻断）：施工时须明确该要素由哪张表/哪个用例覆盖，或登记「由 479 的 archive_society_id 反查承载」，避免 plan(1) 一项落空。
- **N-05（疑点 d，`approve|reject` 未标 `[选择]`）**：`§9.2-4`「`POST /ai-proposals/:id/:verdict` 具体化为 `approve|reject` 两值（**原件未写枚举**）」只在差异登记里，未进 §8 `[选择]` 清单、无理由与替代方案。核对：`construction-plan.md` §5.1 第 273 行已列 `POST /ai-proposals/:id/:verdict`；`rule-table.md:113`（seq 491）plan(3)「仅人工明确确认对应具体方案后才由受权流程执行，证据不足继续待核」、plan(2)「写入路径 0 命中」，两值即该语义的直接动词映射，属 `construction-plan.md` §10.1「工程实现细节（非裁定，可改）」口径，且已如实登记为内容层差异、标「须回一审」。按此判不构成越权，非阻断；但按 `AGENTS.md` §4.4 字面，若主控认定「原件未写枚举」属取舍，须补标 `[选择]` 并给理由与替代方案。登记为观察项。
- **N-06（S3 清单与 §9.2-3 不一致）**：卷 2 §8 S3 列「§4 #2/#8/#9/#10/#11」，卷 2 §9.2-3 列「§4 #2/#3/#8/#9/#10/#11」，S3 少 `#3`（PATCH `/review/items/:id`）。核对 `rule-table.md:114`（seq 492）plan(1)「备注编辑与既有保存按钮仍可用」，#3 有 seq 支撑。属清单表述不一致，不影响端点合法性，登记。
- **N-07（§0「新增 11」口径）**：卷 1 §0 写「端点｜新增 11」；但 `construction-plan.md` §5.1 已列 `GET /review/items`(#1)、`POST /review/items/:id/decision`(#4)、`POST /review/decisions/:id/undo`(#5)、`POST /ai-proposals`(#6)、`POST /ai-proposals/:id/:verdict`(#7)，即相对定稿只有 6 个是新增（§9.2-3 的 #2/#3/#8/#9/#10/#11 口径准确）。§0 的「11」应理解为「M4 要实现的端点总数」。属表述不精确，登记。
- **N-08（疑点 e，repair 执行调用方落点）**：候选 §4 注「repair 执行沿用既有 `POST /library/repair/:id/apply`…其调用方＝审核工作台 UI（批准 decision 之后）」，但卷 1 §5 前端三文件职责表（`ReviewWorkbench/ReviewItem/EvidencePanel.vue`）未列谁调该既有端点，§3.3 跨域调用点登记也未含该 HTTP 调用。核对：497 原文「批准后执行」是两步（清单/批准＋执行器），`construction-plan.md` §9.1「seq 497 的『批准后执行』也只在临时目录上验」、§5.1 第 279 行「批准后执行，仅临时图库验」、`library/routes.js` 注释「本批只落执行器」，两步两入口各司一事实，非重复实现，`M2` 端点面零改动成立。非阻断；登记建议：在 §5 明确该调用的组件落点，避免「调用方」只存在于散文。
- **N-09（492 plan(4)「操作者」以常量承载）**：`rule-table.md:114` plan(4) 要求「记录**操作者**、目标 YID/PID/画师/UID、原结论与新结论、时间、证据与处理结果」；候选 §2.1「不设 `operator` 列：本工程无多用户/鉴权…操作者以常量 `'local'` 记入 decision payload」。核对 `construction-plan.md` §12「不建…权限/多用户、鉴权」，无多用户下「操作者」只能是本地单例，记常量合理且符合五项之 4（不为常量设列）。非阻断；登记建议：在 `492 审计字段与只追加` 用例里显式断言该字段存在且非空。
- **N-10（474 批内移交登记）**：候选 §9.1 新增「474｜1092；474 行内标识渲染｜B04；B03/M5（批内）」，其中「474 行内标识渲染 → M5」为 `fill.json` notes 中未见的批内移交。核对 `rule-table.md:96`（seq 474）plan(2)「社团条目有清楚且持续可见的**类型标识**——渲染断言」，落点是 `ArtistRow.vue`，而该文件属 `construction-plan.md` §8 M5 产物「11 个面板组件 + tokens」，M4 建不了，候选 §6 474 只落 SRV 混排读面、§7.3 写明「474 的行内标识渲染…在 M5/B05/B08 建成前只能以读面/路由层断言取证；证据写明『夹具驱动 + 接缝未实现』」。属描述事实并如实登记，判非阻断；但按 `SCHEDULE.md` §2「新增移交登记属内容层，须回一审」，该登记应在 M6 回填时回一审收口，不得视为本报告自动放行。

## 4. 28 条逐条结论表

「原文可核位置」＝`rule-table.md` 行号 → `G_CURRENT_EFFECTIVE_CLEAN.json` 按 id 检索（28/28 全等已核，见 §1.3）；`seq 480/501` 属 M5，不在本里程碑，故 472—479 后接 481—499 无缺号。

| seq | 原文可核位置 | 落点是否成立 | 验收是否可执行 | 通过/不通过 |
|---:|---|---|---|---|
| 63 | `rule-table.md:20` → G-CAND-69（`G_CURRENT_EFFECTIVE_CLEAN.json:423`） | 不成立：KINDS「唯一清单」不完整且与 495 错配（B-01） | 不可执行：「提醒类型枚举 0 命中」锚点不自洽 | **不通过（B-01）** |
| 472 | `rule-table.md:94` → G-CAND-493 | 成立：`identity/societies.js` + `007` society/society_account（plan(1) 数据模型断言）；「属于社团自身的作品记录」缺独立落点（N-04） | 可执行：`472 社团独立建档`/`五类单项线索反例`/`证据门与未确认保留` | 通过（附 N-04） |
| 473 | `rule-table.md:95` → G-CAND-494 | 成立：`ownership.js#applyOwnerDecision`（confirm 主作者），§3.2 唯一定义点 | 可执行：`473 主作者归入与参与关联`/`四类反例不指定主作者`/`待核确认后归入`；plan 范围限定已按 479 收窄 | 通过 |
| 474 | `rule-table.md:96` → G-CAND-495 | 成立（SRV 面）：`societies.js#listForPanel` + `artist-panel/query.js` 混排读面；行内标识渲染留 M5 已登记（N-10） | 可执行（读面）：`474 混排与类型标识读面`/`不合并成员账号`；渲染断言按 §7.3 夹具驱动 | 通过（附 N-10） |
| 475 | `rule-table.md:97` → G-CAND-496 | 成立：`review.js` 受理 `kind='work_owner_pending'` + #1 查询；集合边界按 478 收窄已登记 | 可执行：`475 待核入口与主作者待核实呈现`/`反例不猜测归属` | 通过 |
| 476 | `rule-table.md:98` → G-CAND-497 | 成立：`societies.js` 关系生命周期 + `007` society_relation（不可变行、ended_at 派生） | 可执行：`476 多对多与历史留存`/`无可信时间不补造`/`退出重加入历史` | 通过 |
| 477 | `rule-table.md:99` → G-CAND-498 | 成立：`007` kind CHECK 两类 + `societies.js`；无第三类 | 可执行：`477 两类枚举与历史状态`/`无第三四类反例`/`单作品不扩正式成员` | 通过 |
| 478 | `rule-table.md:100` → G-CAND-499 | 成立：`review.js` 受理集合边界；右侧重要区挂载点归 B08 已登记（§9.1） | 可执行（读面）：`478 可信社团作品不入待核集合`/`不虚构确认状态` | 通过 |
| 479 | `rule-table.md:101` → G-CAND-500 | 成立：`ownership.js#resolveArchiveTarget`（经 `library/naming.js` 派生）；落盘执行归 B06 已登记 | 可执行：`479 社团唯一归档目标`/`反例不猜测归档`/`视图引用同一身份落盘一次` | 通过 |
| 481 | `rule-table.md:103` → G-CAND-502 | 成立：`review.js` work_coop 结论应用（同 PID 范围、按页依据留痕） | 可执行：`481 整 PID 范围与一页依据留痕` | 通过 |
| 482 | `rule-table.md:104` → G-CAND-503 | 成立：`review.js` 纠错分支 + `ownership.js` 链路生效 | 可执行：`482 纠错建新链解除旧链`/`原 Y 与审计保留`/`缺证据不猜 PID` | 通过 |
| 483 | `rule-table.md:105` → G-CAND-504 | 成立：`review.js`（artist_label）+ `ownership.js` | 可执行：`483 正确关联并取消错属`/`证据不足仅屏蔽留待核` | 通过 |
| 484 | `rule-table.md:106` → G-CAND-505 | 成立：`review.js` → `binding.js#writeBinding`（§3.3 登记，绑定唯一写路径不变） | 可执行：`484 确认即绑定与账号级继承`/`单件证据不升级反例` | 通过 |
| 485 | `rule-table.md:107` → G-CAND-506 | 成立：`review.js` other_note 非空校验、不隐式转动作、不标完成；支撑 #3/#4 invalid_note | 可执行：`485 空白备注 400`/`备注不转屏蔽批准` | 通过 |
| 486 | `rule-table.md:108` → G-CAND-507 | 成立：`ownership.js` p_link_state 生效值 + 查询函数；前台展示断言留 B05 已登记（§9.1） | 可执行（判定面）：`486 争议关联不作可信来源判定面`/`原作品与证据保留` | 通过 |
| 487 | `rule-table.md:109` → G-CAND-508 | 成立：`review.js` 单页结论扩展同 PID 全部页面（不再要求全页证据门槛，notes[2] 后发覆盖已登记） | 可执行：`487 单页确认扩展全 PID`/`范围反例不涉他 PID` | 通过 |
| 488 | `rule-table.md:110` → G-CAND-509 | 成立：`review.js` 解除与替换分离 | 可执行：`488 无正确 PID 仅解除`/`不自动推断新 PID` | 通过 |
| 489 | `rule-table.md:111` → G-CAND-510 | 成立：`review.js` → `binding.js#writeBinding`（同一路径，不构成第三绑定入口） | 可执行：`489 确认即账号级绑定`/`对象反例不误绑` | 通过 |
| 490 | `rule-table.md:112` → G-CAND-511 | 成立：`review.js` other_note→`ai-proposals.js` 任务 + #6 外部 AI 写入面（C11）；plan(3) 人工批准 | 可执行：`490 备注转 AI 待处理任务`/`AI 不虚构反例` | 通过 |
| 491 | `rule-table.md:113` → G-CAND-512 | 成立：`ai-proposals.js` 闸门 + #7；approve 经 §3.2 同一路径（N-05） | 可执行：`491 建议不自动写入（写入路径 0 命中）`/`批准后才执行`/`任务建议证据结果审计链` | 通过（附 N-05） |
| 492 | `rule-table.md:114` → G-CAND-513 | 成立：`review.js` 结论/撤销/审计 + #3—#5/#9；`review_decision` 只追加 + undo；操作者常量（N-09） | 可执行：`492 选择即存`/`撤销真实恢复`/`不可撤销真实反馈`/`审计字段与只追加`/`重复提交刷新导入不无声重复` | 通过（附 N-09） |
| 493 | `rule-table.md:115` → G-CAND-514 | 成立：`web/review/` 三文件复用 theme/tokens/通用交互；plan(3) 筛选/逐条卡片/JSON 导入导出支撑 #1/#8/#9 | 可执行（UI）：e2e `493 复用主题与功能清单`/`反例不复用局部规则` | 通过 |
| 494 | `rule-table.md:116` → G-CAND-515 | 成立：`review.js` verdict='pause'（§3.2 保持 open 并计数） | 可执行：`494 暂不处理留待办并计数`/`无授权副作用反例` | 通过 |
| 495 | `rule-table.md:117` → G-CAND-516 | 不成立：`source_conflict` 不在 `[选择]` S1 七类，#2 `400 invalid_kind` 下 open 冲突事项不可建（B-01） | 不可执行：`495 冲突暂停新归属`/`原始证据可回查`/`无冲突不受累` 前提不可构造 | **不通过（B-01）** |
| 496 | `rule-table.md:118` → G-CAND-517 | 成立：`review.js` + `ownership.js`（人工指定唯一归档社团）；S1 `society_tag_conflict` 与正文用法未对齐（B-01 一并修） | 可执行：`496 指定唯一社团并解除争议`/`证据不足阻止归档`/`指定记录可审计` | 通过（枚举命名随 B-01 一并统一） |
| 497 | `rule-table.md:119` → G-CAND-518 | 成立：`review.js` file_repair 清单/批准 + 既有 `library/repair.js` 执行器；plan(5)「本批不执行任何真实文件操作」与 `§9.1` 临时目录一致 | 可执行：`497 清单字段`/`批准前操作计数 0`/`批准后执行校验与回滚`/`不真实文件操作`；仅在测试自建临时图库目录 | 通过（附 N-08） |
| 498 | `rule-table.md:120` → G-CAND-519 | 成立：`review.js` 受理独立核实 + #9 导入语义（plan(2) 导入旧 JSON 不无声覆盖） | 可执行：`498 新记录重新核实`/`导入刷新不无声覆盖`/`旧作用域决定不反向撤销` | 通过 |
| 499 | `rule-table.md:121` → G-CAND-520 | 成立：`shell/routes.js`（parseHash）+ `ReviewWorkbench.vue` 定位器；F13 深链注册归 B08 已登记 | 可执行：e2e `499 深链定位`/`未找到退路`；unit `499 定位器不猜测匹配` | 通过 |

汇总：28 条点名齐全（63、472—479、481—499，无缺号、无重复、无挪里程碑未登记）；用例名均含 seq 数字；SUP-06 用例名含 `SUP-06`（`construction-plan.md` §9.4 口径，无 seq）。逐条判 **26 通过 / 2 不通过（63、495，同根因 B-01）**。

### 派单 §3 六件事逐条结论

1. **28 条一个不少**：成立。§1.1 点名与 §6 28 行逐一对齐；用例名含 seq；474/478/479/486/499/63 的外批断言均在 §9.1 三列表与 §7.3 登记，无「挪到别的里程碑而不登记」。
2. **落点真实性**：基本成立。新文件（attribution/ 5 个、`identity/societies.js`、`web/review/` 3 个、`web/shell/routes.js`、007/008）经 `src/` 全量文件树确认均不存在，按 `construction-plan.md` §4/§6/§7 应新建；既有改动点（`query.js:25-27`、`removal.js` cleanups、`stream.js` 头注、`repair.js` 头注、`library/routes.js` 既有端点、`main.js` 组合根、`SourceButtons.vue`「详细记录」块）抽样读原文均定位准确；无「把不存在文件说成已实现位置」；无一条规则两套实现（§3.2 唯一定义点 + §3.3 跨域登记 3 行）。**例外**：B-01 的 kind 枚举「唯一权威」落点（迁移 CHECK）不存在。
3. **越权与加戏**：11 个端点逐条有 seq 支撑——#1(493/475/499)、#2(498/SUP-06/475/478)、#3(492 plan(1))、#4(481—489/492/494—498)、#5(492 plan(2)(3))、#6(490/491，C11)、#7(491 plan(3))、#8/#9(493 plan(3)/492 plan(5)/498 plan(2))、#10(472 plan(1))、#11(476/477)。`POST /attribution/:pid/owner` 不建差异登记成立（N-02）。额外列/状态（`p_link_state`、`ai_proposal.status`、`review_decision.status`、`society.status`、verdict 取值、`society_relation.kind`）每行标注支撑 seq，符合 `construction-plan.md` §12「每列每表都要有一个 seq 指得到」；`society_account` 由 472 plan(1) 数据模型断言支撑（N-04）。未发现「预留以后可能」的回退。
4. **`[选择]` 合规**：S2/S3/S4 成立（原件未写导入后状态/新建入口/读时派生，理由与替代方案齐备，`construction-plan.md` §10 已定 12 项与 M3 在册 8 项零改选）；S3 清单缺 #3（N-06）；`approve|reject` 未标 `[选择]`（N-05）。**S1 取值与正文 495 自相矛盾，构成阻断（B-01）**。
5. **接缝与移交**：§9.1 三列（源 seq｜目标 seq｜最终验收批）13 行齐全；seq 184 只接宿主与入口路由、不代验 M1/M3 自验部分（§1.2「M1/M3 的自验部分不代验、不重写」）；497「批准后执行」只落测试自建临时图库目录（§7.1、§9.1、plan(5)）；B05/B06/B08 待验断言（474 行内标识、486 前台展示、478/499 右侧重要区、479 落盘执行、63 相似簇/源记录）在 §9.1 与 §7.3 写清。成立。
6. **退出与出口对齐**：SUP-06 待核唯一性（§7.2 正向 + 反向注入 `故意弄坏必失败` → `evidence/m4-sup06.txt`，M4 出口执行；`review_item UNIQUE(kind,subject_key)` 结构防线 + 「无通知实现仍只一条」）、撤销（§3.2 只追加链 + undo 恢复 before + 409 not_undoable 真实反馈 + #5）、审计（492 plan(4) 日志字段 + `492 审计字段与只追加` 用例）三件事各有落点与可执行验收；`construction-plan.md` §1.4 三条出口可达。成立。

## 5. 五项判据逐条表态

1. **功能完整**：**不成立**。28 条 point-to-point 齐全、无丢 seq 覆盖，但 B-01 使 seq 495 的冲突闸门前提不可受理、seq 63 的枚举断言锚点不自洽，两条「可验证」落空。不得以「其余 26 条对」补此缺口。
2. **模块化**：**成立**。`web → /api → routes → 服务/纯函数 → repository → db` 单向；`review.js`（结论语义）/ `ownership.js`（归属判定）/ `repository.js`（唯一读写口）/ `societies.js`（社团语义）职责分层；§3.3 新增跨域调用点 3 行均为「调用对方导出函数」型，无反向 import；SRV/DB/UI/负向四层用例可脱离 UI 跑（`node --test`）。
3. **禁止补丁套补丁**：**成立**。同一业务规则单一权威实现（§3.2 状态机 8 行 + §3.3 登记）；`review_decision` 只追加不更新、undo 为新行；迁移只追加 007/008 不改旧迁移；`POST /attribution/:pid/owner` 不建恰为避免第二写入面；无覆写链、无兼容层、无后置迁移修缮基线；不得回退项（B24/r13/r13b/N02）在 §10 声明零接触。
4. **禁止给不存在的东西加判定、校验**：**基本成立**。`POST /attribution/:pid/owner` 不建、不设 `operator` 列、不设冲突状态列（由 open 事项派生）、`ai_proposals` 不联网不内置模型（C11），均为该项正确应用；`society_account` 有 472 plan(1) 支撑（N-04）。`repair` 调用方落点未列前端职责表（N-08）属登记不精确，未构成「无调用方的公开面」。
5. **必须留下良好的修改空间**：**不成立**。B-01 即「同一事实（kind 枚举）在多处重复表示且不一致」：`[选择]` S1 七类 / §3.2 `source_conflict` / §2.2 声称的「迁移 CHECK 唯一权威」（实际无 CHECK）三处并存且互斥。违反「同一事实不得在多处重复表示」；修法须收敛为唯一清单与唯一权威落点（见 B-01 改法）。

**结论**：五项中第 1、5 项不成立，且存在 1 个阻断项 B-01 → **FAIL**。按派单口径「0 阻断＝PASS；≥1 阻断＝FAIL；非阻断不构成 FAIL」，本报告 10 条非阻断项均不构成 FAIL，唯 B-01 构成。整改后须按 `AGENTS.md` §5 回一审，候选字节变化重新实算 sha8，一审 PASS 且候选一致方可二审。

---
做了什么：只读一审 B03/M4 施工方案（两卷拼接候选 sha8 `0b8bbceb`），实算字节与哈希，28 条原文逐字回溯 `G_CURRENT_EFFECTIVE_CLEAN.json`（28/28 全等），定向核 19 条 plan 列与全部 fill notes / AGENTS / SCHEDULE / construction-plan §5—§15 / 既有 src 落点，逐条填 28 行结论表与六件事结论，判出 1 阻断（B-01：kind 枚举三处不一致致 seq 495 闸门不可受理、seq 63 断言锚点不自洽）、10 非阻断，按五项表态判 FAIL，报告落盘 `artifacts/B03/m04-first-review-r1.md`。
测试：无（只读审核）
截图：无
没验证到的：未跑 `npm test`/构建/三支校验器/Playwright（硬约束禁止），故无运行证据、不代替 prove-it；28 条 ev 行号仅抽样 6 条逐条核，其余 22 条按 id 全等覆盖、行号未逐条核；未读禁读件（tag `pre-redo-2026-11-03`、旧工程/旧补丁链、`05_规则效力证据`）与派单未列的 `06_`/`09_`/`03_` 全文；未核 construction-plan §7 全部 196 行（仅 M4 的 28 行）；施工产物未产生，功能/性能/恢复结论留待 prove-it 与两审后运行证据。
