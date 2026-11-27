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

# B05 M5 整改 r7b（把 SSE→会话 这一段抽成可测装配，补 N-01a 的唯一缺口）

## 一审 r7 §3 N-01a 判定
`src/web/main.js:97` 的 `'waterfall-changed': (event) => similaritySession.handleWaterfallEvent(JSON.parse(event.data))` 改成空函数后，全量 `node --test` 仍 `0 fail`、e2e 仍绿——「事件 → 会话」这一段没有任何会变红的证据。而 `start()` 不代为轮询，生产里完成事实只能经这一行进入会话。

修法（一审给的两条里取第二条）：把这段分发下沉成可测的组合根片段，用例驱动**该片段**，而不是在用例里自造 `subscribeSelectionChanged`。

## 硬约束
- 单轮最多读 4 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。只写 `artifacts/B05/m5/build/report-r7b.md`。

## 改法
1. 新建 `src/web/shell/stream-wiring.js`，导出纯装配函数：
   ```js
   // SSE 四类事件的处理器装配（唯一处）：main.js 只把依赖交进来，不在此重复事件名。
   export function createStreamHandlers({ session, refresh, bumpReviewRevision, bumpCrawlRevision }) {
     return {
       'panel-changed': () => refresh(),
       'review-changed': () => bumpReviewRevision(),
       'crawl-changed': () => bumpCrawlRevision(),
       'waterfall-changed': (event) => session.handleWaterfallEvent(JSON.parse(event.data)),
     };
   }
   ```
   事件名与 `src/web/shell/panel-stream.js` 里已用的一致；**不要**把 `stream()` 的订阅调用也搬进来。
2. `src/web/main.js` 的 `created()` 里 `stream({...})` 改为：
   ```js
   stream(createStreamHandlers({
     session: similaritySession,
     refresh: () => this.refresh(),
     bumpReviewRevision,
     bumpCrawlRevision,
   }));
   ```
   删掉原四个内联 handler（注释里与这四类事件相关的说明若讲的是「为什么统一入口」，随代码迁到 `stream-wiring.js`；讲的是别的事，留在原处）。
3. 新建 `tests/unit/web/1041-stream-wiring.test.js`（用例名以 `1041` 开头），断言：
   - `waterfall-changed`：给一个 `{ data: '{"kind":"similarity-complete","artistId":1,"roundId":9}' }` 的事件对象，`session.handleWaterfallEvent` 恰被调用一次，且收到解析后的对象（`kind/roundId` 对得上）；
   - `panel-changed` → `refresh` 恰一次；`review-changed` → `bumpReviewRevision` 恰一次；`crawl-changed` → `bumpCrawlRevision` 恰一次；
   - 一条负向：传入未知事件名不在返回对象里（`Object.keys` 恰为这四个）。

## 判据
1. `node --test` → fail 0。
2. **变异反证**（仓外副本，产品仓不动）：把 `stream-wiring.js` 里 `'waterfall-changed'` 的值改成 `() => {}`，新用例必须变红，贴红行；恢复后变绿。
3. `node tools/verify-readers.mjs` 末行 `PASS`，新增导出有真实读者（`main.js`）。
4. `node tools/export-contract.mjs` 的 `seq=` 行仍 `28/30`（1041 原本就有 `tests/e2e/waterfall/cluster.spec.js`，本单只新增一个同前缀单测，不改变总数）。

## 交付
`artifacts/B05/m5/build/report-r7b.md`：新文件全文引一段／`main.js` 改动前后各一行／用例名／变异红绿两次输出／`node --test` 末四行／五项自证（模块化那条写清「移走 SSE 分发，哪些输出一起失效」）。
只允许写：`src/web/shell/stream-wiring.js`、`src/web/main.js`、`tests/unit/web/1041-stream-wiring.test.js`、`artifacts/B05/m5/build/report-r7b.md`。
