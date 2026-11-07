# B03 批 fill 判定回写候选（r2 初版）变更报告

> **状态：初版候选，送一审。本席不宣布 PASS。** 主控在两审 PASS 后才把候选提升为 `artifacts/B03/fill.json` 本体。
> 作者席：WB国际1 HY4（hy4-preview，固定模型，未切 Auto/GLM）。本轮仓库只读：只在 `artifacts/B03/candidates/` 下新增两文件，未写 `src/`、`tests/`、`ledger/`、`tools/`、`fill.json` 本体。
> 生成时间：2026-11-06；基线 HEAD `a74f6b3`，tag `m02-2026-11-06`（附注标签，指向该提交）。

## 0. 原要求逐字副本（保留原文，不以假设替换）

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

任务：B03 批 fill 判定回写候选——把 artifacts/B03/fill.json 的 196 条判定（现全为「未实现」）按 M0/M1/M2 真实施工产物逐条重判，产出候选文件与报告，送一审。你只产候选，不改 fill.json 本体；主控在两审 PASS 后才提升。

## 背景

- 工程 D:/program files/tools/codeg-YDP。M2 已收口：commit a74f6b3 / tag m02-2026-11-06，仓库实跑 node --test 151/151/0。代码落点：M0 基座（src/server/config.js、db.js、db/migrations/*.sql、http.js、main.js、src/web 壳）、M1 身份域（src/server/identity/：binding.js、conflicts.js、names.js、repository.js、account-guard.js、routes.js）、M2 本地目录域（src/server/library/：naming.js、scanner.js、renamer.js、removal.js、repair.js、presence.js、path-config.js、repository.js、routes.js）。
- 现行 fill.json（194675 B）：196 行，键为 seq，每行 id/loc/plan/ev/status，status 全为「未实现」；notes[0..17]（notes[13] 为用户三条功能裁定逐字登记：绑定入口只出现在画师列表搜索框候选确认＋画师行「＋」来源管理弹窗两处；身份冲突与弱关联同界面；界面操作不触发网络请求只读本地记录）。
- D019 后发裁决已 LOCKED（artifacts/requirements/R275-GRILL-D019.md）：D019-2 一层子目录入库与 D019-3 合并改名已随 M2 实现并两审通过；其验收断言 1—6 须在本次判定回写中附证据（断言 7—9 是 UI/下载，属 B05/B06，不在此判）。
- SUP-01…SUP-15 验收断言登记在 artifacts/rule-ledger/ 对应报告，随 B03-01 施工逐条执行——回写时逐条核并附证据。
- B03-R1 接收验收：seq 88（归属 B02），判据见 artifacts/B02/rule-table.md 该行 plan 列——在 B03 真实产物上跑过为真，复核记录落 artifacts/B03/。

## 程序（硬性）

1. 逐条重判：对 196 个 seq，逐条回 02_现行规则原件_已修正/ 原件核对（判据不是方案文档自洽），对照仓库真实代码与测试，判定只能是以下之一：
   - 已实现：ev 列写真实证据——文件:行、用例名或运行输出，且该验收断言在真实运行里为真；
   - 不涉及：依据只能是包内可核位置（文件名+条/键/行号）或已裁定指令；
   - 已登记移交：按 BATCH_PLAN.md §6 三列格式登记于本行 ev 或 notes，写明验收批次与验收 seq（如有）；新增移交登记属内容层，本次随候选走一审；
   - 未实现：保留并说明缺口（如 UI 部分、B05/B06 范围）。
   不得把「本批没做」「后面批再补」写成已实现/不涉及/移交；不得为凑勾选新造移交登记；FS「待实测/待决定」条目按 BATCH_PLAN.md 保持未决登记。
2. loc/plan 列原则上不动（它们是施工前写的落点与验收设计）；ev 列更新为实际证据；status 重判。若原 plan 列把工程选择写成了验收条件，按裁定原文收窄，不写宽一档（前批教训）。
3. D019 断言 1—6 证据落账：涉及的 seq（566、569、572、573 及 GM-006/GM-024 相关行）判定与 ev 引用 D019.md 断言编号与实际测试/运行输出。
4. B03-R1（seq 88）：实读 B02 rule-table 该行 plan 判据，在仓库真实产物上执行，证据写入候选报告与本行 ev。
5. 候选产物：
   - artifacts/B03/candidates/fill.<8位哈希>.json（结构同现行 fill.json，仅 rows[].ev/status 与必要的新增 notes 变化；notes 追加不改动既有 0—17 条）；
   - artifacts/B03/candidates/fill-r2-change-report.md：逐条变更表（seq｜旧判定｜新判定｜证据摘要｜依据原件位置），末尾五项逐条表态，每项改法自证不违反第 2—5 项；
   - 统计：四种状态各多少条、保持未实现清单、移交登记清单。
6. 仓库只读：本轮不写 src/tests/ledger/fill.json 本体，只新增 candidates/ 下两文件。

## 输入

- 判据原件：02_现行规则原件_已修正/（G 536 + GM 292 + FS/PF/S/DOMAIN/GENERAL/UI 280 = 1108 条）；03_按模块检索当前规则/ 仅检索用。
- 现行 fill.json、rule-table.md（loc/plan 判据来源）、BATCH_PLAN.md §6、SCHEDULE.md §2、D019.md、artifacts/rule-ledger/ SUP 断言报告、artifacts/B02/rule-table.md seq 88 行。
- 仓库 src/tests（tag m02-2026-11-06）、m02-tree.txt（56 文件哈希）、evidence/ 已有运行记录。
- 不可作为施工指令：05/07/08/10 目录。

## 输出报告

候选文件路径+SHA256、变更统计（四状态分布）、逐条变更表位置、B03-R1 验收记录、SUP 断言执行情况、五项逐条表态。不宣布最终 PASS，送主控安排一审。

（以上为派单正文逐字副本；随派单附带的 Codeg 助手 profile 为作者席工作规则，不作为判据改写，按会话保留。）

## 1. 我对要求的理解与实现思路

- **理解**：这不是一次写码任务，而是「以真实施工产物逐条重判 196 条验收状态」的取证任务；判据是 02 原件与真实运行，不是方案文档自洽。我只能出初版候选，不能提升 fill.json，也不能宣布最终 PASS。
- **思路**：先做现场核对（不假设继承其他会话的隐藏记忆）→ 实跑测试取证 → 建立「seq → PASS 用例名 → 源文件」的可核映射 → 按四项状态逐条重判 → ev 只在原串后追加真实证据（证据只增不改），loc/plan/id 一律不动 → 追加 notes 记录方法、D019、B03-R1、SUP、现场差异、统计 → 交付两文件并送一审。
- **取证边界（如实声明）**：`已实现` 的证据形态为「用例名＋运行输出」（BATCH_PLAN.md §6 第 1 条允许），即本轮 151/151/0 实跑日志中指向该 seq 的 PASS 用例名、日志行号、以及已过审 construction-plan 的落点文件；UI 呈现层（画师侧栏／画师行／浮层／配色／模态）未在浏览器端复验，凡 plan 含此类断言且 M0 空壳未提供实现者一律保持未实现。一审应重点复核「用例名是否覆盖本行 plan 的全部可观察断言」这一尺度。

## 2. 现场核对结果与不一致回报（先回报核实）

| 项 | 派单声称 | 本轮实测 | 处置 |
|---|---|---|---|
| fill.json | 194675 B／196 行／全「未实现」／notes[0..17] | 一致；UTF-8 无 BOM，SHA256 `3163FAE67C223CBB…`；notes 18 条，notes[13] 为三条裁定逐字登记 | 作基线，未改动 |
| HEAD / tag | a74f6b3 / m02-2026-11-06 | 一致；tag 为附注标签，`^{commit}` = a74f6b3；工作树仅既有未跟踪 `tmp_q.py` | 记录 |
| node --test | 151/151/0 | 本轮实跑 EXIT 0，`ℹ tests 151 / pass 151 / fail 0 / duration_ms 2834.19` | 作证据源 |
| m02-tree.txt | 「56 文件哈希」 | **实为 60 项**（package 2＋src 26＋tests 31＋vite 1；项目 r5 报告亦写「60 项」） | 回报主控核实 56 的口径 |
| m02-tree 条目哈希 | 应与仓库一致 | **6 项与当前 HEAD 不一致**：naming.js(+288B)、removal.js(+328B)、renamer.js(+9799B)、routes.js(+9B)、scanner.js(+803B)、renamer.test.js(+45373B)；形态为 D019 整改后最终代码。该文件自身 SHA `E4A0924955EF59BB…` 与历轮报告声明一致，属整改前快照未重出 | 回报主控核实；本候选以真实 HEAD＋实跑测试为判据，不取该快照作证据，差异不改变任何判定 |
| D019.md | LOCKED，断言 1—6 本批落账 | 已读；状态 LOCKED，断言 7—9 属 B05/B06 | 见 §6 |
| B02/rule-table.md seq 88 | B03-R1 | 已读第 7 行 plan 四点 | 见 §5 |
| DECISION_LEDGER.md | SUP-01…15 | 已读；SUP-06/11/13 归 B03-01，其余归 B04-01/B08-02 | 见 §7 |
| 既有 candidates/fill.*.json | — | 5 份历史候选（DFABBDAA/99d26982/5ADBFB87/B4589463/24FF3038）均 196 行全未实现、notes 15—16，ev/status 与现行 fill.json 0 差异，属整改前快照 | 不复用、不覆盖 |

## 3. 判定口径（四项状态取法）

| 状态 | 取法 | 条数 |
|---|---|---|
| 已实现 | 实跑日志中存在指向该 seq 的 ≥1 条 PASS 用例，用例名覆盖本行 plan 的可观察断言，且 construction-plan 映射的落点文件在 HEAD 实存；ev 追加用例名／日志行号／源文件／运行输出 | 48 |
| 已登记移交 | 本行既有 ev 或 notes[7] 已按 BATCH_PLAN.md §6 三列登记移交，本批只裁语义与范围；ev 追加本批语义的实测用例，并明确「最终验收归某批、不代验」；**本轮零新增移交登记** | 13 |
| 不涉及 | notes[1] 已核 B03 无 G557 完全失效／M10 排除／RUN-11 结案可用项；§6 第 2 条禁止以「本批没做」标不涉及 | 0 |
| 未实现 | 其余；ev 追加真实缺口（UI 面未建／跨批证据未取得／否定型反例未取证／无该 seq 的 PASS 用例），不写「本批没做／后面批再补」作改判理由 | 135 |

FS「待实测／待决定」：本批 196 行 id 仅 `G-CAND-*`、`GM-*`、`F17-UI*`，全表检索无 FS/PF 行，故无此类未决登记需保持。

## 4. 变更统计与逐条变更表

- **四状态分布**：已实现 **48** ／ 已登记移交 **13** ／ 不涉及 **0** ／ 未实现 **135**（合计 196）。
- **保持未实现清单（135 条）**：3,10,26,45,63,66,74,119,120,121,122,123,126,127,129,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,465,466,467,468,469,470,471,472,473,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499,500,501,505,506,507,508,509,510,511,512,513,552,560,1004,1005,1006,1007,1008,1009,1010,1013,1019,1020,1021,1022,1023,1024,1025,1026,1027,1028
- **移交登记清单（13 条，全部为既有登记、零新增）**：543,544,545,553,561,576,579,580,582,583,585,586,588
- **已实现清单（48 条）**：11,12,56,58,67,72,537,538,539,540,541,542,546,547,548,549,550,551,554,555,556,557,558,559,562,563,564,565,566,567,568,569,570,571,572,573,574,575,577,578,581,584,587,589,590,591,592,593

### 逐条变更表（seq｜旧判定｜新判定｜证据摘要｜依据原件位置）

| seq | id | 旧判定 | 新判定 | 证据摘要 | 依据原件位置（02） |
|---|---|---|---|---|---|
| 3 | G-CAND-03 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:21（index=3）choice=A，rule 4 段 |
| 10 | G-CAND-14 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:105（index=10）choice=B，rule 单句 |
| 11 | G-CAND-15 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L66 ✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (46.8028ms)；落点 src/server/identity/rep… | G_CURRENT_EFFECTIVE_CLEAN.json:111（index=11）choice=B，rule 单句 |
| 12 | G-CAND-16 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L67 ✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (104.5178ms)；落点 src/server/identity/… | G_CURRENT_EFFECTIVE_CLEAN.json:117（index=12）choice=B，rule 单句 |
| 26 | G-CAND-31 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:201（index=26）choice=A，rule 单段 |
| 45 | G-CAND-50 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:315（index=45）choice=B，rule 单句 |
| 56 | G-CAND-61 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L63 ✔ 56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力 (128.9179ms)；L68 ✔ 56… | G_CURRENT_EFFECTIVE_CLEAN.json:381（index=56）choice=B，rule 单句 |
| 58 | G-CAND-63 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L18 ✔ 58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒 (73.4107ms)；L19 ✔ 58 不同平台同名与同画师同平台多账号不产生提… | G_CURRENT_EFFECTIVE_CLEAN.json:393（index=58）choice=A，rule 单段 |
| 63 | G-CAND-69 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕否定型验收（枚举 0 命中／反例样本）本轮未取得用例或枚举证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:423（index=63）choice=B，rule 单句 |
| 66 | G-CAND-72 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:441（index=66）choice=A，rule 单段 |
| 67 | G-CAND-73 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L69 ✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (50.6745ms)；落点 src/server/identity… | G_CURRENT_EFFECTIVE_CLEAN.json:447（index=67）choice=B，rule 单句 |
| 72 | G-CAND-78 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L31 ✔ 72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存 (72.5125ms)；落点 src/server/identity/name… | G_CURRENT_EFFECTIVE_CLEAN.json:477（index=72）choice=A，rule 单段 |
| 74 | G-CAND-80 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:489（index=74）choice=A，rule 单段 |
| 119 | G-CAND-126 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:770（index=119）choice=B / ARTIST_OVERLAY… |
| 120 | G-CAND-127 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:777（index=120）choice=A / SAME_MAIN_ROW… |
| 121 | G-CAND-128 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:783（index=121）choice=A / ALL_REAL_STATU… |
| 122 | G-CAND-129 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:789（index=122）choice=DIRECT / right-edg… |
| 123 | G-CAND-130 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:795（index=123）choice=B / clickable non-… |
| 126 | G-CAND-133 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:813（index=126）choice=B / CENTER_MODAL_A… |
| 127 | G-CAND-134 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:819（index=127）choice=C / ARTIST_SIDEBAR… |
| 129 | G-CAND-136 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:831（index=129）choice=DIRECT_POSTERIOR_C… |
| 143 | G-CAND-150 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:948（index=143）choice=DIRECT |
| 144 | G-CAND-151 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:954（index=144）choice=DIRECT |
| 145 | G-CAND-152 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:960（index=145）choice=DIRECT |
| 146 | G-CAND-153 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:966（index=146）choice=DIRECT_USER_CLARIF… |
| 147 | G-CAND-154 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:977（index=147）choice=R01=B |
| 148 | G-CAND-155 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:983（index=148）choice=R02=B |
| 149 | G-CAND-156 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:989（index=149）choice=R03=C |
| 150 | G-CAND-157 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:995（index=150）choice=R04=A |
| 151 | G-CAND-158 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1001（index=151）choice=R05=A |
| 152 | G-CAND-159 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1007（index=152）choice=R06=A |
| 153 | G-CAND-160 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1013（index=153）choice=R07=B |
| 154 | G-CAND-161 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1019（index=154）choice=R08=A |
| 155 | G-CAND-162 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1025（index=155）choice=H01=B |
| 156 | G-CAND-163 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1031（index=156）choice=H02=A |
| 157 | G-CAND-164 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1037（index=157）choice=H03=B |
| 158 | G-CAND-165 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1043（index=158）choice=H04=B |
| 159 | G-CAND-166 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1049（index=159）choice=M01=B |
| 160 | G-CAND-167 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1055（index=160）choice=M02=A |
| 161 | G-CAND-168 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1061（index=161）choice=M03=C |
| 162 | G-CAND-169 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1067（index=162）choice=M04=B |
| 163 | G-CAND-170 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1073（index=163）choice=DIRECT_LATER_OVER… |
| 164 | G-CAND-172 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1079（index=164）choice=T02=A |
| 165 | G-CAND-173 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1085（index=165）choice=T03=A |
| 166 | G-CAND-174 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1091（index=166）choice=T04=B |
| 167 | G-CAND-175 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1097（index=167）choice=DIRECT_LATER_OVER… |
| 168 | G-CAND-176 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1103（index=168）choice=K01=A |
| 169 | G-CAND-177 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1109（index=169）choice=K02=B |
| 170 | G-CAND-178 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1115（index=170）choice=K03=C |
| 171 | G-CAND-179 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1121（index=171）choice=K04=B |
| 172 | G-CAND-180 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1127（index=172）choice=DIRECT_CROSS_SURF… |
| 173 | G-CAND-181 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1133（index=173）choice=DIRECT_LATER_OVER… |
| 174 | G-CAND-182 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1139（index=174）choice=DIRECT_LATER_OVER… |
| 175 | G-CAND-183 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1145（index=175）choice=V01=A |
| 176 | G-CAND-184 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1151（index=176）choice=V02=B |
| 177 | G-CAND-185 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1157（index=177）choice=V03=B |
| 178 | G-CAND-186 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1163（index=178）choice=V04=A |
| 179 | G-CAND-187 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1169（index=179）choice=V05=B |
| 180 | G-CAND-188 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1175（index=180）choice=V06=A |
| 181 | G-CAND-189 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1181（index=181）choice=V07=A |
| 182 | G-CAND-190 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1187（index=182）choice=V09=A |
| 183 | G-CAND-191 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1193（index=183）choice=V10=B |
| 184 | G-CAND-192 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1199（index=184）choice=V11=B |
| 185 | G-CAND-193 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1205（index=185）choice=E01=B |
| 186 | G-CAND-194 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1211（index=186）choice=E02=B |
| 187 | G-CAND-195 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1217（index=187）choice=E03=C |
| 188 | G-CAND-196 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1223（index=188）choice=E04=C |
| 189 | G-CAND-197 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1229（index=189）choice=E05=B |
| 190 | G-CAND-198 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1235（index=190）choice=E06=A |
| 191 | G-CAND-199 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1241（index=191）choice=E07=B |
| 192 | G-CAND-200 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1247（index=192）choice=E08=C |
| 193 | G-CAND-201 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1253（index=193）choice=E09=B |
| 194 | G-CAND-202 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1259（index=194）choice=E10=C |
| 195 | G-CAND-203 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1265（index=195）choice=E11=B |
| 196 | G-CAND-204 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:1271（index=196）choice=E12=C |
| 465 | G-CAND-486 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4184（index=465）choice=A，rule 4 段 |
| 466 | G-CAND-487 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4195（index=466）choice=A，rule 3 段 |
| 467 | G-CAND-488 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4205（index=467）choice=A，rule 3 段 |
| 468 | G-CAND-489 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4215（index=468）choice=A，rule 3 段 |
| 469 | G-CAND-490 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4225（index=469）choice=A，rule 3 段 |
| 470 | G-CAND-491 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4235（index=470）choice=A，rule 3 段 |
| 471 | G-CAND-492 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4245（index=471）choice=A，rule 4 段 |
| 472 | G-CAND-493 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4256（index=472）choice=A，rule 3 段 |
| 473 | G-CAND-494 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4266（index=473）choice=B，rule 3 段 |
| 474 | G-CAND-495 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4276（index=474）choice=B，rule 3 段 |
| 475 | G-CAND-496 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4286（index=475）choice=A，rule 3 段 |
| 476 | G-CAND-497 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4296（index=476）choice=A，rule 3 段 |
| 477 | G-CAND-498 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4306（index=477）choice=B，rule 4 段 |
| 478 | G-CAND-499 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4317（index=478）choice=USER_DIRECT，rule … |
| 479 | G-CAND-500 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4326（index=479）choice=USER_DIRECT，rule … |
| 480 | G-CAND-501 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕否定型验收（枚举 0 命中／反例样本）本轮未取得用例或枚举证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4336（index=480）choice=USER_DIRECT，rule … |
| 481 | G-CAND-502 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4346（index=481）choice=A，rule 3 段 |
| 482 | G-CAND-503 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4356（index=482）choice=B，rule 3 段 |
| 483 | G-CAND-504 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4366（index=483）choice=B，rule 3 段 |
| 484 | G-CAND-505 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4376（index=484）choice=A，rule 3 段 |
| 485 | G-CAND-506 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4386（index=485）choice=A，rule 3 段 |
| 486 | G-CAND-507 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4396（index=486）choice=B，rule 3 段 |
| 487 | G-CAND-508 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4406（index=487）choice=USER_LATER_REVISE… |
| 488 | G-CAND-509 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4416（index=488）choice=USER_LATER_CLARIF… |
| 489 | G-CAND-510 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4426（index=489）choice=USER_LATER_REVISE… |
| 490 | G-CAND-511 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4436（index=490）choice=USER_LATER_REVISE… |
| 491 | G-CAND-512 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4446（index=491）choice=B / AI_ONLY_ANALY… |
| 492 | G-CAND-513 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4457（index=492）choice=B / SELECT_IMMEDI… |
| 493 | G-CAND-514 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4468（index=493）choice=USER_LATER_DIRECT… |
| 494 | G-CAND-515 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4479（index=494）choice=A / KEEP_STANDARD… |
| 495 | G-CAND-516 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4489（index=495）choice=A / CONFLICT_PAUS… |
| 496 | G-CAND-517 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4500（index=496）choice=B / HUMAN_EVIDENC… |
| 497 | G-CAND-518 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕repair 模块仅有「结构落盘／未批准零文件操作」两类用例，用例名自述「seq 497 逐条验收归 M4」；本行 plan 的清单字段、逐项迁移校验与失败回滚断言本轮未取得为真证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4511（index=497）choice=B / MANUAL_APPROV… |
| 498 | G-CAND-519 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4522（index=498）choice=A / NEW_SOURCE_RE… |
| 499 | G-CAND-520 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4533（index=499）choice=A / RIGHT_IMPORTA… |
| 500 | G-CAND-521 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4544（index=500）choice=A / LIVE_REFRESH_… |
| 501 | G-CAND-522 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4555（index=501）choice=B / FOLLOW_SAME_A… |
| 505 | G-CAND-526 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4601（index=505）choice=A / OLD_UI_04_CAN… |
| 506 | G-CAND-527 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4613（index=506）choice=B / F17_LIST_01_H… |
| 507 | G-CAND-528 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4625（index=507）choice=A / F17_LIST_02_S… |
| 508 | G-CAND-529 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4637（index=508）choice=A / F17_LIST_03_O… |
| 509 | G-CAND-530 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4649（index=509）choice=A / F17_LIST_04_S… |
| 510 | G-CAND-531 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4661（index=510）choice=A / F17_LIST_05_S… |
| 511 | G-CAND-532 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4672（index=511）choice=A / F17_LIST_06_S… |
| 512 | G-CAND-533 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4684（index=512）choice=A / F17_LIST_11_S… |
| 513 | G-CAND-534 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕既有跨批引用／移交登记所指目标批（B04/B05/B06/B08/B10/B12）尚未收口，最终验收证据未取得；本轮未取得本行 plan 全部断言为真的运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | G_CURRENT_EFFECTIVE_CLEAN.json:4696（index=513）choice=B / F17_LIST_12_A… |
| 537 | GM-001 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L5 ✔ 537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃 (54.9415ms)；落点 src/server/identity/bindi… | GM_F01.json:1 list[0]（index=1）choice=A |
| 538 | GM-002 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L6 ✔ 538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限 (51.6526ms)；落点 src/server/identity/bin… | GM_F01.json:1 list[1]（index=2）choice=A |
| 539 | GM-003 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L7 ✔ 539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库 (53.326ms)；L8 ✔ 539 强证据自动落库后可按账号读回当时的证据 (… | GM_F01.json:1 list[2]（index=3）choice=A |
| 540 | GM-004 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L9 ✔ 540 强弱两路分流互斥，同一账号对不重复处理 (60.8702ms)；落点 src/server/identity/binding.js（c… | GM_F01.json:1 list[3]（index=4）choice=「未知」 |
| 541 | GM-005 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L30 ✔ 541 各平台名全部作为别名保留且可检索 (52.1702ms)；L142 ✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再… | GM_F01.json:1 list[4]（index=5）choice=A |
| 542 | GM-009 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L10 ✔ 542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4） (82.3611ms)；落点 src/server/i… | GM_F01.json:1 list[5]（index=6）choice=A |
| 543 | GM-010 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L11 ✔ 543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取 (101.7078ms)；L42 ✔ 543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立 (69.6234ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BAT… | GM_F01.json:1 list[6]（index=7）choice=A |
| 544 | GM-011 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L43 ✔ 544 首次全量标记按账号维度建立，互不覆盖 (61.193ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B04（抓取调度），本轮未新增任何移交登记、不代他批验收。 | GM_F01.json:1 list[7]（index=8）choice=A |
| 545 | GM-027 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L44 ✔ 545 新画师首次收录即登记全量任务 (49.0121ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B04（抓取调度），本轮未新增任何移交登记、不代他批验收。 | GM_F01.json:1 list[8]（index=9）choice=A |
| 546 | GM-065 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L45 ✔ 546 重新添加生成新画师记录，不复活旧记录 (74.6099ms)；落点 src/server/identity/repository.j… | GM_F01.json:1 list[9]（index=10）choice=B |
| 547 | GM-073 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L46 ✔ 547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常 (79.4501ms)；落点 src/server/identity/r… | GM_F01.json:1 list[10]（index=11）choice=A |
| 548 | GM-074 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L12 ✔ 548 弱证据只入候选不写绑定，人工确认后写绑定并留痕 (68.5945ms)；落点 src/server/identity/reposit… | GM_F01.json:1 list[11]（index=12）choice=A |
| 549 | GM-075 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L13 ✔ 549 否认只清候选不自动建档，独立建档由用户选择触发 (84.9181ms)；落点 src/server/identity/reposit… | GM_F01.json:1 list[12]（index=13）choice=C |
| 550 | GM-090 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L32 ✔ 550 当前名、曾用名与模糊三路检索，且检索不写绑定 (60.2211ms)；L35 ✔ 550 侧栏筛选任意位置子串且拉丁字母大小写不敏感… | GM_F01.json:1 list[13]（index=14）choice=C |
| 551 | GM-130 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L47 ✔ 551 同一画师同一平台多账号并存且统一管理 (69.5529ms)；落点 src/server/identity/repository.j… | GM_F01.json:1 list[14]（index=15）choice=A |
| 552 | GM-131 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | GM_F01.json:1 list[15]（index=16）choice=A |
| 553 | GM-132 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L48 ✔ 553 新增同平台账号补扫该账号全部历史，不受画师边界截断 (83.9159ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B04（抓取调度），本轮未新增任何移交登记、不代他批验收。 | GM_F01.json:1 list[16]（index=17）choice=A |
| 554 | GM-168 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L14 ✔ 554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5） (59.0612ms)；落点 src/server/iden… | GM_F01.json:1 list[17]（index=18）choice=B |
| 555 | GM-170 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L57 ✔ 555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中 (41.0228ms)；L58 ✔ 555 deny 独立建档不是第三… | GM_F01.json:1 list[18]（index=19）choice=C，rule 单段 |
| 556 | GM-213 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L49 ✔ 556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留 (63.3354ms)；落点 src/server/identity/rep… | GM_F01.json:1 list[19]（index=20）choice=C（A→C） |
| 557 | GM-236 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L50 ✔ 557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定 (79.2747ms)；落点 src/server/identity/… | GM_F01.json:1 list[20]（index=21）choice=C |
| 558 | GM-237 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L51 ✔ 558 账号待确认状态随画师行显示，不落独立页面 (74.7208ms)；落点 src/server/identity/repository… | GM_F01.json:1 list[21]（index=22）choice=A |
| 559 | GM-238 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L52 ✔ 559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份 (91.248ms)；落点 src/server/identity/repos… | GM_F01.json:1 list[22]（index=23）choice=B |
| 560 | GM-239 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕本轮实跑 151 条用例中无指向该 seq 的 PASS 用例，落点模块未覆盖本行 plan 断言。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | GM_F01.json:1 list[23]（index=24）choice=B |
| 561 | GM-240 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L53 ✔ 561 恢复按有效账号数重算画师状态并重置账号级全量标记 (102.8399ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B05/B06（DPY/下载状态），本轮未新增任何移交登记、不代他批… | GM_F01.json:1 list[24]（index=25）choice=A |
| 562 | GM-243 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L143 ✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P (1.6948ms)；落点 src/server/ident… | GM_F01.json:1 list[25]（index=26）choice=用户文字说明 |
| 563 | GM-294 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L33 ✔ 563 旧名命中同一画师并显示当前名，不重复建档 (61.882ms)；落点 src/server/identity/names.js（co… | GM_F01.json:1 list[26]（index=27）choice=A |
| 564 | GM-295 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L34 ✔ 564 悬停显示全部曾用名与其他平台名，无值时不显示空占位 (107.3517ms)；落点 src/server/identity/name… | GM_F01.json:1 list[27]（index=28）choice=「已有功能」 |
| 565 | GM-006 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L93 ✔ 565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图 (184.5871ms)；L94 ✔ 565 合并失… | GM_F02.json:1 list[0]（index=1）choice=A |
| 566 | GM-007 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L148 ✔ 566 文件名含旧名或已知旧别名时更新为标准名；无画师名则追加 (1.2511ms)；L149 ✔ 566 旋转记录随改名同步更新，其他文… | GM_F02.json:1 list[1]（index=2）choice=A |
| 567 | GM-008 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L95 ✔ 567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名 (115.6306ms)；落点 src/server/library… | GM_F02.json:1 list[2]（index=3）choice=B |
| 568 | GM-014 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L120 ✔ 568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取 (98.6604ms)；落点 src/server/identity… | GM_F02.json:1 list[3]（index=4）choice=「待核对」 |
| 569 | GM-025 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L84 ✔ 569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下 (110.4127ms)；落点 src/server/li… | GM_F02.json:1 list[4]（index=5）choice=「未知」，标注只入 ev 不入判据 |
| 570 | GM-061 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L87 ✔ 570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师 (171.6217ms)；L118 ✔ GM-061/s… | GM_F02.json:1 list[5]（index=6）choice=「待核对」，标注只入 ev 不入判据 |
| 571 | GM-062 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L126 ✔ 571 新建画师文件夹被扫描发现并收录，初始勾选，身份未确认保持待识别不抓取 (94.6146ms)；落点 src/server/libr… | GM_F02.json:1 list[6]（index=7）choice=A |
| 572 | GM-063 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L127 ✔ 572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下 (98.7765ms)；L150 ✔ 572/573 … | GM_F02.json:1 list[7]（index=8）choice=A |
| 573 | GM-064 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L128 ✔ 573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看 (118.2974ms)；L150 ✔ 572/573 文… | GM_F02.json:1 list[8]（index=9）choice=A |
| 574 | GM-079 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L129 ✔ 574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据 (157.4062ms)；落点 src/server/librar… | GM_F02.json:1 list[9]（index=10）choice=A |
| 575 | GM-080 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L130 ✔ 575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记 (101.6705ms)；L145 ✔ 575 不注册文… | GM_F02.json:1 list[10]（index=11）choice=B |
| 576 | GM-142 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L88 ✔ 576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06） (131.0202ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B06（缓存实现），本轮未新增任… | GM_F02.json:1 list[11]（index=12）choice=A |
| 577 | GM-143 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L131 ✔ 577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步 (82.1366ms)；落点 src/server/library/… | GM_F02.json:1 list[12]（index=13）choice=A |
| 578 | GM-171 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L80 ✔ 578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留 (122.7017ms)；L81 ✔ 578 迁移失败或中… | GM_F02.json:1 list[13]（index=14）choice=A |
| 579 | GM-172 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L82 ✔ 579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置 (93.1194ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B07（备份记录与目录导出），本轮未新增任何… | GM_F02.json:1 list[14]（index=15）choice=A |
| 580 | GM-173 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L83 ✔ 580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件 (104.1023ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B06（下载暂停/恢复执行），本轮未新增任何移交登… | GM_F02.json:1 list[15]（index=16）choice=A |
| 581 | GM-175 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L89 ✔ 581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂 (125.1958ms)；L119 ✔ GM-175/seq 58… | GM_F02.json:1 list[16]（index=17）choice=A |
| 582 | GM-226 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L90 ✔ 582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入 (162.2929ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B05/B06（相似关系/下载记录），本轮未新增任何移… | GM_F02.json:1 list[17]（index=18）choice=A |
| 583 | GM-227 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L91 ✔ 583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除 (145.8446ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B05（瀑布流侧刷新），本轮未新增任何移交登记、… | GM_F02.json:1 list[18]（index=19）choice=A |
| 584 | GM-228 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L92 ✔ 584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用 (50.669ms)；落点 src/server/library/remo… | GM_F02.json:1 list[19]（index=20）choice=C |
| 585 | GM-251 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L85 ✔ 585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查 (176.0378ms)；L146 ✔ 585 浏览/渲染路径不发起存在性检查（调用链断言） (6.2591ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、B… | GM_F02.json:1 list[20]（index=21）choice=A |
| 586 | GM-252 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L86 ✔ 586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史 (101.1715ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B06（下载状态机），本轮未新增任何移… | GM_F02.json:1 list[21]（index=22）choice=A |
| 587 | GM-272 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L121 ✔ 587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下 (113.0566ms)；落点 src/server/lib… | GM_F02.json:1 list[22]（index=23）choice=C |
| 588 | GM-288 | 未实现 | 已登记移交 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS）：L122 ✔ 588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06） (196.9908ms)。本批语义／范围已由上述用例验证；最终验收证据按本行既有移交登记（notes[7]、BATCH_PLAN.md §6 三列）归 B06（下载执行与状态更新），本轮未… | GM_F02.json:1 list[23]（index=24）choice=A |
| 589 | GM-289 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L96 ✔ 589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录 (135.0263ms)；落点 src/server/li… | GM_F02.json:1 list[24]（index=25）choice=B |
| 590 | GM-290 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L97 ✔ 590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件 (97.59ms)；落点 src/server/libra… | GM_F02.json:1 list[25]（index=26）choice=A |
| 591 | GM-291 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L98 ✔ 591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移 (97.3878ms)；L99 ✔ 591 改名失败重试为内置有界重试，… | GM_F02.json:1 list[26]（index=27）choice=A |
| 592 | GM-292 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L147 ✔ 592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯 (2.0132ms)；落点 src/server/library… | GM_F02.json:1 list[27]（index=28）choice=A |
| 593 | GM-293 | 未实现 | 已实现 |  〔判定回写 r2｜实测证据〕本轮实跑 npm test（151/151/0 PASS，EXIT 0；日志 artifacts/B03/evidence/m2-tests.txt、本机 D:\tmp\npm-test.txt）：L100 ✔ 593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图 (57.147ms)；L117 ✔ GM-293… | GM_F02.json:1 list[28]（index=29）choice=B |
| 1004 | G-CAND-126 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:83（index=14）choice=B / ARTIST_OVERLAY_500PX_… |
| 1005 | G-CAND-127 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:89（index=15）choice=A / SAME_MAIN_ROW__ABNORM… |
| 1006 | G-CAND-128 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:95（index=16）decision_ref=G-CAND-128 choice=A… |
| 1007 | G-CAND-129 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:101（index=17）decision_ref=G-CAND-129 choice=… |
| 1008 | G-CAND-130 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:107（index=18）decision_ref=G-CAND-130 choice=… |
| 1009 | F17-UI04-SOURCE-UI01 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:113（index=19）decision_ref=G-CAND-133 choice=… |
| 1010 | F17-UI04-CLOSE-01 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:119（index=20）decision_ref=G-CAND-134 choice=… |
| 1013 | F17-UI01-MAINNAV-CANCEL | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:137（index=23）decision_ref=G-CAND-136 choice=… |
| 1019 | F17-UI04-ACCOUNT-COLOR-V01 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:177（index=29）decision_ref=G-CAND-183 choice=… |
| 1020 | F17-UI04-ACCOUNT-COLOR-V02 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:184（index=30）decision_ref=G-CAND-184 choice=… |
| 1021 | F17-UI04-ACCOUNT-COLOR-V03 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:191（index=31）decision_ref=G-CAND-185 choice=… |
| 1022 | F17-UI04-ACCOUNT-COLOR-V04 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:198（index=32）decision_ref=G-CAND-186 choice=… |
| 1023 | F17-UI04-ACCOUNT-COLOR-V05 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:205（index=33）decision_ref=G-CAND-187 choice=… |
| 1024 | F17-UI04-ACCOUNT-COLOR-V06 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:212（index=34）decision_ref=G-CAND-188 choice=… |
| 1025 | F17-UI04-ACCOUNT-COLOR-V07 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:219（index=35）decision_ref=G-CAND-189 choice=… |
| 1026 | F17-UI04-ACCOUNT-COLOR-V09 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:226（index=36）decision_ref=G-CAND-190 choice=… |
| 1027 | F17-UI04-ACCOUNT-COLOR-V10 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:233（index=37）decision_ref=G-CAND-191 choice=… |
| 1028 | F17-UI04-ACCOUNT-COLOR-V11 | 未实现 | 未实现 |  〔判定回写 r2｜缺口〕src/web 仅为 M0 空壳（AppBar＋内容面板／模态空槽），画师侧栏／画师行／浮层／配色／模态等 UI 呈现面未建；plan 的渲染、几何、快照、事件类断言本轮无真实运行证据。保持未实现；不以「本批没做／后面批再补」改判已实现／不涉及／移交。 | UI_CHOICES_EFFECTIVE.json:240（index=38）decision_ref=G-CAND-192 choice=… |

> 注：完整证据串（含全部 PASS 用例名与日志行号）保存在候选 `fill.68F7FF54.json` 对应 `rows[seq].ev`；上表为摘要。`loc`／`plan`／`id` 三列 196 行逐字未动，可用 `diff` 机械复核。

## 5. B03-R1（seq 88）接收验收记录

- **判据来源**：`artifacts/B02/rule-table.md` 第 7 行（seq 88 / G-CAND-94 / SOURCE-GAP-01）plan 列，四点逐字：①入口只接受 Grill-me 已正式支持的 Booru 实例域名，先做输入校验（格式/协议/域名白名单）再跑实例级全流程验收（合法访问、协议兼容、身份/账号隔离、认证权限、原图获取、作品/画师信息与抓取下载全链路），逐项有用例名，全通过才置「正式可用」；②未通过实例不显示为已支持或默认开启、状态字段保持待定且不进调度枚举；③任意普通网页 URL 不得升级为通用爬虫，非 Booru 协议目标注入断言拒绝并有真实失败说明；④接入后仍遵守 Locked（新源默认各序列末尾、图源开关、三套独立优先级、下载字节/命名与失败恢复）。
- **B03 可移交面**：该行 loc 明写「画师人工确认与禁错跨源关联约束随 B03 既有产物，不在本批重建」，即 B03-R1 要验的是 B03 身份域是否承载「人工确认优先＋禁止错误跨源关联」。
- **在真实产物上执行（本轮 151/151/0）**：
  - L5 `537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃`；L6 `538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限`；L7 `539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库` → 人工绑定优先、自动流程无改写权。
  - L32 `550 当前名、曾用名与模糊三路检索，且检索不写绑定`；L57 `555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中` → 检索／入口不产生错误跨源绑定。
  - L18—L29 的 `58` 冲突只读族（只读提醒、检测前后绑定快照与事件数不变、已撤销错误关联不复活）→ 冲突不自动合并/拆分/改身份。
- **结论**：B03 侧承载面为真；①②③ 与 ④ 的跨批 Locked 属 B02/M03／B10／他批，不在 B03 重建、本批不代验。seq 88 不在本批 196 行内，**无「本行 ev」可改**，故证据落在 §5 与候选 notes[20]；复核记录存 `artifacts/B03/candidates/`（本轮任务限定只新增两文件）。接收验收不宣布 PASS。

## 6. D019 断言 1—6 证据落账

D019.md（记录日期 2026-11-06，状态 LOCKED；裁决原话 2026-11-04）D019-2／D019-3 落 `library/scanner.js`、`library/renamer.js`。本轮实跑日志对应行号：

| 断言 | 真实证据（npm test PASS 用例名 / 日志行） | 关联 seq |
|---|---|---|
| 1 一层子目录入库、rel_path 含子目录段 | L101 `D019:36 一层子目录本身不产生记录，其内文件按画师目录名入库`；L127 `572 文件名可解析且可靠匹配…`；L150 `572/573 文件名解析…` | 572、573 |
| 2 已拥有判定、GM-024 跳过重复下载 | L127 `572…匹配不确定不标记、不触发重下`；GM-024 在 B03 196 行中**无独立行**（全表检索 0 命中），口径由 seq 572 承载，不新造行 | 572 |
| 3 软件外删除后记录保留、存在性核查标缺失 | L84 `569 本地文件缺失只标状态，作品记录与下载历史不动…`；L86 `586…确认丢失后更新为缺失状态` | 569、586 |
| 4 不可解析文件不移动／不入瀑布流／进人工核对清单 | L128 `573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看`；L150 | 573 |
| 5 A/2 与 B/2 按子目录名合并、dedupeName 保留两份、内容多重集不变 | L103 `D019:42 两侧都有的同名子目录按文件并入同一组…`；L105 `D019:43 多来源同名子目录同名文件各保留一份…`；L99/L100 `565 同一画师多文件夹可安全合并…` | 565（GM-006） |
| 6 改名后 New/2/... 路径不变、仅文件名画师名更新 | L102 `D019:42 …一侧独有子目录保留结构、内部文件改标准名`；L106 `D019:42 一侧独有子目录内文件改标准名、子目录结构保留`；L148 `566 文件名含旧名或已知旧别名时更新为标准名`；L100 `593 目录名与已有图片名同步替换…` | 566、589、593 |

断言 7—9（旋转按钮／下载菜单 2·3·4／子目录创建）属 B05/B06，依任务不在此判。D019 铁律第五条（目录枚举一处、合并一处、路径拼接一处）由 L101—L106 的 D019:36/42/43 用例族与 scanner.js／renamer.js 单一落点印证。涉及行的 status/ev 已按 §3 口径写入候选。

## 7. SUP-01…SUP-15 执行情况

| SUP | 载体批 | 本轮在 M0/M1/M2 真实产物上的执行 | 结论 |
|---|---|---|---|
| SUP-01 | B08-02 | F13 数字提醒／重复记录展示面未建 | 待 B08-02 施工验收 |
| SUP-02 | B08-02 | 同上 | 待 B08-02 施工验收 |
| SUP-03 | B04-01 | 成果画师分页／暂无记录可见性未建 | 待 B04-01 施工验收 |
| SUP-04 | B04-01 | 直达任一有效页断言未建 | 待 B04-01 施工验收 |
| SUP-05 | B04-01 | D019 三句优先级插队调度未建 | 待 B04-01 施工验收 |
| SUP-06 | B03-01 | 作品级人工审核待办／合作作品唯一性域未建，无运行证据 | 未验收，保持原登记 |
| SUP-07 | B04-01 | 页码跳转后台副作用断言未建 | 待 B04-01 施工验收 |
| SUP-08 | B04-01 | 成果页跨页返回展开态未建 | 待 B04-01 施工验收 |
| SUP-09 | B04-01 | 重启回第 1 页未建 | 待 B04-01 施工验收 |
| SUP-10 | B04-01 | 页码钳位未建 | 待 B04-01 施工验收 |
| SUP-11 | B03-01 | 异常筛选真实清零自动退出／五类持久数据快照／3 秒提示 UI 未建，无运行证据 | 未验收，保持原登记 |
| SUP-12 | B04-01 | 翻页后台副作用断言未建 | 待 B04-01 施工验收 |
| SUP-13 | B03-01 | 重启清空／搜索草稿／五类持久数据快照未建，无运行证据 | 未验收，保持原登记 |
| SUP-14 | B04-01 | 切换画师/任务后台副作用断言未建 | 待 B04-01 施工验收 |
| SUP-15 | B04-01 | 浏览可见性与后台任务隔离断言未建 | 待 B04-01 施工验收 |

三条 B03-01 项（SUP-06/11/13）在本轮真实运行里**均未取得断言为真的证据**，未据本轮改判、未宣布 PASS；其余 12 项载体批为 B04-01／B08-02，本批不代验。SUP 原文与断言逐字未改。

## 8. 五项逐条表态

**第 1 项 功能完整：成立（本候选范围内）**。196 个 seq 逐条重判、无丢号：候选 rows 键集合与基线完全一致（可用 `diff` 机械核），四状态分布合计 196。D019 断言 1—6、B03-R1、SUP-01…15 均逐条落账，未以「本批没做」冒充已实现。声明：本候选是初版，一审若判定某行用例覆盖不足，按内容层回一审整改，本席不预先宣布功能完整 PASS。

**第 2 项 模块化：成立**。本轮零产品代码改动；候选只含数据（rows.ev/status）与 notes，依赖方向、职责分层、`src/` 模块边界完全未触碰。取证所用的「seq→用例名→源文件」映射取自已过审的 construction-plan，未新建第二套映射。

**第 3 项 禁止补丁套补丁：成立**。同一业务规则仍只有一个权威实现：判定只在 `fill.<hash>.json` 的 `rows[].status` 一处表达，ev 只在原串后追加（证据只增不改），不在别处另写一份判定；未新建补丁文件、未覆写、未加兼容层、未做后置迁移修缮基线。5 份历史候选快照原样保留、不覆盖。

**第 4 项 禁止给不存在的东西加判定、校验：成立**。未新增无调用方的公开面；未对上层已保证的不变量重复校验；未写不可达分支；未造新移交登记（13 条移交全部复用既有 notes[7]／ev 三列登记）；GM-024 在 B03 无行即如实写「无独立行、口径由 seq 572 承载」，不凭空造行；SUP-06/11/13 未取得证据即保持未验收，不假称执行通过。

**第 5 项 必须留下良好的修改空间：成立**。`loc`／`plan`／`id` 三列 196 行逐字未动，改法只落在 `ev`（追加）与 `status`（重判）两列；notes 只在 0—17 之后追加，既有 18 条逐字不动。统计、清单、变更表由同一份数据一次生成，同一事实不在多处重复表示；一审若要求改某行判定，只需改该行一处，不牵涉其他行或他文件。

### 每项改法对第 2—5 项的自证

| 改法 | 涉及范围 | 第 2 项 | 第 3 项 | 第 4 项 | 第 5 项 |
|---|---|---|---|---|---|
| `rows[].ev` 追加实测证据 | 196 行 | 不动模块边界，仅数据 | 只增不改、无覆写 | 只写已实跑为真的用例与真实缺口，不写「以后可能」的回退 | 每行独立追加，改一行不牵动他行 |
| `rows[].status` 重判 | 61 行改判、135 行保持 | 不动代码 | 判定只在 status 一处权威表达 | 四种状态均按派单口径，不新增第五种、不造移交登记 | 单行字段，改一处即可 |
| notes 追加 6 条（编号 18—23） | notes 末尾 | 不动结构 | 既有 0—17 逐字不动，不建第二套登记 | 均为本轮可核事实（方法／D019／B03-R1／SUP／现场差异／统计），无空判定 | 追加式，事实集中在一处 |
| 新增两文件于 candidates/ | 2 文件 | 不改共享配置／他人分支 | 不覆盖任何在档文件 | 不放无调用方公开面 | 与 fill.json 本体解耦，两审后再提升 |

## 9. 自测、交付与送审

- **候选文件**：`artifacts/B03/candidates/fill.68F7FF54.json`，277542 B，SHA256 `68f7ff54020d6fd3ac381d98f829eb852062bae2afd04279ece9df52b2e46e17`（文件名 8 位哈希取该内容 SHA256 前 8 位大写）。
- **变更报告**：`artifacts/B03/candidates/fill-r2-change-report.md`（本文件），逐条变更表见 §4。
- **仓库只读自证**：本轮未写 `src/`、`tests/`、`ledger/`、`tools/`、`artifacts/B03/fill.json`、任何在档报告或既有候选；本席新增文件仅 2 个（本候选与本变更报告），均位于 `artifacts/B03/candidates/` 下，`git status --short` 应只见这 2 个新文件与会话开始前既有的未跟踪 `tmp_q.py`（生成器脚本置于 `D:\tmp\`，不在仓内）。
- **真实自测**：`npm test` 本轮实跑 `ℹ tests 151 / pass 151 / fail 0 / duration_ms 2834.19`，EXIT 0；候选 JSON 由 Python `json.load` 往返解析通过（结构：batch／rows 196／notes 24），逐行断言「loc/plan/id 与基线相等」「ev 以原串为前缀」「notes[0..17] 与基线逐字相等」。
- **不宣布最终 PASS**：本报告为初版候选，判据中的用例覆盖尺度、m02-tree 差异口径、SUP-06/11/13 的处置均留待一审裁定。按席位协议送主控安排一审（与作者不同会话的只读审核）；一审 PASS 且候选一致后方可二审。本席在收到 Codex 的理解／方案审核意见前不展开后续修正，不改原要求、不改测试、不伪造证据。

