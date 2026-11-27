B05M5_BUILD_REVIEW_FIRST: FAIL 3

# B05 M5 施工一审增量 r23（r30 归因单）

范围：只判 r30 是否闭合 r22 §2「红绿成立但删除自检不成立」。D-01／S-02／S-03 的功能红绿已在 r22 判成立，本单不重开。

## §1 结论

FAIL 3。r22 §2 要求的「删除自检」仍未成立：一条被申报删除的改动还在字节里，两条改动没有进入矩阵，还原装置对三行（U2／U6／ALL）已跑不通。

| 判据 | 结论 |
|---|---|
| 1 矩阵覆盖本轮全部改动 | 不成立（§2）：漏 `rows.sort` 删除与 `queueForRetry` 早退结构 |
| 2 仍有「还原后无任何反例变红」的行 | 不成立（§3）：U8 行无红证且改动未删 |
| 3 整组还原逐字复现 r12 红态 | 结论成立（§4.4），但报告提供的装置不可复跑（§4.1—§4.3） |
| 4 装回终态三条绿＋三条升序断言未放宽 | 成立（§5） |
| 5 五条最高要求 | 1／3／4／5 不成立，2 成立（§6） |

阻断项（详见 §7）：

1. U8 申报「已删」，字节仍为 r29 形式（§3）。
2. `rows.sort` 删除未进入还原矩阵，且它是 `m5-plan.md:689`／`:692 ④` 升序排队的唯一执行点（§2）。
3. `R30_UNIT=ALL`／`U2`／`U6` 均抛 `pattern count 0`，矩阵主行与整组结论不可复跑（§4）。

## §2 判据 1：矩阵覆盖

### 2.1 本轮实际改动只有 4 处

命令：

```
git diff --no-index --unified=3 -- "D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js" "src/web/waterfall/similarity-session.js"
```

实际输出（仅 `+`/`-`/`@@` 行，节录）：

```
@@ -81,13 +81,14 @@ export function createSimilaritySession({
+      pendingRefresh.set(artistId, rows);
+      return;
-    rows.sort((left, right) => left.roundId - right.roundId);
@@ -127,8 +128,6 @@ export function createSimilaritySession({
-    // 无挂载订阅者：定时器暂停、补跑槽保留，下次 mount 的 flush 先重放（方案 §2.6 ④）。
-    if (appliedSubscribers.size === 0) return;
@@ -222,29 +221,32 @@ export function createSimilaritySession({
-    for (;;) {
+    if (cursorOf(artistId) != null) {
+      for (;;) {
...
+      await drainPending(artistId);
```

即本轮相对 r22 基线只做了四件事：

| # | 改动 | 矩阵是否覆盖 |
|---|---|---|
| 1 | `queueForRetry` 新增 `pendingRefresh.set(...); return;` 早退结构 | **无对应行** |
| 2 | `queueForRetry` 删除 `rows.sort((left, right) => left.roundId - right.roundId);` | **无对应行** |
| 3 | `scheduleRetry` 删除 `appliedSubscribers.size === 0` 门控 | U4 行（确实已删，§7 O-4 复验无红证） |
| 4 | `flushForArtist` 批次循环包进 `if (cursorOf(artistId) != null)` 并在尾部加 `await drainPending` | U6 行（但该行还原装置当前跑不通，§4） |

### 2.2 遗漏项的可复现证据

```
> Select-String -Path "D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js" -Pattern "rows\.sort"

D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js:90:    rows.sort((left, right) => left.roundId - right.roundId);
```

```
> Select-String -Path "src/web/waterfall/similarity-session.js" -Pattern "rows\.sort"

（无输出）
```

矩阵 8 行（U1—U8）逐行对照上表，第 1、2 项没有任何一行覆盖；报告的《死改动清单》与《五项表态》也均未提及 `rows.sort`。

### 2.3 该遗漏不是纯文字问题

`artifacts/B05/m5-plan.md:689` 原文（节录）：

```
核对 GET 失败与刷新失败共用同一 pendingRefresh[artistId]（按 artistId 的有序待重放列表，元素 {roundId, attempts, phase:'verify'|'view'}，按 roundId 升序排队、同一 roundId 不重复入列…
```

`artifacts/B05/m5-plan.md:692` ④ 原文（节录）：

```
成功的元素出队、失败则递增 attempts 并按同一升序重排下一次
```

而当前代码只剩注释在宣示该不变量：

```
> Select-String -Path "src/web/waterfall/similarity-session.js" -Pattern "槽内顺序"

105: // 重试槽只推进队首：队首失败即停，槽内顺序即该画师升序未读列表的位置顺序。
```

判定：判据 1 不成立——矩阵未覆盖本轮全部改动（漏 2 处），且被删掉的正是 `pendingRefresh` 重试槽「按 roundId 升序排队／重排」的唯一执行点（`m5-plan.md:689`／`:692 ④`），同时代码注释 `:105` 仍宣称该顺序成立。

## §3 判据 2：仍有「还原后无红证」的改动留在终态

### 3.1 报告申报

`report-r30-attrib.md`《死改动清单（已删）》：

```
| U8 queueForRetry attempts 不叠加（fixed 是叠加语义） | 死改动，已删 | 单还原 20/20 绿；唯一差分 S-03 timers 5000→10000 不是 r12 反例红 |
```

《五项表态》第 4 条亦写「删除 U4/U8 后…死改动清零」。

### 3.2 字节实测：U8 未删

命令与输出：

```
> 对 r22 基线 / 当前 / fixed 三份文件各取 "const nextAttempts" 行

D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js => const nextAttempts = existing ? existing.attempts + 1 : attempts;
src/web/waterfall/similarity-session.js                      => const nextAttempts = existing ? existing.attempts + 1 : attempts;
artifacts/B05/m5/build/similarity-session.fixed.js           => const nextAttempts = (existing?.attempts ?? attempts) + 1;
```

当前字节与 r22 基线（r29 形式）逐字相同，与 fixed（叠加语义）不同 ⇒ U8 描述的那处改动仍在终态，报告「已删」与字节不符。

对照 U4（确实删了）：

```
> Select-String -Path <r22 基线> -Pattern "appliedSubscribers\.size === 0"
48:    if (appliedSubscribers.size === 0) return false;
131:    if (appliedSubscribers.size === 0) return;

> Select-String -Path "src/web/waterfall/similarity-session.js" -Pattern "appliedSubscribers\.size === 0"
48:    if (appliedSubscribers.size === 0) return false;
```

### 3.3 该行确实「还原后无任何反例变红」

命令：

```
$env:R30_UNIT='U8'; node artifacts\B05\m5\build\r30-run-stub.mjs
```

实际输出（节录，11 行全绿态）：

```
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[10000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[10000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
U8_PROBE_EXIT=0
```

与绿态（无还原）唯一差别是 `timers` 由 `[5000]` 变 `[10000]`，没有任何 r12 反例转红——与报告自述一致。

### 3.4 判定

判据 2 原文：「矩阵中是否仍有『还原后无任何反例变红』的行？有就判未闭合。」

- 有：U8 行；
- 且该行描述的改动仍在终态（§3.2），报告声称的删除未发生。

判定：不成立。

## §4 判据 3：整组还原

### 4.1 报告提供的整组还原入口已跑不通

命令：

```
$env:R30_UNIT='ALL'; node artifacts\B05\m5\build\r30-run-stub.mjs
```

实际输出（节录）：

```
Error: R30 revert U6: pattern count 0: "      if (!(cursorOf(artistId) > cursor)) break;\n    }\n  }"
    at load (file:///D:/program%20files/tools/codeg-YDP/artifacts/B05/m5/build/r30-revert-hook.mjs:307:17)
Node.js v24.21.0
ALL_EXIT=1
```

### 4.2 逐行还原同样有两行跑不通

```
U1 => EXIT=0 | D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
U2 => PATTERN_FAIL: Error: R30 revert U2: pattern count 0: "      const resolved = new Set();\n      let stop = null;\n      for (const rou
U3 => EXIT=0 | D-no-next ... got:[2,1]（S03-first timers:[] → S-03 红）
U5 => EXIT=0 | （探针不红；报告称红在用例游标断言）
U6 => PATTERN_FAIL: Error: R30 revert U6: pattern count 0: "      if (!(cursorOf(artistId) > cursor)) break;\n    }\n  }"
U7 => EXIT=0 | D-no-next ... got:[]（红）
```

`U8` 见 §3.3（可跑、无红）。即矩阵 8 行里，U2（S-02＋D-01 的主行）与 U6（D-01 交付序主行）在交付字节上已无法复跑。

### 4.3 报告引用的 `r30-revert-ALL.txt` 早于终态字节

```
r30-revert-ALL.txt   mtime 2026/11/22 05:15:58
src/web/waterfall/similarity-session.js  mtime 2026/11/22 05:46:23
```

两份 txt 与 `r30-red-fixed.txt` 逐行相同：

```
SHA256 21AEAFFDD2AF5ECF502E43F6A17512D5EF2DAB368EAB9F9898958C2BF4EAC75B  r30-revert-ALL.txt
SHA256 21AEAFFDD2AF5ECF502E43F6A17512D5EF2DAB368EAB9F9898958C2BF4EAC75B  r30-red-fixed.txt
Compare-Object 差异数 = 0
```

但该 txt 产生于终态字节落盘前 30 分钟，不能作为当前字节的整组还原证据。

### 4.4 等价复现：整文件替换 = r12 红态逐字

用「整组还原」的等价形式（把模块整体换回 `similarity-session.fixed.js`）复跑同一探针：

```
node artifacts\B05\m5\build\probe-r30-red-fixed.mjs
```

```
D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[1,2],"notices":[1,2],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,6,20],[1,6,20]],"got":[6],"notices":[6],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
RED_EXIT=0
```

与 `B05M5-build-second-r12.md:51—79` 的红态逐行相同（`reads`／`got`／`notices`／`cursor`／`timers` 全部一致）。

### 4.5 判定

- 整组还原的**结论**成立：整文件替换后三条反例逐字复现 r12 红态（§4.4）。
- 报告提供的还原**装置**不成立：`R30_UNIT=ALL` 与 U2／U6 单行还原均抛 `pattern count 0`（§4.1—§4.2），报告引用的 ALL 证据早于终态字节（§4.3）。

判定：判据 3 的结论成立，但其证据链不可复跑——计入 §1 的 FAIL（详见 §7 缺陷 3）。

## §5 判据 4：终态绿与三条升序断言

### 5.1 装回终态后三条绿

```
node artifacts\B05\m5\build\r30-run-stub.mjs
```

```
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[5000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
GREEN_EXIT=0
```

与 `B05M5-build-second-r12.md` 要求的三条绿态一致。

用例侧（本单自跑三个反例文件）：

```
node --test tests/integration/waterfall/684-cold-start-baseline.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/unit/waterfall/1041-verify-retry.test.js
```

```
ℹ tests 20
ℹ pass 20
ℹ fail 0
TESTS_EXIT=0
```

### 5.2 三条升序断言未被本轮触碰

r22 基线清单与当前清单逐行比对，`src`＋`tests` 只有 `similarity-session.js` 一个文件不同：

```
src/web/waterfall/similarity-session.js  4eb764c74c88...b1cc1a  15157  =>   (当前)
src/web/waterfall/similarity-session.js  7d22c0cc3b68...a18c0aa  15204  <=
DIFFCOUNT=2
```

（比对后再跑一次全量清单生成：`{"count":582,...}`，与证取开始时的清单 `Compare-Object` 差异数 0，取证期间 `src`／`tests` 未漂移。）

即本轮没有改任何 `tests/` 文件，三条升序断言维持 r22 §3 判定（收紧）的原样：

```
684-cold-start-baseline.test.js:251: assert.deepEqual(notified.map((fact) => fact.roundId), [2, 1], '第 2 轮（待办）先交付，第 1 轮由批次补交');
684-cold-start-baseline.test.js:274: assert.deepEqual(notified.map((fact) => fact.roundId), [2, 1], '待办 2 交付，批次补交第 1 轮');
1041-cursor-prefix.test.js:277:  assert.deepEqual(notified.map((detail) => detail.roundId), [12, 11], '待办先交付，批次补交早轮 11');
1041-cursor-prefix.test.js:334:  assert.deepEqual(notified.map((detail) => [detail.artistId, detail.roundId]), [[2, 21], [1, 12], [1, 11]], '各画师批次互不含对方轮次');
```

判定：判据 4 成立（绿态成立、升序断言未放宽）。

## §6 五条最高要求表态

| # | 要求 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整（可运行证据） | 不成立 | 归因矩阵的 U8 行没有对应删除（§3），U2／U6／ALL 的还原证据当前不可复跑（§4）。三条反例本身的红→绿可运行（§4.4／§5.1），但本单的交付物是「归因」，其证据链断裂 |
| 2 | 模块化四子条 | 成立 | 接口依赖：改动只在 `similarity-session.js` 单文件，无新增 import／导出面（§5.2 manifest 只此一文件）；单一职责：`advanceCursor`／`consumeRound`／`flushForArtist`／`queueForRetry` 各归一问，移走任一问题其余输出不变；组合优先：`extends` 命中 0；状态纪律：`@state-holder` 全仓 0 命中，改动全在 `createSimilaritySession` 闭包内 |
| 2（20 KB 机检） | 单文件 ≤20000 B | 成立 | `CODE_COUNT=0`；`similarity-session.js` 15157 B |
| 3 | 禁止补丁套补丁 | 不成立 | `m5-plan.md:689`／`:692 ④` 的「按 roundId 升序排队／重排」原由 `rows.sort` 实现，本轮删除后只剩注释 `:105` 宣示，规则与实现分处两地且不一致（§2.3） |
| 4 | 禁止给不存在的东西加判定 | 不成立 | U8 描述的改动无任何反例红证，报告称已删而字节仍保留（§3）——即保留了一处无证据的差异 |
| 5 | 必须留下良好的修改空间 | 不成立 | 同一事实两处表示：`queueForRetry` 的升序不变量写在注释 `:105`，实现已删（§2.3）；归还矩阵本身不能覆盖包含它在内的全部改动（§2.1） |

## §7 观察项

### 缺陷 1（阻断）：U8 申报已删但字节仍在

- 缺陷一句话：`report-r30-attrib.md` 把 U8（`queueForRetry` 的 attempts 语义）列为「死改动，已删」，终态代码仍是 r29 形式。
- 可复现步骤：
  ```
  Select-String -Path "D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js","src/web/waterfall/similarity-session.js","artifacts/B05/m5/build/similarity-session.fixed.js" -Pattern "const nextAttempts"
  $env:R30_UNIT='U8'; node artifacts\B05\m5\build\r30-run-stub.mjs
  ```
- 期望 vs 实际：期望终态为 fixed 形式 `(existing?.attempts ?? attempts) + 1`（报告称已删）；实际为 `existing ? existing.attempts + 1 : attempts`，与 r22 基线逐字相同；U8 单还原 11 行无任何 r12 反例转红（仅 `timers` 5000→10000）。
- 对应最高要求：1（可运行证据与申报不符）、4（保留无证据的差异）。

### 缺陷 2（阻断）：矩阵未覆盖 `rows.sort` 删除

- 缺陷一句话：本轮删除了 `rows.sort((left, right) => left.roundId - right.roundId);`，矩阵 8 行与《死改动清单》均无对应记录。
- 可复现步骤：
  ```
  git diff --no-index --unified=3 -- "D:\tmp\b05m5-r22-20261121\src\web\waterfall\similarity-session.js" "src/web/waterfall/similarity-session.js"
  Select-String -Path "src/web/waterfall/similarity-session.js" -Pattern "rows\.sort"
  ```
- 期望 vs 实际：期望每一处新增／修改都有「还原后哪条反例变红」的行；实际漏 2 处（`rows.sort` 删除、`queueForRetry` 早退结构新增），且被删的是 `m5-plan.md:689`／`:692 ④` 要求的升序排队的唯一执行点。
- 对应最高要求：5（同一事实两处表示：注释 `:105` 宣称升序、实现不再保证）、3（规则唯一实现被删除后只剩注释）。

### 缺陷 3（阻断）：逐行还原与整组还原当前跑不通

- 缺陷一句话：交付的 `r30-revert-hook.mjs` 对 U2／U6 及 `ALL` 抛 `pattern count 0`，矩阵主行与整组结论无法用交付字节复跑。
- 可复现步骤：
  ```
  $env:R30_UNIT='ALL'; node artifacts\B05\m5\build\r30-run-stub.mjs
  $env:R30_UNIT='U2';  node artifacts\B05\m5\build\r30-run-stub.mjs
  $env:R30_UNIT='U6';  node artifacts\B05\m5\build\r30-run-stub.mjs
  ```
- 期望 vs 实际：期望还原后输出 r12 红态；实际 `Error: R30 revert U6: pattern count 0: ...` / `R30 revert U2: pattern count 0: ...`，`ALL_EXIT=1`。报告引用的 `r30-revert-ALL.txt` mtime 05:15:58 早于终态字节 05:46:23，不能作为当前字节的证据。
- 对应最高要求：1（落地须有可运行证据；证据不可复跑）。

### 非阻断观察

- O-1 整组还原的结论本身成立：用整文件替换 `similarity-session.fixed.js` 复跑，11 行与 `B05M5-build-second-r12.md:51—79` 逐字相同（§4.4）。
- O-2 三条升序断言本轮未改（`tests/` 与 r22 基线逐字相同），维持 r22 的「收紧」判定（§5.2）。
- O-3 U5 行探针不红、仅用例层红（游标断言），与报告自述一致；单还原 U5 时 S-03 探针为 `timers:[5000]`（绿）。
- O-4 U4 行已按报告删除：基线 `appliedSubscribers.size === 0` 两处，当前只剩 `:48` 一处；U4 单还原全绿。
- O-5 U8 的「唯一差分 `timers` 5000→10000」在探针上可复现，但该差分不是 r12 三反例判定面。
