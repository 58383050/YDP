B05M5_BUILD_REVIEW_FIRST: PASS 4

# B05 M5 施工一审增量 r25（r34 补三行归因）

范围：只判 r24 §2 指出的覆盖缺口（19 hunk 中缺 git#2／#10／#17 三行）是否闭合。D-01／S-02／S-03 的功能红绿已在 r22 判成立，本单不重开。

## §1 结论

PASS 4。r24 §2 的覆盖缺口已闭合：19 个 hunk 全部有结论（11 处还原后反例变红、5 处无红证且有定性、3 处还原后不可运行），其中 r33 覆盖 16 行、r34 补 3 行，按坐标并集为 19/19、无遗漏。产品字节与 r24 结束时逐字节相同。§6 列 4 条非阻断观察。

| 判据 | 判定 |
|---|---|
| 1 19 个 hunk 是否全部有结论 | **成立**（§2）：19/19，11 红／5 无红证定性／3 还原不可用 |
| 2 `#17` 的 `SyntaxError` 是改动本身有问题还是耦合 | **耦合**（§3）：`#17` 单独还原不可编译，`#17+#18` 可编译且 9 行变红 |
| 3 产品字节与上一轮结束一致 | **成立**（§4）：`DC7FC91E…4F8B015`、14988 B |
| 4 五条最高要求 | 全部成立（§5） |

## §2 判据 1：19 个 hunk 是否全部有结论

### 2.1 坐标并集：19/19

```
$ node D:\tmp\b05m5-r25-cover.mjs
hunks19 19 r33 rows 16 r34 rows 3
covered 19 / 19
missing none
per-hunk 1:r33#1 2:r34#2 3:r33#2 4:r33#3 5:r33#4 6:r33#5 7:r33#6 8:r33#7 9:r33#8 10:r34#10 11:r33#9 12:r33#10 13:r33#11 14:r33#12 15:r33#13 16:r33#14 17:r34#17 18:r33#15 19:r33#16
```

（脚本按 `-a,b +c,d` 四元组匹配，不按行号自编号；`D:\tmp\hunks19.tsv` 的 19 行与 `git diff --no-index --unified=0` 的 19 个 `@@` 逐行一致，mismatches=0。）

```
$ node D:\tmp\b05m5-r25-tsvcheck.mjs
git hunks 19 tsv rows 19
mismatches 0
```

### 2.2 我自跑 19 处（零写入产品文件，`--import` 装载变体）

命令（每处一条，变体由 TSV 坐标从 `similarity-session.fixed.js` 生成，产品文件只读）：

```
$env:R24_VARIANT='D:\tmp\r25-single-<git#>.js'; Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --input-type=module -
```

19 行汇总（`diff` ＝与当前绿态基线 `D:\tmp\r24-base-fresh.txt` 的 11 行逐行差异数）：

```
$ node D:\tmp\b05m5-r25-runall.mjs
git# 1	-16,1	+16,1	exit=0	lines=11	diff=0
git# 2	-65,5	+65,10	exit=0	lines=11	diff=3
git# 3	-79,2	+84,5	exit=0	lines=11	diff=0
git# 4	-82,4	+90,2	exit=0	lines=11	diff=6
git# 5	-93,0	+100,4	exit=0	lines=11	diff=6
git# 6	-110,1	+120,1	exit=0	lines=11	diff=0
git# 7	-115,1	+124,0	exit=0	lines=11	diff=0
git# 8	-125,1	+134,2	exit=0	lines=11	diff=4
git# 9	-132,1	+142,1	exit=0	lines=11	diff=0
git#10	-135,0	+146,7	exit=0	lines=11	diff=9
git#11	-145,0	+163,1	exit=0	lines=11	diff=3
git#12	-150,4	+167,0	exit=1	lines=0	diff=11	SyntaxError: Identifier 'seen' has already been declared
git#13	-158,0	+173,1	exit=0	lines=11	diff=3
git#14	-164,1	+178,0	exit=0	lines=11	diff=9
git#15	-190,1	+204,1	exit=0	lines=11	diff=6
git#16	-198,1	+212,3	exit=0	lines=11	diff=4
git#17	-201,27	+217,13	exit=1	lines=0	diff=11	SyntaxError: Illegal break statement
git#18	-229,3	+231,14	TIMEOUT	lines=0	diff=11
git#19	-256,9	+269,9	exit=0	lines=11	diff=4
```

与两份报告逐处比对：r33 的 16 行差异数全部一致（0／0／6／6／0／0／4／0／3／9／3／9／6／4／TIMEOUT／4），r34 补的 3 行为 3／9／`SyntaxError`，与 r34 §0 表逐字一致。

### 2.3 19 行结论表

| git# | 坐标 | 结论 | 来源 | 我复跑 |
|---|---|---|---|---|
| 1 | -16 +16 | 无红证：注释措辞 | r33#1 | diff=0 |
| 2 | -65,5 +65,10 | 红：`D-no-next`／`D-next-control`／`S02` 游标不前进 | r34#2 | diff=3 |
| 3 | -79,2 +84,5 | 无红证：`queueForRetry` 早退改 if/else 等价重构 | r33#2 | diff=0 |
| 4 | -82,4 +90,2 | 红：S03 定时器与批次 | r33#3 | diff=6 |
| 5 | -93,0 +100,4 | 红：S03（`scheduleHead` 抽取缺失） | r33#4 | diff=6 |
| 6 | -110,1 +120,1 | 无红证：`scheduleHead` 同义抽取 | r33#5 | diff=0 |
| 7 | -115,1 +124,0 | 无红证：删 `else if (outcome === 'failed')` 死分支 | r33#6 | diff=0 |
| 8 | -125,1 +134,2 | 红：S03（定时器改走 `flushForArtist`） | r33#7 | diff=4 |
| 9 | -132,1 +142,1 | 无红证：`consumeRound` 头注释 | r33#8 | diff=0 |
| 10 | -135,0 +146,7 | 红：入口范围判据＋`consumedRounds` 判重 | r34#10 | diff=9 |
| 11 | -145,0 +163,1 | 红：S03 verify 侧 | r33#9 | diff=3 |
| 12 | -150,4 +167,0 | 还原不可用：`SyntaxError: Identifier 'seen' has already been declared` | r33#10 | exit=1 |
| 13 | -158,0 +173,1 | 红：S03 view 侧 | r33#11 | diff=3 |
| 14 | -164,1 +178,0 | 红：D-*／S02（游标推进） | r33#12 | diff=9 |
| 15 | -190,1 +204,1 | 红：反向（`S03-first` 多读一次） | r33#13 | diff=6 |
| 16 | -198,1 +212,3 | 红：D-*（无游标提前返回） | r33#14 | diff=4 |
| 17 | -201,27 +217,13 | 还原不可用：`SyntaxError: Illegal break statement`（耦合，见 §3） | r34#17 | exit=1 |
| 18 | -229,3 +231,14 | 还原后探针不收敛（45 s 零输出） | r33#15 | TIMEOUT |
| 19 | -256,9 +269,9 | 红：D-*（基线写入后不自动 flush） | r33#16 | diff=4 |

计数：**11 红**（2／4／5／8／10／11／13／14／15／16／19）＋**5 无红证且有定性**（1／3／6／7／9）＋**3 还原不可用**（12 语法错／17 语法错／18 探针不收敛）＝ 19。

两处粒度说明：①`#4` 的「红」是 hunk 粒度（同区间内 `rows.sort` 单独删除后无差异，见 O-1）；②`#12`／`#17` 的「还原不可用」是成对耦合（`#10+#12`、`#17+#18` 成对还原即可编译并给出红证，见 §3）。

**判据 1 成立。**

## §3 判据 2：git#17 的 SyntaxError 归因

### 3.1 括号收支：`#17` 区间内只开不闭，闭合落在 hunk 边界外

```
$ node D:\tmp\b05m5-r25-brace.mjs
git#16 -198,1 +212,3  fixedBraceDelta=0 prodBraceDelta=0
git#17 -201,27 +217,13  fixedBraceDelta=2 prodBraceDelta=2
git#18 -229,3 +231,14  fixedBraceDelta=0 prodBraceDelta=0
git#19 -256,9 +269,9  fixedBraceDelta=0 prodBraceDelta=0
```

`#17` 区间（`fixed` 201—227／产品 217—229）内新开了两个块——`fixed` 侧 `if (cursorOf(artistId) != null) {`（204）与 `for (;;) {`（210）——它们的右括号在区间之外（`fixed` 228／232），且 hunk 边界把两侧**文本相同但归属不同**的 `      }` 当成同一行上下文（`fixed` 228 收的是 `for (;;)`，产品 230 收的是 `try/catch`）。单换 `#17` 时这行 `}` 被错配，`for (;;)` 提前闭合、后续 `break` 落在任何循环之外，故：

```
revert(17)      -> SyntaxError: D:\tmp\r25-br-17.js:246
                   /       if (rounds.length === 0) break; /
                                                ^^^^^
revert(17+18)   -> compiles
revert(16+17)   -> SyntaxError: D:\tmp\r25-br-16_17.js:244 同一条 break
revert(17+18+19)-> compiles
```

`revert(16+17)` 仍炸、`revert(17+18)` 即通，说明触发条件是「有没有把 `#18` 一起还原」，与 `#16`／`#19` 无关。

### 3.2 只跑一次「`#17`+`#18` 同时还原」

```
$ node D:\tmp\b05m5-r25-pairs.mjs
D:/tmp/r25-v17_18.js status=0 signal=- outlines=11 diff=9
  L1 base=D-no-next {"mode":"sample0",...,"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
  L1 now =D-no-next {"mode":"sample0",...,"got":[1,2],"notices":[1,2],"cursor":"0","unread":[1,2]}
  L2 base=D-next-control {... ,"reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"cursor":"2","unread":[]}
  L2 now =D-next-control {... ,"reads":[[1,null,1],[1,0,20],[1,0,20]],"got":[1,2],"cursor":"0","unread":[1,2]}
  L5 base=S02 {"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"cursor":"6","unread":[]}
  L5 now =S02 {"reads":[[1,4,20],[1,4,20],[1,4,20]],"got":[6,5],"cursor":"4","unread":[5,6]}
  （另有 S03 四行 reads 差异）
```

可编译（`status=0`）、探针 11 行跑满（`outlines=11`）、**9 行变红**：`D-no-next` 游标停在 `0`、待办 `[1,2]` 未消费；`S02` 游标停在 `4`、`[5,6]` 未交付。红点与 r34 表里 `#17` 应有的行为一致。

### 3.3 判定

**耦合，不是该处改动本身有问题。** 依据：`#17` 单独还原时报错落在 `if (rounds.length === 0) break;`——正是 `#17` 搬入的循环体内部语句；该处的块闭合要由 `#18` 的区间一同还原才配得上（§3.1 的括号收支）。一旦 `#18` 同还原即恢复可编译并给出 9 行红证。故 `#17` 的「还原不可用」属 hunk 切分粒度问题，不影响该处改动有红证。

同型：`#12` 单还原报 `SyntaxError: Identifier 'seen' has already been declared`，`#10+#12` 同还原后 `status=0`、`diff=3`（`got:[2,1,2]`／`got:[6,5,6]`），亦为成对耦合。

## §4 判据 3：产品字节

```
$ node -e "…sha256(src/web/waterfall/similarity-session.js) vs D:/tmp/attrib2-orig.js…"
prod 14988 DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
snap 14988 DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
EQUAL true
LINES 305 TRAILING_NL true
```

对比对象：`D:\tmp\attrib2-orig.js`（r34 还原前对产品文件的逐字节备份）。

| 项 | 值 |
|---|---|
| 体积 | 14,988 B |
| SHA-256 | `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015` |
| 与 r24 结束时记录 | 相同（r24 §4 记 `DC7FC91E…4F8B015`、14988 B） |
| 与 `attrib2-orig.js` | `EQUAL true` |

**判据 3 成立。** 唯一差异是 mtime 被 r34 的「还原→跑探针→写回」推进到 `2026-11-22T00:31:47.346Z`，内容未变。

## §5 五条最高要求表态

1. **功能完整：成立。** 19 个 hunk 均有结论（§2），`#17` 的红证以成对还原取得（§3.2 的 9 行变红）；本单对象是归因覆盖，不是新增功能。
2. **模块化：成立。** 四子条：①依赖面未变（本单只跑 `D:\tmp` 变体，产品 `import` 图零改动）；②单一职责未变（`similarity-session.js` 的导出面仍是 `start/stop/handleWaterfallEvent/flush/subscribeApplied`，无新增导出）；③无新增 `extends`（`rg "\bextends\b" src/web/waterfall/similarity-session.js` 零命中）；④无新增 `@state-holder`（`rg "@state-holder" src tests` 零命中）。20 KB 机检：`CODE_COUNT=0`。
3. **禁止补丁套补丁：成立。** 本单未改产品代码（§4 `EQUAL true`），全部还原只在 `D:\tmp` 变体上做，未引入旁路或兼容层。
4. **禁止给不存在的东西加判定：成立（带一条观察）。** 本单没有新增公开面／分支；但矩阵把 `#4` 记作「红」时，其区间内的 `rows.sort` 单独删除后探针 `diff=0`、`tests/unit/waterfall/*.test.js` 99/99 通过（见 O-1），即该行的红不来自 `rows.sort`。这条属 r29 存量，不是本单新增判定，记观察。
5. **必须留下良好的修改空间：成立（带同一条观察）。** 19 行坐标互斥、并集为 19（§2.1）；唯一敞口是 `rows.sort` 与注释 `:104` 宣称的顺序没有执行证据（O-1），属同一事实的两处表示。

## §6 观察项（非阻断）

**O-1（非阻断，结转 r29）** `queueForRetry` 内的 `rows.sort((left, right) => left.roundId - right.roundId);` 在现有输入下无区分力：单独删除该行后

```
$ node D:\tmp\b05m5-r25-nosort.mjs
removed 1 lines; 305 -> 304
$ node --check D:\tmp\r25-nosort.js   →  CHECK_EXIT=0
$ $env:R24_VARIANT='D:/tmp/r25-nosort.js'; node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' … probe-r29-r12edges
  →  11 行与绿态基线逐行相同
$ $env:R24_VARIANT='D:/tmp/r25-nosort.js'; node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' --test "tests/unit/waterfall/*.test.js"
  →  ℹ tests 99 / pass 99 / fail 0
```

重试槽乱序入槽探针（先入大 roundId、后入小 roundId）在当前字节与 `nosort` 变体上输出完全相同：

```
$ node D:\tmp\b05m5-r25-slot-order.mjs
after-two-queued {"got":[2,2],"applied":0,"notices":[],"cursor":"0"}
after-recovery {"got":[2,1],"applied":2,"notices":[2,1],"cursor":"2"}
$ $env:R24_VARIANT='D:/tmp/r25-nosort.js'; node --import 'file:///D:/tmp/b05m5-r24-hook.mjs' D:\tmp\b05m5-r25-slot-order.mjs
after-two-queued {"got":[2,2],"applied":0,"notices":[],"cursor":"0"}
after-recovery {"got":[2,1],"applied":2,"notices":[2,1],"cursor":"2"}
```

即 `m5-plan.md:689`「按 roundId 升序排队」与代码注释 `:104` 的「槽内顺序即升序」当前**没有可运行证据**。建议下一单二选一：删该行与注释，或补一条两轮同时入槽且入槽顺序相反的用例。

**O-2（非阻断，结转 r29）** 首个重试延迟实际为 10000 ms：产品 `:131` 为 `Math.min(5000 * 2 ** (item.attempts ?? 0), 60000)`，而 `queueForRetry` 首次入槽即 `attempts=1`。r29 报告记 `timers:[5000]`，当前探针实测：

```
S03-first {"mode":"verify","timers":[10000],...}
```

`1041-verify-retry.test.js` 只断言 `timers.length===1`，不断言毫秒值，故未暴露。

**O-3（非阻断）** 归因矩阵的还原装置有三处可改进：①`#12`／`#17` 属成对耦合，行内宜标注配对号（`#10+#12`、`#17+#18`），否则单看「还原不可用」会被误读为改动本身有问题；②`#18` 单还原不收敛（`spawnSync` 15000 ms 与 30000 ms 均 `TIMEOUT/SIGTERM`、零输出行，r33 记 45 s），不影响「有红证」——成对还原即 9 行变红；③r34 的 `artifacts/B05/m5/build/attrib2-restore.mjs` 采用「还原→跑探针→写回」直写产品文件，字节与 SHA 已复原（§4 `EQUAL true`），但 mtime 被推进、过程中产品文件处于被改写状态，建议改为 `--import` load hook 装载变体。

**O-4（非阻断）** 复跑口径两处需注意：①`D:\tmp\r24-base-fresh.txt` 带 UTF-8 BOM，逐行比对前须 `replace(/^\uFEFF/,'')`（本单已按此处理）；②`node --test` 的目录形式在本仓报 1 fail，须用 glob `"tests/unit/waterfall/*.test.js"`。
