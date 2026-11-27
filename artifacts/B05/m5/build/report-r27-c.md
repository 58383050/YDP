# R27-C 报告：两会话共享游标不丢轮

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。
本单只处理 r11 §C；D-01／O-1 已由 r26b／r26a 处理，不在本单。

## 0. 结论

改前 `serial` 第 2 会话 `views=[1,0]`；改后 `serial`／`overlap` 均为 `views=[1,1]`、`cursor="1"`。
产品改动只在 `src/web/waterfall/similarity-session.js`：删除「持久游标当消费过滤器」，
恢复会话内 `consumedRounds`（roundId）唯一判重账；未新增跨标签页锁、全局去重表或第二个水位。

## 1. 输入核对

- 二审判定 `artifacts/B05/review-m5/B05M5-build-second-r11.md`：§C 实跑 `serial` 为 `views:[1,0]`、
  `overlap` 为 `views:[1,1]`、`cursor:"1"`；判定 serial 第 2 会话「被另一个会话写入的共享游标过滤掉」。
- 需求原文 `artifacts/B05/m5-plan.md:688`：「消费以 `roundId`（待办身份）为唯一键，**不以游标为过滤器**」
  「`consumedRounds` 只承担『本会话内同一轮只消费一次』，游标只承担『不重放历史』」
  「`consumedRounds` 是唯一判重账、不建第二份轮次权威」。
- 删节版 `artifacts/B05/m5/r9-reconstructed.md:684`：「一次性消费的唯一闸门＝session.flush 串行链＋持久游标」；
  其中「同一轮完成动作只执行一次」是会话级，未写「两个会话合计一次」。
- 上轮 `artifacts/B05/m5/build/report-r21-c.md`：把「某轮 `completedSeq ≤ 游标 ⇒ skipped`」写进
  `consumeRound`，并删除 `consumedRounds`；该闸门正是本单 C 的根因。

## 2. 改前红（原始 stdout）

命令：把 r11「可复现命令」段的 `$r11Behavior` 体原样抽取为
`artifacts/B05/m5/build/probe-r27-c.mjs`，在仓根以 `Get-Content -Raw | node --input-type=module -`
执行（与 r11 的 stdin 执行同语义，相对导入仍以仓根解析）。全量输出落
`artifacts/B05/m5/build/probe-r27-c-before.txt`，C 段：

```text
C {"mode":"old-serial","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C {"mode":"serial","publish":1,"frames":[1,1],"views":[1,0],"notice":[[1],[]],"cursor":"1","writes":1}
C-before-completion {"mode":"overlap","views":[1,1],"cursor":"0","writes":0}
C {"mode":"overlap","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
```

判读：`serial` 第 2 会话 `views=0`、`notice=[]`，C 的丢轮复现，红。`overlap` 已满足两会话各一次。

`EXIT=1` 的尾部原因：同一 r11 探针在 C／D 之后还有 O-1 变异步骤，该步骤期望 `main.js` 仍含
`!selectionKnown ||`；r26a 已删除该条件，故 `rootScope('no-first-term')` 抛 `wrong source`。
C 段在抛错前已完成，且 C 只构造 session／repo／event stream，不读 `main.js`。改前与改后两次
运行都在同一位置抛错，C 的字段差异不来自该尾部错误。

## 3. 用例

新增 `tests/integration/waterfall/684-shared-cursor-broadcast.test.js`。装配不是纯 stub：
真实 `migrate`＋`createSimilarityRepository` 提供完成事实与补取读面，真实
`createEventStream` 发布一次 `waterfall-changed`，真实 `createStreamHandlers` 把 SSE 帧交给
`createSimilaritySession`；两个会话共享同一持久存储替身。红态先跑，原始输出落
`artifacts/B05/m5/build/r27-red-tests.txt`：

```text
✖ 684 两会话共享游标：串行到达各交付一次、无丢轮
✔ 684 两会话共享游标：并发到达各应用一次、无重复应用
ℹ tests 2 / pass 1 / fail 1
actual [1, 0] expected [1, 1]
```

旧 `tests/unit/waterfall/684-single-broadcast.test.js` 的前两条原断言「第 2 会话不得交付」，
与本单判据相反，已改为会话内判重；跨会话各一次由新集成用例承担。六条 684 用例：

| 用例名 | 钉住的义务 | 位置 |
|---|---|---|
| `684 两会话共享游标：串行到达各交付一次、无丢轮` | C 串行本体：第 2 会话不得因共享游标先写而丢轮 | `tests/integration/waterfall/684-shared-cursor-broadcast.test.js:89` |
| `684 两会话共享游标：并发到达各应用一次、无重复应用` | C 并发本体：两会话各应用一次、无会话内重复 | `tests/integration/waterfall/684-shared-cursor-broadcast.test.js:110` |
| `684 一次广播两会话共享游标：各会话各交付一次` | 单元层同语义，两会话各通知、各应用一次 | `tests/unit/waterfall/684-single-broadcast.test.js:37` |
| `684 同一会话收到同一帧两次：按 roundId 只交付一次` | session 内 `consumedRounds` 判重 | `tests/unit/waterfall/684-single-broadcast.test.js:57` |
| `684 游标未覆盖的轮仍按事件身份交付一次（闸门不误杀）` | 未消费轮不得被吞 | `tests/unit/waterfall/684-single-broadcast.test.js:70` |
| `684 迟到广播早于共享游标：本会话仍交付一次，水位不回退` | 较旧广播交付但共享水位不倒退 | `tests/unit/waterfall/684-single-broadcast.test.js:81` |

### 3.1 逐 seq 对照

| seq | 本单义务段 | 实现位置 | 可运行证据 | 状态 |
|---|---|---|---|---|
| 684 | 两个会话共享同一持久游标、收到同一次广播时，任一会话不得因另一会话先写游标而漏交付；会话内该轮只应用一次 | `src/web/waterfall/similarity-session.js:31`、`:132`、`:149`、`:158`、`:207` | `probe-r27-c-before.txt` 红 `serial views:[1,0]` → `probe-r27-c-after.txt` 绿 `serial/overlap views:[1,1]`；`684-shared-cursor-broadcast.test.js:89,110`；`684-single-broadcast.test.js:37,57,70,81` | 已实现（本单 C 段） |

本单不触碰 seq 684 的 D-01（无游标基线迟到）与 O-1（附加判定无业务作用）；两段分别由
r26b／r26a 处理，未在本单重做。

## 4. 代码改动

唯一产品文件：`src/web/waterfall/similarity-session.js`（13785 B < 20000 B）。

| 改动 | 位置 |
|---|---|
| 新增会话内唯一判重账 `consumedRounds = Map<artistId, Set<roundId>>` | `src/web/waterfall/similarity-session.js:31` |
| `consumeRound` 只在视图应用成功后登记 roundId；已登记同轮返回 `'skipped'` | `src/web/waterfall/similarity-session.js:149`、`:158` |
| SSE 事件轮一律交同一 `consumeRound`，不再按 `!sawRounds` 丢弃 | `src/web/waterfall/similarity-session.js:207` |
| 删除 `completedSeq <= 游标 ⇒ 'skipped'` 与 `sawRounds` | 旧实现 `consumeRound`／`flushForArtist` 内，现文件已无该符号 |

游标仍只用于「不重放历史」与补取范围；`consumedRounds` 只回答「本会话是否已提交该 roundId」。
「游标只增不减」仍由唯一写入口 `similarity-model.js#writeSimilarityCursor` 保证，未在会话层重复校验。
两者不是同一事实的第二份表示，见 §7 ②。

## 5. 改后绿（原始 stdout）

同一 `probe-r27-c.mjs`、同一输入与时序，全量落
`artifacts/B05/m5/build/probe-r27-c-after.txt`：

```text
C {"mode":"old-serial","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C {"mode":"serial","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C-before-completion {"mode":"overlap","views":[1,1],"cursor":"0","writes":0}
C {"mode":"overlap","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
```

判据三项全中：`serial` 两会话 `views:[1,1]`；`overlap` 两会话 `views:[1,1]`；两模式 `cursor:"1"`。

684 用例绿态（`artifacts/B05/m5/build/r27-684-tests-green.txt`）：

```text
ℹ tests 6 / pass 6 / fail 0
```

waterfall 相关全绿（`artifacts/B05/m5/build/r27-waterfall-tests-green.txt`）：

```text
ℹ tests 152 / pass 152 / fail 0 / skipped 0
```

全量 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`
（`artifacts/B05/m5/build/r27-node-test.txt`）：

```text
ℹ tests 1150 / pass 1149 / fail 0 / skipped 1
```

gate：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1097
CODE_COUNT=0
SESSION_BYTES=13785  UNIT_TEST_BYTES=4250  INTEGRATION_TEST_BYTES=4788
```

## 6. 删除自检

**C 的丢轮是否复现：是。**

改前原始输出 `probe-r27-c-before.txt` 就是本单全部产品改动都不存在时的同一探针、同一输入、
同一时序：`serial` 为 `views:[1,0]`、`notice:[[1],[]]`，C 复现。改后同一探针变
`views:[1,1]`、`notice:[[1],[1]]`。因此本单的删改确实作用在 C 上，不是“改前也绿”。

## 7. 指定问题

### ① 删掉本单新加的东西，C 的丢轮是否复现？

是。完整删除＝改前字节，`probe-r27-c-before.txt` 已实跑复现；raw 见 §2。

### ② 本单是否让同一事实出现两处表示？

否。`consumedRounds` 表示「本会话内该 roundId 已完成一次消费」，是会话级判重账；
持久游标表示「补取范围与不重放历史」，是完成序高水位。一个回答“本会话做过没有”，
一个回答“从哪里开始补取”。没有第二张去重表、第二个水位、跨标签页锁或全局去重表。
「游标只增不减」只由 `similarity-model.js#writeSimilarityCursor` 一处保证，不新建水位。

### ③ 「两会话合计只交付一次」是不是原文要求？

**不是。** `artifacts/B05/m5-plan.md:688` 明确写「`consumedRounds` 只承担『本会话内同一轮
只消费一次』，游标只承担『不重放历史』」；`artifacts/B05/m5/r9-reconstructed.md:684` 的
「某轮完成动作只执行一次」也限定在 session.flush 串行链内。原文中的「两个入口只有一个能处理
seq5」是两个入口汇入同一 session 的 `flushChain`，不是两个浏览器会话共享全局一次。

### ④ 五条最高要求逐条表态

1. **功能完整**：seq 684 的 C 串行／并发两模式各会话 `views:[1,1]`、`cursor:"1"`，改前红与改后绿均有原始 stdout；6 条 684 用例全绿。D-01／O-1 按派单不在本单。
2. **模块化**：未新增 import，依赖仍单向 `similarity-session → similarity-model/similarity-api`；状态只在 `createSimilaritySession` 闭包内，未新增模块级可变状态；无 `extends`；产品文件 13785 B，全部代码文件 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：删除游标过滤与 `sawRounds` 旁路，未加兼容层或覆写；会话判重只有一个权威 `consumedRounds`，补取范围只有一个游标。
4. **禁止给不存在的东西加判定**：删除 `sawRounds` 这一旧分支；`consumedRounds` 只覆盖真实的“同会话重放”路径；未在会话层重复校验 `writeSimilarityCursor` 已有的「只增不减」。
5. **必须留下良好修改空间**：产品净改动集中在一个文件与一张会话内 Map；同一事实未多处表示，新增用例与旧用例职责分开，后续修改无需改动装配链。

## 8. 未做（按派单边界）

- D-01、O-1 未触碰。
- 未动 `src/web/main.js`、`WaterfallPage.vue`、`src/web/shell/`、`dist/`、e2e 脚本。
- 未提交、未打 tag；未跑构建。
