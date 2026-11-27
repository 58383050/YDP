// B05 M5（R2-B03）：瀑布流域只认相似域导出的读面（createSimilarityRead），
// 组合根注入的是 similarity.read，不是域包裹对象、也不是裸仓库。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

function domainOf(env, similarityRead) {
  return createWaterfallDomain({
    db: env.db,
    identityRepo: env.identityRepo,
    crawlRepo: env.crawlRepo,
    libraryRepo: env.libraryRepo,
    adapterRegistry: env.adapterRegistry,
    similarityRead,
    clock: env.clock,
  });
}

test('689 相似域读面：域只收 read 面并原样交给视图', (t) => {
  const env = createWaterfallEnv(t);
  const read = {
    getRoundById: () => null,
    getLatestRound: () => null,
    getLatestCompletedRound: () => null,
    listClusters: () => [],
    listCompletedRoundsAfter: () => ({ rounds: [], nextCompletedSeq: null }),
  };

  assert.equal(domainOf(env, read).similarity, read, '读面原样成为域的相似读面');
  assert.equal(domainOf(env, null).similarity, null, '未就位＝如实不可用');
});
