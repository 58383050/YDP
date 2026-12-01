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
# 一审（增量）：B12 M3 r4 时序重设计复核

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-r4-first.md

允许写：`artifacts/B12/review/m3-r4-first.md`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。

## 范围

F-02 第 3 轮（按时序重设计交付）的唯一复核，兼核 W-11／W-5 与语义收口。已通项不重开。

- 你上一轮：`artifacts/B12/review/m3-r3-first.md`（`closed=0/1 fail=1 warn=6`）
- 本轮交付：`artifacts/B12/m3-r4.md`
- 代码：当前工作区未提交状态

## 必核

1. **唯一时序模型**：口供给只在检查时求值；不得同时存在“装配时快照”和“惰性取值”两套。用真实 `createPortPool()` 按 `main.js` 顺序（先装配、后 `qualifyPixivPorts`）自跑作业，存在性请求数 > 0 且能判 `absent`。
2. **资格前行为**：真实池未登记资格时跑作业 → `uncertain`、0 次存在性判定导致的改名、不中断、不写状态。
3. **对照缺失**：真实池已登记 + 无来源名 → 不发对照请求、`uncertain`。
4. **三条用例无桩**：不得注入 `exists` 判决桩，不得用 stub 替换 `existencePorts`；报告称红态第二、三条「挂起超时」，确认这是修复前快照的真实行为，不是用例本身缺失。
5. **语义收口**：`absent` 与 `uncertain` 都保留原名、本轮跳过；用例名与断言一致；只有 `present` 或存在性未启用才改名。核对是否有生产路径绕过该判定直接改名。
6. **W-11**：`outcome` 只透传真实结果且必须是 `classifyOutcome` 已登记名；`work_not_found`／`temporary`／`lookup_failed` 不得作为 `outcome` 出现。
7. **W-5**：stub 池版组合用例确已不存在。
8. **W-1／W-2／W-3**：`existencePorts` 只读（不登记新口）、无静默默认空数组、端口上限单一事实来源 `LIMITS`。

## 全量偶发归因（必须复核）

报告称两次全量各 1 fail，分别落在 `799-cross-work-reuse` 与 `945-archive-confirmed-bulk`，单测复跑全绿，判为并发偶发。核：

- 两者的失败断言与被测路径，是否真与本轮 Diff 无调用关系；
- 是否存在共享临时目录/固定端口/时间窗口导致的串扰；
- 若其中任一失败可归因本轮改动（含 `port-pool.js` 只读化、`http-get.js` 采集头），按 F 计，不得以「未能复现」放过。

## 命令

```text
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/unit/platform/egress-whitelist.test.js" tests/unit/platform/port-pool-switch.test.js
node --test --test-reporter=tap tests/integration/restore/799-cross-work-reuse.test.js
node --test --test-reporter=tap tests/integration/b12/945-archive-confirmed-bulk.test.mjs
```

## 报告格式

首行 `# 一审（增量）：B12 M3 r4`；每条附 `文件:行`、命令、实际输出；末行：

```text
M3_R4_FIRST_END: closed=<n>/1 fail=<n> warn=<n>
```
