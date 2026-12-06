# CLOSING-27 执行报告

- 批次：`B02`
- seq：`1098`
- 日期：2026-12-07
- 状态：三项缺陷均已按「用例（红）→ 实现（绿）」修复；全量门禁全绿；**未提交 git**。

判据 = 项目最高要求五项（`AGENTS.md`「最高要求」，原文见派单头；本报告第 7 节逐条表态）。

---

## 1. 缺陷一：D/Y 源多标签作品指向同一账号却未自动建联

### 1.1 真实库只读采样（修复前）

命令（只读打开 `.data/r275.db`，`new DatabaseSync(path, { readOnly: true })`）：

```powershell
node artifacts/closing-27/_inspect.mjs
```

原始输出：`artifacts/closing-27/db-sample.log`。关键事实：

| 事实 | 采样值 |
|---|---|
| 画师 | `artist.id=5`，`name=2gong_(9ujin_)`，`status=pending_identity` |
| 已绑定账号 | `account` 表中该画师 0 行 |
| 绑定事件 | `identity_event` 中 `artist:5` 0 行（无人工解绑记录） |
| D 候选 | `binding_candidate.id=1`，`platform=D`，`account_uid=237869`，`status=pending`；evidence = `catalog_tag` + 作品 `10704654` + 作品 `10704709` |
| Y 候选 | `binding_candidate.id=2`，`platform=Y`，`account_uid=40375`，`status=pending`；evidence = `catalog_tag` + 作品 `1105060` + 作品 `1228113` |
| 本地文件 | `2gong_(9ujin_)/D_10704654 …png`、`D_10704709 …png`、`137125764 p0 …png`、`yande.re 1105060/1228113 …` |

即：D 两件不同作品都指向同一账号 `237869`，Y 两件不同作品都指向同一账号 `40375`，但两者都只停在候选队列，没有自动绑定（用户实测截图中的「账号关联确认」弹窗）。

### 1.2 根因

`src/server/identity/startup-discovery.js` 的 `reconcileSource` 只认一条自动绑定路径：

```js
verified &&= !result.retry && result.outcome === 'ok' && result.candidates.length === 1
  && result.candidates[0].strength === 'strong';
```

D/Y 作品的作者标签形如 `2gong_(9ujin_) 2gong`（别名标签）。`input-resolve.js#resolveNames` 对多标签会做两条查询，两条都命中同一画师记录时：

- 候选账号仍唯一（`artists.length === 1`）；
- 但 `names.length === 2`，`evidence` 被置空 → `strength=weak`；
- 每个作品的 `result.candidates` 仍只有 1 个账号，于是 `verified` 永远为 `false`，只入候选队列。

旧逻辑把「单作品多标签」当成歧义一票否决，即使跨作品已收敛到同一账号。Y 候选 `40375` 同样因此受阻（同一 `resolveNames` 路径），修复对 Y/D 同时生效。

### 1.3 修复

`src/server/identity/startup-discovery.js:40-44`（唯一修改点）新增跨作品共识判定：

```js
const resolved = results.filter((result) => !result.retry && result.candidates.length === 1);
const consensus = sufficient && resolved.length >= 2
  && results.every((result) => !result.retry && result.outcome === 'ok' && result.candidates.length <= 1)
  && candidates.size === 1;
if ((verified || consensus) && candidates.size === 1 && !repo.hasBindingRemoval(artistId, source)) {
```

语义：

- 至少 2 个非重试作品各自解析出唯一账号；
- 全部作品都没有「一件作品解析出多个账号」；
- 跨作品候选账号集合唯一；

三条同时成立才走原自动绑定路径（证据仍逐作品记 `local_work_candidate`，绑定时转 `local_work_author`，不新造证据种类）。任一作品出现多账号、或不同作品指向不同账号、或只有单件作品多标签，仍停留在候选队列（保守边界不变）。

### 1.4 红态 → 绿态

红态（把 4 个源文件临时还原到 `HEAD` 后运行，日志 `artifacts/closing-27/red-core.log`）：

```
ℹ tests 20 / ℹ pass 17 / ℹ fail 3
✖ 1098 D multi-tag works converging on one account auto-bind; a single work stays a candidate
  actual: 'pending_identity'  expected: 'confirmed'
```

绿态（修复后）：

```powershell
node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs
# 17/17 pass（含新增 2 条）
```

新增用例：

- `tests/integration/identity/1098-startup-source-discovery.test.mjs:327` — 两件多标签作品收敛到同一账号 → `confirmed` + 账号 `[D,237869]`；单件多标签作品 → 仍 `pending_identity`。
- `tests/integration/identity/1098-startup-source-discovery.test.mjs:352` — 两件作品指向不同账号 → 仍 `pending_identity`，两个候选都在（防过度绑定）。

真实库同构场景复现（P 作品 + 两件 D + 两件 Y，日志 `artifacts/closing-27/real-repro.log`）：

```powershell
node --test artifacts/closing-27/_repro.test.mjs
# noPixiv true  status confirmed accounts [ [ 'D', '237869' ], [ 'Y', '40375' ] ] candidates []
# noPixiv false status confirmed accounts [ [ 'P', '12345' ], [ 'D', '237869' ], [ 'Y', '40375' ] ] candidates []
```

---

## 2. 缺陷二：真实库 `crawl_work` 全部停在 `candidate`，已抓作品不发布

### 2.1 真实库只读采样（修复前）

原始输出：`artifacts/closing-27/db-sample.log`。

| 表 | 采样值 |
|---|---|
| `crawl_round` | `id=1`，`kind=incremental`，`status=running`，`ended_at=null` |
| `crawl_work` | 434 行全部 `release_state=candidate`、`settlement=pending_settle`（`released=0`） |
| `crawl_task` | `done=22`、`failed_retryable=3`、`queued=37`、`running=1` |
| `hong_bai`（artist 293） | `confirmed`，20 件作品，最新 pair 回执 `coverOk/similarityOk=true`，任务 `done` |

`hong_bai` 的 20 件作品回执全为成功，却因整轮还有 41 个未定任务而永远不发布，用户看到「当前勾选画师暂无已发布作品」。

### 2.2 根因

发布链被「整轮」而非「画师」门控：

1. `engine.afterTask` 只在 `roundHasUnsettledTasks(roundId) === false`（整轮无 queued/running/yielding/failed_retryable）时才调用 `gates.markScanComplete(roundId)`，后者把整轮候选一次性转 `gate_pending` 并置轮次 `settling`；
2. `gates.applySimilarity` 以 `round.status === 'settling'` 为前置。

真库一轮 60+ 任务跨 40+ 画师，22 个已完成画师被其余 41 个未完成任务长期阻塞；只要轮次不进入 `settling`，434 行就永不入流。这违反 GM-138「不同画师的独立抓取或封面失败不阻塞其他画师处理」。

### 2.3 修复（保持单一权威：发布判定仍只在 `gates`）

| 位置 | 改动 |
|---|---|
| `src/server/crawl/repository.js:71` | `artistHasUnsettledTasks(roundId, artistId)`：同画师本轮是否仍有未定任务（含并入同轮的重扫） |
| `src/server/crawl/repository.js:80` | `listSettledArtistIds(roundId)`：本轮「有任务且无未定任务」的画师（逐画师发布输入） |
| `src/server/crawl/repository.js:92` | `listPublishableRounds()`：未关闭且（`settling` 或仍有 `gate_pending`）的轮次 |
| `src/server/crawl/repository.js:100` | `listActiveRounds()`：启动补发枚举未关闭轮次 |
| `src/server/crawl/gates.js:18` | `markScanComplete(roundId, { artistId })`：只把该画师候选转 `gate_pending`；仅整轮调用（无 `artistId`）才置 `settling` |
| `src/server/crawl/gates.js:32` | `applySimilarity`：去掉「整轮必须 `settling`」前置（未扫完的画师仍是 `candidate`，天然不入流）；`partial_released` 只按**该画师自己**的 `gate_pending` 残留判定，不因其他画师在扫描而误标 |
| `src/server/crawl/engine.js:214` | `promoteArtist(roundId, artistId)`：逐画师入待发布，整轮空闲时再置 `settling` |
| `src/server/crawl/engine.js:221` | `afterTask`：本画师无未定任务即调用 `promoteArtist` |
| `src/server/crawl/engine.js:229` | `promoteSettledArtists()`：启动补发——上一进程已完成但整轮未空闲而遗留的候选，按画师逐批兑现 |
| `src/server/crawl/engine.js:238` | `settlePublishing()`：遍历 `listPublishableRounds()`（不再只认 `settling`） |
| `src/server/crawl/engine.js:255` | `runTasks()` 起手调用启动补发（真库重启即释放 22 个已完成画师的作品） |

同时删除已无调用方的 `repository.listRoundsByStatus`（原 `settlePublishing` 唯一读点被替换），并同步 `engine.js` 的写点注释，避免留下无读者公开面。

规则对应：

- GM-138：不同画师互不阻塞（逐画师发布）；
- GM-324：同画师一轮扫描完毕再统一入流（`artistHasUnsettledTasks` 守住同画师边界）；
- GM-325：同画师自身相似度失败残留 → 已成功部分 `partial_released`；
- GM-326/327：轮次边界与并入规则不变（`gates.routeDiscovery` 未改）。

### 2.4 红态 → 绿态

红态（`red-core.log`）：

```
✖ 1098 completed artist publishes while a sibling task in the same round is still queued
  actual: []  expected: [ 1, 1 ]            （已完成画师先发布）
✖ 1098 startup sweep publishes an already-done task while a sibling task stays running
  actual: 0   expected: 1                   （启动补发既有已完成任务的作品）
```

绿态：

```powershell
node --test --test-concurrency=1 `
  tests/integration/identity/1098-startup-source-discovery.test.mjs `
  tests/integration/crawl/1098-per-artist-publish.test.mjs `
  tests/integration/crawl/gates-flow.test.js `
  tests/integration/crawl/counters-settlement.test.js `
  tests/unit/crawl/gates.test.js `
  tests/unit/import/784-pending-admission.test.js
# ℹ tests 50 / ℹ pass 50 / ℹ fail 0
```

新增用例 `tests/integration/crawl/1098-per-artist-publish.test.mjs`：

- `:7` 同轮兄弟任务仍 `queued` 时，已完成画师先发布；整轮未完成不关轮；兄弟完成后整轮关闭。
- `:30` 启动补发：已完成任务的作品在兄弟任务仍 `running` 时被发布，轮次保持 `running`。
- `:58` 同画师重扫任务未完成时仍阻断该画师（作品保持 `candidate`，防止提前入流）。

`tests/unit/import/784-pending-admission.test.js` 仅补齐引擎启动补发所需的两个仓储读面桩（`listActiveRounds`/`listPublishableRounds`），不改变该用例断言。

### 2.5 真实库一致性副本上的启动补发实测

为验证「真库重启后 22 个已完成画师的作品会发布」，用 `VACUUM INTO` 从只读连接生成一致性快照（真实 `.data/r275.db` 全程只读），在副本上执行与 `main.js` 启动相同的唯一代码路径（`engine.runTasks` → `promoteSettledArtists` → `markScanComplete`/`applySimilarity`）：

```powershell
node artifacts/closing-27/_snapshot.mjs artifacts/closing-27/dbcopy2/r275.db
node artifacts/closing-27/_apply-startup.mjs artifacts/closing-27/dbcopy2/r275.db
node artifacts/closing-27/_check-copy.mjs artifacts/closing-27/dbcopy2/r275.db
```

结果（日志 `artifacts/closing-27/copy-after-startup.log`）：

| 时点 | `crawl_work` 分布 | 轮次 | `hong_bai` 已发布 |
|---|---|---|---|
| 执行前（真库采样） | `candidate` 434 | `running` | 0 |
| 启动补发后（副本） | `released` 300 / `partial_released` 41 / `gate_pending` 93 | `running`（37 queued + 1 running，未完成不关轮） | **20** |

说明：

- 300 件 `released` ＝已完成画师、相似度回执成功的作品；
- 41 件 `partial_released` ＝同画师自身仍有失败残留的部分发布（GM-325）；
- 93 件 `gate_pending` ＝相似度回执未成功或所在画师仍有未定任务，继续自动重试（不入流、不人工排除）；
- 副本与快照用后即删，不留在仓库。

GM-325 边界不变量复核（`node artifacts/closing-27/_verify-copy.mjs <副本>`，日志 `copy-invariants.log`）：

```
partial_without_own_pending: 0     # 每件 partial 都确有同画师自身残留
released_with_own_pending:   0     # 没有「同画师仍有残留却标 released」的行
```

---

## 3. 缺陷三：画师行 `Y D P` 与 `＋` 未贴最右侧

### 3.1 根因

`.artist-row` 为 `display:flex; flex-wrap:wrap`；`.artist-row__sources` 只有 `flex: 0 0 auto`，始终紧跟在 `.artist-row__main` 之后，主行有剩余空间时也不会靠右。

### 3.2 修复

`src/web/artist-panel/ArtistRow.vue:227`：

```css
.artist-row__sources {
  /* CLOSING-27：Y/D/P 与「＋」整组贴行最右侧；换行后同样靠右。 */
  margin-left: auto;
}
```

同行与换行两档都由同一规则生效（换行后 flex 行内的 `margin-left:auto` 仍把该组推到内容右缘），不新增布局分支、不改模板结构。

### 3.3 红态 → 绿态

红态（`artifacts/closing-27/red-ui.log`）：

```
✖ CLOSING-27 来源组（Y/D/P 与 ＋）贴行最右侧：同行与换行两档
Expected: <= 1
Received:    272.421875
```

绿态：

```powershell
npx.cmd playwright test --config artifacts/closing-27/playwright.config.mjs `
  artist-panel/row-state.spec.js --grep "CLOSING-27"
# 1 passed
```

同文件全量回归（含既有 508 两档布局）：

```powershell
npx.cmd playwright test --config artifacts/closing-27/playwright.config.mjs artist-panel/row-state.spec.js
# 9 passed
```

新增断言：`tests/e2e/artist-panel/row-state.spec.js:235`，对 `seeds.scan`（同行）与 `seeds.wide`（换行）分别校验
`|sources.right − (row.right − paddingRight)| ≤ 1`。

`dist/web` 重建：

```powershell
npm.cmd run build        # exit 0，日志 artifacts/closing-27/green-ui-build.log
```

产物校验（`dist/web/assets/index-BMOX9Qmn.css`）：

```
.artist-row__sources[data-v-d736c762]{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ap-gap);flex:0 0 auto;margin-left:auto}
```

---

## 4. 门禁结果（最终代码）

| 项 | 命令 | 结果 |
|---|---|---|
| 全量测试 | `node --test --test-concurrency=1` | **2762 tests / 2761 pass / 0 fail / 1 skipped**（`full-test-final.log`） |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html \| Where-Object { $_.Length -gt 20000 }` | **`CODE_COUNT=0`** |
| 校验器 V1 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 校验器 V2 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 V3 | `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| 校验器 V4 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1969` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files 102 / G 536 / nonG 572） |
| E2E 行布局 | 见 §3.3 | 9 passed |

体积说明：`src/server/pinyin-table.json`、`tag-cn.json` 为数据文件；`tests/e2e/artifacts/**` 为截图证据。按 `pre-commit` 的代码扩展名口径统计为 0。

---

## 5. 变更文件与提交状态

产品代码（5）：

- `src/server/identity/startup-discovery.js`
- `src/server/crawl/gates.js`
- `src/server/crawl/repository.js`
- `src/server/crawl/engine.js`
- `src/web/artist-panel/ArtistRow.vue`

用例（4）：

- `tests/integration/identity/1098-startup-source-discovery.test.mjs`（+2 条）
- `tests/integration/crawl/1098-per-artist-publish.test.mjs`（新增 3 条）
- `tests/e2e/artist-panel/row-state.spec.js`（+1 条）
- `tests/unit/import/784-pending-admission.test.js`（仓储桩补 2 个读面）

产物：`dist/web` 已重建（`npm.cmd run build`，exit 0）。

**未执行 `git add` / `git commit` / `git push`。** 工作区中 `artifacts/B03/screenshots/**`、`artifacts/B10/**` 等既有改动与本任务无关，未触碰。

## 6. 证据文件

| 文件 | 内容 |
|---|---|
| `artifacts/closing-27/db-sample.log` | 真实库只读采样（缺陷一/二修复前事实） |
| `artifacts/closing-27/red-core.log` | 还原 `HEAD` 源码后的红态（20 tests / 17 pass / 3 fail） |
| `artifacts/closing-27/full-test-final.log` | 最终全量（2762 / 2761 pass / 0 fail / 1 skip） |
| `artifacts/closing-27/red-ui.log` / `green-ui.log` | 右对齐红/绿 E2E |
| `artifacts/closing-27/row-state-full.log` | 行状态 E2E 全量（9 passed） |
| `artifacts/closing-27/green-ui-build.log` | `dist/web` 重建日志（exit 0） |
| `artifacts/closing-27/real-repro.log` | 真库同构场景（D 237869 + Y 40375 同时确认） |
| `artifacts/closing-27/copy-after-startup.log` | 真实库一致性副本上的启动补发结果（434 candidate → 300 released / 41 partial / 93 pending；hong_bai 20） |
| `artifacts/closing-27/copy-invariants.log` | GM-325 边界不变量（partial 必有自身残留；released 必无自身残留） |
| `artifacts/closing-27/_inspect.mjs` / `_repro.test.mjs` / `playwright.config.mjs` | 上述采样与复现的可重跑脚本（只读/测试用） |
| `artifacts/closing-27/_snapshot.mjs` / `_apply-startup.mjs` / `_check-copy.mjs` / `_verify-copy.mjs` | 一致性快照、启动补发与副本核查脚本 |

说明：同目录下 `full-test.log` 是施工中间态（2760 pass / 1 fail，失败项为 `784-pending-admission` 缺桩，已补齐并重跑）；**以 `full-test-final.log` 为准**。

---

## 7. 最高要求第 2—5 项逐条表态

### 缺陷一（身份共识绑定）

- **2 模块化**：改动只在身份域 `identity/startup-discovery.js` 的 `reconcileSource`；未新增 `extends`，未新增全局/模块级可变状态（纯函数内局部 `Map`）；未深引用其他模块内部路径（沿用既有 `repo`/`libraryRepo`/`autoAssociate` 注入面）。单一职责：该函数只负责「把一次来源解析结果收敛成绑定/候选」，新判定与既有 `verified` 同属这一职责，移走该职责则两条路径一起失效。
- **3 禁止补丁套补丁**：没有新增兼容层或第二套绑定实现；`autoAssociate`/`writeBinding` 仍是唯一写绑定点，`reconcileSource` 仍是唯一来源收敛点。
- **4 禁止给不存在的东西加判定**：没有新增公开导出；`consensus` 只消费真实 `results`/`candidates`，无不可达分支；「不同账号」「单作品多标签」仍按原候选路径处理（有用例守住）。
- **5 修改空间**：新增 4 行判定 + 2 行注释，替换 1 行条件；证据种类、绑定写入、候选写入均未复制。

### 缺陷二（逐画师发布）

- **2 模块化**：依赖方向保持 `engine → gates → repository` 单向；发布判定（何时 `released`/`partial_released`）仍只在 `gates.js` 一处；仓储只增加查询，不复制状态。未新增 `extends`，未新增未登记全局可变状态；四个新查询各有真实调用方（`engine`），删除的 `listRoundsByStatus` 已无调用方。单一职责：`promoteArtist` 只负责「任务完成后推进该画师发布」，`markScanComplete` 只负责「候选→待发布」，移走任一侧另一侧即失去输入。
- **3 禁止补丁套补丁**：修改既有权威实现（`markScanComplete`/`applySimilarity`/`afterTask`/`settlePublishing`），不新建旁路文件、不覆写、不加迁移修缮层；轮次状态机（`open/running/settling/closed`）与关闭判定 `closeIfIdle` 未改。
- **4 禁止给不存在的东西加判定**：没有为「以后可能」加回退；`listSettledArtistIds` 只由启动补发调用，`artistHasUnsettledTasks` 只由 `afterTask` 调用；`applySimilarity` 去掉的 `settling` 前置是旧门控的删除而非新增校验；未写不可达分支。
- **5 修改空间**：逐画师状态由既有 `crawl_task` 行派生（不新增冗余列）；「部分发布」判定收口到一处；`promoteArtist` 被 `afterTask` 与启动补发共用，同一事实不在两处重复表示。

### 缺陷三（右对齐）

- **2 模块化**：只改 `ArtistRow.vue` 的 scoped 样式（1 条声明 + 注释），不触碰脚本与数据流；无 `extends`、无可变状态。
- **3 禁止补丁套补丁**：直接修正唯一布局规则，不新增覆盖类、不改模板另起一套对齐。
- **4 禁止给不存在的东西加判定**：无新增选择器/分支/回退；复用既有 `flex-wrap` 行为。
- **5 修改空间**：对齐事实只写在 `.artist-row__sources` 一处，同行/换行两档共用；后续调整间距仍走既有 `--ap-gap` 变量。
