# B05 M5 施工 · 一审 r18 §D 冷启动整改报告（r24-d）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

本单只处理一审 r18 §D（冷启动时两个恢复入口都在选择为空时执行、首个面板基线到达后
不再补取）。A／B／C 未触碰。上一单的代码与证据已交付，本单只补报告：**未改任何代码、
未跑任何测试**，下文所有运行输出均直接引用已落盘文件。

## 1. 本轮反例与本单判据

一审 r18 §D 的缺陷一句话（`artifacts/B05/review-m5/B05M5-build-first-r18.md` §D）：

> 冷启动（首个面板读取返回前）挂载 `flush` 与首连 `open` 都发生在画师选择为空时，
> 两个恢复入口均零补取；首个面板基线只建基线、不再触发补取，断线／关闭期间完成的轮
> 要等下一次真实勾选变化才交付。

期望 vs 实际（同一节）：

- 期望：首个面板基线到达后该轮已交付——`notice` 一条、`cursor` 为 `"1"`、`stillUnread` 为空。
- 实际：`after-first-panel-baseline` 仍 `reads:0 / notice:[] / cursor:"0" / stillUnread:[1]`。

**本单判据（反例消失的唯一标准）**：装配顺序同生产（`session.start()` → 挂载 flush →
首连 `open` → 首个面板基线到达），挂载与首连都在选择未知时执行；持久游标 `"0"` 已在
存储，服务端只有断线期间完成的第 1 轮 → 首个基线到达即交付该轮：一次补取、一条通知、
游标推进到 `1`、无残留未读；且原文 ① 的「无游标只写基线不回放」不被绕过。

## 2. 改法

唯一改动文件：`src/web/main.js`（6333 B → 6673 B）。改动只在 `syncSelection` 内：

| 位置 | 改前（`D:\tmp\b05m5-r18-20261121\src\web\main.js:63—64`） | 改后 | 为什么 |
|---|---|---|---|
| `src/web/main.js:63—66` | 注释：「首屏读取只建立基线：那是「进入页面」不是「勾选变化」，不得触发补取（seq 683/GM-300）」 | 注释改为：「首次变为已知」与「真的变了」是同一件事；两个恢复入口在选择未知时已跑过；通知仍只走既有订阅口，无游标按 ①、有游标按 ② | 旧注释正是缺陷的成文理由，必须与新判据同处一改，否则留下与代码相反的第二份表述 |
| `src/web/main.js:67—68` | `const changed = selectionKnown && (next.length !== selection.length \|\| next.some((id, index) => id !== selection[index]));`——首个基线被 `selectionKnown &&` 这道前缀**显式排除** | `const changed =` ⏎ `  !selectionKnown \|\| next.length !== selection.length \|\| next.some((id, index) => id !== selection[index]);` | 让反例消失的是**去掉 `selectionKnown &&` 这道排除**：首个基线是范围第一次可判定，必须算一次「变化」，否则订阅口在冷启动路径上永不被调用、补取入口永不执行。首项 `!selectionKnown \|\|` 把「首次判定即算变化」写成显式条件；它对本次反例**不是必要条件**，见 §5 |
| `src/web/main.js:69—71` | `selection = next; selectionKnown = true; if (changed) selectionSubscribers?.();` | **未改** | 证明本单没有动赋值顺序、没有加第二处判定、没有新增出口 |

为什么这样就能让冷启动交付，逐段对代码：

1. 首个基线到达时 `selectionKnown` 仍为 `false`（`main.js:53`，`bootstrap` 内闭包变量，
   改前就有），而 `next = [1]` 与初始 `selection = []`（`main.js:52`）长度不同 ⇒ 新表达式
   为真 → `selectionSubscribers?.()`（`main.js:71`）。改前那道 `selectionKnown &&` 会把
   这次调用整体压成 `false`，这正是反例的成因。
2. 该订阅口就是会话的 `handleSelectionChanged`（`src/web/waterfall/similarity-session.js:221—233`，
   `start()` 于 `:239` 注册），它先按无游标补基线（`:224`，本场景游标已在，不进），
   再 `return flush()`（`:232`）。
3. `flush` 无参时对 `selectedArtists()`（`main.js:56` 注入的同一份 `selection`，此时已是 `[1]`）
   逐个走 `flushForArtist`（`similarity-session.js:165—201`）：重试槽为空（`:168` 的
   `replayHead` 返回 `'empty'`）→ 游标 `0` 非空 ⇒ 走 ②，`fetchSince(1, 0, 20)` 取到
   `completedSeq > 0` 的第 1 轮。
4. `consumeRound`（`:131—163`）按既有顺序核证 `status==='completed'`、复判范围、应用视图，
   成功后 `advanceCursor`（`:158`）把游标写到 `1` 并 `notify`（`:161`）——**完成动作本身一行未改**。

**禁止新增抽象：本单未加，逐项确认。**

- 无新函数、无新模块、无新文件（产品侧）、无新导出、无新参数、无新 `import`
  （`main.js:1—14` 的 14 条 import 与改前逐条相同，未增未删）。
- 无新状态：`selection`、`selectionKnown`、`selectionSubscribers` 三者在改前即存在
  （`main.js:52—54`）；`selectedArtistIdsOf` 是既有导出（`similarity-model.js:39`）。
- 无新分支语句：既有 `if (changed) selectionSubscribers?.()`（`main.js:71`）一行未改，
  改的只是 `changed` 的求值式；没有多出任何 `if` 层，也没有新增调用点。

## 3. 红 → 绿（原始输出）

探针 `artifacts/B05/m5/build/probe-r23-d.mjs`（文件名沿用 r23 单，输出标 r24-d）：
只驱动生产模块 `similarity-session.js` ＋ `stream-wiring.js`，输入按 `main.js` 的装配序
注入（`start()` → `stream(handlers)` → 挂载 `flush` → 首连 `open` → 首个面板基线）；
`legacy` 分支复刻改前 `main.js` 的判定（`:38`），`wired` 分支复刻改后判定（`:39`）；
两者与生产原文只差索引形参名（`index`→`i`），运算与操作数顺序相同。

红态（`artifacts/B05/m5/build/probe-r24-d-legacy.txt`，原文两行）：

```text
{"mode":"legacy","changed":false,"reads":[],"notice":[],"cursor":"0","stillUnread":[1]}
RED
```

**判据行**＝第 1 行的 `"changed":false` 与 `"stillUnread":[1]`（`reads:[]`、`notice:[]`、
`cursor:"0"` 是其后果）；第 2 行 `RED` 是探针自判。

绿态（`artifacts/B05/m5/build/probe-r24-d-wired.txt`，原文两行）：

```text
{"mode":"wired","changed":true,"reads":[[1,0]],"notice":[1],"cursor":"1","stillUnread":[]}
GREEN
```

**判据行**＝第 1 行的 `"changed":true`、`"reads":[[1,0]]`、`"cursor":"1"`、`"stillUnread":[]`
（`notice:[1]` 是 `notify` 记录的 `completedSeq`，见探针 `:27`，不是 `roundId`）。

两份文件文本逐字相同于更早一次采集的 `probe-r23-d-red.txt`（该文件为 UTF-16LE，本单
`probe-r24-d-legacy.txt` 为 UTF-8 BOM；以字符串严格比较结果相同），说明红态不是本次
改写出来的新夹具。

用例绿（`artifacts/B05/m5/build/probe-r24-d-green.txt`，原文）：

```text
✔ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.8989ms)
✔ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.317ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (0.3301ms)
✔ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.3251ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 141.1588
```

同批全量 gate（`artifacts/B05/m5/build/node-test-r24-d.txt`，文件末八行原文）：

```text
ℹ tests 1146
ℹ suites 0
ℹ pass 1145
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 34337.6959
```

该日志中四条 `684 冷启动／684 对照` 用例均为 `✔`。

## 4. 对照组：为什么「选择在挂载前已就绪」路径不受影响

用例：`tests/integration/waterfall/684-cold-start-baseline.test.js:115`
`'684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付）'`。

该路径的时序是「面板读取先于 `$mount` 完成」：调用 `session.flush()` 时 `selectionKnown`
已为 `true`（`main.js:70` 在基线时置位）。此时新表达式的首项 `!selectionKnown` 恒为
`false`，整条表达式**退化为改前那条两项比较**，逐输入等价，故：

- 挂载 `flush` 仍从持久游标 `0` 起补取一次（用例断言 `reads[0] === [1, 0]`）；
- 同一入口再触发一次仍不重复交付（`notified` 恰 `[11]`、`cursor()` 为 `"1"`）；
- 基线后同一份勾选重复到达不新增补取，见 `:134`
  `'684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知）'`。

即：首项 `!selectionKnown` 只在该路径之外的「首次变为已知」输入上可能取真，本路径上
恒假；除这一类输入外，新表达式的求值结果与改前逐项相同。首项在「首次已知且集合非空」时
即使取真也不改变结论（两项比较本来就为真），详见 §5。

## 5. 删除自检

**未实测。** 原因：本单的交付范围是「只写报告，不改任何代码、不跑测试」；删掉
`src/web/main.js:68` 的 `!selectionKnown ||` 属于改代码＋重跑，超出本单可写范围与执行范围。
不编造结果。

**按代码推演（推断，非实测，请审核席以实跑为准）**：删掉该首项后，冷启动反例**不会**
复现，理由如下。

1. 冷启动首个基线到达时 `selection` 仍是初始值 `[]`（`main.js:52`），`next` 为 `[1]`；
   两项比较的第一项 `next.length !== selection.length` 即 `1 !== 0` 为真。
2. 故删掉首项后的表达式 `next.length !== selection.length || next.some(...)` 求值为 `true`，
   `selectionSubscribers?.()` 照常被调用，补取照常发生——反例消失。
3. 反例消失的**承重改动是删掉 `selectionKnown &&` 这道排除前缀**，不是新增首项：
   改前 `selectionKnown` 为 `false` 把整条表达式压成 `false`（`probe-r24-d-legacy.txt` 的
   `"changed":false` 即此），改后不再压。

**由此暴露的一处待裁定问题（如实登记，本单不改）**：首项 `!selectionKnown ||` 对本次反例
不是必要条件。按代码结构可以给出更强的结论——**该首项在整个程序里都不改变任何可观察行为**：

- `selectionKnown` 初值为 `false`（`main.js:53`）、此后只在 `main.js:70` 置 `true`，且
  `selection` 初值为 `[]`（`main.js:52`）、只在 `main.js:69` 被覆盖。故 `selectionKnown === false`
  只可能发生在**第一次**调用 `syncSelection`，且此时 `selection` 必为 `[]`。
- 该情形下 `next` 要么非空 ⇒ `next.length !== selection.length` 已为真，首项不改变取值；
  要么为空 ⇒ 首项为真使 `changed` 变真，但订阅口内 `flush()` 的 `ids` 取自
  `selectedArtists()`＝空集（`similarity-session.js:213—217`），循环体一次都不执行，
  且 `handleSelectionChanged` 的基线分支也遍历同一空集（`:223`）——零请求、零通知、零游标写。
- 因此去掉首项后，四条用例与生产行为逐项相同；该首项属「对同一事实的第二处表示」，
  落在最高要求 4／5 的灰区。

是否属违规由审核席判；若判属，改法是回到 `next.length !== selection.length || next.some(...)`
（即只删排除前缀、不保留首项），本单不预先执行。

本轮**没有**执行该删除；红态以 `probe-r24-d-legacy.txt` 的实跑为准。

## 6. `684` 逐句表态

规则原文 `artifacts/B05/m5/r9-reconstructed.md:684`，① ② 两条在本场景各管什么：

| 原句 | 本场景中的作用 |
|---|---|
| ①「无游标⇒`fetchCompletedRoundsSince(artistId)` 取基线（rounds=[]＋当前最大 completedSeq）**只写游标、不回放**」 | 管**水位的建立**。它定义「第一次见到这个画师」时不得把历史完成轮当新事实回放。本场景不进入：持久存储里 `similarity_cursor_1` 已是 `"0"`，`readSimilarityCursor` 返回数字 `0`（`similarity-model.js:20—25`），`cursor != null`，`handleSelectionChanged` 的基线分支（`similarity-session.js:224`）不执行。它的边界由第 2 条用例钉住：同一处代码在 `cursor:null` 输入下只写基线（`notified` 空、`roundReads` 空、`cursor()` 为 `"1"`）。 |
| ②「有游标 c⇒循环取升序 `completedSeq > c` 的批次，逐轮按序『范围判据⇒GET 核对⇒完成动作』，**每轮成功后才把游标推进到该轮的 completedSeq**」 | 管**未读轮的补取与交付**。本场景游标 `c = 0`、断线期间完成第 1 轮（`completedSeq = 1 > 0`），正是 ② 的输入：`fetchSince(1, 0, 20)` → 核证 → 应用 → 游标推进到 `1` → 通知一次。 |

**为什么走 ② 而非 ①**：判据是「游标是否存在」，不是「是否首次进入页面」。`"0"` 是一个
**已存在的水位**（它本身就是更早一次 ① 写下的基线），因此 `cursorOf(artistId) == null`
为假、① 的「无游标」前提不成立；`flushForArtist` 直接进 ② 分支，取 `completedSeq > 0`
的升序批次。若误走 ①（即把「首次进入页面」当判据），该轮会在 `afterCompletedSeq` 缺省
的基线上取回 `rounds: []`，只把水位写成 `1` 而不交付，此后 ② 也再取不到它——这正是第 2
条用例（`cursor:null` 输入）钉住的 ① 语义，两条用例把 ① ② 的分界钉在同一个函数上。

改法对 ① ② ③ 与游标语义**均未改动**（`similarity-session.js` 本单零改动），只改了
「何时把范围变化通知给会话」这一处入口条件。逐句核对其余句子：

| 684 其余原句 | 表态 |
|---|---|
| 「不补发通知」 | 不冲突。本场景的 `notify` 是第 1 轮**自身完成事实**的延迟交付（`consumeRound:161` 只在提交成功后调用一次），不是「断线期间漏了事件」的补发通知。 |
| 「唯一补取/消费路径＝`session.flush`…不设第二条推进路径」 | 不冲突，且是本改法的依据：新增的只是一次对**既有订阅口**的调用，订阅口内仍只有 `flush` 这一条路径（`similarity-session.js:221—233`）。 |
| 「WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件都只调它」 | 不冲突。三个入口的接线（`WaterfallPage.vue:190`、`stream-wiring.js:17`、`similarity-session.js:205`）本单未动。 |
| 「session 在应用会话内常驻，离开瀑布流页不退订、不停 flush」 | 不冲突。未改 `start`／`stop`／订阅生命周期。 |
| 「游标只推进到升序未读列表中已连续处理完的最大 seq」「绝不按 max(旧,新) 越过未处理的更小 seq」 | 不冲突。`advanceCursor`（`:63—65`）与 `writeSimilarityCursor` 的只增不减（`similarity-model.js:27—31`）未改。 |
| 「游标只是 completedSeq 高水位…完成事实仍读 017」 | 不冲突。`consumeRound` 仍先 `fetchRound` 核证 `status==='completed'`，未改成信游标或信事件。 |
| 683／GM-300「进页即启动检索」 | 不冲突。本改法只让 `flush` 被执行，`flush` 只读完成事实（`GET /similarity/rounds`、`GET /similarity/round`），不建 running 轮、不发任何检索请求；探针把 `fetchSince` 的每次调用记进 `reads`（`probe-r23-d.mjs:20`），绿态只有一条 `[1,0]`——全部出站请求面就是一次「读已完成轮」＋一次「核证该轮」的 GET，没有任何建轮/检索请求。`main.js:63—66` 的新注释把这条边界写在同一处。 |

## 7. 三个自问（`PLAYBOOK.md` §3.9）

**① 这份事实是不是已经有唯一权威？**
是，且本单没有另造。两个既有事实各只有一处来源：

- 「当前选择」＝`selectedArtistIdsOf(panel)`（`similarity-model.js:39`）在 `syncSelection`
  内的唯一派生（`main.js:62`），会话侧只经注入的 `selectedArtists()` 读它（`main.js:56`）；
- 「选择是否已可判定」＝既有变量 `selectionKnown`（`main.js:53`），全仓仅 `main.js` 读写
  （其余命中只有本单用例与探针，均属证据）。

改法只是把这个既有事实接进既有的唯一通知口 `selectionSubscribers`，没有新增字段、
缓存、注入槽或并行判定。**结论：不是 A 也不是 B 的机件取舍，而是「删掉一道排除」**——
本改法删掉了旧表达式里的 `selectionKnown &&` 前缀（它让首个基线永远算「未变化」），
方向与 §3.9 的 A（删＋透传）一致：没有新增判定层、没有新增缓存、没有新增注入槽，
只是在既有判定上去掉一个把合法输入排除在外的合取项。**唯一新增的 `!selectionKnown ||`
首项按 §5 的推演对本次反例不是必要条件，其是否属最高要求 4 的「为不存在的东西加判定」，
已如实登记请审核席判**，本单不预先删改。

**② 删除自检**：见 §5（未实测；推演结论为「删掉首项反例不复现，反例消失的承重改动是
删掉 `selectionKnown &&` 排除前缀」）。

**③ 与原文冲突**：逐句核对见 §6，无冲突；特别是没有把 ① 的分支改成回放，也没有
把 ② 的游标推进改成按事件身份直写。

## 8. 五项逐条自证

**1 · 功能完整**：seq 684 在本场景的两条义务各有可运行证据——② 的交付＝
`probe-r24-d-wired.txt`（`reads:[[1,0]] / cursor:"1" / stillUnread:[]`）＋
`684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮`；① 不被绕过＝
`684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过）`；
实现位置 `src/web/main.js:67—71`。全量 gate `tests 1146 / pass 1145 / fail 0 / skipped 1`。
不丢 seq 覆盖：用例文件名与用例名均以 `684` 开头；与既有三条同前缀用例
（`tests/unit/waterfall/684-recovery-entry.test.js`、`684-batch-continuation.test.js`、
`684-single-broadcast.test.js`）同 seq，本条放在 `tests/integration/waterfall/`，因为
它要读真实 `main.js` 源文本并驱动生产装配顺序（`684-cold-start-baseline.test.js:14—20`）。

**2 · 模块化**：`main.js` 只消费导出面（`createSimilaritySession`、`createStreamHandlers`、
`selectedArtistIdsOf`），不读任何模块内部字段；组合根仍是 `main.js` 装配，无新增依赖方向。
无新增 `extends`（`rg -n "extends" src/web/main.js` 零命中）。无新增模块级可变状态：
`selection`／`selectionKnown` 声明在 `bootstrap` 函数体内（`main.js:52—53`），是闭包变量而
非模块级；归属快照 `artifacts/B05/m5/build/contract-snapshot.json` 的 `stateHolders`
计数仍为 `0`（本改法未加任何 `@state-holder` 登记）。单文件体积：`src/web/main.js` 6673 B、
`tests/integration/waterfall/684-cold-start-baseline.test.js` 6930 B，均 < 20000 B。

**3 · 禁止补丁套补丁**：同一业务规则（「范围首次可判定即通知一次」）只有一个权威实现＝
`main.js:67—68` 那一条表达式；生产代码内 `selectionKnown` 只在 `main.js` 出现（`:53`、`:68`、`:70`），
无第二处判定。探针 `legacy` 分支与
用例内 `bench` 的 `syncSelection` 是**证据夹具**（`artifacts/`、`tests/`），不参与生产，
且用例刻意从 `main.js` 原文取表达式（`:14—20`）以避免夹具与生产分叉——这正是 r18 §D
点名的根因，本单把夹具改成「引用生产原文」而不是「复制一份判定」。

**4 · 禁止给不存在的东西加判定**：未新增公开面、参数、导出、可配置项；未对上层已保证的
不变量复检（没有再加一层「游标是否为空」的判断——那由 `flushForArtist` 既有分支承担）；
无不可达分支；未写「以后可能」的回退。**唯一存疑项**：首项 `!selectionKnown ||` 按 §5 的
结构论证在任何输入上都不改变可观察行为，属冗余项。本单**不判它合规**，只如实登记，
请审核席按第 4 条（乃至第 5 条「同一事实不得在多处重复表示」）判定；若判违规，改法是
只删 `selectionKnown &&` 排除前缀、不保留首项——该改法本身仍能消除反例（§5 第 1—3 点）。

**5 · 必须留下良好的修改空间**：「选择是否已可判定」这一事实仍只有一处表示
（`selectionKnown`），「选择集合」仍只有一处派生（`selectedArtistIdsOf`）；改动集中在一个
表达式与一段同处注释，后续若范围来源变化，只需改 `syncSelection` 一处，不牵动会话、
视图或接线。

## 9. 未做与去向

- **未实测删除自检**（§5）：超出本单「只写报告、不跑测试」的范围。§5 给出的是结构论证
  ＋已有实跑的红态文件 `probe-r24-d-legacy.txt`（改前判定在同一输入上的实跑），
  不是「删掉首项后」的实跑。
- **未跑 e2e**：上一单在 Playwright `webServer` 阶段被终止，本批无 e2e 日志
  （`artifacts/B05/m5/build/` 下 `e2e-m5.log` 为 2026-11-21 00:01、`e2e-all.log` 为
  2026-11-20 18:28，均早于本批 `node-test-r24-d.txt` 的 2026-11-21 23:03）；本单不跑。684 的可见面断言
  （`684 A01 逐组进度` 等）归 @B08 渲染，本批不出。
- **未改代码、未改用例、未提交、未打 tag**：`src/web/main.js` 的改动与
  `tests/integration/waterfall/684-cold-start-baseline.test.js` 均为上一单产物，本单零改动。
- 已知覆盖边界（如实登记，不扩范围）：四条用例覆盖「首个基线勾选非空（有游标 `0`）」、
  「首个基线勾选非空（无游标）」与两条对照输入；「首个基线勾选为空」没有专门用例——
  该输入下新表达式同样取真，但 `flush` 的 `ids` 为空即不发起任何请求
  （`similarity-session.js:213—217`），行为为一次空通知、零补取——这也正是 §5 论证「首项
  `!selectionKnown ||` 不改变任何可观察行为」所依据的输入。是否补该输入的用例、是否保留
  该首项，由主控按 M 出口与审核席判定处理。
