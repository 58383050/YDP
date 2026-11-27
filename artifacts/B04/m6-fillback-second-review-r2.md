## 候选复算

本轮有 **2 项未闭环**：`FB-B03`、`I1-B01`。七件候选开工、收工字节均一致；未成功写入任何文件。

复算窗口：`2026-11-15T05:57:23Z—06:01:27Z`。哈希取 SHA-256 前 16 位。

| 对象 | 开工 SHA | 收工 SHA | 字节 |
|---|---|---|---:|
| `artifacts/B04/fill.json` | 2c6e3c587c734f0e | 2c6e3c587c734f0e | 403470 |
| `artifacts/B04/m6-sweep.md` | 1c6fa8f2ef9d942a | 1c6fa8f2ef9d942a | 62032 |
| `artifacts/B04/m6-fillback.md` | d5809d8576b6496e | d5809d8576b6496e | 7736 |
| `artifacts/B04/rule-table.md` | 89615673c820742c | 89615673c820742c | 948027 |
| `artifacts/B04/m6-fillback-fix-r2.md` | 41a0924b27e4b93f | 41a0924b27e4b93f | 4897 |
| `artifacts/B04/evidence/m6-fillback-gate.txt` | 6c0afac48196420b | 6c0afac48196420b | 2894 |
| `ledger/SCHEDULE.md` | a1831751d22df99d | a1831751d22df99d | 16722 |

按相对路径字符串升序、规定格式独立生成 manifest：

```text
开工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
收工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
一致：是
```

`src/tests` 路径及 mtime 列表摘要两端均为：

```text
5ef9929cb67938452bf8ab7c488a1182a67641c6b288686918c68a7fcfcfd734
```

最新 mtime：`2026-11-15T01:02:30.754675Z`。`git status --porcelain -- src tests` 两端均 `EXIT=0`、96 条、无 `artifacts/`，完整输出摘要亦相同。

## 三条闭环与 I2

### FB-B01：PASS

[fill.json:983](<D:/program files/tools/codeg-YDP/artifacts/B04/fill.json:983>) 首段保留四项探针数字及具体去向，`:984` 为 `status=未实现`。

本轮原样执行 r1 报告所列 Python 探针，实际输出：

```text
FIXED_VIEWPORT_BREAKPOINTS=['640']
CONTAINER_QUERY=False
WIDTH_OBSERVER=False
REFERENCED_E2E_LAYOUT_ASSERTIONS=False
EXIT=1
```

因此降级与实物一致。去向明确为既有组件内按可用空间判定，并补布局断言。

sweep 改判源在 [m6-sweep.md:192](<D:/program files/tools/codeg-YDP/artifacts/B04/m6-sweep.md:192>)，当前源判定与 fill 一致。“先写 sweep、后写 fill”的历史写入先后未获得独立证明，列观察项。

### FB-B02：PASS

[fill.json:2127](<D:/program files/tools/codeg-YDP/artifacts/B04/fill.json:2127>) 首段保留真实行 keys、`tasks=null`、`EXIT=1` 及具体去向，`:2128` 为 `status=未实现`。

本轮执行：

```powershell
node --input-type=module -e "import {listArtistPanel} from './src/server/artist-panel/query.js'; const repo={listArtists:()=>[{id:1,status:'managed'}],listNames:()=>[],listAccounts:()=>[],currentName:()=> 'artist',isSelected:()=>true}; const row=listArtistPanel(repo).artists[0]; console.log(JSON.stringify({keys:Object.keys(row),tasks:row.tasks??null})); if(!Object.hasOwn(row,'tasks')) process.exitCode=1;"
```

实际输出：

```text
{"keys":["artistId","name","status","selected","formerNames","platformNames","accounts","pendingArchive"],"tasks":null}
EXIT=1
```

真实读取行仍无 `tasks`，降级成立。去向明确为既有 `artist-panel/query.js` 读取职责补真实状态投影。

### FB-B03：FAIL，仍未闭环

本轮确实直接执行：

```powershell
node tools/export-batch-table.mjs B04
```

实际结果：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B04\rule-table.md'
    at writeFileSync (node:fs:2482:20)
    at file:///D:/program%20files/tools/codeg-YDP/tools/export-batch-table.mjs:78:1
EXIT=1
```

随后复算：

```text
SHA256=89615673c820742c802bd8970dd7c3d100d751f839177dba43738b947e362adb
BYTES=948027
EXIT=0
```

磁盘值与整改报告一致，但裸 CLI 写入失败，不能据此认定本轮幂等实跑成功。

**最小补足**：在审核执行环境允许该指定文件写入后，由本审核会话重跑上述裸 CLI，取得 `EXIT=0` 并复算同一 SHA。此项无需修改仓库字段或文档，仓库 diff 无法解决沙箱权限拒绝。

**I2：FAIL，归并 FB-B03，不重复计数。** FB-B01、FB-B02 已由本轮自跑闭环；FB-B03 未绿。

## I1 差异核：FAIL

六处申报与实核：

| 申报项 | 实核 | 判定 |
|---|---|---|
| 1：fill 314 | 仅状态降级、ev 前置改判段 | PASS |
| 2：fill 629 | 同上 | PASS |
| 3：sweep 追加 | 原 60629 B 未变，追加 1403 B | PASS |
| 4：fillback 报告 | **少报 §2、§6 的实际改动** | **FAIL** |
| 5：rule-table 重生成 | 当前哈希、大小及四列内容对齐；CLI 另归 FB-B03 | 内容 PASS |
| 6：gate 重生成 | 新统计、新导出 SHA 在场 | PASS，历史候选差异见观察项 |

字节范围反证：仅在内存撤回两行新增 ev 前缀、恢复两行旧状态后：

```text
FILL_REVERSE_R1_SHA=ce4f4bbad5ad9426c5444c4b0aa714120aae2dcd32564bc9ac5de7f7531f619a
FILL_REVERSE_R1_BYTES=402180
SWEEP_R1_PREFIX_SHA=e6cd3305f92fb96fdff75d5c2e7024a78bdedfb1b41a312b1749c5637db97b2f
SWEEP_APPEND_BYTES=1403
EXIT=0
```

因此 fill 没有隐藏其他改动，sweep 确为追加。

全文计数核验通过：

| 位置 | 当前计数及口径 |
|---|---|
| fillback `:16` | 88 行改判后 `32/50/6`；`34/50/4` 明确标历史原建议 |
| `:25`、`:31—33` | 全表 `259/50/6` |
| `:37—46` | 欠账表恰好六行 |
| `:59`、`:65`、`:83`、`:85` | 全表现行口径 `259/50/6` |

没有现行数字互斥。

**I1-B01：整改清单漏报行段。** [m6-fillback-fix-r2.md:37](<D:/program files/tools/codeg-YDP/artifacts/B04/m6-fillback-fix-r2.md:37>) 只申报 §3、§4、§8、末行；实际还修改了 fillback `:16` 的 §2、`:59/:65` 的 §6。一审 r4 的披露不能代替该自报清单。按本轮“少报一处即 I1 FAIL”，计 1 项。

最小修改：

```diff
--- a/artifacts/B04/m6-fillback-fix-r2.md
+++ b/artifacts/B04/m6-fillback-fix-r2.md
@@ -34,7 +34,7 @@
 | 1 | `artifacts/B04/fill.json` | seq 314 `status` → `未实现`，`ev` 前置改判段 | `FB-B01` |
 | 2 | `artifacts/B04/fill.json` | seq 629 `status` → `未实现`，`ev` 前置改判段 | `FB-B02` |
 | 3 | `artifacts/B04/m6-sweep.md` | 追加 `## 改判（二审 r1 FB-B01／FB-B02）` 两行表＋说明段 | `FB-B01`／`FB-B02` |
-| 4 | `artifacts/B04/m6-fillback.md` | §3 统计 `261/50/4 → 259/50/6`；§4 标题与表增两行；新增 §8 整改 r2；末行 FILLBACK 数字同步 | 上述三条 |
+| 4 | `artifacts/B04/m6-fillback.md` | §2 数据源区分原建议 `34/50/4` 与改判后 `32/50/6`；§3 统计 `261/50/4 → 259/50/6`；§4 标题与表增两行；§6 gate 统计、新导出 SHA、裸 CLI 说明与唯一口径声明同步；新增 §8 整改 r2；末行 FILLBACK 数字同步 | 上述三条 |
 | 5 | `artifacts/B04/rule-table.md` | 由裸 CLI 重生成（派生账目，随 fill） | `FB-B03` |
 | 6 | `artifacts/B04/evidence/m6-fillback-gate.txt` | 重生成（四校验器／幂等／候选／体积） | 同上 |
 
```

复现：

```powershell
rg -n "§2|§3|§4|§6|§8" artifacts/B04/m6-fillback-fix-r2.md
rg -n "表内原建议|259|BEFORE=AFTER|唯一口径" artifacts/B04/m6-fillback.md
```

## C6 重判：PASS

独立全表检查：

```text
COUNT=315
STATUS={"已实现":259,"待依赖":50,"未实现":6}
MISSING=[]
EXTRA=[]
BAD_ID=[]
BLANK_EV=[]
BAD_STATUS=[]
FILL_TO_TABLE_ROWS=315
FILL_TO_TABLE_FIELD_MISMATCH=[]
EXIT=0
```

亲跑 `node tools/verify-batch-table.mjs B04`：

```text
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 259 / 待依赖 50 / 未实现 6
PASS BATCH-TABLE B04
EXIT=0
```

其余三支本轮也实际执行：

| 命令 | 末行原文 | EXIT |
|---|---|---:|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` | 0 |

白名单扫描：`CODE_FILES=338`、`COUNT_GT20K=0`。本轮未重跑 `node --test`／build／e2e；候选、mtime、git 输出守恒支持零代码改动，沿用同 manifest 的既有运行证据。

C6 的结构、计数和四列对齐通过；指定导出 CLI 的运行要求仍归 FB-B03。

## I3 派生链：PASS

| seq | sweep 当前改判 | fill 状态 | rule-table 状态 |
|---:|---|---|---|
| 314 | `m6-sweep.md:192` 未实现 | `fill.json:984` 未实现 | `rule-table.md:141` 未实现 |
| 629 | `m6-sweep.md:193` 未实现 | `fill.json:2128` 未实现 | `rule-table.md:298` 未实现 |

应用两行改判后的机器对照：

```text
SWEEP_ROWS=88
OVERRIDES={"314":"未实现","629":"未实现"}
EFFECTIVE_SWEEP_STATUS={"已实现":32,"待依赖":50,"未实现":6}
SWEEP_FILL_MISMATCH=[]
EXIT=0
```

导出器 `:30—31` 读取 fill，`:57—64` 从 fill 取四列；全表 315 行四列逐字段比较无差异。没有新增独立判定来源。

SCHEDULE 开工、收工均为：

```text
a1831751d22df99ddd32f223759dd1bf11bf1264740fb1353a9cd1acac2d5ecf
16722 B
```

其字节与 r1 相同。SCHEDULE 是批次聚合勾选，没有逐 seq 状态字段；原 23 项勾选不表示两条功能已实现。两条未交付义务已在 ev 首段写明本批欠账及具体去向。

## I4 增量资格：成立

fill 顶层仍为 `batch/rows/notes`，两行仍为原 `id/loc/plan/ev/status` 结构；状态使用既有合法值。

以下四件 `git diff --numstat` 均无输出、`EXIT=0`：

```text
tools/export-batch-table.mjs
tools/verify-batch-table.mjs
ledger/BATCH_PLAN.json
ledger/rules.jsonl
```

没有改公开接口、导出格式、数据结构或判据清单。新增整改报告按本轮明确豁免，不触发全量。

## 五项逐条认定

1. **功能完整：本轮未通过。** 两项状态抬高已消除，六项未交付均有去向；指定 CLI gate 仍未成功，另有本轮明确规定的 I1 漏报阻断。
2. **模块化：PASS。** 零产品代码变动，白名单超限数为 0。
3. **禁止补丁套补丁：PASS。** 改判落回原来源及派生账目，没有新增产品实现或旁路。
4. **禁止给不存在的东西加判定、校验：PASS。** 未增加公开面、字段或推测性校验。
5. **修改空间：PASS。** 保持既有源判定、回填及导出职责，未引入第二套实现。

## 观察项

- **O-01 历史顺序未证。** 当前 fill mtime 为 `05:42:42.184862Z`，sweep 为 `05:42:42.187544Z`，不能据此认定“先 sweep、后 fill”。当前源判定及派生结果一致，不另计阻断。
- **O-02 历史候选留痕。** gate `:46/:52` 仍记录 fillback 旧候选 `1f7f6294d54cd702 / 7552 B`；当前为 `d5809d8576b6496e / 7736 B`。日志生成早于报告最后修改，不能称该历史表与当前七件全部一致。
- **O-03 旧散文残留。** 两行 plan 仍含旧“判已实现”，新 ev 和 status 已明确降级；属于表述残留。
- **O-04 基线转述不准。** 整改报告称 r1“C1—C7 全 PASS、A2/A3 PASS”，与 r1 实际 C2、A2、A3 判定不符；三条阻断识别正确，此项不另计数。

## 沿用 r1 结论

C3、C5、C7 及未变的其余证据判定沿用 r1。C1 已重核应用改判后的 88 行，差异为 0；C2 的 314、629 已降级，其余 32 行证据判定沿用；C4 原四行沿用，新增两行欠账去向本轮已核；C6 已重判通过。

本轮独立阻断共 **2 项**：`FB-B03`、`I1-B01`；I2 不重复计数。裸 CLI 的 `EPERM` 来自当前只读沙箱，未取得成功执行证据。

SECOND_REVIEW: FAIL/2
