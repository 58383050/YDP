import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createEngine } from '../../../src/server/crawl/engine.js';

function makeEngine(crawl, fetchRecords) {
  return createEngine({
    repository: crawl.repository,
    rounds: crawl.rounds,
    scheduler: crawl.scheduler,
    gates: crawl.gates,
    admission: crawl.admission,
    fetchRecords,
    authorization: async () => ({ accountUid: 'auth-1', detailAccountUids: null }),
    pixivCapacity: () => 1,
    siteCapacity: () => 1,
    accountsOf: id => [{ id, platform: id === 1 ? 'Y' : 'D', accountUid: `u${id}`, status: 'active' }],
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
    clock: crawl.clock,
    isImportPending: () => false,
  });
}

// 第6阶段抓取 46h 零 done 的可控状态机对照：
// 现行规则允许失败任务持续自动重试，且含 failed_retryable 的轮不得关闭（638）。
// 因此“失败重试增长 + 该轮不关闭”是规则内行为；本用例固定这一事实，防止把
// 生产 failed_retryable 增长误判为调度器漏掉 done 或私自提前关轮。
test('phase6 upstream: a retryable failure keeps its round open while a healthy peer completes', async context => {
  const crawl = setupCrawl(context);
  const round = crawl.rounds.ensureStartupRound();
  const failing = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' }).task;
  const healthy = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'full_history' }).task;
  const engine = makeEngine(crawl, async (_platform, uid) => {
    if (uid === 'u1') throw Object.assign(new Error('fixture_failure'), { outcome: 'http_404' });
    return [];
  });

  await engine.runTasks();
  assert.equal(crawl.repository.getTask(healthy.id).status, 'done');
  assert.equal(crawl.repository.getTask(failing.id).status, 'failed_retryable');
  assert.equal(crawl.repository.artistScanComplete(round.id, 2), true);
  assert.equal(crawl.repository.artistScanComplete(round.id, 1), false);
  assert.equal(crawl.repository.roundHasUnsettledTasks(round.id), true);
  assert.notEqual(crawl.repository.getRound(round.id).status, 'closed');

  await engine.runTasks();
  assert.equal(crawl.repository.getTask(failing.id).fail_count, 3);
  assert.equal(crawl.repository.getTask(healthy.id).status, 'done');
  assert.equal(crawl.repository.roundHasUnsettledTasks(round.id), true);
  assert.notEqual(crawl.repository.getRound(round.id).status, 'closed');
});
