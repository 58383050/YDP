<!-- 转写说明：codex `gpt-6.1-sol / ultra` 只读沙箱 stdout 逐字转写（主控未改动判定用词）。
     原文：D:\tmp\b04m6sr6.out（23342 B，2026-11-15 09:45）。
     会话：新开会话 rollout-2026-11-15T09-30-51-01a1dcd4-0bd4-72a2-95e7-6c12e78cfd81（用户 2026-11-15 裁定换会话并沿用，见 evidence/m6-sr6-session-switch.md）。
     成本实测：40 次调用 / 5.18M 输入（对比旧会话 r5：46 次 / 4.70M）。 -->
# B04 M6 施工二审 r6

## §先判决

**结论：FAIL/1。R5-B01 原九点全部关闭；新增阻断 R6-B01：重扫条目的确定结算写点失败后，仍没有 failure 事件。**

候选复算一致，审核结束时指纹未变：

```text
FILES=355
BYTES=23570
MANIFEST=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
```

| 判据 | 判定 | 机检痕迹 |
|---|---|---|
| F01 功能完整 | **不成立** | `engine.js:219` 拒写后 `events=[]`，复现 EXIT=1，见 R6-B01。 |
| F02 模块化 | **成立** | 338 个代码文件，超 20000 B 为 0；领域测试 82/82 通过。 |
| F03 禁止补丁套补丁 | **成立** | `stage`、失败事件写者、类型映射均各一处；本轮没有新增产品文件。 |
| F04 禁止给不存在的东西加判定、校验 | **成立** | 模块级 AST 扫描：337 模块、558 导出、零消费者 0；`afterTask` 两处查询未包 `save`。 |
| F05 良好修改空间 | **成立** | 阶段标注、失败落账、标签映射各自集中；实际产品差分为两个既有职责文件。 |

本报告及建议补丁均未落盘。构建、全量测试和浏览器复跑中会写文件的部分，按清单 C8 标明未亲验，不据此增加阻断。

## §逐项

### E01 — PASS：候选与范围

复算口径与派单一致。

```text
src/tests 自 08:55 起变化：
src/server/crawl/engine.js
src/server/crawl/scheduler.js
tests/integration/crawl/failure-stage.test.js

tests/e2e/**：0
ledger/**：0
```

与 `D:/tmp/r7-before` 的逐文件字节比较，仅两个产品文件不同；测试文件字节相同。该副本包含新增九条测试，用于验证 r6 前产品行为。

```text
engine.js     +11/-15
scheduler.js  +21/-4
```

完整展开的 `git status --porcelain --untracked-files=all` 为 1161 行。与既存 `r7-status.txt` 的差集只有两份审核记录，无 `src/tests/ledger` 差集：

```text
?? artifacts/B04/evidence/m6-sr6-session-switch.md
?? artifacts/B04/m6-first-review-r7.md
```

### E02 — PASS：同链事件单开及继承

独立执行：

```text
node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
EXIT=0
```

旧键语义会同时展开两条；当前实现依次只有一条。

五条保护断言均在 `tests/unit/web/task-state.test.js`：

| 义务 | 位置 | 当前断言 |
|---|---|---|
| 307-02 | `:209` | `assert.equal(timelineKey(merged), open, ...)` |
| 307-07 | `:244` | `assert.equal(eventAfterNewEvent(null, after), null, ...)` |
| 307-08 | `:258` | `assert.equal(open, 'event:3', ...)` |
| 307-09 | `:226` | `assert.notEqual(keyA, keyB, ...)` |
| 307-10 | `:288` | `assert.equal(open, null, ...)` |

上述文件纳入本人执行的 57 条定向测试，全部通过。

### E03 — FAIL：原九点关闭，但 entry 结算写点漏记

已直接读取 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 `G-CAND-275 rule[4]`。本项按清单 E03②判定，不援引 F04 豁免确定写点。

**原九点：9/9 关闭。** 完整红→绿输出见下一节。

其余既存写点也注入失败复算：

```text
candidate       hits=1 types=["save"] labels=["写盘/保存失败"]
page_pending    hits=1 types=["save"] labels=["写盘/保存失败"]
page_known      hits=1 types=["save"] labels=["写盘/保存失败"]
participation   hits=1 types=["save"] labels=["写盘/保存失败"]
progress_before hits=1 types=["save"] labels=["写盘/保存失败"]
progress_after  hits=1 types=["save"] labels=["写盘/保存失败"]
pair_receipt    hits=1 types=["save"] labels=["写盘/保存失败"]
recovery_receipt hits=1 types=["save"] labels=["写盘/保存失败"]
OTHER_WRITES=8/8
EXIT=0
```

写点对应：

| 写点 | 当前入口 |
|---|---|
| 准入事务 | `engine.js:46` |
| 候选登记 | `engine.js:57` |
| 页事实两分支 | `engine.js:70`，实际写入 `:72/:74` |
| 配对回执 | `engine.js:98` |
| 轮次 running | `engine.js:120` |
| 参与身份 | `engine.js:126` |
| 前后游标 | `engine.js:138/:141` |
| 完成及恢复回执 | `engine.js:147` → `scheduler.js:94` |
| 发布集合、入流、结算快照关轮 | `engine.js:170/:173/:174` |
| tier、yield | `scheduler.js:88/:90` |
| **重扫 entry 结算** | **`engine.js:219`：失败，见下文** |

真实错误样本也重新执行：crawl、cover 使用本地连接被销毁产生的真实 `fetch failed`；save 使用 SQLite TEMP TRIGGER 拒写。

```text
{"actualStage":"crawl","reason":"fetch failed","persistedType":"crawl","label":"抓取收录失败"}
{"actualStage":"cover","reason":"fetch failed","persistedType":"cover","label":"封面下载失败"}
{"actualStage":"save","reason":"work_write_rejected","persistedType":"save","label":"写盘/保存失败"}
REAL_ERROR_MAPPING=3/3 COLLISIONS=0
EXIT=0
```

`afterTask` 确为以下五处操作：

| 位置 | 操作 | 处理 |
|---|---|---|
| `engine.js:169` | `roundHasUnsettledTasks` 查询 | 未包 |
| `:170` | `markScanComplete` 写入口 | `stage('save')` |
| `:172` | `listRoundsByStatus` 查询 | 未包 |
| `:173` | `applySimilarity` 写入口 | `stage('save')` |
| `:174` | `closeIfIdle` 写入口 | `stage('save')` |

#### R6-B01：已有 task 的 entry 结算拒写后，无失败记录

位置：[engine.js:219](/D:/program%20files/tools/codeg-YDP/src/server/crawl/engine.js:219)。

`executeTask` 已完成，`settled` 已取得关联任务。此时 `updateRescan(...done)` 是确定保存写点。拒写后进入 `:220` 的 catch，仅修改队列状态，没有调用唯一失败写者。

以下命令只使用内存 SQLite，可直接复算：

```powershell
@'
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord }
  from './tests/unit/crawl/_crawl-fixture.js';

const c = setupCrawl(null);
c.queue.submit(1);
c.queue.submit(2);
c.db.exec(`
  CREATE TEMP TRIGGER deny_entry_done
  BEFORE UPDATE OF status ON rescan_queue
  WHEN NEW.status='done' AND NEW.artist_id=1
  BEGIN SELECT RAISE(FAIL,'entry_done_rejected'); END
`);
const visited = [];
await createTestEngine(c, {
  accountsOf: id => [
    { platform: 'Y', accountUid: 'u' + id, firstFullDone: 1 },
  ],
  fetchRecords: async (_platform, uid) => {
    visited.push(uid);
    return [yRecord(uid === 'u1' ? 901 : 902)];
  },
}).enqueueRescan();

const events = c.db.prepare(
  "SELECT detail_json FROM crawl_task_event WHERE kind='failure' ORDER BY id"
).all().map(r => JSON.parse(r.detail_json));
const queue = c.db.prepare(
  'SELECT artist_id,status FROM rescan_queue ORDER BY id'
).all();
const tasks = c.db.prepare(
  'SELECT id,artist_id,status FROM crawl_task ORDER BY id'
).all();
console.log(JSON.stringify({ visited, queue, tasks, events }));
c.db.close();
assert.ok(
  events.length >= 1 && events.every(e => e.type === 'save'),
  'entry settlement storage failure must persist save'
);
'@ | node --input-type=module
```

本人实际红态：

```text
visited=["u1","u2","u1"]
queue=[{"artist_id":1,"status":"queued"},{"artist_id":2,"status":"done"}]
tasks=[
  {"id":1,"artist_id":1,"status":"done"},
  {"id":2,"artist_id":2,"status":"done"},
  {"id":3,"artist_id":1,"status":"done"}
]
events=[]
AssertionError [ERR_ASSERTION]
actual: false
expected: true
EXIT=1
```

这处已有明确的关联 task，不能以“没有任务失败上下文”豁免。

**可套用 diff：**

```diff
--- a/src/server/crawl/engine.js
+++ b/src/server/crawl/engine.js
@@ -216,7 +216,15 @@
       // 此处只按任务真实状态结算 rescan，不虚报队列完成；日志落账共用存储随 M2 接线。
       await executeTask(task);
       const settled = repository.getTask(task.id);
-      repository.updateRescan(entry.id, { status: settled.status === 'done' ? 'done' : 'failed_retryable' });
+      try {
+        stage('save', () => repository.updateRescan(entry.id, {
+          status: settled.status === 'done' ? 'done' : 'failed_retryable',
+        }));
+      } catch (err) {
+        scheduler.failRetryable(
+          settled, String(err?.message ?? err), err.failureStage,
+        );
+        throw err;
+      }
     } catch {
       // 仅编排/结算层的意外异常会到这里：任务失败事件已由 executeTask 落账，此处只把
       // entry 从 running 结清为 failed_retryable，异常不外抛，enqueueRescan 继续下一条。
```

应用位置仍是既有 entry 编排职责；复用 `stage` 和 `scheduler.failRetryable`，没有新增失败写者、旁路或查询阶段标注。新增局部 catch 只负责把这一确定写失败交给现有写者，外层继续承担队列隔离。

本人以 `node:module.registerHooks` **仅在内存加载中**应用等价修改后，执行同一拒写场景：

```text
visited=["u1","u2","u1"]
tasks=[
  {"id":1,"artist_id":1,"status":"failed_retryable"},
  {"id":2,"artist_id":2,"status":"done"},
  {"id":3,"artist_id":1,"status":"failed_retryable"}
]
events=[
  {"taskId":1,"reason":"entry_done_rejected","type":"save","label":"写盘/保存失败"},
  {"taskId":3,"reason":"entry_done_rejected","type":"save","label":"写盘/保存失败"}
]
ENTRY_SAVE_PATCH=PASS
EXIT=0
```

同一内存补丁下，原九点 `ERRORS=0`、永久用例 `13/13`、负向 `null`、entry 隔离均继续通过。补丁未应用于候选。

### E04 — PASS：历史分页真实存在

本人执行的测试包含：

```text
✔ 244/249 历史轮次分页：每页20轮、45轮→3页、第3页直达、切任务回第1页、页数1不渲染页码条
✔ SUP-07 ... 往返10次
✔ SUP-12 ... 重复5次
✔ SUP-15 ... 后台任务快照逐项不变
```

实现为 `task-state.js:204` 起的历史切片及 `TaskHistory.vue` 调用；浏览器用例 `task-sup.spec.js:58/:90/:144` 均实际点击页码，分别断言末页 5 轮、首页 20 轮。没有恢复“无分页实现”的旧结论。

### E05 — 观察项：实现及断言成立，浏览器滚动未亲验

`ResultsPage.vue:154/:155` 保存会话内页滚动；`:351` 的 `goPage` 记录离开位置，`:241–244` 在载荷更新后恢复。

本人执行源码方法探针：

```text
{"enterUnvisitedPage2":260,
 "backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},
 "recorded":{"1":260,"2":180}}
EXIT=0
```

该输出证明返回目标为 260，尚未执行 DOM 更新后的实际赋值，不能冒充浏览器最终测量。

浏览器断言未改软，`results-artist-groups.spec.js:148/:156/:157` 为：

```js
expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

既存原始 `r7-sup.log` 包含该用例，末行为 `21 passed (10.4s)`。本沙箱未重跑浏览器，按 C8 记未亲验。

### E06 — PASS：88 行分类及归属

本人逐行解析六列主表并复算：

```text
ROWS=88
已实现=34
待依赖=50
未实现=4
待依赖含批次及依赖点=50/50
```

全部 88 行的分类如下；括号为 `m6-sweep.md` 行号：

- **已实现 34**：133(18)、243(41)、244(42)、249(44)、250(45)、253(46)、256(47)、257(48)、261(50)、264(51)、265(52)、266(53)、267(54)、277(55)、284(56)、285(57)、291(58)、294(59)、295(60)、296(61)、297(62)、298(63)、304(64)、305(65)、307(66)、311(67)、312(68)、314(69)、319(70)、323(72)、618(78)、629(88)、1017(99)、1092(104)。
- **待依赖 50**：135(19)、136(20)、137(21)、138(22)、139(23)、140(24)、141(25)、142(26)、197(27)、198(28)、200(30)、201(31)、202(32)、203(33)、204(34)、205(35)、206(36)、207(37)、209(38)、210(39)、211(40)、248(43)、259(49)、320(71)、433(73)、435(74)、615(75)、616(76)、617(77)、620(79)、621(80)、623(82)、624(83)、626(85)、627(86)、628(87)、630(89)、631(90)、632(91)、633(92)、634(93)、635(94)、636(95)、637(96)、638(97)、639(98)、1032(100)、1038(102)、1067(103)、1104(105)；各行均有 `@B05/B06` 和非空依赖点。
- **未实现 4**：199(29)、622(81)、625(84)、1033(101)，均明确列本批欠账及去向，没有用待依赖充抵。

其中 199 无有效详情事实载体；625 的画师右键发起方未交付；1033 的完整生产装配未接。当前源码与欠账登记相符。具体目标 seq 的文字差异见观察项。

### E07 — PASS：汇总三要素语义在场

`results.js:100/:145–147` 提供真实 `scope/caliber/sources`；`ResultsPage.vue:21–23` 传递给汇总组件。

本人执行的 `results-routes.test.js:205` 用例通过，关键断言为：

```js
assert.equal(body.overview.scope.batchId, batchId, ...);
assert.equal(body.overview.scope.roundId, round.id, ...);
assert.equal(body.overview.scope.taskScopes, 2, ...);
assert.deepEqual(body.overview.sources, ['Y', 'P'], ...);
assert.match(caliber, /新增/);
assert.match(caliber, /去重/);
assert.match(caliber, /不含原图下载量/);
assert.match(caliber, /请求次数/);
assert.match(caliber, /缓存使用数/);
```

`results-kpi.spec.js:242` 对三项可见内容及空数据未知态有独立断言。字面“范围／口径”不作为阻断。

### E08 — 观察项：六条证据齐，R1/R5 浏览器运行未亲验

| 项 | 用例全名、位置 | 断言原文 |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205`：`B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17`：`B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同一完整命名用例，`:40` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17`：`B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224`：`B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 与 R2/R3 同一完整命名用例，`:57` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫全程不产生未过门控入流');` |

本人执行：

```text
node --test --test-name-pattern=B04-R \
  tests/integration/crawl/b04-r2-seq90-gate.test.js \
  tests/integration/crawl/pool-coexistence.test.js
tests 2 / pass 2 / fail 0
EXIT=0
```

既存 `r7-r.log` 中 R1/R5 各执行一条，末行 `2 passed (3.2s)`。本轮没有把该日志记作本人浏览器复跑。

### E09 — PASS：五项登记义务

本人执行 14 条内存断言：

```text
REGISTRATION_ASSERTS=14 PASS=14 FAIL=0
OPEN_DEFERRED=5 FORBIDDEN=0
EXIT=0
```

| seq | 实落点及断言 |
|---|---|
| 253 | `evidence/open-deferred.md:1/:4/:41/:45/:51`；保持开放，全文无“已达标／PASS／RESOLVED”。 |
| 256 | `evidence/m6-closeout.md:102`；`:109→111→112` 三阶段顺序成立。 |
| 257 | 同文件 `:119`；`:126–129` 三项禁止交付在场。 |
| 265 | `:139`；53 项算式成立；`:156–159` 明确不等于实施验收、风险解决。 |
| 266 | `:165`；四组讨论框架、G283/G284 现行锁定及不得第五页在场。 |

### E10 — 观察项：十项逐条有断言，浏览器部分未亲验

| SUP | 当前证据及断言 |
|---|---|
| 03 | `task-sup.spec.js:30`；`:35` 暂无记录，`:36` disabled，`:43/:49` 正文数量 0，`:51–53` 无假轮次及页码。 |
| 04 | `results-paging.spec.js:19`；`:27` 请求精确等于一次 `{page:3,q:'',sources:''}`；末页 5 位。本人服务集成测试通过。 |
| 05 | `scheduler.test.js:6/:30/:49`；降档不改内容、进度回执不重置、高档先执行及立即接续。本人领域测试通过。 |
| 07 | `task-sup.spec.js:58`；10 次真翻页、5/20 轮及零写；集成 `:78/:93` 全表快照等值，本人通过。 |
| 08 | `results-artist-groups.spec.js:138`；`:148/:156/:157` 非零前置、返回非零且等于离开值；见 E05。 |
| 09 | `results-restart.spec.js:8`；`:19/:20` 偏好 404，`:26–29` 重建回页 1。浏览器未亲验。 |
| 10 | `results-paging.spec.js:36`；`:45–52` 缩批钳页 1、真实 5 位、无额外页码。本人服务集成测试通过。 |
| 12 | `task-sup.spec.js:90`；5 次真翻页、身份相等；集成 `:98/:114–118` 状态、时间、全表、探活及队列不变，本人通过。 |
| 14 | `task-sup.spec.js:124`；身份及载荷等值；集成 `:121/:138–140` 快照、轮次及统计不变，本人通过。 |
| 15 | `task-sup.spec.js:144`；真翻页及载荷前后相等；集成 `:143/:154–158` 任务快照、全表及任务数量不变，本人通过。 |

相关浏览器原始日志末行为 `21 passed (10.4s)`；不替代本轮未执行的浏览器验证。

### E11 — PASS：88 行全覆盖

本人按 itemId 与 seq 集合复算：

```text
G_ITEMS=790
NONG_ITEMS=62
UNION_ITEMS=852
UNION_SEQ=88
SWEEP_ROWS=88
MISSING=[]
EXTRA=[]
EMPTY_STATUS=0
BAD_STATUS=0
DUPLICATE_ITEMID=0
```

分类覆盖见 E06。本结论不把逐句义务表的旧判词当作当前功能通过证据，也不执行 G 行终局勾选。

### E12 — PASS：体积

```text
CODE_FILES=338
GT20000_CODE=0
```

`pinyin-table.json` 为 266981 B，不属于本项十二种代码扩展名。

### E13 — 观察项：四校验器亲跑；其余 gate 未亲验

本人实际运行：

```text
PASS V1–V7                                      EXIT=0
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）       EXIT=0
PASS BATCH-TABLE B04                            EXIT=0
PASS ZERO-READER keys=823                       EXIT=0
```

本人另外运行：

```text
领域测试：82 tests / 82 pass / 0 fail            EXIT=0
定向测试：57 tests / 57 pass / 0 fail            EXIT=0
失败阶段：13 tests / 13 pass / 0 fail            EXIT=0
B04-R 定向：2 tests / 2 pass / 0 fail            EXIT=0
```

既存原始日志内容为：

```text
r7-node.log：894 tests / 893 pass / 0 fail / 1 skipped
r7-build.log：built in 16.04s
r7-e2e.log：232 passed (1.3m)
```

主控 gate 另记构建 `14.92s / EXIT=0`、e2e `232 passed (1.2m)`。这些记录与本人定向验证分开，不作为免验理由。

### E14 — PASS：结构

**a．唯一实现**

```text
stage：scheduler.js:4
失败事件写者：scheduler.js:111
失败类型映射：labels.js:210
engine 消费入口：engine.js:1
```

`scheduler.js` 无反向导入 engine。entry 隔离函数与前态字节相同；缺漏在其结算保存失败没有落账，已归入 R6-B01。

**b．AST 与重复判定**

执行并核对扫描方法：按模块解析导入目标，排除整条 `ImportDeclaration` 子树，再计实际读取。

```text
MODULES_PARSED=337
FILES_WITH_EXPORTS=169
EXPORTED_SYMBOLS=558
ZERO_CONSUMER=0
```

`reTier` 只有两个调用点：

```text
scheduler.js:75  claimNext → 默认直接写入
scheduler.js:88  atBoundary → stage('save') writer
```

默认 writer 服务既存 `claimNext` 调用。

**c．领域脱 UI**

```text
node --test "tests/unit/crawl/*.test.js" \
  tests/integration/crawl/gates-flow.test.js
tests 82 / pass 82 / fail 0 / skipped 0
EXIT=0
```

**d．同一事实定义次数**

| 事实 | 定义次数 |
|---|---:|
| 阶段标注机制 | 1 |
| failure 事件写者 | 1 |
| 三类失败标签映射 | 1 |
| 封面下载失败执行文案 | 1，`labels.js:190` |
| 抓取收录失败执行文案 | 1，`:211` |
| 写盘/保存失败执行文案 | 1，`:213` |
| 九点公共验收断言 | 1，`assertPersistedSave` |

## §红→绿逐条复跑

本人分别执行：

```text
node D:/tmp/r7-before-repro.mjs
node D:/tmp/r7-r5b01-repro.mjs
```

实际结果：

| 场景 | before | after |
|---|---|---|
| round_running | count=0，BAD | count=2，types=`["save","save"]`，OK |
| task_done | count=0，BAD | count=2，types=`["save","save"]`，OK |
| round_settling | count=0，BAD | count=2，types=`["save","save"]`，OK |
| round_closed | count=0，BAD | count=2，types=`["save","save"]`，OK |
| release | count=0，BAD | count=2，types=`["save","save"]`，OK |
| settlement | count=0，BAD | count=1，types=`["save"]`，OK |
| snapshot | count=0，BAD | count=2，types=`["save","save"]`，OK |
| yield | count=1，types=`[null]`，label=`未知`，BAD | count=1，types=`["save"]`，OK |
| tier | count=1，types=`[null]`，label=`未知`，BAD | count=1，types=`["save"]`，OK |

after 每条标签均为“写盘/保存失败”，所有场景调用结果均为 `fulfilled`。

```text
before：
ERRORS=9
AssertionError: known task storage writes must persist save
9 !== 0
EXIT=1

after：
ERRORS=0
EXIT=0
```

永久测试也分别执行：

```text
node --test D:/tmp/r7-before/tests/integration/crawl/failure-stage.test.js
tests 13 / pass 4 / fail 9
EXIT=1

node --test tests/integration/crawl/failure-stage.test.js
tests 13 / pass 13 / fail 0
EXIT=0
```

before 九条失败明细：

```text
round_running：确定保存写点失败须落 failure 事件（不得 events:[]）
task_done：确定保存写点失败须落 failure 事件（不得 events:[]）
round_settling：确定保存写点失败须落 failure 事件（不得 events:[]）
round_closed：确定保存写点失败须落 failure 事件（不得 events:[]）
release：确定保存写点失败须落 failure 事件（不得 events:[]）
settlement：确定保存写点失败须落 failure 事件（不得 events:[]）
snapshot：确定保存写点失败须落 failure 事件（不得 events:[]）
yield：每条失败事件 type==='save'，不得落成 type:null／「未知」
tier：每条失败事件 type==='save'，不得落成 type:null／「未知」
```

负向用例单独复跑，原 `:132` 用例及 `:136–140` 断言保持：

```text
R4-B01 负向：
tests 1 / pass 1 / fail 0
EXIT=0

UNEXPECTED_NULL：
2 条事件，type=null，label=未知，running=0
```

entry 隔离原探针：

```text
result="fulfilled"
visited=["u1","u2","u1"]
events=[{"type":"crawl"},{"type":"crawl"}]
无 running 残留
EXIT=0
```

## §观察项

1. 清单标题仍标 `2026-11-15-r5`，与派单所称 r6 不同；正文包含本轮要求的 E03 与 F04 条款。
2. `m6-sweep.md:95–98/:103` 将 B05 seq674 描述为发布接线；原件 seq674 实为 GM-323 排序义务。依 E06，此处记归属说明差异。
3. 构建、全量测试、浏览器测试及 **274 隔离三跑未亲验**。`proof.js` 的自动截图会落盘，未绕过该设施执行。274 当前仍保留非零恢复断言和独立页零起点断言；本轮没有修改这些断言。按 C8 不因无法运行增加 FAIL。
4. 原九点正式关闭；本轮唯一阻断为 **R6-B01**，不与 F01、E03重复计数。

SECOND_REVIEW: FAIL/1
