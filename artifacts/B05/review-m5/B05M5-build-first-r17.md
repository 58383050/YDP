B05M5_BUILD_REVIEW_FIRST: PASS 4

# B05 M5 施工一审增量 r17（r20 整改：F-02）

## §1 结论

- **F-02 闭合**。无阻断。观察项 4（§7）。
- 增量面（相对 r16 候选 577 文件）：`ADDED 0 / REMOVED 0 / MODIFIED 2`，与 r20 报告 §10 一致：
  `src/web/waterfall/similarity-session.js` 12,734 → 11,465 B；
  `tests/unit/waterfall/1041-cursor-prefix.test.js` 10,675 → 15,293 B。
- I1 成立（§2）；I2 成立（§3）；I3 成立（§4）；I4 成立（§5）。
- 五项（增量面）：1 成立（§3.6 各形态实跑）；2 成立（§6：依赖面未变、无 `extends`、`state=0`、
  `CODE_COUNT=0`）；3 成立（§4：删旧入口，游标与通知各只有一个提交点）；4 成立（§4：事件身份
  兜底有真实触发 `C-hint-fallback`）；5 成立（§2：两文件，重排/游标各自单点）。
- 全部运行在仓外副本 `D:\tmp\b05m5-r17-20261121` 内完成；该副本 `src`+`tests` 577 行与产品仓逐行一致
  （同一比对脚本分别跑产品仓与副本，`CURRENT_SHA` 相同）：

```
$ node D:\tmp\b05m5-r17-manifest-vs-baseline.cjs D:\tmp\b05m5-r16-manifest.tsv "D:\program files\tools\codeg-YDP"
CURRENT_SHA 929059885f7f1e8963d7f1f5c36a868e7da23edced387aa9fc547a8e0e9eb0a3
$ node D:\tmp\b05m5-r17-manifest-vs-baseline.cjs D:\tmp\b05m5-r16-manifest.tsv D:\tmp\b05m5-r17-20261121
CURRENT_SHA 929059885f7f1e8963d7f1f5c36a868e7da23edced387aa9fc547a8e0e9eb0a3
```

## §2 I1 改动完备性 —— 成立

基线（r16 候选清单，其自身 SHA-256 即 r16 报告的 `c96212e6…80ec137`）：

```
$ node -e "console.log(require('crypto').createHash('sha256').update(require('fs').readFileSync('D:/tmp/b05m5-r16-manifest.tsv')).digest('hex'))"
c96212e6318e0db5acdedb337ce10bc4fbff1868fea42fcceb987c76a80ec137
```

命令（产品仓逐文件 SHA-256 + 字节数与基线比对）：

```
$ node D:\tmp\b05m5-r17-manifest-vs-baseline.cjs D:\tmp\b05m5-r16-manifest.tsv "D:\program files\tools\codeg-YDP"
```

实际输出：

```
baseline files 577 current files 577
ADDED 0
REMOVED 0
MODIFIED 2
  src\web\waterfall\similarity-session.js  12734 -> 11465
  tests\unit\waterfall\1041-cursor-prefix.test.js  10675 -> 15293
CURRENT_SHA 929059885f7f1e8963d7f1f5c36a868e7da23edced387aa9fc547a8e0e9eb0a3
```

判定：`申报改动集 == 实际字节差异`。r16 判 FAIL 的对象（F-02）有对应改动；`src`／`tests`
无未申报改动。

## §3 I2 红→绿复现 —— 成立

### 3.1 红态：r16 原字节 + 本轮用例

命令（cwd=`D:\tmp\b05m5-r16-20261121`，`src` 为 r16 原字节；仅把本轮用例放入该副本后运行）：

```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
✖ 1041 场景 X：早轮事件丢失时由补取批次按序交付，游标不越过早轮
✖ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
✖ 1041 跨画师交替且事件缺失：批次只含本画师，游标仍到末轮
ℹ tests 7
ℹ pass 4
ℹ fail 3
EXIT=1
```

三条失败的断言原文：

```
AssertionError: 按升序批次交付：早轮不得被越过
    actual: [ 12 ]
  expected: [ 11, 12 ]

AssertionError: 早轮未提交即停：后轮本轮不得交付
    actual: [ { artistId: 1, roundId: 12, reordered: false, completedSeq: 6 } ]
  expected: []

AssertionError: 各画师批次互不含对方轮次
    actual: [ [ 2, 21 ], [ 1, 12 ] ]
  expected: [ [ 2, 21 ], [ 1, 11 ], [ 1, 12 ] ]
```

判定：三条红分别落在 r16 已判的「早轮被越过」（场景 X／跨画师）与「后轮越过未提交早轮」
（场景 ①）两种形态上，不是用例写错。

### 3.2 绿态（本轮字节）

```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ ×7
ℹ tests 7  ℹ pass 7  ℹ fail 0  ℹ skipped 0
EXIT=0
```

### 3.3 既有消费面

```
$ node --test tests/unit/waterfall/similarity-session.test.js tests/unit/waterfall/1041-verify-retry.test.js \
    tests/unit/waterfall/1041-complete-once.test.js tests/unit/waterfall/1041-apply-result.test.js \
    tests/unit/waterfall/1041-session-entry.test.js tests/unit/waterfall/688-session-scope.test.js \
    tests/unit/waterfall/1068-out-of-scope.test.js tests/unit/waterfall/683-start-no-poll.test.js \
    tests/unit/waterfall/689-reorder-fact.test.js tests/unit/web/1068-selection-wiring.test.js \
    tests/unit/web/689-document-reorder.test.js tests/unit/similarity/689-round-reorder.test.js
ℹ tests 27  ℹ pass 27  ℹ fail 0  ℹ skipped 0
EXIT=0
```

```
$ node --test tests/integration/waterfall/689-reorder-ignore-page.test.js \
    tests/integration/similarity/689-reorder-scope.test.js \
    tests/integration/similarity/689-http-sse-contract.test.js
✔ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情
✔ 689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次
✔ 689 页片回顶不算重排：真 HTTP 翻到第 2 页再回第 1 页，通知仍取本轮事实 false
✔ 689 轮进行中取消勾选：本轮重排仍记 true（库／事件／补取通知）
✔ 689 保持勾选：本轮重排记 true（对照）
✔ 689 本轮无换序：取消勾选也不得恒真（反例）
ℹ tests 6  ℹ pass 6  ℹ fail 0
EXIT=0
```

### 3.4 全量

```
$ node --test
ℹ tests 1219
ℹ suites 0
ℹ pass 1218
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```

（r20 报告 §4.4 为 1219／1218／0／1，复跑一致；r16 为 1216，本轮 +3 条。）

### 3.5 变异反证

```
MUTATED_OK count=1
✖ 1041 场景 ①：补取批次早轮失败即停，后轮不交付、重载不重复
  AssertionError: 早轮未提交即停：后轮本轮不得交付
ℹ tests 7  ℹ pass 6  ℹ fail 1
EXIT=1
RESTORED true B3383E144CD5C306399503F7BDD047F459E1EB89337A62AD164D65B7F3C2F8A2
（还原后 7/7 绿）
```

（变异＝把批次循环的「失败即停」改为只停 `aborted`；变异脚本 `D:\tmp\b05m5-r17-mutate.cjs`，
备份与还原哈希见上行 `RESTORED true`。）

### 3.6 r16 判定形态的同一探针复跑（真 SQLite＋真 HTTP 路由＋真会话）

同一探针、同一库形态，只换会话文件字节：

```
=== r16 字节 ===
rounds { r1: 1, r2: 2 }
live    { notified: [ 2 ], cursor: '2' }
reload  { notified: [], cursor: '2' }
reload2 { notified: [], cursor: '2' }

=== r17 字节 ===
rounds { r1: 1, r2: 2 }
live    { notified: [ 1, 2 ], cursor: '2' }
reload  { notified: [], cursor: '2' }
reload2 { notified: [], cursor: '2' }

=== 服务端真值（同环境同库，直读补取读面 afterCompletedSeq=0）===
server-truth [[1,1],[2,2]]
```

其余形态（同一探针源码，仅替换副本根）：

```
A-session1 { notified: [], cursor: '0', seqs: [ 1, 2 ] }        # 早轮视图失败：后轮不越过
A-reload   { notified: [ [ 1, 1 ], [ 2, 2 ] ], cursor: '2' }    # 重载按序补取，各一次
B-session1 { notified: [ [ 3, 1 ], [ 5, 3 ] ], cursor: '3' }    # 跨画师空洞不冻结
B-reload   { notified: [], cursor: '3' }

live    { notified: [ 2 ], cursor: '2' }                        # 早轮 running（非未读完成轮）
reload1 { notified: [], cursor: '2' }                           # 不重复交付

after r1,r2 events { notified: [], cursor: '0' }                # 早轮 GET 瞬时失败
after r3 event     { notified: [ 1, 2, 3 ], cursor: '3' }       # 恢复后按序各一次，无重放

R3-live    { notified: [ 1, 2, 3 ], cursor: '3' }               # r1 事件丢失
R3-reload  { notified: [], cursor: '3' }

B-while-failed  { notified: [], cursor: '0', applies: 0 }       # 两轮同待重试
B-after-recover { notified: [ 1, 2 ], cursor: '2' }             # 恢复后各一次
C               { notified: [ 1, 2, 3 ], cursor: '3' }
```

其中 r16 §2.3／§2.4 的形态（早轮未提交时后轮的完成事件）复跑仍得：

```
after-r1 { notified: [], applies: 1, cursor: '0' }
after-r2 { notified: [], applies: 2, cursor: '0' }
```

判定：该输出**不再构成 F-02 反例**——方案 §2.6 ② 明文要求「任一轮失败或未提交 ⇒ 立即停止，
其后的轮（含序号更大者）一律不处理，下次 flush 从同一游标重试」；r16 旧断言期望的
「后轮照常应用」与该条冲突（见 §5 O-1 的逐字对照）。其余形态输出与 r16 判定所指的缺陷相反。

## §4 I3 消费端反证 —— 成立

删除清单零残留：

```
$ rg -c "pendingCompletions|replayPending|consumeCompletion|awaitingRetry|commitConsumption|requeueForVerify" src tests
（无输出）
EXIT=1
deleted_symbol_files = 0
```

推进/提交符号计数（`rg -o "符号" src/web/waterfall/similarity-session.js | Measure-Object -Line`）：

```
writeSimilarityCursor = 3        # 1 处 import + 两处调用（无游标基线、单轮提交）
advanceCursor         = 2        # 定义 + 单轮提交唯一调用
notify?               = 1        # 单轮提交唯一通知点
consumeRound          = 4        # 定义 + 三个调用方（重试队首、升序批次、批次为空时事件身份）
replayHead            = 3
queueForRetry         = 4
dropRetry             = 3
```

公开面与 r16 相同（四键）：

```
start, stop, handleWaterfallEvent, subscribeApplied
```

「批次为空时按事件身份核取」不是第二套推进：它调用同一个单轮提交函数。证据（补取读面故意隐藏该轮、
`GET /round` 仍为 completed）：

```
C-hint-fallback { notified: [ 1 ], cursor: '1' }
```

判定：删除项在 `src`／`tests` 零命中；无替换为等价第二机件（游标与通知各只有一个提交点，
另一处游标写点是无游标基线）。

## §5 I4 增量资格与 r20 §9 五条 —— 成立

- 仅 2 个代码/用例文件改动；无新增源文件、无新增导出、无公开签名变化（返回对象四键与 r16 相同）、
  无数据结构变化（补取载荷/入参未变）。删掉的是第二条消费入口，不是把测试专用面搬成公开面。
- **O-1（改既有断言）：收紧，不是放宽。** 逐字对照 r16 字节：

```
r16: assert.deepEqual(notified.map((detail) => detail.roundId), [2], '后轮照常应用与通知');
r17: assert.deepEqual(notified, [], '早轮未提交即停：后轮不得越过它交付（方案 §2.6 ②）');
```

  原值 `[2]` 正是 r16 §2.3／§2.4 判为缺陷的「后轮越过未提交早轮」行为，与 §2.6 ② 的
  「其后的轮一律不处理」直接冲突；同用例其余断言（失败不写游标、重载 `[1,2]`）未动。
- **O-2（无游标基线）**：`writeSimilarityCursor` 计数显示基线写点仍只一处（勾选变化入口）；
  §4 的 `C-hint-fallback` 显示批次读面为空时仍按事件身份核取一次，未丢弃首次完成事件。
- **O-3（批次续页）**：见 §7 O-1（25 轮未读只交付 20）。
- **O-4（提交顺序）**：`notify?` 仍是视图应用成功之后的单点；与 §2.6 字面「先 notify 再 applied」
  的顺序不同，既有三条用例钉住现行顺序（r20 报告 §9 O-4 已登记）。见 §7 O-3。
- **O-5（跨会话重复事件）**：见 §7 O-2 的实跑。

判定：增量资格成立；五条观察项已逐条落到实跑或既有口径，未发现新增的第二套事实。

## §6 gate 复核（全部自跑）

```
$ node --test                      # 见 §3.4
ℹ tests 1219  ℹ pass 1218  ℹ fail 0  ℹ cancelled 0  ℹ skipped 1   EXIT=0

CODE_COUNT=0                       # src+tests，钩子扩展名 >20000 B
similarity-session.js          11,465 B
1041-cursor-prefix.test.js     15,293 B
WaterfallPage.vue              18,536 B

$ node tools/verify-batch-plan.mjs            # EXIT=0
PASS V1–V7
$ node tools/verify-schedule.mjs              # EXIT=0
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05       # EXIT=0
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs               # EXIT=0
PASS ZERO-READER keys=1095

node tools/export-contract.mjs --out D:\tmp\b05m5-r17-contract.json
SNAPSHOT modules=231 seq=29/30 missing=2 state=0
  missing seq: 124,125

$ rg -c "@state-holder" src
（无输出）
EXIT=1

$ rg -c "extends" src/web/waterfall/similarity-session.js tests/unit/waterfall/1041-cursor-prefix.test.js
（无输出）
EXIT=1
```

判定：全绿；`state=0` 与代码无 `@state-holder` 一致；两文件未新增继承。

## §7 观察项（非阻断）

- **O-1 分页不续批（存量）**：25 条升序未读、单次完成事件：

```
D-25 { delivered: 20, first: 1, last: 20, cursor: '20' }
```

  方案 §2.6 ③「整批成功且 `nextCompletedSeq > c` 才继续下一批」未实现；第 21—25 条等下一次
  flush（下一次完成事件／勾选变化）。r16 同样只取一页，属既有差额（r20 报告 §9 O-3 已登记）。

- **O-2 跨会话重复完成事件会再通知（存量边界）**：

```
B-first            { notified: [ 1 ], cursor: '1' }
B-dup-after-reload { notified: [ 1 ], cursor: '1' }
```

  需要上游重复投递同一轮完成事件；服务端 SSE 无历史回放、方案 §2.6 约定每轮只发一次。
  r20 报告 §9 O-5 已登记，本轮未改。

- **O-3 提交顺序（存量）**：`notify?` 单点出现在视图应用成功之后；方案 §2.6 字面为
  「先写完成事实并 notify，再向已挂载页发 applied」。既有 `688 零订阅者`／`1041-apply-result`
  等用例钉住现行顺序，r20 报告 §9 O-4 已登记。

- **O-4 补取触发点只有完成事件与勾选变化（存量）**：

```
$ rg -c "flush\(" src/web
src/web\shell\error-report.js:3
src/web\waterfall\similarity-session.js:3
EXIT=0

$ rg -c "flush" src/web/waterfall/WaterfallPage.vue
（无输出）
EXIT=1

$ rg -c "onopen|reconnect|addEventListener\(.open" src/web/shell/panel-stream.js
（无输出）
EXIT=1
```

  页面挂载与 SSE 重连都不触发 flush（`WaterfallPage.vue` 无 flush 调用、
  `panel-stream.js` 无 open/reconnect 回调）；断线期内完成的轮不会因「回页／重连」立即补取，
  要等下一次完成事件或真实勾选变化。游标不会越过它（下一次触发仍从同一游标补取），故不构成
  F-02 的永久漏取；与 §2.6「WaterfallPage mount、SSE 重连都只调 flush」的字面差额属既有实现。
