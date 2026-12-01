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
# 任务：B12 M1 二审 r4（全量终局闸）

BATCH=B12
SEQ=829-990
MUTATE=artifacts/B12/review/m1-second-r4.md

`MUTATE` 是本次唯一允许写的文件；其余目录只读；独立取证，不提交。本会话独立判定，不引用一审任何轮次的结论。

## 1. 待核事实来源（只作指针）

| 来源 | 用途 |
|---|---|
| `artifacts/B12/review/m1-second-r3.md` | 上轮二审 `closed=2/4 FAIL=5`：R3-01 884 封面损坏不修复、R3-02 907 人工重下载缺失、R3-03 920 证据串位、R3-04 839 loc 串位、R3-05 841 守卫用桩 |
| `artifacts/B12/review/m1-first-r6.md` | 一审增量（不采信其结论） |
| `artifacts/B12/fill.json`、`rule-table.md` | 账目两载体（已按 r3 结论回填：884/907 判 `未实现`，920/839/841 字段重定，918 补 Shift 行） |
| `artifacts/B12/debt.md` | 欠账清单，现含 B12-DEBT-01…05 + NO_GRILL 去向 |
| `artifacts/B12/rulings.md` | R-01（seq 971） |

## 2. 上轮 5 条逐条核（不许抽样）

- **R3-01 884**：`未实现` 判定是否成立、`owed=B12-DEBT-04` 是否落在 `debt.md` 且写清验收条件；`loc/ev` 是否仍指向真实长期留存／清理证据而不冒充修复段。
- **R3-02 907**：`未实现` + `owed=B12-DEBT-05` 同上；`gap` 里的两个入口实测结论是否与代码一致。
- **R3-03 920**：`loc/ev` 是否已与 `gap` 一致（缺席依据 + `filter-strict/lenient/blacklist/restore` 控件枚举），不再挂 917 的证据。
- **R3-04 839**：`loc` 是否只列 P 登录链（`platform/routes.js:62-67` → `accounts/login.js:94,109-129,136-173` → `accounts/browser.js:16-43`），不再列 Y 适配器与会话模块。
- **R3-05 841**：`ev` 是否以真实登录服务用例为主（`tests/integration/platform/accounts.test.js:73-78`），B12 守卫是否已标「注入 startLogin，仅作补充」。
- 上轮补充取证里点到的 918 Shift 行（`selection.spec.js:80`）与 842 的 `tests/tools/...` 路径误写是否已处理。

## 3. 全量门禁（逐项跑并贴末行）

1. `node --test --test-concurrency=1 --test-reporter=tap`（串行全量）
2. `npm run build`（先查 `package.json`）
3. 单文件体积（12 个代码后缀，按 `.git/hooks/pre-commit:18` 口径，报 `SCANNED` / `CODE_COUNT`，要求 0）
4. `node tools/verify-batch-plan.mjs`
5. `node tools/verify-schedule.mjs`
6. `node tools/verify-batch-table.mjs B12`
7. `node tools/verify-readers.mjs`
8. `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`
9. `node tools/export-contract.mjs`（B12 守卫 seq 快照，报 `missing`）

任一项红即 FAIL，写明命令与实际输出。

## 4. 账目与归属

- 两载体分布一致（报两个数），162 行守恒，空状态 0；
- `待依赖` 有 `depends`；`未实现` 有 `owed` 或 `gap` 写明去向；
- `debt.md` 五条欠账与 `fill.json` 的 `owed` 一一对得上，且每条写清验收条件；
- 21 份 B12 守卫：seq 命名、文件存在、可单跑。

## 5. 守卫强度（2026-11-29 裁定口径）

禁止类只要一条真实可跑、观测真实出面的守卫即算证据，不要求变异反证。仍判 FAIL 的：只断言文件／函数存在、只正则匹配源码、用桩件替换被断言对象、跑在未迁移空库上把 500 当无事、按路径整条豁免。

## 6. 用户裁定（不得再判 FAIL）

seq 971：按 B 取 `GM_F09` 侧，`FS023` 半句失效（`rulings.md` R-01）。971 记 `已实现` 成立。

## 7. 交付

`artifacts/B12/review/m1-second-r4.md`：

- 首行 `B12_M1_SECOND_R4: PASS` 或 `B12_M1_SECOND_R4: FAIL`
- §上轮 5 条逐条闭合表
- §门禁表（9 项：命令 + 末行）
- §账目两载体两个分布数 + 162 守恒 + debt 五条对照
- §43 行复判（有新问题才重开；已闭合的行给「沿用 r3」并标已核）
- FAIL 给 `文件:行` + 确切运行路径 + 关联；措辞与未证实风险归 WARNING
- 末行 `B12_M1_SECOND_R4 closed=<n>/5 FAIL=<k>`
