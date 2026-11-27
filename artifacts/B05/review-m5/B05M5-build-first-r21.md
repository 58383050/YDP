B05M5_BUILD_REVIEW_FIRST: PASS 3

# B05 M5 施工一审增量 r21（D-01 第四次整改 r28b）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本单只判 r20 §2.4 的 D-01 是否闭合与增量四项（I1—I4）；O-1／C 已在 r20 判闭合，不重开。

## §1 结论

| 项 | 判定 | 一句话 |
|---|---|---|
| D-01 | **闭合** | r11 的「采样 0 吞事件」与 r20 §2.4 的「采样 N 吞该轮」两个漏法均消失；同探针、同输入改前红、改后绿，删除自检两半各自复现原漏法。 |
| I1 改动完备性 | PASS | r28b 施工窗口内产品仓只有 2 个文件被改：`src/web/waterfall/similarity-session.js`（13785→14785 B）与 `tests/integration/waterfall/684-cold-start-baseline.test.js`（11645→15451 B），与报告申报（唯一产品文件＋为该文件补用例）一致，无未申报改动。 |
| I2 红→绿复现 | PASS | 三个反例逐条见 §2.1；每条都有改前红与改后绿的真实输出。 |
| I3 消费端反证 | PASS | 删 `enqueueCompletion` 入队 → 采样 N 漏法复现；游标未建立时提前 `drainPending` → 采样 0 漏法复现（§2.2）。 |
| I4 增量资格 | PASS | 未新增第二水位／第二判重表／第二入口／第二槽：水位仍只 `read/writeSimilarityCursor` 一处，交付判重仍只 `consumedRounds`，公开入口仍只 `flush`（`handleWaterfallEvent` 转发），重试槽仍只 `pendingRefresh`。 |

观察项 3 条（非阻断），见 §5。

## §2 D-01：无游标冷启动时基线/完成事件交错

### 2.1 三条反例：改前红 → 改后绿

三条都用二审/上一轮审核的同一探针、同一输入；「改前」字节取自 `D:\tmp` 的原样副本，未改被测文件。

#### (a) r11 `event-first`（基线采样 0）

探针＝`artifacts/B05/m5/build/probe-r28b-r11behavior.mjs`（正文同 `D:\tmp\b05m5-r20-r11behavior.mjs`，仅把导入重绑到所在仓；已闭合的 O-1 段跳过）。为在仓外副本上跑，用同一文件做了根相对导入的等价副本 `D:\tmp\b05m5-r21-probe-root.mjs`（仅 `../../../../src/` → `./src/`）。

改前（`D:\tmp\b05m5-r18-20261121`，`similarity-session.js` SHA-256 前 12 位 `58D0CCF06BDA`）：

```text
C:\> Set-Location D:\tmp\b05m5-r18-20261121
C:\> node _r21probe.mjs
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
```

`round:[2]`／`notice:[2]`——第 1 轮被吞。**红。**

改后（产品仓）：

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> node artifacts\B05\m5\build\probe-r28b-r11behavior.mjs
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,0,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
```

`round:[1,2]`／`notice:[1,2]`，`since` 内不再出现无游标批次取数 `[1,null,20]`。**绿。**

#### (b) r20 §2.4（基线在轮完成后采样 N）

探针＝`_probe-sample-after.mjs`（仓外副本根）与 `artifacts/B05/m5/build/probe-r28b-sample-after.mjs`（产品仓），两者正文同源。

改前（`D:\tmp\b05m5-r20-20261121`，`similarity-session.js` SHA-256 前 12 位 `2AD89B621D30`，13785 B）：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121
C:\> node _probe-sample-after.mjs
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}
```

`notified:[]`、`cursor:"1"`、`unread:[]`——该轮 `completedSeq=1` 已等于游标，永久落在 `completedSeq > 游标` 之外。**红**（与 r20 §2.4 逐字一致）。

改后（产品仓）：

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> node artifacts\B05\m5\build\probe-r28b-sample-after.mjs
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[[1,1]],"cursor":"1","writes":1,"unread":[]}
```

`notified:[[1,1]]`、`cursor:"1"`、`unread:[]`——该轮交付一次。**绿。**

#### (c) 仓内夹具（`tests/integration/waterfall/684-cold-start-baseline.test.js`）

用**当前产品仓的测试文件**跑在**改前 session 字节**上（`D:\tmp\b05m5-r20-20261121`；同一测试文件，仅换 session；跑后已把副本 session 还原为 `2AD89B…`）。

改前（session `2AD89B…`）：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121
C:\> node --test tests/integration/waterfall/684-cold-start-baseline.test.js
✔ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付
✖ 684 D-01 无游标冷启动基线在轮完成后采样(采样N)：该轮不得被游标排除
✖ 684 D-01 r20 夹具(生产语义采样N=2)：事件轮 2 不被水位排除，早于水位的历史轮不回放
ℹ tests 7 / pass 5 / fail 2
EXIT=1
```

失败点断言：`actual: [], expected: [ 2 ]`（事件轮 2 未交付）。**红。**

改后（产品仓）：

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> node --test tests/integration/waterfall/684-cold-start-baseline.test.js
✔ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付
✔ 684 D-01 无游标冷启动基线在轮完成后采样(采样N)：该轮不得被游标排除
✔ 684 D-01 r20 夹具(生产语义采样N=2)：事件轮 2 不被水位排除，早于水位的历史轮不回放
ℹ tests 7 / pass 7 / fail 0
EXIT=0
```

**绿。**

### 2.2 专门问题 1：上一轮 §2.4 的两个漏法是否都消失

1. **采样 0（事件先到、基线先被处理）**：§2.1(a) 改后 `round:[1,2]`／`notice:[1,2]`／`cursor:"2"`。消失。
2. **采样 N（基线在轮完成后才被服务端取样）**：§2.1(b) 改后 `notified:[[1,1]]`／`cursor:"1"`／`unread:[]`；§2.1(c) 两条采样 N 用例改后绿。消失。

删除自检（I3，变异实测，改后立即还原并核对 SHA-256）：

- 变异 1：`enqueueCompletion` 首行插入 `return;`（丢弃待办）。

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121        # 副本内 session 已换成当前修复版
C:\> node _probe-sample-after.mjs
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}
```

→ 采样 N 漏法复现。

- 变异 2：`if (cursorOf(artistId) != null) {` 之前插入 `if (cursorOf(artistId) == null) await drainPending(artistId);`（基线未建立就排空）。

```text
C:\> node _r21probe.mjs
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,2,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
```

→ 采样 0 漏法复现（`round:[2]`）。

两半删除各自复现一个原漏法，证明「队列」与「基线未建立前不消费」都是必要机件，不是旁路。

### 2.3 专门问题 2：事件入队是否恢复 `m5-plan.md:688`／`:692` 的原文语义

原文（`artifacts/B05/m5-plan.md:692`，逐字）：

> **SSE 完成事件到达即同步写入 `pendingCompletions[artistId]`（按 roundId 去重；只存 roundId、不存 seq，先于 flush 入队）成为待办。**

> **无游标但携 `roundId`（实时 `similarity-complete` 事件）⇒按同一待办规则处理**：先并入 `pendingCompletions`（已存在不重复入队），再由 flush 走同一 `consumeCompletion`——首个实时完成不被基线或游标吞掉。

落地对照（`src/web/waterfall/similarity-session.js` 当前字节）：

- `:34` `const pendingCompletions = new Map(); // artistId -> Set<roundId>`——只存 roundId、不存 seq。
- `:172-176` `enqueueCompletion` 只做 `set.add(roundId)`（按 roundId 去重）。
- `:248` `if (id === artistId && roundId != null && inScope(id)) enqueueCompletion(id, roundId);`——在 `flush(...)` 内、任何 await 之前**同步**入队（先同步入队，再 `flushChain.then(...)`）。
- `:204` 游标未建立时跳过批次与待办；`:231` 游标建立后才 `await drainPending(artistId)`。
- `:180-194` `drainPending` 以 `consumedRounds` 判重、不以游标过滤；`:164` 交付判重仍只 `consumedRounds`。

结论：**是**，恢复为 `:692` 的「先入队、基线未建立不消费、基线建立后按 roundId 排空」语义。

### 2.4 专门问题 3：夹具采样语义与 `src/server/similarity/repository.js` 真实实现

真实实现（`src/server/similarity/repository.js:172-180`）：

```js
listCompletedRoundsAfter(artistId, { afterCompletedSeq = null, limit = 20 } = {}) {
  const max = one('SELECT MAX(completed_seq) AS max FROM similarity_round WHERE artist_id = ?', artistId)?.max ?? null;
  const rows = afterCompletedSeq == null ? [] : all(/* completed_seq > ? */);
  return { rounds: ..., nextCompletedSeq: rows.length ? rows[rows.length - 1].completed_seq : max ?? afterCompletedSeq ?? 0 };
}
```

`max` 在**查询执行时**取（服务端处理时刻）；无游标时 `nextCompletedSeq` 返回该 `max`。即「**服务端处理时采样**」。

夹具（`tests/integration/waterfall/684-cold-start-baseline.test.js:151-175`）对两种语义都显式建模：

- `sampleAt:'issue'`（默认）：`const sampled = { rounds: [], nextCompletedSeq: maxSeq() };` 在 **fetchSince 被调用时**求值，再 `gate.then(() => sampled)`——模拟「基线先被处理、轮后完成」。
- `sampleAt:'release'`：`return baselineGate.then(() => ({ rounds: [], nextCompletedSeq: maxSeq() }));`——`maxSeq()` 在**放行时**求值，与 `repository.js` 同语义。

新增两条（`:257`「采样N」、`:290`「生产语义采样N=2」）都用 `release`，与真实实现一致。默认 `issue` 不是「与实现不一致」，而是另一条同样可达的生产交错（基线先处理完）。结论：采样 N 的夹具与真实实现一致，能证明该漏法闭合；采样 0 的夹具证明的是另一条同样可达的交错。

## §3 I1—I4

### 3.1 I1 改动完备性（PASS）

用同一机检脚本（`D:\tmp\b05m5-r21-manifest.mjs`，口径同 `D:\tmp\b05m5-r18-manifest.tsv`：`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html/.sql/.json`）分别对产品仓与 `D:\tmp\b05m5-r20-20261121` 生成清单：

```text
product  582 files  sha256(dfef04e5…85ac165d)
r20copy  583 files  sha256(343c393a…63da49e846)
```

逐行 diff 得到 `ADDED 0 / DELETED 1 / MODIFIED 13`。其中：

- `DELETED 1`＝`tests/unit/waterfall/_r18-a-noassert.test.js`——只存在于 r20 副本的一次性变异件，非产品文件。
- `MODIFIED 13` 里 11 个测试文件的副本字节与 `D:\tmp\b05m5-r18-20261121` **逐文件 SHA-256 相同**（例：`tests/unit/waterfall/similarity-session.test.js` 两处均 `C9803100F645`、`tests/unit/web/689-document-reorder.test.js` 均 `1B4618D8A2E7`、`tests/unit/waterfall/1041-complete-once.test.js` 均 `1A2B978CA342`）。即 r20 副本是从 r18 镜像播种、这批文件未刷新，属镜像陈旧，不是本轮改动。

本轮真实改动按产品仓 mtime 窗口（> 2026-11-22 02:00，即 r28b 报告 02:06—02:20）界定，恰 2 个文件：

```text
2026/11/22 2:12:19  src\web\waterfall\similarity-session.js                       23808F37D5A2C8E7…  14785 B (13785→14785)
2026/11/22 2:14:58  tests\integration\waterfall\684-cold-start-baseline.test.js  2F016C58010549F9…  15451 B (11645→15451)
```

与报告申报一致（唯一产品文件＝`similarity-session.js`；报告 §二.3／§五明确为该测试文件补 `:231/:257/:290` 三条用例）。无未申报改动。`src/web/main.js` 未动（6336 B，mtime 02:12 之前）。

### 3.2 I2 红→绿复现（PASS）

见 §2.1(a)(b)(c)：三条均用上一轮的同一探针、同一输入，改前红、改后绿。红态确由缺陷引起（不是用例写错）：

- §2.1(a) 的红是 `round:[2]`，即第 1 轮在游标守卫下被丢弃；
- §2.1(b) 的红是 `notified:[]`、`cursor:"1"`，即该轮被基线水位排除；
- §2.1(c) 的红由被测源文件字节决定（同一测试文件、只换 session 字节即 5/7→7/7）。

### 3.3 I3 消费端反证（PASS）

改动只落在唯一消费路径 `flush → flushForArtist → {batch, drainPending}`；`handleWaterfallEvent` 只转发 `flush`（`:235-241`），未新增第二条推进路径。删除自检见 §2.2：删入队 → 采样 N 复现；基线未建立即排空 → 采样 0 复现。两半都不可删。

### 3.4 I4 增量资格（PASS）

- **水位**：仍只 `readSimilarityCursor`（`:39`）与 `writeSimilarityCursor`（`:69`、`:260`）；`writeSimilarityCursor` 自身「只增不减」（`src/web/waterfall/similarity-model.js`），未出现第二个水位变量。
- **判重表**：交付判重仍只 `consumedRounds`（`:164`、`:186`）；`pendingCompletions` 只存 roundId、不存 seq，且只承担「已到达未可消费」的待办状态，`set.add` 只是队列自身去重，不是第二张交付判重表（`m5-plan.md:692` 原文即如此命名与定义）。
- **入口**：公开面仍 `{start, stop, handleWaterfallEvent, flush, subscribeApplied}`；`handleWaterfallEvent` 转发 `flush`，无第二入口。导出面与 r20 字节逐项相同。
- **槽**：重试仍只 `pendingRefresh`（`:32`）、定时器仍只 `refreshRetryTimers`（`:33`）；未新增第二个槽。

## §4 五条最高要求表态（增量面）

### 4.1 功能完整（1）——成立

两个漏法各有可运行证据：`tests/integration/waterfall/684-cold-start-baseline.test.js:231/:257/:290`（绿），§2.1 三条反例改前红/改后绿。相关目录回归：`tests/unit/waterfall`＋`tests/unit/similarity`＋`tests/integration/waterfall`＋`tests/integration/similarity` 共 81 文件 →

```text
ℹ tests 228 / pass 228 / fail 0 / skipped 0
EXIT=0
```

### 4.2 模块化（2）——四子条逐条成立

- **依赖接口不依赖实现**：`similarity-session.js` 只 import `./similarity-model.js`（`readSimilarityCursor`／`writeSimilarityCursor`／`isInScope`）与 `./similarity-api.js`（`fetchSimilarityRound`／`fetchCompletedRoundsSince`）的导出函数，无深引用、无读写他域内部字段。
- **单一职责**：移走「完成事实一次性消费＋视图刷新编排」，`handleWaterfallEvent`／`flush`／`subscribeApplied`／`start` 连同 `consumeRound`／`drainPending`／`enqueueCompletion`／`replayHead` 一起失效（共灭）；本轮新增的 `pendingCompletions` 是该同一问题的待办状态，不是「还…还…」的第二问题。
- **组合优先于继承**：两个改动文件 `rg "\bextends\b"` 均 0；复用走注入（`fetchRound`／`fetchSince`／`storage`／`selectedArtists`／`notify`）与 `subscribeApplied` 事件。
- **状态纪律**：`pendingCompletions` 是 `createSimilaritySession` 闭包内局部状态（`:34`），非全局／模块级；`rg -n "@state-holder" src tests` 0 命中，未新增未登记持有者。
- **20 KB 机检**：钩子扩展名 `>20000 B` **CODE_COUNT=0**；本轮两文件 14785 B／15451 B。

### 4.3 禁止补丁套补丁（3）——成立

本轮不是叠层：删除了 r26b 的游标早退（原 `cursorOf(...) == null → return`）与 `hintRoundId` 兜底（当前 `rg -n hintRoundId src` 0 命中；`deliveredSeqs` 亦 0）。回到 `m5-plan.md:688/:692` 的「到达即入队、基线只写高水位、按 roundId 排空」单点权威；两半删除自检各自复现一个原漏法（§2.2），说明它是必要机件而非兼容层。

### 4.4 禁止给不存在的东西加判定、校验（4）——成立（产品侧）

`enqueueCompletion`／`drainPending` 不导出，无无调用方公开面；`drainPending` 的 `consumedRounds` 命中即出队是队列消费语义，不是对上游不变量的复检；队列有真实消费者（`flush → flushForArtist → :231 drainPending`）。无不可达分支、无「以后可能」回退。逐字偏差见 §5 O-3（不构成新增判定）。

### 4.5 必须留下良好的修改空间（5）——成立（附观察）

待办身份（roundId）、交付判重（`consumedRounds`）、水位（持久游标）、重试（`pendingRefresh`）各只一处；改动集中在 `flushForArtist`（`:196-233`）与 `flush`（`:244-254`）＋两个小函数（`:172`／`:180`）。同一事实未复制到第二处。§5 O-3 记一条「计划措辞 vs 实现路径」的偏差，实测无越过更小 seq／无回放历史（`_r21history.mjs`，见下）。

## §5 观察项（非阻断，3 条）

### O-1（非阻断）：`lateBaselineBench` 的生产判定实参错位，`changed` 恒真

`tests/integration/waterfall/684-cold-start-baseline.test.js` 顶部的 `productionChanged` 按 2 参构造（`new Function('next','selection', …)`，`Function.length===2`），但 `lateBaselineBench` 内以 3 参调用：

```js
const changed = productionChanged(selectionKnown, next, selection);
```

于是 `next` 拿到 `false`、`selection` 拿到数组，`changed` 恒真。这是 r20 §7 O-1a 的结转、未修。

非阻断依据：三条 D-01 用例各只调用一次 `syncSelection`（选择 `[]→[1]`，正确判定下 `changed` 亦为真），断言的对象是 session 行为，不是该布尔。实测（探针 `D:\tmp\b05m5-r21-o1check.mjs`，从 `src/web/main.js` 取同一条表达式、复刻夹具的调用形状）：

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> node D:\tmp\b05m5-r21-o1check.mjs
expression = "next.length !== selection.length || next.some((id, index) => id !== selection[index])"
Function.length = 2
fixture-call [1] vs []   = true
fixture-call [1] vs [1]  = true        ← 错：同一勾选也判「变化」
correct 2-arg [1] vs []  = true
correct 2-arg [1] vs [1] = false
```

### O-2（非阻断）：基线写入游标后不调度 `flush()`，待办等下一次生产入口

r20 §2.5 O-2 结转。基线 `.then`（`similarity-session.js:257-263`）只 `writeSimilarityCursor`，不调 `flush()`。探针（副本内当前修复版 session）：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121
C:\> node _r21noflush.mjs
after-baseline-no-explicit-flush {"notified":[],"cursor":"1"}
after-explicit-flush {"notified":[1],"cursor":"1"}
```

即基线写入后待办仍在队列，下一次 `flush`（挂载／重连／事件／选择变化）才交付。与 `m5-plan.md:692` 的四条生产入口一致，属设计内延迟；D-01 要消除的是「永久漏交付」，已消除。

### O-3（非阻断）：计划写「待办分支不直接赋值游标」，实现经同一 `consumeRound` 赋值

`m5-plan.md:692` 原文：「**待办分支与实时 roundId 分支不直接赋值游标**（它们只把该轮交给 `consumeCompletion`，是否前进由下一次 ② 走查经同一 `advanceCursor` 决定）」。当前 `consumeRound`（`:164`）在交付后无条件 `advanceCursor(artistId, completed.completedSeq)`，待办排空路径也会走到它。

实测未出现该措辞要防的越界：`writeSimilarityCursor` 只增不减，且 `flushForArtist` 先批次（`:204-230`）后待办（`:231`）。构造「基线水位 5、事件轮 3」探针：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121
C:\> node _r21history.mjs
baseline released sample=5 {"notified":[],"cursor":"5"}
flush#1 {"notified":[3],"cursor":"5",...}
flush#2 {"notified":[3],"cursor":"5",...}
```

水位不倒退、历史轮 4／5 未被回放。记为措辞与实现路径的偏差，不影响本单闭合判定。
