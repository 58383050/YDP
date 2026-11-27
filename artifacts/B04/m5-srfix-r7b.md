# B04 M5 整改 r7b 收口报告

记录时间 2026-11-14；cwd = 仓库根。判据 = 项目最高要求五项（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。

本单只关闭三条阻断（B03 → B01 → B02），不重做全仓勘察。每条「改前红 → 改后绿」两段实际输出分别存 `artifacts/B04/evidence/m5-r7-<b01|b02|b03>-before.txt` / `-after.txt`，改法落地即落盘。行为级红绿态用 Playwright e2e DOM 断言，未搭 VNode/SFC 编译探针。

---

## B03 五项无外部消费者的模块导出

### 现状
`src/server/platform/adapters/{danbooru,pixiv,yandere}.js`、`src/server/identity/{identify,societies}.js` 五个模块级 `export` 均无外部消费者：三个 `*_ORIGIN` 常量只作同文件默认参数（`YANDE_ORIGIN` 同文件亦零使用），`identify` 仅 `identify.js:119` 同文件调用、`listForPanel` 仅 `societies.js:21` 同文件调用。属第 4 项「放无调用方的公开面」。

### 改法
- `DANBOORU_ORIGIN` / `PIXIV_ORIGIN`：`export const` → `const`（仍作 `createDanbooruClient` / `createPixivClient` 默认参数）。
- `YANDE_ORIGIN`：整行删除（同文件零使用，不留死常量）。
- `identify` / `listForPanel`：去掉 `export`，降为文件内私有函数，保留原调用点。
- 不新增任何调用点，不用 `export *`，不新建文件/兼容层。

### 红绿对照（命令 + 实际输出）
```
$ grep -rn "export const DANBOORU_ORIGIN\|export const PIXIV_ORIGIN\|export const YANDE_ORIGIN\|export function identify\|export function listForPanel" src tests
（改前）命中 4 行；字面模式漏 `export async function identify` → 校正命令
$ grep -rnE "export (const (DANBOORU_ORIGIN|PIXIV_ORIGIN|YANDE_ORIGIN)|async function identify|function listForPanel)" src tests
（改前）命中 5 行，五项全部在列
（改后）字面命令 0 命中（grep exit=1）；校正命令 0 命中（grep exit=1）
$ node --input-type=module -e "import …; console.log('SMOKE OK', …every(f=>typeof f==='function'))"
SMOKE OK true
```
外部消费者核验：`main.js:8-9` 只 import `createIdentifyRoutes` / `createSocietyServices`；`query.js:85` 的 `societies.listForPanel()` 是注入对象的方法，非模块级导出消费者。全文见 `m5-r7-b03-before.txt` / `m5-r7-b03-after.txt`。

### 是否违反第 2—5 项
不违反。第 2 项：改动只在各自文件内，依赖单向不变，领域逻辑不受影响，未新增 >20 KB 文件。第 3 项：只删公開修饰符/死常量，无覆写、旁路、兼容层。第 4 项：正是消除五个「无调用方公开面」，`verify-readers` 末段 `PASS ZERO-READER keys=823`。第 5 项：一个符号一件事，去 export 不改调用关系，改动局部。

---

## B01 进度面低频来源「当前标题」滚动显隐（seq331／332，G304[2]）

### 现状
主来源标题 `TaskSourceProgress.vue:13-25` 已绑 `v-scroll-visibility="headScrollGetter(s.key)"`（`:150-154` 的 getter 只在 `expandedKey === key` 时返回滚动容器）；但低频来源交给 `OtherSourcesGroup.vue` 的 `.osg__row`（`:26-35`）没有任何指令，父组件也没把滚动容器传下去。隐藏态 class = `sv-hidden`（`src/web/shell/scroll-visibility.js`）。

### 改法
- `OtherSourcesGroup.vue:27` `.osg__row` 绑 `v-scroll-visibility="rowScrollGetter(item.key)"`；`:54` 复用 `directives:{scrollVisibility}`（复用 shell 单一实现）；`:62` 新增函数 prop `headScrollGetter`（不存「当前来源」状态）；`:70` `rowScrollGetter(key)` 按 `item.key` 调用；`:119` 加 `.osg__row.sv-hidden` 隐藏样式（透明保持布局，不改正文高度/滚动位置）。
- `TaskSourceProgress.vue:46` 把既有 `headScrollGetter` 下发给 `OtherSourcesGroup`。
- 单一权威不变：当前展开来源仍只由 `TaskSourceProgress.expandedKey` 决定；`OtherSourcesGroup` 只按 key 取容器，不存第二套状态；无整组共用显隐、无 sticky/overflow 冒充、无第二套开合状态机。
- 行为级红态：`tests/e2e/dashboard/task-other-source-scroll.spec.js:22` 展开低频 K 后下滚 `[data-testid="task-detail-scroll"]`，断言 K 得 `sv-hidden`、Q 不受牵连、上滑移除、回页顶常显。

### 红绿对照（命令 + 实际输出）
```
$ npx playwright test tests/e2e/dashboard/task-other-source-scroll.spec.js --project=chromium --reporter=line
（改前）Expected pattern: /sv-hidden/  Received string: "osg__row"  →  1 failed（进程退出码=1，RED）
（改后）1 passed (2.8s)  →  进程退出码=0（GREEN）
（末段键名收敛后复跑）1 passed (2.7s)
```
全文见 `m5-r7-b01-before.txt` / `m5-r7-b01-after.txt`。回归：`tests/e2e/dashboard/task-other-sources.spec.js` 家族 18 例全绿。

### 是否违反第 2—5 项
不违反。第 2 项：指令实现只在 `shell/scroll-visibility.js` 一处，`OtherSourcesGroup` 被动接收函数，依赖单向（父→子），大小 count=0。第 3 项：复用既有指令与既有 `headScrollGetter`，无第二套实现、无覆写。第 4 项：prop 有真实下发方（`:46`），无不可达分支、无对上层已保证不变量的重复校验。第 5 项：当前来源判定只在 `expandedKey` 一处，低频/主来源标题共用同一 getter 语义，一处改动即可。

---

## B02 切任务加载空窗销毁组件、主来源详情继承失效（seq338／339）

### 现状
`TasksPage.selectTask:136` 改选任务先 `detail = null` → `TaskDetail.vue:17` 的 `v-if="detail"` 卸载来源子组件；重建后 `TaskSourceProgress.created()` 走 `initialSourceOpen`、`TaskLastRound` 把展开键置 `null`，原实例 `taskId` watcher 随实例消失，旧展开键无法传递。二审实测 `afterReconstruction=null`，期望沿用 `"P"`。

### 改法
- 「当前展开主来源键」放入既有会话态单一权威：`src/web/shell/store.js:45` `taskUi.mainSourceOpen`（按面 `progress`/`lastRound` 各一份，与 `otherOpen`/`historyOtherOpen` 同属一套会话态，不新建第二套）；`:219-221` `setTaskMainSourceOpen` 为唯一写入口。
- `src/web/dashboard/other-sources-state.js:48-61` `createMainSourceOpen(surface)`：共享 mixin，单一字面量 computed 名 `expandedKey`，get/set 读写会话态，只按 `surface` 分会话槽（同构于已通过的 `createOtherGroupOpen:22-41`）。
- `TaskSourceProgress.created():122-131`：读会话初值，`previous===null → initialSourceOpen(sources)`，否则 `progressSourceAfterTaskSwitch(previous, sources)`（异常优先→同类继承→低频清空，判定仍在 `task-state.js`）。
- `TaskLastRound.created():86-93`：`lastRoundSourceAfterTaskSwitch(this.expandedKey, mainSources.map(s=>s.key))`。
- `detail = null` 三处（`TasksPage.vue:136/182/200`）原样保留，不去掉/不改保留旧详情、不「等新详情到达再重放旧组件」；不在 `TasksPage` 加专用分支。
- 行为级红态：`tests/e2e/dashboard/task-main-source-inherit.spec.js:36`（进度面 P 跨 1→3 继承 + 任务2 异常优先 Y）、`:58`（最近一轮面 P 跨 3→1 继承 + G352 低频子详情清空）；载荷经后注册路由只清任务 1/3 的 Y 可信异常，与二审复现口径一致。

### 红绿对照（命令 + 实际输出）
```
$ npx playwright test tests/e2e/dashboard/task-main-source-inherit.spec.js --project=chromium --reporter=line
（改前）2 failed —— 两处 aria-expanded Expected "true" / Received "false"（进程退出码=1，RED）
（改后）2 passed (3.7s)  →  PIPE_EXIT=0（GREEN）
（末段键名收敛后复跑）2 passed (3.4s)  →  PIPE_EXIT=0
```
全文见 `m5-r7-b02-before.txt` / `m5-r7-b02-after.txt`。

### 是否违反第 2—5 项
不违反。第 2 项：会话态落既有 `store.js`/`other-sources-state.js`，依赖单向（组件→mixins→store→task-state 领域层），领域判定可脱离 UI 单测，未新增层。第 3 项：同一业务规则（当前展开主来源键）只有一个权威 `taskUi.mainSourceOpen`，`toggleSource`/`sourceAfterTaskSwitch` 等判定仍只在 `task-state.js`，无覆写/旁路/兼容层，`detail=null` 原样保留。第 4 项：两个真实消费面（progress/lastRound）共用一份 mixin，无空挂公开面、无重复校验、无不可达分支、无「以后可能」回退。第 5 项：两组件共享一个 mixin、同一个键名 `expandedKey`，切换规则改 `task-state.js` 一处即可，同一事实不在多处重复表示。

---

## 末段 gate 复核发现并修正的一处自引入回归（第 4 项）

跑 gate 时 `verify-readers` 曾报 `FAIL ZERO-READER hits=1`：`createMainSourceOpen.computed.keyName (other-sources-state.js:51) src=0 tests=0`。核因：我最初把 computed 的**键名**也参数化（`createMainSourceOpen(surface, keyName)` 用 `[keyName]: {...}`），`collectKeys()`（`tools/verify-readers.mjs:130-141`）把该动态 `Identifier` 解析成字面量 `keyName`，产出一个无人读取的幻影公开键 —— 这是我 B02 改动引入的真实第 4 项 smell，不是校验器误报；r1–r7 历次 `verify-readers` 均 PASS。92 条 `TEST_ONLY` 与未跟踪的 `error-report.js` 是既有登记项，非阻断、非本单改动。

**改法**（按 `createOtherGroupOpen` 同构收敛，不靠白名单、不改校验器）：去掉 `keyName` 参数，`createMainSourceOpen(surface)` 用单一字面量名 `expandedKey`；`TaskSourceProgress`/`TaskLastRound` 的 mixin 调用去掉键名实参；`TaskLastRound` 内部 `openSource` 统一改名为 `expandedKey`。只按 `surface` 分会话槽，少一个可变轴；`verify-readers` 复跑 `PASS ZERO-READER keys=823`（`ZERO_READER 0`）。行为不变，B01/B02 定向 spec 与全量 e2e 复跑仍绿（见各 `-after.txt` 末段复核节）。此收敛仍满足第 2—5 项：单一 mixin、单一键名、单一权威，改动集中、无新增层。

---

## seq 表同步（`artifacts/B04/m5-seq-table.md`）

- 受影响 seq331／332／338／339 的 `loc` 更新到真实声明行（B01 指令绑定、B02 会话态落点/重建判定，grep -n 实测）。
- 二审观察项：seq361 `src/server/search-match.js:90-93` → `90-92`；seq430 滚动容器 → `src/web/dashboard/ResultsPage.vue:16`。
- 表头「证据执行」Playwright 计数 217 → 220（含 r7b 新增 3 例）。
- 终检：`ROW_COUNT=121`、`ALL_LOC_PARSEABLE=true`、`BAD=0`；逐条复核 store.js 40/45/48/213-215/219-221/224-226、TaskHistory.vue 99-102/112-116、ResultsPage.vue 113/348-350、createMainSourceOpen 48-61、TaskLastRound.vue 86-93 均与真实行号一致。

---

## gate 终局实际汇总（2026-11-14，改法全部落地后）

```
$ node --test
ℹ tests 871
ℹ pass 870
ℹ fail 0
ℹ skipped 1
ℹ todo 0

$ node tools/verify-batch-plan.mjs        PASS V1–V7                              (exit=0)
$ node tools/verify-schedule.mjs          PASS SCHEDULE（55 项 / 1120 条 / 后发 19）(exit=0)
$ node tools/verify-batch-table.mjs B04   PASS BATCH-TABLE B04                   (exit=0)
$ node tools/verify-readers.mjs           PASS ZERO-READER keys=823              (exit=0)

$ 代码扩展名 >20000 B 扫描（src/tests）    GT20000_COUNT=0

$ npm run build
  ✓ 580 modules transformed.  ✓ built in 14.36s   (BUILD_EXIT=0)

$ npx playwright test --project=chromium --reporter=line
  220 passed (1.1m)   (PLAYWRIGHT_EXIT=0)
```

- `node --test` 0 fail；四条校验器末行全 PASS；代码扩展名 >20 KB count=0；`npm run build` 绿；`npx playwright test` 全绿。
- 边界：只改 `src/`、`tests/`、`artifacts/B04/m5-seq-table.md`、`artifacts/B04/evidence/m5-r7-*`、`artifacts/B04/m5-srfix-r7b.md`；未动 `fill.json`／`rule-table.md`／`ledger/`／`AGENTS.md`／`HANDOFF.md`；未新建补丁文件或兼容层。

三条阻断全部关闭，五项最高要求逐条自证成立，gate 全绿。
