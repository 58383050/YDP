# R34 归因补三行：#2 / #10 / #17

- 对象：`src/web/waterfall/similarity-session.js`（当前产品字节） vs `artifacts/B05/m5/build/similarity-session.fixed.js`
- 索引：`D:\tmp\hunks19.tsv`（19 行，`git# \t -a,b \t +c,d`）；已用 `git diff --no-index --unified=0` 复核，19 个 `@@` 与 TSV 逐行一致
- 范围：r33 矩阵 16 行不动，本单只补 r24 §2 指出的三处缺口（git#2 / git#10 / git#17）
- 纪律：只做归因，不改行为、不改产品字节；每处还原后立刻从备份写回原字节

## 0. 三行结论

| git# | -a,b | +c,d | 还原后变红 |
|---|---|---|---|
| 2 | -65,5 | +65,10 | 3 行：`D-no-next sample0`（cursor `2→0`、unread `[]→[1,2]`）、`D-next-control sample0`（reads `[1,2,20]→[1,0,20]`、cursor `2→0`、unread `[]→[1,2]`）、`S02`（reads `[1,6,20]→[1,4,20]`、cursor `6→4`、unread `[]→[5,6]`） |
| 10 | -135,0 | +146,7 | 9 行（共 11 行中仅 `S03-first` 的 verify／view 两行不变）：D-* 四行、`S02`、`S03-idle`／`S03-next-control` 的 verify 与 view |
| 17 | -201,27 | +217,13 | **模块不可加载**：`SyntaxError: Illegal break statement`（`similarity-session.js:246`），探针 stdout 0 行 |

## 1. 装置

```powershell
# ① 备份（SHA256 + 字节数）
Copy-Item 'src/web/waterfall/similarity-session.js' 'D:\tmp\attrib2-orig.js' -Force
Get-FileHash 'D:\tmp\attrib2-orig.js' -Algorithm SHA256
# DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015   14988 B

# ② 基线
Get-Content 'artifacts/B05/m5/build/probe-r29-r12edges.mjs' -Raw | node --input-type=module -
# 11 行，退出码 0，与 r33 报告 §2.1 基线逐字相同 → D:\tmp\attrib2-green.txt

# ③ 单处还原（只作用于当前产品字节；跑完立即 --restore-backup）
node artifacts/B05/m5/build/attrib2-restore.mjs <git#>
node artifacts/B05/m5/build/attrib2-restore.mjs --restore-backup
```

还原规则（`attrib2-restore.mjs`）：`prod.splice(d === 0 ? c : c - 1, d, ...fixed.slice(a - 1, a - 1 + b))`。
- `d=0` 是纯插入，位置取「第 c 行之后」；`b=0` 是纯插入的对称面，等价于纯删除。
- 真实字节一律取自 `similarity-session.fixed.js` 的 `-a,b` 行，不取乱码 TSV 摘要列。

编码核对：产品文件为 UTF-8 无 BOM + LF（305 行，fixed 292 行）；`utf8` 读入再写出的往返校验 `byte-identical=true`（14988→14988），故变体写入不会引入编码漂移。
探针一律加 90 s 超时守卫（`Start-Job` + `Wait-Job -Timeout 90`）；三处都是 `Completed`，无一挂死。

## 2. 逐处命令与输出片段

### 2.1 git#2 `-65,5 +65,10`（`advanceCursor` 由「写游标」改为「按连续已解决前缀推进」）

```text
node attrib2-restore.mjs 2
# hunk 2: -65,5 +65,10 -> prod 305 => 300 lines   （还原＝产品 65—74 换成 fixed 65—69）
```

探针输出与基线逐行比较，3 行变化：

```text
L1 base=D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
L1 now =D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"0","unread":[1,2]}
L2 base=D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
L2 now =D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"0","unread":[1,2]}
L5 base=S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
L5 now =S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,4,20]],"got":[6,5],"notices":[6,5],"cursor":"4","unread":[5,6]}
```

即：游标不再前进，`1/2` 号 round 留成 unread；`S02` 停在 `4`。[D-01／S-02 反例]

### 2.2 git#10 `-135,0 +146,7`（`consumeRound` 入口的范围判据 + `consumedRounds` 判重）

```text
node attrib2-restore.mjs 10
# hunk 10: -135,0 +146,7 -> prod 305 => 298 lines   （还原＝删掉产品 146—152 这 7 行）
```

11 行里 9 行变红（仅 L6 `S03-first` verify、L9 `S03-first` view 不变）：

| 行 | 基线 → 还原后 |
|---|---|
| L1 `D-no-next sample0` | reads `[[1,null,1],[1,0,20]]→[[1,null,1]]`、got `[2,1]→[2]`、notices `[2,1]→[]`、cursor `2→0`、unread `[]→[1,2]` |
| L2 `D-next-control sample0` | reads `[[1,null,1],[1,0,20],[1,2,20]]→[[1,null,1]]`、got `[2,1]→[2,2]`、notices `[2,1]→[]`、cursor `2→0`、unread `[]→[1,2]` |
| L3 `D-no-next sampleN` | reads `[[1,null,1],[1,1,20]]→[[1,null,1]]`、notices `[1]→[]` |
| L4 `D-next-control sampleN` | reads 3 条→1 条、got `[1]→[1,1]`、notices `[1]→[]` |
| L5 `S02` | reads `[[1,4,20],[1,4,20],[1,6,20]]→[[1,4,20]]`、got `[6,5]→[6,6]`、notices `[6,5]→[]`、cursor `6→4`、unread `[]→[5,6]` |
| L7 `S03-idle` verify | reads `[[1,1,20]]→[]`、notices `[1]→[]` |
| L8 `S03-next-control` verify | reads 2 条→0 条、got `[1,1]→[1,1,1]`、notices `[1]→[]` |
| L10 `S03-idle` view | reads `[[1,1,20]]→[]`、notices `[1]→[]` |
| L11 `S03-next-control` view | reads 2 条→0 条、notices `[1]→[]` |

即：入口判重与范围判据一起消失后，重试槽不再被判重拦下，探针里出现重复取批（`[2,2]`／`[1,1,1]`／`[6,6]`）。[S-03／S-02 反例]

### 2.3 git#17 `-201,27 +217,13`（`flushForArtist` 的 ①—④ 分支次序与批次循环外壳）

```text
node attrib2-restore.mjs 17
# hunk 17: -201,27 +217,13 -> prod 305 => 319 lines   （还原＝产品 217—229 换成 fixed 201—227）
```

探针 stdout 0 行，stderr 原文（前 21 行，即完整错误块；`2>` 落盘为 UTF-16LE，此处转成 UTF-8 引用）：

```text
node : file:///D:/program%20files/tools/codeg-YDP/src/web/waterfall/similarity-session.js:246
所在位置 行:1 字符: 104
+ ... /probe-r29-r12edges.mjs' -Raw | node --input-type=module - > $o 2> $e
+                                     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (file:///D:/prog...-session.js:246:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError

      if (rounds.length === 0) break;
                               ^^^^^

SyntaxError: Illegal break statement
    at compileSourceTextModule (node:internal/modules/esm/utils:319:16)
    at ModuleLoader.moduleStrategy (node:internal/modules/esm/translators:89:18)
    at #translate (node:internal/modules/esm/loader:438:20)
    at afterLoad (node:internal/modules/esm/loader:506:29)
    at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:511:12)
    at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:564:36)
    at afterResolve (node:internal/modules/esm/loader:611:52)
    at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:617:12)
    at ModuleJob.syncLink (node:internal/modules/esm/module_job:276:33)
    at ModuleJob.link (node:internal/modules/esm/module_job:381:17)
```

即：`-201,27` 会把 `if (cursorOf(artistId) != null) {` 与 `for (;;) {` 带回产品，但这两个块的配对右括号在 fixed 第 228／232 行，不在 `-201,27` 区间内；产品侧被替换掉的 13 行里也没有对应左括号。结果 `break` 落在无循环上下文，模块编译期即失败——不是「无变化」。

## 3. 哈希校验

| 时点 | SHA256 | 字节 |
|---|---|---|
| 第 1 步备份（`D:\tmp\attrib2-orig.js`） | `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015` | 14988 |
| 三处全部跑完后的产品 | `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015` | 14988 |

```text
final =DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
backup=DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
same=True
BYTES=14988
```

每处 `--restore-backup` 之后都单独复核过一次哈希，三次均为 `DC7FC91E…F8B015`。

## 4. 自答两问

1. **哪一处单独还原会让模块不可加载？** 只有 git#17（`-201,27 +217,13`）。原文：`SyntaxError: Illegal break statement`，位置 `src/web/waterfall/similarity-session.js:246`，出错行 `if (rounds.length === 0) break;`。git#2 与 git#10 都能加载（探针 11 行完整输出）。
2. **探针是否挂死？** 三处都没有：三次 `Start-Job` 均 `Completed`，单次耗时 < 2 s。挂死风险在 r33 已由 git#15 记录，本次三处不涉及。
3. **产品字节是否与开始时逐字节相同？** 是。两次 SHA256 均为 `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015`，14988 B。

## 5. 边界与未做

- 未跑全量 `node --test`；本单只跑同一条探针。
- 未改产品行为、未重构、未加判定；`src/` 除「还原→写回」外无其他改动，`artifacts/B05/m5/build/` 只新增本报告与 `attrib2-restore.mjs`。
- r33 矩阵的 16 行自编号保持不变；本单三行一律用 git# 编号（r24 §2 口径），对照关系见 §0 表。

## 6. 进展落盘

| 时刻 | 动作 | 结果 |
|---|---|---|
| 08:29:42 | Write 骨架（表头 + 三行 `?`） | 已建 |
| 08:29:52 | 读 r33 矩阵与 r24 §2 | r24 认定 19 hunk、缺 #2/#10/#17 |
| 08:30:01 | 备份产品字节 → `D:\tmp\attrib2-orig.js` | `DC7FC91E…F8B015`，14988 B |
| 08:30:15 | `git diff --no-index -U0` 核对 19 hunk | 与 `hunks19.tsv` 坐标逐行一致 |
| 08:30:40 | 探测编码／行数 | UTF-8 无 BOM + LF；PS `Get-Content` 会合并行，改用 node 读行 |
| 08:31:05 | node 读行 + 定位三处 | prod=305／fixed=292；#2=65—74→65—69、#10 删 146—152、#17=217—229→201—227 |
| 08:31:04 | 基线探针 | 11 行，与 r33 基线逐字相同，退出码 0 |
| 08:31:20 | UTF-8 往返校验 | `byte-identical=true`（14988→14988） |
| 08:31:26 | git#2 还原→探针→写回 | 3 行变红；回写后 SHA 复原 |
| 08:31:34 | git#10 还原→探针→写回 | 9 行变红；回写后 SHA 复原 |
| 08:31:45 | git#17 还原→探针→写回 | 模块不可加载；回写后 SHA 复原 |
| 08:31:47 | 三处复跑落盘 `D:\tmp\attrib2-h{2,10,17}.txt` | #2／#10 与前次一致；#17 = `Illegal break` @ :246 |
| 08:31:56 | 终局哈希 + 字节数 | `same=True`，14988 B |
