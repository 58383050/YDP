判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

# B05 M5 整改 r5d（只改 `src/server/main.js` 与 `src/server/http/routes.js` 两个文件）

## 禁止事项（先读这三条，违反即整轮作废）
1. **每改完一个文件立刻写盘**，两个文件之间不要连续推演超过 5 分钟。
2. 单轮最多读 6 个文件；不要通读 `artifacts/`、不要列目录、不要读 `_intake/` 全文。
3. 不要写 `report.md`，只写 `artifacts/B05/m5/build/report-r5d.md`。

## 改点一 · `similarityRead` 目前是死接线（先去改这个，改完立刻写盘）
现状：`src/server/main.js:314` 已传 `similarityRead: similarityDomain.read`，`src/server/http/routes.js:52` 解构了它，但全文再无第二次出现（`rg -c` = 1），`createWaterfallRoutes` 只收到 `drive`。一审 r4 的 N-02 明确：这条路要么删、要么真接到 `domain.similarity`，不得留着当证据。

做法（二选一，不要并存）：
- 甲：`createWaterfallDomain` 构造时传 `similarityRead`（`src/server/main.js:225` 的那个调用），让读面经域传递到 `createWaterfallRoutes`，然后从 `services` 里删掉顶层的 `similarityRead` 与 `routes.js:52` 的解构。
- 乙：若相似读面本来就该由 `drive` 或域内部持有，则从 `main.js` 与 `routes.js` 里彻底删掉 `similarityRead` 这一路。

判据：`rg -n "similarityRead" src/` 每条命中都必须有真实使用点；`/api/waterfall/similarity/round` 与 `/rounds` 在读面注入后仍 200。

## 改点二 · `createEngine` 无生产装配（N-03 / R2-B05）
现状：`rg "createEngine" src/` 只有 `src/server/crawl/engine.js` 的定义与 `closeIfIdle`／`pairs.similarity` 在 engine 内部的调用，生产组合根从未构造它，`verify-readers` 因此把它标成 `TEST_ONLY`。

做法：在 `src/server/main.js` 已有的 crawl 装配段（`crawlRounds`／`crawlVersions` 附近）构造**唯一一个** engine 实例，把它接进现有轮次驱动链（进页／抓取结算／恢复三条链路走同一个实例），不得另建第二份。若三条链路当前各持一份依赖，收敛到这一份后再接。

判据：`rg "createEngine" src/` 至少一条命中在 `src/server/main.js`；`executeTask`／`runTasks` 不再是 `TEST_ONLY`（`node tools/verify-readers.mjs` 输出里这两键从 TEST_ONLY 消失或转为有读者）。**若发现接上后需要改 `artistOf`（候选只查 released），不要在本单里改**——那一路并行在改 `src/server/crawl/repository.js`，你只写一行 `// TODO(r5e-并行)` 注记并如实写进报告。

## 交付
`artifacts/B05/m5/build/report-r5d.md`：改点一选了甲还是乙、删了什么、改点二 engine 接在哪三处、`rg` 前后对照、`node --test`（tests/pass/fail/skipped）。
只允许写：`src/server/main.js`、`src/server/http/routes.js`、`artifacts/B05/m5/build/report-r5d.md`。
