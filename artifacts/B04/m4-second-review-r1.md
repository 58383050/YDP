FINAL: FAIL/12

本轮只读，未修改仓库或写入 `artifacts/`。恢复合并返工已通过真实内存库复验；当前候选仍存在下述阻断项。

1. 候选复算与实际验证

下表 SHA-256 按任务单口径列前 16 位；审核前、审核后均一致，32/32 匹配，合计 **231388 B**。

| 文件 | 字节 | SHA-256 前16 |
|---|---:|---|
| src/web/dashboard/TasksPage.vue | 8781 | dba4ded6af123048 |
| src/web/dashboard/TaskGroups.vue | 7080 | ce1ae1d32db9b42b |
| src/web/dashboard/TaskDetail.vue | 7542 | 78ab5b7a1231213a |
| src/web/dashboard/TaskSourceProgress.vue | 5602 | b6cae9427934a19b |
| src/web/dashboard/TaskFailureTimeline.vue | 6833 | 4acbe28e14c587c8 |
| src/web/dashboard/TaskLastRound.vue | 5531 | 5c2e7d4d8af1e95b |
| src/web/dashboard/TaskRoundSummary.vue | 3712 | 140e0e013401c314 |
| src/web/dashboard/TaskHistory.vue | 7445 | 8cba9c0fd6d0de3a |
| src/web/dashboard/task-state.js | 8439 | 1847c59bd49b7662 |
| src/web/dashboard/labels.js | 13499 | b481216e0d1a7759 |
| src/web/dashboard/DashboardPage.vue | 6483 | 2b16a95234e5c88b |
| src/server/crawl/task-view.js | 8788 | 3d3c1d25817fb7cf |
| src/server/crawl/task-routes.js | 2780 | f1e8ed1624ea3819 |
| src/server/crawl/ui-prefs.js | 734 | 795a3e6c90bb1520 |
| src/server/crawl/scheduler.js | 5808 | b9abe176d92bd380 |
| src/server/db/migrations/014_ui_pref.sql | 539 | 6eef199268e27619 |
| src/server/main.js | 19596 | 86e1e5c3b6cd3fd6 |
| src/server/artist-panel/stream.js | 2434 | da6a5b45191d9f03 |
| src/web/shell/store.js | 8129 | 9fa7378df5e6547a |
| src/web/shell/routes.js | 2712 | 7144f64e7064bca2 |
| src/web/App.vue | 4284 | abe3d144a78a0c1e |
| src/web/main.js | 3519 | b7c5e153ab3fa231 |
| tests/e2e/dashboard/task-page.spec.js | 18569 | 1f10f2abb5fac8b0 |
| tests/e2e/dashboard/task-sup.spec.js | 8032 | 622352c8a06a4211 |
| tests/e2e/dashboard/_task-payload.js | 7180 | a254d4fce9ff0d42 |
| tests/unit/web/task-state.test.js | 10386 | 311fb8c40a7b467b |
| tests/unit/web/routes-m4.test.js | 2000 | ae4aecc427fd2eec |
| tests/integration/crawl/task-routes.test.js | 16040 | 4fedca7190d47c7b |
| tests/integration/crawl/sup-07-paging-no-side-effect.test.js | 7440 | 8e4ab4f7915eca7c |
| tests/integration/crawl/_task-fixture.js | 4235 | 2943c482433bb496 |
| tests/unit/platform/m7-negatives.test.js | 8665 | 29a2150c99b70c07 |
| tests/integration/identity/schema-negative.test.js | 8571 | 513c282bbd268e1e |

实际验证：

| 命令／检查 | 本轮输出 |
|---|---|
| `node --test tests/unit/web/task-state.test.js tests/unit/web/routes-m4.test.js` | 17 tests，17 pass，0 fail |
| `node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js` | 13 tests，13 pass，0 fail |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=788` |
| `python -B …/核查R275.py --zip …/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |
| 全部 `src/tests` 文件体积 | `SIZE_COUNT=0 []` |
| 82 条 G 原件与账中对应记录核对 | `G_ORIGINAL_MATCH=82` |
| 1015—1018 对应原件 | 均存在于 `UI_CHOICES_EFFECTIVE.json` |

`node --test` 全量执行退出 1，遇到临时目录创建 `EPERM`。Playwright 也已实际尝试，但服务启动时创建隔离数据目录被拒绝，**没有进入浏览器用例执行**：

```text
PLAYWRIGHT_EXIT=1
Error: EPERM: operation not permitted, mkdir 'D:\tmp\m4-sr-readonly-data'
Error: Process from config.webServer was not able to start. Exit code: 1
```

因此，本报告不把既存“39 passed”记录冒充本轮浏览器实跑结果。

2. 阻断项

以下“R1／R2”指本节后面的可复跑脚本。组件脚本复验使用真实生产 methods／watch／computed；它能证明状态转换和接线事实，不替代浏览器布局验收。

**M4-SR-E01：改选任务后，旧任务详情可继续冒充当前详情。**

- 对应 seq：272、278、288；涉及 SUP-14 的真实身份绑定。
- 原件义务：对应同一真实任务 ID／轮次；不可沿用旧任务数据，无法访问时如实提示。
- 位置：[TasksPage.vue:132](</D:/program files/tools/codeg-YDP/src/web/dashboard/TasksPage.vue:132>)、`:161` 的 `loadDetail`。选择先写 store，详情读取失败则空 `catch`，旧 `detail` 和 `unavailable=false` 原样保留。
- R2 实际输出：

```text
TASK_IDENTITY {"selectedTaskId":2,"renderedDetailId":1,"unavailable":false}
```

- 违反最高要求：**1**。现有 404 用例没有覆盖读取失败保留旧身份的路径；也没有防止先发请求后返回覆盖后来选择。

**M4-SR-E02：单画师任务详情直接消费整轮统计，串入其他画师成果。**

- 对应 seq：262、313、321、323、325、432；同时影响 136 等统计义务。
- 原件义务：指标适用“选中画师及其真实最近轮次”，不得跨画师混算。
- 位置：[task-view.js:71](</D:/program files/tools/codeg-YDP/src/server/crawl/task-view.js:71>) 直接调用 `roundMetrics(task.round_id)`／`roundSnapshot(task.round_id)`，`:97`、`:116`、`:125` 未限定 `artist_id`。
- R1 实际输出：

```text
{"artistId":1,"cardCount":1,"Ychecked":3,"lastRoundYchecked":3}
{"artistId":2,"cardCount":2,"Ychecked":3,"lastRoundYchecked":3}
```

同轮两位画师分别只有 1／2 件登记作品，来源检查数却都显示 3；历史快照同样带入整轮 3 件。
- 违反最高要求：**1**。

**M4-SR-E03：“更早历史”查询会把更晚轮次列入旧历史。**

- 对应 seq：326；关联 244、249、327、330。
- 原件义务：仅列确证的旧轮次，实际先后倒序，最近一轮不重复进旧历史。
- 位置：[task-view.js:143](</D:/program files/tools/codeg-YDP/src/server/crawl/task-view.js:143>)。条件只有 `r.id <> 当前任务轮次`，没有“早于该轮”的约束。
- R1 实际输出：

```text
{"oldRoundId":1,"newerRoundId":2,"oldTaskHistoryIds":[2]}
```

选中第 1 轮任务，所谓“更早历史”出现第 2 轮。
- 违反最高要求：**1**。

**M4-SR-E04：SUP-03 禁用的是展开后的正文，外层历史分组仍可展开。**

- 对应：SUP-03；上游 D010，关联 244、249。
- 原件义务：“分组标题呈不可展开的禁用/低强调视觉，并明确显示『暂无记录』”；鼠标和键盘均不得展开。
- 位置：[TaskDetail.vue:24](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskDetail.vue:24>) 的所有标题一律可点；[TaskHistory.vue:8](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskHistory.vue:8>) 才在正文内画 `aria-disabled`。
- R2 实际输出：

```text
SUP03 {"openGroup":"history","titleDisabled":false}
```

`task-sup.spec.js:24` 先点击打开历史组，再检查内部空态，未验证原件指定的标题禁用。
- 违反最高要求：**1**。

**M4-SR-E05：287 的纵向内容分组被实现为横排导航加单块正文。**

- 对应 seq：287。
- 原件义务：“从上到下排列的可展开内容分组，而非右栏内再增加……子页签”。
- 位置：[TaskDetail.vue:24](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskDetail.vue:24>) 将四个标题集中放在一个导航区，`:39` 正文位于全部标题之后；`:181` 为默认横向 flex。
- R2 实际输出：

```text
GROUP_LAYOUT display: flex; flex-wrap: wrap; gap: var(--dash-gap); ...
```

`task-page.spec.js:102` 只证明四按钮和单开，没有验证纵向分组布局。
- 违反最高要求：**1**。

**M4-SR-E06：290 的来源次级标题滚动显隐整段无承载。**

- 对应 seq：290；291、294、296 中也继承该行为。
- 原件义务：来源次级菜单／当前来源标题入口下滑隐藏、上滑立即显示；与主组标题独立。
- 位置：[TaskSourceProgress.vue:12](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskSourceProgress.vue:12>)。来源标题没有指令、监听或显隐样式；父级主分组导航的指令不能代替这一作用域。
- R2 实际输出：

```text
SOURCE_SCROLL false false
```

分别表示无 `v-scroll-visibility`、无 `sv-hidden`。
- 违反最高要求：**1**。

**M4-SR-E07：已经确认恢复的历史失败，仍被判为当前可信来源异常。**

- 对应 seq：290；关联 294、295。
- 原件义务：只有真实有问题的来源才自动展开；旧采样不能编成当前确证异常。
- 位置：[task-view.js:112](</D:/program files/tools/codeg-YDP/src/server/crawl/task-view.js:112>) 只判断所有历史事件中是否出现过来源失败，不考虑同链恢复。
- R1 写入同链 Y 失败和恢复后，实际输出：

```text
RECOVERED_ANOMALY [["Y",true],["P",false],["D",false]]
```

- 违反最高要求：**1**。另，当前 `scheduler.failRetryable` 不产出来源事实，普通生产失败链的来源自动展开尚无端到端证据；不能用夹具手填 `hasAnomaly=true` 代替。

**M4-SR-E08：315 的“完整来源详情”只是重复三项摘要。**

- 对应 seq：315；关联 313、316。
- 原件义务：摘要不能替代完整详情；P 来源完整／部分收录、去重及其他已锁定指标须可查。
- 位置：[TaskLastRound.vue:20](</D:/program files/tools/codeg-YDP/src/web/dashboard/TaskLastRound.vue:20>) 与 `:35` 使用同一个 `metricKeys`；[labels.js:279](</D:/program files/tools/codeg-YDP/src/web/dashboard/labels.js:279>) 只有三项；`task-view.js:116` 也只提供这三项。
- R2 实际输出：

```text
DETAIL_KEYS ["newCount","checked","newPages"] 2
```

两处相同循环分别用于摘要和详情。没有完整／部分、去重等字段入口，未知卡位也没有。
- 违反最高要求：**1**。这些字段另有欠账登记，不能消除 315 自身“完整详情”义务。

**M4-SR-E09：M4 双栏内部滚动没有接入 M3 的滚动记忆。**

- 对应 M3 回归：274、277；272 的第三段引用该要求。
- 原件义务：各内页离开返回时恢复独立浏览滚动位置。
- 位置：[DashboardPage.vue:108](</D:/program files/tools/codeg-YDP/src/web/dashboard/DashboardPage.vue:108>) 只存外层 `dashboard-body.scrollTop`；真实滚动发生在 `TaskGroups.vue:30` 和 `TaskDetail.vue:15`。`:25` 的 `v-if` 切页销毁任务页。
- R2 实际输出：

```text
SCROLL_MEMORY {"left":240,"right":460,"stored":0}
```

左右真实位置均未存入状态。
- 违反最高要求：**1**。272 三例确实走了任务→端口→任务，但没有验证两栏滚动恢复。

**M4-SR-E10：任务页内滚动不能驱动 S04 四页签显隐。**

- 对应 M3 回归：275。
- 原件义务：四页签依当前 S04 内页的有效滚动方向显隐。
- 位置：[DashboardPage.vue:98](</D:/program files/tools/codeg-YDP/src/web/dashboard/DashboardPage.vue:98>) 永远返回外层容器；`DashboardTabs.vue:8` 只给该容器挂监听。
- R2 使用真实 `scrollVisibility` 指令输出：

```text
TABS left false
TABS right false
TABS outer true
```

左／右内栏下滑均不隐藏页签；只有外层滚动有效。
- 违反最高要求：**1**。

**M4-SR-E11：已交付 UI 行的指定交互证据没有闭合，286 原 O1 仍然成立。**

- 对应 seq：286；并涉及 280、281、282、316、432 的 UI 验证缺段。
- 原件义务：286 要真实下滑隐藏、上滑立即显示且保留查看状态。
- 位置：[task-page.spec.js:77](</D:/program files/tools/codeg-YDP/tests/e2e/dashboard/task-page.spec.js:77>) 仅初始可见、输入搜索、选择筛选；全文件没有滚动操作或显隐断言。
- R2 实际输出：

```text
SCROLL_TEST_REFERENCES 0
```

此外，280 只比几何位置；281 只刷新未走同次切页／关闭重开；282 未跑程序重启；316 未核通栏几何；432 未核窄右栏布局。  
本项按阻断处理：这些是交付项的实际 UI 义务和本轮明确要求，现有用例未触发，不能用状态机或接口测试替代。它与本轮沙箱导致浏览器无法启动是两件事。
- 违反最高要求：**1**。

**M4-SR-E12：仍有无实际消费者的公开面。**

- 对应 P5，涉及 299—312 的事件显示面及读模型导出。
- 位置：[labels.js:221](</D:/program files/tools/codeg-YDP/src/web/dashboard/labels.js:221>) 的 `EVENT_SOURCE_LABEL`，仅被 `TaskFailureTimeline.vue:71` 导入、`:87` 放入 `data`，模板及方法均不读取。
- 可复跑：

```powershell
rg -n 'EVENT_SOURCE_LABEL' src tests
```

实际只有定义、import、`data` 中转三处；R2 输出：

```text
UNUSED_LABEL_TEMPLATE_READ false
```

`task-view.js` 的 `RECENT_WINDOW_MS`、`SOURCE_KEYS`、`isRecentCompleted`、`defaultTaskRows`、`sortHistoryRounds` 也没有跨模块消费者，只有文件内部使用；内部实现有读者，不等于其公开导出有调用方。
- 违反最高要求：**4**。

下面是 R1 的核心复跑脚本。在仓库根目录以 PowerShell here-string 传给 `node --input-type=module`，不写文件：

```javascript
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createCrawlRepository } from './src/server/crawl/repository.js';
import { createTaskView } from './src/server/crawl/task-view.js';
import { createCounters } from './src/server/crawl/counters.js';
import { createSettlement } from './src/server/crawl/settlement.js';
import { createVersions } from './src/server/platform/works/versions.js';

const db = new DatabaseSync(':memory:');
migrate(db);
const repository = createCrawlRepository(db);
const counters = createCounters({
  repository,
  settlement: createSettlement({
    repository, listVersions: createVersions(db).listByWork,
  }),
});
const now = 1700000000000;
const view = createTaskView({
  db, repository, counters, artistName: String, clock: () => now,
});
for (const id of [1, 2])
  db.prepare("INSERT INTO artist(id,status) VALUES(?,'confirmed')").run(id);

const old = repository.createRound({
  batchId: 'old', kind: 'incremental', startedAt: now - 1000,
});
const tasks = [1, 2].map(artistId => repository.createTask({
  roundId: old.id, artistId, tier: 1, scope: 'incremental', now,
}));
for (const [artistId, workId] of [[1, 11], [2, 21], [2, 22]])
  repository.recordWork({
    roundId: old.id, source: 'Y', workId, artistId,
    releaseState: 'released', now,
  });
for (const t of tasks) {
  const d = view.taskDetail(t.id);
  console.log({
    artistId: t.artist_id, cardCount: d.task.cardCount,
    Ychecked: d.sourceProgress[0].checked,
    lastRoundYchecked: d.lastRound.sources[0].checked,
  });
}
repository.appendRoundStat({
  roundId: old.id, snapshot: counters.roundSnapshot(old.id, { now }), now,
});
const newer = repository.createRound({
  batchId: 'newer', kind: 'incremental', startedAt: now,
});
const task = repository.createTask({
  roundId: newer.id, artistId: 1, tier: 1, scope: 'incremental', now,
});
console.log({
  oldRoundId: old.id, newerRoundId: newer.id,
  oldTaskHistoryIds: view.taskDetail(tasks[0].id).history.rounds.map(r => r.roundId),
});
console.log('oldSnapshotYchecked',
  view.taskDetail(task.id).history.rounds[0].snapshot.sources.Y.checked);

for (const [kind, ts] of [['failure', now - 2], ['recovery', now - 1]])
  repository.appendTaskEvent({
    taskId: task.id, ts, kind,
    detail: { source: 'Y', reason: kind, chainId: 'same-chain' },
  });
console.log('RECOVERED_ANOMALY',
  view.taskDetail(task.id).sourceProgress.map(s => [s.key, s.hasAnomaly]));
db.close();
```

R2 的复跑脚本：

```javascript
import fs from 'node:fs';
import * as state from './src/web/dashboard/task-state.js';
import * as labels from './src/web/dashboard/labels.js';
import { scrollVisibility } from './src/web/shell/scroll-visibility.js';
import { getPanelUi, setDashboardScroll } from './src/web/shell/store.js';

const bindings = {
  ...state, ...labels, scrollVisibility, getPanelUi, setDashboardScroll,
  TaskGroups: {}, TaskDetail: {}, TaskSourceProgress: {},
  TaskFailureTimeline: {}, TaskLastRound: {}, TaskHistory: {},
  DashboardTabs: {}, PortMonitorPage: {}, RuntimePage: {}, TasksPage: {},
  tokens: {}, getTaskUi: () => ({}), setTaskSelection: () => {},
  onCrawlChanged: () => {},
};
const text = n => fs.readFileSync(`src/web/dashboard/${n}.vue`, 'utf8');
function load(n) {
  const code = text(n).match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/import[\s\S]*?from\s*['"][^'"]+['"];\s*/g, '')
    .replace('export default', 'return');
  return new Function(...Object.keys(bindings), code)(...Object.values(bindings));
}

let c = load('TaskDetail');
let v = { ...c.data(), detail: { history: { confirmedEmpty: true, rounds: [] } } };
c.methods.toggleGroup.call(v, 'history');
console.log('SUP03', {
  openGroup: v.openGroup,
  titleDisabled: /\s(?:disabled|:disabled|aria-disabled)=/
    .test(text('TaskDetail').split('<script>')[0]),
});

c = load('TasksPage');
let resolve;
globalThis.fetch = () => new Promise(r => resolve = r);
v = { detail: { task: { id: 1 } }, unavailable: false };
const pending = c.methods.loadDetail.call(v, 2);
resolve({ ok: false, status: 503 });
await pending;
console.log('TASK_IDENTITY', {
  selectedTaskId: 2, renderedDetailId: v.detail.task.id,
  unavailable: v.unavailable,
});

c = load('DashboardPage');
v = {
  $refs: { body: { scrollTop: 0 } },
  left: { scrollTop: 240 }, right: { scrollTop: 460 },
};
c.methods.saveScroll.call(v, 'tasks');
console.log('SCROLL_MEMORY', {
  left: v.left.scrollTop, right: v.right.scrollTop,
  stored: getPanelUi().dashboardScroll.tasks,
});

const target = () => Object.assign(new EventTarget(), { scrollTop: 0 });
const outer = target(), left = target(), right = target(), classes = new Set();
const el = { classList: {
  add: k => classes.add(k), remove: k => classes.delete(k),
}};
let callback;
globalThis.requestAnimationFrame = f => (callback = f, 1);
globalThis.cancelAnimationFrame = () => {};
scrollVisibility.inserted(el, { value: () => outer });
for (const [name, t] of [['left', left], ['right', right], ['outer', outer]]) {
  t.scrollTop = 100;
  t.dispatchEvent(new Event('scroll'));
  if (callback) { const f = callback; callback = null; f(); }
  console.log('TABS', name, classes.has('sv-hidden'));
}
scrollVisibility.unbind(el);

console.log('GROUP_LAYOUT',
  text('TaskDetail').match(/\.td__nav\s*{([^}]+)}/)[1]
    .trim().replace(/\s+/g, ' '));
console.log('SOURCE_SCROLL',
  text('TaskSourceProgress').includes('v-scroll-visibility'),
  text('TaskSourceProgress').includes('sv-hidden'));
console.log('DETAIL_KEYS', Object.keys(labels.LAST_ROUND_METRICS),
  (text('TaskLastRound').match(/v-for="m in metricKeys"/g) || []).length);
console.log('SCROLL_TEST_REFERENCES',
  (fs.readFileSync('tests/e2e/dashboard/task-page.spec.js', 'utf8')
    .match(/scroll|sv-hidden/g) || []).length);
console.log('UNUSED_LABEL_TEMPLATE_READ',
  text('TaskFailureTimeline').split('<script>')[0].includes('EVENT_SOURCE_LABEL'));
```

3. 观察项及专项结论

**M4-SR-O01：P2／P3 返工复验通过。**

独立使用 `DatabaseSync(':memory:')`、真实迁移、repository、scheduler、counters、task-view、`orderTimeline` 执行：

```text
topLevelChainIds=["task-1-chain-1","task-1-chain-1","task-1-chain-1"]
mergedCount=1
stepKinds=["failure","failure","recovery"]
stepTimes=[1700000001000,1700000002000,1700000003000]
recoveryLast=true
cleanEventCount=0
newChain=task-1-chain-2
```

对应 `task-routes.test.js:71`、`:109` 两例亦实跑通过。`_task-payload.js:44` 的事件顶层键与生产投影一致；顶层 `chainId` 已由生产只读投影产出，不再是夹具独有字段。现有 unit／e2e 的“三步、末位恢复”断言与真实链一致。

链号计算在 `scheduler.openChain`，存储为 `detail.chainId`，`task-view` 只读提升；未发现第二套链号计算。

**M4-SR-O02：307 的展开承接确实未实现，但该行已登记欠账，本轮不重复计阻断。**

真实组件 watcher＋`orderTimeline` 输出：

```text
beforeTopIds=[1]
afterTopIds=[2]
openEvent=1
afterExpanded=[]
```

`TaskFailureTimeline.vue:112` 保留失败事件 ID；合并后顶层换为恢复事件 ID，展开丢失。`task-state.test.js:72` 测的是来源开合，不能证明 307。311／312 真正相关的是 `:95` 时间线用例；旧来源用例锚点仍不能充当其证据。

**M4-SR-O03：SUP-07／12 有独立断言，但没有真实历史分页路径。**

四个独立 integration 用例已通过：

- SUP-07：`sup-07-paging-no-side-effect.test.js:41`
- SUP-12：`:61`
- SUP-14：`:84`
- SUP-15：`:106`

其中 SUP-07 实际重复 GET 同一任务；e2e 实际任务 1↔3。SUP-12 e2e 只反复开合主组。它们证明对应 GET 和这些浏览动作无写副作用，不能证明尚未出现的历史 1↔N 页路径。分页相关欠账仍需保留。

REQ-D019-1…4 在 `SCHEDULE.md:263` 分别归属 B05/B06、B03、B03、B05/B06，本轮没有 M4 新增交付段，不据此要求 M4 重做。

**M4-SR-O04：P7 三例路径真实，覆盖范围有限。**

`task-page.spec.js:241／:260／:278` 都确实切到端口页再回任务页，分别验证：

- 选择、搜索和筛选恢复；
- 返回时重取新数据；
- 返回时 404 如实提示。

它们不证明两栏滚动或展开状态恢复。

**M4-SR-O05：277／1092 的旧描述仍与代码事实不符。**

`fill.json:760`、`:2367` 仍称“任务页本体未建”；当前 `TasksPage.vue` 已存在并接线。本轮只报告代码侧事实，不审核判定措辞，不计阻断。

**M4-SR-O06：只读与单一事实检查通过。**

三个 GET 各调用 10 次，真实内存库 SQLite 输出：

```text
{"GETCalls":30,"before":17,"end":17,"delta":0,"prefs":0}
```

`ui_pref` 产品 SQL 写者只有 `ui-prefs.js:12`，路由写入口只有 `task-routes.js:53` 的 PUT。分栏持久事实只存 `ui_pref`；组件 `ratio` 为渲染状态，store 没有比例副本。

`crawlRevision` 只有 `store.js:156` 自增，生产调用为 `web/main.js:49` 的单条 `crawl-changed` 订阅。未发现第二套触发器。M3 的 223 展开上限、218 订阅链未发现独立回归；276 普通重开归位端口的接线仍在。

**M4-SR-O07：迁移与体积。**

001—010 与当前 HEAD 逐字一致。011—013 未跟踪，HEAD 无可比条目；其尺寸与既存 M2／M3 报告一致，不能据此声称历史哈希已证明不变。014 独立编号且只创建 `ui_pref`，未见修缮旧迁移。

`main.js` 为 19596 B、357 行，最长行 129 字符，超过 150 字符行数为 0；未见压行绕限迹象。全 `src/tests` 超限数为 0。

**M4-SR-O08：P5 逐名引用统计。**

计数格式为 **src JS／tests JS／Vue script** 的绑定读取点，排除声明、import 声明、注释和字符串。`data` 中转也属于语法读取，故还必须检查最终消费者；`EVENT_SOURCE_LABEL` 的最终消费者为 0，见 E12。

`labels.js`，96 项：

```text
TABS 0/0/1                         PORT_STATUS 0/0/2
NODE_STATE 0/0/2                   PIXIV_STATE 0/0/2
NODE_UNKNOWN 0/0/1                 nodeLastKnown 0/0/1
joinDualState 0/0/1                SWITCH_STAGE 0/0/2
switchOkText 0/0/1                 switchFailedText 0/0/1
RECOVERED_429 0/0/1                SWITCH_RESULT_429 0/0/1
FREQUENCY_ABNORMAL 0/0/1            FREQUENCY_RECOVERED 0/0/1
ZERO_REQUEST 0/0/1                 NO_SAMPLE 0/0/3
STALE 0/0/1                        LAST_UPDATE 0/0/1
WINDOW_NOTE 0/0/1                  RUN_NOTE 0/0/2
INFLIGHT_NOTE 0/0/1                QUEUED_NOTE 0/0/1
SECTION_NETWORK 0/0/1              SECTION_REQUESTS 0/0/1
SECTION_ERRORS 0/0/1               ENTRY_NOTE 0/0/2
EXIT_NOTE 0/0/2                    ISOLATION_STATE 0/0/2
OTHER_GROUP 0/0/1                  OTHER_EMPTY 0/0/1
RUNTIME_REQUESTS 0/0/1             RUNTIME_REQUESTS_NOTE 0/0/1
RUNTIME_SCHEDULING 0/0/1           RUNTIME_CACHE_COVER 0/0/1
RUNTIME_CACHE_RESPONSE 0/0/1       CACHE_UNKNOWN 0/0/1
CACHE_RESPONSE_ENTRIES 0/0/1       CACHE_RESPONSE_UNREADABLE 0/0/1
RUNTIME_TASK_STATE 0/0/1           ERROR_SUMMARY_NOTE 0/0/1
cooldownRemainingText 0/0/1        WINDOW_STAT 0/0/3
EVENT_TIME 0/0/1                   EVENT_FILTER 0/0/1
EVENT_FILTER_ALL 0/0/1             EVENT_EMPTY 0/0/1
EVENT_KIND_REQUEST 0/0/1           EVENT_KIND_EXIT_CHECK 0/0/1
OUTCOME_STATE 0/0/1                exitConflictText 0/0/1
formatTime 0/0/4                   TASK_TERMS 0/0/1
TASK_SHORT_NOTE 0/0/1              TECH_TERM_NOTE 0/0/1
TASK_STATUS 0/0/5                  TASK_RECENT 0/0/1
TASK_UNKNOWN 0/0/9                 TASK_NOT_PROVIDED 0/0/1
TASK_PAGES 0/0/1                   TASK_CARDS 0/0/1
MAIN_GROUP_TITLES 0/0/2            SOURCE_LABELS 0/0/5
SOURCE_ID_LABEL 0/0/2              SOURCE_STATE_UNKNOWN 0/0/2
SOURCE_ANOMALY 0/0/1               EVENT_KIND_LABELS 0/0/2
EVENT_DETAIL_EMPTY 0/0/3           EVENT_TIME_LABEL 0/0/1
EVENT_SOURCE_LABEL 0/0/1*          KPI_LABELS 0/2/1
SUMMARY_ROW_LABELS 0/0/1           HISTORY_TITLE_WITH_EMPTY 0/0/1
HISTORY_NO_FAKE 0/0/1              ROUND_DETAIL_OPEN 0/0/1
ROUND_DETAIL_CLOSE 0/0/1           TASK_SEARCH_PLACEHOLDER 0/0/1
TASK_FILTER_DEFAULT 0/0/1          TASK_FILTER_ALL 0/0/1
SPLIT_HANDLE_LABEL 0/0/1           NARROW_BACK 0/0/1
TASK_DETAIL_UNAVAILABLE 0/0/1      TASK_PICK_HINT 0/0/1
CRAWL_DOWNLOAD_NOTE 0/0/1          TASK_LIST_EMPTY 0/0/1
TASK_FILTER_LABEL 0/0/1            TASK_ID_LABEL 0/0/1
ROUND_ID_LABEL 0/0/2               SOURCE_FIELDS 0/0/2
SOURCE_UID_STATES 0/0/1            LAST_ROUND_METRICS 0/0/2
EVENT_STEP_LABEL 0/0/1             SOURCE_SECTION_LABEL 0/0/1
TASK_TERM_LEGEND 0/0/1             TASK_SHORT_NOTE_LEGEND 0/0/1
SUMMARY_BOOL 0/0/2                 ROUND_SUMMARY_TITLE 0/0/2
```

`task-state.js`，23 项：

```text
MAIN_GROUPS 1/1/1                  SOURCE_PRIORITY 1/1/1
DEFAULT_SPLIT_RATIO 2/1/1          clampRatio 0/5/2
isNarrow 0/4/1                    filterTasks 0/6/1
toggleMainGroup 0/4/1              mainGroupAfterTaskSwitch 0/3/1
firstAnomalySource 3/3/0           initialSourceOpen 0/2/1
toggleSource 0/4/1                 sourceAfterTaskSwitch 0/4/1
sourceAfterNewAnomaly 0/4/1        orderTimeline 0/2/1
toggleEvent 0/3/1                  eventAfterNewEvent 0/1/1
eventAfterTaskSwitch 0/1/2         toggleLastRoundSource 0/3/1
lastRoundSourceAfterTaskSwitch 0/2/1
toggleHistoryRound 0/3/1           historyAfterTaskSwitch 0/1/1
historyAfterPageChange 0/1/1       kpiDisplay 0/2/1
```

其余 9 项；标 `L` 的 src 引用全部在定义文件内部：

```text
ui-prefs.createUiPrefs          1/3/0
task-view.RECENT_WINDOW_MS      3/0/0 L
task-view.SOURCE_KEYS           2/0/0 L
task-view.isRecentCompleted     2/0/0 L
task-view.defaultTaskRows       1/0/0 L
task-view.sortHistoryRounds     1/0/0 L
task-view.createTaskView        1/1/0
task-routes.createTaskRoutes    1/1/0
task-routes.createTaskServices  1/1/0
```

4. 86 条 seq 逐条核销

表内缩写：

- `P`＝`tests/e2e/dashboard/task-page.spec.js`
- `U`＝`tests/unit/web/task-state.test.js`
- `I`＝`tests/integration/crawl/task-routes.test.js`
- Vue 文件均在 `src/web/dashboard/`
- “UI待跑”表示已有对应断言，但本轮浏览器未执行；不能据此判整行已验收。
- 已登记欠账不自动计为本轮新阻断；表中仍按实际承载回答。

| seq | 义务段 | 证据是否成立 | 依据 |
|---:|---|---|---|
| 131 | 默认关注任务＋最近完成，其余可查 | 接口成立；UI待跑 | task-view.js:19；I:13；P:77 |
| 132 | 任务基础字段及精准身份 | 部分；身份失败路径不成立 | TaskGroups.vue:47；I:13；E01 |
| 133 | 完整失败恢复、期限及详细信息 | 部分，未整行核销 | task-view.js:79；I:132；期限义务无完整证据 |
| 135 | Y 状态、游标、固定边界 | 部分；未知字段有承载 | TaskSourceProgress.vue:26；task-view.js:101 |
| 136 | 单画师 Y 检查／保留独立统计 | 否；范围串画师 | task-view.js:97；R1；E02 |
| 137 | P 候选位置／总数／遍历状态 | 部分；当前固定未知 | task-view.js:103；TaskSourceProgress.vue:26 |
| 138 | P 有效详情与合格作品独立计数 | 否；未见完整独立承载 | task-view.js:97；labels.js:264 |
| 139 | P 聚合状态、原因、证据、时间 | 部分；生产固定未知 | task-view.js:106；TaskSourceProgress.vue:26 |
| 140 | P 异常真实影响、Y 独立状态 | 否；无完整影响说明载体 | task-view.js:97；已列欠账 |
| 141 | 逐 UID 可信访问状态 | 部分；仅空列表未知路径 | TaskSourceProgress.vue:32；I:166 |
| 142 | 不增逐 UID 候选计数 | 负向结构成立；UI待跑 | TaskSourceProgress.vue:32；I:173 |
| 201 | 新增 PID 与图片页分开 | 部分；仅通用三字段 | TaskLastRound.vue:20；E08 |
| 202 | 完整／部分新增 PID 分列 | 否；来源详情无此字段 | labels.js:279；E08 |
| 203 | PID 基本详情与逐页完整度分开 | 否；无对应详情载体 | TaskLastRound.vue:35；已列欠账 |
| 204 | 新增／重复／待确认页直接分列 | 否；未见三项承载 | task-view.js:116；已列欠账 |
| 206 | 完整、部分、合计、新图片四项 | 否；缺来源四项 | TaskLastRound.vue:35；E08 |
| 208 | 抓取统计与文件下载分离 | 域结构成立；UI待跑 | counters.js；TaskGroups.vue:59；P:77 |
| 209 | 已确认 N 张／总数未知 | 否；无 PID 逐页呈现 | TaskLastRound.vue:35；已列欠账 |
| 211 | 突出 PID 合计／图片，保留次级指标 | 部分；次级指标缺失 | TaskLastRound.vue:20；E08 |
| 244 | 对应画师任务内真实历史 | 否；历史范围及快照串用 | task-view.js:143；E02、E03 |
| 249 | 最近摘要＋更早历史、20轮分页 | 否；范围错误且无分页路径 | task-view.js:143；TaskHistory.vue:20 |
| 250 | 默认端口、内部页面分离 | 结构成立；UI待跑 | DashboardPage.vue:14；P:17 |
| 260 | 连续24小时真实完成、旧任务可查 | 接口成立；UI待跑 | I:13、:57；P:77 |
| 261 | 六类用户短标签与真实语义 | 部分；词汇有，场景映射不足 | labels.js:171；TaskDetail.vue:124 |
| 262 | 可信来源阶段、进度及等待量 | 否；统计串画师，其他多为未知 | task-view.js:97；E02 |
| 264 | 简短必要说明、完整定义按需查 | 部分；无完整按需入口证据 | TaskDetail.vue:62；labels.js:179 |
| 267 | 任务与整体成果分开，个人历史留任务 | M4结构有；跨面未闭合 | DashboardPage.vue:25；TaskDetail.vue:54 |
| 272 | 返回恢复选择筛选、重取、不可用提示 | 部分；404有，失败旧身份有缺陷 | P:241、:260、:278；E01、E09 |
| 278 | 左任务列表、右精准任务详情 | 否；读取失败显示旧详情 | TasksPage.vue:17；E01 |
| 279 | 默认35/65、可拖分隔线 | 状态机成立；UI待跑 | U:31；P:24 |
| 280 | 左右独立滚动 | 代码有；实滚互不带动证据缺 | TaskGroups.vue:178；TaskDetail.vue:172；E11 |
| 281 | 同次切页／关S04重开保留比例 | 读写有；指定UI路径未证 | TasksPage.vue:176；P:24；E11 |
| 282 | 刷新／程序重启保留比例 | 存储读写成立；重启未证 | ui-prefs.js:4；I:214；E11 |
| 283 | 窄屏列表→详情→返回 | 结构与断言有；UI待跑 | TasksPage.vue:38；P:61 |
| 284 | 按真实内容自适应限宽 | 否；固定比例限值未证内容适配 | task-state.js:13；U:31；已列欠账 |
| 285 | 两栏尽量占可用高度 | CSS有；高度适配未证 | TasksPage.vue:224；已列欠账 |
| 286 | 左栏下滑隐、上滑显且保状态 | 否；指定UI证据未补 | TaskGroups.vue:9；P:77；E11 |
| 287 | 纵向主组、单开、标题显隐 | 否；实现为横排导航 | TaskDetail.vue:24、:181；E05 |
| 288 | 跨任务继承主组并换真实数据 | 部分；组别有，旧详情可残留 | P:120；U:55；E01 |
| 289 | 首次／全收起后不自动开组 | 状态机成立；UI待跑 | TaskDetail.vue:130；U:55；P:108 |
| 290 | 来源纵排、可信异常优先、标题显隐 | 否；显隐缺失且恢复仍异常 | TaskSourceProgress.vue:12；E06、E07 |
| 291 | 无可信异常默认全收 | 函数成立；UI场景未证 | U:61；TaskSourceProgress.vue:79 |
| 292 | 来源次级最多单开 | 函数成立；UI待跑 | U:72；P:142 |
| 293 | 再点当前来源收起至零 | 函数成立；UI待跑 | U:72；P:145 |
| 294 | 新异常不抢占正在查看来源 | 部分；动态UI未证 | U:79；TaskSourceProgress.vue:90 |
| 295 | 全收起时新可信异常才自动开 | 未整行成立 | task-state.js:84；来源重取未区分新旧异常 |
| 296 | 自动展开不跳右栏滚动 | 未证 | TaskSourceProgress.vue:88；无实滚断言 |
| 297 | 切任务异常优先，否则继承来源 | 函数成立；UI未证 | U:87；TaskSourceProgress.vue:85 |
| 298 | 无异常且旧来源不存在则全收 | 函数成立；UI未证 | U:91；task-state.js:74 |
| 299 | 跨来源真实事件倒序 | 域排序成立；UI待跑 | U:95；I:71；P:149 |
| 300 | 事件下原位展开、同条收起 | 函数成立；UI同条再点未完整证 | U:115；TaskFailureTimeline.vue:118 |
| 301 | 顶层事件详情最多一条 | 代码／函数成立；UI待跑 | U:115；P:174 |
| 302 | 首开失败组事件全收 | 代码有；首开UI断言不足 | TaskFailureTimeline.vue:101；U:115 |
| 303 | 切任务保失败组、内部事件全收 | 函数有；真实切任务UI未证 | TaskFailureTimeline.vue:106；U:120 |
| 304 | 新事件不抢占旧事件阅读 | 函数成立；动态UI未证 | TaskFailureTimeline.vue:111；U:119 |
| 305 | 新事件插入不补偿／锚定滚动 | 未证浏览器实际行为 | TaskFailureTimeline.vue:111；已列欠账 |
| 306 | 同链失败合并入恢复并保留证据 | 真生产域链成立；UI待跑 | I:71、:109；U:95；P:149 |
| 307 | 合并后承接原失败展开状态 | 否；已列欠账 | TaskFailureTimeline.vue:112；O02 |
| 308 | 内部真实时间正序、含末位恢复 | 真生产域链成立；UI待跑 | I:71；U:110；P:162 |
| 309 | 步骤摘要＋按需原始细节 | 结构／域证据有；UI待跑 | TaskFailureTimeline.vue:46；P:169 |
| 310 | 同恢复事件内部最多开一步详情 | 代码有；UI待跑 | TaskFailureTimeline.vue:121；P:169 |
| 311 | 按真实恢复确认时间外层倒序 | 域排序成立；UI待跑 | U:95；task-state.js:124；旧来源用例无关 |
| 312 | 合并摘要显示首次失败／确认恢复时间 | 域值成立；UI双值未证 | U:108；TaskFailureTimeline.vue:29 |
| 313 | 来源专属ID在前、可信整轮汇总在后 | 否；统计串画师、详情缺字段 | task-view.js:116；E02、E08 |
| 314 | 按真实容器宽度横排／纵排 | 未证；当前为视口 media | TaskLastRound.vue:176；已列欠账 |
| 315 | 简要来源卡＋完整来源详情 | 否；详情重复摘要 | TaskLastRound.vue:35；E08 |
| 316 | 全部来源卡下方通栏详情、再汇总 | DOM顺序有；完整性及几何未闭合 | TaskLastRound.vue:33；E08、E11 |
| 317 | 通栏详情最多一组、点新替旧 | 函数成立；UI待跑 | TaskLastRound.vue:95；P:185 |
| 318 | 同来源再点收起至零 | 函数成立；已有UI断言待跑 | U:123；P:189 |
| 319 | 切任务继承同来源并刷新、不存在全收 | 函数成立；UI未证 | U:123；TaskLastRound.vue:85 |
| 321 | 三重点卡在上、其余完整纵列在下 | 布局有；数据范围不成立 | TaskRoundSummary.vue:6；E02 |
| 322 | 未知保留三卡、不填0 | 函数成立；UI待跑 | U:142；P:194 |
| 323 | 固定名称顺序单位、精确画师轮次 | 名称有；统计范围不成立 | labels.js:224；E02 |
| 324 | 右栏窄时三卡各占一行 | 未证容器适配 | TaskRoundSummary.vue:123；已列欠账 |
| 325 | 其余全部合法指标统一纵列 | 纵列有；完整性／范围未闭合 | TaskRoundSummary.vue:20；task-view.js:131 |
| 326 | 真实旧轮倒序且不重复最近轮 | 否；更晚轮进入旧历史 | task-view.js:143；R1；E03 |
| 327 | 默认轮摘要、原位完整详情 | 开合有；完整历史证据未闭合 | TaskHistory.vue:27、:40；E02、E03 |
| 328 | 多个真实旧轮可并开 | 函数成立；UI待跑 | U:131；P:218 |
| 329 | 再点只收该轮、其他不变 | 函数成立；UI待跑 | U:131；P:221 |
| 330 | 旧轮按真实来源分区、完整成果与汇总 | 部分；画师快照串用，完整字段不足 | TaskHistory.vue:125；E02 |
| 432 | 固定三KPI连续分隔、窄栏纵排 | 宽屏CSS有；统计范围错、窄栏未证 | TaskRoundSummary.vue:81、:123；E02、E11 |
| 433 | 三来源卡连续分隔及完整交互 | 部分；详情缺字段、窄容器未证 | TaskLastRound.vue:112；E08 |
| 1015 | 跟随 G138 默认任务范围 | 接口半区成立；UI待跑 | I:13；P:77；关联131 |
| 1016 | 跟随 G139 任务行基础信息 | 部分；身份错误路径未闭合 | TaskGroups.vue:47；E01 |
| 1017 | 跟随 G140 完整失败恢复记录 | 部分，未整行核销 | I:132；关联133 |
| 1018 | 跟随 G141 完整运行监控信息 | 本候选无独立完整证据 | UI_CHOICES_EFFECTIVE.json 对应记录；已列欠账 |

5. 五项逐条表态

1. **功能完整：不通过。** 已交付义务存在真实数据范围错误、任务身份残留、UI 缺段及运行证据缺口；见 E01—E11。既有欠账没有被当作额外收口条件。
2. **模块化：未发现独立阻断。** 领域可脱离 UI 运行，定向测试通过；全 `src/tests` 超 20000 B 数为 0，未见压缩绕限。
3. **禁止补丁套补丁：未发现独立阻断。** 本次恢复链关联在 scheduler 单点计算，存储与只读投影职责分开，未见第二套链计算或兼容旁路。
4. **禁止给不存在的东西加判定、校验：不通过。** `EVENT_SOURCE_LABEL` 只有中转无最终消费者，另有仅内部使用却公开导出的读模型符号；见 E12。
5. **良好的修改空间：未发现另一个独立阻断。** 比例持久事实、`crawlRevision` 触发器及恢复链计算各有单一位置；这不抵消第 1、4 项失败。