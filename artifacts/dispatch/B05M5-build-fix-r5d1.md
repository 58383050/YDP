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

# B05 M5 整改 r5d1（只做 `similarityRead` 这一条，禁止碰 engine）

## 硬约束（违反即整轮作废）
- **单轮最多读 6 个文件**；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改完一个文件立刻写盘，不许连续推演超过 10 分钟。
- 只写 `artifacts/B05/m5/build/report-r5d1.md`，不写共享 `report.md`。
- **不要做 `createEngine` 装配**（另有单）。

## 现状（已核实，不用再查）
- `src/server/main.js:314` 传了 `similarityRead: similarityDomain.read` 到 `services`。
- `src/server/http/routes.js:52` 解构了它，但全文只出现 1 次 → 死接线（一审 r4 的 N-02）。
- `src/server/waterfall/domain.js:15` **已经**接受 `similarityRead = null`，并把它传给 `view`（`:40`）与返回值 `domain.similarity`（`:44`）。
- `main.js` 构造顺序是 `waterfallDomain`(:225) 先、`similarityDomain`(:235) 后，所以想直接传值会撞 TDZ。
- `src/server/waterfall/view.js:22` 是 `similarity?.getLatestCompletedRound?.(artistId)`，即按对象用。

## 推荐改法（用这条，不要另想）
1. `src/server/waterfall/domain.js`：把 `similarityRead` 归一成取值函数再交给 view——
   ```js
   const similarityOf = typeof similarityRead === 'function' ? similarityRead : () => similarityRead;
   // createWaterfallView({ ..., similarity: similarityOf, ... })
   // return { ..., similarity: similarityOf }
   ```
2. `src/server/waterfall/view.js`：`:22` 前后改成先取值再判断（`const similarity = similarityOf?.() ?? null;`，之后用法不变）。
3. `src/server/main.js:225` 的 `createWaterfallDomain({...})` 里加 `similarityRead: () => similarityDomain.read`（箭头函数延迟求值，绕过 TDZ；`buildView` 在两者都构造后才调用）。
4. `src/server/main.js:314` 删掉顶层的 `similarityRead: similarityDomain.read`；`src/server/http/routes.js:52` 删掉对应解构。**读面从此只有一条路：domain.similarity。**

若你判断第 1—3 步会引入第二套事实或不可行，可以改用「彻底删除 similarityRead 这一路」的乙案，但必须在报告里说明为什么读面不再需要经过 domain。

## 判据（两条都要有）
1. `rg -n "similarityRead" src/` 每条命中都有真实使用点，`rg -n "similarityRead" src/server/http/routes.js` 必须 0 命中。
2. 真实进程级：起 `node src/server/main.js`（后台、用临时端口与环境变量，跑完杀进程），请求 `GET /api/waterfall/similarity/round?artistId=1` 与 `GET /api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0` 均返回 **200**（改前为 503 `similarity_unavailable`），并贴出实际状态码与 body 片段。脚本放 `artifacts/B05/m5/build/probe-r5d1.mjs`，可重复运行。

## 交付
`artifacts/B05/m5/build/report-r5d1.md`：选甲还是乙、逐文件改动（文件:行）、`rg` 前后、503→200 的实测输出、`node --test` 末四行。
只允许写：`src/server/main.js`、`src/server/http/routes.js`、`src/server/waterfall/domain.js`、`src/server/waterfall/view.js`、`artifacts/B05/m5/build/probe-r5d1.mjs`、`artifacts/B05/m5/build/report-r5d1.md`。
