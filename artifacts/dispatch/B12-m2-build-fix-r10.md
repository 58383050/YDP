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
# 任务：B12 M2 整改 r10（832 包根目标目录事实收敛）

BATCH=B12
SEQ=832
MUTATE=src/server/library/renamer.js,src/server/library/package-link.js,src/server/http/routes.js,tests/**,artifacts/B12/m2-build-fix-r10.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/review/m2-r9-first.md` 末行 `M2_R9_FIRST_END: closed=1/2 fail=1 warn=3`：F-02 已闭合，F-01 仍有两条。
>
> (a) 预存空包根目标目录被误删：`renamer.js:119-126` 把 `prepare()` 后存在的包根目标根纳入 `targetDirs`；`:121` 的 `packageTargetsBefore.has('')` 恒假（`listSubdirs` 从不返回 `''`），「根已预存则不纳入」的分支不可达。探针 `832 independent preexisting target root` 实测 `packages=[]`，期望保留预存 `After/`。
>
> (b) `packageRoot === ''` 时 `renamer.js:114` 的 `path.join('', newFolderName)` 得相对路径，`existsSync`／`listSubdirs`／`rmdirSync` 全部作用于进程 cwd；探针实测 cwd 下无关空目录 `After/` 被回退删除。
>
> (c) W-01：整改报告称 `package-link.js` 已导出 `targetDirs`、`renamer.js` 消费 `link.targetDirs`，实际 `package-link.js` 相对 HEAD 零改动。报告不得写未落地的设计。

## 2. 要求

1. `package-link.js` 的规划结果**真正带出**本次实际创建的目录事实（如 `created`／`targetDirs`），由 `renamer.js` 消费；`renamer.js` 不再自行枚举包根目录、不按标准名拼路径；
2. 只清理**本次真正创建**且仍为空的目标目录：预存目录即使为空也不得删除；
3. `packageRoot === ''` 时包根侧不参与任何文件系统调用（不拼相对路径、不触碰 cwd）；
4. 删除 `packageTargetsBefore.has('')` 这类不可达分支；
5. 新增两条反例用例：预存空包根目标目录 → 回滚后仍存在；`packageRoot` 为空且 cwd 下存在同名空目录 → 回滚不动它。

## 3. 技术出口

1. 一审两条未闭合探针红→绿（`832 independent preexisting target root`、`packageRoot=''` 的 cwd 探针）；
2. 832 全部用例（8 条）绿；F-02 空目录用例保持绿；
3. `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 `fail 0`；
4. 串行全量（输出落 `D:/tmp/b12-r10-full.tap`，只读末 12 行；长命令给足 timeout，不得反复轮询同一命令）；
5. `npm run build` exit 0；12 后缀 `>20000 B` 计数 0；四校验器 PASS；
6. `node tools/export-contract.mjs --seqs 832 --out D:/tmp/b12-r10-contract.json` → `missing=0`。

## 4. 报告纪律

每个「改动文件:行」必须在写报告前用 `git diff --stat` 对照真实工作区确认已落地；报告里不得出现尚未改动的文件或未导出的字段（r9 已被 W-01 抓到一次）。

## 5. 交付

`artifacts/B12/m2-build-fix-r10.md`：§1 一审两条引用与根因；§2 改动:行（附 `git diff --stat` 实际输出）；§3 红/绿态；§4 反证（预存目录保留、cwd 不受影响）；§5 技术出口表；§6 最高要求表态；末行 `seq=1/1 gate=<PASS|FAIL>`。
