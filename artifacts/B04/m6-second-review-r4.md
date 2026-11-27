# B04 M6 施工二审 r4（codex `gpt-6.1-sol / ultra`，续同一只读会话）

> 来源：主控从 `D:/tmp/b04m6sr4.last` 逐字转写（codex 只读沙箱无写权限）。
> 判决：`SECOND_REVIEW: FAIL/1`——R4-B01：`admission.admitSourceRecord`（`engine.js:51`）在全部 `stage('save')` 之外，其事务内真实写盘失败落 `type:null`→标签「未知」，未满足 261-10「按自己的真实错误类型表示」。上轮 B01（失败隔离）已确认关闭。
> 主控已读码确认：`engine.js:51` 确无 stage 包裹。

# B04 M6 施工二审 r4

SECOND_REVIEW: FAIL/1

本轮唯一功能阻断为 **R4-B01：准入事务发生真实数据库保存失败时，失败类型仍丢失为 `null`，时间线显示“未知”**。上轮两画师失败隔离问题已关闭；274 按更新后的 C8 处理，不因只读环境无法执行原浏览器命令而阻断。

以下为报告正文，未写入仓库。

## §先判决：F01—F05

| 编号 | 最高要求 | 判定与机检痕迹 |
|---|---|---|
| F01 | **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是原始 grill 勾选表；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。 | **不成立**。261-10 的真实准入保存失败得到 `type:null`，本人断言 `type === 'save'` 实跑失败，见 E03。 |
| F02 | **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`，超限即拒提交，只能按功能边界拆分）。 | **成立**。338 个代码文件，超限 0；引擎、调度、路由与状态测试均可脱离 UI 运行。 |
| F03 | **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **成立**。阶段标注、失败落账、标签映射各有单一落点；精确逆放本轮编辑后恢复上一轮候选，只有声明的两个文件变化。 |
| F04 | **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | **成立**。模块级 AST 扫描：337 模块、557 个导出，其中测试层 86 个，零无消费者。`FAILURE_TYPE_LABELS` 为内部常量；未恢复 `original` 死标签。 |
| F05 | **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | **成立**。错误标签映射、故障链键、两种分页条数和汇总口径分别只有一个权威定义，见 E14。E03 是阶段覆盖缺漏，未另计结构阻断。 |

## §逐项：E01—E14

### E01 候选一致性——PASS

按派单规定的排序、截断哈希、字节数与尾换行算法独立复算：

```text
开工：
FILES=355
BYTES=2603530
MANIFEST=a5a71166f8b71f089616348959061e0eb54c4a9ec9d3aa8df3f1d24948878c75

收工：
FILES=355
BYTES=2603530
MANIFEST=a5a71166f8b71f089616348959061e0eb54c4a9ec9d3aa8df3f1d24948878c75
```

两次相等，与本轮派单候选一致。

读取 `D:/tmp/b04m6f4.out` 中本轮 `MultiEdit`、`Edit` 的旧值和新值，仅在内存逆放，再对全部 355 个文件重新计算：

```text
inverse_r3:
FILES=355
BYTES=2598431
MANIFEST=b75056ba6484781e2135eace05367f00b9bfb39a3bb328787a1168430c2ad928

DELTA src/server/crawl/engine.js
bytes=+1468  lines=+15

DELTA tests/integration/crawl/rescan-queue.test.js
bytes=+3631  lines=+68
```

精确恢复上一轮候选，证明候选内容没有第三处文件变动。合计增加 5099 B、83 行，没有新增候选文件。

全量读取工作区状态：

```text
git status --porcelain --untracked-files=all
ROWS=1142
OUTPUT_SHA256=5b1101ea3c796d1209efe87cc5dabe011e4bc41ba6b125bd0983b0348a167a54
```

全部记录按路径首段分组：

```text
HANDOFF.md=1
PLAYBOOK.md=1
artifacts=980
sources=1
src=80
tests=76
tools=2
test-results=1
TOTAL=1142
```

这是相对旧 HEAD 的累计状态，不能冒充本轮差异；本轮内容边界以上述精确逆放证明为准。

受保护文件时间均早于整改窗口：

```text
fill.json                 2026-11-14T09:34:32.069Z
rule-table.md             2026-11-14T09:34:32.180Z
m6-sweep.md               2026-11-14T17:26:33.775Z
m6-obligations.md         2026-11-14T11:12:21.872Z
m6-obligations-nong.md    2026-11-14T11:13:00.482Z
ledger/SCHEDULE.md        2026-11-10T14:44:15.208Z
```

### E02／SR-B01：307 同链单开——PASS

权威实现为 `task-state.js:142` 的 `timelineKey`、`:158` 的展开迁移；组件 `TaskFailureTimeline.vue:114` 消费该实现。

五条用例均在，具体断言如下：

| 子项 | 测试位置 | 断言原文 |
|---|---|---|
| 307-02 | `task-state.test.js:191`，断言 `:209` | `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');` |
| 307-07 | `:235`，断言 `:244` | `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');` |
| 307-08 | `:247`，断言 `:258` | `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');` |
| 307-09 | `:214`，断言 `:231` | `assert.equal(open, keyB, '点 B 新开旧关，只展开 B');` |
| 307-10 | `:276`，断言 `:288` | `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');` |

另有 `:229/:232` 对另一条未展开的断言，没有把展开数硬写为 1。

只读实跑：

```text
node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
EXIT=0

node --test tests/unit/web/task-state.test.js
tests 21 / pass 21 / fail 0 / skipped 0
EXIT=0
```

旧键语义使同链两条同时展开；当前键只展开所点一条，再点当前允许全部收起。

### E03／SR-B02：真实失败类型——FAIL，R4-B01

#### 已关闭的部分

现有三类已包裹阶段，实际错误可以正确落位：

| 类型 | 可达生产阶段写入点 | 本轮真实错误输出 |
|---|---|---|
| `crawl` | `engine.js:136` 拉取记录；`:96` 相似度取数 | 真 `fetch` 失败 → `crawl`／抓取收录失败 |
| `cover` | `engine.js:91` 封面获取 | 真 `fetch` 失败 → `cover`／封面下载失败 |
| `save` | `engine.js:60/:73/:101/:128/:140/:143` | `pair` 回执写入被 SQLite 触发器拒绝 → `save`／写盘/保存失败 |

独立运行的真异常结果：

```text
crawl:
fulfilled / reason="fetch failed"
types=["crawl","crawl"] / running=0

cover:
fulfilled / reason="fetch failed"
types=["cover","cover"] / running=0

save（pair 回执写入）:
fulfilled / reason="pair_receipt_rejected"
types=["save","save"] / running=0
```

没有按原因字符串猜类型。唯一链路为：

```text
engine.js:28–35 stage()
→ engine.js:152
→ scheduler.js:94、102–108（:106 写 detail.type）
→ task-view.js:88–90 只投影
→ labels.js:210–216 唯一标签映射
```

`pairs.similarity` 是相似度数据取数路径，归入既有 `crawl` 有依据；本轮没有新造标签，没有借用“封面下载失败”。

#### 上轮失败隔离确已关闭

将作者原始四块引擎编辑精确逆放，以内存 preload 加载旧引擎，执行同一新增正式用例：

```text
node --test --test-name-pattern="632.*fetch"
  --import=<精确逆放引擎的内存 preload>
  tests/integration/crawl/rescan-queue.test.js

STATE {
  "result":"TypeError: fetch failed",
  "visited":["u1"],
  "queue":[
    {"artist_id":1,"status":"running"},
    {"artist_id":2,"status":"queued"}
  ],
  "running":1,
  "events":[]
}
tests 1 / pass 0 / fail 1
EXIT=1
```

当前原样运行：

```text
node --test --test-name-pattern="632.*fetch" tests/integration/crawl/rescan-queue.test.js

STATE {
  "result":"fulfilled",
  "visited":["u1","u2","u1"],
  "queue":[
    {"artist_id":1,"status":"queued"},
    {"artist_id":2,"status":"done"}
  ],
  "running":0,
  "events":["crawl","crawl"],
  "tasks":[
    {"artist_id":1,"status":"failed_retryable","fail_count":1},
    {"artist_id":2,"status":"done","fail_count":0},
    {"artist_id":1,"status":"failed_retryable","fail_count":1}
  ]
}
tests 1 / pass 1 / fail 0 / skipped 0
EXIT=0
```

`executeRescanEntry` 的 catch 只结清队列状态，未重复写失败事件，也未将所有错误统一改为 `crawl`。

#### R4-B01：准入事务真实保存失败仍丢类型

原件：

```text
G_CURRENT_EFFECTIVE_CLEAN.json:1688
id=G-CAND-275，rule[4]

本地数据写盘/保存失败、原图下载失败、图片抓取/收录失败
仍按自己的真实错误类型表示，不得混报为封面下载失败。
```

对应 `m6-obligations.md:254` 的 `261-10`。

实际生产调用：

```text
engine.js:51
  admission.admitSourceRecord(...)

admission.js:109–110
  withTransaction(...)

admission.js:162
  INSERT INTO work ...
```

该准入调用位于全部 `stage('save', …)` 之外。同一事务还可能写 `work_source`、`work_version`，分别见 `admission.js:49`、`versions.js:30`。

本人复现命令，内存库，不写仓库或临时文件：

```powershell
@'
(async () => {
  const assert = (await import('node:assert/strict')).default;
  const { setupCrawl, createTestEngine, yRecord } =
    await import('./tests/unit/crawl/_crawl-fixture.js');
  const { failureLabel } =
    await import('./src/web/dashboard/labels.js');

  const c = setupCrawl(null);
  c.db.exec(`
    CREATE TEMP TRIGGER deny_work BEFORE INSERT ON work
    BEGIN SELECT RAISE(FAIL,'work_write_rejected'); END
  `);
  c.queue.submit(1);

  let result = 'fulfilled';
  try {
    await createTestEngine(c, {
      accountsOf: () => [{
        platform: 'Y', accountUid: 'u1', firstFullDone: 1
      }],
      fetchRecords: async () => [yRecord(901)]
    }).enqueueRescan();
  } catch (e) {
    result = String(e);
  }

  const events = c.db.prepare(
    "SELECT detail_json FROM crawl_task_event " +
    "WHERE kind='failure' ORDER BY id"
  ).all().map(r => JSON.parse(r.detail_json));

  console.log(JSON.stringify({
    result,
    events: events.map(e => ({
      reason: e.reason,
      type: e.type,
      label: failureLabel(e.type)
    })),
    running: c.db.prepare(
      "SELECT COUNT(*) n FROM rescan_queue WHERE status='running'"
    ).get().n
  }));
  c.db.close();

  assert.equal(events[0].type, 'save',
    '261-10 actual admission database write failure must preserve save type');
})();
'@ | node
```

本人实际输出：

```text
{"result":"fulfilled",
 "events":[
   {"reason":"work_write_rejected","type":null,"label":"未知"},
   {"reason":"work_write_rejected","type":null,"label":"未知"}
 ],
 "running":0}

AssertionError [ERR_ASSERTION]:
261-10 actual admission database write failure must preserve save type

null !== 'save'
EXIT=1
```

这是在实际准入事务的写入点产生的 SQLite 保存错误，阶段可确定；不能把它归为无从判断的意外类型。虽然没有误报成封面失败，仍未满足原件前半句“按自己的真实错误类型表示”。

现有 `failure-stage.test.js` 的保存反例只覆盖后续 `pair` 回执写入，未覆盖先行准入事务。因此，现有用例全绿不能证明 E03 全部关闭。

### E04／SR-B03：历史分页——PASS

唯一分页实现：

```text
task-state.js:204  HISTORY_PAGE_SIZE=20
:205              historyPageCount
:208              historyPageRounds
:211              historyPageAfterTaskSwitch
```

调用方为 `TaskHistory.vue:10/:68/:77/:124/:128/:138/:156`。

实际调用当前组件的 computed、`goPage`、任务切换 watcher：

```text
page1=20
pagerCount=1
pageCount=3

flips=[
  {page:3,rows:5,first:5,open:[]},
  {page:2,rows:20,first:25,open:[]},
  {page:1,rows:20,first:45,open:[]}
]

taskSwitch={page:1,open:[],otherExpanded:{}}
oneRoundPager=0
```

只读实跑：

```text
node D:/tmp/r3-b03-probe.mjs
historyRounds=45 / pageSize=20 / pageCount=3
page1=20 / page3=5 / page3First=5

node --test tests/unit/web/task-state.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
tests 25 / pass 25 / fail 0 / skipped 0
EXIT=0
```

SUP 浏览器用例真实点击历史页码：

- SUP-07，`task-sup.spec.js:67–70`：第 3 页 5 轮，再回第 1 页 20 轮，往返十次。
- SUP-12，`:100–104`：3→2→1，重复五次。
- SUP-15，`:155–158`：3→1，分别断 5 与 20。

不是仅切任务冒充翻页。条件守卫内的集成断言不单独计作分页证据，见 E14。

### E05／SR-B04：返回原页不跳顶——PASS

实际当前组件方法运行结果：

```text
leave page1 at 260
→ enter unvisited page2: scrollTop=0
→ leave page2 at 180
→ return page1: scrollTop=260

expanded=[]
otherExpanded={}
stored={"1":260,"2":180}
pending=null

newComponent: stored={} / pending=null
newRuntime: results page=1
```

对应实现：

- `ResultsPage.vue:154/:155`：组件会话内记录。
- `:354/:357`：保存离开位置；仅未访问页取 0。
- `:237–245`：数据渲染后在 `$nextTick` 应用位置。

e2e 具体断言：

```js
// results-artist-groups.spec.js:148、156、157
expect(leftAt, ...).toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

SUP-09 的 `results-restart.spec.js:19/:20/:26–29` 保留偏好端点 404、重建回第 1 页的断言。未引入跨重启页码或滚动记忆。

### E06／SR-B05：88 行分类及依赖点——PASS；表述问题记观察

逐行解析结果：

```text
ROWS=88 UNIQUE_ROWS=88
已实现=34 待依赖=50 未实现=4
DEPENDENTS=50 BATCH=50 POINT=50
EMPTY_STATUS=0 INVALID_STATUS=0
```

50 条依赖的完整归组：

| 依赖点 | 全部 seq |
|---|---|
| counters 真实指标及生产装配，16 条 | 135、136、137、138、139、140、141、142、201、202、203、204、206、209、211、433 |
| engine 取数、配对、结算及生产装配，25 条 | 197、198、200、205、207、210、248、259、320、435、615、616、617、621、623、624、627、628、630、631、632、633、634、1032、1038 |
| createGates 发布／分派接线，1 条 | 620 |
| 增量完成后触发 enqueueRescan，1 条 | 626 |
| 封面重试、原位替换、可点占位，1 条 | 635 |
| 发布组合根及 afterTask，5 条 | 636、637、638、639、1067 |
| 生产事件经 journal 落账，1 条 | 1104 |

这些依赖有实际缺口支撑：`main.js:230–236` 未装配引擎；`queue.js:6–8` 的触发接线尚未完成；635 对应的 B06 747／748／749 原规则分别承接重试、原位替换、占位可点。

四条改判：

| seq | 判定 | 实际依据 |
|---|---|---|
| 199 | 未实现 | 没有本轮联网取得有效详情的事实载体及独立证据；`validDetail` 在 src/tests 零命中。 |
| 622 | 未实现 | GM-145 的适度失败状态、无阻塞弹窗义务没有点名证据；615 的隔离不能替代 UI 义务。 |
| 625 | 未实现 | web 无全量重扫发起及确认入口；来源设置 contextmenu 不是该入口。 |
| 1033 | 未实现 | 编排单测不能代替相似检索、封面缓存本体及生产装配。 |

安全原脚本本人复跑：

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
88 rows / 34 已实现 / 54 待依赖 / 0 未实现
SR-B05-CHECK: FAIL
EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
88 rows / 34 已实现 / 50 待依赖 / 4 未实现
其余84行建议终态改动=0
SR-B05-CHECK: PASS
EXIT=0
```

“其余84行未动”只能解释为**分类未动**。实际逐列比较为：

```text
现状列：改0
已交付部段列：改0
缺口／依赖点列：改4
建议终态列：改4
判定依据列：改65
```

其中包括 r3 对全部50条依赖点的补文，不能宣称其他84行文本字节未变。

主表34条“已实现”索引完整集合为：

```text
133,243,244,249,250,253,256,257,261,264,265,266,267,277,
284,285,291,294,295,296,297,298,304,305,307,311,312,314,
319,323,618,629,1017,1092
```

这里是主表状态统计，不据此免验功能；261 的功能漏项已经 E03 实测判 FAIL，不重复计数。

### E07／SR-B06：汇总范围、口径、来源——PASS

真实派生在 `results.js:86–104`，输出在 `:145–147`；完整口径文字仅定义于 `:14`。空批次 `:81` 返回 `null/null/[]`。

真 SQLite、真实服务 handler 加原组件 `metaText` 的实际输出：

```text
empty:
scope=null
caliber=null
sources=[]
metaText=
范围：统计范围不足/未知 · 口径：统计口径未知 · 来源：未知/无参与

two-real-sources:
scope={"batchId":"batch-243","roundId":1,"taskScopes":2}
sources=["Y","P"]
caliber=
按批次可信去重的新增 PID／新增图片；
不含原图下载量、HTTP 请求次数、缓存使用数
```

实跑：

```text
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
tests 1 / pass 1 / fail 0
EXIT=0

node --test tests/integration/crawl/results-routes.test.js
tests 8 / pass 8 / fail 0
EXIT=0
```

`results-routes.test.js:219–232` 断真实批次、轮次、任务范围数为 2、来源严格等于 `['Y','P']` 及具体口径文字。空数据显示未知，没有以 0 冒充。

“范围／口径／来源”三者语义均在；字面是否带“任务”“统计”不构成功能缺漏。

### E08：B04-R1—R6——PASS；浏览器原命令未亲验

| 项 | 完整用例名及位置 | 断言原文 |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205`：`B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17`：`B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `assert.ok(releasedDuringScan.length > 0, 'B04-R2：扫描/检索期间确有候选处理');`；`assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同一完整用例，`:40/:41/:57` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');`；`assert.equal(crawl.gates.pendingSet(backfillRound.id).length, 1, 'B04-R3：补扫样本留待发布集合（gate_pending）');` |
| R4 | `pool-coexistence.test.js:17`：`B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');`；`assert.equal(rejected, false, 'B04-R4：留置任务未被改判失败或丢弃');`；`assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224`：`B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 与 R2／R3 同一完整命名用例，`:58` 明确互认 | 同一启动查新及补扫门控证据，尤其 `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫全程不产生未过门控入流');`；不另造测试、不双计测试数。 |

本人运行：

```text
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
tests 2 / pass 2 / fail 0 / skipped 0
EXIT=0
```

当前 `m6-r4-gate-e2e.txt:89/:95` 逐名包含 R1、R5，末尾 `232 passed`、`E2E_EXIT=0`。浏览器原命令由有写权限方执行，本人核其当前代码、逐字断言和原始输出，不冒称亲跑。

### E09：253／256／257／265／266——PASS

独立核原件与登记，实际文档断言结果：

```text
253_OPEN_COUNT_5=PASS
253_NO_COMPLETION=PASS
256_ORDER=PASS
257_NEGATIVE_HTML=PASS
257_NEGATIVE_SCREENSHOTS=PASS
257_NEGATIVE_MOCK=PASS
265_AUDIT53=PASS
265_COVERAGE_NOT_ACCEPTANCE=PASS
266_DIRECTION_C=PASS
266_FINAL_G283284=PASS
DOCUMENT_ASSERTIONS=10 FAIL=0
```

具体落点：

- 253：`open-deferred.md:4/:41/:45/:51`；`OPEN_DEFERRED` 五处，全文“已达标／PASS／RESOLVED”零命中。
- 256：`m6-closeout.md:107–117`；功能、排布、最终整体验收三阶段顺序。
- 257：`:124–137`；HTML、截图、UI 模拟的负向交付边界。
- 265：`:145–159`；24+5+17+4+3＝53；需求覆盖确认不等于实现验收。
- 266：`:171–178`；方向 C 与现行 G283／284 四内页锁定分别登记。

### E10：SUP 十项——PASS；浏览器执行边界同 E08

| SUP | 当前证据位置 | 具体断言 |
|---|---|---|
| 03 | `task-sup.spec.js:30`；`task-routes.test.js:197` | `toContainText('暂无记录')`、`toBeDisabled()`；旧轮次严格倒序且不重复当前轮次。 |
| 04 | `results-paging.spec.js:19`；`results-routes.test.js:157` | `expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }]);`；末页 5 位、041 至045。 |
| 05 | `scheduler.test.js:6/:30/:49` | `assert.equal(second.tier, 2, '降档持久化');`；`assert.equal(resumed.id, low.id, '高档结束后立即接续让位任务');` |
| 07 | `task-sup.spec.js:58`；`sup-07-paging-no-side-effect.test.js:78` | 真实3↔1页，5／20轮；`expect(rec.writes).toEqual([]);`；后台全表快照相等。 |
| 08 | `results-artist-groups.spec.js:138` | `expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);`，且先断非零。 |
| 09 | `results-restart.spec.js:8`；`task-routes.test.js:215` | `expect(pref.status()).toBe(404);`；重建回第1页，页码不入偏好表。 |
| 10 | `results-paging.spec.js:36` | 缩小结果后 `data-page='1'`、真实5位、页数1，无0或2的假页。 |
| 12 | `task-sup.spec.js:90`；集成 `:98` | 真实3→2→1，重复5次；身份、进度和全表快照相等。 |
| 14 | `task-sup.spec.js:124`；集成 `:121` | `expect(new Set(bodiesOf(id)).size).toBe(1);`；旧轮次及后台任务不变。 |
| 15 | `task-sup.spec.js:144`；集成 `:143` | 翻页、切画师前后任务 ID、进度、状态及时间快照逐项相等。 |

本人运行：

```text
node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
tests 21 / pass 21 / fail 0 / skipped 0
EXIT=0

node --test tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js
tests 15 / pass 15 / fail 0 / skipped 0
EXIT=0
```

浏览器对应条目逐名存在于当前232例原始输出中。

### E11：88 行覆盖——PASS

独立解析两份义务表的全部 itemId，与主表对应：

```text
m6-obligations.md:
ITEMS=790 SEQS=57

m6-obligations-nong.md:
ITEMS=62 SEQS=31

UNION:
ITEMS=852 UNIQUE_ITEMS=852 UNIQUE_SEQ=88
SWEEP_ROWS=88 UNIQUE_ROWS=88
MISSING=[]
EXTRA=[]
INVALID=[]
```

终态只有已实现、待依赖、未实现，无空状态。此项证明归属表覆盖，不把原始 grill 终局逐行判定提前作为本批条件。

### E12：20 KB——PASS

本人代码扩展名扫描：

```text
CODE_FILES=338
GT20000=0
MAX=src/server/main.js 19946B

engine.js=13598B
rescan-queue.test.js=13435B
```

钩子实际为：

```text
.git/hooks/pre-commit:5   LIMIT=20000
:35  Split by feature before committing. Do not compress or generate around this limit.
```

`pinyin-table.json` 不属于规定的12种代码扩展名，不计作代码超限。

### E13：gate、274及全量偶发——PASS；未亲验部分记观察

本人执行四校验器：

```text
node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0

node tools/verify-batch-table.mjs B04
PASS BATCH-TABLE B04
EXIT=0

node tools/verify-readers.mjs
PASS ZERO-READER keys=823
EXIT=0
```

全量 `node --test`、build、Playwright 会涉及落盘，本人遵守只读边界没有执行原命令。核对主控及原始运行记录：

| 段 | 实际输出及退出码 | 来源 |
|---|---|---|
| Node 全量 | 883 tests／882 pass／0 fail／1 skipped，EXIT=0 | 主控 `m6-fix-r4-gate.txt`；原始 `m6-r4-gate-node.txt` |
| 四校验器 | 四项 PASS，各 EXIT=0 | 本人执行及原始 validators 文件 |
| build | 主控14.01s，BUILD_EXIT=0；施工方另一轮14.15s，BUILD_EXIT=0 | 两份明确区分的运行记录 |
| e2e | 232 passed（1.1m），E2E_EXIT=0 | 主控及 `m6-r4-gate-e2e.txt:237–238` |

原始 Node／validators 文件时间为北京时间03:48，build／e2e为03:44—03:45，均晚于候选两个文件03:38—03:39的改动。

#### 274

从 r3b 原始唯一编辑逆换当前用例：

```text
current:
15209B
34d8695641198d9a69f3259d3f555319f9f31616b649116f0b1c966c5b019231

prior:
13963B
6e702fa4c18ff901b1c881a94049cc89ff3268ab09a471c3bf85441621632d5d
```

原六条 `expect` 字面一致。四条滚动断言旧55／59／61／67→当前71／75／77／83：

```js
expect(restored).toBeGreaterThan(0);
expect(await body.evaluate((el) => el.scrollTop)).toBe(0);
expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
expect(runtimeTop).toBe(0);
```

新增为真实可滚动条件及方向显隐完成的等待，没有改软上述断言。

原始连续运行：

```text
m6-r3b-D-before.txt:
5 RUN / 5 timeout / 5 EXIT=1

m6-r3b-D-after.txt:
10 RUN / 10 passed / 10 EXIT=0
2.7,2.6,2.7,2.6,2.6,2.6,2.7,2.7,2.6,2.7 秒

m6-r3b-poll-only.txt:
2 RUN / 2 timeout / 2 EXIT=1
```

另核一审本轮原始调用记录，隔离5次分别为2.7／2.6／2.6／2.7／2.7秒，均 `1 passed`、EXIT=0。当前全量输出亦逐名包含274。

这些是有写权限方的运行结果。本人未亲跑浏览器，按清单C8记录观察，不计阻断。

#### 一审 O-r5-01

本人打开原始 `D:/tmp/r5-node.txt`，确认首次：

```text
tests 883 / pass 880 / fail 2 / skipped 1
NODE_EXIT=1
```

两条失败均来自：

```text
artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js
:112、:130
TypeError: fetch failed
cause: bad port
```

读取该快照用例，错误发生在客户端 `fetch(base + path)`，未进入产品 HTTP 断言。原始隔离5次均9／9／0；后两次全量均883／882／0／1。

因此，不把它认作本轮候选产品实测失败。但**隔离5次通过不能单独证明“并发”就是根因**。目前可确认的是全量环境中的间歇性失败；具体端口及干扰来源未定位，见观察项。

### E14：结构、公开面与断言——PASS

#### a. 单一权威

| 规则 | 唯一落点 |
|---|---|
| 阶段标注机制 | `engine.js:28–35 stage()` |
| 任务失败交付点 | `engine.js:152` |
| failure 事件及 type 写入 | `scheduler.js:94/:102–108` |
| 类型→标签 | `labels.js:210–216` |
| entry 异常结清 | `engine.js:205–217`，不重复写事件 |
| 故障链展开键及迁移 | `task-state.js:142/:158` |
| 历史分页 | `task-state.js:204–212` |
| 汇总范围、来源派生 | `results.js:86–104` |

E03 的准入保存阶段漏包裹，按功能计一次，不另造结构阻断。

#### b. 模块级 AST

本人解析 src/tests 的 JS 与 Vue script；建立词法作用域，排除整棵 ImportDeclaration 子树，处理别名、默认导出、namespace 成员及转导链：

```text
AST_MODULES=337
SYMBOLS=557
TEST_SYMBOLS=86
NO_CONSUMER=0
```

`FAILURE_TYPE_LABELS` 只有内部定义与同文件真实读取，未导出。keys=823 是产出对象键检查，不能替代这项模块公开面扫描。

#### c. 领域脱 UI

当前安全测试分组实际通过：

```text
task-state + SUP快照：25/25/0
engine + scheduler：15/15/0
failure-stage：2/2/0
新增632隔离：1/1/0
B04-R域测试：2/2/0
task/results/SUP路由：21/21/0
```

这些分组有重复用例，不相加冒充不同测试总数。

#### d. 单一表示次数

| 事实 | 权威代码定义次数 |
|---|---:|
| 类型→标签映射 | 1 |
| “抓取收录失败”代码字符串 | 1，`labels.js:211` |
| “封面下载失败”代码字符串 | 1，`labels.js:190` |
| “写盘/保存失败”代码字符串 | 1，`labels.js:213` |
| `timelineKey` 定义 | 1 |
| 历史每页20轮常量 | 1 |
| 成果每页20画师常量 | 1 |
| 完整汇总统计口径文字 | 1 |

#### e. 断言未削弱

对精确逆放的 r3 与当前全部186个测试模块作 AST 比较：

```text
                    r3       当前
expect 调用         1488     1488
assert 调用         3611     3620
合计                5099     5108
条件结构内断言        16       16
test.skip/it.skip      0        0
```

增加9条 assert，原断言没有删除或放宽。新增失败隔离用例没有 if 包裹断言，也没有 `toBeTruthy`。

既有16处条件断言按清单C5不单独计作义务证据；其中 SUP 分页守卫由无条件浏览器断言、纯函数及当前组件实际调用补充验证。既有 `t.skip()` 位于端口占用环境用例 `port-qualification.test.js:208`，本轮未新增。

## §红→绿逐条复跑

浏览器原命令涉及落盘，本人未执行；原始 before／after 输出逐项核对。本人执行的反向路径均在内存中，不改候选。以下明确区分精确旧字节与旧行为语义重放。

### B01：307 单开——原反例关闭

```text
node D:/tmp/r3-b01-red.mjs
旧键：oldKeyClick3=[4,3]
当前：newKeyClick3=[3], newKeyClick4=[4]
EXIT=0

node --test tests/unit/web/task-state.test.js
21 tests / 21 pass / 0 fail
EXIT=0
```

施工方原 before 为20例中3 fail，after 为20／20／0；当前因后来增加分页用例为21／21／0。

### B02：真实类型——原三个阶段变绿，仍有 R4-B01

本人使用只读 Node load hook，把阶段标注在内存重建为旧“一律crawl”语义，运行施工方 E03 脚本：

```text
crawl → crawl
cover → crawl
save  → crawl

AssertionError: real phase types must remain distinct
1 !== 3
EXIT=1
```

当前同一脚本：

```text
node artifacts/B04/evidence/m6-r3-E03-repro.mjs
crawl → crawl / 抓取收录失败
cover → cover / 封面下载失败
save  → save  / 写盘/保存失败
EXIT=0

node --test tests/integration/crawl/failure-stage.test.js
2 tests / 2 pass / 0 fail
EXIT=0
```

这是阶段串位旧行为重放，不是旧候选全字节执行。另加真 socket／SQLite 反例确认上述三点；但准入事务保存失败仍为 `null`，因此不能写“SR-B02全部关闭”。

### B03：历史分页——关闭

相同45轮数据的旧全量渲染语义与实际当前组件：

```text
旧语义：
pages 1/3/2/1 → rows 45/45/45/45
pager=0

当前实际组件：
pages 1/3/2/1 → rows 20/5/20/20
pager=1
taskSwitch→page1
oneRoundPager=0
```

```text
node D:/tmp/r3-b03-probe.mjs
45 rounds / 3 pages / 20,20,5
EXIT=0

node --test tests/unit/web/task-state.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
25 tests / 25 pass / 0 fail
EXIT=0
```

施工方浏览器 before 的 `Expected20/Received45`、页码条 `Expected1/Received0` 与 after 的7 passed均核过；浏览器原命令未亲验。

### B04：返回不置顶——关闭

在内存替换为旧强制置顶语义，复用实际 load，再运行当前原组件：

```text
旧语义：
leave260 → enter2=0 → return1=0

当前原组件：
leave260 → enter2=0 → return1=260
expanded=[]
```

当前新组件记录为空，新进程页码为1。施工方原浏览器 before 在 `not.toBe(0)` 失败，after通过；本人未冒称亲跑浏览器。

### B05：四行分类——关闭

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
34/54/0
SR-B05-CHECK: FAIL
EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
34/50/4
其余84行分类改动0
SR-B05-CHECK: PASS
EXIT=0
```

这是保存的旧表与当前表，非反向构造的历史全文。

### B06：汇总三要素——关闭

本人用 Node `registerHooks` 仅在内存删除 overview 三字段，导入同一结果路由测试：

```text
tests 8 / pass 7 / fail 1
AssertionError:
243-05：overview 须给出真实任务范围 scope
actual=undefined / expected=true
EXIT=1
```

当前：

```text
node --test tests/integration/crawl/results-routes.test.js
tests 8 / pass 8 / fail 0
EXIT=0
```

真库两来源及空态原组件结果见 E07。红态是缺口语义重建，不称为旧候选原字节执行。

### 本轮新增隔离整改

精确旧引擎内存 preload：1 test／0 pass／1 fail，visited只有u1、running1、failure0。

当前同一新增正式用例：1／1／0，visited为u1、u2、u1，running0、failure2。上轮该功能阻断确已关闭。

## §观察项

以下7项不计入功能阻断数。

1. **未亲验边界**：全量 Node、build、浏览器及274原命令未由本人执行；已核原始输出、当前候选和断言。按更新C8，不因此重复阻断。
2. **快照偶发根因未定**：一审首次两次 `bad port` 失败、隔离5次通过及后两次全量通过均有原始记录；“并发导致”尚不是已证明的根因。
3. **261记账粒度矛盾**：`fill.json` 的261仍为未实现，r3报告与 `HANDOFF.md:33` 明确原图子项欠账；但 sweep整行仍写已实现及旧“四类”文字。未恢复 `original` 标签，负向断言仍在。此表述问题与本轮真实准入保存缺陷分开计。
4. **部分证据指针不精确**：sweep中296借用时间线排序、305借用单开测试，不能证明对应浏览器滚动义务；304、314也有借错用例及若干旧行号。当前仅能确认296／305实现不主动写滚动，专门浏览器行为未亲验，不写成已实测通过。
5. **依赖目标编号不精确**：636—639、1067引用的674实际是漏抓／补录正常排序规则。B05归属及发布装配缺口真实；按最新E06，不把具体目标编号额外提升为收口条件。
6. **条件断言不计独立证据**：全仓16处条件结构内断言未增加；分页等相关义务以上述无条件断言及实际组件调用判定，不把这些命中写成零。
7. **报告记录口径**：一审候选 `BYTES=23570` 与实际总字节2603530不符；其候选哈希正确。另“其余84行未动”只能指分类，不能指全文；这些记录问题不另作产品阻断。

## §阻断清单与结论

| 编号 | 判据 | 功能缺漏 | 证据 |
|---|---|---|---|
| **R4-B01** | F01／E03／261-10 | 准入事务真实保存失败没有保留 `save` 类型，显示“未知” | `engine.js:51`→`admission.js:162`；SQLite真实拒写输出两条 `type:null`；本人断言退出1。 |

阻断数为 **1**。应在实际准入保存路径保留真实阶段，沿用既有阶段、落账和映射权威，补充该写入点的失败断言；不应按错误原因字符串猜类型。

候选一致；上轮失败隔离关闭；274断言未削弱且原始连续记录可核；E06、E14-b旧阻断保持关闭。但 E03 仍有实际功能遗漏，五项未同时成立，本轮不能 PASS。

SECOND_REVIEW: FAIL/1