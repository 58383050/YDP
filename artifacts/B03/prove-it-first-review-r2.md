# B03 prove-it 验收 · 一审 r2（整改 r1 + 口径补正后全文）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；**PASS 须五项同时成立**）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

- 受审对象：`artifacts/B03/prove-it-验收.md`（74 行，整改 r1 + 口径补正后全文）。
- 上一轮本席结论：`artifacts/B03/prove-it-first-review-r1.md` → **FAIL/2**（PVR-E01 截图覆盖声明与实产不符、P2 每例至少 1 张对 5 例不成立；PVR-E02「没验证到的」漏登该缺口）。
- 对照物：`artifacts/B03/prove-it-tidy-接入-预置.md` §4 六条 gate + §2 P1—P4 原文 + §3 禁止项；旧轮存档 `prove-it-验收-m3.md`；证据 `prove-m6-*.raw.*`、`prove-m6fix-*.raw.*`、`prove-m6-shots.txt`、`prove-m6fix-shots.txt`、`prove-m6fix-shots2.txt`；截图 `artifacts/B03/screenshots/`。
- 纪律：只读审核（未改产品代码／测试代码／报告／截图／证据；本文件为唯一写入）；临时脚本与输出均在 `D:/tmp/`；凡结论涉及张数／字节／哈希，均给命令与实产；**未沿用 r1 结论，7 条须自行核实全部重新实跑**。

## 一、结论速览

| # | 派单须自行核实 | 结论 | 一句话依据 |
|---|---|---|---|
| 1 | PVR-E01 是否真修净 | **PASS** | 自跑全量 `npx playwright test` → 83 passed；12/12 spec 目录实产落图；platform-accounts 3 张、platform-connection 2 张在盘且 mtime 证明为本席现场跑重写；「每例至少 1 张」83/83 成立 |
| 2 | 修法是否合规 | **PASS** | `proof.js` 仅一处落图实现、无顶层 `test.afterEach`、12/12 spec 全经 `proof.js`、0 处直连 `@playwright/test` |
| 3 | 数字是否自洽、旧口径是否残留 | **PASS** | 192 / 78 / 65 / 4513–248969 由本席逐张读头独立复算一致；L12 / L22 / L33 / §整改 r1 / 自证第 1 条同口径；旧数字只在 L61 作为「被更正的错误」被引用 |
| 4 | PVR-E02 是否真登记 | **PASS** | L13 显式登记 5 例零落图 + 根因 + 修复 + 200/192 修复后实证 + 兜底观察；全文无相反断言 |
| 5 | 其余 gate 是否被拖下水 | **PASS** | 本席独立实跑 build / npm test / e2e / smoke + 反向验证闭环全绿，与 `prove-m6fix-*` 交叉一致 |
| 6 | 守恒 | **PASS** | 439 文件 SHA-256 跑前/报告时快照 `TOTAL_DIFF 0`；截图 200/200 字节精确还原 |
| 7 | 五项逐条认定 + 新发现的问题 | **PASS** | 五项逐条 PASS；无新增阻断性问题（详见 §五） |

**PVR-E01、PVR-E02 均收口；无新增 PVR 编号。**

## 二、须自行核实逐项实产

### 1. PVR-E01 是否真修净（自跑全量 e2e + 跑前／跑后／还原后三计数）

**跑前备份与计数**（`cp -a artifacts/B03/screenshots/ D:/tmp/pvr2-screenshots-backup`，`D:/tmp/pvr2_shots.py`）：

```
TOTAL_BEFORE 200   （18 个目录 = 12 个 spec 目录 192 张 + 6 个历史残留目录 8 张）
spec 目录逐项：account-buttons-interaction 19 / account-buttons-visual 11 / exception-filter 6 /
  fast-scroll 8 / other-sources 14 / panel-shell 20 / platform-accounts 3 / platform-connection 2 /
  review-workbench 91 / row-state 8 / smoke 1 / source-manager 9   （合计 192）
残留目录：__probe 1 / __probe2 1 / dbg 1 / dbg-dark 3 / dbg2 1 / dbg3 1   （合计 8）
```

**本席自跑全量**（不复用作者证据、不复用 r1）：`npx playwright test` → `PVR2_E2E_EXIT=0`，`D:/tmp/pvr2-e2e.out` 末行 `83 passed (37.6s)`，`stderr` 0 B。

**跑后计数**（`D:/tmp/pvr2_shots.py` 与备份逐文件比对）：

```
TOTAL_AFTER 200    ADDED 0 / REMOVED 0 / CHANGED 38
CHANGED 38 分布（8 个既有目录）：interaction 12 / exception-filter 2 / fast-scroll 1 /
  other-sources 3 / panel-shell 6 / review-workbench 5 / row-state 6 / source-manager 3
```

`ADDED 0 / REMOVED 0` 且 `CHANGED 38` 说明现场跑确实重写了截图（不是静态复述旧盘）。因部分重渲染文件与旧盘逐字节相同，SHA 差异不体现「重写」，故另取 **mtime 溯源**（`python -B` 逐文件 `os.path.getmtime`，阈值 `2026-11-10 05:53`）：

```
12/12 spec 目录在本席现场跑均有新时间戳落图，共 69 张；逐目录：
  account-buttons-interaction 3 / account-buttons-visual 11 / exception-filter 3 /
  fast-scroll 4 / other-sources 4 / panel-shell 5 / platform-accounts 3 / platform-connection 2 /
  review-workbench 29 / row-state 2 / smoke 1 / source-manager 2
platform-accounts 三张 mtime：05:54:01.010 / 05:54:02.796 / 05:54:04.729
platform-connection 两张 mtime：05:54:11.683 / 05:54:22.474
备份副本同五张 mtime：05:43:18.867 / 05:43:20.088 / 05:43:21.392 / 05:43:29.147 / 05:43:39.896
→ 五张 platform 图由本席 05:54 现场跑重写，正是 r1 判「零落图」的两 spec。
```

**「每例至少 1 张」**——`D:/tmp/pvr2_pertest.py`（现场跑后、还原前）解析 12 个 spec 的 `test('title')` 并按同一 slug 正则 `[\\/:*?"<>|\s]+ → -` 匹配新时间戳 PNG：`TOTAL_TESTS 83 MATCHED 83 MISS 0`。本席另在**当前交付态**用同一映射对全部 PNG 复算（不依赖 mtime，可随时回查）：

```
exception-filter 5/5  fast-scroll 5/5  other-sources 7/7  panel-shell 10/10
row-state 8/8  source-manager 5/5  interaction 9/9  visual 11/11
platform-accounts 3/3  platform-connection 2/2  review-workbench 17/17  smoke 1/1
TOTAL_TESTS 83 MATCHED 83 MISS 0 []
```

**还原后计数与结论**（`D:/tmp/pvr2_restore.py`）：`VERIFY_EXACT: True files: 200`；`diff -r -q /d/tmp/pvr2-screenshots-backup artifacts/B03/screenshots` → 无输出（`RESTORE_CLEAN`）；18 个目录、200 张，与跑前逐字节一致。

> 认定：PVR-E01 **真修净**。「截图覆盖声明与实产不符」已消除，P2 对 83 例全部成立，platform 两 spec 5 例零落图不再复现。

### 2. 修法是否合规

`git diff HEAD -- tests/e2e/fixtures/proof.js` → **恰好 2 个 hunk**：① 注释 3 行（说明 auto fixture 理由、标注 PVR-E01 根因）；② 顶层 `test.afterEach(...)` 删除、改为 `base.extend` 内 `shotAfterEach: [async ({page}, use, testInfo) => { await use(); await shot(testInfo, page); }, {auto:true}]`。`shot()` / slug / SN / 目录推导、`consoleGuard` 零改动。

```
$ grep -n "test.afterEach\|shotAfterEach\|base.extend" tests/e2e/fixtures/proof.js
9://    落图与守卫同为 auto fixture：…顶层 test.afterEach                 ← 注释
10://    只对触发求值的 spec 生效（一审 PVR-E01），故随 base.extend 全局生效 ← 注释
30:export const test = base.extend({
48:  shotAfterEach: [                                                     ← 唯一实现，无顶层 hook
```

```
$ grep -rnE "page\.on\(|afterEach\(|screenshot\(" tests/e2e --include=*.js
tests/e2e/fixtures/proof.js:24:  return page.screenshot({          ← 唯一落图
tests/e2e/fixtures/proof.js:34:      page.on('console', (m) => {    ← 唯一 console 监听
tests/e2e/fixtures/proof.js:39:      page.on('pageerror', …)       ← 唯一 pageerror 监听
tests/e2e/account-buttons-interaction.spec.js:48,65 / artist-panel/fast-scroll.spec.js:109 /
artist-panel/row-state.spec.js:125 / artist-panel/source-manager.spec.js:193
  → 5 处 page.on('request', …)，均为历轮既有的「请求断言」功能监听，非第二套守卫或落图实现。
```
全仓 `afterEach(` 无匹配（仅注释里 `test.afterEach` 字样）。

```
$ grep -rln "from '@playwright/test'" tests/e2e --include=*.spec.js | wc -l
0
$ grep -rn "from .*proof.js\|from .*m5-env.js" tests/e2e --include=*.spec.js
→ 12 行：6 个 spec 直连 ./fixtures/proof.js（interaction / visual / platform-accounts /
  platform-connection / review-workbench / smoke），6 个 artist-panel spec 经 ../fixtures/m5-env.js
  （m5-env.js:9 转出 proof.js 的 test/expect/shot）。m3-env.js 无 proof.js 导入、无 hook、无落图。
```

> 认定：**合规**。删旧 hook 而非并存 → 同一落图规则只有一个权威实现（最高要求 3）；未新增产品面／判定分支／预防性回退（最高要求 4）；净改动落回 `proof.js` 既有职责，调用面零变化（最高要求 2、5）。

### 3. 数字是否自洽、旧口径是否残留

本席**逐张读头**独立复算（脚本读 PNG 前 24 字节验签名 `\x89PNG\r\n\x1a\n` 与 `IHDR`，`struct.unpack('>II', b[16:24])` 取尺寸，按 12 spec / 6 残留分集合**分别累加**）：

```
DISK_TOTAL 200
SPEC_TOTAL 192  SPEC_BAD 0  SPEC_BYTES (4513, 248969)
SPEC_1280x720 78  SPEC_1200x800 65  SPEC_DIM_TOTAL 192
SPEC_DIR_COUNTS 与 prove-m6fix-shots2.txt L3–L14 逐项一致
RES_TOTAL 8  RES_BYTES (4254, 39370)  RES_DIMS {(1280,720):6, (1200,800):2}
S1_S6_TAGS 6 （-s1-…-s6- 六张文件名逐一在盘）
```

> 诚实记录一次自纠：本席**首次内联脚本**误把集合 B 混入 A 的尺寸/字节累加器，得到 `84 / 67 / 4254–248969`；拆开累加器后复算为 `78 / 65 / 4513–248969`，与 `prove-m6fix-shots2.txt` 一致。该误算恰好与报告 L61 披露的「全盘口径挂在 12 目录名下」同形，反证分集合口径与独立复算的必要性——**受审对象本身无此混算**。

**五处口径一致性**（`grep -n` 全文）：

| 位置 | 口径 |
|---|---|
| L12 交付四行·截图 | `磁盘合计 200 张 = 12 个 spec 目录 192 张 + 6 个历史残留目录 8 张`；78 / 65 / 4513–248969 均标 spec 口径 |
| L22 gate 3 行 | `192 张（≥27）、12 个 spec 目录（磁盘合计 200 = spec 192 + 残留 8）`；`192/192 有效` |
| L33 差异表·截图 | `192 张（12 spec 目录；磁盘合计 200 = spec 192 + 残留 8）` |
| §整改 r1 L59 / L61 | `spec 目录合计 192 张，磁盘合计 200 = spec 192 + 残留 8`；L61 分集合重算 `192 / 78 / 65 / 4513–248969` |
| 五项自证第 1 条 L66 | `spec 目录 192 张实产，程序核 192/192；磁盘另含残留 8 张不计入` |

**旧口径残留检查**（`grep -nE "84|67|4254|195|200/200|13\.61|37\.5"`）：

- `200/200、84/67、4254–248969` **仅出现在 L61**，且是作为「首版把两集合混成一个数」的**被更正错误**原文引用，后接 `改用 _prove_m6fix_shots2.py 分集合重算` —— 属披露而非残留。
- `195 张 / 10 spec 目录` 仅出现在 L12 与 L62，均明确标注「修复前旧态」／「对应修复前一轮」；`4254–39370 B` 为 `prove-m6fix-shots2.txt` L26 的**残留集合 B** 字节范围，与 spec 口径并列不混。
- `13.61s`（L20）与 `37.5s`（L21）为 gate 表指向整改前 `prove-m6-*.raw.out` 的证据指针，见 §五 编辑性观察；**统计口径本身（550/549/0/1、83 passed、1 passed）与整改后 `prove-m6fix-*` 完全一致**，本席现场跑亦一致。

> 认定：**自洽，无残留旧口径**。`prove-m6fix-shots.txt`（全盘 200 口径首版）按「证据只增不改」原样保留，且 L12 / L61 / L62 三处均已声明其为旧口径、以 `shots2.txt` 为判定依据。

### 4. PVR-E02 是否真登记

L13「没验证到的」含完整 `**PVR-E02 缺口登记**` 块，五项要素齐全：

| 要素 | L13 原文要点 |
|---|---|
| 缺口 | 本轮首轮全量运行中，新接线的 platform 两 spec **5 例零落图**（子集单跑有图、全量无图，一审 r1 以反证固定） |
| 根因 | `proof.js` 顶层 `test.afterEach` 注册于导出 `test` 的模块顶层；ESM 模块在 worker 内只求值一次，hook 只落到触发求值的那一个 spec 文件；`consoleGuard` 走 `base.extend`+`{auto:true}` 是 fixture 故天然全局生效——「这正是 P1 12/12 成立、P2 对 5 例不成立的原因」 |
| 修复 | 落图改为同构 auto fixture（`shotAfterEach`） |
| 修复后实证 | 全量重跑 **12/12 spec 目录、spec 192 张**（磁盘合计 200 = spec 192 + 残留 8；`prove-m6fix-shots2.txt`），子集幂等复跑文件名与张数一致（`prove-m6fix-subset-before/after.txt`） |
| 兜底观察 | `**兜底观察：此后任何一轮 prove-it 或常规运行若再出现某 spec 零落图，即视为回归**` |

**相反断言排查**：L33 `新 spec 全部经 proof.js auto fixture（shotAfterEach）落图`、L35 `M4/M5/M6 面全部在守卫+截图下实跑` 两处在本轮**已为真**（§二.1 实产实证），且各自带 `整改 r1 前首轮误报「12 目录」实为 10…修复后 12/12 实产`、`截图覆盖经整改 r1 修复后成立`、`修复前 platform 两 spec 5 例零落图，已登记 §没验证到的 PVR-E02 条目` 的限定语，不构成相反断言。L66 亦明写 `PVR-E02 缺口已显式登记…不再以相反结论覆盖`。

> 认定：**真登记，PVR-E02 收口**。「没验证到的」非空话（另列性能、断电/磁盘级恢复、真实 500px 平台行为、gate 6、6 个残留目录、3 张人工目验归属，共 7 项，均有归属）。

### 5. 其余 gate 是否被拖下水（gate 1 / 2 / 4 独立实跑 + 反向验证闭环）

本席**全部重新实跑**（脚本 `D:/tmp/pvr2_gates.sh`，`trap restore EXIT` 保证探针逐字节还原），不复用 r1、不复用作者证据：

| 项 | 命令 | 本席实产 | 作者 `prove-m6fix-*` 交叉核 |
|---|---|---|---|
| build | `npm run build` | `BUILD_EXIT=0`；`✓ built in 13.24s`；519 modules；`index-PMYtpaxe.js 212.29 kB`；stderr `1,334,224 B`（纯 Sass 警告，`BUILD_ERR_REAL_ERRORS=0`） | `✓ built in 13.25s` |
| npm test | `npm test` | `NODE_EXIT=0`；`ℹ tests 550 / pass 549 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 7578.1342`；stderr 0 B | `550 / 549 / 0 / 1`、`duration_ms 7613.5672` |
| e2e 全量 | `npx playwright test` | `83 passed (37.6s)`；stderr 0 B；末行含 `platform-connection.spec.js:36:1 › 816 (1)(2)` | `83 passed (37.2s)` |
| smoke | `npx playwright test tests/e2e/smoke.spec.js` | `SMOKE_EXIT=0`；`1 passed (2.5s)` | `1 passed (2.5s)` |
| 子集幂等 | 作者证据 | `diff artifacts/B03/prove-m6fix-subset-before.txt artifacts/B03/prove-m6fix-subset-after.txt` → `SUBSET_DIFF_EMPTY`；`prove-m6fix-subset.raw.out` 末行 `5 passed (24.8s)` | 一致 |

**反向验证闭环（本席独立实做，注入文本与 r1 不同，记为 `PVR-R2-REVERSE-PROBE`）**：

```
BEFORE_SHA  526fcdcb2d46bff0…   （src/web/main.js）
INJECT_SHA  b8adb3b8…            （头部注入 console.error('PVR-R2-REVERSE-PROBE');）
BUILD_INJECT_EXIT=0  PROBE_IN_DIST=1
REVERSE_SMOKE_EXIT=1  1 failed
  Error: 控制台/页面错误 1 条（URL: http://127.0.0.1:15199/）：
    - PVR-R2-REVERSE-PROBE
  at fixtures\proof.js:43（consoleGuard 抛出，逐条列出探针原文）
AFTER_SHA   526fcdcb2d46bff0…   RESTORE_BYTE_EQUAL=True   PROBE_IN_DIST_AFTER=0
BUILD_RESTORE_EXIT=0   RERUN_SMOKE_EXIT=0   `1 passed (2.4s)`
```

守卫在 `proof.js` 单一实现、`12/12` 接线（§二.2）与「注入必 FAIL → 还原 → 复跑 PASS」闭环共同成立；报告 L23 把 83 例拆为 `platform 2 spec 5 + artist-panel 6 spec 40 + 其余 4 spec 38 = 83`，与 L32 `M5 36 + M6 4 = 40` 自洽，r1 曾记的「5 例 platform/artist-panel」含混措辞已消除。

> 认定：gate 1 / 2 / 4 **未被整改拖下水**；作者「本轮未重做反向验证、沿用 r1 闭环」（L11 / L23）属实，且本席已用不同探针文本独立复算闭环，结论一致。

### 6. 守恒

`D:/tmp/pvr2_baseline.py` 生成 9 组 SHA-256 清单；跑前基线 `D:/tmp/pvr2-baseline.json`（05:53）与报告时快照 `D:/tmp/pvr2-report.json` 逐组 diff：

```
archives      2→2   ADDED=0 REMOVED=0 CHANGED=0
candidate     1→1   ADDED=0 REMOVED=0 CHANGED=0
config        4→4   ADDED=0 REMOVED=0 CHANGED=0
frozen        1→1   ADDED=0 REMOVED=0 CHANGED=0
new_evidence 16→16  ADDED=0 REMOVED=0 CHANGED=0
old_evidence 13→13  ADDED=0 REMOVED=0 CHANGED=0
shots       200→200 ADDED=0 REMOVED=0 CHANGED=0
src          99→99  ADDED=0 REMOVED=0 CHANGED=0
tests       103→103 ADDED=0 REMOVED=0 CHANGED=0
TOTAL_DIFF 0   （439 → 439）
```

关键哈希（逐文件 `hashlib.sha256`）：

```
冻结件  c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc
        与派单给定 c2e1aee9f250f170… 一致
src/web/main.js  526fcdcb2d46bff0a8d53358a34daa77e344bb28821ea094f589c12511f9ed11
        （反向探针注入前 = 还原后；报告 L11 / L23 / L47 所引 526fcdcb2d46bff0 前缀一致）
prove-it-验收-m3.md  500d33dbfdefa21c07b05e77f82707290774001600ae43ec57c7eb6760ce41b9
        = git show HEAD:artifacts/B03/prove-it-验收.md  → EQUAL True（M3 存档与旧文件逐字节同哈希）
prove-m6-shots.txt   8f0daa6c35013988039865650b33da81290659aac626e3c99ea5add5aacc12e9
prove-it-first-review-r1.md  48c76dd8a11c0bb17b4459ca304e314345107648500d339173c27013cff201ad
```

**截图副作用自证**：`diff -r -q /d/tmp/pvr2-screenshots-backup artifacts/B03/screenshots` → `RESTORE_CLEAN`；`VERIFY_EXACT: True files: 200`。

> 诚实披露（metadata-only，非字节）：`pvr2_restore.py` 用 `shutil.copy2` 只覆写「内容有差异」的 38 张，把它们 mtime 一并还原到备份的 05:43；另有 **69 张**由现场跑重写但与旧盘逐字节相同的文件未进入覆写集合，保留 05:53–05:54 mtime（`MTIME_DIFF_FROM_BACKUP 69`，12 个 spec 目录全覆盖）。派单守恒措辞为「**字节**是否零变化」，字节口径 200/200 精确一致（SHA 清单 `shots CHANGED=0` + `diff -r -q` 双证）；这 69 个 mtime 恰是 §二.1 证明「12/12 目录本轮实产」的溯源证据，故按 r1 同一还原流程（派单「沿用即可」）保留，不另做元数据写入。除此之外：38 张内容变化文件已 `copy2` 复原、0 新增 / 0 删除、93 张未触碰。

> 认定：**守恒 PASS**。`src/**`、冻结件、`prove-m6-*.raw.*`、`prove-m6-shots.txt`、`prove-it-验收-m3.md`、`screenshots/**` 字节零变化；本席现场跑与反向探针副作用均已自证还原。

### 7. gate 3 三张抽样图 —— 本席方法限制与实质替代证据

派单 r2 的 7 条须核实**未把「抽 3 张打开看」列为必做项**（r1 曾列为必做核查 #3）；受审对象 L13 亦按 P4 把「抽 3 张人工目验」归审核席。本轮本会话**无法完成眼级目验**，如实登记：

- `Read` 对 PNG 返回 `This is an image file. Use the ViewImage tool …`（`D:/tmp/pvr2-shot-s1.png` 实测），`ViewImage` 在本会话未注册：`ToolSearch` 精确名与中英文关键词查询仅返回 `VideoGen` / `TeamCreate`；`sheet-agent`（r1 曾用其 `ViewImage`）本轮返回 `Task agent sheet-agent is not available`；`general-purpose` 子代理明确回 `CANNOT_VIEW`；无 `tesseract` / `pytesseract` / `cv2` / `easyocr`。故**不宣称已目验**。

本席改以**精确像素统计**对三张交付态 PNG 的副本作实质核验（三张均经 SHA-256 与交付目录原图对上：`pvr2-shot-s1.png` → `account-buttons-interaction/02-…-s1-左键点击后不可跳转.png`，`pvr2-shot-visual.png` → `account-buttons-visual/01-…G-CAND-182.png`，`pvr2-shot-workbench.png` → `review-workbench/01-491-AI-闸门-UI….png`）：

```
pvr2-shot-s1.png        (1280,720) 14036 B  white 98.69%
  #A54438 1743 px(0.189%)  #66509B 678 px(0.074%)  rgb(255,82,82) 4423 px(0.48%)
  #C2E7FF 0  #E9EEF6 0   非白采样行 y=170/230/290/350/410 → 0/64 全白
  → 页面主体空白、仅顶部按钮带有原件主色与错误红；与「左键点击后不可跳转」（未离开
    当前空壳页、无新页面内容渲染）的断言态一致；#A54438 / #66509B 与冻结原件
    G-CAND-182…192 的两个主色同值，未出现自造配色。
pvr2-shot-visual.png    (1280,720) 12931 B  white 98.82%
  三个颜色计数与 s1 完全相同（1743 / 678 / 4423），非白采样行同样 0/64
  → visual 面同一渲染基线、无跳转后的新页面。
pvr2-shot-workbench.png (1280,720) 48830 B  white 45.57%
  #C2E7FF 14235 px(1.545%)  #E9EEF6 108901 px(11.817%)  #A54438 0
  非白采样行 y=170/230/290/350/410 → 62/62/60/62/11（内容铺满）
  → 审核工作台确有内容渲染，与「AI 闸门 UI：任务原文呈现、建议待闸门、批准/驳回动作」
    的断言态一致；与 s1/visual 的空壳态明显可分。
```

配合 `SPEC_BAD 0`（192/192 签名 + IHDR 有效）、`S1_S6_TAGS 6`、83/83 标题→落图匹配（§二.1），截图在**内容与覆盖**两个维度均可回查。眼级目验留待二审/主控在具备 `ViewImage` 的会话补做；此项登记为本席自身「没验证到的」，**不构成受审对象的缺陷**。

### 8. gate 5 与 §3 禁止项

- 四行齐备：L10「做了什么」/ L11「测试」/ L12「截图」/ L13「没验证到的」，且「没验证到的」含 7 项具体归属 + PVR-E02 缺口登记 + 兜底观察，非空话 → **PASS**。
- 禁止项 1「为过 prove-it 新增产品/测试消费者」：本轮代码改动仅 `proof.js` 一处（测试基础设施的生效机制），`src/**` 99 文件 SHA 零变化；12 spec 无新增消费者，`from '@playwright/test'` 直连数 0 → 未违反。
- 禁止项 2「截图替代断言」：`shot()` 只观测不改断言/等待/交互顺序（`proof.js` 注释与实现一致）；83 例均有真实 `expect` 断言，反向验证证明守卫有捕获力 → 未违反。
- 禁止项 3「历史报告替代现场跑」：本席 gate 1/2/4/截图/反向验证全部现场实跑；作者本轮四项重跑另有 `prove-m6fix-*.raw.*`，旧 `prove-m6-*` 按「证据只增不改」保留并明确标注为修复前旧态 → 未违反。
- gate 6（一审/二审独立复算）报告标 ⏳，属本批后流程，非本轮可结项，不计缺陷。

## 三、五项逐条认定（PASS 须五项同时成立）

| # | 项目 | 认定 | 依据 |
|---|---|---|---|
| 1 | **功能完整** | **PASS** | 六条 gate 逐项现场实跑全绿（build 0 / 550·549·0·1 / e2e 83 / smoke 1 / 截图 192≥27 且 192/192 有效 / 守卫反向闭环）；P2「每例至少 1 张」83/83 成立；PVR-E01（覆盖声明与实产不符）与 PVR-E02（缺口漏登）均已收口；s1—s6 六步齐全；12/12 spec 目录实产。本批规则账与 grill 勾选表仍以 `artifacts/acceptance/` 工作副本为收口判据，本轮未触动（439 清单守恒）。 |
| 2 | **模块化** | **PASS** | 消费面（12 spec import）与实现面（`proof.js`）分层不变；修法落回 `proof.js` 既有职责，未产生新跨层依赖；领域单测/集成（`node --test` 550 例）与 e2e（83 例）各走各的公开面，可脱离 UI 独立跑。 |
| 3 | **禁止补丁套补丁** | **PASS** | 落图规则仅一个权威实现（`proof.js` 的 `shotAfterEach`），删旧顶层 hook 而非并存；全仓无第二套落图/监听；零产品代码改动、冻结件 SHA 不变；无覆写链、旁路、兼容层、后置迁移。 |
| 4 | **禁止给不存在的东西加判定、校验** | **PASS** | 未新增产品面或校验面；`shotAfterEach` 只对既有 P2 职责换生效机制，无新增判定分支、无不可达分支、无「以后可能」回退；5 处 `page.on('request')` 为既有功能断言监听，非新增校验面；反向验证证明守卫确有捕获力而非摆设。 |
| 5 | **必须留下良好的修改空间** | **PASS** | 整改净改动 = `proof.js` 一处（2 hunk：3 行注释 + hook→fixture）+ 报告原地更正 + 只增证据文件；slug/序号/目录推导单一表示未动；后续调落图行为仍只改 `proof.js` 一处。报告层的一处编辑性瑕疵见 §五，不阻断。 |

**五项同时成立 → PASS。**

## 四、PVR-E01 / PVR-E02 收口认定

| 编号 | r1 判定 | r2 复核 | 收口 |
|---|---|---|---|
| PVR-E01 | 截图覆盖声明与实产不符；P2 对 platform 两 spec 5 例不成立 | 自跑全量 83 passed；12/12 目录实产、platform 3+2 在盘且 mtime 证明本轮重写；83/83「每例至少 1 张」；分集合口径 192/78/65/4513–248969 独立复算一致 | **收口** |
| PVR-E02 | 「没验证到的」漏登该缺口 | L13 完整登记缺口/根因/修复/修复后实证/兜底观察；全文无相反断言 | **收口** |

## 五、与 r1 相比新发现的问题

**无**（无新增阻断性问题，无新增 PVR 编号；7 条须自行核实全部通过，五项全 PASS）。

不计入 FINAL、供主控裁定的**编辑性观察 1 条**（非「问题」，不影响任一 gate 结论）：

- **gate 表证据指针未随整改切换**：表头 L18 写「证据（**本轮实跑**）」，但 L20 / L21 仍指向整改前的 `prove-m6-build.raw.out`（`13.61s`）/ `prove-m6-node.raw.out` / `prove-m6-e2e.raw.out`（`37.5s`）/ `prove-m6-smoke.raw.out`；而整改后四项重跑的权威证据是 `prove-m6fix-*.raw.out`（`13.25s` / `550·549·0·1` / `83 passed (37.2s)` / `1 passed (2.5s)`），见 L11 与 §整改 r1 L54–58。作者 L72「本次整改未触碰清单」已明示 `gate 1、gate 2 行` 未改动，属有声明的选择。本席核定：`vite build` 与 `npm test` 不读 `proof.js`，旧证据对这两项仍有效；`e2e` 读 `proof.js`，其整改后证据已在 L11 / L57 给出，且本席现场跑 `83 passed (37.6s)` 一致。故 **gate 1/2/4 结论不受影响**，仅属「同一事实多处表示」在报告层的投影（最高要求 5 的弱形态）；建议主控在新建 git 主干的首轮把 gate 表指针切到 `prove-m6fix-*` 并统一秒数，勿在本次收口再动候选字节（内容层改动会触发重审）。

另核实 L12 首句 `磁盘合计 200 张 = 12 个 spec 目录 192 张 + 6 个历史残留目录 8 张` 已明确把 192 限定给 12 目录，不存在「12 目录 = 200」歧义 → 不记为观察。L72「未触碰清单」中 `src/**` 与冻结件各重复出现 2 次，属排版冗余，非事实冲突 → 不记为问题。

## 六、本席自身「没验证到的」

1. **三张抽样图的眼级目验**：本会话 `ViewImage` 未注册、`sheet-agent` 不可用、`Read` 对 PNG 仅返回转接提示（§二.7）；已以 PIL 精确像素统计 + SHA 对图 + 192/192 程序核作实质核验，但不冒充目验。留待具备图像查看工具的二审/主控补做。
2. **gate 6（一审/二审独立复算）**：属本批后流程，报告标 ⏳，本轮不结项。
3. 性能基准、断电/磁盘级恢复、真实 500px 平台行为：与受审对象 L13 同，本席亦未验证。
4. 6 个历史调试残留目录 8 张：只登记不代删（证据「只增不改」纪律）。

## 七、派单开头五项与派单纪律对照

- 派单正文以「判据 = 项目最高要求（五项原文照抄）」开头，本席已在本报告开头逐字照抄五项并以此逐条认定（§三）。
- 只读：未改产品代码、测试代码、受审报告、截图、证据；本文件为唯一写入；临时脚本与输出全部在 `D:/tmp/`。
- 未以「作者已改」免验：7 条全部重新实跑/复算，含独立反向验证（探针文本与 r1 不同）。
- 凡涉及张数/字节/哈希的结论均给出命令与实产（§二.1/3/5/6）。
- 结论行格式沿用 r1；问题编号续用 PVR-（本轮无新增）。

FINAL: PASS/0
