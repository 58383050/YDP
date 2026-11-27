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

# B05 M5 整改 r5（三条装配断线，根因已定位到行）

## 本轮只改三条
`R2-B03`、`R2-B05`、`R2-B06`。审核报告 `artifacts/B05/review-m5/B05M5-build-first-r4.md` 已给出根因与复现，照它改，不要重新论证。

### R2-B03（含 N-01/N-02）：组合根不注入相似读面、`routes.js` 解构后从不使用
- 现场：真实 `node src/server/main.js` 下 `GET /api/waterfall/similarity/round?artistId=1` 与 `/rounds` 均 `503 similarity_unavailable`；`GET /api/waterfall` 200 但卡片 `clusterId=[null]`。
- 根因：`main.js:225` 构造 `createWaterfallDomain` 时未传 `similarityRead`，而相似域在 `:235` 之后才构造、之后无回填（全仓 `.similarity =` 回填 0 命中）；`http/routes.js:52` 解构 `similarityRead` 后全文再无第二次出现。
- 改法：调整构造顺序或显式回填，让生产组合根真的把相似读面交给瀑布流域与路由；`routes.js` 解构项必须真实使用；`689-http-sse-contract.test.js` 不得自建 domain 绕过生产顺序——改为经 `main.js` 的装配函数构造。
- 断言：真实 `main.js` 起进程后两个轮的 GET 返回 200 且带簇；SSE 只有一种事件契约。

### R2-B05（含 N-03）：`createEngine` 无生产装配，抓取结算驱动不可达
- 现场：`createEngine` 在 `crawl/engine.js:9` 定义，`src/` 无任何调用；`closeIfIdle` 唯一调用点在 `engine.js:174`（engine 内），`main.js:204` 的 `onRoundClosed` 永远收不到事件。另：候选识别 `artistOf` 只查 released（`waterfall/repository.js:134-140`），`admission.similarity` 得 `artist_not_found`，入流链在 candidate 阶段前置断裂。
- 改法：组合根真实构造并启动引擎，使「抓取轮关闭 → 相似结算驱动」链路可跑；候选识别按已准入公开读面（未发布＋已发布）判定，不再只看 released。
- 断言：抓取轮关闭真的触发结算（贴事件与状态变化）；候选为未发布作品时 `admission.similarity` 不再 `artist_not_found`。

### R2-B06（含 N-04）：`$similarity` 赋值晚于 `$mount`，页面订阅永不成
- 现场：`main.js:129` `$mount('#app')` 早于 `:131` `Vue.prototype.$similarity = ...`；唯一订阅点在 `WaterfallPage.vue:171` 的 `mounted()`（全仓第二订阅点 0 处）。真实浏览器下 `WaterfallPage.offApplied === undefined`，触发完成事件后 `/api/waterfall*` 请求增量为 0；零订阅者时 `applyToViewers` 空集返回 `true`，完成事实被直接提交（游标写入 `similarity_cursor_7=42`），视图从未刷新。
- 改法：把依赖注入放到挂载之前（或改为页面消费时才取），保证生产页面真的订阅到；`applyToViewers` 零订阅者时不得返回 `true` 提交完成事实。
- 断言：真实浏览器（或等价真实挂载路径）下 `offApplied` 存在；触发完成事件后确有刷新请求与位置语义（未换序保位／真换序重排两类各一条）。

## 纪律
一条一落盘；先写用例再改实现；报告每条只写「改法 / 删了什么 / 唯一权威落点 / 用例 / 红绿证据」；不通读全仓。

## 交付
`report.md` 追加「整改 r5」节；末尾实测 `node --test`、`>20000 B` 计数、四条校验器、`export-contract`、M5 三条 e2e，另加「真实 `main.js` 起进程的两个 GET 与 SSE」实测输出。
只写 `src/`、`tests/`、`report.md`。
