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

# B05 M5 整改 r6（一审 r5 的唯一阻断：文本级断言）

## 硬约束
- 单轮最多读 5 个文件；不列目录、不读 `artifacts/`、不读 `_intake/`。
- 每改一个文件立刻写盘。只写 `artifacts/B05/m5/build/report-r6.md`。
- 不新增 `extends`；不新增模块级可变状态；单文件 ≤20000 B。

## 一审 r5 判定（`artifacts/B05/review-m5/B05M5-build-first-r5.md` §3 N-01，阻断）
这三处断言读的是**源码文本**，一审用变异实验证明：把 `src/web/main.js:69` 的 `if (changed) selectionSubscribers();` 删掉、把 `WaterfallPage.vue` 的保位判定改成 `if (false && …)`，断言仍全绿。恒真断言没有失败可能，不得再当装配证据。

| 位置 | 现状 |
|---|---|
| `tests/unit/waterfall/689-similarity-read-face.test.js:38` | `assert.doesNotMatch(routes, /similarityRead/)` |
| 同上 `:41` | `assert.match(main, /similarityRead: \(\) => similarityDomain\.read/)` |
| 同上 `:43` | `assert.match(fixture, /similarityRead: createSimilarityRead\(/)` |
| `tests/unit/web/1068-selection-wiring.test.js:10,11,15,16,20,21` | 六条 `assert.match/doesNotMatch` 对 `main.js`／`WaterfallPage.vue` 源码 |

## 改法（按此执行，不要另择第三种）
### 一、`689-similarity-read-face.test.js`
保留 `:21-33` 那条行为断言（`domainOf(env, read).similarity === read` 与 `null`）。删除 `:35-44` 整段（含 `readFile` 导入与此用例）。**不要**换成另一种 `readFile` 断言。

### 二、`1068-selection-wiring.test.js` 改为会话层行为断言
文件里删掉两条 `readFile` 得到的 `main`／`page`，改为真实构造会话并驱动：
```js
import { createSimilaritySession } from '../../../src/web/waterfall/similarity-session.js';
```
用例 1（范围来自真实勾选，非空数组常量）：
- 用可变 `let ids = [1]` 作 `selectedArtists: () => ids`，注入可记录的 `fetchSince`／`fetchRound`／`storage`。
- 断言：`ids = [1,2]` 后触发一次完成事件，`fetchSince` 收到的范围是 `[1,2]`（不是 `[]`，也不是构造时的 `[1]`）。

用例 2（勾选变化后补取，且只在该画师范围内）：
- 断言范围外的 round 事件**不**触发 `fetchRound`；范围内事件触发且 `fetchRound` 恰一次。
- 这条替代原 `subscribeSelectionChanged` 文本断言——要验的是「范围变化真的影响补取」，不是「源码里有这个键」。

用例 3（页面按重排事实保位）：
- 单测层无法渲染 `.vue`，**移到 e2e**：新增 `tests/e2e/waterfall/1068-keep-position.spec.js`，用既有 e2e 夹具起真实页面，断言「完成事件带 `reordered` 且位置为 `top` 时，滚动位置保持（或按既有 `refreshPositionOf` 语义跳顶），非重排时不跳」。文件名必须带 `1068-` 前缀（seq 覆盖）。
- 该 e2e 不要求进 `node --test` gate；但必须在报告里贴一次真实运行输出（`node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/1068-keep-position.spec.js --reporter=line`）。

### 三、`src/server/main.js:190-196` 陈旧注释
两处仍写「本 M 未构造 engine」「engine 生产接线仍随 B05/B06 组合根落地」，与 `:290` 已装配 `createCrawlEngineWiring` 相反。删掉这两段，事实只留在 `:288-289` 一处（一审 N-02，非阻断但顺手清）。

## 判据（全部贴实测）
1. `rg -n "assert\.(match|doesNotMatch)\(" tests/ --glob "!*/e2e/**"` 的结果里**不再有**对 `src/` 源码文本的断言（对测试夹具自身文本的断言不算，但需在报告里逐条说明剩下每条断言的被断言对象是什么）。
2. `node --test` → fail 0；`tests` 数不低于 1171 − 删除的条数（在报告里给出删了几条、为何不算丢覆盖）。
3. seq 覆盖不下降：`node tools/export-contract.mjs` 输出 `seq=28/30`，`1068` 与 `689` 仍在 `seqTests` 里。
4. 变异反证（必须做，自证断言有失败可能）：把 `similarity-session.js` 的 `applyToViewers` 零订阅守卫临时注释掉，新用例 1／2 必须变红；恢复后变绿。贴两次运行输出。

## 交付
`artifacts/B05/m5/build/report-r6.md`：逐文件改动（文件:行）／删了几条断言、替换成什么／四条判据实测／变异反证两次输出／五项自证。
只允许写：`tests/unit/waterfall/689-similarity-read-face.test.js`、`tests/unit/web/1068-selection-wiring.test.js`、`tests/e2e/waterfall/1068-keep-position.spec.js`、`src/server/main.js`、`artifacts/B05/m5/build/report-r6.md`。
