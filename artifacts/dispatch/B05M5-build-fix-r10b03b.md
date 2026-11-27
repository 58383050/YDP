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

# B05 M5 整改 r10-b03b（承接 r10-b03：`artistOf` 仍直查抓取域内部表）

## 背景
r10-b03 已把 `admittedPagesOf` 的抓取读面收敛到 `crawlRepo.latestTaskRoundForArtist` + `gates.pendingSet`。但同一文件里 `src/server/waterfall/repository.js:145-148` 的 `artistOf` 仍是直查：

```js
const row = one('SELECT artist_id FROM crawl_work WHERE work_id = ? ORDER BY id LIMIT 1', workId);
```

这是**同一类**违规（消费方直接读写对方域的表字段，最高要求 2「依赖接口不依赖实现」／第 3 项「同一规则一个权威实现」）。二审全量 r3 正是按这条判过 `admittedPagesOf`，本处若留着，下一轮会以同一条判据再判。

## 硬约束
- 单轮最多读 6 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。**只写** `src/server/crawl/artist-round-repository.js`、`src/server/waterfall/repository.js`、`tests/integration/waterfall/683-artist-of-crawl-work.test.js`、`artifacts/B05/m5/build/report-r10-b03b.md`。
- 不得改 `src/server/main.js`、`src/server/similarity/*`、`src/server/wiring/similarity.js`、`src/server/waterfall/order.js`、`src/server/waterfall/view.js`（并行单在改）。

## 改法要求
1. 在抓取域**导出面**上提供「作品所属画师」查询（`createArtistRoundRepository` 已有 `one`／`all`，加一个同型函数即可），语义与现状一致：同一作品跨轮多行同画师，取最早一行（id 序＝登记序），不限发布状态。
2. `waterfall/repository.js` 的 `artistOf` 改为调用该导出函数；**不得**保留 SQL 作为备用分支，也不得在瀑布流层再写一次「取最早一行」的排序。
3. 该函数只允许有真实调用方（`artistOf`），不新增公开面别名。

## 交付顺序（固定）
1. 先确认既有用例 `tests/integration/waterfall/683-artist-of-crawl-work.test.js` 覆盖的语义（候选阶段作品可识别、跨轮同画师），改动前先跑一遍记下基线。
2. 改实现到绿（若该用例依赖 SQL 层细节，允许改断言形式但必须保住同三条语义：候选可识别、跨轮同画师、未发布不报错）。

## 判据
- `node --test` 末四行 fail 0（全量）；
- `tests/integration/waterfall/683-artist-of-crawl-work.test.js` 绿，贴实际输出；
- 变异红：把 `artistOf` 改成返回 `null` → 该用例必须红，贴红行；
- `rg -n "crawl_work" src/server/waterfall/` 只剩注释（0 条查询），逐条解释。

## 交付
`artifacts/B05/m5/build/report-r10-b03b.md`：现状行号／新增导出签名／改法／绿态／变异红／`rg` 结果／五项自证（逐条回答 2—5 项）。
