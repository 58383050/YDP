# B04 M6 施工一审 r7（整改 r6 后复核，续同一审核会话）

判据来源：`D:/tmp/b04-m6-checklist.md`（版本 `2026-11-15-r6`，本轮判据无变更）。逐条判 F01—F05 与 E01—E14，不抽验。

被审对象：二审 r5 `FAIL/1`（R5-B01，`artifacts/B04/m6-second-review-r5.md`）→ 整改 r6（`artifacts/B04/m6-fix-r6.md`，`FIX: 9/9 已关闭`）。

候选（开工 09:20 与收工两次独立复算，均等于派单值）：

```text
FILES=355  BYTES=23570
MANIFEST=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
```

本轮窗口（2026-11-15 08:50 起）`src`/`tests` 只有 3 个文件变动，与整改单「改动清单」逐条对上：

```text
2026-11-15 08:59:33  tests/integration/crawl/failure-stage.test.js
2026-11-15 09:01:36  src/server/crawl/scheduler.js
2026-11-15 09:02:30  src/server/crawl/engine.js
```

`tests/e2e/**` 窗口内变动文件数 = 0；受保护账目 mtime 全部早于窗口（`fill.json` 11-14 17:34、`rule-table.md` 11-14 17:34、`ledger/SCHEDULE.md` 11-10 22:44、`m6-obligations*.md` 11-14 19:12/19:13、`m6-sweep.md` 11-15 01:26）。

## §先判决

| 编号 | 判定 | 一句机检痕迹 |
|---|---|---|
| F01 功能完整 | **成立** | 9 个拒写场景我自建脚本实跑 `ERRORS=0`（改前同脚本 `9 !== 0`）；`failure-stage.test.js` 13/13 通过、改前 4 pass/9 fail；R5-B01 已闭环，E02—E11 逐条有 `file:line` + 实跑输出。 |
| F02 模块化 | **成立** | 12 种代码扩展名 `CODE_FILES=338 GT20000=0 MAX=src\server\main.js 19946B`；领域脱 UI `node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"` → 174/174；依赖单向 `engine.js:1 → scheduler.js`，`scheduler.js` 无任何 `from './engine'`（grep EXIT=1）。 |
| F03 禁止补丁套补丁 | **成立** | 阶段标注唯一实现 `scheduler.js:4`（全仓 `function stage` 仅此一处，其余 `stage` 命中均为 `probe-plan.js`/`path-config.js`/`PortCard.vue` 的同名异义标识符）；失败事件唯一写者 `engine.js:155 → scheduler.js:111`；本轮 0 新增文件（355→355），diff 仅 `+32/−19` 行。 |
| F04 禁止给不存在的东西加判定 | **成立** | 按模块解析的严格 AST 扫描 `MODULES_PARSED=337 EXPORTED_SYMBOLS=558 ZERO_CONSUMER=0`；`stage` 有真实消费者（`engine.js:1` 导入 + 15 处调用 + `scheduler.js:88/:90` 模块内消费）；负向 `type:null`→「未知」仍保留并有断言。 |
| F05 必须留下良好的修改空间 | **成立** | 同一事实次数：三类标签各 1（`labels.js:190/:211/:213`）、阶段标注机制 1、失败写者 1、`SAVE_WRITE_TRIGGERS` 一张表 + `assertPersistedSave` 一个助手；改动 3 文件、无跨层扩散。 |

## §逐项

### E01 — PASS：候选一致性与改动范围

开工/收工两次复算一致（见文首）。`git status --porcelain --untracked-files=all` 全量 1159 行，其中 `src`/`tests` 的存量未提交项属历史批次；本轮窗口用 mtime 切片后只剩 3 个文件，与整改单声明完全一致，无越界、无新增文件。

三个文件的 git 状态与体积：

```text
 M src/server/crawl/engine.js                    14757 B
 M src/server/crawl/scheduler.js                  6953 B
?? tests/integration/crawl/failure-stage.test.js  11497 B
```

受保护账目未动（mtime 见文首）。`ledger/**` 窗口内零改动。

### E02 — PASS：SR-B01 / seq 307 同链单开

我自己的反例输出（旧键语义 vs 当前语义）：

```text
node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
EXIT=0
```

旧键点第 3 条会同时展开 `[4,3]`（缺陷存在），当前键只展开 `[3]`，再点第 4 条替换为 `[4]`。

五条保护用例均在 `tests/unit/web/task-state.test.js`，断言原文：

| 义务 | 用例行 | 断言原文 |
|---|---|---|
| 307-02 | `:191` | `:209` `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');` |
| 307-07 | `:235` | `:244` `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');` |
| 307-08 | `:247` | `:258` `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');` |
| 307-09 | `:214` | `:226` `assert.notEqual(keyA, keyB, '307-09：改前两条均 chain:c9 → 点一条会同时展开两条');` |
| 307-10 | `:276` | `:288` `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');` |

```text
node --test tests/unit/web/task-state.test.js
ℹ tests 21 / pass 21 / fail 0
```

### E03 — PASS：SR-B02 / seq 261，词表互异 ＋ 确定写点归自身阶段（本轮核心）

**① 词表互异（真实样本，非手工造串）**

```text
crawl   -> 抓取收录失败
cover   -> 封面下载失败
save    -> 写盘/保存失败
original-> 未知
rateLimited -> 未知
(空)    -> 未知
UNIQUE_NON_UNKNOWN=3  TOTAL_NON_UNKNOWN=3  originalIsUnknown=true
```

**② 确定写点归自身阶段（R5-B01 判据）**

我用**自建脚本**（不复用整改方用例）复跑二审 r5 §E03.3 的同一组 9 个真实 SQLite 拒写场景：

```text
node D:/tmp/r7-r5b01-repro.mjs
round_running   count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
task_done       count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
round_settling  count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
round_closed    count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
release         count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
settlement      count=1 types=["save"] labels=["写盘/保存失败"] OK result=fulfilled
snapshot        count=2 types=["save","save"] labels=["写盘/保存失败","写盘/保存失败"] OK result=fulfilled
yield           count=1 types=["save"] labels=["写盘/保存失败"] OK result=fulfilled
tier            count=1 types=["save"] labels=["写盘/保存失败"] OK result=fulfilled
ERRORS=0
EXIT=0
```

`settlement` 允许 1 条（后续重扫可成功），断言口径是「≥1 条且每条 save」，未写死条数。

写点清单（`file:line` → 归属阶段 → 注入后持久化类型）：

| 写点 | 位置 | 阶段 | 我跑出的 `type` |
|---|---|---|---|
| 准入事务（work/work_source/work_version） | `engine.js:46` | save | `save` |
| 候选登记 `gates.submitCandidate` | `:57` | save | `save` |
| 页事实 `recordPageFact` | `:70` | save | `save` |
| 封面获取 `pairs.cover` | `:88` | cover | `cover` |
| 相似度取数 `pairs.similarity` | `:93` | crawl | `crawl` |
| 逐对回执 `appendTaskEvent(pair)` | `:98` | save | `save` |
| 轮次置 running `setRoundStatus` | `:120` | save | `save`（round_running） |
| 参与身份 `recordParticipation` | `:126` | save | `save` |
| 取数 `fetchRecordsFor` | `:134` | crawl | `crawl` |
| 步进前游标 `updateTask(progress)` | `:138` | save | `save` |
| 步进后游标 `updateTask(progress)` | `:141` | save | `save` |
| 让位决策内档位写 `reTier` | `scheduler.js:88` | save | `save`（tier） |
| 让位状态写 `updateTask(status:'yielding')` | `scheduler.js:90` | save | `save`（yield） |
| 任务置 done `scheduler.complete` | `engine.js:147` | save | `save`（task_done） |
| 发布集合 `gates.markScanComplete` | `:170` | save | `save`（round_settling） |
| 入流 `gates.applySimilarity` | `:173` | save | `save`（release / settlement） |
| 结算/快照/关轮 `rounds.closeIfIdle` | `:174` | save | `save`（snapshot / round_closed） |

**③ 三类阶段各落自身**

```text
node artifacts/B04/evidence/m6-r3-E03-repro.mjs
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败","failureEvents":1}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败","failureEvents":1}
EXIT=0
```

**反向负例（防无差别全包）**——无阶段意外错误仍诚实落 `null`：

```text
node artifacts/B04/evidence/m6-r5-repro.mjs
ADMISSION_SAVE {"result":"fulfilled","events":[{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"},{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"}],"running":0}
UNEXPECTED_NULL {"result":"fulfilled","events":[{"reason":"unexpected_at_boundary","type":null,"label":"未知"},{"reason":"unexpected_at_boundary","type":null,"label":"未知"}],"running":0}
EXIT=0
```

对应负向用例 `failure-stage.test.js:132` 断言原文未改软：

```js
assert.ok(events.every((e) => e.type === null), '意外/无阶段错误保持 null，不得被无差别包成 save');
assert.ok(events.every((e) => e.label === TASK_UNKNOWN), '时间线标签「未知」，不冒充已实现类型');
```

### E04 — PASS：SR-B03 历史分页真实存在

```text
node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}
EXIT=0
```

唯一实现 `task-state.js:204—212`（`HISTORY_PAGE_SIZE` / `historyPageCount` / `historyPageRounds`），组件消费 `TaskHistory.vue:10/:68/:124/:156`。SUP-07/12/15 是真翻页：

| SUP | 用例 | 翻页断言 |
|---|---|---|
| 07 | `task-sup.spec.js:58` | `:63` `expect(base).toBe(20)`；`:68/:70` 点 3→1 分别断 5 条、20 条；`:76` `expect(rec.writes).toEqual([])`；`:83` `expect(new Set(bodies).size).toBe(1)` |
| 12 | `:90` | `:101/:104` 点 3→2→1 分别断 5/20/20；`:110` 零写；`:112` 身份组严格相等 |
| 15 | `:144` | `:156/:158` 点 3→1 分别断 5 条、20 条；`:172` 零写；`:169` 后台任务快照逐项相等 |

```text
node node_modules/playwright/cli.js test tests/e2e/dashboard/task-sup.spec.js
21 passed (10.4s)   SUP_EXIT=0
```

### E05 — PASS：SR-B04 / SUP-08 返回已访问页不跳顶

```text
node D:/tmp/r3-b04-probe.cjs
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}
EXIT=0
```

实现为组件内存态 `ResultsPage.vue:154/:155`、`goPage` `:351—363`、应用位 `:237—246`；无跨重启存储。

断言原文 `results-artist-groups.spec.js:148/:156/:157`：

```js
expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

SUP-09 仍要求重启回第 1 页（`results-restart.spec.js:8`：偏好 `404/pref_not_found`、重建后 `data-page='1'`）。

```text
node node_modules/playwright/cli.js test tests/e2e/dashboard/results-artist-groups.spec.js tests/e2e/dashboard/results-restart.spec.js
（并入上条 21 passed）  EXIT=0
```

### E06 — PASS：SR-B05 E 表 88 行分类

```text
{"rows":88,"dist":{"已实现":34,"待依赖 @B05/B06":50,"未实现":4},"dependent":50,
 "withBatch":50,"withDepPoint":50,"empty":0}
四行: 199:未实现 622:未实现 625:未实现 1033:未实现
```

改前快照 vs 当前（同一检查脚本）：

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: FAIL   EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0
```

四行依据均点名（199＝`validDetail` 全仓 0 命中、622＝GM-145 适度失败状态无落点、625＝web 无 rescan 发起方、1033＝相似检索/封面本体/生产装配未齐）；本轮 `m6-sweep.md` 未改动（mtime 01:26，早于窗口）。

### E07 — PASS：SR-B06 / seq 243 汇总三要素

```text
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
ℹ tests 1 / pass 1 / fail 0
```

```text
node node_modules/playwright/cli.js test tests/e2e/dashboard/results-kpi.spec.js -g "243"
1 passed (2.6s)   KPI_EXIT=0
```

断言 `results-kpi.spec.js:250—253`：`toContain('范围')` / `toContain('口径')` / `toContain('来源')` / `toContain('不含原图下载量')`；空数据未知另有断言。按清单 §5（r4 后）「以语义在场为准」，字面差异不阻断。

### E08 — PASS：B04-R1…R6 六条用例

| 项 | 用例与位置 | 断言原文 |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205` | `:209` `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`:215` `expect(labels.map((s) => s.trim())).toEqual(['端口监控','抓取任务','抓取成果','运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17` | `:54` `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同上 | `:40` `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17` | `:44` `assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');` + `assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | `b04-r2-seq90-gate.test.js:17` | 与 R2/R3 同一条门控运行证据（`:57` 补扫全程 0 入流），无第二门槛实现 |

```text
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
ℹ tests 2 / pass 2 / fail 0

node node_modules/playwright/cli.js test tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R"
2 passed (3.2s)   R_EXIT=0
```

### E09 — PASS：5 seq 登记

```text
OPEN_DEFERRED=5   FORBIDDEN(已达标|PASS|RESOLVED)=0
```

253 保持开放（`open-deferred.md:1/:4/:41/:45/:51`，`§四 复检条件` 三条仍在）；256/257/265/266 落点 `m6-closeout.md:102/:119/:139/:165`，文件 mtime 11-14 18:08，早于窗口未改动。

### E10 — PASS：十项 SUP

| SUP | 位置与断言 |
|---|---|
| 03 | `task-sup.spec.js:30`；`:34` 标题即「暂无记录」且不可展开 |
| 04 | `results-paging.spec.js:19`；只发一次 `page=3`、末页 5 位 |
| 05 | `scheduler.test.js:6/:30/:49`；降档持久化、高档结束立即接续 |
| 07 | `task-sup.spec.js:58`；3↔1 真翻页、零写、后端快照等值 |
| 08 | `results-artist-groups.spec.js:138`；非零前置、返回等值 |
| 09 | `results-restart.spec.js:8`；偏好 404、重建回第 1 页 |
| 10 | `results-paging.spec.js:36`；缩批钳页 1、无空白页 |
| 12 | `task-sup.spec.js:90`；3→2→1、零写、身份组相等 |
| 14 | `task-sup.spec.js:124`；任务快照唯一、旧轮次不改写 |
| 15 | `task-sup.spec.js:144`；3→1、后台任务原样相等 |

```text
node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
ℹ tests 21 / pass 21 / fail 0

node node_modules/playwright/cli.js test task-sup + results-paging + results-restart + results-artist-groups
21 passed (10.4s)   EXIT=0
```

### E11 — PASS：88 行全覆盖

```text
G_ITEMS=790 NONG_ITEMS=62 UNION_ITEMS=852 UNION_SEQ=88
SWEEP_ROWS=88 SWEEP_UNIQ_SEQ=88
MISSING=0 EXTRA=0 EMPTY_STATUS=0 BAD_STATUS=0
```

（统计只取 6 列主表行；文件尾部另有 5 行附录改判记录，列数 3—4，不计入主表，已单独核对其四行终态与主表一致。）

### E12 — PASS：单文件 ≤20 KB

```text
CODE_FILES=338  GT20000=0  MAX=src\server\main.js 19946B
```

12 种扩展名口径；`pinyin-table.json`（266981 B）不在代码扩展名内，未承载本轮逻辑。

### E13 — PASS：gate 四段（均我自跑）

| 段 | 我的输出 | EXIT |
|---|---|---|
| 全量 Node | `tests 894 / pass 893 / fail 0 / skipped 1` | 0 |
| 校验器 | `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`（统计 已实现 227 / 未实现 84 / 待依赖 4）、`PASS ZERO-READER keys=823` | 0 / 0 / 0 / 0 |
| build | `✓ built in 16.04s`，`dist/web` 三产物 | 0 |
| 全量 e2e | `232 passed (1.3m)` | 0 |

### E14 — PASS：结构四项

**a 单权威与旁路**：阶段标注 `scheduler.js:4`（唯一）；任务异常交付 `engine.js:155`；failure 事件与 `detail.type` 写入 `scheduler.js:111—126`；类型→标签 `labels.js:210—216`；故障链展开键 `task-state.js:142`；历史分页 `task-state.js:204—212`；汇总派生 `results.js`。本轮无新增产品文件，两个产品文件净变动 `engine.js +11/−15`、`scheduler.js +21/−4`，与整改单声明逐条对上（我以受控逆放构造 before 副本做归一化 diff，无第四处变化）。

**b 零消费者导出（按模块解析，比 r6 的全局同名法更严）**：

```text
MODULES_PARSED=337 FILES_WITH_EXPORTS=169 EXPORTED_SYMBOLS=558 ZERO_CONSUMER=0
```

方法：把 import 解析到具体目标文件、排除整条 `ImportDeclaration` 子树、具名/默认导入须有同名标识符真实读取、命名空间导入须有 `ns.X` 成员读取。`stage` 计数为 558 中的新增一项，消费者为 `engine.js:1`（15 处调用）与 `scheduler.js:88/:90`。

**c 领域脱 UI**：

```text
node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"
ℹ tests 174 / pass 174 / fail 0
```

**d 同一事实出现次数**：

| 事实 | 权威定义次数 |
|---|---:|
| 三类错误→标签映射 | 1（`labels.js:210`） |
| 「抓取收录失败」执行文案 | 1（`labels.js:211`） |
| 「封面下载失败」执行文案 | 1（`labels.js:190`，经 `TASK_TERMS` 引用） |
| 「写盘/保存失败」执行文案 | 1（`labels.js:213`） |
| 阶段标注机制 | 1（`scheduler.js:4`） |
| failure 事件写者 | 1（`scheduler.js:111`） |
| 9 场景断言口径 | 1（`SAVE_WRITE_TRIGGERS` 表 + `assertPersistedSave`） |

`grep -rn "封面下载失败|抓取收录失败|写盘/保存失败" src` 的其余命中只有 `engine.js:90/:92` 两行注释引述，非第二份执行实现。

## §红→绿逐条复跑：R5-B01

**改前（我受控逆放 r6 的三处语义，其余字节不动：`stage` 移回 engine 私有、`setRoundStatus`/`complete`/`afterTask` 移出 try、`afterTask` 三写去 stage、`reTier` 去 writer、`atBoundary` 去 stage）**

```text
cd d:/tmp/r7-before   # src+tests 全量副本，仅上述语义逆放
node D:/tmp/r7-before-repro.mjs
round_running   count=0 types=[] labels=[] BAD result=fulfilled
task_done       count=0 types=[] labels=[] BAD result=fulfilled
round_settling  count=0 types=[] labels=[] BAD result=fulfilled
round_closed    count=0 types=[] labels=[] BAD result=fulfilled
release         count=0 types=[] labels=[] BAD result=fulfilled
settlement      count=0 types=[] labels=[] BAD result=fulfilled
snapshot        count=0 types=[] labels=[] BAD result=fulfilled
yield           count=1 types=[null] labels=["未知"] BAD result=fulfilled
tier            count=1 types=[null] labels=["未知"] BAD result=fulfilled
ERRORS=9
AssertionError [ERR_ASSERTION]: known task storage writes must persist save
9 !== 0
EXIT=1
```

同一副本跑整改方新增的 9 条永久用例：

```text
cd d:/tmp/r7-before && node --test tests/integration/crawl/failure-stage.test.js
✔ 261-09/261-10 真实失败阶段分类…（前 4 条既有用例全过）
✖ R5-B01 save 阶段记录：round_running 拒写
✖ R5-B01 save 阶段记录：task_done 拒写
✖ R5-B01 save 阶段记录：round_settling 拒写
✖ R5-B01 save 阶段记录：round_closed 拒写
✖ R5-B01 save 阶段记录：release 拒写
✖ R5-B01 save 阶段记录：settlement 拒写
✖ R5-B01 save 阶段记录：snapshot 拒写
✖ R5-B01 save 阶段记录：yield 拒写
✖ R5-B01 save 阶段记录：tier 拒写
ℹ tests 13 / pass 4 / fail 9
EXIT=1
```

**改后（当前候选）**

```text
node D:/tmp/r7-r5b01-repro.mjs      → 9 行全 OK，ERRORS=0，EXIT=0（明细见 E03②）
node --test tests/integration/crawl/failure-stage.test.js
ℹ tests 13 / pass 13 / fail 0 / skipped 0
EXIT=0
```

**结论：R5-B01 真关闭。** 9 个场景均满足「≥1 条 failure 且每条 `type==='save'`、标签「写盘/保存失败」」；负向 `type:null`→「未知」未被吞掉。

**未回退项逐条**

| 项 | `file:line` | 我的证据 |
|---|---|---|
| entry 级失败隔离 | `engine.js:212—224` try/catch | `node artifacts/B04/evidence/m6-r4-repro.mjs` → `result="fulfilled"`、`visited=["u1","u2","u1"]`、`events=[{"type":"crawl"},{"type":"crawl"}]`、无 running 残留；`632` 两例 2/2 通过 |
| crawl/cover/save 三分类 | `labels.js:210—214` | 三标签互异（E03①），`failure-stage.test.js` 首条用例通过 |
| 删除 `original` | `labels.js:210—214` 无该键 | `failureLabel('original')===TASK_UNKNOWN`，负向断言在 `failure-stage.test.js:100`、`task-notes.spec.js:67/:68` |
| `failRetryable` 唯一失败写者 | `scheduler.js:111`，调用仅 `engine.js:155` | `grep -rn "failRetryable(" src` 只有定义 + 一处调用 |

**afterTask 专项（本轮重点核）**：`engine.js:168—176` 函数体确为「2 查询 + 3 写」——

```js
function afterTask(task) {
  if (!repository.roundHasUnsettledTasks(task.round_id)) {      // :169 查询，未包
    stage('save', () => gates.markScanComplete(task.round_id)); // :170 写，包
  }
  for (const round of repository.listRoundsByStatus('settling')) { // :172 查询，未包
    stage('save', () => gates.applySimilarity(round.id));        // :173 写，包
    stage('save', () => rounds.closeIfIdle(round.id));           // :174 写，包
  }
}
```

`afterTask(task)` 在 `:148` 置于唯一 try 内、未整体包裹。三个写函数均为同步函数（`gates.js:18/:30`、`rounds.js:41`），不存在未 await 的浮空 Promise。

## §观察项（不阻断，只记）

- **O-r7-01**：`stage` 从 engine 私有移入 `scheduler.js` 顶部后，该文件的模块头注释（`// 任务与调度（seq 615/619/620…）`）落到函数定义之后，模块文档不再位于文件首。属可读性/内聚小瑕，无功能影响；移动是二审 r5 补丁指定的做法（避免两份实现）。
- **O-r7-02**：阶段标注粒度停在「编排函数入口」——`scheduler.complete`、`gates.markScanComplete`、`gates.applySimilarity`、`rounds.closeIfIdle` 内部各自先读后写，若其**读**失败会被标成 `save`。与 `afterTask` 自身「2 查询不包」的口径不同层，本轮不阻断（二审 r5 补丁同样整体包裹 `complete`）；若要更精细，需再下沉一层，属后续可选优化。
- **O-r7-03**：调度层仍有未标阶段的写点：`scheduler.js:75` `reTier` 默认 writer、`:79` `updateTask(status:'running')`、`engine.js:190` 失败任务回队、`engine.js:213/:214/:219/:223` entry 开轮/建任务/队列结算。这些写点无「已有任务的失败上下文」，与二审 r5 §E03.2 已判「成立」的同类项同口径，本轮不重开。
- **O-r7-04**：`reTier(task, write = (fn) => fn())` 的默认 writer 是隐式恒等函数，`claimNext:75` 依赖默认值。语义正确且为既存调用点服务，但显式传入会更易读。
- **O-r7-05**：`m6-sweep.md` 第 261 行依据文字仍沿用旧「四类」措辞、未指向新增 `failure-stage.test.js:116/:132`；二审 r5 观察项 3 已记，本批未改，建议第二段勾选时统一。
- **O-r7-06**：`settlement` 场景 1 条、其余 2 条事件的差异来自 `enqueueRescan` 的重试回环（失败→回队→再失败），不是断言口径不一致；断言用 `>=1` 已在用例注释与整改报告中说明。
- **O-r7-07**：`stage` 的异步分支用 `result instanceof Promise` 判定；当前全部调用点返回同步值或原生 Promise，无影响。若将来引入非原生 thenable，需改为 `typeof result?.then === 'function'`。
- **O-r7-08**：全量 `node --test` 我连跑 1 次即 894/893/0/1；此前几轮出现过 `platform/sessions.test.js`、`artifacts/B03/snapshots/**` 的全量偶挂，本轮未复现（该两类文件本轮未改、mtime 早于窗口），不据此判产品缺陷。

## 结论

F01—F05 五项全部成立；E01—E14 十四项全部 PASS，无 FAIL。R5-B01 的 9 个拒写场景在改前全红（7 个零事件、2 个 `null`）、改后全绿（每条 `save` / 「写盘/保存失败」），且负向「无阶段意外仍为未知」保留、entry 级失败隔离与三分类未回退。

FINAL: PASS/0 | FAIL/0
