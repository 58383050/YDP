# CLOSING-27 独立二审 r3

- 批次 `B02`，派单锚点 `1098`。增量基线为 `artifacts/closing-27/review-r2.md`。本轮核查 r2 的三个问题、`rem-r1.md` 所列五个整改文件及其直接消费方。工作区对照提交为 `7c043645da8d3efe1bbb152410128dbd58d8b27e`。
- 候选为 9 个已跟踪改动和 1 个新增集成测试。10 文件清单（路径排序，每行一个小写 SHA-256 加空格和仓库相对路径，UTF-8、LF，含末尾 LF）SHA-256 为 `438b64b7f50cfa57b882c09c8c024ef86eff21a1d7e2fef69f53fa460c04663c`，与已有候选记录一致，全量测试结束后复核相同。
- `ledger/BATCH_PLAN.csv:1099` 将 seq 1098 登记为 Pixiv 辅助登录。抓取发布和导入按 seq 620、621、636、637、784 核对，原件为 `02_现行规则原件_已修正/GM_F04.json` 与 `GM_F11.json`。独立重放使用全量迁移后的内存 SQLite、生产域模块和注入的上游响应。

## 1. 上轮问题

### F-01 · 导入排队期间的发布、结算与关轮

**已闭合。** `src/server/crawl/engine.js:217–228、248–255` 共用导入队列判定，两个同步回调包住发布、结算和关轮写点。`main.js:193、205–206、332–347` 连接真实队列谓词，导入结束唤醒同一引擎。`tests/unit/import/784-pending-admission.test.js:61` 复跑通过。

独立用真实导入队列确认请求，按 `candidate`、既有 `gate_pending`、空的 `settling` 轮分别调用 `runTasks()`。再让 `queue.drain()` 通过 `resume` 回调唤醒同一引擎。实测如下。

| 排队前场景 | 排队期间 | 导入完成且恢复调度后 |
| --- | --- | --- |
| 有候选 | `running / candidate / pending_settle / 0` | `closed / released / settled / 1` |
| 已有待发布作品 | `settling / gate_pending / pending_settle / 0` | `closed / released / settled / 1` |
| 空的 `settling` 轮 | `settling / 无作品 / 0` | `closed / 无作品 / 1` |

各状态末位数值为 `crawl_round_stat` 行数。待发布和空轮两例分别直接检验入流写点与快照、关轮写点。

### F-02 · 新的启动登记任务阻断已完成画师

**r2 原场景已闭合，恢复链有新增回归 F-04。** `tests/integration/crawl/1098-per-artist-publish.test.mjs:86` 通过。附录用真实身份仓储、绑定、启动登记和卡片仓储独立重放。启动前只有 `done` 任务时，`register()` 新建 `queued / full_history`，`runTasks()` 在两次上游失败前均读到已完成任务的卡片 `[1]`，重试后仍为 `[1]`，轮为 `running`。

### F-03 · 仓储内未定任务状态集合

**上轮列出的四态集合重复已闭合。** `src/server/crawl/repository.js:16–23` 由 `UNSETTLED_TASK_STATES` 派生全量和画师发布用的 SQL 片段。`roundHasUnsettledTasks` 引用前者，两个画师查询引用后者。整改同时新增两份完整发布资格谓词，见 F-05。

## 2. 本轮差异与直接消费方

### F-04 · 恢复回队使未完成任务的候选提前成卡

**FAIL，`REVIEW.md §1.1`。** 对应 seq 621 / GM-144、seq 636 / GM-324。GM-324 要求扫描或检索期间仅保存候选，GM-144 要求中断后的可发布部分仍满足实际门槛。`repository.js:19–23、94–105` 将全部 `queued` 排除在阻断状态之外，而 `startup.js:22–26 → scheduler.js:128–133` 会把已有进度的 `running`、`yielding` 任务也恢复为 `queued`。启动补发随后只按轮次和画师执行 `engine.js:239–245 → :222–224 → gates.js:18–24`，把同画师的候选全部置为 `gate_pending`。已有成功回执的行随即由 `gates.js:32–40` 入流，直接出现在 `waterfall/repository.js:163–168` 的 `cardsOf()`。

附录反例同轮同画师持久化两个任务。任务 1 为 `done`，作品 1 已完成。任务 2 为 `running`，作品 2 有成功相似度回执，任务游标仍为 `{"account":0,"record":1}`。真实 `register()` 把任务 2 回队并保留游标。执行 `runTasks()` 后，两次上游调用开始时卡片均为 `[1,2]`，两次调用都抛出 `audit upstream unavailable`。结束时轮仍 `running`，任务 2 仍 `queued`，卡片仍是 `[1,2]`。作品 2 所属的扫描尚未完成，因此发布集合中应排除作品 2。

同类排查还复现了重试回队。用真实引擎登记同画师的两个 Y 账号，第一个取回一件作品并成功落配对回执，第二个持续失败。第一次 `runTasks()` 结束时新任务为 `queued / fail_count=2`、作品为 `candidate`、卡片 `[]`。再次唤醒时首个取数回调已看到卡片 `[1]`，结束时任务为 `queued / fail_count=4`、作品为 `released`。此路径由 `engine.js:289–292` 回队，和启动恢复共用同一错误判定。

### F-05 · 画师发布资格由两份 SQL 决定

**FAIL，`REVIEW.md §1.4`，最高要求 3、5。** 本轮把画师发布资格改为同轮同画师存在 `done` 且不存在阻断态。`src/server/crawl/repository.js:81–92` 和 `:94–107` 各自实现完整的 `EXISTS(done) AND NOT EXISTS(blocking)` 判定。前者由 `engine.js:231–234` 在任务收尾消费，后者由 `engine.js:239–243` 在启动补发消费。共享状态片段只集中状态值，完成事实的资格谓词仍有两个源。修正 F-04 时，若只改枚举查询，收尾链仍按旧资格放行。

执行 `rg -n "d.status = 'done'|u.status IN" src/server/crawl/repository.js`，命中 `85、88`（单画师）及 `99、103`（枚举）。四行分别在上述两个真实运行路径中对同一轮、同一画师的任务决定是否发布。

### 其他消费方

- 抓取、相似度、封面回执与关轮合计 214 个定向与联动用例通过。包括跨轮成功回执兑现残留、`failed_retryable` 阻止关轮和 `onCoverReady()` 恢复路径。现有同画师负例 `1098-per-artist-publish.test.mjs:58` 注入 `running`，直接调用引擎，覆盖的状态在 `register()` 恢复之前。
- D/Y 自动建联的独立定向用例通过。界面布局和浏览器产物沿用 r2 的右对齐证据（`review-r2.md` §3），本轮复核范围是五个整改文件和直接消费方。

## 3. 门禁

| 门禁 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js` | exit 0，25 tests / 25 pass / 0 fail |
| `node --test --test-concurrency=1 'tests/unit/crawl/*.test.js' 'tests/integration/crawl/*.test.js' 'tests/integration/crawl/*.test.mjs' tests/unit/import/784-pending-admission.test.js tests/integration/restore/799-cross-work-reuse.test.js` | exit 0，214 tests / 214 pass / 0 fail，59.08 秒 |
| `node --test --test-concurrency=1` | exit 0，2764 tests / 2763 pass / 0 fail / 1 skipped，737.86 秒 |
| 按钩子代码扩展名检查 `src/`、`tests/` 内 `Length -gt 20000` | `CODE_COUNT=0`；`engine.js` 19,911 B，`repository.js` 18,692 B |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | exit 0，`PASS BATCH-TABLE B02`，27 已实现 / 9 待依赖 / 35 未实现 / 4 不涉及 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1969` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件，G 536，非 G 572 |
| `node tools/check-dispatch.mjs artifacts/closing-27/dispatch-review-r3.md` | exit 0，`OK ... (11 lines)` |

## 4. 项目最高要求

| 要求 | 结论 |
| --- | --- |
| 1. 功能完整 | FAIL。F-01 和 F-02 原场景成立，恢复及重试重入导致未完成候选提前成卡（F-04）。 |
| 2. 模块化 | PASS。编排、仓储 SQL、门控和瀑布流投影分别经注入接口调用，移去相应职责时其输出一并失效。新增私有状态常量仅被读取，引擎闭包状态沿用已有实例边界。无新增深引用或继承，单文件体积达标。 |
| 3. 禁止补丁套补丁 | FAIL。同一画师发布资格在启动与任务收尾各有完整实现（F-05）。 |
| 4. 禁止给不存在的东西加判定、校验 | PASS。四个新增仓储查询都有真实引擎消费方，导入保护和启动补发均有实际入口。 |
| 5. 修改空间 | FAIL。未定状态集合已集中，修改画师发布资格仍需同步两份 SQL（F-05）。 |

## 附录 · 独立启动重放

在仓库根将以下 JavaScript 经标准输入传给 `node --input-type=module -`。PowerShell 可用单引号 here-string 管道传入。

```js
import { setupCrawl, createTestEngine, yRecord } from './tests/unit/crawl/_crawl-fixture.js';
import { createCrawlStartup } from './src/server/crawl/startup.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding } from './src/server/identity/binding.js';
import { createWaterfallDomain } from './src/server/waterfall/domain.js';
import { createLibraryRepository } from './src/server/library/repository.js';

for (const persisted of ['done-only', 'interrupted']) {
  const c = setupCrawl();
  const identityRepo = createIdentityRepository(c.db);
  const artistId = identityRepo.createArtist({ selected: true });
  writeBinding(identityRepo, { artistId, platform: 'Y', accountUid: 'audit' });
  const { id: roundId } = c.rounds.ensureStartupRound();
  c.repository.setRoundStatus(roundId, 'running');
  const task = () => c.scheduler.ensureTask({ roundId, artistId, scope: 'full_history' }).task;
  const done = task();
  c.scheduler.complete(done.id);
  function recorded(taskId, pid) {
    const { workId } = c.admission.admitSourceRecord(yRecord(pid), { now: c.clock() });
    c.gates.submitCandidate({ roundId, artistId, source: 'Y', workId });
    c.repository.appendTaskEvent({ taskId, ts: c.clock(), kind: 'pair',
      detail: { workId, source: 'Y', sourcePid: String(pid), coverOk: true, similarityOk: true },
    });
    return workId;
  }
  const completedWork = recorded(done.id, 301);
  let interruptedWork = null;
  if (persisted === 'interrupted') {
    task();
    const running = c.scheduler.claimNext();
    interruptedWork = recorded(running.id, 302);
    c.repository.updateTask(running.id, { progressJson: '{"account":0,"record":1}' });
  }
  const status = () => c.db.prepare('SELECT id,status,scope,progress_json FROM crawl_task ORDER BY id').all();
  const before = status();
  createCrawlStartup({ ...c, identityRepo, publish: () => {} }).register();
  const afterRegister = status();
  const cards = createWaterfallDomain({
    db: c.db, identityRepo, crawlRepo: c.repository, libraryRepo: createLibraryRepository(c.db),
  }).repository;
  const visible = () => cards.cardsOf(artistId).map(({ workId }) => workId).sort((a, b) => a - b);
  const beforeFetch = visible();
  const atFetch = [];
  await createTestEngine(c, {
    accountsOf: identityRepo.listAccounts,
    fetchRecords: async () => {
      atFetch.push(visible());
      throw new Error('audit upstream unavailable');
    },
  }).runTasks();
  const afterRun = status();
  console.log(JSON.stringify({ persisted, completedWork, interruptedWork, before, afterRegister, beforeFetch, atFetch,
    visible: visible(), afterRun, round: c.repository.getRound(roundId).status }));
  c.db.close();
}
```

## 5. 审核结论

F-01、F-02 原场景与 F-03 的四态集合问题已闭合。定向、联动、全量与各校验门禁通过。收到过执行进度的任务被恢复为 `queued` 后，未完成扫描的候选仍会提前成卡（F-04）。启动补发和任务收尾分别实现同一发布资格规则（F-05）。最高要求 1、3、5 未同时成立。

CLOSING27_AUDIT_R3: FAIL
