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

# B05 M5 整改 r3（只剩 R1-B02 并发重入）

## 现场事实（一审增量 r2 §4 N-01，已实测，照此复现）
顺序调用已修好（`runner.js:66-69` 只取 `status==='running'`），但**生产链并发重入未修**：

- `src/server/wiring/similarity.js:59`：`executor.subscribePairCompleted((event) => runner.runPending({ artistId: event.artistId }))`
- `src/server/similarity/runner.js:80-86`：`runRound` 在 `ensure` 循环内逐对落账，`executor.js:39` 落账后**同步** `emit`
- `runner.js:97`：`completeRound` 之前不重读轮状态

结果：一次 `runPending` 内每落一对就同步触发一次新的 `runPending`，每条链都持有「本轮仍 running」的旧快照，相继 `completeRound`。实测（组合根 + 真实 executor，`:memory:`）：4 张卡 → `completedSeq=28`、完成事件 28；5 张卡 → 219；6 张卡 → 2439；`runner.resume()` 重启路径 33 次。`completedSeq` 被推高会让客户端按游标拉取不存在的历史轮，并造成 SSE 洪泛。

## 改法（两条一起做，缺一不可）
1. **完成幂等在持久层**：`repository.completeRound` 改为条件更新（`WHERE id=? AND status='running'`），返回受影响行数；`runner` 只在确实由 running→completed 时发 `similarity-complete`。不得用「先查再写」的两步判断代替。
2. **同轮不可重入**：`runPending`/`runRound` 对同一 `roundId` 加在飞保护（同一轮同时只有一条执行链），或用「落账回调不直接同步调用 runPending」的方式把它变成下一次调度；二者选一，但要保证「一轮只完成一次」由结构保证，不靠时序巧合。

不得为通过测试而把 `emit` 改成延迟/丢事件（会让 689/1041 的完成通知语义失效）；不得删 `subscribePairCompleted` 这条装配。

## 必带用例（红→绿）
`tests/integration/similarity/` 下新增或改写一条：**6 张卡、真实 `createSimilarityDomain` + 真实 executor + 生产监听**，断言 `completedSeq === 1`、`similarity-complete` 事件恰好 1 条、`similarity_round.status='completed'`。先跑出红（贴失败行：actual 2439 / expected 1），改完转绿。
另补一条重启路径：`runner.resume()` 后 `completedSeq` 不再增长。

## 交付
写进 `artifacts/B05/m5/build/report.md` 的「整改 r3」节：改法、删掉/替换了什么、红绿证据、`node --test`（tests/pass/fail/skipped）、`>20000 B` 计数、四条校验器末行、`export-contract` 末行。
只写 `src/`、`tests/`、`report.md`；其余目录只读。顺手清掉 `artifacts/B05/m5/build/` 下 12 个施工期 `probe-*.mjs` 与整改前的 `e2e-m5.log`（一审 O-4 指出其记录与当前事实相反）。
