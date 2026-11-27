B05M5_BUILD_REVIEW_FIRST: PASS 5

## §1 判定

| 项 | 判定 |
|---|---|
| D（冷启动：挂载／首连在选择未知时执行，首个面板基线到达后不再补取） | PASS。旧字节 1 绿 3 红（§2.1），当前字节 4 绿（§2.2）；用 `src/web/main.js` 原文整段 `syncSelection` 驱动的探针，冷启动输入由「0 补取」变为「2 条读取＋1 条通知＋游标 `1`」（§2.3）；真 HTTP／真 SSE／真 `mounted()` 同型（§2.4）。 |
| I1 改动完备性 | PASS。相对 r18 基线（580 文件）＝1 改、1 增、0 删；声明的三个禁改文件字节与 r18 基线逐字节相同（§2.5）。 |
| I2 红→绿复现 | PASS。同一用例文件在旧 `src/web/main.js` 上 1 绿 3 红、在当前字节上 4 绿（§2.1／§2.2）；首条红点为「读取 `[]` ≠ `[[1,0]]`」。 |
| I3 消费端反证 | PASS。`selectionKnown`／`selectionSubscribers` 全仓只出现在 `src/web/main.js`；该文件无导出（`^export` 零命中）；三个状态改前即存在（§2.6）。 |
| I4 增量资格 | PASS。产品代码改动只在 `src/web/main.js`；对照组（选择在挂载前已就绪）在旧/新字节上交付次数均为 1、游标均为 `1`（§2.9）。 |
| 专门问题 1：用例输入是否与生产一致 | PASS。四条用例的选择都从 `[]` 起步、`selectedArtists: () => selection`；无 `selectedArtists: () => [1]` 预置；判定式从 `src/web/main.js` 原文取（§2.10）。 |
| 专门问题 2：「首个基线勾选为空」是否阻断 | 不阻断。该输入下实测零请求、零完成通知、游标不动（§2.7）；`artifacts/B05/m5/r9-reconstructed.md` 第 684 行 ① ② 只对「有画师」的集合定义基线与补取，没有「空集合也必须通知订阅者」的义务。 |
| O-1 生产判定式首项不改变任何观察输出 | 非阻断（§2.8）。 |
| O-2 「首个基线勾选为空」无专门用例 | 非阻断（§2.7）。 |
| O-3 新用例的 `next` 派生是内联副本 | 非阻断（§2.10）。 |
| O-4 报告 §3 的探针自带 legacy/wired 两份判定副本 | 非阻断（§2.11）。 |
| O-5 「面板先于挂载」对照时序在改动后多一次空读 | 非阻断（§2.9）。 |

## §2 反例输出

### 2.1 D 红态：旧 `src/web/main.js` ＋ 当前用例

仓外副本 `D:\tmp\b05m5-r19-20261121`，把 `src/web/main.js` 换成 r18 基线字节
（`a7bcba31b258ee85d9eca55cf1200204e65d9c1f99f7f4025480001443c5cca9`，6333 B；与
`D:\tmp\b05m5-r18-manifest.tsv` 里该行相同）。

```powershell
Set-Location D:/tmp/b05m5-r19-20261121
Copy-Item -LiteralPath D:/tmp/b05m5-r17-20261121/src/web/main.js src/web/main.js -Force
node --test tests/integration/waterfall/684-cold-start-baseline.test.js
```

```text
✖ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.5237ms)
✖ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.8827ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (1.9404ms)
✖ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.913ms)
ℹ tests 4
ℹ pass 1
ℹ fail 3

✖ failing tests:

✖ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.5237ms)
  AssertionError [ERR_ASSERTION]: 基线到达后按持久游标 0 发起一次补取
  + actual - expected
  + []
  - [ [ 1, 0 ] ]
```

完整日志：`D:\tmp\b05m5-r19-red.log`。

### 2.2 D 绿态：当前字节

```powershell
Set-Location D:/tmp/b05m5-r19-20261121
node --test tests/integration/waterfall/684-cold-start-baseline.test.js
```

```text
✔ 684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮 (2.4575ms)
✔ 684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过） (0.3172ms)
✔ 684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付） (0.3649ms)
✔ 684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知） (0.2855ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

完整日志：`D:\tmp\b05m5-r19-green.log`。

### 2.3 生产同源探针：真实 `syncSelection` 函数体 ＋ 真 session ＋ 真接线 ＋ 真 `mounted()`

探针 `D:\tmp\b05m5-r19-20261121\_probe-r19-real.mjs` 按大括号配对从 `src/web/main.js`
取出整个 `function syncSelection(panel) { … }` 原文，用 `Function(...)` 连同
`let selection = [] / let selectionKnown = false / let selectionSubscribers = null`
一起实例化——会话读写的闭包就是这段生产原文，不是它的副本。其余为真 `node:sqlite`
（第 1 轮 `completedSeq=1`）、真 `similarity-session.js`、真 `stream-wiring.js`＋
`panel-stream.js`、真 `WaterfallPage.vue` 的 `mounted()`；装配顺序同 `src/web/main.js`。

```powershell
Set-Location D:/tmp/b05m5-r19-20261121
node _probe-r19-real.mjs cold
```

当前字节：

```text
{"mode":"cold","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"first-open","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-unchanged-panel-refresh","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
```

把同一探针放到旧字节（`D:\tmp\b05m5-r17-20261121`，`main.js`＝`a7bcba31…`）：

```text
{"mode":"cold","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"first-open","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-unchanged-panel-refresh","reads":[],"notice":[],"cursor":"0","stillUnread":[1]}]}
```

完整日志：`D:\tmp\b05m5-r19-probes.log`。

### 2.4 真 HTTP ＋ 真 SSE ＋ 真面板 GET ＋ 真 `mounted()`

探针 `D:\tmp\b05m5-r19-20261121\_probe-d-http-prod.mjs`（同样从 `src/web/main.js`
取整段 `syncSelection` 原文；`node:sqlite` 真路由、真 `EventSource`、真
`/api/artist-panel` 与 `/api/waterfall/similarity/*`）。

```powershell
Set-Location D:/tmp/b05m5-r19-20261121
node _probe-d-http-prod.mjs
```

```text
{"handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted+open(selection unknown)","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
PROBE_DONE
```

### 2.5 I1 清单

```powershell
Set-Location 'D:/program files/tools/codeg-YDP'
$rows = Get-ChildItem src,tests -Recurse -File | ForEach-Object { "$($_.FullName.Substring((Get-Location).Path.Length + 1).Replace('\','/'))`t$((Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower())`t$($_.Length)" } | Sort-Object
Compare-Object (Get-Content D:/tmp/b05m5-r18-manifest.tsv) $rows
```

```text
COUNT=581
DIFFCOUNT=3
=> src/web/main.js	e67a133e0ab56051e7fb74516b977ab632f14553a79ab72fab2c93889d4a6ff0	6673
=> tests/integration/waterfall/684-cold-start-baseline.test.js	0c6e11771d205018cfab462ef6cf42dbad3ba0351559800e5740214dcf3463d9	6930
<= src/web/main.js	a7bcba31b258ee85d9eca55cf1200204e65d9c1f99f7f4025480001443c5cca9	6333
```

声明禁改的三份文件，当前哈希与 r18 基线行相同：

```text
src/web/waterfall/similarity-session.js	58d0ccf06bda57a9f64c7c2af0d569d0f6ba1bd60e693bdb247e30701bd99a33	13092
src/web/waterfall/WaterfallPage.vue	7b21502909905aac8175ce126ac4b91652b920a33a9cc5187cddda33a4237a34	18698
src/web/shell/stream-wiring.js	d1a2a90bd057be390fcb1c186471a64ff0657e481db23bee50e767e564a73203	1501
```

完整的 `main.js` 差异只有两处区域：第 63—66 行注释与第 67—68 行的判定式；其余
134 行逐行相同（头部 62 行＋尾部 72 行），旧文件 136 行、当前 140 行。

### 2.6 I3 符号面

```powershell
Set-Location 'D:/program files/tools/codeg-YDP'
rg -n "selectionKnown|selectionSubscribers" src
rg -n "^export" src/web/main.js
```

```text
src\web\main.js:53:  let selectionKnown = false;
src\web\main.js:54:  let selectionSubscribers = null;
src\web\main.js:58:      selectionSubscribers = cb;
src\web\main.js:68:      !selectionKnown || next.length !== selection.length || next.some((id, index) => id !== selection[index]);
src\web\main.js:70:    selectionKnown = true;
src\web\main.js:71:    if (changed) selectionSubscribers?.();
src\web\main.js:103:      selectionSubscribers = null;
（第二条命令零命中，退出码 1）
```

### 2.7 首个基线勾选为空（专门问题 2 的输入）

同一生产同源探针，`empty` 模式：首个面板读取返回 `{artists: []}`，之后再到达
`[1]` 的真实勾选变化。

```powershell
node _probe-r19-real.mjs empty
```

```text
{"mode":"empty","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"first-open","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-first-panel-baseline","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-unchanged-panel-refresh","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"after-real-selection","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
```

同一输入、无持久游标（`empty nocursor`）：

```text
{"mode":"empty","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"mounted","reads":[],"notice":[],"stillUnread":[]},{"tag":"first-open","reads":[],"notice":[],"stillUnread":[]},{"tag":"after-first-panel-baseline","reads":[],"notice":[],"stillUnread":[]},{"tag":"after-unchanged-panel-refresh","reads":[],"notice":[],"stillUnread":[]},{"tag":"after-real-selection","reads":[["since",1,null,1],["since",1,1,20]],"notice":[],"cursor":"1","stillUnread":[]}]}
```

### 2.8 判定式首项移除（O-1）

在副本上把判定式改成 `next.length !== selection.length || next.some(…)`（只去掉首项），
其余逐字不变：

```text
mutated: first term removed
IDENTICAL=True
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

（`IDENTICAL=True` 是对 `cold`／`known`／`empty` 三组探针在「有首项」与「无首项」两版
之间逐字比较的结果；六段 JSON 原文与 §2.3／§2.7／§2.9 所示相同，完整日志
`D:\tmp\b05m5-r19-mut-nofirst.log`。）

### 2.9 I4 对照组（选择在挂载前已就绪）

```powershell
node _probe-r19-real.mjs known          # 当前字节
# 换旧 main.js 后同一命令
node _probe-r19-real.mjs known
```

当前字节：

```text
{"mode":"known","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"panel-baseline-before-mount","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"mounted","reads":[["since",1,0,20],["round",1,1]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"first-open","reads":[["since",1,0,20],["round",1,1],["since",1,1,20],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-first-panel-baseline","reads":[["since",1,0,20],["round",1,1],["since",1,1,20],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-unchanged-panel-refresh","reads":[["since",1,0,20],["round",1,1],["since",1,1,20],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
```

旧字节：

```text
{"mode":"known","handlers":["panel-changed","review-changed","crawl-changed","waterfall-changed","open"],"out":[{"tag":"panel-baseline-before-mount","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"mounted","reads":[],"notice":[],"cursor":"0","stillUnread":[1]},{"tag":"first-open","reads":[["since",1,0,20],["round",1,1],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-first-panel-baseline","reads":[["since",1,0,20],["round",1,1],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]},{"tag":"after-unchanged-panel-refresh","reads":[["since",1,0,20],["round",1,1],["since",1,1,20]],"notice":[[1,1]],"cursor":"1","stillUnread":[]}]}
```

两版在该时序上的交付都是 1 次通知（`[[1,1]]`）、游标 `1`、无残留未读；差异只有空读
条数 3→4（O-5）。该时序在生产装配里不可达：`refresh()` 的 `.then` 在 `$mount` 之后
才执行。

### 2.10 专门问题 1：四条用例的输入构造

```powershell
rg -n "selectedArtists|let selection|^test\(" tests/integration/waterfall/684-cold-start-baseline.test.js
rg -n "selectedArtistIdsOf" tests/integration/waterfall/684-cold-start-baseline.test.js
```

```text
29:  let selection = [];
30:  let selectionKnown = false;
46:    selectedArtists: () => selection,
83:test('684 冷启动：挂载与首连都在选择为空时执行，首个面板基线到达即交付该轮', async () => {
100:test('684 冷启动：无游标时首个基线只写基线游标、不回放历史（原文 ① 不被本改法绕过）', async () => {
115:test('684 对照：选择在挂载前已就绪时行为不变（挂载入口交付一次、不重复交付）', async () => {
134:test('684 对照：同一份勾选重复到达不新增补取（只有真的变化才通知）', async () => {
（第二条命令零命中，退出码 1）
```

前两条即「挂载时选择为空、随后基线到达」；第 3 条是刻意的对照组；第 4 条也以 `[]`
起步。四条都没有 `selectedArtists: () => [1]` 预置。判定式由用例从 `src/web/main.js`
原文切片求值（`const productionChanged = new Function('selectionKnown','next','selection', ...)`），
不是另写一份。`next` 的派生（`filter(selected).map(artistId).sort`）是生产
`selectedArtistIdsOf` 的内联副本，未 import 该导出（O-3）。

### 2.11 报告 §3 探针的字节来源（O-4）

```powershell
Get-Content artifacts/B05/m5/build/probe-r24-d-legacy.txt
Get-Content artifacts/B05/m5/build/probe-r24-d-wired.txt
Select-String -LiteralPath artifacts/B05/m5/build/probe-r23-d.mjs -Pattern "mode === 'legacy'"
```

```text
{"mode":"legacy","changed":false,"reads":[],"notice":[],"cursor":"0","stillUnread":[1]}
RED
{"mode":"wired","changed":true,"reads":[[1,0]],"notice":[1],"cursor":"1","stillUnread":[]}
GREEN
37:const changed = mode === 'legacy'
```

报告 §3 的数字（读取 0→1、通知 0→1、游标 `0`→`1`、未读 `[1]`→`[]`）与
`probe-r24-d-legacy/wired.txt` 对得上；但该探针文件里 `legacy`／`wired` 两份判定式都是
探针自带的副本，不读 `src/web/main.js`。生产字节由 §2.1—§2.4 的用例与探针覆盖。

## §3 观察项（非阻断）

- **O-1**：生产判定式首项 `!selectionKnown ||` 不改变任何观察输出——去掉首项后四条用例仍
  4/4 绿，`cold`／`known`／`empty` 三组探针输出逐字相同（§2.8）；报告 §5 已自行登记。
- **O-2**：「首个基线勾选为空」没有专门用例（§2.7 输出为零请求、零通知、游标不动，报告 §9 自曝）。
- **O-3**：新用例只把「是否变化」判定式取自 `main.js` 原文；`next` 的派生是
  `selectedArtistIdsOf` 的内联副本（§2.10）。生产字节的整段函数体由 §2.3／§2.4 的探针覆盖。
- **O-4**：报告 §3 的 `probe-r23-d.mjs` 自带 legacy/wired 两份判定副本，不是生产字节（§2.11）。
- **O-5**：对照时序「面板先于挂载」在改动后多一次空 `completed-rounds` 读取（3→4 条），
  交付次数与游标不变（§2.9）；该时序在生产装配中不可达。
