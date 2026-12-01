判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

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
﻿# 任务：B12 M2 整改后一审 r3（833 D 标签死闸闭合）

BATCH=B12
SEQ=833
MUTATE=artifacts/B12/review/m2-first-r3.md

`MUTATE` 是本次唯一允许写的文件，其余目录只读。

## 1. 你上一轮判了什么

`artifacts/B12/review/m2-first-r2.md` §833「残余 FAIL」：`confirmArtistLabel` 的闸门只在调用方自报 `dLabelCorrection: true` 时生效，生产从不发该字段 → 死闸；`isCorrectionItem` 对 `artist_label` 返回 `false`，顶层闸也不覆盖；实测 `LABEL_NOFLAG http=200 itemStatus=resolved mainArtistId=1`。另两条 WARNING：833 单测 subject 形态不匹配、`confirm.js` 与 `review.js` 重复校验同一不变量。

## 2. 整改报告

`artifacts/B12/m2-build-fix-r3.md`（自报 `FAIL行=0/1 gate=PASS`）：

- `isCorrectionItem(item)` 去掉 `payload` 形参；`artist_label` 且 subject 为 `u-d-*` 纳入修正闸，`account_ownership` 且 `p:<id>`／`u-(p|d)-*` 纳入，作品 PID 上的 `artist_label` 属普通建关联不拦；
- 权威闸只在 `src/server/attribution/review.js:151-154` 一处；
- `dLabelCorrection` 全删（`rg` 零命中）；
- 833 单测 subject 落到 `u-p-833`；D 标签正负例在集成用例 `:138-166`；
- 全量 `2279/2278/0/1`。

## 3. 本轮判四件

1. **闸门权威性**：修正类事项的识别是否只由 kind＋subject 形态决定，不依赖任何调用方自报字段；`dLabelCorrection` 是否真零命中；顶层闸是否在进入各 kind 写入体之前统一判定。
2. **不误拦**：作品 PID 上的 `artist_label`（普通建关联）是否仍会写入归属；`account_ownership` 的正例是否仍通过（artist／account 必填与存在校验未被删）。
3. **实测复跑**：`833` 相关用例整份单跑、`tests/integration/attribution/decisions-*.test.js` 回归；并复跑你上一轮用的 `LABEL_NOFLAG` 探针（真实 `u-d-*` 修正事项、无证据 → 期望 `400 correction_evidence_required`、`open`、无 applied confirm）。
4. **重复收缩**：`confirm.js` 内原来的两处证据校验是否确实只剩顶层一处；`isCorrectionItem` 是否无多余形参。

## 4. 允许的最少取证

上述三组命令 + 读 `review.js:145-160`、`confirm.js:28-46,98-120,185-191`。不跑全量、不跑 build、不跑四校验器（二审负责）。

## 5. 交付

`artifacts/B12/review/m2-first-r3.md`：

- 首行 `B12_M2_FIRST_R3: PASS` 或 `B12_M2_FIRST_R3: FAIL`
- 四件表 + 实测末行
- FAIL 给 `文件:行` + 运行路径
- 末行 `closed=<n>/4 FAIL=<k>`
