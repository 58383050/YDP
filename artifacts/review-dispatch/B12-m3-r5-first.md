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
# 一审（增量）：B12 M3 r5 触发点复核

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-r5-first.md

允许写：`artifacts/B12/review/m3-r5-first.md`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。

## 范围

只判 F-02 第 4 轮（触发点重设计）是否闭合，兼核 W-01／W-02／W-03。已通项不重开。

- 你上一轮：`artifacts/B12/review/m3-r4-first.md`（`closed=0/1 fail=1 warn=4`）
- 本轮交付：`artifacts/B12/m3-r5.md`
- 代码：当前工作区未提交状态

## 必核

1. **装配不自调度**：装配链无 `setTimeout`／`queueMicrotask`／`setInterval` 起跑，不接收调度器参数；返回面只有 `run`。
2. **组合根唯一触发**：`main.js` 的启动链在 `qualifyPixivPorts` 之后调用一次 `run()`；无登录态分支同样在刷新链后调用一次；两分支互斥，不存在第二次触发。
3. **生产序真的会发请求**：用真实 `createPortPool()` 复刻组合根链（含 `observeExits` → `qualifyPixivPorts` → `run`），**不手工提前 `run`**，断言存在性请求 > 0、判 `absent`、未改名；核对用例是否真的跑的是生产触发面。
4. **回退要求**：`run()` 抛错只记录、不阻断后续 `dpy`／`similarity`；`main.js` 里 `.catch` 落点正确。
5. **W-01**：红态描述与用例实际失败原因一致（本轮红态是「测试仍按旧 API 调 `job.observeExits`」——请判断这是否算有效红态：若实现未变时该用例因测试自身写错而红，需说明它是否真能区分「实现缺失」与「测试写错」）。
6. **W-02**：`resolveWorkArtist` 的 `outcome` 字段确已移除，且没有调用方还读它。
7. **W-03**：`schedule` 无效参数零残留。
8. **联动**：`main.js` 19941 B 逼近上限，确认无重复装配、无死代码；`port-pool.js` 只读面未被二次改动；946／832 既有用例全绿。

## 命令

```text
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
node --test --test-reporter=spec tests/unit/b12/946-composition-ports.test.mjs
```

## 报告格式

首行 `# 一审（增量）：B12 M3 r5`；每条附 `文件:行`、命令、实际输出；末行：

```text
M3_R5_FIRST_END: closed=<n>/1 fail=<n> warn=<n>
```
