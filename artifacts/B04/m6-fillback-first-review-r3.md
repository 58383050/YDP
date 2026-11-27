## 结论速览

| 项 | 判定 | 一句话 |
|---|---|---|
| **I1 改动完备性** | **FAIL/1** | 6 处申报全部已改；但 `m6-fillback.md` §2（34/50/4）、§6（`261 / 50 / 4`、`BEFORE=AFTER=7efd8235…`）与 §3／§4／末行／§8 的 `259/50/6`、`89615673…` **数字互斥**，且 §6 与其自引的留痕文件相互矛盾 |
| **I2 红→绿复现** | **PASS** | FB-B01／FB-B02／FB-B03 三条均自跑复现为绿（原文见下） |
| **I3 派生链** | **PASS** | `sweep→fill→rule-table` 315 行状态 0 处不一致、`ev` 0 处不一致；`SCHEDULE.md` 未被本轮改动（`a1831751d22df99d`／16722 B） |
| **I4 增量资格** | **成立** | 未改公开接口／导出／数据结构／判据清单；仅新增整改报告 1 份 |

候选复算（自算，未采信给定值）：

```
开工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
收工：COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
一致：是
PICK fa0f0be39b2e22ad    14757  src/server/crawl/engine.js
PICK a1ccf9d4ec6e6d53     6953  src/server/crawl/scheduler.js
PICK 6c3db3f811fc98bf    11497  tests/integration/crawl/failure-stage.test.js
```

受审对象逐件复算，与派单表**逐字相符**：`fill.json` `2c6e3c587c734f0e`/403470、`m6-sweep.md` `1c6fa8f2ef9d942a`/62032、`m6-fillback.md` `1f7f6294d54cd702`/7552、`rule-table.md` `89615673c820742c`/948027、`m6-fillback-fix-r2.md` `41a0924b27e4b93f`/4897、`m6-fillback-gate.txt` `6c0afac48196420b`/2894、`SCHEDULE.md` `a1831751d22df99d`/16722。

## 三条闭环判定（均自跑实产）

### FB-B01 · seq 314

- `fill.json` seq 314：`status=未实现`、`id=G-CAND-328`、`depends=null`；`ev` 首段＝`【2026-11-15 二审 r1 FB-B01 改判：状态由「已实现」降为「未实现」】…FIXED_VIEWPORT_BREAKPOINTS=['640']…EXIT=1…去向＝本批欠账：在既有组件内改为按可用空间判定并补布局断言…`，原判据保留在 `——原判据保留：` 之后（证据只增不改，符合）。
- `m6-sweep.md:163—170` 存在 `## 改判（二审 r1 FB-B01／FB-B02）` 表，314 行原文 `已实现 → **未实现**`，去向列＝`本批欠账：既有组件内改按可用空间判定＋补布局断言`。
- 我自跑二审复现脚本（原样）：

```
FIXED_VIEWPORT_BREAKPOINTS=['640']
CONTAINER_QUERY=False
WIDTH_OBSERVER=False
REFERENCED_E2E_LAYOUT_ASSERTIONS=False
EXIT=1
```

判定：**闭环**。降级方向与实物一致（不是把错的记成对的）。

### FB-B02 · seq 629

- `fill.json` seq 629：`status=未实现`、`id=GM-223`、`depends=null`；`ev` 首段＝`【2026-11-15 二审 r1 FB-B02 改判：…】…真实画师行 keys=[…]、tasks=null（EXIT=1），组件只消费 tasks 字段，所引用例经 seamPanel 人工注入…去向＝本批欠账：在既有画师行读取职责（artist-panel/query.js）补真实状态投影…`。
- `m6-sweep.md:168` 同表 629 行 `已实现 → **未实现**`。
- 我自跑只读探针（原样）：

```
{"keys":["artistId","name","status","selected","formerNames","platformNames","accounts","pendingArchive"],"tasks":null}
EXIT=1
```

判定：**闭环**。`depends` 为空见 O-01（去向已在 `ev` 与 sweep 写明，不构成归属缺失）。

### FB-B03 · 导出裸 CLI 两次

我本人跑（非内存模拟）：

```
PRE  SHA=89615673c820742c802bd8970dd7c3d100d751f839177dba43738b947e362adb
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
EXIT1=0
POST1 SHA=89615673c820742c802bd8970dd7c3d100d751f839177dba43738b947e362adb
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
EXIT2=0
POST2 SHA=89615673c820742c802bd8970dd7c3d100d751f839177dba43738b947e362adb
SIZE=948027
IDEMPOTENT=True
UNCHANGED_VS_PRE=True
```

与整改报告 §3 的 `89615673…`／`948027 B` **逐字相同**。判定：**闭环**。
（披露：本次按判据执行该写盘命令，`rule-table.md` mtime 变为 13:44:16，字节未变。）

## I1 差异核（申报 6 处 vs 实核）

| # | 申报 | 实核 | 结论 |
|---:|---|---|---|
| 1 | `fill.json` 314 降级＋`ev` 前置 | 已改，`ev` 首段即改判段 | 是 |
| 2 | `fill.json` 629 降级＋`ev` 前置 | 同上 | 是 |
| 3 | `m6-sweep.md` 追加 §改判 | `:163—170` 两行表＋说明段在场 | 是 |
| 4 | `m6-fillback.md` §3／§4／§8／末行 | §3＝`259 / 50 / 6`（`:25`）、§4 标题「六条未实现」＋6 行（`:37—46`）、§8 三条（`:73—83`）、末行 `259·50·6`（`:85`） | 是（三处一致） |
| 5 | `rule-table.md` 裸 CLI 重生成 | 自跑两次，幂等，315 行 | 是 |
| 6 | `gate.txt` 重生成 | `time=…05:43:08Z`，四支末行 PASS、`BEFORE=AFTER=89615673c820742c`、`CODE_FILES=338/COUNT_GT20K=0` | 是 |

反向核「改了没申报」：`artifacts/B04` 12:00 后改动仅 7 件——`m6-fillback-second-review-r1.md`（13:41:54，审核方产出）、申报的 6 件；`ledger/` 全部文件 mtime ≤ 10:05:42，`SCHEDULE.md` 09:58:14。**无未申报改动。**

全表计数与门：`KEYS=315`、`{"已实现":259,"待依赖":50,"未实现":6}`、`verify-batch-table B04` 末行 `PASS BATCH-TABLE B04`（T1—T7 全 PASS）。**这三项通过。**

**互斥点（FAIL 本体）**：`m6-fillback.md` 同一文件内对「当前状态分布」给出两个值——

- `:16`（§2 数据源）`**已实现 34 / 待依赖 @B05/B06 50 / 未实现 4**`
- `:59`（§6 gate 表）`统计 已实现 261 / 待依赖 50 / 未实现 4`
- 而 `:25`（§3）／`:37`（§4 标题）／`:85`（末行）＝`259 / 50 / 6`；`:65` 自引留痕写 `BEFORE=AFTER=7efd8235b5723c01`，而该留痕文件现值为 `89615673c820742c`。

即：§6 声称的「本次实跑」结果与其自引的 `m6-fillback-gate.txt` 互相矛盾，且与 §3／§8 互斥。按 §3 判据「数字互斥即 I1 FAIL」。

## I3 派生链一致性

机器全量比对（315 行，非抽查）：

```
ROWS=315  STATUS_MISMATCH=0
EV_MISMATCH=0
```

- `rule-table.md` seq 314 → `未实现`、seq 629 → `未实现`，`ev` 首段与 `fill.json` 逐字相同（`【2026-11-15 二审 r1 FB-B01 改判…】`／`…FB-B02 改判…】`）。
- `sweep → fill`：sweep 表体 88 行 vs `fill`：`MISMATCH=2 -> 314:已实现≠未实现,629:已实现≠未实现`——两处差异**恰为 §改判 登记的两行**，方向一致，属预期（表体未改、改判另记，见 O-03）。
- `SCHEDULE.md` 本轮未被改：`a1831751d22df99d`／16722 B／mtime 09:58:14，与 r2 相同。

## 五项逐条认定

1. **功能完整**：本轮回填范围内成立。259 条已实现 `ev` 非空（`空ev=0`）；50 条待依赖 `depends` 全为 `@B05/B06`（`缺depends=0`）且 `ev` 带依赖点；6 条未实现逐条有去向。两条降级是本轮把账目拉回与实物一致，未丢 seq 覆盖（315 键守恒）。
2. **模块化**：零代码改动，候选 manifest 开工＝收工（`de68bdd9…`），`src`/`tests` 最新 mtime `2026-11-15 09:02:30`（早于本轮窗口）；白名单体积 `CODE_FILES=338`、`COUNT_GT20K=0`。
3. **禁止补丁套补丁**：改判落回唯一链 `sweep §改判 → fill → rule-table`，无第二套判定层、无兼容旁路。
4. **禁止给不存在的东西加判定**：两行是**降级**而非抬高，`ev` 只写二审实跑数字与去向，未造占位证据；未新增无调用方的字段。
5. **必须留下良好的修改空间**：单点表示总体成立，但 `m6-fillback.md` 同一事实在 §2／§6 与 §3／§8 各写一套数字（即 I1 FAIL 的具体表现），属「同一事实多处重复表示」的残留。

## 没验证到的

- `node --test`／build／e2e 本轮未跑。成立性依据（自核）：候选 manifest 与 r1／r2 逐字相同（`de68bdd9…a36b60fe`）、`git status --porcelain -- src tests` 96 条与 r2 同、`src`/`tests` 最新 mtime `2026-11-15 09:02:30` 早于本轮窗口（12:00 后无写入）。**未直接跑测试，故不断言测试结果。**
- `sweep` 与 `fill` 的写入先后无法由 mtime 证明：两者 mtime 同为 `13:42:42`，只能证明终态一致（O-04）。
- `m6-fillback-second-review-r1.md` 我只读其正文，未复核其自身候选复算过程。

## 观察项

- **O-01** `fill.json` 中 314／629 的 `depends` 为 `null`，而同类未实现行 199／622／625／1033 均为 `["本批欠账（…；去向：…）"]`。去向已在 `ev` 与 sweep 写明，**不构成归属缺失**；建议对齐为 `["本批欠账（M6 收口登记；去向：既有组件内改按可用空间判定＋补布局断言）"]`／`["本批欠账（M6 收口登记；去向：既有画师行读取职责补真实状态投影）"]`。
- **O-02** seq 314 的 `loc` 仍是旧口径（`缺口：缺「用例名点名该 seq」的通过 e2e 用例；去向 @M4（补点名 e2e 用例，§5 第1组）`），与新降级理由（固定 640px 阈值）不同源；629 的 `loc` 仍是 `本 M 无代码…去向 @M4`。`status`／`ev` 已对，属陈述未同步。
- **O-03** `m6-sweep.md:100`（§分布统计）仍写 `已实现 34 / 待依赖 50 / 未实现 4`，靠 §改判 段追认；机器只读表体会得 314／629＝已实现。建议表体两格注 `已实现（→见 §改判：未实现）`。
- **O-04** 「先改 sweep 再同源回填」的顺序无 mtime 可证（两文件同为 13:42:42），仅有终态一致性。
- **O-05** `m6-fillback.md:18` 仍写 `fill.json | 315 行`（实为 315 键／约 2400 物理行），与 r1 O-06 同源未清。

## 沿用 r2 结论

C1（88 行对照）、C2（已实现行证据）、C3（待依赖归属）、C4（四行未实现）、C5（GAP-01 落法）、C6（全表守恒）、C7（SCHEDULE 勾选）：**沿用 r2 PASS**。其中 C1／C6 的判定输入因本轮降级而变动，我已按变动后的实物重核（88 行中 86 行不变、314／629 与 §改判 一致；计数 `259/50/6`、T1—T7 全 PASS），结论不变。

## FAIL 明细

### E-01 · I1 改动完备性 — `m6-fillback.md` 数字互斥

事实：`m6-fillback.md:59` 写 `统计 已实现 261 / 待依赖 50 / 未实现 4`、`:65` 写 `BEFORE=AFTER=7efd8235b5723c01`、`:16` 写 `已实现 34 / 待依赖 50 / 未实现 4`；同文件 `:25`／`:37`／`:85` 为 `259 / 50 / 6`，`:81` 与自引留痕 `m6-fillback-gate.txt` 为 `259 / 50 / 6`、`BEFORE=AFTER=89615673c820742c`。同一事实两个值，且 §6 与其自引证据互斥。

最小改动（`artifacts/B04/m6-fillback.md`，仅文档，不动账目）：

```diff
@@ -13,7 +13,7 @@
 | 源 | 规模 | 用法 |
 |---|---|---|
-| `artifacts/B04/m6-sweep.md` §88 行逐行判定表 | 88 行 | 唯一终态来源：**已实现 34 / 待依赖 @B05/B06 50 / 未实现 4**，逐行带「已交付部段／缺口依赖点／判定依据」 |
+| `artifacts/B04/m6-sweep.md` §88 行逐行判定表＋§改判 | 88 行 | 唯一终态来源：**已实现 32 / 待依赖 @B05/B06 50 / 未实现 6**（表体 34/50/4 经 §改判 将 314、629 降为未实现，见 §8），逐行带「已交付部段／缺口依赖点／判定依据」 |
 | `artifacts/B04/m6-closeout.md` §2/§3 | 6＋10 行 | B04-R1…R6、SUP 十项的点名用例（用于 SCHEDULE 勾选） |
 | `artifacts/B04/fill.json` | 315 行 | 回填对象 |
@@ -56,7 +56,7 @@
 | 检查 | 实际输出 |
 |---|---|
-| `node tools/verify-batch-table.mjs B04` | T1—T7 全 PASS，统计 `已实现 261 / 待依赖 50 / 未实现 4`，末行 `PASS BATCH-TABLE B04` |
+| `node tools/verify-batch-table.mjs B04` | T1—T7 全 PASS，统计 `已实现 259 / 待依赖 50 / 未实现 6`，末行 `PASS BATCH-TABLE B04` |
 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
 | `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
@@ -63,4 +63,4 @@
 | `node --test` / build / playwright | **未重跑**：本次只写 `fill.json`、`rule-table.md`、`SCHEDULE.md`，`src/`、`tests/` 零改动；施工侧最终 gate 见 `artifacts/B04/evidence/m6-fix-r6-gate.txt`（894/893/0/1、size 0、build EXIT=0、e2e 232 passed、候选 `de68bdd9…a36b60fe`） |
 
-**完整留痕**：`artifacts/B04/evidence/m6-fillback-gate.txt`（四支校验器末 4 行原文、`export-batch-table` 幂等复算 `BEFORE=AFTER=7efd8235b5723c01`、候选两次 SHA 一致、`CODE_FILES=338 / COUNT_GT20K=0`、`src/tests` 最新 mtime `2026-11-15T01:02:30Z`＝本地 09:02:30 早于回填窗口、窗口内变更 0 文件）。
+**完整留痕**：`artifacts/B04/evidence/m6-fillback-gate.txt`（四支校验器末 4 行原文、`export-batch-table` 幂等复算 `BEFORE=AFTER=89615673c820742c`、候选两次 SHA 一致、`CODE_FILES=338 / COUNT_GT20K=0`、`src/tests` 最新 mtime `2026-11-15T01:02:30Z`＝本地 09:02:30 早于回填窗口、窗口内变更 0 文件）。
```

红→绿复现（改后应为 0 命中／单值）：

```powershell
Select-String -Path artifacts/B04/m6-fillback.md -Pattern '261 / 待依赖|7efd8235|已实现 34 /'
# 期望：无输出
node tools/verify-batch-table.mjs B04    # 期望末行 PASS BATCH-TABLE B04，统计 已实现 259 / 待依赖 50 / 未实现 6
```

```
FINAL: FAIL/1
```

账目本体（`fill.json`／`rule-table.md`／`SCHEDULE.md`／`gate.txt`）在 315 行上完全自洽（状态 0 处不一致、`ev` 0 处不一致、计数 259/50/6、四条校验器全 PASS、裸 CLI 幂等），唯一 FAIL 是回填报告内部三处未同步的旧数字；改这 3 行不触碰任何账目字段，改后无需重跑账目类 gate。