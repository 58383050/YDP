# B05 M5 整改 r9b — `reordered` 只进通知载荷（二审 r2 阻断 2）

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

---

## 1. 改前

`src/web/waterfall/similarity-session.js`（r9 后）：

```
119: const detail = { artistId, roundId, reordered: fact.reordered === true, completedSeq: fact.completedSeq };
 39: ok = (await cb(detail)) === true;     // 视图回调收到整份 detail（含 reordered）
100: notify?.(detail);                      // 通知回调收到同一 detail
```

同一个 `detail` 对象既喂视图回调又喂通知回调，视图侧因此可读到 `reordered`，足以长出「按重排决定保位」的第二套分支，与 GM-319（整轮完成一律回顶）冲突。`tests/unit/waterfall/689-reorder-fact.test.js:26,33` 更把「视图收到 `reordered` 两态」固化成断言，等于把违规语义写进用例。

## 2. 改后

`src/web/waterfall/similarity-session.js`：

```
36: async function applyToViewers() {          // 不再收 detail
41: ok = (await cb()) === true;                // 订阅者无参调用：只作「该回顶了」信号
75: const ok = await applyToViewers();          // replayPending 的 view 相位
122: const applied = await applyToViewers();    // consumeCompletion
121: const detail = { artistId, roundId, reordered: ..., completedSeq: ... };  // 仍构造，只给 notify / 游标 / 清槽
102: notify?.(detail);                          // 通知载荷保留 reordered（GM-320 文案）
```

`commitConsumption` 对 `pendingCompletions`／`pendingRefresh` 的处理按 `detail.roundId` 原样保留，未改。内部应用后无需旗标的路径（`replayPending` 的 `view` 相位）本来就只读 `item.detail` 的 `roundId`/`completedSeq`，不向视图侧转发。

文件头注释同步收窄：视图只收「整轮完成」信号、`reordered` 只进通知载荷；`applyToViewers` 上方补一行「订阅者一律无参调用」的职责说明（`similarity-session.js:5-6`、`:32-33`）。

## 3. 用例改动清单

| 文件 | 改动 |
|---|---|
| `tests/unit/waterfall/689-reorder-fact.test.js` | 重写。删「视图收到 `reordered` 两态」断言；新增 ① 视图回调收到零个参数（`(...args) => { viewArgs.push(args); return true; }` → `viewArgs[0].length === 0`，`:26-30`）；② 通知载荷 `detail.reordered` 在事实 `true`／`false`／缺省时分别为 `true`／`false`／`false`（`:32-43`）。辅助 `runFor` 同时收集 `viewArgs` 与 `notified`，一次跑完两条断言。 |
| `tests/integration/similarity/689-http-sse-contract.test.js` | 同步两处视图订阅者：`(detail) => applied.push(detail)` → `() => { appliedCount += 1; return true; }`，断言由「视图收到 roundId」改为「恰被调用一次」（`:149-155`、`:192-198`）。原断言读 `detail.roundId` 在无参回调下会 `TypeError`，不改即 `node --test` 不可能 0 fail。 |
| `tests/unit/web/1068-selection-wiring.test.js` | 未改。其 `subscribeApplied(() => true)`（`:51`、`:97`）本就无参，无需同步。 |

其余 `subscribeApplied` 调用点（`688-session-scope`、`similarity-session`、`1041-*`、`689-round-reorder`）全部已无参或只忽略参数，`node --test` 全量 0 fail 已证。

## 4. `rg` 结果（判据 2、3）

```
$ rg -n "cb\(detail\)" src/
（无输出，exit=1）

$ rg -n "reordered" src/web
src/web\waterfall\similarity-session.js:6:// `reordered` 只进通知载荷，供 GM-320 文案；不得向视图传旗标，避免视图再长出按重排决定保位的分支。
src/web\waterfall\similarity-session.js:121:    const detail = { artistId, roundId, reordered: fact.reordered === true, completedSeq: fact.completedSeq };
src/web\waterfall\WaterfallPage.vue:285:    // reordered 只决定完成通知文案（GM-320），不参与滚动判定——完成即回顶，与是否重排无关。
```

逐行归属：`:6`＝注释；`:121`＝通知载荷构造（`detail` 只进 `notify`／游标／清槽）；`WaterfallPage.vue:285`＝注释。无「视图／滚动／保位」相关用法。

## 5. 变异反证（判据 4，仓外副本）

副本路径 `D:\tmp\r9b-mutant-29bb4976`（`src/web/waterfall/{similarity-session,similarity-model,similarity-api}.js` + `tests/unit/waterfall/689-reorder-fact.test.js`）。

变异：把 `applyToViewers()` 改回 `applyToViewers(detail)`、`cb()` 改回 `cb(detail)`、三处调用点同步传 `detail`／`item.detail`（`similarity-session.js:41` 命中 `cb(detail)`），并在视图回调里读 `args[0]?.reordered`。

```
✖ 689 视图回调收到零个参数（重排旗标不下发视图） (2.9987ms)
✔ 689 通知载荷 reordered 随事实：true/false/缺省→false (0.441ms)
ℹ tests 2
ℹ pass 1
ℹ fail 1

test at ..\..\..\tmp\r9b-mutant-29bb4976\tests\unit\waterfall\689-reorder-fact.test.js:27:1
✖ 689 视图回调收到零个参数（重排旗标不下发视图）
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  1 !== 0
      at TestContext.<anonymous> (file:///D:/tmp/r9b-mutant-29bb4976/tests/unit/waterfall/689-reorder-fact.test.js:30:10)
```

红行即 `assert.equal(viewArgs[0].length, 0)`（实得 1），证明「视图零参数」断言确实能拦住旗标回流视图。

## 6. `node --test` 末四行（判据 1）

```
ℹ pass 1168
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

（`tests 1169`、`duration_ms 27317.28`；1 skip 为既有 skip，非本批引入。）

单文件体积：本批三件 `similarity-session.js 10934 B`、`689-reorder-fact.test.js 1644 B`、`689-http-sse-contract.test.js 9037 B`，均 ≤ 20000 B。

**观察（不属本单，未处置）**：本轮 `src,tests` 超 20 KB 计数为 3——`src/server/pinyin-table.json 266981 B`、`src/server/tag-cn.json 388749 B`（数据表，非 `.js/.mjs/...` 钩子覆盖面）、以及 `src/web/waterfall/WaterfallPage.vue 20119 B`（mtime 2026-11-21 07:18:47，超出本单写权限，未改动）。该 `.vue` 已越 20000 B 钩子线，属并行在途文件的独立问题，需另案按功能边界拆分；本单未触碰、不计入本单 gate 结论。

## 7. 五项自证

1. **功能完整**：seq 689 的两条义务（GM-319 整轮完成一律回顶、GM-320 重排只影响文案）各有用例证据——`689 视图回调收到零个参数`（`tests/unit/waterfall/689-reorder-fact.test.js:26`）、`689 通知载荷 reordered 随事实`（`:32`），加 `node --test` 1168 pass / 0 fail 与集成用例 `689-http-sse-contract.test.js:155,198`。本轮未新增 seq，无覆盖丢失。
2. **模块化**：未改依赖方向（`similarity-session.js` 仍只 import `similarity-model.js`、`similarity-api.js`）；视图侧接口由「收 detail」收窄为「无参」——这是删除实现细节泄漏、而非新增耦合。`applyToViewers` 单一职责不变（只负责逐个订阅者按 Promise 结果判整体应用与否）。无 `extends`。状态持有者集合未变（`cursors`/`consumedRounds`/`pendingCompletions`/`pendingRefresh`/`refreshRetryTimers`/`flushChain`/`appliedSubscribers`/`started` 全在本模块闭包内，未新增模块级可变状态）。三文件均 ≤ 20 KB。
3. **禁止补丁套补丁**：改的是唯一权威实现（`applyToViewers` 的调用面），未加旁路或兼容层；`reordered` 的表示仍只有一处（`detail`），只是不再跨接口外泄。
4. **禁止给不存在的东西加判定**：`applyToViewers` 去掉未使用的 `detail` 形参（原实现内部并不读它，只转发），是删无用参数而非加判定；未新增公开面、未加防御分支。
5. **留下修改空间**：接口收窄后，视图侧要新增任何「完成时行为」都在无参回调内做，不可能再按旗标分叉；旗标只在 `detail` 一处表示，文案消费方唯一。
