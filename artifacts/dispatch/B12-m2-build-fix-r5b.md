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
# 任务：B12 M2 整改 r5b（907 迁移扩范围已批准 + 全量技术出口）

BATCH=B12
SEQ=832,884,907,945
MUTATE=src/server/db/migrations/034_deferred_force.sql,src/server/download/repository.js,src/server/download/service.js,src/server/download/deferred-request.js,src/server/download/domain.js,src/server/http/routes.js,src/server/library/renamer.js,src/server/cover/generator.js,src/web/artist-panel/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r5b.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/m2-build-fix-r5.md` 末行 `seq=3/4 gate=FAIL`：832／884／945 定向绿，907 业务断言绿但新增迁移文件越界，按派单停下，技术出口 3—7 未执行。

> **扩范围已批准**：`src/server/db/migrations/034_deferred_force.sql`（`ALTER TABLE download_deferred ADD COLUMN force INTEGER NOT NULL DEFAULT 0 CHECK (force IN (0,1))`）经主控核定为 907 的正确落点——跨进程事实必须在 schema 层，塞进 repository 会变成运行时后置迁移（违反最高要求第 3 项）。该文件现已存在，本轮视为清单内。

## 2. 本轮只做收尾

1. 复跑四条报告探针（832／884／907／945），逐条贴末行；
2. 执行 r5 报告未做的技术出口 3—7：串行全量 `node --test --test-concurrency=1 --test-reporter=tap`、`npm run build`、12 后缀 `>20000 B` 计数、四校验器末行、`node tools/export-contract.mjs --seqs 832,884,907,945 --out <tmp>`；
3. 若 034 迁移在「已存在旧库」场景需要额外路径（例如 db.js 的 schema 版本校验拒绝旧库），在报告里写清实测与落点；不得跳过旧库升级路径。

## 3. 交付

`artifacts/B12/m2-build-fix-r5b.md`：§1 四条探针末行；§2 技术出口表（命令／报告值／实测值）；§3 迁移与旧库升级路径实测；§4 结构声明（未新增 extends／未登记状态／无兼容层）；末行 `seq=4/4 gate=<PASS|FAIL>`。

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
