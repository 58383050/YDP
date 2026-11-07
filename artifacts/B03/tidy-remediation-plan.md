# tidy 整改方案（S1—S6 体检后续；v1.6，只出方案，不写产品代码、不删任何文件）

> 本文件是**方案**，供一审/二审审查合理性、最后交主控汇总请用户逐项点头；**获批前不执行任何删除/拆分/改名/产品改动**。
> 本轮唯一产物就是这份文档（外加镜像内的只读测算辅助文件 `tidy-s1-split*.cjs`/`.txt`、`tidy-refine.cjs`、`tidy-s4-refined.json/.txt`、`tidy-s3*.cjs`、`tidy-s6.cjs`、`tidy-extract.cjs`、`tidy-digest.cjs` 等分析脚本与数据，均非产品代码、均落在镜像 `D:\tmp\b03r7-exec-k1`）。
> 仓库 `D:\program files\tools\codeg-YDP` 本轮**只读**，未做任何写入；体检轮**发现清单**见 `tidy-s1-s6-report.md`（append-only；**仅为发现来源 evidence，不是判据 criteria**，见 §0.5 判据声明）。
> 方案只回答「改什么文件、怎么改、怎么验、怎么回滚」。凡涉及规则内容，一律以 `seq` / `G-CAND-*` / `原件路径` / `裁定编号` 指回权威来源，**不复述规则正文**（判据回原件/裁定）。
> 原件未定的工程选择统一在 §9 登记（每项含理由与替代方案），正文以「登记项 Qn」引用。

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 0. 本轮性质、输入、纪律与实测偏差

### 0.1 性质与硬约束

- 体检已完成（**发现清单** `tidy-s1-s6-report.md` r1，S1=3 / T5-1=5 / S2=10 / S3=4 / S4=249 / S5=10 / S6=3；**仅为发现来源，不作任何「怎么验」的最终对照物**），本轮进入「出整改方案」阶段。
- 本轮**只出方案**：不写产品代码、不删文件、不拆分、不重命名、不改断言、不碰仓库；镜像内的 S1/S3/S6 复核与 S4 精修均为只读测算。
- 清单交用户点头后才开工（预置单 §2 首行、§3 禁止项 4「主控不得代裁」）。§1—§8 每一批均标注「**未执行，待用户点头**」。
- 删除/拆分若导致用例失败，按预置单 §3 禁止项 3 与 r17 口径：**停下报 BLOCKED，不得改断言凑绿**。

### 0.2 输入与数字口径

| 输入 | 位置 | 用途 |
|---|---|---|
| 体检报告（**发现来源，非判据**） | 镜像 `tidy-s1-s6-report.md` | 七节发现清单、切分点线索、偏差登记；不作验收对照物 |
| S1 实测 | 镜像 `tidy-s1.json`（82 文件 / 3 超标） | 拆分范围 |
| S1 切分测算 | 镜像 `tidy-s1-split.txt` / `-split2.txt` / `-split3.txt` | 逐份字节、test 块数、边界合法性 |
| S2 实测 | 镜像 `tidy-s2.json`（98 导出 / 475 import / 10 仅-tests） | 零引用表 |
| S3 实测 | 报告 §S3 + 本轮 `grep -rn`（`tidy-s3.cjs`/`tidy-s3b.cjs`） | 重复表、seq 映射 |
| S4 实测 | 镜像 `tidy-s4.json`（914 注释 / 653 留 / 246 候选 / 3 草稿） | 精修底本 |
| S4 精修 | 镜像 `tidy-s4-refined.json` / `.txt` | 246 条逐条判定（v1.3 逐块复扫：留 226 / 删 20 块·21 行）、20 块拟删精修表；逐块复扫落盘 `tidy-block-rescan.json/.txt` |
| S5 实测 | 镜像 `tidy-s5.json` / `.log`（10/10、10/10、9/10、10/10） | 垃圾测试判定依据 |
| S6 实测 | 镜像 `tidy-s6.cjs` 输出（150 行 / 11832 B） | AGENTS.md 压缩底本 |
| T5-1 | 镜像 `tools/verify-readers.mjs`、`t5-reverse.json`/`.log` | 工具与反向验证证据 |
| 全树基线 | 镜像 `tidy-baseline.json`（82 文件 / 464292 B） | 变异/测算前后逐字节复核 |
| 权威编排 | 仓库 `artifacts/B03/prove-it-tidy-接入-预置.md` §2/§4/§5、tidy 技能原件 | 阶段顺序、验收 gate |
| 唯一入口 | 仓库 `AGENTS.md` §1—§7 | 分区、重做协议、协作、校验链 |

所有数字以已落盘 `*.json` / 报告实测为准，**未重跑已完成的扫描**（S2/S4/S5 全量扫描、T5-1 基线、全树哈希均沿体检轮落盘值）。

### 0.3 与任务文字/预置单的实测偏差（可核事实，先列，不得静默写一致）

| # | 来源文字 | 本轮实测 | 证据 | 方案处置 |
|---|---|---|---|---|
| D1 | 本任务「renamer.test.js → 建议 4 份」；体检报告 §S1 亦按 4 组给切分点 | **4 份不达标**：`renamer-rollback.test.js` 含头 **30461 B > 20000**；5 份非唯一切法——体检口径（回退族切 2）留 1 份 **20739 B** 超标，Q1 替代①切法（边界 423—636/637—938）最大 **18304 B** 亦满足阈值；**6 份为已选方案**（最大 13540 B），取它凭规则族内聚 + 余量充分，非唯一达标份数（二审 SN-TIDY-P14-01 措辞据实化） | `tidy-s1-split.txt` / `-split2.txt` / `-split3.txt`（逐份含头字节、边界均为 `test()` 起点） | §1 按 6 份出方案，登记项 Q1 说明份数选择与替代；不静默沿用 4 份 |
| D2 | 本任务「草稿 3 份删除（git 有历史）」 | 3 份草稿**仅在镜像根目录**，仓库无此文件、`git ls-files` 0 命中、**git 无历史** | `ls D:\tmp\b03r7-exec-k1`（298695 / 332650 / 410 B）；`git ls-files` 与 `find` 仓库均 0 命中 | §4.2 回滚方式改为「删除前字节快照」，登记项 Q7；不写「git 有历史」 |
| D3 | 本任务草稿名 `r17-snip-old.txt` | 实测文件名 `r17-snip-s65-old.txt`（410 B）；另有 `r17-snip-s65.txt` 等 8 份同族快照**不在删除清单** | 镜像 `ls`；体检报告 §S4 记为 `r17-snip-s65-old.txt` | §4.2 按实测名登记，删除清单只含 3 份，不误删同族 8 份 |
| D4 | 预置单 §T2「`tmp_q.py`（untracked 遗留，M2 收口时已登记待用户处置）」 | `tmp_q.py` **已被 git 跟踪**，随提交 `aaf9a3b` 入库，295 B，内容为一次性读取 `fill.json` 行 472—478 并打印的查询脚本 | `git ls-files --error-unmatch tmp_q.py`、`git log --oneline -- tmp_q.py`、`git check-ignore`（未 ignore） | §6.3 处置意见按「已跟踪」写，回滚用 `git restore`；登记偏差 |
| D5 | 体检报告 §S1「renamer 26 个 test 块 / runner 21 个 test 块」 | `grep -n '^test('` 复核：**renamer 27 块、runner 20 块**（account-buttons 20 块不变） | 本轮 `grep -n '^test('` 三文件输出；`tidy-s1-split.txt` 逐份 test 块数 | §1 按实测 27/20/20（合计 67 块）作拆分守恒口径；不改写体检报告 |
| D6 | 本任务「S3 三个重复项 a/b/c」；体检报告 §S3 产出 **4 组** | 报告组 2（尺寸 2px/6px 硬编码）与组 1（色值硬编码）同型，同属 e2e 数值字面量 vs token，合并入 a 作「a′ 同型」；4 组 → 3 处置项 | 报告 §S3 表 4 行；本轮 `grep` 尺寸/色值行号 | §3 按 a（含 a′）/ b / c 三项写，组号对照登记，不丢任何一组 |
| D7 | 本任务「S5 改名→通过 10/10」（承体检任务文字） | 落盘 `tidy-s5.json` 为 **cOk=9**（#3 `buildRepairPlan` 改名相位 `exit=1 fail=2`）；根因是变异工具改到了 `return { items }` 的**简写公开键**、动了对外契约，非垃圾测试、非产品缺陷 | 体检报告 §S5 / §0 D2；`tidy-s5.json` | §8 编排中不把 9/10 当 10/10；无效实验只撤销判定效力（D7），权威验收项由 **D12 补做有效实验**收口：S1 拆分批（本编排 B2）后重做有效内部改名变异 → 测试通过 → 逐字节还原核哈希（§8.3 G2 前置项；v1.5 SR-TIDY-P14-B03） |
| D8 | 预置单 §S6/§T4「AGENTS.md ≤100 行，现 67」 | REPO `AGENTS.md` 实测 **150 行 / 11832 B** > 100 | 体检报告 §S6 / §0 D3；`tidy-s6.cjs` | §6 按 150→≤100 出压缩法；「现 67」不成立 |
| D9 | 预置单 §T5-1 反向验证字面验收「加回 4 键必须报 4 条 ZERO_READER；删掉必须 PASS」 | 组 A 因「按属性名全局计数」的漏报侧未单列 4 条；基线本身 `FAIL hits=5`，删回不会变 PASS。组 B 用唯一探针键逐键检出（每次 +1）、8 次探针全部逐字节还原 | `t5-reverse.log` 末段（§7 逐字引用） | §7 集成前 gate 改用「删 5 键后工具 PASS」，登记项 Q10；不谎报字面验收已过 |
| D10 | 预置单 §4 gate-2「277（unit+integration）」 | r17h 删检后实测 **276**（`r17h-counts.json`：nodeTests 276 / nodePass 276 / fail 0）；§8.3 gate-2 已括注「整改后实测，预期仍 276」 | `r17h-counts.json` / `r17h-node.log`；预置单 §4 gate-2 原文 | §8.3 gate-2 按实测 276 执行并标注 D10；本条口径归属（预置单 277 vs 实测 276）**待一审/用户裁定**（一审 N-1） |
| D11 | 方案 v1.4 §0.5/§1.3/§3.3/§8.3/附录 B 曾要求更新只读原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 的「实际证据/状态」列 | 违反 `AGENTS.md` §1 只读边界（二审 SR-TIDY-P14-B01）：执行者无法同时遵守更新指令与只读约束 | 二审报告 §四-B01；矩阵冻结 SHA256 `85bbd370b8ea4c34040a4c5ab309e0a2e9d203970b4fd5c0ee7e7cceb54ec744` | v1.5 删除全部针对原件的更新指令；原件字节不动，对应规则 ID/行号仅作对照引用；实施证据写入 `artifacts/B03/tidy-evidence.md`（引用原矩阵规则 ID/行号作对照列，不复制规则事实、不充当新权威）；本条列入 P0 |
| D12 | 预置单 §5 S5 权威验收项「只改内部变量名，测试必须照样通过（否则是实现耦合）」尚无有效证据：体检 #3 实验改到 `return { items }` 公开键、属无效实验（D7） | 二审 SR-TIDY-P14-B03：识别无效实验只撤销其判定效力，不证明验收项通过；证据完成前该项保持待完成，不得 G2 收口 | 二审报告 §四-B03；`tidy-s5.json` cOk=9 | S1 拆分批（本编排 B2）后重做**有效**内部改名变异（选真内部变量、公开键与行为不变）→ 全量测试（276/20/1 口径）必须通过 → 逐字节还原并核哈希；证据落 `artifacts/B03/`，作为 G2 前置项列入 §8.3 gate 清单与 P0；不重跑无效 #3、不改产品基线、不放宽消费者断言 |

> **偏差裁定标注（用户 2026-11-07）**：§0.3 表中 **D1（Q1 renamer 拆 6 份）、D2/D3（Q7 草稿仅镜像、git 无历史）、D4（Q13 tmp_q.py 已跟踪）、D9（Q10 T5-1 反向验证口径）、D10（gate-2 计数 277 vs 实测 276）共 5 处实测偏差维持如实列出，不静默改成与任务文字一致，统一标注「**待一审/用户裁定**」**；D5—D8 为可核事实登记，交审查复核。体检报告在此表中仅作发现来源（§0.5）。v1.5 按二审补登 **D11/D12**（SR-TIDY-P14-B01/B03 整改：D11 为 v1.4 曾含更新只读原件的越界指令、v1.5 已删除；D12 为 S5-#3 有效实验补做安排），列入 P0。

### 0.4 全局纪律（每批必须）

1. 每批开工先记录 `git rev-parse HEAD` 与本批涉及文件的字节/SHA256；收工复核「仅授权文件被改」。
2. 每批验收固定同一组命令（§8.2 口径）；任何计数变化都要有对应改动的因果解释，否则停下。
3. `tools/` 任一逻辑改动属**内容层**（`AGENTS.md` §5 重审触发线），必须回一审、一审 PASS 且候选一致才可二审。
4. 不得为跑绿改断言、不得用截图替代断言、不得在 `src/` 增加任何输出（预置单 §3 禁止项 1/2/3/5）。
5. 镜像只作测算/变异/对照；**产品代码、测试、文档的整改落仓库**（获批后由主控授权施工）；镜像草稿清理只在镜像。

### 0.5 判据声明（用户 2026-11-07 裁定，优先级最高）

> **本方案的验收判据 = 权威验收链**（下列原件/裁定/登记/断言/验收单），`tidy-s1-s6-report.md` 与 `tidy-s*.json` 只是**发现清单（evidence）**，不是判据（criteria）。方案里任何「怎么验」若以体检报告/体检结论为最终对照物都是错的；全文所有「体检报告 §x」「报告组 n」「体检结论」等字样一律按**发现来源**读，本轮已逐节补「验收锚点」把对照物钉回权威链。

| 权威验收链环节 | 具体载体（仓库，只读） | 验收锚点指向 |
|---|---|---|
| 规则原文 | `ledger/rules.jsonl`（seq → id → `02_现行规则原件_已修正/` 对应 JSON 原文逐字） | 逐条回原件核对，不重述规则正文 |
| 判定/移交/裁定登记 | `artifacts/<批次>/fill.json` 的 `rows[seq].plan/.ev/.status` 与 `notes[]`（本方案相关 seq 全在 `artifacts/B03/fill.json`；`notes[13]` 为用户 2026-11-04 三条功能裁定原文） | 拆分/收拢前后**覆盖数不减少、seq 覆盖不丢** |
| 验收矩阵 | `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`（536 行；列含 `验收计划 / 实际证据 / 状态`） | **原件字节不动（只读对照，D11）**；对应规则ID 行号（如 G-CAND-151 第 145 行 … G-CAND-192 第 185 行；GM 族以 `ledger/rules.jsonl` + fill.json 为键）仅作**对照引用**；本轮实施证据写入 `artifacts/B03/tidy-evidence.md`（引用原矩阵规则 ID/行号作对照列，不复制规则事实、不充当新权威；v1.5 SR-TIDY-P14-B01） |
| SUP 断言 | `ledger/DECISION_LEDGER.md` §2（SUP-01…SUP-15 逐条：原文/缺口/载体批次/验收断言）；登记见 `artifacts/rule-ledger/grill-coverage-r1.md` §10 | prove-it（§8.3）逐条勾选，整改不得削弱其 02 承载/原文/断言/批次归属 |
| prove-it 验收单 | `artifacts/B03/prove-it-tidy-接入-预置.md` §4 gate 六条、§1 P1—P4、§5 S1—S7 判据与 S7 总顺序 | 截图 ≥27、控制台错误 0/pageerror 0 + 注入 `console.error` 反向验证、四行交付，逐条勾选 |
| 最高要求五项 | `AGENTS.md` 最高要求段（本方案 §判据 逐字照抄） | 第 4 项原文「不放无调用方的公开面」为 §2/§7 的直接判据；五项为全方案「自证不违反第 2—5 项」的判据 |
| 审核链 | `AGENTS.md` §5（一审/二审、重审触发线、派单带五项） | 内容层改动须回一审、一审 PASS 且候选一致才可二审 |

> 本轮修订方式：§1—§9 每节「怎么验」末尾加一行「**验收锚点：…**」指向上表具体条目（seq 号 / 断言编号 / 验收单条目）；§0.3 的 5 处实测偏差（D1/Q1、D2·D3/Q7、D4、D9/Q10、D10）维持如实列出、标注「待一审/用户裁定」；体检报告引用一律降格为发现来源。

---

## 1. S1 拆分 3 个超标文件（改什么/怎么改/怎么验/怎么回滚）

**改什么**：`tests/integration/library/renamer.test.js`（56843 B）、`tests/e2e/account-buttons.spec.js`（22593 B）、`tests/integration/account-health/runner.test.js`（20300 B）。
**未执行，待用户点头。**

### 1.1 拆分份数与切分点（发现来源：体检报告 §S1 切分点线索；切分点是否合法以 `test()` 块守恒与 `ledger/rules.jsonl` seq 覆盖为准）

份数与逐份字节均由 `tidy-s1-split*.cjs` 按仓库真实字节测算（含头重复 = 每份复制 1 份 1—16 行/1—58 行/1—10 行的 import 头）：

| 原文件 | 原字节 | 份数 | 新文件 | 行段 | test 块 | 含头估字节 | 归属（seq / 规则族） |
|---|---|---|---|---|---|---|---|
| renamer.test.js | 56843 | **6** | `renamer-core.test.js` | 17—226 | 8 | 11471 | 565/567/589/590/591/593 基础族 |
| | | | `renamer-subdir.test.js` | 227—422 | 6 | 10561 | D019:36/42/43 子目录族 |
| | | | `renamer-rollback-unique.test.js` | 423—607 | 5 | 10339 | GM-006 / seq 565 真实 UNIQUE、事务注入、删源失败、双故障、UndoFailure |
| | | | `renamer-rollback-undo.test.js` | 608—721 | 2 | 7816 | GM-291 / seq 591 回退失败原样上抛、continueOnOldDir 承诺 |
| | | | `renamer-rollback-terminal.test.js` | 722—938 | 4 | 13540 | GM-291/293 失败终态统一闸门、一次性枚举收复、直接重试 |
| | | | `renamer-removal.test.js` | 939—1032 | 2 | 6201 | GM-061/175 移除清理族 |
| account-buttons.spec.js | 22593 | 2 | `account-buttons-visual.spec.js` | 59—239 | 11 | 12216 | G-CAND-182…192 视觉/色值/尺寸族（174—184） |
| | | | `account-buttons-interaction.spec.js` | 240—398 | 9 | 12791 | 裁定三 + r4/r5/r6 交互·持久化·真实 DB 写（144/145/162/184） |
| runner.test.js | 20300 | 2 | `runner-core.test.js` | 11—209 | 13 | 11459 | 152/166…144 基础探活规则族 |
| | | | `runner-evidence.test.js` | 210—374 | 7 | 9598 | r3/r4/r7 证据族（作废审计、429、重启读回、timeout/读错误收口） |

- 每个切分起点经 `tidy-s1-split3.cjs` 校验**恰为 `test(` 块起点**（不切块中间）；test 块守恒 27+20+20 = **67 块**，拆分后仍 67 块。
- 拆分后合计（含头重复上界）：renamer **59928 B**、account-buttons **25007 B**、runner **21057 B**；三文件合计 **105992 B**，原合计 99736 B，头重复开销 6256 B。**这是上界估算**：按 §1.2 把共享头收拢到既有夹具后，每份头更短，实测总字节应 ≤ 该值。
- 与体检报告（**发现来源**）§S1 的 4 组切分点对照：core(8)/subdir(6)/removal(2) 三组原样沿用；报告的第 3 组「`:423…:877` GM-006/291/293 回退与有界重试族」按 GM 规则族细分为 3 份（unique/undo/terminal），正是 §0.3 D1 的修正。**不压缩、不生成代码绕过、不改一条断言**（预置单 §S1 判据）。

### 1.2 import 收拢（登记项 Q2、Q3）

- 现头（renamer 1—16 行）：`node:test` / `node:assert/strict` / `node:fs` / `node:path` + `./_fixture.js` 的 `libraryFixture, makeFolder, listTree, manualScheduler` + 本地 `const A/B/C` 与 `function hashSet(root)`。
- 收拢法：把 `A`、`B`、`C`、`hashSet` 作为 4 个导出**移入既有** `tests/integration/library/_fixture.js`（该文件已是 6 份与其它 library 集成用例的共享夹具，已导出 `manualScheduler`/`libraryFixture` 等）；10 份新文件按各自块实际用到的标识符收拢 import（`grep` 逐组实测见 `tidy-s1-split*.txt` 与本轮 `node -e` 分组命中）。
- 逐份 import 归属（本轮 `node -e` 按分组逐标识符实测命中数，**未命中者不 import**）：
  - core：`test, assert, fs, path` + `libraryFixture, makeFolder, listTree, manualScheduler, A, B, C, hashSet`（A=9/B=6/C=3）
  - subdir：`test, assert, fs, path` + `libraryFixture, makeFolder, listTree, A, B, C, hashSet`（A=8/B=7/C=8；`manualScheduler` 0 命中不 import）
  - rollback-unique：`test, assert, fs, path` + `libraryFixture, listTree`（`makeFolder`/`manualScheduler`/`hashSet`/A/B/C 全 0 命中，均不 import）
  - rollback-undo：`test, assert, fs, path` + `libraryFixture, makeFolder, listTree, manualScheduler, A, B`（A=3/B=1）
  - rollback-terminal：`test, assert, fs, path` + `libraryFixture, makeFolder, listTree, manualScheduler, A, hashSet`（A=4）
  - removal：`test, assert, fs, path` + `libraryFixture, makeFolder, listTree, manualScheduler, A, B`（A=2/B=2）
  - 两份 spec：`@playwright/test` + `./fixtures/m3-env.js` 按各自块用到的导出收拢；`FAULT/IDENTITY/LIGHT_BG` 等常量随 visual 份、交互份各自只留用到的（不复制未用常量）。
  - 两份 runner：`node:test` / `node:assert/strict` + 4 个 server import + `./_fixture.js` 按块命中收拢。
  - 这样每份头比原 617 B 更短，§1.1 的「含头估字节」是**上界**；验收以实测逐份字节为准。
- **不在 10 份里各复制一份共享定义**（否则同一事实多处表示，第 5 项）；**不新建** `_renamer-helpers.js` 之类无独立调用方的文件（第 4 项）。
- 切分边界以 `test('…')` **标题为锚**，报告里的行号只作定位参考（登记项 Q3）：因为 §4 删注释会使行号漂移，按标题拆分才稳。

### 1.3 怎么验

1. `git ls-files -- src tests` 逐文件 `git cat-file -s HEAD:<f>`：10 份新文件**每份 < 20000 B**，原 3 份不再入库。
2. `grep -c '^test('` 逐份合计 = **67**；`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 计数 **276/276 fail 0**（拆分不改块数）。
3. Playwright：`node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons-visual.spec.js tests/e2e/account-buttons-interaction.spec.js --reporter=list` → **20 passed**；smoke 仍 **1 passed**（拆分使原单文件命令失效，**验收命令必须同步更新为指向 2 份 spec**，见 §8.2）。
4. `vite build` exit 0；三条 `verify-*.mjs` 末行 PASS；`grep -rn "const A =\|function hashSet"` 在 `tests/integration/library/` 仅 `_fixture.js` 1 处（共享定义唯一）。
5. 逐份 UTF-8 / LF / 无 BOM / 往返一致；`git diff` 仅授权文件（原 3 删、10 份新增、`_fixture.js` 追加导出）。
6. **验收锚点**：`ledger/rules.jsonl` 对应 seq 规则原文逐字回 `02_现行规则原件_已修正/` 核对（GM-006=565 / GM-008=567 / GM-289=589 / GM-290=590 / GM-291=591 / GM-293=593，件在 `GM_F02.json`；G-CAND-183/184/187/190/192 = seq 175/176/179/182/184）；`artifacts/B03/fill.json` `rows[seq].plan/.ev/.status` 与 `notes[13]` 三条裁定的判定/移交登记覆盖数不减；`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 原件字节不动（只读），对应规则ID 行（G-CAND-151 第145行 / 152 第146行 / 159 第153行 / 169 第163行 / 183 第176行 / 184 第177行 / 187 第180行 / 190 第183行 / 192 第185行）仅作对照引用，拆分实施证据写入 `artifacts/B03/tidy-evidence.md` 对照列（偏差 D11，v1.5 SR-TIDY-P14-B01）；67 个 test 块逐块对得上 seq 标题。**拆分前后 seq 覆盖不丢**；体检报告仅为发现来源，不作验收对照物。

### 1.4 怎么回滚

- 仓库侧：`git restore` 原 3 个文件（HEAD 有历史）+ 删除 10 份新文件 + 反向应用 `_fixture.js` 的 4 个导出追加。
- 验收命令若仍在旧单文件路径，先恢复旧命令口径再回滚；单批失败不带病进入下一批。

### 1.5 自证不违反第 2—5 项（每项改法逐条）

- **第 2 项 模块化**：10 份只依赖 `node:*`、`./_fixture.js`、`src/server/*`（既有单向依赖），份与份之间互不 import；共享夹具仍是 `tests → fixture` 单向；领域代码零改动。**不违反**。
- **第 3 项 禁止补丁套补丁**：纯搬迁，test 块逐字搬运、无覆写/旁路/兼容层/新增机制；不建「拆分适配层」，不留原文件残壳。**不违反**。
- **第 4 项 禁止给不存在的东西加判定**：不新增校验、公开面、不可达分支或回退；`_fixture.js` 新增的 4 个导出每一都有 ≥1 个真实消费者（10 份中至少 5 份），不是无调用方公开面。**不违反**。
- **第 5 项 良好修改空间**：按功能族切分，改一条规则只动对应 1 份；共享头单一表示（不复制 6 次）；标题锚点使后续注释增删不必重算行号。**不违反**。
- **第 1 项 功能完整**：67 个 test 块、seq 标题逐字保留，覆盖零变动（验收第 2 条守恒）。**不违反**。

---

## 2. T5-1 五条零读者键删除（改什么/怎么改/怎么验/怎么回滚）

**改什么**：仅 `src/server/library/repair.js` 一个文件，删除 5 条 `ZERO_READER` 键及其现在成为死代码的局部变量；**不删 `buildRepairPlan` / `applyRepairPlan` 两个导出**（它们是 §5 的 TEST_ONLY、有 tests 读者）。
**未执行，待用户点头。**

### 2.1 怎么改（逐处，带行号）

| # | 位置 | 现状 | 改法 |
|---|---|---|---|
| 1 | `repair.js:39` | `fileName: path.basename(c.sourceRelPath),` | 整行删除 |
| 2 | `repair.js:43` | `expectedSize: size,` | 整行删除；连带删 `:25 let size = null;` 与 `:30 size = buf.length;`（`size` 此后无读者，`buf` 仍供 `:31` 摘要使用，保留） |
| 3 | `repair.js:55` | `if (approved !== true) return { applied: 0, reason: 'not_approved', operations: [] };` | 删 `, operations: []`，返回 `{ applied: 0, reason: 'not_approved' }` |
| 4 | `repair.js:88` | `return { applied: moves.length, reason: 'applied', operations: moves.map((m) => m.item.targetRelPath) };` | 删 `, operations: moves.map(…)`，返回 `{ applied: moves.length, reason: 'applied' }`（`moves` 仍被 `:77/:82/:90` 使用，保留） |
| 5 | `repair.js:94` | `return { applied: 0, reason: err.message, operations: [] };` | 删 `, operations: []`，返回 `{ applied: 0, reason: err.message }` |
| 6 | `repair.js:20—21` | 头注释列「…预期大小/摘要、文件名与目标冲突风险（字段可核…）」 | 因 `expectedSize`/`fileName` 已删，按「与代码不符的按代码改」收窄为「…摘要、目标冲突风险（字段可核…）」，去掉「预期大小/」「文件名与」两处陈旧表示；**不新增注释** |

证据（本轮只读 grep）：`expectedSize` 全语料仅 `repair.js:43` 定义 1 处；`.fileName` / `.operations` / `['operations']` / `['fileName']` / `['expectedSize']` 在 `src/`+`tests/` **0 读点**；`routes.test.js:114/:150` 只取 `plan.count`、`plan.items[0].sourceExists`，并把整个 `plan` 作为 HTTP body 交给端点，断言只读 `res.body.applied` / `res.body.reason` / `res.body` 未做整对象 `deepEqual`（`:167` 断言的是文件树）。故**删键不改变任何断言、不改变端点请求/响应语义的可观察面**。

### 2.2 怎么验

1. `node tools/verify-readers.mjs` 末行由 `FAIL ZERO-READER hits=5` 变 **`PASS ZERO-READER keys=308`**（313 产出键 − 5；以实测为准，§7 同 gate）。
2. 四条命令全绿：`vite build` exit 0；`node --test` **276/276**；e2e buttons **20**；smoke **1**（删键不应改变任何计数；若变，停下报 BLOCKED）。
3. `git diff src/server/library/repair.js` 仅上表 6 处；`repair.js` 仍导出 2 个函数、无 `size` 残留、无 `operations`/`fileName`/`expectedSize` 字面量。
4. 三条 `verify-*.mjs` 末行 PASS。
5. **验收锚点**：最高要求第 4 项原文「不放无调用方的公开面」+ `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=<n>` + 全量测试通过（276/20/1）；`tidy-s1-s6-report.md` §T5-1 与 `tidy-s2.json` 报出的「零读者」只是**发现来源**，不是验收依据，判定时以 §2.1 的全语料 grep（`expectedSize` / `.fileName` / `.operations` 0 读点）现场复核，不以报告结论替代。

### 2.3 怎么回滚

`git restore src/server/library/repair.js`（HEAD 有历史）；工具集成若已做，按 §7.4 一并回滚。单文件改动，回滚不牵动别处。

### 2.4 自证不违反第 2—5 项

- **第 2 项**：不动分层，`repair.js` 仍是库域可独立运行的底层能力。**不违反**。
- **第 3 项**：原地删键，无新文件、无补偿机制、无「以后可能」的回退分支；注释收窄是**删陈旧表示**而非加补丁。**不违反**。
- **第 4 项**：本项正是消除「无调用方公开面」（5 键 src=0 tests=0）；连带清掉 `size` 局部变量避免留下不可达残留；不新增任何校验。**不违反**。
- **第 5 项**：去掉「预期大小/文件名」在注释与返回对象里的第二处表示；5 个键一处删除，改契约只动 1 个文件。**不违反**。

---

## 3. S3 三个重复项处置（b 给落点；a/c 给明确结论与理由，等审查与用户确认）

以 `ledger/rules.jsonl` 的 seq 为键；体检报告（**发现来源**）4 组 → 本方案 3 处置项（§0.3 D6）。**a/c 只写结论与理由、不执行任何合并或删除**；**b 的执行同样待用户点头**。各处置项的验收对照见 §3.3 末尾与本节「验收锚点」，不以体检结论为判据。

### 3.1 项 a：e2e 色值/尺寸硬编码（含 a′ 同型的尺寸组）——**结论：保留为独立判据，不合并**（登记项 Q14，待一审/用户裁定）

- 涉及：报告组 1（发现来源：体检报告 §S3；seq 175/176 = G-CAND-183/184；1019/1020 = V01/V02）`tests/e2e/account-buttons.spec.js:12/:13` 硬编码 `rgb(165, 68, 56)`/`rgb(102, 80, 155)`，与 `src/web/shell/tokens.json:24/:27` 的 `#A54438`/`#66509B` 等值；报告组 2（seq 179/182 = G-CAND-187/190；1023/1026）`:136/:164/:194/:206/:209` 硬编码 `'2px'`、`:183/:184` 硬编码 `6`，与 `tokens.json:21/:22` 的 `stateBorderWidthPx:2`/`secondaryDotSizePx:6` 等值；`SourceButtons.vue:75—78` 经 `AB.*` 只读引用 tokens。
- **结论**：`tokens.json` 是**实现出处**，e2e 字面量是**验收判据**，二者是「实现 vs 判据」两层，不是同一事实的重复表示。e2e 头部 `:2` 已明示「色值/尺寸按原件锁定值硬编码」——判据必须独立于实现，否则实现改错时测试与实现同源、不会变红（自证循环，丧失区分能力）。
- **理由**：预置单 §3 禁止项 3「不得为了跑绿改 e2e 断言」、§S3「独立判据还是重复表示由用户裁定，不得由执行席自行合并」；与 prove-it「垃圾测试三判」的区分能力要求同口径。
- **替代（不取）**：① 把 e2e 改为从 `tokens.json` 读值再断言相等 → 测试与实现同源，否决；② 删断言 → 丢 seq 覆盖，否决；③ 把 token 值搬进 e2e 常量 → 只是把重复搬家，否决。
- **处置**：**零改动**，本项作为明确结论交一审/二审复核、交用户确认；若用户裁定为「重复表示」，另起一轮只改 e2e 取值方式（不在本方案内自行合并）。

### 3.2 项 c：停用隐藏双判定——**结论：保留为分层事实，不合并**（登记项 Q14，待一审/用户裁定）

- 涉及：报告组 4（发现来源：体检报告 §S3；seq 145 / G-CAND-152）。`src/server/account-health/human-actions.js:10/:13/:19/:34` 产出 `hideButton`（`state==='disabled'` 分支），`src/web/artist-panel/SourceButtons.vue:110` 以 `v.state !== 'disabled'` 过滤 `visibleAccounts()`。
- **结论**：服务端 `hideButton` 是「该次人工处置事件的结果」（领域层，随事件返回，表达即时反馈），UI 过滤是「账号列表按当前状态构造可见集」（视图层，稳态渲染）。输入不同（事件产出 vs 账号当前状态）、层不同、时机不同，属**两个分层事实**，不是同一规则的两处实现。
- **理由**：合并会引入跨层依赖或改动领域返回面；`hideButton` 经体检复核为 `TEST_ONLY`（src=0 / tests>0，`human-actions.js:19/:34` 产出、`tests/unit/account-health/human-actions.test.js:30` 唯一消费），**不属第 4 项的 ZERO_READER**，删除反而会牵动 M3 既有证据与 seq 覆盖验证；预置单 §T5-1 规定 TEST_ONLY 只登记、不阻断、不删。
- **替代（不取）**：删 `hideButton` 并让 UI 完全依赖 `state` → 改领域返回契约、需回一审/二审、可能丢即时反馈语义，本批不取；若用户裁定为重复，另起一轮。
- **处置**：**零改动**；按 §5 把 `hideButton` 登记进 `readers.md`（TEST_ONLY 既有实例）。结论交审查与用户确认。

### 3.3 项 b：故障 kind 字面量收成一处常量复用——**给具体落点**

- 现状（本轮 grep）：`homepage_404` 在 `src/server/account-health/faults.js:12` 已有唯一常量 `HOMEPAGE_FAULT_KIND`（`probe-runner.js:13/:24/:65` 引用之）、`src/server/db/migrations/006_account_health_columns.sql:9` 的 `DEFAULT 'homepage_404'`、以及 `SourceButtons.vue:82/:121/:123` 共 3 处字面量；`identity_pending` **无服务端常量**，仅 `SourceButtons.vue:83/:122/:123/:127/:144/:150` 6 处字面量 + `tests/e2e/fixtures/m3-env.js:90/:101` 夹具种子。`SourceButtons.vue:120` 的 `kinds` 来自 `query.js` 读出的 `f.kind`（即 wire 值），UI 再映射为视图模型 kind `homepage_fault`/`identity_pending`/`normal`（`:127`；实测 `homepage_fault` 在 `:127/:143/:149`、`normal` 作视图模型 kind 值在 `:127`，另有 `:46` `act('normal')`/testid 与 `:224/:228` CSS 类的**非 kind 用法**——一审 B-2 实测）。
- **落点（登记项 Q4；一审 B-2 整改后写死为方案 (a)）**：`src/web/artist-panel/SourceButtons.vue` 的 `<script>` 顶部（与现有 `const FAULT = AB.fault.main;` 同处）定义**单个**常量对象
  `const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };`（**2 键**）
  把 `:82/:83`（`TYPE_LABEL` 改用计算键 `[KIND.homepageFault]`/`[KIND.identityPending]`）、`:121/:122/:123/:127/:144/:150` 共 **9 处**字面量替换为 `KIND.*` 引用。**零新文件、零新分区、零跨层 import**。
- **`homepage_fault` / `normal` 不入 `KIND`（一审 B-2 写死，不留执行席临场决定）**：`homepage_fault`（`:127/:143/:149`）与 `normal`（作视图模型 kind 值，`:127`）是 `:127` 由 wire kind 推导出的**视图模型状态三元组**的成员，属 UI 状态判定的另一层事实，不是 wire 故障 kind；① 收进 `KIND` 会把两层事实并在一处表示（第 5 项反面）；② 不新增键位，避免为不合并的表示（视图模型 kind）另设常量（第 4 项；一审 r2 N-c 改写，原「落地即无消费者」表述不成立）；③ 方案 (b) 的验法 grep `homepage_404\|identity_pending\|homepage_fault\|normal` 必然命中 `:46`（`act('normal')`、testid）与 `:224/:228`（CSS `.account-button--normal`）等合法非 kind 用法，「期望命中仅常量定义行」不成立、需设白名单（禁设）。故不取 (b)、不收拢，字面量原样保留。
- **跨层同名值处置（登记项 Q5）**：`faults.js:12`（服务端权威）、`006:9`（SQL 默认值）与 UI `KIND` 三者属不同层的协议值——SQL 无法 import JS 常量，强行用占位符/迁移变量统一会引入新机制；**登记为分层事实，不合并**，与项 a/c 同口径。本项合并范围严格限定为「UI 内 9 处散落字面量 → 1 处常量」。
- **怎么验**：四条命令 276/20/1 全绿；`grep -n "homepage_404\|identity_pending" src/web/artist-panel/SourceButtons.vue` **期望命中恰 1 行**（`KIND` 定义行；`homepage_fault`/`normal` 字面量按方案 (a) 原样保留、不在本 grep 范围，`:46`/`:224/:228` 的非 kind 用法不受影响）；`TYPE_LABEL[primary]` / `mainColor` / `background` 行为不变（既有 e2e 20 条即行为回归网）；`git diff` 仅 `SourceButtons.vue`。
- **验收锚点**：`ledger/rules.jsonl` 对应 seq 规则原文（故障归因/按钮可用性/色值·尺寸族：seq 144/145/152/162/175/176/179/182/184 → G-CAND-151/152/159/169/183/184/187/190/192；UI 选择项 seq 1019/1020/1023/1026 → F17-UI04-ACCOUNT-COLOR-V01/V02/V05/V09）回 `02_现行规则原件_已修正/` 逐字核对；`artifacts/B03/fill.json` `rows[seq]` 判定/移交登记与 `notes[13]` 裁定原文覆盖数不减（**收拢前后 seq 覆盖不丢**，UI 内 9 处字面量→1 处常量只改表示、不改任何判定）；验收矩阵 CSV 原件字节不动（只读对照），对应规则ID 行仅作对照引用、实施证据写入 `artifacts/B03/tidy-evidence.md` 对照列（D11，SR-TIDY-P14-B01）；项 a（色值/尺寸硬编码）与项 c（停用隐藏双判定）的「独立判据 / 分层事实」结论**待一审/用户裁定**，裁定前零改动（§3.1/§3.2/§3.4，登记项 Q14）；体检报告 §S3 仅为发现来源。
- **怎么回滚**：`git restore src/web/artist-panel/SourceButtons.vue`。
- **自证第 2—5 项**：① 第 2 项：常量在 UI 内，不产生 `web → server` 反向依赖，分层不变；② 第 3 项：字面量直接替换，不留别名双轨/兼容层；③ 第 4 项：`KIND` 取 2 键（方案 a），两键共 9 处真实消费者（`:82/:83/:121/:122/:123/:127/:144/:150`），非无调用方公开面；`homepage_fault`/`normal` 不预留键位，不为不合并的视图模型表示（`homepage_fault`/`normal`）另设键位（一审 B-2；r3 N-3 改写，原「落地即无消费者」表述与已改三处口径不一）；④ 第 5 项：9 处 → 1 处（2 键），改 wire kind 值只动 1 行；视图模型 kind 与 wire kind 两层事实不并在一处表示。**均不违反**。

### 3.4 项 a / 项 c「零改动」结论的自证

a（色值/尺寸硬编码）与 c（停用隐藏双判定）在本方案中**没有任何改法**（零改动、零删除、零合并），故第 2—5 项逐一自证为「不适用即不违反」：不动分层/依赖（第 2 项）、不新建机制（第 3 项）、不新增判定或公开面（第 4 项）、不新增任何表示、也不删除既有表示（第 5 项）。**两项结论只交一审/二审复核与用户裁定，裁定前不执行**；若用户裁定为「重复表示」，另起一轮出改法并重新自证，不在本方案内自行合并。

---

## 4. S4 注释清理与草稿删除（精修表 + 3 份草稿）

### 4.1 注释精修：246 条宽口径 → 20 块拟删（改什么/怎么改/怎么验/怎么回滚；一审 B-1/r2 后按「连续 // 块」判定并逐块复扫）

**改什么**：体检 `tidy-s4.json.restate`（246 条「复述代码候选」）经**按「连续 `//` 注释块」逐块判定**（判定单位 = 块，块内任一行带锚点 → 整块保留，一审 B-1），产出**精修表 20 块（21 行）拟删**；653 条「讲为什么/有规则锚点」的注释、以及 246 中判定为「留」的 226 条，**一律不动**。`artifacts/` 与 `fill.json` 是审核证据，不在清单（预置单 §S4 例外）。
**未执行，待用户点头；删除执行严格按精修表逐条来。**

**精修口径（登记项 Q6；逐条判定落盘 `tidy-s4-refined.json`，每行含 `verdict/code/ev`）——逐条只按三分类，锚点核对对象是原件，不是体检报告的宽口径**：

| 类 | 判定 | 条数 | 判据（回原件/裁定，不回体检报告） |
|---|---|---|---|
| **A 与代码不符** | 删 / 按代码改 | 0（S4 候选内无；`repair.js:20—21` 头注释收窄归 §2 按代码改） | 对照 `src/` 现行代码；「按代码改」出预置单 §S4 |
| **B 复述代码且无规则锚点** | 删 | 20 块（21 行） | **按「连续 `//` 块」判定**：整块无任何 02 原件 seq（含括号内纯数字如 `（573）`）/ `fill.json` notes / GRILL D 编号 锚点，且为纯复述、装饰线或数据形状；对应细分理由码 D-DIVIDER(2) / D-SHAPE(1) / D-PLAIN(17)；其中 1 块为两行（`probe-verdict.js:8—:9`，补记 #1，`:8` 随块新增纳入） |
| **C 有规则锚点或裁定引用** | **一律保留（整块）** | 226 | **块内任一行**带 02 原件 seq（含括号内纯数字）、`fill.json` notes（含 `notes[13]` 三条裁定原文）、`R275-GRILL-D001…D018` 编号、G-CAND/GM/FS/PF 编号、SR/SN/FR 审核编号者**整块保留**；另「讲为什么/约束/前提/职责」的注释按预置单 §S4「讲为什么的留」保留。细分理由码 K-ANCHOR(106) / K-WHY(95) / K-TRACE(25) |
| | **合计** | **246**（留 226 / 删 20 块·21 行；一审 B-1 按块重判 + r2 逐块复扫后） | |

**锚点核对对象 = 原件**：逐条「有无锚点」以 `02_现行规则原件_已修正/` 对应 JSON 的 seq 原文、`artifacts/B03/fill.json` 的 `notes[]`（尤其 `notes[13]` 用户 2026-11-04 三条功能裁定原文）、`09_需求补全与用户裁决/` 的 `R275-GRILL-D001…D018` 编号为准；`tidy-s4.json.restate`（246 条宽口径候选）与理由词表、以及 `tidy-s1-s6-report.md` §S4 只是**发现来源**，不作「有无锚点 / 删不删」的判据。本轮锚点扫描为**块级**（判定单位 = 连续 `//` 块），并把「括号内纯数字」（如 `（573）` = seq 573）纳入 seq 识别形态（一审 B-1）。v1.1 的单行扫描漏判了 4 条块内带锚点/前提的行，v1.2 按块重判后原 26 条中 4 条出列整块保留（原 #2/#6/#7/#8）；**但 v1.2 只改了口径、未对剩余条目逐块复扫**，一审 r2 实测证伪「0 锚点命中」「均为独立单行块」两句（`routes.test.js:2` 所在块 `:1—:2` 的 `:1` 带 seq 587/588/568、`repository.js:71` 所在块 `:71—:72` 的 `:72` 为 §4 约束、`probe-verdict.js:9` 所在块为 `:8—:9` 两行）。**v1.3 对全部拟删条目真正逐块复扫**（以 `path:line` 定位所在连续 `//` 块、列出块内全部行、逐块跑锚点扫描，脚本与落盘见附录 B `tidy-block-rescan.cjs/.json/.txt`）：再出列 2 条（原 #21/#4），最终 **20 块（19 块单行 + 1 块两行）**，逐块锚点扫描 0 命中，「凡带锚点整块保留」成立；逐块原文与扫描结果贴于修订记录 v1.3「**块级复扫补记**」，20 块精修表见下。

**20 块拟删精修表**（逐条 `path:line` 定位所在块 + 块内原文，删除按此表；表序号 = 补记序号；一审 B-1 由 26 条收敛为 22、一审 r2 逐块复扫后再收敛为 20 块）：

| # | 文件:行 | 理由码 | 原文 |
|---|---|---|---|
| 1 | `src/server/account-health/probe-verdict.js:8—:9` | D-SHAPE | `obs: { ok, status, finalUrl, redirectedOffDomain, errorKind, headers, body }` ＋ `expected: { platform, accountUid, baseUrl }`（块两行，整块删） |
| 2 | `src/server/account-health/repository.js:25` | D-DIVIDER | `---- account_check：账号状态 / 版本 / 探活计划 ----` |
| 3 | `src/server/account-health/repository.js:47` | D-DIVIDER | `---- account_fault + fault_event：主待办与事件历史（读成纯函数所需的 state） ----` |
| 4 | `src/server/library/scanner.js:28` | D-PLAIN | 一个目录内的文件级同步；relDir 为该目录在记录中的相对路径。 |
| 5 | `tests/integration/account-health/runner.test.js:67` | D-PLAIN | 启动时版本为 0 的旧探活，在人工停用后才返回 success。 |
| 6 | `tests/integration/identity/binding.test.js:142` | D-PLAIN | 原画师经人工绑定取得账号；目标画师为默认待识别、绑定前无抓取范围。 |
| 7 | `tests/integration/identity/conflicts.test.js:40` | D-PLAIN | 同画师同平台合法多账号 |
| 8 | `tests/integration/identity/schema-negative.test.js:109` | D-PLAIN | 四类既有字段仍存在 |
| 9 | `tests/integration/library/_fixture.js:75` | D-PLAIN | 在临时图库里造一个画师文件夹（含若干图片、可选 .rot 边车与非图片元数据）。 |
| 10 | `tests/integration/library/removal.test.js:31` | D-PLAIN | 用户移除画师甲的整个人物文件夹，扫描确认盘上缺席后清除 |
| 11 | `tests/integration/library/removal.test.js:64` | D-PLAIN | 移除画师甲 |
| 12 | `tests/integration/library/renamer.test.js:165` | D-PLAIN | 制造失败：目标目录已存在 |
| 13 | `tests/integration/library/renamer.test.js:175` | D-PLAIN | 清除障碍，触发后台重试 |
| 14 | `tests/integration/library/renamer.test.js:339` | D-PLAIN | 目标侧同名子目录预先存在（为空），使两侧同名子目录都走逐文件并入。 |
| 15 | `tests/integration/library/renamer.test.js:690` | D-PLAIN | 普通失败（目标目录已存在）：登记 pendingRename + 排队一次后台重试。 |
| 16 | `tests/integration/library/renamer.test.js:695` | D-PLAIN | 清除障碍，使后台重试能走到「搬移完成后」。 |
| 17 | `tests/integration/library/renamer.test.js:832` | D-PLAIN | 预建障碍（目标目录已存在）：连续两次改名各排队一个后台回调。 |
| 18 | `tests/integration/library/renamer.test.js:883` | D-PLAIN | 先制造一次普通失败登记 pending（目标目录已存在），排队一次后台重试。 |
| 19 | `tests/integration/library/renamer.test.js:1027` | D-PLAIN | 移除 Old（任务所属画师）：任务随移除被清除。 |
| 20 | `tests/integration/library/routes.test.js:162` | D-PLAIN | 未批准：0 文件操作 |

> **原 26 条中出列的 6 条（一审 B-1 出 4 + 一审 r2 复扫出 2，按「连续 `//` 块」重判整块保留，非删除项）**：
> - **原 #2 `probe-verdict.js:27`**：同块 `:26` 原文「// 148/155/162—165：成功不是单次 HTTP 200。最终响应须来自可信官方平台（与 baseUrl 同源）、」携带 seq 148/155/162—165 四个 02 锚点，且以顿号收尾、`:27` 为其续句——整块保留，`:27` 归类 C（`K-ANCHOR`，块级锚点）。
> - **原 #6 `naming.js:21`**：同块 `:20`「…「看起来是图片但无法可靠归属」的文件（573）」的 `（573）` 即 seq 573（GM-064），`:21` 为该句谓语段——整块保留，`:21` 归类 C（`K-ANCHOR`，块级锚点；与附录 A 行 244 `naming.test.js:78` 按 573 判留同口径）。
> - **原 #7/#8 `renamer.js:47/:49`**：`:47`「（来源目录此时尚未删除）」是**前提**（Q6 类 C「约束/前提/职责」），`:49` 是 `:48` bullet 的续句（删则断在「来源目录」）——二选一取**出列整块保留**，两行归 `K-WHY`；不取「整块重写 `:45—:51`」（为清注释改动 5 行已审块，牵涉过多，第 5 项不合）。
> - **原 #21 `routes.test.js:2`（一审 r2）**：所在块 = `:1—:2`，同块 `:1`「// /api/library* 路由集成用例（587/588/568）+ §5.1 端点枚举 + repair 结构。」带 seq 587/588/568 三个 02 锚点——整块保留，`:2` 归类 C（`K-ANCHOR`，块级锚点；补记 X-21）。
> - **原 #4 `repository.js:71`（一审 r2）**：所在块 = `:71—:72`，同块 `:72`「// 只增不改证据（§4）：事件只追加，不回写历史。」是约束/为什么（§4 指向 + 理由词「只增不改」），与原 #7「前提」同口径——整块保留，`:71` 归类 C（`K-WHY`，承担 `putFaultState` 职责说明；补记 X-4）。不取「只删 `:71` 保 `:72`」：拆块删除与「整块」单位矛盾，且 `:71` 同属职责/前提性注释。
> 4 条出列后：删 26 → 22、留 220 → 224（镜像 `tidy-s4-refined.json` 为 v1.1 单行口径的留痕，出列 4 条以本表与附录 A 行 28/62/69/71 的改判为准）；r2 逐块复扫再出列 2 条：删 22 → **20 块（21 行）**、留 224 → **226**（出列 2 条以附录 A 行 33/215 的改判为准；另 `probe-verdict.js:8` 随块 #1 新增纳入删，原属 914 中未分类余量、不在 246 行表内，见补记 #1）。

按文件分布（20 块）：renamer.test.js 8、account-health/repository.js 2、removal.test.js 2，其余 8 个文件各 1（routes.test.js、probe-verdict.js〔块含 :8—:9 两行〕、scanner.js、runner.test.js、binding.test.js、conflicts.test.js、schema-negative.test.js、_fixture.js；8+2+2+8=20，去重 11 个文件；v1.2 的 22 条口径为 renamer 8、repository 3、removal 2、routes 2、probe-verdict 1、其余 6 个文件各 1；原 26 条口径实为其余 7 个文件各 1、去重 13 个文件，一审 N-3）。

**怎么改**：**以 `path:line` 定位所在连续 `//` 块 → 列出块内全部行 → 整块删除**（判定与删除单位均为块，一审 B-1/r2；不按行号盲删，避免与 §4.2/§1 的行号漂移互相干扰）；20 块中 19 块单行、1 块为 `probe-verdict.js:8—:9` 两行（整块删），删后不留残句；块内含锚点/前提的（原 #2/#4/#6/#7/#8/#21，共 6 条）整块保留、不得按行抠删；不动任何代码、不动断言、不新增注释。

**怎么验**：`grep` 复核 20 块（21 行）原文 0 命中、226 条留档原文仍在；**块级锚点扫描复核**（含「括号内纯数字」seq 形态）拟删块 0 命中；**删除后逐块复核「保留行首尾衔接、句子以句末标点收尾」**（不能只做 grep 0 命中，一审 B-1）；四条命令 276/20/1 全绿（删注释不改行为）；逐文件 UTF-8/LF/无 BOM/往返一致；`git diff` 仅删注释行。
**验收锚点**：逐块只按 §4.1 三分类核对——类 C（块内任一行带 02 原件 seq（含括号内纯数字）/ `fill.json` notes[13] 裁定 / GRILL D 编号 任一锚点）**整块一律保留**，锚点核对对象是原件（`02_现行规则原件_已修正/`、`artifacts/B03/fill.json`、`09_需求补全与用户裁决/`）而非体检报告宽口径；删除项只来自类 B（复述且无锚点）与类 A（与代码不符，按代码改）；`artifacts/` 与 `fill.json` 审核证据不删（预置单 §S4 例外）；`tidy-s4.json` 与 `tidy-s1-s6-report.md` §S4 仅为**发现来源**；删注释不改 `ledger/rules.jsonl` / `fill.json` / 验收矩阵对应行判定（不丢 seq 覆盖）。

**怎么回滚**：`git restore` 命中的 11 个文件（HEAD 有历史）；或按精修表把 20 块（21 行）原文插回原位。

**自证第 2—5 项**：只删注释、不动代码/分层/依赖（第 2 项不违反）；无新文件/兼容层（第 3 项不违反）；不新增校验或公开面（第 4 项不违反）；删的正是「同一事实的第二处表示」（注释复述代码），且留档保留全部规则锚点/理由注释，单一表示与覆盖追踪不受损（第 5 项不违反）。

> 顺序说明：§4.1 必须排在 §1 拆分**之前**（精修表按原始 `path:line` 定位；先删注释使行号漂移一次，之后 §1 按 `test()` 标题拆分不再依赖行号）。见 §8.1 编排。

### 4.2 草稿 3 份删除（改什么/怎么改/怎么验/怎么回滚）

- **清单**（镜像 `D:\tmp\b03r7-exec-k1\` 根目录，实测字节；§0.3 D2/D3）：`m03-r12-work.md` 298695 B、`r15-draft.md` 332650 B、`r17-snip-s65-old.txt` 410 B。
- **只删这 3 份**：`r17-snip-header.txt`、`r17-snip-s21.txt`、`r17-snip-s51-row.txt`、`r17-snip-s55.txt`、`r17-snip-s56f-rest.txt`、`r17-snip-s56f-rows.txt`、`r17-snip-s63.txt`、`r17-snip-s65.txt` 等 8 份同族快照**不在清单**；`artifacts/`、`fill.json`、其它 `r*.log`/`*.cjs` 证据**一律不动**。
- **结论与理由**：3 份是历史工作草稿/旧片段，非审核证据、非产品代码；`D:/tmp/` 镜像不入库、收口后不再引用（预置单 §T2）。删除不丢 seq 覆盖、不动任何判据。
- **怎么改**：删除前先做**字节快照**（登记项 Q7）：复制 3 份到 `D:\tmp\tidy-drafts-backup\`，记录各自 SHA256 与字节数；再从镜像删除。
- **怎么验**：镜像中 3 份 0 命中；快照目录 3 份的 SHA256/字节与删除前一致；8 份同族快照仍在；仓库 `git status` 无变化（这 3 份本就不在仓库）。
- **验收锚点**：预置单 §S4「只删草稿类」+「`artifacts/` 与 `fill.json` 是审核证据，不按过期文档删」例外——删除清单只含 3 份草稿、不含任何证据/产品文件；`ledger/rules.jsonl` 与各批 `fill.json`、验收矩阵 CSV 对应行的证据/状态**零变化**（草稿非规则载体，不丢 seq 覆盖）；`tidy-s4.json` / 体检报告 §S4 仅为发现来源。该偏差（D2/D3/Q7）**待一审/用户裁定**。
- **怎么回滚**：从 `D:\tmp\tidy-drafts-backup\` 按 SHA256 校验后复制回镜像根目录（**git 无历史，只能靠快照**，故 Q7 不可省）。
- **自证第 2—5 项**：不碰产品代码/分层（第 2 项）；无新机制，仅清废料（第 3 项）；不新增校验（第 4 项）；消除「同一草稿多处留存」的冗余表示、删除范围严格 3 份（第 5 项）。**均不违反**。

---

## 5. S2 十条 TEST_ONLY：结论「不删，落盘 readers.md 登记」

**结论**：`tidy-s2.json.testOnlyExports` 的 10 条导出（`cumulativeCheckDays`、`planAfterCatchup`、`registerArtist`、`confirmArtist`、`autoAssociate`、`applyArtistNames`、`renameArtist`、`falsifyAlias`、`restoreAlias`、`buildRepairPlan`）**一律不删**；按预置单 §T5-1 口径在 `artifacts/<整改批>/readers.md` 登记为 `TEST_ONLY` 类。**未执行，待用户点头**（登记动作随 §7 同批）。

**理由**：
1. 这 10 条的 `src=0` 但 `tests>0`（逐条 grep 证据见 `tidy-s2.json`；体检报告 §S2 仅为发现来源），**有真实读者**，不属第 4 项禁止的「无调用方的公开面」；`ZERO_READER` 才阻断，`TEST_ONLY` 按 §T5-1 只登记不阻断。
2. 它们是各域能力在测试面的唯一入口，删除会破坏对应 seq 覆盖的验证（例如 `buildRepairPlan` 由 `routes.test.js:9/:114/:150` 消费；`registerArtist` 等由身份域集成夹具消费）。
3. §2 的零引用导出 = 0、零引用文件 = 0（体检实测），**没有可删的死导出**；把 TEST_ONLY 误当死代码删，等于把「有读者的验证入口」当成「没读者的公开面」，与第 4 项原意相反。
4. `buildRepairPlan` 既是本表 10 条之一，又是 §2 五条 ZERO_READER 键的宿主——本方案**只删 5 个键、不删这个导出**，两者不混淆。

**readers.md 登记口径**（格式按 §T5-1，原件只指定文件、未指定列；**列集为工程选择，登记项 Q12**）：一张表列 `键/导出名 | 定义位置(path:line) | src 读点 | tests 读点 | 处置(TEST_ONLY/登记)`，覆盖 10 条导出 + 工具基线报出的 47 条 `TEST_ONLY` 键 + `hideButton` 既有实例（grep 复核 `human-actions.js:19/:34` → `human-actions.test.js:30`；体检报告 §S2 仅为发现来源）。**不设白名单、不写进配置绕过**。

**怎么验**：`readers.md` 存在且 10 条逐条可对到 `tidy-s2.json` 的 grep 证据；`verify-readers.mjs` 末行 PASS（TEST_ONLY 不阻断）；四条命令全绿；仓库 `git diff` 不含这 10 条导出的删除。
**验收锚点**：最高要求第 4 项原文「不放无调用方的公开面」——10 条 `tests>0` 有真实读者（逐条 grep path:line；`tidy-s2.json` / 体检报告 §S2 仅为**发现来源**），不属无调用方公开面，故按预置单 §T5-1「TEST_ONLY 只登记不阻断」；保留后 `ledger/rules.jsonl` / `artifacts/B03/fill.json` 对应 seq 判定与移交登记、验收矩阵对应行证据均不减少（**不丢 seq 覆盖**）；`readers.md` 只登记、不改判定、不设白名单。

**怎么回滚**：删 `artifacts/<整改批>/readers.md` 即可（登记文件，零产品改动）。

**自证第 2—5 项**：不改动任何产品代码/分层（第 2 项）；只新增 1 份登记文档、无兼容层（第 3 项，且属审核证据类非补丁）；不新增校验/公开面/回退（第 4 项）；登记一处集中表示 TEST_ONLY 事实，避免「同一条事实散在多份报告」（第 5 项）。**均不违反**。

---

## 6. S6 AGENTS.md 收口 + tmp_q.py 处置意见

### 6.1 150 物理行 → ≤100 行的具体压缩法（改什么/怎么改/怎么验/怎么回滚）

**改什么**：仓库 `AGENTS.md`（唯一工程入口，实测 150 行 / 11832 B）、`ledger/README.md`（既有文档）。**未执行，待用户点头。**

**逐字保留、不得压缩的权威条款**（压缩只动可从 `artifacts/` 推导的派生叙述，不动规则）：
- `:3—13` 最高要求五项 + 「功能完整与第 2—5 项并列」段；
- `:39—52` §2 权威顺序 1—6 + 「不可作为施工指令」+「禁重问」；
- `:54—61` §3 禁止事项 5 条；
- `:63—71` §4 重做协议 1—6（含「原件没写的才叫选择」条）；
- `:85—88` §5「派单一律带五项原文」条；
- `:89—93` §5 重审触发线的**判定内容**（移走但逐字保留，见下）。

**压缩法（段落预算表）**：

| 现行段 | 行数 | 目标行数 | 手法 |
|---|---|---|---|
| `:1` 标题 | 1 | 1 | 不动 |
| `:3—13` 最高要求 | 11 | 11 | **逐字保留** |
| `:15—19` 当前状态段 | 5 | 2 | 收并为「状态一行 + 路标一行」；「本文件是唯一工程入口」并入标题注 |
| `:21—26` §0 本工程是什么 | 6 | 3 | 3 条要点收并（不复述规则正文） |
| `:28—37` §1 文件分区 | 10 | 9 | 表保留 7 行 + 表头，压掉 1 行引线 |
| `:39—52` §2 权威顺序 | 14 | 12 | 6 条各 1 行 + 其余收并（**逐字不改判定内容**） |
| `:54—61` §3 禁止事项 | 8 | 7 | 5 条收并换行（**逐字不改条目**） |
| `:63—71` §4 重做协议 | 9 | 8 | 6 条收并换行（**逐字不改条目**） |
| `:73—93` §5 协作 | 21 | 9 | 主控/执行 2 行、席位细则压成 2 行并**移出**到 `ledger/README.md`、一审/二审/PASS 条件 3 行、派单五项 2 行 |
| `:95—102` §6 验证入口 | 8 | 4 | 代码块 3 行 + 1 注；与 §7.2 的 3 条校验入口合并为一处 |
| `:104—150` §7 现状与交接 | 47 | 12 | §7.1 已完成(18)→3 行里程碑指针；§7.2 校验入口(7)→并入 §6 并加第 4 条（§7）；§7.3 新主控第一任务(13)→3 行 tidy/prove-it 新阶段路标（B03 施工已收口，旧指令过时）；§7.4(4)→2 行 |
| 新增 | — | +2 | 「规则表 `\| 规则 \| 由什么拦住 \|`」1 行 + 协作细则路标 1 行 |

预算合计 ≈ **79 行**（≤100 有 21 行余量）；硬上限 100，目标 80—90。

**移出落点（登记项 Q8）**：席位按顺序消耗细则（`:77—81`）、重审触发线全文（`:89—93`）、§7.1 已完成清单明细 → 移入 `ledger/README.md` 新增「协作细则」段；`AGENTS.md` 只留一行路标指向它。**不新建文件**（`ledger/README.md` 已存在、`AGENTS.md` §5 已承认其为指针载体）。

**规则表行内容（登记项 Q9）**：按 prove-it 要求补表头 `| 规则 | 由什么拦住 |`，5 行分别指向五项最高要求对应的拦截机制（功能完整→`verify-schedule`/`verify-batch-table`；模块化→领域可脱离 UI 的单元/集成测试；禁止补丁套补丁→一审逐条对原件；禁止给不存在的东西加判定→`verify-readers.mjs`；良好修改空间→精修表/单一表示核对）。**只写「由什么拦住」，不复述规则正文**。

### 6.2 怎么验 / 怎么回滚

- 验：`awk 'END{print NR}' AGENTS.md` ≤ 100；规则表表头行与路标行各 1 命中；逐字比对 6 段权威条款与压缩前一致（脚本比对）；`node tools/verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B03` 三条末行 PASS；四条命令全绿；`git diff` 仅 `AGENTS.md` + `ledger/README.md`。
- **验收锚点**：压缩后仍**完整保留 `AGENTS.md` §1—§7 的功能性条款**并逐字比对一致——尤其最高要求五项原文、§2 权威顺序 1—6、§3 禁止事项 5 条、§4 重做协议 1—6（含「原件没写的才叫选择」）、§5 协作「派单一律带五项原文」与一审/二审/PASS 条件（审核链）、§6 可重复验证入口、§7 当前状态与交接；**行数 ≤100 只是结果，不是判据**（判据 = 功能性条款完整 + 三条 `verify-*.mjs` PASS + 四条命令全绿）；规则表 `| 规则 | 由什么拦住 |` 行与路标行按预置单 §S6 补齐；`tidy-s6.cjs` / 体检报告 §S6 仅为发现来源。
- 回滚：`git restore AGENTS.md ledger/README.md`（HEAD 有历史）。

### 6.3 tmp_q.py 处置意见（一并给出）

- 实测（§0.3 D4）：`D:\program files\tools\codeg-YDP\tmp_q.py`，295 B，**已 git 跟踪**（随 `aaf9a3b` 入库）、未被 ignore；内容为一次性查询脚本（读 `artifacts/B03/fill.json` 的 472—478 行并打印 id/loc/plan），无 import 消费者、非产品代码、非审核证据。
- **处置意见**：**删除**（预置单 §T2 已登记待用户处置；**删除 vs 移入 `tools/` 为工程选择，登记项 Q13**），理由：无调用方的一次性脚本，属清废料；不丢 seq 覆盖、不动判据。回滚用 `git restore tmp_q.py`（有 git 历史，与 §4.2 草稿不同）。**偏差 D4（已跟踪而非 untracked）待一审/用户裁定**；裁定前不执行。
- **替代（不取）**：移入 `tools/`（仍无调用方，且 `tools/` 只做导出与结构校验、不含一次性查询脚本）；保留原样（废料留存）。
- **本轮不执行**；是否删随用户点头，与 §4.2 草稿清理同批或单列均可。

### 6.4 自证第 2—5 项

- **第 2 项**：只动文档，不动分层/依赖；`ledger/README.md` 仍是指针载体。**不违反**。
- **第 3 项**：权威条款逐字保留、无兼容层、无「旧文档 + 新文档」双轨；移走的是可从 artifacts 推导的派生叙述。**不违反**。
- **第 4 项**：只加规则表行与路标行（prove-it 明确要求），不新增校验/公开面/回退；不过度压缩到动权威条款。**不违反**。
- **第 5 项**：消除「当前状态/已完成清单」与 `artifacts/` 报告的多处重复表示；协作细则一处存放、一处路标；改协作细则只动 `ledger/README.md`。**不违反**。

---

## 7. T5-1 工具 verify-readers.mjs 集成仓库校验链（接线方式与时机）

**改什么**：把镜像 `tools/verify-readers.mjs`（307 行 / 13063 B，ESM，依赖既有 `@babel/parser`，**不新增依赖**）落到仓库 `tools/`；在 `AGENTS.md` §7.2 代码块加**第 4 条**校验入口；`artifacts/<整改批>/readers.md` 登记 TEST_ONLY（§5）。**未执行，待用户点头。**

### 7.1 接线方式

1. 文件落位：镜像 `tools/verify-readers.mjs` 逐字节复制到仓库 `tools/verify-readers.mjs`（UTF-8 / LF / 无 BOM / 可执行位与既有 `verify-*.mjs` 一致）；**不改工具逻辑**（工具已通过反向验证，见 §7.3）。
2. `AGENTS.md` §7.2 代码块在现有 3 条后加第 4 行：
   `node tools/verify-readers.mjs        # 末行 PASS ZERO-READER keys=<n>`
   并在该节注一行「与 S2 同批落地、AST 全仓扫描慢、不进 pre-commit、放批次 gate 跑」（预置单 §T5-1）。
3. **不进 pre-commit**：20 KB 钩子只管文件体积，AST 全仓扫描慢（预置单 §T5-1 原文）。

### 7.2 时机（关键前置，登记项 Q10）

- 工具**当前对仓库基线是 `FAIL ZERO-READER hits=5`**（5 条存量真实零读者键；**发现来源**：`t5-reverse.log` / 体检报告 §T5-1；验收依据是最高要求第 4 项原文 + 工具 PASS，不是报告结论）。若先集成、后删键，校验链会恒红。故顺序必须是：**§2 先删 5 键 → 本地实跑确认末行变 `PASS ZERO-READER keys=308` → 再接线集成**。
- 按预置单 §T5-1「与 S2（死代码）同批落地，排在 S1 之后、S3 之前」：本方案把「5 键删除 + readers.md 登记 + 工具接线」编为 **B3 批**，排在 B2（S1 拆分）之后、B4（S3）之前（§8.1）。
- 工具落 `tools/` 属**内容层**（`AGENTS.md` §5 重审触发线明确列出「`tools/` 任一逻辑」），B3 批**必须回一审**，一审 PASS 且候选一致才可二审；不可只当记录层放过。
- 一审必须**现场跑**工具并把末行原文贴进报告（预置单 §T5-1）。

### 7.3 反向验证证据（体检轮已落盘；**工具验收证据，非判据**；本方案引用，不重跑）

`t5-reverse.log` 末段原文（逐字）：

```
=== 还原后基线 ===
  末行: FAIL ZERO-READER hits=5
  ZERO_READER 行数（含汇总行）: 6
  判定：ZERO_READER 5 / TEST_ONLY 47 / 通过 261
  ZERO_READER buildRepairPlan.fileName  (src/server/library/repair.js:39)  src=0 tests=0
  ZERO_READER buildRepairPlan.expectedSize  (src/server/library/repair.js:43)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:94)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:88)  src=0 tests=0
  ZERO_READER applyRepairPlan.operations  (src/server/library/repair.js:55)  src=0 tests=0

=== 判定汇总 ===
  组 A 各次末行: ["FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5","FAIL ZERO-READER hits=5"]
  组 B 各次末行: ["FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6","FAIL ZERO-READER hits=6"]
  组 B 每次相对基线(5)新增 = [1,1,1,1]
  全部还原后基线末行 = FAIL ZERO-READER hits=5
```

组 A（派单原名 `body`/`faults`/`lastVerdict`/`at` 加回）未单列 4 条，因工具「按属性名全局计数、不归因对象」的**漏报侧**（同名键在别处有真实读者）；组 B（唯一探针键 `tidyProbe*`）每次相对基线 +1、逐键单列 `ZERO_READER`，证明工具能检出新增零读者键；8 次探针全部 `restoredOk:true`，全树复核 `82/82 一致 / 464292 B`。**工具判定逻辑无误**；原字面验收口径未达（§0.3 D9），本方案以「删 5 键后 PASS」为集成前 gate，口径调整交主控裁定（Q10）。

### 7.4 怎么验 / 怎么回滚

- 验：`node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=<n>`；三条 `verify-*.mjs` PASS；四条命令全绿；`git diff` 仅 `tools/verify-readers.mjs` + `AGENTS.md §7.2` + `readers.md`；一审现场跑并贴末行原文。
- **验收锚点**：最高要求第 4 项原文「不放无调用方的公开面」+ 预置单 §T5-1 工具规格（导出函数返回键逐键读者检查、ZERO_READER 阻断 / TEST_ONLY 登记、不设白名单）+ `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=<n>` + 全量测试通过（276/20/1）；接线按 `AGENTS.md` §5 重审触发线判定 `tools/` 属**内容层**，须回一审、一审 PASS 且候选一致才可二审；`t5-reverse.log` 反向验证与体检报告 §T5-1 的基线数字仅为**发现来源**，不作验收判据（口径 Q10 / 偏差 D9 **待一审/用户裁定**）。
- 回滚：删 `tools/verify-readers.mjs`、撤 `AGENTS.md §7.2` 第 4 行、删 `readers.md`；因与 §2 同批，必要时一并 `git restore repair.js`。

### 7.5 自证第 2—5 项

- **第 2 项**：工具在 `tools/`，只做结构校验、不含产品逻辑，与 `src/` 单向无耦合。**不违反**。
- **第 3 项**：工具已在镜像实现并反向验证，本批只是落位 + 一处接线，不是补丁/补偿机制；不改工具逻辑去「适配」仓库。**不违反**。
- **第 4 项**：工具自身不设白名单、不写回退（规格依据：预置单 §T5-1；体检报告 §T5-1 仅为发现来源）；集成前先删 5 键使基线 PASS，避免把恒红校验挂进链条。**不违反**。
- **第 5 项**：一处工具、一处 §7.2 接线、一处 `readers.md`；改判定只动 `tools/verify-readers.mjs`。**不违反**。

---

## 8. 批次编排建议、每批验收命令、prove-it 验收与新建 git 主干衔接顺序

### 8.1 分小批（登记项 Q11；遵循 §T5-1 时机「S2 批排在 S1 后、S3 前」）

| 批 | 对应体检节 | 内容（本方案 §） | 前置 | 关键 gate |
|---|---|---|---|---|
| **P0** | — | 用户逐项点头：9 项方案、§9 登记项（Q1—Q14）、§3 a/c 裁定（Q14）、§0.3 偏差 D1—D12 | 无 | 主控不得代裁（§3 禁止项 4） |
| **B1** | S4 | 精修表 20 块（21 行）注释删除（§4.1，一审 r2 复扫后）+ 3 份镜像草稿删除（§4.2，先快照）+ `tmp_q.py` 处置（§6.3/Q13，若点头） | P0 | 四条命令 276/20/1；20 块（21 行）删/226 留复核；块级锚点扫描逐块 0 命中；快照 SHA 一致 |
| **B2** | S1 | 3 文件 → 10 份拆分 + import 收拢（§1） | B1（注释先删、行号漂移一次） | 逐份 <20000 B；67 块守恒；276/20/1；e2e 命令改指向 2 份 spec |
| **B3** | S2 + T5-1 | 5 键删除 + 注释同步（§2）+ `verify-readers.mjs` 落仓库 + §7.2 第 4 条 + `readers.md` 登记（§5/§7） | B2 | **先删键实跑 PASS 再接线**；`PASS ZERO-READER keys=<n>`；三/四条命令全绿；**内容层回一审** |
| **B4** | S3 | b 项 `KIND` 常量收敛（§3.3）；a/c 只交结论、零改动 | B3 | 四条命令 276/20/1；`SourceButtons.vue` 字面量仅常量定义 1 行命中；色值/隐藏两处零改动 |
| **B5** | S6 | AGENTS.md ≤100 行 + 规则表 + 路标 + 协作细则移出（§6.1/§6.2） | B4 | `wc -l ≤100`；两行各 1 命中；权威条款逐字比对一致；三/四条命令全绿 |
| **G1** | — | 完整一审 + 二审（五项铁律，PASS）；按 §5 改动层判定重审范围 | B1—B5 全绿 | 二审明确 PASS 且证据完整 |
| **G2** | prove-it | 落地项 P1—P3（控制台守卫单一实现、拆分后三份 spec 全部接入〔三处调用〕、每步截图入库、四行交付）后验收 | G1 + D12 有效改名复验证据（S1 拆分批后重做，见 §8.3 前置项） | 见 §8.3 |
| **G3** | §T6 | 新建 git 主干 | G2 | 首次提交前 20 KB 钩子反向验证 |
| **G4** | — | 继续 B04 | G3 | — |

每批独立验收、独立回滚（§1.4/§2.3/§4/§6.2/§7.4）；单批失败不带病进入下一批。镜像仅作测算/对照，产品改动落仓库（P0 授权后）。

### 8.2 每批固定验收命令（口径来自 r17-report.md 与 `AGENTS.md` §7.2）

```bash
# 四条（沿用 r17f/r17h 同组命令；日志 <批>-*.log，UTF-8 无 BOM）
node node_modules/vite/bin/vite.js build
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list   # B2 起改为下面两行
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list

# B2 拆分后 e2e buttons 改为（计数仍应为 20）
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons-visual.spec.js tests/e2e/account-buttons-interaction.spec.js --reporter=list

# 三条结构校验（AGENTS.md §7.2）
node tools/verify-batch-plan.mjs        # 末行 PASS V1–V7
node tools/verify-schedule.mjs          # 末行 PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03   # 末行 PASS BATCH-TABLE B03

# B3 起新增第四条（§7.1）
node tools/verify-readers.mjs           # 末行 PASS ZERO-READER keys=<n>
```

计数基线（r17h 落盘 `r17h-counts.json`）：`node 276/276 fail 0` / `buttons 20` / `smoke 1` / `vite build exit 0`。**B1—B5 均不应改变这些计数**（删注释、拆文件、删零读者键、收敛常量、压文档都不改 test 块数与断言）；任何变化须有因果解释，否则停下报 BLOCKED。

### 8.3 prove-it 验收（G2；对照预置单 §4 gate / §1 P1—P4 / §5 S1—S7 验收单原文 + SUP-01…15 断言逐条）

> 派单称「§9 编排」= 本方案 §8 批次编排章，本小节即其 prove-it 验收部分；「预置单 §5/§7 验收单」在本单中实为 §4 gate 六条（含截图 ≥27、控制台 0、四行交付）、§1 P1—P4 落地项与 §5 S1—S7 各节判据 / S7 总顺序，按原文条目逐条勾选列于下方。验收对照物是**权威验收单原文 + SUP 断言**，不是 `tidy-s1-s6-report.md`（发现清单）。

- 前置：落地 P1 控制台守卫（**单一实现、三处调用**——B2 拆分后 `account-buttons-visual.spec.js` / `account-buttons-interaction.spec.js` / `smoke.spec.js` 三份全部从 `./fixtures/proof.js` 导入 `test`/`expect`，接在 `afterEach`；SR-TIDY-P14-B02）、P2 每一步截图（`page.screenshot` 直接落 `artifacts/<批次>/screenshots/`，用 `testInfo.title` 生成 slug）、P3 交付四行（做了什么 / 测试 / 截图 / 没验证到）。
- **验收单逐条勾选**（原文条目，来源 `artifacts/B03/prove-it-tidy-接入-预置.md`；G2 收口前每条打勾并附证据，一审 + 二审独立复算 PASS 才可进 G3）：
  - [ ] §4 gate-1 `vite build` exit 0
  - [ ] §4 gate-2 277（unit+integration）/ 20（e2e）/ 1（smoke）全绿，贴末段原文（预置单原文 277；r17h 删检后实测 276，本方案预期仍 276/20/1，偏差 D10）
  - [ ] §4 gate-3 截图 **≥ 27 张**、6 个交互步骤齐全、逐个字节 > 0、抽 3 张人工核对（§1 P2：21 基础 + 6 交互）
  - [ ] §4 gate-4 **控制台错误 0 / pageerror 0**；注入一条 `console.error` 能 FAIL（反向验证，§1 P1 / §2 P4）
  - [ ] §4 gate-5 `artifacts/B03/prove-it-验收.md` **四行齐备**，「没验证到」不得为空话、不跳过 PENDING 项（§1 P3）
  - [ ] §4 gate-6 一审 + 二审均对上述五项独立复算，PASS 才可拆分为新主干
  - [ ] §1 P1 控制台守卫单一实现、三处调用（B2 拆分后三份 spec 全部从 `./fixtures/proof.js` 导入），读 fixture 源码核 `afterEach` 断言数组为空；**全用例经守卫证明**：`grep -n "@playwright/test" tests/e2e/account-buttons-visual.spec.js tests/e2e/account-buttons-interaction.spec.js tests/e2e/smoke.spec.js` 0 命中（三份 spec 无一绕过 fixture 直接注册用例，SR-TIDY-P14-B02）
  - [ ] §1 P2 每步截图用 `testInfo.title` 生成 slug、`page.screenshot({ path })` 直接落 `artifacts/<批次>/screenshots/`（非 `test-results/`）
  - [ ] §1 P3 四行格式（做了什么 / 测试 / 截图 / 没验证到）落 `artifacts/B03/prove-it-验收.md`
  - [ ] **D12 前置项**（S5-#3 有效复验，SR-TIDY-P14-B03）：S1 拆分批（本编排 B2）后重做**有效**内部改名变异（选真内部变量、公开键与行为不变）→ 全量测试（276/20/1 口径）必须通过 → 逐字节还原并核哈希；证据落 `artifacts/B03/`（日志 + 前后 SHA256），本项未完成前 S5 验收保持待完成、不得进 G2 收口
  - [ ] §5 S1—S6 各节判据：S1 清单交用户点头、拆分后跑全量测试；S2 表交用户点头、git 有历史；S3 每条规则只剩一个出处、测试仍全绿；S4 复述删 / 讲为什么留 / 证据不删；S5 10/10 变异被捕获（含 D12 有效复验，未完成时不得勾选本项）；S6 AGENTS.md ≤100 + 规则表 `| 规则 | 由什么拦住 |`
  - [ ] §5 S7 总顺序：S1—S6 审查 → 整改 → 一审 + 二审（五项铁律 PASS）→ prove-it → 新建 git 主干 → 继续 B04（不跳步）
- **SUP-01…SUP-15 断言逐条勾选**（`ledger/DECISION_LEDGER.md` §2 逐条：原文 / 缺口 / 载体批次 / 验收断言；登记见 `artifacts/rule-ledger/grill-coverage-r1.md` §10）：G2 须逐条核对「tidy 整改未削弱其 02 承载、原文、断言与批次归属」，**不得提前宣称已验收**、不得由体检报告结论代替：
  - [ ] SUP-01（B08-02｜D004 第 3 句后半与末句）
  - [ ] SUP-02（B08-02｜D004 第 4 句）
  - [ ] SUP-03（B04-01｜D010 第 2 句）
  - [ ] SUP-04（B04-01｜D012 第 2 句）
  - [ ] SUP-05（B04-01｜D019-1/2/3 后发裁决）
  - [ ] SUP-06（B03-01｜D015 第 2 句）
  - [ ] SUP-07（B04-01｜D005 第 6 句）
  - [ ] SUP-08（B04-01｜D020-1）
  - [ ] SUP-09（B04-01｜D020-2）
  - [ ] SUP-10（B04-01｜D020-3）
  - [ ] SUP-11（B03-01｜D020-4）
  - [ ] SUP-12（B04-01｜D007 第 5 句）
  - [ ] SUP-13（B03-01｜D003 第 4 句）
  - [ ] SUP-14（B04-01｜D006 第 5 句）
  - [ ] SUP-15（B04-01｜D008 第 5 句）
- **验收锚点**：预置单 §4 gate 六条 + §1 P1—P4 + §5 S1—S7 判据与 S7 总顺序原文条目（截图 ≥27、控制台错误 0 / pageerror 0 + 注入 `console.error` 反向验证、四行交付）+ `ledger/DECISION_LEDGER.md` §2 **SUP-01…15 逐条验收断言**；`ledger/rules.jsonl` / `artifacts/B03/fill.json` 判定与证据同步（整改不改判定、不丢 seq 覆盖）；验收矩阵 CSV 原件字节不动（只读），实施证据写入 `artifacts/B03/tidy-evidence.md`（引用原矩阵规则 ID/行号对照，D11）；`tidy-s1-s6-report.md` 仅为发现来源。
- 守预置单 §3 禁止项 1/2/3/5：不新增产品或测试消费者、截图与守卫只观测不改行为、不用截图替代断言、不为跑绿改 e2e 断言、`src/` 不增加任何输出。

### 8.4 新建 git 主干衔接顺序（G3 → G4）

按预置单 §5 S7 总顺序，衔接严格如下（不跳步、不并行）：

```
P0 用户点头 → B1(S4) → B2(S1) → B3(S2+T5-1) → B4(S3) → B5(S6)
   → G1 完整一审 + 二审（五项铁律 PASS）
   → G2 prove-it 验收（截图≥27、控制台 0、四行交付 + 控制台守卫反向验证）
   → G3 新建 git 主干（新仓库/新主干，不在此仓历史继续堆）
        · 首次提交前跑 20 KB 钩子反向验证：放一个 21 KB 文件必须被拒、删掉再提交必须过（§T6）
   → G4 继续 B04
```

- 「整改后若改动产品代码，M3 既有证据不自动延续，按改动层判定是否重审」（预置单 §5 末行）：B3 的 `tools/` 与 B4 的 `SourceButtons.vue` 属内容层，纳入 G1 重审；B1/B2/B5 的注释/拆分/文档改动按 §5 记录层—内容层逐项判定后交一审。
- §0.3 D7（S5 改名 9/10）：无效实验（#3 改到 `return { items }` 公开键）只撤销判定效力，不据此放宽断言；预置单 §5 S5 权威验收项「只改内部变量名，测试必须照样通过」不因此豁免——按 **D12** 在 S1 拆分批（本编排 B2）后重做有效内部改名变异（真内部变量、公开键与行为不变）→ 全量测试通过 → 逐字节还原核哈希，证据作为 **G2 前置项**（§8.3 gate 清单），未完成不得收口；不重跑无效 #3、不改产品基线、无效 #3 不作为 G2 勾选项（v1.5 SR-TIDY-P14-B03；v1.6 N-1 消歧：原「不混入 G2 勾选单本身」可误读为 D12 不入勾选单，与 §8.3 冲突）。

### 8.5 自证第 2—5 项（编排本身）

小批、每批独立验收与回滚、依赖单向（B1→B2→B3→B4→B5），改一处只动一批（第 5 项）；不新增机制、不以「编排文档」代替运行证据（第 3 项）；不新增校验/公开面（第 4 项）；不动分层（第 2 项）。**均不违反**。

---

## 9. 工程选择登记（原件未定；每项含理由与替代方案）

> 以下为本方案全部工程选择，供一审/二审与用户逐项确认。正文以「登记项 Qn」引用。原件/裁定已写明的（如 S2 的 TEST_ONLY 只登记、§7.2 接线时机、prove-it 截图 ≥27）不在此列。

- **[选择] Q1 — S1 renamer 拆分份数取 6 份（回退族按 GM-006 / GM-291 / GM-293 规则族再切 3）**〔**待一审/用户裁定**，偏差 D1〕。理由：任务文字与体检报告（发现来源）给的 4 份会留下 `renamer-rollback.test.js` 含头 30461 B > 20000 B，S1 判据不成立；5 份（回退族切 2）仍留 1 份 20739 B 超标；6 份逐份最大 13540 B、留足余量，且三份各对齐一个 GM 规则族、内聚。**替代**：① 5 份（边界 423—636 / 637—938，最大 18304 B，虽达标但贴近阈值且混 GM 族，不取）；② 坚持 4 份（不达标，否决）；③ 维持单文件不拆（S1 不达标，否决）。
- **[选择] Q2 — S1 共享头（A/B/C/hashSet + import）收拢到既有 `tests/integration/library/_fixture.js`（新增 4 个导出）**。理由：同一事实不得在多处表示（第 5 项），避免 10 份各复制一份；`_fixture.js` 本就是该目录共享夹具，4 个导出各有真实消费者。替代：① 每份自带完整头（10 处重复，违第 5 项）；② 新建 `_renamer-helpers.js`（新文件且无独立调用方，违第 4 项）；均不取。
- **[选择] Q3 — S1 切分边界以 `test('…')` 标题为锚，行号仅作定位参考**。理由：B1 删 20 块（21 行）注释会使行号漂移，按标题拆分才稳、后续注释增删不必重算行号（第 5 项）。替代：按体检报告（发现来源）绝对行号切（B1 后行号失效，不取）。
- **[选择] Q4 — S3-b kind 常量落点为 `SourceButtons.vue` 顶部单个 `const KIND = {...}`，零新文件**——一审 B-2 后定稿为**方案 (a)：KIND 取 2 键**，`homepage_fault`/`normal` 视图模型字面量不收拢（理由见 §3.3）。理由：依赖单向（不产生 web→server 反向依赖，第 2 项）、小改动不牵涉太多（第 5 项）、9 处字面量收成 1 处。替代：① 新建 `src/shared/account-kinds.js` 跨层共享（需改 `faults.js`/`probe-runner.js` 3 处 import 并新增顶层分区，牵涉面大，不取）；② UI 内定义多个散 const（仍多处表示，不取）；③ 不收敛只登记（不整改，不取）；④ KIND 取 4 键收拢全部 13 处（一审 B-2 否决：视图模型与 wire 两层事实并在一处、为不合并的表示另设键位、验法需白名单）。
- **[选择] Q5 — S3-b 跨层同名值（`faults.js:12` 常量 / `006:9` SQL DEFAULT / UI `KIND`）登记为分层事实、不合并**。理由：SQL 无法 import JS 常量，跨层协议值天然各层表示；强行用占位符/迁移变量统一会引入新机制（第 3 项）。替代：改 schema/迁移语义由代码注入默认值（牵涉大、改判据，不取）。本选择合并范围严格限定为「UI 内 9 处 → 1 处」。
- **[选择] Q6 — S4 精修口径为「逐条只按三分类：A 与代码不符 / B 复述代码且无规则锚点 / C 有规则锚点或裁定引用」，凡带 02 原件 seq、`fill.json` notes、GRILL D 编号的注释一律保留，锚点核对对象是原件**。理由：用户 2026-11-07 裁定「功能完整对照权威验收勾选列表验收」，锚点核对对象必须是 `02_现行规则原件_已修正/`、`artifacts/B03/fill.json` notes（含 `notes[13]` 裁定）、`09_需求补全与用户裁决/` 的 GRILL D 编号，不是 `tidy-s4.json` 宽口径；「讲为什么的留」出预置单 §S4；编号子项对应规则子条款、删则丢覆盖映射；宁可漏不可吵。**替代**：① 按体检报告宽口径 246 条直接删（含锚点/why 注释，违「一律保留」，否决）；② 更激进把 K-TRACE 25 条纳入删（丢子项映射，不取）；③ 更保守只删 3 条（精修形同没做，不取）。三分类按「连续 `//` 块」判定（一审 B-1），类 C 留 226 / 类 B 删 20 块（21 行），精修表 20 块即本口径产物（v1.3 逐块复扫：20 块中 19 块单行、1 块两行，逐块锚点扫描 0 命中，括号内纯数字计入 seq 形态；逐块原文与扫描结果见修订记录 v1.3 块级复扫补记）。
- **[选择] Q7 — S4 草稿删除前先做字节快照到 `D:\tmp\tidy-drafts-backup\` 作为唯一回滚手段**〔**待一审/用户裁定**，偏差 D2/D3〕。理由：实测 3 份草稿仅在镜像、仓库无、git 无历史（§0.3 D2），任务文字「git 有历史」不成立，无快照则不可回滚。替代：① 直接删不备份（不可回滚，否决）；② 移进仓库留档（污染仓库、把废料入库，否决）。
- **[选择] Q8 — S6 移出段落（席位细则、重审触发线全文、§7.1 已完成清单明细）落点为 `ledger/README.md` 新增「协作细则」段**，`AGENTS.md` 只留一行路标。理由：这些是可从 `artifacts/` 推导的派生叙述，留在唯一入口 = 同一事实多处表示（第 5 项）；`ledger/README.md` 已存在且 §5 已承认其为指针载体，**不新建文件**。替代：① 不移走只删（丢细节、动权威条款，否决）；② 新建 `docs/协作细则.md`（新文件，不取）；③ 移进 `artifacts/` 审核证据区（混审计证据，否决）。
- **[选择] Q9 — S6「规则表 `| 规则 | 由什么拦住 |`」补 5 行（每项最高要求 → 对应拦截机制），只写「由什么拦住」、不复述规则正文**。理由：prove-it 只要求表头存在，行内容未定；5 行对齐五项最高要求、由既有校验/审核机制拦住，可核。替代：① 只留表头不写行（空表无信息，不取）；② 把规则正文搬进表（违反「方案不重述规则」，否决）。
- **[选择] Q10 — T5-1 反向验收入口径改用「组 B 逐键检出证据 + 删 5 键后工具 PASS」作为集成前 gate**，原字面口径（组 A 报 4 条 + 删回 PASS）未达（§0.3 D9），交主控裁定〔**待一审/用户裁定**，偏差 D9〕。理由：工具「按属性名全局计数、不归因对象」的漏报侧使组 A 同名键不单列；基线本身 `FAIL hits=5`，删回不会变 PASS；组 B 已证明逐键检出、8 次探针全还原，工具判定逻辑无误。替代：① 改工具为「归因对象计数」（引入误报风险、违「宁可漏不可吵」，不取）；② 设白名单跳过（违第 4 项，不取）；③ 谎报字面验收已过（否决）。
- **[选择] Q11 — 批次编排取 B1—B5 五小批 + P0/G1—G4 四道 gate，B3（S2+T5-1）排在 B2（S1）后、B4（S3）前**。理由：遵循预置单 §T5-1「与 S2 同批、排在 S1 之后 S3 之前」；B1 先删注释使行号漂移一次、B2 按标题拆分；每批独立验收/回滚，改一处只动一批（第 5 项）。替代：① 一次性大改（牵涉太多、失败难定位，不取）；② 把 T5-1 工具接线提到 B1（基线恒红，否决）；③ 先集成工具后删键（校验链恒红，否决）。
- **[选择] Q12 — §5 `readers.md` 列集取「键/导出名 | 定义位置(path:line) | src 读点 | tests 读点 | 处置」五列**。理由：§T5-1 原件只指定文件、未指定列（一审 N-2 点名属「原件没写的选择」）；五列逐条可对到 `tidy-s2.json` 的 grep 证据、支持一审复核（第 5 项：登记一处、可核）。替代：① 只列名字不带读点/证据（无法复核，不取）；② 加白名单列/豁免机制（违「不设白名单」，否决）。
- **[选择] Q13 — §6.3 `tmp_q.py` 处置取删除（而非移入 `tools/`）**〔**待一审/用户裁定**，偏差 D4〕。理由：无调用方一次性脚本，`tools/` 只放有职责的校验工具，移入即制造无调用方文件（第 4 项）；git 有历史可 `git restore` 回滚。替代：① 移入 `tools/`（无调用方文件换个目录，不取）；② 保留原样（废料留存，不取）。
- **[选择] Q14 — §3.1/§3.2 项 a（e2e 色值/尺寸硬编码）与项 c（停用隐藏双判定）结论取「保留为独立判据 / 分层事实，零改动」**〔**待一审/用户裁定**〕。理由：e2e 断言是测试判据、`tokens.json` 是产品表示，两者可独立演化（合并即自证循环，§3.1）；服务端事件产出与 UI 稳态过滤是分层事实（§3.2）；裁定前零改动最保守（预置单 §S3「由用户裁定，不得自行合并」）。替代：① e2e 改读 `tokens.json`（测试与实现同源，否决）；② UI 改读服务端 `hideButton`（跨层反向依赖，不取）。

> **本节验收锚点**：原件/裁定已写明的不列为工程选择项（如 S2 的 TEST_ONLY 只登记、§7.2 接线时机、prove-it 截图 ≥27）；本节 14 项工程选择（Q1—Q14）的合理性验收对照 = 项目最高要求五项原文 + `ledger/rules.jsonl` 对应 seq + 预置单 §S1—S7 / §T5-1 规格 + `AGENTS.md` §4 重做协议「原件没写的才叫选择」；**每项工程选择须经一审/二审审查 PASS 且用户点头**（不得由方案自证、不得由体检报告结论代替）。Q1 / Q7 / Q10 / Q13 / Q14 连同偏差 D1 / D2·D3 / D4 / D9 / D10 共 5 处实测偏差维持如实列出，标注「待一审/用户裁定」。

---

## 附录 A：S4 246 条逐条判定表（删/留 + 理由码 + 命中证据）

> 数据源 `tidy-s4-refined.json`（`rows[246]` 每行含 `file/line/text/verdict/code/ev`）+ `tidy-block-rescan.json/.txt`（v1.3 逐块复扫：每块块内全部行原文、边界上下文、锚点 token 扫描）。口径见 §4.1 与登记项 Q6。
> 本表是「逐条判定 删/留+理由」的全量留痕（v1.2 按块重判：行 28/62/69/71 改判**留**；v1.3 逐块复扫：行 33/215 改判**留**）；**删除执行只按 §4.1 的 20 块精修表**，本表 `留` 行一律不动。
> 原文过长处截断 46 字，完整原文见 `tidy-s4-restate-dump.txt` / `tidy-s4.json.restate[]`。
> **三分类映射（判据见 §4.1，锚点核对原件）**：`K-ANCHOR`/`K-WHY`/`K-TRACE` → 类 C（一律保留）；`D-DIVIDER`/`D-SHAPE`/`D-PLAIN` → 类 B（删）；类 A（与代码不符）在 S4 候选内 0 条。判定与锚点扫描单位 = **连续 `//` 注释块**（一审 B-1）：块内任一行带锚点（含括号内纯数字如 `（573）`）→ 整块保留。理由码是**发现来源**的细分标签，不作「删/留」判据；本表仅为逐条判定留痕。拟删 20 块的「命中证据」栏为块级口径（块范围 + 逐块锚点扫描结果），块内全部行原文统一见修订记录 v1.3 块级复扫补记。

| # | 文件:行 | 判定 | 理由码 | 命中证据 | 原文（截断） |
|---|---|---|---|---|---|
| 1 | `src/server/account-health/faults.js:3` | **留** | `K-ANCHOR` | 172 | 172：画师列表错误文字入口与 F13 处理区通过同一 sharedIssueId 指向同一… |
| 2 | `src/server/account-health/faults.js:11` | **留** | `K-ANCHOR` | 163 | （163/172）；同账号其它故障种类与尚未解决的 F13 事项继续保留。 |
| 3 | `src/server/account-health/faults.js:22` | **留** | `K-ANCHOR` | 166 | 166 T04=B / 144 / 173 / 152：一次可信账号主页 404 归并到同一… |
| 4 | `src/server/account-health/faults.js:58` | **留** | `K-WHY` | 可核 | 主待办外键即可核查（可能没有 open 故障、account_fault_id 为 0），故… |
| 5 | `src/server/account-health/faults.js:59` | **留** | `K-ANCHOR` | 168 | 168：detail 承载可区分的旧请求身份（发出时/当前状态版本）；事件 at 列承载旧请… |
| 6 | `src/server/account-health/faults.js:60` | **留** | `K-WHY` | 调用方 | 审计字段由调用方完整给出（产品路径 applyProbeResult 恒传版本），版本身份无… |
| 7 | `src/server/account-health/human-actions.js:15` | **留** | `K-ANCHOR` | 154 | 154 R08=A：首次 30 天从右键确认停用瞬间起算（nowMs 即确认时刻，非写库成功… |
| 8 | `src/server/account-health/human-actions.js:18` | **留** | `K-ANCHOR` | 145 | 145：停用后隐藏该账号来源按钮、进入 1/2/4 个月探活（由 initialPlan 承… |
| 9 | `src/server/account-health/human-actions.js:33` | **留** | `K-ANCHOR` | 159 | 159/168：版本推进 + pending 清零使旧在途探活结果作废（见 applyPro… |
| 10 | `src/server/account-health/human-actions.js:37` | **留** | `K-ANCHOR` | 162 | 162 M04=B：先真实持久化，成功后才把新 record 作为已生效状态返回（调用方据此… |
| 11 | `src/server/account-health/human-actions.js:50` | **留** | `K-ANCHOR` | 159 | 159/160/164/168：旧轮次/旧状态下启动的探活结果按状态版本作废，仅作审计， |
| 12 | `src/server/account-health/human-actions.js:59` | **留** | `K-ANCHOR` | 160 | 160 M02=A / 168 K01=A：审计带旧请求时间（result.at）与旧请求身… |
| 13 | `src/server/account-health/human-actions.js:91` | **留** | `K-ANCHOR` | 167 | 167/169/171/K04=B：人工正常后滚动 24 小时内，暂停该账号新发起的全部「专… |
| 14 | `src/server/account-health/probe-plan.js:15` | **留** | `K-ANCHOR` | 146 | 146：相邻间隔 1→2→4→4→4…，第四段起永久重复，非 1/2/4/8 指数递增。 |
| 15 | `src/server/account-health/probe-plan.js:23` | **留** | `K-ANCHOR` | 147 | 147：无错过、无异常时累计检查点 30 / 90 / 210 / 330… 天。 |
| 16 | `src/server/account-health/probe-plan.js:48` | **留** | `K-ANCHOR` | 240 | 返回的是下一档档位；示例：停用 240 天 → 跨过 30/90/210 → 返回 3（下一… |
| 17 | `src/server/account-health/probe-plan.js:72` | **留** | `K-ANCHOR` | 151 | 151：平台 Retry-After / 明确更长等待优先于 7 天节奏；秒数与 HTTP … |
| 18 | `src/server/account-health/probe-plan.js:101` | **留** | `K-ANCHOR` | 167 | 167/169/171：24 小时滚动冷却，用持久保存的生效时刻与电脑系统当前时间之差判定； |
| 19 | `src/server/account-health/probe-runner.js:20` | **留** | `K-ANCHOR` | 159 | 交回一次探活结果。version = 该请求启动时的账号状态版本；迟到结果版本落后即作废（1… |
| 20 | `src/server/account-health/probe-runner.js:21` | **留** | `K-WHY` | 注入 | 集成用例直接注入带旧 version 的结果来覆盖「人工状态已改变后才返回」的在途情形。 |
| 21 | `src/server/account-health/probe-runner.js:38` | **留** | `K-WHY` | 单一实现 | 旧请求身份与时间由 applyProbeResult 的 audit 承载，经 append… |
| 22 | `src/server/account-health/probe-runner.js:50` | **留** | `K-ANCHOR` | 152 | 152/166：可信主页 404/410 归并到同一主待办并留逐次事件历史。 |
| 23 | `src/server/account-health/probe-runner.js:63` | **留** | `K-WHY` | 真实 | 对已保存的同一平台同一账号主页做一次真实探活（url 由 profile.js 用注入 ba… |
| 24 | `src/server/account-health/probe-runner.js:75` | **留** | `K-ANCHOR` | RFC | 应等待的时长，以响应接收时刻起算（RFC 9110）；时钟由注入的 clock 供耗时场景区… |
| 25 | `src/server/account-health/probe-runner.js:95` | **留** | `K-ANCHOR` | 560 | 560：后端低频检查已归档的可靠身份账号是否恢复，确认后「取消归档」。 |
| 26 | `src/server/account-health/probe-verdict.js:9` | **删** | `D-SHAPE` | 块级复扫 #1：块 = :8—:9（2 行），两行均纯数据形状、块内锚点扫描 0 命中；:8 随块删（原属 914 未分类余量，不在本表 246 行内） | expected: { platform, accountUid, baseUrl }（同块 :8—:9 整块删，逐行原文见补记 #1） |
| 27 | `src/server/account-health/probe-verdict.js:18` | **留** | `K-ANCHOR` | 152 | 152：对保存的原平台原账号主页发出真实请求并得可信 404/410 → 本轮有效「仍未恢复… |
| 28 | `src/server/account-health/probe-verdict.js:27` | **留** | `K-ANCHOR` | 块级锚点：同块 :26 带 seq 148/155/162—165（一审 B-1 整改，整块保留） | 最终网址反解出的账号标识与已保存值一致、页面为正常账号主页结构。 |
| 29 | `src/server/account-health/probe-verdict.js:32` | **留** | `K-ANCHOR` | 156 | 156 H02=A：最终网址账号稳定标识与保存值一致；158 H04=B：无可靠账号式标识的… |
| 30 | `src/server/account-health/repository.js:3` | **留** | `K-WHY` | 产出状态 | 纯函数（probe-plan / probe-verdict / human-actions… |
| 31 | `src/server/account-health/repository.js:25` | **删** | `D-DIVIDER` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | ---- account_check：账号状态 / 版本 / 探活计划 ---- |
| 32 | `src/server/account-health/repository.js:47` | **删** | `D-DIVIDER` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | ---- account_fault + fault_event：主待办与事件历史（读成纯函… |
| 33 | `src/server/account-health/repository.js:71` | **留** | `K-WHY` | 块级：同块 :72「只增不改证据（§4）：事件只追加，不回写历史。」为约束/为什么，与原 #7 同口径（一审 r2 整改，整块保留；补记 X-4） | 把纯函数产出的 next 状态落到库（prev 是调用前的快照）：追加新主待办、改已解决态、… |
| 34 | `src/server/account-health/repository.js:97` | **留** | `K-ANCHOR` | 163 | 163/166：主待办已解决后再次出现新的可信 404，按同一共享故障 ID 重新进入处理区 |
| 35 | `src/server/account-health/repository.js:129` | **留** | `K-ANCHOR` | 162 | 162/163：一次人工处置的三处写入（账号状态、人工动作、当次故障解决）共用同一持久事务， |
| 36 | `src/server/account-health/repository.js:141` | **留** | `K-ANCHOR` | 162 | ---- account_action：人工处置日志（先持久化成功才记，162） ---- |
| 37 | `src/server/account-health/routes.js:26` | **留** | `K-ANCHOR` | 145 | 145/154/161/162/163/170：人工「正常 / 停用」。先持久化，成功后才发… |
| 38 | `src/server/account-health/routes.js:46` | **留** | `K-WHY` | 故 | 故障对象（本域负责的主页故障），复用 faults.js 的 resolveIssue 单一… |
| 39 | `src/server/account-health/routes.js:52` | **留** | `K-ANCHOR` | 162 | 162：账号状态、人工动作、当次故障解决在同一持久事务中成功或回滚。 |
| 40 | `src/server/account-health/routes.js:61` | **留** | `K-ANCHOR` | 162 | 162：保存失败如实反馈原因——result.error（持久化边界抛出的真实失败）经既有返… |
| 41 | `src/server/artist-panel/query.js:5` | **留** | `K-WHY` | 故 | （状态 / 最近判定 / open 故障含共享标识 issue 与最近事件 detail）。 |
| 42 | `src/server/artist-panel/query.js:11` | **留** | `K-WHY` | 故 | 健康域一次读出：open 故障按账号归组；事件 detail 经 faultId → iss… |
| 43 | `src/server/db.js:22` | **留** | `K-WHY` | 共用 | 嵌套用 SAVEPOINT/RELEASE/ROLLBACK TO；迁移与复合写入共用这一套… |
| 44 | `src/server/identity/binding.js:2` | **留** | `K-ANCHOR` | 537 | 解绑/归档/恢复的状态机（537—549、551、557—559、561）。 |
| 45 | `src/server/identity/binding.js:44` | **留** | `K-ANCHOR` | 545 | 545：新画师首次收录即登记全量任务（登记在抓取集合行；完成位在账号维度，见 account… |
| 46 | `src/server/identity/binding.js:54` | **留** | `K-ANCHOR` | 547 | 547 (3) / 554 (2)：人工确认身份后转正常并纳入抓取。 |
| 47 | `src/server/identity/binding.js:103` | **留** | `K-ANCHOR` | 537 | 537 (3)：人工改判到另一画师；R11c 改判事件与冲突状态无关。 |
| 48 | `src/server/identity/binding.js:125` | **留** | `K-ANCHOR` | 538 | 538：仅人工操作可改写既有绑定（人工覆盖自动）。 |
| 49 | `src/server/identity/binding.js:235` | **留** | `K-ANCHOR` | 557 | 557 (2)(3)：归档需用户确认；归档后按同一重算函数处理原画师，并随响应返回本次键判定… |
| 50 | `src/server/identity/names.js:1` | **留** | `K-ANCHOR` | 541 | 画师命名与别名：标准名解析、平台名保留、改名、检索、证伪（541/550/562/563/5… |
| 51 | `src/server/identity/names.js:21` | **留** | `K-ANCHOR` | 541 | 541 (3)：各平台名全部作为别名保留且可检索；来源快照 REPLACE 后由单一权威重算… |
| 52 | `src/server/identity/names.js:48` | **留** | `K-ANCHOR` | 556 | 556 (2)：用户名改变后旧显示名转为历史别名保留。 |
| 53 | `src/server/identity/repository.js:27` | **留** | `K-ANCHOR` | 546 | ---- artist（546 重新收录 / 547 待识别 / 554 恢复识别）---- |
| 54 | `src/server/identity/repository.js:52` | **留** | `K-ANCHOR` | 541 | ---- artist_name（541/562 命名与别名 / 563 改名 / 564 … |
| 55 | `src/server/identity/repository.js:200` | **留** | `K-ANCHOR` | 537 | 537 人工绑定优先：人工确认把已存在的自动绑定改判到人工指定的画师。 |
| 56 | `src/server/identity/repository.js:215` | **留** | `K-ANCHOR` | R08 | R08/S11：归零回「待识别」时同步移出抓取集合。 |
| 57 | `src/server/identity/repository.js:289` | **留** | `K-ANCHOR` | 537 | ---- identity_event（72/537/538/539/548 的追溯记录）-… |
| 58 | `src/server/identity/routes.js:3` | **留** | `K-ANCHOR` | 入口② | 与 POST /api/accounts（入口②）；没有第三条人工绑定路径。 |
| 59 | `src/server/library/naming.js:3` | **留** | `K-ANCHOR` | 592 | - 592：界面显示来源原名，本地目录名做非法字符替换，替换表可核、映射可追溯。 |
| 60 | `src/server/library/naming.js:4` | **留** | `K-ANCHOR` | 566 | - 566：文件名含旧名/旧别名→标准名；无画师名→追加；旋转记录随改名同步。 |
| 61 | `src/server/library/naming.js:7` | **留** | `K-WHY` | 目录名＝ | 目录名＝画师名；图片名＝「<作品编号>[ p<页码>] <画师名>.<格式>」； |
| 62 | `src/server/library/naming.js:21` | **留** | `K-ANCHOR` | 块级锚点：同块 :20 带（573）＝seq 573 / GM-064（一审 B-1 整改，整块保留） | 与元数据文件（如 _name_history.md）区分开。 |
| 63 | `src/server/library/naming.js:26` | **留** | `K-ANCHOR` | 592 | 592：来源原名 → 本地目录名。返回替换明细，使「原名与本地名映射」可追溯； |
| 64 | `src/server/library/naming.js:70` | **留** | `K-WHY` | 因而 | 编号、页码、格式都在原名里，因而一并保留。 |
| 65 | `src/server/library/naming.js:82` | **留** | `K-ANCHOR` | 592 | standardName 为来源标准名；本地文件名取其合法本地名（与 592 同一映射）。 |
| 66 | `src/server/library/path-config.js:26` | **留** | `K-ANCHOR` | B06 | 受影响的正式图片下载执行面在 B06，改名期间的保存闸门由 renamer 复用同一 gat… |
| 67 | `src/server/library/renamer.js:2` | **留** | `K-ANCHOR` | notes[ | notes[4]：本地改名（目录名＋图片名＋路径同步）在 565/566/567/589/5… |
| 68 | `src/server/library/renamer.js:46` | **留** | `K-WHY` | 共用 | 两类触发点共用同一份 moves 与同一套语义： |
| 69 | `src/server/library/renamer.js:47` | **留** | `K-WHY` | 前提：来源目录此时尚未删除；同块 :46/:48/:50 均留（一审 B-1 整改，整块保留） | - moveAll 移动中断：count 为已完成前缀，dirs 为空（来源目录此时尚未删除… |
| 70 | `src/server/library/renamer.js:48` | **留** | `K-WHY` | 枚举 | - moveAll 完成后的失败（改名 / 合并皆然）：count 为全部，dirs 为搬移… |
| 71 | `src/server/library/renamer.js:49` | **留** | `K-WHY` | :48 bullet 续句，删则断句；同块保留（一审 B-1 整改，整块保留） | 集合（含空子目录；改名为旧目录各组、合并为各来源各组）。 |
| 72 | `src/server/library/renamer.js:50` | **留** | `K-WHY` | 必已存在 | dirs 先以 recursive mkdir 重建（空目录也回到原位），逐文件搬回时其父目… |
| 73 | `src/server/library/renamer.js:64` | **留** | `K-WHY` | 任一时刻 | 任一时刻每张图片都在盘上且内容逐字节一致。 |
| 74 | `src/server/library/renamer.js:125` | **留** | `K-WHY` | 边界 | 后台重试的异常接收边界：定时器责任层承接 retryPendingRename 逃逸的异常（… |
| 75 | `src/server/library/renamer.js:143` | **留** | `K-WHY` | 收复 | 失败收复共用的状态：moves / oldDirs / moveCompleted 在 tr… |
| 76 | `src/server/library/renamer.js:150` | **留** | `K-WHY` | 枚举 | 目标目录创建及其后的枚举纳入本次收复范围：mkdirSync 之后任一失败（含一次性枚举故障… |
| 77 | `src/server/library/renamer.js:172` | **留** | `K-WHY` | 此时已空 | 旧目录各组此时已空；先删子目录再删顶层，完成「切换」。 |
| 78 | `src/server/library/renamer.js:177` | **留** | `K-ANCHOR` | 593 | 593(3)：记录中的路径同步更新。 |
| 79 | `src/server/library/renamer.js:189` | **留** | `K-WHY` | 逆序 | 搬移完成后的失败（删旧目录 / repo.transaction）：按 moves 逆序把文… |
| 80 | `src/server/library/renamer.js:190` | **留** | `K-WHY` | 含一层 | 重建旧目录（含一层空子目录），文件系统回到改名前的「仍是原名」状态后， |
| 81 | `src/server/library/renamer.js:194` | **留** | `K-WHY` | 收敛 | 失败收敛为「仍是原名」：仅清掉本次自建且已空的目标目录（非空 / 非自建一律保留）。 |
| 82 | `src/server/library/renamer.js:204` | **留** | `K-ANCHOR` | 590 | 590/591：改名期间暂停保存，成功后自动恢复；失败继续旧目录并后台有界重试。 |
| 83 | `src/server/library/renamer.js:235` | **留** | `K-ANCHOR` | 591 | 591(2)(3)：后台有界重试；成功后切到新目录，已下载文件按 593 迁移/改名。 |
| 84 | `src/server/library/renamer.js:239` | **留** | `K-WHY` | 终态 | 失败终态是重试职责的统一闸门：后台回调（runBackgroundRetry）与直接重试都经… |
| 85 | `src/server/library/renamer.js:271` | **留** | `K-ANCHOR` | 565 | 565：同一画师多文件夹合并；按目标组维护内存占用名集合，全来源规划完再统一移动。 |
| 86 | `src/server/library/renamer.js:272` | **留** | `K-ANCHOR` | D019 | D019:42：来源存在的一层子目录（含空目录）在目标侧保留结构；组内文件一律走标准名替换 |
| 87 | `src/server/library/renamer.js:289` | **留** | `K-WHY` | 枚举 | 合并前枚举到的来源目录（含无文件的空子目录）：完成后失败时按此重建，回到合并前状态。 |
| 88 | `src/server/library/renamer.js:295` | **留** | `K-WHY` | 占用名集合 | 目标组的占用名集合：初始为磁盘已有名，filePlan 每次产出即写入同一集合； |
| 89 | `src/server/library/renamer.js:332` | **留** | `K-WHY` | 此时已空 | 源目录各组此时已空；先删空子目录，再删顶层目录。 |
| 90 | `src/server/library/renamer.js:350` | **留** | `K-WHY` | 逆序 | moveAll 之后的失败（删源目录 / repo.transaction）：按 allMo… |
| 91 | `src/server/library/repair.js:52` | **留** | `K-ANCHOR` | 256 | 批准后才允许执行：源文件存在性与 SHA256 核验、目标安全与存在保护、完整备份、 |
| 92 | `src/server/library/repair.js:53` | **留** | `K-WHY` | 回滚 | 迁移前后校验、记录路径一致性更新、中途失败回滚。未批准 0 文件操作。 |
| 93 | `src/server/library/repository.js:16` | **留** | `K-ANCHOR` | 578 | ---- library_config（单行；578/579/580）---- |
| 94 | `src/server/library/repository.js:44` | **留** | `K-ANCHOR` | 571 | ---- artist_folder（571/565/567/589/592/593/578… |
| 95 | `src/server/library/repository.js:69` | **留** | `K-ANCHOR` | 569 | ---- local_file（569/572/573/585/586/587/588/59… |
| 96 | `src/server/library/repository.js:109` | **留** | `K-ANCHOR` | 578 | ---- 供「配置与画师数据完整」快照断言（578(2)(3)）---- |
| 97 | `src/server/library/routes.js:34` | **留** | `K-ANCHOR` | 578 | 578/580：路径切换（暂存—提交；失败如实呈现为未完成）。 |
| 98 | `src/server/library/routes.js:44` | **留** | `K-ANCHOR` | 575 | 575/585/586：手动刷新扫描 + 正式原图存在性核查（同一时机实现点）。 |
| 99 | `src/server/library/scanner.js:28` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 一个目录内的文件级同步；relDir 为该目录在记录中的相对路径。 |
| 100 | `src/server/library/scanner.js:40` | **留** | `K-ANCHOR` | 572 | 572：可靠匹配 = 文件名中的画师名与目录名（＝画师名＝真值）一致。 |
| 101 | `src/server/library/scanner.js:94` | **留** | `K-ANCHOR` | 574 | 574/570/583：文件夹级移除在本次扫描确认盘上缺席后同步清除（确认＝盘上核实缺席）。 |
| 102 | `src/server/main.js:23` | **留** | `K-ANCHOR` | M5 | panel-changed → 前端重取读取面）；完整画师侧栏面板壳仍归 M5。 |
| 103 | `src/server/platform/http-get.js:61` | **留** | `K-WHY` | 前提 | 调用前提由上游保证：仅在本文件 fetch 成功、正文读取成功后执行，两参均已是 |
| 104 | `src/server/platform/profile.js:7` | **留** | `K-WHY` | 由组合根注入 | baseUrl 由组合根注入（与 libraryRoot/schedule 同款注入风格），… |
| 105 | `src/server/platform/profile.js:19` | **留** | `K-WHY` | 边界 | finalUrl 是外部输入边界：res.url 的 pathname 可含任意百分号序列，… |
| 106 | `src/server/platform/profile.js:20` | **留** | `K-WHY` | 统一 | 可解码（decodeURIComponent 对畸形百分号抛 URIError），解析/解码… |
| 107 | `src/server/platform/sessions.js:2` | **留** | `K-ANCHOR` | B02 | 当前 B02 未施工：应用没有合法会话，返回「无可用会话」。 |
| 108 | `tests/e2e/account-buttons.spec.js:4` | **留** | `K-WHY` | 夹具 | 七态状态矩阵在 tests/e2e/fixtures/m3-env.js（原组件内 LOCA… |
| 109 | `tests/e2e/account-buttons.spec.js:310` | **留** | `K-WHY` | 真实 | 真实持久化失败（非请求中断）：SQLite RAISE(ABORT) 使 account_c… |
| 110 | `tests/e2e/account-buttons.spec.js:341` | **留** | `K-ANCHOR` | 200 | 后台核验恢复（真实 runProbe：假平台转 200）→ 状态 active、当次故障解决 |
| 111 | `tests/e2e/fixtures/m3-env.js:3` | **留** | `K-ANCHOR` | 纪律 | 同一纪律：种子一律经真实路径建立（身份域仓储建档 → POST /api/accounts；… |
| 112 | `tests/e2e/fixtures/m3-env.js:77` | **留** | `K-WHY` | 真实 | 停用走真实写端点，「原因缺失」经仓储持久边界注入无事件 detail 的 open 故障。无… |
| 113 | `tests/e2e/fixtures/m3-env.js:81` | **留** | `K-ANCHOR` | 404 | 故障：可信主页 404 → open 主页故障 + 事件 detail（tooltip 可核… |
| 114 | `tests/e2e/fixtures/m3-env.js:93` | **留** | `K-WHY` | 缺省 | 正常：无任何健康域记录（active 缺省） |
| 115 | `tests/e2e/fixtures/m3-env.js:95` | **留** | `K-WHY` | 故 | 双问题：主页故障 + 身份待确认并存 |
| 116 | `tests/e2e/fixtures/m3-env.js:125` | **留** | `K-ANCHOR` | G152 | 停用：真实写端点持久停用（G152 隐藏） |
| 117 | `tests/integration/account-health/_fixture.js:140` | **留** | `K-WHY` | 供 | 返回该账号在假平台上的主页路径，供 runProbe 构造已保存的同一平台同一账号请求。 |
| 118 | `tests/integration/account-health/actions.test.js:1` | **留** | `K-ANCHOR` | M3 | M3 人工处置 HTTP 端点集成测试：真实 /api（createHandler）+ 临时… |
| 119 | `tests/integration/account-health/actions.test.js:109` | **留** | `K-ANCHOR` | 404 | 当次可信 404 故障：经既有 F13 路径进入处理区（版本 0）。 |
| 120 | `tests/integration/account-health/actions.test.js:145` | **留** | `K-ANCHOR` | 404 | 此后新的可信 404：按当前账号状态版本交付（旧轮次结果作废另案），仍走既有 F13 路径。 |
| 121 | `tests/integration/account-health/actions.test.js:151` | **留** | `K-WHY` | 反例 | (b) 反例：若此前正常裁决被当成永久白名单，此处应为空；实际重新进入处理区。 |
| 122 | `tests/integration/account-health/actions.test.js:241` | **留** | `K-ANCHOR` | 整改轮 | ---- r3 整改轮：一审 FR-M3-01 / FR-M3-02 的区分能力反例（先在 … |
| 123 | `tests/integration/account-health/actions.test.js:297` | **留** | `K-WHY` | 读回 | 四者全回旧值（数据库读回） |
| 124 | `tests/integration/account-health/runner.test.js:55` | **留** | `K-WHY` | 读回 | 重启后读回：新建 repository 指向同一 db 文件，计划仍持久保留。 |
| 125 | `tests/integration/account-health/runner.test.js:67` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 启动时版本为 0 的旧探活，在人工停用后才返回 success。 |
| 126 | `tests/integration/account-health/runner.test.js:208` | **留** | `K-ANCHOR` | 整改轮 | ---- r3 整改轮：一审 FR-M3-04 / FR-M3-05 的区分能力反例（先在 … |
| 127 | `tests/integration/account-health/runner.test.js:264` | **留** | `K-ANCHOR` | RFC | 注入 fetch 在返回前推进注入时钟 5000ms：模拟响应耗时（RFC 9110：秒数表… |
| 128 | `tests/integration/account-health/runner.test.js:277` | **留** | `K-WHY` | 缺陷行为 | 排期 = 响应接收时刻（START+5000）+ 30 天；若仍从请求发出时刻起算则为 ST… |
| 129 | `tests/integration/account-health/runner.test.js:290` | **留** | `K-WHY` | 读回 | 重启后读回：新建 repository 指向同一库；原观察（状态码/分类原因/请求时间）随计… |
| 130 | `tests/integration/account-health/runner.test.js:354` | **留** | `K-ANCHOR` | 149 | 重启读回：原观察随计划持久保留（149）。 |
| 131 | `tests/integration/account-health/sse.test.js:3` | **留** | `K-WHY` | 真实 | 落地——raw 路由经真实 createHandler 路由面订阅；广播原语另以直连 sub… |
| 132 | `tests/integration/account-health/sse.test.js:4` | **留** | `K-WHY` | 注入 | 组合根 main.js 把 publish 注入 account-health 域。 |
| 133 | `tests/integration/identity/binding.test.js:142` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 原画师经人工绑定取得账号；目标画师为默认待识别、绑定前无抓取范围。 |
| 134 | `tests/integration/identity/binding.test.js:156` | **留** | `K-ANCHOR` | R11c | R11c：改判留痕事件名与冲突状态无关。 |
| 135 | `tests/integration/identity/conflicts.test.js:40` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 同画师同平台合法多账号 |
| 136 | `tests/integration/identity/conflicts.test.js:107` | **留** | `K-ANCHOR` | R11b | R11b / R19：改判到尚未占有该键的第三画师，该键仍挂两画师、冲突数仍 1。 |
| 137 | `tests/integration/identity/conflicts.test.js:127` | **留** | `K-ANCHOR` | R11b | R11b：四个写入动作的响应形状与本次键判定结果。 |
| 138 | `tests/integration/identity/conflicts.test.js:144` | **留** | `K-ANCHOR` | R11a | R11a / S5：归档账号退出有效集后该键冲突解除。 |
| 139 | `tests/integration/identity/names.test.js:159` | **留** | `K-ANCHOR` | R2C-02 | R2C-02 E02：Y 改名→P 临时采用其旧名→P 再改名，悬停仍保留曾用标准名。 |
| 140 | `tests/integration/identity/repository.test.js:229` | **留** | `K-ANCHOR` | R08 | R08：三出口归零后回待识别、移出集合、画师行仍在。 |
| 141 | `tests/integration/identity/repository.test.js:240` | **留** | `K-ANCHOR` | R08 | R08：自动绑定 + 待识别 + 解绑一个账号后仍待识别。 |
| 142 | `tests/integration/identity/routes.test.js:48` | **留** | `K-WHY` | 0 命中 | 平行绑定路径 0 命中。 |
| 143 | `tests/integration/identity/routes.test.js:50` | **留** | `K-ANCHOR` | 第三条 | 没有 POST /api/artists 这一第三条人工绑定入口。 |
| 144 | `tests/integration/identity/routes.test.js:167` | **留** | `K-WHY` | 0 次 | 1 次存在性检查（requireAccount）+ 1 次结果读取；路由层 0 次。 |
| 145 | `tests/integration/identity/routes.test.js:185` | **留** | `K-TRACE` | (2) | (2) 画师列表读模型：返回该画师行，含 name / status / accounts。 |
| 146 | `tests/integration/identity/routes.test.js:195` | **留** | `K-WHY` | 读回 | 已存在端点 PATCH /api/accounts/:id：改名 2xx 且读回生效。 |
| 147 | `tests/integration/identity/routes.test.js:203` | **留** | `K-WHY` | 读回 | 已存在端点 PATCH /api/accounts/:id：待归档 2xx 且读回生效。 |
| 148 | `tests/integration/identity/schema-negative.test.js:27` | **留** | `K-WHY` | 静态枚举 | 静态枚举：对给定目录逐文件读文本，返回命中该模式的文件清单（正斜杠相对路径）。 |
| 149 | `tests/integration/identity/schema-negative.test.js:48` | **留** | `K-WHY` | 枚举 | 写库调用点枚举：身份域仓库没有任何备注类写入口 |
| 150 | `tests/integration/identity/schema-negative.test.js:50` | **留** | `K-ANCHOR` | 入口枚举 | 入口枚举：没有任何备注类端点或设置项 |
| 151 | `tests/integration/identity/schema-negative.test.js:81` | **留** | `K-WHY` | 静态枚举 | 子项 (1)：schema/web 静态枚举 0 命中——无固定代表作品列与指定封面控件。 |
| 152 | `tests/integration/identity/schema-negative.test.js:109` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 四类既有字段仍存在 |
| 153 | `tests/integration/identity/schema-negative.test.js:148` | **留** | `K-ANCHOR` | R2C-04 | R2C-04：src/web 无公开 uiState、无零消费者字段；tests 仅检查文本… |
| 154 | `tests/integration/identity/transaction.test.js:3` | **留** | `K-WHY` | 断言 | 断言状态、scope、名称、当前名、审计同步回滚，无半写入。用例结束即 DROP TRIGG… |
| 155 | `tests/integration/library/_fixture.js:1` | **留** | `K-ANCHOR` | M2 | M2 集成夹具：临时库（真实文件）+ 临时图库目录（真实文件 I/O）。 |
| 156 | `tests/integration/library/_fixture.js:75` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 在临时图库里造一个画师文件夹（含若干图片、可选 .rot 边车与非图片元数据）。 |
| 157 | `tests/integration/library/path-config.test.js:1` | **留** | `K-ANCHOR` | 578 | 图库路径配置 / 迁移 / 切换闸门集成用例（578/579/580）。 |
| 158 | `tests/integration/library/path-config.test.js:22` | **留** | `K-WHY` | 真实 | 用户已把整个图库搬到新目录（真实文件 I/O 模拟） |
| 159 | `tests/integration/library/path-config.test.js:27` | **留** | `K-TRACE` | (1) | (1) 关联路径指向新目录，图片可经该关联访问 |
| 160 | `tests/integration/library/path-config.test.js:30` | **留** | `K-WHY` | 断言 | (2) 配置与画师数据完整保留（记录数与内容断言） |
| 161 | `tests/integration/library/path-config.test.js:60` | **留** | `K-TRACE` | (1) | (1) 默认管理备份目录随图库位置更新 |
| 162 | `tests/integration/library/path-config.test.js:63` | **留** | `K-TRACE` | (2) | (2) 既有备份记录保留可查 |
| 163 | `tests/integration/library/path-config.test.js:80` | **留** | `K-TRACE` | (1) | (1) 切换期间暂停受影响的正式图片下载任务 |
| 164 | `tests/integration/library/presence.test.js:1` | **留** | `K-ANCHOR` | 569 | 本地正式原图存在性核查集成用例（569/585/586）。 |
| 165 | `tests/integration/library/presence.test.js:45` | **留** | `K-WHY` | 真实 | 手动刷新（真实路由）统一核查一次 |
| 166 | `tests/integration/library/presence.test.js:51` | **留** | `K-WHY` | 枚举 | (2) 监听注册枚举为空（静态） |
| 167 | `tests/integration/library/presence.test.js:70` | **留** | `K-TRACE` | (2) | (2) 确认丢失后更新为缺失状态 |
| 168 | `tests/integration/library/removal.test.js:1` | **留** | `K-ANCHOR` | 570 | 画师移除编排集成用例（570/576/581/582/583/584）。 |
| 169 | `tests/integration/library/removal.test.js:31` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 用户移除画师甲的整个人物文件夹，扫描确认盘上缺席后清除 |
| 170 | `tests/integration/library/removal.test.js:35` | **留** | `K-TRACE` | (1) | (1) 清除画师管理项与关联状态 |
| 171 | `tests/integration/library/removal.test.js:64` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 移除画师甲 |
| 172 | `tests/integration/library/removal.test.js:67` | **留** | `K-ANCHOR` | B06 | (1) 该画师登记项清理（普通封面缓存条目实现归 B06） |
| 173 | `tests/integration/library/removal.test.js:114` | **留** | `K-ANCHOR` | B05 | (1) 清除该画师登记（作品元数据/下载/相似记录执行面归 B05/B06） |
| 174 | `tests/integration/library/renamer.test.js:1` | **留** | `K-WHY` | 真实 | 改名 / 合并 / 失败分支集成用例：临时图库目录上的真实文件 I/O。 |
| 175 | `tests/integration/library/renamer.test.js:2` | **留** | `K-WHY` | 夹具 | 夹具先经真实 API（scanner.scan）建立画师与登记，再调用 renamer 域用… |
| 176 | `tests/integration/library/renamer.test.js:51` | **留** | `K-TRACE` | (3) | (3) 文件夹名与图片名中的画师名同步改为标准名，编号/页码/格式保留 |
| 177 | `tests/integration/library/renamer.test.js:74` | **留** | `K-WHY` | 注入 | 失败注入：目标目录内预先占用一个目标文件名为目录，renameSync 抛错。 |
| 178 | `tests/integration/library/renamer.test.js:85` | **留** | `K-WHY` | 任一时刻 | 任一时刻每张在案图片均可取得且内容逐字节一致 |
| 179 | `tests/integration/library/renamer.test.js:102` | **留** | `K-WHY` | 覆盖 | (1) 覆盖人工命名，执行重命名 |
| 180 | `tests/integration/library/renamer.test.js:114` | **留** | `K-TRACE` | (3) | (3) 下载路径与记录同步 |
| 181 | `tests/integration/library/renamer.test.js:132` | **留** | `K-TRACE` | (3) | (3) 后续下载落到新目录：登记路径指向新目录 |
| 182 | `tests/integration/library/renamer.test.js:147` | **留** | `K-WHY` | 闸门 | (1) 改名期间暂停：闸门历史出现 pause('rename') |
| 183 | `tests/integration/library/renamer.test.js:165` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 制造失败：目标目录已存在 |
| 184 | `tests/integration/library/renamer.test.js:173` | **留** | `K-TRACE` | (2) | (2) 后台按重试策略自动重试：调度队列登记一次 |
| 185 | `tests/integration/library/renamer.test.js:175` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 清除障碍，触发后台重试 |
| 186 | `tests/integration/library/renamer.test.js:178` | **留** | `K-ANCHOR` | 593 | (3) 重试成功后切到新目录，已下载文件按 593 迁移/改名 |
| 187 | `tests/integration/library/renamer.test.js:219` | **留** | `K-TRACE` | (3) | (3) 记录中的路径同步更新 |
| 188 | `tests/integration/library/renamer.test.js:339` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 目标侧同名子目录预先存在（为空），使两侧同名子目录都走逐文件并入。 |
| 189 | `tests/integration/library/renamer.test.js:393` | **留** | `K-WHY` | 覆盖 | 三条用例覆盖 moveAll 之后的三个失败触发点：真实 SQLite UNIQUE(art… |
| 190 | `tests/integration/library/renamer.test.js:394` | **留** | `K-WHY` | 注入 | repo.transaction 注入异常、删源目录阶段失败。r20 代码在三条上均残留半态… |
| 191 | `tests/integration/library/renamer.test.js:452` | **留** | `K-WHY` | 注入 | 向 repo.transaction 注入异常：事务内真实写入照常执行，随后抛错使 with… |
| 192 | `tests/integration/library/renamer.test.js:503` | **留** | `K-WHY` | 必须 | 事务失败 + 目标目录删除失败同时发生：undoMoves 成功，清理失败必须进入返回 er… |
| 193 | `tests/integration/library/renamer.test.js:504` | **留** | `K-WHY` | 权威 | 权威错误通道（含 injected_cleanup_failure）；来源树完整、目标残留目… |
| 194 | `tests/integration/library/renamer.test.js:523` | **留** | `K-WHY` | 注入 | 注入二：本次新建的 createdTarget 删除时抛 injected_cleanup_… |
| 195 | `tests/integration/library/renamer.test.js:604` | **留** | `K-WHY` | 逆序 | 逆序把文件搬回旧目录、重建一层空子目录，旧目录恢复可用后 continueOnOldDir:… |
| 196 | `tests/integration/library/renamer.test.js:625` | **留** | `K-WHY` | 承诺 | 承诺为真的前提：旧目录真实存在、文件已搬回、含一层子目录结构完整 |
| 197 | `tests/integration/library/renamer.test.js:690` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 普通失败（目标目录已存在）：登记 pendingRename + 排队一次后台重试。 |
| 198 | `tests/integration/library/renamer.test.js:695` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 清除障碍，使后台重试能走到「搬移完成后」。 |
| 199 | `tests/integration/library/renamer.test.js:699` | **留** | `K-WHY` | 边界 | 后台回调已新增异常接收边界（runBackgroundRetry）：经调度器触发会收敛为失败… |
| 200 | `tests/integration/library/renamer.test.js:700` | **留** | `K-WHY` | 验证 | 本用例验证的「三入口上抛语义」是 retryPendingRename 直接调用时的契约，故… |
| 201 | `tests/integration/library/renamer.test.js:715` | **留** | `K-WHY` | 默认调度 | (a) 默认调度（setTimeout）下后台定时器回调是异常的最终责任层：本版由后台回调承… |
| 202 | `tests/integration/library/renamer.test.js:718` | **留** | `K-WHY` | 枚举 | (b) 首次 groupsOf 枚举一次性失败（EBUSY 后恢复）：收复须删掉本次自建且为… |
| 203 | `tests/integration/library/renamer.test.js:728` | **留** | `K-WHY` | 默认调度 | 制造普通失败，登记后台待重试（默认调度场景的测试内等价：捕获其后台回调）。 |
| 204 | `tests/integration/library/renamer.test.js:777` | **留** | `K-WHY` | 故 | 一次性故障：仅对旧目录的首次 readdirSync（groupsOf 枚举）注入 EBUS… |
| 205 | `tests/integration/library/renamer.test.js:798` | **留** | `K-WHY` | 收复 | 收复：本次自建且为空的目标目录被删除，旧目录完好、记录仍为旧路径。 |
| 206 | `tests/integration/library/renamer.test.js:816` | **留** | `K-WHY` | 终态 | 失败终态当普通任务继续执行 / 排队 / 耗尽清空。本版在 retryPendingRena… |
| 207 | `tests/integration/library/renamer.test.js:832` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 预建障碍（目标目录已存在）：连续两次改名各排队一个后台回调。 |
| 208 | `tests/integration/library/renamer.test.js:883` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 先制造一次普通失败登记 pending（目标目录已存在），排队一次后台重试。 |
| 209 | `tests/integration/library/renamer.test.js:910` | **留** | `K-WHY` | 终态 | 对失败终态直接重试。 |
| 210 | `tests/integration/library/renamer.test.js:912` | **留** | `K-WHY` | 如实 | 返回值如实反映失败终态：非 ok、非 continueOnOldDir:true 普通失败。 |
| 211 | `tests/integration/library/renamer.test.js:942` | **留** | `K-WHY` | 真实 | 1. 经真实扫描建立 Old 与另一画师 Other。 |
| 212 | `tests/integration/library/renamer.test.js:950` | **留** | `K-TRACE` | 2. | 2. 预建 New 制造普通失败，登记一次后台重试。 |
| 213 | `tests/integration/library/renamer.test.js:987` | **留** | `K-WHY` | 故 | 4. 故障注入已还原；Old 此时为空，实际移除并调用既有确认移除流程，再直接重试。 |
| 214 | `tests/integration/library/renamer.test.js:1027` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 移除 Old（任务所属画师）：任务随移除被清除。 |
| 215 | `tests/integration/library/routes.test.js:2` | **留** | `K-ANCHOR` | 块级锚点：同块 :1 带 seq 587/588/568（一审 r2 整改，整块保留；补记 X-21） | 路由 → 真库（临时文件）→ 真文件系统（临时目录）。 |
| 216 | `tests/integration/library/routes.test.js:15` | **留** | `K-ANCHOR` | M1 | 经真实 API（M1 绑定域）建立两位已入抓取集合的画师 |
| 217 | `tests/integration/library/routes.test.js:20` | **留** | `K-TRACE` | (1) | (1) 勾选或取消后，抓取任务集合与抓取记录前后快照差集为 0 |
| 218 | `tests/integration/library/routes.test.js:25` | **留** | `K-TRACE` | (2) | (2) 未勾选画师仍持续抓取（仍在抓取集合、可观察到） |
| 219 | `tests/integration/library/routes.test.js:38` | **留** | `K-ANCHOR` | 入口枚举 | (1) 入口枚举为空：library 路由无删除本地原图端点，库域产品文件无删除文件操作 |
| 220 | `tests/integration/library/routes.test.js:52` | **留** | `K-TRACE` | (3) | (3) 作品记录、下载历史保留 |
| 221 | `tests/integration/library/routes.test.js:55` | **留** | `K-ANCHOR` | 588 | (4) 用户主动重新下载时按 588 直接执行（触发端点存在） |
| 222 | `tests/integration/library/routes.test.js:69` | **留** | `K-TRACE` | (1) | (1) 缺失状态下点击下载直接发起重下，无二次确认弹窗 |
| 223 | `tests/integration/library/routes.test.js:131` | **留** | `K-WHY` | 逐字节一致 | 文件已迁移、内容逐字节一致、可恢复备份留存 |
| 224 | `tests/integration/library/routes.test.js:162` | **删** | `D-PLAIN` | 块级复扫：单行块，块内锚点扫描 0 命中（补记同序） | 未批准：0 文件操作 |
| 225 | `tests/integration/library/scanner.test.js:1` | **留** | `K-WHY` | 临时库 | 本地目录扫描集成用例：临时库 + 临时图库目录（真实文件 I/O）。 |
| 226 | `tests/integration/library/scanner.test.js:20` | **留** | `K-TRACE` | (1) | (1) 收录为画师 + (2) 初始勾选 |
| 227 | `tests/integration/library/scanner.test.js:39` | **留** | `K-TRACE` | (1) | (1) 可靠匹配 → 标记已拥有/已下载 |
| 228 | `tests/integration/library/scanner.test.js:76` | **留** | `K-TRACE` | (1) | (1) 文件夹级新增同步 |
| 229 | `tests/integration/library/scanner.test.js:81` | **留** | `K-TRACE` | (1) | (1) 文件夹级移除同步（确认盘上缺席后清除） |
| 230 | `tests/integration/library/scanner.test.js:94` | **留** | `K-TRACE` | (1) | (1) 内部文件新增：手动刷新扫描发现 |
| 231 | `tests/integration/library/scanner.test.js:98` | **留** | `K-WHY` | 统一 | (3) 内部文件删除：刷新时机统一核查后标缺失 |
| 232 | `tests/integration/library/scanner.test.js:125` | **留** | `K-TRACE` | (2) | (2) 恢复可访问后正常同步 |
| 233 | `tests/integration/server/db.test.js:55` | **留** | `K-WHY` | 交给 | 同一钩子内先 close 再删目录；Windows 上句柄释放有延迟，交给 fs.rmSyn… |
| 234 | `tests/integration/server/http.test.js:89` | **留** | `K-WHY` | 原始请求行 | 原始请求行 "/..//package.json" 经 URL 解析得 pathname "… |
| 235 | `tests/integration/server/http.test.js:90` | **留** | `K-WHY` | 因此 | path.resolve 因此越出 staticRoot；fetch 无法构造该请求行（会被… |
| 236 | `tests/unit/account-health/faults.test.js:1` | **留** | `K-ANCHOR` | 144 | 144/160/163/165/166/168/172/173 故障归并、主待办与事件历史的… |
| 237 | `tests/unit/account-health/human-actions.test.js:1` | **留** | `K-ANCHOR` | 145 | 145/154/159/160/161/162/163/164/167/168/169/17… |
| 238 | `tests/unit/account-health/probe-plan.test.js:1` | **留** | `K-ANCHOR` | 146 | 146/147/150/151/153/154/167/169/171/560 探活时间策略… |
| 239 | `tests/unit/account-health/probe-verdict.test.js:1` | **留** | `K-ANCHOR` | 148 | 148/149/152/155/156/157/158/173 探活结果分类单元测试。 |
| 240 | `tests/unit/library/naming.test.js:24` | **留** | `K-WHY` | 可追溯 | 原名与本地名映射可追溯：逐项位置 + 字符 + 目标。 |
| 241 | `tests/unit/library/naming.test.js:32` | **留** | `K-TRACE` | (1) | (1) 含旧名 / 已知旧别名 → 标准名 |
| 242 | `tests/unit/library/naming.test.js:41` | **留** | `K-TRACE` | (2) | (2) 无画师名 → 追加标准名 |
| 243 | `tests/unit/library/naming.test.js:62` | **留** | `K-WHY` | 随主文件 | 旋转记录随主文件改名同步：新名 + 同一 .rot 边车。 |
| 244 | `tests/unit/library/naming.test.js:78` | **留** | `K-ANCHOR` | 573 | 无法可靠解析的图片：parse 为 null，但仍被识别为图片（573 人工核对清单）。 |
| 245 | `tests/unit/platform/egress-whitelist.test.js:3` | **留** | `K-ANCHOR` | M5 | identity/identify.js 属 M5、尚未落盘；B06 下载器在 B06 加入… |
| 246 | `tests/unit/platform/egress-whitelist.test.js:51` | **留** | `K-ANCHOR` | M3 | M3 前端首个消费者落地后，守卫从「无网络逻辑」收紧为「仅 fetch('/api/…') … |

**判定汇总**：总数 246 / 留 226 / 删 20 块（21 行；v1.3 逐块复扫，一审 B-1：行 28/62/69/71 由删改留，一审 r2：行 33/215 由删改留；另 `probe-verdict.js:8` 随块 #1 新增纳入删、原属 914 中未分类余量不在本表 246 行内）；分布 {"留/K-ANCHOR":106,"留/K-WHY":95,"删/D-SHAPE":1,"删/D-PLAIN":17,"删/D-DIVIDER":2,"留/K-TRACE":25}。20 块拟删逐块原文见 §4.1 精修表与修订记录 v1.3 块级复扫补记。

---

## 附录 B：证据文件索引（本方案全部数字来源，均可复核）

| 文件（镜像 `D:\tmp\b03r7-exec-k1\`，除非标注仓库） | 内容 | 本方案引用处 |
|---|---|---|
| `tidy-s1-s6-report.md` | **发现清单（非判据）** r1（S1=3/T5-1=5/S2=10/S3=4/S4=249/S5=10/S6=3）；验收判据见 §0.5 权威链 | §0.2、§0.3、全文（仅作发现来源） |
| 仓库 `ledger/rules.jsonl` | seq → id → 02 原件规则原文 | §0.5、§1/§3/§4 验收锚点 |
| 仓库 `artifacts/B03/fill.json` | `rows[seq]` 判定/移交登记 + `notes[13]` 三条裁定原文（18 notes） | §0.5、§1/§3/§4 验收锚点 |
| 仓库 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` | 536 行，规则ID → 验收计划/实际证据/状态；**只读原件，字节不动**（D11） | §0.5、§1/§3 验收锚点仅作对照引用；实施证据载体 `artifacts/B03/tidy-evidence.md`（引用本表规则 ID/行号作对照列） |
| 仓库 `ledger/DECISION_LEDGER.md` §2 | SUP-01…15 逐条验收断言 + 载体批次 | §8.3 |
| 仓库 `artifacts/B03/prove-it-tidy-接入-预置.md` | §4 gate / §1 P1—P4 / §5 S1—S7 验收单原文 | §8.3 |
| `tidy-s1.json` | git cat-file -s 口径：82 文件 / 3 超标（56843/22593/20300 B） | §1.1 |
| `tidy-s1-split.txt / -split2.txt / -split3.txt` | S1 逐份字节、test 块数、切分点为 test() 起点、4/5/6 份对比 | §0.3 D1/D5、§1.1 |
| `tidy-s1-split.cjs / -split2.cjs / -split3.cjs` | 只读测算脚本（非产品代码） | §1.1、§0.2 |
| `tidy-s2.json` | 98 导出 / 475 import / 零引用 0 / 零引用文件 0 / 10 仅-tests 导出 | §5、§0.2 |
| `tidy-s3.cjs / tidy-s3b.cjs` | seq→id 解析（G-CAND-152→145、183→175、184→176、187→179、190→182、V01→1019、V02→1020、V05→1023、V09→1026） | §3、§0.2 |
| `tidy-s4.json` | 914 注释 / 653 留 / 246 复述候选 / 3 草稿 | §4.1、§0.2 |
| `tidy-s4-restate-dump.txt` | 246 条候选原文逐行（32 KB） | 附录 A、§4.1 |
| `tidy-s4-refined.json / .txt` | 246 条逐条判定（v1.3 逐块复扫：留 226 / 删 20 块·21 行）+ 20 块拟删清单 + 按文件分布 | §4.1、附录 A |
| `tidy-block-rescan.cjs / .json / .txt` | v1.3 块级复扫：20 拟删块 + r2 点名 3 块，逐块块内全部行原文、边界上下文、锚点 token 扫描 | §4.1、附录 A、修订记录 v1.3 补记 |
| `tidy-refine.cjs` | 精修判定脚本（理由词表，只读，非产品代码） | §4.1、登记项 Q6 |
| `tidy-s5.json / .log` | 10 条变异：捕获 10/10、改回 10/10、改名 9/10、还原 10/10 | §0.3 D7、§8.4 |
| `tidy-baseline.json` | 全树基线 82 文件 / 464292 B | §0.2、§7.3 |
| `tidy-s6.cjs` | AGENTS.md 150 行 / 11832 B / 2 项缺失实测 | §6.1、§0.3 D8 |
| `t5-reverse.json / .log` | T5-1 反向验证：组 A/组 B 各 4 次、基线 FAIL hits=5、8 次全还原 | §7.3、§0.3 D9 |
| `tools/verify-readers.mjs` | T5-1 工具（镜像，307 行 / 13063 B） | §7、§2.2 |
| `r17h-counts.json` | 四条命令基线 276/20/1、build exit 0 | §8.2 |
| `tidy-digest.cjs / tidy-extract.cjs` | 落盘 JSON 摘要/逐条证据提取（只读） | §0.2 |
| `仓库 AGENTS.md` | 分区/重做协议/协作/§7.2 校验入口（150 行实测） | §6、§7.1、§0.3 D8 |
| `仓库 artifacts/B03/prove-it-tidy-接入-预置.md` | §2 T1—T6、§3 禁止项、§4 gate、§5 S1—S7、§T5-1 | §0.1、§3、§7、§8.3/§8.4 |
| `仓库 tmp_q.py` | 295 B、已跟踪、一次性查询脚本 | §6.3、§0.3 D4 |

> 仓库全程只读；本轮 `git status` 为空。所有 `.cjs`/`.json`/`.txt`/`.log` 均为镜像内分析产物或体检轮落盘证据，**非产品代码**。

---

## 附录 C：方案数字口径汇总（与发现清单对照；验收判据见 §0.5 权威链，不以体检结论为判据）

| 项 | 体检报告（发现来源） | 本方案实测/结论 | 偏差登记 |
|---|---|---|---|
| S1 超标文件 | 3 个（56843 / 22593 / 20300 B） | 3 个，拆 6+2+2 = 10 份 | — |
| S1 renamer 份数 | 建议 4 份 | **6 份为已选方案**（4 份留 30461 B 超标；5 份有达标切法〔Q1 替代①，最大 18304 B〕，取 6 份凭规则族内聚 + 余量充分，非唯一达标） | D1 / Q1 |
| S1 test 块数 | renamer 26 / runner 21 / buttons 20 | **27 / 20 / 20**（合计 67） | D5 |
| T5-1 ZERO_READER | 5 条 | 删 5 键后预期 PASS keys=308 | D9 / Q10 |
| S2 仅-tests 导出 | 10 条 | 10 条全保留 + readers.md 登记 | — |
| S3 重复组 | 4 组 | 3 处置项（组 2 并入组 1 作 a′） | D6 |
| S4 复述候选 | 246 条 + 3 草稿 | 逐块复扫（一审 B-1/r2）：留 226 / **删 20 块（21 行）** + 草稿 3 | Q6 / D2/D3 |
| S4 草稿 git 状态 | 「git 有历史」（任务文字） | **仅镜像、仓库无、git 无历史** → 快照回滚 | D2 / Q7 |
| S5 改名相位 | 任务文字 10/10 | **9/10**（工具选点失当，非垃圾测试） | D7 |
| S6 AGENTS.md | 任务文字「现 67、≤100」 | **150 行 / 11832 B** → 压到 ≤100 | D8 / Q8/Q9 |
| tmp_q.py | 预置单 §T2「untracked」 | **已跟踪**（aaf9a3b），295 B，建议删 | D4 |
| 全树基线 | 82 文件 / 464292 B | 一致（本轮只读复核） | — |
| 四条命令计数 | 276 / 20 / 1 | B1—B5 守恒不变 | §8.2 |
| gate-2 计数 | 预置单 §4「277」 | r17h 删检后实测 **276**，B1—B5 预期 276/20/1 | D10 |

（附录完；下接 §10 报告末尾五项逐条表态）

---

## 10. 报告末尾：五项逐条表态

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖 —— 按用户 2026-11-07 裁定，**功能完整对照权威验收链验收**（`ledger/rules.jsonl` 对应 seq 规则原文 + `artifacts/B03/fill.json` 判定/移交登记 + 验收矩阵 CSV 对应行（只读对照，证据落 `artifacts/B03/tidy-evidence.md`）+ SUP-01…15 断言 + prove-it 验收单），`tidy-s1-s6-report.md` 仅为发现清单；§1—§9 每节「怎么验」末尾均已补「验收锚点」指回该链。本方案不写产品代码、不改断言、不删任何有读者的导出或 test 块；§1 拆分守恒 67 个 test 块与 seq 标题逐字保留、拆分前后 seq 覆盖不丢；§2 只删 5 条 `src=0 tests=0` 的零读者键（全语料 0 读点已 grep 实证，验收依据为最高要求第 4 项原文）；§3 以 `ledger/rules.jsonl` 的 seq 为键逐项对照、a/c 只登记不合并（待裁定）；§4 按「连续 `//` 块」三分类删、块内带锚点（含括号内纯数字 seq）整块一律保留（一审 B-1/r2 逐块复扫后 20 块拟删·21 行、6 条出列，逐块原文与扫描结果见修订记录 v1.3 块级复扫补记）；§5 十条 TEST_ONLY 明确保留；§6 压缩后 §1—§7 功能性条款完整；§8.3 prove-it 逐条勾选验收单与 SUP-01…15；每批验收固定 276/20/1 守恒。**不违反**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试 —— 拆分后 10 份只依赖既有 `node:*`/`_fixture.js`/`src/server/*`，份间互不 import；§3-b 常量落 UI 内、不产生 web→server 反向依赖；a/c 如实登记「服务端产出 vs UI 判定」分层现状供裁定，未擅自合并、未引入跨层依赖。**不违反**。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 —— 全方案无新增机制、无补丁文件、无兼容层、无覆写链；§1 纯搬迁、§2 原地删键、§3-b 字面量直接替换、§4 只删注释与草稿、§6 权威条款逐字保留；T5-1 工具是体检轮已实现并反向验证的校验器，落位与接线不构成产品侧旁路；所有删除/拆分只列方案、获批前零执行。**不违反**。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 —— §2 正是消除 5 条存量无读者键；§3-b 按方案 (a) 只留 2 键、9 处真实消费者，不为不合并的视图模型表示（`homepage_fault`/`normal`）另设键位（一审 B-2 整改；r2 N-c 改写）；§5 判定 10 条 TEST_ONLY「有真实读者、不删」符合第 4 项原意；T5-1 工具不设白名单、不写回退，且集成前先删 5 键使基线 PASS 而非挂恒红校验；§7.2 新增第 4 条是 prove-it/§T5-1 明确要求的校验入口，不新增产品侧判定。**不违反**。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 —— §1 按功能族切分、共享头收拢到一处（Q2）、按 `test()` 标题为锚（Q3），改一条规则只动 1 份；§3-b 9 处字面量收成 1 处常量（Q4）、跨层值如实登记（Q5）；§4 精修只删「同一事实第二处表示」的复述注释、保留全部规则锚点（Q6）；§6 消除「当前状态/已完成清单」与 artifacts 报告的多处重复表示（Q8/Q9）；批次小、每批独立验收与回滚（Q11）。**不违反**。

有没有 BLOCKED：本轮是**出方案**，无收口动作、无阻断。五处需主控/用户裁定的事项已如实登记、不静默处理：① §0.3 D1（renamer 须 6 份而非 4 份）；② §0.3 D2/D3（草稿仅镜像、git 无历史，须快照回滚）；③ §0.3 D9 / Q10（T5-1 反向验证字面验收未达，口径待裁定）；④ §0.3 D10（预置单 gate-2 计数 277 vs r17h 实测 276）；⑤ §0.3 D4 / Q13（tmp_q.py 处置：删除 vs 移入 tools/）；另 §3 a/c 两项结论（Q14）、§9 全部登记项（Q1—Q14）、§0.3 D7（S5 改名 9/10）均交审查与用户确认。**获批前，本方案不执行任何删除/拆分/改名/产品改动。**

—— v1 收工；后续审查意见以「修订记录」追加于本文件，不覆盖已有节。

---

## 修订记录：v1.1 验收锚点钉死（用户 2026-11-07 裁定，优先级最高）

- **性质**：修正轮，原地修订本文件（不另建新文件），不写产品代码、不删文件、不碰仓库；只把每节「怎么验」的最终对照物从「体检报告/体检结论」钉回**权威验收链**。
- **改动清单**：
  1. §0 新增 `### 0.5 判据声明`：明确「本方案验收判据 = 权威验收链（规则 seq / fill.json / 验收矩阵 / SUP 断言 / prove-it 验收单）」，`tidy-s1-s6-report.md` 与 `tidy-s*.json` 仅为发现清单（evidence），不是判据（criteria）；附权威链表（含具体载体与指向）。
  2. §1—§9 九节逐节在「怎么验」末尾加「**验收锚点：…**」：§1/§3-b 指向 `ledger/rules.jsonl` seq 原文 + `artifacts/B03/fill.json` rows[seq]/notes[13] + 验收矩阵对应行（拆分/收拢前后 seq 覆盖不丢）；§2/§7 指向最高要求第 4 项原文 + `verify-readers.mjs` PASS + 全量测试；§4 三分类 + 锚点核对原件；§5 第 4 项原文 + TEST_ONLY 登记；§6 §1—§7 功能性条款完整（行数只是结果）；§8.3 验收单逐条勾选 + SUP-01…15 逐条勾选；§9 选择项经一审/二审 PASS 且用户点头。
  3. §4.1 精修口径由 6 档改写为**三分类**（A 与代码不符 / B 复述代码且无规则锚点 / C 有规则锚点或裁定引用），凡带 02 原件 seq、`fill.json` notes、GRILL D 编号者一律保留；附录 A 补三分类映射；Q6 同步改写。
  4. §8.3 补「验收单逐条勾选」（预置单 §4 gate 六条 / §1 P1—P4 / §5 S1—S7）与「SUP-01…15 逐条勾选」（`ledger/DECISION_LEDGER.md` §2）；并如实注明派单「§9 编排 / 预置单 §5/§7」与本方案实际章节号的对应。
  5. 全文体检报告引用降格为「发现来源」（首部、§0.1、§0.2、§1.1、§3、§5、§7.2/§7.5、§9 Q3、附录 B/C、§10 第 1 项）。
  6. 4 处实测偏差（D1/Q1、D2·D3/Q7、D4、D9/Q10）维持如实列出，统一标注「待一审/用户裁定」（§0.3 后注、§6.3、§9 Q1/Q7/Q10）。
- **未改**：九节的「改什么 / 怎么改 / 怎么回滚 / 自证第 2—5 项」结论、26 条精修表、246 条逐条判定表、11 项工程选择（Q1—Q11）的编号与理由、全部数字口径、§10 五项表态的结论（仅第 1 项补权威链表述）。
- **校验**：UTF-8 无 BOM / LF / 往返一致；Q1—Q11 共 11 项工程选择不变（修订文本未新增选择项）；仓库 `git status` 干净；未新增/删除任何文件。

---

## 修订记录：v1.2 一审 B-1/B-2 整改与登记项补齐（一审 `artifacts/B03/tidy-plan-一审.md`，FIRST_REVIEW_FAIL）

- **性质**：按一审报告整改：2 项阻断（B-1/B-2）+ 3 项登记（N-1/N-2/N-3）；其余九节结论与 Q1—Q11 编号不动、不重排全文；不写产品代码、不删文件；镜像与仓库两份同步更新（先镜像，仓库副本随本轮一并写入由主控集成提交）。
- **改动清单**：
  1. **B-1（§4.1 + 附录 A 行 28/62/69/71 + Q6 + §10.1）**：判定与删除单位由「单行」改为「**连续 `//` 注释块**」——块内任一行带 02 seq / `fill.json` notes / GRILL D 编号 → 整块保留；锚点扫描改**块级**并把「括号内纯数字」（如 `（573）`＝seq 573）纳入 seq 识别形态。按块重判：原 #2（`probe-verdict.js:27`，同块 `:26` 带 seq 148/155/162—165）、原 #6（`naming.js:21`，同块 `:20` 带（573））出列整块保留；原 #7/#8（`renamer.js:47/:49`）二选一写死**出列整块保留**（`:47`「（来源目录此时尚未删除）」是前提、`:49` 是 `:48` bullet 续句，归 Q6 类 C＝`K-WHY`；不取整块重写 `:45—:51`，理由：为清注释改动 5 行已审块，第 5 项不合）。精修表 26 → **22 条**（留 220→224）；验法补两条：删除后逐块复核「保留行首尾衔接、句子以句末标点收尾」+ 块级锚点扫描（含括号内纯数字）；N-3 文件分布算术同步修正（22 条 = renamer.test.js 8、repository.js 3、removal.test.js 2、routes.test.js 2、probe-verdict.js 1，其余 6 个文件各 1，去重 11 个文件；并如实更正原 26 条口径的 N-3 算术）。
  2. **B-2（§3.3 + Q4 + §10.4）**：写死**方案 (a)**——`KIND` 只留 2 键（`homepageFault`/`identityPending`），替换 9 处；`homepage_fault`（`:127/:143/:149`）与 `normal`（作视图模型 kind 值，`:127`）**不收拢**。理由：① 视图模型状态三元组与 wire 故障 kind 属两层事实，收进同一常量把两层并在一处表示；② `viewModelFault`/`viewModelNormal` 除这 4 处外无消费者，落地即「无调用方的公开面」（第 4 项）；③ 方案 (b) 的验法 grep `homepage_404\|identity_pending\|homepage_fault\|normal` 必然命中 `:46`（`act('normal')`/testid）与 `:224/:228`（CSS `.account-button--normal`）等合法非 kind 用法，「期望命中仅常量定义行」不成立、需设白名单（禁止）。自证「9 处真实消费者」按 2 键改写（§3.3 自证③）。
  3. **N-1（§0.3 + §8.1/§8.3）**：偏差表补 **D10**（预置单 §4 gate-2 写 277，r17h 删检后实测 276，`r17h-counts.json`）；P0 点头清单 D1—D9 → **D1—D10**；§8.3 gate-2 括注补 D10 指向。
  4. **N-2（§9 + §5/§6.3/§3.1/§3.2）**：补 **Q12**（readers.md 列格式）、**Q13**（tmp_q.py 删除 vs 移入 tools/）、**Q14**（a/c「保留」结论编号化）；Q1—Q11 编号不动；§9 验收锚点 11 项 → 14 项。
  5. **N-3（§4.1）**：文件分布算术修正（见 1）；回滚文件数 13 → 11。
  6. 附录 C 补 gate-2 计数行（D10）；S4 行改「按块重判：留 224 / 删 22」；版本号 v1 → v1.2（本文件首部）。
- **未改**：九节其余结论与改法（§1/§2/§6/§7 全部）、Q1—Q11 编号与主体理由（Q4 仅追加 B-2 定稿标注）、全部验收锚点结构、§0.5 判据声明、§0.3 D1—D9 原行、修订记录 v1.1（历史留痕）。
- **校验**：UTF-8 无 BOM / LF / 往返一致；Q1—Q14 共 14 项工程选择；镜像与仓库两份逐字节一致；产品代码/测试/文档零改动、零删除。

---

## 修订记录：v1.3 一审 r2 复核整改——B-1 做实（块级逐块复扫）+ N-a—N-e（一审 `artifacts/B03/tidy-plan-一审-r2.md`，FIRST_REVIEW_FAIL）

- **性质**：按一审 r2 报告整改：1 项阻断（B-1 未收口，3 个实例）的 6 条整改要求 + 5 项非阻断（N-a—N-e）一次改完；其余九节结论与 Q1—Q14 编号不动、不重排全文；不写产品代码、不删文件；镜像与仓库两份同步（先镜像，仓库副本由主控集成）。
- **B-1 收口（整改要求 1—6）**：
  1. **原 #21 `routes.test.js:2` 出列整块保留**：实测所在块 = `:1—:2`，同块 `:1`「// /api/library* 路由集成用例（587/588/568）+ §5.1 端点枚举 + repair 结构。」带 seq 587/588/568 三个 02 锚点 → 附录 A 行 215 改判 `留/K-ANCHOR`（补记 X-21）。
  2. **原 #4 `repository.js:71` 写死为出列**：所在块 = `:71—:72`，同块 `:72`「// 只增不改证据（§4）：事件只追加，不回写历史。」是约束/为什么（§4 指向 + 理由词「只增不改」），与原 #7「前提」同口径 → 整块保留，`:71` 归 `K-WHY`（附录 A 行 33 改判；补记 X-4）。不取「只删 `:71` 保 `:72`」：拆块删除与「整块」删除单位矛盾，且 `:71`（把纯函数产出的 next 状态落到库、prev 是调用前的快照）同属职责/前提性说明。
  3. **原 #1 `probe-verdict.js:9` 写死块范围 = 整块 `:8—:9` 删**：所在块实测 = `:8—:9` 两行，两行均为纯参数形状标签（`obs: {…}` / `expected: {…}`）、块内锚点扫描 0 命中（补记 X-1 = 拟删 #1）；`:8` 实测不在 246 候选亦不在 653 留档（`tidy-s4.json` 中 probe-verdict.js 的 why/restate 清单均无 :8，属 914 中未分类余量），随块删除不违反「653 条一律不动」，并入精修表 #1 并在补记留痕。不取「只删 `:9` 保 `:8`」：两行同块、同型、同判，留一半使删除单位规则出现例外。
  4. **删除单位表述改为可执行一句**（§4.1 怎么改）：「以 `path:line` 定位所在连续 `//` 块 → 列出块内全部行 → 整块删除」；原「原文精确匹配删除整个连续块」的自相矛盾表述删除。
  5. **计数重算并同步全部落点**：删 22 → **20 块（21 行）**、留 224 → **226**；同步 §0.2、§4.1（标题/三分类表/合计/出列注/分布/怎么改/怎么验/怎么回滚）、§8.1 B1 gate、§10.1、Q3/Q6、附录 A 判定汇总、附录 B/C、修订记录。
  6. **逐块复扫做实**：新脚本镜像 `tidy-block-rescan.cjs`（只读仓库）对全部 20 拟删块 + r2 点名 3 块提取「块内全部行原文 + 边界上下文 + 锚点 token 扫描」，落盘 `tidy-block-rescan.json/.txt`（边界复核 0 疑似：每块前后一行均为代码/空行）；逐块原文与扫描结果贴于下方「块级复扫补记」——不再以「0 命中」口头结论代替。
- **非阻断 N-a—N-e**：N-a：§0.5「4 处实测偏差」→「5 处（含 D10）」。N-b：Q3「B1 删 26 条注释」→「删 20 块（21 行）」。N-c：§3.3 理由② 改写为「不新增键位，避免为不合并的表示（视图模型 kind）另设常量」（原「落地即无消费者」表述不成立）；同源错话一并改写：Q4 替代④「两键落地即无消费者」→「为不合并的表示另设键位」、§10.4「不预留落地即无消费者的键位」→「不为不合并的视图模型表示另设键位」。N-d：见 B-1 第 4 条。N-e：附录 A 拟删行「命中证据」栏按块级口径重写（行 33/215 改判留；行 26/31/32 及其余 16 行拟删行改为块级扫描结果，块内全部行原文统一见补记）。
- **块级复扫补记**（整改要求 6：逐块原文 + 锚点扫描结果，不接受口头「0 命中」；扫描口径 = 块内全文本扫「括号内纯数字 / 裸数字 token / 登记编号族（notes[、GRILL、D0xx、G-CAND、GM-x、FS、PF、SR-/SN-/FR-、Rxx）/ 理由词」，数据源 `tidy-block-rescan.json/.txt`）：
  - **#1（精修表 #1）`src/server/account-health/probe-verdict.js`** 块 = :8—:9（2 行，整块删）
    - :8 `// obs: { ok, status, finalUrl, redirectedOffDomain, errorKind, headers, body }`
    - :9 `// expected: { platform, accountUid, baseUrl }`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#2（精修表 #2）`src/server/account-health/repository.js`** 块 = :25—:25（1 行）
    - :25 `// ---- account_check：账号状态 / 版本 / 探活计划 ----`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#3（精修表 #3）`src/server/account-health/repository.js`** 块 = :47—:47（1 行）
    - :47 `// ---- account_fault + fault_event：主待办与事件历史（读成纯函数所需的 state） ----`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#4（精修表 #4）`src/server/library/scanner.js`** 块 = :28—:28（1 行）
    - :28 `// 一个目录内的文件级同步；relDir 为该目录在记录中的相对路径。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#5（精修表 #5）`tests/integration/account-health/runner.test.js`** 块 = :67—:67（1 行）
    - :67 `// 启动时版本为 0 的旧探活，在人工停用后才返回 success。`
    - 扫描：数字 token：0（散文数词，非 seq）；登记编号 无；理由词 无 → 块内 0 锚点
  - **#6（精修表 #6）`tests/integration/identity/binding.test.js`** 块 = :142—:142（1 行）
    - :142 `// 原画师经人工绑定取得账号；目标画师为默认待识别、绑定前无抓取范围。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#7（精修表 #7）`tests/integration/identity/conflicts.test.js`** 块 = :40—:40（1 行）
    - :40 `// 同画师同平台合法多账号`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#8（精修表 #8）`tests/integration/identity/schema-negative.test.js`** 块 = :109—:109（1 行）
    - :109 `// 四类既有字段仍存在`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#9（精修表 #9）`tests/integration/library/_fixture.js`** 块 = :75—:75（1 行）
    - :75 `// 在临时图库里造一个画师文件夹（含若干图片、可选 .rot 边车与非图片元数据）。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#10（精修表 #10）`tests/integration/library/removal.test.js`** 块 = :31—:31（1 行）
    - :31 `// 用户移除画师甲的整个人物文件夹，扫描确认盘上缺席后清除`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#11（精修表 #11）`tests/integration/library/removal.test.js`** 块 = :64—:64（1 行）
    - :64 `// 移除画师甲`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#12（精修表 #12）`tests/integration/library/renamer.test.js`** 块 = :165—:165（1 行）
    - :165 `// 制造失败：目标目录已存在`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#13（精修表 #13）`tests/integration/library/renamer.test.js`** 块 = :175—:175（1 行）
    - :175 `// 清除障碍，触发后台重试`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#14（精修表 #14）`tests/integration/library/renamer.test.js`** 块 = :339—:339（1 行）
    - :339 `// 目标侧同名子目录预先存在（为空），使两侧同名子目录都走逐文件并入。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#15（精修表 #15）`tests/integration/library/renamer.test.js`** 块 = :690—:690（1 行）
    - :690 `// 普通失败（目标目录已存在）：登记 pendingRename + 排队一次后台重试。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#16（精修表 #16）`tests/integration/library/renamer.test.js`** 块 = :695—:695（1 行）
    - :695 `// 清除障碍，使后台重试能走到「搬移完成后」。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#17（精修表 #17）`tests/integration/library/renamer.test.js`** 块 = :832—:832（1 行）
    - :832 `// 预建障碍（目标目录已存在）：连续两次改名各排队一个后台回调。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#18（精修表 #18）`tests/integration/library/renamer.test.js`** 块 = :883—:883（1 行）
    - :883 `// 先制造一次普通失败登记 pending（目标目录已存在），排队一次后台重试。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#19（精修表 #19）`tests/integration/library/renamer.test.js`** 块 = :1027—:1027（1 行）
    - :1027 `// 移除 Old（任务所属画师）：任务随移除被清除。`
    - 扫描：数字 token 无；登记编号 无；理由词 无 → 块内 0 锚点
  - **#20（精修表 #20）`tests/integration/library/routes.test.js`** 块 = :162—:162（1 行）
    - :162 `// 未批准：0 文件操作`
    - 扫描：数字 token：0（散文数词，非 seq）；登记编号 无；理由词 无 → 块内 0 锚点

  - **X-21（r2 实例 1，出列）`tests/integration/library/routes.test.js`** 块 = :1—:2
    - :1 `// /api/library* 路由集成用例（587/588/568）+ §5.1 端点枚举 + repair 结构。`
    - :2 `// 路由 → 真库（临时文件）→ 真文件系统（临时目录）。`
    - 扫描：数字 token 587, 588, 568；登记编号 无；理由词 枚举 → 同块 :1 带 seq 587/588/568 → 整块保留（留/K-ANCHOR）
  - **X-4（r2 实例 2，出列）`src/server/account-health/repository.js`** 块 = :71—:72
    - :71 `// 把纯函数产出的 next 状态落到库（prev 是调用前的快照）：追加新主待办、改已解决态、追加事件。`
    - :72 `// 只增不改证据（§4）：事件只追加，不回写历史。`
    - 扫描：数字 token 无；登记编号 无；理由词 只增不改 → 同块 :72 为约束/为什么（§4 + 理由词「只增不改」）→ 整块保留（留/K-WHY）
  - **X-1（r2 实例 3 = 拟删 #1）`src/server/account-health/probe-verdict.js`** 块 = :8—:9 → 两行均纯形状、块内 0 锚点 → 整块删
- **未改**：九节其余结论与改法（§1/§2/§3.1/§3.2/§3.4/§5/§6/§7 全部）、Q1—Q14 编号与主体理由、§0.3 D1—D10、§0.5 判据声明、修订记录 v1.1/v1.2（历史留痕，其中 v1.2 对「0 锚点命中/均为独立单行块」的记载由本补记更正，不改写原文）。
- **校验**：UTF-8 无 BOM / LF / 往返一致；Q1—Q14 共 14 项工程选择；镜像与仓库两份逐字节一致；产品代码/测试/文档零改动、零删除；块边界复核 0 疑似（`tidy-block-rescan.json` before/after 字段）。

---

## 修订记录：v1.4 一审 r3 记录层小项整改（一审 `artifacts/B03/tidy-plan-一审-r3.md`，FIRST_REVIEW_PASS）

- **性质**：按一审 r3 报告 3 项记录层小项（N-1/N-2/N-3）一次改完；一审已 PASS，本轮不改任何删除判定、不改扫描口径实质含义，按 `AGENTS.md` §5 记录层处理、不回一审直接送二审；其余九节结论与 Q1—Q14 编号不动；不写产品代码、不删文件；镜像与仓库两份同步（先镜像，仓库副本随后写入核哈希）。
- **改动清单**：
  1. **N-1（§4.1 类 C 分项）**：K-ANCHOR(105)→(106)、K-WHY(94)→(95)，三项和 226 与同表合计「留 226」及附录 A 判定汇总分布「106/95/25」一致（v1.3 两处改判 #21→+1 K-ANCHOR、#4→+1 K-WHY 时附录已改、§4.1 分项漏同步，本轮补齐）。
  2. **N-2（块级复扫补记 #5 与 #20 两行）**：「数字 token 无」→「数字 token：0（散文数词，非 seq）」（#5 原文「启动时版本为 0 的旧探活…」、#20 原文「未批准：0 文件操作」），使补记输出与扫描口径声明（含裸数字 token）一致；扫描口径声明本身不改——两处「0」均为散文数词、非 seq，删除判定不变，按记录层处理。
  3. **N-3（§3.3 自证③）**：「不制造落地即无消费者的键」→「不为不合并的视图模型表示（`homepage_fault`/`normal`）另设键位」，与 §3.3 理由②/Q4 替代④/§10.4 三处已改口径统一。
  4. 版本号 v1.3 → v1.4（本文件首部）。
- **未改**：修订记录 v1.1/v1.2/v1.3（历史留痕不改）、扫描口径声明、附录 A/B/C、九节其余全部结论与数字、Q1—Q14、精修表 20 块范围与删除判定零变动。
- **校验**：UTF-8 无 BOM / LF / 往返一致；Q1—Q14 共 14 项工程选择不变；镜像与仓库两份逐字节一致（SHA256 由执行席核验后随交付报告贴出）；产品代码/测试/文档零改动、零删除；本轮为记录层改动，不触发重审。

---

## 修订记录：v1.5 二审 SR-TIDY-P14-B01/B02/B03 整改 + SN-01（二审 `artifacts/B03/tidy-plan-二审.md`，SECOND_REVIEW_FAIL）

- **性质**：按二审报告 3 项阻断（SR）+ 1 项非阻断（SN）一次改完；一审 B-1/B-2 收口与 v1.4 三项记录修正经二审独立核验确认成立，本轮不再回改；其余九节结论与 Q1—Q14 编号不动——B02 的接入方式经核为预置单 §1 P1 既有机制（单一 fixture、只改 import 行、禁止各写一份监听）对拆分后实际文件集合的机械延伸，**不构成新工程选择、不新增 Q**；不写产品代码、不删文件；三处方案副本同步（仓库 `artifacts/B03/` 为准，镜像根与镜像 `artifacts/B03/` 各一份，三处哈希一致）。
- **改动清单**：
  1. **SR-TIDY-P14-B01（只读原件越界指令删除 + D11）**：删除 §0.5 权威链表、§1.3 验收锚点、§3.3 验收锚点、§8.3 验收锚点、§10.1、附录 B 全部针对 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 的「实际证据/状态」更新指令；原件字节不动（冻结 SHA256 `85bbd370…`），对应规则 ID/行号仅作**对照引用**；本轮实施证据改写入 `artifacts/B03/tidy-evidence.md`（每行：规则 ID ｜ 原矩阵行号 ｜ 实施证据（命令/日志/计数/落盘文件）｜ 状态；只引用不复制规则事实、不充当新权威）。§0.3 偏差表补 **D11** 并列入 §8.1 P0。
  2. **SR-TIDY-P14-B02（守卫接入与拆分后 spec 集合对齐）**：§8.1 G2 行、§8.3 前置与 P1 勾选项由「单一实现、两处调用」改为「**单一实现、三处调用**」——B2 拆分后 `account-buttons-visual.spec.js` / `account-buttons-interaction.spec.js` / `smoke.spec.js` 三份全部从 `tests/e2e/fixtures/proof.js` 导入 `test`/`expect`；**全用例经守卫的证明口径写死**：三份 spec 的 `@playwright/test` 直接导入 0 命中（无一绕过 fixture 注册用例），故每份全部用例均经 fixture 的 `afterEach` 守卫。
  3. **SR-TIDY-P14-B03（S5 有效复验补回 + D12）**：预置单 §5 S5 权威验收项「只改内部变量名，测试必须照样通过」不得被排除在 G2 外；§0.3 补 **D12**、§8.1 G2 前置列与 §8.3 gate 清单补前置项：S1 拆分批（本编排 B2）后重做**有效**内部改名变异（选真内部变量、公开键与行为不变）→ 全量测试（276/20/1 口径）必须通过 → 逐字节还原并核哈希；证据落 `artifacts/B03/`，未完成前 S5 验收保持待完成、不得 G2 收口；§0.3 D7 处置与 §8.4 末条同步改写。不重跑无效 #3、不改产品基线、不放宽消费者断言。
  4. **SN-TIDY-P14-01（D1 措辞据实）**：§0.3 D1 实测栏与 §10 对照表不再写「6 份才全部达标」——如实表述为：4 份不达标（30461 B）；5 份有达标切法（Q1 替代①，最大 18304 B，但贴近阈值且混 GM 族）；**6 份为已选方案**（最大 13540 B），取它凭规则族内聚 + 余量充分，非唯一达标份数。Q1 原文不动（本就如实列出替代①）。
  5. §0.3 偏差裁定标注、P0 行（D1—D10 → D1—D12）、§10.1 权威链枚举（矩阵改只读对照）同步；版本号 v1.4 → v1.5（本文件首部）。
- **未改**：修订记录 v1.1—v1.4（历史留痕不改）、Q1—Q14 全部理由与替代方案、精修表 20 块与删除判定、§1—§7 各节改法与数字、§8.2 验收命令口径。
- **校验**：UTF-8 无 BOM / LF / 往返一致；Q1—Q14 共 14 项工程选择不变；仓库 `artifacts/B03/` 与镜像根、镜像 `artifacts/B03/` 三份逐字节一致（SHA256 随交付报告贴出）；产品代码/测试/文档零改动、零删除；`artifacts/B03/tidy-evidence.md` 为本轮施工时新建的证据载体（方案只登记落点，本轮不预建空文件）。

---

## 修订记录：v1.6 一审 r5 记录层小项整改（一审 `artifacts/B03/tidy-plan-一审-r5.md`，FIRST_REVIEW_PASS）

- **改动（3 处记录层措辞，其余零改动）**：N-1 §8.4 末句「不混入 G2 勾选单本身」→「无效 #3 不作为 G2 勾选项」（消除与 §8.3 D12 已入勾选单的表义冲突，执行口径不变）；N-2 §8.3「S5 10/10 变异被捕获」后加括注「（含 D12 有效复验，未完成时不得勾选本项）」（防 D12 未完成时误勾）；N-3 修订记录 v1.5 第 5 条「偏差裁定标注注」衍字删一「注」。版本号 v1.5 → v1.6；v1.5 留痕不改；记录层改动，不触发重审。
