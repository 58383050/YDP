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

# B05 M5 整改 r9a（普通刷新丢锚点：二审 r2 阻断 1）

## 缺陷（二审 r2 §3 第 1 条，已实测）
`src/web/waterfall/WaterfallPage.vue:303` 的普通刷新 body 只有 `{ strict, viewId }`，没传 `anchorWorkId`。服务端 `src/server/waterfall/routes.js` 的 `/api/waterfall/refresh` 早就接受 `anchorWorkId` 并交给 `buildView`。
后果：内容变化且候选跨页时，刷新后回到第 1 页，当前正在看的作品不在页面上。
二审实测：滚到 600 时看作品 8 → 发布 40 个时间更早的同画师作品 → 经真实名单保存回执触发普通刷新 → 返回 `page=1 / anchor=null / responseContainsWork=false`、`scrollY=600`，作品 8 已不存在；补 `anchorWorkId:8` 的对照立即返回 `page=2` 且含作品 8。
`1068-keep-position.spec.js` 之所以绿，是因为它让内容不变，只证明了「像素没动」。

## 硬约束
- 单轮最多读 5 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。只写 `artifacts/B05/m5/build/report-r9a.md`。

## 改法
1. 在 `WaterfallPage.vue` 增加「视口锚点」取值：遍历渲染出的卡片元素（`[data-work-id]`），取**第一个可见**（`getBoundingClientRect().top >= -8` 之类的小容差，或 `bottom > 0` 中最近的）的 `work-id`；取不到（空页）返回 `null`。写成组件内的一个方法，一句话能说清：**它只回答「当前视口顶部是哪个作品」**。
2. `refreshView` 的 body 补 `anchorWorkId`：
   ```js
   body: JSON.stringify({ strict: this.wf.strict || null, viewId: this.wf.viewId, anchorWorkId: this.visibleAnchorWorkId() }),
   ```
   `null` 时服务端按原行为（不要传 `undefined`，避免 JSON 丢键与 `null` 语义混淆——两者服务端等价，但只保留一种写法）。
3. 不改 `applySimilarityCompletion`：完成事实仍是一律回顶（688 所测分支）。

## 证据（必须真跑，不接受只改代码）
改 `tests/e2e/waterfall/1068-keep-position.spec.js`，把「内容不变」的假绿换成真实跨页场景：
- 种子：当前页有足够卡片（保持既有 `scrollHeight >= 1500` 前置）；
- 滚到中部，记录当前可见作品 `W`（从 DOM 取 `[data-work-id]` 且可见的第一个）；
- 通过既有接口发布 **40 个时间更早**的同画师作品（走真实写入路径，不要直接改前端状态）；
- 触发一次普通刷新（`POST /api/waterfall/refresh`，走真实回执链）；
- 断言：刷新后页面**仍含** `W`，且 `scrollY` 与刷新前同量级（不要断言精确像素，断言「`W` 仍在可见区域或页面内」即可）。

**变异反证**（仓外副本）：把 `anchorWorkId` 从 body 里删掉 → 该 spec 必须变红（红在「刷新后不含 W」）。

## 判据
1. `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` 两个 spec 都 `ok`（先 `vite build`，脚本已含）。
2. 变异红：删 `anchorWorkId` → `not ok`，贴红行。
3. `node --test` → fail 0。
4. `rg -n "anchorWorkId" src/web/waterfall/WaterfallPage.vue` 至少 1 处、且在同一处同时出现 `viewId` 与 `strict`。

## 交付
`artifacts/B05/m5/build/report-r9a.md`：改法／`visibleAnchorWorkId` 取法一句／e2e 绿输出／变异红输出／`node --test` 末四行／五项自证。
只允许写：`src/web/waterfall/WaterfallPage.vue`、`tests/e2e/waterfall/1068-keep-position.spec.js`、`artifacts/B05/m5/build/report-r9a.md`。
