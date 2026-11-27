FINAL: PASS/0

# B04 · M4 施工一审 r2（整改 r1 后复核）· 只读审核报告

判据基线＝项目最高要求五项原文（照抄 `AGENTS.md` 顶部 / 派单 §0，2026-11-04 定；PASS 须五项同时成立）：

1. **功能完整**：每条规则落地且有可运行证据（`文件:行`、测试用例名、`命令 + 实际输出`）。勾选表终态只在 B00—B12 全部完工后一次性判定，不作单批收口条件。
2. **模块化**：依赖单向、职责分层、领域可脱离 UI 测试；单文件 ≤20 KB。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0. 审核纪律与基线

- **只读**：除本报告外未写任何仓库文件。全部核查为 `node -` stdin 只读脚本、`Grep`、`Read`、`stat`/`find`（mtime）、`tail`/`grep`（证据文件），无落盘、无临时文件。
- **判据不是报告自洽**：以 `artifacts/B04/rule-table.md:99`（seq 272 ＝ `G-CAND-286` 原文义务段与 `验:` 列）、`artifacts/B04/construction-plan.md` §5/§9/§14、`ledger/BATCH_PLAN.md:218/:247`（段级最严）、`ledger/DECISION_LEDGER.md`（D005/SUP 独立）为准；`m4-report.md` 与 `m4fix-labels-scan.cjs` 只作核对对象，不作判据来源、不采信自述。
- 未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。
- 证据逐字核：`artifacts/B04/evidence/m4-node.txt`、`m4-e2e.txt`、`m4-sup.txt`（含各自「整改 r1」追加节）。
- 上轮结论见 `artifacts/B04/m4-first-review-r1.md`：`FINAL: FAIL/2`＝`M4-R1-E01`（seq 272 整行误判「已实现」）、`M4-R1-E02`（`labels.js:144/:243` 两处无调用方公开导出）。

---

## 1. 结论

**PASS/0**。r1 两条阻断均关闭，整改未引入新阻断，独立计数、证据链、去向、回归、gate 复跑、五项逐条全部核过。无阻断项（`M4-R2-E01…` 本轮为空）。

- **E01 关闭**：整改方走 r1「应改」给出的第二路线（补点名 e2e／样本断言证据），而非降级。新增 3 条 e2e 真实驱动义务段 (1)(2)(3)，生产行为本就单一存在（非本轮新造实现、非改旧用例名充数），seq 272  legitimately 回到 `已实现`；独立计数由 r1 的 **38/48** 恢复为 **39/47**。
- **E02 关闭**：删除 3 个无调用方导出、`HISTORY_EMPTY` 降为模块内常量；以比自扫脚本更严的方法独立复扫，`ZERO_READER=0`、无悬空导入，结论可信（非仅自述）。
- **回归干净**：r1 报告之后 `src/**`+`tests/**` 仅 `labels.js`、`task-page.spec.js` 改动；`fill.json`／`rule-table.md`（判定字段）未动；改动集合＝声明的整改集。
- **gate 复跑全绿**：`node --test` 798/797 pass/0 fail/1 skip、size=0、四校验器 PASS、e2e 39 passed、SUP node 6 + e2e 5 passed。
- 五项同时成立 → PASS。本报告为一审 r2 PASS，按协作细则须一审 PASS 且候选一致后方可二审；且按最高要求 1 第一段，本结论不构成批次收口、不构成 G 行终态判定（终态随第二段统一执行）。

---

## 2. E01 关闭核查（派单 §2.1）—— 成立

### 2.1 三条新 e2e 与 272 原文义务段逐段对照

`rule-table.md:99` 三义务段 + `验:` 列（(1) e2e 断言、(2) 样本断言、(3) 如实提示）。实产 3 例（`tests/e2e/dashboard/task-page.spec.js`）：

| 义务段 | 用例（`文件:行`） | 实际断言 | 通过证据 | 是否对上原文 |
|---|---|---|---|---|
| (1) 切走再返回：恢复所选任务＋搜索文本＋状态筛选，不自动跳转、不换选 | `:238`「272 切走再返回任务页：恢复所选任务、搜索与筛选，不自动跳转不换选」 | 选任务 #1 → 填搜索「乙」→ 筛选 `all` → 点 `dashboard-tab-ports`（断言 `port-monitor-page` 可见）→ 点回 `dashboard-tab-tasks` → `toHaveURL(/#\/dashboard$/)`（不自动跳深链）＋`task-detail-id`=任务 #1（不换选）＋`task-search`=乙＋`task-filter`=all（恢复） | `m4-e2e.txt` [37/39] | 对上：`RESTORE_SELECTED_ARTIST_AND_EXACT_TASK_SEARCH_AND_FILTER_ON_TAB_RETURN`／「不自动清空或自动选中另一个任务」 |
| (2) 返回呈真实最新状态，不复制旧视觉残留 | `:257`「272 返回后呈现真实最新状态：按当前数据重取，非离开前视觉残留」 | 先断言 `轮次 #11` → 离开期间 `page.route('**/api/dashboard/tasks/1')` 把真实详情改为 `id:14` → 返回断言 `轮次 #14`（实时重取，非 #11 残留） | `m4-e2e.txt` [38/39] | 对上：`LIVE_TASK_STATE_REFRESH`／「不得复制旧的视觉结果冒充当前结果」；拦截返回的是受控样本（round #14），满足/强于 `验(2)` 的样本断言 |
| (3) 不可访问如实提示，不冒充成功 | `:275`「272 返回时任务已不可访问：如实提示不可用，不冒充成功」 | 离开期间 `page.route` 返回 404 → 返回断言 `task-detail-unavailable` 可见，选中不变 | `m4-e2e.txt` [39/39] | 对上：「如实提示不可用/状态未知，不删除筛选、不切换任务」 |

e2e 输出（`m4-e2e.txt:70—118`）：`✓ built in 14.27s`、`BUILD_EXIT=0`、`Running 39 tests using 6 workers`、`[37/39]…[39/39]` 三条点名 272、`39 passed (14.4s)`、`E2E_EXIT=0` —— 为本轮 build 后真实输出，非只写结论。

### 2.2 「是否只是把 deep-link 用例改名充数」—— 否

- 原深链用例仍在 `task-page.spec.js:223`「§5.4 深链 #/dashboard/task/:id 与 openTarget：落到真实任务详情；不可用任务如实提示」，在 `m4-e2e.txt` [36/39] 独立通过，未被改写、未被重命名。
- 3 条新例是**新增**（文件 `:236—286`），交互形态不同：页签切换（`dashboard-tab-ports`↔`dashboard-tab-tasks`）、`page.route` 改写真实详情响应、404 注入、搜索/筛选恢复断言；不是 `window.location.hash` 改深链那条。全仓用例名点名 272 的 e2e 由 r1 的 0 条变为 3 条。

### 2.3 生产行为真实、单一（补证据而非补实现）

核查确认 3 例驱动的是既有单一实现，不是为本轮搭的旁路/第二套：

- `DashboardPage.vue:25` `<TasksPage v-if="tab === 'tasks'" :route="route" />` → 切到 ports 卸载、返回重挂载。
- `TasksPage.vue:105—109` `mounted()` 由 `store.js` 的 `taskUi.selectedTaskId` 恢复选中 → `selectTask(id)`（`:129`）→ `setTaskSelection(id)` + `loadDetail(id)`。
- `TasksPage.vue:161—173` `loadDetail` 对 `/api/dashboard/tasks/${id}` 发真实 GET；404 → `detail=null`、`unavailable=true`。
- `TaskGroups.vue:18/:23` 搜索/筛选 `:value` 绑定 store 支持的 `taskUi`（重挂载后不丢）；`store.js:35/:169—183` 为会话态唯一持有者。
- `TaskDetail.vue:72` 渲染 `data-testid="task-detail-unavailable"`。

r1 原文已承认「段 (2) 的 SSE 接线虽真实存在，但三份证据中无一条通过用例断言」——本轮缺口本就是「证据」而非「实现」。补齐点名 e2e／样本断言正是最高要求 1 第一段①「落地有可运行证据」的正解，且 `m4-report.md:18`（§0 自设翻判「点名该 seq 的 e2e 用例」）口径亦满足。**E01 关闭。**

---

## 3. E02 关闭核查（派单 §2.2）—— 成立

### 3.1 逐名独立复扫（`src/**`+`tests/**`，`.vue` 计入），不靠自述

以 `node -` stdin 独立实现（非调用 `m4fix-labels-scan.cjs`），`labels.js` 本体排除（`path.resolve` 正确排除），枚举 `^export (?:const|let|var|function|class) NAME`＝**96** 个导出，扫 279 个文件：

```
FILES=279 (labels.js excluded? true)
EXPORTS=96  ZERO_READER=0 []
DEAD EVENT_RESULT=0  HISTORY_PAGE_SIZE=0
BARE_EVENT_KIND_TOKENS=0  DANGLING_IMPORT=0
HISTORY_EMPTY exported=false  external_refs=0 []
HISTORY_TITLE_WITH_EMPTY readers=["src\\web\\dashboard\\TaskHistory.vue"]
```

- **零读者＝0**：96 个导出逐名 whole-word token 扫描，无一零读者。另以更严的「`import {…} from '…labels.js'` 具名绑定」复核：脚本报 6 个「未具名绑定」（`TABS`、`MAIN_GROUP_TITLES`、`EVENT_KIND_LABELS`、`KPI_LABELS`、`TASK_SEARCH_PLACEHOLDER`、`SPLIT_HANDLE_LABEL`），系解析跨多个 import 块的已知脆性；逐行 dump 逐一证实均为真实生产读者（如 `DashboardTabs.vue:31` `import { TABS }`、`TaskRoundSummary.vue:37` `import { KPI_LABELS }`、`TasksPage.vue:56` `import { SPLIT_HANDLE_LABEL }`、模板 `:25` 用 `SPLIT_HANDLE_LABEL` 等），`NO_PROD_IMPORT_READER=0`、`TEST_ONLY_IMPORT_READER=0`。故 96 个导出全部有生产读者。
- **删除项无残留**：`EVENT_RESULT`、`HISTORY_PAGE_SIZE` 全仓 `src`+`tests` 命中 0；裸 `EVENT_KIND` 精确 token 命中 0、悬空 import 命中 0。此前一次宽扫报「2 文件命中」经精确定位为 `_` 后缀存活导出（`PortCardDetail.vue` 的 `EVENT_KIND_REQUEST`/`EVENT_KIND_EXIT_CHECK`、`TaskFailureTimeline.vue` 的 `EVENT_KIND_LABELS`），非被删的裸符号 —— 无破坏、无悬空引用。
- **`HISTORY_EMPTY` 确为模块内**：`labels.js:239` `const HISTORY_EMPTY = '暂无记录'`（未导出）、全仓外部引用 0；唯一消费者 `labels.js:240` `HISTORY_TITLE_WITH_EMPTY`，其真实生产读者为 `TaskHistory.vue:14`（模板用）／`:74`（具名导入）／`:89`（`data`）。符合「SUP-03 空态唯一出处」。

### 3.2 `m4fix-labels-scan.cjs` 统计方法可信度（不靠自述）

- 逐字核该脚本逻辑：`^export (?:const|function) NAME` 枚举 → 遍历 `src`/`tests` 的 `js|mjs|cjs|vue`（排除本体）→ 每名以 `new RegExp('\\b'+n+'\\b','g')` 计数 whole-word 出现 → 打印 `files/exports/zeroReader`。逐字运行输出 `files=279 exports=96 zeroReader=0`、`SCAN_EXIT=0`（`m4-node.txt` 整改节）。
- **方法评估**：枚举正则较窄（仅 `const|function`），但 `labels.js` 现导出全为 `export const`/`export function`，与我用更宽 `(const|let|var|function|class)` 独立枚举同为 96，无漏项；whole-word 出现计数偏**宽松**（注释/字符串里的同名也会算作「读者」），理论上可能把「仅注释引用」误判为有读者 —— 这是它的局限。
- **但结论独立可信**：我用更严的三法（whole-word token 零读者、具名 import 绑定、逐行读者 dump）独立复现，全部得到 `zeroReader=0` 且 96 导出各有真实生产读者、无悬空导入、删除名 0 命中。故「零读者=0」这一**结论**成立，不依赖脚本自述；脚本方法的宽松性列为观察项（§7 O6），非阻断。

r1 E02 所判「两处无调用方公开导出 + 未来分页占位」已根除，且未以新兼容层替代。**E02 关闭。**

---

## 4. 报告一致性（派单 §2.3）—— 成立

### 4.1 §2 计数 39/47 与独立复核一致

机械重读 `m4-report.md` §2 表（逐行按状态列计数）：

```
TOTAL_ROWS=86 已实现=39 未实现(欠账)=47 待依赖=0 不涉及=0 OTHER=0
```

与报告 `§5:270`「25＋16＋2＋4＝47 行欠账；＋已实现 39 行＝86」一致。

**与 r1「38/48」的差异说明（关键）**：r1 独立复核为 38/48，唯一差异行是 seq 272（r1 判其应回落欠账）。本轮 272 已补 3 条点名 e2e + 样本断言、覆盖三义务段，按段级最严 legitimately 回到 `已实现`，故独立复核恢复为 **39/47**。差异不是抄写、是判定随证据补齐而更新，且方向正确（非把欠账硬判已实现）。`§5:277`「本轮翻判已实现」37 行清单现含 272，与 §2 一致。

### 4.2 272 行证据链与 e2e 输出对得上

`m4-report.md:102`（§2 seq 272 行）证据链：生产落点 `TasksPage.vue:105—109`（挂载按 store 恢复选中并实时重取，272 (1)(2)）／`:96` route watcher／`:113` `onCrawlChanged`，`store.js:35/:173/:161/:155`、`web/main.js:49` `crawl-changed`、`shell/routes.js:38`；e2e `task-page.spec.js:238/257/275`（整改增补，三义务段各自独立断言）＋`:223` 深链；unit `routes-m4.test.js:7`、`task-state.test.js:16`。与 `m4-e2e.txt` [37/39]—[39/39]、[36/39] 深链逐条对应，判定列 `已实现`。证据链真实、无「仅词汇/仅纯函数/仅 testid」冒充。

### 4.3 §5 分页去向 `@M5/D005 + @B05/B06` 真实（非凭空）

- `@M5/D005`：`construction-plan.md:50`「SUP-04/08/09/10 随 M5（成果页分页）」、`:667`「M5 S04 抓取成果内页｜分页/钳制/直达…e2e+unit 绿」、`:739`「P11｜页尺寸常量仅一处：`crawl/CR` 定义 20（D005/SUP-04 原文锁定值）；前端不持有页尺寸常量」；`DECISION_LEDGER.md:88/:94` 确证 D005 20 轮/页。真实分页控件随成果内页交付有方案落点。
- `@B05/B06`：`m4-report.md:266`（§5 第 2 组）「成果事实载体 ＋@B05/B06 组合根接线」、`construction-plan.md:18—19` 他批接缝 B05（瀑布流/发布排序 674/主题）、B06（下载两链分离/封面缓存）、`:776/778/779` B04→B05/B06 接缝登记。真实历史数据源归属有账可查。
- 该缺口是**独立登记、非本 86 seq 义务段**（`m4-report.md:272`），按最高要求 1 第一段③只需「未交付项有归属」，去向存在且指向真实方案/账目条目即满足。报告同时如实承认「`HISTORY_PAGE_SIZE` 已删、SUP-07/12 翻页系模拟、真实分页未落地」，未冒充分页已实现 —— 与 r1 O5 口径一致。**去向真实。**

观察（非阻断）：`§5:272` 写去向 `@M5/D005＋@B05/B06`，`§6:288` 写 `@B04/M4 续办＋@B05/B06`，两处目标措辞不同（整改单指定 vs 续办），但均指向合法的后续里程碑/批次、且同属同一残留缺口；属措辞不一，见 §7 O2。

---

## 5. 回归与 gate 复跑（派单 §2.4）—— 成立

### 5.1 回归：无夹带无关改动

`git diff` 在 B04 树（基本未跟踪、r1/r2 间无 commit）不足以隔离增量，改用 **mtime 代理**（r1 报告落盘 `2026-11-12 04:38:11`）：

```
===== src/tests files modified AFTER 04:38:11 =====
06:26:20 src/web/dashboard/labels.js
06:27:10 tests/e2e/dashboard/task-page.spec.js
===== artifacts/B04 written after r1 report =====
06:25:20 artifacts/B04/evidence/m4fix-labels-scan.cjs
06:30:28 artifacts/B04/evidence/m4-node.txt
06:33:29 artifacts/B04/evidence/m4-e2e.txt
06:36:16 artifacts/B04/evidence/m4-sup.txt
06:39:07 artifacts/B04/m4-report.md
```

- `src/**`+`tests/**` 在 r1 之后**仅** `labels.js`、`task-page.spec.js` 改动 —— 恰为声明的整改集；其余均 ≤ 04:38:11，无无关改动。
- `fill.json`（`artifacts/B04/fill.json`，mtime `2026-11-11 21:10`）、`rule-table.md`（同批 `21:10`）判定字段**未动** —— 按协作细则「fill.json 判定字段任何改动都是内容层须回一审」，本轮无此改动，不触发额外重审。
- artifacts 改动集合＝扫描脚本 + 证据三件 + 施工报告，与声明一致；无新建补丁文件、无后置迁移修缮基线。

### 5.2 gate 复跑全绿（证据逐字）

- `m4-node.txt` 整改节：`node --test` → `tests 798 / pass 797 / fail 0 / skipped 1 / NODE_EXIT=0`；`SIZE_GT_20000_COUNT=0`（正文）；`node D:/tmp/m4fix-labels-scan.cjs` → `files=279 exports=96 zeroReader=0`、`SCAN_EXIT=0`。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=788`。
- `m4-e2e.txt` 整改节：`npm run build` → `✓ built in 14.27s`、`BUILD_EXIT=0`；`npx playwright test tests/e2e/dashboard/ --reporter=line` → `Running 39 tests`、`39 passed (14.4s)`、`E2E_EXIT=0`。
- `m4-sup.txt` 整改节：`node --test --test-name-pattern="SUP-(03|07|12|14|15)"` → 6 例 `✔` `pass 6 / fail 0 / NODE_EXIT=0`；`playwright test task-sup.spec.js` → `[1/5]…[5/5]` `5 passed (5.7s)` `E2E_EXIT=0`。SUP-03/07/12/14/15 各自独立、用例名带 SUP 编号、实际通过（`DECISION_LEDGER.md:130/:148`「各自独立登记、各自带断言、不得互相替代」保持满足）。

---

## 6. 五项逐条表态

1. **功能完整：成立**。r1 阻断 E01 已关闭：seq 272 三义务段各有点名 e2e／样本断言且真实驱动既有单一生产实现，用例名/断言与 `rule-table.md:99` 对上，非改深链用例名充数。独立复核计数 **39/47**（差异行 272 随证据补齐 legitimately 回位，已说明）；gate 五件套真实全绿；47 行欠账逐条有去向（§5 四组 + D005/D007 独立登记）；SUP-03/07/12/14/15 独立且通过。符合最高要求 1 第一段①「已交付 seq 有可运行证据」②「gate 全绿」③「未交付项有归属」。勾选表逐行终态属第二段、不作单批收口条件 —— 本项按第一段判成立。
2. **模块化：成立**。`>20000 B` count=0（整改未新建文件、仅编辑 2 件既有文件）；依赖单向（组件 → `task-state.js`/`labels.js` → server 只读端点）；领域可脱离 UI 测试（`task-state.test.js` 纯函数、`task-routes.test.js`/`sup-07-...test.js` 真库集成）；补证据落在既有 spec 文件、按既有职责，未造新层、未按超 20 KB 事后拆分。
3. **禁止补丁套补丁：成立**。E01 整改＝为**既有单一实现**补证据，非第二套实现、非覆写/旁路/兼容层；E02 整改＝删除无调用方公开面，非以垫片替代；`HISTORY_EMPTY` 降模块内常量后唯一消费者仍是 `HISTORY_TITLE_WITH_EMPTY`，无重复实现。整改后 272 行为仍由 `TasksPage.vue`（v-if 重挂载 + store 恢复 + `loadDetail` 实时 GET + 404 不可用）一处承载。
4. **禁止给不存在的东西加判定、校验：成立**（r1 此项不成立，E02 已关闭）。96 个导出逐名独立复扫 `ZERO_READER=0`、全部有生产读者、无悬空导入；`EVENT_RESULT`/`HISTORY_PAGE_SIZE`/裸 `EVENT_KIND` 删除后 0 命中、0 悬空；`HISTORY_EMPTY` 未导出、外部引用 0、唯一消费者有真实读者；未来分页占位常量已移除（不再「为以后可能写回退」）。`verify-readers.mjs PASS ZERO-READER keys=788` 维持，且本轮以更严方法覆盖了它不扫的导出标量。
5. **必须留下良好的修改空间：成立**。整改局部化（2 件 src/tests 文件）；未引入同一事实多处重复表示 —— 词表仍 `labels.js` 单一出处、`HISTORY_EMPTY` 单处模块内常量由单一函数消费、分栏比例仍只在 `ui_pref`、会话态仍只在 `store.js`；补证据不新增产品代码、不牵连他处。E02 残留常量已清理，无 r1 §5 所附观察遗留。

**PASS 须五项同时成立；本轮五项全部成立 → PASS/0。**

---

## 7. 观察项（非阻断）

- **O1（承 r1 O4，仍未修，非阻断）**：`m4-report.md:272` 称 `task-state.js:160` `historyAfterPageChange()`「仅在单测名 D006/D007 中出现」不实。本轮 Grep 复证：`task-state.js:160` 定义、`TaskHistory.vue:72` 具名导入、`:104` 注释、`:106` 生产调用（`this.openRounds = historyAfterPageChange()`）、`task-state.test.js:10/:139` 单测。该陈述**低估**生产读者，属报告自述错误，不构成功能缺口、不制造假已实现，按 r1 O4 同口径列为非阻断；建议主控终局勾选前订正措辞。
- **O2（新增，非阻断）**：同一 D005/D007 残留缺口的去向，`§5:272`＝`@M5/D005＋@B05/B06`、`§6:288`＝`@B04/M4 续办＋@B05/B06`，措辞不一。两者均指向方案/账目真实存在的后续里程碑/批次，按第一段③「有归属」已满足；属账目措辞，非功能缺陷。
- **O3（承 r1 O1，本轮已厘清）**：r1 派单括号写「46 passed」，r1 基线实产 `m4-e2e.txt` 为 `Running 36 tests / 36 passed`；本轮整改后为 `39 passed`（36 基线 + 3 条 272 新例，[37/39]—[39/39]）。证据为 build 后真实输出（`BUILD_EXIT=0`/`E2E_EXIT=0`），「46」为派单笔误，前后数字链现可干净对上；不采信 46、不据此判缺陷。
- **O4（承 r1 O5，非阻断）**：D005/D007「固定 20 轮分页 + 可见翻页导航」仍未落地；SUP-07/SUP-12 的「翻页/页码切换/往返」仍经切真实任务/开合分组/重复只读 GET 模拟。报告 §5:272/§6:288 已如实登记为独立残留缺口并给出归属，未冒充分页已实现；终局第二段逐行勾终态时须按实际证据判，不得据用例名宣称分页已实现。
- **O5（承 r1 O6/O7/O8/O9，非阻断）**：SUP-03 落在 `task-sup.spec.js:24` 而非方案 §10.3 的 `task-history.spec.js`（断言未改、实际通过）；`286` 行 `task-page.spec.js:77` 用例名含「搜索筛选显隐」但断言未驱动滚动显隐（有 `scroll-visibility.js` 生产链与 `dashboard-shell.spec.js:62` 旁证）；`node --test` 为 798/797/1 skip/0 fail；§0 自设「点名 e2e」口径严于方案 §10.1。均为 r1 已登记的非阻断观察，本轮整改未触及、不影响 39/47 与五项判定。
- **O6（新增，方法学，非阻断）**：`m4fix-labels-scan.cjs` 以 whole-word **出现计数**判读者，偏宽松（注释/字符串同名会被计为读者），枚举正则也仅 `const|function`。本轮已用更严三法独立复现 `zeroReader=0`、结论可信（§3.2），故不阻断；建议后续把该扫描改为「具名 import 绑定 + 生产读者」判定以提高健壮性，但不要求本轮返工。
- **O7（新增，工具自纠，非产品问题）**：本次一处初扫因相对/绝对路径比较未排除 `labels.js` 本体，`HISTORY_EMPTY external_refs` 误报 1；改用 `path.resolve` 正确排除后复跑为 **0**。属审核脚本自身瑕疵，已修正，与产品无关。

---

## 8. 复核证据命令（只读，均实跑）

```
node - 独立零读者扫描（96 导出 / 279 文件 / 排除本体）  → EXPORTS=96 ZERO_READER=0 []；DEAD 名 0；BARE EVENT_KIND 0；HISTORY_EMPTY external_refs=0
node - 具名 import 绑定 + 逐行读者 dump（6 个疑似项逐一证实真实生产读者） → NO_PROD_IMPORT_READER=0
node - §2 表状态列机械计数  → TOTAL_ROWS=86 已实现=39 未实现(欠账)=47 待依赖=0 不涉及=0 OTHER=0
Grep "historyAfterPageChange" → task-state.js:160 / TaskHistory.vue:72,104,106 / task-state.test.js:10,139
Grep "EVENT_KIND" (PortCardDetail/TaskFailureTimeline) → 仅 _ 后缀存活导出，无裸符号
Grep "B05|B06|SUP-04/08/09/10|D005" construction-plan.md / DECISION_LEDGER.md → 分页去向真实
stat/find mtime > 04:38:11 → src/tests 仅 labels.js、task-page.spec.js；fill.json/rule-table.md 未动
tail m4-e2e.txt / m4-node.txt / m4-sup.txt → 整改节 39 passed / 798·797 pass·0 fail / SUP 6+5 pass / 四校验器 PASS / BUILD_EXIT=0
Read task-page.spec.js:228—287 / labels.js 全文 / m4-report.md:102,262—288 / rule-table.md:99 / m4-first-review-r1.md 全文
```

---

**交接提示**：本报告为 r1 整改后的一审 r2 PASS。E01（补证据）、E02（删导出/降常量）均属内容层改动，按协作细则「一审 PASS 且候选一致后才可二审」推进二审；二审仍须对原件与五项，且本报告不构成批次收口、不构成 G 行终态判定（终态随最高要求 1 第二段在 B00—B12 全部施工完成后一次性执行）。
