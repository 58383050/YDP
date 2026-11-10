# split20k 整改 r1：补前端拆分运行证据（关闭 SPLIT-SR1-E01）

- 派单：主控整改单「补前端拆分运行证据（关闭 SPLIT-SR1-E01）」，判据 = 项目最高要求（五项原文照抄，见派单）。
- 本报告只新增本文件；未改 `src/`、`tests/`、`ledger/`、`artifacts/acceptance/`、既有 `split20k-report.md`、`split20k-plan.md`、两份审核报告。未 git add/commit。
- 执行会话：split20k 施工同一执行 Agent（整改轮）。

## E01 关闭证据

二审认定：`split20k-report.md:63` 的「83 passed」运行在拆前构建上（静态根 `dist/web` 无构建步骤，e2e 加载旧 bundle `index-PMYtpaxe.js`，不含 PanelList 等拆分后结构）。本节以本轮独立实跑补齐证据。

### 1. 构建命令与输出（本轮实跑）

```
$ node node_modules/vite/bin/vite.js build
vite v5.4.21 building for production...
transforming...
（中略：vuetify sass DEPRECATION WARNING 既有噪声，约 195 条重复警告，略）
✓ 523 modules transformed.
rendering chunks...
computing gzip size...
✓ built in 17.00s
```

（本机 `npm.ps1` 被 PowerShell 执行策略拦，与主控注 4 一致，故走 `node node_modules/vite/bin/vite.js build`。）

### 2. 产物清单（构建后实测）

```
dist/web/index.html                     445 B     mtime 2026-11-11 00:49:54
dist/web/assets/index-BOIZxSma.js   216922 B     mtime 2026-11-11 00:49:54
dist/web/assets/index-DWq6M9_S.css  728478 B     mtime 2026-11-11 00:49:54
```

`dist/web/index.html` 内容（关键行）：

```html
<script type="module" crossorigin src="/assets/index-BOIZxSma.js"></script>
<link rel="stylesheet" crossorigin href="/assets/index-DWq6M9_S.css">
```

`index.html` 指向的 `index-BOIZxSma.js` 在盘存在 ✓；vite 清空 outDir，旧包 `index-PMYtpaxe.js` 已不在盘，且其名称在新 bundle 中出现 0 次（`grep -c "index-PMYtpaxe" dist/web/assets/index-BOIZxSma.js` → `0`）。

### 3. 构建时间晚于源码 mtime（加载物即拆分后源码的产物）

```
src/web/artist-panel/ArtistPanel.vue   mtime 2026-11-10 23:13:18  18700 B
src/web/artist-panel/PanelList.vue     mtime 2026-11-10 23:11:44   7361 B
src/web/review/ReviewItem.vue          mtime 2026-11-10 23:26:05  18545 B
dist/web/assets/*                      mtime 2026-11-11 00:49:54  ← 晚于全部源码
```

### 4. 新 bundle 特征计数（拆分后结构在产物中）

对 `dist/web/assets/index-BOIZxSma.js` 逐字符串计数（`grep -o "<str>" | wc -l`）：

| 特征 | 计数 | 含义 |
|---|---:|---|
| `PanelList` | 3 | 子组件存在（二审指旧包为 0） |
| `scrollerRect` | 2 | 滚动容器测量迁入 PanelList |
| `focusArtist` | 2 | 按画师 ID 定位迁入 PanelList |

与主控预跑计数（3/2/2）一致。

### 5. e2e 实跑（加载上述新构建）

```
$ npx.cmd playwright test          （PowerShell 下执行；webServer: node src/server/main.js，
                                     m3-env STATIC_ROOT=dist/web → 加载 00:49:54 新构建）
  ok 80 [chromium] › tests/e2e/review-workbench-list.spec.js:101:1 › …499 未找到退路…（615ms）
  ok 78 [chromium] › tests/e2e/artist-panel/panel-shell.spec.js:270:1 › …66 平台+稳定账号 UID 精确检索并定位…（1.3s）
  ok 81 [chromium] › tests/e2e/review-workbench-list.spec.js:112:1 › …493 review-changed 重取…（479ms）
  ok 82 [chromium] › tests/e2e/review-workbench-list.spec.js:127:1 › …499/520 深链定位与筛选协调…（473ms）
  ok 49 [chromium] › tests/e2e/platform-connection.spec.js:17:1 › …815 (1)(2)…（10.7s）
  ok 83 [chromium] › tests/e2e/platform-connection.spec.js:36:1 › …816 (1)(2)…（10.7s）

  83 passed (38.0s)
```

本轮实测关键输出（独立复跑，非照抄主控）：`✓ built in 17.00s`、mtime `00:49:54`、特征计数 3/2/2、`83 passed (38.0s)`。构建时间新于全部前端源码 mtime，e2e 加载的 bundle 含拆分后结构（PanelList/scrollerRect/focusArtist 均 >0）。

E01 关闭：前端拆分（ArtistPanel→PanelList+panel-model、ReviewItem→item-model）的有效性现在由「同轮构建 + 同轮 e2e」的完整证据链支撑。

## 原报告证据的更正

- `split20k-report.md:63` 的「npx playwright test → 83 passed」在当时是用拆前构建（旧 bundle `index-PMYtpaxe.js`，2026-11-10 05:59 构建）跑出的，不能证明前端拆分有效——二审 SPLIT-SR1-E01 认定成立。
- 本报告 §E01 补齐后该结论成立：83 passed 现有「构建时间晚于源码 mtime + bundle 特征计数 + 同轮 e2e」三件套支撑。
- **原报告文字不改，以本整改报告为准。**

## 勘误

`split20k-plan.md:92` 写「新增 18 个文件」，与该文件 §表格实列数不符。实测口径（本轮逐一核对）：

- 拆分实际新增文件 **22 个**（不含 7 个被拆原文件），按域分组：attribution 7（`confirm.js`、`transfer.js`、`_decide-helpers.js`、`decisions-confirm/correct/gate/undo.test.js`）＋ artist-panel 3（`panel-model.js`、`PanelList.vue`、极小单测 `artist-panel-model.test.js`）＋ port-pool 5（`port-pool-helpers.js` + eligibility/switch/slots/dispatch）＋ e2e 4（`workbench-seed.js` + list/decide/failure 三 spec）＋ review 1（`item-model.js`）＋ refresh 2（`_refresh-helpers.js`、`refresh-verify.test.js`）＝ 7+3+5+4+1+2 = 22。
- **plan §表格实列 21 行**（逐行数：attribution 2 + decisions 5 + artist-panel 2 + port-pool 5 + e2e 4 + review 1 + refresh 2 = 21）。
- 差异两处：① 极小单测 `tests/unit/web/artist-panel-model.test.js`（2523 B）实际新增但未入表；② L92 的「18」为笔误。
- 二审记录「表格 22 个」与本轮实数 21 行略有出入，以逐行实数为准。
- 按派单约定不改 `split20k-plan.md` 原文，以本节口径为准：**新增文件总数 = 22（表 21 + 极小单测 1），L92「18」作废**。22 个文件全部 ≤ 20000 B（最大 `confirm.js` 11243 B，本轮实测见下表）。

### 本轮实测：22 个新增文件字节（全部 ≤ 20000 B）

| 文件 | 字节 |
|---|---:|
| src/server/attribution/confirm.js | 11243 |
| src/server/attribution/transfer.js | 3312 |
| tests/integration/attribution/_decide-helpers.js | 678 |
| tests/integration/attribution/decisions-confirm.test.js | 9426 |
| tests/integration/attribution/decisions-correct.test.js | 7004 |
| tests/integration/attribution/decisions-gate.test.js | 7625 |
| tests/integration/attribution/decisions-undo.test.js | 5967 |
| src/web/artist-panel/panel-model.js | 5122 |
| src/web/artist-panel/PanelList.vue | 7361 |
| tests/unit/web/artist-panel-model.test.js | 2523 |
| tests/unit/platform/port-pool-helpers.js | 1246 |
| tests/unit/platform/port-pool-eligibility.test.js | 7121 |
| tests/unit/platform/port-pool-switch.test.js | 5919 |
| tests/unit/platform/port-pool-slots.test.js | 6499 |
| tests/unit/platform/port-pool-dispatch.test.js | 6540 |
| tests/e2e/fixtures/workbench-seed.js | 2005 |
| tests/e2e/review-workbench-list.spec.js | 8927 |
| tests/e2e/review-workbench-decide.spec.js | 8482 |
| tests/e2e/review-workbench-failure.spec.js | 8035 |
| src/web/review/item-model.js | 3701 |
| tests/integration/platform/_refresh-helpers.js | 5098 |
| tests/integration/platform/refresh-verify.test.js | 4095 |

## 五项自证（整改单范围 = 只补证据与勘误，零代码改动）

1. 功能完整：E01 证据缺口按派单补齐（构建 + 特征 + e2e 三件套，本轮实跑）；无 seq 变动。
2. 模块化：本轮零代码改动，20 KB 机检状态不变（体积 gate 上一轮 count=0，本轮新增文件为 0）。
3. 禁止补丁套补丁：整改以补证据报告落地，不改任何权威实现，无新表示。
4. 禁止给不存在的东西加判定：只记录已存在事实（构建产物、计数、测试结果），未新增任何判定面。
5. 修改空间：只新增本报告一个文件，原报告/plan/账目均未动。

FINAL: E01 已关闭 / 1
