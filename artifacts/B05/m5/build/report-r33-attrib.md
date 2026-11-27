# R33 归因矩阵：similarity-session.js 16 处字节改动 → 反例

- 对象：`src/web/waterfall/similarity-session.js`（当前产品字节） vs `artifacts/B05/m5/build/similarity-session.fixed.js`
- 索引：`D:\tmp\hunks.tsv`（16 行，`序号 \t -a,b \t +c,d \t 摘要`）
- 纪律：只做归因，不改行为、不重构、不加判断；每处还原后立刻写回原字节。

## 0. hunks.tsv 原样（16 行）

> 说明：`hunks.tsv` 自身是 UTF-8(BOM) 但内容为二次编码的乱码（GBK 字节被当 UTF-8 解码），
> 且部分字节已不可逆（显示为 `�`）。下表按「原样」贴入，仅作序号与行号索引；
> 还原用的真实字节一律取自 `similarity-session.fixed.js` 对应 `-a,b` 行。

| # | -a,b | +c,d | hunks.tsv 摘要（原样） | 还原后哪条反例变红 |
|---|---|---|---|---|
| 1 | -16,1 | +16,1 | `-// flush 鍏堣蛋鍗囧簭鎵规锛屽啀鎸?roundId 閫愭潯鏍稿寰呭姙鈥斺€旀父鏍囨湭寤虹珛鏃跺緟鍔炲師鏍蜂繚鐣欍€佷笉鎻愬墠娑堣垂銆?+// fl` | 无变化（探针 11 行逐字相同）＋无失败（17/17 pass）→ 归不上 |
| 2 | -79,2 | +84,5 | `-      pendingRefresh.set(artistId, rows);` | 无变化（探针 11 行逐字相同）＋无失败（17/17 pass）→ 归不上 |
| 3 | -82,4 | +90,2 | `-    existing.attempts = nextAttempts;` | **S03**（verify＋view 各 3 行：`timers` 由 `[10000]` 变 `[]`，`S03-idle` 的 `reads` 由 `[[1,1,20]]` 变 `[]`） |
| 4 | -93,0 | +100,4 | `+  function scheduleHead(artistId) {` | **S03**（同 3 号：`timers` 变 `[]`，`S03-idle` 不再读批次） |
| 5 | -110,1 | +120,1 | `-      scheduleRetry(artistId, (pendingRefresh.get(artistId) ?? [])[0]);` | 无变化（探针 11 行逐字相同）＋无失败（17/17 pass）→ 归不上 |
| 6 | -115,1 | +124,0 | `-    else if (outcome === 'failed') scheduleRetry(artistId, (pendingRefresh.get(` | 无变化（探针 11 行逐字相同）＋无失败（17/17 pass）→ 归不上 |
| 7 | -125,1 | +134,2 | `-      flushChain = flushChain.then(() => replayHead(artistId)).catch(() => {});` | **S03**（verify＋view 的 `S03-idle`／`S03-next-control` 的 `reads` 各少一条：`[[1,1,20]]`→`[]`、`[[1,1,20],[1,1,20]]`→`[[1,1,20]]`） |
| 8 | -132,1 | +142,1 | `-  // 鍗曡疆鐨勫敮涓€鎻愪氦鐐癸細鏍歌瘉鈬掕寖鍥村垽鎹锛氳鍥惧簲鐢ㄢ€掓彁浜わ紙娓告爣锛忛€氱煡锛忓嚭閲嶈瘯妲斤級銆?+  // 鍗曡疆鐨勫敮涓€鎻愪氦` | 无变化（探针 11 行逐字相同）＋无失败（17/17 pass）→ 归不上 |
| 9 | -145,0 | +163,1 | `+      scheduleHead(artistId);` | **S03**（仅 verify：`timers` 变 `[]`，`S03-idle` 不再读批次；view 无变化） |
| 10 | -150,4 | +167,0 | `-    // 鍚屼竴浼氳瘽鍐呰 roundId 鐨勫畬鎴愬姩浣滃凡鎻愪氦杩囷紙绗?684 琛岋級锛氬叡浜父鏍囦笂鐨勫彟涓€浼氳瘽鍐欏叆锛?-    // ` | **模块不可加载**：`SyntaxError: Identifier 'seen' has already been declared`（`similarity-session.js:170`）→ 三组全部无输出，非「无变化」 |
| 11 | -158,0 | +173,1 | `+      scheduleHead(artistId);` | **S03**（仅 view：`timers` 变 `[]`，`S03-idle` 不再读批次） |
| 12 | -164,1 | +178,0 | `-    advanceCursor(artistId, completed.completedSeq);` | **D-no-next ＋ D-next-control ＋ S02 ＋ S03**（游标停在 0/1/4：`D-no-next` 无补取、`notices` 空、`unread` 非空；`S02` 的 `cursor` 由 `6` 变 `4`） |
| 13 | -190,1 | +204,1 | `-      if (outcome === 'failed' \|\| outcome === 'aborted') return;` | **S03**（反向：`S03-first` 多读一次 `[[1,1,20]]`，`idle`／`next-control` 各多一次读） |
| 14 | -198,1 | +212,3 | `-    // 鈶?鍏堟秷璐归噸璇曟Ы闃熼锛氫笂涓€杞殑澶辫触鐐癸紱闃熼澶辫触鍗冲仠锛屽悗闈㈢殑杞竴寰嬩笉澶勭悊銆?+    // 鈶?鏃犳父鏍囷紳鍩虹` | **D-no-next ＋ D-next-control**（各多两次 `[1,null,20]` 读：无游标时不再提前返回，反复取批次；其余组不变） |
| 15 | -229,3 | +231,14 | `-      // 鈶?鎵规涔嬪悗鎸?roundId 閫愭潯鏍稿寰呭姙锛氭壒娆¤鐩栬繃鐨勫懡涓?consumedRounds 璺宠繃锛涙壒娆℃病瑕嗙洊鐨?` | **探针挂死**：45 s 零输出（还原形态下 flush 链不再收敛）→ 不是「无变化」 |
| 16 | -256,9 | +269,9 | `-    for (const artistId of selected) {` | **D-no-next ＋ D-next-control**（基线写入后不再自动 flush：`D-no-next` 的 `got` 变 `[]`、`unread` 非空；`D-next-control` 少一条 `[1,2,20]`） |

## 1. 进展落盘（时刻 动作 结果）

| 时刻 | 动作 | 结果 |
|---|---|---|
| 07:19:20 | 基线探针 `Get-Content probe-r29-r12edges.mjs -Raw \| node --input-type=module -` → `D:\tmp\attrib-green.txt` | 11 行输出（D-no-next×2、D-next-control×2、S02、S03-first/idle/next-control×2） |
| 07:19:20 | 备份产品字节 → `D:\tmp\attrib-orig.js` | `DC7FC91E…4F8B015`，14988 B |
| 07:20 | 自算 LCS 与 TSV 坐标对表 | TSV 16 处全部对齐；自算 LCS 为 19 处（多出的 3 处＝游标/基线大改写，TSV 未列） |
| 07:31:16 | Write 建报告骨架 + 贴 16 行 hunks.tsv | OK（文件已建，表尾留空） |
| 07:32:08 | 生成 16 个变体 `D:\tmp\attrib-h<i>.js` | 16 个文件落盘 |
| 07:32:15 | 探针跑 1—14 号 | 全部有输出 |
| 07:34:13 | 探针跑 16 号 | 有输出（1251 B） |
| 07:35:13 | 15 号探针 45 s 无输出 → 判挂死，杀进程并写回原字节 | 原字节校验回 `DC7FC91E…` |
| 07:36:00 | 修正 6／10 号的插入点（`d=0` 应为「插到第 c 行之后」）后重跑 | 6 号＝基线一致；10 号＝`SyntaxError: Identifier 'seen' has already been declared` |
| 07:36:5x | 三条指定测试的基线跑 | 17 tests / 17 pass / 0 fail |
| 07:37:21 | 对 1／2／5／6／8（探针无变化者）逐一还原跑三条测试 | 五处均 17/17 pass，0 fail |
| 07:37:27 | 逐处差异明细 → `D:\tmp\attrib-details.txt` | 16 行归因全部可得 |
| 07:38:41 | 表格回填 + 哈希复核 | `DC7FC91E…` ＝ 备份哈希，`same=True`，14988 B |
| 07:39:10 | 写回报告：表格回填＋逐处证据＋哈希＋结论 | OK |
| 07:40:0x | 复核：16 行表格无空单元、无残留行、`src/` 哈希仍为 `DC7FC91E…` | PASS |

> 断档说明：本机时钟在 07:19:20 与 07:31:16 之间只有 11 分 56 秒，未达 20 分钟停线；
> 中途未追加行是因骨架未建（第 0 步要求先建骨架再动手），骨架建立后已按次追加。

## 2. 逐处命令与输出片段

还原方式（16 处同一形态，逐处独立作用于「原产品字节」的副本）：

```js
// d>0：用 fixed[a..a+b-1] 替换 prod[c..c+d-1]
// d=0：把 fixed[a..a+b-1] 插到 prod 第 c 行「之后」（TSV 语义）
out.splice(d === 0 ? c : c - 1, d, ...fixedLines.slice(a - 1, a - 1 + b));
```

探针命令（每处一条，跑完立刻写回原字节）：

```powershell
Get-Content artifacts/B05/m5/build/probe-r29-r12edges.mjs -Raw | node --input-type=module -
```

### 2.1 基线（`D:\tmp\attrib-green.txt`）

```
D-no-next {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20],[1,2,20]],"got":[2,1],"notices":[2,1],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,4,20],[1,6,20]],"got":[6,5],"notices":[6,5],"cursor":"6","unread":[]}
S03-first {"mode":"verify","timers":[10000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[10000],"reads":[[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"verify","timers":[10000],"reads":[[1,1,20],[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[10000],"reads":[],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[10000],"reads":[[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
S03-next-control {"mode":"view","timers":[10000],"reads":[[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
```

### 2.2 归不上的五处（探针逐字相同，故补跑三条测试）

```powershell
node --test tests/unit/waterfall/1041-complete-once.test.js tests/unit/waterfall/1041-cursor-prefix.test.js tests/integration/waterfall/684-cold-start-baseline.test.js
```

| 处 | 探针 | 三条测试 |
|---|---|---|
| 1 | 11 行与基线逐字相同 | `tests 17 / pass 17 / fail 0` |
| 2 | 11 行与基线逐字相同 | `tests 17 / pass 17 / fail 0` |
| 5 | 11 行与基线逐字相同 | `tests 17 / pass 17 / fail 0` |
| 6 | 11 行与基线逐字相同 | `tests 17 / pass 17 / fail 0` |
| 8 | 11 行与基线逐字相同 | `tests 17 / pass 17 / fail 0` |

### 2.3 变红的各处（只列首个差异行）

| 处 | 首处差异（base → got） |
|---|---|
| 3 | `S03-first verify timers:[10000]` → `timers:[]`；`S03-idle reads:[[1,1,20]]` → `reads:[]` |
| 4 | 同 3（`timers:[]`，`S03-idle` 不再取批次） |
| 7 | `S03-idle reads:[[1,1,20]]` → `[]`；`S03-next-control reads:[[1,1,20],[1,1,20]]` → `[[1,1,20]]` |
| 9 | verify 侧同 3；view 侧 3 行不变 |
| 11 | view 侧同 3；verify 侧不变 |
| 12 | `D-no-next sample0 reads:[[1,null,1],[1,0,20]]` → `[[1,null,1]]`，`cursor:"2"` → `"0"`，`unread:[]` → `[1,2]`；`S02 cursor:"6"` → `"4"` |
| 13 | 反向：`S03-first verify reads:[]` → `[[1,1,20]]`，后续每步多一次读 |
| 14 | `D-no-next sample0 reads` 多两次 `[1,null,20]`（`[[1,null,1],[1,null,20],[1,null,20],[1,0,20]]`） |
| 16 | `D-no-next sample0 got:[2,1]` → `got:[]`，`unread:[]` → `[1,2]`；`D-next-control` 少一条 `[1,2,20]` |

### 2.4 两处「不是无变化」的异常

- **10 号**：单独还原 `fixed 150..153` 会在 `consumeRound` 里第二次声明 `seen`（产品第 148 行已有 `const seen = consumedRounds.get(artistId)`），
  模块直接不可加载：`SyntaxError: Identifier 'seen' has already been declared`（`similarity-session.js:170`）。
  即该 hunk 的「删除侧」不是孤立可逆的——它依赖产品已在入口判重（hunk 之外的第 148—152 行）。
- **15 号**：单独还原后探针 45 秒零输出（`[[result]] {"timeout":true,"ms":45001}`，`stdoutBytes=0`）。
  还原出的形态是 `flushForArtist` 内 `await drainPending(artistId)`，而 `drainPending` 又回调 `consumeRound`；探针的 `flush()` 串行链因此不再收敛。
  这是「探针挂死」，按任务口径记作该处有可见影响，不归入「无变化」。

## 3. 哈希校验

| 时点 | SHA256 | 字节 |
|---|---|---|
| 第 2 步备份（`D:\tmp\attrib-orig.js`） | `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015` | 14988 |
| 16 处跑完后的产品 | `DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015` | 14988 |

```
final =DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
backup=DC7FC91E893A5DD591EF29EE55629F3A566B285F79CB443332271234A4F8B015
same=True
```

`git diff --stat -- src/web/waterfall/similarity-session.js` 无输出（工作树与开始前一致）。

## 4. 结论

- **16 处里 5 处「还原后无任何反例变红、也无任何用例失败」**：1、2、5、6、8。
  这 5 处的还原差异都落在「同一行为的等价写法」上：1＝注释措辞；2＝`queueForRetry` 新增分支的提前返回；5／6＝`scheduleRetry(...[0])` 与 `scheduleHead(...)` 同义、删掉的 `else if (outcome === 'failed')` 分支未被探针与三条用例走到；8＝注释措辞。
- **11 处有可见影响**：3、4、7、9、11、12、13、14、16（探针变红）＋10（模块不可加载）＋15（探针挂死）。
  其中 3／4／9／11／13 只动 `S03` 组（重试定时器与批次取数），12／14／16 动 `D-*` 与 `S02`（游标推进与基线后自动 flush）。
  注意 10 与 15 不是「归不上」：10 是删除侧不可孤立还原（模块直接不可加载），15 是还原后探针不收敛。
- **产品字节最终与开始时逐字节相同**：两次哈希均为 `DC7FC91E…4F8B015`，14988 B。

## 5. 未做 / 边界

- 未跑全量 `node --test`，只跑了任务指定的三条测试文件。
- 未改产品行为、未重构、未加判断；`src/` 除逐处写回外无其他改动，`artifacts/B05/m5/build/` 只新增本报告。
- `D:\tmp\hunks.tsv` 自身是二次编码乱码（GBK 字节被当 UTF-8 解码，部分字节已不可逆，显示为 `�`）；
  表中「摘要」列按原样贴入，仅作索引，还原用的真实字节取自 `similarity-session.fixed.js` 的 `-a,b` 行。
