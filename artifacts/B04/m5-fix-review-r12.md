# B04 M5 施工一审 r12（续同一审核会话，复核 R4-B01 整改）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：`FINAL: PASS/0`。**

- `R4-B01`（三处零消费者导出）**关闭**：三条 `export` 都已去掉，原用途仍在使用（读到的行见 §2）。
- 测试层导出全扫：**182 个测试文件 / 20 个导出文件 / 87 个导出符号 / 0 个无消费者**（相对整改前 90 个符号少 3，恰为本次去掉的三个）。
- 无越界改动：与 r8 快照逐文件比对，全仓 351 文件中只有 **7 个** 内容变化（4 个属 r8→r9 整改、3 个属本轮）。
- gate 全绿。

---

## 一、候选哈希（开工前／收工后，须相等）

```
开工前：FILES=351  TOTAL_BYTES=2537870  MANIFEST_SHA256=fe774207dd3b0c29d6251ba7a92052a9cafbe64258a3ea057d756eb5ffbbfd02
收工后：FILES=351  TOTAL_BYTES=2537870  MANIFEST_SHA256=fe774207dd3b0c29d6251ba7a92052a9cafbe64258a3ea057d756eb5ffbbfd02
```

- 脚本 `D:/tmp/r8-hastree.cjs`（每文件 sha256 前 16 hex + 右对齐字节 + 路径，路径字典序，`\n` 连接后取 sha256）。
- **与主控 gate 的差异已定位**：主控 `artifacts/B04/evidence/m5-r9-gate-main.txt:29` 写 `FILES=351 / TOTAL_BYTES=2537870 / MANIFEST_SHA256=ebb900f1…c7340`。**文件数与总字节完全相同**，只有摘要不同——两边脚本的序列化格式不同（我用 `hash16 + 右对齐 size + 路径`，主控格式未随证据落盘）。我用 112 种常见口径（2 种排序 × 14 种字段格式 × 尾换行/无 × LF/CRLF）试复现 `ebb900f1…`，均不匹配（`D:/tmp/r12-hashprobe.cjs` → `MATCHES=0`），故记作**口径差异，非内容差异**；内容差异改用 r8 快照逐文件比对来证（§4），不依赖摘要。
- **字节账**：r11 基线 2537908 → 本轮 2537870，差 **−38 B**，与三处删除逐字吻合：
  - `platform-env.js`：`import` 去掉 `, call`（6 B）＋删 `export { call };` 及其后空行（18 B）＝ −24；
  - `identity/_fixture.js`：`export ` −7；
  - `unit/crawl/_crawl-fixture.js`：`export ` −7；
  - 合计 −38。

---

## 二、必判 1 — 三条是否真关闭（且不是「删功能换静默」）

### 2.1 `grep -rn "export { call }\|export function tempDb\|export function crawlClock" tests`

```
tests/integration/attribution/_fixture.js:22:export function tempDb(t) {
```

**只剩这一处**，正是必判 1.1 要求保留的合法公开面：`tests/integration/attribution/source-preference.test.js:9` `import { tempDb, call } from './_fixture.js';`，并在 `:28`／`:67`／`:99` 三处真实调用 `tempDb(t)`。未要求也不应再删。

### 2.2 `grep -n "\bcall\b" tests/e2e/fixtures/platform-env.js`

```
（0 命中，grep 退出码 1）
```

文件现存 69 行，唯一导出是 `export async function startPlatformE2eEnv()`（`:27`）；消费者两处：`tests/e2e/platform-accounts.spec.js:5`、`tests/e2e/platform-connection.spec.js:6`。`call` 的 `import` 成员与 `export { call };` 整行都已删，文件内部本来就不用（整改前也是纯转发）。

### 2.3 去掉 `export` 后仍被原用途使用（读到的行）

| 文件 | 定义行（现状） | 真实使用行（原文） |
|---|---|---|
| `tests/integration/identity/_fixture.js` | `:9 function tempDb(t) {`（无 `export`） | `:20 export function identityFixture(t) {` → `:21 const db = tempDb(t);` → `:22 return { db, repo: createIdentityRepository(db) };` |
| `tests/unit/crawl/_crawl-fixture.js` | `:13 function crawlClock() {`（无 `export`） | `:19 export function setupCrawl(t, { isSelected = () => true, clock = crawlClock() } = {}) {` → `:24 const rounds = createRounds({ repository, clock, listVersions: createVersions(db).listByWork });`（`clock` 继续注入 rounds/scheduler/gates/queue） |
| `tests/e2e/fixtures/platform-env.js` | 无 `call` 定义（整条删除） | 无内部使用；文件内 `fakePixiv/fakeDanbooru/testLauncher` 仍在 `:31`／`:47` 使用 |

不是「删功能换静默」：两个被去 `export` 的函数仍在同文件被调用（`identityFixture` 是 8 个测试文件的入口，`setupCrawl` 是 10 个测试文件的入口），删掉的只是「对外可见」这一层；`call` 在 `platform-env.js` 内从来不是功能，只是转发。

### 2.4 无连带破坏

```
node --test（自跑）                    : tests 871 / pass 870 / fail 0 / skipped 1   （14.79s）
npx playwright test 两 spec（自跑）    : 21 passed (37.2s)
```

---

## 三、必判 2 — 测试层导出全面扫（防第 4 个）

### 3.1 方法与覆盖面

`D:/tmp/r12-exports2.cjs`：遍历 `tests/**/*.{js,mjs,cjs,jsx,ts,tsx}`（182 个文件），抽**模块级** `export function|async function|const|let|var|class|{…}`；再遍历全仓（含 `src/`、配置）解析静态 `import … from`（named / default / `* as ns` 且校验 `ns.sym` 使用）、字面量动态 `import('…')`，按相对路径解析到目标文件后逐符号配对。

覆盖面交叉核对：

```
grep -rn "^export" tests --include=*.js | wc -l   → 80 行
逐文件计数求和                                      → 80
导出符号数                                          → 87（多出的 7 个来自两条多名 `export { … }`：
                                                     m3-env.js:29 三名、m5-env.js:12 六名）
export * from / module.exports / require( / export default → 0 命中
tests 内动态 import → 0（仅 src/ 与 node: 内置模块）
```

**反例对照**（证明扫描器不是空转）：把 `tests/` 复制到 `D:/tmp/r12-negctl/`，加一个文件 `tests/unit/zz-negctl.js`，内含 `export function orphanExport()` 与 `export function alsoOrphan()`（后者在函数体内调本地 helper，防「同文件出现即算消费者」的误判）：

```
TEST_FILES=183 EXPORT_FILES=21 SYMBOLS=89 NO_CONSUMER=2
  ORPHAN tests/unit/zz-negctl.js:1 | orphanExport
  ORPHAN tests/unit/zz-negctl.js:3 | alsoOrphan
```

### 3.2 全表（87 行，逐符号）

| 文件:行 | 导出符号 | 外部消费者（文件:行） | 判 |
|---|---|---|---|
| `tests/e2e/dashboard/_port-payload.js:6` | `LONG_ERROR` | tests/e2e/dashboard/port-card-states.spec.js:5 | 合法 |
| `tests/e2e/dashboard/_port-payload.js:8` | `portView` | tests/e2e/dashboard/port-live.spec.js:6 | 合法 |
| `tests/e2e/dashboard/_port-payload.js:85` | `installPortRoutes` | tests/e2e/dashboard/port-card-states.spec.js:5 | 合法 |
| `tests/e2e/dashboard/_results-payload.js:24` | `makeDataset` | tests/e2e/dashboard/results-paging.spec.js:5 等 5 处 | 合法 |
| `tests/e2e/dashboard/_results-payload.js:92` | `installResultsRoutes` | tests/e2e/dashboard/results-artist-groups.spec.js:5 等 9 处 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:21` | `taskList` | tests/e2e/dashboard/task-scroll-edge.spec.js:8 等 2 处 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:136` | `taskDetail` | tests/e2e/dashboard/task-identity.spec.js:5 等 3 处 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:146` | `installTaskRoutes` | tests/e2e/dashboard/task-identity.spec.js:5 等 10 处 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `profileReply` | tests/e2e/account-buttons-interaction.spec.js:10 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `seedAccount` | tests/e2e/account-buttons-interaction.spec.js:10 等 2 处 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `call` | tests/e2e/fixtures/m5-env.js:10 等 5 处 | 合法 |
| `tests/e2e/fixtures/m3-env.js:40` | `startM3Env` | tests/e2e/account-buttons-interaction.spec.js:10 等 6 处 | 合法 |
| `tests/e2e/fixtures/m3-env.js:101` | `seedSevenStates` | tests/e2e/account-buttons-interaction.spec.js:10 等 2 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `test` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `expect` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `shot` | tests/e2e/artist-panel/panel-shell.spec.js:5 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `startM3Env` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `seedAccount` | tests/e2e/artist-panel/exception-filter.spec.js:7 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `call` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 5 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:15` | `seedArtist` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:40` | `openPanel` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:49` | `rowKey` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:52` | `callSelection` | tests/e2e/artist-panel/fast-scroll.spec.js:4 等 2 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:62` | `seamPanel` | tests/e2e/artist-panel/other-sources.spec.js:8 等 2 处 | 合法 |
| `tests/e2e/fixtures/m5-env.js:79` | `useDesktop` | tests/e2e/artist-panel/exception-filter.spec.js:7 等 6 处 | 合法 |
| `tests/e2e/fixtures/platform-env.js:27` | `startPlatformE2eEnv` | tests/e2e/platform-accounts.spec.js:5 等 2 处 | 合法 |
| `tests/e2e/fixtures/proof.js:14` | `expect` | tests/e2e/account-buttons-interaction.spec.js:9 等 34 处 | 合法 |
| `tests/e2e/fixtures/proof.js:21` | `shot` | tests/e2e/account-buttons-interaction.spec.js:9 等 5 处 | 合法 |
| `tests/e2e/fixtures/proof.js:30` | `test` | tests/e2e/account-buttons-interaction.spec.js:9 等 34 处 | 合法 |
| `tests/e2e/fixtures/workbench-seed.js:7` | `seedReviewWorkbench` | tests/e2e/review-workbench-decide.spec.js:9 等 3 处 | 合法 |
| `tests/integration/_listen.js:21` | `listenFree` | tests/e2e/fixtures/m3-env.js:26 等 17 处 | 合法 |
| `tests/integration/account-health/_fixture.js:23` | `fakePlatform` | tests/e2e/fixtures/m3-env.js:27 等 2 处 | 合法 |
| `tests/integration/account-health/_fixture.js:88` | `profileReply` | tests/e2e/fixtures/m3-env.js:27 等 3 处 | 合法 |
| `tests/integration/account-health/_fixture.js:98` | `m3Fixture` | tests/integration/account-health/actions.test.js:7 等 3 处 | 合法 |
| `tests/integration/account-health/_fixture.js:140` | `seedAccount` | tests/e2e/fixtures/m3-env.js:27 等 4 处 | 合法 |
| `tests/integration/account-health/_fixture.js:168` | `call` | tests/e2e/fixtures/m3-env.js:27 等 4 处 | 合法 |
| `tests/integration/attribution/_decide-helpers.js:6` | `receive` | tests/integration/attribution/decisions-confirm.test.js:9 等 4 处 | 合法 |
| `tests/integration/attribution/_decide-helpers.js:12` | `decide` | tests/integration/attribution/decisions-confirm.test.js:9 等 4 处 | 合法 |
| `tests/integration/attribution/_fixture.js:22` | `tempDb` | tests/integration/attribution/source-preference.test.js:9 | 合法 |
| `tests/integration/attribution/_fixture.js:38` | `attributionFixture` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 等 6 处 | 合法 |
| `tests/integration/attribution/_fixture.js:57` | `startServer` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 等 11 处 | 合法 |
| `tests/integration/attribution/_fixture.js:68` | `call` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 等 13 处 | 合法 |
| `tests/integration/attribution/_fixture.js:77` | `attributionServerFixture` | tests/integration/attribution/ai-gate.test.js:4 等 9 处 | 合法 |
| `tests/integration/crawl/_results-fixture.js:13` | `NOW` | tests/integration/crawl/results-routes.test.js:6 | 合法 |
| `tests/integration/crawl/_results-fixture.js:15` | `createResultsFixture` | tests/integration/crawl/results-routes.test.js:6 | 合法 |
| `tests/integration/crawl/_task-fixture.js:16` | `NOW` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 等 3 处 | 合法 |
| `tests/integration/crawl/_task-fixture.js:17` | `HOUR` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 等 2 处 | 合法 |
| `tests/integration/crawl/_task-fixture.js:25` | `snapshotSideEffects` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 | 合法 |
| `tests/integration/crawl/_task-fixture.js:33` | `createTaskFixture` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 等 4 处 | 合法 |
| `tests/integration/identity/_fixture.js:20` | `identityFixture` | tests/integration/identity/b03-r1-seq88.test.js:10 等 8 处 | 合法 |
| `tests/integration/identity/_fixture.js:26` | `seedBinding` | tests/integration/identity/conflicts.test.js:3 等 2 处 | 合法 |
| `tests/integration/identity/_fixture.js:31` | `bindingSnapshot` | tests/integration/identity/conflicts.test.js:3 | 合法 |
| `tests/integration/identity/_fixture.js:37` | `CONFLICT_EVIDENCE` | tests/integration/identity/b03-r1-seq88.test.js:10 等 2 处 | 合法 |
| `tests/integration/identity/_fixture.js:43` | `sameNameDifferentUidFixture` | tests/integration/identity/conflicts.test.js:3 | 合法 |
| `tests/integration/identity/_fixture.js:68` | `syntheticSameUidFixture` | tests/integration/identity/b03-r1-seq88.test.js:10 等 2 处 | 合法 |
| `tests/integration/identity/_fixture.js:93` | `syntheticDoubleKeyFixture` | tests/integration/identity/conflicts.test.js:3 | 合法 |
| `tests/integration/library/_fixture.js:20` | `manualScheduler` | tests/integration/library/renamer-core.test.js:7 等 4 处 | 合法 |
| `tests/integration/library/_fixture.js:37` | `libraryFixture` | tests/integration/library/path-config.test.js:6 等 11 处 | 合法 |
| `tests/integration/library/_fixture.js:74` | `startServer` | tests/integration/library/presence.test.js:6 等 2 处 | 合法 |
| `tests/integration/library/_fixture.js:82` | `call` | tests/integration/library/presence.test.js:6 等 2 处 | 合法 |
| `tests/integration/library/_fixture.js:91` | `makeFolder` | tests/integration/library/path-config.test.js:6 等 11 处 | 合法 |
| `tests/integration/library/_fixture.js:100` | `sha256` | tests/integration/library/removal.test.js:7 | 合法 |
| `tests/integration/library/_fixture.js:104` | `listTree` | tests/integration/library/path-config.test.js:6 等 10 处 | 合法 |
| `tests/integration/library/_fixture.js:117` | `A` | tests/integration/library/renamer-core.test.js:7 等 6 处 | 合法 |
| `tests/integration/library/_fixture.js:118` | `B` | tests/integration/library/renamer-core.test.js:7 等 5 处 | 合法 |
| `tests/integration/library/_fixture.js:119` | `C` | tests/integration/library/renamer-core.test.js:7 等 3 处 | 合法 |
| `tests/integration/library/_fixture.js:121` | `hashSet` | tests/integration/library/renamer-core.test.js:7 等 3 处 | 合法 |
| `tests/integration/platform/_fixture.js:19` | `fakePixiv` | tests/e2e/fixtures/platform-env.js:16 等 9 处 | 合法 |
| `tests/integration/platform/_fixture.js:114` | `fakeDanbooru` | tests/e2e/fixtures/platform-env.js:16 等 3 处 | 合法 |
| `tests/integration/platform/_fixture.js:173` | `testLauncher` | tests/e2e/fixtures/platform-env.js:16 等 5 处 | 合法 |
| `tests/integration/platform/_fixture.js:214` | `fakeMoebooru` | tests/integration/platform/adapters.test.js:6 等 3 处 | 合法 |
| `tests/integration/platform/_fixture.js:271` | `fakeProxyLine` | tests/integration/platform/network-health.test.js:7 | 合法 |
| `tests/integration/platform/_fixture.js:327` | `startPlatformEnv` | tests/integration/platform/accounts.test.js:5 等 2 处 | 合法 |
| `tests/integration/platform/_fixture.js:367` | `call` | tests/integration/platform/accounts.test.js:5 等 2 处 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:20` | `stubPool` | tests/integration/crawl/engine-egress.test.js:7 等 3 处 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:46` | `loginAndWait` | tests/integration/platform/refresh-verify.test.js:11 等 2 处 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:56` | `setup` | tests/integration/platform/refresh-verify.test.js:11 等 2 处 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:114` | `profileAllRequests` | tests/integration/platform/refresh-verify.test.js:11 等 2 处 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:19` | `setupCrawl` | tests/integration/crawl/engine-egress.test.js:5 等 10 处 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:34` | `createTestEngine` | tests/integration/crawl/engine-egress.test.js:5 等 7 处 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:55` | `yRecord` | tests/integration/crawl/engine-egress.test.js:5 等 4 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:6` | `fakeClock` | tests/unit/platform/port-pool-dispatch.test.js:7 等 3 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:15` | `FULL` | tests/unit/platform/port-pool-dispatch.test.js:7 等 4 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:26` | `qualifyAll` | tests/unit/platform/port-pool-eligibility.test.js:8 等 3 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:32` | `image` | tests/unit/platform/port-pool-dispatch.test.js:7 等 4 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:33` | `ajax` | tests/unit/platform/port-pool-eligibility.test.js:8 等 3 处 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:35` | `granted` | tests/unit/platform/port-pool-dispatch.test.js:7 等 4 处 | 合法 |

### 3.3 结论

`SYMBOLS=87 / NO_CONSUMER=0`。**R4-B01 之外没有第 4 个零消费者导出**，本轮无新增阻断。

交叉验证：整改前同一扫描应为 90 个符号（`platform-env.js` 的 `call`、`identity/_fixture.js` 的 `tempDb`、`_crawl-fixture.js` 的 `crawlClock` 各 1），现状 87 = 90 − 3，与本次三处删除一一对应。

---

## 四、必判 3 — 无越界改动

### 4.1 改动面（mtime）

```
find src tests -newermt "2026-11-14 16:20" -type f
16:25  tests/e2e/fixtures/platform-env.js
16:25  tests/integration/identity/_fixture.js
16:25  tests/unit/crawl/_crawl-fixture.js
```

- `src/` 自 15:56 起 **0 个文件**写入。
- `artifacts/B04/m5-seq-table.md` mtime 15:57:55、`m5-obligation-verdict-r8.md` 15:55:02——均为 r11 结束时的状态，本轮零改动。

### 4.2 逐文件比对 r8 快照（比 mtime 更硬）

`D:/tmp/b04-m5-candidate.txt`（13:17，351 文件逐文件 hash+size）对比当前树（`D:/tmp/r12-diffcand.cjs`）：

```
OLD=351 NEW=351
CHANGED src/web/dashboard/BatchKpiCards.vue 4936 -> 5030
CHANGED src/web/dashboard/ResultsPage.vue 15932 -> 16446
CHANGED tests/e2e/dashboard/results-kpi.spec.js 11442 -> 12966
CHANGED tests/e2e/dashboard/results-toasts.spec.js 12117 -> 13460
CHANGED tests/e2e/fixtures/platform-env.js 2722 -> 2698
CHANGED tests/integration/identity/_fixture.js 3916 -> 3909
CHANGED tests/unit/crawl/_crawl-fixture.js 2840 -> 2833
CHANGED_FILES=7
```

- 无 `ADDED`、无 `REMOVED`。
- 7 个里 4 个（`BatchKpiCards.vue`、`ResultsPage.vue`、两条 spec）是 **r8→r9 整改**（15:20，r9/r10/r11 已审）；3 个（三个夹具）是本轮。**没有第 8 个文件**。

### 4.3 本轮三处改动的实际 diff（`git diff`）

```diff
--- tests/e2e/fixtures/platform-env.js
-import { fakePixiv, fakeDanbooru, testLauncher, call } from '../../integration/platform/_fixture.js';
-
-export { call };
+import { fakePixiv, fakeDanbooru, testLauncher } from '../../integration/platform/_fixture.js';

--- tests/integration/identity/_fixture.js
-export function tempDb(t) {
+function tempDb(t) {

--- tests/unit/crawl/_crawl-fixture.js
-export function crawlClock() {
+function crawlClock() {
```

（注：`_crawl-fixture.js` 相对 HEAD 的 diff 还含 B04 M1 期的 `createVersions`／`listVersions` 注入，那不是本轮改动——HEAD 早于 B04；本轮改动面以 §4.2 的 r8 快照比对为准，见观察项 O-02。）

---

## 五、gate 汇总（自己跑，未引用主控数字）

```
node --test                                   : tests 871 / pass 870 / fail 0 / skipped 1   （14.79s）
node tools/verify-batch-plan.mjs              : PASS V1–V7
node tools/verify-schedule.mjs                : PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04         : 已实现 106 / 未实现 205 / 待依赖 4 / PASS BATCH-TABLE B04
node tools/verify-readers.mjs                 : PASS ZERO-READER keys=823
npx playwright test results-toasts + results-kpi --project=chromium --reporter=line : 21 passed (37.2s)
单文件 >20000 B（钩子扩展名，src+tests）      : GT20000_CODE_COUNT=0
```

---

## 六、观察项（非阻断）

- **O-01｜候选摘要口径不一致**：主控 `ebb900f1…`（`evidence/m5-r9-gate-main.txt:29`）与我算的 `fe774207…` 不同，但 `FILES=351`、`TOTAL_BYTES=2537870` 完全一致。我试了 112 种序列化口径均未复现主控摘要（`D:/tmp/r12-hashprobe.cjs`）。建议主控把生成脚本随证据落盘，后续轮次才可能逐字节对齐；本轮已改用「逐文件 hash+size 比对」代替摘要比对，结论不受影响。
- **O-02｜`git diff` 不等于本轮改动面**：HEAD 早于 B04，`_crawl-fixture.js` 的 diff 混入 M1 期的 `listVersions` 注入。核「本轮改了什么」请看 §4.2 的 r8 快照比对，不要看 `git diff`。
- **O-03｜`tests/integration/library/_fixture.js:117-119` 导出单字母常量 `A`／`B`／`C`**：有真实消费者（renamer 系列 6／5／3 处），合法；仅记可读性偏差，非阻断、非本轮范围。
- **O-04｜两处 `export { … }` 转发块**（`m3-env.js:29` 转发 `profileReply/seedAccount/call`、`m5-env.js:12` 转发 `test/expect/shot/startM3Env/seedAccount/call`）：每个被转发符号都有真实消费者，属便捷门面而非重复实现，合法。若日后要收窄测试公开面，应按消费者逐个核对再动。
- **O-05｜测试层导出仍无机器守卫**：`verify-readers.mjs` 只扫 `src/`，R4-B01 正是从这个盲区冒出来的。本轮的扫描器在 `D:/tmp/r12-exports2.cjs`（一次性）。是否把「tests 导出零消费者」纳入 `tools/` 常驻校验，属工具增强决策，请主控裁定（非阻断）。

---

## 七、结论

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | 成立 | 三条导出删除后原用途仍在（§2.3 读到的行）；`node --test` 871/870/0/1；两 spec 21 passed；`verify-batch-table B04` PASS |
| 2 模块化 | 成立 | 零 `src/` 改动；`GT20000_CODE_COUNT=0`；无新文件、无新层 |
| 3 禁止补丁套补丁 | 成立 | 三条都是「删掉多余的公开面」，没有加覆写/旁路/兼容层；`call` 是纯转发，删后无替代实现 |
| 4 禁止给不存在的东西加判定 | **本轮正是消除此类问题** | 87 个测试导出全部有真实消费者，0 个无调用方公开面 |
| 5 必须留下良好的修改空间 | 成立 | 三处各 1 行（`platform-env.js` 2 行）；`tempDb`／`crawlClock` 仍是同文件内的单一实现，改动局部 |

- `R4-B01`：**关闭**（三条真关闭，用途未破）。
- 新发现：**0**（87 个导出逐符号核过）。
- 越界改动：**0**（351 文件中 7 个变化，全部有归属）。
- 遗留阻断：**0**。

FINAL: PASS/0
