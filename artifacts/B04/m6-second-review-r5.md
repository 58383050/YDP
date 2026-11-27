<!-- 转写说明：本文件为 codex `gpt-6.1-sol / ultra` 只读沙箱 stdout 的逐字转写（主控未改动任何判定用词）。
     原文：D:\tmp\b04m6sr5g.out（41318 B，2026-11-15 08:49:33）。
     会话：续原审核会话 01a1d602-1ed0-77b2-a10e-62ab849f808a（1,735,725 tokens）；起始三次续跑因 chatgpt.com 不可达而 `pre-sampling compact` 失败（08:05/08:16/08:17），
     改用 socks5h://127.0.0.1:7898 + `features.respect_system_proxy=false` 后同一会话续跑成功（08:26—08:49）。详见 evidence/m6-sr5-session-reset.md。 -->
# B04 M6 施工二审 r5

## §先判决

**结论：FAIL/1。** 原 R4-B01 的准入事务漏分类已经关闭；E03②仍有一类实质缺漏：任务执行链中的其他确定保存写点，失败后落 `type:null`，或完全没有 failure 事件。以下统一记为 **R5-B01**，不重复计数。

本报告直接输出，未写入仓库。补丁仅在内存加载下验证，尚未应用于候选。

| 编号 | 最高要求原文 | 判定与机检痕迹 |
|---|---|---|
| F01 | **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是原始 grill 勾选表；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。 | **不成立**。九个真实 SQLite 拒写场景未正确记录保存失败，见 E03。其余清单项目分别判定如下。 |
| F02 | **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`，超限即拒提交，只能按功能边界拆分）。 | **成立**。338 个代码文件，超限 0；无 UI 参与的领域测试实跑 19/19 通过。 |
| F03 | **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **成立**。本轮沿用 `stage → failRetryable → failureLabel`，产品差集仅两个声明文件，无新增产品文件。问题是覆盖遗漏，并非第二套实现。 |
| F04 | **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | **成立**。独立模块级 AST 扫描：337 模块、557 导出、其中测试导出 86、零消费者 0；`original` 标签未恢复。不能援引本项豁免确定写点的分类。 |
| F05 | **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | **成立**。类型映射、失败事件写者、阶段标注机制各一处；本轮仅准入调用包裹及对应测试增加，同一事实次数见 E14。 |

## §逐项

### E01 — PASS：候选一致性

开工、收工独立复算一致：

```text
FILES=355
MANIFEST_BYTES=23570
SOURCE_TOTAL_BYTES=2607266
MANIFEST=90417482a3cc758576ef97b935c32a19d41508c07836616fb4ef9f0b74730098
```

`BYTES=23570` 是主控脚本中 manifest 文本的字节数，不是 355 个文件内容的合计；两种口径均已复算，无候选冲突。

读取整改会话原始 `Edit/MultiEdit` 参数，在内存逆序还原两个文件后，得到上一轮完整候选：

```text
FILES=355
SOURCE_TOTAL_BYTES=2603530
MANIFEST=a5a71166f8b71f089616348959061e0eb54c4a9ec9d3aa8df3f1d24948878c75

src/server/crawl/engine.js
13598 → 13957 B，增加359 B

tests/integration/crawl/failure-stage.test.js
4015 → 7392 B，增加3377 B

合计增加3736 B
```

这同时证明本轮 `src/tests` 没有第三个差异文件。

完整读取 `git status --porcelain --untracked-files=all`；其中 `src` 80 条、`tests` 76 条是未提交存量，不能直接当成本轮改动。以上完整候选逆算将本轮产品差集限定为上述两文件，与允许清单一致。

受保护文件的时间仍早于本轮整改窗：

```text
fill.json              2026-11-14T09:34:32.069Z
rule-table.md          2026-11-14T09:34:32.180Z
m6-obligations.md       2026-11-14T11:12:21.872Z
m6-obligations-nong.md  2026-11-14T11:13:00.482Z
ledger/SCHEDULE.md     2026-11-10T14:44:15.208Z
```

### E02 — PASS：307 同链单开及五条保护用例

亲跑：

```text
node D:/tmp/r3-b01-red.mjs

{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
EXIT=0
```

旧键语义确实双开；当前键按事件区分未恢复失败，点第三条只开第三条，再点第四条替换为第四条。

五条用例均保留，位置均为 `tests/unit/web/task-state.test.js`：

| 义务 | 用例名、位置 | 断言原文 |
|---|---|---|
| 307-02 | `:191` `307 故障链展开状态继承：展开失败事件→同链恢复合并→合并条目仍按链身份展开` | `:209 assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');` |
| 307-07 | `:235` `307-07 未展开(null)时同链恢复合并：不自动展开` | `:244 assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');` |
| 307-08 | `:247` `307-08 展开链A的失败 → 无关链B恢复合并 → 链A仍展开` | `:258 assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');` |
| 307-09 | `:214` `307-09 同链两条未恢复失败各自独立键：点A只展开A、点B只展开B（同一时刻最多一条）` | `:231 assert.equal(open, keyB, '点 B 新开旧关，只展开 B');`，另有另一条未展开的断言。 |
| 307-10 | `:276` `307-10 合并条目再点一次收起（迁移后的链键可再点收起到零）` | `:288 assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');` |

唯一实现为 `task-state.js:142` 的 `timelineKey` 与 `:158` 的事件迁移逻辑，组件真实消费。

本次联合实跑包含上述五条：

```text
node --test tests/unit/web/task-state.test.js \
  tests/integration/crawl/task-routes.test.js \
  tests/integration/crawl/results-routes.test.js \
  tests/integration/crawl/sup-07-paging-no-side-effect.test.js

tests 42 / pass 42 / fail 0 / skipped 0
EXIT=0
```

### E03 — FAIL：R5-B01，其他确定保存写点仍漏分类

#### 1. 原 R4-B01 已关闭，三类既有分类也可达

当前亲跑：

```text
node artifacts/B04/evidence/m6-r5-repro.mjs

ADMISSION_SAVE {
 "result":"fulfilled",
 "events":[
  {"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"},
  {"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"}
 ],
 "running":0
}

UNEXPECTED_NULL {
 "result":"fulfilled",
 "events":[
  {"reason":"unexpected_at_boundary","type":null,"label":"未知"},
  {"reason":"unexpected_at_boundary","type":null,"label":"未知"}
 ],
 "running":0
}
EXIT=0
```

另外用本地 HTTP 服务收到请求即断开 socket，分别在取数、封面阶段制造真实 `fetch failed`；保存阶段用 SQLite 触发器拒绝 pair 回执写入：

```text
crawl → fetch failed → crawl → 抓取收录失败，2条
cover → fetch failed → cover → 封面下载失败，2条
save  → pair_write_rejected → save → 写盘/保存失败，2条

REAL_STAGE_DISTINCT=3
EXIT=0
```

当前全部映射及可达生产写入链：

| 类型 | 唯一标签 | 生产标注位置 → 事件写入 |
|---|---|---|
| `crawl` | 抓取收录失败 | `engine.js:141` 取数、`:101` 相似度取数 → `:157` → `scheduler.js:106` |
| `cover` | 封面下载失败 | `engine.js:96` 封面获取 → 同一失败写者 |
| `save` | 写盘/保存失败 | `engine.js:54/:65/:78/:106/:133/:145/:148` → 同一失败写者 |

`labels.js:210` 为内部映射，`:215` 为唯一读取入口。`original` 不在映射内，既有 `failureLabel('original') === TASK_UNKNOWN` 负向断言仍通过；261-10 的原图下载子项没有因本轮变成已实现。

#### 2. 裸写点自查表逐条判定

| 当前位置 | 实际职责及失败证据 | 对“不包”理由的判定 |
|---|---|---|
| `processRecord :54–56` | 准入事务写 `work/work_source/work_version` | 已包 `save`，成立。 |
| `:62` | `hasSuccessfulPairReceipt` 查询 | 非写点，不包成立。 |
| `:65–70` | 候选登记 | 已包；真实 `crawl_work INSERT` 拒写产生两条 `save`。 |
| `:78–84` | 页事实落账 | 已包；真实 P 页事实事件 INSERT 拒写产生两条 `save`。 |
| `:106–117` | pair 回执 | 已包；真实 pair INSERT 拒写产生两条 `save`。 |
| `executeTask :124` | 轮次置 `running`，真实 UPDATE | **不成立**。已有任务；当前因位于分类 `try` 外，失败事件为 0。 |
| `:133–138` | 参与身份登记 | 已包；真实参与表 INSERT 拒写产生两条 `save`。 |
| `:145/:148` | 步进前、后游标保存 | 已包；分别拒绝 record=0、record=1 的真实 UPDATE，均产生两条 `save`。 |
| `:146` → `scheduler.js:17/:73` | 档位更新、让位状态更新 | **不成立**。条件是否成立与写操作属于保存阶段是两件事。真实 UPDATE 拒写均落 `null`。 |
| `:157` | `failRetryable` 最终失败记录 | 不给失败写者自身再包一层并递归调用，成立。 |
| `:160` → `scheduler.js:82–89` | 恢复事件及任务置 `done` | **不成立**。已有任务；真实 done UPDATE 拒写后 failure 事件为 0。 |
| `:161/:168–174` | 发布集合、结算、快照及关轮写入 | **不成立**。已有任务；下列五类真实拒写均无 failure 事件。 |
| `:196` | 活动增量计数 | 只读，不包成立。 |
| `:197/:201` | 队列领取、失败项回队 | 队列编排不保证已有对应任务失败上下文，不在此制造未消费的任务阶段标签，成立。 |
| `entry :211/:212` | 开轮、创建任务 | 创建尚未成功时可能没有任务，不能对不存在的任务调用 `failRetryable`，成立。 |
| `entry :217/:221` | entry 队列结算 | 不在 entry 层重复写任务失败事件，成立；不能用这一边界反过来豁免已有任务内的确定写点。 |

“位于现有 `try` 外，所以没有消费者”只描述了当前漏接的控制流，不能证明该写点应当永远没有失败记录。把已有任务的保存操作纳入现有唯一 catch，并不需要增加第二套失败写者。

#### 3. 实际反例与输出

以下命令仅用内存 SQLite，不写仓库。整改后仍运行同一命令验证。

```powershell
@'
async function probe() {
  const assert = (await import('node:assert/strict')).default;
  const { setupCrawl, createTestEngine, yRecord } =
    await import('./tests/unit/crawl/_crawl-fixture.js');
  const { failureLabel } =
    await import('./src/web/dashboard/labels.js');

  const cases = [
    ['round_running', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='running'"],
    ['task_done', "BEFORE UPDATE OF status ON crawl_task WHEN NEW.status='done'"],
    ['round_settling', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='settling'"],
    ['round_closed', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='closed'"],
    ['release', "BEFORE UPDATE OF release_state ON crawl_work WHEN NEW.release_state='released'"],
    ['settlement', "BEFORE UPDATE OF settlement ON crawl_work WHEN NEW.settlement='settled'"],
    ['snapshot', "BEFORE INSERT ON crawl_round_stat"],
  ];
  let errors = 0;
  for (const [name, event] of cases) {
    const c = setupCrawl(null);
    c.queue.submit(1);
    c.db.exec("CREATE TEMP TRIGGER deny " + event +
      " BEGIN SELECT RAISE(FAIL,'" + name + "_rejected'); END");
    let result = 'fulfilled';
    try {
      await createTestEngine(c, {
        accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
        fetchRecords: async () => [yRecord(901)],
      }).enqueueRescan();
    } catch (e) { result = String(e); }
    const ev = c.db.prepare(
      "SELECT detail_json FROM crawl_task_event WHERE kind='failure' ORDER BY id"
    ).all().map(r => JSON.parse(r.detail_json));
    const ok = result === 'fulfilled' && ev.length > 0 &&
      ev.every(e => e.type === 'save');
    console.log(name + ' ' + JSON.stringify({
      result,
      events: ev.map(e => ({
        reason: e.reason, type: e.type, label: failureLabel(e.type),
      })),
      ok,
    }));
    if (!ok) errors++;
    c.db.close();
  }

  for (const point of ['yield', 'tier']) {
    let selected = false;
    const c = setupCrawl(null, { isSelected: id => id === 2 && selected });
    const round = c.rounds.openRescanRound();
    const low = c.scheduler.ensureTask({
      roundId: round.id, artistId: 1, scope: 'full_history',
    }).task;
    c.scheduler.ensureTask({
      roundId: round.id, artistId: 2, scope: 'full_history',
    });
    c.repository.updateTask(low.id, { status: 'running' });
    if (point === 'yield') c.repository.updateTask(2, { tier: 1 });
    selected = true;
    c.db.exec(point === 'yield'
      ? "CREATE TEMP TRIGGER deny BEFORE UPDATE OF status ON crawl_task WHEN NEW.status='yielding' BEGIN SELECT RAISE(FAIL,'yield_rejected'); END"
      : "CREATE TEMP TRIGGER deny BEFORE UPDATE OF tier ON crawl_task WHEN NEW.tier<>OLD.tier BEGIN SELECT RAISE(FAIL,'tier_rejected'); END");
    await createTestEngine(c, {
      accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
      fetchRecords: async () => [yRecord(901)],
    }).executeTask(c.repository.getTask(low.id));
    const ev = c.db.prepare(
      "SELECT detail_json FROM crawl_task_event WHERE kind='failure'"
    ).all().map(r => JSON.parse(r.detail_json));
    const ok = ev.length === 1 && ev[0].type === 'save';
    console.log(point + ' ' + JSON.stringify({ events: ev, ok }));
    if (!ok) errors++;
    c.db.close();
  }
  assert.equal(errors, 0, 'known task storage writes must persist save');
}
probe();
'@ | node --input-type=module
```

当前候选实跑：

```text
round_running  {"result":"fulfilled","events":[],"ok":false}
task_done      {"result":"fulfilled","events":[],"ok":false}
round_settling {"result":"fulfilled","events":[],"ok":false}
round_closed   {"result":"fulfilled","events":[],"ok":false}
release        {"result":"fulfilled","events":[],"ok":false}
settlement     {"result":"fulfilled","events":[],"ok":false}
snapshot       {"result":"fulfilled","events":[],"ok":false}
yield {"events":[{"reason":"yield_rejected","type":null,
       "chainId":"task-1-chain-1"}],"ok":false}
tier  {"events":[{"reason":"tier_rejected","type":null,
       "chainId":"task-1-chain-1"}],"ok":false}

AssertionError: known task storage writes must persist save
9 !== 0
EXIT=1
```

另外读取状态证实，前两类失败后任务仍为 `queued/fail_count=0`；后续发布、快照类失败时已有任务显示 `done/fail_count=0`，没有相应失败事件。因此这不是措辞差异。

#### 4. 可套用 unified diff

应用位置为现有 `engine.js`、`scheduler.js`。阶段标注机制从 engine 私有函数移至已有 scheduler 模块，engine 真实导入；只保留一个 `stage` 实现。同步调度写入仍同步返回，异步取数仍捕获 Promise 拒绝。`atBoundary` 只标注实际写操作，不整体包裹其决策，保留未知负例。

`reTier` 的两个当前调用场景分别是领取决策与任务执行边界；其 writer 参数用于这两个既存场景，不是未来兼容回退。失败事件仍只经现有 `failRetryable` 写入。

本补丁已通过 `git apply --check`，退出 0；未执行实际应用。

```diff
--- a/src/server/crawl/engine.js
+++ b/src/server/crawl/engine.js
@@ -1,3 +1,4 @@
+import { stage } from './scheduler.js';
 // 执行编排（seq 615/621/626/632/1032/1033/1038 落点 E；方案 §8.2/§8.3）。
 // 职责：任务执行循环（取数→统一准入→候选→逐对配对→进度持久化）、任务调度 drain、
 // 重扫队列执行编排（626 等增量、631 FIFO、632 独立重试）。本文件不发起任何网络请求、
@@ -26,15 +27,6 @@
   // task-view.js 只把 type 投影到顶层，UI 只经 failureLabel 取标签，不在投影层二次判定。
   // 本批无「原图下载」执行路径，不设 original 阶段/标签（F04 不留不可达分支）；
   // 261-10「原图下载」按未实现登记去向（见 m6-fix-r3.md 未改清单），不以标签冒充已实现。
-  async function stage(failureStage, fn) {
-    try {
-      return await fn();
-    } catch (err) {
-      const tagged = err instanceof Error ? err : new Error(String(err));
-      tagged.failureStage = failureStage;
-      throw tagged;
-    }
-  }
 
   // P 走授权身份＋池链（recordFetcher 内部，1032 tier:'background'）；D/Y 直连取数（池为 Pixiv 专属）。
   async function fetchRecordsFor(account) {
@@ -121,10 +113,10 @@
   // 异常中断与插队让位都从合法持久化进度恢复，不重抓已完成作品、不重算已完成相似度。
   async function executeTask(task) {
     const round = repository.getRound(task.round_id);
-    if (round && round.status === 'open') repository.setRoundStatus(round.id, 'running');
     const accounts = accountsOf(task.artist_id);
     const progress = task.progress_json ? JSON.parse(task.progress_json) : { account: 0, record: 0 };
     try {
+      if (round && round.status === 'open') await stage('save', () => repository.setRoundStatus(round.id, 'running'));
       for (let a = progress.account; a < accounts.length; a += 1) {
         const start = a === progress.account ? progress.record : 0;
         // 341—347/362—364/383：批次参与身份＝真实对该来源发起抓取（新增 0 仍算参与；
@@ -148,6 +140,8 @@
           await stage('save', () => repository.updateTask(task.id, { progressJson: JSON.stringify({ account: a, record: r + 1 }) }));
         }
       }
+      await stage('save', () => scheduler.complete(task.id));
+      await stage('save', () => afterTask(task));
     } catch (err) {
       // 615：单画师失败不卡其余画师——本任务置失败可重试，控制权交还调度 drain；
       // 且任何异常都不得逃出本函数（runTasks / enqueueRescan 的调用方正常返回）。
@@ -157,8 +151,6 @@
       scheduler.failRetryable(task, String(err?.message ?? err), err?.failureStage ?? null);
       return;
     }
-    scheduler.complete(task.id);
-    afterTask(task);
   }
 
   // 任务收尾：该轮再无未定任务（进行中/排队/让位/可重试都不存在）→ 扫描完毕 → 统一入待发布集合；
--- a/src/server/crawl/scheduler.js
+++ b/src/server/crawl/scheduler.js
@@ -1,3 +1,17 @@
+export function stage(failureStage, fn) {
+  const failed = (err) => {
+    const tagged = err instanceof Error ? err : new Error(String(err));
+    tagged.failureStage = failureStage;
+    throw tagged;
+  };
+  try {
+    const result = fn();
+    return result instanceof Promise ? result.catch(failed) : result;
+  } catch (err) {
+    return failed(err);
+  }
+}
+
 // 任务与调度（seq 615/619/620 次落点、SUP-05 三档与插队；方案 §8.2）。
 // 三档判定唯一实现（方案 §3.2-2）：输入只读 identity 勾选集查询（isSelected 经组合根注入）；
 // 优先级变化只改调度次序（tier 字段），不触碰任务内容/进度/成果（D019-2）。
@@ -12,9 +26,9 @@
   }
 
   // 每次调度判定重算档位并持久化（只改 tier，其余字段不动——D019-2 断言位）。
-  function reTier(task) {
+  function reTier(task, write = (fn) => fn()) {
     const tier = tierFor(task);
-    if (tier !== task.tier) repository.updateTask(task.id, { tier });
+    if (tier !== task.tier) write(() => repository.updateTask(task.id, { tier }));
     return tier;
   }
 
@@ -68,9 +82,9 @@
     atBoundary(task) {
       const higher = repository
         .listTasksByStatus(['queued'])
-        .some((t) => reTier(t) < task.tier);
+        .some((t) => reTier(t, (write) => stage('save', write)) < task.tier);
       if (!higher) return false;
-      repository.updateTask(task.id, { status: 'yielding' });
+      stage('save', () => repository.updateTask(task.id, { status: 'yielding' }));
       return true;
     },
 
```

内存加载上述两份补丁后，同一反例脚本实际输出：

```text
round_running  events=2，全部 save／写盘保存失败，ok=true
task_done      events=2，全部 save／写盘保存失败，ok=true
round_settling events=2，全部 save／写盘保存失败，ok=true
round_closed   events=2，全部 save／写盘保存失败，ok=true
release        events=2，全部 save／写盘保存失败，ok=true
settlement     events=1，save／写盘保存失败，ok=true
snapshot       events=2，全部 save／写盘保存失败，ok=true
yield          events=1，save，ok=true
tier           events=1，save，ok=true
EXIT=0
```

`settlement` 后续重扫可以成功，所以不能把所有场景都写死为两条失败事件。

内存补丁下另外验证：

```text
node artifacts/B04/evidence/m6-r5-repro.mjs
ADMISSION_SAVE：两条 save／写盘保存失败
UNEXPECTED_NULL：两条 null／未知
running=0
EXIT=0

node artifacts/B04/evidence/m6-r4-repro.mjs
result="fulfilled"
visited=["u1","u2","u1"]
events=[{"type":"crawl"},{"type":"crawl"}]
无 running 残留
EXIT=0

node --test tests/integration/crawl/failure-stage.test.js \
  tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js
tests 19 / pass 19 / fail 0 / skipped 0
EXIT=0
```

正式整改后，须在实际候选上重跑上述同一反例脚本、这三条命令及全量 gate。内存验证不代替整改后的候选审核。

### E04 — PASS：历史分页真实存在

唯一分页计算位于 `task-state.js:204–212`，组件消费位于 `TaskHistory.vue:10/:68/:77/:124/:128/:138/:156`。

真库及实际组件方法调用输出：

```text
historyRounds=45
pageSize=20
pageCount=3

页1 → 20条，首轮45
页3 →  5条，首轮5
页2 → 20条，首轮25
页1 → 20条，首轮45

每次翻页 open=[]
切任务：page=1、open=[]、other={}
EXIT=0
```

三项不再以切任务冒充翻页：

| SUP | 用例位置 | 具体翻页断言 |
|---|---|---|
| 07 | `task-sup.spec.js:58` | `:63` 基数20；`:67–70` 实际点击3→1，分别断5条、20条，往返10次。 |
| 12 | `:90` | `:100–104` 实际点击3→2→1，分别断5条、20条、20条，重复5次。 |
| 15 | `:144` | `:155–158` 实际点击3→1，分别断5条、20条。 |

带条件结构的 `sup-07-paging-no-side-effect.test.js:59–64` 不单独计作分页证明；上述无条件浏览器断言、状态测试和实际组件调用分别补足了这项义务。

### E05 — PASS：返回已访问页恢复位置，重启不继承

实际调用当前 `ResultsPage` 的 `goPage`、`load`、`created`，输出：

```text
enterUnvisitedPage2=0
backToVisitedPage1=260
recorded={"1":260,"2":180}
pending=null
expanded=[]
other={}
requests=[
 "/api/dashboard/results?page=2",
 "/api/dashboard/results?page=1"
]

FRESH_COMPONENT recorded={} pending=null
FRESH_RUNTIME_PAGE=1
EXIT=0
```

实现为组件内存态：`ResultsPage.vue:154/:155`；保存与选择位置在 `:354/:357`，实际加载后应用在 `:237–245`。没有跨重启存储。

`results-artist-groups.spec.js:138` 的具体断言：

```js
expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

`results-restart.spec.js:8` 另断言页码偏好查询为 `404/pref_not_found`，重建后 `data-page='1'`、首请求 `page=1`。本轮原始全量 e2e 日志逐名包含两用例并以 232 passed 收尾。

### E06 — PASS：88 行分类及依赖归属

全量解析输出：

```text
ROWS=88 UNIQUE_ROWS=88
已实现=34
待依赖=50
未实现=4
WITH_BATCH=50
WITH_DEP_POINT=50
EMPTY_STATUS=0 INVALID_STATUS=0
```

50 条依赖逐条归组如下，没有以组内代表项代替其余条目：

| 依赖点 | 全部 seq |
|---|---|
| 真实统计指标及组合根，16条 | 135、136、137、138、139、140、141、142、201、202、203、204、206、209、211、433 |
| 引擎生产装配、取数、配对及结算，25条 | 197、198、200、205、207、210、248、259、320、435、615、616、617、621、623、624、627、628、630、631、632、633、634、1032、1038 |
| 门槛生产调用方 | 620 |
| 增量完成后触发队列执行 | 626 |
| 封面重试、原位替换、可点占位 | 635 |
| 发布组合根及 `afterTask` | 636、637、638、639、1067 |
| 四域生产写者接 journal | 1104 |

四个改判均有实际依据：

| seq | 结论 | 实际依据 |
|---|---|---|
| 199 | 未实现 | 本轮联网取得且完整验证的 PID 事实未实现；准入 revisited 返回不能代替该事实。 |
| 622 | 未实现 | GM-145 的适度失败状态、无阻塞弹窗，不能由 615 后台失败隔离替代；方案 `:720` 明列本批承担。 |
| 625 | 未实现 | 没有全量重扫右键发起及确认 UI；后端路由不能代替入口。 |
| 1033 | 未实现 | 已有编排不等于相似检索、封面本体及生产装配均已交付；方案 `:721` 分段列明。 |

实际复跑：

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
88行 / 34已实现 / 54待依赖 / 0未实现
四行均待依赖；其余84行分类改动0
SR-B05-CHECK: FAIL
EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
88行 / 34已实现 / 50待依赖 / 4未实现
四行均未实现；其余84行分类改动0
SR-B05-CHECK: PASS
EXIT=0
```

“其余84行未动”仅对分类成立。逐列比较中，依据文字共变65行，包含补依赖点的改写，不能称其全文字节未动。

### E07 — PASS：243 汇总三要素

真库、当前 handler 与当前 `BatchKpiCards` 呈现逻辑的运行输出：

```text
空数据：
scope=null
caliber=null
sources=[]
范围：统计范围不足/未知 · 口径：统计口径未知 · 来源：未知/无参与

真实数据：
scope={"batchId":"batch-243","roundId":1,"taskScopes":2}
sources=["Y","P"]
caliber=按批次可信去重的新增 PID／新增图片；
        不含原图下载量、HTTP 请求次数、缓存使用数
EXIT=0
```

```text
node --test --test-name-pattern="243-05" \
  tests/integration/crawl/results-routes.test.js

tests 1 / pass 1 / fail 0
EXIT=0
```

派生位置为 `results.js:81/:86–104/:145–147`，呈现在 `BatchKpiCards.vue:67–78`。三者语义及真实值均在场；“范围／口径”少两个限定词属于措辞，不是功能缺漏。

### E08 — PASS：B04-R1…R6

| 项 | 完整用例与位置 | 断言原文 |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205`：`B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；另有四内页名称、顺序的严格 `toEqual`。 |
| R2 | `b04-r2-seq90-gate.test.js:17`：`B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');`，前置另断采样长度大于0。 |
| R3 | 同一完整命名用例，`:40/:41` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17`：`B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');`，另断留置期间未兑现、未拒绝。 |
| R5 | `dashboard-shell.spec.js:224`：`B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 上述 R2/R3/R6 完整命名用例，`:58` 明确与 seq90 互认 | 使用同一门控运行证据：扫描期 released 全0、启动样本仅合格者入流、补扫不合格者保持0；没有第二门槛实现。 |

本二审实跑：

```text
node --test --test-name-pattern="B04-R" \
  tests/integration/crawl/b04-r2-seq90-gate.test.js \
  tests/integration/crawl/pool-coexistence.test.js

tests 2 / pass 2 / fail 0
EXIT=0
```

另独立读取一审原始执行记录中的命令及返回，未采用其 PASS 结论代替代码判定：

```text
node node_modules/playwright/cli.js test \
  tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R" --reporter=line

2 passed (4.1s)
R_EXIT=0
```

当前主控全量原始日志也逐名包含 R1/R5。浏览器命令本二审未亲跑，原因及证据范围记于观察项。

### E09 — PASS：253/256/257/265/266

逐条回原件并核实际登记：

| seq | 落点与判断 |
|---|---|
| 253 | `open-deferred.md:4/:41/:45/:51`，保持 OPEN_DEFERRED；完整文档没有“已达标/PASS/RESOLVED”。 |
| 256 | `m6-closeout.md:102–117`，功能内容→排布→整体三阶段顺序明确，保留合法 Locked。 |
| 257 | `:119–137`，整页 HTML、真实比例截图、可操作模拟均保留为负向交付清单，没有把旧演示稿当施工基线。 |
| 265 | `:139–163`，24+5+17+4+3=53，明确需求覆盖确认不等于实现验收，PENDING 未冒充完成。 |
| 266 | `:165–178`，方向C四组内容与最终 G283/G284 四内页分别说明，未增加第五页。 |

运行文档断言：

```text
OPEN_COUNT_5=true
NO_FALSE_COMPLETION=true
ORDER_256=true
NEGATIVE_HTML=true
NEGATIVE_SCREENSHOT=true
NEGATIVE_MOCK=true
AUDIT53=true
COVERAGE_NOT_ACCEPTANCE=true
DIRECTION_C=true
FINAL_G283284=true
E09_ASSERTIONS=10/10
EXIT=0
```

### E10 — PASS：十项 SUP

| SUP | 文件、断言及运行证据 |
|---|---|
| 03 | `task-sup.spec.js:30`；`:35/:36` 断“暂无记录”及标题禁用，`:51–53` 断无假历史节点；真库投影见 `task-routes.test.js:197`。 |
| 04 | `results-paging.spec.js:19`；`:27` 请求严格等于 `[{page:3,q:'',sources:''}]`，末页5位及041/045边界有断言。 |
| 05 | `scheduler.test.js:6/:30/:49`；`:21` 断降档持久化，`:68` 断高档结束立即接续低档；本人领域测试通过。 |
| 07 | `task-sup.spec.js:58` 实际3↔1；`:76` 零写请求、`:83` 后端快照唯一；集成 `:93` 全表副作用快照等值。 |
| 08 | `results-artist-groups.spec.js:138`；非零前置、返回等于离开位置、展开组收起；实际组件输出见 E05。 |
| 09 | `results-restart.spec.js:8`；偏好404、重建页面1、首请求page1。 |
| 10 | `results-paging.spec.js:36`；缩批后钳页1，仅5位、无0页及多余页码。 |
| 12 | `task-sup.spec.js:90` 真3→2→1；`:110` 零写、`:112–116` 身份组严格相等；集成 `:116` 全表快照等值。 |
| 14 | `task-sup.spec.js:124`；`:136` 任务快照唯一，`:140/:141` 旧轮次条数、首轮次严格断言；集成 `:138` 全表等值。 |
| 15 | `task-sup.spec.js:144` 真3→1；`:169` 后台任务原样相等，`:172` 零写；集成 `:154` 任务ID、进度、状态及时间逐项相等。 |

本二审上述路由／状态联合命令实跑 42/42；另核到有写权限一方的原始执行结果：

```text
task-sup.spec.js + results-paging.spec.js +
results-restart.spec.js + results-artist-groups.spec.js

21 passed (13.1s)
SUP_EXIT=0
```

当前全量 e2e 原始日志逐名包含这些浏览器用例。

### E11 — PASS：88 行全覆盖

逐 itemId 比对输出：

```text
m6-obligations.md       ITEMS=790 SEQS=57
m6-obligations-nong.md  ITEMS=62  SEQS=31
UNION_ITEMS=852
UNIQUE_ITEMS=852
UNION_SEQ=88

SWEEP_ROWS=88
UNIQUE_ROWS=88
MISSING=[]
EXTRA=[]
BAD_STATUS=[]
EXIT=0
```

34 条“已实现”集合：

```text
133,243,244,249,250,253,256,257,261,264,265,266,267,277,
284,285,291,294,295,296,297,298,304,305,307,311,312,314,
319,323,618,629,1017,1092
```

与 E06 的50条待依赖、4条未实现组成完整88行。此项只证明覆盖和归属，不能免除 E03 的实测缺漏，也不提前执行 grill 终局勾选。

### E12 — PASS：体积

按指定12种扩展名独立计数：

```text
CODE_FILES=338
GT20000=0
MAX=src/server/main.js 19946 B
EXIT=0
```

`pinyin-table.json` 为266981 B 静态查找表，不属指定代码扩展名，未用它承载本轮新增执行逻辑。

### E13 — PASS：gate 记录成立，但不能消除反例

| gate | 本次核到的输出 | 来源、退出码 |
|---|---|---|
| 全量 Node | 885 tests / 884 pass / 0 fail / 1 skipped | 主控 `m6-fix-r5-gate.txt`，EXIT=0；另读取两份完整复跑日志同样0 fail。 |
| 批次计划 | `PASS V1–V7` | 本二审亲跑，EXIT=0。 |
| 调度归属 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 本二审亲跑，EXIT=0。 |
| B04表 | 已实现227 / 未实现84 / 待依赖4；`PASS BATCH-TABLE B04` | 本二审亲跑，EXIT=0。 |
| 读者校验 | `PASS ZERO-READER keys=823` | 本二审亲跑，EXIT=0。 |
| build | 580 modules transformed，主控19.89s，三个产物05:09:47 | 主控成功记录；未在只读环境重建。 |
| 全量 e2e | `232 passed (1.5m)` | 主控原始日志，EXIT=0；未亲跑全量。 |

主控 gate 的候选摘要与本次两次摘要完全一致。正式全量 Node、build、Playwright 会写临时库或产物，本二审遵守只读边界；没有把环境限制记为产品失败。

首次全量 sessions 偶发见观察项。门禁通过只证明现有用例通过，E03 的新增真实反例仍然成立。

### E14 — PASS：结构自证及断言扫描

**a. 单一权威及差集**

| 规则 | 当前唯一落点 |
|---|---|
| 阶段标注 | `engine.js:29–37` |
| 任务异常交付 | `engine.js:157` |
| failure事件及 `detail.type` 写入 | `scheduler.js:94–108` |
| 类型→标签 | `labels.js:210–216` |
| 故障链展开键 | `task-state.js:142` |
| 历史分页 | `task-state.js:204–212` |
| 汇总派生 | `results.js:86–104` |

本轮没有新增产品文件，两个文件的字节差额及精确旧摘要均已复算。没有旁路或后置迁移。

**b. 模块导出与空转扫描**

独立扫描按目标模块解析 import，排除整条 `ImportDeclaration` 子树，检查真实绑定读取及命名空间成员，并处理转导：

```text
MODULES=337
EXPORTED_SYMBOLS=557
TEST_EXPORTED_SYMBOLS=86
PARSE_ERRORS=0
NO_CONSUMER=0
```

`FAILURE_TYPE_LABELS` 已无 `export`，并由同文件 `failureLabel` 真实读取。校验器 keys823 不覆盖这类 `Object.freeze` 导出，不能单凭 keys 不变证明整改；这里已另行核定模块导出。

断言 AST 计数：

```text
                  r4       当前
expect            1488     1488
assert成员调用    3620     3631

failure-stage.test.js：
assert 6 → 17
新增条件断言0
新增skip0
新增toBeTruthy0
```

全仓命中16处条件结构中的断言，均按 C5 不计作本轮义务证明：

```text
task-scroll.spec.js:236
page-facts-pending.test.js:29
page-facts-recovery.test.js:79
sup-07-paging-no-side-effect.test.js:59/61/62/63/64
platform/port-pool.test.js:229
platform/port-qualification.test.js:145
platform/refresh.test.js:96
dependency-direction.test.js:88
port-pool-switch.test.js:20/21/25/26
```

其中分页义务已由 E04 的无条件断言及实际组件调用证明。现存 `t.skip` 一处为 `port-qualification.test.js:208`，不是本轮新增；`test.skip` 无新增。`results-kpi.spec.js:129` 的 `toBeTruthy` 只证明高亮事件存在，具体时窗仍由后续数值断言承担，没有用它代替具体数值证明。

**c. 领域脱 UI**

```text
node --test tests/integration/crawl/failure-stage.test.js \
  tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js

tests 19 / pass 19 / fail 0
EXIT=0
```

**d. 同一事实出现次数**

| 事实 | 权威定义次数 |
|---|---:|
| 三类错误→标签映射 | 1 |
| “抓取收录失败”执行文案 | 1 |
| “封面下载失败”执行文案 | 1 |
| “写盘/保存失败”执行文案 | 1 |
| 阶段标注机制 | 1 |
| failure事件写者 | 1 |
| 故障链展开键算法 | 1 |
| 历史每页20轮 | 1 |
| 成果每页20画师 | 1 |
| 完整汇总口径文字 | 1 |

注释中的引述不算第二份执行实现。两种分页分别对应轮次和画师，属于不同规则事实。

## §红→绿逐条复跑：原 R4-B01

本二审没有使用写盘副本。读取整改会话真实编辑参数，逆序还原旧 `engine.js` 内容，通过 Node `registerHooks` 仅在加载时替换该模块；测试仍运行当前新增正、负用例。

实际执行形式：

```text
node --import=<data URL 内存旧模块钩子> \
  artifacts/B04/evidence/m6-r5-repro.mjs

node --import=<同一钩子> --test \
  tests/integration/crawl/failure-stage.test.js
```

旧内容受控逆算已恢复完整 r4 manifest，见 E01。改前本二审输出：

```text
ADMISSION_SAVE：2条 work_write_rejected，type=null，label=未知
UNEXPECTED_NULL：2条 unexpected_at_boundary，type=null，label=未知
running=0
复现脚本 EXIT=0

正式用例：
tests 4 / pass 3 / fail 1
失败位置 failure-stage.test.js:121
261-10：准入事务内本地数据写盘/保存失败按真实类型 save 落库，
不得落成 type:null
EXIT=1
```

当前候选：

```text
node artifacts/B04/evidence/m6-r5-repro.mjs
ADMISSION_SAVE：2条 save／写盘保存失败
UNEXPECTED_NULL：2条 null／未知
running=0
EXIT=0

node --test tests/integration/crawl/failure-stage.test.js
tests 4 / pass 4 / fail 0
EXIT=0
```

**原 R4-B01：真关闭。** 这项结论不延伸为“其余写点也已关闭”；本轮 R5-B01 的红绿命令及补丁已单列在 E03。

失败隔离另亲跑：

```text
node artifacts/B04/evidence/m6-r4-repro.mjs

result="fulfilled"
visited=["u1","u2","u1"]
tasks：
artist1 failed_retryable fail_count=1
artist2 done
failure事件2条，均type=crawl
rescan_queue无running残留
EXIT=0
```

准入包裹没有回退 entry 级隔离，也没有将失败一律变成 `crawl`。

## §观察项

以下均不另计阻断；唯一阻断为 E03/R5-B01。

1. **一审 O-r6-01 不能保留为观察项。** 一审自己已取得 yielding 真写失败落 `null` 的结果，却以“读为主、条件写”免责。这与 E03②不符。本二审独立复现，并扩展到其他确定写点，已计入唯一阻断。

2. **一审 O-r6-02 的现象成立，因果结论过满。** 首次完整日志确有 `sessions.test.js:112` 的 `verifying/awaiting` 不符；原始隔离命令记录为五次 `7/7/0`，后两份全量日志均为 `885/884/0/1`。可以判为隔离稳定通过、全量偶挂的时序问题；尚不足以证明其具体根因或笼统保证“非产品缺陷”。未据此新增本批功能阻断。

3. **一审 O-r6-03 成立为记账观察。** sweep 的261行仍引用旧六词、“四类”文字，未指向新增 `failure-stage.test.js:116/:132`，且现状与建议终态措辞不一致。原图下载子项仍有未实现登记，不能用旧“四类”文字宣称它已交付。

4. **一审 O-r6-04 成立。** 阶段注释是说明，不是第二实现；增删阶段时须同步，当前不构成结构阻断。

5. **一审 O-r6-05 部分成立。** 不要求每个写点都另建永久专属用例；可运行探针也能提供证据。但已覆盖的六个点不能替代未覆盖写点，后者本轮已跑出实质缺漏。

6. **一审 O-r6-06 成立。** JSON 查找表不在指定12种代码扩展名内，体积口径没有上调。

7. **274 浏览器未亲验，已核可复算性。** 原始命令均为：

   ```text
   npx.cmd playwright test tests/e2e/dashboard/dashboard-shell.spec.js \
     -g "274" --reporter=line
   ```

   `m6-r3b-D-before.txt` 五次均超时、`1 failed/EXIT=1`；`m6-r3b-D-after.txt` 十次均 `1 passed/EXIT=0`，耗时依次为：

   ```text
   2.7、2.6、2.7、2.6、2.6、2.6、2.7、2.7、2.6、2.7s
   ```

   在内存逆放唯一编辑，六条原 `expect` 的 AST 文本逐字一致。旧55/59/61/67对应当前71/75/77/83，仍分别断非零、零、非零、零；300/299目标位置未改。新增的是可滚动及隐藏→重现的前置等待，属于补齐测试同步，没有放宽断言。当前全量日志也包含274并通过。按 C8，不因本二审不能写盘执行 Playwright 判产品失败。

8. **一审 E05 的旧探针解读有误。** 旧同步探针的 `load(){}` 没有应用 pending；输出 `scrollTop=180,pending=260`，不能称180是返回恢复值。本二审调用实际 `goPage+load` 已得到返回260，因此是报告描述错误。

9. **E06 的目标编号仍有不精确处。** 636—639、1067把674称作发布组合根接线，而实际674是 GM-323 正常排序。批次及 `afterTask` 依赖点仍存在，按新版 E06 记观察，不增设终态条件。

10. **一审模块导出扫描方法不足以独立证明真实消费。** 其脚本按全局导入名称收集消费者，会把未读取 import 及同名异模块消费混入。本二审已换用按模块解析、排除 import 子树并核真实绑定读取的方法，当前仍得557/86/0，所以没有新增零消费者阻断。

11. **字节口径澄清。** 23570为 manifest 文本长度，2607266为源文件合计。本轮二者都吻合，不应再把二者不同当作候选错误。

本轮阻断清单只有 **R5-B01：E03②的其他确定保存写点未正确记录保存失败**。原准入事务阻断已关闭，候选一致、现有 gate 成立，均不能抵消该实测功能缺漏。

SECOND_REVIEW: FAIL/1
