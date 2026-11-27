import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createMiscSearchRepository } from '../../../src/server/misc-search/repository.js';
import { imageRowOf } from '../../../src/web/misc-search/result-model.js';

// 524（G-CAND-545 rule 3）：已核实行也要有逐站查询状态。
// 「核实即停」不抹掉事实：核实站点留在 attempts，后续站点留在 notQueried。
function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createMiscSearchRepository(db, { clock: () => 1000, currentSha256Of: (image) => image.sha256 });
  const { batchId } = repository.createBatch({
    rootPath: 'C:/misc',
    images: [{ relPath: 'a.png', sha256: 'h-a' }],
  });
  return { db, repository, batchId };
}

function saveVerifiedFixture(repository, batchId) {
  const [image] = repository.listImages(batchId);
  repository.saveVerified({
    batchId,
    imageId: image.imageId,
    sourceId: 'yande',
    artist: { id: 'a1', name: 'Artist A' },
    originalUrl: 'https://yande.re/post/show/1',
    attempts: [{ sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'verified' }],
    notQueried: [
      { sourceId: 'iqdb', reason: 'stopped_after_verified' },
      { sourceId: 'saucenao', reason: 'stopped_after_verified' },
    ],
  });
}

test('524 已核实行从真实 SQLite 读回逐站状态：已查站点留在 attempts，停搜站点留在 notQueried', () => {
  const { repository, batchId } = setup();
  saveVerifiedFixture(repository, batchId);

  const [row] = repository.listImages(batchId);
  assert.equal(row.status, 'verified');
  assert.deepEqual(row.attempts.map((attempt) => [attempt.sourceId, attempt.verdict]), [['yande', 'verified']]);
  assert.deepEqual(row.notQueried.map((entry) => [entry.sourceId, entry.reason]), [
    ['iqdb', 'stopped_after_verified'],
    ['saucenao', 'stopped_after_verified'],
  ]);
});

test('524 已核实行前端映射不再三站全 absent：yande=queried，iqdb/saucenao=not_queried 且带停搜原因', () => {
  const { repository, batchId } = setup();
  saveVerifiedFixture(repository, batchId);
  const [row] = repository.listImages(batchId);

  const view = imageRowOf(row);
  assert.deepEqual(view.sources.map((source) => source.state), ['queried', 'not_queried', 'not_queried']);
  assert.equal(view.sources[0].statusLabel, '已查询');
  assert.deepEqual(view.sources.slice(1).map((source) => source.reasonLabel), [
    '已核实原创，停止后续查询',
    '已核实原创，停止后续查询',
  ]);
});

test('524 迁移 CHECK 仍禁止未决行带已核实画师', () => {
  const { db, repository, batchId } = setup();
  const [row] = repository.listImages(batchId);
  assert.throws(
    () => db.prepare("UPDATE misc_search_image SET status = 'no_match', verified_artist_id = 'a1' WHERE id = ?").run(row.imageId),
    /CHECK constraint failed/,
  );
});
