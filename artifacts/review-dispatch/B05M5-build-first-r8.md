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

# B05 M5 施工 · 一审增量 r8

## 审核范围与产物
- **允许写**：`artifacts/B05/review-m5/B05M5-build-first-r8.md`（唯一交付物）。产品仓只读、不提交；变异实验只在仓外副本做。
- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r7.md`（`FAIL 2`：N-01a／N-02，附 N-01b）与本轮整改 `artifacts/B05/m5/build/report-r7a.md`、`report-r7b.md`。
- 本轮改动：`WaterfallPage.vue` 完成即回顶、删除 `refreshPositionOf`、两个 e2e 重做；新增 `src/web/shell/stream-wiring.js`＋`tests/unit/web/1041-stream-wiring.test.js`。

## 必判三条（都要自己跑，不抄报告）
1. **N-02（GM-319 语义）**：`applySimilarityCompletion` 现在是否「整轮完成即回顶」，与 `DOMAIN_LOCKED.json` RUN-02「仅相关整轮相似度真正结束后……不保护观看/滚动位置」及 GM-319「整轮真正完成时……明确不保持当前滚动/观看锚点」一致。必须自己跑 `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`，确认两个 spec 都 `ok`，且 `reordered=false` 与 `true` 两态都回顶。
2. **N-01a（装配链覆盖）**：
   - 仓外副本删 `src/web/shell/stream-wiring.js` 里 `'waterfall-changed'` 的值（改成 `() => {}`），`node --test` 必须变红；
   - 仓外副本删 `WaterfallPage.vue:288` 左右的 `window.scrollTo(0, 0)`，两个 e2e 必须变红；
   - 若任一处仍全绿，如实判未关闭。
3. **N-01b**：`tests/unit/web/1068-selection-wiring.test.js` 头部注释所指文件是否都存在（`1068-keep-position.test.js` 应已删）。

## 必查两项
- **原件口径**：`reordered` 是否只用于通知（GM-320），不再参与滚动判定；若代码里还有第二处用 `reordered` 决定滚动，记为第二套表示。
- **gate**：`node --test` 末四行、超 20000 B 计数、四校验器末行、`node tools/export-contract.mjs` 的 `seq=` 行（应仍 `28/30`）。

## 输出格式（严格）
```
## §1 结论
B05M5_BUILD_REVIEW: PASS <n>  或  B05M5_BUILD_REVIEW: FAIL <n>

## §2 三条逐条关闭表
## §3 新问题
## §4 gate 实测
## §5 观察项
```
`PASS` 必须三条全关闭且无新增阻断。
