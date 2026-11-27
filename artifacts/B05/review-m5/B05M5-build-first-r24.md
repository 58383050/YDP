B05M5_BUILD_REVIEW_FIRST: FAIL 1

# B05 M5 施工一审增量 r24（r33 归因矩阵）

范围：只判 r33 是否闭合 r23 的三处不成立（§2 矩阵覆盖、§3 无红证行、§4 装置可复跑）。D-01／S-02／S-03 的功能红绿已在 r22 判成立，本单不重开。

## §1 结论

FAIL 1。

| 判据 | 判定 |
|---|---|
| 1 矩阵覆盖两份文件的全部差异 | **不成立**（§2） |
| 2 五处「无红证」逐处定性 | 成立（§3）：五处均为注释／等价重构／删死分支，无一需删 |
| 3 装置可复跑 | 成立（§4）：按报告坐标自建装载器复跑 4 处，输出与报告一致 |
| 4 产品字节与 r32 结束一致 | 成立（§5） |
| 5 五条最高要求 | 1／5 不成立，2／3／4 成立（§6） |

阻断项（1 条，详见 §2）：

1. `git diff --no-index --unified=0` 实测 **19** 个 hunk，矩阵只列 **16** 行，漏 `-65,5 +65,10`、`-135,0 +146,7`、`-201,27 +217,13`；三处逐个还原后分别产生 3 行反例变红、9 行反例变红、模块语法错误。报告 §1 已自述「自算 LCS 为 19 处（多出的 3 处＝游标/基线大改写，TSV 未列）」，却按 16 行结案。

## §2 判据 1：矩阵覆盖

### 2.1 行级 diff 实测 19 个 hunk

命令：

```
git diff --no-index --unified=0 -- artifacts/B05/m5/build/similarity-session.fixed.js src/web/waterfall/similarity-session.js
```

实际输出（`@@` 行，逐行）：

```
@@ -16 +16 @@
@@ -65,5 +65,10 @@ export function createSimilaritySession({
@@ -79,2 +84,5 @@ export function createSimilaritySession({
@@ -82,4 +90,2 @@ export function createSimilaritySession({
@@ -93,0 +100,4 @@ export function createSimilaritySession({
@@ -110 +120 @@ export function createSimilaritySession({
@@ -115 +124,0 @@ export function createSimilaritySession({
@@ -125 +134,2 @@ export function createSimilaritySession({
@@ -132 +142 @@ export function createSimilaritySession({
@@ -135,0 +146,7 @@ export function createSimilaritySession({
@@ -145,0 +163 @@ export function createSimilaritySession({
@@ -150,4 +167,0 @@ export function createSimilaritySession({
@@ -158,0 +173 @@ export function createSimilaritySession({
@@ -164 +178,0 @@ export function createSimilaritySession({
@@ -190 +204 @@ export function createSimilaritySession({
@@ -198 +212,3 @@ export function createSimilaritySession({
@@ -201,27 +217,13 @@ export function createSimilaritySession({
@@ -229,3 +231,14 @@ export function createSimilaritySession({
@@ -256,9 +269,9 @@ export function createSimilaritySession({
```

计数：19。固定行 292、产品行 305、`fixed.js` 14785 B、产品 14988 B。

### 2.2 矩阵 16 行与 git hunk 的坐标对齐

解析报告表第 1 列坐标，与 git `@@` 逐行对齐（脚本：读报告 16 行、读 `git diff` 的 19 个 `@@`、按 `-a,b`/`+c,d` 匹配）：

```
report rows parsed 16
git hunks 19
row 1: -16,1 +16,1 -> git#1
row 2: -79,2 +84,5 -> git#3
row 3: -82,4 +90,2 -> git#4
row 4: -93,0 +100,4 -> git#5
row 5: -110,1 +120,1 -> git#6
row 6: -115,1 +124,0 -> git#7
row 7: -125,1 +134,2 -> git#8
row 8: -132,1 +142,1 -> git#9
row 9: -145,0 +163,1 -> git#11
row 10: -150,4 +167,0 -> git#12
row 11: -158,0 +173,1 -> git#13
row 12: -164,1 +178,0 -> git#14
row 13: -190,1 +204,1 -> git#15
row 14: -198,1 +212,3 -> git#16
row 15: -229,3 +231,14 -> git#18
row 16: -256,9 +269,9 -> git#19
missing git hunks: #2 -65,5 +65,10 ; #10 -135,0 +146,7 ; #17 -201,27 +217,13
```

即矩阵 16 行 = git 19 hunk 去掉 #2／#10／#17。**判据 1 不成立。**

### 2.3 漏项 #2：还原后 3 行反例变红

```
$env:R24_VARIANT='D:\tmp\r24b-v2.js'; Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --input-type=module -
```

与当前绿态基线（`D:\tmp\r24-base-fresh.txt`，11 行）逐行比对，差异 3 行：

```
base: D-no-next {"mode":"sample0",...,"cursor":"2","unread":[]}
got : D-no-next {"mode":"sample0",...,"cursor":"0","unread":[1,2]}
base: D-next-control {"mode":"sample0",...,"reads":[[1,null,1],[1,0,20],[1,2,20]],"cursor":"2","unread":[]}
got : D-next-control {"mode":"sample0",...,"reads":[[1,null,1],[1,0,20],[1,0,20]],"cursor":"0","unread":[1,2]}
base: S02 {...,"reads":[[1,4,20],[1,4,20],[1,6,20]],"cursor":"6","unread":[]}
got : S02 {...,"reads":[[1,4,20],[1,4,20],[1,4,20]],"cursor":"4","unread":[5,6]}
```

三条用例同时变红：

```
$env:R24_VARIANT='D:\tmp\r24b-v2.js'; node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --test tests/unit/waterfall/1041-complete-once.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/integration/waterfall/684-cold-start-baseline.test.js
=== git#2 EXIT=1
ℹ tests 17
ℹ pass 5
ℹ fail 12
```

### 2.4 漏项 #10：还原后 9 行反例变红

```
$env:R24_VARIANT='D:\tmp\r24b-v10.js'; Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --input-type=module -
```

差异 9 行（节录首 4 行 + S02）：

```
base: D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
got : D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[2],"notices":[],"cursor":"0","unread":[1,2]}
base: D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
got : D-next-control {"mode":"sample0","reads":[[1,null,1]],"got":[2,2],"notices":[],"cursor":"0","unread":[1,2]}
base: S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
got : S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20]],"got":[6,6],"notices":[],"cursor":"4","unread":[5,6]}
```

三条用例：

```
=== git#10 EXIT=1
ℹ tests 17
ℹ pass 1
ℹ fail 16
```

### 2.5 漏项 #17：还原后模块不可加载

```
$env:R24_VARIANT='D:\tmp\r24b-v17.js'; Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --input-type=module -
```

实际输出：

```
file:///D:/program%20files/tools/codeg-YDP/src/web/waterfall/similarity-session.js:246
      if (rounds.length === 0) break;
                               ^^^^^
SyntaxError: Illegal break statement
```

退出码 1，11 行探针输出全部为空。

### 2.6 矩阵 16 行还原不到 fixed

把报告 16 行坐标自下而上逐处还原，结果：

```
16-row revert bytes 14325 lines 290
differing lines vs fixed: 226
first difference at line 65
```

用全部 19 个 hunk 还原：

```
ALL revert == fixed ? true size 14785 lines 292 fixedLines 292
```

即报告矩阵若照做，得到的文件与 `similarity-session.fixed.js` 差 226 行，第一处差异正落在漏掉的 `-65,5 +65,10`（`advanceCursor` 重写）。**16 行不是全部差异的子集等价物，是缺项的子集。**

## §3 判据 2：五处「无红证」逐处定性

### 3.1 报告申报的五处

报告 §2.2 与 §4 写「1、2、5、6、8 还原后无任何反例变红、也无任何用例失败」，按坐标对齐到 git hunk 分别是 git#1、git#3、git#6、git#7、git#9。用报告自己的变体文件（`D:\tmp\attrib-h<n>.js`）复跑，逐处核对：

```
report#1 exit=0 lines=11 diff=0
report#2 exit=0 lines=11 diff=0
report#5 exit=0 lines=11 diff=0
report#6 exit=0 lines=11 diff=0
report#8 exit=0 lines=11 diff=0
```

三条用例同样 5×17/17 pass：

```
=== report#1 EXIT=0  ℹ tests 17 / pass 17 / fail 0
=== report#2 EXIT=0  ℹ tests 17 / pass 17 / fail 0
=== report#5 EXIT=0  ℹ tests 17 / pass 17 / fail 0
=== report#6 EXIT=0  ℹ tests 17 / pass 17 / fail 0
=== report#8 EXIT=0  ℹ tests 17 / pass 17 / fail 0
```

### 3.2 逐处定性（删或保留）

| 报告# | git# | 坐标 | 内容 | 定性 | 依据 |
|---|---|---|---|---|---|
| 1 | 1 | -16 +16 | 文件头注释措辞（「flush 先走升序批次…」→「flush 先按 roundId 逐条核对待办…」） | 注释，非死改动，可保留 | 无功能语义，删与不删都不影响行为 |
| 2 | 3 | -79,2 +84,5 | `queueForRetry` 把 `pendingRefresh.set(...)+return` 早退结构改为 `if (!existing) {…} else {…}` 后统一 `set` | 等价重构，非死改动，可保留 | 两条分支最后都 `pendingRefresh.set`；`existing` 更新路径与新建路径互斥，语义等价 |
| 5 | 6 | -110 +120 | `scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0])` → `scheduleHead(artistId)` | 等价重构（同义函数抽取），非死改动 | `scheduleHead` 函数体就是这一行 |
| 6 | 7 | -115 +124,0 | 删 `else if (outcome === 'failed') scheduleRetry(...[0])` | **删除死分支** | `consumeRound` 返回 `failed` 前已 `scheduleHead`（产品 `:162-164`、`:172-174`），该 `else if` 不可达；删掉不改变行为 |
| 8 | 9 | -132 +142 | `consumeRound` 头注释措辞 | 注释，非死改动，可保留 | 无功能语义 |

**五处无一是「必须删的新增死改动」**：2 处注释、2 处等价重构、1 处删除死分支。判据 2 成立。

### 3.3 报告 §4 的措辞问题（观察，非阻断）

报告 §4 写「这 5 处的还原差异都落在『同一行为的等价写法』上：1＝注释措辞；2＝`queueForRetry` 新增分支的提前返回；5／6＝`scheduleRetry(...[0])` 与 `scheduleHead(...)` 同义、删掉的 `else if (outcome === 'failed')` 分支未被探针与三条用例走到；8＝注释措辞」——与实测一致。本单判据 2 认可。

## §4 判据 3：装置可复跑

### 4.1 报告交付了什么

报告 §2 给了还原算法（d>0 替换、d=0 插入）、变体路径 `D:\tmp\attrib-h<i>.js`、探针命令与三条测试命令，并给出 16 个变体文件已落盘。**缺的是「如何把变体装载进 Node 进程」**：报告没给 `--import` hook 或 `registerHooks` 代码。第三方拿到 `attrib-h<i>.js` 无法直接运行探针。

### 4.2 我自建装载器后的复跑

装载器 `D:\tmp\b05m5-r24-hook.mjs`（`registerHooks` 拦截 `src/web/waterfall/similarity-session.js` 的 load，返回 `R24_VARIANT` 指向的变体源码）：

抽查 1（报告#1，注释）：`report#1 exit=0 lines=11 diff=0`，三条测试 17/17 pass。

抽查 2（报告#3，`queueForRetry` 的 `rows.sort` + `pendingRefresh.set` 位置重排）：

```
$env:R24_VARIANT='D:\tmp\attrib-h3.js'; Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --input-type=module -
report#3 exit=0 lines=11 diff=6
```

抽查 3（报告#10，`consumeRound` 入口判重）：

```
report#10 exit=1 lines=0 diff=11
SyntaxError: Identifier 'seen' has already been declared
```

抽查 4（报告#15，`flushForArtist` 顺序重写）：`report#15 exit=null lines=0 diff=11`（探针挂死，与报告一致）。

16 处全部复跑结果（报告变体 vs 绿态基线）：

```
report#1 exit=0 lines=11 diff=0
report#2 exit=0 lines=11 diff=0
report#3 exit=0 lines=11 diff=6
report#4 exit=0 lines=11 diff=6
report#5 exit=0 lines=11 diff=0
report#6 exit=0 lines=11 diff=0
report#7 exit=0 lines=11 diff=4
report#8 exit=0 lines=11 diff=0
report#9 exit=0 lines=11 diff=3
report#10 exit=1 lines=0 diff=11
report#11 exit=0 lines=11 diff=3
report#12 exit=0 lines=11 diff=9
report#13 exit=0 lines=11 diff=6
report#14 exit=0 lines=11 diff=4
report#15 exit=null lines=0 diff=11
report#16 exit=0 lines=11 diff=4
```

与报告 §2.3／§2.4 的红态分布逐行一致（3／4／7／9／11／12／13／14／16 有红，10 语法错、15 挂死，1／2／5／6／8 无红）。**变体文件本身与报告声明一致，可复跑；缺的只是装载说明。**

### 4.3 变体与 git hunk 逐字节一致

抽查 8 对（报告编号 ↔ git 编号），逐字节相同：

```
report#2 vs git#3: same=true sizes=14871/14871
report#3 vs git#4: same=true sizes=15038/15038
report#4 vs git#5: same=true sizes=14877/14877
report#6 vs git#7: same=true sizes=15089/15089
report#10 vs git#12: same=true sizes=15291/15291
report#15 vs git#18: same=true sizes=14595/14595
report#16 vs git#19: same=true sizes=14798/14798
report#12 vs git#14: same=false sizes=15041/15041
```

（报告#12 与 git#14 只差 `consumedRounds.set` / `advanceCursor` 两行顺序，探针输出同为 9 行变红，不影响归因。）

### 4.4 判据 3 判定

**成立（有条件）**：变体字节、探针命令、测试命令都可复跑；16 处红态分布与报告一致。唯一缺口是装载方式未写进报告——这是「第三方要多做一步」，不是「结果不可复现」。按判据 3「每处的命令与输出是否足够第三方复跑」，本单判：**命令足够（变体路径＋探针＋测试都在），装载代码不足但可由 Node 标准 API 补出**，归观察项，不阻断。

## §5 判据 4：产品字节与 r32 结束一致

```
> (Get-Item 'src/web/waterfall/similarity-session.js').Length
14988
> (Get-FileHash 'src/web/waterfall/similarity-session.js' -Algorithm SHA256).Hash
DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
> (Get-Item 'src/web/waterfall/similarity-session.js').LastWriteTime
2026/11/22 07:37:21
```

备份与产品逐字节相同：

```
attrib-orig.js 14988 dc7fc91e893a5dd591ef29ee55629f3a566b285f79cb443332271234a4f8b015
product        14988 dc7fc91e893a5dd591ef29ee55629f3a566b285f79cb443332271234a4f8b015
```

与 `report-r32-attrib.md:28`「07:20 重导出 --unified=0 差异（当前 14988 B，sha dc7fc91e）」一致。**判据 4 成立。**

## §6 五条最高要求表态

| 条目 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **不成立** | 改动全集 19 hunk，矩阵只覆盖 16；漏掉的 `-65,5`／`-135,0`／`-201,27` 三处逐个还原分别产生 3 行／9 行反例变红与语法错误（§2.3—§2.5），即本批「删除自检」义务对这三处没有可运行证据 |
| 2 模块化（四子条＋20 KB） | **成立** | 依赖接口：本文件只 import `similarity-model.js`／`similarity-api.js` 的导出名（`src/web/waterfall/similarity-session.js:17-18`），无深引内部路径。单一职责：本文件只答「完成事实一次性消费＋视图刷新编排」一问——移走该问题，`flush`／`consumeRound`／`drainPending`／`advanceCursor`／`replayHead`／`queueForRetry`／`scheduleHead` 全部输出一起失效（共灭），不出现「还…还…顺手…」。组合优先：`rg -n "\bextends\b" src/web/waterfall/similarity-session.js` 0 命中。状态纪律：`rg -n "@state-holder" src` 0 命中，可变状态全在 `createSimilaritySession` 闭包内（`pendingRefresh`／`refreshRetryTimers`／`consumedRounds`／`pendingCompletions`／`flushChain`／`appliedSubscribers`／`started`），无模块级持有者。20 KB：14988 B ≤ 20000 |
| 3 禁止补丁套补丁 | **成立** | 本轮无新增旁路／兼容层：`advanceCursor` 仍是游标唯一写入口（`consumeRound` 内原有的 `advanceCursor(artistId, completed.completedSeq)` 已删，`rg -n "advanceCursor" src/web/waterfall/similarity-session.js` 只剩定义 `:68`、注释 `:221`、批次尾调用 `:241`）；判重仍只有 `consumedRounds` 一本账，`drainPending` 内 `:199` 的命中检查是同一函数的早退（读同一本账、非第二实现） |
| 4 禁止给不存在的东西加判定 | **成立** | 报告列出的 5 处无红证全部定性为注释／等价重构／删死分支（§3.2），没有「必须删却留着」的新增死改动；`scheduleHead` 有真实调用方（`replayHead:120`、`consumeRound:163`、`:173`），`pendingCompletions` 有真实读写方，无无调用方公开面 |
| 5 修改空间 | **不成立** | 同一事实（「本轮改了哪些处」）在报告里有两套表示：§0 的 16 行 `hunks.tsv` 与 §1 自述的「自算 LCS 19 处」，二者不一致且未给换算表；第三方按 16 行定位会漏 3 处，其中一处还原即语法错误。后续任何整改都无法据这份矩阵判断「改哪几行」 |

## §7 观察项（非阻断）

1. **装载方式未写进报告**（§4.1）：报告给了变体文件与探针/测试命令，但没给 `registerHooks`／`--import` 的装载代码。第三方必须自己补一个 hook 才能复跑逐处还原。建议报告附一段 8 行装载器，或直接给出 `node --import <hook>` 的完整命令行。
2. **报告两套编号并存**（§2.2）：报告表用「1—16」自编号，而 git diff 是「1—19」。报告 §2.3／§2.4 的「3 号」「7 号」等指自编号，读者按 git 编号查会错位。建议统一用 git hunk 编号，或在表里加一列 `git#`。
3. **`D:\tmp\hunks.tsv` 是二次编码乱码**（报告 §0 自述）：GBK 字节被当 UTF-8 解码，部分字节不可逆（显示 `�`）。摘要列不可读，只剩坐标可用；矩阵的语义核对只能靠坐标。
4. **报告#12 与 git#14 的变体差 2 行顺序**（§4.3）：`consumedRounds.set` 与 `advanceCursor` 互换，探针输出同为 9 行变红，不影响归因，但说明报告变体不是严格按 git hunk 生成。
5. **`-229,3 +231,14` 与 `-201,27 +217,13` 单独还原都不可运行**（探针挂死／语法错误）：这两处依赖相邻 hunk 才能成立，说明「逐处独立还原」这个归因方法对结构性重写有天然边界。报告未说明该边界，读者容易误以为「还原后不红＝该处可删」。
6. **产品仓 `src`／`tests` 本单全程未改**：所有变异都在 `D:\tmp` 的变体文件与 `--import` hook 中完成；核对前后产品哈希均为 `DC7FC91E…4F8B015`、14988 B。



