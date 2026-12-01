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
# 任务：B12 M2 整改 r6（832 生产重试路径 + 三条可删面）

BATCH=B12
SEQ=832,945
MUTATE=src/server/library/renamer.js,src/server/http/routes.js,src/server/download/domain.js,src/web/artist-panel/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r6.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。

## 1. 判据来源

> `artifacts/B12/review/m2-r5-first.md` 末行 `M2_R5_FIRST_END: closed=3/4 fail=1 warn=8`。884／907／945 功能闭合；832 未闭合。

## 2. 必须闭合：832 · F-01 生产重试破坏库／盘一致

> 一审复现（`%TEMP%\b12-r5-retry-prod.mjs`，不传 `schedule`）：批事务回滚后 `pendingRename` 仍持有已回滚名称序推出的 `standardName`，`setTimeout(0)` 的后台重试把目录搬成新名 → `AFTER_RETRY {"secondName":"other-old","secondFolder":"free-target","dirs":["free-target","旧名"],"oldExists":false,"newExists":true}`。三者不一致。
>
> 根因位置：`src/server/library/renamer.js:150-156`（catch 里武装 pendingRename）与 `:190-211`（retry 只搬目录、不重算也不写回 `currentName`）；`src/server/http/routes.js:97-111` 的批事务与它耦合。

要求（二选一，须在报告里说明为何选这条）：

- **A**：批内改名走不武装重试的路径——`applyNameOrderRenames` 内的单画师改名失败即整体回滚，不产生 `pendingRename`；
- **B**：批事务回滚时显式取消或重写该待重试任务，且 `retryPendingRename` 只处理与库当前名一致的任务。

无论选哪条，必须新增一条**生产调度**反例（不注入 `schedule`，等默认 `setTimeout`）：批内第二个画师旧目录缺失 → 失败后立即重建旧目录 → 等待 ≥100 ms → 断言 `currentName`、`artist_folder.rel_path`、磁盘目录三者一致，且不存在「库旧名 / 盘新名」。

补充：现有 `832-missing-source.test.mjs` 与 `832-name-order-atomic.test.mjs` 注入 `schedule: () => {}` 掩盖了这条路径，新用例不得再用空调度。

## 3. 必须处理的可删面（最高要求 4）

- **W-03**：`src/web/artist-panel/SourceManagerModal.vue:137-138` 的 `account.health === undefined ||` 分支在生产不可达（`query.js:41-52` 恒附 health，`http/routes.js:219` 恒传 repo），且与后端「只认 disabled」不同源。删该分支，使前后端同源；`tests/unit/b12/945-ui-review-entry.test.mjs:28` 的夹具补 `health: { state: 'disabled' }`（或按 archived+disabled 语义改写断言）。
- **W-05**：`src/server/library/renamer.js:164` 的 `oldNames = …` 默认参数与 `commitRenames` 的 `renamed` 返回值均无调用方——删除，参数由唯一调用方必传。
- **W-06**：`src/server/download/domain.js:30,141-145` 的 `transfer` 覆盖与 `stop()` 只有测试调用。给出结论：保留则说明它承担的真实生命周期职责（不是「测试方便」），移除则把探针改成不依赖该面；两者都必须在报告里写理由。

## 4. 报告纪律

- 上一轮 r5 报告称探针「原样复制」，实际 `907-restart-force.test.mjs` 已被改动（一审 W-02）；本轮报告凡引用探针必须先贴当前 SHA-256 并说明与 r4 原件的差异，不得再写「原样」。
- W-01（探针标题与场景不符）一并修正标题，用例内容不动。
- W-08（崩溃窗口）无用例覆盖，属未证实风险：本轮不要求实现，但若改了批内路径需在报告里说明该窗口是否变化。

## 5. 技术出口

1. 新反例用例（生产调度）红转绿，贴红态与绿态末行；
2. `tests/unit/b12/**`、`tests/integration/b12/**` 全跑 `fail 0`；
3. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap`（输出落 `D:/tmp/b12-r6-full.tap`，只读末 12 行；长命令显式给足 timeout，不得反复轮询同一命令）；
4. `npm run build` exit 0；12 后缀 `>20000 B` 计数 0；四校验器 PASS；
5. `node tools/export-contract.mjs --seqs 832,945 --out D:/tmp/b12-r6-contract.json` → `missing=0`。

## 6. 交付

`artifacts/B12/m2-build-fix-r6.md`：逐节写完再写下一节（F-01 一节、W-03／W-05／W-06 各一节、报告纪律一节），末行 `seq=<n>/2 gate=<PASS|FAIL>`；末尾逐条表态未违反最高要求第 2—5 项。
