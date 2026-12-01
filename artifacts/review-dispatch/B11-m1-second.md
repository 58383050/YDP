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
BATCH=B11
SEQ=7,8,16,28,33,40,44,78,81,82
MUTATE=artifacts/B11/review/m1-second.md

# 任务：B11 M1 二审（全量，终局闸）
席位：`codex/gpt-6.2-sol`（新会话，不带 resume），与执行席／一审席各自独立。

## 0 独立性
不引用 `artifacts/B11/review/m1-first.md`、`m1-first-r2.md` 的结论；两份只作待判事项清单，每条自行取证后重判（`REVIEW.md` §3.1）。

## 1 判据（全量）
- S1 义务终判（10 seq）：`7`→G-CAND-07、`8`→G-CAND-08、`16`→G-CAND-21、`28`→G-CAND-33、`33`→G-CAND-38、`40`→G-CAND-45、`44`→G-CAND-49、`78`→G-CAND-84、`81`→G-CAND-87、`82`→G-CAND-88。逐条回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 原文，判定该义务当前是否真的成立（这批多为「不提供 X」类禁止义务，判据是「不存在该能力」有无最强证据，而不是「文件里没有这个词」）。
- S2 用例有效性：`tests/unit/b11/7-exclusion-surfaces.test.mjs`、`tests/integration/b11/16-schema-and-upgrade.test.mjs` 的断言必须能抓住能力被加回的情形。自选至少两条在隔离副本做变异实验（把被禁能力注入），记录 `# fail` 末行；恒真断言判 FAIL。
- S3 账目：`artifacts/B11/fill.json`（现 10 行，全 `已实现`）与 `artifacts/B11/rule-table.md`、`node tools/verify-batch-table.mjs B11` 末行三方一致（应为 已实现 10／待填 6）；`loc` 指向的守护用例须真实存在且能跑；若你认为某条 `已实现` 不成立（例如 loc 只是用例、缺少产品侧依据），直接判 FAIL 并给依据。
- S4 运行门禁（隔离副本，串行，要求 0 fail）：`node --test --test-concurrency=1 --test-reporter=tap`、`node node_modules/vite/bin/vite.js build`、体积机检按 hook 后缀、`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`、四校验器（`verify-batch-plan`／`verify-schedule`／`verify-batch-table B11`／`verify-readers`）、`node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82`（`missing` 须为 0）。
- S5 结构五项：依赖方向、单一职责、无新增 `extends`、`@state-holder` 登记一致、单文件 ≤20000 B；本轮只应新增两份 `tests/**` 文件与 `artifacts/B11/**`，`src/` 不得有新改动。

## 2 交付与纪律
- 只允许写 `artifacts/B11/review/m1-second.md`；其余目录只读；验证产物落 `D:/tmp` 隔离根；不提交、不接生产、不用真实凭据。
- 首行 `SECOND_REVIEW_FULL: PASS/0` 或 `SECOND_REVIEW_FULL: FAIL/<n>` 或 `BLOCKED`；先落骨架（含门禁表空壳）再逐节补写，每节写完即落盘。
- 每条 FAIL 给 `文件:行` ＋ 可复现命令/输出；缺证据降级 `WARNING`。
- 末行 `B11_M1_SECOND: PASS <n> / FAIL <m>`。
