# R35T-D1 极窄整改：两个前端用例文件的通知期望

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

## 权威依据

- `artifacts/B05/m5-plan.md:689`：核证返回 `status==='completed'` 且动作时范围判据仍真 ⇒ 调唯一
  `consumeCompletion`：**先调 `notify({artistId,roundId,reordered,completedSeq})`（唯一提示事实；
  离页也执行）**，再向已挂载页发 `applied`；`ok=false` 只把 `{roundId, attempts:0, phase:'view'}`
  追加到 `pendingRefresh[artistId]`。同句：**无挂载页/刷新失败/未提交不回滚完成事实与 notify**。
- `artifacts/B05/m5-plan.md:692④`：无挂载订阅者时定时器暂停、列表保留，下次 mount 的 flush
  先调 `replayPending`。
- 退避间隔（`5000ms×2^attempts`，上限 60000）见 `m5-plan.md:689` 末段与 `:692④`。

## 逐条改动

### ① `tests/unit/web/1068-selection-wiring.test.js:58`（原行号）

| 项 | 内容 |
|---|---|
| 文件:行（改后） | `tests/unit/web/1068-selection-wiring.test.js:60` |
| 原断言 | `assert.deepEqual(notified, [], '未接视图时不发完成通知');` |
| 新断言 | `assert.deepEqual(notified.map((detail) => detail.roundId), [10], '未接视图也交付该轮通知，且恰一次');` |
| 依据 | `:689`「先调 notify…离页也执行」；`:692④` 视图槽保留待重放 |
| 同时补的两条视图侧断言 | `:61` `assert.equal(applied, 0, '视图未应用：应用次数为 0')`；`:71` `assert.equal(applied, 3, '待重放槽在视图接上后被重放（10），再加 11、21 各一次')` |
| 说明 | 旧断言把「视图未应用」和「不通知」绑成一件事。改写后两件事分开表示：通知＝恰一次（该轮 roundId `[10]`）；视图未应用＝应用次数 0、该轮留在待重放槽（接上视图后随 `[10,11,21]` 三条一起被重放，应用次数 3）。 |

### ② `tests/unit/web/689-document-reorder.test.js:104`（原行号）

| 项 | 内容 |
|---|---|
| 文件:行（改后） | `tests/unit/web/689-document-reorder.test.js:104`（用例名 `:91`） |
| 原断言 | `assert.equal(notified.length, 0, '未应用成功不得发完成通知');` |
| 新断言 | `assert.equal(notified.length, 1, '视图未应用不阻断通知，该轮恰通知一次');` |
| 原用例名 | `689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实` |
| 新用例名 | `689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实` |
| 依据 | `:689`「先调 notify（离页也执行），再向已挂载页发 applied」；视图失败只 `queueForRetry(..., phase:'view')` |
| 保留原样 | `:103` `attempts === 1`（首次应用失败）；`:106-109` 重试后 `attempts === 2`、`notified.length === 1`、`reordered === true`；`:111-112` 再进同一轮 `notified.length === 1`（不重复消费） |

### ③ 「首次重试 10000 ms → 5000 ms」一项：这两个文件里不存在该断言

两个文件改前改后均无 `10000`／`setTimeout`／定时器断言（`rg -n "10000|setTimeout|ms" ` 两文件 0 命中）。
该义务的真实落点是另外两个文件，二者**已是 5000 ms 且已绿**，本单未改动：

| 文件:行 | 断言 | 实测 |
|---|---|---|
| `tests/unit/waterfall/689-reorder-fact.test.js:77` | `assert.equal(timers[0].ms, 5000)`（用例 `689 首次重试等待 5000ms`，`:56`） | ✔ 通过 |
| `tests/unit/waterfall/689-notify-before-view.test.js:93` | `assert.deepEqual(e.timers.map((t) => t.ms), [5000])`（用例 `689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知`，`:85`） | ✔ 通过 |

实现侧唯一权威：`src/web/waterfall/similarity-session.js:149`
`const delay = Math.min(5000 * 2 ** (item.attempts ?? 0), 60000);`（未改）。

## 红态（改前，只跑这两个文件）

```text
$ node --test "tests/unit/web/1068-selection-wiring.test.js" "tests/unit/web/689-document-reorder.test.js"
✖ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2] (4.3232ms)
✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次 (0.898ms)
✔ 689 轮级 reordered=true → 通知一次、载荷 true (2.2759ms)
✔ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02） (0.3528ms)
✔ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现） (4.0751ms)
✖ 689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实 (1.306ms)
✔ 689 轮事实缺 reordered（null）→ false，不猜 (0.3518ms)
ℹ tests 7
ℹ pass 5
ℹ fail 2

✖ failing tests:

test at tests\unit\web\1068-selection-wiring.test.js:32:1
✖ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2] (4.3232ms)
  AssertionError [ERR_ASSERTION]: 未接视图时不发完成通知
  + actual - expected

  + [
  +   {
  +     artistId: 1,
  +     completedSeq: 10,
  +     reordered: false,
  +     roundId: 10
  +   }
  + ]
  - []

      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/unit/web/1068-selection-wiring.test.js:58:10)

test at tests\unit\web\689-document-reorder.test.js:91:1
✖ 689 丢响应：第一次应用失败不通知，重试成功只发一次，值取本轮事实 (1.306ms)
  AssertionError [ERR_ASSERTION]: 未应用成功不得发完成通知

  1 !== 0

      at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/unit/web/689-document-reorder.test.js:104:10)
```

两条红态都是同一个已废断言形态：**「视图应用成功之后才允许 notify」**。产品侧实际已按 `:689`
先通知（`actual` 里就是那一轮 `roundId:10`／`1`），断言仍要求 0。

## 绿态（改后，同一命令）

```text
$ node --test "tests/unit/web/1068-selection-wiring.test.js" "tests/unit/web/689-document-reorder.test.js"
✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2] (4.025ms)
✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次 (0.711ms)
✔ 689 轮级 reordered=true → 通知一次、载荷 true (2.2875ms)
✔ 689 轮级 reordered=false → false；会话无任何可见序入口（R7-02） (0.2737ms)
✔ 689 两轮并发：核证晚到也各取本轮事实，互不覆盖（R7-03 原始复现） (5.3423ms)
✔ 689 丢响应：第一次应用失败仍通知一次，重试成功不重复通知，值取本轮事实 (0.8662ms)
✔ 689 轮事实缺 reordered（null）→ false，不猜 (0.3279ms)
ℹ tests 7
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

## 旁证（同义务的另外两个文件，本单未改，确认 5000 ms 已绿）

```text
$ node --test "tests/unit/waterfall/689-reorder-fact.test.js" "tests/unit/waterfall/689-notify-before-view.test.js"
✔ 689 view-ok：notify 早于 applied (4.2779ms)
✔ 689 无订阅者：notify 仍交付一次，且不启动任何定时器 (0.7528ms)
✔ 689 视图失败：notify 已交付，首次重试 5000ms，重放成功不再通知 (4.9756ms)
✔ 689 离页两轮完成：通知各一次，回挂后两次视图应用，游标推进到最大 (1.4824ms)
✔ 689 视图回调收到零个参数（重排旗标不下发视图） (2.4451ms)
✔ 689 通知载荷 reordered 取本轮事实：true/false/缺省→false (0.5256ms)
✔ 689 核证响应 roundId 不一致：不发通知 (0.4969ms)
✔ 689 首次重试等待 5000ms (0.5598ms)
ℹ tests 8 / pass 8 / fail 0
```

## 改动面与体积

- 只改两个用例文件；`src/` 零改动（`similarity-session.js` 仍 18,155 B，mtime 11:41:57，
  早于本单任何写入）。
- `tests/unit/web/1068-selection-wiring.test.js` → 6,192 B；`tests/unit/web/689-document-reorder.test.js`
  → 5,365 B；均 ≤ 20000。
- `>20000 B` 全仓仅 2 件，都是已登记数据文件且非钩子覆盖后缀：
  `src/server/pinyin-table.json`（266,981 B）、`src/server/tag-cn.json`（388,749 B）。
  二者属提交 `ef53221`「纳入 pinyin-table.json 与 tag-cn.json 两份登记数据文件」，非本单产物。

## 对照最高要求 2—5 的自证

- **第 2 条（模块化）**：未新增 `extends`、未新增模块级可变状态、未新增公开面、未新增跨模块
  import；用例仍只 import `createSimilaritySession`，脱离 UI 可跑；两个文件均 ≤ 20 KB。
  新增的 `applied` 计数是 `test` 体内的局部变量，不是模块级状态。
- **第 3 条（不套补丁）**：只改断言与其注释，没有为让旧断言继续通过而在产品侧加旁路或兼容分支；
  「视图未应用」仍由产品唯一实现（`consumeRound` 的 `'unmounted'` → view 槽）承载，用例只是观测它。
- **第 4 条（不给不存在的东西加判定）**：新增的 `applied === 0`／`applied === 3` 不是新判定，
  而是把被删掉的那半句（「视图未应用」）改用产品既有可观测事实表达——`subscribeApplied` 回调
  计数与重放次数；没有新增分支、没有为「以后可能」留回退。
- **第 5 条（修改空间）**：同一事实只在一处表示——通知次数只在 `notified` 一处断言，视图未应用
  只在 `applied` 一处断言，不再由「通知数 0」兼任两义。

## 未在本单范围（留给主控）

`artifacts/B05/m5/build/report-r35t-b.md:150-183` 列的同一批已废断言还有 6 处不在本单可写范围：

- `tests/unit/waterfall/1041-apply-result.test.js:45`、`:68`
- `tests/unit/waterfall/1041-cursor-prefix.test.js:133`
- `tests/unit/waterfall/1041-verify-retry.test.js:88`、`:182`
- `tests/integration/similarity/689-http-sse-contract.test.js:219`

其中 `689-http-sse-contract.test.js:219` 与 `tests/unit/waterfall/similarity-session.test.js` 已改写的
用例是同一义务的重复表示，改写时按第 5 条只保留一处。
