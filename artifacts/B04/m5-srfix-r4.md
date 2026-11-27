# B04 M5 施工一审 r4 FAIL/2 整改 r4

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

范围：只做一审 r4 的 M5R4-E01／M5R4-E02。二审 5 条、前两轮 6 条**未触碰**。

基线：`FILES=347 TOTAL_BYTES=2504612 MANIFEST_SHA256=80ece869…3b0b`。
终态：`FILES=349 TOTAL_BYTES=2511654 MANIFEST_SHA256=ec1c0796fd7d27531bfd12bc4b7b197111cfb54d0424250351455692f7b36bcd`。
差异：+2 文件（`src/web/dashboard/other-sources-state.js`、`tests/unit/web/other-sources-state.test.js`）。

---

## E01 · seq 339 任务面「其他来源」父组未跨对象继承

### 现象（一审实测）

任务 3（真实低频 K/Q）展开父组后切到另一个有低频的任务，`data-open` 由 1 变 0；
「当前任务进度」与「最近一轮成果」两面同错。

### 根因（比一审记录更深一层）

一审只看到 `TaskSourceProgress.vue` / `TaskLastRound.vue` 的 `taskId()` 里 `otherOpen = false`。
实测发现即使删掉这两行也不会继承：`TasksPage.vue:136` 在改选任务时先 `this.detail = null`
（272/278：旧任务数据不得冒充新选择），`TaskDetail.vue:17` 的 `v-if="detail"` 随即销毁整棵详情子树，
两个组件的 `data` 一起消失——**状态不能存在会被卸载的组件里**。

### 改法

| 位置 | 改法 |
|---|---|
| `src/web/shell/store.js:39-41` | 新增 `taskUi.otherOpen = { progress: false, lastRound: false }`——按面各持一份的会话值（`resultsUi.otherOpen` 同型，成果页已有先例） |
| `src/web/shell/store.js:204-207` | `setTaskOtherOpen(surface, open)` 唯一写入口（沿用 `setTaskSelection` 等同族函数风格） |
| `src/web/dashboard/other-sources-state.js:1-49`（新） | 任务面「其他来源」会话状态的**唯一实现**：`createOtherSourcesState(surface)` 提供 `otherOpen` 计算属性（读写 store）、`toggleOther`、`toggleOtherItem`、`applyOtherSourcesSwitch`；`otherDetailsAfterSwitch` 按容器类型清空子详情 |
| `TaskSourceProgress.vue:54,67,115-119` | 改用 `mixins: [createOtherSourcesState('progress')]`；`taskId()` 只调 `applyOtherSourcesSwitch()`，不再改写父组 |
| `TaskLastRound.vue:59,69,120-127` | 同上（`'lastRound'`） |
| `TaskHistory.vue:71,104-111` | 子详情走同一个 `otherDetailsAfterSwitch`；父组按轮次持有，切换后旧轮次对象整体替换（327 轮次全收起），键已不存在，故随轮次集合清空——这不是 G353 的第二份判定（339 [4] 保留 G340—G344 历史轮次局部 Locked） |

**取值理由（不照抄一审参考式）**：一审建议 `otherOpen = this.otherOpen && this.sources.some((s) => !s.main)`，
该式在新对象没有低频来源时把状态强制改成 `false`，与派单要求「即使新对象没有任何真实低频来源，仍应保持同一种展开状态」冲突，
也与原文 339 [3] 的「按 G348 直接隐藏整组，而不是保留无数据的展开容器」不同——隐藏是**渲染**层面的 `v-if`，
不应反过来改写用户设定的开合值。因此实现为「切换时一律不改写父组值，只由用户点击改变」：
已展开仍展开、已收起仍收起（不强制打开）、无低频时整组隐藏但值保留。

**三面一致的落点**：判定只有一处（`other-sources-state.js`）；进度／最近一轮由同一 mixin 工厂提供，
历史面只调用同一模块的 `otherDetailsAfterSwitch`，不再各写一份。

### 红态 — `artifacts/B04/evidence/m5-r4-e01-before.txt`

把旧实现（组件内 data＋切换无条件 `otherOpen = false`）放回两个任务面后：
```
Expected: "1"
Received: "0"
14 × locator resolved to <section class="osg" data-open="0" ... data-testid="other-sources">
> 94 |   await expect(reopened).toHaveAttribute('data-open', '1');      ← 进度面
> 118|   await expect(reopened).toHaveAttribute('data-open', '1');      ← 最近一轮面
2 failed / 2 passed
```

### 绿态 — `artifacts/B04/evidence/m5-r4-e01-after.txt`

```
ok 3 … 336/337/338/339 低频子详情可同时展开；切换对象后子详情重置、父组展开态继承
ok 4 … 339 最近一轮面：切到无低频任务再切回，父组展开态继承、子详情重置
4 passed
```
单测 `tests/unit/web/other-sources-state.test.js` 5 例全绿（含「两面各持一份」「切换后父组值不变、子详情清空」）。

**影响文件:行**：`src/web/shell/store.js:39-41,204-207`；`src/web/dashboard/other-sources-state.js:1-48`；
`TaskSourceProgress.vue:54,67,115-119`；`TaskLastRound.vue:59,69,120-127`；`TaskHistory.vue:71,104-111`；
`tests/e2e/dashboard/task-other-sources.spec.js:66-97（改）,99-121（新）`；`tests/unit/web/other-sources-state.test.js:1-65（新）`。

---

## E02 · 对照表 5 行证据未随整改更新

### 现象

`m5-seq-table.md` 的 331／332／338／339／354／355 仍只登记成果页与旧派生函数，未登记 r3 新增的任务面实现与用例；
两支行号校验器只验「行号有效／符号在切片内」，不验「义务段覆盖」，所以自检仍报 0 issue。

### 改法（改前 → 改后）

生成器 `artifacts/B04/gen-m5-seq-table.py` 是手写映射（非脚本派生）。本次逐行补：

| seq | 改前（摘要） | 改后（新增部分） |
|---|---|---|
| 331 | `results.js:29-31` ＋ `results-artist-groups.spec.js:72` | ＋`task-view.js:101-112（sourceKeys 合并三主＋快照＋统计）`、`TaskSourceProgress.vue:41-47（OtherSourcesGroup）`、`task-other-sources.test.js:35`、`task-other-sources.spec.js:34` |
| 332 | `ResultsArtistGroups.vue:46-52` ＋ 同上 | ＋`task-view.js:134-144（lastRoundSources 带 main）`、`TaskLastRound.vue:32-38（OtherSourcesGroup）`、`task-other-sources.test.js:45/54` |
| 338 | `ResultsPage.vue:113` ＋ 同上 | ＋`TaskSourceProgress.vue:118（applyOtherSourcesSwitch）`、`other-sources-state.js:44-46（G352 唯一判定）`、`task-other-sources.spec.js:66` |
| 339 | `ResultsPage.vue:349-351` ＋ `results-artist-groups.spec.js:126` | 按 E01 真实落点重写：`ResultsPage.vue:348-350`、`other-sources-state.js:23-32（G353 唯一判定）`、`store.js:40`、`store.js:205-207`；证据 `task-other-sources.spec.js:66` 与 `:99` |
| 354 | `search-match.js:62-70`、`pinyin-table.json` ＋ `search-match.test.js:44/70` | ＋`results.js:16-24（fieldsOf 保留字段类别）`、`search-match.js:75-85（matchesTerm 只对 pinyinNames 派生）`、`artist-panel/query.js:74-77（列表页只对 row.name 派生）`、`search-match.test.js:31` |
| 355 | `search-match.js:22-60` ＋ `search-match.test.js:50/56` | ＋`search-match.js:75-85`、`artist-panel/query.js:74-77`、`search-match.test.js:31` |

### 这次是怎么补的（避免下轮再漏）

1. 先按 seq 号在 `src/` 注释与 `tests/` 用例标题里全量检索，列出该 seq 的**全部**实现点与用例点（例如 338 命中
   `other-sources-state.js`、`ResultsPage.vue`、`TaskHistory.vue`、`TaskLastRound.vue`、`TaskSourceProgress.vue` 五处）；
2. 逐点 `grep -n` 取真实声明/使用行，写进生成器的 `CODE` 覆盖表与测试列（新增 `TI`/`TO` 两个测试文件常量）；
3. 重生成 `m5-seq-table.md`，跑两支自检；
4. 覆盖规则固定为：**服务端投影/判定 ＋ 每个消费面 UI ＋ 单测/集成/e2e 各至少一条**，任缺一条即不算 `in`。

**漏的原因与防线**：生成器映射是手写的，r3 新增任务面实现与测试时没有同步它；两支自检只保证「已写下的行号有效」，
无法发现「该写而未写」。因此下轮起，凡新增/改动 seq 的实现或测试，必须同时更新生成器映射，并在批次出口按上面第 1 步全量检索复核。

### 行号校验（改后实跑）

```
rows parsed = 121
loc with line numbers = 325
issues = 0
status = {"in":121}
duplicate seq = []
loc-with-note checked = 167  zero-token-hit = 0
```
（`issues=0`＝无越界、无空行/注释行错指、测试列均落在 `test(` 声明行；`zero-token-hit=0`＝每个带注记的代码位置都能在切片内找到该符号。）

**影响文件:行**：`artifacts/B04/gen-m5-seq-table.py`（常量 15-16、六行 rows、`CODE` 六项）；`artifacts/B04/m5-seq-table.md`（重生成）。

---

## Gate 实际输出

完整输出：`artifacts/B04/evidence/m5-r4-gate.txt`。

| # | 命令 | 结果 |
|---|---|---|
| 1 | `node --test` | `tests 869 / pass 868 / fail 0 / skipped 1` |
| 2 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 3 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 4 | `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`（已实现 106 / 未实现 205 / 待依赖 4） |
| 5 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=825` |
| 6 | 单文件体积（代码扩展名 >20000 B） | `code-ext count=0`（唯一超限为 `pinyin-table.json` 数据字典） |
| 7 | `node node_modules/vite/bin/vite.js build` | `✓ 579 modules`，`index-D4Ke0dVK.js 299.01 kB` |
| 8 | `npx.cmd playwright test` | `214 passed (1.1m)` |

环境说明：Git Bash 下 `npm.cmd`/`npx.cmd` 因 cmd.exe 不继承 PATH 报 `'node' 不是内部或外部命令`，
故 build 用 `node node_modules/vite/bin/vite.js build`、e2e 在 PowerShell 下 `npx.cmd playwright test`；
与 `npm run build` / `npx playwright test` 同一条命令链，不涉及代码或配置改动。

---

## 五项逐条表态

| 项 | 本轮自证 |
|---|---|
| 1 功能完整 | E01 红→绿两段实际输出（两面各一条反例）；E02 六行补齐「实现点＋用例点」，行号自检 0 问题；新增 5 条单测、1 条 e2e，`node --test` 869 例 0 fail、e2e 214 passed |
| 2 模块化 | 新增 `other-sources-state.js` 49 行纯 web 层状态模块，无服务端/UI 框架耦合（单测直接调方法，不挂 Vue 实例）；依赖单向 web→store；代码扩展名 >20 KB count=0 |
| 3 禁止补丁套补丁 | 「其他来源」状态判定只有 `other-sources-state.js` 一处；两个任务面共用同一工厂，历史面复用同一清空函数；旧的两份组件内 `otherOpen/otherExpanded`＋两个 `toggle*` 方法是**删除**而非并存 |
| 4 不给不存在的东西加判定 | 未加 `sources.some((s) => !s.main)` 之类的强制收起分支（那会是不可达/错误判定）；`setTaskOtherOpen` 有唯一真实调用方；`otherDetailsAfterSwitch` 两个分支各被真实调用（任务面数组、历史面对象） |
| 5 修改空间／单一表示 | 父组开合只在 store 一处表示，UI 只读；新增来源或新任务面只需调用同一工厂，不改判定；六行对照表证据同步更新，避免「实现已变、证据未变」的二次漂移 |

---

## 未做与边界

- 二审 5 条、前两轮 6 条未触碰。
- 观察项（O-01…O-10）本轮未处理。
- 历史面的父组开合随轮次集合清空：339 [4] 保留 G340—G344「历史轮次单独多开和按源展现不变」，
  且切换后旧轮次对象已被替换（327），无可继承的父组对象；报告已注明，未另写一份判定。
- `artifacts/B04/fill.json`、`artifacts/acceptance/*.csv`、`ledger/`、`AGENTS.md`、`PLAYBOOK.md`、`HANDOFF.md` 均未修改。

M5 FIX R4 DONE closed=2/2 tests=869/868/0 size=count0
