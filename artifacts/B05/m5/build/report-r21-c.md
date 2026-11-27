# B05 M5 施工 · 二审 r10 反例 C 整改报告（r21-c）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

本单只处理反例 C（一次广播、两会话共享同一持久游标，已交付轮在第二会话再次应用并通知）。
A／B／D 未触碰。

## 1. 反例与判据

二审 r10 §C（`artifacts/B05/review-m5/B05M5-build-second-r10.md:102-110`）：

```text
one-broadcast {"version":"r17","frames":[1,1],"notice":[[[1,1]],[[1,1]]],"cursor":"1","secondWrites":[],"secondReads":[["since",1,1,20],["round",1,1]]}
```

判定 FAIL：「第二会话已从水位 1 补取空列表，仍交付该轮。旧符号消失与单次持久消费是两项判断。」

消失标准（本单判据）：一次广播、两个会话共享同一持久游标、两侧都注册了成功的视图回调；第一会话提交游标后，第二会话处理其收到的同一帧 → 该轮只交付一次（第二会话不得再通知、不得再应用）。

## 2. 改前红（原始 stdout）

探针 `artifacts/B05/m5/build/probe-r21-c.mjs`（自写 74 行；真持久存储＋两会话＋单次广播，未抄审核脚本）：

```text
$ node artifacts/B05/m5/build/probe-r21-c.mjs
one-broadcast {"version":"r17","frames":[1,1],"notice":[[10],[10]],"views":[1,1],"cursor":"1","delivered":[["A",10],["B",10]]}
PROBE RED
EXIT=1
```

落盘 `probe-r21-c-red.txt`。与 r10 §C 逐字段一致：两帧、两侧各通知一次、第二会话各应用一次、游标 1。

正式用例 `tests/unit/waterfall/684-single-broadcast.test.js` 红态（`r21-c-red-tests.txt`）：

```text
✖ 684 一次广播两会话共享游标：第一会话提交后第二会话不再交付同一轮
✖ 684 后建会话收到同一帧：游标已覆盖该轮即不交付
✔ 684 游标未覆盖的轮仍按事件身份交付一次（闸门不误杀）
ℹ tests 3 / pass 1 / fail 2
```

## 3. 根因（对原件，不对方案自洽）

规则原文 `artifacts/B05/m5/r9-reconstructed.md:683`（第 684 行整段）：「一次性消费的唯一闸门＝session.flush 串行链＋持久游标」「某轮完成动作成功后其 completedSeq 已 ≤ 游标，任何后续事件/重连都不再包含它」「不另设组件内去重表、不建第二份轮次权威」。

改前实现有两处偏离，且**两处都各自足以让反例 C 复现**：

| # | 位置（改前） | 偏离 |
|---|---|---|
| ① | `similarity-session.js:203` | hint 兜底只按「批次为空」判，**不核对该轮是否已被持久游标覆盖**。第二会话的批次为空（水位 1 起无未读），于是按事件身份消费了已交付的轮。 |
| ② | `similarity-session.js:26,34-37` | `cursors` Map 首次读取后缓存持久值，另一会话提交后本会话仍读旧值；即使加了游标闸门，也会读到过期的 0。 |

`consumedRounds`（改前 `:27`）是会话内去重表：同一持久存储上的第二会话看不到它，正是 684 明令「不另设组件内去重表」的那一份状态，且它对反例 C 完全无效。

## 4. 改法

唯一改动文件：`src/web/waterfall/similarity-session.js`（12892 B → 13092 B）。

- `:12-13` 注释写明唯一闸门就是持久游标，会话不存副本、不设去重表。
- `:34-36` `cursorOf` 每次从持久存储读，删除 `cursors` Map 缓存（②）。
- `:146-150` `consumeRound` 核证通过后按持久游标判定：`completedSeq ≤ 游标` ⇒ `'skipped'`，不应用、不通知、不写游标（①）。
- `:28` 删除 `consumedRounds` Map 与其访问器 `consumedOf`：其职责被持久游标完整取代，同一问题不再有两份状态。
- `:158` `advanceCursor` 去掉回写缓存那一行；`handleSelectionChanged` 基线写入（`:227`）同理。

闸门位置在范围判据之后、视图应用之前：范围已变的轮仍走 `'aborted'`（不消费、不写游标），不被误判为「已提交」。

### 4.1 对 684 整段逐句表态

| 684 原句 | 表态 |
|---|---|
| 一次性消费的唯一闸门＝flush 串行链＋持久游标 | 不冲突，且是本改法的直接依据：闸门就是持久游标，`consumedRounds` 已删除。 |
| 某轮完成动作成功后其 completedSeq 已 ≤ 游标，任何后续事件/重连都不再包含它 | 不冲突，这是本单实现的正是这一句：`completedSeq ≤ 游标` ⇒ `'skipped'`。 |
| 不另设组件内去重表、不建第二份轮次权威 | 不冲突：删掉了 `consumedRounds`，只留持久游标一份。 |
| ①无游标⇒取基线只写游标、不回放 | 不冲突，未改该分支；`cursor == null` 时闸门不生效（探针与用例均从游标 0 起）。 |
| ②有游标 c⇒循环取升序 `completedSeq > c` 的批次，逐轮按序 | 不冲突，批次路径未改；其轮一律 `> 游标`，不会命中新闸门。 |
| 每轮成功后才把游标推进到该轮的 completedSeq | 不冲突，`advanceCursor` 仍在视图应用成功之后。 |
| 任一轮失败或未提交 ⇒ 立即停止 | 不冲突，`'failed'`/`'aborted'` 仍立即 `return`；`'skipped'` 不是失败，批次内继续。 |
| ③整批成功且 nextCompletedSeq > c 才继续下一批 | 不冲突，r21-B 的续批循环未改。 |
| 游标只推进到「升序未读列表中已连续处理完的最大 seq」 | 不冲突，推进点仍只在 `consumeRound` 成功提交处。 |
| 绝不按 max(旧,新) 越过未处理的更小 seq | 不冲突，闸门只做「≤ 游标即跳过」，不做任何跨写。 |
| 重连补 5 后 6 已被游标判为已处理，完成动作只执行一次 | 不冲突，正是本闸门；用例 `684 后建会话收到同一帧` 钉住。 |
| 游标只是 completedSeq 高水位，不是轮状态、不是第二完成权威 | 不冲突：闸门只读游标做「已提交」判定，完成事实仍来自 `fetchRound` 的 `status === 'completed'`。 |
| 不补发通知 | 不冲突：`notify` 仍只在真提交后调用一次，`'skipped'` 路径不通知。 |
| 唯一补取/消费路径＝`session.flush`，不设第二条推进路径 | 不冲突：未新增入口，闸门在既有 `consumeRound` 内。 |

## 5. 改后绿（原始 stdout）

```text
$ node artifacts/B05/m5/build/probe-r21-c.mjs
one-broadcast {"version":"r17","frames":[1,1],"notice":[[10],[]],"views":[1,0],"cursor":"1","delivered":[["A",10]]}
PROBE GREEN
EXIT=0
```

落盘 `probe-r21-c-green.txt`。判据三项全中：交付恰一次、第二会话通知 0、第二会话应用 0。

```text
$ node --test tests/unit/waterfall/684-single-broadcast.test.js
✔ 684 一次广播两会话共享游标：第一会话提交后第二会话不再交付同一轮
✔ 684 后建会话收到同一帧：游标已覆盖该轮即不交付
✔ 684 游标未覆盖的轮仍按事件身份交付一次（闸门不误杀）
ℹ tests 3 / pass 3 / fail 0
```

## 6. 删掉新加的东西，反例 C 是否复现

两处改动各自建变异体，其余与生产实现逐字相同：

```text
$ node artifacts/B05/m5/build/mutant-r21-c/probe-mutant.mjs     # 闸门改为 if (false)
mutant {"notice":[[10],[10]],"views":[1,1],"delivered":[["A",10],["B",10]]}
MUTANT RED — 反例 C 复现

$ node artifacts/B05/m5/build/mutant-r21-c2/probe-mutant.mjs    # 恢复游标 Map 缓存
mutant {"notice":[[10],[10]],"views":[1,1],"delivered":[["A",10],["B",10]]}
MUTANT RED — 反例 C 复现
```

落盘 `mutant-red-r21-c.txt`、`mutant-red-r21-c2.txt`。两处都是必要改动，不是「改一处就够」的重复表示。

## 7. 用例（`tests/unit/waterfall/684-single-broadcast.test.js`，3803 B）

| 用例名 | 钉的义务 | 实现位置 |
|---|---|---|
| `684 一次广播两会话共享游标：第一会话提交后第二会话不再交付同一轮` | 反例 C 本体：第二会话不得再通知、不得再应用 | `similarity-session.js:146-150`、`:34-36` |
| `684 后建会话收到同一帧：游标已覆盖该轮即不交付` | 第一会话提交后才接上的订阅边同样被挡 | `similarity-session.js:34-36`（不缓存） |
| `684 游标未覆盖的轮仍按事件身份交付一次（闸门不误杀）` | 闸门不吞掉未提交的轮 | `similarity-session.js:150` |

红态可复现：前两条在改前实现上 fail（§2）；第三条改前改后均 pass，钉的是边界而非同一断言。

### 7.1 被同步的旧用例（夹具违反数据契约，非放宽断言）

改后 waterfall 目录 3 条旧用例 fail，全部是夹具不满足真实契约，按原件修正夹具、断言不变：

- `tests/unit/waterfall/1041-complete-once.test.js:10,14`、`1041-session-entry.test.js:12,16`：原 `storage: { getItem: () => null, setItem: () => {} }` —— 游标永不落地，「已提交」无处可读。改为真持久 Map。
- `tests/unit/waterfall/1041-session-entry.test.js:49`：`since` 行缺 `completedSeq`，闸门无法比较；补上本轮 `completedSeq: 6`。
- `tests/unit/waterfall/similarity-session.test.js:82-85`（`688 零订阅者` 用例）：两轮共用 `completedSeq: 9`，而服务端 `completeRound` 是 MAX+1、逐轮唯一。改为 9／10，末断言（`:110`）相应改为 `'10'`。

这三处都是「夹具输入不是真实域输入」，修正后断言强度不变（仍是「不得重复应用／不得重复通知／游标恰写一次」）。

## 8. 全量 `node --test` 末四行

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`gate-node-test-r21-c.txt`）：

```text
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 33609.0094
```

完整计数 `tests 1142 / pass 1141 / fail 0 / skipped 1`。改前基线 1139 条（1142 − 本单新增 3 条）。

## 9. gate 与结构自证

```text
CODE_COUNT=0                                  # src,tests 内 >20000 B 的代码文件数
SESSION_BYTES=13092 / TEST_BYTES=3803         # 均 < 20000
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1097
SNAPSHOT modules=231 seq=29/30 missing=2      # missing seq: 124,125（机检判不涉及）
```

逐项自证：

1. **功能完整**：反例 C 判据三项由 §5 stdout 与 3 条用例名钉住；seq 684 原有用例文件（`684-batch-continuation`、`684-recovery-entry`、本文件）全绿，未丢覆盖。
2. **模块化**：依赖仍单向 `session → model/api`，未新增 import；无 `extends`；`@state-holder` 登记未变（`state=0`，本文件本来就不是持有者）；新增逻辑是纯读＋比较。`similarity-session.js` 13092 B < 20000 B；用例纯 stub，不碰 DOM。
3. **禁止补丁套补丁**：未新增文件、未加旁路或兼容层；删除的 `consumedRounds` 是被持久游标取代的第二份状态，不是叠一层。「同一轮是否已提交」现在只有一处权威实现（`consumeRound` 的游标比较）。
4. **禁止给不存在的东西加判定**：未新增公开面（`Object.keys(session)` 仍为五项，`1041-session-entry` 用例钉住）；闸门只覆盖「按事件身份进入」这一条真实路径，批次路径的轮恒 `> 游标`、不会命中，未写不可达分支；无「以后可能」的回退。
5. **修改空间**：净改动 −2 张 Map（`cursors`、`consumedRounds`）＋1 处 3 行判定；「已提交」这一事实从两处表示（Map＋游标）收敛为一处。

## 10. 回答派单指定问题（PLAYBOOK §3.9）

**① 持久游标之外若还需一份「本会话已消费」集合，它与游标的分工是什么？两份状态会不会各自回答同一个问题？**
不需要，本单正是把这份集合删掉。改前的 `consumedRounds` 与持久游标回答的完全是同一个问题（「该轮完成动作是否已提交」），而且答得更差：它只覆盖本会话，跨会话就失效——反例 C 就是这么漏的。684 明令「不另设组件内去重表」。删掉后只有持久游标一份权威，跨会话共享正是反例 C 要求的语义。

**② 删掉你新加的东西，反例 C 是否复现？**
是，两处各自都复现（§6 两份 mutant stdout）。不是「改一处就够」的冗余：闸门缺了就没有判定，缓存留着就判到过期值。

**③ 改法在 684 整段里是否与任何一句冲突？**
无冲突，逐句表态见 §4.1。特别是「某轮完成动作成功后其 completedSeq 已 ≤ 游标，任何后续事件/重连都不再包含它」——这句不是本改法的约束，而是本改法的规格：闸门就是它的实现。

## 11. 未做（按派单边界）

- A／B／D 三条反例未触碰。
- 未动 `WaterfallPage.vue`、`src/web/shell/`、`dist/`、e2e 脚本；未提交、未打 tag。
- 未跑 e2e（本单未要求；改动只在单测可达的装配面上，`node --test` 已覆盖两会话与边界）。
