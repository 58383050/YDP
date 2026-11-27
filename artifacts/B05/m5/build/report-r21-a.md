# B05 M5 整改 r21：二审 r10 反例 A（改既有断言时同时移除后轮可成功的输入）

处理对象：`artifacts/B05/review-m5/B05M5-build-second-r10.md` §A。
判据（本单唯一标准）：改后的该条用例在旧实现
`D:\tmp\b05m5-r16-20261121\src\web\waterfall\similarity-session.js`（12,734 B）上必须**红**，
在当前实现（11,465 B）上必须**绿**。

## §1 结论

- 反例 A **已闭合**：`1041 单画师缺口` 在旧实现红（`server.fetched.includes(2)` 为真），当前实现绿。
- 只动 `tests/unit/waterfall/1041-cursor-prefix.test.js`；`src/` 零改动（`similarity-session.js` 仍 11,465 B）。
- 改动四处：假服务端加一个 `fetched` 记录（`:36`、`:39`、`:51`），第 2 条用例加一条断言（`:137`）。
- 输入未变：仍为同画师两轮、游标 0、两条正确完成事件、视图回调恒失败；没有为了让它红去改输入或时点。

## §2 为什么原来那条断言没有区分力

r20 把第 2 条用例的断言从「轮 2 照常通知 `[2]`」改成「后轮零通知 `[]`」。但两版实现里
**视图失败轮都不发通知**，所以 `notified === []` 在旧实现上同样成立，断言恒真。

旧实现的缺陷形态不是「通知了后轮」，而是「**去核取并处理了后轮**」：它把事件塞进
`pendingCompletions`，`flushForArtist` 里按 `queue` 逐条 `fetchRound` 并 `consumeCompletion`，
失败只回重试槽，循环继续跑后面的轮。通知在 `commitConsumption` 里，视图失败就走不到那里，
所以缺陷在 `notified` 上不可见，只在「取了几次轮」上可见。

## §3 改动（`tests/unit/waterfall/1041-cursor-prefix.test.js`）

```js
// :36   const fetched = []; // 每次 GET 核取的轮；「后轮不得越过未提交早轮」只能从这里看见
// :39     fetched,
// :51     fetched.push(roundId);
// :137  assert.equal(server.fetched.includes(2), false, '后轮事件只重试早轮：后轮一律不处理（方案 §2.6 ②）');
```

断言位置在第 2 条用例「轮 2 事件处理完」之后，语义是：轮 1 视图失败、游标仍 0，轮 2 的事件
只能用来重试轮 1，不得让轮 2 被核取。这是 §684 ②「任一轮失败或未提交 ⇒ 立即停止，其后的轮
（含序号更大者）一律不处理」的可观察面。

## §4 双向实跑

### 4.1 旧实现（红）

旧实现用解析钩子指向 r16 字节副本，用例文件是仓库里的当前字节：

```powershell
node --import ./artifacts/B05/m5/build/r21-hooks.mjs --test tests/unit/waterfall/1041-cursor-prefix.test.js
```

stdout 末段（完整日志 `_r21-old.log`）：

```text
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✖ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
✖ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮
✖ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
✖ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮
ℹ tests 7
ℹ pass 3
ℹ fail 4
EXIT=1

✖ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
  AssertionError [ERR_ASSERTION]: 后轮事件只重试早轮：后轮一律不处理（方案 §2.6 ②）
    actual: true,
    expected: false,
```

其余三条红是 r16 既有的缺陷形态（早轮被越过、后轮越过未提交早轮、跨画师批次漏轮），
与 r20 报告 §3 的三条一致，本单未改动它们。

钩子确实换了实现（否则上面这份红不成立）：

```powershell
node --import ./artifacts/B05/m5/build/r21-hooks.mjs artifacts/B05/m5/build/r21-hookcheck.mjs
node artifacts/B05/m5/build/r21-hookcheck.mjs
```

```text
USES_OLD_IMPL true
LEN 9472
USES_OLD_IMPL false
LEN 8171
```

### 4.2 当前实现（绿）

```powershell
node --test tests/unit/waterfall/1041-cursor-prefix.test.js
```

```text
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
✔ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮
✔ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
✔ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
EXIT=0
```

### 4.3 周边回归与体积

```text
similarity-session、1041-verify-retry、1041-complete-once、1041-apply-result、1041-session-entry、
688-session-scope、1068-out-of-scope、683-start-no-poll、689-reorder-fact
ℹ tests 19  ℹ pass 19  ℹ fail 0
EXIT=0

1041-cursor-prefix.test.js  15,575 B
CODE_COUNT=0（src+tests，钩子扩展名 >20000 B）
src/web/waterfall/similarity-session.js  11,465 B（未改）
```

## §5 三个自问（`PLAYBOOK.md` §3.9）

**Q1 旧实现上的红，是缺陷本身还是我又动了输入？**

缺陷本身。输入与原用例逐项相同：同画师 7 两轮、游标 `0`、两条正确完成事件、`apply` 恒 `false`。
唯一新增的是对 `fetchRound` 的**观测**（记录被核取的 `roundId`），不改任何返回值、时序或调用顺序。

同一输入、不经测试框架，直接对两版实现字节取证：

```powershell
node artifacts/B05/m5/build/r21-old-input.mjs r16
node artifacts/B05/m5/build/r21-old-input.mjs r17
```

```text
SAME_INPUT {"version":"r16","applies":3,"notified":[],"cursor":"0"}
SAME_INPUT {"version":"r17","applies":2,"notified":[],"cursor":"0"}
```

即：旧实现在这两条事件后调用了 3 次视图应用（轮 1 事件 1 次、轮 1 重试 1 次、轮 2 1 次），
而当前实现同输入只有 2 次（轮 1 事件 1 次、轮 2 事件仅重试轮 1 1 次），轮 2 从未被核取。
红点是「核取了轮 2」，不是「通知了轮 2」——
这正是 A 描述的能力缺失：原断言只看 `notified`，看不见这条越界。

**Q2 删掉新加的东西，反例 A 是否复现？**

复现。把 `:137` 这条断言去掉、其余不动，在旧实现上重跑该用例：

```text
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
ℹ tests 7  ℹ pass 4  ℹ fail 3
```

该用例回到绿，只剩 r16 原有的三条红——即 r20 交付时的状态，A 完整复现。

**Q3 与原文 `684` 整段是否一致？逐句表态**

| `artifacts/B05/m5/r9-reconstructed.md:684` 原句 | 本断言 |
|---|---|
| 唯一补取/消费路径＝`session.flush({artistId, roundId?})`，不设第二条推进路径 | 一致：断言只看 `fetchRound` 核取面，不引入第二条路径或第二个观测入口 |
| ② 有游标 c ⇒ 循环取升序 `completedSeq > c` 的批次，逐轮按序「范围判据⇒GET 核对⇒完成动作」 | 一致：断言钉的正是「轮 1 未完成时轮 2 不得进入 GET 核对」 |
| 每轮成功后才把游标推进到该轮的 completedSeq | 一致：同用例 `:138` 仍断言游标停在 `0`，未改动 |
| 任一轮失败或未提交 ⇒ 立即停止，其后的轮（含序号更大者）一律不处理，下次 flush 从同一游标重试 | 一致：`:137` 就是这句话的可运行形式；`:143—145` 的重载段仍断言从 0 补取 `[1,2]` |
| ③ 整批成功且 nextCompletedSeq > c 才继续下一批 | 未触及（本用例只两轮、一页内）；该差额仍在 r20 §9 O-3 挂账 |
| 游标只推进到「升序未读列表中已连续处理完的最大 seq」，绝不按 max(旧,新) | 未触及；`:138` 只断言失败时不推进 |
| 不补发通知 | 一致：`:136` 仍断言 `notified === []`，本单未放宽 |

结论：新增断言是 §684 ② 的直接可运行形式，与整段无冲突；未新增任何原文没有的判定。

## §6 五项逐条自证

1. **功能完整**：反例 A 的判据面（旧红／新绿）有双向实跑（§4.1／§4.2），断言位置 `:137`、
   用例名 `1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次`。目标文件 7/7 绿、周边 19/19 绿。
2. **模块化**：只改用例文件；`src/` 零改动，依赖方向、导出面、状态持有者均未变；
   `CODE_COUNT=0`，本文件 15,575 B ≤ 20 KB。
3. **禁止补丁套补丁**：没有新增第二套实现或旁路；`fetched` 是既有 `fetchRound` 替身的观测数组，
   不是第二个核取入口，产品代码里也没有对应物。
4. **禁止给不存在的东西加判定**：初版曾在「轮 1 事件之后」加一条 `fetched.includes(2) === false`，
   但那一刻轮 2 尚未完成、任何实现都不可能核取它，属恒真断言，已删除（见 §2 与 §5 Q2 的对照实跑）。
   留下的 `:137` 在旧实现上确实为真、在当前实现上为假，有真实区分力。
5. **修改空间**：一处观测数组 + 一条断言，改动面 4 行；`fetched` 与 `rows`／`failing` 同属一个假服务端，
   没有把同一事实在别处再表示一遍。

## §7 交付清单

```
M tests/unit/waterfall/1041-cursor-prefix.test.js   15,575 B
A artifacts/B05/m5/build/report-r21-a.md
A artifacts/B05/m5/build/r21-hooks.mjs              红态解析钩子（把会话模块指向 r16 字节副本）
A artifacts/B05/m5/build/r21-hookcheck.mjs          钩子生效自检
A artifacts/B05/m5/build/r21-probe.mjs              行为探针（两版 × 三种成功时点）
A artifacts/B05/m5/build/r21-old-input.mjs          旧实现同输入取证
A artifacts/B05/m5/build/_r21-old.log               旧实现红态原始 stdout
A artifacts/B05/m5/build/_r21-new.log               当前实现绿态原始 stdout
A artifacts/B05/m5/build/_r21-related.log           周边 19 条回归
```

未改 `src/`、未提交、未打 tag、未动 `dist/`。
