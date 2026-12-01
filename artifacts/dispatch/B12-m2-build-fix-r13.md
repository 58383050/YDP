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
# 任务：B12 M2 整改 r13（832 兜底清理 / 945 确认归档不可复活 + 跨域写入）

BATCH=B12
SEQ=832,945
MUTATE=src/server/library/renamer.js,src/server/http/routes.js,src/server/account-health/routes.js,src/server/main.js,src/web/artist-panel/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r13.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/review/m2-r12-second.md` 末行 `M2_R12_SECOND_END: closed=2/4 fail=3 warn=5`。884／907 已闭合。

## 2. F-01 · 832 上层已保证的不变量仍被兜底（最高要求 4）

> 二审定位：`renamer.js:134–143` 是唯一成功返回，`allMoves/sourceDirs/targetDirs` 都是数组；`:208–215` 按原值保存后，`:219` 仍有 `prior.moves ?? []` 与 `prior.moves?.length ?? 0`，`:26` 的 `targetDirs = []` 默认值也已失去唯一调用方触发路径。

要求：删除 `?? []`、`?.length ?? 0` 与 `targetDirs = []` 默认值，直接使用数组；`rg -n 'prior\.moves|targetDirs = \[\]' src` 后只剩真实使用点。

## 3. F-02 · 945 已确认归档的账号被复查写回 active（需求义务失真）

> 二审实测：真 HTTP 依次 disable → pending_archive → 待确认列表 → archived + confirmArchive（`binding.js:240–245` 持久化 `archived` 与 `archive_confirmed`，健康记录仍 `disabled`）；随后面板出现复查按钮，单账号与批量复查都返回 `checked=1 restored=1`，身份与健康均写回 `active`。`probe-runner.js:95–98` 明示「由调用方把永久注销归档排除在这类复查之外」。

要求：

1. 后端复查资格排除**已确认归档**的账号（`archive_confirmed` 或等价事实），单账号与批量两个入口同一判据；
2. 前端复查按钮的条件与后端同源，不得只看 `health.disabled`；
3. 未确认归档的 `pending_archive + disabled`（r7 场景）仍可复查，不得回退；
4. 新增反例用例：确认归档后单账号与批量复查均 `checked=0`、身份保持 `archived`、健康不被写成 active。

## 4. F-03 · 945 路由改写健康域对象（最高要求 2）

> 二审定位：`main.js:83` 创建健康域服务；`http/routes.js:148` 直接在注入对象上挂 `health.reviewArchivedAccounts`，`:188` 的 handler 是唯一调用方；`rg -n -F 'reviewArchivedAccounts' src tests` 只命中这两行。

要求：不得在消费方改写注入对象；复查能力由健康域在其工厂返回值中提供，或由组合根以独立依赖注入 `createRoutes`。改后 `rg` 证明该能力有明确的提供方与消费方，且注入对象在 `createRoutes` 前后形状一致。

## 5. 技术出口

1. 二审三条探针（`945-archive-confirmed.test.mjs`、`945-archive-confirmed-bulk.test.mjs`、`945-archive-confirmed-chrome.test.mjs`）红→绿；
2. 832 全部 12 条用例保持绿；945 全部用例保持绿；
3. `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 `fail 0`；
4. 串行全量（输出落 `D:/tmp/b12-r13-full.tap`，只读末 12 行；长命令给足 timeout，不得反复轮询同一命令）；
5. `npm run build` exit 0；12 后缀 `>20000 B` 计数 0；四校验器 PASS；
6. `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r13-contract.json` → `missing=0`。

## 6. 交付

`artifacts/B12/m2-build-fix-r13.md`：三条各一节（二审引用 → 根因 → 改动:行 → 红态 → 绿态 → 反证）；§技术出口表；§最高要求表态；末行 `seq=2/2 gate=<PASS|FAIL>`。
