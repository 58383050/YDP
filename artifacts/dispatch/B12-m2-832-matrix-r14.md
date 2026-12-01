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
# 任务：B12 M2 矩阵整改 r14（noop 语义 / rmdir 错误可见 / 死面清理）

BATCH=B12
SEQ=832
MUTATE=src/server/library/rename-undo.js,src/server/library/renamer.js,src/server/library/package-link.js,tests/**,artifacts/B12/m2-832-matrix-r14.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/review/m2-matrix-first.md` 末行 `M2_MATRIX_FIRST_END: closed=1/2 fail=3 warn=4`。统一模型本体通过（回滚已消费操作日志、无按名字重规划、`renamed:false` 短路正确）；三条新 FAIL 均在 `noop` 语义与死面。

## 2. F-01＋F-02 · `noop` 折叠不同文件系统结果（必须一并重定义）

> 一审实测：
> - `rename-undo.js:37–46` 对 `rmdir` 的 `ENOENT/ENOTDIR/ENOTEMPTY/EEXIST` 一律记 `noop`；`undoOperations` 对 `ENOENT` 以外的 `rmdir` 失败又吞掉 `ENOTEMPTY/EEXIST`。探针 `D:/tmp/undo-leftover-probe.mjs` → `UNDO_OUTCOME=ok` 但 `TARGET_EXISTS=true FOREIGN_EXISTS=true`。
> - 正向：`D:/tmp/apply-rmdir-probe.mjs` → `APPLY_RESULT=no-throw`，`OPS=[{kind:"noop"}]`，`TARGET_EXISTS=true`，随后 `doRename` 仍返回 `renamed:true` 并写库。

要求：

1. `noop` 只表示「该操作在发起时本就不存在/无需执行」这一种情况（如 `rmdir` 时目录已不存在）；
2. `ENOTEMPTY`／`EEXIST`／`EACCES`／`EPERM` 等「有东西挡着」一律**抛出**：正向抛给 `doRename` 走失败回滚，回滚阶段抛 `UndoFailure`；
3. 不得在 `applyOperation` 与 `undoOperations` 各写一套判定——两处共用同一判定函数；
4. 补两条反例用例：① 正向删源目录遇非空 → `ok:false` 且库不写；② 回滚删目标目录遇非空 → 抛 `UndoFailure` 且不伪报成功。

## 3. F-03 · 死面清理（最高要求 4/5）

> 一审 grep 反证：`moveAll(` 在 `src`／`tests` 无真实调用；`removeIfEmpty`／`isMissingDirectory`／`trackedMoves` 只有定义无读取；`renamer.js:12` 导入 `pathsOverlap` 未使用；`package-link.js:35–40` 的 `fsOps.galleryRoots?.() ?? []` 无提供方（真实 fs 无此方法），且 `path-config.js:144–150` 已拒绝包根与图库根重叠——属对上层不变量重复判定并复制第二处表示。

要求：全部删除；删后 `rg -n -w "isMissingDirectory|removeIfEmpty|trackedMoves|moveAll|galleryRoots" src tests` 零命中（或仅剩与本链无关的既有用法并在报告列出）。删除后 24 格矩阵行为不变（对应用例保持绿）。

## 4. 技术出口

1. 两条新反例红→绿；矩阵全部用例绿；
2. `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 `fail 0`；
3. 串行全量（输出落 `D:/tmp/b12-r14-full.tap`，只读末 12 行；长命令给足 timeout，不得反复轮询同一命令）；
4. `npm run build` exit 0；12 后缀 `>20000 B` 计数 0；四校验器 PASS；
5. `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r14-contract.json` → `missing=0`、`state=20`；
6. 报告附 `git diff --stat`。

## 5. 交付

`artifacts/B12/m2-832-matrix-r14.md`：F-01／F-02（同一节）→ F-03 各一节；§技术出口表；§最高要求表态；末行 `seq=1/1 gate=<PASS|FAIL>`。
