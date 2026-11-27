# B04 M6 施工一审 r5（整改 r4 后复核，续同一审核会话）

> 判据 = 项目最高要求五项（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间），审核 PASS 需五项同时成立。
> 判据来源：`D:/tmp/b04-m6-checklist.md`（与二审逐字共用；C8 已于 2026-11-15 03:18 按主控裁定改为「隔离连跑由有写权限方执行、只读方核可复算性」，本席按新口径执行并亲跑）。逐条判 F01—F05、E01—E14，未抽验。
> 被审对象：整改 r4（`artifacts/B04/m6-fix-r4.md`，`FIX: 1/1`），关闭二审 r3 的 B01（失败隔离被 r3 删除）。二审 r3 的 B02（E13 验证出口）已由主控裁定不阻断（`artifacts/B04/m6-review-sr3-b02-ruling.md`）。
> 本报告只读产物；未改 `src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/**`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`。

---

## 0. 候选与范围（先复算再判内容）

开工与收工各算一次，逐字节一致：

```
FILES=355 BYTES=23570 MANIFEST=a5a71166f8b71f089616348959061e0eb54c4a9ec9d3aa8df3f1d24948878c75
```

与派单 `FILES=355 MANIFEST=a5a71166f8b71f08…948878c75` 一致；文件数与上轮相同（无新增文件）。

本轮窗口（2026-11-15 03:20 之后）`src`/`tests` 变更仅 2 个文件，与整改单声明的改法一一对上：

```
03:38  tests/integration/crawl/rescan-queue.test.js   （新增 1 条用例）
03:39  src/server/crawl/engine.js                     （3 处：similarity 标阶段 / executeTask catch / entry 级 try）
```

- 整改单声明「未改 `labels.js`、未改 `scheduler.js`、未改任何 UI/平台/其它源文件」→ 与上表一致（`labels.js` mtime 01:38、`scheduler.js` 01:37，均早于窗口）。
- 受保护账目未动：`fill.json`／`rule-table.md` 11-14 17:34，`ledger/SCHEDULE.md`、`AGENTS.md` 11-10 22:44，`m6-sweep.md` 01:26，`open-deferred.md` 18:00，均早于窗口。`HANDOFF.md` 03:19 的变动内容是「派整改 r4」的主控记录，早于 r4 开工（03:30），不计入整改面。
- 新增文件数 0（`FILES` 355→355）；改动文件 2（engine.js 13598 B、rescan-queue.test.js 13435 B，均 ≤20 KB）。

---

## 1. 先判决：F01—F05

| 编号 | 表态 | 机检痕迹（一句话） |
|---|---|---|
| F01 功能完整 | **成立** | 二审 r3 的 B01 反例我按原脚本独立复跑：`result="fulfilled" visited=["u1","u2","u1"] running=0 events=["crawl","crawl"]`；且 `cover`/`save` 仍各落自身类型、无阶段错误落 `null→未知`（见 §2 E03） |
| F02 模块化 | **成立** | 代码扩展名 `GT20000=0`（338 文件，最大 `main.js` 19946 B）；领域脱 UI `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` → `tests 792 / pass 791 / fail 0 / skipped 1` |
| F03 禁止补丁套补丁 | **成立** | 失败落账唯一调用点 `engine.js:152`（全仓 `grep failRetryable src` 只此一处）；entry 级 catch 只结清队列态、不写事件（`:213—217`）；`similarity` 用 r3 既有 `stage()` 标注，未新增旁路；新增文件 0、改动文件 2，与改法一致 |
| F04 禁止给不存在的东西加判定 | **成立** | 模块级扫描 `SYMBOLS=427 NO_CONSUMER=0`；`FAILURE_TYPE_LABELS` 仍为内部 `const`（`labels.js:210`），仍只有 `crawl/cover/save` 三类；无新公开面、无新阶段 |
| F05 必须留下良好的修改空间 | **成立** | 失败类型映射 1（`labels.js:210—217`）、阶段标注集中 `stage()`、`detail.type` 落库 1（`scheduler.js:106`）、`running` 结清 1（`engine.js:216`）；同一失败不写两条事件。观察项 O-r5-03：r4 新增注释写死了两个标签字面 |

---

## 2. 逐项：E01—E14

### E01 候选一致性 — PASS

- 复算两次一致（§0）；`git status --porcelain=v1 --untracked-files=all` → `ROWS=1141`（HEAD 仍是 M1，累计工作区状态，不能直接当本轮增量）。
- 本轮增量以 mtime 定性：`src`/`tests` 仅 2 个文件（§0），全部在整改单声明范围内；`src` 零越界；无第三个产品文件。
- 观察项 O-r5-08：`git status` 不能给出净增行；按 F03 只核「新增 0、改动 2」与改法对得上。

### E02 SR-B01 / seq 307：同一时刻最多展开一条 — PASS

- 权威实现未变：`task-state.js:142`（`timelineKey`）、`:158`（`eventAfterNewEvent`）、`TaskFailureTimeline.vue:114`（只调用）。
- 五条义务断言原文（`tests/unit/web/task-state.test.js`）：
  - 307-02 `:209` `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');`
  - 307-07 `:244` `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');`
  - 307-08 `:258` `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');`
  - 307-09 `:226` `assert.notEqual(keyA, keyB, '307-09：改前两条均 chain:c9 → 点一条会同时展开两条');`
  - 307-10 `:288` `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');`
- 我自跑：

```
node --test tests/unit/web/task-state.test.js
tests 21 / pass 21 / fail 0

node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
```

同 `chainId=c9` 两条 failure：旧键点一条展开 2 条，现行展开 1 条。

### E03 SR-B02 / seq 261：错误词表互异不串位 — PASS（二审 B01 已关闭）

**（1）三类真实阶段仍各落自身类型**（r4 改 `executeTask` catch 后未退化）：

```
node artifacts/B04/evidence/m6-r3-E03-repro.mjs
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败","failureEvents":1}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败","failureEvents":1}
```

**（2）无阶段错误不一律标 crawl**（我自造一个未包 `stage()` 的注入点，`admission.admitSourceRecord` 抛错）：

```
{"result":"fulfilled","count":1,"type":null,"label":"未知"}
```

即：有阶段按 `failureStage`、无阶段传 `null`→「未知」，不臆造类型，且 drain 仍返回。

**（3）失败隔离恢复**（我按二审 r3 原脚本独立重写，两画师、第一位 `pairs.similarity` 真 `fetch` 到 accept 即销毁 socket 的本地端口）：

```
node D:/tmp/r5-isolation-repro.mjs
{"result":"fulfilled","visited":["u1","u2","u1"],
 "queue":[{"artist_id":1,"status":"queued"},{"artist_id":2,"status":"done"}],"running":0,
 "tasks":[{"artist_id":1,"status":"failed_retryable","fail_count":1},
          {"artist_id":2,"status":"done","fail_count":0},
          {"artist_id":1,"status":"failed_retryable","fail_count":1}],
 "events":["crawl","crawl"]}
```

改前（受控重建 r3 语义：拆掉 `similarity` 的 `stage()`、恢复 `if (err?.failureStage == null) throw err;`、拆掉 entry 级 try，跑同一新用例）：

```
（/tmp/r5-prer4）node --test --test-name-pattern="632 失败隔离" tests/integration/crawl/rescan-queue.test.js
✖ 632 失败隔离…
  STATE {"result":"TypeError: fetch failed","visited":["u1"],
         "queue":[{"artist_id":1,"status":"running"},{"artist_id":2,"status":"queued"}],
         "running":1,"events":[],"tasks":[{"artist_id":1,"status":"queued","fail_count":0}]}
  AssertionError: 任何异常都不逃出 enqueueRescan，调用方正常返回
tests 1 / pass 0 / fail 1
```

现行：

```
node --test --test-name-pattern="632 失败隔离" tests/integration/crawl/rescan-queue.test.js
✔ 632 失败隔离：相似度取数真 fetch 失败不中断重扫队列（双到／2 条 crawl 失败事件／无 running／双终态正确）
tests 1 / pass 1 / fail 0
```

**（4）类型仍由真实阶段、非 reason 字符串**：`engine.js:28—36` `stage()` 在调用点打 `err.failureStage`；唯一落库 `engine.js:152`；唯一写者 `scheduler.js:94/106`；投影 `task-view.js:90`；映射 `labels.js:215—217`。`grep -rnE "reason.*match|RegExp\(reason\)" src/server/crawl` → 空（exit 1）；`failure-stage.test.js:71` 把该禁则做成永久断言，我自跑 2/2 通过。

**（5）标签未增未借**：`labels.js` 本轮未改（mtime 01:38），`FAILURE_TYPE_LABELS` 仍 `crawl`/`cover`/`save` 三键；`grep -rn FAILURE_TYPE_LABELS src tests` 仅 `labels.js:210` 定义与 `:216` 同文件读取。

**（6）`original` 未回退**：`failureLabel('original')===TASK_UNKNOWN` 负向断言仍在 `task-notes.spec.js:67—68`、`failure-stage.test.js:65—67`；E 表 `m6-sweep.md` 本轮未改（mtime 01:26），261-10「原图下载」仍按未实现登记去向（见 O-r5-05）。

### E04 SR-B03：历史分页是否存在 — PASS

- 实现未变：`task-state.js:204`（`HISTORY_PAGE_SIZE=20`）、`:205`、`:208`、`:211`；消费 `TaskHistory.vue:10/68/156`。
- 我自跑：

```
node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}

（playwright）task-sup.spec.js
7 passed（SUP-07 :58、SUP-12 :90、SUP-15 :144 均真点 task-history-page-3 → toHaveCount(5)，回 page-1 → toHaveCount(20)）
```

- 改前无分页：`git show HEAD:src/web/dashboard/task-state.js | grep -c HISTORY_PAGE_SIZE` → `0`。

### E05 SR-B04 / SUP-08：返回原画师分页不跳顶 — PASS

- 实现未变：`ResultsPage.vue:154`（会话内记录）、`:351—357`（已访问页取回原值、未访问页 0）、`:236—245`（`$nextTick` 后应用）。
- 我自跑：

```
node D:/tmp/r3-b04-probe.cjs
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}

（改前，受控去掉保存/恢复）{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":null},"recorded":{}}
```

- e2e 断言（`results-artist-groups.spec.js:148/156/157`）：`expect(leftAt,…).toBeGreaterThan(0)`；`expect(backAt,'SUP-08：返回不强制定位到顶部').not.toBe(0)`；`expect(backAt,'SUP-08：＝离开该页时的值').toBe(leftAt)`。我自跑该 spec 与 SUP 组 `21 passed`。
- 无跨重启记忆：`results-restart.spec.js:8` 仍断重载后 `data-page='1'`、`pref.status()===404`。

### E06 SR-B05：E 表 88 行分类 — PASS

```
{"rows":88,"dist":{"已实现":34,"待依赖 @B05/B06":50,"未实现":4},"dependent":50,"withDepPoint":50}
四行: 199:未实现 622:未实现 625:未实现 1033:未实现

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0

node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
SR-B05-CHECK: FAIL   EXIT=1（34/54/0）
```

四行改判依据文本仍为：199「无本轮联网取得有效详情事实载体」、622「GM-145 两项义务无点名用例、TSP 失败状态 UI 未交付」、625「GM-219 右键入口与确认 UI 未交付」、1033「准入编排／配对本体／复用三段分判」。本轮 `m6-sweep.md` 未改。

### E07 SR-B06 / seq 243：汇总三要素 — PASS（按清单「语义在场」口径）

```
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
tests 1 / pass 1 / fail 0

（playwright）results-kpi.spec.js -g "243"
1 passed (2.6s)
```

- 断言原文：`results-routes.test.js:219—224`（`scope.batchId`／`roundId`／`taskScopes===2`／`sources deepEqual ['Y','P']`）；`results-kpi.spec.js:250—252`（`toContain('范围'/'口径'/'来源')`）＋空数据未知。
- 服务端真实派生：`results.js:100—104/146—147`；空批次 `results.js:81` 三字段 `null/null/[]`。标签用词差异按清单记观察项、不阻断。

### E08 B04-R1…R6 六条用例 — PASS

| 项 | 用例全名（file:line） | 断言原文（逐字） |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205` `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17` `B04-R2/B04-R3/B04-R6 …` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同用例 `:40` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17` `B04-R4 …` | `assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');`；`assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224` `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 与 R2/R3 同一完整命名用例 `:58` 登记互认 | 同一门控断言，不另计测试数 |

```
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
tests 2 / pass 2 / fail 0

（playwright）dashboard-shell.spec.js -g "B04-R"
2 passed (3.1s)   （:205 R1、:224 R5）
```

### E09 5 seq 登记（253/256/257/265/266）— PASS

```
OPEN_DEFERRED=5  FORBIDDEN=0        （artifacts/B04/evidence/open-deferred.md，三项复检条件在 :41—43）
REGISTER 256 LINE=102 / 257 LINE=119 / 265 LINE=139 / 266 LINE=165   （m6-closeout.md，本轮未改，mtime 11-14 18:08）
```

253 仍保持开放，全文无「已达标／PASS／RESOLVED」。

### E10 SUP 十项 — PASS

| SUP | 证据位置 | 断言原文 |
|---|---|---|
| 03 | `task-sup.spec.js:30` | `await expect(head).toContainText('暂无记录');`；`await expect(head).toBeDisabled();` |
| 04 | `results-paging.spec.js:19` | `expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }]);`；末页 `toHaveCount(5)`、`data-total='45'` |
| 05 | `scheduler.test.js:6/30/49` | `assert.equal(second.tier, 2, '降档持久化');`；`assert.equal(resumed.id, low.id, '高档结束后立即接续让位任务');` |
| 07 | `task-sup.spec.js:58`；`sup-07-paging-no-side-effect.test.js` | 真点 3↔1 页断 5/20；`expect(rec.writes).toEqual([]);`；后台全表快照相等 |
| 08 | `results-artist-groups.spec.js:138` | `expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);` |
| 09 | `results-restart.spec.js:8` | `expect(pref.status()).toBe(404);`；重载后 `data-page='1'` |
| 10 | `results-paging.spec.js:36` | 越界页钳到 `data-page='1'`，只 1 个页号 |
| 12 | `task-sup.spec.js:90` | 3→2→1 页；`new Set(bodiesOf(id)).size===1` |
| 14 | `task-sup.spec.js:124` | `expect(new Set(bodiesOf(id)).size).toBe(1);`；切回后旧轮次仍 2 条、倒序 |
| 15 | `task-sup.spec.js:144` | 翻页/切画师后 `before1`/`before3` 快照逐项相等 |

```
（playwright）task-sup + results-paging + results-restart + results-artist-groups
21 passed (9.5s)

node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
tests 21 / pass 21 / fail 0
```

### E11 E 表 88 行全覆盖 — PASS

```
G=790 NONG=62 UNION=852 SEQ=88 SWEEP_UNIQ=88
MISSING=0 EXTRA=0
```

### E12 单文件 ≤20 KB — PASS

```
CODE_FILES=338 GT20000=0 MAX=src\server\main.js 19946B
```

（原始 `>20000 B` 命中 1 个 `src/server/pinyin-table.json`，非 12 种代码扩展名，不计入。）

### E13 gate 四段 — PASS（四段均我自跑；含一条全量偶发观察）

```
node --test（第 2、3 次）
  EXIT=0
  tests 883 / pass 882 / fail 0 / cancelled 0 / skipped 1 / todo 0

node tools/verify-batch-plan.mjs        → PASS V1–V7                          EXIT=0
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）  EXIT=0
node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04                EXIT=0
node tools/verify-readers.mjs           → PASS ZERO-READER keys=823           EXIT=0

npm run build
  ✓ built in 14.15s   BUILD_EXIT=0

playwright test（全量）
  232 passed (1.1m)   E2E_EXIT=0
```

- **274 确定性（C8，我亲跑）**：`-g "274"` 隔离连跑 5 次全过，`1 passed (2.7s/2.6s/2.6s/2.7s/2.7s)`，EXIT 均 0。断言未改软：`:71/:75/:77/:83` 与改前 `:55/:59/:61/:67` 逐条同义（改前代码帧见 `m6-r3-gate-e2e-run1-flaky.txt:66—78`，行号整体 +16 与新增 16 行吻合）。
- **全量偶发（O-r5-01）**：我第一次全量 `node --test` 出现 2 fail，均在 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js`（`TypeError: fetch failed / cause: bad port`），不在候选 `src`/`tests` 内、与本批改动无关；该文件隔离连跑 5 次全过（9/9），第 2、3 次全量均 `883/882/0/1`。按 C8 定性：隔离稳定通过、全量偶挂＝并发下的用例间/环境偶发，非产品缺陷。

### E14 结构三项自证 — PASS

**a. 单权威实现与旁路**

| 规则 | 唯一实现 | 说明 |
|---|---|---|
| 任务失败落账 | `engine.js:152`（全仓唯一 `failRetryable` 调用点） | 有阶段按 `failureStage`、无阶段 `null→未知` |
| entry 失败隔离 | `engine.js:205—217` | 只结清队列态，不写事件（不重复落账） |
| 阶段标注 | `engine.js:28—36` `stage()` | 9 个调用点（crawl×2、cover×1、save×6） |
| 失败类型→标签 | `labels.js:210—217` | 唯一映射 |

r4 未新增旁路：`similarity` 用既有 `stage()`；entry 级 try 恢复的是 M1 两审 PASS 的原隔离结构；`executeTask` catch 的 `throw err` 已删除（不再二选一）。

**b. 零消费者导出**

```
node D:/tmp/r4-exp2.cjs
SRC_FILES=151 SYMBOLS=427 NO_CONSUMER=0
  TARGET src/web/dashboard/labels.js | failureLabel | consumers=TaskFailureTimeline.vue ; task-notes.spec.js ; failure-stage.test.js

grep -rn "FAILURE_TYPE_LABELS" src tests
src/web/dashboard/labels.js:210:const FAILURE_TYPE_LABELS = Object.freeze({
src/web/dashboard/labels.js:216:  return FAILURE_TYPE_LABELS[type] ?? TASK_UNKNOWN;
```

**c. 领域脱 UI**

```
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
tests 792 / pass 791 / fail 0 / skipped 1
```

**d. 同一事实出现次数**

| 事实 | 次数 | 位置 |
|---|---:|---|
| 失败类型→标签映射 | 1 | `labels.js:210—217` |
| 「封面下载失败」代码字面 | 1 | `labels.js:190`（另 1 处为 `engine.js:95` 注释，O-r5-03） |
| 「抓取收录失败」代码字面 | 1 | `labels.js:211`（另 1 处为 `engine.js:93` 注释，O-r5-03） |
| 「写盘/保存失败」字面 | 1 | `labels.js:213` |
| `timelineKey` 定义 | 1 | `task-state.js:142` |
| 历史每页 20 轮 | 1 | `task-state.js:204` |
| 成果每页 20 画师 | 1 | `results.js:10` |
| 完整统计口径文字 | 1 | `results.js:14` |
| 失败事件写入口 | 1 | `engine.js:152` |
| `running` 结清入口 | 1 | `engine.js:216` |

---

## 3. 红→绿逐条复跑（六条，每条我自跑）

### B01（307 单开）

```
改前（旧键语义副本）node --test tests/unit/web/task-state.test.js
tests 21 / pass 18 / fail 3   （307、307-07、307-10）

改后（现行）
tests 21 / pass 21 / fail 0

node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
```

### B02（261 真实类型）

```
改前（拆掉 stage()、catch 一律 'crawl'）node artifacts/B04/evidence/m6-r3-E03-repro.mjs
{"injectedStage":"crawl","persistedType":"crawl",...}
{"injectedStage":"cover","persistedType":"crawl",...}
{"injectedStage":"save","persistedType":"crawl",...}

改后（现行）
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败",...}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败",...}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败",...}

node --test tests/integration/crawl/failure-stage.test.js
tests 2 / pass 2 / fail 0
```

### B03（历史分页）

```
改前 git show HEAD:src/web/dashboard/task-state.js | grep -c HISTORY_PAGE_SIZE
0

改后 node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}

（playwright）task-sup.spec.js
7 passed (7.2s)
```

### B04（SUP-08 返回不跳顶）

```
改前（goPage 去掉保存/恢复）
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":null},"recorded":{}}

改后（现行）
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}
```

### B05（E 表四行改判）

```
改前（改前快照）
SR-B05-CHECK: FAIL   EXIT=1   （34/54/0）

改后（现行）
逐行表终态分布: 已实现34 / 待依赖50 / 未实现4
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0
```

### B06（243 汇总三要素）

```
改前（受控删掉 overview 的 scope/caliber/sources）
✖ 243-05 …  AssertionError: 243-05：overview 须给出真实任务范围 scope
tests 1 / pass 0 / fail 1

改后（现行）
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
tests 1 / pass 1 / fail 0
```

### B01'（本轮新增：632 失败隔离）

```
改前（受控重建 r3 语义）
✖ 632 失败隔离…  STATE {"result":"TypeError: fetch failed","visited":["u1"],"running":1,"events":[]}
tests 1 / pass 0 / fail 1

改后（现行）
✔ 632 失败隔离…（双到／2 条 crawl 失败事件／无 running／双终态正确）
tests 1 / pass 1 / fail 0
```

---

## 4. 观察项（不阻断、不占阻断数）

- **O-r5-01**：我第一次全量 `node --test` 有 2 fail，均为 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js` 的 `bad port`（undici 对端口 0/禁用端口的报错）。该文件是 B03 冻结快照、不在候选 `src`/`tests` 内；隔离连跑 5 次全过（9/9），第 2、3 次全量 0 fail。结论：并发下的偶发，非产品缺陷、非本批路径。建议后续把 `artifacts/**/snapshots` 排除出根级 `node --test` 发现范围，避免快照副本参与 gate。
- **O-r5-02**：`pairs.similarity` 归入既有 `crawl`（时间线显示「抓取收录失败」）是三类标签下的最近似归类（相似度取数属抓取/取数），理由成立、未新增标签、未借「封面下载失败」；但字面上「收录失败」对「相似度取数失败」略有拉伸。若 B05 引入独立相似度类型，应同步改判。
- **O-r5-03**：`engine.js:93/95` 注释写死了「抓取收录失败」「封面下载失败」两个字面，与 `labels.js` 形成文字重复（F05 轻微）；改文案时需同步注释。
- **O-r5-04**：`engine.js:148` 注释称「任何异常都不得逃出本函数」，但 `getRound`/`accountsOf`/`JSON.parse`（`:118—121`）在 `try` 之外。实测这类异常由 entry 级 try 兜住（`enqueueRescan` 仍返回、无 `running` 残留），但不落失败事件（probe：`{"result":"fulfilled","queue":[{"status":"queued"}],"failureEvents":0}`）。属文档措辞与实现的细微出入，不影响本轮隔离结论。
- **O-r5-05**：261-10「原图下载」子项仍只在 `m6-fix-r3.md` 与 `HANDOFF.md:19` 记未实现；E 表 261 行整体仍「已实现」且未标注该子项（沿用 O-r4-02）。本轮未回退成已实现（`labels.js` 未改、负向断言在场、sweep 未改）。
- **O-r5-06**：274 的 `expect.poll(...).toBeGreaterThan(320)` 依赖端口数据在默认 expect 超时内到位；我 5/5 通过，慢机仍属潜在超时点。
- **O-r5-07**：`verify-readers keys=823` 对「对象字面量常量导出」不敏感（工具只统计导出函数 return 的对象键），不能作为导出面指标；本轮仍以模块级扫描为准。
- **O-r5-08**：`git status` 累计 1141 行、HEAD 仍是 M1，无法从 status 给出本轮净增行；以 mtime＋`FILES 355→355` 定性（新增 0、改动 2）。

---

## 5. 结论

- 二审 r3 的 B01 已关闭：我按原反例独立复跑，`enqueueRescan` 返回、两画师都访问（`["u1","u2","u1"]`）、2 条 failure 事件、无 `running` 残留、双终态正确；且失败分类未退化——`cover`/`save` 仍各落自身类型，无阶段错误落 `null→未知`，`similarity` 用既有 `crawl`、未新增标签。
- B02 按主控裁定不阻断；C8 新口径下我亲跑 274 隔离 5/5 通过，断言未被改软。
- 五项最高要求逐条成立（§1）；E01—E14 全部 PASS；gate 四段、体积、e2e 均由我自跑复核（含一次全量偶发，已按 C8 定性并记 O-r5-01）。
- 8 条观察项不阻断；其中 O-r5-01（快照副本参与根级 `node --test`）建议主控在收口前处理。

FINAL: PASS/0 | FAIL/0
