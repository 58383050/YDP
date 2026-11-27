# R35T-C 极窄整改：删除两个无生产读者的导出

## 判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）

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

## 删了什么

| 文件 | 删除项 | 依据 |
|---|---|---|
| `src/web/waterfall/similarity-model.js` | `similarityRoundUrl`、`similarityRoundsUrl` 两个导出定义（原 L3—L14） | 生产零调用，唯一读者是该单元用例（第 4 项：无调用方的公开面） |
| `tests/unit/waterfall/similarity-model.test.js` | `import` 中的两个名字；用例 `similarityRoundUrl / similarityRoundsUrl 拼装查询` | 该用例只为这两个名字存在 |

保留：`similarityCursorKey`、`readSimilarityCursor`、`writeSimilarityCursor`、`isInScope`、`selectedArtistIdsOf`，以及用例文件中「游标只增不减」「isInScope：范围判据唯一实现」「752 dpyAnchor 提取锚点作品」三条断言。

## 路由字符串现在剩几处

改动前：`similarity-model.js` 拼一遍（`URLSearchParams`）、`similarity-api.js` 再拼一遍（模板串），同一路由事实两处表示。

改动后（`rg -n "api/waterfall/similarity/round" src/web`）：

```
src/web\waterfall\similarity-api.js:5:  ... /api/waterfall/similarity/round?artistId=...
src/web\waterfall\similarity-api.js:12:  ... /api/waterfall/similarity/rounds?artistId=...
```

共 2 处，每个路由各 1 处，均落在唯一 HTTP 出口 `similarity-api.js`。`similarity-model.js` 内已无路由字符串。

## 红态（删定义、未改用例时）

```
$ node --test tests/unit/waterfall/similarity-model.test.js
file:///D:/program%20files/tools/codeg-YDP/tests/unit/waterfall/similarity-model.test.js:5
  similarityRoundUrl,
  ^^^^^^^^^^^^^^^^^^
SyntaxError: The requested module '../../../src/web/waterfall/similarity-model.js' does not provide an export named 'similarityRoundUrl'
    at #asyncInstantiate (node:internal/modules/esm/module_job:455:21)
    at async ModuleJob.run (node:internal/modules/esm/module_job:553:12)
    at async node:internal/modules/esm/loader:647:26
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:101:5)

Node.js v24.21.0
✖ tests\unit\waterfall\similarity-model.test.js (517.6387ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 541.0809

✖ failing tests:

test at tests\unit\waterfall\similarity-model.test.js:1:1
✖ tests\unit\waterfall\similarity-model.test.js (517.6387ms)
  'test failed'
```

## 绿态

单文件：

```
$ node --test tests/unit/waterfall/similarity-model.test.js
✔ 游标只增不减 (3.4708ms)
✔ isInScope：范围判据唯一实现 (0.4672ms)
✔ 752 dpyAnchor 提取锚点作品 (1.8076ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 582.7439
```

三个相关目录（`node --test "tests/unit/waterfall/**/*.test.js" "tests/integration/similarity/**/*.test.js" "tests/unit/web/**/*.test.js"`，末尾摘要）：

```
✔ 462 重显/重进入回首位判定：enter 恒真、reveal 只在反转时真、普通渲染恒假 (0.2683ms)
ℹ tests 223
ℹ suites 0
ℹ pass 223
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4143.0143
```

注：直接把目录名作为参数传给 `node --test`（`node --test tests/unit/waterfall ...`）在 Node 24 下会被当作文件路径，报 `test failed`（非用例失败）；上列结果使用 glob 精确限定同一批目录。

## 残留引用与字节数

`rg -n "similarityRoundUrl|similarityRoundsUrl" src tests` → 无输出（0 命中）。

| 文件 | 字节数 |
|---|---|
| `src/web/waterfall/similarity-api.js` | 1075 |
| `src/web/waterfall/similarity-model.js` | 1298（原 1862，−564） |
| `tests/unit/waterfall/similarity-model.test.js` | 1458 |

均远低于 20000 B。

## 五项自证

1. 功能完整：本次为删除无读者导出，不涉及 seq 义务段变更；生产行为由 223 条相关用例覆盖且 0 fail（HTTP/补取/选择接线未动）。
2. 模块化：路由拼装收敛为 `similarity-api.js` 单一出口，`similarity-model.js` 只留游标与范围纯函数；无新增依赖、无 `extends`、无模块级可变状态。
3. 禁止补丁套补丁：直接删除定义与对应断言，未保留兼容别名或旁路。
4. 禁止给不存在的东西加判定：删除的正是无调用方的公开面；未新增任何校验或回退分支。
5. 修改空间：同一路由事实由两处降为一处，删除面独立、不影响其余导出。
