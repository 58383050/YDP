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

# B05 M5 整改 r7a（GM-319 语义纠正：整轮完成一律回顶）

## 为什么改（一审 r7 §3 N-02 判阻断，依据是原件不是方案）
`DOMAIN_LOCKED.json` **RUN-02** 原文：
> 仅相关整轮相似度**真正结束后**，统一全流重排且**不保护观看/滚动位置**；若确实重排与检索完成合并为一条通知，否则仅完成通知；普通非该事件后台更新仍保位。

`GM_F06.json` **GM-319** 原文：
> 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片；**整轮真正完成时**按相似簇和既定排序对整个画师瀑布流统一重排，**明确不保持当前滚动/观看锚点**；确实重排才提示已重排……

即：**回顶的条件是「整轮完成」，不是「reordered 为真」**。`reordered` 只决定通知文案（GM-320），不决定滚动。当前 `refreshPositionOf` 的 `reordered === true ? 'top' : 'keep'` 与原件相反，把「完成但未重排」错判成保位。

## 硬约束
- 单轮最多读 5 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。只写 `artifacts/B05/m5/build/report-r7a.md`。

## 改法
1. `src/web/waterfall/WaterfallPage.vue` 的 `applySimilarityCompletion`（约 `:286-290`）：
   ```js
   async applySimilarityCompletion(detail) {
     const applied = await this.refreshView();
     if (applied) window.scrollTo(0, 0);   // GM-319：整轮完成一律不保位
     return applied;
   }
   ```
   形参 `detail` 若因此无用途，删掉形参并同步调用方（`:171` 的 `(detail) => this.applySimilarityCompletion(detail)`）；不要留未用形参。
2. `src/web/waterfall/waterfall-model.js`：**删除** `refreshPositionOf` 及其上方那段与原件相反的注释（`:30-35`）。它已无消费者。
3. 删除 `tests/unit/web/1068-keep-position.test.js`（测的就是被删函数）。
4. 删除 `tests/unit/waterfall/688-refresh-position.test.js`（同上；688 的位置义务改由 e2e 承担，见第 5 条）。
5. **e2e 重做**（这是本单的核心证据）：
   - 新建 `tests/e2e/waterfall/688-completion-rescroll.spec.js`：视口 1280×800；等 `document.documentElement.scrollHeight >= 1500`；`scrollTo(0,600)`；推一次 **reordered=false** 的 `similarity-complete` → 断言 `scrollY === 0`；再滚到 600，推一次 **reordered=true** 的完成事实 → 断言 `scrollY === 0`。两段都要，证明 reordered 不影响回顶。
   - 改 `tests/e2e/waterfall/1068-keep-position.spec.js`：删掉「非重排完成保位 600」那段（错误语义），保留/新增「**普通后台更新保位**」：不推任何 `similarity-complete`，只走一次普通 `POST /api/waterfall/refresh`（或触发一次非完成类刷新），断言 `scrollY` 仍 `600`。
6. `tests/unit/web/1068-selection-wiring.test.js` 文件头注释里对 `1068-keep-position.test.js` 的引用删掉（该文件已删），改为指向两个 e2e。

## 判据
1. 两个 spec 都跑绿：`powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`（先改脚本让它跑这两个 spec），贴 `ok=/not ok=` 与两行 `ok N`。
2. 变异反证（仓外副本）：删掉 `if (applied) window.scrollTo(0, 0);` → 两个 spec 都必须变红，贴红行。
3. `node --test` → fail 0；`node tools/export-contract.mjs` 的 `seq=` 行仍 `28/30`（688 由 e2e 文件名承担，1068 由 e2e＋单测承担）。
4. `rg -n "refreshPositionOf" src/ tests/` → 0 命中。

## 交付
`artifacts/B05/m5/build/report-r7a.md`：改前改后各一段代码／两个 spec 的绿输出／变异红输出／`node --test` 末四行／`seq=` 行／五项自证。
只允许写：`src/web/waterfall/WaterfallPage.vue`、`src/web/waterfall/waterfall-model.js`、`tests/e2e/waterfall/688-completion-rescroll.spec.js`、`tests/e2e/waterfall/1068-keep-position.spec.js`、`tests/unit/web/1068-selection-wiring.test.js`、`artifacts/B05/m5/build/run-e2e-1068.ps1`、`artifacts/B05/m5/build/report-r7a.md`；删除两个 unit 测试文件。
