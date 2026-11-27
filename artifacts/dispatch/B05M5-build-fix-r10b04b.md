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

# B05 M5 整改 r10-b04b（重排旗标漏实际浏览模式；b04 会话因输出超限作废，重派）

## 缺陷（二审全量 r3 阻断 4，已实测）
`src/server/similarity/runner.js:70-81` 的 `reorderedBy` 两次调用 `orderOf({ artistIds, clustersOf })`，**没传 `strict`**，因此落到 `src/server/waterfall/order.js:17` 的 `strict = null` 默认值（未筛选全序）；而浏览视图 `src/server/waterfall/view.js:40` 是带真实 `strict` 的。
二审真排序 + 真 SQLite 轮提交反证：严格模式下视图序列 `[2]→[2]`（可见序根本没变），完成事件仍发 `reordered: true`。@B08 只消费这个布尔，无法纠正误报——违反 GM-320「没有重排则只提示完成、不误报」。

## 上一轮失败原因（供你避开，不是给你发挥空间）
上一张同名单在「能不能改组合根接线」上反复权衡，连续 20 分钟零落盘，最终 `max_output_tokens`（1.6M）中断。本单已把接线点放开（见「可写文件」）。**不要写长篇权衡**：先落用例、再改码，每 2 轮内必须有一次写盘。

## 可写文件（其余只读）
- `src/server/similarity/runner.js`
- `src/server/waterfall/order.js`（只允许：把 `strict` 缺省值改为与视图同源）
- `src/server/wiring/similarity.js`（只在必须新增注入时才动，且只加这一个注入）
- `tests/unit/similarity/688-order-change.test.js`、`tests/unit/similarity/689-reordered-strict.test.js`（可新建）
- `artifacts/B05/m5/build/report-r10-b04b.md`
不得改 `src/server/main.js`、`src/server/waterfall/view.js`、`src/server/waterfall/snapshot.js`、`src/web/*`、`src/server/waterfall/repository.js`。

## 改法要求（先做这一步判断，再动手）
1. 先读 `order.js`、`view.js`、`src/server/waterfall/prefs.js`（含 `WATERFALL_STRICT`）三处，回答一个问题：**浏览视图那一份 `strict` 的唯一持久来源是什么**。
2. 按结论选一条，并在报告里写清选了哪条、依据是什么：
   - 若视图的 `strict` 与偏好同源（`prefs.get(WATERFALL_STRICT)`）→ 在 `order.js` 把缺省值改成读该偏好，`runner` 不必改入参；`view.js` 的显式传参保持不变。
   - 若实测两者会不一致 → 改为把「当前浏览文档的 strict」作为只读访问器注入 runner，注入点只允许 `wiring/similarity.js` 一处。
3. 判定口径不变：只有**可见序**变化才 `reordered = true`；仅隐藏序变化必须 `false`。判定仍只有 `reorderedBy` 一处，不得新增第二个排序入口。

## 交付顺序（固定，先红后绿）
1. 写用例（红），放 `tests/unit/similarity/689-reordered-strict.test.js`：
   - 严格模式下两张被严格规则排除的作品交换相对位置、可见序列不变 → 断言 `reordered === false`；
   - 可见序真变化 → `true`。
   先跑出红，立即写盘报告的第一节。
2. 改实现到绿；再补一条变异红。

## 判据
- 两条用例红态与绿态实际输出（贴 `actual/expected`）；
- 变异红：把 `strict` 传参/缺省改回 `null` → 严格模式用例必须红；
- `node --test` 末四行 fail 0（全量）；
- `rg -n "orderOf\(" src/server/similarity/runner.js` 逐处说明入参。

## 交付
`artifacts/B05/m5/build/report-r10-b04b.md`：第 1 步的结论（strict 唯一来源）／改法／红态／绿态／变异红／`node --test` 末四行／五项自证（逐条回答 2—5 项，第 3 项说明判定仍只有一处）。
