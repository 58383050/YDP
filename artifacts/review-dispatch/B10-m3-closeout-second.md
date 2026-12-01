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
BATCH=B10
SEQ=84,86,502,1079,1105
MUTATE=artifacts/B10/review/B10-m3-closeout-second.md

# 任务：B10 M3 收口二审（全量，终局闸）
席位：`codex/gpt-6.2-sol`（新会话，不带 resume），与执行席/一审席各自独立。

## 0 独立性
不引用一审 `artifacts/B10/review/B10-m3-closeout-first.md`、`...-first-r2.md` 的结论；两份只可当「待判事项清单」，每条自行取证后重判（`REVIEW.md` §3.1）。主控对 r2 唯一 FAIL 的分诊意见（86 `:60` 引用片段贴错行，锚点本身正确，按 §2 归 WARNING）不构成预设，本席独立判定。

## 1 判据（全量）
- S1 五条义务终判：`84`→G-CAND-90、`86`→G-CAND-92、`502`→G-CAND-523、`1079`→RUN-13（`DOMAIN_LOCKED.json`）、`1105`→S12（`S_CURRENT.json`）。逐句核义务段，给实现位置与可运行证据；含未交付义务段者不得判 `已实现`。
- S2 证据链：施工报告 `artifacts/B10/m3-closeout-build.md` A 节与 F 节的每个 `文件:行` 是否真实、片段是否取自该行；定向复跑五行用例并贴末行计数。
- S3 账目三件一致：`artifacts/B10/fill.json`（19 行）／`artifacts/B10/rule-table.md`／`node tools/verify-batch-table.mjs B10` 末行，三者分布须同为 已实现 15／待依赖 4／待填 0；`depends` 指针须指向 `@B06`／`@B12` 且真实存在。
- S4 运行门禁（隔离副本，串行，要求 0 fail）：`node --test --test-concurrency=1 --test-reporter=tap`、`node node_modules/vite/bin/vite.js build`、体积机检按 hook 后缀、`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`、`node tools/verify-batch-plan.mjs`／`verify-schedule.mjs`／`verify-batch-table.mjs B10`／`verify-readers.mjs`、`node tools/export-contract.mjs --seqs 52,84,86,502,504,514,515,516,527,528,529,530,531,532,533,534,535,1079,1105`。施工席自报 `2226 tests / 2225 pass / 0 fail / 1 skip`，须独立复现或给出差异归因。
- S5 结构五项：依赖方向、单一职责、无新增 `extends`、`@state-holder` 登记一致、单文件 ≤20000 B；另核本轮是否只有 `artifacts/` 下的报告与账目变化，`src/`／`tests/` 无提交后改动。
- S6 B10 批次第一段收口条件：19 行全部有归属（15 已实现有证据、4 待依赖有 `depends`），gate 全绿，四校验器 PASS。

## 2 交付与纪律
- 只允许写 `artifacts/B10/review/B10-m3-closeout-second.md`；其余目录只读；验证产物落 `D:/tmp` 隔离根；不提交、不接生产、不用真实凭据。
- 首行 `SECOND_REVIEW_FULL: PASS/0` 或 `SECOND_REVIEW_FULL: FAIL/<n>` 或 `BLOCKED`；先落骨架（含门禁表空壳）再逐节补写，每节写完即落盘。
- 每条 FAIL 给 `文件:行` ＋ 可复现命令/输出；缺证据降级 `WARNING`。
- 末行 `B10_M3_CLOSEOUT_SECOND: PASS <n> / FAIL <m>`。
