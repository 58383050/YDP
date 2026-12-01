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
SEQ=515
MUTATE=artifacts/B10/review/project-baseline-w3-r2-first.md

# 任务：B10 W3 整改的一审（增量，只判 F01／F02 与本轮 Diff）
席位：codex/gpt-6.2-sol / xhigh，新会话（不带 resume）；与执行席（Claude Code Sonnet 5.5 High）、二审席（ultra）各自独立。

## 0 本轮范围（REVIEW.md §4.2）
r1 全量已经建立问题池，本轮只判以下四项，禁止翻 r1 已放行的无关旧代码，禁止新增边缘挑刺：

- Y1 F01 根因闭合（REVIEW.md §1.2 跨层契约断裂）：`src/server/identity/names.js` 的改名计数须由持久化结果决定；`src/server/http/routes.js` 的 `panel-changed` 发布须只在现用名真的变化时发生。用真实 `main.js` 进程＋真实回环 SSE 独立验证：`PUT /api/settings/source-priorities` 与 `POST /api/settings/preference-package/apply` 在「胜出来源变、现用名不变」时各发 0 帧；实际改名时各恰发 1 帧。
- Y2 F02 用例等待：`tests/unit/download/720-file-read-error-retry.test.js`、`tests/unit/download/720-reject-release-retry.test.js`、`tests/integration/download/728-keyless-version-queue.test.js` 的等待须按任务真实状态而非固定事件循环轮数，且原业务断言一字不动。三文件连跑 3 轮均绿。
- Y3 联动回归：本轮 Diff 涉及 `src/server/identity/names.js`、`src/server/http/routes.js`、`src/server/main.js`、`tests/integration/settings/515-*.test.mjs`、上述三个下载用例及 `tests/_download-task-wait.mjs`；须核直接消费方不被破坏，`tests/unit/account-health/dependency-direction.test.js` 原样通过（W3 的导入方向整改不得回退）。
- Y4 最高要求 2—5：逐项给结论与依据（§「五项判据」表）。

全量门禁归二审，本单不跑全量、不判全量，避免与二审重复。

## 1 输入
- 候选指纹：工作区 `node D:/tmp/b05-fp.cjs` 须实测 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`。不一致即记 `BLOCKED` 并停。
- 整改自述：`artifacts/B10/m3/baseline-w3-fix.md`（作者自报「全部未验证，红绿均未跑」——不得采信为证据）。
- r1 报告：`artifacts/B10/review/project-baseline-w3-r1.md`（F01／F02 原文与隔离口径）。
- 红线：`REVIEW.md`（§1 五类必拦、§2 不拦清单、§3 三铁律、§4 止损）。

## 2 交付与纪律
- 只允许写 `artifacts/B10/review/project-baseline-w3-r2-first.md`；其余目录只读；按派单运行独立验证，验证产物落 `D:/tmp` 隔离目录；不提交、不接生产、不用真实凭据。
- 首行 `FIRST_REVIEW_INCREMENTAL: PASS` 或 `FAIL/<n>` 或 `BLOCKED`；先落骨架再逐节补写，每节写完即落盘（连续未落盘推演不超过 5 条）。
- 每条 FAIL 必须给 `文件:行` ＋ 可复现命令/输出或确切运行时调用路径；缺证据一律降级 `WARNING`。
- 同类问题须标类别（REVIEW.md §4.3），不只点名单行。
- 末行 `W3_FIRST_REVIEW_R2: PASS <n> / FAIL <m>`。
