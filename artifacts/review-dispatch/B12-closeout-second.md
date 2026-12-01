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
# 任务：B12 终局二审（M1 账目 162 行 + M2 五条交付，全量）

BATCH=B12
SEQ=829-990
MUTATE=artifacts/B12/review/b12-closeout-second.md

`MUTATE` 是本次唯一允许写的文件；其余目录只读；独立取证，不提交。本会话独立判定，**不引用**任何一审结论。

## 1. 范围

B12 全批（seq 829–990，162 行）分两层，都要判：

- **M1（账目层）**：162 行的状态、`loc`、`ev`、`gap`、`owed` 是否与原件义务及真实可运行证据相符；
- **M2（交付层）**：5 条此前判「未实现」的欠账已补交付 —— 832、833、884、907、945。

## 2. 待核事实来源（只作指针）

| 来源 | 用途 |
|---|---|
| `artifacts/B12/fill.json`、`rule-table.md` | 账目两载体（须分布一致） |
| `artifacts/B12/debt.md` | 欠账清单 B12-DEBT-01…05 |
| `artifacts/B12/rulings.md` | R-01（seq 971，用户已裁，不得再判 FAIL） |
| `artifacts/B12/m2-build.md` | M2 施工（`seq=5/5 gate=PASS`） |
| `artifacts/B12/m2-build-fix-r1.md`／`-r2.md`／`-r3.md` | M2 的三轮整改 |
| `artifacts/B12/review/m2-first*.md` | 一审（不采信结论，只作差异线索） |
| `artifacts/B12/review/m1-second-r3.md` | M1 上一轮二审 `FAIL/5`（R3-01…R3-05），本轮核其闭合 |

## 3. M1 层判什么

1. 162 行守恒、两载体分布一致（报两个数）、空状态 0；
2. `待依赖`（830、842）有 `depends`；`未实现` 每行有 `gap` 与去向（`owed` 指向 `debt.md` 或 NO_GRILL 待裁）；
3. 上一轮 R3-01…R3-05 的处置是否成立：
   - 884／907 本轮已由 M2 补交付 → 账目应可判 `已实现`；核对实现与证据是否真的承担 PF-056／PF-079 义务；
   - 920／839／841 的 `loc/ev` 是否与原件义务一致（不得挂相邻 seq 的证据）；
4. 43 行（880、884–887、889–912、914–917、921–930）的 `id/loc/ev` 是否仍对齐；有新问题才重开，已闭合的标「沿用 r3 已核」。

## 4. M2 层判什么（逐 seq，不许抽样）

| seq | 义务 | 必核 |
|---|---|---|
| 832 | PF-004 自动更名与原图同目录一致 | 改名称优先级后磁盘目录与 `artist_folder.rel_path` 同步；重建库阶段不搬旧图 |
| 833 | PF-005 人工修正须经批准与明确证据 | 修正类事项（P UID、D 标签）缺明确证据一律 400 `correction_evidence_required`、`open`、不写绑定、不追加 applied；普通建关联不误拦；证据判定只读事项自有 `evidence`；无调用方自报字段分支 |
| 884 | PF-056 长期保留 + 损坏自动修复 | 坏缓存触发单次重建；健康命中不重复抓取；无例行全库／按画师清理入口 |
| 907 | PF-079 手动重下载 | 人工路径经生产装配建单（`created=true`）且落替代名、原图字节不变；自动路径仍 `local_complete` 跳过 |
| 945 | PF-117 归档复查入口 | 复查决策经单一写面写回；人工停用与永久注销分流；无新增 24h/30d 定时器 |

每条必须给「真实出面」（真进程／真库／真 HTTP／真文件），桩件替换被断言对象即 FAIL。禁止类按 2026-11-29 裁定免变异反证，但「只断言文件存在／只正则源码／空库 500 当无事／整路径豁免」仍判 FAIL。

## 5. 全量门禁（逐项跑并贴末行）

1. `node --test --test-concurrency=1 --test-reporter=tap`
2. `npm run build`
3. 单文件体积（12 个代码后缀，`.git/hooks/pre-commit:18` 口径，报 `SCANNED`／`CODE_COUNT`，要求 0）
4. `node tools/verify-batch-plan.mjs`
5. `node tools/verify-schedule.mjs`
6. `node tools/verify-batch-table.mjs B12`
7. `node tools/verify-readers.mjs`
8. `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`
9. `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out <tmp>` → `missing=0`，并核 21 份 B12 守卫均有归属

## 6. 结构四子条（最高要求 2）

对 M2 改动面（`src/server/attribution/{confirm,review}.js`、`src/server/download/{redownload,service}.js`、`src/server/cover/generator.js`、`src/server/http/routes.js`、`src/server/account-health/probe-runner.js`）：

- 新增 `extends`：0；
- 模块级可变状态：`@state-holder archived-review` 是否登记在案、读写方是否同文件；
- 依赖方向：新调用是否只走既有导出；
- 单一职责：逐文件回答「移走该问题，哪些输出一起失效」。

## 7. 用户裁定（不得再判 FAIL）

seq 971 按 B 取 `GM_F09` 侧，`FS023` 半句失效（`rulings.md` R-01）。

## 8. 交付

`artifacts/B12/review/b12-closeout-second.md`：

- 首行 `B12_CLOSEOUT_SECOND: PASS` 或 `B12_CLOSEOUT_SECOND: FAIL`
- §M1：两载体分布数 + 162 守恒 + R3-01…05 闭合表
- §M2：五 seq 逐条（真实出面 + 判定 + 实测末行）
- §门禁表（9 项：命令 + 末行）
- §结构四子条结论
- §43 行复判（有新问题才重开）
- FAIL 给 `文件:行` + 确切运行路径 + 关联；措辞与未证实风险归 WARNING
- 末行 `B12_CLOSEOUT_SECOND closed=<n>/<m> FAIL=<k>`
