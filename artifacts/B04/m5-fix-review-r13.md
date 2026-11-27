# B04 M5 施工一审 r13（续同一审核会话，复核 R5-B01 整改）

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：`FINAL: PASS/0`。**

- `R5-B01` **关闭**：`m5-env.js` 对 `seedAccount` 的转导已删净，spec 的悬挂导入同步删净；上游 `m3-env.js` 的权威导出与 `:103` 真实消费未动；`seedArtist` 仍经 `call` 真实写账号，spec 主体未削弱（§2）。
- 测试层导出**换法重扫**：AST 法（排除 ImportDeclaration 子树）得 **182 文件 / 20 导出文件 / 86 符号 / 0 无消费者**；负控把 `seedAccount` 放回即报 `87 / 1` 并逐字指向 R5-B01 那条链，与主控整改前数字吻合——新法能抓到这一类，r12 的旧法抓不到（§3）。
- 无越界：候选 351 文件逐字节未变（开工/收工摘要相同），两个测试文件 `git diff` 恰为 3 增 3 删（§4）。
- gate 全绿（§5）。

---

## 一、候选哈希（开工前／收工后，必须相等）

```
开工前：FILES=351  TOTAL_BYTES=2537831  MANIFEST_SHA256=3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6
收工后：FILES=351  TOTAL_BYTES=2537831  MANIFEST_SHA256=3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6
```

- 脚本 `D:/tmp/r8-hastree.cjs`，范围 `src/` + `tests/`（`const roots = ['src','tests']`），每文件 `sha256[:16] + 右对齐字节 + 路径`，路径字典序，`\n` 连接后取 sha256。
- **与主控一致**：`artifacts/B04/evidence/m5-r10-gate-main.txt:58-59` 为 `FILES=351 BYTES=2537831` / `MANIFEST=3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6`，逐字相同。r12 那次两边摘要不同（我 `fe774207…`／主控 `ebb900f1…`），112 种序列化口径均未复现（`D:/tmp/r12-hashprobe.cjs` → `MATCHES=0`）；本轮相同，说明主控口径即本脚本口径，r12 的差异属当时证据文件另用了一种格式，不影响内容判定。
- **字节账**：r12 收工 `2537870` → 本轮 `2537831`，差 **−39 B**，与三处删除逐字吻合：三行各删 `, seedAccount`（逗号 1 + 空格 1 + 符号 11 = **13 B**），13 × 3 = 39。

---

## 二、必判 1 — R5-B01 四条逐条

### 2.1 命令 A：两个文件零命中（转导链已断）

```
$ grep -n "seedAccount" tests/e2e/fixtures/m5-env.js tests/e2e/artist-panel/exception-filter.spec.js
（无任何输出）
EXIT=1
```

`exit=1` 一并记下：`m5-env.js` 与 spec 内已无 `seedAccount` 字样，`m3-env → m5-env:10 → m5-env:12 → spec:7` 这条链整条消失，不是「留着公开面但换了个名字」。

### 2.2 命令 B：上游 `m3-env.js` 未误删

```
$ grep -n "seedAccount" tests/e2e/fixtures/m3-env.js
27:import { fakePlatform, profileReply, seedAccount, call } from '../../integration/account-health/_fixture.js';
29:export { profileReply, seedAccount, call };
81:    api: baseUrl, // seedAccount/call 消费的 api 基址（与集成夹具同形）
103:  const label = (uid, text) => seedAccount(env, { accountUid: `uid-${uid}`, displayName: text });
```

- `:27` 上游导入、`:29` 上游导出、`:103` 上游真实消费**三处都在**（`:81` 是注释，措辞仍成立，见 O-13-05）。
- 删掉的只是 `m5-env.js` 那一层零消费者转导，`seedAccount` 的权威表示仍唯一留在 `m3-env.js`（实现体在 `tests/integration/account-health/_fixture.js:140`）。符合第 3 项「同一业务规则只有一个权威实现」与第 5 项「同一事实不多处重复表示」。

### 2.3 `seedArtist` 未被误伤（读到的行）

`tests/e2e/fixtures/m5-env.js:9-12`：

```js
9  import { test, expect, shot } from './proof.js';
10 import { startM3Env, call } from './m3-env.js';
11
12 export { test, expect, shot, startM3Env, call };
```

`tests/e2e/fixtures/m5-env.js:15-36`（节选）：

```js
15 export async function seedArtist(env, { name, accounts = [] }) {
16   const artistId = env.identityRepo.createArtist({ status: 'confirmed' });
18   env.identityRepo.setCurrentName(artistId, name, 'manual');
19   const created = [];
20   for (const account of accounts) {
21     const r = await call(env.baseUrl, '/api/accounts', {
22       method: 'POST',
23       body: {
24         artistId,
25         platform: account.platform,
26         accountUid: account.accountUid,
27         displayName: account.displayName ?? name,
28       },
29     });
30     if (r.status !== 200) throw new Error(`seed account failed: ${r.status} ${JSON.stringify(r.body)}`);
33     const row = r.body.account;
34     created.push({ id: row.id, platform: row.platform, accountUid: row.account_uid, displayName: row.display_name });
35   }
36   return { artistId, accounts: created };
37 }
```

判：`seedArtist` 仍经**真实写端点** `POST /api/accounts` 建档（`:21-29`），非 200 即抛（`:30`），返回收敛后的账号（`:34/:36`）——删的是 `seedAccount`，不是账号写入能力。`call` 仍在 `:10` 导入、`:12` 转导出；`m5-env.js:53` `callSelection` 内部仍调 `call(env.baseUrl, '/api/artists/${artistId}/selection', …)`，`call` 在 `m5-env` 内有真实内部消费者，故保留 `call` 正确。

### 2.4 spec 未削弱

`tests/e2e/artist-panel/exception-filter.spec.js:7`：

```js
7 import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call } from '../fixtures/m5-env.js';
```

8 个符号全部有真实读取（读到的行）：

| 符号 | 读取处 |
|---|---|
| `test` | `:28 test.beforeAll`、`:53 test.afterAll`、`:57/:81/:114/:125/:167 test(` |
| `expect` | `:62`、`:67`、`:69`、`:70` 等 |
| `startM3Env` | `:29 env = await startM3Env();` |
| `seedArtist` | `:30`、`:42`、`:49` |
| `openPanel` | `:60 await openPanel(page, env);` |
| `rowKey` | `:70 page.getByTestId(\`artist-row-${rowKey(ids.fault.artistId)}\`)` |
| `useDesktop` | `:58 await useDesktop(page);` |
| `call` | `:17`、`:20`、`:36`、`:43`、`:50`、`:63` |

`git diff` 该文件只有 1 行（`:7` 的 import 去掉 `, seedAccount`），`let env; let ids = {};`、`seedFaultWithItem`、`beforeAll`、五个 `test(` 主体全部未动。

定向实跑（本轮自跑）：

```
$ npx.cmd playwright test tests/e2e/artist-panel/exception-filter.spec.js --reporter=line
Running 5 tests using 1 worker
[1/5] … :57:1 143/187 异常筛选只列真实待办画师…
[2/5] … :81:1 185/189 与名称搜索互斥…
[3/5] … :114:1 193 反例：筛选内更新不出现「新增 N 位画师」类提示…
[4/5] … :125:1 186/194 待办集合未归零时：自动定位下一位相邻画师…
[5/5] … :167:1 192/196 集合真实归零：自动退出筛选并在结果区顶部给一条 3 秒说明…
  5 passed (10.9s)
```

判：删除的是悬挂导入，不是断言；5 例全过，覆盖 seq 143/185/187/189/192/193/194/196 的可运行证据未丢。

---

## 三、必判 2 — 测试层导出重扫（换 AST 法）

### 3.1 为什么必须换法

r12 用正则 `\bS\b` 在消费者文件里数出现次数，再「−1」减掉 import 语句自身那一处。`import { seedAccount }` 的 ImportSpecifier 里 `imported` 与 `local` 是**两个同名 Identifier**，正则看得到 2 处；只减 1 就剩 1，于是「零读取」被算成「1 次使用」。这就是 r12 报 `87 / 0`、而 `seedAccount` 当时明明还在的原因——不是数据错，是扣法对不上 AST 的形状。

### 3.2 本轮算法（`D:/tmp/r13-exports-ast.cjs`，`@babel/parser` 7.29.12）

对模块 M 的每个导出符号 S：

1. `consumers` = 所有存在 ImportDeclaration 且解析后指向 M 的文件；
2. `local` = 该 specifier 的本地名（允许 `import { a as b }`）；
3. `uses` = 该文件 AST 中 `Identifier.name === local` 的计数，**排除落在任意 ImportDeclaration 子树内的计数**（先 `WeakSet` 收集全部 ImportDeclaration 子树节点，再遍历计数）；
4. 命名空间用法 `ns.S` 经 MemberExpression 另行计入；
5. 纯 `export { S }` 转导出按 `ExportSpecifier` 节点去重（两个同名 Identifier 只算 1 次），并单列「仅转导出」，不计入真实读取；
6. `Σ max(0, uses) === 0` → 无消费者 → 阻断。

遍历时跳过 `loc/start/end/range/comments/extra/tokens` 元数据键，避免把源码位置里的同名字符串算进去。

### 3.3 负控（证明新法抓得到 R5-B01 这一类）

把 `seedAccount` 原样放回 `m5-env.js:10/:12` 与 spec `:7`（副本 `D:/tmp/r13-negctl`），同脚本重跑：

```
$ node D:/tmp/r13-exports-ast.cjs D:/tmp/r13-negctl
TEST_FILES=182 EXPORT_FILES=20 SYMBOLS=87 NO_CONSUMER=1
  ORPHAN tests/e2e/fixtures/m5-env.js:12 | seedAccount | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=0
```

`87 / 1` 与主控整改前数字（`artifacts/B04/m5-srfix-r10.md:18`：「182 文件 / 20 个有导出文件 / 87 个导出符号……唯一的零消费者符号」）逐项吻合，`ORPHAN` 行也逐字指向 R5-B01 那条链。→ 新法对这类缺陷不盲；r12 的旧法在同一份树上会报 `0`。

### 3.4 实数（当前候选树）

```
$ node D:/tmp/r13-exports-ast.cjs
TEST_FILES=182 EXPORT_FILES=20 SYMBOLS=86 NO_CONSUMER=0
---PASS-THROUGH(仅转导出，非真实读取)---
  tests/e2e/fixtures/m3-env.js:40 | startM3Env | tests/e2e/fixtures/m5-env.js:10 uses=2(全为转导出)
  tests/e2e/fixtures/proof.js:21 | shot | tests/e2e/fixtures/m5-env.js:9 uses=2(全为转导出)
  tests/e2e/fixtures/proof.js:30 | test | tests/e2e/fixtures/m5-env.js:9 uses=2(全为转导出)
  tests/integration/account-health/_fixture.js:88 | profileReply | tests/e2e/fixtures/m3-env.js:27 uses=2(全为转导出)
TABLE_WRITTEN rows=86
```

- **`SYMBOLS=86` / `NO_CONSUMER=0`**（独立复算，未引用主控的 87）。
- `86 = 87 − 1`，差的正是本轮删掉的 `seedAccount`；与负控 `87 / 1` 互为对照，两数自洽。

### 3.5 全表（86 行；`消费者` 列为空即记「无」，本轮无此行）

| 文件:行 | 导出符号 | 消费者（文件:行 uses） | Σ uses | 判 |
|---|---|---|---|---|
| `tests/e2e/dashboard/_port-payload.js:6` | `LONG_ERROR` | tests/e2e/dashboard/port-card-states.spec.js:5 uses=2 | 2 | 合法 |
| `tests/e2e/dashboard/_port-payload.js:8` | `portView` | tests/e2e/dashboard/port-live.spec.js:6 uses=1 | 1 | 合法 |
| `tests/e2e/dashboard/_port-payload.js:85` | `installPortRoutes` | tests/e2e/dashboard/port-card-states.spec.js:5 uses=1 | 1 | 合法 |
| `tests/e2e/dashboard/_results-payload.js:24` | `makeDataset` | tests/e2e/dashboard/results-paging.spec.js:5 uses=1<br>tests/e2e/dashboard/results-search.spec.js:6 uses=5<br>tests/e2e/dashboard/results-session.spec.js:4 uses=2<br>tests/e2e/dashboard/results-toast-region.spec.js:4 uses=2<br>tests/e2e/dashboard/results-toasts.spec.js:5 uses=6 | 16 | 合法 |
| `tests/e2e/dashboard/_results-payload.js:92` | `installResultsRoutes` | tests/e2e/dashboard/results-artist-groups.spec.js:5 uses=1<br>tests/e2e/dashboard/results-kpi.spec.js:4 uses=1<br>tests/e2e/dashboard/results-paging.spec.js:5 uses=1<br>…（共 9 处） | 11 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:21` | `taskList` | tests/e2e/dashboard/task-scroll-edge.spec.js:8 uses=1<br>tests/e2e/dashboard/task-scroll.spec.js:5 uses=1 | 2 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:136` | `taskDetail` | tests/e2e/dashboard/task-identity.spec.js:5 uses=2<br>tests/e2e/dashboard/task-main-source-inherit.spec.js:5 uses=1<br>tests/e2e/dashboard/task-page.spec.js:6 uses=1 | 4 | 合法 |
| `tests/e2e/dashboard/_task-payload.js:146` | `installTaskRoutes` | tests/e2e/dashboard/task-identity.spec.js:5 uses=1<br>tests/e2e/dashboard/task-last-round.spec.js:5 uses=1<br>tests/e2e/dashboard/task-main-source-inherit.spec.js:5 uses=1<br>…（共 10 处） | 12 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `profileReply` | tests/e2e/account-buttons-interaction.spec.js:10 uses=1 | 1 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `seedAccount` | tests/e2e/account-buttons-interaction.spec.js:10 uses=6 | 6 | 合法 |
| `tests/e2e/fixtures/m3-env.js:29` | `call` | tests/e2e/fixtures/m5-env.js:10 uses=4<br>tests/e2e/fixtures/workbench-seed.js:4 uses=4<br>tests/e2e/review-workbench-decide.spec.js:8 uses=7<br>tests/e2e/review-workbench-failure.spec.js:8 uses=5<br>tests/e2e/review-workbench-list.spec.js:8 uses=3 | 23 | 合法 |
| `tests/e2e/fixtures/m3-env.js:40` | `startM3Env` | tests/e2e/account-buttons-interaction.spec.js:10 uses=1<br>tests/e2e/account-buttons-visual.spec.js:10 uses=1<br>tests/e2e/fixtures/m5-env.js:10 uses=2（仅转导出）<br>tests/e2e/review-workbench-decide.spec.js:8 uses=1<br>tests/e2e/review-workbench-failure.spec.js:8 uses=1<br>tests/e2e/review-workbench-list.spec.js:8 uses=1 | 7 | 合法 |
| `tests/e2e/fixtures/m3-env.js:101` | `seedSevenStates` | tests/e2e/account-buttons-interaction.spec.js:10 uses=1<br>tests/e2e/account-buttons-visual.spec.js:10 uses=1 | 2 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `test` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=7<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=7<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=9<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=12<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=10<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=7 | 52 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `expect` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=45<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=35<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=59<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=61<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=54<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=56 | 310 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `shot` | tests/e2e/artist-panel/panel-shell.spec.js:5 uses=1 | 1 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `startM3Env` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=3<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=2<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=1<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=2<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=1<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=1 | 10 | 合法 |
| `tests/e2e/fixtures/m5-env.js:12` | `call` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=10<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=1<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=2<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=1<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=0 | 14 | 合法 |
| `tests/e2e/fixtures/m5-env.js:15` | `seedArtist` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=7<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=3<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=5<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=3<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=8<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=3 | 29 | 合法 |
| `tests/e2e/fixtures/m5-env.js:40` | `openPanel` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=6<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=2<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=7<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=13<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=8<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=5 | 41 | 合法 |
| `tests/e2e/fixtures/m5-env.js:49` | `rowKey` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=13<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=2<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=19<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=15<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=14<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=6 | 69 | 合法 |
| `tests/e2e/fixtures/m5-env.js:52` | `callSelection` | tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=1<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=2 | 3 | 合法 |
| `tests/e2e/fixtures/m5-env.js:62` | `seamPanel` | tests/e2e/artist-panel/other-sources.spec.js:8 uses=7<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=5 | 12 | 合法 |
| `tests/e2e/fixtures/m5-env.js:79` | `useDesktop` | tests/e2e/artist-panel/exception-filter.spec.js:7 uses=5<br>tests/e2e/artist-panel/fast-scroll.spec.js:4 uses=2<br>tests/e2e/artist-panel/other-sources.spec.js:8 uses=7<br>tests/e2e/artist-panel/panel-shell.spec.js:5 uses=10<br>tests/e2e/artist-panel/row-state.spec.js:7 uses=8<br>tests/e2e/artist-panel/source-manager.spec.js:8 uses=5 | 37 | 合法 |
| `tests/e2e/fixtures/platform-env.js:27` | `startPlatformE2eEnv` | tests/e2e/platform-accounts.spec.js:5 uses=1<br>tests/e2e/platform-connection.spec.js:6 uses=1 | 2 | 合法 |
| `tests/e2e/fixtures/proof.js:14` | `expect` | tests/e2e/account-buttons-interaction.spec.js:9 uses=52<br>tests/e2e/account-buttons-visual.spec.js:9 uses=77<br>tests/e2e/dashboard/dashboard-shell.spec.js:5 uses=37<br>…（共 34 处） | 1124 | 合法 |
| `tests/e2e/fixtures/proof.js:21` | `shot` | tests/e2e/account-buttons-interaction.spec.js:9 uses=6<br>tests/e2e/fixtures/m5-env.js:9 uses=2（仅转导出）<br>tests/e2e/review-workbench-decide.spec.js:7 uses=5<br>tests/e2e/review-workbench-failure.spec.js:7 uses=5<br>tests/e2e/review-workbench-list.spec.js:7 uses=7 | 25 | 合法 |
| `tests/e2e/fixtures/proof.js:30` | `test` | tests/e2e/account-buttons-interaction.spec.js:9 uses=11<br>tests/e2e/account-buttons-visual.spec.js:9 uses=13<br>tests/e2e/dashboard/dashboard-shell.spec.js:5 uses=7<br>…（共 34 处） | 214 | 合法 |
| `tests/e2e/fixtures/workbench-seed.js:7` | `seedReviewWorkbench` | tests/e2e/review-workbench-decide.spec.js:9 uses=1<br>tests/e2e/review-workbench-failure.spec.js:9 uses=1<br>tests/e2e/review-workbench-list.spec.js:9 uses=1 | 3 | 合法 |
| `tests/integration/_listen.js:21` | `listenFree` | tests/e2e/fixtures/m3-env.js:26 uses=1<br>tests/e2e/fixtures/platform-env.js:15 uses=1<br>tests/integration/account-health/_fixture.js:17 uses=2<br>…（共 17 处） | 22 | 合法 |
| `tests/integration/account-health/_fixture.js:23` | `fakePlatform` | tests/e2e/fixtures/m3-env.js:27 uses=1<br>tests/integration/account-health/runner-core.test.js:8 uses=1 | 2 | 合法 |
| `tests/integration/account-health/_fixture.js:88` | `profileReply` | tests/e2e/fixtures/m3-env.js:27 uses=2（仅转导出）<br>tests/integration/account-health/actions.test.js:7 uses=1<br>tests/integration/account-health/runner-core.test.js:8 uses=7 | 10 | 合法 |
| `tests/integration/account-health/_fixture.js:98` | `m3Fixture` | tests/integration/account-health/actions.test.js:7 uses=13<br>tests/integration/account-health/runner-core.test.js:8 uses=14<br>tests/integration/account-health/runner-evidence.test.js:8 uses=7 | 34 | 合法 |
| `tests/integration/account-health/_fixture.js:140` | `seedAccount` | tests/e2e/fixtures/m3-env.js:27 uses=3<br>tests/integration/account-health/actions.test.js:7 uses=13<br>tests/integration/account-health/runner-core.test.js:8 uses=14<br>tests/integration/account-health/runner-evidence.test.js:8 uses=8 | 38 | 合法 |
| `tests/integration/account-health/_fixture.js:168` | `call` | tests/e2e/fixtures/m3-env.js:27 uses=3<br>tests/integration/account-health/actions.test.js:7 uses=22<br>tests/integration/account-health/runner-core.test.js:8 uses=4<br>tests/integration/account-health/runner-evidence.test.js:8 uses=1 | 30 | 合法 |
| `tests/integration/attribution/_decide-helpers.js:6` | `receive` | tests/integration/attribution/decisions-confirm.test.js:9 uses=8<br>tests/integration/attribution/decisions-correct.test.js:9 uses=6<br>tests/integration/attribution/decisions-gate.test.js:9 uses=6<br>tests/integration/attribution/decisions-undo.test.js:9 uses=4 | 24 | 合法 |
| `tests/integration/attribution/_decide-helpers.js:12` | `decide` | tests/integration/attribution/decisions-confirm.test.js:9 uses=10<br>tests/integration/attribution/decisions-correct.test.js:9 uses=12<br>tests/integration/attribution/decisions-gate.test.js:9 uses=11<br>tests/integration/attribution/decisions-undo.test.js:9 uses=6 | 39 | 合法 |
| `tests/integration/attribution/_fixture.js:22` | `tempDb` | tests/integration/attribution/source-preference.test.js:9 uses=3 | 3 | 合法 |
| `tests/integration/attribution/_fixture.js:38` | `attributionFixture` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 uses=1<br>tests/integration/attribution/repair-flow.test.js:8 uses=1<br>tests/unit/attribution/ai-proposals.test.js:5 uses=4<br>tests/unit/attribution/ownership.test.js:5 uses=7<br>tests/unit/attribution/review.test.js:5 uses=8<br>tests/unit/identity/societies.test.js:4 uses=6 | 27 | 合法 |
| `tests/integration/attribution/_fixture.js:57` | `startServer` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 uses=1<br>tests/integration/attribution/ai-gate.test.js:4 uses=2<br>tests/integration/attribution/decisions-confirm.test.js:7 uses=8<br>…（共 11 处） | 47 | 合法 |
| `tests/integration/attribution/_fixture.js:68` | `call` | tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js:12 uses=5<br>tests/integration/attribution/ai-gate.test.js:4 uses=15<br>tests/integration/attribution/decisions-confirm.test.js:7 uses=5<br>…（共 13 处） | 117 | 合法 |
| `tests/integration/attribution/_fixture.js:77` | `attributionServerFixture` | tests/integration/attribution/ai-gate.test.js:4 uses=2<br>tests/integration/attribution/decisions-confirm.test.js:7 uses=8<br>tests/integration/attribution/decisions-correct.test.js:7 uses=4<br>…（共 9 处） | 42 | 合法 |
| `tests/integration/crawl/_results-fixture.js:13` | `NOW` | tests/integration/crawl/results-routes.test.js:6 uses=2 | 2 | 合法 |
| `tests/integration/crawl/_results-fixture.js:15` | `createResultsFixture` | tests/integration/crawl/results-routes.test.js:6 uses=7 | 7 | 合法 |
| `tests/integration/crawl/_task-fixture.js:16` | `NOW` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 uses=5<br>tests/integration/crawl/task-routes-round.test.js:6 uses=13<br>tests/integration/crawl/task-routes.test.js:13 uses=28 | 46 | 合法 |
| `tests/integration/crawl/_task-fixture.js:17` | `HOUR` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 uses=0<br>tests/integration/crawl/task-routes.test.js:13 uses=11 | 11 | 合法 |
| `tests/integration/crawl/_task-fixture.js:25` | `snapshotSideEffects` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 uses=8 | 8 | 合法 |
| `tests/integration/crawl/_task-fixture.js:33` | `createTaskFixture` | tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7 uses=1<br>tests/integration/crawl/task-other-sources.test.js:6 uses=4<br>tests/integration/crawl/task-routes-round.test.js:6 uses=5<br>tests/integration/crawl/task-routes.test.js:13 uses=8 | 18 | 合法 |
| `tests/integration/identity/_fixture.js:20` | `identityFixture` | tests/integration/identity/b03-r1-seq88.test.js:10 uses=3<br>tests/integration/identity/binding.test.js:7 uses=13<br>tests/integration/identity/conflicts.test.js:3 uses=1<br>…（共 8 处） | 65 | 合法 |
| `tests/integration/identity/_fixture.js:26` | `seedBinding` | tests/integration/identity/conflicts.test.js:3 uses=3<br>tests/integration/identity/names.test.js:3 uses=3 | 6 | 合法 |
| `tests/integration/identity/_fixture.js:31` | `bindingSnapshot` | tests/integration/identity/conflicts.test.js:3 uses=4 | 4 | 合法 |
| `tests/integration/identity/_fixture.js:37` | `CONFLICT_EVIDENCE` | tests/integration/identity/b03-r1-seq88.test.js:10 uses=2<br>tests/integration/identity/conflicts.test.js:3 uses=1 | 3 | 合法 |
| `tests/integration/identity/_fixture.js:43` | `sameNameDifferentUidFixture` | tests/integration/identity/conflicts.test.js:3 uses=1 | 1 | 合法 |
| `tests/integration/identity/_fixture.js:68` | `syntheticSameUidFixture` | tests/integration/identity/b03-r1-seq88.test.js:10 uses=1<br>tests/integration/identity/conflicts.test.js:3 uses=9 | 10 | 合法 |
| `tests/integration/identity/_fixture.js:93` | `syntheticDoubleKeyFixture` | tests/integration/identity/conflicts.test.js:3 uses=1 | 1 | 合法 |
| `tests/integration/library/_fixture.js:20` | `manualScheduler` | tests/integration/library/renamer-core.test.js:7 uses=3<br>tests/integration/library/renamer-removal.test.js:7 uses=2<br>tests/integration/library/renamer-rollback-terminal.test.js:7 uses=2<br>tests/integration/library/renamer-rollback-undo.test.js:7 uses=3 | 10 | 合法 |
| `tests/integration/library/_fixture.js:37` | `libraryFixture` | tests/integration/library/path-config.test.js:6 uses=4<br>tests/integration/library/presence.test.js:6 uses=3<br>tests/integration/library/removal.test.js:7 uses=6<br>…（共 11 处） | 53 | 合法 |
| `tests/integration/library/_fixture.js:74` | `startServer` | tests/integration/library/presence.test.js:6 uses=1<br>tests/integration/library/routes.test.js:7 uses=3 | 4 | 合法 |
| `tests/integration/library/_fixture.js:82` | `call` | tests/integration/library/presence.test.js:6 uses=1<br>tests/integration/library/routes.test.js:7 uses=4 | 5 | 合法 |
| `tests/integration/library/_fixture.js:91` | `makeFolder` | tests/integration/library/path-config.test.js:6 uses=3<br>tests/integration/library/presence.test.js:6 uses=3<br>tests/integration/library/removal.test.js:7 uses=11<br>…（共 11 处） | 77 | 合法 |
| `tests/integration/library/_fixture.js:100` | `sha256` | tests/integration/library/removal.test.js:7 uses=2 | 2 | 合法 |
| `tests/integration/library/_fixture.js:104` | `listTree` | tests/integration/library/path-config.test.js:6 uses=2<br>tests/integration/library/removal.test.js:7 uses=1<br>tests/integration/library/renamer-core.test.js:7 uses=4<br>…（共 10 处） | 30 | 合法 |
| `tests/integration/library/_fixture.js:117` | `A` | tests/integration/library/renamer-core.test.js:7 uses=9<br>tests/integration/library/renamer-removal.test.js:7 uses=2<br>tests/integration/library/renamer-rollback-terminal.test.js:7 uses=4<br>tests/integration/library/renamer-rollback-undo.test.js:7 uses=3<br>tests/integration/library/renamer-rollback-unique.test.js:7 uses=1<br>tests/integration/library/renamer-subdir.test.js:7 uses=7 | 26 | 合法 |
| `tests/integration/library/_fixture.js:118` | `B` | tests/integration/library/renamer-core.test.js:7 uses=6<br>tests/integration/library/renamer-removal.test.js:7 uses=2<br>tests/integration/library/renamer-rollback-undo.test.js:7 uses=1<br>tests/integration/library/renamer-rollback-unique.test.js:7 uses=1<br>tests/integration/library/renamer-subdir.test.js:7 uses=6 | 16 | 合法 |
| `tests/integration/library/_fixture.js:119` | `C` | tests/integration/library/renamer-core.test.js:7 uses=3<br>tests/integration/library/renamer-rollback-unique.test.js:7 uses=1<br>tests/integration/library/renamer-subdir.test.js:7 uses=7 | 11 | 合法 |
| `tests/integration/library/_fixture.js:121` | `hashSet` | tests/integration/library/renamer-core.test.js:7 uses=14<br>tests/integration/library/renamer-rollback-terminal.test.js:7 uses=2<br>tests/integration/library/renamer-subdir.test.js:7 uses=6 | 22 | 合法 |
| `tests/integration/platform/_fixture.js:19` | `fakePixiv` | tests/e2e/fixtures/platform-env.js:16 uses=1<br>tests/integration/crawl/engine-egress.test.js:6 uses=1<br>tests/integration/platform/adapters.test.js:6 uses=1<br>…（共 9 处） | 9 | 合法 |
| `tests/integration/platform/_fixture.js:114` | `fakeDanbooru` | tests/e2e/fixtures/platform-env.js:16 uses=1<br>tests/integration/platform/adapters.test.js:6 uses=1<br>tests/integration/platform/row13-cross-source.test.js:13 uses=1 | 3 | 合法 |
| `tests/integration/platform/_fixture.js:173` | `testLauncher` | tests/e2e/fixtures/platform-env.js:16 uses=1<br>tests/integration/platform/port-qualification.test.js:21 uses=1<br>tests/integration/platform/refresh.test.js:10 uses=1<br>tests/integration/platform/row13-cross-source.test.js:13 uses=1<br>tests/integration/platform/_refresh-helpers.js:7 uses=1 | 5 | 合法 |
| `tests/integration/platform/_fixture.js:214` | `fakeMoebooru` | tests/integration/platform/adapters.test.js:6 uses=7<br>tests/integration/platform/network-health.test.js:7 uses=3<br>tests/integration/platform/row13-cross-source.test.js:13 uses=1 | 11 | 合法 |
| `tests/integration/platform/_fixture.js:271` | `fakeProxyLine` | tests/integration/platform/network-health.test.js:7 uses=5 | 5 | 合法 |
| `tests/integration/platform/_fixture.js:327` | `startPlatformEnv` | tests/integration/platform/accounts.test.js:5 uses=6<br>tests/integration/platform/sessions.test.js:6 uses=7 | 13 | 合法 |
| `tests/integration/platform/_fixture.js:367` | `call` | tests/integration/platform/accounts.test.js:5 uses=11<br>tests/integration/platform/sessions.test.js:6 uses=10 | 21 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:20` | `stubPool` | tests/integration/crawl/engine-egress.test.js:7 uses=1<br>tests/integration/platform/refresh-verify.test.js:11 uses=1<br>tests/integration/platform/refresh.test.js:21 uses=2 | 4 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:46` | `loginAndWait` | tests/integration/platform/refresh-verify.test.js:11 uses=2<br>tests/integration/platform/refresh.test.js:21 uses=7 | 9 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:56` | `setup` | tests/integration/platform/refresh-verify.test.js:11 uses=2<br>tests/integration/platform/refresh.test.js:21 uses=7 | 9 | 合法 |
| `tests/integration/platform/_refresh-helpers.js:114` | `profileAllRequests` | tests/integration/platform/refresh-verify.test.js:11 uses=5<br>tests/integration/platform/refresh.test.js:21 uses=5 | 10 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:19` | `setupCrawl` | tests/integration/crawl/engine-egress.test.js:5 uses=3<br>tests/integration/crawl/gates-flow.test.js:4 uses=8<br>tests/integration/crawl/page-facts-backfill.test.js:9 uses=7<br>…（共 10 处） | 55 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:34` | `createTestEngine` | tests/integration/crawl/engine-egress.test.js:5 uses=3<br>tests/integration/crawl/gates-flow.test.js:4 uses=12<br>tests/integration/crawl/page-facts-backfill.test.js:9 uses=5<br>…（共 7 处） | 36 | 合法 |
| `tests/unit/crawl/_crawl-fixture.js:55` | `yRecord` | tests/integration/crawl/engine-egress.test.js:5 uses=3<br>tests/integration/crawl/gates-flow.test.js:4 uses=16<br>tests/integration/crawl/rescan-queue.test.js:18 uses=6<br>tests/unit/crawl/engine.test.js:7 uses=22 | 47 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:6` | `fakeClock` | tests/unit/platform/port-pool-dispatch.test.js:7 uses=2<br>tests/unit/platform/port-pool-eligibility.test.js:8 uses=1<br>tests/unit/platform/port-pool-slots.test.js:8 uses=2 | 5 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:15` | `FULL` | tests/unit/platform/port-pool-dispatch.test.js:7 uses=6<br>tests/unit/platform/port-pool-eligibility.test.js:8 uses=10<br>tests/unit/platform/port-pool-slots.test.js:8 uses=9<br>tests/unit/platform/port-pool-switch.test.js:8 uses=3 | 28 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:26` | `qualifyAll` | tests/unit/platform/port-pool-eligibility.test.js:8 uses=3<br>tests/unit/platform/port-pool-slots.test.js:8 uses=1<br>tests/unit/platform/port-pool-switch.test.js:8 uses=5 | 9 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:32` | `image` | tests/unit/platform/port-pool-dispatch.test.js:7 uses=25<br>tests/unit/platform/port-pool-eligibility.test.js:8 uses=11<br>tests/unit/platform/port-pool-slots.test.js:8 uses=12<br>tests/unit/platform/port-pool-switch.test.js:8 uses=1 | 49 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:33` | `ajax` | tests/unit/platform/port-pool-eligibility.test.js:8 uses=2<br>tests/unit/platform/port-pool-slots.test.js:8 uses=10<br>tests/unit/platform/port-pool-switch.test.js:8 uses=1 | 13 | 合法 |
| `tests/unit/platform/port-pool-helpers.js:35` | `granted` | tests/unit/platform/port-pool-dispatch.test.js:7 uses=10<br>tests/unit/platform/port-pool-eligibility.test.js:8 uses=4<br>tests/unit/platform/port-pool-slots.test.js:8 uses=16<br>tests/unit/platform/port-pool-switch.test.js:8 uses=0 | 30 | 合法 |

### 3.6 结论

- **无新增零消费者导出**：86 个符号全部有 `Σ uses > 0` 的消费者，`NO_CONSUMER=0`；`R5-B01` 那一类在实数树中已不存在。
- 4 处「仅转导出」是门面转发，不构成零消费者：`m5-env.js` 转发 `proof.js` 的 `test/expect/shot` 与 `m3-env.js` 的 `startM3Env/call`（供 artist-panel 六个 spec 用），`m3-env.js` 转发 `account-health/_fixture.js` 的 `profileReply/seedAccount/call`（供 account-buttons 两个 spec 用）。每个符号另有真实读取：`startM3Env` Σ7、`shot` Σ25、`test` Σ214、`profileReply` Σ10。`seedAccount` 是例外——整改前它在 `m5-env` 这一层的唯一「消费者」就是 spec 的悬挂导入，故删除，上游 `m3-env.js:29` 的导出保留（另有 `account-buttons-interaction.spec.js:10` 真实读取 Σ6）。
- 消费端 3 处未使用绑定（§6 O-13-03）不改变任何导出的 `Σ uses`，不是「零消费者导出」，不阻断。

---

## 四、必判 3 — 越界核对

### 4.1 本轮自身零改动

开工／收工摘要相同（§1）→ 候选 **351 文件逐字节未变**，含 `src/` 全部已改文件与 `tests/` 全部；无文件增删（`OLD=351 NEW=351`，`ADDED=0 REMOVED=0`）。

### 4.2 两个测试文件的 diff 恰为整改的 3 行

```
$ git diff --stat -- tests/e2e/fixtures/m5-env.js tests/e2e/artist-panel/exception-filter.spec.js
 tests/e2e/artist-panel/exception-filter.spec.js | 2 +-
 tests/e2e/fixtures/m5-env.js                    | 4 ++--
 2 files changed, 3 insertions(+), 3 deletions(-)
```

逐行：`m5-env.js:10` import、`m5-env.js:12` export、`exception-filter.spec.js:7` import——与 `artifacts/B04/m5-srfix-r10.md:22-26` 的三行改法逐字一致，**无第四行**；`m3-env.js` 未动，未新增文件，未加白名单/注释掩盖。

### 4.3 相对 13:17 快照的 9 个变化文件，全部有归属

基线 `D:/tmp/r13-now.txt`（13:17 抓取，早于本轮；其中 `m5-env.js` 仍为 3997 B、spec 仍为 13889 B，即 R5-B01 整改前状态）。

```
$ node -e "<逐文件哈希对比 D:/tmp/r13-now.txt 与当前候选>"
r13now=351 b04cand=351
CHANGED src/web/dashboard/BatchKpiCards.vue 4936 -> 5030
CHANGED src/web/dashboard/ResultsPage.vue 15932 -> 16446
CHANGED tests/e2e/artist-panel/exception-filter.spec.js 13889 -> 13876
CHANGED tests/e2e/dashboard/results-kpi.spec.js 11442 -> 12966
CHANGED tests/e2e/dashboard/results-toasts.spec.js 12117 -> 13460
CHANGED tests/e2e/fixtures/m5-env.js 3997 -> 3971
CHANGED tests/e2e/fixtures/platform-env.js 2722 -> 2698
CHANGED tests/integration/identity/_fixture.js 3916 -> 3909
CHANGED tests/unit/crawl/_crawl-fixture.js 2840 -> 2833
DIFF_r13now_vs_b04cand=9
```

| 归属 | 文件 | 判 |
|---|---|---|
| R5-B01（本轮判） | `m5-env.js`、`exception-filter.spec.js` | 3 行删除，§4.2 |
| R4-B01（r12 已判 PASS） | `platform-env.js`、`integration/identity/_fixture.js`、`unit/crawl/_crawl-fixture.js` | 三处零消费者导出已删 |
| M5 KPI 轮（r10 前序整改，r11 复核时已在） | `BatchKpiCards.vue`、`ResultsPage.vue`、`results-kpi.spec.js`、`results-toasts.spec.js` | 非本轮产物 |

无第 10 个文件，无新增/删除文件。

### 4.4 `src/` 零改动（本轮）

候选摘要覆盖 `src/`，开工＝收工 → 本轮 `src/` 逐字节未变。上表 4 个 `src`/spec 变化全部属 r11 复核过的 KPI 轮，不是本轮产物。

### 4.5 关于 `git status` 的说明（不计入越界判定）

`git status --porcelain` 共 663 项，绝大多数是 `artifacts/B03/screenshots/*.png`（历史截图重生成）与 B04 既有施工产物；`HEAD` 早于 B04，故 `git status` 无法区分「本轮改动」与「B04 累计改动」。越界判定以逐文件哈希快照为准（§1、§4.3），不以 `git status` 计数为准。

---

## 五、gate 汇总（本轮自跑）

| # | 命令 | 实际输出（汇总行） | 判 |
|---|---|---|---|
| 1 | `node --test` | `ℹ tests 871` / `ℹ pass 870` / `ℹ fail 0` / `ℹ skipped 1` / `duration_ms 15173.3` | 绿 |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 绿 |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 绿 |
| 4 | `node tools/verify-batch-table.mjs B04` | `已实现 106 / 未实现 205 / 待依赖 4` + `PASS BATCH-TABLE B04` | 绿 |
| 5 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=823` | 绿 |
| 6 | 代码扩展名 `>20000 B` 计数 | `GT20000_CODE_COUNT=0` | 绿 |
| 7 | `npx.cmd playwright test tests/e2e/artist-panel/exception-filter.spec.js --reporter=line` | `5 passed (10.9s)` | 绿 |
| 8 | 全量 e2e | 未自跑，引主控 `artifacts/B04/evidence/m5-r10-gate-main.txt:56` `222 passed (1.3m)` | 绿（引用） |

### 5.1 第 2—5 项表态

| 项 | 判 | 依据 |
|---|---|---|
| 2 模块化 | 成立 | 改动只在两个测试夹具内删 1 个转导符号；依赖方向未变（`m5-env → m3-env → account-health`），未新增文件/层；`GT20000_CODE_COUNT=0` |
| 3 禁止补丁套补丁 | 成立 | 删掉的是「同一事实的重复表示」（`m5-env` 对 `m3-env:seedAccount` 的转导）；`seedAccount` 权威实现仍唯一在 `account-health/_fixture.js:140`，未覆写/旁路/建兼容层 |
| 4 禁止给不存在的东西加判定 | 成立 | 本轮正是消除「无调用方的公开面」：公开面与悬挂导入一并删净（命令 A `exit=1`），未加白名单、未找新消费者、未留回退 |
| 5 良好修改空间 | 成立 | 3 行、2 文件、零跨层波及；`seedAccount` 此后只在 `m3-env` 一处表示 |

---

## 六、观察项（不阻断）

- **O-13-01（审核记录自纠）**：r12 报「87 符号 / 0 无消费者」时 `seedAccount` 仍在，方法见 §3.1。r12 对三条 R4-B01 的结论仍成立——那三条是直接 `grep` 核的，且本轮 86 符号表中确实没有 `call`/`tempDb`/`crawlClock` 的孤儿项。记作方法学更正，不改判 r12。
- **O-13-02（门面转导出）**：4 处「仅转导出」见 §3.4；各符号另有真实读取（Σ7/25/214/10），属有意的分层门面，不阻断。
- **O-13-03（消费端未使用绑定）**：3 处 import 了却零读取的绑定——`tests/e2e/artist-panel/source-manager.spec.js:8`（`call`）、`tests/integration/crawl/sup-07-paging-no-side-effect.test.js:7`（`HOUR`）、`tests/unit/platform/port-pool-switch.test.js:8`（`granted`）。三个符号在别处都有真实读取（Σ14 / 11 / 30），故不构成零消费者导出；三个文件自 r10 前快照起字节未变（§4.3 九件中不含它们），非本轮引入。建议下一轮顺手清掉。
- **O-13-04（二审 r5 报告缺档）**：本轮任务书引 `artifacts/B04/m5-second-review-r5.md`，仓库内 `artifacts/B04/` 只有 `m5-second-review-r1…r3`。R5-B01 原文已逐字转记在 `m5-srfix-r10.md:9`，本轮据此判，不影响判定；但二审记录缺一份归档，建议主控补存。
- **O-13-05（措辞）**：`m3-env.js:81` 注释仍写「`seedAccount`/`call` 消费的 api 基址」——`seedAccount` 由 `m3-env.js:103` 自己消费，措辞仍准确，无需改。
- **O-13-06（r10 遗留）**：`r10-40.cjs` 的长括注截断（`（([^）]{0,90})）` 漏掉 98 字符括注）未修，见 r10 O-05。本轮不涉：判定表字节未变（`m5-obligation-verdict-r8.md` mtime `2026-11-14 15:55:02`，584362 B），其 15 个 `tokens.json` 锚点 r11 已按 400 上限重核 `BAD=0`。
- **O-13-07（流程）**：`git status` 663 项噪声（§4.5），建议后续越界判定统一用候选快照。

---

## 七、判定

| 检查 | 结果 |
|---|---|
| R5-B01 真关闭 | 成立：`grep` 两文件 `exit=1`；上游 `m3-env.js:27/29/103` 保留；`seedArtist` 仍经 `call` 写 `POST /api/accounts` |
| 功能未削弱 | 成立：spec 8 个导入符号全部有读取，5 例定向实跑 `5 passed (10.9s)`；`node --test` 871/870/0 |
| 测试层导出 `NO_CONSUMER=0` | 成立：AST 法 `182 文件 / 20 导出文件 / 86 符号 / 0 无消费者`；负控 `87 / 1` 复现 R5-B01 |
| 无越界 | 成立：候选 351 文件摘要开工＝收工；`git diff` 3 增 3 删；9 个变化文件全部有归属 |
| gate 全绿 | 成立：§5 八项 |

- `R5-B01`：**关闭**（转导链删净，功能未削弱）。
- 新发现零消费者导出：**0**（86 个符号逐符号核过）。
- 越界改动：**0**。
- 遗留阻断：**0**。

FINAL: PASS/0
