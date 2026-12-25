// seq 1006 / G-CAND-128：真实同一报错对象跑通左右两个入口——
//   左侧行记录任务（crawl/artist-panel-read.js）与右侧 F13 B04 卡（notifications/cards.js）
//   必须指向同一条 crawl_task；行内错误文字经 notification-targets 的同一入口得到同一 hash。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { setupCrawl, createTestEngine } from '../../unit/crawl/_crawl-fixture.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createRemoval } from '../../../src/server/library/removal.js';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { createNotificationWiring } from '../../../src/server/wiring/notification-domain.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { openTarget } from '../../../src/web/shell/routes.js';
import { loadB03Sfc } from '../../unit/b03/_sfc.mjs';

const NOW = 1_700_000_000_000;

function createTaskFixture(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const identity = createIdentityRepository(db);
  const repository = createCrawlRepository(db);
  return {
    db, repository,
    addArtist(id, name) {
      db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
      identity.setCurrentName(id, name, 'manual');
    },
    addRound({ batchId = 'b1', kind = 'incremental' } = {}) {
      return repository.createRound({ kind, batchId, startedAt: NOW });
    },
    addEvent({ taskId, ts = NOW, kind = 'failure', detail = {} }) {
      return repository.appendTaskEvent({ taskId, ts, kind, detail });
    },
  };
}

// 通知提供方的最小真实装配：只把 crawl 仓储与身份仓储接上，其余提供方给空事实。
function cardsOver({ db, repo, crawlRepo }) {
  const wiring = createNotificationWiring({
    db,
    repo,
    review: { listView: () => ({ items: [] }) },
    crawlRepo,
    download: { restore: { pending: { list: () => [] } }, panel: () => ({ running: [] }) },
    dpyRepository: { listUnresolvedTargets: () => [] },
    platformRepo: { listAccounts: () => [] },
    dataDir: null,
    faultNotices: () => [],
    publish: () => {},
    clock: () => NOW,
  });
  return wiring.find((route) => route.path === '/api/notifications').handler().cards;
}

test('1006 同一条抓取失败任务：行记录、F13 卡与打开动作指向同一 taskId', (t) => {
  const fixture = createTaskFixture(t);
  const { db, repository } = fixture;
  fixture.addArtist(1, '画师甲');
  createRescanQueue({ repository, clock: () => NOW }).submit(1);

  // 真实失败任务：全量重扫执行轮 → failed_terminal → 一条 failure 事件。
  const round = fixture.addRound({ batchId: 'rescan-1', kind: 'full-rescan' });
  const queueRow = repository.listRescanByStatus(['queued'])[0];
  const task = repository.createTask({
    roundId: round.id, artistId: 1, scope: 'full_history', tier: 1, now: NOW + 20,
  });
  repository.recordRescanExecution(queueRow.id, round.id);
  repository.updateTask(task.id, { status: 'failed_terminal' });
  fixture.addEvent({ taskId: task.id, ts: NOW + 30, kind: 'failure', detail: { type: 'fetch', reason: 'timeout' } });

  // 左侧：行记录的真实任务状态。
  const row = createArtistCrawlRead(db)(1);
  assert.deepEqual(row.tasks, [{ id: task.id, queueId: queueRow.id, state: 'failed', errorEntry: true, errorCount: 1 }]);

  // 右侧：同一任务经通知聚合器出 B04 卡，target 指向该任务。
  const card = buildCards({
    crawlFailures: [{
      artistId: 1,
      taskId: task.id,
      status: repository.getTask(task.id).status,
      events: repository.listTaskEvents(task.id),
    }],
  }).find((entry) => entry.code === 'B04');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: task.id });

  // 两个入口经同一打开动作解析（任务详情路由下线后均解析为 null，不假跳转）。
  assert.deepEqual(entryActionOf(card), { kind: 'hash', hash: openTarget('task', task.id) });
  assert.equal(entryActionOf(card).hash, null);
});

// F-01：终态失败（failed_terminal）是左侧行记录显示错误的真实状态，通知提供方必须同样采集，
// 否则右侧没有对应 B04 卡，行内错误文字无同源处理区。
test('1006/F-01 终态失败任务经真实通知提供方出 B04 卡（左右同一 taskId）', (t) => {
  const fixture = createTaskFixture(t);
  const { db, repository } = fixture;
  fixture.addArtist(1, '画师甲');
  createRescanQueue({ repository, clock: () => NOW }).submit(1);
  const round = fixture.addRound({ batchId: 'rescan-terminal', kind: 'full-rescan' });
  const queueRow = repository.listRescanByStatus(['queued'])[0];
  const task = repository.createTask({
    roundId: round.id, artistId: 1, scope: 'full_history', tier: 1, now: NOW + 20,
  });
  repository.recordRescanExecution(queueRow.id, round.id);
  repository.updateTask(task.id, { status: 'failed_terminal' });
  fixture.addEvent({ taskId: task.id, ts: NOW + 30, kind: 'failure', detail: { type: 'fetch', reason: 'timeout' } });

  const cards = cardsOver({ db, repo: createIdentityRepository(db), crawlRepo: repository });
  const card = cards.find((entry) => entry.code === 'B04');
  assert.ok(card, '终态失败任务必须有 B04 卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: task.id });
  assert.equal(card.state, 'failed_terminal');

  // 左侧同一任务仍是错误态，两处指向同一处理区。
  const row = createArtistCrawlRead(db)(1);
  assert.deepEqual(row.tasks, [{ id: task.id, queueId: queueRow.id, state: 'failed', errorEntry: true, errorCount: 1 }]);
  assert.deepEqual(entryActionOf(card), { kind: 'hash', hash: openTarget('task', task.id) });
});

// F-01：真实重扫链的失败路径（engine.enqueueRescan 持续取数失败 → 自动重试再失败 →
// failed_retryable）必须同时得到左侧行内错误入口与右侧 B04 卡，两处指向同一条 crawl_task；
// 移除画师后该画师已不存在，历史失败不得继续出可点击卡。
test('1006/F-01 真实重扫持续失败：行内错误入口与 B04 卡同一任务；移除后不再出卡', async (t) => {
  const crawl = setupCrawl(t);
  const { db, queue, repository } = crawl;
  const identity = createIdentityRepository(db);
  db.prepare("INSERT INTO artist (id, status) VALUES (1, 'confirmed')").run();
  queue.submit(1);
  let attempts = 0;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'artist' }],
    fetchRecords: async () => {
      attempts += 1;
      throw new Error('source_unreachable');
    },
  });
  await engine.enqueueRescan();
  assert.equal(attempts, 2, '首次失败后自动重试一次，持续失败');

  // 左侧：真实失败任务投影成行内错误态（不是「重试中」进度文字）。
  const row = createArtistCrawlRead(db)(1);
  assert.equal(row.tasks.length, 1);
  const [task] = row.tasks;
  assert.equal(task.state, 'failed');
  assert.equal(repository.getTask(task.id).status, 'failed_retryable');

  // 右侧：同一条任务的 B04 卡，target 与行内错误入口指向同一 taskId。
  const cards = cardsOver({ db, repo: identity, crawlRepo: repository });
  const card = cards.find((entry) => entry.code === 'B04');
  assert.ok(card, '真实失败必须出 B04 卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: task.id });
  assert.deepEqual(entryActionOf(card), { kind: 'hash', hash: openTarget('task', task.id) });

  // 移除画师：抓取任务终止为 failed_terminal，但画师已不在册 → 不再出可点击卡。
  const removal = createRemoval({
    repo: {
      transaction: (fn) => fn(),
      getFolder: () => ({ artistId: 1 }),
      deleteFilesForArtist() {},
      deleteFolder() {},
    },
    identityRepo: identity,
    renamer: { clearForArtist() {} },
    attributionRepo: null,
    download: null,
    crawl: engine,
  });
  assert.equal(removal.removeArtist({ artistId: 1, confirmed: true }).removed, true);
  assert.equal(identity.getArtist(1), null);
  assert.equal(repository.getTask(task.id).status, 'failed_terminal');
  assert.deepEqual(createArtistCrawlRead(db)(1).tasks, []);
  assert.equal(cardsOver({ db, repo: identity, crawlRepo: repository }).find((e) => e.code === 'B04'), undefined);
});

// F-01（审核 r4 反例）：同一画师同一失败类型先后有两个任务失败——右侧 B04 卡的目标移到最近失败，
// 左侧旧任务行必须同样认定「已不是当前报错目标」（errorEntry=false），点击走既有失效提示，
// 不得凭自己的旧任务 id 打开与右侧不同的处理区。
test('1006/F-01 同画师同类型更新的失败任务：左右同一目标，旧行不再可点', async (t) => {
  const crawl = setupCrawl(t);
  const { db, queue, repository, rounds, scheduler } = crawl;
  const identity = createIdentityRepository(db);
  db.prepare("INSERT INTO artist (id, status) VALUES (1, 'confirmed')").run();
  queue.submit(1);
  let attempts = 0;
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'artist' }],
    fetchRecords: async () => {
      attempts += 1;
      throw new Error('source_unreachable');
    },
  });
  await engine.enqueueRescan();
  assert.equal(attempts, 2, '重扫首次失败后自动重试一次，持续失败');
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM crawl_task WHERE artist_id = 1 AND scope = 'full_history'").get().n,
    2,
    '一次重试确实新建了第二个全量任务，左行只取该队列最新任务',
  );
  const [rescanRow] = createArtistCrawlRead(db)(1).tasks;
  assert.equal(rescanRow.state, 'failed');
  assert.equal(rescanRow.errorEntry, true, '唯一失败任务时该行就是当前报错目标');

  // 同画师增量任务随后真实失败：同一画师同一类型出现更新的失败。
  // 导入闸在增量失败落账时暂停重扫认领，避免本用例再混入新的全量任务。
  const round = rounds.ensureStartupRound();
  const { task: incremental } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const incrementalEngine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'artist' }],
    isImportPending: () => true,
    fetchRecords: async () => {
      attempts += 1;
      throw new Error('source_unreachable');
    },
  });
  await incrementalEngine.executeTask(incremental);
  assert.equal(attempts, 3);
  assert.equal(repository.getTask(incremental.id).status, 'failed_retryable');
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM crawl_task WHERE artist_id = 1 AND scope = 'full_history'").get().n,
    2,
    '增量任务失败不应在本用例内新增全量任务',
  );

  const [oldRow] = createArtistCrawlRead(db)(1).tasks;
  assert.equal(oldRow.id, rescanRow.id);
  assert.equal(oldRow.errorEntry, false, '旧失败任务已不是当前报错目标');

  const cards = cardsOver({ db, repo: identity, crawlRepo: repository });
  const card = cards.find((entry) => entry.code === 'B04');
  assert.equal(card.count, 3, '同画师同类型失败合并为一张卡');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: incremental.id });
  assert.deepEqual(entryActionOf(card), { kind: 'hash', hash: null });

  // 左侧旧行点击：同一失效提示，不打开与右侧不同的任务（行内入口与卡片同一资格）。
  const before = globalThis.location;
  globalThis.location = { hash: '#/home' };
  try {
    const vm = { notice: '' };
    loadB03Sfc('artist-panel/RowStatus.vue', { openTarget, entryActionOf }).methods.open.call(vm, oldRow);
    assert.equal(vm.notice, '该报错已更新或暂不可处理');
    assert.equal(globalThis.location.hash, '#/home');
  } finally {
    globalThis.location = before;
  }
  await engine.enqueueRescan();
  const [latest] = createArtistCrawlRead(db)(1).tasks;
  assert.notEqual(latest.id, oldRow.id);
  assert.equal(latest.errorEntry, true);
  const current = cardsOver({ db, repo: identity, crawlRepo: repository }).find(entry => entry.code === 'B04');
  assert.deepEqual(current.target, { kind: 'crawl-failure', taskId: latest.id });
});

// F-01（审核 r5 反例）：无阶段分类的意外错误以 detail.type=null 落账（未知类型是合法业务值，
// 与 engine.js 的失败写点同口径）。右侧 B04 卡已按同一键定位该任务；左侧行不得再以
// 「类型是否为 null」否决已定位的目标——否则同一条真实报错在左侧失去入口。
test('1006/F-01 未知类型（detail.type=null）的真实失败：左右同一目标，行内入口可打开', (t) => {
  const fixture = createTaskFixture(t);
  const { db, repository } = fixture;
  fixture.addArtist(1, '画师甲');
  createRescanQueue({ repository, clock: () => NOW }).submit(1);
  const round = fixture.addRound({ batchId: 'rescan-unknown', kind: 'full-rescan' });
  const queueRow = repository.listRescanByStatus(['queued'])[0];
  const task = repository.createTask({
    roundId: round.id, artistId: 1, scope: 'full_history', tier: 1, now: NOW + 20,
  });
  repository.recordRescanExecution(queueRow.id, round.id);
  // 唯一失败写点：无阶段的意外错误传 null，不臆造类型（engine.js:256 同口径）。
  createScheduler({ repository, isSelected: () => true, clock: () => NOW })
    .failRetryable(task, 'unexpected', null);
  assert.equal(repository.getTask(task.id).status, 'failed_retryable');
  assert.equal(repository.listTaskEvents(task.id).at(-1).detail.type, null);

  // 左侧：未知类型也是真实报错，且该行就是当前目标。
  const row = createArtistCrawlRead(db)(1);
  assert.deepEqual(row.tasks, [{ id: task.id, queueId: queueRow.id, state: 'failed', errorEntry: true, errorCount: 1 }]);

  // 右侧：同一任务出 B04 卡，目标与行内入口同一条任务。
  const card = buildCards({
    crawlFailures: [{
      artistId: 1,
      taskId: task.id,
      status: repository.getTask(task.id).status,
      events: repository.listTaskEvents(task.id),
    }],
  }).find((entry) => entry.code === 'B04');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: task.id });

  const before = globalThis.location;
  globalThis.location = { hash: '#/home' };
  try {
    const vm = { notice: '' };
    loadB03Sfc('artist-panel/RowStatus.vue', { openTarget, entryActionOf }).methods.open.call(vm, row.tasks[0]);
    assert.equal(vm.notice, '该报错已更新或暂不可处理');
    assert.equal(globalThis.location.hash, '#/home');
  } finally {
    globalThis.location = before;
  }
});
