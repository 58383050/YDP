# B05 M5 整改 r20-f02：完成消费收归「升序补取批次」一条路径

本单处理一审 r16 的 F-02（`artifacts/B05/review-m5/B05M5-build-first-r16.md` §1／§2.5），
接续 r19 已判定、未落盘的用例设计。方向与权威原文（`artifacts/B05/m5/r9-reconstructed.md:684` §2.6）
一致：**游标只推进到「升序未读列表中已连续处理完的最大 seq」，任一轮失败或未提交即停**。

## §1 结论

- **删掉第二条消费入口**：`handleWaterfallEvent` 不再把 `roundId` 入队后直接 `fetchRound` 并推进游标
  （原 `pendingCompletions` 路径）。事件只作触发：`flush({ artistId, roundId })`。
- **唯一推进链**：`flushForArtist` 固定为「① 重试槽队首 → ② 按游标取升序批次逐轮消费 → ③ 事件轮兜底」。
  ②里每轮成功才 `writeSimilarityCursor(该轮 completedSeq)`；`failed`／`aborted` 立即 return，
  其后的轮（含序号更大者）本轮一律不处理。
- **游标语义只剩一处**：`advanceCursor` 删除 r18 的 `pendingRefresh` 守卫（该守卫既漏 SSE 丢失，
  又让注释与实现说法不一），只写水位；顺序保证由 ② 的逐轮推进承担。

r16 判定的四条形态：场景 X（早轮永久越过）已交付；场景 ①（早轮卡住时重载重复交付后轮）已交付；
§2.3／§2.4（早轮未提交却交付后轮）已按 §684「一律不处理」纠正；跨画师空洞不复发。

## §2 改法（`src/web/waterfall/similarity-session.js`，11,465 B）

| 位置 | 改动 |
|---|---|
| `:9-11` | 头注释改为权威口径（升序列表位置判定、失败即停），删除 r18「有未交付轮时一律不推进」的第二种说法 |
| `:24` | 删 `pendingCompletions` 声明 |
| `:54-61` | 新增 `consumedOf`（本会话已提交的 roundId 集合，唯一用途＝同轮去重）与 `inScope`（范围判据的两处调用点共用） |
| `:63-69` | `advanceCursor` 改为「写水位＋刷新本地缓存」，删去 `pendingRefresh` 守卫 |
| `:71-91` | 新增 `queueForRetry`（失败轮唯一去处：核证未过→verify 槽、只差视图→view 槽）与 `dropRetry` |
| `:93-116` | `replayHead`：只推进队首，队首失败即回 `'failed'`（= 停） |
| `:131-163` | `consumeRound`：核证⇒范围（响应前后各一次）⇒视图应用⇒提交（consumed／游标／通知／出重试槽）。四态返回值 `consumed/skipped/failed/aborted` |
| `:165-188` | `flushForArtist`：重试队首失败即停；`fetchSince(cursor,20)` 升序批次逐轮消费、失败即停；事件轮只在批次为空时按身份核证（批次非空而未含该轮 ⇒ 已被游标越过，丢弃） |
| `:190-205` | `handleWaterfallEvent` 只把完成事件转成一次 `flush({artistId,roundId})`；其它事件返回既有链 |

**删除清单（零残留）**：`pendingCompletions`、`replayPending`、`requeueForVerify`、`commitConsumption`、
`awaitingRetry`、`consumeCompletion`。`rg -n "pendingCompletions|replayPending|consumeCompletion|awaitingRetry|commitConsumption|requeueForVerify" src tests` → 0 命中（EXIT=1）。

## §3 红态（改前代码＝r16，`D:\tmp\b05m5-r16-20261121` 副本原字节，12,734 B）

```
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
✖ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮
✖ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
✖ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮
ℹ tests 7  ℹ pass 4  ℹ fail 3
```

三条失败断言原文：

```
场景 X   AssertionError: 按升序批次交付：早轮不得被越过
         actual: [ 12 ]            expected: [ 11, 12 ]
场景 ①   AssertionError: 早轮未提交即停：后轮本轮不得交付
         actual: [ { roundId: 12, completedSeq: 6, … } ]   expected: []
跨画师    AssertionError: 各画师批次互不含对方轮次
         actual: [ [2,21], [1,12] ]  expected: [ [2,21], [1,11], [1,12] ]
```

日志：`artifacts/B05/m5/build/_r20-red.log`。三条正好对应 r16 §2.5（早轮被越过）、§2.3／§2.4
（早轮未提交仍交付后轮）、§1（换了一种漏法，跨画师同样漏）。原 4 条在 r16 已绿，不构成红态证据。

## §4 绿态（新实现）

**4.1 目标文件 7/7**
```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ ×7
ℹ tests 7  ℹ pass 7  ℹ fail 0  ℹ skipped 0
EXIT=0
```
日志 `_r20-green-1041.log`。

**4.2 引用会话的既有单测 27/27**
```
similarity-session、1041-verify-retry、1041-complete-once、1041-apply-result、1041-session-entry、
688-session-scope、1068-out-of-scope、683-start-no-poll、689-reorder-fact、1068-selection-wiring、
689-document-reorder、689-round-reorder
ℹ tests 27  ℹ pass 27  ℹ fail 0
EXIT=0
```
含「零订阅者不推进游标」「核证连续失败不应用视图」「同轮重放不再应用」「两轮并发互不覆盖」四条硬约束。
日志 `_r20-green-related.log`。

**4.3 真实 HTTP 集成 6/6**
```
689 真实路由返回相似读面… ✔
689 零订阅者不写游标… ✔
689 轮进行中取消勾选… ✔ ｜ 保持勾选… ✔ ｜ 无换序… ✔
689 页片回顶不算重排… ✔
ℹ tests 6  ℹ pass 6  ℹ fail 0
EXIT=0
```
日志 `_r20-green-integration.log`。

**4.4 全量 `node --test`（仓根）**
```
ℹ tests 1219
ℹ suites 0
ℹ pass 1218
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```
（r16 为 1216／1215／0／1；本单新增 3 条，总 +3。）日志 `_r20-node-test.log`。

## §5 变异反证（不是恒真）

把 `flushForArtist` 里 `if (outcome === 'failed' || outcome === 'aborted') return;` 改成只判
`'aborted'`（即「失败不停止、继续处理后轮」），同文件实得：
```
✔ 场景 X  ✔ 跨画师交替且事件缺失
✖ 场景 ①  (actual: [ { roundId: 12, completedSeq: 6 } ] / expected: [])
ℹ tests 7  ℹ pass 6  ℹ fail 1
```
还原后与备份逐字节一致（`B3383E14…C2F8A2`），7/7 复绿。日志 `_r20-mutation-nobreak.log`。
注：场景 X／跨画师两条的守卫点是「批次逐轮推进」本身，删批次循环即退化为 r16（§3 已给实跑）。

## §6 体积、状态纪律、归属

```
CODE_COUNT=0                      # src+tests，钩子扩展名，>20000 B 计数
similarity-session.js 11,465 B    # r16 12,734 B → 减少 1,269 B（删两条路径，非压缩）
1041-cursor-prefix.test.js 15,293 B
node tools/export-contract.mjs    # SNAPSHOT modules=231 seq=29/30 missing=2 state=0
node tools/verify-batch-plan.mjs  # PASS V1–V7
node tools/verify-schedule.mjs    # PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05  # PASS BATCH-TABLE B05
node tools/verify-readers.mjs     # PASS ZERO-READER keys=1095
```
- `extends`：两文件 0 命中。`@state-holder`：0 命中（会话状态仍是 `createSimilaritySession` 闭包实例：
  `cursors`／`consumedRounds`／`pendingRefresh`／`refreshRetryTimers`／`flushChain`／`appliedSubscribers`／`started`）；
  与 `export-contract state=0` 一致。
- 依赖面未变：仍只 import 同层 `./similarity-model.js`、`./similarity-api.js`。

## §7 三个自问（`PLAYBOOK.md` §3.9）

**Q1 这份事实是否已有唯一权威实现？本次是删重复者还是又加一层？**
唯一权威＝`similarity_round.completed_seq`（服务端全局序）＋按画师 `completed_seq > 游标` 的升序补取读面。
缺陷是**前端有第二条消费入口**：SSE 事件把 `roundId` 入 `pendingCompletions` 后直接应用并推进游标，
绕开了「升序未读列表」这一上下文。本单删除该入口（不是加层）：`handleWaterfallEvent` 只剩触发，
推进只发生在 `flushForArtist` 的有序循环里。`consumedRounds` 不是第二份游标——它按 `roundId` 回答
「本会话是否已应用过这一轮」，用于同一轮在重试槽与批次之间只应用一次（既有用例 `1041-complete-once`
与 `similarity-session:78` 直接钉住该语义）；持久水位仍只有 localStorage 的
`similarity_cursor_<artistId>` 一份。

**Q2 删掉本次新加的东西，审核报的反例是否复现？**
复现，且已实测两向：
- 把实现退回 r16 原字节 → §3 三条全红（含 r16 §2.5 的场景 X：`notified` 只剩轮 12、游标 2）。
- 只删「失败即停」一行 → §5 场景 ① 立即红（后轮被交付、断言 `[]` 失败）。
故改的是入口与推进顺序（因），不是给 `max` 打补丁（果）。

**Q3 采用的改法是否与 `684` 整段任何一句冲突？逐句表态**

| §684 原句（摘） | 本实现 |
|---|---|
| 触发＝`kind==='similarity-complete'`，每轮只发一次 | 保留；事件只调 `flush({artistId,roundId})`，不自行判定 |
| 事件进入时调一次 `isInScope`；GET 返回后、`refreshView` 前再调用同一函数 | 保留两处：`flushForArtist:166` 与 `consumeRound:149`／`:151`（同一 `isInScope`，无第二套范围规则） |
| 核对：按事件里的 `artistId,roundId` 取轮，要求同 `roundId` 且 `status==='completed'` | `flushForArtist` 用补取行的 `roundId`，`consumeRound` 只接受 `status==='completed'`；否则进 verify 槽并停 |
| 不以「当前最新轮等于事件轮」为前提 | 保留：不读「最新轮」，只按升序列表消费 |
| 一次性消费的唯一闸门＝`flush` 串行链＋持久游标 | 保留：`flushChain` 串行；游标只在单轮成功提交后写 |
| 先写完成事实并 `notify`，再向已挂载页发 `applied`；视图失败不回滚完成事实 | 顺序仍是「视图应用成功 → 提交（游标/notify）」，与 r16 及 `R2-B06`／`688 零订阅者`／`1041-apply-result` 既有契约一致；本单未改该顺序，见 §9 O-4 |
| 普通更新保位：`similarity-group` 不触发重排 | 未触及（本文件不处理 `similarity-group`） |
| ①无游标⇒取基线（`rounds=[]`＋最大 seq）只写游标、不回放 | 基线落盘仍只在勾选变化入口一处（`:207-219`）；`flush` 无游标时只做基线探询（`fetchSince(artistId,null,20)` 返回空批次）→ 不回放，随后按事件身份核证本轮（否则首次事件会被静默丢弃）。不在 `flush` 里再写一次基线，避免同一事实两个写方（第 5 项） |
| ②有游标 c⇒升序批次逐轮「范围⇒GET⇒完成动作」，每轮成功才推进；任一轮失败或未提交即停 | 逐字实现于 `flushForArtist:171-184`；`consumeRound` 的 `failed`／`aborted` 即停 |
| 游标只推进到「升序未读列表中已连续处理完的最大 seq」；不按数字差 1；绝不按 `max(旧,新)` | 实现为「逐轮成功后写该轮 seq」；无 `max`、无整数连续折叠（`advanceCursor:66-69`） |
| ③整批成功且 `nextCompletedSeq > c` 才继续下一批 | 未实现（既有限制 `limit=20`，见 §9 O-3）；本单未改分页，超出 20 的轮由下一次 flush 从新游标继续，收敛路径不变 |

结论：**无新增冲突**；上表 O-3／O-4 是既有实现与原文的差额，本单未扩大，逐条挂账。

## §8 五项逐条自证

1. **功能完整**：F-02 的四种形态各有可运行证据——场景 X／跨画师见 `1041-cursor-prefix.test.js:260`、
   `:312`（红→绿实跑）；场景 ① 见 `:281`（含重载不重复、恢复后按序各一次）；早轮未提交不得越过后轮
   见 `:110`（`:133` 断言）。全量 1219／1218／0／1。
2. **模块化**：依赖仍单向（会话→同层 model/api），无深引用；单一职责未变（移走「完成事实一次性消费」
   则 `handleWaterfallEvent`／`flush`／`consumeRound`／`replayHead`／`subscribeApplied` 全部失效）；
   无新增 `extends`、无新增模块级可变状态（`export-contract state=0`）；两文件 ≤20 KB，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：删除旧入口而非在旧入口上叠判断；同一规则（游标推进）只剩一个写点
   （`consumeRound` 的提交段），无兼容分支、无覆写链。
4. **禁止给不存在的东西加判定**：未新增公开面；`rounds.length === 0` 兜底有真实触发路径
   （事件轮早于/等于游标时补取列表为空，`1041-apply-result`／`similarity-session:78` 均走该路径）；
   无「以后可能」型回退。
5. **修改空间**：一次改动只动一个入口文件与一个用例文件；游标语义、范围判据、核证判据各自只有一处
   实现（`advanceCursor`／`inScope`／`consumeRound` 的 `status` 判定），失败归槽只有 `queueForRetry` 一处。

## §9 观察项（非阻断，需审核确认）

- **O-1 既有用例的最小收窄（本单唯一动到既有断言的处）**：`tests/unit/waterfall/1041-cursor-prefix.test.js`
  第 2 条原断言「轮 1 视图失败后，轮 2 的完成事件照常应用与通知」（`:133` 旧值 `[2]`、`:121` 旧注释
  「轮 2 应用成功」）。该期望正是 r16 §2.3／§2.4 判为 F-02 未闭合的行为，与 §684「任一轮失败或未提交
  ⇒ 立即停止，其后的轮（含序号更大者）一律不处理」直接冲突；同一用例的前半段（失败不写游标）与后半段
  （重载后 `[1,2]` 各一次、游标 2）原样保留。改动仅 `:121` 注释与 `:133` 一条断言，并**收紧**为规则面，
  未放宽任何断言。其余既有用例 0 改动。
- **O-2 无游标的基线**：`flush` 在游标为空时取基线但不落盘（落盘仍只由勾选变化入口做），理由是
  「同一事实两个写方」与「零订阅者不得写游标」两条既有硬约束；首次完成事件因此不会被静默丢弃。
- **O-3 批次续页**：`flushForArtist` 只取一页（20 条），未实现 §684 ③「整批成功且
  `nextCompletedSeq > c` 才继续下一批」。既有实现同样未做，本单未动；>20 条未读时由下一次 flush 续取。
- **O-4 提交顺序**：§684 字面为「先写完成事实并 `notify`，再发 `applied`」，实现（含本单）为「视图应用
  成功后才提交并 `notify`」，由 `R2-B06`／`688 零订阅者`／`1041-apply-result` 三条既有用例钉住。本单未改，
  若审核认为须按字面调序，应另立单并同步改那三条用例。
- **O-5 残留边界（新会话 + 重复事件）**：若某轮已在**上一会话**交付（游标已到其 seq），同一轮的事件在
  **新会话**里重复到达且补取列表为空，则事件轮兜底路径会再应用一次（同会话内由 `consumedRounds` 拦住）。
  一次性消费的补取路径（F-02 的判据面）不再包含该轮；`completed_seq` 由 `MAX+1` 分配，同轮事件不重复是
  上游契约。此边界未被 r16 探针覆盖，不构成本轮阻断面。

## §10 改动清单（工作树）

```
M src/web/waterfall/similarity-session.js          11,465 B  SHA256 B3383E144CD5C306399503F7BDD047F459E1EB89337A62AD164D65B7F3C2F8A2
M tests/unit/waterfall/1041-cursor-prefix.test.js  15,293 B  SHA256 74BF33BC3F4AADA3E7A01B096C8B519BF740A514FA31D104158625A6962D5C5A
A artifacts/B05/m5/build/report-r20-f02.md
A artifacts/B05/m5/build/_r20-red.log            （r16 红态实跑）
A artifacts/B05/m5/build/_r20-green-1041.log
A artifacts/B05/m5/build/_r20-green-related.log
A artifacts/B05/m5/build/_r20-green-integration.log
A artifacts/B05/m5/build/_r20-node-test.log
A artifacts/B05/m5/build/_r20-mutation-nobreak.log
A artifacts/B05/m5/build/_r20-contract.json      （归属快照，检索索引，不作判据）
```
未提交、未打 tag、未动 `dist/`、未改 e2e 脚本、未改 `WaterfallPage.vue`。
