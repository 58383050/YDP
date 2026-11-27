import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSimilarityDomain } from '../../../src/server/wiring/similarity.js';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';

test('683 similarity wiring assembles its export shape once', () => {
  const source = readFileSync(
    new URL('../../../src/server/wiring/similarity.js', import.meta.url),
    'utf8',
  );
  const exports = source.match(/return \{ read, drive\b/g) ?? [];
  assert.equal(exports.length, 1, `similarity export shape assembled ${exports.length} times`);
});

test('683 未就位不构造相似域：coverProvider=null 时读面可取、驱动不推进', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const domain = createSimilarityDomain({
    db,
    crawlRepo: { countUnsettledTasksForArtist: () => 0, countPendingWorks: () => 0, hasUnsettledRescanForArtistRound: () => false, latestTaskRoundForArtist: () => null, artistOfWork: () => 7 },
    waterfallFoundation: { repository: { cardsOf: () => [] }, orderProjection: { orderKeys: () => [] } },
    identityRepo: { listSelection: () => [7] },
    coverProvider: null,
    publish: () => {},
    clock: () => 1000,
  });
  // 未就位只交出读面与空转驱动，域内构造物不外露（最高要求 4）。
  assert.deepEqual(Object.keys(domain).sort(), ['drive', 'read']);
  assert.equal(typeof domain.read.getLatestRound, 'function');
  // 三个生产驱动都不得开轮、不得写伪事实。
  domain.drive.onEntry();
  domain.drive.onRoundClosed(5);
  domain.drive.resume();
  assert.equal(domain.read.getLatestRound(7), null, '封面未就位时不得构造轮次事实');
});
