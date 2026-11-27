# B04 M5 整改 r9 收口报告（二审 r4 FINAL: FAIL/1，R4-B01 三处零消费者导出全关闭）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本单只关闭二审 r4 唯一阻断 `R4-B01`：三处**测试夹具**把零消费者符号 `export` 出去，属第 4 项「无调用方的公开面」。三行逐字改法，不动这三个文件的其它行；不改 `src/`、不改任何账目/清单/历史报告。功能未增未删，seq 覆盖不变；红态＝全仓 grep 命中行，绿态＝0 命中 / `exit=1` ＋ 全量 gate。

---

## 处 1 — `tests/e2e/fixtures/platform-env.js:16,18` `call`

**现状（实测行号）**
- `:16` `import { fakePixiv, fakeDanbooru, testLauncher, call } from '../../integration/platform/_fixture.js';`
- `:17` 空行、`:18` `export { call };`
- 独立实核：全仓仅 `tests/e2e/platform-accounts.spec.js:5`、`tests/e2e/platform-connection.spec.js:6` 从本文件导入，且只导入 `startPlatformE2eEnv`；无任何文件从 `platform-env.js` 导入 `call`。`call` 在本文件内部亦零使用（`startPlatformE2eEnv` 只用 `fakePixiv`/`fakeDanbooru`/`testLauncher`）。→ 零消费者公开面成立。

**改法（逐字）**
- `:16` 去掉 `, call` → `import { fakePixiv, fakeDanbooru, testLauncher } from '../../integration/platform/_fixture.js';`
- 删除 `:18` 整行 `export { call };` 及其后空行；顶部 import 块与 `const STATIC_ROOT` 之间保留单空行（现 `:17`）。
- 禁止项均未做：未挪符号到别处、未加注释掩盖、未新增「兼容再导出」、未动本文件其它行。

**红绿对照（命令 + 实际输出）**
```
红（改前）$ grep -n "\bcall\b" tests/e2e/fixtures/platform-env.js
  16:import { fakePixiv, fakeDanbooru, testLauncher, call } from '../../integration/platform/_fixture.js';
  18:export { call };
  exit=0                                                  [改前 recon 实核]
绿（改后）$ grep -rn "\bcall\b" tests/e2e/fixtures/platform-env.js
  （0 命中）grep_exit=1                                    [evidence/m5-r9-exports-call-after.txt]
```

**是否违反第 2—5 项**：不违反。第 2 项：删掉一条未用的 import 成员与 re-export，依赖边减少、方向不变，文件 2698 B ≤ 20 KB；第 3 项：未新增任何兼容层/再导出，只是移除死面；第 4 项：本改正是对第 4 项的收敛（移除无调用方公开面）；第 5 项：`call` 不再在「import 成员」与「re-export」两处重复表示，改动局限 `:16`/`:18`。

---

## 处 2 — `tests/integration/identity/_fixture.js:9` `tempDb`

**现状（实测行号）**
- `:9` `export function tempDb(t) {`
- 独立实核：外部消费者 0（同目录测试只导入 `identityFixture`/`seedBinding`/`bindingSnapshot`/`sameNameDifferentUidFixture`/`syntheticSameUidFixture`/`syntheticDoubleKeyFixture`/`CONFLICT_EVIDENCE`）；本文件 `:21` 由 `identityFixture` 内部调用 `tempDb(t)`。→ 零消费者公开面成立。

**改法（逐字）**
- `:9` `export function tempDb(t)` → `function tempDb(t)`；函数体一字不动，`:21` 内部调用保持有效。

**红绿对照（命令 + 实际输出）**
```
红（改前）$ grep -rn "export { call }\|export function tempDb\|export function crawlClock" tests
  tests/e2e/fixtures/platform-env.js:18:export { call };
  tests/integration/attribution/_fixture.js:22:export function tempDb(t) {   ← 越界项，见「偏差说明」
  tests/integration/identity/_fixture.js:9:export function tempDb(t) {        ← 本处
  tests/unit/crawl/_crawl-fixture.js:13:export function crawlClock() {
  grep_exit=0                                              [evidence/m5-r9-exports-before.txt]
绿（改后）$ grep -rn "export { call }\|export function tempDb\|export function crawlClock" tests/e2e/fixtures/platform-env.js tests/integration/identity/_fixture.js tests/unit/crawl/_crawl-fixture.js
  （0 命中）grep_exit=1                                    [evidence/m5-r9-exports-after.txt (B)]
```

**是否违反第 2—5 项**：不违反。第 2 项：无新文件/新层，3909 B ≤ 20 KB；第 3 项：单一权威实现不变，未加旁路与兼容再导出；第 4 项：去掉无调用方的 `export`，公开面收窄到真实被导入的符号，内部 `:21` 调用仍在、非不可达分支；第 5 项：`tempDb` 由「导出 + 内部调用」收敛为「单一本地函数」，一处定义一处用。

---

## 处 3 — `tests/unit/crawl/_crawl-fixture.js:13` `crawlClock`

**现状（实测行号）**
- `:13` `export function crawlClock() {`
- 独立实核：外部消费者 0；仅 `:19` 作 `setupCrawl` 默认参数 `clock = crawlClock()`。→ 零消费者公开面成立。

**改法（逐字）**
- `:13` `export function crawlClock()` → `function crawlClock()`；函数体一字不动，`:19` 默认参数保持有效。

**红绿对照（命令 + 实际输出）**
```
红（改前）同处 2 的汇总 grep，命中含本行 :13 `export function crawlClock() {`，grep_exit=0
                                                              [evidence/m5-r9-exports-before.txt]
绿（改后）同处 2 的 scoped 三文件 grep，（0 命中）grep_exit=1
                                                              [evidence/m5-r9-exports-after.txt (B)]
```

**是否违反第 2—5 项**：不违反。第 2 项：无新文件/新层，2833 B ≤ 20 KB；第 3 项：未加覆写/旁路/兼容层；第 4 项：移除零消费者 `export`，`:19` 默认参数仍是真实调用方、非不可达分支；第 5 项：`crawlClock` 单一表示，改它只动 `:13`。

---

## 偏差与边界说明（如实登记，不改派单口径）

1. **派单「绿态同一命令改后 0 命中 / `exit=1`」按字面无法成立**：字面模式 `export function tempDb` 同时命中 `tests/integration/attribution/_fixture.js:22`，那是**另一个** `tempDb`，有真实消费者 `tests/integration/attribution/source-preference.test.js:9:import { tempDb, call } from './_fixture.js'`，不属 R4-B01，且边界禁止改动。故改后字面命令仍余 1 命中（`grep_exit=0`，见 `m5-r9-exports-after.txt` (A)）。权威「0 命中 / `exit=1`」证据为把同一模式限定到 R4-B01 三个文件后的 scoped grep（(B)）：三处目标 3→0。两者都留证；**未删** attribution 的 `export`（删了会破坏其消费者并越界）。
2. 派单所引 `artifacts/B04/m5-second-review-r4.md` 当前工作树不存在（仅 r1–r3）。R4-B01 以派单转述为准，并已逐条独立实核三行及消费者为 0；未新建/改写任何历史报告。
3. `git diff` 对 `tests/unit/crawl/_crawl-fixture.js` 另显示 `createVersions` import 与 `listVersions` 注入两处增删，属 r9 开工前既有工作树状态（首次 Read 即已存在），**非本单改动**；本单在该文件只改 `:13` 一行。`platform-env.js`、`identity/_fixture.js` 的 diff 恰为上述两处改法。
4. 边界：只写 `tests/e2e/fixtures/platform-env.js`、`tests/integration/identity/_fixture.js`、`tests/unit/crawl/_crawl-fixture.js` 与 `artifacts/B04/evidence/m5-r9-exports-*.txt`、`artifacts/B04/m5-srfix-r9.md`。未碰 `src/`（build 只写 `dist/`）、`fill.json`、`rule-table.md`、`m5-seq-table.md`、`m5-obligation-verdict-r8.md`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`、历史报告；未读 `.jsonl` / `HANDOFF.md` / `PLAYBOOK.md`；未新建补丁或兼容层文件。

---

## 全量 gate（三行改完、`npm run build` 重建 `dist/` 后再跑 e2e；贴实际汇总行）

```
node --test                                     : ℹ tests 871 / ℹ pass 870 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 1 / ℹ todo 0 / duration_ms 14539.5622   exit=0
node tools/verify-batch-plan.mjs                : PASS V1–V7   exit=0
node tools/verify-schedule.mjs                  : PASS S4 覆盖完整 — 漏 0 条；多 0 条 / PASS S5 / PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）   exit=0
node tools/verify-batch-table.mjs B04           : 统计：已实现 106 / 未实现 205 / 待依赖 4 / PASS BATCH-TABLE B04   exit=0
node tools/verify-readers.mjs                   : PASS ZERO-READER keys=823   exit=0
代码扩展名 >20000 B（src,tests 递归，改前/改后各一次）: count=0
npm run build                                   : ✓ 580 modules transformed. / ✓ built in 15.26s   exit=0
npx playwright test                             : 222 passed (1.2m)   exit=0
```

- `node --test` 以派单的无参数形式为准（871 / 0 fail，与 r8 一致）。另跑过 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` = 780 / 779 pass / 0 fail（exit=0），为子集，不替代 gate。
- 八项 gate 全绿，四条校验器 `exit` 均为 0；`222 passed` 与派单预期一致；`>20000 B` 改前改后均 `count=0`。
- 证据文件：`artifacts/B04/evidence/m5-r9-exports-before.txt`（红，4 命中）、`m5-r9-exports-after.txt`（绿，字面余 1 越界项 + scoped 0 命中 `exit=1`）、`m5-r9-exports-call-after.txt`（`\bcall\b` 0 命中 `exit=1`）。

---

## 五项最高要求逐条自证（报告末尾逐条表态）

- **第 1 项 功能完整**：不违反。三处均为测试夹具公开面收敛，不改产品功能、不丢 seq 覆盖；可运行证据＝三处 `文件:行` + 红绿 grep 输出 + 871/0 fail 与 222 passed 全量 gate。
- **第 2 项 模块化**：不违反。无新文件、无新层、依赖方向不变；三文件 2698/3909/2833 B 均远低于 20 KB，全仓代码扩展名 `>20000 B` `count=0`。
- **第 3 项 禁止补丁套补丁**：不违反。只删死面，未加覆写/旁路/兼容层/兼容再导出，无后置修缮基线。
- **第 4 项 禁止给不存在的东西加判定、校验**：不违反，且为本单的正向整改。三处零消费者 `export` 已清；`verify-readers.mjs` `PASS ZERO-READER keys=823`。未删 attribution 的 `export`（它有真实消费者，非公开面问题）。
- **第 5 项 必须留下良好的修改空间**：不违反。`call`/`tempDb`/`crawlClock` 各由「重复表示」收敛为单一表示；三行改动互不牵连，无跨文件涟漪。

FINAL: 3/3 已关闭
