B05M5_BUILD_REVIEW_FIRST: FAIL 1

## 判定

| 项 | 判定 |
|---|---|
| A（改既有断言时同时移除后轮可成功的输入） | PASS |
| B（整批成功后还有未读轮） | PASS |
| C（单次广播、共享游标） | PASS |
| D（已有游标时，仅重连或回页无法补取） | FAIL 1 |
| I1 改动完备性 | PASS：3 新增 / 8 修改 / 0 删除，逐项对上四单申报；无未申报改动 |
| I2 红→绿复现 | A／B／C PASS；D 的申报红绿对上，但生产冷启动输入仍红（见下） |
| I3 消费端反证 | PASS：旧符号代码零命中；同轮只应用一次由持久游标承担；`flush` 有生产读者 |
| I4 增量资格 | PASS：改动全在四单声明的可写范围；A／B／C／D 合并跑 28/28 绿 |

## 反例输出

### A · 旧实现红、当前实现绿（PASS）

真实输入：同画师两轮、持久游标 `0`、两条完成事件、视图回调恒失败。解析钩子只把会话模块指向旧实现 `D:\tmp\b05m5-r16-20261121`（12,734 B），用例文件是当前字节。

```powershell
node --import ./artifacts/B05/m5/build/r21-hooks.mjs --test tests/unit/waterfall/1041-cursor-prefix.test.js
```

```text
✖ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
  AssertionError [ERR_ASSERTION]: 后轮事件只重试早轮：后轮一律不处理（方案 §2.6 ②）
  true !== false
ℹ tests 7
ℹ pass 3
ℹ fail 4
EXIT=1
```

```powershell
node --test tests/unit/waterfall/1041-cursor-prefix.test.js
```

```text
ℹ tests 7
ℹ pass 7
ℹ fail 0
EXIT=0
```

同输入、不经测试框架：

```powershell
node artifacts/B05/m5/build/r21-old-input.mjs r16
node artifacts/B05/m5/build/r21-old-input.mjs current
```

```text
SAME_INPUT {"version":"r16","applies":3,"notified":[],"cursor":"0"}
SAME_INPUT {"version":"current","applies":2,"notified":[],"cursor":"0"}
```

把新增的那一条断言 `server.fetched.includes(2)` 去掉、其余逐字不变，再跑旧实现：目标用例回到绿，只剩 r16 原有的三条红。

```text
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
ℹ tests 7
ℹ pass 4
ℹ fail 3
EXIT=1
```

判定：PASS。新断言在旧实现上红、当前实现上绿，输入与 r20 一致；删掉它 A 精确复现。r17 §5 曾把 r20 的改断言判为「收紧」，该判定已被 r10 §A 用同一输入推翻；本轮以双向实跑为准。

### B · 整批 25 轮（PASS）

真实输入：游标 `0`、同画师 25 个已完成轮、此前事件均未达、只送尾轮事件、所有视图应用成功。

```powershell
node _r18probe.mjs "D:/program files/tools/codeg-YDP" B
```

```text
B {"delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25],"reads":[[1,0,20],[1,20,20]],"cursor":"25"}
EXIT=0
```

同一探针对修复前字节 `D:\tmp\b05m5-r17-20261121`：

```text
B {"delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"reads":[[1,0,20]],"cursor":"20"}
EXIT=0
```

```powershell
node --test tests/unit/waterfall/684-batch-continuation.test.js
```

```text
ℹ tests 5
ℹ pass 5
ℹ fail 0
EXIT=0
```

判定：PASS。修复前只交付 1—20、游标 20、只取一次；当前 1—25 全交付、游标 25、两次升序取数。

### C · 单次广播、共享持久游标（PASS）

真实输入：两个会话共享同一持久存储，均注册成功的视图回调；一次广播、两个订阅者各收一帧；第一会话先提交游标 `1`，第二会话再处理同一帧。

```powershell
node _r18probe.mjs "D:/program files/tools/codeg-YDP" C
```

```text
C {"stats":{"A":{"notice":[10],"views":1},"B":{"notice":[],"views":0}},"cursor":"1"}
EXIT=0
```

同一探针对修复前字节：

```text
C {"stats":{"A":{"notice":[10],"views":1},"B":{"notice":[10],"views":1}},"cursor":"1"}
EXIT=0
```

```powershell
node --test tests/unit/waterfall/684-single-broadcast.test.js
```

```text
ℹ tests 3
ℹ pass 3
ℹ fail 0
EXIT=0
```

判定：PASS。修复前第二会话仍通知 `[10]`、仍应用视图 1 次；当前第二会话通知 0、视图应用 0、游标停在 `1`。

### D · 冷启动的回页／首连（FAIL 1）

**缺陷一句话**：冷启动（首个面板读取返回前）挂载 `flush` 与首连 `open` 都发生在画师选择为空时，两个恢复入口均零补取；首个面板基线只建基线、不再触发补取，断线／关闭期间完成的轮要等下一次真实勾选变化才交付。

**复现步骤**（仓外副本 `D:\tmp\b05m5-r18-20261121`，产品仓只读）：

1. 冷启动时序、选择未就绪：

```powershell
Set-Location D:/tmp/b05m5-r18-20261121
node _probe-d-cold3.mjs open-before-baseline
```

```text
{"when":"open-before-baseline","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":0,"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":0,"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-real-selection-change","reads":2,"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
EXIT=0
```

2. 对照：同一探针、选择在挂载前已就绪（`known`）——同一入口交付：

```powershell
node _probe-d-cold3.mjs open-before-baseline known
```

```text
{"when":"open-before-baseline","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":3,"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-first-panel-baseline","reads":3,"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-real-selection-change","reads":4,"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
EXIT=0
```

3. 基线后选择已就绪、再重连（`_r18probe.mjs` 的 D）：

```powershell
node _r18probe.mjs "D:/program files/tools/codeg-YDP" D
```

```text
D {"handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mount(selection=[])","reads":0,"notice":[],"cursor":"0"},{"tag":"panel-baseline","reads":0,"notice":[],"cursor":"0"},{"tag":"reconnect-open","reads":1,"notice":[11],"cursor":"1"}]}
EXIT=0
```

4. 真 HTTP：真 SSE、真面板 GET、真相似路由、真 `WaterfallPage.mounted()`；首连 `open` 在面板基线之前到达，两个恢复入口都在选择为空时执行：

```powershell
node _probe-d-http-exit.mjs
```

```text
{"handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted+open(selection unknown)","reads":0,"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":0,"notice":[],"cursor":"0","stillUnread":[1]}]}
PROBE_DONE
EXIT=0
```

5. 修复前字节（`D:\tmp\b05m5-r17-20261121`）同输入的两种时序都零补取，且处理器表没有 `open`：

```powershell
Set-Location D:/tmp/b05m5-r17-20261121
node _probe-d-final.mjs before
node _probe-d-final.mjs after
```

```text
{"when":"before","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed"],"out":[{"tag":"mount(selection=[])","reads":0,"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"panel-baseline","reads":0,"notice":[],"cursor":"0","stillUnread":[1]}]}
{"when":"after","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed"],"out":[{"tag":"mount(selection=[])","reads":0,"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"panel-baseline+open","reads":0,"notice":[],"cursor":"0","stillUnread":[1]}]}
```

**期望 vs 实际**：

- 期望：首个面板基线到达后（或首连 `open` 时）该轮已交付——`notice` 一条 `[[1,1]]`、`cursor` 为 `"1"`、`stillUnread` 为空。
- 实际：`after-first-panel-baseline` 仍 `reads:0`、`notice:[]`、`cursor:"0"`、`stillUnread:[1]`；只有 `after-real-selection-change` 才交付。真 HTTP 同型。
- 对照：把选择在挂载前预置为 `[1]`，同一入口 `mounted reads:3 / notice:[[1,1]] / cursor:"1"`；证明不是探针不工作，而是冷启动输入下两个恢复入口都空转。

r10 §D 的原始输入（画师仍勾选、选择已就绪）在当前实现上已绿：`mounted` 在选择预置为 `[1]` 时交付（上面第 2 条对照：reads 3 / notice `[[1,1]]` / cursor `"1"`）；`open` 在基线后接力也交付（`_r18probe.mjs` 的 `reconnect-open`：reads 1 / notice `[11]` / cursor `"1"`）。本轮判红的是同一义务的另一条生产输入——两次恢复入口执行时选择尚未就绪，基线的到达不再触发任何补取。

**用例输入与生产装配的差异**：

```javascript
// tests/unit/waterfall/684-recovery-entry.test.js（两份 bench）
selectedArtists: () => [1],

// artifacts/B05/m5/build/probe-r21-d.mjs（报告 §4 的 GREEN）
selectedArtists: () => [1],

// src/web/main.js（生产装配）
let selection = [];
const changed = selectionKnown && (...);
```

`684-recovery-entry` 的两份 bench 与 r21-d §4 的 `mount.reads=1` 都把选择预置为 `[1]`，并直接调 `handlers.open()` / `session.flush()`；生产首屏在 `$mount` 时 `selection` 仍为 `[]`，首个面板读取的 `changed` 为假（只建基线，不通知订阅者）。现有用例没有一份使用「挂载／首连时选择为空、随后面板基线到达」的输入。即：报告声称的「回页（挂载）补取并交付一次」只在预置选择下成立，同一挂载钩子在冷启动输入下 `reads:0`。

**对应最高要求**：1（功能完整）。§684 的「错过事件／跨断线补取」在冷启动时序没有可运行证据支持交付。

### I1 · 改动清单（PASS）

基线 `D:\tmp\b05m5-r17-manifest.tsv`（577 文件，SHA-256 `77b6869d51e8772525fdbccba0e1bedc4c1601164023afdfdfc84eb8060be794`）；当前清单 580 文件（SHA-256 `252c900ccc54b59c4d3b93698ff3bf79b9b7c18d6ad198e582d8d0a438d39284`）。

```powershell
$rows = Get-ChildItem src,tests -Recurse -File | ForEach-Object {
  "$($_.FullName.Substring((Get-Location).Path.Length + 1))`t$((Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower())`t$($_.Length)"
}
$cur = $rows | Sort-Object
$base = Get-Content D:/tmp/b05m5-r17-manifest.tsv
Compare-Object $base $cur | ForEach-Object { "$($_.SideIndicator) $($_.InputObject)" }
```

```text
=> src\web\shell\stream-wiring.js	d1a2a90bd057be390fcb1c186471a64ff0657e481db23bee50e767e564a73203	1501
=> src\web\waterfall\similarity-session.js	58d0ccf06bda57a9f64c7c2af0d569d0f6ba1bd60e693bdb247e30701bd99a33	13092
=> src\web\waterfall\WaterfallPage.vue	7b21502909905aac8175ce126ac4b91652b920a33a9cc5187cddda33a4237a34	18698
=> tests\unit\waterfall\1041-complete-once.test.js	1a2b978ca342a2eac4b4235afc9b6b6b1f403170844223c9c46817412c55561c	1345
=> tests\unit\waterfall\1041-cursor-prefix.test.js	8319b4a864b013532c88750ef7da386b458382b3dc3a82fe478ff822e5c059ba	15575
=> tests\unit\waterfall\1041-session-entry.test.js	85fbbb345dbe006f9ee920b266c079d8f987de638e5f467a2d12bf152cd3d739	2822
=> tests\unit\waterfall\684-batch-continuation.test.js	320a2f5f2122ed7b7f52d374df0053b7d71bd7571425442c4cc262a178ed9e0e	5093
=> tests\unit\waterfall\684-recovery-entry.test.js	32fad12a5792d524a9b26f864575e1bc01560a727f3b90429196437ddfb11081	4462
=> tests\unit\waterfall\684-single-broadcast.test.js	d05a5920083684c356b7447327b9e7827951e04bc1b5f3c98b722bcfcb912fe3	3803
=> tests\unit\waterfall\similarity-session.test.js	c9803100f645714b42da035d0226ccd7230a4929ed9444ceaffba61cc258fb00	4858
=> tests\unit\web\1041-stream-wiring.test.js	e9a426b318bcdf04dbe8ed93b3ec8ccc0743f6659871460cac6ed899fb0547f2	2747
<= src\web\shell\stream-wiring.js	04d32399df448ce8356386efd801c432d5821e5a8a7ddb3c00b6f2f447871bed	1246
<= src\web\waterfall\WaterfallPage.vue	ae375f6dbedca200b4ba9e4693df9b03052ac265782f6805d2de57a4865b36a0	18536
<= src\web\waterfall\similarity-session.js	b3383e144cd5c306399503f7bdd047f459e1eb89337a62ad164d65b7f3c2f8a2	11465
<= tests\unit\waterfall\1041-complete-once.test.js	538f737bb239b6c0ad07248440f7ee564855420cf1f21d0f22246cd6698afdea	1148
<= tests\unit\waterfall\1041-cursor-prefix.test.js	74bf33bc3f4aada3e7a01b096c8b519bf740a514fa31d104158625a6962d5c5a	15293
<= tests\unit\waterfall\1041-session-entry.test.js	7137a47f953e5d717113bd5eb7944a6a01d99658f6b9e045de90fc4b6958835c	1948
<= tests\unit\waterfall\similarity-session.test.js	7174b4b1379f8ef033fafc897e5b6c44ca0e05dfe61f6db698972d69ca9ca951	4745
<= tests\unit\web\1041-stream-wiring.test.js	63c4fd6704f48e03c3d81591b6baa88911b97615d979dd8285339776327662d6	2305
```

新增 3 ＝ `684-batch-continuation`（B §6）、`684-single-broadcast`（C §7）、`684-recovery-entry`（D §4）；修改 8 ＝ 三个产品文件（三单各自声明）＋五个既有用例（A §3、C §7.1、D §6）。无未申报改动。

### I3 · 消费端反证（PASS）

删除符号在代码中零命中：

```powershell
rg -n "consumedRounds|consumedOf" src tests
rg -n "\bcursors\b" src tests
```

```text
tests\unit\waterfall\1041-verify-retry.test.js:2:// 首次消费、补跑、重试三条路径共用 consumedRounds 唯一提交判定。
（`cursors` 无输出）
```

仅剩一条注释文字，无代码引用。同轮只应用一次的闸门由持久游标承担（不是改名的会话内 Map）：

```javascript
function cursorOf(artistId) { return readSimilarityCursor(storage, artistId); }
if (cursor != null && completed.completedSeq <= cursor) return 'skipped';
// similarity-model.js：if (current != null && completedSeq <= current) return; // 只增不减
```

C 的实跑即行为反证：两个会话共享同一持久存储，第一会话提交后第二会话同帧 `notice:[] / views:0`；会话内不存在第二份「已交付轮」集合。

`flush` 有真实生产读者：`WaterfallPage.vue` 的 `mounted()` 与 `stream-wiring.js` 的 `open` 处理器；不是测试专用入口。

### I4 · 增量资格（PASS）

11 个改动路径全部落在四单声明的可写范围（见 I1）；四条整改合并跑相关用例 28/28 绿，未发现互相破坏：

```powershell
node --test tests/unit/waterfall/684-batch-continuation.test.js tests/unit/waterfall/684-single-broadcast.test.js tests/unit/waterfall/684-recovery-entry.test.js tests/unit/web/1041-stream-wiring.test.js tests/unit/waterfall/1041-session-entry.test.js tests/unit/waterfall/1041-complete-once.test.js tests/unit/waterfall/1041-cursor-prefix.test.js
```

```text
ℹ tests 28
ℹ pass 28
ℹ fail 0
EXIT=0
```

结构面：三个产品改动文件无 `extends`；`@state-holder` 全仓 0 命中；钩子扩展名 `>20000 B` 计数 `CODE_COUNT=0`（`WaterfallPage.vue` 18,698 B、`similarity-session.js` 13,092 B）。
