> 本文件为二审 r4（codex gpt-6.1-sol / ultra，sandbox_mode=read-only）的输出原文转写；沙箱禁止落盘，主控按只增不改原则原样转录，未改一字。

系统只读限制禁止落盘。以下为 `artifacts/B04/m3m4-second-review-r4.md` 的报告正文；未修改仓库文件，未派 agent。

# B04 · M3+M4 整改 r9——施工二审 r4

## ① 候选身份与 gate

审前、审后均实际执行 `node D:/tmp/srfixhash3.cjs`：

| 时点 | 实际输出 |
|---|---|
| 审前 | `TOTAL_BYTES=644347 FILES=83 MISSING=0` |
| 审后 | `TOTAL_BYTES=644347 FILES=83 MISSING=0` |

收尾连续两份完整清单逐文件比较：`PER_FILE_DIFF_COUNT=0`。

`git status --short -- src tests` 为 **63 行**，输出 MD5 为：

```text
a8a370b17eff8934aff05632f76be751
```

与一审 r8 登记值一致。

主清单未包含新增的 `page-facts-pending.test.js`，本席另核：

```text
4583 B
SHA256=e58e8ccf12284b0944799b590a01832bd283461b8dd64fc2de87d2587bee5f60
```

### Gate 实际结果

| 检查 | 本席结果 |
|---|---|
| `node --test` | `tests 825 / pass 391 / fail 433 / skipped 1`；433 个错误条目全部为临时目录 `mkdtemp EPERM`，未计产品缺陷 |
| 三个相关测试文件，见下方命令 | **23 passed / 0 failed** |
| 本席新增的两个 stdin 内存库反例 | **2 tests / 0 passed / 2 failed**，均为产品行为断言失败 |
| Playwright 全量 | 本席未重跑，按本轮补充口径列未核 |
| 体积检查 | `SIZE_GT_20000_COUNT=0` |
| `verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `verify-schedule.mjs` | `PASS SCHEDULE`，55 项／1120 条／后发 19，exit 0 |
| `verify-readers.mjs` | `PASS ZERO-READER keys=798`，exit 0 |
| `verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，exit 0 |
| 原导出器重生成比较 | 内存接收输出，未写文件；与现有表逐字节相同 |

相关测试实际执行：

```powershell
node --test tests/integration/crawl/page-facts-pending.test.js tests/integration/crawl/task-routes-round.test.js tests/unit/crawl/counters.test.js
```

```text
tests 23
pass 23
fail 0
skipped 0
```

导出器执行结果：

```text
mode=original_exporter_memory_sink_no_disk_write
bytes=868066
actualSHA256=5f3cb2916e31fdbe37b63c4315eb24f9c06e0abdb29d0acb1ff977bec331545c
generatedSHA256=5f3cb2916e31fdbe37b63c4315eb24f9c06e0abdb29d0acb1ff977bec331545c
identical=true
```

全量 gate 的交叉证据为：

- 一审 r8 自跑：`825 / 824 / 0 / 1`、`153 passed (2.0m)`。
- r9 的 `node.txt`、`e2e.txt` 分别记录上述测试数和 `E2E_EXIT=0`。
- 当前测试、源码及本席可运行的内存库用例与这些记录对应。
- 这些记录不能覆盖本席新构造的两个失败场景，因此不支持本轮放行。

## ② 必判 1—7

### 1. G-CAND-212「已重复图片页」：基础口径关闭，跨来源边界仍有阻断

已回原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1322`，判据为可信页身份、既有去重证据和三项互斥。

本席实际执行：

```powershell
node artifacts/B04/evidence/m3m4-srfix-r8-probe.mjs
```

S1、S2 均输出：

```text
G_CAND_212 new=2 dup=2 pending=1
THREE_SUM=5
MUTEX_OK=true
PROBE_EXIT=0
```

独立最小对照通过真实 admission 产生版本事实，历史时间均早于当前轮：

```text
SELF_BASIS cross=false
bases=["pages_response"]
state="previous"
P.newPages=0 P.dupPages=0

SELF_BASIS cross=true
bases=["pages_response","md5_equal"]
state="duplicate"
P.newPages=0 P.dupPages=1
```

说明当前实现确实读取 `work_version.page_basis`，没有把所有旧页当作已重复页。

但本轮只登记 Y、权威页属主为历史 P 时，聚合直接异常，见 **E01**。故基础口径关闭不等于该面完整通过。

### 2. 259 页全集未知：N/D/U 关闭，恢复路径未闭合

实际执行：

```powershell
node artifacts/B04/evidence/m3m4-srfix-r9-ndu.mjs
```

```text
N versionRows=0 pendingEvents=1 totalKnown=false newPages=null
D versionRows=3 pendingEvents=1 totalKnown=false newPages=null
U versionRows=3 pendingEvents=0 totalKnown=true  newPages=0
NDU_ASSERT_OK=true
NDU_EXIT=0
```

本席另建真实 `engine.executeTask` 内存库对照，结果：

```text
SELF_NDU N totalKnown=false newPages=null states=[]
SELF_NDU D totalKnown=false newPages=null states=[]
SELF_NDU U totalKnown=true  newPages=0 states=["previous","previous"]
```

上述三个基本场景关闭成立。但一次失败后成功补页仍永久未知，见 **E02**。整改不能据此宣称所有恢复路径关闭。

### 3. `page_facts_pending`：事实必要，生命周期不完整

源码核对：

- 唯一业务写入：`engine.js:53-59`。
- 唯一业务判读：`settlement.js:24-32`、`:118-122`。
- `task-view.js:84` 另识别该类型以排除用户时间线。
- 该事实真实可达，N/D 已实际触发，不属于第 4 项禁止的虚构判定。

独立运行时投影：

```text
N rawEvents=["page_facts_pending"] visibleEvents=[]
D rawEvents=["page_facts_pending"] visibleEvents=[]
U rawEvents=["pair"]               visibleEvents=[]
```

因此新增事件没有污染当前 S04 用户时间线及其条目数。

真实 `backfill.runBackfill` 遇 pending 的输出：

```text
BACKFILL_PENDING
{"pagePending":1,"crawl_work":0,"crawl_task_event":0}
```

它确实不写 pending 事件，也不产生 `crawl_work`。这次实测本身没有制造“历史行冒充可核实”的任务统计输入，不能用旧脚本手补 `crawl_work` 后归咎于生产。

但 backfill 能更新**已有任务所引用的同一 work**。因此 r9 报告 `:214` 的“不进 workFacts 读面”推论过宽；成功更新仍被旧事件压成未知，见 **E02**。

### 4. 两条挂账：指定场景关闭，属主边界未完整处理

真实测试及指定探针共同确认：

| 义务 | 当前断言／输出 |
|---|---|
| 已核实零值 | `task-routes-round.test.js:130`：`y.newPages === 0` |
| 不可核实来源 | 同文件 `:85`：`p.newPages === null` |
| 待确认页属 P | 同文件 `:124`：`p.pendingPages === 1` |
| 不向 Y 广播 | 同文件 `:132`：`y.pendingPages === 0` |

`classifyPidPages` 的未知、部分、完整判定仍在 `settlement.js:50-59`；相关单测本席实跑通过，没有通过删除完整度判定换取计数通过。

但“页属主不在本轮登记来源中”的情形没有处理，属于 **E01**。

### 5. `TASK_STATUSES`：调用方与依赖方向成立，单一表示不成立

- 有真实调用方：`task-view.js:60`、`settlement.js:26`。
- settlement 无 import，未形成循环依赖。
- JS 内共享常量避免了两份 JS 字面量。
- 但 SQL 与 JS 仍分别手写完整六值：

```text
TASK_STATUSES
js =["queued","running","yielding","failed_retryable","done","failed_terminal"]
sql=["queued","running","yielding","failed_retryable","done","failed_terminal"]
identical=true
```

“当前相等”证明一致性，不证明只有一处表示。按最高要求第 5 项判 **E04**。

### 6. 候选与账目：候选一致，部分账目仍失真

已核：

- status 签名与一审一致。
- seq 315 的测试名、七行详情、五项 null、2／2／1、Y=0 和 N/D/U 指针与当前文件相符。
- 上轮指出的 seq 313、325、432 指针已落到当前真实用例和断言。
- `rule-table.md` 与原导出器输出逐字节相同。

但全表扫描仍发现五行旧测试锚点，以及整改报告的一条等价性声明与实际 admission 行为不符，见 **E03**。导出器忠实复制错误索引，不能使其成为真实证据。

### 7. Gate：静态通过；写盘 gate 未核；产品反例明确失败

静态结果、23 条相关测试和两个失败反例均为本席实际运行。

全量 Node 的 EPERM 与未重跑的 Playwright 按本轮补充口径登记为未核，不计入阻断数。四项阻断来自实际代码、内存库反例和证据锚点核验。

## ③ 阻断项

### M3M4-SR4-E01：本轮来源不含页属主时，聚合异常中断

**现象**

历史 P 已有 p0；本轮仅 Y 通过真实 admission 的 `md5_equal` 证据归入该 work。当前统计仅初始化 `sources.Y`，页事实却合法返回 `source=P`，随后向不存在的 `sources.P` 赋值。

关键落点：

- `settlement.js:81` 选择历史 `pages_response` 行为页属主。
- `counters.js:41` 只初始化本轮登记来源。
- [counters.js:111](<D:/program files/tools/codeg-YDP/src/server/crawl/counters.js:111>) 无条件写页属主来源。

**实测**

```text
registeredSources=["Y"]
versionFacts=[
  {"source":"P","basis":"pages_response"},
  {"source":"Y","basis":"md5_equal"}
]
facts={"pages":[{"page":"p0","source":"P","state":"duplicate"}],"totalKnown":true}

TypeError: Cannot set properties of undefined (setting 'dupPages')
at metricsFor (.../counters.js:111:74)
at Object.roundSnapshot (.../counters.js:173:62)
at Object.closeIfIdle (.../rounds.js:48:64)
```

本席 stdin 测试：

```text
FAIL M3M4-SR4-E01: historical P + current Y must not crash
AssertionError: Got unwanted rejection.
```

**违反第 1 项。** 正常跨来源归并输入即可中断真实 `engine.executeTask` 的结束处理，任务投影也消费同一聚合器，构成阻断。

### M3M4-SR4-E02：成功补页不能解除本轮 pending，已核实事实仍被压成未知

**现象**

`pendingPageFactsWorkIds` 收集本轮**曾经出现过**该事件的 work，未考虑其后成功取得页全集。真实 backfill 成功更新版本事实后，旧事件仍永久控制结算。

落点：[settlement.js:24](<D:/program files/tools/codeg-YDP/src/server/crawl/settlement.js:24>)、`:118-122`；`backfill.js:16`。

**实测**

```text
E02_BEFORE
round.status="settling"
round.ended_at=null
totalKnown=false

E02_AFTER
result="versioned"
versions=[
  {"page":"p0","basis":"pages_response","content":"h0","at":1699999995000},
  {"page":"p1","basis":"pages_response","content":"h1","at":1700000000100}
]
round.status="settling"
round.ended_at=null
pendingEvents=1
totalKnown=false
newPages=null
```

本席断言输出：

```text
RECOVERY_OBSERVED
{"totalKnown":false,"newPages":null,
 "expectedTotalKnown":true,"expectedNewPages":1}

FAIL M3M4-SR4-E02: successful backfill resolves pending facts in open round
false !== true
```

原轮尚未结束，不能用“不得追改已结束轮快照”解释。

**违反第 1 项，并暴露第 5 项问题。** 旧失败记录被当作当前仍待定，成功准入的事实无法使结算状态收敛。

### M3M4-SR4-E03：证据锚点与整改自证仍有失真

**账目实测**

| seq | fill.json 行 | 声称的测试位置 | 该位置实际内容 | 真实测试位置 |
|---|---:|---|---|---|
| 131 | 8 | `task-routes.test.js:13` 默认任务清单测试 | import | `:15` |
| 132 | 15 | 同上 `:13` | import | `:15` |
| 208 | 244 | `task-routes.test.js:181` S04 只读纪律测试 | `lastRound.sources[0].newPages === 1` | `:244` |
| 260 | 634 | 默认任务清单测试 `:13` | import | `:15` |
| 326 | 1175 | 历史轮次倒序测试 `:133` | 另一用例的夹具初始化 | `:196` |

例如 [fill.json:244](<D:/program files/tools/codeg-YDP/artifacts/B04/fill.json:244>) 指向的实际行不是其声称的断言。

**整改报告实测**

`m3m4-srfix-r9.md:193` 声称：

> 当且仅当 `record.pagesPending` 为真才返回 `work_linked_page_pending`；两种门禁功能等价。

但 `admission.js:211` 还有合法的来源已归同、页号未确认分支。本席真实 admission 反例输出：

```text
REPORT_EQUIVALENCE_COUNTER
{
  "pagesPending":false,
  "result":"work_linked_page_pending",
  "versionRows":[
    {"source":"P","page_key":"p0","page_basis":"pages_response"},
    {"source":"Y","page_key":null,"page_basis":null}
  ]
}
```

当前选择输入标志作门禁与上述反例不冲突；报告声称的等价关系则不成立。

**违反第 1 项及本轮证据真实性要求。** 这是可定位的索引、论证失真，不推断作者意图；也不涉及要求本批完成终局勾选。

### M3M4-SR4-E04：状态全集仍有两处手工权威表示

同一 `crawl_task.status` 全集分别存在于：

- [010_crawl.sql:28](<D:/program files/tools/codeg-YDP/src/server/db/migrations/010_crawl.sql:28>) 的 CHECK。
- [settlement.js:18](<D:/program files/tools/codeg-YDP/src/server/crawl/settlement.js:18>) 的 `TASK_STATUSES`。

本席提取、比较结果为六值完全相同。JS 常量没有从唯一事实派生；全量读取也经 `repository.js:113-115` 再把这份全集传入 SQL。

**违反第 5 项。** 移动既有 JS 常量减少了 JS 内重复，但没有消除 SQL／JS 对同一全集的独立维护。无环、有读者、当前相等，均不能替代单一表示要求。本项属于本轮发现的既存结构问题。

### E01、E02 可复跑脚本

在仓库根目录 PowerShell 执行；只使用内存库：

```powershell
@'
import test from 'node:test';
import assert from 'node:assert/strict';
import {setupCrawl,createTestEngine} from './tests/unit/crawl/_crawl-fixture.js';
import {createVersions} from './src/server/platform/works/versions.js';
import {createSettlement} from './src/server/crawl/settlement.js';
import {createCounters} from './src/server/crawl/counters.js';
import {createBackfill} from './src/server/platform/works/backfill.js';

const NOW=1700000000000;
const p=keys=>({
  source:'P',sourcePid:'42',
  originUrl:'https://www.pixiv.net/artworks/42',
  pages:keys.map(contentKey=>({contentKey,resolution:'800x600'}))
});

async function setup(t){
  const c=setupCrawl(t,{clock:()=>NOW});
  await createBackfill(c.db,{now:()=>NOW-5000})
    .runBackfill('P',async()=>[p(['h0'])]);
  const round=c.rounds.ensureStartupRound();
  const {task}=c.scheduler.ensureTask({
    roundId:round.id,artistId:7,scope:'incremental'
  });
  const settlement=createSettlement({
    repository:c.repository,
    listVersions:createVersions(c.db).listByWork
  });
  return {...c,round,task,settlement,
    counters:createCounters({repository:c.repository,settlement})};
}

test('M3M4-SR4-E01: historical P + current Y must not crash',async t=>{
  const c=await setup(t);
  const engine=createTestEngine(c,{
    accountsOf:()=>[{platform:'Y',accountUid:'y'}],
    fetchRecords:async()=>[{
      source:'Y',sourcePid:'y42',
      originUrl:'https://yande.re/post/show/42',
      contentKey:'h0',resolution:'800x600'
    }]
  });
  await assert.doesNotReject(()=>engine.executeTask(c.task));
});

test('M3M4-SR4-E02: successful backfill resolves pending facts in open round',async t=>{
  const c=await setup(t);
  const pending={
    source:'P',sourcePid:'42',
    originUrl:'https://www.pixiv.net/artworks/42',pagesPending:true
  };
  await createTestEngine(c,{
    accountsOf:()=>[{platform:'P',accountUid:'p'}],
    fetchRecords:async()=>[pending]
  }).executeTask(c.task);
  assert.equal(c.repository.getRound(c.round.id).ended_at,null);
  const r=await createBackfill(c.db,{now:()=>NOW+100})
    .runBackfill('P',async()=>[p(['h0','h1'])]);
  assert.equal(r.versioned,1);
  const facts=c.settlement.workFacts(
    c.repository.listWorksByRound(c.round.id),c.round);
  const newPages=c.counters.roundSnapshot(
    c.round.id,{now:NOW+100}).newPages;
  console.log('RECOVERY_OBSERVED',JSON.stringify({
    totalKnown:facts.totalKnown,newPages,
    expectedTotalKnown:true,expectedNewPages:1
  }));
  assert.equal(facts.totalKnown,true);
  assert.equal(newPages,1);
});
'@ | node --input-type=module - 2>&1
Write-Output "SELF_COUNTER_EXIT=$LASTEXITCODE"
```

本席实际结果：

```text
tests 2
pass 0
fail 2
SELF_COUNTER_EXIT=1
```

## ④ 五项逐条表态

| 最高要求 | 判定 | 依据 |
|---|---|---|
| 1. 功能完整与可运行证据 | 不满足 | E01、E02 的真实链反例失败；E03 证据失真 |
| 2. 模块化与 20 KB 上限 | 本轮所核面满足 | 体积 count=0；领域可在内存库脱离 UI 运行；依赖无环 |
| 3. 禁止补丁套补丁 | 本轮未发现新增违反 | 页状态、完整度、聚合分别集中在既有职责；新增持久事实确有必要 |
| 4. 禁止不存在的判定、校验 | 本轮所核面满足 | N/D 分支真实可达；新增导出有调用方；事件有实际读写 |
| 5. 良好修改空间与单一事实 | 不满足 | E04 状态全集双处维护；E02 暴露事实更新不能收敛的问题 |

## ⑤ 未核项

- **U01**：全量 Node 的文件库、重启等用例受只读沙箱 EPERM 阻断。本席不能独立确认其全部通过；依据一审 r8 自跑输出、r9 证据文件和源码交叉核对，不计产品失败。
- **U02**：本席未重跑 Playwright 全量及重建 `dist/web`。`153 passed` 属一审和整改证据中的记录，本报告不将其写成本席自跑结果。

## ⑥ 观察项

- **O01**：83 件候选清单不覆盖新增 `page-facts-pending.test.js`。本席已补核其字节数和 SHA256；主清单的覆盖边界仍需明确保留。
- **O02**：一审登记的 `task-scroll.spec.js:132` 超时抖动，本席没有新增 UI 实测，保持观察，不另计产品缺陷。

FINAL: FAIL/4