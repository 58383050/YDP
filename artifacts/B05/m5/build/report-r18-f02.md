# B05 M5 整改 r18-f02：游标改回「该画师已交付水位」，删全局连续整数折叠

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

## 1. 改法与 `文件:行`

唯一产品改动：`src/web/waterfall/similarity-session.js` 的 `advanceCursor` 整体替换（按 §2 原文照抄），并删除 `deliveredSeqs`。

```
$ rg -n "advanceCursor" src/web/waterfall/similarity-session.js
119:    advanceCursor({ artistId, completedSeq: detail.completedSeq });
129:  function advanceCursor({ artistId, completedSeq }) {
130:    if ((pendingRefresh.get(artistId) ?? []).length > 0) return;
```

改后全文（`similarity-session.js:126-133`）：

```js
  // 游标＝该画师已交付水位（二审 r9 F-02／一审 r15 F-02）：completed_seq 是全局序，画师只占其中
  // 一段稀疏子集，不能再要求整数连续。有未交付轮时一律不推进——失败轮留在待重放槽里等正常入口
  // 重试，游标停在其前方，重载后由补取路径（completed_seq > 游标）从该轮重来。
  function advanceCursor({ artistId, completedSeq }) {
    if ((pendingRefresh.get(artistId) ?? []).length > 0) return;
    writeSimilarityCursor(storage, artistId, completedSeq);
    cursors.set(artistId, readSimilarityCursor(storage, artistId));
  }
```

同步删除/修正的**同义陈述**（不改语义，只删「连续前缀」这套已废的第二份表述，守第 5 项「同一事实不得在多处重复表示」）：

| 位置 | 改动 |
|---|---|
| `src/web/waterfall/similarity-session.js:24` | 删 `const deliveredSeqs = new Map();` 及其注释 |
| `src/web/waterfall/similarity-session.js:9-11` | 文件头注释：`持久游标＝连续已交付前缀…` → `持久游标＝该画师已交付水位…` |
| `src/web/waterfall/similarity-session.js:117` | `推进连续已交付前缀` → `推进已交付水位` |
| `tests/unit/waterfall/1041-apply-result.test.js:9` | 注释：`紧接连续已交付前缀（r15-02…）` → `是该画师的下一个已交付水位（r18-f02…）` |

**未改**（按 §2 明列）：`commitConsumption` 调用位置、`consumedRounds` 去重、`pendingCompletions` 队列、`flushForArtist` 路径顺序、`replayPending`、`handleSelectionChanged` 基线逻辑——这些函数体零改动。

§5 连带清理：`tests/integration/waterfall/689-reorder-ignore-page.test.js` 删掉 `sequenceOf` 死输入与随之无用的 `pageSlice` 变量，并把「反向注入」那段注释改成指向真实承担该断言的用例：

```
$ rg -n "sequenceOf" src tests
（零命中）
```

该断言仍由 `tests/unit/web/689-document-reorder.test.js:49` 承担（`assert.equal(typeof session.provideSequence, 'undefined', ...)`），实跑见 §4。

## 2. 四条用例的红态输出（改前代码）

先写用例、在**未改动的** `advanceCursor` 上跑，落盘 `artifacts/B05/m5/build/r18-f02-red.txt`：

```
✖ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空 (3.9418ms)
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次 (0.9729ms)
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮 (0.3471ms)
✖ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空 (185.1426ms)
ℹ tests 4
ℹ pass 2
ℹ fail 2
```

两条红的失败输出（正是缺陷本体：游标被跨画师空洞冻在 1）：

```
✖ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
  AssertionError [ERR_ASSERTION]: 画师 1 的游标＝已交付水位 3，不因缺全局序 2 冻结
  '1' !== '3'
      at TestContext.<anonymous> (tests/unit/waterfall/1041-cursor-prefix.test.js:89:10)

✖ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
  AssertionError [ERR_ASSERTION]: 游标＝该画师已交付水位（全局序 3）
  '1' !== '3'
      at TestContext.<anonymous> (tests/unit/waterfall/1041-cursor-prefix.test.js:240:10)
```

另外两条在改前就是绿的，且**必须**保持绿——它们是这次修复不能碰坏的边界：

- 「单画师缺口」：缺口存在时游标仍停在缺口前（新规则靠 `pendingRefresh` 非空守卫实现，不靠整数折叠）。
- 「新完成只应用一次」：游标已到 3 时来 seq4，`applyToViews` 恰一次。这条正是旧折叠逻辑下同一缺陷的另一面（重载／新事件重复应用旧轮）的守卫；它在红态里没有变红，说明「一次只应用一次」由 `consumedRounds` 独立保证，本单改后也未削弱。

用例桩按 §4 要求**不绕开补取路径**：`fakeServer().fetchSince` 按画师、严格大于游标、升序返回（与 `src/server/similarity/repository.js:172-193` 的 `listCompletedRoundsAfter` 同契约），完成序由 `fakeServer().complete` 全局分配（与 `repository.completeRound` 的 `MAX(completed_seq)+1`、无画师条件同规则）。第 4 条用真 SQLite（`createWaterfallEnv`）＋真 HTTP（`createWaterfallRoutes`）＋真会话。

## 3. 绿态

```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
ℹ tests 4  ℹ pass 4  ℹ fail 0
```

（落盘 `artifacts/B05/m5/build/r18-f02-green-1041.txt`）

全量（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，落盘 `artifacts/B05/m5/build/r18-f02-full-final.txt`）末四行：

```
ℹ tests 1125
ℹ pass 1124
ℹ fail 0
ℹ skipped 1
```

> 首跑（`r18-f02-full.txt`）有 1 fail：`354/355/361 中文显示名拼音全拼…` 抛 `TypeError: fetch failed / cause: Error: bad port`（`tests/integration/crawl/results-routes.test.js:9`）。该文件**不在本单改动范围**，单独跑 `node --test tests/integration/crawl/results-routes.test.js` 得 `tests 8 / pass 8 / fail 0`；全量复跑（`r18-f02-full-rerun.txt`、`r18-f02-full-final.txt`）均 0 fail。属 `listenFree` 端口随机命中 WHATWG bad port 的既有偶发，与本单改动无关，按 §6 不修（不在本单范围）。

## 4. 既有 `similarity-session.test.js` 与 `1041-*` 实跑

```
$ node --test tests/unit/waterfall/similarity-session.test.js
✔ 688 同一轮只消费一次（SSE 与补取两路同过一登记）
✔ 689/1041 reordered 只影响通知文本语义（payload 载荷一致）
✔ 1068 无关画师完成不消费（范围判据）
✔ 688 零订阅者不推进游标：完成事实留在待重放队列，不写游标、不发通知（R2-B06/N-04）
ℹ tests 4  ℹ pass 4  ℹ fail 0
```

§3 预判成立：`688 零订阅者…` 仍绿——轮 4（seq 9）失败入 pending，订阅后轮 5 触发 `replayPending` 先应用轮 4，此时 `pendingRefresh` 已空，按新规则写游标 9；轮 5 再写 9，`writeSimilarityCursor` 的「只增不减」守卫吞掉第二次（`src/web/waterfall/similarity-model.js:27-31`）。断言 `similarity_cursor_7 === '9'` 照旧成立。

其余 `1041-*` 与相邻用例（落盘 `r18-f02-green-related.txt`）：

```
$ node --test tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-complete-once.test.js \
    tests/unit/waterfall/1041-session-entry.test.js tests/unit/waterfall/1041-verify-retry.test.js \
    tests/unit/waterfall/688-session-scope.test.js tests/unit/web/1068-selection-wiring.test.js \
    tests/integration/waterfall/689-reorder-ignore-page.test.js tests/unit/web/689-document-reorder.test.js
ℹ tests 18  ℹ pass 18  ℹ fail 0
```

**没有一条既有用例变红，因此没有为转绿改动任何既有用例的断言**（`1041-apply-result.test.js` 只改了 :9 那行注释）。

## 5. 体积

| 项 | 实测 |
|---|---|
| `src/web/waterfall/similarity-session.js` | 12734 B |
| `tests/unit/waterfall/1041-cursor-prefix.test.js` | 10675 B |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | 6133 B（删死输入后更小） |
| `tests/unit/waterfall/1041-apply-result.test.js` | 2690 B |
| 钩子扩展名范围 `CODE_COUNT`（`src,tests` 下 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 且 `>20000 B`） | **0** |

```
$ Get-ChildItem src,tests -Recurse -File | ? { $ext -contains $_.Extension -and $_.Length -gt 20000 }
CODE_COUNT=0
```

（`Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` 另有 count=2：`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B——已提交的登记数据文件，不在钩子扩展名范围，非本单产物。）

四条校验器：

```
$ node tools/verify-batch-plan.mjs      → PASS V1–V7
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=1095
```

归属快照（`tools/export-contract.mjs`，只作检索索引，不作判据）：`modules=231 seq=29/30 missing=2 state=0`，missing 为 124/125（本批登记为「不涉及」）。

## 6. 五项逐条自证

**第 1 项 · 功能完整**
缺陷本体＝游标按全局连续整数折叠，跨画师空洞导致冻结、重载与每次新事件重复应用旧轮（一审 r15 §2 F-02 实测 `{ appliedCalls: 2, notified: [4,3], cursor: '1' }`）。本单交付：

- 规则落地：`src/web/waterfall/similarity-session.js:129-133`（水位语义）＋ `:24` 删除 `deliveredSeqs`。
- 可运行证据：四条用例名（§3），其中两条在改前代码上红、改后绿，失败输出即缺陷本身（§2）；第 4 条走真 SQLite＋真 HTTP＋真会话。
- seq 覆盖：仍归 `1041`（`tests/unit/waterfall/1041-cursor-prefix.test.js` 文件名 seq 前缀），未丢、未新增 seq。
- 账目：本单是整改、不新增规则行；勾选表终态按最高要求 1 第二段在 B00—B12 全部完成后统一执行，本单不做逐行复判。

**第 2 项 · 模块化**
- 依赖接口不依赖实现：改动只在 `similarity-session.js` 内部函数体；`import` 面未变（仍只 `./similarity-model.js`、`./similarity-api.js`），未深引用任何对方内部字段。
- 单一职责：移走「完成事实的一次性消费与视图刷新编排」这个问题，`createSimilaritySession` 的全部输出一起失效（`start`/`stop`/`handleWaterfallEvent`/`subscribeApplied` 全是这一个问题的入口/出口）——共灭成立；本单只把「游标怎么算」这一条内部事实改对，未给它加第二个职责。
- 组合优先于继承：零新增 `extends`（`rg -n "extends" src/web/waterfall/similarity-session.js` 无命中）。
- 状态纪律：未新增任何模块级可变状态，反而**净减**一个（`deliveredSeqs` 删除）；`createSimilaritySession` 内的 `cursors`/`consumedRounds`/`pendingCompletions`/`pendingRefresh` 是闭包内实例状态、不是全局/模块级，本单未增其一。
- 20 KB：`CODE_COUNT=0`，本单最大产物 12734 B。

**第 3 项 · 禁止补丁套补丁**
同一业务规则「游标何时推进」在仓内只剩这一处权威实现；旧的连续折叠实现是**整体替换**（`deliveredSeqs` 连同折叠循环一起删），不是在其上叠条件、不是加兼容分支、不是旁路。`rg -n "deliveredSeqs" src tests` 零命中——旧实现没有留残片。

**第 4 项 · 禁止给不存在的东西加判定**
- 新增的唯一判定 `if ((pendingRefresh.get(artistId) ?? []).length > 0) return;` 有真实触发路径：单画师缺口用例（改前绿、改后仍绿）走的就是「失败轮回槽 → 游标不推进」，`consumeCompletion` 的视图失败分支（`similarity-session.js:151-159`，回 `view` 槽）是它的输入源。
- 未新增公开面：`createSimilaritySession` 返回对象未变（`start`/`stop`/`handleWaterfallEvent`/`subscribeApplied`）。
- 未写不可达分支、未为「以后可能」写回退：删除的 `deliveredSeqs` 是净减；`next === cursor` 那条早退也随折叠一起消失。

**第 5 项 · 留下良好的修改空间**
- 一处小改动只碰一个函数体 ＋ 三处同义注释 ＋ 一处死输入，改动面极小。
- 「游标语义」这个事实原先在仓内有三份表述（文件头注释、`advanceCursor` 注释、`1041-apply-result` 注释），本单让三份与实现一致，并删掉与之绑定的 `deliveredSeqs`——不留「实现是水位、注释说前缀」的第二份事实。
- `689-reorder-ignore-page.test.js` 删掉会话既不解构也不读取的 `sequenceOf` 死输入，使「前端不持有可见序」这一事实只由 `689-document-reorder.test.js:49` 一处断言承担。

## 7. 零命中复核

```
$ rg -n "deliveredSeqs" src tests
（零命中，rg exit=1）

$ rg -n "sequenceOf" src tests
（零命中，rg exit=1）

$ rg -n "连续已交付前缀|连续前缀|折入" src tests
（零命中，rg exit=1）
```

## 8. 禁改项自证

本单只触碰 4 个文件（`git status --porcelain` 均为未跟踪/新增态）：`src/web/waterfall/similarity-session.js`、`tests/unit/waterfall/1041-cursor-prefix.test.js`、`tests/unit/waterfall/1041-apply-result.test.js`、`tests/integration/waterfall/689-reorder-ignore-page.test.js`。未触碰 `WaterfallPage.vue`、`refresh-channel.js`、`completion-refresh.js`、`src/server/**`、e2e 脚本、`dist/`；未提交、未新增 `extends`／模块级可变状态／兼容分支。
