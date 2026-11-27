# B04 M5 施工二审 r2 FAIL/3 整改 r5

判据 = 项目最高要求（五项原文照抄，缺一不可）：1 功能完整（本批每条规则落地且有可运行证据，不丢 seq）；2 模块化（依赖单向、职责分层、领域可脱离 UI 测试、单文件 ≤20 KB，超限只按功能拆分）；3 禁止补丁套补丁（同一业务规则只有一个权威实现，不用覆写/旁路/兼容层）；4 禁止给不存在的东西加判定、校验（无无调用方公开面、无重复校验、无不可达分支、无「以后可能」回退）；5 必须留下良好的修改空间（小改动不牵涉太多文件、同一事实不在多处重复表示）。

- 审核基线：`FILES=349 TOTAL_BYTES=2511654 MANIFEST_SHA256=ec1c0796fd7d27531bfd12bc4b7b197111cfb54d0424250351455692f7b36bcd`
- 本轮候选：`FILES=349 TOTAL_BYTES=2522225 MANIFEST_SHA256=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10`
- 只做三条：R2-B01 / R2-B02 / R2-B03。r1 五条与一审 r4 两条已判真关闭（E06 已解除），本轮未改动其代码、断言与账目行。

---

## R2-B01 · 任务进度接入未保留该面的局部 Locked（单开 + 低频 UID 状态）

### 原件原文（按 `id` 从 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 取，非二审转述）

**G-CAND-306**（`S04-PG27=A; SECONDARY_SOURCE_MANUAL_SINGLE_OPEN_ONLY`）：

> [0] 用户在S04-PG27明确选择A：当「当前任务及来源进度」主分组已由用户展开，手动点击Y/P/D等任一真实来源的次级详情时，同一时刻**最多只允许展开一个次级来源**；原有来源（包括原项目合法的其他来源）也服从相同单开约束。
>
> [1] 如果当前Y来源已展开，用户再点P来源，则P展开、Y自动收起；如再点D，D展开、P收起。收起其他来源仅影响次级详情的可见性，来源摘要、真实进度、UID/错误记录、缓存及其他原始合法信息都不删除、不丢失；不能混合来自不同真实任务ID或轮次的数据。

**G-CAND-350**（`S04-PG70=B`，局部 Locked 优先）：

> [2] **局部更具体Locked优先且不受本轮覆盖**：G301右侧主分组只允许一个主分组打开；G304—G312当前任务来源进度的Y/P/D单来源详情、异常优先与重复点击收起继续有效；……

**G-CAND-304**（`S04-PG25=CUSTOM_A`）：

> [0] ……每个来源有自己的原有进度、候选/待处理、UID状态、可信错误和查询信息，不能缩减原有字段或虚构来源。来源不局限于Y/P/D，其他原始合法来源也需保留可查；本轮Y→P→D只规定这些已明确来源的异常优先级，不擅自规定其他来源排序。

（审核正文把段落记作 G306[1]、G304[1]，本文件按 0 基数组下标引用；文本逐字一致。）

### 现象（二审实测）

- `TaskSourceProgress.vue` 用通用多开状态：`openSource`（Y/P/D）与 `otherExpanded`（低频）互不相干。点 Y → K → Q 后 `openSource="Y"`、`otherExpanded=["K","Q"]`，`expandedSourceCount=3`，同一时刻展开三个次级来源。
- 低频来源详情只映射 `SOURCE_FIELDS`，没有 `uidStates`；主来源在 `:34-37` 单独显示「逐 UID 访问状态」，低频连「当前未知」的字段位置都没有（`hasUid=false`）。
- 另有两处**新增的错误期望**要求 progress 面 K/Q 同时展开：`task-other-sources.spec.js:74-76`、`other-sources-state.test.js:60-62`。

### 改法

1. **单开是该面自己的规则，不做通用开关。** 进度面的展开态改为**一个单值键** `expandedKey`：Y/P/D 与低频来源共用，点新替换旧、再点收起到零。`OtherSourcesGroup.vue` 接口不变（仍收 `expanded: Array`），进度面由 computed 从单键派生 `[expandedKey]`；通用组没有被分叉成两套状态机。
2. **共享与局部分层。** `other-sources-state.js` 拆出 `createOtherGroupOpen(surface)`（父组开合，store 会话态，G353 唯一实现），`createOtherSourcesState(surface)` = 该实现 + 多开子详情（G350/G351，最近一轮等无更具体局部 Locked 的面）。进度面只取前者，不再复用多开子详情。
3. **跨任务判定收敛到状态机。** 新增 `task-state.js:progressSourceAfterTaskSwitch`：先把「可继承的前值」归一化为仅主来源，再交给既有 `sourceAfterTaskSwitch`（异常优先 → 同类继承 → 全收起）；低频来源子详情按 G352 不继承，异常优先级不重复实现。
4. **低频字段集与主来源对齐。** `otherItems()` 的 detail 在 `SOURCE_FIELDS` 之后追加 `{ key: 'uidStates', label: SOURCE_UID_STATES, text: uidText(s.uidStates) }`；无真实项时 `uidText` 返回「当前未知」，不以 0 代。
5. **两处错误期望改回单开。** progress 面断言改为 K→Q 互斥、Y 与 Q 互斥；多开（G350/G351）移到**最近一轮面**新增用例，覆盖不减。

### 红态 → 绿态

红（`artifacts/B04/evidence/m5-r5-e01a-before.txt`，改前跑新断言）：

```text
Error: expect(locator).toHaveCount(expected) failed
Locator: …locator('[data-source="K"]').getByTestId('other-source-detail')
Expected: 0
Received: 1
> 92 |   await expect(detailOf('K')).toHaveCount(0);
```

绿（`m5-r5-e01a-after.txt`）：

```text
ok 1 … › 306/338/339 进度面单开：Y/P/D 与低频来源共用展开键；切换对象后子详情重置、父组展开态继承 (793ms)
1 passed (2.7s)
```

红（`m5-r5-e01b-before.txt`，低频详情实际键集）：

```text
unexpected value "实际检查3筛选后保留1当前游标当前未知本轮边界当前未知候选总数当前未知已处理当前未知完成数当前未知来源可用状态当前未知可证实原因当前未知证据当前未知核对时间当前未知"
> 76 |   await expect(detail).toContainText('逐 UID 访问状态');
```

绿（`m5-r5-e01b-after.txt`）：

```text
ok 1 … › 304 进度面低频来源详情：与主来源同一字段集，逐 UID 访问状态无真实项显示当前未知 (651ms)
1 passed (2.5s)
```

单元层红→绿：改前 `task-state.test.js` 因 `progressSourceAfterTaskSwitch` 未导出而模块导入失败；改后 `306 来源进度面单开：Y/P/D 与低频来源共用同一展开键，跨任务不继承低频详情` 通过（`node --test` 见 gate）。

### 影响文件:行

- `src/web/dashboard/TaskSourceProgress.vue:42-48`（OSG 接线，`@toggle-item="toggle"`）、`:86`（`expandedKey: null`）、`:94-112`（低频 detail 追加 uidStates）、`:114-118`（`otherExpanded` 由单键派生）、`:129-131`（跨任务重判）、`:150-152`（单开 toggle）
- `src/web/dashboard/other-sources-state.js:22-41`（`createOtherGroupOpen`）、`:45-65`（多开面）
- `src/web/dashboard/task-state.js:85-91`（`progressSourceAfterTaskSwitch`）
- `tests/e2e/dashboard/task-other-sources.spec.js:66-78`（304）、`:80-116`（306/338/339）、`:118-134`（336/337 最近一轮面）
- `tests/unit/web/task-state.test.js:95-114`（306 单开单测）
- `tests/unit/web/other-sources-state.test.js:1-68`（progress 改取 `createOtherGroupOpen`；多开用例移到 lastRound）

---

## R2-B02 · seq 339 历史面父组仍在任务切换时清空

### 原件原文

**G-CAND-352**（`S04-PG72=A`）：

> [0] 用户明确选择S04-PG72=A：当用户在S04抓取任务的真实画师/任务之间切换时，若统一「其他来源」内容分组中存在此前手动展开的低频来源子详情，则针对**新画师任务的所有低频来源子详情一律初始化为收起**。……

**G-CAND-353**（`S04-PG73=A`）：

> [0] 用户明确选择S04-PG73=A：对于G345/G346统一「其他来源」内容分组且没有更具体局部Locked的界面，用户已主动将「其他来源」父级总分组展开时，若改选另一个真实画师/任务且新任务仍存在至少一种正式接入、通过验收并具有该任务真实记录的低频来源，则该**父级总分组继续保持展开**。用户无需再点击一次父级标题，即可直接看见新画师的真实低频来源摘要；不能保留旧画师的统计或来源项。
>
> [1] G352已经确定：**切换画师后，所有低频来源子详情一律收起**，本条仅继承父级「其他来源」已打开状态，不继承内部子详情展开状态。……

### 现象（二审实测）

`TaskHistory.vue:95` 把父态只存组件内、`:109` 在 `taskId` 变化时主动置空。两个画师共享同一真实旧轮次、各有真实 K 记录时：甲打开轮 1 父组 + K 详情（`checked=11`）→ 切到乙并重新打开同一旧轮 1 → `parent=[]`、`child={}`，父组重新收起。子详情清空与数据隔离正确，缺的是父组继承；外层轮次按 327 收起不等于内层父组设定允许清除。

### 改法

- 父组开合移入**同一会话态对象** `store.taskUi.historyOtherOpen`（与 `otherOpen` 同源、按轮次 ID 持有），新增唯一写入口 `setTaskHistoryOtherOpen`；`TaskHistory.vue` 改为 computed 读面，`toggleOther(roundId)` 复用既有 `toggleHistoryRound`（同一开合规则），`taskId` 观察器只清 `openRounds` 与子详情，不再清父态。
- 组件随任务切换重建不影响会话态；子详情仍按 338 一律清空；轮次数据仍取新画师真实快照（不保留旧统计/来源项）。

### 红态 → 绿态

红（`m5-r5-e02-before.txt`，改前跑新断言）：

```text
Expected: "1"
Received: "0"
Locator: …getByTestId('task-history-detail-8').getByTestId('other-sources')
> 180 |   await expect(reopened).toHaveAttribute('data-open', '1');
```

绿（`m5-r5-e02-after.txt`）：

```text
ok 1 … › 339 历史面：跨画师重新打开同一旧轮次，内层「其他来源」父组仍展开、子详情重置 (753ms)
1 passed (2.7s)
```

用例构造与审核反例同形：任务 3 与任务 1 共用同一 `roundId 8`，两侧快照都含真实 K；先开父组 + K 详情，切任务后旧轮按 327 收起，重新展开同一旧轮 8 → 父组 `data-open=1`、子详情 0。

### 影响文件:行

- `src/web/shell/store.js:41-43`（`historyOtherOpen`）、`:212-215`（`setTaskHistoryOtherOpen`）
- `src/web/dashboard/TaskHistory.vue:99-102`（computed 读面）、`:109-117`（切换只清轮次与子详情）、`:162-164`（`toggleOther`）
- `tests/e2e/dashboard/task-other-sources.spec.js:160-183`（跨画师同一旧轮次）
- `tests/e2e/dashboard/_task-payload.js:56-59、:117-126、:134-138`（任务 1/3 共用 roundId 8 的真实低频记录）

---

## R2-B03 · 来源完整排序非单一权威，已有真实展示分歧

### 原件原文

**G-CAND-354**（`S04-PG74=A`，即 seq 340）：

> [0] 用户明确选择S04-PG74=A：在全UI统一「其他来源」总分组中，若没有更具体局部Locked规定其他排序方式，多个已正式接入、通过验收、且确有当前画师任务/轮次真实记录的低频来源，**按正式登记的稳定来源顺序**上下排列，不因新活动时间、最近一次抓取、抓取量、完成状态或页面刷新而自动重新排序；保持G349的一来源一行。来源顺序必须取自正式可信的来源登记/配置，不可根据示例名称臆造实际登记优先级。

### 现象（二审实测，真库）

`source-order.js:19-22` 已有完整比较函数，但 `results.js:32`、`:51`、`:69` 各自组合排序，`:51` 缺次级比较。真实仓储 SQL BINARY 与 JS `localeCompare` 不同：

```text
stored participation = ["K1","K_1"]
orderSourceKeys      = ["K_1","K1"]
sourceOptions        = ["Y","P","D","K_1","K1"]
groups[0].sources    = ["K_1","K1"]
groups[0].participated = ["K1","K_1"]
```

`ResultsArtistGroups.vue:26` 直接 `participated.join()`，摘要与明细呈现两种来源序。

### 改法

- `results.js` 三处全部改调 `orderSourceKeys`：组明细（`:31`）、`participated` 摘要（`:51`）、筛选候选（`:67-68`）。文件内不再有 `sourceRank` 导入、不再有本地比较器或 `localeCompare`。
- 完整比较（登记序 → 来源键）只存在于 `source-order.js:22-25`；来源键不限定单字符，`K1`/`K_1` 走同一规则，结果不依赖仓储返回顺序。

### 红态 → 绿态

红（`m5-r5-e03-before.txt`）：

```text
✖ 340 来源完整排序单一权威：摘要与明细同序，来源键不限单字符（K1/K_1）
AssertionError [ERR_ASSERTION]: 340：participated 走 source-order 完整比较
  actual: [ 'K1', 'K_1' ]
expected: [ 'K_1', 'K1' ]
```

绿（`m5-r5-e03-after.txt`）：

```text
✔ 340 来源完整排序单一权威：摘要与明细同序，来源键不限单字符（K1/K_1）
ℹ tests 7
ℹ pass 7
ℹ fail 0
```

断言同时校验 `group.participated === group.sources.map(s => s.key)`（摘要与明细同序）与 `sourceOptions` 末两位同为 `['K_1','K1']`（候选同一规则）。

### 影响文件:行

- `src/server/crawl/results.js:31`（组明细）、`:51`（participated）、`:67-68`（筛选候选）
- `src/server/crawl/source-order.js:19-25`（完整比较唯一权威，注释补「调用方不再另写比较器」）
- `tests/integration/crawl/results-routes.test.js:131-155`（K1/K_1 真库反例）

---

## 对照表同步

`artifacts/B04/gen-m5-seq-table.py` 为手写映射（非自动派生）。本轮按实际代码/用例重定位并重生成 `artifacts/B04/m5-seq-table.md`：

| seq | 本轮更新 |
|---|---|
| 331 | 进度面 OSG 行号 `:41-47`→`:42-48`；补 `task-other-sources.spec.js:66`（304 低频字段集） |
| 336 | 补 `other-sources-state.js:45-58`（多开）、`TaskSourceProgress.vue:114-118`（进度面单开）、`task-other-sources.spec.js:118`（最近一轮面多开）、`:80`（进度面单开）；义务项注明局部优先 |
| 337 | 补 `other-sources-state.js:54-58`、`TaskSourceProgress.vue:150-152`、`task-other-sources.spec.js:118/80` |
| 338 | 子详情清空落点改 `TaskSourceProgress.vue:129-131`、`TaskHistory.vue:112-116`、`other-sources-state.js:60-62`；用例 `:66`→`:80`，补 `:160` |
| 339 | 父组落点改 `other-sources-state.js:22-41`、`store.js:40/208-210/43/213-215`、`TaskHistory.vue:99-102`；用例补 `:80`、`:136`、`:160` |
| 340 | 落点改 `source-order.js:22-25` + `results.js:31/51/68`；补 `results-routes.test.js:131` |

连带重定位（`results.js` 行数变化导致）：347 `:110`→`:109`、361 `:102-103`→`:100-101`、364 `:98-101`→`:94-98`、365 `:98-105`→`:100-101`、341 `:113-127`→`:112-126`、346 `:90-91`→`:89`、347 `:84-90`→`:83`、445 `:127`→`:126`、378 `store.js:45-52`→`:48-55`、359 `:50`→`:53`、366 `:48`→`:51`、383 `results-routes.test.js:159`→`:185`。

自检（实际输出）：

```text
rows parsed = 121
loc with line numbers = 343
issues = 0
status = {"in":121}
duplicate seq = []
loc-with-note checked = 177  zero-token-hit = 0
```

---

## gate 实际输出

完整记录：`artifacts/B04/evidence/m5-r5-gate.txt`。

```text
== node --test ==
ℹ tests 871
ℹ pass 870
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0

== node tools/verify-batch-plan.mjs ==
PASS V1–V7

== node tools/verify-schedule.mjs ==
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

== node tools/verify-batch-table.mjs B04 ==
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

== node tools/verify-readers.mjs ==
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=827

== 代码扩展名体积扫描（Get-ChildItem src,tests）==
code_files=332
over20000=0
max=19946 B D:\program files\tools\codeg-YDP\src\server\main.js

== npm run build (vite build) ==
✓ built in 13.97s

== npx playwright test ==
  217 passed (1.1m)
```

新增公开面均有生产消费者：`createOtherGroupOpen`（TaskSourceProgress）、`setTaskHistoryOtherOpen`（TaskHistory）、`progressSourceAfterTaskSwitch`（TaskSourceProgress）。`verify-readers` keys 825→827，两条新键均非零读者。

断言只增不减：新增单测 1 条、集成 1 条、e2e 3 条；progress 面 K/Q 同时展开的两条**错误期望**改为单开，并在最近一轮面新增等价多开断言（G350/G351 覆盖未减）。未新增 skip、未放宽任何既有断言。

---

## 五项逐条表态

| 最高要求 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | 成立 | R2-B01/02/03 均有红→绿可运行证据（`m5-r5-e01a/e01b/e02/e03` 四对文件）；对照表 121 行重定位后 `issues=0`、`zero-token-hit=0`；`node --test` 871 例 0 fail、`npx playwright test` 217 passed |
| 2 模块化 | 成立 | 领域逻辑留在 `task-state.js`/`other-sources-state.js`，UI 只消费；无新层；代码扩展名 `over20000=0`，最大文件 `main.js` 19946 B |
| 3 禁止补丁套补丁 | 成立 | 单开规则只在 `task-state.js` 单键 + 进度面 `toggle` 一处；父组开合只有 `createOtherGroupOpen` 一处；完整来源比较只有 `orderSourceKeys` 一处，`results.js` 三处全部改调、无本地比较器 |
| 4 不给不存在的东西加判定 | 成立 | 未新增无调用方公开面（3 条新导出均有生产读者）；未加重复校验/不可达分支/回退；未新增 skip 或条件断言 |
| 5 修改空间、同事实单一表示 | 成立 | 进度面「哪个次级来源展开」由两个结构（`openSource` + `otherExpanded`）收敛为一个 `expandedKey`；历史父态从组件内复制改为会话态唯一表示；来源序不再在四个位置各写一遍 |

M5 FIX R5 DONE closed=3/3 tests=871/870/0 size=count0
