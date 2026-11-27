import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoundReadRepository } from '../../../src/server/crawl/round-read-repository.js';

test('755 重扫未定阻断相似完成：提交轮或执行轮命中即 true', () => {
  const hasUnsettledRescanForArtistRound = createRoundReadRepository({
    one: (_sql, artistId, roundId) => (artistId === 7 && roundId === 42 ? { 1: 1 } : null),
  }).hasUnsettledRescanForArtistRound;
  assert.equal(hasUnsettledRescanForArtistRound(7, 42), true);
  assert.equal(hasUnsettledRescanForArtistRound(7, 43), false);
  assert.equal(hasUnsettledRescanForArtistRound(8, 42), false);
});
