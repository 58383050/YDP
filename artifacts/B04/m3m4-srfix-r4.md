# B04 · M3+M4 整改 r4 —— 关闭施工一审 r2 的 2 条阻断

判据 = 项目最高要求（AGENTS.md，五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-fix-review-r2.md`（`FINAL: FAIL/2`，FR2-E01／FR2-E02，另 O-1/O-3）。本轮只做这两条 ＋ O-1 归因改正 ＋ O-3 可选清理；未回退、未 `git stash`、未 `git add/commit`、未改任何 `m3m4-fix-review-r*.md`。

基线：当前工作树（未提交）。候选哈希（`node D:/tmp/srfixhash2.cjs`）：

```
TOTAL_BYTES=548403 FILES=70 MISSING=0      ← r4 收尾
```

（r2 审核时 `548055/70`；差 **+348 B** 全部来自测试侧：`port-monitor.spec.js` 9979→10495（+516）、`port-card-states.spec.js` 8100→7932（−168），+516−168=+348。`src/` 贡献 0 变化——反例改写后逐字还原的独立证明。）

---

## FR2-E01 · 「无事件→空态」断言无处承接

### 阻断事实

r3 删 `if/else` 时把 `else` 分支里唯一的空态断言一并删掉；`src/web/dashboard/PortCardDetail.vue:53-55` 在 `filteredEvents.length === 0` 时渲染 `EVENT_EMPTY`（`labels.js:146`），新起服务 8 口 `events` 恒为 0，状态真实可达却无任何用例能红。

### 改前实跑（r3 收尾状态，本轮修复前）

为取得真实的「改前」读数，先把本轮新增的 6 行临时移除（即精确回到 r3 收尾内容），跑完立即写回；写回后 sha256 与移除前一致（`2a92b01c…56e8da`），见下。

```
### 改前（r3 收尾状态，本轮修复前）
$ grep -rn "port-card-detail-events-empty" tests/
(无输出) EXIT=1
$ grep -rn "本次运行暂无已记录事件" tests/
(无输出) EXIT=1
```

证据：`artifacts/B04/evidence/m3m4-srfix-r4-e01-before.txt`。

### 改法（迁移，不是新增）

选审核给出的**方案 2**：在 `tests/e2e/dashboard/port-monitor.spec.js:123` 的真实服务用例末尾补回空态断言——该服务本运行 0 条观测，`events` 恒空，断言是确定性的；位置也与被删处同属一个用例，改动最小。

```js
// :144-146 注释：r3 删 if/else 时被一并删掉，此处按原义务**迁回**（不是新增）
// :147
const empty = detail.getByTestId('port-card-detail-events-empty');
await expect(empty).toBeVisible();                                  // :148
await expect(empty).toHaveText('本次运行暂无已记录事件');            // :149
```

- **迁移而非新增**：义务在 r3 之前就存在（r1 报告 `:78` 记录了被删的 `else` 分支原文「断言 `port-card-detail-events-empty` 可见」），本轮只是把它放回可执行的位置，并补上文案断言（文案唯一出处 `src/web/dashboard/labels.js:146`，测试按用户可见文本断言，与既有 spec 断言 `本次运行`／`其他来源：暂无可监控端口` 同款）。
- **只写一处**：注入载荷侧（`port-card-states.spec.js`）不写空态断言，避免两边各写一半。
- 未加「事件行数 = 0」断言：空态元素仅在 `filteredEvents.length === 0` 时渲染，再断言行数为 0 属对上层已保证的不变量重复校验（最高要求 4）。

### 改后实跑

```
$ node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/port-card-states.spec.js tests/e2e/dashboard/port-monitor.spec.js --workers=1
ok 16 … port-monitor.spec.js:123:1 › 221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备 (451ms)
18 passed (11.5s)   EXIT=0          ← 首次改后复跑
18 passed (11.6s)   EXIT=0          ← 反例还原、重建后的最终一次（证据文件所存）
```

证据：`artifacts/B04/evidence/m3m4-srfix-r4-e2e-target.txt`（末行 `18 passed (11.6s)`）。

### 反例（两条，都必须红）

**反例 A · 空态整块不再渲染**：把 `PortCardDetail.vue:53` 的 `v-if="filteredEvents.length === 0"` 临时改成 `v-if="false"`，重建 `dist/web` 后单跑该用例：

```
x  1 … port-monitor.spec.js:123:1 › 221/233 详情（真实服务）…
Error: expect(locator).toBeVisible() failed
Locator: … getByTestId('port-card-detail-events')
Received: hidden
1 failed   EXIT=1
```

证据：`evidence/m3m4-srfix-r4-e01-counter-a.txt`。说明：空态 `<li>` 被移除后 `<ul>` 无内容、高度为 0，用例在容器可见性处即红（比空态断言更早），同样证明「空态没了 → 必红」。

**反例 B · 空态文案改坏（精确命中新断言）**：把 `labels.js:146` 的 `EVENT_EMPTY` 临时改成 `'本次运行暂无记录'`，重建后单跑：

```
x  1 … port-monitor.spec.js:123:1 › 221/233 详情（真实服务）…
Error: expect(locator).toHaveText(expected) failed
Expected: "本次运行暂无已记录事件"
Received: " 本次运行暂无记录 "
  147 |   const empty = detail.getByTestId('port-card-detail-events-empty');
  148 |   await expect(empty).toBeVisible();
1 failed   EXIT=1
```

证据：`evidence/m3m4-srfix-r4-e01-counter-b.txt`。失败点正是 `:149` 新增的 `toHaveText`，证明该断言吃的是真实渲染文本、不是常量。

**还原**：`labels.js:146` 与 `PortCardDetail.vue:53` 逐字写回后重建、复跑 18 passed；还原后哈希 `labels.js 8b1c8d85…3c0013`（14566 B）、`PortCardDetail.vue 55744b6f…656067`（5769 B，与反例前 5769 B 一致）。`src/` 总字节零变化（候选 548403 与「仅测试侧 +348」逐位吻合）。

### 关于构建（如实登记）

e2e 的 `webServer` 只起 `node src/server/main.js`，页面由 `dist/web` 静态产物承载（`src/server/config.js` `staticRoot`），因此改 `.vue`/`labels.js` 后**必须 `node node_modules/vite/bin/vite.js build`** 才生效；本轮反例 A/B 均按「改源码 → build → 跑用例 → 还原 → build」执行。`dist/` 在 `.gitignore:15`，不进候选，也不属交付物。

**状态：已关闭（迁移）。**

---

## FR2-E02 · `fill.json` 三行证据指向已不存在的用例名

### 阻断事实

`port-monitor.spec.js:123` 用例在 r2 改名后，`fill.json` 的 seq 221（G-CAND-229）、225（G-CAND-233）、233（G-CAND-245）仍写旧名「221/233 详情：本次运行口径注明＋事件列表内部滚动＋HTTP 状态类别筛选（筛选只改呈现）」，而该名在 `tests/` 已 0 命中；同时 r3 新增的倒序用例未进任何账目行。

### 改法（仅账目，`fill.json`）

三行 `ev` 的旧名统一改为现名「221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备」（225 保留「（详情在展开卡内直出）」后缀）；233 追加 `tests/e2e/dashboard/port-card-states.spec.js:68`「221/233 事件默认倒序：相邻两行时间后者不得晚于前者（注入 2 条同形事件，不设空态兜底）」，使 E01 的关闭在权威账目里可见。

233 改后 `ev`（逐字）：

```
G_CURRENT_EFFECTIVE_CLEAN.json:1492（index=233）choice=PT16=A；本批证据：
tests/unit/crawl/port-observer-query.test.js「221/233 详情事件列表：本次运行范围、倒序直出、类别与出口观测行同列」；
tests/unit/crawl/port-observer.test.js「221/233 portsView：事件列表本次运行倒序；publish 经 record 通知端口」；
tests/e2e/dashboard/port-monitor.spec.js「221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备」；
tests/e2e/dashboard/port-card-states.spec.js:68「221/233 事件默认倒序：相邻两行时间后者不得晚于前者（注入 2 条同形事件，不设空态兜底）」
（全文 artifacts/B04/evidence/m3-node.txt／m3-e2e.txt）
```

`fill.json` 保持 1 空格缩进（`json.dumps(..., indent=1)`），`git diff --stat` 与本轮前一致（1535 行 / 870 插入 / 665 删除）——三行本就位于「相对 HEAD 已改写」的 hunk 内，字符级改动不改变行数统计，无整文件重写。

### 自核与重生成

```
$ grep -o "221/233 详情[^」]*" artifacts/B04/fill.json | sort | uniq -c
      1 221/233 详情事件列表：本次运行范围、倒序直出、类别与出口观测行同列
      3 221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备
$ grep -c "本次运行口径注明＋事件列表内部滚动" artifacts/B04/fill.json
0
$ grep -rn "本次运行口径注明＋事件列表内部滚动" tests/
（无输出，0 命中）
```

旧名只剩 1 条「221/233 详情事件列表：…」——那是 **unit 用例**名（`tests/unit/crawl/port-observer-query.test.js`），实际存在，不是死指针。

```
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md      EXIT=0
$ node tools/verify-batch-table.mjs B04
PASS T1 行数 — 表 315 / 计划 315
PASS T2 seq 序列 — 315 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 98 / 未实现 214 / 待依赖 3
PASS BATCH-TABLE B04      EXIT=0
```

`rule-table.md` 未手改，由导出器确定性生成：旧名 0 命中、新名 3 命中、`port-card-states.spec.js:68` 1 命中。

**状态：已关闭。**

---

## O-1 · r3「812 是多轮追加产物」归因错误 —— 改正

r3 报告写「上一轮 812 是多轮追加产物，含重复段」，**该归因错误，本轮改正**：

- `812` 是**单次运行**的计数，不是追加拼接。r2 证据文件里出现重复用例名，是因为裸 `node --test`（不带路径参数）从仓库根扫描时，连带发现归档快照 `artifacts/B03/snapshots/m01-closed/tests/**` —— 那里有 12 个 `*.test.js`、静态 `test(` 声明正好 **91** 条，且多为同名用例的旧副本。
- 独立复核：`find artifacts/B03/snapshots/m01-closed/tests -name "*.test.js" | wc -l` → `12`；静态计数合计 → `91`；`722 + 91 = 813`，与裸跑 `tests 813 / pass 812 / skipped 1` 逐位吻合。
- 结论：**722 是窄口径（真实在册用例），813 是含归档快照的全仓口径，两者都对**。r4 起 gate 同时记录两个数（见下表），后续报告不再用「追加产物」解释差额。

## O-3 · `:86-88` 冗余 `for` —— 已删

`port-card-states.spec.js` 原 `:86-88` 的 `for (let i = 1; …)` 在 `toHaveCount(2)` 固定两行时只迭代一次，且 `times[1] <= times[0]` 已被 `:85` 的 `toBeGreaterThan` 蕴含。按「不为以后可能写回退」删除，用例语义不变（`:85` 仍是严格递减的唯一断言）；删后重跑目标 spec 18 passed（见上），文件 8100→7932 B。

---

## 全量复跑（本轮收尾，实际输出）

| 项 | 命令 | 结果 | 证据 |
|---|---|---|---|
| 单元＋集成（窄口径） | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 722 / pass 721 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 14982`，EXIT=0 | `evidence/m3m4-srfix-r4-node.txt`（第二段） |
| 全仓（含归档快照） | `node --test` | `tests 813 / pass 812 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 16554`，EXIT=0 | `evidence/m3m4-srfix-r4-node.txt` |
| 端到端 | `node node_modules/@playwright/test/cli.js test --workers=1`（PowerShell） | `150 passed (2.2m)`，EXIT=0 | `evidence/m3m4-srfix-r4-e2e.txt` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `SIZE_OVER_20000=0` | `evidence/m3m4-srfix-r4-gate.txt` |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-readers` / `verify-batch-table B04` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS ZERO-READER keys=798` / `PASS BATCH-TABLE B04`，四者 EXIT=0 | `evidence/m3m4-srfix-r4-gate.txt` |

注：本轮新增断言全部落在既有 e2e 用例内（无新增 `test()`），故窄口径计数与 r3 相同（722），全仓口径亦与审核实测相同（813）。

## 环境噪音（非产品缺陷）

1. Git Bash 下 Playwright `webServer` 起 `node` 时 PATH 解析异常 → e2e 一律在 PowerShell 执行；`npx playwright` 受执行策略限制，统一用 `node node_modules/@playwright/test/cli.js`。
2. 默认并发（7 worker）跑全量 e2e 会 `FATAL ERROR: Zone Allocation failed - process out of memory`（EXIT=134）并残留 15199 监听进程 → 固定 `--workers=1`，跑前用 `Get-NetTCPConnection -LocalPort 15199` 确认空闲。
3. 只读沙箱偶发 `EPERM`（写 `test-results/`）→ 非断言失败，重跑即过。
4. 反例 A/B 必须重建 `dist/web` 才生效（e2e 走静态产物，不走 dev server），每次 build ≈17 s；`dist/` 被 `.gitignore` 忽略，不进候选。
5. PowerShell 下 `grep` 不可用（`CommandNotFoundException`）→ 文本检索改在 Git Bash 执行并直接写入证据文件，避免用 `Select-String` 造成「不是同一命令」的争议。

## 五项逐条表态

1. **功能完整 —— 满足**。FR2-E01：空态断言迁回真实服务用例并实跑通过（`:147-149`），两条反例均红（A 空态缺失→容器 hidden，B 文案改坏→`toHaveText` 失败并打印 Received）；FR2-E02：三行 `ev` 改为现名、233 追加倒序用例指针，`fill.json`/`rule-table.md` 旧名 0 命中、`verify-batch-table B04` PASS。全仓 `node --test` 813/812/0/1、e2e 150 passed、size 0、四校验器 PASS。
2. **模块化 —— 满足**。改动只在 `tests/`（2 个 spec）与账目（`fill.json` 由工具重生成 `rule-table.md`）；未新增源文件、未新增层、未新增 `test()`；最大文件 10495 B。
3. **禁止补丁套补丁 —— 满足**。空态断言放回它原本所属的用例（不新建「补丁 spec」、不两边各写一半）；账目改的是原行的 `ev` 文本而非另加说明行；倒序义务仍只有 `port-card-states.spec.js:68` 一处 UI 权威断言。
4. **禁止给不存在的东西加判定 —— 满足**。未加「事件行数为 0」这类被 `v-if` 已保证的重复校验；删除 O-3 的冗余循环（不可达/蕴含断言）；未为反例或未来需要保留任何开关、参数、回退分支；`verify-readers` 盲区仍是如实登记而非加空校验。
5. **良好修改空间 —— 满足**。同一事实（用例名）现在只存在于 spec 与 `fill.json`，且由导出器生成 `rule-table.md`，不再有三处旧值；`fill.json` 保持原缩进、diff 不膨胀；反例对 `src/` 的临时改动经字节级还原（候选总字节零变化），未留痕。

M3M4 SR-FIX R4 DONE closed=2/2 tests=813(narrow 722) fail=0 e2e=150 size=0
