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

BATCH=B12
SEQ=835,920,946
MUTATE=artifacts/B12/m6-commit.md

允许写：`artifacts/B12/m6-commit.md`（唯一提交记录）及执行 `git add` / `git commit` / `git push`；不得修改 `src/`、`tests/`、`ledger/`、已有报告与账目。

## 任务：执行席（`codex/gpt-6.2-sol medium`）提交 B12 M6 终局 PASS 改动并推送 GitHub

- **前置条件**：B12 M6 二审 r5（`artifacts/B12/review/B12-m6-r11-second.md`）已 `B12_M6_SECOND_R5: PASS`（`closed=1/1 fail=0 warn=0`），收口文件 `artifacts/B12/m6-closeout.md`、`artifacts/B12/stage1-closeout.md`、`AGENTS.md`、`REVIEW.md`、`HANDOFF.md` 已落盘且四条校验器全 PASS。
- **提交与推送步骤（严禁 `--no-verify`）**：
  1. 先检查 `git status --short` 及代码文件单文件体积 `>20000 B`（须 `CODE_COUNT=0`）；
  2. 显式暂存除 `artifacts/B05/m5/r10-apply.mjs`（存量超 20 KB 未跟踪草稿）以外的全部 B12 M6 相关修改与新增文件：`AGENTS.md`、`HANDOFF.md`、`REVIEW.md`、`src/`、`tests/`、`artifacts/B12/`、`artifacts/dispatch/`、`artifacts/review-dispatch/`；
  3. 提交（`git commit -m "chore: closeout B12 M6 & B12 stage-1 (835/920/946⑤ second-review r5 PASS; 2595/2595 tests)"`），确保 `.git/hooks/pre-commit` 通过；
  4. 推送至 `origin main`（若直连失败可经本机系统代理 `http://127.0.0.1:7897`：`git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 push origin main`）；
  5. 跑 `git log -2 --oneline` 与 `git status --short` 并将实际输出写入 `artifacts/B12/m6-commit.md`。
