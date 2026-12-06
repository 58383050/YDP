# CLOSING-27 独立二审 r2

- 批次 `B02`，派单记账锚点 `1098`。基线 `7c043645da8d3efe1bbb152410128dbd58d8b27e`，候选为工作区 8 个已跟踪改动、1 个新增测试及现有 `dist/web`。
- 候选 9 文件 SHA-256 清单的 SHA-256 为 `701f599d9f7893935cf9811d2c4a8465375def65dccd70cf7fa8821ca25ba08f`。清单按路径排序，每行为小写文件哈希、空格、仓库相对路径，LF 分隔。
- 对照 `dispatch-exec.md`、`exec-report.md`、`first-review-r1.md` 与现行原件。`ledger/BATCH_PLAN.csv:1099` 的 seq 1098 对应 Pixiv 辅助登录。本报告沿用派单编号，抓取和行布局按各自义务核对。
- `.data/r275.db` 用只读连接查询。启动重放使用内存库，只复制四张抓取表；上游响应由测试注入。浏览器输出和独立构建使用系统临时目录。

## 1. D/Y 多标签作品自动建联

**通过。** 只读查询得到画师 `5` 为 `pending_identity`、账号 `0` 条，D/237869 与 Y/40375 都为 `pending`。`src/server/identity/input-resolve.js:207–232` 对同帐号的多个标签归并到一个候选，验证模式下多标签结果缺少强证据。`src/server/identity/startup-discovery.js:24–63` 按来源使用不同作品 ID 的结果，要求成功解析、每件至多一个候选、至少两件解析至同一账号，并沿用人工解绑、作品归属、已有候选与账号占用约束。最终写入仍经 `autoAssociate`，共享既有绑定事务及证据种类。

- 独立跑 `1098-startup-source-discovery.test.mjs:327、352`，验证 D 双作品绑定、单作品留待确认、歧义保留。
- 用同一集成夹具验证 D/Y 各两件多标签作品，Y 的 `/post.json` 类型表将 `owner` 和 `alias` 同时列为 `artist`，两个标签都返回 Y/40375。实际输出 `bound=[["D","237869"],["Y","40375"]]`。Y 单件多标签留下 `["40375"]`，同一作品解析到两个账号时留下 `["40375","40376"]`。夹具使用本地 HTTP 和临时库，外站未调用。
- 一审 W-01 成立。施工附件 `_repro.test.mjs:10–17` 模拟的是单标签，真实库的候选记录用于核对历史状态，多标签行为由上述独立用例证明。

## 2. 逐画师发布与启动链

旧整轮门控的根因成立。`7c04364` 的 `afterTask` 要求整轮无未定任务，`applySimilarity` 又只处理 `settling`。本地库实测轮 1 为 `running`、434 件均为 `candidate`、22 个 `done`、3 个 `failed_retryable`、37 个 `queued`、1 个 `running`。`hong_bai`（293）已确认且有 20 件候选。

当前实现对正常任务完成路径有效。`1098-per-artist-publish.test.mjs:7、30、58` 分别验证兄弟任务等待时先发布、直接调用调度器的补发、同画师待办仍阻断。相似度成功门由 `gates.js:32–50` 消费真实回执，瀑布流由 `waterfall/released-facts.js:18–28` 消费已发布集合。内存库直接调用 `runTasks()` 且夹具禁止认领新任务时，得到 `released=300 / partial_released=41 / gate_pending=93`，可见 `hong_bai=20`。

### F-01 · 管理导入排队期间执行新的发布和结算写入

类别为 `REVIEW.md §1.1 / §1.2`，违反 seq 784 / `GM-254`。`src/server/crawl/engine.js:251–269` 新增的 `promoteSettledArtists()` 先于 `drainTasks()` 内的 `isImportPending()`。它经 `214–243` 写待发布、发布、结算和关轮。`main.js:193、317、332–347` 把导入队列谓词传入抓取引擎，启动发现确认账号后的 `crawlStartup.enroll()` 也会唤醒同一调度入口。管理导入确认后，项目要求执行中的任务完成后暂停新抓取、重扫及其他数据库写任务。

用现有导入队列夹具执行 `prepareImport()`、`confirmImport()`，为内存 SQLite 留一件已完成扫描且相似度成功的候选，再调用 `runTasks()`。通过 `git show` 载入 `7c04364` 的引擎作同输入对照。导入全程 `isImportPending=true` 时，基线保持 `running/candidate`，候选写为 `closed/released`。`tests/unit/import/784-pending-admission.test.js:21–29` 新增的两个桩均返回空数组，覆盖了认领门，避开了有真实发布残留的写入路径。附录 A 可复跑。

### F-02 · 启动登记使已完成作品重新依赖上游取数成功

类别为 `REVIEW.md §1.1`，涉及本轮「选中画师无图」的恢复义务和 seq 621 / `GM-144` 的已持久化进度恢复。生产顺序为 `main.js:437–438` 的 `register()` → `runTasks()`。`startup.js:15–29` 在 `rounds.js:27–35` 复用的 `running` 轮内登记新任务，`scheduler.js:55–66` 为已有 `done` 任务的画师创建 `queued`。因此新加的 `engine.js:229–235` 扫描通过 `repository.js:80–90` 排除这些画师，已完成扫描的合法候选保留到新任务成功。只读核对确认 `hong_bai` 的唯一活跃平台是 Y，20 件候选均有成功相似度回执。

以同一只读快照的实际抓取行和 `createCrawlStartup`、真实调度器、`runTasks()` 重放，`register()` 使已完成画师数 `22 → 0`、`hong_bai` 任务从 `[done]` 变成 `[done, queued]`。注入新取数成功且返回空页时，该画师可见作品 `0 → 20`。注入该画师上游持续不可用时，调度和自动重试后该画师可见 `0`、候选 `20`，同轮其他画师已有 `280 released`。这把一审 W-02 的范围限定到具体的仍无图场景。附录 B 可复跑。

### F-03 · 未定任务状态集合出现三个声明点

类别为 `REVIEW.md §1.4` 的同一业务事实多处实现，违反最高要求 5。`repository.js:63–90` 轮次判断、画师判断、已完成画师枚举分别硬写 `('queued', 'running', 'yielding', 'failed_retryable')`。同一 `failed_retryable` 任务是否阻断关闭轮、收尾发布、启动补发由三处独立的 SQL 字面量决定。调用链分别为 `rounds.js:51–54`，`engine.js:221–225、229–233`。查询作用域各自独立，未定状态集合属于同一事实。本轮新增两个声明点，将一审 W-03 按用户明确要求列为结构阻断。

## 3. 画师行右对齐与构建产物

**通过。** `src/web/artist-panel/ArtistRow.vue:48–66、220–228` 把 `SourceButtons` 和 `＋` 保持在同一 flex 组，`margin-left: auto` 让组沿用原有换行规则并在同行和换行时贴内容右边缘。真 Chrome 执行 `tests/e2e/artist-panel/row-state.spec.js:235`，两种布局的边缘差均满足 `≤1px`；整文件 9/9 通过，含 `:212` 既有溢出换行用例。截图由原 `proof.js` 夹具写进系统临时目录 `r275-closing27-r2-e2e-42140/screens/row-state`。

现有 `dist/web/index.html` 引用 `index-BMOX9Qmn.css`，其中 `.artist-row__sources[data-v-d736c762]` 含 `margin-left:auto`。独立 `npm.cmd run build -- --outDir <临时目录>` 退出 0，重新生成的 `index-BMOX9Qmn.css` 与 `index-oWrLbP_N.js` 分别和现有产物 SHA-256 一致。

独立红态使用 Vite 的 `load` 钩子仅替换 `ArtistRow.vue` 为 `7c04364` 对应源文件，构建到临时目录，用 `R275_E2E_WEB_ROOT` 指向该目录并执行 `--grep CLOSING-27`。实测 `1 failed`，旧版行右缘差 `272.421875px`，断言阈值为 `1px`。

## 4. 门禁和最高要求

| 门禁 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/crawl/1098-per-artist-publish.test.mjs tests/unit/import/784-pending-admission.test.js` | `tests 23 / pass 23 / fail 0` |
| `node --test --test-concurrency=1` | 退出 1，`tests 2762 / pass 2760 / fail 1 / skipped 1`，用时 762.47 秒 |
| 体积，`Get-ChildItem src,tests -Recurse -File`，按钩子代码扩展名筛 `Length -gt 20000` | `CODE_COUNT=0`。`engine.js` 19,451 B，`repository.js` 17,612 B，`gates.js` 4,831 B，`startup-discovery.js` 8,231 B，`ArtistRow.vue` 7,826 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1969` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，G 536，非 G 572 |
| `node node_modules/@playwright/test/cli.js test --config artifacts/closing-27/playwright.config.mjs --output <临时目录> artist-panel/row-state.spec.js` | `9 passed`，含本次右对齐 |
| `npm.cmd run build -- --outDir <临时目录>` | 退出 0，两个入口资产哈希与现有 `dist/web` 一致 |

| 最高要求 | 审核 |
| --- | --- |
| 1 功能完整 | FAIL。D/Y 和右对齐有可运行证据，发布链仍有 F-01、F-02。 |
| 2 模块化 | 通过本轮结构核对。身份收敛、持久化查询、发布门、调度、UI 布局各守现有边界，沿现有注入接口，未新增深引用、继承或模块级可变状态。四个新增仓储方法都有引擎调用者，文件体积全部达标。判定集中在真实回执与待发布集合读取面。 |
| 3 禁止补丁套补丁 | 绑定写入及作品发布写入仍走各自的既有路径。未定任务谓词的多个声明点见 F-03。 |
| 4 禁止给不存在的东西加判定、校验 | 本轮新增查询均有生产读点。`markScanComplete` 的逐画师和整轮两种调用均在 `engine.js:214–217`。 |
| 5 修改空间 | FAIL。轮次关闭、逐画师发布和恢复路径共享同一未定状态事实，目前需要同步改三处，见 F-03。 |

一审 W-04 的归因独立核对为 `gate_pending=93 / 同画师未定任务=0 / 无回执=0 / 失败回执=93`。`partial_released` 无自身残留与 `released` 有自身残留的反例均为 0。W-05 的体积余量和 W-06 的扩展名口径保持为观察。

后端红态以 `node --input-type=module -` 的 `registerHooks({ load })` 从 `git show 7c04364:<路径>` 装载 `startup-discovery.js`、`engine.js`、`gates.js`、`repository.js`，其余沿用候选，再导入两份 `1098` 集成测试。实测 `20 tests / 17 pass / 3 fail`，失败为 D 双作品仍 `pending_identity`、同轮兄弟任务在队时已完成画师发布为空、直接启动补发数 `0`，与施工红态一致。附录 A 单独对照本轮引入的导入回归。

全量失败项为 `tests/integration/restore/799-cross-work-reuse.test.js:15`「跨作品等键复用（task_exists）按真实 task_id 拦截待确认项」。全量过滤输出保留了测试名与汇总。使用 `node --test --test-concurrency=1 tests/integration/restore/799-cross-work-reuse.test.js` 单独复跑，`3 tests / 3 pass / 0 fail`。用例走下载和补回夹具的临时库、下载执行器与待确认路由，未发现调用本轮改动，未列为本轮新增缺陷。独立全量门禁仍未达到 `0 fail`。

## 附录 A · 导入排队时的发布写入对照

在仓库根把下段传给 `node --input-type=module -`。`7c04364` 的引擎从 `git show` 装入内存，仅将相对 import 解析到同目录模块。

```js
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { setupCrawl } from './tests/unit/crawl/_crawl-fixture.js';
import { fixture } from './tests/unit/import/_queue-fixture.js';
import { createEngine as current } from './src/server/crawl/engine.js';

const engineUrl = pathToFileURL('src/server/crawl/engine.js');
const source = execFileSync('git', ['show', '7c04364:src/server/crawl/engine.js'], { encoding: 'utf8' })
  .replace(/(from\s+['"])(\.[^'"]+)/g, (_, prefix, specifier) => prefix + new URL(specifier, engineUrl).href);
const { createEngine: baseline } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

for (const [label, createEngine] of [['HEAD', baseline], ['candidate', current]]) {
  const { queue } = fixture();
  const c = setupCrawl();
  const round = c.rounds.ensureStartupRound();
  c.repository.setRoundStatus(round.id, 'running');
  const job = c.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: c.clock() });
  c.repository.updateTask(job.id, { status: 'done' });
  c.gates.submitCandidate({ roundId: round.id, source: 'Y', workId: 101, artistId: 1 });
  c.repository.appendTaskEvent({
    taskId: job.id, ts: c.clock(), kind: 'pair',
    detail: { workId: 101, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: true },
  });
  queue.confirmImport({ requestId: queue.prepareImport({ file: 'backup' }).requestId });
  const engine = createEngine({ ...c, isImportPending: queue.isImportPending });
  await engine.runTasks();
  const state = c.db.prepare('SELECT release_state FROM crawl_work').get();
  console.log(label, queue.isImportPending(), c.repository.getRound(round.id).status, state.release_state);
  c.db.close();
}
```

## 附录 B · 本地库快照下的真实登记和调度顺序

在仓库根把下段传给 `node --input-type=module -`。数据基线为本轮采样中轮 1 的 434 条 `candidate`。选中 293，Y 上游由夹具注入，直接统计瀑布流已发布读面的结果。

```js
import { DatabaseSync } from 'node:sqlite';
import { setupCrawl, createTestEngine } from './tests/unit/crawl/_crawl-fixture.js';
import { createCrawlStartup } from './src/server/crawl/startup.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createReleasedFacts } from './src/server/waterfall/released-facts.js';

const original = new DatabaseSync('.data/r275.db', { readOnly: true });
original.exec('BEGIN');
const identityRepo = createIdentityRepository(original);
const roundId = 1;
const artistId = 293;

for (const upstream of ['ok', 'fails']) {
  const c = setupCrawl(null, { isSelected: (id) => id === artistId });
  c.db.exec('PRAGMA foreign_keys = OFF');
  for (const table of ['crawl_round', 'crawl_task', 'crawl_work', 'crawl_task_event']) {
    const rows = original.prepare(`SELECT * FROM ${table}`).all();
    if (rows.length === 0) continue;
    const columns = Object.keys(rows[0]);
    const placeholders = columns.map(() => '?').join(', ');
    const insert = c.db.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`);
    for (const row of rows) insert.run(...columns.map((column) => row[column]));
  }
  c.db.exec('PRAGMA foreign_keys = ON');
  const released = createReleasedFacts({ db: c.db, gates: c.gates, roundIds: () => [roundId] });
  const startup = createCrawlStartup({ ...c, identityRepo, publish: () => {} });
  const settled = () => c.repository.listSettledArtistIds(roundId).length;
  const beforeRegistration = settled();
  startup.register();
  const afterRegistration = settled();
  const engine = createTestEngine(c, {
    accountsOf: (id) => id === artistId ? [{ platform: 'Y', accountUid: 'fixture' }] : [],
    fetchRecords: async () => {
      if (upstream === 'fails') throw new Error('fixture upstream unavailable');
      return [];
    },
  });
  await engine.runTasks();
  const hongVisible = released.listReleased().filter((work) => work.artistId === artistId).length;
  const hongCandidate = c.db.prepare("SELECT COUNT(*) AS n FROM crawl_work WHERE artist_id = ? AND release_state = 'candidate'").get(artistId).n;
  console.log({ upstream, beforeRegistration, afterRegistration, hongVisible, hongCandidate });
  c.db.close();
}
original.exec('ROLLBACK');
original.close();
```

## 5. 审核结论

D/Y 多标签自动建联、行来源组右对齐及构建产物验证通过。逐画师发布在新任务顺利完成时有效，F-01 和 F-02 仍影响导入优先级与实际启动恢复，F-03 使同一状态集合由三处 SQL 共同维护。全量门禁另有 1 条失败。最高要求未同时成立。

CLOSING27_AUDIT_R2: FAIL
