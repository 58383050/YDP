# B04 M6 一审 r1 报告

- 审核对象：B04 M6（收口：88 行归属、R1—R6、SUP 十项、5 个 seq 登记、852 句义务判定）
- 审核席：`r275-b04-m6-review-i4`（只读审核，**只判不写账**）
- 报告性质：只增不改；本轮判定与判据保留在本文件，整改后 `--resume` 本会话逐条复核关闭
- 写入范围：本文件 + `artifacts/B04/m6-obligation-verdict-r1.md`（852 行判定表）；`src/**`、`tests/**`、`artifacts/B04/fill.json`、`artifacts/B04/rule-table.md`、`ledger/**` 均未改

## 判据（项目最高要求，五项原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 读过的交付物（只读）

`artifacts/B04/evidence/m6-closeout.md`（228 行）、`evidence/open-deferred.md`（52 行）、`m6-sweep.md`（171 行）、`m6-obligations.md`（903 行 / 790 句）、`m6-obligations-nong.md`（117 行 / 62 句）、`evidence/m6-b04-r-red.txt`、`m6-gate-node.txt`、`m6-gate-validators.txt`、`m6-gate-e2e.txt`；`ledger/DECISION_LEDGER.md`（211 行）；新用例 `tests/integration/crawl/b04-r2-seq90-gate.test.js`（59 行）、`tests/integration/crawl/pool-coexistence.test.js`（46 行）、`tests/e2e/dashboard/dashboard-shell.spec.js`（223 行）全文；SUP 相关 `task-sup.spec.js`、`results-paging.spec.js`、`results-restart.spec.js`、`results-artist-groups.spec.js`、`sup-07-paging-no-side-effect.test.js`、`scheduler.test.js` 全文；实现面 `gates.js`、`task-state.js`、`task-view.js`、`labels.js`、`TaskFailureTimeline.vue`、`TasksPage.vue`、`RowStatus.vue`、`AppBar.vue` 相关段。

---

## 1. 候选哈希（开工 / 收工）

口径：`src` + `tests` 全文件（含 `.json`），路径字节序排序，每行 `sha256[:16] + 空格 + 宽度 8 右对齐字节数 + 两空格 + 相对路径`，行间 `\n` 且末尾 `\n`，再取整串 sha256。脚本 `D:/tmp/verify-manifest2.cjs`（**独立重算，未引用主控数字**）。

| 时点 | 命令 | 输出 |
|---|---|---|
| 开工 | `node D:/tmp/verify-manifest2.cjs` | `FILES=353 BYTES=23431 MANIFEST=9536fe6372d574fb2ece4ff41909b23ebdde82a4a6f67fa6404c58b7ba407a12` |
| 收工 | 同上 | `FILES=353 BYTES=23431 MANIFEST=9536fe6372d574fb2ece4ff41909b23ebdde82a4a6f67fa6404c58b7ba407a12` |

- 两次一致，且与主控声明一致 → **候选未被本审核轮次或未申报改动影响**。
- 方法备注（首次自算曾不一致的原因，留作后续复核参考）：必须按字节序比较（`a < b`），用 `localeCompare` 会得到不同顺序；`BYTES` 是**清单文本长度**（23431），不是文件字节和。

---

## 2. 852 行义务判定（必判 1）

判定表：`artifacts/B04/m6-obligation-verdict-r1.md`（852 数据行 / 248280 B，列序与源表对齐：`项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言`）。逐行判、无抽样、无合并。

| 源表 | 行数 | in | partial | out | 非义务 |
|---|---|---|---|---|---|
| `m6-obligations.md`（G 段） | 790 | 594 | 8 | 8 | 180 |
| `m6-obligations-nong.md`（非 G 段） | 62 | 57 | 0 | 0 | 5 |
| **合计** | **852** | **651** | **8** | **8** | **185** |

判定口径：
- `in`：该句义务已有可运行证据（代码位置 + 用例名/行 或 命令 + 输出）。
- `partial`：实现在场，但缺**该句义务本身**的可运行断言（邻句/邻号用例不算）。
- `out`：无实现或无运行证据。
- `非义务`：命中过程/范围/版本/声明/元数据/空句标记，逐行写明命中标记名。

### 2.1 非义务 185 行理由分布（逐行已写入判定表「实跑断言」列）

| 理由（命中标记） | 行数 |
|---|---|
| 含「既有裁决沿用声明」（G265 撤销/V08/17 项等） | 46 |
| 含「交接基线/字节保留声明」（唯一基线/947 份/SHA256） | 31 |
| 含「本轮范围限定」 | 28 |
| 含「GRILL_ONLY/NOT_RUN 标记」 | 15 |
| 含「不制作HTML声明」 | 11 |
| 含「空句」 | 10 |
| 含「范围/效力声明」（仅规定/仅涉及/不构成等） | 8 |
| 含「待后续/另议」 | 8 |
| 含「原文保留声明」 | 8 |
| 含「元数据键」（`id=`/`decision_ref=` 等） | 5 |
| 含「未决声明」 | 4 |
| 含「过程标记」 | 3 |
| 含「未实现未测试声明」 | 2 |
| 含「不触碰源码声明」 | 2 |
| 含「编号登记」 | 2 |
| 含「未开发声明」 | 1 |
| 含「显式假设数据」（`纯假设、非运行数据`） | 1 |

自检：初版分类把 8 条以「例如/示例」开头的**算式例子**误判为非义务，本轮逐条复核后改判 `in`（`201-03`、`203-02`、`204-02`、`205-03`、`206-03`、`210-02`、`311-04`；这些例子对应 `counters.js` 的 `partialWorks`/`已重复图片页`/`待确认页` 口径与 `orderTimeline` 按恢复时间排序，均有实现与用例）；`323-08` 保留非义务（原文自带「纯假设、非运行数据」）。另抽样 20 条非义务行人工核对，均属范围/版本/过程声明。

关于「说明／背景」类行（272 行，其中 `in` 176、非义务 96）的判定立场：**不按类型一刀切**。曾试验「无规范词即判非义务」，会把 `633-01`（共用 FIFO 队列按进入顺序执行）、`637-02`（未成功项继续自动重试、成功后入流）、`320-13`（来源卡宽屏三列/窄屏纵向）这类**陈述式但可执行**的义务误判为非义务，故放弃该规则。现行口径：只要句子给出可核的产品约束（含陈述式），判 `in`；仅命中过程/范围/版本/声明/元数据/空句标记才判非义务。宁可把背景句记入 `in`（不掩盖缺口），不把陈述式义务降为非义务。

### 2.2 阻断行（16 行，分布 5 个 seq）

| seq | 行号 | 判 | 性质 |
|---|---|---|---|
| 199 | 199-01…199-06 | out（6） | 「本轮联网取得有效详情」计数口径无实现、无本批证据；`grep validDetail\|有效详情 src tests` 仅命中 `tests/unit/crawl/counters.test.js:4` 的注释（r5 已删除冒充用例） |
| 307 | 307-02、307-15 | out（2） | 故障链**展开状态继承**未实现：`orderTimeline` 合并条目 `...chain.recovery`（`task-state.js:127`）使合并后 id＝恢复事件 id，`toggleEvent` 只按 id 切换（`task-state.js:96-98`），`eventAfterNewEvent` 原样返回（`task-state.js:99-101`）→ 展开状态不随 `chainId` 迁移 |
| 261 | 261-03/06/07/09/10 | partial（5） | 标签表在场（`labels.js:186-201`），零可运行断言（`grep TASK_TERMS\|TASK_SHORT_NOTE\|TECH_TERM_NOTE\|task-detail-notes tests` = 0 命中） |
| 264 | 264-03、264-06 | partial（2） | 同上（防误读四提示无断言） |
| 285 | 285-01 | partial（1） | 「两个独立滚动区域尽量利用可用高度」有实现（`TasksPage.vue:284` `height: calc(var(--dash-body-max) - 40px)`），但 `task-scroll.spec.js` 只断言独立滚动（`:73`）与纵向分组（`:38-56`），**无高度占用断言**；该文件 `:34` 注释写了「两栏高度＝视口可用高度」，仅注释不构成证据 |

其余 651 + 185 = 836 行无 out/partial。

---

## 3. B04-R1…R6 六项红→绿（必判 2）

红前证据：`artifacts/B04/evidence/m6-b04-r-red.txt` 记录改前 `grep -rn "B04-R" tests` 仅 1 行注释命中（`engine-egress.test.js:1` 的「818-B04-R4 供给面」），**用例名含 B04-R 的 `test(` 行 0 命中** → 开工时六项确无可运行证据。该文件同时印证 R4 的供给面另有其测（`engine-egress.test.js`），与本轮 R4 的「队列留置」面互补而非重复。

| 编号 | 用例（文件:行） | 实际断言 | 与邻用例的区分 | 判定 |
|---|---|---|---|---|
| R1 | `tests/e2e/dashboard/dashboard-shell.spec.js:189` | `content-slot` 可见 → `dashboard-toggle` 可见 → 点击 → `dashboard-page` 可见；页签文案等于 `['端口监控','抓取任务','抓取成果','运行状态']`；不含「全部数据为示例」「独立预览」 | 断言的是**入口可达 + 集中呈现可核信息**（四个真实页签 + 无示例数据），不是仅断标题；与 seq 1092 同一断言面（1092 的 loc 即 `AppBar.vue:11` 的 `dashboard-toggle`） | 成立 |
| R2 | `tests/integration/crawl/b04-r2-seq90-gate.test.js:17` | `releasedDuringScan.every(n => n === 0)`（`:53-54`）；`releaseSet(startupRound)=1`、`pendingSet(startupRound)=1`（`:55-56`） | 断言的是**未过门槛样本不提前入流**（留在 `gate_pending`），不是「门控存在」的复述 | 成立 |
| R3 | 同上 `:33-41`、`:57` | 真实前置：`crawl.rounds.openRescanRound()`（`:33`）+ `ensureTask({scope:'full_history'})`；`releaseSet(backfillRound)=0`（`:40`）、`pendingSet(backfillRound)=1`（`:41`）、`releaseSet(backfillRound)=0`（`:57` 全程） | 前置是真的补扫轮（不是伪造 `roundId`）；读同一 `crawl.gates` 面（`:52` 注释声明不双计），未另立第二套判定 | 成立 |
| R4 | `tests/integration/crawl/pool-coexistence.test.js:17`、`:38-44` | 占满 `LIMITS.AJAX_CONCURRENCY_PER_PORT` 后第 4 个 `settled === false`（`:38`）、`rejected === false`（`:39`）；`release()`（`:42`）后 `granted.port === port`（`:44`） | 断言的是**被压任务留队列（wait 未兑现、未改判失败/丢弃）并在空档继续**；`engine-egress.test.js:11` 断的是出网供给面，不是队列留置 | 成立 |
| R5 | `tests/e2e/dashboard/dashboard-shell.spec.js:208` | 刷新前读 `/api/dashboard/tasks` → `rec.writes.length = 0` → `page.reload()` → `assert.deepEqual(after, before)` + `assert.deepEqual(rec.writes, [])` | 断言的是**零写 + 列表逐项相等**（不是「页面能打开」）；与 seq 614/1100 同一判定（刷新不产生新轮） | 成立 |
| R6 | 同 `b04-r2-seq90-gate.test.js:58` 注释 | 无独立用例，登记在 R2/R3 用例内 | 登记型，符合「R6 只登记」 | 成立（登记型） |

自跑（本轮）：
```
node --test tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
→ 20 pass / 0 fail（含调度、引擎、轮次用例同批跑通）

npx playwright test tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R" --reporter=line
→ 2 passed (3.2s)
  [1/2] B04-R1 …（:189）
  [2/2] B04-R5 …（:208）
```
R1—R6 六项全部成立，无阻断。

---

## 4. SUP 十项独立审核（必判 3）

判据取 `ledger/DECISION_LEDGER.md` §2 的「验收断言」（不取 closeout 自述），逐项 grep 点名用例并读断言行。

| SUP | §2 验收断言要点 | 点名用例（文件:行） | 实际断言 | 独立？ | 判定 |
|---|---|---|---|---|---|
| 03 | 确证空历史：标题禁用/低强调＋暂无记录，点击与键盘均不展开，无假轮次/空白卡/页码 | `task-sup.spec.js:24`；`task-routes.test.js:196` | `toContainText('暂无记录')`、`toBeDisabled`、`aria-disabled`、`opacity<1`、`focusable=false`、body/round/detail 计数 0、`rec.writes=[]` | 是 | 成立 |
| 04 | 45 位画师分 3 页，点第 3 页一次直达只发一次 `page=3`，渲染末页 5 位；来源筛选/搜索不清空 | `results-paging.spec.js:19`（断在 `:27`）；`results-routes.test.js:157` | `expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }])`、`artist-group` 5 个、首/末名 `画师041/045`、`data-total=45`、`aria-current` | 是 | 成立（承接说明见 O-07） |
| 05 | 三档与插队：档1/降档2/从未勾选档3；优先级变化只改次序；高档排队时边界让位 | `tests/unit/crawl/scheduler.test.js:6`、`:30`、`:49` | `first.artist_id=1`→`second.tier=2`（进度不重置）→`third.tier=3`；`progress_json` 不变、`listTaskEvents().length=1`；`atBoundary` 前后翻转 | 是（3 个 D019 分项各有断言） | 成立 |
| 07 | 历史翻页/直达/返回往返 10 次：请求计数、任务状态、轮次成果、整轮汇总四不变 | `task-sup.spec.js:51`；`sup-07-paging-no-side-effect.test.js:41` | `rec.writes=[]`、`bodies` 去重为 1、`summaryBefore=0`；`d.task.status` 不变、`deepEqual(d.lastRound, first.lastRound)`、`history.rounds.length` 不变、`snapshotSideEffects` 全表相等 | 是 | 成立 |
| 08 | 翻页后返回原页，该页此前展开的画师组全部收起；返回后仍可再开 | `results-artist-groups.spec.js:138` | 展开 0/1 → 翻页 2 → 回 1 → 两组 `data-open=0`；再点 → 两组 `data-open=1` | 是 | 成立 |
| 09 | 翻到第 3 页后重启回第 1 页，页码不落 `ui_pref` | `results-restart.spec.js:8` | `pref.status()=404`、`error='pref_not_found'`、reload 后 `data-page=1`、`requests[0].page=1`、`aria-current` 切换 | 是 | 成立 |
| 10 | 批次缩小后原第 3 页被钳到末页：显示第 1 页、只 1 个页号、无空白页与假画师 | `results-paging.spec.js:36`；`results-routes.test.js:157` | `data-page=1`、`requests.at(-1).page=3`、`artist-group` 5 个、`results-pager` 计数 0、`data-page-count=1` | 是 | 成立 |
| 12 | 页码切换/开合重置重复 5 次：抓取/下载/探活计数、后台任务、身份、成果统计四组不变 | `task-sup.spec.js:76`；`sup-07…:61` | `task.id/artistId/roundId` 不变、`deepEqual(progress,{account:0,record:3})`、`deepEqual(history.rounds, …)`、`created_at` 不变、`port_observation=0`、`rescan_queue=0`、`snapshotSideEffects` 相等 | 是 | 成立 |
| 14 | 切画师/任务：计数不增、任务快照逐项相等、旧轮次不因切换被改写 | `task-sup.spec.js:104`；`sup-07…:84` | `task.id` 属当前真实任务、`status/artistId/roundId` 与快照相等、`crawl_round=3`、`crawl_round_stat=0`、`snapshotSideEffects` 相等 | 是 | 成立 |
| 15 | 切页/切画师前后后台任务快照逐项不变（与 SUP-12/14 各自独立断言） | `task-sup.spec.js:123`；`sup-07…:106` | `after` 去重为 1 且等于切换前对应快照；`deepEqual(taskSnapshot(), beforeTasks)` | 是 | 成立 |

- 四项「独立登记」（07/12/14/15）：四个用例体分别断不同对象（翻页往返 / 页码+开合重置 / 切画师 / 切页+切画师快照），循环次数与断言集不同，**不是同一断言改名**。
- SUP-04 的「来源筛选与名称搜索不清空」不在 SUP-04 用例内直接断言，而由 `G-CAND-380` 族承接（`results-source-filter.spec.js:17/26`、`results-search.spec.js:37`、`results-paging.spec.js:27/62` 均带 `sources:''`），翻页重取保持 `q`/`sources` 不变；判定为**可接受**，但台账 §2 未写承接指针，记 O-07。
- 自跑：`-g "SUP-"`（四个 e2e 文件）→ **10 passed (6.8s)**。

---

## 5. 5 个 seq 登记（必判 4）

| seq | 原件 | 义务要点 | 落点（文件:行） | 判定 |
|---|---|---|---|---|
| 253 | G-CAND-262 族 | 分页方案待定，登记为 OPEN_DEFERRED，不得标已达标 | `evidence/open-deferred.md:1/4/41/45/51`；§三 与 G-CAND-264/267/283/284/285 的不符逐条列表；§四 三条复检条件 | 成立 |
| 256 | G-CAND-269 | 门控顺序（先查重/门控再入流）登记 | `m6-closeout.md` §5 | 成立 |
| 257 | G-CAND-270 | 本批交付物负向清单（不产出整页 HTML / 实尺截图 / 可操作 UI 仿真） | `m6-closeout.md` §6 | 成立 |
| 265 | G-CAND-279 | 阶段确认（53 项审计 24/5/17/4/3） | `m6-closeout.md` §7 | 成立 |
| 266 | G-CAND-280 | 分页方向 | `m6-closeout.md` §8 | 成立 |

253 机检（本轮自跑）：
```
grep -nE "已达标|PASS|RESOLVED|已关闭|已完成|已实现" artifacts/B04/evidence/open-deferred.md
→ 0 命中
grep -c "OPEN_DEFERRED" artifacts/B04/evidence/open-deferred.md
→ 5（:1/:4/:41/:45/:51）
```
§四 三条复检条件在场（原文逐条可核）；§三 与 G-CAND-264/267/283/284/285 的不符已列表，未把推迟写成「已解决」。

257 专项判定（「本批是否真的没有产出整页 HTML / 实尺截图 / 可操作 UI 仿真」）：
- `artifacts/B04/` 下无 `.html` 交付物；`evidence/` 目录仅 `.md`/`.txt`。
- `artifacts/B03/screenshots/**` 有本批新增图片，但 §6 已声明其为 `proof.js` 全局 auto fixture（`shotAfterEach`）的**副作用**，非交付物；本轮核对 `tests/e2e` 无新增截图断言指向 B04，声明与实产一致。
- 结论：**本批确未产出**整页 HTML / 实尺截图 / 可操作 UI 仿真；登记成立。

---

## 6. E 表 88 行终态（必判 5）

机检复算（本轮自算，未引用主控数字）：
```
主表数据行 88；已实现 34 / 待依赖@B05/B06 54 / 未实现 0
另：风险提示表 7 行、与主控预分对照差异表 3 行（合计 98 行以数字开头）
```

### 6.1 34 行「已实现」抽查（10 行，逐行核 `文件:行` 在界内、行内容与义务相关）

| seq | 引用位置 | 该行实际内容 | 用例/断言 | 判定 |
|---|---|---|---|---|
| 133 | `src/server/crawl/task-view.js:28` | `export function createTaskView({ db, repository, counters, artistName, clock })` | `task-routes.test.js:132` 详情只读投影 | 成立 |
| 197 | `src/server/crawl/counters.js:14` | `export function checkedStat({ ids, batchReliable })` | `counters.test.js` 检查/保留口径 | 成立 |
| 248 | `src/server/crawl/counters.js:141` | 未知时 `workCounts/newPageTotal` 一并 `null` | 同上（未知不冒充整数） | 成立 |
| 261 | `src/web/dashboard/labels.js:186` | `TASK_TERMS` 表 | **无点名断言** | **不成立**（见 §9 M6F-B02） |
| 285 | `src/web/dashboard/task-state.js:12` | `DEFAULT_SPLIT_RATIO = 0.35` | `task-scroll.spec.js:73` 只断独立滚动 | **不成立**（见 §9 M6F-B04） |
| 307 | `src/web/dashboard/task-state.js:93` | 注释「294/295/308/309/310…」 | `task-state.test.js:72` 断的是**来源次级单开**（`toggleSource`），不是故障链展开继承 | **不成立**（见 §9 M6F-B01） |
| 320 | `src/server/crawl/counters.js:117` | `if (p.state === 'new')` | `counters.test.js` 新增页口径 | 成立 |
| 435 | `src/server/crawl/counters.js:141` | 未知时整体 `null` | `counters.test.js` | 成立 |
| 629 | `src/web/artist-panel/RowStatus.vue:29` | `queued: '全量重扫排队中'` | `row-state.spec.js:81`（点名 120/1005） | 成立（邻号覆盖，记 O-06） |
| 1092 | `src/web/shell/AppBar.vue:11` | `data-testid="dashboard-toggle" @click="openDashboard"` | `dashboard-shell.spec.js:189` B04-R1 | 成立 |

`文件:行` 界内校验：E 表引用的 38 个文件、全部行号均在文件行数内（0 越界）。

### 6.2 邻号覆盖是否够格

判定原则：**义务的核心可观察结果**被某用例断言到即算覆盖，不要求用例名含该 seq；仅当断言落在**相邻义务**上（如 285 的「独立滚动」之于「高度占用」、307 的「来源单开」之于「故障链继承」）才判不成立。

- 可接受（邻号覆盖）：133/244/249/267（`task-routes.test.js:132` 详情投影覆盖「详情只读」核心）、618（`TasksPage.vue:6` 组件面 + 服务侧无通知端点，负向义务）、629（`RowStatus.vue:29-33` + `row-state.spec.js:81` 文案断言）、1017/1067（跟随行，证据衍生自 133/636—639）。
- 不接受：261、264（标签义务零断言）、285（高度占用零断言）、307（引错义务面）。

### 6.3 54 行「待依赖 @B05/B06」

```
grep -rn "createEngine(\|createGates(\|routeDiscovery(" src
→ src/server/crawl/engine.js:8   export function createEngine({
→ src/server/crawl/gates.js:9    export function createGates({ repository, clock }) {
→ src/server/crawl/gates.js:63     routeDiscovery({ artistId }) {
→ 生产接线 0 处（三处均为定义/返回对象方法）
sed -n '228,232p' src/server/main.js
→ 「本 M 未构造 engine（功能欠账，见 artifacts/B04/m1-report.md §5-1；接线随 B05/B06 组合根落地）」
```
判定：54 行「服务侧半区未接线」的归属成立，`@B05/B06` 指针可核。

差异行复核：
- `622/623` 与 `625`：均由「需读码核」改判 `待依赖 @B05/B06`；622/623 服务半区未交付（与 54 行同类），625 服务半区已交付但 UI 半区以全仓 grep 反证（web 无 rescan 发起方、右键仅 144 两项）——反证成立但不属正向证据，记 O-06。
- `199`：E 表标 `待依赖 @B05/B06`，而 `fill.json` 仍为 `未实现`（depends `@B05/B06`）→ 账目口径不一，记 O-01（不占阻断）。

### 6.4 无据终态（必判 5 的阻断面）

| seq | E 表给的证据 | 反例 | 结论 |
|---|---|---|---|
| 261 | 「`labels.js:186/194/201` …＋`task-page.spec.js` 文案面覆盖」 | `grep -rn "TASK_TERMS\|TASK_SHORT_NOTE\|TECH_TERM_NOTE\|task-detail-notes" tests` → **0 命中**；`grep -rn "服务器无响应" tests` → **0 命中**（`缓存命中` 仅 1 处**负向**断言 `runtime-page.spec.js:74`） | 无据终态 |
| 264 | 同上 | 同上 | 无据终态 |
| 307 | 「`tests/unit/web/task-state.test.js:72`『292/293/306/307/308 来源次级单开』」 | 该用例断 `toggleSource(null,'Y')`/`toggleSource('Y','P')`/`toggleSource('D','D')`，与「展开状态随故障链迁移」无关 | 引错义务面 = 无据终态 |
| 285 | 「`task-scroll.spec.js:73`『280 两栏独立滚动』」 | 该用例只断 `scrollTop` 互不影响；无高度/留白断言 | 部分无据（记入 M6F-B04） |

---

## 7. 自洽与 gate（必判 6）

### 7.1 账目自洽（自跑）
```
node tools/verify-batch-table.mjs B04
→ 统计：已实现 227 / 未实现 84 / 待依赖 4
→ PASS BATCH-TABLE B04
```
`fill.json` 独立统计：`keys=315`，`{"已实现":227,"未实现":84,"待依赖":4}`，与末行一致。`待依赖` 4 行为 250(@M5)、277(@M4)、625(@M4)、1092(@M4,@M5)。

### 7.2 本批未写账 / 未改 src
```
ls -la --time-style=+%Y-%m-%dT%H:%M:%S artifacts/B04/fill.json artifacts/B04/rule-table.md
→ 2026-11-14T17:34:32（早于本批任一证据产物 18:08:02）
find artifacts/B04/fill.json artifacts/B04/rule-table.md ledger -newer artifacts/B04/evidence/m6-closeout.md
→ 空
find src -type f -newer artifacts/B04/m6-sweep.md | wc -l
→ 0
```
- `fill.json`/`rule-table.md` 相对 HEAD 为 `M`（属 M4/M5 期工作树改动），但**本批证据期未触碰**。
- `ledger/**` mtime 为 2026-11-04 / 2026-11-10，本批未改。
- `src/` 零改动：mtime 检查 0 个新于本批产物，且候选清单哈希与开工一致（见 §1）。

### 7.3 gate 自跑
```
node --test
→ tests 873 / pass 872 / fail 0 / skipped 1 / duration 13093.5 ms

node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS S6 后发需求对应 — 19 条 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 → 统计：已实现 227 / 未实现 84 / 待依赖 4 / PASS BATCH-TABLE B04
node tools/verify-readers.mjs      → PASS ZERO-READER keys=823
```
单文件体积（两种口径，均自跑）：
- 按 pre-commit 钩子扩展名（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）→ **count=0**（与 `m6-closeout.md` §10 声明一致）。
- 按 `AGENTS.md` §6 原文（无扩展名过滤）→ **count=1**：`src/server/pinyin-table.json` 266981 B（未入 git 的 `??` 数据表，已含在候选清单 353 内；`search-match.js:10` 读取）。记 O-02，不判阻断（钩子不拦 `.json`，属文档口径不一致）。

### 7.4 e2e 自跑范围（如实声明）
- 自跑：`dashboard-shell.spec.js -g "B04-R"` → **2 passed (3.2s)**；四个 SUP e2e 文件 `-g "SUP-"` → **10 passed (6.8s)**。
- **未自跑**：全量 224 条 playwright（时间成本），引用 `artifacts/B04/evidence/m6-gate-e2e.txt`（224 passed）。
- `dist/` 同步：`find src/web -newer dist/web/index.html` → 空（`dist/web/index.html` 18:07:57 晚于全部 `src/web` 文件）→ 无需 rebuild，e2e 跑的是与源同步的产物。
- 环境：Playwright 需 `PATH` 注入 `C:\Program Files\nodejs`（`webServer` 找不到 node），属环境配置，非产品问题。

---

## 8. 观察项（不占阻断数、不占轮次）

- **O-01** `fill.json` 的 199 = `未实现`（depends `@B05/B06`），E 表 199 = `待依赖 @B05/B06`；同一行两账口径不一。回填时二选一并同步：或把 `fill.json` 改 `待依赖`，或把 E 表改 `未实现`（后者会使「未实现 0」的结项口径不成立）。
- **O-02** `AGENTS.md` §6 体积机检命令未带扩展名过滤，与 `pre-commit` 钩子口径不同（count=1 vs 0）；建议文档统一为钩子口径，并明示 `.json` 数据表不计。
- **O-03** `src/server/pinyin-table.json` 未入 git（`??`），但在候选清单内；建主干 `git add` 时须一并纳入，否则清单与提交不一致。
- **O-04** E 表 54 行统一标 `@B05/B06`，其中 625 在 `fill.json` 原为 `@M4`；回填须同步 `depends`，并由 B05/B06 认领 625 的 UI 半区。
- **O-05** 261/264 的防误读提示在 `TaskDetail.vue:69-77` 渲染，但无 `task-detail-notes` 的 e2e；补断言时建议同时断「四提示在场」与「技术术语表可用」，避免只断容器存在。
- **O-06** 邻号覆盖行（133/244/249/267、618、629、1017/1067、622/623/625）建议在账目「证据」列显式写「邻号覆盖」字样，避免后续被误读为点名证据；625 的 grep 反证同理标注。
- **O-07** SUP-04 的「来源筛选与名称搜索不清空」由 `G-CAND-380` 族承接，台账 §2 未写承接指针，建议补一行（否则后续复核易判为缺断言）。
- **O-08** `m6-closeout.md` §7 的 53 项审计表 24/5/17/4/3 之和为 53，已核；「4」「3」两类未给定义，建议补注。
- **O-09** 全量 224 条 playwright 未自跑（见 §7.4），如需闭环请在二审前补跑并留输出。
- **O-10** `m6-closeout.md` §4「5 seq 登记索引」与 `m6-sweep.md` §D 对同一事实两处维护，建议回填时只留一处指针。

---

## 9. 阻断清单

阻断口径：只对**功能缺漏**与**无据终态**；措辞/归属表述矛盾降观察项。seq 199 的 6 行 `out` 归属指针（`@B05/B06`）在两账均成立，按「待依赖是归属指针、不是欠账」不计阻断，记 O-01。

### M6F-B01 — seq 307：故障链展开状态继承未实现（功能缺漏 + 无据终态）

- 义务：`307-02`（展开中失败事件合并进恢复条目后，展开状态应随**同一故障链身份**转移）、`307-15`（展开状态只跟真实故障链绑定，不跟列表行索引/显示形态绑定）。
- 实现现状：`src/web/dashboard/task-state.js:127` 合并条目 `...chain.recovery` → 合并后 `id` 取恢复事件 id；`src/web/dashboard/task-state.js:140-142` `toggleEvent` 只按 `id` 比较；`src/web/dashboard/task-state.js:144-146` `eventAfterNewEvent` 原样返回。`TaskFailureTimeline.vue:18` 用 `openEvent === e.id` 判定展开。
- 反例：
  ```
  sed -n '140,146p' src/web/dashboard/task-state.js
  → export function toggleEvent(current, clicked) { return current === clicked ? null : clicked; }
  → export function eventAfterNewEvent(current) { return current; }
  ```
  → 无任何按 `chainId` 迁移展开状态的实现；展开失败事件后到达恢复事件，合并条目 id 变化 → 展开丢失。
- E 表 307 行引用 `tests/unit/web/task-state.test.js:72`（「来源次级单开」，断 `toggleSource`）与义务不对应。
- 整改方向：在 `orderTimeline`/`eventAfterNewEvent` 一侧按 `chainId` 迁移展开键（或让合并条目保留失败事件 id 并另存恢复 id），并补一条「展开失败 → 到达恢复 → 合并条目仍展开」的用例；同时改 E 表证据指向该用例。

### M6F-B02 — seq 261：五条用户可读短标签义务零可运行断言（无据终态）

- 义务：`261-03`（超时→「服务器无响应」）、`261-06`（429→「访问频繁」且保留原限流/退避）、`261-07`（「缓存命中」不改同义替代）、`261-09`（仅真实封面失败才显示「封面下载失败」）、`261-10`（写盘/原图/收录失败不得混报为封面下载失败）。
- 实现现状：`src/web/dashboard/labels.js:186-201` 表在场，`src/web/dashboard/TaskDetail.vue:69-77` 渲染；E 表 261 行以「`task-page.spec.js` 文案面覆盖」为据。
- 反例：
  ```
  grep -rn "TASK_TERMS\|TASK_SHORT_NOTE\|TECH_TERM_NOTE\|task-detail-notes" tests
  → 0 命中
  grep -rn "服务器无响应" tests
  → 0 命中
  ```
  （`缓存命中` 仅 `runtime-page.spec.js:74` 的**负向**断言：运行状态页不得出现该词——不能证明任务详情页的正向标签义务。）
- 整改方向：补断言「四类短标签 + 三类不得混报」，并在用例名中点明 261；或把该义务明确降为「展示常量、不单独断言」并给出可核替代证据（须用户裁定，不得由执行方自行降级）。

### M6F-B03 — seq 264：防误读四提示零可运行断言（无据终态）

- 义务：`264-03`（与 275 文案完全兼容，六词原样）、`264-06`（缓存命中≠新联网请求、请求次数≠作品数、Pixiv 访问≠节点可连接、抓取收录≠原图下载 四条不得因简化丢失）。
- 实现现状：`labels.js:194-201` `TASK_SHORT_NOTE`/`TECH_TERM_NOTE`，`TaskDetail.vue:69-77` 渲染。
- 反例：同上 `grep` → 0 命中；无 `task-detail-notes` 的 e2e。
- 整改方向：补一条断言四提示文案与顺序在场的用例（点名 264），并在 `task-detail-notes` 上加 `data-testid` 便于断言。

### M6F-B04 — seq 285：两栏高度占用无断言（无据终态）

- 义务：`285-01` 要求「两个独立滚动区域都**尽量利用 S04 当前可用窗口高度**，减少无谓底部留白，不采用无故缩短的固定小滚动框」。
- 实现现状：`src/web/dashboard/TasksPage.vue:284` `height: calc(var(--dash-body-max) - 40px)`。
- 反例：
  ```
  sed -n '70,78p' tests/e2e/dashboard/task-scroll.spec.js
  → 只断 scrollTop 互不影响（独立滚动），无高度/留白断言
  sed -n '34p' tests/e2e/dashboard/task-scroll.spec.js
  → 注释「两栏高度＝视口可用高度」，仅注释
  ```
- 整改方向：在 `task-scroll.spec.js` 增加高度断言（如两栏 `boundingBox().height` 之和占视口可用高度比例下限，或底部留白上限），点名 285；E 表证据改指该断言。

---

## 10. 结论

- 852 行逐行已判：in 651 / 非义务 185 / partial 8 / out 8；out/partial 分布 5 个 seq（199、307、261、264、285）。
- R1—R6 六项成立；SUP 十项各自独立成立；5 个 seq 登记成立（253 保持 OPEN_DEFERRED，无完成性措辞）。
- E 表 88 行机检复算一致（34/54/0）；34 行中 261/264/285/307 四行证据不成立，其余成立；54 行待依赖归属可核。
- 账目与 gate 自洽：`227/84/4`、`node --test` 873/872/0/1、四校验器 PASS、钩子口径体积 count=0；全量 224 e2e 未自跑（已声明）。
- 阻断 4 条（M6F-B01…B04），观察项 10 条。

FIRST_REVIEW: FAIL/4
