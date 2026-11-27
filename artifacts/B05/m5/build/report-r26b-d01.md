# R26B · D-01 反例消除报告

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

状态：改前红／改后绿均已落原始输出；A/B 删除自检通过；全量 `node --test` 0 fail。

## 0. 施工前状态

| 项 | 值 |
|---|---|
| 本单 seq | 684（D-01 冷启动基线迟到） |
| 允许写 | `src/web/waterfall/similarity-session.js`、`tests/`、`artifacts/B05/m5/build/` |
| 改前代码 | `similarity-session.js` 258 行 / 13092 B（见 §1.1） |

## 1. 输入清单（已整份读完）

- [x] `artifacts/B05/review-m5/B05M5-build-second-r11.md`（446 行全文；D-01 探针在末段）
- [x] `artifacts/B05/m5/r9-reconstructed.md:684` 起（① 无游标取基线只写游标不回放；② 有游标按升序批次逐轮消费）
- [x] `artifacts/B05/m5-plan.md:683`—`:692`（① 基线不吞待办；携带 roundId 的实时完成不被基线或游标吞掉）
- [x] `src/web/waterfall/similarity-session.js`（258 行）
- [x] `tests/integration/waterfall/684-cold-start-baseline.test.js`（145 行）
- [x] `tests/unit/waterfall/684-*.test.js`（5 件）、`1041-*.test.js`（5 件）清单

### 1.1 现行代码实读（改前）

| 位置 | 事实 |
|---|---|
| `similarity-session.js:63` | `advanceCursor` 直接 `writeSimilarityCursor`；`similarity-model.js:27` 该写入「只增不减」 |
| `similarity-session.js:178—197` | ② 批次循环从 `cursorOf()` 取值调 `fetchSince(artistId, cursor, 20)`；cursor 为 `null` 时这是**一次无游标基线取数**（上游 null＝基线语义：rounds=[]＋当前 MAX） |
| `similarity-session.js:198—200` | ④ 兜底：`hintRoundId != null && !sawRounds` ⇒ `consumeRound(artistId, hintRoundId)`。无游标时 `sawRounds=false`，于是按事件身份消费该轮并推进游标 |
| `similarity-session.js:221—233` | `handleSelectionChanged`：无游标 ⇒ `fetchSince(artistId, null, 1)` 异步写基线游标（① 的唯一实现） |

### 1.2 D-01 机理（已由 §2.1 探针证实）

无游标冷启动、基线响应被暂缓时：

1. `syncSelection` → `handleSelectionChanged` 发出基线 `fetchSince(1,null,1)`（被探针 gate 挂起），随即 `flush()`；此时 DB 尚无完成轮，批次循环的 `fetchSince(1,null,20)` 得 `rounds=[]`，`cursor` 仍为 null。
2. 第 1、2 轮完成，只送第 2 轮事件。事件 flush 时基线仍未回 → `cursor` 仍 null → 批次循环再 `fetchSince(1,null,20)`（得 rounds=[]，因为 null 是基线语义）→ `sawRounds=false` → ④ 按事件身份消费第 2 轮，游标直接推进到 2。
3. 基线响应（采样值 0）到达，`writeSimilarityCursor(0)` 因只增不减被挡下；此后任何 flush 都从 2 起，第 1 轮永久漏交付。

⇒ 本单要删的是第 2 步里「无游标也再取一次（基线语义的）水位并据此按身份消费」这条路径。删后：无游标时 ② 不发起批次取数、④ 不以身份消费；基线写入 0；下一次 flush 从 0 走 ②，[1,2] 按序补齐。

## 2. 改前红（原始输出）

### 2.1 D-01 探针（原样，改前）

探针来源：从 `B05M5-build-second-r11.md`「可复现命令」段逐字抽出 `$r11Behavior`（`probe-r11-verbatim.mjs.txt`），
整段原样执行。其中 O-1 段在现行 `main.js` 上抛 `wrong source`（`selectionKnown` 已在 r18 后删除，O-1 不在本单），
故 D-01 只用同一段探针里**未被截改**的部分：`makeEnv` / `pageMount` / `rootScope` / 末尾
`for(const mode of ['baseline-first','event-first'])` 整块逐字保留（`probe-d01.mjs.txt`），仅删去与
D-01 无关且会先抛错的 A/B/C/D/O1 段。输入、注入、时序均未改。

命令（仓根）：

```powershell
Get-Content -Raw "artifacts/B05/m5/build/probe-d01.mjs.txt" | node --input-type=module -
```

原始输出：

```text
D-pending-baseline {"mode":"baseline-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-pending-baseline {"mode":"event-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
```

与二审 r11 的 D-01 输出逐字一致：`event-first` 只交付第 2 轮（`round:[2]`、`notice:[2]`），
且 `since` 里有两处无游标取数（`[1,null,1]` 基线、`[1,null,20]` 批次）。**红**。

### 2.2 新增用例（改前）

`tests/integration/waterfall/684-cold-start-baseline.test.js` 追加
`'684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付'`。

命令：

```powershell
node --test "tests/integration/waterfall/684-cold-start-baseline.test.js"
```

原始输出（末段）：

```text
✔ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.3505ms)
✔ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.3166ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (0.3458ms)
✔ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.265ms)
✖ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付 (7.0866ms)
ℹ tests 5
ℹ pass 4
ℹ fail 1

AssertionError [ERR_ASSERTION]: 基线未回：不得按事件身份越过水位先消费第 2 轮
+ actual - expected
+ [ 2 ]
- []
```

**红**，且红在缺陷点本身：基线未回时事件已按身份消费第 2 轮。完整输出见 `test-d01-before.txt`。

## 3. 代码改动

产品源码只改一处：`src/web/waterfall/similarity-session.js:167—172`（`flushForArtist` 入口）。

```js
// 第 684 行 ①：无游标⇒取基线（rounds=[]＋当前最大 completedSeq）只写游标、不回放。
// 基线由选择变更入口取数并在响应到达时写游标；本趟不得再按无游标取一次批次水位——
// 那次取水位的 nextCompletedSeq 会把事件轮先消费、把游标推过尚未读到的更小 seq，
// 随后基线采样到的更小水位被「只增不减」挡下，早于水位的轮永久漏交付（D-01）。
// 故游标未建立时本趟不取数、不按事件身份消费：等基线写入后由 ② 的升序批次补。
if (cursorOf(artistId) == null) return;
```

这是**删**，不是加：

| 删除的既有路径 | 原位置 | 为何必须删 |
|---|---|---|
| 无游标时仍走 ② 批次取数（`fetchSince(artistId, null, 20)`——上游 null＝基线语义，只回 `rounds=[]`＋一次水位快照，循环必然空转） | `:183`（改前） | 它就是 `since` 里的 `[1,null,20]`；这次取数拿不到任何行，`sawRounds` 保持假，放行下一条 |
| 无游标时 ④「批次为空就按事件身份核证」（`consumeRound(hintRoundId)`） | `:198—200`（改前） | 它才是把游标推到 2 的地方：第 1 轮尚在升序未读列表，游标却越过它 |

删后：无游标 ⇒ 本趟不取批次、不消费；**唯一水位仍只有基线那一次采样**（`handleSelectionChanged` 的
`fetchSince(artistId, null, 1)` → `writeSimilarityCursor`），随后由 ② 的升序批次逐轮补齐。
没有新增缓存、槽、判重表、第二入口、第二水位。

### 3.1 夹具前置（测试侧，非产品语义）

全量 gate 暴露 **11 个既有测试文件**把「存储里没有游标」当作默认起点（18 条在相邻目录首轮出现，
另 5 条只在全量跑出现），实际依赖的正是上表第二条被删路径（无游标即按事件身份消费）。
684 ① 既已明确「无游标只写基线、不回放」，这些夹具改为一律从**已建立的水位 0** 起；
每个用例的断言与所证义务不变（`similarity-session.test.js` 唯一一处 `null`→`'0'`，仍是「游标未推进」）。

| 文件 | 改动 |
|---|---|
| `tests/integration/waterfall/684-cold-start-baseline.test.js` | 新增 D-01 用例 ＋ 其夹具（`lateBaselineBench`） |
| `tests/unit/web/689-document-reorder.test.js` | 2 处 `getItem: () => '0'` |
| `tests/unit/waterfall/689-reorder-fact.test.js` | `getItem: () => '0'` |
| `tests/unit/similarity/689-round-reorder.test.js` | `getItem: () => '0'` |
| `tests/integration/similarity/689-http-sse-contract.test.js` | 2 处水位 0（会话夹具） |
| `tests/integration/waterfall/689-reorder-ignore-page.test.js` | `getItem: () => '0'` |
| `tests/unit/waterfall/688-session-scope.test.js` | `storageProbe` 预置 `similarity_cursor_7=0` |
| `tests/unit/waterfall/similarity-session.test.js` | `noopStorage` 预置水位 0；一处断言 `null`→`'0'` |
| `tests/unit/waterfall/1041-session-entry.test.js` | store 预置水位 0 |
| `tests/unit/waterfall/1041-complete-once.test.js` | store 预置水位 0 |
| `tests/unit/waterfall/1041-verify-retry.test.js` | map 预置水位 0 |
| `tests/unit/web/1068-selection-wiring.test.js` | `memoryStorage` 预置画师 1／2 水位 0 |

未改任何 e2e、未改产品其他文件、未改 `main.js`、未改 `dist/`。

## 4. 改后绿（原始输出）

### 4.1 D-01 探针（同一段、同一输入、同一时序，改后）

```text
D-pending-baseline {"mode":"baseline-first","sampled":0,"cursor":null,"since":[[1,null,1]]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-pending-baseline {"mode":"event-first","sampled":0,"cursor":null,"since":[[1,null,1]]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,0,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
```

- `event-first`：`round` 含 1 与 2、`notice` 含 1 与 2，且按升序交付；游标 2；`since` 不再出现
  `[1,null,20]`（无游标批次取数已不存在）。
- `baseline-first`：`round:[1,2]`、`notice:[1,2]`——不退化。
- 两个模式第 1 轮都从 `since` 的第二项 `[1,0,20]`（基线写入后的 ② 升序批次）交付。

### 4.2 用例（改后）

```text
✔ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.4876ms)
✔ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.5248ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (0.4506ms)
✔ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.3822ms)
✔ 684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付 (8.3408ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

### 4.3 全量 gate（仓根）

```text
node --test
ℹ tests 1238
ℹ pass 1237
ℹ fail 0
ℹ skipped 1
ℹ todo 0
```

```text
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
node tools/verify-readers.mjs         → PASS ZERO-READER keys=1097
单文件体积（代码扩展名 >20000 B）      → CODE_COUNT=0
python -B 核查R275.py --zip …         → PASS_PACKAGE_CHECKS_ONLY（536 G）
```

`similarity-session.js` 13736 B；新增后的 `684-cold-start-baseline.test.js` 11500 B。

## 5. 逐 seq 对照

| seq | 义务段 | 实现位置 | 可运行证据 |
|---|---|---|---|
| 684 | ① 无游标 ⇒ 取基线（rounds=[]＋当前最大 completedSeq）只写游标、不回放 | `src/web/waterfall/similarity-session.js:167—172`（无游标不取批次、不消费）；基线写入仍在 `:227—236` | `'684 冷启动：无游标时首个基线只写基线游标、不回放历史'`；探针 `D-pending-baseline … "since":[[1,null,1]]` |
| 684 | ② 有游标 c ⇒ 升序批次逐轮「范围⇒核证⇒完成动作」，每轮成功才推进 | `src/web/waterfall/similarity-session.js:189`（`fetchSince(artistId, cursor, BATCH_LIMIT)`）＋`:198`（`consumeRound`） | `'684 D-01 无游标冷启动基线迟到：只送第 2 轮事件不得使第 1 轮永久漏交付'`；探针 `D-baseline-race … "round":[1,2],"notice":[1,2]` |

本单只负责 D-01（684 冷启动基线迟到）。O-1、C、O-5 按派单明确不在本单。

## 6. 删除自检

问题：删掉本单新加的东西，D-01 是否复现？

做法：把 `similarity-session.js:167—172` 的 guard 整块删回改前形态，用同一探针、同一输入、同一时序重跑；
再装回重跑。命令与 §2.1／§4.1 完全相同。

```text
# guard 删掉（＝改前形态）
D-pending-baseline {"mode":"baseline-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-pending-baseline {"mode":"event-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}

# guard 装回
event-first → "round":[1,2],"notice":[1,2],"cursor":"2"
```

**复现**：删掉即回到二审 r11 的逐字输出（`round:[2]`）。本单改动是 D-01 消失的唯一原因，不是旁路。

### 6.1 是否出现两处表示

没有。改前有两处「无游标水位」：基线采样（`[1,null,1]`，唯一写游标者）与批次取数（`[1,null,20]`，只读快照、
却放行了按身份消费）。本单删掉后者，只保留基线一处；探针 `since` 里 `[1,null,20]` 消失即证据。
会话仍只有一份持久游标（`similarity_cursor_<artistId>`），没有第二张判重表、没有第二个消费入口——
`similarity-session.js` 的公开面仍为 `start/stop/handleWaterfallEvent/flush/subscribeApplied`。

## 7. 五项逐条表态

### 7.1 四个必答问题

1. **删掉本单新加的东西，D-01 是否复现？** 是，逐字复现（§6）。guard 删回即 `round:[2]`／`notice:[2]`。
2. **是否让同一事实出现两处表示（两个水位、两张判重表、两个入口）？** 没有；本单删掉了第二处无游标水位，
   只留基线一处（§6.1）。
3. **基线响应到达后，第 1 轮靠哪一条条文补回来？指到行。** 靠在基线写入 0 之后的下一次 `flush` 走 ②：
   `similarity-session.js:189` 以 `cursor=0` 取升序未读批次（含第 1、2 轮），`:198` 逐轮 `consumeRound`；
   第 1 轮由此交付。探针里对应 `since` 第二项 `[1,0,20]`、`round:[1,2]`。
4. **本单是否越权？** 产品改动只有 1 行判断＋5 行注释；未新增判定面、缓存、槽、表、入口；
   其余 11 个既有测试文件只把「无游标」这一失真起点前置为「已建立水位 0」，断言与所证义务不变。

### 7.2 最高要求五项

1. **功能完整**：D-01 以二审同一探针、同一输入、同一时序从 `round:[2]` 红变 `round:[1,2]`／`notice:[1,2]` 绿；
   `baseline-first` 不退化；新增用例 `'684 D-01 无游标冷启动基线迟到…'` 在改前红、改后绿；684 的 ①／② 两段
   各有实现位置与可运行证据（§5）。全量 `node --test` 1238／1237 pass／0 fail／1 skip。O-1／C／O-5 按派单不在本单。
2. **模块化**：改动落在唯一职责处（会话 flush 编排的入口判定），未新增模块、未新增 `extends`、未新增
   `@state-holder`（仍只读写既有持久游标与既有会话状态）；依赖方向不变（仍只依赖 `similarity-model`／`similarity-api`）；
   单文件 13736 B < 20000 B，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：「无游标不得消费」只有这一处权威实现；同时删掉了原来那条与 ① 并行的「无游标批次取数＋
   按身份消费」旁路，没有覆写、兼容层或后置修缮。② 仍是唯一带游标的消费路径。
4. **禁止给不存在的东西加判定**：`flushForArtist` 的三个生产入口（挂载／重连、勾选变化、SSE 事件）都可能在
   游标尚未建立时进入，该判定可达且必要；没有新增公开面，没有对上层已保证的不变量复检，没有不可达分支。
5. **良好修改空间**：一处判断、一处注释；游标这一事实由基线单点写入、② 单点推进（改前是两处水位），
   后续改动只需动 `flushForArtist`，不会牵动装配层与视图层。
