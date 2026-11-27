B05M5_BUILD_REVIEW_FIRST: FAIL 1

# B05 M5 施工一审增量 r20（二审 r11 三整改：D-01／O-1／C）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本单只判 r11 的 D-01／O-1／C
整改是否闭合、I1—I4 增量四项、五条最高要求逐条表态；其余已闭合项不重开。

## §1 结论

| 项 | 判定 | 一句话 |
|---|---|---|
| D-01 | **未闭合（阻断 1）** | r11 的「基线采样 0」反例已绿；但同一规则「无游标冷启动、基线/事件交错」的兄弟输入（基线在轮完成之后才被服务端采样）仍永久漏交付该轮，且不依赖任何后续入口。 |
| O-1 | 闭合 | `src` 内 `selectionKnown` 0 命中；删项前后四种输入外部输出全同（`externalEqual:true`），删除自检（装回该项）复现「空基线多一次空订阅、外部无差异」。 |
| C | 闭合（r11 的「两会话合计一次」期望为越界要求） | 按需求原文「`consumedRounds` 只承担本会话内同一轮只消费一次，游标只承担不重放历史」判定；r27 去掉「游标当过滤器」后串行 `views:[1,1]`。 |

| 增量项 | 判定 | 依据 |
|---|---|---|
| I1 改动完备性 | PASS | 相对 r18 基线：ADDED 2、MODIFIED 14、REMOVED 0，与三份报告申报集逐项一致，无未申报改动。 |
| I2 红→绿复现 | PASS | 三条 r11 反例用同一探针、同一输入：改前红、改后绿，逐字成立（见 §2—§4）。 |
| I3 消费端反证 | PASS | 删掉的 `sawRounds`／`!sawRounds`／`completedSeq <= cursor` 全仓 0 命中；三处删除自检均复现反例（§2.3／§3.3／§4.2）。 |
| I4 增量资格 | PASS | 无第二水位、第二判重表、第二入口、第二槽；游标只经 `writeSimilarityCursor` 一处写，消费入口只有 `flush`（§5.4）。 |
| 最高要求 1 功能完整 | **不成立** | D-01 规则在新增反例下仍漏交付完成轮（§2.4）。 |
| 最高要求 2 模块化 | 成立 | 见 §6.2（含四子条与 20 KB 机检）。 |
| 最高要求 3 禁止补丁套补丁 | **不成立** | D-01 的 guard 不是对「基线水位不得吞事件」的根因修正，而是把「采样 0 漏第 1 轮」换成「采样 N 漏该轮」（§2.4）。 |
| 最高要求 4 禁止给不存在的东西加判定 | 成立（产品侧） | 产品 `src` 无 `selectionKnown`；三处新增判据均有真实触发路径。测试侧残留单列观察项（§7 O-1a）。 |
| 最高要求 5 修改空间 | 部分成立 | C／O-1 单点改动合格；D-01 guard 依赖「基线必然采样 0」这一未保证前提，后续改动会被牵动（§2.4）。 |

## §2 D-01：无游标冷启动时基线/完成事件交错

### 2.1 r11 原反例（同一探针、同一输入）：改前红

探针＝从 `artifacts/B05/review-m5/B05M5-build-second-r11.md`「可复现命令」段逐字抽出的 `$r11Behavior`
（落盘 `D:\tmp\b05m5-r20-r11behavior.mjs`，11263 B，SHA-256 `2cced1a0…f45fe7bf`）。
改前字节＝`D:\tmp\b05m5-r18-20261121`（`similarity-session.js` `58d0ccf0…` 13092 B、`main.js` `e67a133e…` 6673 B）。

```text
C:\> Set-Location D:\tmp\b05m5-r18-20261121
C:\> Get-Content -Raw D:\tmp\b05m5-r20-r11behavior.mjs | node --input-type=module -
D-pending-baseline {"mode":"event-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
D-pending-baseline {"mode":"baseline-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
```

`event-first` 只交付第 2 轮（`round:[2]`、`notice:[2]`）——与 r11 §D-01 逐字一致。**红。**

### 2.2 同探针、同输入：改后绿

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> Get-Content -Raw D:\tmp\b05m5-r20-r11behavior.mjs | node --input-type=module -
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,0,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,0,20],[1,2,20]],"round":[1,2,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
```

`event-first` 两轮按升序各交付一次（`round:[1,2]`、`notice:[1,2]`）；`since` 内不再出现无游标批次取数
`[1,null,20]`。**绿。**

> 说明：同一段探针在 C／D 之后含 O-1 变异步骤，改后 `main.js` 已无 `!selectionKnown ||`，
> 该步骤抛 `Error: wrong source`（EXIT=1）。C／D-01 段在抛错前已完整输出；O-1 另用 §3 的探针判定。

### 2.3 删除自检（删掉本轮新加的东西）

把 `src/web/waterfall/similarity-session.js:175` 的 guard 临时禁用，改前反例逐字复现：

```text
guard lines:
175: if (false && cursorOf(artistId) == null) return;
=== D-01 probe with guard disabled ===
D-baseline-race {"mode":"event-first",...,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,...}
```

guard 是 r11 反例消失的直接原因，不是旁路。**删除自检成立。**

### 2.4 阻断：基线在轮完成之后才被采样时，该轮永久漏交付

同一规则（§2.6 ①「无游标取基线只写游标、不回放」）的兄弟输入：无持久游标 → 选择变更发出基线 GET
（服务端尚未处理）→ 该画师一轮完成并发出 SSE → 客户端事件 flush（此时游标仍 null）→ 服务端处理基线 GET，
`nextCompletedSeq` 采样到该轮（`MAX(completed_seq)`，`src/server/similarity/repository.js:173`）→ 写游标。

**可复现命令**（探针 `D:\tmp\b05m5-r20-20261121\_probe-sample-after.mjs`，真 `migrate`＋真
`createSimilarityRepository`＋真 `createSimilaritySession`；基线在放行时采样，与生产「服务端处理时才取 MAX」同型）：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121        # 当前产品字节
C:\> node _probe-sample-after.mjs
event-while-baseline-pending {"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}
after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}

C:\> # 换回改前 session 字节（58d0ccf0…），同探针、同输入
C:\> Copy-Item D:\tmp\b05m5-r18-20261121\src\web\waterfall\similarity-session.js src\web\waterfall\similarity-session.js -Force
C:\> node _probe-sample-after.mjs
event-while-baseline-pending {"reads":[[1,null,20],[1,null,1],[1,null,20],[1,null,20],[1,1,20]],"notified":[[1,1]],"cursor":"1","writes":1}
after-baseline-sample-1 {"reads":[...,[1,1,20],[1,1,20]],"notified":[[1,1]],"cursor":"1","writes":1,"unread":[]}
```

**期望**（`artifacts/B05/m5-plan.md:692`）：「**无游标但携 `roundId`（实时 `similarity-complete` 事件）⇒
按同一待办规则处理**……**首个实时完成不被基线或游标吞掉**」；同文件 `:928` 拒绝方案明列
「用游标 `>=` 过滤待办——基线水位吞掉后到事件（r13 S-01）」。原始规则 `GM-301`（`GM_F06.json`）
「全部完成后提示『当前勾选画师相似度检索完成』」；`GM-320` 要求完成状态合并为唯一准确通知。

**实际**：`notified: []`、`cursor: "1"`、`unread: []`——该轮 `completedSeq=1` 已等于游标，
此后任何 `completedSeq > 游标` 的批次都不再包含它，**永久漏交付**，完成提示永不触发。
改前字节在同一输入下交付了该轮（`notified:[[1,1]]`），故这是本轮 guard 引入的新漏法，不是既存缺陷。

同一缺陷在 D-01 用例夹具里的直接复现（把夹具的基线采样改为生产语义「处理时取 MAX」，其余不动）：

```text
C:\> Set-Location D:\tmp\b05m5-r20-20261121
C:\> node --test --test-name-pattern="D-01" tests/integration/waterfall/684-cold-start-baseline.test.js
✖ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付
  AssertionError [ERR_ASSERTION]: 第 1、2 轮按升序各交付一次
  + actual - expected
  + []
  - [ 1, 2 ]
ℹ tests 1 / pass 0 / fail 1
EXIT=1
```

同一夹具在改前 session 上先红在更早断言（`actual [2]` vs `expected []`）——两次红是同一规则的两个漏法：
改前漏「采样 0 时的第 1 轮」，改后漏「采样 N 时的该轮」。

**缺陷一句话**：r26b 的 `cursorOf(...) == null → return` 依赖「基线必然采样到完成之前的水位」，而基线取数
按服务端处理时刻取 `MAX(completed_seq)`；当轮在基线被处理前完成时，事件 flush 被丢弃、基线又把游标推到该轮，
该轮从此落在 `completedSeq > 游标` 之外。

**对应最高要求**：1（功能完整——规则在可达输入下不落地）、3（禁止补丁套补丁——guard 把一种漏法换成另一种，
未按「基线水位不得吞事件」的根因实现单点权威）。

### 2.5 关联观察（非阻断）：基线写入后没有下一次 flush 的保证

即便按 r11 的原始输入（基线采样 0），基线 `.then` 写游标后并不调度 `flush()`：

```text
C:\> node _probe-no-next-flush.mjs
after-baseline-no-explicit-flush {"sampled0":0,"reads":[[1,null,1]],"notified":[],"cursor":"0","unread":[1,2]}
```

`notified:[]`／`unread:[1,2]`：D-01 用例里的 `await session.flush()`（注释「下一个生产入口」）在代码侧没有对应
调度者；生产上要等下一次 SSE／重连／选择变更。此点不单独计阻断（§2.4 已足以阻断），记为观察项 O-2。

## §3 O-1：`main.js` 首项 `!selectionKnown ||` 的删除

### 3.1 改前红（装回该项）

`artifacts/B05/m5/build/probe-r26a-o1.mjs` 逐版从文件抽取 `const changed = …` 原文求值，驱动同一生产装配。
“before”＝`artifacts/B05/m5/build/main.js.before-r26a`（含 `selectionKnown`），“after”＝当前 `src/web/main.js`：

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> node artifacts\B05\m5\build\probe-r26a-o1.mjs
O1 {"mode":"cold","externalEqual":true,"signals":[1,1],"before":{...,"signals":1},"after":{...,"signals":1}}
O1 {"mode":"no-cursor","externalEqual":true,"signals":[1,1],...}
O1 {"mode":"known-real","externalEqual":true,"signals":[0,0],...}
O1 {"mode":"empty","externalEqual":true,"signals":[2,1],"before":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":2},"after":{"since":[[1,0]],"roundReads":[[1,11]],"notified":[11],"cursor":"1","signals":1}}
SUMMARY {"externalEqualAll":true,"signals":{"cold":[1,1],"no-cursor":[1,1],"known-real":[0,0],"empty":[2,1]}}
```

**红**：首项无独立外部行为；首个基线为空时只多一次空集合订阅（`signals 2→1`），零读取／零写入／零交付。

### 3.2 改后绿

```text
C:\> rg -n "selectionKnown" src
RG_EXIT=1          # 0 命中
```

四项输入 `externalEqual:true`；`empty` 模式订阅次数由 2 降为 1，其余外部输出不变。**绿。**

### 3.3 删除自检（装回本轮删掉的项）

在副本里把 `selectionKnown` 声明／首项／置真装回 `src/web/main.js`，跑对照探针
（`D:\tmp\b05m5-r20-20261121\_o1-selfcheck.mjs`）：

```text
CURRENT_USES_TERM false RE_ADDED_USES_TERM true
O1 {"mode":"cold","externalEqual":true,"signals":[1,1],...}
O1 {"mode":"empty","externalEqual":true,"signals":[1,2],"current":{...,"signals":1},"reAdded":{...,"signals":2}}
```

装回即复现「空基线多一次空订阅、外部差异为零」。**删除自检成立。**

## §4 C：两会话共享游标

### 4.1 改前红（同 r11 探针、同输入）

```text
C:\> Set-Location D:\tmp\b05m5-r18-20261121
C:\> Get-Content -Raw D:\tmp\b05m5-r20-r11behavior.mjs | node --input-type=module -
C {"mode":"old-serial",...,"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C {"mode":"serial",...,"views":[1,0],"notice":[[1],[]],"cursor":"1","writes":1}
C-before-completion {"mode":"overlap","views":[1,1],"cursor":"0","writes":0}
C {"mode":"overlap",...,"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
```

`serial` 第 2 会话 `views:[1,0]`、`notice:[[1],[]]`——共享游标先写导致丢轮。**红。**

### 4.2 改后绿 + 删除自检

```text
C:\> Set-Location "D:\program files\tools\codeg-YDP"
C:\> Get-Content -Raw D:\tmp\b05m5-r20-r11behavior.mjs | node --input-type=module -
C {"mode":"serial",...,"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C {"mode":"overlap",...,"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
```

`serial`／`overlap` 两会话各应用各交付一次。**绿。**

删除自检：把 r27 删掉的「游标当过滤器」整行装回（副本），同探针：

```text
C:\> node …（副本，similarity-session.js 加回 completedSeq <= cursor ⇒ skipped）
C {"mode":"serial",...,"views":[1,0],"notice":[[1],[]],"cursor":"1","writes":1}
```

装回即复现 `views:[1,0]`。**删除自检成立。**

### 4.3 专门问题：r11 的「两会话合计只交付一次」有没有原文

**没有。** 逐行检索 `artifacts/B05/m5-plan.md:683—692` 与 `artifacts/B05/m5/r9-reconstructed.md:684`
以及两文件全文（`rg -n "跨会话|两个应用会话|合计只|跨标签"` → `RG_EXIT=1`），唯一相关表述是：

- `m5-plan.md:688`：「`consumedRounds` 只承担『**本会话内**同一轮只消费一次』，游标只承担『不重放历史』」；
- `m5-plan.md:692`：同句；
- `r9-reconstructed.md:684`：「重连补 5 后 6 已被游标判为已处理，**完成动作只执行一次**」（指同一会话重连内）。

两文件都未写「两个应用会话合计只交付一次」。故 r11 §C 的该期望是**越界要求**；但 r27 修的
「`completedSeq <= 游标 ⇒ skipped`」本身违反 `m5-plan.md:688`「**不以游标为过滤器**」，
是真实缺陷，已由 r27 修掉。**C 判闭合。**

## §5 I1—I4

### 5.1 I1 改动完备性

相对 r18 基线 `D:\tmp\b05m5-r18-manifest.tsv`（580 文件，SHA `b8fb6f02…445`）：

```text
BASE 580 b8fb6f02bb69ac073bee7bb515c9e9604fc8241e033e86211236c67e1bcda605 CURRENT 582 d62750301f99968303d70b838c014bc4fde8e5c32e940dc50c9b8689892e00ae
ADDED ["tests/integration/waterfall/684-cold-start-baseline.test.js","tests/integration/waterfall/684-shared-cursor-broadcast.test.js"]
REMOVED []
CODE_COUNT 0
```

MODIFIED 14 个：`src/web/main.js`、`src/web/waterfall/similarity-session.js`，
`tests/integration/waterfall/{684-cold-start-baseline,689-reorder-ignore-page}.test.js`、
`tests/integration/similarity/689-http-sse-contract.test.js`、
`tests/unit/waterfall/{684-single-broadcast,688-session-scope,689-reorder-fact,1041-complete-once,1041-session-entry,1041-verify-retry,similarity-session}.test.js`、
`tests/unit/similarity/689-round-reorder.test.js`、`tests/unit/web/{689-document-reorder,1068-selection-wiring}.test.js`。
与 `report-r26a-o1.md`、`report-r26b-d01.md` §3.1、`report-r27-c.md` 的申报集逐项一致。**PASS。**

### 5.2 I2 红→绿复现

三条 r11 反例已各用同一探针、同一输入复跑（§2.1—§2.2、§4.1—§4.2）。D-01：改前 `round:[2]`→改后
`round:[1,2]`；C：改前 `serial views:[1,0]`→改后 `[1,1]`；O-1：装回项 `signals:[2,1]`→删除后
`src` 0 命中且 `externalEqual:true`。**PASS**（但 D-01 的兄弟输入另计 §2.4 阻断）。

### 5.3 I3 消费端反证

```text
rg -n --fixed-strings "sawRounds"            src tests  → RG_EXIT=1（0）
rg -n --fixed-strings "!sawRounds"           src tests  → RG_EXIT=1（0）
rg -n --fixed-strings "completedSeq <= cursor" src tests → RG_EXIT=1（0）
rg -n "selectionKnown" src                                → RG_EXIT=1（0）
```

`consumedRounds` 仅存于 `src/web/waterfall/similarity-session.js:31/149/160`（会话内唯一判重账）；
其去重确由 `consumedRounds` 承担（`:149-150` 命中即 `skipped`），不是把原「游标过滤」改名。
`advanceCursor`（`:65-66`）与基线写入（`:234`）都走同一 `writeSimilarityCursor`（`similarity-model.js:27`）。
三处删除自检均复现原反例（§2.3／§3.3／§4.2）。**PASS。**

### 5.4 I4 增量资格

- 第二水位：`writeSimilarityCursor` 是唯一写入口（`similarity-model.js:27`），`cursorOf` 是唯一读入口（`:36-37`）。
- 第二判重表：只有会话内 `consumedRounds`（`:31`）；`pendingRefresh`（`:29`）是重试槽，非判重表。
- 第二入口：`flush`（`:219-226`）是唯一补取/消费入口；公开面仍 `start/stop/handleWaterfallEvent/flush/subscribeApplied`，`flush` 有真实读者 `src/web/shell/stream-wiring.js:17`、`src/web/waterfall/WaterfallPage.vue:190`。
- 第二槽：无。
- 新增导出：无（`similarity-session.js` 的返回对象键集未变）。**PASS。**

## §6 五条最高要求表态

### 6.1 功能完整（1）——不成立

D-01 的 r11 反例闭合，但 §2.4 的可复现反例（`notified:[]`、`cursor:"1"`、`unread:[]`）证明同一规则在可达
时序下仍永久漏交付完成轮，违反 `m5-plan.md:692`／`:928` 与 GM-301／GM-320。O-1、C 均有改前红／改后绿的可运行证据。

### 6.2 模块化（2）——成立

- **依赖接口不依赖实现**：改动只落在既有导出面；`similarity-session.js` 仍只 import `similarity-model`；无深引用他域内部路径。
- **单一职责**：移走「无游标冷启动补取」问题 → `flushForArtist` 的 guard 与基线路径一起失效（共灭）；移走「两会话判重」→ `consumedRounds` 与 `consumeRound` 的 `skipped` 分支一起失效；移走「是否变化」→ `syncSelection` 的 `changed` 一处失效。O-1 的测试镜像残留另见 §7。
- **组合优先于继承**：`rg "\bextends\b"` 于四个改动文件 → 0 命中。
- **状态纪律**：`rg "@state-holder" src tests` → 0 命中；`simplicity-session.js` 的状态全在闭包内；无新增模块级可变状态。
- **20 KB 机检**：`CODE_COUNT=0`。`similarity-session.js` 13785 B、`src/web/main.js` 6336 B、
  `src/web/shell/stream-wiring.js` 1501 B、`WaterfallPage.vue` 18698 B（与 r19 同字节，非压缩）。

### 6.3 禁止补丁套补丁（3）——不成立

`cursorOf(...) == null → return` 把 r11 的「采样 0 漏第 1 轮」换成 §2.4 的「采样 N 漏该轮」；
同一规则仍有两个漏法并存，未按 `m5-plan.md:692`「首个实时完成不被基线或游标吞掉」建立单点权威。

### 6.4 禁止给不存在的东西加判定、校验（4）——成立（产品侧）

- `src` 无 `selectionKnown`（§3.2）。
- `cursorOf(...) == null` 的 guard 在三条生产入口（挂载／重连、选择变更、SSE 事件）均可进入，可达且必要。
- 无新增公开面、无「以后可能」回退分支。
- **点名**：`tests/integration/waterfall/684-cold-start-baseline.test.js:160/199/201` 仍保留生产已删除的
  `selectionKnown`，并以 3 个实参调用 2 形参的 `productionChanged`，使该夹具的 `changed` 恒真；不影响 D-01
  断言结果（空→非空本就为真），记为观察项 O-1a，未计阻断。

### 6.5 修改空间（5）——部分成立

C／O-1 均为单点改动；D-01 的 guard 依赖「基线必然采样 0」这一未保证前提，导致同一规则第二个漏法（§2.4）
需要再改，违背「一个小改动不能牵涉太多更改／同一事实不得多处重复表示」。

## §7 观察项（非阻断，单列）

- **O-1a**：`tests/integration/waterfall/684-cold-start-baseline.test.js:160/199/201` 残留生产已删的
  `selectionKnown`，且 `productionChanged(selectionKnown, next, selection)` 实参错位（`Function.length === 2`）。
  `report-r26a-o1.md` §3「`rg -n "selectionKnown" src tests` 0 命中」对当前字节已不成立（`src` 0、`tests` 3）。
  实证：`productionChanged(false,[1],[])` 与 `productionChanged(false,[1],[1])` 均返回 `true`。
- **O-2**：§2.5——基线写游标后无 `flush()` 调度；D-01 用例的显式 `flush()` 在代码侧无对应触发者。
- **O-3**：`baseline-first` 模式现为 `round:[1,2,2]`（多一次 `fetchRound(2)`），`report-r26b-d01.md` §4.1 的
  `round:[1,2]` 是 r26b 时点值，r27 改为无条件消费 hint 后已变；无重复交付（`consumedRounds` 命中即 `skipped`）。
- **O-4**：`report-r27-c.md` §2／§5 的探针尾在 O-1 步骤抛 `wrong source`（EXIT=1），C 段输出仍完整；不影响 C 判定。
- **O-5**：`WaterfallPage.vue` 18698 B，距 20 KB 上限 1302 B。

## 复现资产（本单新增，均在仓外）

- `D:\tmp\b05m5-r20-r11behavior.mjs`（从 r11 报告逐字抽取）
- `D:\tmp\b05m5-r20-20261121\`（当前字节副本，`node_modules` junction）
- `D:\tmp\b05m5-r20-20261121\_probe-sample-after.mjs`（§2.4 阻断反例）
- `D:\tmp\b05m5-r20-20261121\_probe-no-next-flush.mjs`（§2.5）
- `D:\tmp\b05m5-r20-20261121\_o1-selfcheck.mjs`（§3.3）
- 改前字节副本：`D:\tmp\b05m5-r18-20261121`（`session 58d0ccf0…`、`main e67a133e…`）
