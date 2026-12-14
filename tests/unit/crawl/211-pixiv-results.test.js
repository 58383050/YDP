// 219（SC03=A）：成果页 P 主展示层只取 P 的真实批次统计；
// 合计需完整/部分两项都可信，任一未知则合计未知；P 未参与时整块 null。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createResults } from '../../../src/server/crawl/results.js';

function resultsWith(batch) {
  return createResults({
    repository: {
      artistRoundWorks: () => [],
      listTasksByRound: () => [],
      latestBatchId: () => 'b1',
      listParticipation: () => [{ artist_id: 1, source: 'P' }],
      listRoundsByBatch: () => [{ id: 1 }],
      latestStatTakenAt: () => 1700000000000,
    },
    counters: { batchMetrics: () => batch },
    artistName: () => 'Artist',
    artistOrder: () => [1],
    artistFacts: () => ({ name: 'Artist', aliases: [], accounts: [] }),
    sourceOptions: () => [{ key: 'P' }],
  }).list();
}

test('219 P 主展示层取 P 的完整/部分/新增页，新增PID合计为两项之和', () => {
  const out = resultsWith({
    sources: { P: { completeWorks: 5, partialWorks: 2, newPages: 12 } },
    kpis: { newPages: 12, completeWorks: 5, partialWorks: 2 },
  });
  assert.deepEqual(out.overview.pixiv, {
    newPidTotal: 7,
    completeWorks: 5,
    partialWorks: 2,
    newImages: 12,
  });
});

test('219 完整或部分任一未知时合计未知，不以部分和冒充；不混入其它来源', () => {
  const out = resultsWith({
    sources: {
      Y: { completeWorks: 99, partialWorks: 99, newPages: 99 },
      P: { completeWorks: 5, partialWorks: null, newPages: 12 },
    },
    kpis: { newPages: 12, completeWorks: 5, partialWorks: null },
  });
  assert.equal(out.overview.pixiv.newPidTotal, null);
  assert.equal(out.overview.pixiv.newImages, 12);
  assert.equal(out.overview.pixiv.completeWorks, 5);
  assert.equal(out.overview.pixiv.partialWorks, null);
});

test('219 P 未参与时主展示层为 null（如实未知），不拿批次合计代替', () => {
  const out = resultsWith({
    sources: { Y: { completeWorks: 3, partialWorks: 1, newPages: 8 } },
    kpis: { newPages: 8, completeWorks: 3, partialWorks: 1 },
  });
  assert.equal(out.overview.pixiv, null);
});
