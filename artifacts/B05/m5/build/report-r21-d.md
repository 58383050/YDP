# r21-D 整改报告：已有游标时挂载／重连不发起补取

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本报告只做 D 一条；
B、C 未触碰。

## 1. 反例与本单判据

二审 r10 判定表 D 行（`artifacts/B05/review-m5/B05M5-build-second-r10.md`）：已有游标、
仅一条断线期间的完成事实，重连、回页均未发起补取；§2.6 明定两个恢复入口。

本单判据：已有游标、断线期间完成一轮、重连后**无任何新完成事件** → 重连或页面挂载
至少发起一次补取，该轮被交付（通知一次、游标推进）。

## 2. 根因（对原件，不对方案自洽）

规则原文 `artifacts/B05/m5/r9-reconstructed.md:684`：

> 唯一补取/消费路径＝`session.flush({artistId, roundId?})`——WaterfallPage mount、
> SSE 重连、任一 `similarity-complete` 事件都只调它，不设第二条推进路径

三个入口中，只有 `similarity-complete` 接上了（`similarity-session.js:192` →
`flush`），另两个入口在代码里根本不存在：

- `session.flush` 是闭包内函数，**没有出现在返回对象上**（旧 `:222—241`）；
- `stream-wiring.js` 的处理器表只有四个业务事件名，没有 `open`（重连即浏览器派发 `open`）；
- `WaterfallPage.vue` 的 `mounted()` 只订了 `subscribeApplied`，不调 `flush`。

结论：不是「缺一层新触发」，而是**规则点名的唯一入口只接了三分之一**。

## 3. 改法（最小、单点）

| 位置 | 改动 |
|---|---|
| `src/web/waterfall/similarity-session.js:197` | 注释改为 684 口径：三个入口共用同一 `flush`，故它是公开面而非内部链 |
| `src/web/waterfall/similarity-session.js:238—240` | 返回对象增加 `flush`（就是既有那个函数，未新建第二路径） |
| `src/web/waterfall/similarity-session.js:228—231` | `start()` 注释同步：补取入口由两条更正为三条，并写明挂载/重连只补「已完成未读」轮、不启动检索 |
| `src/web/shell/stream-wiring.js:15—17` | 处理器表增加 `open: () => session.flush()`（重连入口，只转发） |
| `src/web/waterfall/WaterfallPage.vue:189—190` | `mounted()` 末尾加 `this.$similarity?.flush()`（回页入口） |

没有任何新模块、新状态、新分支：三处改动都是把既有的唯一 `flush` 接到规则点名的入口上。
`flush` 内部（重试槽→游标批次→逐轮核证⇒范围⇒视图⇒提交）一行未改。

## 4. 红 → 绿（原始 stdout）

探针 `artifacts/B05/m5/build/probe-r21-d.mjs`（自写 50 行，未照抄审核席脚本）：
已有游标 `0`、服务端只有断线期间完成的第 1 轮，分别派发 `open` 与调用挂载入口。

改前（`r21-d-red.txt`，三处实现全部撤回时采集）：

```text
{"reconnect":{"open":"undefined","reads":0,"notice":0,"cursor":"0"},"mount":{"flush":"undefined","mountedCallsFlush":false,"reads":0,"notice":0,"cursor":"0"}}
RED
```

与 r10 判定 D 行的 `reconnect {…"reads":0,"notice":[],"cursor":"0"}` / `mount {"reads":0,…}`
逐项一致。

改后（`r21-d-green.txt`）：

```text
{"reconnect":{"open":"function","reads":1,"notice":1,"cursor":"1"},"mount":{"flush":"function","mountedCallsFlush":true,"reads":1,"notice":1,"cursor":"1"}}
GREEN
```

正式用例 `tests/unit/waterfall/684-recovery-entry.test.js`（5 条，seq 前缀 `684`）。
红态（`r21-d-red-tests.txt`，同一次全撤回采集）：

```text
✖ 684 断线期间完成的轮：重连（open）补取并交付一次 (1.1962ms)
✖ 684 断线期间完成的轮：回页（挂载）补取并交付一次 (0.3756ms)
✖ 684 WaterfallPage 挂载确实调用该入口（页面侧接线不靠文本空转） (1.4795ms)
✖ 684 两入口都汇入同一 flush：重复触发不重复交付同一轮 (0.2746ms)
✖ 684 挂载补取不越界到 683 的「进页发起检索」：只读完成事实，不启动检索 (0.2773ms)
ℹ tests 5
ℹ pass 0
ℹ fail 5
```

绿态（`r21-d-green-tests.txt`，本文件 5 条＋两条被同步的旧用例）：

```text
ℹ tests 12
ℹ pass 12
ℹ fail 0
```

## 5. 全量 gate（原始末四行）

`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`r21-d-node-test.txt`）：

```text
ℹ tests 1134
ℹ pass 1133
ℹ fail 0
ℹ skipped 1
```

其余：`CODE_COUNT=0`；`WaterfallPage.vue=18698 B`（上限 20000，余 1302 B）；
`verify-batch-plan.mjs` → `PASS V1–V7`；`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；
`verify-readers.mjs` → `PASS ZERO-READER keys=1097`；`verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。

归属快照 `tools/export-contract.mjs`：`684` 用例集含本文件；`stateHolders` 仍为空
（`@state-holder` 登记未变）；`stream-wiring.js` import 面仍为空（只新增一个转发键，未新增依赖）。

## 6. 被同步的旧用例（同一事实，非新增判定）

两条旧用例把旧契约写死了，与 684 原文冲突，按原文改正：

- `tests/unit/waterfall/1041-session-entry.test.js:27`：「会话没有测试专用 flush 公开面」
  → 「684 flush 是规则点名的生产入口」，断言公开面恰 `flush/handleWaterfallEvent/start/stop/subscribeApplied`。
- `tests/unit/web/1041-stream-wiring.test.js:49`：键集合由「恰四个业务事件」→「四类事件＋`open`」。

两条都不是放宽断言：前者改为钉公开面全集（多一个键就红），后者改为钉全集（少一个也红）。

## 7. 五个自答问题（PLAYBOOK §3.9）

**① 现有接口里是否已有可用入口？**
有。`flush` 本来就是 684 点名的唯一补取路径，且已完成游标批次、逐轮核证、范围复判、
视图应用、游标推进、通知的全部逻辑。本次**不是加了一层新触发**，是接上了本来就该接的
那个入口（`session.flush` → `open` 处理器 → `mounted`）。没有新增第二个推进路径。

**② 删掉你新加的东西，反例 D 是否复现？**
是，已实测。把三处改动全部撤回后跑探针：`reconnect.reads=0 / mount.reads=0`，
`cursor` 停在 `"0"`，`notice=0`，判 `RED`；正式用例 5 条全 fail
（`r21-d-red.txt`、`r21-d-red-tests.txt` 见上）。恢复后同一输入 `reads=1 / notice=1 / cursor="1"`。

**③ 改法在原文 684 整段里是否与任何一句冲突？逐句表态。**

| 684 原句 | 表态 |
|---|---|
| 「不补发通知」 | 不冲突。本次仍不发「断线期间曾漏事件」类通知；`notify` 只在 `consumeRound` 真正提交后调用一次。 |
| 「唯一补取/消费路径＝`session.flush`」 | **正是本次改法的依据**。三入口现在都只调它。 |
| 「WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件都只调它」 | 不冲突，且这是本次补齐的两处。`similarity-complete` 仍经 `handleWaterfallEvent`→`flush`，未改成直调。 |
| 「不设第二条推进路径」 | 不冲突。`open` 处理器与 `mounted` 都是**转发**到同一 `flush`，函数体未复制。用例 `684 两入口都汇入同一 flush` 钉住重复触发不重复交付。 |
| 「session 在应用会话内常驻，离开瀑布流页不退订、不停 flush」 | 不冲突。本次未改订阅生命周期；`mounted` 只补一次回页调用，`beforeDestroy` 仍只解订阅、不 `stop()` 会话。 |
| ①「无游标⇒取基线…只写游标、不回放」 | 不冲突。本次未改 ① 分支；`flushForArtist` 的 `cursorOf` 语义原样。 |
| ②「有游标 c⇒循环取升序 `completedSeq > c` 的批次…每轮成功后才推进」 | 不冲突，正是本次被启用的分支。探针输入即「有游标 0」，`reads=[[1,0]]`，交付后 `cursor="1"`。 |
| ③「整批成功且 nextCompletedSeq > c 才继续下一批」 | 不冲突，`flushForArtist` 未改。 |
| 「游标只推进到升序未读列表中已连续处理完的最大 seq」 | 不冲突，`advanceCursor` 未改；探针断言 `cursor="1"`（该轮 completedSeq）。 |
| 「重连补 5 后 6 已被游标判为已处理，完成动作只执行一次」 | 不冲突，用例「重复触发不重复交付同一轮」正是这一句。 |
| 「游标只是 completedSeq 高水位，不是轮状态、不是第二完成权威；完成事实仍读 017」 | 不冲突。`consumeRound` 仍 `fetchRound` 核证 `status==='completed'`，未改成信游标或信 SSE。 |
| 「A01/右侧栏重连后按 017 现状恢复终态 [待依赖 @B08 渲染]」 | 不冲突。渲染仍归 @B08；本次只交付事实消费，不碰渲染。 |

**④ 与 683（GM-300「进页即启动检索」）是否打架？**
不打架，且已加用例钉边界（`684 挂载补取不越界到 683…`）。683 说的是**检索启动**
（建 running 轮、跑页对比较），684 说的是**完成事实的补取**（读 `similarity/rounds` 与
`similarity/round`）。挂载调用只产生一次「读完成事实」的请求，不存在任何检索启动请求面；
`683-start-no-poll.test.js` 两条用例仍 pass（`start()` 依旧只订约、不代发请求）。

**⑤ 模块化四子条自证。**

- **依赖接口不依赖实现**：`stream-wiring.js` 只调 `session.flush()`（导出的函数签名），
  不读会话内部字段；`WaterfallPage.vue` 只经 `this.$similarity?.flush()`。快照显示
  `stream-wiring.js` 的 import 面仍为空，未新增深引用。
- **单一职责**：`flush` 的全部输出仍只归属「完成事实的消费与交付」这一个问题；移走该问题，
  游标推进、通知、视图应用、重试槽一起失效（共灭），未掺入检索启动或渲染。
  `stream-wiring.js` 仍是「事件名→依赖调用」的唯一装配处，`open` 与四个业务事件同性质。
- **组合优先于继承**：无新增 `extends`；两处接线都是注入后转发。
- **状态纪律**：无新增模块级可变状态；`stateHolders` 快照仍为空，`@state-holder` 登记未变
  （`store.js`、`panel-stream.js` 之外无持有者）。新增逻辑未引入新全局可变状态。
- **单文件 20 KB**：`CODE_COUNT=0`，`WaterfallPage.vue=18698 B`（改动前 18536 B，+162 B）。

## 8. 未做与去向

- B、C 两条反例未触碰（按本单范围）。
- 未跑 e2e（本单未要求；改动只在单测可达的装配面上，`node --test` 已覆盖两入口与边界）。
- 未提交、未打 tag、未动 `dist/`。
- 本次未改 `beforeDestroy`：它仍只解订阅、不 `stop()` 会话（会话由 `main.js:100` 的根实例销毁统一停），
  与 684「离开瀑布流页不退订、不停 flush」一致。
- 红态采集用的中间快照留在 `artifacts/B05/m5/build/r21d-backup/`（撤回前）与
  `r21d-green-backup/`（恢复源），各三文件，仅供复核复现；删除被沙箱策略拦截，故保留。
