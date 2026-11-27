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

# B05 M5 整改 r5d2（唯一目的：把 `main.js` 降回 20000 B 以下，用功能边界拆分，不是压注释）

## 硬约束
- **禁止压缩注释、禁止合并行、禁止改阈值、禁止 `--no-verify`**。超限只能按功能边界拆文件。
- 单轮最多读 5 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。只写 `artifacts/B05/m5/build/report-r5d2.md`。

## 现状
`src/server/main.js` = **20620 B / 419 行**，超 20000 B 硬限（`pre-commit` 会拒）。gate 当前是绿的（1171/1170/0），所以这次只做搬家，**不得改变任何运行时行为**。

刚装配进来的「抓取执行驱动」是一个完整的功能单元，应整体搬出：`src/server/main.js:290-341`，包含
- `createEngine({...})`（唯一 engine 实例，含 `pairs.cover`／`pairs.similarity` 的 `@B06` 未就位回执）
- `rescanRuns`（单飞循环、`pending` 唤醒）
- `rescanQueue`（`submit` → `crawlQueue.submit` + `pump`）

这三样共灭：移走「抓取执行驱动」这个问题，它们全部失效；`crawlQueue`（`main.js:214` 的 `createRescanQueue`）与 `crawlRepo`／`crawlRounds`／`crawlScheduler` 不属此单元，留在原地。

## 改法
1. 新建 `src/server/wiring/crawl-engine.js`，导出：
   ```js
   export function createCrawlEngineWiring({
     db, crawlRepo, crawlRounds, crawlScheduler, clock,
     accountRecordsOf, authorizationOf, accountsOf,
   }) { /* 原 290-341 的三段原样迁入；返回 { engine, rescanQueue } */ }
   ```
   函数体内三段的注释一并迁走（注释随代码走，不留空壳）。
2. `src/server/main.js` 改为调用：
   ```js
   const crawlWiring = createCrawlEngineWiring({
     db, crawlRepo, crawlRounds, crawlScheduler, clock,
     accountRecordsOf: (platform, accountUid, authUid) => recordFetcher.fetchAccountRecords(platform, accountUid, authUid),
     authorizationOf: () => authorization.pixivAuthorization(),
     accountsOf: (artistId) => repo.listAccounts(artistId).map((a) => ({ platform: a.platform, accountUid: a.account_uid })),
   });
   ```
   下游用 `crawlWiring.rescanQueue` 交给 `services.crawlQueue`；`main.js:374/377` 的 `crawlEngine.runTasks()` 改为 `crawlWiring.engine.runTasks()`。
   `crawlEngine` 若再无其它引用，删掉该局部名。
3. 清理 `main.js` 里因搬家而变成零读者的 import（如 `createEngine`／`createGates`／`createAdmission`，逐个确认后删）。`verify-readers` 不得出现新的 zero-reader 键。

## 判据（全部要贴实测）
1. `(Get-Item src/server/main.js).Length` ≤ 19500（留余量），`wiring/crawl-engine.js` ≤ 8000。
2. `src,tests` 内超 20000 B 的文件 count = **0**。
3. `node --test` → fail 0（与搬家前同数）。
4. `node artifacts/B05/m5/build/probe-r5d1.mjs` after 分支两个 GET 仍 200。
5. `node tools/verify-readers.mjs` 末行呈 `PASS ZERO-READER`，且 `createEngine.executeTask`／`runTasks` 不再是 `TEST_ONLY`（若仍为 TEST_ONLY，说明 engine 未接进生产调用，如实写进报告，不要伪造）。

## 交付
`artifacts/B05/m5/build/report-r5d2.md`：搬迁清单（原行号 → 新文件行号）、main.js 字节前后、5 条判据实测输出、五项自证（模块化那条要写「移走抓取执行驱动，哪些输出一起失效」）。
只允许写：`src/server/main.js`、`src/server/wiring/crawl-engine.js`、`artifacts/B05/m5/build/report-r5d2.md`。
