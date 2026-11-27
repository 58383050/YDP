# B05 M5 整改 r7b — SSE→会话 分发抽成可测装配（N-01a）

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

## 1 新文件全文（`src/web/shell/stream-wiring.js`，1246 B）

```js
// B05 M5 整改 r7b：SSE 四类事件的处理器装配（唯一处）。
// SSE 唯一持有者＝panel-stream（不在此存实例）；main.js 只把依赖交进来，不在此重复事件名。
// 生产入口只有这一条：事件 → 会话／重取 的分发必须可脱离浏览器实例测试。
export function createStreamHandlers({ session, refresh, bumpReviewRevision, bumpCrawlRevision }) {
  return {
    // panel-changed → 重取 GET /artist-panel（不建第二套轮询/推送）；review-changed → 工作台重取。
    'panel-changed': () => refresh(),
    'review-changed': () => bumpReviewRevision(),
    // §5.2 / §11 P9：抓取侧唯一事件类 crawl-changed → store.crawlRevision 自增；S04 三内页
    // （端口监控／运行状态／抓取任务）共用，重取哪一个 GET 由当前激活内页决定，不建第二套
    // 轮询／推送，也不按内页拆成多个事件类（seq 218 端口页、seq 272 任务页自动刷新同源）。
    'crawl-changed': () => bumpCrawlRevision(),
    // B05 M5 §2.3：waterfall-changed 事实由同一 SSE 转发；M5 消费 similarity-complete。
    'waterfall-changed': (event) => session.handleWaterfallEvent(JSON.parse(event.data)),
  };
}
```

无模块级可变状态、无 `extends`、无 import：纯装配函数（输入依赖 → 输出处理器表）。

## 2 `src/web/main.js` 改动前后

改前（`created()` 内联四个 handler，删去的那一行是 N-01a 的现场）：

```
      stream({ 'panel-changed': … , 'review-changed': … , 'crawl-changed': … ,
        'waterfall-changed': (event) => similaritySession.handleWaterfallEvent(JSON.parse(event.data)), });
```

改后（`src/web/main.js:7` 新增 import；`src/web/main.js:89-97`）：

```
89:      // SSE 唯一持有者＝panel-stream（不在此存实例）：这里只交依赖，事件名在 stream-wiring。
90:      stream(
91:        createStreamHandlers({
92:          session: similaritySession,
93:          refresh: () => this.refresh(),
94:          bumpReviewRevision,
95:          bumpCrawlRevision,
96:        }),
97:      );
```

事件名在仓内只剩两处、职责不同：`stream-wiring.js` 是登记表（唯一装配处），`panel-stream.js`
是 `addEventListener` 的唯一持有者（它按传入键名订阅，不自带名单）。`main.js` 不再出现任何事件名字面量。
注释处理：讲「唯一入口／唯一持有者」的说明随代码迁到 `stream-wiring.js:1-3`；讲启动顺序与
`syncSelection` 基线（seq 683/GM-300）、N-04 挂载顺序的说明留在 `main.js` 原处。

## 3 用例（`tests/unit/web/1041-stream-wiring.test.js`，3 条）

- `1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上）`
- `1041 panel/review/crawl 三类事件各自恰好一次触发对应依赖`
- `1041 返回对象恰为四类已知事件名，未知事件名不在其中`

断言口径：`{ data: '{"kind":"similarity-complete","artistId":1,"roundId":9}' }` → `handleWaterfallEvent`
调用 1 次且收到 `kind/artistId/roundId` 对得上的对象；三类事件各触发对应依赖恰 1 次且不串扰；
`Object.keys` 排序后恰为四个已知事件名，`handlers['unknown-changed'] === undefined`。

## 4 变异反证（仓外副本 `D:\tmp\r275-r7b-1559585979`，产品仓未改）

变异：`'waterfall-changed': (event) => session.handleWaterfallEvent(JSON.parse(event.data)),`
→ `'waterfall-changed': () => {},`（脚本替换，输出 `MUTATED`，未命中则 `REPLACE-FAILED`）。

红（`node --test tests/unit/web/1041-stream-wiring.test.js`）：

```
✖ 1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上） (1.6948ms)
✔ 1041 panel/review/crawl 三类事件各自恰好一次触发对应依赖 (0.2462ms)
✔ 1041 返回对象恰为四类已知事件名，未知事件名不在其中 (0.677ms)
ℹ tests 3
ℹ pass 2
ℹ fail 1
✖ failing tests:
✖ 1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上） (1.6948ms)
  AssertionError [ERR_ASSERTION]: handleWaterfallEvent 恰被调用一次
  0 !== 1
```

绿（恢复原文件后同命令）：

```
✔ 1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上） (0.9983ms)
✔ 1041 panel/review/crawl 三类事件各自恰好一次触发对应依赖 (0.2257ms)
✔ 1041 返回对象恰为四类已知事件名，未知事件名不在其中 (0.7127ms)
ℹ tests 3
ℹ pass 3
ℹ fail 0
```

一审 r7 §3 的原始反证（把 `main.js` 那一行改空、全量仍 0 fail）由此关闭：现在把
`stream-wiring.js:14` 改空，`1041` 用例必红。

## 5 gate（产品仓）

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 末四行：

```
ℹ tests 1078
ℹ pass 1077
ℹ fail 0
ℹ skipped 1
```

`node tools/verify-readers.mjs`：

```
判定：ZERO_READER 0 / TEST_ONLY 92 / 通过 1012
PASS ZERO-READER keys=1104
```

`node tools/export-contract.mjs`：

```
SNAPSHOT modules=228 seq=28/30 missing=2 state=0 out=artifacts/B05/m5/build/contract-snapshot.json
  missing seq: 124,125
```

`seq=28/30` 与整改前一致（1041 原本已有 `tests/e2e/waterfall/cluster.spec.js`，本单新增同前缀单测不改变总数）。
单文件体积：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超 20000 B 的 `COUNT=0`。

## 6 五项自证

1. **功能完整**：`stream-wiring.js:4-16` 是四类事件分发的唯一权威实现，`main.js:90-97` 是唯一生产调用点；
   证据＝`1041` 三条用例（绿态 3/3）＋变异红态（`0 !== 1`）。seq 1041 的映射为
   `tests/unit/web/1041-stream-wiring.test.js` 与既有 `tests/e2e/waterfall/cluster.spec.js`，覆盖不丢。
2. **模块化**：
   - 依赖接口：`main.js` 只 `import { createStreamHandlers }`，按参数名注入 `session/refresh/bump*`；
     不触碰 `similarity-session` 内部字段，`stream-wiring.js` 只调 `session.handleWaterfallEvent`（会话导出的公开面）。
   - 单一职责（共灭问法）：移走「SSE 四类事件 → 依赖」这一个问题，`stream-wiring.js` 的**全部输出**
     （四个键、整个 `createStreamHandlers`）一起失效，无剩余产出；反向，`main.js` 仍保留启动顺序、
     `syncSelection` 基线、路由、错误采集、销毁清理，说明本文件不承担这些。`panel-stream.js` 仍独占
     EventSource 实例与订阅，`similarity-session.js` 仍独占完成事实消费——三者输出互不重叠。
   - 组合优先：纯函数返回处理器表，无 `extends`、无原型改写。
   - 状态纪律：本文件无模块级可变状态（`state=0` 亦见 export-contract 快照 `stateHolders: []`），
     不新增持有者，豁免名单不变。单文件 1246 B ≪ 20 KB。
3. **禁止补丁套补丁**：旧的内联 handler 被删除而非保留，`main.js` 不再是第二份事件名来源；
   没有兼容层、没有并行双实现，唯一实现＝`stream-wiring.js`。
4. **禁止给不存在的东西加判定**：`createStreamHandlers` 有真实生产读者（`main.js:7/91`）；
   未加参数校验、未加未知事件名兜底分支（未知键直接不出现，由 `Object.keys` 用例正向钉住），
   未写不可达分支。
5. **必须留下良好的修改空间**：新增一类事件只改 `stream-wiring.js` 一处＋依赖注入一处，`main.js`
   装配行不动；事件名不再散落在 `main.js` 与测试里的字符串自造。同一事实（四类事件及其去向）
   只有一份表示。

## 7 观察（非阻断，供审核席判）

- `verify-readers` 把 `createStreamHandlers.panel-changed / review-changed / crawl-changed /
  waterfall-changed` 四个键列为 `TEST_ONLY`（`src=0 tests=1`）。原因：生产侧消费者是
  `panel-stream.js` 的 `addEventListener(type, handler)`，事件名以字符串遍历传入，AST 属性名计数
  看不到这条边；导出函数本身有真实读者（`main.js`）。末行仍 `PASS ZERO-READER`。
