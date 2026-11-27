SECOND_REVIEW_FULL: FAIL/2

# B08 M1 施工二审 r2

## 1 候选与独立门禁

- 候选 `src/tests` 指纹实测 `FILE=1102 BYTES=77985 SHA=8f06d4f8027aa103adcf4f4619b9a297cfd0c183bc6d003366e510db30ec0da1`，与派单一致。代码 `CODE_COUNT=0`，`src/server/main.js` 为 19,271 B。
- `node --test --test-concurrency=1 'tests/unit/notifications/*.test.js' 'tests/integration/notifications/*.test.js' 'tests/integration/logs/*.test.js' tests/integration/backup/773-corrupt-recovery-mode.test.js tests/integration/import/789-readonly-prepare.test.js` 实测 66 通过、0 失败。773 五例与 789 一例通过，覆盖旧版选备份恢复、迁移后只读检查、事务预览。
- 四项校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1692`。B08 账面为 6 已实现、5 待依赖、13 待填。总表 `ZERO_READER 0 / TEST_ONLY 101`，本轮改动通知读写面未出现在 `TEST_ONLY` 列表。
- 在内存截获 `tools/export-contract.mjs` 输出并与快照逐字节比较。实测 `SNAPSHOT modules=404 seq=180/11 missing=0 state=15`，SHA-256 为 `11564a1d89d32a1ed691c597b91f8cfbe29838550fa953b67c09a4d3f03c8af2`。
- **WARNING，差异附件落后。** 派单所给 `D:/tmp/b08-m1/baseline-delta.json` 不存在。用同目录 1,069 件 B07 基线和当前 1,103 件独立对账（含 `fill.json`），新增 34、修改 12、删除 0。仓库附件 `artifacts/B08/m1/baseline-delta.json:5` 仍计修改 10，漏两件整改收尾夹具 `773-corrupt-recovery-mode.test.js`、`789-readonly-prepare.test.js`，且 `fill.json` 新哈希过时。其余新增及修改项哈希一致。两件夹具均按实际候选复审并实跑。

## 2 F01–F05 根因复核

| 项 | 判定 | 已验证的调用与证据 |
|---|---|---|
| F01 | **FAIL** | `1051-download-waiting-provider` 的真实连接拒绝与 `ENOSPC` 正反例通过。正常用户入口的取源阶段遇到断网，仍遗漏整条等待恢复链，见下文。 |
| F02 | **FAIL** | `1048-crawl-failure-provider` 及 `1054-merge-and-snooze` 证明同画师不同类型分卡、同类型次数来自事件、已恢复链排除。常规抓取引擎的自动重试会让仍开放的链消失，见下文。 |
| F03 | **PASS** | `main.js:63,130–140,361–370` 与 `http/routes.js:194–197` 将登录事实日志及 DPY 只读面接入真实 HTTP 组合。`login-facts.js:27–36` 按最后一条失效或恢复事实和当前激活账号输出。`1054-login-restart` 验证 P/D 失效事实重建、登录成功事实及停用移除。`dpy/repository.js:116–125` 取每画师×平台最新决定、同决定取后建批次，重开同库、重试成功、更新决定和移除画师均有实际断言。A01 业务接入仍登记 M3，A09 提供点见 §3。 |
| F04 | **PASS** | `backup/format.js:87–89` 让 v32 主库安全副本跨过尚未创建的 033 表。`1-snooze-restore-and-import` 证明恢复前 v32 安全副本保留两画师、目标 v33 主库只保留备份中的一画师。`import/tables.js:98` 以目标画师 ID 与来源作键，`import/snooze.js:2–6` 在既有事务中合并。新增、原有记录与预览均实跑通过，另复跑 B07 773／789。 |
| F05 | **PASS** | `zone-registry.js:5,34–35` 将 `ZONE_OF` 收回模块，测试走 `zoneOf`。`notification-domain.js:23,34–43` 装配 A04/A15，`identity/candidate-reads.js:2–7` 实读待确认 id，`dpy/repository.js:116–125` 实读未解决目标。A04 确认后和 A15 同序重试成功后各自退出活体集，生产入参与新公开面均有调用路径。 |

### F01　断网发生在取源阶段，已受理的正式下载等待项没有 C04

G27 原件 `GENERAL_LOCKED.json:91–92` 要求无网络时正式下载的等待恢复态进入普通区。`src/server/download/routes.js:7–14` 是正常下载入口。`download/card-resolver.js:55–56,115` 将真实连接故障归入 `deferred`，`download/service.js:215–225` 受理并交 `deferred-request.js:40–43` 落库、安排自动重试。`download/panel.js:21–26` 投影为 `waiting`。`src/server/notifications/cards.js:75–79` 只读 `failed` 行，故能排除磁盘错误，但把已受理的断网下载漏掉。`fill.json:59–67` 仅将前端展示归 M2，服务端缺段仍在 M1。

复现链由普通 `/api/download/request` 路由处理器发起，Y 适配器访问已关闭的回环端口，随后直接读取实际通知路由。内存库实跑得到 `C04_OFFLINE_REQUEST {"outcome":"connection","response":{"accepted":true,"created":false,"reason":"source_deferred"},"panel":["waiting"],"retries":1,"c04":0}`。生产代码明确保留同一正式下载请求并自行重试，这个场景无须依赖 M2 组件就能复现。

### F02　B04 按瞬时调度状态过滤，仍开放的故障链在重试后丢卡

G30 原件 `GENERAL_LOCKED.json:103–104` 要求同一对象同类型更新次数、时间及真实状态，并按活体事实重建。`src/server/crawl/engine.js:201–211` 在自动重试结束时也会将再次失败的任务改回 `queued`。只有 `crawl/scheduler.js:94–108` 的真正完成才写 `recovery`。`src/server/wiring/notification-domain.js:27–31` 将 `failed_retryable` 作为唯一入口，使 `notifications/cards.js:29–34` 的类型和链判定收不到仍开放的 queued 任务。

复现使用生产 `createEngine().runTasks()`、真实仓储与调度器，在抓取取数注入连接失败，初次及自动重试均失败。随后读取通知路由，输出 `N04_OPEN_CRAWL_CHAIN {"status":"queued","events":[["failure","crawl","task-1-chain-1"],["failure","crawl","task-1-chain-1"]],"b04":0}`。无恢复事件，仍在同一故障链。消费者只能看到卡片消失，无法读取该链的实际状态。

## 3 跨层联动、模块化与账目

- 额外定向复跑 34 通过、0 失败。覆盖 `746-visible-priority-and-pool-tier`、`756-recovery-filter`、`526-create-routes-wiring`、`identity/routes.test.js`、`platform/sessions.test.js`、备份 `762/767/774`、导入 `779-r1-roundtrip`、下载 `1066-temporary-source-wait`。`1066` 保留同正式来源等待及恢复准入的既有契约。F01 是新增通知消费端对该契约的漏读。
- 逐读新增导出与生产调用方。`candidate-reads.js` 的 `listPending` 随绑定候选读取一并消失，写入仍走身份仓储。`dpy/repository.js` 的 `listUnresolvedTargets` 与既有读写同属持久目标事实，实际消费者是通知装配。`login-facts.js` 的路径、绑定事实构造与查询由 `main.js`、`notification-domain.js` 消费，生产沿原 JSONL 写者。`import/snooze.js` 的合并由导入表契约调用，按同一事务写暂缓行。现有查询与业务写入保留各自消费者。
- 通知聚合与路由工厂各有真实调用，`notifications/*` 依赖仍限本域与公共错误模块。未发现新增 `extends` 或模块级业务可变状态。`login-facts.js:29`、`cards.js:52` 的 Map 都在每次调用内新建。新增文件未增加日志脱敏实现、备用通知写入链或独立的导入事务。F01/F02 的失败点分别在 C04 资格与 B04 开放链消费，实际调用链见 §2。
- 回读 11 条原件、`fill.json` 对照 `rule-table.md` 的 ID、位置、验收计划、证据、状态。字段差异 0，列出的 `loc` 和证据文件均存在。`1047/1048/1051/1053/1054` 五条为待依赖，1048 已按 M2 实际展示口径入账。G 勾选表未进入终态判定。
- **WARNING，交付索引不同步。** `m1/rows-b08-m1.csv:6` 的 1048 仍是 `已实现` 且 `depends` 空，`fill.json:35–43` 和 `rule-table.md:22` 为 `待依赖`。差异限 1048 的计划、状态与依赖，实际锚点和用例一致。1053/1054 的 A09 挂接点已登记成尚无常规服务提供面，仍没有明确批次或 M 归属。F03 以锁定问题池中的 A02/A15 接线及重建缺口判定。

### 只读复现入口

以下脚本在仓库根通过 PowerShell `@'` / `'@ | node --input-type=module` 从标准输入执行。仅运行内存 SQLite 和回环端口。两条探针共享真实通知装配。

```js
import { createServer } from 'node:http';
import { openDatabase, migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createAttributionRepository } from './src/server/attribution/repository.js';
import { createReviewServices } from './src/server/attribution/review.js';
import { createCrawlRepository } from './src/server/crawl/repository.js';
import { createScheduler } from './src/server/crawl/scheduler.js';
import { createEngine } from './src/server/crawl/engine.js';
import { createDownloadRepository } from './src/server/download/repository.js';
import { createDownloadReadModel } from './src/server/download/read-model.js';
import { createDeferredRequests } from './src/server/download/deferred-request.js';
import { createCardResolver } from './src/server/download/card-resolver.js';
import { createDownloadUnitService } from './src/server/download/service.js';
import { createDownloadRoutes } from './src/server/download/routes.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createPendingRestore } from './src/server/restore/pending.js';
import { createNotificationWiring } from './src/server/wiring/notification-domain.js';

const db = openDatabase(':memory:');
migrate(db);
db.exec("INSERT INTO artist (status) VALUES ('confirmed'); INSERT INTO work (created_at) VALUES (1)");
const clock = Date.now;
const repo = createIdentityRepository(db);
const review = createReviewServices({ attributionRepo: createAttributionRepository(db), identityRepo: repo, publish: () => {} });
const crawlRepo = createCrawlRepository(db);
const downloadRepo = createDownloadRepository(db);
const { panel } = createDownloadReadModel({ repo: downloadRepo, runEpoch: 1 });
const download = { panel, restore: { pending: createPendingRestore({ db, pendingDir: '.' }) } };
const cards = createNotificationWiring({ db, repo, review, crawlRepo, download, stream: { publish: () => {} }, clock })
  .find(route => route.path === '/api/notifications').handler;
try {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const client = createMoebooruClient({ origin: `http://127.0.0.1:${listener.address().port}` });
  await new Promise(resolve => listener.close(resolve));
  let observed;
  const resolveCard = createCardResolver({
    cardOf: () => ({ artistId: 1, sources: [{ source: 'Y', sourcePid: '42', status: 'available' }] }),
    priority: { pick: (_kind, has) => has('Y') ? 'Y' : null },
    artistNameOf: () => 'fixture',
    clients: () => ({
      async fetchPosts(args) {
        const result = await client.fetchPosts(args);
        observed = result.outcome;
        return result;
      },
    }),
  });
  const scheduled = [];
  let later;
  const service = createDownloadUnitService({
    repo: downloadRepo, resolveCard, clock, runEpoch: 1,
    deferred: { hold: card => later.hold(card), release: card => later.release(card) },
  });
  later = createDeferredRequests({ repo: downloadRepo, request: service.retryDeferred, schedule: fn => scheduled.push(fn) });
  const request = createDownloadRoutes({ service }).find(route => route.path === '/api/download/request');
  const response = await request.handler({ body: { workId: 1, pageKey: null } });
  console.log('C04_OFFLINE_REQUEST', JSON.stringify({
    outcome: observed, response, panel: panel().running.map(row => row.status),
    retries: scheduled.length, c04: cards().cards.filter(card => card.code === 'C04').length,
  }));

  const scheduler = createScheduler({ repository: crawlRepo, isSelected: () => true, clock });
  const round = crawlRepo.createRound({ batchId: 'b08-r2', kind: 'incremental', startedAt: clock() });
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const engine = createEngine({
    repository: crawlRepo, scheduler, clock,
    accountsOf: () => [{ platform: 'Y', accountUid: 'fixture' }],
    fetchRecords: async () => { throw new Error('connection'); },
  });
  await engine.runTasks();
  const events = crawlRepo.listTaskEvents(task.id).filter(event => event.kind === 'failure' || event.kind === 'recovery');
  console.log('N04_OPEN_CRAWL_CHAIN', JSON.stringify({
    status: crawlRepo.getTask(task.id).status,
    events: events.map(event => [event.kind, event.detail.type, event.detail.chainId]),
    b04: cards().cards.filter(card => card.code === 'B04').length,
  }));
} finally {
  db.close();
}
```

## 4 结论

锁定问题池内 F03、F04、F05 关闭，F01、F02 仍有两个阻断。正反例新增覆盖与对应门禁通过，§2 的两条生产链反例仍成立。末行按 r1 的五个根因计数。

B08_M1_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 2
