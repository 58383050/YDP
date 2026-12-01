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
# 任务：B12 M1 二审 r2（全量终局闸）

BATCH=B12
SEQ=829-990
MUTATE=artifacts/B12/review/m1-second-r2.md

`MUTATE` 是本次唯一允许写的文件；其余目录只读；按派单独立取证，不提交。

本会话独立判定，不引用一审任何一轮的结论；下面的「上轮」只作为待核事实的来源指针。

## 1. 待核事实的来源

| 来源 | 用途 |
|---|---|
| `artifacts/B12/inv-A.md`、`inv-B.md`、`inv-C.md` | 162 行盘点（829–990），每行给 `已覆盖／缺用例／待依赖／NO_GRILL／原件冲突` |
| `artifacts/B12/fill.json`、`artifacts/B12/rule-table.md` | 账目两载体（必须分布一致） |
| `artifacts/B12/m1-guards.md` | 18 条守卫施工报告 |
| `artifacts/B12/m1-guards-fix-r1.md` | 9 条弱断言加固报告（`closed=9/9`） |
| `artifacts/B12/m1-guards-fix-r2.md` | seq 878 真实 HTTP 出面整改（`closed=1/1`） |
| `artifacts/B12/review/m1-second.md` | 上轮二审 6 条阻断（本轮逐条核是否闭合） |
| `artifacts/B12/review/m1-first-r2.md`、`m1-first-r3.md` | 一审增量（只作指针，不采信其结论） |
| `artifacts/B12/rulings.md` | 用户 2026-11-29 裁定 R-01（seq 971 取 GM 侧） |

## 2. 上轮 6 条阻断的闭合核对（逐条，不许抽样）

`artifacts/B12/review/m1-second.md` 的 F 段逐条读，按下列口径判：

- **账目 id 串位**：`fill.json` 每行 `id` 是否与该 seq 在 `ledger/BATCH_PLAN.csv` 的规则 id 一致；`plan` 是否与 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 对应原件原文语义一致（不是改写）。
- **NO_GRILL 行被写成已实现**：盘点里标 `NO_GRILL` 的行，账目状态是否为 `未实现` 并写明「未决待裁决」，不得记 `已实现`。
- **seq 833**（空证据仍可确认）与 **seq 945**（归档复查无生产调用）是否已按事实改判，并写出实测路径。
- **9 条弱断言**（839/862/875/878/881/882/888/913/919）现在是否对真实出面成立、反证能否变红。

## 3. 全量门禁（必须逐项跑并贴末行）

在仓库根 `D:\program files\tools\codeg-YDP`：

1. `node --test --test-concurrency=1 --test-reporter=tap`（串行全量）→ 末段 `tests / pass / fail / skipped`
2. `npm run build`（或项目既有 build 脚本，先查 `package.json`）→ exit code
3. 单文件体积：`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` → `count=0`
4. `node tools/verify-batch-plan.mjs` → 末行 `PASS V1–V7`
5. `node tools/verify-schedule.mjs` → 末行 `PASS SCHEDULE`
6. `node tools/verify-batch-table.mjs B12` → 末行 `PASS BATCH-TABLE B12`
7. `node tools/verify-readers.mjs` → 末行 `PASS ZERO-READER`
8. `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → 末行
9. `node tools/export-contract.mjs`（归属快照）→ `missing=0`，且 18 条守卫的 seq 都能在快照里找到归属

任一项红即 FAIL，写明命令与实际输出。

## 4. 账目两载体与归属

- `fill.json` 与 `rule-table.md` 的 `已实现／待依赖／未实现` 分布必须完全一致（逐数核对，报两个数）；
- 162 行状态分布必须满足：`已实现 + 待依赖 + 未实现 = 162`，且无空状态；
- 每行 `待依赖` 必须有 `depends` 指向 `@Bxx`；每行 `未实现` 必须有去向（欠账或 `depends`），否则 FAIL；
- 18 条守卫覆盖的 seq：`829-990` 中盘点判「缺用例」的全部 18 条，是否每条的账目 `ev` 都指向真实存在的用例文件、且用例名以 seq 开头（命名规范 `<seq>-<语义>.test.mjs`）。

## 5. 守卫强度（本轮重点，按 2026-11-29 裁定口径）

禁止类义务只要一条真实可跑的守卫、观测到真实出面（真实进程／真实 SQLite／真实浏览器／真实响应体）即算证据，**不要求变异反证**。但下列仍判 FAIL：

- 只断言文件/目录/函数存在，或只正则匹配源码字符串；
- 用桩件替换掉被断言的对象（假 `fetch`、手写 response、手填状态对象），再在空壳上扫描；
- 跑在未迁移的空库上，端点返 500 被当作「无事」；
- 按路径整条豁免（只允许单张 `(path, field)` 白名单）。

## 6. 用户裁定（不得再判 FAIL）

seq 971：`FS_CURRENT_EFFECTIVE.json` FS023「手动普通封面清理已撤销」与 `GM_F09.json` GM-139/149/229/313「按画师手动清理保留」正面冲突，用户 2026-11-29 裁定按 B 取 GM 侧，FS023 该半句失效入档（`artifacts/B12/rulings.md` R-01）。971 记 `已实现` 成立；FS023 的「缓存／自动维护保留」段仍在判据内。

## 7. 交付

`artifacts/B12/review/m1-second-r2.md`：

- 首行：`B12_M1_SECOND_R2: PASS` 或 `B12_M1_SECOND_R2: FAIL`
- §上轮 6 条逐条闭合表
- §门禁表（9 项，每项命令 + 末行）
- §账目两载体两个分布数 + 162 行守恒
- §守卫强度逐条（18 条：`seq | 真实出面 | 判定`）
- FAIL 项给 `文件:行` + 确切运行路径 + 与本次改动的关联；风格与未证实风险归 WARNING
- 末行：`B12_M1_SECOND_R2 closed=<n>/<m> FAIL=<k>`

只有功能缺漏或证据不成立才阻断；措辞、表述、风格问题记 WARNING。
