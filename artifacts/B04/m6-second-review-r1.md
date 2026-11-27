# B04 M6 施工二审 r1（codex gpt-6.1-sol / ultra，只读新会话）

> 来源：主控从 D:/tmp/b04m6sr1.last 逐字转写（codex 只读沙箱无仓库写权限，自述无法落盘）。
> 判决：SECOND_REVIEW: FAIL/6（SR-B01…B06），主控已独立复现 B01/B05/B06 反例，判六条全部成立。

本轮发现 **6 条阻断**。B01、B02 未完全关闭；B03、B04 的整改成立。全程未写仓库，以下结果供主控转写。

候选开、结束两次复算一致，未触发 `SR-C01`：

```text
FILES=354 BYTES=23497
MANIFEST=f73bd75a4ebeceb8fd8b7ea411bd051674ecc4fe68d38862d6f12abcce8d3d0e
```

**SR-B01 — seq 307：新展开键破坏了“同一时刻最多展开一条”，B01 未彻底关闭。**

`src/web/dashboard/task-state.js:115-119` 在恢复之前保留同链的多条失败；`:142-143` 却给这些条目相同的键。`src/web/dashboard/TaskFailureTimeline.vue:18/:34` 因而同时展开它们。

这是合法生产输入：`src/server/crawl/scheduler.js:94-105` 明确让连续重试失败复用开放故障链。原件 `G_CURRENT_EFFECTIVE_CLEAN.json:2296`、义务表 `307-09` 要求保留单开限制。

只读反例：

```powershell
node --input-type=module -e "import{orderTimeline,timelineKey,toggleEvent}from'./src/web/dashboard/task-state.js';const rows=orderTimeline([{id:3,ts:1000,kind:'failure',chainId:'c9'},{id:4,ts:2000,kind:'failure',chainId:'c9'}]);let open=toggleEvent(null,timelineKey(rows.find(e=>e.id===3)));console.log(JSON.stringify({clicked:3,expanded:rows.filter(e=>timelineKey(e)===open).map(e=>e.id)}));open=toggleEvent(open,timelineKey(rows.find(e=>e.id===4)));console.log(JSON.stringify({clickedNext:4,openAfter:open,expanded:rows.filter(e=>timelineKey(e)===open).map(e=>e.id)}));"
```

实际输出：

```text
{"clicked":3,"expanded":[4,3]}
{"clickedNext":4,"openAfter":null,"expanded":[]}
```

现有整改单测和 e2e 确实断了“先展开失败→恢复合并→仍展开”，合并 `id` 也未被改写；但只用了单条未恢复失败，漏掉上述状态。

**SR-B02 — seq 261：词表互异没有证明真实错误场景不串位，B02 未关闭。**

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1688` 要区分：

- 真实封面获取失败；
- 写盘／保存失败；
- 原图下载失败；
- 抓取／收录失败。

`tests/e2e/dashboard/task-notes.spec.js:30/:33-35` 实际比较的是 `timeout/rateLimited/cacheHit/coverDownloadFailed`，没有测试后三种失败场景。

命令：

```text
rg -n 'TASK_TERMS|coverDownloadFailed' src tests/e2e/dashboard/task-notes.spec.js
```

生产消费输出的关键部分：

```text
src\web\dashboard\TaskDetail.vue:97:  ...TASK_TERMS...
src\web\dashboard\TaskDetail.vue:132:      return Object.values(TASK_TERMS).join(' · ');
```

`TaskDetail.vue:71-76` 无条件显示术语表，没有按真实错误种类选择标签。因此 `261-09/10` 不能判 `in`。一审 `m6-first-review-r2.md:153` 已承认缺少映射，却将明确义务降成观察项。

共享 `labels.js` 常量本身合理；阻断原因是**测试场景与义务不对应**。

**SR-B03 — 历史分页不存在，SUP-07／12／15 及 seq 244／249 被误判覆盖。**

原件 `09_需求补全与用户裁决/R275-GRILL-D005_用户裁决.json:10-11` 要求历史每页最多 20 轮、可见页码和直达，禁止全部长历史一次列出。

实际：

- `src/web/dashboard/TaskHistory.vue:10` 直接遍历全部 `history.rounds`，模板无分页控件。
- `:112-115` 只有任务 ID watcher，没有历史页状态。
- `src/server/crawl/task-view.js:169-178/:218-220` 查询并返回全部旧轮次。

只读内存库反例：

```powershell
@'
import { createTaskFixture, NOW } from './tests/integration/crawl/_task-fixture.js';
const clean=[];
const f=createTaskFixture({after(fn){clean.push(fn)}});
f.addArtist(1,'A');
for(let i=0;i<45;i++){
  const r=f.addRound({batchId:'h'+i,startedAt:NOW-100000+i*1000});
  f.addTask({roundId:r.id,artistId:1,status:'done'});
}
const r=f.addRound({batchId:'current',startedAt:NOW});
const t=f.addTask({roundId:r.id,artistId:1});
const h=f.view.taskDetail(t.id).history;
console.log(JSON.stringify({historyRounds:h.rounds.length,historyKeys:Object.keys(h)}));
for(const fn of clean)fn();
'@ | node --input-type=module
```

实际输出：

```text
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"]}
```

所谓分页测试实际执行的是：

- `task-sup.spec.js:55-59`：任务 1↔3 切换。
- `:82-88`：反复开合主分组。
- `:130-135`：切换分组和任务。
- `sup-07-paging-no-side-effect.test.js:25-38`：重复 GET 同一任务，没有历史页参数。

因此 `m6-obligation-verdict-r1.md:180/:190` 的 `244-07/249-05` 误判 `in`；`m6-sweep.md:42/:44` 的整行已实现不成立。该缺口属于本批历史浏览面，不能以 engine 未装配归给 B05/B06。

**SR-B04 — SUP-08：返回原画师分页会强制跳顶。**

`ledger/DECISION_LEDGER.md:100` 明确“返回不强制定位到顶部”。但 `src/web/dashboard/ResultsPage.vue:335-343` 每次分页都执行：

```js
if (el != null) el.scrollTop = 0;
```

从 Vue 源码提取真实方法的只读反例：

```powershell
@'
const fs=require('fs');
const s=fs.readFileSync('src/web/dashboard/ResultsPage.vue','utf8');
const a=s.indexOf('    goPage(page) {');
const b=s.indexOf('\n    },',a);
const fn=Function('page',s.slice(a+'    goPage(page) {'.length,b));
const scroller={scrollTop:260};
const ctx={ui:{page:1,expanded:[1,2]},otherExpanded:{},load(){},$refs:{scroller}};
fn.call(ctx,2);
scroller.scrollTop=180;
fn.call(ctx,1);
console.log(JSON.stringify({returnedPage:ctx.ui.page,returnedScrollTop:scroller.scrollTop}));
'@ | node
```

实际输出：

```text
{"returnedPage":1,"returnedScrollTop":0}
```

`results-artist-groups.spec.js:138-154` 只断收起。closeout 引用的 `results-session.spec.js:73` 测试切换 S04 内页签，触发条件不同，不能补证画师分页返回。

**SR-B05 — E 表将本批欠账统一改成待依赖，至少 199／622／1033 不成立。**

`ledger/BATCH_PLAN.md:210/:219` 要求本批已有可运行交付；没有生产调用链时，不能仅因后批可能承接就写待依赖。

独立命令：

```text
rg -n 'validDetail' src tests
```

实际输出：无命中，`exit=1`。

`artifacts/B04/fill.json:143-148` 明确 seq 199 没有事实载体、纯函数或用例。`m6-sweep.md:29` 也承认“本批无该口径可运行证据”，却改为待依赖。其六条 `out` 应保持本批欠账，并登记去向。

另外：

- `construction-plan.md:720` 明确 seq 622 两项义务均由本批交付，**不进待依赖**；sweep `:81/:123` 仍将未做的失败状态 UI 转给 B05/B06。
- 方案 `:721` 明确 seq 1033 在执行本体及生产链缺位时只能未实现；sweep `:101` 反向改判。
- sweep `:84/:125` 将 seq 625 尚未交付的右键入口及确认 UI 从 `@M4` 转给 B05/B06，也没有具体目标 seq 支持。

扫描实际输出：

```text
rg -n 'createEngine\(|createGates\(|routeDiscovery\(' src

src/server/crawl/engine.js:8:export function createEngine({
src/server/crawl/gates.js:9:export function createGates({ repository, clock }) {
src/server/crawl/gates.js:63:    routeDiscovery({ artistId }) {
```

engine 未生产装配属实，但不能据此把所有本批未交付义务都转换为待依赖。E 表的 `34/54/0` 计数可以复算，分类不能通过。**这不要求欠账清零，而是要求如实分类。**

**SR-B06 — seq 243：汇总未注明任务范围、统计口径和来源，邻号证据不足。**

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1556`、义务 `243-05` 明确要求上述说明；后发 G355 仍保留该要求。

`src/server/crawl/results.js:120-126` 只下发 KPI 与核实时间；`ResultsPage.vue:18` 只传这两项；`BatchKpiCards.vue:13-18`、`KpiCard.vue:10-11` 也只显示指标、数字、单位及时间。

命令：

```powershell
node --input-type=module -e "import{createResults}from'./src/server/crawl/results.js';const v=createResults({repository:{latestBatchId:()=> 'batch-real',listParticipation:()=>[],latestStatTakenAt:()=>null},counters:{batchMetrics:()=>({kpis:{newPages:4,completeWorks:1,partialWorks:0}})},artistName:()=>'',artistOrder:()=>[],artistFacts:()=>({}),sourceOptions:()=>[]});console.log(JSON.stringify(v.list().overview));"
```

实际输出：

```json
{"kpis":[{"key":"newPages","value":4},{"key":"completeWorks","value":1},{"key":"partialWorks","value":0}],"verifiedAt":null}
```

`m6-obligation-verdict-r1.md:168` 引用的统计单测和布局 e2e 均未断这些说明，不能将 `243-05` 判 `in`。

其余必判结果如下：

| 对象 | 独立核查结果 |
|---|---|
| 852 行义务表 | `790 + 62`，唯一项号 852；一审原计数 `651/185/8/8` 可复算，但存在上述漏判 |
| 四条整改 | B01、B02 未完全关闭；B03 的四提示／六词逐条渲染断言成立；B04 使用比例阈值、实际值诊断，新增用例无固定等待 |
| R1—R6 | 有相关断言；R2/R3 分别实际执行启动查新、补扫；R6 双登记共用证据符合方案；R5 未新增第二套产品判定 |
| SUP 十项 | 03/04/05/09/10/14 有相关独立断言；07/12/15 缺历史分页触发；08 存在跳顶反例 |
| 五条登记 | 253 保持 `OPEN_DEFERRED`，禁止完成词命中 0；256/257/265/266 登记主体成立，未发现本单完整 HTML／截图／模拟交付 |
| 模块化 | 代码扩展名超限 `count=0`；六件整改文件均 ≤20000 B；notes 按标签说明功能边界独立合理 |
| 单一实现与消费者 | `timelineKey` 唯一定义、组件四处消费；无链事件分支可达；未发现新增第二套合并实现 |
| 单一表示 | 共享 labels 常量合理；五 seq 的两处文档索引未形成第二套产品实现 |

54 行待依赖已抽查 **135、197、198、207、210、248、622、623、625、635**。读面与 UI 半区、engine 写面缺口均有实际落点；其中 622/625 分类问题见 SR-B05，623 的跨批归属也缺具体目标 seq，635 则有 B06 的 747—749 明确承接依据。

34 行已实现已抽查 **133、243、250、261、277、307、1092、1017**。133 与 1017 的跟随证据相关；250 的默认页和隔离挂载成立；243/261/307 存在上述阻断；1092 的 R1 单条只证明入口及页签，集中内容还须结合任务页证据，不能仅按用例名称认可全部义务。

**SR-O01 — 首跑两例失败须保留证据侧注，不另计本轮阻断。**

`artifacts/B04/evidence/m6-fix-r1-gate.txt:7` 起已披露：

```text
首跑：tests 874 / pass 871 / fail 2 / skipped 1
单跑 port-observer：4 / 4 / 0
复跑全量：874 / 873 / 0 / 1
```

一审另有独立全量 `873 pass / 0 fail`。可接受复跑 gate；目前只能称“首跑不稳定”，尚不能从 `ip:null` 单独证明并发抖动根因。

**SR-O02 — 未改旧断言的证据存在限制。**

`git status --porcelain src tests` 实际为 94 行，dashboard 目录及相关测试未跟踪，因此空 `git diff` 不能证明只追加了断言。mtime 核查显示整改窗口仅两件 src、四件测试；`fill.json/rule-table.md` 时间为本地 17:34，早于整改，ledger 未出现状态改动。未发现本轮写账，但不能将工作树已有 `M` 标记误当成本轮修改。

本轮自跑 gate：

```text
node --test
tests 874 / pass 440 / fail 433 / skipped 1
EPERM_COUNT=433
Error: EPERM: operation not permitted, mkdtemp ...
```

**本轮自跑不构成测试结论**，未据此判产品失败；主控和一审全量实跑证据按用户允许口径采纳。

其余独立自跑：

```text
verify-batch-plan       PASS V1–V7
verify-schedule         PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table B04  PASS BATCH-TABLE B04（227 / 84 / 4）
verify-readers          PASS ZERO-READER keys=823
代码体积               count=0
R2/R3/R6 + R4 定向      tests 2 / pass 2 / fail 0
task-state + R4 定向    tests 17 / pass 17 / fail 0
需求包核查             PASS_PACKAGE_CHECKS_ONLY
```

SECOND_REVIEW: FAIL/6
