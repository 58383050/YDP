// B04 · M3+M4 整改 r10：二审 r4 §③「E01、E02 可复跑脚本」原样转录（改前基线复现）。
// 用途：确认 r9 候选上 E01 崩溃 / E02 永久 pending 两条阻断的实际输出。
// 该脚本是审核报告自带复现资产，本轮原样保留于 r10 证据目录，不修改其逻辑。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine } from '../../../tests/unit/crawl/_crawl-fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

const NOW = 1700000000000;
const p = (keys) => ({
  source: 'P', sourcePid: '42',
  originUrl: 'https://www.pixiv.net/artworks/42',
  pages: keys.map((contentKey) => ({ contentKey, resolution: '800x600' })),
});

async function setup(t) {
  const c = setupCrawl(t, { clock: () => NOW });
  await createBackfill(c.db, { now: () => NOW - 5000 })
    .runBackfill('P', async () => [p(['h0'])]);
  const round = c.rounds.ensureStartupRound();
  const { task } = c.scheduler.ensureTask({
    roundId: round.id, artistId: 7, scope: 'incremental',
  });
  const settlement = createSettlement({
    repository: c.repository,
    listVersions: createVersions(c.db).listByWork,
  });
  return {
    ...c, round, task, settlement,
    counters: createCounters({ repository: c.repository, settlement }),
  };
}

test('M3M4-SR4-E01: historical P + current Y must not crash', async (t) => {
  const c = await setup(t);
  const engine = createTestEngine(c, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'y' }],
    fetchRecords: async () => [{
      source: 'Y', sourcePid: 'y42',
      originUrl: 'https://yande.re/post/show/42',
      contentKey: 'h0', resolution: '800x600',
    }],
  });
  await assert.doesNotReject(() => engine.executeTask(c.task));
});

test('M3M4-SR4-E02: successful backfill resolves pending facts in open round', async (t) => {
  const c = await setup(t);
  const pending = {
    source: 'P', sourcePid: '42',
    originUrl: 'https://www.pixiv.net/artworks/42', pagesPending: true,
  };
  await createTestEngine(c, {
    accountsOf: () => [{ platform: 'P', accountUid: 'p' }],
    fetchRecords: async () => [pending],
  }).executeTask(c.task);
  assert.equal(c.repository.getRound(c.round.id).ended_at, null);
  const r = await createBackfill(c.db, { now: () => NOW + 100 })
    .runBackfill('P', async () => [p(['h0', 'h1'])]);
  assert.equal(r.versioned, 1);
  const facts = c.settlement.workFacts(
    c.repository.listWorksByRound(c.round.id), c.round);
  const newPages = c.counters.roundSnapshot(
    c.round.id, { now: NOW + 100 }).newPages;
  console.log('RECOVERY_OBSERVED', JSON.stringify({
    totalKnown: facts.totalKnown, newPages,
    expectedTotalKnown: true, expectedNewPages: 1,
  }));
  assert.equal(facts.totalKnown, true);
  assert.equal(newPages, 1);
});
