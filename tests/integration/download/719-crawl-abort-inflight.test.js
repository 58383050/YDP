// 719/GM-088：移除画师时终止在飞抓取任务；收尾不得把已终止任务写回 done。
// 与 719-crawl-terminates.test.js 的分工：那条只验证终止入口改状态，本文件驱动 executeTask 完整收尾。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function boot(t, records, { similarity } = {}) {
  const crawl = setupCrawl(t);
  const round = crawl.repository.createRound({ batchId: 'b-719-inflight', kind: 'incremental', startedAt: 1 });
  const task = crawl.repository.createTask({ roundId: round.id, artistId: 1, tier: 1, scope: 'incremental', now: 2 });
  const state = { simCalls: 0, engine: null };
  state.engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'acct-719' }],
    fetchRecords: async () => records,
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity:
        similarity ??
        (async () => {
          state.simCalls += 1;
          if (state.simCalls === 1) state.engine.abortForArtist(1);
          return { ok: true };
        }),
    },
  });
  return { crawl, task, state };
}

test('719 终止后在飞任务在下一观测点退出，余下记录不再处理', async (t) => {
  const { crawl, task, state } = boot(t, [yRecord(1), yRecord(2), yRecord(3)]);
  await state.engine.runTasks();
  assert.equal(state.simCalls, 1, '终止后不得继续处理余下记录');
  assert.equal(crawl.repository.getTask(task.id).status, 'failed_terminal', '收尾不得写回 done');
});

test('719 唯一记录收尾时任务已终止，complete 不再落 done', async (t) => {
  const { crawl, task, state } = boot(t, [yRecord(9)]);
  await state.engine.runTasks();
  assert.equal(state.simCalls, 1);
  assert.equal(crawl.repository.getTask(task.id).status, 'failed_terminal', '循环走完也不得覆盖终止态');
});

test('719 终止后失败写点不得把任务复活为可重试', async (t) => {
  const { crawl, task, state } = boot(t, [yRecord(1)], {
    similarity: async () => {
      state.simCalls += 1;
      state.engine.abortForArtist(1);
      throw new Error('boom');
    },
  });
  await state.engine.runTasks();
  assert.equal(state.simCalls, 1);
  assert.equal(crawl.repository.getTask(task.id).status, 'failed_terminal');
  assert.equal(
    crawl.repository.listTasksByStatus(['failed_retryable']).length,
    0,
    '终止后失败写点不得重新入队',
  );
});

test('719 终止后重扫结算不得把已结清队列项改回可重试', async (t) => {
  const crawl = setupCrawl(t);
  crawl.queue.submit(1);
  const state = { simCalls: 0, engine: null };
  state.engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'acct-719-rescan' }],
    fetchRecords: async () => [yRecord(1)],
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async () => {
        state.simCalls += 1;
        state.engine.abortForArtist(1);
        return { ok: true };
      },
    },
  });
  await state.engine.enqueueRescan();
  const entries = crawl.repository.listRescanByStatus(['done', 'failed_retryable', 'queued', 'running']);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].status, 'done', '终止已结清队列项，结算不得复活');
  assert.equal(crawl.repository.listTasksByStatus(['failed_terminal']).length, 1);
});
