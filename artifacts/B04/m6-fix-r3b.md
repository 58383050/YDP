# B04 M6 整改 r3b 出口报告（补一条：274 用例确定性）

> 角色：执行 Agent。判据 = 项目最高要求（五项原文照抄）：
> ①功能完整（每条规则落地且有可运行证据：文件:行 / 用例名 / 命令+实际输出，不丢 seq 覆盖）；②模块化（依赖单向、职责分层、领域可脱离 UI 测试、单文件 ≤20 KB 代码扩展名）；③禁止补丁套补丁（同一业务规则只有一个权威实现，不用覆写/旁路/兼容层）；④禁止给不存在的东西加判定/校验（不放无调用方的公开面、不重复校验、不写不可达分支、不为「以后可能」写回退）；⑤必须留下良好的修改空间（小改动不牵连太多、同一事实不多处重复表示）。审核 PASS 需五项同时成立。
> 本单范围：只关闭「274 四内页各自滚动记忆」隔离跑不确定一条（`FIX: 1/1`）。红→绿证据与 gate 全文存 `artifacts/B04/m6-r3b-D-*.txt`、`artifacts/B04/evidence/m6-r3b-*.txt`。

## 零、角色锁与边界自查

- 未监控进程、未读 `HANDOFF.md`/`PLAYBOOK.md` 恢复角色、未派单。
- 未写 `fill.json`、`rule-table.md`、`ledger/**`、`m6-obligations*.md`、`SCHEDULE.md`、`AGENTS.md`。
- 本轮唯一交付改动＝`tests/e2e/dashboard/dashboard-shell.spec.js`（一个测试文件）；未改任何产品源码；未改受保护文件。
- 诊断探针 `_r3b-pollonly.spec.js` 为临时 A/B 文件，取证后已删除（`PROBE_DELETED=yes`），连同其 `shotAfterEach` 截图目录一并清除，不作为交付用例、不计入任何交付计数。

---

## 一、事实（含「自行复核」结论：两种失败态，均非产品缺陷）

### 1.1 主控实测 vs 本机复核（如实登记差异）

主控实测：隔离跑 5/5 失败于 `:55 expect(restored).toBeGreaterThan(0)`（`restored=0`），机理＝端口监控页内容未撑高时 `scrollTop=300` 被钳到 0 → `select()` 存 0 → 切回恢复 0。

本机复核（`m6-r3b-D-before.txt`，5 次隔离跑）：**5/5 全失败，但失败态是 `Test timeout of 30000ms exceeded`（EXIT=1），不是 `:55` 断言**。逐次输出见 §三。挂起现场 `test-results/…/error-context.md` 的页面快照显示端口卡 7911—7918 **共 8 张已渲染**（`代理入口 … 待确认`、网络/请求/错误三信息区齐全）→ 本机端口数据 `fetch('/api/dashboard/ports')` 在两次 `evaluate` 之前已返回，`scrollTop=300` **未被钳位**。

结论：主控的「钳位→saved 0→restored=0」是**负载/取数较慢**时的一种失败态；本机**取数较快**，暴露的是另一条、且在本机确定复现（5/5）的失败态。两者根因同类——**测试没有与两个异步事实同步**，环境不同表现为不同失败段，这正是「一会儿红一会儿绿」。

### 1.2 本机失败态机理（逐行对源码）

- `tests/e2e/dashboard/dashboard-shell.spec.js:48-49`（改前）：两次 `body.evaluate` 连续赋 `scrollTop=300`、再 `299`，两次 CDP 往返间隔小于一帧。
- `src/web/shell/scroll-visibility.js:18-31`：`onScroll` 以 `requestAnimationFrame` 节流，`state.raf != null` 时丢弃后续事件，**每帧只采一次方向**（`top>prev` 隐藏 / `top<prev` 重现 / `top<=0` 可见）。两次赋值被合并进同一帧 → 只采到终值 `299`，相对基线（挂载时 `queueMicrotask` 采的 0，或首事件 `prev==null`）判为**下行** → `el.classList.add('sv-hidden')`。
- `src/web/dashboard/DashboardTabs.vue:66-69`：`sv-hidden` ⇒ `opacity:0; pointer-events:none`。
- 于是改前 `:50` `page.getByTestId('dashboard-tab-runtime').click()` 等不到「可接收事件」的页签，挂起至 30s 超时。快照停在「端口监控 [selected]」（首页签、未切走）与此一致。

### 1.3 主控处方（只加轮询）在本机不足以收口——受控 A/B 取证

把交付用例去掉两段帧等待、只保留 `expect.poll(scrollHeight-clientHeight>320)`（＝主控处方原样），独立跑 2 次（`artifacts/B04/evidence/m6-r3b-poll-only.txt`）：

```
===== POLL-ONLY RUN 1 / 2 =====   Test timeout of 30000ms exceeded.  1 failed  EXIT=1
===== POLL-ONLY RUN 2 / 2 =====   Test timeout of 30000ms exceeded.  1 failed  EXIT=1
```

轮询发生在两次赋值**之前**，消除「钳位」态，但改变不了其后 `300→299` 被 rAF 合并成单帧的事实 → 首个 click 仍挂起。故关闭本机失败态必须再补「逼出两帧方向采样」的同步（§二）。这解释了为何整改比处方多两段 `waitForFunction`。

### 1.4 产品侧确无缺陷（决定「只改测试、不两头都改」）

- 恢复侧：`src/web/dashboard/DashboardPage.vue:150-169` `restoreScroll` 已处理异步取数——`body.scrollTop=target` 后挂 `MutationObserver`（`childList/subtree` 变化即补赋，`scrollTop>=target` 即 `disconnect()`，`setTimeout(…,2000)` 兜底断开）。不存在「恢复被异步取数打回 0 且 2s 观察者失效」。
- 显隐侧：`scroll-visibility.js` 的方向采样对**真实用户逐帧滚动**正确（同文件 `275` 用例 `:103-110` 用 `400→200` 分帧滚动 + `waitForFunction` 稳定通过）。失败来自测试用两次 `evaluate` 合成的单帧非真实输入。
- 保存侧：`select()`→`saveScroll()` 读的是**当前** `scrollTop`，产品无「提前保存」缺陷；测试须保证赋值时已可滚动、且页签可点。
- 故按改法 3 判定：**不属于产品缺陷，不改 `DashboardPage.vue`**；只改测试一侧，满足「不得两头都改」。

---

## 二、改的文件:行（只改测试，断言一条未改）

唯一改动文件：`tests/e2e/dashboard/dashboard-shell.spec.js`，用例 `274`（现 `:43-84`）。

| 动作 | 文件:行（改后） | 内容 |
|---|---|---|
| 新增（主控处方） | `:49` | `await expect.poll(() => body.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(320);` —— 设置滚动前轮询等「真实可滚动」（余量 > 300 目标位），关闭钳位态 |
| 新增 | `:57-60` | `body.evaluate(scrollTop=300)` 后 `page.waitForFunction(tabs.classList.contains('sv-hidden'))` —— 确认「下行」已被独立采样 |
| 新增 | `:62-65` | `body.evaluate(scrollTop=299)` 后 `page.waitForFunction(!tabs.classList.contains('sv-hidden'))` —— 确认「上行」已被独立采样、页签重新可点 |
| 原样保留 | `:56` / `:61` | `el.scrollTop = 300;` / `el.scrollTop = 299;`（未改成更小魔数） |
| 原样保留 | `:73` / `:80` | `el.scrollTop -= 1;`（275 上滑让页签可点） |
| **断言逐条未改**（行号因新增行顺延） | 旧 `:55`→新 `:71` `expect(restored).toBeGreaterThan(0)`；旧 `:59`→新 `:75` `.toBe(0)`；旧 `:61`→新 `:77` `.toBeGreaterThan(0)`；旧 `:67`→新 `:83` `expect(runtimeTop).toBe(0)` | 语义、字面均未改 |
| 未改 | 产品源码 0 处 | 未新增/删除用例，未新增公开面，未改 `src/**` |

两段 `waitForFunction` 与同文件已通过的 `275` 用例（`:113`、`:121`）同款同步口径，非自造机制；`expect.poll` 的 `320` 即主控给定的条件，取自目标位 300 留余量，不是碰巧过关的魔数。

---

## 三、改前 5 次输出（隔离跑全失败，原样；全文 `artifacts/B04/m6-r3b-D-before.txt`）

命令（每次）：`npx.cmd playwright test tests/e2e/dashboard/dashboard-shell.spec.js -g "274" --reporter=line`

| RUN | 结果行 | EXIT |
|---|---|---|
| 1/5 | `Test timeout of 30000ms exceeded.` → `1 failed` | 1 |
| 2/5 | `Test timeout of 30000ms exceeded.` → `1 failed` | 1 |
| 3/5 | `Test timeout of 30000ms exceeded.` → `1 failed` | 1 |
| 4/5 | `Test timeout of 30000ms exceeded.` → `1 failed` | 1 |
| 5/5 | `Test timeout of 30000ms exceeded.` → `1 failed` | 1 |

5/5 全失败。原样输出（单次，逐字）：

```
Running 1 test using 1 worker
[1/1] [chromium] › tests\e2e\dashboard\dashboard-shell.spec.js:43:1 › 274 四内页各自滚动记忆：切走再回恢复原位，不跳页顶
  1) [chromium] › tests\e2e\dashboard\dashboard-shell.spec.js:43:1 › 274 四内页各自滚动记忆：切走再回恢复原位，不跳页顶 ───
    Test timeout of 30000ms exceeded.
    Error Context: test-results\…\error-context.md
  1 failed
EXIT=1
```

---

## 四、改后 10 次输出（连续 10 次隔离跑全通过，原样；全文 `artifacts/B04/m6-r3b-D-after.txt`）

命令（每次）：`npx.cmd playwright test tests/e2e/dashboard/dashboard-shell.spec.js -g "274" --reporter=line`

| RUN | 结果行 | EXIT | RUN | 结果行 | EXIT |
|---|---|---|---|---|---|
| 1/10 | `1 passed (2.7s)` | 0 | 6/10 | `1 passed (2.6s)` | 0 |
| 2/10 | `1 passed (2.6s)` | 0 | 7/10 | `1 passed (2.7s)` | 0 |
| 3/10 | `1 passed (2.7s)` | 0 | 8/10 | `1 passed (2.7s)` | 0 |
| 4/10 | `1 passed (2.6s)` | 0 | 9/10 | `1 passed (2.6s)` | 0 |
| 5/10 | `1 passed (2.6s)` | 0 | 10/10 | `1 passed (2.7s)` | 0 |

10/10 全通过（连续，无一次重跑补数）。红→绿：5 failed → 10 passed；单次耗时从 30s 超时降到 ~2.7s。

---

## 五、全量 e2e 与 gate（逐字全文 `artifacts/B04/evidence/m6-r3b-gate-*.txt`）

```
node --test                                              NODE_EXIT=0
  ℹ tests 882 / pass 881 / fail 0 / cancelled 0 / skipped 1 / todo 0   (m6-r3b-gate-node.txt)

npm.cmd run build                                        BUILD_EXIT=0
  ✓ 580 modules transformed.  ✓ built in 14.07s          (m6-r3b-gate-build.txt)

npx.cmd playwright test tests/e2e/dashboard/dashboard-shell.spec.js --reporter=line
  SHELL_EXIT=0   9 passed (6.1s)                          (m6-r3b-gate-shell.txt)
  （含 274 与既有 275/277 等 9 例全过）

npx.cmd playwright test --reporter=line                  E2E_EXIT=0
  232 passed (1.1m)                                      (m6-r3b-gate-e2e.txt)

体积（代码扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
  CODE_FILES=338  GT20000_CODE=0  MAX_CODE=19946B src/server/main.js   → count=0

四校验器（m6-r3b-gate-validators.txt，均 EXIT=0）
  node tools/verify-batch-plan.mjs      → PASS V1–V7
  node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
  node tools/verify-batch-table.mjs B04 → PASS BATCH-TABLE B04
  node tools/verify-readers.mjs         → PASS ZERO-READER keys=823
```

四项 gate 全绿、体积 `>20000 B` count=0；全量 e2e 232 passed 无 274 偶发失败复现。

---

## 六、结论与第 2—5 项逐条表态

**结论**：274 隔离跑不确定已定位为「测试未与异步取数、rAF 方向采样同步」的两种失败态（钳位→restored=0；单帧合并→页签隐藏→click 超时），均为测试侧、非产品缺陷。只改测试：`expect.poll` 等真实可滚动 + 两段帧等待逼出「下行/上行」独立采样；断言逐条保留，`scrollTop=300/299` 与 `-=1` 原样保留，未缩小魔数。红→绿 5 失败 → 10 连续通过；全量 gate 与 e2e 全绿；单文件体积 count=0。功能完整的可运行证据＝`m6-r3b-D-before.txt` / `-after.txt` / `evidence/m6-r3b-gate-*.txt` 与本报告 `文件:行`。

- **第 2 项 模块化**：只改一个 e2e 测试文件，未动 `src/**`；领域逻辑零改动、依赖单向不变；`GT20000_CODE=0`（338 文件，最大 `main.js` 19946B）。**不违反。**
- **第 3 项 禁止补丁套补丁**：无覆写/旁路/兼容层/后置迁移；失败态用「等待真实条件」从根因消除，不新增第二套滚动/显隐实现，产品侧 `restoreScroll`、`scroll-visibility` 仍是唯一权威实现。**不违反。**
- **第 4 项 禁止给不存在的东西加判定/校验**：新增的三段等待（`expect.poll` 可滚动、两帧 `waitForFunction`）都是对**已存在真实状态**的同步（内容高度、`sv-hidden` 类），不是给不存在的分支加判定；未新增公开面、未重复校验、无不可达分支、无「以后可能」回退。断言一条未增未改。**不违反。**
- **第 5 项 必须留下良好的修改空间**：同步逻辑集中在 274 用例开头三行等待，沿用同文件 275 用例既有 `waitForFunction` 口径与主控给定 `>320` 条件；同一事实（滚动是否生效、页签是否可点）不在多处重复表示；后续调滚动位置只动 `:56/:61` 两行，不牵连其余。**不违反。**

FIX: 1/1 已关闭
