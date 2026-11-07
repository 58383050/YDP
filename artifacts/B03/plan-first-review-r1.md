# B03 施工方案 一审报告（r1）

- 审核对象：`artifacts/B03/construction-plan.md`（B03 施工方案 r2 定稿，736 行）
- 审核角色：非 GPT 独立一审（只读；执行助手 ID 5；`custom:workbuddy-intl2` / `deepseek-v4.1-flash`）
- 审核会话标识：`B03-plan-first-review-r1`（运行环境未提供独立会话 UUID；以候选哈希绑定本轮）
- 审核日期：2026-11-04
- 审核范围：方案全文 §0—§15；`artifacts/B03/fill.json` 196 行 loc/plan/ev/status 与 notes；`artifacts/B03/rule-table.md`；`artifacts/B02` seq 88 行；`ledger/SCHEDULE.md` B03；`ledger/DECISION_LEDGER.md` SUP-06/11/13；`02_现行规则原件_已修正/` 相关条目原文
- 只读纪律：本轮只新建本文件；未改 `construction-plan.md`、`fill.json`、`rule-table.md`、`ledger/`、`src/`、`tests/`；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链

## 0. 候选清单与哈希重算

| 文件 | 字节（重算） | SHA256（重算） | 任务书给定 | 结论 |
|---|---:|---|---|---|
| `artifacts/B03/construction-plan.md` | 53198 | `CA52AC8F202B1DDA0BE6EBF2915426339C14BD891693AB4CB305452B15E173ED` | 同值 | 一致 |
| `artifacts/B03/fill.json` | 191976 | `DFABBDAA9B8757CFAD1918ABB3A04171D9A498FD116416EC96E24A5F229DD4D5` | 同值 | 一致 |
| `artifacts/B03/rule-table.md` | 362639 | `CCFD42F6FF8659BB60AA32E5D73268E9054C7E3B98776B7B420E006927873202` | 同值 | 一致 |

- 行数：53198 B / 735 个 LF / `split('\n')` 736 行，与任务书「736 行」一致。
- 三份候选全部一致，未触发 `BLOCKED`；本轮结论按候选内容判定。

## 1. 实际核过的原件与账目

**工程与账目**

- `AGENTS.md`：§2 权威顺序、§4 重做协议、§5 协作与重审触发线、§7.3 B03 任务与两条硬约束。
- `ledger/SCHEDULE.md`：B03 A 块 B03-01（126）/B03-02（29）/B03-03（28）/B03-04（13），B 块 B03-R1 seq 88。
- `ledger/DECISION_LEDGER.md`：SUP-06（D015 第 2 句）、SUP-11（D020-4）、SUP-13（D003 第 4 句）的原文、缺口、验收断言、约束；SUP-01/02 归 B08-02 的载体事实。
- `artifacts/B03/fill.json`：196 行 loc/plan/ev/status；notes[3]（12 项 `[选择]`）、notes[6]（跨批引用）、notes[7]（越界移交）、notes[13]（用户 2026-11-04 三条裁定逐字）、notes[14]（二审 R2/R3 整改登记）。
- `artifacts/B03/rule-table.md`：经 `verify-batch-table.mjs B03` 的 T1—T7 校验（含 T4 原文逐字），本轮未手改。
- `artifacts/B02/fill.json` seq 88、`artifacts/B02/rule-table.md` 第 7 行（seq 88）。

**02 现行规则原件（逐条读取原文）**

- `G_CURRENT_EFFECTIVE_CLEAN.json`：seq 3、10—12、26、45、56、58、63、66、67、72、74、88、119—129、143—196、465—513 的 `rule` 全文；另检索「即时/立刻/立即」「8px」。
- `GM_F01.json`：GM-001—005、009—011、027、065、073—075、090、130—132、168、170、213、236—240、243、294、295。
- `GM_F02.json`：GM-006—008、014、025、061—064、079、080、142、143、171—173、175、226—228、251、252、272、288—293。
- `GENERAL_LOCKED.json`：「Vuetify Material 主题、多列原始比例瀑布流、紧凑图片卡片与约 8px 间距」。
- `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 第 380—381、395 行：`vue/2.7.16`、`vuetify/2.7.2`（用于核 §2.2「逐号一致」）。

**实跑校验（只读）**

- `node tools/verify-batch-plan.mjs` → 末行 `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → 末行 `PASS SCHEDULE（55 项 / 1120 条）`。
- `node tools/verify-batch-table.mjs B03` → 末行 `PASS BATCH-TABLE B03`（T1 行数 196/196、T2 顺序一致、T3 id/原件/条目、T4 原文逐字、T5 状态与证据、T6 196 键全命中、T7 行对齐；未实现 196）。

**脚本比对（本轮自写一次性只读脚本，未落盘）**

- §7 表 196 行 vs `fill.json` `rows` 键序：行序 0 处不符、序号 0 处不符、seq 0 处不符、id 0 处不符、重复 0、缺行 0。
- §8 M1—M6 的 seq 并集：33+29+42+28+51+13 = 196，无重复、无遗漏（M0 不含 seq）。
- §7 引用的 43 个唯一文件路径均在 §2.5 目录清单内（`src/web/shell/tokens.json` 仅在 §2.5 以短名出现，路径可解析）。

**未读（按权威顺序排除）**

- `05_规则效力证据_非工程施工指令`、`07_工程规范与审核`（快照）、`08_来源与校验`、`10_待Grill过期清理`。
- `03_按模块检索当前规则`（仅检索用，本轮未作为判据）。
- tag `pre-redo-2026-11-03`、旧工程、旧补丁链。

## 2. 结论

**FAIL ｜ FIRST_REVIEW_FAIL**

- 阻断 4 项（F1—F4）：集中在 §9.4 的 SUP 验收记录与 §5.3/§10 的裁定口径。
- 非阻断 15 项（N1—N15）：引用列名、证据定位、否定型标注、跨域登记、落点完整性等。
- 方案的机械骨架成立：196 行落点表与 `fill.json` 逐行一致，§8 里程碑覆盖 196 条，三支校验器 PASS；`§12` 未预置 S04/F13/下载执行/备份/设置/瀑布流。
- 未达到「方案过目即可施工」：F1/F2 会让 SUP-06/11/13 在缺断言的情况下被记为已完成；F3/F4 与用户 2026-11-04 裁定口径不一致。整改后须回一审。

## 3. 阻断清单

### F1 ｜ §9.4 SUP-06 漏「异常筛选不新增条目」分句

- **位置**：`construction-plan.md:626`（§9.4 SUP-06 行）
- **问题**：方案只写「一条作品级待办与一条待核记录／参与者增减不新增第二条／不写入参与画师账号故障／关掉通知合并后仍一条」，漏掉原句第 3 分句「画师列表异常筛选不因该作品待核而新增条目」。该分句是 SUP-06 区别于 02 既有条的目的所在（`DECISION_LEDGER.md:83` 明写 02 无同对象承载）。
- **原件依据**：`ledger/DECISION_LEDGER.md` SUP-06（D015 第 2 句）验收断言第 3 分句（第 85 行）；对象背景见 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` seq 473（G-CAND-494）、475（G-CAND-496）、478（G-CAND-499）。
- **建议改法**：SUP-06 行补该分句，并指定用例（如 `tests/integration/artist-panel/sup-06-exception-filter.test.js`），断言作品级待核不进入 `GET /artist-panel?mode=exception` 的集合与计数；若认为 seq 143 plan(4) 已覆盖，须在 SUP-06 行写明「由 seq 143 plan(4) 承载」而不是省略。

### F2 ｜ §9.4 SUP-11/13 替换五类清单：漏两句、加三表

- **位置**：`construction-plan.md:627`（SUP-11）、`construction-plan.md:628`（SUP-13）
- **问题**：
  1. 用 `artist`/`artist_name`/`account`/`artist_selection`/`review_item`/`review_decision` 六张表替换 D020-4 的五类持久数据，新增清单外的 `artist`/`artist_name`/`account`；
  2. 漏「搜索框内恢复并应用原草稿」；
  3. 漏「3 秒提示（G204）出现与消失不改任何持久数据」；
  4. SUP-13 以「上述同类快照」继承同一替换，未恢复五类清单。
- **原件依据**：`ledger/DECISION_LEDGER.md` SUP-11 原文与验收断言（第 119—122 行）、约束「清单外不新增」（第 123 行）；SUP-13 原文与验收断言（第 136、140 行）、「清单本身只在本条定义一次，SUP-13 直接引用」（第 121 行）；`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 192（G-CAND-200）、196（G-CAND-204）、189（G-CAND-197）。
- **建议改法**：SUP-11/13 行恢复五类清单原文（画师勾选集、人工待办与审核历史、抓取任务与历史成果、下载任务与已下载文件、UI 偏好）；补草稿恢复与 G204 两句；`artist`/`artist_name`/`account` 如确需保留，移到 SUP-13「已有画师数据」的独立断言并注明来源是 D003-4 而非 D020-4；抓取/下载/UI 偏好三类按 `BATCH_PLAN.md` §6 三列登记移交，写明补验批次与 seq。

### F3 ｜ §5.3「不写运行时守卫」与 CSP 强制自相矛盾

- **位置**：`construction-plan.md:289`（§5.3 开头）、`construction-plan.md:293`（§5.3 第 3 条）
- **问题**：方案先声明「两者边界如下，不写运行时守卫」，第 3 条却以 `Content-Security-Policy: connect-src 'self'` 作浏览器层强制，并写成「浏览器层面封死外部请求」。CSP 的 `connect-src` 只覆盖 fetch/XHR/WebSocket，不覆盖 `<img>`、`<script>`、`<iframe>`；B05 瀑布流必然加载外部图片。该 CSP 既不是裁定三的可观察面，也不能推出「封死外部请求」，与「不写运行时守卫」直接冲突。
- **原件依据**：`artifacts/B03/fill.json` notes[13] 第 3 条（裁定三：界面操作不触发网络请求，只读本地记录；可观察面为各行 plan 的只读/「操作前后快照不变」断言）；`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 126（G-CAND-133）plan(4)、seq 505（G-CAND-526）plan(4)、seq 500（G-CAND-521）plan(4)。
- **建议改法**：删除「不写运行时守卫」与「封死外部请求」的表述；CSP 降为部署加固，注明「只限制前端脚本发起的跨源 fetch/XHR/WS，不覆盖 img/script/iframe，不作为裁定三通过条件」；裁定三的验收仍以各行快照断言为准。

### F4 ｜ §10 C1/C3/C12 把未裁定细节并入已定裁定

- **位置**：`construction-plan.md:640`（C1）、`construction-plan.md:642`（C3）、`construction-plan.md:651`（C12）
- **问题**：用户 2026-11-04 裁定原文只有三项——C1「本机 Node + 回环 Web」、C3「`node:sqlite`」、C12「回车或点搜索才同步查一次，输入不发」。方案在「取舍」列并入未裁定的实现细节：C1「127.0.0.1 同端口／静态前端 + `/api`／不设第二个前端端口／不设代理」；C3「追加式编号 SQL 迁移／无回滚脚本」；C12「结果直接返回候选／一次提交只发一次／失败报错不自动重试」。这些细节本身不违反裁定，但被写成「已由用户裁定」，属加码，用户将不再有机会否决。
- **原件依据**：本轮任务书所载用户 2026-11-04 裁定；`artifacts/B03/fill.json` notes[13] 未载 C1/C3/C12 的裁定文本；02 依据：B02 seq 822—824（GM-212/214/215，本地后端监听/生命周期/启动路径）、`G_CURRENT_EFFECTIVE_CLEAN.json` seq 10（G-CAND-14）、66（G-CAND-72）、505（G-CAND-526）。
- **建议改法**：C1/C3/C12 的「取舍」列收窄为裁定原文；同端口/迁移方式/重试策略移入「工程实现细节（非裁定）」段，或单列 `[选择]` 并各给理由与替代方案；§0「需你裁定 0 项」相应改为「3 项已定 + 9 项 `[选择]` + 若干实现细节」。

## 4. 非阻断观察

### N1 ｜ §1.2/§9.3 引用 B02「plan 列」，实际指向在 loc 列

- **位置**：`construction-plan.md:35`（§1.2）、`construction-plan.md:615`（§9.3）
- **问题**：B02 seq 88 的「画师人工确认与禁错跨源关联约束随 B03 既有产物，不在本批重建」写在 `实现位置`（loc）列；`验收计划`（plan）列的 4 点没有 B03 指向。方案两处都写「该行 plan 列」，按字面读会得到「没有指向本批的部分」。范围本身（人工确认 + 禁错跨源关联）是对的。
- **原件依据**：`artifacts/B02/fill.json` seq 88 的 loc/plan；`artifacts/B02/rule-table.md` 第 7 行（列序：实现位置｜验收计划）。
- **建议改法**：改为「该行实现位置列中指向本批的两项」，或直接引 B02 loc 原句。

### N2 ｜ §9.4 三项 SUP 无用例名/证据位置

- **位置**：`construction-plan.md:624—628`
- **问题**：§9.1 的「用例名固定包含 seq」不适用于无 seq 的 SUP-06/11/13；§9.4 只给「本批验的」，未给可复跑的测试文件或用例名，§1.4(2)「有独立记录」没有定位。
- **原件依据**：`ledger/DECISION_LEDGER.md` SUP-06/11/13 的验收断言；方案 §1.4(2)、§9.1、§9.2。
- **建议改法**：在 §9.4 增「证据」列，用例名带 `SUP-06`/`SUP-11`/`SUP-13`（如 `sup-06-coop-review-unique.test.js`），输出落 `artifacts/B03/evidence/m4-sup06.txt` 等。

### N3 ｜ §7 否定型规则 12 行标注与 `负向` 定义不一致

- **位置**：§7 行 2、3、4、6、7、11、12、21、52、91、172、186（`construction-plan.md:372—374、376—377、381—382、391、422、461、542、556`）
- **问题**：`fill.json` loc 标「否定型规则，无正向实现位置」的 13 行中，方案只把 seq 63 标 `负向`，其余 12 行给实现文件并标 `DB`/`UI`/`SRV`；与 §7 自身「`负向` = 只验不存在，无实现文件」的图例不一致。多数行（如 seq 11/56/67 的「不新增字段」）确实是在迁移文件上验不存在，问题在列名「实现位置」会被读成要做正向实现。
- **原件依据**：`artifacts/B03/fill.json` 对应 13 行 loc；方案 §7 图例（第 366 行）。
- **建议改法**：在 §7 表头加一句「否定型规则的『实现位置』指核验其不存在的位置，不新增正向实现」；或把这 12 行的层列改为 `负向（核验位置＝X）`。

### N4 ｜ egress-whitelist 静态扫描是自设守卫，不能替代裁定三证据

- **位置**：`construction-plan.md:292`（§5.3(2)）、`construction-plan.md:672`（§11 出网白名单行）
- **问题**：`tests/unit/platform/egress-whitelist.test.js` 静态扫描 import 关系，M0 阶段无文件时为空通过；它证明的是模块依赖，不是「界面操作不触发网络请求」。
- **原件依据**：`fill.json` notes[13] 第 3 条；02 seq 126/505/500 的 plan(4)。
- **建议改法**：保留为工程守卫，但注明「不作裁定三的通过条件；M0 空通过不计证据」；裁定三仍用各行快照断言。

### N5 ｜ §5.3 提交档把「点下载（B06）」与 C12 并列

- **位置**：`construction-plan.md:300`
- **问题**：表中「提交」档同时列「搜索框回车/点搜索」与「点下载（B06）」，并统一标「是，一次请求」。C12 只授权搜索提交；下载出网由 B06 自身规则承载，不应被读成 C12 的授权范围。
- **原件依据**：C12 裁定原文；`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 588（GM-288）与 B06 seq 738（GM-317）。
- **建议改法**：把「点下载（B06）」单列一行并注明「出网依据在 B06，不属 C12」。

### N6 ｜ §10 头部 notes[3] seq 列表漏 568

- **位置**：`construction-plan.md:636`
- **问题**：notes[3] 是 12 项、13 行；头部列了 12 个 seq（122/467/539/540/560/550/551/565/567/578/591/592），漏 `568`，而 C9 又引 notes[3](9)（seq 568）。
- **原件依据**：`fill.json` notes[3](9)。
- **建议改法**：补 `568`，写成「12 项（13 行）」。

### N7 ｜ §10 C9 的「理由」只是指针

- **位置**：`construction-plan.md:648`
- **问题**：C9 理由写「notes[3](9) 已选『各自独立存储』的落地形态」，这是引用而非理由；未说明为何用两张表而不是同表两列。
- **原件依据**：`fill.json` notes[3](9)；02 seq 568（GM-014）。
- **建议改法**：补一条理由（如「两张表可用快照差集直接验『抓取集合不因勾选变化』；同表两列在读侧误用一位即静默耦合」）。

### N8 ｜ §3.3「全部跨域调用点」只列 2 条

- **位置**：`construction-plan.md:206—216`
- **问题**：§3.3 声称「全部跨域调用点（新增一处就在这里加一行）」，只列 `library/scanner → identity/repository` 与 `library/removal → 各域 clearForArtist`；`artist-panel/query.js` 对四域的只读查询（§3.1 明写允许）未登记。
- **原件依据**：方案 §3.1 模块表、§3.2 第 3 条、§3.3 标题。
- **建议改法**：把 `artist-panel/query.js → identity/attribution/account-health/library 的只读查询` 补为一行，或把 §3.3 标题改为「写路径跨域调用点」。

### N9 ｜ §7 行 104（seq 493）主落点给 theme.js，功能部分无落点

- **位置**：`construction-plan.md:474`
- **问题**：seq 493 的 loc 是「作品审核页的样式来源」，给 `theme.js` 与 loc 相容；但该行 plan(3) 还要求保留审核页既有筛选、逐条卡片、Y/P 链接、作者 UID、结论下拉、备注、刷新与 JSON 导入导出，这些功能在 `theme.js` 无落点。
- **原件依据**：`fill.json` seq 493 loc/plan；`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 493（G-CAND-514）。
- **建议改法**：主落点改 `web/review/ReviewWorkbench.vue`（或 `ReviewItem.vue`），`theme.js` 作次落点；或把 plan(3) 的功能清单指向 §6.3 三文件。

### N10 ｜ §2.5 probe-runner 描述与 §7 行 29/30 落点不一致

- **位置**：`construction-plan.md:134`（§2.5 probe-runner「调度、离线补检一次、7 天复检、作废与审计」）vs `construction-plan.md:399—400`（§7 行 29 seq 150、行 30 seq 151 均落 `probe-plan.js`）
- **问题**：seq 150 loc 是「探活计划的重排逻辑：离线补检一次与锚点重设」，seq 151 loc 是「探活调度的复检间隔：7 天复检队列」，两行落 `probe-plan.js` 与 loc 相容；但 §2.5 把「离线补检一次」「7 天复检」写进 `probe-runner.js`，同一职责两处归属。
- **原件依据**：`fill.json` seq 150/151 loc；方案 §2.5、§7。
- **建议改法**：§2.5 的 `probe-plan.js` 补「离线补检的间隔重排、7 天复检节奏」，`probe-runner.js` 只留「调度执行、在途作废、审计」。

### N11 ｜ §0 他批依赖漏 B10

- **位置**：`construction-plan.md:20`
- **问题**：§0 列 B02/B04/B05/B06/B08，漏 B10；§13.1 有「B03 → B10 图库根与端口设置界面」。
- **原件依据**：方案 §13.1；`fill.json` notes[7]（seq 579 备份记录归 B07）。
- **建议改法**：§0 补 B10（或写「见 §13.1 全表」）。

### N12 ｜ §8 M1 含 seq 555（UI），出口只写单元/集成

- **位置**：`construction-plan.md:575`
- **问题**：M1 范围含 seq 555（GM-170，主落点 `SearchCandidates.vue`/`SourceManagerModal.vue`，层 UI），出口只写「绑定仲裁、命名、归档、冲突检测的单元与集成绿」，未提 Playwright。
- **原件依据**：`fill.json` seq 555 loc；方案 §7 行 140、§9.1。
- **建议改法**：M1 出口补「seq 555 的 Playwright 用例绿」，或把 555 移到 M5（展示面）。

### N13 ｜ §10 C11 不内置 AI，seq 490 plan(1) 无实现对象

- **位置**：`construction-plan.md:650`
- **问题**：C11 只做建议接收端点、不内置模型、不联网；seq 490 plan(1) 要求「『其他，见备注』作为交给 AI 处理的任务入口……由 AI 流程读取处理」。B03 没有 AI 流程时，该任务的可观察状态（待处理/不自动裁决）未写。
- **原件依据**：`fill.json` seq 490（G-CAND-511）loc/plan；02 seq 490 原文「由 AI 流程读取处理」。
- **建议改法**：C11 补一句「无外部 AI 时，任务以『待 AI 处理』持久保存，不自动裁决、不转普通人工待核；外部流程经 `POST /ai-proposals` 写入建议」，使 seq 490 plan(1) 的路由断言有对象。

### N14 ｜ §6.2「社团徽记」与 seq 480 的禁止项边界不清

- **位置**：`construction-plan.md:335`（§6.2 ArtistRow.vue）、`construction-plan.md:461`（§7 行 91 seq 480）
- **问题**：§6.2 写 ArtistRow.vue 承载「社团徽记」，未限定「仅社团行、位于社团名称左侧」；seq 480 原文禁止「个人画师条目及其详情展示所属社团」「添加成员角标」；seq 512（G-CAND-533）才要求「社团类型标识放在社团名称左侧」。执行席若按「徽记」在画师行加角标，即违反 480。
- **原件依据**：`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 480（G-CAND-501）第 1 段、seq 512（G-CAND-533）第 1 段、seq 474（G-CAND-495）第 1 段。
- **建议改法**：§6.2 改为「社团类型标识（仅社团行，位于社团名称左侧；画师行不显示所属社团/成员角标）」；§7 行 91 注明「核验不存在的位置，不新增正向展示」。

### N15 ｜ §7 行 37（seq 158）未标 PENDING 边界

- **位置**：`construction-plan.md:407`（§7 行 37）、`construction-plan.md:150`（§2.5 profile.js）
- **问题**：seq 158 的 plan(4) 明写「各平台允许何种具体稳定 ID/网址和无账号页面的判定细则尚 PENDING；纯 Grill，无源码变更」，本批不填；方案把 `profile.js`（P/Y/D 分支）列为主落点，未注明只做已知部分、PENDING 细则不得自拟。
- **原件依据**：`fill.json` seq 158 loc/plan(4)；`02/G_CURRENT_EFFECTIVE_CLEAN.json` seq 158（G-CAND-165）末句。
- **建议改法**：§7 行 37 或 §2.5 profile.js 加「仅实现已明确的主页/标识解析；PENDING 细则返回『不确定』，不得自拟阈值」。

## 5. 已核通过项（摘要）

- **哈希/字节/行数**：三份候选与任务书一致；方案 53198 B / 736 行。
- **§7 落点表机械一致性**：196 行 / 196 个 seq；与 `fill.json` 的 rows 键序、序号、seq、规则 ID 逐行一致（0 处不符）；无重复、无缺行；43 个文件路径均在 §2.5 内。
- **§8 覆盖**：M1—M6 的 seq 并集 196，无重复、无遗漏；与 `SCHEDULE.md` B03 A 块 126/29/28/13 一致。
- **§0 依赖计数**：服务端 0、前端 2、构建 3、测试 1，与 §2.4 一致。
- **§2.2 版本**：`vue@2.7.16` + `vuetify@2.7.2` 与冻结脚本第 380—381、395 行逐号一致；`vue-i18n` 未引入不构成视觉基线冲突（本批无 i18n 规则）。
- **5 个改动行回 02**：seq 58（只读冲突，conflicts.js）、63（负向，提醒类型清单）、158（P/Y/D 分支，profile.js）与 loc/plan 相容；seq 173/480 的层标注见 N3/N14。
- **裁定一**：§5.5 的两处入口（`SearchCandidates.vue` 候选确认、`SourceManagerModal.vue` 来源管理弹窗）与 `fill.json` notes[13] 第 1 条逐字一致；`PATCH`/`DELETE /accounts/:id` 作为入口②内编辑，与 notes[14] SR2-B02 的收窄一致；未发现第三条人工绑定入口。
- **裁定三 / C12 边界**：§5.3 的「自动档不出网 / 提交档一次检索」与 notes[13] 第 3 条 + C12 同向；CSP 问题见 F3，下载并列见 N5。
- **§12 负向清单**：未预置 S04、F13、下载执行、备份迁移、设置页、瀑布流、卡片、预览、封面缓存、相似度、来源适配器、排除项；§2.5 目录、§5.1 端点表、§6.1 壳结构三处核对一致。
- **§5.1 端点表**：无删除本地原图、触发抓取、暂停/取消任务、批量添加画师、分组/关注、私人备注、识别请求队列；与 GM-272（seq 587）、seq 10/12/67、C12 一致。
- **§9.3 B03-R1 范围**：人工确认 + 禁错跨源关联两项与 B02 seq 88 的 B03 指向一致；证据文件 `b03-r1-seq88.test.js` 命名可定位 seq 88；引用列名问题见 N1。
- **三支校验器**：`verify-batch-plan` PASS V1—V7、`verify-schedule` PASS（55 项 / 1120 条）、`verify-batch-table B03` PASS（T1—T7）。

## 6. 未核验项与限制

- 本轮未把 196 条规则的 `fill.json` plan 断言逐条与 02 原文做全文比对；按「方案陈述回原件」的方式，逐节核了 §1—§15，并对 5 个改动行、§9.3/§9.4、§10、§5.3/§5.5、§7 的否定型行与关键落点回原件。其余行的原文逐字一致性由 `rule-table.md` 两审与 `verify-batch-table` T4 承载，本轮只核方案落点与其相容性。
- 本批无产品代码，§9 的证据均为计划，不是运行结果；本轮无法验证任何「已实现」断言（`fill.json` 196 条均为「未实现」，与 `src/`、`tests/` 不存在一致）。
- 未读 `05`/`07`/`08`/`10`、`03_按模块检索`、tag `pre-redo-2026-11-03`、旧工程、旧补丁链。
- 本报告不构成二审；按 `AGENTS.md` §5，只有一审 PASS 且候选一致才可提交二审。本轮为 FAIL，二审不应启动。
