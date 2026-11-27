# B04 M6 施工整改 r3 出口报告（二审 r2 FAIL/3 → 关闭 E03 / E06 / E14-b）

> 角色：执行 Agent（读规格 → 改代码 → 跑测试 → 写一行进度）。来源：`artifacts/B04/m6-second-review-r2.md` `SECOND_REVIEW: FAIL/3`。
> 判据 = 项目最高要求五项：①功能完整且有可运行证据；②模块化、单文件 ≤20 KB；③禁止补丁套补丁；④禁止给不存在的东西加判定/校验；⑤必须留下良好的修改空间。审核 PASS 需五项同时成立。
> 红→绿证据统一存 `artifacts/B04/evidence/m6-r3-*-before.txt` / `-after.txt`；复现脚本 `m6-r3-E03-repro.mjs`、受控测量脚本 `m6-r3-E14-b-measure.py` / `m6-r3-E06-measure.py`；gate 全文存 `m6-r3-gate-*.txt`。

---

## 1. 三条逐条（`编号 | 改的文件:行 | 新用例名:行 | 改前输出 | 改后输出 | 关闭判据`）

| 编号 | 改的文件:行 | 新用例/改写用例名:行 | 改前输出 | 改后输出 | 关闭判据 |
|---|---|---|---|---|---|
| **E03** | `src/server/crawl/engine.js:27-35,90,96,131,141-147,194-203`；`src/web/dashboard/labels.js:210-216`；`src/server/crawl/scheduler.js:98-100`（注释）；`tests/e2e/dashboard/task-notes.spec.js:60-100`（去 original fixture） | `tests/integration/crawl/failure-stage.test.js:48`（三类注入）、`:71`（禁 reason 猜类型）；`tests/e2e/dashboard/task-notes.spec.js:60`（三类 UI 标签） | `{"crawl":"crawl","cover":"crawl","save":"crawl"}` 三类落同一 `crawl`、时间线全显「抓取收录失败」 | `crawl→crawl / cover→cover / save→save`；三标签「抓取收录失败」「封面下载失败」「写盘/保存失败」互异 | 类型只由**代码位置/阶段**在 `stage()` 标注、只经唯一写者 `scheduler.failRetryable` 落 `detail.type`，UI/投影层不二次判定；三类各有可达生产写入方；`original` 标签/分支删除、按未实现登记 |
| **E14-b** | `src/web/dashboard/labels.js:210`（`export const` → 内部 `const`）、`:215`（`failureLabel` 保留为唯一入口） | `artifacts/B04/evidence/m6-r3-E14-b-measure.py`（受控前后各跑 verify-readers） | `export const FAILURE_TYPE_LABELS` 零外部消费者；`grep` 仅 `labels.js:207/:214` 自身 | `grep FAILURE_TYPE_LABELS` 仅 `labels.js:210` 定义 + `:216` 同文件读取，外部消费者 0；`verify-readers` 前后均 `PASS ZERO-READER keys=823` | 模块内部事实不再作公开面；外部只经 `failureLabel` 单一入口读取；列不出消费者的公开面已删 export 改内部常量 |
| **E06** | `artifacts/B04/m6-sweep.md`（主表 88 行中 50 个「待依赖 @B05/B06」行的「判定依据」末补 `；依赖点＝…`） | `artifacts/B04/evidence/m6-r3-E06-measure.py`（反向构造前后文本取证） | 二审 r2：`DEPENDENT_ROWS=50 / CONCRETE_FOREIGN_TARGET_ROWS=6 / NO_CONCRETE_FOREIGN_TARGET=44`；50 行均无独立「依赖点＝」句 | 50/50 待依赖行均含 `；依赖点＝…`；分布 `已实现 34 / 待依赖 50 / 未实现 4`、`FINAL: 88/88 已判（34/50/4）` 逐字不变 | 每行写清「依赖该批的哪个功能/落点」，不只写批次；终态分布不变；不凑数改判（未发现本批已交付却误列待依赖的行） |

### 1.1 E03 红→绿实跑输出（逐字）

命令：`node artifacts/B04/evidence/m6-r3-E03-repro.mjs`（真实注入生产执行链，不用测试手工赋 type 冒充分派）。

改前（`artifacts/B04/evidence/m6-r3-E03-before.txt`）：
```
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"save","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
```
改后（`artifacts/B04/evidence/m6-r3-E03-after.txt`）：
```
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败","failureEvents":1}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败","failureEvents":1}
```
点名 261-09/261-10 的两条永久用例 `failure-stage.test.js:48/:71` 在 `node --test` 全量中通过（见 §4 `m6-r3-gate-node.txt:198-199`）；改写后的 `task-notes.spec.js:60` 在 e2e 全量中通过（见 §4 `m6-r3-gate-e2e.txt:155`）。

### 1.2 E03「分类只由代码位置/阶段、不按 reason 字符串猜」的 grep 证据（逐字）

命令：`grep -rn "reason.*match\|RegExp(reason)" src/server/crawl`
```
GREP_EXIT=1
```
（空输出＝无命中；`grep` 无匹配返回 1。）`failure-stage.test.js:71-79` 把同一禁则做成永久断言：遍历 `src/server/crawl/*.js` 断言无 `reason.*match` / `RegExp(reason)` 模式。类型来自 `stage(failureStage, fn)` 在调用点显式打 `err.failureStage`（`engine.js:27-35`），`executeTask` 只对带 `failureStage` 的错误在唯一落库点 `engine.js:146` 交给唯一写者；非阶段错误照实抛出，不再一律标 `crawl`。

### 1.3 E03「唯一写者、不在 UI/投影层二次判定」链路（逐字 file:line）

- `engine.js:146` `scheduler.failRetryable(task, String(err?.message ?? err), err.failureStage);` — 全仓**唯一** `failRetryable` 生产调用点。
- `scheduler.js:94` `failRetryable(task, reason, type)`；`scheduler.js:106` `detail: { reason, type, chainId: ... }` — 类型**唯一**落库处。
- `task-view.js:90` `type: e.detail?.type ?? null` — 只把 `type` 从 `detail` 提升到事件顶层，无判定。
- `TaskFailureTimeline.vue:136` `if (e.kind === 'failure') return this.failureLabel(e.type);`；映射本体 `labels.js:215-216` — UI 只消费唯一入口，不复制第二套判定。
- 原 `engine.js:180` 把 `executeRescanEntry` 任意异常一律标 `crawl` 的旁路**已删除**；现 `engine.js:200` `await executeTask(task)` + `engine.js:202` 按任务真实状态结算重扫，不虚报。

---

## 2. 类型 → 写入方对照表（每个 label 一行，可达路径 `file:line`）

| 标签文本 | type | 可达生产写入方路径（file:line） | 状态 |
|---|---|---|---|
| 抓取收录失败 | `crawl` | `engine.js:131` `stage('crawl', () => fetchRecordsFor(accounts[a]))` → `engine.js:146` `failRetryable(..., err.failureStage)` → `scheduler.js:94/106` 写 `detail.type` → `task-view.js:90` → `labels.js:211` → `TaskFailureTimeline.vue:136` | 可达（改前被误报为唯一类型，改后归位） |
| 封面下载失败 | `cover` | `engine.js:90` `stage('cover', () => pairs.cover(ref))` → `engine.js:146` → `scheduler.js:94/106` → `labels.js:212`（＝`TASK_TERMS.coverDownloadFailed`） | 可达（真实封面获取失败才产出） |
| 写盘/保存失败 | `save` | 指定写点 `engine.js:96` `stage('save', () => repository.appendTaskEvent({ kind:'pair', ... }))`；同类写面 `engine.js:59`（`recordWork`/`submitCandidate`）、`:72`（`recordPageFact`）、`:123`（`recordParticipation`）、`:135`/`:138`（`updateTask` 进度） → `engine.js:146` → `scheduler.js:94/106` → `labels.js:213` | 可达（写盘/落库失败归此） |
| ~~原图下载失败~~ | `original` | **无** —— 本批（B04 M6）无「原图下载」执行路径 | **已删除**：`labels.js:210-214` 标签表无 `original` 键；`engine.js` 不设 `original` 阶段；`scheduler.js:98-100` 注释由「四类/原图下载」更正为「三类」；`failureLabel('original')` 回落 `TASK_UNKNOWN`（`labels.js:229`），由 `failure-stage.test.js:64-68` 与 `task-notes.spec.js:67-68` 点名断言「未知＝未实现」。**261-10「原图下载」按未实现登记去向**：归属 @B05/B06 组合根接线后才可能有原图下载执行链，本批欠账，不以标签冒充已实现。 |

> 「原图下载」在平台层另有**不同概念**（图片类别 `src/server/platform/port-pool.js:38` `IMAGE_CATEGORIES` 含 `'original'`、`src/server/platform/adapters/registry.js:22` `originalImage` 阶段），属 B03/M 平台层既有事实，不是 crawl 失败类型，不在本条删除范围，本轮未改。

---

## 3. 导出消费者表（本轮新增/保留的每个 export，列仓内消费者 `file:line`；列不出的删）

| export | 位置 | 本轮处置 | 仓内消费者（file:line） |
|---|---|---|---|
| `FAILURE_TYPE_LABELS`（原 `export const`） | `labels.js:210`（现 `const`） | **删 export → 模块内部常量**（列不出外部消费者，按 F04 删） | 外部 0；仅同文件 `labels.js:210` 定义 + `labels.js:216` 读取。`grep -rn FAILURE_TYPE_LABELS src tests` 逐字输出：仅此 2 行 |
| `failureLabel` | `labels.js:215` | 保留（唯一入口） | 生产：`TaskFailureTimeline.vue:72`（import）、`:90`（data）、`:136`（调用）。测试：`failure-stage.test.js:11/57/65`；`task-notes.spec.js:61/62/64/67/68/96`（namespace `dashboardLabels.failureLabel`）。注释命中非消费者：`engine.js:24`、`labels.js:208`、`_task-payload.js:50` |
| `TASK_UNKNOWN` | `labels.js:229` | 保留（既有导出，本轮新测试引用） | 生产：`TaskDetail.vue:96/120/129`、`TaskGroups.vue:71/89/128`、`TaskHistory.vue:93/161/164/209`、`TaskLastRound.vue:62/145`、`TaskRoundSummary.vue:37/63`、`labels.js:216`。测试：`failure-stage.test.js:11/66`、`task-notes.spec.js:67` |
| `createEngine` / `createScheduler` | `engine.js:8` / `scheduler.js:6` | 保留（既有，签名未改） | 领域集成/单元测试与组合根（既有读者，非本轮新增零消费者公开面） |
| 新增文件 `failure-stage.test.js` | — | 无 export（测试文件） | 不适用 |

本轮唯一触及的导出面是「failure-type 三件套」；`labels.js` 其余既有导出本轮未增未删。二审 r2 §E14-b 模块级扫描 `AST_MODULES=336 / SYMBOLS=558 / NO_CONSUMER=1` 已核全仓仅 `FAILURE_TYPE_LABELS` 一个零消费者公开面，去掉后为 0（且 `verify-readers` 仍 PASS，无新增 ZERO_READER）。

---

## 4. gate 实跑输出（逐字；全文存 `artifacts/B04/evidence/m6-r3-gate-*.txt`）

```
node --test
  NODE_EXIT=0
  ℹ tests 882 / pass 881 / fail 0 / skipped 1 / duration_ms 13113.5004
  （含本轮 2 条点名用例：m6-r3-gate-node.txt:198-199 ✔）

node tools/verify-batch-plan.mjs       → PASS V1–V7                          EXIT=0
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）  EXIT=0
node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04               EXIT=0
node tools/verify-readers.mjs           → PASS ZERO-READER keys=823          EXIT=0

npm.cmd run build
  ✓ 580 modules transformed.  ✓ built in 14.13s   BUILD_EXIT=0
  （改到 dist 依赖源 labels.js / engine.js，已重建后再跑 e2e）

npx.cmd playwright test --reporter=line
  E2E_EXIT=0    232 passed (1.1m)

体积（代码扩展名 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
  CODE_FILES=338  GT20000_CODE=0  MAX=src/server/main.js 19946B   → count=0
```

**E14-b 前后各跑一次 verify-readers（受控，逐字，见 §5 观察项 2 口径说明）：**
```
E14-b 整改前（FAILURE_TYPE_LABELS 带 export）：PASS ZERO-READER keys=823   EXIT=0
E14-b 整改后（FAILURE_TYPE_LABELS 去 export）：PASS ZERO-READER keys=823   EXIT=0
RESTORED=True（临时加回的 export 已在 finally 逐字节恢复）
```

**E06 前后取证（`m6-r3-E06-before/after.txt`）：**
```
整改前：主表 88 行 / 待依赖 50 行 / 含「依赖点＝」的待依赖行 0
整改后：主表 88 行 / 待依赖 50 行 / 含「依赖点＝」的待依赖行 50
分布统计（逐字未变）：已实现 34 / 待依赖 50 / 未实现 4
FINAL（逐字未变）：FINAL: 88/88 已判（已实现 34 / 待依赖 50 / 未实现 4）
```

---

## 5. 未改清单与观察项

### 5.1 未改清单（硬约束逐条核对）
- 受保护文件**未读取、未修改**：`artifacts/B04/fill.json`、`rule-table.md`、`ledger/**`、`m6-obligations*.md`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`。
- `TASK_TERMS` 六词（`labels.js:186-193`）**未改**；`TASK_SHORT_NOTE`（`labels.js:194-199`）**未改**。
- **未删除/弱化任何既有用例**：`task-notes.spec.js:28`（261 六词）、`:43`（264 四提示）两条用例逐字保留；test 3 仅按权威「三已实现类型」重写（去掉不可达 `original` fixture），保留全部断言类别（标签映射/封面唯一/互斥/六词/四提示）并**新增** `failureLabel('original')===TASK_UNKNOWN` 两条断言；用例块数不变。
- 未用 `--no-verify`；未上调 20 KB 阈值；未压缩/代码生成绕过。
- 锁定短语 264/208/216 中的「原图下载」字样（`labels.js:198` `抓取收录≠原图下载`、`labels.js:285`、`results.js:14` 统计口径）属非失败类型语境，**未改**；平台层 `original` 图片类别（§2 注）**未改**。

### 5.2 观察项（如实登记，不虚报）
1. **e2e run1 有 1 条偶发失败、run2 全绿**：`m6-r3-gate-e2e-run1-flaky.txt` 记录 `dashboard-shell.spec.js:43 › 274 四内页各自滚动记忆` 失败于 `:55 expect(restored).toBeGreaterThan(0)`（`restored=0`），其余 231 passed。二审 r2 §观察项 2 已登记该 `274` 用例为偶发失败（`274_BLOCK_BYTE_EQUAL=true`、未改断言过关、「不能把并发负载写成确定根因」）。本轮**未改**该文件、未改断言，原命令重跑 `npx.cmd playwright test --reporter=line` → `232 passed / E2E_EXIT=0`（`m6-r3-gate-e2e.txt`）。失败与本轮 failure-label 改动无关联（不同 spec、不触滚动/端口页）。
2. **`verify-readers keys` 未下降（823→823，仍 PASS）**——「应下降」为口径误设，不虚报：该工具 `produced` 只收集「导出函数 return 流上的对象字面量键」（`tools/verify-readers.mjs:76-116`：`exportedBodies` 仅收 `FunctionDeclaration` 与 `FunctionExpression`/`ArrowFunctionExpression` 初始化，见 `:84-88`；仅 `f && f.body` 才 push，见 `:111-114`；计数输出 `:253-266`/`:316`）。`FAILURE_TYPE_LABELS = Object.freeze({...})` 的 `init` 是 `CallExpression`，**从来不是产出键来源**——加不加 `export` 都不进 `produced`，故 `produced.length`（keys）恒为 823。E14-b 的实质判据「零外部消费者公开面 + `failureLabel` 单一入口」由模块级 `grep`/AST 扫描证明（§3），不依赖该数值；二审 r2 §E14-b 亦自述「`verify-readers` 的属性键扫描通过不能替代模块级导出扫描」。请主控知悉，不以「keys 下降」作为本条关闭依据。
3. **全量 `>20000 B` 扫描 `GT20000_ALL=1`**：唯一命中 `src/server/pinyin-table.json`（266981 B，`.json`，预存在，非代码扩展名）；二审 r2 §E12 已注明不属该代码扩展名集合、不用它虚增超限数。代码扩展名口径 `GT20000_CODE=0`（338 文件，最大 `main.js` 19946 B）。
4. **残余 `original` /「原图下载」字样分类**（失败类型语境已清零）：①负向断言证明未实现——`failure-stage.test.js:65-67`、`task-notes.spec.js:67-68` 断言 `failureLabel('original')===TASK_UNKNOWN`；②解释性注释说明「不设 original」——`labels.js:207-208`、`engine.js:25-26`；③非失败类型语境——264/208/216 锁定短语、平台层 image category（§2 注）。均非「保留的 original 标签/分支」。
5. **E06 口差（44 vs 50）**：二审 r2 统计 50 待依赖行中 44 行缺具体外批目标（另 6 行 `635→747/748/749`、`636-639→674`、`1067` 在「缺口」列已写具体 seq）；但 50 行**均无独立的「依赖点＝」句**。r3 对全部 50 行统一补 `；依赖点＝…`（不只 44 行），终态分布与 `FINAL` 不变。经查无「本批已交付却误列待依赖」的行，未凑数改判。
6. **`git status` 中受保护文件仍显示 `M`**：`artifacts/B04/fill.json`、`rule-table.md`、`HANDOFF.md`、`PLAYBOOK.md` 呈 `M` 是**早先批次累计工作区状态**（二审 r2 §E01 已登记「不能等同于本轮新增越界」），非 r3 改动。本轮 r3 **未读取、未写入**上述文件，也未写 `ledger/**`、`m6-obligations*.md`、`AGENTS.md`；本轮实际落盘仅 `src/server/crawl/engine.js`、`src/server/crawl/scheduler.js`、`src/web/dashboard/labels.js`、`tests/e2e/dashboard/task-notes.spec.js`、`tests/integration/crawl/failure-stage.test.js` 与 `artifacts/B04/m6-sweep.md`、`m6-fix-r3*.md`、`evidence/m6-r3-*` 等本批产物。

---

## 6. 第 2—5 项逐条表态（报告末尾自证）

- **第 2 项 模块化（依赖单向、职责分层、领域可脱 UI、单文件 ≤20 KB）**：本轮所有改动文件均 ≤20 KB（`GT20000_CODE=0`；最大既有 `main.js` 19946 B，未因本轮增大）。分类逻辑只在 `engine.js` 一个 `stage()` + `scheduler.failRetryable` 唯一写者 + `labels.js` 唯一映射；依赖单向 `engine → scheduler → repository`，UI 只消费 `failureLabel`，领域可脱 UI 测试（`failure-stage.test.js` 用内存 SQLite 真实注入，`node --test` 通过）。**不违反。**
- **第 3 项 禁止补丁套补丁**：无覆写/旁路/兼容层/后置迁移。删除的是 `engine.js:180` 原「任意异常一律标 crawl」的旁路，改由 `engine.js:200-202` 按真实任务状态结算（根因修正、非补丁覆盖）；`FAILURE_TYPE_LABELS` 从「导出的公开面」直接改回模块内部常量，无第二套表示；同一业务规则只有一个权威实现。**不违反。**
- **第 4 项 禁止给不存在的东西加判定/校验**：删除 `original` 标签与分支（本批无原图下载路径，按未实现登记，不冒充）；`failureLabel` 的 `?? TASK_UNKNOWN`（`labels.js:216`）是**既有**可达回落（`task-view.js:90` 对无 `detail.type` 事件投影 `null`），非本轮「为以后可能」新增回退；未在 UI/投影层二次判定类型；新增断言均为负向证明「original 未实现」，非为不存在的分支写正向校验；无零消费者公开面残留。**不违反。**
- **第 5 项 必须留下良好的修改空间**：类型→标签单一映射在 `labels.js:210-214` 一处；阶段标注集中在 `engine.js` 的 `stage()` 一个函数；`detail.type` 只在 `scheduler.js:106` 一处落库；同一事实不多处重复表示。改一个标签只动 `labels.js` 一行，改一个阶段只动对应 `stage()` 包裹点，不牵连其余文件。**不违反。**

FIX: 3/3 已关闭
