# B04 · M3+M4 整改 r4 —— 施工一审 r3（同一席续审）

判据 = 项目最高要求（AGENTS.md 原文，五项）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-srfix-r4.md`、`artifacts/B04/m3m4-fix-review-r2.md`（本人上轮 `FINAL: FAIL/2`）、`artifacts/B04/evidence/m3m4-srfix-r4-*.txt`。范围＝M3+M4 全量（与二审对等）。

只读约束：本轮仅写本文件；未改 `src/`、`tests/`、`tools/`、其他 artifacts 文件；无 `git add/commit/stash/checkout`；未派 agent。**例外**：按报告改法复现反例 A/B 时临时改过 `labels.js` 与 `PortCardDetail.vue` 并重建 `dist/`，两次均已按字节备份还原，sha256 与改前一致（见 ①）。

---

## ① 候选哈希与 gate 实跑输出

### 1.1 候选哈希（本轮开始 / 反例还原后）

```
$ node D:/tmp/srfixhash2.cjs
TOTAL_BYTES=548403 FILES=70 MISSING=0      ← 本轮开始
TOTAL_BYTES=548403 FILES=70 MISSING=0      ← 反例 A/B 还原、重建后
```

与 r2 的 `548055/70` 差 **+348 B**，来源可逐位对上：

```
port-monitor.spec.js     9979 → 10495  (+516)
port-card-states.spec.js 8100 →  7932  (−168)
+516 − 168 = +348
```

`src/` 侧无净变化：`labels.js` 14566 B / `8b1c8d85…3c0013`、`PortCardDetail.vue` 5769 B / `55744b6f…656067`，与 r4 报告登记的还原哈希一致；`find src -newermt 13:50` 只列出这两个文件（本人反例的 mtime 痕迹），无其它 src 改动。

### 1.2 `node --test`（全仓，裸命令）

```
$ node --test
ℹ tests 813
ℹ suites 0
ℹ pass 812
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 15705.8887
EXIT=0
```

### 1.3 `node --test`（窄口径）

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 722
ℹ suites 0
ℹ pass 721
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 14556.6689
EXIT=0
```

### 1.4 端到端（PowerShell）

```
$ node node_modules/@playwright/test/cli.js test --workers=1
  ok 150 [chromium] › tests\e2e\smoke.spec.js:5:1 › m0-smoke-empty-shell (348ms)
  150 passed (2.1m)
EXIT=0
```

### 1.5 单文件体积

```
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
SIZE_OVER_20000=0
```

### 1.6 四支校验器

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0

$ node tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=798
EXIT=0

$ node tools/verify-batch-table.mjs B04
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 98 / 未实现 214 / 待依赖 3
PASS BATCH-TABLE B04
EXIT=0
```

### 1.7 表格重生成（自己跑，不看报告）

```
$ sha256sum artifacts/B04/rule-table.md
29c4a72cc34cd70ab29ee4ff2f1519ec691118b06fd5015c9f6560252235b5d5
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
$ sha256sum artifacts/B04/rule-table.md
29c4a72cc34cd70ab29ee4ff2f1519ec691118b06fd5015c9f6560252235b5d5
```

字节一致 ⇒ 表格是导出器确定性产物，不是手改。

### 1.8 目标 spec（还原后复跑）

```
$ node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/port-card-states.spec.js tests/e2e/dashboard/port-monitor.spec.js --workers=1
  ok 16 … port-monitor.spec.js:123:1 › 221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备 (476ms)
  18 passed (11.0s)
EXIT=0
```

---

## ② FR2-E01 / FR2-E02 逐条判定

### 2.1 FR2-E01（空态断言无承接）——**已关闭**

**断言在真实服务用例里、无分支、非注入侧重写：**

- `tests/e2e/dashboard/port-monitor.spec.js:123` 是真实服务用例（`playwright.config.js` `webServer` 起 `node src/server/main.js`，该 spec 不注入 `/api/dashboard/ports`）。
- 新断言 `:147-149` 平铺在用例尾部，无 `if`、无 `else`、无 `test.skip`：
  ```js
  const empty = detail.getByTestId('port-card-detail-events-empty');
  await expect(empty).toBeVisible();
  await expect(empty).toHaveText('本次运行暂无已记录事件');
  ```
- 注入载荷侧（`port-card-states.spec.js`）没有重复写空态断言（全文无 `events-empty`），符合「只写一处」。

**运行时 `events` 真为 0，且是确定性的（不是偶发）：**

- `main.js:343-350`：只有 `pixivAuthorization()` 非空才走 `portObserver.observeExits()`；`pixivAuthorization()`（`:174-180`）要求存在 active P 账号且有 cookies。
- 实测 e2e 数据目录：`SELECT platform,status,COUNT(*) FROM account GROUP BY …` → `[]`；`SELECT COUNT(*) FROM port_observation` → `0`。故启动链走 else 分支，不写观测行。
- `portEvents` 只收 `ts >= runStart` 的行（`port-observer-query.js:34-36`），历史行不并入。结论：在本工程 e2e 配置下 0 事件是结构性的，不是「碰巧空」。
- 环境耦合风险另记观察项 O-A（有凭据的 `.data` 会让它假失败），本轮不阻断。

**「迁移而非新增」与 r1 记录同一义务：**

- r1 报告 `:78` 原文：「`else` 分支改为断言 `port-card-detail-events-empty` 可见」。r4 放回的是同一 testid、同一用例、同一「无事件→空态」义务。
- r4 另外补了 `toHaveText` 文案断言（报告 `:55` 已明说「补上文案断言」），文案唯一出处 `labels.js:146`；这是对用户可见文案的断言，不是另造义务。

**反例 A/B 本人复现（各自重建 `dist/web` 后单跑）：**

- A（`PortCardDetail.vue:53` 改 `v-if="false"`）：
  ```
  Error: expect(locator).toBeVisible() failed
  Locator: … getByTestId('port-card-detail-events')
  Received: hidden
    > 132 |   await expect(events).toBeVisible();
  1 failed   EXIT=1
  ```
  与报告一致：空态 `<li>` 没了 → `<ul>` 无内容 → 在容器可见性处即红。
- B（`labels.js:146` 改成 `'本次运行暂无记录'`）：
  ```
  Expected: "本次运行暂无已记录事件"
  Received: " 本次运行暂无记录 "
    > 149 |   await expect(empty).toHaveText('本次运行暂无已记录事件');
  1 failed   EXIT=1
  ```
  失败点正是新断言行 `:149`，证明它吃真实渲染文本、不是常量。

**还原：** 两次均从 `/tmp` 字节备份写回并重建，`sha256sum` 与改前一致（见 1.1），候选 `548403/70` 未变。

判定：**已关闭**（不是表面关闭）。

### 2.2 FR2-E02（三行死指针）——**已关闭**

```
$ grep -o "221/233 详情[^」]*" artifacts/B04/fill.json | sort | uniq -c
      1 221/233 详情事件列表：本次运行范围、倒序直出、类别与出口观测行同列   ← unit 用例名，真实存在
      3 221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备
$ grep -c "本次运行口径注明＋事件列表内部滚动" artifacts/B04/fill.json
0
$ grep -rn "本次运行口径注明＋事件列表内部滚动" tests/
0
$ grep -c "221/233 详情（真实服务）：…" artifacts/B04/fill.json
3
$ grep -c "port-card-states.spec.js:68" artifacts/B04/fill.json
1
```

逐行核对 `ev`：

- 221（G-CAND-229）→ 现名，`status=已实现`。
- 225（G-CAND-233）→ 现名（保留「（详情在展开卡内直出）」）＋ `217/223/231/255` 展开用例，`已实现`。
- 233（G-CAND-245）→ 现名 ＋ `tests/e2e/dashboard/port-card-states.spec.js:68`「221/233 事件默认倒序…」，`已实现`。

`rule-table.md` 由导出器重生成且字节一致（1.7），旧名 0 命中、新名 3 命中、`port-card-states.spec.js:68` 1 命中；`verify-batch-table B04` PASS（1.6）。

判定：**已关闭**。

---

## ③ O-1 归因核实

r4 的改正成立，三个数本人独立复核：

```
$ node D:/tmp/b04r3-snapshot.mjs
SNAPSHOT_FILES=12 SNAPSHOT_DECLARED=91
```

- 文件数：`artifacts/B03/snapshots/m01-closed/tests/**` 下 12 个 `*.test.js`；
- 静态 `test(` 声明：91；
- `722 + 91 = 813`，与裸 `node --test` 的 `tests 813 / pass 812 / skipped 1` 逐位吻合。

即：**722 是在册用例（窄口径），813 是含归档快照的全仓口径**；r3 的「812 是多轮追加产物」确属错误归因，r4 已改正且改法可复现。

归档快照混进全仓计数是否需处理：**是观察项，不阻断**（建议见 O-C）。

---

## ④ 新发现缺陷

无阻断级新缺陷。r4 只动了：

- `tests/e2e/dashboard/port-monitor.spec.js`：+6 行（`:144-149`，注释＋3 行断言），文件 9979→10495 B；
- `tests/e2e/dashboard/port-card-states.spec.js`：删 `:86-88` 冗余 `for`，8100→7932 B；`:85` `toBeGreaterThan` 未动（仍严格，不是 `>=`）；
- `artifacts/B04/fill.json`：三行 `ev`；
- `artifacts/B04/rule-table.md`：工具重生成。

逐项核过：

- 未新增 `test()`（目标 spec 仍 18 条、全量 e2e 仍 150 条）；
- 未新增导出/公开面（`grep "^export"` 两 spec 无新增；新增的只是测试内局部 `const empty`）；
- 未在测试内手拼生产不产出的字段（空态是真实渲染的 `<li data-testid="port-card-detail-events-empty">`）；
- 未放宽其它断言（两文件除上述两处外，与 r3 收尾内容一致）；
- `src/` 净改动为零（1.1 的字节对账＋哈希）。

---

## ⑤ 五项逐条表态

1. **功能完整 —— 满足**。FR2-E01 在真实服务用例里执行（`:147-149`），两条反例均红且失败点可解释（A `:132`、B `:149`）；FR2-E02 三行 `ev` 指现名、233 追加倒序指针，旧名 0 命中；全仓 813/812/0/1、窄口径 722/721/0/1、e2e 150 passed、size 0、四校验器 PASS，均为本人实跑。
2. **模块化 —— 满足**。改动只在 `tests/` 两个 spec 与账目；未新增源文件/层/用例；最大文件 10495 B；`SIZE_OVER_20000=0`。
3. **禁止补丁套补丁 —— 满足**。空态断言放回原用例原 testid，未新建「补丁 spec」，未在注入侧重写第二份；账目改原行 `ev` 而非另加说明行；倒序义务仍只有 `port-card-states.spec.js:68` 一处 UI 权威断言，服务端排序仍由 `port-observer.test.js:197` 承接。
4. **禁止给不存在的东西加判定 —— 满足**。未加「事件行数＝0」这类被 `v-if` 已保证的重复校验（报告 `:57` 明示）；删除的是蕴含断言（`for` 在 2 行时只迭代一次且被 `:85` 蕴含）；未留反例开关/回退分支。
5. **良好修改空间 —— 满足**。用例名这一事实只在 spec 标题与 `fill.json` 两处（导出器再生成 `rule-table.md`，不是第三处手写）；`fill.json` 保持 1 空格缩进、未整文件重写（`git diff --numstat` 870/665，与报告一致）；同一义务未拆成两边各一半。

---

## ⑥ 未验证项与观察项

### 未验证项（未取证，不据此判 PASS/FAIL）

- U-1：未逐条展开 `evidence/m3m4-srfix-r4-e2e.txt` 的 150 条名称，只核末行 `150 passed` 与本人重跑一致。
- U-2：未在 POSIX 复跑 `SIGTERM` 分支（沿用 r2 的 U-3；Windows 下 `signalCode` 可能为 null，用例已用 `exitCode || signalCode` 取或）。
- U-3：未核 `evidence/m3m4-srfix-r4-node.txt` 内部两段全文，只核计数与本人重跑一致。

### 观察项（不阻断，建议后续处理）

- **O-A · 空态断言依赖「e2e 数据目录无 P 授权」**。`main.js:343-350` 有授权就 `observeExits()` 写行；当前 `.data/r275.db` 无 active P 账号，故恒 0。若开发者本机 `.data` 有已登录账号，该用例会假失败（不是产品缺陷，是测试环境耦合）。建议在 `playwright.config.js` 的 `webServer.env` 固定 `R275_DATA_DIR` 到临时目录（或用例前置断言 `/api/dashboard/ports` 的 `events` 全空并在非空时 `test.skip` 并说明原因），把「0 事件」从环境巧合变成结构保证。
- **O-B · 用例尾部注释的覆盖清单滞后**。`port-monitor.spec.js:150-153` 仍写「本用例只覆盖真实服务下不依赖观测行的结构（详情／本次运行口径／容器内部滚动／控件与选项）」，未把新增的空态纳入括号清单。语义不算错（空态也属结构），但读者会以为空态没覆盖，建议补一词。
- **O-C · 归档快照混进全仓 gate 计数**。裸 `node --test` 会把 `artifacts/B03/snapshots/m01-closed/tests/**` 的 12 文件/91 条算进 813。建议把 AGENTS.md §6 的 gate 统一写成显式路径（722 为准），或把归档快照移出默认发现面（改名/打包），避免以后有人把 813 当在册用例数，也避免快照与现行测试漂移后被 gate 误报。
- **O-D · 本人反例操作痕迹**。本轮临时改 `labels.js`、`PortCardDetail.vue` 各一次并重建 `dist/`；均已字节还原，`sha256` 与改前一致，候选 `548403/70` 不变；`dist/` 在 `.gitignore:15`，不进候选。

---

## 结论

r4 的两条阻断均已实质关闭：空态断言回到它原本所属的真实服务用例，无分支、无第二份，反例 A/B 可复现且失败点分别落在容器可见性（`:132`）与新文案断言（`:149`）；三行账目证据改为现名、倒序用例入账，`fill.json`/`rule-table.md` 由工具链一致产出。九项 gate 与本人实跑逐位一致，`src/` 净改动为零。

FINAL: PASS/0
